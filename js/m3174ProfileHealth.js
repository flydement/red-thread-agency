'use strict';
(() => {
  const defaults=100;
  const bound=value=>Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):defaults;
  // Health has its own anatomy list. Retain matching keys from existing saves.
  const bodyParts=Object.freeze([
    ['head','头部'],['mouth','口部'],['hands','手部'],['feet','足部'],['chest','胸部'],
    ['upper','身体'],['hips','屁股'],['belly','腹部'],['pelvis','阴部'],['anus','肛门']
  ].map(Object.freeze));
  // A type can target several independent scores. Do not infer a body part from its display label.
  const activityParts=Object.freeze(Object.fromEntries(Object.entries({
    hand:['hands'],oral:['mouth'],swallow:['mouth'],chest:['chest'],foot:['feet'],
    vaginal:['pelvis'],fist:['pelvis'],scope:['pelvis'],dog:['pelvis'],horse:['pelvis'],
    anal:['anus'],sm:['upper'],exposure:['upper'],wax:['belly'],props:['hips'],servitude:['head'],
    intoxication:['upper','head','mouth'],park_self:['upper','pelvis'],park_role:['upper','head','hands','feet'],park_prop_back:['anus','belly','hips'],park_dog_pose:['anus','hips','pelvis'],
    park_foot_oral:['feet','mouth','hands','head'],park_peer_foot_oral:['feet','mouth'],
    park_chest_props:['belly','chest','mouth','hands','head'],park_peer_chest_oral:['chest','mouth']
  }).map(([k,parts])=>[k,Object.freeze(parts)])));
  const partNames=Object.fromEntries(bodyParts);
  const partsForType=type=>Object.hasOwn(activityParts,type)?activityParts[type]:[];
  const partLabels=type=>partsForType(type).map(part=>partNames[part]);
  // Health is independent of equipment, presentation, energy and body-score.
  // Missing fields in existing saves mean full health; rendering never mutates the save.
  const stored=(e,id)=>e?.state?.n2?.profiles?.['p:'+id]?.health174;
  const injuries=Object.freeze({
    stage_anal_injury:{label:'肛部·肛门撕裂',part:'anus'},
    stage_jaw_injury:{label:'口部·下巴脱臼',part:'mouth'},
    stage_syphilis:{label:'性病·梅毒缠身'},
    stage_abdominal_injury:{label:'腹部·内脏震裂',part:'belly'}
  });
  function untreated(conditions={},part){
    return (part==='pelvis'&&conditions.stage_pelvic_injury)||
      (['pelvis','anus'].includes(part)&&conditions.stage_syphilis)||
      Object.entries(injuries).some(([key,row])=>row.part===part&&conditions[key]);
  }
  const clinicTreatments=Object.freeze([
    {id:'anal-prolapse-repair',condition:'stage_anal_injury',label:'肛门膨出修复',price:500,days:1},
    {id:'jaw-realignment',condition:'stage_jaw_injury',label:'颌骨正位',price:100,days:1},
    {id:'syphilis-course',condition:'stage_syphilis',label:'梅毒治疗',price:100,days:7},
    {id:'abdominal-course',condition:'stage_abdominal_injury',label:'腹部损伤治疗',price:0,days:12,consecutive:true}
  ].map(Object.freeze));
  const service=id=>clinicTreatments.find(t=>t.id===id);
  const hasCondition=(e,id,key)=>Boolean(stored(e,id)?.conditions?.[key]);
  function addConditions(profile,keys){
    const old=profile.health174,raw=old||{},conditions={...raw.conditions};
    for(const key of keys)conditions[key] = key==='stage_pelvic_injury'?true:(conditions[key]||{completed:0,lastDay:null});
    profile.health174={...raw,conditions};
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  const treatment=(e,id,t)=>stored(e,id)?.conditions?.[t.condition];
  const currentSteps=(e,t,row)=>row&&(!t.consecutive||e.state.day-row.lastDay<=1)?Math.max(0,Math.min(t.days-1,Number(row.completed)||0)):0;
  function clinicReason(e,id,serviceId){
    const t=service(serviceId),row=t&&treatment(e,id,t);
    if(!row)return '当前没有对应的特殊状态。';
    return t.consecutive&&row.lastDay===e.state.day?'今天已治疗，下一游戏日再来。':'';
  }
  function clinicProgress(e,id,serviceId){
    const t=service(serviceId),row=t&&treatment(e,id,t);
    return row&&t.days>1?'疗程 '+currentSteps(e,t,row)+' / '+t.days+' · 剩余 '+(t.days-currentSteps(e,t,row))+(t.consecutive?' 天，须连续治疗。':' 次。'):'';
  }
  function clinicTreat(e,profile,serviceId){
    const t=service(serviceId),old=profile.health174,row=t&&old?.conditions?.[t.condition];
    if(!row||t.consecutive&&row.lastDay===e.state.day)return ()=>{};
    const conditions={...old.conditions},parts={...old.parts},completed=currentSteps(e,t,row)+1;
    if(completed>=t.days){
      delete conditions[t.condition];
      const part=injuries[t.condition]?.part;
      if(part)parts[part]=Math.max(60,bound(parts[part]));
    }else conditions[t.condition]={completed,lastDay:e.state.day};
    profile.health174={...old,conditions,parts};
    return ()=>{profile.health174=old;};
  }
  function specialRepairReason(e,id,part){
    const t=clinicTreatments.find(t=>injuries[t.condition]?.part===part&&hasCondition(e,id,t.condition));
    return t?'请通过「'+t.label+'」治疗这一特殊状态。':'';
  }
  function treatmentBlock(e,people,types,partIds=[]){
    for(const person of people||[]){
      const id=person?.id,parts=new Set(partIds.length?partIds:types.flatMap(partsForType));
      if(hasCondition(e,id,'stage_syphilis')&&(parts.has('pelvis')||parts.has('anus')))
        return person.name+'正在接受梅毒治疗，阴部与肛门项目暂不可用。';
      if(hasCondition(e,id,'stage_abdominal_injury')&&(types.some(k=>!['hand','foot','oral'].includes(k))||
        [...parts].some(k=>!['hands','feet','mouth'].includes(k))))
        return person.name+'仍有腹部特殊状态，只能选择手、足、口三类项目。';
    }
    return '';
  }
  function applyStagePelvicInjury(profile){
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    profile.health174={...raw,parts:{...raw.parts,pelvis:0},conditions:{...raw.conditions,stage_pelvic_injury:true}};
    // Let the stage settlement own the save and undo this change if that write fails.
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  const pelvicInjury=(e,id)=>stored(e,id)?.conditions?.stage_pelvic_injury===true;
  function repairPart(profile,part){
    if(part!=='overall'&&!Object.hasOwn(partNames,part))return ()=>{};
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    const conditions={...raw.conditions};
    if(part==='pelvis')delete conditions.stage_pelvic_injury;
    profile.health174=part==='overall'?{...raw,overall:Math.max(60,bound(raw.overall))}:
      {...raw,parts:{...raw.parts,[part]:Math.max(60,bound(raw.parts?.[part]))},conditions};
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  const repairPelvic=profile=>repairPart(profile,'pelvis');
  function read(e,id){
    const raw=stored(e,id);
    const slots=raw?.parts,clean=raw?.cleanliness,cleanParts=clean?.parts;
    return {overall:bound(raw?.overall),overallCleanliness:bound(clean?.overall),parts:bodyParts.map(([key,label])=>({
      id:key,label,
      value:bound(Object.hasOwn(slots||{},key)?slots[key]:undefined),
      cleanliness:bound(Object.hasOwn(cleanParts||{},key)?cleanParts[key]:undefined)
    }))};
  }
  function cleanUp(profile,{freeDay,parts,full=false}={}){
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    const clean=raw.cleanliness&&typeof raw.cleanliness==='object'&&!Array.isArray(raw.cleanliness)?raw.cleanliness:{};
    const values={...clean.parts},next={...clean,parts:values};
    if(full){next.overall=defaults;for(const [key] of bodyParts)values[key]=defaults;}
    else if(Number.isSafeInteger(freeDay)){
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
  const severe=new Set(['fist','sm','scope','wax','props','dog','horse','intoxication']);
  function charges(counts={},occurrences=0,stage=false){
    const parts={},overall={health:0,clean:0};
    let classified=0;
    const add=(k,n,h,c)=>{const slot=parts[k]||={health:0,clean:0};slot.health+=n*h;slot.clean+=n*c;};
    const rate=(high)=>stage?(high?[4,12]:[1,6]):(high?[6,18]:[2,10]);
    for(const [type,raw] of Object.entries(counts)){
      const n=Number(raw);if(!Number.isSafeInteger(n)||n<1||n>10000)continue;
      classified+=n;
      const [h,c]=rate(severe.has(type));
      for(const key of (type==='stage_body'?['upper']:partsForType(type)))add(key,n,h,c);
    }
    const total=Math.max(classified,Number.isSafeInteger(occurrences)?occurrences:0);
    overall.health=total;overall.clean=4*total;
    return {overall,parts};
  }
  function batch(events){
    const map=new Map();
    for(const {person,counts,occurrences,stage,loss:specified} of events){
      const loss=specified||charges(counts,occurrences,stage);
      if(!person?.id||!loss.overall.health)continue;
      const row=map.get(person.id)||[person,{overall:{health:0,clean:0},parts:{}}];
      const add=(slot,next)=>{slot.health+=next.health;slot.clean+=next.clean;};
      add(row[1].overall,loss.overall);
      for(const [id,value] of Object.entries(loss.parts))add(row[1].parts[id]||={health:0,clean:0},value);
      map.set(person.id,row);
    }
    return [...map.values()];
  }
  function applyBatch(plans){
    const undo=[];
    for(const [person,loss] of plans){
      const p=window.N2?.profile?.(person.id);if(p)undo.push(applyWear(p,loss));
    }
    return ()=>{for(const revert of undo.reverse())revert();};
  }
  function applyWear(profile,loss){
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    const hp={...raw.parts},clean={...raw.cleanliness},cp={...clean.parts};
    for(const [id,delta] of Object.entries(loss.parts)){
      hp[id]=bound(bound(hp[id])-delta.health);cp[id]=bound(bound(cp[id])-delta.clean);
    }
    profile.health174={...raw,overall:bound(bound(raw.overall)-loss.overall.health),parts:hp,
      cleanliness:{...clean,overall:bound(bound(clean.overall)-loss.overall.clean),parts:cp}};
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  function recoverDay(state){
    for(const p of Object.values(state?.n2?.profiles||{})){
      const h=p?.health174;if(!h||typeof h!=='object'||h.lastOvernight187===state.day)continue;
      const health=(old,k)=>bound(old)===0||untreated(h.conditions,k)?bound(old):bound(bound(old)+10);
      const tidy=old=>bound(bound(old)+50);
      const transform=(parts,adjust)=>Object.fromEntries(Object.entries(parts||{}).map(([k,v])=>[k,
        Object.hasOwn(partNames,k)?adjust(v,k):v]));
      p.health174={...h,lastOvernight187:state.day,overall:health(h.overall,'overall'),parts:transform(h.parts,health),
        cleanliness:{...h.cleanliness,overall:tidy(h.cleanliness?.overall),parts:transform(h.cleanliness?.parts,tidy)}};
    }
  }
  function multiplier(e,people,types){
    const ids=[...new Set(types.flatMap(partsForType))];
    const values=people.filter(Boolean).map(p=>{
      const values=read(e,p.id),selected=values.parts.filter(p=>ids.includes(p.id));
      const average=(key,base)=>.20*base+.80*(selected.length?selected.reduce((sum,p)=>sum+p[key],0)/selected.length:base);
      return average('value',values.overall)+average('cleanliness',values.overallCleanliness);
    });
    return values.length ? .70+.0015*values.reduce((a,b)=>a+b,0)/values.length : 1;
  }
  function wearGroups(e,plans){
    const groups=[];
    for(const [person,loss] of plans||[]){
      const state=read(e,person.id),rows=[];
      for(const [id,label,value,clean,cost] of [['overall','个人',state.overall,state.overallCleanliness,loss.overall],
        ...state.parts.map(p=>[p.id,p.label,p.value,p.cleanliness,loss.parts[p.id]])]){
        if(!cost||(!cost.health&&!cost.clean))continue;
        rows.push({id,label,value,clean,healthLoss:cost.health,cleanLoss:cost.clean,
          after:Math.max(0,value-cost.health),tidy:Math.max(0,clean-cost.clean)});
      }
      if(rows.length)groups.push({id:String(person.id),name:person.name,rows});
    }
    return groups;
  }
  function describeWear(e,plans){
    return wearGroups(e,plans).flatMap(({name,rows})=>rows.map(row=>name+' · '+row.label+' '+[
      row.healthLoss?'健康度 '+row.value+'→'+row.after+(row.after<=20?'（偏低）':''):'',
      row.cleanLoss?'整洁度 '+row.clean+'→'+row.tidy:''].filter(Boolean).join('、'))).join('；');
  }
  // Presentation only: retain open sections across recalculations without changing the plan.
  function renderWearDetails(container,e,plans){
    const groups=wearGroups(e,plans);
    const opened=new Set([...container.querySelectorAll('details[open]')].map(d=>d.dataset.wearPerson));
    const make=(tag,cls,label)=>{
      const node=document.createElement(tag);
      if(cls)node.className=cls;
      if(label!=null)node.textContent=label;
      return node;
    };
    const fragment=document.createDocumentFragment();
    if(groups.length)fragment.append(make('h4','m3212-wear-title','扣减预览 · '+groups.length+' 人'));
    for(const group of groups){
      const details=make('details','m3212-wear-person');
      details.dataset.wearPerson=group.id;
      details.open=opened.has(group.id);
      const summary=make('summary','m3212-wear-summary');
      const meta=make('span','m3212-wear-meta',group.rows.length+' 项变化');
      if(group.rows.some(r=>r.healthLoss&&r.after<=20)){
        meta.append(make('span','m3212-wear-low',' · 健康度偏低'));
      }
      summary.append(make('strong','',group.name),meta);
      details.append(summary);
      const table=make('table','m3212-wear-table'),thead=make('thead'),head=make('tr');
      for(const label of ['部位','健康度','整洁度']){
        const th=make('th','',label);th.scope='col';head.append(th);
      }
      thead.append(head);table.append(thead);
      const body=make('tbody');
      for(const row of group.rows){
        const tr=make('tr'),label=make('th','',row.id==='overall'?'整体':row.label);
        label.scope='row';
        const health=make('td',row.healthLoss&&row.after<=20?'m3212-wear-low':'',row.healthLoss?row.value+'→'+row.after:'—');
        if(row.healthLoss&&row.after<=20)health.append(make('small','','偏低'));
        tr.append(label,health,make('td','',row.cleanLoss?row.clean+'→'+row.tidy:'—'));
        body.append(tr);
      }
      table.append(body);details.append(table);fragment.append(details);
    }
    container.replaceChildren(fragment);
    container.hidden=!groups.length;
  }
  const opted=new WeakMap();
  function checkWear(e,plans,{confirmLow=false,automatic=false}={}){
    const seen=opted.get(e)||new Set(),prompt=[],tokens=[];
    for(const [person,loss] of plans){
      const restricted=treatmentBlock(e,[person],[],Object.keys(loss.parts));
      if(restricted)return restricted;
      const current=read(e,person.id);
      const rows=[{id:'overall',label:'个人',value:current.overall,loss:loss.overall.health},
        ...current.parts.map(p=>({...p,loss:loss.parts[p.id]?.health||0}))];
      for(const row of rows)if(row.loss){
        const next=Math.max(0,row.value-row.loss);
        if(row.value===0)return person.name+'的'+row.label+'健康度为 0，须先修复。';
        const key=person.id+'::'+row.id;
        if(confirmLow&&next<=20&&!seen.has(key)){
          prompt.push(person.name+' · '+row.label+'：'+row.value+' → '+next);tokens.push(key);
        }
      }
    }
    if(!prompt.length)return '';
    if(automatic||e.fastForwarding||typeof window.confirm!=='function')return '有人健康度过低，本次未自动结算。';
    if(!window.confirm('本次可能耗损低健康部位：\n'+prompt.join('\n')+'\n\n仍要继续？此确认不代替参与者本人同意。'))
      return '已取消，未完成本次活动。';
    for(const key of tokens)seen.add(key);
    opted.set(e,seen);queueMicrotask(()=>{if(opted.get(e)===seen)opted.delete(e);});
    return '';
  }
  function preview(e,person,counts,n,stage=false){return [person,charges(counts,n,stage)];}
  // Editable labels for parts whose cleanliness reaches 0 (adult profiles only).
  const zeroCleanLabels=Object.freeze({
    mouth:'口部·需清洁',
    hands:'手部·需清洁',
    feet:'足部·需清洁',
    chest:'胸部·需清洁',
    upper:'身体·需清洁',
    hips:'屁股·需清洁',
    belly:'腹部·需清洁',
    pelvis:'阴部·需清洁',
    anus:'肛门·需清洁'
  });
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
    const subject=e?.state?.members?.find(m=>m?.id===id)||window.N2?.lookup?.(id);
    const isAdult=Boolean(context.adultOn)&&(!Number.isFinite(subject?.age)||subject.age>=18);
    if(isAdult){
      for(const part of parts){
        const lbl=zeroCleanLabels[part.id];
        if(lbl&&part.cleanliness===0)current.push({id:'clean_zero_'+part.id,label:lbl,warn:true});
      }
    }
    for(const t of clinicTreatments)if(hasCondition(e,id,t.condition)){
      const progress=clinicProgress(e,id,t.id);
      current.push({id:t.condition,label:injuries[t.condition].label+(progress?' · '+progress:''),warn:true});
    }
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
  window.M3174ProfileHealth=Object.freeze({read,statuses,markup,pelvicScore,pelvicReason,pelvicInjury,repairPart,repairPelvic,partsForType,partLabels,charges,batch,applyBatch,applyWear,recoverDay,multiplier,describeWear,renderWearDetails,untreated,checkWear,preview,cleanUp,freeBathUsed,applyStagePelvicInjury,addConditions,clinicTreatments,clinicTreat,clinicReason,clinicProgress,specialRepairReason,treatmentBlock});
})();
