const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
     const e=GameEngine,g=FamilyGrowth,h=HouseholdRelations,c=CountyChronicle;
     if(!e.enterSandbox('fresh').ok)throw Error('sandbox');
     c.setAdults(e,true);c.sandboxStory(e,'family');
     const m=e.state.marriages[0],outside=h.inviteOpen(e,m.id,'male','F',{fixture:'all'}).row;
     Object.assign(m.male,{childrenCount:2,hasKids:true});
     Object.assign(m.female,{childrenCount:0,hasKids:false});
     Object.assign(outside.person,{childrenCount:2,hasKids:true});
     const all=[m.male.id,m.female.id,outside.person.id],sy=e.state.year,sm=e.state.month;
     m.children=[
       {id:'v42-normal',nickname:'果果的长乳名在小屏幕上也能正常显示',birthYear:sy-1,birthMonth:sm,gender:'f'},
       {id:'v42-linked',nickname:'麦麦',birthYear:sy-7,birthMonth:sm,gender:'m',householdOrigin:'亲生子女',householdParentIds:[m.male.id,outside.person.id],householdCareIds:all},
       {id:'v42-care',nickname:'橘子',birthYear:sy-4,birthMonth:sm,gender:'f',householdOrigin:'共同照护',householdParentIds:[],householdCareIds:all}
     ];
     const zero=e.generateRandomCharacter('ktv',{forceRandom:true});Object.assign(zero,{childrenCount:0,hasKids:false});
     const legacy=e.generateRandomCharacter('ktv',{forceRandom:true});legacy.hasKids=true;delete legacy.childrenCount;
     e.state.members.push(zero,legacy);e.state.money=3000;e.saveGame();GameUI.setTab('marriages');
     if(g.profileChildren(e,m.female).count!==1||g.profileChildren(e,outside.person).care!==1)throw Error('incorrect fixture accounting');
     return {mid:m.id,thirdRow:outside.id,third:outside.person.id,male:m.male.id,female:m.female.id,zero:zero.id,legacy:legacy.id,cash:e.state.money};
   });
   const count=p.locator('#profileChildCount');
   for(const [id,expect] of [[f.zero,'子女：0 位'],[f.legacy,'子女：至少 1 位']]){
     await p.evaluate(id=>GameUI.openCharacterProfileModal(id),id);
     assert.equal(await count.innerText(),expect);
     await p.locator('#btnCloseProfile').click();
   }
   await p.locator(`[data-profile-married="${f.mid}:male"]`).first().click();
   assert.equal(await count.innerText(),'子女：3 位');
   assert.equal(await p.locator('#profileChildCareCount').innerText(),'另共同照护 1 位');
   await p.locator('#profileFamilyGrowth').click();
   assert.match(await p.locator('#modalSheet').innerText(),/日常照护[\s\S]*入学与兴趣[\s\S]*入园适应/);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('[data-growth-child="v42-normal"][data-growth-choice="routine"]').click();
   assert.match(await p.locator('#familyGrowthFeedback').innerText(),/分担作息与照护/);
   assert.match(await p.locator('#familyGrowthWait').innerText(),/30 天/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),f.cash);
   assert.equal(await p.locator('[data-growth-child="v42-linked"][data-growth-choice="interest"]').isDisabled(),true);
   await p.locator('#familyGrowthClose').click();
   assert.equal(await count.innerText(),'子女：3 位');
   await p.locator('#btnCloseProfile').click();
   await p.reload();
   await p.locator('[data-tab="marriages"]').click();
   await p.locator('.outside-child-panel summary').first().click();
   await p.locator(`[data-family-growth="${f.mid}"]`).click();
   assert.match(await p.locator('#familyGrowthWait').innerText(),/30 天/);
   assert.equal(await p.locator('[data-growth-child="v42-normal"]').count(),0);
   await p.evaluate(({mid})=>{
     GameEngine.state.day+=30;GameUI.openFamilyGrowth(mid);
   },f);
   await p.locator('[data-growth-child="v42-linked"][data-growth-choice="interest"]').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.money),f.cash-180);
   await p.locator('#familyGrowthClose').click();
   const result=await p.evaluate(({mid,thirdRow,third,male,female})=>{
     const e=GameEngine,h=HouseholdRelations,g=FamilyGrowth;
     const m=e.state.marriages.find(x=>x.id===mid);
     const grow=m.children.map(c=>[c.id,c.growthHistory?.length||0]);
     const end=h.resolve(e,mid,thirdRow,'end');
     if(!end.ok)throw Error(end.msg);
     const divorce=e.adviseDivorce(mid);
     if(!divorce.ok)throw Error(divorce.msg);
     return {grow,counts:[male,female,third].map(id=>g.profileChildren(e,e.state.members.find(c=>c.id===id)).count)};
   },f);
   assert.deepEqual(result,{grow:[['v42-normal',1],['v42-linked',1],['v42-care',0]],counts:[3,1,1]});
   assert.deepEqual(errors,[]);
   console.log('PASS',width+'×'+height,'zero, known and legacy child counts, distinct shared care, divorce persistence, stages, choice costs, cooldown and mobile layout');
   await p.close();
  }
 } finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
