'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [w,h] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9448/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'M'}),id:'worker-test',name:'测试',age:46,gender:'M',job:'自由职业',district:'东门老街',status:'single'};
   e.state.members=[a];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=3000;N2Street.openShop(GameUI,'careers');
  });
  const picker=page.locator('.m3127-career-picker'),query=picker.getByRole('searchbox');
  assert.equal(await picker.locator('select').count(),0);
  assert.equal(await picker.locator('[data-m3127-job]').count(),5);
  assert.match(await picker.locator('#m3127CareerCount').innerText(),/第 1 /);
  await picker.getByRole('button',{name:'下一页'}).click();
  assert.match(await picker.locator('#m3127CareerCount').innerText(),/第 2 /);
  assert.equal(await picker.locator('[data-m3127-job]').count(),5);
  await picker.locator('[data-m3127-career-group=trade]').click();
  assert.match(await picker.locator('#m3127CareerCount').innerText(),/第 1 /);
  await query.fill('农民工');
  assert.equal(await picker.locator('[data-m3127-job]').count(),1);
  assert.equal(await picker.locator('[data-m3127-job]').innerText(),'农民工\n农业工艺与制造');
  assert.ok(await picker.getByRole('button',{name:'确认换工作'}).isDisabled());
  await picker.locator('[data-m3127-job]').click();
  assert.match(await picker.locator('#m3127CareerSelected').innerText(),/农民工.*120/);
  await picker.getByRole('button',{name:'确认换工作'}).click();
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.deepEqual(await page.evaluate(()=>[N2.actor().job,N2.balance('worker-test','personal')]),['农民工',2880]);
  assert.equal(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await page.evaluate(()=>N2Street.openShop(GameUI,'archive'));
  const district=page.locator('#m3115District'),beforeScene=await page.evaluate(()=>GameEngine.state.currentScene);
  assert.equal(await district.locator('select').count(),0);
  assert.equal(await district.locator('[data-m3127-district]').count(),5);
  assert.ok(await district.getByRole('button',{name:/支付.*更改街区/}).isDisabled());
  await district.getByRole('searchbox',{name:'搜索街区'}).fill('汽车站');
  const target=district.locator('[data-m3127-district="南门交通口"]');
  assert.equal(await target.count(),1);await target.click();
  assert.match(await district.locator('#m3127DistrictSelected').innerText(),/南门交通口/);
  assert.equal(await page.evaluate(()=>N2.balance('worker-test','personal')),2880);
  await district.getByRole('button',{name:/支付.*更改街区/}).click();
  assert.deepEqual(await page.evaluate(()=>[N2.actor().district,N2.balance('worker-test','personal'),GameEngine.state.currentScene]),['南门交通口',1880,beforeScene]);
  assert.equal(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await page.evaluate(()=>{CountyChronicle.setAdults(GameEngine,true);N2.openOwnProfile(GameUI);});
  const stylesMatch=await page.evaluate(()=>{
    const a=document.querySelector('#m3115Satisfaction > summary'),b=document.querySelector('#m36Experience > summary');
    return Boolean(a&&b&&getComputedStyle(a).backgroundColor===getComputedStyle(b).backgroundColor&&
      getComputedStyle(a,'::after').borderRightWidth===getComputedStyle(b,'::after').borderRightWidth&&
      getComputedStyle(a,'::before').content==='none');
  });
  assert.equal(stylesMatch,true);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('M3.127 职业列表分类、搜索、五项分页、确认收费与移动端样式通过');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
