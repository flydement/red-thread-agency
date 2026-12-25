'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9465/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   const person=(id,name,gender,status)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name,gender,age:30,status});
   const pair=(kind,i)=>({id:kind+i,male:person(kind+'a'+i,(i===0?'共用词':'常规')+kind+i,'M',kind),
     female:person(kind+'b'+i,'成员'+kind+i,'F',kind),children:[],affection:70,satisfaction:75,compatibility:80});
   e.state.members=[person('visitor','来访者','F','single')];e.state.friends=[];
   e.state.marriages=Array.from({length:7},(_,i)=>pair('married',i));
   e.state.dating=Array.from({length:7},(_,i)=>pair('dating',i));
   N2.select(GameUI,'visitor');GameUI.setTab('marriages');
  });
  const dir=p.locator('#n2FamilyDirectory'),filter=id=>dir.locator('[data-family-filter='+id+']');
  const rows=kind=>dir.locator(kind?'[data-family-page-item='+kind+']:visible':'[data-family-page-item]:visible');
  const search=dir.locator('#n2FamilySearch'),count=dir.locator('#n2FamilySearchCount'),page=dir.locator('#n2FamilyPage');
  assert.deepEqual(await dir.locator('[data-family-filter]').allTextContents(),['全部','家庭','交往']);
  assert.equal(await filter('all').getAttribute('aria-pressed'),'true');
  assert.match(await count.innerText(),/14/);
  assert.equal(await rows().count(),6);
  await dir.locator('[data-family-step="1"]').click();
  assert.match(await page.innerText(),/2 \/ 3/);
  await filter('dating').click();
  assert.equal(await rows('married').count(),0);assert.equal(await rows('dating').count(),6);
  assert.match(await page.innerText(),/1 \/ 2/);
  await dir.locator('[data-family-step="1"]').click();
  assert.equal(await rows('dating').count(),1);
  await rows('dating').first().click();
  await p.locator('#n2DatingVisitClose').click();
  assert.match(await page.innerText(),/2 \/ 2/);
  await search.fill('共用词');
  assert.equal(await rows('dating').count(),1);
  await filter('married').click();
  assert.equal(await search.inputValue(),'共用词');
  assert.equal(await rows('married').count(),1);assert.equal(await rows('dating').count(),0);
  await filter('all').click();
  assert.equal(await rows().count(),2);
  await search.fill('没有这位成员');
  await filter('dating').click();
  assert.match(await dir.locator('#n2FamilyEmpty').innerText(),/没有符合条件的交往情侣/);
  await p.evaluate(()=>GameUI.renderAll());
  assert.equal(await filter('dating').getAttribute('aria-pressed'),'true');
  assert.equal(await search.inputValue(),'没有这位成员');
  assert.ok(await dir.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
