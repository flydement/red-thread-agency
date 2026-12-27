'use strict';
(()=>{
  const E=()=>window.GameEngine;
  const uniq=(xs)=>[...new Set(xs)];
  const playable=p=>Boolean(p?.id&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&
    !['dead','deceased','archived','arrested','ordained'].includes(p.status)&&
    !window.MonasticLife?.isUnavailable?.(E(),p.id));
  // A single render can read the roster hundreds of times. Never retain it across actions.
  let rendering=null;
  const people=()=>rendering?.list||[...window.FamilyLife.roster(E()).values()].map(list=>list.find(playable)).filter(Boolean);
  const lookup=id=>rendering?rendering.byId.get(id):people().find(p=>p.id===id);
  function withRoster(fn,{includeAgency=false}={}){
    if(rendering||!includeAgency&&!selectedId())return fn();
    const list=people();
    rendering={list,byId:new Map(list.map(p=>[p.id,p]))};
    try{return fn();}finally{rendering=null;}
  }
  // Build relationship indexes only for a synchronous read. A mutation (such as
  // a promotion from friends to dating) must be followed by a fresh directory.
  function withDirectory(fn){
    return withRoster(()=>{
      if(!rendering||rendering.directory)return fn();
      const s=E().state,owner=actor()?.id,roles=new Map();
      const put=(id,label)=>{if(id&&!roles.has(id))roles.set(id,label);};
      for(const [rows,label] of [[s.marriages,'已婚'],[s.dating,'交往'],[s.friends,'朋友']]){
        for(const pair of rows||[]){
          if(!pair||rows===s.marriages&&E().isMarriageArchived(pair))continue;
          put(pair.male?.id,label);put(pair.female?.id,label);
        }
      }
      for(const p of s.members||[])put(p?.id,'在册');
      if(owner)for(const t of window.PrivateCompanion?.linked?.(E(),owner)||[])put(t.person?.id,'私密伴侣');
      for(const t of s.privateCompanionThreads||[])put(t?.guest?.id,'街坊');
      const mates=new Set(owner?listRelationMates(owner).map(p=>p.id):[]);
      rendering.directory={owner,roles,mates};
      try{return fn();}finally{delete rendering.directory;}
    });
  }
  const data=()=>{
    const s=E().state;
    if(!s.n2||typeof s.n2!=='object'||Array.isArray(s.n2))s.n2={};
    if(!s.n2.profiles||typeof s.n2.profiles!=='object'||Array.isArray(s.n2.profiles))s.n2.profiles={};
    if(!s.n2.rapport||typeof s.n2.rapport!=='object'||Array.isArray(s.n2.rapport))s.n2.rapport={};
    return s.n2;
  };
  const selectedId=()=>E().state?.n2?.actorId||'';
  let settingsActor=null;
  const actor=()=>settingsActor||(selectedId()?lookup(selectedId())||null:null);
  function asSettingsActor(a,fn){const previous=settingsActor;settingsActor=a;try{return fn();}finally{settingsActor=previous;}}
  const money=()=>Number.isFinite(E().state?.money)?E().state.money:0;
  const walletMode=(id=actor()?.id)=>E().state?.n2?.profiles?.['p:'+id]?.walletSource==='shared'?'shared':'personal';
  const walletLabel=(id=actor()?.id)=>walletMode(id)==='shared'?'共用钱包':'个人钱包';
  const startingFunds=p=>({1:10000,2:20000,3:35000,4:55000}[p?.wealthTier]??20000);
  const liquidity=amount=>amount>=35000?'宽裕':amount>=15000?'稳健':amount>=5000?'一般':'紧张';
  const clamp=(n,lo,hi,fallback)=>Number.isFinite(n)?Math.min(hi,Math.max(lo,Math.round(n))):fallback;
  const profile=id=>{
    const key='p:'+id,d=data().profiles;
    if(!Object.hasOwn(d,key)||!d[key]||typeof d[key]!=='object'||Array.isArray(d[key]))d[key]={};
    const p=d[key],person=lookup(id);
    // Migrate existing savings exactly once; only new wallets are seeded by wealth tier.
    const walletField=Object.getOwnPropertyDescriptor(p,'balance');
    if(!Number.isFinite(p.personalBalance))
      p.personalBalance=clamp(walletField?.value??p.legacyBalance,0,1e9,startingFunds(person));
    if(!walletField?.get){
      Object.defineProperty(p,'balance',{get:()=>walletMode(id)==='shared'?money():p.personalBalance,
        enumerable:false,configurable:true});
    }
    p.charm=clamp(p.charm,0,100,person?.charm??50);
    p.appeal=clamp(p.appeal,0,100,person?.appeal??50);
    p.flirt=clamp(p.flirt,0,100,person?.flirt??0);
    const legacyCount=k=>window.M3117ArchiveReset?.legacyCounter(E(),person,k)??person?.[k];
    p.hotelCount=clamp(p.hotelCount,0,1e6,legacyCount('hotelCount')??0);
    p.energy=clamp(p.energy,-100,100,100);
    p.energyDay=clamp(p.energyDay,0,1e7,0);
    p.hongxingDay=clamp(p.hongxingDay,0,1e7,0);
    p.hongxingCount=clamp(p.hongxingCount,0,100,0);
    p.sellBodyCount=clamp(Math.max(Number(p.sellBodyCount)||0,Number(p.prostitutionCount)||0,Number(legacyCount('sellBodyCount'))||0,Number(legacyCount('prostitutionCount'))||0),0,1e6,0);
    p.bodyFeastCount=clamp(Math.max(Number(p.bodyFeastCount)||0,Number(legacyCount('bodyFeastCount'))||0),0,1e6,0);
    p.fiftyShadesCount=clamp(Math.max(Number(p.fiftyShadesCount)||0,Number(legacyCount('fiftyShadesCount'))||0),0,1e6,0);
    p.sexKeyPurchasedForTraining=p.sexKeyPurchasedForTraining===true;
    p.socialSkill=clamp(p.socialSkill,0,100,50);
    p.lifeSkill=clamp(p.lifeSkill,0,100,50);
    p.contraceptionUntil=clamp(p.contraceptionUntil,0,1e7,0);
    p.sterile=p.sterile===true;
    p.succubusTrainingUntilDay=clamp(p.succubusTrainingUntilDay,0,1e7,0);
    if(!Array.isArray(p.unspokenSecrets))p.unspokenSecrets=[];
    if(!p.items||typeof p.items!=='object'||Array.isArray(p.items))p.items={};
    window.R4DailyPanel?.observe(p,id);
    return p;
  };
  const adultSecretOwner=p=>Boolean(p&&playable(p)&&(window.PrivateHistory?.grown?window.PrivateHistory.grown(p):Number.isFinite(p.age)&&p.age>=18));
  const matchesSecretPeer=p=>adultSecretOwner(p)&&p.ethnicityTag==='黑人';
  const secretIntimacyRules=p=>adultSecretOwner(p)&&window.CountyChronicle?.data(E().state)?.adults===true?
    (E().getUnspokenSecretEntries?.(p)||[]).map(r=>r.effect):[];
  function chosenWorker(id){
    if(!id)return false;
    const p=lookup(id);
    return p?.job==='失足妇女'&&secretIntimacyRules(p).includes('chosen_worker');
  }
  const adultFee=(id,value)=>chosenWorker(id)?Math.ceil(value/2):value;
  const adultRevenue=(id,value)=>chosenWorker(id)?(typeof value==='bigint'?value*2n:value*2):value;
  const ordinaryPregnancyRisk=(mother,rate)=>chosenWorker(mother?.id)?Math.min(rate,.01):rate;
  function privateDiscount(id,participants){
    const peers=[...new Map(participants.filter(p=>p?.id!==id&&adultSecretOwner(p)).map(p=>[p.id,p])).values()];
    if(!peers.length)return 0;
    const rules=secretIntimacyRules(lookup(id));
    if(rules.includes('black_intimacy')&&peers.some(matchesSecretPeer))return .5;
    if(peers.length===1&&rules.includes('partner_intimacy')){
      const e=E(),isPair=row=>row?.male?.id&&row?.female?.id&&[row.male.id,row.female.id].includes(id)&&[row.male.id,row.female.id].includes(peers[0].id);
      if((e.state.marriages||[]).some(m=>isPair(m)&&!e.isMarriageArchived(m))||(e.state.dating||[]).some(isPair))return .5;
    }
    if(peers.length>=2&&rules.includes('open_intimacy'))return .5;
    if((peers.length===1&&rules.includes('quiet_intimacy'))||(peers.length>=2&&rules.includes('group_intimacy')))return .25;
    return 0;
  }
  function privateWearDiscount(id,participants){
    const peers=[...new Map((participants||[]).filter(p=>p?.id!==id&&adultSecretOwner(p)).map(p=>[p.id,p])).values()];
    if(peers.length<2)return 0;
    return secretIntimacyRules(lookup(id)).includes('open_intimacy')?.5:0;
  }
  function privateFlirtBonus(id,key){
    if(key!=='flirt'||!id)return 0;
    const e=E();
    const active=(e.state.marriages||[]).some(m=>m&&!e.isMarriageArchived(m)&&
      (m.outsideRelations||[]).some(r=>r?.person?.id===id&&!r.promoted&&
        ['hidden','open','discovered','pressured'].includes(r.state)&&
        m[r.lead==='female'?'female':'male']?.id!==id&&matchesSecretPeer(m[r.lead==='female'?'female':'male'])));
    return (active&&secretIntimacyRules(lookup(id)).includes('black_intimacy')?5:0)+(chosenWorker(id)?100:0);
  }
  function effectiveStat(id,key){
    const base=Number(profile(id)[key])||0;
    return base+(window.M3Body?.statBonus(id,key)||0)+privateFlirtBonus(id,key);
  }
  function statDisplay(id,key){
    const base=Number(profile(id)[key])||0,gear=window.M3Body?.statBonus(id,key)||0;
    const secret=actor()?.id===id?privateFlirtBonus(id,key):0;
    const parts=[gear?'装备 '+gear:'',secret?'私密加成 '+secret:''].filter(Boolean);
    return parts.length?(base+gear+secret)+'（基础 '+base+' + '+parts.join(' + ')+'）':String(base);
  }
  // 私有属性「天生绝育」：和诊所绝育不同，不能用诊所或沙盒开关恢复，只能移除该属性。
  const infertile=(id,state=E().state)=>{const list=id&&state?.n2?.profiles?.['p:'+id]?.unspokenSecrets;
    return Array.isArray(list)&&list.some(x=>(typeof x==='string'?x:x?.text)==='天生绝育');};
  const protectedAt=(id,state=E().state)=>Boolean(id&&state?.n2?.profiles?.['p:'+id]&&
    (infertile(id,state)||state.n2.profiles['p:'+id].sterile===true||state.n2.profiles['p:'+id].contraceptionUntil>state.day));
  // 诊所绝育或药店避孕才算「使用安全措施」；天生绝育只看当次实际有没有用。
  const contracepted=(id,state=E().state)=>{const p=id&&state?.n2?.profiles?.['p:'+id];return Boolean(p&&(p.sterile===true||p.contraceptionUntil>state.day));};
  const save=()=>{
    if(!E().saveGame())return false;
    try {
      const current=actor(),money=document.getElementById('topMoneyText');
      if(current&&money)money.textContent='¥'+profile(current.id).balance.toLocaleString();
    } catch { console.warn('存档已写入，余额显示未刷新。'); }
    return true;
  };
  const balance=(id=actor()?.id,source=walletMode(id))=>source==='shared'?money():profile(id).personalBalance;
  const pay=(amount,id=actor()?.id,{source=walletMode(id),ledger}={})=>{
    const s=E().state;
    if(!lookup(id)||!Number.isSafeInteger(amount)||amount<0||balance(id,source)<amount)return false;
    if(source==='shared'){s.money-=amount;s.stats.totalExpense=(s.stats.totalExpense||0)+amount;}
    else {const p=profile(id),before=p.personalBalance;p.personalBalance-=amount;window.R4DailyPanel?.note(p,before,p.personalBalance,ledger);}
    window.M3Settlement?.trace(E(),id,source,-amount);
    return true;
  };
  const baseEnergyMax=100, reserveMax=500;
  const energyCap=(id,roster)=>id&&adultSecretOwner(roster?roster.get(id)?.find(playable):lookup(id))&&
    E().getUnspokenSecretEntries(id,roster).some(entry=>entry.effect==='stamina_reserve')?baseEnergyMax+reserveMax:baseEnergyMax;
  const getBaseEnergy=id=>id?profile(id).energy:baseEnergyMax;
  const reserveEnergy=p=>clamp(p.staminaReserve347,0,reserveMax,reserveMax);
  const currentEnergy=(p,max)=>p.energy>0&&max>baseEnergyMax?p.energy+reserveEnergy(p):p.energy;
  const getEnergy=id=>id?currentEnergy(profile(id),energyCap(id)):baseEnergyMax;
  const energyText=(id,ev=getEnergy(id),max=energyCap(id))=>`${ev}/${max}${ev<0?'（濒死）':ev===0?'（已耗尽）':''}`;
  const energyMarkup=(id,showReserve=true)=>{
    const ev=showReserve?getEnergy(id):getBaseEnergy(id),max=showReserve?energyCap(id):baseEnergyMax;
    return `<b${ev<=0?' class="n2-energy-empty"':''}>${energyText(id,ev,max)}</b>`;
  };
  const applyEnergy=(p,val,max)=>{
    const next=Number.isFinite(Number(val))?clamp(Number(val),-100,max,0):0;
    if(next<=0){
      p.energy=next;
      if(max>baseEnergyMax||p.staminaReserve347!==undefined)p.staminaReserve347=0;
    }else if(max===baseEnergyMax){
      p.energy=next;
    }else{
      const cur=currentEnergy(p,max);
      // Spend reserve first; refill the base meter first. Removing the trait
      // hides, but does not refill, its saved reserve.
      const base=next<cur?Math.min(p.energy,next):Math.min(baseEnergyMax,Math.max(0,p.energy)+next-Math.max(0,cur));
      p.energy=base;
      p.staminaReserve347=next-base;
    }
    return next;
  };
  const setEnergy=(id,val)=>id?applyEnergy(profile(id),val,energyCap(id)):0;
  const isNearDeath=id=>Boolean(id&&getEnergy(id)<0);
  const canSpendEnergy=(id,label='此互动')=>{
    const cur=getEnergy(id);
    if(cur<0)return {ok:false,nearDeath:true,msg:'当前处于濒死状态，请先前往医院（华佗诊所）进行起死回生。'};
    if(cur<=0)return {ok:false,msg:`精力已耗尽（0/${energyCap(id)}），休息与进食均无法恢复，无法进行「${label}」。请前往华佗诊所使用「恢复大法（¥500）」。`};
    return {ok:true,current:cur};
  };
  const succubusTrainingRemainingDays=id=>{
    const person=lookup(id);
    if(!person||!(Number(person.age)>=18))return 0;
    const curDay=Number(E().state?.day)||1;
    const until=Number(profile(id).succubusTrainingUntilDay)||0;
    return until>curDay?until-curDay:0;
  };
  const hasSuccubusTraining=id=>succubusTrainingRemainingDays(id)>0;
  const activateSuccubusTraining=(id,days=3)=>{
    const person=lookup(id);
    if(!person||!(Number(person.age)>=18))return {ok:false,msg:'性奴魅魔培训仅限成年角色（18岁及以上）。'};
    const curDay=Number(E().state?.day)||1;
    const p=profile(id);
    const d=Math.max(1,Math.floor(Number(days)||3));
    p.succubusTrainingUntilDay=curDay+d;
    p.succubusTrainingVersion=(Number(p.succubusTrainingVersion)||0)+1;
    p.sexKeyPurchasedForTraining=false;
    save();
    return {ok:true,remaining:d,untilDay:p.succubusTrainingUntilDay,msg:`已启用「性奴魅魔培训」（剩余 ${d} 天）。`};
  };
  function energyCost(id,cost,opts={}){
    const raw=Math.max(0,Math.round(Number(cost)||0));
    const halved=!opts.skipSuccubusHalve&&hasSuccubusTraining(id)&&raw>0;
    const partners=Array.isArray(opts.intimacyPartners)?opts.intimacyPartners:[];
    const secretDiscount=raw>0?(opts.bodyActivity==='intimacy'&&chosenWorker(id) ? .5 : partners.length?privateDiscount(id,partners):0):0;
    const standard=Math.ceil(raw*(1-Math.max(halved ? .5 : 0,secretDiscount)));
    const final=window.M3Body?.cost(id,standard,opts.bodyActivity)??standard;
    const items=opts.bodyActivity==='intimacy'?(Number.isSafeInteger(opts.categoryItems)&&opts.categoryItems>0
      ?opts.categoryItems:window.M386ExperienceDetails?.energyItems(E(),id)??1):1;
    return {cost:final*items,halved,secretDiscount,bodySaved:(standard-final)*items};
  }
  const spendEnergy=(id,cost=5,label='此互动',opts={})=>{
    const cur=getEnergy(id),calc=energyCost(id,cost,opts);
    const next=Math.max(0,cur-calc.cost);
    setEnergy(id,next);
    const spent=cur-next,exhausted=next===0,{halved,secretDiscount,bodySaved}=calc;
    return {ok:true,before:cur,after:next,spent,halved,secretDiscount,bodySaved,exhausted,
      note:`精力 -${spent}${secretDiscount>0&&secretDiscount>=(halved ? .5 : 0)?(secretDiscount===.5?'（私密偏好减半）':'（私密偏好减耗 25%）'):halved?'（魅魔培训减半）':''}${bodySaved?'（身体值减耗 '+bodySaved+'）':''}（${next}/${energyCap(id)}）${exhausted?' · 已耗尽，休息与进食均无法恢复，请前往华佗诊所使用恢复大法（¥500）':''}`};
  };
  const restoreEnergy=(id,amount)=>{
    const cur=getEnergy(id);
    const add=Math.max(0,Math.round(Number(amount)||0));
    const next=cur<=0?cur:Math.min(energyCap(id),cur+add);
    setEnergy(id,next);
    return {before:cur,after:next,gained:next-cur};
  };
  const dailyEnergyRecover=(dayNum)=>{
    const d=data(),curDay=Math.floor(Number(dayNum)||Number(E().state?.day)||1);
    const roster=window.FamilyLife.roster(E());
    for(const [k,p] of Object.entries(d.profiles||{})){
      if(!p||typeof p!=='object'||Array.isArray(p))continue;
      if(Number(p.succubusTrainingUntilDay)>0&&Number(p.succubusTrainingUntilDay)<=curDay)p.succubusTrainingUntilDay=0;
      if(p.energyDay===curDay)continue;
      const id=k.slice(2),max=energyCap(id,roster);
      p.energy=clamp(p.energy,-100,baseEnergyMax,baseEnergyMax);
      const cur=currentEnergy(p,max);
      if(cur>0)applyEnergy(p,cur+(window.M3Body?.benefits(id).overnight??50),max);
      p.energyDay=curDay;
      p.hongxingDay=curDay;
      p.hongxingCount=0;
    }
  };
  const pawnGossipExposureBonus=id=>{
    if(!id)return 0;
    const prof=profile(id);
    const fc=Math.max(0,Math.floor(Number(prof.bodyFeastCount)||0));
    const fs=Math.max(0,Math.floor(Number(prof.fiftyShadesCount)||0));
    if(fs>0)return Math.min(0.90,Math.round((0.45+Math.min(fs,3)*0.12+(fc>0?Math.min(fc,4)*0.05:0))*100)/100);
    return fc>0?Math.min(0.60,Math.round((0.20+Math.min(fc,4)*0.10)*100)/100):0;
  };
  const resolvePawnDisclosure=(personId,{rng=Math.random,kind=null,boostForgiven}={})=>{
    const e=E(),p=profile(personId),me=lookup(personId);
    if(!me||!(Number(me.age)>=18))return {ok:false,msg:'此功能仅限成年角色。'};
    const sell=Math.max(0,Math.floor(Number(p.sellBodyCount)||0),Math.floor(Number(p.prostitutionCount)||0));
    const feast=Math.max(0,Math.floor(Number(p.bodyFeastCount)||0));
    const fifty=Math.max(0,Math.floor(Number(p.fiftyShadesCount)||0));
    const onlySell=kind==='sell_body',onlyFeast=kind==='body_feast',onlyFifty=kind==='fifty_shades';
    const relevantCount=onlySell?sell:onlyFeast?feast:onlyFifty?fifty:(sell+feast+fifty);
    if(relevantCount===0)return {ok:false,msg:onlySell?'暂无卖身经历可供坦白。':onlyFeast?'暂无人体盛宴经历可供坦白。':onlyFifty?'暂无五十度灰经历可供坦白。':'暂无卖身、人体盛宴或五十度灰过往记录可供坦白。'};
    if(!Array.isArray(p.pawnDisclosedPartnerIds))p.pawnDisclosedPartnerIds=[];
    const hasFifty=onlyFifty?fifty>0:(!onlySell&&!onlyFeast&&fifty>0);
    const severe=hasFifty||(onlySell?sell>1:onlyFeast?feast>1:(sell>1||feast>1));
    const bond=[...(e.state.marriages||[]).filter(m=>m&&!e.isMarriageArchived(m)),...(e.state.dating||[])].find(m=>[m?.male?.id,m?.female?.id].includes(personId));
    const openPact=Boolean(window.A5Pact?.free(e,bond));if(openPact)boostForgiven=true;
    const chance=boostForgiven===true?0:hasFifty?0.92:(severe?0.78:0.35);
    const scaled=delta=>openPact?0:boostForgiven===true?Math.round(delta*.22):delta;
    const topicLabel=onlySell?'卖身经历':onlyFeast?'人体盛宴经历':onlyFifty?'五十度灰经历':(hasFifty?'五十度灰/卖身经历':'卖身/人体盛宴经历');
    const summaryText=onlySell?`卖身 ${sell} 次`:onlyFeast?`人体盛宴 ${feast} 次`:onlyFifty?`五十度灰 ${fifty} 次`:(`卖身 ${sell} 次 · 人体盛宴 ${feast} 次`+(fifty>0?` · 五十度灰 ${fifty} 次`:''));
    const logNote=onlySell?`卖身 ${sell} 次`:onlyFeast?`人体盛宴 ${feast} 次`:onlyFifty?`五十度灰 ${fifty} 次`:(`卖身 ${sell} 次 / 人体盛宴 ${feast} 次`+(fifty>0?` / 五十度灰 ${fifty} 次`:''));
    const discKey=spId=>kind?`${kind}:${spId}`:spId;
    const recordLog=spName=>{
      if(!Array.isArray(e.state.n2ThirdPartyLogs))e.state.n2ThirdPartyLogs=[];
      e.state.n2ThirdPartyLogs.push({id:'pawnlog_'+(e.uid++),day:Number(e.state.day)||1,actorId:personId,actorName:me.name,partnerId:'',partnerName:spName,marriageId:'',visibility:'open',action:'pawn_disclose',label:'坦白'+topicLabel,amount:0,ok:true,note:logNote});
    };
    const mar=(e.state.marriages||[]).find(m=>m&&!e.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(personId));
    if(mar){
      const spKey=mar.male?.id===personId?'female':'male';
      const sp=mar[spKey];
      const key=sp?.id?discKey(sp.id):'';
      if(sp?.id&&(p.pawnDisclosedPartnerIds.includes(sp.id)||(key&&p.pawnDisclosedPartnerIds.includes(key))))return {ok:false,already:true,msg:`你已经向配偶「${sp.name}」坦白过${topicLabel}，无需重复告知。`};
      const satD=hasFifty?-55:(severe?-35:-18),patD=hasFifty?-60:(severe?-40:-20);
      const prevSat=clamp(mar.satisfaction,0,100,60);
      mar.satisfaction=clamp(prevSat+scaled(satD),boostForgiven===true&&prevSat>0?1:0,100,prevSat);
      const patObj=e.ensureMarriagePatience?e.ensureMarriagePatience(mar):(mar.spousePatience||={male:70,female:70});
      const prevPat=clamp(patObj[spKey],0,100,70);
      patObj[spKey]=clamp(prevPat+scaled(patD),0,100,prevPat);
      if(key&&!p.pawnDisclosedPartnerIds.includes(key))p.pawnDisclosedPartnerIds.push(key);
      recordLog(sp?.name||'配偶');
      const ended=chance>0&&rng()<chance;
      if(ended&&typeof e.adviseDivorce==='function')e.adviseDivorce(mar.id);
      save();
      return {ok:true,kind:'marriage',topic:kind||'both',severe,ended,divorceChance:chance,partnerId:sp?.id||'',partnerName:sp?.name||'配偶',
        msg:`已向配偶「${sp?.name||'配偶'}」坦白（${summaryText}）。满意度 ${mar.satisfaction-prevSat} · 忍耐度 ${patObj[spKey]-prevPat}${ended?'，对方无法接受并已提出离婚。':boostForgiven===true?'，对方愿意原谅。':'，对方神色凝重，关系岌岌可危。'}`};
    }
    const dat=(e.state.dating||[]).find(d=>d&&[d.male?.id,d.female?.id].includes(personId));
    if(dat){
      const sp=dat.male?.id===personId?dat.female:dat.male;
      const key=sp?.id?discKey(sp.id):'';
      if(sp?.id&&(p.pawnDisclosedPartnerIds.includes(sp.id)||(key&&p.pawnDisclosedPartnerIds.includes(key))))return {ok:false,already:true,msg:`你已经向伴侣「${sp.name}」坦白过${topicLabel}，无需重复告知。`};
      const affD=hasFifty?-55:(severe?-35:-18);
      const prevAff=clamp(dat.affection,0,100,60);
      dat.affection=clamp(prevAff+scaled(affD),boostForgiven===true&&prevAff>0?1:0,100,prevAff);
      if(key&&!p.pawnDisclosedPartnerIds.includes(key))p.pawnDisclosedPartnerIds.push(key);
      recordLog(sp?.name||'恋人');
      const ended=chance>0&&rng()<chance;
      if(ended&&typeof e.breakupDating==='function')e.breakupDating(dat.id,'坦白金钱当铺往事后感情破裂',true);
      save();
      return {ok:true,kind:'dating',topic:kind||'both',severe,ended,divorceChance:chance,partnerId:sp?.id||'',partnerName:sp?.name||'恋人',
        msg:`已向伴侣「${sp?.name||'恋人'}」坦白（${summaryText}）。感情度 ${dat.affection-prevAff}${ended?'，对方无法接受并已提出分手。':boostForgiven===true?'，对方愿意原谅。':'，对方陷入沉默，关系出现裂痕。'}`};
    }
    return {ok:false,kind:'none',topic:kind||'both',severe,ended:false,divorceChance:chance,msg:`当前暂无在任伴侣可供坦白（${summaryText}）。`};
  };
  const credit=(amount,id=actor()?.id,{source=walletMode(id),ledger}={})=>{
    const s=E().state;
    if(!lookup(id)||!Number.isSafeInteger(amount)||amount<0||balance(id,source)+amount>1e9)return false;
    if(source==='shared'){s.money+=amount;s.stats.totalIncome=(s.stats.totalIncome||0)+amount;}
    else {const p=profile(id),before=p.personalBalance;p.personalBalance+=amount;window.R4DailyPanel?.note(p,before,p.personalBalance,ledger);}
    window.M3Settlement?.trace(E(),id,source,amount);
    return true;
  };
  function setWalletMode(id,source){
    if(actor()?.id!==id||!['personal','shared'].includes(source))return false;
    profile(id).walletSource=source;save();return true;
  }
  const listRelationMates=(id)=>{
    const s=E().state;
    const secret=(window.PrivateCompanion?.linked?.(E(),id)||[]).map(x=>x.person);
    const seen=new Set();
    return secret.concat([...(s.friends||[]),...(s.dating||[]),...(s.marriages||[]).filter(m=>!E().isMarriageArchived(m))]
      .flatMap(r=>[r.male,r.female].some(p=>p?.id===id)?[r.male,r.female].filter(p=>p.id!==id):
        (r.outsideRelations||[]).filter(row=>row.person?.id===id).flatMap(row=>
          row.state==='hidden'?[r[row.lead==='female'?'female':'male']]:[r.male,r.female])))
      .filter(p=>p?.id&&!seen.has(p.id)&&seen.add(p.id));
  };
  const bondKey=(a,b)=>JSON.stringify([a,b].sort());
  const rapport=id=>{
    const me=actor()?.id;
    return me&&id&&id!==me?clamp(data().rapport[bondKey(me,id)],0,100,0):0;
  };
  const known=id=>{
    const me=actor()?.id;
    if(!me)return false;
    if(rapport(id))return true;
    const index=rendering?.directory;
    return index?.owner===me?index.mates.has(id):listRelationMates(me).some(p=>p.id===id);
  };
  const peerById=id=>lookup(id)||window.N2Town?.nearby().find(p=>p.id===id);
  const recognize=p=>{
    const a=actor();if(!a||!playable(p)||p.id===a.id||!peerById(p.id))return false;
    const key=bondKey(a.id,p.id);
    if(!data().rapport[key])data().rapport[key]=1;return true;
  };
  const backgroundBonus=(viewer,target)=>clamp(window.RelationshipBackground?.bonus(viewer,target),0,8,0);
  function syncFriend(a,b,value,affection=true){
    const pair=E().state.friends?.find(r=>[r.male.id,r.female.id].includes(a)&&[r.male.id,r.female.id].includes(b));
    if(pair)pair.familiarity=Math.min(100,Math.max(Number(pair.familiarity)||0,value));
    const dating=E().state.dating?.find(r=>[r.male.id,r.female.id].includes(a)&&[r.male.id,r.female.id].includes(b));
    if(dating&&affection)dating.affection=Math.min(100,(Number(dating.affection)||50)+2);
  }
  function gainRapport(peerId,amount,{affection=true}={}){
    const a=actor(),peer=peerById(peerId);
    if(!a||!peer||a.id===peerId||!Number.isFinite(amount)||amount<0)return 0;
    const key=bondKey(a.id,peerId),before=rapport(peerId);
    data().rapport[key]=Math.min(100,before+amount);
    syncFriend(a.id,peerId,data().rapport[key],affection);
    return data().rapport[key]-before;
  }
  function adjustRapport(peerId,amount){
    const a=actor(),peer=peerById(peerId);
    if(!a||!peer||a.id===peerId||!Number.isFinite(amount))return 0;
    const key=bondKey(a.id,peerId),before=Math.max(0,Math.min(100,Number(rapport(peerId))||0));
    const next=Math.max(0,Math.min(100,before+Math.trunc(amount)));
    data().rapport[key]=next;
    syncFriend(a.id,peerId,next);
    return next-before;
  }
  const talk=(p,{limit=Infinity,affection=true}={})=>{
    const a=actor();p=a&&peerById(p?.id);
    if(!p||p.n2TalkPreference===false||a.n2TalkPreference===false||!recognize(p))
      return {ok:false,msg:'对方现在不方便交谈，改天再聊吧。',rapport:0};
    const extra=backgroundBonus(a,p), key=bondKey(a.id,p.id), before=data().rapport[key];
    const skill=Math.max(0,Math.floor((profile(a.id).socialSkill-50)/5));
    const tidy=(window.M3174ProfileHealth?.read(E(),a.id).overallCleanliness??100)<40;
    const gain=Math.min(limit,8+skill+extra),penalty=tidy&&gain>1?1:0;
    const r=Math.min(100,before+gain-penalty), applied=Math.max(0,r-before-8-skill+penalty);
    data().rapport[key]=r;syncFriend(a.id,p.id,r,affection);personalProgress('chat');save();
    return {ok:true,msg:`${a.name}和${p.name}聊了聊，熟悉度 ${r}/100。`+(applied?` 符合本人背景偏好，额外 +${applied}。`:''),rapport:r,tidyPenalty:r>before?penalty:0};
  };
  const careerFee=120;
  const careers=()=>{
    const cfg=window.GAME_CONFIG,a=actor();
    const localCareers=Object.values(cfg.SCENES||{}).flatMap(scene=>{
      const career=scene.localStreetCareer;
      return career&&a?.gender===career.gender&&a.age>=career.minAge&&a.age<=career.maxAge?[career.job]:[];
    });
    return uniq([...Object.values(cfg.JOBS_BY_SCENE||{}).flat(),...localCareers,...(cfg.JOBS_YOUTH||[]),...(cfg.JOBS_SENIOR||[]),
      ...(cfg.POLICE_JOBS||[]),...(cfg.UNDERWORLD_JOBS||[]),...(cfg.CELEBRITY_COMPAT_JOBS||[]),
      '自由职业','无业游民',...(Number.isFinite(a?.age)&&a.age>=18?['裸模']:[]),...(cfg.RARE_OCCUPATIONS||[]).filter(r=>a?.age>=r.minAge&&r.genders.includes(a.gender)).map(r=>r.name)])
      .filter(job=>typeof job==='string').filter(job=>!(cfg.RARE_OCCUPATIONS||[]).some(r=>r.name===job&&!(a?.age>=r.minAge&&r.genders.includes(a.gender)))).sort((a,b)=>a.localeCompare(b,'zh'));
  };
  const setCareer=(job,afterChange)=>{
    const a=actor(),e=E(),cfg=window.GAME_CONFIG;
    if(!a||!careers().includes(job))return {ok:false,msg:'此职业不适用于当前人物。'};
    if(a.job===job)return {ok:false,msg:'当前已经是该职业。'};
    const change=()=>{
    if(!pay(careerFee,a.id))return {ok:false,msg:'当前钱包余额不足，未办理换职。'};
    const old=a.job,rare=(cfg.RARE_OCCUPATIONS||[]).find(r=>r.name===job);
    for(const p of window.FamilyLife.roster(e).get(a.id)||[a]){
      e.recordOccupationHistory(p,old,job,'本人到劳务市场换职');
      p.job=job;p.isRareOccupation=Boolean(rare);p.rareOccName=rare?.name||null;
      if(job!=='明星')delete p.celebTags;
      else p.celebTags=[...(cfg.CELEBRITY_TAGS||[])];
    }
    for(const m of e.state.marriages||[])if(!e.isMarriageArchived(m)){
      const role=['male','female'].find(r=>m[r]?.id===a.id);
      if(role)e.computePartnerJobReaction(m,role,m[role],old,job);
    }
    afterChange?.(a);return {ok:true,msg:`已由 ${old||'未登记'} 换为 ${job}，保留从业记录；已支付 ¥${careerFee} 办理费。`};
    };
    if(typeof afterChange==='function')return window.M3VenueInvites.saveAction(e,change,'换职保存失败。');
    const result=change();if(result.ok)save();return result;
  };
  function hotelPregnancy(a,b,confirmedIds=[],rng=Math.random){
    const e=E(),s=e.state,life=window.FamilyLife,active=actor();
    if(!active||![a?.id,b?.id].includes(active.id)||a?.id===b?.id)return {ok:false,msg:'当前没有有效的同行者。'};
    const pair=[lookup(a?.id),lookup(b?.id)];
    if(!pair.every(Boolean)||!Array.isArray(confirmedIds)||!pair.every(p=>confirmedIds.includes(p.id))||pair.some(p=>p.childPlanPreference===false)||
      life.related(e,a.id,b.id))return {ok:false,msg:'双方未确认接受生育风险，或不符合登记条件。'};
    if(pair.some(p=>protectedAt(p.id)))return {ok:false,msg:'有避孕或绝育保护，本次不会怀孕。'};
    const m=pair.find(p=>life.canStartPregnancy(p)),f=pair.find(p=>life.canFatherBirth(p));
    if(!m||!f||life.pregnancyOccupied(e,m.id,m))return {ok:false,msg:'当前不符合游戏内登记条件，或已有孕期。'};
    if(rng()>=ordinaryPregnancyRisk(m,.2))return {ok:false,msg:'这次没有怀孕。'};
    const current=(s.marriages||[]).find(x=>!e.isMarriageArchived(x)&&[x.male.id,x.female.id].every(id=>pair.some(p=>p.id===id)));
    if(current){
      const msg=window.SpousePregnancy.riskChance(e,current,[m.id,f.id],()=>0);
      save();return {ok:Boolean(current.spousePregnancyPlan),msg};
    }
    for(const p of life.roster(e).get(m.id)||[m]){
      p.isUnmarriedPregnant=true;p.pregnancyDueDay=s.day+270;p.premaritalFather={id:f.id,name:f.name};
    }
    save();return {ok:true,msg:'已登记孕期：270 天后结算，亲生父母按真实角色记录。'};
  }
  const fail=(msg)=>({ok:false,msg});
  function invite(p){
    const e=E(),a=actor(),s=e.state;
    const live=window.N2Town.nearby().find(c=>c.id===p?.id);
    if(!a||!live||lookup(live.id))return fail('只能邀请当前街景中尚未建档的陌生人。');
    if(!(live.age>=18)||live.needsParentConfirm||live.willingness===0||live.n2InvitePreference===false||live.n2TalkPreference===false)return fail('该人物目前不愿或不能登记。');
    if(rapport(live.id)<17)return fail('先聊几句；认识后才能询问对方是否愿意入会。');
    if(Math.random()>=Math.min(.94,.4+rapport(live.id)/200+(live.willingness||60)/250+backgroundBonus(a,live)/100))return fail('对方想再考虑一下，没有收费。');
    const r=e.registerMember(live);
    if(!r.ok)return r;
    const bonus=walletMode(a.id)==='personal'?Math.floor(r.fee*.5):0;
    const received=bonus&&credit(bonus,a.id,{ledger:'referral75'})?bonus:0;
    if(received){s.money-=received;s.stats.totalIncome-=received;}
    save();return {ok:true,msg:received?`对方自愿完成建档。个人收到 ¥${received} 推荐费。`:`对方自愿完成建档。共用钱包收到登记费 ¥${r.fee}。`};
  }
  const status=(id)=>{
    const index=rendering?.directory;
    if(index&&index.owner===actor()?.id)return index.roles.get(id)||'第三者';
    const e=E(),s=e.state;
    if(s.marriages.some(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(p=>p.id===id)))return '已婚';
    if(s.dating.some(m=>[m.male,m.female].some(p=>p.id===id)))return '交往';
    if(s.friends.some(m=>[m.male,m.female].some(p=>p.id===id)))return '朋友';
    if(s.members.some(p=>p.id===id))return '在册';
    if(actor()&&window.PrivateCompanion?.linked?.(e,actor().id).some(x=>x.person.id===id))return '私密伴侣';
    if((s.privateCompanionThreads||[]).some(t=>t?.guest?.id===id))return '街坊';
    return '第三者';
  };
  const ui=window.GameUI;
  const redSprite=()=>({isFemale:true,skin:'#fde4d2',hair:'#261a17',bunHair:true,top:'#c82829',inner:'#fff7ee',bottom:'#2b2329'});
  const getUnspokenSecretEntries=(id=actor()?.id)=>id?(E().getUnspokenSecretEntries?.(id)||[]):[];
  const getUnspokenSecrets=(id=actor()?.id)=>getUnspokenSecretEntries(id).map(x=>x.text);
  const conversationKing=p=>Boolean(p?.age>=18&&playable(p)&&getUnspokenSecretEntries(p.id).some(x=>x.effect==='conversation_king'));
  function addUnspokenSecret(id,raw,effect='auto'){
    const a=actor();if(!a||a.id!==id)return {ok:false,msg:'仅本人可编辑私有属性。'};
    return E().addUnspokenSecret(id,raw,effect);
  }
  function removeUnspokenSecret(id,raw){
    const a=actor();if(!a||a.id!==id)return {ok:false,msg:'仅本人可编辑私有属性。'};
    return E().removeUnspokenSecret(id,raw);
  }
  function openUnspokenSecrets(ui,opts={}){
    const settingsOpts=opts.settings,proxy=settingsOpts?.proxy;
    const a=opts.subjectId?lookup(opts.subjectId):actor();
    const allowed=()=>a&&(proxy?proxy.id===a.id&&proxy.valid():actor()?.id===a.id);
    if(!allowed())return;
    const run=fn=>allowed()&&modalMarker?.isConnected?asSettingsActor(a,fn):{ok:false,msg:'当前角色或授权已改变。'};
    const esc=ui.escapeAttr,entries=getUnspokenSecretEntries(a.id),set=new Set(entries.map(x=>x.text));
    const catalog=(E().getUnspokenSecretEffectCatalog?.()||[]).filter(ef=>!ef.gender&&!ef.presetOnly),presets=E().getUnspokenSecretPresets(a);
    const returnToProfile=Boolean(opts.returnToProfile);
    const renderAgain=(feedback='')=>openUnspokenSecrets(ui,{...opts,feedback});
    ui.openModal(`<div class="n2-sheet-head"><h2 class="section-heading">🔒 不能说的秘密 · ${esc(a.name)}</h2>
        <span class="n2-secret-lock">仅本人与红娘可见</span></div>
      <p class="item-desc">每条秘密都会绑定真实效果并全局同步（红娘模式可查看，个人模式仅自己可见）。自定义输入会自动按关键词匹配效果，也可手动指定生效方向，读档后永久保留。亲密减耗类规则只取最高一项，不能叠加。</p>
      <div class="n2-secret-box">
        <div class="n2-secret-box-head"><strong>已收藏的私有属性（${entries.length}）</strong><small>效果已直接显示 · 点击 × 移除</small></div>
        ${entries.length?`<div class="n2-secret-chips">${entries.map((entry,i)=>`<span class="n2-secret-chip" title="${esc(entry.desc)}"><span class="n2-secret-chip-main"><strong>${esc(entry.text)}</strong><em class="n2-secret-eff">${esc(entry.label)}</em><button type="button" class="n2-secret-del" data-secret-del="${i}" aria-label="移除${esc(entry.text)}" title="移除">×</button></span><small class="n2-secret-eff-desc">${esc(entry.desc)}</small></span>`).join('')}</div>`:
          '<p class="item-desc n2-secret-empty">还没有添加任何不能说的秘密，点下方标签一键加入或自己写一条。</p>'}
      </div>
      <div class="n2-secret-section">
        <h3>快速点选添加（每项均有独立效果）</h3>
        <div class="n2-secret-presets">${presets.map((item,i)=>{const eff=E().normalizeUnspokenSecretEntry?.(item,a);return `<button type="button" class="n2-secret-preset${set.has(item)?' is-active':''}" data-secret-preset="${i}" aria-pressed="${set.has(item)}" title="${esc(eff?.desc||'')}"><span>${set.has(item)?'✓ ':'+ '}${esc(item)}</span>${eff?.label?`<small class="n2-secret-preset-eff">${esc(eff.label)}</small>`:''}</button>`;}).join('')}</div>
      </div>
      <form id="n2SecretCustomForm" class="n2-secret-section">
        <label class="n2-label" for="n2SecretCustomInput">自定义私有属性（最多 30 字）
          <div class="n2-secret-input-row">
            <input type="text" id="n2SecretCustomInput" maxlength="30" placeholder="例如：迷恋韩国欧巴、偏爱已婚富豪、喜欢雨夜约会…" autocomplete="off">
            <button type="submit" class="btn-primary">添加</button>
          </div>
        </label>
        <label class="n2-label" for="n2SecretEffectSelect">生效效果方向（持久保存）
          <select id="n2SecretEffectSelect" class="n2-secret-select">
            <option value="auto">自动按关键词识别（未命中则启用通用私密加成）</option>
            ${catalog.map(ef=>`<option value="${esc(ef.id)}">${esc(ef.label)} · ${esc(ef.desc)}</option>`).join('')}
          </select>
        </label>
      </form>
      ${opts.feedback?`<p class="n2-feedback" role="status">${esc(opts.feedback)}</p>`:''}
      <div class="county-choices" style="margin-top:12px;">
        ${(returnToProfile||settingsOpts)?'<button type="button" class="btn-subtle" id="n2SecretBackProfile">返回'+(settingsOpts?'个人设置':'我的档案')+'</button>':''}
        <button type="button" class="btn-subtle" id="n2SecretClose">关闭</button>
      </div>`);
    const modalMarker=document.getElementById('n2SecretCustomForm');
    document.querySelectorAll('[data-secret-del]').forEach(btn=>btn.addEventListener('click',()=>{
      const entry=entries[Number(btn.dataset.secretDel)];
      if(!entry)return;
      const res=run(()=>removeUnspokenSecret(a.id,entry.text));
      ui.renderAll();renderAgain(res.msg);
    }));
    document.querySelectorAll('[data-secret-preset]').forEach(btn=>btn.addEventListener('click',()=>{
      const item=presets[Number(btn.dataset.secretPreset)];
      if(!item)return;
      const res=run(()=>set.has(item)?removeUnspokenSecret(a.id,item):addUnspokenSecret(a.id,item,'auto'));
      ui.renderAll();renderAgain(res.msg);
    }));
    document.getElementById('n2SecretCustomForm')?.addEventListener('submit',ev=>{
      ev.preventDefault();
      const inp=document.getElementById('n2SecretCustomInput');
      const eff=document.getElementById('n2SecretEffectSelect')?.value||'auto';
      const res=run(()=>addUnspokenSecret(a.id,inp?.value,eff));
      if(res.ok){ui.renderAll();renderAgain(res.msg);}
      else renderAgain(res.msg);
    });
    document.getElementById('n2SecretBackProfile')?.addEventListener('click',()=>settingsOpts?settings(ui,settingsOpts):openOwnProfile(ui,{keepUnspokenSecrets:true}));
    document.getElementById('n2SecretClose')?.addEventListener('click',()=>ui.closeModal());
  }
  function openOwnProfile(ui,opts={}){
    const a=actor();if(!a)return;
    const p=profile(a.id),esc=ui.escapeAttr, e=E(),cfg=window.GAME_CONFIG;
    const t=cfg.MAIN_TRAITS[a.mainTrait],w=cfg.WEALTH_TIERS[a.wealthTier], look=cfg.APPEARANCE_TIERS[a.appTier];
    const face=a.gender==='F'?look?.labelF:look?.labelM;
    const style=cfg.STYLE_TAGS?.find(row=>row.id===a.styleTag)?.name;
    const life=a.lifeAttrs||{};
    const hObj=(cfg.HIDDEN_TRAITS||[]).find(h=>h.id===a.hiddenTrait);
    const ownBackground=window.RelationshipBackground?.options.find(r=>r.id===window.RelationshipBackground.get(a))?.label||'全部';
    const orientationLabel=window.RelationshipOrientation?.label?.(a)||'未登记';
    const adultsOn=window.HouseholdRelations?.adults?.(e)===true;
    const adultOn=adultsOn&&Boolean(window.A5AdultDesk?.ageOk?window.A5AdultDesk.ageOk(a):a.age>=18);
    const children=window.FamilyGrowth?.profileChildren(e,a);
    const relations=ui.currentProfileRelationships(a.id,{viewerId:a.id,isMatchmaker:false});
    const marriage=e.state.marriages.find(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(x=>x?.id===a.id));
    const preg=pregnancySummary(e,a,adultsOn,marriage);
    const dating=e.state.dating.find(d=>[d.male,d.female].some(x=>x?.id===a.id));
    const partnerRole=marriage?.male.id===a.id?'male':'female';
    const targetOpts=marriage?{isMarried:true,marriageId:marriage.id,role:partnerRole}:
      dating?{isDating:true,datingId:dating.id,role:dating.male.id===a.id?'male':'female'}:{};
    const pressureTool=window.TodayPressure,pressureEligible=Boolean(pressureTool?.available?.(e,a));
    const pressureActive=Boolean(pressureTool?.active?.(e,a));
    const disclosureTool=window.RelationshipDisclosure;
    const disclosureOptions=disclosureTool?.list&&adultOn?disclosureTool.list(e,a.id):{options:[],received:[],partner:null};
    const careerCtx=window.CareerDisclosure?.profileContext?.(e,a.id);
    const careerHtml=careerCtx?window.CareerDisclosure.markup(e,careerCtx,esc,opts.careerFeedback):'';
    const privateHistory=window.PrivateHistory;
    const beauty=window.M3Beauty,selfChoice=beauty?.selfDescription(a.id);
    const selfLabel=selfChoice&&selfChoice!=='record'?beauty.selfLabels[selfChoice]:'';
    const history=(list,key)=>Array.isArray(list)&&list.length?list.slice(-10).map(row=>
      `<li>${esc(typeof row==='string'?row:[row[key],row.to].filter(Boolean).join(' → '))}${key==='edu'&&row?.subject?'（'+esc(row.subject)+'）':''}${row?.date?' · '+esc(row.date):''}</li>`).join(''):'<li>暂无变动记录</li>';
    const reopen=(next={})=>{if(actor()?.id===a.id)openOwnProfile(ui,{...opts,...next});};
    ui.openStandardModal({title:"我的档案 · "+a.name,themeCls:"n2-own-profile",viewKey:"n2-own-profile",body:`<div class="profile-modal-head"><div class="profile-modal-portrait">
        ${window.PortraitEngine.renderPortraitSVG(a,{mood:'calm',ignoreDivorce:!!marriage})}
      </div><div>
      <p>${esc(a.job)} · ${a.age} 岁 · ${status(a.id)} · ${esc(e.formatMarriageCount(a,!!marriage))}</p>
      <p>学历：${esc(a.edu||'未登记')}${a.studySubject?'（'+esc(a.studySubject)+'）':''} · 街区：${esc(a.district||'未登记')} · 取向：${esc(orientationLabel)}</p>
      <p class="item-desc">背景：${esc(a.nationality||'未登记')}${a.ethnicityTag&&a.ethnicityTag!=='本地'?' · '+esc(a.ethnicityTag):''}<span id="m390CurrentFaith">${a.faith?' · '+esc(a.faith):''}</span> · 本人偏好：${esc(ownBackground)}</p>
      ${adultOn&&privateHistory&&(window.A5AdultDesk?.ageOk?window.A5AdultDesk.ageOk(a):a.age>=18)?`<p class="item-desc n2-sex-exp-line"><span id="n2OwnExperienceCaption">${selfLabel?'性经历自述':'性经历'}：</span><br><strong id="n2OwnExperienceLine">${esc(selfLabel||privateHistory.label(a,e))}</strong></p>`:''}
      </div></div>
      <div class="n2-profile-pillars" aria-label="外观属性家境生活">
        <div class="profile-attr-card"><strong>外观</strong>${esc(face||'未登记')}${style?' · '+esc(style):''}</div>
        <div class="profile-attr-card"><strong>属性</strong>性格 ${esc(t?.name||'未登记')} · 魅力 <b data-n2-profile-stats>${statDisplay(a.id,'charm')}</b> · 性感 <b>${statDisplay(a.id,'appeal')}</b>${a.age>=18?` · 风骚 <b>${statDisplay(a.id,'flirt')}</b> · 精力 ${energyMarkup(a.id)}`:''} · 耐心 ${a.patience??65} · 社交 ${p.socialSkill} · 生活 ${p.lifeSkill}${(()=>{const d=succubusTrainingRemainingDays(a.id);return d>0?` · <span class="n2-succubus-text">性奴魅魔培训 · 剩 ${d} 天</span>`:'';})()}</div>
        <div class="profile-attr-card"><strong>家境</strong>${esc(w?.name||'未登记')}${a.wealthSub?'（'+esc(a.wealthSub)+'）':''} · 个人 ¥${p.personalBalance.toLocaleString()}（${liquidity(p.personalBalance)}） · 共用 ¥${money().toLocaleString()}</div>
        <div class="profile-attr-card"><strong>生活</strong>住房：${esc(life.housing||'未登记')} · 代步：${esc(life.car||'未登记')} · 家庭：${esc(life.family||'未登记')} · 习惯：${esc(life.habit||'未登记')} · 存款：${esc(life.savings||'未登记')} · 心事：${esc(hObj?hObj.name:'无')}${a.age>=18&&((Number(p.sellBodyCount)||0)>0||(Number(p.bodyFeastCount)||0)>0)?` · 卖身 ${Number(p.sellBodyCount)||0} 次 · 人体盛宴 ${Number(p.bodyFeastCount)||0} 次`:''}</div>
      </div>
      <div class="county-choices n2-own-actions">
        ${window.M3Body?`<button type="button" class="btn-jade" id="m310Appearance">我的外观 · 身体值 ${window.M3Body.score(a.id)}/${window.M3Body.capacity(a.id)}</button>`:''}
        <button type="button" class="btn-subtle" id="n2OwnGoSettings">编辑个人设置</button>
      </div>
      ${window.M3174ProfileHealth?.markup(e,a.id,{adultOn,pregnancy:preg,energy:getEnergy(a.id),
        protectedNow:protectedAt(a.id),pressureRelief:pressureActive})||''}
      ${renderPregnancyCard(preg,esc)}
      <p class="item-desc">${protectedAt(a.id)?'当前生育保护已生效。':'当前没有生育保护。'} · 子女：${children?.atLeast?'至少 ':''}${children?.count??0} 位${children?.care?' · 共同照护 '+children.care+' 位':''}${preg?' · 怀孕中（剩 '+preg.remaining+' 天）':''}</p>
      ${renderChildListFold(e,a,esc,adultOn)}
      ${marriage?`<p class="item-desc">婚姻满意度 ${marriage.satisfaction}/100 · 契合度 ${marriage.compatibility}/100 · 本人忍耐度 ${e.getSpousePatienceStatus(e.ensureMarriagePatience(marriage)[partnerRole]).value}/100</p>`:(()=>{const hf=window.N2Relations?.homeFamilyFor?.(e,a.id,{includeSecret:true});return hf?.role==='public_third'?`<p class="item-desc">我的家：${esc(hf.marriage.male.name)}与${esc(hf.marriage.female.name)}的家（公开第三者）</p>`:hf?.role==='secret_third'?`<p class="item-desc">我的家：${esc(hf.marriage.male.name)}与${esc(hf.marriage.female.name)}的家（秘密第三者 · 仅自己可见）</p>`:'';})()}
      ${careerHtml}
      ${pressureEligible?`<section class="county-plan" id="n2ProfileTodayPressure" aria-label="今日抗压">
        <button type="button" class="btn-subtle" id="n2ProfileBuyTodayPressure" ${pressureActive||!a.countyHouseholdPressure?'disabled':''}>今日抗压 · ¥500</button>
        <p class="item-desc" id="n2ProfileTodayPressureStatus" role="status">${esc(opts.pressureFeedback||(pressureActive?
          (pressureTool.sandbox(e)?'全城今日无压力已开启。':'本人今日抗压已生效。'):
          (a.countyHouseholdPressure?'仅本人当天解除外部压力限制，红娘与个人模式通用。':'目前没有外部压力，不用付费。')))}</p>
      </section>`:''}
      ${adultOn&&disclosureTool?`<details id="n2ProfileDisclosure" class="profile-fold county-plan" ${opts.keepDisclosure?'open':''}>
        <summary>伴侣往来 · 主动坦白</summary>
        ${disclosureOptions.options.length?`<label for="n2ProfileDisclosureCase">选择要坦白的记录
          <select id="n2ProfileDisclosureCase">${disclosureOptions.options.map((item,i)=>`<option value="${i}">${esc(item.label)}${item.subjectName?' · '+esc(item.subjectName):''} · 记录 ${i+1}</option>`).join('')}</select></label>
          <div class="county-choices">${Object.entries(disclosureTool.methods).map(([key,m])=>`<button type="button" class="btn-subtle" data-n2-profile-disclose="${key}">${m.label}${m.fee?' · ¥'+m.fee.toLocaleString():''}</button>`).join('')}</div>`:
          `<p class="item-desc">${disclosureOptions.partner?'暂无未告知的记录。':'需有当前配偶或交往对象才能主动坦白。'}</p>`}
        <p id="n2ProfileDisclosureFeedback" class="item-desc" role="status">${esc(opts.disclosureFeedback||'')}</p>
      </details>`:''}
      ${window.M3StreetPlay?.profileMarkup(ui,a.id)||''}
      ${adultOn&&window.M3115IntimacyQuality?window.M3115IntimacyQuality.markup(e,a.id):''}
      ${adultOn&&window.M3Experience?window.M3Experience.profileMarkup(a):(window.M393PerformanceStats?.storyOnlyMarkup(e,a.id)||'')}
      ${ui.renderProfilePersonalDetails(a)}
      <details class="profile-fold" id="n2ProfileHistoryFold"${(()=>{try{return localStorage.getItem('a5.profile.historyOpen')==='1'?' open':'';}catch{return '';}})()}><summary>履历与当前关系</summary>
       <h3>职业轨迹</h3><ul>${history(a.occupationHistory,'job')}</ul>
       <h3>学历轨迹</h3><ul>${history(a.educationHistory,'edu')}</ul>
       ${adultOn&&window.M3Experience?`<section id="m39ProfileTraining"><h3>学历培训</h3>
        <p>性知识培训 <strong>${window.M3Experience.trainingStats(e,a.id).courses.toLocaleString('zh-CN')}</strong> 次（已领取）</p>
        ${(()=>{const t=window.M3Experience.trainingCourse(e,a.id);return t?`<p class="item-desc">${t.remaining?'第 '+t.due+' 天起可领取':'培训已到期，可去临江进修学校领取'}。</p>`:'';})()}</section>`:''}
       <h3>当前关系</h3><ul>${relations.length?relations.map(r=>`<li>${esc(r.person.name)} · ${esc(r.label)}</li>`).join(''):'<li>暂无在册关系。</li>'}</ul>
       ${a.exes?.length?`<h3>前任记录</h3><ul>${a.exes.map(p=>`<li>${esc(p.label||'前任')}：${esc(p.name||'未登记')}</li>`).join('')}</ul>`:''}
      </details>
      <p class="item-desc">外观、属性、家境、生活、隐藏心事与性格均可在商业街付费升级；个人与红娘模式数据完全同步。</p>
      <div class="county-choices n2-own-actions n2-own-footer">
        <button id="n2ProfileGoShop" type="button" class="btn-primary">去华润商场</button>
        <button id="n2ProfileGoGrowth" type="button" class="btn-jade">外观/家境/生活/心事升级</button>
        <button id="n2ProfileGoSalon" type="button" class="btn-subtle">名媛管理铺（改性格）</button>
        <button id="n2ProfileOrdain" type="button" class="btn-danger-subtle">本人皈依出家</button>
        <button id="n2CloseProfile" type="button" class="btn-subtle">关闭</button>
      </div>`});
    const histFold=document.getElementById('n2ProfileHistoryFold');
    histFold?.addEventListener('toggle',()=>{try{localStorage.setItem('a5.profile.historyOpen',histFold.open?'1':'0');}catch{}});
    document.querySelectorAll('[data-n2-child-life]').forEach(btn=>btn.addEventListener('click',()=>{
      if(actor()?.id===a.id)ui.openChildLife(btn.dataset.n2ChildLife,a.id,()=>{if(actor()?.id===a.id)openOwnProfile(ui,opts);else ui.closeModal();});
    }));
    document.getElementById('m310Appearance')?.addEventListener('click',()=>{
      if(actor()?.id===a.id)window.M3Body.open(ui,{onBack:()=>reopen()});
    });
    document.getElementById('n2OwnGoSettings').onclick=()=>{if(actor()?.id===a.id)settings(ui,{onBack:reopen});};
    document.querySelectorAll('[data-career-choice]').forEach(btn=>btn.addEventListener('click',()=>{
      const res=window.CareerDisclosure?.set(e,btn.dataset.careerActor,btn.dataset.careerPeer,btn.dataset.careerChoice);
      if(res?.ok){ui.renderAll();reopen({careerFeedback:res.msg});}
      else ui.toast(res?.msg||'操作未完成','warn');
    }));
    document.getElementById('n2ProfileBuyTodayPressure')?.addEventListener('click',()=>{
      let out=pressureTool.pay(e,a.id,targetOpts);
      if(!out.ok&&walletMode(a.id)==='personal'&&a.countyHouseholdPressure&&!pressureActive&&pay(pressureTool.cost,a.id)){
        const cur=Array.isArray(e.state.todayPressureRelief?.ids)&&e.state.todayPressureRelief?.day===e.state.day?e.state.todayPressureRelief.ids:[];
        e.state.todayPressureRelief={day:e.state.day,ids:[...cur,a.id]};
        save();
        out={ok:true,msg:`已从个人钱包支付 ¥${pressureTool.cost}。本人今天的外部压力限制已解除。`};
      }
      if(out.ok){ui.renderAll();reopen({pressureFeedback:out.msg});}
      else document.getElementById('n2ProfileTodayPressureStatus').textContent=out.msg;
    });
    document.querySelectorAll('[data-n2-profile-disclose]').forEach(btn=>btn.addEventListener('click',()=>{
      const idx=Number(document.getElementById('n2ProfileDisclosureCase')?.value),item=disclosureOptions.options[idx];
      if(!item)return;
      const res=disclosureTool.disclose(e,a.id,item.kind,item.incident,btn.dataset.n2ProfileDisclose,Math.random,{personalId:a.id});
      if(res?.ok){ui.renderAll();reopen({keepDisclosure:true,disclosureFeedback:res.msg});}
      else document.getElementById('n2ProfileDisclosureFeedback').textContent=res?.msg||'操作失败';
    }));
    document.getElementById('m335DiscloseExperience')?.addEventListener('click',()=>{
      if(actor()?.id!==a.id)return;
      const partner=lookup(window.M3Experience?.currentPartner(e,a.id));
      if(partner)window.N2Conversation?.open(ui,partner,'',{privacyOpen:false,voluntaryOpen:true,scrollTop:0});
    });
    document.getElementById('n2ProfileGoShop').onclick=()=>{if(actor()?.id===a.id)window.N2Street.shop(ui);};
    document.getElementById('n2ProfileGoGrowth').onclick=()=>{if(actor()?.id===a.id)window.N2Growth.open(ui);};
    document.getElementById('n2ProfileGoSalon').onclick=()=>{if(actor()?.id===a.id)window.N2Street.salon?.(ui);};
    document.getElementById('n2ProfileOrdain').onclick=()=>{
      if(actor()?.id!==a.id)return;
      ui.openModal(`<h2 class="section-heading">确认本人皈依出家 · ${esc(a.name)}</h2>
        <p class="item-desc">出家将结束当前婚姻、交往、朋友等活跃关系，保留既有履历与子女档案。出家后该角色将不可再选，并自动切回红娘模式进入出家台账。</p>
        <div class="county-choices"><button id="n2OrdainConfirm" type="button" class="btn-primary">确认出家</button>
        <button id="n2OrdainCancel" type="button" class="btn-subtle">取消</button></div>`);
      document.getElementById('n2OrdainCancel').onclick=()=>openOwnProfile(ui);
      document.getElementById('n2OrdainConfirm').onclick=()=>{
        const res=window.MonasticLife?.enter(E(),a.id,{confirmed:true});
        if(!res?.ok){ui.toast(res?.msg||'当前无法办理出家。','warn');openOwnProfile(ui);return;}
        select(ui,'');
        ui.manageSubTab='monastic';
        ui.setTab('manage');
        ui.toast(`${a.name} 已出家修行，角色不可再选，已切回红娘模式并打开出家台账。`,'jade');
      };
    };
    const closeOwn=()=>typeof opts?.onClose==='function'?opts.onClose():ui.closeModal();
    document.getElementById('n2CloseProfile').onclick=closeOwn;
    const closeTop=document.querySelector('#modalSheet [data-standard-modal-close]');
    if(closeTop){closeTop.id='n2CloseProfileTop';closeTop.onclick=event=>{event.stopImmediatePropagation();closeOwn();};}
  }
  function openPeerProfile(ui,target,opts={}){
    const a=actor(),q=typeof target==='string'?lookup(target):lookup(target?.id)||target;
    if(!a||!q)return;
    if(q.id===a.id)return openOwnProfile(ui);
    const esc=ui.escapeAttr,e=E(),cfg=window.GAME_CONFIG;
    const t=cfg.MAIN_TRAITS[q.mainTrait],w=cfg.WEALTH_TIERS[q.wealthTier],look=cfg.APPEARANCE_TIERS[q.appTier];
    const face=q.gender==='F'?look?.labelF:look?.labelM;
    const style=cfg.STYLE_TAGS?.find(row=>row.id===q.styleTag)?.name;
    const life=q.lifeAttrs||{};
    const hObj=(cfg.HIDDEN_TRAITS||[]).find(h=>h.id===q.hiddenTrait);
    const pv=window.N2Conversation?.privacyView?.(q.id);
    const unlockedSet=new Set((pv?.items||[]).filter(i=>i.unlocked).map(i=>i.id));
    const genderLabel=q.gender==='M'?'男':q.gender==='F'?'女':'未登记';
    const orientation=window.RelationshipOrientation?.label?.(q)||'';
    const jobText=unlockedSet.has('secrets')?(q.job||'未登记'):(window.N2Town?.job?window.N2Town.job(q,a):(q.job||'未登记'));
    const isKnown=known(q.id),rap=rapport(q.id);
    const adultsOn=window.HouseholdRelations?.adults?.(e)===true;
    const adultOn=adultsOn&&Boolean(window.A5AdultDesk?.ageOk?window.A5AdultDesk.ageOk(q):q.age>=18);
    const children=window.FamilyGrowth?.profileChildren(e,q);
    const relations=ui.currentProfileRelationships(q.id,{viewerId:a.id,isMatchmaker:false});
    const marriage=e.state.marriages.find(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(x=>x?.id===q.id));
    const preg=pregnancySummary(e,q,adultsOn,marriage);
    const spouse=marriage?(marriage.male.id===q.id?marriage.female:marriage.male):null;
    const ownMarriage=marriage&&[marriage.male.id,marriage.female.id].includes(a.id);
    const dossierBlock=(title,lines,empty)=>`<section class="n2-peer-record"><h3>${title}</h3>${
      lines?.length?`<ul>${lines.join('')}</ul>`:`<p class="item-desc">${empty}</p>`}</section>`;
    const history=(list,key)=>(Array.isArray(list)?list:[]).slice(-10).map(row=>
      `<li>${esc(typeof row==='string'?row:[row?.[key],row?.to].filter(Boolean).join(' → '))}${key==='edu'&&row?.subject?'（'+esc(row.subject)+'）':''}${row?.date?' · '+esc(row.date):''}</li>`);
    const activityGroups=adultOn&&window.ProfileActivityStats?.forPerson?window.ProfileActivityStats.forPerson(e,q.id):[];
    const activityHtml=activityGroups.length?`<section class="n2-peer-record n2-peer-activity"><h3>活跃与互动统计</h3>
      <dl>${activityGroups.map(g=>`<div><dt>${esc(g.label||g.title)}</dt><dd>${(g.items||[]).map(it=>
        `<span>${esc(it.label)} <b>${(Number(it.count)||0).toLocaleString('zh-CN')}</b></span>`).join('')}</dd></div>`).join('')}</dl></section>`:'';
    ui.openModal(`<div class="profile-modal-head"><div class="profile-modal-portrait">
        ${window.PortraitEngine.renderPortraitSVG(q,{mood:'calm',ignoreDivorce:!!marriage})}
      </div><div><h2 class="section-heading">人物资料 · ${esc(q.name)}</h2>
      <p>${esc(genderLabel)} · ${q.age} 岁 · ${esc(jobText)} · ${status(q.id)} · ${esc(e.formatMarriageCount(q,!!marriage))}</p>
      <p>学历：${esc(q.edu||'未登记')} · 街区：${esc(q.district||'未登记')}${orientation?' · 取向：'+esc(orientation):''}</p>
      <p class="item-desc">背景：${esc(q.nationality||'未登记')}${q.ethnicityTag&&q.ethnicityTag!=='本地'?' · '+esc(q.ethnicityTag):''}${q.faith?' · '+esc(q.faith):''} · 与我关系：${ownMarriage?'我的伴侣':isKnown?`已认识 · 熟悉度 ${rap}/100`:'尚未认识'}</p>
      </div></div>
      <div class="n2-profile-pillars" aria-label="对方外观属性家境生活">
        <div class="profile-attr-card"><strong>外观</strong>${esc(face||'未登记')}${style?' · '+esc(style):''}</div>
        <div class="profile-attr-card"><strong>属性</strong>性格 ${esc(q.knownMainTrait||unlockedSet.has('trait')?(t?.name||'未登记'):'待打探')} · 魅力 <b>${statDisplay(q.id,'charm')}</b> · 性感 <b>${statDisplay(q.id,'appeal')}</b>${q.age>=18?` · 风骚 <b>${statDisplay(q.id,'flirt')}</b> · 精力 ${energyMarkup(q.id,false)}`:''} · 耐心 ${q.patience??65}${(()=>{const d=succubusTrainingRemainingDays(q.id);return d>0?` · <span class="n2-succubus-text">性奴魅魔培训 · 剩 ${d} 天</span>`:'';})()}</div>
        <div class="profile-attr-card"><strong>家境</strong>${esc(w?.name||'未登记')}${(q.knownWealthSub||unlockedSet.has('trait'))&&q.wealthSub?'（'+esc(q.wealthSub)+'）':''}</div>
        <div class="profile-attr-card"><strong>生活</strong>住房：${esc(life.housing||'未登记')} · 代步：${esc(life.car||'未登记')} · 习惯：${esc(life.habit||'未登记')} · 心事：${esc((q.unlockedHidden||unlockedSet.has('secrets'))?(hObj?hObj.name:'无'):'尚未坦白')}</div>
      </div>
      ${renderPregnancyCard(preg,esc)}
      <p class="item-desc">子女：${children?.atLeast?'至少 ':''}${children?.count??0} 位${children?.care?' · 共同照护 '+children.care+' 位':''}${spouse?' · 现任配偶：'+esc(spouse.name):''}${preg?' · 怀孕中（剩 '+preg.remaining+' 天）':''}</p>
      ${renderChildListFold(e,q,esc,adultOn)}
      ${marriage?`<p class="item-desc">婚姻满意度 ${marriage.satisfaction}/100 · 契合度 ${marriage.compatibility}/100</p>`:(()=>{const hf=window.N2Relations?.homeFamilyFor?.(e,q.id);return hf?.role==='public_third'?`<p class="item-desc">家庭归属：${esc(hf.marriage.male.name)}与${esc(hf.marriage.female.name)}的家（公开第三者）</p>`:'';})()}
      ${window.A5Memory?.card(ui,q.id)||''}
      ${window.N2Conversation?.preferenceCard(q.id)||''}
      ${ui.renderProfilePersonalDetails(q)}
      <details class="profile-fold" id="n2PeerRecords"><summary>履历、当前关系与统计</summary>
        <div class="n2-peer-record-grid">
          ${dossierBlock('职业轨迹',history(q.occupationHistory,'job'),'暂无变动')}
          ${dossierBlock('学历轨迹',history(q.educationHistory,'edu'),'暂无变动')}
          ${dossierBlock('当前关系',relations.map(r=>`<li>${esc(r.person.name)} · ${esc(r.label)}</li>`),'暂无在册关系')}
          ${dossierBlock('前任记录',(Array.isArray(q.exes)?q.exes:[]).map(x=>`<li>${esc(x.label||'前任')}：${esc(x.name||'未登记')}</li>`),'暂无记录')}
          ${activityHtml}
        </div>
      </details>
      <div class="n2-peer-actions" aria-label="人物资料操作">
        <button id="n2PeerProfileChat" type="button" class="btn-primary">找 TA 聊天</button>
        <button id="n2PeerProfileConv" type="button" class="btn-jade">打探隐私</button>
        ${isKnown?'<button id="n2PeerProfileInvite" type="button" class="btn-subtle">安排邀约</button>':''}
        ${marriage?`<button id="n2PeerProfileFamily" type="button" class="btn-subtle">${ownMarriage?'回家看看':'拜访家庭'}</button>`:''}
        <button id="n2ClosePeerProfile" type="button" class="btn-subtle">${esc(opts.closeLabel||'关闭')}</button>
      </div>`);
    document.querySelectorAll('[data-n2-child-life]').forEach(btn=>btn.addEventListener('click',()=>{
      if(actor()?.id===a.id)ui.openChildLife(btn.dataset.n2ChildLife,a.id,()=>{if(actor()?.id===a.id)openPeerProfile(ui,q.id,opts);else ui.closeModal();});
    }));
    window.A5Memory?.bind(ui);
    document.getElementById('n2PeerProfileChat').onclick=()=>{if(actor()?.id===a.id)contact(ui,q);};
    document.getElementById('n2PeerProfileConv').onclick=()=>{if(actor()?.id===a.id)window.N2Conversation.open(ui,q);};
    document.getElementById('n2PeerProfileInvite')?.addEventListener('click',()=>{if(actor()?.id===a.id)window.N2Life.open(ui,'invite','',q.id);});
    document.getElementById('n2PeerProfileFamily')?.addEventListener('click',()=>{if(actor()?.id===a.id)window.N2Relations.family(ui,marriage);});
    document.getElementById('n2ClosePeerProfile').onclick=()=>typeof opts?.onClose==='function'?opts.onClose():ui.closeModal();
  }
  function settings(ui,opts={}){
    const e=E(),proxy=opts.proxy;
    const a=proxy?lookup(proxy.id):actor();
    if(!a)return selectSettingsActor(ui);
    if(proxy&&(!proxy.valid()||!playable(a)))return selectSettingsActor(ui);
    const adultOn=Boolean(window.A5AdultDesk?.ageOk?window.A5AdultDesk.ageOk(a):a.age>=18)&&window.HouseholdRelations?.adults?.(e)===true;
    const disclosureTool=window.RelationshipDisclosure,privateHistory=window.PrivateHistory;
    const beauty=window.M3Beauty,selfChoice=beauty?.selfDescription(a.id);
    const marriage=e.state.marriages.find(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(x=>x?.id===a.id));
    const dating=e.state.dating.find(d=>[d.male,d.female].some(x=>x?.id===a.id));
    const role=row=>row.male?.id===a.id?'male':'female';
    const targetOpts=marriage?{isMarried:true,marriageId:marriage.id,role:role(marriage)}:
      dating?{isDating:true,datingId:dating.id,role:role(dating)}:{};

    const p=profile(a.id),esc=ui.escapeAttr;
    const willingness=(key,name)=>`<label class="n2-label">${name}
      <select data-n2-mypref="${key}"><option value="">保持默认</option>
        <option value="yes" ${a[key]===true?'selected':''}>愿意考虑</option>
        <option value="no" ${a[key]===false?'selected':''}>不接受</option>
      </select></label>`;
    ui.openModal(`<h2 class="section-heading">个人设置 · ${esc(a.name)}</h2>
      <p class="item-desc" id="n2SettingsScope">${proxy?'当前以红娘身份代改 '+esc(a.name)+' 的个人设置，不会切换主角或确认活动。':'这里是可修改的选项。履历与各项统计在「我的档案」。'}</p>
      ${!proxy?'<button type="button" class="btn-subtle" id="n2SettingsProfile">查看我的档案</button>':''}
      <details class="profile-fold county-plan" open><summary>钱包与日常意愿</summary>
      <label class="n2-label">当前收支钱包 <select id="n2WalletSource">
        <option value="personal" ${walletMode(a.id)==='personal'?'selected':''}>自己的钱包（默认） · ¥${p.personalBalance.toLocaleString()}</option>
        <option value="shared" ${walletMode(a.id)==='shared'?'selected':''}>红娘的共用钱包 · ¥${money().toLocaleString()}</option>
      </select></label>
      <div class="n2-pref-grid">
        ${willingness('n2TalkPreference','聊天来往')}${willingness('n2FollowupPreference','深入交谈和追问')}
        ${willingness('n2OutingPreference','出行和约会')}${willingness('n2VisitPreference','家中做客')}
        ${willingness('n2GiftPreference','关系内赠礼')}${willingness('n2RepairPreference','修复谈心')}
        ${willingness('n2RelationshipPreference','关系推进')}${willingness('n2EndPreference','协商结束关系')}
        ${willingness('n2DisclosurePreference','分享个人统计')}${willingness('n2HearDisclosurePreference','听取对方坦白')}
        ${willingness('n2HotelPreference','酒店邀约')}${willingness('childPlanPreference','生育剧情')}
      </div>
      <label class="county-opt"><input type="checkbox" id="n2QuickOutingOptIn" ${a.n2OutingQuickOptIn===true?'checked':''}>
        自动接受「交流王者」熟人的普通活动邀约</label>
      <p class="item-desc">默认关闭。只适用于公园散步、茶馆小聚和书店读书会；记入周历后仍可取消，也需要当天签到。拒绝出行或聊天时不会自动接约。</p>
      ${proxy?'':`<label class="county-opt"><input type="checkbox" id="n2AdultModeToggle" ${window.HouseholdRelations?.adults?.(E())?'checked':''}>开启成人关系与家庭剧情（解锁友邻、私密伴侣、第三者、匿名者、八卦电台与传闻）</label>`}
      ${(window.M394Theatre?.canPerform(a)||window.M3169IndustryStage?.qualified(e,a))?`<label class="county-opt"><input type="checkbox" id="n2TheatrePerformanceOptIn" ${p.theatrePerformanceEnabled===true?'checked':''}>允许本人在剧场登台</label>
      <p class="item-desc">默认关闭。观看不受影响；打开后仍需符合演员职业并逐人确认。</p>`:''}
      ${window.RelationshipBackground?.markup(ui,a)||''}
      ${window.AnonymousLedger?.preferenceMarkup(E(),a.id)||''}
      <div class="county-choices"><button id="n2SaveSettings" type="button" class="btn-primary">保存日常设置</button></div></details>
      <details class="profile-fold county-plan"><summary>角色与匹配偏好</summary><div class="county-choices">
        <button type="button" class="btn-subtle" id="n2ProfileFavToggle">${isFavorite(a.id)?'★ 已收藏主角（点击取消）':'☆ 收藏为主角'}</button>
        <button type="button" class="btn-subtle" id="n2ProfileToggleNoEx">${a.preferNoEx?'🚫 介意有前任：已开':'○ 介意有前任：未开'}</button>
        ${!a.isForeign?`<button type="button" class="btn-subtle" id="n2ProfileToggleIntl">${a.preferIntl?'🌍 偏好跨国恋：已开':'○ 偏好跨国恋：未开'}</button>`:''}
      </div></details>
      ${window.M390Culture?.ownMarkup(ui,a)||''}
      ${adultOn&&disclosureTool?`<details class="profile-fold county-plan"><summary>伴侣往来 · 本人介意程度</summary>
        <label for="n2ProfileConcernSelect">以 ${esc(a.name)} 的身份设置本人反应</label>
        <select id="n2ProfileConcernSelect" class="profile-career-select">${Object.entries(disclosureTool.levels).map(([key,label])=>
          `<option value="${key}" ${disclosureTool.mode(a)===key?'selected':''}>${esc(label)}</option>`).join('')}</select>
        <button type="button" class="btn-subtle" id="n2ProfileConcernSave">保存本人反应</button>
        <p class="item-desc">自动沿用原规则；毫不介意时不扣关系数值；精神洁癖在被动发现时会离婚或分手。</p>
        <p class="item-desc" id="n2ProfileDisclosureFeedback" role="status"></p>
      </details>`:''}
      ${adultOn&&window.HouseholdRelations?.openModes?`<details id="n2ProfileOpenWill" class="profile-fold county-plan" ${opts.keepOpenWill?'open':''}>
        <summary>三方开放 · 本人意愿</summary>
        <label for="n2ProfileOpenWillSelect">以 ${esc(a.name)} 的身份设置本人意愿</label>
        <select id="n2ProfileOpenWillSelect" class="profile-career-select">${Object.entries(window.HouseholdRelations.openModes).map(([key,label])=>
          `<option value="${key}" ${window.HouseholdRelations.openMode(a)===key?'selected':''}>${esc(label)}</option>`).join('')}</select>
        <button type="button" class="btn-subtle" id="n2ProfileOpenWillSave">保存本人意愿</button>
        <p id="n2ProfileOpenWillFeedback" class="item-desc" role="status">${esc(opts.openWillFeedback||'仅记录本人的选择，红娘与个人模式实时同步。')}</p>
      </details>`:''}
      ${window.RelationshipOrientation?.labels?`<details id="n2ProfileOrientation" class="profile-fold county-plan" ${opts.keepOrientation?'open':''}>
        <summary>个人意愿 · 取向与背景偏好</summary>
        <label for="n2ProfileOrientationSelect">恋爱取向</label>
        <select id="n2ProfileOrientationSelect" class="profile-career-select">${Object.entries(window.RelationshipOrientation.labels).map(([id,label])=>
          `<option value="${id}" ${window.RelationshipOrientation.of(a)===id?'selected':''}>${esc(label)}</option>`).join('')}</select>
        <button type="button" class="btn-subtle" id="n2ProfileOrientationSave">保存取向</button>
        <p id="n2ProfileOrientationFeedback" class="item-desc" role="status">${esc(opts.orientationFeedback||'')}</p>
      </details>`:''}
      ${adultOn&&privateHistory?`<details id="n2ProfilePrivateHistory" class="profile-fold county-plan" ${opts.keepPrivateHistory?'open':''}>
        <summary>私密档案 · ${esc(privateHistory.label(a,e))}</summary>
        ${a.gender==='F'?`<div class="n2-own-private-row"><label for="n2ProfileAnonVote">匿名怀孕意愿</label><div class="n2-own-private-controls"><select id="n2ProfileAnonVote">
          <option value="ask" ${window.AnonymousLedger.preference(a)===null?'selected':''}>尚未答复</option>
          <option value="yes" ${window.AnonymousLedger.preference(a)===true?'selected':''}>本人同意</option>
          <option value="no" ${window.AnonymousLedger.preference(a)===false?'selected':''}>本人不同意</option>
        </select><button type="button" class="btn-subtle" id="n2ProfileAnonVoteSave">记录答复</button></div></div>`:''}
        ${(()=>{const locked=privateHistory.isLocked?privateHistory.isLocked(a,e):Boolean(a.intimacyConfirmed);const stVal=privateHistory.status(a,e);return `<div class="n2-own-private-row"><label for="n2ProfilePrivateSelect">原始性经历记录</label><select id="n2ProfilePrivateSelect" ${locked?'disabled':''}>
          <option value="unknown" ${stVal==='unknown'?'selected':''}>未登记</option>
          <option value="none" ${stVal==='none'?'selected':''}>没有性经历</option>
          <option value="experienced" ${stVal==='experienced'?'selected':''}>${locked?'有性经历（已固定）':'有性经历'}</option>
        </select></div>${locked?'<p class="item-desc">性经历已固定为「有」，不可再变更。</p>':''}`;})()}
        ${selfChoice?`<section class="county-plan n2-own-private-row" aria-label="经历自述">
          <label for="m332SelfDescription">经历自述（只改档案展示）</label>
          <div class="n2-own-private-controls"><select id="m332SelfDescription">${Object.entries(beauty.selfLabels).map(([key,label])=>
            `<option value="${key}" ${key===selfChoice?'selected':''}>${esc(label)}</option>`).join('')}</select>
          <button type="button" class="btn-subtle" id="m332SelfDescriptionSave">保存经历自述</button></div>
          <p class="item-desc">原始记录仍保留在本人私密档案。自述不改变统计、关系条件、个人意愿或生育状态；外观不能证明性经历。</p>
          <p id="m332SelfDescriptionFeedback" class="item-desc" role="status"></p>
        </section>`:''}
        <label class="county-opt"><input type="checkbox" id="n2ProfilePrivatePref" ${a.preferNoIntimacyExperience?'checked':''}> ${esc(privateHistory.preferenceLabel(a))}</label>
        <button type="button" class="btn-subtle" id="n2ProfilePrivateSave">保存私密档案</button>
        <p id="n2ProfilePrivateFeedback" class="item-desc" role="status"></p>
      </details>`:''}
      ${(()=>{const sec=getUnspokenSecretEntries(a.id);return `<details id="n2ProfileUnspokenSecrets" class="profile-fold county-plan n2-secret-fold" ${opts.keepUnspokenSecrets?'open':''}>
        <summary>🔒 不能说的秘密 · 仅自己可见（${sec.length}）</summary>
        <p class="item-desc">在设置里管理本人秘密。此入口不会开启或确认任何活动。</p>
        <div class="county-choices"><button type="button" class="btn-subtle" id="n2ProfileOpenSecrets">管理秘密</button></div>
      </details>`;})()}
      ${adultOn&&window.M3Experience?.settingsMarkup?`<section id="m3168ExperienceSettings" class="county-plan" aria-label="私人偏好与来信">
        ${asSettingsActor(a,()=>window.M3Experience.settingsMarkup(a))}</section>`:''}
      <div class="county-choices"><button id="n2CloseSettings" type="button" class="btn-subtle">${proxy?'返回选择角色':'关闭'}</button></div>`);
    const sheet=document.getElementById('modalSheet');
    const anchor=sheet.querySelector('#n2SettingsScope');
    const valid=()=>anchor.isConnected&&E().state===state&&(proxy?proxy.valid():actor()?.id===a.id)&&playable(lookup(a.id));
    const state=e.state;
    const run=fn=>valid()?asSettingsActor(a,fn):null;
    const find=id=>sheet.querySelector('#'+id);
    const on=(id,fn)=>find(id)?.addEventListener('click',fn);
    const change=(id,fb,fn)=>on(id,()=>{
      const out=run(fn);
      if(!out)return;
      if(fb) find(fb).textContent=out.msg||'已保存。';
      if(out.ok!==false)ui.renderAll();
    });
    on('n2SettingsProfile',()=>{if(valid())openOwnProfile(ui);});
    on('n2ProfileFavToggle',()=>{const r=run(()=>toggleFavorite(a.id));if(r){find('n2ProfileFavToggle').textContent=r.favorited?'★ 已收藏主角（点击取消）':'☆ 收藏为主角';ui.renderAll();}});
    const toggle=(id,key,yes,no)=>on(id,()=>{const r=run(()=>e[key]?.(a.id,targetOpts));if(r?.ok){find(id).textContent=lookup(a.id)[key==='togglePreferNoEx'?'preferNoEx':'preferIntl']?yes:no;ui.renderAll();}});
    toggle('n2ProfileToggleNoEx','togglePreferNoEx','介意有前任：已开','介意有前任：未开');
    toggle('n2ProfileToggleIntl','togglePreferIntl','偏好跨国恋：已开','偏好跨国恋：未开');
    change('n2ProfileConcernSave','n2ProfileDisclosureFeedback',()=>disclosureTool.setMode(e,a.id,find('n2ProfileConcernSelect').value,targetOpts));
    change('n2ProfileOpenWillSave','n2ProfileOpenWillFeedback',()=>window.HouseholdRelations.setOpenMode(e,a.id,find('n2ProfileOpenWillSelect').value,targetOpts));
    change('n2ProfileOrientationSave','n2ProfileOrientationFeedback',()=>window.RelationshipOrientation.set(e,a.id,targetOpts,find('n2ProfileOrientationSelect').value));
    change('n2ProfileAnonVoteSave','n2ProfilePrivateFeedback',()=>{const v=find('n2ProfileAnonVote').value;const ok=window.AnonymousLedger.setPreference(e,a.id,v==='ask'?null:v==='yes');return {ok,msg:ok?'已记录本人设置。':'当前无法记录。'};});
    change('m332SelfDescriptionSave','m332SelfDescriptionFeedback',()=>beauty.updateSelfDescription(a.id,find('m332SelfDescription').value));
    change('n2ProfilePrivateSave','n2ProfilePrivateFeedback',()=>privateHistory.update(e,a.id,targetOpts,{status:find('n2ProfilePrivateSelect').value,prefer:find('n2ProfilePrivatePref').checked}));
    window.M390Culture?.mountProfile(a,run);
    window.M386ExperienceDetails?.bind(sheet,a.id,run);
    window.M394Theatre?.bindSettings(document,a.id,run);
    find('m36ReceiveHotel')?.addEventListener('change',ev=>{
      if(run(()=>window.M3Experience.setMail(ev.target.checked)))find('m36MailStatus').textContent=ev.target.checked?'已开启。是否赴约仍由本人决定。':'已关闭。';
    });
    on('n2ProfileOpenSecrets',()=>{if(valid())openUnspokenSecrets(ui,{settings:opts,subjectId:a.id});});
    const prefKeys=new Set([...sheet.querySelectorAll('[data-n2-mypref]')].map(el=>el.dataset.n2Mypref));
    const anonymousWilling=sheet.querySelector('#m3151AnonWilling');
    anonymousWilling?.addEventListener('input',()=>{
      sheet.querySelector('#m3151AnonLevel').value=anonymousWilling.value+'/100';
    });
    document.getElementById('n2SaveSettings').onclick=()=>{
      const written=run(()=>{
      const copies=window.FamilyLife.roster(E()).get(a.id)||[a];
      for(const q of copies)for(const el of sheet.querySelectorAll('[data-n2-mypref]')){
        if(!prefKeys.has(el.dataset.n2Mypref))continue;
        if(!el.value)delete q[el.dataset.n2Mypref];
        else q[el.dataset.n2Mypref]=el.value==='yes';
      }
      const quick=sheet.querySelector('#n2QuickOutingOptIn')?.checked;
      for(const q of copies){if(quick)q.n2OutingQuickOptIn=true;else delete q.n2OutingQuickOptIn;}
      const theatre=sheet.querySelector('#n2TheatrePerformanceOptIn');
      if(theatre)profile(a.id).theatrePerformanceEnabled=theatre.checked;
      profile(a.id).walletSource=document.getElementById('n2WalletSource').value==='shared'?'shared':'personal';
      window.AnonymousLedger?.applyPreferences(E(),a.id,sheet);
      const adultToggle=sheet.querySelector('#n2AdultModeToggle');
      if(adultToggle&&window.CountyChronicle?.setAdults)window.CountyChronicle.setAdults(E(),adultToggle.checked);
      const background=sheet.querySelector('[data-background-pref]');
      if(background)window.RelationshipBackground?.set(E(),a,background.value);
      return save()!==false;
      });
      if(!written)return ui.toast('个人设置未写入存档。','warn');
      ui.renderAll();ui.toast('日常设置已保存。','jade');
    };
    document.getElementById('n2CloseSettings').onclick=()=>proxy?selectSettingsActor(ui):(opts.onBack?opts.onBack():ui.closeModal());
  }
  function selectSettingsActor(ui){
    if(selectedId())return settings(ui);
    const e=E(),state=e.state,esc=ui.escapeAttr;
    const eligible=people().filter(playable);
    const options=eligible.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} · ${Number(p.age)||0} 岁</option>`).join('');
    ui.openModal(`<h2 class="section-heading">个人设置 · 红娘代改</h2>
      <p class="item-desc">先选角色，再勾选本次代改同意。不会切到角色身份，也不会替角色同意任何活动。</p>
      <label class="n2-label" for="n2SettingsSearch">按姓名筛选</label><input type="search" id="n2SettingsSearch" placeholder="输入角色姓名" maxlength="40">
      <label class="n2-label" for="n2SettingsSubject">选择角色</label><select id="n2SettingsSubject">
        <option value="">请选择</option>${options}
      </select>
      <label class="county-opt"><input type="checkbox" id="n2SettingsProxyConsent" disabled> 本人同意由红娘代改本次个人设置</label>
      <div class="county-choices"><button type="button" class="btn-primary" id="n2SettingsOpenProxy" disabled>打开该角色设置</button>
      <button type="button" class="btn-subtle" id="n2SettingsCancelProxy">关闭</button></div>`);
    const pick=document.getElementById('n2SettingsSubject'),agree=document.getElementById('n2SettingsProxyConsent'),open=document.getElementById('n2SettingsOpenProxy');
    const allowed=()=>pick.isConnected&&E().state===state&&!selectedId()&&eligible.some(p=>p.id===pick.value)&&playable(lookup(pick.value));
    pick.onchange=()=>{agree.checked=false;agree.disabled=!allowed();open.disabled=true;};
    document.getElementById('n2SettingsSearch').oninput=event=>{
      const query=event.target.value.trim(),current=pick.value;
      for(const option of pick.options) option.hidden=!!option.value&&!option.textContent.includes(query);
      if(current&&pick.selectedOptions[0]?.hidden){pick.value='';pick.onchange();}
    };
    agree.onchange=()=>{open.disabled=!agree.checked||!allowed();};
    open.onclick=()=>{
      if(!allowed()||!agree.checked)return;
      const id=pick.value;
      settings(ui,{proxy:{id,valid:()=>E().state===state&&!selectedId()&&playable(lookup(id))}});
    };
    document.getElementById('n2SettingsCancelProxy').onclick=()=>ui.closeModal();
  }
  function contact(ui,p){
    if(!actor()||!p)return;
    if(p.id===actor()?.id)return openOwnProfile(ui);
    if(window.N2Gossip.source(p.id))return window.N2Gossip.open(ui,p.id);
    if(lookup(p.id))return window.N2Relations.open(ui,lookup(p.id));
    return window.N2Talk.guest(ui,p.id);
  }
  const meMoney=a=>`¥${profile(a.id).balance.toLocaleString()}`;
  const shortTabs={matchboard:['牵线','行动'],dossiers:['档案','来往'],marriages:['婚后','家庭'],manage:['经营','待办']};
  const tabLabels={matchboard:['红线牵线板','个人行动'],dossiers:['现场与档案','现场与来往'],marriages:['婚后与口碑','访问家庭'],manage:['经营与活动','待办与活动']};
  function select(ui,id){
    if(id&&!lookup(id))return;
    if(id&&window.A5Residents?.canAct?.(E(),lookup(id))===false){ui.toast('沙盒未收藏人物年龄上限为 70 岁，收藏人物上限为 100 岁，请选择其他人物或先收藏。','warn');return;}
    const s=E().state;
    let next;
    const result=window.M3VenueInvites.saveAction(E(),()=>{
    const d=data();next=window.N2Town.locationFor(id,selectedId());
    if(id){data().actorId=id;data().actorName=lookup(id).name;}
    else{delete d.actorId;delete d.actorName;delete d.officeScene;}
    window.M3169IndustryStage?.clear(E(),next);
    s.currentScene=next;
    if(id&&window.R4TownSchedule?.stale(E(),next))E().refreshSceneCandidates(next);
    if(id)window.N2Town.visit(next);
    return {ok:true};
    },'切换人物未写入存档，当前身份未改变。');
    if(!result.ok){ui.toast(result.msg,'warn');return false;}
    document.getElementById('n2Welcome')?.remove();
    ui.pendingDateReport=null;
    ui.closeEncounter();ui.closeModal();
    ui.manageSubTab='todo';
    document.querySelectorAll('.desk-body .tab-pane,#modalSheet,#encounterActions,#toastStack').forEach(node=>node.replaceChildren());
    ui.switchWorldView('scene',next);
    ui.setTab('matchboard');ui.renderAll();
    document.getElementById('deskBody').scrollTop=0;
  }
  const unread=()=>actor()?window.N2Life.unread(selectedId())+window.N2Conversation.unread(selectedId()):0;
  function utility(ui,kind){
    if(!actor())return chooser(ui);
    if(kind==='profile')return openOwnProfile(ui);
    if(kind==='refresh')return window.N2Town.refresh(ui);
    if(kind==='book')return window.N2Town.notebook(ui);
    if(['calendar','inbox'].includes(kind))return window.N2Life.open(ui,kind);
  }
  function personalEventUI(ui,type,payload){
    // Office popups may contain other families' information and agency spending controls.
    if(!['toast','levelup','marriage_created','marriage_event','identity_reveal','birth_celebration',
      'secret_eruption','divorce_return','year_end','story_event','wedding_arrest'].includes(type))return false;
    const m=payload?.marriage;
    if(m&&[m.male?.id,m.female?.id].includes(selectedId())){
      const msg={birth_celebration:'家里添了一位新成员，回家看看吧。',marriage_event:'家里有了新近况，和伴侣聊聊吧。',
        divorce_return:'婚姻关系发生变化，详情可以在我的档案查看。',secret_eruption:'伴侣有心事，找个时间聊聊吧。'};
      if(msg[type])ui.toast(msg[type],'gold');
      if(type==='marriage_created')window.AudioSys.play('match');
    }
    return true;
  }
  function top(ui){
    const a=actor(),el=document.getElementById('n2ActorButton');
    const chosen=Boolean(selectedId());
    if(welcomeState&&welcomeState!==E().state){
      document.getElementById('n2Welcome')?.remove();
      welcomeState=null;
    }
    if(a)data().actorName=a.name;
    el.textContent=a?a.name+' · 本人':chosen?(data().actorName||'当前人物')+' · 暂不可用':'红娘 · 选人物';
    document.body.classList.toggle('n2-personal',chosen);
    document.querySelector('.desk-panel').setAttribute('aria-label',chosen?'个人生活与来往':'红娘案头工作台');
    const labels=chosen?[walletMode(a?.id)==='shared'?'共用余额':'个人余额','认识街坊','街区印章']:['账面资金','县城口碑','累计成单'];
    document.querySelectorAll('.metrics-bar .metric-label').forEach((label,i)=>label.textContent=labels[i]);
    if(chosen){
      const members=a?people().filter(p=>p.id!==a.id&&status(p.id)!=='第三者'):[];
      const book=window.N2Town.progress();
      document.getElementById('topShopLevel').textContent=a?jobLine(a):'请重新选择人物';
      document.getElementById('topMoneyText').textContent=a?meMoney(a):'—';
      document.getElementById('topRepText').textContent=members.filter(p=>known(p.id)).length+' 人';
      document.getElementById('topDealsText').textContent=book.stamps+' / '+book.total;
      document.getElementById('dossierCountText').textContent='('+members.length+')';
      document.getElementById('marriageCountText').textContent='('+(families().length+activeDating().length)+')';
      document.getElementById('manageDatingCount').textContent='';
      document.getElementById('topFestivalText').textContent=[E().getCurrentWeather().name,'风向 '+window.M3TownEffects.summary(),E().getCurrentFestival()?.name].filter(Boolean).join(' · ');
    }
    for(const [selector,wide,short] of [
      ['openCountyBtn',chosen?'个人周历':'社区周历','周历'],
      ['openInboxBtn',chosen?'个人来信':'县城来信','来信'],
      ['openDebugBtn','沙盒与存档','沙盒']]){
      const btn=document.getElementById(selector);
      btn.querySelector('.nav-label-wide').textContent=wide;
      btn.querySelector('.nav-label-short').textContent=short;
      if(selector!=='openInboxBtn')btn.setAttribute('aria-label',wide);
    }
    document.getElementById('openHandbookBtn').textContent=chosen?'临江手账':'红娘手账';
    for(const b of document.querySelectorAll('.desk-tabs [data-tab]')){
      const labels=tabLabels[b.dataset.tab];if(!labels)continue;
      const label=labels[chosen?1:0],count=b.querySelector('[id]')?.textContent||'';
      b.querySelector('.a5-tab-name').textContent=label;
      b.dataset.short=shortTabs[b.dataset.tab][chosen?1:0];
      const total=Number(count.replace(/[()]/g,''));
      if(total>0)b.dataset.total=total>99?'99+':String(total);
      else delete b.dataset.total;
      b.setAttribute('aria-label',label+count);
    }
  }
  const jobLine=a=>[a.age+' 岁',status(a.id)].join(' · ');
  const families=()=>E().state.marriages.filter(m=>!E().isMarriageArchived(m)&&[m.male,m.female].every(playable));
  const activeDating=()=>(E().state.dating||[]).filter(d=>d&&[d.male,d.female].every(playable));
  let welcomeState=null;
  function welcome(ui){
    const cast=people().slice(0,3),esc=ui.escapeAttr;
    if(!cast.length||selectedId())return;
    const el=document.createElement('section');
    el.id='n2Welcome';el.setAttribute('aria-label','选择个人身份开始游戏');
    el.innerHTML=`<strong>以个人开局</strong>
      ${cast.map(p=>`<button type="button" data-n2-start="${esc(p.id)}">
        <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true})}</span>
        <span>${esc(p.name)}<small>${p.age} 岁</small></span></button>`).join('')}
      <button type="button" id="n2KeepAgency">继续当红娘</button>`;
    welcomeState=E().state;
    document.querySelector('.world-panel').prepend(el);
    el.querySelectorAll('[data-n2-start]').forEach(b=>b.onclick=()=>select(ui,b.dataset.n2Start));
    el.querySelector('#n2KeepAgency').onclick=()=>{el.remove();welcomeState=null;};
  }
  function chooser(ui){
    const esc=ui.escapeAttr, a=actor();
    let draftId=selectedId();
    const buildCandidates=()=>people().filter(p=>window.A5Residents?.canAct?.(E(),p)!==false).map(p=>({p,fav:isFavorite(p.id),label:status(p.id)==='第三者'?'街坊':status(p.id),job:window.N2Town.job(p,a)}))
      .sort((x,y)=>(y.fav?1:0)-(x.fav?1:0)||x.p.name.localeCompare(y.p.name,'zh'));
    let candidates=buildCandidates();
    const current=E().state,availableIds=new Set(candidates.map(row=>row.p.id)),unavailableFavorites=favoriteIds().filter(id=>!availableIds.has(id));
    const favoriteHistory=unavailableFavorites.length?`<details class="county-plan"><summary>历史或暂不可选择的收藏 · ${unavailableFavorites.length} 位</summary>
      <p class="item-desc">收藏记录保留；已离开或达到扮演年龄上限的人物不能再被选为主角。</p><ul>${unavailableFavorites.slice(0,20).map((id,i)=>{
        const gone=current.a5Departed?.[id],living=people().find(p=>p.id===id),monastic=(Array.isArray(current.monasticLives)?current.monasticLives:[]).find(r=>r.person?.id===id);
        const name=gone?.name||living?.name||monastic?.person?.name||'历史收藏 '+(i+1);
        const why=gone?.cause==='natural'?'自然离世'+(gone.age?' · '+gone.age+' 岁':''):gone?.kind==='dead'?'已离世':gone?.kind==='moved'?'已搬离县城':living?.age>=100?'已达到主角年龄上限':monastic?'已离开在册名单':'人物不在册，旧存档可能已缺失该档案';
        return '<li>'+esc(name)+' · '+esc(why)+'</li>';
      }).join('')}</ul></details>`:'';
    ui.openStandardModal({title:'选择当前人物',viewKey:'r4-role-chooser',body:`<p class="item-desc">选一位街坊逛临江、交朋友、工作和生活。已收藏的主角会优先排在最前面，且不会因耐心耗尽自动退会；沙盒中保留至 100 岁。</p>${favoriteHistory}
      <label class="n2-label">查找人物 <input type="search" id="n2ActorSearch" placeholder="按姓名、职业或关系状态搜索" autocomplete="off"></label>
      <label class="n2-label">性别筛选 <select id="n2ActorGender"><option value="">全部</option><option value="F">女</option><option value="M">男</option></select></label>
      <div id="r4ActorFilters"></div>
      <div id="n2Cast" class="n2-cast r4-cast-list"></div>
      <div id="r4ActorPages" class="m3-pager"></div>
      <label class="n2-label">当前身份 <select id="n2ActorSelect"><option value="">红娘 · 事务所</option></select></label>
      <p class="item-desc" id="n2ActorCount" role="status"></p>`,
      footer:`<p class="item-desc" id="r4ActorSelected" role="status"></p>
      <div class="r4-role-actions"><button id="n2ActorConfirm" aria-describedby="r4ActorSelected" class="btn-primary" type="button">确认切换</button>
      <button id="n2ActorFavToggle" class="btn-subtle" type="button">☆ 收藏主角</button>
      <button id="n2ActorCancel" class="btn-subtle" type="button">取消</button></div>`});
    const search=document.getElementById('n2ActorSearch'),gender=document.getElementById('n2ActorGender'),
      picker=document.getElementById('n2ActorSelect');
    const cast=document.getElementById('n2Cast'),confirm=document.getElementById('n2ActorConfirm');
    const selectedOption=()=>picker.selectedOptions[0];
    const hasSelection=()=>Boolean(selectedOption()&&!selectedOption().disabled&&picker.value===draftId);
    let matches=[],page=0;
    const toFilterRow=({p,label,job})=>({name:p.name,gender:p.gender,age:p.age,job,district:p.district,relation:label,familiarity:a?rapport(p.id):undefined});
    const filters=window.R4PeopleFilters.mount(document.getElementById('r4ActorFilters'),candidates.map(toFilterRow),()=>{page=0;paint();},{gender:false,familiarity:!!a});
    const preview=()=>{
      const id=hasSelection()?draftId:null;
      const choice=matches.find(row=>row.p.id===id);
      const ordered=choice?[choice,...matches.filter(row=>row!==choice)]:matches;
      const totalPages=Math.max(1,Math.ceil(ordered.length/6));
      page=Math.min(page,totalPages-1);
      const cards=ordered.slice(page*6,page*6+6);
      const selected=candidates.find(row=>row.p.id===draftId);
      document.getElementById('r4ActorSelected').textContent=draftId?'已选：'+(selected?.p.name||'人物已不可用')+(hasSelection()?'':'（不在当前筛选中，清除筛选或重新选择）'):'已选：红娘 · 事务所';
      const pager=document.getElementById('r4ActorPages');
      pager.innerHTML='<button type="button" class="btn-subtle" data-dir="-1" '+(page===0?'disabled':'')+'>上一页</button><span>'+ (page+1)+' / '+totalPages+' 页</span><button type="button" class="btn-subtle" data-dir="1" '+(page+1>=totalPages?'disabled':'')+'>下一页</button>';
      pager.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>{page+=Number(b.dataset.dir);preview();});
      // 红娘单独占一行，下面每页固定 6 人，两列三列都排得满。
      cards.unshift({p:matchmaker(),label:'红娘',job:'经营事务所',office:true});
      const favBtn=document.getElementById('n2ActorFavToggle');
      if(favBtn){favBtn.disabled=!id;favBtn.textContent=id&&isFavorite(id)?'★ 取消收藏':'☆ 收藏主角';}
      cast.innerHTML=cards.map(({p,fav,label,job,office})=>`<button type="button" ${office?'class="a5-office-pick" ':''}data-n2-pick="${office?'':esc(p.id)}"
          aria-pressed="${id===(office?'':p.id)}">
          <span>${window.PortraitEngine.renderPortraitSVG(p,{mode:'card',decorative:true,ignoreDivorce:true})}</span>
          <strong>${!office&&fav?'★ ':''}${esc(p.name)}</strong><small>${office?'事务所':p.age+' 岁 · '+(fav?'已收藏':'')+esc(fav?' · '+label:label)}</small><small>${esc(job)}</small></button>`).join('');
      cast.querySelectorAll('[data-n2-pick]').forEach(btn=>btn.onclick=()=>{
        draftId=btn.dataset.n2Pick;
        page=0;
        picker.value=draftId;
        confirm.disabled=!hasSelection();
        const fb=document.getElementById('n2ActorFavToggle');
        if(fb){fb.disabled=!picker.value;fb.textContent=picker.value&&isFavorite(picker.value)?'★ 取消收藏':'☆ 收藏主角';}
        preview();
      });
    };
    const paint=()=>{
      const found=matches=candidates.filter(row=>window.R4PeopleFilters.matches(toFilterRow(row),{...filters.read(),gender:gender.value,query:search.value}));
      picker.innerHTML='<option value="">红娘 · 事务所</option>'+found.map(({p,fav,label})=>
        `<option value="${esc(p.id)}">${fav?'★ 已收藏 · ':''}${esc(p.name)} · ${label} · ${p.age} 岁</option>`).join('');
      const retained=!draftId||found.some(({p})=>p.id===draftId);
      if(retained)picker.value=draftId;
      else{
        // Search must never reinterpret a filtered-out personal selection as the office.
        const placeholder=new Option('请选择搜索结果，或明确选回红娘','__n2_filtered_pick__',true,true);
        placeholder.disabled=true;
        picker.prepend(placeholder);
        placeholder.selected=true;
      }
      const summary=found.length?`${found.length} 位人物可切换。`:'没有找到人物。';
      document.getElementById('n2ActorCount').textContent=summary+(retained?'':' 当前所选人物不在列表，可清空搜索或重新选择。');
      confirm.disabled=!hasSelection();
      preview();
    };
    picker.addEventListener('change',()=>{
      if(selectedOption()?.disabled)return;
      draftId=picker.value;
      page=0;
      confirm.disabled=!hasSelection();
      preview();
    });
    search.addEventListener('input',event=>{if(!event.isComposing){page=0;paint();}});
    search.addEventListener('compositionend',()=>{page=0;paint();});
    gender.addEventListener('change',()=>{page=0;paint();});
    paint();
    document.getElementById('n2ActorFavToggle')?.addEventListener('click',()=>{
      if(!hasSelection()||!draftId)return;
      const id=draftId;
      const out=toggleFavorite(id);
      ui.toast?.(out.msg,out.ok?(out.favorited?'gold':'jade'):'warn');
      candidates=buildCandidates();
      paint();
    });
    confirm.onclick=()=>{if(hasSelection())select(ui,draftId);};
    document.getElementById('n2ActorCancel').onclick=()=>ui.closeModal();
  }
  const personalGoals={chat:'与一位街坊聊聊',visit:'拜访一户家庭',help:'帮一位街坊的忙'};
  const completed=row=>Boolean(row.done.chat&&(row.done.visit||row.done.help));
  const personalToday=p=>{
    const day=E().state.day,row=p.personalTodo;
    if(row?.day===day&&row.done&&typeof row.done==='object')return row;
    return {day,done:{},claimed:false};
  };
  function personalProgress(kind){
    const a=actor();
    if(!a||!Object.hasOwn(personalGoals,kind))return;
    const p=profile(a.id),row=personalToday(p);
    if(row.done[kind]===true)return;
    row.done[kind]=true;p.personalTodo=row;save();
  }
  function claimPersonalTodo(){
    const a=actor();if(!a)return fail('请先选择本人。');
    const p=profile(a.id),row=personalToday(p);
    if(row.claimed||!completed(row))return fail('待办尚未完成或已经领取。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(!credit(45,a.id,{ledger:'daily'}))return fail('暂时无法记入当前钱包。');
      row.claimed=true;p.personalTodo=row;
      return {ok:true,msg:'今日个人待办完成，'+walletLabel(a.id)+' +¥45。'};
    },'存档未写入，今日补贴尚未领取。');
  }
  function personalEvents(id){
    const e=E(), day=e.state.day,b=window.CountyChronicle.data(e.state),p=profile(id);
    const current=b.program, live=new Map(), entries=p.communityParticipation||{};
    if(current?.runId){
      const def=window.CountyChronicle.programs.find(x=>x.id===current.id);
      if(def)live.set(current.runId,{id:current.runId,pid:current.id,day:current.day,name:def.name,settled:false});
    }
    for(const r of b.programLog||[])if(typeof r?.runId==='string'&&day-r.day<=2)
      live.set(r.runId,{id:r.runId,pid:r.pid,day:r.day,name:r.name,settled:true});
    return [...live.values()].map(event=>{
      const state=entries[event.id];
      const legacy=Object.entries(p.rsvps||{}).some(([key,value])=>value===event.day&&key.endsWith('|'+event.name+' · 活动结算'));
      return {...event, stage:state?.stage||(legacy?'signed':''),legacy};
    });
  }
  function personalEvent(runId,action){
    const a=actor(),day=E().state.day;
    if(!a)return fail('请先选择本人。');
    const event=personalEvents(a.id).find(r=>r.id===runId);
    if(!event)return fail('活动已取消或超过办理期限。');
    const p=profile(a.id), row={day:event.day,name:event.name}, stage=event.stage;
    return window.M3VenueInvites.saveAction(E(),()=>{
    let msg;
    if(action==='signup'&&!stage&&day<=event.day&&!event.settled){row.stage='signed';msg='已报名。活动当天需本人签到。';}
    else if(action==='cancel'&&stage==='signed'&&day<=event.day){row.stage='canceled';msg='已取消本人报名。';}
    else if(action==='signup'&&stage==='canceled'&&day<=event.day&&!event.settled){row.stage='signed';msg='已重新报名。';}
    else if(action==='attend'&&stage==='signed'&&day===event.day){row.stage='attended';msg='已签到参加。该场活动结算后可领取个人补贴。';}
    else if(action==='claim'&&stage==='attended'&&event.settled&&day>=event.day&&day<=event.day+2){
      if(!credit(80,a.id,{ledger:'community'}))return fail('暂时无法记入当前钱包。');
      row.stage='claimed';msg='活动已结算，'+walletLabel(a.id)+' +¥80。';
    }else return fail('当前阶段不能执行此操作；没有扣费或发放奖励。');
    const kept=Object.fromEntries(Object.entries(p.communityParticipation||{}).filter(([,r])=>r&&r.day+2>=day));
    kept[event.id]=row;p.communityParticipation=kept;
    return {ok:true,msg};
    },'存档未写入，社区活动进度与补贴未变更。');
  }
  // Every personal module, grouped by what the player wants to do.
  function lifeHub(ui,a){
    const esc=ui.escapeAttr,count=unread(),work=window.N2Work.snapshot(),adultOn=window.HouseholdRelations?.adults?.(E())===true;
    const p=profile(a.id),adult=a.age>=18,inSandbox=E().isSandbox?.(),cash=v=>'¥'+Number(v||0).toLocaleString('zh-CN');
    const owned=Object.values(window.R4Enterprise?.read(p)||{}),shops=owned.length,autos=owned.filter(b=>b.auto.on).length,empty=owned.filter(b=>!b.stock).length,room=window.A5Home?.summary()||'可租可买';
    const homeNote=(()=>{const hf=window.N2Relations?.homeFamilyFor?.(E(),a.id,{includeSecret:true});if(!hf)return (a.lifeAttrs?.housing||a.district||'暂未安家');const m=hf.marriage,tp=(window.N2Relations.publicThirdParties?.(m)||[]).map(r=>r.person?.name).filter(Boolean);const role=hf.role==='public_third'?' · 公开第三者':hf.role==='secret_third'?' · 秘密第三者':'';return [m.male?.name,m.female?.name,...tp].filter(Boolean).join('·')+role;})(),itemNote=(()=>{const n=window.N2Items?.totalCount?.(a.id)||0;return n?'共 '+n+' 件':'道具与去向';})(),secrets=getUnspokenSecrets(a.id).length;
    const tile=(seal,name,note,attr)=>`<button type="button" class="btn-subtle a5-tile" ${attr}><i aria-hidden="true">${seal}</i><strong>${name}</strong><small>${note}</small></button>`;
    const go=id=>`data-r481-open="${id}"`;
    const groups=[
      ['work','事业与赚钱',[
        tile('工','工作与成长',work?.done?'今日已下班':'今日可赚 ¥'+(work?.wage||0),'data-n2-work'),
        tile('店','个人产业',shops?(autos?'自动经营 '+autos+' / '+shops+' 家':'经营中 '+shops+' 家')+(empty?' · '+empty+' 家缺货':''):'开店当老板',go('enterprise')),
        tile('职','职业生涯','面试与晋升',go('career')),
        adult&&tile('兼','街坊兼职',esc(window.M3Income?.status?.()||'工钱进个人钱包'),'data-m3-income'),
        adult&&tile('托','街坊委托','接一单差事','data-m3-requests'),
        tile('账','钱包流水',cash(p.personalBalance),go('wallet'))]],
      ['life','日常生活',[
        tile('家','我的家',homeNote,'id="n2MyHomeBtn"'),
        tile('房','房产与生活',room,go('housing')),
        tile('历','个人周历','行程与报名','data-n2-life="calendar"'),
        tile('信','个人来信',[count?count+' 封未读':'',window.N2Life?.dueToday?.(a.id)?'今天有约 · 去赴约':''].filter(Boolean).join(' · ')||'收信与答复','data-n2-life="inbox"'),
        tile('物','我的物品',itemNote,'id="n2MyItemsBtn"'),
        tile('档','我的档案','属性与履历','id="n2OwnProfileBtn"'),
        tile('迹','成长档案',esc(window.A5Goals.summary()||'履历与时间轴'),go('growth')),
        adult&&tile('划','生活计划',esc(window.M3LifePlan.status()),'data-m3-life-plan'),
        tile('算','生活预算',window.R4LivingBudget?.read(p).enabled?'已开启':'可选开启',go('budget'))]],
      ['love','感情与关系',[
        window.A5AdultDesk?.ageOk(a)&&adultOn&&tile('约','安排台','约人与互动','data-n2-section="a5-desk"'),
        window.A5AdultDesk?.ageOk(a)&&adultOn&&tile('夜','夜话与邂逅','情侣夜晚、陌生人',go('moments')),
        window.A5Free?.available()&&tile('放','自由之夜',esc(window.A5Free.summary()),go('free')),
        window.A5NightGather?.available()&&tile('聚','夜聚',esc(window.A5NightGather.summary()),go('gather')),
        window.A5FreePlay?.available()&&tile('由','自由场',esc(window.A5FreePlay.summary()),go('freeplay')),
        window.A5Mood?.available()&&tile('心','今日心情',esc(window.A5Mood.summary()),go('mood')),
        window.A5Together?.available()&&tile('念','我们的日子',esc(window.A5Together.summary()),'id="a5TogetherTile"'),
        tile('邀','安排邀约','约日子出门','data-n2-life="invite"'),
        adult&&tile('婚','婚姻与隐情',esc(window.M3Marriage.status()),'data-m3-marriage'),
        window.A5AdultDesk?.ageOk(a)&&tile('邻','友邻与台账',adultOn?'友邻与第三者':'开启成人玩法','data-n2-section="neighbors"'),
        window.A5AdultDesk?.ageOk(a)&&tile('伴','私密伴侣','关系台账','data-n2-section="private-companion"'),
        tile('密','不能说的秘密',secrets?'已藏 '+secrets+' 条':'添加私有属性','id="n2UnspokenSecretsBtn"')]],
      ['town','县城探索',[
        tile('周','临江周记','七日挑战',go('week')),
        tile('建','社区共建','工程与纪念章',go('project')),
        tile('印','县城手账','街区与印章',go('town')),
        tile('风','风向口碑',esc(adult?window.M3TownEffects.reputation(E(),a).name:'今日风向'),go('trend')),
        tile('会','每月节会',esc(window.A5Fair.summary()),go('fair')),
        adult&&tile('旅','出门旅行',esc(window.A5Trip.summary()),go('trip')),
        tile('渔','江边垂钓',esc(window.A5Fish.summary()),go('fish')),
        tile('签','茶馆签谜',esc(window.A5TeaHouse.summary()),go('teahouse')),
        window.A5NpcLife?.enabled()&&tile('邻','街坊动态',esc(window.A5NpcLife.summary()),'id="a5NpcTile"'),
        tile('闻','街坊传闻','听过的线索','id="n2GossipNotebookButton"')]],
      ['system','系统',[
        tile('设','个人设置','钱包与意愿','id="n2PersonalSettings"'),
        tile('存','沙盒与存档',inSandbox?'测试沙盒中':'存档工具','id="n2OpenSandboxBtn"')]]
    ];
    return `<section class="a5-hub n2-life-shortcuts" aria-label="我的生活">${groups.map(([id,title,tiles])=>
      `<div class="a5-hub-group is-${id}"><h2>${title}</h2><div class="a5-hub-grid">${tiles.filter(Boolean).join('')}</div></div>`).join('')}</section>`;
  }
  // 首页「下一步」：只给一条，按紧急程度排。
  function nextStep(a,tasks){
    const id=a.id,energy=getEnergy(id),h=window.M3174ProfileHealth,v=h?.read?.(E(),id),adult=a.age>=18;
    const care=adult?h?.clinicConsult?.(E(),id):null,done=completed(tasks),work=window.N2Work?.snapshot?.(),plan=window.N2Life?.upcoming?.(id);
    if(adult&&energy<=0)return ['clinic','精力'+(energy<0?'透支':'已耗尽')+'，先去诊所','吃饭和休息都无法恢复'];
    if(care?.items.length)return ['clinic','有 '+care.items.length+' 项需要治疗',care.items.map(x=>x.label).join('、')];
    if(adult&&v?.overall===0)return ['clinic','健康度为 0，先去诊所','办理个人健康修复'];
    const trip=window.A5Trip?.block(id);if(trip)return ['trip',trip,'看看今天的行程'];
    if(done&&!tasks.claimed)return ['todo','今日待办已完成','领取补贴 ¥45'];
    if(plan?.title.startsWith('今天 · 去签到'))return ['calendar',plan.title,plan.note];
    const mail=window.N2Life?.letter?.(id);if(mail)return ['inbox',mail.title,mail.note];
    const fete=window.A5Together?.due();if(fete)return ['together',fete.label+(fete.last?' · 最后一天':''),'和'+fete.name+'一起过纪念日'];
    const owed=window.A5Memory?.owed();if(owed)return ['sorry','向'+owed.name+'道个歉','上次约好了没去，对方还在生气'];
    if(v&&v.overallCleanliness<50)return ['bathhouse','整洁度偏低，去澡堂',window.N2Street?.bathAdvice?.(id,v).text||'每天可免费冲洗一次'];
    if(energy>0&&energy<30)return ['hongxing','精力不足 30，去饭店','清粥免费，每天最多吃 5 次'];
    if(work&&!work.done)return ['work','今天还没上班','可赚 ¥'+work.wage];
    if(!tasks.claimed)return ['todo',tasks.done.chat?'拜访家庭或帮个忙':'找一位街坊聊聊','两项待办都完成可领 ¥45'];
    return null;
  }
  function todayGo(ui,to){
    if(to==='todo')ui.navigateDesk('manage','todo');
    else if(to==='trip')window.M3Desk.open('trip');
    else if(to==='together')window.A5Together.open(ui);
    else if(to==='sorry'){const p=window.A5Memory.owed();if(p)openPeerProfile(ui,p.id);}
    else if(to==='calendar'||to==='inbox')window.N2Life.open(ui,to);
    else if(to==='work')window.N2Work?.open(ui);
    else window.N2Street.openShop(ui,to);
  }
  function todayStrip(ui,a,tasks){
    const p=profile(a.id),energy=getEnergy(a.id),health=window.M3174ProfileHealth?.read?.(E(),a.id);
    const n=Number(Boolean(tasks.done.chat))+Number(Boolean(tasks.done.visit||tasks.done.help));
    const esc=ui.escapeAttr,next=nextStep(a,tasks);
    const meter=(name,value,text,to,place)=>`<button type="button" data-a5-go="${to}" title="去${place}"><small>${name}</small><b>${text}</b><progress max="100" value="${Math.max(0,Math.min(100,value))}" aria-label="${name}"></progress><em>${place} ›</em></button>`;
    return `<section class="a5-today" aria-label="今日状态"><div class="a5-today-meters">
      ${meter('精力',energy,energyText(a.id,energy),energy>0?'hongxing':'clinic',energy>0?'饭店':'诊所')}${meter('健康',health?.overall??100,health?.overall??100,'clinic','诊所')}${meter('整洁',health?.overallCleanliness??100,health?.overallCleanliness??100,'bathhouse','澡堂')}</div>
      ${next?`<button type="button" class="a5-step" data-a5-go="${next[0]}"><i>下一步</i><span><strong>${esc(next[1])}</strong><small>${esc(next[2])}</small></span><b>›</b></button>`:''}
      <button type="button" class="btn-primary" data-r481-open="daily"><strong>今日行动</strong><small>${tasks.claimed?'已领取 ¥45':n===2?'可领取 ¥45':'待办 '+n+' / 2'} · 查看日程与任务 ›</small></button>
      <nav class="a5-jump" aria-label="跳到分组">${[['work','赚钱'],['life','生活'],['love','感情'],['town','县城'],['system','系统']].map(([id,name])=>`<button type="button" data-a5-jump="${id}">${name}</button>`).join('')}</nav></section>`;
  }
  function renderPersonalRadio(ui,el,nav,a){
    const e=E(),esc=ui.escapeAttr,adultOn=window.HouseholdRelations?.adults?.(e)===true;
    const sc=window.GAME_CONFIG.SCENES?.[e.state.currentScene],area=sc?.district||'当前街区';
    const reports=Array.isArray(e.state.gossipRadioReports)?e.state.gossipRadioReports.slice(0,15):[];
    el.innerHTML=`<section class="n2-panel n2-town">${nav}
      <div class="county-title"><h2 class="section-heading">八卦电台 · ${esc(area)}</h2><span class="county-tag">¥3,000 / 次</span></div>
      <p class="item-desc">支付 ¥3,000（按当前选择的${walletLabel(a.id)}结算），可随机播报，也可搜索当前街区已核实的消息。没有新消息不扣费。</p>
      ${!adultOn?'<div class="county-plan"><p class="item-desc">尚未开启成人关系与家庭剧情。</p><button type="button" class="btn-primary" data-n2-enable-adult>一键开启成人关系与家庭剧情</button></div>':`
      <div class="county-choices">
        <button type="button" class="btn-primary" id="n2RadioBroadcast">支付 ¥3,000 随机播报</button>
      </div>
      ${window.GossipRadio?.pickerMarkup()||''}
      <p class="item-desc" id="n2RadioFeedback" role="status"></p>
      ${window.A5AdultDesk?.radioMarkup?.()||''}`}
      <h3>最近公开播报 (${reports.length})</h3>
      ${reports.length?`<ul class="item-desc">${reports.map(r=>`<li>第 ${Number(r.day)||0} 天 · 【${esc(r.district||'临江')}】${esc(r.story||'')}${esc(r.outcome||'')}</li>`).join('')}</ul>`:'<p class="item-desc">暂无电台播报记录。</p>'}
    </section>`;
    const submitRadio=key=>{
      if(actor()?.id!==a.id)return;
      const fee=3000,usePersonal=walletMode(a.id)==='personal';
      if(usePersonal&&balance(a.id,'personal')<fee){
        const fb=el.querySelector('#n2RadioFeedback');if(fb)fb.textContent='个人钱包余额不足 ¥3,000，未扣费。';
        ui.toast('个人钱包余额不足 ¥3,000，未扣费。','warn');return;
      }
      const payer=usePersonal?{debit:n=>pay(n,a.id,{source:'personal'}),refund:n=>credit(n,a.id,{source:'personal'})}:null;
      const out=window.GossipRadio.broadcast(e,e.state.currentScene,Math.random,key,payer);
      if(out.ok)window.A5AdultDesk?.noteRadioBroadcast?.();
      ui.toast(out.msg,out.ok?'jade':'warn');
      renderPersonalRadio(ui,el,nav,a);
      const fb=el.querySelector('#n2RadioFeedback');if(fb)fb.textContent=out.msg;
      top(ui);
    };
    el.querySelector('#n2RadioBroadcast')?.addEventListener('click',()=>submitRadio(null));
    if(adultOn)window.GossipRadio?.bindPicker(el,e,e.state.currentScene,submitRadio);
    window.A5AdultDesk?.bindRadio?.(el);
  }
  function personalFriendRows(eng,id){
    const regular=Array.isArray(eng.state.friends)?eng.state.friends:[];
    const platonic=window.AnonymousVenues?.listedFriends?.(eng)||[];
    return [...regular,...platonic].filter(row=>row?.male?.id&&row?.female?.id&&[row.male.id,row.female.id].includes(id));
  }
  function renderPersonalFriends(ui,el,nav,a,rows){
    const e=E(),esc=ui.escapeAttr;
    const byId=new Map(rows.map(fr=>[fr.id,fr]));
    const act=(id,mode)=>byId.get(id)?.pendingFriend?window.AnonymousVenues.pendingFriendAction(e,id,mode):
      mode==='remove'?e.returnFriendToRoster(id):e.chatFriendPair(id,mode);
    el.innerHTML=`<section class="n2-panel n2-town">${nav}
      <h2 class="section-heading">🤝 朋友台账 (${rows.length} 对)</h2>
      <p class="item-desc">点击头像可查看人物资料。熟悉度达 50 可推进交往，达 72 可直接结婚。</p>
      ${!rows.length?`<div class="empty-state-box"><p class="item-desc">暂无朋友台账记录。到「现场与来往」，可直接把对方添加为朋友。</p>
        <button type="button" class="btn-subtle" data-n2-tab="dossiers">去现场与来往</button></div>`:rows.map(fr=>{
        const isMine=[fr.male?.id,fr.female?.id].includes(a.id);
        const familiarity=fr.familiarity??0;
        const reason=fr.pendingFriend?'这段旧友谊须先转为普通朋友':e.friendProgressionReason(fr);
        const reasons=reason?[reason]:[];
        const canToDating=!reason&&familiarity>=50;
        const canToMarry=!reason&&familiarity>=72;
        return `<div class="dating-card friend-ledger-card" data-friend-card="${esc(fr.id)}">
          <div class="dating-card-head">
            <div class="dating-avatars">
              <button type="button" class="n2-avatar-btn" data-n2-profile="${esc(fr.male.id)}" title="查看 ${esc(fr.male.name)} 资料"><span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(fr.male,{mode:'avatar',decorative:true})}</span></button>
              <span class="dating-link-icon">🤝</span>
              <button type="button" class="n2-avatar-btn" data-n2-profile="${esc(fr.female.id)}" title="查看 ${esc(fr.female.name)} 资料"><span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(fr.female,{mode:'avatar',decorative:true})}</span></button>
            </div>
            <div class="item-main">
              <p class="item-title">${isMine?'<strong>[我的]</strong> ':''}${esc(fr.male.name)} (${fr.male.age}岁) &amp; ${esc(fr.female.name)} (${fr.female.age}岁)</p>
              <p class="item-desc">相识 ${fr.weeksKnown||0} 周 · ${fr.pendingFriend?'匿名结识纯友谊':'友情升温中'}</p>
            </div>
          </div>
          <div class="score-bars-grid" style="margin:8px 0;">
            ${ui.renderBarRow('友情 / 熟悉度',fr.familiarity??50,100,'jade')}
            ${ui.renderBarRow('契合度',fr.compatibility??55,100,'gold')}
          </div>
          ${fr.lastNote?`<p class="item-desc" style="margin:0 0 8px;">${esc(fr.lastNote)}</p>`:''}
          <div class="dating-actions">
            <button type="button" class="btn-subtle" data-n2-fchat="${esc(fr.id)}">💬 闲聊联络</button>
            <button type="button" class="btn-danger-subtle" data-n2-fcold="${esc(fr.id)}">😑 敷衍冷落</button>
            <button type="button" class="btn-subtle" data-n2-freturn="${esc(fr.id)}">↩️ ${fr.pendingFriend||fr.independentFriend129?'结束联络':'退回名册'}</button>
            <button type="button" class="btn-primary" data-n2-fdating="${esc(fr.id)}" ${canToDating?'':'disabled'}>💕 推进交往</button>
            <button type="button" class="btn-jade" data-n2-fmarry="${esc(fr.id)}" ${canToMarry?'':'disabled'}>💍 直接结婚</button>
          </div>
          ${canToDating&&canToMarry?'':`<div class="friend-progression-reasons item-desc">
            ${reasons.length?`<p>限制：${esc(reasons.join('；'))}</p>`:''}
            <p>熟悉度：交往需 ≥ 50，直接结婚需 ≥ 72（当前 ${familiarity}）。</p>
          </div>`}
        </div>`;
      }).join('')}
    </section>`;
    el.querySelectorAll('[data-n2-fchat]').forEach(b=>b.onclick=()=>{const res=act(b.dataset.n2Fchat,'warm');ui.toast(res.msg,res.ok?'jade':'warn');ui.renderAll();});
    el.querySelectorAll('[data-n2-fcold]').forEach(b=>b.onclick=()=>{const res=act(b.dataset.n2Fcold,'cold');ui.toast(res.msg,'warn');ui.renderAll();});
    el.querySelectorAll('[data-n2-freturn]').forEach(b=>b.onclick=()=>{const res=act(b.dataset.n2Freturn,'remove');ui.toast(res.msg,res.ok?'jade':'warn');ui.renderAll();});
    const advance=id=>{
      if(actor()?.id!==a.id)return;
      const fr=byId.get(id);
      const peer=fr&&lookup(fr.male.id===a.id?fr.female.id:fr.male.id);
      if(peer)window.N2Relations.open(ui,peer);
    };
    el.querySelectorAll('[data-n2-fdating]').forEach(b=>b.onclick=()=>advance(b.dataset.n2Fdating));
    el.querySelectorAll('[data-n2-fmarry]').forEach(b=>b.onclick=()=>advance(b.dataset.n2Fmarry));
  }
  const marriageBackPanes=new WeakSet();
  function personal(ui){
    const a=actor();if(!a)return;
    const esc=ui.escapeAttr,p=profile(a.id),e=E(),s=e.state,el=document.getElementById('pane-'+ui.activeTab);
    if(!el)return;
    if(ui.activeTab==='manage'&&!marriageBackPanes.has(el)){
      marriageBackPanes.add(el);
      el.addEventListener('click',event=>{
        if(event.target.closest('[data-m3123-marriage-back]')&&actor()&&ui.activeTab==='manage'&&
          ['outside','private-companion'].includes(ui.manageSubTab)&&window.HouseholdRelations?.adults(E()))
          window.M3Marriage.open(ui);
      });
    }
    const adultOn=window.HouseholdRelations?.adults?.(e)===true;
    let sub=ui.manageSubTab||'todo';
    if(ui.activeTab==='manage'&&['neighbors','private-companion','anonymous','outside','a5-desk'].includes(sub)&&!window.A5AdultDesk?.ageOk(a)){
      ui.manageSubTab='todo';sub='todo';
    }
    if(ui.activeTab==='manage'&&sub==='friends')window.AnonymousVenues?.reconcileFriends?.(e);
    const ownFriends=ui.activeTab==='manage'?personalFriendRows(e,a.id):[];
    const frCount=ownFriends.length;
    const nCount=adultOn&&window.NeighborAffairs?.count?window.NeighborAffairs.count(e):null;
    const pcCount=window.PrivateCompanion?.count?window.PrivateCompanion.count(e,a.id,{includeEnded:false}):0;
    const outCount=adultOn&&window.HouseholdRelations?.deskCases?window.HouseholdRelations.profileOutsideCases(e,a.id).length:null;
    const anonCount=adultOn?window.AnonymousLedger?.countForPerson?.(e,a.id):null;
    const monCount=window.MonasticLife?.count?window.MonasticLife.count(e,a.id):0;
    const navBtn=(id,label)=>{
      const match=/^(.*?) \((\d+)\)$/.exec(label),title=match?.[1]||label;
      return `<button type="button" class="${sub===id?'btn-primary':'btn-subtle'}" data-n2-section="${id}" data-msub="${id}"${sub===id?' aria-current="page"':''} aria-label="${label}"><span>${title}</span>${match?`<small class="m3102-ledger-count">${match[2]}</small>`:''}</button>`;
    };
    const nav=`<div class="county-choices n2-manage-nav">
      ${navBtn('todo','我的待办')}
      ${navBtn('friends','朋友 ('+frCount+')')}
      ${window.A5AdultDesk?.ageOk(a)?navBtn('neighbors','友邻'+(nCount!=null?' ('+nCount+')':'')):''}
      ${window.A5AdultDesk?.ageOk(a)?navBtn('private-companion','私密伴侣'+(adultOn?' ('+pcCount+')':'')):''}
      ${window.A5AdultDesk?.ageOk(a)?navBtn('anonymous','匿名者'+(anonCount!=null?' ('+anonCount+')':'')):''}
      ${window.A5AdultDesk?.ageOk(a)?navBtn('outside','第三者'+(outCount!=null?' ('+outCount+')':'')):''}
      ${navBtn('monastic','出家 ('+monCount+')')}
      ${navBtn('radio','八卦电台')}
      ${window.A5AdultDesk?.ageOk(a)&&adultOn?navBtn('a5-desk','安排台'):''}
    </div>`;
    const marriageReturn=adultOn&&['outside','private-companion'].includes(sub)?
      '<div class="county-choices m3123-ledger-return"><button type="button" class="btn-subtle" data-m3123-marriage-back>返回婚姻与隐情</button></div>':'';
    const adultPrompt=!adultOn?`<div class="county-plan n2-adult-cta"><strong>成人关系与家庭剧情未开启</strong><p class="item-desc">开启后可在个人模式直接游玩友邻、私密伴侣、第三者、匿名者、八卦电台与街坊传闻。</p><button type="button" class="btn-primary" data-n2-enable-adult>一键开启成人关系与家庭剧情</button></div>`:'';
    if(ui.activeTab==='manage'&&sub==='friends'){
      renderPersonalFriends(ui,el,nav,a,ownFriends);
    }else if(ui.activeTab==='manage'&&sub==='anonymous'){
      window.AnonymousLedger.render(ui,el,nav+adultPrompt);
    }else if(ui.activeTab==='manage'&&sub==='private-companion'){
      ui.renderPrivateCompanionDesk(el,nav+marriageReturn+adultPrompt,{lockedActor:a.id});
    }else if(ui.activeTab==='manage'&&sub==='neighbors'){
      const nData=window.NeighborAffairs?.snapshot(e);
      if(nData&&ui.renderNeighborAffairs)ui.renderNeighborAffairs(el,nav+adultPrompt,nData);
    }else if(ui.activeTab==='manage'&&sub==='outside'){
      ui.renderRelationshipDesk(el,nav+marriageReturn+adultPrompt);
    }else if(ui.activeTab==='manage'&&sub==='monastic'){
      ui.renderMonasticLedger(el,nav,{actorId:a.id});
    }else if(ui.activeTab==='manage'&&sub==='radio'){
      renderPersonalRadio(ui,el,nav,a);
    }else if(ui.activeTab==='manage'&&sub==='a5-desk'){
      el.innerHTML=`<section class="n2-panel n2-town">${nav}<div id="a5DeskRoot"></div></section>`;
      window.A5AdultDesk?.render(el.querySelector('#a5DeskRoot'));
    }else {
      const desk=window.N2Desk;
      let content='';
      if(ui.activeTab==='dossiers'){
        content=desk.contacts(ui,a,people().filter(q=>q.id!==a.id&&status(q.id)!=='第三者'));
      }else if(ui.activeTab==='marriages'){
        content=desk.families(ui,a,families(),activeDating());
      }else if(ui.activeTab==='manage'){
        const tasks=personalToday(p),done=completed(tasks);
        const events=personalEvents(a.id);
        const ownIds=new Set(s.marriages.filter(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(q=>q.id===a.id)).map(m=>m.id));
        const personalAlerts=(e.getDailyTodoData({}).items||[]).filter(r=>
          r.category==='pregnant'&&r.targetId===a.id||r.category==='low_compat'&&ownIds.has(r.targetId));
        const relatedView=personalAlerts.length?`<section class="m3128-todo-card" aria-label="与我有关的提醒"><h3>与我有关的提醒</h3>
          <div class="m3128-todo-alerts">${personalAlerts.map(r=>`<button type="button" class="btn-subtle n2-todo" ${r.targetId===a.id?
            `data-n2-person="${esc(a.id)}"`:`data-n2-family="${esc(r.targetId)}"`}><strong>${esc(r.categoryLabel)}</strong><span>${esc(r.reason)}</span></button>`).join('')}</div></section>`:'';
        const button=(event,key,label)=>`<button class="btn-subtle" type="button" data-n2-event="${esc(event.id)}" data-n2-event-act="${key}">${label}</button>`;
        const eventCards=events.map(event=>{
          const stage=event.stage, today=event.day===s.day;
          const controls=stage==='claimed'?'已领取个人补贴':
            stage==='attended'?(event.settled?button(event,'claim','领取个人补贴 ¥80'):'已到场，等待结算'):
            stage==='signed'?(today?button(event,'attend','本人签到'):'')+(event.day>=s.day?button(event,'cancel','取消报名'):'已错过签到'):
            !event.settled&&event.day>=s.day?button(event,'signup','个人报名'):'已结束';
          return `<article class="county-plan n2-todo-card"><strong>第 ${event.day} 天 · ${esc(event.name)}</strong><div class="county-choices">${controls}</div></article>`;
        }).join('');
        const eventView=eventCards?`<p class="item-desc">报名后当天签到，结算后两天内领取补贴。</p><div class="n2-todo-grid">${eventCards}</div>`:
          '<p class="item-desc">暂无开放活动，事务所预约后会显示在这里。</p>';
        const sideJob=window.M3Income?.todo?.(),progress=Number(Boolean(tasks.done.chat))+Number(Boolean(tasks.done.visit||tasks.done.help));
        const visitDone=tasks.done.visit||tasks.done.help;
        content=nav+adultPrompt+`<div id="m3128PersonalTodo" class="m3128-todo-panel"><h2 class="section-heading">我的待办</h2>
          ${sideJob?`<div class="county-choices"><button type="button" class="btn-subtle" data-m3-income>${esc(sideJob)}</button></div>`:''}
          <section class="m3128-todo-card" aria-label="今日进度">
          <header><h3>今日进度</h3><strong>${progress} / 2 已完成</strong></header>
          <ul class="m3128-todo-goals"><li class="${tasks.done.chat?'is-done':''}"><span>与一位街坊聊聊</span><small>${tasks.done.chat?'已完成':'待完成'}</small></li>
          <li class="${visitDone?'is-done':''}"><span>拜访家庭或帮忙</span><small>${visitDone?'已完成':'待完成'}</small></li></ul>
          <div class="county-choices m3128-todo-actions">
          ${!tasks.done.chat?'<button type="button" class="btn-subtle" data-n2-tab="dossiers">去聊天</button>':''}
          ${!visitDone?'<button type="button" class="btn-subtle" data-n2-host>去帮忙</button><button type="button" class="btn-subtle" data-n2-tab="marriages">去拜访</button>':''}
          ${tasks.claimed?'<strong>已领取 ¥45</strong>':done?'<button type="button" class="btn-primary" id="n2ClaimPersonalTodo">领取今日补贴 ¥45</button>':'<small>两项都完成可领取 ¥45</small>'}
          </div></section>
          ${relatedView}
          <section class="m3128-todo-card" aria-label="参加社区活动"><h3>参加社区活动</h3>${eventView}</section>
          <div class="county-choices"><button class="btn-subtle" data-n2-street type="button">临江县商业街</button></div></div>`;
      }else{
        const today=personalToday(p);
        content=todayStrip(ui,a,today)+(window.A5Evening?.markup()||'')+'<div data-a5-pins></div>'+desk.home(ui,a,today)+lifeHub(ui,a)+'<div data-r483-panel></div>';
      }
      el.innerHTML=`<section class="n2-panel n2-town">${content}</section>`;
      desk.bind(ui,el,a);
      window.A5Finder?.mount(el);
      window.A5Evening?.bind(el);
      window.R4QuickActions?.mount(el.querySelector('[data-r483-panel]'),ui);
    }
    el.querySelectorAll('[data-n2-profile]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const q=lookup(b.dataset.n2Profile);if(q)openPeerProfile(ui,q);});
    el.querySelectorAll('[data-n2-person]').forEach(b=>b.onclick=()=>contact(ui,lookup(b.dataset.n2Person)));
    el.querySelectorAll('[data-n2-family]').forEach(b=>b.onclick=()=>{
      const m=E().state.marriages.find(m=>m.id===b.dataset.n2Family&&!E().isMarriageArchived(m));
      if(!m)return;
      if(ui.activeTab!=='marriages'){
        ui.setTab('marriages');
        const body=document.getElementById('deskBody');
        if(body)body.scrollTop=0;
      }
      const card=document.querySelector(`[data-n2-family="${m.id}"]`);
      if(card?.scrollIntoView)card.scrollIntoView({block:'center',behavior:'smooth'});
      window.N2Relations?.family(ui,m);
    });
    el.querySelectorAll('[data-n2-dating-visit]').forEach(b=>b.onclick=()=>{
      const d=(E().state.dating||[]).find(r=>r.id===b.dataset.n2DatingVisit);
      if(d)window.N2Relations?.datingVisit(ui,d);
    });
    el.querySelectorAll('[data-a5-go]').forEach(b=>b.onclick=()=>{if(a.id===actor()?.id)todayGo(ui,b.dataset.a5Go);});
    el.querySelectorAll('[data-a5-jump]').forEach(b=>b.onclick=()=>{
      const group=el.querySelector('.a5-hub-group.is-'+b.dataset.a5Jump),head=group?.querySelector('h2');if(!head)return;
      head.tabIndex=-1;head.focus({preventScroll:true});group.scrollIntoView({block:'start'});
    });
    el.querySelectorAll('[data-r481-open]').forEach(b=>b.onclick=()=>{if(a.id===actor()?.id)window.M3Desk.open(b.dataset.r481Open);});
    const respond=out=>{if(out.ok){top(ui);ui.renderActiveTab();}ui.toast(out.msg,out.ok?'jade':'warn');};
    el.querySelectorAll('[data-n2-event]').forEach(b=>b.onclick=()=>{
      if(a.id===actor()?.id)respond(personalEvent(b.dataset.n2Event,b.dataset.n2EventAct));
    });
    const claim=el.querySelector('#n2ClaimPersonalTodo');
    if(claim)claim.onclick=()=>{if(a.id===actor()?.id)respond(claimPersonalTodo());};
    el.querySelectorAll('[data-n2-street]').forEach(b=>b.onclick=()=>window.N2Street?.open(ui));
    el.querySelectorAll('[data-n2-host]').forEach(b=>b.onclick=()=>window.N2Gossip.open(ui,window.N2Town.host().id));
    el.querySelectorAll('[data-n2-life]').forEach(b=>b.onclick=()=>window.N2Life.open(ui,b.dataset.n2Life));
    el.querySelectorAll('[data-m3-life-plan]').forEach(b=>b.onclick=()=>window.M3LifePlan.open(ui));
    el.querySelectorAll('[data-m3-marriage]').forEach(b=>b.onclick=()=>window.M3Marriage.open(ui));
    el.querySelectorAll('[data-m3-income]').forEach(b=>b.onclick=()=>window.M3Income?.open(ui));
    el.querySelectorAll('[data-m3-requests]').forEach(b=>b.onclick=()=>window.N2Town.openRequests(ui));
    el.querySelectorAll('[data-n2-work]').forEach(b=>b.onclick=()=>window.N2Work?.open(ui));
    el.querySelectorAll('[data-n2-tab]').forEach(b=>b.onclick=()=>{
      if(b.hasAttribute('data-n2-todo'))ui.manageSubTab='todo';
      ui.setTab(b.dataset.n2Tab);
      if(b.dataset.n2Tab==='marriages'){
        const body=document.getElementById('deskBody');
        if(body)body.scrollTop=0;
      }
    });
    el.querySelectorAll('[data-n2-section]').forEach(b=>b.onclick=()=>{
      ui.manageSubTab=b.dataset.n2Section;ui.setTab('manage');
      if(b.dataset.n2Section==='a5-desk'&&window.innerWidth<=1100){
        requestAnimationFrame(()=>document.getElementById('a5DeskRoot')?.scrollIntoView({block:'start',behavior:'smooth'}));
      }
    });
    el.querySelectorAll('[data-n2-enable-adult]').forEach(b=>b.onclick=()=>{window.CountyChronicle?.setAdults(E(),true);ui.renderAll();ui.toast('已开启成人关系与家庭剧情。','jade');});
    el.querySelector('#a5TogetherTile')?.addEventListener('click',()=>window.A5Together.open(ui));
    el.querySelector('#a5NpcTile')?.addEventListener('click',()=>window.A5NpcLife.open(ui));
    el.querySelector('#n2GossipNotebookButton')?.addEventListener('click',()=>window.N2Gossip.notebook(ui));
    el.querySelector('#n2PersonalSettings')?.addEventListener('click',()=>settings(ui));
    el.querySelector('#n2MyHomeBtn')?.addEventListener('click',()=>{
      const cur=actor();if(!cur)return;
      const hf=window.N2Relations?.homeFamilyFor?.(E(),cur.id,{includeSecret:true});
      if(hf?.marriage){
        ui.setTab('marriages');
        const body=document.getElementById('deskBody');
        if(body)body.scrollTop=0;
        const card=document.querySelector(`[data-n2-family="${hf.marriage.id}"]`);
        if(card?.scrollIntoView)card.scrollIntoView({block:'center',behavior:'smooth'});
        window.N2Relations.family(ui,hf.marriage);
        return;
      }
      const esc=ui.escapeAttr;
      const housing=cur.lifeAttrs?.housing||'暂未登记';
      const district=cur.district||'暂未登记';
      ui.openModal(`<section class="county-plan"><h2 class="section-heading">我的家 · ${esc(cur.name)}</h2>
        <p class="item-desc">当前暂无已婚家庭或公开第三者归属家庭（暂未安家）。</p>
        <p class="item-desc">当前街区：${esc(district)} · 住房情况：${esc(housing)}</p>
        <div class="county-choices">
          <button type="button" class="btn-primary" id="n2HomeVisitTab">去「访问家庭」看看</button>
          <button type="button" class="btn-subtle" id="n2HomeClose">关闭</button>
        </div></section>`);
      document.getElementById('n2HomeVisitTab')?.addEventListener('click',()=>{ui.closeModal();ui.switchTab?.('marriages');});
      document.getElementById('n2HomeClose')?.addEventListener('click',()=>ui.closeModal());
    });
    el.querySelector('#n2OwnProfileBtn')?.addEventListener('click',()=>openOwnProfile(ui));
    el.querySelector('#n2MyItemsBtn')?.addEventListener('click',()=>window.N2Items?.openListModal?.(ui));
    el.querySelector('#n2UnspokenSecretsBtn')?.addEventListener('click',()=>openUnspokenSecrets(ui));
    el.querySelector('#n2OpenSandboxBtn')?.addEventListener('click',()=>ui.openSandboxModal());
  }
  const originalProfile=ui.openCharacterProfileModal,originalEncounter=ui.openEncounter,originalActive=ui.renderActiveTab,
    originalManage=ui.renderManage,originalAll=ui.renderAll,originalInit=ui.init,originalWorld=ui.handleWorldEntityClick;
  ui.openCharacterProfileModal=function(ch,...args){
    if(selectedId())return actor()?contact(this,typeof ch==='string'?lookup(ch)||E().findCharacterTarget(ch)?.char:ch):chooser(this);
    return originalProfile.call(this,ch,...args);
  };
  ui.openEncounter=function(ent){
    if(!selectedId())return originalEncounter.call(this,ent);
    if(!actor())return chooser(this);
    return window.N2Gossip?.source(ent?.id)?window.N2Gossip.open(this,ent.id):contact(this,ent?.char);
  };
  ui.handleWorldEntityClick=function(ent){
    if(selectedId()&&!actor())return chooser(this);
    if(actor()){
      if(ent?.char){window.AudioSys.play('tea');return this.openEncounter(ent);}
      if(ent?.action==='open_matchboard')return window.N2Town.notebook(this);
      if(ent?.action==='open_dossiers'||ent?.action==='open_marriages'){
        this.setTab(ent.action==='open_dossiers'?'dossiers':'marriages');
        if(window.innerWidth<=1100)document.querySelector('.desk-panel')?.scrollIntoView({block:'start'});
        return;
      }
    }
    return originalWorld.call(this,ent);
  };
  ui.renderManage=function(...args){
    if(selectedId())return this.renderActiveTab();
    return originalManage.apply(this,args);
  };
  ui.renderActiveTab=function(...args){
    window.A5View?.sync();
    if(!selectedId())return originalActive.apply(this,args);
    if(actor())return withDirectory(()=>personal(this));
    const el=document.getElementById('pane-'+this.activeTab);
    if(!el)return;
    el.innerHTML=`<section class="county-panel"><h2 class="section-heading">当前人物暂不可用</h2>
      <p class="item-desc">${this.escapeAttr(data().actorName||'已选择的人物')}目前不在可操作名单中。可能已离场、归档或退出本局。</p>
      <p>不会自动进入红娘模式。请手动选择下一位人物，或切回红娘。</p>
      <button type="button" class="btn-primary" id="n2UnavailableChoose">选择人物</button></section>`;
    el.querySelector('#n2UnavailableChoose').onclick=()=>chooser(this);
  };
  ui.renderAll=function(...args){return withDirectory(()=>{const r=originalAll.apply(this,args);top(this);return r;});};
  ui.init=function(...args){
    if(actor())window.N2Town.visit(E().state.currentScene);
    document.getElementById('n2ActorButton').onclick=()=>chooser(this);
    document.getElementById('n2CommerceStreet').onclick=()=>actor()?window.N2Street?.open(this):chooser(this);
    return originalInit.apply(this,args);
  };
  function matchmaker(){
    return {id:'n2-matchmaker',name:'红娘',gender:'F',age:29,job:'婚介所老板',look:{skin:'#fde4d2',templateId:'f_career_thirty'},
      portraitStyling:{accessory:'camellia_brooch'}};
  }
  function flirtBonusAmount(value){
    const v=Math.floor(Number(value)||0);
    return v>=80?500+(v-80)*50:0;
  }
  function awardFlirtBonus(participants,activityLabel='私密活动'){
    const eng=E(),s=eng?.state;
    if(!s||!Array.isArray(participants)||!participants.length)return {total:0,notes:[],msg:''};
    const seen=new Set(),notes=[];
    let total=0;
    const isPersonal=Boolean(selectedId());
    for(const person of participants){
      if(!person?.id||seen.has(person.id))continue;
      seen.add(person.id);
      if(!(Number.isFinite(person.age)&&person.age>=18))continue;
      const p=profile(person.id);
      const val=effectiveStat(person.id,'flirt');
      const baseBonus=flirtBonusAmount(val);
      if(baseBonus<=0)continue;
      const doubled=hasSuccubusTraining(person.id);
      const bonus=adultRevenue(person.id,doubled?baseBonus*2:baseBonus);
      if(isPersonal){
        credit(bonus,person.id,{ledger:'bonus75'});
      }else{
        s.money=(Number(s.money)||0)+bonus;
        if(s.stats)s.stats.totalIncome=(s.stats.totalIncome||0)+bonus;
        p.personalBalance=Math.min(1e9,(Number(p.personalBalance)||0)+bonus);
      }
      total+=bonus;
      notes.push(`${person.name||'参与者'}（风骚 ${val}${doubled?' · 魅魔培训 ×2':''}）+¥${bonus}`);
    }
    const msg=notes.length?` ${activityLabel}风骚值收益：${notes.join('，')}。`:'';
    return {total,notes,msg};
  }
  function calcHotelServiceFee(person,askServiceFee=false){
    if(!person||!(Number.isFinite(person.age)&&person.age>=18))return 0;
    const isSpecial=person.job==='失足妇女'||person.rareOccName==='失足妇女';
    const base=isSpecial?1000:0;
    const extra=askServiceFee?500:0;
    return base+extra;
  }
  function favoriteIds(){
    const d=data();
    if(!Array.isArray(d.favorites))d.favorites=[];
    return d.favorites;
  }
  function pregnancySummary(e,person,adultOn,marriage=null){
    if(!person||!(Number(person.age)>=18))return null;
    const preg=window.FamilyLife?.pregnancyInfo?.(e,person,{includeAnonymous:adultOn})||null;
    if(preg){
      const rem=Math.max(0,Number(preg.remaining)||0);
      const weeks=Math.max(0,Math.floor((270-Math.min(270,rem))/7));
      return {active:true,source:preg.anonymous?'匿名记录':'婚前记录',remaining:rem,weeks,
        due:`第 ${preg.year} 年 ${preg.month} 月 ${preg.day} 日`,
        father:preg.anonymous?'未知':(preg.father?.name||'未知（旧档未登记）')};
    }
    const sp=window.SpousePregnancy?.status?.(e,marriage,person.id,{activeOnly:true})||null;
    if(sp?.active){
      const rem=Math.max(0,Number(sp.remaining)||0);
      const weeks=Math.max(0,Math.floor((270-Math.min(270,rem))/7));
      const src=sp.detached?(sp.detachedReason==='divorce'?'离婚后继续':'原计划继续'):sp.pressured?'夫妻受压计划':'夫妻自愿计划';
      return {active:true,source:src,remaining:rem,weeks,
        due:sp.due?`第 ${sp.due.year} 年 ${sp.due.month} 月 ${sp.due.day} 日`:'',
        father:sp.father?.name||'未知（旧档未登记）'};
    }
    const hh=person.gender==='F'?(window.HouseholdRelations?.pregnanciesForPerson?.(e,person.id)||[]).find(info=>info?.motherId===person.id):null;
    if(hh){
      const rawRem=Number.isFinite(Number(hh.remaining))?Number(hh.remaining):
        Number.isSafeInteger(hh.dueDay)?hh.dueDay-Number(e.state?.day||0):
        Number.isSafeInteger(hh.due)?hh.due-Number(e.state?.day||0):0;
      const rem=Math.max(0,rawRem);
      const weeks=Math.max(0,Math.floor((270-Math.min(270,rem))/7));
      const fatherName=hh.fatherName?(window.MonasticKin?.parentText?.(e,hh.fatherId,hh.fatherName)||hh.fatherName):'未登记';
      return {active:true,source:hh.private?'私密孕期':'家庭孕期',remaining:rem,weeks,due:'',father:fatherName};
    }
    return null;
  }
  function renderPregnancyCard(info,esc){
    if(!info?.active)return '';
    return `<div class="county-plan n2-pregnancy-banner" id="n2ProfilePregnancyCard" role="status"><strong>怀孕中 · ${esc(info.source)}</strong><p class="item-desc">当前约第 ${info.weeks} 周 · 距预产期 ${info.remaining} 天${info.due?'（'+esc(info.due)+'）':''} · 生父：${esc(info.father)}</p></div>`;
  }
  function renderChildListFold(e,person,esc,adultOn){
    if(!person?.id)return '';
    const wards=window.ChildCustody?.forCaregiver?.(e,person.id)||[];
    const wardKeys=new Set(wards.map(r=>r.key));
    const records=window.FamilyLife?.forParent?.(e,person.id)||[];
    const listed=records.filter(r=>!wardKeys.has(r.key));
    const secret=adultOn&&window.SecretFamily?.forPerson?window.SecretFamily.forPerson(e,person.id):[];
    const childBtn=(key,child)=>{
      const g=child?.gender==='m'?'男':child?.gender==='f'?'女':'';
      const ageText=window.FamilyLife?.byKey?.(e,key)?'已独立':(e.formatChildAge?.(window.FamilyLife?.age?.(e,child)??0)||'新生儿');
      const name=child?.nickname||'子女';
      const extra=[g,ageText,child?.fatherUnknown?'父亲未知':''].filter(Boolean).join(' · ');
      return `<button type="button" class="btn-subtle btn-xs" data-n2-child-life="${esc(key)}">${esc(name)}（${esc(extra)}）</button>`;
    };
    const parts=[];
    if(listed.length){
      parts.push(`<details class="profile-fold county-plan"><summary>子女档案 · ${listed.length} 位</summary><div class="county-choices">${listed.map(r=>childBtn(r.key,r.child)).join('')}</div></details>`);
    }
    if(wards.length){
      parts.push(`<details class="profile-fold county-plan"><summary>跟随照护 · ${wards.length} 位</summary><div class="county-choices">${wards.map(r=>childBtn(r.key,r.child)).join('')}</div></details>`);
    }
    if(secret.length){
      const born=secret.filter(r=>r.status==='born').length;
      const pending=secret.some(r=>r.status==='pending');
      parts.push(`<details class="profile-fold county-plan"><summary>秘密子女 · ${born} 位${pending?' · 有计划进行中':''}</summary><div class="county-choices">${secret.map(r=>r.status==='pending'?`<span class="item-desc">秘密计划 · 还需 ${window.SecretFamily.remaining(e,r)} 个月</span>`:childBtn(r.child?.id||'',r.child)).join('')}</div></details>`);
    }
    return parts.join('');
  }
  function renderThirdPartyLogsFold(e,person,esc,adultOn){
    if(!adultOn||!person?.id||!window.N2Relations?.thirdPartyLogsFor)return '';
    const logs=window.N2Relations.thirdPartyLogsFor(e,person.id)||[];
    return `<details class="profile-fold county-plan"><summary>第三者互动档案 · ${logs.length} 条</summary>${logs.length?`<ul>${logs.slice(0,25).map(r=>`<li>第 ${r.day} 天 · ${esc(r.actorName)} ↔ ${esc(r.partnerName)} · ${esc(r.label)}${r.amount?`（${r.amount>0?'+':''}¥${r.amount}）`:''} · ${esc(r.note)}</li>`).join('')}</ul>`:'<p class="item-desc">暂无第三者互动档案记录。</p>'}</details>`;
  }
  function isFavorite(id){return Boolean(id&&favoriteIds().includes(id));}
  function toggleFavorite(id){
    if(!id||!lookup(id))return {ok:false,favorited:false,msg:'未找到可收藏的人物。'};
    const list=favoriteIds(),idx=list.indexOf(id),before=[...list];
    let favorited=false;
    if(idx>=0){list.splice(idx,1);favorited=false;}
    else{list.push(id);favorited=true;}
    let saved=false;
    try{saved=save()===true;}catch{}
    if(!saved){
      list.splice(0,list.length,...before);
      return {ok:false,favorited:idx>=0,msg:'存档未写入，收藏状态保持不变，请稍后重试。'};
    }
    return {ok:true,favorited,msg:favorited?'★ 已收藏该主角，切换时将优先排在最前面。':'已取消收藏该主角。'};
  }
  function recordHotelCheckin(participants,venueName=''){
    if(venueName!=='宜家酒店'||!Array.isArray(participants)||!participants.length)return {recorded:false,count:0};
    const seen=new Set();
    let count=0;
    for(const person of participants){
      if(!person?.id||seen.has(person.id))continue;
      seen.add(person.id);
      if(!(Number.isFinite(person.age)&&person.age>=18))continue;
      const p=profile(person.id);
      p.hotelCount=Math.min(1e6,(Number(p.hotelCount)||0)+1);
      const roster=window.FamilyLife?.roster?.(E());
      for(const c of roster?.get?.(person.id)||[person])c.hotelCount=p.hotelCount;
      count++;
    }
    return {recorded:count>0,count};
  }
  window.N2={infertile,contracepted,withRoster,withDirectory,pregnancySummary,actor,profile,effectiveStat,statDisplay,chosenWorker,adultFee,adultRevenue,ordinaryPregnancyRisk,energyCap,energyText,energyMarkup,getEnergy,setEnergy,isNearDeath,canSpendEnergy,energyCost,spendEnergy,restoreEnergy,dailyEnergyRecover,succubusTrainingRemainingDays,hasSuccubusTraining,activateSuccubusTraining,pawnGossipExposureBonus,resolvePawnDisclosure,people,playable,lookup,contact,settings,openOwnProfile,openPeerProfile,openUnspokenSecrets,getUnspokenSecrets,conversationKing,addUnspokenSecret,removeUnspokenSecret,flirtBonusAmount,awardFlirtBonus,calcHotelServiceFee,recordHotelCheckin,isFavorite,toggleFavorite,chooser,pay,credit,save,known,protected:protectedAt,recognize,talk,rapport,careers,careerFee,setCareer,privateWearDiscount,
    welcome,unread,utility,personalEventUI,
    selectedId,balance,walletMode,walletLabel,setWalletMode,get sharedWallet(){return walletMode()==='shared';},hotelPregnancy,invite,matchmaker,redSprite,status,select,gainRapport,adjustRapport,personalProgress,personalEvents,personalEvent,claimPersonalTodo};
})();
