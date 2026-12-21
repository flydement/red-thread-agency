'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8');
const person=(id,gender)=>({id,name:id,gender,age:28,status:'single'});
const lead=person('lead','M'),spouse=person('spouse','F'),third=person('third','F'),peer=person('peer','M');
const outside={id:'outside',lead:'male',person:third,state:'hidden',interactionCount:12,consent:{lead:true,third:true},
  desk:{notes:[{text:'历史备注'}]}};
const spouseOwn={id:'spouse-private',lead:'female',person:peer,state:'hidden',interactionCount:3,consent:{lead:true,third:true}};
const m={id:'marriage',male:lead,female:spouse,outsideRelations:[outside,spouseOwn],children:[],satisfaction:78};
const companion={id:'thread',participantIds:[third.id,peer.id],originalPeople:[third,peer],
  count:4,chatCount:2,giftCount:2,intimateCount:6,nextCheckDay:9,originalLinks:[{kind:'marriages',id:'original',who:'peer',partner:'former'}]};
const secret={id:'plan',rowId:outside.id,parentIds:[lead.id,third.id],due:13,status:'pending',mode:'voluntary',exposed:false};
const scheduled={id:'pc-birth',kind:'private_companion_birth',companionId:'thread',status:'pending',dueDay:21,parentIds:[third.id,peer.id]};
const unrelated={id:'hidden',kind:'private',actorId:peer.id,partnerId:third.id,status:'accepted'};
let actor=spouse,saved=0,failSave=false;
const state={members:[peer],marriages:[m],day:7,year:1,month:1,money:990,countyV28:{adults:true},
  privateCompanionThreads:[companion],secretFamilyRecords:[secret,scheduled],relationshipDisclosures:[unrelated]};
const e={state,uid:5,isMarriageArchived:()=>false,getDateString:()=>'第 7 天',saveGame:()=>{saved++;return !failSave;},
  findCharacterTarget:id=>({char:[lead,spouse,third,peer].find(p=>p.id===id)})};
const w={GameEngine:e,N2:{actor:()=>actor,lookup:id=>e.findCharacterTarget(id).char},CountyChronicle:{data:s=>s.countyV28},
  FamilyLife:{related:()=>false,roster:()=>new Map([...state.members,lead,spouse,...m.outsideRelations.map(x=>x.person)].map(x=>[x.id,[x]]))},
  FamilyGrowth:{syncHousehold(){}}};
const cx=vm.createContext({window:w});
for(const f of ['household','secretFamily','privateCompanion','n2Relations'])vm.runInContext(read(f),cx,{filename:f+'.js'});
const H=w.HouseholdRelations,P=w.PrivateCompanion,S=w.SecretFamily;
assert.equal(H.endByParticipant(e,'outside','spouse',{confirmed:true}).ok,false);
assert.equal(H.endByParticipant(e,'outside','third',{confirmed:true}).ok,false);
assert.equal(H.profileOutsideCases(e,'spouse')[0].id,'spouse-private');
actor=third;
assert.equal(H.endByParticipant(e,'outside','third').ok,false);
assert.equal(H.endByParticipant(e,'outside','third',{confirmed:true}).ok,true);
assert.deepEqual(Array.from(m.outsideRelations,r=>r.id),['spouse-private']);
assert.equal(H.deskArchive(e,'third')[0].notes[0].text,'历史备注');
assert.equal(H.deskArchive(e,'spouse').length,0);
assert.equal(w.N2Relations.thirdPartyInteractionCountFor(e,'third','lead'),12);
assert.equal(w.N2Relations.thirdPartyInteractionCountFor(e,'lead'),12);
assert.equal(m.satisfaction,78);assert.equal(state.money,990);
assert.equal(secret.status,'pending');assert.equal(secret.detachedByPersonalExit,true);
S.settle(e);assert.equal(secret.status,'born');
actor=spouse;assert.equal(P.end(e,'thread','spouse',{confirmed:true}).ok,false);
actor=third;assert.equal(P.end(e,'thread','third',{}).ok,false);
failSave=true;assert.equal(P.end(e,'thread','third',{confirmed:true}).ok,false);assert.equal(companion.endedDay,undefined);
failSave=false;assert.equal(P.end(e,'thread','third',{confirmed:true}).ok,true);assert.equal(companion.endedDay,7);
assert.equal(companion.intimateCount,6);assert.equal(companion.nextCheckDay,9);
assert.equal(scheduled.status,'pending');assert.equal(state.relationshipDisclosures[0],unrelated);
assert.equal(state.money,990);
assert.equal(P.act(e,'thread','third','topic','listen').ok,false);
assert.equal(P.intimate(e,'thread','third','confirm').ok,false);
const view=P.snapshot(e,'third');assert.equal(view.threads[0].status,'ended');assert.equal(view.threads[0].intimateCount,6);
assert.equal(P.snapshot(e,'spouse').threads.length,0);
assert.match(S.companionBirthOptions(e,'thread',[third,peer]).reason,/有效/);
assert.equal(P.end(e,'thread','third',{confirmed:true}).ok,false);
assert(saved>=3);
console.log('PASS actor-only exit, histories, third-party archive, lifetime counts, child plan, and post-exit action blocks');
