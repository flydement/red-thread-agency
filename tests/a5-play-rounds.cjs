'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const adult={id:'a',name:'甲',age:24,status:'single'};
const peer={id:'c',name:'丙',age:26,status:'single'};
const young={id:'b',name:'乙',age:19,status:'single'};
const state={day:4,period:2,adults:true,n2:{actorId:'a',profiles:{'p:a':{}}},
  m36Experience:{'p:a':{accepted386:['hand','exposure']},'p:c':{accepted386:['hand']}}};
let failSave=false;
const window={
  GameEngine:{state},
  HouseholdRelations:{adults:()=>state.adults===true},
  CountyChronicle:{data:()=>({adults:state.adults===true}),readInbox:()=>[{id:'L1',status:'open'}]},
  N2:{
    actor:()=>state.n2.actorId==='a'?adult:state.n2.actorId==='b'?young:null,
    selectedId:()=>state.n2.actorId||'',
    playable:p=>p&&p.age>=18,
    lookup:id=>id==='a'?adult:id==='c'?peer:id==='b'?young:null,
    people:()=>[adult,peer,young],
    known:()=>true,
    profile:id=>state.n2.profiles['p:'+id]||{},
    isNearDeath:()=>false,
    getEnergy:()=>20,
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
assert.equal(R.MIN_AGE,21);
assert.equal(R.visible(adult),true);
state.n2.actorId='b';
assert.equal(R.visible(),false);
assert.match(R.start('park').msg,/满 21 岁/);
state.n2.actorId='a';
assert.equal(R.start('practice',{category:'oral'}).ok,false);
assert.equal(R.start('practice',{category:'hand'}).ok,true);
assert.equal(R.choose('solo').ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].practice.hand,4);
assert.equal(R.start('practice',{category:'hand'}).ok,false);
state.day=5;
assert.equal(R.startFollow().ok,true);
assert.equal(R.choose('visit').ok,true);
assert.equal(R.pendingFollow().length,0);
state.period=1;
assert.match(R.start('teahouse').msg,/晚上/);
state.period=2;
assert.equal(R.start('teahouse').ok,true);
assert.equal(R.choose('category',{category:'hand',peerId:'c'}).ok,true);
assert.match(state.a5AdultDesk.records['p:a'].rounds.current.result,/双方确认|茶馆/);
assert.equal(R.start('nightmarket').ok,true);
assert.equal(R.choose('category',{category:'exposure',peerId:'c'}).ok,true);
assert.equal(state.a5AdultDesk.records['p:a'].rounds.current.status,'refused');
assert.equal(R.setPlan('park').ok,true);
assert.equal(R.startLetter().ok,true);
assert.equal(R.choose('later').ok,true);
const before=JSON.stringify(state.a5AdultDesk);
failSave=true;
assert.equal(R.start('park').ok,false);
assert.equal(JSON.stringify(state.a5AdultDesk),before);
console.log('PASS a5 play rounds gates, practice, refusal, follow-up and rollback');
