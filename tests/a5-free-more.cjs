'use strict';
// A5.102 slow plays (dare, role play, blindfold, wish list, inn) by clicks, with gates, rollback and shorter pages.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{await Promise.all([[390,844],[320,700],[1280,900]].map(async([width,height])=>{
  const page=await b.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(8000);page.setDefaultNavigationTimeout(30000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.A5FreeMore&&window.A5FreePlay&&window.N2);
  const o=await page.evaluate(()=>{
   const e=GameEngine,o={runs:{}},M=A5FreeMore,F=A5FreePlay,one=q=>document.querySelector('.a5-freeplay '+q),all=q=>[...document.querySelectorAll('.a5-freeplay '+q)];
   const mk=(id,name,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age:30,job:'教师',orientation:'bisexual',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,anonymousPreference:true,n2TalkPreference:true});
   const seed=(more=()=>{})=>{
    e.enterSandbox('fresh');const s=e.state;CountyChronicle.setAdults(e,true);const me=mk('me','本人甲','M');
    s.members=[me];for(let i=0;i<6;i++)s.members.push(mk('p'+i,'友人'+i,i%2?'M':'F'));const young=mk('young','青年戊','F');young.age=17;s.members.push(young);
    s.friends=[];s.marriages=[];s.privateCompanionThreads=[];s.neighborAffairs=[];s.day=40;s.period=2;N2.select(GameUI,'me');
    for(const x of s.members.slice(1)){N2.recognize(x);N2.gainRapport(x.id,50,{affection:false});}
    s.dating=[{id:'d1',male:me,female:s.members[1],affection:50,compatibility:80}];
    for(const x of s.members)delete N2.profile(x.id).health174; // each case starts healthy
    const p=N2.profile('me');p.energy=90;p.energyDay=40;p.personalBalance=5000;p.r4Housing88={home:'apartment',mode:'own',start:1,upgrades:{},lastRecovery:0};
    delete p.a5FreePlay;delete p.a5Trip;more(s,p);GameUI.closeModal?.();M3Desk.open('freeplay');
   };
   const count=()=>Number(M3Experience.count(e,'me')),msg=()=>one('[data-freeplay-msg]').innerText,rec=()=>N2.profile('me').a5FreePlay;
   const play=id=>{if(!one('[data-freeplay-play]'))one('[data-freeplay-open]').click();return one('[data-freeplay-play="'+id+'"]');};
   const open=id=>{const x=play(id);if(x.disabled)throw Error(id+' 不能选');x.click();};
   const guests=(...ids)=>{for(const id of ids)all('[data-freeplay-guest]').find(x=>x.dataset.freeplayGuest===id).click();};
   const press=(key,v)=>{const x=all('[data-more='+key+']').find(q=>v===undefined||q.dataset.v===String(v));if(!x)throw Error('没有 '+key+' '+v+'：'+one('').parentElement?.innerText);if(x.disabled)throw Error('不能点 '+x.innerText);x.click();return msg();};
   const nextDay=()=>{const s=e.state;s.day++;const p=N2.profile('me');p.energy=60;p.energyDay=s.day;M3Desk.open('freeplay');};
   const run=(name,fn,add)=>{const was=count();let error='';try{fn();}catch(x){error=x.message;}o.runs[name]=[error,count()-was,add];};
   const ctx=()=>({day:e.state.day,a:N2.actor()});
   const dare=()=>{open('dare');guests('p0','p1');press('start');const rs=M.dareRounds(ctx(),['p0','p1']);return rs.map(r=>r.best||'truth');};
   seed();run('dareStay',()=>{for(const k of dare())press('pick',k);press('end','stay');},2);
   seed();run('dareBye',()=>{for(const k of dare())press('pick',k);press('end','bye');},0);
   seed();run('dareCold',()=>{for(const k of dare())press('pick',k==='pass'?'truth':k==='truth'?'dare':'pass');if(all('[data-more=end]').some(x=>x.dataset.v==='stay'))throw Error('气氛不够也能留下');press('end','bye');},0);
   o.cheat=[F.finish('dare',['p2'],['me','p2'],{stay:true,picks:['pass','pass','pass','pass','pass'],heat:9}).ok,F.finish('dare',['p0'],['me','p0'],{stay:true}).ok];
   const role=(script,limit,picks)=>{open('role');guests('p0');for(const [k,v] of [['script',script],['limit',limit]])one('[data-more-set='+k+'][data-freeplay-pick='+v+']').click();press('start');for(const k of picks)press('pick',k);};
   for(const [k,s] of Object.entries(M.SCRIPTS)){seed();run('role·'+k,()=>{role(k,'stay',s.beats.map(x=>x[2]));press('end','stay');if(!rec().scripts.includes(k))throw Error('没有记下剧本');},1);}
   seed();run('roleTalk',()=>{role('shop','talk',[0,1,2]);if(all('[data-more=end]').length!==1)throw Error('界限没有守住');press('end','bye');o.bond=e.state.dating[0].affection;},0);
   o.limit=F.finish('role',['p1'],['me','p1'],{script:'shop',limit:'talk',picks:[0,1,2],stay:true}).msg;
   seed();run('roleStop',()=>{role('crew','stay',[1]);press('stop');if(rec()?.role)throw Error('喊停不该算做过');},0);
   seed();run('blindStay',()=>{open('blind');guests('p0','p1','p2');press('start');if(all('[data-more=pick]').length)throw Error('没有先记习惯');press('ready');for(const id of M.blindGame(ctx(),['p0','p1','p2']).rounds)press('pick',id);press('end','stay');},3);
   seed();run('blindHabits',()=>{const g=M.blindGame(ctx(),['p0','p1','p2','p3']);if(new Set(Object.values(g.habit).map(x=>x[0])).size!==4)throw Error('习惯重复');},0);
   const write=()=>{open('wish');for(const k of ['letter','walk','slow'])one('[data-more-mine='+k+']').click();press('send');for(const x of all('[data-more-accept]').map(v=>v.dataset.moreAccept))one('[data-more-accept='+x+']').click();return press('write');};
   seed();run('wish',()=>{
    write();o.open=rec().wishes.open;let close=0;
    for(const [i,k] of o.open.entries()){if(i)nextDay();open('wish');press('wish',k);close+=M.WISHES[k].close?1:0;if(i<o.open.length-1&&all('[data-more=wish]').some(x=>!x.disabled))throw Error('一天做了两个');}
    o.close=close;o.wishDone=[rec().wishes,rec().wishTotal,e.state.dating[0].affection>50];
   },-1);
   seed();run('wishDrop',()=>{write();press('drop');if(rec().wishes)throw Error('没有收起');},0);
   seed(s=>{s.dating=[];});o.alone=play('wish').disabled;
   seed(s=>{s.members[1].age=17;});o.minorMate=[play('wish').disabled,F.finish('dare',['young'],['me','young'],{picks:['truth','truth','truth','truth','truth']}).ok];
   const away=(s,p)=>{p.a5Trip={to:'sea',from:40,back:43,mate:'p0',log:[],night:0};};
   for(const [k,add] of [['talk',0],['bath',0],['stay',1],['swap',2]]){seed(away);run('inn·'+k,()=>{open('inn');const cash=N2.profile('me').personalBalance;press('inn',k);if(cash-N2.profile('me').personalBalance!==120)throw Error('房费不对');nextDay();open('inn');press('morning');if(!play('inn').textContent.includes('住过了'))throw Error('还能再住');},add);}
   seed(away);const snap=()=>JSON.stringify([e.state.m36Experience,rec(),N2.profile('me').personalBalance]),was=snap(),w=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('full');};
   o.rollback=[F.finish('inn',[],['me','p0'],{kind:'stay'}).ok,snap()===was];e.writeLiveSave=w;
   o.noConsent=F.finish('inn',[],['me'],{kind:'stay'}).ok;
   seed();N2.setEnergy('me',5);o.tired=F.finish('dare',['p0'],['me','p0'],{picks:['truth','truth','truth','truth','truth']}).msg;
   return o;
  });
  for(const [k,v] of Object.entries(o.runs)){assert.equal(v[0],'',k+' '+v[0]);if(v[2]>=0)assert.equal(v[1],v[2],k);}
  assert.equal(o.runs.wish[1],o.close);assert.deepEqual(o.wishDone,[null,1,true]);assert.deepEqual(o.cheat,[false,false]);assert.equal(o.bond,52);assert.match(o.limit,/只演戏|做过/);
  assert.equal(o.alone,true);assert.deepEqual(o.minorMate,[true,false]);assert.deepEqual(o.rollback,[false,true]);assert.equal(o.noConsent,false);assert.match(o.tired,/精力/);
  const fits=async()=>assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
  await fits();
  // 长页面收短以后，功能都还在
  await page.evaluate(()=>M3Desk.open('town'));assert.equal(await page.locator('[data-town-scene-row]:visible').count(),6);await fits();
  await page.locator('[data-town-scene-all]').click();assert.equal(await page.locator('[data-town-scene-row]:visible').count(),await page.evaluate(()=>Object.keys(GAME_CONFIG.SCENES).length));
  await page.locator('[data-town-scene-all]').click();assert.equal(await page.locator('[data-town-scene-row]:visible').count(),6);
  await page.evaluate(()=>M3Desk.open('career'));const jobs=page.locator('[data-r486-job]:visible');assert.equal(await jobs.count(),1);
  await page.locator('[data-r486-menu]').click();await fits();await page.locator('[data-r486-pick=food]').click();assert.equal(await jobs.getAttribute('data-r486-job'),'food');await fits();
  await page.evaluate(()=>M3Desk.open('daily'));assert.equal(await page.locator('.r491-slim:visible').count(),0);await page.locator('[data-r491-filter=all]').click();assert(await page.locator('.r491-slim:visible').count()>5);await fits();
  await page.locator('[data-r491-filter=all]').click();await page.locator('[data-r481-action=wallet]').click();assert.match(await page.locator('#m3Board').innerText(),/个人钱包/);
  assert.deepEqual(errors,[]);await page.close();
 }));console.log('PASS a5 free more: five slow plays by clicks, gates, limits, rollback and shorter pages');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
