'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9497/M3/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id)=>({...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),id,name:id,age:30,status:'single'});
    const a=make('perf-a'),b=make('perf-b');e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    N2.select(GameUI,a.id);N2.profile(a.id).artFigureModelCount=8;
    PrivateHistory.recordMany(e,[a,b]);N2.save();N2.openOwnProfile(GameUI);
  });
  const panel=()=>p.locator('#m393PerformanceStats');
  async function open(){
    if(!await p.locator('#m36Experience').evaluate(el=>el.open))await p.locator('#m36Experience > summary').click();
    // Later versions nest 故事汇/转场 folds inside the panel; open only its own summary.
    if(!await panel().evaluate(el=>el.open))await panel().locator(':scope > summary').click();
  }
  async function totals(){
    const root=panel().locator('.m386-metrics').first();
    return Promise.all(['shows','audience','interactions'].map(k=>root.locator('[data-performance='+k+'] dd').innerText()));
  }
  await open();
  assert.deepEqual(await totals(),['0 场','0 人次','0 次']);
  assert.match(await panel().innerText(),/还没有完成的表演记录/);
  assert(await panel().evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  const result=await p.evaluate(()=>{
    const r=window.M393PerformanceStats.recordCompleted;
    const id='perf-a';
    const attempt={id,receipt:'show1',type:'sample',label:'登台示例',audience:12,interactions:3,completed:true};
    const no1=r({...attempt,completed:false}),no2=r({...attempt,id:'perf-b'}),no3=r({...attempt,audience:-1});
    const first=r(attempt),duplicate=r(attempt);
    const original=N2.save;N2.save=()=>false;
    const second={...attempt,receipt:'show2',type:'sample-other',label:'合排示例',audience:4,interactions:0};
    const failed=r(second);N2.save=original;
    const retry=r(second),third=r({...attempt,receipt:'show3',audience:2,interactions:2});
    N2.openOwnProfile(GameUI);
    return [no1,no2,no3,first,duplicate,failed,retry,third,Number(M3Experience.summary(GameEngine,id).total)];
  });
  assert.deepEqual(result,[false,false,false,true,false,false,true,true,1]);
  await open();
  assert.deepEqual(await totals(),['3 场','23 人次','5 次']);
  const rows=panel().locator('.m393-performance-type');
  assert.equal(await rows.count(),2);
  assert.match(await rows.first().innerText(),/登台示例.*2 场.*19 人次.*5 次/s);
  assert.match(await rows.last().innerText(),/合排示例.*1 场.*4 人次.*0 次/s);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.evaluate(()=>N2.openOwnProfile(GameUI));
  await open();assert.deepEqual(await totals(),['3 场','23 人次','5 次']);
  await p.evaluate(()=>{N2.select(GameUI,'perf-b');N2.openOwnProfile(GameUI);});
  await open();assert.deepEqual(await totals(),['0 场','0 人次','0 次']);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'no fake legacy, performance totals, per-type split, dedup, rollback, reload and personal isolation');
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
