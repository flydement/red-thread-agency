'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9487/',{waitUntil:'domcontentloaded'});
  const eligibility=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender,job='职工',age=31)=>({...e.generateRandomCharacter('market',{forceRandom:true,gender,youngAdult:true}),id,name:id,age,job,status:'single',privateDailyIntimacyPreference:true});
   const roles=[mk('viewer','M'),mk('worker','F','失足妇女'),mk('dancer','F','脱衣舞女'),mk('fan','M'),mk('minor','F','失足妇女',17)];
   e.state.members=roles;e.state.dating=[];e.state.marriages=[];e.state.friends=[];
   N2.select(GameUI,'viewer');e.state.currentScene='market';e.state.period=0;
   roles.forEach(p=>{N2.profile(p.id).personalBalance=5000;});
   const secret=e.addUnspokenSecret('fan','蔬菜爱好者'),minor=e.addUnspokenSecret('minor','蔬菜爱好者');
   N2.save();N2Gossip.open(GameUI,'npc_chen');
   return {market:roles.map(p=>M394Theatre.canPerform(p,'market')),old:roles.map(p=>M394Theatre.canPerform(p,'nightclub')),secret:secret.ok,minor:minor.ok};
  });
  assert.deepEqual(eligibility,{market:[false,true,false,true,false],old:[false,true,true,false,false],secret:true,minor:false});
  const open=()=>page.getByRole('button',{name:'只观看 · 菜市口奇观',exact:true}).click();
  await open();
  const rules=page.locator('[data-m398-show-rules]'),go=page.locator('#m394Finish');
  assert.equal(await rules.locator('dt').count(),12);assert.match(await rules.textContent(),/不涉及真实动物/);
  const read=()=>page.evaluate(()=>({viewer:N2.balance('viewer','personal'),worker:N2.balance('worker','personal'),
    fan:N2.balance('fan','personal'),watched:Number(M393PerformanceStats.personalSummary(GameEngine,'viewer').totals.watch),
    joined:Number(M393PerformanceStats.personalSummary(GameEngine,'viewer').totals.joined),stamp:GameEngine.state.m394Theatre?.serial||0}));
  const watch=async()=>{
   await page.locator('#m394Watch').click();
   assert.deepEqual(await page.locator('#m394Lead option').evaluateAll(opts=>opts.map(o=>o.value)),['','worker','fan']);
   await page.locator('#m394Lead').selectOption('worker');
   assert.equal(await page.locator('#m394WatchPrograms input').count(),12);
   assert.equal(new Set(await page.locator('#m394WatchPrograms [data-m3162-prop]').allTextContents()).size,12);
   for(const k of ['market_radish','market_crab'])await page.locator('#m394WatchPrograms [value="'+k+'"]').check();
  };
  const confirm=async()=>{await page.locator('#m394ConfirmFold').evaluate(d=>{d.open=true;});for(const choice of await page.locator('input[name=confirm]').all())await choice.check();};
  await watch();assert.match(await page.locator('#m394Quote').innerText(),/1,000/);await confirm();await go.click();
  assert.deepEqual(await read(),{viewer:4000,worker:(await read()).worker,fan:5000,watched:2,joined:0,stamp:1});
  assert.doesNotMatch(await page.locator('#m394Theatre').innerText(),/道具费.*已包含/);
  await watch();
  await page.locator('[name=join]').check();assert.match(await page.locator('#m394Quote').innerText(),/1,588.*188/);
  await confirm();
  const before=await read();
  await page.evaluate(()=>{window._m3162Save=N2.save;N2.save=()=>false;});
  await go.click();assert.match(await page.locator('#m394Status').innerText(),/钱包和统计都未变动/);assert.deepEqual(await read(),before);
  await page.evaluate(()=>{N2.save=window._m3162Save;});
  await go.click();
  assert.equal((await read()).viewer,2412);assert.equal((await read()).joined,2);
  assert.match(await page.locator('#m394Theatre').innerText(),/道具费 ¥188/);
  await page.evaluate(()=>{N2.select(GameUI,'fan');GameEngine.state.currentScene='market';N2.profile('fan').theatrePerformanceEnabled=true;N2.profile('viewer').personalBalance=10;N2Gossip.open(GameUI,'npc_chen');});
  await open();await page.locator('#m394Perform').click();
  // R4.36 remembers the last program picks per venue; clear them so only one program is charged.
  await page.locator('#m394ProgramsClear').click();
  await page.locator('[name=program][value=market_radish]').check();
  await page.locator('[name=audience][value=viewer]').check();
  await page.locator('[name=interact][value=viewer]').check();await confirm();await go.click();
  assert.match(await page.locator('#m394Status').innerText(),/余额不足以支付道具费/);assert.equal((await read()).viewer,10);
  await page.evaluate(()=>N2.profile('viewer').personalBalance=100);
  await go.click();assert.equal((await read()).viewer,70);
  assert.match(await page.locator('#m394Theatre').innerText(),/每位互动者 ¥30/);
  assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.reload({waitUntil:'domcontentloaded'});assert.equal((await read()).viewer,70);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
