'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[320,720],[390,844],[844,390]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9154',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state&&GameUI.world&&window.N2Street);
   const ids=await p.evaluate(()=>{
    const e=GameEngine;
    const make=(name,gender,age)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
      name,gender,age,status:'single',orientation:'heterosexual',willingness:90,
      needsParentConfirm:false,isUnmarriedPregnant:false,job:'教师'
    });
    const a=make('林本人长姓名测试ABCDEFGHIJK','M',31),
      b=make('顾同行长姓名测试LONGNAME','F',28),c=make('另一个同行人','F',30),m=make('未成年人','F',17);
    e.state.members=[a,b,c,m];e.state.money=30000;e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    e.state.selectedMaleId=a.id;e.state.selectedFemaleId=b.id;
    CountyChronicle.setAdults(e,true);e.saveGame();GameUI.renderAll();
    return [a.id,b.id,c.id,m.id];
   });
   const html=s=>p.locator(s),go=key=>html('[data-n2-street='+key+']');
   await html('#n2ActorButton').click();await html('#n2ActorSelect').selectOption(ids[0]);await html('#n2ActorConfirm').click();
   await p.evaluate(ids=>{for(const person of N2.people()){if(ids.slice(1).includes(person.id))N2.recognize(person);}},ids);
   const balance=async()=>p.evaluate(()=>N2.profile(N2.actor().id).balance);
   const original=await balance();
   await html('#n2CommerceStreet').click();
   const sheet=html('#modalSheet');
   assert.equal(await html('.n2-storefront').count(),5);
   assert.match(await html('#n2StreetBalance').innerText(),/¥/);
   assert.equal(await html('#modalOverlay').getAttribute('aria-labelledby'),'n2StreetTitle');
   const fits=()=>sheet.evaluate(x=>x.scrollWidth<=x.clientWidth+1);
   assert(await fits());
   await go('shop').click();assert.equal(await html('#n2StreetTitle').innerText(),'华润商场');
   assert((await go('back').boundingBox()).height>=44);
   await go('fashion').click();assert.match(await sheet.innerText(),/本次应付.*¥85/s);
   await go('cancel').click();
   assert.equal(await balance(),original);
   assert.equal(await go('fashion').evaluate(e=>document.activeElement===e),true);
   await go('fashion').click();await go('confirm').click();
   assert.equal(await balance(),original-85);
   assert.match(await html('#n2StreetFeedback').innerText(),/已支付 ¥85/);
   await go('back').click();
   assert.equal(await go('shop').evaluate(e=>document.activeElement===e),true);

   await go('careers').click();await html('#n2CareerQuery').fill('没有这种职业987');
   assert.match(await html('#n2CareerJobMatches').innerText(),/^0 \/ /);
   assert.equal(await go('apply').isDisabled(),true);
   await html('#n2CareerQuery').fill('');
   const first=await html('#n2CareerJob option').nth(1).getAttribute('value');
   assert(first);
   await html('#n2CareerQuery').fill(first.slice(0,1));
   await html('#n2CareerJob').selectOption(first);
   await go('apply').click();await go('cancel').click();
   assert.equal(await html('#n2CareerJob').inputValue(),first);
   assert.equal(await html('#n2CareerQuery').inputValue(),first.slice(0,1));
   assert.equal(await p.evaluate(()=>N2.actor().job),'教师');
   await go('apply').click();await go('confirm').click();
   assert.equal(await p.evaluate(()=>N2.actor().job),first);
   assert.match(await html('#n2StreetFeedback').innerText(),/换为|职业|从事|工作/);
   assert(await fits());await go('back').click();

   await go('clinic').click();await go('temporary').click();await go('confirm').click();
   assert.match(await html('#n2StreetPanel .county-plan').innerText(),/防护.*7 天/);
   await go('back').click();await go('hotel').click();
   await html('#n2HotelQuery').fill('顾同行');
   assert.match(await html('#n2HotelGuestMatches').innerText(),/^1 \/ /);
   assert.equal(await html('#n2HotelGuest option[value="'+ids[3]+'"]').count(),0);
   await html('#n2HotelGuest').selectOption(ids[1]);
   const beforeHotel=await balance();
   await go('continue').click();
   assert.equal(await html('.n2-risk-options').count(),0);
   await html('#n2HotelActorAgree').check();
   assert.equal(await go('checkin').isDisabled(),true);
   await go('cancel').click();
   assert.equal(await html('#n2HotelQuery').inputValue(),'顾同行');
   assert.equal(await html('#n2HotelGuest').inputValue(),ids[1]);
   assert.equal(await balance(),beforeHotel);
   await go('continue').click();
   assert.equal(await html('#n2HotelActorAgree').isChecked(),false);
   await html('#n2HotelActorAgree').check();await html('#n2HotelGuestAgree').check();await go('checkin').click();
   assert.equal(await balance(),beforeHotel-120);
   assert.match(await sheet.innerText(),/双方分别同意/);
   await go('back').click();
   assert.equal(await go('hotel').evaluate(e=>document.activeElement===e),true);
   assert(await fits());
   assert.equal(await p.evaluate(()=>GameEngine.state.money),30000);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'persistent personal balance, in-place feedback, cancel/back, search and draft, age and independent protected consent');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
