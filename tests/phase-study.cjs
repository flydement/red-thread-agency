const assert=require('node:assert/strict');
const a={id:'a',name:'甲',age:29,edu:'博士'},p={personalBalance:999999,unspokenSecrets:['快速学习']};
const state={day:3,n2:{profiles:{'p:a':p}}},e={state,getDateString:()=>String(state.day)};
global.window={M3VenueInvites:{saveAction:(e,f)=>f()},GameEngine:e,FamilyLife:{roster:()=>new Map([['a',[a]]])},CountyChronicle:{data:()=>({adults:true})},PrivateHistory:{adult:()=>true},M386ExperienceDetails:{preferenceLabels:{test:'测试'}},N2:{actor:()=>a,profile:()=>p,walletMode:()=>'personal',save:()=>true,playable:()=>true,pay:n=>{p.personalBalance-=n;return true}}};
for(const name of ['config','a5Study','n2Growth','m3Experience','m3125CategorySchool'])require('../js/'+name+'.js');
const {N2Growth:g,M3Experience:m,M3125CategorySchool:c}=window;
assert.ok(g.apply('education','院士').ok);assert.equal(p.educationProgram.due,4);
assert.ok(m.buyTraining('a',500,{source:'personal'}).ok);
assert.equal(m.trainingCourse(e,'a').points,5000);
assert.ok(c.enroll(e,'a',[{price:2000,category:'test'}],{state,quotedTotal:2000}).ok);
assert.equal(c.courses(e,'a')[0].due,4);
assert.ok(!g.finish().ok);assert.ok(!m.finishTraining('a').ok);
state.day++;p.unspokenSecrets=[];
assert.ok(g.finish().ok);assert.equal(a.edu,'院士');assert.ok(!g.finish().ok);
assert.ok(m.finishTraining('a').ok);assert.equal(m.trainingStats(e,'a').points,5000n);
assert.ok(c.collect(e,'a','test',{state,quotedDue:4}).ok);assert.equal(c.learned(e,'a','test'),50);
assert.ok(m.buyTraining('a',500,{source:'personal'}).ok);assert.equal(m.trainingCourse(e,'a').remaining,7);
a.edu='博士';p.unspokenSecrets=['快速学习'];
const major=subject=>({subject});
assert.ok(g.apply('education','院士',major('计算机科学')).ok);state.day++;
assert.ok(g.finish().ok);assert.equal(g.certificates(p).length,2);
assert.ok(!g.apply('education','院士',major('计算机科学')).ok);
for(const degree of ['本科','硕士','博士','院士']){
 assert.ok(g.apply('education',degree,major('经济学')).ok);
 assert.ok(!g.apply('education',degree,major('法学')).ok);
 state.day++;assert.ok(g.finish().ok);assert.equal(a.edu,'院士');
}
assert.equal(g.certificates(p).length,6);
assert.equal(g.options('education','经济学').length,0);
