'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--disable-gpu']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.R4DailyPanel&&window.R4TownProgress);
   await page.evaluate(()=>{
    const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:35,job:'社区网格员',wealthTier:2,status:'single'});
    s.members=[make('desk-a'),make('desk-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};CountyChronicle.setAdults(e,false);
    N2.select(GameUI,'desk-a');const p=N2.profile('desk-a');p.personalBalance=500;p.personalTodo={day:s.day,claimed:true,done:{chat:true,help:true}};N2.save();
    assertDummy();function assertDummy(){if(!N2.credit(120,'desk-a',{source:'personal',ledger:'work'})||!N2.save())throw Error('credit');if(!N2.pay(45,'desk-a',{source:'personal',ledger:'living'})||!N2.save())throw Error('debit');}
    p.r4LivingBudget85={enabled:true,lastDay:s.day,costs:{housing:120,transport:50,food:50},goal:0,rows:[]};N2.save();
   });
   const workbench=page.locator('#m3Desk');assert(await workbench.isVisible());if(width<=900)assert(await workbench.evaluate(el=>el.getBoundingClientRect().height>=44&&el.getBoundingClientRect().width>=44));await workbench.click();
   const board=page.locator('#m3Board'),fit=async()=>assert(await board.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'overflow '+width);
   // the directory line, then one line of pins that scrolls sideways instead of wrapping
   const oneLine=()=>board.locator('.r4101-launchpad').evaluate(e=>{
    const h=x=>x.getBoundingClientRect(),pins=[...e.querySelectorAll('.r4101-pin')],row=h(e.querySelector('.r4101-quick-pins')),now=pins.find(x=>x.getAttribute('aria-pressed')==='true');
    return h(e.querySelector('.r4101-catalog')).height<=60&&h(e).height<=100&&pins.length>1&&new Set(pins.map(x=>Math.round(h(x).top))).size===1&&(!now||h(now).left>=row.left-1&&h(now).right<=row.right+1);
   });
   const state=()=>page.evaluate(()=>JSON.stringify(GameEngine.state));const before=await state();
   assert(await oneLine(),'one line at the top');
   await fit();assert(await board.locator('.r4101-current').innerText().then(x=>x.includes('今日行动')));
   await board.locator('.r4101-catalog summary').click();
   await board.locator('[data-r4101-find]').fill('职业');
   assert(await board.locator('[data-view-id=career]').isVisible());assert(!(await board.locator('[data-view-id=housing]').isVisible()));
   await board.locator('[data-r4101-find]').fill('找不到的项目');assert(await board.locator('[data-r4101-no-match]').isVisible());
   await board.locator('[data-r4101-find]').fill('');await board.locator('[data-view-id=career]').click();assert(await board.locator('.r486-career').isVisible());await fit();assert(await oneLine(),'one line on every page');
   await board.locator('[data-view-id=daily]').click();
   await board.locator('[data-r491-filter=done]').click();assert(await board.locator('[data-r481-action=todo]').isVisible());
   assert(!(await board.locator('[data-r481-action=budget]').isVisible()));
   await board.locator('[data-r491-filter=focus]').click();
   await board.locator('[data-r4101-action-query]').fill('预算');
   assert(await board.locator('[data-r481-action=budget]').isVisible());
   assert.match(await board.locator('[data-r481-action=budget]').locator('xpath=ancestor::article').innerText(),/预算缺口/);
   await board.locator('[data-r4101-action-query]').fill('不存在');assert(await board.locator('[data-r491-empty]').isVisible());
   await board.locator('[data-r4101-action-clear]').click();await board.locator('.r4101-catalog summary').click();await board.locator('[data-view-id=wallet]').click();await fit();
   await board.locator('[data-r4101-period]').selectOption('1');await board.locator('[data-r481-dir]').selectOption('in');
   assert.match(await board.locator('[data-r4101-wallet-summary]').innerText(),/120/);assert.match(await board.locator('[data-r481-rows]').innerText(),/120/);
   await board.locator('[data-r4101-wallet-query]').fill('工作');assert.match(await board.locator('[data-r4101-wallet-summary]').innerText(),/1 笔/);
   await board.locator('[data-r4101-wallet-reset]').click();await board.locator('[data-r4101-order]').selectOption('amount');await board.locator('[data-r481-dir]').selectOption('in');
   assert.match(await board.locator('[data-r481-rows] .r481-row').first().innerText(),/120/);
   await board.locator('.r4101-catalog summary').click();await board.locator('[data-view-id=town]').click();
   assert.equal(await board.locator('[data-town-scene-row]').count(),await page.evaluate(()=>Object.keys(GAME_CONFIG.SCENES).length));
   await board.locator('[data-town-scene-query]').fill('公园');assert(await board.locator('[data-town-scene-row]:visible').count()>0);
   await board.locator('[data-town-scene-query]').fill('没有这个街区');assert.match(await board.locator('[data-town-scene-count]').innerText(),/没有匹配/);
   await board.locator('[data-town-scene-query]').fill('');await board.locator('[data-town-scene-status]').selectOption('stamped');
   assert.equal(await board.locator('[data-town-scene-row]:visible').count(),await page.evaluate(()=>Object.keys(GAME_CONFIG.SCENES).filter(k=>N2Town.read(k).stamp).length));await fit();
   assert.equal(await state(),before,'navigation and filters must be read-only');
   await board.locator('[data-town-scene-status]').selectOption('');await board.locator('[data-town-action="visit-scene|park"]').click();
   assert.equal(await page.evaluate(()=>GameEngine.state.currentScene),'park');
   if(width===390){await page.evaluate(()=>M3Desk.open('daily'));await page.screenshot({path:'/tmp/r4101-daily.png'});}
   await page.evaluate(()=>{N2.select(GameUI,'desk-b');M3Desk.open('wallet');});
   assert(!/120/.test(await board.locator('[data-r481-rows]').innerText()));await fit();
   await page.evaluate(()=>{N2.select(GameUI,null);M3Desk.open();});
   assert(await board.locator('[data-view-id=population]').isVisible());assert.equal(await board.locator('[data-view-id=daily]').count(),0);
   await fit();
   await page.evaluate(()=>{GameEngine.state.money+=23;M3Desk.open('saves');});
   assert.match(await board.locator('[data-r4101-save-state]').innerText(),/未写入/);
   await page.evaluate(()=>{GameEngine.deferBatchSave=true;M3Desk.open('saves');});
   await board.locator('[data-save]').click();
   assert.match(await board.locator('[data-r4101-save-state]').innerText(),/正在批量处理/);
   assert.match(await board.locator('[data-content] > [role=status]').innerText(),/尚未实际写入/);
   await page.evaluate(()=>{GameEngine.deferBatchSave=false;M3Desk.open('saves');});
   await board.locator('[data-save]').click();assert.match(await board.locator('[data-r4101-save-state]').innerText(),/已写入本机/);
   await fit();assert.deepEqual(errors,[]);await page.close();
   console.log('PASS R4.101',width,height,'launchpad, wallet totals, daily search, budget, town search, read-only and role isolation');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
