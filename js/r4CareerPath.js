'use strict';
// Ordinary career progression: wages and XP use the game's single daily work settlement.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,W=()=>window.N2Work;
 const paths={
  community:{job:'社区网格员',title:'社区服务',desc:'公共服务与居民沟通',skill:'socialSkill',required:30,age:18,track:'operations',
   interview:['收到居民对公共设施的反馈，应该怎么做？',['登记问题并确认责任单位','只记住口头承诺','忽略不同意见'],0],
   tasks:[['公共设施巡查',['记录位置、问题和后续负责人','跳过记录','只拍照不核实'],0],['居民意见整理',['删除所有不同意见','按需求分类并安排反馈','将意见随意转发'],1],['服务公告',['先发布未核实的时间','省略联系方式','核对日期地点与联系方式'],2]]},
  food:{job:'烘焙甜点师',title:'餐饮烘焙',desc:'订单、原料与出品',skill:'lifeSkill',required:25,age:18,track:'service',
   interview:['面对新的烘焙订单，第一步是什么？',['不看订单直接制作','核对数量、原料与交付时间','忽略原料保质期'],1],
   tasks:[['备料检查',['按单核对原料与日期','所有原料混放','省略称量'],0],['制作排程',['随机决定交付顺序','按预定交付时间安排生产','先制作没有订单的产品'],1],['清点库存',['不做登记','重复记账','核对实际库存和消耗'],2]]},
  repair:{job:'维修电工',title:'技术维修',desc:'检查、记录与设备维护',skill:'lifeSkill',required:35,age:20,track:'trade',
   interview:['收到设备异常报告，首先应该怎样处理？',['擅自带电检查','不理会异常报告','确认现场安全并交由合格人员检查'],2],
   tasks:[['维修工单',['确认设备、现场安全与工作范围','不记录故障现象','不核对设备'],0],['备件交接',['随意使用未知备件','核对型号清单并记录交接','先丢弃记录'],1],['完工交接',['省略检验','直接关闭工单','按规定核验并记录检修结果'],2]]},
  photo:{job:'独立摄影师',title:'文创摄影',desc:'需求沟通、构图与交付',skill:'socialSkill',required:30,age:18,track:'arts',
   interview:['客户提出拍摄要求，应如何准备？',['确认主题、用途、许可与交付日期','未经许可拍摄','忽略交付约定'],0],
   tasks:[['客户简报',['确认需求和许可','忽略用途','直接开始拍摄'],0],['素材整理',['随意删除素材','选择符合授权的素材并备份','公开私人素材'],1],['作品交付',['上传未经确认的素材','省略交付说明','按约定格式和范围交付'],2]]}
 };
 const stages=['试用期','正式员工','骨干','资深'];
 const xpMin=[0,0,96,180],shiftMin=[0,3,8,15];
 const fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 const day=()=>E()?.state?.day;
 const allowed=id=>Object.hasOwn(paths,id);
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const num=v=>int(v,0,1000000)?v:0;
 function current(){
   const a=N()?.actor();if(!a||a.id!==N().selectedId()||!N().playable(a)||!int(day(),1,Number.MAX_SAFE_INTEGER))return null;
   return {a,p:N().profile(a.id),e:E(),s:E().state};
 }
 function read(p){
   const raw=p?.r4Career86,active=raw?.active,pending=raw?.pending;
   return {active:allowed(active?.path)&&int(active.level,0,3)&&int(active.started,1,Number.MAX_SAFE_INTEGER)?{path:active.path,level:active.level,started:active.started,shifts:num(active.shifts)}:null,
    pending:allowed(pending?.path)&&int(pending.day,1,Number.MAX_SAFE_INTEGER)?{path:pending.path,day:pending.day,passed:pending.passed===true}:null,
    lastInterview:num(raw?.lastInterview),history:(Array.isArray(raw?.history)?raw.history:[]).filter(x=>x&&int(x.day,1,Number.MAX_SAFE_INTEGER)&&allowed(x.path)&&['hire','promote','shift'].includes(x.kind)&&int(x.level,0,3)).slice(0,60)};
 }
 function eligible(c,path){
   if(!path)return false;
   return c.a.age>=path.age&&num(c.p[path.skill])>=path.required&&N().careers().includes(path.job);
 }
 function matches(c,r){return r.active&&c.a.job===paths[r.active.path].job;}
 function wageBonus(actor,p){const r=read(p).active;return r&&actor?.job===paths[r.path].job?[0,10,20,35][r.level]:0;}
 function taskFor(id,onDay){return paths[id].tasks[(onDay-1)%paths[id].tasks.length];}
 function transact(c,fn){
   return window.M3VenueInvites.saveAction(c.e,()=>{if(c.e.state!==c.s||N().selectedId()!==c.a.id)return fail('当前角色已切换。');return fn();},'存档失败，本次职业操作未生效。');
 }
 function apply(id){
   const c=current();if(!c||!allowed(id))return fail('当前招聘不可用。');
   const r=read(c.p),path=paths[id];if(!eligible(c,path))return fail('尚不符合招聘要求。');
   if(matches(c,r)&&r.active.path===id)return fail('已在该岗位工作。');
   if(r.pending?.path===id)return fail('已经投递此岗位。');
   return transact(c,()=>{c.p.r4Career86={...r,pending:{path:id,day:day(),passed:false}};return ok('已投递，参加面试后可接受录用。');});
 }
 function interview(choice){
   const c=current();if(!c)return fail('当前角色不可用。');
   const r=read(c.p),path=paths[r.pending?.path];
   if(!path||r.pending.passed||!eligible(c,path))return fail('暂无有效待面试岗位。');
   if(r.lastInterview===day())return fail('今天已进行面试，明天再试。');
   if(!int(choice,0,2))return fail('请选择一个面试回答。');
   const passed=choice===path.interview[2],out=transact(c,()=>{
     c.p.r4Career86={...r,pending:{...r.pending,passed},lastInterview:day()};return ok(passed?'面试通过，可以接受录用。':'面试未通过，明天可以重试。');});
   return out;
 }
 function accept(){
   const c=current();if(!c)return fail('当前角色不可用。');
   const r=read(c.p),path=paths[r.pending?.path];
   if(!path||!r.pending.passed||!eligible(c,path))return fail('尚未满足录用条件。');
   const activate=()=>{const active={path:r.pending.path,level:0,started:day(),shifts:0};c.p.r4Career86={...r,pending:null,active,history:[{day:day(),path:active.path,level:0,kind:'hire'},...r.history].slice(0,60)};};
   if(c.a.job===path.job)return transact(c,()=>{activate();return ok('已进入试用期。');});
   return N().setCareer(path.job,activate);
 }
 function shift(choice){
   const c=current();if(!c)return fail('当前角色不可用。');
   const r=read(c.p);if(!matches(c,r))return fail('当前岗位未加入职业生涯或已转职。');
   if(W().snapshot()?.done)return fail('今天已领取工资，明天再完成岗位任务。');
   if(!int(choice,0,2)||choice!==taskFor(r.active.path,day())[2])return fail('请选择符合任务要求的做法，可重新选择。');
   return W().work(p=>{p.r4Career86={...r,active:{...r.active,shifts:Math.min(1000000,r.active.shifts+1)},
    history:[{day:day(),path:r.active.path,level:r.active.level,kind:'shift'},...r.history].slice(0,60)};});
 }
 function promote(){
   const c=current();if(!c)return fail('当前角色不可用。');const r=read(c.p);
   if(!matches(c,r)||r.active.level>=3)return fail('当前不可晋升。');
   const n=r.active.level+1,path=paths[r.active.path],xp=num(c.p.work?.skills?.[path.track]);
   if(r.active.shifts<shiftMin[n]||xp<xpMin[n])return fail('岗位任务次数或职业经验不足。');
   return transact(c,()=>{c.p.r4Career86={...r,active:{...r.active,level:n},history:[{day:day(),path:r.active.path,level:n,kind:'promote'},...r.history].slice(0,60)};return ok('已晋升为'+stages[n]+'。');});
 }
 function render(body,ui){
   const c=current();if(!c){body.innerHTML='<p>请先选择可用的成年居民。</p>';return;}
   const r=read(c.p),active=matches(c,r)?r.active:null,pending=r.pending,p=paths[pending?.path],v=W().snapshot(),esc=x=>ui.escapeAttr(String(x??''));
   const choice=(key,i,text,disabled=false)=>`<button class="btn-subtle" data-r486-act="${key}" data-r486-choice="${i}" ${disabled?'disabled':''}>${esc(text)}</button>`;
   const task=active?taskFor(active.path,day()):null,next=active?active.level+1:0,xp=active?num(c.p.work?.skills?.[paths[active.path].track]):0;
   body.innerHTML=`<section class="r486-career"><h3>职业生涯 · ${esc(c.a.name)}</h3><p class="item-desc">四类普通岗位。工资、行业经验和原来的「工作与工资」共用每日一次结算，职业生涯任务不额外发工资。试用、转正和晋升需要实际完成岗位任务；岗位晋升提供每日固定补贴，随正常工资同一笔发放；不改变月薪。</p>
   <div class="r486-row r491-identity"><strong>当前职业：${active?esc(paths[active.path].job):'未加入本系统岗位'}</strong><small>${active?stages[active.level]+' · 已完成 '+active.shifts+' 项岗位任务 · 行业经验 '+xp+' · 岗位日薪补贴 ¥'+wageBonus(c.a,c.p):'旧存档原职业与工资不变，主动申请才开启职业生涯。'}</small></div>
   ${active?`<h4>今日岗位任务 · ${esc(task[0])}</h4><p class="item-desc">${v?.done?'今天工资已结算，下一游戏日再完成任务。':'选择合适做法，通过后结算当日正常工资及行业经验。'}</p><div class="r486-choices">${task[1].map((x,i)=>choice('shift',i,x,v?.done)).join('')}</div>${next<4?`<div class="r486-row"><strong>下一阶段：${stages[next]}</strong><div class="r491-progress-pair"><div><small>岗位任务 ${Math.min(active.shifts,shiftMin[next])}/${shiftMin[next]}</small><progress value="${Math.min(active.shifts,shiftMin[next])}" max="${shiftMin[next]}"></progress></div><div><small>${xpMin[next]?'行业经验 '+Math.min(xp,xpMin[next])+'/'+xpMin[next]:'行业经验 · 无额外门槛'}</small><progress value="${xpMin[next]?Math.min(xp,xpMin[next]):1}" max="${xpMin[next]||1}"></progress></div></div><button class="btn-primary" data-r486-act="promote" ${active.shifts<shiftMin[next]||xp<xpMin[next]?'disabled':''}>申请${next===1?'转正':'晋升'}</button></div>`:'<p>已达到资深岗位级别。</p>'}`:''}
   <h4>招聘市场</h4><p class="item-desc">申请新岗位不影响已在职的工作；接受录用时按原劳务市场规则收取换职费（同职业加入不收费），此前的工资、经验和履历保留。</p><label>搜索岗位<input type="search" data-r486-search placeholder="岗位、职业分类" autocomplete="off"></label>
   <div class="r486-jobs">${Object.entries(paths).map(([id,path])=>`<article class="r486-row" data-r486-job="${id}"><strong>${esc(path.title)} · ${esc(path.job)}</strong><small>${esc(path.desc)} · ${path.age}+岁 · ${path.skill==='socialSkill'?'社交能力':'生活能力'}≥${path.required}</small><button class="btn-subtle" data-r486-act="apply" data-r486-path="${id}" ${!eligible(c,path)||active?.path===id||pending?.path===id?'disabled':''}>${pending?.path===id?'已申请':active?.path===id?'当前岗位':eligible(c,path)?'投递申请':'未满足要求'}</button></article>`).join('')}</div>
   ${p?`<h4>面试与录用 · ${esc(p.job)}</h4>${pending.passed?`<p>已通过面试，可以接受录用并进入试用期。</p><button class="btn-primary" data-r486-act="accept">接受录用</button>`:`<p>${esc(p.interview[0])}</p><div class="r486-choices">${p.interview[1].map((x,i)=>choice('interview',i,x,r.lastInterview===day())).join('')}</div>`}`:''}
   <details class="r491-rules"><summary>近期职业记录（${r.history.length}）</summary>${r.history.slice(0,12).map(h=>`<div class="r486-row"><small>第 ${h.day} 天 · ${esc(paths[h.path].job)} · ${h.kind==='hire'?'开始试用':h.kind==='promote'?stages[h.level]:'完成岗位任务'}</small></div>`).join('')||'<p class="item-desc">暂无新职业记录。</p>'}</details></section>`;
   const renderedDay=day(),valid=()=>body.isConnected&&E().state===c.s&&N().selectedId()===c.a.id&&day()===renderedDay;
   body.querySelector('[data-r486-search]').oninput=ev=>{if(!valid())return;const q=ev.target.value.trim().toLowerCase();for(const node of body.querySelectorAll('[data-r486-job]'))node.hidden=!!q&&!node.textContent.toLowerCase().includes(q);};
   body.querySelectorAll('[data-r486-act]').forEach(btn=>btn.onclick=()=>{if(!valid())return;btn.disabled=true;const key=btn.dataset.r486Act,i=Number(btn.dataset.r486Choice),result=key==='apply'?apply(btn.dataset.r486Path):key==='interview'?interview(i):key==='accept'?accept():key==='shift'?shift(i):promote();ui.toast(result.msg,result.ok?'jade':'warn');if(valid())render(body,ui);});
 }
 window.R4CareerPath=Object.freeze({read,apply,interview,accept,shift,promote,wageBonus,render});
})();
