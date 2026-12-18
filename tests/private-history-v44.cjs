const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  try {
    for(const [width,confirmed] of [[320,false],[390,true],[1280,true]]){
      const page=await browser.newPage({viewport:{width,height:850},hasTouch:width<900});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const fixture=await page.evaluate(()=>{
        const e=GameEngine,c=CountyChronicle,g=PrivateHistory;
        if(!e.enterSandbox('fresh').ok)throw Error('sandbox');
        c.setAdults(e,true);c.sandboxStory(e,'couple');
        const d=e.state.dating[0],f=d.female,m=d.male;
        Object.assign(m,{gender:'M',orientation:'hetero'});
        Object.assign(f,{gender:'F',orientation:'hetero',exes:[{name:'过去的对象'}],relationshipHistory:[{kind:'third'}]});
        c.sandboxStory(e,'family');
        const family=e.state.marriages[0];family.satisfaction=90;family.forced=true;
        if(c.invitePrivateStory(e,family.id,true).ok)throw Error('forced marriage incorrectly eligible');
        if(g.status(f)!=='unknown')throw Error('old relationship history was treated as proof');
        const teen=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
        teen.age=17;e.state.members.push(teen);teen.intimacyStatus='none';
        if(g.update(e,teen.id,{}, {status:'experienced'}).ok||g.status(teen)!=='unknown')throw Error('minor editing');
        GameUI.openCharacterProfileModal(f,{isDating:true,datingId:d.id,role:'female'});
        return {id:d.id};
      });
      await page.locator('#profilePrivateHistory summary').click();
      assert.equal(await page.locator('#profilePrivateStatus').innerText(),'未登记');
      await page.locator('#profilePrivateHistorySelect').selectOption('none');
      await page.locator('#profilePrivatePreference').check();
      await page.locator('#profilePrivateSave').click();
      assert.equal(await page.locator('#profilePrivateStatus').innerText(),'处女（无性经历）');
      assert.match(await page.locator('#profilePrivateHistory').innerText(),/介意对方不是处男/);
      assert.equal(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      const score=await page.evaluate(id=>{
        const e=GameEngine,g=PrivateHistory,d=e.state.dating.find(x=>x.id===id);
        d.male.preferNoIntimacyExperience=true;
        const known={...d.female,intimacyStatus:'experienced'};
        const unknown={...known,intimacyStatus:'unknown'};
        const delta=e.evaluateOneSide(d.male,known).breakdown.penalty-e.evaluateOneSide(d.male,unknown).breakdown.penalty;
        return [delta,g.concern(e,d.female,{...d.male,intimacyStatus:'experienced'}),g.concern(e,d.female,d.male)];
      },fixture.id);
      assert.deepEqual(score,[14,14,0]);
      if(width===1280){
        await page.evaluate(()=>{
          const e=GameEngine,c=CountyChronicle,previous=Math.random;
          for(const {row,mature} of c.readInbox(e))if(mature)c.resolve(e,row.id,-1);
          e.state.day=7;e.state.period=2;Math.random=()=>0;
          try{c.evening(e);}finally{Math.random=previous;}
          if(!c.readInbox(e).some(x=>x.ev.id==='first_private_choice'))throw Error('auto story did not enqueue');
        });
      }
      await page.locator('#profilePrivateInvite').click();
      const entry=await page.evaluate(()=>CountyChronicle.readInbox(GameEngine).find(x=>x.ev.id==='first_private_choice').row.id);
      const state=()=>page.evaluate(id=>{
        const d=GameEngine.state.dating.find(x=>x.id===id);
        return [PrivateHistory.status(d.male),PrivateHistory.status(d.female)];
      },fixture.id);
      assert.deepEqual(await state(),['unknown','none'],'invitation alone changed history');
      await page.locator(`[data-county-choice="${entry}"][data-idx="${confirmed?0:1}"]`).click();
      assert.deepEqual(await state(),confirmed?['experienced','experienced']:['unknown','none']);
      await page.reload({waitUntil:'domcontentloaded'});
      assert.deepEqual(await state(),confirmed?['experienced','experienced']:['unknown','none']);
      await page.evaluate(({id})=>{
        const e=GameEngine,c=CountyChronicle,d=e.state.dating.find(x=>x.id===id);
        c.setAdults(e,false);
        GameUI.openCharacterProfileModal(d.female,{isDating:true,datingId:id,role:'female'});
        if(PrivateHistory.concern(e,d.male,d.female)!==0)throw Error('adult feature still affects matches');
        if(c.invitePrivateStory(e,id,false).ok)throw Error('adult mode disabled');
      },fixture);
      assert.equal(await page.locator('#profilePrivateHistory').count(),0);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,confirmed?'explicit completion':'decline does not change history');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
