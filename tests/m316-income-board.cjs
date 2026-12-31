'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:320,height:760},{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const p=await browser.newPage({viewport});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   const url=process.env.BASE_URL||'http://127.0.0.1:8995';
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.GameUI?.world);
   const balances=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');e.state.day=4;
    const a=Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),{name:'招工甲',age:28,status:'single',rareOccName:''});
    e.state.members=[a];N2.select(GameUI,a.id);N2.setWalletMode(a.id,'shared');N2Town.travel('market');
    return [e.state.money,N2.balance(a.id,'personal')];
   });
   const open=()=>p.locator('[data-m3-income]:visible').click();
   const close=()=>p.locator('#m3IncomeClose').click();
   const work=id=>p.locator('[data-m3-income-id='+id+']');
   const action=id=>p.locator('[data-m3-income-act='+id+']');
   const filter=id=>p.locator('[data-m3-income-filter='+id+']');
   const day=n=>p.evaluate(n=>{GameEngine.state.day=n;N2.save();GameUI.renderAll();},n);
   const sheet=p.locator('#m3Income');
   await open();assert.match(await sheet.innerText(),/文创市集盘货[\s\S]*限时至第 4 天/);
   assert.equal(await p.evaluate(()=>M3Income.act('hire','night-close').ok),false);
   await filter('nearby').click();assert.equal(await work('creative-stock').count(),0);assert.equal(await work('sort').count(),1);
   assert.equal(await filter('nearby').getAttribute('aria-pressed'),'true');
   await filter('available').click();assert.equal(await work('sort-lead').count(),0);
   assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   await work('creative-stock').click();assert.match(await sheet.innerText(),/第 6 天截止/);
   await sheet.locator('[data-m3-income-travel]').click();await action('shift').click();
   assert.ok(await action('shift').isDisabled());await action('askDrop').click();
   assert.match(await sheet.innerText(),/已完成的 1 班不会发薪/);await sheet.locator('[data-m3-income-keep]').click();
   await close();await day(5);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   await p.locator('[data-tab=manage]').click();await p.locator('[data-n2-section=todo]').click();
   assert.match(await p.locator('[data-m3-income]:visible').innerText(),/兼职 1\/2 班/);
   await open();assert.match(await sheet.innerText(),/文创市集盘货/);await action('shift').click();
   await close();assert.match(await p.locator('[data-m3-income]:visible').innerText(),/兼职工资可领 · ¥425/);
   await open();await action('claim').click();
   assert.match(await sheet.innerText(),/夜市收摊协助/);
   assert.deepEqual(await p.evaluate(()=>[GameEngine.state.money,N2.balance(N2.actor().id,'personal')]),[balances[0],balances[1]+425]);
   assert.equal(await p.evaluate(()=>M3Income.act('claim').ok),false);
   await work('station').click();await close();await day(8);
   await open();assert.match(await sheet.innerText(),/剩余可到岗 1 天，还需 3 班/);
   assert.equal(await action('shift').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS M3.16 rotating listings, filters, saved job, cancellation, deadline and task shortcut',viewport.width,viewport.height);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
