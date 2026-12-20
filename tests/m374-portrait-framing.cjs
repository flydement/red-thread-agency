'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errs=[],served=[];
   page.on('pageerror',e=>errs.push(e.message));
   page.on('response',r=>{if(/summer63-(local|west)-men\.webp\?v=374/.test(r.url()))served.push(r.status());});
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   const base=process.env.BASE_URL;
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const info=await page.evaluate(async()=>{
    const template='m_m363_local_men_02';
    const entries=Object.entries(PORTRAIT_SUMMER).filter(([,m])=>['summer63-local-men','summer63-west-men'].includes(m.tile[0]));
    const keyInfo=k=>{
      const f=PORTRAIT_FIT[k],b=PortraitFraming.box(k);
      const [lx,ly,rx,ry]=f.eye;
      return {span:Math.hypot(rx-lx,ry-ly)*(b?.scale||1),headroom:b?(f.top-b.y)*b.scale:f.top,
        crop:b?[b.x,b.y,b.w,b.h]:null};
    };
    const eyes=entries.map(([id])=>keyInfo(id));
    const pics=[];
    for(const [id,m] of entries){
      const c={id:'fixture-'+id,name:id,age:m.age,gender:'M',isForeign:!!m.region,ethnicityTag:m.region?'白人':'本地',look:{templateId:id,_v2Resolved:true,_manualLocked:true}};
      pics.push(await PortraitEngine.loadExactPortrait(c,id));
    }
    const e=GameEngine;
    e.enterSandbox('fresh');
    const a={...e.generateRandomCharacter('park',{gender:'M',forceRandom:true}),age:31,id:'m374-a',name:'罗阿伟',status:'single',orientation:'hetero',gender:'M',isForeign:false,
      look:{templateId:template,_manualLocked:true,_v2Resolved:true}};
    const b={...e.generateRandomCharacter('park',{gender:'F',forceRandom:true}),age:38,id:'m374-b',name:'黄翠翠',status:'single',orientation:'hetero',gender:'F',isForeign:false,
      look:{templateId:'f_cool_teacher',_manualLocked:true,_v2Resolved:true}};
    e.state.members=[a,b];e.state.selectedMaleId=a.id;e.state.selectedFemaleId=b.id;e.saveGame();
    GameUI.activeTab='matchboard';GameUI.renderAll();
    return {eyes,target:keyInfo(template),control:keyInfo('m_honest_tech'),unique:new Set(pics).size,
      composed:pics.every(x=>x?.startsWith('data:image/jpeg')),
      otherFrame:keyInfo('f_m363_japan_02').crop,
      frameTotal:Object.keys(PORTRAIT_FIT).filter(k=>PortraitFraming.box(k)).length};
   });
   assert.equal(info.eyes.length,24);assert.equal(info.unique,24);assert(info.composed);
   assert(info.target.span>=54,JSON.stringify(info.target));
   assert(info.target.span>46.3*1.15);
   assert(info.eyes.every(a=>a.headroom>=0&&a.span>=48),JSON.stringify(info.eyes));
   assert(info.control.crop===null);assert(info.otherFrame&&info.frameTotal>=28);
   assert(served.length>=2&&served.every(i=>i===200));
   await page.waitForFunction(()=>[...document.querySelectorAll('.polaroid-art img')].length===2&&
     Array.from(document.querySelectorAll('.polaroid-art img')).every(el=>el.naturalWidth===360&&el.src.startsWith('data:image/jpeg')));
   if(width===390)await page.locator('.corkboard-stage').screenshot({path:'/tmp/m374-board.png'});
   await page.reload({waitUntil:'domcontentloaded'});
   assert.equal(await page.evaluate(()=>GameEngine.state.members.find(x=>x.id==='m374-a')?.look.templateId),'m_m363_local_men_02');
   await page.goto(new URL('portraits-summer.html#m',base).href,{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('#grid .art[data-pack^=summer63-local-men]').count(),12);
   assert.equal(await page.locator('#grid .art[data-pack^=summer63-west-men]').count(),12);
   assert.deepEqual(errs,[]);
   console.log('PASS',width,height,'24 atlas tiles, exact rendering, shared crop, matchboard and saved identity');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
