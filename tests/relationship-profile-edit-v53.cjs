const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,role] of [[320,760,'male'],[390,844,'female'],[844,390,'male'],[1280,900,'female']]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   const setup=await p.evaluate(role=>{
    const e=GameEngine,s=e.state;
    s.money=100000;s.inventory={prop_finance:2,prop_trait_coach:2};
    const result={money:s.money,expense:s.stats.totalExpense};
    for(const [tab,status,prefix] of [['friends','friend','fr'],['dating','dating','date']]){
     const id=prefix+'_v53_test';
     const make=(gender,suffix)=>{
      const ch=e.generateRandomCharacter('park',{forceRandom:true,gender});
      return Object.assign(ch,{name:(tab==='friends'?'朋友':'交往')+suffix,age:28,status,mainTrait:'honest',knownMainTrait:true,edu:'高中',job:'糕点师',wealthTier:1,isForeign:false,preferNoEx:false,needsParentConfirm:false});
     };
     const record={id,male:make('M','甲'),female:make('F','乙'),familiarity:55,affection:55,compatibility:60,dates:0,daysDating:0,startedDate:e.getDateString(),unrevealedSecrets:[]};
     s[tab].unshift(record);
     const ch=record[role],other=record[role==='male'?'female':'male'];
     const job=e.getAllSwitchableCareers().find(j=>j.job!==ch.job&&j.fee>0&&j.minAge<=ch.age&&e.isJobAllowedForCharacter(ch,j.job).ok&&!e.isCelebrityJob(j.job)&&!['失足妇女','无业游民'].includes(j.job));
     result[tab]={id,person:ch.id,other:other.id,name:ch.name,toJob:job.job,fee:job.fee+e.getEducationChangeCost(ch,'本科')};
    }
    e.saveGame();return result;
   },role);
   await p.reload();
   await p.locator('[data-tab="manage"]').click();
   const editor=p.locator('#profileAttributeEditor');
   const open=async(tab,f)=>{
    await p.locator('[data-msub="'+tab+'"]').click();
    const attr=tab==='friends'?'data-friend-profile':'data-dating-profile';
    await p.locator('['+attr+'="'+f.id+'"][data-role="'+role+'"]').click();
   };
   for(const tab of ['friends','dating']){
    const f=setup[tab];
    await open(tab,f);
    assert.equal(await editor.count(),1,'relationship card must render the editor');
    assert.equal(await editor.evaluate(e=>e.open),false);
    await p.locator('#profileJumpAttributes').click();
    assert.equal(await editor.evaluate(e=>e.open&&e===document.activeElement),true);
    await p.locator('#profileTargetTrait').selectOption('romantic');
    await editor.locator('[data-use-prop="prop_trait_coach"]').click();
    assert.match(await p.locator('.profile-modal-head').innerText(),/浪漫/);
    assert.equal(await editor.evaluate(e=>e.open),true);
    await editor.locator('[data-use-prop="prop_finance"]').click();
    await editor.locator('#profileCareerSelect').selectOption(f.toJob);
    await editor.locator('#btnProfileReferJob').click();
    await editor.locator('#profileEduSelect').selectOption('本科');
    await editor.locator('#btnProfileChangeEdu').click();
    assert.match(await p.locator('.profile-modal-head').innerText(),/本科/);
    assert.equal(await editor.evaluate(e=>e.open),true);
    assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
    await p.locator('#profileCurrentRelationships [data-current-profile="'+f.other+'"]').click();
    assert.equal(await p.locator('#profileJumpAttributes').isVisible(),true);
    await p.locator('#btnCloseProfile').click();
    assert.match(await p.locator('.profile-modal-head').innerText(),new RegExp(f.name));
    await p.locator('#btnCloseProfile').click();
   }
   await p.reload();
   const saved=await p.evaluate(({setup,role})=>{
    const e=GameEngine,s=e.state;
    const get=person=>[person.id,person.job,person.edu,person.mainTrait,person.wealthTier];
    const read=tab=>{const r=s[tab].find(x=>x.id===setup[tab].id);return {self:get(r[role]),other:get(r[role==='male'?'female':'male']),status:r[role].status};};
    return {money:s.money,expense:s.stats.totalExpense,finance:s.inventory.prop_finance||0,coach:s.inventory.prop_trait_coach||0,friends:read('friends'),dating:read('dating')};
   },{setup,role});
   const fees=setup.friends.fee+setup.dating.fee;
   assert.equal(saved.money,setup.money-fees);
   assert.equal(saved.expense,setup.expense+fees);
   assert.equal(saved.finance+saved.coach,0);
   for(const tab of ['friends','dating']){
    const f=setup[tab];
    assert.deepEqual(saved[tab],{self:[f.person,f.toJob,'本科','romantic',2],other:[f.other,'糕点师','高中','honest',1],status:tab==='friends'?'friend':'dating'});
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,role,'both relationship lists, matching profile, navigation, saved edits and exact fees');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
