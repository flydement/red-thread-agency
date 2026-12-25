'use strict';
// Personal hub: every module opens, shop and home work with the desk, and 18 is the adult line.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:860}}),errors=[];
    page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**',r=>r.abort());
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>window.GameEngine?.state&&window.N2,{},{timeout:60000});
    await page.evaluate(()=>{const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
      const make=(id,age,job)=>e.state.members.push({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age,job,status:'single'});
      make('hub-a',18,'快递员');make('hub-pupil',18,'县中复读青年');make('hub-young',17,'快递员');
      N2.select(GameUI,'hub-a');N2.profile('hub-a').personalBalance=20000;N2.save();GameUI.setTab('matchboard');});
    const hub=page.locator('#pane-matchboard .a5-hub');
    assert.equal(await hub.locator('.a5-hub-group').count(),5);
    assert.ok(await hub.locator('.a5-tile').count()>=24);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.a5-tile strong')].every(x=>x.scrollWidth<=x.clientWidth+1)),true,'labels fit at '+width);
    // Every module opens something without an error.
    const total=await hub.locator('.a5-tile').count();
    for(let i=0;i<total;i++){
      const name=await hub.locator('.a5-tile strong').nth(i).innerText();
      await hub.locator('.a5-tile').nth(i).click();
      const opened=await page.evaluate(()=>!document.getElementById('modalOverlay').classList.contains('is-hidden')||GameUI.activeTab!=='matchboard'||!!document.querySelector('dialog[open]'));
      assert.equal(opened,true,name+' opens');
      await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());GameUI.closeModal();GameUI.setTab('matchboard');});
    }
    // Buy and run a stall through the hub; the wallet moves by exactly the costs and net income.
    await hub.locator('[data-r481-open=enterprise]').click();
    await page.click('[data-r487-action=buy]');
    await page.waitForFunction(()=>R4Enterprise.read(N2.profile('hub-a')).stall||document.querySelector('dialog[open]'));
    if(await page.locator('dialog[open]').count())await page.locator('dialog[open] button').last().click();
    await page.waitForFunction(()=>R4Enterprise.read(N2.profile('hub-a')).stall);
    assert.equal(await page.evaluate(()=>N2.balance('hub-a','personal')),17500);
    await page.evaluate(()=>{GameUI.closeModal();GameUI.renderActiveTab();});
    assert.match(await hub.locator('[data-r481-open=enterprise]').innerText(),/经营中 1 家/);
    // Today panel links to the desk for an adult.
    await page.locator('#pane-matchboard .a5-today [data-r481-open=daily]').click();
    await page.locator('[data-r491-filter=all]').click();await page.locator('#m3Board').getByRole('button',{name:'打开安排台'}).click();
    assert.match(await page.locator('.a5-desk').innerText(),/安排台 · 满 18 岁/);
    // A pupil or a minor never gets the desk.
    assert.deepEqual(await page.evaluate(()=>['hub-a','hub-pupil','hub-young'].map(id=>A5AdultDesk.ageOk(GameEngine.state.members.find(m=>m.id===id)))),[true,false,false]);
    await page.evaluate(()=>{N2.select(GameUI,'hub-pupil');GameUI.setTab('matchboard');});
    assert.equal(await page.locator('#pane-matchboard [data-n2-section="a5-desk"]').count(),0);
    assert.equal(await page.locator('#pane-matchboard [data-n2-section="neighbors"]').count(),0);
    assert.equal(await page.locator('#pane-matchboard [data-n2-section="private-companion"]').count(),0);
    await page.evaluate(()=>{GameUI.setTab('manage');GameUI.manageSubTab='private-companion';GameUI.renderActiveTab();});
    assert.equal(await page.locator('.n2-manage-nav [data-n2-section="private-companion"]').count(),0);
    assert.equal(await page.locator('#privateCompanionDesk').count(),0);
    assert.deepEqual(errors,[]);await page.close();
  }console.log('PASS a5 life hub modules, stall purchase, desk link and age line');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
