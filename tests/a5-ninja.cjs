'use strict';
// The private trait that restores everything overnight.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Ninja&&window.N2);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,o={};s.weather='sunny';
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,orientation:'hetero',job:'教师',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,n2VisitPreference:true,willingness:80});
   const me=mk('me','本人甲','M'),pals=['乙','丙','丁','戊','己','庚','辛','壬'].map((n,i)=>mk('pal'+i,'友人'+n,i%2?'M':'F'));
   s.members=[me,...pals];s.friends=[];s.dating=[];s.marriages=[];s.day=40;N2.select(GameUI,'me');
   for(const p of pals){N2.recognize(p);N2.gainRapport(p.id,45,{affection:false});}
   const p=N2.profile('me'),cash=()=>p.personalBalance;p.personalBalance=50000;p.energy=90;p.energyDay=s.day;
   const failing=fn=>{const snap=JSON.stringify([p,s.n2.rapport,s.dating]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};const ok=fn().ok;e.writeLiveSave=w;return [ok,JSON.stringify([p,s.n2.rapport,s.dating])===snap];};

   const full=()=>{const h=M3174ProfileHealth.read(e,'me');return h.overall===100&&h.overallCleanliness===100&&h.parts.every(x=>x.value===100&&x.cleanliness===100);};
   const wreck=()=>{p.health174={overall:0,parts:{pelvis:0,mouth:3},cleanliness:{overall:0,parts:{feet:0}},conditions:{stage_abdominal_injury:true,stage_pelvic_injury:true},activeClinicQueue:[]};N2.setEnergy('me',-100);p.energyDay=s.day;for(const x of [p,me])for(const k of ['charm','flirt','appeal','lifeSkill','socialSkill'])x[k]=0;me.patience=0;};
   for(const x of [p,me])Object.assign(x,{charm:61,flirt:42,appeal:53,lifeSkill:34,socialSkill:25});me.patience=70;
   wreck();e.settleNewDay();o.without=[full(),N2.getEnergy('me')];
   for(const x of [p,me])Object.assign(x,{charm:61,flirt:42,appeal:53,lifeSkill:34,socialSkill:25});me.patience=70;
   const add=e.addUnspokenSecret('me','超强忍者');o.add=[add.ok,/全部回满/.test(add.msg),e.getUnspokenSecretPresets(me).includes('超强忍者')];
   const money=p.personalBalance,xp=String(M3Experience.count(e,'me'));wreck();me.isUnmarriedPregnant=true;e.settleNewDay();
   o.next=[full(),N2.getEnergy('me')===N2.energyCap('me'),Object.keys(p.health174?.conditions||{}).filter(k=>p.health174.conditions[k]).length,p.charm,p.flirt,p.appeal,me.charm,me.patience];o.kept=[p.personalBalance>=money,String(M3Experience.count(e,'me'))===xp,me.isUnmarriedPregnant];
   p.charm=88;e.settleNewDay();o.grown=p.charm;p.charm=20;e.saveGame();
   const other=N2.profile('pal0');other.health174={overall:5,parts:{},cleanliness:{overall:5,parts:{}},conditions:{stage_abdominal_injury:true}};e.settleNewDay();o.again=[p.charm,M3174ProfileHealth.read(e,'pal0').overall<100,other.health174.conditions.stage_abdominal_injury];
   e.removeUnspokenSecret('me','超强忍者');o.gone=p.a5Ninja===undefined;wreck();e.settleNewDay();o.off=full();
   GameUI.closeModal?.();e.saveGame();return o;
  });
  assert.deepEqual(o,{without:[false,-100],add:[true,true,true],next:[true,true,0,61,42,53,61,70],kept:[true,true,true],grown:88,again:[88,true,true],gone:true,off:false});
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();N2.openUnspokenSecrets(GameUI);});
  const chip=page.locator('[data-secret-preset]').filter({hasText:'超强忍者'});await chip.scrollIntoViewIfNeeded();await chip.click();
  assert.equal(await page.evaluate(()=>A5Ninja.has(N2.profile('me'))&&N2.profile('me').a5Ninja.day===GameEngine.state.day),true);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+width+'ninja.png'});
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 ninja: overnight full recovery, conditions cleared, abilities lifted, limits, removal and preset button');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
