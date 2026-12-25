'use strict';
// Execute the actual population module and engine methods with a small isolated
// population. No save files, user state, or browser-only dependencies are used.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'js/engine.js'),'utf8');
const methods=source.slice(source.indexOf('    spawnDailyWalkIns(isFirstDay = false) {'),source.indexOf('    refreshAllSceneCandidates() {'));
const register=source.slice(source.indexOf('    registerMember(char, byStaff = false) {'),source.indexOf('    politeDeclineWalkIn(charId) {'));
let created=0,transactions=0,retain=false;
const p=id=>({id,look:{templateId:id}});
const engine={
 state:{day:1,period:1,a5Residents:{cap:5},members:[p('a'),p('b')],walkIns:[],sceneCandidates:{park:[p('c'),p('d'),p('e')]},shopTier:1},
 isSandbox:()=>true,
 getReputationTier:()=>({walkInBonus:0}),getCurrentFestival:()=>null,getTotalReputation:()=>0,
 generateRandomCharacter(){return p('new'+ ++created);},
 commitGameplay(){transactions++;return {ok:true};}
};
const W={GameEngine:engine,GameUI:{},
 GAME_CONFIG:{SCENES:{park:{goldenPeriods:[1],weekendHot:false}},SHOP_TIERS:[{maxWalkIn:2}]},
 FamilyLife:{roster:e=>new Map(e.state.members.map(v=>[v.id,[v]])),afterSceneRefresh(){}},
 R4TownSchedule:{enabled:()=>false,retain:(e,id,prior)=>retain?prior.slice(0,1):[],markRefreshed(){}}
};
const ctx=vm.createContext({window:W,clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),pick:xs=>xs[0],randInt:a=>a});
vm.runInContext(fs.readFileSync(path.join(root,'js/a5Residents.js'),'utf8'),ctx);
const proto=vm.runInContext('(class { '+methods+register+'})',ctx).prototype;
for(const name of ['spawnDailyWalkIns','refreshSceneCandidates','registerMember'])engine[name]=proto[name];
const R=W.A5Residents,s=engine.state,total=()=>R.census().total,ids=()=>Array.from(s.sceneCandidates.park,x=>x.id);
const initial=ids();
// Exact-cap regression: 3 previous people, 4 desired during peak period.
assert.equal(total(),5);assert.equal(R.room(engine,'park'),0);
for(let n=0;n<12;n++){retain=n%2===1;engine.refreshSceneCandidates('park');assert.equal(total(),5);assert.deepEqual(ids(),initial);}
assert.equal(created,0);
engine.spawnDailyWalkIns(false);assert.equal(created,0);assert.equal(total(),5);
assert.equal(R.admit(engine,'c'),true);assert.equal(R.admit(engine,'new-unknown'),false);
assert.equal(engine.registerMember(p('new-unknown')).ok,false);assert.equal(transactions,0);
assert.equal(engine.registerMember(p('c')).ok,true);assert.equal(transactions,1);
// Only one genuinely free place: it may be filled exactly once.
s.a5Residents.cap=6;engine.refreshSceneCandidates('park');
assert.equal(total(),6);assert.equal(created,1);assert.equal(ids().length,4);
engine.refreshSceneCandidates('park');assert.equal(total(),6);assert.equal(created,1);
// Lowering the cap must never delete existing permanent residents.
s.a5Residents.cap=1;const permanent=s.members.map(x=>x.id);
engine.refreshSceneCandidates('park');engine.spawnDailyWalkIns(false);
assert.deepEqual(s.members.map(x=>x.id),permanent);assert.equal(created,1);
assert.equal(R.room(engine),0);
// An existing visitor is counted already and can be reused without generating
// someone new when all slots are allocated.
s.walkIns=[p('visitor')];s.a5Residents.cap=total();engine.spawnDailyWalkIns(false);
assert.equal(created,1);assert.equal(s.walkIns[0].id,'visitor');assert.equal(total(),s.a5Residents.cap);
// Duplicate representations cannot inflate the unique population.
s.sceneCandidates.park.push(p('visitor'),p('a'));
assert.equal(total(),s.a5Residents.cap);
// Disabled sandbox limit or formal mode: legacy generation remains unlimited.
s.a5Residents.cap=0;assert.equal(R.room(engine),Infinity);assert.equal(R.admit(engine,'new-unknown'),true);
s.a5Residents.cap=1;engine.isSandbox=()=>false;assert.equal(R.room(engine),Infinity);assert.equal(R.admit(engine,'new-unknown'),true);
console.log('PASS A5 population: exact cap, peak refresh, repeated refresh, one free slot, walk-in reuse, existing registration, over-cap preservation, unique census and formal isolation');
