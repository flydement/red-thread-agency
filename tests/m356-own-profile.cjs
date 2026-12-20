'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height},isMobile:width<=390,hasTouch:width<=390}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const person=await p.evaluate(()=>{
   GameEngine.enterSandbox('fresh');CountyChronicle.setAdults(GameEngine,true);
   const a={...GameEngine.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),name:'版式测试',gender:'F',age:30,status:'single',isForeign:false,intimacyStatus:'unknown',intimacyConfirmed:false,sexualHistoryLocked:false,isUnmarriedPregnant:false,isPregnant:false};
   GameEngine.state.members=[a];N2.select(GameUI,a.id);
   N2.profile(a.id).m332SelfDescription={unlocked:true,choice:'record'};
   return a.id;
  });
  const l=s=>p.locator(s);
  await l('#n2OwnProfileBtn').click();
  const metrics=await l('#modalSheet').evaluate(sheet=>{
   const q=s=>sheet.querySelector(s), css=(s,k)=>getComputedStyle(q(s))[k];
   const rect=s=>q(s).getBoundingClientRect();
   return {size:css('#m354MeetupsProfile > summary','fontSize'),ref:css('#m348Profile > summary','fontSize'),
    height:rect('#m354MeetupsProfile > summary').height,refHeight:rect('#m348Profile > summary').height,
    weight:css('#m354MeetupsProfile > summary','fontWeight'),refWeight:css('#m348Profile > summary','fontWeight'),
    buttonFonts:['#m310Appearance','#n2ProfileFavToggle','#n2ProfileToggleNoEx','#n2ProfileToggleIntl'].map(s=>css(s,'fontSize')),
    buttonHeights:['#m310Appearance','#n2ProfileFavToggle','#n2ProfileToggleNoEx','#n2ProfileToggleIntl'].map(s=>rect(s).height),
    fit:sheet.scrollWidth<=sheet.clientWidth+1};
  });
  assert.equal(metrics.size,metrics.ref);
  assert.equal(metrics.height,metrics.refHeight);
  assert.equal(metrics.weight,metrics.refWeight);
  assert.ok(parseFloat(metrics.size)>=15);
  assert.equal(new Set(metrics.buttonFonts).size,1);
  assert.ok(metrics.buttonHeights.every(h=>h>=44));
  assert.equal(metrics.buttonHeights[0],metrics.buttonHeights[1]);
  assert.equal(metrics.buttonHeights[2],metrics.buttonHeights[3]);
  assert.ok(metrics.fit);
  await l('#m354MeetupsProfile > summary').click();
  assert.match(await l('#m354MeetupsProfile').innerText(),/已赴约 0 次/);
  assert.ok(parseFloat(await l('#m354MeetupsProfile > p').first().evaluate(el=>getComputedStyle(el).fontSize))>=15);
  await l('#n2ProfilePrivateHistory > summary').click();
  const rows=await l('#n2ProfilePrivateHistory').evaluate(el=>{
   const r=s=>el.querySelector(s).getBoundingClientRect();
   const selectors=['n2ProfileAnonVote','n2ProfilePrivateSelect','m332SelfDescription'];
   const labels=selectors.map(id=>r('label[for='+id+']'));
   return {anon:r('#n2ProfileAnonVoteSave').bottom,original:labels[1].top,originalBottom:r('#n2ProfilePrivateSelect').bottom,
    self:labels[2].top,fit:el.scrollWidth<=el.clientWidth+1,labels:labels.map(x=>x.height)};
  });
  assert.ok(rows.original>rows.anon);
  assert.ok(rows.self>rows.originalBottom);
  assert.ok(rows.fit);
  await l('#n2ProfileAnonVote').selectOption('no');await l('#n2ProfileAnonVoteSave').click();
  assert.equal(await p.evaluate(id=>AnonymousLedger.preference(N2.lookup(id)),person),false);
  await l('#n2ProfilePrivateSelect').selectOption('none');await l('#n2ProfilePrivateSave').click();
  assert.equal(await p.evaluate(id=>PrivateHistory.status(N2.lookup(id),GameEngine),person),'none');
  const option=await l('#m332SelfDescription option').evaluateAll(els=>els.find(o=>o.value!=='record').value);
  await l('#m332SelfDescription').selectOption(option);await l('#m332SelfDescriptionSave').click();
  assert.equal(await p.evaluate(id=>M3Beauty.selfDescription(id),person),option);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'matching folds and paired buttons, separate readable rows, all three save controls');
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
