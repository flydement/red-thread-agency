'use strict';
const assert=require('node:assert/strict');
global.window={};
require('../js/r4Scheduler.js');
require('../js/r4Autonomy.js');
const sch=window.R4Scheduler;
const e={state:{day:2,period:0,members:[{id:'a',age:33,status:'single',patience:20}]},isSandbox:()=>true};
assert(sch.setEnabled(e,true).ok);
sch.setCategory(e,'daily',true);
assert.equal(sch.getConfig(e).intervalDays,1);
assert.equal(sch.setIntervalDays(e,0).ok,false);
for (const interval of [3,7]) {
  assert(sch.setIntervalDays(e,interval).ok);
  const first=e.state.day;
  for(let i=0;i<=interval;i++) {
    e.state.day=first+i;
    window.R4Autonomy.plan(e);
    assert.equal(sch.pendingCount(),i%interval===0?1:0);
    sch.cancelPendingTasks('test');
  }
}
e.isSandbox=()=>false;
assert.equal(sch.setIntervalDays(e,1).ok,false);
assert.equal(sch.getConfig(e).enabled,false);
assert(!sch.stripForFormalSave({...e.state,saveMode:'normal'}).r4Autonomy);
console.log('PASS sandbox-only cadence, no backfill and formal isolation');
