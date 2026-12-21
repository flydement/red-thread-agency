'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../js/n2Street.js'),'utf8');
const fn=source.slice(source.indexOf('  function bathGuests('),source.indexOf('  const bathScrubFee'));
const actor={id:'self',gender:'F',age:30};
const roster=[actor,{id:'45',gender:'M',age:45},{id:'60',gender:'M',age:60},
  {id:'44',gender:'M',age:44},{id:'woman',gender:'F',age:52},{id:'minor',gender:'M',age:17},
  {id:'gone',gender:'M',age:66,unavailable:true}];
const older=g=>g.person.gender==='M'&&g.person.age>=45;
for(const people of [roster,[actor]]){
 const game={state:{day:7},generateRandomCharacter:(_,{gender,bathGuest})=>({gender,age:bathGuest==='older'?50:38})};
 const bathGuests=vm.runInNewContext(fn+';bathGuests',{api:()=>({
  people:()=>people,known:id=>id==='45',playable:p=>!p.unavailable
 }),adult:p=>p.age>=18});
 for(let n=2;n<=10;n++){
  let calls=0;
  const result=bathGuests(game,actor,()=>calls++===0?(n-2+.1)/9:.61);
  assert.equal(result.length,n);
  assert.equal(result.filter(older).length,n===2?2:Math.min(n-1,Math.ceil(n*2/3)));
  assert.equal(new Set(result.map(g=>g.person.id)).size,n);
  assert(result.some(g=>!g.familiar));
  assert(!result.some(g=>['self','minor','gone'].includes(g.person.id)));
  if(people.length>1)assert(result.some(g=>g.person.id==='45'&&g.familiar));
 }
}
console.log('PASS pool age quota, exact age 45, fallback visitors, eligible roster and unique IDs');
