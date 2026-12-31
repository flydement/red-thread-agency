'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   const seeded=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const a={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'}),id:'m376',gender:'F',age:28,status:'single'};
    e.state.members=[a];e.state.dating=[];e.state.marriages=[];
    N2.select(GameUI,a.id);N2.setWalletMode(a.id,'personal');N2.profile(a.id).personalBalance=30000;N2.save();
    return {catalog:M3Clothing.catalog.filter(row=>M3Clothing.canView(row,a)).map(x=>x.id),
      cost:M3Clothing.quote(M3Clothing.catalog.find(r=>r.id==='rta_jade_shirt'),a.id)};
   });
   const panel=p.locator('#n2StreetPanel'),btn=id=>panel.locator('[data-n2-street="'+id+'"]');
   await p.locator('#n2CommerceStreet').click();
   assert.deepEqual(await panel.locator('.m376-catalog-section h3').allTextContents(),['穿搭与形象','医疗与休息','工作、进修与办事','夜色一条街'] /* A5.192 adds the adult night street */);
   assert.equal(await panel.locator('.n2-storefront').count(),24); // 14 daytime shops (M3.180 a495610) + 10 night-street doors for adults (A5.192)
   assert.deepEqual(await panel.locator('.n2-storefront canvas').evaluateAll(ns=>ns.map(n=>+n.dataset.storeArt).sort((a,b)=>a-b)),Array.from({length:14},(_,i)=>i)); // one artwork per daytime shop
   await btn('shop').click();
   assert.deepEqual(await panel.locator('.m376-catalog-section h3').allTextContents(),['形象护理','能力提升','试衣与升级服务']);
   await btn('back').click();await btn('beauty').click();
   assert.equal(await panel.locator('#m376-beauty-look').innerText(),'立绘焕新');
   await btn('back').click();await btn('clothing').click();
   const products=()=>panel.locator('.m314-product button[data-n2-street^=buy-]').evaluateAll(ns=>ns.map(e=>e.dataset.n2Street.slice(4)));
   assert.deepEqual((await products()).sort(),seeded.catalog.slice().sort());
   assert.equal(await panel.locator('.m376-tabs button').count(),6);
   await panel.locator('[data-product-group=care]').click();
   const keys=await products();
   assert(keys.length>0);
   assert.equal(await p.evaluate(keys=>keys.every(id=>M3Clothing.catalog.some(r=>r.id===id&&r.type==='consumable'&&!r.adultOnly)),keys),true);
   await panel.locator('[data-product-group=outer]').click();
   await panel.locator('#m321ShopPart').selectOption('upper');
   const filtered=await products();
   assert(filtered.includes('rta_jade_shirt'));
   assert.equal(await p.evaluate(ids=>ids.every(id=>M3Clothing.catalog.some(r=>r.id===id&&r.part==='upper')),filtered),true);
   assert.equal(await p.evaluate(()=>N2.balance('m376','personal')),30000);
   await btn('buy-rta_jade_shirt').click(); // M3.114 (e28b268): bought on the button, no confirm dialog
   assert.equal(await p.evaluate(()=>N2.balance('m376','personal')),30000-seeded.cost);
   assert.equal(await p.evaluate(()=>N2Items.getCount('rta_jade_shirt','m376')),1);
   assert.equal(await panel.locator('[data-product-group=outer]').getAttribute('aria-pressed'),'true');
   assert.equal(await panel.locator('#m321ShopPart').inputValue(),'upper');
   assert.equal(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
   await p.evaluate(()=>{CountyChronicle.setAdults(GameEngine,false);N2Street.openShop(GameUI,'clothing');});
   assert.equal(await panel.locator('[data-product-group=private]').count(),0);
   assert.equal(await p.evaluate(keys=>keys.every(id=>!M3Clothing.catalog.find(r=>r.id===id)?.adultOnly),await products()),true);
   await p.evaluate(()=>{GameUI.closeModal();N2.select(GameUI,'');GameUI.manageSubTab='overview';GameUI.setTab('manage');});
   const prop=p.locator('#propShopSection + div .m376-catalog-section');
   assert.deepEqual((await prop.locator('h3').allTextContents()).map(x=>x.split(' ')[0]),['外观','家境','属性','生活','职业']);
   assert.equal(await prop.locator('[data-buy-prop]').count(),12);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'storefront grouping and art, mall/clinic service structure, exclusive product categories, filters, unchanged checkout and inventory');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
