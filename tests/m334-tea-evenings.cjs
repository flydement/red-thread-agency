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
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9341/M3/',{waitUntil:'domcontentloaded'});
   if(!await p.evaluate(()=>Boolean(window.M3TeaEvenings)))await p.addScriptTag({path:path.join(__dirname,'../js/m3TeaEvenings.js')});
  };
  await load();
  const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const original=e.state.marriages[0];
    const folks=[original.male,original.female];
    function set(who,id,name){Object.assign(who,{id,name,age:30,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true});return who;}
    const a=set(folks[0],'eve-a','赵甲'),b=set(folks[1],'eve-b','李乙');
    const c=set({...a},'eve-c','周丙'),d=set({...b},'eve-d','马丁');
    const spare=set({...a},'eve-e','旁观者');
    e.state.members=[spare];e.state.friends=[];e.state.dating=[];
    e.state.marriages=[{...original,male:a,female:b,forced:false},{...original,id:'test-marriage-evening-2',male:c,female:d,forced:false}];
    e.state.day=21;e.state.period=0;
    N2.select(GameUI,a.id);N2Town.travel('teahouse');N2.recognize(b);N2.save();
    return {a:a.id,b:b.id,c:c.id,d:d.id,e:spare.id};
  });
  const pane=p.locator('#m334TeaEvenings'),button=a=>pane.locator('[data-m334-tea='+a+']');
  const fromVenue=async()=>{await p.evaluate(()=>N2Gossip.open(GameUI,N2Town.host().id));await p.locator('#m334TeaEveningsOpen').click();};
  const role=async(who,day,period=0,venue='teahouse')=>p.evaluate(({who,day,period,venue})=>{
    GameEngine.state.day=day;GameEngine.state.period=period;N2.select(GameUI,who);N2Town.travel(venue);N2.save();
  },{who,day,period,venue});
  const mail=async()=>{await p.locator('#openInboxBtn').click();await p.locator('#m334TeaEveningsMail').click();};
  const send=async(kind,other)=>{await pane.locator('#m334TeaKind').selectOption(kind);await pane.locator('#m334TeaOther').selectOption(other);await button('send').click();};
  const state=()=>p.evaluate(()=>({money:GameEngine.state.money,ids:GameEngine.state.marriages.map(x=>[x.male.id,x.female.id]),
     friends:GameEngine.state.friends.length,dating:GameEngine.state.dating.length}));
  const before=await state(),other=JSON.stringify([ids.c,ids.d].sort());
  await fromVenue();
  const avatar=pane.locator('#m338TeaEveningPortraits button'),target=pane.locator('#m334TeaOther');
  await target.selectOption(ids.b);
  assert.equal(await avatar.count(),1);
  await avatar.click();assert.match(await p.locator('#modalSheet h2').innerText(),/人物资料 · 李乙/);
  await p.getByRole('button',{name:'返回晚间预约'}).click();assert.equal(await target.inputValue(),ids.b);
  assert.equal(await pane.locator('article').count(),0);
  await button('send').click();
  assert.match(await pane.innerText(),/本人确认 1\/2/);
  await role(ids.e,21,0,'park');await p.locator('#openInboxBtn').click();assert.equal(await p.locator('#m334TeaEveningsMail').count(),0);
  await role(ids.b,21,1,'park');await mail();assert(await button('confirm').isVisible());await button('refuse').click();
  assert.match(await pane.innerText(),/有人谢绝/);
  await role(ids.a,21);await fromVenue();await send('tonight',ids.b);assert.match(await pane.getByRole('status').innerText(),/不再重复/);
  await send('double',other);assert.match(await pane.innerText(),/本人确认 1\/4/);await button('revoke').click();
  assert.match(await pane.innerText(),/已撤回/);
  await pane.locator('#m334TeaKind').selectOption('swap');await target.selectOption(other);
  assert.equal(await avatar.count(),2);
  for(const [index,name] of ['周丙','马丁'].entries()){
    await avatar.nth(index).click();
    assert.match(await p.locator('#modalSheet h2').innerText(),new RegExp('人物资料 · '+name));
    await p.getByRole('button',{name:'返回晚间预约'}).click();
    assert.equal(await pane.locator('#m334TeaKind').inputValue(),'swap');
    assert.equal(await target.inputValue(),other);
    assert.match(await pane.locator('#m334TeaPreview').innerText(),/赵甲 ↔ 马丁/);
  }
  await button('send').click();
  assert.match(await pane.innerText(),/赵甲 ↔ 马丁；李乙 ↔ 周丙/);assert.match(await pane.innerText(),/本人确认 1\/4/);
  assert.equal(await button('confirm').count(),0);
  await role(ids.b,21,0,'park');await mail();await button('confirm').click();
  await role(ids.c,21,0,'park');await mail();await button('confirm').click();
  await load();await role(ids.d,21,0,'park');await mail();await button('confirm').click();
  assert.match(await pane.innerText(),/签到 0\/4/);assert.equal(await button('check').count(),0);
  for(const id of [ids.a,ids.b,ids.c,ids.d]){await role(id,21,2);await fromVenue();await button('check').click();}
  assert.match(await pane.innerText(),/已完成/);assert.deepEqual(await state(),before);
  await role(ids.a,22);await fromVenue();await send('double',other);
  assert.match(await pane.innerText(),/本人确认 1\/4/);
  const answers=pane.locator('[data-m339-tea-row]').first();
  await answers.locator('summary').click();
  await answers.locator('[data-m334-tea=confirmAs][data-m339-tea-person=eve-c]').click();
  assert.match(await pane.innerText(),/本人确认 2\/4/);
  assert.equal(await answers.evaluate(el=>el.open),true);
  assert.equal(await p.evaluate(()=>N2.actor().id),ids.a);
  await role(ids.c,23);await mail();assert.match(await pane.innerText(),/已过期/);
  assert.equal(await button('confirm').count(),0);
  await role(ids.a,24);await fromVenue();await send('swap',other);
  await answers.locator('summary').click();
  for(const id of [ids.b,ids.c,ids.d]){
    await answers.locator(`[data-m334-tea=confirmAs][data-m339-tea-person=${id}]`).click();
    assert.equal(await p.evaluate(()=>N2.actor().id),ids.a);
  }
  assert.match(await pane.innerText(),/本人确认 4\/4 · 签到 0\/4/);
  await answers.locator('[data-m334-tea=refuseAs][data-m339-tea-person=eve-d]').click();
  assert.match(await pane.innerText(),/有人谢绝/);
  assert.deepEqual(await state(),before);

  await role(ids.a,25);await fromVenue();await send('double',other);
  const rowId=await p.evaluate(()=>GameEngine.state.m334TeaEvenings[0].id);
  const attempt=(who)=>p.evaluate(({id,who})=>M3TeaEvenings.act(id,'check',who),{id:rowId,who});
  assert.equal((await attempt(ids.b)).ok,false);
  assert.equal(await pane.locator('[data-m345-tea-check]').count(),0);
  await answers.locator('summary').click();
  for(const id of [ids.b,ids.c,ids.d])await answers.locator(`[data-m334-tea=confirmAs][data-m339-tea-person=${id}]`).click();
  const box=pane.locator(`[data-m345-tea-list="${rowId}"]`);
  const check=id=>box.locator(`[data-m345-tea-check="${id}"]`);
  assert.equal(await check(ids.b).isDisabled(),true);
  assert.equal((await attempt(ids.b)).ok,false);
  await role(ids.a,25,2,'park');await mail();
  assert.equal((await attempt(ids.b)).ok,false);
  await role(ids.b,25,2);await fromVenue();
  assert.equal(await box.count(),0);assert.equal((await attempt(ids.c)).ok,false);
  await role(ids.a,25,2);await fromVenue();assert.equal((await attempt(ids.e)).ok,false);
  await check(ids.b).check();assert.equal(await check(ids.b).isChecked(),true);
  assert.equal(await check(ids.b).isDisabled(),true);assert.equal((await attempt(ids.b)).ok,false);
  assert.match(await pane.innerText(),/签到 1\/4/);
  await load();await fromVenue();
  assert.equal(await check(ids.b).isChecked(),true);
  await button('check').click();assert.match(await pane.innerText(),/签到 2\/4/);
  await check(ids.c).check();assert.match(await pane.innerText(),/签到 3\/4/);
  await check(ids.d).check();assert.match(await pane.innerText(),/已完成/);
  assert.equal(await check(ids.d).isChecked(),true);assert.equal(await check(ids.d).isDisabled(),true);
  assert.equal((await attempt(ids.d)).ok,false);
  assert.equal(await p.evaluate(()=>N2.actor().id),ids.a);
  assert.deepEqual(await state(),before);
  assert(await pane.evaluate(x=>x.scrollWidth<=x.clientWidth+2));assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'normal/group/swap, distinct consent, cancel, archive, expiry and reload');await p.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
