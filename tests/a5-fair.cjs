'use strict';
// Monthly street fair: five days, real crowds and shop demand, once-a-day rewards, back to normal afterwards.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Goals&&window.A5Trip&&window.A5Fair);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,o={};s.weather='sunny';
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,orientation:'hetero',job:'教师',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,n2VisitPreference:true,willingness:80});
   const me=mk('me','本人甲','M'),pals=['乙','丙','丁','戊','己','庚','辛','壬'].map((n,i)=>mk('pal'+i,'友人'+n,i%2?'M':'F'));
   s.members=[me,...pals];s.friends=[];s.dating=[];s.marriages=[];s.day=40;N2.select(GameUI,'me');
   for(const p of pals){N2.recognize(p);N2.gainRapport(p.id,45,{affection:false});}
   const p=N2.profile('me'),cash=()=>p.personalBalance;p.personalBalance=50000;p.energy=90;p.energyDay=s.day;
   const failing=fn=>{const snap=JSON.stringify([p,s.n2.rapport,s.dating]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};const ok=fn().ok;e.writeLiveSave=w;return [ok,JSON.stringify([p,s.n2.rapport,s.dating])===snap];};

   const F=A5Fair,at=(m,d)=>{s.month=m;s.dayOfMonth=d;};
   o.days=[11,12,16,17].map(d=>{at(6,d);return F.fair().open;});
   o.scenes=Object.values(F.FAIRS).every(f=>GAME_CONFIG.SCENES[f[1]])&&Object.keys(F.FAIRS).length===12;
   // shop demand and street crowd rise only at the host, only while open
   const shop={bought:1,level:1,staff:1,stock:45,duty:{},auto:{}},need=k=>R4Enterprise.forecast(k,shop,e,p,1).demand,count=id=>{s.sceneCandidates[id]=[];e.refreshSceneCandidates(id);return s.sceneCandidates[id].length;};
   s.period=1;at(10,11);const a=[need('stall'),need('tea'),count('market')];at(10,14);const b=[need('stall'),need('tea'),count('market')];at(10,17);const c=[need('stall'),need('tea'),count('market')];
   o.demand=[b[0]-a[0],b[1]-a[1],c[0]-a[0]];o.crowd=[b[2]-a[2],c[2]-a[2]];
   // who comes is fixed for the day, and people who refuse outings stay home
   at(10,13);s.currentScene='market';const v=()=>F.visitors().map(x=>x.id).join();while(!v())s.day++;p.energyDay=s.day;p.energy=90;
   const first=F.visitors()[0];o.same=v()===v();const q=N2.lookup(first.id);q.n2OutingPreference=false;o.stay=!F.visitors().some(x=>x.id===first.id);q.n2OutingPreference=true;
   s.currentScene='park';o.away=F.walk(first.id).ok;s.currentScene='market';
   o.rollback=failing(()=>F.walk(first.id));
   const m=cash(),r=N2.rapport(first.id);o.walk=[F.walk(first.id).ok,m-cash(),N2.rapport(first.id)-r,F.walk(first.id).ok];
   const best=F.view().winds.map(x=>x[1]),m2=cash();o.short=F.play(['light']).ok;const g=F.play(best);o.game=[g.ok,g.hits,cash()-m2,F.play(best).ok,p.a5Fair.wins];
   at(10,17);o.closed=[F.walk(first.id).ok,F.play(best).ok,F.visitors().length];
   at(10,14);s.day++;p.energyDay=s.day;p.energy=90;o.next=F.view().played===false&&p.a5Fair.wins===1;s.currentScene='park';e.saveGame();return o;
  });
  assert.deepEqual(o,{days:[false,true,true,false],scenes:true,demand:[6,0,0],crowd:[1,0],same:true,stay:true,away:false,rollback:[false,true],walk:[true,20,4,false],short:false,game:[true,3,80,false,1],closed:[false,false,0],next:true});
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('fair');});
  const el=page.locator('.a5-fair');await el.locator('[data-fair-go]').click();assert.match(await el.locator('[data-fair-msg]').innerText(),/到.+了/);
  assert.equal(await el.locator('.a5-fair-top h3').evaluate(x=>getComputedStyle(x).color),'rgb(255, 255, 255)','the fair name is readable on red');
  if(process.env.SHOT){await el.evaluate(x=>{const b=x.closest('.r4-standard-modal-body');b.scrollTop+=x.getBoundingClientRect().top-b.getBoundingClientRect().top-8;});await page.screenshot({path:process.env.SHOT+width+'fair.png'});}
  for(let i=0;i<3;i++)await el.locator('[data-fair-pick=even]').click();assert.match(await el.locator('[data-fair-msg]').innerText(),/投中 \d \/ 3/);
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 fair: dates, crowd, shop demand, visitors, prizes once a day, rollback and expiry');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
