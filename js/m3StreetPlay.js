'use strict';
// Local events share one settlement path. The title, setup and ordinary reward vary by venue.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
 const venues=Object.freeze({
  shop:['帮红豆投信','收好最后一封信再出门','红豆夜话局','猫爪印盖歪了，却成了今天最好认的记号。',4,0],
  market:['一篮菜比价','收摊后的两人宵夜','鲜摊收灯局','摊主一称，秤尾正好翘起来：这份菜归你们。',5,18],
  park:['榕树舞步接力','红伞下的约会','榕影月下局','那段慢四拍总算踩齐，长椅边还有人在打拍子。',6,0],
  milktea:['盲猜青梅配方','打烊后的两杯冰饮','甜味暗号局','青梅先酸，桂花后甜，有人一下就猜出来了。',5,24],
  teachers:['旧书角交换推荐卡','银杏书签的回约','成人读书会散场局','两张推荐卡刚巧都写了同一本书。',6,0],
  industrial:['修好旧厂牌','夜班交接后的约会','夜班收工局','厂牌亮起来时，头班车也刚好驶过门口。',7,22],
  station:['替旧照片认路','末班车后的约会','旅途同路局','你们在票背面画出那条早已改名的老路。',5,12],
  mahjong:['白玉残局猜招','棋局之后留一杯茶','三巡散桌局','最后一着没按棋谱走，倒把围观的人都逗乐了。',6,12],
  teahouse:['续上半段评书','留灯双人约','茶盏暗号局','醒木一响，临时拼出来的结局居然有了回扣。',5,20],
  nightmarket:['夜市盲选小吃','收灯前的最后一曲','江灯散场局','有人坚持加辣，最后却抢走了最多的冰粉。',6,35],
  nightclub:['抽一首歌带舞','末曲散场约','幻彩舞伴局','最难跳的副歌，反倒成了全场最齐的一段。',7,48],
  ktv:['三秒抢答老歌','点给彼此的一首歌','封麦之后局','只哼了半句，隔壁的人都接着唱了。',6,36],
  morning_alley:['盲分甜咸豆浆','隔日早餐留位约','早巷散席局','甜碗和咸碗居然摆反了，摊主索性请大家都尝尝。',4,12],
  creative_park:['旧线轴做一张版画','落款之后的约会','版画私藏局','两张版画叠起来，正好印出一扇窗。',7,28],
  river_jog:['追着路灯跑一圈','桥下散步后的约会','桥灯夜行局','最后一段谁也没抢跑，倒拍到了桥上的白鹭。',6,0],
  old_town_lane:['按老照片找门环','青石巷口的留灯约','旧巷寻迹局','门环还在原处，照片上少掉的那半扇门也找着了。',6,9],
  office_plaza:['午歇解线索卡','加班散场后的约会','熄灯后的临江局','最后一张线索卡藏在咖啡杯垫底下。',5,26],
  bistro_alley:['盲猜无酒精特调','吧台最后一张双人桌','小酒馆留声局','最难认的那杯其实没什么花样，只多了一片烤橙。',6,42],
  police_compound:['社区安全寻线索','散场后绕院外走一圈','院外晚风局','寻到最后，原来第一张提示就在公告栏背面。',5,0],
  dock_billiards:['码头花式一杆','最后一杆后的约会','码头换桌局','边库连弹两下，那颗花球居然慢悠悠落袋。',7,30],
  intl_district:['明信片交换一句家乡话','异乡来信的回约','城市交换夜','大家读的是各自的乡音，听懂的却是同一句想家。',7,32],
  film_studio:['给无声片配一句台词','字幕滚完后的约会','午夜片尾局','银幕里的人没回头，临时配的那句反而打动了大家。',7,40]
 });
 const sidePaths=Object.freeze({
  shop:'在信封背后补画猫爪',market:'请摊主出一道盲称题',park:'交换领舞，试一次即兴步',
  milktea:'闭眼尝一口再猜配方',teachers:'把推荐写成不剧透的小谜题',industrial:'找出字牌上被涂掉的旧厂名',
  station:'让同行者指认票上的旧站',mahjong:'不看棋谱试一着偏门招',teahouse:'请听客给故事接一个反转',
  nightmarket:'各选一摊，交换试吃',nightclub:'用随机歌单打乱舞步',ktv:'只打拍子，不哼旋律',
  morning_alley:'把甜咸豆浆分成两队猜',creative_park:'用废线轴做负形拓印',river_jog:'不计时，改成找三盏造型不同的灯',
  old_town_lane:'先猜门环是谁家的',office_plaza:'交换没写完的线索卡',bistro_alley:'遮住杯签，只闻香气猜配方',
  police_compound:'交换线索顺序，限时解题',dock_billiards:'试一次双库借位',intl_district:'不用翻译，先猜对方的家乡话',
  film_studio:'给同一镜头配喜剧台词'
 });
 const kinds={social:'普通活动',duo:'两人私密邀约',group:'成人多人夜场'};
 const sources={teaTable:['teahouse','social','拼桌茶话'],teaEvening:['teahouse','social','晚间预约'],neon:['nightmarket','duo','霓虹当晚约']};
 const valid=(o)=>o&&typeof o==='object'&&!Array.isArray(o);
 const integer=(x)=>Number.isSafeInteger(x)&&x>=0?x:0;
 const sceneName=id=>window.GAME_CONFIG.SCENES[id]?.shortName||id;
 const ok=msg=>({ok:true,msg}),bad=msg=>({ok:false,msg});
 const ready=p=>!!p&&N().playable(p)&&!p.needsParentConfirm&&p.n2TalkPreference!==false&&p.n2OutingPreference!==false&&!N().isNearDeath(p.id);
 const privateReady=p=>ready(p)&&!p.countyHouseholdPressure&&p.privateDailyIntimacyPreference!==false&&p.privateCompanionIntimacyPreference!==false;
 const adultOn=()=>window.HouseholdRelations?.adults(E())===true&&window.CountyChronicle?.data(S())?.adults===true;
 const title=(scene,kind)=>venues[scene]?.[['social','duo','group'].indexOf(kind)]||'街景活动';
 const place=()=>S().currentScene;
 const get=(scene,kind)=>{
  const v=venues[scene];
  return kind==='social'?{title:v[0],price:v[5],energy:0,gain:v[4]}:
   kind==='duo'?{title:v[1],price:60+v[5],energy:6,gain:0}:{title:v[2],price:140+v[5],energy:9,gain:0};
 };
 const box=id=>S().n2?.profiles?.['p:'+id]?.streetPlay348;
 const makeBox=id=>{
  // Avoid making a full character profile for ordinary scene guests.
  const s=S();if(!valid(s.n2))s.n2={};if(!valid(s.n2.profiles))s.n2.profiles={};
  const key='p:'+id;if(!valid(s.n2.profiles[key]))s.n2.profiles[key]={};
  const p=s.n2.profiles[key];if(!valid(p.streetPlay348))p.streetPlay348={};
  return p.streetPlay348;
 };
 function record(scene,kind,ids,label,source='street',day=S().day,retro=false){
  if(!Object.hasOwn(venues,scene)||!Object.hasOwn(kinds,kind))return;
  for(const id of new Set(ids)){
   if(typeof id!=='string'||!id)continue;
   const p=makeBox(id);if(!valid(p.counts))p.counts={};if(!valid(p.counts[scene]))p.counts[scene]={};
   p.counts[scene][kind]=Math.min(Number.MAX_SAFE_INTEGER,integer(p.counts[scene][kind])+1);
   const revision=window.M3117ArchiveReset?.revision(E(),id)||0;
   if(!retro||!revision||kind==='social')
    p.recent=[{day,scene,kind,label,people:ids.length,revision117:revision},...(Array.isArray(p.recent)?p.recent:[])].slice(0,5);
   if(source==='street'){
    if(p.day!==day||!valid(p.today)){p.day=day;p.today={};}
    p.today[scene+':'+kind]=true;
   }
  }
 }
 function recordLegacy(key,row,ids,day=row?.day,retro=false){
  if(!row||row.streetRecorded348||!Object.hasOwn(sources,key))return;
  if(!Array.isArray(ids)||ids.length<2||ids.length>5||!ids.every(id=>typeof id==='string'&&id)||new Set(ids).size!==ids.length||!Number.isSafeInteger(day)||day<1||day>S().day)return;
  record(sources[key][0],sources[key][1],ids,sources[key][2],key,day,retro);
  row.streetRecorded348=true;
 }
 function legacyRows(){
  const rows=[];
  const add=(key,row,ids,day=row?.day)=>{
   if(row&&!row.streetRecorded348&&Number.isSafeInteger(day)&&day>=1&&day<=S().day&&Array.isArray(ids)&&ids.length>=2&&ids.length<=5&&
      ids.every(id=>typeof id==='string'&&id)&&new Set(ids).size===ids.length)rows.push([key,row,ids,day]);
  };
  for(const r of Array.isArray(S().m333TeaTable?.recent)?S().m333TeaTable.recent:[])add('teaTable',r,[r?.from,r?.to]);
  for(const r of Array.isArray(S().m334TeaEvenings)?S().m334TeaEvenings:[])if(r?.status==='done')add('teaEvening',r,r.ids);
  for(const r of Array.isArray(S().m332NightMeet?.encounters)?S().m332NightMeet.encounters:[])if(r?.tonight?.phase==='done')add('neon',r.tonight,r.ids,r.day);
  return rows;
 }
 const legacyToken=(key,row,ids,day)=>JSON.stringify([key,day,[...ids].sort(),key==='teaEvening'?row.id:'']);
 function migrateLegacy(){
  const seen=new Set();
  for(const [key,row,ids,day] of legacyRows()){
   const token=legacyToken(key,row,ids,day);
   if(seen.has(token)){row.streetRecorded348=true;continue;}
   seen.add(token);recordLegacy(key,row,ids,day,true);
  }
 }
 function rawCounts(id){
  const saved=box(id)?.counts;
  const table=Object.fromEntries(Object.keys(venues).map(scene=>[scene,Object.fromEntries(Object.keys(kinds).map(kind=>[kind,integer(saved?.[scene]?.[kind])]))]));
  const seen=new Set();
  for(const [key,row,ids,day] of legacyRows()){
   const token=legacyToken(key,row,ids,day);
   if(ids.includes(id)&&!seen.has(token))table[sources[key][0]][sources[key][1]]++;
   seen.add(token);
  }
  return table;
 }
 function counts(id){
  const table=rawCounts(id),old=window.M3117ArchiveReset?.mark(E(),id)?.street;
  if(old)for(const [scene,fields] of Object.entries(table))for(const kind of ['duo','group'])
    fields[kind]=Math.max(0,fields[kind]-integer(old[scene]?.[kind]));
  return table;
 }
 const settledDrafts=new WeakSet();
 const completedToday=(id,scene,kind)=>box(id)?.day===S().day&&box(id)?.today?.[scene+':'+kind]===true;
 function candidateMap(a,kind){
  const locals=kind==='social'?window.N2Town.nearby():[];
  const result=new Map();
  for(const p of [...locals,...N().people().filter(p=>N().known(p.id))]){
   if(p.id===a.id||!(kind==='social'?ready(p):privateReady(p))||kind==='group'&&p.anonymousPreference===false)continue;
   result.set(p.id,p);
  }
  return result;
 }
 function checked(d,confirmations){
  const a=N().actor();
  if(!d||!Object.hasOwn(venues,d.scene)||!Object.hasOwn(kinds,d.kind)||d.actor!==a?.id||d.scene!==place()||d.day!==S().day)
   return '人物、日期或街景已变更，请在当前街景重开。';
  if(!ready(a)||d.kind!=='social'&&(!adultOn()||!privateReady(a)||d.kind==='group'&&a.anonymousPreference===false))
   return '当前人物不能进行此活动。请检查成人剧情开关、本人意愿和状态。';
  const ids=d.guests;
  const group=d.kind==='group',min=group?2:1,max=group?4:1;
  if(!Array.isArray(ids)||ids.length<min||ids.length>max||new Set(ids).size!==ids.length||ids.includes(a.id))
   return group?'请选 2–4 位同行者（含本人共 3–5 人）。':'请选择一位同行者。';
  const map=candidateMap(a,d.kind),guests=ids.map(id=>map.get(id));
  if(guests.some(p=>!p))return '有同行者已不在候选范围，或目前不便参加。';
  const people=[a,...guests];
  if(d.kind==='social'&&people.some(p=>completedToday(p.id,d.scene,d.kind)))return '有人今天已完成本街景的普通活动。';
  if(d.kind!=='social'){
   const a5=window.A5AdultDesk,block=a5?.guardMain?.(a,d.kind==='group'?'street':'street');
   if(block)return block;
   if(guests.some(p=>a5?.refusedToday?.(a,d.scene,p.id,d.kind)))return '对方今天已谢绝同类邀约，明天可以再约。';
   const threshold=group?45:30;
   const unfamiliar=guests.find(p=>N().rapport(p.id)<threshold);
   if(unfamiliar)return unfamiliar.name+' 的熟悉度为 '+N().rapport(unfamiliar.id)+'/'+threshold+'，可以先参加普通活动或聊天。';
   for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++)
    if(window.FamilyLife.related(E(),people[i].id,people[j].id))return '有参加者之间存在亲缘限制。';
   if(!group&&!window.RelationshipOrientation.mutual(a,guests[0]))return '两位的关系偏好不匹配。';
  }
  if(d.kind==='social'&&!['classic','twist',undefined].includes(d.way))return '请选择有效的普通玩法。';
  const rule=get(d.scene,d.kind);
  const energy=people.map(p=>[p.id,N().energyCost(p.id,rule.energy,{bodyActivity:'intimacy',intimacyPartners:people}).cost]);
  if(rule.energy&&energy.some(([id,cost])=>N().getEnergy(id)<=cost))return '有人精力不足，先休息再来。';
  if(N().balance(a.id,'personal')<rule.price)return '个人钱包不足 ¥'+rule.price+'；未扣费。';
  if(confirmations!==undefined&&(!Array.isArray(confirmations)||confirmations.length!==people.length||
      new Set(confirmations).size!==people.length||!people.every(p=>confirmations.includes(p.id))))return '请逐位确认本人意愿。有人未确认或谢绝，就不要完成。';
  return {people,rule,energy};
 }
 function finish(d,confirmations,{persist=true}={}){
  if(!Array.isArray(confirmations))return bad('请逐位确认。');
  if(d&&settledDrafts.has(d))return bad('本次确认已结算，请发起新活动。');
  if(persist){
   const transaction=window.M3VenueInvites?.saveAction;
   if(!transaction)return bad('存档事务暂不可用，未结算。');
   const result=transaction(E(),()=>finish(d,confirmations,{persist:false}),'存档未写入，本次街景活动未结算，可重新确认。');
   if(!result?.ok&&d)settledDrafts.delete(d);
   return result;
  }
  const check=checked(d,confirmations);
  if(typeof check==='string')return bad(check);
  const {people,rule,energy}=check,a=people[0];
  if(rule.price&&!N().pay(rule.price,a.id,{source:'personal'}))return bad('个人钱包不足，未扣费。');
  if(d.kind==='social'){
   for(const p of people.slice(1)){
    const playful=['humorous','romantic','flirtatious','generous','fiery'].includes(p.mainTrait);
    const points=d.way==='twist'?rule.gain+(playful?2:-2):rule.gain;
    N().gainRapport(p.id,points,{affection:false});
   }
  }else{
   if(!window.PrivateHistory.recordMany(E(),people,{activity:d.fromBooking===true?'booking':'street'})){
    if(rule.price)N().credit(rule.price,a.id,{source:'personal',ledger:'street75'});
    return bad('当前无法记录经历，未收取费用。');
   }
   for(const [id,cost] of energy)if(cost)N().setEnergy(id,N().getEnergy(id)-cost);
  }
  migrateLegacy();
  record(d.scene,d.kind,people.map(p=>p.id),rule.title);
  if(d.kind==='social')window.A5AdultDesk?.noteOrdinary?.(d.scene);
  if(d.kind!=='social')window.A5AdultDesk?.noteMain?.(a,'street');
  settledDrafts.add(d);
  return {...ok(d.kind==='social'?venues[d.scene][3]+(d.way==='twist'?' 你们试了即兴玩法。':''):'活动已完成，没有改变关系或触发生育。'),
    receipt:{sessions:1,participants:people.length,perPerson:d.kind==='social'?0:1,total:integer(counts(a.id)?.[d.scene]?.[d.kind])}};
 }
 function statsMarkup(ui,id,onlyScene=''){
  if(id!==N().actor()?.id)return '';
  const esc=ui.escapeAttr,t=counts(id);
  const dirs=onlyScene&&t[onlyScene]?[onlyScene]:Object.keys(t).filter(scene=>Object.values(t[scene]).some(Boolean));
  const sum=kind=>dirs.reduce((n,sc)=>n+t[sc][kind],0);
  const revision=window.M3117ArchiveReset?.revision(E(),id)||0;
  const history=(Array.isArray(box(id)?.recent)?box(id).recent:[]).filter(r=>r&&Object.hasOwn(venues,r.scene)&&typeof r.label==='string'&&
    (!revision||r.kind==='social'||r.revision117===revision)&&(!onlyScene||onlyScene===r.scene));
  return `<dl class="m348-totals m3112-scene-totals">${[['social','普通'],['duo','两人私密'],['group','多人夜场']].map(([key,label])=>
      `<div><dt>${label}</dt><dd>${sum(key)} <small>场</small></dd></div>`).join('')}</dl>
    ${!onlyScene&&dirs.length?`<ul class="m348-stats">${dirs.map(sc=>`<li><strong>${esc(sceneName(sc))}</strong><span>${t[sc].social} · ${t[sc].duo} · ${t[sc].group}</span></li>`).join('')}</ul>`:''}
    ${history.length?`<section class="m3112-scene-history"><h4>最近完成 <small>${history.length} 场</small></h4><ul>${history.map(r=>
      `<li><strong>${esc(r.label)}</strong><span>第 ${integer(r.day)} 天 · ${integer(r.people)} 人</span></li>`).join('')}</ul></section>`:''}`;
 }
 function profileMarkup(ui,id){
  const markup=statsMarkup(ui,id);
  return markup?`<details id="m348Profile" class="profile-fold county-plan"><summary>街景活动统计 · 全城</summary>${markup}</details>${window.M3VenueInvites?.listMarkup(ui,id)||''}`:'';
 }
 function open(ui,kind='social',guestIds=[],step='pick',feedback='',way='classic',onBack=null){
  const a=N().actor(),scene=place();if(!a||!Object.hasOwn(venues,scene))return;
  const again=(nextKind,ids=[],nextStep='pick',message='',nextWay='classic')=>open(ui,nextKind,ids,nextStep,message,nextWay,onBack);
  if(!Object.hasOwn(kinds,kind))kind='social';
  const esc=ui.escapeAttr, rule=get(scene,kind), map=candidateMap(a,kind);
  const receipt=feedback?.receipt||null,feedbackText=feedback?.msg||feedback;
  const draft={actor:a.id,scene,day:S().day,kind,guests:guestIds,way};
  const test=step==='confirm'?checked(draft):null, confirming=step==='confirm'&&typeof test!=='string';
  const selected=new Set(guestIds), group=kind==='group';
  const options=[...map.values()].sort((x,y)=>Number(selected.has(y.id))-Number(selected.has(x.id))||N().rapport(y.id)-N().rapport(x.id)||x.name.localeCompare(y.name,'zh-CN'));
  ui.openModal(`<section id="m348Street" class="n2-street-panel m348-panel">
   <header class="n2-street-top"><h2 class="section-heading">${esc(sceneName(scene))} · 街景活动</h2><button class="btn-subtle" type="button" data-m348-close>${onBack?'返回负责人':'关闭'}</button></header>
   <div class="m348-tabs" aria-label="活动分类">${Object.entries(kinds).map(([key,label])=>`<button type="button" class="btn-subtle" data-m348-kind="${key}" aria-pressed="${kind===key}">${label}</button>`).join('')}</div>
   <div class="county-plan"><h3>${esc(rule.title)}</h3><p>${kind==='social'?('常规熟悉度 +'+rule.gain+' · 即兴视人物性格上下浮动 2 点'):(group?'3–5 人':'2 人')+' · 自愿参加 · 完成后各记 1 次经历'}</p>
   <p>发起者个人钱包 · ${rule.price?'¥'+rule.price:'免费'}${rule.energy?' · 基础精力每人 −'+rule.energy:''}</p></div>
   <p class="m348-feedback" role="status">${esc(feedbackText||(!confirming&&typeof test==='string'?test:''))}</p>
   ${receipt?`<dl class="m3112-street-receipt" aria-label="本次结算">
     <div><dt>本次场次</dt><dd>${receipt.sessions} 场</dd></div>
     <div><dt>实际参加</dt><dd>${receipt.participants} 人</dd></div>
     <div><dt>${receipt.perPerson?'每位经历':'经历统计'}</dt><dd>${receipt.perPerson?'+'+receipt.perPerson+' 次':'不计'}</dd></div>
     <div><dt>本人本街景累计</dt><dd>${receipt.total} 场</dd></div></dl>`:''}
   ${kind!=='social'&&!adultOn()?'<p>开启成人剧情后可安排；普通活动不受影响。</p>':
    confirming?`<form id="m348Confirm"><fieldset><legend>逐位确认 · 无需切换人物</legend><p>未勾选就不算同意。本次可以直接取消，不会扣费或记次数。</p>
     ${kind==='social'&&way==='twist'?'<p>本次玩法：'+esc(sidePaths[scene])+'</p>':''}
     ${kind!=='social'?window.M386ExperienceDetails?.activityMarkup(E(),test.people)||'':''}
     ${test.people.map(p=>`<label class="m348-check"><input type="checkbox" name="person" value="${esc(p.id)}"><span>${esc(p.name)} · ${p.age} 岁${p.id===a.id?'（本人）':''} · 同意本次活动</span></label>`).join('')}</fieldset>
     <div class="county-choices"><button class="btn-subtle" type="button" data-m348-back>返回选人</button><button class="btn-subtle" type="button" data-m348-cancel>取消本次</button><button class="btn-primary" type="submit" disabled>确认并完成</button></div></form>`:
    `<form id="m348Choose"><label class="n2-label">按姓名或性别筛选<input type="search" id="m348Search" placeholder="例如：李、女"></label>
    <fieldset class="m348-pick"><legend>${group?'选择 2–4 位同行者':'选择 1 位同行者'}</legend>${!options.length?'<p>暂无候选。可以先聊聊这条街的街坊。</p>':!group?
      `<label class="n2-label">同行者 <select id="m348SingleGuest" name="guest" required></select></label><p id="m3101GuestMatches" class="item-desc" role="status"></p>`:options.map(p=>{
      const gender=p.gender==='F'?'女':p.gender==='M'?'男':'未登记';
      const r=N().rapport(p.id),label=p.name+' · '+gender+' · '+p.age+' 岁';
      return `<label class="m348-check m3103-group-card" data-m348-search="${esc(label)}"><input type="checkbox" name="guest" value="${esc(p.id)}" ${selected.has(p.id)?'checked':''}>
        <span class="m3103-face" aria-hidden="true">${window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true,ignoreDivorce:true})||''}</span>
        <span><strong>${esc(p.name)}</strong><small>${p.age} 岁 · ${gender} · 熟悉度 ${r}</small></span></label>`;
    }).join('')}
    ${group&&options.length?`<p id="m3103GroupCount" class="item-desc" role="status"></p><div id="m3103GroupPager" class="m3103-pages"><button type="button" class="btn-subtle" data-m3103-group-page="-1">上一页</button><button type="button" class="btn-subtle" data-m3103-group-page="1">下一页</button></div>`:''}</fieldset>
    ${kind==='social'?'<label class="n2-label">怎么参加<select name="playStyle"><option value="classic">按常规完成</option><option value="twist" '+(way==='twist'?'selected':'')+'>'+esc(sidePaths[scene])+'</option></select></label>':''}
    <div class="county-choices"><button class="btn-primary" type="submit" ${options.length?'':'disabled'}>核对人员与费用</button></div></form>`}
    <details id="m348VenueStats" class="county-plan"><summary>本街景活动统计 · 本人</summary>${statsMarkup(ui,a.id,scene)}</details>
   </section>`,'n2-street-modal');
  const root=document.getElementById('m348Street');
  if(!root)return;
  const stillHere=()=>a.id===N().actor()?.id&&scene===place()&&draft.day===S().day;
  root.querySelector('[data-m348-close]').onclick=()=>onBack&&stillHere()?onBack(kind):ui.closeModal();
  root.querySelectorAll('[data-m348-kind]').forEach(b=>b.onclick=()=>stillHere()?again(b.dataset.m348Kind):ui.closeModal());
  root.querySelector('[data-m348-back]')?.addEventListener('click',()=>stillHere()?again(kind,guestIds,'pick','',way):ui.closeModal());
  root.querySelector('[data-m348-cancel]')?.addEventListener('click',()=>{
    if(!stillHere())return ui.closeModal();
    if(kind!=='social')for(const id of guestIds)window.A5AdultDesk?.noteRefusal?.(a,scene,id,kind);
    again(kind,[],'pick','已取消本次，不扣费、不计数。');
  });
  const search=root.querySelector('#m348Search');
  const single=root.querySelector('#m348SingleGuest');
  let page=0;
  const groupMembers=[...root.querySelectorAll('[data-m348-search]')];
  const groupPager=root.querySelector('#m3103GroupPager');
  const repaint=()=>{
    const key=(search?.value||'').trim().toLowerCase();
    if(single){
      const chosen=single.value||(!single.options.length?guestIds[0]:'');
      const menu=options.filter(p=>[p.name,p.gender==='F'?'女':p.gender==='M'?'男':'',p.age+' 岁'].join(' ').toLowerCase().includes(key));
      single.replaceChildren(new Option(menu.length?'请选择人物':'没有匹配的人物',''),
        ...menu.map(p=>new Option(p.name+'（'+(p.gender==='F'?'女':p.gender==='M'?'男':'性别未登记')+' · '+p.age+' 岁） · 熟悉度 '+N().rapport(p.id)+
          (kind==='social'&&completedToday(p.id,scene,kind)?' · 今日已完成':''),p.id)));
      single.value=menu.some(p=>p.id===chosen)?chosen:'';
      single.disabled=!menu.length;
      root.querySelector('#m3101GuestMatches').textContent='找到 '+menu.length+' 位人物';
      root.querySelector('#m348Choose [type=submit]').disabled=!menu.length;
    }else if(groupPager){
      const matching=groupMembers.filter(row=>row.dataset.m348Search.toLowerCase().includes(key));
      const pages=Math.max(1,Math.ceil(matching.length/6));page=Math.min(pages-1,Math.max(0,page));
      const shown=new Set(matching.slice(page*6,page*6+6));for(const row of groupMembers)row.hidden=!shown.has(row);
      root.querySelector('#m3103GroupCount').textContent='符合 '+matching.length+' 位 · 已选 '+groupMembers.filter(x=>x.querySelector('input').checked).length+' 位 · 第 '+(page+1)+' / '+pages+' 页';
      groupPager.hidden=pages<=1;
      groupPager.querySelector('[data-m3103-group-page="-1"]').disabled=!page;
      groupPager.querySelector('[data-m3103-group-page="1"]').disabled=page>=pages-1;
    }
  };
  if(search)search.oninput=()=>{page=0;repaint();};
  if(groupPager){
    groupPager.querySelectorAll('button').forEach(b=>b.onclick=()=>{page+=Number(b.dataset.m3103GroupPage);repaint();});
    groupMembers.forEach(row=>row.querySelector('input').addEventListener('change',repaint));
  }
  if(single||groupPager)repaint();
  const choose=root.querySelector('#m348Choose');
  if(choose)choose.onsubmit=e=>{
    e.preventDefault();if(!stillHere()){ui.closeModal();return;}
    const ids=new FormData(choose).getAll('guest').filter(Boolean);
    again(kind,ids,'confirm','',choose.elements.playStyle?.value||'classic');
  };
  const form=root.querySelector('#m348Confirm');
  if(form){
   form.onchange=()=>{form.querySelector('[type=submit]').disabled=!!form.querySelector('input[name=person]:not(:checked)');};
   window.M386ExperienceDetails?.bindActivity(form,()=>{
     form.querySelectorAll('input[name=person]').forEach(box=>{box.checked=false;});form.onchange();
   });
   form.onsubmit=e=>{
    e.preventDefault();
    const run=()=>finish(draft,[...form.querySelectorAll('input[name=person]:checked')].map(x=>x.value));
    const result=kind==='social'?run():window.M386ExperienceDetails.withActivity(E(),test.people,form,run);
    if(!stillHere()){ui.closeModal();return;}
    if(result.ok)ui.renderAll?.();
    again(kind,result.ok?[]:guestIds,result.ok?'pick':'confirm',result.ok?result:result.msg,way);
    if(result.ok)document.getElementById('m348VenueStats').open=true;
   };
  }
 }
 const openFromHost=(ui,kind,onBack)=>open(ui,kind,[],'pick','','classic',onBack);
 window.M3StreetPlay={venues,openFromHost,open,profileMarkup,counts,rawCounts,finish,recordLegacy,migrateLegacy,title,quote:get};
})();
