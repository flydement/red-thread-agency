'use strict';

(function(){
  const negativeRelationship=new Set(['unfaithful','third','betrayer','betrayal','affair','cheating','abuse','coerced']);
  const negativeTag=new Set(['不忠者','第三者','背叛者','出轨者','婚外情','失信','涉案','被捕','受压关系']);
  const negativeJob=new Set(['黑社会','失足妇女']);
  const negativeReason=/出轨|婚外|不忠|背叛|家暴|欺骗|诈骗|抓捕|涉案|犯法|犯罪|强扭|隐瞒|冷战|感情破裂|性格不合/;
  const safeCopy=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
  const adult=p=>Boolean(p&&typeof p.id==='string'&&p.id&&Number.isFinite(p.age)&&p.age>=18&&
    !p.dead&&!p.deceased&&!['dead','deceased'].includes(p.status));
  const list=x=>Array.isArray(x)?x:[];
  const isNegative=entry=>Boolean(entry&&typeof entry==='object'&&
    (entry.negative===true||entry.penalty===true||entry.isNegative===true||entry.tone==='negative'));
  const actualReason=entry=>typeof entry==='string'?entry:entry?.reason||'';
  const line=entry=>typeof entry==='string'?entry:entry?.label||entry?.name||entry?.tag||'';
  const jobOf=entry=>typeof entry==='string'?entry:entry?.job||'';

  // Find live copies by exact ID rather than a display name. Old archive snapshots
  // and records belonging to other IDs are never traversed or edited.
  function targetCopies(eng,person){
    const s=eng.state,pool=[person,...list(s.members),...list(s.walkIns),...Object.values(s.sceneCandidates||{}).flat()];
    for(const pair of [...list(s.friends),...list(s.dating),...list(s.marriages)]){
      if(!pair||pair.archived)continue;
      pool.push(pair.male,pair.female,...list(pair.outsideRelations).map(r=>r?.person));
    }
    pool.push(...list(s.independentChildren).map(r=>r?.person));
    const seen=new Set(),targeted=[];
    for(let i=0;i<pool.length;i++){
      const current=pool[i];
      if(!current||seen.has(current))continue;
      seen.add(current);
      if(current.id===person.id)targeted.push(current);
      for(const row of list(current.privateContinuations))pool.push(row?.person);
    }
    return targeted;
  }

  function cleanse(eng,person){
    if(!eng?.state||!adult(person))return {ok:false,msg:'仅可清理已登记的成年人物个人记录。',removed:0};
    const cleared={relationshipHistory:new Set(),exes:new Set(),occupationHistory:new Set(),charmTags:new Set(),arrestedList:new Set()};
    const criteria={
      relationshipHistory:item=>isNegative(item)||negativeRelationship.has(item?.kind)||negativeTag.has(line(item)),
      exes:item=>isNegative(item)||negativeReason.test(actualReason(item)),
      occupationHistory:item=>isNegative(item)||negativeJob.has(jobOf(item))||negativeReason.test(actualReason(item)),
      charmTags:item=>negativeTag.has(line(item))
    };
    const key=(item,index,field)=>typeof item==='string'?item:
      item?.id||[field,item?.otherId,item?.job,item?.date,item?.day,item?.kind,item?.reason,line(item)].map(v=>v??'').join('|')+'|'+index;
    for(const copy of targetCopies(eng,person)){
      for(const [field,remove] of Object.entries(criteria)){
        if(!Array.isArray(copy[field]))continue;
        copy[field]=copy[field].filter((item,index)=>{
          if(!remove(item))return true;
          cleared[field].add(key(item,index,field));
          return false;
        });
      }
    }
    if(Array.isArray(eng.state.arrestedList)){
      eng.state.arrestedList=eng.state.arrestedList.filter((item,index)=>{
        if(item?.id!==person.id)return true;
        cleared.arrestedList.add([item.id,item.day,item.arrestedBy,index].join('|'));
        return false;
      });
    }
    const counts=Object.fromEntries(Object.entries(cleared).map(([field,ids])=>[field,ids.size]));
    const removed=Object.values(counts).reduce((sum,count)=>sum+count,0);
    return {ok:true,removed,counts,msg:removed?
      `六根清净：已清理本人 ${removed} 项负面记录。其他人物的档案和原关系不变。`:
      '六根清净：本人没有可清理的负面记录。'};
  }

  function activeIds(eng){
    const s=eng.state,ids=new Set(),seen=new Set();
    const pool=[...list(s.members),...list(s.walkIns),...Object.values(s.sceneCandidates||{}).flat(),
      ...list(s.independentChildren).map(x=>x?.person),...list(s.arrestedList)];
    for(const r of [...list(s.friends),...list(s.dating),...list(s.marriages)])if(r)
      pool.push(r.male,r.female,...list(r.outsideRelations).map(x=>x?.person));
    for(let i=0;i<pool.length;i++){
      const current=pool[i];
      if(!current||seen.has(current))continue;
      seen.add(current);
      if(current.id)ids.add(current.id);
      for(const row of list(current.privateContinuations))pool.push(row?.person);
    }
    return ids;
  }
  const visualFields=['gender','appTier','styleTag','lookScore','useYoungPortrait','preferredTemplateId','portraitStyling'];
  const heritage=['isForeign','ethnicityTag','nationality','faith'];
  const anatomyFields=['look','portrait','portraitId','portraitSeed','portraitTemplate','bodyType','build','skinTone','hairStyle','hairColor','eyeColor','faceShape'];
  const noNewHistory=[
    'privateContinuations','relationshipHistory','occupationHistory','educationHistory',
    'exPartners','formerPartnerIds','partnerId','spouseId','marriageId','datingId','friendId','familyId','familyLifeKey',
    'kinship','parentIds','childIds','childAgeOffsets','familyCarePlan','countyHouseholdPressure','pressureBirthSupport',
    'pressureSupportReceived','isOutsideMember','hiddenIdentity','intimacyConfirmed','privateCompanionPreference',
    'privateCompanionGiftPreference','privateCompanionSocialPreference','privateCompanionTopicPreferences','neighborAffairPreference',
    'neighborDivorcePreference','openRelationshipPreference','secretInvitationPreference','householdBirthSupport',
    'monastic','monasticId','monasticSince','monasticPoints','merit','monasticHistory','rebirthOf','rebirthFrom',
    'profileBirthLinks','ownedChildIds','lastMarriedChat','pregnancyDueDay','spousePregnancyPlan','childPlanPreference'
  ];

  function rebirth(eng,person){
    if(!eng?.state||!adult(person)||!['M','F'].includes(person.gender)||typeof eng.generateRandomCharacter!=='function')return null;
    const occupied=activeIds(eng);
    occupied.add(person.id);
    let next=eng.generateRandomCharacter('park',{forceRandom:true,gender:person.gender});
    if(!adult(next))next=eng.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:person.gender});
    if(!adult(next))return null;
    // Use the real character allocator. An earlier imported save may contain a duplicate ID.
    if(occupied.has(next.id)){
      do {next.id='char_'+eng.uid++;} while(occupied.has(next.id));
    }
    const portrait=window.PortraitEngine;
    const visualContext={...person,look:safeCopy(person.look)};
    const originalLook=person.look?visualContext.look:portrait?.resolveLook?.(visualContext);
    for(const field of [...visualFields,...heritage,...anatomyFields]){
      if(person[field]!==undefined)next[field]=safeCopy(person[field]);
    }
    if(originalLook)next.look=safeCopy(originalLook);
    else delete next.look;
    if(person.portraitStyling===undefined)delete next.portraitStyling;
    if(person.preferredTemplateId===undefined)delete next.preferredTemplateId;
    // Age-dependent preferences and the rest of the civic/personality stats come
    // from the new roll, but no fictional new spouse, child or past offence is synthesized.
    for(const field of noNewHistory)delete next[field];
    Object.assign(next,{
      name:person.name||'新登记人物',status:'single',marital:'未婚',marriageCount:0,divorcedBefore:false,divorcedReturn:false,
      hasKids:false,childrenCount:0,profileChildIds:[],profileChildBase:0,profileChildUnknown:false,
      exes:[],isUnmarriedPregnant:false,intimacyStatus:'unknown',needsParentConfirm:false,needsVerify:false,isFake:false,
      greeted:true,paidRegFee:0,source:'涅槃重生 · 新登记'
    });
    if(negativeJob.has(next.job)||eng.isJobAllowedForCharacter?.(next,next.job)?.ok===false)
      next.job=next.isForeign?'国际贸易顾问':'英语教师';
    if(negativeJob.has(next.rareOccName)||next.rareOccName!==next.job){
      next.rareOccName=null;
      next.isRareOccupation=false;
    }
    next.charmTags=list(next.charmTags).filter(tag=>!negativeTag.has(line(tag)));
    if(negativeReason.test(String(next.bio||''))||next.source==='涅槃重生 · 新登记')
      next.bio=`${next.district||'县城'}的新登记会员，现从事${next.job||'自由职业'}。`;
    portrait?.clearCacheForCharacter?.(next.id);
    return next;
  }

  window.MonasticReset={cleanse,rebirth};
})();
