'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];
 page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://fonts.googleapis.com/**',r=>r.abort());
 await page.goto((process.env.BASE_URL||'http://127.0.0.1:9324')+'/M3/',{waitUntil:'domcontentloaded'});
 const actor=await page.evaluate(()=>{
  const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
  const p={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),age:32,status:'single'};
  e.state.members=[p];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
  N2.select(GameUI,p.id);N2.profile(p.id).personalBalance=10000;N2.save();
  document.querySelector('#n2CommerceStreet').click();return p.id;
 });
 const btn=id=>page.locator('[data-n2-street='+id+']');
 const byArt=page.locator('[data-catalog-art]:not([data-catalog-art$="-stockings"]) img');
 await btn('clothing').click();
 await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('[data-catalog-art]:not([data-catalog-art$="-stockings"]) img')];return imgs.length===22&&imgs.every(i=>i.complete&&i.naturalWidth>0&&i.naturalHeight>0);});
 assert.equal(await byArt.evaluateAll(imgs=>new Set(imgs.map(i=>i.src)).size),22);
 const styleCheck=await page.locator('.m314-product img').evaluateAll(imgs=>{
  const style=i=>{const s=getComputedStyle(i);return [i.getBoundingClientRect().width,i.getBoundingClientRect().height,s.backgroundColor,s.padding,s.objectFit].join(',');};
  return {same:new Set(imgs.map(style)).size===1,allSvg:imgs.every(i=>i.getAttribute('src').startsWith('data:image/svg+xml;'))};
 });
 assert.deepEqual(styleCheck,{same:true,allSvg:true});
 const shop=page.locator('#n2StreetPanel');
 assert(await shop.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
 await shop.locator('#m322ShopType').selectOption('consumable');
 await shop.locator('#m321ShopKind').selectOption('daily');
 assert.equal(await byArt.count(),9);
 await btn('buy-m322_hand-cream').click();
 assert(await shop.locator('.m322-shop-preview img').isVisible());
 assert.match(decodeURIComponent(await shop.locator('.m322-shop-preview img').getAttribute('src')),/data-product="hand-cream"/);
 await btn('clothing-confirm').click();
 await shop.locator('#m321ShopKind').selectOption('adult');
 assert.equal(await byArt.count(),5);
 await btn('buy-m322_personal-gel').click();await btn('clothing-confirm').click();
 await shop.locator('#m322ShopType').selectOption('equipment');
 assert.equal(await byArt.count(),8);
 await btn('buy-m322_eye-mask').click();await btn('clothing-confirm').click();
 await btn('clothing-body').click();
 const body=page.locator('#m310Body'),part=id=>body.locator('.m310-part[data-m310-part='+id+']');
 await part('hands').click();await body.getByRole('button',{name:'使用',exact:true}).click();
 await part('pelvis').click();await body.getByRole('button',{name:'使用',exact:true}).click();
 await part('head').click();await body.getByRole('button',{name:'装备',exact:true}).click();
 const summary=()=>page.evaluate(id=>[
   N2.balance(id,'personal'),M3Body.score(id),N2.profile(id).bodyCare.baseScore,Object.keys(N2Items.getInventory(id)).length,M3Body.history(id).length
 ],actor);
 assert.deepEqual(await summary(),[9505,527,515,0,3]);
 assert.equal(await body.locator('[data-m314-wear=head]').count(),1);
 await page.evaluate(id=>{
   N2Items.addItem('rta_jade_shirt',1,id);
   M3Body.use(id,'upper','rta_jade_shirt');
   // Simulate a saved equipped item that has its ID but no usable image.
   const shirt=N2.profile(id).bodyCare.equipped.upper;
   shirt.image='broken://old-art';
   delete shirt.wearArt;
   N2.save();
 },actor);
 await body.locator('#m310Close').click();
 const reopen=async()=>{
   await page.evaluate(()=>N2.openOwnProfile(GameUI));
   await page.locator('#m310Appearance').click();
   const tiles=body.locator('[data-m324-equipped] img');
   assert.equal(await tiles.count(),2);
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-m324-equipped] img')].every(i=>i.complete&&i.naturalWidth>0));
   assert.equal(await body.locator('[data-m314-wear=upper]').count(),1);
   await body.locator('[data-m324-equipped=upper]').click();
   assert.match(await body.locator('#m311Worn').innerText(),/青玉短袖衫/);
 };
 await reopen();
 await page.reload({waitUntil:'domcontentloaded'});
 await reopen();
 assert.deepEqual(await summary(),[9505,545,515,0,4]);
 const checks=await page.evaluate(id=>{
  const old=N2.profile(id).bodyCare, legacy='旅行款情趣玩具', oldIcon='old-svg';
  old.equipped.pelvis={id:'m321_adult_3',name:legacy,points:44,image:oldIcon,adultOnly:true,statEffects:{appeal:15,flirt:20}};
  old.history.unshift({item:legacy,part:'pelvis',type:'equipment',day:1,gain:44,image:oldIcon,adultOnly:true});
  M3Body.open(GameUI,{selected:'pelvis'});
  const paths=[...document.querySelectorAll('#m311Worn img,.m310-history li:first-child img')].map(x=>x.getAttribute('src'));
  N2Items.addItem('m322_personal-gel',1,id);CountyChronicle.setAdults(GameEngine,false);
  const blocked=M3Body.use(id,'pelvis','m322_personal-gel');
  N2.profile(id).bodyCare.baseScore=1000;
  N2Items.addItem('m322_hand-cream',1,id);
  const capped=M3Body.use(id,'hands','m322_hand-cream');
  return {paths,stats:N2.balance(id,'personal'),blocked:blocked.ok,capped:capped.ok,
    gel:N2Items.getCount('m322_personal-gel',id),cream:N2Items.getCount('m322_hand-cream',id)};
 },actor);
 assert(checks.paths.length>=2&&checks.paths.every(path=>decodeURIComponent(path).includes('data-product="travel-massager"')));
 assert.deepEqual([checks.stats,checks.blocked,checks.capped,checks.gel,checks.cream],[9505,false,false,1,1]);
 assert.deepEqual(errors,[]);
 console.log('PASS',width,height,'22 unified retail illustrations, filters, checkout preview, effect, old equipment artwork, reload, mode and cap');
 await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
