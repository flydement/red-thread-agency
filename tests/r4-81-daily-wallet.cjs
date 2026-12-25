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
   await page.evaluate(()=>{N2.select(GameUI,GameEngine.state.members[0].id)});
   await page.locator('[data-r481-open="daily"]').click();
   assert(await page.locator('[data-r481-action="work"]').isVisible());
   assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   await page.locator('[data-r491-filter=all]').click();await page.locator('[data-r481-action="wallet"]').click();
   assert(await page.locator('[data-r481-dir]').isVisible());
   assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   const r=await page.evaluate(()=>{
    const e=GameEngine,id=N2.selectedId(),p=N2.profile(id);const initial=p.personalBalance;
    const before=JSON.stringify(p.r4Wallet81);
    const work=N2.credit(123,id,{source:'personal',ledger:'work'})&&N2.save();
    const debit=N2.pay(40,id,{source:'personal'})&&N2.save();
    const success=p.r4Wallet81.rows.map(r=>[r.delta,r.kind]);const totals=p.r4Wallet81.months[0];
    const l=JSON.stringify(p.r4Wallet81);N2.save();const noDup=JSON.stringify(p.r4Wallet81)===l;
    const write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota');};N2.credit(77,id,{source:'personal',ledger:'daily'});
    const failed=!N2.save()&&JSON.stringify(p.r4Wallet81)===l;e.writeLiveSave=write;
    // Emulate an existing transaction's own rollback after a failed write.
    p.personalBalance-=77;N2.save();const unchanged=JSON.stringify(p.r4Wallet81)===l;
    const oldShared=e.state.money;N2.credit(55,id,{source:'shared',ledger:'work'});N2.save();const shared=e.state.money===oldShared+55&&JSON.stringify(p.r4Wallet81)===l;
    const oldActor=id;const other=e.state.members.find(x=>x.id!==id&&N2.playable(x));
    N2.select(GameUI,other.id);const separate=N2.profile(other.id).r4Wallet81.rows.length===0;
    N2.select(GameUI,oldActor);const same=JSON.stringify(N2.profile(id).r4Wallet81)===l;
    return {work,debit,success,totals:[totals.income,totals.expense],noDup,failed,unchanged,shared,separate,same,initial,final:p.personalBalance,baseline:!!before};
   });
   assert.deepEqual(r.success,[[ -40,'other'],[123,'work']]);assert.deepEqual(r.totals,[123,40]);assert.equal(r.final,r.initial+83);
   for(const x of ['work','debit','noDup','failed','unchanged','shared','separate','same','baseline'])assert(r[x],x);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.evaluate(()=>M3Desk.open('wallet'));
   await page.locator('[data-r481-dir]').selectOption('out');
   assert.match(await page.locator('[data-r481-rows]').innerText(),/40/);
   assert(!/123/.test(await page.locator('[data-r481-rows]').innerText()));
   if(width===390){
     await page.evaluate(()=>M3Desk.open('daily'));
     await page.locator('[data-r481-action="work"]').click();
     assert(await page.locator('#n2WorkDesk').isVisible());
     const rollback=await page.evaluate(()=>{
      const e=GameEngine,id=N2.selectedId(),p=N2.profile(id),oldSave=N2.save;
      const before=JSON.stringify(e.state);
      N2.save=()=>false;
      const work=N2Work.work(),workRestored=JSON.stringify(e.state)===before;
      p.personalTodo={day:e.state.day,done:{chat:true,help:true},claimed:false};
      const taskBefore=JSON.stringify(e.state),todo=N2.claimPersonalTodo(),todoRestored=JSON.stringify(e.state)===taskBefore;
      N2.save=oldSave;return [!work.ok,workRestored,!todo.ok,todoRestored];
     });
     assert.deepEqual(rollback,[true,true,true,true]);
     await page.locator('#n2WorkShift').click();
     const extra=await page.evaluate(()=>{
      const e=GameEngine,id=N2.selectedId(),p=N2.profile(id),row=p.r4Wallet81.rows[0],formal=JSON.stringify(p.r4Wallet81);
      const copy=e.enterSandbox('copy').ok;
      const credit=N2.credit(200,id,{source:'personal',ledger:'work'})&&N2.save();
      const sandboxDelta=N2.profile(id).r4Wallet81.rows[0].delta;
      const exited=e.exitSandbox().ok;
      const independent=JSON.stringify(N2.profile(id).r4Wallet81)===formal;
      return {kind:row.kind,delta:row.delta,copy,credit,sandboxDelta,exited,independent};
     });
     assert.equal(extra.kind,'work');assert(extra.delta>0);
     assert(extra.copy&&extra.credit&&extra.exited&&extra.independent);
     assert.equal(extra.sandboxDelta,200);
   }
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS',width,height,'daily sheet, saved journal, rollback, shared separation, reload and filtering');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
