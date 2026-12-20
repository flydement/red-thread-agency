'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[],fetched=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(/retro67-(ribbon|copper)\.webp/.test(r.url()))fetched.push(r.status());});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  const base=process.env.BASE_URL;await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const set=Object.entries(PORTRAIT_RETRO);
   const female={id:'f_ribbon_audit',gender:'F',age:29};
   const options=PortraitEngine.getTemplatesByGender('F',female);
   if(set.length!==10||set.some(([id,v])=>!options.includes(id)||v.age<18||!PORTRAIT_FIT[id]))throw Error('Missing retrofit in adult wardrobe');
   const teen={id:'tea_teen',gender:'F',age:17,look:{templateId:set[0][0],_v2Resolved:true}};
   if(PortraitEngine.resolveLook(teen).templateId===set[0][0])throw Error('Adult portrait allowed for teen');
   const box=document.createElement('div');box.id='retro-verify';box.hidden=true;document.body.append(box);
   set.forEach(([templateId,info])=>{
    const c={id:'audit_'+templateId,name:info.name,gender:'F',age:info.age,
       look:{templateId,_v2Resolved:true,_manualLocked:true}};
    box.insertAdjacentHTML('beforeend',PortraitEngine.renderPortraitSVG(c));
   });
  });
  await p.waitForFunction(()=>[...document.querySelectorAll('#retro-verify img')].length===10&&
    [...document.querySelectorAll('#retro-verify img')].every(i=>i.complete&&i.naturalWidth===360&&i.src.startsWith('data:image/jpeg')));
  assert.equal(await p.locator('#retro-verify img').evaluateAll(list=>new Set(list.map(x=>x.src)).size),10);
  await p.goto(new URL('portraits-summer.html#retro',base).href,{waitUntil:'domcontentloaded'});
  assert.equal(await p.locator('[data-filter=retro]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#grid figure').count(),5);
  await p.waitForFunction(()=>[...document.querySelectorAll('#grid .art')].some(i=>i.style.backgroundImage.includes('retro67-ribbon.webp?v=367')));
  assert.equal(await p.locator('#grid .art').first().evaluate(i=>i.style.backgroundSize),'300% 200%');
  assert.ok(fetched.includes(200));
  if(width===390)await p.screenshot({path:'/tmp/m367-gallery-mobile.png'});
  await p.locator('[data-filter=copper]').click();
  assert.equal(await p.locator('#grid figure').count(),5);
  assert.match(p.url(),/#copper$/);
  await p.waitForFunction(()=>[...document.querySelectorAll('#grid .art')].some(i=>i.style.backgroundImage.includes('retro67-copper.webp?v=367')));
  if(width===390)await p.screenshot({path:'/tmp/m367-copper-mobile.png'});
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'10 new adult photos, wardrobe, age gate, direct gallery');await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
