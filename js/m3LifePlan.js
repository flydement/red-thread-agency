'use strict';
// Personal goals are awarded for existing, attributable in-game actions, never office actions.
(()=>{
  const N=()=>window.N2,E=()=>window.GameEngine, day=()=>E().state.day;
  const lanes=Object.freeze({
    career:{label:'立足临江',description:'在不同游戏日完成工作，稳住每周收入。',unit:'个工作日',titles:['准时到岗','街区行家','临江劳模'],goals:[2,3,4],awards:[120,215,320],go:'去工作',open:ui=>window.N2Work.open(ui,{onBack:()=>open(ui)})},
    town:{label:'街坊熟面孔',description:'到不同街区帮当地熟人做一件小事。',unit:'个帮忙街区',titles:['街坊帮手','热心邻里','临江百事通'],goals:[2,3,4],awards:[140,240,345],go:'到街景帮忙',open:ui=>{ui.closeModal();ui.setTab('matchboard');ui.focusWorld?.();}},
    social:{label:'有人同行',description:'与不同的熟人完成个人邀约。双方都要签到，即时互动不计。',unit:'位实际同行者',titles:['相约出门','有来有往','临江好伙伴'],goals:[1,2,3],awards:[150,260,370],go:'安排邀约',open:ui=>window.N2Life.open(ui,'invite')},
    beauty:{label:'美丽的负担',description:'按顺序完成职业、档案人数和活动三项里程碑。',titles:['初入夜场','识人渐广','赴宴留记'],goals:[1,20,1],awards:[180,300,450],
      objectives:['成为失足妇女或脱衣舞女','档案中的性交人数达到 20 人','完成人体盛宴至少 1 场'],units:['项','人','场'],cumulative:true}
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
  const available=lane=>lane!=='beauty'||window.M3Experience?.enabled(E())===true;
  function milestone(a,level){
    if(level===0)return Number(['失足妇女','脱衣舞女'].includes(a.job));
    if(level===1){
      const count=window.M386ExperienceDetails?.peopleCount(E(),a.id)??0n;
      return Number(count<20n?count:20n);
    }
    const p=N().profile(a.id),saved=E().state.m36Experience?.['p:'+a.id]?.details386;
    return Number([p?.bodyFeastCount,a.bodyFeastCount,saved?.feasts].some(x=>
      (typeof x==='number'&&Number.isSafeInteger(x)&&x>0)||(typeof x==='string'&&/^\d+$/.test(x)&&BigInt(x)>0n)));
  }
  const objective=(row,level)=>row.objectives?.[level]??(row.goals[level]+' '+row.unit);
  function progressFor(a,x,now){
    const lane=Object.hasOwn(lanes,x?.lane)&&available(x.lane)?x.lane:null;
    const valid=lane&&Number.isSafeInteger(x.start)&&x.start>0&&x.end===x.start+6&&x.start<=now&&
      Number.isInteger(x.level)&&x.level>=0&&x.level<3;
    if(!valid)return null;
    const goal=lanes[lane].goals[x.level],award=lanes[lane].awards[x.level];
    const earned=Number.isSafeInteger(x.earnedDay)&&x.earnedDay>=x.start&&x.earnedDay<=x.end&&x.earnedDay<=now;
    const before=new Set(Array.isArray(x.before)?x.before:[]);
    // A legacy plan may prove timely completion using dated evidence.
    const progress=earned?goal:lanes[lane].cumulative?(now<=x.end?milestone(a,x.level):0):
      new Set(evidence(a,lane,x.start,x.end).filter(row=>row.day!==x.start||!before.has(row.id)).map(row=>row.id)).size;
    const completed=progress>=goal;
    return {...x,progress,expired:now>x.end&&!completed&&!x.claimed,completedInTime:completed,goal,award};
  }
  function bankCompleted(eng){
    if(!eng||eng!==E())return;
    const now=eng.state.day,profiles=eng.state.n2?.profiles||{};
    const pending=new Map(Object.entries(profiles).flatMap(([key,p])=>{
      const x=p?.m3LifePlan?.active;
      return key.startsWith('p:')&&x&&!x.claimed&&!x.earnedDay&&now<=x.end?[[key.slice(2),x]]:[];
    }));
    if(!pending.size)return;
    for(const a of N()?.people?.()||[]){
      const x=pending.get(a.id);
      if(a.age<18||!x)continue;
      if(progressFor(a,x,now)?.completedInTime)x.earnedDay=now;
    }
  }
  function view(){
    const a=activeActor(),now=day();
    if(!a||!Number.isSafeInteger(now)||now<1)return null;
    const p=source(a);
    return {a,now,tiers:Object.fromEntries(Object.keys(lanes).map(k=>[k,tier(p,k)])),
      active:progressFor(a,p.active,now),next:Number.isSafeInteger(p.next)?p.next:0};
  }
  const saved=()=>{try{return N().save()!==false;}catch{return false;}};
  const restoreField=(object,key,had,before)=>{if(had)object[key]=before;else delete object[key];};
  function start(lane){
    const v=view();
    if(!v||(!Object.hasOwn(lanes,lane)||!available(lane)))return fail('当前不能开启这个生活目标。');
    if(v.active&&!(v.active.expired||v.active.claimed))return fail('已有进行中的生活目标。');
    if(v.next>v.now)return fail('本期已经安排过目标，下一期再来。');
    const level=v.tiers[lane];
    if(level>=3)return fail('这条路线已经完成。');
    const p=N().profile(v.a.id),end=v.now+6;
    const had=Object.hasOwn(p,'m3LifePlan'),before=p.m3LifePlan;
    const earned=lanes[lane].cumulative&&milestone(v.a,level)>=lanes[lane].goals[level];
    p.m3LifePlan={tiers:v.tiers,next:end+1,active:{lane,level,start:v.now,end,
      before:[...new Set(evidence(v.a,lane,v.now,v.now).map(row=>row.id))],claimed:false,...(earned?{earnedDay:v.now}:{})}};
    if(!saved()){restoreField(p,'m3LifePlan',had,before);return fail('存档失败，未开启生活计划。');}
    return {ok:true,msg:'已开始 '+lanes[lane].label+'，第 '+end+' 天结束。'};
  }
  function claim(){
    const v=view(),x=v?.active;
    if(!x||x.claimed||x.expired||x.progress<x.goal||x.level!==v.tiers[x.lane])
      return fail('任务未完成、已领取或已过期限。');
    const p=N().profile(v.a.id),plan=p.m3LifePlan,balance=p.personalBalance;
    if(!N().credit(x.award,v.a.id,{source:'personal',ledger:['career','town','social'].includes(x.lane)?'plan':undefined}))return fail('个人钱包已满，尚未领取。');
    p.m3LifePlan={...plan,tiers:{...v.tiers,[x.lane]:x.level+1},active:{...plan.active,claimed:true,completed:v.now}};
    if(!saved()){p.personalBalance=balance;p.m3LifePlan=plan;return fail('存档失败，奖金与称号尚未领取。');}
    return {ok:true,msg:'解锁「'+lanes[x.lane].titles[x.level]+'」 · 个人钱包 +'+cash(x.award)};
  }
  const status=()=>{const v=view(),x=v?.active;return x&&!x.expired&&!x.claimed?
    lanes[x.lane].label+(x.completedInTime?' · 待领奖':' '+Math.min(x.progress,x.goal)+'/'+x.goal):v?.next>v?.now?'下期第 '+v.next+' 天':(Object.keys(lanes).filter(available).length+' 条路线，任选一条');};
  function open(ui,feedback=''){
    const v=view();
    if(!v)return ui.toast('请先选择成年角色。','warn');
    const {active:x}=v,l=x?lanes[x.lane]:null;
    const disabled=Boolean(x&&!x.expired&&!x.claimed)||v.next>v.now;
    ui.openModal(`<section id="m3LifePlan" class="n2-street-panel m341-action-panel">
      <header class="n2-street-top"><h2 class="section-heading">临江生活计划</h2><button class="btn-subtle" id="m3PlanClose" type="button">关闭</button></header>

      <p role="status" id="m3PlanFeedback" ${feedback?'':'hidden'}>${ui.escapeAttr(feedback)}</p>
      ${x?`<article class="county-plan"><h3>${l.label} · 第 ${x.level+1} 阶</h3>
        <p>${x.claimed?'已领取 · '+l.titles[x.level]:x.expired?'已过期，本期未领奖':x.completedInTime?'已完成，可以领取':'进行中'} · 第 ${x.start}–${x.end} 天</p>
        <p class="m3109-current-objective">${objective(l,x.level)}</p>
        <div class="m341-metrics"><span>进度 <strong>${Math.min(x.progress,x.goal)} / ${x.goal} ${l.units?.[x.level]??l.unit}</strong></span><span>奖金 <strong>${cash(x.award)}</strong></span></div>
        <progress class="m341-progress" aria-label="生活计划进度" value="${Math.min(x.progress,x.goal)}" max="${x.goal}"></progress>
        ${x.claimed||x.expired?'':`<div class="county-choices">
          ${l.open?`<button class="btn-subtle" type="button" id="m3PlanJump">${l.go}</button>`:''}
          <button class="btn-primary" type="button" id="m3PlanClaim" ${x.progress<x.goal?'disabled':''}>领取称号与奖金</button></div>`}</article>`:''}
      ${disabled?`<p class="item-desc">${x?.completedInTime&&!x.claimed&&v.next<=v.now?'领取后可安排下一期。':'下一次可选：第 '+v.next+' 天。'}</p>`:''}
      <details class="m3109-plan-fold" ${disabled?'':'open'}><summary>${disabled?'查看路线':'选择本期路线'}</summary>
      <div class="m3109-plan-cards">${Object.entries(lanes).filter(([id])=>available(id)).map(([id,row])=>{
        const level=v.tiers[id],current=x?.lane===id&&!x.claimed&&!x.expired;
        return `<article class="m3109-plan-card${current?' is-current':''}">
          <div class="m3109-plan-card-head"><h3>${row.label}</h3><span aria-label="已完成 ${level} 阶，共 3 阶">${level}/3</span></div>
          <p>${row.description}</p>
          ${row.objectives?`<ol class="m3109-stage-list">${row.objectives.map((text,i)=>`<li${i===level?' aria-current="step"':''}>${text}</li>`).join('')}</ol>`:''}
          <div class="m3109-plan-card-foot">${level<3?
            `<div><strong>${row.objectives?'第 '+(level+1)+' 阶':objective(row,level)}</strong><small>奖金 ${cash(row.awards[level])}</small></div>
            <button class="btn-subtle" data-m3-plan="${id}" type="button" ${disabled?'disabled':''}>${current?'进行中':'选择路线'}</button>`:
            '<strong>已完成全部三阶</strong>'}</div>
        </article>`;
      }).join('')}</div></details>
      <details class="m3109-plan-fold"><summary>玩法说明</summary><p>每七天选一条路线，各有三阶称号。按期完成后，称号和奖金会保留到领取为止。奖金进个人钱包，不计事务所业绩。${available('beauty')?'「美丽的负担」读取已有的职业和累计记录，其他路线只计选定后的进度。':'选定路线后开始记录进度。'}</p></details>
    </section>`,'n2-street-modal m341-action-sheet');
    const root=document.getElementById('m3LifePlan');
    document.getElementById('modalSheet').scrollTop=0;
    const act=fn=>{if(N().actor()?.id!==v.a.id)return ui.closeModal();const out=fn();if(out.ok)ui.renderAll();open(ui,out.msg);};
    root.querySelectorAll('[data-m3-plan]').forEach(btn=>btn.onclick=()=>act(()=>start(btn.dataset.m3Plan)));
    root.querySelector('#m3PlanClaim')?.addEventListener('click',()=>act(claim));
    root.querySelector('#m3PlanJump')?.addEventListener('click',()=>{if(N().actor()?.id===v.a.id)l.open(ui);});
    root.querySelector('#m3PlanClose').onclick=()=>ui.closeModal();
  }
  window.M3LifePlan={open,start,claim,view,status,bankCompleted};
})();
