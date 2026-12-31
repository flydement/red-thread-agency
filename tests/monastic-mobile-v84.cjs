const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,740],[360,780],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   if(!await page.locator('link[href*="styles-monastic-mobile.css"]').count())
     await page.addStyleTag({url:new URL('styles-monastic-mobile.css',base).href});
   await page.locator('[data-tab=manage]').click();
   await page.evaluate(()=>{
    const eng=GameEngine,ui=GameUI;
    const person=eng.state.members.find(c=>c.age>=18);
    const fixture={
      candidates:[{...person,id:'offer',name:'可以安排出家的在册人物'}],
      rows:[{id:'active',person:{...person,name:'顾静缘名字特意加很长用来验证位置'},stage:'ordained',points:20,history:[]},
            {id:'archived',person,stage:'reborn',points:1000,history:[{day:1,text:'已完成涅槃'}]}]
    };
    window.MonasticLife={snapshot:()=>fixture,birthPeople:()=>[]}; // familyLife.js reads birthPeople since A5.106
    ui.renderMonasticLedger(document.getElementById('pane-manage'),'');
   });
   const desk=page.locator('#monasticDesk'),enroll=desk.locator('#monasticEnroll');
   const row=desk.locator('[data-monastic-row="active"]'),drawer=row.locator('.monastic-milestones');
   assert.equal(await enroll.locator('input').isVisible(),false);
   assert.equal(await drawer.locator('[data-monastic-action=cleanse]').isVisible(),false);
   assert.equal(await row.locator('[data-monastic-action=chant]').isVisible(),true);
   assert.equal(await row.locator('[data-monastic-action=teach]').isVisible(),true);
   assert.equal(await drawer.locator('summary').innerText().then(s=>s.includes('80 点')),true);
   assert.equal(await desk.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await drawer.locator('summary').click();
   assert.equal(await drawer.locator('progress').getAttribute('value'),'20');
   assert.equal(await drawer.locator('[data-monastic-action=cleanse]').isDisabled(),true);
   for (const el of await desk.locator('button:visible,summary:visible').all())
     assert.ok((await el.boundingBox()).height>=43.5,'touch target shorter than 44 CSS pixels');
   await enroll.locator('summary').click();
   await enroll.locator('input').fill('在册');
   await enroll.locator('select').selectOption('offer');
   const button=enroll.locator('#monasticEnter');
   assert.equal(await button.isEnabled(),true);
   await button.click();
   const dialog=page.locator('#monasticDialog');
   assert.equal(await dialog.isVisible(),true);
   await dialog.locator('#monasticDialogBack').click();
   assert.equal(await button.evaluate(el=>document.activeElement===el),true);
   await desk.locator('[data-monastic-row=archived] [data-monastic-action=details]').click();
   assert.match(await dialog.innerText(),/只读/);
   assert.match(await dialog.innerText(),/已完成涅槃/);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'compact disclosures, long name and no overflow, 44px controls, archived info, confirmation focus restoration');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
