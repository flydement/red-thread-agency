'use strict';
// A5.5 playable rounds: meets, interacts, gatherings, contests, family limits.
(()=>{
  const MIN_AGE=18;
  const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const count=x=>Number.isSafeInteger(x)&&x>=0?x:0;
  const esc=x=>window.GameUI?.escapeAttr?window.GameUI.escapeAttr(String(x??'')):String(x??'');
  const good=msg=>({ok:true,msg}),bad=msg=>({ok:false,msg});
  const ordinary={hand:'手交',oral:'口交',chest:'胸推',foot:'足交',vaginal:'阴交',anal:'肛交',sm:'SM'};
  const categoryNames={...ordinary};
  const deskCats=Object.keys(ordinary);
  const blockedCats=['exposure','urine','props','wax','fist','dog','horse','servitude','swallow','scope','intoxication'];
  const venues={
    teahouse:{name:'茶馆夜谈',period:2,scene:'teahouse',cats:deskCats},
    nightmarket:{name:'夜市停留',period:2,scene:'nightmarket',cats:deskCats},
    park:{name:'公园停留',period:null,scene:'park',cats:deskCats},
    bath:{name:'澡堂一楼',period:null,scene:'bath',cats:deskCats},
    club:{name:'夜店门口',period:2,scene:'nightclub',cats:deskCats},
    hotel:{name:'酒店大堂',period:null,scene:'hotel',cats:deskCats},
    school:{name:'怡红院练习',period:null,scene:'school',cats:deskCats},
    gallery:{name:'艺术馆停留',period:null,scene:'gallery',cats:deskCats},
    market:{name:'市场同行',period:null,scene:'market',cats:deskCats},
    shop:{name:'商业街停留',period:null,scene:'shop',cats:deskCats},
    industrial:{name:'工业区停留',period:null,scene:'industrial',cats:deskCats},
    clothing:{name:'服装店试衣约定',period:null,scene:'clothing',cats:deskCats},
    oldtown:{name:'古城夜谈',period:2,scene:'old_town_lane',cats:deskCats},
    station:{name:'车站停留',period:null,scene:'station',cats:deskCats},
    milktea:{name:'奶茶店停留',period:null,scene:'milktea',cats:deskCats},
    teachers:{name:'教师区停留',period:null,scene:'teachers',cats:deskCats},
    mahjong:{name:'棋牌室停留',period:null,scene:'mahjong',cats:deskCats},
    dock:{name:'码头停留',period:null,scene:'dock_billiards',cats:deskCats}
  };
  const meetKinds={
    private:{name:'私约',need:1,max:1,partner:'none',public:false,venues:['hotel','teahouse','bath','gallery']},
    publicMeet:{name:'公约',need:1,max:1,partner:'none',public:true,venues:['park','nightmarket','club','teahouse','market']},
    anonymous:{name:'匿名约',need:1,max:1,partner:'none',public:false,anon:true,venues:['club','hotel','nightmarket']},
    duo:{name:'双人活动',need:1,max:1,partner:'none',public:false,venues:['hotel','park','teahouse','bath','club','gallery']},
    multi:{name:'多人活动',need:2,max:4,partner:'none',public:false,venues:['club','hotel','park','shop']},
    group:{name:'群体活动',need:4,max:7,partner:'none',public:true,venues:['club','nightmarket','park','market']},
    withPartner:{name:'带着伴侣',need:0,max:1,partner:'join',public:false,venues:['hotel','park','teahouse','club','gallery']},
    swap:{name:'交换伴侣',need:2,max:2,partner:'swap',public:false,venues:['hotel','club']},
    secret:{name:'瞒着伴侣',need:1,max:1,partner:'hide',public:false,venues:['hotel','teahouse','bath']}
  };
  const pactKinds={outing:'共同出行约定',pause:'互相暂停约定',talk:'定期谈心约定'};
  const interactModes={
    chat:{name:'只聊天',venues:['teahouse','park','shop','gallery'],needPartner:false,anon:false,public:false},
    task:{name:'一起做事',venues:['market','industrial','shop','gallery'],needPartner:false,anon:false,public:false},
    alone:{name:'单独相处',venues:['hotel','teahouse','bath','gallery'],needPartner:false,anon:false,public:false},
    publicWalk:{name:'公开同行',venues:['park','nightmarket','market','shop'],needPartner:false,anon:false,public:true},
    anonContact:{name:'匿名联络',venues:['club','nightmarket','hotel'],needPartner:false,anon:true,public:false},
    withPartnerWalk:{name:'带伴侣同行',venues:['park','teahouse','gallery','hotel'],needPartner:true,anon:false,public:true},
    pair:{name:'双方',venues:['teahouse','park','hotel','gallery','shop'],need:1,max:1,needPartner:false,anon:false,public:false,size:'pair'},
    multiParty:{name:'多方',venues:['club','park','market','shop','hotel'],need:2,max:4,needPartner:false,anon:false,public:false,size:'multi'},
    swapParty:{name:'交换',venues:['hotel','club','teahouse'],need:2,max:2,needPartner:false,anon:false,public:false,size:'swap'},
    manyToOne:{name:'多对一',venues:['hotel','club','teahouse','park'],need:2,max:4,needPartner:false,anon:false,public:false,size:'manyToOne'},
    manyToMany:{name:'多对多',venues:['hotel','club','park','gallery'],need:3,max:6,needPartner:false,anon:false,public:false,size:'manyToMany'},
    gather:{name:'聚会',venues:['teahouse','park','hotel','club','gallery','shop','market'],need:1,max:6,needPartner:false,anon:false,public:false,size:'gather'},
    contest:{name:'比赛',venues:['park','club','hotel','gallery','nightmarket','teahouse'],need:1,max:5,needPartner:false,anon:false,public:false,size:'contest'},
    familyGather:{name:'家庭聚会',venues:['teahouse','park','shop','gallery','hotel'],need:1,max:6,needPartner:false,anon:false,public:false,size:'family'},
    shareThird:{name:'分享小三',venues:['teahouse','hotel','park','gallery'],need:1,max:1,needPartner:true,anon:false,public:false,size:'share'},
    carMeet:{name:'车上',venues:['park','market','shop','hotel','nightmarket'],need:1,max:1,needPartner:false,anon:false,public:false,size:'car'},
    parkMeet:{name:'公园',venues:['park'],need:1,max:1,needPartner:false,anon:false,public:false,size:'place'},
    stationMeet:{name:'车站',venues:['station'],need:1,max:1,needPartner:false,anon:false,public:false,size:'place'},
    foreignMeet:{name:'与外国人',venues:['park','station','hotel','teahouse','gallery'],need:1,max:1,needPartner:false,anon:false,public:false,size:'foreign'},
    elderMeet:{name:'与老年人',venues:['park','teahouse','shop','gallery','station'],need:1,max:1,needPartner:false,anon:false,public:false,size:'elder'},
    sameMeet:{name:'与同性',venues:['park','teahouse','hotel','gallery','station'],need:1,max:1,needPartner:false,anon:false,public:false,size:'same'},
    jobMeet:{name:'与不体面工作的人',venues:['park','teahouse','nightmarket','station','shop'],need:1,max:1,needPartner:false,anon:false,public:false,size:'job'},
    milkteaMeet:{name:'奶茶店',venues:['milktea'],need:1,max:1,needPartner:false,anon:false,public:false,size:'place'},
    mahjongMeet:{name:'棋牌室',venues:['mahjong'],need:1,max:1,needPartner:false,anon:false,public:false,size:'place'},
    dockMeet:{name:'码头',venues:['dock'],need:1,max:1,needPartner:false,anon:false,public:false,size:'place'}
  };
  const roughJobs=['脱衣舞女','黑市掮客','地下赌场跑腿','假货推销员','失足妇女','黑社会','夜场表演','陪侍'];
  const cosplayRoles={stage:'舞台角色',daily:'日常角色',style:'风格角色',owned:'已装备服装'};
  const onlineModes={private:'私约',anonymous:'匿名',publicMeet:'公开'};
  const followChoices={visit:'回访',again:'改日再约',stop:'到此为止',confess:'坦白',hide:'继续不说明',talk:'事后谈心',pause:'暂停一周'};
  const letterChoices={today:'今日处理',later:'改日再回',skip:'跳过并记下'};
  const urgeChoices={refuse:'拒绝这次冲动',ordinary:'改做普通往来',help:'寻求帮助',pause:'暂停一周',accept:'按冲动去开回合'};
  const adultsOn=()=>window.HouseholdRelations?.adults?.(E())===true&&window.CountyChronicle?.data?.(S())?.adults===true;
  const pupil=/复读|在读学生|初中生|高中生|中学生/;
  const ageOk=p=>Number.isFinite(p?.age)&&p.age>=MIN_AGE&&(p.age>=21||!pupil.test(String(p.job||'')));
  function actor(){return N()?.actor?.()||null;}
  function visible(p=actor()){return Boolean(p&&adultsOn()&&N()?.playable?.(p)&&ageOk(p)&&N()?.selectedId?.()===p.id);}
  const key=id=>'p:'+id;
  function desk(){return window.A5AdultDesk;}
  function read(id=actor()?.id){
    const r=S().a5AdultDesk?.records?.[key(id)];
    return obj(r)?r:{};
  }
  function edit(id=actor()?.id){
    const s=S();
    if(!obj(s.a5AdultDesk))s.a5AdultDesk={};
    if(!obj(s.a5AdultDesk.records))s.a5AdultDesk.records={};
    const k=key(id);if(!obj(s.a5AdultDesk.records[k]))s.a5AdultDesk.records[k]={};
    const r=s.a5AdultDesk.records[k];
    if(!obj(r.rounds))r.rounds={};
    if(!Array.isArray(r.followups))r.followups=[];
    if(!obj(r.practice))r.practice={};
    if(!obj(r.meets))r.meets={};
    if(!obj(r.urge))r.urge={};
    if(!obj(r.interacts))r.interacts={};
    if(!Array.isArray(r.onlineInbox))r.onlineInbox=[];
    if(!Array.isArray(r.gatherInbox))r.gatherInbox=[];
    if(!Array.isArray(r.contestInbox))r.contestInbox=[];
    if(!Array.isArray(r.familyInbox))r.familyInbox=[];
    return r;
  }
  function transact(fn){
    if(window.M3VenueInvites?.saveAction)return window.M3VenueInvites.saveAction(E(),fn,'存档未写入，本次回合未改变。');
    const before=JSON.stringify(S().a5AdultDesk??null);
    const out=fn();
    if(out?.ok&&N()?.save?.()!==false)return out;
    if(before==null)delete S().a5AdultDesk;else S().a5AdultDesk=JSON.parse(before);
    return out?.ok?bad('存档未写入，本次回合未改变。'):out;
  }
  function accepted(id){
    const saved=S().m36Experience?.[key(id)]?.accepted386;
    if(Array.isArray(saved))return saved.filter(k=>Object.hasOwn(categoryNames,k)&&!blockedCats.includes(k));
    return ['hand','oral','chest','foot','vaginal'];
  }
  function scouted(id){
    if(!id)return false;
    if(window.N2Conversation?.learnedPreference?.(id))return true;
    const view=window.N2Conversation?.privacyView?.(id);
    if(view?.items?.some(item=>item.unlocked))return true;
    const peer=person(id);
    return Boolean(peer?.knownMainTrait);
  }
  function mutualCats(cats,ids){
    const people=[actor()?.id,...(ids||[])].filter(Boolean);
    const self=actor(),others=(ids||[]).map(person).filter(p=>p&&p.id!==self?.id);
    return (cats||[]).filter(cat=>people.every(id=>accepted(id).includes(cat))&&(!others.length||others.some(p=>pairFits(cat,self,p))));
  }
  // One session counts once per partner: with one partner, each category is +1 for each person.
  const pairFits=(cat,a,b)=>cat!=='vaginal'||a?.gender!=='M'||b?.gender!=='M';
  function plannedCounts(cats,people,self){
    const others=people.filter(p=>p&&p.id!==self?.id);
    return Object.fromEntries([...new Set(cats||[])].map(cat=>[cat,others.length?others.filter(p=>pairFits(cat,self,p)).length:1]));
  }
  function pickedCategories(extra){
    const raw=Array.isArray(extra?.categories)?extra.categories:extra?.category?[extra.category]:[];
    return [...new Set(raw.filter(k=>Object.hasOwn(categoryNames,k)&&!blockedCats.includes(k)))];
  }
  function catLabel(cats){return (cats||[]).map(k=>categoryNames[k]||k).join('、');}
  function chosen(root,sel){
    return root.querySelector(sel+':checked')?.value||'';
  }
  function chipPick(name,attr,options,selected,allowNone){
    const rows=options.filter(row=>row&&row.id);
    if(!rows.length)return `<p class="item-desc">当前没有可选项。</p>`;
    const on=selected&&rows.some(row=>row.id===selected)?selected:(allowNone?'':rows[0].id);
    return `<div class="a5-choice">${name?`<p class="item-desc">${esc(name)}</p>`:''}<div class="a5-chip-grid">${rows.map(row=>`<label class="a5-chip"><input type="radio" name="${esc(attr)}" ${attr}="${esc(row.id)}" value="${esc(row.id)}"${row.id===on?' checked':''}><span>${esc(row.label)}</span></label>`).join('')}</div></div>`;
  }
  function entryCards(rows){
    return `<div class="a5-entry-grid">${rows.map(row=>`<article class="a5-play-card${row.disabled?' is-disabled':''}"><strong>${esc(row.title)}</strong><small>${esc(row.hint)}</small><button type="button" class="btn-subtle" ${row.attr}="${esc(row.id)}" ${row.disabled?'disabled':''}>${esc(row.action||(row.disabled?'暂不可用':'进入'))}</button></article>`).join('')}</div>`;
  }
  function catPick(attr,cats,selected){
    if(!cats.length)return `<p class="item-desc">没有已接受的分类。可先到分类页保存接受范围。</p>`;
    const hidden=deskCats.filter(c=>!cats.includes(c));
    const picked=new Set(Array.isArray(selected)?selected:[]);
    return `<div class="a5-choice"><p class="item-desc">分类 · 可多选，只显示已接受的分类</p><div class="a5-chip-grid">${cats.map(c=>`<label class="a5-chip"><input type="checkbox" ${attr} value="${esc(c)}"${picked.has(c)?' checked':''}><span>${esc(categoryNames[c])}</span></label>`).join('')}</div>${hidden.length?`<p class="item-desc">还有 ${hidden.length} 项未接受，可到分类页保存后再选。</p>`:''}</div>`;
  }
  function categoryCountRange(cats,peopleCount){
    const list=[...new Set(cats||[])];
    if(!list.length)return {min:0,max:0,text:'未选分类'};
    const each=Math.max(1,(peopleCount||1)-1),total=list.length*each;
    return {min:total,max:total,text:'共 '+total+' 次 · 每类 +'+each};
  }
  function preferred(id){
    const list=window.M386ExperienceDetails?.preference?.(E(),id);
    return Array.isArray(list)?list:[];
  }
  function level(id,cat){
    const learned=window.M3125CategorySchool?.learned?.(E(),id,cat)||0;
    return window.M3115IntimacyQuality?.level?.(E(),id,cat,learned)??learned;
  }
  function categoryTimes(id,cat){
    const raw=S().m36Experience?.['p:'+id]?.details386?.acts?.[cat];
    const n=typeof raw==='string'&&/^\d+$/.test(raw)?Number(raw):Number(raw);
    return Number.isFinite(n)&&n>0?Math.floor(n):0;
  }
  function experienceNow(id,cat){
    if(cat)return {label:(categoryNames[cat]||cat)+'经验',level:level(id,cat),times:categoryTimes(id,cat),index:Number(window.M3Experience?.forPerson?.(E(),person(id)||actor())?.count||0)};
    return {label:'练习进度',level:count(read(id).practiceScore),times:count(read(id).stats?.practice),index:Number(window.M3Experience?.forPerson?.(E(),person(id)||actor())?.count||0)};
  }
  function experienceBundle(id,cats){
    const list=(cats||[]).map(cat=>({cat,...experienceNow(id,cat)}));
    const index=Number(window.M3Experience?.forPerson?.(E(),person(id)||actor())?.count||0);
    return {list,index,level:list[0]?.level||0,times:list.reduce((n,row)=>n+row.times,0),label:list.map(row=>row.label).join('、')||'经验'};
  }
  function training(id,cat){
    const list=window.M3125CategorySchool?.courses?.(E(),id);
    const saved=Array.isArray(list)?list:(Array.isArray(N().profile(id).categoryTraining125)?N().profile(id).categoryTraining125:[]);
    return saved.some(c=>c&&c.category===cat);
  }
  function paused(){
    const until=read().pauseUntil;
    return Number.isSafeInteger(until)&&S().day<=until;
  }
  function peers(){
    const a=actor();if(!a)return [];
    return (N().people?.()||[]).filter(p=>p&&p.id!==a.id&&ageOk(p)&&N().playable?.(p));
  }
  const PICK_PAGE=6;
  const interactSections=[
    ['talk','相处',['chat','task','alone','publicWalk','anonContact','withPartnerWalk','pair']],
    ['party','聚会比赛',['multiParty','gather','contest','familyGather']],
    ['group','多人安排',['swapParty','manyToOne','manyToMany','shareThird']],
    ['place','地点往来',['carMeet','parkMeet','stationMeet','foreignMeet','elderMeet','sameMeet','jobMeet','milkteaMeet','mahjongMeet','dockMeet']]
  ];
  let pickPage=0,roundGroup='',interactSection='';
  let meetVenue='',meetCats=[],meetStage=1;
  let venuePath='',venuePicked=[],venueMode='';
  const pickSel={peer:'',meet:[],interact:[],share:[],own:[],other:[]};
  let lastNote='';
  function setRoundGroup(id){lastNote='';roundGroup=typeof id==='string'?id:'';interactSection='';pickPage=0;}
  function setInteractSection(id){interactSection=typeof id==='string'?id:'';pickPage=0;}
  function portrait(p){
    return window.PortraitEngine?.renderPortraitSVG?.(p,{mode:'avatar',decorative:true,ignoreDivorce:true})||'';
  }
  function personLine(p){
    const gender=p.gender==='F'?'女':p.gender==='M'?'男':'';
    const range=scouted(p.id)?('接受 '+ (catLabel(accepted(p.id).filter(cat=>accepted(actor()?.id).includes(cat)))||'无共同分类')):'接受范围未打探';
    return [p.age+' 岁',gender,p.job||'',range].filter(Boolean).join(' · ');
  }
  function venueFee(id){return id==='hotel'?80:id==='club'?40:20;}
  function venueChoices(ids){
    return (ids||[]).filter(id=>venues[id]&&(venues[id].period==null||S().period===venues[id].period)).map(id=>({id,label:venues[id].name+' · ¥'+venueFee(id)}));
  }
  function stepBlock(n,title,inner){
    return `<section class="a5-step"><p class="a5-step-title"><span>${n}</span>${esc(title)}</p>${inner}</section>`;
  }
  function refreshDesk(){
    window.A5AdultDesk?.setTab?.('round');
    window.A5AdultDesk?.refresh?.();
  }
  function pickList(list,kind,empty){
    const rows=Array.isArray(list)?list:[];
    if(!rows.length)return '<p class="item-desc">'+(empty||'暂无符合安排台条件的对象')+'</p>';
    const pages=Math.max(1,Math.ceil(rows.length/PICK_PAGE));
    if(pickPage>=pages)pickPage=pages-1;
    if(pickPage<0)pickPage=0;
    const slice=rows.slice(pickPage*PICK_PAGE,pickPage*PICK_PAGE+PICK_PAGE);
    const multi=kind!=='peer'&&kind!=='target';
    const chosen=multi?(pickSel[kind]||[]):[pickSel.peer].filter(Boolean);
    const cards=slice.map(p=>{
      const on=chosen.includes(p.id);
      const input=multi
        ?`<input type="checkbox" data-a5-${kind==='meet'?'meet-peer':kind==='share'?'share-peer':kind==='own'?'own-peer':kind==='other'?'other-peer':'interact-peer'} value="${esc(p.id)}" ${on?'checked':''}>`
        :`<input type="radio" name="a5-pick-${kind}" data-a5-pick-one="${esc(p.id)}" ${on?'checked':''}>`;
      return `<label class="a5-pick-card${on?' is-on':''}">${input}<span class="avatar-thumb">${portrait(p)}</span><span class="a5-pick-meta"><strong>${esc(p.name)}</strong><small>${esc(personLine(p))}</small></span></label>`;
    }).join('');
    const hidden=multi?'':`<input type="hidden" data-a5-peer value="${esc(pickSel.peer||'')}">${kind==='target'?`<input type="hidden" data-a5-one-target value="${esc(pickSel.peer||'')}">`:''}`;
    const pager=pages>1?`<div class="a5-pick-pager"><button type="button" class="btn-subtle" data-a5-pick-page="-1" ${pickPage<=0?'disabled':''}>上一页</button><span>${pickPage+1}/${pages} 页 · 每页 ${PICK_PAGE} 人 · 共 ${rows.length} 人</span><button type="button" class="btn-subtle" data-a5-pick-page="1" ${pickPage+1>=pages?'disabled':''}>下一页</button></div>`:`<p class="item-desc">共 ${rows.length} 人 · 每页 ${PICK_PAGE} 人</p>`;
    return `${hidden}<div class="a5-pick-list" data-a5-pick-kind="${esc(kind)}">${cards}</div>${pager}`;
  }
  function noteDeskCount(id,cur){
    if(!id)return;
    const r=edit(id);
    if(!obj(r.stats))r.stats={rounds:0,meets:0,interacts:0,venues:0,practice:0,other:0};
    const bump=key=>{r.stats[key]=count(r.stats[key])+1;};
    bump('rounds');
    if(cur.kind==='meet'||cur.kind==='cosplay'||cur.kind==='online'||cur.kind==='pact')bump('meets');
    else if(cur.kind==='interact')bump('interacts');
    else if(venues[cur.kind])bump('venues');
    else if(cur.kind==='practice')bump('practice');
    else bump('other');
  }
  function noteDeskTotals(id,counts,partners){
    const st=edit(id).stats;
    if(!obj(st.categoryCounts))st.categoryCounts={};
    for(const [cat,qty] of Object.entries(counts))if(qty>0)st.categoryCounts[cat]=count(st.categoryCounts[cat])+qty;
    st.people=count(st.people)+partners;
    st.times=count(st.rounds);
    st.exp=experienceBundle(id,[]).index;
    st.categoryTimes=Object.values(st.categoryCounts).reduce((n,v)=>n+count(v),0);
  }
  function catsOf(cur){
    if(Array.isArray(cur?.categories)&&cur.categories.length)return [...new Set(cur.categories.filter(k=>Object.hasOwn(categoryNames,k)&&!blockedCats.includes(k)))];
    return cur?.category&&Object.hasOwn(categoryNames,cur.category)&&!blockedCats.includes(cur.category)?[cur.category]:[];
  }
  function noteExperience(cur){
    const cats=catsOf(cur);
    if(!cats.length)return;
    const ids=[actor()?.id,cur.peerId,...(cur.peerIds||[])].filter(Boolean);
    const people=[...new Set(ids)].map(id=>id===actor()?.id?actor():person(id)).filter(p=>p&&ageOk(p));
    if(people.length<2)return;
    const run=()=>window.M3Experience?.record?.(E(),people,{activity:'desk',occurrences:1});
    if(window.M386ExperienceDetails?.withTypes)window.M386ExperienceDetails.withTypes(E(),people,cats,run);
    else run();
  }
  function person(id){return N()?.lookup?.(id)||null;}
  function currentPartner(id=actor()?.id){
    const s=S();
    const m=(s.marriages||[]).find(row=>row&&!E().isMarriageArchived?.(row)&&[row.male?.id,row.female?.id].includes(id));
    const d=m?null:(s.dating||[]).find(row=>row&&[row.male?.id,row.female?.id].includes(id));
    const pair=m||d;if(!pair)return null;
    const other=pair.male?.id===id?pair.female:pair.male;
    const full=person(other?.id)||other;
    if(!full?.id)return null;
    return {id:full.id,name:full.name||other.name,age:full.age,kind:m?'marriage':'dating',pair};
  }
  function partnerSpace(){
    const board=desk()?.read?.(actor()?.id);
    const invite=window.M3PartnerInvites?.view?.()||window.M3PartnerInvites?.viewAs?.(actor()?.id);
    return Number(invite?.spaceDays)||0;
  }
  function openRound(){
    const r=read().rounds?.current;
    return obj(r)&&r.status==='open'?r:null;
  }
  function urgeOn(){return read().urge?.on===true;}
  function urgeCount(){
    const u=read().urge||{};
    return u.countDay===S().day?count(u.count):0;
  }
  function urgeBlocked(){
    if(!urgeOn())return '';
    if(Number.isSafeInteger(read().urge?.cooldownUntil)&&S().day<=read().urge.cooldownUntil)return '性瘾冷却中，今天只保留拒绝、求助和普通往来。';
    if(urgeCount()>=2)return '今日冲动次数已满，进入冷却。可拒绝、求助或改做普通往来。';
    return '';
  }
  function noteUrgeUse(){
    if(!urgeOn())return;
    const r=edit();
    const n=r.urge.countDay===S().day?count(r.urge.count)+1:1;
    r.urge.countDay=S().day;r.urge.count=n;
    if(n>=2)r.urge.cooldownUntil=S().day;
  }
  function gate(kind){
    const a=actor();
    if(!visible(a))return '回合只对满 18 岁、已开启成人剧情的本人开放。';
    if(N().isNearDeath?.(a.id))return '当前精力已濒死，今天不能开始回合。';
    if((N().getEnergy?.(a.id)??1)<=0)return '精力不足，今天不能开始回合。';
    if(paused())return '本周处于处理期，只保留谈心和普通往来。';
    if(openRound()&&openRound().kind!==kind&&openRound().meet!==kind)return '还有未结束的回合，请先完成或取消。';
    const urge=urgeBlocked();
    if(urge&&kind!=='urge'&&kind!=='follow'&&kind!=='letter')return urge;
    return '';
  }
  function start(kind,extra={}){
    const block=gate(kind);if(block)return bad(block);
    const venue=venues[kind];
    if(kind!=='practice'&&kind!=='follow'&&kind!=='letter'&&!venue)return bad('没有这个回合。');
    if(venue&&venue.period!=null&&S().period!==venue.period)return bad(venue.name+'只在晚上开放。');
    const rec=read();
    if(kind==='practice'){
      const cat=extra.category;
      if(!Object.hasOwn(categoryNames,cat))return bad('请选择一项分类。');
      if(blockedCats.includes(cat)||!accepted(actor().id).includes(cat))return bad('这项分类不在你的接受范围里，不能开始练习。');
      if(rec.practice?.[cat]===S().day)return bad('这项分类今天已经练过，明天可以再来。');
    }
    if(venue&&rec.rounds?.[kind]===S().day)return bad(venue.name+'今天已经完成，明天可以再开一回。');
    const out=transact(()=>{
      const r=edit();
      r.rounds.current={id:kind+'-'+S().day,kind,day:S().day,step:'choose',category:extra.category||'',peerId:'',venue:venue?.scene||kind,status:'open'};
      return good(venue?'已进入'+venue.name+'。先选只交谈、只停留，或按分类进行。':'已进入回合。请选择动作。');
    });
    if(out.ok&&venue){venuePath='';venuePicked=[];venueMode='';pickSel.peer='';}
    return out;
  }
  function startMeet(meet,extra={}){
    const spec=meetKinds[meet];
    if(!spec)return bad('没有这种约法。');
    const block=gate(meet);if(block)return bad(block);
    if(read().meets?.[meet]===S().day)return bad(spec.name+'今天已经处理过，明天可以再约。');
    const partner=currentPartner();
    if((spec.partner==='join'||spec.partner==='swap'||spec.partner==='hide')&&!partner)return bad(spec.name+'需要当前有满 18 岁的现任伴侣。');
    if(partner&&(spec.partner==='join'||spec.partner==='swap'||spec.partner==='hide')){
      const p=person(partner.id);
      if(!p||!ageOk(p))return bad('现任伴侣未满 18 岁，不能进入这项安排。');
    }
    if(spec.partner==='join'&&partnerSpace()>0)return bad('留白期内不能带着伴侣进入这项安排。');
    const out=transact(()=>{
      noteIgnoredUrge();
      const r=edit();
      r.rounds.current={id:meet+'-'+S().day,kind:'meet',meet,day:S().day,step:'setup',category:extra.category||'',peerIds:[],venue:'',status:'open',partnerId:partner?.id||''};
      return good('已进入'+spec.name+'。请选择场所、分类和对象。对方可以拒绝，你也可以取消。');
    });
    if(out.ok){
      meetVenue='';
      meetCats=[];
      meetStage=1;
      pickSel.meet=[...new Set([...(extra.peerIds||[]),extra.peerId].filter(Boolean))];
    }
    return out;
  }
  function startReview(){
    const block=gate('review');if(block)return bad(block);
    const settle=read().lastSettle;
    if(!settle?.reviewPending)return bad('当前没有待复盘的安排。');
    const peer=person(settle.peerId);
    if(settle.peerId&&(!peer||!ageOk(peer)))return bad('复盘对象未满 18 岁，不能继续。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:'review-'+S().day,kind:'review',day:S().day,step:'setup',peerId:settle.peerId||'',status:'open'};
      return good('已进入复盘。可以再约、改日，或到此为止。对方可以拒绝，你也可以中途停下。');
    });
  }
  function chooseReview(cur,action){
    const peer=person(cur.peerId);
    if(action==='cancel'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:action==='stop'?'复盘中途停下':'复盘已取消'};
        if(r.lastSettle)r.lastSettle.reviewPending=false;
        return good(action==='stop'?'已停下这次复盘。':'已取消这次复盘。');
      });
    }
    if(action==='later'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'done',step:'done',result:'复盘改到明天'};
        r.followups.push({day:S().day,due:S().day+1,kind:'review',peerId:cur.peerId||'',result:'改日再复盘',done:false});
        if(r.lastSettle)r.lastSettle.reviewPending=false;
        return good('已记下明天再复盘。');
      });
    }
    if(action==='stop-here'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'done',step:'done',result:'复盘后到此为止'};
        if(r.lastSettle)r.lastSettle.reviewPending=false;
        return good('这次安排到此为止。之后仍可另开新回合。');
      });
    }
    if(action!=='again')return bad('请选择再约、改日、到此为止，或中途停下。');
    if(!peer||!ageOk(peer))return bad('请选择一位满 18 岁对象再约。');
    const why=refuseReason(peer,accepted(actor().id)[0]||'hand',null,'review')||(read().lastSettle?.again===false?'上次体验不好，这两天不想再约':'');
    if(why){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),'review',peer.id,'review');
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',result:peer.name+'谢绝再约'};
        if(r.lastSettle)r.lastSettle.reviewPending=false;
        return good(peer.name+' 谢绝了再约（'+why+'）。可以改日或到此为止。');
      });
    }
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,status:'done',step:'done',result:peer.name+'同意再约'};
      if(r.lastSettle)r.lastSettle.reviewPending=false;
      return good(peer.name+' 同意再约。明天可以再开私约，对方仍可拒绝。');
    });
  }
  function startCosplay(){
    const block=gate('cosplay');if(block)return bad(block);
    if(read().rounds?.cosplay===S().day)return bad('今天已经完成一次 cosplay 回合，明天可以再来。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:'cosplay-'+S().day,kind:'cosplay',day:S().day,step:'setup',role:'',venue:'',peerId:'',category:'chest',status:'open'};
      return good('已进入 cosplay 回合。请选服装或角色、场所或线上，以及对象。');
    });
  }
  function startOnline(extra={}){
    const block=gate('online');if(block)return bad(block);
    return transact(()=>{
      seedInbox();
      const r=edit();
      r.rounds.current={id:'online-'+S().day,kind:'online',day:S().day,step:'setup',mode:extra.mode||'private',peerId:extra.peerId||'',inviteId:extra.inviteId||'',status:'open'};
      return good('已打开线上约。可发起、接受、改日或取消。邀约随时可以退出。');
    });
  }
  function startInteract(mode,extra={}){
    const spec=interactModes[mode];
    if(!spec)return bad('没有这种互动模式。');
    const block=gate(mode);if(block)return bad(block);
    if(read().interacts?.[mode]===S().day)return bad(spec.name+'今天已经处理过，明天可以再来。');
    const partner=currentPartner();
    if(spec.needPartner){
      if(!partner)return bad(spec.name+'需要当前有满 18 岁的现任伴侣。');
      const p=person(partner.id);
      if(!p||!ageOk(p))return bad('现任伴侣未满 18 岁，不能进入这项互动。');
    }
    const out=transact(()=>{
      if(spec.size==='gather')seedGatherInbox();
      if(spec.size==='contest')seedContestInbox();
      if(spec.size==='family')seedFamilyInbox();
      const r=edit();
      r.rounds.current={id:mode+'-'+S().day,kind:'interact',mode,day:S().day,step:'setup',peerId:spec.needPartner&&spec.size!=='swap'?(partner?.id||''):'',peerIds:[],venue:'',status:'open',partnerId:partner?.id||'',visibility:'private',withPartner:false,lateIds:[],leftIds:[],refusedIds:[],role:''};
      return good(spec.size==='gather'?'已打开聚会。可发起或参加。参加者可拒绝、迟到或中途离开。':spec.size==='contest'?'已打开比赛。可报名或旁观。参加者可拒绝、弃权或中途退出。':spec.size==='family'?'已打开家庭聚会。可发起或参加。有人未满 18 岁就只做普通家庭往来。':spec.size==='share'?'已打开分享小三。带着伴侣和第三方一起参加交换。所有相关人都须满 18 岁且都同意。':spec.size==='swap'?'已打开交换。可选带伴侣参加。带上的伴侣必须满 18 岁并同意。各方都同意才开始。':spec.size==='manyToOne'?'已打开多对一。多名满 18 岁角色对应一名满 18 岁对象。可选带伴侣参加。所有人都要同意。':spec.size==='manyToMany'?'已打开多对多。双方各有多人。所有相关人都必须满 18 岁且都同意。':spec.size==='car'?'已打开车上见面或同行。可选私约或带伴侣。对方可拒绝或中途下车。':spec.size==='place'?'已打开'+spec.name+'见面或同行。可选私约、公开同行或带伴侣。对方可拒绝或中途离开。':spec.size==='foreign'?'已打开与外国人的见面、同行或线上联络。可选私约、公开或带伴侣。对方可拒绝或中途离开。':spec.size==='elder'?'已打开与老年人的见面、同行或谈心。双方都必须满 18 岁。对方可拒绝或中途离开。':spec.size==='same'?'已打开与同性的见面、同行或谈心。双方都必须满 18 岁。对方可拒绝或中途离开。':spec.size==='job'?'已打开与不体面工作的人的见面、同行或谈心。双方都必须满 18 岁。对方可拒绝或中途离开。':'已进入'+spec.name+'。请选择场所和对象。对方可以拒绝，进行中也可以停下。');
    });
    if(out.ok&&extra.peerId){
      pickSel.peer=extra.peerId;
      pickSel.interact=[extra.peerId];
    }
    return out;
  }
  function startUrge(){
    if(!visible())return bad('性瘾状态只对满 18 岁、已开启成人剧情的本人开放。');
    if(!urgeOn())return bad('当前没有记下性瘾状态。');
    if(openRound())return bad('还有未结束的回合，请先完成或取消。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:'urge-'+S().day,kind:'urge',day:S().day,step:'choose',status:'open'};
      r.urge.urgeDay=S().day;
      return good('今日冲动提示已打开。你可以拒绝、改做普通往来、求助或暂停。');
    });
  }
  function setUrge(on){
    if(!visible())return bad('性瘾状态只对满 18 岁、已开启成人剧情的本人开放。');
    return transact(()=>{
      const r=edit();
      if(on){
        r.urge={on:true,since:S().day,countDay:S().day,count:0,cooldownUntil:0,helpDay:r.urge?.helpDay||0,ignored:0};
        return good('已记下性瘾状态。每天会有冲动提示，可拒绝、冷却、求助或暂停。');
      }
      r.urge={...(r.urge||{}),on:false,ended:S().day};
      return good('已结束性瘾状态。之后不再弹出冲动提示。');
    });
  }
  function choose(action,extra={}){
    const a=actor();
    const cur=openRound();
    if(!visible(a)||!cur)return bad('当前没有进行中的回合。');
    if(action==='cancel'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:'本人取消'};
        if(cur.kind==='review'&&r.lastSettle)r.lastSettle.reviewPending=false;
        if(cur.kind==='online'&&cur.inviteId){
          const row=r.onlineInbox.find(x=>x&&x.id===cur.inviteId);
          if(row)row.status='cancelled';
        }
        return good('已取消本回合，不记完成。今天可以改开别的回合。');
      });
    }
    if(cur.kind==='practice')return choosePractice(cur,action,extra);
    if(cur.kind==='follow')return chooseFollow(cur,action);
    if(cur.kind==='letter')return chooseLetter(cur,action);
    if(cur.kind==='meet')return chooseMeet(cur,action,extra);
    if(cur.kind==='cosplay')return chooseCosplay(cur,action,extra);
    if(cur.kind==='online')return chooseOnline(cur,action,extra);
    if(cur.kind==='urge')return chooseUrge(cur,action);
    if(cur.kind==='pact')return choosePact(cur,action,extra);
    if(cur.kind==='interact')return chooseInteract(cur,action,extra);
    if(cur.kind==='review')return chooseReview(cur,action);
    return chooseVenue(cur,action,extra);
  }
  function finishRound(cur,result,follow){
    const r=edit();
    r.rounds.current={...cur,status:'done',step:'done',result};
    r.rounds[cur.kind==='practice'?'practice-'+cur.category:cur.meet||cur.kind]=S().day;
    if(cur.kind==='practice')r.practice[cur.category]=S().day;
    if(cur.kind==='meet')r.meets[cur.meet]=S().day;
    if(follow)r.followups.push({day:S().day,due:S().day+1,kind:cur.meet||cur.kind,category:cur.category||'',peerId:cur.peerId||(cur.peerIds||[])[0]||'',result,done:false,secret:cur.meet==='secret',discovered:cur.discovered===true});
    const doneCount=Object.keys(r.practice||{}).length;
    if(doneCount>=3)desk()?.stamp?.(actor().id,'practice-three');
    if(venues[cur.kind]){
      desk()?.stamp?.(actor().id,'venue-round');
      const r2=edit();if(!obj(r2.venueDone))r2.venueDone={};
      r2.venueDone[cur.kind]=S().day;
      if(Object.keys(r2.venueDone).length>=3)desk()?.stamp?.(actor().id,'venue-three');
    }
    if(cur.kind==='meet')desk()?.stamp?.(actor().id,'meet-any');
    if(cur.meet==='swap')desk()?.stamp?.(actor().id,'meet-swap');
    if(cur.kind==='cosplay')desk()?.stamp?.(actor().id,'cosplay-round');
    if(cur.kind==='online')desk()?.stamp?.(actor().id,'online-meet');
    const cats=catsOf(cur);
    const ids=[...new Set([actor()?.id,cur.peerId,...(cur.peerIds||[])].filter(id=>id&&person(id)))];
    const group=ids.map(person);
    const expBefore=experienceBundle(actor().id,cats);
    const before=new Map(ids.map(id=>[id,cats.map(cat=>categoryTimes(id,cat))]));
    const healthBefore=window.M3174ProfileHealth?.read?.(E(),actor().id)?.overall;
    noteExperience(cur);
    // The profile ledger is the source of truth; the desk copies what it really recorded.
    const ledger=group.length>1&&typeof window.M3Experience?.record==='function';
    const countsFor=id=>cur.noCount?{}:ledger
      ?Object.fromEntries(cats.map((cat,i)=>[cat,Math.max(0,categoryTimes(id,cat)-before.get(id)[i])]))
      :plannedCounts(cats,group,person(id));
    for(const id of ids){noteDeskCount(id,cur);noteDeskTotals(id,countsFor(id),ids.length-1);}
    const settled=settleRound({...cur,categories:cats,category:cats[0]||cur.category||'',categoryCounts:countsFor(actor().id)},expBefore,healthBefore);
    if(settled){
      result=result+'。'+settled;
      const row=edit();
      if(row.rounds?.current)row.rounds.current={...row.rounds.current,result};
    }
    if(cats.length&&!cur.noCount)noteUrgeUse();
    return result;
  }
  // Shared by the preview and the settlement, so both always show the same price.
  function roundCost(kind,venueId,catCount,peerCount){
    const talkOnly=!catCount&&kind!=='practice';
    return {
      energyCost:talkOnly?2:kind==='practice'?3:peerCount>2?6:4,
      fee:venueId==='hotel'||kind==='hotel'?80:venueId==='club'||kind==='club'?40:talkOnly&&!venues[kind]?0:20
    };
  }
  function settleRound(cur,expBefore={list:[],index:0,level:0,times:0,label:'经验'},healthBefore){
    const a=actor();
    if(!a)return '';
    const peerIds=[...new Set([cur.peerId,...(cur.peerIds||[])].filter(id=>id&&id!==a.id))];
    const peersNow=peerIds.map(person).filter(Boolean);
    const peopleCount=1+peersNow.length;
    const times=count(read().stats?.rounds);
    const cats=catsOf(cur);
    const rolled=cur.categoryCounts||{};
    const expAfter=experienceBundle(a.id,cats);
    const quoted=roundCost(cur.kind,cur.venue,cats.length,peersNow.length);
    const peopleNow=[a,...peersNow].filter(Boolean);
    const energyCost=cats.length&&N().energyCost?N().energyCost(a.id,quoted.energyCost,{intimacyPartners:peopleNow}).cost:quoted.energyCost;
    const fee=quoted.fee;
    let energySpent=0,feePaid=false,healthLost=0;
    const notes=[];
    const energyBefore=N().getEnergy?.(a.id);
    if(Number.isFinite(energyBefore)&&N().spendEnergy){
      const spent=N().spendEnergy(a.id,quoted.energyCost,'安排台',cats.length?{intimacyPartners:peopleNow}:{});
      energySpent=Number(spent.spent)||0;
      notes.push('精力 '+spent.before+' → '+spent.after+'（−'+spent.spent+'）');
    }else if(Number.isFinite(energyBefore)&&N().setEnergy){
      const after=Math.max(0,energyBefore-energyCost);
      N().setEnergy(a.id,after);
      energySpent=energyBefore-after;
      notes.push('精力 '+energyBefore+' → '+after+'（−'+(energyBefore-after)+'）');
    }
    if(fee&&N().pay){
      const paid=N().pay(fee,a.id,{source:'personal'});
      feePaid=Boolean(paid);
      notes.push(paid?'金钱 −¥'+fee:'金钱不足，本次未扣费');
    }else if(!fee)notes.push('金钱不变');
    const health=window.M3174ProfileHealth;
    const healthStart=Number.isFinite(healthBefore)?healthBefore:health?.read?.(E(),a.id)?.overall;
    const healthEnd=health?.read?.(E(),a.id)?.overall;
    if(Number.isFinite(healthStart)&&Number.isFinite(healthEnd)&&healthEnd!==healthStart){
      healthLost=healthStart-healthEnd;
      notes.push('健康 '+healthStart+' → '+healthEnd+'（−'+(healthStart-healthEnd)+'）');
      if(healthEnd<=0)notes.push('健康已到 0，只提示，不阻拦');
    }else notes.push('健康不变');
    const pref=cats.some(cat=>preferred(a.id).includes(cat));
    const known=peersNow.some(p=>N().known?.(p.id));
    let score=3+(pref?1:0)+(known?1:0)-(cur.discovered?2:0)-(peersNow.length>3?1:0);
    score=Math.max(1,Math.min(5,score));
    const satisfy=['','失望','不太满意','一般','满意','很满意'][score];
    const experience=score>=5?'轻松顺利':score>=4?'顺利':score>=3?'平常':score>=2?'有些别扭':'扫兴';
    const again=score>=3;
    const rapportDelta=score>=4?3:score===3?1:score===2?-1:-3;
    const relNotes=[];
    for(const p of peersNow){
      const before=N().rapport?.(p.id);
      let changed=0;
      if(N().adjustRapport)changed=N().adjustRapport(p.id,rapportDelta);
      else if(rapportDelta>0&&N().gainRapport)changed=N().gainRapport(p.id,rapportDelta);
      const after=N().rapport?.(p.id);
      relNotes.push(p.name+' 关系 '+(Number.isFinite(before)?before+' → '+after:('变化 '+changed)));
      const r=edit();
      if(!obj(r.reviews))r.reviews={};
      r.reviews[p.id]={day:S().day,score,satisfy,experience,again,rapport:after};
    }
    if(!peersNow.length)relNotes.push('关系不变');
    notes.push(...relNotes);
    for(const row of expAfter.list){
      const before=expBefore.list.find(item=>item.cat===row.cat)||{level:0,times:0};
      notes.push('经验度 '+row.label+' '+before.level+' → '+row.level+' · 分类次数 '+before.times+' → '+row.times);
    }
    notes.push('经验指数 '+expBefore.index+' → '+expAfter.index);
    notes.push('人数 '+peopleCount);
    notes.push('累计次数 '+times);
    notes.push('满意度 '+score+'/5 · '+satisfy);
    notes.push('体验 '+experience);
    if(peersNow.length)notes.push(again?'对方愿意再约':'对方这两天不想再约');
    const summary=notes.join('；');
    const gain=[],spent=[],scoreRows=[];
    gain.push(['安排台次数','+1 次']);
    gain.push(['本次人数',peopleCount+' 人'+(peersNow.length?'（含本人）':'')]);
    for(const row of expAfter.list){
      const before=expBefore.list.find(item=>item.cat===row.cat)||{times:0,level:0};
      if(Number(rolled[row.cat])>0)gain.push([categoryNames[row.cat]||row.cat,'+'+rolled[row.cat]+' 次']);
      if(row.level!==before.level)gain.push([(categoryNames[row.cat]||row.cat)+'经验',before.level+' → '+row.level]);
    }
    if(expAfter.index!==expBefore.index)gain.push(['经验指数',expAfter.index>=expBefore.index?'+'+(expAfter.index-expBefore.index)+' 点':String(expAfter.index)]);
    if(energySpent)spent.push(['精力','−'+energySpent+' 点']);
    if(feePaid)spent.push(['个人钱包','−¥'+fee]);
    else if(fee&&N().pay)spent.push(['个人钱包','余额不足，未扣费']);
    if(healthLost>0)spent.push(['个人健康度','−'+healthLost+' 点']);
    for(const line of notes){
      const rel=line.match(/^(.+) 关系 (\d+) → (\d+)/);
      if(!rel)continue;
      const delta=Number(rel[3])-Number(rel[2]);
      if(delta>0)gain.push([rel[1]+' 关系','+'+delta+' 点']);
      else if(delta<0)spent.push([rel[1]+' 关系','−'+(-delta)+' 点']);
    }
    scoreRows.push(['满意度',score+'/5 · '+satisfy]);
    scoreRows.push(['体验',experience]);
    if(peersNow.length)scoreRows.push(['再约','对方'+(again?'愿意再约':'这两天不想再约')]);
    const r=edit();
    const healthLine=notes.find(line=>line.startsWith('健康 '))||'健康不变';
    const energyLine=notes.find(line=>line.startsWith('精力 '))||'精力未记录';
    r.lastSettle={day:S().day,summary,score,satisfy,experience,again,people:peopleCount,times,peerId:peerIds[0]||'',expBefore:expBefore.level,expAfter:expAfter.level,expIndex:expAfter.index,categoryTimes:r.stats.categoryTimes,expLabel:expAfter.label,closed:false,reviewPending:peersNow.length>0,receipt:{gain,spent,score:scoreRows},expected:[
      ['精力','预计 −'+energyCost+' 点 · 实际 '+energyLine.replace(/^精力 /,'')],
      ['金钱','预计 '+(fee?'−¥'+fee:'不扣费')+' · 实际 '+(notes.find(line=>line.startsWith('金钱'))||'金钱不变').replace(/^金钱 /,'')],
      ['健康','预计按分类扣减 · 实际 '+healthLine.replace(/^健康 /,'')],
      ['次数','预计 +1 · 实际 +1（累计 '+times+'）'],
      ['经验指数','预计增加 · 实际 '+expBefore.index+' → '+expAfter.index],
      ['满意度','完成后评定 · 实际 '+score+'/5 · '+satisfy]
    ]};
    return summary;
  }
  function showDeskSettle(){
    const settle=read().lastSettle;
    if(!settle?.receipt||settle.closed)return;
    document.getElementById('m3186Settlement')?.remove();
    document.getElementById('a5SettleMask')?.remove();
    const el=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
    const receipt=el('aside');receipt.id='m3186Settlement';receipt.classList.add('a5-settle-sheet');receipt.setAttribute('aria-label','安排台结算');
    const head=el('header'),status=el('h2','安排台结算'),close=el('button','收起');
    close.type='button';close.className='btn-subtle';close.setAttribute('aria-label','收起结算');
    const dismiss=()=>{const row=edit();if(row.lastSettle)row.lastSettle.closed=true;receipt.remove();document.getElementById('a5SettleMask')?.remove();};
    close.onclick=dismiss;head.append(status,close);receipt.append(head);
    const grid=el('div');grid.className='m3186-settlement-columns';
    for(const [title,rows] of [['获得',settle.receipt.gain],['消耗',settle.receipt.spent],['本次评分',settle.receipt.score]]){
      const col=el('section');col.append(el('h3',title));
      if(rows?.length){
        const list=el('dl');
        for(const [k,v] of rows){const line=el('div');line.append(el('dt',k),el('dd',v));list.append(line);}
        col.append(list);
      }else col.append(el('p','无'));
      grid.append(col);
    }
    receipt.append(grid);
    if(settle.expected){
      const compare=el('section');compare.className='a5-compare';
      compare.append(el('h3','预计与实际'));
      const list=el('dl');
      for(const [k,v] of settle.expected){const line=el('div');line.append(el('dt',k),el('dd',v));list.append(line);}
      compare.append(list);receipt.append(compare);
    }
    const actions=el('div');actions.className='county-choices';
    const review=el('button','复盘这次安排');review.type='button';review.className='btn-primary';
    review.onclick=()=>{
      dismiss();
      const out=startReview();
      lastNote=out.msg||'';
      if(out.ok)refreshDesk();
    };
    const stats=el('button','查看次数统计');stats.type='button';stats.className='btn-subtle';
    stats.onclick=()=>{dismiss();window.N2?.openOwnProfile?.(window.GameUI);};
    actions.append(review,stats);receipt.append(actions);
    const mask=el('div');mask.id='a5SettleMask';mask.className='a5-settle-mask';
    mask.onclick=dismiss;
    document.body.append(mask,receipt);
  }
  function previewPlan(cur,venueId,cats,peerIds){
    const a=actor();
    const peersNow=(peerIds||[]).map(person).filter(p=>p&&p.id!==a?.id);
    const quoted=roundCost(cur?.kind,venueId,cats.length,peersNow.length);
    const people=[a,...peersNow].filter(Boolean);
    const energyCost=cats.length&&N().energyCost?N().energyCost(a.id,quoted.energyCost,{intimacyPartners:people}).cost:quoted.energyCost;
    const fee=quoted.fee;
    const health=window.M3174ProfileHealth;
    const wear=health?.batch&&cats.length?health.batch(people.map(person=>({person,counts:plannedCounts(cats,people,person)})),people):[];
    return {people,peersNow,cats,energyCost,fee,wear,items:Math.max(cats.length,1),income:0};
  }
  function previewMarkup(){
    return `<section class="a5-preview" id="a5DeskPreview" aria-label="扣减预览">
      <p class="item-desc" id="a5DeskQuote" role="status">预计完成 0 项 · 预计收入 ¥0 · 本人确认 0/1</p>
      <div class="m3186-settlement-columns" id="a5DeskPreviewCols"></div>
      <div id="a5DeskWear" class="m3212-wear" hidden></div>
      <div class="a5-confirm-list" id="a5DeskConfirm"></div>
    </section>`;
  }
  function fillPreview(root,cur){
    const box=root.querySelector('#a5DeskPreview');
    if(!box||!cur)return;
    const cats=cur.kind==='meet'?(root.querySelector('[data-a5-meet-cat]')?[...root.querySelectorAll('[data-a5-meet-cat]:checked')].map(el=>el.value):meetCats)
      :cur.kind==='cosplay'?[...root.querySelectorAll('[data-a5-cos-cat]:checked')].map(el=>el.value)
      :cur.kind==='online'?[...root.querySelectorAll('[data-a5-online-cat]:checked')].map(el=>el.value)
      :[...root.querySelectorAll('[data-a5-venue-cat]:checked')].map(el=>el.value);
    const venueId=cur.kind==='meet'?(chosen(root,'[data-a5-meet-venue]')||meetVenue):cur.kind==='cosplay'?chosen(root,'[data-a5-cos-venue]'):cur.kind||'';
    const mate=cur.kind==='meet'&&withMate(meetKinds[cur.meet])?currentPartner()?.id:'';
    const peerIds=cur.kind==='meet'?[mate].filter(Boolean).concat(pickSel.meet.length?pickSel.meet:[...root.querySelectorAll('[data-a5-meet-peer]:checked')].map(el=>el.value))
      :cur.kind!=='meet'&&venues[cur.kind]&&venueMode==='solo'?[]:[root.querySelector('[data-a5-peer]')?.value||pickSel.peer].filter(Boolean);
    const plan=previewPlan(cur,venueId,cats,peerIds);
    const quote=root.querySelector('#a5DeskQuote');
    const confirmed=[...root.querySelectorAll('[data-a5-self-confirm]:checked')].length;
    const needed=1+plan.peersNow.length;
    const wait=cur.kind==='meet'&&!venueId?'请先选择场所':!cats.length?'请先选择分类':(cur.kind==='meet'&&!peerIds.length?'请先选择对象':confirmed<needed?'请勾选各方确认':'可以确认并结算');
    if(quote)quote.textContent=wait+' · 预计完成 '+plan.items+' 项 · 预计消耗 精力 '+plan.energyCost+' 点'+(plan.fee?'、¥'+plan.fee:'')+' · 确认 '+confirmed+'/'+needed+(cats.length?' · '+catLabel(cats):'');
    const cols=root.querySelector('#a5DeskPreviewCols');
    if(cols){
      const planned=plannedCounts(cats,plan.people,actor());
      const gain=[['安排台次数','+1 次'],['本次人数',plan.people.length+' 人'+(plan.people.length>1?'（含本人）':'')],...cats.map(cat=>[categoryNames[cat]||cat,planned[cat]?'+'+planned[cat]+' 次':'不适用，不计次']),...(plan.people.length>1&&cats.length?[['经验指数','完成后增加']]:[])];
      const spent=[['精力','−'+plan.energyCost+' 点'],['个人钱包',plan.fee?'−¥'+plan.fee:'不扣费']];
      cols.innerHTML=[['预计获得',gain],['预计消耗',spent]].map(([title,rows])=>`<section><h3>${title}</h3><dl>${rows.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`).join('');
    }
    const wear=root.querySelector('#a5DeskWear');
    if(wear&&window.M3174ProfileHealth?.renderWearDetails)window.M3174ProfileHealth.renderWearDetails(wear,E(),plan.wear);
    const list=root.querySelector('#a5DeskConfirm');
    if(list){
      const keep=new Set([...list.querySelectorAll('[data-a5-self-confirm]:checked')].map(el=>el.value));
      list.innerHTML=`<label class="a5-chip"><input type="checkbox" data-a5-self-confirm value="${esc(actor()?.id||'')}"${keep.has(actor()?.id)?' checked':''}><span>${esc(actor()?.name||'本人')} · 本人确认</span></label>`+
        plan.peersNow.map(p=>`<label class="a5-chip"><input type="checkbox" data-a5-self-confirm value="${esc(p.id)}"${keep.has(p.id)?' checked':''}><span>${esc(p.name)} · 对方确认</span></label>`).join('');
    }
    const ready=confirmed===needed&&(cur.kind==='meet'?peerIds.length>0&&Boolean(venueId):true)&&cats.length>0;
    root.querySelectorAll('[data-a5-meet-invite],[data-a5-venue-solo],[data-a5-venue-peer],[data-a5-cos-invite],[data-a5-online-invite]').forEach(btn=>{
      if(btn.matches('[data-a5-venue-solo]'))btn.disabled=!(cats.length&&root.querySelector('[data-a5-self-confirm][value="'+(actor()?.id||'')+'"]:checked'));
      else if(btn.matches('[data-a5-venue-peer]'))btn.disabled=!(ready&&peerIds.length);
      else btn.disabled=!ready;
      if(btn.matches('[data-a5-venue-solo]'))btn.textContent='独自确认并结算';
      else if(btn.matches('[data-a5-venue-peer]'))btn.textContent='约人确认并结算';
      else if(btn.matches('[data-a5-meet-invite],[data-a5-cos-invite],[data-a5-online-invite]'))btn.textContent='确认并结算';
    });
    const venueWait=root.querySelector('#a5VenueWait');
    if(venueWait)venueWait.textContent=wait;
  }
  function choosePractice(cur,action,extra){
    const a=actor(),cat=cur.category;
    if(action==='solo'){
      return transact(()=>{
        const lv=level(a.id,cat),pref=preferred(a.id).includes(cat),trained=training(a.id,cat);
        const gain=1+(pref?1:0)+(trained?1:0)+(lv>=10?1:0);
        const r=edit();r.practiceScore=count(r.practiceScore)+gain;
        const result='独自练习完成 · '+categoryNames[cat]+' · 本次进度 +'+gain+(pref?' · 偏好吻合':'')+(trained?' · 培训加成':'');
        finishRound({...cur,category:cat},result,true);
        return good(result+'。明天可以复查，或改练另一项。');
      });
    }
    if(action==='train'){
      if(level(a.id,cat)<3&&!training(a.id,cat))return bad('经验或培训还不够，先独自练习或去怡红院报名。');
      window.M3125CategorySchool?.open?.(window.GameUI);
      return transact(()=>{
        finishRound({...cur,category:cat,noCount:true},'已转到分类培训 · '+categoryNames[cat],true);
        return good('已打开怡红院培训。练完后明天可复查。');
      });
    }
    if(action==='invite'){
      const peer=N().lookup?.(extra.peerId);
      if(!peer||!ageOk(peer))return bad('请选择一位满 18 岁的已知对象。');
      if(desk()?.refusedToday?.(a,cur.venue||'practice',peer.id,'practice'))return bad('对方今天已谢绝，明天可以再约。');
      if(!accepted(peer.id).includes(cat)){
        return transact(()=>{
          desk()?.noteRefusal?.(a,'practice',peer.id,'practice');
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,result:'对方谢绝'};
          r.followups.push({day:S().day,due:S().day+1,kind:'practice',category:cat,peerId:peer.id,result:'对方谢绝',done:false});
          return good(peer.name+' 谢绝了这项分类。今天不能再约同一人，明天可回访或改约别人。');
        });
      }
      return transact(()=>{
        const bothPref=preferred(a.id).includes(cat)&&preferred(peer.id).includes(cat);
        const result='双方确认完成 · '+categoryNames[cat]+(bothPref?' · 双方偏好吻合，后续更容易再约':' · 已记下后续');
        finishRound({...cur,category:cat,peerId:peer.id},result,true);
        return good(result+'。');
      });
    }
    if(action==='advanced'){
      if(level(a.id,cat)<10&&!training(a.id,cat))return bad('加练需要这项分类经验达到 10，或正在培训。');
      return transact(()=>{
        const r=edit();r.practiceScore=count(r.practiceScore)+2;
        finishRound({...cur,category:cat},'加练完成 · '+categoryNames[cat],true);
        return good('加练已记下。明天可以再练或改约。');
      });
    }
    return bad('请选择练习方式。');
  }
  function chooseVenue(cur,action,extra){
    const a=actor(),venue=venues[cur.kind];
    if(!venue)return bad('没有这个场所回合。');
    if(action==='leave'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:'离开，未完成'};
        return good('已离开'+venue.name+'，今天还可以再进一次。');
      });
    }
    if(action==='stay'){
      return transact(()=>{
        finishRound(cur,venue.name+' · 只停留，未进入下一步',true);
        return good('已记下只停留。明天可回访，也可改做别的安排。');
      });
    }
    if(action==='talk'){
      return transact(()=>{
        finishRound(cur,venue.name+' · 只交谈，未进入下一步',true);
        desk()?.stamp?.(actor().id,'venue-talk');
        return good('已记下只交谈。对方没有被要求进入下一步。明天可回访。');
      });
    }
    if(action==='later'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:'改日再来'};
        r.followups.push({day:S().day,due:S().day+1,kind:cur.kind,result:'改日再来',done:false});
        return good('已改到明天再来'+venue.name+'。');
      });
    }
    if(action==='category'){
      const cats=pickedCategories(extra);
      const cat=cats[0]||'';
      if(!cats.length)return bad('请至少选择一项已接受的分类。');
      if(cats.some(item=>!venue.cats.includes(item)))return bad('这个场所本回合不开放这项分类。');
      if(cats.some(item=>!accepted(a.id).includes(item)))return bad('这项分类不在你的接受范围里。');
      const peer=extra.peerId?N().lookup?.(extra.peerId):null;
        if(extra.peerId){
        if(!peer||!ageOk(peer))return bad('请选择一位满 18 岁的已知对象。');
        const shared=mutualCats(cats,[peer.id]);
        if(!shared.length)return bad('所选分类都不在双方接受范围里。可改选已接受的分类，不会因此记为谢绝。');
        cats.splice(0,cats.length,...shared);
      }
      return transact(()=>{
        const pref=cats.some(item=>preferred(a.id).includes(item));
        const trained=cats.some(item=>training(a.id,item)||level(a.id,item)>=10);
        const result=venue.name+'完成 · '+catLabel(cats)+(pref?' · 偏好吻合':'')+(trained?' · 经验或培训让后续可选加练':'')+(peer?' · 对象 '+peer.name:' · 独自完成');
        finishRound({...cur,category:cats[0]||cat,categories:cats,peerId:peer?.id||''},result,true);
        return good(result+'。事后可在安排台做选择，明天有后续。');
      });
    }
    return bad('请选择停留、按分类进行，或离开。');
  }
  function venueCats(venueId){
    if(venueId==='online')return Object.keys(categoryNames);
    return venues[venueId]?.cats||[];
  }
  function specialReady(id,cat){
    return !blockedCats.includes(cat);
  }
  function refuseReason(peer,cat,spec,venueId){
    if(!peer||!ageOk(peer)||!N().playable?.(peer))return '未满 18 岁或不可参加';
    if(desk()?.refusedToday?.(actor(),venueId,peer.id,spec? 'meet':'round'))return '今天已谢绝';
    const prior=read().reviews?.[peer.id];
    if(prior&&prior.again===false&&Number(prior.day)>=S().day-2)return '上次体验不好，这两天不想再约';
    if(!specialReady(peer.id,cat))return '特殊分类经验或培训不足';
    if(spec?.anon&&peer.anonymousPreference===false)return '不接受匿名';
    if(venueId==='hotel'&&peer.n2HotelPreference===false)return '不接受酒店邀约';
    return '';
  }
  function partnerRefuse(partner,cat,spec){
    const p=person(partner.id);
    if(!p||!ageOk(p))return '伴侣未满 18 岁';
    if(partnerSpace()>0)return '留白期内伴侣安排不可用';
    if(!accepted(p.id).includes(cat))return '';
    if(spec.partner==='swap'){
      const mode=window.HouseholdRelations?.openMode?.(p);
      if(mode==='no'||p.openRelationshipPreference===false)return '伴侣不同意开放或交换';
    }
    return '';
  }
  function discoveryHit(venueId,peerId){
    const pub=meetKinds.secret.venues.includes(venueId)&&venues[venueId]&&['park','nightmarket','club','teahouse'].includes(venues[venueId].scene);
    const salt=(S().day*13+(peerId||'').length+(venueId||'').length)%5;
    if(read().radioPending===S().day)return true;
    if(pub)return salt<=1;
    return salt===0;
  }
  function bumpRelation(kind){
    const r=edit();
    r.relationNote={day:S().day,kind,pending:true};
    if(kind==='break')r.pauseUntil=S().day+7;
    if(kind==='friction')r.frictionUntil=S().day+3;
  }
  function chooseMeet(cur,action,extra){
    const spec=meetKinds[cur.meet];
    if(!spec)return bad('没有这种约法。');
    if(action==='later'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:'改日再约'};
        r.followups.push({day:S().day,due:S().day+1,kind:cur.meet,category:cur.category||'',peerId:(cur.peerIds||[])[0]||'',result:'改日再约',done:false});
        return good('已改到明天。今天可以取消，也可以改做别的安排。');
      });
    }
    if(action!=='invite')return bad('请选择场所、分类和对象后发出邀请，或改日、取消。');
    const venueId=extra.venue||cur.venue;
    const cats=pickedCategories(extra);
    const cat=cats[0]||'';
    const venue=venues[venueId];
    if(!venue||!spec.venues.includes(venueId))return bad('请选择这项约法可用的场所。');
    if(venue.period!=null&&S().period!==venue.period)return bad(venue.name+'只在晚上开放。');
    if(!cats.length)return bad('请至少选择一项已接受的分类。');
    if(cats.some(item=>!venue.cats.includes(item)))return bad('这个场所本回合不开放这项分类。');
    if(cats.some(item=>!accepted(actor().id).includes(item)))return bad('这项分类不在你的接受范围里。');
    if(cats.some(item=>!specialReady(actor().id,item)))return bad('特殊分类需要经验或培训后才能提出。');
    let ids=[...new Set((extra.peerIds||[]).filter(Boolean))];
    const partner=currentPartner();
    if(spec.partner==='join'||spec.partner==='swap'){
      if(!partner)return bad('当前没有现任伴侣。');
      if(!ids.includes(partner.id))ids=[partner.id,...ids];
    }
    if(spec.partner==='hide'){
      if(!partner)return bad('当前没有现任伴侣。');
      ids=ids.filter(id=>id!==partner.id);
    }
    const others=ids.filter(id=>id!==partner?.id||spec.partner==='none'||spec.partner==='hide');
    const needOthers=spec.partner==='join'?0:spec.need;
    if(spec.partner==='join'){
      if(ids.filter(id=>id!==partner.id).length>spec.max)return bad('带着伴侣时最多再约一人。');
    }else if(others.length<needOthers||ids.length>spec.max+(spec.partner==='swap'?1:0)){
      return bad(spec.name+'需要 '+spec.need+' 到 '+spec.max+' 位满 18 岁对象。');
    }
    const people=ids.map(person);
    if(people.some(p=>!p||!ageOk(p)))return bad('所有参与者都必须满 18 岁。');
    if(spec.partner==='swap'&&ids.length!==3)return bad('交换伴侣需要现任和另外两位满 18 岁对象，且各方都要确认。');
    const shared=mutualCats(cats,ids);
    if(!shared.length)return bad('所选分类都不在各方接受范围里。只进行大家都接受的分类，不会因此记为谢绝。');
    cats.splice(0,cats.length,...shared);
    const refusals=[];
    if(spec.partner==='join'||spec.partner==='swap'){
      const why=cats.map(item=>partnerRefuse(partner,item,spec)).find(Boolean);
      if(why)refusals.push({id:partner.id,name:partner.name,why});
    }
    for(const p of people){
      if((spec.partner==='join'||spec.partner==='swap')&&p.id===partner.id)continue;
      const why=cats.map(item=>refuseReason(p,item,spec,venueId)).find(Boolean);
      if(why)refusals.push({id:p.id,name:p.name,why});
    }
    if(refusals.length){
      return transact(()=>{
        for(const row of refusals)desk()?.noteRefusal?.(actor(),venue.scene,row.id,cur.meet);
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',venue:venueId,category:cat,categories:cats,peerIds:ids,result:refusals.map(x=>x.name+'谢绝（'+x.why+'）').join('；')};
        r.meets[cur.meet]=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:cur.meet,category:cat,peerId:refusals[0].id,result:'对方谢绝',done:false});
        if(spec.partner==='swap'||spec.partner==='join')bumpRelation('friction');
        return good(spec.name+'未成立：'+refusals.map(x=>x.name+' · '+x.why).join('；')+'。今天不能再向同一人提出。明天可回访或改约。');
      });
    }
    return transact(()=>{
      const pref=cats.some(item=>preferred(actor().id).includes(item));
      const trained=cats.some(item=>training(actor().id,item)||level(actor().id,item)>=10);
      let discovered=false,result=spec.name+'完成 · '+venue.name+' · '+catLabel(cats)+(pref?' · 偏好吻合':'')+(trained?' · 经验或培训已计入':'');
      if(spec.anon)result+=' · 双方可保持匿名，也可在事后选择公开称呼';
      if(spec.public)result+=' · 公开场合，事后可能被问起';
      if(spec.partner==='join')result+=' · 伴侣知情并同行';
      if(spec.partner==='swap'){
        result+=' · 各方均已确认';
        const mode=window.HouseholdRelations?.openMode?.(person(partner.id));
        if(mode!=='yes'&&mode!=='trial'){
          bumpRelation('friction');
          result+=' · 事后出现关系摩擦，需要谈心或暂停';
        }
      }
      if(spec.partner==='hide'){
        discovered=discoveryHit(venueId,ids[0]);
        if(discovered){
          bumpRelation(S().day%2===0?'break':'friction');
          result+=' · 伴侣已经发现，关系进入处理';
          desk()?.stamp?.(actor().id,'meet-secret-handle');
        }else result+=' · 伴侣尚未知情，次日可能被问起';
      }
      finishRound({...cur,venue:venueId,category:cat,categories:cats,peerIds:ids,peerId:ids[0]||'',discovered},result,true);
      return good(result+'。事后可选择谈心、暂停或到此为止。明天还能回访或改日再约。');
    });
  }
  function ownedClothes(){
    const slots=window.M3Body?.slots?.(actor()?.id)||{};
    return Object.values(slots).filter(Boolean).map(it=>it.name||it.id);
  }
  function chooseCosplay(cur,action,extra){
    if(action==='shop'){
      window.N2Street?.openShop?.(window.GameUI,'clothing');
      return good('已打开服装店。选好服装后可回到本回合继续。');
    }
    if(action!=='invite')return bad('请选角色或服装、场所和对象后发出邀请，或取消。');
    const role=extra.role||cur.role;
    if(!Object.hasOwn(cosplayRoles,role))return bad('请选择服装或角色。');
    if(role==='owned'&&!ownedClothes().length)return bad('当前没有装备服装。可先打开服装店，或改选角色。');
    const venueId=extra.venue||'park';
    if(venueId!=='online'&&!venues[venueId])return bad('请选择场所或线上。');
    if(venues[venueId]?.period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    const cats=pickedCategories(extra);
    const cat=cats[0]||accepted(actor().id)[0]||'';
    if(!cats.length||cats.some(item=>!accepted(actor().id).includes(item)))return bad('这项分类不在你的接受范围里。');
    const peer=person(extra.peerId);
    if(!peer||!ageOk(peer))return bad('请选择一位满 18 岁的已知对象。');
    const shared=mutualCats(cats,[peer.id]);
    if(!shared.length)return bad('所选分类都不在双方接受范围里。可改选已接受的分类，不会因此记为谢绝。');
    cats.splice(0,cats.length,...shared);
    const why=cats.map(item=>refuseReason(peer,item,{anon:venueId==='online'&&extra.mode==='anonymous'},venueId==='online'?'online':venueId)).find(Boolean);
    if(why){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),venueId,peer.id,'cosplay');
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',role,venue:venueId,peerId:peer.id,result:peer.name+'谢绝'};
        r.rounds.cosplay=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'cosplay',category:cat,peerId:peer.id,result:'对方谢绝',done:false});
        return good(peer.name+' 谢绝了这次 cosplay 邀约（'+why+'）。今天不能再约同一人。明天可回访或改约。');
      });
    }
    return transact(()=>{
      const clothes=role==='owned'?ownedClothes().join('、'):cosplayRoles[role];
      const result='cosplay 完成 · '+clothes+' · '+(venueId==='online'?'线上':venues[venueId].name)+' · '+peer.name;
      finishRound({...cur,role,venue:venueId,peerId:peer.id,category:cat,categories:cats},result,true);
      const r=edit();r.rounds.cosplay=S().day;
      return good(result+'。事后可回访，明天还能再约或改角色。');
    });
  }
  function seedInbox(){
    if(!visible())return;
    const rec=read();
    if((rec.onlineInbox||[]).some(x=>x&&x.day===S().day))return;
    const pool=peers();
    if(!pool.length)return;
    const from=pool[S().day%pool.length];
    const r=edit();
    if(r.onlineInbox.some(x=>x&&x.day===S().day))return;
    r.onlineInbox.push({id:'in-'+S().day+'-'+from.id,from:from.id,mode:S().day%2?'anonymous':'private',day:S().day,status:'pending'});
  }
  function chooseOnline(cur,action,extra){
    if(action==='later'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:'改日再约'};
        r.followups.push({day:S().day,due:S().day+1,kind:'online',peerId:cur.peerId||'',result:'改日再约',done:false});
        return good('已改到明天。今天可以取消，也可以处理别的安排。');
      });
    }
    if(action==='decline'){
      const invite=(read().onlineInbox||[]).find(x=>x&&x.id===(extra.inviteId||cur.inviteId)&&x.status==='pending');
      if(!invite)return bad('当前没有待处理的线上邀约。');
      return transact(()=>{
        const r=edit();
        const row=r.onlineInbox.find(x=>x&&x.id===invite.id);
        if(row)row.status='declined';
        r.rounds.current={...cur,status:'refused',step:'done',result:'已拒绝线上邀约'};
        return good('已拒绝这次线上邀约。对方不能把邀约做成无法退出。');
      });
    }
    if(action==='accept'){
      const invite=(read().onlineInbox||[]).find(x=>x&&x.id===(extra.inviteId||cur.inviteId)&&x.status==='pending');
      if(!invite)return bad('当前没有待处理的线上邀约。');
      const peer=person(invite.from);
      if(!peer||!ageOk(peer))return bad('邀约对象未满 18 岁，不能接受。');
      const cats=pickedCategories(extra);
      const cat=cats[0]||accepted(actor().id)[0];
      if(!cats.length||cats.some(item=>!accepted(actor().id).includes(item)))return bad('请选择你已接受的分类。');
      const spec={anon:invite.mode==='anonymous'};
      const shared=mutualCats(cats,[peer.id]);
      if(!shared.length)return bad('所选分类都不在双方接受范围里。可改选已接受的分类，不会因此记为谢绝。');
      cats.splice(0,cats.length,...shared);
      const why=cats.map(item=>refuseReason(peer,item,spec,'online')).find(Boolean);
      if(why){
        return transact(()=>{
          const r=edit();
          const row=r.onlineInbox.find(x=>x&&x.id===invite.id);
          if(row)row.status='refused';
          r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,inviteId:invite.id,result:'线上约未成立 · 意愿不合'};
          r.followups.push({day:S().day,due:S().day+1,kind:'online',category:cat,peerId:peer.id,result:'意愿不合',done:false});
          return good('对方条件不合，这次线上约停止。你可以改日再发起。');
        });
      }
      return transact(()=>{
        const r=edit();
        const row=r.onlineInbox.find(x=>x&&x.id===invite.id);
        if(row)row.status='accepted';
        const result='已接受线上'+ (onlineModes[invite.mode]||'')+' · '+peer.name+' · '+catLabel(cats);
        finishRound({...cur,peerId:peer.id,inviteId:invite.id,category:cat,categories:cats,mode:invite.mode},result,true);
        return good(result+'。事后可回访、改日或到此为止。');
      });
    }
    if(action==='invite'){
      const mode=extra.mode||cur.mode||'private';
      if(!Object.hasOwn(onlineModes,mode))return bad('请选择私约、匿名或公开。');
      const peer=person(extra.peerId);
      if(!peer||!ageOk(peer))return bad('请选择一位满 18 岁的已知对象。');
      const cats=pickedCategories(extra);
      const cat=cats[0]||'';
      if(!cats.length||cats.some(item=>!accepted(actor().id).includes(item)))return bad('请选择你已接受的分类。');
      if(mode==='anonymous'&&actor().anonymousPreference===false)return bad('你当前不接受匿名安排。');
      const shared=mutualCats(cats,[peer.id]);
      if(!shared.length)return bad('所选分类都不在双方接受范围里。可改选已接受的分类，不会因此记为谢绝。');
      cats.splice(0,cats.length,...shared);
      const why=cats.map(item=>refuseReason(peer,item,{anon:mode==='anonymous'},'online')).find(Boolean);
      if(why){
        return transact(()=>{
          desk()?.noteRefusal?.(actor(),'online',peer.id,'online');
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,mode,category:cat,categories:cats,result:peer.name+'谢绝线上约'};
          r.followups.push({day:S().day,due:S().day+1,kind:'online',category:cat,peerId:peer.id,result:'对方谢绝',done:false});
          return good(peer.name+' 谢绝了线上'+onlineModes[mode]+'（'+why+'）。今天不能再向同一人发起。可改日或取消。');
        });
      }
      return transact(()=>{
        const result='线上'+onlineModes[mode]+'完成 · '+peer.name+' · '+catLabel(cats);
        finishRound({...cur,peerId:peer.id,mode,category:cat,categories:cats},result,true);
        return good(result+'。事后可选择回访、改日再约或到此为止。');
      });
    }
    return bad('请发起、接受、拒绝、改日或取消线上约。');
  }
  function chooseUrge(cur,action){
    if(!Object.hasOwn(urgeChoices,action))return bad('请选择一项冲动处理。');
    if(action==='accept'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'done',step:'done',result:'按冲动继续，仍须另开可拒绝的回合'};
        return good('接下来仍要另开回合，完成后才计 1 次冲动。对方可以拒绝，你也可以取消。');
      });
    }
    return transact(()=>{
      const r=edit();
      if(action==='help'){
        r.urge.helpDay=S().day;
        r.urge.cooldownUntil=S().day;
        r.urge.ignored=0;
        desk()?.stamp?.(actor().id,'urge-help');
        window.N2Street?.openShop?.(window.GameUI,'clinic');
      }
      if(action==='pause'){
        r.pauseUntil=S().day+7;
        desk()?.stamp?.(actor().id,'pause-week');
      }
      if(action==='refuse'||action==='ordinary'){
        r.urge.ignored=0;
        desk()?.stamp?.(actor().id,'urge-help');
      }
      if(action==='ordinary')r.urge.cooldownUntil=S().day;
      r.rounds.current={...cur,status:'done',step:'done',result:urgeChoices[action]};
      const partner=currentPartner();
      if(partner&&(action==='help'||action==='pause'))bumpRelation('talk');
      return good('已记下：'+urgeChoices[action]+'。'+(action==='help'?'可到诊所继续寻求帮助。':'今天不再强制进入成人回合。'));
    });
  }
  function noteIgnoredUrge(){
    if(!urgeOn()||!visible())return;
    const r=read();
    if(r.urge.urgeDay===S().day)return;
    if(r.rounds?.current?.day===S().day)return;
    const w=edit();
    w.urge.ignored=count(w.urge.ignored)+ (w.urge.notedDay===S().day?0:1);
    w.urge.notedDay=S().day;
    if(w.urge.ignored>=3){
      w.relationNote={day:S().day,kind:'schedule',pending:true};
      if(w.plan&&w.plan.day===S().day)w.plan={...w.plan,cancelled:true};
    }
  }
  const relationLabels={note:'这次往来留下了记录',talk:'需要找对方谈心',friction:'关系出现摩擦',break:'关系需要暂停处理',schedule:'日程受到影响'};
  const aftermathKeys=['placeAftermath','carAftermath','foreignAftermath','kinAftermath','jobAftermath','familyAftermath','shareAftermath','gatherAftermath','contestAftermath'];
  function clearReminders(r){
    if((r.followups||[]).some(f=>f&&f.done!==true))return;
    if(r.relationNote)r.relationNote={...r.relationNote,pending:false};
    for(const k of aftermathKeys)if(r[k])r[k]={...r[k],pending:false};
  }
  function pendingFollow(){
    return (read().followups||[]).filter(f=>f&&f.done!==true&&f.due<=S().day);
  }
  function startFollow(){
    const block=gate('follow');if(block)return bad(block);
    if(!pendingFollow().length)return bad('当前没有到期的后续。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:'follow-'+S().day,kind:'follow',day:S().day,step:'choose',status:'open'};
      return good('已打开到期待续。请选择回访、改日再约或到此为止。');
    });
  }
  function chooseFollow(cur,action){
    if(!Object.hasOwn(followChoices,action))return bad('请选择一项后续。');
    const item=pendingFollow()[0];
    if(!item)return bad('当前没有到期的后续。');
    return transact(()=>{
      const r=edit();
      const row=r.followups.find(f=>f&&f.done!==true&&f.due<=S().day);
      if(row)row.done=true;
      if(action==='again'){row.due=S().day+1;row.done=false;}
      if(action==='confess'&&row?.secret){
        bumpRelation('talk');
        desk()?.stamp?.(actor().id,'meet-secret-handle');
      }
      if(action==='hide'&&row?.secret){
        const hit=discoveryHit('hotel',row.peerId);
        if(hit){bumpRelation('friction');row.result='继续不说明后仍被发现';desk()?.stamp?.(actor().id,'meet-secret-handle');}
        else row.result='继续不说明，伴侣仍未知情';
      }
      if(action==='pause'){r.pauseUntil=S().day+7;desk()?.stamp?.(actor().id,'pause-week');}
      clearReminders(r);
      r.rounds.current={...cur,status:'done',step:'done',result:followChoices[action]};
      desk()?.stamp?.(actor().id,'follow-next');
      return good(action==='again'?'已改到明天再约。':'已记下后续：'+followChoices[action]+'。');
    });
  }
  function startLetter(){
    const block=gate('letter');if(block)return bad(block);
    const letters=window.CountyChronicle?.readInbox?.(E())||[];
    const pending=(Array.isArray(letters)?letters:[]).filter(r=>r&&r.status!=='done'&&r.status!=='skipped');
    if(!pending.length)return bad('当前没有待处理来信。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:'letter-'+S().day,kind:'letter',day:S().day,step:'choose',status:'open'};
      return good('已打开来信回合。请选择今日处理、改日再回或跳过并记下。');
    });
  }
  function chooseLetter(cur,action){
    if(!Object.hasOwn(letterChoices,action))return bad('请选择一项来信处理。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,status:'done',step:'done',result:letterChoices[action]};
      r.letterRoundDay=S().day;
      desk()?.stamp?.(actor().id,'letter-reply');
      if(action==='today'){
        window.GameUI.manageSubTab='letters';
      }
      return good('已记下：'+letterChoices[action]+'。'+(action==='today'?'请到县城来信完成处理。':'明天还可以再处理。'));
    });
  }
  function wantsPartner(extra){
    return extra.withPartner===true||extra.withPartner==='yes'||extra.withPartner==='partner';
  }
  function partnerBlock(partner,why){
    if(!partner)return {id:'',name:'现任',why:'没有现任伴侣'};
    const p=person(partner.id);
    if(!p||!ageOk(p))return {id:partner.id,name:partner.name,why:'未满 18 岁'};
    const mode=window.HouseholdRelations?.openMode?.(p);
    if(mode==='no'||p.openRelationshipPreference===false)return {id:partner.id,name:partner.name,why};
    if(partnerSpace()>0)return {id:partner.id,name:partner.name,why:'留白期内不接受'};
    if(p.n2OutingPreference===false)return {id:partner.id,name:partner.name,why:'暂不出行'};
    return null;
  }
  function inviteSized(cur,spec,venueId,extra){
    const partner=currentPartner();
    const withPartner=wantsPartner(extra);
    let ids=[...new Set((extra.peerIds||[]).concat(extra.peerId||[]).filter(Boolean))];
    const targetId=extra.targetId||'';
    let otherIds=[...new Set((extra.otherIds||[]).filter(Boolean))];
    if(withPartner){
      if(spec.size!=='swap'&&spec.size!=='manyToOne'&&spec.size!=='manyToMany')return bad('这项互动不能带伴侣参加。');
      if(!partner)return bad('带伴侣参加需要当前有满 18 岁的现任伴侣。');
      const mate=person(partner.id);
      if(!mate||!ageOk(mate))return bad('带上的伴侣必须满 18 岁并同意。');
    }
    if(spec.size==='swap'){
      ids=ids.filter(id=>!partner||id!==partner.id);
      if(ids.length!==2)return bad(withPartner?'带伴侣交换需要另外两位满 18 岁对象，各方都同意才开始。':'交换需要两位满 18 岁对象，各方都同意才开始。');
      if(withPartner)ids=[partner.id,...ids];
    }else if(spec.size==='pair'){
      if(ids.length!==1)return bad('双方互动需要正好一位满 18 岁对象。');
    }else if(spec.size==='manyToOne'){
      if(!targetId)return bad('多对一需要指定一位满 18 岁对象。');
      const many=[...new Set((extra.peerIds||[]).filter(id=>id&&id!==targetId&&(!partner||id!==partner.id)))];
      if(!withPartner&&many.length<1)return bad('多对一需要多名满 18 岁角色对应一名对象。请再选至少一位同行者。');
      ids=[...many,targetId];
      if(withPartner&&!ids.includes(partner.id))ids=[partner.id,...ids];
    }else if(spec.size==='manyToMany'){
      const own=[...new Set((extra.peerIds||[]).filter(id=>id&&(!partner||id!==partner.id)&&!otherIds.includes(id)))];
      otherIds=otherIds.filter(id=>id&&!own.includes(id)&&(!partner||id!==partner.id));
      if(!withPartner&&own.length<1)return bad('多对多需要本方至少再有一位满 18 岁对象。');
      if(otherIds.length<2)return bad('多对多需要对方至少两位满 18 岁对象。');
      ids=[...own,...otherIds];
      if(withPartner&&!ids.includes(partner.id))ids=[partner.id,...ids];
    }else if(ids.length<2||ids.length>4){
      return bad('多方互动需要两位到四位满 18 岁对象，加上本人至少三人。');
    }
    const people=ids.map(person);
    if(people.some(p=>!p||!ageOk(p)||!N().known?.(p.id)))return bad('所有参与者都必须是满 18 岁的已知对象。');
    const refusals=[];
    if(withPartner){
      const row=partnerBlock(partner,spec.size==='swap'?'不同意交换':'不同意参加');
      if(row)refusals.push(row);
    }
    for(const p of people){
      if(withPartner&&partner&&p.id===partner.id)continue;
      if(desk()?.refusedToday?.(actor(),venueId,p.id,cur.mode))refusals.push({id:p.id,name:p.name,why:'今天已谢绝'});
      else if(p.n2OutingPreference===false)refusals.push({id:p.id,name:p.name,why:'暂不出行'});
    }
    if(refusals.length){
      return transact(()=>{
        for(const row of refusals)desk()?.noteRefusal?.(actor(),venueId,row.id,cur.mode);
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',venue:venueId,peerIds:ids,peerId:ids[0]||'',withPartner,targetId,otherIds,result:refusals.map(x=>x.name+'谢绝（'+x.why+'）').join('；')};
        r.interacts[cur.mode]=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:cur.mode,peerId:refusals[0].id,result:'对方谢绝',done:false});
        if(spec.size==='swap'||spec.size==='multi'||spec.size==='manyToOne'||spec.size==='manyToMany')bumpRelation('friction');
        return good(spec.name+'未开始：'+refusals.map(x=>x.name+' · '+x.why).join('；')+'。任一人拒绝则该次停止。不会默认成功。');
      });
    }
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',peerIds:ids,peerId:targetId||ids[0]||'',venue:venueId,status:'open',withPartner,partnerId:withPartner?partner.id:'',targetId,otherIds};
      return good(spec.name+(withPartner?'已带伴侣参加，':'')+'已获各方同意，可以开始。任一方仍可中途停下。不会默认成功。');
    });
  }
  function seedGatherInbox(){
    if(!visible())return;
    const rec=read();
    if((rec.gatherInbox||[]).some(x=>x&&x.day===S().day))return;
    const pool=peers();
    if(!pool.length)return;
    const from=pool[(S().day+1)%pool.length];
    const r=edit();
    if(r.gatherInbox.some(x=>x&&x.day===S().day))return;
    r.gatherInbox.push({id:'g-'+S().day+'-'+from.id,from:from.id,day:S().day,visibility:S().day%2?'public':'private',withPartner:false,status:'pending'});
  }
  function guestGatherReply(peer){
    if(!peer||!ageOk(peer))return 'refuse';
    if(peer.n2OutingPreference===false)return 'refuse';
    if((S().day+String(peer.id).length)%4===0)return 'late';
    return 'accept';
  }
  function chooseGather(cur,action,extra){
    const spec=interactModes.gather;
    seedGatherInbox();
    if(action==='decline'){
      const invite=(read().gatherInbox||[]).find(x=>x&&x.id===(extra.inviteId||cur.inviteId)&&x.status==='pending');
      if(!invite)return bad('当前没有待处理的聚会邀请。');
      return transact(()=>{
        const r=edit();
        const row=r.gatherInbox.find(x=>x&&x.id===invite.id);
        if(row)row.status='declined';
        r.rounds.current={...cur,status:'refused',step:'done',result:'已拒绝聚会邀请'};
        r.interacts.gather=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'gather',peerId:invite.from,result:'拒绝参加',done:false});
        return good('已拒绝这次聚会。普通往来不受影响，该次成人聚会不再继续。');
      });
    }
    if(action==='join'){
      const invite=(read().gatherInbox||[]).find(x=>x&&x.id===(extra.inviteId||cur.inviteId)&&x.status==='pending');
      if(!invite)return bad('当前没有待处理的聚会邀请。');
      const host=person(invite.from);
      if(!host||!ageOk(host))return bad('发起人未满 18 岁，不能参加。');
      return transact(()=>{
        const r=edit();
        const row=r.gatherInbox.find(x=>x&&x.id===invite.id);
        if(row)row.status='accepted';
        r.rounds.current={...cur,step:'ongoing',inviteId:invite.id,peerId:host.id,peerIds:[host.id],venue:extra.venue||'teahouse',visibility:invite.visibility,withPartner:invite.withPartner===true,status:'open',role:'guest'};
        return good('已参加'+ (invite.visibility==='public'?'公开':'私下') +'聚会。可以留下，也可以中途离开。');
      });
    }
    if(action==='late'){
      if(cur.step!=='ongoing'&&cur.step!=='setup')return bad('当前不能记迟到。');
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,step:'ongoing',lateSelf:true,status:'open'};
        return good('已记下迟到。聚会仍可继续，也可以中途离开。');
      });
    }
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:'聚会中途离开'};
        r.interacts.gather=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'gather',peerId:cur.peerId||'',result:'中途离开',done:false});
        bumpRelation('talk');
        return good('已中途离开聚会。其他人仍可普通往来。事后可谈心，日程会留下记录。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad('聚会还没有开始，不能结算。');
      return transact(()=>{
        const names=(cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、');
        const result='聚会完成 · '+(cur.visibility==='public'?'公开':'私下')+(cur.withPartner?' · 带伴侣':' · 不带伴侣')+' · '+(venues[cur.venue]?.name||cur.venue)+(names?' · '+names:'')+(cur.lateIds?.length?' · 有人迟到':'')+(cur.lateSelf?' · 本人迟到':'');
        finishRound({...cur},result,true);
        const r=edit();
        r.interacts.gather=S().day;
        r.gatherAftermath={day:S().day,pending:true,visibility:cur.visibility,withPartner:cur.withPartner===true};
        bumpRelation(cur.visibility==='public'?'talk':'note');
        desk()?.stamp?.(actor().id,'gather-round');
        return good(result+'。事后有关系、来信或日程后果，明天可回访。');
      });
    }
    if(action!=='invite')return bad('请发起聚会、参加、拒绝、记迟到、离开或取消。');
    const venueId=extra.venue||cur.venue;
    if(!spec.venues.includes(venueId)||!venues[venueId])return bad('请选择聚会场所。');
    if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    const visibility=extra.visibility==='public'?'public':'private';
    const withPartner=extra.withPartner===true||extra.withPartner==='yes';
    const partner=currentPartner();
    if(withPartner){
      if(!partner)return bad('带伴侣参加聚会需要当前有满 18 岁的现任伴侣。');
      const p=person(partner.id);
      if(!p||!ageOk(p))return bad('现任伴侣未满 18 岁，不能带去聚会。');
    }
    let ids=[...new Set((extra.peerIds||[]).filter(Boolean))];
    if(withPartner&&partner&&!ids.includes(partner.id))ids=[partner.id,...ids];
    if(!ids.length)return bad('请至少邀请一位满 18 岁的已知对象。');
    const people=ids.map(person);
    if(people.some(p=>!p||!ageOk(p)||!N().known?.(p.id)))return bad('所有参加者都必须是满 18 岁的已知对象。');
    const acceptedIds=[],lateIds=[],refusedIds=[];
    if(withPartner&&partner){
      const reply=partnerSpace()>0?'refuse':guestGatherReply(person(partner.id));
      if(reply==='refuse')refusedIds.push(partner.id);
      else if(reply==='late')lateIds.push(partner.id);
      else acceptedIds.push(partner.id);
    }
    for(const p of people){
      if(withPartner&&partner&&p.id===partner.id)continue;
      const reply=guestGatherReply(p);
      if(reply==='refuse')refusedIds.push(p.id);
      else if(reply==='late')lateIds.push(p.id);
      else acceptedIds.push(p.id);
    }
    const staying=[...acceptedIds,...lateIds];
    if(!staying.length){
      return transact(()=>{
        for(const id of refusedIds)desk()?.noteRefusal?.(actor(),venueId,id,'gather');
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',venue:venueId,visibility,withPartner,peerIds:ids,refusedIds,result:'无人接受，聚会停止'};
        r.interacts.gather=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'gather',peerId:refusedIds[0]||'',result:'对方谢绝',done:false});
        return good('邀请对象都拒绝了。普通往来仍可继续，该次成人聚会停止。');
      });
    }
    return transact(()=>{
      for(const id of refusedIds)desk()?.noteRefusal?.(actor(),venueId,id,'gather');
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',venue:venueId,visibility,withPartner,peerIds:staying,lateIds,refusedIds,status:'open',role:'host'};
      const refuseText=refusedIds.length?refusedIds.map(id=>person(id)?.name).filter(Boolean).join('、')+'拒绝了，该次成人聚会对他们停止，其他人仍可普通往来。':'';
      const lateText=lateIds.length?lateIds.map(id=>person(id)?.name).filter(Boolean).join('、')+'会迟到。':'';
      return good('聚会已开始。'+refuseText+lateText+'可以完成，也可以中途离开。');
    });
  }
  function seedContestInbox(){
    if(!visible())return;
    const rec=read();
    if((rec.contestInbox||[]).some(x=>x&&x.day===S().day))return;
    const pool=peers();
    if(!pool.length)return;
    const from=pool[(S().day+2)%pool.length];
    const r=edit();
    if(r.contestInbox.some(x=>x&&x.day===S().day))return;
    r.contestInbox.push({id:'c-'+S().day+'-'+from.id,from:from.id,day:S().day,visibility:S().day%2?'public':'private',status:'pending'});
  }
  function contestScore(id){
    return ['hand','chest','foot'].reduce((n,cat)=>n+level(id,cat)+(preferred(id).includes(cat)?2:0)+(training(id,cat)?1:0),0);
  }
  function rankContest(ids){
    return [...ids].map(id=>({id,name:person(id)?.name||id,score:contestScore(id)})).sort((a,b)=>b.score-a.score||String(a.id).localeCompare(String(b.id)))
      .map((row,i)=>({...row,rank:i+1}));
  }
  function chooseContest(cur,action,extra){
    const spec=interactModes.contest;
    seedContestInbox();
    if(action==='decline'){
      const invite=(read().contestInbox||[]).find(x=>x&&x.id===(extra.inviteId||cur.inviteId)&&x.status==='pending');
      if(!invite)return bad('当前没有待处理的比赛邀请。');
      return transact(()=>{
        const r=edit();
        const row=r.contestInbox.find(x=>x&&x.id===invite.id);
        if(row)row.status='declined';
        r.rounds.current={...cur,status:'refused',step:'done',result:'已拒绝比赛邀请'};
        r.interacts.contest=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'contest',peerId:invite.from,result:'拒绝报名',done:false});
        return good('已拒绝这次比赛。普通往来不受影响。');
      });
    }
    if(action==='join'){
      const invite=(read().contestInbox||[]).find(x=>x&&x.id===(extra.inviteId||cur.inviteId)&&x.status==='pending');
      if(!invite)return bad('当前没有待处理的比赛邀请。');
      const host=person(invite.from);
      if(!host||!ageOk(host))return bad('发起人未满 18 岁，不能参加。');
      return transact(()=>{
        const r=edit();
        const row=r.contestInbox.find(x=>x&&x.id===invite.id);
        if(row)row.status='accepted';
        r.rounds.current={...cur,step:'ongoing',inviteId:invite.id,peerId:host.id,peerIds:[host.id,actor().id],venue:extra.venue||'park',visibility:invite.visibility,role:'contestant',status:'open'};
        return good('已报名参加比赛。可以完赛，也可以弃权或中途退出。');
      });
    }
    if(action==='watch'){
      const venueId=extra.venue||'park';
      if(!spec.venues.includes(venueId)||!venues[venueId])return bad('请选择旁观场所。');
      if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
      const visibility=extra.visibility==='public'?'public':'private';
      if(visibility==='private')return bad('私下比赛不能旁观，请改选公开，或自己报名。');
      return transact(()=>{
        const result='比赛旁观完成 · 公开 · '+(venues[venueId].name);
        finishRound({...cur,venue:venueId,visibility,role:'watch'},result,true);
        const r=edit();
        r.interacts.contest=S().day;
        r.contestAftermath={day:S().day,pending:true,role:'watch',visibility};
        bumpRelation('note');
        desk()?.stamp?.(actor().id,'contest-round');
        return good(result+'。旁观不记名次。事后有日程后续。');
      });
    }
    if(action==='forfeit'){
      if(cur.step!=='ongoing'||cur.role==='watch')return bad('当前不能弃权。');
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'forfeit',step:'done',result:'比赛弃权'};
        r.interacts.contest=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'contest',peerId:cur.peerId||'',result:'弃权',done:false});
        r.contestAftermath={day:S().day,pending:true,role:'forfeit'};
        bumpRelation('talk');
        return good('已弃权。本次不记名次。事后可谈心，日程会留下记录。');
      });
    }
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:'比赛中途退出'};
        r.interacts.contest=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'contest',peerId:cur.peerId||'',result:'中途退出',done:false});
        r.contestAftermath={day:S().day,pending:true,role:'quit'};
        bumpRelation('talk');
        return good('已中途退出比赛。本次不记名次。事后有关系和日程后果。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing'||cur.role==='watch')return bad('比赛还没有开始，不能结算名次。');
      return transact(()=>{
        const ids=[actor().id,...(cur.peerIds||[]).filter(id=>id!==actor().id)];
        const ranks=rankContest(ids);
        const mine=ranks.find(x=>x.id===actor().id);
        const board=ranks.map(x=>x.rank+'.'+x.name).join(' ');
        const result='比赛完成 · '+(cur.visibility==='public'?'公开':'私下')+' · '+(venues[cur.venue]?.name||cur.venue)+' · 本人第'+(mine?.rank||'-')+'名 · '+board;
        finishRound({...cur,ranks},result,true);
        const r=edit();
        r.interacts.contest=S().day;
        r.contestAftermath={day:S().day,pending:true,role:'contestant',rank:mine?.rank||0,visibility:cur.visibility};
        r.contestRank=mine?.rank||0;
        bumpRelation(cur.visibility==='public'?'talk':'note');
        desk()?.stamp?.(actor().id,'contest-round');
        return good(result+'。事后有关系和日程后果，明天可回访。');
      });
    }
    if(action!=='invite'&&action!=='register')return bad('请报名、旁观、参加、拒绝、弃权、退出或取消。');
    const venueId=extra.venue||cur.venue;
    if(!spec.venues.includes(venueId)||!venues[venueId])return bad('请选择比赛场所。');
    if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    const visibility=extra.visibility==='public'?'public':'private';
    const ids=[...new Set((extra.peerIds||[]).filter(Boolean))];
    if(!ids.length)return bad('请至少邀请一位满 18 岁的已知对象。');
    const people=ids.map(person);
    if(people.some(p=>!p||!ageOk(p)||!N().known?.(p.id)))return bad('所有参加者都必须是满 18 岁的已知对象。');
    const acceptedIds=[],refusedIds=[];
    for(const p of people){
      if(p.n2OutingPreference===false||desk()?.refusedToday?.(actor(),venueId,p.id,'contest'))refusedIds.push(p.id);
      else acceptedIds.push(p.id);
    }
    if(!acceptedIds.length){
      return transact(()=>{
        for(const id of refusedIds)desk()?.noteRefusal?.(actor(),venueId,id,'contest');
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',venue:venueId,visibility,peerIds:ids,refusedIds,result:'无人报名，比赛停止'};
        r.interacts.contest=S().day;
        return good('邀请对象都拒绝了。比赛停止，普通往来仍可继续。');
      });
    }
    return transact(()=>{
      for(const id of refusedIds)desk()?.noteRefusal?.(actor(),venueId,id,'contest');
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',venue:venueId,visibility,peerIds:acceptedIds,refusedIds,role:'contestant',status:'open'};
      const refuseText=refusedIds.length?refusedIds.map(id=>person(id)?.name).filter(Boolean).join('、')+'拒绝报名。':'';
      return good('比赛已开始。'+refuseText+'可以完赛，也可以弃权或中途退出。');
    });
  }
  function familyPool(){
    const a=actor();if(!a)return [];
    return (N().people?.()||[]).filter(p=>p&&p.id!==a.id);
  }
  function familyAdultReady(ids){
    if(!adultsOn()||!ageOk(actor()))return false;
    return (ids||[]).every(id=>ageOk(person(id)));
  }
  function seedFamilyInbox(){
    if(!visible())return;
    const rec=read();
    if((rec.familyInbox||[]).some(x=>x&&x.day===S().day))return;
    const pool=familyPool().filter(p=>ageOk(p));
    if(!pool.length)return;
    const from=pool[S().day%pool.length];
    const r=edit();
    if(r.familyInbox.some(x=>x&&x.day===S().day))return;
    r.familyInbox.push({id:'f-'+S().day+'-'+from.id,from:from.id,day:S().day,status:'pending'});
  }
  function chooseFamilyGather(cur,action,extra){
    seedFamilyInbox();
    if(action==='decline'){
      const invite=(read().familyInbox||[]).find(x=>x&&x.id===(extra.inviteId||cur.inviteId)&&x.status==='pending');
      if(!invite)return bad('当前没有待处理的家庭聚会邀请。');
      return transact(()=>{
        const r=edit();
        const row=r.familyInbox.find(x=>x&&x.id===invite.id);
        if(row)row.status='declined';
        r.rounds.current={...cur,status:'refused',step:'done',result:'已拒绝家庭聚会邀请'};
        r.interacts.familyGather=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'familyGather',peerId:invite.from,result:'拒绝参加',done:false});
        return good('已拒绝这次家庭聚会。普通家庭往来不受影响。');
      });
    }
    if(action==='join'){
      const invite=(read().familyInbox||[]).find(x=>x&&x.id===(extra.inviteId||cur.inviteId)&&x.status==='pending');
      if(!invite)return bad('当前没有待处理的家庭聚会邀请。');
      const host=person(invite.from);
      if(!host)return bad('找不到发起人。');
      const ids=[host.id];
      const adult=familyAdultReady(ids);
      return transact(()=>{
        const r=edit();
        const row=r.familyInbox.find(x=>x&&x.id===invite.id);
        if(row)row.status='accepted';
        r.rounds.current={...cur,step:'ongoing',inviteId:invite.id,peerId:host.id,peerIds:ids,venue:extra.venue||'teahouse',adultMode:adult,status:'open',role:'guest'};
        return good(adult?'已参加家庭聚会。可以留下，也可以中途离开。':'已参加普通家庭往来。在场有人未满 18 岁，不出现成人选项。');
      });
    }
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        const adult=cur.adultMode===true;
        r.rounds.current={...cur,status:'stopped',step:'done',result:adult?'家庭聚会中途离开':'普通家庭往来中途离开'};
        r.interacts.familyGather=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'familyGather',peerId:cur.peerId||'',result:'中途离开',done:false});
        if(adult){
          r.familyAftermath={day:S().day,pending:true,kind:'leave'};
          bumpRelation('talk');
        }else r.familyOrdinary={day:S().day,kind:'leave'};
        return good(adult?'已中途离开家庭聚会。事后有家庭关系和日程后果。':'已离开普通家庭往来。不记成人后果。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad('家庭聚会还没有开始，不能结算。');
      const ids=cur.peerIds||[];
      const adult=cur.adultMode===true&&familyAdultReady(ids);
      return transact(()=>{
        const names=ids.map(id=>person(id)?.name).filter(Boolean).join('、');
        const result=(adult?'家庭聚会完成':'普通家庭往来完成')+' · '+(venues[cur.venue]?.name||cur.venue)+(names?' · '+names:'')+(adult?'':' · 在场有未满 18 岁，不记成人后果');
        finishRound({...cur,adultMode:adult},result,true);
        const r=edit();
        r.interacts.familyGather=S().day;
        if(adult){
          r.familyAftermath={day:S().day,pending:true,kind:'done'};
          bumpRelation('talk');
          desk()?.stamp?.(actor().id,'family-gather');
        }else r.familyOrdinary={day:S().day,kind:'done'};
        return good(result+(adult?'。事后有家庭关系和日程后果。':'。'));
      });
    }
    if(action!=='invite')return bad('请发起、参加、拒绝、离开或取消家庭聚会。');
    const venueId=extra.venue||'teahouse';
    if(!interactModes.familyGather.venues.includes(venueId)||!venues[venueId])return bad('请选择家庭聚会场所。');
    if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    const ids=[...new Set((extra.peerIds||[]).filter(Boolean))];
    if(!ids.length)return bad('请至少邀请一位已知家人或亲友。');
    const people=ids.map(person);
    if(people.some(p=>!p||!N().known?.(p.id)))return bad('请选择已知对象。');
    const adult=familyAdultReady(ids);
    const refusedIds=[],acceptedIds=[];
    for(const p of people){
      if(p.n2OutingPreference===false)refusedIds.push(p.id);
      else acceptedIds.push(p.id);
    }
    if(!acceptedIds.length){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',venue:venueId,peerIds:ids,refusedIds,adultMode:false,result:'无人接受，家庭聚会停止'};
        r.interacts.familyGather=S().day;
        return good('邀请对象都拒绝了。普通家庭往来仍可继续。');
      });
    }
    const adultNow=adult&&familyAdultReady(acceptedIds);
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',venue:venueId,peerIds:acceptedIds,refusedIds,adultMode:adultNow,status:'open',role:'host'};
      const refuseText=refusedIds.length?refusedIds.map(id=>person(id)?.name).filter(Boolean).join('、')+'拒绝了。':'';
      return good((adultNow?'家庭聚会已开始。':'普通家庭往来已开始。在场有人未满 18 岁，不出现成人选项、成人对话或成人后果。')+refuseText+'可以完成或中途离开。');
    });
  }
  function chooseShareThird(cur,action,extra){
    const partner=currentPartner();
    if(!partner)return bad('分享小三需要当前有满 18 岁的现任伴侣。');
    const mate=person(partner.id);
    if(!mate||!ageOk(mate))return bad('现任伴侣未满 18 岁，不能进入这项安排。');
    if(!ageOk(actor()))return bad('所有相关人都必须满 18 岁。');
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:'分享小三中途停下'};
        r.interacts.shareThird=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'shareThird',peerId:cur.peerId||'',result:'中途停下',done:false});
        r.shareAftermath={day:S().day,pending:true,kind:'stop'};
        bumpRelation('talk');
        return good('已中途停下。交换没有完成。事后有关系后果。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad('各方还没有都同意，不能结算。');
      return transact(()=>{
        const names=(cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、');
        const result='分享小三完成 · 带伴侣参加交换 · 伴侣 '+partner.name+(names?' · '+names:'')+' · 各方均已同意';
        finishRound({...cur},result,true);
        const r=edit();
        r.interacts.shareThird=S().day;
        r.shareAftermath={day:S().day,pending:true,kind:'done'};
        const mode=window.HouseholdRelations?.openMode?.(mate);
        bumpRelation(mode==='yes'||mode==='trial'?'talk':'friction');
        desk()?.stamp?.(actor().id,'share-third');
        return good(result+'。不会默认成功。事后有关系后果。');
      });
    }
    if(action!=='invite')return bad('请带着伴侣和第三方提出交换，或取消。');
    const venueId=extra.venue||'hotel';
    if(!interactModes.shareThird.venues.includes(venueId)||!venues[venueId])return bad('请选择场所。');
    if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    let ids=[...new Set((extra.peerIds||[]).concat(extra.peerId||[]).filter(Boolean))];
    ids=ids.filter(id=>id!==partner.id);
    if(!ids.length)return bad('请至少选择一位满 18 岁的第三方。');
    const thirds=ids.map(person);
    if(thirds.some(p=>!p||!ageOk(p)||!N().known?.(p.id)))return bad('所有相关人都必须是满 18 岁的已知对象。');
    const refusals=[];
    const mode=window.HouseholdRelations?.openMode?.(mate);
    if(mode==='no'||mate.openRelationshipPreference===false||partnerSpace()>0||mate.n2OutingPreference===false){
      refusals.push({id:partner.id,name:partner.name,why:'不同意参加交换'});
    }
    for(const p of thirds){
      if(p.n2OutingPreference===false)refusals.push({id:p.id,name:p.name,why:'拒绝参加'});
    }
    if(refusals.length){
      return transact(()=>{
        for(const row of refusals)desk()?.noteRefusal?.(actor(),venueId,row.id,'shareThird');
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',venue:venueId,peerId:ids[0],peerIds:[partner.id,...ids],result:refusals.map(x=>x.name+'谢绝（'+x.why+'）').join('；')};
        r.interacts.shareThird=S().day;
        r.shareAftermath={day:S().day,pending:true,kind:'refuse'};
        bumpRelation('friction');
        return good('分享小三未成立：'+refusals.map(x=>x.name+' · '+x.why).join('；')+'。不会默认成功。');
      });
    }
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',venue:venueId,peerId:ids[0],peerIds:[partner.id,...ids],partnerId:partner.id,status:'open'};
      return good('伴侣和第三方都已同意参加交换。任一方仍可中途停下。');
    });
  }
  function chooseCarMeet(cur,action,extra){
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:'车上中途下车'};
        r.interacts.carMeet=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'carMeet',peerId:cur.peerId||'',result:'中途下车',done:false});
        r.carAftermath={day:S().day,pending:true,kind:'leave'};
        bumpRelation('talk');
        return good('已中途下车。事后有关系和日程后果。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad('车上安排还没有开始，不能结算。');
      return transact(()=>{
        const names=(cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、');
        const result='车上完成 · '+(cur.withPartner?'带伴侣':'私约')+' · '+(venues[cur.venue]?.name||cur.venue)+(names?' · '+names:'');
        finishRound({...cur},result,true);
        const r=edit();
        r.interacts.carMeet=S().day;
        r.carAftermath={day:S().day,pending:true,kind:'done',withPartner:cur.withPartner===true};
        bumpRelation(cur.withPartner?'talk':'note');
        desk()?.stamp?.(actor().id,'car-meet');
        return good(result+'。事后有关系和日程后果，明天可回访。');
      });
    }
    if(action!=='invite')return bad('请发起车上见面或同行，或取消。');
    const venueId=extra.venue||'park';
    if(!interactModes.carMeet.venues.includes(venueId)||!venues[venueId])return bad('请选择上车地点。');
    if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    const withPartner=extra.withPartner===true||extra.withPartner==='yes';
    const partner=currentPartner();
    let ids=[];
    if(withPartner){
      if(!partner)return bad('带伴侣需要当前有满 18 岁的现任伴侣。');
      const mate=person(partner.id);
      if(!mate||!ageOk(mate))return bad('现任伴侣未满 18 岁，不能上车。');
      ids=[partner.id];
      if(partnerSpace()>0||mate.n2OutingPreference===false){
        return transact(()=>{
          desk()?.noteRefusal?.(actor(),venueId,partner.id,'carMeet');
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',withPartner:true,peerIds:ids,result:partner.name+'拒绝上车'};
          r.interacts.carMeet=S().day;
          bumpRelation('friction');
          return good(partner.name+' 拒绝了车上同行。本次不成立。');
        });
      }
    }else{
      const peer=person(extra.peerId);
      if(!peer||!ageOk(peer)||!N().known?.(peer.id))return bad('请选择一位满 18 岁的已知对象。');
      ids=[peer.id];
      if(peer.n2OutingPreference===false){
        return transact(()=>{
          desk()?.noteRefusal?.(actor(),venueId,peer.id,'carMeet');
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',withPartner:false,peerId:peer.id,peerIds:ids,result:peer.name+'拒绝上车'};
          r.interacts.carMeet=S().day;
          r.followups.push({day:S().day,due:S().day+1,kind:'carMeet',peerId:peer.id,result:'对方拒绝',done:false});
          return good(peer.name+' 拒绝了车上见面。今天不能再约同一人。');
        });
      }
    }
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',venue:venueId,withPartner,peerId:ids[0],peerIds:ids,status:'open'};
      return good((withPartner?'已带伴侣上车。':'私约已上车。')+'对方可以中途下车，你也可以结束。');
    });
  }
  function choosePlaceMeet(cur,action,extra){
    const spec=interactModes[cur.mode];
    const place=spec?.name||'场所';
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:place+'中途离开'};
        r.interacts[cur.mode]=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:cur.mode,peerId:cur.peerId||'',result:'中途离开',done:false});
        r.placeAftermath={day:S().day,pending:true,place:cur.mode,kind:'leave'};
        bumpRelation('talk');
        return good('已中途离开'+place+'。事后有关系和日程后果。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad(place+'安排还没有开始，不能结算。');
      return transact(()=>{
        const style=cur.meetStyle==='public'?'公开同行':cur.meetStyle==='partner'?'带伴侣':'私约';
        const names=(cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、');
        const result=place+'完成 · '+style+(names?' · '+names:'');
        finishRound({...cur},result,true);
        const r=edit();
        r.interacts[cur.mode]=S().day;
        r.placeAftermath={day:S().day,pending:true,place:cur.mode,kind:'done',style:cur.meetStyle};
        bumpRelation(cur.meetStyle==='public'||cur.meetStyle==='partner'?'talk':'note');
        desk()?.stamp?.(actor().id,({stationMeet:'station-meet',milkteaMeet:'milktea-meet',mahjongMeet:'mahjong-meet',dockMeet:'dock-meet'})[cur.mode]||'park-meet');
        return good(result+'。事后有关系和日程后果，明天可回访。');
      });
    }
    if(action!=='invite')return bad('请发起'+place+'见面或同行，或取消。');
    const venueId=spec.venues[0];
    const style=extra.meetStyle==='public'||extra.meetStyle==='partner'?extra.meetStyle:'private';
    const partner=currentPartner();
    let ids=[];
    if(style==='partner'){
      if(!partner)return bad('带伴侣需要当前有满 18 岁的现任伴侣。');
      const mate=person(partner.id);
      if(!mate||!ageOk(mate))return bad('现任伴侣未满 18 岁，不能进入这项安排。');
      ids=[partner.id];
      if(partnerSpace()>0||mate.n2OutingPreference===false){
        return transact(()=>{
          desk()?.noteRefusal?.(actor(),venueId,partner.id,cur.mode);
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',meetStyle:style,peerIds:ids,result:partner.name+'拒绝'+place+'同行'};
          r.interacts[cur.mode]=S().day;
          bumpRelation('friction');
          return good(partner.name+' 拒绝了'+place+'同行。本次不成立。');
        });
      }
    }else{
      const peer=person(extra.peerId);
      if(!peer||!ageOk(peer)||!N().known?.(peer.id))return bad('请选择一位满 18 岁的已知对象。');
      ids=[peer.id];
      if(peer.n2OutingPreference===false){
        return transact(()=>{
          desk()?.noteRefusal?.(actor(),venueId,peer.id,cur.mode);
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',meetStyle:style,peerId:peer.id,peerIds:ids,result:peer.name+'拒绝'+place+'见面'};
          r.interacts[cur.mode]=S().day;
          r.followups.push({day:S().day,due:S().day+1,kind:cur.mode,peerId:peer.id,result:'对方拒绝',done:false});
          return good(peer.name+' 拒绝了'+place+(style==='public'?'公开同行':'私约')+'。今天不能再约同一人。');
        });
      }
    }
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',venue:venueId,meetStyle:style,peerId:ids[0],peerIds:ids,status:'open'};
      return good(place+(style==='partner'?'已带伴侣同行。':style==='public'?'公开同行已开始。':'私约已开始。')+'对方可以中途离开。');
    });
  }
  function foreignPool(){
    return peers().filter(p=>p.isForeign===true);
  }
  function languageGap(peer){
    if(!peer)return true;
    if(peer.speaksLocal===false)return true;
    if(actor()?.speaksForeign===false&&peer.isForeign)return true;
    return false;
  }
  function chooseForeignMeet(cur,action,extra){
    if(action==='later'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:'与外国人改日再约'};
        r.followups.push({day:S().day,due:S().day+1,kind:'foreignMeet',peerId:cur.peerId||extra.peerId||'',result:'改日再约',done:false});
        return good('已改到明天再约。今天可以取消，也可以改做别的安排。');
      });
    }
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:'与外国人中途离开'};
        r.interacts.foreignMeet=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'foreignMeet',peerId:cur.peerId||'',result:'中途离开',done:false});
        r.foreignAftermath={day:S().day,pending:true,kind:'leave'};
        bumpRelation('talk');
        return good('已中途离开。事后有关系和日程后果。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad('安排还没有开始，不能结算。');
      return transact(()=>{
        const peer=person(cur.peerId);
        const channel=cur.channel==='online'?'线上联络':cur.channel==='walk'?'同行':'见面';
        const style=cur.meetStyle==='public'?'公开':cur.meetStyle==='partner'?'带伴侣':'私约';
        const gap=cur.languageGap===true;
        const result='与外国人完成 · '+channel+' · '+style+(peer?' · '+peer.name:'')+(gap?' · 语言不通，只完成简单确认':'');
        finishRound({...cur},result,true);
        const r=edit();
        r.interacts.foreignMeet=S().day;
        r.foreignAftermath={day:S().day,pending:true,kind:'done',languageGap:gap};
        bumpRelation(cur.meetStyle==='public'||cur.meetStyle==='partner'?'talk':'note');
        desk()?.stamp?.(actor().id,'foreign-meet');
        return good(result+'。事后有关系和日程后果，明天可回访或改日。');
      });
    }
    if(action!=='invite')return bad('请发起见面、同行或线上联络，或改日、取消。');
    const channel=extra.channel==='online'||extra.channel==='walk'?extra.channel:'meet';
    const style=extra.meetStyle==='public'||extra.meetStyle==='partner'?extra.meetStyle:'private';
    const venueId=channel==='online'?'online':(extra.venue||'park');
    if(channel!=='online'){
      if(!interactModes.foreignMeet.venues.includes(venueId)||!venues[venueId])return bad('请选择见面或同行场所。');
      if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    }
    const partner=currentPartner();
    if(style==='partner'){
      if(!partner)return bad('带伴侣需要当前有满 18 岁的现任伴侣。');
      const mate=person(partner.id);
      if(!mate||!ageOk(mate))return bad('现任伴侣未满 18 岁，不能进入这项安排。');
      if(partnerSpace()>0||mate.n2OutingPreference===false){
        return transact(()=>{
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',result:partner.name+'拒绝同行'};
          r.interacts.foreignMeet=S().day;
          bumpRelation('friction');
          return good(partner.name+' 拒绝了带伴侣安排。本次不成立。');
        });
      }
    }
    const peer=person(extra.peerId);
    if(!peer||!ageOk(peer)||!N().known?.(peer.id))return bad('请选择一位满 18 岁的已知对象。');
    if(peer.isForeign!==true)return bad('这项安排只对接满 18 岁的外籍对象。');
    if(peer.n2OutingPreference===false&&channel!=='online'){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),venueId,peer.id,'foreignMeet');
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,result:peer.name+'拒绝'};
        r.interacts.foreignMeet=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'foreignMeet',peerId:peer.id,result:'对方拒绝',done:false});
        return good(peer.name+' 拒绝了。今天不能再约同一人，明天可改日再约。');
      });
    }
    const gap=languageGap(peer);
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',channel,meetStyle:style,venue:venueId,peerId:peer.id,peerIds:[peer.id],languageGap:gap,status:'open'};
      return good((gap?'对方已接受，但语言不通。可以只做简单确认、改日再约，或中途离开。':'对方已接受。可以完成，也可以中途离开。'));
    });
  }
  function elderPool(){return peers().filter(p=>Number(p.age)>=60);}
  function samePool(){const a=actor();return peers().filter(p=>a&&p.gender&&a.gender&&p.gender===a.gender);}
  function chooseKinMeet(cur,action,extra){
    const spec=interactModes[cur.mode];
    const label=spec?.name||'往来';
    const elder=spec?.size==='elder';
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:label+'中途离开'};
        r.interacts[cur.mode]=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:cur.mode,peerId:cur.peerId||'',result:'中途离开',done:false});
        r.kinAftermath={day:S().day,pending:true,kind:cur.mode,result:'leave'};
        bumpRelation('talk');
        return good('已中途离开。事后有关系和日程后果。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad('安排还没有开始，不能结算。');
      return transact(()=>{
        const peer=person(cur.peerId);
        const channel=cur.channel==='talk'?'谈心':cur.channel==='walk'?'同行':'见面';
        const style=cur.meetStyle==='public'?'公开':cur.meetStyle==='partner'?'带伴侣':'私约';
        const result=label+'完成 · '+channel+' · '+style+(peer?' · '+peer.name:'');
        finishRound({...cur},result,true);
        const r=edit();
        r.interacts[cur.mode]=S().day;
        r.kinAftermath={day:S().day,pending:true,kind:cur.mode,result:'done'};
        bumpRelation(cur.meetStyle==='public'||cur.meetStyle==='partner'||cur.channel==='talk'?'talk':'note');
        desk()?.stamp?.(actor().id,elder?'elder-meet':'same-meet');
        return good(result+'。事后有关系和日程后果，明天可回访。');
      });
    }
    if(action!=='invite')return bad('请发起见面、同行或谈心，或取消。');
    if(!ageOk(actor()))return bad('双方都必须满 18 岁。');
    const channel=extra.channel==='talk'||extra.channel==='walk'?extra.channel:'meet';
    const style=extra.meetStyle==='public'||extra.meetStyle==='partner'?extra.meetStyle:'private';
    const venueId=extra.venue||spec.venues[0];
    if(!spec.venues.includes(venueId)||!venues[venueId])return bad('请选择场所。');
    if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    const partner=currentPartner();
    if(style==='partner'){
      if(!partner)return bad('带伴侣需要当前有满 18 岁的现任伴侣。');
      const mate=person(partner.id);
      if(!mate||!ageOk(mate))return bad('现任伴侣未满 18 岁，不能进入这项安排。');
      if(partnerSpace()>0||mate.n2OutingPreference===false){
        return transact(()=>{
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',result:partner.name+'拒绝同行'};
          r.interacts[cur.mode]=S().day;
          bumpRelation('friction');
          return good(partner.name+' 拒绝了带伴侣安排。本次不成立。');
        });
      }
    }
    const peer=person(extra.peerId);
    if(!peer||!ageOk(peer)||!N().known?.(peer.id))return bad('请选择一位满 18 岁的已知对象。');
    if(elder&&Number(peer.age)<60)return bad('这项安排只对接满 18 岁且年满 60 岁的对象。');
    if(!elder&&(!actor()?.gender||!peer.gender||actor().gender!==peer.gender))return bad('这项安排只对接满 18 岁的同性对象。');
    if(peer.n2OutingPreference===false&&channel!=='talk'){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),venueId,peer.id,cur.mode);
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,result:peer.name+'拒绝'};
        r.interacts[cur.mode]=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:cur.mode,peerId:peer.id,result:'对方拒绝',done:false});
        return good(peer.name+' 拒绝了。今天不能再约同一人。');
      });
    }
    if(channel==='talk'&&peer.n2TalkPreference===false){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),venueId,peer.id,cur.mode);
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,result:peer.name+'拒绝谈心'};
        r.interacts[cur.mode]=S().day;
        return good(peer.name+' 拒绝了谈心。今天不能再约同一人。');
      });
    }
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',channel,meetStyle:style,venue:venueId,peerId:peer.id,peerIds:[peer.id],status:'open'};
      return good('对方已接受。可以完成，也可以中途离开。');
    });
  }
  function roughJob(person){
    const job=String(person?.job||'');
    if(!job)return false;
    if(roughJobs.some(name=>job.includes(name)))return true;
    const rare=(window.GAME_CONFIG?.RARE_OCCUPATIONS||[]).find(r=>r&&r.name===job);
    return rare?.controversial===true||rare?.careerDisclosure===true;
  }
  function jobPool(){return peers().filter(roughJob);}
  function chooseJobMeet(cur,action,extra){
    if(action==='leave'||action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:'与不体面工作的人中途离开'};
        r.interacts.jobMeet=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:'jobMeet',peerId:cur.peerId||'',result:'中途离开',done:false});
        r.jobAftermath={day:S().day,pending:true,kind:'leave',gossip:cur.meetStyle==='public'};
        bumpRelation('talk');
        return good('已中途离开。事后有关系和日程后果。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad('安排还没有开始，不能结算。');
      return transact(()=>{
        const peer=person(cur.peerId);
        const channel=cur.channel==='talk'?'谈心':cur.channel==='walk'?'同行':'见面';
        const style=cur.meetStyle==='public'?'公开':cur.meetStyle==='partner'?'带伴侣':'私约';
        const gossip=cur.meetStyle==='public'||read().radioPending===S().day;
        const result='与不体面工作的人完成 · '+channel+' · '+style+(peer?' · '+peer.name:'')+(gossip?' · 可能引起闲话':' · 名声暂未外传');
        finishRound({...cur,gossip},result,true);
        const r=edit();
        r.interacts.jobMeet=S().day;
        r.jobAftermath={day:S().day,pending:true,kind:'done',gossip};
        if(gossip)r.radioPending=S().day;
        bumpRelation(gossip||cur.meetStyle==='partner'?'talk':'note');
        desk()?.stamp?.(actor().id,'job-meet');
        return good(result+'。事后有名声、闲话、关系和日程后果。');
      });
    }
    if(action!=='invite')return bad('请发起见面、同行或谈心，或取消。');
    if(!ageOk(actor()))return bad('双方都必须满 18 岁。');
    const channel=extra.channel==='talk'||extra.channel==='walk'?extra.channel:'meet';
    const style=extra.meetStyle==='public'||extra.meetStyle==='partner'?extra.meetStyle:'private';
    const venueId=extra.venue||'park';
    if(!interactModes.jobMeet.venues.includes(venueId)||!venues[venueId])return bad('请选择场所。');
    if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    const partner=currentPartner();
    if(style==='partner'){
      if(!partner)return bad('带伴侣需要当前有满 18 岁的现任伴侣。');
      const mate=person(partner.id);
      if(!mate||!ageOk(mate))return bad('现任伴侣未满 18 岁，不能进入这项安排。');
      if(partnerSpace()>0||mate.n2OutingPreference===false){
        return transact(()=>{
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',result:partner.name+'拒绝同行'};
          r.interacts.jobMeet=S().day;
          bumpRelation('friction');
          return good(partner.name+' 拒绝了带伴侣安排。本次不成立。');
        });
      }
    }
    const peer=person(extra.peerId);
    if(!peer||!ageOk(peer)||!N().known?.(peer.id))return bad('请选择一位满 18 岁的已知对象。');
    if(!roughJob(peer))return bad('这项安排只对接满 18 岁、当前从事不体面工作的对象。');
    if(peer.n2OutingPreference===false&&channel!=='talk'){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),venueId,peer.id,'jobMeet');
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,result:peer.name+'拒绝'};
        r.interacts.jobMeet=S().day;
        return good(peer.name+' 拒绝了。今天不能再约同一人。');
      });
    }
    if(channel==='talk'&&peer.n2TalkPreference===false){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,result:peer.name+'拒绝谈心'};
        r.interacts.jobMeet=S().day;
        return good(peer.name+' 拒绝了谈心。');
      });
    }
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',channel,meetStyle:style,venue:venueId,peerId:peer.id,peerIds:[peer.id],status:'open'};
      return good('对方已接受。可以完成，也可以中途离开。公开同行更容易引起闲话。');
    });
  }
  function chooseInteract(cur,action,extra){
    const spec=interactModes[cur.mode];
    if(!spec)return bad('没有这种互动模式。');
    if(spec.size==='gather')return chooseGather(cur,action,extra);
    if(spec.size==='contest')return chooseContest(cur,action,extra);
    if(spec.size==='family')return chooseFamilyGather(cur,action,extra);
    if(spec.size==='share')return chooseShareThird(cur,action,extra);
    if(spec.size==='car')return chooseCarMeet(cur,action,extra);
    if(spec.size==='place')return choosePlaceMeet(cur,action,extra);
    if(spec.size==='foreign')return chooseForeignMeet(cur,action,extra);
    if(spec.size==='elder'||spec.size==='same')return chooseKinMeet(cur,action,extra);
    if(spec.size==='job')return chooseJobMeet(cur,action,extra);
    if(action==='stop'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'stopped',step:'done',result:spec.name+'中途停下'};
        r.interacts[cur.mode]=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:cur.mode,peerId:cur.peerId||'',result:'中途停下',done:false});
        bumpRelation('talk');
        return good('已中途停下'+spec.name+'。事后可谈心或改日，今天不再继续这项互动。');
      });
    }
    if(action==='finish'){
      if(cur.step!=='ongoing')return bad('对方还没有接受，不能结算。');
      return transact(()=>{
        const peer=person(cur.peerId);
        const names=(cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、')||peer?.name||'';
        const result=spec.name+'完成 · '+(venues[cur.venue]?.name||cur.venue)+(names?' · '+names:'')+(cur.withPartner?' · 带伴侣参加':'')+(spec.anon?' · 仍可保持匿名':'')+(spec.public?' · 公开同行已记下':'')+(spec.size==='swap'||spec.size==='manyToOne'||spec.size==='manyToMany'?' · 各方均已确认，事后需处理关系':'');
        finishRound({...cur,peerId:cur.peerId},result,true);
        const r=edit();r.interacts[cur.mode]=S().day;
        bumpRelation(spec.size==='swap'||spec.size==='manyToOne'||spec.size==='manyToMany'||spec.public?'talk':'note');
        if((spec.size==='swap'||spec.size==='manyToOne'||spec.size==='manyToMany')&&cur.withPartner){
          const mode=window.HouseholdRelations?.openMode?.(person(currentPartner()?.id));
          if(mode!=='yes'&&mode!=='trial')bumpRelation('friction');
        }
        desk()?.stamp?.(actor().id,'interact-any');
        if(spec.size==='manyToOne')desk()?.stamp?.(actor().id,'many-to-one');
        if(spec.size==='manyToMany')desk()?.stamp?.(actor().id,'many-to-many');
        if(spec.size==='swap'&&cur.withPartner)desk()?.stamp?.(actor().id,'swap-with-partner');
        return good(result+'。事后有关系和日程后续，明天可回访或改日。');
      });
    }
    if(action!=='invite')return bad('请发出邀请，或取消。');
    const venueId=extra.venue||cur.venue;
    if(!spec.venues.includes(venueId)||!venues[venueId])return bad('请选择这项互动可用的场所。');
    if(venues[venueId].period!=null&&S().period!==venues[venueId].period)return bad(venues[venueId].name+'只在晚上开放。');
    if(spec.size==='multi'||spec.size==='swap'||spec.size==='pair'||spec.size==='manyToOne'||spec.size==='manyToMany')return inviteSized(cur,spec,venueId,extra);
    let peerId=extra.peerId||cur.peerId;
    if(spec.needPartner){
      const partner=currentPartner();
      if(!partner)return bad('当前没有现任伴侣。');
      peerId=partner.id;
    }
    const peer=person(peerId);
    if(!peer||!ageOk(peer)||!N().known?.(peer.id))return bad('请选择一位满 18 岁的已知对象。');
    if(spec.anon&&peer.anonymousPreference===false){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),venueId,peer.id,cur.mode);
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,venue:venueId,result:peer.name+'谢绝匿名联络'};
        r.interacts[cur.mode]=S().day;
        r.followups.push({day:S().day,due:S().day+1,kind:cur.mode,peerId:peer.id,result:'对方谢绝',done:false});
        return good(peer.name+' 谢绝了匿名联络。今天不能再向同一人提出。');
      });
    }
    if(peer.n2TalkPreference===false&&cur.mode==='chat'){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),venueId,peer.id,cur.mode);
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,venue:venueId,result:peer.name+'谢绝只聊天'};
        r.interacts[cur.mode]=S().day;
        return good(peer.name+' 谢绝了只聊天。今天不能再约同一人。');
      });
    }
    if(spec.needPartner&&partnerSpace()>0){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,venue:venueId,result:'留白期内伴侣谢绝同行'};
        r.interacts[cur.mode]=S().day;
        bumpRelation('friction');
        return good('留白期内伴侣可以拒绝同行。可改做谈心。');
      });
    }
    if(desk()?.refusedToday?.(actor(),venueId,peer.id,cur.mode))return bad('对方今天已谢绝，明天可以再约。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,step:'ongoing',peerId:peer.id,venue:venueId,status:'open'};
      return good(peer.name+' 接受了'+spec.name+'。现在可以完成，也可以中途停下。');
    });
  }
  function startPact(){
    const block=gate('pact');if(block)return bad(block);
    const partner=currentPartner();
    if(!partner)return bad('伴侣约定需要当前有满 18 岁的现任伴侣。');
    const p=person(partner.id);
    if(!p||!ageOk(p))return bad('现任伴侣未满 18 岁，不能进入约定。');
    if(read().pact?.status==='active')return bad('已有进行中的约定。可先停下，再另订。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:'pact-'+S().day,kind:'pact',day:S().day,step:'setup',status:'open',partnerId:partner.id};
      return good('已打开伴侣约定。双方自愿，随时可以拒绝或停下。');
    });
  }
  function stopPact(){
    if(!visible())return bad('当前不能停下约定。');
    if(read().pact?.status!=='active')return bad('当前没有进行中的约定。');
    return transact(()=>{
      const r=edit();
      r.pact={...r.pact,status:'stopped',endDay:S().day};
      return good('已停下当前约定。之后可以再订，也可以不再订。');
    });
  }
  function choosePact(cur,action,extra){
    const partner=currentPartner();
    if(!partner)return bad('当前没有现任伴侣。');
    if(action==='stop')return stopPact();
    if(action!=='propose')return bad('请提出一项约定，或取消。');
    const kind=extra.pact||'';
    if(!Object.hasOwn(pactKinds,kind))return bad('请选择共同出行、互相暂停或定期谈心。');
    const p=person(partner.id);
    if(!p||!ageOk(p))return bad('现任伴侣未满 18 岁。');
    if(partnerSpace()>0&&kind==='outing'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',result:'留白期内伴侣谢绝出行约定'};
        return good('留白期内对方可以拒绝出行约定。可改订谈心或暂停。');
      });
    }
    if(p.n2OutingPreference===false&&kind==='outing'){
      return transact(()=>{
        desk()?.noteRefusal?.(actor(),'pact',partner.id,'outing');
        const r=edit();
        r.rounds.current={...cur,status:'refused',step:'done',result:partner.name+'谢绝出行约定'};
        r.followups.push({day:S().day,due:S().day+1,kind:'pact',peerId:partner.id,result:'对方谢绝',done:false});
        return good(partner.name+' 谢绝了这项约定。今天不能再提同一项，明天可以再谈。');
      });
    }
    return transact(()=>{
      const r=edit();
      r.pact={kind,status:'active',day:S().day,partnerId:partner.id};
      finishRound({...cur,pact:kind,peerId:partner.id},'约定成立 · '+pactKinds[kind]+' · 双方可随时停下',true);
      desk()?.stamp?.(actor().id,'pact-keep');
      return good('已记下'+pactKinds[kind]+'。任何一方都可以随时停下。');
    });
  }
  function setPlan(kind){
    const a=actor();
    if(!visible(a))return bad('当前不能排今晚计划。');
    if(!venues[kind]&&kind!=='practice'&&!meetKinds[kind]&&kind!=='cosplay'&&kind!=='online'&&kind!=='pact')return bad('没有这项计划。');
    return transact(()=>{
      const r=edit();
      r.plan={day:S().day,kind,done:false};
      return good('已排进今晚计划。完成后会记到日程。');
    });
  }
  function cancelPlan(){
    if(!visible())return bad('当前不能取消计划。');
    return transact(()=>{
      const r=edit();
      if(!r.plan||r.plan.day!==S().day)return bad('今天没有待完成计划。');
      r.plan={...r.plan,cancelled:true};
      return good('已取消今晚计划，今天可以重排。');
    });
  }
  function notePlanDone(kind){
    const r=read();
    if(r.plan&&r.plan.day===S().day&&(r.plan.kind===kind||r.plan.kind===read().rounds?.current?.meet)&&!r.plan.cancelled){
      const w=edit();w.plan={...w.plan,done:true};
      desk()?.stamp?.(actor().id,'schedule-done');
    }
  }
  function meetHint(id){
    const spec=meetKinds[id],partner=currentPartner();
    if((spec.partner==='join'||spec.partner==='swap'||spec.partner==='hide')&&!partner)return '需要现任伴侣';
    if(read().meets?.[id]===S().day)return '今日已处理';
    return '可进入';
  }
  function meetBlocked(id){return meetHint(id)!=='可进入';}
  function interactHint(id){
    const spec=interactModes[id],partner=currentPartner();
    if(spec?.needPartner&&!partner)return '需要现任伴侣';
    if(read().interacts?.[id]===S().day)return '今日已处理';
    return '可发起';
  }
  function interactBlocked(id){return interactHint(id)!=='可发起';}
  function venueHint(id){
    const venue=venues[id];
    if(!venue)return '不可用';
    if(venue.period!=null&&S().period!==venue.period)return '仅晚上';
    if(read().rounds?.[id]===S().day)return '今日已完成';
    return '今日可进';
  }
  function venueBlocked(id){return venueHint(id)!=='今日可进';}
  function peopleActions(){
    const peer=person(pickSel.peer);
    if(!peer)return `<section class="a5-people-actions"><p class="item-desc">先点选一位对象，下面的动作才会打开。</p>
      <div class="county-choices">
        <button type="button" class="btn-primary" disabled>用此人开私约</button>
        <button type="button" class="btn-subtle" disabled>用此人开只聊天</button>
        <button type="button" class="btn-subtle" disabled>打开资料</button>
      </div></section>`;
    const meetOff=meetBlocked('private');
    const chatOff=interactBlocked('chat');
    return `<section class="a5-people-actions"><p class="item-desc">已选 ${esc(peer.name)}。可直接约这个人，或先打开资料。</p>
      <div class="county-choices">
        <button type="button" class="btn-primary" data-a5-people-meet ${meetOff?'disabled':''}>${meetOff?esc(meetHint('private')):'用此人开私约'}</button>
        <button type="button" class="btn-subtle" data-a5-people-chat ${chatOff?'disabled':''}>${chatOff?esc(interactHint('chat')):'用此人开只聊天'}</button>
        <button type="button" class="btn-subtle" data-a5-people-profile>打开资料</button>
      </div></section>`;
  }
  const withMate=spec=>spec?.partner==='join'||spec?.partner==='swap';
  function meetLimits(spec){
    return spec?.partner==='swap'?[2,2]:spec?.partner==='join'?[0,spec.max]:[spec?.need||1,spec?.max||1];
  }
  function meetPeopleOk(spec){
    const [min,max]=meetLimits(spec),n=pickSel.meet.length;
    return n>=min&&n<=max;
  }
  function meetStep(spec){
    if(!meetVenue)return 1;
    if(!meetCats.length)return Math.min(2,meetStage);
    if(!meetPeopleOk(spec))return Math.min(3,meetStage);
    return Math.max(1,Math.min(4,meetStage));
  }
  function meetSummary(spec){
    const mate=withMate(spec)?currentPartner()?.name:'';
    const names=[mate,...pickSel.meet.map(id=>person(id)?.name)].filter(Boolean);
    const step=meetStep(spec);
    const rows=[['场所',meetVenue?venues[meetVenue]?.name||meetVenue:''],['分类',catLabel(meetCats)],['对象',names.join('、')],['确认','']];
    return `<ol class="a5-stepper" aria-label="约法步骤">${rows.map(([label,value],i)=>`<li class="${i+1<step?'is-done':i+1===step?'is-now':''}"${i+1===step?' aria-current="step"':''}><b>${i+1<step?'✓':i+1}</b><span>${label}</span><small>${esc(value||(i===3?'看预计':'未选'))}</small></li>`).join('')}</ol>`;
  }
  function markup(){
    const a=actor();
    if(!a)return '<p class="item-desc">请先选择居民。</p>';
    if(!visible(a))return '<p class="item-desc">玩法回合只对满 18 岁且已开启成人剧情的本人开放。</p>';
    const cur=openRound(),follows=pendingFollow(),plan=read().plan;
    const cats=accepted(a.id);
    const peerList=peers();
    const peerOpts=peerList.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} · ${p.age} 岁</option>`).join('');
    const partner=currentPartner();
    let body='';
    if(urgeOn()&&!cur){
      body+=`<div class="a5-urge"><p class="item-desc">冲动状态进行中 · 今日已用 ${urgeCount()} / 2 次${urgeBlocked()?' · '+esc(urgeBlocked()):' · 有冲动提示'}。可随时拒绝。</p>
        <div class="county-choices"><button type="button" class="btn-subtle" data-a5-urge-open>处理今日冲动</button>
        <button type="button" class="btn-subtle" data-a5-urge-off>结束冲动状态</button></div></div>`;
    }
    if(cur){
      const title=cur.kind==='practice'?'分类练习 · '+(categoryNames[cur.category]||''):cur.kind==='follow'?'到期待续':cur.kind==='letter'?'来信回合':cur.kind==='meet'?(meetKinds[cur.meet]?.name||'约法'):cur.kind==='cosplay'?'cosplay 回合':cur.kind==='online'?'线上约':cur.kind==='urge'?'冲动处理':cur.kind==='pact'?'伴侣约定':cur.kind==='review'?'复盘':cur.kind==='interact'?(interactModes[cur.mode]?.name||'互动'):(venues[cur.kind]?.name||cur.kind);
      body+=`<p class="a5-now"><b>进行中</b>${esc(title)}</p>`;
      if(cur.step==='ongoing')body+='<p class="a5-next"><strong>下一步：点红色按钮，马上结算。</strong>点「取消」不计次数，今天还能重开；中途离开或弃权后，今天不能再开这一项。</p>';
      if(cur.kind==='practice'){
        body+=`<div class="county-choices">
          <button type="button" class="btn-subtle" data-a5-round="solo">独自练习</button>
          <button type="button" class="btn-subtle" data-a5-round="train">去培训</button>
          <button type="button" class="btn-subtle" data-a5-round="advanced">加练</button>
          <div class="a5-pick"><p class="item-desc">约人</p>${pickList(peerList,'peer','暂无符合安排台条件的对象')}</div>
          <button type="button" class="btn-subtle" data-a5-round="invite">提出邀约</button>
          <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
        </div>`;
      }else if(cur.kind==='follow'){
        const item=follows[0];
        const extra=item?.secret?[['confess','坦白'],['hide','继续不说明'],['talk','事后谈心'],['pause','暂停一周']]:[];
        body+=`<div class="county-choices">${Object.entries(followChoices).filter(([id])=>['visit','again','stop'].includes(id)||extra.some(([k])=>k===id)).map(([id,label])=>`<button type="button" class="btn-subtle" data-a5-round="${id}">${label}</button>`).join('')}</div>`;
      }else if(cur.kind==='review'){
        const peer=person(cur.peerId);
        const last=read().lastSettle;
        body+=`<section class="a5-review-card"><strong>复盘 ${esc(peer?.name||'这次安排')}</strong>
          <p>上次满意度 ${esc(String(last?.score||'-'))}/5 · ${esc(last?.satisfy||'')} · ${esc(last?.experience||'')}。对方可以拒绝，你也可以中途停下。</p></section>
          <div class="a5-play-grid">
            <article class="a5-play-card"><strong>提出再约</strong><p>对方可以同意或谢绝。</p><button type="button" class="btn-subtle" data-a5-review="again">提出再约</button></article>
            <article class="a5-play-card"><strong>改日再谈</strong><p>记到明天再复盘。</p><button type="button" class="btn-subtle" data-a5-review="later">改日再谈</button></article>
            <article class="a5-play-card"><strong>到此为止</strong><p>这次安排结束。</p><button type="button" class="btn-subtle" data-a5-review="stop-here">到此为止</button></article>
            <article class="a5-play-card"><strong>中途停下</strong><p>现在停下，不继续复盘。</p><button type="button" class="btn-subtle" data-a5-review="stop">中途停下</button></article>
          </div>
          <div class="county-choices"><button type="button" class="btn-subtle" data-a5-round="cancel">取消</button></div>`;
      }else if(cur.kind==='letter'){
        body+=`<div class="county-choices">${Object.entries(letterChoices).map(([id,label])=>`<button type="button" class="btn-subtle" data-a5-round="${id}">${label}</button>`).join('')}</div>`;
      }else if(cur.kind==='meet'){
        const spec=meetKinds[cur.meet];
        const meetPeers=peerList.filter(p=>spec.partner==='none'||p.id!==partner?.id);
        const step=meetStep(spec),[minPeers,maxPeers]=meetLimits(spec);
        const venueCatsNow=cats.filter(c=>venues[meetVenue]?.cats.includes(c));
        body+=`<p class="item-desc">${esc(spec.name)} · ${withMate(spec)?'现任 '+esc(partner?.name||'')+' 同行，另选':'选'} ${minPeers===maxPeers?minPeers:minPeers+'–'+maxPeers} 人。发出后对方仍可拒绝。</p>
          ${meetSummary(spec)}
          ${step===1?stepBlock(1,'选场所',chipPick('','data-a5-meet-venue',venueChoices(spec.venues),meetVenue,true)):''}
          ${step===2?stepBlock(2,'选分类',catPick('data-a5-meet-cat',venueCatsNow,meetCats)+'<div class="county-choices"><button type="button" class="btn-subtle" data-a5-cat-all="data-a5-meet-cat">全选已接受分类</button><button type="button" class="btn-subtle" data-a5-cat-none="data-a5-meet-cat">清空分类</button><button type="button" class="btn-subtle" data-a5-meet-back="1">返回选场所</button></div>'):''}
          ${step===3?stepBlock(3,'选对象','<div class="a5-pick">'+pickList(meetPeers,'meet','暂无符合安排台条件的对象')+'</div><div class="county-choices"><button type="button" class="btn-subtle" data-a5-meet-back="2">返回选分类</button></div>'):''}
          ${step===4?stepBlock(4,'看预计并确认',previewMarkup()+'<div class="county-choices"><button type="button" class="btn-subtle" data-a5-meet-back="3">返回选对象</button></div>'):''}
          <div class="a5-sticky-actions">
            ${step===2?`<button type="button" class="btn-primary" data-a5-meet-next="3" ${meetCats.length?'':'disabled'}>下一步</button>`:''}
            ${step===3?`<button type="button" class="btn-primary" data-a5-meet-next="4" ${meetPeopleOk(spec)?'':'disabled'}>下一步 · 已选 ${pickSel.meet.length} 人</button>`:''}
            ${step===4?'<button type="button" class="btn-primary" data-a5-meet-invite disabled>确认并结算</button>':''}
            <button type="button" class="btn-subtle" data-a5-round="later">改日</button>
            <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
          </div>`;
      }else if(cur.kind==='cosplay'){
        body+=`<p class="item-desc">选服装或角色。可先去服装店装备，再回来邀请。对方可以拒绝。</p>
          ${chipPick('角色','data-a5-cos-role',Object.entries(cosplayRoles).map(([id,label])=>({id,label})))}
          ${chipPick('场所','data-a5-cos-venue',[{id:'online',label:'线上'},...Object.entries(venues).map(([id,v])=>({id,label:v.name}))])}
          ${catPick('data-a5-cos-cat',cats)}
          <div class="a5-pick"><p class="item-desc">对象</p>${pickList(peerList,'peer','暂无符合安排台条件的对象')}</div>
          <p class="item-desc">已装备：${ownedClothes().length?esc(ownedClothes().join('、')):'无'}</p>
          ${previewMarkup()}
          <div class="a5-sticky-actions">
            <button type="button" class="btn-subtle" data-a5-cos-shop>打开服装店</button>
            <button type="button" class="btn-primary" data-a5-cos-invite disabled>确认并结算</button>
            <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
          </div>`;
      }else if(cur.kind==='online'){
        const inbox=(read().onlineInbox||[]).filter(x=>x&&x.status==='pending');
        body+=`<p class="item-desc">线上约可发起或接受。私约、匿名、公开均可。随时能拒绝、改日或取消。</p>
          ${inbox.map(row=>{const p=person(row.from);return `<div class="a5-row"><span>来自 ${esc(p?.name||row.from)} · ${esc(onlineModes[row.mode]||row.mode)}</span>
            <button type="button" class="btn-subtle" data-a5-online-accept="${esc(row.id)}">接受</button>
            <button type="button" class="btn-subtle" data-a5-online-decline="${esc(row.id)}">拒绝</button></div>`;}).join('')||'<p class="item-desc">当前没有待接受邀约。</p>'}
          ${chipPick('方式','data-a5-online-mode',Object.entries(onlineModes).map(([id,label])=>({id,label})))}
          ${catPick('data-a5-online-cat',cats)}
          <div class="a5-pick"><p class="item-desc">对象</p>${pickList(peerList,'peer','暂无符合安排台条件的对象')}</div>
          ${previewMarkup()}
          <div class="a5-sticky-actions">
            <button type="button" class="btn-primary" data-a5-online-invite disabled>确认并结算</button>
            <button type="button" class="btn-subtle" data-a5-round="later">改日</button>
            <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
          </div>`;
      }else if(cur.kind==='urge'){
        body+=`<p class="item-desc">这是冲动提示，不是必须完成的安排。你可以拒绝。</p>
          <div class="county-choices">${Object.entries(urgeChoices).map(([id,label])=>`<button type="button" class="btn-subtle" data-a5-round="${id}">${label}</button>`).join('')}
          <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button></div>`;
      }else if(cur.kind==='pact'){
        body+=`<p class="item-desc">与现任 ${esc(partner?.name||'')} 订立自愿约定。对方可以拒绝，成立后随时能停下。</p>
          <label>约定 <select data-a5-pact-kind>${Object.entries(pactKinds).map(([id,label])=>`<option value="${id}">${esc(label)}</option>`).join('')}</select></label>
          <div class="county-choices">
            <button type="button" class="btn-subtle" data-a5-pact-propose>提出约定</button>
            <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
          </div>`;
      }else if(cur.kind==='interact'){
        const spec=interactModes[cur.mode];
        if(spec?.size==='job'){
          const pool=jobPool();
          if(cur.step==='ongoing'){
            body+=`<p class="item-desc">与不体面工作的人进行中 · ${cur.channel==='talk'?'谈心':cur.channel==='walk'?'同行':'见面'} · ${cur.meetStyle==='public'?'公开':cur.meetStyle==='partner'?'带伴侣':'私约'} · ${esc(person(cur.peerId)?.name||'')}。可以完成或中途离开。公开更容易引起闲话。</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完成安排</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途离开</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            const venueOpts=(spec.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
            body+=`<p class="item-desc">双方都必须满 18 岁。可发起见面、同行或谈心。可选私约、公开或带伴侣。对方可拒绝或中途离开。公开可能影响名声并引起闲话。</p>
              <label>方式 <select data-a5-job-channel><option value="meet">见面</option><option value="walk">同行</option><option value="talk">谈心</option></select></label>
              <label>形式 <select data-a5-job-style><option value="private">私约</option><option value="public">公开</option><option value="partner">带伴侣</option></select></label>
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              <div class="a5-pick"><p class="item-desc">对象</p>${pickList(pool,'peer','暂无符合条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-job-invite>发起安排</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(spec?.size==='elder'||spec?.size==='same'){
          const pool=spec.size==='elder'?elderPool():samePool();
          if(cur.step==='ongoing'){
            body+=`<p class="item-desc">${esc(spec.name)}进行中 · ${cur.channel==='talk'?'谈心':cur.channel==='walk'?'同行':'见面'} · ${cur.meetStyle==='public'?'公开':cur.meetStyle==='partner'?'带伴侣':'私约'} · ${esc(person(cur.peerId)?.name||'')}。可以完成或中途离开。</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完成安排</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途离开</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            const venueOpts=(spec.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
            body+=`<p class="item-desc">双方都必须满 18 岁。可发起见面、同行或谈心。可选私约、公开或带伴侣。对方可拒绝或中途离开。${spec.size==='elder'?'对象需年满 60 岁。':'对象需为同性。'}</p>
              <label>方式 <select data-a5-kin-channel><option value="meet">见面</option><option value="walk">同行</option><option value="talk">谈心</option></select></label>
              <label>形式 <select data-a5-kin-style><option value="private">私约</option><option value="public">公开</option><option value="partner">带伴侣</option></select></label>
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              <div class="a5-pick"><p class="item-desc">对象</p>${pickList(pool,'peer','暂无符合条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-kin-invite>发起安排</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(spec?.size==='foreign'){
          const foreigners=foreignPool();
          if(cur.step==='ongoing'){
            body+=`<p class="item-desc">与外国人进行中 · ${cur.channel==='online'?'线上联络':cur.channel==='walk'?'同行':'见面'} · ${cur.meetStyle==='public'?'公开':cur.meetStyle==='partner'?'带伴侣':'私约'} · ${esc(person(cur.peerId)?.name||'')}${cur.languageGap?' · 语言不通':''}。可以完成、改日或中途离开。</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完成安排</button>
                <button type="button" class="btn-subtle" data-a5-round="later">改日再约</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途离开</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            const venueOpts=(spec.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
            body+=`<p class="item-desc">满 18 岁可与外籍对象发起见面、同行或线上联络。可选私约、公开或带伴侣。对方可拒绝或中途离开。语言不通时可改日再约。</p>
              <label>方式 <select data-a5-foreign-channel><option value="meet">见面</option><option value="walk">同行</option><option value="online">线上联络</option></select></label>
              <label>形式 <select data-a5-foreign-style><option value="private">私约</option><option value="public">公开</option><option value="partner">带伴侣</option></select></label>
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              <div class="a5-pick"><p class="item-desc">外籍对象</p>${pickList(foreigners,'peer','暂无满 18 岁外籍对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-foreign-invite>发起安排</button>
                <button type="button" class="btn-subtle" data-a5-round="later">改日再约</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(spec?.size==='place'){
          if(cur.step==='ongoing'){
            const style=cur.meetStyle==='public'?'公开同行':cur.meetStyle==='partner'?'带伴侣':'私约';
            body+=`<p class="item-desc">${esc(spec.name)}进行中 · ${style} · ${esc((cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、'))}。可以完成，对方或本人都可以中途离开。</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完成${esc(spec.name)}安排</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途离开</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            body+=`<p class="item-desc">满 18 岁可在${esc(spec.name)}发起见面或同行。可选私约、公开同行或带伴侣。对方可拒绝或中途离开。</p>
              <label>方式 <select data-a5-place-style><option value="private">私约</option><option value="public">公开同行</option><option value="partner">带伴侣</option></select></label>
              <div class="a5-pick"><p class="item-desc">对象</p>${pickList(peerList,'peer','暂无符合安排台条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-place-invite>发起${esc(spec.name)}安排</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(spec?.size==='car'){
          if(cur.step==='ongoing'){
            body+=`<p class="item-desc">车上进行中 · ${cur.withPartner?'带伴侣':'私约'} · ${esc(venues[cur.venue]?.name||'')} · ${esc((cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、'))}。可以完成，对方或本人都可以中途下车。</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完成车上安排</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途下车</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            const venueOpts=(spec.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
            body+=`<p class="item-desc">满 18 岁可发起车上见面或同行。可选私约或带伴侣。对方可拒绝或中途下车。</p>
              ${chipPick('上车地点','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              <label>方式 <select data-a5-car-mode><option value="private">私约</option><option value="partner">带伴侣</option></select></label>
              <div class="a5-pick"><p class="item-desc">对象</p>${pickList(peerList,'peer','暂无符合安排台条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-car-invite>发起车上安排</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(spec?.size==='share'){
          if(cur.step==='ongoing'){
            body+=`<p class="item-desc">分享小三进行中 · 带伴侣参加交换 · 伴侣 ${esc(partner?.name||'')} · ${esc((cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、'))}。任一方可中途停下。</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完成并记下后果</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途停下</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            const venueOpts=(spec.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
            const thirds=peerList.filter(p=>p.id!==partner?.id);
            body+=`<p class="item-desc">带着伴侣和第三方一起参加交换。所有相关人都必须满 18 岁且都同意。任一方可拒绝或中途停下。不会默认成功。</p>
              <p class="item-desc">现任：${esc(partner?.name||'无')}。伴侣会一并参加，不必另选。</p>
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              <div class="a5-pick"><p class="item-desc">第三方</p>${pickList(thirds,'share','暂无满 18 岁第三方')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-share-invite>提出交换</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(spec?.size==='family'){
          const inbox=(read().familyInbox||[]).filter(x=>x&&x.status==='pending');
          const family=familyPool();
          if(cur.step==='ongoing'){
            body+=`<p class="item-desc">${cur.adultMode?'家庭聚会':'普通家庭往来'}进行中 · ${esc(venues[cur.venue]?.name||'')} · ${esc((cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、'))}。${cur.adultMode?'可以完成或中途离开。':'在场有人未满 18 岁，只保留普通家庭往来。'}</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完成</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途离开</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            const venueOpts=(spec.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
            body+=`<p class="item-desc">可发起或参加家庭聚会。可拒绝或中途离开。只要在场有任何人未满 18 岁，就只做普通家庭往来，不出现成人选项、成人对话或成人后果。</p>
              ${inbox.map(row=>{const p=person(row.from);return `<div class="a5-row"><span>来自 ${esc(p?.name||row.from)}</span>
                <button type="button" class="btn-subtle" data-a5-family-join="${esc(row.id)}">参加</button>
                <button type="button" class="btn-subtle" data-a5-family-decline="${esc(row.id)}">拒绝</button></div>`;}).join('')||'<p class="item-desc">当前没有待参加的家庭聚会邀请。</p>'}
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              <div class="a5-pick"><p class="item-desc">家人或亲友</p>${pickList(family,'interact','暂无家人或亲友')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-family-invite>发起家庭聚会</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(spec?.size==='contest'){
          const inbox=(read().contestInbox||[]).filter(x=>x&&x.status==='pending');
          if(cur.step==='ongoing'){
            body+=`<p class="item-desc">比赛进行中 · ${cur.visibility==='public'?'公开':'私下'} · ${esc(venues[cur.venue]?.name||'')} · ${esc((cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、'))}${cur.refusedIds?.length?' · 有人拒绝报名':''}。可以完赛、弃权或中途退出。</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完赛并记名次</button>
                <button type="button" class="btn-subtle" data-a5-round="forfeit">弃权</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途退出</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            const venueOpts=(spec.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
            body+=`<p class="item-desc">满 18 岁可报名或旁观。可选公开或私下。私下比赛不能旁观。参加者可拒绝、弃权或中途退出。</p>
              ${inbox.map(row=>{const p=person(row.from);return `<div class="a5-row"><span>来自 ${esc(p?.name||row.from)} · ${row.visibility==='public'?'公开':'私下'}</span>
                <button type="button" class="btn-subtle" data-a5-contest-join="${esc(row.id)}">报名参加</button>
                <button type="button" class="btn-subtle" data-a5-contest-decline="${esc(row.id)}">拒绝</button></div>`;}).join('')||'<p class="item-desc">当前没有待处理的比赛邀请。</p>'}
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              <label>形式 <select data-a5-contest-vis><option value="private">私下</option><option value="public">公开</option></select></label>
              <div class="a5-pick"><p class="item-desc">选择对象</p>${pickList(peerList,'interact','暂无符合安排台条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-contest-register>报名并邀请</button>
                <button type="button" class="btn-subtle" data-a5-contest-watch>旁观公开比赛</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(spec?.size==='gather'){
          const inbox=(read().gatherInbox||[]).filter(x=>x&&x.status==='pending');
          if(cur.step==='ongoing'){
            body+=`<p class="item-desc">聚会进行中 · ${cur.visibility==='public'?'公开':'私下'} · ${cur.withPartner?'带伴侣':'不带伴侣'} · ${esc(venues[cur.venue]?.name||'')} · ${esc((cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、'))}${cur.lateIds?.length?' · 有人迟到':''}${cur.refusedIds?.length?' · 有人已拒绝':''}。可以完成或中途离开。</p>
              <div class="county-choices">
                <button type="button" class="btn-primary" data-a5-round="finish">完成聚会</button>
                <button type="button" class="btn-subtle" data-a5-round="late">记下迟到</button>
                <button type="button" class="btn-subtle" data-a5-round="leave">中途离开</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            const venueOpts=(spec.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
            body+=`<p class="item-desc">满 18 岁可发起或参加聚会。可选公开或私下、带伴侣或不带。参加者可拒绝、迟到或中途离开。</p>
              ${inbox.map(row=>{const p=person(row.from);return `<div class="a5-row"><span>来自 ${esc(p?.name||row.from)} · ${row.visibility==='public'?'公开':'私下'}</span>
                <button type="button" class="btn-subtle" data-a5-gather-join="${esc(row.id)}">参加</button>
                <button type="button" class="btn-subtle" data-a5-gather-decline="${esc(row.id)}">拒绝</button></div>`;}).join('')||'<p class="item-desc">当前没有待参加的聚会邀请。</p>'}
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              <label>形式 <select data-a5-gather-vis><option value="private">私下</option><option value="public">公开</option></select></label>
              <label>伴侣 <select data-a5-gather-partner><option value="no">不带伴侣</option><option value="yes">带伴侣</option></select></label>
              <div class="a5-pick"><p class="item-desc">选择对象</p>${pickList(peerList,'interact','暂无符合安排台条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-gather-invite>发起聚会</button>
                <button type="button" class="btn-subtle" data-a5-round="late">我可能迟到</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }
        }else if(cur.step==='ongoing'){
          body+=`<p class="item-desc">${esc(spec.name)}进行中 · ${esc(venues[cur.venue]?.name||'')} · ${esc((cur.peerIds||[]).map(id=>person(id)?.name).filter(Boolean).join('、')||person(cur.peerId)?.name||'')}${cur.withPartner?' · 带伴侣参加':''}。可以完成，也可以中途停下。</p>
            <div class="county-choices">
              <button type="button" class="btn-primary" data-a5-round="finish">完成互动</button>
              <button type="button" class="btn-subtle" data-a5-round="stop">中途停下</button>
              <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
            </div>`;
        }else{
          const venueOpts=(spec?.venues||[]).map(id=>`<option value="${id}">${esc(venues[id].name)}</option>`).join('');
          const partnerPick=`<label>伴侣 <select data-a5-group-partner><option value="no">不带伴侣</option><option value="yes">带伴侣参加</option></select></label>`;
          if(spec?.size==='manyToOne'){
            body+=`<p class="item-desc">多对一：多名满 18 岁角色对应一名满 18 岁对象。可选带伴侣参加。带上的伴侣必须满 18 岁并同意。所有人都要同意。任一方可拒绝或中途停下。不会默认成功。</p>
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              ${partnerPick}
              <div class="a5-pick"><p class="item-desc">对应对象</p>${pickList(peerList,'target','暂无符合安排台条件的对象')}</div>
              <div class="a5-pick"><p class="item-desc">多方一侧</p>${pickList(peerList,'interact','暂无符合安排台条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-group-invite>发出邀请</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else if(spec?.size==='manyToMany'){
            body+=`<p class="item-desc">多对多：双方各有多人。所有相关人都必须满 18 岁且都同意。任一方可拒绝或中途停下。不会默认成功。</p>
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              ${partnerPick}
              <p class="item-desc">本方再选至少一人；带伴侣时本方可只带伴侣。</p>
              <div class="a5-pick"><p class="item-desc">本方</p>${pickList(peerList,'own','暂无符合安排台条件的对象')}</div>
              <p class="item-desc">对方至少两人。</p>
              <div class="a5-pick"><p class="item-desc">对方</p>${pickList(peerList,'other','暂无符合安排台条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-group-invite>发出邀请</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else if(spec?.size==='swap'){
            body+=`<p class="item-desc">交换：各方都满 18 岁且都同意才开始。可选带伴侣参加。带上的伴侣必须满 18 岁并同意。任一方可拒绝或中途停下。不会默认成功。</p>
              ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
              ${partnerPick}
              <div class="a5-pick"><p class="item-desc">选择对象</p>${pickList(peerList.filter(p=>p.id!==partner?.id),'interact','暂无符合安排台条件的对象')}</div>
              <div class="county-choices">
                <button type="button" class="btn-subtle" data-a5-group-invite>发出邀请</button>
                <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
              </div>`;
          }else{
            body+=`<p class="item-desc">${esc(spec?.name||'互动')} · 对方可以拒绝。${spec?.size==='multi'?'任一人拒绝则该次停止。':spec?.needPartner?'对象为现任伴侣。':''}</p>
            ${chipPick('场所','data-a5-interact-venue',(venueOpts.match(/value="([^"]+)"/g)||[]).map(x=>({id:x.slice(7,-1),label:(venues[x.slice(7,-1)]||{}).name||x.slice(7,-1)})))}
            ${spec?.size==='multi'||spec?.size==='pair'?`<div class="a5-pick"><p class="item-desc">选择对象</p>${pickList(peerList,'interact','暂无符合安排台条件的对象')}</div>`:spec?.needPartner?'':`<div class="a5-pick"><p class="item-desc">对象</p>${pickList(peerList,'peer','暂无符合安排台条件的对象')}</div>`}
            <div class="a5-sticky-actions">
              <button type="button" class="btn-primary" data-a5-interact-invite>发出邀请</button>
              <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
            </div>`;
          }
        }
      }else{
        const venue=venues[cur.kind];
        const venueCatList=(venue?.cats||[]).filter(c=>cats.includes(c));
        const leaveRow=`<div class="county-choices a5-quiet-actions">
          <button type="button" class="btn-subtle" data-a5-round="later">改日再来</button>
          <button type="button" class="btn-subtle" data-a5-round="leave">离开</button>
          <button type="button" class="btn-subtle" data-a5-round="cancel">取消回合</button>
        </div>`;
        if(venuePath!=='category'){
          body+=stepBlock(1,'选择这次怎么过',`<div class="a5-play-grid">
            <article class="a5-play-card"><strong>只交谈</strong><p>记下交谈，不进入下一步。</p><button type="button" class="btn-subtle" data-a5-round="talk">只交谈</button></article>
            <article class="a5-play-card"><strong>只停留</strong><p>记下停留，不进入下一步。</p><button type="button" class="btn-subtle" data-a5-round="stay">只停留</button></article>
            <article class="a5-play-card"><strong>按分类进行</strong><p>先选分类，再决定独自或约人。</p><button type="button" class="btn-primary" data-a5-venue-path="category">按分类进行</button></article>
          </div>`)+leaveRow;
        }else if(!venuePicked.length){
          body+=stepBlock(2,'选分类',catPick('data-a5-venue-cat',venueCatList,venuePicked)+`<div class="county-choices"><button type="button" class="btn-subtle" data-a5-cat-all="data-a5-venue-cat">全选已接受分类</button><button type="button" class="btn-subtle" data-a5-cat-none="data-a5-venue-cat">清空分类</button><button type="button" class="btn-subtle" data-a5-venue-back="1">返回选择动作</button></div>
            <div class="a5-sticky-actions"><button type="button" class="btn-primary" data-a5-venue-next>下一步</button></div>`)+leaveRow;
        }else if(!venueMode){
          body+=stepBlock(3,'独自或约人',`<p class="item-desc">已选分类：${esc(catLabel(venuePicked))}。不选对象也可以独自确认。对方可以拒绝。</p>
            <div class="a5-play-grid">
              <article class="a5-play-card"><strong>独自完成</strong><p>不邀请其他人。</p><button type="button" class="btn-primary" data-a5-venue-mode="solo">独自完成</button></article>
              <article class="a5-play-card"><strong>约一个人</strong><p>先点选对象，再看预计。</p><button type="button" class="btn-subtle" data-a5-venue-mode="peer">约一个人</button></article>
            </div>
            <div class="county-choices"><button type="button" class="btn-subtle" data-a5-venue-back="2">返回选分类</button></div>`)+leaveRow;
        }else if(venueMode==='peer'&&!pickSel.peer){
          body+=stepBlock(3,'选对象',`<div class="a5-pick">${pickList(peerList,'peer','暂无符合安排台条件的对象')}</div>
            <div class="county-choices"><button type="button" class="btn-subtle" data-a5-venue-back="3">返回独自或约人</button></div>`)+leaveRow;
        }else{
          body+=stepBlock(4,'看预计并确认',`<p class="item-desc">${venueMode==='peer'?'对象：'+esc(person(pickSel.peer)?.name||'未选'):'独自完成'} · ${esc(catLabel(venuePicked))}</p>
            ${venuePicked.map(c=>`<input type="checkbox" data-a5-venue-cat value="${esc(c)}" checked hidden>`).join('')}
            ${venueMode==='peer'?`<input type="hidden" data-a5-peer value="${esc(pickSel.peer)}">`:''}
            ${previewMarkup()}
            <p class="item-desc" id="a5VenueWait">请勾选本人确认后再结算。</p>
            <div class="county-choices"><button type="button" class="btn-subtle" data-a5-venue-back="${venueMode==='peer'?'peer':'3'}">返回上一步</button></div>
            <div class="a5-sticky-actions">
              ${venueMode==='solo'?'<button type="button" class="btn-primary" data-a5-venue-solo disabled>独自确认并结算</button>':'<button type="button" class="btn-primary" data-a5-venue-peer disabled>约人确认并结算</button>'}
            </div>`)+leaveRow;
        }
      }
    }else if(!roundGroup){
      const groups=[['practice','分类练习','独自练习或约人'],['venue','场所','各场所回合'],['meet','约法','私约、公约和其他约法'],['interact','互动','聊天、同行、聚会和比赛'],['people','对象','先看可约的人'],['after','事后','后续、来信和今晚计划'],['pact','约定与线上','伴侣约定、cosplay、线上约']];
      body+=`<p class="item-desc">先选一组，再看这一组里的项目。每天每类一次。拒绝后当天不能再约同一人。</p>
        <div class="a5-group-grid">${groups.map(([id,label,hint])=>`<button type="button" class="btn-subtle a5-group-btn" data-a5-round-group="${id}"><strong>${label}</strong><small>${hint}</small></button>`).join('')}</div>`;
    }else{
      if(roundGroup==='practice'||roundGroup==='venue')body+=`<div class="a5-tabs a5-tabs-2"><button type="button" class="${roundGroup==='venue'?'btn-primary':'btn-subtle'}" data-a5-round-group="venue">场所</button><button type="button" class="${roundGroup==='practice'?'btn-primary':'btn-subtle'}" data-a5-round-group="practice">分类练习</button></div>`;
      if(roundGroup==='practice')body+=`<p class="item-desc">独自练习，或约人确认。每天每类一次。</p>
        ${cats.length?entryCards(cats.map(c=>({attr:'data-a5-practice',id:c,title:categoryNames[c]||c,hint:'经验 '+level(a.id,c)+(preferred(a.id).includes(c)?' · 偏好':'')+(training(a.id,c)?' · 在学':''),action:'开始练习'}))):'<p class="item-desc">还没有接受任何分类，请先到分类页保存接受范围。</p>'}`;
      else if(roundGroup==='venue'){
        const open=Object.entries(venues).filter(([id])=>!venueBlocked(id));
        const later=Object.entries(venues).filter(([id])=>venueBlocked(id));
        const cards=rows=>entryCards(rows.map(([id,v])=>({attr:'data-a5-venue',id,title:v.name,hint:venueHint(id),disabled:venueBlocked(id),action:venueBlocked(id)?venueHint(id):'进入'})));
        body+=`${open.length?cards(open):'<p class="item-desc">当前没有可进入的场所回合。</p>'}
        ${later.length?`<details class="a5-week-fold"><summary>暂不可进 · ${later.length} 处</summary>${cards(later)}</details>`:''}`;
      }
      else if(roundGroup==='meet')body+=`<p class="item-desc">对方可以拒绝。每天每类一次。</p>
        ${entryCards(Object.entries(meetKinds).map(([id,spec])=>({attr:'data-a5-meet',id,title:spec.name,hint:meetHint(id)+' · '+(spec.need===spec.max?spec.need:spec.need+'–'+spec.max)+' 人',disabled:meetBlocked(id),action:meetBlocked(id)?meetHint(id):'进入'})))}`;
      else if(roundGroup==='interact'&&!interactSection)body+=`<p class="item-desc">先选一组，再看这一组里的项目。对方可以拒绝，也可以中途停下。</p>
        <div class="a5-group-grid">${interactSections.map(([id,label,ids])=>`<button type="button" class="btn-subtle a5-group-btn" data-a5-interact-section="${id}"><strong>${label}</strong><small>${ids.length} 项</small></button>`).join('')}</div>`;
      else if(roundGroup==='interact'){
        const section=interactSections.find(([id])=>id===interactSection)||interactSections[0];
        body+=`<div class="county-choices"><button type="button" class="btn-subtle" data-a5-interact-section="">返回互动分组</button></div>
          <h3>${esc(section[1])} · 满 18 岁</h3><p class="item-desc">对方可以拒绝，也可以中途停下。</p>
          ${entryCards(section[2].map(id=>{const spec=interactModes[id];return {attr:'data-a5-interact',id,title:spec.name,hint:interactHint(id),disabled:interactBlocked(id),action:interactBlocked(id)?interactHint(id):'进入'};}))}`;
      }
      else if(roundGroup==='people')body+=`${pickList(peerList,'peer','暂无符合安排台条件的对象')}${peopleActions()}`;
      else if(roundGroup==='pact')body+=`<div class="county-choices"><button type="button" class="btn-subtle" data-a5-round-group="after">返回后续</button></div><h3>伴侣约定</h3>
        <p class="item-desc">${read().pact?.status==='active'?'进行中：'+esc(pactKinds[read().pact.kind]||read().pact.kind)+' · 随时可停下':'当前没有进行中的约定。双方自愿。'}</p>
        <div class="county-choices">
          <button type="button" class="btn-subtle" data-a5-pact>提出伴侣约定</button>
          <button type="button" class="btn-subtle" data-a5-pact-stop>停下当前约定</button>
        </div>
        <h3>cosplay 与线上约</h3>
        <div class="county-choices">
          <button type="button" class="btn-subtle" data-a5-cosplay>进入 cosplay 回合</button>
          <button type="button" class="btn-subtle" data-a5-online>打开线上约</button>
        </div>`;
      else body+=`<div class="county-choices"><button type="button" class="btn-subtle" data-a5-round-group="pact">约定与线上</button></div>
        <h3>后续与来信</h3>
        <p class="item-desc">${follows.length?'有 '+follows.length+' 条到期待续':'暂无到期待续'} · ${plan&&plan.day===S().day?(plan.done?'今晚计划已完成':plan.cancelled?'今晚计划已取消':'今晚计划：'+(venues[plan.kind]?.name||meetKinds[plan.kind]?.name||plan.kind)):'今晚尚未排计划'}</p>
        <div class="county-choices">
          <button type="button" class="btn-subtle" data-a5-follow>处理到期待续</button>
          <button type="button" class="btn-subtle" data-a5-letter>打开来信回合</button>
          <button type="button" class="btn-subtle" data-a5-plan-cancel>取消今晚计划</button>
        </div>
        <details class="a5-week-fold"><summary>排进今晚</summary>
          <div class="county-choices">${Object.entries(venues).map(([id,v])=>`<button type="button" class="btn-subtle" data-a5-plan="${id}">排进今晚 · ${esc(v.name)}</button>`).join('')}
            <button type="button" class="btn-subtle" data-a5-plan="practice">排进今晚 · 分类练习</button>
            <button type="button" class="btn-subtle" data-a5-plan="private">排进今晚 · 私约</button>
            <button type="button" class="btn-subtle" data-a5-plan="cosplay">排进今晚 · cosplay</button>
            <button type="button" class="btn-subtle" data-a5-plan="online">排进今晚 · 线上约</button></div>
        </details>`;
    }
    const last=read().rounds?.current;
    if(last&&last.status&&last.status!=='open'){
      const settle=read().lastSettle;
      body+=`<section class="a5-last-result"><strong>上一回结果</strong><p>${settle?esc((settle.satisfy||'')+' · '+(settle.experience||'')+(settle.people>1?settle.again?' · 对方愿意再约':' · 对方这两天不想再约':'')+' · 累计 '+settle.times+' 次'):esc(last.result||last.status)}</p><p class="item-desc">明天可做后续，或再开新回合。</p></section>`;
    }
    if(!cur&&read().lastSettle?.reviewPending)body+=`<div class="county-choices"><button type="button" class="btn-primary" data-a5-review-start>复盘上次安排</button><button type="button" class="btn-subtle" data-a5-open-stats>查看次数统计</button></div>`;
    // Reminders belong to an unfinished follow-up. Without one there is nothing left to handle.
    const waiting=(read().followups||[]).filter(f=>f&&f.done!==true);
    if(!cur&&waiting.length){
      const relation=read().relationNote?.pending?relationLabels[read().relationNote.kind]||'':'';
      const notes=aftermathKeys.filter(k=>read()[k]?.pending).length;
      if(relation||notes)body+=`<section class="a5-after-note"><strong>待处理的后续</strong>
        <p>${[relation,notes?notes+' 项事后记录待回访':''].filter(Boolean).join(' · ')}。${follows.length?'现在就能处理。':'明天可以处理。'}</p>
        ${follows.length?'<div class="county-choices"><button type="button" class="btn-primary" data-a5-follow-now>现在处理</button></div>':''}</section>`;
    }
    return `<section class="a5-rounds"><p class="a5-feedback" id="a5RoundFeedback" role="status">${esc(lastNote)}</p>${body}</section>`;
  }
  function bind(root,rerender){
    if(!root||typeof root.querySelectorAll!=='function')return;
    const feedback=msg=>{lastNote=msg||'';const el=root.querySelector('#a5RoundFeedback');if(el)el.textContent=lastNote;};
    const run=(out)=>{
      const msg=String(out.msg||'');
      feedback(msg);
      if(out.ok){const cur=read().rounds?.current;if(cur?.status==='done')notePlanDone(cur.meet||cur.kind);rerender?.();}
    };
    const rememberChecks=()=>{
      const take=(kind,sel)=>{
        const visible=new Set([...root.querySelectorAll(sel)].map(el=>el.value));
        const kept=(pickSel[kind]||[]).filter(id=>!visible.has(id));
        const checked=[...root.querySelectorAll(sel+':checked')].map(el=>el.value);
        pickSel[kind]=[...new Set([...kept,...checked])];
      };
      take('meet','[data-a5-meet-peer]');
      take('interact','[data-a5-interact-peer]');
      take('share','[data-a5-share-peer]');
      take('own','[data-a5-own-peer]');
      take('other','[data-a5-other-peer]');
    };
    root.querySelectorAll('[data-a5-pick-page]').forEach(btn=>btn.onclick=()=>{rememberChecks();pickPage+=Number(btn.dataset.a5PickPage)||0;rerender?.();});
    root.querySelectorAll('[data-a5-pick-one]').forEach(btn=>btn.onchange=()=>{pickSel.peer=btn.dataset.a5PickOne;rerender?.();});
    root.querySelectorAll('[data-a5-meet-peer],[data-a5-interact-peer],[data-a5-share-peer],[data-a5-own-peer],[data-a5-other-peer]').forEach(el=>el.onchange=()=>{rememberChecks();if(openRound()?.kind==='meet')rerender?.();else fillPreview(root,openRound());});
    root.querySelectorAll('[data-a5-round-group]').forEach(btn=>btn.onclick=()=>{setRoundGroup(btn.dataset.a5RoundGroup);rerender?.();});
    root.querySelectorAll('[data-a5-interact-section]').forEach(btn=>btn.onclick=()=>{setInteractSection(btn.dataset.a5InteractSection);rerender?.();});
    root.querySelector('[data-a5-venue-path]')?.addEventListener('click',()=>{venuePath='category';venuePicked=[];venueMode='';rerender?.();});
    root.querySelector('[data-a5-venue-next]')?.addEventListener('click',()=>{
      venuePicked=[...root.querySelectorAll('[data-a5-venue-cat]:checked')].map(el=>el.value);
      if(!venuePicked.length){feedback('请先选择分类。');return;}
      venueMode='';
      rerender?.();
    });
    root.querySelectorAll('[data-a5-venue-mode]').forEach(btn=>btn.onclick=()=>{
      venueMode=btn.dataset.a5VenueMode==='peer'?'peer':'solo';
      if(venueMode==='solo')pickSel.peer='';
      rerender?.();
    });
    root.querySelectorAll('[data-a5-venue-back]').forEach(btn=>btn.onclick=()=>{
      const step=btn.dataset.a5VenueBack;
      if(step==='1'){venuePath='';venuePicked=[];venueMode='';pickSel.peer='';}
      else if(step==='2'){venuePicked=[];venueMode='';pickSel.peer='';}
      else if(step==='peer')pickSel.peer='';
      else{venueMode='';pickSel.peer='';}
      rerender?.();
    });
    root.querySelectorAll('[data-a5-meet-back]').forEach(btn=>btn.onclick=()=>{
      const step=Number(btn.dataset.a5MeetBack)||1;
      meetStage=step;
      rerender?.();
    });
    root.querySelector('[data-a5-meet-next]')?.addEventListener('click',e=>{rememberChecks();meetStage=Number(e.currentTarget.dataset.a5MeetNext)||1;rerender?.();});
    root.querySelector('[data-a5-people-meet]')?.addEventListener('click',()=>run(startMeet('private',{peerIds:[pickSel.peer]})));
    root.querySelector('[data-a5-people-chat]')?.addEventListener('click',()=>run(startInteract('chat',{peerId:pickSel.peer})));
    root.querySelector('[data-a5-people-profile]')?.addEventListener('click',()=>{
      const peer=person(pickSel.peer);
      if(peer)window.N2?.openPeerProfile?.(window.GameUI,peer);
    });
    root.querySelectorAll('[data-a5-practice]').forEach(btn=>btn.onclick=()=>run(start('practice',{category:btn.dataset.a5Practice})));
    root.querySelectorAll('[data-a5-venue]').forEach(btn=>btn.onclick=()=>run(start(btn.dataset.a5Venue)));
    root.querySelectorAll('[data-a5-meet]').forEach(btn=>btn.onclick=()=>run(startMeet(btn.dataset.a5Meet)));
    root.querySelectorAll('[data-a5-interact]').forEach(btn=>btn.onclick=()=>run(startInteract(btn.dataset.a5Interact)));
    root.querySelector('[data-a5-pact]')?.addEventListener('click',()=>run(startPact()));
    root.querySelector('[data-a5-pact-stop]')?.addEventListener('click',()=>run(stopPact()));
    root.querySelector('[data-a5-pact-propose]')?.addEventListener('click',()=>run(choose('propose',{pact:root.querySelector('[data-a5-pact-kind]')?.value})));
    root.querySelector('[data-a5-interact-invite]')?.addEventListener('click',()=>{rememberChecks();run(choose('invite',{venue:chosen(root,'[data-a5-interact-venue]'),peerId:root.querySelector('[data-a5-peer]')?.value||pickSel.peer,peerIds:pickSel.interact.length?pickSel.interact:[...root.querySelectorAll('[data-a5-interact-peer]:checked')].map(el=>el.value)}));});
    root.querySelector('[data-a5-group-invite]')?.addEventListener('click',()=>run(choose('invite',{venue:chosen(root,'[data-a5-interact-venue]'),withPartner:root.querySelector('[data-a5-group-partner]')?.value==='yes',peerIds:[...root.querySelectorAll('[data-a5-interact-peer]:checked, [data-a5-own-peer]:checked')].map(el=>el.value),otherIds:[...root.querySelectorAll('[data-a5-other-peer]:checked')].map(el=>el.value),targetId:root.querySelector('[data-a5-one-target]')?.value||''})));
    root.querySelector('[data-a5-gather-invite]')?.addEventListener('click',()=>run(choose('invite',{venue:chosen(root,'[data-a5-interact-venue]'),visibility:root.querySelector('[data-a5-gather-vis]')?.value,withPartner:root.querySelector('[data-a5-gather-partner]')?.value==='yes',peerIds:[...root.querySelectorAll('[data-a5-interact-peer]:checked')].map(el=>el.value)})));
    root.querySelectorAll('[data-a5-gather-join]').forEach(btn=>btn.onclick=()=>run(choose('join',{inviteId:btn.dataset.a5GatherJoin})));
    root.querySelectorAll('[data-a5-gather-decline]').forEach(btn=>btn.onclick=()=>run(choose('decline',{inviteId:btn.dataset.a5GatherDecline})));
    root.querySelector('[data-a5-contest-register]')?.addEventListener('click',()=>run(choose('register',{venue:chosen(root,'[data-a5-interact-venue]'),visibility:root.querySelector('[data-a5-contest-vis]')?.value,peerIds:[...root.querySelectorAll('[data-a5-interact-peer]:checked')].map(el=>el.value)})));
    root.querySelector('[data-a5-contest-watch]')?.addEventListener('click',()=>run(choose('watch',{venue:chosen(root,'[data-a5-interact-venue]'),visibility:root.querySelector('[data-a5-contest-vis]')?.value})));
    root.querySelectorAll('[data-a5-contest-join]').forEach(btn=>btn.onclick=()=>run(choose('join',{inviteId:btn.dataset.a5ContestJoin})));
    root.querySelectorAll('[data-a5-contest-decline]').forEach(btn=>btn.onclick=()=>run(choose('decline',{inviteId:btn.dataset.a5ContestDecline})));
    root.querySelector('[data-a5-family-invite]')?.addEventListener('click',()=>run(choose('invite',{venue:chosen(root,'[data-a5-interact-venue]'),peerIds:[...root.querySelectorAll('[data-a5-interact-peer]:checked')].map(el=>el.value)})));
    root.querySelector('[data-a5-share-invite]')?.addEventListener('click',()=>run(choose('invite',{venue:chosen(root,'[data-a5-interact-venue]'),peerIds:[...root.querySelectorAll('[data-a5-share-peer]:checked')].map(el=>el.value)})));
    root.querySelector('[data-a5-car-invite]')?.addEventListener('click',()=>run(choose('invite',{venue:chosen(root,'[data-a5-interact-venue]'),withPartner:root.querySelector('[data-a5-car-mode]')?.value==='partner',peerId:root.querySelector('[data-a5-peer]')?.value})));
    root.querySelector('[data-a5-place-invite]')?.addEventListener('click',()=>run(choose('invite',{meetStyle:root.querySelector('[data-a5-place-style]')?.value,peerId:root.querySelector('[data-a5-peer]')?.value})));
    root.querySelector('[data-a5-foreign-invite]')?.addEventListener('click',()=>run(choose('invite',{channel:root.querySelector('[data-a5-foreign-channel]')?.value,meetStyle:root.querySelector('[data-a5-foreign-style]')?.value,venue:chosen(root,'[data-a5-interact-venue]'),peerId:root.querySelector('[data-a5-peer]')?.value})));
    root.querySelector('[data-a5-kin-invite]')?.addEventListener('click',()=>run(choose('invite',{channel:root.querySelector('[data-a5-kin-channel]')?.value,meetStyle:root.querySelector('[data-a5-kin-style]')?.value,venue:chosen(root,'[data-a5-interact-venue]'),peerId:root.querySelector('[data-a5-peer]')?.value})));
    root.querySelector('[data-a5-job-invite]')?.addEventListener('click',()=>run(choose('invite',{channel:root.querySelector('[data-a5-job-channel]')?.value,meetStyle:root.querySelector('[data-a5-job-style]')?.value,venue:chosen(root,'[data-a5-interact-venue]'),peerId:root.querySelector('[data-a5-peer]')?.value})));
    root.querySelectorAll('[data-a5-family-join]').forEach(btn=>btn.onclick=()=>run(choose('join',{inviteId:btn.dataset.a5FamilyJoin})));
    root.querySelectorAll('[data-a5-family-decline]').forEach(btn=>btn.onclick=()=>run(choose('decline',{inviteId:btn.dataset.a5FamilyDecline})));
    root.querySelector('[data-a5-cosplay]')?.addEventListener('click',()=>run(startCosplay()));
    root.querySelector('[data-a5-online]')?.addEventListener('click',()=>run(startOnline()));
    root.querySelector('[data-a5-urge-open]')?.addEventListener('click',()=>run(startUrge()));
    root.querySelector('[data-a5-urge-on]')?.addEventListener('click',()=>run(setUrge(true)));
    root.querySelector('[data-a5-urge-off]')?.addEventListener('click',()=>run(setUrge(false)));
    root.querySelector('[data-a5-follow-now]')?.addEventListener('click',()=>run(startFollow()));
    root.querySelector('[data-a5-follow]')?.addEventListener('click',()=>run(startFollow()));
    root.querySelector('[data-a5-letter]')?.addEventListener('click',()=>run(startLetter()));
    root.querySelector('[data-a5-plan-cancel]')?.addEventListener('click',()=>run(cancelPlan()));
    root.querySelectorAll('[data-a5-plan]').forEach(btn=>btn.onclick=()=>run(setPlan(btn.dataset.a5Plan)));
    root.querySelectorAll('[data-a5-round]').forEach(btn=>btn.onclick=()=>{
      const peer=root.querySelector('[data-a5-peer]')?.value||'';
      run(choose(btn.dataset.a5Round,{peerId:peer}));
    });
    root.querySelectorAll('[data-a5-cat-all]').forEach(btn=>btn.onclick=()=>{root.querySelectorAll('['+btn.dataset.a5CatAll+']').forEach(el=>{el.checked=true;});if(openRound()?.kind==='meet'){meetCats=[...root.querySelectorAll('[data-a5-meet-cat]:checked')].map(el=>el.value);rerender?.();}else fillPreview(root,openRound());});
    root.querySelectorAll('[data-a5-cat-none]').forEach(btn=>btn.onclick=()=>{root.querySelectorAll('['+btn.dataset.a5CatNone+']').forEach(el=>{el.checked=false;});if(openRound()?.kind==='meet'){meetCats=[];rerender?.();}else fillPreview(root,openRound());});
    root.querySelectorAll('[data-a5-review]').forEach(btn=>btn.onclick=()=>run(choose(btn.dataset.a5Review)));
    root.querySelector('[data-a5-review-start]')?.addEventListener('click',()=>run(startReview()));
    root.querySelector('[data-a5-open-stats]')?.addEventListener('click',()=>window.N2?.openOwnProfile?.(window.GameUI));
    const picked=(attr)=>[...root.querySelectorAll('['+attr+']:checked')].map(el=>el.value);
    const refreshPreview=()=>{rememberChecks();fillPreview(root,openRound());};
    root.querySelectorAll('[data-a5-meet-venue]').forEach(el=>el.addEventListener('change',()=>{meetVenue=el.value;meetCats=meetCats.filter(c=>venues[meetVenue]?.cats.includes(c));meetStage=2;rerender?.();}));
    root.querySelectorAll('[data-a5-meet-venue]:checked').forEach(el=>el.addEventListener('click',()=>{meetStage=2;rerender?.();}));
    root.querySelectorAll('[data-a5-meet-cat]').forEach(el=>el.addEventListener('change',()=>{meetCats=[...root.querySelectorAll('[data-a5-meet-cat]:checked')].map(item=>item.value);rerender?.();}));
    root.querySelectorAll('[data-a5-venue-cat],[data-a5-cos-venue],[data-a5-cos-cat],[data-a5-online-cat],[data-a5-meet-peer],[data-a5-pick-one]').forEach(el=>el.addEventListener('change',refreshPreview));
    root.querySelector('#a5DeskConfirm')?.addEventListener('change',()=>fillPreview(root,openRound()));
    fillPreview(root,openRound());
    root.querySelector('[data-a5-venue-solo]')?.addEventListener('click',()=>run(choose('category',{categories:picked('data-a5-venue-cat')})));
    root.querySelector('[data-a5-venue-peer]')?.addEventListener('click',()=>run(choose('category',{categories:picked('data-a5-venue-cat'),peerId:root.querySelector('[data-a5-peer]')?.value||pickSel.peer||''})));
    root.querySelector('[data-a5-meet-invite]')?.addEventListener('click',()=>{
      rememberChecks();
      const peerIds=pickSel.meet.length?pickSel.meet:[...root.querySelectorAll('[data-a5-meet-peer]:checked')].map(el=>el.value);
      run(choose('invite',{venue:chosen(root,'[data-a5-meet-venue]')||meetVenue,categories:picked('data-a5-meet-cat').length?picked('data-a5-meet-cat'):meetCats,peerIds}));
    });
    root.querySelector('[data-a5-cos-shop]')?.addEventListener('click',()=>run(choose('shop')));
    root.querySelector('[data-a5-cos-invite]')?.addEventListener('click',()=>run(choose('invite',{
      role:chosen(root,'[data-a5-cos-role]'),
      venue:chosen(root,'[data-a5-cos-venue]'),
      categories:picked('data-a5-cos-cat'),
      peerId:root.querySelector('[data-a5-peer]')?.value||pickSel.peer||''
    })));
    root.querySelector('[data-a5-online-invite]')?.addEventListener('click',()=>run(choose('invite',{
      mode:chosen(root,'[data-a5-online-mode]'),
      categories:picked('data-a5-online-cat'),
      peerId:root.querySelector('[data-a5-peer]')?.value||pickSel.peer||''
    })));
    root.querySelectorAll('[data-a5-online-accept]').forEach(btn=>btn.onclick=()=>run(choose('accept',{inviteId:btn.dataset.a5OnlineAccept,categories:picked('data-a5-online-cat')})));
    root.querySelectorAll('[data-a5-online-decline]').forEach(btn=>btn.onclick=()=>run(choose('decline',{inviteId:btn.dataset.a5OnlineDecline})));
    showDeskSettle();
  }
  // 同时只能进行一个回合：从别处进入时，直接带到没结束的那一个。
  function resumeOpen(kind){
    const cur=openRound();
    if(!cur||cur.kind===kind||cur.meet===kind)return false;
    window.GameUI?.toast?.('这里是没结束的回合。完成或取消后，就能去别的场所。','warn');
    window.GameUI.closeModal?.();
    window.GameUI.manageSubTab='a5-desk';
    window.A5AdultDesk?.showOpenRound?.();
    window.GameUI.setTab?.('manage');
    return true;
  }
  function openVenue(kind){
    if(resumeOpen(kind))return {ok:false,msg:'已打开未结束的回合。'};
    const out=start(kind);
    window.GameUI?.toast?.(out.msg,out.ok?'jade':'warn');
    if(out.ok){
      window.GameUI.closeModal?.();
      window.GameUI.manageSubTab='a5-desk';
      window.A5AdultDesk?.setTab?.('round');
      window.GameUI.setTab?.('manage');
    }
    return out;
  }
  function openCosplayFromShop(){
    if(resumeOpen('cosplay'))return {ok:false,msg:'已打开未结束的回合。'};
    const out=startCosplay();
    window.GameUI?.toast?.(out.msg,out.ok?'jade':'warn');
    if(out.ok){
      window.GameUI.closeModal?.();
      window.GameUI.manageSubTab='a5-desk';
      window.A5AdultDesk?.setTab?.('round');
      window.GameUI.setTab?.('manage');
    }
    return out;
  }
  window.A5PlayRounds={MIN_AGE,visible,start,choose,startFollow,startLetter,setPlan,cancelPlan,markup,bind,openVenue,pendingFollow,openRound,categoryNames,venues,meetKinds,interactModes,startMeet,startInteract,startPact,stopPact,startCosplay,startOnline,startUrge,setUrge,startReview,openCosplayFromShop,currentPartner,setRoundGroup,setInteractSection,categoryCountRange};
})();
