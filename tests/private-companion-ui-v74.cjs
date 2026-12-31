const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8976');
   const f=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=s.marriages[0];
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
      {name,gender,age:28,status:'single',marital:'未婚',isUnmarriedPregnant:false,trust:70,intimacyStatus:'none',intimacyConfirmed:false});
    Object.assign(m.male,{name:'测试发件人',age:30,intimacyStatus:'none',intimacyConfirmed:false});
    Object.assign(m.female,{name:'测试现任',age:30,intimacyStatus:'none',intimacyConfirmed:false});
    const other=mk('台账陌生人','F');s.members.push(other);s.money=500;e.saveGame();
    GameUI.showPrivateCompanionDesk({actorId:m.male.id});
    return {actor:m.male.id,partner:m.female.id,other:other.id,mid:m.id,satisfaction:m.satisfaction};
   });
   const build=await p.locator('script[src^="js/main.js?"]').getAttribute('src');
   assert.equal(await p.locator('#gameVersion').textContent(),new URLSearchParams(build.split('?')[1]).get('v').toUpperCase()+' 预览');
   const desk=p.locator('#privateCompanionDesk');
   assert.equal(await desk.count(),1);
   assert.match(await p.locator('#pcActorMarital').textContent(),/婚姻状态：已婚/);
   assert.match(await p.locator('#pcActor option:checked').textContent(),/已婚/);
   await p.locator('#pcActor').selectOption(f.other);
   assert.match(await p.locator('#pcActorMarital').textContent(),/婚姻状态：未婚/);
   await p.locator('#pcActor').selectOption(f.actor);
   assert.equal(await p.locator('#pcTarget').locator(`option[value="${f.partner}"]`).count(),0);
   await p.locator('#pcTarget').selectOption(f.other);
   await p.locator('#pcConfirm').check();
   assert.equal(await p.locator('#pcStart').isDisabled(),true);
   const topic=p.locator('[data-pc-social=topic][data-pc-key=reconcile]');
   assert.equal(await topic.isVisible(),false);
   await p.locator('[data-pc-fold=social-topic]>summary').click();
   for(let n=0;n<6;n++)await topic.click();
   assert.equal(await p.locator('[data-pc-fold=social-gift]').evaluate(el=>el.open),false);
   // M3.138 (386c566) split the status line into separate chips (好感 / 普通聊天 / 礼物) without the · separators.
   assert.match((await p.locator('#pcSocialStatus').textContent()).replace(/\s+/g,' '),/好感 60\/100 ?普通聊天 6 次 ?礼物 0 次/);
   assert.equal(await p.locator('#pcStart').isDisabled(),true);
   await p.locator('#pcConfirm').check();
   assert.equal(await p.locator('#pcStart').isEnabled(),true);
   await p.locator('#pcMail').click();
   assert.match(await p.locator('#pcNotice').textContent(),/邀请|寄出/);
   assert.equal(await p.evaluate(()=>GameEngine.state.privateCompanionThreads?.length||0),0);
   await p.locator('[data-msub=inbox]').click();
   await p.locator('[data-county-filter=private-companion]').click();
   assert.match(await p.locator('#pcMailInbox').innerText(),/台账陌生人/);
   await p.locator('[data-pc-mail-action=accept]').click();
   assert.match(await p.locator('#pcActive').innerText(),/私密沟通 0 次/);
   const candidates=p.locator('#pcCandidates');
   const saved=p.locator('.pc-list');
   async function assertRosterGap(){
    const a=await candidates.boundingBox(),b=await saved.boundingBox(),c=await p.locator('#pcActive').boundingBox();
    assert.ok(b.y-(a.y+a.height)>=0 && b.y-(a.y+a.height)<=12, 'rosters stay adjacent with interaction open');
    assert.ok(c.y>=b.y+b.height, 'active controls follow both rosters');
   }
   await assertRosterGap();
   await candidates.locator('summary').click();
   await assertRosterGap();
   await candidates.locator('summary').click();
   const threadCard=p.locator('[data-pc-thread-row]').first();
   assert.equal(await threadCard.locator('.avatar-thumb').count(),2);
   const [firstAvatar,secondAvatar]=await threadCard.locator('.avatar-thumb').evaluateAll(els=>els.map(e=>({x:e.getBoundingClientRect().x,width:e.getBoundingClientRect().width})));
   assert.ok(secondAvatar.x-firstAvatar.x-firstAvatar.width<145,'paired avatars stay grouped');
   assert.ok((await threadCard.locator('[data-pc-thread]').boundingBox()).height>=44,'touch target remains usable');
   assert.match(await threadCard.innerText(),/测试发件人.*台账陌生人/s);
   assert.match(await threadCard.innerText(),/今日可记录/);
   assert.match(await threadCard.locator('.pc-thread-count').innerText(),/累计私密沟通.*0.*次/s);
   const prior=await p.evaluate(()=>JSON.stringify(GameEngine.state.privateCompanionThreads));
   for(const [id,name] of [[f.actor,'测试发件人'],[f.other,'台账陌生人']]){
    const profile=threadCard.locator(`[data-pc-profile="${id}"]`);
    assert.ok((await profile.boundingBox()).height>=44,'avatar tap target');
    await profile.locator('.avatar-thumb').click();
    assert.equal(await p.locator('#modalOverlay').isVisible(),true);
    assert.match(await p.locator('#modalSheet').innerText(),new RegExp(name));
    assert.equal(await p.locator('#pcIntimateDialog').count(),0);
    await p.getByRole('button',{name:'返回私密伴侣台账'}).click();
    assert.equal(await p.locator('#modalOverlay').isVisible(),false);
    assert.equal(await profile.evaluate(el=>document.activeElement===el),true);
   }
   assert.equal(await p.evaluate(()=>JSON.stringify(GameEngine.state.privateCompanionThreads)),prior);

   // A5.166 KPI strip reuses data-pc-list-mode; [aria-pressed] selects the filter chips.
   await p.locator('[data-pc-list-mode=done][aria-pressed]').click();
   assert.equal(await p.locator('[data-pc-thread-row]').count(),0);
   await p.locator('[data-pc-list-mode=ready][aria-pressed]').click();
   assert.equal(await p.locator('[data-pc-thread-row]').count(),1);
   await threadCard.locator('[data-pc-thread]').click();
   const fold=key=>p.locator(`[data-pc-fold=${key}]`);
   for(const key of ['action-topic','action-gift','intimate'])assert.equal(await fold(key).evaluate(el=>el.open),false);
   await p.locator('#pcActive>summary').click();
   assert.equal(await fold('action-topic').isVisible(),false);
   await p.locator('#pcActive>summary').click();
   await fold('action-topic').locator('summary').click();
   await p.locator('[data-pc-action=topic][data-pc-key=listen]').click();
   assert.match(await fold('action-topic').locator('[role=status]').innerText(),/认真听彼此说/);
   assert.equal(await fold('action-topic').evaluate(el=>el.open),true);
   await fold('action-topic').locator('summary').click();
   await fold('action-gift').locator('summary').click();
   await p.locator('[data-pc-action=gift][data-pc-key=tea]').click();
   assert.match(await p.locator('#pcActive').innerText(),/私密沟通 0 次/);
   assert.match(await p.locator('#pcHistory').innerText(),/累计 0 次/);
   assert.equal(await p.locator('.pc-history').count(),0);
   await fold('intimate').locator('summary').click();
   await p.locator('#pcIntimate').click();
   let decisions=p.locator('[data-pc-intimate-person]');
   await decisions.first().click();
   assert.equal(await decisions.first().isDisabled(),true);
   await p.locator('#pcIntimateCancel').click();
   assert.match(await p.locator('#pcHistory').innerText(),/累计 0 次/);
   await p.locator('#pcIntimate').click();
   decisions=p.locator('[data-pc-intimate-person]');
   await decisions.first().click();
   await decisions.last().click();
   assert.match(await p.locator('#pcHistory').innerText(),/累计 1 次/);
   assert.equal(await p.locator('#pcIntimate').isEnabled(),true);
   assert.equal(await p.locator('#pcIntimate').textContent(),'再次私密沟通');
   // M3.75 (ef52ebd): repeat private interactions on the same day are allowed with fresh consent and energy,
   // so the thread stays under 今日可记录 after being recorded once.
   assert.equal(await p.locator('[data-pc-thread-row]').count(),1);
   await p.locator('[data-pc-list-mode=done][aria-pressed]').click();
   assert.match(await threadCard.innerText(),/今日已记录/);
   assert.match(await threadCard.locator('.pc-thread-count').innerText(),/累计私密沟通.*1.*次/s);
   assert.equal(await p.locator('#pane-manage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload();
   await p.evaluate(f=>{
    const s=GameEngine.state;
    GameUI.showPrivateCompanionDesk({actorId:f.other,threadId:s.privateCompanionThreads[0].id});
   },f);
   assert.equal(await p.locator('#pcIntimate').isEnabled(),true);
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   await fold('intimate').locator('summary').click();
   await p.locator('#pcIntimate').click();
   await decisions.last().click();
   await decisions.first().click();
   // M3.75: a same-day repeat with fresh consent from both sides counts again.
   assert.match(await fold('intimate').locator('[role=status]').textContent(),/记 1 次（累计 2 次）/);
   assert.match(await p.locator('#pcHistory').innerText(),/累计 2 次/);
   await p.evaluate(()=>{GameEngine.state.day++;GameEngine.saveGame();});
   await p.reload();
   await p.evaluate(f=>GameUI.showPrivateCompanionDesk({actorId:f.other,threadId:GameEngine.state.privateCompanionThreads[0].id}),f);
   assert.equal(await p.locator('#pcIntimate').textContent(),'私密沟通');
   await fold('intimate').locator('summary').click();
   await p.locator('#pcIntimate').click();
   await decisions.first().click();
   await decisions.last().click();
   assert.match(await p.locator('#pcHistory').innerText(),/累计 3 次/);
   assert.equal(await p.evaluate(()=>Object.hasOwn(GameEngine.state.privateCompanionThreads[0],'history')),false);
   const orig=await p.evaluate(f=>{
    const e=GameEngine,s=e.state,m=s.marriages.find(x=>x.id===f.mid);
    return {satisfaction:m.satisfaction,money:s.money,own:m.male.intimacyStatus,old:s.members.find(x=>x.id===f.other).intimacyStatus};
   },f);
   assert.deepEqual(orig,{satisfaction:f.satisfaction,money:475,own:'experienced',old:'experienced'});
   await p.evaluate(f=>{const m=GameEngine.state.marriages.find(x=>x.id===f.mid);GameUI.openCharacterProfileModal(m.male,{isMarried:true,marriageId:m.id,role:'male'});},f);
   await p.locator('#profilePrivateHistory summary').click();
   const daily=p.locator('#profileDailyPartner');
   assert.match(await daily.innerText(),/现任伴侣沟通 · 测试现任/);
   await p.locator('#profileDailyConfirm').check();
   await p.locator('[data-profile-daily-topic=checkin]').click();
   assert.match(await daily.innerText(),/今日已沟通/);
   assert.equal(await daily.locator('[data-profile-daily-topic]').count(),0);
   await daily.locator(`[data-profile-daily-person="${f.actor}"]`).click();
   assert.match(await p.locator('#profileDailyFeedback').textContent(),/另一方仍可拒绝/);
   const first=await p.evaluate(f=>GameEngine.state.marriages.find(m=>m.id===f.mid).male.intimacyStatus,f);
   assert.equal(first,'experienced');
   await daily.locator(`[data-profile-daily-person="${f.partner}"]`).click();
   assert.match(await p.locator('#profileDailyFeedback').textContent(),/双方已分别同意/);
   const isolated=await p.evaluate(f=>{
    const m=GameEngine.state.marriages.find(m=>m.id===f.mid);
    return {statuses:[m.male.intimacyStatus,m.female.intimacyStatus],chats:GameEngine.state.privateCompanionThreads[0].chatCount,satisfaction:m.satisfaction};
   },f);
   assert.deepEqual(isolated,{statuses:['experienced','experienced'],chats:1,satisfaction:f.satisfaction+4});
   await p.locator('#btnCloseProfile').click();
   await p.evaluate(f=>{
    const e=GameEngine;e.state.day++;
    const m=e.state.marriages.find(m=>m.id===f.mid);
    GameUI.openCharacterProfileModal(m.male,{isMarried:true,marriageId:m.id,role:'male',keepDailyProfile:true});
   },f);
   assert.equal(await p.locator('#profileDailyConfirm').count(),1);
   await p.locator('#btnCloseProfile').click();
   await p.evaluate(f=>{
    const s=GameEngine.state,m=s.marriages.find(m=>m.id===f.mid),other=s.members.find(x=>x.id===f.other);
    s.marriages=s.marriages.filter(x=>x!==m);
    s.members=s.members.filter(x=>x.id!==other.id);
    s.dating.push({id:'dates_awkward_fixture',male:m.male,female:other,affection:76,compatibility:75});
    GameEngine.saveGame();GameUI.showPrivateCompanionDesk({actorId:f.actor,threadId:s.privateCompanionThreads[0].id});
   },f);
   // M3.143 (a61ed43) removed the one-time 'awkward' penalty: a thread with the current partner is not hidden and costs nothing.
   assert.equal(await p.locator('#pcAwkward').count(),0);
   assert.match(await p.locator('#pcActive').innerText(),/现任伴侣.*不算隐瞒/s);
   await p.reload();
   assert.equal(await p.evaluate(()=>GameEngine.state.dating.find(d=>d.id==='dates_awkward_fixture').affection),76);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${width}×${height} social threshold, mail, private interaction, separate partner daily, confirmations and no penalty for the current partner`);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
