'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'m3201-test',name:'测试角色',age:30,status:'single',orientation:'hetero',privateDailyIntimacyPreference:true,privateCompanionIntimacyPreference:true,n2HotelPreference:true,countyHouseholdPressure:false};
   Object.assign(e.state,{members:[a],marriages:[],dating:[],friends:[]});
   N2.select(GameUI,a.id);const p=N2.profile(a.id);
   p.personalBalance=500;N2.setEnergy(a.id,80);p.health174={overall:85,parts:{mouth:11},cleanliness:{overall:40,parts:{mouth:52,feet:68,hands:25,chest:70,head:30,pelvis:30,anus:30}}};
   N2.save();window.scrubSave=N2.save;
   window.scrubCalls=[];
   window.confirm=message=>{scrubCalls.push(message);throw Error('native prompt must not be called');};
   window.scrubRoll=(values,answer)=>{window.scrubAnswer=answer;let i=0;Math.random=()=>values[i++]??.99;};
   N2Street.openShop(GameUI,'bathhouse');
  });
  const scrub=page.locator('#m3183BathScrub'),pay=scrub.getByRole('button',{name:'付费清洁'}),
    request=page.locator('#m3202ScrubRequest'),receipt=page.locator('#m3202ScrubReceipt'),
    accept=request.getByRole('button',{name:'同意并继续'}),decline=request.getByRole('button',{name:'拒绝并取消'});
  await page.locator('[data-n2-street=bath-master]').click();
  const get=()=>page.evaluate(()=>{
   const e=GameEngine,a=N2.actor(),h=M3174ProfileHealth.read(e,a.id);
   const row=e.state.m36Experience?.['p:'+a.id]?.details386;
   return {wallet:N2.balance(a.id,'personal'),energy:N2.getEnergy(a.id),overall:h.overall,clean:h.overallCleanliness,
      mouth:h.parts.find(p=>p.id==='mouth').cleanliness,hands:h.parts.find(p=>p.id==='hands').cleanliness,
      head:h.parts.find(p=>p.id==='head').cleanliness,acts:Number(row?.acts?.oral||0),worker:Object.hasOwn(e.state.m36Experience||{},'p:bath-attendant-m3186')};
  });
  await scrub.locator('[value=head]').check();
  await page.evaluate(()=>scrubRoll([0],false));await pay.click();
  assert.equal(await page.evaluate(()=>scrubCalls.length),0);
  assert.equal((await get()).head,100);
  assert.match(await receipt.innerText(),/收入\s*¥0/);
  assert.match(await receipt.innerText(),/支出\s*¥30/);
  assert.match(await receipt.innerText(),/头部整洁度\s*\+70/);
  assert(await receipt.evaluate(el=>el.matches(':modal')));
  await receipt.getByRole('button',{name:'完成'}).click();
  assert(await receipt.isHidden());
  await scrub.locator('[value=hands]').check();
  await page.evaluate(()=>scrubRoll([.34999,0],false));await pay.click();
  assert.match(await request.locator('[data-scrub-detail]').innerText(),/手/);
  const beforeEscape=await get();
  assert(await request.evaluate(el=>el.matches(':modal')));
  await page.keyboard.press('Escape');
  assert(await request.isHidden());assert(await scrub.isVisible());
  assert.deepEqual(await get(),beforeEscape);
  await scrub.locator('[value=mouth]').check();
  const before=await get();
  await page.evaluate(()=>scrubRoll([.34999,0],false));await pay.click();
  assert(await request.isVisible());assert(await pay.isHidden());assert.deepEqual(await get(),before);
  assert.match(await request.innerText(),/口.*健康度提醒/s);
  await decline.click();assert(await request.isHidden());
  assert.match(await scrub.locator('[role=status]').textContent(),/已拒绝/);
  assert.deepEqual(await get(),before);

  await page.evaluate(()=>{N2.save=()=>false;scrubRoll([.34999,0],true);});
  await pay.click();await accept.click();
  assert.match(await scrub.locator('[role=status]').textContent(),/存档未写入/);
  assert.deepEqual(await get(),before);
  await page.evaluate(()=>{N2.save=scrubSave;scrubRoll([.34999,0],true);});
  await pay.click();await accept.click();
  assert(await receipt.isVisible());assert(await receipt.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const rendered=await receipt.innerText();
  assert.match(rendered,/收入\s*¥0[\s\S]*支出\s*¥60[\s\S]*精力\s*−/);
  assert.match(rendered,/个人健康度\s*−[\s\S]*口部健康度\s*−[\s\S]*个人整洁度\s*无变化[\s\S]*手部整洁度\s*\+75/);
  const after=await get();
  assert.equal(after.acts,1);assert.equal(after.mouth,100);
  assert.equal(after.clean,before.clean);assert.equal(after.hands,100);
  assert.equal(after.wallet,before.wallet-60);assert(after.overall<before.overall&&after.energy<before.energy);
  assert.equal(after.worker,false);
  await page.keyboard.press('Escape');
  assert(await receipt.isHidden());assert(await scrub.isVisible());
  const distribution=await page.evaluate(()=>{
    const e=GameEngine,id=N2.actor().id;
    const d=M386ExperienceDetails.ageDistribution(e,id);
    const holder=document.createElement('div');
    holder.innerHTML=M386ExperienceDetails.statsMarkup(e,id,d.total);
    const block=holder.querySelector('#m3202AgeDistribution');
    document.querySelector('#n2StreetPanel').append(block);
    const result={text:block.textContent,fits:block.scrollWidth<=block.clientWidth+1};
    block.remove();return result;
  });
  assert.match(distribution.text,/55–64 岁1 人 · 100\.0%/);
  assert(distribution.fits);
  await scrub.locator('[value=feet]').check();
  const calls=await page.evaluate(()=>scrubCalls.length);
  await page.evaluate(()=>scrubRoll([.35],false));await pay.click();
  assert.equal(await page.evaluate(()=>scrubCalls.length),calls);
  assert.equal((await get()).acts,1);
  await receipt.getByRole('button',{name:'完成'}).click();
  await scrub.locator('[value=pelvis]').check();
  await scrub.locator('[value=chest]').check();
  const highBefore=await get();
  await page.evaluate(()=>scrubRoll([.79999,.75],false));await pay.click();
  assert.match(await request.locator('[data-scrub-detail]').innerText(),/阴/);await decline.click();
  await page.evaluate(()=>scrubRoll([.79999,0],false));await pay.click();
  assert.match(await request.locator('[data-scrub-detail]').innerText(),/胸/);await decline.click();
  assert.deepEqual(await get(),highBefore);
  const highCalls=await page.evaluate(()=>scrubCalls.length);
  await page.evaluate(()=>scrubRoll([.80],false));await pay.click();
  assert.equal(await page.evaluate(()=>scrubCalls.length),highCalls);
  assert.equal((await get()).wallet,highBefore.wallet-60);
  await receipt.getByRole('button',{name:'完成'}).click();
  await scrub.locator('[value=anus]').check();
  await page.evaluate(()=>scrubRoll([.55,.26],false));await pay.click();
  assert.match(await request.locator('[data-scrub-detail]').innerText(),/肛/);
  await page.evaluate(()=>{N2.setEnergy(N2.actor().id,20);});
  await accept.click();
  assert.match(await scrub.locator('[role=status]').textContent(),/状态已变化/);
  assert.equal(await page.evaluate(()=>scrubCalls.length),0);
  assert.equal((await get()).acts,1);
  const beforeRefresh=await get();
  await page.evaluate(()=>scrubRoll([0],false));
  await page.locator('[data-n2-street=bath-pool]').click();
  const guest=page.locator('[data-bath-guest]');
  assert.equal(await guest.count(),2);
  await page.evaluate(()=>scrubRoll([.8],false));
  const refresh=page.getByRole('button',{name:'刷新人物'});
  await refresh.click();
  assert.equal(await guest.count(),9);
  assert(await refresh.evaluate(el=>el===document.activeElement));
  assert.deepEqual(await get(),beforeRefresh);
  await guest.first().click();
  assert(await page.locator('#m3186BathGuest').isVisible());
  await page.getByRole('button',{name:'返回大汤池子'}).click();
  assert.equal(await guest.count(),9);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS scrub: selected parts only, no cleanliness cost, threshold, refusal, rollback and one record',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
