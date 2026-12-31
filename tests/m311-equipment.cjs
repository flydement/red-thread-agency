'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9321',{waitUntil:'domcontentloaded'});
  const ids=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=name=>({...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),name,age:30,status:'single'});
   const a=make('装备测试'),b=make('无关角色');e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);
   N2.profile(a.id).bodyCare={score:625,history:[{part:'head',item:'旧版使用记录',day:1,gain:125}]};N2.save();
   return [a.id,b.id];
  });
  const actor=ids[0];
  const register=()=>N2Items.registerAll([
   {id:'test-consumable',name:'测试消耗品',desc:'使用后不显示在身体上',icon:'🟩',bodyEffects:{head:50}},
   {id:'test-old',type:'equipment',name:'测试甲装备',desc:'身体值加成 200',icon:'🟦',bodyEffects:{head:200}},
   {id:'test-new',type:'equipment',name:'测试乙装备',desc:'身体值加成 100',icon:'🟨',bodyEffects:{head:100}},
   {id:'test-zero',type:'equipment',name:'测试零点装备',desc:'只显示外观',icon:'🟪',bodyEffects:{feet:0}}
  ]);
  // The built-in catalog keeps growing (M3.14 → M3.126 b3baac4 illustrated wardrobe); only require that it ships body-effect items.
  assert.ok(await page.evaluate(()=>N2Items.listRegistry().filter(x=>Object.keys(x.bodyEffects).length).length)>=9);
  await page.evaluate(register);
  await page.evaluate(id=>{for(const item of N2Items.listRegistry().filter(x=>x.id.startsWith('test-')))N2Items.addItem(item.id,1,id);
    N2Items.openDetailModal(GameUI,'test-consumable');},actor);
  assert.match(await page.locator('#modalSheet').innerText(),/消耗道具/);
  await page.locator('#n2ItemUseBtn').click();
  const body=page.locator('#m310Body'),marks=body.locator('[data-m311-equipped]');
  const score=()=>body.locator('#m310Score').innerText();
  const action=name=>body.locator('.m310-items li').filter({hasText:name}).getByRole('button');
  assert.match(await score(),/625/);assert.match(await body.locator('#m310Back').innerText(),/我的物品/);
  await action('测试消耗品').click();
  assert.match(await score(),/675/);assert.equal(await marks.count(),0);
  assert.match(await body.locator('.m310-history').innerText(),/使用后不显示在身体上/);
  await action('测试甲装备').click();assert.match(await score(),/875/);
  assert.equal(await marks.count(),1);assert.match(await marks.first().getAttribute('aria-label'),/测试甲装备/);
  assert.match(await body.locator('#m311Worn').innerText(),/测试甲装备/);
  await action('测试乙装备').click();
  await body.locator('#m311Cancel').click();assert.match(await score(),/875/);
  assert.equal(await page.evaluate(id=>N2Items.getCount('test-new',id),actor),1);
  assert.equal(await page.evaluate(id=>M3Body.use(id,'head','test-new').ok,actor),false);
  await action('测试乙装备').click();await body.locator('#m311Confirm').click();
  assert.match(await score(),/775/);assert.equal(await marks.count(),1);
  assert.match(await marks.first().getAttribute('aria-label'),/测试乙装备/);
  assert.equal(await page.evaluate(id=>N2Items.getCount('test-old',id),actor),0);
  assert.match(await body.locator('.m310-history').innerText(),/已替换 测试甲装备[\s\S]*−100/);
  await body.locator('.m310-part[data-m310-part=feet]').click();
  await action('测试零点装备').click();assert.match(await score(),/775/);assert.equal(await marks.count(),2);
  assert.match(await body.locator('.m310-history').innerText(),/测试零点装备[\s\S]*±0/);
  await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>M3Body.open(GameUI));
  assert.equal(await marks.count(),2);assert.match(await score(),/775/);
  assert.match(await body.locator('.m310-history').innerText(),/旧版使用记录/);
  assert(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  await page.evaluate(id=>{N2.select(GameUI,id);M3Body.open(GameUI);},ids[1]);
  assert.equal(await marks.count(),0);assert.match(await score(),/500/);
  assert.deepEqual(errors,[]);
  await page.close();console.log('PASS',width,height,'consumable history, single-slot replacement, no return, zero-point and save');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
