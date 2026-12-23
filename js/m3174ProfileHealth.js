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
    stage_abdominal_injury:{label:'腹部·内脏震裂',part:'belly'},
    zero_health_mouth:{label:'口部·唇裂出血',part:'mouth',zeroHealthPart:'mouth'},
    zero_health_hands:{label:'手部·筋膜拉伤',part:'hands',zeroHealthPart:'hands'},
    zero_health_feet:{label:'足部·足踝扭伤',part:'feet',zeroHealthPart:'feet'},
    zero_health_chest:{label:'胸部·胸部胀痛',part:'chest',zeroHealthPart:'chest'},
    zero_health_upper:{label:'身体·虚脱乏力',part:'upper',zeroHealthPart:'upper'},
    zero_health_hips:{label:'屁股·淤青肿胀',part:'hips',zeroHealthPart:'hips'},
    zero_health_belly:{label:'腹部·腹壁拉伤',part:'belly',zeroHealthPart:'belly'},
    zero_health_pelvis:{label:'阴部·黄体破裂',part:'pelvis',zeroHealthPart:'pelvis'},
    zero_health_anus:{label:'肛部·菊部肛裂',part:'anus',zeroHealthPart:'anus'}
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
    {id:'abdominal-course',condition:'stage_abdominal_injury',label:'腹部损伤治疗',price:0,days:12,consecutive:true},
    {id:'zero-health-mouth',condition:'zero_health_mouth',label:'唇裂出血修复',price:120,days:3,consecutive:true,zeroHealthPart:'mouth'},
    {id:'zero-health-hands',condition:'zero_health_hands',label:'筋膜拉伤理疗',price:150,days:4,consecutive:true,zeroHealthPart:'hands'},
    {id:'zero-health-feet',condition:'zero_health_feet',label:'足踝扭伤康复',price:180,days:5,consecutive:true,zeroHealthPart:'feet'},
    {id:'zero-health-chest',condition:'zero_health_chest',label:'胸部胀痛调理',price:150,days:4,consecutive:true,zeroHealthPart:'chest'},
    {id:'zero-health-upper',condition:'zero_health_upper',label:'虚脱乏力调养',price:200,days:5,consecutive:true,zeroHealthPart:'upper'},
    {id:'zero-health-hips',condition:'zero_health_hips',label:'淤青肿胀理疗',price:120,days:3,consecutive:true,zeroHealthPart:'hips'},
    {id:'zero-health-belly',condition:'zero_health_belly',label:'腹壁拉伤修复',price:220,days:6,consecutive:true,zeroHealthPart:'belly'},
    {id:'zero-health-pelvis',condition:'zero_health_pelvis',label:'黄体破裂救治',price:300,days:7,consecutive:true,zeroHealthPart:'pelvis'},
    {id:'zero-health-anus',condition:'zero_health_anus',label:'肛裂修复疗程',price:240,days:6,consecutive:true,zeroHealthPart:'anus'}
  ].map(Object.freeze));
  const service=id=>clinicTreatments.find(t=>t.id===id);
  const hasCondition=(e,id,key)=>Boolean(stored(e,id)?.conditions?.[key]);
  function addConditions(profile,keys){
    const old=profile.health174,raw=old||{},conditions={...raw.conditions};
    for(const key of keys)conditions[key] = key==='stage_pelvic_injury'?true:(conditions[key]||{completed:0,lastDay:null});
    profile.health174={...raw,conditions};
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  const partIsZero=(e,id,part)=>Boolean(part&&bound(stored(e,id)?.parts?.[part])===0);
  const treatment=(e,id,t)=>{
    const existing=stored(e,id)?.conditions?.[t.condition];
    if(existing)return existing;
    if(t.zeroHealthPart&&partIsZero(e,id,t.zeroHealthPart))return {completed:0,lastDay:null};
    return undefined;
  };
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
    const t=service(serviceId),old=profile.health174;
    const rawPart=t?.zeroHealthPart?bound(old?.parts?.[t.zeroHealthPart]):null;
    const row=t&&(old?.conditions?.[t.condition]||(t.zeroHealthPart&&rawPart===0?{completed:0,lastDay:null}:null));
    if(!row||t.consecutive&&row.lastDay===e.state.day)return ()=>{};
    const conditions={...old?.conditions},parts={...old?.parts},completed=currentSteps(e,t,row)+1;
    if(completed>=t.days){
      delete conditions[t.condition];
      const part=injuries[t.condition]?.part;
      if(part)parts[part]=Math.max(60,bound(parts[part]));
    }else conditions[t.condition]={completed,lastDay:e.state.day};
    profile.health174={...(old||{}),conditions,parts};
    return ()=>{if(old===undefined)delete profile.health174;else profile.health174=old;};
  }
  function specialRepairReason(e,id,part){
    const t=clinicTreatments.find(t=>injuries[t.condition]?.part===part&&hasCondition(e,id,t.condition));
    if(t)return '请通过「'+t.label+'」治疗这一特殊状态。';
    const zt=clinicTreatments.find(t=>t.zeroHealthPart===part&&partIsZero(e,id,part));
    return zt?'请通过「'+zt.label+'」接受多天疗程治疗。':'';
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
    if(!automatic&&!e.fastForwarding){
      const groups=lowWearGroups(e,plans),critical=groups.some(g=>g.rows.some(r=>r.after===0));
      // This path used to block synchronously; a themed notice does not resume it.
      showWearNotice(groups,critical);
    }
    return automatic||e.fastForwarding?'有人健康度过低，本次未自动结算。':'有人健康度过低，本次未结算。请先休息或调整后重新操作。';
  }
  function lowWearList(e,plans){
    const items=[];
    for(const [person,loss] of plans||[]){
      if(!person||!loss)continue;
      const current=read(e,person.id);
      const rows=[{id:'overall',label:'个人',value:current.overall,loss:loss.overall.health},
        ...current.parts.map(p=>({...p,loss:loss.parts[p.id]?.health||0}))];
      for(const row of rows)if(row.loss&&row.value>0){
        const next=Math.max(0,row.value-row.loss);
        if(next<=20)items.push({key:person.id+'::'+row.id,text:person.name+' · '+row.label+'：'+row.value+' → '+next});
      }
    }
    return items;
  }
  function preConfirm(e,items){
    const seen=opted.get(e)||new Set();
    for(const item of items||[])if(item?.key)seen.add(item.key);
    opted.set(e,seen);
    queueMicrotask(()=>{if(opted.get(e)===seen)opted.delete(e);});
  }
  function lowWearGroups(e,plans){
    return wearGroups(e,plans).map(group=>({
      title:group.name,
      rows:group.rows.filter(r=>r.healthLoss&&r.after<=20).map(r=>({label:r.label,before:r.value,after:r.after}))
    })).filter(g=>g.rows.length);
  }
  function showWearNotice(groups,critical,host=null){
    if(!window.GameUI?.confirmDialog||!groups.length)return;
    window.GameUI.confirmDialog({
      title:critical?'健康风险 · 无法继续':'健康度偏低',
      message:critical?'以下数值预计将归零。本次操作已停止，请先恢复健康或调整安排。':'以下部位的健康度预计偏低。本次未结算，请先休息或调整安排。',
      groups,tone:'warn',cancelLabel:'返回调整',dismissOnly:true,host
    });
  }
  function confirmLowWearDialog(root,e,plans,onProceed){
    const items=lowWearList(e,plans);
    if(!items.length){onProceed?.();return false;}
    const host=root||document.body;
    const state=e.state,slot=e.saveSlot,day=e.state.day,period=e.state.period,actor=window.N2?.selectedId?.(),snapshot=JSON.stringify(items);
    const groups=lowWearGroups(e,plans);
    const hasZero=groups.some(g=>g.rows.some(r=>r.after===0));
    if(!window.GameUI?.confirmDialog)return true;
    window.GameUI.confirmDialog({
      title:hasZero?'健康风险 · 将归零':'健康度偏低',
      message:hasZero?'以下数值预计将归零（完成后为 0 的部位需先修复才能再用）。确认继续？本次确认不代替参与者本人同意。':'预计将出现以下健康度扣减。请核对数值；本次确认不代替参与者本人同意。',
      groups,host,
      tone:'warn',confirmLabel:hasZero?'确认继续':'确认',cancelLabel:hasZero?'返回调整':'取消'
    }).then(valid=>{
      if(valid&&host.isConnected&&state===e.state&&slot===e.saveSlot&&day===e.state.day&&period===e.state.period&&actor===window.N2?.selectedId?.()&&snapshot===JSON.stringify(lowWearList(e,plans))){
        preConfirm(e,items);onProceed?.();
      }
    });
    return true;
  }
  function preview(e,person,counts,n,stage=false){return [person,charges(counts,n,stage)];}
  // Editable labels for parts whose cleanliness reaches 0 (adult profiles only).
  // Labels for parts whose health reaches 0 (adult profiles only).
  const zeroHealthLabels=Object.freeze({
    mouth:'口部·唇裂出血',
    hands:'手部·筋膜拉伤',
    feet:'足部·足踝扭伤',
    chest:'胸部·胸部胀痛',
    upper:'身体·虚脱乏力',
    hips:'屁股·淤青肿胀',
    belly:'腹部·腹壁拉伤',
    pelvis:'阴部·黄体破裂',
    anus:'肛部·菊部肛裂'
  });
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
        const hLbl=zeroHealthLabels[part.id];
        if(hLbl&&part.value===0)current.push({id:'health_zero_'+part.id,label:hLbl,warn:true});
        const lbl=zeroCleanLabels[part.id];
        if(lbl&&part.cleanliness===0)current.push({id:'clean_zero_'+part.id,label:lbl,warn:true});
      }
    }
    for(const t of clinicTreatments)if(hasCondition(e,id,t.condition)){
      const progress=clinicProgress(e,id,t.id);
      current.push({id:t.condition,label:injuries[t.condition].label+(progress?' · '+progress:''),warn:true});
    }
    const row=({id,label,value,cleanliness})=>{
      const low=Math.min(Number(value)||0,Number(cleanliness)||0);
      const lvl=low===0?'zero':low<40?'low':low<80?'mid':'high';
      return '<div class="m3174-health-card" data-m3174-health="'+id+'" data-health-level="'+lvl+'">'+
        '<dt>'+label+'健康度</dt><dd><strong>'+value+'</strong><small> / 100</small></dd>'+
        '<dt class="m3179-clean-label">整洁度</dt><dd class="m3179-clean-value"><b>'+cleanliness+'</b><small> / 100</small></dd></div>';
    };
    return '<details id="m3174ProfileHealth" class="profile-fold county-plan" open>'+
      '<summary>状态值</summary><div class="m3174-health-sections">'+
      '<dl class="m3174-health-overall">'+row({id:'overall',label:'个人',value:overall,cleanliness:overallCleanliness})+'</dl>'+
      '<section aria-labelledby="m3174HealthParts"><h3 id="m3174HealthParts">部位健康度</h3>'+
      '<dl class="m3174-health-grid">'+parts.map(row).join('')+'</dl></section>'+
      '<section aria-labelledby="m3174HealthSpecial"><h3 id="m3174HealthSpecial">特殊状态</h3>'+
      (current.length?'<ul class="m3174-health-status">'+current.map(item=>'<li data-m3174-status="'+item.id+'"'+(item.warn?' class="m3174-health-warn"':'')+'>'+item.label+'</li>').join('')+'</ul>'+
        (current.some(item=>String(item.id).startsWith('health_zero_')||String(item.id).startsWith('stage_'))?'<button type="button" class="btn-jade m3224-clinic-shortcut" data-m3224-go-clinic="true" onclick="window.N2Street?.openShop?.(window.GameUI,\'clinic\')">去华佗治疗</button>':''):
        '<p class="item-desc">暂无特殊状态。</p>')+'</section></div></details>';
  }
  function clinicConsult(e,id){
    const rawQueue=Array.isArray(stored(e,id)?.activeClinicQueue)?stored(e,id).activeClinicQueue:[];
    const queueSet=new Set(rawQueue);
    const items=[];
    for(const t of clinicTreatments){
      const row=treatment(e,id,t);
      if(!row)continue;
      const done=currentSteps(e,t,row);
      const remaining=Math.max(1,t.days-done);
      items.push({id:t.id,condition:t.condition,label:t.label,price:t.price,days:t.days,
        completed:done,remaining,consecutive:Boolean(t.consecutive),
        inQueue:queueSet.has(t.id),doneToday:Boolean(t.consecutive&&row.lastDay===e.state.day)});
    }
    const toAdd=items.filter(x=>!x.inQueue);
    const dailyCost=items.reduce((s,x)=>s+x.price,0);
    const estTotalCost=items.reduce((s,x)=>s+x.price*x.remaining,0);
    const maxDays=items.reduce((m,x)=>Math.max(m,x.remaining),0);
    return {items,toAdd,dailyCost,estTotalCost,maxDays};
  }
  function submitClinicPlan(e,profile,serviceIds){
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    const conditions={...raw.conditions};
    const queue=Array.isArray(raw.activeClinicQueue)?raw.activeClinicQueue.slice():[];
    const qSet=new Set(queue);
    const added=[];
    for(const sid of serviceIds||[]){
      const t=service(sid);if(!t)continue;
      const partZero=Boolean(t.zeroHealthPart&&bound(raw.parts?.[t.zeroHealthPart])===0);
      const exists=Boolean(conditions[t.condition]||partZero);
      if(!exists||qSet.has(sid))continue;
      if(!conditions[t.condition])conditions[t.condition]={completed:0,lastDay:null};
      queue.push(sid);qSet.add(sid);added.push(sid);
    }
    if(!added.length)return {undo:()=>{},added:[]};
    profile.health174={...raw,conditions,activeClinicQueue:queue};
    return {undo:()=>{if(old===undefined)delete profile.health174;else profile.health174=old;},added};
  }
  function activeClinicState(e,id){
    const rawQueue=Array.isArray(stored(e,id)?.activeClinicQueue)?stored(e,id).activeClinicQueue:[];
    const items=[];
    for(const sid of rawQueue){
      const t=service(sid);if(!t)continue;
      const row=treatment(e,id,t);if(!row)continue;
      const done=currentSteps(e,t,row);
      const remaining=Math.max(1,t.days-done);
      items.push({id:t.id,label:t.label,price:t.price,days:t.days,completed:done,remaining,
        doneToday:Boolean(t.consecutive&&row.lastDay===e.state.day)});
    }
    const pendingToday=items.filter(x=>!x.doneToday);
    return {
      items,
      count:items.length,
      maxRemaining:items.reduce((m,x)=>Math.max(m,x.remaining),0),
      pendingToday,
      todayCost:pendingToday.reduce((s,x)=>s+x.price,0),
      doneToday:items.length>0&&pendingToday.length===0
    };
  }
  function advanceClinicDay(e,profile,id){
    const old=profile.health174;
    const stateNow=activeClinicState(e,id);
    if(!stateNow.pendingToday.length)return {undo:()=>{},advanced:[],completed:[],totalCost:0};
    const advanced=[],completed=[];
    let totalCost=0;
    for(const item of stateNow.pendingToday){
      const t=service(item.id);if(!t)continue;
      clinicTreat(e,profile,item.id);
      totalCost+=item.price;
      const stillActive=Boolean(treatment(e,id,t));
      if(stillActive)advanced.push(item.label);
      else completed.push(item.label);
    }
    const nextQueue=(Array.isArray(profile.health174?.activeClinicQueue)?profile.health174.activeClinicQueue:[])
      .filter(sid=>{const t=service(sid);return t&&Boolean(treatment(e,id,t));});
    const prevCured=Number(profile.health174?.curedCount)||0;
    profile.health174={...profile.health174,activeClinicQueue:nextQueue,curedCount:prevCured+completed.length};
    return {undo:()=>{if(old===undefined)delete profile.health174;else profile.health174=old;},advanced,completed,totalCost};
  }
  const DAILY_REHAB_FEE=80;
  function dailyRehab(e,profile,partIds,today){
    if(!e||!profile)return {undo:()=>{},applied:[],totalCost:0,changes:[]};
    const old=profile.health174,raw=old&&typeof old==='object'&&!Array.isArray(old)?old:{};
    const partsObj=raw.parts&&typeof raw.parts==='object'&&!Array.isArray(raw.parts)?{...raw.parts}:{};
    const wanted=new Set(Array.isArray(partIds)?partIds:[]);
    const applied=[],changes=[];
    for(const [partId,label] of bodyParts){
      if(!wanted.has(partId))continue;
      const curVal=Object.hasOwn(partsObj,partId)?bound(partsObj[partId]):defaults;
      if(curVal<1||curVal>=100)continue;
      const nextVal=Math.min(100,curVal+25);
      partsObj[partId]=nextVal;
      applied.push(label||partId);
      changes.push({id:partId,label:label||partId,before:curVal,after:nextVal});
    }
    const dayVal=(today!==undefined&&today!==null)?today:(e?.state?.day??0);
    if(applied.length){
      profile.health174={...raw,parts:partsObj,lastClinicCareDay:dayVal};
    }
    return {
      undo:()=>{if(old===undefined)delete profile.health174;else profile.health174=old;},
      applied,
      totalCost:applied.length*DAILY_REHAB_FEE,
      changes
    };
  }
  const lastClinicCareDay=(e,id)=>stored(e,id)?.lastClinicCareDay;
  function sandboxRestoreAll(e,id){
    if(!e?.isSandbox?.())return {ok:false,msg:'仅测试沙盒模式可使用一键恢复。'};
    if(!e?.state||!id)return {ok:false,msg:'请先选择要恢复的当前主角。'};
    const profile=window.N2?.profile?.(id);
    if(!profile)return {ok:false,msg:'未找到主角档案。'};
    const prevHealth=profile.health174;
    const prevEnergy=profile.energy;
    const prevReserve=profile.staminaReserve347;
    const copies=window.FamilyLife?.roster?.(e)?.get(id)||
      (Array.isArray(e.state.members)?e.state.members.filter(m=>m?.id===id):[]);
    const prevPressure=copies.map(c=>[c,Object.hasOwn(c,'countyHouseholdPressure'),c.countyHouseholdPressure]);
    const clearedConditions=Object.keys(prevHealth?.conditions||{}).length;
    const clearedQueue=Array.isArray(prevHealth?.activeClinicQueue)?prevHealth.activeClinicQueue.length:0;

    const apply=()=>{
      const fullParts=Object.fromEntries(bodyParts.map(([k])=>[k,defaults]));
      const old=profile.health174&&typeof profile.health174==='object'&&!Array.isArray(profile.health174)?profile.health174:{};
      const nextHealth={
        ...old,
        overall:defaults,
        parts:{...fullParts},
        cleanliness:{overall:defaults,parts:{...fullParts}},
        conditions:{},
        activeClinicQueue:[]
      };
      profile.health174=nextHealth;
      if(window.N2?.setEnergy&&window.N2?.energyCap){
        window.N2.setEnergy(id,window.N2.energyCap(id));
      }
      for(const c of copies){
        if(c&&Object.hasOwn(c,'countyHouseholdPressure'))c.countyHouseholdPressure=false;
      }
      const bits=['全身健康与整洁已回满（100/100）','精力已回满'];
      if(clearedConditions>0||clearedQueue>0)bits.push(`已清除 ${clearedConditions} 项特殊状态`+(clearedQueue?`与 ${clearedQueue} 项疗程队列`:''));
      else bits.push('无残留特殊状态');
      return {ok:true,clearedConditions,clearedQueue,msg:bits.join('，')+'。'};
    };
    const restore=()=>{
      if(prevHealth===undefined)delete profile.health174;else profile.health174=prevHealth;
      if(prevEnergy===undefined)delete profile.energy;else profile.energy=prevEnergy;
      if(prevReserve===undefined)delete profile.staminaReserve347;else profile.staminaReserve347=prevReserve;
      for(const [c,had,val] of prevPressure){
        if(!c)continue;
        if(had)c.countyHouseholdPressure=val;else delete c.countyHouseholdPressure;
      }
    };
    const save=()=>typeof e.saveGame==='function'?e.saveGame()!==false:true;
    const out=apply();
    if(out.ok&&!save()){restore();return {ok:false,msg:'存档未成功，状态未修改。'};}
    return out;
  }

  const curedCount=(e,id)=>Number(stored(e,id)?.curedCount)||0;
  window.M3174ProfileHealth=Object.freeze({read,statuses,markup,pelvicScore,pelvicReason,pelvicInjury,repairPart,repairPelvic,partsForType,partLabels,charges,batch,applyBatch,applyWear,recoverDay,multiplier,describeWear,renderWearDetails,untreated,checkWear,lowWearList,preConfirm,confirmLowWearDialog,preview,cleanUp,freeBathUsed,applyStagePelvicInjury,addConditions,clinicTreatments,clinicTreat,clinicReason,clinicProgress,clinicConsult,curedCount,lastClinicCareDay,DAILY_REHAB_FEE,dailyRehab,submitClinicPlan,activeClinicState,advanceClinicDay,specialRepairReason,treatmentBlock,sandboxRestoreAll});
})();
