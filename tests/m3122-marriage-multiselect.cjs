'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9444/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:32,gender,status:'single'});
   e.state.members=[make('spouse','M'),make('main','F'),make('outside','M')];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   const pair=e.sandboxInstantMarry().marriage;pair.male.relationshipConcern='easy';
   e.state.anonymousCounts={main:7};
   e.state.secretFamilyRecords=[{id:'birth',parentIds:['main','outside'],status:'born',neighborId:'incident',child:{id:'child-private',nickname:'不显示名字'}}];
   N2.select(GameUI,'main');N2.profile('main').personalBalance=19000;N2.save();
   M3Marriage.open(GameUI);
  });
  const panel=p.locator('#m341Confession');
  assert.equal(await panel.locator('select').count(),0);
  assert.ok(await panel.locator('[data-m3-confess=plain]').isDisabled());
  await panel.getByLabel(/匿名经历/).check();
  await panel.getByLabel(/未公开子女/).check();
  await panel.getByRole('button',{name:'金钱坦白 · ¥20,000'}).click();
  assert.match(await panel.locator('#m3122Selection').innerText(),/钱包不足/);
  assert.deepEqual(await p.evaluate(()=>[N2.balance('main','personal'),GameEngine.state.relationshipDisclosures?.length||0]),[19000,0]);
  await p.evaluate(()=>{N2.profile('main').personalBalance=30000;});
  assert.equal(await panel.locator('.m3122-disclosure-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);
  await panel.getByRole('button',{name:'金钱坦白 · ¥20,000'}).click();
  assert.match(await p.locator('#m3MarriageFeedback').innerText(),/已坦白 2 \/ 2.*20,000/);
  assert.deepEqual(await p.evaluate(()=>[N2.balance('main','personal'),...GameEngine.state.relationshipDisclosures.map(r=>[r.kind,r.quantity,RelationshipDisclosure.linkedFacts(GameEngine,r).length])]),[10000,['children',1,0],['anonymous',7,0]]);
  await p.evaluate(()=>{N2.select(GameUI,'spouse');M3Marriage.open(GameUI);});
  await p.getByText(/最近坦白/).click();
  assert.ok(await p.getByText(/收到坦白.*未公开子女人数（1 位）/).isVisible());
  assert.equal(await p.getByText('不显示名字',{exact:false}).count(),0);
  assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  assert.deepEqual(errors,[]); await p.close();
 }
 console.log('M3.122 多选、单列子女数量、余额预检、批次结算与移动端排版，4 个视口通过');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
