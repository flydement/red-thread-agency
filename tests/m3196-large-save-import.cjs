'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.route('https://fonts.googleapis.com/**',route=>route.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9565/',{waitUntil:'domcontentloaded'});
  const result=await page.evaluate(()=>{
   const e=GameEngine,key=e.currentSaveKey();
   const before=localStorage.getItem(key);
   const payload={...e.savePayload(),day:e.state.day+37,
    testSyntheticHistory:Array.from({length:275000},(_,i)=>({n:i%100}))};
   const raw=JSON.stringify(payload,null,2);
   const imported=e.importSaveJSON(raw),after=localStorage.getItem(key);
   const compact=JSON.stringify(e.savePayload());
   const reexport=e.exportSaveJSON();
   const liveMatches=after===JSON.stringify(JSON.parse(after))&&e.saveBaseline.get(key)===after;
   const marker=e.state.testSyntheticHistory?.at(-1)?.n;
   const old=e.state,uid=e.uid,set=Storage.prototype.setItem;
   let rejected;
   try{
    Storage.prototype.setItem=function(name,value){
     if(this===localStorage&&name===key)throw new DOMException('synthetic forced quota','QuotaExceededError');
     return set.call(this,name,value);
    };
    rejected=e.importSaveJSON(JSON.stringify({...e.savePayload(),day:payload.day+1}));
   }finally{Storage.prototype.setItem=set;}
   return {imported,rejected,changed:before!==after,
    liveMatches,marker,exported:reexport.startsWith('{\n  "')&&reexport.length>compact.length,
    large:raw.length>5*1024*1024&&compact.length<4*1024*1024,
    rollback:e.state===old&&e.uid===uid&&e.state.day===payload.day&&
      localStorage.getItem(key)===after&&e.saveBaseline.get(key)===after};
  });
  assert.equal(result.imported.ok,true,result.imported.msg);
  assert.deepEqual([result.large,result.changed,result.liveMatches,result.marker,result.exported],[true,true,true,99,true]);
  assert.equal(result.rejected.ok,false);
  assert.equal(result.rollback,true);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>GameEngine.state.testSyntheticHistory?.length),275000);
  const sandbox=await page.evaluate(()=>{
   const e=GameEngine,normalKey=e.currentSaveKey();
   // Each compact slot fits, but the normal and practice slots plus one
   // indented checkpoint would exceed Chromium's shared storage quota.
   e.state.testSyntheticHistory=e.state.testSyntheticHistory.slice(132000);
   const saved=e.saveGame(),normalRaw=localStorage.getItem(normalKey);
   const copy=e.enterSandbox('copy');
   if(!copy.ok)return {saved,copy};
   const practiceKey=e.currentSaveKey(),practiceRaw=localStorage.getItem(practiceKey);
   const checkpoint=e.sandboxCheckpoint(),checkpointRaw=localStorage.getItem(e.sandboxCheckpointKey());
   const compact=raw=>Boolean(raw)&&JSON.stringify(JSON.parse(raw))===raw;
   const oldDay=e.state.day;e.state.day+=1;
   const restore=e.sandboxCheckpoint(true),restored=e.state.day===oldDay;
   const returned=e.exitSandbox(),resumed=e.enterSandbox('resume');
   return {saved,copy,checkpoint,restore,restored,returned,resumed,
    compact:[practiceRaw,checkpointRaw,localStorage.getItem(practiceKey)].every(compact),
    priorPreserved:normalRaw===localStorage.getItem(normalKey),
    budget:normalRaw.length+practiceRaw.length+JSON.stringify(JSON.parse(checkpointRaw),null,2).length>5*1024*1024};
  });
  assert.equal(sandbox.saved,true);
  for(const key of ['copy','checkpoint','restore','returned','resumed'])assert.equal(sandbox[key].ok,true,sandbox[key].msg);
  assert.equal(sandbox.restored,true);
  assert.equal(sandbox.compact,true);
  assert.equal(sandbox.priorPreserved,true);
  assert.equal(sandbox.budget,true);
  console.log('PASS large import and sandbox copy/resume/checkpoint preserve compact storage, formatted export and failed-write rollback');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
