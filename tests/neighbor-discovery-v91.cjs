'use strict';
const assert=require('node:assert/strict');
global.window={
  HouseholdRelations:{adults:()=>true},
  FamilyLife:{related:()=>false},
  SecretFamily:{neighborBirthOptions:()=>({voluntaryReason:''})}
};
require('../js/neighborAffairs.js');
const n=window.NeighborAffairs;
const fixture=()=>{
  const p=(id,gender)=>({id,name:id,gender,age:31,trust:70});
  const a=p('a','F'), b=p('b','M'), x=p('x','M'), y=p('y','F'), z=p('z','F'), w=p('w','M');
  const m=(id,male,female)=>({id,male,female,satisfaction:65,compatibility:68});
  const one=m('home1',x,a), two=m('home2',b,y), unrelated=m('home3',w,z);
  const entry={id:'neighbor',status:'secret',participantIds:['a','b'],affection:82,nextReviewDay:2,
    originals:[{id:'a',marriageId:one.id,spouseId:x.id},{id:'b',marriageId:two.id,spouseId:y.id}]};
  const eng={state:{day:1,marriages:[one,two,unrelated],neighborAffairs:[entry]},logs:[],divorces:[],
    isMarriageArchived:m=>m.archived,findCharacterTarget:id=>({char:[a,b,x,y,z,w].find(q=>q.id===id)}),
    adviseDivorce(id){const i=this.state.marriages.findIndex(m=>m.id===id);assert.notEqual(i,-1);this.state.marriages.splice(i,1);this.divorces.push(id);return {ok:true};},
    getDateString:()=>'',addEventLog(...log){this.logs.push(log);},saveGame(){this.saved=JSON.parse(JSON.stringify(this.state));}};
  return {eng,entry,one,two,unrelated,a,b,w};
};
const perform=(eng,times)=>{for(let i=0;i<times;i++)assert.equal(n.deepInteract(eng,'neighbor',{consentIds:['a','b']}).ok,true);};
const review=(eng,roll)=>{eng.state.day=eng.state.neighborAffairs[0].nextReviewDay;return n.weekly(eng,()=>roll);};
{
  const {eng,entry}=fixture();
  entry.deepCount=10000; // Old counters have no dated partner evidence.
  for(let i=0;i<100;i++)assert.equal(n.safeInteract(eng,entry.id).ok,true);
  for(let i=0;i<100;i++)assert.equal(n.ordinaryInteract(eng,entry.id).ok,true);
  assert.equal(entry.deepDiscoveryEvidence,undefined);
  assert.equal(review(eng,.24),0);
  assert.equal(review(eng,.239),1);
  assert.deepEqual(eng.divorces,['home1','home2']);
}
{
  const {eng,entry,one,two,unrelated}=fixture();
  assert.equal(n.deepInteract(eng,'neighbor',{consentIds:['a']}).ok,false);
  assert.equal(entry.deepDiscoveryEvidence,undefined);
  perform(eng,2);
  assert.equal(eng.saved.neighborAffairs[0].deepDiscoveryEvidence[0].count,2);
  eng.state.neighborAffairs=eng.saved.neighborAffairs;
  assert.equal(review(eng,.28),0);
  assert.equal(review(eng,.279),1);
  assert.equal(review(eng,0),0,'already exposed, no duplicate divorce');
  assert.deepEqual(eng.divorces,['home1','home2']);
  assert.deepEqual(eng.state.marriages,[unrelated]);
  assert.equal(one.satisfaction,65,'no parallel deductions');
  assert.equal(two.compatibility,68);
  assert.equal(eng.logs.length,1);
  const log=eng.logs[0].join(' ');
  assert.doesNotMatch(log,/怀孕|子女|深入交流/,'public reason must not disclose conversation or pregnancy');
}
{
  const {eng,entry,w}=fixture();
  perform(eng,9);
  assert.equal(entry.deepDiscoveryEvidence[0].count,5,'bounded evidence counters');
  entry.keepSecret=true;
  assert.equal(review(eng,.48),0);
  assert.equal(review(eng,.479),1);
}
{
  const {eng,entry,one,two,unrelated,w}=fixture();
  perform(eng,4);
  // Keep one apparent marriage ID, but swap its exact spouse, and replace the
  // other relationship altogether. Neither can inherit Deep-specific risk.
  one.male=w;
  two.archived=true;
  eng.state.marriages.push({...two,id:'new-home',archived:false});
  assert.equal(review(eng,0),0);
  assert.deepEqual(eng.divorces,[]);
  assert.equal(entry.status,'secret');
  assert.equal(unrelated.satisfaction,65);
}
console.log('v91 Neighbor Discovery: neutral Safe/legacy stats, bounded exact-partner risk, one-time existing consequences and save persistence PASS');

{
  const {eng,entry}=fixture();
  assert.equal(n.voluntaryExposureOptions(eng,entry.id).originalMarriages,2);
  assert.equal(n.voluntaryExposureOptions(eng,entry.id).people.length,2);
  assert.equal(n.voluntaryExpose(eng,entry.id,'w',{confirmed:true}).ok,false);
  assert.equal(n.voluntaryExpose(eng,entry.id,'a').ok,false);
  assert.equal(entry.status,'secret','preview and denied exposure leave the relationship secret');
  const out=n.voluntaryExpose(eng,entry.id,'a',{confirmed:true});
  assert.equal(out.ok,true);
  assert.equal(entry.selfExposedBy,'a');
  assert.deepEqual(eng.divorces,['home1','home2']);
  assert.equal(eng.state.marriages[0].id,'home3');
  assert.equal(n.voluntaryExpose(eng,entry.id,'b',{confirmed:true}).ok,false);
  assert.equal(n.weekly(eng,()=>0),0);
  assert.equal(eng.logs.length,1);
}

{
  const {eng,entry,a,b,one}=fixture();
  a.countyHouseholdPressure=true;
  eng.state.money=9999;
  const yes={consentIds:[a.id,b.id]};
  assert.deepEqual(n.deepOptions(eng,entry.id).pressureIds,[a.id]);
  assert.equal(n.deepInteract(eng,entry.id,{consentIds:[a.id],selfReliefIds:[a.id]}).ok,false);
  assert.equal(n.deepInteract(eng,entry.id,{...yes,selfReliefIds:[b.id]}).ok,false);
  assert.equal(n.deepInteract(eng,entry.id,{...yes,selfReliefIds:[a.id]}).ok,false);
  assert.equal(eng.state.money,9999);
  eng.state.money=10000;
  b.neighborDeepPreference=false;
  assert.equal(n.deepInteract(eng,entry.id,{...yes,selfReliefIds:[a.id]}).ok,false);
  delete b.neighborDeepPreference;
  one.forced=true;
  assert.equal(n.deepInteract(eng,entry.id,{...yes,selfReliefIds:[a.id]}).ok,false);
  delete one.forced;
  assert.equal(n.deepInteract(eng,entry.id,{...yes,selfReliefIds:[a.id]}).reliefCost,10000);
  assert.equal(eng.state.money,0);
  assert.equal(eng.state.stats.totalExpense,10000);
  assert.equal(a.countyHouseholdPressure,true);
  assert.equal(entry.status,'secret');
  assert.equal(n.deepInteract(eng,entry.id,yes).ok,false,'no future relief credit');
}
