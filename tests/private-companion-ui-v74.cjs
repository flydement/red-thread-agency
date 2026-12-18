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
   assert.equal(await p.locator('#gameVersion').textContent(),'v'+new URLSearchParams(build.split('?')[1]).get('v'));
   const desk=p.locator('#privateCompanionDesk');
   assert.equal(await desk.count(),1);
   assert.equal(await p.locator('#pcTarget').locator(`option[value="${f.partner}"]`).count(),0);
   await p.locator('#pcTarget').selectOption(f.other);
   await p.locator('#pcConfirm').check();
   assert.equal(await p.locator('#pcStart').isDisabled(),true);
   const topic=p.locator('[data-pc-social=topic][data-pc-key=reconcile]');
   for(let n=0;n<6;n++)await topic.click();
   assert.match(await p.locator('#pcSocialStatus').textContent(),/好感 60\/100 · 普通聊天 6 次 · 礼物 0 次/);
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
   await p.locator('[data-pc-action=topic][data-pc-key=listen]').click();
   await p.locator('[data-pc-action=gift][data-pc-key=tea]').click();
   assert.match(await p.locator('#pcActive').innerText(),/私密沟通 0 次/);
   assert.match(await p.locator('#pcHistory').innerText(),/累计私密沟通：0 次/);
   assert.equal(await p.locator('.pc-history').count(),0);
   await p.locator('#pcIntimate').click();
   let decisions=p.locator('[data-pc-intimate-person]');
   await decisions.first().click();
   assert.equal(await decisions.first().isDisabled(),true);
   await p.locator('#pcIntimateCancel').click();
   assert.match(await p.locator('#pcHistory').innerText(),/累计私密沟通：0 次/);
   await p.locator('#pcIntimate').click();
   decisions=p.locator('[data-pc-intimate-person]');
   await decisions.first().click();
   await decisions.last().click();
   assert.match(await p.locator('#pcHistory').innerText(),/累计私密沟通：1 次/);
   assert.equal(await p.locator('#pcIntimate').isDisabled(),true);
   assert.equal(await p.locator('#pcIntimate').textContent(),'今日已记录');
   await p.reload();
   await p.evaluate(f=>{
    const s=GameEngine.state;
    GameUI.showPrivateCompanionDesk({actorId:f.other,threadId:s.privateCompanionThreads[0].id});
   },f);
   assert.equal(await p.locator('#pcIntimate').isDisabled(),true);
   assert.equal(await p.locator('#modalOverlay').isVisible(),false);
   assert.equal(await p.evaluate(()=>Object.hasOwn(GameEngine.state.privateCompanionThreads[0],'history')),false);
   const orig=await p.evaluate(f=>{
    const e=GameEngine,s=e.state,m=s.marriages.find(x=>x.id===f.mid);
    return {satisfaction:m.satisfaction,money:s.money,own:m.male.intimacyStatus,old:s.members.find(x=>x.id===f.other).intimacyStatus};
   },f);
   assert.deepEqual(orig,{satisfaction:f.satisfaction,money:475,own:'none',old:'none'});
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
   assert.equal(first,'none');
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
   assert.equal(await p.locator('#pcAwkward').isEnabled(),true);
   await p.locator('#pcAwkward').click();
   assert.match(await p.locator('#pcNotice').textContent(),/76 降至 38/);
   assert.equal(await p.locator('#pcAwkward').isDisabled(),true);
   await p.reload();
   assert.equal(await p.evaluate(()=>GameEngine.state.dating.find(d=>d.id==='dates_awkward_fixture').affection),38);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${width}×${height} social threshold, mail, private interaction, separate partner daily, confirmations and one-time awkward penalty`);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
