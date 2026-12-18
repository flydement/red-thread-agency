const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8758';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];Object.assign(m.male,{name:'发起人周先生',age:37});Object.assign(m.female,{name:'周太太朱女士',age:33});
    const visible=h.inviteOpen(e,m.id,'male','F',{fixture:'all'}).row;
    const secret=h.sandboxAdd(e,m.id,'male','F','all').row;
    const privateOther=h.sandboxAdd(e,m.id,'female','M','all').row;
    Object.assign(visible.person,{name:'在册公开成员',age:29});
    Object.assign(secret.person,{name:'本案未曝光成员',age:28});
    Object.assign(privateOther.person,{name:'另案私密成员',age:32});
    const child=m.children[0];child.nickname='周小禾';
    Object.assign(child,{fatherUnknown:true,householdParentIds:[m.female.id],householdParentLabels:[m.female.name]});
    e.saveGame();GameUI.manageSubTab='outside';GameUI.setTab('manage');
    return {mid:m.id,visible:visible.id,secret:secret.id,other:privateOther.id,kid:child.id,wife:m.female.id};
   });
   const summary=p.locator('[data-office-family-summary]');
   assert.equal(await summary.count(),1);
   assert.match(await summary.innerText(),/发起人周先生.*周太太朱女士.*在册公开成员.*周小禾/);
   assert.doesNotMatch(await summary.innerText(),/未曝光成员|另案私密成员/);
   await p.locator('[data-office-case="'+f.secret+'"]').click();
   const panel=p.locator('.office-family-roster');
   assert.equal(await panel.locator('.avatar-thumb').count(),4);
   assert.match(await panel.innerText(),/发起人周先生.*夫妻.*37 岁/s);
   assert.match(await panel.innerText(),/周太太朱女士.*现任配偶.*33 岁/s);
   assert.match(await panel.innerText(),/本案未曝光成员.*未公开/s);
   assert.match(await panel.innerText(),/在册公开成员.*三方自愿开放/s);
   assert.doesNotMatch(await panel.innerText(),/另案私密成员/);
   assert.equal(await p.locator('#officePerson option[value="partner"]').count(),0);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#officeInteraction').selectOption('community');
   const spouse=panel.locator('[data-office-role="partner"]');
   await spouse.click();
   assert.match(await p.locator('.profile-modal-head').innerText(),/周太太朱女士/);
   await p.locator('#btnCloseProfile').click();
   assert.equal(await spouse.evaluate(el=>el===document.activeElement),true);
   const other=panel.locator('[data-office-profile="'+f.visible+'"]');
   await other.click();
   assert.match(await p.locator('.profile-modal-head').innerText(),/在册公开成员/);
   await p.locator('#btnCloseProfile').click();
   assert.match(await p.locator('#modalSheet h2').innerText(),/本案未曝光成员/);
   assert.equal(await p.locator('#officeInteraction').inputValue(),'community');
   await panel.locator('[data-office-family-child="'+f.kid+'"]').click();
   assert.match(await p.locator('#modalSheet').innerText(),/周小禾.*母亲：周太太朱女士.*父亲：未知/s);
   await p.locator('#childLifeBack').click();
   assert.equal(await panel.locator('[data-office-family-child="'+f.kid+'"]').evaluate(el=>el===document.activeElement),true);
   assert.match(await p.locator('#modalSheet h2').innerText(),/本案未曝光成员/);
   await p.locator('#officeClose').click();
   await p.locator('[data-office-case="'+f.visible+'"]').click();
   assert.equal(await panel.locator('.avatar-thumb').count(),3);
   assert.doesNotMatch(await panel.innerText(),/未曝光成员|另案私密成员/);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'family names, portraits, profiles and return, hidden privacy and child record');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
