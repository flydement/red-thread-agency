const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8757';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,marryFirst] of [[320,760,false],[390,850,true],[844,390,false],[1280,900,true]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   const f=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');const s=e.state;
    const make=(gender,name)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender}),{
      age:29,status:'single',name,needsParentConfirm:false,hasKids:false,childrenCount:0,isUnmarriedPregnant:false});
    const mother=make('F','待产测试'),partner=make('M','后来的配偶');
    mother.isUnmarriedPregnant=true;mother.pregnancyDueDay=s.day+2;delete mother.premaritalFather;
    s.members=[mother,partner];s.money=10000;
    e.saveGame();
    return {mother:mother.id,partner:partner.id,due:mother.pregnancyDueDay,day:s.day,stats:s.stats.births,cash:s.money};
   });
   await p.reload();
   const profile=async()=>{
    await p.locator('[data-tab="dossiers"]').click();
    await p.locator('#pane-dossiers [data-profile-id="'+f.mother+'"]').click();
   };
   const verifyDue=()=>p.evaluate(f=>{
    const e=GameEngine,person=e.findCharacterTarget(f.mother).char;
    return {day:e.state.day,due:person.pregnancyDueDay,stats:e.state.stats.births};
   },f);
   const marry=()=>p.evaluate(()=>{const r=GameEngine.sandboxInstantMarry();if(!r.ok)throw Error(r.msg);GameUI.setTab('marriages');return r.marriage.id;});
   const advance=()=>p.evaluate(()=>{GameEngine.state.period=2;GameEngine.advancePeriod('测试跨日');GameUI.renderAll();});
   await profile();
   assert.match(await p.locator('#profilePregnancy').innerText(),/2 天.*父亲：未知/);
   await p.locator('#btnCloseProfile').click();
   let mid=marryFirst?await marry():null;
   await advance();
   assert.deepEqual(await verifyDue(),{day:f.day+1,due:f.due,stats:f.stats});
   await advance();
   const key=await p.evaluate(f=>{
    const e=GameEngine,m=e.findCharacterTarget(f.mother).char;
    const rows=FamilyLife.forParent(e,m.id);
    if(e.state.stats.births!==f.stats+1||rows.length!==1||m.isUnmarriedPregnant)throw Error('not exactly one birth');
    const child=rows[0].child;
    if(!child.fatherUnknown||child.birthDay!==e.state.dayOfMonth||rows[0].parents.length!==1)throw Error('wrong date or parents');
    return rows[0].key;
   },f);
   if(!marryFirst){
    await profile();await p.locator('#profileChildList summary').click();
    // The child list now has both a name chip and a 查看档案 button for the same child; both open the child file.
    await p.locator('[data-profile-child-life="'+key+'"]').first().click();
    assert.match(await p.locator('#modalSheet').innerText(),/父亲：未知/);
    await p.locator('[data-private-education="picture"]').click();
    assert.match(await p.locator('#childLifeFeedback').innerText(),/已记录/);
    await p.locator('#childLifeBack').click();
    await p.locator('#btnCloseProfile').click();
    mid=await marry();
   }
   const family=p.locator('#pane-marriages [data-marriage-row="'+mid+'"]');
   await family.locator('.outside-child-panel summary').click();
   assert.match(await family.locator('.outside-child-panel').innerText(),/父亲：未知/);
   await family.locator('[data-household-child="'+key+'"]').click();
   if(marryFirst){
    await p.locator('[data-private-education="picture"]').click();
    assert.match(await p.locator('#childLifeFeedback').innerText(),/已安排|已记录/);
   }else {
    assert.match(await p.locator('#modalSheet').innerText(),/已安排/);
    assert.equal(await p.locator('[data-private-education="picture"]').count(),0);
   }
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload();
   const result=await p.evaluate(({f,mid,key})=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===mid),r=FamilyLife.view(e,key,f.mother);
    return {stats:e.state.stats.births,childKeys:m.children.map(c=>c.id),cash:e.state.money,parents:r.parents.map(x=>x.id),
     decisions:r.child.growthHistory.map(x=>x.choice),mother:FamilyGrowth.profileChildren(e,m.female).count,
     partner:FamilyGrowth.profileChildren(e,m.male).count,partnerMatches:FamilyLife.forParent(e,f.partner).length,
     pregnancy:m.female.isUnmarriedPregnant};
   },{f,mid,key});
   assert.deepEqual(result,{stats:f.stats+1,childKeys:[key],cash:f.cash,parents:[f.mother],decisions:['睡前共读图画书'],mother:1,partner:0,partnerMatches:0,pregnancy:false});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,marryFirst?'birth after marriage':'solo birth and carry into marriage','countdown, education, unknown father and reload');
   await p.close();
  }
  const p=await browser.newPage();await p.goto(url);
  const old=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state;
   const ch=s.members.find(p=>p.gender==='F');ch.isUnmarriedPregnant=true;delete ch.pregnancyDueDay;delete ch.premaritalFather;
   FamilyLife.hydratePregnancies(e);
   const remaining=ch.pregnancyDueDay-s.day;
   const age=e.sandboxAdvanceOneYear().ok;
   const rows=FamilyLife.forParent(e,ch.id);
   return {remaining,age,count:rows.length,bornAbout8MonthsAgo:e.getChildAgeMonths(rows[0].child),father:rows[0].child.fatherUnknown};
  });
  assert.deepEqual(old,{remaining:120,age:true,count:1,bornAbout8MonthsAgo:8,father:true});
  console.log('PASS older save without due date and sandbox year jump preserve the original birth date');
  await p.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
