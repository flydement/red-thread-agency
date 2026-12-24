'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const width of [320,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world);
  const out=await page.evaluate(()=>{
   const e=GameEngine,T=M3TownEffects,o={bad:[]};e.enterSandbox('fresh');const s=e.state;
   for(const w of ['sunny','rainy','breezy','hot','snowy'])for(let d=1;d<=6;d++){const t=T.trend({state:{day:d,dayOfMonth:d,month:3,weather:w}});if(t.weather!==w||!T.effectText(t.effect))o.bad.push([w,t.id]);}
   o.fest=T.trend({state:{day:70,dayOfMonth:10,month:5,weather:'rainy'}}).id;
   const mk=(id,gender,age=28)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),id,name:id,age,gender,status:'single'});
   const a=mk('w1','M'),b=mk('w2','F'),kid=mk('w3','F',17);s.members=[a,b,kid];s.stats.totalDeals=99;s.dayOfMonth=2;s.weather='sunny';
   // 没有真实经历的人不会跟着事务所升档；有记录才升，四档都能到
   o.idle=T.reputation(e,b).index;const tiers=[];
   for(const shifts of [0,1,15,40]){N2.profile(a.id).work={skills:{care:12*shifts}};N2.profile(kid.id).work={skills:{care:12*shifts}};tiers.push(T.reputation(e,a).index);}
   o.tiers=tiers;o.kid=T.reputation(e,kid).index;
   for(s.day=1;T.trend(e).effect.fee||T.trend(e).effect.date;s.day++);
   o.fee=Math.round(T.fee(e,a,b)*100);o.date=T.date(e,a,b).value;
   s.day=4;s.pausedOrders=false;e.spawnDailyWalkIns(false);o.referral=s.walkIns.at(-1).walkInTypeLabel;
   const d={id:'d1',male:a,female:b,affection:30,compatibility:60,dates:0};s.dating=[d];s.members=[];s.money=9999;
   const rnd=Math.random;Math.random=()=>0;const want=T.date(e,a,b).value,r=e.dateDatingCouple('d1');Math.random=rnd;
   o.applied=[r.ok,d.affection-30-want-(RelationshipBackground?.pair(a,b)||0),r.msg.includes('口碑 +2'),s.m3Activity.dates];
   // 月报：跨月生成一份，旧档从升级当天算起，内容会转义
   s.m3Monthly=undefined;s.dating=[];s.dayOfMonth=30;M3MonthlyReport.ensure(s);s.stats.totalIncome+=1000;s.stats.totalDeals++;s.stats.breakups=(s.stats.breakups||0)+1;
   M3MonthlyReport.noteDivorce(s,'<b>测试');const month=s.month;e.settleNewDay();
   const row=s.m3Monthly.rows[0];o.month=[row.month===month,row.income,row.deals,row.rate,s.m3Monthly.rows.length,row.partial];
   o.again=M3MonthlyReport.close(s,{year:row.year,month:row.month});
   const old=JSON.parse(e.exportSaveJSON());delete old.m3Monthly;delete old.m3Activity;o.legacy=e.importSaveJSON(JSON.stringify(old)).ok;
   s.m3Monthly={...s.m3Monthly};e.state.m3Monthly={base:M3MonthlyReport.ensure(e.state).base,rows:[row]};
   M3Desk.open('annual');o.html=[!!document.querySelector('#a5Monthly details'),!!document.querySelector('#a5Monthly b:not([style])')];
   return o;
  });
  assert.deepEqual(out,{bad:[],fest:'festival-5',idle:0,tiers:[0,1,2,3],kid:0,fee:106,date:2,referral:'招牌引荐',applied:[true,12,true,1],
   month:[true,1000,1,50,1,true],again:null,legacy:true,html:[true,false]});
  const fits=()=>page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1);
  assert(await fits());
  await page.evaluate(()=>{GameUI.closeModal();const e=GameEngine;e.enterSandbox('fresh');e.state.members.push({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'}),id:'town1',name:'试客',age:28,status:'single'});M3Desk.open('trend');});
  assert.match(await page.locator('.a5w-trend').innerText(),/今日生效：/);assert(await fits());
  await page.evaluate(()=>{GameUI.closeModal();N2.select(GameUI,'town1');M3Desk.open('trend');});
  assert.equal(await page.locator('.a5w-rep').count(),1);assert.match(await page.locator('#topFestivalText').innerText(),/风向/);
  assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS a5 town trend, reputation and monthly report');}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
