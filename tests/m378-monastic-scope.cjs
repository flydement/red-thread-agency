const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8875/M3/';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   page.setDefaultTimeout(5000);
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
    const e=GameEngine;
    const [self,unrelated,reborn]=e.state.members.filter(p=>p.age>=18).slice(0,3);
    e.state.monasticLives=[
      {id:'my-retreat',person:{...self},stage:'returned',history:[]},
      {id:'past-life',person:{id:'previous',name:'旧身份本人'},stage:'reborn',rebornId:reborn.id,history:[]},
      {id:'foreign-retreat',person:{id:'foreign',name:'不相干记录'},stage:'ordained',history:[]}
    ];
    window.switchMonasticTestRole=id=>{
      N2.select(GameUI,id);
      GameUI.manageSubTab='monastic';GameUI.setTab('manage');
    };
    window.switchMonasticTestRole(self.id);
    return {self:self.id,other:unrelated.id,reborn:reborn.id};
   });
   const desk=page.locator('#monasticDesk');
   const badge=desk.locator('.relationship-tab-count');
   const practice=desk.locator('.monastic-tag').first();
   const cards=desk.locator('[data-monastic-row]');
   assert.equal(await badge.innerText(),'1');
   assert.equal(await practice.innerText(),'修行中 0 位');
   assert.equal(await cards.count(),1);
   assert.equal(await cards.first().getAttribute('data-monastic-row'),'my-retreat');
   assert.equal(await page.evaluate(id=>MonasticLife.count(GameEngine,id),ids.self),1);
   await page.evaluate(id=>window.switchMonasticTestRole(id),ids.other);
   assert.equal(await badge.innerText(),'0');
   assert.equal(await cards.count(),0);
   assert.equal(await desk.locator('#monasticCandidate').evaluate(el=>el.value),ids.other);
   assert.deepEqual(await desk.locator('#monasticCandidate option').evaluateAll(els=>els.map(el=>el.value).filter(Boolean)),[ids.other]);
   assert.equal(await desk.locator('#monasticSearch').isVisible(),false);
   await desk.locator('#monasticEnter').click();
   assert.match(await page.locator('#monasticDialog').innerText(),/本人出家/);
   await page.locator('#monasticDialogBack').click();
   await page.evaluate(id=>window.switchMonasticTestRole(id),ids.reborn);
   assert.equal(await badge.innerText(),'1');
   assert.equal(await cards.first().getAttribute('data-monastic-row'),'past-life');
   assert.equal(await page.evaluate(id=>MonasticLife.count(GameEngine,id),ids.reborn),1);
   await page.evaluate(()=>window.switchMonasticTestRole(''));
   assert.equal(await badge.innerText(),'3');
   assert.equal(await practice.innerText(),'修行中 1 位');
   assert.equal(await cards.count(),3);
   assert.equal(await page.evaluate(()=>MonasticLife.count(GameEngine)),3);
   assert.equal(await desk.locator('#monasticSearch').count(),1);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'scoped history, counts, candidate, role switching and agency view');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
