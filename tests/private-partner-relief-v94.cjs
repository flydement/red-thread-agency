'use strict';
const assert=require('node:assert/strict');
global.window={CountyChronicle:{data:()=>({adults:true})},FamilyLife:{related:e=>e.kin===true}};
// M3.143 (a61ed43): PrivatePartnerDaily resolves the current partner through RelationshipDisclosure.currentPair.
require('../js/relationshipDisclosure.js');
require('../js/privateHistory.js');
require('../js/spouseIntimacy.js');
require('../js/privatePartnerDaily.js');
const n=window.PrivatePartnerDaily,H=window.PrivateHistory;
function fixture(pressure=[],money=20000){
  const p=id=>({id,name:id,age:32,intimacyStatus:'none',countyHouseholdPressure:pressure.includes(id)});
  const a=p('a'),b=p('b'),pair={id:'mar',male:a,female:b,satisfaction:70};
  const e={state:{day:12,money,stats:{totalExpense:15},marriages:[pair]},isMarriageArchived:p=>Boolean(p.archived),saveGame(){this.saved=JSON.parse(JSON.stringify(this.state));}};
  assert.equal(n.talk(e,'a','checkin',{confirmed:true}).ok,true);
  return {e,a,b,pair};
}
const decide=(e,who,yes=true,selfRelief=true)=>n.decide(e,'a',who,yes,{selfRelief});
{
  const {e,a,b,pair}=fixture(['a']);
  assert.equal(decide(e,'a',true,false).ok,false);
  assert.equal(decide(e,'b',true,true).ok,true,'unpressured actor confirms for free even with unsupported paid intent');
  assert.deepEqual(pair.privateDaily.confirmedIds,['b']);
  assert.equal(decide(e,'stranger').ok,false);
  assert.equal(e.state.money,20000);
  assert.equal(decide(e,'a').ok,true);
  assert.equal(e.state.money,10000);
  assert.equal(e.state.stats.totalExpense,10015);
  assert.equal(a.countyHouseholdPressure,true);
  assert.equal(b.countyHouseholdPressure,false);
  assert.ok(a.intimacyConfirmed&&b.intimacyConfirmed);
  assert.equal(decide(e,'a').ok,true,'new round must start with fresh consent');
  assert.equal(e.state.money,10000,'no repeat charge before second consent');
}
{
  const {e,a,b}=fixture(['a','b'],15000);
  assert.equal(decide(e,'a').ok,true);
  assert.deepEqual(n.view(e,'b').pendingReliefIds,['a']);
  assert.deepEqual(e.saved.marriages[0].privateDaily.confirmedIds,[]);
  assert.equal(decide(e,'b').ok,false);
  assert.equal(e.state.money,15000);
  assert.deepEqual(n.view(e,'a').confirmedIds,['a']);
  assert.equal(a.intimacyConfirmed,undefined);
  assert.equal(decide(e,'a',false).ok,true);
  assert.deepEqual(n.view(e,'a').pendingReliefIds,[]);
  e.state.money=20000;
  assert.equal(decide(e,'b').ok,true);
  assert.equal(decide(e,'a').ok,true);
  assert.equal(e.state.money,0);
  assert.equal(e.state.stats.totalExpense,20015);
  assert.ok(a.intimacyConfirmed&&b.intimacyConfirmed);
}
{
  const {e,b,pair}=fixture(['a']);
  assert.equal(decide(e,'a').ok,true);
  assert.equal(e.state.money,20000);
  assert.equal(n.view(e,'a').partner,b);
  b.privateDailyIntimacyPreference=false;
  assert.equal(decide(e,'b').ok,false);
  delete b.privateDailyIntimacyPreference;
  pair.forced=true;
  assert.equal(decide(e,'b').ok,false);
  delete pair.forced;
  e.kin=true;
  assert.equal(decide(e,'b').ok,false);
  e.kin=false;
  b.age=17;
  assert.equal(decide(e,'b').ok,false);
  b.age=30;
  const record=H.record;
  H.record=()=>false;
  assert.equal(decide(e,'b').ok,false);
  H.record=record;
  assert.equal(e.state.money,20000);
  assert.equal(e.state.stats.totalExpense,15);
  assert.deepEqual(pair.privateDaily.confirmedIds,[]);
  assert.equal(pair.privateDaily.intimacyRecorded,false);
  e.state.day++;
  assert.equal(n.talk(e,'a','checkin',{confirmed:true}).ok,true);
  assert.deepEqual(n.view(e,'a').pendingReliefIds,[]);
  assert.equal(decide(e,'b').ok,true);
  assert.equal(e.state.money,20000);
}
{
  const {e,pair}=fixture(['a']);
  assert.equal(decide(e,'a').ok,true);
  pair.female={id:'new',age:35,name:'换任'};
  assert.equal(decide(e,'new').ok,false);
  assert.equal(n.talk(e,'a','checkin',{confirmed:true}).ok,true);
  assert.deepEqual(n.view(e,'a').pendingReliefIds,[]);
  assert.equal(e.state.money,20000);
}
{
  const {e,pair}=fixture(['a']);
  assert.equal(decide(e,'a').ok,true);
  assert.equal(n.clearRelief(pair),true);
  assert.equal(n.clearRelief(pair),false);
  assert.equal(decide(e,'b').ok,true);
  assert.equal(e.state.money,20000);
  assert.equal(pair.privateDaily.intimacyRecorded,false);
}
{
  const {e,a,b,pair}=fixture();
  e.state.marriages=[];
  e.state.dating=[pair];
  assert.equal(decide(e,'a').ok,true);
  assert.equal(decide(e,'b').ok,true);
  assert.equal(a.intimacyConfirmed,true);
  assert.equal(b.intimacyConfirmed,true);
  assert.equal(e.state.spouseIntimacyCounts,undefined,'dating does not count as spouse intimacy');
}
{
  const {e,pair}=fixture();
  pair.spouseIntimacyPrefs={female:'no'};
  assert.equal(decide(e,'a').ok,false);
  assert.equal(e.state.spouseIntimacyCounts,undefined);
  delete pair.spouseIntimacyPrefs;
  pair.privateDaily.intimacyRecorded=true;pair.privateDaily.confirmedIds=['a','b'];
  assert.equal(decide(e,'b').ok,true,'allow a fresh approval');
  assert.equal(e.state.spouseIntimacyCounts,undefined);
}
console.log('v94 Daily relief: actor-specific approvals, nonpersisted intent, forced/refusal/age/kin/ledger failure, exact current pair/day and atomic single/double charge PASS');
