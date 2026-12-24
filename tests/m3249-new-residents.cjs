'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world);
  const out=await page.evaluate(()=>{
   const e=GameEngine,c=GAME_CONFIG,all=c.HANDCRAFTED_CHARACTERS;e.enterSandbox('fresh');
   const scenes=['morning_alley','creative_park','river_jog','old_town_lane','office_plaza','bistro_alley'];
   const from=all.findIndex(x=>x.id==='c_jiangmanqing'),added=all.slice(from,from+12);
   const styles=c.STYLE_TAGS.map(x=>x.id),hidden=c.HIDDEN_TRAITS.map(x=>x.id),bad=[];
   for(const x of added){
    if(x.age<18||!c.MAIN_TRAITS[x.mainTrait]||!styles.includes(x.styleTag)||!hidden.includes(x.hiddenTrait)||!scenes.includes(x.scenePool)||
      x.subTraits.some(t=>!c.SUB_TRAITS.includes(t))||!c.WEALTH_TIERS[x.wealthTier].subTags.includes(x.wealthSub))bad.push(x.id);
   }
   // 旧档没有这些 id，照样能在街区遇到；每人只登场一次，头像保持指定的那张
   e.state.usedHandcraftedIds=all.filter(x=>!added.includes(x)).map(x=>x.id);
   const met=[];
   for(const s of scenes)for(let i=0;i<4;i++){
    const p=e.generateRandomCharacter(s),src=added.find(x=>x.name===p.name&&x.job===p.job);
    if(src){met.push(src.id);if(PortraitEngine.resolveLook(p).templateId!==src.look.templateId)bad.push('look:'+src.id);e.state.members.push(p);}
   }
   const saved=e.importSaveJSON(e.exportSaveJSON());
   return {bad,ids:new Set(all.map(x=>x.id)).size===all.length,names:new Set(all.map(x=>x.name)).size===all.length,
    met:met.length,unique:new Set(met).size,saved:saved.ok,kept:added.filter(x=>e.state.members.some(m=>m.name===x.name)).length};
  });
  assert.deepEqual(out,{bad:[],ids:true,names:true,met:12,unique:12,saved:true,kept:12});assert.deepEqual(errors,[]);
  console.log('PASS m3249 new residents');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
