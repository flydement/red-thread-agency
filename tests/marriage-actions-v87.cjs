const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9007');
   const f=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];e.saveGame();GameUI.setTab('marriages');return {id:m.id,sat:m.satisfaction,money:e.state.money};
   });
   const wall=p.locator(`[data-marriage-row="${f.id}"]`);
   const fold=wall.locator('[data-marriage-action-fold]');
   assert.match(await wall.locator('.marriage-metrics-col').innerText(),new RegExp(`满意度 ${f.sat}/100`));
   assert.equal(await fold.evaluate(el=>el.open),false);
   assert.equal(await fold.locator('[data-care-act]').first().isVisible(),false);
   async function invite(container){
    const pub=container.locator('[data-outside-invite]'),secret=container.locator('[data-secret-invite]');
    const a=await pub.boundingBox(),b=await secret.boundingBox();
    assert.ok(a&&b&&Math.abs(a.y-b.y)<1&&b.x>=a.x+a.width&&Math.abs(a.width-b.width)<2&&a.height>=44&&b.height>=44,'both invites one row and touch friendly');
    await pub.click();
    await p.locator('#outsideInviteClose').click();
    await secret.click();
    await p.locator('#secretClose').click();
   }
   await invite(wall);
   const toggle=p.locator('#btnToggleMarriageBatch'),batch=p.locator('#marriageBatchBar');
   assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   await toggle.click();
   assert.equal(await toggle.getAttribute('aria-expanded'),'true');
   await p.locator('#btnBatchSelectAll').click();
   await p.locator('#btnCloseMarriageBatch').click();
   assert.equal(await batch.count(),0);
   assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   assert.equal(await toggle.evaluate(el=>el===document.activeElement),true);
   await toggle.click();
   assert.match(await batch.locator('.marriage-batch-count').innerText(),/已选 1/);
   await toggle.click();
   assert.equal(await batch.count(),0);

   await fold.locator('summary').click();
   assert.equal(await fold.locator('[data-care-act]').first().isVisible(),true);
   const actionNames=await fold.locator('.marriage-card-actions button').allTextContents();
   for(const name of ['纪念日小聚','真心话调解','电话回访','上门回访','默契沙龙','开解忍耐度','归档封存','劝离婚'])
    assert.ok(actionNames.some(label=>label.includes(name)),name);

   await p.evaluate(()=>GameUI.renderMarriagesAndRep());
   assert.equal(await fold.evaluate(el=>el.open),true,'rerender preserves this card’s open state');
   await fold.locator('summary').click();
   assert.equal(await fold.evaluate(el=>el.open),false);
   await p.locator('[data-tab=manage]').click();await p.locator('[data-msub=married]').click();
   const ledgerFold=p.locator(`[data-marriage-action-fold="ledger:${f.id}"]`);
   const ledgerCard=ledgerFold.locator('..');
   assert.match(await ledgerCard.innerText(),new RegExp(`满意度 ${f.sat}/100`));
   assert.equal(await ledgerFold.evaluate(el=>el.open),false);
   assert.equal(await ledgerFold.locator('[data-ledger-care]').isVisible(),false);
   await invite(ledgerCard);
   await ledgerFold.locator('summary').click();
   assert.equal(await ledgerFold.locator('[data-ledger-care]').isVisible(),true);
   assert.deepEqual(await ledgerFold.locator('.marriage-card-actions button').allTextContents(),actionNames);
   await ledgerFold.locator('[data-profile-married]').click();
   assert.equal(await p.locator('#profileActingIdentity').isVisible(),true,'shared chat button opens a profile in the operations ledger too');
   await p.locator('#btnCloseProfile').click();
   assert.equal(await ledgerFold.evaluate(el=>el.open),true);

   assert.equal(await p.evaluate(()=>GameEngine.state.money),f.money,'opening, canceling, and toggling never spend money');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'paired invites, two collapsed operation areas, live actions, no effects from browsing');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
