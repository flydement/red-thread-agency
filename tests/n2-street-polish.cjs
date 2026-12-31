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
   // M3.114/A5.192 regrouped the street: 14 daytime storefronts in three sections, plus a separate adult night section.
   assert.equal(await html('.n2-storefront[data-n2-street]').count(),14);
   assert.match(await html('#n2StreetBalance').innerText(),/¥/);
   assert.equal(await html('#modalOverlay').getAttribute('aria-labelledby'),'n2StreetTitle');
   const fits=()=>sheet.evaluate(x=>x.scrollWidth<=x.clientWidth+1);
   assert(await fits());
   await go('shop').click();assert.equal(await html('#n2StreetTitle').innerText(),'华润商场');
   assert((await go('back').boundingBox()).height>=44);
   // M3.114 (e28b268) made simple mall items one-tap purchases without a confirmation dialog.
   await go('fashion').click();
   assert.equal(await html('#m344PurchaseDialog').count(),0);
   assert.equal(await balance(),original-85);
   assert.equal(await go('fashion').evaluate(e=>document.activeElement===e),true);
   assert.match(await html('#n2StreetFeedback').innerText(),/已支付 ¥85/);
   await go('back').click();
   assert.equal(await go('shop').evaluate(e=>document.activeElement===e),true);

   // M3.127 (a555521) replaced the career <select> and confirm step with a searchable, paged button list.
   await go('careers').click();await html('#n2CareerQuery').fill('没有这种职业987');
   assert.match(await html('#m3127CareerCount').innerText(),/没有符合条件的职业/);
   assert.equal(await html('[data-m3127-job]').count(),0);
   assert.equal(await go('apply').isDisabled(),true);
   await html('#n2CareerQuery').fill('');
   const first=await html('[data-m3127-job]').first().getAttribute('data-m3127-job');
   assert(first);
   await html('#n2CareerQuery').fill(first.slice(0,1));
   await html('[data-m3127-job="'+first+'"]').click();
   assert((await html('#m3127CareerSelected').innerText()).includes('已选：'+first));
   await go('back').click();await go('careers').click();
   assert.equal(await html('#n2CareerQuery').inputValue(),first.slice(0,1));
   assert.equal(await html('[data-m3127-job="'+first+'"]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.evaluate(()=>N2.actor().job),'教师');
   await go('apply').click();
   assert.equal(await p.evaluate(()=>N2.actor().job),first);
   assert.match(await html('#n2StreetFeedback').innerText(),/换为|职业|从事|工作/);
   assert(await fits());await go('back').click();

   await go('clinic').click();await go('temporary').click(); // clinic purchases are one-tap (buy(), no dialog)
   assert.match(await html('#n2StreetPanel .county-plan').first().innerText(),/防护.*7 天/);
   await go('back').click();await go('hotel').click();
   // Hotel picker now supports up to three companions (n2HotelGuest/2/3) without a separate match counter;
   // guest consent checkboxes are per-companion (n2HotelGuestAgree_<i>).
   await html('#n2HotelQuery').fill('顾同行');
   assert.equal(await html('#n2HotelGuest option[value="'+ids[1]+'"]').count(),1);
   assert.equal(await html('#n2HotelGuest option[value="'+ids[2]+'"]').count(),0);
   assert.equal(await html('#n2HotelGuest option[value="'+ids[3]+'"]').count(),0);
   await html('#n2HotelQuery').fill('');
   assert.equal(await html('#n2HotelGuest option[value="'+ids[3]+'"]').count(),0);
   await html('#n2HotelQuery').fill('顾同行');
   await html('#n2HotelGuest').selectOption(ids[1]);
   const beforeHotel=await balance(),hotelFee=await p.evaluate(()=>N2.adultFee?.(N2.actor().id,120)??120);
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
   await html('#n2HotelActorAgree').check();await html('#n2HotelGuestAgree_0').check();await go('checkin').click();
   assert.equal(await balance(),beforeHotel-hotelFee);
   assert.match(await sheet.innerText(),/全体参与者分别同意/);
   // The check-in receipt returns to the hotel picker first, then to the street.
   await go('back').click();await html('#n2HotelQuery').waitFor();await go('back').click();
   assert.equal(await go('hotel').evaluate(e=>document.activeElement===e),true);
   assert(await fits());
   assert.equal(await p.evaluate(()=>GameEngine.state.money),30000);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'persistent personal balance, in-place feedback, cancel/back, search and draft, age and independent protected consent');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
