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
  function briefMarkup(e,actorId){
    if(!e||!actorId)return '';
    const info=scan(e,actorId);
    const chips=[];
    if(info.clinicPending>0)chips.push('待打卡 '+info.clinicPending);
    if(info.treatable>0)chips.push('伤病 '+info.treatable);
    if(info.zeroClean>0)chips.push('归零清洁 '+info.zeroClean);
    else if(info.dirtyParts>0)chips.push('脏部位 '+info.dirtyParts);
    const summaryText=chips.length?'今日状态简报 · '+chips.join(' · '):'今日状态良好 · 无待办';
    const rows=[];
    if(info.clinicPending>0||info.treatable>0){
      rows.push('<div class="m3225-brief-row"><span>华佗诊所：'+(info.clinicPending?'待打卡 '+info.clinicPending+' 项':'')+(info.clinicPending&&info.treatable?' · ':'')+(info.treatable?'可治伤病 '+info.treatable+' 项':'')+'</span>'+
        '<button type="button" class="btn-jade" data-m3225-go="clinic" onclick="window.N2Street?.openShop?.(window.GameUI,\'clinic\')">去华佗</button></div>');
    }
    if(info.dirtyParts>0||info.zeroClean>0){
      rows.push('<div class="m3225-brief-row"><span>澡堂清洁：脏部位 '+info.dirtyParts+' 处'+(info.zeroClean?'（归零 '+info.zeroClean+' 处）':'')+'</span>'+
        '<button type="button" class="btn-subtle" data-m3225-go="bathhouse" onclick="window.N2Street?.openShop?.(window.GameUI,\'bathhouse\')">去搓澡</button></div>');
    }
    if(info.curedCount>0){
      rows.push('<div class="m3225-brief-row"><span>累计康复 '+info.curedCount+' 次</span></div>');
    }
    if(!rows.length){
      rows.push('<p class="item-desc" style="margin:0;">当前各部位状态良好，没有待打卡疗程或待清洁部位。</p>');
    }
    return '<details class="m3-common-fold m3225-brief" data-m3225-brief>' +
      '<summary class="m3-common-fold-summary"><span class="m3-common-fold-title">'+esc(summaryText)+'</span></summary>' +
      '<div class="m3225-brief-body">'+rows.join('')+'</div></details>';
  }
  window.M3225DailyBrief=Object.freeze({scan,briefMarkup});
  window.M3225Bonus=Object.freeze({evaluate});
})();
