const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:360,height:800}});
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.GameUI?.world&&window.A5AutoPlay);
 const result=await page.evaluate(()=>{
 const e=GameEngine;e.enterSandbox('fresh');
 const s=e.state,T=A5AutoPlay;
 s.members=['aa','bb'].map(id=>({...e.generateRandomCharacter('park',{forceRandom:true}),id,age:30,status:'single'}));
 N2.select(GameUI,'aa');N2.setWalletMode('aa','personal');
 const p=N2.profile('aa');p.personalBalance=5000;
 R4Housing.action('aa','rent','room');
 p.personalTodo={day:s.day,done:{chat:true,help:true}};
 p.health174={overall:40,cleanliness:{overall:15}};
 T.setup({enabled:true,study:false,work:false,romance:false,marry:false,divorce:false,children:false,social:false});
 const r=T.runToday(e);
 return [p.health174.overall,p.health174.cleanliness.overall,p.personalTodo.claimed,Object.values(R4Housing.read(p).upgrades).reduce((a,b)=>a+b),r.actions.map(x=>x.kind)];
 });
 assert.deepEqual(result.slice(0,4),[60,65,true,1]);
 assert.deepEqual(await page.evaluate(()=>{
   const e=GameEngine,t=A5AutoPlay;
   CountyChronicle.setAdults(e,true);
   const save=e.saveGame;e.saveGame=()=>false;
   const r=t.setup({free:true});e.saveGame=save;
   const before=[r.ok,t.config().free,A5Free.config().on];
   const on=t.setup({free:true});
   const ok=on.ok&&A5Free.config().on;
   t.setup({enabled:false});
   return [...before,ok,A5Free.config().on,t.runToday(e,{force:true}).actions.length];
 }),[false,false,false,true,false,0]);
 assert.deepEqual(await page.evaluate(()=>{
   const e=GameEngine;
   e.state.m36Experience={'p:aa':{details386:{covered:5,sources:{dating:4,street:3}}}};
   const q=M386ExperienceDetails.report(e,'aa',5n);
   return [Number(Object.values(q.bySource).reduce((a,b)=>a+b)),q.conflict,Number(q.rawSources.dating)];
 }),[5,true,4]);
 assert.deepEqual(await page.evaluate(()=>{
   const t=A5AutoPlay,body=document.createElement('div');document.body.append(body);
   t.render(body,GameUI);
   const select=body.querySelector('[data-plan]');select.value='保守';select.dispatchEvent(new Event('change'));
   const first=t.config();N2.select(GameUI,'bb');const second=t.config();N2.select(GameUI,'aa');
   return [first.reserveCash,first.reports.length,second.reports.length,t.config().strategy];
 }),[3000,1,0,'保守']);
 assert.deepEqual(await page.evaluate(()=>{
   const e=GameEngine,F=A5Free,wrap=document.createElement('div');
   document.body.append(wrap);N2.recognize(N2.lookup('bb'));
   const r=F.setup({on:true,repeat:1,cooldown:2,excluded:['bb'],rates:Object.fromEntries(Object.keys(F.KINDS).map(k=>[k,0]))});
   F.render(wrap,GameUI,'',{tab:'auto'});
   return [r.ok,F.tick(e),F.config().repeat,F.config().cooldown,wrap.querySelectorAll('[data-rate]').length];
 }),[true,0,1,2,8]);
 assert.deepEqual(await page.evaluate(async()=>{
   const a=N2.actor(),q=N2.lookup('bb'),el=document.createElement('div');
   document.body.append(el);el.innerHTML=N2Desk.contacts(GameUI,a,[q]);N2Desk.bind(GameUI,el,a);
   const fold=el.querySelector('#contactTools133');fold.open=true;fold.ontoggle();
   el.querySelector('[data-contact-select]').click();
   el.querySelector('[data-batch="保护"]').click();
   el.querySelector('[data-batch="收藏"]').click();
   el.querySelector('[data-memo]').value='甲乙';el.querySelector('[data-batch="备注"]').click();
   return [N2.isFavorite(q.id),A5Residents.protectedIds(GameEngine).includes(q.id),el.textContent.includes('甲乙')];
 }),[true,true,true]);
 const pause=await page.evaluate(async()=>{
   const e=GameEngine,t=A5AutoPlay,s=e.state;
   A5Free.setup({on:false});t.setup({enabled:true,free:false});
   const el=document.createElement('div');document.body.append(el);t.render(el,GameUI);
   const first=s.day;el.querySelector('[data-auto-days="90"]').click();
   const progress=[...document.querySelectorAll('dialog[open]')].find(d=>d.textContent.includes('本日结束后停止'));
   progress.querySelector('button').click();
   await new Promise(resolve=>setTimeout(resolve,100));
   const resumed=!e.fastForwarding&&!progress.isConnected;
   const write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};
   const failure=t.autoPlayDays(1);e.writeLiveSave=write;
   return [resumed,s.day-first,failure.ok];
 });
 assert.deepEqual(pause,[true,2,false]);
 console.log('PASS',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
