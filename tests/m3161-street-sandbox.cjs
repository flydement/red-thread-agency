'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9485/',{waitUntil:'domcontentloaded'});
  const count=await page.evaluate(()=>{
   const e=GameEngine;
   if(N2Town.saveSandboxNeighborhoods('official',[{id:'park',familiarity:50,stamped:true}]).ok)throw Error('formal mutation accepted');
   e.enterSandbox('fresh');
   const mk=(id)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id,name:id,age:30,job:'职工',status:'single'});
   const a=mk('active'),b=mk('other');
   e.state.members=[a,b];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);
   N2.profile(a.id).neighborhoods={park:{familiarity:20,favor:33,visited:e.state.day,helped:e.state.day,stamp:{day:1,choice:0}}};
   N2.profile(b.id).neighborhoods={park:{familiarity:11,favor:12}};
   N2.save();GameUI.openSandboxModal();
   return Object.keys(GAME_CONFIG.SCENES).length;
  });
  const open=()=>page.getByRole('button',{name:'街区熟悉度与盖章'}).click();
  await open();
  const editor=page.locator('#m3161Neighborhoods'),rows=editor.locator('[data-m3161-street]');
  const save=editor.getByRole('button',{name:'保存更改'});
  const search=editor.locator('#m3161StreetSearch');
  assert.equal(await rows.count(),count);
  const park=editor.locator('[data-m3161-street=park]'),industrial=editor.locator('[data-m3161-street=industrial]');
  const read=()=>page.evaluate(()=>({
    park:N2Town.read('park'),industrial:N2Town.read('industrial'),other:N2.profile('other').neighborhoods.park,stamps:N2Town.progress().stamps
  }));
  const day=await page.evaluate(()=>GameEngine.state.day);
  await park.locator('[name=familiarity]').fill('67');await park.locator('[name=stamped]').uncheck();
  await search.fill('工业园');
  assert.equal(await rows.filter({visible:true}).count(),1);
  await industrial.locator('[name=familiarity]').fill('101');await industrial.locator('[name=stamped]').check();
  await save.click();assert.match(await editor.locator('#m3161StreetFeedback').innerText(),/0–100/);
  assert.equal((await read()).park.familiarity,20);
  await industrial.locator('[name=familiarity]').fill('50');
  await page.evaluate(()=>{window._m3161save=N2.save;N2.save=()=>false;});
  await save.click();assert.match(await editor.locator('#m3161StreetFeedback').innerText(),/未变更/);
  assert.equal((await read()).park.familiarity,20);
  await page.evaluate(()=>{N2.save=window._m3161save;});
  await save.click();assert.match(await editor.locator('#m3161StreetFeedback').innerText(),/已保存 2 个街区/);
  assert.deepEqual(await read(),{
    park:{familiarity:67,favor:33,visited:day,helped:day},industrial:{familiarity:50,stamp:{day,source:'sandbox'}},
    other:{familiarity:11,favor:12},stamps:1
  });
  assert.equal(await page.evaluate(()=>N2Town.saveSandboxNeighborhoods('other',[{id:'park',familiarity:50,stamped:true}]).ok),false);
  assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await editor.getByRole('button',{name:'返回沙盒'}).click();
  await page.evaluate(()=>N2Town.notebook(GameUI));
  assert.match(await page.locator('[data-n2-visit=industrial]').innerText(),/沙盒补章/);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{if(!GameEngine.isSandbox())GameEngine.enterSandbox('resume');});
  assert.equal((await read()).industrial.familiarity,50);
  assert.equal((await read()).stamps,1);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
