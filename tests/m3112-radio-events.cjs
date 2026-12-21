'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const actors=[{id:'a',name:'甲',age:28,district:'东'},{id:'b',name:'乙',age:30,district:'东'},{id:'c',name:'丙',age:30,district:'西'}];
const e={state:{money:10000,currentScene:'park',day:1},addEventLog(){},saveGame(){}};
const window={GameUI:{},GAME_CONFIG:{SCENES:{park:{district:'东'},tea:{district:'西'}}},HouseholdRelations:{adults:()=>true,deskCases:()=>[]},
 NeighborAffairs:{radioCases:()=>[]},FamilyLife:{roster:()=>new Map()},CareerDisclosure:{radioCases:()=>actors.map(p=>({id:p.id,actor:p,job:'登记职业'})),expose:(e,area,id)=>({ok:id!=='a',msg:'职业记录已由电台曝光。'})}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/gossipRadio.js'),'utf8'),{window});
const g=window.GossipRadio,list=g.choices(e,'park');assert.equal(list.length,2);assert.equal(g.choices(e,'tea').length,0);
let wallet=5000;const pay={debit(n){if(wallet<n)return false;wallet-=n;return true;},refund(n){wallet+=n;}};
assert.equal(g.broadcast(e,'park',()=>0,list[0].key,pay).ok,false);assert.equal(wallet,5000);
const out=g.broadcast(e,'park',()=>{throw Error('targeted broadcast must not draw random item');},list[1].key,pay);
assert.equal(out.ok,true);assert.match(out.msg,/乙/);assert.equal(wallet,2000);assert.equal(e.state.money,10000);
assert.equal(g.broadcast(e,'park',()=>0,list[1].key,pay).ok,false);assert.equal(wallet,2000);assert.equal(g.choices(e,'park').length,1);
console.log('PASS: district eligibility, exact selection, stale case, wallet debit and failed case refund');
