'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://localhost:9330/M3/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const a={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),age:32,status:'single'};
    e.state.members=[a];N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=5000;
    const sku='rta_lace_underwear';
    N2.profile(a.id).bodyCare={baseScore:500,equipped:{pelvis:{id:sku,name:'情趣内裤',points:8,statEffects:{appeal:7,flirt:5}}},
      history:[{part:'pelvis',item:'情趣内裤',type:'equipment',day:1,gain:8}]};
    N2Items.addItem('m321_pelvis_daily',1,a.id);N2.save();N2.openOwnProfile(GameUI);
  });
  const a=()=>p.locator('#m310Body'),shop=p.locator('#n2StreetPanel'),slot=id=>a().locator('.m310-part[data-m310-part='+id+']');
  const btn=id=>p.locator('[data-n2-street="'+id+'"]');
  // M3.114 (e28b268): purchases complete on the buy button, no clothing-confirm dialog.
  const buy=async id=>{await btn('buy-'+id).click();await btn('clothing-new').click();};
  const gear=()=>p.evaluate(()=>{const id=N2.actor().id,slots=M3Body.slots(id),data=N2.profile(id).bodyCare;return {hips:slots.hips?.id||null,private:slots.pelvis?.id||null,
   body:M3Body.score(id),flirt:M3Body.statBonus(id,'flirt'),oldStock:N2Items.getCount('m321_pelvis_daily',id),base:data.baseScore,cash:N2.balance(id),
   history:M3Body.history(id).map(x=>x.part)};});
  await p.locator('#m310Appearance').click();
  assert.equal(await slot('hips').getAttribute('data-m329-wearing'),'hips');
  assert.equal(await slot('pelvis').getAttribute('data-m329-wearing'),null);
  assert.equal(await a().locator('[data-m314-wear=hips]').count(),1);
  assert(await a().locator('.m310-map').evaluate(e=>{
    const rects=['belly','pelvis','hips','feet'].map(x=>e.querySelector('button[data-m310-part='+x+']').getBoundingClientRect());
    return rects.every((r,i)=>!i||rects[i-1].bottom<=r.top+1);
  }));
  await slot('hips').click();assert.match(await a().locator('#m311Worn').innerText(),/情趣内裤/);
  assert.match(await a().locator('.m310-items').innerText(),/舒适棉质底裤/);
  assert.deepEqual(await gear(),{hips:'rta_lace_underwear',private:null,body:508,flirt:5,oldStock:1,base:500,cash:5000,history:['hips']});
  await slot('pelvis').click();await p.locator('#m321GoShop').click();
  assert.equal(await shop.locator('#m321ShopPart').inputValue(),'pelvis');
  assert.equal(await btn('buy-rta_lace_underwear').count(),0);
  await shop.locator('#m322ShopType').selectOption('equipment');
  assert.equal(await shop.locator('.m314-product').count(),6); // M3.126 (b3baac4) added 临江工坊 · 贴身收纳袋
  await buy('m330_pelvis_loop');await a().getByRole('button',{name:'装备',exact:true}).click();
  assert.match(await a().locator('#m311Worn').innerText(),/柔韧环形情趣配件/);
  assert.equal(await a().locator('[data-m311-equipped=pelvis]').count(),1);
  await a().locator('#m321GoShop').click();await shop.locator('#m322ShopType').selectOption('consumable');
  assert.equal(await shop.locator('.m314-product').count(),8);
  await buy('m330_pelvis_pleasure');await a().getByRole('button',{name:'使用',exact:true}).click();
  const after=await gear();
  assert.deepEqual(after,{hips:'rta_lace_underwear',private:'m330_pelvis_loop',body:534,flirt:11,oldStock:1,base:512,cash:4260,history:['pelvis','pelvis','hips']});
  await p.reload({waitUntil:'domcontentloaded'});await p.evaluate(()=>N2.openOwnProfile(GameUI));await p.locator('#m310Appearance').click();
  assert.deepEqual(await gear(),after);
  await p.evaluate(()=>{CountyChronicle.setAdults(GameEngine,false);M3Body.open(GameUI,{selected:'pelvis'});});
  assert.equal((await gear()).private,null);assert.equal((await gear()).body,520);
  await a().locator('#m321GoShop').click();assert.equal(await btn('buy-m330_pelvis_pleasure').count(),0);
  assert.equal(await btn('buy-m330_pelvis_loop').count(),0);
  assert.equal(await btn('buy-m330_pelvis_razor').count(),1);
  if(process.env.M330_SHOT&&width===320){
    await btn('clothing-body').click();await a().locator('.m310-map').screenshot({path:process.env.M330_SHOT});
  }
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'legacy gear, two slots, checkout, consumable and reload');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
