'use strict';
(()=>{
  const price=100_000_000;
  const scalar=['hotelCount','sellBodyCount','prostitutionCount','bodyFeastCount','fiftyShadesCount'];
  const eventFields=['count','actual335','shared335','rankEvents335','details386','unprotected343','sharedUnprotected343',
    'disclosed335','disclosedUnprotected343','contestCount','playCount','countedContest346','quality115','classTraining125','oralPracticeBonus133'];
  const key=id=>'p:'+id;
  const mark=(e,id)=>e?.state?.n2?.profiles?.[key(id)]?.historyReset117;
  const revision=(e,id)=>Number.isSafeInteger(mark(e,id)?.revision)&&mark(e,id).revision>0?mark(e,id).revision:0;
  const int=v=>Number.isSafeInteger(v)&&v>0?v:0;
  const fail=msg=>({ok:false,msg});
  const rows=v=>Array.isArray(v)?v:[];
  function legacyCounter(e,person,field){
    const stamp=revision(e,person?.id);
    return stamp&&person.experienceRevision117!==stamp?0:person?.[field];
  }
  function sharedCount(e,id,name,count,record){
    const before=mark(e,id)?.shared?.[name];
    const baseline=record===undefined?int(before):int(before?.['r:'+record]);
    return Math.max(0,int(count)-baseline);
  }
  function reason(e,id){
    const n=window.N2,a=n?.actor?.();
    if(!a||a.id!==id||!n.playable(a)||!window.PrivateHistory?.adult(a)||
       !window.M3Experience?.enabled(e))return '仅限当前成年主角，且须开启成人剧情。';
    if(n.isNearDeath?.(id))return '当前处于濒死状态，请先前往华佗诊所。';
    if(n.balance(id,'personal')<price)return '个人钱包余额不足，办理需 ¥100,000,000。';
    if(revision(e,id)>=Number.MAX_SAFE_INTEGER)return '本档案无法继续办理。';
    return '';
  }
  function targets(e,actor){
    const s=e.state;
    return new Set([actor,...(window.FamilyLife.roster(e).get(actor.id)||[]),...rows(s.walkIns).filter(p=>p?.id===actor.id),
      ...Object.values(s.sceneCandidates||{}).flat().filter(p=>p?.id===actor.id),
      ...rows(s.independentChildren).map(r=>r?.person).filter(p=>p?.id===actor.id)]);
  }
  function administer(e,id,{phrase,expectedState,expectedRevision}={}){
    if(phrase!=='销声匿迹'||e?.state!==expectedState||revision(e,id)!==expectedRevision)
      return fail('确认未完成或档案已变化，未扣款。');
    const denied=reason(e,id);
    if(denied)return fail(denied);
    const n=window.N2,a=n.actor(),state=e.state,p=n.profile(id),k=key(id),next=expectedRevision+1;
    const shared=window.ProfileActivityStats.intimacySnapshot(e,id);
    const street=Object.fromEntries(Object.entries(window.M3StreetPlay?.rawCounts(id)||{}).map(([scene,x])=>
      [scene,{duo:int(x.duo),group:int(x.group)}]));
    const experience={...state.m36Experience?.[k]};
    for(const field of eventFields)delete experience[field];
    const people=targets(e,a);
    const undo=[];
    const remember=(object,field)=>{
      const descriptor=Object.getOwnPropertyDescriptor(object,field);
      undo.push(()=>{if(descriptor)Object.defineProperty(object,field,descriptor);else delete object[field];});
    };
    const write=(object,field,value)=>{remember(object,field);object[field]=value;};
    try{
      remember(p,'personalBalance');
      if(!n.pay(price,id,{source:'personal'}))return fail('个人钱包余额不足，未扣款。');
      write(state,'m36Experience',{...state.m36Experience,[k]:experience});
      for(const field of scalar)write(p,field,0);
      write(p,'historyReset117',{revision:next,shared,street});
      const correspondence=state.n2Conversation;
      if(rows(correspondence?.requests).some(r=>r?.senderId===id&&r.kind==='experience'&&r.status==='pending')){
        write(correspondence,'requests',correspondence.requests.map(r=>{
          if(r?.senderId!==id||r.kind!=='experience'||r.status!=='pending')return r;
          const {experienceDraft,...record}=r;return {...record,status:'expired'};
        }));
      }
      for(const person of people){
        for(const field of scalar)write(person,field,0);
        write(person,'intimacyStatus','none');
        write(person,'intimacyConfirmed',false);
        write(person,'sexualHistoryLocked',false);
        write(person,'experienceRevision117',next);
      }
      if(!n.save())throw Error('not saved');
    }catch{
      for(const restore of undo.reverse())restore();
      return fail('存档未写入，档案和余额均未变动。');
    }
    return {ok:true,msg:'已办理销声匿迹，个人性行为统计清零，性经历设为「无」。已扣 ¥100,000,000，伴侣、家庭和人际关系均保留。'};
  }
  window.M3117ArchiveReset=Object.freeze({price,mark,revision,legacyCounter,sharedCount,reason,administer});
})();
