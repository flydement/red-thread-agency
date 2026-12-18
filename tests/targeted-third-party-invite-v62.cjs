const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[],dialogs=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{dialogs.push(d.message());return d.dismiss()});
   await p.goto(base);
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0],s=e.state;
    m.male.name='发起方';m.male.gender='M';m.male.orientation='hetero';m.male.openRelationshipPreference=true;
    m.female.name='原配';m.female.gender='F';m.female.openRelationshipPreference=false;
    const person=(name,gender,age=28)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender}),{
      name,age,gender,orientation:'hetero',status:'single',mainTrait:'honest',needsParentConfirm:false,job:'教师'});
    const pub=person('公开指定甲','M'),secret=person('秘密指定乙','M');
    const child=person('家庭亲属不可选','M'),minor=person('未成年不可选','M',17),busy=person('在交往不可选','M');
    const dup=person('重号不可选','M'),opposite=person('异性参照对象','F');
    s.independentChildren=[{key:'kin-fixture',person:child,parents:[{id:m.female.id,name:m.female.name}],registered:true}];
    s.dating.push({id:'busy-fixture',male:busy,female:person('交往的另一方','F'),affection:50,compatibility:50});
    s.members.push(pub,secret,child,minor,busy,dup,{...dup},opposite);
    (s.sceneCandidates.park ||= []).push({...pub});
    s.walkIns.push({...secret});
    s.selectedMaleId=pub.id;s.pairBonds={ [pub.id+'|'+opposite.id]:{dates:1} };
    const snapshots=[pub,secret].map(p=>[p.id,p.name,p.orientation,p.mainTrait,p.look]);
    s.money=799;e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,pub:pub.id,secret:secret.id,opposite:opposite.id,blocked:[child.id,minor.id,busy.id,dup.id],snapshots,expense:s.stats.totalExpense};
   });
   await p.locator('[data-outside-invite="'+f.mid+'"]').click();
   const source=p.locator('#outsideForceSource'),gender=p.locator('#outsideInviteGender');
   await source.selectOption('member');
   await gender.selectOption('M');
   const select=p.locator('#outsideForceCandidate'),force=p.locator('#outsideInviteForce');
   assert.equal(await force.isDisabled(),true);
   assert.match(await select.locator('option[value="'+f.pub+'"]').textContent(),/公开指定甲.*同性/);
   for(const id of f.blocked)assert.equal(await select.locator('option[value="'+id+'"]').count(),0);
   assert.equal(await select.locator('option[value="'+f.opposite+'"]').count(),0);
   await p.locator('#outsideForceSearch').fill('公开指定甲');
   assert.equal(await select.locator('option[value="'+f.secret+'"]').count(),0);
   await select.selectOption(f.pub);
   await p.locator('#outsideInviteSend').click();
   assert.match(await p.locator('#outsideForceFeedback').innerText(),/没有新增关系/);
   assert.equal(await select.inputValue(),f.pub);
   await force.click();
   assert.match(await p.locator('#outsideForceFeedback').innerText(),/现金不足/);
   assert.equal(await select.inputValue(),f.pub);
   await p.evaluate(id=>{
    const e=GameEngine;e.state.members.find(p=>p.id===id).needsParentConfirm=true;e.state.money=2400;
   },f.pub);
   await force.click();
   assert.match(await p.locator('#outsideForceFeedback').innerText(),/重新选择.*未扣费/);
   assert.equal(await force.isDisabled(),true);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),2400);
   await p.evaluate(id=>GameEngine.state.members.find(p=>p.id===id).needsParentConfirm=false,f.pub);
   await p.locator('#outsideForceSearch').fill('教师');
   await select.selectOption(f.pub);
   await p.locator('#outsideForceSearch').fill('公开指定');
   assert.equal(await select.inputValue(),f.pub);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await force.click();
   assert.match(await p.locator('#pane-marriages .outside-avatar').innerText(),/公开指定甲.*受压/s);
   await p.locator('[data-secret-invite="'+f.mid+'"]').click();
   await p.locator('#secretMode').selectOption('force');
   await p.locator('#secretGender').selectOption('M');
   await p.locator('#secretSearch').fill('秘密指定乙');
   assert.equal(await p.locator('#secretCandidate option[value="'+f.secret+'"]').count(),0);
   await p.locator('#secretSameSex').check();
   assert.equal(await p.locator('#secretSend').isDisabled(),true);
   await p.locator('#secretCandidate').selectOption(f.secret);
   assert.match(await p.locator('#secretCandidate option:checked').textContent(),/秘密指定乙.*同性/);
   await p.locator('#secretSend').click();
   assert.match(await p.locator('#modalSheet').innerText(),/秘密指定乙.*未曝光/s);
   await p.locator('#privateRosterClose').click();
   await p.reload();
   await p.locator('[data-tab="marriages"]').click();
   assert.doesNotMatch(await p.locator('#pane-marriages').innerText(),/秘密指定乙/);
   assert.equal(await p.locator('#pane-marriages .outside-avatar').count(),1);
   const saved=await p.evaluate(f=>{
    const e=GameEngine,h=HouseholdRelations,s=e.state,m=s.marriages.find(m=>m.id===f.mid);
    const view=p=>[p.id,p.name,p.orientation,p.mainTrait,p.look];
    const dup=h.inviteOpen(e,f.mid,'male','M',{force:true,personId:f.pub});
    return {money:s.money,expense:s.stats.totalExpense,public:h.getVisible(e,m).map(r=>({p:view(r.person),coerced:r.coerced,consent:r.consent})),
      private:h.privateInvites(e,m.id,'male').map(r=>({p:view(r.person),coerced:r.coerced,consent:r.consent})),duplicate:dup.ok,
      removed:![...s.members,...s.walkIns,...Object.values(s.sceneCandidates).flat()].some(p=>[f.pub,f.secret].includes(p.id)),selection:s.selectedMaleId,bonds:Object.keys(s.pairBonds)};
   },f);
   const common={coerced:true,consent:{lead:true,partner:false,third:false}};
   assert.deepEqual(saved.public,[{p:f.snapshots[0],...common}]);
   assert.deepEqual(saved.private,[{p:f.snapshots[1],...common}]);
   assert.equal(saved.money,800);assert.equal(saved.expense,f.expense+1600);assert.equal(saved.duplicate,false);
   assert.equal(saved.removed,true);assert.notEqual(saved.selection,f.pub);assert.ok(saved.bonds.every(key=>!key.split('|').includes(f.pub)));
   assert.deepEqual(errors,[]);assert.deepEqual(dialogs,[]);
   console.log('PASS',width,height,'public/secret named same-sex choices, invalid guards, portrait and orientation, fees, hidden privacy and save');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
