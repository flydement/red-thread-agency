'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{
    for(const [width,height] of [[320,760],[390,844],[1280,860]]){
      const url=process.env.BASE_URL||'http://127.0.0.1:8768/',page=await b.newPage({viewport:{width,height}}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8500);
      await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
      const $=s=>page.locator(s),ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Evening);
      const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      await page.goto(url);await ready();assert.equal(await $('.a5-evening').count(),0);
      const result=await page.evaluate(()=>{
        const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
        const hero=e.instantiateCharacter(GAME_CONFIG.HANDCRAFTED_CHARACTERS.find(x=>x.id==='c_hemingxuan'),true);
        Object.assign(hero,{privateDailyIntimacyPreference:true,needsParentConfirm:false,age:29,job:'摄影师'});
        const make=(id,name,age,job)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name,age,job,status:'single',needsParentConfirm:false});
        const s=e.state;s.members=[hero,make('guest','严守密',28,'教师'),make('pupil','复读生',19,'县中复读青年')];
        s.currentScene='nightmarket';s.friends=[];s.dating=[];s.marriages=[];
        N2.select(GameUI,hero.id);
        const r=A5PlayRounds.start('park');
        const rec=A5AdultDesk.read();rec.aftermath={day:s.day,kind:'hotel',pending:true};
        rec.followups=[{due:s.day,kind:'practice',peerId:'guest',result:'严守密',done:false}];
        N2.profile(hero.id).a5FreePlay={late:{ids:['guest'],day:s.day,arrived:[]},phoneHold:{ids:[hero.id,'guest'],day:s.day}};
        e.saveGame();return r;
      });
      assert(result.ok,result.msg);
      await page.reload();await ready();
      const snapshot=()=>page.evaluate(()=>JSON.stringify([GameEngine.state.day,GameEngine.state.period,N2.balance(),N2.getEnergy(N2.selectedId()),A5PlayRounds.openRound(),N2.profile(N2.selectedId()).a5FreePlay,String(M3Experience.count(GameEngine,N2.selectedId()))]));
      const before=await snapshot();
      await page.evaluate(()=>A5Evening.open());await frame();
      const panel=$('.a5-evening');assert(await panel.isVisible());
      assert(!/严守密|guest/.test(await panel.innerHTML()),'home exposed a guest');
      for(const x of ['anonymous','outside','neighbors','private-companion','moments','gather','freeplay','free','desk','schedule','round','after','play-phonecall','play-late'])assert(await $('[data-evening-go="'+x+'"]').isVisible(),x);
      assert.equal(await $('[data-evening-go=follow]').count(),0);
      assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth+1)));
      if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'.png'});
      await $('[data-evening-next=round]').click();await frame();
      assert.equal(await page.evaluate(()=>A5PlayRounds.openRound().kind),'park');
      assert(await $('.a5-now').isVisible());
      assert.equal(await snapshot(),before,'navigation charged or changed the round');
      await $('[data-a5-round=cancel],[data-a5-round=leave]').first().click();
      assert.equal(await page.evaluate(()=>A5PlayRounds.openRound()),null);
      await page.evaluate(()=>A5Evening.open());await frame();
      await $('[data-evening-go=follow]').click();await frame();
      assert(await $('[data-a5-follow-home]').isVisible());
      assert.equal(await page.evaluate(()=>A5PlayRounds.openRound()),null,'opened a follow-up without confirmation');
      await page.evaluate(()=>A5Evening.open());await frame();
      const previous=await snapshot();
      await $('[data-evening-go=play-phonecall]').click();
      assert(await $('.a5-freeplay').isVisible());
      assert.match(await $('.a5-freeplay').innerText(),/电话/);
      assert.equal(await snapshot(),previous);
      await page.evaluate(()=>{GameUI.closeModal();GameEngine.state.day++;GameUI.renderAll();});
      assert.equal(await $('[data-evening-go=play-phonecall]').count(),0);
      assert.match(await $('[data-evening-go=play-late]').innerText(),/查看到场/);
      for(const id of ['anonymous','outside','private-companion','neighbors']){
        await page.evaluate(()=>A5Evening.open());await frame();
        await $('[data-evening-go="'+id+'"]').click();
        assert.equal(await page.evaluate(()=>GameUI.manageSubTab),id);
      }
      await page.evaluate(()=>N2.select(GameUI,'guest'));
      assert.equal(await $('[data-evening-go=play-late]').count(),0);
      assert.equal(await $('[data-evening-toggle]').getAttribute('aria-expanded'),'false');
      await page.evaluate(()=>N2.select(GameUI,'pupil'));assert.equal(await panel.count(),0);
      await page.evaluate(()=>{N2.select(GameUI,'guest');CountyChronicle.setAdults(GameEngine,false);GameUI.renderAll();});
      assert.equal(await panel.count(),0);
      assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,'evening desk resume, read-only routes, anonymous labels and expiration');
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
