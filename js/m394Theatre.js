'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2,S=()=>window.M393PerformanceStats;
  const price=500,surcharge=200,max=12,pageSize=6,maxMoney=1000000000n;
  const catalogue=window.M386ExperienceDetails;
  const venues={nightclub:{title:'夜店剧场小表演',when:'夜店剧场限晚上开放。',now:'今晚'},
    backroom:{title:'后门表演',when:'事务所后门早上、下午和晚上都开放。',now:'本场'},
    market:{title:'菜市口奇观',when:'菜市口奇观是东门菜市场的专属节目。',now:'本场'},
    park:{title:'健康的身体 · 公园小剧场',when:'在公园广场的受邀成人小剧场开放。',now:'本场'}};
  const parkPrograms=Object.freeze({
    park_run:{label:'绕着公园裸奔',region:'exposure',hint:'身体'},
    park_lawn:{label:'裸体在草地尿尿',region:'exposure',hint:'身体'},
    park_solo:{label:'自慰给你看',region:'park_self',hint:'身体、阴部'},
    park_chest:{label:'欢迎袭胸',region:'chest',hint:'胸部'},
    park_close:{label:'体验温暖的小妹',region:'vaginal',hint:'阴部',contact:'vaginal'},
    park_oral:{label:'口爆颜射大屌',region:'oral',hint:'口部',contact:'oral'},
    park_role:{label:'美女犬表演',region:'park_role',hint:'身体、头部、手部、足部'},
    park_prop_back:{label:'用木棍插我屁眼',region:'park_prop_back',hint:'肛门、腹部、屁股',contact:'anal'},
    park_dog_pose:{label:'下犬式欢迎',region:'park_dog_pose',hint:'肛门、屁股、阴部',contact:['dog','vaginal'],peerRegion:'vaginal'},
    park_fist:{label:'看谁的拳头大',region:'fist',hint:'阴部',contact:'fist'},
    park_foot_oral:{label:'户外裸体足交口吞',region:'park_foot_oral',hint:'足部、口部、手部、头部',
      contact:['foot','oral'],peerRegion:'park_peer_foot_oral'},
    park_chest_props:{label:'裸身胸推口爆',region:'park_chest_props',hint:'腹部、胸部、口部、手部、头部',
      contact:['chest','oral','props'],peerRegion:'park_peer_chest_oral'}
  });
  const isPark=key=>Object.hasOwn(parkPrograms,key);
  const parkContacts=key=>[].concat(parkPrograms[key]?.contact||[]).filter(Boolean);
  const parkExposure=keys=>keys.filter(key=>parkPrograms[key]?.exposure!==false).length;
  const parkPref='theatrePark189';
  const parkLabels=Object.fromEntries(Object.entries(parkPrograms).map(([k,row])=>[k,row.label]));
  const parkNotes=Object.fromEntries(Object.entries(parkPrograms).map(([k,row])=>
    [k,(k==='park_role'?'仅为成人角色扮演，不涉及动物。':k==='park_dog_pose'?'仅指动物造型舞台道具，不涉及真实动物。':k==='park_prop_back'?'仿制舞台道具主题，不展示操作。':'游戏内节目标签。')+'消耗：'+row.hint+'。'+(row.exposure===false?'本项不计露出。':'按实际确认互动人数计露出。')+
      (row.contact?'每位实际互动者各计 1 次：'+parkContacts(k).map(type=>catalogue.actLabels[type]).join('、')+'。':'')+'只观看不计入互动。']));
  const backroomExtra=Object.freeze({
    anal_tap:'肛饮龙头',anal_extreme:'极限扩肛',anal_internal:'肛内中出',
    anal_gold:'黄金出肛',anal_inspection:'肛内窥探',anal_chili:'辣椒进肛',
    anal_vibration:'肛震玩具',anal_tongue:'舌尖舔肛',anal_faceoff:'肛肛相怼'
  });
  const backroomNotes=Object.freeze({
    anal_tap:'舞台水景效果，不模拟饮用或接触。',
    anal_extreme:'夸张舞台主题，不模拟实际操作或伤害。',
    anal_internal:'仅作成人节目标签，画面淡出，不触发生育判定。',
    anal_gold:'金色舞台特效与仿制道具，不模拟接触。',
    anal_inspection:'镜头与灯光主题，不模拟检查或侵入。',
    anal_chili:'只用辣椒造型的舞台道具，不使用真实辣椒。',
    anal_vibration:'舞台玩具主题，不模拟使用过程。',
    anal_tongue:'成人舞台标签，只登记节目，画面淡出。',
    anal_faceoff:'双人舞台编排标签，只登记节目，画面淡出。'
  });
  const marketPrograms=Object.freeze({
    market_radish:['萝卜插屄',30],market_eggplant:['茄子插屄',42],market_cucumber:['黄瓜插屄',36],
    market_bitter:['苦瓜爆菊',55],market_yam:['山药爆菊',68],market_fungus:['木耳塞穴',48],
    market_garlic:['屄内捣蒜',26],market_bamboo:['竹笋入坐',76],market_eel:['鳝鱼游穴',135],
    market_crab:['蟹夹阴唇',158],market_coconut:['椰香母乳',92],market_abalone:['鲍鱼双拼',218]
  });
  const marketLabels=Object.fromEntries(Object.entries(marketPrograms).map(([k,[label]])=>[k,label]));
  const marketNotes=Object.fromEntries(Object.keys(marketPrograms).map(k=>[k,
    ['market_eel','market_crab','market_abalone'].includes(k)?'仅作舞台造型模型，不涉及真实动物。':'仅作成人舞台主题，画面淡出。']));
  const industrial=window.M3169IndustryStage?.programs||{};
  const industrialLabels=Object.fromEntries(Object.entries(industrial).map(([k,p])=>[k,p.label]));
  const industrialNotes=Object.fromEntries(Object.entries(industrial).map(([k,p])=>[k,
    '工厂专属，完成后发放奖励。至少 '+p.min+' 位互动者，不含主表演者。']));
  const isIndustrial=key=>Object.hasOwn(industrial,key);
  const propPrice=key=>Object.hasOwn(marketPrograms,key)?marketPrograms[key][1]:0;
  const propTotal=keys=>keys.reduce((sum,key)=>sum+propPrice(key),0);
  // Programme titles are labels only; no acts or injury mechanics are simulated.
  const types=Object.freeze({
    cactus:'屄入仙人掌', bottle_cap:'屄开瓶盖', prop_swallow:'口吞假屌', electric_prop:'电击玩具',
    water_show:'自慰喷水', chest_show:'胸部揉摸', viewing_show:'掰屄观赏', whip:'皮鞭抽打',
    strip_dance:'脱衣性舞', hidden_egg:'肛门藏蛋', egg_show:'屄生鸡蛋', smoke_show:'屄里抽烟', ...catalogue.stageDetails, ...backroomExtra, ...marketLabels, ...industrialLabels,...parkLabels
  });
  // Existing nightclub programmes use one overall charge per participant, even
  // when the programme affects several parts. Tuples are [health, cleanliness].
  const nightWear=Object.freeze({
    cactus:{pelvis:[10,12]},bottle_cap:{pelvis:[5,12]},prop_swallow:{mouth:[5,12]},
    electric_prop:{pelvis:[5,12]},water_show:{pelvis:[1,12]},chest_show:{chest:[1,12]},
    viewing_show:{pelvis:[1,12]},whip:{hips:[5,0],belly:[3,0],upper:[1,12]},
    strip_dance:{upper:[1,12],head:[1,12]},hidden_egg:{anus:[1,12]},
    egg_show:{pelvis:[1,12]},smoke_show:{pelvis:[1,12]}
  });
  const backroomWear=Object.fromEntries([...Object.keys(catalogue.stageDetails),...Object.keys(backroomExtra)]
    .map(key=>[key,{anus:[1,12],...(['anal_tap','anal_extreme','anal_internal','anal_vibration','anal_faceoff'].includes(key)?{hips:[1,12]}:{})}]));
  const stageCategories=Object.freeze({anal_dog_prop:['dog'],anal_internal:['anal'],whip:['sm'],strip_dance:['vaginal']});
  const marketWear=Object.freeze({
    market_radish:{pelvis:[1,20]},market_eggplant:{pelvis:[1,20]},market_cucumber:{pelvis:[1,20]},
    market_bitter:{anus:[1,20]},market_yam:{anus:[1,20]},market_fungus:{pelvis:[1,20]},
    market_garlic:{pelvis:[1,20]},market_bamboo:{pelvis:[5,20],anus:[5,20]},market_eel:{pelvis:[10,20]},
    market_crab:{pelvis:[10,20]},market_coconut:{chest:[1,20]},market_abalone:{pelvis:[1,20]}
  });
  const theatreParts=key=>nightWear[key]||backroomWear[key]||marketWear[key];
  const stagePartNames={pelvis:'阴部',mouth:'口部',chest:'胸部',hips:'屁股',belly:'腹部',upper:'身体',head:'头部',anus:'肛门'};
  const stageLoss=key=>({
    overall:{health:1,clean:4},
    parts:Object.fromEntries(Object.entries(theatreParts(key)).map(([id,[health,clean]])=>[id,{health,clean}]))
  });
  const stageWearNote=key=>!theatreParts(key)?'':'消耗：'+Object.entries(theatreParts(key))
    .map(([id,[health,clean]])=>stagePartNames[id]+'健康度 −'+health+(clean?'、整洁度 −'+clean:'')).join('；')+'。'+(stageCategories[key]?'演员分类：'+stageCategories[key].map(type=>catalogue.actLabels[type]+' +1 次').join('、')+'，不乘互动人数。':'');
  const ruleNotes=Object.freeze({ ...catalogue.stageDescriptions, ...backroomNotes, ...marketNotes, ...industrialNotes, ...parkNotes,
    cactus:'仙人掌造型道具主题。',bottle_cap:'瓶盖道具主题。',prop_swallow:'仿制道具主题。',electric_prop:'舞台玩具主题，不模拟真实电击。',
    water_show:'水景效果主题。',chest_show:'以身体表达为题的舞台节目。',viewing_show:'展示主题，仅在已确认的夜场内登记。',whip:'舞台角色扮演主题，不模拟伤害。',
    strip_dance:'成人夜场舞蹈主题。',hidden_egg:'仿蛋道具主题。',egg_show:'仿蛋道具与戏剧桥段。',smoke_show:'舞台烟雾效果主题，不模拟吸入或接触烟雾。'
  });
  const atVenue=(key,venue)=>{
    if(!Object.hasOwn(types,key))return false;
    const backroom=Object.hasOwn(catalogue.stageDetails,key)||Object.hasOwn(backroomExtra,key);
    const market=Object.hasOwn(marketPrograms,key);
    if(isIndustrial(key))return !venue||venue==='all'||venue==='industrial';
    if(isPark(key))return !venue||venue==='all'||venue==='park';
    if(venue==='park')return false;
    return venue==='industrial'?false:venue==='backroom'?backroom:venue==='market'?market:venue==='nightclub'?!backroom&&!market:true;
  };
  const RULES_OPEN_KEY='rta_r4_theatre_rules_open',CONFIRM_OPEN_KEY='rta_r4_theatre_confirm_open';
  const FILTER_KEY='rta_r4_theatre_filters',LAST_PROGS_KEY='rta_r4_theatre_last_progs_';
  const readLS=(k,fb)=>{try{const v=localStorage.getItem(k);return v===null?fb:v;}catch{return fb;}};
  const writeLS=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
  const readFilters=()=>{try{const o=JSON.parse(readLS(FILTER_KEY,'{}'));return o&&typeof o==='object'?o:{};}catch{return {};}};
  const readLastProgs=v=>{try{const a=JSON.parse(readLS(LAST_PROGS_KEY+v,'[]'));return Array.isArray(a)?a.filter(x=>typeof x==='string'):[];}catch{return [];}};
  function rulesMarkup(venue=''){
    return '<details class="m386-subfold" data-m398-show-rules'+(readLS(RULES_OPEN_KEY,'0')==='1'?' open':'')+'><summary>节目规则说明</summary><div class="m386-fold-content">'+
      '<p class="m386-caption">'+(venues[venue]?.when||'夜店剧场限晚上开放；事务所后门不限时段；菜市口奇观在东门菜市场开放。工厂节目在城西工业园开放。各场地节目单互不混用。')+' 名称只作游戏内节目标签，画面淡出；观看和互动分别确认、分别计次。</p>'+
      '<dl class="m3119-rule-list">'+typeEntries.filter(([key])=>atVenue(key,venue)).map(([key,label])=>'<div><dt><strong>'+label+'</strong></dt><dd>'+ruleNotes[key]+stageWearNote(key)+'</dd></div>').join('')+'</dl></div></details>';
  }
  const typeEntries=Object.entries(types), prefKey='theatrePrograms395';
  function programsFor(e,id,venue){
    const profile=e.state.n2?.profiles?.['p:'+id],saved=profile?.[prefKey],park=profile?.[parkPref];
    return typeEntries.filter(([key])=>atVenue(key,venue)&&(isIndustrial(key)?
      window.M3169IndustryStage?.programAllowed(e,id,key):isPark(key)?(!Array.isArray(park)||park.includes(key)):(!Array.isArray(saved)||saved.includes(key))));
  }
  const scopes={all:'全部',nightclub:'夜店剧场',backroom:'后门剧场',market:'菜市口奇观',industrial:'工厂',park:'公园广场'};
  function settingsMarkup(e,id){
    const a=N().actor();
    if(a?.id!==id||!performer(a))return '';
    const enabled=new Set(programsFor(e,id).map(([key])=>key));
    const pick=key=>'<button type="button" class="btn-subtle" data-m3160-theatre-filter="'+key+'" aria-controls="m3160TheatreList" aria-pressed="'+(key==='all')+'">'+scopes[key]+'</button>';
    return '<div class="m3119-theatre-settings"><details class="m386-subfold"><summary>性表演类型 <span>'+enabled.size+' / '+typeEntries.length+'</span></summary>'+
      '<div class="m386-fold-content" id="m395TheatrePreferences">'+
      '<div class="m3160-theatre-filters" role="group" aria-label="按场地筛选">'+Object.keys(scopes).map(pick).join('')+'</div>'+
      '<div class="m3160-theatre-tools"><button type="button" class="btn-subtle" data-m3160-theatre-bulk="select">全选</button>'+
      '<button type="button" class="btn-subtle" data-m3160-theatre-bulk="clear">清空</button>'+
      '<span data-m3160-theatre-count aria-live="polite">已选 '+enabled.size+' / '+typeEntries.length+'</span></div>'+
      '<p class="m386-caption">全选和清空仅作用于当前筛选；更改自动保存。</p>'+
      '<div class="m386-choice-grid" id="m3160TheatreList">'+
      typeEntries.map(([key,label])=>'<label class="county-opt"><input type="checkbox" data-m395-program="'+key+'" '+(enabled.has(key)?'checked':'')+'>'+label+'</label>').join('')+
      '</div><p role="status" class="m386-caption" id="m395TheatrePrefStatus"></p></div></details>'+rulesMarkup()+'</div>';
  }
  function bindSettings(doc,id,run=fn=>fn()){
    const root=doc.getElementById('m395TheatrePreferences');
    if(!root||root.dataset.m3160Bound)return;
    root.dataset.m3160Bound='yes';
    const all=[...root.querySelectorAll('[data-m395-program]')];
    const filters=[...root.querySelectorAll('[data-m3160-theatre-filter]')];
    const select=root.querySelector('[data-m3160-theatre-bulk="select"]'),clear=root.querySelector('[data-m3160-theatre-bulk="clear"]');
    const status=root.querySelector('#m395TheatrePrefStatus'),count=root.querySelector('[data-m3160-theatre-count]');
    const globalCount=root.previousElementSibling.querySelector('span');
    const active=()=>root.isConnected&&run(()=>N().actor()?.id===id&&performer(N().actor()));
    let scope='all';
    const shown=()=>all.filter(input=>atVenue(input.dataset.m395Program,scope));
    function sync(){
      const visible=new Set(shown()),marked=[...visible].filter(input=>input.checked).length;
      for(const input of all)input.closest('label').hidden=!visible.has(input);
      for(const filter of filters)filter.setAttribute('aria-pressed',String(filter.dataset.m3160TheatreFilter===scope));
      select.disabled=visible.size===0||marked===visible.size;
      clear.disabled=marked===0;
      count.textContent='已选 '+marked+' / '+visible.size;
      globalCount.textContent=all.filter(input=>input.checked).length+' / '+all.length;
    }
    function save(){
      const p=N().profile(id),old=p[prefKey],next=all.filter(input=>input.checked).map(input=>input.dataset.m395Program);
      const industrialPref=window.M3169IndustryStage?.prefKey,oldIndustrial=p[industrialPref];
      const oldPark=p[parkPref];
      p[prefKey]=next.filter(key=>!isIndustrial(key)&&!isPark(key));
      p[parkPref]=next.filter(isPark);
      if(industrialPref)p[industrialPref]=next.filter(isIndustrial);
      let written=false;try{written=N().save()!==false;}catch{}
      if(!written){
        if(old===undefined)delete p[prefKey];else p[prefKey]=old;
        if(oldPark===undefined)delete p[parkPref];else p[parkPref]=oldPark;
        if(industrialPref){if(oldIndustrial===undefined)delete p[industrialPref];else p[industrialPref]=oldIndustrial;}
        const previous=new Set(programsFor(E(),id).map(([key])=>key));
        for(const input of all)input.checked=previous.has(input.dataset.m395Program);
      }
      sync();
      status.textContent=!written?'未保存，已恢复原设置。':
        next.length?'已保存。':'已保存。未勾选节目时不能登台。';
    }
    for(const filter of filters)filter.addEventListener('click',()=>{
      if(!active())return;
      scope=filter.dataset.m3160TheatreFilter;status.textContent='';sync();
    });
    for(const button of [select,clear])button.addEventListener('click',()=>{
      if(!active()||button.disabled)return;
      for(const input of shown())input.checked=button===select;
      run(save);
    });
    root.addEventListener('change',event=>{
      if(active()&&all.includes(event.target)&&!event.target.closest('label').hidden)run(save);
    });
    sync();
  }
  const jobs=new Set(['失足妇女','脱衣舞女']);
  const adult=p=>(window.PrivateHistory?.grown?window.PrivateHistory.grown(p):Number.isFinite(p?.age)&&p.age>=18)&&N().playable(p)&&!N().isNearDeath(p.id);
  const secret=(p,key)=>E().getUnspokenSecretEntries?.(p)?.some(x=>x.effect===key)===true;
  const performer=(p,venue='all')=>{
    if(!adult(p))return false;
    const market=p.job==='失足妇女'||secret(p,'vegetable_enthusiast');
    const theatre=jobs.has(p.job)||secret(p,'anal_preference');
    const factory=window.M3169IndustryStage?.qualified(E(),p)===true;
    const park=catalogue.acceptsType(E(),p.id,'exposure');
    return venue==='park'?park:venue==='industrial'?factory:venue==='market'?market:venue==='nightclub'||venue==='backroom'?theatre:market||theatre||factory||park;
  };
  const eligibilityNote=venue=>venue==='park'?'仅限成年且本人接受范围中勾选了「露出」的角色登台。':venue==='market'?'仅限成年失足妇女或持有「蔬菜爱好者」的角色登台。':
    '登台仅限成年脱衣舞女、失足妇女或持有「肛门爱好」的角色。';
  const mayPerform=(p,venue)=>venue==='park'||N().profile(p.id).theatrePerformanceEnabled===true;
  const mayAppear=(p,venue)=>performer(p,venue)&&(venue==='park'||E().state.n2?.profiles?.['p:'+p.id]?.theatrePerformanceEnabled!==false);
  const canInteract=p=>p?.privateDailyIntimacyPreference!==false;
  const context=(venue='nightclub')=>{
    const e=E(),a=N().actor();
    const place=venue==='nightclub'?e.state.currentScene==='nightclub'&&e.state.period===2:
      venue==='market'?e.state.currentScene==='market':venue==='park'?e.state.currentScene==='park':venue==='backroom'&&e.state.currentScene==='shop';
    if(!place||!adult(a)||!window.M3Experience?.enabled(e))return null;
    return {e,a,venue,day:e.state.day,last:e.state.m394Theatre||null};
  };
  const stamp=c=>({day:c.day,id:c.a.id,serial:c.last?.serial??0,venue:c.venue});
  const uniq=rows=>Array.isArray(rows)&&new Set(rows).size===rows.length;
  const allTypes=(rows,venue)=>uniq(rows)&&rows.length>=1&&rows.every(k=>atVenue(k,venue));
  const fail=message=>({ok:false,message});
  const yen=n=>'¥'+n.toLocaleString('zh-CN');
  function rate(completedShows){
    const shows=BigInt(completedShows);
    return BigInt(price)+50n*(shows>100n?(shows-100n)/10n:0n);
  }
  const bodyBands=[600,700,750,825,900],styleBands=[60,80,100,120];
  const band=(value,thresholds)=>5*thresholds.filter(x=>value>=x).length;
  function bonusRates(e,id){
    return {body:band(window.M3Body?.score(id,e),bodyBands),
      flirt:band(N().effectiveStat(id,'flirt'),styleBands),
      appeal:band(N().effectiveStat(id,'appeal'),styleBands)};
  }
  const bonusLabels={body:'身体值',flirt:'风骚值',appeal:'性感值'};
  function theatreWear(star,people,programs){
    const health=window.M3174ProfileHealth;
    const stageRegion=key=>key==='chest_show'?'chest':key==='strip_dance'?'exposure':'stage_body';
    // Only the performer pays health/cleanliness wear; interactors never lose health or cleanliness.
    return health?.batch(programs.map(key=>
      (theatreParts(key)?{person:star,loss:stageLoss(key)}:
        {person:star,counts:{[stageRegion(key)]:1},occurrences:1,stage:true})))||[];
  }
  function parkWear(star,people,programs){
    // Only the performer pays health/cleanliness wear; interactors never lose health or cleanliness.
    // Programmes times interactors used to drain everything at once; one show now costs each part at most PARK_WEAR health.
    const rows=window.M3174ProfileHealth?.batch(programs.map(key=>
      ({person:star,counts:{[parkPrograms[key].region]:Math.max(1,people.length)},stage:true})))||[];
    const ease=cost=>cost&&{...cost,health:Math.min(PARK_WEAR,cost.health)};
    return rows.map(([person,loss])=>[person,{...loss,overall:ease(loss.overall),
      parts:Object.fromEntries(Object.entries(loss.parts||{}).map(([id,cost])=>[id,ease(cost)]))}]);
  }
  const PARK_WEAR=30;
  // Why this guest cannot interact in the chosen park programmes, naming the person; '' when fine.
  function guestBlock(e,star,guest,programs){
    const contacts=programs.filter(isPark).flatMap(parkContacts);
    if(!contacts.length)return '';
    if(contacts.includes('vaginal')&&star.gender!=='F'&&guest.gender!=='F')return guest.name+'：所选节目需要一方为女性';
    if(window.FamilyLife?.related(e,star.id,guest.id))return guest.name+'：与表演者有亲缘关系';
    if(!window.M3Experience.allowed(e,star,guest))return guest.name+'：有一方目前不接受互动';
    if(!window.RelationshipOrientation?.mutual(star,guest))return guest.name+'：与表演者取向不合';
    return catalogue.healthBlock(e,[star,guest],{types:contacts,activity:'park_stage'})||'';
  }
  const programBlock=(e,star,key)=>isPark(key)&&parkContacts(key).length?
    catalogue.healthBlock(e,[star],{types:parkContacts(key),activity:'park_stage'})||'':'';
  function quote(e,id,programs,audience,interactions){
    const tally=S().summary(e,id).types;
    const rates=bonusRates(e,id);
    return programs.map(type=>{
      const count=(tally.find(x=>x.id===type)?.shows??0n)+1n;
      const single=rate(count);
      const base=single*BigInt(audience+2*interactions);
      const bonuses=Object.fromEntries(Object.entries(rates).map(([key,pct])=>[key,base*BigInt(pct)/100n]));
      return {type,count,total:base+Object.values(bonuses).reduce((a,b)=>a+b,0n),single,bonuses};
    });
  }
  function finishPark(c,{mode,programs,star,watch,interact,byId,serial}){
    const e=c.e,s=e.state,health=window.M3174ProfileHealth,people=interact.map(id=>byId.get(id));
    const contacts=programs.flatMap(parkContacts);
    if(contacts.length&&!people.length)return fail('所选互动节目至少需要一位另行确认的实际互动者。');
    if(contacts.length)for(const guest of people){
      const block=guestBlock(e,star,guest,programs);
      if(block)return fail(block+(/[。！]$/.test(block)?'':'，请调整互动名单。'));
    }
    // The performer pays body wear once per real participant; a solo show still has one base wear.
    // Pure watchers never consume health or cleanliness and never count as interaction.
    const n=people.length,worn=parkWear(star,people,programs);
    const warning=health?.checkWear(e,worn,{confirmLow:true});
    if(warning)return fail(warning);
    const priorStats=s.m393PerformanceStats,priorReceipt=s.m394Theatre,priorXP=s.m36Experience;
    let next=priorStats;
    for(const key of programs){
      next=S().nextState(next,{id:star.id,receipt:'park-'+serial+'-'+key,type:key,label:types[key],
        audience:watch.length,interactions:n,completed:true});
      if(!next)return fail('本场已结算，未重复计次。');
      for(const id of [...watch,...interact]){
        next=S().nextVisitorState(next,{id,type:key,label:types[key],interacted:interact.includes(id)});
        if(!next)return fail('本场未能登记观演记录。');
      }
    }
    const roster=window.FamilyLife.roster(e),fields=['intimacyStatus','intimacyConfirmed','sexualHistoryLocked'];
    const touched=new Set([star,...people].flatMap(p=>[p,...(roster.get(p.id)||[])]));
    const oldPeople=[...touched].map(p=>[p,fields.map(k=>[k,Object.hasOwn(p,k),p[k]])]);
    let undoHealth=()=>{};
    const rollback=()=>{
      undoHealth();
      const old={m36Experience:priorXP,m393PerformanceStats:priorStats,m394Theatre:priorReceipt};
      for(const [k,v] of Object.entries(old)){if(v===undefined)delete s[k];else s[k]=v;}
      for(const [person,prior] of oldPeople)for(const [k,had,v] of prior){if(had)person[k]=v;else delete person[k];}
      return fail('未完成存档，状态和次数均未变动。');
    };
    const applyPark=()=>{
      s.m36Experience={...priorXP};
      const categoryCounts={};
      for(const type of contacts)categoryCounts[type]=(categoryCounts[type]||0)+1;
      const sessionPeers={id:star.id,count:new Set(people.map(p=>p.id)).size};
      if(contacts.length)for(const [i,guest] of people.entries()){
        const clubActCounts=categoryCounts;
        if(!window.PrivateHistory.recordMany(e,[star,guest],{activity:'park_stage',clubActCounts,occurrences:contacts.length,
          sessionPeers,groupSkipIds:i?[star.id]:[]}))return fail('本场记录失败。');
      }
      const exposure=parkExposure(programs)*n;
      catalogue.recordStageExposure(e,star.id,exposure);
      undoHealth=health?.applyBatch(worn)??(()=>{});
      const receipt={serial,owner:c.a.id,day:c.day,venue:'park',mode,star:star.name,charge:0,wage:0,
        shows:programs.length,audience:watch.length*programs.length,interactions:n*programs.length,
        uniqueInteractors:n,parkExposure:exposure,
        parkBreakdown:Object.fromEntries(Object.entries(categoryCounts).map(([k,qty])=>[k,qty*(mode==='perform'?n:1)])),
        lines:programs.map(key=>({label:types[key],total:0}))};
      s.m393PerformanceStats=next;s.m394Theatre={serial,receipt};
      window.M3Settlement?.note(e,[c.a],'公园小剧场结算',true);
      if(mode==='watch'&&!interact.length)window.A5AdultDesk?.watchVenue?.(c.a.id,'park');
      if(mode==='perform')window.A5AdultDesk?.noteMain?.(c.a,'theatre');
      return {ok:true,receipt};
    };
    if(window.R4Tx?.runBatch){
      const out=window.R4Tx.runBatch('park_stage',{
        lockKey:'park:'+c.a.id+':'+serial,
        apply:applyPark,save:()=>N().save(),onRollback:rollback,failMsg:'未完成存档，状态和次数均未变动。'
      });
      return out.ok?out:fail(out.message||out.msg);
    }
    try {
      const result=applyPark();
      return result.ok&&N().save()===true?result:rollback();
    } catch {return rollback();}
  }
  function finish(view){
    const expected=view?.stamp,c=context(expected?.venue??'nightclub');
    if(!c||!expected||expected.day!==c.day||expected.id!==c.a.id||expected.serial!==(c.last?.serial??0))
      return fail('页面已过期或本场已经结算，请重新打开剧场。');
    const {mode,programs,confirmed,lead}=view;
    if(mode==='perform'){
      const a5=window.A5AdultDesk?.guardMain?.(c.a,'theatre');
      if(a5)return fail(a5);
    }
    if(!allTypes(programs,c.venue)||!uniq(confirmed))return fail('请选择本场地开放的节目，并逐人确认。');
    const byId=new Map(N().people().map(p=>[p.id,p]));
    let star,watch,interact,charge=0;
    if(mode==='perform'){
      if(!performer(c.a,c.venue))return fail(eligibilityNote(c.venue));
      if(!mayPerform(c.a,c.venue))return fail('请先在个人设置开启本人登台。');
      const audience=view.audience;
      star=c.a;interact=view.interact;
      if(!uniq(audience)||audience.length<1||audience.length>max||!uniq(interact)||
        !interact.every(id=>audience.includes(id)))return fail('请选择 1–12 位观众，互动名单须从已选观众里勾选。');
      if(audience.some(id=>id===star.id||!adult(byId.get(id))))return fail('名单中有角色已不可参加。');
      watch=audience.filter(id=>!interact.includes(id));
    }else if(mode==='watch'){
      star=byId.get(lead);
      if(!star||star.id===c.a.id)return fail('请选择一位演员和至少一个节目。');
      const joins=view.join===true;
      watch=joins?[]:[c.a.id];interact=joins?[c.a.id]:[];charge=(price+(joins?surcharge:0))*programs.length;
    }else return fail('请先选择参与身份。');
    if(!mayAppear(star,c.venue))return fail('所选演员已不符合登台条件，请重新选择。');
    const allowed=new Set(programsFor(c.e,star.id,c.venue).map(([key])=>key));
    if(!programs.every(key=>allowed.has(key)))return fail('演员未勾选该节目，未扣费或计次。');
    if(interact.length&&(!canInteract(star)||interact.some(id=>!canInteract(byId.get(id)))))return fail('有角色未开放互动，只能选择观看。');
    const participants=[star.id,...watch,...interact];
    if(confirmed.length!==participants.length||!participants.every(id=>confirmed.includes(id)))return fail('请让每位参与者分别确认，未确认不会扣费或计次。');
    const serial=(c.last?.serial??0)+1,s=c.e.state,stats=s.m393PerformanceStats;
    if(!Number.isSafeInteger(serial)||serial<1)return fail('当前场次编号无效，无法结算。');
    if(c.venue==='park')return finishPark(c,{mode,programs,star,watch,interact,byId,serial});
    const lines=quote(c.e,star.id,programs,watch.length,interact.length);
    const wage=lines.reduce((a,r)=>a+r.total,0n);
    if(wage>maxMoney)return fail('本场收入超过个人钱包上限，无法结算。');
    let next=stats;
    for(const row of lines){
      next=S().nextState(next,{id:star.id,receipt:'theatre-'+serial+'-'+row.type,type:row.type,label:types[row.type],
        audience:watch.length,interactions:interact.length,completed:true});
      if(!next)return fail('本场已登记，不会重复结算。');
      for(const id of [...watch,...interact]){
        next=S().nextVisitorState(next,{id,type:row.type,label:types[row.type],interacted:interact.includes(id)});
        if(!next)return fail('本场观众记录无法登记，未扣费。');
      }
    }
    const health=window.M3174ProfileHealth;
    const wear=theatreWear(star,interact.map(id=>byId.get(id)),programs);
    const warning=health?.checkWear(c.e,wear,{confirmLow:true});
    if(warning)return fail(warning);
    const personal={source:'personal'},marketProps=c.venue==='market'&&interact.length?propTotal(programs):0;
    const costs=new Map(interact.filter(()=>marketProps>0).map(id=>[id,marketProps]));
    if(charge)costs.set(c.a.id,charge+(costs.get(c.a.id)||0));
    if([...costs].some(([id,cost])=>N().balance(id,'personal')<cost))
      return fail(mode==='watch'?'个人钱包余额不足 '+yen(costs.get(c.a.id))+'。':'有互动者的个人钱包余额不足以支付道具费；可改为仅观看。');
    const snapshots=new Map([...new Set([...costs.keys(),star.id])].map(id=>{
      const p=N().profile(id);return [p,p.personalBalance];
    }));
    const undo=()=>{for(const [p,before] of snapshots)p.personalBalance=before;};
    const prior=s.m394Theatre,priorXP=s.m36Experience,
      bonuses=Object.fromEntries(Object.keys(bonusLabels).map(key=>[key,Number(lines.reduce((sum,r)=>sum+r.bonuses[key],0n))]));
    let undoHealth=()=>{},receipt=null;
    const rollbackAll=()=>{
      undoHealth();undo();
      if(priorXP===undefined)delete s.m36Experience;else s.m36Experience=priorXP;
      if(stats===undefined)delete s.m393PerformanceStats;else s.m393PerformanceStats=stats;
      if(prior===undefined)delete s.m394Theatre;else s.m394Theatre=prior;
    };
    const commitShow=()=>{
      for(const [id,cost] of costs)if(!N().pay(cost,id,personal)){
        undo();return fail('付款未完成，未扣费或计次。');
      }
      if(!N().credit(Number(wage),star.id,{...personal,ledger:'stage75'})){undo();return fail('演员的个人钱包无法收款，未扣费。');}
      charge=costs.get(c.a.id)||0;
      receipt={serial,owner:c.a.id,day:c.day,venue:c.venue,mode,star:star.name,charge,wage:Number(wage),
        shows:lines.length,bonuses,...(marketProps?{propFee:marketProps,propPayers:interact.length}:{}),audience:watch.length*lines.length,interactions:interact.length*lines.length,
        lines:lines.map(r=>({label:types[r.type],count:r.count.toString(),single:r.single.toString(),total:Number(r.total)}))};
      for(const key of programs)for(const type of stageCategories[key]||[]){
        catalogue.recordStageCategory(c.e,star.id,type,1);
      }
      undoHealth=health?.applyBatch(wear)??(()=>{});
      s.m393PerformanceStats=next;s.m394Theatre={serial,receipt};
      window.M3Settlement?.note(c.e,[c.a],'小剧场结算',true);
      if(mode==='watch'&&!interact.length)window.A5AdultDesk?.watchVenue?.(c.a.id,c.venue);
      if(mode==='perform')window.A5AdultDesk?.noteMain?.(c.a,'theatre');
      return {ok:true,receipt};
    };
    if(window.R4Tx?.runBatch){
      const out=window.R4Tx.runBatch('theatre_'+c.venue,{
        lockKey:'theatre:'+c.venue+':'+c.a.id+':'+serial,
        snapshotTargets:[[s,['m36Experience','m393PerformanceStats','m394Theatre']],...[...snapshots.keys()].map(p=>[p,['personalBalance']])],
        apply:commitShow,
        save:()=>N().save(),
        onRollback:rollbackAll,
        failMsg:'存档失败，钱包和统计都未变动。'
      });
      return out.ok?{ok:true,receipt:out.receipt}:fail(out.msg||out.message||'存档失败，钱包和统计都未变动。');
    }
    const res=commitShow();
    if(!res.ok){rollbackAll();return res;}
    let saved=false;
    try{saved=N().save()!==false;}catch{}
    if(!saved){
      rollbackAll();
      return fail('存档失败，钱包和统计都未变动。');
    }
    return {ok:true,receipt};
  }
  function open(ui,back,mode='',receipt=null,venue='nightclub'){
    const c=context(venue),meta=venues[venue]||venues.nightclub,esc=ui.escapeAttr;
    const btn=(id,label,cls='btn-subtle')=>'<button type="button" id="'+id+'" class="'+cls+'">'+label+'</button>';
    const check=(name,value,label)=>'<label class="m390-club-check"><input type="checkbox" name="'+name+'" value="'+esc(value)+'"><span>'+esc(label)+'</span></label>';
    const program=(key,label)=>venue==='market'?
      '<label class="m390-club-check"><input type="checkbox" name="program" value="'+esc(key)+'"><span>'+esc(label)+
        '<small data-m3162-prop>互动另付 '+yen(propPrice(key))+'</small></span></label>':check('program',key,label);
    const group=(label,content,cls='')=>'<fieldset class="m390-club-confirm '+cls+'"><legend>'+label+'</legend>'+content+'</fieldset>';
    const card=(p,name,checked=false,why='')=>'<label class="m390-club-check m396-guest-card'+(why?' is-blocked':'')+'" '+(name==='audience'?'data-m396-roster':'')+'>'+
      '<input type="checkbox" name="'+name+'" value="'+esc(p.id)+'" '+(why?'disabled':checked?'checked':'')+'>'+
      '<span class="m396-guest-face" aria-hidden="true">'+(window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true})||'')+'</span>'+
      '<span><strong>'+esc(p.name)+'</strong><small>'+esc(String(p.age))+' 岁 · '+(p.gender==='F'?'女':p.gender==='M'?'男':'未登记')+(why?'<br><em>'+esc(why.replace(p.name+'：',''))+'</em>':'')+'</small></span></label>';
    const people=c?N().people().filter(p=>p.id!==c.a.id&&adult(p)):[];
    const roster=new Map(people.map(p=>[p.id,p]));
    const programs=c?programsFor(c.e,c.a.id,c.venue):[];
    const nav='<div class="m390-club-actions">'+btn('m394Perform','表演者',mode==='perform'?'btn-primary':'btn-subtle')+
      btn('m394Watch','观众',mode==='watch'?'btn-primary':'btn-subtle')+'</div>';
    const ticketNote=venue==='park'?'表演、观看和互动均免费。只按实际确认互动的人数计次，最多可选 12 位到场观众。':venue==='market'?'观看每项 ¥500；互动另加每项 ¥200 和节目旁标示的道具费。仅观看不收道具费，双方确认后才扣费。':
      '观看每项 ¥500，互动每项另加 ¥200。双方确认并结算后才扣费。';
    const select=(id,label,options)=>'<label class="n2-label">'+label+'<select id="'+id+'"><option value="">请选择</option>'+
      options.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')+'</select></label>';
    const savedProgs=new Set(readLastProgs(venue));
    const checkProg=(key,label)=>venue==='market'?
      '<label class="m390-club-check"><input type="checkbox" name="program" value="'+esc(key)+'"'+(savedProgs.has(key)?' checked':'')+'><span>'+esc(label)+
        '<small data-m3162-prop>互动另付 '+yen(propPrice(key))+'</small></span></label>':
      '<label class="m390-club-check"><input type="checkbox" name="program" value="'+esc(key)+'"'+(savedProgs.has(key)?' checked':'')+'><span>'+esc(label)+'</span></label>';
    const progTools='<div class="m390-club-actions">'+btn('m394ProgramsAll','全选节目')+btn('m394ProgramsRand','随机 3 项')+btn('m394ProgramsClear','清空节目')+'</div>';
    const confirmations='<div class="m32188-confirm-wrap" id="m394Confirmations" hidden>'+
      '<details class="m32188-confirm-fold" id="m394ConfirmFold"'+(readLS(CONFIRM_OPEN_KEY,'0')==='1'?' open':'')+'>'+
        '<summary class="m32188-confirm-summary">'+
          '<span class="m32188-confirm-title" id="m394ConfirmSummaryText">逐人确认 · 清醒且自愿</span>'+
          '<button type="button" id="m394ConfirmAll" class="btn-subtle m32188-confirm-all">一键全选</button>'+
        '</summary>'+
        '<div class="m32188-confirm-list" id="m394ConfirmList"></div>'+
      '</details></div>';
    const submit=btn('m394Finish','确认并结算','btn-primary');
    const outfitRx=c?window.M3Clothing?.workshopReaction?.(c.a.id,'theatre'):null;
    const outfitBanner=outfitRx?'<p class="m386-caption">套装联动（'+outfitRx.count+'/'+outfitRx.total+'）：'+esc(outfitRx.text)+'</p>':'';
    let body;
    if(!c)body='<p>仅限成年角色开启成人剧情后参加。'+meta.when+'</p>';
    else if(receipt&&venue==='park')body='<p class="m390-club-feedback" role="status">本场免费 · 表演者 '+esc(receipt.star)+'</p>'+
      '<p>节目 '+receipt.shows+' 项 · 实际互动 '+receipt.uniqueInteractors+' 人 · 只观看不计互动。</p>'+
      '<p>表演者露出记录 +'+receipt.parkExposure+Object.entries(receipt.parkBreakdown||{}).map(([type,count])=>
        ' · 本人'+esc(catalogue.actLabels[type])+'记录 +'+count).join('')+'。</p>'+
      '<ul class="m391-club-types">'+receipt.lines.map(row=>'<li><span>'+esc(row.label)+'</span></li>').join('')+'</ul>'+nav;
    else if(receipt)body='<p class="m390-club-feedback" role="status" style="color:'+(receipt.mode==='perform'?'#1f6e52':'#9e2b25')+'">● '+(receipt.mode==='perform'?'个人钱包到账 '+yen(receipt.wage):'已支付 '+yen(receipt.charge)+' · 演员：'+esc(receipt.star))+'</p>'+
      (receipt.mode==='perform'?'<p>性能力指数 +'+receipt.shows+' 点。</p>'+
        '<ul class="m391-club-types">'+Object.entries(receipt.bonuses||{}).map(([key,sum])=>
        '<li><span>'+bonusLabels[key]+'加成</span><strong style="color:#1f6e52">+'+yen(sum)+'</strong></li>').join('')+'</ul>':'')+
      (receipt.propFee?'<p>道具费 '+(receipt.mode==='perform'?'每位互动者 '+yen(receipt.propFee)+' · '+receipt.propPayers+' 位':yen(receipt.propFee)+'，已包含在实付金额中')+'。</p>':'')+
      '<p>完成 '+receipt.shows+' 场 · 观看 '+(receipt.audience+receipt.interactions)+' 人次 · 互动 '+receipt.interactions+' 次。</p>'+
      '<ul class="m391-club-types">'+receipt.lines.map(x=>'<li><span>'+esc(x.label)+(receipt.mode==='perform'?' · 累计 '+BigInt(x.count).toLocaleString()+' 场':'')+'</span>'+
        (receipt.mode==='perform'?'<strong style="color:#1f6e52">'+yen(x.total)+'</strong>':'')+'</li>').join('')+'</ul>'+nav;
    else if(mode==='perform'){
      body=nav+(!performer(c.a,c.venue)?'<p>'+eligibilityNote(c.venue)+(venue==='park'?' 你仍可免费旁观。</p>':' 你仍可购票当观众。</p>'+btn('m394Career','去劳务市场')):!mayPerform(c.a,c.venue)?'<p>本人登台尚未开启。请先在「个人设置」勾选「允许本人在剧场登台」；你仍然可以当观众。</p>':(venue==='park'?'<p>'+ticketNote+'</p>':'<p>每种节目单独累计。到第 110 场起每满 10 场，观看单价再加 ¥50；互动按同档单价的两倍结算。</p>'+
        '<p class="m386-caption">身体值 600 / 700 / 750 / 825 / 900 各升一档；风骚值、性感值各按 60 / 80 / 100 / 120 升档。每档 +5%，三项分别以原场收入计算。</p>')+
        group('勾选本场节目',programs.length?progTools+'<div class="m3100-program-grid">'+programs.map(([k,v])=>checkProg(k,v)).join('')+'</div>':
          '<p>没有已勾选的节目。请到「我的档案 → 性能力指数 → 性表演类型」选择。</p>')+
        group('观看名单 · 1–12 位','<div class="m396-filters">'+
          '<label class="n2-label">姓名 <input id="m396GuestName" type="search" placeholder="输入姓名"></label>'+
          '<label class="n2-label">性别 <select id="m396GuestGender"><option value="">全部</option><option value="F">女</option><option value="M">男</option></select></label>'+
          '<label class="n2-label">年龄 <select id="m396GuestAge"><option value="">全部</option><option value="18-25">18–25 岁</option><option value="26-35">26–35 岁</option><option value="36-45">36–45 岁</option><option value="46-130">46 岁以上</option></select></label></div>'+
          '<div class="m390-club-actions">'+btn('m394RandomAudience','随机补满 12 人','btn-jade')+'</div>'+
          '<p class="m386-caption" id="m396GuestCount" aria-live="polite"></p>'+
          '<p class="m386-caption" id="m394RandomStatus" role="status" hidden></p>'+
          '<div class="m394-roster">'+people.map(p=>card(p,'audience')).join('')+'</div>'+
          '<div class="m390-club-actions" id="m398AudiencePagination" hidden>'+
            btn('m398AudiencePrev','上一页')+btn('m398AudienceNext','下一页')+'</div>')+
        group('互动名单 · 从已选观众中勾选','<p class="m386-caption">勾选互动的人只记互动，不再重复记为仅观看。</p>'+
          '<div class="m390-club-actions">'+btn('m394SelectInteractions','全选互动名单')+'</div>'+
          '<p class="m386-caption" id="m394InteractionCount" aria-live="polite"></p>'+
          '<div class="m394-roster" id="m396InteractionList"></div>'+
          '<div class="m390-club-actions" id="m394InteractionPages" hidden>'+
            btn('m394InteractionPrev','上一页')+btn('m394InteractionNext','下一页')+'</div>')+
        confirmations+'<p id="m394Quote" class="m390-club-matched m32188-quote-line" aria-live="polite"></p>'+'<div id="m394WearPreview" class="m32188-wear-wrap" hidden></div>'+submit);
    }else if(mode==='watch'){
      const stars=people.filter(p=>mayAppear(p,c.venue)&&programsFor(c.e,p.id,c.venue).length);
      body=nav+'<p>'+ticketNote+'</p>'+(stars.length?
        select('m394Lead','选择演员',stars.map(p=>[p.id,p.name+' · '+p.job]))+
        group('勾选节目 · 可多选',progTools+'<div class="m3100-program-grid" id="m394WatchPrograms"><p class="m386-caption">先选择演员，再勾选想看的节目。</p></div>')+
        check('join','yes',venue==='park'?'所选节目加入互动 · 免费':venue==='market'?'所选节目均加入互动 · 每项加 ¥200 及道具费':'所选节目均加入互动 · 每项加 ¥200')+
        confirmations+'<p id="m394Quote" class="m390-club-matched m32188-quote-line" aria-live="polite"></p>'+'<div id="m394WearPreview" class="m32188-wear-wrap" hidden></div>'+submit:
        '<p>'+meta.now+(venue==='park'?'没有在接受范围里勾选「露出」的成年演员。':'没有符合职业条件的演员，尚未扣费。')+'</p>');
    }else body='<p>选择'+meta.now+'的身份。舞台表演、仅观看和互动分开记账。</p>'+nav+'<p>'+ticketNote+'</p>';
    const stageKpis=c?'<div class="a5-ledger-kpis" aria-label="剧场状态概览"><div><span>个人钱包</span><strong>'+yen(N().balance(c.a.id,'personal'))+'</strong></div><div><span>当前精力</span><strong>'+(N().getEnergy?.(c.a.id)??0)+'</strong></div><div><span>本场节目池</span><strong>'+programs.length+' 项</strong></div></div>':'';
    ui.openModal('<section id="m394Theatre" class="n2-street-panel m390-club m394-theatre"><header class="m390-club-head">'+
      '<h2 class="section-heading">'+meta.title+'</h2>'+btn('m394Back','返回')+'</header><div class="m390-club-body">'+stageKpis+(c?rulesMarkup(venue):'')+outfitBanner+body+
      '<p id="m394Status" class="m390-club-feedback m390-club-warning" role="status" hidden></p></div></section>','n2-street-modal');
    const root=document.getElementById('m394Theatre'),at=id=>root.querySelector('#'+id);
    root.querySelector('[data-m398-show-rules]')?.addEventListener('toggle',ev=>writeLS(RULES_OPEN_KEY,ev.target.open?'1':'0'));
    at('m394Back').onclick=back;
    at('m394Perform')?.addEventListener('click',()=>open(ui,back,'perform',null,venue));
    at('m394Watch')?.addEventListener('click',()=>open(ui,back,'watch',null,venue));
    at('m394Career')?.addEventListener('click',()=>window.N2Street?.openShop(ui,'careers'));
    if(!at('m394Finish'))return;
    at('m394ConfirmFold')?.addEventListener('toggle',ev=>writeLS(CONFIRM_OPEN_KEY,ev.target.open?'1':'0'));
    const savedFilters=readFilters();
    if(at('m396GuestGender')&&savedFilters.gender)at('m396GuestGender').value=savedFilters.gender;
    if(at('m396GuestAge')&&savedFilters.age)at('m396GuestAge').value=savedFilters.age;
    const selected=name=>[...root.querySelectorAll('input[name="'+name+'"]:checked')].map(x=>x.value);
    const value=id=>at(id)?.value??'';
    const input=()=>({mode,stamp:stamp(c),programs:selected('program'),
      audience:selected('audience'),interact:selected('interact'),lead:value('m394Lead'),join:selected('join').length===1,confirmed:selected('confirm')});
    let audiencePage=0, interactionPage=0;
    function filterAudience(reset=false){
      if(reset)audiencePage=0;
      const name=value('m396GuestName').trim().toLocaleLowerCase(),gender=value('m396GuestGender'),age=value('m396GuestAge');
      const [min,maxAge]=age.split('-').map(Number);
      const rows=[...root.querySelectorAll('[data-m396-roster]')];
      const matches=rows.filter(row=>{
        const p=roster.get(row.querySelector('input').value);
        return p&&(!gender||p.gender===gender)&&(!age||(p.age>=min&&p.age<=maxAge))&&
          (!name||String(p.name).toLocaleLowerCase().includes(name));
      });
      const pages=Math.max(1,Math.ceil(matches.length/pageSize));
      audiencePage=Math.max(0,Math.min(audiencePage,pages-1));
      const shown=new Set(matches.slice(audiencePage*pageSize,(audiencePage+1)*pageSize));
      for(const row of rows)row.hidden=!shown.has(row);
      if(at('m398AudiencePagination')){
        at('m398AudiencePagination').hidden=pages<=1;
        at('m398AudiencePrev').disabled=audiencePage===0;
        at('m398AudienceNext').disabled=audiencePage>=pages-1;
      }
      const count=selected('audience').length;
      if(at('m394RandomAudience'))at('m394RandomAudience').disabled=count>=max;
      if(at('m396GuestCount'))at('m396GuestCount').textContent='符合 '+matches.length+' 位 · 已选 '+count+' / '+max+' 位'+
        (pages>1?' · 第 '+(audiencePage+1)+' / '+pages+' 页':'');
    }
    function paginateInteractions(){
      const list=at('m396InteractionList');
      if(!list)return;
      const cards=[...list.querySelectorAll('.m396-guest-card')];
      const pages=Math.max(1,Math.ceil(cards.length/pageSize));
      interactionPage=Math.max(0,Math.min(interactionPage,pages-1));
      cards.forEach((card,i)=>card.hidden=Math.floor(i/pageSize)!==interactionPage);
      const count=selected('interact').length, all=at('m394SelectInteractions');
      const open=cards.filter(card=>!card.querySelector('input').disabled).length;
      all.disabled=open===0;
      all.textContent=open&&count===open?'取消全选':'全选互动名单';
      at('m394InteractionCount').textContent='可选 '+open+' 位 · 已勾选 '+count+' 位'+(open<cards.length?' · '+(cards.length-open)+' 位不符合所选节目':'')+
        (pages>1?' · 第 '+(interactionPage+1)+' / '+pages+' 页':'');
      at('m394InteractionPages').hidden=pages<=1;
      at('m394InteractionPrev').disabled=interactionPage===0;
      at('m394InteractionNext').disabled=interactionPage>=pages-1;
    }
    function syncInteractions(){
      const list=at('m396InteractionList');
      if(!list)return;
      const saved=new Set(selected('interact'));
      const peers=selected('audience').map(id=>roster.get(id)).filter(p=>p&&canInteract(p)&&canInteract(c.a));
      const picked=selected('program'),why=new Map(peers.map(p=>[p.id,venue==='park'?guestBlock(c.e,c.a,p,picked):'']));
      // Guests who do not fit stay visible with the reason, but can never be ticked by hand or by 全选.
      peers.sort((x,y)=>Boolean(why.get(x.id))-Boolean(why.get(y.id)));
      list.innerHTML=peers.length?peers.map(p=>card(p,'interact',saved.has(p.id),why.get(p.id))).join(''):
        '<p class="m386-caption">尚无可选互动者。先在观看名单勾选角色。</p>';
      paginateInteractions();
    }
    function sync(rebuild){
      const i=input(),lead=mode==='perform'?c.a:roster.get(i.lead);
      const join=root.querySelector('[name="join"]');
      if(join){join.disabled=!lead||!canInteract(lead)||!canInteract(c.a);if(join.disabled)join.checked=false;}
      const watch=i.audience.filter(id=>!i.interact.includes(id));
      const ids=mode==='perform'?[c.a.id,...i.audience]:lead?[c.a.id,lead.id]:[];
      const linked=mode==='watch'?(join.checked?1:0):i.interact.length;
      const needsParkPeer=venue==='park'&&i.programs.some(key=>parkPrograms[key]?.contact)&&!linked;
      const valid=Boolean(lead&&allTypes(i.programs,c.venue)&&!needsParkPeer&&
        (mode==='watch'||(i.audience.length>=1&&i.audience.length<=max&&i.interact.every(id=>i.audience.includes(id)))));
      if(rebuild){
        at('m394Confirmations').hidden=!valid;
        at('m394ConfirmList').innerHTML=valid?ids.map(id=>{
          const p=id===c.a.id?c.a:roster.get(id);
          const role=id===lead.id?'表演者':(mode==='watch'?join.checked:i.interact.includes(id))?'互动者':'仅观看';
          return check('confirm',id,p.name+' · '+role+' · 本人确认');
        }).join(''):'';
        const props=venue==='market'?propTotal(i.programs):0;
        at('m394Quote').textContent=venue==='park'?
          (needsParkPeer?'所选互动节目需至少一位实际互动者。':'免费 · 已选 '+linked+' 位互动者 · 表演者露出预计 +'+linked*parkExposure(i.programs)):
          mode==='watch'?'已选 '+i.programs.length+' 项 · 合计 '+yen(i.programs.length*(price+(join.checked?surcharge:0))+(join.checked?props:0))+
          (join.checked&&props?'（含道具费 '+yen(props)+'）':''):
          valid?'本场预计收入 '+yen(quote(c.e,c.a.id,i.programs,watch.length,i.interact.length).reduce((a,r)=>a+r.total,0n))+
            (props&&i.interact.length?' · 每位互动者另付道具费 '+yen(props):''):
            '已选 '+i.audience.length+' 位观众、'+i.interact.length+' 位互动者';
        const wearBox=at('m394WearPreview');
        if(wearBox){
          const wasOpen=Boolean(wearBox.querySelector('details[open]'));
          const health=window.M3174ProfileHealth;
          const peers=valid?(mode==='watch'?(join.checked?[c.a]:[]):i.interact.map(id=>roster.get(id))).filter(Boolean):[];
          const wear=valid?(venue==='park'?parkWear(lead,peers,i.programs):theatreWear(lead,peers,i.programs)):[];
          const openPeople=new Set([...wearBox.querySelectorAll('details.m321811-wear-person[open]')].map(d=>d.dataset.personId));
          const groups=[];
          let hasLow=false;
          if(health&&wear.length){
            for(const [person,loss] of wear){
              if(!person||!loss)continue;
              const state=health.read(c.e,person.id);
              if(!state)continue;
              const rows=[];let low=false;
              for(const [id,label,value,clean,cost] of [['overall','个人',state.overall,state.overallCleanliness,loss.overall],
                ...state.parts.map(pt=>[pt.id,pt.label,pt.value,pt.cleanliness,loss.parts?.[pt.id]])]){
                if(!cost||(!cost.health&&!cost.clean))continue;
                const after=Math.max(0,value-cost.health),tidy=Math.max(0,clean-cost.clean);
                if(cost.health&&after<20){hasLow=true;low=true;}
                rows.push({label,value,clean,healthLoss:cost.health,cleanLoss:cost.clean,after,tidy});
              }
              if(rows.length)groups.push({id:String(person.id),name:person.name,rows,low});
            }
          }
          if(groups.length){
            wearBox.hidden=false;
            const totalRows=groups.reduce((s,g)=>s+g.rows.length,0);
            const meta=(groups.length===1?esc(groups[0].name)+' · '+totalRows+' 项':groups.length+' 人 · '+totalRows+' 项')+(hasLow?'<span class="m32188-wear-low"> · 健康偏低</span>':'');
            const renderItems=rows=>'<div class="m32188-wear-grid">'+rows.map(r=>{
              const parts=[];
              if(r.healthLoss)parts.push('<span class="'+(r.after<20?'m32188-wear-low':'')+'">健康 '+r.value+'→'+r.after+'</span>');
              if(r.cleanLoss)parts.push('<span>整洁 '+r.clean+'→'+r.tidy+'</span>');
              return '<div class="m32188-wear-row"><strong>'+esc(r.label)+'</strong><span>'+parts.join(' · ')+'</span></div>';
            }).join('')+'</div>';
            const inner=groups.length===1
              ?'<div class="m32189-wear-person" style="padding:8px 10px 10px;border-top:1px solid #e5d9ca;"><div class="m32189-wear-name">'+esc(groups[0].name)+' · '+groups[0].rows.length+' 项'+(groups[0].low?'<span class="m32188-wear-low"> · 健康偏低</span>':'')+'</div>'+renderItems(groups[0].rows)+'</div>'
              :'<div class="m32189-wear-body">'+groups.map(g=>'<details class="m321811-wear-person" data-person-id="'+esc(g.id)+'"'+(openPeople.has(g.id)?' open':'')+'>'+
                '<summary class="m321811-wear-person-summary"><span>'+esc(g.name)+'</span><span class="m32189-wear-meta">'+g.rows.length+' 项'+(g.low?'<span class="m32188-wear-low"> · 健康偏低</span>':'')+'</span></summary>'+
                renderItems(g.rows)+'</details>').join('')+'</div>';
            wearBox.innerHTML='<details class="m32188-wear-fold"'+(wasOpen?' open':'')+'>'+
              '<summary class="m32188-wear-summary"><span class="m32188-wear-title">扣减预览 · 表演者</span><span class="m32188-wear-meta">'+meta+'</span></summary>'+
              inner+'</details>';
          }else{
            wearBox.hidden=true;wearBox.innerHTML='';
          }
        }
      }
      const confirmBoxes=[...root.querySelectorAll('input[name="confirm"]')];
      const confirmDone=confirmBoxes.filter(x=>x.checked).length;
      const confirmTotal=confirmBoxes.length;
      const summaryText=at('m394ConfirmSummaryText');
      if(summaryText)summaryText.textContent='逐人确认 · 清醒且自愿（已确认 '+confirmDone+'/'+confirmTotal+'）';
      const confirmAll=at('m394ConfirmAll');
      if(confirmAll){
        confirmAll.disabled=confirmTotal===0;
        confirmAll.textContent=confirmTotal>0&&confirmDone===confirmTotal?'取消全选':'一键全选';
      }
      at('m394Finish').disabled=!valid||confirmDone!==ids.length;
    }
    root.addEventListener('change',ev=>{
      const t=ev.target;
      if(t===at('m394Lead')){
        const list=at('m394WatchPrograms'),lead=roster.get(t.value);
        const programs=lead?programsFor(c.e,lead.id,c.venue):[];
        list.innerHTML=programs.length?programs.map(([key,label])=>checkProg(key,label)).join(''):
          '<p class="m386-caption">'+(lead?'这位演员暂未开放节目。':'先选择演员，再勾选想看的节目。')+'</p>';
        root.querySelector('[name="join"]').checked=false;
      }
      if(t===at('m396GuestGender')||t===at('m396GuestAge')||t===at('m396GuestName')){
        writeLS(FILTER_KEY,JSON.stringify({gender:value('m396GuestGender'),age:value('m396GuestAge')}));
        filterAudience(true);return;
      }
      if(t.name==='audience'){
        if(t.checked&&selected('audience').length>max)t.checked=false;
        filterAudience();syncInteractions();
      }
      if(t.name==='program')syncInteractions();
      if(t.name==='interact')paginateInteractions();
      if(t.name==='audience'&&at('m394RandomStatus'))at('m394RandomStatus').hidden=true;
      at('m394Status').hidden=true;
      sync(t.name!=='confirm');
    });
    let searchTimer=null;
    at('m396GuestName')?.addEventListener('input',()=>{
      if(searchTimer)clearTimeout(searchTimer);
      searchTimer=setTimeout(()=>{if(root.isConnected)filterAudience(true);},120);
    });
    const bulkPrograms=checked=>{
      if(!root.isConnected)return;
      const rows=[...root.querySelectorAll('input[name="program"]')];
      if(!rows.length)return;
      const star=mode==='perform'?c.a:roster.get(value('m394Lead')),skipped=[];
      for(const row of rows){
        const why=checked&&star?programBlock(c.e,star,row.value):'';
        row.checked=checked&&!why;
        if(why)skipped.push([types[row.value],why]);
      }
      at('m394Status').hidden=!skipped.length;
      if(skipped.length)at('m394Status').textContent='已跳过 '+skipped.length+' 项（'+skipped.map(x=>x[0]).join('、')+'）：'+skipped[0][1];
      syncInteractions();sync(true);
    };
    at('m394ProgramsAll')?.addEventListener('click',()=>bulkPrograms(true));
    at('m394ProgramsClear')?.addEventListener('click',()=>bulkPrograms(false));
    at('m394ProgramsRand')?.addEventListener('click',()=>{
      const rows=[...root.querySelectorAll('input[name="program"]')];
      const star=mode==='perform'?c.a:roster.get(value('m394Lead'));
      const pool=rows.filter(r=>!(star&&programBlock(c.e,star,r.value)));
      for(const r of rows)r.checked=false;
      for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
      for(const r of pool.slice(0,3))r.checked=true;
      at('m394Status').hidden=true;
      syncInteractions();sync(true);
    });
    at('m398AudiencePrev')?.addEventListener('click',()=>{audiencePage--;filterAudience();});
    at('m398AudienceNext')?.addEventListener('click',()=>{audiencePage++;filterAudience();});
    at('m394InteractionPrev')?.addEventListener('click',()=>{interactionPage--;paginateInteractions();});
    at('m394InteractionNext')?.addEventListener('click',()=>{interactionPage++;paginateInteractions();});
    at('m394ConfirmAll')?.addEventListener('click',ev=>{
      ev.preventDefault();ev.stopPropagation();
      if(!root.isConnected)return;
      const rows=[...root.querySelectorAll('input[name="confirm"]')];
      if(!rows.length)return;
      const checked=rows.some(row=>!row.checked);
      for(const row of rows)row.checked=checked;
      at('m394Status').hidden=true;
      sync(false);
    });
    at('m394SelectInteractions')?.addEventListener('click',()=>{
      if(!root.isConnected)return;
      const rows=[...root.querySelectorAll('input[name="interact"]:not(:disabled)')];
      if(!rows.length)return;
      const checked=rows.some(row=>!row.checked);
      for(const row of rows)row.checked=checked;
      at('m394Status').hidden=true;
      paginateInteractions();sync(true);
    });
    at('m394RandomAudience')?.addEventListener('click',()=>{
      const current=context(venue);
      if(!root.isConnected||current?.a.id!==c.a.id||current.day!==c.day)return;
      const gender=value('m396GuestGender'),age=value('m396GuestAge');
      const [minAge,maxAge]=age?age.split('-').map(Number):[0,0];
      const live=new Set(N().people().filter(p=>p.id!==c.a.id&&adult(p)&&(!gender||p.gender===gender)&&(!age||(p.age>=minAge&&p.age<=maxAge))).map(p=>p.id));
      const rows=[...root.querySelectorAll('input[name="audience"]')];
      const status=at('m394RandomStatus');
      const available=rows.filter(choice=>!choice.checked&&live.has(choice.value));
      const added=Math.min(available.length,max-selected('audience').length);
      for(let i=available.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [available[i],available[j]]=[available[j],available[i]];
      }
      // Fill with guests who can also interact in the chosen park programmes first.
      if(venue==='park'){
        const picked=selected('program'),bad=new Set(available.filter(x=>guestBlock(c.e,c.a,roster.get(x.value),picked)).map(x=>x.value));
        available.sort((x,y)=>bad.has(x.value)-bad.has(y.value));
      }
      for(const row of available.slice(0,added))row.checked=true;
      const gLabel=gender==='M'?'男':gender==='F'?'女':'';
      const count=selected('audience').length;
      status.textContent=count===max?'已'+(gLabel?'按「'+gLabel+'」':'')+'随机补入 '+added+' 位，名单已满。':'已'+(gLabel?'按「'+gLabel+'」':'')+'补入 '+added+' 位。可用'+(gLabel?'「'+gLabel+'」':'')+'观众不足，目前 '+count+' / '+max+' 位。';
      status.hidden=false;
      filterAudience();
      if(added){syncInteractions();sync(true);}
    });
    at('m394Finish').onclick=()=>{
      if(!root.isConnected)return;
      const payload=input();
      const runFinish=()=>{
        const result=finish(payload);
        if(result.ok){
          writeLS(LAST_PROGS_KEY+venue,JSON.stringify(payload.programs));
          open(ui,back,mode,result.receipt,venue);
        }
        else{at('m394Status').textContent=result.message;at('m394Status').hidden=false;}
      };
      const health=window.M3174ProfileHealth;
      const lead=mode==='perform'?c.a:roster.get(payload.lead);
      // Settle what cannot go ahead first, so the risk notice never says "continue" right before a refusal.
      if(lead&&venue==='park'){
        const guests=mode==='watch'?(payload.join?[c.a]:[]):payload.interact.map(id=>roster.get(id)).filter(Boolean);
        const why=guests.map(p=>guestBlock(c.e,lead,p,payload.programs)).find(Boolean);
        if(why){at('m394Status').textContent=why;at('m394Status').hidden=false;return;}
      }
      if(lead&&payload.programs?.length&&health?.confirmLowWearDialog){
        const peers=(mode==='watch'?(payload.join?[c.a]:[]):payload.interact.map(id=>roster.get(id))).filter(Boolean);
        const wear=venue==='park'?parkWear(lead,peers,payload.programs):theatreWear(lead,peers,payload.programs);
        health.confirmLowWearDialog(root,c.e,wear,runFinish);
        return;
      }
      runFinish();
    };
    filterAudience();syncInteractions();sync(true);
  }
  window.M394Theatre=Object.freeze({open,openBackroom:(ui,back)=>open(ui,back,'',null,'backroom'),openMarket:(ui,back)=>open(ui,back,'',null,'market'),openPark:(ui,back)=>open(ui,back,'',null,'park'),finish,rate,quote,bonusRates,canPerform:performer,settingsMarkup,bindSettings});
})();
