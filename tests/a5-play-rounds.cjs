'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const adult={id:'a',name:'甲',age:24,status:'single',gender:'M'};
const peer={id:'c',name:'丙',age:26,status:'single',gender:'M'};
const partner={id:'d',name:'丁',age:27,status:'dating',openRelationshipMode:'yes'};
const extra={id:'e',name:'戊',age:28,status:'single',gender:'F'};
const extra2={id:'f',name:'己',age:29,status:'single'};
const extra3={id:'g',name:'庚',age:30,status:'single'};
const extra4={id:'h',name:'辛',age:31,status:'single'};
const foreign={id:'w',name:'国际友人',age:27,status:'single',isForeign:true,speaksLocal:false};
const elder={id:'s',name:'年长友人',age:66,status:'single',gender:'M'};
const rough={id:'j',name:'夜巷熟人',age:33,status:'single',gender:'M',job:'黑市掮客'};
const young={id:'b',name:'乙',age:17,status:'single'};
const teen={id:'t',name:'童',age:17,status:'single'};
const people=[adult,peer,partner,extra,extra2,extra3,extra4,foreign,elder,rough,young,teen];
const state={day:4,period:2,adults:true,n2:{actorId:'a',profiles:{'p:a':{}}},
  dating:[{male:adult,female:partner}],
  marriages:[],
  m36Experience:{
    'p:a':{accepted386:['hand','chest','foot']},
    'p:c':{accepted386:['hand']},
    'p:d':{accepted386:['hand','exposure']},
    'p:e':{accepted386:['hand','exposure']},
    'p:f':{accepted386:['hand','exposure']},
    'p:g':{accepted386:['hand','exposure']},
    'p:h':{accepted386:['hand','exposure']},
    'p:w':{accepted386:['hand','chest','foot']},
    'p:s':{accepted386:['hand','chest','foot']},
    'p:j':{accepted386:['hand','chest','foot']}
  }};
let failSave=false;
const window={
  GameEngine:{state,isMarriageArchived:()=>false},
  HouseholdRelations:{adults:()=>state.adults===true,openMode:p=>p?.openRelationshipMode||'auto'},
  CountyChronicle:{data:()=>({adults:state.adults===true}),readInbox:()=>[{id:'L1',status:'open'}]},
  N2:{
    actor:()=>state.n2.actorId==='a'?adult:state.n2.actorId==='b'?young:null,
    selectedId:()=>state.n2.actorId||'',
    playable:p=>p&&p.age>=18,
    lookup:id=>people.find(p=>p.id===id)||null,
    people:()=>people,
    known:()=>true,
    profile:id=>state.n2.profiles['p:'+id]||{},
    isNearDeath:()=>false,
    getEnergy:()=>20,
    spendEnergy:(_id,n)=>({before:20,after:20-n,spent:n}),
    pay:()=>true,
    save:()=>!failSave
  },
  GameUI:{escapeAttr:s=>String(s),toast(){},closeModal(){},setTab(){}},
  M386ExperienceDetails:{preference:(_e,id)=>id==='a'?['hand']:[]},
  M3125CategorySchool:{courses:()=>[],learned:()=>0,open(){}},
  M3115IntimacyQuality:{level:(_e,_id,_cat)=>4},
  A5AdultDesk:{
    guardMain:()=>'',
    stamp(){},
    refusedToday:()=>false,
    noteRefusal(){},
    setTab(){}
  },
  M3VenueInvites:{saveAction:(e,fn)=>{
    const before=JSON.stringify(state.a5AdultDesk??null);
    const out=fn();
    if(out?.ok&&window.N2.save()!==false)return out;
    if(before==null)delete state.a5AdultDesk;else state.a5AdultDesk=JSON.parse(before);
    return out?.ok?{ok:false,msg:'存档未写入'}:out;
  }}
};
const ctx=vm.createContext({window});
vm.runInContext(fs.readFileSync('js/a5PlayRounds.js','utf8'),ctx,{filename:'js/a5PlayRounds.js'});
const R=window.A5PlayRounds;
assert.equal(R.MIN_AGE,18);
assert.equal(R.visible(adult),true);
{const {age,job}=adult;adult.age=18;assert.equal(R.visible(adult),true);adult.job='县中复读青年';assert.equal(R.visible(adult),false);adult.age=26;assert.equal(R.visible(adult),true);adult.age=17;adult.job='快递员';assert.equal(R.visible(adult),false);adult.age=age;adult.job=job;}
state.n2.actorId='b';
assert.equal(R.visible(),false);
assert.match(R.start('park').msg,/满 18 岁/);
state.n2.actorId='a';
assert.equal(R.start('practice',{category:'oral'}).ok,false);
assert.equal(R.start('practice',{category:'hand'}).ok,true);
assert.equal(R.choose('solo').ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].practice.hand,4);
assert.equal(state.a5AdultDesk.records['p:a'].stats.rounds,1);
assert.equal(state.a5AdultDesk.records['p:a'].stats.practice,1);
assert.equal(state.a5AdultDesk.records['p:a'].lastSettle.people,1);
assert.equal(state.a5AdultDesk.records['p:a'].lastSettle.times,1);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/经验度/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/人数 1/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/次数 1/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/满意度/);
assert.match(R.markup(),/先选一组/);
assert.doesNotMatch(R.markup(),/data-a5-meet="private"/);
R.setRoundGroup('venue');
state.period=1;
assert.match(R.markup(),/暂不可进/);
assert.match(R.markup(),/data-a5-venue="teahouse"[^>]*disabled|data-a5-venue="teahouse" disabled/);
state.period=2;
R.setRoundGroup('meet');
assert.match(R.markup(),/data-a5-meet="private"/);
assert.doesNotMatch(R.markup(),/data-a5-round-back/);
assert.match(R.markup(),/data-a5-meet="withPartner" >进入/);
R.setRoundGroup('');
assert.equal(R.start('practice',{category:'hand'}).ok,false);
state.day=5;
assert.equal(R.startFollow().ok,true);
assert.equal(R.choose('visit').ok,true);
assert.equal(R.pendingFollow().length,0);
state.period=1;
assert.match(R.start('teahouse').msg,/晚上/);
state.period=2;
assert.equal(R.start('teahouse').ok,true);
assert.match(R.markup(),/选择这次怎么过/);
assert.doesNotMatch(R.markup(),/data-a5-venue-cat/);
assert.equal(R.choose('category',{category:'hand',peerId:'c'}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/双方确认|茶馆/);
assert.equal(R.start('nightmarket').ok,true);
assert.equal(R.choose('category',{category:'foot',peerId:'c'}).ok,false);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'open');
assert.equal(R.choose('cancel').ok,true);
assert.equal(R.setPlan('park').ok,true);
assert.equal(R.startLetter().ok,true);
assert.equal(R.choose('later').ok,true);
const before=JSON.stringify(state.a5AdultDesk);
failSave=true;
assert.equal(R.start('park').ok,false);
assert.equal(JSON.stringify(state.a5AdultDesk),before);
failSave=false;

state.n2.actorId='b';
assert.equal(R.startMeet('private').ok,false);
assert.match(R.startMeet('private').msg,/满 18 岁/);
assert.equal(R.startCosplay().ok,false);
assert.equal(R.startOnline().ok,false);
assert.equal(R.setUrge(true).ok,false);
state.n2.actorId='a';
state.adults=false;
assert.equal(R.visible(),false);
assert.equal(R.startMeet('duo').ok,false);
state.adults=true;

assert.equal(R.startMeet('private').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['c']}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/私约完成/);
assert.equal(R.startMeet('private').ok,false);

state.day=6;
assert.equal(R.startMeet('publicMeet').ok,true);
assert.equal(R.choose('invite',{venue:'park',category:'foot',peerIds:['c']}).ok,false);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'open');
assert.equal(R.choose('cancel').ok,true);

state.day=7;
assert.equal(R.startMeet('anonymous').ok,true);
assert.equal(R.choose('cancel').ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'cancelled');

state.day=8;
assert.equal(R.startMeet('duo').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['c']}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/双人活动完成/);

state.day=9;
assert.equal(R.startMeet('multi').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['c']}).ok,false);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['c','e']}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/多人活动完成/);

state.day=10;
assert.equal(R.startMeet('group').ok,true);
assert.equal(R.choose('invite',{venue:'park',category:'hand',peerIds:['d','e','f','g']}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/群体活动完成/);

state.day=11;
assert.equal(R.startMeet('withPartner').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:[]}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/带着伴侣完成/);

state.day=12;
partner.openRelationshipMode='no';
assert.equal(R.startMeet('swap').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['e','f']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/不同意/);
partner.openRelationshipMode='yes';

state.day=13;
assert.equal(R.startMeet('swap').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['e','f']}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/交换伴侣完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/各方均已确认/);

state.day=3;
assert.equal(R.startMeet('secret').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['d']}).ok,false);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['c']}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/瞒着伴侣完成/);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.discovered,true);
assert.equal(state.a5AdultDesk.records['p:a'].relationNote.pending,true);

state.day=14;
assert.equal(R.startFollow().ok,true);
assert.equal(R.choose('confess').ok,true);

state.day=15;
assert.equal(R.setUrge(true).ok,true);
assert.equal(R.startUrge().ok,true);
assert.equal(R.choose('refuse').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/拒绝这次冲动/);
assert.equal(R.startUrge().ok,true);
assert.equal(R.choose('help').ok,true);
assert.equal(R.setUrge(false).ok,true);

state.day=16;
assert.equal(R.startCosplay().ok,true);
assert.equal(R.choose('invite',{role:'stage',venue:'park',category:'foot',peerId:'c'}).ok,false);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'open');
assert.equal(R.choose('cancel').ok,true);
state.day=17;
assert.equal(R.startCosplay().ok,true);
assert.equal(R.choose('invite',{role:'daily',venue:'online',category:'hand',peerId:'c'}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/cosplay 完成/);

state.day=18;
assert.equal(R.startOnline().ok,true);
assert.equal(R.choose('invite',{mode:'private',category:'hand',peerId:'c'}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/线上私约完成/);
state.day=19;
assert.equal(R.startOnline().ok,true);
assert.equal(R.choose('later').ok,true);
state.day=20;
assert.equal(R.startOnline().ok,true);
const inbox=(state.a5AdultDesk.records['p:a'].onlineInbox||[]).find(x=>x.status==='pending');
assert.ok(inbox);
assert.equal(R.choose('decline',{inviteId:inbox.id}).ok,true);
assert.equal(R.startOnline().ok,true);
assert.equal(R.choose('cancel').ok,true);

assert.equal(R.startMeet('private').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',category:'hand',peerIds:['t']}).ok,false);

const beforeMeet=JSON.stringify(state.a5AdultDesk);
failSave=true;
assert.equal(R.choose('cancel').ok,false);
assert.equal(JSON.stringify(state.a5AdultDesk),beforeMeet);
failSave=false;
assert.equal(R.choose('cancel').ok,true);

state.day=21;
assert.equal(R.start('gallery').ok,true);
assert.equal(R.choose('talk').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/只交谈/);
state.day=22;
assert.equal(R.start('market').ok,true);
assert.equal(R.choose('later').ok,true);

state.day=23;
assert.equal(R.startInteract('chat').ok,true);
assert.equal(R.choose('invite',{venue:'teahouse',peerId:'c'}).ok,true);
assert.equal(R.choose('stop').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途停下/);

state.day=24;
peer.n2TalkPreference=false;
assert.equal(R.startInteract('chat').ok,true);
assert.equal(R.choose('invite',{venue:'park',peerId:'c'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
peer.n2TalkPreference=undefined;

state.day=25;
assert.equal(R.startInteract('task').ok,true);
assert.equal(R.choose('invite',{venue:'market',peerId:'c'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/一起做事完成/);

state.day=26;
assert.equal(R.startInteract('alone').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',peerId:'c'}).ok,true);
assert.equal(R.choose('finish').ok,true);

state.day=27;
assert.equal(R.startInteract('publicWalk').ok,true);
assert.equal(R.choose('invite',{venue:'park',peerId:'e'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/公开同行/);

state.day=28;
peer.anonymousPreference=false;
assert.equal(R.startInteract('anonContact').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',peerId:'c'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
peer.anonymousPreference=undefined;
state.day=29;
assert.equal(R.startInteract('anonContact').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',peerId:'e'}).ok,true);
assert.equal(R.choose('finish').ok,true);

state.day=30;
assert.equal(R.startInteract('withPartnerWalk').ok,true);
assert.equal(R.choose('invite',{venue:'park'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/带伴侣同行完成/);

state.day=31;
assert.equal(R.startPact().ok,true);
assert.equal(R.choose('propose',{pact:'talk'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].pact.status,'active');
assert.equal(R.stopPact().ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].pact.status,'stopped');

state.day=32;
assert.equal(R.startInteract('pair').ok,true);
assert.equal(R.choose('invite',{venue:'teahouse',peerIds:['c']}).ok,true);
assert.equal(R.choose('stop').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/双方中途停下/);

state.day=33;
assert.equal(R.startInteract('multiParty').ok,true);
assert.equal(R.choose('invite',{venue:'park',peerIds:['c']}).ok,false);
extra.n2OutingPreference=false;
assert.equal(R.choose('invite',{venue:'park',peerIds:['c','e']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
extra.n2OutingPreference=undefined;
state.day=34;
assert.equal(R.startInteract('multiParty').ok,true);
assert.equal(R.choose('invite',{venue:'park',peerIds:['c','e']}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/多方完成/);

state.day=35;
partner.openRelationshipMode='no';
assert.equal(R.startInteract('swapParty').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',withPartner:true,peerIds:['e','f']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/不同意交换/);
partner.openRelationshipMode='yes';
state.day=36;
assert.equal(R.startInteract('swapParty').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',withPartner:true,peerIds:['e','f']}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/交换完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/带伴侣参加/);
assert.equal(state.a5AdultDesk.records['p:a'].relationNote.pending,true);

state.day=37;
assert.equal(R.startInteract('gather').ok,true);
extra.n2OutingPreference=false;
assert.equal(R.choose('invite',{venue:'park',visibility:'public',withPartner:false,peerIds:['c','e']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'open');
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.step,'ongoing');
assert.ok((state.a5AdultDesk.records['p:a'].rounds.current.refusedIds||[]).includes('e'));
assert.ok((state.a5AdultDesk.records['p:a'].rounds.current.peerIds||[]).includes('c'));
extra.n2OutingPreference=undefined;
assert.equal(R.choose('late').ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/聚会完成/);
assert.equal(state.a5AdultDesk.records['p:a'].gatherAftermath.pending,true);

state.day=38;
assert.equal(R.startInteract('gather').ok,true);
const gInvite=(state.a5AdultDesk.records['p:a'].gatherInbox||[]).find(x=>x.status==='pending');
assert.ok(gInvite);
assert.equal(R.choose('decline',{inviteId:gInvite.id}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/拒绝聚会/);

state.day=39;
assert.equal(R.startInteract('gather').ok,true);
assert.equal(R.choose('invite',{venue:'teahouse',visibility:'private',withPartner:true,peerIds:['c']}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途离开/);

state.day=40;
assert.equal(R.startInteract('gather').ok,true);
const gJoin=(state.a5AdultDesk.records['p:a'].gatherInbox||[]).find(x=>x.status==='pending');
assert.ok(gJoin);
assert.equal(R.choose('join',{inviteId:gJoin.id}).ok,true);
assert.equal(R.choose('finish').ok,true);

state.day=41;
assert.equal(R.startInteract('contest').ok,true);
assert.equal(R.choose('watch',{venue:'park',visibility:'private'}).ok,false);
assert.equal(R.choose('watch',{venue:'park',visibility:'public'}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/旁观/);

state.day=42;
assert.equal(R.startInteract('contest').ok,true);
extra.n2OutingPreference=false;
assert.equal(R.choose('register',{venue:'park',visibility:'public',peerIds:['c','e']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.step,'ongoing');
assert.ok((state.a5AdultDesk.records['p:a'].rounds.current.refusedIds||[]).includes('e'));
extra.n2OutingPreference=undefined;
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/比赛完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/本人第/);
assert.equal(state.a5AdultDesk.records['p:a'].contestAftermath.pending,true);

state.day=43;
assert.equal(R.startInteract('contest').ok,true);
assert.equal(R.choose('register',{venue:'hotel',visibility:'private',peerIds:['c']}).ok,true);
assert.equal(R.choose('forfeit').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/弃权/);

state.day=44;
assert.equal(R.startInteract('contest').ok,true);
assert.equal(R.choose('register',{venue:'gallery',visibility:'public',peerIds:['e']}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途退出/);

state.day=45;
assert.equal(R.startInteract('contest').ok,true);
const cInvite=(state.a5AdultDesk.records['p:a'].contestInbox||[]).find(x=>x.status==='pending');
assert.ok(cInvite);
assert.equal(R.choose('decline',{inviteId:cInvite.id}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/拒绝比赛/);

state.day=46;
assert.equal(R.startInteract('contest').ok,true);
const cJoin=(state.a5AdultDesk.records['p:a'].contestInbox||[]).find(x=>x.status==='pending');
assert.ok(cJoin);
assert.equal(R.choose('join',{inviteId:cJoin.id}).ok,true);
assert.equal(R.choose('finish').ok,true);

state.day=47;
assert.equal(R.startInteract('familyGather').ok,true);
assert.equal(R.choose('invite',{venue:'teahouse',peerIds:['d','c']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.adultMode,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/家庭聚会完成/);
assert.equal(state.a5AdultDesk.records['p:a'].familyAftermath.pending,true);

state.day=48;
assert.equal(R.startInteract('familyGather').ok,true);
assert.equal(R.choose('invite',{venue:'park',peerIds:['c','b']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.adultMode,false);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/普通家庭往来完成/);
assert.equal(state.a5AdultDesk.records['p:a'].familyOrdinary.kind,'done');
assert.notEqual(state.a5AdultDesk.records['p:a'].familyAftermath?.day,48);

state.day=49;
assert.equal(R.startInteract('familyGather').ok,true);
assert.equal(R.choose('invite',{venue:'shop',peerIds:['c','t']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.adultMode,false);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/普通家庭往来中途离开/);

state.day=50;
assert.equal(R.startInteract('familyGather').ok,true);
const fInvite=(state.a5AdultDesk.records['p:a'].familyInbox||[]).find(x=>x.status==='pending');
assert.ok(fInvite);
assert.equal(R.choose('decline',{inviteId:fInvite.id}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/拒绝家庭聚会/);

state.day=51;
assert.equal(R.startInteract('familyGather').ok,true);
const fJoin=(state.a5AdultDesk.records['p:a'].familyInbox||[]).find(x=>x.status==='pending');
assert.ok(fJoin);
assert.equal(R.choose('join',{inviteId:fJoin.id}).ok,true);
assert.equal(R.choose('finish').ok,true);

state.day=52;
partner.openRelationshipMode='no';
assert.equal(R.startInteract('shareThird').ok,true);
assert.equal(R.choose('invite',{venue:'teahouse',peerIds:['c']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/不同意参加交换/);
partner.openRelationshipMode='yes';

state.day=53;
assert.equal(R.startInteract('shareThird').ok,true);
assert.equal(R.choose('invite',{venue:'teahouse',peerIds:['c']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.step,'ongoing');
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/带伴侣参加交换/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/各方均已同意/);
assert.equal(state.a5AdultDesk.records['p:a'].shareAftermath.pending,true);

state.day=54;
extra.n2OutingPreference=false;
assert.equal(R.startInteract('shareThird').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',peerIds:['e']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/拒绝参加/);
extra.n2OutingPreference=undefined;

state.day=55;
assert.equal(R.startInteract('shareThird').ok,true);
assert.equal(R.choose('invite',{venue:'park',peerIds:['e']}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途停下/);

state.day=90;
assert.equal(R.startInteract('shareThird').ok,true);
assert.equal(R.choose('invite',{venue:'teahouse',peerIds:['t']}).ok,false);
assert.equal(R.choose('invite',{venue:'teahouse',peerIds:[]}).ok,false);
assert.equal(R.choose('cancel').ok,true);

state.day=56;
assert.equal(R.startInteract('carMeet').ok,true);
assert.equal(R.choose('invite',{venue:'park',withPartner:false,peerId:'c'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/车上完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/私约/);
assert.equal(state.a5AdultDesk.records['p:a'].carAftermath.pending,true);

state.day=57;
peer.n2OutingPreference=false;
assert.equal(R.startInteract('carMeet').ok,true);
assert.equal(R.choose('invite',{venue:'market',withPartner:false,peerId:'c'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/拒绝上车/);
peer.n2OutingPreference=undefined;

state.day=58;
assert.equal(R.startInteract('carMeet').ok,true);
assert.equal(R.choose('invite',{venue:'shop',withPartner:true}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途下车/);

state.day=59;
assert.equal(R.startInteract('carMeet').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',withPartner:true}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/带伴侣/);

state.day=60;
assert.equal(R.startInteract('carMeet').ok,true);
assert.equal(R.choose('invite',{venue:'park',withPartner:false,peerId:'t'}).ok,false);
assert.equal(R.choose('cancel').ok,true);

state.day=61;
assert.equal(R.start('station').ok,true);
assert.equal(R.choose('talk').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/车站停留/);

state.day=62;
assert.equal(R.startInteract('parkMeet').ok,true);
assert.equal(R.choose('invite',{meetStyle:'private',peerId:'c'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/公园完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/私约/);
assert.equal(state.a5AdultDesk.records['p:a'].placeAftermath.pending,true);

state.day=63;
peer.n2OutingPreference=false;
assert.equal(R.startInteract('parkMeet').ok,true);
assert.equal(R.choose('invite',{meetStyle:'public',peerId:'c'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
peer.n2OutingPreference=undefined;

state.day=64;
assert.equal(R.startInteract('parkMeet').ok,true);
assert.equal(R.choose('invite',{meetStyle:'partner'}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/公园中途离开/);

state.day=65;
assert.equal(R.startInteract('stationMeet').ok,true);
assert.equal(R.choose('invite',{meetStyle:'public',peerId:'e'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/车站完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/公开同行/);

state.day=66;
assert.equal(R.startInteract('stationMeet').ok,true);
assert.equal(R.choose('invite',{meetStyle:'partner'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/带伴侣/);

state.day=67;
assert.equal(R.startInteract('stationMeet').ok,true);
assert.equal(R.choose('invite',{meetStyle:'private',peerId:'t'}).ok,false);
assert.equal(R.choose('cancel').ok,true);

state.day=68;
assert.equal(R.startInteract('foreignMeet').ok,true);
assert.equal(R.choose('invite',{channel:'meet',meetStyle:'private',venue:'park',peerId:'c'}).ok,false);
assert.equal(R.choose('invite',{channel:'meet',meetStyle:'private',venue:'park',peerId:'w'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.languageGap,true);
assert.equal(R.choose('later').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/改日再约/);

state.day=69;
assert.equal(R.startInteract('foreignMeet').ok,true);
assert.equal(R.choose('invite',{channel:'online',meetStyle:'public',peerId:'w'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/与外国人完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/语言不通/);
assert.equal(state.a5AdultDesk.records['p:a'].foreignAftermath.pending,true);

state.day=70;
foreign.n2OutingPreference=false;
assert.equal(R.startInteract('foreignMeet').ok,true);
assert.equal(R.choose('invite',{channel:'walk',meetStyle:'private',venue:'station',peerId:'w'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
foreign.n2OutingPreference=undefined;

state.day=71;
assert.equal(R.startInteract('foreignMeet').ok,true);
assert.equal(R.choose('invite',{channel:'walk',meetStyle:'partner',venue:'park',peerId:'w'}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途离开/);

state.day=72;
assert.equal(R.startInteract('foreignMeet').ok,true);
assert.equal(R.choose('invite',{channel:'meet',meetStyle:'private',venue:'hotel',peerId:'t'}).ok,false);
assert.equal(R.choose('cancel').ok,true);

state.day=73;
assert.equal(R.startInteract('elderMeet').ok,true);
assert.equal(R.choose('invite',{channel:'meet',meetStyle:'private',venue:'park',peerId:'c'}).ok,false);
assert.equal(R.choose('invite',{channel:'talk',meetStyle:'private',venue:'teahouse',peerId:'s'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/与老年人完成/);
assert.equal(state.a5AdultDesk.records['p:a'].kinAftermath.pending,true);

state.day=74;
elder.n2OutingPreference=false;
assert.equal(R.startInteract('elderMeet').ok,true);
assert.equal(R.choose('invite',{channel:'walk',meetStyle:'public',venue:'park',peerId:'s'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
elder.n2OutingPreference=undefined;

state.day=75;
assert.equal(R.startInteract('elderMeet').ok,true);
assert.equal(R.choose('invite',{channel:'walk',meetStyle:'partner',venue:'park',peerId:'s'}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途离开/);

state.day=76;
assert.equal(R.startInteract('sameMeet').ok,true);
assert.equal(R.choose('invite',{channel:'meet',meetStyle:'private',venue:'park',peerId:'e'}).ok,false);
assert.equal(R.choose('invite',{channel:'talk',meetStyle:'public',venue:'gallery',peerId:'c'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/与同性完成/);

state.day=77;
peer.n2TalkPreference=false;
assert.equal(R.startInteract('sameMeet').ok,true);
assert.equal(R.choose('invite',{channel:'talk',meetStyle:'private',venue:'teahouse',peerId:'c'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
peer.n2TalkPreference=undefined;

state.day=78;
assert.equal(R.startInteract('sameMeet').ok,true);
assert.equal(R.choose('invite',{channel:'walk',meetStyle:'partner',venue:'station',peerId:'c'}).ok,true);
assert.equal(R.choose('leave').ok,true);

state.day=79;
assert.equal(R.startInteract('elderMeet').ok,true);
assert.equal(R.choose('invite',{channel:'meet',meetStyle:'private',venue:'park',peerId:'t'}).ok,false);
assert.equal(R.choose('cancel').ok,true);

state.day=80;
assert.equal(R.startInteract('jobMeet').ok,true);
assert.equal(R.choose('invite',{channel:'meet',meetStyle:'private',venue:'park',peerId:'c'}).ok,false);
assert.equal(R.choose('invite',{channel:'talk',meetStyle:'private',venue:'teahouse',peerId:'j'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/与不体面工作的人完成/);
assert.equal(state.a5AdultDesk.records['p:a'].jobAftermath.pending,true);

state.day=81;
assert.equal(R.startInteract('jobMeet').ok,true);
assert.equal(R.choose('invite',{channel:'walk',meetStyle:'public',venue:'park',peerId:'j'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/闲话/);
assert.equal(state.a5AdultDesk.records['p:a'].jobAftermath.gossip,true);

state.day=82;
rough.n2OutingPreference=false;
assert.equal(R.startInteract('jobMeet').ok,true);
assert.equal(R.choose('invite',{channel:'walk',meetStyle:'private',venue:'station',peerId:'j'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
rough.n2OutingPreference=undefined;

state.day=83;
assert.equal(R.startInteract('jobMeet').ok,true);
assert.equal(R.choose('invite',{channel:'walk',meetStyle:'partner',venue:'park',peerId:'j'}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途离开/);

state.day=84;
assert.equal(R.startInteract('jobMeet').ok,true);
assert.equal(R.choose('invite',{channel:'meet',meetStyle:'private',venue:'park',peerId:'t'}).ok,false);
assert.equal(R.choose('cancel').ok,true);

state.day=85;
assert.equal(R.start('milktea').ok,true);
assert.equal(R.choose('talk').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/奶茶店停留/);
state.day=86;
assert.equal(R.start('mahjong').ok,true);
assert.equal(R.choose('later').ok,true);
state.day=87;
assert.equal(R.startInteract('milkteaMeet').ok,true);
assert.equal(R.choose('invite',{meetStyle:'public',peerId:'e'}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/奶茶店完成/);
state.day=88;
assert.equal(R.startInteract('dockMeet').ok,true);
assert.equal(R.choose('invite',{meetStyle:'private',peerId:'c'}).ok,true);
assert.equal(R.choose('leave').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/码头中途离开/);

state.day=91;
assert.equal(R.startInteract('swapParty').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',withPartner:false,peerIds:['e','f']}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/交换完成/);
assert.doesNotMatch(state.a5AdultDesk.records['p:a'].rounds.current.result,/带伴侣参加/);

state.day=92;
partner.openRelationshipMode='no';
assert.equal(R.startInteract('swapParty').ok,true);
assert.equal(R.choose('invite',{venue:'club',withPartner:true,peerIds:['e','f']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/不同意交换/);
partner.openRelationshipMode='yes';

state.day=93;
assert.equal(R.startInteract('swapParty').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',withPartner:true,peerIds:['e','f']}).ok,true);
assert.equal(R.choose('stop').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途停下/);

state.day=103;
partner.age=17;
assert.equal(R.startInteract('swapParty').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',withPartner:true,peerIds:['e','f']}).ok,false);
assert.equal(R.choose('invite',{venue:'hotel',withPartner:false,peerIds:['e','f']}).ok,true);
assert.equal(R.choose('cancel').ok,true);
partner.age=27;

state.day=94;
assert.equal(R.startInteract('manyToOne').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',targetId:'c',peerIds:[]}).ok,false);
assert.equal(R.choose('invite',{venue:'hotel',targetId:'t',peerIds:['e']}).ok,false);
assert.equal(R.choose('invite',{venue:'hotel',targetId:'c',peerIds:['e']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.step,'ongoing');
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/多对一完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/各方均已确认/);

state.day=95;
extra.n2OutingPreference=false;
assert.equal(R.startInteract('manyToOne').ok,true);
assert.equal(R.choose('invite',{venue:'park',targetId:'c',peerIds:['e']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/暂不出行/);
extra.n2OutingPreference=undefined;

state.day=96;
partner.openRelationshipMode='no';
assert.equal(R.startInteract('manyToOne').ok,true);
assert.equal(R.choose('invite',{venue:'teahouse',withPartner:true,targetId:'c',peerIds:[]}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/不同意参加/);
partner.openRelationshipMode='yes';

state.day=97;
assert.equal(R.startInteract('manyToOne').ok,true);
assert.equal(R.choose('invite',{venue:'club',withPartner:true,targetId:'c',peerIds:[]}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.withPartner,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/带伴侣参加/);

state.day=98;
assert.equal(R.startInteract('manyToOne').ok,true);
assert.equal(R.choose('invite',{venue:'park',targetId:'c',peerIds:['e']}).ok,true);
assert.equal(R.choose('stop').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途停下/);

state.day=99;
assert.equal(R.startInteract('manyToMany').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',peerIds:['e'],otherIds:['c']}).ok,false);
assert.equal(R.choose('invite',{venue:'hotel',peerIds:[],otherIds:['c','f']}).ok,false);
assert.equal(R.choose('invite',{venue:'hotel',peerIds:['e'],otherIds:['c','t']}).ok,false);
assert.equal(R.choose('invite',{venue:'hotel',peerIds:['e'],otherIds:['c','f']}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/多对多完成/);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/各方均已确认/);

state.day=100;
extra2.n2OutingPreference=false;
assert.equal(R.startInteract('manyToMany').ok,true);
assert.equal(R.choose('invite',{venue:'park',peerIds:['e'],otherIds:['c','f']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/暂不出行/);
extra2.n2OutingPreference=undefined;

state.day=101;
assert.equal(R.startInteract('manyToMany').ok,true);
assert.equal(R.choose('invite',{venue:'gallery',peerIds:['e'],otherIds:['c','f']}).ok,true);
assert.equal(R.choose('stop').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/中途停下/);

state.day=102;
assert.equal(R.startInteract('manyToMany').ok,true);
assert.equal(R.choose('invite',{venue:'club',withPartner:true,peerIds:[],otherIds:['c','f']}).ok,true);
assert.equal(R.choose('finish').ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/带伴侣参加/);

state.n2.actorId='b';
assert.equal(R.startInteract('chat').ok,false);
assert.equal(R.startInteract('pair').ok,false);
assert.equal(R.startInteract('gather').ok,false);
assert.equal(R.startInteract('contest').ok,false);
assert.equal(R.startInteract('familyGather').ok,false);
assert.equal(R.startInteract('shareThird').ok,false);
assert.equal(R.startInteract('manyToOne').ok,false);
assert.equal(R.startInteract('manyToMany').ok,false);
assert.equal(R.startInteract('swapParty').ok,false);
assert.equal(R.startInteract('carMeet').ok,false);
assert.equal(R.startInteract('parkMeet').ok,false);
assert.equal(R.startInteract('stationMeet').ok,false);
assert.equal(R.startInteract('foreignMeet').ok,false);
assert.equal(R.startInteract('elderMeet').ok,false);
assert.equal(R.startInteract('sameMeet').ok,false);
assert.equal(R.startInteract('jobMeet').ok,false);
assert.equal(R.startInteract('milkteaMeet').ok,false);
assert.equal(R.startPact().ok,false);
state.n2.actorId='a';

const src=require('node:fs').readFileSync('js/a5PlayRounds.js','utf8');
assert.doesNotMatch(src,/性奴/);
assert.doesNotMatch(src,/野外露出|打桩机/);
assert.equal(R.choose('category',{category:'exposure'}).ok,false);
state.day=9;
state.m36Experience['p:a'].accepted386=['hand','oral','chest','foot'];
state.m36Experience['p:c'].accepted386=['hand','oral'];
assert.equal(R.startMeet('private').ok,true);
assert.match(R.markup(),/选场所/);
assert.match(R.markup(),/data-a5-meet-venue/);
assert.doesNotMatch(R.markup(),/data-a5-meet-cat/);
assert.doesNotMatch(R.markup(),/确认并结算/);
assert.equal(R.categoryCountRange(['hand'],2).min,1);
assert.equal(R.categoryCountRange(['hand'],2).max,1);
assert.match(R.categoryCountRange(['hand'],2).text,/共 1 次/);
assert.match(R.categoryCountRange(['hand'],2).text,/每类 \+1/);
assert.equal(R.categoryCountRange(['hand','oral'],3).min,4);
assert.equal(R.categoryCountRange(['hand','oral'],3).max,4);
assert.equal(R.choose('cancel').ok,true);
state.n2.profiles['p:a']=state.n2.profiles['p:a']||{};
window.N2.getEnergy=()=>0;
assert.match(R.startMeet('duo').msg,/精力不足/);
window.N2.getEnergy=()=>-1;
window.N2.isNearDeath=()=>true;
assert.match(R.startMeet('duo').msg,/精力已濒死/);
window.N2.getEnergy=()=>20;
window.N2.isNearDeath=()=>false;
R.setRoundGroup('people');
assert.match(R.markup(),/先点选一位对象/);
R.setRoundGroup('interact');
assert.match(R.markup(),/data-a5-interact-section="talk"/);
assert.doesNotMatch(R.markup(),/data-a5-interact="manyToOne"/);
R.setInteractSection('group');
assert.match(R.markup(),/data-a5-interact="manyToOne"/);
assert.equal(R.startMeet('private').ok,true);
assert.equal(R.choose('invite',{venue:'hotel',categories:['hand','oral'],peerIds:['c']}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].stats.categoryCounts.hand>=1,true);
assert.ok(state.a5AdultDesk.records['p:a'].stats.categoryCounts.oral>=1);
assert.ok(state.a5AdultDesk.records['p:a'].lastSettle.receipt.gain.some(row=>/\+\d+ 次/.test(row[1])));
assert.ok(state.a5AdultDesk.records['p:a'].lastSettle.receipt.gain.length);
assert.ok(state.a5AdultDesk.records['p:a'].lastSettle.receipt.spent.length);
assert.ok(state.a5AdultDesk.records['p:a'].lastSettle.expected.length);
assert.equal(R.startReview().ok,true);
assert.equal(R.choose('stop').ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].lastSettle.reviewPending,false);
console.log('PASS a5 play rounds gates, meets, interacts, urge, cosplay, online and rollback');
