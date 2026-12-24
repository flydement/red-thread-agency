'use strict';
// Sandbox autonomy: couples marry, love and have at most two children by themselves; off means nothing happens.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined}),page=await browser.newPage(),errors=[];
 try{
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  const out=await page.evaluate(()=>{
   const e=GameEngine,run=(on,adults=true)=>{
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,adults);const s=e.state;
    s.r4Autonomy=undefined;R4Scheduler.setEnabled(e,on);for(const c of ['marry','loving','children'])R4Scheduler.setCategory(e,c,true);
    const mk=(id,g,x={})=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name:id,gender:g,age:28,status:'dating',orientation:'hetero',job:'教师',mainTrait:'gentle',countyHouseholdPressure:false,needsParentConfirm:false,isUnmarriedPregnant:false,privateDailyIntimacyPreference:true,childPlanPreference:true,...x});
    s.spouseIntimacyCounts={};s.members=[];s.friends=[];s.marriages=[];N2.select(GameUI,'');s.selectedMaleId=s.selectedFemaleId=null;
    s.dating=[['a',80],['b',60],['c',90]].map(([k,affection])=>({id:'d'+k,male:mk('m'+k,'M'),female:mk('f'+k,'F',k==='c'?{age:17}:{}),affection,compatibility:90,dates:0}));
    return s;};
   // Random women may start out pregnant, which rightly blocks a new plan, so that is fixed off above. Each try is a new month.
   const tick=(s,period)=>{s.period=period;R4Autonomy.plan(e);return R4Scheduler.flushPendingTasks(e);};
   let s=run(false);tick(s,1);const off={d:s.dating.length,m:s.marriages.length};
   s=run(true);const money=s.money;tick(s,1);
   const first={married:s.marriages.map(m=>m.male.id),b:s.dating.find(d=>d.id==='db').affection,minor:s.dating.some(d=>d.id==='dc'),fee:s.money-money};
   const m=s.marriages[0];m.satisfaction=90;m.compatibility=90;m.intimacyAffection=90;m.monthsMarried=3;
   tick(s,2);tick(s,2);
   const loving={m:SpouseIntimacy.countFor(e,'ma'),f:SpouseIntimacy.countFor(e,'fa'),pair:m.spouseIntimacyCount};
   const kids=[];
   for(let i=0;i<40;i++){s.day+=30;tick(s,0);const plan=m.spousePregnancyPlan;kids.push(!!plan);if(!plan)continue;
    s.day=plan.due;SpousePregnancy.settle(e);for(const c of m.children){c.birthYear-=3;c.age=3;}}
   const random=Math.random;Math.random=()=>0;const extra=e.tryCoupleBirth(m);Math.random=random;
   const text=R4Scheduler.getDailySummary(e,{isMatchmaker:true}).map(r=>r.summary).join('|');
   s=run(true,false);tick(s,1);Object.assign(s.marriages[0],{satisfaction:90,compatibility:90,intimacyAffection:90});tick(s,2);const adultOff=SpouseIntimacy.countFor(e,'ma');
   GameUI.openSandboxModal();const labels=[...document.querySelectorAll('[data-r4-autonomy-cat]')].map(x=>x.dataset.r4AutonomyCat);
   return {off,first,loving,kids,count:m.children.length,extra,text,adultOff,labels};
  });
  assert.deepEqual(out.off,{d:3,m:0});
  assert.deepEqual(out.first,{married:['ma'],b:63,minor:true,fee:0});
  assert.deepEqual(out.loving,{m:1,f:1,pair:1},'one evening, +1 each');
  assert.equal(out.count,2,'never more than two children: '+out.kids);assert.equal(out.extra,null);
  assert.match(out.text,/自行登记结婚/);assert.match(out.text,/已经怀孕/);
  assert.equal(out.adultOff,0);assert.deepEqual(out.labels.slice(-3),['marry','loving','children']);
  assert.deepEqual(errors,[]);console.log('PASS sandbox family autonomy');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
