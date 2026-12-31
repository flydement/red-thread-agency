'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9476/',{waitUntil:'domcontentloaded'});
  const result=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender,age=31,job='教师')=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age,gender,status:'single',job,characteristics:[],unspokenSecrets:[],willingness:75,countyHouseholdPressure:false,privateDailyIntimacyPreference:true});
   const a=mk('host','M'),b=mk('guest','F'),c=mk('minor','F',17,'脱衣舞女'),d=mk('worker','F',28,'失足妇女');
   e.state.members=[a,b,c,d];e.state.marriages=[];e.state.dating=[];e.state.friends=[];e.state.m36Experience={};
   N2.select(GameUI,a.id);e.state.currentScene='shop';e.state.period=1;
   const D=M386ExperienceDetails,Q=M3115IntimacyQuality;
   N2.profile(a.id).preferred3111=[];N2.profile(b.id).preferred3111=[];
   const blocked=[a,b,c,d].map(M394Theatre.canPerform);
   const measure=(keys,n=1)=>D.withTypes(e,[a,b],keys,()=>M3Experience.record(e,[a,b],{occurrences:n,activity:'companion'}));
   const fresh=structuredClone(e.state.n2.profiles); // records add body wear since M3.115; restore it with the records
   measure(['anal']);
   const ordinary=[Q.pleasureTotals(e,a.id).mean,Q.totals(e,a.id).mean,Q.pleasureTotals(e,b.id).mean,Q.totals(e,b.id).mean];
   e.state.m36Experience={};e.state.n2.profiles=structuredClone(fresh);
   const add=e.addUnspokenSecret(a.id,'肛门爱好'),minor=e.addUnspokenSecret(c.id,'肛门爱好');
   const enabled=[a,b,c,d].map(M394Theatre.canPerform);
   measure(['anal']);
   const withTrait=[Q.pleasureTotals(e,a.id).mean,Q.totals(e,a.id).mean,Q.pleasureTotals(e,b.id).mean,Q.totals(e,b.id).mean];
   measure(['hand'],3);
   const weighted=Q.pleasureTotals(e,a.id),calc=Math.round(Number(weighted.categories.anal.sum+weighted.categories.hand.sum)*10/4)/10;
   const before=[weighted.mean,Number(weighted.categories.anal.count),Number(weighted.categories.hand.count),calc];
   N2.profile(a.id).preferred3111=['oral'];measure(['oral']);
   N2.profile(a.id).preferred3111=[];
   const saved=e.state.m36Experience['p:host'].pleasure154.oral;
   measure(['oral']);
   const compare=Number(saved.sum)>Number(e.state.m36Experience['p:host'].pleasure154.oral.sum)-Number(saved.sum);
   N2.save();N2Gossip.open(GameUI,'n2-matchmaker');
   return {blocked,enabled,add:add.ok,minor:minor.ok,delta:withTrait.map((v,i)=>v-ordinary[i]),before,compare};
  });
  assert.deepEqual(result.blocked,[false,false,false,true]);
  assert.deepEqual(result.enabled,[true,false,false,true]);
  assert(result.add);assert.equal(result.minor,false);assert.deepEqual(result.delta,[18,10,0,0]);assert(result.compare);
  assert.deepEqual(result.before,[result.before[3],1,3,result.before[3]]);
  await page.locator('#m3153BackroomPerform').click();await page.locator('#m394Perform').click();
  assert.match(await page.locator('#m394Theatre').innerText(),/本人登台尚未开启/);
  await page.evaluate(()=>{N2.profile('host').theatrePerformanceEnabled=true;N2.save();N2Gossip.open(GameUI,'n2-matchmaker');});
  await page.locator('#m3153BackroomPerform').click();await page.locator('#m394Perform').click();
  await page.locator('input[name=program][value=anal_milk]').check();
  await page.locator('input[name=audience][value=guest]').check();
  assert(await page.locator('#m394Finish').isDisabled());
  await page.locator('#m394ConfirmFold').evaluate(d=>{d.open=true;}); // M3.218.8 fold
  for(const box of await page.locator('input[name=confirm]').all())await box.check();
  await page.locator('#m394Finish').click();assert.match(await page.locator('#m394Theatre').innerText(),/到账/);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>N2.openOwnProfile(GameUI));
  const score=page.locator('#m3154Pleasure');await score.locator('summary').click();
  assert.match(await score.innerText(),/总分.*6 条分类评分/s);
  assert.match(await score.innerText(),/按各分类记录次数加权/);
  assert(await score.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
