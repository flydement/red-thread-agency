'use strict';
// Run via page.evaluate in a disposable browser context.
module.exports = function generate(kind) {
  if (!['agency','adult','mixed'].includes(kind)) throw Error('Unknown fixture');
  const e=GameEngine;
  e.enterSandbox('fresh');
  CountyChronicle.setAdults(e,kind!=='agency');
  const s=e.state;
  const make=(gender,id)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
    gender,id,name:id,age:29,status:'single',privateCompanionPreference:true,anonymousPreference:true,
    needsParentConfirm:false,isUnmarriedPregnant:false});
  const a=make('M','sampleA'),b=make('F','sampleB');
  Object.assign(s,{members:[a,b],friends:[],marriages:[],dating:[],money:47123});
  if(kind!=='adult') Object.assign(s,{selectedMaleId:a.id,selectedFemaleId:b.id});
  if(kind!=='agency'){
    s.anonymousCounts={[a.id]:3};
    s.privateCompanionSocial=[{ids:[a.id,b.id],affinity:85}];
    if(!PrivateCompanion.start(e,a.id,b.id,{confirmed:true}).id) throw Error('Missing thread');
  }
  return e.exportSaveJSON();
};
