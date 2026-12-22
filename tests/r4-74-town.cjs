'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const p=(id,templateId)=>({id,name:id,age:36,status:'single',look:{templateId}});
const a=p('a','portrait-a'),b=p('b','portrait-b'),c=p('c','portrait-b'),unseen=p('d','portrait-d');
const scenes=Object.fromEntries(['shop','park','creative_park','film_studio','market',...Array.from({length:17},(_,i)=>'scene'+i)].map(id=>[id,{id,shortName:id}]));
const state={day:1,year:1,period:0,money:1000,stats:{totalDeals:0,totalIncome:0,totalExpense:0},members:[a,b,c,unseen],friends:[],dating:[],marriages:[],n2:{actorId:'a',rapport:{'["a","b"]':10},profiles:{'p:a':{neighborhoods:{},balance:0},'p:b':{neighborhoods:{},balance:0}}}};
const engine={state,saveSlot:'formal',uid:1,isSandbox(){return this.saveSlot==='practice';}};
const profile=()=>state.n2.profiles['p:'+state.n2.actorId],lookup=id=>state.members.find(p=>p.id===id),read=id=>profile()?.neighborhoods[id]||{};
let saves=0,fail=false,gear={};
const window={GameEngine:engine,GAME_CONFIG:{SCENES:scenes},
 N2:{selectedId:()=>state.n2.actorId,actor:()=>lookup(state.n2.actorId),playable:p=>p?.age>=18,lookup,
  save:()=>{saves++;return !fail;},credit:(amt,id)=>{state.n2.profiles['p:'+id].balance+=amt;return true;},
  select:(ui,id)=>state.n2.actorId=id||''},
 N2Town:{read,progress:()=>({visited:Object.keys(scenes).filter(id=>read(id).visited).length,stamps:Object.keys(scenes).filter(id=>read(id).stamp).length,total:22}),
  travel:id=>{state.currentScene=id;return {ok:true}}},
 GameUI:{escapeAttr:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),closeModal(){},switchWorldView(){},renderAll(){}},M3Desk:{open(){}},
 M3Body:{slots:()=>gear},M3Clothing:{catalog:Array.from({length:6},(_,i)=>({id:'gear'+i,kind:'daily',type:'equipment'}))},
 PortraitEngine:{renderPortraitSVG:()=>'<img alt="portrait">'}};
const ctx=vm.createContext({window,structuredClone});
for(const f of ['js/m3VenueInvites.js','js/r4Health.js','js/r4TownProgress.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
const T=window.R4TownProgress,run=k=>T.run(k).ok;
const snap=()=>JSON.stringify(state);
const root={innerHTML:'',querySelectorAll:()=>[],isConnected:true};
const first=snap();T.render(root);assert.equal(first,snap());assert.equal(saves,0);
assert.match(root.innerHTML,/县城手账/);assert.match(root.innerHTML,/portrait/);assert(!root.innerHTML.includes('portrait-d'));
assert.equal(run('claim-explore|visit5'),false);assert.equal(saves,0);
for(const id of Object.keys(scenes).slice(0,6))profile().neighborhoods[id]={visited:1,stamp:{day:1}};
const before=snap();fail=true;assert.equal(run('claim-explore|visit5'),false);assert.equal(snap(),before);
fail=false;assert(run('claim-explore|visit5'));assert.equal(profile().balance,100);assert(!run('claim-explore|visit5'));
assert(run('claim-explore|stamp6'));assert.equal(profile().balance,280);
assert(run('host-start|park'));assert(!run('host-next|park'));profile().neighborhoods.park.chatted=1;
assert(run('host-next|park'));assert(!run('host-next|park'));
profile().neighborhoods.park.helped=1;assert(run('host-next|park'));assert(!run('host-next|park'));
state.day=2;profile().neighborhoods.park.visited=2;profile().neighborhoods.park.chatted=2;
assert(run('host-next|park'));assert(!run('host-next|park'));assert.equal(profile().balance,460);
state.currentScene='park';assert(!run('fashion-show|park'));
for(const [i,k] of ['head','neck','upper','hands','waist','feet'].entries())gear[k]={id:'gear'+i};
assert(run('fashion-show|park'));state.currentScene='creative_park';assert(!run('fashion-show|creative_park'));
state.day=3;assert(run('fashion-show|creative_park'));state.currentScene='film_studio';state.day=4;assert(run('fashion-show|film_studio'));assert.equal(profile().balance,1280);
assert(!run('portrait-collect|portrait-d'));assert(run('portrait-collect|portrait-b'));assert(!run('portrait-collect|portrait-b'));
state.n2.actorId='b';assert.equal(Object.keys(T.read()).length,0);assert.equal(profile().balance,0);
state.n2.actorId='';assert(run('festival-enroll'));assert(!run('festival-claim'));state.stats.totalDeals=2;
assert(run('festival-claim'));assert.equal(state.money,1600);assert(!run('festival-claim'));
assert(!run('observe-quarter'));engine.saveSlot='practice';assert(run('observe-quarter'));assert(!run('observe-quarter'));state.day=91;assert(run('observe-quarter'));
const previous=snap();T.render(root);assert.equal(snap(),previous);
state.dating.push({male:a,female:b});assert(run('role-select|a'));assert.equal(state.n2.actorId,'a');assert(run('role-office'));assert.equal(state.n2.actorId,'');
for(let i=0;i<1000;i++)state.members.push(p('long'+i,'portrait-'+i));
T.render(root);assert.match(root.innerHTML,/可见模板/);
const raw=JSON.stringify(state),renewed=JSON.parse(raw);assert.equal(renewed.r4TownProgress.records['p:a'].exploration.visit5,1);
console.log('PASS exploration / rollback / host / wardrobe / festival / role / yearbook / sandbox / portrait / 1000-member view');
