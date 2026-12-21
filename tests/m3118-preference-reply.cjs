'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await b.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9441/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:32,gender,status:'single'});
   const people=[make('main-a','F'),make('peer-b','M'),make('peer-c','M'),make('peer-d','F'),make('viewer-e','F'),make('peer-f','M')];
   e.state.members=people;e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,people[0].id);
   for(const p of people.slice(1)){N2.gainRapport(p.id,25);N2.profile(p.id).preferred3111=['hand'];}
   N2.lookup('peer-f').n2DisclosurePreference=false;
   N2.profile('main-a').personalBalance=2000;
   N2.save();N2Conversation.open(GameUI,N2.lookup('peer-b'));
  });
  const check=page.locator('#m3118ReplyHere'), yes=page.getByRole('button',{name:'同意分享偏好',exact:true}), no=page.getByRole('button',{name:'不分享',exact:true});
  assert.equal(await check.isChecked(),false);
  assert.equal(await yes.isVisible(),false);
  await check.check();
  assert.equal(await yes.isVisible(),true);
  assert.equal(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await yes.click();
  assert.deepEqual(await page.evaluate(()=>[N2.selectedId(),N2Conversation.learnedPreference('peer-b'),N2Conversation.unread('peer-b')]),['main-a','手交',0]);
  assert.equal(await page.evaluate(()=>N2Conversation.replyPreferenceHere('peer-b',false).ok),false);
  await page.evaluate(()=>N2Conversation.open(GameUI,N2.lookup('peer-c')));
  await page.getByRole('button',{name:'询问性交偏好',exact:true}).click();
  await page.getByText('已询问，等待对方决定是否分享。',{exact:true}).waitFor();
  await check.check();await no.click();
  assert.equal(await page.evaluate(()=>N2Conversation.learnedPreference('peer-c')),null);
  assert.deepEqual(await page.evaluate(()=>GameEngine.state.n2Conversation.requests.filter(r=>r.recipientId==='peer-c').map(r=>[r.status,Boolean(r.snapshot)])),[['declined',false]]);
  await page.evaluate(()=>{
   const before=JSON.stringify(GameEngine.state.n2Conversation),old=N2.save;N2.save=()=>false;
   try{
    if(N2Conversation.replyPreferenceHere('peer-d',true).ok||JSON.stringify(GameEngine.state.n2Conversation)!==before)throw Error('failure did not roll back');
   }finally{N2.save=old;}
   if(N2Conversation.replyPreferenceHere('peer-f',true).ok)throw Error('opt-out bypassed');
   if(N2.lookup('peer-b').privateCompanionIntimacyPreference!==undefined||BigInt(M3Experience.summary(GameEngine,'main-a').total)!==0n)throw Error('activity consent/statistics changed');
  });
  await page.getByRole('button',{name:'付费强制坦白偏好 · ¥500',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>[N2.balance('main-a'),N2Conversation.learnedPreference('peer-c'),
    GameEngine.state.n2Conversation.requests.find(r=>r.recipientId==='peer-c').status]),[1500,'手交','declined']);
  await page.evaluate(()=>{
   if(N2Conversation.forcePreference('peer-c',{source:'personal'}).ok)throw Error('duplicate fee');
   if(N2Conversation.forcePreference('peer-f',{source:'shared'}).ok)throw Error('wrong wallet');
   const old=N2.save;N2.save=()=>false;
   try{
    if(N2Conversation.forcePreference('peer-f',{source:'personal'}).ok||N2.balance('main-a')!==1500||N2Conversation.learnedPreference('peer-f'))
     throw Error('paid failure did not roll back');
   }finally{N2.save=old;}
   if(!N2Conversation.forcePreference('peer-f',{source:'personal'}).ok||N2.lookup('peer-f').n2DisclosurePreference!==false||
      N2.balance('main-a')!==1000)throw Error('paid mode changed voluntary settings or charged incorrectly');
  });
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>N2Conversation.learnedPreference('peer-b')),'手交');
  await page.evaluate(()=>N2.select(GameUI,'viewer-e'));
  assert.equal(await page.evaluate(()=>N2Conversation.learnedPreference('peer-b')),null);
  assert.equal(await page.evaluate(()=>N2Conversation.learnedPreference('peer-c')),null);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('M3.118 同屏分享或拒绝、旧来信兼容、无切换、权限校验与存档，4 个视口通过');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
