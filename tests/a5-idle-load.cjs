'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await b.newPage();
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5AutoPlay);
  const stats=await page.evaluate(days=>{
    const e=GameEngine,T=A5AutoPlay;e.enterSandbox('fresh');
    const s=e.state;s.members=Array.from({length:1000},(_,i)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'test'+i,status:'single',age:30}));
    N2.select(GameUI,'test0');N2.profile('test0').personalBalance=10000;
    if(!T.setup({enabled:true,romance:false,marry:false,children:false,divorce:false,study:false}).ok)throw Error('setup');
    let writes=0;const write=e.writeLiveSave;
    e.writeLiveSave=function(...args){writes++;return write.apply(this,args)};
    const start=performance.now(),r=T.autoPlayDays(days),ms=Math.round(performance.now()-start);
    return {ok:r.ok,days:r.days,writes,ms,reports:T.config().reports.length,msg:r.msg};
  },Number(process.env.A5_DAYS||7));
  console.log(stats);assert(stats.ok);assert.equal(stats.days,Number(process.env.A5_DAYS||7));assert.equal(stats.writes,1);assert(stats.reports<=30);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
