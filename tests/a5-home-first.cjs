'use strict';
// A5.48 个人首页：手机首屏有状态、下一步和分组跳转，按钮不被上下栏遮挡，点了去对的地方。
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[390,844],[320,760],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameEngine?.state&&window.N2Street&&window.N2);
  await page.evaluate(()=>{const e=GameEngine;window.LiveTelevision=null;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   e.state.members=[{...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'hm',name:'hm',age:30,job:'快递员',status:'single'}];
   N2.select(GameUI,'hm');GameUI.setTab('matchboard');});
  const home=page.locator('#pane-matchboard'),next=home.locator('.a5-next');
  const set=(energy,health)=>page.evaluate(([energy,health])=>{const p=N2.profile('hm');p.energy=energy;p.health174=health;GameUI.closeModal();GameUI.setTab('matchboard');GameUI.renderActiveTab();},[energy,health]);
  const clean=n=>({overall:100,parts:{},conditions:{},cleanliness:{overall:n,parts:{}}});
  // 下一步按紧急程度变化，并打开对应的地方
  for(const [energy,health,text,opens] of [[0,clean(100),/精力已耗尽/,'华佗诊所'],[80,{...clean(20),parts:{hands:0}},/1 项需要治疗/,'华佗诊所'],
    [80,clean(20),/去澡堂/,'东北澡堂子'],[20,clean(100),/去饭店/,'红星饭店'],[80,clean(100),/还没上班/,'']]){
   await set(energy,health);assert.match(await next.innerText(),text);await next.click();
   assert(await page.locator('#modalSheet').isVisible());
   if(opens)assert((await page.locator('#modalSheet').innerText()).includes(opens),opens);
  }
  await set(80,clean(100));
  for(const [i,shop] of ['红星饭店','华佗诊所','东北澡堂子'].entries()){
   await home.locator('.a5-today-meters button').nth(i).click();assert((await page.locator('#modalSheet').innerText()).includes(shop));await page.evaluate(()=>GameUI.closeModal());
  }
  // 首屏：从头看，状态卡和两位人物都在底栏之上
  if(width<1000){
   await page.locator('.desk-tabs [data-tab=matchboard]').click();await page.locator('.desk-tabs [data-tab=matchboard]').click();await page.waitForTimeout(400);
   const fit=await page.evaluate(()=>{const dock=document.querySelector('.desk-tabs').getBoundingClientRect().top,box=q=>document.querySelector('#pane-matchboard '+q).getBoundingClientRect(),bar=document.getElementById('a5MiniBar').getBoundingClientRect().bottom;
    return {top:box('.a5-today').top>=bar-1,jump:box('.a5-jump').bottom<=dock,
     tabs:[...document.querySelectorAll('.desk-tabs>button')].every(b=>b.scrollWidth<=b.clientWidth+1)};});
   assert.deepEqual(fit,{top:true,jump:true,tabs:true},width+'');
   if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'.png'});
  }
  for(const id of ['work','life','love','town','system']){
   await home.locator('[data-a5-jump='+id+']').click();await page.waitForTimeout(150);
   const r=await page.evaluate(id=>{const h=document.querySelector('.a5-hub-group.is-'+id+' h2').getBoundingClientRect(),bar=document.getElementById('a5MiniBar').getBoundingClientRect(),dock=document.querySelector('.desk-tabs');
    return h.top>=bar.bottom-1&&h.bottom<=(getComputedStyle(dock).position==='fixed'?dock.getBoundingClientRect().top:innerHeight);},id);
   assert(r,id+' visible at '+width);
  }
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'b.png'});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width<1000)assert.deepEqual(await home.locator('button').evaluateAll(bs=>bs.filter(b=>b.offsetParent&&b.offsetHeight<44).map(b=>b.innerText)),[]);
  assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS a5 home first screen');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
