'use strict';
// Optional personal living-cost plan. Charges are staged with the actual save,
// so a quota/conflict never leaves an unpaid day marked as settled.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2;
 const kinds=['housing','transport','food'];
 const names={housing:'住房',transport:'交通',food:'饮食'};
 const defaults={housing:20,transport:10,food:15};
 const cap=10000, maxGoal=1e9, limit=90;
 const validInt=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const cash=v=>'¥'+Number(v||0).toLocaleString('zh-CN');
 const planCosts=o=>Object.fromEntries(kinds.map(k=>[k,validInt(o?.[k],0,cap)?o[k]:defaults[k]]));
 const total=c=>kinds.reduce((sum,k)=>sum+c[k],0);
 const validMoney=v=>validInt(v,0,1e9);
 const goodRow=r=>r&&validInt(r.day,1,Number.MAX_SAFE_INTEGER)&&validInt(r.paid,0,3*cap)&&validInt(r.due,0,3*cap)&&r.paid<=r.due&&kinds.every(k=>validInt(r.costs?.[k],0,cap))&&total(r.costs)===r.due;
 function read(p){
   const q=p?.r4LivingBudget85;
   return {enabled:q?.enabled===true,lastDay:validInt(q?.lastDay,1,Number.MAX_SAFE_INTEGER)?q.lastDay:null,
     costs:planCosts(q?.costs),goal:validInt(q?.goal,0,maxGoal)?q.goal:0,
     rows:(Array.isArray(q?.rows)?q.rows:[]).filter(goodRow).slice(0,limit)};
 }
 function stage(e){
   const s=e.state,changes=[],charges=new Map();
   const undo=()=>{for(const [p,b,d] of changes.reverse()){p.personalBalance=b;if(d)Object.defineProperty(p,'r4LivingBudget85',d);else delete p.r4LivingBudget85;}};
   if(!validInt(s?.day,1,Number.MAX_SAFE_INTEGER))return {charges,commit(){},rollback(){}};
   try{
     let playable;
     for(const [key,p] of Object.entries(s?.n2?.profiles||{})){
       if(!p||p.r4LivingBudget85?.enabled!==true||!validMoney(p.personalBalance))continue;
       const q=read(p);
       // Unknown history is never charged retroactively; a valid saved plan
       // has an explicit initial game day.
       if(q.lastDay!==null&&q.lastDay>=s.day)continue;
       const before=p.personalBalance;
       changes.push([p,before,Object.getOwnPropertyDescriptor(p,'r4LivingBudget85')]);
       playable ||= new Set((N().people?.()||[]).map(x=>'p:'+x.id));
       if(!playable.has(key)){p.r4LivingBudget85={...q,lastDay:s.day};continue;}
       const count=q.lastDay===null?0:s.day-q.lastDay, due=total(q.costs);
       const affordable=due===0?count:Math.min(count,Math.floor(before/due));
       const charged=affordable*due;
       const added=[];
       // Retain at most 90 actual settled dates even for long deferred batches.
       for(let i=count;i>Math.max(0,count-limit);i--){
         added.push({day:q.lastDay+i,due,paid:i<=affordable?due:0,costs:{...q.costs}});
       }
       p.personalBalance=before-charged;
       p.r4LivingBudget85={...q,lastDay:s.day,rows:[...added,...q.rows].slice(0,limit)};
       if(charged)charges.set(p,charged);
     }
   }catch(err){undo();throw err;}
   return {charges,commit(){},rollback:undo};
 }
 function configure(id,values){
   const e=E(),s=e?.state;
   if(!s||N().selectedId()!==id||N().actor()?.id!==id)return {ok:false,msg:'当前角色已切换，请重新打开预算。'};
   if(typeof values?.enabled!=='boolean'||!kinds.every(k=>validInt(values?.costs?.[k],0,cap))||!validInt(values.goal,0,maxGoal))return {ok:false,msg:'请填写有效的非负整数。'};
   const p=N().profile(id),q=read(p);
   if(values.enabled&&values.costs.housing>0&&window.R4Housing?.active(p,s.day))return {ok:false,msg:'已有付费住所，请将预算住房设为0，避免重复扣费。'};
   if(q.enabled&&q.lastDay!==null&&q.lastDay<s.day)return {ok:false,msg:'尚有未保存的生活结算，请先保存重试。'};
   const d=Object.getOwnPropertyDescriptor(p,'r4LivingBudget85');
   p.r4LivingBudget85={...q,enabled:values.enabled,costs:planCosts(values.costs),goal:values.goal,lastDay:s.day};
   if(!N().save()){
     if(d)Object.defineProperty(p,'r4LivingBudget85',d);else delete p.r4LivingBudget85;
     return {ok:false,msg:'预算设置保存失败，原设置未变。'};
   }
   return {ok:true,msg:values.enabled?'生活预算已保存，下一游戏日生效。':'生活预算已关闭。'};
 }
 function forecast(p,day){
   const q=read(p),due=total(q.costs),effective=q.enabled?due:0,wallet=validMoney(p?.personalBalance)?p.personalBalance:0;
   const week=effective*7,remaining=Math.max(0,wallet-week),shortfall=Math.max(0,week-wallet),days=effective?Math.floor(wallet/effective):null;
   const recent=q.rows.filter(r=>r.day>day-30&&r.day<=day),paid=recent.filter(r=>r.paid===r.due),skipped=recent.length-paid.length;
   const category=Object.fromEntries(kinds.map(k=>[k,paid.reduce((sum,r)=>sum+r.costs[k],0)]));
   const home=window.R4Housing?.read(p),rent=home?.mode==='rent'?{days:Math.max(0,home.until-day)}:null;
   return {due,effective,wallet,week,remaining,shortfall,days,paidDays:paid.length,skipped,category,rent};
 }
 function render(body,ui){
   const a=N().actor();if(!a)return;
   const e=E(),s=e.state,id=a.id,p=N().profile(id),q=read(p),due=total(q.costs);
   const last=q.rows[0],recent=q.rows.filter(r=>r.day>s.day-30&&r.day<=s.day),recentPaid=recent.reduce((sum,r)=>sum+r.paid,0);
   const estimate=forecast(p,s.day),progress=q.goal?Math.min(100,Math.floor(p.personalBalance/q.goal*100)):0;
   const hasHome=Boolean(window.R4Housing?.active?.(p,s.day));
   const presets=[
     {id:'frugal',label:'节俭过日',costs:{housing:hasHome?0:10,transport:5,food:10}},
     {id:'standard',label:'标准生活',costs:{housing:hasHome?0:20,transport:10,food:15}},
     {id:'comfort',label:'品质生活',costs:{housing:hasHome?0:45,transport:20,food:30}}
   ];
   const runwayCls=!q.enabled||estimate.days===null?'is-off':estimate.days>=30?'is-safe':estimate.days>=7?'is-mid':'is-low';
   const runwayText=!q.enabled?'预算未开启 · 不自动扣费':estimate.days===null?'每日费用 ¥0 · 长期无忧':estimate.days>=30?`资金充裕 · 可持续 ${estimate.days.toLocaleString('zh-CN')} 天`:estimate.days>=7?`需留意余额 · 可持续 ${estimate.days} 天`:`余额告急 · 仅够 ${estimate.days} 天`;
   const valid=()=>body.isConnected&&E().state===s&&N().selectedId()===id;
   body.innerHTML=`<section class="r485-budget"><h3>生活预算 · ${ui.escapeAttr(a.name)}</h3>
   <p class="item-desc">默认关闭，仅在主动开启后，从下一游戏日起按游戏日结算；已开启的角色即使切换身份也保持自己的计划。余额不足或角色不可用则全日跳过，不补扣、不借款。所有金额为游戏内个人钱包金额。</p>
   <div class="r485-runway ${runwayCls}">${runwayText}</div>
   <div class="r485-tiles"><div>个人钱包<strong>${cash(p.personalBalance)}</strong></div><div>计划日支出<strong>${cash(due)}</strong></div><div>最近30日实扣<strong>${cash(recentPaid)}</strong></div></div>
   <article class="r492-budget-overview"><h4>未来七日预算</h4><div class="r491-summary"><div><small>日预算实扣计划</small><b>${q.enabled?cash(estimate.effective):'已关闭'}</b></div><div><small>7 日预计支出</small><b>${cash(estimate.week)}</b></div><div><small>${estimate.shortfall?'预计缺口':'预计剩余'}</small><b class="${estimate.shortfall?'r492-negative':''}">${cash(estimate.shortfall||estimate.remaining)}</b></div></div><small>${!q.enabled?'当前不自动扣款。':estimate.days===null?'当前计划没有每日费用。':'当前余额可覆盖 '+estimate.days.toLocaleString('zh-CN')+' 个完整游戏日。'} 此预测只含已开启的每日预算；假设没有其他收入或消费，不包含未来工资、购置物品和单独续租。</small>${estimate.rent&&estimate.rent.days<=7?`<div class="r492-reminder">${estimate.rent.days?'独立租住房剩余 '+estimate.rent.days+' 天':'独立租住房已到期'}，请按需手动续租。续租费用不计入每日预算。<button type="button" class="btn-subtle" data-r492-housing>查看我的住所</button></div>`:''}</article>
   <form data-r485-form><label class="r485-enable"><input type="checkbox" data-r485-enabled ${q.enabled?'checked':''}> 开启每日生活支出</label>
   <div class="r485-presets" aria-label="快捷预算方案">${presets.map(pr=>`<button type="button" class="btn-subtle" data-r485-preset="${pr.id}"><strong>${pr.label}</strong><small>${cash(total(pr.costs))}/日</small></button>`).join('')}</div>
   <div class="r485-inputs">${kinds.map(k=>`<label>${names[k]} / 日<input type="number" min="0" max="${cap}" step="1" required data-r485-cost="${k}" value="${q.costs[k]}"></label>`).join('')}</div>
   <label>储蓄目标（0 为关闭）<input type="number" min="0" max="${maxGoal}" step="1" required data-r485-goal value="${q.goal}"></label>
   <p class="item-desc">储蓄目标以当前个人钱包余额衡量，只显示进度，不锁定或自动转移资金。</p>
   <button class="btn-primary" type="submit">保存预算</button></form>
   <div class="r485-goal"><strong>储蓄进度</strong><span>${q.goal?cash(p.personalBalance)+' / '+cash(q.goal):'未设置'}</span>${q.goal?`<progress max="100" value="${progress}">${progress}%</progress><small>${progress}% · ${p.personalBalance>=q.goal?'已达标':'还差 '+cash(q.goal-p.personalBalance)}</small>`:''}</div>
   <article class="r492-budget-overview"><h4>最近30日实扣构成</h4><div class="r492-cost-bars">${kinds.map(k=>`<div><span>${names[k]}</span><progress value="${estimate.category[k]}" max="${Math.max(1,recentPaid)}" aria-label="${names[k]}支出"></progress><strong>${cash(estimate.category[k])}</strong></div>`).join('')}</div><small>${estimate.paidDays} 日已结算 · ${estimate.skipped} 日余额不足跳过。仅显示实际扣款，不补造旧记录。</small></article>
   <h4>实际结算记录</h4><p class="item-desc">${last?'最近结算：第 '+last.day+' 天 · '+(last.paid===last.due?'实扣 '+cash(last.paid):'余额不足，已跳过'):'尚无结算记录；不会补造旧存档历史。'}</p>
   <div data-r485-history></div><div class="r485-pages"><button class="btn-subtle" data-r485-prev>上一页</button><span data-r485-page></span><button class="btn-subtle" data-r485-next>下一页</button></div></section>`;
   body.querySelector('[data-r492-housing]')?.addEventListener('click',()=>{if(valid())window.M3Desk.open('housing');});
   const form=body.querySelector('[data-r485-form]');
   body.querySelectorAll('[data-r485-preset]').forEach(btn=>btn.onclick=()=>{
     if(!valid())return;
     const pr=presets.find(x=>x.id===btn.dataset.r485Preset);if(!pr)return;
     form.querySelector('[data-r485-enabled]').checked=true;
     for(const k of kinds)form.querySelector('[data-r485-cost="'+k+'"]').value=String(pr.costs[k]);
   });
   form.onsubmit=ev=>{ev.preventDefault();if(!valid()||!form.reportValidity())return;const values={enabled:form.querySelector('[data-r485-enabled]').checked,costs:Object.fromEntries(kinds.map(k=>[k,form.querySelector('[data-r485-cost="'+k+'"]').valueAsNumber])),goal:form.querySelector('[data-r485-goal]').valueAsNumber};const r=configure(id,values);ui.toast(r.msg,r.ok?'ok':'warn');if(r.ok)render(body,ui);};
   let page=0;const prev=body.querySelector('[data-r485-prev]'),next=body.querySelector('[data-r485-next]');
   function draw(){
     if(!valid())return;const pages=Math.max(1,Math.ceil(q.rows.length/10));page=Math.min(pages-1,Math.max(0,page));
     body.querySelector('[data-r485-history]').innerHTML=q.rows.slice(page*10,page*10+10).map(r=>`<div class="r485-row"><strong>第 ${r.day} 天 · ${r.paid===r.due?'实扣 '+cash(r.paid):'余额不足，已跳过'}</strong><small>住房 ${cash(r.costs.housing)} · 交通 ${cash(r.costs.transport)} · 饮食 ${cash(r.costs.food)}（计划合计 ${cash(r.due)}）</small></div>`).join('')||'<p class="item-desc">暂无记录。</p>';
     prev.disabled=page===0;next.disabled=page===pages-1;body.querySelector('[data-r485-page]').textContent=`${page+1}/${pages} 页 · ${q.rows.length} 笔`;
   }
   prev.onclick=()=>{page--;draw();};next.onclick=()=>{page++;draw();};draw();
 }
 window.R4LivingBudget={read,stage,configure,forecast,render};
})();
