'use strict';
(()=>{
  const TIERS=Object.freeze([
    Object.freeze({tier:'初出茅庐',min:0,perk:'暂无加成。多登台、多上班并保持健康整洁，可加速进阶。'}),
    Object.freeze({tier:'熟客盈门',min:15,perk:'参与的约会好感 +1。'}),
    Object.freeze({tier:'口碑稳固',min:45,perk:'约会好感 +1，成婚谢媒费 +3%。'}),
    Object.freeze({tier:'头牌招牌',min:90,perk:'约会好感 +2，成婚谢媒费 +6%；在册时每 4 天引荐一位客人。'})
  ]);

  function resolveActor(e,actorOrId){
    if(!e)return null;
    if(actorOrId&&typeof actorOrId==='object')return actorOrId;
    const id=actorOrId;
    if(!id)return null;
    if(Array.isArray(e.actors)){
      const found=e.actors.find(a=>a&&a.id===id);
      if(found)return found;
    }
    if(Array.isArray(e.characters)){
      const found=e.characters.find(a=>a&&a.id===id);
      if(found)return found;
    }
    if(Array.isArray(e.roles)){
      const found=e.roles.find(a=>a&&a.id===id);
      if(found)return found;
    }
    if(e.player&&e.player.id===id)return e.player;
    const members=e.state?.members;
    if(Array.isArray(members)){
      const found=members.find(a=>a&&a.id===id);
      if(found)return found;
    }
    if(window.N2?.lookup){
      const found=window.N2.lookup(id);
      if(found)return found;
    }
    return null;
  }

  function safeNum(v){
    const n=Number(v);
    return Number.isFinite(n)?n:0;
  }

  // 本人已完成的登台场次与上班次数，全部取自既有存档字段。
  function acts(e,id){
    const s=e?.state,p=s?.n2?.profiles?.['p:'+id];
    let shows=safeNum(p?.heritage3213?.shows);
    for(const row of Object.values(s?.m393PerformanceStats?.['p:'+id]?.types||{}))shows+=safeNum(row?.shows);
    const xp=Object.values(p?.work?.skills||{}).reduce((sum,v)=>sum+safeNum(v),0);
    return Math.floor(shows+xp/12);
  }

  function reputation(e,actorOrId){
    const actor=resolveActor(e,actorOrId);
    const actorId=actor?.id||(typeof actorOrId==='string'?actorOrId:'');
    const health=window.M3174ProfileHealth;
    const st=e&&actorId?health?.read?.(e,actorId):null;
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const curedCount=e&&actorId?safeNum(health?.curedCount?.(e,actorId)):0;

    const actorActs=e&&actorId?acts(e,actorId):0;
    const agencyHistory=Array.isArray(e?.history)?e.history.length:
      Array.isArray(e?.records)?e.records.length:
      Array.isArray(e?.logs)?e.logs.length:
      Array.isArray(e?.state?.eventLog)?e.state.eventLog.length:0;
    const stateStats=e?.state?.stats;
    const agencyCount=Math.max(
      safeNum(e?.stats?.shows),
      safeNum(e?.stats?.completed),
      safeNum(e?.completedCount),
      safeNum(stateStats?.totalDeals)*2,
      agencyHistory
    );
    // 事务所名声只给已有登台或上班经历的人加分，避免全员自动晋级。
    const activityScore=Math.min(80,actorActs*2+(actorActs?Math.min(10,agencyCount):0));
    const cureScore=Math.min(24,curedCount*6);

    let conditionScore=0;
    if(parts.length>0){
      const avgClean=parts.reduce((s,p)=>s+safeNum(p?.cleanliness),0)/parts.length;
      const zeroHealth=parts.filter(p=>safeNum(p?.value)===0).length;
      const zeroClean=parts.filter(p=>safeNum(p?.cleanliness)===0).length;
      if(avgClean>=90&&zeroHealth===0&&zeroClean===0)conditionScore=12;
      else if(avgClean>=80&&zeroHealth===0)conditionScore=8;
      else if(avgClean>=60)conditionScore=4;
      if(zeroHealth>0)conditionScore-=Math.min(6,zeroHealth*2);
      if(zeroClean>0)conditionScore-=Math.min(4,zeroClean*2);
    }

    const score=Math.max(0,Math.round(activityScore+cureScore+conditionScore));
    let tierIndex=0;
    for(let i=TIERS.length-1;i>=0;i--){
      if(score>=TIERS[i].min){tierIndex=i;break;}
    }
    const current=TIERS[tierIndex];
    const next=tierIndex<TIERS.length-1?TIERS[tierIndex+1]:null;
    const progress=next
      ?Math.max(0,Math.min(100,Math.round(((score-current.min)/(next.min-current.min))*100)))
      :100;

    return {
      tier:current.tier,
      tierIndex,
      nextTier:next?next.tier:null,
      score,
      progress,
      perk:current.perk
    };
  }

  function isStrictBoundary(actor){
    if(!actor||typeof actor!=='object')return false;
    const pref=actor.privateDailyIntimacyPreference;
    if(pref===undefined||pref===null||pref==='')return false;
    const text=String(pref).trim().toLowerCase();
    return ['strict','none','refuse','decline','no','closed','conservative','拒绝','严格','不接受','仅限','保密'].some(k=>text.includes(k));
  }

  function readEnergy(actor,e){
    const raw=actor?.energy??actor?.stamina??(actor?.id&&window.N2?.getEnergy?window.N2.getEnergy(actor.id):null)??e?.energy??null;
    if(raw===null||raw===undefined||raw==='')return null;
    const n=Number(raw);
    return Number.isFinite(n)?n:null;
  }

  function boundaryBadge(e,actorOrId,targetOrId){
    const actor=resolveActor(e,actorOrId);
    const target=resolveActor(e,targetOrId);
    const checkMinor=person=>person&&person.age!==undefined&&person.age!==null&&person.age!==''&&Number(person.age)<18;

    if(checkMinor(actor)||checkMinor(target)){
      return {
        key:'minor',
        label:'未成年保护',
        tone:'warn',
        note:'未成年角色受保护规则限制，仅开放健康合规的日常内容。'
      };
    }

    const actorId=actor?.id||(typeof actorOrId==='string'?actorOrId:'');
    const health=window.M3174ProfileHealth;
    const st=e&&actorId?health?.read?.(e,actorId):null;
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const zeroHealth=parts.filter(p=>safeNum(p?.value)===0).length;
    const zeroClean=parts.filter(p=>safeNum(p?.cleanliness)===0).length;
    const dirtyParts=parts.filter(p=>safeNum(p?.cleanliness)<100).length;
    const consult=e&&actorId?health?.clinicConsult?.(e,actorId):null;
    const treatable=safeNum(consult?.items?.length)||zeroHealth;

    if(zeroHealth>0||treatable>0){
      return {
        key:'rest',
        label:'需静养',
        tone:'alert',
        note:'检测到待调养伤病或归零健康，建议先前往华佗诊所问诊。'
      };
    }

    const energy=readEnergy(actor,e);
    if(energy!==null&&energy<30){
      return {
        key:'energy',
        label:'精力偏低',
        tone:'amber',
        note:'当前精力偏低（'+Math.round(energy)+'），宜先休息再安排高消耗活动。'
      };
    }

    if(isStrictBoundary(actor)||isStrictBoundary(target)){
      return {
        key:'strict',
        label:'边界严格',
        tone:'jade',
        note:'已启用明确个人边界，尊重意愿有助于保持长久信任。'
      };
    }

    if(zeroClean>0||dirtyParts>0){
      return {
        key:'clean',
        label:'待清洁',
        tone:'amber',
        note:'存在待清洁部位，搓澡保养后状态与口碑反馈更佳。'
      };
    }

    return {
      key:'good',
      label:'状态良好',
      tone:'jade',
      note:'身心状态平稳，可按意愿自由安排今日行程。'
    };
  }

  window.M3226AgencyPulse=Object.freeze({TIERS,acts,resolveActor,reputation,boundaryBadge});
})();
