'use strict';
// 18-20 pupils stay out of adult play systems that the desk already blocks.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  try{
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**',r=>r.abort());
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>window.GameEngine?.state&&window.PrivateCompanion&&window.PrivateHistory&&window.N2);
    const out=await page.evaluate(()=>{
      const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
      const make=(id,age,job,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age,job,gender,status:'single',romanticPreference:'any',n2RelationshipPreference:true,n2TalkPreference:true,privateDailyIntimacyPreference:true,privateCompanionPreference:true,privateCompanionSocialPreference:true,neighborAffairPreference:true,needsParentConfirm:false,countyHouseholdPressure:false,health:90,marital:'未婚'});
      const pupil=make('pupil',19,'县中复读青年','F'),peer=make('peer',26,'店员','M'),adult=make('adult',19,'快递员','F');
      e.state.members=[pupil,peer,adult];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
      e.state.privateCompanionThreads=[];e.state.privateCompanionSocial=[];
      N2.recognize(peer);N2.recognize(pupil);N2.recognize(adult);
      return {
        grown:[PrivateHistory.grown(pupil),PrivateHistory.grown(peer),PrivateHistory.grown(adult),A5AdultDesk.ageOk(pupil)],
        companion:[PrivateCompanion.social(e,'pupil','peer','topic','everyday').ok,PrivateCompanion.social(e,'adult','peer','topic','everyday').ok,PrivateCompanion.snapshot(e,'pupil').people.some(p=>p.id==='peer'),PrivateCompanion.snapshot(e,'adult').people.some(p=>p.id==='peer')],
        record:[PrivateHistory.recordMany(e,[pupil,peer],{activity:'hotel'}),PrivateHistory.recordMany(e,[adult,peer],{activity:'hotel'})],
        hotel:[Boolean(window.M3Experience.allowed(e,pupil,peer)),Boolean(window.M3Experience.allowed(e,adult,peer))]
      };
    });
    assert.deepEqual(out.grown,[false,true,true,false]);
    assert.deepEqual(out.companion,[false,true,false,true]);
    assert.deepEqual(out.record,[false,true]);
    assert.deepEqual(out.hotel,[false,true]);
    assert.deepEqual(errors,[]);
    console.log('PASS pupil gates for companion, desk, hotel eligibility and experience writes');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
