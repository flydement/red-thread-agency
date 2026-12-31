'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9037',{waitUntil:'domcontentloaded'});
   const data=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');c.sandboxStory(e,'family');
    const [m,n]=e.state.marriages;
    for(const x of [m.male,m.female,n.male,n.female])Object.assign(x,{age:30,orientation:'hetero'});
    const make=(name,attrs)=>{
      const x=e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true});
      Object.assign(x,{name,age:30,status:'single',orientation:'hetero',needsParentConfirm:false,anonymousPreference:true,isUnmarriedPregnant:false,...attrs});
      e.state.members.push(x);return x.id;
    };
    const match=make('验收可选',{}), refused=make('验收拒绝',{privateCompanionPreference:false,secretInvitationPreference:false,anonymousPreference:false});
    const minor=make('验收未成年',{age:17});
    const kin=make('验收亲属',{});
    const related=FamilyLife.related;
    FamilyLife.related=(eng,a,b)=>[a,b].includes(m.male.id)&&[a,b].includes(kin)||related(eng,a,b);
    e.state.privateCompanionSocial=[{ids:[m.male.id,match],affinity:72},{ids:[m.male.id,refused],affinity:100},{ids:[m.male.id,kin],affinity:99}];
    GameUI.renderAll();GameUI.setTab('manage');
    return {a:m.male.id,spouse:m.female.id,neighbor:n.male.id,mid:m.id,match,refused,minor,kin};
   });
   const tab=async name=>p.evaluate(name=>{GameUI.manageSubTab=name;GameUI.renderManage();},name);
   const snapshot=()=>p.evaluate(()=>JSON.stringify({money:GameEngine.state.money,uid:GameEngine.uid,records:[
     GameEngine.state.neighborAffairs,GameEngine.state.privateCompanionThreads,GameEngine.state.privateCompanionSocial,
     GameEngine.state.anonymousCounts,GameEngine.state.marriages.map(m=>m.outsideRelations)]}));
   const before=await snapshot();
   await tab('neighbors');
   await p.locator('#neighborAffairActor').selectOption(data.a);
   await p.locator('#neighborAutoMatch').click();
   assert.equal(await p.locator('#neighborAffairActor').inputValue(),data.a);
   const neighbor=await p.locator('#neighborAffairTarget').inputValue();
   assert.ok(neighbor&&neighbor!==data.spouse);
   await p.locator('#neighborAffairSearch').fill('找不到符合的人');
   await p.locator('#neighborAutoMatch').click();
   assert.match(await p.locator('#neighborAutoFeedback').innerText(),/没有合适/);
   await tab('private-companion');
   await p.locator('#pcActor').selectOption(data.a);
   await p.locator('#pcAutoMatch').click();
   assert.equal(await p.locator('#pcTarget').inputValue(),data.match);
   assert.equal(await p.locator('#pcConfirm').isChecked(),false);
   assert.equal(await p.locator('#pcStart').isDisabled(),true);
   await tab('anonymous');
   const picks=p.locator('[data-anonymous-person]');
   await picks.nth(0).selectOption(data.a);
   await p.locator('#anonymousAutoSize').selectOption('4');
   await p.locator('#anonymousAutoMatch').click();
   const ids=await picks.evaluateAll(els=>els.map(el=>el.value).filter(Boolean));
   assert.equal(ids[0],data.a);
   assert.equal(new Set(ids).size,4);
   assert.ok(![data.refused,data.minor,data.kin].some(id=>ids.includes(id)));
   assert.equal(await p.locator('#anonymousWilling').isChecked(),false);
   assert.equal(await p.locator('[data-anonymous-mode=safe]').isDisabled(),true);
   assert.equal(await p.locator('.anonymous-desk').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await tab('outside');
   await p.locator('#m342AutoMatchTools>summary').click();
   // M3.78 (14c0c6e): options are indexed invitations labelled 「邀请方 · 配偶 …」; pick the first marriage's husband.
   await p.locator('#officeAutoFamily').selectOption({label:await p.evaluate(()=>{const m=GameEngine.state.marriages[0];return m.male.name+' · 配偶 '+m.female.name;})});
   await p.locator('#officeAutoMatch').click();
   const candidate=await p.locator('#secretCandidate').inputValue();
   assert.ok(candidate&&![data.refused,data.minor,data.kin].includes(candidate));
   assert.match(await p.locator('#secretCandidateCount').innerText(),/尚未发出邀请/);
   await p.locator('#secretMode').selectOption('force');
   assert.equal(await p.locator('#secretAutoMatch').isDisabled(),true);
   assert.equal(await snapshot(),before);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,height,'four ledger pickers, filtering, voluntary-only, no ledger writes or payment');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
