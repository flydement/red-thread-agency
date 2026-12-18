const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   const f=await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0],row=h.sandboxAdd(e,m.id,'male','F','all').row,peer=h.sandboxAdd(e,m.id,'male','M','all').row;
    Object.assign(row.person,{trust:55,deskBoundaryPreference:true,deskCommunityPreference:true,deskCoolingPreference:true,deskDisclosePreference:true,deskExitPreference:true,deskCommitPreference:true,deskMediationPreference:true});
    Object.assign(m.male,{trust:55,deskBoundaryPreference:false,deskDisclosePreference:true,deskCommitPreference:true});
    m.female.openRelationshipPreference=true;
    peer.person.deskMediationPreference=false;
    e.state.money=100000;e.saveGame();GameUI.manageSubTab='outside';GameUI.setTab('manage');
    return {mid:m.id,id:row.id,peer:peer.id,expense:e.state.stats.totalExpense,points:e.state.talkPoints};
   });
   const button=k=>p.locator('[data-office-act="paid_'+k+'"]');
   const paidClick=async(k,money)=>{await button(k).click();assert.ok((await p.locator('#officeFeedback').innerText()).includes('¥'+money));};
   await p.locator('[data-office-case="'+f.id+'"]').click();
   assert.equal(await p.locator('#officeTalk').isVisible(),true);
   assert.equal(await p.locator('#officeDisclose').isVisible(),true);
   assert.equal(await p.locator('#officePerson option[value="partner"]').count(),0);
   await paidClick('talk','200');
   assert.equal(await p.evaluate(f=>{
    const row=GameEngine.state.marriages.find(m=>m.id===f.mid).outsideRelations[0];return row.desk.rapport[row.person.id];
   },f),11);
   await button('extra').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/至少一人暂未同意/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),99800);
   await p.evaluate(f=>GameEngine.state.marriages.find(m=>m.id===f.mid).male.deskBoundaryPreference=true,f);
   await paidClick('extra','800');
   await p.locator('#officeInteraction').selectOption('community');
   assert.match(await button('extra').innerText(),/¥300/);
   await paidClick('extra','300');
   await button('maintain').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/有一方不愿参与/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),98700);
   await p.evaluate(f=>GameEngine.state.marriages.find(m=>m.id===f.mid).outsideRelations[1].person.deskMediationPreference=true,f);
   await paidClick('maintain','1,400');
   await p.locator('#officeInteraction').selectOption('cooling');await paidClick('extra','600');
   assert.equal(await button('disclose').isDisabled(),true);
   assert.equal(await button('maintain').isDisabled(),true);
   await p.evaluate(f=>{const e=GameEngine;e.state.day+=7;GameUI.openRelationshipCase(f.id);},f);
   await paidClick('disclose','3,500');
   assert.equal(await button('disclose').count(),0);
   await paidClick('proposal','4,800');
   assert.equal(await button('proposal').isDisabled(),true);
   assert.equal(await p.locator('#officeApply').isVisible(),true);
   assert.match(await p.locator('#officePlan').innerText(),/待你确认/);
   assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   const state=await p.evaluate(f=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===f.mid),r=m.outsideRelations[0];
    const snapshot={state:r.state,plan:r.desk.plan.kind,score:r.desk.peers[f.peer].score,pressure:r.desk.peers[f.peer].pressureScore??0,
     money:e.state.money,points:e.state.talkPoints,expense:e.state.stats.totalExpense,
     paid:r.decisions.filter(d=>d.act.startsWith('paid_')).map(d=>d.amount)};
    // Keeping the same row into a new partnership requires new consent.
    r.state='open';r.pendingNewPartner=true;r.consent.partner=null;
    GameUI.openRelationshipCase(f.id);
    return snapshot;
   },f);
   const charges=[200,800,300,1400,600,3500,4800],sum=charges.reduce((a,b)=>a+b,0);
   assert.deepEqual(state,{state:'discovered',plan:'open',score:18,pressure:0,money:100000-sum,points:f.points,expense:f.expense+sum,paid:charges});
   await paidClick('new_partner','2,200');
   assert.equal(await button('new_partner').count(),0);
   await p.reload();
   await p.locator('[data-tab="manage"]').click();
   await p.locator('[data-msub="outside"]').click();
   await p.locator('[data-office-case="'+f.id+'"]').click();
   await button('exit').click();
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   const end=await p.evaluate(f=>{
    const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===f.mid),archive=h.deskArchive(e).find(r=>r.id===f.id);
    return {present:m.outsideRelations.some(r=>r.id===f.id),money:e.state.money,expense:e.state.stats.totalExpense,note:archive.notes[0].text};
   },f);
   assert.equal(end.present,false);assert.equal(end.money,100000-sum-2200-1800);assert.equal(end.expense,f.expense+sum+2200+1800);assert.match(end.note,/¥1,800/);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'tab controls, nine paid routes, separate scores, refusals, cooldown, fees and history');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
