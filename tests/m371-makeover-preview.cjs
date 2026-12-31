'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try {
  for (const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]) {
   const p=await browser.newPage({viewport:{width,height}});
   p.setDefaultTimeout(12000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   const disputed='f_m367_copper_mist',addon='f_m369_seven_copper';
   let copperRequests=0,releaseCopper, gated=false;
   const gate=new Promise(resolve=>{releaseCopper=resolve;});
   await p.route('**/retro67-copper.webp?*',async r=>{
     if(++copperRequests===1)return r.abort();
     gated=true;await gate;return r.continue();
   });
   await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    GameEngine.enterSandbox('fresh');
    const a={...GameEngine.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),id:'m371',gender:'F',age:26,status:'single',isForeign:false,
      look:{templateId:'f_refined_snob',_v2Resolved:true,_manualLocked:true}};
    GameEngine.state.members=[a];GameEngine.state.friends=[];GameEngine.state.dating=[];GameEngine.state.marriages=[];
    N2.select(GameUI,a.id);N2.setWalletMode(a.id,'personal');N2.profile(a.id).personalBalance=65000;N2.save();
    N2Street.openShop(GameUI,'beauty');
   });
   const btn=k=>p.locator('[data-n2-street="'+k+'"]'),sel=p.locator('#m370LookChoice'),box=p.locator('#m370LookPreview');
   const snap=()=>p.evaluate(()=>[N2.balance('m371','personal'),N2.actor().look.templateId,M3Body.history('m371').length]);
   const before=await snap();
   await btn('beauty-koreanMakeover').click();await sel.selectOption(disputed);
   // A5.177 (portrait retry): a failed atlas is retried automatically, so the second request starts without a 重试加载 click.
   for(let i=0;!gated&&i<200;i++)await new Promise(r=>setTimeout(r,20));
   assert.equal(await box.locator('img').count(),0);
   assert(await btn('beauty-confirm').isDisabled());assert.deepEqual(await snap(),before);
   assert.equal(await p.evaluate(key=>M3Beauty.buy('m371','koreanMakeover','personal',{before:'f_refined_snob',templateId:key}).ok,disputed),false);
   assert.deepEqual(await snap(),before);
   assert(gated);assert(await btn('beauty-confirm').isDisabled());
   const img=key=>box.locator('img[data-makeover-template="'+key+'"]');
   await sel.selectOption(addon);await img(addon).waitFor();
   const first=await img(addon).getAttribute('src');assert.match(first,/^data:image\/jpeg/);
   await sel.selectOption('f_m369_seven_sage');await img('f_m369_seven_sage').waitFor();
   const second=await img('f_m369_seven_sage').getAttribute('src');assert.notEqual(first,second);
   releaseCopper();
   for(let i=0;i<30;i++){const ready=await p.evaluate(id=>PortraitEngine.exactPortraitReady({...N2.actor(),look:{templateId:id,_v2Resolved:true}},id),disputed);if(ready)break;await new Promise(r=>setTimeout(r,50));}
   assert.equal(await img(disputed).count(),0);
   assert.equal(await img('f_m369_seven_sage').getAttribute('src'),second);
   await sel.selectOption(disputed);await img(disputed).waitFor();
   const third=await img(disputed).getAttribute('src');assert.match(third,/^data:image\/jpeg/);assert.notEqual(second,third);assert.notEqual(first,third);
   const known=await p.evaluate(id=>M3Beauty.loadMakeoverArt(N2.actor(),id),disputed);assert.equal(third,known);
   await btn('beauty-confirm').click();assert.deepEqual(await snap(),[45000,disputed,1]);
   await p.reload({waitUntil:'domcontentloaded'});assert.deepEqual(await snap(),[45000,disputed,1]);assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'bad atlas blocked purchase, retry, stale image rejected, distinct photos and saved selected ID');
   await p.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
