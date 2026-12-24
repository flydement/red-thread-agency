'use strict';
(()=>{
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const VALID_SHOPS=new Set(['clinic','bathhouse','hongxing','hotel','shop','salon','careers','school','pawn','beauty','clothing','red-workshop','gallery','archive','category-school']);

  function navigate(target){
    const ui=window.GameUI;
    const street=window.N2Street;
    const shopId=VALID_SHOPS.has(target)?target:'';
    if(!street){
      ui?.toast?.('当前入口暂不可用，请从商业街进入。','warn');
      return false;
    }
    try{
      if(shopId&&typeof street.openShop==='function'){
        street.openShop(ui,shopId);
        return true;
      }
      if(typeof street.open==='function'){
        street.open(ui,shopId);
        return true;
      }
    }catch(_err){
      ui?.toast?.('打开入口失败，请稍后重试。','warn');
      return false;
    }
    ui?.toast?.('当前入口暂不可用，请从商业街进入。','warn');
    return false;
  }

  const clamp0100=v=>{const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(100,n)):100;};
  function scan(e,actorId){
    const health=window.M3174ProfileHealth;
    if(!e||!actorId||!health)return {clinicPending:0,dirtyParts:0,zeroClean:0,zeroHealth:0,treatable:0,curedCount:0,total:0};
    const st=health.read?.(e,actorId);
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const dirtyParts=parts.filter(p=>clamp0100(p?.cleanliness)<100).length;
    const zeroClean=parts.filter(p=>clamp0100(p?.cleanliness)===0).length;
    const zeroHealth=parts.filter(p=>clamp0100(p?.value)===0).length;
    const active=health.activeClinicState?.(e,actorId);
    const clinicPending=Math.max(0,Number(active?.pendingToday?.length)||0);
    const consult=health.clinicConsult?.(e,actorId);
    const treatable=Math.max(0,Number(consult?.items?.length)||zeroHealth);
    const curedCount=Math.max(0,Number(health.curedCount?.(e,actorId))||0);
    return {clinicPending,dirtyParts,zeroClean,zeroHealth,treatable,curedCount,total:clinicPending+treatable+zeroClean};
  }
  function evaluate(e,actor){
    if(!e||!actor||Number(actor.age)<18)return {status:'none',badge:'',note:''};
    const health=window.M3174ProfileHealth;
    const st=health?.read?.(e,actor.id);
    const parts=Array.isArray(st?.parts)?st.parts:[];
    const info=scan(e,actor.id);
    if(info.zeroHealth>0||info.zeroClean>0||info.treatable>0){
      return {status:'warn',badge:'带伤/未清洁 · 约会好感 -1',note:'带伤/未清洁会拉低评价，约会好感 -1，建议先保养。'};
    }
    const allCleanHigh=parts.length>0&&parts.every(p=>p.cleanliness>=80);
    if(allCleanHigh){
      return {status:'peak',badge:'状态良好 · 约会不受拖累',note:'健康与整洁都不错，约会好感不会因状态扣减。'};
    }
    return {status:'normal',badge:'',note:''};
  }
  function readEnergy(e,actor){
    const raw=actor?.energy??actor?.stamina??(actor?.id&&window.N2?.getEnergy?window.N2.getEnergy(actor.id):null)??e?.energy??null;
    if(raw===null||raw===undefined||raw==='')return null;
    const n=Number(raw);
    return Number.isFinite(n)?n:null;
  }
  function suggestions(e,actorId,actor){
    const info=scan(e,actorId);
    const list=[];
    const resolved=actor||window.M3226AgencyPulse?.resolveActor?.(e,actorId)||null;
    const isMinor=Boolean(resolved&&resolved.age!==undefined&&resolved.age!==null&&resolved.age!==''&&Number(resolved.age)<18);
    const energy=readEnergy(e,resolved);
    if(info.clinicPending>0){
      list.push({
        key:'clinic-checkin',
        priority:1,
        text:'待打卡华佗疗程 '+info.clinicPending+' 项',
        label:'去打卡',
        target:'clinic',
        btnClass:'btn-jade',
        action:"window.M3225DailyBrief?.navigate?.('clinic')"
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
        action:"window.M3225DailyBrief?.navigate?.('clinic')"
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
        action:"window.M3225DailyBrief?.navigate?.('bathhouse')"
      });
    }
    if(energy!==null&&energy<30){
      list.push({
        key:'low-energy',
        priority:4,
        text:'精力偏低（'+Math.round(energy)+'），宜先休息恢复',
        label:'去红星',
        target:'hongxing',
        btnClass:'btn-subtle',
        action:"window.M3225DailyBrief?.navigate?.('hongxing')"
      });
    }
    if(!list.length&&!isMinor){
      list.push({
        key:'peak-ready',
        priority:5,
        text:'全盛状态，可放心安排行程或去红星补精力',
        label:'去红星',
        target:'hongxing',
        btnClass:'btn-jade',
        action:"window.M3225DailyBrief?.navigate?.('hongxing')"
      });
    }
    return list.slice(0,2);
  }
  function briefMarkup(e,actorId){
    if(!e||!actorId)return '';
    const info=scan(e,actorId);
    const pulse=window.M3226AgencyPulse;
    const goalsMod=window.M3228WeeklyGoals;
    const trendMod=window.M3229MarketTrend;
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

    // 3-layer reading hierarchy:
    // Layer 1: One-line profile summary chip + reputation progress card (deduplicated, no repeated care note)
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

    // Layer 2: Daily city trend (with 今日契合 synergy badge) + max 2 prioritized actions
    if(trendMod?.markup){
      const trendHtml=trendMod.markup(e,actor||actorId);
      if(trendHtml)sections.push(trendHtml);
    }
    const actions=suggestions(e,actorId,actor);
    if(actions.length){
      const actionRows=actions.map(item=>
        '<div class="m3225-brief-row m3226-action-row" data-m3226-suggestion="'+esc(item.key)+'">'+
          '<span class="m3230-action-text">'+esc(item.text)+'</span>'+
          '<button type="button" class="'+esc(item.btnClass)+' m3226-action-btn" data-m3225-go="'+esc(item.target)+'" onclick="'+esc(item.action)+'">'+esc(item.label)+'</button>'+
        '</div>'
      );
      sections.push('<div class="m3226-actions">'+actionRows.join('')+'</div>');
    }

    // Layer 3: Daily side-play quick row + collapsed stage goals fold
    const quickBtns=[];
    const ft=window.M3DailyFortune?.getToday?.(e);
    if(ft){
      const ftGoals=window.M3DailyFortune.evaluateGoals?.(e)||[];
      const claimable=ftGoals.filter(g=>g.done&&!g.claimed).length;
      const ftLabel=claimable>0?'红线锦囊 · 可领 '+claimable:(!ft.drawn?'红线锦囊 · 待求签':'红线锦囊 · 已求签');
      quickBtns.push('<button type="button" class="'+(claimable>0||!ft.drawn?'btn-jade':'btn-subtle')+' m3235-quick-btn" data-m3235-open="fortune" onclick="window.M3Desk?.open?.(\'fortune\')">'+esc(ftLabel)+'</button>');
    }
    const rt=window.M3TeaRiddles?.getToday?.(e);
    if(rt){
      const left=Math.max(0,3-rt.answeredCount);
      const rtLabel=left>0?'茶馆灯谜 · 待猜 '+left:'茶馆灯谜 · '+rt.correctCount+'/3';
      quickBtns.push('<button type="button" class="'+(left>0?'btn-jade':'btn-subtle')+' m3235-quick-btn" data-m3235-open="riddles" onclick="window.M3Desk?.open?.(\'riddles\')">'+esc(rtLabel)+'</button>');
    }
    if(quickBtns.length){
      sections.push('<div class="m3235-quick-row">'+quickBtns.join('')+'</div>');
    }
    if(goalsMod?.goalsMarkup){
      sections.push(goalsMod.goalsMarkup(e,actor||actorId));
    }

    return '<details class="m3-common-fold m3225-brief m3226-brief m3230-brief" data-m3225-brief>' +
      '<summary class="m3-common-fold-summary"><span class="m3-common-fold-title">'+esc(summaryText)+'</span>'+summaryBadge+'</summary>' +
      '<div class="m3225-brief-body m3226-brief-body">'+sections.join('')+'</div></details>';
  }
  window.M3225DailyBrief=Object.freeze({scan,suggestions,navigate,briefMarkup,clamp0100});
  window.M3225Bonus=Object.freeze({evaluate});
})();
