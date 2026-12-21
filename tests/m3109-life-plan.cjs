'use strict';
const assert=require('node:assert/strict'), path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;padding:12px}#modalSheet{max-width:760px;margin:auto}</style><div id="modalSheet"></div>');
  await p.addStyleTag({path:path.join(__dirname,'../styles-m3109-life-plan.css')});
  await p.evaluate(()=>{
   const actor={id:'a',age:26,job:'会计'},profile={work:{history:[{day:1}]}};
   window.fixture={actor,profile,enabled:true,balance:0};
   window.GameEngine={state:{day:1,n2:{profiles:{'p:a':profile}},m36Experience:{'p:a':{shared335:{}}}}};
   window.N2={actor:()=>actor,profile:()=>profile,save(){},credit(n,id,{source}){if(id!=='a'||source!=='personal')return false;fixture.balance+=n;return true;}};
   window.M3Experience={enabled:()=>fixture.enabled};
   window.testUI={escapeAttr:s=>s,openModal(s){document.getElementById('modalSheet').innerHTML=s;},renderAll(){},closeModal(){},toast(){}};
  });
  for(const f of ['m386ExperienceDetails.js','m3LifePlan.js'])await p.addScriptTag({path:path.join(__dirname,'../js',f)});
  await p.evaluate(()=>{fixture.enabled=false;M3LifePlan.open(testUI);});
  assert.equal(await p.locator('.m3109-plan-card').count(),3);
  assert.equal(await p.evaluate(()=>M3LifePlan.start('beauty').ok),false);
  await p.evaluate(()=>{fixture.enabled=true;M3LifePlan.open(testUI);});
  const cards=p.locator('.m3109-plan-card');assert.equal(await cards.count(),4);
  const [first,second]=await Promise.all([cards.nth(0).boundingBox(),cards.nth(1).boundingBox()]);
  assert.equal(first.y===second.y,width>=680);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('[data-m3-plan=beauty]').click();
  const claim=p.locator('#m3PlanClaim');
  assert(await claim.isDisabled());
  await p.evaluate(()=>{fixture.actor.job='脱衣舞女';M3LifePlan.open(testUI);});
  await claim.click();
  assert.equal(await p.evaluate(()=>M3LifePlan.claim().ok),false);
  assert.equal(await p.evaluate(()=>M3LifePlan.start('beauty').ok),false);
  await p.evaluate(()=>{
   GameEngine.state.day=8;
   const row=GameEngine.state.m36Experience['p:a'];
   for(let i=0;i<19;i++)row.shared335['p:peer'+i]='22';
   M3LifePlan.open(testUI);
  });
  await p.locator('[data-m3-plan=beauty]').click();
  assert(await claim.isDisabled());
  await p.evaluate(()=>{GameEngine.state.m36Experience['p:a'].shared335['p:last']='1';M3LifePlan.open(testUI);});
  await claim.click();
  await p.evaluate(()=>{GameEngine.state.day=15;M3LifePlan.open(testUI);});
  await p.locator('[data-m3-plan=beauty]').click();
  assert(await claim.isDisabled());
  await p.evaluate(()=>{fixture.profile.bodyFeastCount=1;M3LifePlan.open(testUI);});
  await claim.click();
  assert.equal(await p.evaluate(()=>M3LifePlan.view().tiers.beauty),3);
  assert.equal(await p.evaluate(()=>fixture.balance),930);
  assert.equal(await p.evaluate(()=>M3LifePlan.claim().ok),false);
  await p.evaluate(()=>{GameEngine.state.day=22;fixture.profile.work.history=[{day:22}];M3LifePlan.start('career');});
  assert.equal(await p.evaluate(()=>M3LifePlan.view().active.progress),0);
  await p.evaluate(()=>{fixture.profile.work.history.push({day:23},{day:24});GameEngine.state.day=24;});
  assert.equal(await p.evaluate(()=>M3LifePlan.claim().ok),true);
  assert.equal(await p.evaluate(()=>fixture.balance),1050);
  await p.close();console.log('PASS',width,height,'route flow, legacy goals, responsive cards');
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
