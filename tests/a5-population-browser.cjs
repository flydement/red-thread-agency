'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
try{
for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
 const page=await b.newPage({viewport:{width,height}});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.GameUI?.world&&window.A5Residents&&window.N2);
 const result=await page.evaluate(()=>{
  const e=GameEngine,R=A5Residents;
  e.enterSandbox('fresh');
  const s=e.state;if(s.n2)s.n2.actorId='';s.day=1;
  const sid='park',sc=GAME_CONFIG.SCENES[sid],quiet=[0,1,2].find(x=>!sc.goldenPeriods.includes(x)),busy=sc.goldenPeriods[0];
  s.period=quiet;e.refreshSceneCandidates(sid);const before=R.census().total,ids=new Set(s.sceneCandidates[sid].map(p=>p.id));
  const saved=R.setup({cap:before}).ok;s.period=busy;
  for(let i=0;i<4;i++)e.refreshSceneCandidates(sid);
  const after=R.census().total,newFaces=s.sceneCandidates[sid].filter(p=>!ids.has(p.id)).length;
  const registered=s.members.map(p=>p.id).join(','),fresh=e.generateRandomCharacter(sid,{forceRandom:true}),beforeRegister=e.state.members.length,money=e.state.money;
  const blocked=e.registerMember(fresh);
  const preserved=e.state.members.length===beforeRegister&&e.state.money===money;
  R.setup({cap:1});e.refreshSceneCandidates(sid);const same=s.members.map(p=>p.id).join(',')===registered;
  R.setup({cap:before+5});e.settleNewDay();
  const near=R.census().total<=before+5;
  return {saved,before,after,newFaces,blocked:blocked.ok,preserved,same,near,cap:R.config().cap};
 });
 assert(result.saved);assert.equal(result.after,result.before);assert.equal(result.newFaces,0);assert.equal(result.blocked,false);assert(result.preserved&&result.same&&result.near);
 assert.deepEqual(errors,[]);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world&&window.A5Residents);
 assert.equal(await page.evaluate(()=>GameEngine.isSandbox()&&A5Residents.config().cap),result.cap);
 console.log('PASS',width,height,'A5 population cap and reload',JSON.stringify(result));await page.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
