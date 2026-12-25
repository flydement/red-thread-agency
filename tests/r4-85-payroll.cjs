'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameEngine?.state&&window.N2Work&&window.R4DailyPanel);
  const result=await page.evaluate(()=>{
   const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:32,job:'社区网格员',wealthTier:2,status:'single'});
   s.members=[make('pay-a'),make('pay-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};delete s.n2PayrollSettledPeriod;
   N2.select(GameUI,'pay-a');const a=N2.profile('pay-a'),b=N2.profile('pay-b'),initial=[a.personalBalance,b.personalBalance];
   // Real legacy salary data must not be retold as a wallet deposit.
   b.salary={period:1,total:100,history:[{year:1,month:1,job:'社区网格员',amount:100,tier:2}]};
   e.saveGame();const oldNoJournal=!b.r4Wallet81;
   s.month=3;s.dayOfMonth=30;s.period=2;window.CountyChronicle.setAdults(e,false);e.advancePeriod('普通月初测试');
   const res={paid:[a,b].filter(p=>p.salary?.history?.[0]?.month===4).length},rows=[a,b].map(p=>p.r4Wallet81.rows.map(r=>[r.delta,r.kind]));
   const amount=[a.salary.history[0].amount,b.salary.history[0].amount],balanced=[a.personalBalance-initial[0],b.personalBalance-initial[1]];
   const same=[a,b].map(p=>JSON.stringify(p.r4Wallet81)),again=N2Work.monthly(),noDuplicate=[a,b].every((p,i)=>JSON.stringify(p.r4Wallet81)===same[i]);
   const write=e.writeLiveSave,stored=localStorage.getItem(e.currentSaveKey());s.month=5;e.writeLiveSave=()=>{throw Error('quota');};
   N2Work.monthly();const notDurable=stored===localStorage.getItem(e.currentSaveKey())&&[a,b].every((p,i)=>JSON.stringify(p.r4Wallet81)===same[i]);
   e.writeLiveSave=write;const retry=e.saveGame(),newRows=[a,b].map(p=>p.r4Wallet81.rows.map(x=>[x.kind,x.delta]));
   return {oldNoJournal,res,rows,amount,balanced,again,noDuplicate,notDurable,retry,newRows,months:[a,b].map(p=>p.r4Wallet81.months.map(x=>x.income))};
  });
  assert(result.oldNoJournal);assert.equal(result.res.paid,2);assert.deepEqual(result.balanced,result.amount);
  assert.deepEqual(result.rows,result.amount.map(x=>[[x,'salary']]));assert.equal(result.again.paid,0);assert(result.noDuplicate&&result.notDurable&&result.retry);
  assert.deepEqual(result.newRows,result.amount.map(x=>[['salary',x],['salary',x]]));assert.deepEqual(result.months,result.amount.map(x=>[x,x]));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.N2Work&&window.R4DailyPanel);
  const after=await page.evaluate(()=>{const e=GameEngine;N2.select(GameUI,'pay-b');const p=N2.profile('pay-b');M3Desk.open('growth');return {rows:p.r4Wallet81.rows.map(x=>[x.kind,x.delta]),again:N2Work.monthly().paid}});
  assert.equal(after.again,0);assert.deepEqual(after.rows,result.newRows[1]);await page.locator('[data-view-tab=trend]').click();assert.match(await page.locator('.r484-growth').innerText(),/月度收支趋势/);
  assert.deepEqual(errors,[]);console.log('PASS tracked and never-selected resident payroll journal, retry, reload, growth and no old-history backfill');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
