'use strict';
// A5.147 private photos, calls from afar and the three-night cruise: clicks, gates, day limits, carry-over between nights, rollback and reload.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ready=()=>page.waitForFunction(()=>window.GameUI?.world&&window.A5FreeMore?.far&&window.A5FreePlay&&window.N2);
  const shot=n=>process.env.SHOT?page.locator('.a5-freeplay').screenshot({path:process.env.SHOT+n+width+'.png'}):null;
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await ready();
  await page.evaluate(()=>{
   const e=GameEngine,W=window.W={},far=A5FreeMore.far,one=q=>document.querySelector('.a5-freeplay '+q),all=q=>[...document.querySelectorAll('.a5-freeplay '+q)];
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,job:'教师',orientation:'bisexual',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,anonymousPreference:true,n2TalkPreference:true});
   W.seed=(more=()=>{})=>{
    e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);const me=mk('me','本人甲','M');
    s.members=[me,mk('p0','友人零','F'),mk('p1','友人一','F')];s.friends=[];s.marriages=[];s.privateCompanionThreads=[];s.neighborAffairs=[];s.day=40;s.period=2;N2.select(GameUI,'me');
    for(const x of s.members.slice(1)){N2.recognize(x);N2.gainRapport(x.id,50,{affection:false});}
    s.dating=[{id:'d1',male:me,female:s.members[1],affection:50,compatibility:80}];
    const p=N2.profile('me');p.energy=90;p.energyDay=40;p.personalBalance=5000;p.r4Housing88={home:'apartment',mode:'own',start:1,upgrades:{},lastRecovery:0};
    delete p.a5FreePlay;delete p.a5Trip;delete N2.profile('p0').a5FreePlay;delete N2.profile('p0').a5Trip;more(s,p);GameUI.closeModal?.();M3Desk.open('freeplay');
   };
   W.count=()=>Number(M3Experience.count(e,'me'));W.rec=()=>N2.profile('me').a5FreePlay;W.msg=()=>one('[data-freeplay-msg]').innerText;W.one=one;W.all=all;
   W.play=id=>{if(!one('[data-freeplay-play]'))one('[data-freeplay-open]').click();return one('[data-freeplay-play="'+id+'"]');};
   W.open=id=>{const x=W.play(id);if(x.disabled)throw Error(id+' 不能选：'+x.innerText);x.click();};
   W.press=(key,v)=>{const x=all('[data-more='+key+']').find(q=>v===undefined||q.dataset.v===String(v));if(!x)throw Error('没有 '+key+' '+v+'：'+one('')?.parentElement?.innerText);if(x.disabled)throw Error('不能点 '+x.innerText);x.click();return W.msg();};
   W.set=(k,v)=>one('[data-more-set='+k+'][data-freeplay-pick='+v+']').click();
   W.jump=n=>{const s=e.state;s.day+=n;const p=N2.profile('me');p.energy=60;p.energyDay=s.day;M3Desk.open('freeplay');};
   W.ctx=()=>({e,day:e.state.day,a:N2.actor(),p:N2.profile('me'),r:W.rec()||{}});
   W.guest=who=>W.press('who',who);
   W.night=(who,end,good=true)=>{W.open('cruise');W.press('who',who);const x=far.tonight(W.ctx()),set=who===x.old?[far.GUESTS[who].again,far.GUESTS[who].beats[1]]:far.GUESTS[who].beats;for(const q of set)W.press('pick',good?q[2]:(q[2]+1)%3);return W.press('end',end);};
  });
  const photo=await page.evaluate(()=>{
   const o={},far=A5FreeMore.far,shoot=(theme,light,good)=>{W.open('photo');W.set('theme',theme);W.set('light',light);W.press('start');for(const r of far.photoRounds(W.ctx(),'p0'))W.press('pick',good?r.best:['near','turn','rest'].find(k=>k!==r.best));};
   // since A5.172 any adult you know may be asked, not only a partner
   W.seed(s=>{s.dating=[];s.members=s.members.slice(0,1);});o.alone=W.play('photo').disabled;W.seed(s=>{s.dating=[];});o.single=W.play('photo').disabled;
   W.seed();let c=W.count();shoot('rain','back',true);W.press('end','stay');o.stay=[W.count()-c,W.rec().photos.length,W.rec().photos[0].score,GameEngine.state.dating[0].affection>50];
   o.again=A5FreePlay.finish('photo',[],['me','p0'],{peer:'p0',theme:'rain',light:'back',picks:['near','near','near'],end:'keep'}).ok;
   W.jump(1);c=W.count();shoot('river','side',false);o.cold=W.all('[data-more=end]').map(x=>x.dataset.v);W.press('end','drop');o.drop=[W.count()-c,W.rec().photos.length];
   W.jump(1);W.open('photo');W.set('theme','dance');W.set('light','lamp');W.press('start');W.press('pick','near');W.press('stop');o.stop=[W.rec().photos.length,W.rec().photoDay===GameEngine.state.day];
   const good={peer:'p0',theme:'dance',light:'lamp',end:'keep'};
   o.cheat=[A5FreePlay.finish('photo',[],['me','nobody'],{...good,peer:'nobody',picks:['near','near','near']}).ok,A5FreePlay.finish('photo',[],['me'],{...good,picks:['near','near','near']}).ok,A5FreePlay.finish('photo',[],['me','p0'],{...good,picks:['near']}).ok];
   shoot('dance','lamp',true);W.press('end','keep');
   // the same album from the partner's side, hidden after a break-up
   N2.select(GameUI,'p0');M3Desk.open('freeplay');W.open('photo');o.shared=W.all('.a5-prints figure').length;W.press('erase');o.erased=N2.profile('me').a5FreePlay.photos.length;
   GameEngine.state.dating=[];M3Desk.open('freeplay');o.gone=W.all('.a5-prints figure').length;
   // someone who is not a partner: never without their own yes, and never under 18
   const ask=who=>A5FreePlay.finish('photo',[],who,{...good,peer:'p1',picks:['near','near','near']}).ok;
   W.seed();o.known=[ask(['me']),ask(['me','p1']),W.rec().photos.length];W.seed(s=>{s.members[2].age=17;});o.young=ask(['me','p1']);
   W.seed(s=>{for(const x of s.members.slice(1))x.age=17;});o.minor=[W.play('photo').disabled,A5FreePlay.finish('photo',[],['me','p0'],{...good,picks:['near','near','near']}).ok];
   W.seed();W.open('photo');return o;
  });
  assert.deepEqual(photo,{alone:true,single:false,stay:[1,1,4,true],again:false,cold:['keep','drop'],drop:[0,1],stop:[1,false],cheat:[false,false,false],shared:2,erased:1,gone:0,known:[false,true,1],young:false,minor:[true,false]});
  await shot('photo');
  const call=await page.evaluate(()=>{
   const o={},far=A5FreeMore.far,s=()=>GameEngine.state;
   const talk=good=>{W.open('call');W.press('start');const ids=far.talks(W.ctx(),'p0');for(const i of ids)W.press('pick',good?far.TALKS[i][2]:(far.TALKS[i][2]+1)%3);W.press('hang');return ids;};
   W.seed();o.home=W.play('call').disabled;
   W.seed((st,p)=>{p.a5Trip={to:'sea',from:40,back:43,mate:'p0',log:[],night:0};});o.same=W.play('call').disabled;
   const away=()=>W.seed(()=>{N2.profile('p0').a5Trip={to:'sea',from:40,back:43,mate:'',log:[],night:0};});
   away();s().period=0;M3Desk.open('freeplay');W.open('call');o.noon=W.all('[data-more]').length;s().period=2;
   away();let c=W.count();const a=talk(true);o.twice=A5FreePlay.finish('call',[],['me','p0'],{peer:'p0',picks:[0,0,0]}).msg;W.jump(1);const z=talk(true);o.fresh=a.every(i=>!z.includes(i));o.calls=[W.count()-c,W.rec().call.heat,W.rec().call.nights];
   o.early=A5FreePlay.finish('call',[],['me','p0'],{step:'meet',close:true}).ok;
   W.jump(2);o.cont=W.rec().call.back===s().day;W.open('call');const was=s().dating[0].affection;W.press('meet','close');o.meet=[W.count()-c,W.rec().call,s().dating[0].affection-was];
   away();talk(false);W.jump(3);o.cold=W.play('call').disabled;
   away();talk(true);W.jump(7);o.late=W.play('call').disabled;
   away();talk(true);W.jump(3);const w=GameEngine.writeLiveSave;GameEngine.writeLiveSave=()=>{throw Error('full');};c=W.count();o.roll=[A5FreePlay.finish('call',[],['me','p0'],{step:'meet',close:true}).ok,W.count()-c,W.rec().call.heat];GameEngine.writeLiveSave=w;
   away();W.open('call');W.press('start');return o;
  });
  assert.match(call.twice,/今晚已经打过/);delete call.twice;
  assert.deepEqual(call,{home:true,same:true,noon:0,fresh:true,calls:[0,6,2],early:false,cont:true,meet:[1,null,8],cold:true,late:true,roll:[false,0,3]});
  await shot('call');
  const sea=await page.evaluate(()=>{
   const o={},s=()=>GameEngine.state,go=()=>{W.seed();W.open('cruise');W.press('board');W.open('cruise');const m=W.press('enter');if(!W.rec()?.cruise)throw Error(m);};
   W.seed((st,p)=>{p.personalBalance=10;});o.poor=W.play('cruise').disabled;
   const n0=()=>s().members.length;
   go();o.cash=N2.profile('me').personalBalance;o.town=n0();const g=W.rec().cruise.guests;o.guests=[g.length,g.every(p=>p.age>=22&&RelationshipOrientation.mutual(N2.actor(),p)&&!s().members.some(x=>x.id===p.id)&&!N2.people().some(x=>x.id===p.id))];
   let c=W.count();W.night(0,'stay');o.one=[W.count()-c,A5FreePlay.finish('cruise',[],['me',g[0].id],{who:0,picks:[1,0],end:'bye'}).ok];
   W.jump(1);o.old=(W.open('cruise'),W.all('.a5-cruise-guest').length);W.night(0,'promise');W.jump(1);W.night(0,'stay');o.same=[W.count()-c,W.rec().cruiseEnds];
   go();W.night(0,'promise');W.jump(1);W.night(1,'bye');W.jump(1);W.night(2,'bye');o.chair=W.rec().cruiseEnds;
   go();W.night(0,'promise');W.jump(1);W.night(0,'bye');W.jump(1);W.night(2,'bye');o.kept=W.rec().cruiseEnds;
   go();c=W.count();for(const i of [0,1,2]){if(i)W.jump(1);W.night(i,'bye',false);}o.sea=[W.rec().cruiseEnds,W.count()-c];
   go();c=W.count();for(const i of [0,1,2]){if(i)W.jump(1);W.night(i,'stay');}o.cards=[W.rec().cruiseEnds,W.count()-c,n0()===o.town];
   // no warmth, no consent, or a partner aboard without the open agreement: nobody stays the night
   go();const id=W.rec().cruise.guests[0].id;c=W.count();
   o.gates=[A5FreePlay.finish('cruise',[],['me',id],{who:0,picks:[0,1],end:'stay'}).ok,A5FreePlay.finish('cruise',[],['me'],{who:0,picks:[1,0],end:'stay'}).ok,A5FreePlay.finish('cruise',[],['me',id],{who:1,picks:[1,0],end:'stay'}).ok,A5FreePlay.finish('cruise',[],['me',id],{who:2,picks:[2,0],end:'promise'}).ok];
   N2.profile('me').a5Trip.mate='p0';o.mate=A5FreePlay.finish('cruise',[],['me',id],{who:0,picks:[1,0],end:'stay'}).msg;N2.profile('me').a5Trip.mate='';
   const w=GameEngine.writeLiveSave;GameEngine.writeLiveSave=()=>{throw Error('full');};o.roll=[A5FreePlay.finish('cruise',[],['me',id],{who:0,picks:[1,0],end:'stay'}).ok,W.rec().cruise.nights.length];GameEngine.writeLiveSave=w;o.none=W.count()-c;
   s().period=0;M3Desk.open('freeplay');W.open('cruise');o.noon=W.all('[data-more]').length;s().period=2;M3Desk.open('freeplay');W.night(0,'promise');W.jump(1);GameEngine.saveGame();W.open('cruise');return o;
  });
  assert.match(sea.mate,/各玩各的/);delete sea.mate;
  assert.deepEqual(sea,{poor:true,cash:4020,town:3,guests:[3,true],one:[1,false],old:2,same:[2,['one']],chair:['chair'],kept:['kept'],sea:[['sea'],0],cards:[['cards'],3,true],gates:[false,false,false,false],roll:[false,0],none:0,noon:0});
  await shot('cruise');
  assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  await page.reload({waitUntil:'domcontentloaded'});await ready();
  assert.deepEqual(await page.evaluate(()=>{const r=N2.profile('me').a5FreePlay.cruise;return [r.nights.length,r.guests.length];}),[1,3]);
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 free nights: photos, calls, cruise, gates, day limits, rollback and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
