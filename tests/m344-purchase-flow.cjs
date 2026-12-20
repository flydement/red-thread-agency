'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9358/M3/',{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const a=Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),{id:'m344',age:29,lifeAttrs:{}});
    e.state.members=[a];N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=30000;
    N2.profile(a.id).lifeSkill=60;e.state.money=5000;N2.save();
    N2Street.openShop(GameUI,'shop');
   });
   const sheet=p.locator('#modalSheet'),dialog=sheet.locator('#m344PurchaseDialog'),btn=k=>sheet.locator('[data-n2-street="'+k+'"]');
   const read=()=>p.evaluate(()=>[N2.balance(N2.actor().id,'personal'),GameEngine.state.money]);
   const pos=el=>el.evaluate(e=>Math.round(e.getBoundingClientRect().top-e.closest('#modalSheet').getBoundingClientRect().top));
   const view=el=>el.evaluate(e=>e.scrollIntoView({block:'center'}));
   const near=(a,b)=>assert(Math.abs(a-b)<12,`source position ${a} became ${b}`);
   const lower=btn('life');
   await view(lower);const at=await pos(lower);assert.ok(await sheet.evaluate(e=>e.scrollHeight<=e.clientHeight+2||e.scrollTop>0));
   await lower.click();assert.match(await dialog.innerText(),/¥95/);assert.deepEqual(await read(),[30000,5000]);
   await p.keyboard.press('Escape');assert.equal(await dialog.count(),0);near(at,await pos(lower));assert.deepEqual(await read(),[30000,5000]);
   await lower.click();await dialog.getByRole('button',{name:'确认付款'}).click();
   assert.equal(await dialog.count(),0);near(at,await pos(lower));assert.deepEqual(await read(),[29905,5000]);
   await lower.click();await p.evaluate(()=>N2.setWalletMode(N2.actor().id,'shared'));
   await dialog.getByRole('button',{name:'确认付款'}).click();
   assert.match(await dialog.getByRole('status').innerText(),/付款钱包已更换/);
   assert.deepEqual(await read(),[29905,5000]);await dialog.getByRole('button',{name:'取消'}).click();
   await p.evaluate(()=>N2.setWalletMode(N2.actor().id,'personal'));
   await btn('growth').click();
   const g=sheet.locator('#n2Growth');
   await g.locator('#n2GrowthType').selectOption('travel');await g.locator('#n2GrowthOption').selectOption('有电动车通勤');
   await g.locator('#n2GrowthApply').click();assert.deepEqual(await read(),[29905,5000]);
   await dialog.getByRole('button',{name:'取消'}).click();assert.equal(await g.locator('#n2GrowthOption').inputValue(),'有电动车通勤');
   await g.locator('#n2GrowthApply').click();await dialog.getByRole('button',{name:'确认付款'}).click();
   assert.equal(await g.locator('#n2GrowthType').inputValue(),'travel');assert.deepEqual(await read(),[29055,5000]);
   await g.locator('#n2GrowthBack').click();
   await btn('wardrobe').click();
   const wardrobe=sheet.locator('#portraitCloset'), field=wardrobe.locator('[data-portrait-style]').first();
   const choice=await field.locator('option').last().getAttribute('value');
   await field.selectOption(choice);
   await wardrobe.locator('#btnSavePortraitStyle').click();await dialog.getByRole('button',{name:'取消'}).click();
   assert.equal(await field.inputValue(),choice);assert.deepEqual(await read(),[29055,5000]);
   await wardrobe.locator('#btnSavePortraitStyle').click();await dialog.getByRole('button',{name:'确认付款'}).click();
   assert.deepEqual(await read(),[28935,5000]);
   await p.evaluate(()=>N2Street.openShop(GameUI,'clothing'));
   const jacket=btn('buy-m321_hands_style');
   await view(jacket);const shopPos=await pos(jacket);
   await jacket.click();await btn('clothing-confirm').click();
   near(shopPos,await pos(jacket));assert.equal(await btn('clothing-new').isVisible(),true);
   assert.equal(await p.evaluate(()=>N2Items.getCount('m321_hands_style',N2.actor().id)),1);
   assert(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'inline confirmation, cancel, stale wallet, return anchor, preview and one purchase');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
