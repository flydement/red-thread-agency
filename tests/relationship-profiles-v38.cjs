const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]) {
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const f=await page.evaluate(()=>{
     const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
     GameUI.openSandboxModal();c.setAdults(e,true);c.sandboxStory(e,'family');
     const m=e.state.marriages[0];
     m.male.name='发起方周先生';m.female.name='尚未知情陈女士';m.male.orientation='hetero';
     const ch=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
     Object.assign(ch,{name:'私下关系长姓名用来测试极窄屏幕也能正常换行',age:30,orientation:'hetero',status:'single',needsParentConfirm:false,deskDisclosePreference:true,secretInvitationPreference:true});
     e.state.members.push(ch);
     const first=h.inviteSecret(e,m.id,'male',ch.id,'match',()=>0);
     const second=h.sandboxAdd(e,m.id,'male','F','all');
     if(!first.ok||!second.ok||first.row.state!=='hidden'||second.row.state!=='hidden')throw Error('invalid fixture');
     GameUI.closeModal();e.saveGame();
     return {mid:m.id,person:ch.id,first:first.row.id,second:second.row.id};
   });
   await page.locator('[data-tab="manage"]').click();
   await page.locator('[data-msub="outside"]').click();
   assert.match(await page.locator('#officeCount').innerText(),/2 段／共 2 段.*2 位第三者/);
   await page.locator('#officeSearch').fill('私下关系长');
   assert.match(await page.locator('#officeCount').innerText(),/1 段／共 2 段.*1 位第三者/);
   await page.locator('#officeSearch').fill('没有这个人');
   assert.match(await page.locator('#officeCount').innerText(),/0 段／共 2 段/);
   await page.locator('#officeSearch').fill('私下关系长');
   const owner=page.locator(`#officeResults [data-office-profile="${f.first}"][data-office-role="owner"]`);
   const third=page.locator(`#officeResults [data-office-profile="${f.first}"][data-office-role="third"]`);
   await owner.locator('img').click();
   assert.match(await page.locator('.profile-modal-head h2').innerText(),/周先生/);
   assert.match(await page.locator('#profileOutsideRelations h3').innerText(),/2 段.*未曝光 2 段/);
   assert.equal(await page.locator('#profileRelationshipHistory').count(),0);
   await page.locator('#btnCloseProfile').click();
   assert.equal(await owner.evaluate(el=>el===document.activeElement),true);
   await third.focus();await third.press('Enter');
   assert.match(await page.locator('#profileOutsideRelations').innerText(),/周先生/);
   assert.equal(await page.locator('[data-profile-outside-status]').innerText(),'未曝光');
   assert.equal(await page.locator('#portraitCloset').count(),1);
   assert.equal(await page.locator('#profileRelationshipHistory').count(),0);
   const overflow=await page.locator('#modalSheet,#profileOutsideRelations').evaluateAll(els=>els.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.id));
   assert.deepEqual(overflow,[]);
   await page.locator('#btnCloseProfile').click();
   assert.equal(await page.locator('#officeSearch').inputValue(),'私下关系长');
   await page.locator(`[data-office-case="${f.first}"]`).click();
   assert.equal(await page.locator('#officePerson option').count(),2);
   await page.locator('#modalSheet [data-office-role="third"] img').click();
   await page.locator('#portraitCloset summary').click();
   await page.locator('[data-portrait-style="style"]').selectOption('sultry');
   await page.locator('#btnSavePortraitStyle').click();
   assert.match(await page.locator('#portraitClosetStatus').innerText(),/已保存/);
   assert.match(await page.locator('#btnCloseProfile').innerText(),/返回关系详情/);
   await page.locator('#btnCloseProfile').click();
   assert.ok(await page.locator('#officeTalk').isVisible());
   await page.locator('#officeClose').click();
   assert.deepEqual(await page.evaluate(({mid})=>{
     const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===mid);
     GameUI.openCharacterProfileModal(m.female,{isMarried:true,marriageId:mid,role:'female'});
     return [h.getVisible(e,m).length,h.getAlerts(e).length,document.querySelectorAll('#profileOutsideRelations').length,h.secretHistory(m.male).length];
   },f),[0,0,0,0]);
   await page.locator('#btnCloseProfile').click();
   await page.reload();
   await page.locator('[data-tab="manage"]').click();
   await page.locator('[data-msub="outside"]').click();
   await page.locator(`#officeResults [data-office-profile="${f.first}"][data-office-role="third"]`).click();
   assert.equal(await page.locator('[data-profile-outside-status]').innerText(),'未曝光');
   assert.equal(await page.locator('[data-portrait-style="style"]').inputValue(),'sultry');
   await page.locator('#btnCloseProfile').click();
   await page.evaluate(({first})=>{
     GameEngine.state.talkPoints=10;
     if(!HouseholdRelations.deskAction(GameEngine,first,'disclose',{},()=>0).success)throw Error('disclosure fixture failed');
     GameUI.renderAll();
   },f);
   await page.locator(`#officeResults [data-office-profile="${f.first}"][data-office-role="third"]`).click();
   assert.match(await page.locator('[data-profile-outside-status]').innerText(),/已发现/);
   assert.match(await page.locator('#profileRelationshipHistory').innerText(),/曾作为第三者/);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS',width+'×'+height,'counts, avatar click/keyboard, private tags, no leak, portrait save/reload and exposure');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
