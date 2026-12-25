'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,name,gender,age)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
    id,name,gender,age,status:'single',job:'教师',n2TalkPreference:true,n2OutingPreference:true,countyHouseholdPressure:false});
   const a=mk('chooser-a','赵本人','F',29),other=Array.from({length:7},(_,i)=>mk('chooser-m'+i,'王男'+i,'M',30+i));
   e.state.members=[a,...other,mk('chooser-b','王女甲','F',44),mk('chooser-c','李女乙','F',42)];
   e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);
   for(const q of e.state.members.slice(1)){N2.recognize(q);N2.gainRapport(q.id,55,{affection:false});}
   N2.chooser(GameUI);
  });
  const picker=p.locator('#n2ActorSelect'),roleGender=p.locator('#n2ActorGender'),roleSearch=p.locator('#n2ActorSearch'),modal=p.locator('#m3103PortraitPicker');
  await roleGender.selectOption('M');assert.equal(await p.locator('#n2ActorConfirm').isDisabled(),true);
  assert.equal(await picker.locator('option[value="chooser-b"]').count(),0);
  await roleSearch.fill('王男6');assert.equal(await picker.locator('option[value="chooser-m6"]').count(),1);
  assert.equal(await picker.locator('option[value="chooser-m5"]').count(),0);
  await roleSearch.clear();await roleGender.selectOption('');assert.equal(await picker.inputValue(),'chooser-a');
  await p.locator('#n2ActorSelect + .m3103-picker-button').click();
  const btn=g=>modal.locator('[data-m3103-gender="'+g+'"]'),cards=modal.locator('[data-m3103-card]'),search=modal.locator('[data-m3103-search]');
  await btn('M').click();assert.match(await modal.locator('[data-m3103-status]').innerText(),/符合 7 项.*仍保留/);
  assert.equal(await cards.count(),6);assert((await cards.allTextContents()).every(x=>x.includes('男')&&!x.includes('女')));
  await modal.locator('[data-m3103-page="1"]').click();assert.equal(await cards.count(),1);
  assert.equal(await picker.inputValue(),'chooser-a');
  await search.fill('王男6');assert.equal(await cards.count(),1);
  await btn('F').click();assert.equal(await cards.count(),0);
  await search.fill('王');assert.equal(await cards.count(),1);
  assert(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await modal.getByRole('button',{name:/王女甲/}).click();assert.equal(await picker.inputValue(),'chooser-b');
  assert.equal(await p.evaluate(()=>N2.actor().id),'chooser-a','only draft changes until confirmation');
  await p.evaluate(()=>N2Life.open(GameUI,'invite'));
  const invite=p.locator('#n2LifePeer');const retained=await invite.inputValue();
  await p.locator('#n2LifePeer + .m3103-picker-button').click();
  await btn('F').click();await search.fill('44');
  assert.equal(await cards.count(),1);assert.match(await cards.first().innerText(),/王女甲/);
  assert.equal(await invite.inputValue(),retained);await cards.first().click();
  assert.equal(await invite.inputValue(),'chooser-b');
  assert.deepEqual(errors,[]);await p.close();console.log('PASS combined gender/text, pagination, draft preservation, role and outing',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
