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
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9340/M3/',{waitUntil:'domcontentloaded'});
   if(!await p.evaluate(()=>Boolean(window.M3TeaTable)))await p.addScriptTag({path:path.join(__dirname,'../js/m3TeaTable.js')});
  };
  await load();
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);
   const make=(id,name,trait)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),
     id,name,age:32,mainTrait:trait,status:'single',countyHouseholdPressure:false,n2TalkPreference:true});
   const list=[make('tea-a','茶话甲','realistic'),make('tea-b','茶话乙','fiery'),make('tea-c','茶话丙','gentle'),
     make('tea-d','茶话丁','realistic'),make('tea-e','茶话戊','realistic'),make('tea-f','未认识的茶客','realistic')];
   e.state.members=list;e.state.friends=[];e.state.marriages=[];e.state.dating=[];e.state.day=17;e.state.period=0;
   N2.select(GameUI,list[0].id);N2Town.travel('teahouse');
   list.slice(1,5).forEach(x=>N2.recognize(x));N2.save();return list.map(x=>x.id);
  });
  const pane=p.locator('#m333TeaTable'),btn=key=>pane.locator('[data-m333-tea='+key+']'),sel=pane.locator('#m333TeaPerson');
  const open=async()=>{await p.evaluate(()=>N2Gossip.open(GameUI,N2Town.host().id));await p.locator('#m333TeaOpen').click();};
  const role=async(id,day)=>{await p.evaluate(({id,day})=>{if(day)GameEngine.state.day=day;N2.select(GameUI,id);N2Town.travel('teahouse');N2.save();},{id,day});await open();};
  const start=async(id,topic)=>{await sel.selectOption(id);await pane.locator('#m333TeaTopic').selectOption(topic);await btn('start').click();};
  await open();assert.equal(await sel.locator('option[value=tea-f]').count(),0);
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  const balance=await p.evaluate(()=>N2.balance());
  await sel.selectOption(ids[1]);await pane.locator('#m333TeaTopic').selectOption('oldshop');
  const portrait=pane.locator('#m338TeaTablePortrait button');
  assert.equal(await portrait.locator('.avatar-thumb').count(),1);
  await portrait.click();assert.match(await p.locator('#modalSheet h2').innerText(),/人物资料/);
  await p.getByRole('button',{name:'返回拼桌茶话'}).click();
  assert.equal(await sel.inputValue(),ids[1]);
  assert.equal(await pane.locator('#m333TeaTopic').inputValue(),'oldshop');
  assert.equal(await btn('reply').count(),0);
  await btn('start').click();assert.match(await pane.innerText(),/意想不到/);
  await pane.locator('article [data-m338-venue-profile]').click();
  await p.getByRole('button',{name:'返回拼桌茶话'}).click();
  assert.equal(await btn('reply').count(),3);

  await load();await open();assert.match(await pane.innerText(),/老店的招牌/);
  await btn('reply').nth(2).click();assert.match(await pane.getByRole('status').innerText(),/熟悉度 \+3/);
  assert.match(await pane.innerText(),/招牌还红/);
  assert.equal(await sel.locator('option[value=tea-b]').count(),0);
  await role(ids[1]);assert.match(await pane.innerText(),/今日已聊 1\/3/);assert.doesNotMatch(await pane.innerText(),/暂无可拼桌的熟人[\s\S]*今日已聊 0/);
  assert.equal(await p.evaluate(id=>M3TeaTable.act('start',id,'oldshop').ok,ids[0]),false);
  await role(ids[0]);await start(ids[2],'sunday');await btn('reply').first().click();
  await start(ids[3],'rain');await btn('reply').first().click();assert.match(await pane.getByRole('status').innerText(),/熟悉度 \+1/);
  assert.equal(await sel.count(),0);assert.match(await pane.innerText(),/今日已聊 3\/3/);
  assert.equal(await p.evaluate(id=>M3TeaTable.act('start',id,'rain').ok,ids[4]),false);
  const result=await p.evaluate(([,b,c,d])=>[N2.rapport(b),N2.rapport(c),N2.rapport(d),GameEngine.state.friends.length,
    GameEngine.state.marriages.length,GameEngine.state.dating.length,N2.balance()],ids);
  assert.deepEqual(result,[4,4,2,0,0,0,balance]);
  await role(ids[0],18);assert.match(await pane.innerText(),/今日已聊 0\/3/);await start(ids[1],'oldshop');await btn('cancel').click();
  assert.match(await pane.innerText(),/今日已聊 0\/3/);
  await p.evaluate(()=>{GameEngine.state.period=2;N2Gossip.open(GameUI,N2Town.host().id);});
  assert.equal(await p.locator('#m333TeaOpen').count(),0);
  assert.equal(await p.evaluate(id=>M3TeaTable.act('start',id,'rain').ok,ids[1]),false);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'daytime native entry, reply tone, caps, role and reload isolation');await p.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
