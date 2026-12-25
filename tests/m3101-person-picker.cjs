'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9533/M3/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const person=(id,name,gender,age)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
      id,name,gender,age,status:'single',marital:'未婚',privateDailyIntimacyPreference:true,secretInvitationPreference:true,orientation:'bisexual',n2OutingPreference:true,n2TalkPreference:true});
    const a=person('a3101','分组甲','F',24),b=person('b3101','分组乙','M',31),c=person('c3101','分组丙','F',32),
      d=person('d3101','分组丁','F',38),f=person('e3101','分组戊','M',39),g=person('f3101','分组己','M',51);
    e.state.members=[a,b,c,d,f,g,...Array.from({length:7},(_,i)=>person('extra'+i,'额外测试'+i,'F',25+i))];e.state.friends=[];e.state.marriages=[{id:'m3101',male:f,female:d,status:'married',outsideRelations:[]}];
    e.state.dating=[{id:'d3101',male:g,female:c,status:'dating'}];
    N2.select(GameUI,a.id);
    for(const q of [b,c,d,f,g]){N2.recognize(q);N2.gainRapport(q.id,55,{affection:false});}
    N2.chooser(GameUI);
  });
  const picker=p.locator('#n2ActorSelect');
  assert.deepEqual(await picker.locator('optgroup').evaluateAll(g=>g.map(x=>x.label)),['单身','已婚','其他关系']);
  assert.equal(await picker.inputValue(),'a3101');
  assert.match(await picker.locator('option[value=b3101]').textContent(),/分组乙.*31 岁.*单身/);
  const pickDialog=p.locator('#m3103PortraitPicker');
  await p.locator('#n2ActorSelect + .m3103-picker-button').click();
  assert.equal(await pickDialog.locator('[data-m3103-card]').count(),6,JSON.stringify({errors,open:await pickDialog.isVisible(),body:await pickDialog.textContent()}));
  assert(await pickDialog.locator('[data-m3103-card] svg,[data-m3103-card] img').count()>=5);
  const pageBefore=Number((await pickDialog.locator('[data-m3103-status]').innerText()).match(/第 (\d+)/)[1]);
  const next=pickDialog.locator('[data-m3103-page="1"]'),delta=await next.isDisabled()?-1:1;
  await pickDialog.locator('[data-m3103-page="'+delta+'"]').click();
  assert.match(await pickDialog.locator('[data-m3103-status]').innerText(),new RegExp('第 '+(pageBefore+delta)+' /'));
  assert.equal(await picker.inputValue(),'a3101');
  await p.keyboard.press('Escape');
  assert.equal(await pickDialog.isVisible(),false);
  assert(await picker.evaluate(x=>x.isConnected));
  await p.locator('#n2ActorSearch').fill('分组丙');
  assert.equal(await picker.inputValue(),'__n2_filtered_pick__');
  assert.equal(await picker.locator('optgroup').count(),1);
  await p.locator('#n2ActorSearch').clear();
  assert.equal(await picker.inputValue(),'a3101');
  await p.evaluate(()=>N2Life.open(GameUI,'invite'));
  const invite=p.locator('#n2LifePeer');
  assert(await invite.locator('optgroup[label=已婚]').count());
  await p.locator('#n2LifePeer + .m3103-picker-button').click();
  await pickDialog.locator('[data-m3103-search]').fill('分组丁');
  await pickDialog.getByRole('button',{name:/分组丁/}).click();
  assert.equal(await invite.inputValue(),'d3101');
  assert.equal(await p.locator('#n2LifePlace optgroup').count(),0);
  await p.evaluate(()=>GameUI.openSecretInvite('m3101','female',false));
  const secret=p.locator('#secretCandidate');
  await secret.selectOption('b3101');
  assert.equal(await secret.locator('option:checked').textContent(),'分组乙 · 男 31 岁');
  assert.match(await p.locator('#m3102SecretDetails').innerText(),/职业：.*匹配/);
  const inputSizes=await p.locator('.m3102-secret-options :is(select:not(.m3103-select-source),.m3103-picker-button,input[type=search])').evaluateAll(nodes=>nodes.map(x=>[getComputedStyle(x).fontSize,x.getBoundingClientRect().height]));
  assert(inputSizes.every(([size,height])=>size==='15px'&&height>=44));
  await p.evaluate(()=>{
    GameUI.closeModal();const e=GameEngine,c=N2.lookup('c3101'),g=N2.lookup('f3101');
    e.state.dating=[];e.state.marriages.push({id:'m3102',male:g,female:c,status:'married',outsideRelations:[]});
    N2.select(GameUI,'d3101');GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
  });
  const n=p.locator('#neighborAffairTarget');
  await n.selectOption('c3101');
  assert.equal(await n.locator('option:checked').textContent(),'分组丙 · 女 32 岁');
  assert.match(await p.locator('#neighborAffairPairPreview').innerText(),/配偶：分组己/);
  const sizes=await p.locator('.n2-manage-nav [data-msub]').evaluateAll(nodes=>nodes.map(x=>[getComputedStyle(x).fontSize,x.getBoundingClientRect().height,x.scrollWidth,x.clientWidth]));
  assert(sizes.every(([size,height,w,c])=>parseFloat(size)<=12&&height>=44&&w<=c+2));
  await p.evaluate(()=>{GameUI.closeModal();GameUI.manageSubTab='anonymous';GameUI.setTab('manage');});
  await p.locator('[data-anonymous-person] + .m3103-picker-button').first().waitFor();
  const details=await p.evaluate(()=>{
    const root=document.getElementById('anonymousEnrollment'),button=root.querySelector('[data-anonymous-mode=safe]');
    const a=root.querySelector('#anonymousGuaranteedPlan > summary'),b=root.querySelector('.m342-detail > summary');
    const text=node=>[getComputedStyle(node).fontSize,node.getBoundingClientRect().height];
    return {a:text(a),b:text(b),button:text(button),picker:text(document.querySelector('[data-anonymous-person] + .m3103-picker-button')),
      overflow:root.scrollWidth>root.clientWidth+2,groups:document.querySelector('select[data-anonymous-person]').querySelectorAll('optgroup').length,
      short:[...document.querySelector('select[data-anonymous-person]').options].find(x=>x.value==='b3101')?.textContent};
  });
  assert.equal(details.a[0],details.b[0]);assert.equal(details.a[1],details.b[1]);assert(details.a[1]>=44);
  assert.equal(details.button[0],'15px');assert(details.button[1]>=44);assert(details.picker[1]>=44);assert(details.groups>=2);
  await p.locator('select[data-anonymous-person] + .m3103-picker-button').first().click();
  await pickDialog.locator('[data-m3103-search]').fill('分组乙');
  await pickDialog.getByRole('button',{name:/分组乙/}).click();
  assert.equal(await p.locator('select[data-anonymous-person]').first().inputValue(),'b3101');
  assert.equal(details.short,'分组乙 · 男 31 岁');assert(!details.overflow);assert.deepEqual(errors,[]);console.log('PASS',width,height,'native grouping, filter retention, anonymous controls and matching fold sizes');await p.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
