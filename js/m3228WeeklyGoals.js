'use strict';
(()=>{
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const TIER_NEXT_MIN=[15,45,90,90];

  function safeNum(v){
    const n=Number(v);
    return Number.isFinite(n)?n:0;
  }

  function isMinorPerson(person){
    return Boolean(person&&person.age!==undefined&&person.age!==null&&person.age!==''&&Number(person.age)<18);
  }

  function readEnergy(e,actor){
    const raw=actor?.energy??actor?.stamina??(actor?.id&&window.N2?.getEnergy?window.N2.getEnergy(actor.id):null)??e?.energy??null;
    if(raw===null||raw===undefined||raw==='')return null;
    const n=Number(raw);
    return Number.isFinite(n)?n:null;
  }

  function scanInfo(e,actorId){
    const health=window.M3174ProfileHealth;
    const brief=window.M3225DailyBrief;
    if(brief?.scan)return brief.scan(e,actorId);
    if(!e||!actorId||!health)return {clinicPending:0,dirtyParts:0,zeroClean:0,zeroHealth:0,treatable:0,curedCount:0,total:0};
    const st=health.read?.(e,actorId);
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const dirtyParts=parts.filter(p=>safeNum(p?.cleanliness)<100).length;
    const zeroClean=parts.filter(p=>safeNum(p?.cleanliness)===0).length;
    const zeroHealth=parts.filter(p=>safeNum(p?.value)===0).length;
    const active=health.activeClinicState?.(e,actorId);
    const clinicPending=safeNum(active?.pendingToday?.length);
    const consult=health.clinicConsult?.(e,actorId);
    const treatable=safeNum(consult?.items?.length)||zeroHealth;
    const curedCount=safeNum(health.curedCount?.(e,actorId));
    return {clinicPending,dirtyParts,zeroClean,zeroHealth,treatable,curedCount,total:clinicPending+treatable+zeroClean};
  }

  function evaluate(e,actorOrId){
    const pulse=window.M3226AgencyPulse;
    const actor=pulse?.resolveActor?.(e,actorOrId)||(actorOrId&&typeof actorOrId==='object'?actorOrId:null);
    const actorId=actor?.id||(typeof actorOrId==='string'?actorOrId:'');
    const health=window.M3174ProfileHealth;
    const st=e&&actorId?health?.read?.(e,actorId):null;
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const info=scanInfo(e,actorId);
    const isMinor=isMinorPerson(actor);

    // 1. 状态满格达标
    const avgClean=parts.length>0?parts.reduce((s,p)=>s+Math.max(0,Math.min(100,safeNum(p?.cleanliness))),0)/parts.length:0;
    const cleanDone=parts.length>0&&info.zeroClean===0&&info.zeroHealth===0&&avgClean>=80;
    const cleanCurrent=cleanDone?100:Math.max(0,Math.min(99,Math.round(avgClean)));
    const cleanGoal={
      id:'peak-clean',
      title:'状态满格达标',
      current:cleanCurrent,
      target:100,
      pct:cleanDone?100:Math.max(0,Math.min(99,cleanCurrent)),
      done:cleanDone,
      hint:cleanDone?'各部位整洁度已达标，保持日常护理即可。':'保持各部位整洁度 80 以上且无归零伤病。'
    };

    // 2. 完成 1 次诊所打卡/保养（含今日疗程打卡或今日日常康复）
    const activePlan=e&&actorId?health?.activeClinicState?.(e,actorId):null;
    const rawCareDay=e&&actorId?(health?.lastClinicCareDay?.(e,actorId)??e?.state?.n2?.profiles?.['p:'+actorId]?.health174?.lastClinicCareDay):undefined;
    const curDay=e?.state?.day??e?.day;
    const didRehabToday=rawCareDay!==undefined&&rawCareDay!==null&&curDay!==undefined&&curDay!==null&&rawCareDay===curDay;
    const didCheckinToday=Boolean(activePlan?.doneToday&&(Number(activePlan?.count)||0)>0);
    let careDone=false;
    let careHint='完成 1 次诊所打卡、日常康复或清洁保养即可达成。';
    if(didRehabToday){
      careDone=true;
      careHint='今日已完成日常康复保养，健康度稳步恢复。';
    }else if(didCheckinToday){
      careDone=true;
      careHint='今日已完成多天疗程打卡，明日可继续推进。';
    }else if(info.clinicPending>0){
      careHint='仍有 '+info.clinicPending+' 项待打卡疗程，打卡或办理日常康复即可达成。';
    }else if(info.treatable>0){
      careHint='检测到 '+info.treatable+' 项待调养伤病，可前往华佗问诊或办理日常康复。';
    }else if(info.curedCount>0){
      careDone=true;
      careHint='已完成诊所调养与康复打卡，保持规律作息。';
    }else if(parts.length>0&&info.dirtyParts===0){
      careDone=true;
      careHint='当前无待办疗程且清洁到位。';
    }
    const careGoal={
      id:'clinic-care',
      title:'完成 1 次诊所打卡/保养',
      current:careDone?1:0,
      target:1,
      pct:careDone?100:0,
      done:careDone,
      hint:careHint
    };

    // 3. 累计康复里程碑
    const cured=info.curedCount;
    const cureTarget=cured>=6?10:(cured>=3?6:3);
    const cureDone=cured>=cureTarget;
    const cureGoal={
      id:'cure-milestone',
      title:'累计康复里程碑',
      current:Math.min(cured,cureTarget),
      target:cureTarget,
      pct:Math.max(0,Math.min(100,Math.round((Math.min(cured,cureTarget)/cureTarget)*100))),
      done:cureDone,
      hint:cureDone?'已达成当前康复里程碑，继续保持健康节奏。':'累计康复 '+cured+'/'+cureTarget+' 次，按需问诊稳步积累。'
    };

    // 4. 口碑阶段晋级
    const rep=pulse?.reputation?.(e,actor||actorId)||{tier:'初出茅庐',tierIndex:0,nextTier:'熟客盈门',score:0,progress:0};
    const repTarget=TIER_NEXT_MIN[Math.min(rep.tierIndex??0,TIER_NEXT_MIN.length-1)];
    const repDone=!rep.nextTier;
    const repCurrent=repDone?repTarget:Math.min(repTarget,safeNum(rep.score));
    const repGoal={
      id:'reputation-tier',
      title:'口碑阶段晋级',
      current:repCurrent,
      target:repTarget,
      pct:repDone?100:Math.max(0,Math.min(100,safeNum(rep.progress))),
      done:repDone,
      hint:repDone
        ?'已达成最高口碑「'+rep.tier+'」。'
        :(isMinor?'保持良好日常状态，稳步累积成长口碑。':'距「'+rep.nextTier+'」进度 '+safeNum(rep.progress)+'%。')
    };

    return [cleanGoal,careGoal,cureGoal,repGoal];
  }

  function profileChip(e,actorOrId,targetOrId){
    const pulse=window.M3226AgencyPulse;
    const actor=pulse?.resolveActor?.(e,actorOrId)||(actorOrId&&typeof actorOrId==='object'?actorOrId:null);
    const target=pulse?.resolveActor?.(e,targetOrId)||(targetOrId&&typeof targetOrId==='object'?targetOrId:null);
    const actorId=actor?.id||(typeof actorOrId==='string'?actorOrId:'');
    const isMinor=isMinorPerson(actor)||isMinorPerson(target);

    const rep=pulse?.reputation?.(e,actor||actorId)||{tier:'初出茅庐',tierIndex:0,nextTier:'熟客盈门',score:0,progress:0};
    const badge=pulse?.boundaryBadge?.(e,actor||actorId,target||targetOrId)||{key:'good',label:'状态良好',tone:'jade',note:''};
    const info=scanInfo(e,actorId);
    const todoCount=info.clinicPending+info.treatable+info.dirtyParts;
    const energy=readEnergy(e,actor);
    const health=window.M3174ProfileHealth;
    const st=e&&actorId?health?.read?.(e,actorId):null;
    const parts=Array.isArray(st?.parts)?st.parts:[];

    let note='按节奏保养与休息，口碑稳步提升';
    let tone=badge.tone||'jade';
    if(isMinor){
      note='未成年保护中 · 仅展示日常健康与成长状态';
      tone='warn';
    }else if((energy!==null&&energy<30)||info.zeroHealth>0||info.treatable>0){
      note='今日宜静养，休整后评价更稳';
      tone='amber';
    }else if(parts.length>0&&info.zeroClean===0&&info.dirtyParts===0&&info.clinicPending===0&&(energy===null||energy>=30)){
      note='状态上佳 · 接单正当时';
      tone='jade';
    }

    const summaryLine=rep.tier+' · '+badge.label+' · 待办 '+todoCount;
    const html='<div class="m3228-chip-bar m3226-tone-'+esc(tone)+'" data-m3228-chip data-m3228-minor="'+(isMinor?'1':'0')+'">'+
      '<div class="m3228-chip-line">'+esc(summaryLine)+'</div>'+
      '<div class="m3228-chip-note">'+esc(note)+'</div>'+
    '</div>';

    return {
      tier:rep.tier,
      badge:badge.label,
      badgeKey:badge.key,
      todoCount,
      note,
      isMinor,
      tone,
      html
    };
  }

  function goalsMarkup(e,actorOrId){
    const goals=evaluate(e,actorOrId);
    const doneCount=goals.filter(g=>g.done).length;
    const rows=goals.map(g=>{
      const status=g.done
        ?'<span class="m3228-goal-status m3228-done">已达成</span>'
        :'<span class="m3228-goal-status">'+g.current+'/'+g.target+'</span>';
      return '<div class="m3228-goal-row" data-m3228-goal="'+esc(g.id)+'" data-m3228-done="'+(g.done?'1':'0')+'">'+
        '<div class="m3228-goal-head"><span class="m3228-goal-title">'+esc(g.title)+'</span>'+status+'</div>'+
        '<div class="m3226-rep-track m3228-goal-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+g.pct+'">'+
          '<span class="m3226-rep-fill" style="width:'+g.pct+'%;"></span>'+
        '</div>'+
        '<p class="m3228-goal-hint">'+esc(g.hint)+'</p>'+
      '</div>';
    }).join('');

    return '<details class="m3-common-fold m3228-goals-fold" data-m3228-goals>'+
      '<summary class="m3-common-fold-summary"><span class="m3-common-fold-title">阶段小目标 · 已完成 '+doneCount+'/'+goals.length+'</span></summary>'+
      '<div class="m3228-goals-body">'+rows+'</div>'+
    '</details>';
  }

  window.M3228WeeklyGoals=Object.freeze({evaluate,profileChip,goalsMarkup});
})();
