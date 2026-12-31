'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9188',{waitUntil:'domcontentloaded'});
  const id=await p.evaluate(()=>{
   const e=GameEngine,s=e.state,a=Object.assign(e.generateRandomCharacter('park',{youngAdult:true,forceRandom:true,gender:'F'}),{
     name:'实测记录',job:'教师',edu:'高中',status:'single',age:30,wealthTier:2,appTier:2,patience:65,trust:50,
     lifeAttrs:{housing:'父母同住自建房',habit:'偶尔应酬',car:'暂无车',family:'独生子女',savings:'略有存款'},
     occupationHistory:[{job:'翻译',to:'教师',date:'上个月'}],educationHistory:[{edu:'初中',to:'高中',date:'去年'}]
   });
   s.members=[a];s.marriages=[];s.dating=[];s.friends=[];s.money=5000;s.anonymousCounts={[a.id]:4};CountyChronicle.setAdults(e,true);
   GameUI.openCharacterProfileModal(a);e.saveGame();return a.id;
  });
  const l=s=>p.locator(s);
  assert.equal(await l('#profileActivityStats').evaluate(el=>el.open),false);
  await l('#profileActivityStats summary').click();
  const stats=await l('#profileActivityStats').innerText();
  assert.match(stats,/匿名交流\s+4 次/);
  await p.evaluate(id=>N2.select(GameUI,id),id);await l('#pane-matchboard .n2-person-card').click();
  assert.equal(await l('#modalSheet select,#modalSheet input').count(),0);
  await l('#profileActivityStats summary').click();assert.equal(await l('#profileActivityStats').innerText(),stats);
  if(!await l('#profilePersonalDetails').evaluate(el=>el.open??true))await l('#profilePersonalDetails > summary').click(); // 个人情况 is a fold
  assert.match(await l('#profilePersonalDetails').innerText(),/父母同住自建房/);
  assert.equal(await l('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  await l('#n2ProfileGoShop').click();
  await l('[data-n2-street=growth]').click();
  await l('#n2GrowthType').selectOption('travel');await l('#n2GrowthOption').selectOption('有电动车通勤');
  await l('#n2GrowthApply').click();
  assert.match(await l('#n2GrowthFeedback').innerText(),/850/);
  assert.deepEqual(await p.evaluate(()=>[N2.actor().lifeAttrs.car,N2.balance(),GameEngine.state.money]),['有电动车通勤',19150,5000]);
  assert.equal(await l('#n2GrowthType option[value=education]').count(),0);
  await l('#n2GrowthBack').click();await l('[data-n2-street=back]').click();
  await l('[data-n2-street=school]').click();
  await l('[data-n2-street=school-course-0]').click();await l('[data-n2-street=confirm]').click();
  assert.match(await l('#n2StreetFeedback').innerText(),/7 天后/);
  assert.equal(await l('[data-n2-street=school-finish]').count(),0);
  assert.equal(await p.evaluate(()=>N2Growth.finish().ok),false);
  await p.evaluate(()=>{GameEngine.state.day+=7;N2Street.school(GameUI);});
  await l('[data-n2-street=school-finish]').click();
  assert.match(await l('#n2StreetFeedback').innerText(),/已结业.*大专/ /* the repeat-finish note was folded into the receipt */);
  assert.deepEqual(await p.evaluate(()=>[N2.actor().edu,N2.balance(),GameEngine.state.money]),['大专',17350,5000]);
  await p.evaluate(()=>GameUI.closeModal());
  await l('#pane-matchboard .n2-person-card').click();
  await l('#profilePersonalDetails > summary').click();
  assert.match(await l('#profilePersonalDetails').innerText(),/有电动车通勤/);
  await l('#modalSheet summary').filter({hasText:'履历与当前关系'}).click();
  assert.match(await l('#modalSheet').innerText(),/高中 → 大专/);
  await p.reload({waitUntil:'domcontentloaded'});
  assert.equal(await p.evaluate(()=>N2.actor().edu),'大专');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'matching personal/office stats, read-only dossier, paid transport and delayed education');
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
