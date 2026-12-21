'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   const {a,b}=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.satisfaction=m.compatibility=60;
    for(const p of [m.male,m.female]){p.age=30;p.trust=60;p.countyHouseholdPressure=false;}
    e.state.day=10;N2.select(GameUI,m.male.id);return {a:m.male.id,b:m.female.id};
   });
   const l=s=>page.locator(s), open=()=>page.evaluate(()=>M3PartnerInvites.open(GameUI));
   const read=()=>page.evaluate(()=>{const m=GameEngine.state.marriages[0];return {count:m.spouseIntimacyCount||0,status:m.m34PartnerInvite?.status||'',day:m.m34LastIntimacyDay||0,trust:m.male.trust,sat:m.satisfaction,compat:m.compatibility,actor:N2.actor().id};});
   const select=(day,id=a)=>page.evaluate(({day,id})=>{GameEngine.state.day=day;N2.select(GameUI,id);N2.save();},{day,id});
   const choose=(k,x)=>l('[name=party'+k+'][value='+x+']').check();
   const submit=()=>l('#m352InPerson [type=submit]').click();
   const same=k=>l('[data-m352-inperson='+k+']').click();
   const act=(action,kind='',option='')=>page.evaluate(({action,kind,option})=>M3PartnerInvites.act(action,kind,option),{action,kind,option});
   await open();await same('closeness');assert.equal(await l('#m352InPerson :checked').count(),0);
   assert(await l('#m352InPerson').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   await choose(0,'yes');await submit();assert.equal(await l('#m352InPerson').count(),1);
   await choose(1,'no');await submit();assert.equal((await read()).status,'');assert.equal((await read()).count,0);
   await same('closeness');await choose(0,'yes');await choose(1,'yes');
   await page.evaluate(()=>{GameEngine.state.marriages[0].female.privateDailyIntimacyPreference=false;});
   await submit();assert.match(await l('#m352Status').innerText(),/不同意/);assert.equal((await read()).count,0);
   await page.evaluate(()=>{GameEngine.state.marriages[0].female.privateDailyIntimacyPreference=true;});
   await submit();assert.deepEqual(await read(),{count:1,status:'done',day:10,trust:60,sat:60,compat:60,actor:a});
   assert.equal(await l('[data-m352-inperson=closeness]').isEnabled(),true);
   await select(11);assert(await act('send','closeness').then(x=>x.ok));await select(11,b);await open();
   await l('[name=m352CounterOuting][value=revisit]').check();await l('[data-m34-act=counter][data-m34-kind=outing]').click();
   assert.equal((await read()).count,1);assert.equal((await read()).compat,60);
   await same('pending');await choose(0,'yes');await choose(1,'yes');await submit();
   assert.deepEqual(await read(),{count:1,status:'done',day:10,trust:60,sat:60,compat:63,actor:b});
   await select(12);await open();assert.match(await l('#m352OutingQuote').innerText(),/第 18 天/);
   await same('outing');await choose(0,'yes');await choose(1,'yes');await submit();
   assert.equal((await read()).trust,60);assert.equal((await read()).count,1);
   await select(13);assert((await act('send','closeness')).ok);await select(13,b);await open();
   await l('#m352DeclineNote').selectOption('rest');await l('[data-m34-act=decline]').click();
   await page.reload({waitUntil:'domcontentloaded'});await open();
   assert.match(await l('#m34PartnerInvite').textContent(),/我今天想休息/);
   assert.equal((await read()).count,1);assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'no defaults, refusal, stale consent, same-screen once, alternate date, reward interval, private note');
   await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
