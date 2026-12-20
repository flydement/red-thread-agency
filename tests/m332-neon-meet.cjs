'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  const load=async()=>{
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9332/M3/',{waitUntil:'domcontentloaded'});
   if(!await p.evaluate(()=>Boolean(window.M3NeonMeet)))await p.addScriptTag({path:path.join(__dirname,'../js/m3NeonMeet.js')});
  };
  await load();
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   const make=(id,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name,age:33,status:'single',n2TalkPreference:true,n2OutingPreference:true,countyHouseholdPressure:false});
   const a=make('neon-a','甲角色'),b=make('neon-b','乙角色'),c=make('neon-c','丙角色');
   e.state.members=[a,b,c];e.state.friends=[];e.state.marriages=[];e.state.dating=[];e.state.day=14;e.state.period=2;
   N2.select(GameUI,a.id);N2Town.travel('nightmarket');N2.save();return {a:a.id,b:b.id,c:c.id};
  });
  const pane=p.locator('#m332NightMeet'),choose=pane.locator('#m332NightTarget');
  const open=async()=>{await p.evaluate(()=>N2Gossip.open(GameUI,N2Town.host().id));await p.locator('#m332NightOpen').click();};
  const role=async(id,day)=>{await p.evaluate(({id,day})=>{if(day){GameEngine.state.day=day;GameEngine.state.period=0;}N2.select(GameUI,id);N2Town.travel('nightmarket');N2.save();},{id,day});await open();};
  const button=a=>pane.locator('[data-m332-night='+a+']');
  await open();await choose.selectOption(ids.b);await button('pick').click();
  assert.match(await pane.getByRole('status').innerText(),/已保存自己的选择/);
  await role(ids.b);
  assert.equal(await choose.inputValue(),'');
  assert.doesNotMatch(await pane.innerText(),/甲角色 · 互选/);
  await choose.selectOption(ids.a);await button('pick').click();
  assert.match(await pane.innerText(),/甲角色 · 互选成功/);
  await button('line').first().click();
  assert.match(await pane.innerText(),/借我一曲/);
  assert.equal(await button('invite').count(),0);
  await load();await open();assert.match(await pane.innerText(),/互选成功/);
  await role(ids.c,15);assert.match(await pane.innerText(),/晚间可选/);assert.doesNotMatch(await pane.innerText(),/互选成功/);
  await role(ids.b);await button('yes').click();assert.equal(await button('invite').count(),0);
  await role(ids.a);assert.doesNotMatch(await pane.innerText(),/双方均愿意/);await button('yes').click();assert(await button('invite').isVisible());
  await button('invite').click();assert.match(await pane.innerText(),/对方需到个人来信/);
  const status=await p.evaluate(()=>[GameEngine.state.n2Outings[0].status,GameEngine.state.friends.length,GameEngine.state.marriages.length,GameEngine.state.dating.length]);
  assert.deepEqual(status,['invited',0,0,0]);
  await role(ids.b,16);assert.doesNotMatch(await pane.innerText(),/互选成功/);
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'night market entry, blind choice, reciprocal reveal, next-day gate, reload');await p.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
