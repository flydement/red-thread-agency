const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:8769';
(async()=>{
 const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,args:['--no-sandbox']});
 try {
  for (const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]) {
   const p = await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors = [];
   p.on('pageerror',e=>errors.push(e.message));
   if (process.env.ANONYMOUS_TEST_INJECTION) {
    // For isolated working tree only; production tests must use the real module/engine hooks.
    await p.route(/\/(?:index\.html)?$/,async route=>{
     const res = await route.fetch();
     await route.fulfill({response:res,body:(await res.text()).replace('<script src="js/engine.js','<script src="js/anonymousLedger.js"></script><script src="js/engine.js')});
    });
    await p.route(/\/js\/engine\.js\?v=\d+$/,async route=>{
     const res = await route.fetch();
     await route.fulfill({response:res,body:(await res.text()).replaceAll('window.HouseholdRelations.settleBirths(this);',
       'window.HouseholdRelations.settleBirths(this);window.AnonymousLedger.settle(this);')});
    });
   }
   await p.goto(base);
   const f = await p.evaluate(()=>{
    const e=GameEngine, c=CountyChronicle, a=AnonymousLedger;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const s=e.state,m=s.marriages[0];
    const person=(name,gender,age=28)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender}),{name,age,gender,isUnmarriedPregnant:false,status:'single',needsParentConfirm:false,anonymousPregnancyPreference:true});
    const single=person('匿名测试单身','F'),third=person('匿名测试第三者','F'),minor=person('匿名测试未成年人','F',17),
      refused=Object.assign(person('匿名测试已拒绝','M'),{anonymousPreference:false}),kin=person('匿名测试亲属','M'),
      stranger=person('匿名测试陌生男','M');
    // M3.149 (60f30a4): anonymous groups may not contain two people with a registered relationship, so the
    // husband cannot join his wife or his hidden third party; an unrelated man fills that seat in larger groups.
    Object.assign(m.female,{age:28,isUnmarriedPregnant:false,anonymousPregnancyPreference:true});Object.assign(m.male,{age:28});
    s.independentChildren=[{key:'anonymous-kin-fixture',person:kin,parents:[{id:m.female.id,name:m.female.name}],registered:true}];
    m.outsideRelations=[{id:'anonymous-fixture-third',person:third,state:'hidden',lead:'male',consent:{lead:true,partner:false,third:true},startDay:s.day,decisions:[]}];
    s.members.push(single,minor,refused,kin,stranger);
    const blank=JSON.stringify([s.anonymousCounts,s.anonymousPregnancies]);
    s.money=1;
    const denied=[
      a.begin(e,[m.male.id,single.id],'risk',{confirmedWilling:true}),
      a.begin(e,[m.male.id,single.id],'safe'),
      a.begin(e,[m.male.id,m.male.id],'safe',{confirmedWilling:true}),
      a.begin(e,[m.male.id,refused.id],'safe',{confirmedWilling:true}),
      a.begin(e,[m.male.id,minor.id],'safe',{confirmedWilling:true}),
      a.begin(e,[m.female.id,kin.id],'safe',{confirmedWilling:true}),
      a.begin(e,[m.male.id,m.female.id],'safe',{confirmedWilling:true}),
      a.begin(e,[m.male.id,third.id],'safe',{confirmedWilling:true})
    ];
    if(denied.some(x=>x.ok)||JSON.stringify([s.anonymousCounts,s.anonymousPregnancies])!==blank||s.money!==1)throw Error('failure charged or mutated');
    s.money=2000;
    e.saveGame();
    GameUI.setTab('manage');
    return {male:m.male.id,spouse:m.female.id,single:single.id,third:third.id,minor:minor.id,refused:refused.id,stranger:stranger.id};
   });
   await p.locator('[data-msub=anonymous]').click();
   const selects=p.locator('[data-anonymous-person]');
   assert.equal(await selects.count(),5);
   for(const id of [f.minor,f.refused])assert.equal(await selects.first().locator(`option[value="${id}"]`).count(),0);
   const safe=p.locator('[data-anonymous-mode=safe]'),risk=p.locator('[data-anonymous-mode=risk]');
   const fill=async ids=>{for(const [i,id] of ids.entries())await selects.nth(i).selectOption(id);};
   await fill([f.male,f.single]);
   assert.equal(await safe.isDisabled(),true);
   await p.locator('#anonymousWilling').check();
   await safe.click();
   assert.match(await p.locator('#anonymousFeedback').textContent(),/不会新增怀孕/);
   const immediate=await p.evaluate(f=>({
    money:GameEngine.state.money,
    counts:[f.male,f.single].map(id=>AnonymousLedger.countForPerson(GameEngine,id)),
    pending:GameEngine.state.anonymousPregnancies
   }),f);
   assert.equal(immediate.money,2000);assert.deepEqual(immediate.counts,[1,1]);assert.equal(immediate.pending,undefined);
   const relation = await p.evaluate(()=>{
    const s=GameEngine.state; const next=Math.random;
    window.originalAnonymousRandom=next; Math.random=()=>0;
    // N2.22 (406b817) records and locks each participant's own 性经历 after an encounter; that is personal history,
    // not a relationship change, so it is left out of the relationship snapshot.
    window.anonymousRelationSnapshot=s=>JSON.stringify([s.marriages,s.dating,s.friends],
      (k,v)=>['intimacyStatus','intimacyConfirmed','sexualHistoryLocked'].includes(k)?undefined:v);
    return window.anonymousRelationSnapshot(s);
   });
   await fill([f.male,f.spouse]);
   assert.match(await p.locator('#m3142AnonymousGroup').innerText(),/没有在册关系/);
   await fill([f.stranger,f.spouse,f.single,f.third]);
   await p.locator('#anonymousWilling').check();
   assert.match(await p.locator('#anonymousOdds').innerText(),/45%/);
   await risk.click();
   assert.equal(await risk.isDisabled(),true);
   assert.match(await p.locator('#anonymousFeedback').textContent(),/¥300/);
   const before = await p.evaluate(f=>{
    Math.random=window.originalAnonymousRandom;
    const e=GameEngine,s=e.state,m=s.marriages[0];
    return {money:s.money,pending:s.anonymousPregnancies,rel:window.anonymousRelationSnapshot(s),
      spouses:GameUI.renderHouseholdChildren(m),profile:FamilyLife.pregnancyInfo(e,m.female),
      cap:FamilyLife.reservedChildren(e,m),childCount:m.children.length,
      occupied:[f.spouse,f.single,f.third].map(id=>FamilyLife.pregnancyOccupied(e,id))};
   },f);
   assert.equal(before.money,1700);assert.equal(before.rel,relation);
   assert.ok(before.profile.anonymous);assert.equal(before.profile.remaining,270);
   assert.ok(!/预产期/.test(before.spouses));assert.equal(before.cap,before.childCount+1);
   assert.deepEqual(before.occupied,[true,true,true]);
   assert.deepEqual(before.pending.map(r=>r.motherId).sort(),[f.single,f.spouse,f.third].sort());
   for(const row of before.pending)assert.deepEqual(Object.keys(row).sort(),['dueDay','motherId']);
   assert.equal(await p.locator('#pane-manage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.evaluate(()=>{const m=GameEngine.state.marriages[0];GameUI.openCharacterProfileModal(m.female,{isMarried:true,marriageId:m.id,role:'female'});});
   assert.match(await p.locator('#profilePregnancy').innerText(),/怀孕中 · 匿名记录.*父亲：未知/);
   await p.locator('#profilePrivateHistory summary').click();
   assert.match(await p.locator('#profileAnonymousCount').innerText(),/一夜情次数：3/);
   assert.ok(!(await p.locator('#profilePrivateHistory').innerText()).includes('匿名测试单身'));
   await p.reload();
   const after = await p.evaluate(f=>{
    const e=GameEngine,s=e.state,m=s.marriages[0];
    if(AnonymousLedger.countForPerson(e,f.male)!==1 || AnonymousLedger.countForPerson(e,f.stranger)!==3 || s.anonymousPregnancies.length!==3)throw Error('save lost pending or count');
    m.children=Array.from({length:4},(_,i)=>({id:'full-anon-'+i,nickname:'旧记录'+i,gender:'f',birthYear:s.year,birthMonth:s.month,birthDay:1,age:0}));
    e.sandboxAdvanceOneYear();
    const births=s.childLifeArchive.filter(r=>r.child?.fatherUnknown&&[f.single,f.spouse,f.third].includes(r.child.custodianId));
    return {newKids:births.map(r=>({mother:r.parents[0].id,parents:r.child.householdParentIds,unknown:r.child.fatherUnknown})),
      children:m.children.length,again:AnonymousLedger.settle(e),current:s.anonymousPregnancies.length};
   },f);
   assert.equal(after.children,4);assert.equal(after.again,0);assert.equal(after.current,0);
   assert.equal(after.newKids.length,3);
   for(const row of after.newKids){assert.equal(row.unknown,true);assert.deepEqual(row.parents,[row.mother]);}
   const oddsRegression=await p.evaluate(f=>{
     const e=GameEngine,s=e.state,ledger=AnonymousLedger;
     s.money=200000;
     const extra=Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender:'F'}),{
       age:27,gender:'F',name:'匿名明确拒绝',isUnmarriedPregnant:false,anonymousPregnancyPreference:false
     });
     s.members.push(extra);
     const combos=[[f.stranger,f.single],[f.stranger,f.single,f.third],[f.stranger,f.single,f.third,f.spouse],
       [f.stranger,f.single,f.third,f.spouse,extra.id]];
     const rng=Math.random;Math.random=()=>.4;
     const outcomes=combos.map(group=>{
       s.anonymousPregnancies=[];
       const out=ledger.begin(e,group,'risk',{confirmedWilling:true});
       if(!out.ok)throw Error(out.msg);
       return s.anonymousPregnancies.map(r=>r.motherId);
     });
     s.anonymousPregnancies=[];
     const sameGender=ledger.begin(e,[f.single,f.third],'risk',{confirmedWilling:true});
     if(s.anonymousPregnancies.length)throw Error('same-gender group generated pregnancy');
     const funds=s.money;
     const blocked=ledger.begin(e,[f.male,f.single,extra.id],'guaranteed',{confirmedWilling:true,motherIds:[f.single,extra.id]});
     const untouched=s.money===funds&&s.anonymousPregnancies.length===0;
     Math.random=rng;
     s.money=99999;
     GameUI.setTab('manage');
     return {outcomes,lengths:outcomes.map(a=>a.length),sameGender:sameGender.ok,blocked:!blocked.ok,untouched,extra:extra.id};
   },f);
   assert.deepEqual(oddsRegression.lengths,[0,0,3,3]);
   assert.ok(!oddsRegression.outcomes[3].includes(oddsRegression.extra));
   assert.ok(oddsRegression.sameGender&&oddsRegression.blocked&&oddsRegression.untouched);
   await p.locator('[data-msub=anonymous]').click();
   await fill([f.stranger,f.single,f.third,oddsRegression.extra]);
   await p.locator('#anonymousWilling').check();
   assert.match(await p.locator('#anonymousReplies').innerText(),/匿名明确拒绝：本人不同意/);
   await p.locator('#anonymousGuaranteedPlan summary').click();
   const mothers=p.locator('#anonymousMothers input');
   assert.equal(await mothers.count(),2);
   await mothers.nth(0).check();
   await mothers.nth(1).check();
   assert.match(await p.locator('#anonymousTotal').innerText(),/100,000/);
   const guaranteed=p.locator('[data-anonymous-mode=guaranteed]');
   await guaranteed.click();
   assert.match(await p.locator('#anonymousFeedback').innerText(),/资金不足/);
   await p.evaluate(()=>{GameEngine.state.money=100000;Math.random=()=>.99;});
   await guaranteed.click();
   assert.match(await p.locator('#anonymousFeedback').innerText(),/已为 2 位/);
   const paid=await p.evaluate(()=>({funds:GameEngine.state.money,pending:GameEngine.state.anonymousPregnancies}));
   assert.equal(paid.funds,0);
   assert.deepEqual(paid.pending.map(r=>r.motherId).sort(),[f.single,f.third].sort());
   assert.deepEqual(errors,[]);
   console.log(`${width}×${height}: anonymity, consent, fees, privacy, save/reload and cap OK`);
   await p.close();
  }
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
