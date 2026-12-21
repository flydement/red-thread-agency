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
    id,name,gender,age:30,status:'single',orientation:'hetero',privateCompanionPreference:true,privateCompanionSocialPreference:true,
    n2TalkPreference:true,needsParentConfirm:false,countyHouseholdPressure:false});
   const a=mk('ime-viewer','赵甲','F');
   e.state.members=[a,mk('ime-b','王小明','M'),mk('ime-c','王小桃','M'),
     ...Array.from({length:15},(_,i)=>mk('ime-extra-'+i,'周其他'+i,'M'))];
   e.state.dating=[];e.state.marriages=[];e.state.friends=[];
   e.state.privateCompanionSocial=[{ids:[a.id,'ime-b'],affinity:90},{ids:[a.id,'ime-c'],affinity:85}];
   N2.select(GameUI,a.id);GameUI.showPrivateCompanionDesk({actorId:a.id});
  });
  const box=p.locator('#pcSearch'),cards=p.locator('#pcCandidates [data-pc-target]');
  await p.locator('#pcCandidates summary').click();
  assert.equal(await cards.count(),12);
  await p.locator('#pcMore').click();
  assert.equal(await cards.count(),17);
  assert.equal(await p.locator('#pcMore').count(),0);
  await box.focus();
  await p.evaluate(()=>{
   window.imeSearchNode=document.getElementById('pcSearch');
   window.imeResultsNode=document.querySelector('#pcCandidates .pc-people');
  });
  const cdp=await p.context().newCDPSession(p);
  await cdp.send('Input.imeSetComposition',{text:'wang',selectionStart:4,selectionEnd:4});
  await cdp.send('Input.imeSetComposition',{text:'wangxiao',selectionStart:8,selectionEnd:8});
  assert(await p.evaluate(()=>imeSearchNode.isConnected&&imeResultsNode.isConnected));
  await cdp.send('Input.insertText',{text:'王小'});
  assert.equal(await box.inputValue(),'王小');
  assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(x=>x.dataset.pcTarget)),['ime-b','ime-c']);
  assert(await p.evaluate(()=>document.activeElement===imeSearchNode&&imeSearchNode.isConnected&&!imeResultsNode.isConnected));
  await box.fill('王小明');
  assert.equal(await cards.count(),1);
  assert.equal(await cards.getAttribute('data-pc-target'),'ime-b');
  await box.fill('');
  assert.equal(await cards.count(),12);
  await box.fill('王小桃');
  assert.equal(await cards.getAttribute('data-pc-target'),'ime-c');
  await p.locator('#pcAutoMatch').click();
  assert.equal(await p.locator('#pcTarget').inputValue(),'ime-c');
  assert.equal(await box.inputValue(),'王小桃');
  await box.fill('王小明');
  await cards.click();
  assert.equal(await p.locator('#pcTarget').inputValue(),'ime-b');
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS true Chinese IME, stable input, ordinary search, more and match',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
