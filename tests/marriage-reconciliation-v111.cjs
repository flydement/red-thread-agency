'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',d=>d.accept());
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9044',{waitUntil:'domcontentloaded'});
   const before=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);
    for(let i=0;i<4;i++)c.sandboxStory(e,'family');
    const [easy,strict,paid,plain]=e.state.marriages;
    for(const [m,mode,kind] of [[easy,'easy','anonymous'],[strict,'strict','private'],[paid,'strong','neighbor'],[plain,'normal','anonymous']]){
      for(const x of [m.male,m.female])x.age=31;
      m.female.relationshipConcern=mode;
      m.satisfaction=90;m.compatibility=90;m.male.trust=m.female.trust=90;
      RelationshipDisclosure.react(e,m,true,m.female,{kind,rng:()=>0});
    }
    e.state.money=22000;e.saveGame();
    return {easy:easy.id,strict:strict.id,paid:paid.id,plain:plain.id,
      easyScore:easy.satisfaction,pending:MarriageReconciliation.list(e).length,still:e.state.marriages.length};
   });
   assert.equal(before.pending,3);assert.equal(before.still,4);assert.equal(before.easyScore,90);
   await p.reload({waitUntil:'domcontentloaded'});
   await p.locator('#openInboxBtn').click();
   const pending=p.locator('#marriageExposureChoices');
   const choice=(id,method)=>pending.locator(`[data-marriage-exposure="${id}"][data-marriage-exposure-choice="${method}"]`);
   assert.equal(await pending.locator('article').count(),3);
   assert.equal(await choice(before.strict,'paid').isDisabled(),true);
   assert.equal(await choice(before.strict,'plead').isDisabled(),true);
   assert.equal(await choice(before.strict,'plain').isDisabled(),true);
   assert.equal(await pending.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   const h=await p.evaluate(({paid,strict})=>{
    const e=GameEngine,r=MarriageReconciliation,m=e.state.marriages.find(x=>x.id===paid);
    const score=['plain','plead','paid'].map(k=>r.challenge(m,k));
    const reject=r.resolve(e,strict,'paid',()=>0);
    return {increasing:score.every((v,i)=>!i||v>score[i-1]),rejected:!reject.ok,money:e.state.money};
   },before);
   assert.deepEqual(h,{increasing:true,rejected:true,money:22000});
   await choice(before.strict,'divorce').click();
   await p.locator('#r4ConfirmDialog [data-r4-ok]').click();
   // M3.134 (b19c2b4): a divorce now shows a 已离婚 result sheet that must be acknowledged before returning to the inbox.
   await p.locator('#relationshipEndAck').click();
   await p.evaluate(()=>{Math.random=()=>0;});
   await choice(before.paid,'paid').click();
   const out=await p.evaluate(({paid,strict,easy})=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===paid);
    return {strict:!e.state.marriages.some(x=>x.id===strict),easy:e.state.marriages.some(x=>x.id===easy),
      paid:Boolean(m),pending:Boolean(m.exposureChoice),sat:m.satisfaction,compat:m.compatibility,trust:m.female.trust,money:e.state.money,
      again:MarriageReconciliation.resolve(e,paid,'paid',()=>0).ok};
   },before);
   assert.deepEqual(out,{strict:true,easy:true,paid:true,pending:false,sat:44,compat:46,trust:55,money:12000,again:false});
   // A declined ordinary request settles the divorce, not a new chance to pay.
   await p.evaluate(()=>{Math.random=()=>.99;});
   await choice(before.plain,'plain').click();
   assert.equal(await p.evaluate(id=>GameEngine.state.marriages.some(m=>m.id===id),before.plain),false);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'pending reload, indifferent/strict, paid retention, lasting damage, rejected attempt, no repeats');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
