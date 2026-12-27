'use strict';
(()=>{
  const types=Object.freeze({
    hand:'手交',oral:'口交',chest:'胸推',foot:'足交',vaginal:'阴交',anal:'肛交',sm:'SM',exposure:'露出'
  });
  const stageDetails=Object.freeze({
    anal_milk:'肛门喷奶',anal_ham:'肛塞火腿',anal_dog_prop:'犬茎入肛'
  });
  const stageDescriptions=Object.freeze({
    anal_milk:'白色舞台特效主题，只作为节目与夜场分类标签。',
    anal_ham:'仿食品造型的舞台道具主题，不使用真实食物。',
    anal_dog_prop:'仅指动物造型模型道具，不涉及真实动物。'
  });
  const future=Object.freeze({
    fist:'拳交',dog:'犬交（模型道具）',horse:'马交（模型道具）',servitude:'性奴（自愿角色扮演）',urine:'饮尿',swallow:'吞精',
    scope:'内窥',wax:'滴蜡',props:'道具',intoxication:'灌醉（清醒后确认）'
  });
  const keys=Object.keys(types),rangeKeys=[...keys,...Object.keys(future)];
  const preferenceLabels={...types,...future};
  const range={...preferenceLabels,...stageDetails};
  const supportedExtra=['fist','urine','swallow','scope','wax','props','servitude','dog','horse','intoxication'];
  const supportedKeys=[...keys,...supportedExtra],stageKeys=Object.keys(stageDetails);
  const southeast=new Set(['马来西亚','新加坡','泰国','越南','印度尼西亚','印尼','菲律宾','缅甸','柬埔寨','老挝','文莱','东帝汶']);
  const standard=['hand','oral','chest','foot','vaginal'];
  const demographics={local:'国人',black:'黑人',white:'白人',sea:'东南亚人',japan:'日本人',korea:'韩国人',india:'印度人',other:'其他已登记背景'};
  const presets={fifty:keys,contest:['vaginal']};
  const sources={spouse:'夫妻',dating:'情侣',outside:'第三者',anonymous:'匿名者',companion:'私密伴侣',neighbor:'友邻',
    booking:'街景私密预约',street:'其他街景活动（多人夜场等）',club:'夜店·散场再约',hotel:'酒店入住',canary:'美丽金丝雀',contest:'百人大赛',pawn:'当铺互动',fifty:'五十度灰',
    feast:'人体盛宴',industrial:'工厂表演互动',bath_cafe:'二楼小馆',bath_scrub:'澡堂 · 搓澡师傅',old_town_shen:'古城老街 · 沈老',park_stage:'公园小剧场',old_town_heritage:'古城故事汇',free:'自由之夜',desk:'安排台',unrecorded:'历史来源未记录',other:'其他'};
  const n=v=>typeof v==='bigint'&&v>=0n?v:typeof v==='string'&&/^\d+$/.test(v)?BigInt(v):
    Number.isSafeInteger(v)&&v>=0?BigInt(v):0n;
  const min=(a,b)=>a<b?a:b;
  const minus=(a,b)=>a>b?a-b:0n;
  const key=id=>'p:'+id;
  const tally=(o,k,i=1n)=>{o[k]=(n(o[k])+i).toString();};
  const row=(e,id)=>e.state.m36Experience?.[key(id)];
  const profile=(e,id)=>e.state.n2?.profiles?.[key(id)];
  const adult=p=>typeof p?.id==='string'&&p.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&
    !['archived','dead','deceased','ordained','arrested'].includes(p.status);
  const clubRange=(e,a,b)=>supportedKeys.filter(k=>selected(e,a.id).includes(k)&&selected(e,b.id).includes(k)&&
    canApply(a,b,k)&&!typeBlock(e,[a,b],k));
  const selected=(e,id)=>Array.isArray(row(e,id)?.accepted386)?row(e,id).accepted386:standard;
  const livePlans=new WeakMap();
  const identity=people=>JSON.stringify(people.map(p=>p.id).sort());
  function commonTypes(e,people){
    if(!Array.isArray(people)||people.length<2||!people.every(adult)||new Set(people.map(p=>p.id)).size!==people.length)return [];
    // The saved range governs automatic choices only. Explicit, confirmed scene picks are independent.
    return supportedKeys.slice();
  }
  const canApply=(a,b,k)=>k!=='vaginal'||a?.gender==='F'||b?.gender==='F';
  const defaultPair=(e,a,b)=>canApply(a,b,'vaginal')&&selected(e,a.id).includes('vaginal')&&selected(e,b.id).includes('vaginal');
  const pelvicReason=(e,people)=>window.M3174ProfileHealth?.pelvicReason(e,people)||'';
  const partLabels=k=>window.M3174ProfileHealth?.partLabels(k)||[];
  const partSuffix=k=>{const parts=partLabels(k);return parts.length?' · '+html(parts.join('、')):'';};
  const usesPelvis=k=>k==='vaginal'||Boolean(window.M3174ProfileHealth?.partsForType(k).includes('pelvis'));
  const typeBlock=(e,people,k)=>usesPelvis(k)?pelvicReason(e,people):'';
  const mandatoryPelvic=new Set(['fifty','contest','feast','pawn']);
  function healthBlock(e,people,{types,activity,force=false,clubActCounts,confirmLow=false,automatic=false,occurrences=1,perPeerOccurrences=occurrences}={}){
    if(!Array.isArray(people)||!people.length||!people.every(adult))return '';
    const pelvic=pelvicReason(e,people),plan=livePlans.get(e);
    const manual=types??(clubActCounts?Object.keys(clubActCounts).filter(key=>clubActCounts[key]>0):
      plan?.key===identity(people)?plan.types:undefined);
    const defaultPelvic=!manual?.length&&!(manual&&['club','industrial','bath_cafe','bath_scrub','old_town_shen','park_stage','old_town_heritage'].includes(activity))&&people.some((a,i)=>
      people.slice(i+1).some(b=>defaultPair(e,a,b)&&pelvicReason(e,[a,b])));
    if(pelvic&&(force||mandatoryPelvic.has(activity)||manual?.some(usesPelvis)||defaultPelvic))return pelvic;
    const treatment=window.M3174ProfileHealth?.treatmentBlock(e,people,manual?.length?manual:
      force||mandatoryPelvic.has(activity)||!manual&&people.some((a,i)=>people.slice(i+1).some(b=>defaultPair(e,a,b)))?['vaginal']:[]);
    if(treatment)return treatment;
    // Batch stages preflight their exact combined plan, never interrupt after earlier participants were charged.
    if(['industrial','club','bath_cafe','bath_scrub','old_town_shen','park_stage','old_town_heritage'].includes(activity))return '';
    if(!Number.isSafeInteger(occurrences)||occurrences<1||occurrences>100)return '';
    const health=window.M3174ProfileHealth;
    if(!health)return '';
    const resolved=()=>settled(e,people,occurrences,perPeerOccurrences,activity,[],clubActCounts);
    const details=Array.isArray(types)?withTypes(e,people,types,resolved):resolved();
    return health.checkWear(e,people.map(p=>health.preview(e,p,deltaTypes(e,p.id,details.get(p.id)),occurrences,false,people)),{confirmLow,automatic});
  }
  function deltaTypes(e,id,details){
    const old=row(e,id)?.details386?.acts||{};
    return Object.fromEntries(Object.entries(details?.acts||{}).flatMap(([key,v])=>{
      const diff=minus(n(v),n(old[key]));
      return diff?[ [key,Number(min(diff,10000n))] ]:[];
    }));
  }
  const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shortCategoryLabel=label=>label.replace(/（[^（）]*）$/, '');
  function activityMarkup(e,people,{soberByFlow=false}={}){
    if(!window.M3Experience?.enabled(e))return '';
    const base=commonTypes(e,people);
    const blockedByCategory=new Map(base.map(k=>[k,window.M3174ProfileHealth?.treatmentBlock(e,people,[k])||typeBlock(e,people,k)]));
    const list=base.filter(k=>!blockedByCategory.get(k));
    const allowed=new Set(list);
    const pairs=base.length?people.flatMap((a,i)=>people.slice(i+1).map(b=>[a,b])):[];
    const blockedDefault=blockedByCategory.get('vaginal');
    const matching=pairs.filter(([a,b])=>defaultPair(e,a,b)).length;
    const defaultNote=blockedDefault&&pairs.length?blockedDefault+(list.length?'请选择仍可进行的项目。':'当前没有可选项目。'):!pairs.length?'选齐参与者后显示默认分类。':
      matching===pairs.length?(pairs.length===1?'不勾选时，确认完成后默认记 1 次阴交。':'不勾选时，每对符合条件的参与者默认记 1 次阴交。'):
      matching?'不勾选时，仅符合适用条件且双方接受的组合计入阴交。':
      pairs.some(([a,b])=>canApply(a,b,'vaginal'))?'不勾选时不计阴交：双方的长期接受范围未同时包含该分类。':
      '不勾选时不计阴交：该分类不适用于本组参与者。';
    const snapshot=html(JSON.stringify(people.filter(p=>p?.id).map(p=>[p.id,p.name])));
    const tiles=(title,items)=>'<section class="m3104-category-group"><h4>'+title+'</h4><div class="m3104-category-grid">'+items.map(k=>{
      const blocked=blockedByCategory.get(k);
      const unlocked=allowed.has(k)&&!blocked,supported=supportedKeys.includes(k);
      const cause=blocked||(!supported?'暂不可用':'尚未选齐参加者');
      return '<label class="m3104-category-card"><input type="checkbox" data-m398-type value="'+k+'" '+(unlocked?'':'disabled')+
        '><span>'+html(shortCategoryLabel(range[k]))+
        (partLabels(k).length?'<small data-m3187-type-parts>'+html(partLabels(k).join('、'))+'</small>':'')+
        (unlocked?'':'<small>'+html(cause)+'</small>')+'</span></label>';
    }).join('')+'</div></section>';
    let savedLast=[];
    try{const raw=JSON.parse(localStorage.getItem('a5.m398.lastTypes')||'[]');if(Array.isArray(raw))savedLast=raw.filter(k=>allowed.has(k));}catch{}
    return '<details data-m398-activity data-wear-people="'+snapshot+'" class="m386-subfold m3104-activity"><summary>本次活动分类 <span>可选 '+list.length+' 项</span></summary>'+
      '<div class="m386-fold-content"><p class="m386-caption">'+html(defaultNote)+' 本次勾选不改长期设置；手选项目按本场景规则结算，不适用的不计。</p>'+
      '<div class="m3104-category-actions"><button type="button" class="btn-subtle" data-m398-gentle '+(list.some(k=>standard.includes(k))?'':'disabled')+
      '>常用温和</button><button type="button" class="btn-subtle" data-m398-last '+(savedLast.length?'':'disabled')+
      '>沿用上次</button><button type="button" class="btn-subtle" data-m398-all '+(list.length?'':'disabled')+
      '>全选可用项</button><button type="button" class="btn-subtle" data-m398-none '+(list.length?'':'disabled')+
      '>清空</button><span data-m3104-type-count role="status">已选 0 项</span></div>'+
      tiles('普通分类',keys)+tiles('特殊分类',supportedExtra)+
      '<div class="m32189-wear-wrap" data-m3211-selection-wear hidden></div>' +
      (!soberByFlow&&list.includes('intoxication')?'<fieldset data-m398-sobriety hidden><legend>此剧情标签仅限清醒后</legend>'+
        people.map(p=>'<label class="county-opt"><input type="checkbox" data-m398-sober> '+html(p.name)+' 已清醒并同意记录本项</label>').join('')+
        '<p class="m386-caption">未逐人确认时，本项不计入。</p></fieldset>':'')+'</div></details>'+descriptionsMarkup();
  }
  const activitySelection=root=>[...(root?.querySelectorAll('[data-m398-type]:checked:not(:disabled)')||[])].map(box=>box.value);
  function bindActivity(root,onChange=()=>{}){
    const panel=root?.querySelector('[data-m398-activity]');
    if(!panel||panel.dataset.bound398)return;
    panel.dataset.bound398='yes';
    const sobriety=panel.querySelector('[data-m398-sobriety]'),summary=panel.querySelector('[data-m3211-selection-wear]');
    let people=[];
    try{people=JSON.parse(panel.dataset.wearPeople||'[]').map(([id,name])=>({id,name}));}catch{}
    const showWear=()=>{
      if(!summary)return;
      const health=window.M3174ProfileHealth,e=window.GameEngine,keys=activitySelection(panel);
      if(!keys.length||!health||!e||!people.length){
        summary.hidden=true;summary.innerHTML='';return;
      }
      const wasOpen=Boolean(summary.querySelector('details.m32189-wear-fold[open]'));
      const openPeople=new Set([...summary.querySelectorAll('details.m321811-wear-person[open]')].map(d=>d.dataset.personId));
      const counts=Object.fromEntries(keys.map(k=>[k,1]));
      const plans=people.map(p=>health.preview(e,p,counts,keys.length,false,people));
      const groups=[];
      let hasLow=false;
      for(const [person,loss] of plans){
        if(!person||!loss)continue;
        const state=health.read?.(e,person.id);
        if(!state)continue;
        const rows=[];
        let low=false;
        for(const [id,label,value,clean,cost] of [['overall','个人',state.overall,state.overallCleanliness,loss.overall],
          ...state.parts.map(pt=>[pt.id,pt.label,pt.value,pt.cleanliness,loss.parts?.[pt.id]])]){
          if(!cost||(!cost.health&&!cost.clean))continue;
          const after=Math.max(0,value-cost.health),tidy=Math.max(0,clean-cost.clean);
          if(cost.health&&after<=20){hasLow=true;low=true;}
          rows.push({label,value,clean,healthLoss:cost.health,cleanLoss:cost.clean,after,tidy});
        }
        if(rows.length)groups.push({id:String(person.id),name:person.name,rows,low});
      }
      if(!groups.length){
        summary.hidden=true;summary.innerHTML='';return;
      }
      const meta=keys.length+' 项 · '+groups.length+' 人'+(hasLow?'<span class="m32189-wear-low"> · 健康偏低</span>':'');
      const renderRows=rows=>'<div class="m32189-wear-grid">'+rows.map(r=>{
        const segs=[];
        if(r.healthLoss)segs.push('<span class="'+(r.after<=20?'m32189-wear-low':'')+'">健康 '+r.value+'→'+r.after+'</span>');
        if(r.cleanLoss)segs.push('<span>整洁 '+r.clean+'→'+r.tidy+'</span>');
        return '<div class="m32189-wear-row"><strong>'+html(r.label)+'</strong><span>'+segs.join(' · ')+'</span></div>';
      }).join('')+'</div>';
      const body=groups.length===1
        ?'<div class="m32189-wear-person"><div class="m32189-wear-name">'+html(groups[0].name)+' · '+groups[0].rows.length+' 项'+(groups[0].low?'<span class="m32189-wear-low"> · 健康偏低</span>':'')+'</div>'+renderRows(groups[0].rows)+'</div>'
        :groups.map(g=>'<details class="m321811-wear-person" data-person-id="'+html(g.id)+'"'+(openPeople.has(g.id)?' open':'')+'>'+
          '<summary class="m321811-wear-person-summary"><span>'+html(g.name)+'</span><span class="m32189-wear-meta">'+g.rows.length+' 项'+(g.low?'<span class="m32189-wear-low"> · 健康偏低</span>':'')+'</span></summary>'+
          renderRows(g.rows)+'</details>').join('');
      summary.hidden=false;
      summary.innerHTML='<details class="m32189-wear-fold"'+(wasOpen?' open':'')+'>'+
        '<summary class="m32189-wear-summary"><span class="m32189-wear-title">扣减预览 · 合并</span><span class="m32189-wear-meta">'+meta+'</span></summary>'+
        '<div class="m32189-wear-body">'+body+'</div></details>';
    };
    const changed=()=>{
      const sel=activitySelection(panel);
      const count=panel.querySelector('[data-m3104-type-count]');
      if(count)count.textContent='已选 '+sel.length+' 项';
      if(sel.length){try{localStorage.setItem('a5.m398.lastTypes',JSON.stringify(sel));}catch{}}
      const lastBtn=panel.querySelector('[data-m398-last]');
      if(lastBtn&&sel.length)lastBtn.disabled=false;
      if(sobriety){
        const hidden=!panel.querySelector('[data-m398-type][value=intoxication]:checked');
        if(hidden||sobriety.hidden)for(const box of sobriety.querySelectorAll('input'))box.checked=false;
        sobriety.hidden=hidden;
      }
      showWear();onChange();
    };
    const count=panel.querySelector('[data-m3104-type-count]');
    if(count)count.textContent='已选 '+activitySelection(panel).length+' 项';
    showWear();
    panel.addEventListener('change',event=>{if(event.target.matches('[data-m398-type],[data-m398-sober]'))changed();});
    panel.addEventListener('click',event=>{
      const control=event.target.closest('[data-m398-all],[data-m398-none],[data-m398-gentle],[data-m398-last]');
      if(!control)return;
      if(control.hasAttribute('data-m398-gentle')){
        for(const box of panel.querySelectorAll('[data-m398-type]'))box.checked=!box.disabled&&standard.includes(box.value);
      }else if(control.hasAttribute('data-m398-last')){
        let last=[];try{const raw=JSON.parse(localStorage.getItem('a5.m398.lastTypes')||'[]');if(Array.isArray(raw))last=raw;}catch{}
        const set=new Set(last);
        for(const box of panel.querySelectorAll('[data-m398-type]'))box.checked=!box.disabled&&set.has(box.value);
      }else{
        for(const box of panel.querySelectorAll('[data-m398-type]'))box.checked=!box.disabled&&control.hasAttribute('data-m398-all');
      }
      changed();
    });
  }
  function billableActivity(e,people,root){
    const picked=new Set(activitySelection(root));
    const applicable=k=>people.some((a,i)=>people.slice(i+1).some(b=>canApply(a,b,k)));
    const sober=[...(root?.querySelectorAll('[data-m398-sober]')||[])];
    return commonTypes(e,people).filter(k=>picked.has(k)&&applicable(k)&&
      (k!=='intoxication'||(sober.length===people.length&&sober.every(box=>box.checked))));
  }
  const sceneTypes=(e,people)=>{
    const plan=livePlans.get(e);
    return plan?.key===identity(people)?plan.types:[];
  };
  const itemCount=keys=>Math.max(1,new Set(keys||[]).size);
  function energyItems(e,id){
    const plan=livePlans.get(e);
    return plan?.people.includes(id)?itemCount(plan.types):1;
  }
  function withTypes(e,people,chosen,fn,opts){
    if(!people.every(adult))return fn();
    const prev=livePlans.get(e),base=opts?.relaxed?Object.keys(preferenceLabels).filter(k=>k!=='intoxication'):commonTypes(e,people);
    const possible=base.filter(k=>people.some((a,i)=>
      people.slice(i+1).some(b=>canApply(a,b,k))));
    livePlans.set(e,{key:identity(people),people:people.map(p=>p.id),types:possible.filter(k=>chosen.includes(k))});
    try{return fn();}
    finally{if(prev)livePlans.set(e,prev);else livePlans.delete(e);}
  }
  function withActivity(e,people,root,fn){
    const selected=activitySelection(root),picks=billableActivity(e,people,root);
    const blocked=healthBlock(e,people,{types:selected.length?picks:undefined,confirmLow:true});
    if(blocked)return {ok:false,msg:blocked};
    return selected.length?withTypes(e,people,picks,fn):fn();
  }
  // The preset is expressly described before joining. An explicit custom range still wins.
  function allowsPreset(e,person,preset){
    if(!adult(person)||!Object.hasOwn(presets,preset))return false;
    const saved=row(e,person.id)?.accepted386;
    return !Array.isArray(saved)||presets[preset].every(k=>saved.includes(k));
  }
  function setRange(id,values){
    const e=window.GameEngine,model=window.N2,p=model?.actor();
    if(!window.M3Experience.enabled(e)||p?.id!==id||!adult(p)||!model.playable(p)||
        !Array.isArray(values)||values.some(v=>!rangeKeys.includes(v)))return {ok:false,msg:'只能保存当前成年角色的有效选项。'};
    const before=e.state.m36Experience,k=key(id);
    const next={...before,[k]:{...row(e,id),accepted386:rangeKeys.filter(v=>values.includes(v))}};
    e.state.m36Experience=next;
    if(model.save()===false){e.state.m36Experience=before;return {ok:false,msg:'存档没有写入，偏好未更改。'};}
    return {ok:true,msg:'已保存。仅影响今后的类型，不改旧记录，也不代替当次确认。'};
  }
  const boost=(e,id)=>{
    const day=e.state.day,h=profile(e,id)?.bodyCare?.history;
    return Array.isArray(h)&&h.some(r=>r?.type==='service'&&r.part==='chest'&&
      ['胸部增大','隆胸'].includes(r.item)&&Number.isSafeInteger(r.day)&&r.day<=day&&day-r.day<7);
  };
  function randomFor(seed){
    let a=2166136261;
    for(const c of seed)a=Math.imul(a^c.charCodeAt(0),16777619);
    return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296;};
  }
  function preference(e,id){
    const saved=profile(e,id)?.preferred3111;
    if(Array.isArray(saved))return rangeKeys.filter(k=>saved.includes(k));
    const rng=randomFor('m3111-pref:'+id),pool=['vaginal','oral','anal','hand'];
    const count=1+Math.floor(rng()*pool.length),out=[];
    while(out.length<count)out.push(pool.splice(Math.floor(rng()*pool.length),1)[0]);
    return rangeKeys.filter(k=>out.includes(k));
  }
  const preferenceText=(e,id)=>preference(e,id).map(k=>shortCategoryLabel(range[k])).join('、')||'无特别偏好';
  const favorites=(e,...ids)=>new Set(ids.flatMap(id=>preference(e,id)));
  function savePreference(id,values){
    const e=window.GameEngine,model=window.N2,a=model?.actor?.();
    if(!window.M3Experience?.enabled(e)||!adult(a)||a.id!==id||!Array.isArray(values)||
       values.some(k=>!rangeKeys.includes(k)))return {ok:false,msg:'只能保存本人有效的偏好。'};
    const p=model.profile(id),old=p.preferred3111;
    p.preferred3111=rangeKeys.filter(k=>values.includes(k));
    if(model.save()===false){
      if(old===undefined)delete p.preferred3111;
      else p.preferred3111=old;
      return {ok:false,msg:'未能保存；原设置保留。'};
    }
    return {ok:true,msg:'偏好已保存。不改变接受范围或当次同意。'};
  }
  function preferenceMarkup(e,id){
    if(!window.M3Experience?.enabled(e)||window.N2?.actor?.()?.id!==id)return '';
    const selected=new Set(preference(e,id));
    return '<details class="m386-subfold m386-settings"><summary>性交偏好 <span>可多选</span></summary>'+
      '<fieldset class="m386-fold-content" id="m3111Preferences" aria-label="性交偏好">'+
      '<p class="m386-caption">18 项可任选，也可以不选。偏好只增加已符合条件的随机项目权重，不改变接受范围，也不代表同意。</p>'+
      '<div class="m386-choice-grid">'+rangeKeys.map(k=>'<label><input type="checkbox" value="'+k+'" '+
      (selected.has(k)?'checked':'')+'> '+html(shortCategoryLabel(range[k]))+'</label>').join('')+'</div>'+
      '<button class="btn-subtle" type="button" data-m3111-save>保存偏好</button>'+
      '<p class="m386-caption" data-m3111-status role="status"></p></fieldset></details>';
  }
  function background(p){
    if(!p)return 'unknown';
    if(p.nationality==='日本')return 'japan';
    if(p.nationality==='韩国')return 'korea';
    if(p.nationality==='印度'||p.ethnicityTag==='印度人')return 'india';
    if(p.ethnicityTag==='东南亚'||southeast.has(p.nationality))return 'sea';
    if(p.ethnicityTag==='黑人')return 'black';
    if(p.ethnicityTag==='白人')return 'white';
    if(['中国','本地'].includes(p.nationality)||p.isForeign===false||p.ethnicityTag==='本地')return 'local';
    if((p.ethnicityTag&&p.ethnicityTag!=='未登记')||(p.nationality&&!['国际友人','未登记'].includes(p.nationality)))return 'other';
    return 'unknown';
  }
  const sex=p=>['M','F'].includes(p?.gender)?p.gender:'';
  function addPeer(row,a,b,i){
    tally(row.dem,b?background(b):'unknown',i);
    if(!sex(a)||!sex(b))tally(row.dem,'genderUnknown',i);
    else if(sex(a)===sex(b))tally(row.dem,'same',i);
  }
  const clubWeights={hand:25,oral:27,chest:13,foot:6,vaginal:27,anal:10,sm:2,exposure:2,
    fist:2,urine:2,swallow:4,scope:2,wax:4,props:5,servitude:2,dog:2,horse:2,intoxication:1};
  const unit=rng=>Math.min(.99999999,Math.max(0,Number(rng())||0));
  function chooseClubType(available,focus,rng,preferred){
    const weight=k=>clubWeights[k]*(k===focus?8:1)*(preferred.has(k)?3:1);
    let draw=unit(rng)*available.reduce((n,k)=>n+weight(k),0);
    return available.find(k=>(draw-=weight(k))<0);
  }
  const clubLimit=n=>Math.min(30,12+6*(Math.max(1,n)-1));
  function planClub(e,a,guests,{fixedCount,focus='',types:chosen,seed='',rng=randomFor(JSON.stringify([e.state.day,a.id,seed]))}={}){
    const options=guests.map(p=>({id:p.id,range:chosen?.length?commonTypes(e,[a,p]).filter(k=>chosen.includes(k)&&canApply(a,p,k)&&!typeBlock(e,[a,p],k)):clubRange(e,a,p).filter(k=>k!=='intoxication'),acts:{},occurrences:0,preferred:favorites(e,a.id,p.id)})).filter(x=>x.range.length);
    if(!options.length)return [];
    const ceiling=clubLimit(options.length);
    const total=Number.isSafeInteger(fixedCount)&&fixedCount>=1&&fixedCount<=5?fixedCount:
      1+Math.floor(unit(rng)*(unit(rng)<.25?Math.min(5,ceiling):ceiling));
    const shuffled=options.slice();
    for(let i=shuffled.length-1;i>0;i--){
      const j=Math.floor(unit(rng)*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
    }
    for(let i=0;i<total;i++){
      const row=shuffled[i]||shuffled[Math.floor(unit(rng)*shuffled.length)];
      const type=chooseClubType(row.range,focus,rng,row.preferred);
      row.occurrences++;row.acts[type]=(row.acts[type]||0)+1;
    }
    return shuffled.filter(row=>row.occurrences>0).map(({id,occurrences,acts})=>({id,occurrences,acts}));
  }
  // Each recorded session has at least one peer occurrence. Equal totals prove
  // all old sessions were pairs. Otherwise the missing breakdown stays unknown.
  function sessionCounts(x){
    const groups=n(x.groups);
    if(x.pairSessions==null&&x.multiSessions==null){
      const multi=min(groups,n(x.fifties)+n(x.feasts)+n(x.sources?.contest)/100n);
      return {pairs:n(x.groupPeers)===groups&&multi===0n?groups:0n,multi};
    }
    return {pairs:n(x.pairSessions),multi:n(x.multiSessions)};
  }
  function settled(e,people,occurrences,perPeer,activity,groupSkipIds=[],clubActCounts,onPair,sessionPeers){
    const d=new Map(),total=BigInt(occurrences),peerCount=BigInt(perPeer);
    const preset=Object.hasOwn(presets,activity)?activity:'';
    const group=people.length>1||Boolean(preset)||activity==='feast';
    for(const p of people){
      const old=row(e,p.id)?.details386||{},x={...old,acts:{...old.acts},dem:{...old.dem},shared:{...old.shared},sources:{...old.sources},peerAges:{...old.peerAges}};
      if(group&&x.pairSessions==null&&x.multiSessions==null){
        const counts=sessionCounts(old);
        x.pairSessions=String(counts.pairs);
        x.multiSessions=String(counts.multi);
      }
      const preDemSum=Object.keys(demographics).reduce((s,k)=>s+n(old.dem?.[k]),0n)+n(old.dem?.unknown);
      if(x.personTimesV2==null){
        x.personTimesV2=String(legacyPersonTimes(e,p.id));
      }
      if(n(x.personTimesV2)<preDemSum)x.personTimesV2=String(preDemSum);
      if(n(x.covered)<preDemSum)x.covered=String(preDemSum);
      // 人次统计：同一个人同一笔无论包含多少种类型都只计 1 人次；固定批量活动按参与人数计
      const ptDelta=(preset||activity==='feast')?total:(people.length>1?BigInt(people.length-1):1n);
      tally(x,'personTimesV2',ptDelta);
      tally(x.sources,Object.hasOwn(sources,activity)&&activity!=='archived'?activity:'other',total);
      tally(x,'covered',total);
      if(group&&!groupSkipIds.includes(p.id)){
        tally(x,'groups');
        // A batch can record separate pairs. Only its central participant
        // interacts with all guests. Repetitions with one peer are still a pair.
        const peers=preset||activity==='feast'?occurrences:
          sessionPeers?.id===p.id?sessionPeers.count:people.length-1;
        if(peers===1)tally(x,'pairSessions');
        else if(peers>=2){
          tally(x,'multiSessions');
          if(peers===2)tally(x,'trioSessions');
          else{
            tally(x,'largeSessions');
            if(peers===3)tally(x,'fourSessions');
            else if(peers<=8)tally(x,'mediumSessions');
            else tally(x,'tenPlusSessions');
          }
        }
      }
      for(const other of people)if(other.id!==p.id){
        const peer=key(other.id);
        tally(x.shared,peer,peerCount);
        const age=(Object.hasOwn(serviceNpcAge,other.id)?serviceNpcAge[other.id]:null)??(other.ageStatsNpc===true||serviceNpcId(other.id)?defaultAge:other.age);
        if(other.ageStatsNpc===true||serviceNpcId(other.id)||!ageBand(x.peerAges[peer])&&ageBand(age))
          x.peerAges[peer]=age;
      }
      if(preset){
        for(const k of presets[preset])tally(x.acts,k,total);
        if(preset==='fifty'){tally(x,'fifties');tally(x.dem,'white',total);}
        else{tally(x.dem,'local',50n);tally(x.dem,'black',50n);}
        tally(x.dem,'genderUnknown',total);
        tally(x,'groupPeers',total);
      }else if(activity==='feast')tally(x,'feasts');
      d.set(p.id,x);
    }
    if(preset)return d;
    if(['club','industrial','bath_cafe','bath_scrub','old_town_shen','park_stage','old_town_heritage'].includes(activity)&&people.length===2){
      const [a,b]=people,allowed=[...commonTypes(e,[a,b]),...stageKeys.filter(k=>selected(e,a.id).includes(k)&&selected(e,b.id).includes(k))].filter(k=>canApply(a,b,k));
      const entries=Object.entries(clubActCounts||{});
      const measured=entries.length&&entries.every(([k,n])=>allowed.includes(k)&&Number.isSafeInteger(n)&&n>0&&n<=occurrences)&&
        entries.reduce((n,[,qty])=>n+qty,0)===occurrences;
      for(const [self,peer] of [[a,b],[b,a]]){
        const x=d.get(self.id);
        addPeer(x,self,peer,total);tally(x,'groupPeers',total);
      }
      if(measured)for(const [k,qty] of entries){
        for(const x of d.values())tally(x.acts,k,BigInt(qty));
        onPair?.(a,b,[k],qty);
      }
      else onPair?.(a,b,[],occurrences);
      return d;
    }
    const seeds=[e.state.day,activity||'standard',...people.flatMap(p=>[p.id,d.get(p.id).covered])];
    const rng=randomFor(JSON.stringify(seeds));
    if(activity==='feast'){
      const population=['local','black','white','same'];
      for(const x of d.values()){
        tally(x,'groupPeers',total);
        x.feastDem={...x.feastDem};
        for(let r=0;r<occurrences;r++){
          const bucket=population[Math.floor(rng()*population.length)];
          tally(x.feastDem,bucket);
          tally(x.dem,bucket);
          if(bucket==='same')tally(x.dem,'unknown');
          else tally(x.dem,'genderUnknown');
        }
      }
      return d;
    }
    const plan=livePlans.get(e), chosen=plan?.key===identity(people)?plan.types:null;
    for(let i=0;i<people.length;i++){
      const a=people[i],x=d.get(a.id);
      for(let j=i+1;j<people.length;j++){
        const b=people[j],y=d.get(b.id);
        const completed=chosen!==null?chosen.filter(k=>canApply(a,b,k)):
          defaultPair(e,a,b)?['vaginal']:[];
        addPeer(x,a,b,peerCount);addPeer(y,b,a,peerCount);
        for(let r=0;r<perPeer;r++){
          for(const k of completed){tally(x.acts,k);tally(y.acts,k);}
          onPair?.(a,b,completed);
        }
      }
      const actMult=chosen&&chosen.length>1?BigInt(chosen.length):1n;
      const known=peerCount*BigInt(people.length-1)*actMult,unknown=minus(total,known);
      if(group)tally(x,'groupPeers',peerCount*BigInt(people.length-1)+unknown);
      if(unknown){
        addPeer(x,a,null,unknown);
        // The pawn counter records a completed generic activity, not the identity of its counterpart.
        // Apply its default classification without inventing a gender, participant, or new encounter.
        const anonymousPawn=activity==='pawn'&&people.length===1;
        if(chosen===null&&selected(e,a.id).includes('vaginal')&&(anonymousPawn||canApply(a,null,'vaginal')))
          tally(x.acts,'vaginal',unknown);
      }
    }
    return d;
  }
  const serviceNpcAge=Object.freeze({npc_shen_antique:65,'bath-attendant-m3186':55});
  const defaultAge=35,serviceNpcId=id=>id==='npc_shen_antique'||/^(bath-attendant-|bath-visitor-)/.test(id);
  const ageBands=Object.freeze([[18,19,'18–19 岁'],[20,30,'20–30 岁'],[31,44,'31–44 岁'],
    [45,54,'45–54 岁'],[55,64,'55–64 岁'],[65,Infinity,'65 岁及以上']]);
  const ageBand=age=>Number.isSafeInteger(age)?ageBands.find(([lo,hi])=>age>=lo&&age<=hi):null;
  function distinctPeers(e,id){
    const r=row(e,id)||{},x=r.details386||{},peers=new Map();
    // Both ledgers can describe the same encounters. Use the larger known count.
    for(const ledger of [r.shared335,x.shared])for(const [peer,count] of Object.entries(ledger||{})){
      if(!peer.startsWith('p:')||peer.length<=2||peer===key(id))continue;
      const qty=n(count);
      if(qty>(peers.get(peer)??0n))peers.set(peer,qty);
    }
    return peers;
  }
  function aggregatePeople(e,id){
    const x=row(e,id)?.details386||{},p=profile(e,id)||{};
    // Both fixed-size events record one actor and have overlapping legacy and current completion counters.
    const completions=(old,tracked)=>n(old)>n(tracked)?n(old):n(tracked);
    return 50n*completions(p.fiftyShadesCount,x.fifties)+5n*completions(p.bodyFeastCount,x.feasts);
  }
  const peopleCount=(e,id)=>BigInt(distinctPeers(e,id).size)+aggregatePeople(e,id);
  function demRecorded(x){
    return Object.keys(demographics).reduce((s,k)=>s+n(x?.dem?.[k]),0n)+n(x?.dem?.unknown);
  }
  function legacyPersonTimes(e,id){
    let sum=aggregatePeople(e,id);
    const x=row(e,id)?.details386||{},contest=n(x.sources?.contest);
    // 大赛会给每位同场者各记 100，但整场只算 100 次：先扣掉同场部分，再加一次
    for(const qty of distinctPeers(e,id).values())sum+=qty-min(contest,qty/100n*100n);
    sum+=contest;
    const g=n(x.groups),dem=demRecorded(x);
    let out=sum>g?sum:g;
    return dem>out?dem:out;
  }
  function personTimesFor(e,id){
    const x=row(e,id)?.details386||{};
    const base=x.personTimesV2!=null?n(x.personTimesV2):legacyPersonTimes(e,id);
    const dem=demRecorded(x);
    return base>=dem?base:dem;
  }
  function peerSummary(e,id){
    const peers=distinctPeers(e,id),aggregates=aggregatePeople(e,id),ages=row(e,id)?.details386?.peerAges;
    const counts=new Map(ageBands.map(([, ,label])=>[label,0n]));
    let defaulted=aggregates,repeatPeerCount=0;
    for(const [peer,qty] of peers){
      if(qty>1n)repeatPeerCount++;
      const id=peer.slice(2),knownServiceAge=Object.hasOwn(serviceNpcAge,id)?serviceNpcAge[id]:null;
      const label=ageBand(knownServiceAge??(serviceNpcId(id)?null:ages?.[peer]))?.[2];
      if(label)counts.set(label,counts.get(label)+1n);
      else defaulted++;
    }
    const fallback=ageBand(defaultAge)[2];
    counts.set(fallback,counts.get(fallback)+defaulted);
    const total=BigInt(peers.size)+aggregates;
    const agesByBand={total,defaulted,rows:[...counts].map(([label,count])=>{
      const tenth=total?(count*1000n+total/2n)/total:0n;
      return {label,count,percent:total?tenth/10n+'.'+tenth%10n+'%':'—'};
    })};
    return {agesByBand,repeatPeerCount};
  }
  const ageDistribution=(e,id)=>peerSummary(e,id).agesByBand;
  function ageDistributionMarkup(dist){
    return '<section id="m3202AgeDistribution" aria-label="对象年龄分布"><h4>年龄分布 · '+format(dist.total)+' 人</h4>'+
      (!dist.total?'<p class="m386-caption">暂无可按人数统计的记录。</p>':
        '<dl class="m386-metrics">'+dist.rows.map(({label,count,percent})=>
          '<div class="m386-metric"><dt>'+label+'</dt><dd>'+format(count)+'<small> 人 · '+percent+'</small></dd></div>').join('')+'</dl>')+
      '<p class="m386-caption">同一对象只算一次，按首次记录到的年龄归档。比例以档案的对象总人数为分母。</p></section>';
  }
  function report(e,id,total){
    const r=row(e,id)||{},x=r.details386||{},p=profile(e,id)||{},cov=n(x.covered),dem=demRecorded(x),past=minus(total,cov>=dem?cov:dem);
    // Prior presets are identified by the old completion counters, not by face or by enrollment.
    const fifties=min(past/50n,minus(n(p.fiftyShadesCount),n(x.fifties))),fixed=fifties*50n;
    const feasts=min((past-fixed)/5n,minus(n(p.bodyFeastCount),n(x.feasts))),feastLegacy=feasts*5n,oldGeneric=past-fixed-feastLegacy;
    const estimated={
      hand:0n,oral:oldGeneric/2n,chest:oldGeneric/2n,foot:oldGeneric/3n,
      vaginal:oldGeneric,anal:oldGeneric/5n,sm:0n,exposure:0n
    };
    const categories=Object.fromEntries([...rangeKeys,...stageKeys].map(k=>[k,n(x.acts?.[k])+(Object.hasOwn(types,k)?fixed+estimated[k]:0n)]));
    const backgrounds=Object.fromEntries([...Object.keys(demographics),'unknown','same','genderUnknown'].map(k=>[k,n(x.dem?.[k])]));
    backgrounds.white+=fixed;
    backgrounds.genderUnknown+=fixed+feastLegacy;
    backgrounds.local+=feastLegacy;
    const shared=Object.entries(r.shared335||{}).filter(([k,v])=>k.startsWith('p:')&&n(v)>n(x.shared?.[k]));
    const roster=shared.length?window.FamilyLife?.roster?.(e,{includeOrdained:true}):null;
    const self=roster?.get(id)?.[0]||window.N2?.lookup?.(id),archived=new Map();
    if(shared.length)for(const m of e.state.marriages||[])for(const person of [m?.male,m?.female,...(m?.outsideRelations||[]).map(o=>o?.person)])
      if(person?.id)archived.set(person.id,person);
    let observed=0n;
    for(const [k,v] of shared){
      const idOther=k.slice(2);
      if(idOther===id)continue;
      const qty=minus(n(v),n(x.shared?.[k])),peer=roster?.get(idOther)?.[0]||archived.get(idOther);
      const real=peer?.age>=18?peer:null;
      backgrounds[background(real)]+=qty;
      if(!sex(self)||!sex(real))backgrounds.genderUnknown+=qty;
      else if(sex(self)===sex(real))backgrounds.same+=qty;
      observed+=qty;
    }
    const unknown=minus(oldGeneric,observed);
    // Apply the display default once, without rewriting recorded or legacy data.
    const defaultLocal=backgrounds.unknown+unknown;
    backgrounds.local+=defaultLocal;
    backgrounds.unknown=0n;
    // Count relative to the profile owner. A missing gender is opposite for
    // both male and female owners. Keep the raw ledger intact for old saves.
    const defaultOpposite=backgrounds.genderUnknown+unknown;
    backgrounds.genderUnknown=0n;
    const peerOccurrences=Object.keys(demographics).reduce((sum,k)=>sum+backgrounds[k],0n);
    backgrounds.opposite=minus(peerOccurrences,backgrounds.same);
    // A legacy total cannot establish how many distinct peers attended each session.
    const groups=n(x.groups)+fifties+feasts;
    const tracked=sessionCounts(x);
    const pairSessions=tracked.pairs,multiSessions=tracked.multi+fifties+feasts;
    const trioSessions=n(x.trioSessions),largeSessions=n(x.largeSessions)+fifties+feasts;
    const fourSessions=n(x.fourSessions),mediumSessions=n(x.mediumSessions),tenPlusSessions=n(x.tenPlusSessions);
    const unsizedLarge=minus(largeSessions,fourSessions+mediumSessions+tenPlusSessions);
    const unsizedMulti=minus(multiSessions,trioSessions+largeSessions);
    const unclassifiedSessions=minus(groups,pairSessions+multiSessions);
    const {repeatPeerCount,agesByBand}=peerSummary(e,id);
    const bySource=Object.fromEntries(Object.keys(sources).map(k=>[k,n(x.sources?.[k])]));
    // Two-person private street meetings are private bookings however they were arranged; older saves filed most of them under "street".
    const duo=BigInt(Object.values(window.M3StreetPlay?.counts?.(id)||{}).reduce((sum,row)=>sum+(row.duo||0),0));
    const refiled=min(bySource.street,minus(duo,bySource.booking));
    bySource.booking+=refiled;bySource.street-=refiled;
    bySource.fifty+=fixed;bySource.feast+=feastLegacy;
    // Keep legacy aggregate counts honest: never fabricate street/hotel/dating sources.
    bySource.unrecorded+=oldGeneric;
    // Idempotently fold legacy heritage3213.clubActCounts not yet recorded in details386.acts/sources.
    const hAll=p.heritage3213?.clubActCounts||{},hSynced=p.heritage3213?.m386SyncedCounts||{};
    let hUnsyncedTotal=0n;
    for(const k of Object.keys(hAll)){
      const diff=minus(n(hAll[k]),n(hSynced[k]));
      if(diff>0n){
        if(Object.hasOwn(categories,k))categories[k]+=diff;
        hUnsyncedTotal+=diff;
      }
    }
    if(hUnsyncedTotal>0n)bySource.old_town_heritage+=hUnsyncedTotal;
    const sourceSum=Object.values(bySource).reduce((s,v)=>s+v,0n);
    // Never assign overlapping legacy records to an arbitrary source.
    const overflow=minus(sourceSum,total);
    const conflict=overflow>bySource.unrecorded,rawSources=conflict?{...bySource}:null;
    if(conflict){
      for(const key of Object.keys(bySource))bySource[key]=0n;
      bySource.unrecorded=total;
    }else bySource.unrecorded-=overflow;
    const sourceGap=minus(total,sourceSum);
    if(sourceGap>0n)bySource.unrecorded+=sourceGap;
    const feastDem=Object.fromEntries(['local','black','white','same'].map(k=>[k,n(x.feastDem?.[k])]));
    feastDem.local+=feastLegacy;
    const rawPt=x.personTimesV2!=null?n(x.personTimesV2)+fixed+feastLegacy:legacyPersonTimes(e,id);
    const personTimes=rawPt>=peerOccurrences?rawPt:peerOccurrences;
    return {agesByBand,personTimes,categories,estimated,backgrounds,peerOccurrences,defaultLocal,defaultOpposite,legacy:oldGeneric,groups,pairSessions,multiSessions,trioSessions,largeSessions,fourSessions,mediumSessions,tenPlusSessions,unsizedLarge,unsizedMulti,unclassifiedSessions,repeatPeerCount,
      groupPeers:n(x.groupPeers)+fixed+feastLegacy,boost:boost(e,id),
      feast:n(x.feasts)*5n+feastLegacy,feastLegacy,feastDem,bySource,conflict,overflow,rawSources};
  }
  const format=v=>v.toLocaleString('zh-CN');
  function settingsMarkup(e,id){
    const current=selected(e,id);
    const opts=list=>'<div class="m386-choice-grid">'+list.map(k=>'<label>'+
      '<input type="checkbox" data-m386-accept="'+k+'" '+(current.includes(k)?'checked':'')+'> '+html(shortCategoryLabel(range[k]))+'</label>').join('')+'</div>';
    return '<details class="m386-subfold m386-settings"><summary>性交接受范围 <span>可多选</span></summary>'+
      '<fieldset class="m386-fold-content" id="m386ExperienceOptions" aria-label="性交接受范围">'+
      '<p class="m386-caption">这里设置长期接受范围。普通互动没有单独勾选类型时，只在双方均接受且适用时默认记 1 次阴交；另选类型不会改这里。</p>'+
      opts(keys)+'<details class="m386-subfold" id="m387ReservedRange"><summary>特殊分类 <span>全局设置</span></summary>'+
      '<div class="m386-fold-content"><p class="m386-caption">默认不勾选。表演项目请到「性表演类型」设置，不属于这里的接受范围。</p>'+
      opts(Object.keys(future))+'</div></details><button type="button" class="btn-subtle" id="m386SaveRange">保存接受范围</button>'+
      '<p id="m386RangeStatus" class="m386-caption" role="status"></p></fieldset></details>'+preferenceMarkup(e,id)+descriptionsMarkup();
  }
  const descriptions={...stageDescriptions,
    hand:'以手部亲密接触为主的分类。', oral:'以口部亲密接触为主的分类。', chest:'以胸部亲密接触为主的分类。',
    foot:'以足部亲密接触为主的分类。', vaginal:'游戏内的阴道性交分类；生育判定另看当次设置。',
    anal:'游戏内的肛门性交分类，不会单独触发生育判定。', sm:'成年人自愿、事前明确边界的角色互动分类。',
    exposure:'自愿展示的分类，不默认公开，也不改变关系状态。', fist:'仅用于成人私密活动的类型记录，不模拟具体动作。',
    dog:'仅指动物造型模型道具，不涉及真实动物。', horse:'仅指马造型模型道具，不涉及真实动物。',
    servitude:'双方自愿的角色扮演标签，不代表现实身份或强制关系。', urine:'仅作游戏偏好与统计分类，不模拟具体行为。', swallow:'仅作游戏偏好与统计分类，不模拟具体行为。',
    scope:'道具主题标签，不模拟检查、诊疗或操作过程。', wax:'道具主题标签，不模拟操作过程。', props:'使用虚构道具主题的分类。',
    intoxication:'只记录酒后已清醒且逐人重新同意的剧情；醉酒或无法确认时不计入。'
  };
  function descriptionsMarkup(){
    return '<details class="m386-subfold m3104-rules"><summary>性交内容描述</summary><dl class="m386-fold-content">'+
      rangeKeys.map(key=>'<div data-m3187-type="'+key+'"><dt><strong>'+range[key]+'</strong>'+partSuffix(key)+'</dt><dd>'+descriptions[key]+'</dd></div>').join('')+'</dl></details>';
  }
  function bind(root,id,run=fn=>fn()){
    const preferences=root?.querySelector('#m3111Preferences');
    preferences?.querySelector('[data-m3111-save]')?.addEventListener('click',()=>{
      const result=run(()=>savePreference(id,[...preferences.querySelectorAll('input:checked')].map(input=>input.value)));
      if(!result)return;
      preferences.querySelector('[data-m3111-status]').textContent=result.msg;
    });
    const form=root?.querySelector('#m386ExperienceOptions');
    form?.querySelector('#m386SaveRange')?.addEventListener('click',()=>{
      const result=run(()=>setRange(id,[...form.querySelectorAll('[data-m386-accept]:checked')].map(input=>input.dataset.m386Accept)));
      if(!result)return;
      form.querySelector('#m386RangeStatus').textContent=result.msg;
    });
  }
  function recordStageCategory(e,id,type,qty){
    if(!Number.isSafeInteger(qty)||qty<1||typeof id!=='string'||!supportedKeys.includes(type))return;
    const k=key(id),old=row(e,id)||{},prior=old.details386||{},acts={...prior.acts};
    tally(acts,type,BigInt(qty));
    e.state.m36Experience={...e.state.m36Experience,[k]:{...old,details386:{...prior,acts}}};
  }
  const recordStageExposure=(e,id,qty)=>recordStageCategory(e,id,'exposure',qty);
  const acceptsType=(e,id,type)=>selected(e,id).includes(type);
  function statsMarkup(e,id,total,q=report(e,id,total)){
    const shortSpecialLabels=Object.fromEntries(Object.entries(future).map(([key,label])=>[key,shortCategoryLabel(label)]));
    const cells=(labels,values,unit='次')=>'<dl class="m386-metrics">'+Object.keys(labels).map(k=>
      '<div class="m386-metric"><dt>'+labels[k]+'</dt><dd>'+format(values[k])+'<small> '+unit+'</small></dd>'+
      '</div>').join('')+'</dl>';
    const fold=(name,body,extra='')=>'<details class="m386-subfold"><summary>'+name+extra+
      '</summary><div class="m386-fold-content">'+body+'</div></details>';
    const hRaw=profile(e,id)?.heritage3213?.clubActCounts||{};
    const hEntries=Object.entries(hRaw).map(([k,v])=>[k,n(v)]).filter(([,v])=>v>0n).sort((a,b)=>(b[1]>a[1]?1:b[1]<a[1]?-1:0));
    const hTotal=hEntries.reduce((s,[,v])=>s+v,0n);
    const hClean=k=>{const lbl=String(range[k]??k);return lbl.replace(/[（(][^）)]*[）)]/g,'').trim()||lbl;};
    const hFold=hEntries.length?fold('古城故事汇',
      cells(Object.fromEntries(hEntries.map(([k])=>[k,html(hClean(k))])),Object.fromEntries(hEntries))+
      '<p class="m386-caption">来自古城故事汇演出的累计自选项目分类统计。</p>',
      '<span>'+format(hTotal)+' 次</span>'):'';
    const activityTotals='<div class="m386-group-strip"><span>总场次（含本人）</span><strong>'+format(q.groups)+' 场</strong></div>'+
      cells({pairSessions:'双人场（1 位对象）',multiSessions:'多人场（含本人 3 人及以上）'},q,'场')+
      '<p class="m386-caption">多人场明细（已计入上方多人场）</p>'+
      cells({trioSessions:'三人场（2 位对象）',largeSessions:'四人及以上（至少 3 位对象）'},q,'场')+
      ((q.fourSessions||q.mediumSessions||q.tenPlusSessions||q.unsizedLarge)?
        '<p class="m386-caption">四人及以上细分（仅计可核实人数）</p>'+
        cells({fourSessions:'四人场（3 位对象）',mediumSessions:'五至九人场（4–8 位对象）',tenPlusSessions:'十人及以上（9+ 位对象）'},q,'场')+
        (q.unsizedLarge?'<p class="m386-caption">其中 '+format(q.unsizedLarge)+' 场旧记录为四人及以上，人数未细分。</p>':''):'')+
      (q.unsizedMulti?'<p class="m386-caption">其中 '+format(q.unsizedMulti)+' 场旧记录仅标明多人，具体人数不详。</p>':'')+
      (q.unclassifiedSessions?'<p class="m386-caption">另有 '+format(q.unclassifiedSessions)+' 场旧记录未区分双人场和多人场，已计入总场次。</p>':'')+
      '<p class="m386-caption">每场只计一次。只与一位对象重复互动，仍算双人场。</p>'+
      '<h4>参与对象 · '+format(q.agesByBand.total)+' 人 · '+format(q.peerOccurrences)+' 人次'+
      (q.repeatPeerCount?' · 重复对象 '+format(q.repeatPeerCount)+' 人':'')+'</h4>'+
      '<p class="m386-caption">累计互动次数 '+format(total)+' 次（按 对象人数 × 当次类型数 累计）；性交人次与对象人次一致（同一个人同一笔无论多少种类型都只计 1 人次）。</p>';
    const topBars=(labels,values,unit='次',limit=5)=>{
      const rows=Object.entries(labels).map(([k,lbl])=>[lbl,n(values?.[k])]).filter(([,v])=>v>0n).sort((a,b)=>(b[1]>a[1]?1:b[1]<a[1]?-1:0));
      if(!rows.length)return '';
      const sum=rows.reduce((s,[,v])=>s+v,0n),maxVal=rows[0][1];
      return '<div class="a5-exp-bars" aria-label="占比分布">'+rows.slice(0,limit).map(([lbl,v])=>{
        const w=maxVal>0n?Math.max(4,Number((v*100n)/maxVal)):0,pct=sum>0n?Number((v*100n)/sum):0;
        return '<div class="a5-exp-bar-row"><span>'+lbl+'</span><i role="presentation"><b style="width:'+w+'%"></b></i><strong>'+format(v)+' '+unit+' ('+pct+'%)</strong></div>';
      }).join('')+'</div>';
    };
    const visibleLabels=Object.fromEntries(Object.entries(demographics).filter(([k])=>q.backgrounds[k]>0n));
    return '<div id="m386ExperienceBreakdown">'+
      fold('类型明细',topBars({...types,...shortSpecialLabels},q.categories)+cells(types,q.categories)+
        fold('特殊分类',cells(shortSpecialLabels,q.categories))+
        hFold+
        (stageKeys.some(k=>q.categories[k]>0n)?fold('旧版节目分类记录',cells(Object.fromEntries(stageKeys.filter(k=>q.categories[k]>0n).map(k=>[k,stageDetails[k]])),q.categories)):'')+
        (q.boost?'<p class="m386-caption">胸部护理的 7 天加权正在生效。</p>':'')+
        '<p class="m386-caption">按每位对象实际完成的类型分别累加；若双方性别不适用某项（如阴交），会自动跳过该项。</p>')+
      fold('参与对象',activityTotals+
        (Object.keys(visibleLabels).length?cells(visibleLabels,q.backgrounds,'人次'):'<p class="m386-caption">暂无对象记录。</p>')+
        (q.defaultLocal?'<p class="m386-caption">国人中有 '+format(q.defaultLocal)+' 人次因背景缺失按默认值计入。</p>':'')+
        cells({opposite:'异性',same:'同性'},q.backgrounds,'人次')+
        (q.defaultOpposite?'<p class="m386-caption">异性中有 '+format(q.defaultOpposite)+' 人次因性别缺失按与本人相反的性别计入。</p>':'')+
        '<p class="m386-caption">背景和性别分别统计，不能相加。同一对象可计多个人次，年龄分布按人数统计。</p>'+
        (q.feast||q.bySource.contest||q.bySource.fifty?'<p class="m386-caption">包含特殊活动按活动规则生成的分类，不能据此识别具体人物。</p>':'')+
        ageDistributionMarkup(q.agesByBand))+
      fold('按来源',topBars(sources,q.bySource)+(q.conflict?'<p class="m386-caption">旧档已知来源相互重叠，暂列为未核实。原记录保留。</p><details><summary>查看原始来源（含重叠）</summary>'+cells(sources,q.rawSources)+'</details>':'')+cells(sources,q.bySource)+'<p class="m386-caption">每笔只归一个完成入口；邀约、普通聊天和培训不计。</p>')+
      (q.feast?fold('人体盛宴',cells({local:'国人',black:'黑人',white:'白人',same:'同性'},q.feastDem),
        '<span>'+format(q.feast)+' 人次</span>'):'')+'</div>';
  }
  window.M386ExperienceDetails=Object.freeze({allowsPreset,acceptsType,recordStageExposure,recordStageCategory,healthBlock,deltaTypes,settled,report,peopleCount,personTimesFor,ageDistribution,preference,preferenceText,savePreference,setRange,settingsMarkup,statsMarkup,bind,activityMarkup,activitySelection,bindActivity,withActivity,withTypes,itemCount,energyItems,billableActivity,sceneTypes,commonTypes,clubRange,planClub,clubLimit,background,stageDetails,stageDescriptions,preferenceLabels,actLabels:range});
})();
