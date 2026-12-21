'use strict';
(() => {
  const defaults=100;
  const bound=value=>Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):defaults;
  // Health has its own anatomy list. Retain matching keys from existing saves.
  const bodyParts=Object.freeze([
    ['head','头部'],['mouth','口部'],['hands','手部'],['feet','足部'],['chest','胸部'],
    ['upper','身体'],['hips','屁股'],['belly','腹部'],['pelvis','阴部'],['anus','肛门']
  ].map(Object.freeze));
  // Health is independent of equipment, presentation, energy and body-score.
  // Missing fields in existing saves mean full health; rendering never mutates the save.
  const stored=(e,id)=>e?.state?.n2?.profiles?.['p:'+id]?.health174;
  function applyStagePelvicInjury(profile){
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    profile.health174={...raw,parts:{...raw.parts,pelvis:0},conditions:{...raw.conditions,stage_pelvic_injury:true}};
    // Let the stage settlement own the save and undo this change if that write fails.
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  const pelvicInjury=(e,id)=>stored(e,id)?.conditions?.stage_pelvic_injury===true;
  function repairPelvic(profile){
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    const conditions={...raw.conditions};
    delete conditions.stage_pelvic_injury;
    profile.health174={...raw,parts:{...raw.parts,pelvis:defaults},conditions};
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  function read(e,id){
    const raw=stored(e,id);
    const slots=raw?.parts,clean=raw?.cleanliness,cleanParts=clean?.parts;
    return {overall:bound(raw?.overall),overallCleanliness:bound(clean?.overall),parts:bodyParts.map(([key,label])=>({
      id:key,label,
      value:bound(Object.hasOwn(slots||{},key)?slots[key]:undefined),
      cleanliness:bound(Object.hasOwn(cleanParts||{},key)?cleanParts[key]:undefined)
    }))};
  }
  function cleanUp(profile,{freeDay,parts}={}){
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    const clean=raw.cleanliness&&typeof raw.cleanliness==='object'&&!Array.isArray(raw.cleanliness)?raw.cleanliness:{};
    const values={...clean.parts},next={...clean,parts:values};
    if(Number.isSafeInteger(freeDay)){
      next.overall=bound(bound(clean.overall)+50);
      next.lastFreeBathDay=freeDay;
      for(const [key] of bodyParts)values[key]=bound(bound(values[key])+50);
    }else{
      const selected=new Set(parts||[]);
      for(const [key] of bodyParts)if(selected.has(key))values[key]=defaults;
    }
    profile.health174={...raw,cleanliness:next};
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  const freeBathUsed=(e,id)=>stored(e,id)?.cleanliness?.lastFreeBathDay===e.state.day;
  const pelvicScore=(e,id)=>bound(stored(e,id)?.parts?.pelvis);
  function pelvicReason(e,people){
    const affected=(people||[]).find(p=>p?.gender==='F'&&p.age>=18&&pelvicScore(e,p.id)<60);
    return affected?'阴部健康度低于 60，本次不能完成涉及阴部的项目。':'';
  }
  function statuses({energy,protectedNow,adultOn,pregnancy,pressureRelief}={}){
    const list=[];
    if(Number.isFinite(energy)&&energy<0)list.push({id:'critical',label:'濒死',warn:true});
    else if(energy===0)list.push({id:'exhausted',label:'精力已耗尽',warn:true});
    if(adultOn&&pregnancy)list.push({id:'pregnancy',label:'怀孕中'+(Number.isSafeInteger(pregnancy.remaining)&&pregnancy.remaining>0?' · 剩 '+pregnancy.remaining+' 天':'')});
    if(adultOn&&protectedNow)list.push({id:'reproductive_protection',label:'生育保护生效'});
    if(pressureRelief)list.push({id:'pressure_relief',label:'今日抗压生效'});
    return list;
  }
  function markup(e,id,context={}){
    if(!id)return '';
    const {overall,overallCleanliness,parts}=read(e,id),current=statuses(context);
    if(stored(e,id)?.conditions?.stage_pelvic_injury===true)
      current.push({id:'stage_pelvic_injury',label:'阴部·阴道撕裂',warn:true});
    const row=({id,label,value,cleanliness})=>'<div class="m3174-health-card" data-m3174-health="'+id+'">'+
      '<dt>'+label+'健康度</dt><dd><strong>'+value+'</strong><small> / 100</small></dd>'+
      '<dt class="m3179-clean-label">整洁度</dt><dd class="m3179-clean-value"><b>'+cleanliness+'</b><small> / 100</small></dd></div>';
    return '<details id="m3174ProfileHealth" class="profile-fold county-plan" open>'+
      '<summary>状态值</summary><div class="m3174-health-sections">'+
      '<dl class="m3174-health-overall">'+row({id:'overall',label:'个人',value:overall,cleanliness:overallCleanliness})+'</dl>'+
      '<section aria-labelledby="m3174HealthParts"><h3 id="m3174HealthParts">部位健康度</h3>'+
      '<dl class="m3174-health-grid">'+parts.map(row).join('')+'</dl></section>'+
      '<section aria-labelledby="m3174HealthSpecial"><h3 id="m3174HealthSpecial">特殊状态</h3>'+
      (current.length?'<ul class="m3174-health-status">'+current.map(item=>'<li data-m3174-status="'+item.id+'"'+(item.warn?' class="m3174-health-warn"':'')+'>'+item.label+'</li>').join('')+'</ul>':
        '<p class="item-desc">暂无特殊状态。</p>')+'</section></div></details>';
  }
  window.M3174ProfileHealth=Object.freeze({read,statuses,markup,pelvicScore,pelvicReason,pelvicInjury,repairPelvic,cleanUp,freeBathUsed,applyStagePelvicInjury});
})();
