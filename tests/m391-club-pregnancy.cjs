'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9493/M3/',{waitUntil:'domcontentloaded'});
  const cases=await page.evaluate(()=>{
    const make=({safe,occupied,contraception,decline,novag,miss,saveFail,married}={})=>{
      const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
      const create=(id,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
        id,name:id,gender,age:30,status:'single',orientation:'hetero',childPlanPreference:true,countyHouseholdPressure:false,isUnmarriedPregnant:false,pregnancyDueDay:null,premaritalFather:null});
      const a=create('pg-a','F'),b=create('pg-b','M'),second=create('pg-c','M');
      const wedding={id:'pg-marriage',male:b,female:a,satisfaction:90,compatibility:85,children:[],weddingDate:1};
      e.state.members=married?[second]:[a,b,second];e.state.friends=[];e.state.dating=[];e.state.marriages=married?[wedding]:[];
      e.state.currentScene='nightclub';e.state.period=2;N2.select(GameUI,a.id);e.state.currentScene='nightclub';
      for(const p of [a,b,second])Object.assign(N2.profile(p.id),{contraceptionUntil:0,sterile:false});
      const options=novag?['hand','oral','chest','foot','props']:['hand','oral','chest','foot','vaginal'];
      e.state.m36Experience=Object.fromEntries([a,b,second].map(x=>['p:'+x.id,{accepted386:options}]));
      N2.profile(a.id).m389Club={day:e.state.day,ticket:1,stage:'offered',candidateIds:[b.id,second.id]};
      if(occupied)Object.assign(a,{isUnmarriedPregnant:true,pregnancyDueDay:e.state.day+47});
      if(contraception)N2.profile(a.id).contraceptionUntil=e.state.day+2;
      if(decline)b.childPlanPreference=false;
      const real=N2.save;if(saveFail)N2.save=()=>false;
      let draws=0;
      try{
        const ids=decline||married?[b.id]:[b.id,second.id];
        const draw=[.25,0,.6,.99,.99];
        const res=M389Nightclub.finish([a.id,...ids],{day:e.state.day,actor:a.id,ticket:1,selected:ids,usingProtection:safe===true},
          {rng:()=>{draws++;return miss?.99:0;},drawRng:()=>draw.shift()??.99});
        const pregnancy=N2.profile(a.id).m389Club.pregnancy;
        return {ok:res.ok,pregnancy,draws,due:a.pregnancyDueDay??null,father:a.premaritalFather?.id??null,
          plan:wedding.spousePregnancyPlan?.fatherId??null,total:Number(M3Experience.summary(e,a.id).total),day:e.state.day};
      }finally{N2.save=real;}
    };
    return [
      {},{safe:true},{occupied:true},{contraception:true},{decline:true},{novag:true},{miss:true},{saveFail:true},{married:true}
    ].map(make);
  });
  const [hit,safe,occupied,protectedCase,refusal,nothing,miss,rollback,married]=cases;
  assert.equal(hit.ok,true);assert.equal(hit.due,hit.day+270);assert.equal(hit.father,'pg-b');assert.equal(hit.draws,2);
  for(const r of [safe,protectedCase,refusal,nothing]){assert.equal(r.ok,true);assert.equal(r.due,null);assert.equal(r.draws,0);}
  assert.equal(occupied.due,occupied.day+47);assert.equal(occupied.draws,0);
  assert.match(nothing.pregnancy,/未抽到/);assert.match(miss.pregnancy,/未怀孕/);
  assert.equal(rollback.ok,false);assert.equal(rollback.due,null);assert.equal(rollback.total,0);
  assert.equal(married.ok,true);assert.equal(married.plan,'pg-b');
  assert.deepEqual(errors,[]);console.log('PASS guarded probability, one conception roll, partnered birth paths and rollback');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
