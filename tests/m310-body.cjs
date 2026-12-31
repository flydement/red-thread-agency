'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9318',{waitUntil:'domcontentloaded'});
  const ids=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
     name,age:30,status:'single',isUnmarriedPregnant:false});
   const a=make('外观主角','F'),b=make('另一位角色','M');
   e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);N2.save();return [a.id,b.id];
  });
  const actor=ids[0],body=page.locator('#m310Body');
  assert.match(await page.locator('.m310-home-value').innerText(),/500 \/ 1000/);
  await page.locator('#pane-matchboard .is-self.n2-person-card').click();
  await page.locator('#m310Appearance').click();
  assert.match(await body.innerText(),/我的外观.*500 \/ 1000/s);
  assert.equal(await body.locator('svg.m310-figure[data-m312-model=female]').count(),1);
  const femaleContour=await body.locator('[data-m312-contour]').getAttribute('d');
  const femaleHair=await body.locator('[data-m312-hair]').getAttribute('d');
  assert.equal(await body.locator('#m310Garment').count(),0);
  assert.equal(await body.locator('.m310-part[data-m310-part]').count(),12); // M3.126 (b3baac4) added 下装
  for(const [part,label] of [['head','头'],['hands','手'],['chest','胸部'],['belly','肚子'],['pelvis','私密部位'],['hips','臀部'],['legs','腿'],['feet','脚'],['neck','颈部'],['upper','上身'],['waist','腰部'],['bottom','下装']]){
    await body.locator('[data-m310-part='+part+']').click();
    assert.match(await body.locator('#m310PartHeading').innerText(),new RegExp(label));
    assert.equal(await body.locator('[data-m310-item]:enabled').count(),0);
  }
  assert(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  assert(await body.locator('[data-m310-part=pelvis]').evaluate(e=>e.getBoundingClientRect().height>=44));
  if(process.env.BODY_SCREENSHOT&&width===390){await body.locator('[data-m310-part=head]').click();await page.screenshot({path:process.env.BODY_SCREENSHOT});}
  await body.locator('#m310Back').click();assert.match(await page.locator('#modalSheet h2').first().innerText(),/我的档案/);
  await page.locator('#m310Appearance').click();
  // This mock registration lives only in the regression browser, not in the shipped registry.
  const fixture=()=>{N2Items.register({id:'__body_fixture',name:'回归测试用',bodyEffects:{head:175,feet:410,invalid:900,hands:-20}});};
  await page.evaluate(fixture);
  await page.evaluate(id=>N2Items.addItem('__body_fixture',3,id),actor);
  await body.locator('[data-m310-part=hands]').click();
  assert.equal(await body.locator('[data-m310-item]:enabled').count(),0);
  assert.equal(await page.evaluate(id=>M3Body.use(id,'hands','__body_fixture').ok,actor),false);
  await body.locator('[data-m310-part=head]').click();
  await body.locator('.m310-items li').filter({hasText:'回归测试用'}).getByRole('button').click();
  assert.match(await body.locator('#m310Score').innerText(),/675 \/ 1000/);
  assert.match(await body.locator('.m310-history').innerText(),/头 · 回归测试用.*\+175/s);
  await body.locator('[data-m310-part=feet]').click();
  await body.locator('.m310-items li').filter({hasText:'回归测试用'}).getByRole('button').click();
  assert.match(await body.locator('#m310Score').innerText(),/1000 \/ 1000/);
  assert.match(await body.locator('.m310-history').innerText(),/脚 · 回归测试用.*\+325/s);
  assert(await body.locator('.m310-items li').filter({hasText:'回归测试用'}).getByRole('button').isDisabled());
  assert.equal(await page.evaluate(id=>N2Items.getCount('__body_fixture',id),actor),1);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>M3Body.open(GameUI));
  assert.match(await body.locator('#m310Score').innerText(),/1000 \/ 1000/);
  assert.equal(await body.locator('.m310-history li').count(),2);
  const outcome=await page.evaluate(([a,b])=>{
   const e=GameEngine;N2.setEnergy(a,20);N2.setEnergy(b,0);
   N2.dailyEnergyRecover(e.state.day+1);
   const overnight=[N2.profile(a).energy,N2.profile(b).energy];
   const discounted=N2.energyCost(a,10,{bodyActivity:'intimacy'}).cost;
   return {overnight,discounted,ordinary:N2.energyCost(a,10).cost,min:N2.energyCost(a,5,{bodyActivity:'intimacy'}).cost,
     work:N2.energyCost(a,25,{bodyActivity:'work'}).cost,food:M3Body.benefits(a).food,other:M3Body.score(b)};
  },ids);
  assert.deepEqual(outcome,{overnight:[85,0],discounted:5,ordinary:10,min:1,work:20,food:2,other:500});
  await page.evaluate(([a,b])=>{N2.select(GameUI,b);N2Items.register({id:'__body_fixture',name:'回归测试用',bodyEffects:{head:175}});},ids);
  assert.equal(await page.evaluate(id=>M3Body.use(id,'head','__body_fixture').ok,actor),false);
  await page.evaluate(()=>M3Body.open(GameUI));
  assert.equal(await body.locator('svg.m310-figure[data-m312-model=male]').count(),1);
  assert.notEqual(await body.locator('[data-m312-contour]').getAttribute('d'),femaleContour);
  assert.notEqual(await body.locator('[data-m312-hair]').getAttribute('d'),femaleHair);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',width,height,'seven controls, cap, inventory, history, role isolation, recovery and fatigue');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
