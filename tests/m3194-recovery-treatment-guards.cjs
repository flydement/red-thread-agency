'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const base=process.env.BASE_URL||'http://127.0.0.1:9531/';
 const key='red_thread_agency_a5_save_v1';
 try{
  for(const [width,height] of [[320,760],[1280,900]]){
   const ctx=await browser.newContext({viewport:{width,height}});
   await ctx.route('https://fonts.googleapis.com/**',r=>r.abort());
   const p=await ctx.newPage();p.setDefaultTimeout(12000);
   await p.goto(base,{waitUntil:'domcontentloaded'});
   const good=await p.evaluate(()=>GameEngine.exportSaveJSON());
   assert.equal(await p.evaluate(raw=>GameEngine.validSaveCore(JSON.parse(raw)),good),true);
   await p.evaluate(()=>{
    const e=GameEngine,h=M3174ProfileHealth,d=M386ExperienceDetails;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const a={id:'health-A',age:25,gender:'F',name:'<甲>'},b={id:'health-B',age:25,gender:'M',name:'乙'};
    window.__renderTypes=injury=>{
     const row=N2.profile(a.id);delete row.health174;h.addConditions(row,[injury]);
     document.getElementById('testActivity')?.remove();
     const box=document.createElement('div');box.id='testActivity';box.innerHTML=d.activityMarkup(e,[a,b]);
     document.body.prepend(box);box.querySelector('details').open=true;d.bindActivity(box);
    };
    window.__renderTypes('stage_abdominal_injury');
   });
   const box=p.locator('#testActivity'),check=v=>box.locator('[data-m398-type][value="'+v+'"]');
   assert.equal(await check('chest').isDisabled(),true);
   assert.match(await check('chest').locator('..').innerText(),/<甲>仍有腹部特殊状态/);
   await box.locator('[data-m398-all]').click();
   assert.deepEqual(await box.locator('[data-m398-type]:checked').evaluateAll(nodes=>nodes.map(e=>e.value).sort()),['foot','hand','oral']);
   await p.evaluate(()=>window.__renderTypes('stage_syphilis'));
   assert.equal(await check('anal').isDisabled(),true);
   assert.equal(await check('vaginal').isDisabled(),true);
   assert.match(await check('anal').locator('..').innerText(),/梅毒治疗/);
   await box.locator('[data-m398-all]').click();assert.equal(await check('anal').isChecked(),false);
   assert.equal(await check('hand').isChecked(),true);
   // Simulate only corrupted synthetic game data. Preserve the exact JSON.
   const restore=async raw=>{
    await p.evaluate(({raw,key})=>{sessionStorage.clear();localStorage.setItem(key,raw);},{raw,key});
    await p.goto(base,{waitUntil:'domcontentloaded'});
    const row=p.locator('#m349-'+key);
    assert.match(await row.innerText(),/格式无法确认/);
    assert.equal(await row.getByRole('link',{name:'尝试打开此档'}).count(),0);
    assert.equal(await row.getByRole('button',{name:'准备备份'}).count(),1);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),raw);
   };
   await restore('{"day":7,"members":[]}');
   const deep=JSON.stringify({...JSON.parse(good),usedHandcraftedIds:{}});
   assert.equal(await p.evaluate(raw=>GameEngine.validSaveCore(JSON.parse(raw)),deep),true);
   await restore(deep);
   await p.evaluate(({good,key})=>localStorage.setItem(key,good),{good,key});
   await p.goto(base+'?recovery=1',{waitUntil:'domcontentloaded'});
   assert.equal(await p.locator('#m349-'+key).getByRole('link',{name:'尝试打开此档'}).count(),1);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),good);
   await ctx.close();console.log('PASS treatment picker and recovery validation',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
