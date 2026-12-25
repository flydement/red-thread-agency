'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8975',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state&&GameUI.world);
   const ids=await p.evaluate(()=>{
    const e=GameEngine,s=e.state;
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{name,gender,age:30,status:'single',wealthTier:2,needsParentConfirm:false});
    const a=mk('报名本人','M'),b=mk('邻居','M'),c=mk('邻居配偶','F');
    s.members=[a];s.marriages=[{id:'n2_test_home',male:b,female:c,satisfaction:75,compatibility:70,children:[]}];
    s.friends=[];s.dating=[];s.day=15;s.money=30000;s.level=99;
    const county=CountyChronicle.data(s);county.lastAgenda=-100;
    const plan=CountyChronicle.plan(e,CountyChronicle.programs[0].id);if(!plan.ok)throw Error(plan.msg);
    e.saveGame();GameUI.renderAll();
    return {id:a.id,peer:b.id,program:county.program.runId,day:county.program.day,money:s.money};
   });
   const el=s=>p.locator(s);
   const state=()=>p.evaluate(()=>({money:GameEngine.state.money,balance:N2.profile(N2.actor().id).balance}));
   const view=async()=>el('.desk-tabs button[data-tab=manage]').click();
   const action=(key)=>el('[data-n2-event-act='+key+']');
   await el('#n2ActorButton').click();await el('#n2ActorSelect').selectOption(ids.id);await el('#n2ActorConfirm').click();
   await view();await action('signup').click();
   assert.equal(await action('attend').count(),0);
   assert.equal(await p.evaluate(ids=>{const next=N2.people().find(x=>x.id===ids.peer);const saved=GameEngine.state.n2.actorId;GameEngine.state.n2.actorId=next.id;const wrong=N2.personalEvent(ids.program,'attend').ok;GameEngine.state.n2.actorId=saved;return wrong;},ids),false);
   await p.evaluate(day=>{GameEngine.state.day=day;GameEngine.saveGame();GameUI.renderAll();},ids.day);
   await action('attend').click();
   assert.equal(await action('claim').count(),0);
   assert.deepEqual(await state(),{money:ids.money,balance:20000});
   await p.evaluate(()=>{CountyChronicle.settle(GameEngine);GameEngine.saveGame();GameUI.renderAll();});
   const agency=(await state()).money;
   await action('claim').click();
   assert.deepEqual(await state(),{money:agency,balance:20080});
   assert.equal(await p.evaluate(id=>N2.personalEvent(id,'claim').ok,ids.program),false);
   await el('#pane-manage [data-n2-tab=dossiers]').click();
   await el('#pane-dossiers .n2-person-main[data-n2-person="'+ids.peer+'"]').click();
   await el('[data-n2-relative=talk]').click();
   await el('#n2RelativeClose').click();
   await view();
   await el('#pane-manage [data-n2-tab=marriages]').click();
   await el('#pane-marriages [data-n2-family=n2_test_home]').click();
   await el('#n2FamilyVisit').click();
   await el('#n2FamilyClose').click();
   await view();await el('#n2ClaimPersonalTodo').click();
   assert.deepEqual(await state(),{money:agency,balance:20125});
   const viewSaved=await p.evaluate(ids=>({event:N2.profile(ids.id).communityParticipation[ids.program].stage,done:N2.profile(ids.id).personalTodo.claimed}),ids);
   assert.deepEqual(viewSaved,{event:'claimed',done:true});
   assert.equal(await el('#n2ClaimPersonalTodo').count(),0);
   await p.reload({waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.GameEngine?.state&&window.N2?.actor());
   assert.deepEqual(await state(),{money:agency,balance:20125});
   assert.equal(await p.evaluate(id=>N2.personalEvent(id,'claim').ok,ids.program),false);
   assert.deepEqual(errors,[]);
   console.log('PASS personal event RSVP, day-of attendance, real settlement, rewards separated, personal goals via chat and visit:',width,height);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
