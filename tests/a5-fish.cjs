'use strict';
// Fishing: five casts a day, fixed bites, honest payments, a species album and one album prize.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Fish&&window.A5Mood&&window.A5Fair);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,o={};s.weather='sunny';
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,orientation:'hetero',job:'教师',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,n2VisitPreference:true,willingness:80});
   const me=mk('me','本人甲','M'),pals=['乙','丙','丁','戊','己','庚','辛','壬'].map((n,i)=>mk('pal'+i,'友人'+n,i%2?'M':'F'));
   s.members=[me,...pals];s.friends=[];s.dating=[];s.marriages=[];s.day=40;N2.select(GameUI,'me');
   for(const p of pals){N2.recognize(p);N2.gainRapport(p.id,45,{affection:false});}
   const p=N2.profile('me'),cash=()=>p.personalBalance;p.personalBalance=50000;p.energy=90;p.energyDay=s.day;
   const failing=fn=>{const snap=JSON.stringify([p,s.n2.rapport,s.dating]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};const ok=fn().ok;e.writeLiveSave=w;return [ok,JSON.stringify([p,s.n2.rapport,s.dating])===snap];};

   const F=A5Fish,best=(bait)=>F.bite(F.view(),bait).pulls.map(x=>x[1]),bad=b=>best(b).map(x=>x==='hold'?'reel':'hold');
   s.currentScene='market';o.where=F.land('worm',['hold','hold','hold']).ok;s.currentScene='river_jog';s.period=1;
   o.same=JSON.stringify(F.bite(F.view(),'worm'))===JSON.stringify(F.bite(F.view(),'worm'));o.short=F.land('worm',['hold']).ok;o.bait=F.land('gold',best('worm')).ok;
   o.rollback=failing(()=>F.land('worm',best('worm')));
   let m=cash(),en=N2.getEnergy('me');const f=F.bite(F.view(),'worm'),r=F.land('worm',best('worm'));
   o.catch=[r.ok,r.caught,cash()-m===r.pay-5,r.pay>0,en-N2.getEnergy('me'),F.read(p).got[f.fish.id]===f.cm];
   m=cash();const l=F.land('corn',bad('corn'));o.miss=[l.ok,l.caught,m-cash()];
   for(let i=0;i<3;i++)F.land('worm',best('worm'));m=cash();o.limit=[F.view().used,F.land('worm',best('worm')).ok,m-cash()];
   // every species can be caught in its own place or weather; a full day never earns much
   const seen=new Set();let top=0;
   for(let d=0;d<400;d++){s.day++;p.energyDay=s.day;p.energy=100;s.currentScene=Object.keys(F.SPOTS)[d%3];s.period=d%2?2:1;s.weather=d%5?'sunny':'rainy';const c0=cash();for(let i=0;i<5;i++){const b=Object.keys(F.BAITS)[(d+i)%3],x=F.land(b,best(b));if(x.caught)seen.add(x.fish);}top=Math.max(top,cash()-c0);}
   o.species=[seen.size===F.FISH.length,Object.keys(F.read(p).got).length===F.FISH.length,top<520];
   const c1=cash();o.prize=[F.claim().ok,cash()-c1,F.claim().ok];
   p.a5Fish={day:'x',casts:99,got:{carp:9999,nope:3},prize:'yes'};o.bad=[F.read(p).casts,Object.keys(F.read(p).got).length,F.claim().ok];
   p.a5Fish={day:0,casts:0,got:{carp:44}};s.day++;p.energyDay=s.day;p.energy=90;s.weather='sunny';s.currentScene='market';e.saveGame();return o;
  });
  assert.deepEqual(o,{where:false,same:true,short:false,bait:false,rollback:[false,true],catch:[true,true,true,true,3,true],miss:[true,false,10],limit:[5,false,0],species:[true,true,true],prize:[true,600,false],bad:[5,0,false]});
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('fish');});
  const el=page.locator('.a5-fish');assert.match(await el.innerText(),/鲤鱼[\s\S]*最大 44 厘米/);
  await el.locator('[data-fish-go=park]').click();assert.match(await el.locator('[data-fish-msg]').innerText(),/公园江滩/);
  if(process.env.SHOT){await el.evaluate(x=>{const b=x.closest('.r4-standard-modal-body');b.scrollTop+=x.getBoundingClientRect().top-b.getBoundingClientRect().top-8;});await page.screenshot({path:process.env.SHOT+width+'fish.png'});}
  await el.locator('[data-fish-bait=worm]').click();for(let i=0;i<3;i++)await el.locator('[data-fish-move=hold]').click();
  assert.match(await el.locator('[data-fish-msg]').innerText(),/钓上一条|鱼跑了/);assert.match(await el.innerText(),/还剩 4 竿/);
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 fish: places, fixed bites, payments, limits, album, prize, rollback and damaged data');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
