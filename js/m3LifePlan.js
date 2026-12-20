'use strict';
// Personal goals are awarded for existing, attributable in-game actions, never office actions.
(()=>{
  const N=()=>window.N2,E=()=>window.GameEngine, day=()=>E().state.day;
  const lanes=Object.freeze({
    career:{label:'立足临江',description:'在不同游戏日完成工作，稳住每周收入。',unit:'个工作日',titles:['准时到岗','街区行家','临江劳模'],goals:[2,3,4],awards:[120,215,320],go:'去工作',open:ui=>window.N2Work.open(ui,{onBack:()=>open(ui)})},
    town:{label:'街坊熟面孔',description:'到不同街区帮当地熟人做一件小事。',unit:'个帮忙街区',titles:['街坊帮手','热心邻里','临江百事通'],goals:[2,3,4],awards:[140,240,345],go:'到街景帮忙',open:ui=>{ui.closeModal();ui.setTab('matchboard');ui.focusWorld?.();}},
    social:{label:'有人同行',description:'与不同的熟人完成个人邀约。双方都要签到，即时互动不计。',unit:'位实际同行者',titles:['相约出门','有来有往','临江好伙伴'],goals:[1,2,3],awards:[150,260,370],go:'安排邀约',open:ui=>window.N2Life.open(ui,'invite')}
  });
  const fail=msg=>({ok:false,msg});
  const activeActor=()=>{const a=N().actor();return a&&a.age>=18?a:null;};
  const mapObject=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  const source=a=>mapObject(N().profile(a.id).m3LifePlan);
  const tier=(p,lane)=>Math.min(3,Math.max(0,Number.isInteger(p.tiers?.[lane])?p.tiers[lane]:0));
  const cash=n=>'¥'+n.toLocaleString('zh-CN');
  function evidence(a,lane,start,end){
    const inside=d=>Number.isSafeInteger(d)&&d>=start&&d<=end&&d<=day();
    const p=N().profile(a.id);
    if(lane==='career')return (Array.isArray(p.work?.history)?p.work.history:[]).filter(r=>inside(r?.day)).map(r=>({id:String(r.day),day:r.day}));
    if(lane==='town')return Object.entries(mapObject(p.neighborhoods))
      .filter(([id,r])=>Object.hasOwn(window.GAME_CONFIG.SCENES,id)&&inside(r?.helped)).map(([id,r])=>({id,day:r.helped}));
    if(lane!=='social')return [];
    const rows=E().state.n2Outings;
    return (Array.isArray(rows)?rows:[]).filter(r=>r?.status==='done'&&!r.kind&&!r.forcedImmediate&&
      inside(r.completed)&&(r.from===a.id||r.to===a.id)&&r.from!==r.to&&typeof r.from==='string'&&typeof r.to==='string'&&
      Array.isArray(r.attendance)&&r.attendance.includes(r.from)&&r.attendance.includes(r.to))
      .map(r=>({id:r.from===a.id?r.to:r.from,day:r.completed}));
  }
  function view(){
    const a=activeActor(),now=day();
    if(!a||!Number.isSafeInteger(now)||now<1)return null;
    const p=source(a),x=p.active;
    const lane=Object.hasOwn(lanes,x?.lane)?x.lane:null;
    const valid=lane&&Number.isSafeInteger(x.start)&&x.start>0&&x.end===x.start+6&&x.start<=now&&
      Number.isInteger(x.level)&&x.level>=0&&x.level<3;
    const before=new Set(Array.isArray(x?.before)?x.before:[]);
    const progress=valid?new Set(evidence(a,lane,x.start,x.end)
      .filter(row=>row.day!==x.start||!before.has(row.id)).map(row=>row.id)).size:0;
    return {a,now, tiers:Object.fromEntries(Object.keys(lanes).map(k=>[k,tier(p,k)])),
      active:valid?{...x,progress,expired:now>x.end,goal:lanes[lane].goals[x.level],award:lanes[lane].awards[x.level]}:null,
      next:Number.isSafeInteger(p.next)?p.next:0};
  }
  function start(lane){
    const v=view();
    if(!v||!Object.hasOwn(lanes,lane))return fail('当前不能开启这个生活目标。');
    if(v.active&&!(v.active.expired||v.active.claimed))return fail('已有进行中的生活目标。');
    if(v.next>v.now)return fail('本期已经安排过目标，下一期再来。');
    const level=v.tiers[lane];
    if(level>=3)return fail('这条路线已经完成。');
    const p=N().profile(v.a.id),end=v.now+6;
    p.m3LifePlan={tiers:v.tiers,next:end+1,active:{lane,level,start:v.now,end,before:[...new Set(evidence(v.a,lane,v.now,v.now).map(row=>row.id))],claimed:false}};
    N().save();
    return {ok:true,msg:'已开始 '+lanes[lane].label+'，第 '+end+' 天结束。'};
  }
  function claim(){
    const v=view(),x=v?.active;
    if(!x||x.claimed||x.expired||x.progress<x.goal||x.level!==v.tiers[x.lane])
      return fail('任务未完成、已领取或已过期限。');
    if(!N().credit(x.award,v.a.id,{source:'personal'}))return fail('个人钱包已满，尚未领取。');
    const p=N().profile(v.a.id).m3LifePlan;
    p.tiers={...v.tiers,[x.lane]:x.level+1};p.active.claimed=true;p.active.completed=v.now;
    N().save();
    return {ok:true,msg:'解锁「'+lanes[x.lane].titles[x.level]+'」 · 个人钱包 +'+cash(x.award)};
  }
  const status=()=>{const v=view(),x=v?.active;return x&&!x.expired&&!x.claimed?
    lanes[x.lane].label+' '+Math.min(x.progress,x.goal)+'/'+x.goal:v?.next>v?.now?'下期第 '+v.next+' 天':'三条路线，任选一条';};
  function open(ui,feedback=''){
    const v=view();
    if(!v)return ui.toast('请先选择成年角色。','warn');
    const {active:x}=v,l=x?lanes[x.lane]:null;
    const disabled=Boolean(x&&!x.expired&&!x.claimed)||v.next>v.now;
    ui.openModal(`<section id="m3LifePlan" class="n2-street-panel m341-action-panel">
      <header class="n2-street-top"><h2 class="section-heading">临江生活计划</h2><button class="btn-subtle" id="m3PlanClose" type="button">关闭</button></header>

      <p role="status" id="m3PlanFeedback">${ui.escapeAttr(feedback)}</p>
      ${x?`<article class="county-plan"><h3>${l.label} · 第 ${x.level+1} 阶</h3>
        <p>${x.claimed?'已领取 · '+l.titles[x.level]:x.expired?'已过期，本期未领奖':x.progress>=x.goal?'已完成，可以领取':'进行中'} · 第 ${x.start}–${x.end} 天</p>
        <div class="m341-metrics"><span>进度 <strong>${Math.min(x.progress,x.goal)} / ${x.goal} ${l.unit}</strong></span><span>奖金 <strong>${cash(x.award)}</strong></span></div>
        <progress class="m341-progress" aria-label="生活计划进度" value="${Math.min(x.progress,x.goal)}" max="${x.goal}"></progress>
        ${x.claimed||x.expired?'':`<div class="county-choices">
          <button class="btn-subtle" type="button" id="m3PlanJump">${l.go}</button>
          <button class="btn-primary" type="button" id="m3PlanClaim" ${x.progress<x.goal?'disabled':''}>领取称号与奖金</button></div>`}</article>`:''}
      ${disabled?`<p class="item-desc">下一次可选：第 ${v.next} 天。</p>`:''}
      <details class="county-plan m341-detail" ${disabled?'':'open'}><summary>${disabled?'查看三条路线':'选择本期路线'}</summary>
      <div class="n2-todo-grid m341-cards">${Object.entries(lanes).map(([id,row])=>{
        const level=v.tiers[id];
        return `<article class="county-plan"><h3>${row.label} · ${level}/3</h3><p>${row.description}</p>
          ${level?`<p class="item-desc">已获：${row.titles.slice(0,level).join('、')}</p>`:''}
          ${level<3?`<p>下一阶：${row.goals[level]} ${row.unit} · ${cash(row.awards[level])}</p>
          <button class="btn-subtle" data-m3-plan="${id}" type="button" ${disabled?'disabled':''}>选择此路线</button>`:'<p>已完成全部三阶。</p>'}</article>`;
      }).join('')}</div></details>
      <details class="county-plan m341-detail"><summary>玩法说明</summary><p>每七天选一条路线，各有三阶称号。奖金进个人钱包，不计事务所业绩。选定路线后才开始记录进度。</p></details>
    </section>`,'n2-street-modal m341-action-sheet');
    const root=document.getElementById('m3LifePlan');
    document.getElementById('modalSheet').scrollTop=0;
    const act=fn=>{if(N().actor()?.id!==v.a.id)return ui.closeModal();const out=fn();if(out.ok)ui.renderAll();open(ui,out.msg);};
    root.querySelectorAll('[data-m3-plan]').forEach(btn=>btn.onclick=()=>act(()=>start(btn.dataset.m3Plan)));
    root.querySelector('#m3PlanClaim')?.addEventListener('click',()=>act(claim));
    root.querySelector('#m3PlanJump')?.addEventListener('click',()=>{if(N().actor()?.id===v.a.id)l.open(ui);});
    root.querySelector('#m3PlanClose').onclick=()=>ui.closeModal();
  }
  window.M3LifePlan={open,start,claim,view,status};
})();
