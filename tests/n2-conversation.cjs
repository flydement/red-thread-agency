'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8979',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state&&GameUI.world);
   if(!await p.evaluate(()=>Boolean(window.N2Conversation)))await p.addScriptTag({path:path.join(__dirname,'../js/n2Conversation.js')});
   const ids=await p.evaluate(()=>{
    const e=GameEngine,s=e.state;CountyChronicle.setAdults(e,true);
    const mk=(id,name)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),{id,name,age:30,status:'single',edu:'测试大学',district:'测试生活片区'});
    const a=mk('story_n2_a','甲故事'),b=mk('story_n2_b','乙故事'),c=mk('story_n2_c','不相干角色');
    s.members=[a,b,c];s.marriages=[];s.friends=[];s.dating=[];
    s.anonymousCounts={[b.id]:11,[c.id]:88};
    s.secretFamilyRecords=[
      {id:'own-secret',parentIds:[b.id,c.id],status:'born',exposed:false,child:{id:'kid-secret',nickname:'绝不外泄'}},
      {id:'public-child',parentIds:[b.id,c.id],status:'born',exposed:true,child:{id:'kid-public',nickname:'公开名字'}},
      {id:'pending',parentIds:[b.id,c.id],status:'pending',exposed:false},
      {id:'other-secret',parentIds:[a.id,c.id],status:'born',exposed:false,child:{id:'kid-unrelated',nickname:'无关名字'}}
    ];
    GameUI.renderAll();e.saveGame();
    return {a:a.id,b:b.id,c:c.id};
   });
   const l=s=>p.locator(s);
   const select=async id=>{await l('#n2ActorButton').click();await l('#n2ActorSelect').selectOption(id);await l('#n2ActorConfirm').click();};
   const open=async id=>p.evaluate(id=>N2Conversation.open(GameUI,N2.people().find(r=>r.id===id)),id);
   await select(ids.a);await open(ids.b);
   const panel=l('#n2Conversation'),disclosure=l('#n2VoluntaryDisclosure'),click=kind=>l('[data-n2-topic='+kind+']').click();
   assert.doesNotMatch(await panel.innerText(),/测试大学|测试生活片区/);
   await p.evaluate(id=>{N2.recognize(N2.people().find(r=>r.id===id));N2.gainRapport(id,100);},ids.b);
   await open(ids.b);
   assert.doesNotMatch(await panel.innerText(),/测试大学|测试生活片区|绝不外泄|11/);
   await click('deepen');assert.match(await panel.innerText(),/测试大学/);
   await click('follow');assert.match(await panel.innerText(),/测试生活片区/);
   await disclosure.locator('summary').click();
   await l('[data-n2-disclosure=private]').click();
   assert.equal(await disclosure.evaluate(el=>el.open),true,'sending one request must not collapse voluntary sharing');
   assert.equal(await disclosure.locator('#n2ConversationFeedback').isVisible(),true);
   await l('[data-n2-disclosure=children]').click();
   assert.doesNotMatch(await panel.innerText(),/匿名交流次数：11|未公开子女人数：1|绝不外泄/);
   const first=await p.evaluate(()=>GameEngine.state.n2Conversation.requests[0].id);
   assert.equal(await p.evaluate(id=>N2Conversation.respond(id,true).ok,first),false);
   await l('#n2ConversationClose').click();await select(ids.c);
   assert.equal(await p.evaluate(id=>N2Conversation.respond(id,true).ok,first),false);
   await select(ids.b);assert.equal(await p.evaluate(()=>N2Conversation.unread(N2.actor().id)),2);
   await p.evaluate(()=>N2Conversation.mail(GameUI));
   await l('[data-n2-answer=yes]').nth(0).click();await l('[data-n2-answer=yes]').click();
   assert.equal(await p.evaluate(()=>N2Conversation.unread(N2.actor().id)),0);
   await p.evaluate(id=>{GameEngine.state.anonymousCounts[id]=77;GameEngine.saveGame();},ids.b);
   await l('#n2DisclosureClose').click();await select(ids.a);await open(ids.b);
   await disclosure.locator('summary').click();
   const report=await panel.innerText();
   assert.match(report,/匿名交流次数：11/);assert.match(report,/未公开子女人数：1/);
   assert.doesNotMatch(report,/77|绝不外泄|无关名字|公开名字/);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   if(!await p.evaluate(()=>Boolean(window.N2Conversation)))await p.addScriptTag({path:path.join(__dirname,'../js/n2Conversation.js')});
   await open(ids.b);await disclosure.locator('summary').click();assert.match(await panel.innerText(),/匿名交流次数：11/);
   console.log('PASS N2 conversation, actor isolation, actual private/child snapshots, frozen and persisted',width,height);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
