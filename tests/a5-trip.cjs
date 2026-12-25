'use strict';
// Trips: who may come, one payment, daily stops, what waits at home, return day, early return and reload.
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

   const T=A5Trip,pair={id:'d',male:me,female:pals[0],affection:50,compatibility:70,dates:0,daysDating:0,weeksDating:0,unrevealedSecrets:[]};s.dating=[pair];
   const night=()=>{s.day++;p.energyDay=s.day;T.settle(e);},no=(set,undo)=>{set();const r=T.goBlock('town','pal1');undo();return Boolean(r);};
   o.start=T.goBlock('town','pal1');
   o.rules=[no(()=>pals[1].n2OutingPreference=false,()=>pals[1].n2OutingPreference=true),no(()=>pals[1].countyHouseholdPressure=true,()=>pals[1].countyHouseholdPressure=false),no(()=>pals[1].age=17,()=>pals[1].age=32),
    no(()=>s.n2.rapport[JSON.stringify(['me','pal1'].sort())]=39,()=>s.n2.rapport[JSON.stringify(['me','pal1'].sort())]=45),no(()=>p.personalBalance=519,()=>p.personalBalance=50000),
    no(()=>s.n2Outings=[{id:'x',from:'pal1',to:'pal2',place:'teahouse',day:s.day+1,status:'accepted'}],()=>s.n2Outings=[]),no(()=>s.n2Outings=[{id:'x',from:'me',to:'pal2',place:'teahouse',day:s.day+1,status:'accepted'}],()=>s.n2Outings=[])];
   o.first=T.mates()[0].id;o.rollback=failing(()=>T.start('sea','pal0'));
   const m=cash();o.go=[T.start('sea','pal0').ok,m-cash(),p.a5Trip.back-s.day,T.start('town').ok];
   o.block=[N2Town.travel('park').ok,N2Work.work().ok,Boolean(T.away('pal0')),Boolean(T.away('pal1')),N2Life.send('pal1','teahouse',s.day+1).ok,N2Life.send('pal1','teahouse',s.day+4).ok];
   const aff=pair.affection;o.pick=[T.choose(0).ok,pair.affection-aff,T.choose(1).ok,T.choose(5).ok];
   night();o.day2=[T.choose(0).ok,Boolean(p.a5Trip)];night();o.day3=Boolean(T.away('me'));night();
   o.home=[T.away('me'),p.a5Trip===undefined,T.history(p).length,T.history(p)[0].mate,T.settle(e),T.history(p).length];
   o.rest=/可以再出发/.test(T.goBlock('town'));s.day+=10;p.energyDay=s.day;p.energy=90;
   // alone, and home early without a refund
   const m2=cash();o.alone=[T.start('hill').ok,m2-cash(),T.leave().ok,m2-cash(),T.leave().ok,N2Town.travel('park').ok,T.history(p)[0].mate];
   // skipping many days still brings everyone home once
   s.day+=20;p.energyDay=s.day;p.energy=90;T.start('city','pal1');s.day+=30;T.settle(e);o.skip=[p.a5Trip===undefined,T.history(p)[0].back-T.history(p)[0].from,T.away('pal1')];
   p.a5Trip={to:'moon',from:1,back:99};T.settle(e);o.bad=p.a5Trip===undefined;
   // the real overnight route, and a saved copy that keeps the return day
   s.day+=20;p.energyDay=s.day;p.energy=90;T.start('town','pal0');const back=p.a5Trip.back;o.saved=JSON.parse(e.exportSaveJSON()).n2.profiles['p:me'].a5Trip.back===back;
   for(let i=0;i<8&&p.a5Trip;i++){s.period=2;e.advancePeriod();GameUI.closeModal?.();}o.night=[s.day===back,T.history(p)[0].back===back];
   s.day+=12;p.energyDay=s.day;p.energy=90;p.personalBalance=50000;e.saveGame();return o;
  });
  assert.deepEqual(o,{start:'',rules:Array(7).fill(true),first:'pal0',rollback:[false,true],go:[true,960,3,false],block:[false,false,true,false,false,true],pick:[true,3,false,false],day2:[true,true],day3:true,
   home:[null,true,1,'友人乙',0,1],rest:true,alone:[true,320,true,320,false,true,''],skip:[true,3,null],bad:true,saved:true,night:[true,true]});
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('trip');});
  const el=page.locator('.a5-trip');assert.equal(await el.locator('.a5-trip-grid article').count(),5);
  const shot=async(q,n)=>{if(!process.env.SHOT)return;await el.locator(q).first().evaluate(x=>{const b=x.closest('.r4-standard-modal-body');b.scrollTop+=x.getBoundingClientRect().top-b.getBoundingClientRect().top-8;});await page.screenshot({path:process.env.SHOT+width+n+'.png'});};
  await shot('[data-trip-mate]','trip');await el.locator('[data-trip-mate]').selectOption('pal0');await el.locator('[data-trip-go=sea]').click();
  assert.match(await el.innerText(),/白沙海边 · 第 1 \/ 3 天[\s\S]*和友人乙同行/);await shot('[data-trip-msg]','trip2');
  // the trip survives a reload on the same day
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('trip');});
  await el.locator('[data-trip-pick="0"]').click();assert.match(await el.locator('[data-trip-msg]').innerText(),/浪花/);assert.match(await el.innerText(),/今天玩过了/);
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 trip: companions, cost, stops, blocks, return, early return, skip, rollback and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
