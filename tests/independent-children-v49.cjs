const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const fixture=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,h=HouseholdRelations;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.male.name='亲生父亲';m.male.age=36;m.female.name='公开母亲';m.female.age=31;
    const existing=m.children[0];existing.id='ordinary_life_test';existing.nickname='公开子女小川';existing.gender='m';
    Object.assign(existing,{birthYear:e.state.year,birthMonth:e.state.month,age:0});
    // Children keep the parent names recorded at birth (householdParentLabels); keep them in step with the renamed fixture.
    if(Array.isArray(existing.householdParentIds))existing.householdParentLabels=existing.householdParentIds.map(id=>id===m.male.id?m.male.name:id===m.female.id?m.female.name:'');
    const c2={...existing,id:'sibling_life_test',nickname:'同母妹妹',gender:'f',householdOrigin:'亲生子女',
      householdParentIds:[m.female.id,'not_shared_father'],householdParentLabels:[m.female.name,'其他父亲']};m.children.push(c2);
    const r=h.sandboxAdd(e,m.id,'male','F','all').row;Object.assign(r.person,{age:29,name:'秘密母亲',isUnmarriedPregnant:false,pregnant:false}); // random fixtures can start pregnant
    {const b=SecretFamily.begin(e,r.id);const f=b.ok?SecretFamily.sandboxFinish(e,r.id):b;if(!f.ok)throw Error('secret child fixture: '+f.msg);}
    const secret=SecretFamily.forPerson(e,m.male.id).find(r=>r.child);
    secret.child.nickname='秘密子女小禾';secret.child.gender='f';
    GameUI.setTab('marriages');
    return {mid:m.id,public:existing.id,secret:secret.child.id,sibling:c2.id,father:m.male.id,mother:m.female.id,secretMother:r.person.id,row:r.id};
   });
   const verifyYear=await p.evaluate(f=>{
    const e=GameEngine,l=FamilyLife;const a=l.view(e,f.public),b=l.view(e,f.secret,f.father);
    const before={year:e.state.year,day:e.state.day,father:e.state.marriages[0].male.age,secretAge:l.age(e,b.child)};
    const g=FamilyGrowth;
    if(!g.choosePrivate(e,f.secret,f.father,'picture').ok||g.choosePrivate(e,f.secret,f.father,'picture').ok)
      throw Error('secret education must be private and one choice per stage');
    if(!l.overrideAge(e,f.public,null,16).ok||g.education(e,a.child).stage?.key!=='career'||
       !g.choose(e,f.mid,f.public,'career','openDay').ok)throw Error('missing free education event for older teens');

    if(l.overrideAge(e,f.public,null,19).ok||!l.overrideAge(e,f.public,null,17).ok)throw Error('age range');
    if(l.age(e,b.child)!==before.secretAge||l.choose(e,f.public,'leave').ok)throw Error('age leaked or minor independent');
    if(!e.sandboxAdvanceOneYear().ok)throw Error('year jump');
    const after={year:e.state.year,day:e.state.day,father:e.state.marriages[0].male.age,publicAge:l.age(e,a.child),secretAge:l.age(e,b.child)};
    if(!e.sandboxReduceCityAge(4).ok)throw Error('age reduction');
    return [before,after,e.state.marriages[0].male.age,l.age(e,a.child),l.age(e,b.child)];
   },fixture);
   const [before,after,newFather,publicAge,secretAge]=verifyYear;
   assert.equal(after.year,before.year+1);assert.equal(after.day,before.day+360);
   assert.equal(after.publicAge,216);assert.equal(after.secretAge,before.secretAge+12);
   assert.equal(newFather,after.father-4);assert.equal(publicAge,216);assert.equal(secretAge,12);
   await p.evaluate(f=>{GameUI.setTab('marriages');GameUI.openFamilyGrowth(f.mid);},fixture);
   await p.locator(`[data-life-child="${fixture.public}"]`).click();
   await p.locator('#childLifeStay').click();
   assert.match(await p.locator('#childLifeFeedback').innerText(),/继续住在家里/);
   await p.locator('#childLifeLeave').click();
   assert.match(await p.locator('#childLifeFeedback').innerText(),/已独立/);
   await p.locator('#childLifeProfile').click();
   {const t=await p.locator('#profileParentLinks').innerText();assert.match(t,/亲生父亲/);assert.match(t,/公开母亲/);} // links are listed mother first since the parentage review (v101)
   const linkage=await p.evaluate(f=>{
    const e=GameEngine,l=FamilyLife,h=HouseholdRelations;
    const secret=l.view(e,f.secret,f.father);
    if(l.view(e,f.secret,f.mother)||l.overrideAge(e,f.secret,f.mother,18).ok)throw Error('unaware spouse can read secret');
    if(!l.overrideAge(e,f.secret,f.father,18).ok||!l.choose(e,f.secret,'leave',f.father).ok)throw Error('secret child cannot leave');
    if(!l.overrideAge(e,f.sibling,f.mother,18).ok||!l.choose(e,f.sibling,'leave',f.mother).ok)throw Error('sibling cannot leave');
    const pub=l.byKey(e,f.public),priv=l.byKey(e,f.secret),sib=l.byKey(e,f.sibling);
    const ids=[pub.person.id,priv.person.id,sib.person.id];
    const check=(ok,msg)=>{if(!ok)throw Error(msg);};
    check(!l.parents(e,priv.person.id).length&&l.parents(e,priv.person.id,f.father).length===2,'secret released in public');
    check(Object.values(e.state.sceneCandidates).flat().filter(p=>ids.includes(p.id)).length===3,'street arrivals duplicated');
    for(const p of [pub,priv,sib]){
      check(p.person.job&&p.person.edu&&p.person.age>=18,'random adult occupation and education missing');
      e.registerMember(p.person);
    }
    const [a,b,d]=ids;
    for(const other of [b,d]){
      check(l.related(e,a,other)&&e.evaluatePair(a,other).restrictedPair,'half sibling not detected');
      check(!e.startDating(a,other).ok&&!e.finalizeMarriage(a,other,true).ok,'forbidden relationship accepted');
    }
    check(l.related(e,a,f.father),'parent-child not detected');
    e.state.friends.push({id:'related_friend',male:pub.person,female:priv.person,familiarity:95});
    check(!e.promoteFriendToDating('related_friend').ok&&!e.promoteFriendToMarriage('related_friend').ok,'friend route bypass');
    check(h.deskAction(e,f.row,'disclose',{},()=>0).success,'secret exposure');
    check(l.parents(e,b).some(p=>p.id===f.secretMother),'exposed ancestry not made visible');
    e.saveGame();
    return ids;
   },fixture);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal(await p.evaluate(([a,b])=>FamilyLife.related(GameEngine,a,b)&&!GameEngine.startDating(a,b).ok,linkage),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'birth year, sandbox ages, independence, public and secret lineage, sibling and parent blocks');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
