'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8981',{waitUntil:'domcontentloaded'});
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
   await select(ids.b);
   await p.evaluate(id=>N2.recognize(N2.people().find(r=>r.id===id)),ids.a);
   await open(ids.a);
   const panel=l('#n2Conversation'), disclosure=l('#n2VoluntaryDisclosure'), confess=k=>l('[data-n2-confess='+k+']').click();
   await disclosure.locator('summary').click();
   // M3.120 (7d0fdd7): each offer has its own confirmation; 提出坦白 stays disabled until it is ticked.
   const tick=k=>l('[data-m3120-offer='+k+'] [data-m3120-confirm]').check();
   assert.equal(await l('[data-n2-confess=private]').isDisabled(),true);
   assert.equal(await disclosure.evaluate(el=>el.open),true);
   assert.equal(await p.evaluate(()=>GameEngine.state.n2Conversation?.requests?.length||0),0);
   await tick('private');await confess('private');
   await tick('children');await confess('children');
   const records=await p.evaluate(()=>GameEngine.state.n2Conversation.requests.map(r=>({id:r.id,hasSnapshot:Object.hasOwn(r,'snapshot')})));
   assert.equal(records.length,2);assert.ok(records.every(r=>!r.hasSnapshot));
   assert.doesNotMatch(await panel.innerText(),/匿名交流次数：11|未公开子女人数：1/);
   assert.equal(await p.evaluate(id=>N2Conversation.respond(id,true).ok,records[0].id),false,'sender cannot accept as recipient');
   await l('#n2ConversationClose').click();await select(ids.c);
   assert.equal(await p.evaluate(id=>N2Conversation.respond(id,true).ok,records[0].id),false,'other resident cannot accept');
   await select(ids.a);
   await p.evaluate(()=>N2Conversation.mail(GameUI));
   const mailbox=l('#n2DisclosureMail');
   assert.doesNotMatch(await mailbox.innerText(),/匿名交流次数：11|未公开子女人数：1|绝不外泄/);
   await l('[data-n2-reply="'+records[0].id+'"][data-n2-answer=yes]').click();
   await l('[data-n2-reply="'+records[1].id+'"][data-n2-answer=no]').click();
   assert.match(await mailbox.innerText(),/匿名交流次数：11/);
   assert.doesNotMatch(await mailbox.innerText(),/未公开子女人数：1|绝不外泄/);
   await l('#n2DisclosureClose').click();await open(ids.b);await disclosure.locator('summary').click();
   assert.match(await panel.innerText(),/匿名交流次数：11/);
   assert.doesNotMatch(await panel.innerText(),/未公开子女人数：1|绝不外泄/);
   await l('#n2ConversationClose').click();await select(ids.b);
   await p.evaluate(()=>N2Conversation.mail(GameUI));
   assert.doesNotMatch(await mailbox.innerText(),/匿名交流次数：11/,'sent offer does not become an incoming disclosure');
   await l('#n2DisclosureClose').click();await select(ids.a);
   await p.evaluate(id=>{GameEngine.state.anonymousCounts[id]=77;GameEngine.saveGame();},ids.b);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   await open(ids.b);await disclosure.locator('summary').click();
   assert.match(await panel.innerText(),/匿名交流次数：11/);assert.doesNotMatch(await panel.innerText(),/匿名交流次数：77/);
   console.log('PASS N2 voluntary confession: own data, no early snapshot, recipient accept/decline, isolation, reload',width,height);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
