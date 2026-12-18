const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const w={};
new Function('window',fs.readFileSync(path.join(__dirname,'../js/anonymousSandboxCleanup.js'),'utf8'))(w);
const logic=w.AnonymousSandboxCleanup;
const fixture=(suffix,gender='F',extra={})=>({id:'char_'+suffix,name:'测试 '+suffix,gender,status:'single',
  anonymousSandboxFixture:true,hasKids:false,childrenCount:0,marriageCount:0,...extra});
const ordinary=(suffix,gender='F',extra={})=>({id:'char_'+suffix,name:'普通人物 '+suffix,gender,status:'single',...extra});
const a=fixture('a','M'),b=fixture('b'),sceneOnly=fixture('scene_only');
const trulyOrdinary=ordinary('untagged','F',{anonymousSandboxFixture:'true'});
const originalMale=ordinary('ordinary_m','M'),originalFemale=ordinary('ordinary_f');
const preg=fixture('preg'),secret=fixture('secret'),forgottenFather=fixture('father','M'),knownChild=fixture('child'),
  stepCare=fixture('step','M'),oldEx=fixture('ex','M'),friend=fixture('friend','M'),married=fixture('married','M'),
  bond=fixture('bond'),mixed=fixture('mixed'),ownPreg=fixture('own_preg','F',{isUnmarriedPregnant:true}),
  oldBio=fixture('old_bio','F',{hasKids:true}),neighbor=fixture('neighbor'),closed=fixture('closed');
originalFemale.exes=[{id:oldEx.id,name:oldEx.name,relationType:'spouse'}];
const activeBond={dates:1,positiveDates:1,bonusA:0,forceVal:0,usedItems:[],lastFeedback:'去过公园'};
const emptyBond={dates:0,positiveDates:0,bonusA:0,forceVal:0,usedItems:[],lastFeedback:''};
const money=1000;
const state={
  members:[originalMale,originalFemale,a,b,trulyOrdinary,preg,secret,forgottenFather,knownChild,
    stepCare,oldEx,bond,mixed,ownPreg,oldBio,neighbor,closed],
  walkIns:[{...b},ordinary('walk_plain')],
  sceneCandidates:{park:[{...a},sceneOnly,ordinary('mixed')],market:[trulyOrdinary]},
  friends:[{male:friend,female:originalFemale}],
  marriages:[{male:married,female:originalFemale,children:[]}],
  dating:[],
  neighborAffairs:[{participantIds:[neighbor.id,originalMale.id],status:'exposed'}],
  anonymousPregnancies:[{motherId:preg.id,dueDay:123}],
  secretFamilyRecords:[{status:'pending',parentIds:[secret.id,forgottenFather.id]}],
  childLifeArchive:[{key:'kid_1',child:{id:'kid_1',custodianId:stepCare.id},parents:[{id:knownChild.id}],careIds:[stepCare.id]}],
  relationshipDeskArchive:[{originalParticipantIds:[closed.id]}],
  anonymousCounts:{[a.id]:3,[b.id]:1,[sceneOnly.id]:4,[trulyOrdinary.id]:7,[preg.id]:2},
  pairBonds:{[a.id+'|'+originalFemale.id]:emptyBond,[originalMale.id+'|'+bond.id]:activeBond},
  selectedMaleId:a.id,selectedFemaleId:b.id,
  stats:{totalIncome:123,totalExpense:10,births:4},money,
};
let saved=null,saveCount=0;
const e={state,saveGame(){saveCount++;saved=JSON.stringify(this.state);}};
const before=JSON.stringify(state);
const preview=logic.inspect(e);
assert.deepEqual(new Set(preview.removable.map(p=>p.id)),new Set([a.id,b.id,sceneOnly.id]));
assert.deepEqual(new Set(preview.protected.map(p=>p.id)),new Set([
  preg.id,secret.id,forgottenFather.id,knownChild.id,stepCare.id,oldEx.id,friend.id,married.id,
  bond.id,mixed.id,ownPreg.id,oldBio.id,neighbor.id,closed.id
]));
assert.ok(preview.protected.every(p=>p.reason));
assert.equal(JSON.stringify(state),before,'preview must not mutate state');
for(const opts of [undefined,null,{expectedIds:[]},{expectedIds:[a.id,a.id,b.id]},
  {expectedIds:[a.id,b.id,trulyOrdinary.id]},{expectedIds:[a.id,b.id]}]){
  assert.equal(logic.remove(e,opts).ok,false);
  assert.equal(saveCount,0);
  assert.equal(JSON.stringify(state),before);
}
state.anonymousPregnancies.push({motherId:a.id,dueDay:321});
const stale=logic.remove(e,{expectedIds:preview.removable.map(p=>p.id)});
assert.match(stale.msg,/名单已变化.*未删除/);
assert.equal(saveCount,0);
assert.ok(state.members.includes(a));
state.anonymousPregnancies.pop();
const result=logic.remove(e,{expectedIds:[sceneOnly.id,a.id,b.id]});
assert.equal(result.ok,true);
assert.equal(result.removed,3);
assert.deepEqual(new Set(result.removedIds),new Set([a.id,b.id,sceneOnly.id]));
assert.equal(saveCount,1);
const reloaded=JSON.parse(saved);
assert.deepEqual(reloaded.stats,{totalIncome:123,totalExpense:10,births:4});
assert.equal(reloaded.money,money);
assert.equal(reloaded.selectedMaleId,originalMale.id);
assert.equal(reloaded.selectedFemaleId,originalFemale.id);
assert.deepEqual(reloaded.anonymousCounts,{[trulyOrdinary.id]:7,[preg.id]:2});
assert.deepEqual(reloaded.pairBonds,{[originalMale.id+'|'+bond.id]:activeBond});
assert.equal(reloaded.walkIns[0].id,'char_walk_plain');
assert.deepEqual(reloaded.sceneCandidates.park.map(p=>p.id),[mixed.id]);
assert.ok(reloaded.members.some(p=>p.id===trulyOrdinary.id));
assert.equal(reloaded.childLifeArchive[0].child.custodianId,stepCare.id);
assert.deepEqual(reloaded.secretFamilyRecords[0].parentIds,[secret.id,forgottenFather.id]);
assert.equal(reloaded.friends[0].male.id,friend.id);
assert.equal(reloaded.marriages[0].male.id,married.id);
assert.deepEqual(logic.inspect({state:reloaded}).removable,[]);
assert.equal(logic.remove(e,{expectedIds:[a.id,b.id,sceneOnly.id]}).ok,false,'duplicate confirmation cannot delete anything');
assert.equal(saveCount,1);
console.log('PASS immutable preview, exact stale rejection, only isolated explicitly tagged fixtures and copies removed, linked records and saved balances preserved');
