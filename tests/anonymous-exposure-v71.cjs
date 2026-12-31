const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage();
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8972');
  const result=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(kind,nA,nB)=>{
    const s=e.state,names=['预设甲','预设乙'];
    const a=e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'M'}),b=e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'});
    Object.assign(a,{age:32,name:names[0],trust:80});Object.assign(b,{age:31,name:names[1],trust:80});
    const pair={id:(kind==='married'?'mar_':'date_')+(e.uid++),male:a,female:b,affection:78,satisfaction:78,
      compatibility:80,spousePatience:{male:75,female:75},spouseGrievance:{male:'',female:''},monthsMarried:3,feeCollected:0,children:[]};
    if(kind==='married')s.marriages.push(pair);else s.dating.push(pair);
    s.anonymousCounts ||= {};s.anonymousCounts[a.id]=nA;s.anonymousCounts[b.id]=nB;
    return pair;
   };
   const s=e.state,L=AnonymousLedger;
   const both=make('married',20,1),low=make('dating',2,0),date=make('dating',5,0),mar=make('married',5,0),drop=make('dating',12,0),div=make('married',12,0);
   let rolls=[0,.99,0,0,0,.99,0,0];
   const count=L.settleExposure(e,{rng:()=>rolls.shift()??.99});
   const previous=JSON.stringify(s.anonymousExposure);
   const same=L.settleExposure(e,{rng:()=>0});
   const stable=previous===JSON.stringify(s.anonymousExposure);
   s.day+=7;
   const later=L.settleExposure(e,{rng:()=>0});
   // v111 (c6c1fcf): an exposure that would end a marriage first waits for a 县城来信 decision instead of divorcing at once.
   const pending=div.exposureChoice?.kind==='anonymous'&&s.marriages.includes(div);
   const divorcesBeforeChoice=s.stats.divorces;
   const choice=MarriageReconciliation.resolve(e,div.id,'divorce');
   return {count,same,stable,later,both:[both.satisfaction,both.compatibility,both.male.trust],low:low.affection,
     date:[date.affection,date.compatibility,date.male.trust],mar:[mar.satisfaction,mar.compatibility,mar.spousePatience.male],
     pending,divorcesBeforeChoice,choiceOk:choice.ok,divorcedAfterChoice:!s.marriages.includes(div),
     separated:s.dating.length+s.marriages.length<=5,breakups:s.stats.breakups,divorces:s.stats.divorces,
     noPartnerLeak:!Object.keys(s.anonymousExposure).some(key=>key.includes(both.male.id)||key.includes(both.female.id))};
  });
  assert.equal(result.count,4);
  assert.equal(result.same,0);assert.equal(result.later,0);assert.equal(result.stable,true);
  assert.deepEqual(result.both,[78,80,80]);assert.equal(result.low,78);
  assert.ok(result.date.every((n,i)=>n<[78,80,80][i]));
  assert.ok(result.mar.every((n,i)=>n<[78,80,75][i]));
  assert.equal(result.pending,true);assert.equal(result.divorcesBeforeChoice,0);
  assert.equal(result.choiceOk,true);assert.equal(result.divorcedAfterChoice,true);
  assert.equal(result.breakups,1);assert.equal(result.divorces,1);
  assert.ok(result.noPartnerLeak);
  console.log('PASS single-partner threshold, dual-history exemption, stat penalties, breakup, pending divorce choice then divorce, and no repeat exposure');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
