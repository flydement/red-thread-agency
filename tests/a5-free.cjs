'use strict';
// Free nights: party games, consent, +1 per person, and the sandbox-only automatic mode for the lead.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5Free&&window.N2);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,o={};s.weather='sunny';
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:32,orientation:'hetero',job:'教师',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,n2VisitPreference:true,willingness:80});
   const me=mk('me','本人甲','M'),pals=['乙','丙','丁','戊','己','庚','辛','壬'].map((n,i)=>mk('pal'+i,'友人'+n,i%2?'M':'F'));
   s.members=[me,...pals];s.friends=[];s.dating=[];s.marriages=[];s.day=40;N2.select(GameUI,'me');
   for(const p of pals){N2.recognize(p);N2.gainRapport(p.id,45,{affection:false});}
   const p=N2.profile('me'),cash=()=>p.personalBalance;p.personalBalance=50000;p.energy=90;p.energyDay=s.day;
   const failing=fn=>{const snap=JSON.stringify([p,s.n2.rapport,s.dating]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};const ok=fn().ok;e.writeLiveSave=w;return [ok,JSON.stringify([p,s.n2.rapport,s.dating])===snap];};

   const F=A5Free,cnt=id=>Number(M3Experience.count(e,id)),all=()=>s.members.map(x=>cnt(x.id));me.gender='F';me.orientation='bisexual';for(const x of pals)Object.assign(x,{orientation:'bisexual',privateDailyIntimacyPreference:true,anonymousPreference:true,openRelationshipPreference:true,mainTrait:'fiery'});
   CountyChronicle.setAdults(e,false);o.off=[F.available(),F.setup({on:true}).ok];CountyChronicle.setAdults(e,true);
   const ids=['pal0','pal1','pal2'],best=(g,l=ids)=>F.rounds(g,l).map(x=>x.best);
   o.few=[F.finish('dance',['pal0'],['near','near','near'],true).ok,F.finish('bottle',[],['bold','bold','bold'],true).ok,F.finish('bottle',ids,['bold'],true).ok];
   // a guest under 18, or one who said no to intimacy, never shows up
   pals[3].age=17;pals[4].privateCompanionIntimacyPreference=false;pals[5].job='县中复读青年';pals[5].age=19;o.guests=F.guests().map(x=>x.id).filter(x=>['pal3','pal4','pal5'].includes(x)).length;o.minor=F.finish('bottle',['pal3'],['bold','bold','bold'],true).ok;
   const b0=all(),wrong=best('dance').map(x=>x==='wait'?'near':'wait');o.cold=F.finish('dance',ids,wrong,true).ok;
   o.rollback=(()=>{const snap=JSON.stringify([s.m36Experience,p]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};const ok=F.finish('dance',ids,best('dance'),true).ok;e.writeLiveSave=w;return [ok,JSON.stringify([s.m36Experience,p])===snap];})();
   const r=F.finish('dance',ids,best('dance'),true),d=all().map((n,i)=>n-b0[i]);o.stay=[r.ok,r.stayed,d[0],d.slice(1,4).every(n=>n===1),d.slice(4).every(n=>n===0),F.finish('dance',ids,best('dance'),true).ok];
   s.day++;p.energyDay=s.day;p.energy=90;const b1=all();o.home=[F.finish('bottle',ids,best('bottle'),false).ok,JSON.stringify(all())===JSON.stringify(b1)];
   // automatic mode
   p.energy=100;s.dating=[{id:'d1',male:pals[0],female:me,affection:60},{id:'d2',male:pals[2],female:pals[1],affection:60}];
   const only=(k,t=6)=>F.setup({on:true,times:t,ways:Object.fromEntries(Object.keys(F.WAYS).map(x=>[x,x===k]))});o.none=F.setup({on:true,ways:Object.fromEntries(Object.keys(F.WAYS).map(x=>[x,false]))}).ok;
   s.sceneCandidates={[s.currentScene]:[6,7].map(i=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'M'}),id:'st'+i,name:'路人'+i,age:30,job:'教师',orientation:'bisexual',status:'single',mainTrait:'fiery',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false}))};
   o.ways=Object.keys(F.WAYS).map(k=>{let got=0;for(let i=0;i<12&&!got;i++){s.day++;s.period=0;p.energyDay=s.day;p.energy=100;p.health174=undefined;only(k);const b=cnt('me'),n=F.tick(e);got=n;if(n&&cnt('me')-b!==n)return k+' count';if(n&&F.tick(e)!==0)return k+' twice';}return got>0&&F.config().log[0].way===k?1:k;});
   const pre=all();only('swap');let sw=0;for(let i=0;i<12&&!sw;i++){s.day++;p.energyDay=s.day;p.energy=100;const b=all();sw=F.tick(e);if(sw)o.swap=all().slice(0,4).map((n,j)=>n-b[j]);}
   o.kept=s.dating.length;o.anon=F.config().log.filter(x=>x.way==='anon').every(x=>x.names==='匿名者');
   s.day++;p.energyDay=s.day;p.energy=8;only('private');o.tired=[F.tick(e),/精力/.test(F.config().stop)];
   s.day++;p.energyDay=s.day;p.energy=100;const z=e.isSandbox;e.isSandbox=()=>false;o.real=[F.tick(e),F.setup({on:true}).ok];e.isSandbox=z;
   F.setup({on:false});o.closed=F.tick(e);
   // the real button for the next period runs it and stays within the daily number
   only('private',3);s.period=0;s.day++;p.energyDay=s.day;p.energy=100;p.health174=undefined;const c0=cnt('me'),log0=F.config().totals.private;for(let i=0;i<3;i++){e.advancePeriod();GameUI.closeModal?.();}o.real3=cnt('me')-c0<=3&&F.config().totals.private>=log0;
   p.a5Party=undefined;s.day++;p.energyDay=s.day;p.energy=100;e.saveGame();return o;
  });
  assert.deepEqual(o,{off:[false,false],few:[false,false,false],guests:0,minor:false,cold:false,rollback:[false,true],stay:[true,3,1,true,true,false],home:[true,true],none:false,ways:[1,1,1,1,1,1],swap:o.swap,kept:2,anon:true,tired:[0,true],real:[0,false],closed:0,real3:true});
  assert(o.swap.every(n=>n>=1)&&new Set(o.swap).size===1,'each of the four people counts the same: '+o.swap);
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('free');});
  const el=page.locator('.a5-free'),shot=async n=>{if(!process.env.SHOT)return;await page.screenshot({path:process.env.SHOT+width+n+'.png'});};
  await el.locator('[data-party-guest]').first().check();await el.scrollIntoViewIfNeeded();await shot('free');await el.locator('[data-party-game=bottle]').click();
  for(let i=0;i<3;i++)await el.locator('[data-party-pick]').first().click();await el.locator('[data-party-end=home]').click();assert.match(await el.locator('[data-free-msg]').innerText(),/约好下次/);
  await el.locator('.a5-free-auto summary').scrollIntoViewIfNeeded();await shot('auto');
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 free: party rounds, consent, counts, rollback, six automatic ways, sandbox only, rest and limits');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
