'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(15000);
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const a={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'workshop-a',age:30,status:'single'};
    const b={...a,id:'workshop-b',name:'旁人'};e.state.members=[a,b];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    N2.select(GameUI,a.id);Object.assign(N2.profile(a.id),{personalBalance:120000,bodyCare:{baseScore:500,equipped:{}},items:{}});
    N2.save();N2Street.openShop(GameUI,'clothing');
   });
   const catalog=await page.evaluate(()=>M3Clothing.workshop.map(r=>({id:r.id,part:r.part,points:r.points,price:r.price,stats:r.statEffects,name:r.name})));
   assert.equal(catalog.length,12);assert.equal(new Set(catalog.map(x=>x.part)).size,12);
   assert.equal(catalog.reduce((s,r)=>s+r.points,0),1050);
   for(const key of ['appeal','charm','flirt'])assert.equal(catalog.reduce((s,r)=>s+r.stats[key],0),110);
   assert(catalog.every(r=>r.name.startsWith('红杏出墙·')));
   const token=catalog.find(r=>r.part==='pelvis');assert.equal(token.points,500);
   const link=id=>page.locator('[data-n2-street="'+id+'"]');
   await link('red-workshop').click();assert.equal(await page.locator('#n2StreetTitle').innerText(),'红杏工坊');
   assert.equal(await page.locator('[data-workshop-item]').count(),12);
   assert.deepEqual(await page.evaluate(async()=>{
     const checks=await Promise.all(M3Clothing.workshop.map(async row=>{
       const img=new Image();img.src=row.image;
       try{await img.decode();return img.naturalWidth===img.naturalHeight?null:row.id;}catch{return row.id;}
     }));
     return checks.filter(Boolean);
   }),[]);

   assert(await page.locator('#n2StreetPanel').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   await page.locator('[data-n2-street="workshop-preview-'+token.id+'"]').click();assert(await page.locator('dialog:modal').isVisible());
   await link('workshop-preview-close').click();
   const snapshot=()=>page.evaluate(()=>{const p=N2.profile('workshop-a');return {wallet:p.personalBalance,items:N2Items.getInventory('workshop-a'),body:p.bodyCare,score:M3Body.score('workshop-a'),other:N2Items.getInventory('workshop-b')};});
   const before=await snapshot();
   await page.evaluate(()=>{window.workshopSave=N2.save;N2.save=()=>false;});
   await link('workshop-all').click();assert.match(await page.locator('#n2StreetFeedback').innerText(),/未写入/);assert.deepEqual(await snapshot(),before);
   await page.evaluate(()=>{N2.save=window.workshopSave;});
   const first=catalog[0];await link('workshop-buy-'+first.id).click();assert.equal((await snapshot()).wallet,115000);
   assert(await link('workshop-buy-'+first.id).isDisabled());
   await link('workshop-all').click();let purchased=await snapshot();assert.equal(purchased.wallet,15000);
   assert.equal(Object.keys(purchased.items).length,12);assert.deepEqual(purchased.other,before.other);
   assert.equal(purchased.score,before.score);assert(await link('workshop-all').isDisabled());
   await link('workshop-body').click();
   const body=page.locator('#m310Body'),part=id=>body.locator('[data-m310-part="'+id+'"].m310-part');
   await part(first.part).click();
   await page.evaluate(()=>{N2.save=()=>false;});
   await body.getByRole('button',{name:'装备',exact:true}).click();assert.match(await body.locator('#m310Feedback').innerText(),/存档未成功/);
   assert.deepEqual(await snapshot(),purchased);
   await page.evaluate(()=>{N2.save=window.workshopSave;});
   for(const row of catalog){
    if(row.part==='bottom'){
      // The previous eleven-item set is already fully effective; adding the
      // new slot must not reduce it or exceed its established ceiling.
      const previous=await page.evaluate(()=>({score:M3Body.score('workshop-a'),stats:['charm','appeal','flirt'].map(k=>M3Body.statBonus('workshop-a',k)),preview:M3Body.preview('workshop-a',M3Clothing.workshop.find(r=>r.part==='bottom'),s=>s)}));
      assert.equal(previous.score,1500);assert.deepEqual(previous.stats,[100,100,100]);assert.equal(previous.preview.after,1500);assert.deepEqual(previous.preview.statChanges,[]);
    }
    await part(row.part).click();await body.getByRole('button',{name:'装备',exact:true}).click();
   }
   const equipped=await page.evaluate(()=>({score:M3Body.score('workshop-a'),foundation:M3Body.foundation('workshop-a'),capacity:M3Body.capacity('workshop-a'),stats:['charm','appeal','flirt'].map(k=>M3Body.statBonus('workshop-a',k)),slots:Object.keys(M3Body.slots('workshop-a')),items:N2Items.getInventory('workshop-a')}));
   assert.deepEqual(equipped.stats,[100,100,100]);assert.equal(equipped.score,1500);assert.equal(equipped.foundation,500);assert.equal(equipped.capacity,2000);assert.equal(equipped.slots.length,12);assert.deepEqual(equipped.items,{});
   assert(await body.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   await body.locator('#m310Back').click();
   const supply=await page.evaluate(()=>M3Clothing.workshopSupply);
   assert.equal(supply.type,'consumable');assert.equal(supply.points,500);assert.equal(supply.price,20000);
   await page.evaluate(()=>{N2.profile('workshop-a').personalBalance=40000;N2Street.openShop(GameUI,'red-workshop');N2.save=()=>false;});
   const preSupply=await snapshot();
   await link('workshop-supply-buy').click();assert.match(await page.locator('#n2StreetFeedback').innerText(),/未写入/);assert.deepEqual(await snapshot(),preSupply);
   await page.evaluate(()=>{N2.save=window.workshopSave;});
   await link('workshop-supply-buy').click();await link('workshop-supply-buy').click();
   assert.equal((await snapshot()).wallet,0);assert.equal((await snapshot()).items[supply.id],2);
   assert(await link('workshop-supply-buy').isDisabled());await link('workshop-supply-use').click();
   const supplyRow=body.locator('.m310-items li').filter({hasText:'欲仙丸'});
   await page.evaluate(()=>{N2.save=()=>false;});const preUse=await snapshot();
   await supplyRow.getByRole('button',{name:'使用',exact:true}).click();assert.match(await body.locator('#m310Feedback').innerText(),/存档未成功/);assert.deepEqual(await snapshot(),preUse);
   await page.evaluate(()=>{N2.save=window.workshopSave;});
   await supplyRow.getByRole('button',{name:'使用',exact:true}).click();
   const used=await page.evaluate(id=>({score:M3Body.score('workshop-a'),base:M3Body.foundation('workshop-a'),stock:N2Items.getCount(id,'workshop-a'),bonuses:['charm','appeal','flirt'].map(k=>M3Body.statBonus('workshop-a',k))}),supply.id);
   assert.deepEqual(used,{score:2000,base:1000,stock:1,bonuses:[100,100,100]});
   assert(await supplyRow.getByRole('button',{name:'使用',exact:true}).isDisabled());
   const disallowed=await page.evaluate(()=>{CountyChronicle.setAdults(GameEngine,false);return M3Clothing.orderWorkshop('workshop-a',M3Clothing.workshop.map(r=>r.id)).ok});assert.equal(disallowed,false);
   await page.evaluate(()=>{CountyChronicle.setAdults(GameEngine,true);N2.profile('workshop-a').heritage3213={shows:2,acts:5,complete:1};N2.openOwnProfile(GameUI);});
   assert.equal(await page.locator('#m3220HeritageStats').count(),1);
   assert.equal(await page.locator('#m393PerformanceStats #m3220HeritageStats').count(),1);
   if(!await page.locator('#m36Experience').evaluate(el=>el.open))await page.locator('#m36Experience > summary').click();
   if(!await page.locator('#m393PerformanceStats').evaluate(el=>el.open))await page.locator('#m393PerformanceStats > summary').click();
   assert(await page.locator('#m3220HeritageStats > details > summary').isVisible());
   assert.match(await page.locator('#m3220HeritageStats > details > summary').innerText(),/古城故事汇 · 2 场/);
   await page.evaluate(()=>{CountyChronicle.setAdults(GameEngine,false);N2.openOwnProfile(GameUI);});
   assert.equal(await page.locator('#m393PerformanceStats #m3220HeritageStats').count(),1);
   assert.equal(await page.evaluate(()=>N2.profile('workshop-a').heritage3213.shows),2);
   assert.deepEqual(errors,[]);await page.close();console.log('PASS workshop, exact bonuses, wallet and equipment rollback, '+width+'x'+height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
