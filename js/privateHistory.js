'use strict';

(function () {
  const adult=person=>Number.isFinite(person?.age)&&person.age>=18;
  const values=['unknown','none','experienced'];
  const status=person=>adult(person)&&values.includes(person.intimacyStatus)?person.intimacyStatus:'unknown';
  const label=person=>status(person)==='none'?(person.gender==='M'?'处男（无性经历）':person.gender==='F'?'处女（无性经历）':'无性经历'):
    status(person)==='experienced'?'有性经历':'未登记';
  const preferenceLabel=person=>person.orientation==='bisexual'?'介意对方有过性经历':person.orientation==='same_sex'?(person.gender==='M'?'介意对方不是处男':'介意对方不是处女'):
    (person.gender==='M'?'介意对方不是处女':'介意对方不是处男');
  const enabled=eng=>window.CountyChronicle.data(eng.state).adults;

  function update(eng,id,opts,changes={}) {
    const target=eng.findCharacterTarget(id,opts),person=target?.char;
    if(!enabled(eng)||!adult(person)||person.id!==id||
       (target.isMarried&&eng.isMarriageArchived(target.marriage)))return {ok:false,msg:'仅可登记有效的成年人物私密档案。'};
    if(Object.hasOwn(changes,'status')){
      if(!values.includes(changes.status))return {ok:false,msg:'请选择有效的登记状态。'};
      if(person.intimacyConfirmed===true&&changes.status!=='experienced')return {ok:false,msg:'已有明确发生过的剧情记录，不能改回「无性经历」或「未登记」。'};
      person.intimacyStatus=changes.status;
    }
    if(typeof changes.prefer==='boolean')person.preferNoIntimacyExperience=changes.prefer;
    eng.saveGame();
    return {ok:true,msg:'已保存私密档案。'};
  }

  function record(eng,pair) {
    if(!enabled(eng)||!adult(pair?.male)||!adult(pair?.female)||pair.male.id===pair.female.id||pair.forced)return false;
    for(const person of [pair.male,pair.female]){
      person.intimacyStatus='experienced';
      person.intimacyConfirmed=true;
    }
    return true;
  }

  function concern(eng,viewer,target) {
    if(viewer?.preferNoIntimacyExperience!==true||!adult(viewer)||!adult(target)||!enabled(eng))return 0;
    if(!window.RelationshipOrientation.accepts(viewer,target))return 0;
    return status(target)==='experienced'?14:0;
  }

  window.PrivateHistory={adult,values,status,label,preferenceLabel,update,record,concern};
})();
