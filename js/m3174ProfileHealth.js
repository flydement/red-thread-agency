'use strict';
(() => {
  const defaults=100;
  const bound=value=>Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):defaults;
  // Use the body-score screen's set of regions, regardless of worn equipment.
  const bodyParts=()=>window.M3Body?.parts||[];
  const healthNames={head:'头部',hands:'手部',belly:'腹部',bottom:'下身',legs:'腿部',feet:'足部'};
  // Health is independent of equipment, presentation, energy and body-score.
  // Missing fields in existing saves mean full health; rendering never mutates the save.
  function read(e,id){
    const raw=e?.state?.n2?.profiles?.['p:'+id]?.health174;
    const slots=raw?.parts;
    return {overall:bound(raw?.overall),parts:bodyParts().map(({id:key,label})=>({
      id:key,label:healthNames[key]||label,
      value:bound(Object.hasOwn(slots||{},key)?slots[key]:undefined)
    }))};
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
    const {overall,parts}=read(e,id),current=statuses(context);
    const row=({id,label,value})=>'<div class="m3174-health-card" data-m3174-health="'+id+'">'+
      '<dt>'+label+'健康度</dt><dd><strong>'+value+'</strong><small> / 100</small></dd></div>';
    return '<details id="m3174ProfileHealth" class="profile-fold county-plan" open>'+
      '<summary>状态值</summary><div class="m3174-health-sections">'+
      '<dl class="m3174-health-overall">'+row({id:'overall',label:'个人',value:overall})+'</dl>'+
      '<section aria-labelledby="m3174HealthParts"><h3 id="m3174HealthParts">部位健康度</h3>'+
      '<dl class="m3174-health-grid">'+parts.map(row).join('')+'</dl></section>'+
      '<section aria-labelledby="m3174HealthSpecial"><h3 id="m3174HealthSpecial">特殊状态</h3>'+
      (current.length?'<ul class="m3174-health-status">'+current.map(item=>'<li data-m3174-status="'+item.id+'"'+(item.warn?' class="m3174-health-warn"':'')+'>'+item.label+'</li>').join('')+'</ul>':
        '<p class="item-desc">暂无特殊状态。</p>')+'</section></div></details>';
  }
  window.M3174ProfileHealth=Object.freeze({read,statuses,markup});
})();
