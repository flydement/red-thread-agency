'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**',r=>r.abort());
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForFunction(()=>window.GameEngine?.state&&window.A5AdultDesk&&window.N2,{},{timeout:60000});
    const setup=await page.evaluate(()=>{
      const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
      const make=(id,name,age)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name,age,status:'single',countyHouseholdPressure:false});
      const adult=make('a5-adult','满龄甲',26),young=make('a5-young','未满乙',19);
      e.state.members=[adult,young];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
      N2.select(GameUI,adult.id);GameUI.setTab('manage');
      return {visible:A5AdultDesk.visible(),age:N2.actor().age,adults:CountyChronicle.data(e.state).adults};
    });
    assert.equal(setup.visible,true);
    await page.waitForSelector('#pane-manage [data-n2-section="a5-desk"]',{timeout:15000});
    await page.click('#pane-manage [data-n2-section="a5-desk"]');
    await page.waitForSelector('.a5-desk',{timeout:15000});
    assert.match(await page.locator('.a5-desk').innerText(),/安排台 · 满 21 岁/);
    await page.click('[data-a5-tab="will"]');
    await page.selectOption('[data-a5-pref="n2HotelPreference"]','no');
    await page.click('[data-a5-tab="tonight"]');
    assert.match(await page.locator('.a5-desk').innerText(),/今晚开放|夜店|公园/);
    await page.click('[data-a5-tab="after"]');
    await page.click('[data-a5-tab="relation"]');
    assert.match(await page.locator('.a5-desk').innerText(),/友邻/);
    await page.click('[data-a5-tab="schedule"]');
    assert.match(await page.locator('.a5-desk').innerText(),/晚上/);
    await page.click('[data-a5-tab="goal"]');
    assert.match(await page.locator('.a5-desk').innerText(),/生活目标/);
    await page.click('[data-a5-tab="play"]');
    assert.match(await page.locator('.a5-desk').innerText(),/街景三档/);
    await page.click('[data-a5-tab="places"]');
    assert.match(await page.locator('.a5-desk').innerText(),/街区场所/);
    await page.click('[data-a5-tab="category"]');
    assert.match(await page.locator('.a5-desk').innerText(),/普通分类/);
    assert.match(await page.locator('.a5-desk').innerText(),/特殊分类/);
    await page.click('[data-a5-cat-save]');
    await page.click('[data-a5-tab="collect"]');
    assert.match(await page.locator('.a5-desk').innerText(),/只交流桌/);
    await page.click('[data-a5-tab="round"]');
    assert.match(await page.locator('.a5-desk').innerText(),/多对一/);
    assert.match(await page.locator('.a5-desk').innerText(),/多对多/);
    await page.click('[data-a5-interact="swapParty"]');
    assert.match(await page.locator('.a5-desk').innerText(),/带伴侣参加/);
    await page.click('[data-a5-round="cancel"]');
    await page.click('[data-a5-interact="manyToOne"]');
    assert.match(await page.locator('.a5-desk').innerText(),/对应对象/);
    assert.match(await page.locator('.a5-desk').innerText(),/带伴侣参加/);
    await page.click('[data-a5-round="cancel"]');
    await page.click('[data-a5-interact="manyToMany"]');
    assert.match(await page.locator('.a5-desk').innerText(),/双方各有多人/);
    await page.click('[data-a5-round="cancel"]');
    await page.click('[data-a5-tab="home"]');
    await page.click('[data-a5-pause]');
    const paused=await page.evaluate(()=>A5AdultDesk.guardMain(N2.actor(),'street'));
    assert.match(paused,/暂停期/);
    const young=await page.evaluate(()=>{
      N2.select(GameUI,'a5-young');GameUI.setTab('manage');
      return {visible:A5AdultDesk.visible(),age:N2.actor().age,html:document.getElementById('pane-manage')?.innerHTML||''};
    });
    assert.equal(young.visible,false);
    assert.equal(young.age,19);
    assert.equal(await page.locator('#pane-manage [data-n2-section="a5-desk"]').count(),0);
    const office=await page.evaluate(()=>{
      N2.select(GameUI,'');
      return {office:A5AdultDesk.officeVisible()};
    });
    assert.equal(office.office,true);
    await page.evaluate(()=>M3Desk.open('family'));
    await page.waitForSelector('#m3Board',{timeout:10000});
    assert.match(await page.locator('#m3Board').innerText(),/家庭协商台/);
    for(const [width,height] of [[390,844],[1280,900]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{N2.select(GameUI,'a5-adult');GameUI.manageSubTab='a5-desk';GameUI.setTab('manage');});
      await page.waitForSelector('.a5-desk');
      const overflow=await page.locator('.a5-desk').evaluate(el=>el.scrollWidth<=el.clientWidth+4);
      assert.equal(overflow,true,width+' overflow');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS a5 adult desk browser flow');
  }finally{
    await browser.close();
  }
})().catch(err=>{console.error(err);process.exit(1);});
