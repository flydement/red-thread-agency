const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const mid=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.unrevealedSecrets=[];m.female.name='现任配偶测试';
    GameUI.setTab('marriages');
    return m.id;
   });
   const person=p.locator(`[data-profile-married="${mid}:male"]`).first();
   await person.click();
   const facts=p.locator('#profilePersonalDetails'),chat=p.locator('#profileMarriedChat');
   const listen=chat.locator('[data-counsel-married="listen"]');
   assert.equal(await facts.evaluate(x=>x.open),false);
   assert.equal(await chat.evaluate(x=>x.open),false);
   assert.equal(await facts.locator('.profile-attr-grid').isVisible(),false);
   assert.equal(await listen.isVisible(),false);
   assert.match(await p.locator('#profileCurrentRelationships').innerText(),/现任配偶测试/);
   await facts.locator('summary').click();
   await chat.locator('summary').click();
   assert.equal(await facts.locator('.profile-attr-grid').isVisible(),true);
   await listen.click();await listen.click();
   assert.equal(await facts.evaluate(x=>x.open),true);
   assert.equal(await chat.evaluate(x=>x.open),true);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#btnCloseProfile').click();
   await person.click();
   assert.equal(await facts.evaluate(x=>x.open),false);
   assert.equal(await chat.evaluate(x=>x.open),false);
   const spouse=p.locator('#profileCurrentRelationships [data-current-kind="marriage"]');
   await spouse.click();
   assert.match(await p.locator('#btnCloseProfile').innerText(),/返回/);
   assert.equal(await p.locator('#btnExitProfile').isVisible(),true);
   await p.locator('#btnCloseProfile').click();
   assert.equal(await spouse.evaluate(el=>el===document.activeElement),true);
   await spouse.click();
   await p.locator('#btnExitProfile').click();
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'default folding, details after interaction, and reopening');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
