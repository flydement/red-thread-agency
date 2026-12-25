const assert=require('node:assert/strict');
const p={personalBalance:100},state={year:1,month:1,day:1,period:0,n2:{actorId:'x',profiles:{'p:x':p}}},e={state};
global.window={GameEngine:e,GAME_CONFIG:{SCENES:{}}};
require('../js/r4DailyPanel.js');
const w=window.R4DailyPanel;
w.stage(e).commit();
function add(k,x){const b=p.personalBalance;p.personalBalance+=x;w.note(p,b,b+x,k)}
add('work',120);add('tea75',30);add('enterprise_cost',-150);
w.stage(e).commit();
const log=()=>p.r4Wallet81;
assert.deepEqual(log().rows.map(x=>[x.kind,x.delta,x.balance]),[['enterprise_cost',-150,100],['tea75',30,250],['work',120,220]]);
assert.deepEqual(log().months[0],{year:1,month:1,income:150,expense:150});
add('salary',50);state.month++;add('rent75',189);
w.stage(e).rollback();assert.equal(log().rows.length,3);w.stage(e).commit();
assert.deepEqual(log().months.map(x=>x.income),[189,200]);
w.stage(e).commit();assert.equal(log().rows.length,5);
add('daily',5);w.stage(e).rollback();p.personalBalance-=5;w.stage(e).commit();assert.equal(log().rows.length,5);
