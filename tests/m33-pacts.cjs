'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9303',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');CountyChronicle.sandboxStory(e,'family');
    const [m,n]=e.state.marriages;
    for(const family of [m,n]){family.satisfaction=60;family.compatibility=60;for(const who of [family.male,family.female]){who.age=31;who.trust=60;}}
    N2.select(GameUI,m.male.id);e.state.day=1;N2.save();return {m:m.id,a:m.male.id,z:n.male.id};
   });
   const hub=p.locator('#m3Marriage'),pact=p.locator('#m33Pact');
   const fromHome=()=>p.locator('#m3FamilyMarriage').click(), fromDesk=()=>p.locator('[data-m3-marriage]').click();
   const doHouse=key=>p.locator('[data-n2-together='+key+']').click();
   await fromDesk(); await hub.locator('#m3MarriageFamily').click();await doHouse('noodles');await fromHome();
   await pact.locator('[data-m33-kind=home]').click();assert.match(await pact.innerText(),/0\/2/);
   assert(await pact.locator('[data-m33-pact=claim]').isDisabled());
   const changeDay=async day=>{
    await p.evaluate(d=>{GameEngine.state.day=d;N2.save();},day);
    await p.reload({waitUntil:'domcontentloaded'});await fromDesk();
   };
   await changeDay(2);await pact.locator('#m33PactHome').click();await doHouse('garden');await fromHome();
   assert.match(await pact.innerText(),/1\/2/);
   await changeDay(3);await pact.locator('#m33PactHome').click();await doHouse('noodles');await fromHome();
   assert.match(await pact.innerText(),/2\/2/);await pact.locator('[data-m33-pact=claim]').click();
   assert.match(await pact.innerText(),/两人的相册 · 1 段回忆/);
   assert.equal(await p.evaluate(()=>M3Marriage.pactAct('claim').ok),false);
   assert.deepEqual(await p.evaluate(mid=>GameEngine.state.marriages.find(x=>x.id===mid).m3PactMemories,ids.m),[{kind:'home',day:3}]);
   await p.evaluate(({a,z})=>{N2.select(GameUI,z);if(GameEngine.state.marriages.find(x=>[x.male.id,x.female.id].includes(z)).m3Pact)throw Error('Another household saw the pact');N2.select(GameUI,a);},ids);
   await changeDay(8);await pact.locator('[data-m33-kind=time]').click();
   await pact.locator('#m33PactHome').click();await doHouse('album');await fromHome();
   await changeDay(9);await pact.locator('#m33PactHome').click();await doHouse('cards');await fromHome();
   await pact.locator('[data-m33-pact=claim]').click();
   assert.match(await hub.locator('#m3MarriageFeedback').innerText(),/契合度 \+4/);
   await changeDay(15);await pact.locator('[data-m33-kind=home]').click();
   await pact.locator('#m33PactPause').click();
   await pact.locator('[data-m33-pact=stop]').click();
   assert.match(await pact.innerText(),/已暂停/);
   assert.equal(await p.evaluate(()=>M3Marriage.pactAct('start','time').ok),false);
   await changeDay(22);await pact.locator('[data-m33-kind=home]').click();
   await changeDay(29);assert.match(await pact.innerText(),/本期结束，未回顾/);
   assert(await pact.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'actual family activities, no retro-credit, both routes, reload, cooldown, expiry and household isolation');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
