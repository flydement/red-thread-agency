'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const adult={id:'a',name:'甲',age:24,status:'single'};
const young={id:'b',name:'乙',age:19,status:'single'};
const state={day:3,period:2,n2:{actorId:'a',profiles:{'p:a':{balance:200,streetPlay348:{counts:{park:{social:1,duo:0,group:0}}}}}},
  marriages:[],dating:[],m354VenueInvites:[]};
let saved=0,failSave=false,balance=200;
const window={
  GameEngine:{state,isMarriageArchived:()=>false},
  GAME_CONFIG:{SCENES:{park:{shortName:'公园'},nightclub:{shortName:'夜店',adultOnly:true},shop:{shortName:'事务所'}}},
  HouseholdRelations:{adults:()=>state.adults===true,getVisible:()=>[],openMode:()=>'auto'},
  CountyChronicle:{data:()=>({adults:state.adults===true}),readInbox:()=>[]},
  N2:{
    actor:()=>state.n2.actorId==='a'?adult:state.n2.actorId==='b'?young:null,
    selectedId:()=>state.n2.actorId||'',
    playable:p=>p&&p.age>=18,
    lookup:id=>id==='a'?adult:id==='b'?young:null,
    profile:id=>state.n2.profiles['p:'+id]||{},
    isNearDeath:()=>false,
    getEnergy:()=>20,
    save:()=>{saved++;return !failSave;},
    credit:(n,id)=>{balance+=n;state.n2.profiles['p:'+id].balance=balance;return true;}
  },
  N2Town:{travel:id=>{state.currentScene=id;return {ok:true};}},
  GameUI:{escapeAttr:s=>String(s),closeModal(){},switchWorldView(){},renderAll(){},toast(){},setTab(){}},
  M386ExperienceDetails:{
    preferenceLabels:{hand:'手',oral:'口',chest:'胸',foot:'足',vaginal:'阴',fist:'特殊'},
    preference:()=>['hand'],
    setRange:(id,values)=>{state.m36Experience={['p:'+id]:{accepted386:values}};return {ok:true,msg:'已保存'};},
    savePreference:()=>({ok:true,msg:'偏好已保存'})
  },
  M3125CategorySchool:{courses:()=>[],learned:()=>0},
  M3115IntimacyQuality:{level:()=>3},
  M3VenueInvites:{saveAction:(e,fn)=>{
    const before=JSON.stringify(state);
    const out=fn();
    if(out?.ok&&window.N2.save()!==false)return out;
    const restored=JSON.parse(before);
    for(const k of Object.keys(state))delete state[k];
    Object.assign(state,restored);
    return out?.ok?{ok:false,msg:'存档未写入'}:out;
  }}
};
const ctx=vm.createContext({window,structuredClone});
vm.runInContext(fs.readFileSync('js/a5AdultDesk.js','utf8'),ctx,{filename:'js/a5AdultDesk.js'});
const A=window.A5AdultDesk;
assert.equal(A.MIN_AGE,21);
state.adults=true;
assert.equal(A.visible(adult),true);
assert.equal(A.visible(young),false);
state.n2.actorId='b';
assert.equal(A.visible(),false);
state.n2.actorId='a';
state.adults=false;
assert.equal(A.visible(),false);
state.adults=true;
assert.equal(A.guardMain(young,'street'),'');
assert.equal(A.guardMain(adult,'street'),'');
A.noteMain(adult,'street');
assert.equal(A.mainToday('a').kind,'street');
assert.match(A.guardMain(adult,'hotel'),/今日主事件已用/);
assert.equal(A.guardMain(adult,'street'),'');
A.noteRefusal(adult,'park','c','duo');
assert.equal(A.refusedToday(adult,'park','c','duo'),true);
assert.equal(A.refusedToday(young,'park','c','duo'),false);
const root={innerHTML:''};
A.render(root);
assert.match(root.innerHTML,/安排台 · 满 21 岁/);
assert.match(root.innerHTML,/约法/);
assert.match(root.innerHTML,/互动/);
assert.match(root.innerHTML,/场所/);
assert.match(root.innerHTML,/对象/);
assert.match(root.innerHTML,/事后/);
assert.match(root.innerHTML,/data-a5-enter="private"/);
assert.match(root.innerHTML,/今天能玩什么/);
assert.match(root.innerHTML,/data-a5-tab="will"/);
assert.match(root.innerHTML,/data-a5-tab="schedule"/);
assert.doesNotMatch(root.innerHTML,/data-a5-tab="week"/);
A.setGroup('people');
A.render(root);
assert.match(root.innerHTML,/data-a5-tab="round"/);
assert.match(root.innerHTML,/>对象</);
assert.match(root.innerHTML,/a5-tabs-4/);
A.setTab('collect');
A.render(root);
assert.match(root.innerHTML,/未达成/);
assert.doesNotMatch(root.innerHTML,/当前没有可领取的收集/);
A.setTab('play');
A.render(root);
assert.match(root.innerHTML,/data-a5-tab="tonight"/);
assert.match(root.innerHTML,/data-a5-tab="shops"/);
assert.doesNotMatch(root.innerHTML,/data-a5-tab="places"/);
assert.doesNotMatch(root.innerHTML,/data-a5-tab="play"/);
assert.match(root.innerHTML,/玩法状态/);
assert.match(root.innerHTML,/夜店/);
assert.match(root.innerHTML,/公园/);
A.setTab('shops');
A.render(root);
assert.match(root.innerHTML,/宜家酒店/);
assert.match(root.innerHTML,/打开商业街总览/);
A.setTab('round');
A.render(root);
assert.match(root.innerHTML,/玩法回合只对满 21 岁|九种约法|回合模块未加载|分类练习/);
state.n2.actorId='b';
A.render(root);
assert.match(root.innerHTML,/只对满 21 岁/);
state.n2.actorId='';
assert.equal(A.officeVisible(),true);
A.renderOffice(root);
assert.match(root.innerHTML,/家庭协商台/);
state.n2.actorId='a';
assert.equal(A.chooseAftermath('stop').ok,true);
assert.equal(A.read('a').aftermath.pending,false);
assert.equal(A.startPause().ok,true);
assert.match(A.guardMain(adult,'bath'),/暂停期/);
const before=JSON.stringify(state.a5AdultDesk);
failSave=true;
assert.equal(A.claimStamp('ordinary-six').ok,false);
assert.equal(JSON.stringify(state.a5AdultDesk),before);
failSave=false;
console.log('PASS a5 adult desk gates, pacing and office visibility');
