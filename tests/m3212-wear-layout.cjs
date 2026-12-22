'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height}});
      await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
      await page.evaluate(()=>{
        const sheet=document.createElement('section');
        sheet.style.cssText='position:fixed;z-index:99999;inset:10px;max-width:700px;margin:auto;overflow:auto;background:#f9f5ed;padding:14px;box-sizing:border-box';
        const host=document.createElement('div');
        host.id='wear-test';host.className='m3212-wear';sheet.append(host);document.body.append(sheet);
        const e={state:{n2:{profiles:{'p:1':{health174:{overall:24}}}}}};
        const plans=[
          [{id:1,name:'林晓薇'},{overall:{health:8,clean:20},parts:{hands:{health:2,clean:10},feet:{health:3,clean:10}}}],
          [{id:2,name:'梁文博'},{overall:{health:4,clean:16},parts:{head:{health:1,clean:4}}}],
          [{id:3,name:'刘阿伟'},{overall:{health:6,clean:24},parts:{hands:{health:2,clean:10}}}]];
        const before=JSON.stringify(e);
        window.wearTest={e,plans,before};
        window.M3174ProfileHealth.renderWearDetails(host,e,plans);
      });
      const host=page.locator('#wear-test'),groups=host.locator('details');
      assert.equal(await groups.count(),3);
      assert.equal(await host.locator('details[open]').count(),0);
      assert.match(await groups.first().locator('summary').innerText(),/林晓薇.*3 项变化.*健康度偏低/);
      await groups.first().locator('summary').click();
      assert.equal(await host.locator('details[open]').count(),1);
      assert.equal(await groups.first().locator('tbody tr').count(),3);
      assert.match(await groups.first().locator('tbody tr').first().innerText(),/24→16/);
      await groups.nth(1).locator('summary').click();
      assert.equal(await host.locator('details[open]').count(),2);
      await page.evaluate(()=>{
        const {e,plans,before}=window.wearTest;
        window.M3174ProfileHealth.renderWearDetails(document.querySelector('#wear-test'),e,plans);
        if(JSON.stringify(e)!==before)throw Error('Preview has modified the model');
      });
      assert.equal(await host.locator('details[open]').count(),2);
      assert(await host.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      assert(await groups.first().locator('table').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await groups.first().locator('summary').click();
      assert.equal(await host.locator('details[open]').count(),1);
      await page.evaluate(()=>window.M3174ProfileHealth.renderWearDetails(document.querySelector('#wear-test'),window.wearTest.e,[]));
      assert(await host.isHidden());
      console.log(width+'x'+height+': compact groups, independent expansion, no overflow or model writes');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
