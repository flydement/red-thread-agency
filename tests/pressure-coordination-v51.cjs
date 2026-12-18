const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,h=HouseholdRelations;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0],a=h.sandboxAdd(e,m.id,'male','F','all').row,b=h.sandboxAdd(e,m.id,'female','M','all').row;
    e.state.money=4999;e.state.talkPoints=0;
    a.person.deskMediationPreference=false;b.person.deskMediationPreference=false;
    if(h.deskAction(e,a.id,'maintain_pressure',{peer:b.id}).ok||e.state.money!==4999)throw Error('cash gate');
    if(h.deskAction(e,a.id,'maintain',{peer:b.id}).success)throw Error('voluntary refusal was ignored');
    e.state.money=10000;
    GameUI.openRelationshipCase(a.id);
    return {a:a.id,b:b.id,mid:m.id,expense:e.state.stats.totalExpense,day:e.state.day};
   });
   await p.locator('#officePeer').selectOption(f.b);
   await p.locator('#officeMaintainPressure').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/受压协调度 18\/100/);
   await p.locator('#officeMaintainPressure').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/受压协调度 36\/100/);
   assert.equal(await p.locator('#officeMaintainPressure').isDisabled(),true);
   assert.match(await p.locator('#officeMaintainPressureReason').innerText(),/现金不足/);
   assert.equal(await p.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
   await p.reload({waitUntil:'domcontentloaded'});
   const out=await p.evaluate(f=>{
     const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===f.mid);
     const a=m.outsideRelations.find(x=>x.id===f.a),b=m.outsideRelations.find(x=>x.id===f.b);
     if(e.state.money!==0||e.state.stats.totalExpense!==f.expense+10000||e.state.day!==f.day)throw Error('fees or time changed');
     if(a.state!=='hidden'||b.state!=='hidden'||a.person.deskMediationPreference||b.person.deskMediationPreference)throw Error('paid coordination rewrote their relationship');
     if(a.desk.peers[b.id].pressureScore!==36||b.desk.peers[a.id].pressureScore!==36||a.desk.peers[b.id].score)throw Error('paid scores were mixed');
     a.person.deskMediationPreference=true;b.person.deskMediationPreference=true;
     if(!h.deskAction(e,f.a,'maintain',{peer:f.b}).success)throw Error('voluntary repair after pressure');
     return [a.desk.peers[b.id].score,a.desk.peers[b.id].pressureScore];
   },f);
   assert.deepEqual(out,[18,36]);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'same-day paid coordination, eligible pair, exact fees and separate consent');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
