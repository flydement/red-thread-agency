'use strict';
// Optional ordinary town projects: one real task per day, fixed choices and saved receipts.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2, U=()=>window.M3VenueInvites;
 const dayOk=d=>Number.isSafeInteger(d)&&d>=1,week=d=>Math.floor((d-1)/7),cap=v=>Math.max(0,Math.min(100,Math.round(Number(v)||0)));
 const cash=v=>'¥'+v.toLocaleString('zh-CN'),fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 // [place, task, hands-on action, material action, energy, materials]
 const projects=[
  {name:'街角花园',badge:'绿意守护者',grant:180,story:'把闲置花坛变成居民可以坐坐的小花园。',tasks:[
   ['park','清理花坛','亲手整理杂草和旧花盆','购买清理工具',16,80],
   ['market','准备花苗','到摊位协助搬运与分类','自费购入花苗',14,100],
   ['park','布置公共花园','亲手栽种并整理长椅','提供花盆及标识牌',18,110]]},
  {name:'老街故事地图',badge:'街巷记录员',grant:170,story:'收集普通居民故事，为来访者绘制一张步行地图。',tasks:[
   ['teachers','走访居民','采访并记录一则街坊回忆','提供纸笔和打印材料',12,60],
   ['creative_park','整理地图','手绘路线并校对地名','购买制图及印刷用品',18,100],
   ['station','设置导览','协助张贴路线和公告','提供导览牌',14,90]]},
  {name:'邻里共享书架',badge:'阅读推广人',grant:160,story:'让闲置书籍找到新读者，为县城留一个免费阅读角。',tasks:[
   ['teachers','募集图书','整理并登记居民捐书','购买分类标签与书套',14,60],
   ['teahouse','修整书架','打扫书架和阅读桌','购买书架维护材料',16,90],
   ['park','开放阅读角','协助摆放图书和指引','提供防潮盒及阅读卡',12,80]]},
  {name:'便民修补日',badge:'生活巧手',grant:190,story:'为居民举办小型生活用品修补活动。',tasks:[
   ['market','登记需求','帮居民分类待修用品','提供登记和包装材料',12,60],
   ['creative_park','准备工作台','整理工具、布置工作台','购买普通维修耗材',18,110],
   ['teachers','交还用品','协助核对和交还物件','提供收纳与标识用品',16,90]]}
 ];
 const def=w=>projects[w%projects.length];
 const goodWeek=w=>Number.isSafeInteger(w)&&w>=0&&w<Math.floor(Number.MAX_SAFE_INTEGER/7);
 function record(raw){
  if(!goodWeek(raw?.week)||!Array.isArray(raw.steps)||raw.steps.length>3)return null;
  let last=0;
  const steps=[];
  const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  for(const r of raw.steps){if(!dayOk(r?.day)||week(r.day)!==raw.week||r.day<=last||!['hands','materials'].includes(r.method))return null;if(!bounded(r.energy,100)||!bounded(r.cost,10000)||!bounded(r.familiarity,100))return null;last=r.day;steps.push({day:r.day,method:r.method,energy:r.energy,cost:r.cost,familiarity:r.familiarity});}
  const claimed=steps.length===3&&dayOk(raw.claimed)&&raw.claimed>=last?raw.claimed:0;
  return {week:raw.week,steps,claimed,grant:claimed&&bounded(raw.grant,10000)?raw.grant:0,lifeGain:claimed&&bounded(raw.lifeGain,100)?raw.lifeGain:0};
 }
 function read(p){
  const raw=p?.r4Community90;
  const history=(Array.isArray(raw?.history)?raw.history:[]).map(record).filter(r=>r?.claimed).filter((r,i,a)=>a.findIndex(x=>x.week===r.week)===i).slice(0,60);
  const badges=[...new Set((Array.isArray(raw?.badges)?raw.badges:[]).filter(k=>Number.isInteger(k)&&k>=0&&k<projects.length))];
  return {active:record(raw?.active),history,badges};
 }
 function context(){
  const e=E(),s=e.state,id=N().selectedId(),slot=e.saveSlot;
  return {e,s,id,valid:()=>!!id&&e.state===s&&e.saveSlot===slot&&N().selectedId()===id&&N().actor()?.id===id};
 }
 function view(p,d){
  if(!dayOk(d))return null;
  const r=read(p),w=week(d),old=r.active;
  const pending=!!old&&old.steps.length===3&&!old.claimed&&old.week<=w;
  const active=pending||old?.week===w?old:{week:w,steps:[],claimed:0};
  const project=def(active.week),task=project.tasks[active.steps.length]||null;
  const closed=!!active.claimed||(!pending&&r.history.some(h=>h.week===w));
  return {r,active,project,task,closed,pending,deadline:active.week*7+7,
   today:active.steps.some(t=>t.day===d),expired:!!old&&old.week<w&&old.steps.length<3};
 }
 function reason(ctx,v,method){
  if(!ctx?.valid()||!v||!['hands','materials'].includes(method))return '角色或项目已失效。';
  if(v.closed||v.pending||!v.task)return '本期任务已经完成。';
  if(v.today)return '今天已完成一次，明天继续。';
  if(ctx.s.currentScene!==v.task[0])return '请先前往任务街区。';
  const cost=method==='hands'?v.task[4]:3;
  if(N().getEnergy(ctx.id)<=cost)return '精力不足，请先休息（保留至少1点精力）。';
  if(method==='materials'&&N().balance(ctx.id,'personal')<v.task[5])return '个人钱包余额不足。';
  return '';
 }
 function contribute(ctx,expectedWeek,expectedStep,expectedDay,method){
  if(!ctx?.valid()||ctx.s.day!==expectedDay)return fail('日期或角色已变化，请重新打开页面。');
  const p=N().profile(ctx.id),v=view(p,ctx.s.day);
  if(!v||expectedWeek!==v.active.week||expectedStep!==v.active.steps.length)return fail('任务进度已更新，请刷新。');
  const why=reason(ctx,v,method);if(why)return fail(why);
  const [place,, , ,labor,materials]=v.task,energy=method==='hands'?labor:3,fee=method==='materials'?materials:0;
  return U().saveAction(ctx.e,()=>{
   if(fee&&!N().pay(fee,ctx.id,{source:'personal',ledger:'community_project_cost'}))return fail('未能购买物资。');
   N().setEnergy(ctx.id,N().getEnergy(ctx.id)-energy);
   const n=p.neighborhoods||(p.neighborhoods={}),row=n[place]||{},before=cap(row.familiarity),familiarity=cap(before+(method==='hands'?8:4));
   n[place]={...row,familiarity};
   p.r4Community90={...v.r,active:{...v.active,steps:[...v.active.steps,{day:ctx.s.day,method,energy,cost:fee,familiarity:familiarity-before}]}};
   return ok('阶段完成 · 精力 −'+energy+(fee?' · 个人支出 '+cash(fee):'')+' · 街区熟悉度 +'+(familiarity-before));
  },'存档未写入，本次项目、钱包、精力与熟悉度均未改变。');
 }
 function claim(ctx,expectedWeek,expectedDay){
  if(!ctx?.valid()||ctx.s.day!==expectedDay)return fail('日期或角色已变化。');
  const p=N().profile(ctx.id),v=view(p,ctx.s.day);
  if(!v?.pending||v.active.week!==expectedWeek||v.r.history.some(r=>r.week===expectedWeek))return fail('暂无可领取的项目结案奖励。');
  return U().saveAction(ctx.e,()=>{
   if(!N().credit(v.project.grant,ctx.id,{source:'personal',ledger:'community_project_reward'}))return fail('钱包无法收款，稍后再领取。');
   const badge=v.active.week%projects.length;
   const before=cap(p.lifeSkill),volunteer=v.active.steps.filter(s=>s.method==='hands').length;
   p.lifeSkill=cap(before+(volunteer>=2?2:1));
   const active={...v.active,claimed:ctx.s.day,grant:v.project.grant,lifeGain:p.lifeSkill-before};
   p.r4Community90={active,badges:[...new Set([...v.r.badges,badge])],history:[active,...v.r.history].slice(0,60)};
   return ok('项目结案 · '+cash(v.project.grant)+' · 生活能力 +'+(p.lifeSkill-before)+' · '+v.project.badge);
  },'存档未写入，项目奖励未领取。');
 }
 function summary(p,d){
  const v=view(p,d);if(!v)return '查看社区项目';
  return v.pending?v.project.name+' · 待结案':v.closed?v.project.name+' · 本周已完成':v.project.name+' · '+v.active.steps.length+'/3 阶段'+(v.today?' · 今日已完成':'');
 }
 function render(body,ui){
  const ctx=context();if(!ctx.valid())return;
  const p=N().profile(ctx.id),d=ctx.s.day,v=view(p,d);if(!v)return;
  const {active,project,task,pending,closed,r}=v,esc=ui.escapeAttr,scene=k=>esc(GAME_CONFIG.SCENES[k]?.shortName||k);
  const receipt=record=>record.steps.reduce((out,t)=>{out.energy+=t.energy;out.cost+=t.cost;return out;},{energy:0,cost:0});
  const spent=receipt(active),methodReason=m=>reason(ctx,v,m);
  const btn=(m,label)=>{const why=methodReason(m);return '<button type="button" class="btn-subtle" data-r490-method="'+m+'" '+(why?'disabled':'')+'>'+label+'</button>'+ (why?'<small>'+esc(why)+'</small>':'');};
  const badgePct=Math.round(r.badges.length/Math.max(1,projects.length)*100);
  const stateLabel=pending?'待结案':closed?'已结案':v.today?'今日已完成':'进行中';
  const stateCls=pending?'is-ready':closed?'is-done':'is-now';
  const stageDots='<div class="a5-step-dots" aria-label="工程阶段进度">'+[0,1,2].map(i=>'<i class="'+(i<active.steps.length?'is-done':i===active.steps.length&&!closed&&!pending?'is-now':'')+'"></i>').join('')+'</div>';
  body.innerHTML=`<section class="r489-week r490-project"><h3>临江社区共建 · ${esc(N().actor().name)}</h3>
  <details class="r491-rules"><summary>玩法与结算规则</summary><p class="item-desc">每周轮换一项县城共建工程。按阶段前往指定街区，一天最多完成一阶段。亲手帮忙更省钱、增加更多熟悉度；购买物资节省精力。都是可选玩法，不自动扣款，中途过期保留已实际获得的熟悉度。</p></details>
  <article class="r489-card r490-hero"><div class="r489-qhead"><strong>${project.name} · 第 ${active.week+1} 周</strong><em class="r490-state ${stateCls}">${stateLabel}</em></div>${stageDots}<p>${project.story}</p><small>${pending?'已完工，结案奖励可跨周领取':closed?'本期已结案，下周开启新项目':'第 '+v.deadline+' 天截止 · 每天可完成一阶段'}</small>
  <progress value="${active.steps.length}" max="3" aria-label="项目进度"></progress><small>${active.steps.length}/3 阶段</small><div class="r491-summary"><div><small>已用精力</small><b>${spent.energy}</b></div><div><small>已支出</small><b>${cash(spent.cost)}</b></div><div><small>结案补贴</small><b>${cash(active.claimed?active.grant:project.grant)}</b></div></div><small>${active.claimed?'本次净额 '+cash(active.grant-spent.cost)+' · 生活能力 +'+active.lifeGain:'若现在结束，已花费不退；完工后才能领取补贴。亲手帮忙两次及以上，生活能力 +2。'}</small></article>
  ${v.expired?'<p class="item-desc">上期未完工，现已轮换至新项目。</p>':''}
  <div class="r491-timeline">${project.tasks.map((t,i)=>{const done=active.steps[i],current=i===active.steps.length&&!closed&&!pending;return `<article class="r491-step ${done?'is-done':current?'is-current':''}"><span class="r491-stepnum">${done?'✓':i+1}</span><div class="r491-stepbody"><strong>${t[1]} · ${scene(t[0])}</strong><small>${done?'第 '+done.day+' 天 · '+(done.method==='hands'?'亲手帮忙':'提供物资')+' · 精力 −'+done.energy+' · 支出 '+cash(done.cost)+' · 熟悉度 +'+done.familiarity:current?(v.today?'明日继续':'当前目标'):'等待前一阶段完成'}</small>
  ${i===active.steps.length&&!closed&&!pending?`${v.today?'<details class="r491-next-preview"><summary>查看明日两种完成方式</summary>':''}${!v.today&&ctx.s.currentScene!==t[0]?`<small>到了可以二选一：亲手完成（精力 −${t[4]}，免费），或购买物资（精力 −3，${cash(t[5])}）。</small>`:`<div class="r490-options"><div><strong>${t[2]}</strong><small>精力 −${t[4]} · 熟悉度最多 +8 · 免费</small>${btn('hands','亲手完成')}</div><div><strong>${t[3]}</strong><small>精力 −3 · 熟悉度最多 +4 · 支出 ${cash(t[5])}</small>${btn('materials','购买物资')}</div></div>`}${!v.today&&ctx.s.currentScene!==t[0]?'<button class="btn-primary" type="button" data-r490-travel>前往'+scene(t[0])+'</button>':''}${v.today?'</details>':''}`:''}</div></article>`;}).join('')}</div>
  ${pending?'<button type="button" class="btn-primary" data-r490-claim>结案并领取补贴</button>':''}
  <div class="a5-fish-book-head"><h4>共建纪念章 · ${r.badges.length}/${projects.length}</h4><small>收集度 ${badgePct}%</small></div><i class="a5-goal-bar is-total"><b style="width:${badgePct}%"></b></i><div class="r490-badges">${projects.map((x,i)=>`<div class="${r.badges.includes(i)?'earned':''}"><span>${r.badges.includes(i)?'✓':'○'}</span><strong>${x.badge}</strong><small>${r.badges.includes(i)?'已获得':'尚未获得'}</small></div>`).join('')}</div>
  <details><summary>近期结案记录（${r.history.length}）</summary>${r.history.slice(0,10).map(h=>`<div class="r489-row">第 ${h.claimed} 天 · ${def(h.week).name} · 补贴 ${cash(h.grant)} · 物资 ${cash(receipt(h).cost)}</div>`).join('')||'<p>暂无结案记录。</p>'}</details><button type="button" class="btn-subtle" data-r490-back>返回今日行动</button></section>`;
  const valid=()=>body.isConnected&&ctx.valid()&&ctx.s.day===d;
  const respond=result=>{ui.toast(result.msg,result.ok?'jade':'warn');if(body.isConnected&&ctx.valid())render(body,ui);};
  body.querySelectorAll('[data-r490-method]').forEach(b=>b.onclick=()=>{if(valid())respond(contribute(ctx,active.week,active.steps.length,d,b.dataset.r490Method));});
  body.querySelector('[data-r490-claim]')?.addEventListener('click',()=>{if(valid())respond(claim(ctx,active.week,d));});
  body.querySelector('[data-r490-travel]')?.addEventListener('click',()=>{if(valid()&&task){const res=window.N2Town.travel(task[0]);respond(res.ok?ok('已到达任务街区。'):res);}});
  body.querySelector('[data-r490-back]').onclick=()=>{if(valid())window.M3Desk.open('daily');};
 }
 window.R4CommunityProject={projects,read,view,summary,context,contribute,claim,render};
})();
