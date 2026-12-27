'use strict';
// A seven-day personal challenge and real, finite wholesale orders. All rewards follow saved actions.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2;
 const ordinary=new Set(['market','park','milktea','teachers','station','mahjong','teahouse','nightmarket','morning_alley','creative_park','river_jog','office_plaza']);
 const int=(x,l,h)=>Number.isSafeInteger(x)&&x>=l&&x<=h;
 const dayOk=x=>int(x,1,Number.MAX_SAFE_INTEGER);
 const cash=x=>'¥'+Number(x||0).toLocaleString('zh-CN');
 const fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 const paths={
  work:{name:'踏实过一周',desc:'四个不同工作日，加一次公共街区帮忙。',title:'临江勤勉居民',reward:180,goals:[['work','完成工作日',4],['help','帮忙街区',1]]},
  town:{name:'熟面孔计划',desc:'前往四个不同公共街区，帮两处街区做小事。',title:'街坊百事通',reward:160,goals:[['visit','走访街区',4],['help','帮忙街区',2]]},
  business:{name:'一周好生意',desc:'三个不同营业日，并完成一次市集订单。',title:'临江经营能手',reward:250,goals:[['open','营业日',3],['order','市集订单',1]]},
  home:{name:'安稳小日子',desc:'三晚有效住所休息，且两日实际结算生活预算。',title:'安心生活家',reward:180,goals:[['night','住所休息日',3],['budget','预算结算日',2]]}
 };
 const week=d=>Math.floor((d-1)/7);
 const context=()=>{const e=E(),s=e.state,id=N().selectedId(),slot=e.saveSlot;return {e,s,id,valid:()=>!!id&&e.state===s&&e.saveSlot===slot&&N().selectedId()===id&&N().actor()?.id===id};};
 const read=p=>{
  const r=p?.r4TownWeek89, a=r?.active, history=(Array.isArray(r?.history)?r.history:[]).filter(h=>h&&Object.hasOwn(paths,h.path)&&dayOk(h.day)&&int(h.reward,0,250)).slice(0,60);
  if(!a||!Object.hasOwn(paths,a.path)||!dayOk(a.start)||!dayOk(a.end)||a.end!==a.start+6)return {active:null,history};
  const progress=Object.fromEntries(paths[a.path].goals.map(([k,,target])=>[k,[...new Set((Array.isArray(a.progress?.[k])?a.progress[k]:[]).filter(v=>typeof v==='string'&&v.length<=40))].slice(0,target)]));
  return {active:{path:a.path,start:a.start,end:a.end,progress,doneDay:dayOk(a.doneDay)&&a.doneDay>=a.start&&a.doneDay<=a.end?a.doneDay:0,claimed:a.claimed===true},history};
 };
 const complete=a=>!!a&&paths[a.path].goals.every(([k,,n])=>a.progress[k].length>=n);
 const orderRows=p=>(Array.isArray(p?.r4Market89)?p.r4Market89:[]).filter(r=>r&&dayOk(r.day)&&r.week===week(r.day)&&Object.hasOwn(window.R4Enterprise?.catalog||{},r.key)&&int(r.qty,1,100)&&int(r.price,1,100)&&r.revenue===r.qty*r.price).slice(0,60);
 // Same game day/venue/weather -> same quote; reload never rerolls it.
 function quotes(e=E()){
  const d=e.state.day,w=week(d),weather=String(e.state.weather||'');
  if(!dayOk(d))return [];
  return Object.entries(window.R4Enterprise?.catalog||{}).map(([key,c],i)=>{
   const qty=12+((w+i*3)%4)*4;
   const weatherBonus=/rain|storm|snow/.test(weather)?(key==='tea'?2:key==='stall'?-1:0):0;
   const price=c.sale+1+(((d%4)*7+i*5)%4)+weatherBonus;
   return {key,name:c.name,scene:c.scene,qty,price,revenue:qty*price,week:w,day:d,unit:c.unit};
  });
 }
 function begin(ctx,path){
  if(!ctx?.valid()||!Object.hasOwn(paths,path)||!dayOk(ctx.s.day))return fail('角色或计划已失效。');
  const p=N().profile(ctx.id),r=read(p),d=ctx.s.day,a=r.active;
  if(a&&(d<=a.end||complete(a)&&!a.claimed))return fail('本周计划未结束，或有完成奖励尚未领取。');
  if(path==='business'&&!Object.keys(window.R4Enterprise?.read(p)||{}).length)return fail('请先拥有一家个人产业。');
  if(path==='home'&&(!window.R4Housing?.active(p,d)||!window.R4LivingBudget?.read(p).enabled))return fail('请先配置付费住所及生活预算。');
  return window.M3VenueInvites.saveAction(ctx.e,()=>{
   p.r4TownWeek89={history:r.history,active:{path,start:d+1,end:d+7,doneDay:0,claimed:false,progress:Object.fromEntries(paths[path].goals.map(([k])=>[k,[]]))}};
   return ok('已领取七日挑战，从明日起记录实际行动。');
  },'存档未写入，挑战未领取。');
 }
 function claim(ctx){
  if(!ctx?.valid())return fail('角色或计划已失效。');
  const p=N().profile(ctx.id),r=read(p),a=r.active;
  if(!a||!complete(a)||!a.doneDay||a.claimed)return fail('尚未完成挑战，或奖励已经领取。');
  return window.M3VenueInvites.saveAction(ctx.e,()=>{
   const def=paths[a.path];
   if(!N().credit(def.reward,ctx.id,{source:'personal',ledger:'week_reward'}))return fail('个人钱包无法收款，可稍后再领。');
   p.r4TownWeek89={active:{...a,claimed:true},history:[{path:a.path,day:ctx.s.day,reward:def.reward},...r.history].slice(0,60)};
   return ok('获得 '+def.title+' · '+cash(def.reward));
  },'存档未写入，奖励未领取。');
 }
 function stage(e){
  const s=e.state,changed=[];
  const restore=()=>{for(const [p,d] of changed){if(d)Object.defineProperty(p,'r4TownWeek89',d);else delete p.r4TownWeek89;}};
  try{
   if(!dayOk(s.day))return {commit(){},rollback(){}}; 
   for(const p of Object.values(s.n2?.profiles||{})){
    if(!p?.r4TownWeek89)continue;
    const r=read(p),a=r.active;if(!a||a.claimed||a.doneDay||s.day<a.start)continue;
    const before=JSON.stringify(a),upper=Math.min(a.end,s.day),inRange=d=>dayOk(d)&&d>=a.start&&d<=upper;
    const add=(k,v,d)=>{const target=paths[a.path].goals.find(g=>g[0]===k)?.[2];if(target&&!a.progress[k].includes(v)&&a.progress[k].length<target&&inRange(d))a.progress[k].push(v);};
    for(const h of Array.isArray(p.work?.history)?p.work.history:[])if(typeof h?.job==='string'&&!/失足|裸模|妓|成人|性奴|脱衣|卖淫/.test(h.job))add('work',String(h.day),h.day);
    for(const [place,n] of Object.entries(p.neighborhoods||{}))if(ordinary.has(place)){add('visit',place,n?.visited);add('help',place,n?.helped);}
    for(const b of Object.values(window.R4Enterprise?.read(p)||{}))for(const h of b.rows||[])if(h.sales>0)add('open',String(h.day),h.day);
    for(const r of orderRows(p))add('order',String(r.week),r.day);
    const home=window.R4Housing?.read(p);if(home?.lastRecovery&&window.R4Housing.active(p,home.lastRecovery-1))add('night',String(home.lastRecovery),home.lastRecovery);
    for(const h of window.R4LivingBudget?.read(p)?.rows||[])if(h.paid>0&&h.paid===h.due)add('budget',String(h.day),h.day);
    if(complete(a))a.doneDay=upper;
    if(JSON.stringify(a)!==before){changed.push([p,Object.getOwnPropertyDescriptor(p,'r4TownWeek89')]);p.r4TownWeek89={active:a,history:r.history};}
   }
  }catch(err){restore();throw err;}
  return {commit(){},rollback:restore};
 }
 function deliver(ctx,key,quoted){
  if(!ctx?.valid())return fail('角色或存档已切换。');
  const s=ctx.s,p=N().profile(ctx.id),q=quotes(ctx.e).find(q=>q.key===key);
  if(!q||q.day!==quoted?.day||q.price!==quoted?.price||q.qty!==quoted?.qty)return fail('行情已变化，请刷新订单再确认。');
  const rows=orderRows(p),all=window.R4Enterprise.read(p),b=all[key];
  if(rows.some(r=>r.week===q.week))return fail('本周已经交付一次市集订单。');
  if(!b)return fail('尚未拥有对应产业。');
  if(b.stock<q.qty)return fail('库存不足，请先准备货物。');
  if(!b.staff&&s.currentScene!==q.scene)return fail('没有帮工，请亲自前往经营街区交付。');
  return window.M3VenueInvites.saveAction(ctx.e,()=>{
   if(!N().credit(q.revenue,ctx.id,{source:'personal',ledger:'market_order'}))return fail('个人钱包余额已达上限。');
   b.stock-=q.qty;b.gross=Math.min(1e9,b.gross+q.revenue);b.wholesale=Math.min(1e9,(b.wholesale||0)+q.revenue);
   p.r4Enterprise87=all;p.r4Market89=[{day:q.day,week:q.week,key,qty:q.qty,price:q.price,revenue:q.revenue},...rows].slice(0,60);
   return ok('订单已交付，实际收入 '+cash(q.revenue)+'，库存 −'+q.qty+' 件。');
  },'存档未写入，库存、订单及钱包均未变动。');
 }
 function render(body,ui){
  const ctx=context();if(!ctx.valid())return;
  const p=N().profile(ctx.id),r=read(p),a=r.active,d=ctx.s.day,offers=quotes(ctx.e),rows=orderRows(p),delivered=rows.some(x=>x.week===week(d)),business=window.R4Enterprise.read(p);
  const ready=a&&complete(a)&&a.doneDay&&!a.claimed,next=!!a&&(d<=a.end||ready),esc=ui.escapeAttr;
  const activeStatus=!a?'尚未领取':a.claimed?'已领取奖励':ready?'挑战完成，可领奖':d>a.end?'已过期':d<a.start?'明日开始':'进行中';
  const weekDots=a&&d>=a.start&&d<=a.end?'<div class="a5-step-dots" aria-label="七日进度">'+Array.from({length:7},(_,i)=>{const cur=d-a.start;return '<i class="'+(i<cur?'is-done':i===cur?'is-now':'')+'"></i>';}).join('')+'</div>':'';
  const bestMargin=Math.max(0,...offers.map(q=>(q.price-q.unit)*q.qty));
  body.innerHTML=`<section class="r489-week"><div class="r489-head"><h3>临江周记 · ${esc(N().actor().name)}</h3><span class="r489-pill">已完成 ${r.history.length} 期</span></div><p class="item-desc">每次选一个七日挑战，从次日开始按真实保存记录计数。完成后可留待领取；未完成可等期满再选，不补造旧进度。</p>
  ${a?`<article class="r489-card r491-identity">${weekDots}<strong>${paths[a.path].name} · ${activeStatus}</strong><small>第 ${a.start}–${a.end} 天 · 奖励 ${cash(paths[a.path].reward)} / ${paths[a.path].title}</small>${!ready&&!a.claimed&&d>=a.start&&d<=a.end?'<small>剩余 '+(a.end-d+1)+' 个游戏日（含今天）</small>':''}${paths[a.path].goals.map(([k,label,n])=>`<div class="r489-progress"><span>${label} ${a.progress[k].length}/${n}</span><progress value="${a.progress[k].length}" max="${n}"></progress></div>`).join('')}${ready?'<button type="button" class="btn-primary" data-r489-claim>领取奖励</button>':''}</article>`:''}
  ${!next?`<h4>挑选下一期计划</h4><div class="r489-grid">${Object.entries(paths).map(([key,x])=>`<article class="r489-card"><strong>${x.name}</strong><small>${x.desc}</small><small>${cash(x.reward)} · ${x.title}</small><button type="button" class="btn-subtle" data-r489-begin="${key}">领取挑战</button></article>`).join('')}</div>`:''}
  <h4>县城市集行情 · 第 ${week(d)+1} 周</h4><p class="item-desc">今日现价随日期和天气变化，固定报价在本时段刷新前有效。每周每人仅可交付一次，使用已有产业库存，不影响普通营业日期。不购入未持有的货物，也不借款。</p>
  ${offers.map(q=>{const b=business[q.key],cat=window.R4Enterprise?.catalog?.[q.key],premium=cat?q.price-cat.sale:0,margin=(q.price-q.unit)*q.qty,isBest=margin>0&&margin===bestMargin,reason=delivered?'本周已交付':!b?'未拥有产业':b.stock<q.qty?'库存不足':!b.staff&&ctx.s.currentScene!==q.scene?'无帮工，需前往街区':'';return `<article class="r489-card${isBest?' is-best':''}"><div class="r489-qhead"><strong>${q.name} · ${q.qty} 件需求</strong>${isBest?'<em class="r489-best">今日最赚</em>':''}</div><small>进货参考 ${cash(q.unit)} / 件 · 今日订单价 ${cash(q.price)} / 件${premium>0?'（较零售 +'+cash(premium)+'）':''}</small><small>交付收入 ${cash(q.revenue)} · 预计毛利 <b class="r481-credit">${cash(margin)}</b> · 库存 ${b?.stock??0} 件</small><button type="button" class="btn-subtle" data-r489-deliver="${q.key}" ${reason?'disabled':''}>${reason||'按现价交付'}</button>${b&&b.stock>=q.qty&&!b.staff&&ctx.s.currentScene!==q.scene&&!delivered?`<button type="button" class="btn-subtle" data-r489-travel="${q.key}">前往经营街区</button>`:''}</article>`;}).join('')}
  <button type="button" class="btn-subtle" data-r489-business>管理产业与库存</button>
  <details><summary>近期成功挑战（${r.history.length}）</summary>${r.history.slice(0,10).map(h=>`<div class="r489-row">第 ${h.day} 天 · ${paths[h.path].title} · +${cash(h.reward)}</div>`).join('')||'<p>暂无已领奖记录。</p>'}</details>
  <details><summary>近期订单（${rows.length}）</summary>${rows.slice(0,10).map(h=>`<div class="r489-row">第 ${h.day} 天 · ${window.R4Enterprise.catalog[h.key].name} · ${h.qty} 件 · +${cash(h.revenue)}</div>`).join('')||'<p>暂无订单。</p>'}</details></section>`;
  const valid=()=>body.isConnected&&ctx.valid()&&ctx.s.day===d;
  const respond=result=>{ui.toast(result.msg,result.ok?'jade':'warn');if(body.isConnected&&ctx.valid())render(body,ui);};
  body.querySelectorAll('[data-r489-begin]').forEach(b=>b.onclick=()=>{if(valid())respond(begin(ctx,b.dataset.r489Begin));});
  body.querySelector('[data-r489-claim]')?.addEventListener('click',()=>{if(valid())respond(claim(ctx));});
  body.querySelectorAll('[data-r489-deliver]').forEach(b=>b.onclick=()=>{if(valid())respond(deliver(ctx,b.dataset.r489Deliver,offers.find(q=>q.key===b.dataset.r489Deliver)));});
  body.querySelectorAll('[data-r489-travel]').forEach(b=>b.onclick=()=>{if(valid()){const q=offers.find(q=>q.key===b.dataset.r489Travel),r=window.N2Town.travel(q.scene);respond(r.ok?ok('已到达经营街区。'):r);}});
  body.querySelector('[data-r489-business]').onclick=()=>{if(valid())window.M3Desk.open('enterprise');};
 }
 window.R4TownWeek={paths,read,context,stage,quotes,begin,claim,deliver,orderRows,render};
})();
