'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9457/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'lead',age:28,gender:'F',status:'single',job:'脱衣舞女'};
   const guests=Array.from({length:16},(_,i)=>({...a,id:'guest'+i,name:'观众'+i,age:i===15?17:30,gender:'M',privateDailyIntimacyPreference:i!==0}));
   e.state.members=[a,...guests];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
   N2.select(GameUI,a.id);e.state.currentScene='nightclub';e.state.period=2;
   N2.profile(a.id).theatrePerformanceEnabled=true;
   window.qaOpen=()=>M394Theatre.open(GameUI,()=>GameUI.closeModal(),'perform');
   qaOpen();
  });
  const audience=p.locator('[name=audience]:checked'),interact=p.locator('[name=interact]:checked'),confirm=p.locator('[name=confirm]:checked');
  const existing=p.locator('[name=audience][value=guest0]');await existing.check();
  await p.locator('#m396GuestName').fill('无此姓名');await p.waitForTimeout(300); // the name search is debounced (120 ms)
  await p.getByRole('button',{name:'随机补满 12 人'}).click();
  assert.equal(await audience.count(),12);
  assert.ok(await existing.isChecked());
  assert.equal(await p.locator('[name=audience][value=guest15]').count(),0);
  assert.equal(await interact.count(),0);
  assert.equal(await confirm.count(),0);
  assert.equal(await p.locator('#m394RandomAudience').isDisabled(),true);
  // A5.34 (6248430): pickers show six people per page, so the eleven who can interact (guest0 declines) fill pages of 6 and 5.
  assert.equal(await p.locator('#m396InteractionList label:visible').count(),6);
  const first=p.locator('#m396InteractionList label:visible input').first();
  const firstId=await first.inputValue();await first.check();
  await p.locator('#m394InteractionNext').click();
  assert.equal(await p.locator('#m396InteractionList label:visible').count(),5);
  await p.locator('#m396InteractionList label:visible input').first().check();
  assert.equal(await p.locator('#m394InteractionNext').isDisabled(),true);
  assert.equal(await interact.count(),2);
  await p.locator('#m394InteractionPrev').click();
  assert.ok(await p.locator('[name=interact][value="'+firstId+'"]').isChecked());
  await p.locator('[name=program]').first().check();
  await p.getByRole('button',{name:'全选互动名单'}).click();
  assert.equal(await interact.count(),11);
  assert.equal(await confirm.count(),0);
  assert.equal(await p.locator('#m394Finish').isDisabled(),true);
  await p.getByRole('button',{name:'取消全选'}).click();
  assert.equal(await interact.count(),0);
  assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  await p.evaluate(()=>{GameEngine.state.members=GameEngine.state.members.slice(0,4);qaOpen();});
  await p.locator('#m394RandomAudience').click();
  assert.equal(await audience.count(),3);
  assert.match(await p.locator('#m394RandomStatus').innerText(),/不足.*3 \/ 12/);
  assert.equal(await p.evaluate(()=>Boolean(GameEngine.state.m394Theatre?.receipt)),false);
  await p.close();console.log('PASS',width,height);
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
