'use strict';
// Desk navigation: resume returns to the open round's group, daily subpages stay marked, and home reminders open the pending item.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  try{
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**',r=>r.abort());
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>window.GameEngine?.state&&window.A5AdultDesk&&window.A5PlayRounds&&window.N2);
    await page.evaluate(()=>{
      const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
      const make=(id,name,age,job,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name,age,job,gender,status:'single',countyHouseholdPressure:false});
      e.state.members=[make('desk-a','安排甲',26,'快递员','M'),make('desk-p','复读丙',19,'县中复读青年','F')];
      e.state.friends=[];e.state.dating=[];e.state.marriages=[];
      N2.select(GameUI,'desk-a');GameUI.setTab('manage');GameUI.manageSubTab='a5-desk';GameUI.renderActiveTab();
    });
    await page.waitForSelector('.a5-desk');

    const cards=await page.locator('.a5-home-grid .a5-play-card').evaluateAll(nodes=>nodes.map(n=>Math.round(n.getBoundingClientRect().width)));
    assert.equal(cards.length,5);
    assert.ok(cards[4]<cards[0]+8,'last home card stays in its column');

    await page.click('[data-a5-tab="schedule"]');
    assert.equal(await page.locator('[data-a5-group="daily"]').evaluate(el=>el.classList.contains('btn-primary')),true);
    assert.equal(await page.locator('.a5-tabs [data-a5-tab="schedule"]').evaluate(el=>el.classList.contains('btn-primary')),true);
    assert.match(await page.locator('.a5-desk').innerText(),/按上午、下午、晚上/);

    await page.click('[data-a5-group="daily"]');
    await page.click('[data-a5-enter="practice"]');
    const cat=await page.evaluate(()=>Object.keys(A5PlayRounds.categoryNames)[0]);
    assert.equal((await page.evaluate(c=>A5PlayRounds.start('practice',{category:c}),cat)).ok,true);
    await page.evaluate(()=>{A5AdultDesk.setTab('home');A5AdultDesk.refresh();});
    await page.click('[data-a5-resume]');
    assert.equal(await page.locator('[data-a5-group="place"]').evaluate(el=>el.classList.contains('btn-primary')),true);
    assert.match(await page.locator('.a5-now').innerText(),/分类练习/);
    await page.click('[data-a5-round="cancel"]');
    assert.equal(await page.locator('[data-a5-round-group="practice"]').evaluate(el=>el.classList.contains('btn-primary')),true);

    await page.evaluate(()=>{
      const rec=GameEngine.state.a5AdultDesk.records['p:desk-a'];
      rec.followups=[{day:GameEngine.state.day-1,due:GameEngine.state.day,kind:'practice',peerId:'desk-p',result:'对方谢绝',done:false}];
      rec.aftermath={day:GameEngine.state.day,kind:'hotel',pending:true};
      A5AdultDesk.setTab('home');A5AdultDesk.refresh();
    });
    assert.match(await page.locator('[data-a5-follow-home]').innerText(),/1 条到期待续/);
    await page.click('[data-a5-follow-home]');
    assert.equal(await page.locator('[data-a5-group="after"]').evaluate(el=>el.classList.contains('btn-primary')),true);
    assert.match(await page.locator('.a5-now').innerText(),/到期待续/);
    await page.click('[data-a5-round="stop"]');
    await page.evaluate(()=>{A5AdultDesk.setTab('home');A5AdultDesk.refresh();});
    await page.click('[data-a5-after-home]');
    assert.equal(await page.locator('[data-a5-tab="after"]').evaluate(el=>el.classList.contains('btn-primary')),true);
    assert.match(await page.locator('.a5-desk').innerText(),/今日主事件/);

    await page.evaluate(()=>{A5AdultDesk.setGroup('people');A5AdultDesk.refresh();});
    assert.match(await page.locator('.a5-desk').innerText(),/暂无符合安排台条件的对象/);
    assert.equal(await page.locator('.a5-desk').innerText().then(t=>t.includes('复读丙')),false);

    const affinity=await page.evaluate(()=>{
      const e=GameEngine;
      e.state.members.push({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'desk-b',name:'安排乙',age:24,job:'店员',gender:'F',status:'single'});
      e.state.privateCompanionSocial=[{ids:['desk-a','desk-b'],affinity:70,count:1,chatCount:1,giftCount:0}];
      const started=PrivateCompanion.start(e,'desk-a','desk-b',{confirmed:true});
      PrivateCompanion.social(e,'desk-a','desk-b','topic','listen');
      A5AdultDesk.setTab('ledger');A5AdultDesk.refresh();
      const thread=e.state.privateCompanionThreads[0];
      return {ok:started.ok,thread:thread.affinity,text:document.querySelector('.a5-desk')?.innerText||''};
    });
    assert.equal(affinity.ok,true);
    assert.ok(affinity.thread<77);
    assert.match(affinity.text,/私密伴侣/);
    assert.match(affinity.text,/\b77\b/);

    assert.deepEqual(errors,[]);
    console.log('PASS desk resume group, daily tabs, home reminders and ledger affinity');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
