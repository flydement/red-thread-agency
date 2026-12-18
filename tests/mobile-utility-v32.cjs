const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
const old=process.env.OLD_BASE_URL;
async function boxes(page, ids){
 return page.evaluate(ids=>ids.map(id=>{
  const el=document.getElementById(id), b=el.getBoundingClientRect();
  return {x:b.x,y:b.y,w:b.width,h:b.height};
 }),ids);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  if(old){
    const original=await browser.newPage({viewport:{width:390,height:780}});
    await original.goto(old,{waitUntil:'domcontentloaded'});
    await original.evaluate(()=>{const e=GameEngine,c=CountyChronicle;c.data(e.state).inbox=Array.from({length:18},(_,i)=>({id:'old_'+i,eventId:'book_shelf',day:e.state.day}));GameUI.renderAll();});
    const oldBoxes=await boxes(original,['openInboxBtn','openDebugBtn']);
    assert.ok(oldBoxes[1].y>oldBoxes[0].y,'v31 reproduction: sandbox wraps below inbox');
    await original.close();
  }
  for(const width of [320,360,390,430,768,844,1280]){
    const page=await browser.newPage({viewport:{width,height:850},hasTouch:width<=900});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base,{waitUntil:'domcontentloaded'});
    const links=['openCountyBtn','openInboxBtn','openDebugBtn'];
    const rects=await boxes(page,width<=900?[...links,'utilityMoreBtn']:links);
    const baseY=rects[0].y;
    assert.ok(rects.every(item=>Math.abs(item.y-baseY)<3&&item.x>=0&&item.x+item.w<=width+1),'three shortcuts remain on one line');
    if(width<=900){
      assert.ok(rects.every(item=>item.h>=44&&item.w>=44),'all targets are comfortably tappable');
      const more=page.locator('#utilityMoreBtn');
      assert.equal(await page.locator('#openHandbookBtn').isVisible(),false);
      await more.tap();
      assert.equal(await page.locator('#openHandbookBtn').isVisible(),true);
      assert.equal(await page.locator('#toggleAudioBtn').isVisible(),true);
      await page.keyboard.press('Escape');
      assert.equal(await more.getAttribute('aria-expanded'),'false');
      assert.equal(await more.evaluate(el=>document.activeElement===el),true);
      await more.tap();
      await page.locator('.brand-title').first().tap();
      assert.equal(await more.getAttribute('aria-expanded'),'false');
      if(width===390){
        await more.tap();
        await page.locator('#toggleAudioBtn').tap();
        assert.equal(await page.locator('#toggleAudioBtn').getAttribute('aria-pressed'),'true');
        assert.equal(await more.getAttribute('aria-expanded'),'false');
        await more.tap();
        await page.locator('#openHandbookBtn').tap();
        await page.locator('#closeHbBtn').tap();
        // Even a large unread count never changes any shortcut's position.
        await page.evaluate(()=>{
          const e=GameEngine,c=CountyChronicle,d=c.data(e.state);d.inbox=Array.from({length:123},(_,i)=>({id:'nav_'+i,eventId:'book_shelf',day:e.state.day}));GameUI.renderAll();
        });
        assert.equal(await page.locator('#utilityInboxCount').innerText(),'99+');
        assert.match(await page.locator('#openInboxBtn').getAttribute('aria-label'),/123/);
        const after=await boxes(page,[...links,'utilityMoreBtn']);
        assert.deepEqual(after,rects);
        await page.evaluate(()=>{CountyChronicle.data(GameEngine.state).inbox=[];GameUI.renderAll();});
      }
    }else{
      assert.equal(await page.locator('#utilityMoreBtn').isVisible(),false);
      assert.equal(await page.locator('#openHandbookBtn').isVisible(),true);
      assert.equal(await page.locator('#toggleAudioBtn').isVisible(),true);
    }
    await page.locator('#openCountyBtn').click();await page.locator('#county-agenda').waitFor();
    await page.locator('#openInboxBtn').click();await page.locator('#county-inbox').waitFor();
    await page.locator('#openDebugBtn').click();await page.locator('#rtaSandboxSaveNotice').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'one-row shortcuts, menu/badge behavior, functional entry points');
    await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
