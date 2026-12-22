'use strict';
const assert=require('node:assert/strict');
global.window={HouseholdRelations:{adults:()=>true}};
require('../js/r4Index.js');
const e={state:{friends:[{id:'f',male:{id:'a'},female:{id:'b'},startedDay:2}],
  r4Entities:{relations:{
    f:{id:'f',fromId:'a',toId:'b',startedDay:2,type:'friend'},
    h:{id:'h',fromId:'a',toId:'private',startedDay:3,endedDay:6,type:'third_party',hidden:true}
  }},relationshipDeskArchive:[{id:'h',ownerId:'a',thirdId:'private',endedDay:6}]}};
const query=viewerId=>window.R4Index.relationshipTimeline(e,'a',{viewerId,isMatchmaker:false});
assert.deepEqual(query('other'),[]);
assert.deepEqual(query('a').map(r=>r.day),[6,3,2]);
assert.doesNotMatch(JSON.stringify(query('a')),/private/);
window.HouseholdRelations.adults=()=>false;
assert.deepEqual(query('a').map(r=>r.day),[2]);
console.log('PASS relation timeline dates, deduplication, viewer isolation and adult gate');
