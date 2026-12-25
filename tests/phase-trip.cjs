const assert=require('node:assert/strict');
const a={id:'a',age:29},b={id:'b',age:30},p={personalBalance:9000};
const state={day:11,marriages:[],dating:[],n2Outings:[{from:'b',to:'c',status:'accepted',day:13}]};
global.window={GameEngine:{state},N2:{actor:()=>a,selectedId:()=>a.id,playable:()=>true,lookup:()=>b,
 profile:()=>p,withRoster:f=>f(),known:()=>true,people:()=>[b],rapport:()=>70,getEnergy:()=>90}};
require('../js/a5Trip.js');
const T=window.A5Trip;
assert.equal(T.mates().length,1);
assert.equal(T.goBlock('town','b'),'');
assert.ok(T.goBlock('sea','b'));
assert.equal(T.choose(2).ok,false);
