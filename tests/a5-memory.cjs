'use strict';
// Residents remember missed outings, help and reunions; it changes chats and invitations, and it is capped.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Memory);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const out=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state;
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,status:'single',job:'教师',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,n2FollowupPreference:true,willingness:80});
   s.members=[mk('me','本人甲','M'),mk('pa','友人乙','F'),mk('pb','友人丙','M'),mk('pc','友人己','F'),mk('pd','友人庚','F')];s.friends=[];s.dating=[];s.marriages=[];s.day=40;
   N2.select(GameUI,'me');for(const p of s.members.slice(1)){N2.recognize(p);N2.gainRapport(p.id,50,{affection:false});}
   const M=A5Memory,o={},one=id=>{const r=N2Talk.begin(id,'daily');return [r.ok,r.gain,r.entry?.say];};
   o.start=M.mood('pa');
   // old plans made before this version are never held against the player
   s.n2Outings=[{id:'old',from:'me',to:'pb',place:'park',day:39,status:'accepted',created:38,source:'personal',attendance:[]}];o.old=M.mood('pb');
   const calm=one('pb');
   const sent=N2Life.send('pa','park',41);N2Life.decideOnBehalf(sent.id,'accept');s.day=42;
   o.missed=[M.mood('pa'),N2Life.send('pa','park',43).msg,N2Life.forceDate('pa','park',{proxy:true}).ok,N2Life.mayReceive('pa','park',43),N2Talk.begin('pa','future').ok];
   const cold=one('pa');o.calm=calm;o.cold=cold;o.owed=M.owed();
   s.day=46;o.later=M.mood('pa');s.day=56;o.faded=[M.mood('pa'),M.score('pa')];s.day=42;
   // signing in means the player was there
   s.n2Outings.push({id:'came',from:'me',to:'pc',place:'park',day:41,status:'accepted',created:40,source:'personal',attendance:['me'],counts:true});o.came=M.mood('pc');
   // help: energy, once per person per day, three people per day
   N2.setEnergy('me',60);const was=N2.rapport('pb');
   o.help=[M.act('pb','help').ok,N2.getEnergy('me'),N2.rapport('pb')-was,M.act('pb','help').ok,M.mood('pb'),M.act('pc','help').ok,M.act('pd','help').ok,M.act('pa','help').ok];
   o.calmSorry=M.act('pb','words').ok;
   // reunion once after a long gap
   s.day=90;const back=one('pd');s.day=91;const next=one('pd');o.reunion=[/好久不见/.test(back[2]),M.score('pd')>0,/好久不见/.test(next[2])];s.day=42;
   // cancelling on the day
   const c=N2Life.send('pd','park',42);N2Life.decideOnBehalf(c.id,'accept');const before=M.score('pd');N2Life.decide(c.id,'cancel');o.cancel=before-M.score('pd');
   // caps, and failed saves leave nothing behind
   const p=N2.profile('me');for(let i=0;i<20;i++)M.note('pc','help');o.rows=p.memories52.pc.rows.length;
   const keep=p.memories52;p.memories52=Object.fromEntries(Array.from({length:90},(_,i)=>['x'+i,{seen:i%30,rows:[{k:'help',d:1}]}]));M.note('pc','help');o.people=[Object.keys(p.memories52).length,!!p.memories52.pc];p.memories52=keep;
   const money=p.personalBalance,save=N2.save;const write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};o.failed=[M.act('pa','gift').ok,N2.profile('me').personalBalance===money,M.mood('pa')];e.writeLiveSave=write;
   e.saveGame();return o;
  });
  assert.equal(out.start,'calm');assert.equal(out.old,'calm');
  assert.equal(out.missed[0],'angry');assert.match(out.missed[1],/生气/);assert.deepEqual(out.missed.slice(2),[false,false,false]);
  assert(out.cold[0]&&out.cold[1]<out.calm[1],'less rapport while angry '+JSON.stringify([out.calm,out.cold]));assert.match(out.cold[2],/没消气/);
  assert.equal(out.owed.name,'友人乙');assert.equal(out.later,'upset');assert.deepEqual(out.faded,['calm',0]);assert.equal(out.came,'calm');
  assert.deepEqual(out.help,[true,55,2,false,'happy',true,true,false]);assert.equal(out.calmSorry,false);
  assert.deepEqual(out.reunion,[true,true,false]);assert(Math.abs(out.cancel-4)<0.01);
  assert.equal(out.rows,6);assert.deepEqual(out.people,[60,true]);assert.deepEqual(out.failed,[false,true,'angry']);

  // survives a reload; the home page points to it and the apology settles it
  await page.reload({waitUntil:'domcontentloaded'});await ready();
  await page.evaluate(()=>{GameUI.closeModal?.();GameUI.setTab('matchboard');});
  assert.match(await page.locator('.a5-step').innerText(),/向友人乙道个歉/);
  await page.locator('.a5-step').click();const box=page.locator('[data-a5-memory=pa]');
  assert.match(await box.innerText(),/生气[\s\S]*约好了，你却没有来（公园散步）/);
  await box.scrollIntoViewIfNeeded();if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'a.png'});
  assert(await box.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  await box.locator('[data-memory-act=words]').click();assert.equal(await page.evaluate(()=>A5Memory.mood('pa')),'upset');
  await box.locator('[data-memory-act=words]').click();assert.match(await box.innerText(),/刚道过歉/);
  const money=await page.evaluate(()=>N2.balance());await box.locator('[data-memory-act=gift]').click();
  assert.deepEqual(await page.evaluate(m=>[m-N2.balance(),A5Memory.mood('pa')!=='upset'&&A5Memory.mood('pa')!=='angry',N2Life.send('pa','park',44).ok],money),[80,true,true]);
  await page.evaluate(()=>{GameUI.closeModal();GameUI.setTab('dossiers');});
  assert.match(await page.locator('#n2ContactResults [data-person-id=pb]').innerText(),/高兴/);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'b.png'});
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 memory: missed, help, reunion, apology, caps, rollback and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
