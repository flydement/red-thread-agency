'use strict';
// Test the real engine's batch loop without a browser or personal save.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../js/engine.js'),'utf8');
const methods=src.slice(src.indexOf('    fastForwardDays(days = 30) {'),src.indexOf('    settleWeekly() {'));
const proto=vm.runInNewContext('(class {'+methods+'})',{clamp:(n,a,b)=>Math.max(a,Math.min(b,n))}).prototype;
function fixture(handoffAt,advance=true){
 let calls=0;
 const e={state:{day:1,n2:{actorId:'lead'},a5Departed:{}},listeners:[],canUseSandboxTools:()=>true,saveGame:()=>true,emit(){},advancePeriod(){
  calls++;if(advance)this.state.day++;
  if(calls===handoffAt){delete this.state.n2.actorId;this.state.a5Departed.lead={cause:'natural'};return {advanced:advance,handoff:true};}
 }};
 for(const name of ['fastForwardDays','runFastPeriods','finishFastForward'])e[name]=proto[name];
 return {e,calls:()=>calls};
}
let t=fixture(1),r=t.e.fastForwardDays(7);
assert.equal(t.calls(),1);assert.equal(r.advancedDays,1);assert.equal(r.advancedPeriods,1);assert.equal(r.handoff,true);assert.match(r.msg,/重新选择人物/);
t=fixture(1,false);r=t.e.fastForwardDays(7);
assert.equal(t.calls(),1);assert.equal(r.advancedDays,0);assert.equal(r.advancedPeriods,0);assert.equal(r.handoff,true);
t=fixture(-1);r=t.e.fastForwardDays(2);
assert.equal(t.calls(),6);assert.equal(r.advancedPeriods,6);assert.equal(r.handoff,false);
console.log('PASS fast-forward stops at protagonist age handoff, including zero-advance and normal batches');
