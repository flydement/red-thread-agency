'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const seed=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');e.state.period=0;e.state.day=88;
   const a={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),name:'试玩法的街坊',age:30,status:'single'};
   e.state.members=[a];N2.select(GameUI,a.id);N2.save();
   return {id:a.id,money:N2.balance(a.id,'personal'),formal:localStorage.getItem('red_thread_agency_m3_save_v1')};
  });
  const greet=async scene=>{
   await page.evaluate(scene=>{N2Town.travel(scene);GameUI.renderAll();const h=N2Town.host();GameUI.handleWorldEntityClick({id:h.id,char:h});},scene);
   await page.locator('#m353CraftOpen').click();
   assert(await l('#m353Craft').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  };
  const l=s=>page.locator(s);
  const click=async(attr,i)=>l('['+attr+'="'+i+'"]').click();
  const status=()=>l('[data-craft-result]').innerText();
  const slider=(sel,v)=>l(sel).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},v);
  const rounds=width===320?3:1;
  for(let d=0;d<rounds;d++){
   await page.evaluate(d=>{GameEngine.state.day=88+d;N2.save();},d);
   await greet('teahouse');assert.equal(await l('[data-tea-submit]').isDisabled(),true);
   const tea=[[1,3,0,2],[3,1,0,2],[1,3,2,0]][d];
   await click('data-tea-piece',tea[0]);await l('[data-tea-undo]').click();
   for(const i of tea)await click('data-tea-piece',i);
   await l('[data-tea-submit]').click();assert.match(await status(),/正式成绩：招牌/);
   await l('[data-craft-redo]').click();
   for(const i of tea.toReversed())await click('data-tea-piece',i);
   await l('[data-tea-submit]').click();assert.match(await status(),/练习成绩：未过关/);
   await l('[data-craft-back]').click();assert(await l('#m353CraftOpen').evaluate(el=>document.activeElement===el));
   assert.equal(await l('#m351StoryOpen').count(),1);assert.equal(await l('[data-m350-host]').count(),3);
   await greet('nightmarket');
   for(const i of [1,4,7])await click('data-dish',i);
   assert.match(await l('#m353Budget').innerText(),/超支/);assert(await l('[data-market-submit]').isDisabled());
   for(const i of [1,4,7])await click('data-dish',i);
   for(const i of [[0,7,2],[0,4,2],[3,6,4]][d])await click('data-dish',i);
   await l('[data-market-submit]').click();assert.match(await status(),/三个人都吃到/);
   await greet('film_studio');
   for(const [i,[start,len]] of [[[2,3],[5,3],[8,4]],[[1,3],[4,5],[9,3]],[[1,5],[6,4],[10,2]]][d].entries()){
    await slider('[data-track="'+i+'"] [data-in]',start);await slider('[data-track="'+i+'"] [data-len]',len);
   }
   await l('[data-film-submit]').click();assert.match(await status(),/字幕和镜头动作刚好接上/);
   await greet('dock_billiards');
   const [start,target]=[[[57,130],[273,125]],[[72,135],[250,105]],[[63,113],[282,137]]][d];
   const rise=start[1]+target[1]-32, run=target[0]-start[0];
   await slider('[data-angle]',Math.round(Math.atan2(rise,run)*180/Math.PI));
   await slider('[data-power]',Math.ceil(Math.hypot(rise,run)/4)+2);
   await l('[data-dock-submit]').click();assert.match(await status(),/一库命中/,JSON.stringify([d,await l('[data-angle]').inputValue(),await l('[data-power]').inputValue(),await l('.m353-billiard polyline').getAttribute('points'),await status()]));
   assert.equal((await l('.m353-billiard polyline').getAttribute('points')).split(' ').length,3);
  }
  await page.reload({waitUntil:'domcontentloaded'});
  const saved=await page.evaluate(id=>{
   const p=N2.profile(id), m=p.streetCraft353;
   return {money:N2.balance(id,'personal'),formal:localStorage.getItem('red_thread_agency_m3_save_v1'), best:Object.values(m).map(r=>[r.best,r.runs]), current:N2.actor()?.id,stats:M3StreetPlay.counts(id).teahouse.social,profile:M3StreetPlay.profileMarkup(GameUI,id)};
  },seed.id);
  assert.equal(saved.money,seed.money);assert.equal(saved.formal,seed.formal);assert.equal(saved.current,seed.id);assert.equal(saved.stats,0);
  assert.deepEqual(saved.best,Array.from({length:4},()=>[3,rounds]));assert.match(saved.profile,/场景专属玩法成绩 · 4\/4/);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'four mechanics, all saved independently, repeat practice cannot overwrite, original entry kept');
  await page.close();
 }}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
