'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9468/',{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
     const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
     const mk=(id,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id,name,age:29,gender:'F',status:'single'});
     e.state.members=[mk('set-1','编辑对象甲'),mk('set-2','编辑对象乙')];
     e.state.marriages=[];e.state.dating=[];e.state.friends=[];N2.select(GameUI,'set-1');N2.openOwnProfile(GameUI);
   });
   const $=s=>page.locator(s);
   assert.equal(await $('#m36Experience').count(),1);
   assert.equal(await $('#n2WalletSource,#m386ExperienceOptions,#m390FaithChoice').count(),0);
   await $('#n2OwnGoSettings').click();
   assert.equal(await $('#m36Experience').count(),0);
   assert.equal(await $('#n2WalletSource,#m386ExperienceOptions,#m390FaithChoice').count(),3);
   await page.evaluate(()=>{N2.select(GameUI,'');N2.settings(GameUI);});
   assert.equal(await $('#n2SettingsOpenProxy').isDisabled(),true);
   await $('#n2SettingsSubject').selectOption('set-1');
   await $('#n2SettingsProxyConsent').check();
   await $('#n2SettingsSubject').selectOption('set-2');
   assert.equal(await $('#n2SettingsProxyConsent').isChecked(),false);
   assert.equal(await $('#n2SettingsOpenProxy').isDisabled(),true);
   await $('#n2SettingsProxyConsent').check();await $('#n2SettingsOpenProxy').click();
   assert.match(await $('#n2SettingsScope').textContent(),/编辑对象乙/);
   assert.equal(await $('#n2AdultModeToggle').count(),0);
   await $('#n2WalletSource').selectOption('shared');
   await $('[data-n2-mypref=n2TalkPreference]').selectOption('no');
   await $('#n2SaveSettings').click();
   await $('#m390FaithFold > summary').click();
   await $('#m390FaithChoice').selectOption({label:'佛教'});await $('#m390FaithSave').click();
   const state=await page.evaluate(()=>[
     N2.selectedId(),N2.actor()?.id??null,N2.walletMode('set-1'),N2.walletMode('set-2'),
     N2.lookup('set-2').n2TalkPreference,N2.lookup('set-2').faith,CountyChronicle.adultsEnabled?.(GameEngine)??true
   ]);
   assert.deepEqual(state,['',null,'personal','shared',false,'佛教',true]);
   await $('#n2CloseSettings').click();assert.equal(await $('#n2SettingsOpenProxy').isDisabled(),true);
   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS separate archive/settings, explicit per-character approval and no identity switch',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
