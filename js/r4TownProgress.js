'use strict';
// Ordinary town-life milestones. Read views never create records or award money.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,T=()=>window.N2Town,S=()=>E().state;
 const scenes=()=>window.GAME_CONFIG.SCENES,actorId=()=>N().selectedId()||'';
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const count=x=>Number.isSafeInteger(x)&&x>=0?x:0;
 const esc=x=>window.GameUI.escapeAttr(String(x??''));
 const good=msg=>({ok:true,msg}),bad=msg=>({ok:false,msg});
 const key=id=>id?'p:'+id:'office';
 const read=(id=actorId())=>{const r=S().r4TownProgress?.records?.[key(id)];return obj(r)?r:{};};
 function edit(id=actorId()){
  const s=S();
  if(!obj(s.r4TownProgress))s.r4TownProgress={};
  if(!obj(s.r4TownProgress.records))s.r4TownProgress.records={};
  const k=key(id);if(!obj(s.r4TownProgress.records[k]))s.r4TownProgress.records[k]={};
  return s.r4TownProgress.records[k];
 }
 const transact=fn=>window.M3VenueInvites.saveAction(E(),fn,'存档未写入，手账及奖励均未改变。');
 const current=()=>{const id=actorId(),a=N().actor();return id&&a?.id===id&&N().playable(a)?a:null;};
 const btn=(label,act,disabled=false,reason='')=>{
  const why=disabled&&reason?String(reason):'';
  const button=`<button class="btn-subtle r4-town-button" type="button" data-town-action="${esc(act)}" ${disabled?'disabled':''} ${why?'aria-label="'+esc(label+'：'+why)+'"':''}>${esc(label)}</button>`;
  return why?`<div class="r4-town-action">${button}<small class="r4-action-reason">${esc(why)}</small></div>`:button;
 };
 const panel=(name,content)=>`<details class="r4-town-panel"><summary>${esc(name)}</summary>${content}</details>`;
 const sections=[],actions=new Map();
 const add=(name,render)=>sections.push({name,render});
 const register=(name,fn)=>actions.set(name,fn);
 function run(action){
  const [name,...args]=String(action).split('|'),fn=actions.get(name);
  return fn?fn(...args):bad('该事项不存在。');
 }
 const milestones=[{id:'visit5',field:'visited',goal:5,reward:100},{id:'visit12',field:'visited',goal:12,reward:240},{id:'visit22',field:'visited',goal:22,reward:500},{id:'stamp6',field:'stamps',goal:6,reward:180},{id:'stamp12',field:'stamps',goal:12,reward:360},{id:'stamp22',field:'stamps',goal:22,reward:800}];
 const title=m=>(m.field==='visited'?'探访':'集章')+' '+m.goal+' 个街区';
 const validRecord=(r,k)=>obj(r[k])?r[k]:{};
 register('claim-explore',id=>{
  const a=current(),m=milestones.find(x=>x.id===id);
  if(!a||!m)return bad('请选择居民及有效里程碑。');
  if(validRecord(read(),'exploration')[id]||T().progress()[m.field]<m.goal)return bad('未达成或已经领取。');
  return transact(()=>{
   if(!N().credit(m.reward,a.id,{source:'personal',ledger:'town'}))return bad('个人钱包无法收款。');
   const r=edit();r.exploration={...validRecord(r,'exploration'),[id]:S().day};return good('已领取 '+m.reward+' 元探索奖励。');
  });
 });
 register('claim-explore-all',()=>{
  const a=current();if(!a)return bad('请选择居民。');
  const p=T().progress(),claims=validRecord(read(),'exploration');
  const ready=milestones.filter(m=>!claims[m.id]&&p[m.field]>=m.goal);
  if(!ready.length)return bad('当前没有可领取的探索奖励。');
  return transact(()=>{
   let total=0,n=0;const next={...validRecord(edit(),'exploration')};
   for(const m of ready){
    if(!N().credit(m.reward,a.id,{source:'personal',ledger:'town'}))break;
    next[m.id]=S().day;total+=m.reward;n++;
   }
   if(!n)return bad('个人钱包无法收款。');
   edit().exploration=next;
   return good('已一键领取 '+n+' 项探索奖励，共 ¥'+total.toLocaleString('zh-CN')+'。');
  });
 });
 register('visit-scene',id=>{
  if(!current()||!Object.hasOwn(scenes(),id))return bad('街区无法访问。');
  // Navigation itself uses the existing game route and restrictions.
  const result=T().travel(id);
  if(result?.ok){window.GameUI.closeModal();window.GameUI.switchWorldView('scene',id);window.GameUI.renderAll();}
  return result;
 });
 add('街区探索与盖章',()=>{
  if(!current())return '<p>请切换到居民，使用该居民的真实街区访问和盖章记录。</p>';
  const p=T().progress(),claims=validRecord(read(),'exploration');
  const vPct=Math.round(p.visited/Math.max(1,p.total)*100),sPct=Math.round(p.stamps/Math.max(1,p.total)*100);
  const ready=milestones.filter(m=>!claims[m.id]&&p[m.field]>=m.goal),readySum=ready.reduce((acc,m)=>acc+m.reward,0);
  const batchBtn=ready.length>=2?`<div class="r4-town-batch"><button type="button" class="btn-primary r4-town-button" data-town-action="claim-explore-all">一键领完 ${ready.length} 项探索奖励 · ¥${readySum.toLocaleString('zh-CN')}</button></div>`:'';
  return `<div class="r4101-town-progress"><div><strong>探访 ${p.visited}/${p.total} <em>${vPct}%</em></strong><progress max="${Math.max(1,p.total)}" value="${p.visited}"></progress></div><div><strong>印章 ${p.stamps}/${p.total} <em>${sPct}%</em></strong><progress max="${Math.max(1,p.total)}" value="${p.stamps}"></progress></div></div>${batchBtn}<div class="r4-town-list">`+milestones.filter((m,i)=>claims[m.id]?false:p[m.field]>=m.goal||milestones.find(x=>x.field===m.field&&!claims[x.id]&&p[x.field]<x.goal)===m).map(m=>`<div class="r4-town-row${!claims[m.id]&&p[m.field]>=m.goal?' is-ready':''}"><span>${title(m)} · ¥${m.reward}</span>${btn(claims[m.id]?'已领取':p[m.field]>=m.goal?'领取':'未达成','claim-explore|'+m.id,!!claims[m.id]||p[m.field]<m.goal,claims[m.id]?'奖励已领取':'还差 '+Math.max(0,m.goal-p[m.field])+' 个街区')}</div>`).join('')+
    '</div><p>已领取 '+milestones.filter(m=>claims[m.id]).length+' / '+milestones.length+' 项探索奖励，这里只列可领取的和下一个目标。</p><h4>街区目录</h4><div class="r4101-street-filters"><label>搜索街区<input type="search" data-town-scene-query placeholder="输入街区名称"></label><label>探索状态<select data-town-scene-status><option value="">全部</option><option value="unvisited">未探访</option><option value="visited">已探访</option><option value="unstamped">未盖章</option><option value="stamped">已盖章</option></select></label></div><p data-town-scene-count role="status"></p><div class="r4-town-list">'+Object.entries(scenes()).map(([id,sc])=>{const r=T().read(id),familiarity=Math.max(0,Math.min(100,Math.round(Number(r.familiarity)||0)));return `<div class="r4-town-row r4101-town-scene" data-town-scene-row data-scene-name="${esc([sc.name,sc.shortName].filter(Boolean).join(' '))}" data-visited="${!!r.visited}" data-stamped="${!!r.stamp}"><span><strong>${esc(sc.shortName||sc.name)}</strong><small>${r.visited?'已探访':'未探访'} · ${r.stamp?'已盖章':'未盖章'}</small><small>熟悉度 ${familiarity}/100</small><progress max="100" value="${familiarity}" aria-label="街区熟悉度"></progress></span>${btn('前往','visit-scene|'+id,N().isNearDeath?.(actorId()),'当前无法出行，请先就医')}</div>`;}).join('')+'</div><button type="button" class="btn-subtle" data-town-scene-all hidden></button>';
 });
 const festivals=[
  {name:'春灯牵线周',goal:2,reward:600,metric:'totalDeals',unit:'成单'},
  {name:'邻里团圆周',goal:3,reward:900,metric:'totalDeals',unit:'成单'},
  {name:'临江丰收周',goal:1500,reward:450,metric:'totalIncome',unit:'事务所收入'},
  {name:'岁末红绳周',goal:4,reward:1200,metric:'totalDeals',unit:'成单'}
 ];
 const festival=()=>{
  const d=count(S().day),month=Math.floor(Math.max(0,d-1)/30),offset=(Math.max(0,d-1)%30)+1;
  return {...festivals[month%4],month,offset,open:d>0&&offset<=7};
 };
 const metricValue=f=>count(S().stats?.[f.metric]);
 const festRecord=f=>validRecord(read(''),'festival')[String(f.month)];
 register('festival-enroll',()=>{
  const f=festival();
  if(actorId()||!f.open||festRecord(f))return bad('本期限时任务不能重复报名。');
  return transact(()=>{const r=edit(''),old=validRecord(r,'festival');
   r.festival={...old,[String(f.month)]:{baseline:metricValue(f),day:S().day,claimed:false}};return good('已报名，之后的实际经营成果将计入。');});
 });
 register('festival-claim',()=>{
  const f=festival(),r=festRecord(f);
  if(actorId()||!f.open||!obj(r)||r.claimed||metricValue(f)-count(r.baseline)<f.goal)return bad('未完成、已领取或活动已结束。');
  return transact(()=>{
   const s=S();if(!Number.isFinite(s.money)||s.money+f.reward>1e9)return bad('事务所余额无法收款。');
   s.money+=f.reward;s.stats.totalIncome=count(s.stats.totalIncome)+f.reward;r.claimed=true;r.claimDay=s.day;
   return good('已领取事务所奖励 ¥'+f.reward+'。');
  });
 });
 add('红娘节日周',()=>{
  if(actorId())return '<p>节日周是事务所限时委托，请切换红娘查看。</p>';
  const f=festival(),r=festRecord(f),n=r?Math.max(0,metricValue(f)-count(r.baseline)):0;
  return `<p>${esc(f.name)} · 本月第 ${f.offset} 天 · ${f.open?'开放中，至第7天':'已结束，下月开放新任务'}</p><p>报名后完成 ${f.unit} ${f.goal}，奖励 ¥${f.reward}。实际进度 ${Math.min(n,f.goal)}/${f.goal}</p>`+
   (r?btn(r.claimed?'已领取':'领取节日奖励','festival-claim',!f.open||r.claimed||n<f.goal,r.claimed?'奖励已领取':!f.open?'本期已结束':'还需完成 '+Math.max(0,f.goal-n)+' '+f.unit):btn('报名本期委托','festival-enroll',!f.open,'本月活动已结束'));
 });
 const hostRecord=id=>validRecord(read(),'hostRoutes')[id];
 const hostEligible=id=>current()&&Object.hasOwn(scenes(),id);
 const hostStep=(id,r)=>{
  const row=T().read(id);
  if(!r)return {step:0,ready:false};
  if(r.finished)return {step:4,ready:false};
  const step=count(r.step);
  if(step===1)return {step,ready:count(row.chatted)>count(r.chatBefore)&&count(row.chatted)>=r.started};
  if(step===2)return {step,ready:count(row.helped)>count(r.helpBefore)&&count(row.helped)>=r.lastDay};
  if(step===3)return {step,ready:count(row.visited)>r.lastDay&&count(row.chatted)>r.lastDay};
  return {step,ready:false};
 };
 register('host-start',id=>{
  if(!hostEligible(id)||hostRecord(id))return bad('该街区邀请已经开启或不可用。');
  return transact(()=>{const r=edit();r.hostRoutes={...validRecord(r,'hostRoutes'),[id]:{step:1,started:S().day,lastDay:S().day,chatBefore:count(T().read(id).chatted)}};return good('接下街坊邀请：先前往当地与东道主聊天。');});
 });
 register('host-next',id=>{
  const r=hostRecord(id);
  if(!hostEligible(id)||!r||!hostStep(id,r).ready)return bad('需要先完成约定的街坊行动。');
  return transact(()=>{
   if(r.step===3){if(!N().credit(180,actorId(),{source:'personal',ledger:'town'}))return bad('个人钱包无法收款。');r.finished=true;r.finishedDay=S().day;return good('三次约定已经完成，获得 ¥180 纪念奖励。');}
   r.step++;r.lastDay=S().day;if(r.step===2)r.helpBefore=count(T().read(id).helped);return good(r.step===2?'下次帮东道主完成一次街区小事。':'另一天再回访，与东道主聊聊变化。');
  });
 });
 add('东道主连续邀约',()=>{
  if(!current())return '<p>切换居民后可接受街坊邀请。</p>';
  const steps=['未接下','聊天认识','帮忙完成小事','另一天回访并聊天','已完成'];
  return '<p>每个街区独立记忆三次约定。已完成不重复奖励，不消费他人的私密资料。</p><div class="r4-town-list">'+Object.entries(scenes()).map(([id,sc])=>{
   const r=hostRecord(id),{step,ready}=hostStep(id,r),name=sc.keyNpc?.name||'红娘';
   return `<div class="r4-town-row"><span>${esc(sc.shortName)} · ${esc(name)}<br>${steps[step]||'待复核'}${r?.lastDay?' · 上次第'+count(r.lastDay)+'天':''}</span>${btn(!r?'接受':r.finished?'已完成':'提交进度',(!r?'host-start|':'host-next|')+id,!!r&&!ready,r?.finished?'已经完成':step===1?'先与东道主聊天':step===2?'先完成当地帮忙事项':'另一天返回并聊天')}</div>`;
  }).join('')+'</div>';
 });
 const tour=[{id:'park',goal:2,name:'广场日常穿搭',reward:100},{id:'creative_park',goal:4,name:'创意园设计秀',reward:240},{id:'film_studio',goal:6,name:'片场时装巡演',reward:480}];
 const ordinarySlots=new Set(['head','neck','upper','hands','waist','bottom','legs','feet']);
 const dressed=()=>{
  const a=current();if(!a)return 0;
  const ordinary=new Set(window.M3Clothing.catalog.filter(p=>p.kind==='daily'&&p.type==='equipment').map(p=>p.id));
  return Object.entries(window.M3Body.slots(a.id)).filter(([k,v])=>ordinarySlots.has(k)&&ordinary.has(v.id)&&!v.adultOnly).length;
 };
 const tourRecord=()=>validRecord(read(),'fashionTour');
 register('fashion-show',id=>{
  const a=current(),i=tour.findIndex(x=>x.id===id),row=tour[i],r=tourRecord();
  if(!a||!row||S().currentScene!==id||r[id]||dressed()<row.goal||i>0&&(!r[tour[i-1].id]||r[tour[i-1].id]>=S().day))return bad('需按巡演顺序、到达场地、满足普通穿搭件数，并在不同日期完成。');
  return transact(()=>{if(!N().credit(row.reward,a.id,{source:'personal',ledger:'town'}))return bad('个人钱包无法收款。');
   const record=edit();record.fashionTour={...validRecord(record,'fashionTour'),[id]:S().day};return good('完成普通时装巡演，收入 ¥'+row.reward+'。');});
 });
 add('日常服装与舞台巡演',()=>{
  if(!current())return '<p>居民可以参加普通时装巡演。</p>';
  const n=dressed(),r=tourRecord();
  return '<p>现有服装店的日常装备 '+n+' 件。按路线进行普通服装展示，不计入其他活动统计。</p><div class="r4-town-list">'+tour.map((t,i)=>`<div class="r4-town-row"><span>${t.name} · ${t.goal}件 · ¥${t.reward}<br>${r[t.id]?'已完成':'到场并满足前置条件'}</span>${btn(r[t.id]?'已完成':'登台展示','fashion-show|'+t.id,!!r[t.id]||S().currentScene!==t.id||n<t.goal||i>0&&(!r[tour[i-1].id]||r[tour[i-1].id]>=S().day),r[t.id]?'已经完成':S().currentScene!==t.id?'请先前往场地':n<t.goal?'还需 '+(t.goal-n)+' 件日常装备':'请先完成上一场并等待次日')}</div>`).join('')+'</div>';
 });
 const recentPairs=()=>{
  const rows=[];
  for(const [k,label] of [['dating','交往'],['marriages','婚姻']]){
   for(const r of (Array.isArray(S()[k])?S()[k]:[]).slice().reverse()){
    if(!r||r.archived||r.ended||['ended','archived','divorced'].includes(r.status))continue;
    if(r.male?.id&&r.female?.id&&r.male.id!==r.female.id)rows.push({label,r});
    if(rows.length>=6)break;
   }
  }
  return rows.slice(0,6);
 };
 register('role-select',encoded=>{
  if(actorId())return bad('请先返回事务所。');
  const candidates=recentPairs().flatMap(({r})=>[r.male,r.female]);
  const p=candidates.find(p=>encodeURIComponent(String(p.id))===encoded);
  const found=p&&N().lookup(p.id);if(!found||!N().playable(found))return bad('此居民当前不可切换。');
  N().select(window.GameUI,found.id);
  if(actorId()!==found.id)return bad('切换失败。');
  window.M3Desk.open('town');return good('已切换居民身份。');
 });
 register('role-office',()=>{
  if(!current())return bad('当前已经是事务所身份。');
  N().select(window.GameUI,null);if(actorId())return bad('切换失败。');
  window.M3Desk.open('town');return good('已返回事务所。');
 });
 add('红娘与居民身份联动',()=>{
  if(actorId())return '<p>在居民手账记录本人的普通生活进展，可随时返回事务所，不改变关系状态。</p>'+btn('返回红娘','role-office');
  const rows=recentPairs();
  return '<p>仅展示公开交往与婚姻台账近期条目。点击人物明确切换身份。</p>'+(!rows.length?'<p>尚无公开关系。</p>':rows.map(({r,label})=>`<div class="r4-town-row"><span>${esc(label)} · ${esc(r.male.name)} / ${esc(r.female.name)}</span><div class="r4-town-role">${[r.male,r.female].map(p=>btn('查看 '+p.name,'role-select|'+encodeURIComponent(String(p.id)),!N().playable(p),'该居民当前不可切换')).join('')}</div></div>`).join(''));
 });
 const achievementCounts=(r=read())=>({
  exploration:Object.keys(validRecord(r,'exploration')).length,
  hosts:Object.values(validRecord(r,'hostRoutes')).filter(v=>v?.finished===true).length,
  fashion:Object.keys(validRecord(r,'fashionTour')).length,
  portraits:Object.keys(validRecord(r,'portraits')).length
 });
 add('县城年鉴与个人成就',()=>{
  if(actorId()){
   if(!current())return '<p>当前居民不可用。</p>';
   const a=achievementCounts(),p=T().progress();
   return `<p>个人累计成就：街区里程碑 ${a.exploration}/6，东道主约定 ${a.hosts}/${p.total}，时装巡演 ${a.fashion}/3，肖像收藏 ${a.portraits}。</p><p>足迹 ${p.visited}/${p.total}，印章 ${p.stamps}/${p.total}。仅来自已经记录的成果。</p>`;
  }
  const reports=(Array.isArray(S().annualReports)?S().annualReports:[]).filter(r=>obj(r)&&Number.isSafeInteger(r.year)).slice(0,100);
  const base=obj(S().annualBase)?S().annualBase:{},st=S().stats||{};
  const metric=k=>count(st[k])-count(base[k]);
  return `<p>第 ${count(S().year)} 年迄今 · 成单 ${metric('totalDeals')} · 收入 ¥${metric('totalIncome')} · 支出 ¥${metric('totalExpense')}${base.partial||!Object.keys(base).length?' · 部分统计':''}</p>`+
  (reports.length?reports.map(r=>`<details><summary>第 ${r.year} 年${r.partial?'（部分）':''}</summary><p>实际成单 ${count(r.totalDeals)} · 收入 ¥${count(r.totalIncome)} · 支出 ¥${count(r.totalExpense)} · 出生 ${count(r.births)} · 离婚 ${count(r.divorces)}</p></details>`).join(''):'<p>还没有完成年度结算。</p>');
 });
 // All population figures use the public register, not the private relationship roster.
 const quarter=()=>Math.floor(Math.max(0,count(S().day)-1)/90)+1;
 const publicPeople=()=>{
  const map=new Map(),add=p=>{if(p?.id&&!map.has(p.id))map.set(p.id,p);};
  for(const p of Array.isArray(S().members)?S().members:[])add(p);
  for(const k of ['friends','dating','marriages'])for(const r of Array.isArray(S()[k])?S()[k]:[]){
   if(r?.archived||r?.ended||['ended','archived','divorced'].includes(r?.status))continue;
   add(r?.male);add(r?.female);
  }
  return [...map.values()];
 };
 const observation=()=>{const ledger=window.R4Health.ledgerAudit(S());return {
  quarter:quarter(),day:count(S().day),people:publicPeople().length,
  friends:ledger[0].active,dating:ledger[1].active,marriages:ledger[2].active,
  deals:count(S().stats?.totalDeals),income:count(S().stats?.totalIncome),expense:count(S().stats?.totalExpense)
 };};
 register('observe-quarter',()=>{
  if(actorId()||!E().isSandbox())return bad('仅沙盒红娘可以记录观察快照。');
  if(validRecord(read(''),'observations')[quarter()])return bad('本季度已记录。');
  return transact(()=>{const r=edit('');r.observations={...validRecord(r,'observations'),[quarter()]:observation()};return good('已记录当前沙盒季度，未改变模拟规则。');});
 });
 add('沙盒季度观察',()=>{
  if(!E().isSandbox())return '<p>仅在测试存档开放季度观察，不写入正式档。</p>';
  if(actorId())return '<p>切回红娘后记录全县公开数据。</p>';
  const now=observation(),rows=Object.values(validRecord(read(''),'observations')).filter(r=>obj(r)&&Number.isSafeInteger(r.quarter)).sort((a,b)=>b.quarter-a.quarter);
  const fields={people:'公开在册人物',friends:'朋友',dating:'交往',marriages:'婚姻',deals:'累计成单',income:'累计收入',expense:'累计支出'};
  return `<p>当前第 ${now.quarter} 季度（第 ${now.day} 天），只读观察，快进和自主开关不改变。</p>`+btn('记录本季度','observe-quarter',rows.some(r=>r.quarter===now.quarter),'本季度已记录')+
   '<div class="r4-town-list">'+Object.entries(fields).map(([k,label])=>`<div class="r4-town-row"><span>${label}</span><strong>${now[k]}${rows[0]?'（比最近快照 '+(now[k]-count(rows[0][k]))+'）':''}</strong></div>`).join('')+'</div>'+
   rows.slice(0,12).map(r=>`<details><summary>第 ${r.quarter} 季度 · 第 ${count(r.day)} 天</summary>${Object.entries(fields).map(([k,label])=>`<p>${label}：${count(r[k])}</p>`).join('')}</details>`).join('');
 });
 const portraitRecords=()=>validRecord(read(),'portraits');
 const portraitKey=id=>'t:'+id;
 const knownPublicIds=()=>{
  const id=actorId();if(!id)return null;
  const known=new Set([id]);
  for(const [bond,score] of Object.entries(S().n2?.rapport||{})){
   if(!count(score))continue;
   try{const pair=JSON.parse(bond);if(Array.isArray(pair)&&pair.length===2&&pair.includes(id))known.add(pair.find(x=>x!==id));}catch{}
  }
  for(const k of ['friends','dating','marriages'])for(const r of Array.isArray(S()[k])?S()[k]:[]){
   if(!r||r.archived||r.ended||['ended','archived','divorced'].includes(r.status))continue;
   if(r.male?.id===id)known.add(r.female?.id);
   if(r.female?.id===id)known.add(r.male?.id);
  }
  return known;
 };
 const visiblePortraits=()=>{
  const map=new Map(),known=knownPublicIds();
  for(const p of publicPeople()){
   const id=p?.look?.templateId;
   if(typeof id==='string'&&id.length>0&&id.length<180&&(!known||known.has(p.id))&&p.age>=18&&!map.has(id))map.set(id,p);
  }
  return map;
 };
 let galleryPage=0,gallerySearch='',galleryScope=null;
 function galleryReset(){
  const scope=[S(),actorId(),E().saveSlot];
  if(!galleryScope||scope.some((v,i)=>v!==galleryScope[i])){galleryScope=scope;galleryPage=0;gallerySearch='';}
 }
 register('portrait-collect',encoded=>{
  galleryReset();const found=[...visiblePortraits().keys()].find(id=>encodeURIComponent(id)===encoded);
  if(!found||portraitRecords()[portraitKey(found)])return bad('肖像不可收藏或已收藏。');
  return transact(()=>{const r=edit();r.portraits={...validRecord(r,'portraits'),[portraitKey(found)]:{templateId:found,day:S().day}};return good('已收藏一张肖像。');});
 });
 register('portrait-page',direction=>{galleryReset();galleryPage=Math.max(0,galleryPage+(direction==='next'?1:-1));return good('');});
 register('portrait-filter',value=>{galleryReset();gallerySearch=String(value||'').slice(0,80);galleryPage=0;return good('');});
 add('县城肖像图鉴',()=>{
  galleryReset();
  const current=visiblePortraits(),saved=portraitRecords(),items=new Map(current);
  for(const r of Object.values(saved))if(obj(r)&&typeof r.templateId==='string'&&!items.has(r.templateId))items.set(r.templateId,null);
  const filtered=[...items].filter(([id,p])=>!gallerySearch||String(p?.name||'已收藏').includes(gallerySearch));
  const pages=Math.max(1,Math.ceil(filtered.length/6));galleryPage=Math.min(galleryPage,pages-1);
  return `<p>已收藏 ${Object.keys(saved).length} 张 · 可见模板 ${current.size} 张。按实际肖像去重；居民仅看自己认识的公开人物。</p><label>搜索姓名 <input type="search" data-town-portrait-filter value="${esc(gallerySearch)}" placeholder="输入后回车或离开输入框"></label><div class="r4-town-list">`+
   filtered.slice(galleryPage*6,galleryPage*6+6).map(([id,p])=>{
    const collected=!!saved[portraitKey(id)];
    let avatar='';if(p)try{avatar=window.PortraitEngine.renderPortraitSVG(structuredClone(p),{mode:'avatar'});}catch{}
    return `<div class="r4-town-row"><span class="r4-town-portrait">${avatar}<span>${esc(p?.name||'已收藏 · 人物暂不在册')}</span></span>${btn(collected?'已收藏':'收藏','portrait-collect|'+encodeURIComponent(id),collected||!p,collected?'已收入图鉴':'人物暂不在册')}</div>`;
   }).join('')+`</div><div class="m3-pager">${btn('上一页','portrait-page|prev',galleryPage===0)}<span>${galleryPage+1}/${pages} 页 · ${filtered.length} 张</span>${btn('下一页','portrait-page|next',galleryPage+1>=pages)}</div>`;
 });
 const SHOWN=6;let allScenes=false;
 function render(root,status=''){
  const state=S(),id=actorId(),slot=E().saveSlot,day=state.day;
  const opened=new Set([...root.querySelectorAll('details[open]')].map(el=>el.dataset.townPanel));
  root.innerHTML='<h3>县城手账 · '+esc(id?current()?.name||'居民':'红娘')+'</h3><p>真实生活记录、里程碑、街区任务。各身份独立记录。</p><div role="status" class="r4-town-status">'+esc(status)+'</div>'+sections.map(({name,render:draw})=>panel(name,draw())).join('');
  root.querySelectorAll('details.r4-town-panel').forEach((el,i)=>{el.dataset.townPanel=sections[i].name;el.open=opened.has(sections[i].name)||(!opened.size&&i===0);});
  const query=root.querySelector?.('[data-town-scene-query]'),filter=root.querySelector?.('[data-town-scene-status]'),counter=root.querySelector?.('[data-town-scene-count]'),all=root.querySelector?.('[data-town-scene-all]');
  if(query&&filter&&counter){
   const paint=()=>{if(!root.isConnected)return;const text=query.value.trim().normalize('NFKC').toLowerCase(),status=filter.value,brief=!allScenes&&!text&&!status;let count=0;
    for(const el of root.querySelectorAll('[data-town-scene-row]')){
     const visited=el.dataset.visited==='true',stamped=el.dataset.stamped==='true';
     const show=(!status||status==='visited'&&visited||status==='unvisited'&&!visited||status==='stamped'&&stamped||status==='unstamped'&&!stamped)&&(!text||el.dataset.sceneName.normalize('NFKC').toLowerCase().includes(text));
     if(show)count++;el.hidden=!show||brief&&count>SHOWN;
    }
    if(all){all.hidden=!!text||!!status||count<=SHOWN;all.textContent=brief?'显示全部 '+count+' 个街区':'收起街区目录';}
    counter.textContent=count?count+' 个匹配街区':'没有匹配的街区';
   };query.oninput=filter.onchange=paint;if(all)all.onclick=()=>{allScenes=!allScenes;paint();};paint();
  }
  root.onchange=event=>{
   const input=event.target.closest('[data-town-portrait-filter]');
   if(input&&root.isConnected&&state===S()&&slot===E().saveSlot&&day===S().day&&id===actorId()){
    run('portrait-filter|'+input.value.replaceAll('|',''));render(root);
   }
  };
  root.onclick=event=>{
   const b=event.target.closest('[data-town-action]');if(!b||!root.contains(b)||b.disabled)return;
   if(!root.isConnected)return;
   if(state!==S()||slot!==E().saveSlot||day!==S().day||id!==actorId()){render(root,'页面状态已经更新，请重新选择。');return;}
   const out=run(b.dataset.townAction);if(root.isConnected)render(root,out?.msg||'');
  };
 }
 window.R4TownProgress={render,run,read};
})();
