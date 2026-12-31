'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9442/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'m119',name:'排版测试',job:'脱衣舞女',age:30,gender:'F',status:'single'};
   e.state.members=[a];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   e.state.m36Experience={'p:m119':{count:'1100',trainingPoints:'25'}};
   N2.select(GameUI,a.id);N2.openOwnProfile(GameUI);
  });
  await page.locator('#n2OwnGoSettings').click();
  const theatre=page.locator('.m3119-theatre-settings');
  assert.ok(await theatre.evaluate(el=>{
   const [a,b]=el.children;return b.getBoundingClientRect().top-a.getBoundingClientRect().bottom>=8;
  }));
  await theatre.locator('[data-m398-show-rules] > summary').click();
  assert.equal(await theatre.locator('.m3119-rule-list > div:visible').count(),60); // theatre catalogue has 60 programs since A5 (industrial and park programs added)
  assert.ok(await theatre.locator('.m3119-rule-list').evaluate(el=>el.children[1].getBoundingClientRect().top-el.children[0].getBoundingClientRect().bottom>=5));
  assert.equal(await theatre.locator('[data-m398-show-rules]').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await theatre.locator('[data-m398-show-rules] > summary').click();
  await page.locator('#m36ReceiveHotel').check();
  assert.match(await page.locator('#m36MailStatus').innerText(),/已开启/);
  await page.locator('#n2SettingsProfile').click();
  await page.locator('#m36Experience > summary').click();
  assert.equal(await page.getByText('按当前次数计算：',{exact:false}).isVisible(),false);
  await page.getByText('经验酬金说明',{exact:true}).click();
  assert.ok(await page.getByText('按当前次数计算：',{exact:false}).isVisible());
  await page.getByText('查看全部 24 级',{exact:true}).click();
  assert.equal(await page.locator('.m3119-level-list li:visible').count(),24);
  assert.equal(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('M3.119 两张规则卡间距、展开规则、24 级、酬金和来信开关，4 个视口通过');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
