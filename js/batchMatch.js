'use strict';
(function(){
  const labels=Object.freeze({dating:'确立交往',marriage:'办理结婚'});
  const staged=new WeakMap();
  const records=list=>Array.isArray(list)?list:[];
  const usable=p=>Boolean(p?.id&&p.status==='single'&&Number.isFinite(p.age)&&p.age>=18&&
    !p.needsParentConfirm&&!p.dead&&!p.deceased&&!p.arrested&&p.willingness!==0);
  function roster(eng){
    const s=eng.state,members=records(s.members),blocked=eng.matchboardUnderageFriendIds(),owners=[...members];
    for(const pair of [...records(s.marriages).filter(m=>m&&!eng.isMarriageArchived(m)),...records(s.dating)]){
      if(!pair)continue;
      for(const p of [pair.male,pair.female,...records(pair.outsideRelations).map(r=>r?.person)]){
        if(p?.id){blocked.add(p.id);owners.push(p);}
      }
    }
    const seen=new Set();
    for(let i=0;i<owners.length;i++){
      const person=owners[i];
      if(!person||seen.has(person))continue;
      seen.add(person);
      for(const r of window.HouseholdRelations.continuations(person)){
        if(r?.person?.id){blocked.add(r.person.id);owners.push(r.person);}
      }
    }
    return members.filter(p=>usable(p)&&!blocked.has(p.id)&&!window.MonasticLife?.isUnavailable(eng,p.id));
  }
  const keyOf=(a,b)=>JSON.stringify([a,b].sort());
  function evaluate(eng,mode,a,b){
    if(!usable(a)||!usable(b)||a.id===b.id||eng.isFriendPair(a.id,b.id))return null;
    if(!window.RelationshipOrientation.mutual(a,b))return null;
    // Conflict is skipped even in dating mode to avoid automatically placing this known dead-end pair.
    if(eng.isWeddingConflict(a,b))return null;
    const pair=eng.evaluatePairPeople(a,b,{preview:true});
    if(!pair||pair.restrictedPair||pair.preferenceReason||
      (mode==='marriage'?!pair.canNormalMarry:!pair.canStartDating))return null;
    return {key:keyOf(a.id,b.id),ids:[a.id,b.id],names:[a.name,b.name],
      scores:[pair.maleView.total,pair.femaleView.total],quality:Math.min(pair.maleView.total,pair.femaleView.total)*2+
      (pair.maleView.total+pair.femaleView.total)*.5};
  }
  function pickPairs(edges,people){
    const byId=new Map(people.map(p=>[p.id,[]]));
    for(const e of edges)for(const id of e.ids)byId.get(id).push(e);
    const order=(a,b)=>b.quality-a.quality||a.key.localeCompare(b.key);
    for(const list of byId.values())list.sort(order);
    const candidates=[...byId.entries()].filter(([,list])=>list.length)
      .sort((a,b)=>a[1].length-b[1].length||order(a[1][0],b[1][0]));
    const used=new Set(), chosen=[];
    for(const [id,options] of candidates){
      if(used.has(id))continue;
      const option=options.find(e=>!e.ids.some(x=>used.has(x)));
      if(option){option.ids.forEach(x=>used.add(x));chosen.push(option);}
    }
    // If two unpaired people can each take one side of a chosen pair, make both matches.
    for(let i=0;i<chosen.length;i++){
      const old=chosen[i], [a,b]=old.ids;
      const alternatives=id=>byId.get(id).filter(row=>row.ids.some(x=>!used.has(x)));
      const left=alternatives(a),right=alternatives(b);
      for(const first of left){
        const fresh=first.ids.find(x=>x!==a);
        const second=right.find(row=>!row.ids.includes(fresh));
        if(!second)continue;
        chosen[i]=first;chosen.push(second);
        for(const x of [...first.ids,...second.ids])used.add(x);
        break;
      }
    }
    return chosen.sort(order);
  }
  async function preview(eng,mode,{cancelled=()=>false,progress=()=>{}}={}){
    if(!Object.hasOwn(labels,mode))return null;
    const state=eng.state,people=roster(eng),edges=[];
    const total=people.length*(people.length-1)/2;
    let checked=0,deadline=Date.now()+22;
    for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++){
      const [a,b]=people[i].gender==='F'&&people[j].gender==='M'?[people[j],people[i]]:[people[i],people[j]];
      const option=evaluate(eng,mode,a,b);
      if(option)edges.push(option);
      if(++checked%32===0&&Date.now()>deadline){
        progress(checked,total);
        await new Promise(resolve=>setTimeout(resolve,0));
        if(cancelled()||eng.state!==state)return null;
        deadline=Date.now()+22;
      }
    }
    if(cancelled()||eng.state!==state)return null;
    const plan={mode,pairs:pickPairs(edges,people),total:records(state.members).length};
    staged.set(state,plan);
    return plan;
  }
  function apply(eng,plan,chosenKeys){
    const state=eng.state;
    if(!plan||staged.get(state)!==plan||!Array.isArray(chosenKeys))return null;
    staged.delete(state);
    const chosen=new Set(chosenKeys),success=[],failures=[];
    let index=new Map(roster(eng).map(p=>[p.id,p]));
    for(const option of plan.pairs){
      if(!chosen.has(option.key))continue;
      const [a,b]=option.ids.map(id=>index.get(id));
      if(!evaluate(eng,plan.mode,a,b)){
        failures.push({...option,reason:'双方已不满足条件，未办理。'});continue;
      }
      const result=plan.mode==='dating'?eng.startDating(a.id,b.id):
        eng.finalizeMarriage(a.id,b.id,false,{batch:true});
      if(result?.ok){success.push(option);index.delete(a.id);index.delete(b.id);}
      else failures.push({...option,reason:result?.msg||'条件不足，未办理。'});
    }
    return {success,failures,left:records(state.members).length,mode:plan.mode};
  }
  function open(ui){
    const eng=window.GameEngine,esc=value=>ui.escapeAttr(value);
    ui.openModal(`<h2 class="section-heading">批量自动匹配</h2>
      <p class="item-desc">只安排在册成年单身会员自愿匹配。符合交往条件不代表已满足结婚条件。</p>
      <label for="batchMatchMode">要办理的关系 <select id="batchMatchMode">
        <option value="dating">男女朋友／交往</option><option value="marriage">夫妻／结婚</option>
      </select></label>
      <div class="county-choices">
        <button type="button" id="batchMatchPreview" class="btn-subtle">预览候选</button>
        <button type="button" id="batchMatchConfirm" class="btn-primary" disabled>确认批量办理</button>
        <button type="button" id="batchMatchAll" class="btn-jade" disabled>自动匹配全部</button>
        <button type="button" id="batchMatchClose" class="btn-subtle">关闭</button>
      </div><p id="batchMatchStatus" class="item-desc" role="status"></p><div id="batchMatchPairs"></div>`);
    const sheet=document.getElementById('modalSheet'),get=id=>sheet.querySelector('#'+id);
    const mode=get('batchMatchMode'),scan=get('batchMatchPreview'),submit=get('batchMatchConfirm');
    const status=get('batchMatchStatus'),box=get('batchMatchPairs'),all=get('batchMatchAll');
    let revision=0,plan=null;
    const update=()=>{
      submit.disabled=!plan||!box.querySelector('input:checked');
      all.disabled=!plan?.pairs.length;
      all.textContent='自动匹配全部 · '+(labels[mode.value]||'');
    };
    const refresh=async()=>{
      const now=++revision,selected=mode.value;
      const cancelled=()=>now!==revision||!mode.isConnected||document.getElementById('modalOverlay').classList.contains('is-hidden');
      plan=null;box.replaceChildren();update();scan.disabled=true;
      status.textContent='正在检查名单与配对条件…';
      const proposed=await preview(eng,selected,{cancelled,progress:(n,total)=>{status.textContent=`已检查 ${n}／${total} 组…`;}});
      if(cancelled())return;
      scan.disabled=false;plan=proposed;
      if(!plan?.pairs.length){status.textContent='当前没有符合这类关系条件的搭档，未改动名册。';return;}
      status.textContent=`找到 ${plan.pairs.length} 对，每人最多一组。未勾选或未匹配的人都继续留在名册。`;
      box.innerHTML=plan.pairs.map((row,i)=>`<label class="county-opt batch-match-pair">
        <input type="checkbox" value="${i}" checked> <span>${esc(row.names.join(' × '))} · 接受度 ${row.scores.map(Math.round).join('／')}</span>
      </label>`).join('');
      update();
    };
    scan.addEventListener('click',refresh);mode.addEventListener('change',refresh);
    box.addEventListener('change',update);
    get('batchMatchClose').addEventListener('click',()=>{revision++;ui.closeModal();});
    const execute=keys=>{
      if(!plan||!keys.length)return;
      submit.disabled=true;all.disabled=true;ui._batchMatchApplying=true;
      let result;
      try{result=apply(eng,plan,keys);}finally{ui._batchMatchApplying=false;}
      plan=null;
      if(!result){status.textContent='名单已更新，请重新预览。';return;}
      status.textContent=`成功 ${result.success.length} 对，未办理 ${result.failures.length} 对。名册剩余 ${result.left} 人。`;
      box.innerHTML=[...result.success.map(r=>`<p class="county-plan">已${labels[result.mode]}：${esc(r.names.join(' × '))}</p>`),
        ...result.failures.map(r=>`<p class="county-plan">未办理：${esc(r.names.join(' × '))} · ${esc(r.reason)}</p>`)].join('');
      ui.renderAll();
    };
    submit.addEventListener('click',()=>execute([...box.querySelectorAll('input:checked')]
      .map(input=>plan?.pairs[Number(input.value)]?.key).filter(Boolean)));
    all.addEventListener('click',async()=>{
      if(!plan?.pairs.length)return;
      const msg=`为当前全部 ${plan.pairs.length} 对合格候选${labels[plan.mode]}？未配到或未办成的人仍留在名册。`;
      const ok=window.GameUI?.confirmDialog?await window.GameUI.confirmDialog({title:'批量操作确认',message:msg,confirmLabel:'确认执行',cancelLabel:'取消'}):window.confirm(msg);
      if(!ok)return;
      execute(plan.pairs.map(row=>row.key));
    });
    refresh();
  }
  const ui=window.GameUI,render=ui.renderMatchboard;
  ui.renderMatchboard=function(...args){
    const r=render.apply(this,args);
    const anchor=document.getElementById('btnSuggestMatch')||document.getElementById('btnToggleFreePair');
    if(anchor){
      const btn=document.createElement('button');btn.type='button';btn.className='btn-subtle';
      btn.id='btnOpenBatchMatch';btn.textContent='批量自动匹配';
      btn.addEventListener('click',()=>open(this));anchor.after(btn);
    }
    return r;
  };
  window.BatchMatch={preview,apply};
})();
