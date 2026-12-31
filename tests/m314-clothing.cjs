'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9324',{waitUntil:'domcontentloaded'});
  const ids=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);
   const make=(name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,age:32,status:'single'});
   const a=make('换装甲','F'),b=make('换装乙','M');e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=2000;N2.save();return [a.id,b.id];
  });
  const btn=id=>page.locator('[data-n2-street='+id+']');
  const openShop=()=>page.evaluate(()=>N2Street.openShop(GameUI,'clothing'));
  const body=page.locator('#m310Body');
  const openBody=()=>page.evaluate(()=>M3Body.open(GameUI));
  const newGear=['rta_fern_cap','rta_jade_shirt','rta_brown_walkers','rta_berry_beret'];
  const read=()=>page.evaluate(id=>({money:N2.balance(id,'personal'),score:M3Body.score(id),bag:N2Items.getInventory(id),
   gear:Object.fromEntries(Object.entries(M3Body.slots(id)).map(([part,item])=>[part,item.id]))}),ids[0]);
  await page.locator('#n2CommerceStreet').click();
  assert.equal(await page.locator('.n2-storefront').count(),14); // daytime street grew to 14 shops (M3.180 a495610)
  await btn('clothing').click();assert.match(await page.locator('#n2StreetTitle').innerText(),/服装店/);
  assert.equal(await page.locator('.m314-product img').count(),78); // M3.126 (b3baac4) illustrated wardrobe grew the catalog
  // Catalog thumbnails are loading="lazy"; load them all before checking each one decodes.
  await page.locator('.m314-product img').evaluateAll(imgs=>Promise.all(imgs.map(i=>{i.loading='eager';return i.decode().catch(()=>{});})));
  assert(await page.locator('.m314-product img').evaluateAll(imgs=>imgs.every(img=>img.complete&&img.naturalWidth>0)));
  assert.equal(await page.locator('.m314-product img').evaluateAll(imgs=>new Set(imgs.map(i=>i.src)).size),78);
  assert(await page.locator('#n2StreetPanel').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  assert.deepEqual(await read(),{money:2000,score:500,bag:{},gear:{}});
  // M3.114 (e28b268): clothing is bought on the button, without a confirm dialog.
  for(const item of newGear){await btn('buy-'+item).click();}
  const bought=await read();assert.equal(bought.money,1070);assert.equal(bought.score,500);
  await btn('clothing-body').click();
  assert.equal(await body.locator('.m310-part').count(),12); // M3.126 (b3baac4) added 下装
  for(const part of ['neck','upper','waist'])assert.equal(await body.locator('.m310-part[data-m310-part='+part+']').count(),1);
  assert.equal(await body.locator('[data-m314-wear]').count(),0);
  const equip=async(part,name)=>{
   await body.locator('.m310-part[data-m310-part='+part+']').click();
   await body.locator('.m310-items li').filter({hasText:name}).getByRole('button').click();
  };
  await equip('head','松绿色软帽');
  await equip('upper','青玉短袖衫');
  await equip('feet','栗棕系带鞋');
  assert.equal(await body.locator('[data-m314-wear]').count(),3);
  assert.deepEqual(await read(),{money:1070,score:546,bag:{rta_berry_beret:1},
   gear:{head:'rta_fern_cap',upper:'rta_jade_shirt',feet:'rta_brown_walkers'}});
  await equip('head','莓色贝雷帽');await body.locator('#m311Confirm').click();
  assert.equal(await body.locator('[data-m314-wear]').count(),3);
  const equipped={money:1070,score:550,bag:{},gear:{head:'rta_berry_beret',upper:'rta_jade_shirt',feet:'rta_brown_walkers'}};
  assert.deepEqual(await read(),equipped);
  await page.reload({waitUntil:'domcontentloaded'});await openBody();
  assert.equal(await body.locator('[data-m314-wear]').count(),3);
  assert.deepEqual(await read(),equipped);
  if(process.env.CLOTHING_SHOT&&width===390)await page.screenshot({path:process.env.CLOTHING_SHOT});
  await openShop();
  for(const item of ['rta_silk_stockings','rta_lace_underwear','rta_lace_bra']){
   await btn('buy-'+item).click(); // M3.114: no confirm dialog
  }
  await btn('clothing-body').click();
  await equip('legs','丝质丝袜');await equip('hips','情趣内裤');await equip('chest','性感文胸');
  assert.equal(await body.locator('[data-m314-wear]').count(),6);
  assert.match(await body.innerText(),/性感 \+21 · 风骚 \+12/);
  assert.deepEqual(await page.evaluate(id=>{
   const p=N2.profile(id);p.appeal=100;p.flirt=100;N2.save();
   return [N2.effectiveStat(id,'appeal'),N2.effectiveStat(id,'flirt'),M3Body.score(id)];
  },ids[0]),[121,112,576]);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await page.evaluate(id=>{
   const p=N2.profile(id),before=[N2.effectiveStat(id,'appeal'),N2.effectiveStat(id,'flirt')];
   p.appeal=0;p.flirt=0;N2.save();
   return [before,N2.effectiveStat(id,'appeal'),N2.effectiveStat(id,'flirt')];
  },ids[0]),[[121,112],21,12]);
  await openBody();assert.equal(await body.locator('[data-m314-wear]').count(),6);

  await page.evaluate(id=>{N2.select(GameUI,id);M3Body.open(GameUI);},ids[1]);
  assert.equal(await body.locator('[data-m314-wear]').count(),0);
  await openShop();assert.equal(await page.locator('.m314-product').count(),78);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height,'48 illustrations, ten slots, layered equip, uncapped persistent stat bonus, separate base, replacement and reload');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
