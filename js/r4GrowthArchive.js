'use strict';
// Personal growth observations are added only by a real successful save.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2;
 const LIMIT=90,EVENT_LIMIT=120;
 const safeNum=(v,min,max)=>Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v))):null;
 const dayOk=d=>Number.isSafeInteger(d)&&d>=1;
 const metrics={social:['社交能力',0,100],life:['生活能力',0,100],energy:['基础精力',-100,100],health:['个人健康度',0,100],clean:['个人整洁度',0,100],balance:['个人钱包',0,1e9],xp:['职业经验合计',0,3000]};
 const milestoneLabels={visit5:'探访 5 个街区',visit12:'探访 12 个街区',visit22:'探访 22 个街区',stamp6:'集章 6 个街区',stamp12:'集章 12 个街区',stamp22:'集章 22 个街区'};
 const eventLabels={goal:'人生成就',trip:'旅行',love:'约会与纪念日',project:'社区共建',week:'七日挑战',market:'市集订单',career:'职业生涯',enterprise:'个人产业',housing:'住房消费',work:'日常工作',community:'社区活动签到',milestone:'县城里程碑',todo:'领取每日补贴'};
 const ordinaryJob=j=>typeof j==='string'&&j.trim()&&!/失足|色情|性爱|性奴|脱衣|魅魔|色欲|成人情趣|妓|卖淫/.test(j)?j.trim().slice(0,60):'其他职业';
 const kindOk=k=>Object.hasOwn(eventLabels,k);
 const validPoint=r=>r&&dayOk(r.day)&&Object.keys(metrics).some(k=>Number.isFinite(r[k]));
 const validEvent=r=>r&&typeof r.key==='string'&&r.key.length<180&&dayOk(r.day)&&kindOk(r.kind)&&typeof r.detail==='string'&&r.detail.length<120;
 const oldRows=(old,key,valid,limit)=>Array.isArray(old?.[key])?old[key].filter(valid).slice(0,limit):[];
 const money=v=>'¥'+Number(v||0).toLocaleString('zh-CN');
 function point(e,id,p){
   const h=window.M3174ProfileHealth?.read(e,id);
   const v={day:e.state.day,social:safeNum(p.socialSkill,0,100),life:safeNum(p.lifeSkill,0,100),
      energy:safeNum(p.energy,-100,100),health:safeNum(h?.overall,0,100),clean:safeNum(h?.overallCleanliness,0,100),
      balance:safeNum(p.personalBalance,0,1e9),
      xp:Object.values(p.work?.skills||{}).filter(x=>Number.isFinite(x)).reduce((a,b)=>a+(safeNum(b,0,500)||0),0)};
   return v;
 }
 function events(e,id,p){
   const s=e.state,rows=[];
   for(const r of (Array.isArray(p.work?.history)?p.work.history.slice(0,12):[])){
     if(!dayOk(r?.day)||r.day>s.day||ordinaryJob(r.job)==='其他职业')continue;
     if(Number.isSafeInteger(r.wage)&&r.wage>=0&&r.wage<=800)rows.push({key:'work:'+r.day,day:r.day,kind:'work',detail:ordinaryJob(r.job)+' · 工资 '+money(r.wage)});
   }
   for(const [key,r] of Object.entries(p.communityParticipation||{})){
     if(!dayOk(r?.day)||r.day>s.day||!['attended','claimed'].includes(r.stage)||key.length>140)continue;
     rows.push({key:'community:'+key,day:r.day,kind:'community',detail:'已签到参加社区活动'});
   }
   for(const [key,day] of Object.entries(s.r4TownProgress?.records?.['p:'+id]?.exploration||{})){
     if(dayOk(day)&&day<=s.day&&Object.hasOwn(milestoneLabels,key))
       rows.push({key:'milestone:'+key,day,kind:'milestone',detail:milestoneLabels[key]});
   }
   if(p.personalTodo?.day===s.day&&p.personalTodo.claimed===true)rows.push({key:'todo:'+s.day,day:s.day,kind:'todo',detail:'已完成并领取每日待办补贴'});
   const pathNames={community:'社区服务',food:'餐饮烘焙',repair:'技术维修',photo:'文创摄影'},stageNames=['试用期','正式员工','骨干','资深'];
   for(const h of window.R4CareerPath?.read(p)?.history||[]){
     if(!dayOk(h.day)||h.day>s.day||!Object.hasOwn(pathNames,h.path)||!['hire','promote'].includes(h.kind))continue;
     rows.push({key:'career:'+h.path+':'+h.day+':'+h.kind+':'+h.level,day:h.day,kind:'career',detail:pathNames[h.path]+' · '+(h.kind==='hire'?'开始试用':stageNames[h.level])});
   }
   for(const [key,b] of Object.entries(window.R4Enterprise?.read(p)||{})){
     const name=window.R4Enterprise?.catalog?.[key]?.name;
     if(!name)continue;
     if(dayOk(b.bought)&&b.bought<=s.day)rows.push({key:'enterprise:'+key+':'+b.bought+':buy',day:b.bought,kind:'enterprise',detail:'购入'+name});
     for(const h of b.rows||[])if(dayOk(h.day)&&h.day<=s.day&&Number.isSafeInteger(h.net))
       rows.push({key:'enterprise:'+key+':'+h.day+':open',day:h.day,kind:'enterprise',detail:name+'营业净额 '+money(h.net)});
   }
   for(const h of (Array.isArray(p.r4Wallet81?.rows)?p.r4Wallet81.rows:[]).filter(r=>r?.kind==='housing').slice(0,30)){
     if(dayOk(h.day)&&h.day<=s.day&&Number.isSafeInteger(h.delta)&&h.delta<0&&Number.isSafeInteger(h.balance))
       rows.push({key:'housing:'+h.day+':'+h.delta+':'+h.balance,day:h.day,kind:'housing',detail:'住所与家具实际支出 '+money(-h.delta)});
   }
   for(const h of window.R4TownWeek?.read(p)?.history||[]){if(dayOk(h.day)&&h.day<=s.day)rows.push({key:'week:'+h.path+':'+h.day,day:h.day,kind:'week',detail:window.R4TownWeek.paths[h.path].title+' · 奖励 '+money(h.reward)});}
   for(const h of window.R4TownWeek?.orderRows(p)||[]){if(dayOk(h.day)&&h.day<=s.day)rows.push({key:'market:'+h.week,day:h.day,kind:'market',detail:window.R4Enterprise.catalog[h.key].name+' · 订单收入 '+money(h.revenue)});}
   for(const h of window.R4CommunityProject?.read(p)?.history||[]){if(dayOk(h.claimed)&&h.claimed<=s.day){const project=window.R4CommunityProject.projects[h.week%window.R4CommunityProject.projects.length];rows.push({key:'project:'+h.week,day:h.claimed,kind:'project',detail:project.name+' · '+project.badge});}}
   rows.push(...(window.A5Goals?.events(id,p)||[]));
   return rows;
 }
 // 日常流水先让位，大事留得更久。
 const routine=r=>/^(work|todo|community):/.test(r.key)||r.key.startsWith('enterprise:')&&r.key.endsWith(':open');
 const keepRows=list=>list.length<=EVENT_LIMIT?list:[...list.filter(r=>!routine(r)),...list.filter(routine)].slice(0,EVENT_LIMIT).sort(byDay);
 const byDay=(a,b)=>b.day-a.day||a.key.localeCompare(b.key);
 function stage(e){
   const s=e.state,id=s?.n2?.actorId,p=s?.n2?.profiles?.['p:'+id];
   if(!id||!p||!dayOk(s.day)||!Number.isFinite(p.personalBalance))return;
   const old=p.r4Growth84,descriptor=Object.getOwnPropertyDescriptor(p,'r4Growth84');
   const points=oldRows(old,'points',validPoint,LIMIT).filter(q=>q.day!==s.day&&q.day<=s.day);
   points.unshift(point(e,id,p));points.sort((a,b)=>b.day-a.day);points.length=Math.min(points.length,LIMIT);
   const byKey=new Map(oldRows(old,'events',validEvent,EVENT_LIMIT).filter(r=>r.day<=s.day).map(r=>[r.key,r]));
   for(const r of events(e,id,p))byKey.set(r.key,r);
   const archive={points,events:keepRows([...byKey.values()].sort(byDay))};
   if(JSON.stringify(old)===JSON.stringify(archive))return;
   p.r4Growth84=archive;
   return {commit(){},rollback(){if(descriptor)Object.defineProperty(p,'r4Growth84',descriptor);else delete p.r4Growth84;}};
 }
 let growthTab='goals';
 function render(body,ui,note=''){
   const a=N()?.actor();if(!a)return;
   const id=a.id,s=E().state,p=s.n2?.profiles?.['p:'+id]||{},archive=p.r4Growth84;
   const esc=x=>ui.escapeAttr(String(x??''));
   const points=oldRows(archive,'points',validPoint,LIMIT).filter(q=>q.day<=s.day).sort((a,b)=>a.day-b.day);
   const rows=oldRows(archive,'events',validEvent,EVENT_LIMIT).filter(r=>r.day<=s.day);
   // Pre-existing explicit career history is not a generated historical snapshot.
   const careers=(Array.isArray(a.occupationHistory)?a.occupationHistory:[]).slice(-10).reverse().filter(r=>r&&typeof r==='object'&&r.date&&ordinaryJob(r.job)!=='其他职业'&&ordinaryJob(r.to)!=='其他职业');
   const months=(Array.isArray(p.r4Wallet81?.months)?p.r4Wallet81.months:[]).filter(r=>r&&Number.isSafeInteger(r.year)&&r.year>=1&&Number.isInteger(r.month)&&r.month>=1&&r.month<=12&&Number.isSafeInteger(r.income)&&r.income>=0&&Number.isSafeInteger(r.expense)&&r.expense>=0).slice(0,24).sort((a,b)=>a.year-b.year||a.month-b.month);
   const max=Math.max(1,...months.flatMap(r=>[r.income,r.expense]));
   const L=window.A5Look,cur=point(E(),id,p);
   const statStrip=`<div class="r484-stats" aria-label="当前成长快照">
     <div><small>社交能力</small><b>${cur.social??0}</b></div>
     <div><small>生活能力</small><b>${cur.life??0}</b></div>
     <div><small>个人健康</small><b>${cur.health??100}</b></div>
     <div><small>个人整洁</small><b>${cur.clean??100}</b></div>
     <div><small>职业经验</small><b>${cur.xp??0}</b></div>
     <div><small>个人钱包</small><b>${money(cur.balance)}</b></div>
   </div>`;
   body.innerHTML=`<section class="r484-growth"><h3>${esc(a.name)} · 成长档案</h3>
    <p class="item-desc">按已成功保存的每日最后状态记录，最多 90 个记录日；旧存档只使用已有真实记录，不补造历史。</p>
    ${statStrip}
    ${L.tabs([['goals','成就'],['trend','趋势'],['life','经历']],growthTab)}
    ${L.pane('goals',growthTab,`${window.A5Goals?.markup(esc,note)||''}`)}
    ${L.pane('trend',growthTab,`<label class="r484-select">属性趋势<select data-r484-metric>${Object.entries(metrics).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label><div data-r484-chart></div><h4>月度收支趋势</h4><p class="item-desc">使用个人钱包流水；只列出有真实净变动记录的月份，不含事务所资金。</p>
    ${months.length?months.map(r=>`<div class="r484-row"><strong>第 ${r.year} 年 ${r.month} 月 · 净额 ${money(r.income-r.expense)}</strong>
    <div class="r484-money-bar"><i style="width:${r.income/max*100}%"></i></div><small>收入 ${money(r.income)}</small>
    <div class="r484-money-bar is-expense"><i style="width:${r.expense/max*100}%"></i></div><small>支出 ${money(r.expense)}</small></div>`).join(''):'<p class="item-desc">暂无已保存的月度收支。</p>'}`)}
    ${L.pane('life',growthTab,`<h4>人生时间轴</h4><p class="item-desc">工作、职业生涯、个人产业、住房消费、七日挑战、市集订单、社区共建、社区、每日待办、县城里程碑，以及成就、旅行、约会和纪念日。最多保留 120 条，超出时先去掉日常流水。</p>
    <label class="r484-select">查找<input type="search" data-r484-find placeholder="例如：旅行、茶馆、第 30 天"></label>
    <label class="r484-select">筛选<select data-r484-event><option value="">全部</option>${Object.entries(eventLabels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
    <div data-r484-events></div><div class="r484-pages"><button class="btn-subtle" data-r484-prev>上一页</button><span data-r484-page></span><button class="btn-subtle" data-r484-next>下一页</button></div>
    <h4>职业履历</h4><p>当前职业：${esc(ordinaryJob(a.job))}</p>
    ${careers.length?careers.map(r=>`<div class="r484-row"><strong>${esc(ordinaryJob(r.job))} → ${esc(ordinaryJob(r.to))}</strong><small>${esc(r.date)}</small></div>`).join(''):'<p class="item-desc">暂无已有职业变更记录。</p>'}`)}</section>`;
   L.bindTabs(body,id=>{growthTab=id;});
   const stale=()=>!body.isConnected||E().state!==s||N().selectedId()!==id;
   const metric=body.querySelector('[data-r484-metric]'),chart=body.querySelector('[data-r484-chart]');
   function graph(){
     if(stale())return;
     const k=metric.value,[name,lo,cap]=metrics[k]||metrics.social;
     const data=points.filter(r=>Number.isFinite(r[k])&&r[k]>=lo&&r[k]<=cap);
     if(!data.length){chart.innerHTML='<p class="item-desc">尚无已保存的属性趋势；下次成功保存后开始记录。</p>';return;}
     const hi=k==='balance'||k==='xp'?Math.max(1,...data.map(r=>r[k])):cap,minDay=data[0].day,maxDay=data.at(-1).day;
     const x=r=>12+(maxDay===minDay?128:(r.day-minDay)/(maxDay-minDay)*256),y=r=>102-(r[k]-lo)/(hi-lo)*88;
     const last=data.at(-1),first=data[0],diff=last[k]-first[k],fmt=n=>k==='balance'?money(n):String(n);
     const diffTag=data.length>1?`<span class="r484-delta ${diff>0?'is-up':diff<0?'is-down':''}">${diff>0?'+':diff<0?'−':''}${fmt(Math.abs(diff))}</span>`:'';
     const pts=data.map(r=>x(r)+','+y(r)).join(' ');
     const area=data.length>1?`<polygon points="${x(first)},102 ${pts} ${x(last)},102" fill="#367c71" fill-opacity=".14"/>`:'';
     chart.innerHTML=`<div class="r484-row"><div class="r484-chart-head"><strong>${name} · ${fmt(last[k])}</strong>${diffTag}</div>
       <svg viewBox="0 0 280 116" role="img" aria-label="${name}趋势，从${fmt(first[k])}到${fmt(last[k])}">
       <path d="M12 14V102H268" fill="none" stroke="currentColor" opacity=".3"/>
       ${area}
       <polyline points="${pts}" fill="none" stroke="#367c71" stroke-width="2.2"/>
       ${data.map(r=>`<circle cx="${x(r)}" cy="${y(r)}" r="2.8" fill="#367c71"><title>第 ${r.day} 天：${fmt(r[k])}</title></circle>`).join('')}</svg>
       <small>第 ${minDay} 天 → 第 ${maxDay} 天 · ${data.length} 个采样日</small>
       <details><summary>查看记录值</summary>${data.slice().reverse().map(r=>`<div>第 ${r.day} 天：${fmt(r[k])}</div>`).join('')}</details></div>`;
   }
   window.A5Goals?.bind(body,ui,()=>!stale(),msg=>render(body,ui,msg));
   const find=body.querySelector('[data-r484-find]');find.oninput=()=>{page=0;paint();};
   let page=0;const filter=body.querySelector('[data-r484-event]'),prev=body.querySelector('[data-r484-prev]'),next=body.querySelector('[data-r484-next]');
   function paint(){
      if(stale())return;
      const q=find.value.normalize('NFKC').replace(/\s+/g,'').toLowerCase(),list=rows.filter(r=>(!filter.value||r.kind===filter.value)&&(!q||(eventLabels[r.kind]+'第'+r.day+'天'+r.detail).replace(/\s+/g,'').toLowerCase().includes(q))),pages=Math.max(1,Math.ceil(list.length/10));page=Math.max(0,Math.min(page,pages-1));
      body.querySelector('[data-r484-events]').innerHTML=list.slice(page*10,page*10+10).map(r=>`<div class="r484-row"><div class="r484-ev-head"><span class="r484-kind is-${r.kind}">${eventLabels[r.kind]}</span><small>第 ${r.day} 天</small></div><p class="r484-ev-detail">${esc(r.detail)}</p></div>`).join('')||'<p class="item-desc">暂无符合条件的记录。</p>';
      prev.disabled=page===0;next.disabled=page>=pages-1;body.querySelector('[data-r484-page]').textContent=`${page+1}/${pages} 页 · ${list.length} 条`;
   }
   metric.onchange=graph;filter.onchange=()=>{page=0;paint();};prev.onclick=()=>{page--;paint();};next.onclick=()=>{page++;paint();};graph();paint();
 }
 window.R4GrowthArchive={stage,render};
})();
