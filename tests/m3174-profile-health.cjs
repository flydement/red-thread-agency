'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9474/',{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const mk=(id,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id,name,age:29,gender:'F',status:'single'});
    e.state.members=[mk('health-a','状态甲'),mk('health-b','状态乙')];
    e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    N2.select(GameUI,'health-a');N2.openOwnProfile(GameUI);
   });
   const $=s=>page.locator(s),section=$('#m3174ProfileHealth');
   assert.equal(await section.count(),1);
   assert.equal(await section.locator('[data-m3174-health]').count(),11);
   assert.deepEqual(await section.locator('[data-m3174-health] dd strong').allTextContents(),Array(11).fill('100'));
   assert.match(await section.innerText(),/暂无特殊状态/);
   assert.deepEqual(await section.locator('.m3179-clean-value b').allTextContents(),Array(11).fill('100'));
   assert.deepEqual(await section.locator('.m3174-health-grid dt:first-child').allTextContents(),
    ['头部','口部','手部','足部','胸部','身体','屁股','腹部','阴部','肛门'].map(label=>label+'健康度'));
   assert.equal(await section.locator('[data-m3174-health=neck],[data-m3174-health=eyes],[data-m3174-health=ears]').count(),0);
   assert.equal(await page.evaluate(()=>Object.hasOwn(N2.profile('health-a'),'health174')),false);
   await page.evaluate(()=>{
    const p=N2.profile('health-a');p.health174={overall:82,parts:{head:53,hands:0,hips:70,feet:61,upper:68,pelvis:40,mouth:89,anus:17},cleanliness:{overall:75,parts:{hands:62,feet:0,mouth:85}}};
    N2.setEnergy('health-a',0);N2.save();N2.openOwnProfile(GameUI);
   });
   for(const [key,value] of [['overall',82],['head',53],['hands',0],['upper',68],['hips',70],['feet',61],['mouth',89],['pelvis',40],['anus',17]]){
    assert.equal(await section.locator('[data-m3174-health='+key+'] dd strong').textContent(),String(value));
   }
   for(const [key,value] of [['overall',75],['hands',62],['feet',0],['mouth',85],['head',100]]){
    assert.equal(await section.locator('[data-m3174-health='+key+'] .m3179-clean-value b').textContent(),String(value));
   }
   assert.match(await section.locator('[data-m3174-status=exhausted]').textContent(),/精力已耗尽/);
   assert.equal(await section.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.evaluate(()=>N2.openOwnProfile(GameUI));
   assert.equal(await section.locator('[data-m3174-health=hands] dd strong').textContent(),'0');
   await page.evaluate(()=>{N2.select(GameUI,'health-b');N2.openOwnProfile(GameUI);});
   assert.deepEqual(await section.locator('[data-m3174-health] dd strong').allTextContents(),Array(11).fill('100'));
   assert.equal(await section.locator('[data-m3174-status=exhausted]').count(),0);
   await $('#n2OwnGoSettings').click();assert.equal(await section.count(),0);
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS health defaults, 10 requested health categories, active status, reload and role scope',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
