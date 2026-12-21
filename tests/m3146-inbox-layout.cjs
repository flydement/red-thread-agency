'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9459/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.male.age=m.female.age=32;
    e.state.relationshipDisclosures=[{kind:'outside',incident:'qa146-received',pairId:'older-relationship',
       actorId:m.female.id,partnerId:m.male.id,quantity:1,day:1,forgiven:false,separated:false}];
    N2.select(GameUI,m.male.id);N2Life.open(GameUI,'inbox');
  });
  const box=p.locator('#n2Life'),sheet=p.locator('#modalSheet');
  assert(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  const shortcuts=box.locator('.m3146-inbox-shortcuts button');
  assert(await shortcuts.count()>=3);
  const [first,second]=await Promise.all([shortcuts.nth(0).boundingBox(),shortcuts.nth(1).boundingBox()]);
  assert.equal(first.y,second.y);assert(Math.abs(first.width-second.width)<1);
  assert.match(await box.locator('#n2LifeDisclosures').innerText(),/坦白与原谅.*1 条可原谅/s);
  await box.locator('#n2LifeDisclosures').click();
  const log=p.locator('#m3144ConfessionHistory');
  assert(await log.evaluate(e=>e.open&&document.activeElement===e.querySelector('summary')));
  assert.equal(await p.locator('#m3MarriageClose').innerText(),'返回个人来信');
  await log.locator('[data-m3144-forgive]').click();
  await p.locator('#m3MarriageClose').click();
  assert(await box.isVisible());
  await box.locator('#n2LifeDisclosures').click();
  assert(await p.locator('#m341Confession').evaluate(e=>e.open));
  await p.locator('#m3MarriageClose').click();
  await box.locator('#m3146DisclosureMail').click();
  assert(match(await p.locator('#n2DisclosureMail h2').innerText(),/资料来信/));
  await p.locator('#n2DisclosureClose').click();
  await box.locator('#m34LifeInvites').click();assert(await p.locator('#m34PartnerInvite').isVisible());
  await p.locator('#m317InviteBack').click();assert(await box.isVisible());
  await box.locator('#n2LifeClose').click();assert.equal(await box.isVisible(),false);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'inbox layout, forgiveness, mail and return routes');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
function match(s,re){return re.test(s);}
