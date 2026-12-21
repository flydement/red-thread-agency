'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000}),errors=[];
  p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),
     id,name,gender,age:30,status:'single',marital:'未婚',orientation:'hetero',privateCompanionPreference:true,
     privateCompanionSocialPreference:true,n2TalkPreference:true,needsParentConfirm:false,countyHouseholdPressure:false});
   const a=mk('s198-viewer','赵甲','F'),w=mk('s198-w','王小桃','F'),m=mk('s198-m','王小明','M');
   const alt=mk('s198-alt','陈同学','M'),partner=mk('s198 spouse','庄同学','F');
   e.state.members=[a,w,m,...Array.from({length:14},(_,i)=>mk('s198-extra-'+i,'周其他'+i,'M'))];
   e.state.dating=[];e.state.marriages=[{id:'s198-couple',male:alt,female:partner,satisfaction:70,children:[]}];e.state.friends=[];
   e.state.privateCompanionSocial=[{ids:[a.id,w.id],affinity:100},{ids:[a.id,m.id],affinity:100}];
   N2.select(GameUI,a.id);GameUI.showPrivateCompanionDesk({actorId:a.id});
  });
  const compSearch=p.locator('#pcSearch'),compFilter=p.locator('#pcGender'),cards=p.locator('#pcCandidates [data-pc-target]');
  const companionChoice=p.locator('#pcTarget');
  await p.locator('#pcCandidates summary').click();
  assert.deepEqual(await compFilter.locator('option').allTextContents(),['全部','女','男']);
  await compFilter.selectOption('F');
  assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(x=>x.dataset.pcTarget).sort()),['s198 spouse','s198-w']);
  await compSearch.focus();
  await p.evaluate(()=>window.testSearch198=document.getElementById('pcSearch'));
  const cdp=await p.context().newCDPSession(p);
  await cdp.send('Input.imeSetComposition',{text:'wang',selectionStart:4,selectionEnd:4});
  await cdp.send('Input.imeSetComposition',{text:'wangxiao',selectionStart:8,selectionEnd:8});
  await cdp.send('Input.insertText',{text:'王小'});
  assert.equal(await compSearch.inputValue(),'王小');
  assert(await p.evaluate(()=>testSearch198===document.activeElement));
  assert.equal(await cards.getAttribute('data-pc-target'),'s198-w');
  await cards.click();
  assert.equal(await companionChoice.inputValue(),'s198-w');
  await compFilter.selectOption('M');
  assert.equal(await compSearch.inputValue(),'王小');
  assert.equal(await cards.getAttribute('data-pc-target'),'s198-m');
  assert.equal(await companionChoice.inputValue(),'s198-w');
  assert.match(await companionChoice.locator('option:checked').innerText(),/不在筛选结果/);
  await compSearch.fill('');
  await p.locator('#pcMore').click();
  assert.equal(await companionChoice.inputValue(),'s198-w');
  await compSearch.fill('王小');
  await p.locator('#pcAutoMatch').click();
  assert.equal(await companionChoice.inputValue(),'s198-m');
  await p.evaluate(()=>{N2.select(GameUI,'');GameUI.manageSubTab='anonymous';GameUI.setTab('manage');});
  const anon=p.locator('#pane-manage .anonymous-picker-shell').first();
  const gender=anon.locator('[data-anonymous-gender]'),anonSearch=anon.locator('[data-anonymous-query]');
  const picks=anon.locator('[data-anonymous-person]');
  const visible=(slot,id)=>picks.nth(slot).locator('option[value="'+id+'"]').evaluate(o=>!o.hidden&&!o.disabled);
  const choose=(slot,id)=>picks.nth(slot).evaluate((el,key)=>{
    el.value=key;el.dispatchEvent(new Event('change',{bubbles:true}));
  },id);
  await gender.selectOption('F');
  await anon.locator('[data-anonymous-filter=single]').click();
  await anonSearch.fill('王小');
  assert.match(await anon.locator('[data-anonymous-match-count]').innerText(),/找到 1 位/);
  assert(await visible(0,'s198-w'));assert(!(await visible(0,'s198-m')));
  await choose(0,'s198-w');
  await gender.selectOption('M');
  assert.equal(await anonSearch.inputValue(),'王小');
  assert.equal(await picks.nth(0).inputValue(),'s198-w');
  assert(await visible(0,'s198-w'));assert(await visible(1,'s198-m'));
  await choose(1,'s198-m');
  await anon.locator('[data-anonymous-filter=married]').click();
  assert.match(await anon.locator('[data-anonymous-match-count]').innerText(),/没有符合条件/);
  assert.deepEqual(await picks.evaluateAll(rows=>rows.slice(0,2).map(r=>r.value)),['s198-w','s198-m']);
  await gender.selectOption('all');await anonSearch.fill('');
  await anon.locator('[data-anonymous-filter=all]').click();
  assert(!(await visible(2,'s198-w')));assert(!(await visible(2,'s198-m')));
  assert.deepEqual(errors,[]);await p.close();
  console.log('PASS combined social gender/search, IME focus, retained picks and duplicate locks',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
