'use strict';
// Daily mood: one answer a day, jealousy from real outings, letters by bond, no intimate counts.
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

   const M=A5Mood,pair={id:'d',male:me,female:pals[0],affection:50,compatibility:70,dates:0,daysDating:0,weeksDating:0,unrevealedSecrets:[]};
   CountyChronicle.setAdults(e,true);o.single=[M.available(),M.answer('hold').ok];s.dating=[pair];
   o.open=M.available();o.stable=JSON.stringify(M.today())===JSON.stringify(M.today());o.wrong=M.answer('dance').ok;
   const best=()=>M.MOODS[M.today().id].best,other=()=>Object.keys(M.WAYS).find(k=>k!==best());
   o.rollback=failing(()=>M.answer(best()));
   const intimacy=()=>JSON.stringify([s.m36Experience,p.a5AdultDesk?.stats]),before=intimacy();
   o.hit=[M.answer(best()).hit,M.bond(),pair.affection,M.answer('hold').ok];
   s.day++;o.miss=[M.answer(other()).hit,M.bond(),pair.affection];
   // jealousy comes from a real walk with someone else, never from a walk with the partner
   s.day++;p.a5Fair={day:s.day,walked:'pal2',wins:0,walks:1};o.jealous=[M.today().id,M.today().who];p.a5Fair.walked='pal0';o.own=M.today().id!=='jealous';p.a5Fair.walked='pal2';s.day+=3;o.over=M.today().id!=='jealous';
   const seen=new Set();for(let i=0;i<60;i++){s.day++;seen.add(M.today().id);}o.moods=seen.size;
   // the mood already answered stays the same after a reload or a later walk
   M.answer(best());const kept=M.today().id;p.a5Fair={day:s.day,walked:'pal2'};o.kept=M.today().id===kept;delete p.a5Fair;
   pair.a5Mood={day:0,bond:19,pick:'',mood:'',who:''};s.day++;const r=M.answer(best());o.letter=[/便签/.test(r.msg),M.bond()];
   pair.affection=99;pair.a5Mood.bond=99;s.day++;M.answer(best());o.cap=[pair.affection,M.bond()];
   pals[0].countyHouseholdPressure=true;s.day++;o.pressure=M.answer(best()).ok;pals[0].countyHouseholdPressure=false;
   CountyChronicle.setAdults(e,false);o.off=M.available();CountyChronicle.setAdults(e,true);me.age=17;o.minor=M.available();me.age=32;
   o.count=intimacy()===before;pair.affection=60;pair.a5Mood={day:0,bond:46,pick:'',mood:'',who:''};e.saveGame();return o;
  });
  assert.deepEqual(o,{single:[false,false],open:true,stable:true,wrong:false,rollback:[false,true],hit:[true,5,51,false],miss:[false,6,51],jealous:['jealous','友人丁'],own:true,over:true,moods:5,kept:true,letter:[true,24],cap:[100,100],pressure:false,off:false,minor:false,count:true});
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('mood');});
  const el=page.locator('.a5-moodday');assert.equal(await el.locator('[data-mood-letter]:not([disabled])').count(),2);await el.locator('[data-mood-letter="1"]').click();assert.match(await el.locator('.a5-mood-letter').innerText(),/数着你的呼吸/);
  assert.equal(await el.evaluate(x=>getComputedStyle(x).borderRadius),'0px','no style borrowed from the mood badge');
  if(process.env.SHOT){await el.evaluate(x=>{const b=x.closest('.r4-standard-modal-body');b.scrollTop+=x.getBoundingClientRect().top-b.getBoundingClientRect().top-8;});await page.screenshot({path:process.env.SHOT+width+'mood.png'});}
  await el.locator('[data-mood-way=hold]').click();assert.match(await el.locator('[data-mood-msg]').innerText(),/默契 \+/);assert.equal(await el.locator('[data-mood-way]').count(),0);
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 mood: daily answer, jealousy, letters, caps, limits, rollback and no intimate counts');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
