'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const [a,b,c]=['a','b','c'].map(id=>({id}));
const e={state:{currentScene:'teachers',day:1,n2:{profiles:{}}}};let money=2000;
// M3StreetPlay settles inside M3VenueInvites.saveAction (atomic save) since A5; the stub runs it in place.
const window={GameEngine:e,M3VenueInvites:{saveAction:(eng,run)=>run()},HouseholdRelations:{adults:()=>true},CountyChronicle:{data:()=>({adults:true})},
 FamilyLife:{related:()=>false},N2Town:{nearby:()=>[]},PrivateHistory:{recordMany:()=>true},
 N2:{actor:()=>a,playable:()=>true,people:()=>[a,b,c],known:()=>true,rapport:()=>100,isNearDeath:()=>false,energyCost:()=>({cost:9}),getEnergy:()=>100,setEnergy(){},balance:()=>money,pay(n){money-=n;return true;},save(){}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/m3StreetPlay.js'),'utf8'),{window});
const play=window.M3StreetPlay;
const d={actor:'a',scene:'teachers',day:1,kind:'group',guests:['b','c']};
assert.equal(play.finish(d,['a','b']).ok,false);assert.equal(money,2000);
const r=play.finish(d,['a','b','c']);assert.equal(r.ok,true);assert.equal(JSON.stringify(r.receipt),JSON.stringify({sessions:1,participants:3,perPerson:1,total:1}));
assert.equal(play.counts('b').teachers.group,1);assert.equal(play.finish(d,['a','b','c']).ok,false);
assert.equal(play.finish({...d},['a','b','c']).receipt.total,2);
console.log('PASS: real street counters, player increments and duplicate submission');
