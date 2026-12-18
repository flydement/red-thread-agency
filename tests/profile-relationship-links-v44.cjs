const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  try {
    for(const width of [320,390,1280]){
      const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<900});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      await p.goto(url,{waitUntil:'domcontentloaded'});
      const f=await p.evaluate(()=>{
        const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
        e.enterSandbox('fresh'); c.setAdults(e,true); c.sandboxStory(e,'family');
        const m=e.state.marriages[0];m.male.name='李先生';m.female.name='王女士';
        const hidden=h.sandboxAdd(e,m.id,'male','F','all').row;
        const open=h.inviteOpen(e,m.id,'male','F',{fixture:'all'}).row;
        hidden.person.name='未曝光联系人';open.person.name='公开联系人';
        const former=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
        former.name='仍在册的历史联系人';former.status='single';e.state.members.push(former);
        m.male.relationshipHistory=[{kind:'unfaithful',otherId:former.id,otherName:former.name,day:e.state.day}];
        GameUI.setTab('marriages');
        return {mid:m.id,hidden:hidden.id,open:open.id,spouse:m.female.id,former:former.id};
      });
      await p.locator(`[data-profile-married="${f.mid}:male"]`).first().click();
      const name=p.locator('.profile-modal-head h2'),back=p.locator('#btnCloseProfile');
      const hidden=p.locator(`[data-profile-outside-link="${f.hidden}"]`);
      await hidden.locator('img').click();
      assert.match(await name.innerText(),/未曝光联系人/);
      assert.equal(await p.locator('#profileJumpAttributes').isVisible(),true);
      assert.equal(await p.locator('#profileRelationshipHistory').count(),0);
      const owner=p.locator(`[data-profile-outside-link="${f.hidden}"]`);
      await owner.focus();await owner.press('Enter');
      assert.match(await name.innerText(),/李先生/);
      await back.click();assert.match(await name.innerText(),/未曝光联系人/);
      await back.click();assert.equal(await hidden.evaluate(el=>el===document.activeElement),true);
      const open=p.locator(`[data-profile-outside-link="${f.open}"]`);
      await open.locator('strong').click();assert.match(await name.innerText(),/公开联系人/);
      await back.click();
      const spouse=p.locator(`[data-current-profile="${f.spouse}"]`);
      await spouse.locator('strong').click();assert.match(await name.innerText(),/王女士/);
      assert.equal(await p.locator('#profileOutsideRelations').count(),0,'hidden relation leaked to uninvolved spouse');
      await back.click();assert.equal(await spouse.evaluate(el=>el===document.activeElement),true);
      const historical=p.locator(`[data-profile-history-link="${f.former}"]`);
      await historical.click();assert.match(await name.innerText(),/历史联系人/);
      await back.click();
      assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,'third party, spouse, history, privacy, names and back');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
