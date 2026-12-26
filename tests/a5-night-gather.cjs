'use strict';
// Night gatherings: not only a partner, 2-5 consenting grown adults, several scenes, talk vs stay.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5NightGather&&window.N2);
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,G=A5NightGather,o={};
   const mk=(id,name,g,age=32,job='教师')=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age,job,orientation:'bisexual',status:'single',mainTrait:'fiery',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,privateDailyIntimacyPreference:true,openRelationshipPreference:true,n2HotelPreference:true,privateCompanionIntimacyPreference:true});
   const me=mk('me','本人甲','M'),pal=mk('pal','友人乙','F'),pal2=mk('pal2','友人丙','F'),pal3=mk('pal3','友人丁','M'),pupil=mk('pupil','在读戊','F',19,'县中复读青年'),minor=mk('minor','少年己','F',17);
   s.members=[me,pal,pal2,pal3,pupil,minor];s.friends=[];s.dating=[];s.marriages=[];s.day=40;N2.select(GameUI,'me');
   for(const p of [pal,pal2,pal3,pupil,minor]){N2.recognize(p);N2.gainRapport(p.id,40,{affection:false});}
   const p=N2.profile('me');p.personalBalance=5000;p.energy=90;p.energyDay=s.day;
   CountyChronicle.setAdults(e,false);o.off=G.available();CountyChronicle.setAdults(e,true);
   o.guests=G.guests().map(x=>x.id).sort();
   o.home=G.finish('home',['pal'],'talk').ok;
   p.r4Housing88={home:'apartment',mode:'own',start:1,upgrades:{},lastRecovery:0};
   const until=()=>{for(let i=0;i<12;i++){if(['pal','pal2','pal3'].every(id=>G.yes(N2.lookup(id),s.day,'river:come')&&G.yes(N2.lookup(id),s.day,'river:stay')&&G.yes(N2.lookup(id),s.day,'hotel:come')&&G.yes(N2.lookup(id),s.day,'hotel:stay')&&G.yes(N2.lookup(id),s.day,'home:come')))return;s.day++;p.energyDay=s.day;p.energy=90;}};
   until();
   const cnt=id=>Number(M3Experience.count(e,id)),before=cnt('me'),rap=N2.rapport('pal');
   o.talk=G.finish('river',['pal'],'talk');
   o.talked=[o.talk.ok,cnt('me')===before,N2.rapport('pal')>rap,G.finish('river',['pal'],'talk').ok];
   s.day++;p.energyDay=s.day;p.energy=90;until();
   const cash=p.personalBalance,b0=cnt('me');
   o.stay=G.finish('hotel',['pal','pal2','pal3'],'stay');
   o.stayed=[o.stay.ok,o.stay.stayed,cnt('me')-b0,cnt('pal')>0,p.personalBalance===cash-80,G.finish('hotel',['pal'],'talk').ok];
   s.day++;p.energyDay=s.day;p.energy=90;until();
   o.pupil=G.finish('river',['pupil'],'talk').ok;o.minor=G.finish('river',['minor'],'talk').ok;
   const wife=mk('wife','配偶庚','F');wife.status='married';me.status='married';wife.openRelationshipPreference=false;me.openRelationshipPreference=false;
   s.members.push(wife);s.marriages=[{id:'m1',male:me,female:wife,satisfaction:80,compatibility:70,children:[],monthsMarried:2}];
   o.closed=G.finish('river',['pal'],'talk').ok;
   me.openRelationshipPreference=true;wife.openRelationshipPreference=true;me.openRelationshipMode='yes';wife.openRelationshipMode='yes';
   o.open=G.guests().some(x=>x.id==='pal');
   const snap=JSON.stringify([s.m36Experience,p.a5Gather,p.personalBalance]),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};
   o.rollback=[G.finish('river',['pal2'],'stay').ok,JSON.stringify([s.m36Experience,p.a5Gather,p.personalBalance])===snap];e.writeLiveSave=w;
   return o;
  });
  assert.equal(o.off,false);
  assert.deepEqual(o.guests,['pal','pal2','pal3']);
  assert.equal(o.home,false);
  assert.deepEqual(o.talked,[true,true,true,false]);
  assert.equal(o.stayed[0],true);assert.equal(o.stayed[1],3);assert.equal(o.stayed[2],3);assert.equal(o.stayed[3],true);assert.equal(o.stayed[4],true);assert.equal(o.stayed[5],false);
  assert.equal(o.pupil,false);assert.equal(o.minor,false);assert.equal(o.closed,false);assert.equal(o.open,true);
  assert.deepEqual(o.rollback,[false,true]);
  await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('gather');});
  assert.match(await page.locator('.a5-gather').innerText(),/夜聚/);
  assert.match(await page.locator('.a5-gather').innerText(),/江边夜风/);
  // 图文选单和搜索：场景点开才展开，搜索时已选的客人还在
  assert.equal(await page.locator('[data-gather-scene]').count(),0);
  await page.locator('[data-gather-guest]').first().click();assert.equal(await page.locator('[data-gather-drop]').count(),1);
  const found=await page.evaluate(()=>A5NightGather.guests().at(-1).name);
  await page.locator('[data-gather-find]').fill(found);assert.match(await page.locator('[data-gather-list]').innerText(),new RegExp(found));
  await page.locator('[data-gather-find]').fill('没有这个人');assert.match(await page.locator('[data-gather-list]').innerText(),/没有找到/);assert.equal(await page.locator('[data-gather-drop]').count(),1);
  await page.locator('[data-gather-open]').click();await page.locator('[data-gather-scene="tea"]').click();assert.match(await page.locator('[data-gather-open]').innerText(),/茶馆包间/);
  for(const k of ['game','rotate','stay','talk']){await page.locator('[data-gather-play][data-freeplay-pick="'+k+'"]').click();assert.equal(await page.locator('[data-gather-play][aria-pressed=true]').getAttribute('data-freeplay-pick'),k);}
  await page.locator('[data-gather-go="talk"]').click();assert.match(await page.locator('[data-gather-msg]').innerText(),/夜谈到这里|今晚没有人愿意过来/);// guests may decline
  assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 night gather: scenes, friends, groups, gates, fee, rollback and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
