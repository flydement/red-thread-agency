const assert=require('node:assert/strict');
const a={id:'a',name:'甲',gender:'M',age:30},b={id:'b',name:'乙',gender:'F',age:29};
const m={id:'m',male:a,female:b,satisfaction:95,compatibility:95,m34InvitePrefs:{old:false}};
const state={day:3,countyV28:{adults:true},marriages:[m],n2:{profiles:{}}};
const e={state,isMarriageArchived:r=>!!r.archived,isSandbox:()=>true};
global.window={GameEngine:e,HouseholdRelations:{adults:()=>true},FamilyLife:{related:()=>false},
 PrivateHistory:{grown:p=>p.age>=18},M3Experience:{allowed:()=>true},
 M386ExperienceDetails:{actLabels:{hug:'拥抱'},preferenceLabels:{hug:'拥抱'},acceptsType:()=>true},
 N2:{actor:()=>a,profile:()=>({}),withRoster:f=>f(),selectedId:()=>a.id,getEnergy:()=>100,people:()=>[],lookup:()=>null,known:()=>false,rapport:()=>80,protected:()=>false}};
for(const n of ['relationshipOrientation','spouseIntimacy','a5Look','a5Free'])require('../js/'+n+'.js');
const F=window.A5Free;
window.A5View={capture:()=>()=>true,controls:()=>()=>{}};
function draw(tab='auto'){
 const body={querySelectorAll:()=>[]};
 F.render(body,{escapeAttr:String},'',{tab});
 return body.innerHTML;
}
assert.match(draw(),/配偶 1 位 · 1 位符合条件/);
m.spouseIntimacyPrefs={female:'no'};
assert.match(draw(),/配偶 1 位 · 0 位符合条件/);
assert.match(draw(),/data-free-pick="b"[^>]*disabled/);
assert.match(draw(),/乙 · 配偶暂不愿意/);
assert.equal(F.guests().length,0);
assert.match(draw('party'),/配偶暂不愿意/);
m.spouseIntimacyPrefs.female='yes';m.m34InvitePrefs.b=false;
assert.match(draw(),/一方已暂停邀约/);
m.m34InvitePrefs.b=true;window.M386ExperienceDetails.acceptsType=(e,id)=>id==='a';
assert.match(draw(),/没有共同接受的类型/);
m.archived=true;assert.match(draw(),/暂无配偶/);assert.doesNotMatch(draw(),/data-free-pick="b"/);
