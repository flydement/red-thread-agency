'use strict';
// A previously displayed button can never make a choice in a new view.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{
    const url=process.env.BASE_URL||'http://127.0.0.1:8768/',page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
    await page.goto(url);await page.waitForFunction(()=>window.GameUI?.world&&window.A5View);
    await page.evaluate(()=>{
      const e=GameEngine,ui=GameUI;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
      const make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,job:'营业员',
        age:30,gender:'F',status:'single',privateDailyIntimacyPreference:true,needsParentConfirm:false});
      e.state.members=[make('first'),make('second')];N2.select(ui,'first');
      const one=q=>document.querySelector(q);
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const time=A5View.capture();
      e.state.period++;
      check(!time()&&time(true),'period must expire, background refresh can continue');
      const slot=A5View.capture();
      e.saveSlot='normal';check(!slot()&&!slot(true),'different save slot');
      e.saveSlot='practice';check(!slot(),'returning must not reactivate a stale handler');
      for(const [panel,button,change] of [
        ['freeplay','[data-freeplay-open]',()=>e.state.period=(e.state.period+1)%3],
        ['free','[data-free-on]',()=>e.state.day++],
        ['gather','[data-gather-open]',()=>e.state=structuredClone(e.state)],
        ['moments','[data-m3251-mode=street]',()=>e.state.n2.actorId='second']
      ]){
        M3Desk.open(panel);
        if(panel==='free')one('[data-free-tab=auto]').click();
        const old=one(button);check(old&&!old.disabled,'missing '+button);
        change();
        const before=JSON.stringify(e.state);
        old.click();
        check(JSON.stringify(e.state)===before,panel+' changed a different view');
        check(one('#modalSheet').closest('.modal-overlay').classList.contains('is-hidden'),panel+' stale controls visible');
        check(!A5AutoPlay.isIdleRunning(),'started stale timer');
      }
      N2.select(ui,'first');ui.navigateDesk('manage','a5-desk');
      one('[data-a5-tab=schedule]').click();
      check(one('[data-a5-tab=schedule]').classList.contains('btn-primary'),'schedule not open');
      N2.select(ui,'second');ui.navigateDesk('manage','a5-desk');
      check(one('.a5-home-grid'),'previous resident tab leaked');
      const before=JSON.stringify(e.state.a5AdultDesk);
      const deskButton=one('[data-a5-enter=private]');
      e.state.period=(e.state.period+1)%3;
      deskButton.click();
      check(!A5PlayRounds.openRound()&&JSON.stringify(e.state.a5AdultDesk)===before,'old invitation accepted');
      check(!deskButton.isConnected,'stale actions should refresh');
      const next=one('[data-a5-enter=private]');CountyChronicle.setAdults(e,false);next.click();
      check(!one('.a5-desk')&&!A5PlayRounds.openRound(),'disabled adult play reopened');
    });
    assert.deepEqual(errors,[]);
    console.log('PASS A5 resident, slot, replacement, time and eligibility checks on adult pages');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
