const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9019',{waitUntil:'domcontentloaded'});
   const mid=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.unrevealedSecrets=[];m.female.name='测试配偶';
    Object.assign(m.female,{age:29,gender:'F'});GameUI.renderAll();GameUI.setTab('marriages');return m.id;
   });
   const avatar=p.locator(`.married-avatar-wrap[data-profile-married="${mid}:female"]`);
   await avatar.click();
   const sheet=p.locator('#modalSheet');
   for(const key of ['profilePrivateHistory','profileSpousePregnancy','portraitCloset','profilePersonalDetails','profileMarriedChat','profileSpouseIntimacy','profileAttributeEditor']){
    const details=sheet.locator('#'+key),summary=details.locator(':scope > summary');
    assert.equal(await details.evaluate(el=>el.open),false,key);
    assert.equal(await details.evaluate(el=>el.classList.contains('profile-fold')),true,key);
    const metrics=()=>summary.evaluate(el=>[getComputedStyle(el).borderRadius,el.getBoundingClientRect().height,
      getComputedStyle(el,'::after').transform,getComputedStyle(el).backgroundColor]);
    const shut=await metrics();assert.ok(shut[1]>=44,key);
    await summary.click();
    assert.equal(await details.evaluate(el=>el.open),true,key);
    const open=await metrics();assert.notEqual(shut[2],open[2],key);assert.equal(shut[3],open[3],key);
    const overflow=await details.evaluate(el=>el.scrollWidth-el.clientWidth);
    assert.ok(overflow<=1,key+' overflows by '+overflow+'px at '+width);
    await summary.press('Enter');
    assert.equal(await details.evaluate(el=>el.open),false,key);
   }
   const colors=await sheet.locator('.profile-fold > summary').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).backgroundColor));
   assert.equal(new Set(colors).size,1);
   assert.equal(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'uniform profile folds, default states, touch, keyboard, no overflow');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
