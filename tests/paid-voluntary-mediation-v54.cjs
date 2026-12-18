const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,hidden] of [[320,760,true],[390,844,false],[844,390,true],[1280,900,false]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   const f=await p.evaluate(hidden=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.male.orientation='hetero';e.state.money=40000;
    let res;
    if(hidden){
     const ch=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
     Object.assign(ch,{age:28,orientation:'hetero',status:'single',needsParentConfirm:false});e.state.members.push(ch);
     res=h.inviteSecret(e,m.id,'male',ch.id,'force');
    }else res=h.inviteOpen(e,m.id,'male','F',{force:true});
    if(!res.ok)throw Error(res.msg);
    const r=res.row;
    Object.assign(r.person,{age:28,trust:55,deskVoluntaryPreference:false});
    const cash=e.state.money;
    r.contactPausedUntil=e.state.day+1;
    if(h.deskAction(e,r.id,'paid_voluntary').ok||e.state.money!==cash)throw Error('cooling period bypassed');
    delete r.contactPausedUntil;
    e.state.money=9999;
    if(h.deskAction(e,r.id,'paid_voluntary',{},()=>{throw Error('asked when unable to pay');}).ok||e.state.money!==9999)throw Error('insufficient funds');
    e.saveGame();GameUI.manageSubTab='outside';GameUI.setTab('manage');
    return {id:r.id,mid:m.id,points:e.state.talkPoints,expense:e.state.stats.totalExpense};
   },hidden);
   await p.locator('[data-office-case="'+f.id+'"]').click();
   const paid=p.locator('#officePaidVoluntary');
   assert.match(await paid.innerText(),/10,000/);
   assert.equal(await paid.isDisabled(),true);
   assert.match(await p.locator('#officePaidVoluntaryReason').innerText(),/现金不足/);
   assert.equal(await p.locator('#officeVoluntary').isDisabled(),false);
   await p.evaluate(id=>{GameEngine.state.money=10000;GameUI.openRelationshipCase(id);},f.id);
   await paid.click();
   assert.match(await p.locator('#officeFeedback').innerText(),/不愿自愿继续/);
   const read=()=>p.evaluate(f=>{
    const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===f.mid),r=m.outsideRelations.find(x=>x.id===f.id);
    return {state:r.state,coerced:r.coerced,third:r.consent.third,spouse:r.consent.partner,was:!!r.wasCoerced,money:e.state.money,
     points:e.state.talkPoints,expense:e.state.stats.totalExpense,payments:r.decisions.filter(d=>d.act==='paid_voluntary').map(d=>d.amount),visible:h.getVisible(e,m).length};
   },f);
   assert.deepEqual(await read(),{state:hidden?'hidden':'pressured',coerced:true,third:false,spouse:false,was:false,money:10000,points:f.points,expense:f.expense,payments:[],visible:hidden?0:1});
   await p.evaluate((f)=>{
    const r=GameEngine.state.marriages.find(x=>x.id===f.mid).outsideRelations.find(x=>x.id===f.id);
    delete r.person.deskVoluntaryPreference;
    window._testRandom=Math.random;Math.random=()=>.5;
   },f);
   await p.locator('#officeVoluntary').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/不愿自愿继续/);
   await paid.click();
   await p.evaluate(()=>{Math.random=window._testRandom;delete window._testRandom;});
   assert.match(await p.locator('#officeFeedback').innerText(),/已支付 ¥10,000/);
   assert.match(await p.locator('#officeVoluntaryState').innerText(),/自主同意/);
   assert.equal(await paid.count(),0);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload();
   const expected={state:hidden?'hidden':'discovered',coerced:false,third:true,spouse:false,was:true,money:0,points:f.points,expense:f.expense+10000,payments:[10000],visible:hidden?0:1};
   assert.deepEqual(await read(),expected);
   assert.equal(await p.evaluate(id=>HouseholdRelations.deskAction(GameEngine,id,'paid_voluntary').ok,f.id),false);
   assert.deepEqual(await read(),expected);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,hidden?'private stays confidential':'public remains awaiting spouse', 'including refusal, fees and reload');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
