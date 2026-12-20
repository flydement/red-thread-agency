'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8923/M3/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<700}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const [a,b,c]=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),id,name,gender,age:26,status:'single',privateCompanionPreference:true});
    const a=make('m385-a','档案甲','F'),b=make('m385-b','档案乙','M'),c=make('m385-c','第三位姓名用于窄屏换行测试','M');
    e.state.members=[a,b,c];N2.select(GameUI,a.id);
    GameUI.showPrivateCompanionDesk({actorId:a.id});return [a.id,b.id,c.id];
   });
   const preview=page.locator('#pcSelectedPreview'),person=preview.locator('[data-pc-profile]'),select=page.locator('#pcTarget');
   assert.equal(await preview.count(),0);
   await select.selectOption(b);
   assert.equal(await person.getAttribute('data-pc-profile'),b);
   await person.locator('.avatar-thumb svg, .avatar-thumb img').first().waitFor();
   assert.match(await preview.innerText(),/0\/100/);
   assert.equal(await page.locator('#pcConfirm').isChecked(),false);
   await page.locator('#pcConfirm').check();
   assert.equal(await person.getAttribute('data-pc-profile'),b);
   assert.equal(await page.locator('#pcStart').isEnabled(),false);
   await person.click();
   const back=page.locator('#n2ClosePeerProfile');
   assert.equal(await back.innerText(),'返回私密伴侣台账');
   await back.click();
   assert.equal(await page.locator('#pcConfirm').isChecked(),true);
   assert.equal(await person.evaluate(el=>document.activeElement===el),true);
   assert.equal(await page.evaluate(()=>N2.selectedId()),a);
   await select.selectOption(c);
   assert.equal(await person.getAttribute('data-pc-profile'),c);
   assert.equal(await page.locator('#pcConfirm').isChecked(),false);
   await person.locator('.avatar-thumb svg, .avatar-thumb img').first().waitFor();
   assert.equal(await preview.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await select.selectOption('');
   assert.equal(await preview.count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'select, render avatar before confirming, profile return, switch, clear');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
