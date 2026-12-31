'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9324',{waitUntil:'domcontentloaded'});
  const ids=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);
   const make=name=>({...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),name,age:32,status:'single'});
   const a=make('装备甲'),b=make('装备乙');
   e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=10000;N2.save();
   M3Body.open(GameUI);return [a.id,b.id];
  });
  const body=page.locator('#m310Body'),shop=page.locator('#n2StreetPanel');
  const btn=id=>page.locator('[data-n2-street='+id+']');
  // M3.114 (e28b268): clothing purchases complete on the buy button, without a confirm dialog.
  const buy=async id=>{await btn('buy-'+id).click();};
  const read=()=>page.evaluate(id=>({money:N2.balance(id,'personal'),score:M3Body.score(id),bonus:['charm','appeal','flirt'].map(k=>M3Body.statBonus(id,k)),
     gear:Object.keys(M3Body.slots(id)),history:M3Body.history(id).length}),ids[0]);
  const toProfile=async()=>{await btn('back').click();await page.locator('#m310Appearance').waitFor();};
  const part=id=>body.locator('.m310-part[data-m310-part='+id+']');
  const select=id=>part(id).click();
  assert.equal(await body.locator('.m310-items li').count(),0);
  assert.doesNotMatch(await body.innerText(),/帆布遮阳帽/);
  await select('hands');await body.locator('#m321GoShop').click();
  assert.equal(await shop.locator('#m321ShopPart').inputValue(),'hands');
  assert.equal(await shop.locator('.m314-product').count(),5); // M3.126 (b3baac4) added 临江工坊 · 琥珀手链
  assert(!await shop.locator('option[value=adult]').count());
  assert(await shop.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  const blocked=await page.evaluate(id=>M3Clothing.buy(id,'m321_adult_4','personal').ok,ids[0]);
  assert.equal(blocked,false);
  assert.equal(await btn('back').innerText(),'返回个人页');
  await shop.locator('#m322ShopType').selectOption('equipment');
  await buy('m321_hands_daily');
  assert.equal(await btn('back').innerText(),'返回个人页');await toProfile();
  await page.locator('#m310Appearance').click();
  await body.locator('.m310-part[data-m310-part=feet]').click();await body.locator('#m321GoShop').click();
  await shop.locator('#m321ShopPart').selectOption('hands');
  await buy('m321_hands_care');
  assert.equal(await btn('back').innerText(),'返回个人页');
  await shop.locator('#m321ShopPart').selectOption('hands');
  await toProfile();await page.locator('#m310Appearance').click();await select('hands');
  assert.equal(await part('hands').getAttribute('aria-pressed'),'true');
  assert.equal(await body.locator('.m310-items li').count(),2);
  assert.doesNotMatch(await body.innerText(),/宝石手链/);
  await body.getByRole('button',{name:'装备',exact:true}).click();
  await body.getByRole('button',{name:'使用',exact:true}).click();
  assert.equal(await body.locator('.m310-items li').count(),0);
  assert.equal(await body.locator('[data-m314-wear=hands]').count(),1);
  assert.deepEqual(await read(),{money:9820,score:510,bonus:[3,0,0],gear:['hands'],history:2});
  await page.evaluate(()=>{CountyChronicle.setAdults(GameEngine,true);N2Street.openShop(GameUI,'clothing');});
  assert.equal(await btn('back').innerText(),'返回商业街');
  await shop.locator('#m321ShopKind').selectOption('adult');
  assert.equal(await shop.locator('.m314-product').count(),19); // M3.126 (b3baac4) added two adult thongs
  await shop.locator('#m321ShopPart').selectOption('pelvis');
  await shop.locator('#m322ShopType').selectOption('equipment');
  assert.match(await shop.locator('.m314-product').first().innerText(),/柔韧环形情趣配件/);
  await buy('m321_adult_3');
  assert.equal(await shop.locator('#m321ShopKind').inputValue(),'adult');
  await btn('clothing-body').click();
  await body.locator('.m310-items li').filter({hasText:'旅行款情趣玩具'}).getByRole('button').click();
  assert.equal(await body.locator('[data-m311-equipped=pelvis]').count(),1);
  assert.equal(await body.locator('[data-m314-wear=pelvis]').count(),0);
  assert.deepEqual(await read(),{money:7940,score:554,bonus:[3,15,20],gear:['hands','pelvis'],history:3});
  await page.evaluate(()=>{CountyChronicle.setAdults(GameEngine,false);M3Body.open(GameUI,{selected:'pelvis'});});
  assert.equal(await body.locator('[data-m311-equipped=pelvis]').count(),0);
  assert.match(await body.innerText(),/暂停生效/);
  assert.equal((await read()).score,510);
  await page.evaluate(()=>{CountyChronicle.setAdults(GameEngine,true);N2.save();});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>M3Body.open(GameUI,{selected:'pelvis'}));
  assert.deepEqual(await read(),{money:7940,score:554,bonus:[3,15,20],gear:['hands','pelvis'],history:3});
  await page.evaluate(id=>{N2.select(GameUI,id);M3Body.open(GameUI);},ids[1]);
  assert.equal(await body.locator('.m310-items li').count(),0);
  assert.equal(await body.locator('.m310-history li').count(),0);
  assert.deepEqual(errors,[]);console.log('PASS',width,height,'owned-only, targeted shopping, distinct buffs, consent mode, persistence');await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
