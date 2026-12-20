'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9323',{waitUntil:'domcontentloaded'});
  const ids=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   const newActor=name=>({...e.generateRandomCharacter('park',{gender:'F',youngAdult:true,forceRandom:true}),
     name,age:31,status:'single',isUnmarriedPregnant:false});
   const a=newActor('美容体验者'),b=newActor('另一位角色');e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);
   Object.assign(N2.profile(a.id),{personalBalance:4000,charm:96,appeal:96,flirt:98,bodyCare:{baseScore:915,equipped:{
     feet:{id:'fixture',name:'测试衣橱记录',points:60}
   },history:[]}});
   N2.save();return [a.id,b.id];
  });
  const id=ids[0],btn=key=>page.locator('[data-n2-street='+key+']');
  const read=()=>page.evaluate(id=>{
    const e=GameEngine,p=N2.profile(id),ch=N2.lookup(id);
    return {wallet:p.personalBalance,agency:e.state.money,body:M3Body.score(id),stats:[p.charm,p.appeal,p.flirt],
      mirror:[ch.charm,ch.appeal,ch.flirt],worn:M3Body.slots(id),history:M3Body.history(id),bag:N2Items.totalCount(id),preg:Boolean(ch.isUnmarriedPregnant)};
  },id);
  await page.locator('#n2CommerceStreet').click();
  assert.equal(await page.locator('.n2-storefront').count(),10);
  assert.equal(await page.evaluate(()=>SceneArt.getBakedScene('n2_shopping').width),1280);
  assert.match(await btn('beauty').innerText(),/美容医院/);
  await btn('beauty').click();assert.match(await page.locator('#n2StreetTitle').innerText(),/美容医院/);
  const before=await read();
  await btn('beauty-photon').click();
  assert.match(await page.locator('#n2StreetPanel').innerText(),/身体值 \+25 · 魅力 \+4/);
  await btn('beauty-cancel').click();assert.deepEqual(await read(),before);
  await btn('beauty-photon').click();await btn('beauty-confirm').click();
  const first=await read();
  assert.deepEqual({body:first.body,stats:first.stats,wallet:first.wallet,history:first.history.length},{body:1000,stats:[100,96,98],wallet:3550,history:1});
  assert(await btn('beauty-photon').isDisabled());assert(await btn('beauty-laser').isDisabled());
  await btn('beauty-contour').click();
  assert.match(await page.locator('#n2StreetPanel').innerText(),/身体值 \+0 · 性感值 \+4/);
  await btn('beauty-confirm').click();
  await btn('beauty-personal').click();
  assert.match(await page.locator('#n2StreetPanel').innerText(),/身体值 \+0 · 性感值 \+0 · 风骚值 \+2/);
  await btn('beauty-confirm').click();
  const after=await read();
  assert.deepEqual(after.stats,[100,100,100]);assert.deepEqual(after.mirror,after.stats);
  assert.equal(after.wallet,1400);assert.equal(after.agency,before.agency);assert.equal(after.bag,before.bag);
  assert.deepEqual(after.worn,before.worn);assert.equal(after.preg,false);
  assert.deepEqual(after.history.map(h=>[h.type,h.part,h.item,h.gain]),[
    ['service','pelvis','私处美容',0],['service','chest','胸部增大',0],['service','head','光子嫩肤',25]
  ]);
  await btn('beauty-history').click();
  assert.match(await page.locator('.m310-history').innerText(),/私处美容[\s\S]*美容医院[\s\S]*风骚值 \+2/);
  assert.equal(await page.locator('[data-m311-equipped]').count(),1);
  assert(await page.locator('#m310Body').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  await page.reload({waitUntil:'domcontentloaded'});assert.deepEqual(await read(),after);
  await page.evaluate(id=>{
    N2.select(GameUI,id);N2.profile(id).personalBalance=100;
    N2Street.openShop(GameUI,'beauty');
  },ids[1]);
  assert(await btn('beauty-laser').isDisabled());
  await page.evaluate(id=>{N2.profile(id).personalBalance=1000;N2Street.openShop(GameUI,'beauty');},ids[1]);
  await btn('beauty-laser').click();await btn('beauty-confirm').click();
  assert.equal(await page.evaluate(id=>M3Body.score(id),ids[1]),530);
  assert.equal(await page.evaluate(id=>M3Body.history(id)[0].part,ids[1]),'legs');
  assert.equal(await page.evaluate(id=>M3Body.score(id),id),1000);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',width,height,'9 storefronts, 4 services, caps, actual gains, cancellation, records, reload, personal funds and role isolation');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
