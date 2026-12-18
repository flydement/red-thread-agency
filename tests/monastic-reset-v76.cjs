'use strict';
const assert=require('node:assert/strict');
const clearedCache=[];
global.window={PortraitEngine:{clearCacheForCharacter:id=>clearedCache.push(id)}};
require('../js/monasticReset.js');
const api=window.MonasticReset;
const prior={
 id:'p1',name:'同名人物',age:60,gender:'F',status:'single',appTier:3,styleTag:'refined',lookScore:81,
 look:{templateId:'f_intl_west01',_v2Resolved:true,_manualLocked:true,acc:'glasses',flipX:true},portraitStyling:{vibe:'quiet'},
 isForeign:true,nationality:'加拿大',ethnicityTag:'白人',faith:'无宗教信仰',
 job:'英语教师',mainTrait:'gentle',patience:99,marital:'离异',marriageCount:2,divorcedReturn:true,
 hasKids:true,childrenCount:2,profileChildIds:['child-old'],intimacyStatus:'experienced',intimacyConfirmed:true,
 privateContinuations:[{id:'private-row',person:{id:'unused-person',name:'他人'}}],monasticPoints:999,
 relationshipHistory:[{id:'affair',kind:'unfaithful',otherId:'other'},{id:'third',kind:'third',otherId:'other'},{id:'neutral',kind:'friendship'}],
 exes:[{id:'a',reason:'感情破裂分手'},{id:'b',reason:'友好分开'}],
 occupationHistory:[{job:'黑社会',to:'便利店员'},{job:'建筑工人',to:'英语教师'}],
 educationHistory:[{edu:'大专'}],charmTags:['背叛者','早睡晨练']
};
const duplicate=JSON.parse(JSON.stringify(prior));
const other={...JSON.parse(JSON.stringify(prior)),id:'other'};
const oldArchive=JSON.parse(JSON.stringify(prior));
const eng={uid:1,state:{
 members:[prior,other],walkIns:[duplicate],monasticArchives:[{person:oldArchive}],marriages:[],
 arrestedList:[{id:'p1',name:'同名人物',day:2},{id:'other',name:'同名人物',day:2}],
 eventLog:[{tag:'抓捕',text:'供历史查询的小镇事件'}],
 childLifeArchive:[{child:{id:'child-old'},parents:[{id:'p1',name:'同名人物'}]}]
},generateRandomCharacter(_scene,{gender,youngAdult}){
 return {
  id:'char_'+this.uid++,name:'新生成者',age:youngAdult?18:16,gender,job:'高校教师',edu:'硕士',district:'北街',
  mainTrait:'independent',patience:38,willingness:59,orientation:'same_sex',look:{templateId:'f_teen'},
  portraitStyling:{vibe:'energetic'},isForeign:false,hasKids:true,marital:'离异',marriageCount:1,
  isUnmarriedPregnant:true,pregnancyDueDay:12,intimacyConfirmed:true,profileChildIds:['generated-fake'],
  privateCompanionPreference:true,privateContinuations:[{id:'fake'}],childPlanPreference:true
 };
}};
const cleansed=api.cleanse(eng,prior);
assert.equal(cleansed.ok,true);
assert.deepEqual(cleansed.counts,{relationshipHistory:2,exes:1,occupationHistory:1,charmTags:1,arrestedList:1});
assert.equal(cleansed.removed,6);
assert.deepEqual(prior.relationshipHistory.map(x=>x.kind),['friendship']);
assert.deepEqual(duplicate.relationshipHistory.map(x=>x.kind),['friendship']);
assert.deepEqual(prior.exes.map(x=>x.id),['b']);
assert.deepEqual(prior.occupationHistory.map(x=>x.job),['建筑工人']);
assert.equal(prior.marriageCount,2);
assert.equal(prior.intimacyStatus,'experienced');
assert.equal(prior.privateContinuations[0].id,'private-row');
assert.equal(api.cleanse(eng,prior).removed,0);
assert.equal(other.relationshipHistory.length,3);
assert.equal(eng.state.arrestedList[0].id,'other');
assert.equal(oldArchive.relationshipHistory.length,3);
assert.equal(eng.state.eventLog.length,1);
assert.equal(eng.state.childLifeArchive[0].parents[0].id,'p1');
assert.equal(api.cleanse(eng,{id:'minor',age:17}).ok,false);

eng.state.members.push({id:'char_2',name:'碰撞用例',age:20});
const reborn=api.rebirth(eng,prior);
assert.equal(reborn.id,'char_3','unique even when the allocator repeats an existing imported ID');
assert.notEqual(reborn.id,prior.id);
assert.equal(reborn.age,18);
assert.equal(reborn.name,prior.name);
assert.deepEqual(reborn.look,prior.look);
assert.notEqual(reborn.look,prior.look);
assert.deepEqual(reborn.portraitStyling,prior.portraitStyling);
assert.notEqual(reborn.portraitStyling,prior.portraitStyling);
assert.equal(reborn.isForeign,true);
assert.equal(reborn.nationality,prior.nationality);
assert.equal(reborn.mainTrait,'independent');
assert.equal(reborn.patience,38);
assert.equal(reborn.orientation,'same_sex');
assert.equal(reborn.marital,'未婚');
assert.equal(reborn.marriageCount,0);
assert.equal(reborn.isUnmarriedPregnant,false);
assert.equal(reborn.hasKids,false);
assert.equal(reborn.childrenCount,0);
assert.deepEqual(reborn.profileChildIds,[]);
assert.equal(reborn.intimacyStatus,'unknown');
for(const key of ['pregnancyDueDay','intimacyConfirmed','privateContinuations','privateCompanionPreference','childPlanPreference','monasticPoints','relationshipHistory','occupationHistory']){
 assert.equal(Object.hasOwn(reborn,key),false,key);
}
assert.equal(prior.childrenCount,2);
assert.equal(prior.monasticPoints,999);
assert.equal(eng.state.childLifeArchive[0].parents[0].id,'p1','root performs child relabeling separately');
assert.ok(!eng.state.members.some(x=>x.id===reborn.id));
assert.deepEqual(clearedCache,[reborn.id]);
console.log('PASS exact-ID cleansing, shared logs preserved, adult fresh identity, appearance, detached kin/history, collision guard');
