'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9480/',{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),
      id:'bath-demo',name:'澡堂测试',age:31,gender:'F',status:'single',n2TalkPreference:true};
    const familiar={...a,id:'bath-friend',name:'汤池熟人',gender:'M',age:45},unknown={...a,id:'bath-new',name:'初见客',gender:'M',age:50};
    e.state.members=[a,familiar,unknown];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    N2.select(GameUI,a.id);N2.recognize(familiar);
    const profile=N2.profile(a.id);
    profile.health174={overall:62,parts:{pelvis:0},cleanliness:{overall:47,parts:{hands:12,pelvis:3}},
      conditions:{stage_pelvic_injury:true}};
    N2.setEnergy(a.id,77);N2.profile(a.id).personalBalance=100;N2.save();
    document.querySelector('#n2CommerceStreet').click();
   });
   const store=p.locator('[data-n2-street=bathhouse]');assert.match(await store.innerText(),/东北澡堂子/);
   assert.ok(await store.locator('canvas').evaluate(c=>{
     const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
     return data[3]>0&&SceneArt.getBakedScene('n2_shopping').width>=1792;
   }));
   await store.click();
   const button=key=>p.locator('[data-n2-street='+key+']');
   assert.match(await button('bath-cafe').innerText(),/活动与保养/);
   await button('bath-cafe').click();assert.match(await p.locator('#m3188CafeTitle').textContent(),/二楼小馆/);
   await p.locator('#m3188CafeBack').click();
   await button('bath-master').click();assert.match(await p.locator('#m3181BathMaster').innerText(),/搓澡师傅/);
   await p.waitForFunction(()=>document.querySelector('#m3181BathMaster img')?.naturalWidth===280);
   await p.evaluate(()=>{window._bathOldRandom=Math.random;Math.random=()=>0;});
   await button('bath-pool').click();
   await p.evaluate(()=>{Math.random=window._bathOldRandom;});
   const guests=p.locator('[data-m3181-guest]'),poolCount=await guests.count();
   assert.equal(poolCount,2);
   assert.equal(await p.locator('[data-m3181-guest][data-familiar=yes]').count(),1);
   assert.equal(await p.locator('[data-m3181-guest][data-familiar=no]').count(),1);
   const guestIds=()=>guests.evaluateAll(list=>list.map(el=>el.dataset.m3181Guest));
   const visit=await guestIds();
   await p.locator('[data-m3181-guest="bath-friend"] button').click();
   await button('bath-topic-daily').click();
   assert.match(await p.locator('#m3186BathGuest').innerText(),/熟悉度/);
   await button('back').click();
   assert.deepEqual(await guestIds(),visit);
   await p.locator('[data-m3181-guest="bath-new"] button').click();
   assert.match(await p.locator('#m3186BathGuest').innerText(),/生面孔/);
   await button('bath-topic-hometown').click();
   assert.match(await p.locator('#m3186BathGuest').innerText(),/初见客/);
   await button('back').click();
   assert.deepEqual(await guestIds(),visit);

   const wash=p.locator('[data-n2-street=bath-wash]');assert.equal(await wash.count(),1);
   assert.match(await p.locator('#n2StreetPanel').innerText(),/47\/100/);
   const get=()=>p.evaluate(()=>{
    const id=N2.actor().id,h=M3174ProfileHealth.read(GameEngine,id),raw=N2.profile(id).health174;
    return [h.overall,h.overallCleanliness,h.parts.find(x=>x.id==='pelvis').value,
      h.parts.find(x=>x.id==='hands').cleanliness,N2.getEnergy(id),Boolean(raw.conditions.stage_pelvic_injury),N2.balance(id,'personal')];
   });
   const before=await get();await wash.click();
   assert.deepEqual(await get(),[62,97,0,62,77,true,before.at(-1)]);
   assert.equal(await wash.count(),0);
   assert.equal(await guests.count(),poolCount);
   await button('back').click();
   await p.evaluate(()=>{window._bathOldRandom=Math.random;let first=true;Math.random=()=>{if(first){first=false;return .999999;}return window._bathOldRandom();};});
   await button('bath-pool').click();
   await p.evaluate(()=>{Math.random=window._bathOldRandom;});
   assert.equal(await guests.count(),10);
   assert.equal(await p.evaluate(()=>GameEngine.state.members.length),3);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await button('back').click();
   assert.match(await p.locator('#n2StreetPanel').innerText(),/今天已冲洗/);
   await button('bath-master').click();
   const scrub=p.locator('#m3183BathScrub'),pay=scrub.getByRole('button',{name:'付费清洁'});
   assert(await scrub.locator('[value=head]').isDisabled());
   assert(await pay.isDisabled());
   await scrub.locator('[value=hands]').check();
   await scrub.locator('[value=pelvis]').check();
   assert.match(await scrub.locator('[role=status]').innerText(),/2 处 · 合计 ¥60/);
   await p.evaluate(()=>{window.bathRealSave=N2.save;N2.save=()=>false;});
   await pay.click();
   assert.deepEqual(await get(),[62,97,0,62,77,true,before.at(-1)]);
   assert.match(await scrub.locator('[role=status]').innerText(),/未扣款/);
   await p.evaluate(()=>{N2.save=window.bathRealSave;});
   await pay.click();
   const paid=[62,97,0,100,77,true,before.at(-1)-60];
   assert.deepEqual(await get(),paid);
   assert.equal(await p.evaluate(()=>M3174ProfileHealth.read(GameEngine,N2.actor().id).parts.find(x=>x.id==='pelvis').cleanliness),100);
   assert.match(await p.locator('#n2StreetFeedback').textContent(),/已清洁 2 处/);
   assert(await pay.isDisabled());
   await p.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await get(),paid);
   assert.equal(await p.evaluate(()=>M3174ProfileHealth.freeBathUsed(GameEngine,N2.actor().id)),true);
   await p.evaluate(()=>{GameEngine.state.day++;N2Street.openShop(GameUI,'bathhouse');});
   assert(await wash.isVisible());
   await wash.click();
   assert.deepEqual(await get(),[62,100,0,100,77,true,before.at(-1)-60]);
   await p.evaluate(()=>{N2Street.openShop(GameUI,'clinic');});
   assert(await button('pelvic-repair').isDisabled());
   const publicCash=await p.evaluate(()=>{
     const a=N2.actor(),profile=N2.profile(a.id);
     // Zero requires a multi-day course. Exercise ordinary repair at a nonzero score.
     profile.health174.parts.pelvis=35;
     profile.personalBalance=250;profile.walletSource='shared';
     profile.health174.parts.hands=37;
     profile.health174.cleanliness.parts.pelvis=33;
     profile.health174.conditions.keep=true;
     N2Street.openShop(GameUI,'clinic');
     return GameEngine.state.money;
   });
   await p.evaluate(()=>{window.bathRealSave=N2.save;N2.save=()=>false;});
   await button('pelvic-repair').click();
   assert.match(await p.locator('#n2StreetFeedback').innerText(),/未扣款/);
   assert.equal(await p.evaluate(()=>M3174ProfileHealth.pelvicScore(GameEngine,N2.actor().id)),35);
   assert.equal(await p.evaluate(()=>N2.balance(N2.actor().id,'personal')),250);
   await p.evaluate(()=>{N2.save=window.bathRealSave;});
   await button('pelvic-repair').click();
   assert.match(await p.locator('#n2StreetFeedback').innerText(),/¥200/);
   assert(await button('pelvic-repair').isDisabled());
   assert.deepEqual(await get(),[62,100,60,100,77,false,50]);
   assert.deepEqual(await p.evaluate(()=>{
     const h=N2.profile(N2.actor().id).health174;return [h.parts.hands,h.cleanliness.parts.pelvis,h.conditions.keep,GameEngine.state.money];
   }),[37,33,true,publicCash]);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS bathhouse storefront, washing, persistence and no health changes',width,height);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
