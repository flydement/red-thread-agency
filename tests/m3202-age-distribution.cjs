'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../js/m386ExperienceDetails.js'),'utf8'),{window});
const D=window.M386ExperienceDetails,e={state:{day:1,n2:{profiles:{}}}};
const a={id:'a',age:30,gender:'F'}, b={id:'b',age:45,gender:'M'}, c={id:'c',age:20,gender:'M'};
function record(people){
  const settled=D.settled(e,people,1,1,'bath_cafe',[],{hand:1});
  for(const [id,details386] of settled){e.state.m36Experience||={};e.state.m36Experience['p:'+id]={details386};}
}
assert.equal(D.ageDistribution(e,'a').total,0n);
assert.equal(D.ageDistribution(e,'a').rows[0].percent,'—');
record([a,b]);b.age=65;record([a,b]);record([a,c]);
let dist=D.ageDistribution(e,'a');
const row=(label)=>dist.rows.find(x=>x.label===label);
assert.equal(dist.total,2n);
assert.equal(row('45–54 岁').count,1n);
assert.equal(row('65 岁及以上').count,0n);
assert.equal(row('45–54 岁').percent,'50.0%');
assert.equal(row('20–30 岁').count,1n);
e.state.m36Experience['p:a'].shared335={'p:a':'10','p:legacy':'10','p:b':'5'};
dist=D.ageDistribution(e,'a');
assert.equal(dist.total,3n);
assert.equal(dist.defaulted,1n);
assert.equal(row('20–30 岁').count,1n);
assert.equal(row('31–44 岁').percent,'33.3%');
record([a,{id:'legacy',age:31,gender:'M'}]);
e.state.n2.profiles['p:a']={bodyFeastCount:1};
dist=D.ageDistribution(e,'a');
assert.equal(dist.total,8n);assert.equal(D.peopleCount(e,'a'),8n);assert.equal(dist.defaulted,5n);
assert.equal(row('31–44 岁').count,6n);
assert.equal(row('31–44 岁').percent,'75.0%');
assert.match(D.statsMarkup(e,'a',3n),/对象年龄分布[\s\S]*75\.0%/);
assert.doesNotMatch(D.statsMarkup(e,'a',3n),/归入|年龄未记录/);
assert.equal(D.ageDistribution(e,'b').total,1n,'each viewer has an independent distribution');
record([a,{id:'temp',age:67,gender:'M',ageStatsNpc:true}]);
record([a,{id:'bath-attendant-m3186',age:52,gender:'M'}]);
e.state.m36Experience['p:a'].details386.peerAges['p:bath-attendant-m3186']=52;
dist=D.ageDistribution(e,'a');
assert.equal(row('31–44 岁').count,7n);
assert.equal(row('55–64 岁').count,1n);
record([a,{id:'npc_shen_antique',age:58,gender:'M',ageStatsNpc:true}]);
dist=D.ageDistribution(e,'a');
assert.equal(row('45–54 岁').count,1n,'ordinary registered character keeps recorded age');
assert.equal(row('65 岁及以上').count,1n);
assert.equal(D.ageDistribution(e,'b').total,1n);
console.log('PASS age boundaries, historical snapshot, dedup, default, percentages and personal markup');

// Two distinct peers, three pair sessions. Only missing backgrounds default to local.
const snapshot={day:1,n2:{profiles:{}},m36Experience:{
  'p:a':{details386:{covered:'3',groups:'3',groupPeers:'3',shared:{'p:b':'2','p:c':'1'},
    dem:{local:'2',unknown:'1',genderUnknown:'1'},peerAges:{'p:b':45,'p:c':35}}}
}};
const engine={state:snapshot},before=JSON.stringify(snapshot);
const q=D.report(engine,'a',3n);
assert.deepEqual([q.groups,q.pairSessions,q.multiSessions,q.unclassifiedSessions],[3n,3n,0n,0n]);
assert.deepEqual([q.backgrounds.local,q.backgrounds.unknown,q.backgrounds.black,q.backgrounds.same],[3n,0n,0n,0n]);
const markup=D.statsMarkup(engine,'a',3n);
assert.match(markup,/参与对象 · 2 人 · 3 人次/);
assert.equal(q.defaultLocal,1n);
assert.deepEqual([q.defaultOpposite,q.backgrounds.opposite,q.backgrounds.same],[1n,3n,0n]);
assert.match(markup,/异性中有 1 人次/);
for(const gender of ['M','F']){
  const self={id:'self',age:30,gender};
  const other={id:'other',age:26};
  const same={id:'same',age:35,gender,ethnicityTag:'黑人'};
  const test={state:{day:1,m36Experience:{}}};
  const details386=D.settled(test,[self,other,same],2,1,'anonymous').get(self.id);
  test.state.m36Experience['p:self']={details386};
  const r=D.report(test,self.id,2n);
  assert.deepEqual([r.backgrounds.local,r.backgrounds.black,r.backgrounds.opposite,r.backgrounds.same,r.defaultOpposite],[1n,1n,1n,1n,1n]);
  assert.equal(other.gender,undefined);
}
assert.match(markup,/国人中有 1 人次因背景缺失/);
assert.doesNotMatch(markup,/黑人|固定随机补分|缺性别按男性/);
assert.equal(JSON.stringify(snapshot),before);
snapshot.m36Experience['p:a'].details386.groups='2';
assert.equal(D.report(engine,'a',3n).unclassifiedSessions,2n);
const details386=D.settled(engine,[a,b,c],2,1,'anonymous').get('a');
snapshot.m36Experience['p:a']={details386};
const report=D.report(engine,'a',5n);
assert.equal(report.multiSessions,1n);
assert.equal(report.pairSessions,0n);
assert.equal(report.unclassifiedSessions,2n);
console.log('PASS pair vs multi sessions, default local background and unchanged old save');
assert.equal(report.trioSessions,1n);
assert.equal(report.largeSessions,0n);
const four=D.settled(engine,[a,b,c,{id:'d',gender:'M',age:25}],3,1,'anonymous').get('a');
snapshot.m36Experience['p:a']={details386:four};
const split=D.report(engine,'a',8n);
assert.deepEqual([split.trioSessions,split.largeSessions,split.multiSessions],[1n,1n,2n]);
delete four.trioSessions;
delete four.largeSessions;
const legacy=D.report(engine,'a',8n);
assert.deepEqual([legacy.unsizedMulti,legacy.multiSessions,legacy.unclassifiedSessions],[2n,2n,2n]);
console.log('PASS two peers, three or more peers, and unclassified legacy multi sessions');

const mixed={state:{n2:{profiles:{}},m36Experience:{'p:a':{
  shared335:{'p:old':'3','p:both':'1','p:a':'7'},
  details386:{shared:{'p:new':'2','p:both':'1','p:':'3','bad':'4','p:a':'7'}}
}}}};
const beforeMixed=JSON.stringify(mixed);
const combined=D.report(mixed,'a',6n);
assert.equal(combined.repeatPeerCount,2);
assert.equal(combined.agesByBand.total,3n);
assert.equal(combined.agesByBand.total,D.peopleCount(mixed,'a'));
assert.equal(JSON.stringify(mixed),beforeMixed);
assert.doesNotMatch(D.statsMarkup(mixed,'a',6n),/p:old|p:new|p:both/);
console.log('PASS shared legacy/current counters and anonymous summary');
