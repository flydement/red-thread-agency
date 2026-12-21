'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
(async()=>{
 const player={id:'a',age:28,job:'失足妇女',gender:'F',name:'甲'},peer={id:'b',age:30,job:'会计',gender:'M',name:'乙'};
 const profiles={'p:a':{},'p:b':{preferred3111:['hand','oral']}};
 const a=profiles['p:a'];const e={state:{day:1,currentScene:'nightclub',n2:{profiles},m36Experience:{}},getUnspokenSecretEntries:()=>[]};
 let energy=30,money=0,recorded=[],enabled=true;
 const window={GameEngine:e,M3Experience:{enabled:()=>enabled,allowed:(e,a,b)=>a.id!==b.id},
  PrivateHistory:{recordMany:(e,people,opts)=>{recorded.push([people.map(p=>p.id),opts.activity,window.M386ExperienceDetails.sceneTypes(e,people),window.M386ExperienceDetails.energyItems(e,'a')]);return true;}},
  N2:{actor:()=>player,profile:id=>profiles['p:'+id],people:()=>[player,peer],lookup:id=>[player,peer].find(p=>p.id===id),isNearDeath:()=>false,
   playable:p=>p.age>=18,energyCost:(id,raw,opts)=>({cost:Math.ceil(raw*.5)*(opts.categoryItems??1)}),
   getEnergy:()=>energy,setEnergy:(id,val)=>{energy=val;},balance:()=>money,save(){},credit(amount,id,opts){if(id!=='a'||opts.source!=='personal')return false;money+=amount;return true;}}};
 const ctx=vm.createContext({window});
 for(const file of ['m386ExperienceDetails','m3Income'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),ctx);
 const job=window.M3Income;
 player.job='会计';assert(!job.act('hire','canary').ok);player.job='失足妇女';
 assert(job.act('hire','canary').ok);
 assert.equal(a.sideJob.peer,'b');assert.equal(job.view().active.peer.id,'b');
 const opts={peer:'b',actorConsent:true,peerConsent:true,types:['hand','oral']};
 assert(!job.act('shift','canary',{...opts,peerConsent:false}).ok);
 assert(!job.act('shift','canary',{...opts,types:['hand']}).ok);
 energy=9;assert(!job.act('shift','canary',opts).ok);assert.equal(energy,9);
 assert.equal(recorded.length,0);
 energy=30;assert(job.act('shift','canary',opts).ok);assert.equal(energy,20);
 assert.equal(recorded.length,1);assert.equal(recorded[0][3],2);assert.equal(recorded[0][2].join(','),'hand,oral');
 assert.equal(window.M386ExperienceDetails.energyItems(e,'a'),1);
 assert.equal(job.view().active.pay,1100);
 assert(!job.act('shift','canary',opts).ok);
 assert(job.act('claim','canary').ok);assert.equal(money,1100);
 assert(!job.act('claim','canary').ok);
 const source=fs.readFileSync(path.join(__dirname,'../js/n2.js'),'utf8');
 const energyFn=source.slice(source.indexOf('  function energyCost('),source.indexOf('  const spendEnergy='));
 const actual=vm.runInNewContext(energyFn+';energyCost',{window,hasSuccubusTraining:()=>true,
   chosenWorker:()=>false,privateDiscount:()=>0,E:()=>e});
 assert.equal(actual('a',5,{bodyActivity:'intimacy'}).cost,3);
 assert.equal(actual('a',5,{bodyActivity:'intimacy',categoryItems:2}).cost,6);
 assert.equal(actual('a',0,{bodyActivity:'intimacy',categoryItems:3}).cost,0);
 assert.equal(actual('a',5,{bodyActivity:'work',categoryItems:3}).cost,3);
 window.M386ExperienceDetails.withTypes(e,[player,peer],['hand','oral'],()=>{
   assert.equal(actual('a',5,{bodyActivity:'intimacy'}).cost,6);
   assert.equal(actual('unrelated',5,{bodyActivity:'intimacy'}).cost,3);
 });
 assert.equal(actual('a',5,{bodyActivity:'intimacy'}).cost,3);
 enabled=false;assert(!job.view().offers.some(x=>x.id==='canary'));
 console.log('PASS: career gate, stable customer, confirmations, per-item cost, fixed bonus, one payout, legacy one-item and free costs');
})().catch(e=>{console.error(e);process.exitCode=1});
