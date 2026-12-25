'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.GameUI&&window.N2&&window.R4LivingBudget);
   await page.evaluate(()=>{N2.select(GameUI,GameEngine.state.members.find(x=>N2.playable(x)).id);M3Desk.open('daily')});
   const legacy=await page.evaluate(()=>{const e=GameEngine,p=N2.profile(N2.selectedId()),before=p.personalBalance;delete p.r4LivingBudget85;e.state.day++;N2.save();return p.personalBalance===before&&!p.r4LivingBudget85;});assert(legacy,'old save without budget stays uncharged');
   await page.locator('[data-r491-filter=all]').click();await page.locator('[data-r481-action="budget"]').click();
   assert(await page.locator('[data-r485-enabled]').isVisible());
   assert(!(await page.locator('[data-r485-enabled]').isChecked()));
   assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   for(const [k,v] of Object.entries({housing:10,transport:5,food:15}))await page.locator('[data-r485-cost="'+k+'"]').fill(String(v));
   await page.locator('[data-r485-goal]').fill('100000');
   await page.locator('[data-r485-enabled]').check();
   await page.locator('[data-r485-form] button[type=submit]').click();
   const result=await page.evaluate(()=>{
     const e=GameEngine,id=N2.selectedId(),p=N2.profile(id),q=()=>R4LivingBudget.read(p),day=e.state.day,initial=p.personalBalance,shared=e.state.money;
     const enabled=q().enabled&&q().lastDay===day&&q().rows.length===0;
     e.state.day++;const ok=N2.save();const paid=p.personalBalance===initial-30&&q().rows[0].paid===30&&q().rows[0].day===day+1;
     const ledger=p.r4Wallet81.rows[0].kind==='living'&&p.r4Wallet81.rows[0].delta===-30;
     const same=JSON.stringify(q());N2.save();const duplicate=JSON.stringify(q())===same;
     e.state.day++;const write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};
     const fail=!N2.save()&&p.personalBalance===initial-30&&JSON.stringify(q())===same;
     e.writeLiveSave=write;
     const retry=N2.save()&&p.personalBalance===initial-60&&q().rows.length===2;
     const growth=p.r4Growth84?.points?.[0]?.balance===p.personalBalance;
     const other=e.state.members.find(x=>x.id!==id&&N2.playable(x)),otherWallet=N2.profile(other.id).personalBalance;
     // Simulate sufficiently low funds, with no debt and no back charge.
     p.personalBalance=5;N2.save();e.state.day++;N2.save();
     const insufficient=p.personalBalance===5&&q().rows[0].paid===0&&q().rows[0].due===30&&q().lastDay===e.state.day;
     N2.credit(100,id,{source:'personal'});N2.save();
     const debtFree=p.personalBalance===105;
     const noShared=e.state.money===shared,independent=N2.profile(other.id).personalBalance===otherWallet&&!R4LivingBudget.read(N2.profile(other.id)).enabled;
     const formal=JSON.stringify(q());const copy=e.enterSandbox('copy').ok;
     e.state.day++;N2.save();const changed=R4LivingBudget.read(N2.profile(id)).lastDay===e.state.day;
     const out=e.exitSandbox().ok&&JSON.stringify(R4LivingBudget.read(N2.profile(id)))===formal;
     return {enabled,ok,paid,ledger,duplicate,fail,retry,growth,insufficient,debtFree,noShared,independent,copy,changed,out};
   });
   for(const [k,v] of Object.entries(result))assert(v,k);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.GameUI&&window.N2&&window.R4LivingBudget);
   await page.evaluate(()=>M3Desk.open('budget'));
   assert(await page.locator('[data-r485-enabled]').isChecked());
   assert.match(await page.locator('[data-r485-history]').innerText(),/余额不足/);
   if(width===390){
      const extra=await page.evaluate(()=>{
       const e=GameEngine,id=N2.selectedId(),p=N2.profile(id),day=e.state.day,previous=p.personalBalance;
       e.state.period=2;e.advancePeriod('测试普通日结');
       const realDay=e.state.day===day+1&&p.personalBalance===previous-30&&R4LivingBudget.read(p).lastDay===day+1;
       const other=e.state.members.find(x=>x.id!==id&&N2.playable(x));
       N2.select(GameUI,other.id);const op=N2.profile(other.id),otherBefore=op.personalBalance;
       R4LivingBudget.configure(other.id,{enabled:true,costs:{housing:10,transport:5,food:15},goal:0});
       N2.select(GameUI,id);
       const copies=FamilyLife.roster(e).get(other.id)||[other];for(const x of copies)x.dead=true;
       e.state.day++;N2.save();
       const skip=op.personalBalance===otherBefore&&R4LivingBudget.read(op).lastDay===e.state.day&&R4LivingBudget.read(op).rows.length===0;
       for(const x of copies)x.dead=false;
       const before=p.personalBalance;N2.credit(100,id,{source:'personal',ledger:'work'});e.state.day++;N2.save();
       const merged=p.personalBalance===before+70&&p.r4Wallet81.rows[0].kind==='living'&&p.r4Wallet81.rows[0].delta===-30&&p.r4Wallet81.rows[1].delta===100&&p.r4Wallet81.rows[1].kind==='work';
       return {realDay,skip,merged};
      });
      for(const [k,v] of Object.entries(extra))assert(v,k);
   }
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS R4.85',width,height,'opt-in, actual charges, no duplicate/debt, rollback, wallet ledger, actor/save isolation');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
