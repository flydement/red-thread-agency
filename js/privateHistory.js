'use strict';

(function () {
  const adult=person=>Number.isFinite(person?.age)&&person.age>=18;
  // Same line as the adult desk: 18+, and 18-20 pupils stay out of adult play.
  const pupil=/复读|在读学生|初中生|高中生|中学生/;
  const grown=person=>adult(person)&&(person.age>=21||!pupil.test(String(person.job||'')));
  const values=['unknown','none','experienced'];
  const getEng=eng=>eng||window.GameEngine||null;
  const hasLegacyExperience=(person,eng)=>{
    if(!person)return false;
    const e=getEng(eng),id=person.id,stamp=window.M3117ArchiveReset?.revision(e,id);
    if(stamp){
      // Shared records, children, and pregnancies belong to the game history,
      // but cannot restore a private status wiped through the archive.
      const current=person.experienceRevision117===stamp;
      return Boolean(current&&(person.intimacyConfirmed||person.sexualHistoryLocked||person.intimacyStatus==='experienced')||
        Number(e?.state?.m36Experience?.['p:'+id]?.actual335)>0);
    }
    if(person.intimacyConfirmed===true||person.sexualHistoryLocked===true||person.intimacyStatus==='experienced')return true;
    if(person.isUnmarriedPregnant===true||person.isPregnant===true)return true;
    const np=id?(window.N2?.profile?.(id)||e?.state?.n2?.profiles?.['p:'+id]||{}):{};
    if((Number(np.hotelCount)||0)>0||(Number(person.hotelCount)||0)>0)return true;
    if((Number(np.sellBodyCount)||0)>0||(Number(np.prostitutionCount)||0)>0||(Number(person.sellBodyCount)||0)>0||(Number(person.prostitutionCount)||0)>0)return true;
    if((Number(np.bodyFeastCount)||0)>0||(Number(person.bodyFeastCount)||0)>0)return true;
    if(id&&e&&(window.N2Relations?.thirdPartyInteractionCountFor?.(e,id)||0)>0)return true;
    if(id&&e&&(window.FamilyLife?.childrenForPerson?.(e,id)?.length||0)>0)return true;
    return false;
  };
  const isLocked=(person,eng)=>adult(person)&&hasLegacyExperience(person,eng);
  const status=(person,eng)=>{
    if(!adult(person))return 'unknown';
    if(isLocked(person,eng))return 'experienced';
    const stamp=window.M3117ArchiveReset?.revision(getEng(eng),person.id);
    if(stamp&&person.experienceRevision117!==stamp)return 'none';
    return values.includes(person.intimacyStatus)?person.intimacyStatus:'unknown';
  };
  const label=(person,eng)=>{
    if(isLocked(person,eng))return '有性经历（已固定）';
    const st=status(person,eng);
    if(st==='none'&&window.M3117ArchiveReset?.revision(getEng(eng),person.id))return '无性经历';
    return st==='none'?(person.gender==='M'?'处男（无性经历）':person.gender==='F'?'处女（无性经历）':'无性经历'):
      st==='experienced'?'有性经历':'未登记';
  };
  const preferenceLabel=person=>person.orientation==='bisexual'?'介意对方有过性经历':person.orientation==='same_sex'?(person.gender==='M'?'介意对方不是处男':'介意对方不是处女'):
    (person.gender==='M'?'介意对方不是处女':'介意对方不是处男');
  const enabled=eng=>window.CountyChronicle.data(eng.state).adults;
  const lockPerson=(eng,person)=>{
    if(!adult(person))return false;
    const targets=new Set([person]);
    if(person.id&&eng){
      for(const copy of window.FamilyLife?.roster?.(eng)?.get?.(person.id)||[])targets.add(copy);
    }
    for(const t of targets){
      t.intimacyStatus='experienced';
      t.intimacyConfirmed=true;
      t.sexualHistoryLocked=true;
    }
    return true;
  };

  function update(eng,id,opts,changes={}) {
    const target=eng.findCharacterTarget(id,opts),person=target?.char;
    if(!enabled(eng)||!adult(person)||person.id!==id||
       (target.isMarried&&eng.isMarriageArchived(target.marriage)))return {ok:false,msg:'仅可登记有效的成年人物私密档案。'};
    if(Object.hasOwn(changes,'status')){
      if(!values.includes(changes.status))return {ok:false,msg:'请选择有效的登记状态。'};
      if(isLocked(person,eng)&&changes.status!=='experienced')return {ok:false,msg:'性经历已固定为「有」，不可再变更为「无」或「未登记」。'};
      if(changes.status==='experienced')lockPerson(eng,person);
      else person.intimacyStatus=changes.status;
    }
    if(typeof changes.prefer==='boolean')person.preferNoIntimacyExperience=changes.prefer;
    eng.saveGame();
    return {ok:true,msg:'已保存私密档案。'};
  }

  const datingCount=pair=>Number.isSafeInteger(pair?.datingIntimacy149)&&pair.datingIntimacy149>0?pair.datingIntimacy149:0;
  const datingTotal=(eng,id)=>{
    const saved=eng.state.m36Experience?.['p:'+id]?.details386?.sources?.dating;
    const n=typeof saved==='string'&&/^\d+$/.test(saved)?Number(saved):saved;
    return Number.isFinite(n)?Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Math.floor(n))):0;
  };
  function record(eng,pair,{unprotected=false,activity,automatic=false}={}) {
    if(!enabled(eng)||!adult(pair?.male)||!adult(pair?.female)||pair.male.id===pair.female.id||pair.forced||window.M386ExperienceDetails?.healthBlock?.(eng,[pair.male,pair.female],{activity,force:unprotected,confirmLow:true,automatic}))return false;
    if(eng.state.dating?.includes(pair))pair.datingIntimacy149=Math.min(Number.MAX_SAFE_INTEGER,datingCount(pair)+1);
    lockPerson(eng,pair.male);
    lockPerson(eng,pair.female);
    window.M3Experience?.record(eng,[pair.male,pair.female],{unprotected,
      activity:activity||(eng.state.marriages?.includes(pair)?'spouse':eng.state.dating?.includes(pair)?'dating':undefined)});
    return true;
  }

  function recordOne(eng,person,{occurrences=1,activity}={}) {
    if(!eng||!enabled(eng)||!adult(person)||
      (activity==='fifty'&&window.M386ExperienceDetails&&!window.M386ExperienceDetails.allowsPreset(eng,person,activity))||
      window.M386ExperienceDetails?.healthBlock?.(eng,[person],{activity,occurrences,confirmLow:true}))return false;
    if(!lockPerson(eng,person))return false;
    window.M3Experience?.record(eng,[person],{occurrences,activity});
    return true;
  }

  function recordMany(eng,people,{count=true,actual=false,unprotected=false,occurrences=1,perPeerOccurrences=occurrences,activity,groupSkipIds,clubActCounts,sessionPeers}={}) {
    if(!eng||!enabled(eng)||!Array.isArray(people)||people.some(p=>!adult(p)||!p.id)||
      window.M386ExperienceDetails?.healthBlock?.(eng,people,{activity,clubActCounts,force:unprotected&&activity!=='club',occurrences,perPeerOccurrences,confirmLow:true}))return false;
    let any=false;
    for(const p of people){if(adult(p)&&lockPerson(eng,p))any=true;}
    if(any&&(count||actual))window.M3Experience?.record(eng,people,{countForRank:count,unprotected,occurrences,perPeerOccurrences,activity,groupSkipIds,clubActCounts,sessionPeers});
    return any;
  }

  // Quote once using the actual participants; charge only after successful recording.
  function energyQuote(people,base=5,payers=people){
    const n=window.N2;
    if(!n?.energyCost||!n?.getEnergy)return {costs:[],reason:''};
    const costs=payers.map(p=>({id:p.id,cost:n.energyCost(p.id,base,{bodyActivity:'intimacy',intimacyPartners:people}).cost}));
    const low=people.find(p=>{const value=n.getEnergy(p.id),cost=costs.find(c=>c.id===p.id)?.cost||0;
      return value<=0||value<cost;});
    return {costs,reason:low?low.name+' 的精力不足，未扣除、未记次。':''};
  }
  function chargeEnergy(quote){
    if(!quote||quote.reason)return '';
    for(const {id,cost} of quote.costs)if(cost>0)window.N2.setEnergy(id,window.N2.getEnergy(id)-cost);
    return quote.costs.length?' 精力 '+quote.costs.map(x=>'−'+x.cost).join(' / ')+'。':'';
  }
  function concern(eng,viewer,target) {
    if(viewer?.preferNoIntimacyExperience!==true||!adult(viewer)||!adult(target)||!enabled(eng))return 0;
    if(!window.RelationshipOrientation.accepts(viewer,target))return 0;
    return status(target,eng)==='experienced'?14:0;
  }

  window.PrivateHistory={adult,grown,values,isLocked,hasLegacyExperience,status,label,preferenceLabel,update,record,recordOne,recordMany,datingCount,datingTotal,energyQuote,chargeEnergy,concern};
})();
