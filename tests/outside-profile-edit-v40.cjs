const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.locator('[data-tab="manage"]').click();
   // Later tabs (私密伴侣, 出家) always show their own counts; the third-party tab shows none before any record exists.
   assert.equal(await p.locator('[data-msub="outside"] .relationship-tab-count').count(),0);
   const f=await p.evaluate(()=>{
     const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
     e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
     const m=e.state.marriages[0],a=h.sandboxAdd(e,m.id,'male','F','all').row,b=h.inviteOpen(e,m.id,'male','M',{fixture:'all'}).row;
     Object.assign(a.person,{name:'第三者属性核验',mainTrait:'honest',wealthTier:1,edu:'高中',preferNoEx:false,preferIntl:false,isForeign:false});
     e.state.money=90000;e.state.inventory.prop_finance=1;e.saveGame();GameUI.renderAll();
     const newJob=e.getAllSwitchableCareers().find(j=>j.job!==a.person.job&&a.person.age>=j.minAge&&e.isJobAllowedForCharacter(a.person,j.job).ok);
     return {mid:m.id,row:a.id,person:a.person.id,publicRow:b.id,newJob:newJob.job,money:e.state.money,partnerJob:m.female.job,ownerJob:m.male.job,compat:m.compatibility};
   });
   assert.equal(await p.locator('[data-msub="outside"] .relationship-tab-count').innerText(),'2');
   await p.locator('[data-msub="outside"]').click();
   // M3.42 (57d9f4e) renamed the heading to 第三者关系台账; the in-register total moved into #officeCount.
   assert.match(await p.locator('#relationshipDesk h2').first().innerText(),/第三者关系台账/);
   assert.match(await p.locator('#officeCount').innerText(),/共 2 段在册/);
   assert.match(await p.locator('#officeCount').innerText(),/2 段／共 2 段/);
   // M3.138 (386c566) moved the count banner directly below the search/group/scope filters.
   assert.equal(await p.locator('#officeCount').evaluate(e=>e.compareDocumentPosition(document.querySelector('#officeScope'))&Node.DOCUMENT_POSITION_PRECEDING)>0,true);
   await p.locator('#officeScope').selectOption('hidden');
   assert.match(await p.locator('#officeCount').innerText(),/1 段／共 2 段/);
   await p.locator('#officeSearch').fill('不存在');
   assert.match(await p.locator('#officeCount').innerText(),/0 段／共 2 段/);
   assert.equal(await p.locator('[data-msub="outside"] .relationship-tab-count').innerText(),'2');
   await p.locator('#officeSearch').fill('');
   await p.locator(`#officeResults [data-office-profile="${f.row}"][data-office-role="third"]`).click();
   await p.locator('#profileJumpAttributes').click();
   assert.equal(await p.locator('#profileAttributeEditor').evaluate(e=>e===document.activeElement),true);
   assert.equal(await p.locator('#profileTargetTrait').count(),1);
   const cash=()=>p.evaluate(()=>GameEngine.state.money);
   await p.locator('[data-use-prop="prop_trait_coach"]').click();
   assert.equal(await cash(),f.money,'unselected trait must not debit');
   await p.locator('#profileTargetTrait').selectOption('flirtatious');
   await p.locator('[data-use-prop="prop_trait_coach"]').click();
   assert.match(await p.locator('.profile-modal-head').innerText(),/风骚/);
   const afterTrait=await cash();
   await p.locator('[data-use-prop="prop_finance"]').click();
   assert.equal(await cash(),afterTrait,'finance prop uses inventory first');
   assert.equal(await p.evaluate(()=>GameEngine.state.inventory.prop_finance),undefined);
   await p.locator('#profileCareerSelect').selectOption(f.newJob);
   await p.locator('#btnProfileReferJob').click();
   await p.locator('#profileEduSelect').selectOption('本科');
   await p.locator('#btnProfileChangeEdu').click();
   await p.locator('#btnProfileToggleNoEx').click();
   await p.locator('#btnProfileTogglePreferIntl').click();
   assert.match(await p.locator('#btnProfileTogglePreferIntl').innerText(),/已开/);
   assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.deepEqual(await p.evaluate(({mid,row,person})=>{
     const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===mid),r=m.outsideRelations.find(x=>x.id===row);
     const old=e.state.money;
     const wrong=e.useShopProp(m.male.id,'prop_finance',{outsideStyle:{desk:true,rowId:row}}).ok;
     const unscoped=e.useShopProp(person,'prop_finance').ok;
     return {job:r.person.job,edu:r.person.edu,trait:r.person.mainTrait,wealth:r.person.wealthTier,
       preferNoEx:r.person.preferNoEx,preferIntl:r.person.preferIntl,state:r.state,history:h.secretHistory(r.person).length,
       alerts:h.getAlerts(e).length,partnerJob:m.female.job,ownerJob:m.male.job,compat:m.compatibility,wrong,unscoped,noDebit:old===e.state.money};
   },f),{job:f.newJob,edu:'本科',trait:'flirtatious',wealth:2,preferNoEx:true,preferIntl:true,state:'hidden',history:0,alerts:0,partnerJob:f.partnerJob,ownerJob:f.ownerJob,compat:f.compat,wrong:false,unscoped:false,noDebit:true});
   await p.locator('#btnCloseProfile').click();
   assert.equal(await p.locator('#officeScope').inputValue(),'hidden');
   await p.reload();
   await p.locator('[data-tab="marriages"]').click();
   await p.locator(`[data-marriage-private="${f.mid}"] summary`).click();
   await p.locator(`[data-private-row="${f.row}"]`).click();
   assert.match(await p.locator('.profile-modal-head').innerText(),/本科/);
   assert.match(await p.locator('.profile-modal-head').innerText(),/风骚/);
   await p.locator('#btnCloseProfile').click();
   await p.locator(`#pane-marriages [data-outside-id="${f.publicRow}"]`).click();
   await p.locator('#outsideCaseProfile').click();
   assert.equal(await p.locator('#profileJumpAttributes').isVisible(),true);
   await p.locator('#profileJumpAttributes').click();
   assert.equal(await p.locator('#btnProfileChangeEdu').isVisible(),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width+'×'+height,'visible counts and zero, scoped third profile controls, fees, no exposure, saved attributes and public route');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
