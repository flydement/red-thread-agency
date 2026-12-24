'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const catalog=Object.freeze([
    Object.freeze({id:'sort',title:'早市分拣',scene:'market',shifts:1,days:2,energy:8,pay:110,detail:'清点到货的菜篮，按摊位编号分好。'}),
    Object.freeze({id:'tea',title:'茶馆轮班',scene:'teahouse',shifts:2,days:3,energy:12,pay:330,detail:'照顾拼桌客人，收班时整理账单。需要两个不同日期到岗。'}),
    Object.freeze({id:'station',title:'车站包裹协理',scene:'station',shifts:3,days:4,energy:18,pay:720,detail:'分拣并交接一批行李。收入更高，但须在期限内完成三次到岗。'})
  ]);
  const advanced=Object.freeze([
    Object.freeze({id:'sort-lead',title:'早市带班',scene:'market',shifts:2,days:3,energy:12,pay:340,unlock:2,detail:'带新来的摊工分拣到货，再核对两次交接。'}),
    Object.freeze({id:'tea-lead',title:'茶馆管事',scene:'teahouse',shifts:3,days:4,energy:16,pay:660,unlock:2,detail:'负责排班和拼桌客人的登记，每次交班要对账。'}),
    Object.freeze({id:'station-lead',title:'车站行李领班',scene:'station',shifts:4,days:5,energy:21,pay:1200,unlock:2,detail:'验收包裹、组织交接，确保四次班次交割无误。'})
  ]);
  const specials=Object.freeze([
    Object.freeze({id:'park-board',title:'江滨活动布置',scene:'park',shifts:1,days:2,energy:10,pay:155,detail:'帮领队摆好公共活动的路牌与折椅。'}),
    Object.freeze({id:'creative-stock',title:'文创市集盘货',scene:'creative_park',shifts:2,days:3,energy:14,pay:425,detail:'两次到岗，分别给寄售商品贴签并核对交接。'}),
    Object.freeze({id:'night-close',title:'夜市收摊协助',scene:'nightmarket',shifts:1,days:2,energy:14,pay:210,detail:'清点摊位桌椅，归还公用物品。游戏内任一时段均可到岗。'})
  ]);
  const canary=Object.freeze({id:'canary',title:'美丽金丝雀',scene:'nightclub',shifts:1,days:2,energy:10,pay:500,
    detail:'限失足妇女。与已固定的成年委托人分别确认，至少选择两项共同接受的项目。每符合一个偏好加 ¥150；全部满足再加 ¥300。'});
  const all=Object.freeze([...catalog,...advanced,...specials,canary]);
  const specialIndex=day=>Math.floor((day-1)/2)%specials.length;
  const rotationEnd=day=>day+(day%2);
  const specialIds=new Set(specials.map(j=>j.id));
  const level=points=>points>=6?'骨干':points>=2?'熟练':'见习';
  function reputation(p,day){
    const stored=p.sideJobReputation;
    if(stored&&typeof stored==='object'&&!Array.isArray(stored))return stored;
    const points={},seen=new Set();
    // M3.2 retained only five payments; use only those verified records.
    for(const r of (Array.isArray(p.sideJobHistory)?p.sideJobHistory:[]).slice(0,5)){
      const job=catalog.find(x=>x.id===r?.id);
      if(!job||!Number.isSafeInteger(r.day)||r.day<1||r.day>day)continue;
      const key=job.id+':'+r.day;if(seen.has(key))continue;seen.add(key);
      points[job.scene]=(points[job.scene]||0)+1;
    }
    return points;
  }
  const pointsFor=(r,scene)=>{
    const val=r[scene];
    return Number.isSafeInteger(val)?Math.max(0,Math.min(50,val)):0;
  };
  const byId=new Map(all.map(x=>[x.id,x]));
  const bad=msg=>({ok:false,msg}),good=msg=>({ok:true,msg});
  const today=()=>E().state.day;
  const readyActor=()=>{const a=N()?.actor();return a?.age>=18&&N().playable(a)?a:null;};
  const pro=id=>E().getUnspokenSecretEntries(id).some(entry=>entry.effect==='neighborhood_pro');
  const payFor=(job,bonus)=>bonus?Math.floor(job.pay*6/5):job.pay;
  const workCost=(id,raw)=>N().energyCost(id,raw,{skipSuccubusHalve:true,bodyActivity:'work'}).cost;
  const D=()=>window.M386ExperienceDetails;
  const licensed=a=>a?.job==='失足妇女'&&window.M3Experience?.enabled(E())===true;
  const canaryTypes=(a,b)=>D()?.clubRange(E(),a,b).filter(k=>k!=='intoxication')??[];
  function canaryEligible(a,b){
    return licensed(a)&&b&&N().playable(b)&&!N().isNearDeath(b.id)&&
      window.M3Experience.allowed(E(),a,b)&&b.n2DisclosurePreference!==false&&canaryTypes(a,b).length>=2;
  }
  function canaryPeer(a,day){
    if(!licensed(a))return null;
    const eligible=N().people().filter(b=>canaryEligible(a,b)).sort((x,y)=>x.id.localeCompare(y.id));
    if(!eligible.length)return null;
    let hash=2166136261;
    for(const c of JSON.stringify([a.id,day,'canary']))hash=Math.imul(hash^c.codePointAt(0),16777619);
    return eligible[(hash>>>0)%eligible.length];
  }
  const savedBonus=v=>Number.isSafeInteger(v)&&v>=0&&v<=3000?v:0;
  function quoteCanary(a,b,values,base){
    const allowed=canaryTypes(a,b),selected=[...new Set(values)];
    if(selected.length!==values.length||selected.some(k=>!allowed.includes(k)))return null;
    const preferred=D().preference(E(),b.id),hits=preferred.filter(k=>selected.includes(k)).length;
    const all=preferred.length>0&&hits===preferred.length,bonus=hits*150+(all?300:0);
    const cost=N().energyCost(a.id,canary.energy,{bodyActivity:'intimacy',intimacyPartners:[a,b],categoryItems:D().itemCount(selected)}).cost;
    return {selected,hits,all,bonus,cost,total:base+bonus};
  }
  function view(){
    const a=readyActor();if(!a)return null;
    const day=today(), p=N().profile(a.id), record=p.sideJob;
    const job=byId.get(record?.id), count=Number.isSafeInteger(record?.done)?record.done:0;
    const progress=job&&Number.isSafeInteger(record.deadline)?Math.max(0,Math.min(job.shifts,count)):0;
    const active=job&&Number.isSafeInteger(record.deadline)?{...job,pay:payFor(job,record.proBonus===true),proBonus:record.proBonus===true,progress,deadline:record.deadline,expired:progress<job.shifts&&day>record.deadline,
      complete:progress===job.shifts}:null;
    const onShift=p.sideJobLastShift===day;
    const scene=E().state.currentScene;
    if(active?.id==='canary'){
      active.peer=N().lookup(record.peer);
      active.bonus=savedBonus(record.bonus);
      active.basePay=active.pay;active.pay+=active.bonus;
    }
    if(active){
      active.shiftsLeft=Math.max(0,active.deadline-day+1-Number(onShift));
      active.impossible=!active.complete&&!active.expired&&active.shiftsLeft<active.shifts-active.progress;
    }
    let reason='';
    if(active&&!active.complete&&!active.expired){
      if(N().isNearDeath(a.id))reason='精力已耗尽，先到华佗诊所恢复。';
      else if(active.impossible)reason='剩余可到岗天数不足，无法完成这份兼职。';
      else if(scene!==active.scene)reason='需要先到工作地点。';
      else if(onShift)reason='今天已完成一次兼职，下一次须等明天。';
      else if(active.id==='canary'&&!canaryEligible(a,active.peer))reason='职业、双方意愿或委托人状态已改变，本班不能结算。';
      else if(active.id!=='canary'&&N().getEnergy(a.id)<=workCost(a.id,active.energy))reason=`精力不足，须高于 ${workCost(a.id,active.energy)}，以免耗尽。`;
    }
    const history=(Array.isArray(p.sideJobHistory)?p.sideJobHistory:[]).filter(r=>byId.has(r?.id)&&Number.isSafeInteger(r.day)&&r.day>0).slice(0,5);
    const rep=reputation(p,day);
    const venueInfo=job=>{const points=pointsFor(rep,job.scene);return {scene:job.scene,points,tier:level(points)};};
    const venues=catalog.map(venueInfo),specialVenues=specials.map(venueInfo);
    const featured=specials[specialIndex(day)];
    const proBonus=pro(a.id);
    const offers=[featured,...catalog,...advanced].map(job=>({...job,pay:payFor(job,proBonus),proBonus,featured:job===featured,locked:Boolean(job.unlock&&pointsFor(rep,job.scene)<job.unlock)}));
    if(window.M3Experience?.enabled(E())){
      const peer=canaryPeer(a,day);
      offers.push({...canary,pay:payFor(canary,proBonus),proBonus,locked:!peer,
        lockLabel:licensed(a)?'暂没有合适委托人':'仅限失足妇女'});
    }
    return {actorId:a.id,day,scene,rotationEnd:rotationEnd(day),active,onShift,reason,history,venues,specialVenues,offers,personal:N().balance(a.id,'personal'),energy:N().getEnergy(a.id)};
  }
  const saved=()=>{try{return N().save()!==false;}catch{return false;}};
  const snapshotFields=(object,keys)=>{
    const originals=keys.map(k=>[k,Object.getOwnPropertyDescriptor(object,k)]);
    return ()=>{for(const [k,d] of originals){if(d)Object.defineProperty(object,k,d);else delete object[k];}};
  };
  function act(kind,id,draft){
    const v=view();if(!v)return bad('只能由当前成年人物亲自处理兼职。');
    const {actorId,active,day}=v,p=N().profile(actorId);
    if(kind==='hire'){
      const job=byId.get(id);
      if(!job||N().isNearDeath(actorId))return bad('当前不能接这项兼职。');
      if(specialIds.has(job.id)&&job.id!==specials[specialIndex(day)].id)return bad('这份限时招工已下架，请选择当前的招工。');
      if(job.unlock&&pointsFor(reputation(p,day),job.scene)<job.unlock)return bad('该地点的个人口碑尚未达标，先完成基础兼职。');
      if(active&&!active.expired)return bad('先完成或退出手上的兼职。');
      const proBonus=pro(actorId),peer=job===canary?canaryPeer(readyActor(),day):null;
      if(job===canary&&!peer)return bad('需要失足妇女职业及合适的成年委托人。');
      const undo=snapshotFields(p,['sideJob']);
      p.sideJob={id:job.id,deadline:day+job.days-1,done:0,...(proBonus?{proBonus:true}:{}),...(peer?{peer:peer.id}:{})};
      if(!saved()){undo();return bad('未能保存，没有接下兼职。');}
      return good(`已接下「${job.title}」。记得在第 ${p.sideJob.deadline} 天前到岗。`);
    }
    if(!active)return bad('目前没有兼职。');
    if(kind==='drop'){
      if(active.complete)return bad('已完工的兼职请直接结算。');
      const undo=snapshotFields(p,['sideJob']);
      delete p.sideJob;
      if(!saved()){undo();return bad('未能保存，兼职没有结束。');}
      return good('已结束本次兼职，未结算的工时不发薪。');
    }
    if(kind==='shift'){
      if(active.expired||active.complete)return bad('本兼职已到期或已经完工。');
      if(v.reason)return bad(v.reason);
      if(active.id==='canary'){
        const a=readyActor(),b=active.peer;
        if(!draft||draft.peer!==b?.id||draft.actorConsent!==true||draft.peerConsent!==true||!Array.isArray(draft.types))
          return bad('请选择项目，由两位当事人分别确认。');
        const q=quoteCanary(a,b,draft.types,active.basePay);
        if(!q||q.selected.length<2)return bad('至少选择两项双方都接受的项目。');
        if(N().getEnergy(a.id)<q.cost)return bad('精力不足，共需 '+q.cost+' 点；未登记、未扣除。');
        const people=[a,b];
        const blocked=D().healthBlock?.(E(),people,{types:q.selected,confirmLow:true});if(blocked)return bad(blocked);
        if(!D().withTypes(E(),people,q.selected,()=>window.PrivateHistory.recordMany(E(),people,{activity:'canary'})))
          return bad('本班未能登记，未扣精力。');
        N().setEnergy(a.id,N().getEnergy(a.id)-q.cost);
        p.sideJob.done=1;p.sideJob.bonus=q.bonus;p.sideJobLastShift=day;N().save();
        return good('已完工，精力 −'+q.cost+'。可领取 ¥'+q.total+'（偏好奖励 ¥'+q.bonus+'）。');
      }
      const undo=snapshotFields(p,['sideJob','sideJobLastShift','energy','staminaReserve347']);
      const paid=N().spendEnergy(actorId,active.energy,'兼职到岗',{skipSuccubusHalve:true,bodyActivity:'work'});
      p.sideJob={...p.sideJob,done:active.progress+1};p.sideJobLastShift=day;
      if(!saved()){undo();return bad('未能保存，本班不会记工时或消耗精力。');}
      return good(`已到岗，工时 ${p.sideJob.done}/${active.shifts}，精力 −${paid.spent}。`);
    }
    if(kind==='claim'&&active.complete){
      const undo=snapshotFields(p,['personalBalance','sideJob','sideJobReputation','sideJobHistory']);
      if(!N().credit(active.pay,actorId,{source:'personal',ledger:active.id!=='canary'?'sidejob':undefined}))return bad('个人钱包暂不能收款，可以稍后再领。');
      const rep=reputation(p,day),before=pointsFor(rep,active.scene),after=Math.min(50,before+(active.unlock?2:1));
      p.sideJobReputation={...rep,[active.scene]:after};
      p.sideJobHistory=[{id:active.id,day,...(active.proBonus?{proBonus:true}:{}),...(active.bonus?{bonus:active.bonus}:{})},...v.history].slice(0,5);
      delete p.sideJob;
      if(!saved()){undo();return bad('未能保存，薪酬、口碑未变动，可重新领取。');}
      return good(`薪酬 ¥${active.pay} 已发到本人钱包，事务所账面不变。该地点个人口碑 +${after-before}（${level(after)}）${!specialIds.has(active.id)&&before<2&&after>=2?'，已解锁该地点进阶兼职':''}。`);
    }
    return bad('需要完成全部工时后才能结算。');
  }
  function status(){
    const x=view()?.active;
    return !x?'接一份本人的零工':x.expired?'兼职已过期':x.complete?'工钱可领取':x.impossible?'剩余工期不足':x.title+' '+x.progress+'/'+x.shifts+' 班';
  }
  function todo(){
    const v=view(),a=v?.active;
    if(!a)return '';
    if(a.complete)return '兼职工资可领 · ¥'+a.pay;
    if(a.expired||a.impossible)return '兼职已无法完成 · 查看处理';
    return '兼职 '+a.progress+'/'+a.shifts+' 班 · '+(v.onShift?'今日已到岗':'第 '+a.deadline+' 天截止');
  }
  function openCanary(ui,options={}){
    const v=view(),a=readyActor(),job=v?.active,b=job?.peer,back=msg=>open(ui,msg,options);
    if(job?.id!=='canary'||!b||job.complete||job.expired||v.reason)return back(v?.reason||'兼职已变化。');
    const esc=ui.escapeAttr,types=canaryTypes(a,b),favorites=new Set(D().preference(E(),b.id));
    ui.openModal(`<section id="m3112Canary" class="n2-street-panel m341-action-panel">
      <header class="n2-street-top"><h2 class="section-heading">美丽金丝雀</h2><button type="button" data-back class="btn-subtle">返回兼职</button></header>
      <p>本次委托人：<strong>${esc(b.name)}</strong> · ${b.age} 岁</p>
      <p class="item-desc">至少选两项。每项按原有精力规则单独计算；标为「偏好」的项目符合本次邀约偏好。</p>
      <div class="m3112-service-grid">${types.map(k=>`<label><input type="checkbox" data-service value="${k}"><span>${esc(D().actLabels[k].replace(/（[^（）]*）$/, ''))}${favorites.has(k)?'<small>偏好</small>':''}</span></label>`).join('')}</div>
      <p data-quote role="status"></p>
      <fieldset class="n2-consent"><legend>双方分别确认</legend>
        <label><input type="checkbox" data-actor> ${esc(a.name)}自愿确认所选项目</label>
        <label><input type="checkbox" data-peer> ${esc(b.name)}自愿确认所选项目</label></fieldset>
      <p data-feedback role="status"></p><button type="button" data-submit class="btn-primary" disabled>确认完工</button>
    </section>`,'n2-street-modal m341-action-sheet');
    const root=document.getElementById('m3112Canary'),q=s=>root.querySelector(s);
    document.getElementById('modalSheet').scrollTop=0;
    const selected=()=>[...root.querySelectorAll('[data-service]:checked')].map(x=>x.value);
    const sync=()=>{
      const values=selected(),quote=quoteCanary(a,b,values,job.basePay);
      if(!quote){q('[data-quote]').textContent='可以选择的项目已变化，请返回兼职重新打开。';q('[data-submit]').disabled=true;return;}
      q('[data-quote]').textContent=values.length?'已选 '+values.length+' 项 · 预计精力 −'+quote.cost+' · 奖励 ¥'+quote.bonus+' · 完工 ¥'+quote.total:'尚未选择项目';
      q('[data-submit]').disabled=values.length<2||!q('[data-actor]').checked||!q('[data-peer]').checked||N().getEnergy(a.id)<quote.cost;
    };
    root.addEventListener('change',event=>{
      if(event.target.matches('[data-service]'))q('[data-actor]').checked=q('[data-peer]').checked=false;
      sync();
    });
    q('[data-submit]').onclick=()=>{
      if(!root.isConnected||N().actor()?.id!==a.id)return;
      const out=act('shift',job.id,{peer:b.id,types:selected(),actorConsent:q('[data-actor]').checked,peerConsent:q('[data-peer]').checked});
      if(out.ok){ui.renderAll?.();back(out.msg);}
      else q('[data-feedback]').textContent=out.msg;
    };
    q('[data-back]').onclick=()=>back('');
    sync();
  }
  function open(ui,feedback='',options={}){
    const v=view();if(!v){ui.toast?.('请先切换到成年个人角色。','warn');return;}
    const esc=ui.escapeAttr, a=v.active, place=scene=>window.GAME_CONFIG.SCENES?.[scene]?.name||scene;
    const filter=options.filter||'all';
    const offers=v.offers.filter(j=>filter==='nearby'?j.scene===v.scene:filter==='available'?!j.locked:true);
    const size=5,pages=Math.max(1,Math.ceil(offers.length/size));
    const page=Math.max(0,Math.min(pages-1,Number.isInteger(options.page)?options.page:0));
    const visible=offers.slice(page*size,(page+1)*size);
    const rerender=(msg='',more={})=>open(ui,msg,{filter,page,onClose:options.onClose,...more});
    ui.openModal(`<section id="m3Income" class="n2-street-panel m341-action-panel"><header class="n2-street-top"><h2 class="section-heading">街坊兼职</h2><button type="button" id="m3IncomeClose" class="btn-subtle">关闭</button></header>
      <div class="m341-metrics"><span>个人钱包 <strong>¥${v.personal.toLocaleString('zh-CN')}</strong></span><span>精力 <strong>${N().energyText(v.actorId,v.energy)}</strong></span></div>
      <p id="m3IncomeFeedback" role="status" aria-live="polite" ${feedback?'':'hidden'}>${esc(feedback)}</p>

      ${a?`<article class="m3112-shift-card"><h3>${a.title}</h3><p>${esc(place(a.scene))} · 第 ${a.deadline} 天截止 · 工时 ${a.progress}/${a.shifts}</p><p>完工 ¥${a.pay}${a.proBonus?' · 街坊能手 +20%':''}</p><progress class="m341-progress" value="${a.progress}" max="${a.shifts}" aria-label="兼职工时进度"></progress>
        <p>${!a.expired&&!a.complete?`剩余可到岗 ${a.shiftsLeft} 天，还需 ${a.shifts-a.progress} 班。 `:''}${a.expired?'未在期限内完成，无法领薪。':a.complete?'全部工时已完成，薪酬可领取。':esc(v.reason||'已到达工作地点，可以开始当日班次。')}</p>
        <div class="county-choices">${a.complete?'<button class="btn-primary" data-m3-income-act="claim" type="button">领取本人薪酬</button>':
        `${a.expired||a.impossible?'':`<button class="btn-subtle" data-m3-income-travel="${a.scene}" type="button">去工作地点</button><button class="btn-primary" data-m3-income-act="shift" type="button" ${v.reason?'disabled':''}>${a.id==='canary'?'到岗 · 选择项目':'到岗 · 精力 −'+workCost(v.actorId,a.energy)}</button>`}
          ${options.confirmDrop?`<p role="status">放弃后，本次已完成的 ${a.progress} 班不会发薪。</p><button class="btn-subtle" data-m3-income-act="drop" type="button">确认放弃</button><button class="btn-subtle" data-m3-income-keep type="button">保留兼职</button>`:
          `<button class="btn-subtle" data-m3-income-act="${!a.expired&&a.progress?'askDrop':'drop'}" type="button">${a.expired?'清除已过期兼职':'放弃兼职'}</button>`}`}</div></article>`:''}
      ${(!a||a.expired)?`<section class="m3-income-board" id="m3128IncomeBoard"><h3>招工公告</h3><p class="item-desc">当前在 ${esc(place(v.scene))} · 共 ${offers.length} 项${pages>1?' · 第 '+(page+1)+' / '+pages+' 页':''}</p>
      <div class="m3-income-filters" role="group" aria-label="筛选兼职">${[['all','全部'],['nearby','当前地点'],['available','可接兼职']].map(([key,label])=>`<button class="btn-subtle" data-m3-income-filter="${key}" type="button" aria-pressed="${filter===key}">${label}</button>`).join('')}</div>
      <div class="m3112-work-cards">${visible.length?visible.map(j=>`<article class="m3112-work-card m3128-work-card">
       <header><h3>${esc(j.title)}</h3><strong aria-label="完工报酬">¥${j.pay.toLocaleString('zh-CN')}</strong></header>
       <div class="m3128-work-facts"><p>${esc(place(j.scene))}</p><p>${j.days} 天内 ${j.shifts} 班 · ${j.id==='canary'?'按项目扣精力':'每班精力 −'+workCost(v.actorId,j.energy)}</p></div>
       ${j.featured||j.proBonus?`<p class="item-desc m3128-work-tags">${[j.featured?'限时至第 '+v.rotationEnd+' 天':'',j.proBonus?'已含街坊能手加成':''].filter(Boolean).join(' · ')}</p>`:''}
       <div class="m3128-work-actions"><button class="btn-subtle" type="button" data-m3-income-act="hire" data-m3-income-id="${j.id}" ${j.locked?'disabled':''}>${j.locked?(j.lockLabel||'当地口碑满 2 点解锁'):'接下兼职'}</button>
       <details><summary>工作内容</summary><p>${esc(j.detail)}</p></details></div></article>`).join(''):'<p class="county-plan">没有符合当前筛选的兼职。</p>'}</div>
      ${pages>1?`<nav class="m3128-work-pages" aria-label="兼职翻页"><button class="btn-subtle" type="button" data-m3128-income-page="-1" ${page===0?'disabled':''}>上一页</button>
        <button class="btn-subtle" type="button" data-m3128-income-page="1" ${page===pages-1?'disabled':''}>下一页</button></nav>`:''}</section>`:''}
      <details class="county-plan m341-detail"><summary>到岗与结算规则</summary><p>每天最多到岗一次；薪酬只进个人钱包。限时招工每两天轮换，接单后按各自工期执行。</p></details>
      <details class="county-plan m341-detail" id="m3IncomeReputation"><summary>地点口碑</summary>
      <p class="item-desc">基础领薪 +1，进阶 +2。早市、茶馆和车站的口碑满 2 点解锁对应进阶兼职；6 点为骨干。</p>
      <ul>${[...v.venues,...v.specialVenues].map(x=>`<li>${esc(place(x.scene))} · ${x.tier} · ${x.points} 点</li>`).join('')}</ul></details>
      ${v.history.length?`<details class="county-plan"><summary>最近领薪 · ${v.history.length} 笔</summary><ul>${v.history.map(r=>`<li>第 ${r.day} 天 · ${byId.get(r.id).title} · +¥${payFor(byId.get(r.id),r.proBonus===true)+savedBonus(r.bonus)}</li>`).join('')}</ul></details>`:''}</section>`,'n2-street-modal m341-action-sheet');
    const pane=document.getElementById('m3Income');
    document.getElementById('modalSheet').scrollTop=0;
    const paneFocus=selector=>document.querySelector('#m3Income '+selector)?.focus({preventScroll:true});
    pane.querySelector('#m3IncomeFeedback').tabIndex=-1;
    pane.querySelectorAll('[data-m3-income-filter]').forEach(btn=>btn.onclick=()=>{
      const key=btn.dataset.m3IncomeFilter;
      rerender('',{filter:key,page:0});paneFocus(`[data-m3-income-filter="${key}"]`);
    });
    pane.querySelectorAll('[data-m3128-income-page]').forEach(button=>button.onclick=()=>{
      const delta=Number(button.dataset.m3128IncomePage);
      rerender('',{page:page+delta});
      document.getElementById('m3128IncomeBoard')?.scrollIntoView({block:'start'});
      paneFocus(`[data-m3128-income-page="${delta}"]:not(:disabled)`);
    });
    pane.querySelector('[data-m3-income-keep]')?.addEventListener('click',()=>{rerender();paneFocus('[data-m3-income-act="askDrop"]');});
    pane.querySelectorAll('[data-m3-income-act]').forEach(btn=>btn.onclick=()=>{
      if(readyActor()?.id!==v.actorId)return;
      if(btn.dataset.m3IncomeAct==='askDrop'){rerender('',{confirmDrop:true});paneFocus('[data-m3-income-keep]');return;}
      if(btn.dataset.m3IncomeAct==='shift'&&a?.id==='canary')return openCanary(ui,options);
      const out=act(btn.dataset.m3IncomeAct,btn.dataset.m3IncomeId);
      if(out.ok){ui.renderAll?.();rerender(out.msg);paneFocus('#m3IncomeFeedback');}
      else {const note=pane.querySelector('#m3IncomeFeedback');note.hidden=false;note.textContent=out.msg;}
    });
    pane.querySelector('[data-m3-income-travel]')?.addEventListener('click',event=>{
      if(readyActor()?.id!==v.actorId)return;
      const out=window.N2Town.travel(event.currentTarget.dataset.m3IncomeTravel);
      rerender(out.ok?'已到工作地点。':out.msg);
    });
    pane.querySelector('#m3IncomeClose').onclick=()=>{ui.closeModal();options.onClose?.();};
  }
  window.M3Income={open,view,act,status,todo};
})();
