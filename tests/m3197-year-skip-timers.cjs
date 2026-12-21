'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   await page.route('https://fonts.googleapis.com/**',route=>route.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9571/',{waitUntil:'domcontentloaded'});
   const setup=await page.evaluate(()=>{
    const e=GameEngine,normalKey=e.currentSaveKey(),normalRaw=localStorage.getItem(normalKey);
    if(!e.enterSandbox('fresh').ok)throw Error('Could not start sandbox');
    const activity=GAME_CONFIG.ACTIVITIES.find(a=>a.cost<e.state.money&&a.reqLevel<=e.state.level);
    const first=e.hostActivity(activity.id);
    if(!first.ok)throw Error(first.msg);
    const original=e.state.activityCooldowns[activity.id],initialOrders=e.state.commissions.map(row=>[row.id,row.daysLeft]);
    Object.assign(e.state.activityCooldowns,{auditZero:0,auditNegative:-1,auditUnknown:'legacy',auditLong:400});
    for(let i=0;i<3;i++)e.advancePeriod();
    window.__yearTimerAudit={activity,normalKey,normalRaw,beforeYear:e.state.day,money:e.state.money,
      orders:e.state.commissions.map(row=>[row.id,row.daysLeft])};
    GameUI.openSandboxModal();
    return {original,afterDay:e.state.activityCooldowns[activity.id],initialOrders,orders:window.__yearTimerAudit.orders};
   });
   assert.equal(setup.afterDay,setup.original-1);
   assert(setup.initialOrders.length>0);
   assert.deepEqual(setup.orders,setup.initialOrders.map(([id,n])=>[id,n-1]));
   await page.getByText('⏩ 时间快进',{exact:true}).click();
   await page.locator('#sbAdvanceYear').click();
   const year=await page.evaluate(()=>{
    const e=GameEngine,input=window.__yearTimerAudit,c=e.state.activityCooldowns;
    const during={skipped:e.state.day-input.beforeYear,cooldown:c[input.activity.id],long:c.auditLong,
     sentinel:[c.auditZero,c.auditNegative,c.auditUnknown],oldCommissions:e.state.commissions.filter(q=>input.orders.some(([id])=>id===q.id)).length,
     moneyUnchanged:e.state.money===input.money,formalPreserved:localStorage.getItem(input.normalKey)===input.normalRaw};
    const rerun=e.hostActivity(input.activity.id);
    return {during,rerun:rerun.ok};
   });
   assert.deepEqual(year.during,{skipped:360,cooldown:0,long:39,sentinel:[0,-1,'legacy'],oldCommissions:0,
     moneyUnchanged:true,formalPreserved:true});
   assert.equal(year.rerun,true);
   const failure=await page.evaluate(()=>{
    const e=GameEngine,key=e.currentSaveKey(),before=localStorage.getItem(key),day=e.state.day,set=Storage.prototype.setItem;
    const originalAge=e.ageAllCharactersForNewYear,oldDefer=e.deferBatchSave;
    let writes=0,nestedSaves=0;
    try{
     e.ageAllCharactersForNewYear=function(year){nestedSaves++;this.saveGame();return originalAge.call(this,year);};
     Storage.prototype.setItem=function(k,v){
      if(this===localStorage&&k===key){writes++;throw new DOMException('quota','QuotaExceededError');}
      return set.call(this,k,v);
     };
     const result=e.sandboxAdvanceOneYear();
     return {result,untouched:localStorage.getItem(key)===before&&e.saveBaseline.get(key)===before,
      exportable:JSON.parse(e.exportSaveJSON()).day===day+360,day:e.state.day-day,
      writes,nestedSaves,deferRestored:e.deferBatchSave===oldDefer};
    }finally{Storage.prototype.setItem=set;e.ageAllCharactersForNewYear=originalAge;}
   });
   assert.equal(failure.result.ok,false);
   assert.equal(failure.result.saved,false);
   assert.match(failure.result.msg,/不要刷新/);
   assert.equal(failure.untouched,true);
   assert.equal(failure.exportable,true);
   assert.equal(failure.day,360);
   assert.deepEqual([failure.nestedSaves,failure.writes,failure.deferRestored],[1,1,true]);
   await page.close();console.log('PASS year skip age-out and ordinary daily timers',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
