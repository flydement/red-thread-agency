const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,paid] of [[320,760,true],[390,844,false],[844,390,true],[1280,850,false]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base);
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,h=HouseholdRelations;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.children=[];
    Object.assign(m.male,{name:'发起方甲',age:31,childPlanPreference:true,isUnmarriedPregnant:false});
    Object.assign(m.female,{name:'配偶乙',age:32,childPlanPreference:true,isUnmarriedPregnant:false});
    const r=h.inviteOpen(e,m.id,'male','F',{fixture:'all'}).row;
    Object.assign(r.person,{name:'备案当事人丙',age:29,childPlanPreference:true,isUnmarriedPregnant:false});
    const pressure=h.sandboxAdd(e,m.id,'female','M','all').row;
    Object.assign(pressure,{state:'pressured',coerced:true,consent:{lead:true,partner:false,third:false},reviewOn:e.state.day+8});
    const hidden=h.sandboxAdd(e,m.id,'male','F','all').row;
    Object.assign(hidden.person,{name:'私密当事人丁',age:28,childPlanPreference:true,isUnmarriedPregnant:false});
    const v=SecretFamily.begin(e,hidden.id);
    if(!v.ok)throw Error('Could not seed hidden pregnancy: '+v.msg);
    e.state.money=4999;e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,row:r.id,mother:r.person.id,hidden:hidden.id,expense:e.state.stats.totalExpense};
   });
   const open=()=>p.locator('#pane-marriages [data-outside-id="'+f.row+'"]').click();
   const action=id=>p.locator('[data-outside-child="'+id+'"]');
   const modal=p.locator('#modalSheet');
   await open();
   assert.match(await modal.locator('[data-outside-spouse="lead"]').innerText(),/发起方甲.*夫妻/s);
   assert.match(await modal.locator('[data-outside-spouse="partner"]').innerText(),/配偶乙.*配偶/s);
   assert.equal(await action('birth').isEnabled(),true);
   assert.equal(await action('paid_birth').isDisabled(),true);
   assert.match(await p.locator('#outsidePaidChildReason').innerText(),/需要 ¥5,000.*当前 ¥4,999.*还差 ¥1/);
   assert.equal(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await p.evaluate(f=>{GameEngine.state.money=5000;GameUI.openOutsideCase(f.mid,f.row);},f);
   await action(paid?'paid_birth':'birth').click();
   const note=p.locator('#outsideChildResult');
   assert.match(await note.innerText(),/计划|预产期/);
   assert.equal(await note.evaluate(e=>e===document.activeElement),true);
   const birth=await p.evaluate(f=>{
    const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(m=>m.id===f.mid);
    return {money:e.state.money,expense:e.state.stats.totalExpense,consent:m.outsideRelations.find(r=>r.id===f.row).consent,
      public:h.pregnanciesInHousehold(e,m).map(r=>r.motherId),
      private:h.pregnanciesForPerson(e,m.outsideRelations.find(r=>r.id===f.hidden).person.id).some(r=>r.private)};
   },f);
   assert.deepEqual(birth,{money:paid?0:5000,expense:f.expense+(paid?5000:0),consent:{lead:true,partner:true,third:true},public:[f.mother],private:true});
   assert.match(await p.locator('#outsideActivePregnancy').innerText(),/备案当事人丙.*怀孕中.*270 天/);
   assert.equal(await action('paid_birth').isDisabled(),true);
   await p.locator('#outsideCaseProfile').click();
   assert.match(await p.locator('#profileHouseholdPregnancy').innerText(),/怀孕中.*270 天/);
   assert.doesNotMatch(await modal.innerText(),/私密当事人丁/);
   await p.reload();
   await p.locator('[data-tab="marriages"]').click();
   const family=p.locator('.outside-child-panel').first();
   if(!(await family.evaluate(e=>e.open)))await family.locator('summary').click();
   assert.match(await family.innerText(),/备案当事人丙.*怀孕中.*270 天/);
   assert.doesNotMatch(await family.innerText(),/私密当事人丁/);
   await p.evaluate(f=>{
    const m=GameEngine.state.marriages.find(x=>x.id===f.mid),row=m.outsideRelations.find(r=>r.id===f.hidden);
    GameUI.openCharacterProfileModal(row.person,{outsideStyle:{mid:m.id,rowId:row.id}});
   },f);
   assert.match(await p.locator('#profileHouseholdPregnancy').innerText(),/怀孕中.*私密记录/);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,height,paid?'paid':'free','modal names, age or funds state, visible feedback, privacy, countdown and reload');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
