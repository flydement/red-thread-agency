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
   const r=F.finish('dance',ids,best('dance'),true),d=all().map((n,i)=>n-b0[i]);o.stay=[r.ok,r.stayed,d[0],d.slice(1,4).every(n=>n===3),d.slice(4).every(n=>n===0),F.finish('dance',ids,best('dance'),true).ok];
   s.day++;p.energyDay=s.day;p.energy=90;const b1=all();o.home=[F.finish('bottle',ids,best('bottle'),false).ok,JSON.stringify(all())===JSON.stringify(b1)];
   // automatic mode
   p.energy=100;s.dating=[{id:'d1',male:pals[0],female:me,affection:60},{id:'d2',male:pals[2],female:pals[1],affection:60}];
   const only=(k,t=6)=>F.setup({on:true,times:t,ways:Object.fromEntries(Object.keys(F.WAYS).map(x=>[x,x===k]))});o.none=F.setup({on:true,ways:Object.fromEntries(Object.keys(F.WAYS).map(x=>[x,false]))}).ok;
   s.sceneCandidates={[s.currentScene]:[6,7].map(i=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'M'}),id:'st'+i,name:'路人'+i,age:30,job:'教师',orientation:'bisexual',status:'single',mainTrait:'fiery',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false}))};
   o.ways=Object.keys(F.WAYS).map(k=>{
     const street=s.sceneCandidates[s.currentScene];
     if(k==='ten_plus')s.sceneCandidates[s.currentScene]=Array.from({length:20},(_,i)=>({...street[0],id:'group'+i,name:'街坊'+i,privateDailyIntimacyPreference:true}));
     let got=0;for(let i=0;i<12&&!got;i++){s.day++;s.period=0;p.energyDay=s.day;p.energy=100;p.health174=undefined;only(k);const b=cnt('me'),n=F.tick(e);got=n;if(n&&cnt('me')-b!==F.config().log.slice(0,n).reduce((a,r)=>a+({trio:2,four:3,medium:r.names.split('、').length,ten_plus:r.names.split('、').length}[k]||1),0))return k+' count';if(n&&F.tick(e)!==0)return k+' twice';}s.sceneCandidates[s.currentScene]=street;return got>0&&F.config().log[0].way===k?1:k;});
   const pre=all();only('swap');let sw=0;for(let i=0;i<12&&!sw;i++){s.day++;p.energyDay=s.day;p.energy=100;const b=all();sw=F.tick(e);if(sw)o.swap=all().slice(0,4).map((n,j)=>n-b[j]);}
   o.kept=s.dating.length;o.anon=F.config().log.filter(x=>x.way==='anon').every(x=>x.names==='匿名者');
   s.day++;p.energyDay=s.day;p.energy=8;only('duo');o.tired=[F.tick(e),/精力/.test(F.config().stop)];
   s.day++;p.energyDay=s.day;p.energy=100;const z=e.isSandbox;e.isSandbox=()=>false;o.real=[F.tick(e),F.setup({on:true}).ok];e.isSandbox=z;
   // choose who: every kind is its own switch, several can be on, and spouse off means no automatic spouse night at all
   const kinds=(...on)=>F.setup({on:true,times:6,ways:Object.fromEntries(Object.keys(F.WAYS).map(x=>[x,x==='duo'])),kinds:Object.fromEntries(Object.keys(F.KINDS).map(x=>[x,on.includes(x)])),picks:[],only:false});
   for(const x of [me,...pals])Object.assign(x,{countyHouseholdPressure:false});pals[3].age=32;Object.assign(pals[4],{privateCompanionIntimacyPreference:true});Object.assign(pals[5],{job:'教师',age:32});
   s.marriages=[{id:'mm',male:pals[1],female:me,satisfaction:95,compatibility:95,intimacyAffection:95,monthsMarried:3,spouseIntimacyPrefs:{male:'yes',female:'yes'},outsideRelations:[{id:'ow',lead:'female',person:pals[3],state:'hidden',consent:{lead:true,third:true}}]}];s.dating=[{id:'d1',male:pals[0],female:me,affection:60}];
   s.privateCompanionThreads=[];const ad=PrivateCompanion.adopt?.(e,'me',pals[5],70);s.neighborAffairs=[{id:'nb',participantIds:['me','pal4'],status:'neighbor',affection:80,createdDay:s.day}];s.m3Flings=[];
   const kindOf=id=>F.ties().find(t=>t.p.id===id)?.kind;o.kindOf=['pal1','pal0','pal3','pal4','pal6','st6'].map(kindOf);o.adopt=ad?.ok===true&&kindOf('pal5')==='companion';
   const src=(k)=>Number(s.m36Experience['p:me']?.details386?.sources?.[k]||0);
   o.each=[['spouse','spouse','pal1'],['dating','dating','pal0'],['outside','outside','pal3'],['neighbor','neighbor','pal4'],...(o.adopt?[['companion','companion','pal5']]:[]),['friend','free',''],['street','free','']].map(([k,source,id])=>{
    if(!kinds(k).ok)return k+' setup';let got=0,b=all(),b2=src(source);for(let i=0;i<14&&!got;i++){s.day++;s.period=0;p.energyDay=s.day;p.energy=100;p.health174=undefined;b=all();b2=src(source);got=F.tick(e);}
    if(!got)return k+' none '+F.config().stop;if(src(source)-b2!==got)return k+' source';if(F.config().log.slice(0,got).some(x=>x.kind!==F.KINDS[k]))return k+' other';
    const d=all().map((n,i)=>n-b[i]);if(id&&d.some((n,i)=>n&&s.members[i].id!=='me'&&s.members[i].id!==id))return k+' people';return k==='spouse'?(SpouseIntimacy.countFor(e,'me')===got?1:'credit'):1;});
   const hug=()=>SpouseIntimacy.countFor(e,'me'),h0=hug(),m0=s.marriages[0];kinds('friend','street');m0.m34LastIntimacyDay=0;m0.spouseIntimacyLastAuto=0;o.hold=[F.holdsSpouse(e,m0),SpouseIntimacy.auto(e,m0,{check:true})];
   for(let i=0;i<4;i++){s.day++;p.energyDay=s.day;p.energy=100;p.health174=undefined;SpouseIntimacy.settle(e);F.tick(e);}o.noSpouse=hug()===h0;
   kinds('spouse');o.free=[F.holdsSpouse(e,m0),SpouseIntimacy.auto(e,m0,{check:true})];
   m0.spouseIntimacyPrefs.male='no';s.day++;p.energyDay=s.day;p.energy=100;o.said=F.tick(e);m0.spouseIntimacyPrefs.male='yes';
   m0.outsideRelations[0].coerced=true;kinds('outside');s.day++;p.energyDay=s.day;p.energy=100;o.forced=F.tick(e);m0.outsideRelations[0].coerced=false;
   kinds('friend','dating');F.setup({picks:['pal6','pal0'],only:true});let who=new Set();for(let i=0;i<10;i++){s.day++;p.energyDay=s.day;p.energy=100;p.health174=undefined;const n=F.tick(e);F.config().log.slice(0,n).forEach(x=>who.add(x.names));}o.only=[who.size>0,[...who].every(n=>[pals[6].name,pals[0].name].includes(n)),F.setup({picks:[]}).ok];F.setup({only:false,picks:[]});
   o.emptyKinds=kinds().ok;kinds('friend');F.setup({rest:50});s.day++;p.energyDay=s.day;p.energy=52;o.rest=[F.tick(e),/保留线/.test(F.config().stop)];F.setup({rest:10});
   // any number, or no limit; without the tireless switch, energy still ends the run
   kinds('friend','street','dating');const run=x=>{s.day++;s.period=0;p.energyDay=s.day;p.energy=100;p.health174=undefined;F.setup(x);const c0=cnt('me'),n=F.tick(e);return [n,cnt('me')-c0===n,p.energy];};
   o.badTimes=[F.setup({times:-1}).ok,F.setup({times:1.5}).ok,F.setup({times:NaN}).ok,F.setup({times:123456}).ok];
   const en=run({times:0,tireless:false});o.endless=[en[0]>6,en[1],/保留线|健康/.test(F.config().stop)];o.many=run({times:300,tireless:true});o.health=p.health174===undefined;
   const t0=performance.now();o.cap=run({times:0,tireless:true})[0];o.ms=performance.now()-t0;F.setup({times:2,tireless:false});
   F.setup({on:false});o.closed=F.tick(e);o.off2=F.holdsSpouse(e,m0);s.marriages=[];s.neighborAffairs=[];
   // the real button for the next period runs it and stays within the daily number
   only('duo',3);F.setup({kinds:Object.fromEntries(Object.keys(F.KINDS).map(x=>[x,true]))});s.period=0;s.day++;p.energyDay=s.day;p.energy=100;p.health174=undefined;const c0=cnt('me'),log0=F.config().totals.duo;for(let i=0;i<3;i++){e.advancePeriod();GameUI.closeModal?.();}o.real3=cnt('me')-c0<=3&&F.config().totals.duo>=log0;
   // only types that both sides accept; the page and the profile share one setting
   const D=M386ExperienceDetails,acts=()=>({...s.m36Experience['p:me']?.details386?.acts}),diff=(x,y)=>Object.keys(y).filter(k=>BigInt(y[k])>BigInt(x[k]||0)).sort().join();
   const go=(x={})=>{s.day++;s.period=2;p.energyDay=s.day;p.energy=100;p.health174=undefined;const a0=acts();F.setup({times:30,tireless:true,...x});const n=F.tick(e);return [n>0,diff(a0,acts())];};
   kinds('friend');o.type=[D.setRange('me',['oral','anal']).ok,go(),F.config().log[0].type];
   o.none0=[D.setRange('me',['anal']).ok,go()];s.m36Experience['p:pal6']={...s.m36Experience['p:pal6'],accepted386:['anal']};kinds('friend');o.pair=[go(),[...new Set(F.config().log.slice(0,10).map(x=>x.names))].join()===pals[6].name];
   o.emptyRange=[D.setRange('me',[]).ok,go(),/接受的类型/.test(F.config().stop)];delete s.m36Experience['p:pal6'].accepted386;D.setRange('me',['hand','oral','chest','foot','vaginal']);
   // strangers who left and are mentioned nowhere else are dropped; the lead's own totals stay
   const row={count:'1',actual335:'1',details386:{sources:{free:'1'},acts:{hand:'1'}}},add=(id,r=row)=>{s.m36Experience['p:'+id]=structuredClone(r);s.n2.profiles['p:'+id]={energy:100};};
   for(let i=0;i<50;i++)add('char_99'+(1000+i));add('char_995000',{...row,accepted386:['hand']});add('char_995001',{...row,details386:{sources:{hotel:'1',free:'1'}}});add('char_995002');add('npc_test');s.n2.rapport[JSON.stringify(['char_995002','me'])]=5;
   const mine=JSON.stringify(s.m36Experience['p:me']),cut=F.tidy();o.tidy=[cut>=50,!s.m36Experience['p:char_991000'],!s.n2.profiles['p:char_991000'],...['char_995000','char_995001','char_995002','npc_test'].map(x=>Boolean(s.m36Experience['p:'+x]&&s.n2.profiles['p:'+x])),JSON.stringify(s.m36Experience['p:me'])===mine,pals.every(x=>e.state.members.includes(x))];
   for(const x of ['char_995000','char_995001','char_995002','npc_test']){delete s.m36Experience['p:'+x];delete s.n2.profiles['p:'+x];}delete s.n2.rapport[JSON.stringify(['char_995002','me'])];
   // a crowded county: one period must not freeze the page, nor leave the batch flag on
   const crowd=Array.from({length:300},(_,i)=>mk('crowd'+i,'街坊'+i,i%2?'M':'F'));s.members.push(...crowd);for(const x of crowd){x.orientation='bisexual';x.mainTrait='fiery';s.n2.rapport[JSON.stringify([x.id,'me'].sort())]=20;}
   kinds('friend');F.setup({times:0,tireless:true});s.day++;s.period=0;p.energyDay=s.day;p.energy=100;p.health174=undefined;const t1=performance.now(),many=F.tick(e);o.crowdMs=performance.now()-t1;o.crowd=[many>=20,F.config().last===many,e.fastForwarding===true];
   s.day++;const t2=performance.now();e.fastForwarding=true;const quick=F.tick(e);e.fastForwarding=false;o.fastMs=performance.now()-t2;o.fast=[quick>=20,quick<1000];
   s.members=s.members.filter(x=>!x.id.startsWith('crowd'));for(const x of crowd){delete s.m36Experience['p:'+x.id];delete s.n2.profiles['p:'+x.id];delete s.n2.rapport[JSON.stringify([x.id,'me'].sort())];}
   F.setup({on:false,times:2,tireless:false});
   p.a5Party=undefined;s.day++;p.energyDay=s.day;p.energy=100;e.saveGame();return o;
  });
  console.log('1000 in one period: '+Math.round(o.ms)+' ms, plain endless run '+o.swap);assert(o.ms<6000);delete o.ms;console.log('300 friends: '+Math.round(o.crowdMs)+' ms, fast forward '+Math.round(o.fastMs)+' ms');assert(o.crowdMs<6000&&o.fastMs<3000);delete o.crowdMs;delete o.fastMs;
  assert.deepEqual(o,{off:[false,false],few:[false,false,false],guests:0,minor:false,cold:false,rollback:[false,true],stay:[true,3,3,true,true,false],home:[true,true],none:false,ways:[1,1,1,1,1,1,1],swap:o.swap,kept:2,anon:true,tired:[0,true],real:[0,false],closed:0,real3:true,badTimes:[false,false,false,true],endless:[true,true,true],many:[100,true,100],health:true,cap:o.cap,kindOf:['spouse','dating','outside','neighbor','friend','street'],adopt:true,each:Array(7).fill(1),hold:[true,false],noSpouse:true,free:[false,true],said:0,forced:0,only:[true,true,false],emptyKinds:false,rest:[0,true],off2:false,type:[true,[true,'oral'],'口交'],none0:[true,[false,'']],pair:[[true,'anal'],true],emptyRange:[true,[false,''],true],tidy:Array(9).fill(true),crowd:[true,true,false],fast:[true,true]});
  assert(o.cap>=300&&o.cap<=1000,'unlimited run '+o.cap);
  assert(o.swap.every(n=>n>=1)&&new Set(o.swap).size===1,'each of the four people counts the same: '+o.swap);
  await page.reload({waitUntil:'domcontentloaded'});await ready();await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('free');});
  const el=page.locator('.a5-free'),shot=async n=>{if(!process.env.SHOT)return;await page.screenshot({path:process.env.SHOT+width+n+'.png'});};
  await el.locator('[data-party-guest]').first().check();
  await el.locator('[data-party-find]').fill('没有这个人');assert.match(await el.locator('[data-party-list]').innerText(),/没有找到/);assert.equal(await el.locator('[data-party-drop]').count(),1);await el.locator('[data-party-find]').fill('');
  assert.equal(await el.locator('[data-party-choose]').count(),0);await el.locator('[data-party-open]').click();await el.locator('[data-party-choose=dance]').click();assert(await el.locator('[data-party-game=dance]').isDisabled(),'needs three guests');
  await el.locator('[data-party-open]').click();await el.locator('[data-party-choose=bottle]').click();await el.scrollIntoViewIfNeeded();await shot('free');await el.locator('[data-party-game=bottle]').click();
  for(let i=0;i<3;i++)await el.locator('[data-party-pick]').first().click();await el.locator('[data-party-end=home]').click();assert.match(await el.locator('[data-free-msg]').innerText(),/约好下次/);
  await el.locator('[data-free-tab=auto]').click();await shot('auto');const fold=n=>el.locator('[data-free-fold='+n+']>summary').click();await fold('times');
  await el.locator('[data-free-endless]').uncheck().catch(()=>{});await el.locator('[data-free-times]').fill('88');await el.locator('[data-free-times]').blur();assert.equal(await page.evaluate(()=>A5Free.config().times),88);await el.locator('[data-free-endless]').check();assert.equal(await page.evaluate(()=>A5Free.config().times),0);await shot('times');
  assert.equal(await el.locator('[data-free-fold=times]').evaluate(x=>x.open),true);await fold('types');await el.locator('[data-free-type=anal]').check();assert.equal(await page.evaluate(()=>M386ExperienceDetails.acceptsType(GameEngine,'me','anal')),true);assert.equal(await el.locator('[data-free-type=anal]').isChecked(),true);await el.locator('[data-free-type=anal]').uncheck();assert.equal(await page.evaluate(()=>M386ExperienceDetails.acceptsType(GameEngine,'me','anal')),false);await shot('types');
  const sp=el.locator('[data-free-kind=spouse]');await sp.uncheck();await el.locator('[data-free-kind=neighbor]').uncheck();assert.equal(await sp.isChecked(),false);assert.equal(await page.evaluate(()=>[A5Free.config().kinds.spouse,A5Free.config().kinds.neighbor,A5Free.config().kinds.friend].join()),'false,false,true');
  for(const i of [0,1])await el.locator('[data-free-pick]').nth(i).check();assert.equal(await page.evaluate(()=>A5Free.config().picks.length),2);await sp.scrollIntoViewIfNeeded();await shot('kinds');
  assert(await page.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 free: party rounds, consent, counts, rollback, seven automatic ways, sandbox only, rest and limits');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
