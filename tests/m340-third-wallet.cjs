'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(10000);
  await p.route('https://fonts.googleapis.com/**',route=>route.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9342/M3/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
   const m=e.state.marriages[0];m.male.name='付款甲';m.male.age=32;m.female.age=31;
   const t={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'m340-third',name:'收款乙',age:27};
   m.outsideRelations=[{id:'m340-row',lead:'male',state:'hidden',person:t,affection:60,exposureRisk:50,interactionCount:0}];
   N2.profile(t.id).personalBalance=100;N2.profile(m.male.id).personalBalance=4500;
   e.state.money=49000;e.saveGame();
   return {third:t.id,lead:m.male.id,mid:m.id};
  });
  const role=async(who,peer,source='personal')=>p.evaluate(({who,peer,source})=>{
   N2.select(GameUI,who);N2.setWalletMode(who,source);
   N2Relations.open(GameUI,N2.lookup(peer));
  },{who,peer,source});
  const wallet=()=>p.evaluate(({lead,third})=>[N2.balance(lead,'personal'),N2.balance(third,'personal'),GameEngine.state.money],ids);
  const pane=p.locator('#n2ThirdPartyPlay'),maintain=pane.locator('[data-n2-tp-act=maintain]');
  const route=pane.locator('#n2TpFeeRoute');
  await role(ids.third,ids.lead,'shared');
  assert.match(await route.innerText(),/付款甲 → 收款乙 · ¥800/);
  assert.match(await maintain.innerText(),/收取维持费 · ¥800/);
  await pane.locator('#n2TpMaintainTier').selectOption('gift');
  assert.match(await route.innerText(),/付款甲 → 收款乙 · ¥500/);
  await maintain.click();assert.deepEqual(await wallet(),[4000,600,49000]);
  let history=pane.locator('details', {hasText:'最近收支'});
  await history.locator('summary').click();assert.match(await history.innerText(),/收入 \+¥500/);
  await role(ids.lead,ids.third,'shared');
  assert.match(await maintain.innerText(),/支付维持费 · ¥800/);
  await history.locator('summary').click();assert.match(await history.innerText(),/支出 −¥500/);
  await maintain.click();assert.deepEqual(await wallet(),[3200,1400,49000]);
  await role(ids.third,ids.lead);
  const action=(act,rng=0,variant)=>p.evaluate(({ids,act,rng,variant})=>
   N2Relations.thirdPartyAction(ids.mid,ids.lead,act,{rng:()=>rng,variant}),{ids,act,rng,variant});
  assert.equal((await action('request_fee',0,'mid')).paid,true);
  assert.deepEqual(await wallet(),[2200,2400,49000]);
  assert.equal((await action('request_fee',.999,'mid')).paid,false);
  assert.deepEqual(await wallet(),[2200,2400,49000]);
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await wallet(),[2200,2400,49000]);
  await role(ids.third,ids.lead);
  await p.evaluate(id=>{N2.profile(id).personalBalance=300;},ids.lead);
  await maintain.click();assert.deepEqual(await wallet(),[300,2400,49000]);
  assert.match(await p.locator('#n2RelativeFeedback').innerText(),/付款甲的个人钱包余额不足/);
  assert.equal((await action('request_fee')).ok,false);
  assert.deepEqual(await wallet(),[300,2400,49000]);
  await p.evaluate(({lead,third})=>{N2.profile(lead).personalBalance=3000;N2.profile(third).personalBalance=999999999;},ids);
  assert.equal((await action('maintain')).ok,false);
  assert.deepEqual(await wallet(),[3000,999999999,49000]);
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'both roles, shared wallet isolation, reload, refused and failed transfers');
  await p.close();
 }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
