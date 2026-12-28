'use strict';
// Ordinary personal actions and a saved-balance journal. No gameplay is executed by opening either panel.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2;
 const cash=v=>'¥'+Number(v||0).toLocaleString('zh-CN');
 const labels={gather:'夜聚与自由场',tea75:'茶馆签谜',stage75:'剧场演出',street75:'街景活动',exp75:'经验酬金',shop75:'商业街酬金',gallery75:'画廊委托',craft75:'工坊委托',show75:'小剧场打赏',wedding75:'婚礼礼金',transfer75:'个人转账',settle75:'关系补偿',night75:'场所结算',test75:'沙盒注资',referral75:'建档推荐费',bonus75:'活动奖金',school75:'学校报名费',course75:'团队培训',legacy77:'家庭传承',rent75:'出租净收益',property75:'投资房买卖',bath_self:'自助清洁',wellness:'诊所全身调理',community_project_cost:'社区共建物资',community_project_reward:'社区共建补贴',week_reward:'周记挑战奖励',market_order:'市集订单收入',housing:'住房与家具',home_upkeep:'装修维护费',home_life:'在家活动',trip:'旅行花费',fair_cost:'节会花费',fair_prize:'节会奖金',fish_cost:'鱼饵',fish_sale:'卖鱼与鱼谱奖励',goal:'人生成就奖励',enterprise_income:'产业营业净收入',enterprise_cost:'产业经营支出',living:'日常生活支出',work:'工作收入',salary:'月薪',daily:'每日补贴',community:'社区补贴',plan:'生活计划',request:'街坊委托',sidejob:'街坊兼职',gift:'街坊礼物',town:'县城奖励',other:'其他余额变动'};
 const validMoney=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e9;
 const stateId=s=>s?.n2?.actorId;
 const observations=new WeakMap(),notes=new WeakMap();
 function observe(p,id){
   if(!p||id!==stateId(E()?.state)||!validMoney(p.personalBalance)||observations.has(p))return;
   observations.set(p,p.personalBalance);
 }
 // Optional ordinary attribution. The journal uses the actual saved delta as the authority.
 function note(p,before,after,kind){
   if(!validMoney(before)||!validMoney(after)||before===after)return;
   const prev=notes.get(p),s=E()?.state;
   const stamp={before,after,kind:Object.hasOwn(labels,kind)?kind:'other',day:s?.day,year:s?.year,month:s?.month,period:s?.period,scene:s?.currentScene,
     prev:prev?.after===before?prev:null};
   if(kind==='salary'){const s=E()?.state;stamp.salaryPeriod=s?.year*12+s?.month-1;}
   notes.set(p,stamp);
 }
 function discardNote(p,before,after,kind){
   const stamp=notes.get(p);
   if(stamp?.before===before&&stamp.after===after&&stamp.kind===kind){if(stamp.prev)notes.set(p,stamp.prev);else notes.delete(p);}
 }
 // A transaction can fail before the save pipeline stages its journal.
 function checkpointNotes(profiles){
   const snapshot=Object.values(profiles||{}).filter(p=>p&&typeof p==='object').map(p=>[p,notes.get(p)]);
   return ()=>{for(const [p,stamp] of snapshot){if(stamp)notes.set(p,stamp);else notes.delete(p);}};
 }
 const goodRow=r=>r&&Number.isSafeInteger(r.day)&&r.day>=1&&Number.isSafeInteger(r.year)&&r.year>=1&&Number.isInteger(r.month)&&r.month>=1&&r.month<=12&&Number.isInteger(r.period)&&r.period>=0&&r.period<=2&&Number.isSafeInteger(r.delta)&&r.delta!==0&&Math.abs(r.delta)<=1e9&&validMoney(r.balance)&&Object.hasOwn(labels,r.kind);
 const goodMonth=r=>r&&Number.isSafeInteger(r.year)&&r.year>=1&&Number.isInteger(r.month)&&r.month>=1&&r.month<=12&&Number.isSafeInteger(r.income)&&r.income>=0&&Number.isSafeInteger(r.expense)&&r.expense>=0;
 // Stage with saveGame; on a storage/conflict failure undo only the journal.
 function stage(e,livingCharges){
   const s=e.state,changes=[],handled=[];
   for(const [key,p] of Object.entries(s?.n2?.profiles||{})){
     if(!p||typeof p!=='object'||!validMoney(p.personalBalance))continue;
     const old=p.r4Wallet81,tracked=old&&validMoney(old.balance);
     const balance=p.personalBalance,rawCharge=livingCharges?.get(p),charge=Number.isSafeInteger(rawCharge)&&rawCharge>0&&validMoney(balance+rawCharge)?rawCharge:0;
     const preCharge=balance+charge,stamp=notes.get(p);
     // Only attribute a chain that ends at the actual balance before living costs.
     const chain=[];
     if(stamp?.after===preCharge)for(let t=stamp;t;t=t.prev)chain.push(t);
     chain.reverse();
     if(!tracked&&key!=='p:'+stateId(s)&&!charge&&!chain.length)continue;
     const before=tracked?old.balance:observations.get(p)??chain[0]?.before??preCharge;
     handled.push(p);
     if(tracked&&before===preCharge&&!charge&&!chain.length)continue;
     const rows=tracked&&Array.isArray(old.rows)?old.rows.filter(goodRow).slice(0,120):[];
     const months=tracked&&Array.isArray(old.months)?old.months.filter(goodMonth).map(m=>({...m})).slice(0,24):[];
     function post(kind,from,to,at=s){
       const delta=to-from;if(!delta)return;
       const scene=at===s?s.currentScene:at.scene;
       const row={day:at.day,year:at.year,month:at.month,period:[0,1,2].includes(at.period)?at.period:0,
         kind,delta,balance:to,scene:kind!=='living'&&Object.hasOwn(window.GAME_CONFIG.SCENES,scene)?scene:''};
       if(!goodRow(row))return;
       rows.unshift(row);if(rows.length>120)rows.pop();
       const idx=months.findIndex(m=>m.year===row.year&&m.month===row.month);
       const m=idx<0?{year:row.year,month:row.month,income:0,expense:0}:months.splice(idx,1)[0];
       m.income+=Math.max(0,delta);m.expense+=Math.max(0,-delta);months.unshift(m);
     }
     post('other',before,chain[0]?.before??preCharge);
     for(const t of chain)post(t.kind,t.before,t.after,t);
     if(charge)post('living',preCharge,balance);
     changes.push([p,Object.getOwnPropertyDescriptor(p,'r4Wallet81')]);
     p.r4Wallet81={balance,startDay:tracked&&Number.isSafeInteger(old.startDay)?old.startDay:s.day,rows:rows.slice(0,120),months:months.slice(0,24)};
   }
   return {commit(){for(const p of handled){observations.set(p,p.personalBalance);notes.delete(p);}},
     rollback(){for(const [p,d] of changes){if(d)Object.defineProperty(p,'r4Wallet81',d);else delete p.r4Wallet81;}for(const p of handled){const stamp=notes.get(p);if(stamp?.after!==p.personalBalance)notes.delete(p);}}};
 }
 // Test-only normal vitals reset. Critical injuries and treatment states are
 // deliberately not changed; ordinary testing never edits the formal slot.
 function restorePracticeVitals(id){
   const e=E(),n=N(),h=window.M3174ProfileHealth,fail=msg=>({ok:false,msg});
   if(!e?.isSandbox()||!id||n.selectedId()!==id||!h)return fail('请在沙盒中选中本人后操作。');
   const p=n.profile(id),read=h.read(e,id),raw=p.health174||{},hasTreatment=Object.values(raw.conditions||{}).some(Boolean);
   const critical=hasTreatment||read.overall===0||read.parts.some(part=>part.value===0)||n.getEnergy(id)<=0;
   if(critical)return fail('仍有归零状态、精力耗尽或待治疗状态，请先使用原有恢复和治疗流程。');
   const prev=['health174','energy','staminaReserve347'].map(k=>[k,Object.getOwnPropertyDescriptor(p,k)]);
   try{
     p.health174={...raw,overall:100,parts:{...raw.parts,...Object.fromEntries(read.parts.map(part=>[part.id,100]))}};
     h.cleanUp(p,{full:true});
     n.setEnergy(id,n.energyCap(id));
     if(n.save()!==false)return {ok:true,msg:'已恢复当前测试角色的个人与部位健康、整洁及精力。正式档未改变。'};
   }catch{}
   for(const [k,d] of prev){if(d)Object.defineProperty(p,k,d);else delete p[k];}
   return fail('测试档未能写入，本次恢复已撤回。');
 }
  function wallet(body,ui){
   const a=N().actor();if(!a)return;
   const s=E().state,p=N().profile(a.id),ledger=p.r4Wallet81;
   const slot=E().saveSlot,valid=()=>body.isConnected&&s===E().state&&E().saveSlot===slot&&N().selectedId()===a.id;
   const rows=(Array.isArray(ledger?.rows)?ledger.rows:[]).filter(goodRow).slice(0,120);
   const months=(Array.isArray(ledger?.months)?ledger.months:[]).filter(goodMonth).slice(0,24);
   const now=months.find(m=>m.year===s.year&&m.month===s.month)||{income:0,expense:0};
   const nowNet=now.income-now.expense;
   const signedCash=n=>(n>0?'+':n<0?'−':'')+cash(Math.abs(n));
   const netCls=n=>n>0?'r481-credit':n<0?'r481-debit':'';
   const recent6=months.slice(0,6).reverse();
   const maxM=Math.max(1,...recent6.flatMap(m=>[m.income,m.expense]));
   const trendChart=recent6.length?`<div class="r481-trend-bars" aria-label="近六个月收支趋势">${recent6.map(m=>`<div class="r481-tcol" title="第${m.year}年${m.month}月：收 ${cash(m.income)} / 支 ${cash(m.expense)}"><div class="r481-tpair"><i class="is-in" style="height:${Math.max(4,Math.round(m.income/maxM*100))}%"></i><i class="is-out" style="height:${Math.max(4,Math.round(m.expense/maxM*100))}%"></i></div><span>${m.month}月</span></div>`).join('')}</div>`:'';
   body.innerHTML=`<section class="r481-daily"><h3>个人钱包 · ${ui.escapeAttr(a.name)}</h3>
     <p class="r481-balance">${cash(p.personalBalance)}</p>
     <p class="item-desc">与事务所共用资金分开。仅记录升级后已成功保存的余额变化；同次保存逐笔列出，产业营业按扣除帮工工资后的净额入账。无法核对的差额列为其他余额变动。旧档历史不补造。</p>
     <div class="r481-metrics"><div>本月收入<b class="r481-credit">${cash(now.income)}</b></div><div>本月支出<b class="r481-debit">${cash(now.expense)}</b></div><div>本月净额<b class="${netCls(nowNet)}">${signedCash(nowNet)}</b></div></div>
     <details><summary>最近 24 个月汇总</summary><div>${trendChart}${months.length?months.map(m=>`<div class="r481-row">第 ${m.year} 年 ${m.month} 月 · 收 ${cash(m.income)} · 支 ${cash(m.expense)} · 净 <span class="${netCls(m.income-m.expense)}">${signedCash(m.income-m.expense)}</span></div>`).join(''):'暂无记录'}</div></details>
     <h4>近期流水（最多 120 笔）</h4><div class="r481-filters">
     <label>日期范围<select data-r4101-period><option value="">全部日期</option><option value="1">今日</option><option value="7">最近 7 日</option><option value="30">最近 30 日</option></select></label>
     <label>排列<select data-r4101-order><option value="recent">最近在前</option><option value="amount">金额从大到小</option><option value="oldest">最早在前</option></select></label><label>方向<select data-r481-dir><option value="">全部</option><option value="in">收入</option><option value="out">支出</option></select></label>
     <label>来源<select data-r481-kind><option value="">全部</option>${Object.entries(labels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label></div><div class="r4101-wallet-search"><input type="search" data-r4101-wallet-query placeholder="查找来源、街区" aria-label="查找流水"><button type="button" class="btn-subtle" data-r4101-wallet-reset>重置</button></div><div data-r4101-wallet-summary class="r4101-wallet-summary" aria-live="polite"></div><div data-r481-rows></div><div class="r481-pager"><button data-r481-prev class="btn-subtle">上一页</button><span data-r481-pages></span><button data-r481-next class="btn-subtle">下一页</button></div></section>`;
   let page=0;const dir=body.querySelector('[data-r481-dir]'),kind=body.querySelector('[data-r481-kind]'),prev=body.querySelector('[data-r481-prev]'),next=body.querySelector('[data-r481-next]'),period=body.querySelector('[data-r4101-period]'),order=body.querySelector('[data-r4101-order]'),query=body.querySelector('[data-r4101-wallet-query]');
   function paint(){
     if(!valid())return;
     const q=query.value.normalize('NFKC').trim().toLowerCase(),days=Number(period.value);
     const found=rows.filter(r=>(!dir.value||(dir.value==='in'?r.delta>0:r.delta<0))&&(!kind.value||r.kind===kind.value)&&(!days||r.day>s.day-days&&r.day<=s.day)&&(!q||[labels[r.kind],window.GAME_CONFIG.SCENES[r.scene]?.shortName||''].join(' ').normalize('NFKC').toLowerCase().includes(q)));
     if(order.value==='oldest')found.reverse();else if(order.value==='amount')found.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
     const pages=Math.max(1,Math.ceil(found.length/10)),income=found.reduce((sum,r)=>sum+Math.max(0,r.delta),0),expense=found.reduce((sum,r)=>sum+Math.max(0,-r.delta),0),net=income-expense;
     const byCat=new Map();
     for(const r of found){byCat.set(r.kind,(byCat.get(r.kind)||0)+r.delta);}
     const topCats=[...byCat.entries()].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4);
     const maxCat=Math.max(1,...topCats.map(([,v])=>Math.abs(v)));
     const catBars=topCats.length?`<div class="r481-cat-bars" aria-label="主要收支分类">${topCats.map(([k,v])=>`<div class="r481-cat-row"><span>${labels[k]||k}</span><i class="r481-cbar"><b class="${v<0?'is-out':'is-in'}" style="width:${Math.max(6,Math.round(Math.abs(v)/maxCat*100))}%"></b></i><em class="${netCls(v)}">${signedCash(v)}</em></div>`).join('')}</div>`:'';
     body.querySelector('[data-r4101-wallet-summary]').innerHTML=`<small>筛选结果 · ${found.length} 笔（仅近期流水）</small><div class="r481-metrics"><div>收入<b class="r481-credit">${cash(income)}</b></div><div>支出<b class="r481-debit">${cash(expense)}</b></div><div>净额<b class="${netCls(net)}">${signedCash(net)}</b></div></div>${catBars}`;
     page=Math.max(0,Math.min(page,pages-1));
     body.querySelector('[data-r481-rows]').innerHTML=found.slice(page*10,page*10+10).map(r=>`<div class="r481-row"><strong>${labels[r.kind]} <span class="${r.delta<0?'r481-debit':'r481-credit'}">${r.delta>0?'+':'−'}${cash(Math.abs(r.delta))}</span></strong><small>第 ${r.year} 年 ${r.month} 月 · 第 ${r.day} 天 · ${['上午','下午','晚上'][r.period]}${window.GAME_CONFIG.SCENES[r.scene]?.shortName?' · '+ui.escapeAttr(window.GAME_CONFIG.SCENES[r.scene].shortName):''} · 余额 ${cash(r.balance)}</small></div>`).join('')||'<p class="item-desc">暂无符合条件的记录。</p>';
     prev.disabled=page===0;next.disabled=page===pages-1;body.querySelector('[data-r481-pages]').textContent=`${page+1}/${pages} 页 · ${found.length} 笔`;
   }
   dir.onchange=kind.onchange=period.onchange=order.onchange=query.oninput=()=>{page=0;paint();};
   body.querySelector('[data-r4101-wallet-reset]').onclick=()=>{if(!valid())return;dir.value=kind.value=period.value=query.value='';order.value='recent';page=0;paint();};prev.onclick=()=>{page--;paint();};next.onclick=()=>{page++;paint();};paint();
 }
 function daily(body,ui){
   const a=N().actor();if(!a)return;
   const s=E().state,id=a.id,p=N().profile(id),task=p.personalTodo?.day===s.day?p.personalTodo:{done:{}},done=task.done||{};
   const work=window.N2Work.snapshot(),plan=window.N2Life.upcoming(id),events=N().personalEvents(id).filter(r=>r.day===s.day&&!r.settled),route=window.N2Town.route(),health=window.M3174ProfileHealth?.read(E(),id),energy=N().getEnergy(id);
   const actions=new Map();
   const card=(key,title,desc,button,action)=>{actions.set(key,action);return {key,title,desc,button};};
   const navigate=tab=>{ui.closeModal();if(tab==='manage')ui.manageSubTab='todo';ui.setTab(tab);};
   const travel=place=>{const res=window.N2Town.travel(place);if(!res.ok){ui.toast(res.msg,'warn');return;}ui.closeModal();ui.switchWorldView('scene',place);ui.setTab('matchboard');ui.renderAll();};
   const publicPlan=p.m3LifePlan?.active;
   const side=p.sideJob?.id==='canary'?{id:'canary'}:p.sideJob?.id?window.M3Income.view()?.active:null;
   const request=p.neighborhoodRequest,cycle=Math.floor((s.day-1)/4),isPublicRequest=request?.cycle===cycle&&['delivery','help','interview'].includes(request.id);
   const week=window.R4TownWeek?.read(p)?.active,weekText=!week?'四条七日计划与市集行情':week.claimed?'本期已领取奖励':week.doneDay?'挑战完成，奖励待领取':s.day<week.start?'明日开始':s.day>week.end?'本期已过期，可选新计划':Object.values(week.progress).reduce((n,v)=>n+v.length,0)+' 项进度 · 第 '+week.end+' 天截止';
   const bath=health&&window.N2Street.bathAdvice(id,health);
   const budget=window.R4LivingBudget.forecast(p,s.day),budgetText=budget.effective?('未来7日预计 '+cash(budget.week)+(budget.shortfall?' · 预算缺口 '+cash(budget.shortfall):' · 余额充足')):'未开启生活支出计划';
   const cards=[
     card('todo','每日待办',task.claimed?'已领取 ¥45':`${Number(!!done.chat)+Number(!!(done.help||done.visit))}/2 项 · 完成可领取 ¥45`,'查看待办',()=>navigate('manage')),
     card('work','工作与成长',work?.done?'今天已下班':`今日工钱 ${cash(work?.wage)}`,'查看工作',()=>window.N2Work.open(ui)),
     card('request','街坊委托',isPublicRequest?(request.claimed?'本期已领奖':`本期已完成 ${Array.isArray(request.done)?request.done.length:0} 步 · 第 ${cycle*4+4} 天截止`):'查看普通街区委托','查看委托',()=>window.N2Town.openRequests(ui)),
     card('project','社区共建',window.R4CommunityProject.summary(p,s.day),'查看工程',()=>window.M3Desk.open('project')),
     card('life','生活计划',publicPlan&&['career','town','social'].includes(publicPlan.lane)?(publicPlan.claimed?'已完成并领取':`第 ${publicPlan.end} 天截止`):'查看日常成长计划','查看计划',()=>window.M3LifePlan.open(ui)),
     ...(side?.id==='canary'?[]:[card('income','街坊兼职',side?(side.complete?'工钱可领取':side.expired?'兼职已过期':`${side.progress}/${side.shifts} 班 · 第 ${side.deadline} 天截止`):'查看普通零工机会','查看兼职',()=>window.M3Income.open(ui))]),
     card('calendar','个人周历',plan?.title||'暂无近期已确认行程','查看周历',()=>window.N2Life.open(ui,'calendar')),
     card('events','社区活动',events.length?`今日 ${events.length} 项，可查看报名与签到`:'今日暂无开放社区活动','查看活动',()=>navigate('manage')),
     card('route','街区走读',route?`${route.label} · ${route.visited.length}/${route.stops.length} 站`:'暂无路线','查看手账',()=>window.M3Desk.open('town')),
     ...(window.A5Ninja?.has(p)?[card('ninjaRest','超强忍者 · 休息',p.ninjaRest===s.day?'今天已休息，过夜仍自动恢复':'每天一次，恢复身体损耗和状态','立即休息',()=>{
       const result=window.A5Ninja.rest(E(),id);
       if(result.ok){ui.closeModal();ui.renderAll();}
       ui.toast(result.msg,result.ok?'jade':'warn');
     })]:[]),
     card('health','休息与恢复',`精力 ${N().energyText(id)} · 健康 ${health?.overall??100} · 整洁 ${health?.overallCleanliness??100}`,'商业街',()=>window.N2Street.open(ui)),
     ...(bath?.needed&&!bath.blocked?[card('bath','整洁度恢复',bath.text,'前往澡堂',()=>N().isNearDeath(id)?window.N2Street.openShop(ui,'clinic'):window.N2Street.openShop(ui,'bathhouse'))]:[]),
     card('clinic','全身调理',`个人健康度 ${health?.overall??100}/100 · 华佗诊所`,'前往诊所',()=>window.N2Street.openShop(ui,'clinic')),
     card('wallet','个人钱包',cash(p.personalBalance),'查看流水',()=>window.M3Desk.open('wallet')),
     card('growth','成长档案',window.A5Goals.summary()||'查看日常履历与属性趋势','查看档案',()=>window.M3Desk.open('growth')),
     card('budget','生活预算',budgetText,'管理预算',()=>window.M3Desk.open('budget')),
     card('career','职业生涯','招聘、面试、试用与晋升','查看职业',()=>window.M3Desk.open('career')),
     card('enterprise','个人产业','开店、进货、员工与经营','查看产业',()=>window.M3Desk.open('enterprise')),
     ...(window.A5AdultDesk?.visible?.()?[card('a5desk','安排台',window.A5Pact?.due().length?'今天有 '+window.A5Pact.due().length+' 项伴侣约定可以做':'约人、互动与事后跟进','打开安排台',()=>{ui.closeModal();ui.manageSubTab='a5-desk';ui.setTab('manage');})]:[]),
     ...(window.A5NightGather?.available?.()?[card('gather','夜聚',window.A5NightGather.summary(),'打开夜聚',()=>window.M3Desk.open('gather'))]:[]),
     card('trend','风向口碑',window.M3TownEffects.summary(),'查看风向',()=>window.M3Desk.open('trend')),
     card('fair','每月节会',window.A5Fair.summary(),'查看节会',()=>window.M3Desk.open('fair')),
     ...(a.age>=18?[card('county65','临江生活簿','旅行、流水和成长档案','打开生活簿',()=>window.A5County.open())]:[]),
     ...(window.A5Legacy?.chosen(E(),a.id)?[card('legacy','传给下一代',window.A5Legacy.summary(),'安排接班',()=>window.M3Desk.open('legacy'))]:[]),
     card('trip','出门旅行',window.A5Trip.summary(),'查看旅行',()=>window.M3Desk.open('trip')),
     card('fish','江边垂钓',window.A5Fish.summary(),'去钓鱼',()=>window.M3Desk.open('fish')),
     card('teahouse','茶馆签谜',window.A5TeaHouse.summary(),'去茶馆',()=>window.M3Desk.open('teahouse')),
     card('housing','房产与生活','租住、购房与家具升级','查看住房',()=>window.M3Desk.open('housing')),
     card('week','临江周记',weekText,'查看周记',()=>window.M3Desk.open('week')),
     card('autoplay','全自动人生',window.A5AutoPlay?.summary?.()||'自动工作、学习、恋爱、结婚、生子与离婚','打开托管',()=>window.M3Desk.open('autoplay'))
   ];
   if(route&&!route.claimed)for(const [i,place] of route.stops.entries())if(!route.visited.includes(place)&&window.GAME_CONFIG.SCENES[place])cards.push(card('stop'+i,'走读未到访',window.GAME_CONFIG.SCENES[place].shortName,'前往街区',()=>travel(place)));
   const schedule=window.R4TownSchedule?.summary(E(),s.currentScene)||'';
   const project=window.R4CommunityProject.view(p,s.day),exp=window.R4Enterprise.read(p),home=window.R4Housing.read(p);
   const doneTodo=!!task.claimed,todoReady=!doneTodo&&!!done.chat&&!!(done.help||done.visit);
   const status={
     todo:doneTodo?'done':todoReady?'reward':'today',
     work:work?.done?'done':'today',
     request:request?.claimed&&isPublicRequest?'done':isPublicRequest?'today':'info',
     project:project?.pending?'reward':project?.closed||project?.today?'done':'today',
     life:publicPlan&&['career','town','social'].includes(publicPlan.lane)?(publicPlan.claimed?'done':'today'):'info',
     income:side?.complete?'reward':side?.expired?'info':side?'today':'info',
     calendar:plan?'today':'info',events:events.length?'today':'info',
     route:route?.claimed?'done':route?'today':'info',
     bath:bath?.free?'today':'info',
     health:energy<=20||health?.overall<=20?'rest':'info',clinic:health?.overall<60?'rest':'info',
     enterprise:Object.values(exp).some(b=>b.lastDay!==s.day)?'today':'info',
     budget:budget.shortfall>0?'notice':'info',housing:home?.mode==='rent'&&home.until-s.day<=2?'notice':'info',
     week:week?.doneDay&&!week.claimed?'reward':week?.claimed?'done':week&&s.day>=week.start&&s.day<=week.end?'today':'info',
     autoplay:'today'
   };
   const groups={todo:'today',autoplay:'today',work:'career',request:'town',project:'town',life:'today',income:'career',calendar:'today',events:'town',route:'town',health:'life',bath:'life',clinic:'life',wallet:'finance',growth:'career',budget:'finance',career:'career',enterprise:'finance',housing:'life',week:'town'};
   const names={reward:'可领取',today:'待查看',done:'已完成',rest:'精力/健康偏低',notice:'需要关注',info:''};
   const filters=[['focus','今日重点'],['all','全部'],['done','已完成'],['today','日常事务'],['town','县城探索'],['career','工作成长'],['finance','钱包经营'],['life','生活照顾']];
   for(const c of cards){c.group=groups[c.key]||'town';c.status=status[c.key]||(c.key.startsWith('stop')?'today':'info');}
   const rank={reward:0,rest:1,notice:2,today:3,info:4,done:5};
   const esc=ui.escapeAttr,cap=Math.max(1,N().energyCap(id)),rewardCount=cards.filter(c=>c.status==='reward').length;
   const focusCount=cards.filter(c=>['reward','rest','notice','today'].includes(c.status)).length;
   // 没有待办的入口只占一格，整块可点；要处理的事项保留完整卡片。
   const slim=c=>['info','done'].includes(c.status);
   const markup=c=>slim(c)?`<article class="r481-task r491-action-card r491-slim" data-r491-group="${c.group}" data-r491-state="${c.status}"><button type="button" data-r481-action="${c.key}" title="${esc(c.button)}" aria-label="${esc(c.title+' · '+c.desc+' · '+c.button)}"><strong>${esc(c.title)}${c.status==='done'?' ✓':''}</strong><small>${esc(c.desc)}</small></button></article>`:`<article class="r481-task r491-action-card" data-r491-group="${c.group}" data-r491-state="${c.status}"><div class="r491-cardtop"><strong>${esc(c.title)}</strong>${names[c.status]?'<span class="r491-tag is-'+c.status+'">'+names[c.status]+'</span>':''}</div><small>${esc(c.desc)}</small><button class="btn-subtle" data-r481-action="${c.key}">${esc(c.button)}</button></article>`;
   const counts=Object.fromEntries(filters.map(([k])=>[k,cards.filter(c=>k==='all'||k==='focus'&&['reward','rest','notice','today'].includes(c.status)||k==='done'&&c.status==='done'||k===c.group).length]));
   const restCount=cards.filter(c=>c.status==='rest'||c.status==='notice').length;
   // 默认只列今天要做、能领的；没有时才列全部。搜索总是查全部。
   const firstFilter=focusCount?'focus':'all';
   const visibleDate=esc(E().getDateString()),place=esc(window.GAME_CONFIG.SCENES[s.currentScene]?.shortName||'县城');
   const weather=E().getCurrentWeather?.()?.name||'',trendTag=window.M3TownEffects?.trend?.(E())?.tag||'';
   const autoLive=Boolean(window.A5AutoPlay?.config?.(E())?.enabled||window.A5AutoPlay?.isIdleRunning?.());
   const freeLive=Boolean(window.A5Free?.config?.(E())?.on);
   const heroPills=[
     weather&&`<span class="r491-pill">${esc(weather)}${trendTag?' · '+esc(trendTag):''}</span>`,
     autoLive&&'<span class="r491-pill is-live">全自动托管中</span>',
     freeLive&&'<span class="r491-pill is-rose">自由模式 · 开</span>'
   ].filter(Boolean).join('');
   const heroLinks=`<div class="r491-hero-links"><button type="button" data-r491-hero-action="autoplay">全自动人生</button>${a.age>=18?'<button type="button" data-r491-hero-action="county65">临江生活簿</button>':''}<button type="button" data-r491-hero-action="wallet">钱包流水</button></div>`;
   body.innerHTML=`<section class="r481-daily r491-action">
      <div class="r491-hero"><div><small>${visibleDate} · ${place}</small><h3>${esc(a.name)} · 今日行动</h3><p>${focusCount} 项今日重点${rewardCount?' · '+rewardCount+' 项可领取':''}</p>${heroPills?`<div class="r491-pills">${heroPills}</div>`:''}</div>
      ${heroLinks}
      <div class="r491-summary"><div><small>个人钱包</small><b>${cash(p.personalBalance)}</b></div><div><small>精力</small><b>${esc(N().energyText(id))}</b></div><div><small>健康 / 整洁</small><b>${health?.overall??100} / ${health?.overallCleanliness??100}</b></div></div>
      <div class="r4101-day-summary" aria-label="今日事项摘要"><span>待领取 <b>${rewardCount}</b></span><span>需要关注 <b>${restCount}</b></span><span>已完成 <b>${counts.done}</b></span></div>
      <progress class="r491-energy" value="${Math.max(0,Math.min(cap,energy))}" max="${cap}" aria-label="当前精力"></progress></div>
      ${schedule?`<details class="r491-schedule"><summary>当前街区 · 时段提示</summary><p>${esc(schedule)}</p></details>`:''}
      <div class="r491-filters" role="group" aria-label="筛选行动">${filters.map(([k,n])=>`<button type="button" class="btn-subtle" data-r491-filter="${k}" aria-pressed="${k===firstFilter}">${n}<small class="r4101-filter-count">${counts[k]}</small></button>`).join('')}</div>
      <div class="r4101-wallet-search"><input type="search" data-r4101-action-query placeholder="搜索事项或地点" aria-label="搜索今日行动"><button type="button" class="btn-subtle" data-r4101-action-clear>清空</button></div>
      <p class="item-desc" data-r491-count aria-live="polite"></p>
      <div class="r481-task-grid">${cards.slice().sort((a,b)=>rank[a.status]-rank[b.status]).map(markup).join('')}</div>
      <p data-r491-empty hidden>当前分类没有匹配的行动，可清空搜索或切回全部。</p></section>`;
   const renderedDay=s.day,slot=E().saveSlot,valid=()=>body.isConnected&&E().state===s&&E().saveSlot===slot&&N().selectedId()===id;
   let currentFilter=firstFilter;const actionQuery=body.querySelector('[data-r4101-action-query]');
   const paint=filter=>{
     if(!valid())return;currentFilter=filter;
     let n=0;const q=actionQuery.value.trim().normalize('NFKC').toLowerCase();
     body.querySelectorAll('[data-r491-group]').forEach(el=>{const grouped=q||filter==='all'||filter==='focus'&&['reward','rest','notice','today'].includes(el.dataset.r491State)||filter==='done'&&el.dataset.r491State==='done'||filter===el.dataset.r491Group;const show=grouped&&(!q||el.textContent.normalize('NFKC').toLowerCase().includes(q));el.hidden=!show;if(show)n++;});
     body.querySelectorAll('[data-r491-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.r491Filter===filter)));
     body.querySelector('[data-r491-count]').textContent=q?'找到 '+n+' 项':n+' 项 · '+(filter==='focus'?'其余入口在「全部」里':'可领取和紧急事项优先');
     body.querySelector('[data-r491-empty]').hidden=n>0;
   };
   body.querySelectorAll('[data-r491-filter]').forEach(b=>b.onclick=()=>paint(b.dataset.r491Filter));
   actionQuery.oninput=()=>paint(currentFilter);body.querySelector('[data-r4101-action-clear]').onclick=()=>{actionQuery.value='';paint(currentFilter);};
   body.querySelectorAll('[data-r481-action],[data-r491-hero-action]').forEach(b=>b.onclick=()=>{
     if(!valid())return;
     const key=b.dataset.r481Action||b.dataset.r491HeroAction;
     // Navigation opens a fresh panel and is safe after day rollover. A walking
     // route shortcut is tied to its old route snapshot; refresh it first.
     if(key.startsWith('stop')&&s.day!==renderedDay){daily(body,ui);ui.toast('走读路线已更新，请重新选择。','warn');return;}
     actions.get(key)?.();
   });paint(firstFilter);
 }
 window.R4DailyPanel={observe,note,discardNote,checkpointNotes,stage,wallet,daily,restorePracticeVitals};
})();
