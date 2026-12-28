 'use strict';
// Career progression & full occupation classification: wages and XP use the game's single daily work settlement.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,W=()=>window.N2Work;
 const categories=[
   {id:'public',name:'公职人员',desc:'政务机关、社区治理、警务与公共服务'},
   {id:'care',name:'医疗教育',desc:'医院诊所、康养护理与学校教培'},
   {id:'business',name:'商贸办公',desc:'法务财务、金融贸易、电商与行政管理'},
   {id:'service',name:'餐饮服务',desc:'餐饮烘焙、门店经营与生活服务'},
   {id:'trade',name:'技术运输',desc:'工程维修、制造研发与物流出行'},
   {id:'arts',name:'文创演艺',desc:'摄影设计、影视演艺与非遗手作'},
   {id:'adult_night',name:'夜场成人',desc:'仅成年且开启成人剧情可见的特殊夜场与伴游职业',adultOnly:true},
   {id:'other',name:'其他职业',desc:'自由职业、在读待业、退休生活与江湖行业'}
 ];
 function classifyJob(job){
   const s=String(job||'').trim();
   if(!s)return 'other';
   if(/^(失足妇女|脱衣舞女|裸模)$/.test(s))return 'adult_night';
   if(/公务员|街道办|网格员|社工|市政|刑警|民警|交警|法医|辅警|警校|救援队|图书馆|邮递员|园林绿化/.test(s))return 'public';
   if(/医生|医师|护士|药师|药剂师|理疗|康复|教师|老师|班主任|外教|教练|厂医|助教/.test(s))return 'care';
   if(/保险|律师|银行|会计|财务|行政文员|人事|电商|包租公|评估师|投资人|贸易|建材批发/.test(s))return 'business';
   if(/摄影|导演|制片|明星|经纪人|造型|歌手|DJ|主播|自媒体|剪辑|插画|设计|非遗|裁缝|陶艺|古籍|装帧|书画|合唱/.test(s))return 'arts';
   if(/电工|工程|技师|技术员|班组长|模具|数控|汽修|装修|木工|水暖|钳工|测量|质检|司机|车长|快递|骑手|物流|农民工|种植|软件|运维|农机/.test(s))return 'trade';
   if(/烘焙|厨|早餐|早点|摊主|茶馆|茶行|茶叶|咖啡|奶茶|酒馆|花店|花艺|美甲|理发|美容|瑜伽|台球|导游|民宿|KTV|调酒|店长|店主|销售|老板|掌柜|物业|团长|熟食|生鲜|粮油|美妆|服装|古玩|私房菜|冰粉|糖水|跑腿|夜宵|药店/.test(s))return 'service';
   return 'other';
 }
 const catName=id=>categories.find(c=>c.id===id)?.name||'其他职业';
 const paths={
  community:{job:'社区网格员',cat:'public',title:'社区服务',desc:'公共服务与居民沟通',skill:'socialSkill',required:30,age:18,track:'operations',
   interview:['收到居民对公共设施的反馈，应该怎么做？',['登记问题并确认责任单位','只记住口头承诺','忽略不同意见'],0],
   tasks:[['公共设施巡查',['记录位置、问题和后续负责人','跳过记录','只拍照不核实'],0],['居民意见整理',['删除所有不同意见','按需求分类并安排反馈','将意见随意转发'],1],['服务公告',['先发布未核实的时间','省略联系方式','核对日期地点与联系方式'],2]]},
  public_service:{job:'公务员科员',cat:'public',title:'公职人员',desc:'政务受理、基层调研与跨部门协调',skill:'socialSkill',required:35,age:20,track:'operations',
   interview:['办事群众材料不齐且情绪焦急，应如何处理？',['安抚情绪并一次性告知补齐清单','直接让对方回去自己查','敷衍收下不做核验'],0],
   tasks:[['窗口政务受理',['核对要件并清晰说明办理时限','遗漏关键材料直接受理','不给回执单'],0],['基层调研纪要',['凭空编造数据','实地走访核实并整理建议','只抄去年旧稿'],1],['跨部门协调会',['会前不准备议题','推诿核心责任','明确牵头单位与完成节点'],2]]},
  food:{job:'烘焙甜点师',cat:'service',title:'餐饮烘焙',desc:'订单、原料与出品',skill:'lifeSkill',required:25,age:18,track:'service',
   interview:['面对新的烘焙订单，第一步是什么？',['不看订单直接制作','核对数量、原料与交付时间','忽略原料保质期'],1],
   tasks:[['备料检查',['按单核对原料与日期','所有原料混放','省略称量'],0],['制作排程',['随机决定交付顺序','按预定交付时间安排生产','先制作没有订单的产品'],1],['清点库存',['不做登记','重复记账','核对实际库存和消耗'],2]]},
  repair:{job:'维修电工',cat:'trade',title:'技术维修',desc:'检查、记录与设备维护',skill:'lifeSkill',required:35,age:20,track:'trade',
   interview:['收到设备异常报告，首先应该怎样处理？',['擅自带电检查','不理会异常报告','确认现场安全并交由合格人员检查'],2],
   tasks:[['维修工单',['确认设备、现场安全与工作范围','不记录故障现象','不核对设备'],0],['备件交接',['随意使用未知备件','核对型号清单并记录交接','先丢弃记录'],1],['完工交接',['省略检验','直接关闭工单','按规定核验并记录检修结果'],2]]},
  photo:{job:'独立摄影师',cat:'arts',title:'文创摄影',desc:'需求沟通、构图与交付',skill:'socialSkill',required:30,age:18,track:'arts',
   interview:['客户提出拍摄要求，应如何准备？',['确认主题、用途、许可与交付日期','未经许可拍摄','忽略交付约定'],0],
   tasks:[['客户简报',['确认需求和许可','忽略用途','直接开始拍摄'],0],['素材整理',['随意删除素材','选择符合授权的素材并备份','公开私人素材'],1],['作品交付',['上传未经确认的素材','省略交付说明','按约定格式和范围交付'],2]]},
  escort:{job:'失足妇女',cat:'adult_night',adultOnly:true,title:'夜场伴游',desc:'成年自愿私密服务、熟客维护与健康自律',skill:'socialSkill',required:25,age:18,track:'general',
   interview:['接到新熟客预约时，最先确认的是什么？',['确认双方成年自愿、边界范围与安全防护','什么都不问直接赴约','忽略对方意愿强行加项'],0],
   tasks:[['预约边界核验',['提前约定接受范围、时长与费用','临时坐地起价','不核对对方状态'],0],['健康与整洁自检',['忽略身体损耗继续接单','检查健康整洁度并按需调养','隐瞒不适强撑'],1],['私密台账整理',['随意向旁人泄露熟客信息','不记账目随手乱花','保密登记熟客偏好并核对个人收入'],2]]},
  stripper:{job:'脱衣舞女',cat:'adult_night',adultOnly:true,title:'夜场演艺',desc:'成年舞台编排、观众互动与体能保养',skill:'socialSkill',required:25,age:18,track:'arts',
   interview:['登台表演前，如何兼顾舞台效果与自身安全？',['检查服装灯光并明确舞台互动边界','不做热身直接上台','放任台下越界拉扯'],0],
   tasks:[['舞步与灯光彩排',['核对音乐节拍、走位与灯光点位','临场随意发挥不看站位','跳过热身拉伤筋骨'],0],['观众互动控场',['对越界行为置之不理','把握互动分寸，只与自愿观众安全互动','和台下观众争吵'],1],['演出服与状态保养',['带伤硬撑连续登台','演出后不清洁不休息','整理工坊演出服并及时清洁恢复'],2]]},
  other_career:{job:'自由职业',cat:'other',anyExisting:true,title:'其他职业',desc:'适配全县现有任意普通职业（保留原职业直接入职，或转自由职业）',skill:'lifeSkill',required:20,age:18,track:'general',
   interview:['承接自由委托或本职工作时，最重要的是什么？',['提前确认交付标准、时间与报酬','口头含糊不留记录','临近截止才告知无法完成'],0],
   tasks:[['日常计划排期',['梳理今日核心事务并按优先级推进','毫无计划想到哪算哪','同时接超负荷任务'],0],['客情与协作沟通',['拖延回复消息','及时同步进展并核对细节','隐瞒已经出现的问题'],1],['账目与复盘记录',['从不核对收支','把问题全推给别人','记录当日收支并总结改进点'],2]]}
 };
 const stages=['试用期','正式员工','骨干','资深'];
 const xpMin=[0,0,96,180],shiftMin=[0,3,8,15];
 const fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 const day=()=>E()?.state?.day;
 const adultsOn=()=>window.HouseholdRelations?.adults?.(E())===true;
 const allowed=id=>Object.hasOwn(paths,id);
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const num=v=>int(v,0,1000000)?v:0;
 const prefGet=(k,fb)=>{try{const v=localStorage.getItem(k);return v===null?fb:v;}catch{return fb;}};
 const prefSet=(k,v)=>{try{localStorage.setItem(k,String(v));}catch{}};
 let selectedJob=prefGet('a5.career.job','');
 let catalogOpen=prefGet('a5.career.catalogOpen','0')==='1';
 const subjectAffinity={
   community:['社会学','法学','教育学'],
   public_service:['社会学','法学','经济学','教育学'],
   food:['农学','经济学'],
   repair:['工程学','物理学','数学','计算机科学'],
   photo:['艺术学','文学'],
   escort:['性教育','艺术学'],
   stripper:['性教育','艺术学'],
   other_career:['社会学','计算机科学','数学','物理学','生物学','医学','工程学','经济学','法学','文学','教育学','艺术学','农学']
 };
 function subjectBonus(actor,p,pathId){
   const list=subjectAffinity[pathId];
   if(!list||!actor)return {matched:'',discount:0,wage:0};
   const certs=window.N2Growth?.certificates?.(p)||[];
   const earned=certs.filter(x=>x.date&&x.date!=='原学历').map(x=>x.subject);
   const own=earned.find(s=>list.includes(s))||(list.includes(actor.studySubject)&&actor.studySubject)||'';
   if(!own)return {matched:'',discount:0,wage:0};
   const hasEarned=earned.includes(own);
   return {matched:own,discount:5,wage:hasEarned?5:0};
 }
 function current(){
   const a=N()?.actor();if(!a||a.id!==N().selectedId()||!N().playable(a)||!int(day(),1,Number.MAX_SAFE_INTEGER))return null;
   return {a,p:N().profile(a.id),e:E(),s:E().state};
 }
 function read(p){
   const raw=p?.r4Career86,active=raw?.active,pending=raw?.pending;
   return {active:allowed(active?.path)&&int(active.level,0,3)&&int(active.started,1,Number.MAX_SAFE_INTEGER)?{path:active.path,level:active.level,started:active.started,shifts:num(active.shifts),job:typeof active.job==='string'&&active.job?active.job:paths[active.path].job}:null,
    pending:allowed(pending?.path)&&int(pending.day,1,Number.MAX_SAFE_INTEGER)?{path:pending.path,day:pending.day,passed:pending.passed===true}:null,
    lastInterview:num(raw?.lastInterview),history:(Array.isArray(raw?.history)?raw.history:[]).filter(x=>x&&int(x.day,1,Number.MAX_SAFE_INTEGER)&&allowed(x.path)&&['hire','promote','shift'].includes(x.kind)&&int(x.level,0,3)).slice(0,60)};
 }
 function eligible(c,path,pathId=''){
   if(!path)return false;
   if(path.adultOnly&&(!adultsOn()||!(window.PrivateHistory?.grown?window.PrivateHistory.grown(c.a):c.a.age>=18)))return false;
   const pid=pathId||Object.keys(paths).find(k=>paths[k]===path)||'';
   const needSkill=Math.max(0,path.required-subjectBonus(c.a,c.p,pid).discount);
   if(path.anyExisting)return c.a.age>=path.age&&num(c.p[path.skill])>=needSkill;
   return c.a.age>=path.age&&num(c.p[path.skill])>=needSkill&&N().careers().includes(path.job);
 }
 function matches(c,r){
   if(!r.active)return false;
   const path=paths[r.active.path];
   if(path.anyExisting)return Boolean(c.a.job)&&c.a.job===r.active.job;
   return c.a.job===path.job;
 }
 function trackFor(pathId,actor){
   const path=paths[pathId];
   if(!path)return 'general';
   if(path.anyExisting)return W().snapshot?.()?.key||path.track;
   return path.track;
 }
 function wageBonus(actor,p){
   const r=read(p).active;
   if(!r)return 0;
   const path=paths[r.path];
   const okJob=path.anyExisting?(Boolean(actor?.job)&&actor.job===r.job):(actor?.job===path.job);
   if(!okJob)return 0;
   return [0,10,20,35][r.level]+subjectBonus(actor,p,r.path).wage;
 }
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
   const targetJob=path.anyExisting?(c.a.job&&c.a.job!=='无业游民'?c.a.job:path.job):path.job;
   const activate=()=>{const active={path:r.pending.path,job:targetJob,level:0,started:day(),shifts:0};c.p.r4Career86={...r,pending:null,active,history:[{day:day(),path:active.path,level:0,kind:'hire'},...r.history].slice(0,60)};};
   if(c.a.job===targetJob)return transact(c,()=>{activate();return ok(`已以「${targetJob}」身份进入试用期。`);});
   return N().setCareer(targetJob,activate);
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
   const n=r.active.level+1,track=trackFor(r.active.path,c.a),xp=num(c.p.work?.skills?.[track]);
   if(r.active.shifts<shiftMin[n]||xp<xpMin[n])return fail('岗位任务次数或职业经验不足。');
   return transact(c,()=>{c.p.r4Career86={...r,active:{...r.active,level:n},history:[{day:day(),path:r.active.path,level:n,kind:'promote'},...r.history].slice(0,60)};return ok('已晋升为'+stages[n]+'。');});
 }
 function catalogByCategory(showAdult){
   const cfg=window.GAME_CONFIG||{};
   const pool=new Set([
     ...Object.values(cfg.JOBS_BY_SCENE||{}).flat(),
     ...Object.values(cfg.SCENES||{}).map(s=>s.localStreetCareer?.job).filter(Boolean),
     ...(cfg.JOBS_YOUTH||[]),...(cfg.JOBS_SENIOR||[]),...(cfg.POLICE_JOBS||[]),
     ...(cfg.UNDERWORLD_JOBS||[]),...(cfg.CELEBRITY_COMPAT_JOBS||[]),
     '自由职业','无业游民','裸模',
     ...(cfg.RARE_OCCUPATIONS||[]).map(r=>r.name),
     ...(cfg.HANDCRAFTED_CHARACTERS||[]).map(x=>x.job).filter(Boolean)
   ]);
   const grouped=Object.fromEntries(categories.filter(c=>showAdult||!c.adultOnly).map(c=>[c.id,[]]));
   for(const job of pool){
     const cid=classifyJob(job);
     if(cid==='adult_night'&&!showAdult)continue;
     grouped[cid].push(job);
   }
   for(const list of Object.values(grouped))list.sort((a,b)=>a.localeCompare(b,'zh'));
   return grouped;
 }
 function roleShortcuts(c,active){
   if(!active)return '';
   const pid=active.path,btns=[];
   if(pid==='escort'&&adultsOn()){
     btns.push(['hotel','红星旅馆 · 预约接客'],['clinic','华佗诊所 · 状态保养'],['bathhouse','东北澡堂子 · 清洁']);
   }else if(pid==='stripper'&&adultsOn()){
     btns.push(['clothing','服装工坊 · 演出装'],['bathhouse','东北澡堂子 · 清洁'],['clinic','华佗诊所 · 体能调养']);
   }else if(pid==='public_service'||pid==='community'){
     btns.push(['school','临江进修学校 · 提升学历'],['careers','劳务市场 · 查全县岗位']);
   }else{
     btns.push(['careers','劳务市场 · 查看全部岗位'],['school','临江进修学校']);
   }
   return `<div class="r486-row"><strong>岗位关联玩法入口</strong><div class="county-choices">${btns.map(([shop,label])=>`<button type="button" class="btn-subtle" data-r486-shop="${shop}">${label}</button>`).join('')}</div></div>`;
 }
 function render(body,ui){
   const c=current();if(!c){body.innerHTML='<p>请先选择可用的成年居民。</p>';return;}
   const showAdult=adultsOn()&&c.a.age>=18;
   const r=read(c.p),active=matches(c,r)?r.active:null,pending=r.pending,p=paths[pending?.path],v=W().snapshot(),esc=x=>ui.escapeAttr(String(x??''));
   const choice=(key,i,text,disabled=false)=>`<button class="btn-subtle" data-r486-act="${key}" data-r486-choice="${i}" ${disabled?'disabled':''}>${esc(text)}</button>`;
   const task=active?taskFor(active.path,day()):null,next=active?active.level+1:0,xp=active?num(c.p.work?.skills?.[trackFor(active.path,c.a)]):0;
   const curCatId=classifyJob(c.a.job);
   const visiblePaths=Object.entries(paths).filter(([,path])=>!path.adultOnly||showAdult);
   const visibleCats=categories.filter(cat=>!cat.adultOnly||showAdult);
   const pathCats=[...new Set(visiblePaths.map(([,path])=>path.cat))];
   const shownJob=[selectedJob,pending?.path].find(id=>visiblePaths.some(([k])=>k===id))||(visiblePaths.find(([id,path])=>active?.path!==id&&eligible(c,path,id))||visiblePaths[0])[0];
   const look=window.A5Look,state=id=>active?.path===id?'当前岗位':pending?.path===id?'已申请':eligible(c,paths[id],id)?'可以申请':'未满足要求';
   const groupedCatalog=catalogByCategory(showAdult);
   const activeJobName=active?(active.job||paths[active.path].job):'';
   const activeSubj=active?subjectBonus(c.a,c.p,active.path):{matched:'',discount:0,wage:0};
   const promoGap=active&&next<4?(()=>{
     const needS=Math.max(0,shiftMin[next]-active.shifts),needX=Math.max(0,xpMin[next]-xp);
     if(!needS&&!needX)return '已达晋升条件，可立即申请！';
     return '距离'+stages[next]+'还差：'+[needS?needS+' 次岗位任务':'',needX?needX+' 点行业经验':''].filter(Boolean).join('、');
   })():'';
   const bonusSteps=[0,10,20,35];
   const ladder=active?`<ol class="r486-ladder" aria-label="职级阶梯">${stages.map((st,i)=>`<li class="${i<active.level?'is-done':i===active.level?'is-now':''}"><strong>${st}</strong><small>${bonusSteps[i]?'+¥'+bonusSteps[i]+'/日':'起步'}</small></li>`).join('')}</ol>`:'';
   const quickPills=`<div class="r486-quick-pills" aria-label="快捷切换岗位">${visiblePaths.map(([id,path])=>`<button type="button" class="r486-qpill${id===shownJob?' is-on':''}${active?.path===id?' is-cur':''}" data-r486-quick="${id}">${esc(path.title)}${active?.path===id?' · 在职':''}</button>`).join('')}</div>`;
   body.innerHTML=`<section class="r486-career"><h3>职业生涯 · ${esc(c.a.name)}</h3><p class="item-desc">覆盖公职、服务、技术、文创、其他职业${showAdult?'及夜场成人职业':''}。工资、行业经验和「工作与工资」共用每日一次结算；晋升提供每日固定补贴（最高 +¥35），对口学科可减免入职技能门槛并享额外日薪补贴。</p>
   <div class="r486-row r491-identity"><strong>当前职业：${active?esc(activeJobName):esc(c.a.job||'未登记')+'（未加入本系统岗位）'}</strong><small>所属大类：${esc(catName(curCatId))}${active?' · '+stages[active.level]+' · 已完成 '+active.shifts+' 项岗位任务 · 行业经验 '+xp+' · 岗位日薪补贴 ¥'+wageBonus(c.a,c.p)+(activeSubj.matched?'（'+esc(activeSubj.matched)+'对口'+(activeSubj.wage?' +¥'+activeSubj.wage:'')+'）':''):' · 可投递下方岗位，或通过「其他职业」保留当前职业直接加入职业生涯。'}</small>${ladder}${promoGap?`<small style="color:var(--accent-jade,#2d785a);font-weight:600">${esc(promoGap)}</small>`:''}</div>
   ${active?`<h4>今日岗位任务 · ${esc(task[0])}</h4><p class="item-desc">${v?.done?'今天工资已结算，下一游戏日再完成任务。':'选择合适做法，通过后结算当日正常工资及行业经验。'}</p><div class="r486-choices">${task[1].map((x,i)=>choice('shift',i,x,v?.done)).join('')}</div>${next<4?`<div class="r486-row"><strong>下一阶段：${stages[next]}</strong><small>${esc(promoGap)}</small><div class="r491-progress-pair"><div><small>岗位任务 ${Math.min(active.shifts,shiftMin[next])}/${shiftMin[next]}</small><progress value="${Math.min(active.shifts,shiftMin[next])}" max="${shiftMin[next]}"></progress></div><div><small>${xpMin[next]?'行业经验 '+Math.min(xp,xpMin[next])+'/'+xpMin[next]:'行业经验 · 无额外门槛'}</small><progress value="${xpMin[next]?Math.min(xp,xpMin[next]):1}" max="${xpMin[next]||1}"></progress></div></div><button class="btn-primary" data-r486-act="promote" ${active.shifts<shiftMin[next]||xp<xpMin[next]?'disabled':''}>申请${next===1?'转正':'晋升'}</button></div>`:'<p>已达到资深岗位级别。</p>'}${roleShortcuts(c,active)}`:''}
   <h4>招聘市场</h4><p class="item-desc">申请新岗位不影响已在职工作；接受录用时按原劳务市场规则收取换职费（同职业或「其他职业」保留原职业加入不收费），此前工资、经验和履历保留。</p>
   ${quickPills}
   ${look.nowCard('data-r486-menu',esc(paths[shownJob].title[0]),'想看的岗位',esc(paths[shownJob].title),esc(paths[shownJob].job)+' · '+esc(state(shownJob)),false,'换岗位')}
   <div class="a5-play-menu" data-r486-list hidden>${pathCats.map(cid=>`<p class="a5-play-group">${esc(catName(cid))}</p><div class="a5-play-list">${visiblePaths.filter(([,path])=>path.cat===cid).map(([id,path])=>look.row(`data-r486-pick="${id}"`,esc(path.title[0]),esc(path.title),esc(path.job)+' · '+esc(state(id)),{on:id===shownJob})).join('')}</div>`).join('')}</div>
   <label>搜索岗位<input type="search" data-r486-search placeholder="岗位、职业分类" autocomplete="off"></label>
   <div class="r486-jobs">${visiblePaths.map(([id,path])=>{
     const isCur=active?.path===id;
     const jobLabel=path.anyExisting&&c.a.job&&c.a.job!=='无业游民'?`${path.job} / 保留「${c.a.job}」`:path.job;
     const sb=subjectBonus(c.a,c.p,id),needSkill=Math.max(0,path.required-sb.discount);
     return `<article class="r486-row${path.adultOnly?' r486-row--adult':''}" data-r486-job="${id}" data-r486-job-cat="${path.cat}" ${id===shownJob?'':'hidden'}><strong>${esc(path.title)} · ${esc(jobLabel)}</strong><small>分类：${esc(catName(path.cat))} · ${esc(path.desc)} · ${path.age}+岁 · ${path.skill==='socialSkill'?'社交能力':'生活能力'}≥${needSkill}${sb.matched?'（'+esc(sb.matched)+'对口 -'+sb.discount+(sb.wage?' · 日薪+¥'+sb.wage:'')+'）':''}</small><button class="btn-subtle" data-r486-act="apply" data-r486-path="${id}" ${!eligible(c,path,id)||isCur||pending?.path===id?'disabled':''}>${pending?.path===id?'已申请':isCur?'当前岗位':eligible(c,path,id)?'投递申请':'未满足要求'}</button></article>`;
   }).join('')}</div>
   ${p?`<h4>面试与录用 · ${esc(p.anyExisting&&c.a.job&&c.a.job!=='无业游民'?c.a.job:p.job)}</h4>${pending.passed?`<p>已通过面试，可以接受录用并进入试用期。</p><button class="btn-primary" data-r486-act="accept">接受录用</button>`:`<p>${esc(p.interview[0])}</p><div class="r486-choices">${p.interview[1].map((x,i)=>choice('interview',i,x,r.lastInterview===day())).join('')}</div>`}`:''}
   <details class="r491-rules" id="r486CatalogFold"${catalogOpen?' open':''}><summary>全县职业分类图鉴（${visibleCats.length} 大类 · 共 ${visibleCats.reduce((n,cat)=>n+(groupedCatalog[cat.id]?.length||0),0)} 种职业）</summary>${visibleCats.map(cat=>{
     const list=groupedCatalog[cat.id]||[];
     return `<div class="r486-row"><strong>${esc(cat.name)}（${list.length}）</strong><small>${esc(cat.desc)}</small><small>${esc(list.join('、')||'暂无')}</small></div>`;
   }).join('')}</details>
   <details class="r491-rules"><summary>近期职业记录（${r.history.length}）</summary>${r.history.slice(0,12).map(h=>`<div class="r486-row"><small>第 ${h.day} 天 · ${esc(paths[h.path].job)} · ${h.kind==='hire'?'开始试用':h.kind==='promote'?stages[h.level]:'完成岗位任务'}</small></div>`).join('')||'<p class="item-desc">暂无新职业记录。</p>'}</details></section>`;
   const renderedDay=day(),valid=()=>body.isConnected&&E().state===c.s&&N().selectedId()===c.a.id&&day()===renderedDay;
   const searchEl=body.querySelector('[data-r486-search]');
   const filterJobs=()=>{
     const q=(searchEl?.value||'').trim().toLowerCase();
     for(const node of body.querySelectorAll('[data-r486-job]')){
       node.hidden=q?!node.textContent.toLowerCase().includes(q):node.dataset.r486Job!==shownJob;
     }
   };
   const menuEl=body.querySelector('[data-r486-menu]'),listEl=body.querySelector('[data-r486-list]');
   menuEl.onclick=()=>{listEl.hidden=!listEl.hidden;menuEl.setAttribute('aria-expanded',String(!listEl.hidden));menuEl.querySelector('em').textContent=listEl.hidden?'换岗位':'收起';};
   body.querySelectorAll('[data-r486-pick],[data-r486-quick]').forEach(b=>b.onclick=()=>{if(!valid())return;selectedJob=b.dataset.r486Pick||b.dataset.r486Quick;prefSet('a5.career.job',selectedJob);render(body,ui);});
   searchEl.oninput=()=>{if(valid())filterJobs();};
   const catFold=body.querySelector('#r486CatalogFold');
   catFold?.addEventListener('toggle',()=>{catalogOpen=catFold.open;prefSet('a5.career.catalogOpen',catalogOpen?'1':'0');});
   body.querySelectorAll('[data-r486-shop]').forEach(btn=>btn.onclick=()=>{if(!valid())return;window.N2Street?.openShop?.(ui,btn.dataset.r486Shop);});
   body.querySelectorAll('[data-r486-act]').forEach(btn=>btn.onclick=()=>{if(!valid())return;btn.disabled=true;const key=btn.dataset.r486Act,i=Number(btn.dataset.r486Choice),result=key==='apply'?apply(btn.dataset.r486Path):key==='interview'?interview(i):key==='accept'?accept():key==='shift'?shift(i):promote();ui.toast(result.msg,result.ok?'jade':'warn');if(valid())render(body,ui);});
 }
 window.R4CareerPath=Object.freeze({categories,paths,classifyJob,catName,catalogByCategory,subjectBonus,read,apply,interview,accept,shift,promote,wageBonus,render});
})();
