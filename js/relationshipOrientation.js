'use strict';
(function(){
  const labels=Object.freeze({hetero:'异性',same_sex:'同性',bisexual:'双性'});
  const normalize=value=>Object.hasOwn(labels,value)?value:'hetero';
  const of=person=>normalize(person?.orientation);
  const sameAllowed=person=>of(person)!=='hetero';
  const acceptsGender=(person,gender)=>['M','F'].includes(person?.gender)&&['M','F'].includes(gender)&&
    (of(person)==='bisexual'||(of(person)==='same_sex')===(person.gender===gender));
  const accepts=(person,other)=>acceptsGender(person,other?.gender);
  const mutual=(a,b)=>accepts(a,b)&&accepts(b,a);
  const hasConflict=(a,b)=>[a,b].some(p=>p?.orientationChosen===true)&&!mutual(a,b);
  const adult=p=>p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&
    !['archived','dead','deceased','arrested','ordained'].includes(p.status);
  function editable(eng,id,opts={}){
    const t=eng.findCharacterTarget(id,opts);
    return t?.char?.id===id&&adult(t.char)&&!(t.isMarried&&eng.isMarriageArchived(t.marriage))?t:null;
  }
  function set(eng,id,opts,value){
    const t=editable(eng,id,opts);
    if(!t||!Object.hasOwn(labels,value))return {ok:false,msg:'只能为当前成年人物选择有效的本人意愿。'};
    for(const pair of [...(eng.state.marriages||[]).filter(m=>!eng.isMarriageArchived(m)),...(eng.state.dating||[])]){
      if(pair.male?.id!==id&&pair.female?.id!==id)continue;
      pair.orientationBaseline||={male:of(pair.male),female:of(pair.female)};
    }
    const roles=new Set([t.char,...(window.FamilyLife.roster(eng).get(id)||[])]);
    for(const p of roles){p.orientation=value;p.orientationChosen=true;}
    eng.saveGame();
    return {ok:true,msg:'已保存本人意愿：'+labels[value]+'。现有关系及分值不变。'};
  }
  function existingMutual(pair){
    if(!pair.orientationBaseline)return mutual(pair.male,pair.female);
    return mutual({...pair.male,orientation:pair.orientationBaseline.male},{...pair.female,orientation:pair.orientationBaseline.female});
  }
  window.RelationshipOrientation={labels,normalize,of,sameAllowed,acceptsGender,accepts,mutual,hasConflict,editable,set,existingMutual};
})();
