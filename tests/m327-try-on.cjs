'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://localhost:9327/M3/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);
   const a={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),age:32,status:'single'};
   e.state.members=[a];N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=5000;
   N2Items.addItem('m321_hands_daily',1,a.id);
   assertInGame(M3Body.use(a.id,'hands','m321_hands_daily').ok);
   function assertInGame(x){if(!x)throw Error('fixture could not equip');}
   N2.openOwnProfile(GameUI);
  });
  const btn=id=>p.locator('[data-n2-street="'+id+'"]'),shop=p.locator('#n2StreetPanel');
  const read=()=>p.evaluate(()=>{const id=N2.actor().id;return {cash:N2.balance(id),body:M3Body.score(id),gear:M3Body.slots(id).hands?.id,
    history:M3Body.history(id).length,owned:N2Items.getCount('m321_hands_style',id)};});
  const before=await read();
  await p.locator('#m310Appearance').click();await p.locator('#m321GoShop').click();
  await p.locator('#m321ShopPart').selectOption('all');
  const q=p.locator('#m327ShopQuery');
  await q.fill('手 宝石');await q.press('Enter');assert.equal(await shop.locator('.m314-product').count(),1);
  assert.match(await shop.locator('.m314-product').innerText(),/宝石手链/);
  // M3.114 (e28b268): try-on moved from the purchase confirm dialog to a separate 「预览试穿」 dialog,
  // and buying no longer asks for confirmation (js/n2Street.js:552-583).
  await btn('preview-m321_hands_style').click();
  const preview=p.locator('dialog.m344-purchase-dialog[open]');
  assert.match(await preview.innerText(),/身体值 504 \/ \d+ → 530/);
  assert.match(await preview.innerText(),/魅力 \+2 · 性感 \+5 · 风骚 \+3/);
  assert(await preview.locator('[data-m314-wear=hands]').isVisible());
  assert(await shop.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  assert(await preview.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  assert.deepEqual(await read(),before);
  await btn('close-item-preview').click();assert.equal(await q.inputValue(),'手 宝石');
  await btn('clothing-bag').click();await p.locator('#n2ItemsOriginBtn').click();assert.equal(await q.inputValue(),'手 宝石');
  await btn('clothing-reset').click();assert.equal(await q.inputValue(),'');
  await btn('buy-m321_hands_style').click();
  assert.deepEqual(await read(),{...before,cash:3650,owned:1});
  await btn('clothing-new').click();
  assert.match(await p.locator('#m310PartHeading').innerText(),/^手/);
  await p.getByRole('button',{name:'替换',exact:true}).click();await p.locator('#m311Confirm').click();
  assert.deepEqual(await read(),{cash:3650,body:530,gear:'m321_hands_style',history:2,owned:0});
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'search, non-mutating try-on, purchase, bag return and equipped stats');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
