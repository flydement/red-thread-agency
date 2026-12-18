const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,1280]){
   const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(runSampling=>{
    const e=GameEngine,c=GAME_CONFIG,creates=[
      ['脱衣舞女','nightclub','F'],['黑市掮客','bistro_alley','M'],
      ['地下赌场跑腿','dock_billiards','M'],['假货推销员','market','F']
    ];
    e.enterSandbox('fresh');e.state.money=10000;
    const adult=e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'});
    const male=e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'M'});
    const teen=e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'});
    [adult,male,teen].forEach(ch=>{ch.job='花店店主';ch.status='single';e.state.members.push(ch);});
    Object.assign(teen,{age:17});
    const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
    const initial=e.state.money;
    for(const [job] of creates){
      assert(e.getAllJobOptions().includes(job),'sandbox catalogue missed '+job);
      const item=e.getAllSwitchableCareers().find(r=>r.job===job);
      assert(item?.minAge===18&&item.desc.includes('争议职业'),'profile catalog missed '+job);
      assert(!e.isJobAllowedForCharacter(teen,job).ok&&
        !e.referCharacterJob(teen.id,job).ok,'underage guard failed '+job);
      e.updateSandboxSpawn({enabled:true,minAge:17,maxAge:17,preferredJob:job});
      const forcedMinor=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
      assert(forcedMinor.age===17&&forcedMinor.job!==job,'sandbox minor guard failed '+job);
      e.updateSandboxSpawn({enabled:true,minAge:18,maxAge:18,preferredJob:job});
      const forcedAdult=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
      assert(forcedAdult.age===18&&forcedAdult.job===job&&forcedAdult.isRareOccupation,'sandbox adult failed '+job);
    }
    assert(e.state.money===initial&&teen.job==='花店店主','invalid edit charged or mutated');
    assert(!e.referCharacterJob(male.id,'脱衣舞女').ok,'female-only restriction failed');
    assert(e.instantiateCharacter({...teen,job:'脱衣舞女'},true).job!=='脱衣舞女','underage template escaped normalization');
    e.resetSandboxSpawn();
    const sampling={};
    if(runSampling){
      const oldRandom=Math.random;let seed=124917;
      Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      try{
        for(const [job,scene,gender] of creates){
          const count=Array.from({length:500},()=>e.generateRandomCharacter(scene,{forceRandom:true,youngAdult:true,gender}))
            .filter(actor=>actor.job===job&&actor.age>=18).length;
          assert(count>=1&&count<70,'rare scene frequency invalid '+job+':'+count);
          for(let i=0;i<120;i++)assert(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}).job!==job,'spawned outside configured scene');
          sampling[job]=count;
        }
      }finally{Math.random=oldRandom;}
    }
    assert(e.referCharacterJob(male.id,'黑市掮客').ok,'adult career assignment failed');
    const helped=e.careerResetMember(male.id);
    assert(helped.ok&&male.job!=='黑市掮客'&&male.occupationHistory.some(r=>r.job==='黑市掮客'),'career help failed');
    assert(e.referCharacterJob(male.id,'地下赌场跑腿').ok,'second adult job failed');
    const res=e.useShopProp(male.id,'prop_career_ref',{allowDirectBuy:true});
    assert(res.ok&&male.job!=='地下赌场跑腿'&&male.occupationHistory.some(r=>r.job==='地下赌场跑腿'),'career letter failed');
    e.saveGame();GameUI.openCharacterProfileModal(adult.id);
    return {adult:adult.id,sampling};
   },width===1280);
   const editor=page.locator('#profileAttributeEditor');
   await editor.locator('summary').click();
   await page.locator('#profileCareerSelect').selectOption('脱衣舞女');
   await page.locator('#btnProfileReferJob').click();
   assert.equal(await page.evaluate(id=>GameEngine.state.members.find(ch=>ch.id===id).job,fixture.adult),'脱衣舞女');
   await page.locator('#profileCareerSelect').selectOption('花店店主');
   await page.locator('#btnProfileReferJob').click();
   await page.reload();
   assert.deepEqual(await page.evaluate(id=>{
    const ch=GameEngine.state.members.find(v=>v.id===id);
    return {job:ch.job,history:ch.occupationHistory.some(r=>r.job==='脱衣舞女'&&r.to==='花店店主')};
   },fixture.adult),{job:'花店店主',history:true});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'18+ validation, scene and sandbox eligibility, private career picker, voluntary reset and save history',fixture.sampling);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
