'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8131/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state?.members?.length&&window.GameUI?.world);
   const setup=await p.evaluate(()=>{
    const e=GameEngine,ui=GameUI,a=e.state.members.find(N2.playable),b=e.state.members.find(q=>q.id!==a.id&&N2.playable(q));
    b.n2RelationshipPreference=false;
    const more=Array.from({length:4},(_,i)=>({...e.instantiateCharacter({...a,id:'qa_extra_'+i,age:30+i,gender:i%2?'F':'M',name:'测试成员'+i},true),status:'single',orientation:'hetero'}));
    e.state.members.push(...more);
    ui.closeModal();N2.select(ui,a.id);N2Relations.open(ui,b);
    return {a:a.id,b:b.id,aName:a.name,bName:b.name,initial:e.state.friends.length,before:e.state.members.length};
   });
   assert.equal(await p.locator('#n2QuickAddFriend').isEnabled(),true);
   await p.locator('#n2QuickAddFriend').click();
   assert.match(await p.locator('#n2RelativeFeedback').innerText(),/已成为朋友/);
   assert.equal(await p.locator('[data-n2-relative=dating]').isDisabled(),true);
   assert.equal(await p.locator('[data-n2-relative=friend_wedding]').isDisabled(),true);
   const beforeReload=await p.evaluate(({a,b})=>{
    const e=GameEngine, row=e.findOrdinaryFriend(a,b);
    const blocked=e.promoteFriendToDating(row.id,{personalActorId:a});
    const repeat=e.addPersonalFriend(b), own=e.addPersonalFriend(a), invalid=e.addPersonalFriend('bad');
    N2.save();return {friend:row.id,count:e.state.friends.length,members:e.state.members.length,fam:row.familiarity,repeat:repeat.ok,own:own.ok,invalid:invalid.ok,blocked:blocked.ok};
   },setup);
   assert.equal(beforeReload.count,setup.initial+1);assert.equal(beforeReload.fam,0);
   assert.equal(beforeReload.members,setup.before);
   for(const k of ['repeat','own','invalid','blocked'])assert.equal(beforeReload[k],false,k);
   await p.reload({waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state?.members?.length&&window.GameUI?.world);
   await p.evaluate(({a,b})=>{
    GameUI.closeModal();N2.select(GameUI,b);
    GameUI.manageSubTab='friends';GameUI.setTab('manage');
   },setup);
   const shared=p.locator('[data-friend-card="'+beforeReload.friend+'"]');
   assert.equal(await shared.count(),1);
   assert.match(await shared.innerText(),new RegExp(setup.aName));
   assert.match(await shared.innerText(),new RegExp(setup.bName));
   assert.equal(await shared.locator('[data-n2-fdating]').isDisabled(),true);
   const flow=await p.evaluate(({a,b,friend})=>{
    const e=GameEngine, ui=GameUI, s=e.state,byId=id=>N2.lookup(id);
    const row=e.findOrdinaryFriend(a,b); row.familiarity=90;
    const beforeChoice=e.friendProgressionReason(row);
    byId(b).n2RelationshipPreference=true;
    for(const copies of [FamilyLife.roster(e).get(a),FamilyLife.roster(e).get(b)])
      for(const person of copies)person.n2RelationshipPreference=true;
    const someone=s.members.find(p=>p.id!==a&&p.id!==b&&N2.playable(p));
    N2.select(ui,a);const more=e.addPersonalFriend(someone.id), count1=s.friends.length;
    const entries=s.sceneCandidates.station||[], guest=entries.find(p=>N2.playable(p)&&!N2.lookup(p.id));
    if(guest){s.currentScene='station';N2Talk.guest(ui,guest.id);}
    return {beforeChoice,more:more.ok,count1,guest:guest?.id,friendsAfter:count1,next:row.id};
   },{...setup,friend:beforeReload.friend});
   assert.match(flow.beforeChoice,/不愿推进/);assert.equal(flow.more,true);assert.equal(flow.count1,setup.initial+2);
   if(flow.guest){
    assert.equal(await p.locator('#n2AddFriendGuest').isEnabled(),true);
    await p.locator('#n2AddFriendGuest').click();
    assert.equal(await p.evaluate(({id,guest})=>GameEngine.isFriendPair(id,guest),{id:setup.a,guest:flow.guest}),true);
   }
   const ancillary=await p.evaluate(({a,b})=>{
    const e=GameEngine, s=e.state, n=()=>s.friends.length;
    const others=s.members.filter(p=>p.id!==a&&p.id!==b&&N2.playable(p)).slice(0,2);
    others[1].anonymousFriendPreference=false;
    const refused=AnonymousVenues.inviteFriend(e,others.map(p=>p.id));
    others[1].anonymousFriendPreference=true;
    const allowed=AnonymousVenues.inviteFriend(e,others.map(p=>p.id));
    const fr=e.findOrdinaryFriend(a,b);
    const members=s.members.length; const removal=e.returnFriendToRoster(fr.id);
    return {no:refused.ok,yes:allowed.ok,still:e.isFriendPair(a,b),left:s.members.length,members,removal:removal.ok};
   },setup);
   assert.equal(ancillary.no,false);assert.equal(ancillary.yes,true);assert.equal(ancillary.removal,true);
   assert.equal(ancillary.left,ancillary.members);assert.equal(ancillary.still,false);
   const broker=await p.evaluate(({a,b})=>{
    const e=GameEngine,ui=GameUI,s=e.state; N2.select(ui,'');
    const easy=id=>e.state.members.find(p=>p.id===id);
    const young=easy(a), adult=easy(b), other=easy('qa_extra_3');
    s.selectedMaleId=a;const found=e.addFriendPair(a,b);const friend=found.friend;
    const bothAdults=e.getMatchboardPools(true).singles.map(p=>p.id);
    const pairs=e.getMatchboardPools(true).rightCandidatesFor(young).map(p=>p.id);
    const adultDirect=e.startDating(a,b).ok;
    const loneMatchAllowed=!e.matchboardFriendRestriction(a,other.id);
    young.age=17;
    const minor=e.getMatchboardPools(true).singles.map(p=>p.id);
    const mBlock=e.matchboardFriendRestriction(b,other.id);
    young.age=18;
    const aged=e.getMatchboardPools(true).singles.map(p=>p.id);
    const rejoined=!e.matchboardFriendRestriction(b,other.id);
    const sameStill=e.matchboardFriendRestriction(b,a);
    const backup={...s},legacyGood={...young,id:'qa_legacy_registered',status:'friend',greeted:true,paidRegFee:99},
      legacyUnknown={...young,id:'qa_legacy_unknown',status:'friend',greeted:false,paidRegFee:undefined},
      legacyDead={...legacyGood,id:'qa_legacy_dead',dead:true};
    s.friends.push({id:'old_good',male:legacyGood,female:legacyUnknown},{id:'old_dead',male:legacyDead,female:legacyUnknown});
    const known=legacyGood.age;s.legacyFriendApplications129=false;e.restoreLegacyFriendApplications129();e.restoreLegacyFriendApplications129();
    const legacy=[s.members.filter(p=>p.id===legacyGood.id).length,easy(legacyGood.id)?.age,Boolean(easy(legacyUnknown.id)),Boolean(easy(legacyDead.id))];
    return {friend:friend.id,bothAdults,pairs,adultDirect,loneMatchAllowed,minor,mBlock,aged,rejoined,sameStill,known,legacy};
   },setup);
   assert.ok(broker.bothAdults.includes(setup.a)&&broker.bothAdults.includes(setup.b));
   assert.ok(!broker.pairs.includes(setup.b)&&broker.pairs.includes('qa_extra_3'));
   assert.equal(broker.adultDirect,false);assert.equal(broker.loneMatchAllowed,true);
   assert.ok(!broker.minor.includes(setup.a)&&!broker.minor.includes(setup.b));
   assert.match(broker.mBlock,/未成年人/);assert.ok(broker.aged.includes(setup.a)&&broker.aged.includes(setup.b));
   assert.equal(broker.rejoined,true);assert.match(broker.sameStill,/已是朋友/);
   assert.deepEqual(broker.legacy,[1,broker.known,false,false]);
   console.log(width,height,'PASS existing registration, symmetric persisted record, no prerequisites, actual UI pathways, private refusal and progression independent');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
