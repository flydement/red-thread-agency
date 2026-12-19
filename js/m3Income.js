'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const catalog=Object.freeze([
    Object.freeze({id:'sort',title:'早市分拣',scene:'market',shifts:1,days:2,energy:8,pay:110,detail:'清点到货的菜篮，按摊位编号分好。'}),
    Object.freeze({id:'tea',title:'茶馆轮班',scene:'teahouse',shifts:2,days:3,energy:12,pay:330,detail:'照顾拼桌客人，收班时整理账单。需要两个不同日期到岗。'}),
    Object.freeze({id:'station',title:'车站包裹协理',scene:'station',shifts:3,days:4,energy:18,pay:720,detail:'分拣并交接一批行李。收入更高，但须在期限内完成三次到岗。'})
  ]);
  const byId=new Map(catalog.map(x=>[x.id,x]));
  const bad=msg=>({ok:false,msg}),good=msg=>({ok:true,msg});
  const today=()=>E().state.day;
  const readyActor=()=>{const a=N()?.actor();return a?.age>=18&&N().playable(a)?a:null;};
  function view(){
    const a=readyActor();if(!a)return null;
    const day=today(), p=N().profile(a.id), record=p.sideJob;
    const job=byId.get(record?.id), count=Number.isSafeInteger(record?.done)?record.done:0;
    const progress=job&&Number.isSafeInteger(record.deadline)?Math.max(0,Math.min(job.shifts,count)):0;
    const active=job&&Number.isSafeInteger(record.deadline)?{...job,progress,deadline:record.deadline,expired:progress<job.shifts&&day>record.deadline,
      complete:progress===job.shifts}:null;
    const onShift=p.sideJobLastShift===day;
    let reason='';
    if(active&&!active.complete&&!active.expired){
      if(E().state.currentScene!==active.scene)reason='需要先到工作地点。';
      else if(onShift)reason='今天已完成一次兼职，下一次须等明天。';
      else if(N().getEnergy(a.id)<=active.energy)reason=`精力不足，须高于 ${active.energy}，以免耗尽。`;
    }
    const history=(Array.isArray(p.sideJobHistory)?p.sideJobHistory:[]).filter(r=>byId.has(r?.id)&&Number.isSafeInteger(r.day)&&r.day>0).slice(0,5);
    return {actorId:a.id,day,active,onShift,reason,history,offers:catalog,personal:N().balance(a.id,'personal'),energy:N().getEnergy(a.id)};
  }
  function act(kind,id){
    const v=view();if(!v)return bad('只能由当前成年人物亲自处理兼职。');
    const {actorId,active,day}=v,p=N().profile(actorId);
    if(kind==='hire'){
      const job=byId.get(id);
      if(!job||N().isNearDeath(actorId))return bad('当前不能接这项兼职。');
      if(active&&!active.expired)return bad('先完成或退出手上的兼职。');
      p.sideJob={id:job.id,deadline:day+job.days-1,done:0};N().save();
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
      N().spendEnergy(actorId,active.energy,'兼职到岗',{skipSuccubusHalve:true});
      p.sideJob.done=active.progress+1;p.sideJobLastShift=day;N().save();
      return good(`已到岗，工时 ${p.sideJob.done}/${active.shifts}，精力 −${active.energy}。`);
    }
    if(kind==='claim'&&active.complete){
      if(!N().credit(active.pay,actorId,{source:'personal'}))return bad('个人钱包暂不能收款，可以稍后再领。');
      p.sideJobHistory=[{id:active.id,day},...v.history].slice(0,5);
      delete p.sideJob;N().save();return good(`薪酬 ¥${active.pay} 已发到本人钱包，事务所账面不变。`);
    }
    return bad('需要完成全部工时后才能结算。');
  }
  function status(){
    const x=view()?.active;
    return !x||x.expired?'接一份本人的零工':x.complete?'工钱可领取':x.title+' '+x.progress+'/'+x.shifts+' 班';
  }
  function open(ui,feedback=''){
    const v=view();if(!v){ui.toast?.('请先切换到成年个人角色。','warn');return;}
    const esc=ui.escapeAttr, a=v.active, place=scene=>window.GAME_CONFIG.SCENES?.[scene]?.name||scene;
    ui.openModal(`<section id="m3Income" class="n2-street-panel"><header class="n2-street-top"><h2 class="section-heading">街区兼职</h2><button type="button" id="m3IncomeClose" class="btn-subtle">关闭</button></header>
      <p>本人的钱包 ¥${v.personal.toLocaleString('zh-CN')} · 精力 ${v.energy}/100</p>
      <p class="item-desc">每日最多一次到岗；完工可稍后领薪。薪酬不会进入共用钱包。</p>
      <p id="m3IncomeFeedback" role="status">${esc(feedback)}</p>
      ${a?`<article class="county-plan"><h3>${a.title}</h3><p>${esc(place(a.scene))} · 第 ${a.deadline} 天截止 · 工时 ${a.progress}/${a.shifts}</p>
        <p>${a.expired?'未在期限内完成，无法领薪。':a.complete?'全部工时已完成，薪酬可领取。':esc(v.reason||'已到达工作地点，可以开始当日班次。')}</p>
        <div class="county-choices">${a.complete?'<button class="btn-primary" data-m3-income-act="claim" type="button">领取本人薪酬</button>':
        `${a.expired?'':`<button class="btn-subtle" data-m3-income-travel="${a.scene}" type="button">去工作地点</button><button class="btn-primary" data-m3-income-act="shift" type="button" ${v.reason?'disabled':''}>到岗 · 精力 −${a.energy}</button>`}
          <button class="btn-subtle" data-m3-income-act="drop" type="button">${a.expired?'清除已过期兼职':'放弃兼职（未结算不发薪）'}</button>`}</div></article>`:''}
      ${(!a||a.expired)?v.offers.map(j=>`<article class="county-plan"><h3>${j.title}</h3><p>${j.detail}</p><p>${esc(place(j.scene))} · ${j.days} 天内上班 ${j.shifts} 次 · 每次精力 −${j.energy} · 完工 ¥${j.pay}</p>
      <button class="btn-subtle" type="button" data-m3-income-act="hire" data-m3-income-id="${j.id}">接下兼职</button></article>`).join(''):''}
      ${v.history.length?`<details class="county-plan"><summary>最近领薪 · ${v.history.length} 笔</summary><ul>${v.history.map(r=>`<li>第 ${r.day} 天 · ${byId.get(r.id).title} · +¥${byId.get(r.id).pay}</li>`).join('')}</ul></details>`:''}</section>`,'n2-street-modal');
    const pane=document.getElementById('m3Income');
    pane.querySelectorAll('[data-m3-income-act]').forEach(btn=>btn.onclick=()=>{
      if(readyActor()?.id!==v.actorId)return;
      const out=act(btn.dataset.m3IncomeAct,btn.dataset.m3IncomeId);
      if(out.ok){ui.renderAll?.();open(ui,out.msg);}
      else pane.querySelector('#m3IncomeFeedback').textContent=out.msg;
    });
    pane.querySelector('[data-m3-income-travel]')?.addEventListener('click',event=>{
      if(readyActor()?.id!==v.actorId)return;
      const out=window.N2Town.travel(event.currentTarget.dataset.m3IncomeTravel);
      open(ui,out.ok?'已到工作地点。':out.msg);
    });
    pane.querySelector('#m3IncomeClose').onclick=()=>ui.closeModal();
  }
  window.M3Income={open,view,act,status};
})();
