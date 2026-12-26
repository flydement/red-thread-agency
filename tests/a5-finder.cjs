'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,710],[390,844],[844,390],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height}}),errors=[];
      page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(7000);
      await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.GameUI?.world);
      const state=()=>page.evaluate(()=>JSON.stringify(GameEngine.state));
      const find=page.locator('.a5-finder[open]'),input=find.locator('input');
      const row=id=>find.locator('[data-find-go="'+id+'"]');
      const start=async()=>{await page.locator('#a5Find').click();await find.waitFor();};
      const before=await state();
      await start();
      if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'.png'});
      assert(await find.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1));
      assert.equal(await row('daily').count(),0);
      const ids=await find.locator('[data-find-go]').evaluateAll(rows=>rows.map(r=>r.dataset.findGo));
      assert.equal(ids.length,new Set(ids).size);
      await input.fill('街区 入会');assert.equal(await find.locator('[data-find-go]').count(),1);
      await find.locator('[data-find-star="dossiers"]').click();await input.fill('');
      await find.locator('[data-stars]').click();
      assert.equal(await find.locator('[data-find-go]').count(),1);
      await page.keyboard.press('Escape');await find.waitFor({state:'hidden'});
      await page.keyboard.press('Control+k');await find.waitFor();
      assert.equal(await find.locator('[aria-pressed=true][data-find-star]').count(),1);
      assert.equal(await state(),before,'navigation preferences must not change save data');
      await input.fill('入会');await input.press('Enter');
      assert(await page.locator('#registerAllStreet').isVisible());
      if(width<=640){
        await page.locator('#a5MiniBar .a5-mini-find').click();
        await row('outside').click();
        assert.equal(await page.evaluate(()=>GameUI.manageSubTab),'outside');
      }
      await page.evaluate(()=>{
        const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
        const actor=(id,age,job)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age,job,status:'single'});
        e.state.members=[actor('grown',28,'营业员'),actor('pupil',19,'县中复读青年')];
        N2.select(GameUI,'grown');scrollTo(0,0);
      });
      const personal=await state();
      await start();assert.equal(await find.locator('[aria-pressed=true][data-find-star]').count(),0);
      for(const id of ['a5-desk','free','gather','moments','anonymous','outside','private-companion','neighbors','autoplay'])assert(await row(id).isVisible(),id);
      assert.equal(await row('annual').count(),0);
      assert.equal(await state(),personal);
      await input.fill('不会匹配');assert.match(await find.innerText(),/没有匹配/);
      await input.fill('匿名者');await row('anonymous').click();
      assert(await page.locator('[data-n2-section=anonymous][aria-current]').isVisible());
      await start();await page.evaluate(()=>CountyChronicle.setAdults(GameEngine,false));
      await row('a5-desk').click();
      assert.equal(await page.evaluate(()=>GameUI.manageSubTab),'anonymous');
      await start();assert.equal(await row('free').count(),0);
      await page.evaluate(()=>N2.select(GameUI,'pupil'));
      await row('outside').click();
      assert.equal(await page.evaluate(()=>GameUI.activeTab),'matchboard');
      await start();
      for(const id of ['a5-desk','free','gather','moments','anonymous','outside','private-companion','neighbors','freeplay'])assert.equal(await row(id).count(),0,id);
      await input.fill('挂机');await input.press('Enter');
      assert.match(await page.locator('#m3Board .r4101-current').innerText(),/全自动人生/);
      assert.deepEqual(errors,[]);
      console.log('PASS feature finder',width,'search, stars, mode, guards and navigation');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
