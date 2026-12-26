'use strict';
// Affordances and labels must fit at each breakpoint in both roles.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
    p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');
    await p.waitForFunction(()=>window.GameUI?.world&&window.N2);
    const tick=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    await p.evaluate(()=>{
      const e=GameEngine;e.enterSandbox('fresh');
      e.state.members=[{...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'frame',age:29,name:'吴微雨',status:'single'}];
      e.state.year=12;e.state.month=11;e.state.dayOfMonth=22;e.state.money=123456789;
    });
    for(const id of ['','frame']){
      await p.evaluate(id=>N2.select(GameUI,id),id);
      for(const [width,height] of [[320,690],[360,760],[390,844],[640,730],[641,740],[736,460],[768,1024],[844,390],[901,670],[1024,780],[1101,620],[1111,768],[1280,820],[1440,900],[1680,850]]){
        await p.setViewportSize({width,height});await p.evaluate(()=>scrollTo(0,0));await tick();
        const issues=await p.evaluate(()=>{
          const out=[],one=s=>document.querySelector(s);
          for(const b of document.querySelectorAll('.top-bar button,.brand-title,.metric-item,.desk-tabs button,.world-toolbar button')){
            if(!b.offsetWidth)continue;
            const rect=b.getBoundingClientRect();
            if(b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)out.push((b.id||b.className)+' clips '+b.scrollWidth+'×'+b.scrollHeight+' > '+b.clientWidth+'×'+b.clientHeight);
            if(!b.matches('.scene-tab')&&(rect.left<-.5||rect.right>innerWidth+1))out.push((b.id||b.className)+' outside viewport');
            if(innerWidth<=900&&b.matches('button')&&rect.height<44)out.push((b.id||b.className)+' small');
          }
          const game=one('#pixelCanvas').getBoundingClientRect();
          if(game.width/game.height>2.01||game.width/game.height<1.58)out.push('ratio '+game.width/game.height);
          if(one('.brand-title').getBoundingClientRect().right>one('#n2ActorButton').getBoundingClientRect().left+1)out.push('title overlaps switch');
          if(document.documentElement.scrollWidth>innerWidth)out.push('page overflow');
          if(one('#sceneQuickStrip').querySelectorAll('button').length!==22)out.push('missing streets');
          if(innerWidth<=640&&one('.desk-tabs [aria-pressed=true]')!==one('.a5-dock-world'))out.push('world inactive');
          return out;
        });
        assert.deepEqual(issues,[],(id||'office')+' '+width+' '+JSON.stringify(issues));
      }
    }
    await p.setViewportSize({width:320,height:760});await tick();
    const readout=p.locator('.date-readout');
    await readout.click();assert.equal(await readout.getAttribute('aria-expanded'),'true');
    assert(await p.locator('#topFestivalText').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await readout.click();
    const btn=p.locator('.desk-tabs [data-tab=matchboard]');
    await btn.click();await tick();
    assert.equal(await btn.getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('.desk-tabs [aria-pressed=true]').count(),1);
    const mini=p.locator('#a5MiniBar strong');
    assert(await mini.isVisible()&&await mini.evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert.match(await btn.getAttribute('aria-label'),/个人行动/);
    await btn.focus();await p.keyboard.press('ArrowRight');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.tab),'dossiers');
    assert.equal(await p.evaluate(()=>GameUI.activeTab),'matchboard');
    await p.keyboard.press('Enter');await tick();
    assert.equal(await p.evaluate(()=>GameUI.activeTab),'dossiers');
    assert.deepEqual(errors,[]);
    console.log('PASS A5 adaptive frame, scene proportions, input focus and both roles at 15 widths');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
