'use strict';
// Sandbox console: undo, snapshot and town recovery work, and the formal save never changes.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5SandboxConsole);
  const formalKey=await page.evaluate(()=>{GameEngine.state.money=43210;GameEngine.saveGame();return GameEngine.currentSaveKey();});
  const formal=()=>page.evaluate(k=>localStorage.getItem(k),formalKey),bytes=await formal();assert(bytes);
  await page.evaluate(()=>{GameEngine.enterSandbox('copy');GameUI.openSandboxModal();});
  const money=()=>page.evaluate(()=>GameEngine.state.money),undo=page.locator('[data-a5-sb-undo]');
  const accept=()=>page.locator('#r4ConfirmDialog [data-r4-ok]').click();
  assert.equal(await undo.isDisabled(),true);
  assert.match(await page.locator('[data-a5-sb-shot]').innerText(),/还没有/);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'a.png'});
  assert(await page.evaluate(()=>document.getElementById('modalSheet').scrollWidth<=document.getElementById('modalSheet').clientWidth+1),'no sideways scroll');

  // undo a tool; a tool that changes nothing leaves no step
  await page.locator('#sbAdd2k').click();assert.equal(await money(),45210);
  assert.match(await undo.innerText(),/撤销「\+¥2,000」/);
  await undo.click();await page.locator('#r4ConfirmDialog [data-r4-cancel]').click();assert.equal(await money(),45210);
  await undo.click();await accept();await page.waitForFunction(()=>GameEngine.state.money===43210);
  assert.equal(await page.locator('[data-a5-sb-undo]').isDisabled(),true);

  // snapshot tells what it holds and restores exactly
  await page.locator('#rtaPracticeCheckpoint').click();
  assert.match(await page.locator('[data-a5-sb-shot]').innerText(),/¥43,210/);
  await page.locator('#sbAdd1m').click();assert.equal(await money(),1043210);
  await page.locator('#rtaPracticeRestore').click();await accept();
  await page.waitForFunction(()=>GameEngine.state.money===43210);
  assert.equal(await page.evaluate(()=>GameEngine.isSandbox()),true);

  // restoring a snapshot can itself be undone
  await page.evaluate(()=>GameUI.openSandboxModal());assert.match(await page.locator('[data-a5-sb-undo]').innerText(),/恢复快照/);
  await page.locator('[data-a5-sb-undo]').click();await accept();await page.waitForFunction(()=>GameEngine.state.money===1043210);
  await page.locator('[data-a5-sb-undo]').click();await accept();await page.waitForFunction(()=>GameEngine.state.money===43210);
  assert.doesNotMatch(await page.locator('.a5-sb-bar').innerText(),/undefined|NaN/);

  // recovery covers every stored profile and the undo brings the old state back
  const hurt=await page.evaluate(()=>{const [a,c]=N2.people().filter(p=>p.age>=18);for(const p of [a,c]){const x=N2.profile(p.id);x.charm=33;x.health174={overall:0,parts:{},cleanliness:{overall:5,parts:{}},conditions:{},activeClinicQueue:[]};N2.setEnergy(p.id,0);}
   GameEngine.saveGame();GameUI.openSandboxModal();return [a.id,c.id];});
  const vitals=()=>page.evaluate(ids=>ids.map(id=>[M3174ProfileHealth.read(GameEngine,id).overall,N2.getEnergy(id)===N2.energyCap(id),N2.profile(id).charm]),hurt);
  await page.locator('[data-a5-sb-heal]').click();
  assert.deepEqual(await vitals(),[[100,true,33],[100,true,33]]);
  await page.locator('[data-a5-sb-undo]').click();await accept();
  await page.waitForFunction(id=>M3174ProfileHealth.read(GameEngine,id).overall===0,hurt[0]);
  assert.deepEqual(await vitals(),[[0,false,33],[0,false,33]]);

  // search and groups
  const find=page.locator('[data-a5-sb-find]');
  await find.fill('天气');assert.equal(await page.locator('#sbCycleWeather').isVisible(),true);assert.equal(await page.locator('#sbAdd2k').isVisible(),false);
  if(process.env.SHOT){await page.waitForTimeout(5200);await page.screenshot({path:process.env.SHOT+width+'b.png'});}
  await find.fill('zzz');assert.equal(await page.locator('[data-a5-sb-none]').isVisible(),true);await find.fill('');
  await page.locator('[data-a5-sb-group=time]').click();
  assert.equal(await page.locator('#sbSpawnBatch5').isVisible(),false);assert.equal(await page.getByText('⏩ 时间快进').isVisible(),true);
  await page.locator('[data-a5-sb-group=all]').click();assert.equal(await page.locator('#sbSpawnBatch5').isVisible(),true);

  assert.equal(await formal(),bytes,'formal save bytes unchanged in sandbox');
  await page.locator('#sbAdd2k').click();await page.locator('#rtaPracticeExit').click();
  assert.deepEqual(await page.evaluate(()=>[GameEngine.isSandbox(),GameEngine.state.money,A5SandboxConsole.undoList().length]),[false,43210,0]);
  assert.equal(await formal(),bytes,'formal save bytes unchanged after leaving');
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 sandbox console: undo, snapshot, recovery, search, formal save untouched');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
