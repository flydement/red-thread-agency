'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8803/',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
    const e=GameEngine,[a,b]=e.state.members.filter(N2.playable);
    N2.select(GameUI,a.id);N2.gainRapport(b.id,3);
    // A completed ordinary dialogue is the source of the recent contact list.
    const r=N2Talk.begin(b.id,'daily');if(!r.ok)throw Error(r.msg);
    GameUI.renderAll();return [a.id,b.id];
   });
   const panel=page.locator('[data-r483-panel]');
   assert(await panel.isVisible());
   assert(await panel.evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   assert(await panel.locator('[data-r483-go=peer]').count()===1);
   await panel.locator('[data-r483-go=action][data-r483-key=wallet]').click();
   assert(await page.locator('[data-r481-dir]').isVisible());
   await page.locator('[data-standard-modal-close]').click();
   await panel.locator('[data-r483-edit]').click();
   assert(await page.locator('[data-r483-editor]').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   await page.locator('[data-r483-toggle=places][data-r483-key=park]').click();
   assert.equal(await page.locator('[data-r483-toggle=places][data-r483-key=park]').getAttribute('aria-pressed'),'true');
   await page.locator('[data-standard-modal-close]').click();
   await panel.locator('[data-r483-go=place][data-r483-key=park]').click();
   assert.equal(await page.evaluate(()=>GameEngine.state.currentScene),'park');
   await panel.locator('[data-r483-go=peer]').click();
   assert(await page.locator('[data-r483-contact]').isVisible());
   assert.equal(await page.locator('[data-r483-contact] [data-n2-say]').count(),6);
   assert.equal(await page.locator('#m3169PlayTogether').count(),0);
   await page.locator('[data-standard-modal-close]').click();
   assert(await panel.locator('[data-r483-go=action][data-r483-key=wallet]').isVisible());
   const r=await page.evaluate(([a,b])=>{
    const q=R4QuickActions,s=GameEngine.state,ctx=q.context(),before=JSON.stringify(q.read());
    const save=N2.save;N2.save=()=>false;const failed=q.toggle(ctx,'places','market'),failedAction=q.toggle(ctx,'actions','work');N2.save=save;
    const rollback=!failed.ok&&!failedAction.ok&&JSON.stringify(q.read())===before;
    N2.select(GameUI,b);const independent=q.read().places.length===0&&q.recent().length===0;
    const stale=!q.toggle(ctx,'places','market').ok;
    N2.select(GameUI,a);const same=q.read().places.join()==='park';
    const malformed=!q.toggle(q.context(),'places','nightclub').ok&&!q.toggle(q.context(),'actions','secret').ok;
    const c=q.context();for(const place of ['market','station','shop','morning_alley','creative_park'])assertFn(q.toggle(c,'places',place).ok);
    const capped=q.read().places.length===6&&!q.toggle(c,'places','river_jog').ok;
    function assertFn(x){if(!x)throw Error('toggle failed');}
    return {rollback,independent,stale,same,malformed,capped};
   },ids);
   assert.deepEqual(r,{rollback:true,independent:true,stale:true,same:true,malformed:true,capped:true});
   await page.reload({waitUntil:'domcontentloaded'});
   assert.equal(await page.evaluate(()=>R4QuickActions.read().places.length),6);
   if(width===390){
     const sandbox=await page.evaluate(()=>{
       const e=GameEngine,q=R4QuickActions,formal=JSON.stringify(q.read()),c=q.context();
       const copy=e.enterSandbox('copy').ok;const stale=!q.toggle(c,'places','park').ok;
       const removed=q.toggle(q.context(),'places','park').ok&&!q.read().places.includes('park');
       const exit=e.exitSandbox().ok;return copy&&stale&&removed&&exit&&JSON.stringify(q.read())===formal;
     });
     assert(sandbox);
   }
   await page.evaluate(()=>GameUI.setTab('dossiers'));
   assert.equal(await page.locator('[data-r483-panel]:visible').count(),0);
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS',width,height,'quick actions, contacts, favourites, persistence and isolation');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
