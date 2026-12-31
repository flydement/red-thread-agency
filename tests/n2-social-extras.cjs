'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8978',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state&&GameUI.world);
   const ids=await p.evaluate(()=>{
    const e=GameEngine,s=e.state;
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{name,gender,age:29,status:'single',wealthTier:2});
    const a=mk('本人甲','M'),b=mk('交往乙','F'),other=mk('旁观丙','F');
    s.members=[other];s.marriages=[];s.friends=[];s.dating=[{id:'own_date',male:a,female:b,affection:60,compatibility:61}];
    s.money=9000;GameUI.renderAll();e.saveGame();
    return {a:a.id,b:b.id,other:other.id};
   });
   const l=s=>p.locator(s);
   const select=async id=>{await l('#n2ActorButton').click();await l('#n2ActorSelect').selectOption(id);await l('#n2ActorConfirm').click();};
   await select(ids.a);
   await p.evaluate(id=>N2Relations.open(GameUI,GameEngine.findCharacterTarget(id).char),ids.b);
   const tools=l('#n2PersonalRelationTools'), confirm=async()=>{await l('#n2ToolsMe').check();await l('#n2ToolsThem').check();};
   await tools.locator('summary').click();
   const click=key=>l('[data-n2-tool='+key+']').click();
   const stat=()=>p.evaluate(()=>({office:GameEngine.state.money,wallet:N2.profile(N2.actor().id).balance,affection:GameEngine.state.dating[0]?.affection}));
   await click('gift');assert.deepEqual(await stat(),{office:9000,wallet:20000,affection:60});
   await p.evaluate(()=>GameEngine.state.dating[0].female.n2GiftPreference=false);
   await confirm();await click('gift');assert.equal((await stat()).wallet,20000);
   await p.evaluate(()=>delete GameEngine.state.dating[0].female.n2GiftPreference);
   await confirm();await click('gift');assert.deepEqual(await stat(),{office:9000,wallet:19960,affection:63});
   await confirm();await click('gift');assert.equal((await stat()).wallet,19960);
   await confirm();await click('repair');assert.equal((await stat()).affection,67);
   // N2.9 (d2e0cc2) removed the private-note textarea from the card; notes remain an API-only, actor-scoped journal.
   const note=(actor,target)=>p.evaluate(([a,t])=>N2.profile(a)?.personalContacts?.['r:'+t]?.note??'',[actor,target]);
   assert.equal(await p.evaluate(id=>N2Relations.personal(id,'note',{note:'这条仅我能看'}).ok,ids.b),true);
   assert.equal(await note(ids.a,ids.b),'这条仅我能看');
   assert.match(await tools.innerText(),/送出.*茶点/);
   await l('#n2RelativeClose').click();await select(ids.b);
   await p.evaluate(id=>N2Relations.open(GameUI,GameEngine.findCharacterTarget(id).char),ids.a);
   assert.equal(await note(ids.b,ids.a),'');
   assert.doesNotMatch(await p.locator('#modalOverlay').innerText(),/这条仅我能看/);
   await l('#n2RelativeClose').click();await select(ids.other);
   assert.equal(await p.evaluate(id=>N2Relations.personal(id,'end',{actorConfirmed:true,targetConfirmed:true}).ok,ids.a),false);
   await select(ids.a);
   await p.evaluate(id=>N2Relations.open(GameUI,GameEngine.findCharacterTarget(id).char),ids.b);
   await tools.locator('summary').click();assert.equal(await note(ids.a,ids.b),'这条仅我能看');
   await click('end');assert.equal((await stat()).affection,67);
   await confirm();await click('end');
   assert.equal(await p.evaluate(()=>GameEngine.state.dating.length),0);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   assert.equal((await stat()).wallet,19960);
   console.log('PASS N2 consent, gift cost, repair, private notes, scoped ending and persisted balance:',width,height);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
