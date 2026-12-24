const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8777';

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const p=await b.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,h=FamilyGrowth;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const s=e.state,m=s.marriages[0];
    m.male.name='前配偶甲';m.female.name='亲生母亲乙';
    m.male.isUnmarriedPregnant=m.female.isUnmarriedPregnant=false;
    m.male.isForeign=m.female.isForeign=false; // a foreign ex-spouse would also set that preference
    m.children=[
      {id:'kid_'+(e.uid++),nickname:'小桥',gender:'m',birthYear:s.year,birthMonth:s.month},
      {id:'kid_'+(e.uid++),nickname:'小雨',gender:'f',birthYear:s.year,birthMonth:s.month},
      {id:'kid_'+(e.uid++),nickname:'小云',gender:'f',birthYear:s.year,birthMonth:s.month,fatherUnknown:true,householdParentIds:[m.female.id],householdParentLabels:[m.female.name]},
      {id:'kid_'+(e.uid++),nickname:'小风',gender:'f',age:21,familyLifeDecision:'leave'}
    ];
    h.syncHousehold(m);e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,father:m.male.id,mother:m.female.id,ids:m.children.map(c=>c.id)};
   });
   await p.locator(`[data-marriage-action-fold="wall:${f.mid}"] summary`).click();
   await p.locator('[data-divorce-id="'+f.mid+'"]').click();
   const picks=p.locator('#divorceCustody [data-custody-key]');
   assert.equal(await picks.count(),3);
   assert.equal(await picks.nth(0).inputValue(),f.mother);
   await picks.nth(0).selectOption(f.father);
   await picks.nth(2).selectOption(f.father);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#btnCancelDivorce').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.marriages[0].children.some(ch=>ch.custodianId)),false);
   await p.locator('[data-divorce-id="'+f.mid+'"]').click();
   await picks.nth(0).selectOption(f.father);
   await picks.nth(2).selectOption(f.father);
   await p.locator('#btnConfirmDivorce').click();
   await p.reload();
   const got=await p.evaluate(f=>{
    const e=GameEngine,h=FamilyLife,cc=ChildCustody;
    const father=e.state.members.find(x=>x.id===f.father),mother=e.state.members.find(x=>x.id===f.mother);
    return {deleted:!e.state.marriages.some(m=>m.id===f.mid),dad:cc.forCaregiver(e,father.id).map(r=>r.key),mom:cc.forCaregiver(e,mother.id).map(r=>r.key),
     unknown:h.view(e,f.ids[2],father.id).parents.map(x=>x.id),motherCount:FamilyGrowth.profileChildren(e,mother).count,
     fatherCount:FamilyGrowth.profileChildren(e,father).count};
   },f);
   assert.deepEqual(got,{deleted:true,dad:[f.ids[0],f.ids[2]],mom:[f.ids[1]],unknown:[f.mother],motherCount:4,fatherCount:3});
   const moved=await p.evaluate(f=>{
    const e=GameEngine,h=FamilyLife,cc=ChildCustody,s=e.state;
    const father=s.members.find(x=>x.id===f.father),mother=s.members.find(x=>x.id===f.mother);
    const make=(gender)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender}),{status:'single',age:28,orientation:'heterosexual',job:'教师',dead:false,deceased:false,arrested:false,monastic:null,isMonk:false,isNun:false,isUnmarriedPregnant:false,hasKids:false,childrenCount:0});
    const stepMother=make('F'),stepFather=make('M');
    // A random "foreign partners only" preference would rightly refuse these remarriages.
    for(const x of [father,mother,stepMother,stepFather])x.favorsCrossBorderMarriage=false;
    s.members=[father,stepMother];
    const first=e.sandboxInstantMarry();
    s.members=[stepFather,mother];
    const second=e.sandboxInstantMarry();
    if(!first.ok||!second.ok)throw Error('remarriage failed');
    e.saveGame();
    return {first:first.marriage.children.map(ch=>ch.id),second:second.marriage.children.map(ch=>ch.id),
     unknown:h.view(e,f.ids[2],father.id).parents.map(x=>x.id),stepFatherKids:FamilyGrowth.profileChildren(e,stepFather).count,
     stepMotherKids:FamilyGrowth.profileChildren(e,stepMother).count,ids:[first.marriage.id,second.marriage.id]};
   },f);
   assert.deepEqual({...moved,ids:[]},{first:[f.ids[0],f.ids[2]],second:[f.ids[1]],unknown:[f.mother],stepFatherKids:0,stepMotherKids:0,ids:[]});
   await p.reload();
   const after=await p.evaluate(ids=>ids.map(id=>GameEngine.state.marriages.find(m=>m.id===id).children.map(ch=>ch.id)),moved.ids);
   assert.deepEqual(after,[moved.first,moved.second]);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'per-child placement, exact kinship, remarriage, separate carers and refresh');
   await p.close();
  }
  const p=await b.newPage();
  await p.goto(url);
  const m=await p.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle;
   e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
   const marriage=e.state.marriages.shift();
   e.handleDivorceReturn(marriage);
   return {dad:marriage.male.id,mom:marriage.female.id,child:marriage.children[0].id};
  });
  const pick=p.locator('#divorceCustody select').first();
  assert.equal(await pick.inputValue(),m.mom);
  await pick.selectOption(m.dad);
  await p.locator('#btnSaveReturnedCustody').click();
  await p.reload();
  assert.equal(await p.evaluate(m=>ChildCustody.forCaregiver(GameEngine,m.dad)[0]?.key,m),m.child);
  await p.close();
  console.log('PASS auto divorce default remains editable and persisted');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
