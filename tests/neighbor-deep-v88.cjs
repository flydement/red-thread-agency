'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const window = {};
const loaded=vm.createContext({window});
for(const file of ['privateHistory.js','secretFamily.js','neighborAffairs.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file),'utf8'),loaded);
const {NeighborAffairs:n,SecretFamily:s}=window;
let adultMode=true,related=false,saves=0,divorces=0,saved;
const age=(p,g,m)=>p?.gender===g&&p.age>=18&&p.age<=m;
window.CountyChronicle={data:()=>({adults:adultMode})};
window.HouseholdRelations={adults:()=>adultMode};
window.FamilyLife={
  related:()=>related,
  canStartPregnancy:p=>age(p,'F',48),canFatherBirth:p=>age(p,'M',70),birthAgeLabel:'女方 18–48 岁、男方 18–70 岁',
  pregnancyOccupied:(e,id,p)=>Boolean(p.isUnmarriedPregnant)||e.state.secretFamilyRecords?.some(r=>r.status==='pending'&&r.parentIds[0]===id),
  reservedChildren:(e,m)=>m.children?.length||0,
  calendarAt:(e,d)=>({year:1,month:Math.ceil(d/30),day:d%30||30})
};
const person=(id,gender,age=30)=>({id,name:id,gender,age,intimacyStatus:'none'});
const mat=person('M','F'),pat=person('P','M'),partner1=person('sp1','M'),partner2=person('sp2','F');
const side=person('side','M'),side2=person('side2','F');
const mb={id:'home1',male:partner1,female:mat,children:[]},pb={id:'home2',male:pat,female:partner2,children:[]};
const third={id:'home3',male:side,female:side2,children:[]};
const entry={id:'neighbor_deep',participantIds:['M','P'],originals:[{id:'M',marriageId:mb.id,spouseId:'sp1'},{id:'P',marriageId:pb.id,spouseId:'sp2'}],
  affection:80,status:'secret',note:'旧剧情',nextReviewDay:20,history:[{text:'既有记录'}]};
const paidEntry={id:'neighbor_paid',participantIds:['P','side2'],status:'secret'};
const e={uid:100,state:{day:10,year:1,money:600,stats:{totalExpense:7},marriages:[mb,pb,third],neighborAffairs:[entry,paidEntry]},
  saveGame(){saves++;saved=structuredClone(this.state);},
  isMarriageArchived:m=>m?.ended,
  findCharacterTarget:id=>{const p=[mat,pat,partner1,partner2,side,side2].find(x=>x.id===id);return p?{char:p}:null;},
  adviseDivorce(){divorces++;throw Error('Must never automatically divorce in this feature');}
};
const options=n.deepOptions(e,entry.id);
assert.equal(options.reason,'');
assert.equal(options.pregnancyReason,'');
assert.equal(options.pregnancyChance,.35);
const attempt=opts=>n.deepInteract(e,entry.id,opts);
const yes={consentIds:['M','P']}, both={...yes,pregnancyConsentIds:['P','M']};
assert.equal(attempt({}).ok,false);
assert.equal(attempt({consentIds:['M','M']}).ok,false);
assert.equal(attempt({consentIds:['M','sp1']}).ok,false);
assert.equal(attempt({...yes,pregnancyConsentIds:['M']}).ok,false);
mat.neighborDeepPreference=false;
assert.equal(attempt(yes).ok,false);
delete mat.neighborDeepPreference;
related=true;assert.equal(attempt(yes).ok,false);related=false;
adultMode=false;assert.equal(attempt(yes).ok,false);adultMode=true;
mat.age=17;assert.equal(attempt(yes).ok,false);mat.age=30;
mat.age=49;assert.equal(attempt(both).ok,false);mat.age=30;
mat.status='ordained';assert.equal(attempt(yes).ok,false);delete mat.status;
mat.isUnmarriedPregnant=true;assert.equal(attempt(both).ok,false);mat.isUnmarriedPregnant=false;
mat.childPlanPreference=false;assert.equal(attempt(both).ok,false);delete mat.childPlanPreference;
mb.children=[{},{},{},{}];assert.equal(attempt(both).ok,false);mb.children=[];
assert.equal(mat.intimacyStatus,'none');
assert.equal(e.state.money,600);
assert.equal(saves,0);
entry.status='neighbor';entry.affection=69;
assert.match(n.safeOptions(e,entry.id).reason,/70/);
assert.equal(n.safeInteract(e,entry.id).ok,false);
assert.equal(saves,0);
entry.affection=70;
mat.childPlanPreference=false;
const beforeSafe=structuredClone(e.state);
assert.equal(n.safeInteract(e,entry.id).safeCount,1);
assert.equal(n.safeInteract(e,entry.id).safeCount,2);
assert.equal(saves,2);
beforeSafe.neighborAffairs[0].safeCount=2;
assert.deepEqual(structuredClone(e.state),beforeSafe,'safe mode only changes the separate counter');
assert.deepEqual(saved,beforeSafe);
assert.equal(n.snapshot(e).threads[0].safeCount,2);
delete mat.childPlanPreference;
entry.status='secret';entry.affection=80;
saves=0;
let rollCount=0;
assert.equal(attempt({...yes,rng:()=>{rollCount++;return 0;}}).pregnancyPlanned,false);
assert.equal(rollCount,0,'no pregnancy roll without separate consent');
assert.equal(attempt({consentIds:['M']}).ok,false,'previous confirmations must not be reused');
assert.equal(attempt({...both,rng:()=>.35}).pregnancyPlanned,false);
const success=attempt({...both,rng:()=>0});
assert.equal(success.pregnancyPlanned,true);
assert.equal(success.dueDay,280);
assert.equal(saves,3,'scene and conception save together, once');
assert.equal(entry.deepCount,3);
assert.equal(mat.intimacyStatus,'experienced');
assert.equal(pat.intimacyStatus,'experienced');
assert.equal(partner1.intimacyStatus,'none');
assert.equal(partner2.intimacyStatus,'none');
assert.equal(entry.status,'secret');
assert.equal(divorces,0);
assert.equal(mat.relationshipHistory,undefined,'no false public flags');
const plan=e.state.secretFamilyRecords[0];
assert.deepEqual(structuredClone(plan.parentIds),['M','P']);
assert.equal(plan.exposed,false);
assert.equal(plan.mode,'voluntary');
assert.equal(plan.support,0);
assert.equal(attempt(both).ok,false,'cannot overlap a pregnancy');
assert.equal(n.end(e,entry.id,'sp1').ok,false);
assert.equal(n.end(e,entry.id,'P').ok,true);
assert.equal(e.state.money,600);
assert.equal(entry.status,'ended');
assert.equal(entry.endedBy,'P');
assert.equal(n.deepOptions(e,entry.id),null);
assert.equal(n.safeInteract(e,entry.id,yes).ok,false);
assert.equal(n.birthOptions(e,entry.id).active.dueDay,280,'existing pregnancy remains readable after ending');
assert.equal(n.planBirth(e,entry.id,'M').ok,false);
assert.ok(entry.history.some(row=>row.text==='既有记录'));
assert.equal(saved.neighborAffairs[0].status,'ended');
assert.equal(saved.secretFamilyRecords[0].dueDay,280);
e.state.day=280;
assert.equal(n.weekly(e,()=>0),0);
assert.equal(s.settleNeighbors(e),1);
assert.equal(s.settleNeighbors(e),0);
assert.equal(plan.status,'born');
assert.equal(plan.exposed,false);
assert.deepEqual(structuredClone(plan.parentIds),['M','P']);
assert.equal(n.end(e,paidEntry.id,'P',{paid:true}).cost,500);
assert.equal(e.state.money,100);
assert.equal(e.state.stats.totalExpense,507);
assert.equal(n.end(e,paidEntry.id,'P',{paid:true}).ok,false);
assert.equal(e.state.money,100);
const noCash={...paidEntry,id:'no_cash',status:'exposed'};
e.state.neighborAffairs.push(noCash);
assert.equal(n.end(e,noCash.id,'side2',{paid:true}).ok,false);
assert.equal(noCash.status,'exposed');
assert.equal(n.end(e,noCash.id,'side2').ok,true);
assert.equal(noCash.wasExposed,true);
assert.equal(e.state.money,100);
assert.equal(divorces,0);
assert.equal(e.state.marriages.length,3);
console.log('Neighbor deep: fresh consent, distinct pregnancy consent and chance, all guards, real birth pipeline/parentage, archive/support, free exit and paid mediation PASS');
