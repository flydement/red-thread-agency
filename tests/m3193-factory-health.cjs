'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const result=await p.evaluate(()=>{
   const e=GameEngine,t=M3169IndustryStage,h=M3174ProfileHealth,d=M386ExperienceDetails;
   e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);window.confirm=()=>true;
   const mk=(id,gender,job)=>({...e.generateRandomCharacter('industrial',{forceRandom:true,youngAdult:true,gender}),id,name:id,
     gender,age:30,job,status:'single',privateDailyIntimacyPreference:true});
   const star=mk('s','F','失足妇女'),one=mk('w1','M','农民工'),two=mk('w2','M','农民工'),guest=mk('g','M','教师'),viewer=mk('v','M','教师');
   e.state.members=[star,one,two,guest,viewer];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
   N2.select(GameUI,'s');N2Town.travel('industrial');const prof=N2.profile('s');
   Object.assign(prof,{theatrePerformanceEnabled:true,personalBalance:25000});N2.save();
   e.state.m36Experience=Object.fromEntries(e.state.members.map(p=>['p:'+p.id,{accepted386:['hand','foot','oral','chest','vaginal','anal']} ]));
   const clear=()=>{for(const p of e.state.members)delete N2.profile(p.id).health174;};
   const acts=(id,k)=>Number(e.state.m36Experience?.['p:'+id]?.details386?.acts?.[k]||0);
   // R4.62 (6dff852): low-health wear is confirmed in-page (confirmLowWearDialog → preConfirm), not via window.confirm.
   const confirmLow=()=>h.preConfirm(e,e.state.members.flatMap(p=>['overall',...h.read(e,p.id).parts.map(q=>q.id)].map(k=>({key:p.id+'::'+k}))));
   const run=key=>(confirmLow(),t.finish({mode:'perform',key,audience:['w1','w2','g','v'],interact:['w1','w2','g'],
    confirmed:['s','w1','w2','g','v'],performStamp:e.state.m3169IndustryStage?.shows||0}));
   const rows=[['crew_power','pelvis',0,'vaginal',2],['crew_dust','pelvis',40,'vaginal',2],
    ['crew_site','pelvis',50,'vaginal',2],['crew_tongue','pelvis',70,'vaginal',2],['crew_hold','chest',70,'chest',2],
    ['crew_back','anus',0,'anal',2],['crew_finish','mouth',0,'oral',2],['crew_close','pelvis',0,'vaginal',10],
    ['crew_drill','pelvis',0,null,0],['crew_queue','pelvis',10,'vaginal',3]];
   const outcomes=rows.map(([key,part,want,act,qty])=>{
    clear();const ids=['s','w1','w2','g','v'],before=ids.map(id=>acts(id,act)),r=run(key);
    const p=h.read(e,'s').parts.find(q=>q.id===part);
    return [r.ok,r.ok?null:r.msg,p.value,p.cleanliness,want,ids.map((id,i)=>acts(id,act)-before[i]),qty,Object.keys(prof.health174?.conditions||{})];
   });
   clear();const balance=prof.personalBalance,before=acts('s','vaginal'),old=N2.save;
   N2.save=()=>false;const failed=run('crew_close');N2.save=old;
   const rollback=!failed.ok&&prof.personalBalance===balance&&acts('s','vaginal')===before&&!prof.health174;
   run('crew_close');
   const treatments=['syphilis-course','abdominal-course'];
   const disease=[!!d.healthBlock(e,[star,one],{types:['anal']}),!d.healthBlock(e,[star,one],{types:['hand']})];
   for(let i=0;i<7;i++)h.clinicTreat(e,prof,treatments[0]);
   disease.push(!prof.health174.conditions.stage_syphilis,!d.healthBlock(e,[star,one],{types:['anal']}));
   clear();run('crew_drill');
   const abdomen=['hand','foot','oral','chest','anal','exposure'].map(key=>!!d.healthBlock(e,[star,one],{types:[key]}));
   const date=e.state.day;h.clinicTreat(e,prof,treatments[1]);
   const sameDay=h.clinicReason(e,'s',treatments[1]).includes('今天');
   e.state.day=date+2;h.clinicTreat(e,prof,treatments[1]);
   const restarted=prof.health174.conditions.stage_abdominal_injury.completed;
   for(let i=1;i<12;i++){e.state.day=date+2+i;h.clinicTreat(e,prof,treatments[1]);}
   const healed=!prof.health174.conditions.stage_abdominal_injury;
   clear();run('crew_back');h.addConditions(prof,['stage_jaw_injury']);
   N2Street.clinic(GameUI);
   return {outcomes,rollback,disease,abdomen,sameDay,restarted,healed};
  });
  for(const [ok,msg,hp,clean,want,gains,qty] of result.outcomes){
   assert.equal(ok,true,msg);assert.equal(hp,want);assert.equal(clean,want);
   assert.deepEqual(gains,[qty,qty===3?1:qty/2,qty===3?1:qty/2,qty===3?1:0,0]);
  }
  assert.deepEqual(result.outcomes[0][7],['stage_pelvic_injury']);
  assert.deepEqual(result.outcomes[5][7],['stage_anal_injury']);
  assert.deepEqual(result.outcomes[6][7],['stage_jaw_injury']);
  assert.deepEqual(result.outcomes[7][7],['stage_pelvic_injury','stage_syphilis']);
  assert.deepEqual(result.outcomes[8][7],['stage_pelvic_injury','stage_abdominal_injury']);
  assert(result.rollback&&result.sameDay&&result.healed);assert.equal(result.restarted,1);
  assert.deepEqual(result.disease,[true,true,true,true]);assert.deepEqual(result.abdomen,[false,false,false,true,true,true]);
  const anal=p.locator('[data-n2-street="clinic-treatment-anal-prolapse-repair"]');
  const jaw=p.locator('[data-n2-street="clinic-treatment-jaw-realignment"]');
  // A5.47 (1e168e2): parts with a dedicated course are listed only under 特殊状态与疗程, not as a disabled generic repair.
  assert.equal(await p.locator('[data-n2-street="repair-anus"]').count(),0);
  const balance=()=>p.evaluate(()=>N2.balance('s','personal')),prior=await balance();
  await anal.click();assert.equal(await balance(),prior-500);
  assert(await anal.isDisabled());
  await jaw.click();assert.equal(await balance(),prior-600);
  assert(await jaw.isDisabled());
  assert.deepEqual(errors,[]);await p.close();console.log('PASS factory health + clinic',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
