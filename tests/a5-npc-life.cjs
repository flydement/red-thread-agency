'use strict';
// NPC daily life: work, outings and letters are logged, never repeat within a day, and never reach the formal save.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5NpcLife);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const formal=await page.evaluate(()=>{const e=GameEngine;e.saveGame();window.fk=e.currentSaveKey();return [fk,localStorage.getItem(fk)];});
  const setup=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state;
   const mk=(id,name,g,x={})=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,status:'single',job:'教师',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,willingness:80,...x});
   s.members=[mk('me','本人甲','M'),mk('pa','友人乙','F'),mk('pb','友人丙','M'),mk('pc','友人己','F',{job:'待业'}),mk('kid','少年丁','M',{age:17}),mk('stu','复读戊','F',{age:18,job:'县中复读青年'})];
   s.friends=[{id:'f1',male:s.members[2],female:s.members[3],familiarity:40}];s.dating=[];s.marriages=[];s.selectedMaleId=s.selectedFemaleId=null;s.day=3;
   N2.select(GameUI,'me');N2.recognize(s.members[1]);N2.gainRapport('pa',30);N2.profile('pa').personalBalance=1000;
   R4Scheduler.setEnabled(e,true);for(const c of ['work','invite'])R4Scheduler.setCategory(e,c,true);
   window.tick=p=>{e.state.period=p;R4Autonomy.plan(e);return R4Scheduler.flushPendingTasks(e).filter(x=>x.ok).length;};
   const profiles=Object.keys(s.n2.profiles).length,first=tick(0),again=tick(0),noon=tick(1),noon2=tick(1);
   // planning twice before a flush must not double either
   e.saveGame();
   return {first,again,noon,noon2,profiles:Object.keys(s.n2.profiles).length-profiles,wage:N2.profile('pa').personalBalance-1000,
    worked:s.members.map(p=>[p.id,p.r4WorkDays||0]),fam:s.friends[0].familiarity,letters:(s.n2Outings||[]).filter(r=>r.auto).length};
  });
  assert.equal(setup.first,2,'two adults with jobs work');assert.equal(setup.again,0);assert.equal(setup.noon,2);assert.equal(setup.noon2,0);
  assert.deepEqual(setup.worked,[['me',0],['pa',1],['pb',1],['pc',0],['kid',0],['stu',0]],'player, minors and pupils are left alone');
  assert.equal(setup.fam,42);assert.equal(setup.letters,1);assert.equal(setup.profiles,0,'no profile is created');
  assert(setup.wage>=90&&setup.wage<=150,'wage '+setup.wage);

  // the guard is in the save: still no repeat after a reload
  await page.reload({waitUntil:'domcontentloaded'});await ready();
  const after=await page.evaluate(()=>{const e=GameEngine,go=p=>{e.state.period=p;R4Autonomy.plan(e);R4Autonomy.plan(e);return R4Scheduler.flushPendingTasks(e).filter(x=>x.ok).length;};
   return [e.isSandbox(),N2.selectedId(),go(0),go(1)];});
  assert.deepEqual(after,[true,'me',0,0]);

  // the page: private view hides what the player was not part of
  await page.evaluate(()=>A5NpcLife.open(GameUI));
  const panel=page.locator('#a5NpcLife');
  assert.match(await panel.innerText(),/友人乙来信，约本人甲明天去公园散步/);
  assert.doesNotMatch(await panel.innerText(),/友人丙|undefined/);
  await page.evaluate(()=>{N2.select(GameUI,'');A5NpcLife.open(GameUI);});
  assert.match(await panel.innerText(),/友人丙上了一天班（教师）/);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'a.png'});
  assert(await page.evaluate(()=>{const m=document.getElementById('modalSheet');return m.scrollWidth<=m.clientWidth+1;}));
  await page.locator('[data-npc-cat=work]').click();assert.equal(await panel.locator('li').count(),2);
  await page.locator('[data-npc-who]').selectOption('pa');assert.equal(await panel.locator('li').count(),1);
  await panel.locator('[data-npc-person=pa]').click();assert.match(await page.locator('#modalSheet').innerText(),/友人乙/);

  // the letter waits for the player, then can really be completed
  await page.evaluate(()=>{GameUI.closeModal();N2.select(GameUI,'me');GameUI.setTab('matchboard');});
  assert.match(await page.locator('.a5-step').innerText(),/友人乙约你/);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'b.png'});
  await page.locator('.a5-step').click();await page.locator('[data-n2-life-act=accept]').click();
  const done=await page.evaluate(()=>{const e=GameEngine,r=e.state.n2Outings.find(x=>x.auto),was=N2.rapport('pa');
   const early=N2Life.decide(r.id,'attend').ok;e.state.day=r.day;e.state.currentScene=N2Moments.scripts[r.place].scene;
   const out=N2Life.decide(r.id,'attend');return [early,out.ok,out.msg,e.state.n2Outings.find(x=>x.id===r.id).status,N2.rapport('pa')>was];});
  assert.deepEqual([done[0],done[1],done[3],done[4]],[false,true,'done',true],done[2]);

  // off means nothing happens, and the formal save is untouched
  const off=await page.evaluate(()=>{const e=GameEngine;e.state.day++;e.state.period=0;R4Scheduler.setEnabled(e,false);R4Autonomy.plan(e);return R4Scheduler.pendingCount();});
  assert.equal(off,0);assert.equal(await page.evaluate(k=>localStorage.getItem(k),formal[0]),formal[1]);
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 npc life: work, outings, letters, once a day, traceable, sandbox only');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
