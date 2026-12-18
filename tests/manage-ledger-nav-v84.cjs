const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,740],[390,844],[844,390],[1280,900]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8995');
    await page.locator('[data-tab="manage"]').click();
    const pane=page.locator('#pane-manage');
    const group=pane.getByRole('group',{name:'关系台账'});
    const tabs=[['neighbors','#neighborAffairDesk'],['private-companion','#privateCompanionDesk'],['monastic','#monasticDesk'],['anonymous','[aria-label="匿名者台账"]']];
    const boxes=await Promise.all(tabs.map(([id])=>group.locator(`[data-msub="${id}"]`).boundingBox()));
    assert.ok(boxes.every(box=>box&&Math.abs(box.y-boxes[0].y)<1&&box.height>=(width<900?44:40)),'one row with large targets');
    for(const [id,selector] of tabs){
      const current=group.locator(`[data-msub="${id}"]`);
      await current.click();
      await pane.locator(selector).waitFor();
      assert.equal(await current.getAttribute('aria-current'),'page');
      assert.equal(await pane.locator('[data-msub][aria-current="page"]').count(),1);
      assert.equal(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      assert.equal(await group.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    }
    await pane.locator('[data-msub="inbox"]').click();
    assert.equal(await pane.locator('#county-inbox').isVisible(),true);
    await pane.locator('[data-msub="todo"]').click();
    assert.equal(await pane.locator('#manageTodoPage').isVisible(),true);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,'ledger navigation, touch targets, inbox + todo shortcuts, no horizontal page overflow');
    await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
