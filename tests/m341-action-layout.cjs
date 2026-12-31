'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9344/M3/',{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    e.state.marriages[0].male.age=32;N2.select(GameUI,e.state.marriages[0].male.id);
   });
   const sheet=p.locator('#modalSheet');
   for(const [trigger,title] of [['life-plan','临江生活计划'],['requests','街坊委托'],['marriage','我的婚姻与隐情'],['income','街坊兼职']]){
    await p.locator(`[data-m3-${trigger}]`).first().click();
    const dialog=sheet.locator('.m341-action-panel'),header=dialog.locator(':scope>header');
    assert.equal(await header.locator('h2').innerText(),title);
    assert(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
    if(trigger==='requests'){
      assert.equal(await dialog.locator('.n2-stamps').count(),0);
      await dialog.getByText('任务步骤',{exact:true}).first().click();
      await dialog.locator('[data-n2-neighborhood-request]').first().click();
      // M3.128 (0c2271f): accepted request shows 「进行中 · 0 / N 步」 (js/n2Town.js:509).
      assert.match(await dialog.locator('.m3128-request-progress').innerText(),/进行中\s+0 \/ \d+ 步/);
    }
    if(trigger==='income'){
      await dialog.locator('[data-m3-income-filter=available]').click();
      assert.equal(await dialog.locator('[data-m3-income-filter=available]').getAttribute('aria-pressed'),'true');
      assert.equal(await dialog.getByText('到岗与结算规则',{exact:true}).isVisible(),true);
    }
    await sheet.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    await header.locator('button').evaluate(el=>{
      const sheet=el.closest('.modal-sheet').getBoundingClientRect(),close=el.getBoundingClientRect();
      if(close.top<sheet.top-1||close.bottom>sheet.bottom+1)throw new Error('Close button was scrolled offscreen');
    });
    await header.getByRole('button',{name:'关闭'}).click();
    assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   }
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'four native entry points, sticky close, request progress, job filters and no overflow');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
