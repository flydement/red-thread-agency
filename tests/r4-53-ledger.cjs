'use strict';
const assert=require('node:assert/strict');
global.window={};
global.document={getElementById:()=>({})};
require('../js/m3Desk.js');
const desk=window.M3Desk;
const state={stats:{totalIncome:50,totalExpense:20},r453Ledger:{income:40,expense:20,partial:true,rows:[]}};
for(let day=1;day<=721;day++){
  Object.assign(state,{day,year:Math.ceil(day/360),month:1+Math.floor((day-1)%360/30)});
  state.stats.totalIncome+=20;
  state.stats.totalExpense+=3;
  const prior=JSON.stringify(state);
  if(day===1) {
    assert.match(desk.ledgerMarkup(state),/部分/);
    assert.equal(JSON.stringify(state),prior);
  }
  desk.closeLedgerDay(state,state);
  desk.closeLedgerDay(state,state);
}
assert.equal(state.r453Ledger.rows.length,360);
assert.equal(state.r453Ledger.rows[0].income,20);
state.day++;
assert.match(desk.ledgerMarkup(state).replace(/<[^>]+>/g,''),/第 2 年 12 月 · 净额 \+¥510/);
console.log('PASS 721 days of daily/monthly totals, duplicate close and history cap');
