'use strict';
// Desk counts must equal what the profile ledger really recorded.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
    page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**',r=>r.abort());
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForFunction(()=>window.GameEngine?.state&&window.A5AdultDesk&&window.N2,{},{timeout:60000});
    await page.evaluate(()=>{
      const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
      const mk=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:'人'+id,gender,age:28,status:'single',countyHouseholdPressure:false});
      const base=[mk('A','M'),mk('B','F'),mk('C','F'),mk('D','M')];
      window.fresh=()=>{
        e.state.members=base.map(x=>({...x}));e.state.friends=[];e.state.dating=[];e.state.marriages=[];
        delete e.state.a5AdultDesk;e.state.m36Experience={};e.state.day++;e.state.period=2;
        for(const p of base)e.state.m36Experience['p:'+p.id]={accepted386:['hand','oral','chest','foot','vaginal']};
        N2.select(GameUI,'A');
      };
      window.snap=id=>{const x=e.state.m36Experience['p:'+id]||{},d=e.state.a5AdultDesk?.records?.['p:'+id]||{};
        return {actual:Number(x.actual335||0),hand:Number(x.details386?.acts?.hand||0),desk:d.stats||{},settle:d.lastSettle,energy:N2.getEnergy(id),health:M3174ProfileHealth.read(e,id)?.overall};};
    });
    const play=(open,action,extra)=>page.evaluate(([open,action,extra])=>{fresh();const before=snap('A');
      const [fn,...args]=open;const o=A5PlayRounds[fn](...args);const out=A5PlayRounds.choose(action,extra);
      return {o,out,before,A:snap('A'),B:snap('B')};},[open,action,extra]);
    const gain=(r,label)=>r.A.settle.receipt.gain.find(x=>x[0]===label)?.[1];
    const hand=await page.evaluate(()=>A5PlayRounds.categoryNames.hand);

    for(const [open,action,extra] of [
      [['startMeet','private'],'invite',{venue:'hotel',categories:['hand'],peerIds:['B']}],
      [['start','park'],'category',{categories:['hand'],peerId:'B'}],
      [['startOnline'],'invite',{mode:'private',categories:['hand'],peerId:'B'}]
    ]){
      const r=await play(open,action,extra);assert.equal(r.out.ok,true,r.out.msg);
      for(const id of ['A','B']){
        assert.equal(r[id].actual,1);assert.equal(r[id].hand,1);
        assert.equal(r[id].desk.categoryCounts.hand,1,open+' '+id);
        assert.equal(r[id].desk.categoryTimes,1);assert.equal(r[id].desk.people,1);assert.equal(r[id].desk.times,1);
      }
      assert.equal(gain(r,hand),'+1 次');
    }
    const multi=await play(['startMeet','multi'],'invite',{venue:'hotel',categories:['hand'],peerIds:['B','C','D']});
    assert.equal(multi.A.hand,3);assert.equal(multi.A.desk.categoryCounts.hand,3);assert.equal(multi.A.desk.people,3);assert.equal(multi.A.actual,3);assert.equal(multi.B.actual,3);

    const men=await play(['startMeet','private'],'invite',{venue:'hotel',categories:['vaginal'],peerIds:['D']});
    assert.equal(men.out.ok,false);

    const stay=await play(['start','hotel'],'stay',{});
    assert.equal(stay.out.ok,true);assert.equal(stay.A.health,stay.before.health);assert.equal(stay.before.energy-stay.A.energy,2);
    assert.equal(stay.A.desk.people,0);assert.equal(stay.A.settle.reviewPending,false);
    assert.equal(stay.A.settle.receipt.score.some(x=>x[0]==='再约'),false);

    const declined=await page.evaluate(()=>{fresh();A5PlayRounds.startOnline();
      const rec=GameEngine.state.a5AdultDesk.records['p:A'];rec.onlineInbox=[{id:'x',from:'B',mode:'anonymous',day:GameEngine.state.day,status:'pending'}];
      GameEngine.state.members.find(p=>p.id==='B').anonymousPreference=false;
      return {out:A5PlayRounds.choose('accept',{inviteId:'x',categories:['hand']}),A:snap('A')};});
    assert.match(declined.out.msg,/停止/);assert.equal(declined.A.actual,0);assert.equal(declined.A.desk.rounds||0,0);

    const urge=await page.evaluate(()=>{fresh();A5PlayRounds.setUrge(true);A5PlayRounds.startUrge();A5PlayRounds.choose('accept');
      A5PlayRounds.startMeet('private');A5PlayRounds.choose('invite',{venue:'hotel',categories:['hand'],peerIds:['B']});
      return GameEngine.state.a5AdultDesk.records['p:A'].urge.count;});
    assert.equal(urge,1);

    // The real buttons: several categories and several partners can be picked.
    await page.evaluate(()=>{fresh();GameUI.manageSubTab='a5-desk';GameUI.setTab('manage');});
    await page.click('[data-a5-group="meet"]');await page.click('[data-a5-meet="multi"]');
    await page.click('[data-a5-meet-venue][value="hotel"]');
    await page.click('[data-a5-meet-cat][value="hand"]');await page.click('[data-a5-meet-cat][value="oral"]');
    assert.equal(await page.locator('[data-a5-meet-cat]:checked').count(),2);
    await page.click('[data-a5-meet-next="3"]');
    await page.click('[data-a5-meet-peer][value="B"]');
    assert.equal(await page.locator('[data-a5-meet-next="4"]').isDisabled(),true);
    await page.click('[data-a5-meet-peer][value="C"]');await page.click('[data-a5-meet-next="4"]');
    assert.match(await page.locator('#a5DeskPreviewCols').innerText(),/\+2 次/);
    for(const id of ['A','B','C'])await page.click('[data-a5-self-confirm][value="'+id+'"]');
    await page.click('[data-a5-meet-invite]');
    const sheet=await page.locator('.a5-settle-sheet').innerText();
    assert.match(sheet,/\+2 次/);assert.doesNotMatch(sheet,/\+3 次/);
    assert.equal(await page.evaluate(()=>snap('A').desk.categoryTimes),4);
    // A running match says what to do, and its reminders go away once handled.
    await page.evaluate(()=>{fresh();document.querySelector('.a5-settle-sheet header button')?.click();
      A5PlayRounds.startInteract('contest');
      const rec=GameEngine.state.a5AdultDesk.records['p:A'];rec.contestInbox=[{id:'m',from:'B',day:GameEngine.state.day,visibility:'private',status:'pending'}];
      window.joined=A5PlayRounds.choose('join',{inviteId:'m'});
      A5AdultDesk.setTab('round');GameUI.manageSubTab='a5-desk';GameUI.setTab('manage');});
    assert.equal(await page.evaluate(()=>joined.ok),true);
    assert.match(await page.locator('.a5-next').innerText(),/下一步/);
    if(process.env.SHOT)await page.locator('.a5-desk').screenshot({path:process.env.SHOT});
    await page.click('.btn-primary[data-a5-round="finish"]');
    assert.match(await page.evaluate(()=>GameEngine.state.a5AdultDesk.records['p:A'].rounds.current.result),/本人第\d名/);
    await page.click('.a5-settle-sheet header button');
    let desk=await page.locator('.a5-desk').innerText();
    assert.match(desk,/待处理的后续/);assert.match(desk,/明天可以处理/);assert.doesNotMatch(desk,/note/);
    await page.evaluate(()=>{GameEngine.state.day++;A5AdultDesk.refresh?.();GameUI.setTab('manage');});
    await page.click('[data-a5-follow-now]');await page.click('[data-a5-round="stop"]');
    desk=await page.locator('.a5-desk').innerText();
    assert.doesNotMatch(desk,/待处理的后续|待回访/);
    assert.equal(await page.evaluate(()=>GameEngine.state.a5AdultDesk.records['p:A'].contestAftermath.pending),false);
    assert.deepEqual(errors,[]);
    console.log('PASS a5 desk counts match the profile, selection flow and settlement');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
