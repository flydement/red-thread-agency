'use strict';
// 秘密情人 = 私密伴侣：旧存档转入同一份台账，只出现一次，能找到、能聊天、能同去小剧场。
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameEngine?.state&&window.A5StreetShow&&window.N2?.select);
  const out=await page.evaluate(()=>{
   const e=GameEngine,o={};window.LiveTelevision=null;GameUI.closeModal();GameUI.showEventModal=()=>{};CountyChronicle.setAdults(e,true);e.state.gameOver=false;
   const mk=(id,g,x)=>({...e.generateRandomCharacter(g,'office'),id,name:id,gender:g,age:30,status:'single',romanticPreference:'any',orientation:'hetero',n2RelationshipPreference:true,n2TalkPreference:true,privateDailyIntimacyPreference:true,intimacyConfirmed:false,needsParentConfirm:false,countyHouseholdPressure:false,health:90,marital:'未婚',job:'职员',...x});
   const a=mk('lead','F'),h=mk('hub','M');e.state.members=[];e.state.friends=[];e.state.marriages=[];
   e.state.dating=[{id:'d1',male:h,female:a,affection:70,compatibility:70,dates:0,daysDating:0,weeksDating:0,unrevealedSecrets:[]}];
   e.state.privateCompanionThreads=[];e.state.privateCompanionSocial=[];
   e.state.m3Flings=[{leadId:'lead',stranger:mk('lover','M',{marital:'已婚',job:'司机'}),scene:'park',spark:88,day:1,used:[],nights:2,lover:true}];
   e.state.m3Affairs={lead:{day:0,used:[],runs:{market:{with:'fling:lover',path:[0,1]}},done:{}}};
   e.state.a5Shows={lead:{day:e.state.day,used:['park'],run:{day:e.state.day,show:'park',mate:'fling:lover',answers:[]}}};
   const load=()=>e.importSaveJSON(e.exportSaveJSON()).ok;
   o.load=[load(),load()];
   const s=e.state,L=()=>PrivateCompanion.linked(e,'lead'),t=L()[0].thread;
   o.once=[s.m3Flings.length,s.privateCompanionThreads.length,L()[0].value,s.members.length,[...FamilyLife.roster(e).keys()].filter(id=>id==='lover').length];
   o.moved=[s.m3Affairs.lead.runs.market.with==='pc:'+t.id,s.a5Shows.lead.run.mate==='pc:'+t.id];
   o.company=A5StreetAffairs.company(e,s.dating[0].female).map(c=>c.person.id+c.label+(c.why||''));
   const total=id=>Number(M3Experience.summary(e,id).total),n=[total('lead'),total('lover')],r=A5StreetAffairs.go(e,'lead','market','pc:'+t.id,0);
   o.sex=[r.ok,/好感 \+/.test(r.msg),total('lead')-n[0],total('lover')-n[1],L()[0].thread.intimateCount,L()[0].value];
   s.a5Shows.lead.run=null;s.a5Shows.lead.used=[];N2.credit(200,'lead',{source:'personal'});s.money+=500;
   const w=A5StreetShow.watch(e,'lead','market','pc:'+t.id);o.show=w.ok||w.msg;
   o.desk=PrivateCompanion.snapshot(e,'lead').threads.map(x=>[x.people.map(p=>p.name+(p.unavailable?'!':'')).sort().join(),x.reason]);
   o.chat=PrivateCompanion.act(e,t.id,'lead','topic','everyday').ok;
   const guest=e.state.privateCompanionThreads[0].guest,ageBefore=guest.age;
   e.ageAllCharactersForNewYear((e.state.year||1)+1);o.age=guest.age;o.aged=guest.age===ageBefore+1;
   N2.select(GameUI,'lead');o.known=[N2.known('lover'),N2.status('lover'),N2.rapport('lover')>=88];
   return o;
  });
  assert.deepEqual(out,{load:[true,true],once:[0,1,88,0,1],moved:[true,true],company:['hub交往中','lover私密伴侣'],sex:[true,true,1,1,1,100],show:true,aged:true,
   desk:[['lead,lover','']],chat:true,age:31,known:[true,'私密伴侣',true]});
  const shown=await page.evaluate(()=>{
   const e=GameEngine,lead=e.state.dating[0].female,mate=PrivateCompanion.linked(e,'lead')[0];
   N2.select(GameUI,'lead');N2Relations.open(GameUI,mate.person);
   const text=document.getElementById('n2RelationshipPanel')?.innerText||'';
   const hit=text.match(/私密伴侣 · 好感 (\d+)/);
   return {linked:mate.value,shown:hit?Number(hit[1]):null,thread:mate.thread.affinity};
  });
  assert.equal(shown.shown,shown.linked);
  assert.ok(shown.thread>=shown.linked);
  const mates=await page.evaluate(()=>{
    N2.select(GameUI,'lead');
    return {listed:N2.known('lover')?N2.status('lover'):'',mates:(PrivateCompanion.linked(GameEngine,'lead')||[]).map(x=>x.person.id)};
  });
  assert.equal(mates.listed,'私密伴侣');
  assert.deepEqual(mates.mates,['lover']);
  // 邂逅页给出入口；聊天真的能打开
  await page.evaluate(()=>M3AdultMoments.open('strangers'));
  await page.locator('#m3251Companions').waitFor();assert.equal(await page.locator('[data-m3251-talk]').count(),1);
  assert.equal(await page.getByText('秘密情人').count(),0);
  assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  if(process.env.SHOT)await page.locator('#m3251Companions').scrollIntoViewIfNeeded(),await page.screenshot({path:process.env.SHOT+'1.png'});
  await page.locator('[data-m3251-show]').click();
  assert.match(await page.locator('#a5ShowMate option:checked').innerText(),/lover · 私密伴侣/);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+'2.png'});
  await page.evaluate(()=>M3AdultMoments.open('strangers'));
  await page.locator('[data-m3251-talk]').click();
  await page.waitForFunction(()=>/lover/.test(document.getElementById('modalSheet').innerText)&&!document.getElementById('m3251Strangers'));
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+'3.png'});
  await page.evaluate(()=>M3AdultMoments.open('strangers'));
  await page.locator('[data-m3251-desk]').click();
  await page.locator('#privateCompanionDesk [data-pc-thread-row]').filter({hasText:'lover'}).first().waitFor();
  await page.waitForFunction(()=>document.getElementById('privateCompanionDesk').getBoundingClientRect().top<500);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+'4.png'});
  // 双方都单身后可以转为正式交往，不留重复记录
  const formal=await page.evaluate(()=>{const e=GameEngine,s=e.state,t=PrivateCompanion.linked(e,'lead')[0].thread,no=M3Strangers.goPublic(e,'lead',t.id).ok;
   s.m3Affairs={lead:{day:0,used:[],runs:{market:{with:'pc:'+t.id,path:[0]}},done:{}}};
   s.a5Shows={lead:{day:s.day,used:[],run:{day:s.day,show:'park',mate:'pc:'+t.id,answers:[0]}}};
   s.members=[{...s.dating[0].female,status:'single'}];s.dating=[];t.guest.marital='未婚';const r=M3Strangers.goPublic(e,'lead',t.id);
   const key=A5StreetAffairs.company(e,s.dating[0].female).find(c=>c.person.id==='lover')?.key;
   return [no,r.ok,s.dating.length,A5StreetAffairs.company(e,s.dating[0].female).map(c=>c.person.id+c.label),e.importSaveJSON(e.exportSaveJSON()).ok,A5StreetAffairs.view(e,'lead','market',key).n,s.a5Shows.lead.run.mate===key];});
  assert.deepEqual(formal,[false,true,1,['lover交往中'],true,1,true]);
  const stuck=await page.evaluate(()=>{
   const e=GameEngine,mk=(id,g,x)=>({...e.generateRandomCharacter(g,'office'),id,name:id,gender:g,age:30,status:'single',romanticPreference:'any',orientation:'hetero',n2RelationshipPreference:true,n2TalkPreference:true,privateDailyIntimacyPreference:true,needsParentConfirm:false,countyHouseholdPressure:false,health:90,marital:'未婚',job:'职员',...x});
   const lead=mk('lead2','F');e.state.members=[];e.state.dating=[{id:'d2',male:mk('hub2','M'),female:lead,affection:70,compatibility:70,dates:0,daysDating:0,weeksDating:0,unrevealedSecrets:[]}];
   e.state.privateCompanionThreads=Array.from({length:80},(_,i)=>({id:'full'+i,participantIds:['lead2','other'+i],day:1,affinity:60}));
   e.state.m3Flings=[{leadId:'lead2',stranger:mk('stuck','M',{marital:'已婚'}),scene:'park',spark:80,day:1,used:[],nights:1,lover:true}];
   const n=M3Strangers.unite(e);N2.select(GameUI,'lead2');
   const host=document.createElement('div');M3Strangers.render(host);
   return {n,note:e.state.m3Flings[0]?.mergeNote||'',text:host.innerText||''};
  });
  assert.equal(stuck.n,0);
  assert.match(stuck.note,/名单已满|未能合并/);
  assert.match(stuck.text,/秘密情人/);
  assert.match(stuck.text,/名单已满|未能合并/);
  assert.deepEqual(errors,[]);console.log('PASS companion merge');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
