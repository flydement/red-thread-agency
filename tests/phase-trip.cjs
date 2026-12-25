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
Object.assign(window,{HouseholdRelations:{adults:()=>true},PrivateHistory:{grown:x=>x.age>=18},
 M3Experience:{allowed:()=>true},RelationshipOrientation:{mutual:()=>true},M3VenueInvites:{saveAction:(e,f)=>f()}});
p.a5Trip={from:11,back:13,to:'island',mate:'b',log:[]};
assert.ok(!T.night(0).ok);
state.dating=[{male:a,female:b,affection:80}];
b.privateDailyIntimacyPreference=false;assert.ok(!T.night(1).ok);
b.privateDailyIntimacyPreference=true;b.age=17;assert.ok(!T.night(1).ok);
b.age=30;assert.ok(T.night(1).ok);assert.equal(state.dating[0].affection,82);
p.a5Trip=JSON.parse(JSON.stringify(p.a5Trip));assert.ok(!T.night(0).ok);
state.day++;assert.ok(T.night(2).ok);assert.equal(state.dating[0].affection,82);
assert.equal(p.a5Trip.back,13);assert.deepEqual(p.a5Trip.log,[]);
state.day++;assert.ok(!T.night(0).ok);
