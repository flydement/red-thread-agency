'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[],fetched=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.url().includes('studio73-black-men.webp?v=373'))fetched.push(r.status());});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   const base=process.env.BASE_URL;
   await p.goto(base,{waitUntil:'domcontentloaded'});
   const out=await p.evaluate(async()=>{
    const ids=Object.keys(PORTRAIT_SUMMER).filter(id=>id.startsWith('m_m373_black_'));
    const male={id:'m373-test',name:'男士试样',isForeign:true,nationality:'尼日利亚',ethnicityTag:'黑人',faith:'穆斯林',gender:'M',age:32};
    const opts=PortraitEngine.getTemplatesByGender('M',male);
    const white=PortraitEngine.getTemplatesByGender('M',{...male,ethnicityTag:'白人'});
    const whiteFemale=PortraitEngine.getTemplatesByGender('F',{...male,gender:'F',ethnicityTag:'白人'});
    const female=PortraitEngine.getTemplatesByGender('F',{...male,gender:'F'});
    const old={...male,look:{templateId:'m_intl_black_chris',_v2Resolved:true,_manualLocked:true}};
    const oldLook=PortraitEngine.resolveLook(old).templateId;
    GameEngine.enterSandbox('fresh');
    const local=GameEngine.generateRandomCharacter('intl_district',{gender:'M',forceRandom:true,forceInternational:true,ethnicityTag:'黑人'});
    const newLooks=new Set();
    for(let i=0;i<80;i++){
     // Use the real international-street character generator and portrait picker.
     const c=GameEngine.generateRandomCharacter('intl_district',{gender:'M',forceRandom:true,forceInternational:true,ethnicityTag:'黑人',streetEncounter:true});
     newLooks.add(PortraitEngine.rotateStreetPortrait(c,new Set(),new Set()));
    }
    const payee={...local,id:'m373-profile',age:30,preferredTemplateId:'',look:{templateId:'m_intl_black_chris',_v2Resolved:true,_manualLocked:true}};
    GameEngine.state.members=[payee];GameEngine.state.friends=[];GameEngine.state.dating=[];GameEngine.state.marriages=[];N2.select(GameUI,payee.id);
    const makeover=window.M3Beauty.preview(payee,'koreanMakeover');
    const pics=await Promise.all(ids.map(id=>PortraitEngine.loadExactPortrait({...male,look:{templateId:id,_v2Resolved:true,_manualLocked:true}},id)));
    return {ids,opts,white:white.length,whiteFemale:whiteFemale.length,female:female.length,oldLook,
      spawned:[...newLooks].filter(k=>ids.includes(k)).length,makeover:makeover.candidates?.map(x=>x.id)||[],
      fits:ids.every(id=>PORTRAIT_FIT[id]?.eye?.length===4),jpeg:pics.every(x=>x?.startsWith('data:image/jpeg')),unique:new Set(pics).size};
   });
   assert.equal(out.ids.length,10);assert.equal(out.opts.length,12);
   // A5.6 (studio portraits) grew the other pools; they must not shrink.
   assert.ok(out.white>=17&&out.whiteFemale>=19&&out.female>=16,JSON.stringify([out.white,out.whiteFemale,out.female]));
   assert.equal(out.oldLook,'m_intl_black_chris');
   assert(out.spawned>=5,JSON.stringify(out));assert(out.ids.every(id=>out.makeover.includes(id)));
   assert(out.fits&&out.jpeg);assert.equal(out.unique,10);assert(fetched.includes(200));
   await p.goto(new URL('portraits-summer.html#black-men',base).href,{waitUntil:'domcontentloaded'});
   assert.equal(await p.locator('[data-filter=black-men]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('#grid figure').count(),12);
   assert.equal(await p.locator('#grid .art[data-pack=studio73-black-men]').count(),10);
   assert.equal(await p.locator('#grid .art[data-pack=studio73-black-men]').first().evaluate(i=>i.style.backgroundSize),'400% 300%');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'10 new distinct photos, 12 eligible, encounter spawning, unchanged white pools, previous saved portrait and gallery');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
