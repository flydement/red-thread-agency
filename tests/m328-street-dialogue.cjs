'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try {
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);
   const make=(id,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name,age:32,status:'single',mainTrait:'independent',n2TalkPreference:true});
   const a=make('talk328_A','街坊甲'),b=make('talk328_AB','街坊乙');
   const guest=make('talk328_G','市场新友');
   e.state.members=[a,b];e.state.dating=[];e.state.friends=[];e.state.marriages=[];
   e.state.currentScene='market';e.state.sceneCandidates.market=[guest];
   N2.select(GameUI,a.id);N2.profile(a.id).socialSkill=100;
   e.state.n2.profiles['p:'+a.id].dialogue=[{peer:b.id,day:e.state.day-1,scene:'market',seq:1,key:'daily',index:0,ask:'旧存档对话',say:'旧记录'}];
   N2.profile(a.id).dialogueNo=1;N2.recognize(b);N2.save();
   N2Relations.open(GameUI,b);return {a:a.id,b:b.id,g:guest.id,guest:JSON.stringify(guest)};
  });
  const active=()=>p.locator('#n2RelationshipPanel, #n2GuestPanel');
  const topic=k=>active().locator('[data-n2-say='+k+']');
  const read=()=>p.evaluate(id=>({val:N2.rapport(id),turn:N2Talk.last(id),rounds:GameEngine.state.n2.chatRounds?.pairs}),ids.b);
  assert.match(await topic('workday').innerText(),/熟悉度 12 解锁/);
  assert(await topic('workday').isDisabled());
  assert(await active().evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  await topic('daily').click();
  let r=await read();
  assert.equal(r.val,13);assert.equal(r.turn.index,1);
  assert.match(await active().locator('[role=status]').first().innerText(),/熟悉度 \+12/);
  const seq=r.turn.seq;
  const quiet=active().locator('[data-n2-reply-line]').filter({hasText:'安静'});
  const q=await quiet.count();
  await (q?quiet:active().locator('[data-n2-reply-line]').first()).click();
  assert.equal((await read()).val,q?17:15);
  assert.equal(await p.evaluate(({b,seq})=>N2Talk.reply(b,seq,0).ok,{b:ids.b,seq}),false);
  const before=(await read()).val;
  await topic('daily').click();assert.equal((await read()).turn.index,2);
  await active().locator('[data-n2-reply-line]').first().click();assert.equal((await read()).val,before);
  await topic('workday').click();assert.equal((await read()).val,before+5);
  await active().locator('[data-n2-reply-line]').first().click();r=await read();
  assert.equal(r.val,before+6);assert.match(await active().locator('.m328-chat-rule').innerText(),/2\/2/);
  await topic('hometown').click();assert.equal((await read()).val,r.val);
  assert.equal(await p.evaluate(()=>N2.profile(N2.actor().id).personalTodo.done.chat),true);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.evaluate(({a,b})=>{N2.select(GameUI,b);N2Relations.open(GameUI,N2.lookup(a));},ids);
  assert.match(await active().locator('.m328-chat-rule').innerText(),/2\/2/);
  await topic('hometown').click();assert.equal(await p.evaluate(a=>N2.rapport(a),ids.a),r.val);
  await p.evaluate(a=>{GameEngine.state.day++;N2Relations.open(GameUI,N2.lookup(a));},ids.a);
  assert.match(await active().locator('.m328-chat-rule').innerText(),/0\/2/);
  await topic('hometown').click();
  assert(await p.evaluate(({a,b})=>N2.rapport(a)>0&&GameEngine.state.n2.chatRounds.pairs[JSON.stringify([a,b].sort())]?.length===1,ids));
  await p.evaluate(({a,g,guest:saved})=>{
   const e=GameEngine;N2.select(GameUI,a);
   // Street strangers may move on when the day changes, so bring this one back.
   e.state.currentScene='market';e.state.sceneCandidates.market=[JSON.parse(saved)];
   const guest=N2Town.nearby().find(x=>x.id===g);
   if(!guest)throw Error('guest unavailable');
   N2.recognize(guest);N2.save();N2Talk.guest(GameUI,g);
  },ids);
  await topic('hometown').click();
  assert.equal(await active().locator('#n2TalkStatus').count(),1);
  await active().locator('[data-n2-reply-line]').first().click();
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'member and street guest dialogue, replies, saved caps, actor switch and next day');
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
