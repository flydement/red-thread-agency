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
assert.equal(row('20–30 岁').count,2n);
assert.equal(row('20–30 岁').percent,'66.7%');
record([a,{id:'legacy',age:31,gender:'M'}]);
e.state.n2.profiles['p:a']={bodyFeastCount:1};
dist=D.ageDistribution(e,'a');
assert.equal(dist.total,8n);assert.equal(D.peopleCount(e,'a'),8n);assert.equal(dist.defaulted,5n);
assert.equal(row('31–44 岁').count,1n);
assert.equal(row('20–30 岁').percent,'75.0%');
assert.match(D.statsMarkup(e,'a',3n),/对象年龄分布[\s\S]*75\.0%/);
assert.doesNotMatch(D.statsMarkup(e,'a',3n),/归入|年龄未记录/);
assert.equal(D.ageDistribution(e,'b').total,1n,'each viewer has an independent distribution');
console.log('PASS age boundaries, historical snapshot, dedup, default, percentages and personal markup');
