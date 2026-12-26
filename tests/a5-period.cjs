'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(10000);
    await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
    await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world);
    const batch=await page.evaluate(()=>{
      const ui=GameUI,e=GameEngine,counts={renders:0,world:0,writes:0,events:0};
      ui.setTab('dossiers');
      const count=(obj,key,metric)=>{
        const original=obj[key];
        obj[key]=function(...args){counts[metric]++;return original.apply(this,args)};
      };
      count(ui,'renderAll','renders');count(ui.world,'rebuildEntities','world');count(e,'writeLiveSave','writes');
      e.onChange(type=>{if(type==='member_added')counts.events++});
      counts.expected=e.streetRegistrationPlan().people.length;
      document.getElementById('registerAllStreet').click();
      return counts;
    });
    assert(batch.expected>5&&batch.events===batch.expected);
    assert.deepEqual([batch.renders,batch.world,batch.writes],[1,1,1]);
    const paid=await page.evaluate(()=>{
      const e=GameEngine,{money,walkIns,stats:{totalExpense}}=e.state;
      const write=e.writeLiveSave,fail=()=>{throw Error('quota')};
      e.writeLiveSave=fail;const no=e.seekVisitors();
      const rolled=!no.ok&&e.state.money===money&&JSON.stringify(e.state.walkIns)===JSON.stringify(walkIns);
      const pauseFailed=!e.togglePausedOrders(true).ok&&!e.state.pausedOrders;
      e.writeLiveSave=write;e.togglePausedOrders(true);
      const paused=!e.seekVisitors().ok&&e.state.money===money&&e.state.walkIns.length===walkIns.length;
      e.togglePausedOrders(false);
      return {rolled,paused,pauseFailed,ok:e.seekVisitors().ok,fee:money-e.state.money,exp:e.state.stats.totalExpense-totalExpense};
    });
    assert.deepEqual(paid,{rolled:true,paused:true,pauseFailed:true,ok:true,fee:60,exp:60});
    const period=await page.evaluate(()=>{
      const e=GameEngine,formalKey=e.currentSaveKey(),formal=localStorage.getItem(formalKey);
      e.enterSandbox('fresh');A5Residents.setup({cap:1});const guard=!e.seekVisitors().ok;
      R4Scheduler.setEnabled(e,true);e.state.period=2;
      e.saveGame();
      const write=e.writeLiveSave,plan=R4Autonomy.plan,events=[],day=e.state.day;
      let plans=0,writes=0;
      R4Autonomy.plan=function(...args){plans++;return plan.apply(this,args)};
      e.onChange(type=>events.push(type));
      const before=JSON.stringify(e.state),prior=localStorage.getItem(e.currentSaveKey());
      e.writeLiveSave=()=>{throw Error('quota')};
      const result=e.commitPeriod('fail');
      const rolled=!result.ok&&result.rolledBack&&!events.length&&JSON.stringify(e.state)===before&&localStorage.getItem(e.currentSaveKey())===prior;
      e.writeLiveSave=function(...args){writes++;return write.apply(this,args)};
      const retry=e.commitPeriod('retry');
      const advanced=retry.ok&&e.state.day===day+1&&e.state.period===0&&events.filter(t=>t==='time_advanced').length===1;
      R4Autonomy.plan=plan;
      const stage=JSON.parse(e.saveBaseline.get(e.currentSaveKey())).day===e.state.day;
      e.writeLiveSave=write;
      return {guard,rolled,advanced,stage,plans,writes,formal:formal===localStorage.getItem(formalKey)};
    });
    assert.deepEqual(period,{guard:true,rolled:true,advanced:true,stage:true,plans:2,writes:1,formal:true});
    await page.evaluate(()=>{
      const e=GameEngine;
      GameUI.closeModal();N2.select(GameUI,e.state.members[0].id);
      A5AutoPlay.setup({enabled:true,free:false});
      window.startPeriod=e.state.period;
      e.writeLiveSave=()=>{throw Error('quota')};
      A5AutoPlay.startIdle(GameUI);
      if(!A5AutoPlay.isIdleRunning())throw Error('idle failed to start');
    });
    await page.waitForFunction(()=>!A5AutoPlay.isIdleRunning());
    assert(await page.evaluate(()=>GameEngine.state.period===window.startPeriod&&!GameEngine.deferBatchSave));
    assert.deepEqual(errors,[]);console.log('PASS one render per batch, paid guest refresh, period rollback, autonomy retry, idle stop and slot isolation');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
