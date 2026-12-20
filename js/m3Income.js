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
  const all=Object.freeze([...catalog,...advanced,...specials]);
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
  function view(){
    const a=readyActor();if(!a)return null;
    const day=today(), p=N().profile(a.id), record=p.sideJob;
    const job=byId.get(record?.id), count=Number.isSafeInteger(record?.done)?record.done:0;
    const progress=job&&Number.isSafeInteger(record.deadline)?Math.max(0,Math.min(job.shifts,count)):0;
    const active=job&&Number.isSafeInteger(record.deadline)?{...job,pay:payFor(job,record.proBonus===true),proBonus:record.proBonus===true,progress,deadline:record.deadline,expired:progress<job.shifts&&day>record.deadline,
      complete:progress===job.shifts}:null;
    const onShift=p.sideJobLastShift===day;
    const scene=E().state.currentScene;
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
      else if(N().getEnergy(a.id)<=workCost(a.id,active.energy))reason=`精力不足，须高于 ${workCost(a.id,active.energy)}，以免耗尽。`;
    }
    const history=(Array.isArray(p.sideJobHistory)?p.sideJobHistory:[]).filter(r=>byId.has(r?.id)&&Number.isSafeInteger(r.day)&&r.day>0).slice(0,5);
    const rep=reputation(p,day);
    const venueInfo=job=>{const points=pointsFor(rep,job.scene);return {scene:job.scene,points,tier:level(points)};};
    const venues=catalog.map(venueInfo),specialVenues=specials.map(venueInfo);
    const featured=specials[specialIndex(day)];
    const proBonus=pro(a.id);
    const offers=[featured,...catalog,...advanced].map(job=>({...job,pay:payFor(job,proBonus),proBonus,featured:job===featured,locked:Boolean(job.unlock&&pointsFor(rep,job.scene)<job.unlock)}));
    return {actorId:a.id,day,scene,rotationEnd:rotationEnd(day),active,onShift,reason,history,venues,specialVenues,offers,personal:N().balance(a.id,'personal'),energy:N().getEnergy(a.id)};
  }
  function act(kind,id){
    const v=view();if(!v)return bad('只能由当前成年人物亲自处理兼职。');
    const {actorId,active,day}=v,p=N().profile(actorId);
    if(kind==='hire'){
      const job=byId.get(id);
      if(!job||N().isNearDeath(actorId))return bad('当前不能接这项兼职。');
      if(specialIds.has(job.id)&&job.id!==specials[specialIndex(day)].id)return bad('这份限时招工已下架，请选择当前的招工。');
      if(job.unlock&&pointsFor(reputation(p,day),job.scene)<job.unlock)return bad('该地点的个人口碑尚未达标，先完成基础兼职。');
      if(active&&!active.expired)return bad('先完成或退出手上的兼职。');
      const proBonus=pro(actorId);
      p.sideJob={id:job.id,deadline:day+job.days-1,done:0,...(proBonus?{proBonus:true}:{})};N().save();
      return good(`已接下「${job.title}」。记得在第 ${p.sideJob.deadline} 天前到岗。`);
    }
    if(!active)return bad('目前没有兼职。');
    if(kind==='drop'){
      if(active.complete)return bad('已完工的兼职请直接结算。');
      delete p.sideJob;N().save();return good('已结束本次兼职，未结算的工时不发薪。');
    }
    if(kind==='shift'){
      if(active.expired||active.complete)return bad('本兼职已到期或已经完工。');
      if(v.reason)return bad(v.reason);
      const paid=N().spendEnergy(actorId,active.energy,'兼职到岗',{skipSuccubusHalve:true,bodyActivity:'work'});
      p.sideJob.done=active.progress+1;p.sideJobLastShift=day;N().save();
      return good(`已到岗，工时 ${p.sideJob.done}/${active.shifts}，精力 −${paid.spent}。`);
    }
    if(kind==='claim'&&active.complete){
      if(!N().credit(active.pay,actorId,{source:'personal'}))return bad('个人钱包暂不能收款，可以稍后再领。');
      const rep=reputation(p,day),before=pointsFor(rep,active.scene),after=Math.min(50,before+(active.unlock?2:1));
      p.sideJobReputation={...rep,[active.scene]:after};
      p.sideJobHistory=[{id:active.id,day,...(active.proBonus?{proBonus:true}:{})},...v.history].slice(0,5);
      delete p.sideJob;N().save();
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
  function open(ui,feedback='',options={}){
    const v=view();if(!v){ui.toast?.('请先切换到成年个人角色。','warn');return;}
    const esc=ui.escapeAttr, a=v.active, place=scene=>window.GAME_CONFIG.SCENES?.[scene]?.name||scene;
    const filter=options.filter||'all';
    const offers=v.offers.filter(j=>filter==='nearby'?j.scene===v.scene:filter==='available'?!j.locked:true);
    const rerender=(msg='',more={})=>open(ui,msg,{filter,onClose:options.onClose,...more});
    ui.openModal(`<section id="m3Income" class="n2-street-panel m341-action-panel"><header class="n2-street-top"><h2 class="section-heading">街坊兼职</h2><button type="button" id="m3IncomeClose" class="btn-subtle">关闭</button></header>
      <div class="m341-metrics"><span>个人钱包 <strong>¥${v.personal.toLocaleString('zh-CN')}</strong></span><span>精力 <strong>${N().energyText(v.actorId,v.energy)}</strong></span></div>
      <p id="m3IncomeFeedback" role="status" aria-live="polite">${esc(feedback)}</p>

      ${a?`<article class="county-plan"><h3>${a.title}</h3><p>${esc(place(a.scene))} · 第 ${a.deadline} 天截止 · 工时 ${a.progress}/${a.shifts}</p><p>完工 ¥${a.pay}${a.proBonus?' · 街坊能手 +20%':''}</p><progress class="m341-progress" value="${a.progress}" max="${a.shifts}" aria-label="兼职工时进度"></progress>
        <p>${!a.expired&&!a.complete?`剩余可到岗 ${a.shiftsLeft} 天，还需 ${a.shifts-a.progress} 班。 `:''}${a.expired?'未在期限内完成，无法领薪。':a.complete?'全部工时已完成，薪酬可领取。':esc(v.reason||'已到达工作地点，可以开始当日班次。')}</p>
        <div class="county-choices">${a.complete?'<button class="btn-primary" data-m3-income-act="claim" type="button">领取本人薪酬</button>':
        `${a.expired||a.impossible?'':`<button class="btn-subtle" data-m3-income-travel="${a.scene}" type="button">去工作地点</button><button class="btn-primary" data-m3-income-act="shift" type="button" ${v.reason?'disabled':''}>到岗 · 精力 −${workCost(v.actorId,a.energy)}</button>`}
          ${options.confirmDrop?`<p role="status">放弃后，本次已完成的 ${a.progress} 班不会发薪。</p><button class="btn-subtle" data-m3-income-act="drop" type="button">确认放弃</button><button class="btn-subtle" data-m3-income-keep type="button">保留兼职</button>`:
          `<button class="btn-subtle" data-m3-income-act="${!a.expired&&a.progress?'askDrop':'drop'}" type="button">${a.expired?'清除已过期兼职':'放弃兼职'}</button>`}`}</div></article>`:''}
      ${(!a||a.expired)?`<section class="m3-income-board"><h3>招工公告</h3><p class="item-desc">当前位置：${esc(place(v.scene))} · ${offers.length} 项</p>
      <div class="m3-income-filters" role="group" aria-label="筛选兼职">${[['all','全部'],['nearby','当前地点'],['available','可接兼职']].map(([key,label])=>`<button class="btn-subtle" data-m3-income-filter="${key}" type="button" aria-pressed="${filter===key}">${label}</button>`).join('')}</div>
      <div class="m341-cards">${offers.length?offers.map(j=>`<article class="county-plan"><h3>${j.title}</h3>${j.featured?`<p class="item-desc">限时招工 · 第 ${v.rotationEnd} 天结束</p>`:''}<div class="m341-metrics"><span>完工 <strong>¥${j.pay}</strong>${j.proBonus?' · 街坊能手':''}</span><span>${j.days} 天内 ${j.shifts} 班</span></div><p>${esc(place(j.scene))} · 每班精力 −${workCost(v.actorId,j.energy)}</p>
      <button class="btn-subtle" type="button" data-m3-income-act="hire" data-m3-income-id="${j.id}" ${j.locked?'disabled':''}>${j.locked?'当地口碑满 2 点解锁':'接下兼职'}</button><details class="m341-detail"><summary>工作内容</summary><p>${j.detail}</p></details></article>`).join(''):'<p class="county-plan">这个地点暂无兼职，切换「全部」查看其他街区。</p>'}</div></section>`:''}
      <details class="county-plan m341-detail"><summary>到岗与结算规则</summary><p>每天最多到岗一次；薪酬只进个人钱包。限时招工每两天轮换，接单后按各自工期执行。</p></details>
      <details class="county-plan m341-detail" id="m3IncomeReputation"><summary>地点口碑</summary>
      <p class="item-desc">基础领薪 +1，进阶 +2。早市、茶馆和车站的口碑满 2 点解锁对应进阶兼职；6 点为骨干。</p>
      <ul>${[...v.venues,...v.specialVenues].map(x=>`<li>${esc(place(x.scene))} · ${x.tier} · ${x.points} 点</li>`).join('')}</ul></details>
      ${v.history.length?`<details class="county-plan"><summary>最近领薪 · ${v.history.length} 笔</summary><ul>${v.history.map(r=>`<li>第 ${r.day} 天 · ${byId.get(r.id).title} · +¥${payFor(byId.get(r.id),r.proBonus===true)}</li>`).join('')}</ul></details>`:''}</section>`,'n2-street-modal m341-action-sheet');
    const pane=document.getElementById('m3Income');
    document.getElementById('modalSheet').scrollTop=0;
    const paneFocus=selector=>document.querySelector('#m3Income '+selector)?.focus({preventScroll:true});
    pane.querySelector('#m3IncomeFeedback').tabIndex=-1;
    pane.querySelectorAll('[data-m3-income-filter]').forEach(btn=>btn.onclick=()=>{
      const key=btn.dataset.m3IncomeFilter;
      rerender('',{filter:key});paneFocus(`[data-m3-income-filter="${key}"]`);
    });
    pane.querySelector('[data-m3-income-keep]')?.addEventListener('click',()=>{rerender();paneFocus('[data-m3-income-act="askDrop"]');});
    pane.querySelectorAll('[data-m3-income-act]').forEach(btn=>btn.onclick=()=>{
      if(readyActor()?.id!==v.actorId)return;
      if(btn.dataset.m3IncomeAct==='askDrop'){rerender('',{confirmDrop:true});paneFocus('[data-m3-income-keep]');return;}
      const out=act(btn.dataset.m3IncomeAct,btn.dataset.m3IncomeId);
      if(out.ok){ui.renderAll?.();rerender(out.msg);paneFocus('#m3IncomeFeedback');}
      else pane.querySelector('#m3IncomeFeedback').textContent=out.msg;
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
