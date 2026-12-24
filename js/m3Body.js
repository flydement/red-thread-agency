'use strict';
(function(){
  const BASE=500, MAX=1000, EQUIPMENT_MAX=1000;
  const parts=Object.freeze([
    {id:'head',label:'头',x:15,y:10}, {id:'neck',label:'颈部',x:15,y:26},
    {id:'upper',label:'上身',x:85,y:15}, {id:'hands',label:'手',x:15,y:42},
    {id:'chest',label:'胸部',x:85,y:31}, {id:'belly',label:'肚子',x:85,y:47},
    {id:'waist',label:'腰部',x:15,y:58}, {id:'pelvis',label:'私密部位',x:85,y:61},
    {id:'hips',label:'臀部',x:85,y:76}, {id:'bottom',label:'下装',x:15,y:74}, {id:'legs',label:'腿',x:15,y:90}, {id:'feet',label:'脚',x:85,y:91}
  ].map(Object.freeze));
  const byId=new Map(parts.map(p=>[p.id,p]));
  const N=()=>window.N2,E=()=>window.GameEngine, I=()=>window.N2Items;
  const saved=(id,e=E())=>e?.state?.n2?.profiles?.['p:'+id]?.bodyCare;
  const bounded=v=>Number.isSafeInteger(v)?Math.min(MAX,Math.max(0,v)):BASE;
  const pointsFor=v=>Number.isSafeInteger(v)&&v>=0&&v<=MAX?v:null;
  const wearCount=v=>typeof v==='string'&&/^\d+$/.test(v)?BigInt(v):0n;
  const wear=(id,e=E())=>wearCount(e?.state?.m36Experience?.['p:'+id]?.bodyWear115);
  function foundation(id,e=E()){
    const data=saved(id,e), base=bounded(data?.baseScore??data?.score);
    const reduction=wear(id,e)-wearCount(data?.wearAtRestore115);
    return reduction<=0n?base:reduction>=BigInt(base)?0:base-Number(reduction);
  }
  const adultAvailable=(id,e=E())=>N()?.lookup(id)?.age>=18&&Boolean(window.HouseholdRelations?.adults(e));
  const storedSlots=(id,e=E())=>{
    const row=saved(id,e)?.equipped;
    const equipped=Object.fromEntries(parts.flatMap(({id:part})=>{
      const it=row?.[part];
      return it&&typeof it.id==='string'&&typeof it.name==='string'&&pointsFor(it.points)!==null?
        [[part,it]]:[];
    }));
    const old=equipped.pelvis;
    if(old&&window.M3Clothing?.oldSlotItem(old.id,old.name)){
      if(!equipped.hips)equipped.hips=old;
      delete equipped.pelvis;
    }
    return equipped;
  };
  const activeSlots=(equipped,id,e=E())=>Object.fromEntries(Object.entries(equipped).filter(([,it])=>!it.adultOnly||adultAvailable(id,e)));
  const slots=(id,e=E())=>Object.fromEntries(Object.entries(activeSlots(storedSlots(id,e),id,e)).map(([part,it])=>{
    const row=window.M3Clothing?.productArt(it.id,it.name);
    return [part,row?{...it,image:row.image||it.image,wearArt:row.wearArt,desc:row.desc}:it];
  }));
  const gearPoints=equipped=>Math.min(EQUIPMENT_MAX,Object.values(equipped).reduce((total,it)=>total+it.points,0));
  const effective=(base,equipped)=>base+gearPoints(equipped);
  const capacity=(id,e=E())=>MAX+gearPoints(slots(id,e));
  const score=(id,e=E())=>effective(foundation(id,e),slots(id,e));
  const statNames=Object.freeze({charm:'魅力',appeal:'性感',flirt:'风骚'});
  const cleanStats=stats=>Object.entries(statNames).flatMap(([key,label])=>{
    const points=stats?.[key];
    return Number.isSafeInteger(points)&&points>0?[{key,label,points}]:[];
  });
  // Preserve existing purchased equipment values; the expanded collection has
  // its own effective attribute ceiling, independent of unrelated equipment.
  const equipmentStat=(equipped,key)=>{
    if(!Object.hasOwn(statNames,key))return 0;
    const store=window.M3Clothing,ids=new Set((store?.workshopRows||[]).map(row=>row.id));
    let ordinary=0,collection=0;
    for(const item of Object.values(equipped)){
      const points=item.statEffects?.[key];
      if(!Number.isSafeInteger(points)||points<=0)continue;
      if(ids.has(item.id))collection+=points;else ordinary+=points;
    }
    return ordinary+Math.min(store?.workshopLimits?.[key]??100,collection);
  };
  const statBonus=(id,key,e=E())=>equipmentStat(slots(id,e),key);
  const describeStats=stats=>cleanStats(stats).map(v=>v.label+' +'+v.points).join(' · ');

  function benefits(id,e=E()){
    const bands=Math.max(0,Math.floor((score(id,e)-BASE)/100));
    return {overnight:50+bands*3,food:Math.floor(bands/2),work:bands,intimacy:bands};
  }
  function cost(id,raw,activity){
    const b=benefits(id);
    if(raw<=0||!['work','intimacy'].includes(activity))return raw;
    return Math.max(1,raw-b[activity]);
  }
  const history=id=>Array.isArray(saved(id)?.history)?saved(id).history.filter(r=>r&&byId.has(r.part)&&
    typeof r.item==='string'&&Number.isSafeInteger(r.day)&&Number.isSafeInteger(r.gain)&&
    (r.gain>0||r.type==='equipment'||r.type==='service')).slice(0,100).map(r=>
      r.part==='pelvis'&&r.type==='equipment'&&window.M3Clothing?.oldSlotItem(r.itemId,r.item)?{...r,part:'hips'}:r):[];
  const items=(id,part)=>I().getOwnedItems(id).filter(d=>Object.hasOwn(d.bodyEffects||{},part)&&(!d.adultOnly||adultAvailable(id))).map(d=>
    ({...d,points:d.bodyEffects[part],stock:d.count}));
  const icon=(it,esc,eager=false)=>it?.image?
    `<img src="${esc(it.image)}" alt="" loading="${eager?'eager':'lazy'}">`:
    `<span aria-hidden="true">${esc(it?.icon||'🎒')}</span>`;
  const signed=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'±0';
  const markers={head:[47,12],neck:[46,20],upper:[60,26],hands:[33,49],chest:[50,31],belly:[50,43],waist:[45,49],pelvis:[50,62],hips:[58,53],bottom:[55,60],legs:[46,70],feet:[56,89]};
  function use(id,partId,itemId,{replace=null}={}){
    const a=N().actor(),part=byId.get(partId),it=I().getItem(itemId);
    const fail=msg=>({ok:false,msg});
    if(!a||a.id!==id||a.age<18||!N().playable(a))return fail('请在成年主角本人的外观页使用道具。');
    if(!part||!Object.hasOwn(it?.bodyEffects||{},partId))return fail('这个道具不能用于该部位。');
    if(it.adultOnly&&!adultAvailable(id))return fail('请先开启成人剧情。');
    const equipped=storedSlots(id),prior=equipped[partId];
    if(it.type==='equipment'&&prior?.adultOnly&&!adultAvailable(id))return fail('该槽有暂停生效的装备；如需替换，请先开启成人剧情。');
    const isGear=it.type==='equipment',before=score(id);
    let base=foundation(id),gain;
    if(isGear){
      if(prior?.id===it.id)return fail('这个部位已经佩戴同款装备。');
      if((prior?.id??null)!==replace)return fail('请先确认替换原装备；原装备不会退回。');
      equipped[partId]={id:it.id,name:it.name,icon:it.icon,image:it.image,wearArt:it.wearArt,adultOnly:it.adultOnly,statEffects:it.statEffects,desc:it.desc,points:it.bodyEffects[partId]};
      gain=effective(base,activeSlots(equipped,id))-before;
    }else{
      gain=Math.min(MAX-base,it.bodyEffects[partId]);
      if(!gain)return fail('基础身体值已满，不会消耗道具。');
      base+=gain;
    }
    const profile=N().profile(id),priorBody=profile.bodyCare,priorBag=profile.items?{...profile.items}:undefined;
    const rows=history(id),stock=I().removeItem(itemId,1,id,{save:false});
    if(!stock.ok)return fail(stock.msg||'持有数量不足。');
    const record={part:partId,itemId:it.id,item:it.name,icon:it.icon,image:it.image,desc:it.desc,type:it.type,adultOnly:it.adultOnly,day:E().state.day,gain,statEffects:it.statEffects};
    if(isGear&&prior)record.replaced=prior.name;
    profile.bodyCare={baseScore:base,wearAtRestore115:wear(id).toString(),equipped,history:[record,...rows].slice(0,100)};
    try{if(N().save()===false)throw Error('save');}catch{
      if(priorBody===undefined)delete profile.bodyCare;else profile.bodyCare=priorBody;
      if(priorBag===undefined)delete profile.items;else profile.items=priorBag;
      return fail('存档未成功，装备和背包均未变动。');
    }
    return {ok:true,msg:isGear?
      (prior?'已替换「'+prior.name+'」为':'已装备')+'「'+it.name+'」，身体值 '+signed(gain)+'。':
      '已用于'+part.label+'：'+it.name+'，身体值 +'+gain+'。'};
  }
  function recordService(id,row,gain,stats){
    const body=N().profile(id),rows=history(id),equipped=storedSlots(id);
    const record={type:'service',part:row.part,item:row.name,desc:row.desc,icon:row.icon,day:E().state.day,gain,
      provider:'美容医院',stats:stats.map(({label,gain})=>({label,gain}))};
    body.bodyCare={baseScore:bounded(foundation(id)+gain),wearAtRestore115:wear(id).toString(),equipped,history:[record,...rows].slice(0,100)};
  }
  // The portrait assets are aligned on the same 300×390 stage as the original gear.
  // Each attachment point is calibrated separately so replacing the model cannot move saved gear.
  const studio = Object.freeze({
    female:{head:[151,23,.70,.81],neck:[152,91,.88,.92],upper:[152,86,.89,1.08],hands:[107,188,.78,.88],chest:[152,112,.97,1],belly:[151,153,.95,.91],waist:[151,160,.95,.90],hips:[151,193,.98,.92],bottom:[151,200,1.02,.94],pelvis:[151,208,1,.97],legs:[150,208,1.10,1.07],feet:[149,345,1.12,.85]},
    male:{head:[151,24,.72,.84],neck:[151,94,.90,.95],upper:[150,90,.94,1.09],hands:[103,190,.84,.90],chest:[151,116,1.02,1],belly:[151,157,1,.93],waist:[150,163,.98,.91],hips:[150,197,.99,.94],bottom:[150,201,1.03,1],pelvis:[150,211,1,1],legs:[150,210,1.12,1.07],feet:[150,345,1.15,.86]},
  });
  const wearOrigin = Object.freeze({
    head:[150,34],neck:[150,92],upper:[150,90],hands:[99,185],chest:[150,108],belly:[150,166],waist:[150,167],
    hips:[150,200],bottom:[150,200],pelvis:[150,221],legs:[150,218],feet:[150,341]
  });
  const bodyLeader = Object.freeze({
    head:[78,39,118,39,132,58], neck:[78,101,105,101,138,79], upper:[222,59,199,59,179,97],
    hands:[78,164,85,164,98,191], chest:[222,121,203,121,150,122], belly:[222,183,192,183,150,167],
    waist:[78,226,108,226,135,180], pelvis:[222,238,197,238,150,221], hips:[222,296,197,296,177,211], bottom:[78,289,108,289,125,232],
    legs:[78,351,108,351,138,274], feet:[222,347,195,347,168,347]
  });
  const place=(fit,part,x,y)=>{
    const [ox,oy]=wearOrigin[part],[ax,ay,sx,sy]=fit[part];
    return [Math.round(ax+(x-ox)*sx),Math.round(ay+(y-oy)*sy)];
  };
  const leaderPoints=fit=>Object.entries(bodyLeader).map(([part,[x,y,ex,ey,tx,ty]])=>[
    part,x,y,ex,ey,...(fit?place(fit,part,tx,ty):[tx,ty])
  ]);
  function shape(a,equipped,esc){
    const female=a.gender==='F',model=female?'female':'male';
    const fit=Number(a.age)>=18?studio[model]:null;
    const leaders=leaderPoints(fit);
    // Neutral illustration for age-safe fallback or a missing studio asset.
    const silhouette=female?
      'M141 70 Q143 84 134 87 L122 92 Q109 98 105 114 L94 170 89 185 Q86 193 91 200 Q98 205 105 199 L112 183 123 137 Q127 137 128 147 Q132 159 128 172 Q117 195 120 216 L125 251 129 284 130 326 Q129 335 119 343 Q114 353 126 355 Q142 356 145 345 L145 310 149 254 Q150 243 151 254 L155 310 155 345 Q158 356 174 355 Q186 353 181 343 Q171 335 170 326 L171 284 175 251 180 216 Q183 195 172 172 Q168 159 172 147 Q173 137 177 137 L188 183 195 199 Q202 205 209 200 Q214 193 211 185 L206 170 195 114 Q191 98 178 92 L166 87 Q157 84 159 70 Z':
      'M140 70 Q141 84 132 86 L111 92 Q98 96 96 116 L90 170 86 186 Q83 195 90 201 Q97 204 104 199 L111 183 122 127 Q125 128 125 142 L127 174 Q122 192 123 217 L126 259 129 292 130 325 Q129 335 118 343 Q112 351 123 355 L138 355 Q145 354 146 343 L148 281 149 253 Q150 245 151 253 L152 281 154 343 Q155 354 162 355 L177 355 Q188 351 182 343 Q171 335 170 325 L171 292 174 259 177 217 Q178 192 173 174 L175 142 Q175 128 178 127 L189 183 196 199 Q203 204 210 201 Q217 195 214 186 L210 170 204 116 Q202 96 189 92 L168 86 Q159 84 160 70 Z';
    const backHair=female?
      '<path data-m312-hair-back d="M152 23Q176 24 176 53Q175 79 190 92Q181 103 164 92Q156 87 156 74L145 73Q139 91 124 95Q113 98 108 89Q123 74 123 50Q124 25 152 23Z" fill="#554b49"/>':'';
    const hair=female?'M127 54Q119 30 139 24Q164 16 174 36Q178 48 171 61L166 48Q151 46 141 33Q133 41 131 54L129 65Z':
      'M130 53Q122 33 139 26Q159 20 170 30Q176 41 170 57L166 47Q155 44 147 38Q141 44 132 45L132 58Z';
    return `<svg class="m310-figure" data-m312-model="${model}" viewBox="0 0 300 390" role="img"
      aria-label="${female?'女':'男'}性全身换装模特" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="m312Ceramic" x1="0%" x2="100%" y1="0%" y2="62%">
        <stop stop-color="#f0e2c8"/><stop offset=".65" stop-color="#dec9a7"/><stop offset="1" stop-color="#c6af8c"/>
      </linearGradient></defs>
      <rect x="87" y="13" width="126" height="354" rx="62" fill="#e9e6d7"/>
      ${fit?'<ellipse cx="150" cy="357" rx="38" ry="4" fill="#554b41" opacity=".10"/>':''}
      <g data-m368-fallback ${fit?'style="display:none"':''}>
      <path d="M150 10v358 M94 54h112 M94 111h112 M94 167h112 M94 223h112 M94 279h112 M94 335h112"
        stroke="#c4c1b2" opacity=".55" stroke-dasharray="3 6"/>
      <ellipse cx="150" cy="357" rx="48" ry="8" fill="#555348" opacity=".19"/>
      ${backHair}
      <path data-m312-contour d="${silhouette}" fill="url(#m312Ceramic)" stroke="#a58e70" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="${female?'M130 53 Q130 32 150 31 Q169 32 170 53 Q168 73 150 79 Q133 74 130 53Z':
        'M131 52 Q132 32 150 31 Q168 32 170 52 L167 66 Q163 77 150 80 Q137 77 133 66Z'}"
        fill="url(#m312Ceramic)" stroke="#a58e70" stroke-width="1.5"/>
      <path data-m312-hair d="${hair}" fill="#554b49"/>
      </g>
      ${fit?`<image data-m368-model-art="${model}" data-m368-base="opaque" x="0" y="0" width="300" height="390"
        href="assets/portraits/studio-models/m368-${model}.webp?v=368" onerror="this.style.display='none';this.previousElementSibling.style.display='';this.parentNode.querySelectorAll('[data-m314-wear]').forEach(img=>img.removeAttribute('transform'))"/>`:''}
      ${['legs','hips','pelvis','chest','feet','bottom','upper','waist','belly','hands','neck','head'].map(part=>{
        const it=equipped[part];
        if(!it?.wearArt)return '';
        const [ox,oy]=wearOrigin[part], f=fit?.[part];
        const matrix=f?` transform="matrix(${f[2]} 0 0 ${f[3]} ${(f[0]-ox*f[2]).toFixed(2)} ${(f[1]-oy*f[3]).toFixed(2)})"`:'';
        return `<image data-m314-wear="${part}" x="0" y="0" width="300" height="390" href="${esc(it.wearArt)}"${matrix}/>`;
      }).join('')}
      <g stroke="#777e70" stroke-width="1.2" fill="none" opacity=".82" aria-hidden="true">
        ${leaders.map(([part,x,y,ex,ey,tx,ty])=>`<path d="M${x} ${y} L${ex} ${ey} L${tx} ${ty}"/>`).join('')}
      </g><g fill="#faf5e5" stroke="#5d6d60" stroke-width="1.6" aria-hidden="true">
        ${leaders.map(([part,,,,,tx,ty])=>`<circle data-m368-marker="${part}" cx="${tx}" cy="${ty}" r="3.6"/>`).join('')}
      </g></svg>`;
  }
  function preview(id,row,esc){
    const a=N()?.actor(),part=byId.get(row?.part);
    if(!a||a.id!==id||!part||(row.adultOnly&&!adultAvailable(id)))return null;
    const before=score(id),base=foundation(id),equipped=slots(id),beforeCapacity=MAX+gearPoints(equipped),prior=storedSlots(id)[part.id];
    if(row.type!=='equipment')return {before,after:effective(Math.min(MAX,base+row.points),equipped),beforeCapacity,afterCapacity:beforeCapacity,part:part.label};
    if(prior?.adultOnly&&!adultAvailable(id))return {before,after:before,beforeCapacity,afterCapacity:beforeCapacity,part:part.label,paused:true};
    const next={...equipped,[part.id]:row};
    const statChanges=Object.entries(statNames).flatMap(([key,label])=>{
      const delta=equipmentStat(next,key)-equipmentStat(equipped,key);
      return delta?[label+' '+signed(delta)]:[];
    });
    return {before,after:effective(base,next),beforeCapacity,afterCapacity:MAX+gearPoints(next),part:part.label,current:prior?.name,same:prior?.id===row.id,statChanges,
      art:row.wearArt?shape(a,next,esc):''};
  }
  function open(ui,{selected='head',onBack,backLabel='返回我的档案',notice='',focus=false,pending=null,historyFocus=false,partFocus=false,onShop=null}={}){
    const a=N().actor();if(!a||!N().playable(a))return;
    const part=byId.get(selected)||parts[0],s=score(a.id),b=benefits(a.id),rows=history(a.id).filter(r=>!r.adultOnly||adultAvailable(a.id)),esc=ui.escapeAttr;
    const equipped=slots(a.id),current=equipped[part.id],choices=items(a.id,part.id),cap=MAX+gearPoints(equipped);
    const paused=storedSlots(a.id)[part.id]?.adultOnly&&!adultAvailable(a.id);
    const replacement=current&&choices.find(x=>pending?.id===x.id&&pending.old===current.id);
    const log=r=>{
      const art=window.M3Clothing?.productArt(r.itemId,r.item,r.part);
      if(art)r={...r,image:art.image||r.image,desc:art.desc};
      return `<li><span class="m311-record"><i class="m311-icon">${icon(r,esc)}</i><span>
      <strong>${esc(byId.get(r.part).label)} · ${esc(r.item)}</strong>${r.desc?`<small>${esc(r.desc)}</small>`:''}
      ${describeStats(r.statEffects)?`<small>装备加成：${describeStats(r.statEffects)}</small>`:''}
      ${r.replaced?`<small>已替换 ${esc(r.replaced)}</small>`:''}</span></span>
      <small>第 ${r.day} 天 · ${r.type==='service'?'美容医院':r.type==='equipment'?'装备':'消耗'} · 身体值 ${signed(r.gain)}${r.type==='service'&&Array.isArray(r.stats)?r.stats.filter(s=>s&&typeof s.label==='string'&&Number.isSafeInteger(s.gain)&&s.gain>0).map(s=>' · '+esc(s.label)+' '+signed(s.gain)).join(''):''}</small></li>`;
    };
    const effects=[
      ['过夜恢复','+'+b.overnight+' 精力'],['用餐额外恢复','+'+b.food+' 精力'],
      ['兼职消耗','最多省 '+b.work+' 精力'],['自愿亲密活动','最多省 '+b.intimacy+' 精力']
    ];
    ui.openModal(`<section class="m310-body" id="m310Body">
      <header class="m310-head"><span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(a,{mode:'avatar',decorative:true})}</span>
        <div><p>个人档案 · ${esc(a.name)}</p><h2 class="section-heading">我的外观</h2></div>
        <button type="button" class="btn-subtle" id="m310Close">关闭</button></header>
      <div class="m310-score"><div><strong>身体值</strong><b id="m310Score">${s} / ${cap}</b></div>
        <meter min="0" max="${cap}" value="${s}" aria-label="当前身体值">${s} / ${cap}</meter>
        <small>基础 ${foundation(a.id)} / ${MAX} · 装备附加 +${gearPoints(equipped)} / ${EQUIPMENT_MAX}</small></div>
      <div class="m310-layout"><div class="m310-map" aria-label="全身示意图与部位">
        ${shape(a,equipped,esc)}${Object.entries(equipped).filter(([,it])=>!it.wearArt).map(([id,it])=>`<button type="button" class="m311-equipped-point"
          data-m310-part="${id}" data-m311-equipped="${id}" style="--mx:${markers[id][0]}%;--my:${markers[id][1]}%"
          aria-label="${esc(byId.get(id).label+'装备：'+it.name)}" title="${esc(it.name)}">${icon(it,esc,true)}</button>`).join('')}
        ${parts.map(p=>{
          const it=equipped[p.id];
          return `<button type="button" class="m310-part" data-m310-part="${p.id}"
          ${it?`data-m329-wearing="${p.id}" aria-label="${esc(p.label+'，已装备 '+it.name)}" title="${esc(it.name)}"`:''}
          style="--mx:${p.x}%;--my:${p.y}%" aria-pressed="${part.id===p.id}">${p.label}</button>`;
        }).join('')}
        </div><section class="m310-side">
          <div class="m310-part-box"><h3 id="m310PartHeading" tabindex="-1">${part.label} · 已拥有道具</h3>
          ${paused?'<p class="item-desc">该部位的成人装备已暂停生效；再次开启成人剧情后恢复。</p>':''}
          ${current?`<p class="m311-worn" id="m311Worn"><i class="m311-icon">${icon(current,esc,true)}</i><span>当前装备：<strong>${esc(current.name)}</strong><small>身体值加成 +${current.points}${describeStats(current.statEffects)?' · '+describeStats(current.statEffects):''} · 替换后不退回${current.desc?' · '+esc(current.desc):''}</small></span></p>`:''}
          ${replacement?`<div class="m311-replace" role="group" aria-label="确认替换"><p>将「${esc(current.name)}」替换为「${esc(replacement.name)}」？旧装备会消失。</p>
             <button type="button" class="btn-subtle" id="m311Cancel">取消</button>
             <button type="button" class="btn-primary" id="m311Confirm">确认替换</button></div>`:''}
          ${choices.length?`<ul class="m310-items">${choices.map((d,i)=>`<li><div class="m311-record"><i class="m311-icon">${icon(d,esc)}</i><span><strong>${esc(d.name)}</strong>
            <small>${d.type==='equipment'?'装备':'消耗'} · 身体值 +${d.points} · 持有 ${d.stock}${describeStats(d.statEffects)?' · '+describeStats(d.statEffects):''}</small>
            ${d.desc?`<small>${esc(d.desc)}</small>`:''}</span></div>
            <button class="btn-subtle" type="button" data-m310-item="${i}" ${(d.type==='equipment'&&paused)||(d.type!=='equipment'&&foundation(a.id)===MAX)||current?.id===d.id?'disabled':''}>${d.type==='equipment'?(current?'替换':'装备'):'使用'}</button></li>`).join('')}</ul>`:
            (current?'':'<p>还没有持有这个部位的道具。</p>')}
          ${!choices.length?'<button type="button" class="btn-subtle" id="m321GoShop">去服装店看看</button>':''}
          <p class="item-desc" id="m310Feedback" role="status">${esc(notice)}</p></div>
          <div class="m310-effects"><h3>当前身体值效果</h3><p class="item-desc">当前装备另加：魅力 +${statBonus(a.id,'charm')} · 性感 +${statBonus(a.id,'appeal')} · 风骚 +${statBonus(a.id,'flirt')}。与基础值分开。</p><dl>${effects.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
            <details><summary>查看成长规则</summary><p>默认 500。基础上限 1,000。道具补基础值；装备同时提高当前总值和总上限，合计最多附加 1,000。实际完成的分类扣基础值：轻量类 −1，其余普通类 −2，特殊类 −3；未登记分类按 −1 结算。装备不损耗。超过 500 后，每满 100 点，过夜多恢复 3 点精力，指定兼职和自愿亲密活动少消耗 1 点（至少消耗 1 点）；每满 200 点，用餐额外恢复 1 点。不改变亲密意愿、成功率或生育规则；已耗尽或濒死仍需去诊所。</p></details>
          </div></section></div>
      <section class="m310-history"><h3 id="m313History" tabindex="-1">道具历史</h3>${rows.length?`<ol>${rows.slice(0,5).map(log).join('')}</ol>
        ${rows.length>5?`<details><summary>更早记录（${rows.length-5} 条）</summary><ol start="6">${rows.slice(5).map(log).join('')}</ol></details>`:''}`:'<p>还没有使用记录。</p>'}</section>
      <button type="button" class="btn-subtle" id="m310Back">${esc(backLabel)}</button></section>`,'m310-modal');
    const root=document.getElementById('m310Body');
    root.querySelector('#m310Close').onclick=()=>ui.closeModal();
    root.querySelector('#m310Back').onclick=()=>onBack?onBack():N().openOwnProfile(ui);
    const redraw=(p,notice,next=null)=>{if(root.isConnected&&N().actor()?.id===a.id)open(ui,{selected:p,onBack,backLabel,notice,focus:true,pending:next,onShop});};
    const apply=(it,replace=null)=>{
      const result=use(a.id,part.id,it.id,{replace});
      if(result.ok)ui.renderAll?.();
      redraw(part.id,result.msg);
    };
    root.querySelector('#m321GoShop')?.addEventListener('click',()=>onShop?onShop(part.id):window.N2Street?.openShop(ui,'clothing',{clothingPart:part.id,onProfileBack:()=>{if(N().actor()?.id===a.id)N().openOwnProfile(ui);},onBodyBack:picked=>open(ui,{selected:picked||part.id,partFocus:Boolean(picked),onBack,backLabel})}));
    root.querySelector('#m311Cancel')?.addEventListener('click',()=>redraw(part.id,''));
    root.querySelector('#m311Confirm')?.addEventListener('click',ev=>{
      if(!root.isConnected||N().actor()?.id!==a.id||ev.target.disabled)return;
      ev.target.disabled=true;apply(replacement,pending.old);
    });
    root.querySelectorAll('[data-m310-part]').forEach(btn=>btn.onclick=()=>{
      redraw(btn.dataset.m310Part,'');
      if(btn.hasAttribute('data-m329-wearing')||btn.hasAttribute('data-m311-equipped')){
        const panel=document.querySelector('#m310PartHeading');
        panel?.scrollIntoView({block:'nearest'});
        panel?.focus({preventScroll:true});
      }
    });
    root.querySelectorAll('[data-m310-item]').forEach(btn=>btn.onclick=()=>{
      if(!root.isConnected||N().actor()?.id!==a.id||btn.disabled)return;
      btn.disabled=true;
      const it=choices[btn.dataset.m310Item];
      if(it.type==='equipment'&&current)return redraw(part.id,'',{id:it.id,old:current.id});
      apply(it);
    });
    if(partFocus){
      const heading=root.querySelector('#m310PartHeading');
      heading?.scrollIntoView({block:'nearest'});
      heading?.focus({preventScroll:true});
    }else if(historyFocus)root.querySelector('#m313History')?.focus();
    else if(focus)(root.querySelector('#m311Confirm')||root.querySelector('[aria-pressed="true"]'))?.focus({preventScroll:true});
  }
  window.M3Body=Object.freeze({score,capacity,foundation,benefits,cost,history,use,open,parts,slots,recordService,statBonus,describeStats,preview,MAX,EQUIPMENT_MAX});
})();
