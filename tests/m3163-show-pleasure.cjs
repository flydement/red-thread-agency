'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9489/',{waitUntil:'domcontentloaded'});
  const result=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender,job)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:30,job,status:'single',privateDailyIntimacyPreference:true});
   const a=mk('watch','M','职工'),b=mk('star','F','失足妇女');
   e.state.members=[a,b];e.state.dating=[];e.state.marriages=[];e.state.friends=[];
   N2.select(GameUI,a.id);for(const p of [a,b])N2.profile(p.id).personalBalance=5000;
   const D=M386ExperienceDetails,Q=M3115IntimacyQuality,keys=Object.keys(D.stageDetails),qa='p:'+a.id;
   e.state.m36Experience={[qa]:{pleasure154:{anal:{count:'1',sum:'70'},...Object.fromEntries(keys.map(k=>[k,{count:'1',sum:'100'}]))},
     accepted386:[...keys,'anal']},['p:'+b.id]:{accepted386:[...keys,'anal']}};
   const current=()=>{const q=Q.pleasureTotals(e,a.id);return [Number(q.count),q.mean,Number(q.categories.unclassified.count),keys.some(k=>Object.hasOwn(q.categories,k))]};
   const before=current();
   M3Experience.record(e,[a,b],{occurrences:3,activity:'club',clubActCounts:Object.fromEntries(keys.map(k=>[k,1]))});
   const stage=current();
   M3Experience.record(e,[a,b],{occurrences:2,activity:'club',clubActCounts:{anal:1,[keys[0]]:1}});
   const mixed=current(),observed=Object.fromEntries(keys.map(k=>[k,e.state.m36Experience[qa].details386.acts[k]]));
   e.state.currentScene='shop';e.state.period=0;
   const done=M394Theatre.finish({mode:'watch',programs:keys,confirmed:[a.id,b.id],lead:b.id,join:true,
     stamp:{day:e.state.day,id:a.id,serial:0,venue:'backroom'}});
   const after=current();
   const stats=M393PerformanceStats.personalSummary(e,a.id).totals;
   N2.save();N2.openOwnProfile(GameUI);
   return {before,stage,mixed,observed,after,showOk:done.ok,stats:[Number(stats.watch),Number(stats.joined)]};
  });
  assert.deepEqual(result.before,[1,70,0,false]);assert.deepEqual(result.stage,result.before);
  assert.deepEqual(result.mixed.slice(2),[0,false]);assert.equal(result.mixed[0],2);assert.deepEqual(result.after,result.mixed);
  assert.deepEqual(Object.values(result.observed),['2','1','1']);
  assert(result.showOk);assert.deepEqual(result.stats,[3,3]);
  const pleasure=page.locator('#m3154Pleasure');await pleasure.locator('summary').click();
  assert.match(await pleasure.innerText(),/舞台表演不计入/);
  assert.doesNotMatch(await pleasure.innerText(),/肛门喷奶|肛塞火腿|犬茎入肛/);
  assert(await pleasure.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
