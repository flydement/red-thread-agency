'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   const stored=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');
    const a=e.state.members.find(x=>x.id==='c_zhoujianjun'),b=e.state.members.find(x=>x.id==='c_suqing');
    for(const [c,extra] of [[a,{styleTag:'neighbor',hiddenTrait:'secret_savings',unlockedHidden:true,
      look:{templateId:'m_honest_tech',acc:'lanyard',_v2Resolved:true,_manualLocked:true}}],[b,{styleTag:'sweet',hiddenTrait:'leave_county',unlockedHidden:false,
      look:{templateId:'f_gentle_nurse',acc:'hair_clip',_v2Resolved:true,_manualLocked:true}}]]){
      Object.assign(c,extra);delete c.portraitStyling;
    }
    e.state.selectedMaleId=a.id;e.state.selectedFemaleId=b.id;e.saveGame();
    GameUI.activeTab='matchboard';GameUI.renderAll();
    return [a,b].map(c=>[c.look.templateId,c.look.acc,c.hiddenTrait,c.unlockedHidden]);
   });
   const grid=p.locator('.cork-pair-grid');
   await grid.locator('#selectFemalePin').waitFor();
   const noOverlay=await grid.evaluate(g=>{
    const line=g.querySelector('.red-thread-svg').getBoundingClientRect();
    return [...g.querySelectorAll('select')].every(s=>s.getBoundingClientRect().top>=line.bottom)&&
     [...g.querySelectorAll('.polaroid-score')].every(e=>getComputedStyle(e).whiteSpace==='nowrap');
   });
   assert(noOverlay);
   assert.match(await grid.locator('.portrait-known-note').innerText(),/藏着小金库/);
   assert.doesNotMatch(await grid.innerText(),/想往大城走/);
   const rendered=await p.evaluate(async()=>{
    const [a,b]=['c_zhoujianjun','c_suqing'].map(id=>GameEngine.state.members.find(c=>c.id===id));
    const withLook=(c,accessory,hidden)=>({...c,look:{...c.look},unlockedHidden:hidden,
      portraitStyling:{style:'auto',accessory}});
    const out=[];
    for(const c of [a,b]){
      const key=c.look.templateId;
      const auto=await PortraitEngine.loadExactPortrait(withLook(c,'auto',true),key);
      const plain=await PortraitEngine.loadExactPortrait(withLook(c,'none',false),key);
      const manual=await PortraitEngine.loadExactPortrait(withLook(c,'glasses_gold',true),key);
      out.push({valid:auto?.startsWith('data:image/jpeg'),plain:auto===plain,manual:manual!==plain&&!!manual});
    }
    const native=withLook(b,'auto',false);native.look.templateId='f_m363_reference_01';
    const nativeNoOverlay=await PortraitEngine.loadExactPortrait(native,native.look.templateId);
    const nativeExplicit=await PortraitEngine.loadExactPortrait({...native,portraitStyling:{accessory:'glasses_gold'}},native.look.templateId);
    return {out,native:!!nativeNoOverlay&&nativeNoOverlay===nativeExplicit};
   });
   assert.deepEqual(rendered,{out:Array(2).fill({valid:true,plain:true,manual:true}),native:true});
   await grid.locator('.polaroid-art').first().click();
   assert.match(await p.locator('[data-profile-known-note]').innerText(),/藏着小金库/);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await p.evaluate(()=>['c_zhoujianjun','c_suqing'].map(id=>{
     const c=GameEngine.state.members.find(x=>x.id===id);return [c.look.templateId,c.look.acc,c.hiddenTrait,c.unlockedHidden];
   })),stored);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,height,'no fake lanyards or automatic clips, manual and native glasses, board placement, notes and untouched saves');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
