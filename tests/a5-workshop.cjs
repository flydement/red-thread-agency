'use strict';
// Workshop: three themed sets, second supply, and daily commissions whose fame lowers set prices.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 try{
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  const sets=await page.evaluate(async()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const a={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'tailor',age:30,status:'single'};
   e.state.members=[a];N2.select(GameUI,a.id);Object.assign(N2.profile(a.id),{personalBalance:300000,bodyCare:{baseScore:500,equipped:{}},items:{}});
   N2Street.openShop(GameUI,'red-workshop');
   const broken=[];for(const row of [...M3Clothing.workshopRows,...M3Clothing.workshopSupplies]){const i=new Image();i.src=row.image;await i.decode().catch(()=>broken.push(row.id));}
   return {n:M3Clothing.workshopSets.map(s=>[s.id,s.rows.length,new Set(s.rows.map(r=>r.part)).size]),ids:new Set(M3Clothing.workshopRows.map(r=>r.id)).size,broken,adult:M3Clothing.workshopRows.every(r=>r.adultOnly)};
  });
  assert.deepEqual(sets,{n:[['red',12,12],['moon',12,12],['ink',12,12]],ids:36,broken:[],adult:true});
  // One order through the page, picking exactly what the guest hinted at.
  const order=await page.evaluate(()=>A5Workshop.orders('tailor')[0]),before=await page.evaluate(()=>[N2.balance('tailor','personal'),N2.getEnergy('tailor')]);
  const card=page.locator('[data-a5k-order="0"]');assert(await card.locator('[data-a5k-make]').isDisabled());
  await card.locator('input[value="'+order.cloth+'"]').check();await card.locator('input[value="'+order.colour+'"]').check();await card.locator('[data-a5k-make]').click();
  assert.match(await page.locator('#n2StreetFeedback').innerText(),/连声叫好.*360.*名气 \+3/);
  const after=await page.evaluate(()=>[N2.balance('tailor','personal'),N2.getEnergy('tailor')]);
  assert.equal(after[0]-before[0],360);assert(after[1]<before[1]);assert.equal(await page.locator('[data-a5k-order]').count(),2);
  const rules=await page.evaluate(()=>{
   const o=A5Workshop.orders('tailor')[1],p=N2.profile('tailor'),wrong=o.cloth==='silk'?'wool':'silk';
   const again=A5Workshop.make('tailor',0,'silk','red').ok,bad=A5Workshop.make('tailor',1,'paper','red').ok;
   const save=N2.save,copy=JSON.stringify(p);N2.save=()=>false;const failed=A5Workshop.make('tailor',1,wrong,o.colour).ok,same=copy===JSON.stringify(p);N2.save=save;
   const half=A5Workshop.make('tailor',1,wrong,o.colour).hits;
   p.a5Workshop.fame=90;const row=M3Clothing.workshopSets[1].rows[0],wallet=N2.balance('tailor','personal');M3Clothing.orderWorkshop('tailor',[row.id]);
   const paid=wallet-N2.balance('tailor','personal');GameEngine.state.day++;const fresh=Object.keys(A5Workshop.read('tailor').done).length;
   return {again,bad,failed,same,half,paid,price:row.price,fresh};
  });
  assert.deepEqual(rules,{again:false,bad:false,failed:false,same:true,half:1,paid:3600,price:4000,fresh:0});
  await page.evaluate(()=>N2Street.openShop(GameUI,'red-workshop'));
  await page.locator('[data-n2-street="workshop-set-ink"]').click();assert.equal(await page.locator('[data-workshop-item^="a5_ink_"]').count(),12);
  await page.locator('[data-n2-street="workshop-supply-buy-a5_body_balm"]').click();
  assert.equal(await page.evaluate(()=>N2Items.getCount('a5_body_balm','tailor')),1);
  assert.equal(await page.locator('[data-workshop-item^="a5_ink_"]').count(),12,'the chosen theme stays open');
  const caps=await page.evaluate(()=>{const p=N2.profile('tailor');p.items=Object.fromEntries(M3Clothing.workshopSets[2].rows.map(r=>[r.id,1]));
   for(const r of M3Clothing.workshopSets[2].rows)M3Body.use('tailor',r.part,r.id);
   return {score:M3Body.score('tailor'),stats:['charm','appeal','flirt'].map(k=>M3Body.statBonus('tailor',k)),text:M3Clothing.workshopReaction('tailor','street').text};});
  assert.equal(caps.score,1500);assert.deepEqual(caps.stats,[84,100,100]);assert.match(caps.text,/夜空/);
  assert(await page.locator('#n2StreetPanel').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  if(process.env.SHOT){await page.evaluate(()=>{N2Street.openShop(GameUI,'red-workshop');document.getElementById('modalSheet').scrollTo(0,0);});await page.screenshot({path:process.env.SHOT+'1.png'});
   await page.locator('[data-n2-street="workshop-set-moon"]').click();await page.locator('.a5k-tabs').scrollIntoViewIfNeeded();await page.evaluate(()=>document.querySelector('.a5k-tabs').scrollIntoView());await page.waitForTimeout(500);await page.screenshot({path:process.env.SHOT+'2.png'});}
  assert.deepEqual(errors,[]);console.log('PASS workshop sets and commissions');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
