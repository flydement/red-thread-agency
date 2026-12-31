const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,1280]){
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:width===320});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'couple');c.sandboxStory(e,'family');
    const d=e.state.dating[0], m=e.state.marriages[0], day=e.state.day;
    e.state.talkPoints=0;e.state.money=10000;
    // Even imported legacy flags never cap an interaction.
    const sceneId=Object.keys(GAME_CONFIG.SCENES).find(id=>GAME_CONFIG.SCENES[id].keyNpc);
    const sc=e.state.scenes[sceneId];sc.favoredToday=true;sc.giftedThisWeek=true;sc.familiarity=0;
    const repeat=(fn,label)=>{for(let i=0;i<3;i++){const r=fn();if(!r.ok)throw Error(label+': '+r.msg);}};
    repeat(()=>e.interactKeyNpc(sceneId,'favor'),'NPC favor');
    repeat(()=>e.interactKeyNpc(sceneId,'gift'),'NPC gift');
    if(sc.familiarity!==48)throw Error('repeat rewards wrong');
    const friend={id:'repeat_friend',male:{...d.male},female:{...d.female},familiarity:30,lastChatDay:day};
    e.state.friends.push(friend);
    repeat(()=>e.chatFriendPair(friend.id),'friend chat');
    d.lastChatDay=day;d.lastDateDay=day;
    repeat(()=>e.chatDatingCouple(d.id),'dating chat');
    const dates=d.dates;e.state.money=1000;
    repeat(()=>e.dateDatingCouple(d.id),'paid dates');
    // Weekly goals can still reward once only; one extra date makes the surviving balance definitive.
    const cash=e.state.money;
    if(d.dates!==dates+3||!e.dateDatingCouple(d.id).ok||e.state.money!==cash-60)throw Error('paid date did not charge correctly');
    e.state.money=59;
    if(e.dateDatingCouple(d.id).ok||e.state.money!==59)throw Error('price gate lost');
    e.state.money=10000;
    repeat(()=>e.chatWithMarriedSpouse(m.id,'male'),'married chat');
    m.male.orientation='hetero';
    const candidate=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
    Object.assign(candidate,{age:29,orientation:'hetero',status:'single',needsParentConfirm:false});
    e.state.members.push(candidate);
    if(h.inviteSecret(e,m.id,'male',candidate.id,'match',()=>.999).ok)throw Error('refusal branch did not refuse');
    const r=h.inviteSecret(e,m.id,'male',candidate.id,'match',()=>0);
    if(!r.ok)throw Error(r.msg);
    r.row.person.deskCommunityPreference=true;
    r.row.person.deskCoolingPreference=true;
    repeat(()=>h.recruitSecretCandidates(e,m.id,'male'),'community roster');
    GameUI.manageSubTab='dating';GameUI.setTab('manage');
    return {day,dating:d.id,row:r.row.id};
   });
   const date=p.locator(`[data-dating-date="${f.dating}"]`);
   await date.click();await date.click();
   assert.equal(await date.isDisabled(),false);
   await p.evaluate(id=>GameUI.openRelationshipCase(id),f.row);
   // The 「不限次数」 note was dropped from the case header; repeating the interaction below still proves it.
   await p.locator('#officeInteraction').selectOption('community');
   await p.locator('#officeExtra').click();await p.locator('#officeExtra').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/耐心 \+6/);
   await p.locator('#officeInteraction').selectOption('cooling');
   await p.locator('#officeExtra').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/暂停推进七天/);
   const blocked=await p.evaluate(id=>HouseholdRelations.deskAction(GameEngine,id,'disclose'),f.row);
   assert.equal(blocked.ok,false);assert.match(blocked.msg,/冷静期/);
   assert.deepEqual(await p.evaluate(()=>[GameEngine.state.day,GameEngine.state.talkPoints]),[f.day,0]);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'same-day actions, zero points, costs, refusal, and cooldown consent');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
