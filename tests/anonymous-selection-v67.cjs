const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8967');
   const f=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=s.marriages[0];
    const mk=(name,gender,age)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
      name,gender,age,marital:'未婚',status:'single',isUnmarriedPregnant:false,anonymousPregnancyPreference:false
    });
    const a=mk('登记单身', 'F',26),third=mk('私下第三者','F',31),c=mk('登记来客','M',32),d=mk('登记会员','F',36),minor=mk('未成年不入选','F',17);
    m.outsideRelations=[{id:'test_anon_hidden',person:third,state:'hidden',lead:'male',consent:{lead:true,third:true},decisions:[]}];
    Object.assign(m.male,{name:'已婚人物',age:33});
    s.members.push(a,c,d,minor);e.saveGame();
    const storage=()=>JSON.stringify(Object.entries(localStorage).sort());
    return {ids:[a.id,third.id,m.male.id,c.id,d.id],minor:minor.id,before:storage()};
   });
   await p.locator('#openDebugBtn').click();
   await p.getByText('指定现有人物（多选）',{exact:true}).click();
   const opts=p.locator('[data-anonymous-sandbox-person]'),go=p.locator('#anonymousSandboxUse');
   assert.equal(await opts.count(),5);
   assert.equal(await opts.first().locator('option[value="'+f.minor+'"]').count(),0);
   assert.equal(await go.isDisabled(),true);
   await opts.first().selectOption(f.ids[0]);
   assert.equal(await go.isDisabled(),true);
   assert.equal(await opts.nth(1).locator('option[value="'+f.ids[0]+'"]').evaluate(el=>el.disabled),true);
   for(let i=1;i<f.ids.length;i++)await opts.nth(i).selectOption(f.ids[i]);
   assert.match(await p.locator('#anonymousSandboxCount').textContent(),/5 \/ 5/);
   await go.click();
   const picks=p.locator('[data-anonymous-person]');
   assert.deepEqual(await picks.evaluateAll(x=>x.map(el=>el.value)),f.ids);
   assert.match(await picks.first().locator('option:checked').textContent(),/26 岁/);
   const cards=p.locator('[data-anonymous-profile]');
   assert.equal(await cards.count(),5);
   assert.equal(await cards.locator('.avatar-thumb').count(),5);
   assert.match(await cards.nth(0).innerText(),/单身/);
   assert.match(await cards.nth(1).innerText(),/第三者 · 未曝光/);
   assert.match(await cards.nth(2).innerText(),/已婚/);
   const profile=p.locator('#modalOverlay');
   for(const [i,name] of [[1,'私下第三者'],[2,'已婚人物']]){
    await cards.nth(i).click();
    assert.match(await profile.innerText(),new RegExp(name));
    await p.getByRole('button',{name:'返回匿名者台账',exact:true}).click();
    assert.deepEqual(await picks.evaluateAll(x=>x.map(el=>el.value)),f.ids);
   }
   assert.equal(await p.locator('#anonymousWilling').isChecked(),false);
   assert.equal(await p.locator('#pane-manage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),f.before);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${width}×${height} ages, clickable portraits, private status, 5 existing picks, no save changes`);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
