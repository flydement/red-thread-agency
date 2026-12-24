'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world);
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender,age,x={})=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),id,name:id,gender,age,status:'single',marital:'未婚',orientation:'hetero',mainTrait:'romantic',privateDailyIntimacyPreference:true,countyHouseholdPressure:false,needsParentConfirm:false,...x});
   e.state.dating=[];e.state.marriages=[];e.state.friends=[];e.state.members=[mk('lead','F',28),mk('kid','F',17),mk('lead2','F',30)];
   e.state.currentScene='park';
   e.state.sceneCandidates={park:[mk('ok','M',30),mk('teen','M',17),mk('pupil','M',18,{job:'县中复读青年'}),mk('no','M',30,{privateDailyIntimacyPreference:false}),mk('wed','M',30,{marital:'已婚'}),mk('girl','F',30)]};
   M3Desk.open('moments');
  });
  await page.locator('[data-m3251-mode=strangers]').click();
  assert.deepEqual(await page.locator('#m3251Lead option').evaluateAll(x=>x.map(o=>o.value)),['lead','lead2']);
  assert.deepEqual(await page.locator('[data-m3251-meet]').evaluateAll(x=>x.map(o=>o.dataset.m3251Meet)),['ok','wed']);
  await page.locator('[data-m3251-meet=ok]').click();
  await page.locator('[data-m3251-act=hello]').click();
  assert.match(await page.locator('.a5m-result').innerText(),/心动 \+12（当前 28）/);
  assert(await page.locator('[data-m3251-act=night]').isDisabled());assert(await page.locator('#m3251Love').isDisabled());
  assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const out=await page.evaluate(()=>{
   const e=GameEngine;e.state.members=e.state.members.filter(p=>p.id!=='lead2');const total=id=>Number(M3Experience.summary(e,id).total),M=M3Strangers,o={},go=k=>M.act(e,'lead',k).ok,f=()=>e.state.m3Flings[0];
   // 街景刷新与存读档后，陌生人还在
   e.refreshSceneCandidates('park');o.reload=e.importSaveJSON(e.exportSaveJSON()).ok&&f().stranger.id==='ok';
   o.early=[go('night'),M.love(e,'lead').ok];
   o.cap=[go('drink'),go('gaze'),go('close')];e.state.day++;const before=[total('lead'),total('ok')];
   o.steps=[go('close'),go('kiss'),go('night')];o.nights=f().nights;o.counts=[total('lead')-before[0],total('ok')-before[1]];
   e.state.day++;f().stranger.age=17;o.minor=go('hello');f().stranger.age=30;
   f().stranger.privateDailyIntimacyPreference=false;o.unwilling=M.love(e,'lead').ok;f().stranger.privateDailyIntimacyPreference=true;
   const save=e.saveGame,money=e.state.money;
   e.saveGame=()=>{throw Error('disk');};try{o.fail=M.love(e,'lead').ok;}catch{o.fail=false;}e.saveGame=save;
   o.rollback=[e.state.dating.length,e.state.m3Flings.length,e.state.members.some(p=>p.id==='lead')];
   const r=M.love(e,'lead');o.love=[r.ok,e.state.dating.length,e.state.dating[0]?.male.id,e.state.dating[0]?.female.id,e.state.m3Flings.length,e.state.members.some(p=>p.id==='lead'),e.state.money===money];
   o.next=[M.leads(e).length,M3AdultMoments.pairs(e).length,e.dateDatingCouple(e.state.dating[0].id).ok];
   // 有伴侣的人也能邂逅；相爱后是私密伴侣，原来的交往不受影响
   e.state.day++;e.state.sceneCandidates={park:[{...JSON.parse(JSON.stringify(e.state.dating[0].male)),id:'wed2',name:'wed2',status:'single',marital:'已婚'}]};
   o.taken=[M.leads(e).map(p=>p.id).sort().join(),M.meet(e,'lead','wed2').ok];
   e.state.m3Flings=[{...f(),spark:60}];const n=total('lead');o.takenNight=[go('night'),total('lead')-n];
   e.state.m3Flings=[{...f(),spark:90}];o.lover=[M.love(e,'lead').ok,e.state.m3Flings.length,PrivateCompanion.linked(e,'lead').map(x=>x.person.id+x.value).join(),e.state.dating.length,e.state.dating[0].male.id,e.state.members.some(p=>p.id==='wed2')];
   e.settleNewDay();o.again=e.importSaveJSON(e.exportSaveJSON()).ok&&e.state.dating.length===1;
   return o;
  });
  assert.deepEqual(out,{reload:true,early:[false,false],cap:[true,true,false],steps:[true,true,true],nights:1,counts:[1,1],minor:false,unwilling:false,fail:false,rollback:[0,1,true],
   love:[true,1,'ok','lead',0,false,true],next:[2,1,true],taken:['lead,ok',true],takenNight:[true,1],lover:[true,0,'wed290',1,'ok',false],again:true});
  assert.deepEqual(errors,[]);console.log('PASS m3251 strangers');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
