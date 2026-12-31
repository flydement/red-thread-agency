'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(6000);
   p.on('dialog',d=>d.accept());
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.addInitScript(()=>localStorage.setItem('red_thread_agency_save_v1','keep-production'));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9154',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>GameEngine.state&&GameUI.world);
   const ids=await p.evaluate(()=>{
    const e=GameEngine;
    const make=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
       name,gender,age:30,status:'single',orientation:'heterosexual',willingness:90,anonymousPreference:true,
       anonymousPregnancyPreference:true,needsParentConfirm:false,isUnmarriedPregnant:false,job:'教师'
    });
    const a=make('林测试','M'),b=make('吴同行','F');
    e.state.members=[a,b];e.state.money=30000;e.state.marriages=[];e.state.dating=[];e.state.friends=[];
    e.state.selectedMaleId=a.id;e.state.selectedFemaleId=b.id;
    CountyChronicle.setAdults(e,true);e.saveGame();GameUI.renderAll();
    return [a.id,b.id];
   });
   const html=s=>p.locator(s);
   const toolbar=html('#n2ActorButton');
   assert.match(await toolbar.innerText(),/红娘/);
   await toolbar.click();await html('#n2ActorSelect').selectOption(ids[0]);await html('#n2ActorConfirm').click();
   assert.match(await toolbar.innerText(),/林测试/);
   assert.equal(await p.evaluate(()=>GameUI.world.entities.some(x=>x.id==='n2-matchmaker')),true);
   assert.equal(await html('#pauseOrdersBtn').isVisible(),false);
   await html('.n2-person-card').first().click();
   assert.match(await html('#modalSheet').innerText(),/我的档案.*林测试/);
   assert.equal(await html('#modalSheet input, #modalSheet select').count(),0);
   await html('#n2CloseProfileTop').click();
   await html('#n2CommerceStreet').click();assert.ok(await html('.n2-storefront').count()>=5); // the street keeps adding shops
   assert.equal(await html('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
   await html('[data-n2-street=clinic]').click();
   // M3.114 (e28b268): simple purchases complete on the button, without a confirm dialog.
   await html('[data-n2-street=temporary]').click();
   assert.equal(await p.evaluate(id=>N2.protected(id),ids[0]),true);
   assert.equal(await p.evaluate(()=>FamilyLife.canFatherBirth(N2.actor())),false);
   await html('[data-n2-street=back]').click();await html('[data-n2-street=shop]').click();
   await html('[data-n2-street=fashion]').click();
   assert.equal(await p.evaluate(()=>N2.profile(N2.actor().id).charm),55);
   await html('[data-n2-street=back]').click();await html('[data-n2-street=careers]').click();
   // M3.127 (a555521): careers are picked from a searchable button list and applied without a confirm dialog.
   const job=await html('[data-m3127-job]').filter({hasNotText:/教师/}).first().getAttribute('data-m3127-job');
   await html('[data-m3127-job="'+job+'"]').click();await html('[data-n2-street=apply]').click();
   await p.waitForFunction(job=>N2.actor().job===job,job);
   assert.equal(await p.evaluate(()=>N2.actor().job),job);
   await html('[data-n2-street=back]').click();await html('[data-n2-street=close]').click();
   await html('.desk-tabs [data-tab=dossiers]').click();
   await html('#pane-dossiers .n2-person-card').first().click();
   await html('[data-n2-relative=talk]').click();
   assert.ok(await p.evaluate(id=>N2.known(id),ids[1]));
   await p.evaluate(()=>GameUI.closeModal());
   await html('#n2CommerceStreet').click();await html('[data-n2-street=hotel]').click();
   await html('#n2HotelGuest').selectOption(ids[1]);await html('[data-n2-street=continue]').click();
   assert.equal(await html('#n2HotelGuestRisk').count(),0,'protection removes risk option');
   await html('#n2HotelActorAgree').check();assert.equal(await html('[data-n2-street=checkin]').isDisabled(),true);
   await html('[id^=n2HotelGuestAgree]').first().check();await html('[data-n2-street=checkin]').click(); // consent is per companion (n2HotelGuestAgree_<i>)
   assert.match(await html('#modalSheet').innerText(),/已入住/);
   await p.evaluate(()=>GameUI.closeModal());
   await html('.desk-tabs [data-tab=manage]').click();await html('#pane-manage [data-n2-section=anonymous]').click();
   const pick=html('[data-anonymous-person]').first();
   assert.equal(await pick.inputValue(),ids[0]);assert.equal(await pick.isDisabled(),true);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),30000);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.match(await toolbar.innerText(),/林测试/);
   assert.equal(await p.evaluate(id=>N2.protected(id),ids[0]),true);
   assert.equal(await p.evaluate(()=>localStorage.getItem('red_thread_agency_save_v1')),'keep-production');
   await toolbar.click();await html('#n2ActorSelect').selectOption('');await html('#n2ActorConfirm').click();
   assert.match(await toolbar.innerText(),/红娘/);
   assert.equal(await html('#pauseOrdersBtn').isVisible(),true);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'actor, protected consensual hotel, checkout, jobs, social, anonymous identity, independent save');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
