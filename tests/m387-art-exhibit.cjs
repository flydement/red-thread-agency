'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<500,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  // Three catalog works load from the Met's image API; serve a local stand-in so the test does not need the network.
  await page.route('https://collectionapi.metmuseum.org/**',r=>r.fulfill({path:'assets/gallery/cabanel-birth-of-venus-1875.jpg',contentType:'image/jpeg'}));
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9471/M3/',{waitUntil:'domcontentloaded'});
  const id=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const p=e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true});
    Object.assign(p,{id:'exhibit-owner',age:29,status:'single'});
    e.state.members=[p];e.state.friends=[];e.state.marriages=[];e.state.dating=[];
    N2.select(GameUI,p.id);N2.profile(p.id).personalBalance=1600;N2.setEnergy(p.id,73);N2.save();
    N2Street.openShop(GameUI,'gallery');return p.id;
  });
  const stage=()=>page.locator('.m387-exhibit-track');
  const btn=id=>page.locator('[data-n2-street='+id+']');
  const current=()=>page.evaluate(id=>{const p=N2.profile(id);return {wallet:p.personalBalance,energy:p.energy,agency:GameEngine.state.money,
    visits:p.m387ExhibitTour||[],jobs:p.artFigureModelCount||0}} ,id);
  const start=await current();
  assert.equal(await page.locator('#n2StreetTitle').innerText(),'临江艺术馆');
  await btn('exhibit-buy').click();
  assert.match(await page.locator('#n2StreetPanel').innerText(),/支付 ¥500/);
  await btn('back').click();assert.deepEqual(await current(),start);
  await btn('exhibit-buy').click();
  await page.evaluate(()=>{window.originalGallerySave=N2.save;N2.save=()=>false;});
  await btn('exhibit-confirm').click();
  assert.match(await page.locator('#m387TicketFeedback').innerText(),/未扣款/);
  assert.deepEqual(await current(),start);
  await page.evaluate(()=>{N2.save=window.originalGallerySave;});
  await btn('exhibit-confirm').click();
  const tour=await current();
  assert.deepEqual({...tour,visits:[],wallet:start.wallet},start);
  assert.equal(tour.wallet,1100);
  assert.equal(tour.visits.length,10);
  assert.equal(new Set(tour.visits).size,10);
  assert.deepEqual(await stage().locator('.m387-exhibit-tag').allTextContents().then(a=>
    a.reduce((out,k)=>(out[k]=(out[k]||0)+1,out),{})),{'人体油画':4,'人体摄影':3,'人体雕塑':3});
  assert.equal(await page.locator('#n2StreetPanel [download], #n2StreetPanel [data-n2-street=art-download]').count(),0);
  assert.equal(await page.locator('#n2StreetPanel').evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
  assert.equal(await stage().locator('img').first().evaluate(e=>e.draggable),false);
  const progress=()=>page.locator('.m387-exhibit-progress');
  await stage().locator('img').first().evaluate(e=>e.decode());
  if(width===390){
    const cdp=await page.context().newCDPSession(page);
    await stage().scrollIntoViewIfNeeded();
    const image=await stage().locator('.m387-exhibit-frame').first().boundingBox();
    const y=Math.min(height-100,image.y+image.height*.5),x=image.x+image.width*.84;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=12;i++){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-image.width*.7*i/12,y}]});
      await page.waitForTimeout(17);
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else await page.locator('[data-exhibit-next]').click();
  await page.waitForFunction(()=>document.querySelector('.m387-exhibit-progress').textContent==='2 / 10');
  await stage().focus();await stage().press('End');
  assert.equal(await progress().innerText(),'10 / 10');
  assert(await page.locator('[data-exhibit-next]').isDisabled());
  await stage().locator('img').last().evaluate(e=>e.decode());
  await stage().press('Home');assert.equal(await progress().innerText(),'1 / 10');
  await btn('back').click();await btn('exhibit-resume').click();assert.deepEqual(await current(),tour);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>N2Street.openShop(GameUI,'gallery'));
  await btn('exhibit-resume').click();assert.deepEqual(await current(),tour);
  await btn('back').click();await btn('exhibit-buy').click();await btn('exhibit-confirm').click();
  const next=await current();
  assert.equal(next.wallet,600);
  assert.notDeepEqual([...next.visits].sort(),[...tour.visits].sort());
  assert.equal(await stage().locator('.m387-exhibit-piece').count(),10);
  // M3.114 (e28b268) limits halls to adult-female subjects; the mix always includes the one modern photo (source + license links).
  assert(await stage().locator('.m387-exhibit-piece a').count()>=2);
  await btn('back').click();
  await btn('exhibit-buy').click();await page.locator('input[name=m391Hall][value=photo]').check();await btn('exhibit-confirm').click();
  assert.match(await page.locator('#n2StreetTitle').innerText(),/人体摄影厅/);
  assert.equal((await current()).wallet,100);
  const photoCount=await page.evaluate(()=>M387ArtExhibit.countFor('photo'));
  assert(photoCount>=1&&photoCount<=10);
  assert.equal(await stage().locator('.m387-exhibit-piece').count(),photoCount);
  assert((await stage().locator('.m387-exhibit-tag').allTextContents()).every(x=>x==='人体摄影'));
  assert(await stage().locator('a').count()>=2);
  await btn('back').click();await btn('exhibit-resume').click();
  assert.match(await page.locator('#n2StreetTitle').innerText(),/人体摄影厅/);
  await btn('back').click();
  await page.evaluate(id=>{N2.profile(id).personalBalance=499;N2Street.openShop(GameUI,'gallery');},id);
  await btn('exhibit-buy').click();assert(await btn('exhibit-confirm').isDisabled());
  assert.match(await page.locator('#m387TicketFeedback').innerText(),/余额不足/);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'personal payment/rollback, unique 10, three media, swipe/buttons/keyboard, no download, resume and new draw');
  await page.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
