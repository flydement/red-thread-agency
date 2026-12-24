'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{GameUI.openStandardModal({title:'普通界面测试',viewKey:'test-normal',body:Array.from({length:40},(_,i)=>'<p>普通记录 '+i+'</p>').join(''),footer:'<button type="button" class="btn-primary">确认操作</button>'});});
  const result=await p.locator('#modalSheet').evaluate(sheet=>{
   const body=sheet.querySelector('[data-r4-scroll-region]'),header=sheet.querySelector('header'),footer=sheet.querySelector('footer');
   const initial=[header.getBoundingClientRect().top,footer.getBoundingClientRect().bottom];body.scrollTop=body.scrollHeight;
   const out=[header.getBoundingClientRect().top,footer.getBoundingClientRect().bottom],bounds=sheet.getBoundingClientRect();
   return initial[0]===out[0]&&initial[1]===out[1]&&out[0]>=0&&out[1]<=innerHeight&&body.scrollTop>0&&bounds.width<=innerWidth&&body.scrollWidth<=body.clientWidth+2;
  });assert(result,'fixed header/footer and independent body scrolling');
  await p.locator('[data-standard-modal-close]').click();
  await p.locator('#n2ActorButton').click();
  assert(await p.locator('#n2ActorConfirm').isVisible());
  await p.locator('#n2ActorCancel').click();
  await p.evaluate(()=>M3Desk.open('town'));
  assert(await p.locator('[data-standard-modal-close]').isVisible());
  assert(await p.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  await p.locator('[data-standard-modal-close]').click();
  assert.deepEqual(errors,[]);await p.close();console.log('PASS standard modal layout',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
