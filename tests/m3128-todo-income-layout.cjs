'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9453/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'main-todo',name:'测试街坊',age:32,gender:'F',job:'厨师',status:'single'};
   e.state.members=[a];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);e.state.currentScene='station';N2.profile(a.id).personalBalance=1000;
   GameUI.manageSubTab='radio';GameUI.setTab('matchboard');
   N2.personalProgress('chat');GameUI.renderAll();
  });
  const badge=p.locator('[data-n2-todo]');
  assert.match(await badge.innerText(),/今日已完成 1 \/ 2/);
  await badge.click();
  const todo=p.locator('#m3128PersonalTodo');
  assert.ok(await todo.isVisible());
  assert.match(await todo.innerText(),/1 \/ 2 已完成/);
  assert.equal(await todo.getByRole('button',{name:'去聊天',exact:true}).count(),0);
  assert.equal(await todo.getByRole('button',{name:'去帮忙',exact:true}).count(),1);
  await p.evaluate(()=>{
   const npc=GAME_CONFIG.SCENES.station.keyNpc;
   const out=N2Town.interact(npc.id,'help',0);if(!out.ok)throw Error(out.msg);
   GameUI.renderAll();
  });
  const claim=todo.getByRole('button',{name:'领取今日补贴 ¥45'});
  assert.ok(await claim.isVisible());
  await claim.click();
  assert.equal(await p.evaluate(()=>N2.balance('main-todo','personal')),1045);
  assert.equal(await p.evaluate(()=>N2.claimPersonalTodo().ok),false);
  assert.doesNotMatch(await todo.innerText(),/回访/);
  await p.evaluate(()=>M3Income.open(GameUI));
  const board=p.locator('#m3128IncomeBoard'),cards=board.locator('.m3128-work-card');
  assert.equal(await cards.count(),5);
  const firstJob=await cards.first().locator('h3').innerText();
  await board.getByRole('button',{name:'下一页'}).click();
  assert.ok(await cards.count()>0&&await cards.count()<=5);
  assert.notEqual(await cards.first().locator('h3').innerText(),firstJob);
  assert.match(await board.innerText(),/第 2 \/ 2 页/);
  await cards.first().getByText('工作内容',{exact:true}).click();
  assert.equal(await cards.first().locator('details[open]').count(),1);
  await board.getByRole('button',{name:'当前地点',exact:true}).click();
  assert.equal(await board.getByRole('button',{name:'下一页'}).count(),0);
  assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('M3.128 今日待办入口和实际进度、补贴不重领、兼职五项分页和窄屏排版通过');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
