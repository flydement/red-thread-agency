'use strict';
// A5.47 商业街恢复：治疗效果、费用和次数对得上，同一部位不重复收费，存档失败全部退回。
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameEngine?.state&&window.N2Street&&window.M3174ProfileHealth);
  const out=await page.evaluate(()=>{
   const e=GameEngine,h=M3174ProfileHealth,s=e.state,o={};window.LiveTelevision=null;GameUI.closeModal();GameUI.showEventModal=()=>{};s.gameOver=false;
   s.members=[{...e.generateRandomCharacter('F','office'),id:'cl',name:'cl',gender:'F',age:30,status:'single'}];s.dating=[];s.marriages=[];s.friends=[];
   N2.select(GameUI,'cl');const p=N2.profile('cl'),ids=r=>r.items.map(x=>x.id);
   const set=(parts,conditions)=>{p.health174={overall:100,parts,conditions:Object.fromEntries(conditions.map(k=>[k,k==='stage_pelvic_injury'?true:{completed:0,lastDay:null}]))};};
   // 肛部受伤又归零：只收专项治疗的钱
   set({anus:0},['stage_anal_injury']);const c=h.clinicConsult(e,'cl');o.anal=[ids(c),c.estTotalCost,h.clinicReason(e,'cl','zero-health-anus').includes('不用另外付费')];
   // 旧存档里两项都已排队：只推进一项，治好后两项都清掉
   set({anus:0},['stage_anal_injury','zero_health_anus']);p.health174.activeClinicQueue=['anal-prolapse-repair','zero-health-anus'];
   const a=h.advanceClinicDay(e,p,'cl');o.queued=[a.totalCost,a.completed.length,p.health174.parts.anus,Object.keys(p.health174.conditions).length,h.activeClinicState(e,'cl').count];
   // 撕裂随阴部疗程一起解除，不再另付一次修复
   set({pelvis:0},['stage_pelvic_injury']);const day=s.day;
   for(let i=0;i<7;i++){s.day=day+i;h.clinicTreat(e,p,'zero-health-pelvis');}
   o.tear=[p.health174.parts.pelvis,h.pelvicInjury(e,'cl'),h.clinicConsult(e,'cl').items.length];
   // 按次疗程在队列里每天只收一次
   set({},['stage_syphilis']);h.submitClinicPlan(e,p,['syphilis-course']);const one=h.advanceClinicDay(e,p,'cl'),two=h.advanceClinicDay(e,p,'cl');s.day++;
   o.daily=[one.totalCost,two.totalCost,h.advanceClinicDay(e,p,'cl').totalCost];
   // 连续疗程漏一天从头开始
   set({},['zero_health_hands']);h.clinicTreat(e,p,'zero-health-hands');s.day+=2;o.missed=h.clinicProgress(e,'cl','zero-health-hands').includes('0 / 4');
   s.day=day;return o;
  });
  assert.deepEqual(out,{anal:[['anal-prolapse-repair'],500,true],queued:[500,1,60,0,0],tear:[60,false,0],daily:[100,0,100],missed:true});
  // 界面：指南指出要治的项目和总价；价目先列需要的
  await page.evaluate(()=>{const p=N2.profile('cl');p.personalBalance=1000;p.energy=40;p.health174={overall:80,parts:{hands:0,head:0},conditions:{}};N2.save();N2Street.open(GameUI);});
  assert.match(await page.locator('.r494-care').innerText(),/筋膜拉伤理疗 剩 4 天[\s\S]*¥600/);
  if(process.env.SHOT)await page.locator('.r494-care').scrollIntoViewIfNeeded(),await page.screenshot({path:process.env.SHOT+'1.png'});
  await page.locator('[data-n2-street="recovery-clinic-care"]').click();
  assert.equal(await page.locator('[data-n2-street="repair-hands"]').count(),0);
  assert(await page.locator('[data-n2-street="repair-head"]').isEnabled());
  const hands=page.locator('.n2-street-item').filter({has:page.locator('[data-n2-street="clinic-treatment-zero-health-hands"]')});
  assert.match(await hands.innerText(),/须连续治疗。合计 ¥600。完成后解除「手部·筋膜拉伤」，手部健康度至少恢复到 60/);
  assert(!await page.locator('[data-n2-street="clinic-treatment-syphilis-course"]').isVisible());
  assert.match(await page.locator('#modalSheet').innerText(),/精力 40 → 100，一次回满/);
  assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  if(process.env.SHOT)await hands.scrollIntoViewIfNeeded(),await page.screenshot({path:process.env.SHOT+'2.png'});
  const read=()=>page.evaluate(()=>{const p=N2.profile('cl');return [p.personalBalance,p.health174.conditions?.zero_health_hands?.completed||0,p.energy,p.hongxingCount||0];});
  const fail=on=>page.evaluate(on=>{const e=GameEngine;if(on){e._w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota');};}else{e.writeLiveSave=e._w;delete e._w;}},on);
  await page.locator('[data-clinic-consult]').click();await page.locator('[data-clinic-submit-plan]').click();
  await fail(true);await page.locator('[data-clinic-advance]').click();assert.deepEqual(await read(),[1000,0,40,0]);await fail(false);
  await page.locator('[data-clinic-advance]').click();assert.deepEqual(await read(),[850,1,40,0]);
  assert(await page.locator('[data-clinic-advance]').isDisabled());assert(await page.locator('[data-n2-street="clinic-treatment-zero-health-hands"]').isDisabled());
  // 饭店：存档失败不收钱、不占次数
  await page.evaluate(()=>N2Street.openShop(GameUI,'hongxing'));
  await fail(true);await page.locator('[data-n2-street="stirfry"]').click();assert.deepEqual(await read(),[850,1,40,0]);await fail(false);
  await page.locator('[data-n2-street="stirfry"]').click();const ate=await read();assert.equal(ate[0],825);assert(ate[2]>=50);assert.equal(ate[3],1);
  assert.deepEqual(errors,[]);console.log('PASS clinic care');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
