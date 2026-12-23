'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world);
  const out=await page.evaluate(()=>{
   const e=GameEngine,T=M3TownEffects,o={};e.enterSandbox('fresh');const s=e.state;
   // 风向跟随天气，且每条都有真实效果
   o.badWeather=[];
   for(const w of ['sunny','rainy','breezy','hot','snowy'])for(let d=1;d<=6;d++){
    const t=M3229MarketTrend.today({state:{day:d,dayOfMonth:d,month:3,weather:w}});
    if(t.weather!==w||!T.effectText(t.effect))o.badWeather.push([w,t.id]);
   }
   o.festival=M3229MarketTrend.today({state:{day:70,dayOfMonth:10,month:5,weather:'rainy'}}).tag;
   // 口碑来自真实上班记录，可升到顶档；无经历者不随事务所升档
   const mk=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),id,name:id,age:28,gender,status:'single'});
   const a=mk('w1','M'),b=mk('w2','F');s.members=[a,b];s.stats.totalDeals=99;s.dayOfMonth=2;s.weather='sunny';
   o.idle=M3226AgencyPulse.reputation(e,b.id).tierIndex;
   N2.profile(a.id).work={skills:{care:12*40}};
   const rep=M3226AgencyPulse.reputation(e,a.id);o.top=[rep.tierIndex,rep.tier];
   // 费用和好感加成真的进入结算
   s.day=1;for(let i=0;i<3;i++){s.day=i+1;if(!M3229MarketTrend.today(e).effect.fee)break;}
   o.fee=T.fee(e,a,b);o.date=T.date(e,a,b).value-(M3229MarketTrend.today(e).effect.date||0);
   s.day=4;s.pausedOrders=false;e.spawnDailyWalkIns(false);o.referral=s.walkIns.at(-1).walkInTypeLabel;
   const d={id:'d1',male:a,female:b,affection:30,compatibility:60,dates:0};s.dating=[d];s.members=[];s.money=9999;
   const rnd=Math.random;Math.random=()=>0;const want=T.date(e,a,b).value;const r=e.dateDatingCouple('d1');Math.random=rnd;
   o.applied=[r.ok,d.affection-30-want-(RelationshipBackground?.pair(a,b)||0),r.msg.includes('口碑 +2')];
   // 每日目标只认当天动作
   s.m3DailyFortune={agency:{day:s.day,drawn:false,claimed:[],history:[],goals:['draw_fortune','arrange_date','new_member']}};
   o.goal=M3DailyFortune.evaluateGoals(e).map(g=>g.done);
   e.settleNewDay();delete s.m3DailyFortune.agency.goals;s.m3DailyFortune.agency={day:s.day,goals:['draw_fortune','arrange_date','new_member'],claimed:[]};
   o.nextDay=M3DailyFortune.evaluateGoals(e).map(g=>g.done);
   // 连签：第 3 天有奖励，漏签重新开始
   s.m3DailyFortune={};s.day=100;const draws=[];
   for(const day of [100,101,102,104]){s.day=day;const m=s.money;M3DailyFortune.drawToday(e);draws.push([M3DailyFortune.getToday(e).signStreak,s.money-m-M3DailyFortune.getToday(e).fortune.money]);}
   o.draws=draws;
   // 轮内不重复
   o.fortunes=new Set(Array.from({length:24},(_,i)=>M3DailyFortune.fortuneForDay(i+1,1,'agency').id)).size;
   o.riddles=new Set(Array.from({length:20},(_,i)=>M3TeaRiddles.dailySet(i+1,1,'agency').map(x=>x.id)).flat()).size;
   o.festive=M3TeaRiddles.dailySet(15,1,'agency',8)[2].id;
   // 升级当天已答过的题不会被换掉
   s.m3TeaRiddles={agency:{day:s.day,answers:{r01:0,r02:0,r03:0}}};o.answered=M3TeaRiddles.getToday(e).answeredCount;
   // 月报
   s.m3Monthly=undefined;s.dating=[];s.dayOfMonth=30;M3MonthlyReport.ensure(s);s.stats.totalIncome+=1000;s.stats.totalDeals++;s.stats.breakups=(s.stats.breakups||0)+1;
   M3MonthlyReport.noteDivorce(s,'<b>测试');const month=s.month;e.settleNewDay();
   const row=s.m3Monthly.rows[0];o.month=[row.month===month,row.income,row.deals,row.rate,s.m3Monthly.rows.length];
   M3Desk.open('annual');o.html=[!!document.querySelector('#m3248Monthly'),!!document.querySelector('#m3248Monthly b')];
   // 旧档没有新字段也能读取
   const old=JSON.parse(e.exportSaveJSON());for(const k of ['m3Monthly','m3Activity','m3DayBase','m3DailyFortune','m3TeaRiddles'])delete old[k];
   o.legacy=e.importSaveJSON(JSON.stringify(old)).ok;M3Desk.open('fortune');o.legacyGoals=M3DailyFortune.evaluateGoals(e).length;
   const strip=document.querySelector('.m3236-desk-tabs');o.oneRow=strip.clientHeight<70&&strip.scrollWidth>strip.clientWidth;
   o.art=['festival_warm','celebrity_spot','birth_joy'].map(m=>{const d=document.createElement('div');d.innerHTML=EventArt.renderBanner(m);return d.querySelector('svg').getAttribute('aria-label');});
   return o;
  });
  assert.deepEqual(out.badWeather,[]);assert.equal(out.festival,'520 告白季');
  assert.equal(out.idle,0);assert.deepEqual(out.top,[3,'头牌招牌']);
  assert(out.fee>=1.06);assert.equal(out.date,2);assert.equal(out.referral,'招牌引荐');
  assert.deepEqual(out.applied,[true,12,true]);
  assert.deepEqual(out.goal,[false,true,false]);assert.deepEqual(out.nextDay,[false,false,false]);
  assert.deepEqual(out.draws,[[1,0],[2,0],[3,150],[1,0]]);
  assert.equal(out.fortunes,24);assert.equal(out.riddles,60);assert.equal(out.festive,'fest8');assert.equal(out.answered,3);
  assert.deepEqual(out.month,[true,1000,1,50,1]);assert.deepEqual(out.html,[true,false]);
  assert.equal(out.legacy,true);assert.equal(out.legacyGoals,3);assert.equal(out.oneRow,true);
  assert.equal(new Set(out.art).size,3);assert.deepEqual(errors,[]);
  console.log('PASS m3248 town effects, goals, collections, monthly report');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
