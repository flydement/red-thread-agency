'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9332',{waitUntil:'domcontentloaded'});
  const result=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const a={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),age:32,status:'single'};
   e.state.members=[a];N2.select(GameUI,a.id);
   const equip='rta_silk_stockings';
   const products=['rta_silk_stockings','m321_legs_style'].map(id=>{
    const x=N2Items.getItem(id);
    return [decodeURIComponent(x.image),decodeURIComponent(x.wearArt)];
   });
   N2Items.addItem(equip,1,a.id);M3Body.use(a.id,'legs',equip);
   const old=N2.profile(a.id).bodyCare.equipped.legs;
   old.image=old.wearArt;N2.save();
   N2.openOwnProfile(GameUI);
   return products;
  });
  assert.notEqual(result[0][0],result[1][0]);
  for(const [thumb,wear] of result){
   assert.match(thumb,/viewBox="0 0 96 96"/);assert.match(wear,/viewBox="0 0 300 390"/);
   assert.match(wear,/M123 218q10 6 25 5/);
  }
  await p.locator('#m310Appearance').click();
  const verify=async()=>{
   const img=p.locator('[data-m324-equipped=legs] img');await img.waitFor();
   assert.match(decodeURIComponent(await img.getAttribute('src')),/data-product="silk-stockings"/);
   assert.match(decodeURIComponent(await p.locator('[data-m314-wear=legs]').getAttribute('href')),/M123 218q10 6 25 5/);
   const size=await img.boundingBox();assert(Math.abs(size.height-size.width)<1);
  };
  await verify();
  await p.reload({waitUntil:'domcontentloaded'});
  await p.evaluate(()=>N2.openOwnProfile(GameUI));await p.locator('#m310Appearance').click();
  await verify();
  await p.evaluate(()=>N2Street.openShop(GameUI,'clothing'));
  await p.locator('#m321ShopPart').selectOption('legs');
  assert.equal(await p.locator('[data-catalog-art$="-stockings"] img').count(),2);
  await p.close();console.log('PASS',width,height,'square stockings thumbnails; unchanged worn layer and old save');
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
