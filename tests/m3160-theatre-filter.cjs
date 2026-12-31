'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9484/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'stage-owner',name:'舞台测试',age:30,job:'失足妇女',status:'single'};
   e.state.members=[a];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);N2.profile(a.id).theatrePrograms395=['cactus','anal_milk'];N2.save();
   N2.settings(GameUI);
  });
  const summary=page.locator('.m3119-theatre-settings > details:first-child > summary');
  const panel=page.locator('#m395TheatrePreferences'),choice=panel.locator('[data-m395-program]');
  const counts=()=>panel.locator('[data-m3160-theatre-count]').innerText();
  const pick=(k)=>panel.locator('[data-m3160-theatre-filter="'+k+'"]').click();
  const all=panel.getByRole('button',{name:'全选',exact:true}),none=panel.getByRole('button',{name:'清空',exact:true});
  const read=()=>page.evaluate(()=>N2.profile(N2.actor().id).theatrePrograms395);
  await summary.click();
  assert.equal(await choice.filter({visible:true}).count(),60); // 60 programs since A5
  assert.equal(await counts(),'已选 26 / 60'); // park programs (12, opt-out) join backroom 1 + nightclub 1 + industrial 12
  await pick('backroom');
  assert.equal(await choice.filter({visible:true}).count(),12);
  assert.equal(await counts(),'已选 1 / 12');
  await all.click();assert.equal(await counts(),'已选 12 / 12');assert(await all.isDisabled());
  assert.deepEqual((await read()).filter(k=>!k.startsWith('anal_')),['cactus']);
  await pick('nightclub');
  assert.equal(await choice.filter({visible:true}).count(),12);
  assert.equal(await counts(),'已选 1 / 12');
  const before=await read();
  await page.evaluate(()=>{window._qaBeforeSave=N2.save;N2.save=()=>false;});
  await all.click();assert.match(await panel.locator('#m395TheatrePrefStatus').innerText(),/恢复原设置/);
  assert.equal(await counts(),'已选 1 / 12');assert.deepEqual(await read(),before);
  await page.evaluate(()=>{N2.save=window._qaBeforeSave;});
  await none.click();assert.equal(await counts(),'已选 0 / 12');
  assert.equal((await read()).length,12);assert((await read()).every(k=>k.startsWith('anal_')));
  await pick('all');assert.equal(await counts(),'已选 36 / 60');
  await pick('industrial');
  assert.equal(await panel.locator('[data-m3160-theatre-filter=industrial]').textContent(),'工厂');
  assert.equal(await choice.filter({visible:true}).count(),12);
  assert.equal(await counts(),'已选 12 / 12');
  await none.click();assert.equal(await counts(),'已选 0 / 12');
  assert.equal((await read()).length,12);
  const single=panel.locator('[data-m395-program=crew_site]');
  await single.check();
  assert.deepEqual(await page.evaluate(()=>N2.profile(N2.actor().id).theatreProgramsIndustrial175),['crew_site']);
  assert.equal(await summary.evaluate(e=>getComputedStyle(e,'::before').content),'none');
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal((await read()).length,12);assert((await read()).every(k=>k.startsWith('anal_')));
  assert.deepEqual(await page.evaluate(()=>N2.profile(N2.actor().id).theatreProgramsIndustrial175),['crew_site']);
  await page.evaluate(()=>{
    N2.profile(N2.actor().id).theatrePerformanceEnabled=true;
    N2Town.travel('industrial');M3169IndustryStage.open(GameUI,null,'perform');
  });
  assert.equal(await page.locator('[data-m3170-program]').count(),1);
  assert.equal(await page.locator('[data-m3170-program]').getAttribute('value'),'crew_site');
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
