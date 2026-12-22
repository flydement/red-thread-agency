'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2,H=()=>window.M3174ProfileHealth;
  const sceneId='old_town_lane',npcId='npc_shen_antique',key='oldTownStageDay3205',activity='old_town_shen';
  const activeScene=()=>window.N2Town?.scene()?.id===sceneId;
  const available=()=>{
    const a=N()?.actor?.();
    return Boolean(activeScene()&&a&&N().playable(a)&&window.M3Experience?.enabled(E()));
  };
  const unlocked=()=>{
    if(!available())return false;
    const day=E().state.n2?.profiles?.['p:'+N().actor().id]?.[key];
    return Number.isSafeInteger(day)&&day===E().state.day;
  };
  const peer=()=>({...window.GAME_CONFIG.SCENES[sceneId].keyNpc.appearance,id:npcId,name:'沈老',
    orientation:'bisexual',status:'single',ageStatsNpc:true,isForeign:false});
  const fail=msg=>({ok:false,msg});
  function requestType(e,a,b=peer()){
    const types=window.M386ExperienceDetails.commonTypes(e,[a,b]);
    if(!types.length)return '';
    // Derive a fixed per-role, per-game-day draw. Reopening or changing settings does not reroll.
    let value=2166136261;
    for(const char of JSON.stringify([activity,a.id,e.state.day]))value=Math.imul(value^char.charCodeAt(0),16777619);
    return types[(value>>>0)%types.length];
  }
  function quote(e,a,b,type){
    const h=H(),d=window.M386ExperienceDetails;
    if(!type)return fail('暂无可用的请求。');
    if(!d.acceptsType(e,a.id,type))return fail('主角的「性交接受范围」未开启此项，今天暂不能通过。');
    if(type==='vaginal'&&a.gender!=='F'&&b.gender!=='F')return fail('这项不适用于当前角色，今天暂不能通过。');
    if(!window.M3Experience.allowed(e,a,b)||!window.RelationshipOrientation?.mutual(a,b)||a.privateDailyIntimacyPreference===false)
      return fail('当前角色或沈老不接受本次邀约。');
    const wear=h.charges({[type]:1},1),current=h.read(e,a.id),energy=N().energyCost(a.id,5,
      {bodyActivity:'intimacy',intimacyPartners:[a,b],categoryItems:1}).cost;
    const blocked=d.healthBlock(e,[a,b],{types:[type],activity})||h.treatmentBlock(e,[a],[type])||h.checkWear(e,[[a,wear]]);
    if(blocked)return fail(blocked);
    if(N().getEnergy(a.id)<=0||N().getEnergy(a.id)<energy)return fail('精力不足，今天尚未解锁。');
    const risk=[{label:'个人',value:current.overall,loss:wear.overall.health},
      ...current.parts.map(p=>({...p,loss:wear.parts[p.id]?.health||0}))].filter(p=>p.loss>0&&p.value-p.loss<=20);
    return {ok:true,risk,energy,wear,preview:h.describeWear(e,[[a,wear]])};
  }
  function settle(e,a,b,q,type){
    const state=e.state,p=N().profile(a.id),remember=(o,fields)=>fields.map(k=>[o,k,Object.hasOwn(o,k),o[k]]);
    const copies=new Set([a,...(window.FamilyLife?.roster?.(e)?.get(a.id)||[])]);
    const prior=[...remember(state,['m36Experience']),...remember(p,[key,'energy','staminaReserve347','health174']),
      ...[...copies].flatMap(row=>remember(row,['intimacyStatus','intimacyConfirmed','sexualHistoryLocked']))];
    const rollback=()=>{for(const [o,k,had,v] of prior)if(had)o[k]=v;else delete o[k];};
    try{
      state.m36Experience={...state.m36Experience};
      if(!window.PrivateHistory.recordMany(e,[a,b],{activity,clubActCounts:{[type]:1}})){
        rollback();return fail('未完成互动，入口未解锁。');
      }
      delete state.m36Experience['p:'+npcId];
      H().applyWear(p,q.wear);
      if(q.energy)N().setEnergy(a.id,N().getEnergy(a.id)-q.energy);
      p[key]=state.day;
      window.M3Settlement?.note(e,[a],'古城故事汇 · 互动结算',false,true);
      if(N().save()===false){rollback();return fail('存档未写入，入口和记录未改变。');}
      window.A5AdultDesk?.noteMain?.(a,'oldtown');
      return {ok:true,msg:'古城故事汇已解锁，今天可以重复进场。'};
    }catch{rollback();return fail('未能保存，入口和记录未改变。');}
  }
  function open(ui,back){
    if(!available())return;
    const e=E(),a=N().actor(),state=e.state,day=state.day,b=peer(),esc=ui.escapeAttr;
    const isOpen=unlocked(),type=isOpen?'':requestType(e,a,b),q=isOpen?null:quote(e,a,b,type);
    const label=window.M386ExperienceDetails.actLabels[type]||'未指定';
    const text=isOpen?'<p class="item-desc">今日已开放，次日重新解锁。</p><div class="county-plan"><h3>寻根七幕</h3><p class="item-desc">七段剧情，自愿邀约与协作。亦可从沈老对话直接进入本故事。</p><button type="button" class="btn-jade" data-heritage-start>进入寻根七幕</button></div>':
      '<p class="item-desc" data-shen-type>沈老今日指定：「'+esc(label)+'」。</p>'+
      '<p class="item-desc">每天从普通和特殊类型中指定一项。主角接受范围须开启此项，双方确认并完成后，当天可重复进入。不收费用。</p>'+
      (q.ok?'<p class="item-desc">预计消耗精力 '+q.energy+' 点。</p>'+
        (q.preview?'<details class="m32189-wear-fold"><summary class="m32189-wear-summary"><span class="m32189-wear-title">扣减预览 · 合并</span><span class="m32189-wear-meta">'+(q.risk.length?'<span class="m32189-wear-low">健康偏低</span>':'展开查看明细')+'</span></summary><div class="m32189-wear-body"><p class="item-desc" style="margin:0;">'+esc(q.preview)+'</p></div></details>':'')+
        (q.risk.length?'<p class="item-desc">健康度提醒：'+esc(q.risk.map(r=>r.label+' '+r.value+' → '+Math.max(0,r.value-r.loss)).join('；'))+'。</p>':'')+
        '<fieldset><legend>双方分别确认</legend><label class="county-opt"><input type="checkbox" data-shen-agree> 沈老同意</label>'+
        '<label class="county-opt"><input type="checkbox" data-actor-agree> 我同意</label>'+
        (type==='intoxication'?'<label class="county-opt"><input type="checkbox" data-shen-sober> 双方当前清醒，本项仅作角色扮演</label>':'')+'</fieldset>'+
        '<button type="button" class="btn-primary" data-shen-finish disabled>确认完成并解锁</button>':
        '<p class="item-desc">'+esc(q.msg)+'</p>');
    ui.openModal('<section class="m394-theatre" id="m3205OldTownStage"><h2 class="section-heading">'+
      (isOpen?'古城故事汇':'与沈老私下交谈')+'</h2><div class="m390-club-body">'+text+
      '<p data-shen-result role="status"></p><button type="button" class="btn-subtle" data-shen-back>返回沈老对话</button></div></section>','n2-street-modal');
    const root=document.getElementById('m3205OldTownStage'),finish=root.querySelector('[data-shen-finish]');
    root.querySelector('[data-shen-back]').onclick=()=>{if(root.isConnected)back?.();};
    root.querySelector('[data-heritage-start]')?.addEventListener('click',()=>{
      if(root.isConnected)window.M3213HeritageTheatre?.open(ui,()=>open(ui,back));
    });
    if(!finish)return;
    const ready=()=>root.querySelector('[data-shen-agree]').checked&&root.querySelector('[data-actor-agree]').checked&&
      (type!=='intoxication'||root.querySelector('[data-shen-sober]').checked);
    root.addEventListener('change',()=>{finish.disabled=!ready();});
    finish.onclick=()=>{
      if(!root.isConnected||!ready()||finish.disabled)return;
      const status=root.querySelector('[data-shen-result]');
      if(e.state!==state||state.day!==day||N().actor()?.id!==a.id||!available()||unlocked()){
        finish.disabled=true;status.textContent='本次邀约已过期，请返回后再试。';return;
      }
      const fresh=quote(e,a,b,type);
      if(!fresh.ok||JSON.stringify(q)!==JSON.stringify(fresh)){
        finish.disabled=true;status.textContent=fresh.msg||'精力或健康状态已变化，请重新确认。';return;
      }
      const a5=window.A5AdultDesk?.guardMain?.(a,'oldtown');
      if(a5){finish.disabled=true;status.textContent=a5;return;}
      finish.disabled=true;
      const result=settle(e,a,b,fresh,type);
      if(!result.ok){status.textContent=result.msg;finish.disabled=!ready();return;}
      ui.renderAll?.();back?.(result.msg);
    };
  }
  window.M3205OldTownStage=Object.freeze({available,unlocked,open,requestType});
})();
