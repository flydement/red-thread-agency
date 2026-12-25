'use strict';
// Every "choose a person" control shows the chosen face and opens a searchable list,
// including the ones whose option value is a relationship key instead of a person id.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[320,700],[390,844],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5StreetShow&&window.N2);
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);
   const mk=(id,name,g,job='教师')=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,job,orientation:'bisexual',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true});
   const me=mk('me','本人甲','F'),mate=mk('mate','爱人乙','M'),other=mk('other','旧友丙','M');
   s.members=[me,mate,other,...Array.from({length:9},(_,i)=>mk('p'+i,'友人'+i,i%2?'F':'M',i===7?'茶艺师':'教师'))];
   s.friends=[];s.marriages=[];s.day=40;s.period=2;for(const p of [me,mate,other])p.status='dating';
   s.dating=[{id:'d1',male:mate,female:me,affection:80,compatibility:80},{id:'d2',male:other,female:me,affection:70,compatibility:70}];
   N2.select(GameUI,'me');for(const p of s.members.slice(1)){N2.recognize(p);N2.gainRapport(p.id,40,{affection:false});}
   N2.profile('me').personalBalance=60000;e.saveGame();
  });
  const dialog=page.locator('#m3103PortraitPicker');
  const button=sel=>page.locator(sel+' + .m3103-picker-button');
  const fits=async()=>assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1),'no sideways scroll');

  // travel mate: nobody chosen yet, then found by job
  await page.evaluate(()=>M3Desk.open('trip'));
  await button('[data-trip-mate]').waitFor();
  assert.match(await button('[data-trip-mate]').innerText(),/自己一个人[\s\S]*选人/);await fits();
  await button('[data-trip-mate]').click();
  await dialog.locator('[data-m3103-search]').fill('茶艺师');
  assert.equal(await dialog.locator('[data-m3103-card]').count(),1);
  assert.equal(await dialog.locator('[data-m3103-card] :is(svg,img)').count(),1);
  await dialog.locator('[data-m3103-card]').click();
  assert.match(await button('[data-trip-mate]').innerText(),/友人7[\s\S]*换人/);
  assert.equal(await button('[data-trip-mate]').locator('.m3103-face :is(svg,img)').count(),1);
  assert(await button('[data-trip-mate]').evaluate(x=>x.getBoundingClientRect().height>=44));await fits();
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'trip.png'});

  // couples: two faces for one choice
  await page.evaluate(()=>M3AdultMoments.open());
  await button('#m3249Pair').waitFor();
  assert.equal(await button('#m3249Pair').locator('.m3103-face :is(svg,img)').count(),2);await fits();
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'pair.png'});
  await button('#m3249Pair').click();await dialog.locator('[data-m3103-search]').fill('旧友');
  await dialog.locator('[data-m3103-card]').click();
  assert.match(await button('#m3249Pair').innerText(),/旧友丙/);

  // street show: values are relationship keys
  await page.evaluate(()=>A5StreetShow.open());
  await button('#a5ShowMate').waitFor();await button('#a5ShowMate').click();
  await dialog.locator('[data-m3103-search]').fill('爱人乙');
  assert.equal(await dialog.locator('[data-m3103-card] :is(svg,img)').count(),1);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'show.png'});
  await dialog.locator('[data-m3103-card]').click();
  assert.match(await button('#a5ShowMate').innerText(),/爱人乙/);await fits();
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS person picker: faces on the button, search by job, couples and keyed choices');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
