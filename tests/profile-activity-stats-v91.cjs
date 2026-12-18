'use strict';
const vm=require('node:vm');
const fs=require('node:fs');
const assert=require('node:assert/strict');

const window={};
const context=vm.createContext({window});
vm.runInContext(fs.readFileSync(require.resolve('../js/profileActivityStats.js'),'utf8'),context);
const service=window.ProfileActivityStats;
const plain=v=>JSON.parse(JSON.stringify(v));
const stats=(eng,id)=>Object.fromEntries(plain(service.forPerson(eng,id)).flatMap(g=>g.items.map(x=>[x.id,x])));

const a={id:'person_A',age:28,marriageCount:2,childrenCount:1,profileChildIds:['kid_1'],
  exes:[{id:'hidden former person identity'}],relationshipHistory:[{kind:'unfaithful'},{kind:'third'},{kind:'other'}],
  occupationHistory:[{date:2}],educationHistory:[{date:3}]};
const b={id:'person_B',age:32};
const young={id:'person_Young',age:17};
const away={id:'person_AnonymousCounterpartSecret',age:39};
const hidden={id:'hiddenThirdParticipant',age:27};
const eng={state:{countyV28:{adults:true},members:[a,b,young,away],
  stats:{totalDeals:99821,births:99822},anonymousCounts:{[a.id]:7,[away.id]:32,[young.id]:555},monasticAnonymousBaselines:{[a.id]:3},
  anonymousExposure:{memo:{person:a.id,exposed:4},another:{person:b.id,exposed:5}},
  friends:[{male:a,female:away,dates:2}],dating:[{male:b,female:away,dates:9}],
  marriages:[{id:'live',male:b,female:a,warmCount:3,revisitHistory:[{day:1},{day:2}],
    outsideRelations:[{id:'outside',lead:'female',person:hidden,state:'hidden',decisions:[{},{}]}],
    children:[{id:'kid_1',householdParentIds:[a.id],growthHistory:[{stage:'infant'},{stage:'preschool'}]}]}],
  pairBonds:{'person_A|person_B':{dates:3},'person_AnonymousCounterpartSecret|person_B':{dates:99}},
  childLifeArchive:[{key:'kid_1',child:{id:'kid_1',growthHistory:[{stage:'infant'}]},parents:[{id:a.id}]}],
  secretFamilyRecords:[
    {parentIds:[a.id,away.id],status:'pending'},
    {parentIds:[a.id,away.id],status:'born',child:{id:'kid_secret',growthHistory:[{stage:'school'}]}}
  ],
  neighborAffairs:[
    {id:'deep',participantIds:[a.id,away.id],ordinaryCount:8,safeCount:4,deepCount:2,status:'secret',activityDays:{walk:3,read:8}},
    {id:'deep',participantIds:[away.id,a.id],safeCount:999,deepCount:999,status:'secret'},
    {id:'old-known',participantIds:[b.id,away.id],status:'neighbor'},
    {id:'closed',participantIds:[a.id,away.id],safeCount:10,deepCount:10,status:'secret',monasticClosed:true}
  ],
  privateCompanionSocial:[{ids:[a.id,away.id],count:4,chatCount:3,giftCount:1}],
  privateCompanionThreads:[
    {id:'open',participantIds:[a.id,away.id],count:3,chatCount:1,giftCount:2,intimateCount:5},
    {id:'known',participantIds:[a.id,b.id],intimateCount:2,discovered:true},
    {id:'closed',participantIds:[a.id,b.id],intimateCount:1,monasticClosed:true}
  ],
  monasticLives:[{person:a,history:[{}],stage:'returned',cleansed:true}]
},isMarriageArchived:r=>r.archived===true};
window.FamilyLife={roster:()=>new Map(eng.state.members.map(p=>[p.id,[p]]))};
window.HouseholdRelations={continuations:p=>p.privateContinuations||[]};
const raw=JSON.stringify(eng.state), personA=stats(eng,a.id), personB=stats(eng,b.id);
assert.equal(JSON.stringify(eng.state),raw);
assert.deepEqual(stats(eng,a.id),personA);
assert.equal(personA.anonymous.count,7);
assert.equal(personA['anonymous-discovery'].count,1);
assert.equal(personB.anonymous,undefined);
assert.equal(personA['friend-dates'].count,2);
assert.equal(personA['match-dates'].count,3);
assert.equal(personA['current-marriages'].count,1);
assert.equal(personA.marriages.count,2);
assert.equal(personA['neighbor-ordinary'].count,8);
assert.equal(personA['neighbor-safe'].count,14);
assert.equal(personA['neighbor-deep'].count,12);
assert.equal(personA['neighbor-activity-kinds'].count,2);
assert.equal(personA['companion-social'].count,7);
assert.equal(personA['companion-chat'].count,4);
assert.equal(personA['companion-gifts'].count,3);
assert.equal(personA['companion-intimate'].count,8);
assert.equal(personA['monastic-return'].count,1);
assert.equal(personA.children.count,2);
assert.equal(personA.growth.count,3);
assert.equal(personB.children,undefined);
assert.equal(personA['outside-unexposed'].count,1);
assert.equal(personB['outside-involved'],undefined);
const publicJSON=JSON.stringify(personA);
for(const forbidden of [away.id,hidden.id,'hidden former person identity','99821','99822'])assert.ok(!publicJSON.includes(forbidden));
assert.deepEqual(stats(eng,young.id),{});
eng.state.countyV28.adults=false;
const muted=stats(eng,a.id);
assert.equal(muted.anonymous,undefined);
assert.equal(muted.children.count,1);
assert.equal(muted.growth.count,2);
assert.equal(muted['relationship-history'].count,1);
const old={state:{members:[{id:'legacy',age:27,hasKids:true}],neighborAffairs:[{participantIds:['legacy','peer']}]},isMarriageArchived:()=>false};
const before=JSON.stringify(old.state);
assert.equal(stats(old,'legacy').children.qualifier,'至少');
assert.deepEqual(stats(old,'missing'),{});
assert.equal(JSON.stringify(old.state),before);
console.log('PASS read-only summaries, legacy fallback, count attribution, no peer identity leakage and privacy mode');
