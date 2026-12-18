'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}});
   const errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9023',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    e.updateSandboxSpawn({enabled:true,minAge:29,maxAge:29,preferPregnant:true});
    const mother=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
    if(!mother.premaritalFather?.id)throw Error('generated pregnancy missing father');
    e.updateSandboxSpawn({enabled:false});
    Object.assign(mother,{status:'single',name:'待产测试',pregnancyDueDay:e.state.day+1,needsParentConfirm:false,hasKids:false});
    const spouse=e.generateRandomCharacter('park',{forceRandom:true,gender:'M'});
    Object.assign(spouse,{age:32,status:'single',name:'后来的配偶',needsParentConfirm:false,hasKids:false});
    e.state.members=[mother,spouse];e.saveGame();
    return {mid:mother.id,spouse:spouse.id,father:mother.premaritalFather};
   });
   await p.reload({waitUntil:'domcontentloaded'});
   await p.evaluate(id=>GameUI.openCharacterProfileModal(id),seed.mid);
   assert.ok((await p.locator('#profilePregnancy').innerText()).includes(seed.father.name));
   const data=await p.evaluate(({mid,father,spouse})=>{
    const e=GameEngine,s=e.state,h=FamilyLife,c=CountyChronicle,mother=e.findCharacterTarget(mid).char;
    const result=e.sandboxInstantMarry();
    if(!result.ok)throw Error(result.msg);
    const m=result.marriage;
    s.day++;
    h.settlePregnancies(e);
    const record=h.forParent(e,mid).find(r=>r.child.fromPreMarriage);
    const initiallyKnown=h.husbandKnowledge(e,m,spouse).find(x=>x.child.id===record.child.id)?.known;
    const older=c.sandboxEvent(e,'parentage');
    if(!older.ok)throw Error(older.msg);
    const note=c.readInbox(e).find(x=>x.ev.id==='parentage');
    c.resolve(e,note.row.id,0);
    e.saveGame();
    return {mid:m.id,initiallyKnown,afterReport:h.husbandKnowledge(e,m,spouse).find(x=>x.child.id===record.child.id)?.known,child:record.child.id,parents:record.parents,adopted:m.children.some(x=>x.id===record.child.id),
      male: m.male.id,fatherOnHousehold:m.children.find(x=>x.id===record.child.id).householdParentIds[1],
      carePlan:record.child.countyCarePlan, spouseOwn:FamilyGrowth.profileChildren(e,m.male).count};
   },seed);
   assert.deepEqual(data.parents.map(x=>x.id),[seed.mid,seed.father.id]);assert.equal(data.adopted,true);
   assert.equal(data.male,seed.spouse);assert.equal(data.fatherOnHousehold,seed.father.id);assert.equal(data.spouseOwn,0);
   assert.match(data.carePlan,/维持/);
   assert.equal(data.initiallyKnown,false);assert.equal(data.afterReport,true);
   await p.evaluate(({mid,spouse})=>{
    const m=GameEngine.state.marriages.find(r=>r.id===mid);
    GameUI.openCharacterProfileModal(m.male,{isMarried:true,marriageId:mid,role:'male'});
   },{mid:data.mid,spouse:seed.spouse});
   const knowledge=p.locator('#profileHusbandKnowledge');
   await knowledge.locator('summary').click();
   const entry=knowledge.locator('[data-husband-knowledge="'+data.child+'"]');
   assert.equal(await entry.inputValue(),'yes');
   await entry.selectOption('no');
   assert.match(await knowledge.locator('[role=status]').innerText(),/未被告知/);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal(await p.evaluate(id=>FamilyLife.forParent(GameEngine,id).find(r=>r.child.fromPreMarriage).parents[1].id,seed.mid),seed.father.id);
   assert.equal(await p.evaluate(({mid,spouse,child})=>{
    const e=GameEngine,m=e.state.marriages.find(r=>r.id===mid);
    return FamilyLife.husbandKnowledge(e,m,spouse).find(r=>r.child.id===child).known;
   },{mid:data.mid,spouse:seed.spouse,child:data.child}),false);
   await p.evaluate(({mid,mother})=>{
    const e=GameEngine,m=e.state.marriages.find(r=>r.id===mid);
    m.satisfaction=90;m.compatibility=99;e.state.money=12000;
    Object.assign(m.male,{isForeign:false});Object.assign(m.female,{isForeign:false});
    GameUI.openCharacterProfileModal(m.female,{isMarried:true,marriageId:mid,role:'female'});
   },{mid:data.mid,mother:seed.mid});
   const disclosure=p.locator('#profileWifeDisclosure');
   await disclosure.locator('summary').click();
   await disclosure.locator('[data-wife-disclose="'+data.child+'"]').click();
   assert.match(await disclosure.innerText(),/5%/);
   assert.equal(await p.evaluate(id=>GameEngine.state.marriages.some(m=>m.id===id),data.mid),true);
   await p.evaluate(()=>{window.oldRT100Random=Math.random;Math.random=()=>0;});
   await disclosure.locator('#profileParentageApology').click();
   await p.evaluate(()=>{Math.random=window.oldRT100Random;});
   assert.match(await disclosure.locator('[role=status]').innerText(),/接受道歉/);
   assert.match(await disclosure.innerText(),/2%/);
   assert.equal(await disclosure.locator('#profileParentageApology').isDisabled(),true);
   const details=await p.evaluate(({mid,mother,child})=>{
    const e=GameEngine,m=e.state.marriages.find(r=>r.id===mid),h=FamilyLife;
    const balance=e.state.money,extra=h.parentageRisk(e,m).chance;
    const repeat=h.parentageDisclosureAction(e,mid,mother,'apology',child,()=>0);
    const before=e.state.day;e.state.day+=30;
    const expired=h.parentageRisk(e,m).chance;e.state.day=before;
    const rnd=Math.random;Math.random=()=>0;
    try{e.settleMonthly();}finally{Math.random=rnd;}
    return {balance,extra,repeat:repeat.ok,expired,after:e.state.money,divorced:!e.state.marriages.some(x=>x.id===mid),
      record:h.forParent(e,mother).find(r=>r.key===child)?.parents?.[1]?.id};
   },{mid:data.mid,mother:seed.mid,child:data.child});
   assert.equal(details.balance,2000);assert.ok(Math.abs(details.extra-.02)<1e-9);assert.equal(details.repeat,false);
   assert.equal(details.expired,0);assert.equal(details.divorced,true);assert.equal(details.record,seed.father.id);
   assert.deepEqual(errs,[]);await p.close();
   console.log('PASS',width,height,'premarital father from creation retained after marriage, birth, care event, and reload');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
