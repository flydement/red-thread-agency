'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.GameEngine?.state && window.M3Desk);
    const before=await page.evaluate(()=>{
      const e=GameEngine, normal=e.currentSaveKey();
      const original=localStorage.getItem(normal);
      if(!e.enterSandbox('fresh').ok) throw Error('sandbox unavailable');
      const s=e.state, year=s.year, day=s.day;
      const seed=s.members.find(p=>p.age>=18);
      for(let i=s.members.length;i<1000;i++) {
        s.members.push({...structuredClone(seed),id:'loadtest-'+i,name:'测试人物'+i,age:25});
      }
      R4Scheduler.setIntervalDays(e,7);
      for(let i=0;i<5;i++){
        s.stats.totalIncome+=100;
        const result=e.sandboxAdvanceOneYear();
        if(!result.ok)throw Error(result.msg);
      }
      const raw=R4Save.exportSave(e).raw;
      if(!R4Save.preflight(raw).ok || !R4Save.migrate(raw).ok)throw Error('preflight');
      return {year,day,unchanged:original===localStorage.getItem(normal),bytes:new TextEncoder().encode(raw).length};
    });
    assert(before.unchanged);
    await page.reload({waitUntil:'domcontentloaded'});
    const result=await page.evaluate(()=>{
      const e=GameEngine,s=e.state;
      return [e.isSandbox(),s.year,s.day,new Set(s.members.map(p=>p.id)).size,
        s.members.find(p=>p.id==='loadtest-999')?.age,R4Scheduler.getConfig(e).intervalDays,
        s.r453Ledger.rows.map(r=>r.income)];
    });
    assert.deepEqual(result,[true,before.year+5,before.day+1800,1000,30,7,[100,100,100,100,100]]);
    // Also cross a calendar boundary by the ordinary settlement path.
    await page.evaluate(()=>GameUI.openSandboxModal());
    await page.locator('#r4AutonomyEnabled').check();
    await page.locator('#r455Frequency').selectOption('3');
    const boundary=await page.evaluate(()=>{
      const e=GameEngine, s=e.state, cfg=R4Scheduler.getConfig(e);
      const year=s.year, prior=s.stats.totalIncome;
      s.dayOfMonth=30;
      s.month=12;
      s.stats.totalIncome+=111;
      e.settleNewDay();
      const row=s.r453Ledger.rows[0];
      return [cfg.enabled,cfg.intervalDays,s.year-year,row.year===year,row.month,
        row.income===s.annualReports[0].totalIncome-prior];
    });
    assert.deepEqual(boundary,[true,3,1,true,12,true]);
    assert.deepEqual(errors,[]);
    console.log('PASS 1000 members, five sandbox year jumps, ledger, export, reload and isolation',before.bytes);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
