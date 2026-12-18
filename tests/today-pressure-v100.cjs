'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9021',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    CountyChronicle.sandboxStory(e,'family');
    const [m,n]=e.state.marriages,h=HouseholdRelations;
    n.forced=m.forced=false;
    for(const [home,lead] of [[m,'female'],[m,'male'],[n,'male']]){
      const out=h.sandboxAdd(e,home.id,lead,'F','partner_no');
      if(!out.ok||!h.sandboxReveal(e,home.id).ok||!h.resolve(e,home.id,out.row.id,'pressure').ok)throw Error('pressure fixture');
    }
    Object.assign(m,{forced:false,satisfaction:94,compatibility:92});
    for(const p of [m.male,m.female,n.female])Object.assign(p,{age:31,countyHouseholdPressure:true,
      privateDailyIntimacyPreference:undefined,privateCompanionIntimacyPreference:undefined,neighborDeepPreference:undefined,neighborAffairPreference:undefined,
      intimacyConfirmed:false});
    e.state.money=2500;e.saveGame();GameUI.renderAll();GameUI.setTab('marriages');
    return {mid:m.id,a:m.male.id,b:m.female.id,c:n.female.id,expense:Number(e.state.stats.totalExpense)||0};
   });
   await p.locator(`.married-avatar-wrap[data-profile-married="${seed.mid}:male"]`).click();
   const purchase=p.locator('#profileBuyTodayPressure');
   await purchase.click();
   assert.match(await p.locator('#profileTodayPressureStatus').innerText(),/¥500/);
   assert.equal(await purchase.isDisabled(),true);
   const pair=p.locator('#profileSpouseIntimacy');
   await pair.locator('summary').click();
   assert.match(await pair.locator('[role=status]').innerText(),/外部压力/);
   const verify=()=>p.evaluate(({mid,a,b,c})=>{
    const e=GameEngine,x=TodayPressure,[m,n]=e.state.marriages;
    const ctx=PrivatePartnerDaily.view(e,a);
    return {blocked:[m.male,m.female,n.female].map(p=>x.blocked(e,p)),dayGlobal:x.sandbox(e),
      original:m.male.countyHouseholdPressure,money:e.state.money,expense:e.state.stats.totalExpense,
      daily:ctx.reliefIds,spouse:SpouseIntimacy.view(e,mid,a)?.reason};
   },seed);
   let x=await verify();
   assert.deepEqual(x.blocked,[false,true,true]);assert.equal(x.original,true);
   assert.equal(x.money,2000);assert.equal(x.expense,seed.expense+500);assert.deepEqual(x.daily,[seed.b]);
   await p.locator('#btnCloseProfile').click();
   await p.evaluate(()=>GameUI.openSandboxModal());
   const toggle=p.locator('#sbTodayNoPressure');
   await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'true');
   x=await verify();assert.deepEqual(x.blocked,[false,false,false]);assert.equal(x.spouse,'');assert.deepEqual(x.daily,[]);assert.equal(x.money,2000);
   const legacy=await p.evaluate(({mid,a,b})=>{
    const e=GameEngine,m=e.state.marriages[0];m.spouseIntimacyPrefs={female:'no'};
    const result=CountyChronicle.invitePrivateStory(e,mid,true);
    const paired=SpouseIntimacy.view(e,mid,a).canAct,daily=PrivatePartnerDaily.view(e,a).reason;
    delete m.spouseIntimacyPrefs;m.forced=true;
    const forced=SpouseIntimacy.view(e,mid,a).reason;
    m.forced=false;return [result.ok,paired,daily,forced];
   },seed);
   assert.deepEqual(legacy.slice(0,2),[false,false]);assert.match(legacy[2],/不同意/);assert.match(legacy[3],/受压婚姻/);
   await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'false');
   assert.deepEqual((await verify()).blocked,[false,true,true]);
   await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'true');
   await p.reload({waitUntil:'domcontentloaded'});
   x=await verify();assert.equal(x.dayGlobal,true);assert.deepEqual(x.blocked,[false,false,false]);
   await p.evaluate(()=>GameEngine.settleNewDay());
   x=await verify();assert.equal(x.dayGlobal,false);assert.deepEqual(x.blocked,[true,true,true]);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'personal fee and expiry, sandbox setting persists for the day, refusal unaffected');
   await p.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
