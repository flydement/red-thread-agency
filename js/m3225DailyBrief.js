'use strict';
(()=>{
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function scan(e,actorId){
    const health=window.M3174ProfileHealth;
    if(!e||!actorId||!health)return {clinicPending:0,dirtyParts:0,zeroClean:0,zeroHealth:0,treatable:0,curedCount:0,total:0};
    const st=health.read?.(e,actorId);
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const dirtyParts=parts.filter(p=>p.cleanliness<100).length;
    const zeroClean=parts.filter(p=>p.cleanliness===0).length;
    const zeroHealth=parts.filter(p=>p.value===0).length;
    const active=health.activeClinicState?.(e,actorId);
    const clinicPending=Number(active?.pendingToday?.length)||0;
    const consult=health.clinicConsult?.(e,actorId);
    const treatable=Number(consult?.items?.length)||zeroHealth;
    const curedCount=Number(health.curedCount?.(e,actorId))||0;
    return {clinicPending,dirtyParts,zeroClean,zeroHealth,treatable,curedCount,total:clinicPending+treatable+zeroClean};
  }
  function evaluate(e,actor){
    if(!e||!actor||Number(actor.age)<18)return {status:'none',satisfactionBonus:0,badge:'',note:''};
    const health=window.M3174ProfileHealth;
    const st=health?.read?.(e,actor.id);
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const info=scan(e,actor.id);
    if(info.zeroHealth>0||info.zeroClean>0||info.treatable>0){
      return {status:'warn',satisfactionBonus:0,badge:'带伤/未清洁',note:'带伤/未清洁，建议保养后提升评价。'};
    }
    const allCleanHigh=parts.length>0&&parts.every(p=>p.cleanliness>=80);
    if(allCleanHigh){
      return {status:'peak',satisfactionBonus:5,badge:'状态满格 · 满意度 +5%',note:'状态满格，本次互动/演出满意度 +5%。'};
    }
    return {status:'normal',satisfactionBonus:0,badge:'',note:''};
  }
  function readEnergy(e,actor){
    const raw=actor?.energy??actor?.stamina??e?.energy??null;
    if(raw===null||raw===undefined||raw==='')return null;
    const n=Number(raw);
    return Number.isFinite(n)?n:null;
  }
  function suggestions(e,actorId,actor){
    const info=scan(e,actorId);
    const list=[];
    const resolved=actor||window.M3226AgencyPulse?.resolveActor?.(e,actorId)||null;
    const energy=readEnergy(e,resolved);
    if(info.clinicPending>0){
      list.push({
        key:'clinic-checkin',
        priority:1,
        text:'待打卡华佗疗程 '+info.clinicPending+' 项',
        label:'去打卡',
        target:'clinic',
        btnClass:'btn-jade',
        action:"window.N2Street?.openShop?.(window.GameUI,'clinic')"
      });
    }
    if(info.zeroHealth>0||info.treatable>0){
      list.push({
        key:'clinic-treat',
        priority:2,
        text:'有可治伤病 '+(info.treatable||info.zeroHealth)+' 项，建议及时调养',
        label:'去华佗',
        target:'clinic',
        btnClass:'btn-jade',
        action:"window.N2Street?.openShop?.(window.GameUI,'clinic')"
      });
    }
    if(info.zeroClean>0||info.dirtyParts>0){
      list.push({
        key:'bath-clean',
        priority:3,
        text:'脏部位 '+info.dirtyParts+' 处'+(info.zeroClean?'（归零 '+info.zeroClean+' 处）':''),
        label:'去搓澡',
        target:'bathhouse',
        btnClass:'btn-subtle',
        action:"window.N2Street?.openShop?.(window.GameUI,'bathhouse')"
      });
    }
    if(energy!==null&&energy<30){
      list.push({
        key:'low-energy',
        priority:4,
        text:'精力偏低（'+Math.round(energy)+'），宜先休息恢复',
        label:'去休息',
        target:'rest',
        btnClass:'btn-subtle',
        action:''
      });
    }
    if(!list.length){
      list.push({
        key:'peak-ready',
        priority:5,
        text:'全盛状态，可放心接单或安排演出',
        label:'去红星',
        target:'nightclub',
        btnClass:'btn-jade',
        action:"window.N2Street?.openShop?.(window.GameUI,'nightclub')"
      });
    }
    return list.slice(0,2);
  }
  function briefMarkup(e,actorId){
    if(!e||!actorId)return '';
    const info=scan(e,actorId);
    const pulse=window.M3226AgencyPulse;
    const goalsMod=window.M3228WeeklyGoals;
    const actor=pulse?.resolveActor?.(e,actorId)||null;
    const rep=pulse?.reputation?.(e,actor||actorId)||null;
    const badge=pulse?.boundaryBadge?.(e,actor||actorId)||null;
    const chips=[];
    if(info.clinicPending>0)chips.push('待打卡 '+info.clinicPending);
    if(info.treatable>0)chips.push('伤病 '+info.treatable);
    if(info.zeroClean>0)chips.push('归零清洁 '+info.zeroClean);
    else if(info.dirtyParts>0)chips.push('脏部位 '+info.dirtyParts);
    const summaryText=chips.length?'今日状态简报 · '+chips.join(' · '):'今日状态良好 · 无待办';
    const summaryBadge=badge?'<span class="m3226-pill m3226-tone-'+esc(badge.tone)+'" data-m3226-badge="'+esc(badge.key)+'">'+esc(badge.label)+'</span>':'';

    const sections=[];
    if(goalsMod?.profileChip){
      const chip=goalsMod.profileChip(e,actor||actorId);
      if(chip?.html)sections.push(chip.html);
    }
    if(rep){
      const nextText=rep.nextTier?'距「'+rep.nextTier+'」 '+rep.progress+'%':'已达最高档位';
      sections.push(
        '<div class="m3226-rep-card" data-m3226-rep="'+esc(rep.tier)+'">'+
          '<div class="m3226-rep-head">'+
            '<span class="m3226-rep-tier">口碑 · '+esc(rep.tier)+'</span>'+
            '<span class="m3226-rep-meta">'+esc(nextText)+'</span>'+
          '</div>'+
          '<div class="m3226-rep-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+rep.progress+'">'+
            '<span class="m3226-rep-fill" style="width:'+rep.progress+'%;"></span>'+
          '</div>'+
          '<p class="m3226-rep-perk">'+esc(rep.perk)+'</p>'+
        '</div>'
      );
    }
    if(badge&&badge.note){
      sections.push('<div class="m3226-care-note m3226-tone-'+esc(badge.tone)+'">'+esc(badge.note)+'</div>');
    }

    const actions=suggestions(e,actorId,actor);
    const actionRows=actions.map(item=>{
      const btn=item.action
        ?'<button type="button" class="'+esc(item.btnClass)+' m3226-action-btn" data-m3225-go="'+esc(item.target)+'" onclick="'+esc(item.action)+'">'+esc(item.label)+'</button>'
        :'<span class="m3226-hint-tag">'+esc(item.label)+'</span>';
      return '<div class="m3225-brief-row m3226-action-row" data-m3226-suggestion="'+esc(item.key)+'"><span>'+esc(item.text)+'</span>'+btn+'</div>';
    });
    if(actionRows.length){
      sections.push('<div class="m3226-actions">'+actionRows.join('')+'</div>');
    }
    if(goalsMod?.goalsMarkup){
      sections.push(goalsMod.goalsMarkup(e,actor||actorId));
    }
    if(info.curedCount>0){
      sections.push('<div class="m3225-brief-row m3226-cured-row"><span>累计康复 '+info.curedCount+' 次</span></div>');
    }

    return '<details class="m3-common-fold m3225-brief m3226-brief" data-m3225-brief>' +
      '<summary class="m3-common-fold-summary"><span class="m3-common-fold-title">'+esc(summaryText)+'</span>'+summaryBadge+'</summary>' +
      '<div class="m3225-brief-body m3226-brief-body">'+sections.join('')+'</div></details>';
  }
  window.M3225DailyBrief=Object.freeze({scan,suggestions,briefMarkup});
  window.M3225Bonus=Object.freeze({evaluate});
})();
