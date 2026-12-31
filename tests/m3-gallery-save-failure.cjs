'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8891/M3/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height,kind] of [[320,760,'marriages'],[390,844,'dating'],[844,390,'marriages'],[1280,900,'dating']]){
   const ctx=await browser.newContext({viewport:{width,height}}),main=await ctx.newPage();
   const errors=[];main.on('pageerror',e=>errors.push(e.message));
   await ctx.route('https://fonts.googleapis.com/**',r=>r.abort());
   await main.goto(base,{waitUntil:'domcontentloaded'});
   await main.evaluate(kind=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const pair=e.state.marriages[0];
    pair.male.age=32;pair.female.age=30;pair.female.job='裸模';
    pair.satisfaction=64;pair.affection=64;
    if(kind==='dating'){e.state.marriages=[];e.state.dating=[pair];}
    N2.select(GameUI,pair.female.id);N2.setEnergy(pair.female.id,100);
    const p=N2.profile(pair.female.id);p.personalBalance=10000;
    p.artFigureModelCount=2;
    p.artCommissions={'figure-oil':M3ArtGallery.recipe(pair.female,M3ArtGallery.services[1])};
    N2.save();
   },kind);
   const stale=await ctx.newPage();stale.on('pageerror',e=>errors.push(e.message));
   const slot=await main.evaluate(()=>sessionStorage.getItem('red_thread_agency_a5_active_slot'));
   await stale.addInitScript(slot=>sessionStorage.setItem('red_thread_agency_a5_active_slot',slot),slot);
   await stale.goto(base,{waitUntil:'domcontentloaded'});
   await main.evaluate(()=>{GameEngine.state.day++;if(!GameEngine.saveGame())throw new Error('Fixture save failed');});
   const snapshot=()=>main.evaluate(()=>localStorage.getItem(GameEngine.currentSaveKey()));
   const stats=page=>page.evaluate(()=>{
    const id=N2.selectedId(),p=N2.profile(id),partner=M3ArtGallery.currentPartner(GameEngine,id);
    return [p.personalBalance,p.energy,p.staminaReserve347??null,p.artFigureModelCount,partner.pair[partner.field],JSON.parse(JSON.stringify(p.artCommissions))];
   });
   const setup=async page=>{
    page.setDefaultTimeout(12000);
    await page.evaluate(()=>{Math.random=()=>0;});
    const btn=id=>page.locator('#n2StreetPanel [data-n2-street="'+id+'"]');
    await page.locator('#n2CommerceStreet').click();await btn('gallery').click();
    return btn;
   };
   for(const [page,failure] of [[stale,'conflict'],[main,'storage']]){
    const btn=await setup(page),before=await stats(page),persisted=await snapshot();
    await page.evaluate(failure=>{
     window.galleryFailures=[];
     addEventListener('m349-save-state',e=>{if(!e.detail.ok)window.galleryFailures.push(e.detail.reason);});
     if(failure==='storage'){
      window.originalSet=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
       if(this===localStorage&&key===GameEngine.currentSaveKey())throw new DOMException('quota','QuotaExceededError');
       return window.originalSet.call(this,key,value);
      };
     }
    },failure);
    // M3.114 (e28b268): no separate 确认付款 button; payment is attempted as soon as the work renders.
    await btn('buy-full-portrait').click();
    await page.locator('#m381CommissionStatus',{hasText:/存档未写入|已付款|无法生成/}).waitFor();
    assert.match(await page.locator('#m381CommissionStatus').innerText(),/存档未写入，未扣款/);
    assert.equal(await btn('art-download').isVisible(),false);
    assert.equal(await page.locator('#m381Commission img').isVisible(),true,'free preview stays visible');
    assert.deepEqual(await stats(page),before,'old order and wallet restored');
    await btn('art-view-close').click();
    assert.equal(await btn('view-full-portrait').count(),0);
    assert.equal(await btn('view-figure-oil').count(),1);
    await btn('figure-model').click();await btn('art-confirm').click();
    assert.match(await page.locator('#m380ArtStatus').innerText(),/存档未写入，本次未结算/);
    assert.deepEqual(await stats(page),before,'income, energy, history and forced partner reaction restored');
    assert.deepEqual(await page.evaluate(()=>window.galleryFailures),[failure,failure]);
    assert.equal(await snapshot(),persisted);
    if(failure==='storage'){
     await page.evaluate(()=>{Storage.prototype.setItem=window.originalSet;});
     await btn('art-confirm').click();
     await btn('buy-full-portrait').click();
     await btn('art-download').waitFor({state:'visible'});
     const after=await stats(page);
     assert.deepEqual(after.slice(0,5),[13500,60,null,3,58]);
     assert.deepEqual(Object.keys(after[5]).sort(),['figure-oil','full-portrait']);
     await page.reload({waitUntil:'domcontentloaded'});
     assert.deepEqual(await stats(page),after);
    }else{
     await btn('art-cancel').click();
     await stale.reload({waitUntil:'domcontentloaded'});
     assert.equal(await stale.evaluate(()=>GameEngine.state.day),await main.evaluate(()=>GameEngine.state.day));
     await stale.close();
    }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,kind,'stale tab and quota rollback, retry, persistence');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
