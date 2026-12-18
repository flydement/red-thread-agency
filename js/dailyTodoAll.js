'use strict';
(function(){
  const labels={revisit:'免费电话回访',cheer:'糖水安抚',gift:'送满月礼',listen:'倾听开解',
    inspect:'喝茶摸底',secret:'免费谈心解心事',followup:'星标回访',advice:'按最弱项调解'};
  const month=eng=>`${eng.state.year}-${eng.state.month}`;
  const memo=eng=>eng.state.dailyTodoAutomation?.day===eng.state.day?eng.state.dailyTodoAutomation.keys||[]:[];
  const ident=(kind,id,part='')=>JSON.stringify([kind,id,part]);
  const humanMember=p=>Boolean(p?.id&&!p.dead&&!p.deceased&&!p.arrested);
  const familyOK=(eng,m)=>m?.male&&m.female&&!eng.isMarriageArchived(m)&&!window.MarriageReconciliation.pending(eng,m);
  function plan(eng,opts={},data=eng.getDailyTodoData(opts)){
    const state=eng.state,done=new Set(memo(eng)),actions=new Map(),manual=[];
    const people=new Map((state.members||[]).map(p=>[p?.id,p])),families=new Map((state.marriages||[]).map(m=>[m?.id,m]));
    const inMonth=month(eng);
    const add=(kind,row,part='',cost=0)=>{
      const key=ident(kind,row.targetId,part);
      if(done.has(key))return false;
      if(!actions.has(key))actions.set(key,{key,kind,targetId:row.targetId,part,cost,title:row.title});
      return true;
    };
    const keep=(row,why)=>manual.push({title:row.title,why});
    for(const row of data.filteredItems){
      const p=people.get(row.targetId),m=families.get(row.targetId);
      if(row.targetKind==='marriage'&&!familyOK(eng,m)){
        keep(row,'家庭处于协商、归档或其他不可批处理状态。');continue;
      }
      if(row.targetKind==='member'&&(!humanMember(p)||window.MonasticLife?.isUnavailable(eng,p.id))){
        keep(row,'人物已不在可处理名单。');continue;
      }
      if(row.actionType==='revisit'){
        if(m.lastRevisit!==inMonth)add('revisit',row);
        if(row.category==='low_compat'&&!add('advice',row))keep(row,'今天已按报告提出调解建议。');
      }else if(row.actionType==='cheer'||row.category==='pregnant'){
        if((p.patience??0)>=100||!add('cheer',row,'',eng.hasDecor('tea_set')?12:25))keep(row,'耐心已满或今天已安抚。');
      }else if(row.actionType==='tea_verify'){
        if(!add('inspect',row))keep(row,'今天已摸底，仍需本人确认的资料请手动处理。');
        else if(p.needsParentConfirm)keep(row,'本人报名意愿必须单独确认；本次仅核验资料。');
      }else if(row.category==='starred'){
        if(!add('followup',row))keep(row,'今天已完成星标跟进。');
      }else if(row.actionType==='baby_gift'){
        const due=(m.children||[]).filter(child=>child&&!child.gifted);
        due.forEach((child,index)=>add('gift',row,child.id||String(index),60));
      }else if(row.category==='unrevealed_secret'){
        if(!add('secret',row))keep(row,'本次已谈过心，仍未解开的事项需手动查看。');
      }else if(row.actionType==='chat_secret'){
        const role=row.targetRole;
        if(!['male','female'].includes(role)||m['lastCounsel_'+role]===inMonth||!add('listen',row,role))
          keep(row,'本月已免费开解或找不到有效伴侣。');
      }else if(row.category==='low_compat'&&m.lastRevisit===inMonth){
        if(!add('advice',row))keep(row,'今天已按报告提出调解建议。');
      }else if(row.actionType==='commission_tab'){
        keep(row,'急单须完成原委托目标，不能一键跳过。');
      }else{
        keep(row,'需要查看并选择具体处理方式。');
      }
    }
    // A single information check also serves as a starred follow-up for the same person.
    for(const row of [...actions.values()])if(row.kind==='inspect')actions.delete(ident('followup',row.targetId));
    return {actions:[...actions.values()],manual,count:data.filteredItems.length,opts};
  }
  function apply(eng,prior,requested){
    const keys=new Set(requested),fresh=new Map(plan(eng,prior.opts).actions.map(x=>[x.key,x]));
    const approved=prior.actions.filter(x=>keys.has(x.key)),sum=approved.reduce((v,x)=>v+x.cost,0);
    if(sum>0&&sum>eng.state.money)return {ok:false,msg:'现有游戏币不足，取消部分付费项目后重试。'};
    const successes=[],skipped=[],written=new Set(memo(eng));
    let spent=0;
    for(const original of approved){
      const row=fresh.get(original.key);
      if(!row||row.cost!==original.cost){
        skipped.push({title:original.title,why:'条件或费用已变化，未处理。'});continue;
      }
      if(row.cost>0&&row.cost>eng.state.money){skipped.push({title:row.title,why:'游戏币不足。'});continue;}
      const id=row.targetId;
      let out;
      if(row.kind==='revisit')out=eng.revisitCouple(id,'phone');
      else if(row.kind==='cheer')out=eng.cheerMember(id);
      else if(row.kind==='gift')out=eng.sendBabyGift(id);
      else if(row.kind==='listen')out=eng.counselMarriedSpouse(id,row.part,'listen');
      else if(row.kind==='followup')out=eng.consultMember(id,'personality',{batch:true});
      else if(row.kind==='inspect'){
        const p=(eng.state.members||[]).find(ch=>ch.id===id);
        const topics=p?[
          ...(!p.knownWealthSub||p.needsVerify?['background']:[]),
          ...(!p.unlockedHidden&&!p.needsParentConfirm?['heart']:[]),
          ...(!p.knownMainTrait&&p.needsParentConfirm?['personality']:[])
        ]:[];
        if(p&&!p.knownMainTrait&&p.unlockedHidden&&!topics.includes('personality'))topics.push('personality');
        const results=topics.map(topic=>eng.consultMember(id,topic,{batch:true}));
        out={ok:results.some(r=>r.ok),msg:results.some(r=>r.ok)?'已核验可处理的资料。':'资料已齐，或须由本人单独确认。'};
      }else if(row.kind==='secret')out=eng.batchResolveSecretsMarriages([id]);
      else if(row.kind==='advice'){
        const m=(eng.state.marriages||[]).find(x=>x.id===id);
        if(familyOK(eng,m))out=eng.applyRevisitAdvice(id,eng.computeMarriageDimensions(m).weakestKey);
      }
      if(out?.ok){
        written.add(row.key);spent+=row.cost;successes.push(row);
        if(row.kind==='inspect')written.add(ident('followup',id));
      }else skipped.push({title:row.title,why:out?.msg||'目前无法自动办理。'});
    }
    if(successes.length){
      eng.state.dailyTodoAutomation={day:eng.state.day,keys:[...written]};
      eng.saveGame();
    }
    return {ok:true,successes,skipped,spent,manual:prior.manual};
  }
  function open(ui,opts){
    const eng=window.GameEngine,esc=value=>ui.escapeAttr(value),p=plan(eng,opts);
    const perform=keys=>{
      ui._batchMatchApplying=true;
      try{return apply(eng,p,keys);}finally{ui._batchMatchApplying=false;}
    };
    // Preserve the actual one-click path for an ordinary free-only plan.
    if(p.actions.length&&p.actions.every(x=>!x.cost)&&!p.manual.length){
      const r=perform(p.actions.map(x=>x.key));
      ui.renderAll();ui.toast(`已处理 ${r.successes.length} 项免费待办。`,'jade');return;
    }
    const reasons=rows=>rows.length?`<ul>${rows.map(x=>`<li>${esc(x.title)}：${esc(x.why)}</li>`).join('')}</ul>`:'';
    ui.openModal(`<h2 class="section-heading">一键处理待办</h2>
      <p class="item-desc">只处理当前筛选。免费项目默认勾选，可取消付费项目；不会改变人物意愿或跳过急单条件。</p>
      ${p.actions.length?`<div id="todoAllPlan">${p.actions.map((x,i)=>`<label class="county-opt todo-all-entry">
      <input type="checkbox" value="${i}" checked> <span>${esc(x.title)} · ${labels[x.kind]}${x.cost?' · ¥'+x.cost:' · 免费'}</span></label>`).join('')}</div>`:'<p class="item-desc">没有可以自动办理的项目。</p>'}
      ${p.manual.length?`<details class="county-plan"><summary>保留手动处理 · ${p.manual.length} 项</summary>${reasons(p.manual)}</details>`:''}
      <p id="todoAllCost" class="item-desc" role="status"></p>
      <div class="county-choices"><button class="btn-primary" type="button" id="todoAllConfirm" ${p.actions.length?'':'disabled'}>确认办理</button>
        <button class="btn-subtle" type="button" id="todoAllClose">关闭</button></div>`);
    const sheet=document.getElementById('modalSheet'),list=sheet.querySelector('#todoAllPlan');
    const submit=sheet.querySelector('#todoAllConfirm'),status=sheet.querySelector('#todoAllCost');
    const chosen=()=>[...(list?.querySelectorAll('input:checked')||[])].map(x=>p.actions[Number(x.value)]).filter(Boolean);
    const update=()=>{
      const tasks=chosen(),cost=tasks.reduce((v,x)=>v+x.cost,0);
      status.textContent=`选中 ${tasks.length} 项 · 需 ¥${cost.toLocaleString('zh-CN')} 游戏币`+(cost>0&&cost>eng.state.money?'（余额不足）':'');
      submit.disabled=!tasks.length||cost>0&&cost>eng.state.money;
    };
    list?.addEventListener('change',update);update();
    sheet.querySelector('#todoAllClose').addEventListener('click',()=>ui.closeModal());
    submit.addEventListener('click',()=>{
      submit.disabled=true;
      const r=perform(chosen().map(x=>x.key));
      if(!r.ok){status.textContent=r.msg;return;}
      ui.renderAll();
      ui.openModal(`<h2 class="section-heading">待办处理结果</h2><p class="county-result" role="status">
        完成 ${r.successes.length} 项 · 支出 ¥${r.spent.toLocaleString('zh-CN')} · 保留 ${r.manual.length+r.skipped.length} 项需另处理</p>
        ${reasons([...r.manual,...r.skipped])}<button class="btn-primary" id="todoAllResultClose" type="button">返回待办</button>`);
      document.getElementById('todoAllResultClose').addEventListener('click',()=>ui.closeModal());
    });
  }
  window.DailyTodoAll={plan,apply,open};
})();
