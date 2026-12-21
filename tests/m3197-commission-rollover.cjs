'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[390,844],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const reached=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state;
   const a={...e.generateRandomCharacter('shop',{forceRandom:true,youngAdult:true,gender:'F'}),id:'commission-a',name:'验收',age:29,status:'single'};
   s.members=[a];s.marriages=[];s.dating=[];s.friends=[];s.day=4;
   N2.select(GameUI,a.id);const prof=N2.profile(a.id);prof.personalBalance=1e9;
   const accepted=N2Town.acceptRequest('delivery');
   for(const [,place] of N2Town.requests().offer.steps)N2Town.travel(place);
   const ready=N2Town.requests().ready;
   const blocked=N2Town.claimRequest();
   prof.personalBalance=10000;s.period=2;e.advancePeriod('audit');
   const current=N2Town.requests();N2Town.openRequests(GameUI);
   return {accepted,ready,blocked,day:e.state.day,pending:current.pending.map(o=>[o.id,o.cycle]),hasAccepted:current.hasAccepted};
  });
  assert.equal(reached.accepted.ok,true);assert.equal(reached.ready,true);assert.equal(reached.blocked.ok,false);assert.equal(reached.day,5);
  assert.deepEqual(reached.pending,[['delivery',0]]);assert.equal(reached.hasAccepted,false);
  const oldClaim=p.locator('[data-n2-request-claim-cycle="0"]');
  assert(await oldClaim.isEnabled());
  await p.locator('[data-n2-neighborhood-request="help"]').click();
  const state=await p.evaluate(()=>({current:N2Town.requests().offer.id,pending:N2Town.requests().pending.length,
   bank:N2.profile('commission-a').neighborhoodPendingRequests.length}));
  assert.deepEqual(state,{current:'help',pending:1,bank:1});
  await p.reload({waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{N2Town.openRequests(GameUI);window.saveDefault=N2.save;N2.save=()=>false;});
  await oldClaim.click();
  const check=()=>p.evaluate(()=>({balance:N2.balance('commission-a','personal'),pending:N2Town.requests().pending.length}));
  assert.deepEqual(await check(),{balance:10000,pending:1});
  await p.evaluate(()=>{N2.save=window.saveDefault;});
  await oldClaim.click();
  assert.deepEqual(await check(),{balance:10140,pending:0});
  assert.equal(await p.evaluate(()=>N2Town.claimRequest(0).ok),false);
  const legacy=await p.evaluate(()=>{
   const e=GameEngine,np=N2.profile('commission-a');
   // Incomplete old offers cannot be filled using travel from the next cycle.
   e.state.day=9;np.neighborhoodRequest={id:'delivery',cycle:1,done:['visit:teachers'],claimed:false};
   N2Town.travel('park');
   const incomplete={ok:N2Town.claimRequest(1).ok,pending:N2Town.requests().pending.length};
   // An old save with both dated completion ticks is recoverable without taking a new request.
   np.neighborhoodRequest={id:'delivery',cycle:1,done:['visit:teachers','visit:park'],claimed:false};
   const restored=N2Town.claimRequest(1);
   return {incomplete,restored:restored.ok,balance:np.personalBalance,duplicate:N2Town.claimRequest(1).ok};
  });
  assert.deepEqual(legacy,{incomplete:{ok:false,pending:0},restored:true,balance:10280,duplicate:false});
  await p.close();console.log('PASS banked commission rewards and legacy rollover',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
