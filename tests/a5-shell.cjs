'use strict';
// Phone shell: the dock always shows the chosen page, and nothing covers its buttons.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
    page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**',r=>r.abort());
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>window.GameEngine?.state&&window.N2,{},{timeout:60000});
    await page.evaluate(()=>{const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
      for(let i=0;i<30;i++)e.state.members.push({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'s'+i,age:28,status:'single'});N2.select(GameUI,'');});
    const frame=()=>page.waitForTimeout(120);
    const deskY=()=>page.evaluate(()=>document.querySelector('.desk-panel').getBoundingClientRect().top);
    for(const mode of ['','s1']){
      await page.evaluate(m=>{N2.select(GameUI,m);scrollTo(0,0);},mode);
      for(const tab of ['dossiers','marriages','manage','matchboard']){
        await page.evaluate(()=>scrollTo(0,0));await frame();
        await page.click('.desk-tabs [data-tab="'+tab+'"]');await frame();
        const y=await deskY();assert.ok(y>=40&&y<=90,mode+' '+tab+' content starts at '+y);
        assert.equal(await page.locator('#pane-'+tab).isVisible(),true);
        assert.equal(await page.locator('#a5MiniBar').isVisible(),true);
      }
    }
    // Reading position is kept per tab; tapping the same tab again returns to its top.
    await page.evaluate(()=>{N2.select(GameUI,'');});
    await page.click('[data-tab="dossiers"]');await frame();
    await page.evaluate(()=>scrollBy(0,700));await frame();const at=await deskY();
    await page.click('[data-tab="marriages"]');await frame();await page.click('[data-tab="dossiers"]');await frame();
    assert.ok(Math.abs(await deskY()-at)<4);
    await page.click('[data-tab="dossiers"]');await frame();assert.ok(await deskY()>=40);
    // The slim bar is live and advances through the normal button.
    const before=await page.locator('#a5MiniBar strong').innerText();
    await page.click('#a5MiniBar button');
    await page.waitForFunction(t=>document.getElementById('topDateText').textContent.trim()!==t,before);
    await frame();
    assert.equal(await page.evaluate(()=>document.querySelector('#a5MiniBar strong').textContent),await page.evaluate(()=>document.getElementById('topDateText').textContent.trim()));
    // A dialog covers the dock, not the other way round.
    await page.evaluate(()=>{GameUI.closeModal?.();GameUI.closeEncounter?.();document.getElementById('openHandbookBtn').click();});await frame();
    assert.equal(await page.evaluate(()=>{const r=document.querySelector('.desk-tabs').getBoundingClientRect(),el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return Boolean(el.closest('.modal-overlay'));}),true);
    await page.evaluate(()=>GameUI.closeModal());
    await page.click('.a5-dock-world');await frame();
    assert.equal(await page.evaluate(()=>scrollY),0);assert.equal(await page.locator('#a5MiniBar').isVisible(),false);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    // Desktop keeps the original tabs.
    await page.setViewportSize({width:1280,height:900});await frame();
    assert.equal(await page.locator('.a5-dock-world').isVisible(),false);
    assert.equal(await page.locator('.desk-tabs').evaluate(el=>getComputedStyle(el).position),'static');
    await page.click('[data-tab="dossiers"]');
    assert.ok(await page.locator('#pane-dossiers .filter-bar .section-heading').evaluate(el=>el.offsetHeight<50),'member list title is one line');
    assert.deepEqual(errors,[]);
    console.log('PASS a5 phone dock, status bar, reading position and desktop layout');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
