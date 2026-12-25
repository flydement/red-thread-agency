'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.N2&&window.R4Enterprise);
   await page.evaluate(()=>{N2.select(GameUI,GameEngine.state.members.find(p=>N2.playable(p)).id);const p=N2.profile(N2.selectedId());p.personalBalance=50000;N2.save();M3Desk.open('daily')});
   await page.locator('[data-r491-filter=all]').click();await page.locator('[data-r481-action="enterprise"]').click();
   assert(await page.locator('.r487-enterprise').isVisible());
   assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   await page.locator('[data-r487-action="buy"]').click();
   await page.locator('[data-r487-action="supply"][data-qty="40"]').click();
   await page.locator('[data-r487-action="hire"]').click();
   const result=await page.evaluate(()=>{
    const e=GameEngine,id=N2.selectedId(),p=N2.profile(id),r=R4Enterprise,ctx=r.context(),act=(k,m,n)=>r.action(ctx,k,m,n,e.state.day),b=()=>r.read(p).stall;
    const agency=e.state.money,initial=p.personalBalance,owned=b(),planned=r.forecast('stall',owned),raw=JSON.stringify(p.r4Enterprise87),ledger=JSON.stringify(p.r4Wallet81);
    const write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};
    const rollback=!act('stall','open').ok&&p.personalBalance===initial&&JSON.stringify(p.r4Enterprise87)===raw&&JSON.stringify(p.r4Wallet81)===ledger;
    e.writeLiveSave=write;
    const actual=act('stall','open').ok&&p.personalBalance===initial+planned.net&&b().stock===owned.stock-planned.sales&&b().rows[0].net===planned.net;
    const classification=p.r4Wallet81.rows[0].delta===planned.net&&p.r4Wallet81.rows[0].kind==='enterprise_income';
    const duplicate=!act('stall','open').ok&&b().rows.length===1;
    const upgrade=act('stall','upgrade').ok&&b().level===2&&p.r4Wallet81.rows[0].kind==='enterprise_cost';
    const others=['tea','store'].every(k=>act(k,'buy').ok&&act(k,'supply',20).ok&&!act(k,'open').ok&&N2Town.travel(r.catalog[k].scene).ok&&act(k,'open').ok);
    const noShared=e.state.money===agency,independent=Object.keys(r.read(N2.profile(e.state.members.find(x=>x.id!==id&&N2.playable(x)).id))).length===0;
    const formal=JSON.stringify(r.read(p));const copy=e.enterSandbox('copy').ok;
    const sandbox=r.action(r.context(),'stall','dismiss',0,e.state.day).ok&&r.read(N2.profile(id)).stall.staff===0;
    const out=e.exitSandbox().ok&&JSON.stringify(r.read(N2.profile(id)))===formal;
    const stale=!act('stall','hire').ok;
    return {rollback,actual,classification,duplicate,upgrade,others,noShared,independent,copy,sandbox,out,stale};
   });
   for(const [k,v] of Object.entries(result))assert(v,k);
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.R4Enterprise);
   await page.evaluate(()=>M3Desk.open('enterprise'));assert.match(await page.locator('.r487-enterprise').innerText(),/已拥有 3\/3/);
   assert(await page.locator('[data-r487-action="open"]').isDisabled());
   if(width===390){await page.locator('[data-r487-travel]').click();assert.equal(await page.evaluate(()=>GameEngine.state.currentScene),'market');assert(await page.locator('.r487-enterprise').isVisible());}
   assert.deepEqual(errors,[]);await page.close();console.log('PASS R4.87',width,height,'three businesses, real revenue/cost, no duplication, rollback, isolated sandbox & reload');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
