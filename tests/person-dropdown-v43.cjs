const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  try {
    for(const width of [320,390,1280]){
      const page=await browser.newPage({viewport:{width,height:850},hasTouch:width<900});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
      const fixture=await page.evaluate(()=>{
        const engine=GameEngine, ui=GameUI;
        assertSandbox(engine.enterSandbox('fresh').ok);
        function assertSandbox(ok){if(!ok)throw Error('Sandbox unavailable');}
        CountyChronicle.setAdults(engine,true);
        CountyChronicle.sandboxStory(engine,'family');
        const family=engine.state.marriages[0];
        Object.assign(family.male,{name:'林先生',gender:'M',orientation:'hetero'});
        Object.assign(family.female,{name:'方女士',gender:'F',orientation:'hetero'});
        const make=(gender,name,starred)=>Object.assign(engine.generateRandomCharacter('park',{forceRandom:true,gender}),{
          gender,name,starred,age:28,job:'教师',orientation:'hetero',status:'single',needsParentConfirm:false,willingness:70
        });
        const man=make('M','同名 & 会员',true),woman=make('F','同名 & 会员',false);
        engine.state.members=[man,woman];
        ui.setTab('matchboard');
        return {man:man.id,woman:woman.id,family:family.id};
      });
      const left=page.locator('#selectMalePin'),right=page.locator('#selectFemalePin');
      assert.equal(await left.locator('option:checked').textContent(),'★ 同名 & 会员（男） (28岁·教师)');
      assert.equal(await right.locator('option:checked').textContent(),'同名 & 会员（女） (28岁·教师)');
      await page.locator('#btnToggleFreePair').click();
      await left.selectOption(fixture.woman);
      assert.equal(await left.inputValue(),fixture.woman);
      assert.equal(await right.inputValue(),fixture.man);
      assert.match(await right.locator('option:checked').textContent(),/（男）/);
      assert.equal(await page.locator('#pane-matchboard').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      await page.evaluate(id=>GameUI.openSecretInvite(id),fixture.family);
      assert.deepEqual(await page.locator('#secretLead option').allTextContents(),['林先生（男）','方女士（女）']);
      await page.locator('#secretCandidate').selectOption(fixture.woman);
      assert.match(await page.locator('#secretCandidate option:checked').textContent(),/^同名 & 会员（女） · 28岁 · 教师/);
      await page.locator('#secretLead').selectOption('female');
      await page.locator('#secretCandidate').selectOption(fixture.man);
      assert.match(await page.locator('#secretCandidate option:checked').textContent(),/^同名 & 会员（男） · 28岁 · 教师/);
      await page.evaluate(id=>GameUI.openOutsideInvite(id),fixture.family);
      assert.deepEqual(await page.locator('#outsideInviteLead option').allTextContents(),['林先生（男）','方女士（女）']);
      await page.evaluate(()=>GameUI.openSandboxModal());
      assert.deepEqual(await page.locator('#outsideTestLead option').allTextContents(),['林先生（男）','方女士（女）']);
      assert.equal(await page.evaluate(()=>GameUI.personOptionLabel({name:'旧档会员'})),'旧档会员（性别未登记）');
      assert.deepEqual(errors,[]);
      console.log(`${width}px: gender suffixes and selection behavior verified`);
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
