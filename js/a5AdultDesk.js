'use strict';
// A5.5 adult desk: structure, pacing, choices, collection and venue state.
// Every entrance requires age 18 or over, and never a school pupil.
(()=>{
  const MIN_AGE=18;
  const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const count=x=>Number.isSafeInteger(x)&&x>=0?x:0;
  const esc=x=>window.GameUI?.escapeAttr?window.GameUI.escapeAttr(String(x??'')):String(x??'');
  const good=msg=>({ok:true,msg}),bad=msg=>({ok:false,msg});
  const periodNames=['上午','下午','晚上'];
  const prefKeys=[
    ['n2TalkPreference','聊天来往'],['n2FollowupPreference','深入交谈'],['n2OutingPreference','出行和约会'],
    ['n2VisitPreference','家中做客'],['n2GiftPreference','关系内赠礼'],['n2RepairPreference','修复谈心'],
    ['n2HotelPreference','酒店邀约'],['childPlanPreference','生育剧情'],
    ['privateDailyIntimacyPreference','日常亲密安排'],['privateDailyTalkPreference','伴侣谈心'],
    ['neighborAffairPreference','友邻往来'],['privateCompanionIntimacyPreference','私密伴侣往来'],
    ['anonymousPreference','匿名活动'],['n2RelationshipPreference','关系推进']
  ];
  const stamps=[
    {id:'safe-table',label:'只交流桌',hint:'完成一次安全交流，或因拒绝而全桌停止',pay:40},
    {id:'watch-two',label:'只观看剧场',hint:'在两个不同剧场完成只观看',pay:40},
    {id:'watch-four',label:'四处只看',hint:'在四个不同剧场完成只观看',pay:80},
    {id:'partner-week',label:'伴侣一周',hint:'谈心、只约会、留白或复谈中完成一类',pay:40},
    {id:'neighbor-week',label:'友邻日常周',hint:'完成闲聊、互助或深聊，且未进入后续',pay:40},
    {id:'companion-social',label:'私密伴侣社交周',hint:'好感未满门槛前完成社交话题',pay:40},
    {id:'letter-window',label:'来信五日窗',hint:'五天内处理或跳过成人来信',pay:40},
    {id:'radio-handle',label:'电台处理',hint:'播报后完成协商、暂停或公开确认',pay:40},
    {id:'open-trial',label:'开放试行',hint:'记下一次试行观察',pay:40},
    {id:'career-note',label:'职业披露',hint:'对现任伴侣说明或明确暂缓',pay:40},
    {id:'ticket-social',label:'门票停点',hint:'夜店只社交后离场',pay:40},
    {id:'book-meet',label:'预约签到',hint:'完成一次预约并签到，尚未进入下一步',pay:40},
    {id:'ordinary-six',label:'六街普通往来',hint:'六个街区完成过普通活动',pay:60},
    {id:'ordinary-twelve',label:'十二街普通往来',hint:'十二个街区完成过普通活动',pay:90},
    {id:'aftermath-three',label:'三次事后选择',hint:'三次主事件后都留下了选择',pay:60},
    {id:'pause-week',label:'一周处理期',hint:'主动进入一次一周暂停',pay:40},
    {id:'hotel-split',label:'酒店分日',hint:'入住与大赛不在同一天完成',pay:40},
    {id:'bath-floor',label:'澡堂分层',hint:'只做一楼保养，当天不进二楼',pay:40},
    {id:'category-board',label:'分类总览',hint:'打开过现有分类接受、偏好和培训',pay:40},
    {id:'category-train',label:'分类培训',hint:'有一项分类培训在学或已领取',pay:40},
    {id:'play-hub',label:'玩法总览',hint:'打开过成人玩法一览',pay:40},
    {id:'place-hub',label:'场所总览',hint:'打开过成人场所一览',pay:40},
    {id:'night-route',label:'夜间路线',hint:'晚上查看过夜店、夜市或剧场状态',pay:40},
    {id:'three-places',label:'三处成人场所',hint:'去过三处成人相关场所',pay:60},
    {id:'relation-board',label:'关系总览',hint:'打开过友邻、伴侣、匿名和家庭关系状态',pay:40},
    {id:'schedule-board',label:'成人日程',hint:'查看过今日与明日的场所时段',pay:40},
    {id:'life-note',label:'生活目标',hint:'查看过当前生活目标状态',pay:40},
    {id:'practice-three',label:'三项分类练习',hint:'完成三项不同分类的练习回合',pay:60},
    {id:'venue-round',label:'场所回合',hint:'完成一次可选择的场所回合',pay:40},
    {id:'follow-next',label:'次日后续',hint:'处理一次到期的回访或再约',pay:40},
    {id:'letter-reply',label:'来信回合',hint:'完成一次来信处理选择',pay:40},
    {id:'schedule-done',label:'日程落地',hint:'完成一项自己排进当晚的计划',pay:40},
    {id:'meet-any',label:'约法回合',hint:'完成一次私约、公约或其他约法',pay:40},
    {id:'meet-swap',label:'交换确认',hint:'交换伴侣各方都确认后完成一次',pay:40},
    {id:'meet-secret-handle',label:'隐瞒处理',hint:'瞒着伴侣后完成发现、坦白或对质处理',pay:40},
    {id:'cosplay-round',label:'角色服装回合',hint:'完成一次 cosplay 邀约',pay:40},
    {id:'online-meet',label:'线上约',hint:'完成一次可拒绝的线上邀约',pay:40},
    {id:'urge-help',label:'冲动处理',hint:'在性瘾状态下拒绝冲动或寻求帮助',pay:40},
    {id:'venue-talk',label:'场所只谈',hint:'在场所回合里选择只交谈',pay:40},
    {id:'venue-three',label:'三处场所回合',hint:'完成三处不同场所回合',pay:60},
    {id:'pact-keep',label:'伴侣约定',hint:'和伴侣说好一项约定',pay:40},
    {id:'interact-any',label:'互动模式',hint:'完成一次可拒绝、可停下的互动',pay:40},
    {id:'gather-round',label:'聚会回合',hint:'完成一次可拒绝、可迟到、可离开的聚会',pay:40},
    {id:'contest-round',label:'比赛回合',hint:'完成一次报名比赛或公开旁观',pay:40},
    {id:'family-gather',label:'家庭聚会',hint:'完成一次全员满 18 岁的家庭聚会',pay:40},
    {id:'share-third',label:'分享小三',hint:'带着伴侣和第三方完成一次各方都同意的交换',pay:40},
    {id:'swap-with-partner',label:'带伴交换',hint:'带着满 18 岁且同意的伴侣完成一次交换',pay:40},
    {id:'many-to-one',label:'多对一',hint:'完成一次各方都同意的多对一',pay:40},
    {id:'many-to-many',label:'多对多',hint:'完成一次双方各有多人且都同意的多对多',pay:40},
    {id:'car-meet',label:'车上安排',hint:'完成一次可拒绝、可中途下车的车上见面或同行',pay:40},
    {id:'park-meet',label:'公园安排',hint:'完成一次公园私约、公开同行或带伴侣',pay:40},
    {id:'station-meet',label:'车站安排',hint:'完成一次车站私约、公开同行或带伴侣',pay:40},
    {id:'foreign-meet',label:'外籍往来',hint:'完成一次与满 18 岁外籍对象的见面、同行或线上联络',pay:40},
    {id:'elder-meet',label:'年长往来',hint:'完成一次与满 18 岁年长对象的见面、同行或谈心',pay:40},
    {id:'same-meet',label:'同性往来',hint:'完成一次与满 18 岁同性对象的见面、同行或谈心',pay:40},
    {id:'job-meet',label:'职业闲话往来',hint:'完成一次与满 18 岁不体面工作者的见面、同行或谈心',pay:40},
    {id:'milktea-meet',label:'奶茶店安排',hint:'完成一次奶茶店私约、公开同行或带伴侣',pay:40},
    {id:'mahjong-meet',label:'棋牌室安排',hint:'完成一次棋牌室私约、公开同行或带伴侣',pay:40},
    {id:'dock-meet',label:'码头安排',hint:'完成一次码头私约、公开同行或带伴侣',pay:40}
  ];
  const mainKinds={
    street:'街景安排',nightclub:'夜店邀约',hotel:'酒店安排',contest:'酒店大赛',
    theatre:'剧场参加',anonymous:'匿名桌',bath:'澡堂二楼',oldtown:'古城当日解锁'
  };
  const aftermathChoices={
    stop:'到此为止',
    private:'只告诉当事人',
    relate:'进入关系处理',
    again:'改日再约',
    pause:'暂停一周'
  };
  const tabs=[
    ['home','总览'],['will','意愿'],['tonight','今晚'],['week','本周'],
    ['partner','伴侣'],['ledger','台账'],['relation','关系'],['venue','场所'],
    ['places','场所一览'],['play','玩法'],['shops','店面'],['schedule','日程'],['category','分类'],
    ['round','回合'],['after','事后'],['letter','来信'],['career','披露'],['goal','目标'],['collect','收集']
  ];
  let safeTable=false,activeTab='home',activeGroup='daily',lastNote='',noteAt=0,collectFilter='claimable',collectPage=0,collectSeen=false;
  window.A5View?.onChange(()=>{
    safeTable=false;activeTab='home';activeGroup='daily';lastNote='';noteAt=0;
    collectFilter='claimable';collectPage=0;collectSeen=false;
  });
  const COLLECT_PAGE=8;
  const groups=[
    ['daily','日常',['home','will']],
    ['meet','约法',['round']],
    ['interact','互动',['round']],
    ['place','场所',['tonight','shops','round']],
    ['people','对象',['round','partner','relation','category']],
    ['after','事后',['after','letter','career','collect']]
  ];
  const tabGroup=Object.fromEntries(groups.flatMap(([id,,tabs])=>tabs.map(tab=>[tab,id])));
  const adultsOn=()=>window.HouseholdRelations?.adults?.(E())===true&&window.CountyChronicle?.data?.(S())?.adults===true;
  // Repeat-year pupils aged 18-20 stay out too. From 21 on, an old job label no longer matters.
  const pupil=/复读|在读学生|初中生|高中生|中学生/;
  const ageOk=p=>window.PrivateHistory?.grown?window.PrivateHistory.grown(p):Number.isFinite(p?.age)&&p.age>=MIN_AGE&&(p.age>=21||!pupil.test(String(p.job||'')));
  const playable=p=>Boolean(p&&N()?.playable?.(p)&&ageOk(p));
  function actor(){return N()?.actor?.()||null;}
  function visible(p=actor()){return Boolean(adultsOn()&&playable(p));}
  function officeVisible(){return Boolean(adultsOn()&&!N()?.selectedId?.());}
  const key=id=>'p:'+id;
  function read(id=actor()?.id){
    const r=S().a5AdultDesk?.records?.[key(id)];
    return obj(r)?r:{};
  }
  function edit(id=actor()?.id){
    const s=S();
    if(!obj(s.a5AdultDesk))s.a5AdultDesk={};
    if(!obj(s.a5AdultDesk.records))s.a5AdultDesk.records={};
    const k=key(id);if(!obj(s.a5AdultDesk.records[k]))s.a5AdultDesk.records[k]={};
    return s.a5AdultDesk.records[k];
  }
  function transact(fn){
    if(window.M3VenueInvites?.saveAction)return window.M3VenueInvites.saveAction(E(),fn,'存档未写入，本次安排台记录未改变。');
    const before=JSON.stringify(S().a5AdultDesk??null);
    const out=fn();
    if(out?.ok&&N()?.save?.()!==false)return out;
    if(before==null)delete S().a5AdultDesk;else S().a5AdultDesk=JSON.parse(before);
    return out?.ok?bad('存档未写入，本次安排台记录未改变。'):out;
  }
  function applies(p){return Boolean(p&&ageOk(p)&&adultsOn());}
  function pausedFor(id=actor()?.id){
    const until=read(id).pauseUntil;
    return Number.isSafeInteger(until)&&S().day<=until;
  }
  function mainToday(id=actor()?.id){
    const row=read(id).main;
    return obj(row)&&row.day===S().day&&typeof row.kind==='string'?row:null;
  }
  function guardMain(p,kind){
    if(!applies(p)||!Object.hasOwn(mainKinds,kind))return '';
    if(pausedFor(p.id))return '本周处于处理后的暂停期，只保留谈心和普通往来。';
    const used=mainToday(p.id);
    if(used&&used.kind!==kind)return '今日主事件已用（'+(mainKinds[used.kind]||used.kind)+'）。普通往来不受影响。';
    if(kind==='contest'&&read(p.id).hotelDay===S().day)return '今日已办理酒店入住，大赛改日再来。';
    if(kind==='hotel'&&read(p.id).contestDay===S().day)return '今日已完成大赛，入住改日再来。';
    return '';
  }
  function noteMain(p,kind){
    if(!applies(p)||!Object.hasOwn(mainKinds,kind))return;
    const r=edit(p.id);
    r.main={day:S().day,kind};
    r.aftermath={day:S().day,kind,pending:true};
    if(kind==='hotel')r.hotelDay=S().day;
    if(kind==='contest')r.contestDay=S().day;
    if(r.hotelDay&&r.contestDay&&r.hotelDay!==r.contestDay)stamp(p.id,'hotel-split');
  }
  function refusalKey(scene,peer,kind){return [scene||'',peer||'',kind||''].join(':');}
  function refusedToday(p,scene,peer,kind){
    if(!applies(p))return false;
    const bag=read(p.id).refusals;
    return obj(bag)&&bag[refusalKey(scene,peer,kind)]===S().day;
  }
  function noteRefusal(p,scene,peer,kind){
    if(!applies(p))return;
    const r=edit(p.id);if(!obj(r.refusals))r.refusals={};
    r.refusals[refusalKey(scene,peer,kind)]=S().day;
  }
  function stamp(id,stampId){
    const person=N()?.lookup?.(id)||actor();
    if(!visible(person)||!stamps.some(s=>s.id===stampId))return;
    const r=edit(id);if(!obj(r.stamps))r.stamps={};
    if(!r.stamps[stampId])r.stamps[stampId]=S().day;
  }
  function watchVenue(id,venue){
    if(!applies(N()?.lookup?.(id)))return;
    const r=edit(id);if(!obj(r.watchVenues))r.watchVenues={};
    r.watchVenues[venue]=S().day;
    const n=Object.keys(r.watchVenues).length;
    if(n>=2)stamp(id,'watch-two');
    if(n>=4)stamp(id,'watch-four');
  }
  function noteOrdinary(scene){
    const a=actor();if(!applies(a)||!scene)return;
    const r=edit(a.id);if(!obj(r.ordinary))r.ordinary={};
    r.ordinary[scene]=S().day;
    const n=Object.keys(r.ordinary).length;
    if(n>=6)stamp(a.id,'ordinary-six');
    if(n>=12)stamp(a.id,'ordinary-twelve');
  }
  function noteBookingMeet(){
    const a=actor();if(!applies(a))return;
    stamp(a.id,'book-meet');
  }
  function noteBathCare(){
    const a=actor();if(!applies(a))return;
    const r=edit(a.id);r.bathCareDay=S().day;
    if(r.main?.day!==S().day||r.main.kind!=='bath')stamp(a.id,'bath-floor');
  }
  function prefLabel(person,k){
    if(person[k]===true)return '愿意考虑';
    if(person[k]===false)return '不接受';
    return '保持默认';
  }
  function streetCounts(id){
    return N()?.profile?.(id)?.streetPlay348?.counts||{};
  }
  function bookingRows(id){
    return (Array.isArray(S().m354VenueInvites)?S().m354VenueInvites:[]).filter(r=>r&&(r.from===id||r.to===id));
  }
  function venueState(sceneId){
    const sc=window.GAME_CONFIG.SCENES?.[sceneId],a=actor();
    if(!sc||!a)return {id:sceneId,name:sceneId,state:'不可用',reason:'场所无效',period:'',book:''};
    const name=sc.shortName||sc.name,period=S().period;
    if(!visible(a))return {id:sceneId,name,state:'不可用',reason:'未开放',period:'',book:''};
    if(N().isNearDeath?.(a.id))return {id:sceneId,name,state:'今日因精力濒死不可用',reason:'精力濒死',period:'',book:''};
    if((N().getEnergy?.(a.id)??1)<=0)return {id:sceneId,name,state:'今日因精力不可用',reason:'精力不足',period:'',book:''};
    if(a.n2OutingPreference===false)return {id:sceneId,name,state:'今日因意愿不可用',reason:'本人暂不出行',period:'',book:''};
    if(pausedFor(a.id))return {id:sceneId,name,state:'本周处理期',reason:'只保留谈心和普通往来',period:'',book:''};
    const used=mainToday(a.id);
    const books=bookingRows(a.id).filter(r=>r.scene===sceneId&&r.day===S().day);
    const book=books.some(r=>r.status==='booked')?'已预约未签到':books.some(r=>r.status==='met')?'已签到未做下一步':
      books.some(r=>r.status==='done')?'今日预约已结束':books.some(r=>r.status==='cancelled'||r.status==='closed')?'今日已拒绝或取消':'未预约';
    if(sceneId==='nightclub'&&period!==2)return {id:sceneId,name,state:'本时段关闭',reason:'夜店限晚上',period:periodNames[period],book};
    if(sceneId==='nightmarket'&&period!==2)return {id:sceneId,name,state:'本时段仅普通往来',reason:'霓虹互选限晚上',period:periodNames[period],book};
    if(sceneId==='old_town_lane'&&window.M3205OldTownStage?.available?.()){
      return window.M3205OldTownStage.unlocked?.()?
        {id:sceneId,name,state:used?'今日已完成':'今日可提出安排',reason:used?'当日已解锁':'当日可解锁',period:periodNames[period],book}:
        {id:sceneId,name,state:'今日可普通往来',reason:'尚未完成当日解锁',period:periodNames[period],book};
    }
    if(used)return {id:sceneId,name,state:'今日已完成',reason:'今日主事件已用',period:periodNames[period],book};
    if(sc.adultOnly)return {id:sceneId,name,state:'今日可提出安排',reason:'成人限定街区',period:periodNames[period],book};
    return {id:sceneId,name,state:'今日可普通往来',reason:'可先做普通活动',period:periodNames[period],book};
  }
  function ticketState(){
    const a=actor();if(!a)return '未入场';
    const row=N().profile(a.id).m389Club;
    if(!row||row.day!==S().day)return S().period===2?'未买票':'本时段关闭';
    if(row.stage==='social')return '已入场，可只社交';
    if(row.stage==='offered')return '邀约待确认';
    if(row.stage==='closed'||row.stage==='done')return '今日已结束';
    return '今日门票进行中';
  }
  function bathState(){
    const a=actor();if(!a)return '未开放';
    if(read(a.id).main?.day===S().day&&read(a.id).main.kind==='bath')return '二楼今日已结束';
    if(read(a.id).bathCareDay===S().day)return '一楼今日已保养';
    if(mainToday(a.id))return '二楼今日不可用';
    return '一楼可停留，二楼待确认';
  }
  function theatreState(){
    const a=actor();if(!a)return '未开放';
    const watched=Object.keys(read(a.id).watchVenues||{}).length;
    if(mainToday(a.id)?.kind==='theatre')return '今日已参加';
    return watched?('已只观看 '+watched+' 处'):'可观看，登台需另开本人开关';
  }
  function hotelState(){
    const a=actor();if(!a)return '未开放';
    const r=read(a.id);
    if(r.contestDay===S().day)return '今日大赛已结束';
    if(r.hotelDay===S().day)return '今日已入住，大赛改日';
    return '可普通入住，大赛另计';
  }
  function partnerBoard(){
    const a=actor();if(!visible(a))return null;
    const invite=window.M3PartnerInvites?.view?.()||window.M3PartnerInvites?.viewAs?.(a.id);
    const daily=window.PrivatePartnerDaily?.view?.(E(),a.id);
    if(!invite&&!daily)return {none:true};
    const pair=invite?.pair||daily?.pair;
    const other=invite?.other||daily?.partner;
    const space=invite?.spaceDays||0;
    const talked=daily?.done===true;
    const outing=pair?.m352LastOuting;
    const outingUsed=obj(outing)&&Number.isSafeInteger(outing.day)&&S().day-outing.day<7;
    return {pair,other,space,talked,outingUsed,invite,daily,married:Boolean(invite?.married||daily?.married)};
  }
  function letterRows(){
    const inbox=window.CountyChronicle?.readInbox?.(E())||[];
    return inbox.filter(row=>row?.mature).map(row=>{
      const day=row.row?.day||S().day,left=Math.max(0,5-(S().day-day));
      const both=ageOk(row.pair?.male)&&ageOk(row.pair?.female);
      const topic=window.CountyChronicle?.topicOf?.(row.ev)||row.ev?.topic||'love';
      return {id:row.row?.id,title:row.ev?.title||'成人来信',left,soon:left<=2,pair:row.pair,bothOk:both,topic};
    });
  }
  function bothOk(m){return ageOk(m?.male)&&ageOk(m?.female);}
  function officeRows(){
    const rows=[];
    for(const m of S().marriages||[]){
      if(!m||E().isMarriageArchived?.(m)||!bothOk(m))continue;
      const visibleRows=(window.HouseholdRelations.getVisible?.(E(),m)||[]).filter(r=>r&&r.state!=='hidden');
      const trial=['male','female'].some(role=>window.HouseholdRelations.openMode?.(m[role])==='trial')||
        visibleRows.some(r=>window.HouseholdRelations.openMode?.(r.person)==='trial');
      rows.push({id:m.id,names:(m.male.name||'')+' 与 '+(m.female.name||''),count:visibleRows.length,trial,
        pending:Boolean(window.MarriageReconciliation?.pending?.(E(),m)),
        open:[window.HouseholdRelations.openMode?.(m.male),window.HouseholdRelations.openMode?.(m.female)].join(' / ')});
    }
    return rows;
  }
  function clothingStatus(){
    const a=actor();if(!a)return [];
    const slots=window.M3Body?.slots?.(a.id)||{};
    const catalog=window.M3Clothing?.catalog||[];
    const byId=new Map((Array.isArray(catalog)?catalog:[]).map(row=>[row.id,row]));
    return Object.values(slots).filter(Boolean).map(item=>{
      const row=byId.get(item.id)||item;
      const adult=row.adultOnly===true||row.kind==='adult';
      return {name:row.name||item.id,adult,paused:adult&&!adultsOn()};
    }).filter(row=>row.adult);
  }
  function trainingStatus(){
    const a=actor();if(!a)return [];
    const list=window.M3125CategorySchool?.courses?.(E(),a.id);
    const saved=Array.isArray(list)?list:(Array.isArray(N().profile(a.id).categoryTraining125)?N().profile(a.id).categoryTraining125:[]);
    return saved.map(c=>({
      key:c.category,label:categoryLabel(c.category),due:c.due,price:c.price,
      left:Number.isSafeInteger(c.due)?Math.max(0,c.due-S().day):0,paused:!adultsOn()
    }));
  }
  function categoryLabels(){
    return window.M386ExperienceDetails?.preferenceLabels||window.M386ExperienceDetails?.actLabels||{};
  }
  function categoryLabel(id){
    return String(categoryLabels()[id]||id).replace(/（[^（）]*）$/,'');
  }
  function categoryKeys(){return Object.keys(categoryLabels());}
  const ordinaryCategoryKeys=['hand','oral','chest','foot','vaginal','anal','sm','exposure'];
  function acceptedKeys(id){
    const saved=S().m36Experience?.['p:'+id]?.accepted386;
    if(Array.isArray(saved))return categoryKeys().filter(k=>saved.includes(k));
    return ['hand','oral','chest','foot','vaginal'].filter(k=>categoryKeys().includes(k));
  }
  function preferredKeys(id){
    const list=window.M386ExperienceDetails?.preference?.(E(),id);
    return Array.isArray(list)?list:[];
  }
  function categoryRows(){
    const a=actor();if(!a)return [];
    const accepted=new Set(acceptedKeys(a.id)),preferred=new Set(preferredKeys(a.id));
    const busy=new Set(trainingStatus().map(c=>c.key));
    return categoryKeys().map(id=>{
      const learned=window.M3125CategorySchool?.learned?.(E(),a.id,id)||0;
      const level=window.M3115IntimacyQuality?.level?.(E(),a.id,id,learned)??learned;
      return {id,label:categoryLabel(id),accepted:accepted.has(id),preferred:preferred.has(id),
        learned,level,training:busy.has(id)};
    });
  }
  function letterTopicCounts(){
    const topics=window.CountyChronicle?.adultTopics||{};
    const counts=Object.fromEntries(Object.keys(topics).map(k=>[k,0]));
    for(const row of letterRows()){
      const topic=row.topic&&Object.hasOwn(topics,row.topic)?row.topic:'love';
      counts[topic]=(counts[topic]||0)+1;
    }
    return Object.entries(topics).map(([id,label])=>({id,label,count:counts[id]||0}));
  }
  function saveCategoryRange(){
    const a=actor();
    if(!visible(a)||N().selectedId()!==a.id)return bad('请以本人身份保存分类接受范围。');
    const root=document.getElementById('a5DeskRoot')||document.querySelector('.a5-desk');
    const values=[...(root?.querySelectorAll('[data-a5-accept]:checked')||[])].map(el=>el.value);
    const out=window.M386ExperienceDetails?.setRange?.(a.id,values);
    if(out?.ok)stamp(a.id,'category-board');
    return out||bad('当前无法保存接受范围。');
  }
  function saveCategoryPref(){
    const a=actor();
    if(!visible(a)||N().selectedId()!==a.id)return bad('请以本人身份保存分类偏好。');
    const root=document.getElementById('a5DeskRoot')||document.querySelector('.a5-desk');
    const values=[...(root?.querySelectorAll('[data-a5-prefer]:checked')||[])].map(el=>el.value);
    const out=window.M386ExperienceDetails?.savePreference?.(a.id,values);
    if(out?.ok)stamp(a.id,'category-board');
    return out||bad('当前无法保存偏好。');
  }
  function openCategorySchool(){
    if(!visible())return bad('当前不能打开分类培训。');
    window.GameUI.closeModal?.();
    window.N2Street?.openShop?.(window.GameUI,'category-school');
    stamp(actor().id,'category-board');
    if(trainingStatus().length)stamp(actor().id,'category-train');
    return good('已打开现有分类培训。报名和领取仍走原流程。');
  }
  function openCategoryProfile(){
    if(!visible())return bad('当前不能打开分类档案。');
    window.N2?.openOwnProfile?.(window.GameUI);
    stamp(actor().id,'category-board');
    return good('已打开本人档案。分类统计仍在原页。');
  }
  function notePlace(id){
    const a=actor();if(!applies(a)||!id)return;
    const r=edit(a.id);if(!obj(r.places))r.places={};
    r.places[id]=S().day;
    if(Object.keys(r.places).length>=3)stamp(a.id,'three-places');
  }
  function neonState(){
    const a=actor();if(!a)return '未开放';
    if(S().period!==2)return '本时段仅普通往来';
    const d=S().m332NightMeet||{};
    const encounters=(Array.isArray(d.encounters)?d.encounters:[]).filter(r=>r?.ids?.includes(a.id)&&r.day===S().day);
    const latest=encounters[0];
    if(!latest)return '今晚尚未互选';
    const phase=latest.tonight?.phase;
    if(phase==='done')return '当晚约已完成';
    if(phase==='stopped')return '当晚约已停止';
    if(phase==='accepted'||phase==='offered')return '当晚约待确认';
    return '已互选，尚未安排当晚约';
  }
  function teaState(){
    const a=actor();if(!a)return '未开放';
    const rows=(Array.isArray(S().m334TeaEvenings)?S().m334TeaEvenings:[]).filter(r=>r?.ids?.includes(a.id)&&r.day===S().day);
    if(!rows.length)return '今晚没有茶馆预约';
    if(rows.some(r=>r.status==='done'))return '今晚茶叙已完成';
    if(rows.some(r=>r.status==='accepted'))return '今晚茶叙待签到';
    if(rows.some(r=>r.status==='pending'))return '今晚茶叙待确认';
    return '今晚茶叙已结束或取消';
  }
  function spouseBoard(){
    const a=actor();if(!visible(a))return null;
    const m=(S().marriages||[]).find(row=>row&&!E().isMarriageArchived?.(row)&&[row.male?.id,row.female?.id].includes(a.id));
    if(!m)return null;
    return window.SpouseIntimacy?.view?.(E(),m.id,a.id,m)||null;
  }
  function playLoops(){
    const a=actor();if(!a)return [];
    const board=partnerBoard(),spouse=spouseBoard();
    return [
      {id:'street',label:'街景三档',state:mainToday(a.id)?.kind==='street'?'今日已完成':'可先普通活动，再另确认',go:'scene'},
      {id:'booking',label:'街景预约',state:bookingRows(a.id).some(r=>r.day===S().day&&r.status==='booked')?'已预约未签到':bookingRows(a.id).some(r=>r.day===S().day&&r.status==='met')?'已签到未做下一步':'今日无进行中预约',go:'scene'},
      {id:'neon',label:'夜市当晚约',state:neonState(),go:'nightmarket'},
      {id:'club',label:'夜店门票',state:ticketState(),go:'nightclub'},
      {id:'tea',label:'茶馆晚间预约',state:teaState(),go:'teahouse'},
      {id:'bath',label:'澡堂分层',state:bathState(),go:'bath'},
      {id:'hotel',label:'酒店入住与大赛',state:hotelState(),go:'hotel'},
      {id:'theatre',label:'剧场观看与登台',state:theatreState(),go:'scene'},
      {id:'oldtown',label:'古城当日解锁',state:venueState('old_town_lane').state,go:'old_town_lane'},
      {id:'anon',label:'匿名桌',state:safeTableOn()?'只交流桌进行中':'可从台账进入',go:'anon'},
      {id:'partner',label:'伴侣安排',state:!board||board.none?'当前无现任':board.space?'留白中':'可打开现有安排',go:'partner'},
      {id:'spouse',label:'夫妻安排',state:!spouse?'当前无婚姻':spouse.reason|| (spouse.canAct?'双方当前可确认':'有一方尚未就绪'),go:'marriage'},
      {id:'category',label:'分类接受与培训',state:categoryRows().filter(r=>r.accepted).length+' 项已接受',go:'category'},
      {id:'radio',label:'八卦电台',state:read(a.id).radio?.day===S().day?'今日已处理':read(a.id).radioPending===S().day?'今日待处理':'可到当前街区播报',go:'radio'},
      {id:'meets',label:'九种约法',state:'私约、公约、匿名、双人、多人、群体、带伴、交换、隐瞒',go:'round'},
      {id:'cosplay',label:'cosplay 回合',state:'可选服装或角色，可接服装店',go:'round'},
      {id:'online',label:'线上约',state:'可发起或接受，可拒绝改日取消',go:'round'},
      {id:'urge',label:'性瘾状态',state:read(a.id).urge?.on?'进行中，可拒绝求助暂停':'未记下',go:'round'},
      {id:'interact',label:'互动模式',state:'只聊天、一起做事、单独相处、公开同行、匿名联络、带伴侣同行、双方、多方、交换、多对一、多对多、聚会、比赛、家庭聚会、分享小三、车上、公园、车站、与外国人、与老年人、与同性、与不体面工作的人、奶茶店、棋牌室、码头',go:'round'},
      {id:'pact',label:'伴侣约定',state:window.A5Pact?.names().join('、')||'可在伴侣页提出',go:'pact'}
    ];
  }
  function shopCards(){
    return [
      {id:'hotel',label:'宜家酒店',state:hotelState()},
      {id:'bathhouse',label:'东北澡堂子',state:bathState()},
      {id:'category-school',label:'怡红院分类培训',state:trainingStatus().length?trainingStatus().length+' 项在学':'当前无在学'},
      {id:'clothing',label:'服装店成人分类',state:clothingStatus().length?clothingStatus().length+' 件装备中':'当前未装备'},
      {id:'pawn',label:'金钱当铺',state:'成年项目仍走原确认'},
      {id:'gallery',label:'艺术馆',state:'兼职与逛展走原入口'}
    ];
  }
  function jumpPlay(go){
    if(!visible())return bad('当前不能从安排台前往。');
    notePlace(go);
    if(go==='scene')return good('请先到对应街区，再从负责人处进入。');
    if(window.GAME_CONFIG.SCENES?.[go])return goScene(go);
    if(go==='bath'){window.N2Street?.openShop?.(window.GameUI,'bathhouse');return good('已打开澡堂。二楼仍需另一次确认。');}
    if(go==='hotel'){window.N2Street?.openShop?.(window.GameUI,'hotel');return good('已打开酒店。入住和大赛仍分开确认。');}
    if(go==='anon'){window.GameUI.manageSubTab='anonymous';window.GameUI.setTab('manage');return good('已打开匿名台账。');}
    if(go==='partner')return openPartner();
    if(go==='marriage'){window.M3Marriage?.open?.(window.GameUI);return good('已打开婚姻与隐情。');}
    if(go==='category'){setTab('category');return good('已切到分类页。');}
    if(go==='radio'){window.GameUI.manageSubTab='radio';window.GameUI.setTab('manage');return good('已打开八卦电台。');}
    if(go==='pact'){setGroup('people');setTab('partner');return good('已切到伴侣页。');}
    if(go==='round'){setTab('round');return good('已切到回合页。');}
    if(go==='shop'){window.N2Street?.open?.(window.GameUI);return good('已打开商业街。');}
    return bad('没有这个去向。');
  }
  function jumpShop(id){
    if(!visible())return bad('当前不能打开店面。');
    notePlace(id);
    window.N2Street?.openShop?.(window.GameUI,id);
    return good('已打开现有店面。确认仍在原流程。');
  }
  function relationBoard(){
    const a=actor();if(!a)return [];
    const neighbors=window.NeighborAffairs?.snapshot?.(E())?.threads||[];
    const mineN=(Array.isArray(neighbors)?neighbors:[]).filter(t=>t?.people?.some(p=>p.id===a.id));
    const companions=window.PrivateCompanion?.count?.(E(),a.id,{includeEnded:false})||0;
    const anon=window.AnonymousLedger?.countForPerson?.(E(),a.id);
    const outside=window.HouseholdRelations?.profileOutsideCases?.(E(),a.id)||[];
    const marriage=(S().marriages||[]).find(m=>m&&!E().isMarriageArchived?.(m)&&[m.male?.id,m.female?.id].includes(a.id));
    const visibleThird=marriage?(window.HouseholdRelations.getVisible?.(E(),marriage)||[]).filter(r=>r&&r.state!=='hidden').length:0;
    return [
      {id:'neighbors',label:'友邻',state:mineN.length?mineN.length+' 段 · '+(pausedFor(a.id)?'处理期':'可社交'):'暂无',go:'neighbors'},
      {id:'companion',label:'私密伴侣',state:companions?companions+' 段':'暂无',go:'private-companion'},
      {id:'anonymous',label:'匿名台账',state:Number.isSafeInteger(anon)?anon+' 次':'未登记',go:'anonymous'},
      {id:'outside',label:'公开第三方',state:marriage?visibleThird+' / 3':'当前无婚姻',go:'outside'},
      {id:'open',label:'开放意愿',state:window.HouseholdRelations?.openModes?.[window.HouseholdRelations.openMode?.(a)]||'按规则',go:'settings'},
      {id:'family',label:'家庭协商',state:marriage&&window.MarriageReconciliation?.pending?.(E(),marriage)?'待协商':'无待协商',go:'marriage'}
    ];
  }
  function scheduleRows(){
    const periods=[0,1,2];
    const current=S().period;
    return periods.map(period=>{
      const night=period===2;
      return {
        period,label:periodNames[period],current:period===current,
        club:night?'夜店可入场':'夜店关闭',
        neon:night?'夜市可互选':'夜市仅普通往来',
        theatre:night?'夜店剧场开放':'夜店剧场关闭',
        tea:period===2?'茶馆可晚间预约':'茶馆普通往来',
        main:period===current?(mainToday()?.kind?mainKinds[mainToday().kind]:'主事件未用'):'按时段再看'
      };
    });
  }
  function lifeGoal(){
    const a=actor();if(!a)return null;
    const plan=N().profile(a.id).m3LifePlan;
    const active=plan?.active;
    if(!active)return {label:'当前没有进行中的生活目标',adult:false};
    const adult=active.lane==='beauty';
    return {label:(adult?'成人向路线':'普通路线')+' · 第 '+active.start+'–'+active.end+' 天',
      adult,claimed:Boolean(active.claimed),expired:S().day>active.end&&!active.claimed};
  }
  function jumpRelation(go){
    if(!visible())return bad('当前不能打开关系页。');
    if(go==='settings'){window.N2?.settings?.(window.GameUI);return good('已打开个人设置。红娘不能代改意愿。');}
    if(go==='marriage'){window.M3Marriage?.open?.(window.GameUI);return good('已打开婚姻与隐情。');}
    window.GameUI.manageSubTab=go;window.GameUI.setTab('manage');
    return good('已打开现有关系页。');
  }
  function openLifePlan(){
    if(!visible())return bad('当前不能打开生活目标。');
    stamp(actor().id,'life-note');
    window.M3LifePlan?.open?.(window.GameUI);
    return good('已打开现有生活目标。成人向路线仍须开关打开。');
  }
  function ledgerWeek(){
    const a=actor();if(!a)return [];
    const neighbors=window.NeighborAffairs?.snapshot?.(E())?.threads||[];
    const companions=window.PrivateCompanion?.snapshot?.(E(),a.id)?.threads||window.PrivateCompanion?.snapshot?.(E())?.threads||[];
    const rows=[];
    for(const t of Array.isArray(neighbors)?neighbors:[]){
      if(!t?.people?.some(p=>p.id===a.id))continue;
      const state=t.status==='ended'?'已结束':pausedFor(a.id)?'本周处理期':(t.affection||0)<70?'本周可社交':'本周待确认';
      rows.push({kind:'友邻',label:(t.people||[]).map(p=>p.name).join(' · '),state,score:t.affection||0});
    }
    for(const t of Array.isArray(companions)?companions:[]){
      const linked=(window.PrivateCompanion?.linked?.(E(),a.id)||[]).find(x=>x.thread?.id===t.id);
      rows.push({kind:'私密伴侣',label:t.id||'台账',state:pausedFor(a.id)?'本周处理期':'本周可社交',score:Math.max(Number(linked?.value)||0,Number(t.affinity)||0,Number(t.affection)||0)});
    }
    return rows;
  }
  function weekPlan(){
    const a=actor();if(!a)return [];
    const rec=read(a.id),board=partnerBoard();
    return [
      {id:'talk',label:'伴侣谈心',done:Boolean(board&&!board.none&&board.talked)},
      {id:'ordinary',label:'至少一处普通往来',done:Object.values(rec.ordinary||{}).some(d=>d===S().day)},
      {id:'main',label:'今日主事件',done:Boolean(mainToday(a.id))},
      {id:'after',label:'事后选择',done:Boolean(rec.aftermath&&rec.aftermath.pending===false&&rec.aftermath.day===S().day)},
      {id:'letter',label:'来信五日窗',done:letterRows().every(r=>r.left>0)||count(rec.lettersHandled)>0},
      {id:'pause',label:'处理期',done:pausedFor(a.id)}
    ];
  }
  function familiarityMap(){
    const a=actor();if(!a)return [];
    const counts=streetCounts(a.id);
    return Object.keys(window.GAME_CONFIG.SCENES||{}).map(id=>{
      const row=counts[id]||{};
      return {id,name:window.GAME_CONFIG.SCENES[id].shortName||id,social:count(row.social),duo:count(row.duo),group:count(row.group)};
    });
  }
  function savePref(k,value){
    const a=actor();
    if(!visible(a)||N().selectedId()!==a.id)return bad('请以本人身份修改意愿。');
    if(!prefKeys.some(([id])=>id===k))return bad('没有这项意愿。');
    return transact(()=>{
      const copies=window.FamilyLife?.roster?.(E())?.get(a.id)||[a];
      for(const q of copies){if(value==='')delete q[k];else q[k]=value==='yes';}
      return good('已更新本人意愿。这不是对某一次活动的同意。');
    });
  }
  function applyWillPreset(mode){
    const a=actor();
    if(!visible(a)||N().selectedId()!==a.id)return bad('请以本人身份修改意愿。');
    const partnerOnly=new Set(['n2TalkPreference','n2FollowupPreference','n2OutingPreference','n2VisitPreference','n2GiftPreference','n2RepairPreference','privateDailyIntimacyPreference','privateDailyTalkPreference','n2RelationshipPreference']);
    const socialOnly=new Set(['n2TalkPreference','n2FollowupPreference','n2OutingPreference','n2VisitPreference','n2GiftPreference','n2RepairPreference','privateDailyTalkPreference']);
    if(!['open','partner','social','reset'].includes(mode))return bad('没有这套意愿方案。');
    return transact(()=>{
      const copies=window.FamilyLife?.roster?.(E())?.get(a.id)||[a];
      for(const q of copies){
        for(const [k] of prefKeys){
          if(mode==='reset')delete q[k];
          else if(mode==='open')q[k]=true;
          else if(mode==='partner')q[k]=partnerOnly.has(k);
          else q[k]=socialOnly.has(k);
        }
      }
      const names={open:'全开畅玩',partner:'仅伴侣与谈心',social:'温和社交',reset:'恢复默认'};
      return good('已应用「'+names[mode]+'」意愿方案（仅设本人开关，具体活动仍须逐次确认）。');
    });
  }
  function goScene(id){
    if(!visible()||!window.GAME_CONFIG.SCENES?.[id])return bad('当前不能前往该场所。');
    const result=window.N2Town?.travel?.(id);
    if(result?.ok!==false){window.GameUI.closeModal();window.GameUI.switchWorldView?.('scene',id);window.GameUI.renderAll();}
    return result?.ok===false?result:good('已前往该场所。确认仍在原入口完成。');
  }
  function openPartner(){
    if(!visible())return bad('当前不能打开伴侣安排。');
    if(window.M3PartnerInvites?.open)window.M3PartnerInvites.open(window.GameUI);
    else window.M3Marriage?.open?.(window.GameUI);
    return good('已打开现有伴侣安排，仍需双方确认。');
  }
  function openSafeTable(){
    const a=actor();
    if(!visible(a))return bad('只交流桌仅对满 18 岁且已开启成人剧情的本人开放。');
    const block=guardMain(a,'anonymous');
    if(block)return bad(block);
    safeTable=true;
    window.GameUI.closeModal?.();
    window.GameUI.manageSubTab='anonymous';
    window.GameUI.setTab('manage');
    return good('已进入只交流桌。本桌只接受安全交流档，仍需每人当场确认。');
  }
  function clearSafeTable(){safeTable=false;}
  function safeTableOn(){return safeTable===true&&visible();}
  function guardAnonymous(mode){
    if(!safeTableOn())return '';
    if(mode==='safe'||mode==='paid_safe')return '';
    return '只交流桌不进入更高安排。请改选安全交流，或先离开本桌。';
  }
  function noteAnonymous(ok,stopped){
    const a=actor();if(!applies(a))return;
    if(safeTableOn()&&(ok||stopped))stamp(a.id,'safe-table');
    if(ok)noteMain(a,'anonymous');
    if(stopped)clearSafeTable();
  }
  function radioFollow(choice){
    const a=actor();
    if(!visible(a))return bad('当前不能记录电台处理。');
    if(!['talk','pause','public'].includes(choice))return bad('请选择一种处理。');
    return transact(()=>{
      const r=edit(a.id);r.radio={day:S().day,choice};
      if(choice==='pause'){r.pauseUntil=S().day+6;stamp(a.id,'pause-week');}
      stamp(a.id,'radio-handle');
      return good(choice==='talk'?'已记下：去协商。':choice==='pause'?'已记下：本周暂停新的安排，只保留谈心。':'已记下：按公开关系继续。');
    });
  }
  function careerNote(setting){
    const a=actor();
    if(!visible(a))return bad('当前不能处理职业披露。');
    const ctx=window.CareerDisclosure?.profileContext?.(E(),a.id);
    if(!ctx?.actor||!ctx?.peer)return bad('当前没有可处理的伴侣或相亲对象。');
    if(ctx.actor.id!==a.id)return bad('请以本人身份处理职业披露。');
    if(!ageOk(ctx.actor)||!ageOk(ctx.peer))return bad('职业披露页只处理双方都满 18 岁的对象。');
    const out=window.CareerDisclosure.set(E(),a.id,ctx.peer.id,setting);
    if(out?.ok)stamp(a.id,'career-note');
    return out||bad('当前无法记录。');
  }
  function chooseAftermath(choice){
    const a=actor();
    if(!visible(a))return bad('当前不能记录事后选择。');
    if(!Object.hasOwn(aftermathChoices,choice))return bad('请选择一项事后安排。');
    const rec=read(a.id);
    if(!rec.aftermath?.pending)return bad('当前没有待处理的事后选择。');
    return transact(()=>{
      const r=edit(a.id);
      r.aftermath={...r.aftermath,pending:false,choice,choiceDay:S().day};
      r.aftermathCount=count(r.aftermathCount)+1;
      if(choice==='pause'){r.pauseUntil=S().day+6;stamp(a.id,'pause-week');}
      if(r.aftermathCount>=3)stamp(a.id,'aftermath-three');
      return good('已记下事后选择：'+aftermathChoices[choice]+'。');
    });
  }
  function startPause(){
    const a=actor();
    if(!visible(a))return bad('当前不能开始处理期。');
    return transact(()=>{
      const r=edit(a.id);r.pauseUntil=S().day+6;stamp(a.id,'pause-week');
      return good('已进入一周处理期。这期间只保留谈心和普通往来。');
    });
  }
  function noteTrial(){
    const a=actor();
    if(!visible(a))return bad('当前不能记录试行。');
    return transact(()=>{stamp(a.id,'open-trial');return good('已记下一次开放试行观察。');});
  }
  function claimStamp(id){
    const a=actor();
    if(!visible(a))return bad('当前不能领取收集。');
    const row=stamps.find(s=>s.id===id);if(!row)return bad('没有这项收集。');
    if(!read(a.id).stamps?.[id])return bad('尚未达成。');
    if(read(a.id).claimed?.[id])return bad('已经领取。');
    return transact(()=>{
      if(!N().credit(row.pay,a.id,{source:'personal',ledger:'night75'}))return bad('个人钱包无法收款。');
      const r=edit(a.id);if(!obj(r.claimed))r.claimed={};r.claimed[id]=S().day;
      return good('已领取收集奖励 ¥'+row.pay+'。');
    });
  }
  function claimAll(){
    const a=actor();
    if(!visible(a))return bad('当前不能领取收集。');
    const rows=stamps.filter(s=>read(a.id).stamps?.[s.id]&&!read(a.id).claimed?.[s.id]),pay=rows.reduce((n,s)=>n+s.pay,0);
    if(!rows.length)return bad('当前没有可领取的收集。');
    return transact(()=>{
      if(!N().credit(pay,a.id,{source:'personal',ledger:'night75'}))return bad('个人钱包无法收款。');
      const r=edit(a.id);if(!obj(r.claimed))r.claimed={};
      for(const s of rows)r.claimed[s.id]=S().day;
      return good('已领取 '+rows.length+' 项收集奖励，共 ¥'+pay+'。');
    });
  }
  function refreshDerived(){
    const a=actor();if(!visible(a))return;
    const board=partnerBoard();
    if(board&&!board.none&&(board.talked||board.outingUsed||board.space>0))stamp(a.id,'partner-week');
    if(count(read(a.id).lettersHandled)>0)stamp(a.id,'letter-window');
    const threads=window.NeighborAffairs?.snapshot?.(E())?.threads||[];
    if((Array.isArray(threads)?threads:[]).some(t=>t&&(t.affection||0)<70&&(t.affection||0)>0))stamp(a.id,'neighbor-week');
    if(read(a.id).companionSocial===true)stamp(a.id,'companion-social');
    const books=bookingRows(a.id);
    if(books.some(r=>r.status==='met'||r.status==='closed'))stamp(a.id,'book-meet');
    const ordinary=streetCounts(a.id);
    const n=Object.values(ordinary).filter(row=>count(row?.social)>0).length;
    if(n>=6)stamp(a.id,'ordinary-six');
    if(n>=12)stamp(a.id,'ordinary-twelve');
  }
  function noteLetter(){
    const a=actor();
    const id=a?.id||null;
    if(id&&applies(a)){
      const r=edit(id);r.lettersHandled=count(r.lettersHandled)+1;
      stamp(id,'letter-window');
      return;
    }
    if(!officeVisible())return;
    const s=S();if(!obj(s.a5AdultDesk))s.a5AdultDesk={};
    s.a5AdultDesk.officeLetters=count(s.a5AdultDesk.officeLetters)+1;
  }
  function noteCompanionSocial(){
    const a=actor();if(!applies(a))return;
    const r=edit(a.id);r.companionSocial=true;stamp(a.id,'companion-social');
  }
  function noteNeighborSocial(){
    const a=actor();if(!applies(a))return;
    stamp(a.id,'neighbor-week');
  }
  function roundGroupForDesk(){
    if(activeGroup==='interact')return 'interact';
    if(activeGroup==='place')return 'venue';
    if(activeGroup==='people')return 'people';
    if(activeGroup==='after')return 'after';
    return 'meet';
  }
  // 未结束回合回到它原来的分组，取消后也不会落到场所列表。
  function openRoundPlace(cur=window.A5PlayRounds?.openRound?.()){
    if(!cur)return null;
    if(cur.kind==='meet')return {group:'meet',round:'meet'};
    if(cur.kind==='interact')return {group:'interact',round:'interact'};
    if(cur.kind==='practice')return {group:'place',round:'practice'};
    if(window.A5PlayRounds?.venues?.[cur.kind])return {group:'place',round:'venue'};
    if(cur.kind==='pact'||cur.kind==='cosplay'||cur.kind==='online')return {group:'after',round:'pact'};
    return {group:'after',round:'after'};
  }
  // 切到未结束回合所在的分组，总览与街景入口共用。
  function showOpenRound(){
    const place=openRoundPlace();
    if(!place){setTab('round');return;}
    activeGroup=place.group;
    activeTab='round';
    window.A5PlayRounds?.setRoundGroup?.(place.round);
  }
  function setTab(id){
    if(id==='places'||id==='play'||id==='venue')id='tonight';
    if(!tabs.some(([k])=>k===id))return;
    activeTab=id;
    if(['home','will','week','schedule','goal','ledger'].includes(id))activeGroup='daily';
    else{
      const current=groups.find(([key])=>key===activeGroup);
      if(id==='round'&&activeGroup==='after')activeGroup='after';
      else if(!current||!current[2].includes(id)){
        const place=id==='round'?openRoundPlace():null;
        if(place)activeGroup=place.group;
        else activeGroup=tabGroup[id]||activeGroup||'daily';
      }
    }
    if(id==='collect'&&!collectSeen){
      const rec=read();
      const canClaim=stamps.some(s=>rec.stamps?.[s.id]&&!rec.claimed?.[s.id]);
      collectFilter=canClaim?'claimable':'open';
      collectPage=0;
      collectSeen=true;
    }
    if(id==='round'){
      const place=openRoundPlace();
      window.A5PlayRounds?.setRoundGroup?.(place?place.round:roundGroupForDesk());
    }
  }
  function setGroup(id){
    const row=groups.find(([key])=>key===id);
    if(!row){activeGroup='daily';activeTab='home';return;}
    activeGroup=id;
    activeTab=row[2][0];
    if(id==='meet'){activeTab='round';window.A5PlayRounds?.setRoundGroup?.('meet');}
    if(id==='interact'){activeTab='round';window.A5PlayRounds?.setRoundGroup?.('interact');}
    if(id==='people'){activeTab='round';window.A5PlayRounds?.setRoundGroup?.('people');}
    if(id==='place')window.A5PlayRounds?.setRoundGroup?.('');
  }
  function tabNav(){
    if(!activeGroup){activeGroup='daily';activeTab='home';}
    const hints={daily:'今天能玩什么',meet:'私约和其他约法',interact:'聊天、聚会和比赛',place:'今晚场所',people:'对象和分类',after:'事后和收集'};
    const groupBar=`<div class="a5-group-nav">${groups.map(([id,label])=>
      `<button type="button" class="${activeGroup===id?'btn-primary':'btn-subtle'}" data-a5-group="${id}"><strong>${label}</strong><small>${esc(hints[id]||'')}</small></button>`).join('')}</div>`;
    const row=groups.find(([id])=>id===activeGroup);
    const dailyExtra=activeGroup==='daily'&&['schedule','goal','ledger','week'].includes(activeTab)?[activeTab]:[];
    const inner=[...(row?.[2]||[]),...dailyExtra].map(id=>{
      const tab=tabs.find(([key])=>key===id);
      if(!tab)return null;
      if(id==='round'&&activeGroup==='people')return ['round','对象'];
      return tab;
    }).filter(Boolean);
    if(inner.length<=1)return groupBar;
    const cols=inner.length>=4?4:inner.length;
    return `${groupBar}<div class="a5-tabs a5-tabs-${cols}">${inner.map(([id,label])=>
      `<button type="button" class="${activeTab===id?'btn-primary':'btn-subtle'}" data-a5-tab="${id}">${label}</button>`).join('')}</div>`;
  }
  function renderHome(a,rec,used,board){
    const meetDone=id=>rec.meets?.[id]===S().day;
    const openVenues=Object.keys(window.A5PlayRounds?.venues||{}).filter(id=>{const v=window.A5PlayRounds.venues[id];return (v.period==null||v.period===S().period)&&rec.rounds?.[id]!==S().day;}).length;
    const plays=[
      ['private','约','私约','选场所、分类和对象，确认前先看预计。',meetDone('private')?'今日已处理':'可进入'],
      ['interact','聊','互动','聊天、同行、聚会或比赛，可中途停下。','可进入'],
      ['venue','场','场所回合','只停留、交谈，或按分类进行。',openVenues+' 处可进'],
      ['practice','练','分类练习','独自练习，或约人确认。','可进入'],
      ['people','人','先看对象','先看头像和资料，再决定约谁。','可进入']
    ];
    const paused=pausedFor(a.id);
    const energy=Math.max(0,Number(N().getEnergy?.(a.id))||0),st=rec.stats||{};
    const tiles=[['安排次数',st.times],['对象人次',st.people],['分类次数',st.categoryTimes],['经验指数',st.exp]];
    const next=window.A5PlayRounds?.openRound?.();
    const due=window.A5PlayRounds?.pendingFollow?.()||[];
    return `<section class="a5-hero" aria-label="今日状态">
        <div class="a5-hero-top"><strong>${esc(a.name)}</strong><span>${esc(periodNames[S().period]||'')}</span></div>
        <div class="a5-meter"><span>精力</span><i role="presentation"><b style="width:${Math.min(100,energy)}%"></b></i><strong>${energy}</strong></div>
        <div class="a5-status"><span>主事件 ${used?esc(mainKinds[used.kind]||used.kind):'尚未使用'}</span><span>酒店 ${esc(hotelState())}</span></div>
        <dl class="a5-tiles">${tiles.map(([k,v])=>`<div><dt>${k}</dt><dd>${count(Number(v))}</dd></div>`).join('')}</dl>
      </section>
      ${next?'<button type="button" class="btn-primary a5-resume" data-a5-resume>继续未完成的回合</button>':''}
      ${!next&&due.length?`<button type="button" class="btn-primary a5-resume" data-a5-follow-home>处理 ${due.length} 条到期待续</button>`:''}
      ${window.A5Pact?.due().length?'<button type="button" class="btn-primary a5-resume" data-a5-pact-home>今天有 '+window.A5Pact.due().length+' 项伴侣约定可以做</button>':''}
      ${rec.aftermath?.pending?'<button type="button" class="btn-primary a5-resume" data-a5-after-home>去做事后选择</button>':''}
      <p class="item-desc">对方可以拒绝，你也可以取消。${paused?'本周处于处理期，只保留谈心。':''}</p>
      <div class="a5-play-grid a5-home-grid">${plays.map(([id,seal,title,how,state])=>`<article class="a5-play-card">
        <div class="a5-card-head"><i class="a5-seal" aria-hidden="true">${seal}</i><div><strong>${title}</strong><small>${state}</small></div></div><p>${how}</p>
        <button type="button" class="btn-subtle" data-a5-enter="${id}" ${next||(paused&&id!=='interact')||(id==='private'&&meetDone('private'))?'disabled':''}>${id==='private'&&meetDone('private')?'今日已处理':'进入'+title}</button>
      </article>`).join('')}</div>
      <button type="button" class="a5m-link" data-a5-moments><i class="a5-seal" aria-hidden="true">夜</i><span><strong>夜话与邂逅</strong><small>情侣互动、小游戏、剧情，或认识一位陌生人</small></span></button>
      ${(()=>{
        const freeOn=Boolean(window.A5Free?.config?.(E())?.on);
        const moodPending=Boolean(window.A5Mood?.available?.()&&!window.A5Mood?.today?.()?.pick);
        const quick=[
          window.A5NightGather?.available?.()&&['gather','夜聚','多人场景',false],
          window.A5Free?.available?.()&&['free','自由之夜',freeOn?'运行中':'自由安排',freeOn],
          window.A5FreePlay?.available?.()&&['freeplay','自由场','匿名安全桌',false],
          window.A5Mood?.available?.()&&['mood','今日心情',moodPending?'待回应':'伴侣默契',moodPending]
        ].filter(Boolean);
        return quick.length?`<div class="a5-night-strip" aria-label="夜场快捷直达">${quick.map(([id,name,sub,live])=>`<button type="button" class="a5-night-btn${live?' is-live':''}" data-a5-desk-open="${id}"><strong>${name}</strong><small>${sub}</small></button>`).join('')}</div>`:'';
      })()}
      ${rec.lastSettle?.reviewPending?'<div class="county-choices"><button type="button" class="btn-subtle" data-a5-review-start>复盘上次安排</button></div>':''}
      ${board&&!board.none?`<p class="item-desc">现任：${esc(board.other?.name||'未登记')} · 留白 ${board.space||0} 天</p>`:''}
      ${(()=>{const wp=weekPlan(),wpDone=wp.filter(row=>row.done).length,wpPct=Math.round(wpDone/Math.max(1,wp.length)*100);return `<details class="a5-week-fold"><summary>本周清单 · ${wpDone} / ${wp.length} (${wpPct}%)</summary>
        <i class="a5-goal-bar"><b style="width:${wpPct}%"></b></i>
        <div class="a5-list">${wp.map(row=>`<div class="a5-row"><span>${esc(row.label)}</span><strong>${row.done?'已完成':'待完成'}</strong></div>`).join('')}</div>
        <div class="county-choices">
          <button type="button" class="btn-subtle" data-a5-pause>开始一周处理期</button>
          <button type="button" class="btn-subtle" data-a5-trial>记下开放试行观察</button>
        </div>
      </details>`;})()}
      <div class="county-choices">
        <button type="button" class="btn-subtle" data-a5-tab="schedule">日程</button>
        <button type="button" class="btn-subtle" data-a5-tab="goal">目标</button>
        <button type="button" class="btn-subtle" data-a5-tab="ledger">台账</button>
        <button type="button" class="btn-subtle" data-a5-open-stats>查看次数统计</button>
      </div>`;
  }
  function renderWill(a){
    const yesCount=prefKeys.filter(([k])=>a[k]===true).length,noCount=prefKeys.filter(([k])=>a[k]===false).length;
    return `<p class="item-desc">只显示你自己的开关（已设愿意 ${yesCount} 项 · 不接受 ${noCount} 项）。改一项立刻生效，红娘不能代改。</p>
      <div class="a5-free-presets" aria-label="一键意愿方案">
        <button type="button" class="btn-subtle" data-a5-will-preset="open"><strong>全开畅玩</strong><small>14 项全部愿意考虑</small></button>
        <button type="button" class="btn-subtle" data-a5-will-preset="partner"><strong>仅伴侣与谈心</strong><small>关闭友邻/私密/匿名</small></button>
        <button type="button" class="btn-subtle" data-a5-will-preset="social"><strong>温和社交</strong><small>仅保留日常与谈心</small></button>
      </div>
      <div class="a5g-quick" style="margin-bottom:8px"><button type="button" class="btn-subtle" data-a5-will-preset="reset">全部恢复默认</button></div>
      <div class="a5-will-grid">${prefKeys.map(([k,label])=>`<label class="n2-label">${esc(label)}
        <select data-a5-pref="${k}"><option value="" ${a[k]!==true&&a[k]!==false?'selected':''}>保持默认</option>
        <option value="yes" ${a[k]===true?'selected':''}>愿意考虑</option>
        <option value="no" ${a[k]===false?'selected':''}>不接受</option></select>
        ${a[k]===true||a[k]===false?`<small>${esc(prefLabel(a,k))}</small>`:''}</label>`).join('')}</div>
      <details class="a5-week-fold"><summary>冲动状态</summary>
        <p class="item-desc">这是本人可选的状态记录，不是必须完成的安排。你可以不记，也可以随时结束。</p>
        <button type="button" class="btn-subtle" data-a5-urge-on>记下今日冲动状态</button>
      </details>`;
  }
  function tonightRank(id){
    const state=venueState(id).state;
    if(state==='本时段关闭')return 3;
    if(state==='本时段仅普通往来')return 2;
    if(state==='今日可提出安排'||state==='今日可普通往来')return 0;
    return 1;
  }
  function tonightSceneIds(){
    const ids=Object.keys(window.GAME_CONFIG.SCENES||{});
    const featured=[],rest=[],closed=[];
    for(const id of ids){
      const sc=window.GAME_CONFIG.SCENES[id]||{};
      const state=venueState(id).state;
      if(state==='本时段关闭'){closed.push(id);continue;}
      const hot=sc.adultOnly||state!=='今日可普通往来';
      (hot?featured:rest).push(id);
    }
    featured.sort((a,b)=>tonightRank(a)-tonightRank(b));
    return {featured,rest,closed};
  }
  function sceneCards(ids){
    return `<div class="a5-entry-grid">${ids.map(id=>{const v=venueState(id);const closed=v.state==='本时段关闭';return `<article class="a5-play-card${closed?' is-disabled':''}"><strong>${esc(v.name)}</strong><small>${esc(v.state)}</small><p>${esc(v.reason)}</p>
        <button type="button" class="btn-subtle" data-a5-go="${esc(id)}" ${closed?'disabled':''}>${closed?esc(v.reason):'前往'}</button></article>`;}).join('')}</div>`;
  }
  function renderTonight(){
    stamp(actor().id,'place-hub');
    stamp(actor().id,'play-hub');
    if(S().period===2)stamp(actor().id,'night-route');
    const {featured,rest,closed}=tonightSceneIds();
    const loops=playLoops().filter(row=>!['meets','cosplay','online','urge','interact','pact','category'].includes(row.id));
    return `<p class="item-desc">当前${esc(periodNames[S().period]||'')}。先看本时段能安排的场所。点场所只跳转，不在本页确认。</p>
      <div class="a5-status"><span>夜店 ${esc(ticketState())}</span><span>澡堂 ${esc(bathState())}</span><span>酒店 ${esc(hotelState())}</span><span>茶馆 ${esc(teaState())}</span></div>
      ${featured.length?sceneCards(featured):'<p class="item-desc">当前没有需要单独标出的场所。</p>'}
      ${closed.length?`<details class="a5-week-fold"><summary>本时段未开放 · ${closed.length} 处</summary>${sceneCards(closed)}</details>`:''}
      ${rest.length?`<details class="a5-week-fold"><summary>其他街区 · ${rest.length} 处</summary>${sceneCards(rest)}</details>`:''}
      <details class="a5-week-fold"><summary>玩法状态 · ${loops.length} 项</summary>
        <div class="a5-list">${loops.map(r=>`<div class="a5-row"><span>${esc(r.label)} · ${esc(r.state)}</span>
          <button type="button" class="btn-subtle" data-a5-play="${esc(r.go)}">前往</button></div>`).join('')}</div>
      </details>
      <details class="a5-week-fold"><summary>街区熟悉度 · ${familiarityMap().length} 处</summary>
        <div class="a5-list">${familiarityMap().map(r=>`<div class="a5-row"><span>${esc(r.name)} · 普通 ${r.social} · 双人 ${r.duo} · 夜场 ${r.group}</span></div>`).join('')}</div>
      </details>`;
  }
  function renderShops(){
    const shops=shopCards();
    return `<p class="item-desc">商业街店面。点打开只跳转，确认仍在原流程。</p>
      <div class="a5-list">${shops.map(s=>`<div class="a5-row"><span>${esc(s.label)} · ${esc(s.state)}</span>
        <button type="button" class="btn-subtle" data-a5-shop="${esc(s.id)}">打开</button></div>`).join('')}</div>
      <div class="county-choices"><button type="button" class="btn-subtle" data-a5-play="shop">打开商业街总览</button></div>`;
  }
  function renderWeek(){
    return `<div class="a5-list">${weekPlan().map(row=>`<div class="a5-row"><span>${esc(row.label)}</span><strong>${row.done?'已完成':'待完成'}</strong></div>`).join('')}</div>
      <p class="item-desc">普通往来、谈心和来信不占用今日主事件。主事件一天只完成一类。</p>`;
  }
  function renderPartner(board){
    if(!board||board.none)return '<p class="item-desc">当前没有现任交往或婚姻。</p>';
    const p=board.other,pair=board.pair,wish=window.A5FreePlay?.available?.()&&window.A5FreePlay.free?.(p);
    return `<div class="a5-mate">${window.A5Free?.face?.(p)||''}<div><strong>${esc(p?.name||'未登记')}</strong><small>${board.married?'配偶 · 满意度 '+count(Number(pair?.satisfaction)):'交往中 · 好感 '+count(Number(pair?.affection))} / 100</small></div></div>
      <div class="a5-status"><span>今日谈心 ${board.talked?'已完成':'未完成'}</span><span>本周约会加成 ${board.outingUsed?'已用':'未用'}</span><span>${board.space?'暂停亲密安排，还剩 '+board.space+' 天':'亲密安排照常'}</span></div>
      <div class="county-choices"><button type="button" class="btn-subtle" data-a5-partner>谈心与约会</button>${wish?'<button type="button" class="btn-subtle" data-a5-wish>一起写愿望清单</button>':''}</div>
      ${window.A5Pact?.panel(esc)||''}
      ${(()=>{const s=spouseBoard();if(!s)return '';
        const modes=window.SpouseIntimacy?.modes||{};
        return `<p class="item-desc">夫妻安排：${esc(s.reason|| (s.canAct?'双方当前可确认':'有一方尚未就绪'))} · 满意度 ${s.satisfaction} · 契合 ${s.compatibility}</p>
        <p class="item-desc">现有档位：${Object.values(modes).map(m=>esc(m.label)).join('、')||'沿用原婚姻页'}</p>`;})()}`;
  }
  function renderRelation(){
    stamp(actor().id,'relation-board');
    const rows=relationBoard();
    return `<p class="item-desc">只显示你自己的关系状态。隐藏关系仍等曝光后才出现。红娘不能代为同意。</p>
      <div class="a5-list">${rows.map(r=>`<div class="a5-row"><span>${esc(r.label)} · ${esc(r.state)}</span>
        <button type="button" class="btn-subtle" data-a5-rel="${esc(r.go)}">打开</button></div>`).join('')}</div>`;
  }
  function dailyBack(){
    return `<div class="county-choices"><button type="button" class="btn-subtle" data-a5-tab="home">返回总览</button></div>`;
  }
  function renderSchedule(){
    stamp(actor().id,'schedule-board');
    return `${dailyBack()}<p class="item-desc">按上午、下午、晚上列出成人相关时段。点今晚可跳转场所。</p>
      <div class="a5-list">${scheduleRows().map(r=>`<div class="a5-row"><span>${esc(r.label)}${r.current?' · 当前':''} · ${esc(r.club)} · ${esc(r.neon)} · ${esc(r.theatre)} · ${esc(r.tea)} · ${esc(r.main)}</span></div>`).join('')}</div>
      <p class="item-desc">精力 ${N().getEnergy?.(actor().id)??'-'} · ${N().isNearDeath?.(actor().id)?'精力濒死':'可行动'} · ${pausedFor()?'本周处理期':'可安排主事件'}</p>`;
  }
  function renderGoal(){
    const goal=lifeGoal();
    stamp(actor().id,'life-note');
    return `${dailyBack()}<p class="item-desc">生活目标沿用现有七日窗口。这里不展示过程细目。</p>
      <p class="item-desc">${esc(goal?.label||'当前无法读取生活目标')}${goal?.claimed?' · 已领取':''}${goal?.expired?' · 已过期':''}</p>
      <button type="button" class="btn-subtle" data-a5-goal>打开现有生活目标</button>`;
  }
  function renderLedger(){
    const rows=ledgerWeek();
    return `${dailyBack()}${rows.length?`<div class="a5-list">${rows.map(r=>`<div class="a5-row"><span>${esc(r.kind)} · ${esc(r.label)} · ${esc(r.state)} · ${r.score}</span></div>`).join('')}</div>`:'<p class="item-desc">当前没有可显示的台账周状态。</p>'}
      <div class="county-choices"><button type="button" class="btn-subtle" data-a5-safe>进入只交流桌</button></div>
      <p class="item-desc">友邻好感未满 70、私密伴侣社交好感未满 60 时，先走日常社交。</p>`;
  }
  function renderCategory(){
    const rows=categoryRows(),train=trainingStatus();
    const accepted=rows.filter(r=>r.accepted).length,preferred=rows.filter(r=>r.preferred).length;
    stamp(actor().id,'category-board');
    if(train.length)stamp(actor().id,'category-train');
    return `<p class="item-desc">沿用现有分类系统：接受范围、偏好、分类经验和怡红院培训。改这里不等于当次同意。</p>
      <p class="item-desc a5-cat-note" data-a5-cat-note role="status">已接受 ${accepted} / ${rows.length} · 偏好 ${preferred} · 在学 ${train.length} / 3 · 勾选后自动保存</p>
      <div class="county-choices">
        <button type="button" class="btn-subtle" data-a5-school>打开分类培训</button>
        <button type="button" class="btn-subtle" data-a5-profile>打开本人档案</button>
      </div>
      ${(()=>{
        const cards=list=>`<div class="a5-cat-grid">${list.map(r=>`<article class="a5-cat-card">
        <span><strong>${esc(r.label)}</strong><small>经验 ${r.level}/100${r.learned?' · 培训 +'+r.learned:''}${r.training?' · 在学':''}</small></span>
        <label class="a5-chip"><input type="checkbox" data-a5-accept value="${esc(r.id)}" ${r.accepted?'checked':''}> 接受</label>
        <label class="a5-chip"><input type="checkbox" data-a5-prefer value="${esc(r.id)}" ${r.preferred?'checked':''}> 偏好</label>
      </article>`).join('')}</div>`;
        const ordinary=rows.filter(r=>ordinaryCategoryKeys.includes(r.id));
        const special=rows.filter(r=>!ordinaryCategoryKeys.includes(r.id));
        return `<h3>普通分类</h3>${cards(ordinary)}<details class="a5-week-fold"><summary>特殊分类 · ${special.length} 项，已接受 ${special.filter(r=>r.accepted).length}</summary>${cards(special)}</details>`;
      })()}
      <h3>来信分类</h3>
      <div class="a5-list">${letterTopicCounts().map(r=>`<div class="a5-row"><span>${esc(r.label)}</span><strong>${r.count} 封</strong></div>`).join('')}</div>
      <h3>服装分类</h3>
      <p class="item-desc">${Object.values(window.M3Clothing?.kinds||{daily:'日常',style:'风格',adult:'成人'}).map(esc).join(' · ')}</p>
      <p class="item-desc">成人分类服装：${clothingStatus().length?clothingStatus().map(r=>esc(r.name)+(r.paused?'（暂停）':'（生效）')).join('、'):'当前没有装备中的成人分类'}</p>`;
  }
  function renderAfter(rec){
    const follow=`<div class="county-choices"><button type="button" class="btn-subtle" data-a5-after-round>后续、cosplay 与线上约</button></div>`;
    if(!rec.aftermath?.pending)return `${follow}<p class="item-desc">当前没有待处理的事后选择。${rec.aftermath?.choice?'上次：'+esc(aftermathChoices[rec.aftermath.choice]||rec.aftermath.choice):''}</p>`;
    return `${follow}<p class="item-desc">今日主事件：${esc(mainKinds[rec.aftermath.kind]||rec.aftermath.kind)}。请选一项，不新写过程。</p>
      <div class="county-choices">${Object.entries(aftermathChoices).map(([id,label])=>
        `<button type="button" class="btn-subtle" data-a5-after="${id}">${esc(label)}</button>`).join('')}</div>`;
  }
  function renderLetters(){
    const rows=letterRows();
    const topics=letterTopicCounts();
    if(!rows.length)return `<div class="a5-list">${topics.map(r=>`<div class="a5-row"><span>${esc(r.label)}</span><strong>0 封</strong></div>`).join('')}</div>
      <p class="item-desc">暂无待处理成人来信。可到县城来信处理或跳过。</p>`;
    return `<div class="a5-list">${topics.map(r=>`<div class="a5-row"><span>${esc(r.label)}</span><strong>${r.count} 封</strong></div>`).join('')}</div>
      <ul class="item-desc">${rows.map(row=>`<li>${esc(row.title)} · ${esc((window.CountyChronicle?.adultTopics||{})[row.topic]||'来信')} · ${row.left<=0?'今日到期':(row.soon?'即将过期 · ':'')+'剩 '+row.left+' 天'}${row.bothOk?'':' · 含不符合安排台条件的对象，安排台不扩展其入口'}</li>`).join('')}</ul>
      <p class="item-desc">过期未处理按跳过结算，不追加惩罚。</p>`;
  }
  function renderCareer(){
    return `<p class="item-desc">只处理当前对象。说明后不自动公开到街坊。</p>
      <div class="county-choices">
        <button type="button" class="btn-subtle" data-a5-career="disclosed">现在说明</button>
        <button type="button" class="btn-subtle" data-a5-career="hidden">暂不说明</button>
      </div>`;
  }
  function renderCollect(rec){
    const rows=stamps.map(s=>{
      const got=Boolean(rec.stamps?.[s.id]),claimed=Boolean(rec.claimed?.[s.id]);
      return {s,got,claimed};
    });
    const ready=rows.filter(row=>row.got&&!row.claimed),gotCount=rows.filter(row=>row.got).length,claimedCount=rows.filter(row=>row.claimed).length,openCount=rows.length-gotCount;
    const pct=rows.length?Math.round(gotCount*100/rows.length):0;
    const visibleRows=rows.filter(row=>collectFilter==='all'?true:collectFilter==='claimed'?row.claimed:collectFilter==='claimable'?row.got&&!row.claimed:!row.got);
    const pages=Math.max(1,Math.ceil(visibleRows.length/COLLECT_PAGE));
    if(collectPage>=pages)collectPage=pages-1;
    if(collectPage<0)collectPage=0;
    const pageRows=visibleRows.slice(collectPage*COLLECT_PAGE,collectPage*COLLECT_PAGE+COLLECT_PAGE);
    const filters=[['open','未达成 '+openCount],['claimable','可领取 '+ready.length],['claimed','已领取 '+claimedCount],['all','全部 '+rows.length]];
    const pager=pages>1?`<div class="a5-pick-pager"><button type="button" class="btn-subtle" data-a5-collect-page="-1" ${collectPage<=0?'disabled':''}>上一页</button><span>${collectPage+1}/${pages} 页 · 每页 ${COLLECT_PAGE} 项</span><button type="button" class="btn-subtle" data-a5-collect-page="1" ${collectPage+1>=pages?'disabled':''}>下一页</button></div>`:'';
    return `<div class="a5m-prog" style="margin-bottom:8px"><div class="a5m-prog-head"><span>成就收集 · 已达成 ${gotCount} / ${rows.length} 项</span><strong>${pct}%</strong></div><i role="presentation"><b style="width:${pct}%"></b></i></div>
      <div class="a5-tabs a5-tabs-4">${filters.map(([id,label])=>`<button type="button" class="${collectFilter===id?'btn-primary':'btn-subtle'}" data-a5-collect-filter="${id}">${label}</button>`).join('')}</div>
      <p class="item-desc">${visibleRows.length} / ${rows.length} 项</p>
      ${ready.length?`<button type="button" class="btn-primary a5-resume" data-a5-claim-all>一键领取 ${ready.length} 项 · ¥${ready.reduce((n,row)=>n+row.s.pay,0)}</button>`:''}
      ${pageRows.length?`<div class="a5-entry-grid">${pageRows.map(({s,got,claimed})=>`<article class="a5-play-card"><strong>${esc(s.label)}</strong><small>${got?'已达成':'未达成'} · ${esc(s.hint)}</small>
        <button type="button" class="btn-subtle" data-a5-claim="${s.id}" ${!got||claimed?'disabled':''}>${claimed?'已领取':'领取 ¥'+s.pay}</button></article>`).join('')}</div>${pager}`:`<p class="item-desc">${collectFilter==='claimable'?'当前没有可领取的收集。可改看未达成。':'这一栏暂时没有收集项。'}</p>`}`;
  }
  function render(root){
    if(!root)return;
    window.A5View?.sync();
    const a=actor();
    if(!a){root.innerHTML='<p class="item-desc">请先选择居民。</p>';return;}
    if(!adultsOn()){root.innerHTML='<p class="item-desc">开启成人关系与家庭剧情后，满 18 岁可使用安排台。</p>';return;}
    if(!ageOk(a)){root.innerHTML='<p class="item-desc">安排台只对满 18 岁、且不是在读中学生的角色开放。</p>';return;}
    refreshDerived();
    const rec=read(a.id),used=mainToday(a.id),board=partnerBoard();
    const body={home:()=>renderHome(a,rec,used,board),will:()=>renderWill(a),tonight:renderTonight,shops:renderShops,week:renderWeek,
      partner:()=>renderPartner(board),ledger:renderLedger,relation:renderRelation,venue:renderTonight,places:renderTonight,play:renderTonight,schedule:renderSchedule,category:renderCategory,after:()=>renderAfter(rec),
      round:()=>window.A5PlayRounds?.markup?.()||'<p class="item-desc">回合模块未加载。</p>',
      letter:renderLetters,career:renderCareer,goal:renderGoal,collect:()=>renderCollect(rec)}[activeTab]||(()=>renderHome(a,rec,used,board));
    if(!activeGroup){activeGroup='daily';activeTab='home';}
    root.innerHTML=`<section class="a5-desk" aria-label="成人安排台">
      <header class="a5-desk-head">
        <h2 class="section-heading">安排台 · 满 18 岁</h2>
        <p class="item-desc">由本人和对方各自确认，红娘不能代为同意。</p>
      </header>
      ${tabNav()}
      ${activeGroup==='after'&&activeTab==='round'?'<div class="county-choices"><button type="button" class="btn-subtle" data-a5-tab="after">返回事后</button></div>':''}
      ${body()}
      <p class="a5-feedback" id="a5DeskFeedback" role="status">${Date.now()-noteAt<8000?esc(lastNote):''}</p>
    </section>`;
    if(typeof root.querySelectorAll!=='function')return;
    window.A5View?.guard(root.querySelector('.a5-desk'),()=>visible());
    const feedback=msg=>{lastNote=msg||'';noteAt=Date.now();const el=root.querySelector('#a5DeskFeedback');if(el)el.textContent=lastNote;};
    const rerender=()=>render(root);
    root.querySelectorAll('[data-a5-group]').forEach(btn=>btn.onclick=()=>{lastNote='';setGroup(btn.dataset.a5Group);rerender();});
    root.querySelectorAll('[data-a5-collect-filter]').forEach(btn=>btn.onclick=()=>{collectFilter=btn.dataset.a5CollectFilter||'open';collectPage=0;collectSeen=true;rerender();});
    root.querySelectorAll('[data-a5-will-preset]').forEach(btn=>btn.onclick=()=>{const out=applyWillPreset(btn.dataset.a5WillPreset);feedback(out.msg);if(out.ok)rerender();});
    root.querySelector('[data-a5-after-round]')?.addEventListener('click',()=>{
      activeGroup='after';activeTab='round';window.A5PlayRounds?.setRoundGroup?.('after');rerender();
    });
    root.querySelector('[data-a5-urge-on]')?.addEventListener('click',()=>{
      const out=window.A5PlayRounds?.setUrge?.(true);feedback(out?.msg||'当前无法记下冲动状态。');if(out?.ok)rerender();
    });
    root.querySelectorAll('[data-a5-collect-page]').forEach(btn=>btn.onclick=()=>{collectPage+=Number(btn.dataset.a5CollectPage)||0;rerender();});
    root.querySelector('[data-a5-moments]')?.addEventListener('click',()=>window.M3AdultMoments.open());
    root.querySelector('[data-a5-resume]')?.addEventListener('click',()=>{showOpenRound();rerender();});
    root.querySelector('[data-a5-follow-home]')?.addEventListener('click',()=>{
      const out=window.A5PlayRounds?.startFollow?.();
      if(out?.ok)showOpenRound();
      else feedback(out?.msg||'当前没有到期的后续。');
      rerender();
    });
    root.querySelector('[data-a5-after-home]')?.addEventListener('click',()=>{setGroup('after');setTab('after');rerender();});
    root.querySelectorAll('[data-a5-enter]').forEach(btn=>btn.onclick=()=>{
      const id=btn.dataset.a5Enter;
      if(id==='private'){setGroup('meet');const out=window.A5PlayRounds?.startMeet?.('private');if(out&&!out.ok)feedback(out.msg);}
      else if(id==='interact')setGroup('interact');
      else if(id==='venue'){setGroup('place');setTab('round');window.A5PlayRounds?.setRoundGroup?.('venue');}
      else if(id==='practice'){setGroup('place');setTab('round');window.A5PlayRounds?.setRoundGroup?.('practice');}
      else if(id==='people'){setGroup('people');setTab('round');window.A5PlayRounds?.setRoundGroup?.('people');}
      rerender();
    });
    root.querySelectorAll('[data-a5-tab]').forEach(btn=>btn.onclick=()=>{lastNote='';setTab(btn.dataset.a5Tab);rerender();});
    window.A5PlayRounds?.bind?.(root,rerender);
    root.querySelectorAll('[data-a5-pref]').forEach(sel=>sel.onchange=()=>{
      const out=savePref(sel.dataset.a5Pref,sel.value);feedback(out.msg);    });
    root.querySelectorAll('[data-a5-go]').forEach(btn=>btn.onclick=()=>{notePlace(btn.dataset.a5Go);const out=goScene(btn.dataset.a5Go);feedback(out.msg);});
    root.querySelectorAll('[data-a5-play]').forEach(btn=>btn.onclick=()=>{
      const out=jumpPlay(btn.dataset.a5Play);feedback(out.msg);      if(out.ok&&btn.dataset.a5Play==='category')rerender();
    });
    root.querySelectorAll('[data-a5-shop]').forEach(btn=>btn.onclick=()=>{
      const out=jumpShop(btn.dataset.a5Shop);feedback(out.msg);    });
    root.querySelectorAll('[data-a5-rel]').forEach(btn=>btn.onclick=()=>{
      const out=jumpRelation(btn.dataset.a5Rel);feedback(out.msg);    });
    root.querySelector('[data-a5-goal]')?.addEventListener('click',()=>{
      const out=openLifePlan();feedback(out.msg);    });
    root.querySelector('[data-a5-partner]')?.addEventListener('click',()=>{if(!board?.none)openPartner();});
    root.querySelector('[data-a5-safe]')?.addEventListener('click',()=>{
      const out=openSafeTable();feedback(out.msg);    });
    root.querySelectorAll('[data-a5-career]').forEach(btn=>btn.onclick=()=>{
      const out=careerNote(btn.dataset.a5Career);feedback(out.msg);      if(out.ok)rerender();
    });
    root.querySelector('[data-a5-claim-all]')?.addEventListener('click',()=>{const out=claimAll();feedback(out.msg);if(out.ok)rerender();});
    root.querySelector('[data-a5-pact-home]')?.addEventListener('click',()=>{setGroup('people');setTab('partner');rerender();});
    root.querySelector('[data-a5-wish]')?.addEventListener('click',()=>{window.A5FreePlay.focus('wish');window.M3Desk.open('freeplay');});
    root.querySelectorAll('[data-a5-desk-open]').forEach(btn=>btn.onclick=()=>window.M3Desk.open(btn.dataset.a5DeskOpen));
    root.querySelector('[data-a5-pact-keep-all]')?.addEventListener('click',()=>{
      const out=window.A5Pact.keepAll();feedback(out.msg);if(out.ok){window.GameUI?.renderAll?.();rerender();}
      root.querySelector('#a5DeskFeedback')?.scrollIntoView?.({block:'nearest'});
    });
    for(const [key,run] of [['ask','propose'],['keep','keep'],['stop','stop']])root.querySelectorAll('[data-a5-pact-'+key+']').forEach(btn=>btn.onclick=()=>{
      const out=window.A5Pact[run](btn.getAttribute('data-a5-pact-'+key));feedback(out.msg);if(out.ok)rerender();
      root.querySelector('#a5DeskFeedback')?.scrollIntoView?.({block:'nearest'});
    });
    root.querySelectorAll('[data-a5-claim]').forEach(btn=>btn.onclick=()=>{
      const out=claimStamp(btn.dataset.a5Claim);feedback(out.msg);      if(out.ok)rerender();
    });
    root.querySelectorAll('[data-a5-after]').forEach(btn=>btn.onclick=()=>{
      const out=chooseAftermath(btn.dataset.a5After);feedback(out.msg);      if(out.ok)rerender();
    });
    root.querySelector('[data-a5-pause]')?.addEventListener('click',()=>{
      const out=startPause();feedback(out.msg);      if(out.ok)rerender();
    });
    root.querySelector('[data-a5-trial]')?.addEventListener('click',()=>{
      const out=noteTrial();feedback(out.msg);      if(out.ok)rerender();
    });
    for(const [selector,save] of [['[data-a5-accept]',saveCategoryRange],['[data-a5-prefer]',saveCategoryPref]])root.querySelectorAll(selector).forEach(box=>box.onchange=()=>{
      const out=save(),note=root.querySelector('[data-a5-cat-note]');
      if(!out.ok)box.checked=!box.checked;
      note.textContent=out.ok?'已保存 · 接受 '+root.querySelectorAll('[data-a5-accept]:checked').length+' 类，偏好 '+root.querySelectorAll('[data-a5-prefer]:checked').length+' 类':out.msg;
    });
    root.querySelector('[data-a5-school]')?.addEventListener('click',()=>{
      const out=openCategorySchool();feedback(out.msg);    });
    root.querySelector('[data-a5-profile]')?.addEventListener('click',()=>{
      const out=openCategoryProfile();feedback(out.msg);    });
  }
  function renderOffice(root){
    if(!root)return;
    if(!officeVisible()){root.innerHTML='<p>家庭协商台仅在红娘身份且已开启成人剧情时可用。只处理双方都满 18 岁的在婚家庭。</p>';return;}
    const letters=letterRows().filter(row=>row.bothOk);
    const families=officeRows();
    root.innerHTML=`<section class="a5-desk" aria-label="家庭协商台">
      <h3>家庭协商台</h3>
      <p>红娘只能查看和提醒，不能替任何一方勾选同意。未满 18 岁的家庭不进入此台。</p>
      <h4>待处理成人来信</h4>
      ${letters.length?`<ul>${letters.map(row=>`<li>${esc(row.title)} · ${row.left<=0?'今日到期':(row.soon?'即将过期 · ':'')+'剩 '+row.left+' 天'}</li>`).join('')}</ul>`:'<p>暂无双方都满 18 岁的待处理来信。</p>'}
      <h4>满 18 岁在婚家庭</h4>
      ${families.length?`<ul>${families.map(row=>`<li>${esc(row.names)} · 已公开关系 ${row.count} · ${row.trial?'试行中':'无试行'} · ${row.pending?'待协商':'无待协商'} · 开放意愿 ${esc(row.open)}</li>`).join('')}</ul>`:'<p>暂无符合条件的家庭。</p>'}
    </section>`;
  }
  function radioMarkup(){
    if(!visible())return '';
    const rec=read();
    if(rec.radioPending!==S().day&&rec.radio?.day!==S().day)return '';
    if(rec.radio?.day===S().day)return `<p class="item-desc">今日电台处理：${esc(rec.radio.choice)}</p>`;
    return `<div class="county-plan a5-radio-follow"><p class="item-desc">今日播报后请选一项处理。</p>
      <div class="county-choices">
        <button type="button" class="btn-subtle" data-a5-radio="talk">去协商</button>
        <button type="button" class="btn-subtle" data-a5-radio="pause">本周暂停联络</button>
        <button type="button" class="btn-subtle" data-a5-radio="public">按公开关系继续</button>
      </div></div>`;
  }
  function bindRadio(root){
    root?.querySelectorAll('[data-a5-radio]').forEach(btn=>btn.onclick=()=>{
      const out=radioFollow(btn.dataset.a5Radio);
            window.GameUI.renderAll?.();
    });
  }
  function noteRadioBroadcast(){
    const a=actor();if(!applies(a))return;
    const r=edit(a.id);r.radioPending=S().day;
  }
  window.A5AdultDesk={MIN_AGE,ageOk,visible,officeVisible,guardMain,noteMain,refusedToday,noteRefusal,watchVenue,stamp,
    noteOrdinary,noteBookingMeet,noteBathCare,noteCompanionSocial,noteNeighborSocial,
    ticketSocial:()=>{const a=actor();if(applies(a))stamp(a.id,'ticket-social');},
    safeTableOn,guardAnonymous,noteAnonymous,clearSafeTable,noteLetter,noteRadioBroadcast,radioMarkup,bindRadio,
    render,renderOffice,venueState,mainToday,read,chooseAftermath,startPause,claimStamp,claimAll,setTab,setGroup,showOpenRound,
    refresh(){const root=document.getElementById('a5DeskRoot');if(root)render(root);}};
})();
