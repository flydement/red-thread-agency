'use strict';
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,H=()=>window.M3174ProfileHealth,D=()=>window.M386ExperienceDetails;
  const ordinary=['hand','foot','oral','anal','chest','vaginal'];
  const wellness=Object.freeze([
    {key:'private',label:'私处保养',price:50,parts:['pelvis'],hp:10},
    {key:'chest',label:'艾草胸贴',price:50,parts:['chest'],hp:10},
    {key:'milk',label:'全身牛奶浴',price:200,parts:'all',hp:5},
    {key:'ice',label:'口含阴含大冰棒',price:50,parts:['mouth','pelvis'],hp:10},
    {key:'rinsing',label:'深入灌肠',price:50,parts:['anus','hips'],hp:10},
    {key:'massage',label:'全身按摩',price:200,parts:['head','hands','feet','upper','hips','belly'],hp:5}
  ]);
  const modeName={show:'卖弄自己',massage:'裸体推拿'};
  const sessions=new WeakMap(),poolChats=new WeakMap(),personal={source:'personal'};
  const clamp=(n,low=0,high=100)=>Math.min(high,Math.max(low,Number(n)||0));
  const yen=n=>'¥'+Number(n).toLocaleString('zh-CN');
  const unique=list=>Array.isArray(list)&&new Set(list).size===list.length;
  const fail=msg=>({ok:false,msg});
  const canPlay=p=>p?.age>=18&&N()?.playable?.(p);
  const allowed=e=>window.M3Experience?.enabled?.(e);
  const own=id=>N()?.actor?.()?.id===id;
  const save=()=>{try{return N().save()===true;}catch{return false;}};
  const item=key=>wellness.find(row=>row.key===key);
  const text=(x)=>String(x??'');
  const rand=rng=>Math.max(0,Math.min(.999999,Number(rng())||0));
  function pickCount(lo,hi,value,rng){
    const center=(lo+hi)/2,tilt=(clamp(value)-50)/50;
    const weights=Array.from({length:hi-lo+1},(_,i)=>Math.exp((lo+i-center)*.55*tilt));
    let n=rand(rng)*weights.reduce((a,b)=>a+b,0);
    for(const [i,w] of weights.entries()){if((n-=w)<0)return lo+i;}
    return hi;
  }
  const eligible=(e,a,p)=>p?.gender!==a.gender&&window.M3Experience.allowed(e,a,p)&&
    window.RelationshipOrientation?.mutual(a,p)&&p.privateDailyIntimacyPreference!==false&&a.privateDailyIntimacyPreference!==false;
  const choices=(e,a,p)=>{
    if(!eligible(e,a,p))return [];
    const status=[a,p].map(q=>H().read(e,q.id));
    return ordinary.filter(key=>!D().healthBlock(e,[a,p],{types:[key],activity:'bath_cafe'}));
  };
  function temporary(e,a){
    const gender=a.gender==='F'?'M':'F';
    const p=e.generateRandomCharacter('nightclub',{forceRandom:true,streetEncounter:true,gender});
    return {...p,ageStatsNpc:true,age:Math.max(21,p.age),gender,orientation:'hetero',status:'single',privateDailyIntimacyPreference:true,
      privateCompanionIntimacyPreference:true,n2HotelPreference:true,countyHouseholdPressure:false};
  }
  // Only a completed pool conversation contributes a priority entry.
  // This is a same-day UI preference, not a new contact record or consent.
  function rememberPoolContact(id){
    const e=E(),actor=N()?.actor();
    if(!actor?.id||!e?.state||id===actor.id||!N().lookup(id))return;
    let recent=poolChats.get(e.state);
    if(recent?.day!==e.state.day){
      recent={day:e.state.day,byActor:new Map()};
      poolChats.set(e.state,recent);
    }
    const prior=recent.byActor.get(actor.id)||[];
    recent.byActor.set(actor.id,[id,...prior.filter(key=>key!==id)].slice(0,10));
  }
  function begin(mode,rng=Math.random){
    const a=N()?.actor(),e=E();
    if(!Object.hasOwn(modeName,mode)||!canPlay(a)||!allowed(e))return fail('此活动仅在开启成人剧情后向成年角色开放。');
    const a5=window.A5AdultDesk?.guardMain?.(a,'bath');
    if(a5)return fail(a5);
    if(!window.RelationshipOrientation?.acceptsGender(a,a.gender==='F'?'M':'F')||a.privateDailyIntimacyPreference===false)
      return fail('当前角色的意愿或取向不符合异性邀约条件。');
    const stat=clamp(N().effectiveStat(a.id,mode==='show'?'flirt':'appeal'));
    const wanted=pickCount(mode==='show'?1:3,5,stat,rng),guests=[];
    if(mode==='show'){
      const eligiblePool=new Map(N().people().filter(p=>p?.id&&choices(e,a,p).length).map(p=>[p.id,p]));
      const recent=poolChats.get(e.state);
      const prioritized=recent?.day===e.state.day?recent.byActor.get(a.id)||[]:[];
      for(const id of prioritized){
        if(guests.length>=wanted)break;
        const p=eligiblePool.get(id);
        if(!p)continue;
        eligiblePool.delete(id);
        guests.push({p,temp:false,categories:choices(e,a,p)});
      }
      const pool=[...eligiblePool.values()];
      while(guests.length<wanted&&pool.length){
        const p=pool.splice(Math.floor(rand(rng)*pool.length),1)[0];
        guests.push({p,temp:false,categories:choices(e,a,p)});
      }
    }else{
      // These generated adults exist in this session only; they never enter the contact or matchmaking rosters.
      for(let i=0;i<15&&guests.length<wanted;i++){
        const p=temporary(e,a),categories=choices(e,a,p);
        if(!categories.length)continue;
        const count=1+Math.floor(rand(rng)*3),acts={};
        for(let j=0;j<count;j++){
          const key=categories[Math.floor(rand(rng)*categories.length)];acts[key]=(acts[key]||0)+1;
        }
        guests.push({p,temp:true,categories,acts});
      }
    }
    if(!guests.length||mode==='massage'&&guests.length<3)return fail('没有足够符合条件的成年对象，未扣费或登记。');
    const draft={state:e.state,day:e.state.day,id:a.id,mode,wanted,guests,used:false};
    sessions.set(e,draft);
    return {ok:true,draft};
  }
  function poolSoloInfo(guestId){
    const a=N()?.actor(),e=E(),p=N()?.lookup(guestId);
    if(!canPlay(a)||!allowed(e))return fail('开启成人剧情后，成年角色可以发起池边一对一。');
    if(!p||p.id===a.id)return fail('这位是临时池客，暂只支持聊天。');
    const categories=choices(e,a,p);
    if(!categories.length)return fail('当前意愿、取向或状态不符合一对一条件。');
    return {ok:true,a,p,categories};
  }
  function openPoolSolo(ui,guestId,back){
    const info=poolSoloInfo(guestId),e=E();
    if(!info.ok){back?.(info);return;}
    const {a,p,categories}=info;
    const draft={state:e.state,day:e.state.day,id:a.id,mode:'show',pool:true,scene:e.state.currentScene,
      wanted:1,guests:[{p,temp:false,categories}],used:false};
    sessions.set(e,draft);
    open(ui,back,null,draft);
  }
  function poolDuoInfo(ids){
    if(!unique(ids)||ids.length!==2)return fail('请先和两位不同的池客聊天。');
    const rows=ids.map(poolSoloInfo);
    if(rows.some(row=>!row.ok))return fail('最近聊过的两位里有客人暂不符合二对一条件。不会换成其他人。');
    return {ok:true,a:rows[0].a,guests:rows.map(({p,categories})=>({p,categories,temp:false}))};
  }
  function openPoolDuo(ui,ids,back){
    const info=poolDuoInfo(ids),e=E();
    if(!info.ok){back?.(info);return;}
    const draft={state:e.state,day:e.state.day,id:info.a.id,mode:'show',pool:true,duo:true,scene:e.state.currentScene,
      wanted:2,guests:info.guests,used:false};
    sessions.set(e,draft);
    open(ui,back,null,draft);
  }
  function wellnessQuote(e,id,key){
    const part=key?.startsWith('part-')?key.slice(5):'';
    const row=part&&H().read(e,id).parts.some(p=>p.id===part)?{key,parts:[part],hp:10,price:50}:item(key);if(!row)return null;
    const state=H().read(e,id);
    const cols=[...(row.parts==='all'?[{id:'overall',label:'个人',value:state.overall,cleanliness:state.overallCleanliness}]:[]),
      ...state.parts.filter(p=>row.parts==='all'||row.parts.includes(p.id))];
    const raw=e.state.n2?.profiles?.['p:'+id]?.health174;
    const blocked=cols.filter(p=>p.value===0||H().untreated(raw?.conditions,p.id));
    const changes=cols.filter(p=>!blocked.includes(p)).map(p=>({...p,
      hp:Math.min(row.hp,100-p.value),loss:Math.min(row.clean||0,p.cleanliness)}));
    return {row,changes,blocked,available:changes.some(p=>p.hp>0)};
  }
  function buyCare(key){
    const a=N()?.actor(),e=E();
    if(!canPlay(a)||!own(a.id))return fail('仅当前成年角色可购买。');
    const q=wellnessQuote(e,a.id,key);
    if(!q?.available)return fail(q?.blocked.length?'需要修复的部位健康度为 0 或有未治疗的特殊状态，请先去华佗诊所。':'健康度已满，不必付费。');
    const p=N().profile(a.id),balance=p.personalBalance,prior=p.health174,raw=prior||{};
    if(!N().pay(q.row.price,a.id,personal))return fail('个人钱包余额不足，未扣款。');
    const next={...raw,parts:{...raw.parts},cleanliness:{...raw.cleanliness,parts:{...raw.cleanliness?.parts}}};
    for(const col of q.changes){
      if(col.id==='overall')next.overall=col.value+col.hp;
      else{
        next.parts[col.id]=col.value+col.hp;
        if(col.loss)next.cleanliness.parts[col.id]=col.cleanliness-col.loss;
      }
    }
    p.health174=next;
    if(!save()){
      if(prior===undefined)delete p.health174;else p.health174=prior;
      p.personalBalance=balance;
      return fail('存档未写入，费用和状态均未变动。');
    }
    const note=q.changes.flatMap(c=>[
      c.hp?c.label+'健康度 +'+c.hp:'',c.loss?c.label+'整洁度 −'+c.loss:''
    ].filter(Boolean)).join('；');
    return {ok:true,msg:'支付 '+yen(q.row.price)+'。'+note+'。'};
  }
  function buyCareMany(keys){
    const a=N()?.actor(),e=E();
    if(!canPlay(a)||!own(a.id))return fail('仅当前成年角色可购买。');
    const unique=[...new Set((Array.isArray(keys)?keys:[]).filter(Boolean))];
    if(!unique.length)return fail('请先勾选至少一个保养部位。');
    const quotes=[];
    for(const key of unique){
      const q=wellnessQuote(e,a.id,key);
      if(!q?.available)return fail(q?.blocked.length?'有勾选部位健康度为 0 或有未治疗的特殊状态，请先去华佗诊所。':'有勾选部位健康度已满，不必重复付费。');
      quotes.push(q);
    }
    const totalPrice=quotes.reduce((sum,q)=>sum+q.row.price,0);
    const p=N().profile(a.id),balance=p.personalBalance,prior=p.health174,raw=prior||{};
    if(!N().pay(totalPrice,a.id,personal))return fail('个人钱包余额不足（需 '+yen(totalPrice)+'），未扣款。');
    const next={...raw,parts:{...raw.parts},cleanliness:{...raw.cleanliness,parts:{...raw.cleanliness?.parts}}};
    const notes=[];
    for(const q of quotes){
      for(const col of q.changes){
        const curVal=col.id==='overall'?(next.overall??col.value):(next.parts[col.id]??col.value);
        const gain=Math.min(q.row.hp,100-curVal);
        if(gain<=0)continue;
        if(col.id==='overall')next.overall=curVal+gain;
        else next.parts[col.id]=curVal+gain;
        notes.push(col.label+'健康度 +'+gain);
        if(col.loss){
          const curClean=next.cleanliness.parts[col.id]??col.cleanliness;
          const loss=Math.min(col.loss,curClean);
          if(loss>0){next.cleanliness.parts[col.id]=curClean-loss;notes.push(col.label+'整洁度 −'+loss);}
        }
      }
    }
    p.health174=next;
    if(!save()){
      if(prior===undefined)delete p.health174;else p.health174=prior;
      p.personalBalance=balance;
      return fail('存档未写入，费用和状态均未变动。');
    }
    window.A5AdultDesk?.noteBathCare?.();
    return {ok:true,msg:'已一次办理 '+quotes.length+' 项，共支付 '+yen(totalPrice)+'。'+notes.join('；')+'。'};
  }
  const restored=(o,k,had,value)=>had?o[k]=value:delete o[k];
  const snapshot=(o,keys)=>keys.map(k=>[k,Object.hasOwn(o,k),o[k]]);
  function settle(draft,selected,confirmed){
    const e=E(),a=N()?.actor();
    if(!draft||draft.used||sessions.get(e)!==draft||draft.state!==e.state||draft.day!==e.state.day||
      draft.id!==a?.id||(draft.pool&&draft.scene!==e.state.currentScene)||!canPlay(a)||!allowed(e))return fail('名单已失效，请重新抽取。');
    if(!selected||typeof selected!=='object'||Array.isArray(selected)||!unique(confirmed))return fail('请逐位确认。');
    const play=draft.mode==='show',plans=[];
    for(const row of draft.guests){
      const p=row.temp?row.p:N().lookup(row.p.id);
      const keys=play?(Object.hasOwn(selected,row.p.id)?selected[row.p.id]:[]):Object.keys(row.acts);
      if(!unique(keys))return fail('有重复项目，未结算。');
      if(!keys.length)continue;
      const live=choices(e,a,p);
      if(keys.some(k=>!row.categories.includes(k)||!live.includes(k)))return fail('参与意愿或健康状态已变化，请重选这场的项目。');
      const acts=play?Object.fromEntries(keys.map(k=>[k,1])):row.acts;
      const occurrences=Object.values(acts).reduce((sum,n)=>sum+n,0);
      plans.push({p,temp:row.temp,acts,occurrences});
    }
    if(draft.duo&&plans.length!==2)return fail('请给两位池客各选至少一个项目。');
    if(!plans.length)return fail('请先选至少一个项目。');
    const people=[a,...plans.map(row=>row.p)];
    if(confirmed.length!==people.length||people.some(p=>!confirmed.includes(p.id)))return fail('请让本人和每一位参与者分别确认。');
    const events=plans.flatMap(({p,acts,occurrences})=>[a,p].map(person=>({person,counts:acts,occurrences})));
    const wear=H().batch(events,people);
    const costs=new Map();
    for(const {p,temp,occurrences} of plans)for(const who of (temp?[a]:[a,p])){
      const cost=N().energyCost(who.id,5,{bodyActivity:'intimacy',intimacyPartners:[a,p],categoryItems:occurrences}).cost;
      costs.set(who.id,(costs.get(who.id)||0)+cost);
    }
    if([...costs].some(([id,cost])=>N().getEnergy(id)<=0||N().getEnergy(id)<cost))
      return fail('有参与者精力不足，未扣除或计次。');
    const total=plans.reduce((n,p)=>n+p.occurrences,0),reward=play?30*total:0,
      balance=N().balance(a.id,'personal');
    if(balance+reward>1e9)return fail('个人钱包余额已达上限，不能结算收入。');
    const warning=H().checkWear(e,wear,{confirmLow:true});
    if(warning)return fail(warning);
    // Record exact classifications and settle all changes together, or restore the preceding state.
    const state=e.state,prior=state.m36Experience,roster=window.FamilyLife.roster(e);
    const targets=new Set(people.flatMap(p=>[p,...(roster.get(p.id)||[])]));
    const priorPeople=[...targets].map(p=>[p,snapshot(p,['intimacyStatus','intimacyConfirmed','sexualHistoryLocked'])]);
    const priorProfiles=people.filter(p=>!plans.some(r=>r.temp&&r.p.id===p.id)).map(p=>{
      const row=N().profile(p.id);return [row,snapshot(row,['energy','staminaReserve347','personalBalance','health174'])];
    });
    const rollback=()=>{
      if(prior===undefined)delete state.m36Experience;else state.m36Experience=prior;
      for(const [o,fields] of [...priorPeople,...priorProfiles])for(const f of fields)restored(o,...f);
      for(const {p,temp} of plans)if(temp)delete state.n2?.profiles?.['p:'+p.id];
      return fail('未写入本场结算，经验、余额和状态均未变动。');
    };
    const applyCafe=()=>{
      state.m36Experience={...prior};
      const sessionPeers={id:a.id,count:new Set(plans.map(r=>r.p.id)).size};
      let first=true;
      for(const {p,acts,occurrences} of plans){
        if(!window.PrivateHistory.recordMany(e,[a,p],{activity:'bath_cafe',clubActCounts:acts,occurrences,sessionPeers,groupSkipIds:first?[]:[a.id]}))
          return {ok:false};
        first=false;
      }
      H().applyBatch(wear.filter(([p])=>!plans.some(row=>row.temp&&row.p.id===p.id)));
      for(const [id,cost] of costs)if(cost)N().setEnergy(id,N().getEnergy(id)-cost);
      // Do not persist temporary guests' ledgers or profiles, only the active character's transaction.
      for(const {p,temp} of plans)if(temp){
        delete state.m36Experience['p:'+p.id];delete state.n2?.profiles?.['p:'+p.id];
      }
      if(reward&&!N().credit(reward,a.id,{...personal,ledger:'night75'}))return {ok:false};
      window.M3Settlement?.note(e,[a],draft.pool?(draft.duo?'池边二对一结算':'池边一对一结算'):'二楼小馆结算',false,!draft.pool);
      window.A5AdultDesk?.noteMain?.(a,'bath');
      return {ok:true,reward,total,people:plans.length,msg:'已完成 '+plans.length+' 位对象、'+total+' 项。'+(reward?'个人钱包到账 '+yen(reward)+'。':'不扣钱包。')};
    };
    const cleanupTemps=()=>{for(const {p,temp} of plans)if(temp)delete state.n2?.profiles?.['p:'+p.id];};
    if(window.R4Tx?.runBatch){
      const snapshotTargets=[
        [state,['m36Experience']],
        ...[...targets].map(p=>[p,['intimacyStatus','intimacyConfirmed','sexualHistoryLocked']]),
        ...priorProfiles.map(([row])=>[row,['energy','staminaReserve347','personalBalance','health174']])
      ];
      return window.R4Tx.runBatch('bath_cafe',{
        draft:draft,
        lockKey:'batch:bath_cafe:'+a.id,
        snapshotTargets,
        apply:applyCafe,
        save,
        failMsg:'未写入本场结算，经验、余额和状态均未变动。',
        errorMsg:()=>'未写入本场结算，经验、余额和状态均未变动。',
        onRollback:cleanupTemps,
        onCommit:()=>{draft.used=true;sessions.delete(e);}
      });
    }
    const res=applyCafe();
    if(!res.ok||!save())return rollback();
    draft.used=true;sessions.delete(e);
    return res;
  }
  function open(ui,back,notice=null,draft=null){
    const a=N()?.actor(),e=E(),esc=value=>ui.escapeAttr(text(value));
    if(!canPlay(a)){ui.toast?.('请先选择成年角色。','warn');return;}
    const state=e.state;
    if(draft&&(draft.state!==state||draft.id!==a.id||draft.day!==state.day)){
      if(draft.pool){back?.(fail('当前池边名单已失效，请重新找这位客人。'));return;}
      draft=null;
    }
    const pool=Boolean(draft?.pool);
    const label=key=>({hand:'手部',oral:'口部',chest:'胸部',foot:'足部',vaginal:'阴部',anal:'肛门'})[key]||key;
    const button=(content,attr='',primary=false)=>'<button type="button" class="'+(primary?'btn-primary':'btn-subtle')+'" '+attr+'>'+esc(content)+'</button>';
    const portrait=p=>window.PortraitEngine?.renderPortraitSVG({...p,look:p.look?{...p.look}:undefined},{mode:'avatar',decorative:true})||'';
    const variants=allowed(e)?
      '<div class="m3188-cafe-activities">'+
      button('卖弄自己','data-cafe-mode="show"',true)+button('裸体推拿','data-cafe-mode="massage"')+'</div>'+
      '<p class="item-desc">前者按风骚值影响抽到 1–5 人的概率，完成每人每项到账 ¥30；后者按性感值影响抽到 3–5 人的概率，系统为每位抽 1–3 项，不手选、不收钱包。当天在大汤池实际聊过、仍符合条件的常驻人物优先出现；仍需逐位确认。候选不足时不强行配人。</p>':
      '<p class="item-desc">开启成人剧情后，才显示二楼活动。保养项目不受此影响。</p>';
    const cards=pool?'':wellness.map(({key,label,price})=>{
      const q=wellnessQuote(e,a.id,key),short=q.row.parts==='all'?'个人及各部位':q.changes.concat(q.blocked).map(p=>p.label).join('、');
      const details=q.changes.filter(p=>p.hp||p.loss).map(p=>esc(p.label+
        (p.hp?'健康度 '+p.value+'→'+(p.value+p.hp):'')+(p.loss?'　整洁度 '+p.cleanliness+'→'+(p.cleanliness-p.loss):'')));
      const balance=N().balance(a.id,'personal');
      const info=q.available?'':q.blocked.length?'有部位健康度为 0 或有未治疗的特殊状态，需去诊所。':'相关健康度已满。';
      const disabled=!q.available||balance<price;
      return '<article class="m3188-care"><h4>'+esc(label)+'</h4><p>'+esc(short)+'健康度 +'+q.row.hp+
        (q.row.clean?' · 相应整洁度 −'+q.row.clean:'')+'</p>'+
        (details.length?'<small>'+details.join('；')+'</small>':'')+
        (q.blocked.length&&q.available?'<small>健康度为 0 或有未治疗状态的部位不参加。</small>':'')+
        (info||balance<price?'<small>'+esc(info||(balance<price?'个人钱包余额不足。':''))+'</small>':'')+
        button('办理 · '+yen(price),'data-cafe-care="'+key+'"'+(disabled?' disabled':''))+'</article>';
    }).join('');
    const hState=H().read(e,a.id),careableCount=hState.parts.filter(p=>wellnessQuote(e,a.id,'part-'+p.id)?.available).length;
    const flirtVal=clamp(N().effectiveStat?.(a.id,'flirt')??0),appealVal=clamp(N().effectiveStat?.(a.id,'appeal')??0);
    const cafeKpis=pool?'':'<div class="a5-ledger-kpis" aria-label="当前状态概览"><div><span>个人健康</span><strong>'+Math.round(hState.overall)+'/100</strong></div>'+
      '<div class="'+(careableCount?'is-hi':'')+'"><span>可保养部位</span><strong>'+careableCount+' 处</strong></div>'+
      '<div><span>风骚 / 性感</span><strong>'+flirtVal+' / '+appealVal+'</strong></div></div>';
    const partCare=pool?'':'<section class="county-plan m3217-part-care" id="m3211PartCare">'+
      '<div class="m3217-part-care-head"><h4>指定部位保养 · ¥50 / 项（可多选）</h4><small class="item-desc">勾选后统一校验、扣费与结算，不弹下拉框。</small></div>'+
      '<div class="m3217-part-care-grid">'+hState.parts.map(p=>{
        const q=wellnessQuote(e,a.id,'part-'+p.id);
        const stateText=q.available?'+'+Math.min(10,100-p.value):q.blocked.length?'先去诊所':'已满';
        return '<label class="county-opt m3217-part-care-opt'+(q.available?'':' is-disabled')+'">'+
          '<input type="checkbox" data-part-care="'+esc(p.id)+'"'+(!q.available?' disabled':'')+'>'+
          '<span class="m3217-part-care-copy"><b>'+esc(p.label)+'</b><small>'+p.value+'/100 · '+esc(stateText)+'</small></span></label>';
      }).join('')+'</div>'+
      '<div class="m3217-part-care-foot"><p id="m3217PartCareSummary" class="item-desc" role="status">已选 0 项 · 预计 ¥0</p>'+
      '<div class="n2-street-actions">'+button('办理所选保养 · ¥0','id="m3211PartCareBuy" disabled',true)+(careableCount?button('全选待保养 ('+careableCount+')','id="m3217PartCareAll"'):'')+button('清空勾选','id="m3217PartCareClear" disabled')+'</div></div></section>';
    let panel='';
    if(draft){
      const isShow=draft.mode==='show';
      const rows=draft.guests.map(({p,categories,acts,temp},i)=>
        '<article class="m3188-cafe-guest" data-cafe-person="'+i+'">'+
        '<button class="btn-subtle m3188-cafe-portrait" type="button" data-cafe-profile="'+i+'" aria-expanded="false" aria-controls="m3188Guest'+i+'">'+
        '<span class="m3181-bath-portrait">'+portrait(p)+'</span><span><strong>'+esc(p.name)+'</strong><small>'+esc(p.age)+' 岁 · '+(p.gender==='M'?'男':'女')+' · 点头像查看</small></span></button>'+
        '<div class="item-desc" id="m3188Guest'+i+'" hidden>'+esc(p.job||'小馆宾客')+(temp?' · 临时候选，不进入联络簿':'')+'</div>'+
        (isShow?'<div class="m3188-cafe-picks">'+categories.map(k=>'<label><input type="checkbox" data-cafe-choice value="'+esc(k)+'"> '+esc(label(k))+'</label>').join('')+'</div>':
        '<p class="item-desc" data-cafe-random>系统分配：'+Object.entries(acts).map(([k,n])=>esc(label(k))+' × '+n).join('　')+'</p>')+
        '<label><input type="checkbox" data-cafe-consent value="'+i+'"'+(isShow?' disabled':'')+'> 本人同意参加</label></article>').join('');
      panel=(pool?'<section class="county-plan" id="m3188CafeDraft">':
        '<dialog class="m344-purchase-dialog m3211-cafe-dialog" id="m3188CafeDraft" aria-labelledby="m3211CafeDraftTitle">')+
        '<h3 id="m3211CafeDraftTitle" tabindex="-1">'+esc(pool?(draft.duo?'二对一':'一对一'):modeName[draft.mode])+' · '+draft.guests.length+' 位</h3>'+
        '<p class="item-desc">'+(pool?(draft.duo?'只邀请最近聊过的两位；每位至少选一项，三人分别确认。':'对象就是当前这位池客。勾选项目后双方分别确认，可随时取消。'):
        isShow?'为想邀请的人勾选项目，未选的人不参与。':'项目和次数已抽定，不可勾选；不愿意可取消整场。')+'</p>'+
        '<div class="m3188-cafe-guests">'+rows+'</div>'+
        '<label class="m3188-cafe-self"><input type="checkbox" id="m3188CafeSelf"> 当前角色本人同意</label>'+
        '<p id="m3188CafeQuote" class="item-desc" role="status"></p>'+
        '<div id="m3211CafeWear" class="m3212-wear" hidden></div><p id="m3188CafeError" class="item-desc" role="status"></p>'+
        '<div class="n2-street-actions">'+button('确认并结算','id="m3188CafeFinish" disabled',true)+button('取消本场','id="m3188CafeCancel"')+'</div>'+(pool?'</section>':'</dialog>');
    }
    ui.openModal('<section id="m3188Cafe" class="relationship-desk" aria-labelledby="m3188CafeTitle">'+
      '<header class="n2-street-head"><div class="n2-street-top"><h2 class="section-heading" id="m3188CafeTitle">东北澡堂子 · '+(pool?(draft.duo?'大汤池子二对一':'大汤池子一对一'):'二楼小馆')+'</h2>'+
      button(pool?'返回池边聊天':'返回澡堂菜单','id="m3188CafeBack"')+'</div><p class="n2-street-wallet"><span>个人钱包</span><strong>'+
      yen(N().balance(a.id,'personal'))+'</strong></p></header>'+
      cafeKpis+
      (notice?'<p class="n2-street-note" role="status">'+esc(notice.msg)+'</p>':'')+
      (pool?panel:'<section class="county-plan"><h3>小馆活动</h3>'+variants+'</section>'+
        '<section class="county-plan"><h3>保养项目</h3><p class="item-desc">以下是游戏数值设定。健康度上限 100；部位降到 0 时，须先在华佗诊所修复。</p>'+
        '<div class="m3188-cafe-care">'+cards+'</div></section>'+partCare+panel)+'</section>','n2-street-modal');
    const root=document.getElementById('m3188Cafe'),active=()=>root?.isConnected&&state===e.state&&own(a.id);
    const find=id=>root.querySelector('#'+id);
    find('m3188CafeBack').onclick=()=>{if(active()){sessions.delete(e);back?.();}};
    for(const btn of root.querySelectorAll('[data-cafe-mode]'))btn.onclick=()=>{
      if(!active()||draft)return;
      const out=begin(btn.dataset.cafeMode);
      open(ui,back,out.ok?null:out,out.draft||null);
    };
    for(const btn of root.querySelectorAll('[data-cafe-care]'))btn.onclick=()=>{
      if(!active()||draft||btn.disabled)return;
      btn.disabled=true;
      const out=buyCare(btn.dataset.cafeCare);if(out.ok)ui.renderAll?.();
      open(ui,back,out);
    };
    const partBoxList=[...root.querySelectorAll('[data-part-care]')];
    const partBuy=find('m3211PartCareBuy'),partAll=find('m3217PartCareAll'),partClear=find('m3217PartCareClear'),partSum=find('m3217PartCareSummary');
    if(partBoxList.length&&partBuy){
      const syncParts=()=>{
        const picked=partBoxList.filter(x=>x.checked&&!x.disabled).map(x=>x.dataset.partCare);
        const total=picked.length*50;
        const bal=N().balance(a.id,'personal');
        const gainLines=picked.map(pid=>{
          const row=H().read(e,a.id).parts.find(x=>x.id===pid);
          return row?row.label+' +'+Math.min(10,100-row.value):'';
        }).filter(Boolean);
        const lack=total>bal;
        if(partSum)partSum.textContent='已选 '+picked.length+' 项 · 预计 '+yen(total)+(gainLines.length?'（'+gainLines.join('、')+'）':'')+(lack?' · 余额不足':'');
        partBuy.textContent='办理所选保养 · '+yen(total);
        partBuy.disabled=!picked.length||lack;
        if(partClear)partClear.disabled=!picked.length;
      };
      for(const box of partBoxList)box.onchange=syncParts;
      if(partAll)partAll.onclick=()=>{for(const box of partBoxList)if(!box.disabled)box.checked=true;syncParts();};
      if(partClear)partClear.onclick=()=>{for(const box of partBoxList)box.checked=false;syncParts();};
      partBuy.onclick=()=>{
        if(!active()||draft||partBuy.disabled)return;
        const keys=partBoxList.filter(x=>x.checked&&!x.disabled).map(x=>'part-'+x.dataset.partCare);
        partBuy.disabled=true;
        const out=buyCareMany(keys);if(out.ok)ui.renderAll?.();
        open(ui,back,out);
      };
      syncParts();
    }
    if(!draft)return;
    const selected=()=>Object.fromEntries(draft.guests.map(({p},i)=>[p.id,
      [...root.querySelectorAll('[data-cafe-person="'+i+'"] [data-cafe-choice]:checked')].map(x=>x.value)]));
    const finish=find('m3188CafeFinish'),self=find('m3188CafeSelf'),report=find('m3188CafeError');
    const consent=()=>[...(self.checked?[a.id]:[]),
      ...Array.from(root.querySelectorAll('[data-cafe-consent]:checked:not(:disabled)'),box=>draft.guests[Number(box.value)].p.id)];
    const sync=()=>{
      const picks=selected(),isShow=draft.mode==='show';
      let needed=1,total=0;
      for(const box of root.querySelectorAll('[data-cafe-consent]')){
        const row=draft.guests[Number(box.value)],amount=isShow?picks[row.p.id].length:Object.values(row.acts).reduce((sum,n)=>sum+n,0);
        box.disabled=!amount;
        if(!amount)box.checked=false;else{needed++;total+=amount;}
      }
      find('m3188CafeQuote').textContent='预计完成 '+total+' 项 · '+(isShow?'收入 '+yen(total*30):'钱包不扣费')+
        ' · 本人确认 '+consent().length+'/'+needed;
      const events=draft.guests.flatMap(row=>{
        const acts=isShow?Object.fromEntries(picks[row.p.id].map(k=>[k,1])):row.acts;
        return Object.keys(acts).length?[a,...(row.temp?[]:[row.p])].map(person=>({person,counts:acts})):[];
      });
      H().renderWearDetails(find('m3211CafeWear'),e,events.length?H().batch(events,[a,...draft.guests.map(row=>row.p)]):[]);
      finish.disabled=total<1||consent().length!==needed||(draft.duo&&needed!==3);
    };
    root.onchange=event=>{
      if(event.target.matches('[data-cafe-choice]')){
        self.checked=false;
        event.target.closest('[data-cafe-person]').querySelector('[data-cafe-consent]').checked=false;
      }
      report.textContent='';sync();
    };
    for(const btn of root.querySelectorAll('[data-cafe-profile]'))btn.onclick=()=>{
      const section=find('m3188Guest'+btn.dataset.cafeProfile);section.hidden=!section.hidden;
      btn.setAttribute('aria-expanded',String(!section.hidden));
    };
    const cancel=()=>{
      if(!active())return;
      window.R4Tx?.cancelDraft?.(draft);
      sessions.delete(e);const notice={msg:'已取消，未扣费、未计次。'};
      if(pool)back?.(notice);else open(ui,back,notice);
    };
    find('m3188CafeCancel').onclick=cancel;
    if(!pool){
      const dialog=find('m3188CafeDraft');
      dialog.addEventListener('cancel',ev=>{ev.preventDefault();cancel();});
      dialog.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();cancel();}});
      dialog.showModal();find('m3211CafeDraftTitle').focus({preventScroll:true});
    }
    finish.onclick=()=>{
      if(!active()||finish.disabled)return;
      const picks=selected(),agreed=consent();
      const runSettle=()=>{
        if(!active())return;
        finish.disabled=true;
        const out=settle(draft,picks,agreed);
        if(out.ok){ui.renderAll?.();if(pool)back?.(out);else open(ui,back,out);}
        else{report.textContent=out.msg;sync();}
      };
      const health=H();
      if(health?.confirmLowWearDialog){
        const events=draft.guests.flatMap(row=>{
          const acts=draft.mode==='show'?Object.fromEntries((picks[row.p.id]||[]).map(k=>[k,1])):row.acts;
          return Object.keys(acts).length?[a,...(row.temp?[]:[row.p])].map(person=>({person,counts:acts})):[];
        });
        if(events.length){
          health.confirmLowWearDialog(root,e,health.batch(events,[a,...draft.guests.map(row=>row.p)]),runSettle);
          return;
        }
      }
      runSettle();
    };
    sync();
  }
  window.M3188BathCafe=Object.freeze({open,buyCare,wellnessQuote,begin,settle,pickCount,rememberPoolContact,poolSoloInfo,openPoolSolo,poolDuoInfo,openPoolDuo});
})();
