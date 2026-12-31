const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8972');
   const f=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);
    CountyChronicle.sandboxStory(e,'family');
    const married=s.marriages[0];
    for(const x of [married.male,married.female])Object.assign(x,{age:30,anonymousPreference:true});
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),{
      name,age:28,gender,status:'single',marital:'未婚',isUnmarriedPregnant:false,orientation:'hetero',needsParentConfirm:false});
    const man=mk('匿名茶客','M'),woman=mk('匿名书友','F'),extra=mk('露台访客','F');
    s.members.push(man,woman,extra);e.saveGame();GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
    const stored=JSON.stringify(Object.entries(localStorage).sort());
    return {man:man.id,woman:woman.id,extra:extra.id,married:married.id,spouse:married.male.id,spouseName:married.male.name,stored};
   });
   const select=p.locator('[data-anonymous-person]');
   const choose=async ids=>{for(let i=0;i<ids.length;i++)await select.nth(i).selectOption(ids[i]);};
   await choose([f.man,f.woman,f.spouse,f.extra]);
   const venue=p.locator('#anonymousVenueSelect'),stage=p.locator('#anonymousVenueMap'),actor=id=>p.locator(`[data-anonymous-scene-person="${id}"]`);
   assert.equal(await stage.locator('canvas').count(),4);
   assert.equal(await actor(f.man).locator('canvas').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((v,i)=>i%4===3&&v>0)),true);
   const layouts=[];
   for(const id of ['chinese_room','western_room','tent_camp','cabin']){
    await venue.selectOption(id);
    layouts.push(await stage.locator('.anonymous-venue-tile').evaluateAll(els=>els.map(el=>el.className).join('|')));
    assert.equal(await stage.getAttribute('data-venue'),id);
   }
   assert.equal(new Set(layouts).size,4);
   await actor(f.man).click();await actor(f.woman).click();await p.locator('#anonymousEncounterSwitch').click();
   assert.match(await p.locator('#anonymousVenueIdentity').textContent(),/当前扮演：匿名书友 · 对话对象：匿名茶客/);
   const act=key=>p.locator(`[data-anonymous-scene-action="${key}"]`);
   const log=p.locator('#anonymousVenueDialogue');
   const score=p.locator('#anonymousVenueRapport progress');
   assert.equal(await score.getAttribute('value'),'0');
   // M3.129 (9ee3c68) removed the rapport-100 gate: the friend invitation is available at once.
   assert.equal(await act('friend').isDisabled(),false);
   await act('place').click();
   const first=await log.locator('li').last().textContent();
   await act('place').click();
   assert.notEqual(await log.locator('li').last().textContent(),first);
   assert.equal(await score.getAttribute('value'),'48');
   await act('swap').click();
   assert.match(await p.locator('#anonymousVenueIdentity').textContent(),/当前扮演：匿名茶客/);
   assert.equal(await score.getAttribute('value'),'48');
   await act('greeting').click();await act('boundaries').click();await act('story').click();
   assert.equal(await score.getAttribute('value'),'100');
   assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),f.stored);
   await act('friend').click();
   assert.match(await p.locator('#anonymousVenueNotice').textContent(),/匿名书友已加入双方的朋友台账|匿名茶客已加入双方的朋友台账/);
   assert.equal(await p.evaluate(f=>GameEngine.state.friends.some(x=>[x.male.id,x.female.id].includes(f.man)&&[x.male.id,x.female.id].includes(f.woman)),f),true);
   await p.locator('[data-msub=anonymous]').click();
   await select.nth(3).selectOption('');await select.nth(1).selectOption('');
   await actor(f.man).click();await actor(f.spouse).click();await p.locator('#anonymousEncounterBack').click();
   assert.equal(await score.getAttribute('value'),'0');
   for(const id of ['greeting','place','story','boundaries'])await act(id).click();
   assert.equal(await score.getAttribute('value'),'100');
   await act('friend').click();
   // M3.129: a friend made with a married person is an ordinary friend record; the marriage is untouched.
   assert.match(await p.locator('#anonymousVenueNotice').textContent(),/原有关系不变/);
   const pure=await p.evaluate(f=>{
    const e=GameEngine,s=e.state,row=s.friends.find(x=>[x.male.id,x.female.id].includes(f.man)&&[x.male.id,x.female.id].includes(f.spouse));
    return {ordinary:Boolean(row),platonic:(s.platonicFriends||[]).length,married:s.marriages.some(m=>m.id===f.married),desktop:s.friends.length};
   },f);
   assert.deepEqual(pure,{ordinary:true,platonic:0,married:true,desktop:2});
   assert.equal(await p.locator('#pane-manage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('[data-msub=friends]').click();
   // v84/M3.129: anonymous friendships are listed as ordinary friend cards, not separate pending (platonic) cards.
   assert.equal(await p.locator('[data-platonic-friend]').count(),0);
   const pending=p.locator('.friend-ledger-card').filter({hasText:f.spouseName});
   assert.equal(await pending.count(),1);
   assert.match(await pending.innerText(),/匿名茶客/);
   for(const card of await p.locator('.friend-ledger-card').all()){
    const sameRow=async (left,right)=>{
      const a=await card.locator(left).boundingBox(),b=await card.locator(right).boundingBox();
      assert.ok(a&&b&&Math.abs(a.y-b.y)<1&&a.x<b.x,`${left} and ${right} align`);
    };
    await sameRow('.score-row:first-child','.score-row:last-child');
    await sameRow('[data-friend-to-dating]','[data-friend-to-marry]');
    assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'friend card does not overflow');
    for(const button of await card.locator('.dating-actions button').all())
     assert.ok((await button.boundingBox()).height>=44,'aligned buttons remain easy to tap');
   }

   assert.match(await pending.locator('.friend-progression-reasons').innerText(),/有一方已有正式交往或婚姻[\s\S]*≥ 50.*≥ 72/);
   assert.equal(await pending.locator('[data-friend-to-dating]').isDisabled(),true);
   assert.equal(await pending.locator('[data-friend-to-marry]').isDisabled(),true);
   assert.equal(await pending.locator('[data-friend-chat]').isEnabled(),true);
   for(const card of [pending,p.locator('.friend-ledger-card').filter({hasNotText:f.spouseName}).first()]){
    await card.locator('[data-friend-profile]').first().click();
    assert.equal(await p.locator('#modalOverlay').isVisible(),true);
    await p.evaluate(()=>GameUI.closeModal());
   }

   const beforeContact=await p.evaluate(()=>JSON.stringify(GameEngine.state.marriages));
   const familiarity=()=>p.evaluate(f=>GameEngine.state.friends.find(x=>[x.male.id,x.female.id].includes(f.spouse)).familiarity,f);
   const startFamiliarity=await familiarity();
   await pending.locator('[data-friend-chat]').click();
   const chatted=await familiarity();
   assert.ok(chatted>=startFamiliarity+8&&chatted<=startFamiliarity+14,`chat raises familiarity (${startFamiliarity} → ${chatted})`);
   assert.match(await pending.locator('.friend-progression-reasons').innerText(),new RegExp('当前 '+chatted));
   assert.equal(await p.evaluate(()=>JSON.stringify(GameEngine.state.marriages)),beforeContact);
   await p.evaluate(()=>{GameEngine.state.money=40;GameUI.renderManage();});
   await pending.locator('[data-ledger-care]').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.money),10);
   assert.equal(await p.evaluate(()=>JSON.stringify(GameEngine.state.marriages)),beforeContact);

   await p.reload();
   await p.locator('[data-tab=manage]').click();await p.locator('[data-msub=friends]').click();
   assert.equal(await p.locator('.friend-ledger-card').filter({hasText:f.spouseName}).count(),1);
   const old=await p.evaluate(()=>{
    const e=GameEngine,s=e.state,make=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
      {name,gender,age:28,orientation:'hetero',status:'single',needsParentConfirm:false,anonymousFriendPreference:true});
    const a=make('旧存档朋友甲','M'),b=make('旧存档朋友乙','F'),c=make('亲属记录甲','M'),d=make('亲属记录乙','F'),k=make('共同家长','F');
    const refuser=Object.assign(make('不愿登记','M'),{anonymousFriendPreference:false}), another=make('待联络乙','F');
    s.members.push(a,b,c,d,refuser,another);
    (s.independentChildren ||= []).push(...[c,d].map(person=>({key:'test-kin-'+person.id,person,parents:[{id:k.id,name:k.name}],registered:true})));
    (s.platonicFriends ||= []).push({ids:[a.id,b.id],familiarity:66,compatibility:67},{ids:[b.id,a.id]},{ids:[c.id,d.id]},{ids:[refuser.id,another.id]});
    e.saveGame();GameUI.renderManage();
    return {ids:[a.id,b.id],kin:[c.id,d.id],refused:[refuser.id,another.id]};
   });
   for(let attempt=0;attempt<2;attempt++){
    assert.equal(await p.locator('[data-platonic-promote]').count(),0);
    const migrated=await p.evaluate(o=>{
     const s=GameEngine.state, match=(r,ids)=>ids.every(id=>[r.male?.id,r.female?.id].includes(id));
     const rows=s.friends.filter(r=>match(r,o.ids));
     return {count:rows.length,familiarity:rows[0]?.familiarity,compatibility:rows[0]?.compatibility,hasTag:rows.some(r=>r.source||r.anonymous),kin:s.friends.some(r=>match(r,o.kin)),
        refused:s.friends.some(r=>match(r,o.refused)),linked:s.platonicFriends.filter(r=>r.ids.some(id=>o.ids.includes(id))).length};
    },old);
    assert.deepEqual(migrated,{count:1,familiarity:66,compatibility:67,hasTag:false,kin:false,refused:false,linked:0});
    if(!attempt){await p.reload();await p.locator('[data-tab=manage]').click();await p.locator('[data-msub=friends]').click();}
   }

   const progress=await p.evaluate(ids=>{
    const e=GameEngine,s=e.state,r=s.friends.find(r=>ids.every(id=>[r.male.id,r.female.id].includes(id)));
    r.familiarity=65;
    const d=e.promoteFriendToDating(r.id);
    if(!d.ok)return {dating:false,msg:d.msg};
    d.dating.affection=82;d.dating.dates=3;
    const m=e.promoteDatingToMarriage(d.dating.id);
    return {dating:d.ok,married:m.ok,msg:m.msg};
   },old.ids);
   assert.ok(progress.dating&&progress.married,progress.msg);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${width}×${height}: layouts, street sprites, dialogue, score, ordinary and platonic friendship, dating and marriage`);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
