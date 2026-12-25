'use strict';

(function(){
  const fee=3000, maxReports=50;
  const adult=p=>Boolean(p?.id&&p.name&&(window.PrivateHistory?.grown?window.PrivateHistory.grown(p):Number.isFinite(p.age)&&p.age>=18)&&!p.dead&&!p.deceased&&
    !['dead','deceased','archived','ordained'].includes(p.status));
  const enabled=eng=>window.HouseholdRelations.adults(eng);
  const reports=eng=>Array.isArray(eng.state.gossipRadioReports)?eng.state.gossipRadioReports:[];
  const aired=eng=>Array.isArray(eng.state.gossipRadioAired)?eng.state.gossipRadioAired:[];
  const htmlText=value=>String(value).replace(/[&<>]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[char]);
  const liveMarriage=(eng,m)=>m&&!eng.isMarriageArchived(m)&&adult(m.male)&&adult(m.female);
  const district=scene=>Object.hasOwn(window.GAME_CONFIG.SCENES,scene)?window.GAME_CONFIG.SCENES[scene].district:null;
  const hasDistrict=(p,area)=>adult(p)&&p.district===area;
  function pool(eng,area){
    const heard=new Set([...aired(eng),...reports(eng).map(r=>r?.key)]);
    const cases=window.HouseholdRelations.deskCases(eng);
    const out=[];
    const push=(kind,id,actors,extra={})=>{
      const key=JSON.stringify([kind,id]);
      if(!heard.has(key)&&actors.every(adult)&&actors.some(p=>hasDistrict(p,area))){
        heard.add(key);out.push({key,kind,id,actors,...extra});
      }
    };
    for(const c of cases)if(c.row.state==='hidden')push('outside',c.id,[c.owner,c.row.person],{family:c.family,partner:c.partner});
    for(const c of window.NeighborAffairs.radioCases(eng))if(c.people.length===2)push('neighbor',c.id,c.people);
    // Existing explicit records may be shared, but no current spouse is blamed
    // or penalized if the archived evidence doesn't identify a live incident.
    for(const c of window.CareerDisclosure.radioCases(eng,area))push('career',c.id,[c.actor],{job:c.job});
    if(window.N2?.pawnGossipExposureBonus){
      for(const p of (eng.state.members||[])){
        if(p?.id&&p.age>=18&&window.N2.pawnGossipExposureBonus(p.id)>0){
          push('pawn_feast',p.id,[p],{bonus:window.N2.pawnGossipExposureBonus(p.id)});
        }
      }
    }
    const roster=window.FamilyLife.roster(eng);
    const activeIds=new Set(out.map(x=>x.id));
    for(const copies of roster.values()){
      const actor=copies[0];
      if(!hasDistrict(actor,area))continue;
      for(const h of actor.relationshipHistory||[]){
        if(h?.kind!=='unfaithful'||!h.id||activeIds.has(h.id)||
          cases.some(c=>c.id===h.id&&c.row.state==='hidden'))continue;
        const source=h.source==='neighbor'?'neighbor':'outside';
        if(heard.has(JSON.stringify([source,h.id])))continue;
        push('history',h.id,[actor]);
      }
    }
    return out;
  }
  function fallout(eng,m,partner,rng,exposedRowId){
    if(!liveMarriage(eng,m)||!adult(partner))return {affected:false,divorced:false};
    if(window.MarriageReconciliation?.pending(eng,m)){
      window.MarriageReconciliation.request(eng,m,partner,{kind:'radio',exposedRowId});
      return {affected:false,divorced:false,pending:true};
    }
    const mode=window.A5Pact?.free(eng,m)?'easy':window.RelationshipDisclosure.mode(partner);
    if(mode==='easy')return {affected:false,divorced:false};
    if(mode!=='auto'){
      const out=window.RelationshipDisclosure.react(eng,m,true,partner,{kind:'radio',impact:15,rng,exposedRowId});
      return {affected:true,divorced:Boolean(out?.separated),pending:Boolean(out?.pending)};
    }
    m.satisfaction=Math.max(0,(Number.isFinite(m.satisfaction)?m.satisfaction:60)-15);
    m.compatibility=Math.max(0,(Number.isFinite(m.compatibility)?m.compatibility:60)-8);
    partner.trust=Math.max(0,(Number.isFinite(partner.trust)?partner.trust:55)-10);
    const risk=Math.min(.65,.20+Math.max(0,70-m.satisfaction)*.008);
    const should=m.satisfaction===0||rng()<risk;
    const pending=should&&Boolean(window.MarriageReconciliation?.request(eng,m,partner,{kind:'radio',exposedRowId}));
    return {affected:true,pending,divorced:Boolean(should&&!pending&&eng.adviseDivorce(m.id)?.ok)};
  }
  function broadcast(eng,scene,rng=Math.random,eventKey=null,wallet=null){
    const area=district(scene),fail=msg=>({ok:false,msg});
    if(!enabled(eng)||!area||eng.state.currentScene!==scene)return fail('请在当前街区开启成年关系剧情后再使用。');
    if(!wallet&&!(Number.isFinite(eng.state.money)&&eng.state.money>=fee))return fail('游戏币不足 ¥3,000，未扣费。');
    const choice=pool(eng,area);
    const chosen=typeof eventKey==='string'?choice.find(item=>item.key===eventKey):null;
    if(eventKey!==null&&!chosen)return fail('这条消息已不可播报或不在当前街区，未扣费。');
    let c=chosen;
    if(!c&&choice.length){
      const weights=choice.map(x=>1+(x.kind==='pawn_feast'?(Number(x.bonus)||0)*5:0));
      let pickW=rng()*weights.reduce((acc,w)=>acc+w,0);c=choice[choice.length-1];
      for(let i=0;i<choice.length;i++){pickW-=weights[i];if(pickW<=0){c=choice[i];break;}}
    }
    if(!c)return fail('这个街区没有新的可核实消息，未扣费。');
    if(wallet&&!wallet.debit(fee))return fail('个人钱包余额不足 ¥3,000，未扣费。');
    const miss=msg=>{if(wallet)wallet.refund(fee);return fail(msg);};
    let affected=0,divorced=0,pending=0;
    const apply=(m,partner,exposedRowId)=>{
      const r=fallout(eng,m,partner,rng,exposedRowId);affected+=Number(r.affected);divorced+=Number(r.divorced);pending+=Number(Boolean(r.pending));return r.divorced;
    };
    if(c.kind==='outside'){
      if(!window.HouseholdRelations.radioExpose(eng,c.id).ok)return miss('这段关系已经处理，未扣费。');
      if(c.family&&!window.RelationshipDisclosure.seen(eng,'outside',c.id,c.family.id,c.actors[0]?.id))
        apply(c.family,c.partner,c.id);
    }
    if(c.kind==='neighbor'){
      if(!window.NeighborAffairs.radioExpose(eng,c.id,(m,id,partner)=>apply(m,partner)).ok)return miss('这段关系已经处理，未扣费。');
    }
    let careerOutcome='';
    if(c.kind==='career'){
      const out=window.CareerDisclosure.expose(eng,area,c.id,rng);
      if(!out.ok)return miss(out.msg);
      affected+=Number(Boolean(out.impact));pending+=Number(Boolean(out.pending));
      careerOutcome=out.msg.replace('职业记录已由电台曝光。','');
    }
    if(c.kind==='pawn_feast'){
      const p=c.actors[0];
      const out=window.N2?.resolvePawnDisclosure?.(p.id,{rng})||{msg:''};
      careerOutcome=out.msg||'';
      affected+=Number(Boolean(out.ok&&out.kind!=='none'));
      divorced+=Number(Boolean(out.ended&&out.kind==='marriage'));
    }
    const [a,b]=c.actors;
    const careerStory=c.kind==='pawn_feast'?((Number(window.N2?.profile?.(a.id)?.fiftyShadesCount)||0)>0?`${a.name} 曾在金钱当铺参与「五十度灰」的传闻已被播出。`:`${a.name} 曾在金钱当铺参加人体盛宴的传闻已被播出。`):c.kind==='career'?`${a.name} 隐瞒的职业「${c.job}」已被播出。`:null;
    const story=careerStory||(c.kind==='outside'?`${a.name} 与 ${b.name} 原先未公开的第三者关系已被播出。`:
      c.kind==='neighbor'?`${a.name} 与 ${b.name} 的秘密友邻关系已被播出。`:`${a.name} 有已登记的不忠记录（历史消息）。`);
    const outcome=careerOutcome||(pending?` ${pending} 户婚姻等待处理县城来信。`:divorced?` ${divorced} 户夫妻离婚。`:affected?' 对应夫妻的关系下降。':' 没有影响现有婚姻。');
    if(!wallet){
      eng.state.money-=fee;
      eng.state.stats ||= {};
      eng.state.stats.totalExpense=(Number(eng.state.stats.totalExpense)||0)+fee;
    }
    const row={key:c.key,day:eng.state.day,district:area,story,outcome};
    eng.state.gossipRadioReports=[row,...reports(eng)].slice(0,maxReports);
    eng.state.gossipRadioAired=[...new Set([...aired(eng),c.key])];
    eng.addEventLog('八卦电台',htmlText(`【${area}】`+story+outcome),'affair');
    eng.saveGame();
    return {ok:true,msg:story+outcome,divorced,affected,pending};
  }

  const labels={outside:'第三者关系',neighbor:'秘密友邻关系',career:'隐瞒职业',pawn_feast:'当铺活动',history:'历史关系记录'};
  function choices(eng,scene){
    const area=district(scene);
    return enabled(eng)&&area&&eng.state.currentScene===scene
      ?pool(eng,area).map(c=>({key:c.key,kind:c.kind,names:c.actors.map(p=>p.name),label:labels[c.kind]||'已核实消息'})):[];
  }
  function pickerMarkup(){
    return '<details class="county-plan m3112-radio-pick"><summary>指定人物事件</summary>'+
      '<input type="search" data-radio-search placeholder="搜索人物姓名或事件" aria-label="搜索可播报事件">'+
      '<div data-radio-list></div><nav class="m3112-contact-pager" data-radio-pages aria-label="电台事件分页" hidden>'+
      '<button type="button" data-radio-prev class="btn-subtle">上一页</button><span data-radio-count role="status"></span>'+
      '<button type="button" data-radio-next class="btn-subtle">下一页</button></nav>'+
      '<p data-radio-selected role="status"></p><label data-radio-confirm-wrap hidden><input type="checkbox" data-radio-confirm> 确认公开这条消息</label>'+
      '<button type="button" data-radio-send class="btn-primary" disabled>支付 ¥3,000 并播报所选</button></details>';
  }
  function bindPicker(root,eng,scene,send){
    const panel=root.querySelector('.m3112-radio-pick');if(!panel)return;
    const at=s=>panel.querySelector(s),find=at('[data-radio-search]'),list=at('[data-radio-list]'),confirm=at('[data-radio-confirm]');
    let page=0,selected=null;
    const fold=value=>String(value).normalize('NFKC').trim().toLowerCase();
    const payment=at('[data-radio-send]');
    const select=event=>{
      selected=event;
      confirm.checked=false;at('[data-radio-confirm-wrap]').hidden=!event;
      at('[data-radio-selected]').textContent=event?'已选：'+event.names.join('、')+' · '+event.label:'';
      payment.disabled=true;
    };
    const draw=()=>{
      const key=fold(find.value),rows=choices(eng,scene).filter(r=>fold(r.names.join(' ')+' '+r.label).includes(key));
      if(selected&&!rows.some(x=>x.key===selected.key))select(null);
      const pages=Math.ceil(rows.length/6);page=Math.max(0,Math.min(page,pages-1));
      list.replaceChildren(...rows.slice(page*6,page*6+6).map(r=>{
        const button=document.createElement('button');
        button.type='button';button.className='btn-subtle';button.textContent=r.names.join('、')+' · '+r.label;
        button.setAttribute('aria-pressed',String(selected?.key===r.key));
        button.onclick=()=>{select(r);draw();};return button;
      }));
      if(!rows.length){const p=document.createElement('p');p.className='item-desc';p.textContent='没有符合条件且尚未公开的消息。';list.append(p);}
      at('[data-radio-pages]').hidden=pages<=1;
      at('[data-radio-prev]').disabled=page===0;at('[data-radio-next]').disabled=page+1>=pages;
      at('[data-radio-count]').textContent='第 '+(page+1)+' / '+pages+' 页';
    };
    find.oninput=()=>{page=0;select(null);draw();};
    at('[data-radio-prev]').onclick=()=>{page--;draw();};at('[data-radio-next]').onclick=()=>{page++;draw();};
    confirm.onchange=()=>{payment.disabled=!selected||!confirm.checked;};
    payment.onclick=()=>{if(!selected||!confirm.checked)return;const key=selected.key;select(null);send(key);if(panel.isConnected)draw();};
    draw();
  }

  function attach(ui){
    const base=ui.openEncounter, click=ui.handleWorldEntityClick;
    const setup=ent=>{
      const eng=window.GameEngine,scene=eng.state.currentScene,area=district(scene);
      const parent=document.getElementById('encounterActions');
      if(!parent||!enabled(eng)||!area)return;
      const box=document.createElement('details');
      box.className='county-plan profile-fold';box.id='encounterGossipRadio';
      box.style.gridColumn='1 / -1';
      box.innerHTML='<summary>八卦电台 · ¥3,000</summary><p class="item-desc" data-radio-help></p>'+
        '<button type="button" class="btn-subtle" id="radioBroadcast">支付 ¥3,000 并全县播报</button>'+
        '<p class="item-desc" role="status" id="radioFeedback"></p><details><summary>最近全县播报</summary><ul id="radioRecent"></ul></details>';
      box.querySelector('[data-radio-help]').textContent=area+'：随机公开一条已核实的关系消息。可能降低夫妻关系，甚至导致离婚。没有新消息不扣费。';
      box.insertAdjacentHTML('beforeend',pickerMarkup());
      const list=box.querySelector('#radioRecent'), status=box.querySelector('#radioFeedback');
      const refresh=()=>{
        list.replaceChildren(...reports(eng).filter(r=>r?.story).slice(0,5).map(r=>{
          const li=document.createElement('li');li.textContent='【'+r.district+'】'+r.story+r.outcome;return li;
        }));
        if(!list.children.length){
          const li=document.createElement('li');li.textContent='暂无播报。';list.append(li);
        }
      };
      const submit=box.querySelector('#radioBroadcast');
      const submitRadio=key=>{
        if(ui.activeEncounter!==ent)return;
        const out=broadcast(eng,scene,Math.random,key);status.textContent=out.msg;
        if(out.ok){refresh();ui.renderAll();}
      };
      submit.addEventListener('click',()=>submitRadio(null));
      refresh();parent.append(box);bindPicker(box,eng,scene,submitRadio);
    };
    ui.openEncounter=function(ent){
      if(ent?.type!=='staff'){
        const out=base.call(this,ent);setup(ent);return out;
      }
      if(!enabled(window.GameEngine))return click.call(this,ent);
      this.activeEncounter=ent;
      const drawer=document.getElementById('encounterDrawer');
      if(drawer.classList.contains('is-hidden'))this._encounterScrollSnap=this.captureScrollState();
      drawer.classList.remove('is-hidden');
      const portrait=document.getElementById('encounterPortrait');
      portrait.replaceChildren();portrait.onclick=null;portrait.classList.remove('clickable-avatar');portrait.removeAttribute('title');
      for(const [id,txt] of [['encounterName',ent.name||'前台小妹'],['encounterMeta','红线事务所 · 前台'],
        ['encounterSpeech','「掌柜放心出门跑街，店里我先奉茶留客。」'],['encounterClues',''],['encounterActions','']]){
        document.getElementById(id).textContent=txt;
      }
      setup(ent);
    };
    ui.handleWorldEntityClick=function(ent){
      if(ent?.type==='staff'&&enabled(window.GameEngine))return this.openEncounter(ent);
      return click.call(this,ent);
    };
  }
  window.GossipRadio={fee,broadcast,reports,attach,choices,pickerMarkup,bindPicker};
  attach(window.GameUI);
})();
