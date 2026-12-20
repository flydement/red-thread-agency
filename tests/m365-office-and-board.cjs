'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}});page.setDefaultTimeout(16000);
  const errors=[],assets=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().includes('redraw65-cast.webp'))assets.push(r.status());});
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  const open=()=>page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  await open();
  const before=await page.evaluate(()=>{
   const e=GameEngine; e.enterSandbox('fresh');
   const old=e.instantiateCharacter(GAME_CONFIG.HANDCRAFTED_CHARACTERS.find(p=>p.id==='c_chengzhiyuan'),true);
   const su=e.state.members.find(p=>p.id==='c_suqing');
   old.look={...old.look,templateId:'m_sport_coach',_v2Resolved:true,_manualLocked:true};
   su.look={...su.look,templateId:'f_gentle_nurse',_v2Resolved:true,_manualLocked:true};
   e.state.members.push(old); e.state.selectedMaleId=old.id;e.state.selectedFemaleId=su.id;
   e.state.staff.push('receptionist');e.state.currentScene='shop';e.saveGame();
   return [old,su].map(c=>JSON.stringify(c.look));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{GameUI.activeTab='matchboard';GameUI.renderAll();});
  const board='.polaroid-art img';
  const waitArt=sel=>page.waitForFunction(css=>{const imgs=[...document.querySelectorAll(css)];return imgs.length&&imgs.every(i=>i.src.startsWith('data:image/jpeg')&&i.complete&&i.naturalWidth===360&&!i.dataset.portraitRequest);},sel);
  await waitArt(board);
  assert.equal(await page.locator('#selectMalePin').inputValue(),'c_chengzhiyuan');
  assert.equal(await page.locator('#selectFemalePin').inputValue(),'c_suqing');
  assert.deepEqual(await page.evaluate(()=>['c_chengzhiyuan','c_suqing'].map(id=>JSON.stringify(GameEngine.state.members.find(p=>p.id===id).look))),before);
  if(width===390)await page.locator('.corkboard-stage').screenshot({path:'/tmp/m365-board.png'});
  await page.evaluate(()=>{N2.select(GameUI,'c_suqing');N2Town.travel('shop');GameUI.renderAll();});
  const npc='#n2GossipVisit .n2-peer-art img';
  const openNpc=async id=>{
   await page.evaluate(id=>{const ent=GameUI.world.entities.find(e=>e.id===id);if(!ent)throw Error(id+' not in office');GameUI.handleWorldEntityClick(ent);},id);
   await waitArt(npc);
  };
  await openNpc('n2-matchmaker');
  const p1=await page.locator(npc).getAttribute('src');
  assert.equal(await page.locator('#n2GossipVisit h2').first().textContent(),'红娘');
  if(width===390)await page.locator('.n2-dialogue-body').screenshot({path:'/tmp/m365-matchmaker.png'});
  await page.locator('#n2GossipClose').click();
  await openNpc('staff_rec');
  assert.equal(await page.locator('#n2GossipVisit h2').first().textContent(),'前台小妹');
  assert.notEqual(p1,await page.locator(npc).getAttribute('src'));
  if(width===390)await page.locator('.n2-dialogue-body').screenshot({path:'/tmp/m365-staff.png'});
  assert.ok(assets.includes(200),JSON.stringify(assets));
  assert.deepEqual(errors,[]);
  assert.ok(await page.evaluate(()=>{
    const a=PORTRAIT_NPC['n2-matchmaker'].template,b=PORTRAIT_NPC.staff_rec.template;
    return !N2.matchmaker().portraitStyling.color &&
      ['m_sport_coach','f_gentle_nurse'].every(k=>PORTRAIT_ATLAS[k][0]==='redraw65-cast') &&
      Math.abs(PORTRAIT_FIT[a].eye[1]-PORTRAIT_FIT[b].eye[1])<=14 &&
      Math.abs(PORTRAIT_FIT[a].eye[2]-PORTRAIT_FIT[a].eye[0]-(PORTRAIT_FIT[b].eye[2]-PORTRAIT_FIT[b].eye[0]))<=15;
  }));
  console.log('PASS',width,height,'saved matchboard, office host and receptionist');await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
