'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9466/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,gender,age:29,status:'single',anonymousPreference:true,n2TalkPreference:true});
    const people=[make('role151','F'),make('high151','M'),make('low151','M'),make('closed151','F')];
    e.state.members=people;e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    N2.select(GameUI,'role151');N2.setEnergy('role151',100);
    for(const [id,willing] of [['high151',95],['low151',20],['closed151',0]]){
      N2.profile(id).anonymousPrefs151={willing,cap:5,modes:['safe','paid_safe','risk','guaranteed']};
    }
    N2.save();
  });
  await p.locator('#n2PersonalSettings').click();
  const prefs=p.locator('#m3151AnonPrefs');await prefs.locator('summary').click();
  assert(await prefs.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await prefs.locator('#m3151AnonWilling').evaluate(el=>{el.value=80;el.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await prefs.locator('#m3151AnonLevel').innerText(),'80/100');
  await prefs.locator('#m3151AnonCap').selectOption('2');
  for(const mode of ['paid_safe','risk','guaranteed'])await prefs.locator('[data-m3151-anon-mode='+mode+']').uncheck();
  await p.locator('#n2SaveSettings').click();
  const rules=await p.evaluate(()=>AnonymousLedger.anonRules(GameEngine,'role151'));
  assert.deepEqual(rules,{willing:80,cap:2,modes:['safe']});
  const checks=await p.evaluate(()=>{
    const e=GameEngine,a='role151',b='high151',c='low151',d='closed151';
    const count=()=>AnonymousLedger.countForPerson(e,a);
    const cash=N2.balance(a,'personal'),energy=N2.getEnergy(a);
    const begin=(ids,mode,yes=true)=>AnonymousLedger.begin(e,ids,mode,{confirmedWilling:yes});
    const large=begin([a,b,c],'safe'),wrong=begin([a,b],'paid_safe'),declined=begin([a,d],'safe'),unconfirmed=begin([a,b],'safe',false);
    return [large.msg,wrong.msg,declined.msg,unconfirmed.msg,count(),cash===N2.balance(a,'personal'),energy===N2.getEnergy(a)];
  });
  assert.match(checks[0],/人数.*上限/);assert.match(checks[1],/不接受.*付费安全/);
  assert.match(checks[2],/谢绝/);assert.match(checks[3],/明确自愿/);assert.deepEqual(checks.slice(4),[0,true,true]);
  await p.evaluate(()=>{GameUI.closeModal();GameUI.manageSubTab='anonymous';GameUI.setTab('manage');});
  await p.locator('#anonymousAutoMatch').click();
  const picks=p.locator('[data-anonymous-person]');
  assert.equal(await picks.nth(1).inputValue(),'high151');
  assert.equal(await p.locator('#anonymousWilling').isChecked(),false);
  assert.match(await p.locator('#m3151AnonModes').innerText(),/本组可选：免费安全交流/);
  await p.locator('#anonymousWilling').check();
  assert(await p.locator('[data-anonymous-mode=paid_safe]').isDisabled());
  await p.locator('[data-anonymous-mode=safe]').click();
  assert.equal(await p.evaluate(()=>AnonymousLedger.countForPerson(GameEngine,'role151')),1);
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await p.evaluate(()=>AnonymousLedger.anonRules(GameEngine,'role151')),rules);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'saved preference, matching priority, bounds, no implied consent');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
