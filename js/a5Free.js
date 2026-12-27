'use strict';
// A5.61 自由之夜：多人派对小游戏，以及只在沙盒运行的「主角自由模式」。
// 每个人都须满 18 岁、非在读中学生、自己愿意；随时可以说不。次数规则：每人每次 +1。文字含蓄，不写过程。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg}),LOG=30;
  const hash=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>0;};
  const WAYS={
    duo:{name:'双人场（1 位对象）',note:'1 对 1 私密互动（酒店/上门/夜店/澡堂/街区）',lines:['{a}提前订好了临江酒店的高层套房，{b}刷卡进门时笑得很放松。','门一关，{a}把手机调成静音，和{b}抛开了所有拘束。','夜店音乐刚歇，{a}和{b}在霓虹门口对上了眼，顺理成章一起离开。','热气氤氲的休息厅里，{a}和{b}换了间安静的包厢，度过了格外放松的一晚。','{s}的热闹散了，{a}笑着勾了勾手指，{b}跟着去了附近的小旅馆。']},
    anon:{name:'匿名约',note:'不问姓名',lines:['说好不问名字。{a}只记得对方手腕上的香水味，和一句很轻的「可以吗」。','房间里没有开灯。{a}说停就停，说继续才继续，陌生反而让人放松。','天亮前{a}先走了，留了张纸条：「很开心，不必找我。」']},
    trio:{name:'三人场（2 位对象）',note:'含本人 3 人，人人同意',lines:['{a}先问了一圈：「都愿意吗？」{b}都笑着点了头，这才拉上窗帘。','灯光调暗，{a}和{b}三个人把规矩讲在前面，这一晚格外默契。','清晨醒来，{a}和{b}相视一笑，约定下次再聚。']},
    four:{name:'四人场（3 位对象）',note:'含本人 4 人，人人同意',lines:['笑声、音乐、散落一地的外套。{a}和{b}四个人谁也没有喊停。','{a}逐一确认了{b}的意愿，四个人在包厢里彻底放开了自己。','窗外天色微亮，{a}靠在中间，觉得自由大概就是这个样子。']},
    medium:{name:'五至九人场（4–8 位对象）',note:'含本人 5–9 人，人人同意',lines:['包厢里灯影摇曳，{a}逐一确认了{b}等人的意愿，热闹的夜晚正式开始。','人多却很有分寸，{a}和{b}等人在欢笑与音乐里彻底放开了自己。','直到后半夜众人仍意犹未尽，{a}和大家约定下次再聚。']},
    ten_plus:{name:'十人及以上场（9–12 位对象）',note:'含本人 10 人及以上，人人同意',lines:['整层私密会所灯火迷离，{a}与{b}等十余人彼此确认意愿后，盛大的自由之夜拉开帷幕。','音乐与香槟交织，{a}成为全场焦点，和{b}等伙伴度过了难忘的狂欢之夜。','天边泛白时众人意犹未尽，{a}笑着记下了这场十人盛会。']},
    swap:{name:'伴侣交换（两对四人）',note:'两对伴侣，四人同意',lines:['四个人把话说开了才开始。{a}和伴侣碰了碰杯：「回家以后，还是我们。」','{a}看了伴侣一眼，得到一个安心的笑，才牵起另一只手。','第二天早上四个人一起吃了早饭，谁也没有躲开谁的眼睛。']}
  };
  const RACES=Object.freeze({local:'国人',white:'白人',black:'黑人',sea:'东南亚人',japan:'日本人',korea:'韩国人',india:'印度人',other:'其他背景'});
  const AGE_BANDS=Object.freeze([
    ['18-19','18–19 岁',18,19],['20-30','20–30 岁',20,30],['31-44','31–44 岁',31,44],
    ['45-54','45–54 岁',45,54],['55-64','55–64 岁',55,64],['65+','65 岁及以上',65,999]
  ]);
  const inAgeBand=(age,key)=>{const b=AGE_BANDS.find(x=>x[0]===key);return Boolean(b&&Number.isFinite(age)&&age>=b[2]&&age<=b[3]);};
  const BOLD=new Set(['flirtatious','romantic','fiery','generous','narcissist']),SHY=new Set(['guarded','insecure','mama','honest']);
  const fill=(t,a,b,s='')=>t.replaceAll('{a}',a).replaceAll('{b}',b).replaceAll('{s}',s);
  const on=e=>Boolean(window.HouseholdRelations?.adults(e));
  const adult=p=>Boolean(window.PrivateHistory?.grown(p));
  const fits=(e,a,b)=>adult(a)&&adult(b)&&window.M3Experience.allowed(e,a,b)&&!b.needsParentConfirm&&b.privateDailyIntimacyPreference!==false&&a.privateDailyIntimacyPreference!==false&&
    window.RelationshipOrientation.mutual(a,b)&&!(E().state.n2?.profiles?.['p:'+b.id]&&N().isNearDeath?.(b.id))&&!window.A5Trip?.away(b.id)&&!window.A5Memory?.block(b.id);
  // 当天的意愿固定：大胆的人更容易答应，害羞的人常常婉拒，拒绝后今天不再问。
  const yes=(p,day,key)=>hash('yes:'+day+':'+p.id+':'+key)%100<(BOLD.has(p.mainTrait)?88:SHY.has(p.mainTrait)?45:68);
  const quote=(people,payer)=>window.PrivateHistory.energyQuote(people,5,[payer]);
  const hurt=(e,people)=>window.M386ExperienceDetails?.healthBlock?.(e,people,{confirmLow:true})||'';
  const street=(e,scene='')=>Object.entries(e.state.sceneCandidates||{}).filter(([k])=>!scene||k===scene).flatMap(([,rows])=>rows||[]).filter(p=>p?.id);
  const known=()=>N().people().filter(p=>N().known(p.id));
  const uniq=rows=>[...new Map(rows.map(p=>[p.id,p])).values()];
  const pairsOf=e=>[...(e.state.dating||[]),...(e.state.marriages||[]).filter(m=>!e.isMarriageArchived(m))].filter(r=>r?.male?.id&&r?.female?.id&&!r.forced);
  const open=p=>p.openRelationshipPreference!==false&&window.HouseholdRelations?.openMode?.(p)!=='no';

  /* ---------- 对象类型：一个人只归一类，先看最近的关系 ---------- */
  const KINDS={spouse:'夫妻',dating:'交往伴侣',companion:'私密伴侣 · 情人',outside:'第三者',neighbor:'友邻',fling:'正在邂逅',friend:'熟人朋友',street:'街上的陌生人'};
  function ties(e,a){
    const s=e.state,map=new Map(),put=(p,kind,row=null,ok=true)=>{if(p?.id&&p.id!==a.id&&!map.has(p.id))map.set(p.id,{p,kind,row,ok});};
    const mine=r=>r?.male?.id&&r?.female?.id&&[r.male.id,r.female.id].includes(a.id),mate=r=>r.male.id===a.id?r.female:r.male;
    const calm=r=>!r.forced&&![r.male,r.female].some(p=>r.m34InvitePrefs?.[p.id]===false)&&!window.M3PartnerInvites?.spaceUntil?.(r,s.day);
    for(const m of s.marriages||[])if(mine(m)&&!e.isMarriageArchived(m)){const v=window.SpouseIntimacy.view(e,m.id,a.id,m);put(mate(m),'spouse',m,Boolean(calm(m)&&v?.canAct&&!window.M3123Harmony?.hasBarrier(e,m)&&!window.MarriageReconciliation?.pending(e,m)));}
    for(const d of s.dating||[])if(mine(d))put(mate(d),'dating',d,calm(d));
    for(const t of window.PrivateCompanion?.linked(e,a.id)||[])put(t.person,'companion',t.thread);
    // 受迫、未同意的第三方关系永远不参与。
    for(const m of s.marriages||[])if(!e.isMarriageArchived(m))for(const r of m.outsideRelations||[])if(r?.person?.id&&!r.promoted){
      const lead=m[r.lead==='female'?'female':'male'],ok=!m.forced&&!r.coerced&&r.state!=='pressured'&&r.consent?.lead!==false&&r.consent?.third!==false;
      if(lead?.id===a.id)put(r.person,'outside',r,ok);else if(r.person.id===a.id)put(lead,'outside',r,ok);
    }
    for(const n of s.neighborAffairs||[])if(n?.participantIds?.includes(a.id)&&['neighbor','secret','exposed'].includes(n.status)&&!n.monasticClosed)put(N().lookup(n.participantIds.find(id=>id!==a.id)),'neighbor',n);
    for(const f of s.m3Flings||[])if(f?.leadId===a.id)put(f.stranger,'fling',f);
    for(const p of known())put(p,'friend');
    for(const p of street(e))put(p,'street');
    return [...map.values()];
  }
  // 两个人时按关系记到各自的台账和统计；多人和交换统一记在「自由之夜」。
  // 主角愿意怀孕时，这一组里能受孕的一对；对方不愿生育、有避孕或绝育、有亲缘或已有孕期都不算。
  function fertile(e,a,b){
    const life=window.FamilyLife,pair=[a,b];
    if(pair.some(p=>p.childPlanPreference===false||N().protected(p.id))||life.related(e,a.id,b.id))return null;
    const m=pair.find(life.canStartPregnancy),f=pair.find(life.canFatherBirth);
    if(!m||!f||m.id===f.id||life.pregnancyOccupied(e,m.id,m)||m!==a&&!N().lookup(m.id))return null;
    const wed=(e.state.marriages||[]).find(x=>!e.isMarriageArchived(x)&&[x.male?.id,x.female?.id].includes(m.id));
    return wed&&life.reservedChildren(e,wed)>=4?null:{m,f,couple:wed&&[wed.male.id,wed.female.id].includes(f.id)?wed:null};
  }
  const chance=(e,a,sets)=>sets.filter(set=>set.includes(a)).flatMap(set=>set.filter(p=>p!==a)).map(b=>fertile(e,a,b)).filter(Boolean);
  function conceive(e,hit,anon,rng=Math.random){
    const {m,f,couple}=hit;if(rng()>=N().ordinaryPregnancyRisk(m,.2))return '';
    if(couple){window.SpousePregnancy.riskChance(e,couple,[m.id,f.id],()=>0);if(!couple.spousePregnancyPlan)return '';}
    else if(anon||!N().lookup(f.id))e.state.anonymousPregnancies=[...(e.state.anonymousPregnancies||[]),{motherId:m.id,dueDay:e.state.day+270}];
    else for(const p of new Set([m,...(window.FamilyLife.roster(e).get(m.id)||[])])){p.isUnmarriedPregnant=true;p.pregnancyDueDay=e.state.day+270;p.premaritalFather={id:f.id,name:f.name};}
    return m.name+'怀孕了，预产期在 270 天后。';
  }
  function settle(e,a,set,rows,way='',unprotected){
    const t=set.length===2&&set[0].id===a.id?rows.find(r=>r.p.id===set[1].id):null,ph=window.PrivateHistory,kind=way==='anon'?'anon':t?.kind;
    if(kind==='anon')return ph.recordMany(e,set,{activity:'anonymous',unprotected});
    if(kind==='spouse'){if(!ph.record(e,t.row,{activity:'spouse',unprotected}))return false;window.SpouseIntimacy.credit(e,t.row);t.row.m34LastIntimacyDay=e.state.day;return true;}
    if(kind==='dating')return ph.record(e,t.row,{activity:'dating',unprotected});
    if(kind==='companion')return ph.recordMany(e,set,{activity:'companion',unprotected})&&window.PrivateCompanion.warm(e,t.row.id,(Number(t.row.affinity)||0)+1,{intimate:true,quiet:true});
    if(kind==='outside')return ph.recordMany(e,set,{activity:'outside',unprotected});
    if(kind==='neighbor'){if(!ph.recordMany(e,set,{activity:'neighbor',unprotected}))return false;if(t.row.status!=='neighbor')t.row.deepCount=(Number(t.row.deepCount)||0)+1;return true;}
    if(kind==='fling'){if(!ph.recordMany(e,set,{activity:'free',unprotected}))return false;e.state.m3Flings=e.state.m3Flings.map(f=>f.leadId===a.id?{...f,nights:(f.nights||0)+1}:f);return true;}
    return ph.recordMany(e,set,{activity:'free',unprotected});
  }

  /* ---------- 沙盒：主角自由模式 ---------- */
  const PICKS=12,CAP=1000,STRANGERS=24,ORPHANS=40,SURE=20,LIMIT={live:1500,fast:250},DEFAULT={on:false,who:'',times:2,typesPer:1,persuade:0,ways:Object.fromEntries(Object.keys(WAYS).map(k=>[k,true]))};
  const roll=(day,id,tag,pct)=>pct>=100||pct>0&&hash('relax:'+day+':'+id+':'+tag)%100<pct;
  const fitsFor=(e,a,b,c,day)=>{
    if(fits(e,a,b))return true;
    const p=c?.persuade||0;
    if(!p||!adult(a)||!adult(b)||!window.M3Experience.allowed(e,a,b)||b.needsParentConfirm||a.privateDailyIntimacyPreference===false)return false;
    if((E().state.n2?.profiles?.['p:'+b.id]&&N().isNearDeath?.(b.id))||window.A5Trip?.away(b.id)||window.A5Memory?.block(b.id))return false;
    return roll(day,b.id,'fit',p);
  };
  const yesFor=(p,day,key,c)=>yes(p,day,key)||roll(day,p.id,'yes:'+key,c?.persuade||0);
  const strArr=(v,allow)=>[...new Set((Array.isArray(v)?v:[]).filter(x=>typeof x==='string'&&(!allow||allow.has(x))))];
  const allSceneIds=()=>Object.keys(window.GAME_CONFIG?.SCENES||{}).filter(k=>k!=='shop');
  const raceSet=new Set(Object.keys(RACES)),ageSet=new Set(AGE_BANDS.map(x=>x[0]));
  function streetSceneMap(e){
    const m=new Map();
    for(const [sid,rows] of Object.entries(e.state.sceneCandidates||{}))for(const p of rows||[])if(p?.id&&!m.has(p.id))m.set(p.id,sid);
    return m;
  }
  function prefMatch(e,t,c,smap){
    const p=t.p;
    if(c.races.length&&!c.races.includes(D().background(p)))return false;
    if(c.ages.length&&!c.ages.some(b=>inAgeBand(p.age,b)))return false;
    if(c.scenes.length&&t.kind==='street'&&!c.scenes.includes(smap.get(p.id)))return false;
    return true;
  }
  function config(e=E()){
    const r=e.state.a5Free&&typeof e.state.a5Free==='object'?e.state.a5Free:{};
    const sceneSet=new Set(allSceneIds()),rw=r.ways||{};
    const wayFlag=k=>{
      if(rw[k]!==undefined)return rw[k]!==false;
      if(k==='duo'&&['active','private','scene','hotel','club','bath','home_visit','trip_fling'].some(o=>rw[o]!==undefined))
        return ['active','private','scene','hotel','club','bath','home_visit','trip_fling'].some(o=>rw[o]!==false);
      if((k==='trio'||k==='four')&&rw.group!==undefined)return rw.group!==false;
      if(k==='medium'&&rw.party_big!==undefined)return rw.party_big!==false;
      return true;
    };
    const limit=(n,max,d=0)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:d;
    return {excluded:Array.isArray(r.excluded)?r.excluded.filter(id=>typeof id==='string'):[],
      rates:Object.fromEntries(Object.keys(KINDS).map(k=>[k,limit(r.rates?.[k],100,100)])),
      repeat:limit(r.repeat,999),cooldown:limit(r.cooldown,30),
      on:r.on===true,who:typeof r.who==='string'?r.who:'',times:Number.isSafeInteger(r.times)&&r.times>=0?r.times:DEFAULT.times,
      typesPer:Number.isSafeInteger(r.typesPer)&&r.typesPer>=0&&r.typesPer<=18?r.typesPer:DEFAULT.typesPer,
      persuade:Number.isSafeInteger(r.persuade)&&r.persuade>=0&&r.persuade<=100?r.persuade:DEFAULT.persuade,
      tireless:r.tireless===true,baby:r.baby===true,noGuard:r.noGuard===true,
      scenes:strArr(r.scenes,sceneSet),races:strArr(r.races,raceSet),ages:strArr(r.ages,ageSet),
      ways:Object.fromEntries(Object.keys(WAYS).map(k=>[k,wayFlag(k)])),kinds:Object.fromEntries(Object.keys(KINDS).map(k=>[k,r.kinds?.[k]!==false])),
      picks:(Array.isArray(r.picks)?r.picks:[]).filter(x=>typeof x==='string').slice(0,PICKS),only:r.only===true,rest:[10,30,50].includes(r.rest)?r.rest:10,log:(Array.isArray(r.log)?r.log:[]).filter(x=>x&&typeof x.text==='string').slice(0,LOG),
      breakdown:Object.fromEntries(Object.keys(WAYS).map(k=>[k,Number.isSafeInteger(r.breakdown?.[k])&&r.breakdown[k]>0?r.breakdown[k]:0])),
      totals:Object.fromEntries(Object.keys(WAYS).map(k=>[k,Number.isSafeInteger(r.totals?.[k])&&r.totals[k]>0?r.totals[k]:0])),stop:typeof r.stop==='string'?r.stop:'',last:Number.isSafeInteger(r.last)&&r.last>=0?r.last:-1,ticks:typeof r.ticks==='string'?r.ticks:''};
  }
  function setup(patch,linkedAuto){
    const e=E(),a=N().actor();if(!e.isSandbox())return fail('主角自由模式只在沙盒里使用。');
    if(!a||!N().selectedId()||!adult(a)||!on(e))return fail('选一位满 18 岁的主角，并开启成人剧情。');
    const c=config(e),next={...c,...patch,rates:{...c.rates,...patch.rates},ways:{...c.ways,...patch.ways},kinds:{...c.kinds,...patch.kinds}};next.picks=[...new Set(next.picks)].slice(0,PICKS);
    if(next.on&&!Object.values(next.ways).some(Boolean))return fail('至少留一种方式。');
    if(next.on&&!next.ways.anon&&!Object.values(next.kinds).some(Boolean))return fail('至少勾选一类对象。');
    if(next.on&&next.only&&!next.picks.length)return fail('先指定人物，再选「只约指定的人」。');
    if(!Number.isSafeInteger(next.times)||next.times<0)return fail('次数请填正整数，或勾选不限次数。');
    if(!Number.isSafeInteger(next.typesPer)||next.typesPer<0||next.typesPer>18)return fail('每人随机类型数请选 1–18 或全部。');
    if(!Number.isSafeInteger(next.persuade)||next.persuade<0||next.persuade>100)return fail('概率引导请选 0%–100%。');
    if(patch.on)next.who=a.id;next.stop='';next.last=-1;
    return window.M3VenueInvites.saveAction(e,()=>{e.state.a5Free=next;if(typeof linkedAuto==='function')linkedAuto();return {ok:true,msg:next.on?'自由模式开着，推进时段时自动进行。':'自由模式已关闭。'};});
  }
  /* ---------- 接受类型：和「分类接受」「性交接受范围」是同一份设置 ---------- */
  // 「灌醉」要当次逐人确认清醒，自动进行时永远不选。
  const D=()=>window.M386ExperienceDetails,typeKeys=()=>Object.keys(D().preferenceLabels).filter(k=>k!=='intoxication'),typeName=k=>String(D().preferenceLabels[k]||'').replace(/（[^（）]*）$/,'');
  const memo=(map,id,make)=>{if(!map.has(id))map.set(id,make());return map.get(id);};
  const fresh=(until=Infinity)=>({until,range:new Map(),likes:new Map(),fits:new Map(),pools:new Map(),bad:new Set(),met:new Set(),swap:undefined,smap:null});
  const range=(e,p,x)=>memo(x.range,p.id,()=>new Set(typeKeys().filter(k=>D().acceptsType(e,p.id,k))));
  const likes=(e,p,x)=>memo(x.likes,p.id,()=>new Set(D().preference(e,p.id)));
  // 每个人都接受、也适用于这一组的类型；开启概率引导时，按概率允许对方配合主角已勾类型。
  const shared=(e,set,x)=>[...range(e,set[0],x)].filter(k=>set.every(p=>range(e,p,x).has(k))&&(k!=='vaginal'||set.some(p=>p.gender==='F')));
  const sharedFor=(e,set,x,c,day)=>{
    const base=shared(e,set,x);
    const want=c?.typesPer===0?range(e,set[0],x).size:Math.max(1,c?.typesPer||1);
    if(base.length>=want||!(c?.persuade>0))return base;
    if(!set.slice(1).every(p=>roll(day,p.id,'type',c.persuade)))return base;
    return [...range(e,set[0],x)].filter(k=>k!=='vaginal'||set.some(p=>p.gender==='F'));
  };
  // 从共同接受的类型里随机挑 N 种（由 typesPer 决定，0 表示全部），偏好的更常被选到；身体状况不允许就跳过。
  function chooseMany(e,a,set,key,c){
    const x=c.live,weight=k=>1+2*set.filter(p=>likes(e,p,x).has(k)).length,baby=c.baby&&set.includes(a)&&set.some(p=>p.gender!==a.gender);
    const order=sharedFor(e,set,x,c,e.state.day).map(k=>[k,baby&&k==='vaginal'?-1:-Math.log((hash(key+':type:'+k)+1)/4294967297)/weight(k)]).sort((m,n)=>m[1]-n[1]);
    const want=c.typesPer===0?order.length:Math.max(1,c.typesPer);
    const picked=[];
    for(const [k] of order){
      if(picked.length>=want)break;
      if(!D().healthBlock(e,set,{types:[...picked,k],confirmLow:true}))picked.push(k);
    }
    return picked;
  }

  // 给一种方式找到人；返回要记录的组合和各组随机抽出的类型列表。
  // 同一时段里谁合适、谁愿意不会变，只算一次；不然熟人一多，每次都重查全县的人。
  function allowedPeer(c,id){
    const r=c.live.history[hash('peer:'+id)];
    if(c.live.excluded.has(id))return false;
    if(!r)return true;
    const gap=c.live.day-r.day;
    return gap===0 ? (!c.repeat||r.count<c.repeat) : gap>c.cooldown;
  }
  function find(e,a,way,key,rows,c){
    const x=c.live;if(!x.smap)x.smap=streetSceneMap(e);
    const first=p=>c.picks.includes(p.id)?c.picks.indexOf(p.id):PICKS,open2=(t,free=false)=>t.ok&&(free||c.kinds[t.kind])&&(!c.only||c.picks.includes(t.p.id))&&prefMatch(e,t,c,x.smap),day=e.state.day;
    const ok=p=>memo(x.fits,p.id,()=>fitsFor(e,a,p,c,day)&&sharedFor(e,[a,p],x,c,day).length>0);
    const pool=test=>memo(x.pools,way,()=>rows.filter(t=>test(t)&&ok(t.p)&&yesFor(t.p,day,way,c)));
    const pick=(list,n)=>{
      const out=[];let types=[];
      for(const {p,street} of list.map(t=>({p:t.p,street:t.kind==='street',f:first(t.p),h:hash(key+t.p.id)})).sort((m,n)=>m.f-n.f||m.h-n.h)){
        if(performance.now()>x.until)break;
        if(!allowedPeer(c,p.id)||x.bad.has(p.id)||street&&!x.met.has(p.id)&&x.met.size>=STRANGERS)continue;
        if(!out.every(q=>window.M3Experience.allowed(e,p,q))||!sharedFor(e,[a,...out,p],x,c,day).length)continue;
        const ks=chooseMany(e,a,[a,...out,p],key,c);if(!ks.length){c.sick=true;if(!out.length)x.bad.add(p.id);continue;}
        out.push(p);types=ks;if(out.length===n)break;
      }
      for(const p of out)if(rows.some(t=>t.p.id===p.id&&t.kind==='street'))x.met.add(p.id);
      return {out,types};
    };
    if(way==='trio'){const {out,types}=pick(pool(t=>open2(t)),2);return out.length===2?{sets:[[a,...out]],types:[types],who:out}:null;}
    if(way==='four'){const {out,types}=pick(pool(t=>open2(t)),3);return out.length===3?{sets:[[a,...out]],types:[types],who:out}:null;}
    if(way==='medium'){const {out,types}=pick(pool(t=>open2(t)),4+hash(key)%5);return out.length>=4?{sets:[[a,...out]],types:[types],who:out}:null;}
    if(way==='ten_plus'){const {out,types}=pick(pool(t=>open2(t)),9+hash(key)%4);return out.length>=9?{sets:[[a,...out]],types:[types],who:out}:null;}
    if(way==='swap'){
      if(x.swap&&x.swap.who.some(p=>!allowedPeer(c,p.id)))x.swap=undefined;
      if(x.swap===undefined)x.swap=pairUp(e,a,way,rows,c,open2);
      if(!x.swap)return null;
      const types=x.swap.sets.map((set,i)=>chooseMany(e,a,set,key+i,c));if(types.some(ks=>!ks.length)){c.sick=true;return null;}
      return {...x.swap,types};
    }
    const {out,types}=pick(pool(t=>way==='anon'?open2(t,true)&&['friend','street'].includes(t.kind)&&(t.p.anonymousPreference!==false||c.persuade>0):open2(t)),1);
    return out.length?{sets:[[a,...out]],types:[types],who:out}:null;
  }
  function pairUp(e,a,way,rows,c,open2){
    const x=c.live,day=e.state.day,mine=pairsOf(e).find(r=>[r.male.id,r.female.id].includes(a.id)),b=mine&&(mine.male.id===a.id?mine.female:mine.male);
    const tie=b&&rows.find(t=>t.p.id===b.id);if(!tie||!allowedPeer(c,b.id)||!open2(tie)||!(open(a)||c.persuade>0)||!(open(b)||c.persuade>0)||!adult(b)||!yesFor(b,day,way,c))return null;
    for(const r of pairsOf(e)){
      if(r===mine||c.only&&![r.male,r.female].some(p=>c.picks.includes(p.id)))continue;
      for(const [m,n] of [[r.male,r.female],[r.female,r.male]])
        if([m,n].every(p=>allowedPeer(c,p.id)&&x.eligible.has(p.id)&&adult(p)&&(open(p)||c.persuade>0)&&yesFor(p,day,way,c))&&fitsFor(e,a,m,c,day)&&fitsFor(e,b,n,c,day)&&sharedFor(e,[a,m],x,c,day).length&&sharedFor(e,[b,n],x,c,day).length)return {sets:[[a,m],[b,n]],who:[m,n,b]};
    }
    return null;
  }
  function act(e,a,way,key,rows,c){
    const hit=find(e,a,way,key,rows,c);if(!hit)return {ok:false,none:true};
    const people=uniq(hit.sets.flat());
    const q=c.tireless?{costs:[],reason:''}:quote(hit.sets[0],a);if(q.reason||!c.tireless&&N().getEnergy(a.id)-q.costs.reduce((n,c)=>n+c.cost,0)<c.rest)return {ok:false,stop:'主角精力到了保留线（'+c.rest+'），先休息'};
    const body=c.tireless?people.map(p=>{const x=N().profile(p.id);return x&&[x,x.health174===undefined?undefined:structuredClone(x.health174)];}).filter(Boolean):[];
    // 勾选无措施保护或接受怀孕时不用安全措施；只有阴交且可受孕时才可能怀孕。
    const bare=(c.baby||c.noGuard)&&hit.sets.some(set=>set.includes(a)&&set.some(p=>p.gender!==a.gender))&&!D().healthBlock(e,people,{force:true,confirmLow:true});
    const unprotected=c.noGuard||bare;
    const risky=bare?chance(e,a,hit.sets.filter((set,i)=>hit.types[i].includes('vaginal'))):[];
    for(const [i,set] of hit.sets.entries())if(!D().withTypes(e,set,hit.types[i],()=>settle(e,a,set,rows,way,unprotected&&set.includes(a)?true:undefined),{relaxed:c.persuade>0}))return {ok:false,stop:'这次没有记录成功'};
    window.PrivateHistory.chargeEnergy(q);for(const [x,old] of body)if(old===undefined)delete x.health174;else x.health174=old;
    const born=risky.length?conceive(e,risky[hash(key+':baby')%risky.length],way==='anon'):'';
    const names=way==='anon'?'匿名者':hit.who.map(p=>p.name).join('、'),lines=WAYS[way].lines;
    return {ok:true,peers:hit.who.map(p=>p.id),text:fill(lines[hash(key)%lines.length],a.name,names,window.GAME_CONFIG.SCENES[e.state.currentScene]?.shortName||'街角')+born,born,names,type:[...new Set(hit.types.flat())].map(typeName).join('、'),kind:way==='anon'?'匿名者':hit.sets.length===1&&hit.who.length===1?KINDS[rows.find(t=>t.p.id===hit.who[0].id).kind]:WAYS[way].name,count:people.length};
  }
  // 街上的路人每天都换。已经离开、存档里别处再没提到的，只留在主角的统计里，不再各存一份，免得存档越滚越大。
  function tidy(e){
    const s=e.state,table=s.m36Experience||{},here=new Set([...window.FamilyLife.roster(e,{includeOrdained:true}).keys(),...street(e).map(p=>p.id),...(s.walkIns||[]).map(p=>p?.id)]);
    // 只认街上随机生成的路人；自己有过设置、或经历不只来自这里的，一律保留。
    const light=k=>{const r=table[k],from=Object.keys(r?.details386?.sources||{});return !r||!r.accepted386&&from.length>0&&from.every(x=>x==='free'||x==='anonymous');};
    const gone=[...new Set([...Object.keys(table),...Object.keys(s.n2?.profiles||{})])].filter(k=>/^p:char_\d+$/.test(k)&&!here.has(k.slice(2))&&light(k)).map(k=>k.slice(2));
    if(gone.length<=ORPHANS)return 0;
    const {m36Experience,n2,...rest}=s,{profiles,...town}=n2||{},drop=new Set(gone);
    const others=Object.fromEntries(Object.entries(profiles||{}).filter(([k])=>!drop.has(k.slice(2)))),text=JSON.stringify([rest,town,others]);
    const out=gone.filter(id=>!new RegExp(id+'(?!\\d)').test(text));if(!out.length)return 0;
    const left=new Set(out);s.m36Experience=Object.fromEntries(Object.entries(table).filter(([k])=>!left.has(k.slice(2))));
    for(const id of out)delete n2?.profiles?.['p:'+id];
    return out.length;
  }
  // 每次推进时段前调用。每个时段只结算一次，读档或重复调用不会多记。
  function tick(e=E()){
    if(!e.isSandbox()||!on(e))return 0;const c=config(e),s=e.state,stamp=s.day+':'+s.period;
    if(!c.on||c.ticks===stamp)return 0;
    return N().withRoster(()=>run(e,c,stamp));
  }
  function run(e,c,stamp){
    const s=e.state,a=N().lookup(c.who);if(!a||!adult(a)||N().actor()?.id!==c.who||!N().selectedId())return 0;
    const profile=N().profile(a.id),prior=profile.freeActivity132;
    const history=Object.fromEntries(Object.entries(prior?.history||{}).filter(([,v])=>v&&s.day-v.day<=30));
    const used=prior?.day===s.day?prior.count:0;
    const k=s.period,n=Math.min(CAP,c.times?Math.max(0,c.times-used):CAP,c.times?Math.ceil((k+1)*c.times/3)-Math.ceil(k*c.times/3):CAP),ways=Object.keys(WAYS).filter(w=>c.ways[w]),log=[],totals={...c.totals},rows=ties(e,a).filter(t=>hash(stamp+':rate:'+t.p.id)%100<c.rates[t.kind]),fast=e.fastForwarding;
    const births=[];let done=0,stop=window.A5Trip?.block(a.id)||'';
    // 单个时段限时：快进时更短。先做满 SURE 次再看时间，次数少的设置不受影响。
    const begun=performance.now();c.live={...fresh(),day:s.day,history,excluded:new Set(c.excluded),eligible:new Set(rows.map(t=>t.p.id))};if(!stop&&!range(e,a,c.live).size)stop='还没有勾选接受的类型';
    e.fastForwarding=true; // 批量结算：中途不存档，也不逐次弹出提示，最后统一汇总
    try{
      for(let i=0;i<n&&!stop&&ways.length;i++){
        if(i===SURE)c.live.until=begun+(fast?LIMIT.fast:LIMIT.live);
        if(performance.now()>c.live.until){stop='这个时段次数很多，先结算 '+done+' 次，免得卡住';break;}
        const from=hash('way:'+stamp+':'+i+':'+a.id)%ways.length,order=[...ways.slice(from),...ways.slice(0,from)];let hit=null;
        for(const w of order){
          const r=act(e,a,w,stamp+':'+i+':'+w,rows,c);
          if(r.ok){
            for(const id of new Set(r.peers)){
              const key=hash('peer:'+id),prev=history[key];
              history[key]={day:s.day,count:prev?.day===s.day?prev.count+1:1};
            }
            hit=r;if(r.born)births.push(r.born);totals[w]++;log.push({day:s.day,period:k,way:w,text:r.text,names:r.names,kind:r.kind,type:r.type});if(log.length>LOG)log.shift();break;}
          if(r.stop){stop=r.stop;break;}
          if(performance.now()<=c.live.until)ways.splice(ways.indexOf(w),1); // 这个时段这种方式已经没有人选
        }
        if(hit)done++;
      }
    }finally{e.fastForwarding=fast;}
    if(!stop&&done<n)stop=c.sick?'健康度不够了，先休息或去诊所':'没有合适又愿意、类型也对得上的人，换个时段再看';
    profile.freeActivity132={day:s.day,count:used+done,history,
      total:(prior?.total||0)+done,byWay:Object.fromEntries(Object.keys(WAYS).map(k=>[k,(prior?.byWay?.[k]||0)+totals[k]-c.totals[k]]))};
    const {live,sick,...keep}=c;s.a5Free={...keep,on:true,log:[...log.reverse(),...c.log].slice(0,LOG),totals,breakdown:Object.fromEntries(Object.keys(WAYS).map(k=>[k,totals[k]-c.totals[k]])),stop,last:done,ticks:stamp};
    if(done)tidy(e);
    for(const text of births)e.emit?.('toast',{type:'jade',text});
    if(done)e.emit?.('toast',{type:'info',text:a.name+'的自由之夜：这个时段 '+done+' 次。'});
    return done;
  }

  // 自由模式开着又没勾「夫妻」：主角这段婚姻不做任何自动恩爱，包括每天的自动结算。
  function holdsSpouse(e,m){if(!e?.state?.a5Free?.on||!e.isSandbox())return false;const c=config(e);return c.on&&!c.kinds.spouse&&[m?.male?.id,m?.female?.id].includes(c.who);}

  /* ---------- 派对小游戏 ---------- */
  let want='bottle';
  const SEALS={bottle:'瓶',wish:'愿',dance:'舞',truth:'真',cards:'王'};
  const face=p=>p?'<span class="a5-face" aria-hidden="true">'+(window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true})||'')+'</span>':'';
  const GAMES={
    bottle:{name:'转瓶子',need:1,note:'瓶口指向谁，谁接招。看反应选分寸',picks:{bold:'大胆一点',soft:'温柔一点',skip:'换个玩笑'},
      beats:[['瓶口停在{x}面前。{x}舔了舔嘴唇，坐直了身子。','bold'],['瓶口指着{x}。{x}的脸一下红了，手指绞着衣角。','soft'],['轮到{x}。{x}摆摆手：「让我先喘口气。」','skip'],['{x}主动按住瓶子：「就等这一下呢。」','bold'],['{x}没说话，往你这边挪了一点点。','soft'],['{x}打了个哈欠，又笑着道歉。','skip']]},
    wish:{name:'匿名心愿条',need:2,note:'念出一张没署名的纸条，猜猜是谁写的',picks:null},
    dance:{name:'交换舞伴',need:3,note:'每支歌换一次人，读懂眼神再伸手',picks:{near:'靠近，贴着跳',lead:'牵手，转一圈',wait:'退半步，等TA来'},
      beats:[['慢歌响起，{x}的目光一直没从你身上移开。','near'],['快歌，{x}已经踩着拍子晃起来了。','lead'],['{x}看了你一眼又低下头，像是在犹豫。','wait'],['{x}把手搭上你的肩，等着你下一步。','near'],['{x}笑着朝你伸出手，掌心向上。','lead'],['{x}靠在墙边喝水，朝你点了点头。','wait']]},
    truth:{name:'真心话大冒险',need:2,note:'看对方神色选问话还是冒险，拿捏分寸',picks:{ask:'追问一句真心话',dare:'出个暧昧小冒险',cover:'笑着替TA挡一轮'},
      beats:[['{x}晃着酒杯冲你挑眉：「别太客气，尽管出题。」','dare'],['{x}托着腮望向你，语气忽然慢了下来：「想问什么都可以。」','ask'],['{x}揉了揉眉心，小声嘀咕这轮手气不太好。','cover'],['{x}把手机扣在桌上，笑着往你这边凑近半步。','dare'],['{x}轻声说了句「其实一直想告诉你一件事」。','ask'],['{x}连喝了两口温水，耳尖还有点发烫。','cover']]},
    cards:{name:'国王纸牌',need:2,note:'抽到国王牌发布指令，读懂期待再开口',picks:{close:'贴近耳语/拥抱指令',light:'轻巧互动小惩罚',pass:'换张牌，先缓一缓'},
      beats:[['牌面翻开，{x}笑着把牌推到你面前：「听你安排。」','close'],['{x}眼睛亮亮的，已经准备接个热闹的小惩罚。','light'],['{x}把牌捏在手里犹豫了一下，悄悄看了眼门边。','pass'],['灯光转暗，{x}轻轻碰了碰你的手背：「别太手软。」','close'],['{x}举起杯子起哄，等着看大家笑作一团。','light'],['{x}刚笑完一场，靠在椅背上想歇口气。','pass']]}
  };
  const WISH={bold:['「今晚别放我走。」','「想被最大胆的那个人先亲一下。」','「灯可以再暗一点吗？我不怕。」'],shy:['「想有人牵着我的手，慢慢来。」','「如果可以，先抱一会儿。」','「我想留下，但是不好意思开口。」'],mild:['「大家都开心，我就开心。」','「想听你在我耳边说话。」','「换谁都行，只要今晚是你们。」']};
  const kind=p=>BOLD.has(p.mainTrait)?'bold':SHY.has(p.mainTrait)?'shy':'mild';
  const kindName={bold:'大胆',shy:'害羞',mild:'随和'};
  const read=p=>{const r=p?.a5Party&&typeof p.a5Party==='object'?p.a5Party:{};return {day:Number.isSafeInteger(r.day)?r.day:0,total:Number.isSafeInteger(r.total)&&r.total>0?r.total:0,stays:Number.isSafeInteger(r.stays)&&r.stays>0?r.stays:0};};
  function view(){const e=E(),a=N()?.actor();if(!a||!N().selectedId()||!adult(a)||!on(e))return null;const p=N().profile(a.id);return {e,a,p,r:read(p),day:e.state.day};}
  const guests=c=>ties(c.e,c.a).filter(t=>t.ok&&!['street','fling'].includes(t.kind)&&fits(c.e,c.a,t.p)).map(t=>t.p).sort((x,y)=>N().rapport(y.id)-N().rapport(x.id));
  function gate(c){return !c?'须满 18 岁、开启成人剧情，并选择个人身份。':window.A5Trip?.block(c.a.id)||(c.r.day===c.day?'今天已经办过派对了，明天再来。':'')||(N().isNearDeath?.(c.a.id)?'先去诊所恢复身体。':'')||(N().getEnergy(c.a.id)<=10?'精力需要多于 10 点。':'');}
  function party(c,game,ids){
    const g=Object.hasOwn(GAMES,game)&&GAMES[game],list=Array.isArray(ids)?[...new Set(ids)].map(id=>guests(c).find(p=>p.id===id)):[];
    if(!g)return '请选择一个游戏。';if(list.some(p=>!p))return '有人来不了，请重新选人。';
    if(list.length<g.need||list.length>5)return g.name+'需要 '+g.need+' 到 5 位客人。';
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)if(!window.M3Experience.allowed(c.e,list[i],list[j]))return list[i].name+'和'+list[j].name+'不适合一起参加。';
    return list;
  }
  // 三回合的题目由日期和游戏决定，读档不变。
  function rounds(c,game,list){
    const g=GAMES[game];
    return [0,1,2].map(i=>{const h=hash('party:'+c.day+':'+c.a.id+':'+game+':'+i),x=list[h%list.length];
      if(game==='wish')return {text:'纸条上写着：'+WISH[kind(x)][(h>>>5)%3],best:kind(x),picks:Object.fromEntries(Object.entries(kindName).map(([k,v])=>[k,'是'+v+'的人写的']))};
      const b=g.beats[(h>>>5)%g.beats.length];return {text:b[0].replaceAll('{x}',x.name),best:b[1],picks:g.picks};});
  }
  function finish(game,ids,picks,stay){
    const c=view(),no=gate(c);if(no)return fail(no);const list=party(c,game,ids);if(typeof list==='string')return fail(list);
    const rs=rounds(c,game,list);if(!Array.isArray(picks)||picks.length!==3||picks.some((k,i)=>!Object.hasOwn(rs[i].picks,k)))return fail('三回合还没玩完。');
    const hits=picks.filter((k,i)=>k===rs[i].best).length;if(stay&&hits<2)return fail('气氛还没到，今晚先各自回家。');
    // 留下来要再问一遍；不想留的人先走，不会被劝。
    const staying=stay?list.filter(p=>yes(p,c.day,'party')||hits===3&&!SHY.has(p.mainTrait)):[],crew=[c.a,...staying];
    if(stay&&!staying.length)stay=false;
    if(stay){const sick=hurt(c.e,crew);if(sick)return fail(sick);}
    const q=stay?quote(crew,c.a):{costs:[],reason:''};if(q.reason)return fail(q.reason);
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(stay){if(!settle(c.e,c.a,crew,ties(c.e,c.a)))throw Error('这次没有记录成功，请稍后再试。');window.PrivateHistory.chargeEnergy(q);}
      else N().setEnergy(c.a.id,N().getEnergy(c.a.id)-5);
      for(const p of list)N().gainRapport(p.id,1+hits,{affection:false});
      c.p.a5Party={day:c.day,total:c.r.total+1,stays:c.r.stays+(stay?1:0)};
      const left=list.filter(p=>!staying.includes(p)).map(p=>p.name).join('、');
      return {ok:true,hits,stayed:staying.length,msg:(stay?staying.map(p=>p.name).join('、')+'留了下来。门关上，音乐调低，每个人都说了「我愿意」。后来谁也没看时间。'+(left?left+'先回家了，说下次再聚。':'')+' 每人经历 +1':'音乐停了，大家笑着道别，约好下次再来。')+' · 熟悉度各 +'+(1+hits)};
    });
  }

  const available=()=>Boolean(view());
  const summary=()=>{const c=view();if(!c)return '';const f=config(c.e);return f.on&&c.e.isSandbox()?'自由模式开着':c.r.day===c.day?'今晚办过派对了':'派对小游戏'+(c.e.isSandbox()?' · 自由模式':'');};
  const render=(...args)=>N().withRoster(()=>draw(...args));
  function draw(body,ui,note='',st={}){
    const c=view(),esc=ui.escapeAttr;if(!c){body.innerHTML='<p>'+gate(c)+'</p>';return;}
    const f=config(c.e),box=c.e.isSandbox(),no=gate(c),rows=ties(c.e,c.a),kindOf=new Map(rows.map(t=>[t.p.id,t.kind])),every=guests(c).sort((a,b)=>Number(kindOf.get(b.id)==='spouse')-Number(kindOf.get(a.id)==='spouse')),seen=[...new Set(every.map(p=>kindOf.get(p.id)))],show=seen.includes(st.show)?st.show:'';
    const countryOf=p=>String(p.nationality||'').trim()||'中国';
    const hasForeign=every.some(p=>countryOf(p)!=='中国'),ctry=st.country==='__foreign__'&&hasForeign?st.country:'';
    const all=every.filter(p=>(!show||kindOf.get(p.id)===show)&&(!ctry||countryOf(p)!=='中国'));
    const LOOK=window.A5Look,menu=Boolean(st.menu);
    const listOf=()=>LOOK.people({rows:all,find:st.find||'',at:st.page||0,size:6,turn:'data-party-page',esc,empty:every.length?'':'还没有合适又愿意来的熟人，先去街上认识几位吧。',
      card:p=>'<label class="county-opt"><input type="checkbox" data-party-guest="'+esc(p.id)+'" '+(ids.includes(p.id)?'checked':ids.length>=5?'disabled':'')+'>'+face(p)+'<span>'+esc(p.name)+'<small>'+KINDS[kindOf.get(p.id)]+(countryOf(p)!=='中国'?' · '+esc(countryOf(p)):'')+' · '+kindName[kind(p)]+' · 熟悉度'+N().rapport(p.id)+'</small></span></label>'});
    const ids=(st.ids||[]).filter(id=>every.some(p=>p.id===id));
    let lastPartyIds=[];try{const raw=JSON.parse(localStorage.getItem('a5.free.lastGuests')||'[]');if(Array.isArray(raw))lastPartyIds=raw.filter(id=>every.some(p=>p.id===id)).slice(0,5);}catch{}
    const tab=box&&(st.tab||(st.auto||f.on?'auto':'party'))==='auto'?'auto':'party',opened=st.open||['kinds'],x=fresh(),mineTypes=tab==='auto'?range(c.e,c.a,x):new Set();
    const smap=tab==='auto'?streetSceneMap(c.e):null;
    const fit=tab==='auto'?rows.filter(t=>t.ok&&fitsFor(c.e,c.a,t.p,f,c.day)&&prefMatch(c.e,t,f,smap)):[],match=fit.filter(t=>sharedFor(c.e,[c.a,t.p],x,f,c.day).length),near=tab==='auto'?[...rows.filter(t=>t.kind==='spouse'&&adult(t.p)),...fit.filter(t=>t.kind!=='spouse'&&(t.kind!=='street'||f.picks.includes(t.p.id)))]:[],pp=Math.max(1,Math.ceil(near.length/6)),pk=Math.min(st.pk||0,pp-1),num=k=>match.filter(t=>t.kind===k).length;
    const list=st.game&&!no?party(c,st.game,ids):null,rs=Array.isArray(list)?rounds(c,st.game,list):null,n=st.picks?.length||0,over=rs&&n===3,hits=over?st.picks.filter((k,i)=>k===rs[i].best).length:0;
    const opt=(attr,val,checked,name,small='',off=false,pic='')=>'<label class="county-opt"><input type="checkbox" '+attr+(val===null?'':'="'+esc(val)+'"')+' '+(checked?'checked':'')+(off?' disabled':'')+'>'+pic+'<span>'+name+(small?'<small>'+small+'</small>':'')+'</span></label>';
    const fold=(id,name,brief,inner)=>'<details class="a5-free-fold" data-free-fold="'+id+'" '+(opened.includes(id)?'open':'')+'><summary><strong>'+name+'</strong><span>'+brief+'</span></summary><div>'+inner+'</div></details>';
    const pager=(attr,at,of)=>of>1?'<div class="a5-free-page"><button type="button" class="btn-subtle" '+attr+'="'+(at-1)+'" '+(at?'':'disabled')+'>上一页</button><span>'+(at+1)+' / '+of+'</span><button type="button" class="btn-subtle" '+attr+'="'+(at+1)+'" '+(at<of-1?'':'disabled')+'>下一页</button></div>':'';
    const ordinary=Object.keys(window.M386ExperienceDetails.actLabels).slice(0,8),typeCard=k=>opt('data-free-type',k,mineTypes.has(k),typeName(k),(esc((/（([^（）]*)）$/.exec(D().preferenceLabels[k])||[])[1]||''))+(mineTypes.has(k)?' '+fit.filter(t=>sharedFor(c.e,[c.a,t.p],x,f,c.day).includes(k)).length+' 位也接受':''));
    const wayOn=Object.keys(WAYS).filter(k=>k!=='anon'&&f.ways[k]),kindOn=Object.keys(KINDS).filter(k=>f.kinds[k]).length+(f.ways.anon?1:0),mine=f.on&&f.who===c.a.id;
    const prefParts=[f.scenes.length?'街区 '+f.scenes.length:'',f.races.length?'人种 '+f.races.length:'',f.ages.length?'年龄 '+f.ages.length:''].filter(Boolean);
    const prefBrief=prefParts.length?prefParts.join(' · '):'不限';
    const sceneList=allSceneIds().map(id=>[id,window.GAME_CONFIG.SCENES[id]?.shortName||window.GAME_CONFIG.SCENES[id]?.name||id]);
    const typesPerText=f.typesPer===0?'全部':f.typesPer+' 种';
    const persuadeText=f.persuade===0?'关闭（严格原条件）':f.persuade===100?'100% 总是愿意':'概率引导 '+f.persuade+'%';
    const partners=rows.filter(t=>t.kind==='spouse'&&adult(t.p));
    const spouseStatus=t=>{
      const m=t.row,b=t.p,v=window.SpouseIntimacy.view(c.e,m.id,c.a.id,m);
      if(!t.ok){
        if(!v)return '当前关系不可用';
        if(v.reason)return v.reason;
        if([c.a,b].some(p=>m.m34InvitePrefs?.[p.id]===false))return '一方已暂停邀约';
        const declined=v.decisions?.find(d=>!d.ready);
        if(declined){
          const who=declined.person.id===c.a.id?'本人':'配偶';
          if(declined.blocked||declined.preference==='no')return who+'暂不愿意';
          return who+'尚未同意 · 恩爱 '+v.affection+'，契合 '+v.compatibility;
        }
        if(window.M3123Harmony?.hasBarrier(c.e,m))return '夫妻互动受特殊状态限制';
        if(window.MarriageReconciliation?.pending(c.e,m))return '等待婚姻调解';
        return '双方暂时不符合参与条件';
      }
      if(window.A5Trip?.away(b.id))return '配偶正在旅行';
      if(!every.some(p=>p.id===b.id)){
        if(N().isNearDeath?.(b.id))return '配偶身体不适';
        if(!window.RelationshipOrientation.mutual(c.a,b))return '双方择偶偏好不匹配';
        return window.A5Memory?.block(b.id)||'双方意愿或当前状态不符合条件';
      }
      if(tab==='party')return no||'可在客人名单选择';
      if(!match.includes(t))return mineTypes.size?'没有共同接受的类型':'本人尚未选择接受类型';
      if(!f.kinds.spouse)return '夫妻选项已关闭';
      if(f.only&&!f.picks.includes(b.id))return '只约指定的人，尚未指定配偶';
      return '符合对象筛选';
    };
    const spouses=partners.map(t=>'<p class="item-desc" data-free-spouse>配偶 · '+esc(t.p.name)+' · '+esc(spouseStatus(t))+'</p>').join('');
    const kindCount=k=>k!=='spouse'?num(k)+' 位合适':partners.length?
      '配偶 '+partners.length+' 位 · '+num(k)+' 位符合条件'+(partners.length===1?'<br>'+esc(partners[0].p.name)+' · '+esc(spouseStatus(partners[0])):''):'暂无配偶';
    const idleRunning=Boolean(window.A5AutoPlay?.isIdleRunning?.());
    const PAUSE_SVG='<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1"/><rect x="7" y="1.5" width="3" height="9" rx="1"/></svg>';
    const PLAY_SVG='<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.8l7.5 4.2L3 10.2z"/></svg>';
    const freePresets=[
      ['casual','轻度日常','3 次/天 · 引导 0% · 默认安全'],
      ['social','热络社交','12 次/天 · 引导 60% · 随机 3 种'],
      ['unlimited','畅玩不限','不限次 · 引导 100% · 不耗精力']
    ];
    const presetStrip='<div class="a5-free-presets" aria-label="一键配置预设">'+freePresets.map(([id,name,sub])=>'<button type="button" class="btn-subtle" data-free-preset="'+id+'"><strong>'+name+'</strong><small>'+sub+'</small></button>').join('')+'</div>';
    const auto=tab!=='auto'?'':'<section class="a5-free-auto"><div class="a5-free-state '+(mine?'is-on':'')+'"><div><strong>'+(mine?(idleRunning?'自由模式进行中':'自由模式开着（已暂停挂机）'):'自由模式关着')+'</strong><small>'+(f.times?'每天 '+f.times+' 次':'不限次数')+' · 每人随机 '+typesPerText+' · '+kindOn+' 类对象'+(f.persuade?' · 引导 '+f.persuade+'%':'')+'</small></div><div class="a5-free-state-actions">'+(mine?'<button type="button" class="'+(idleRunning?'btn-danger-subtle':'btn-jade')+'" data-free-idle>'+(idleRunning?PAUSE_SVG+'<span>暂停</span>':PLAY_SVG+'<span>继续</span>')+'</button>':'')+'<button type="button" class="'+(mine?'btn-subtle':'btn-primary')+'" data-free-on>'+(mine?'关闭':'开启')+'</button></div></div>'+
      presetStrip+
      (f.on&&!mine?'<p class="item-desc">现在为另一位主角开着；切换回那位主角才会继续。</p>':'')+(f.last>=0||f.stop?'<p class="a5-free-last">上个时段'+(f.last>=0?'结算 '+f.last+' 次':'')+(f.last>0?Object.entries(f.breakdown).filter(([,n])=>n).map(([k,n])=>' · '+WAYS[k].name+' '+n).join(''):'')+(f.stop?'：'+esc(f.stop):'')+'。'+(f.persuade===0&&f.stop&&f.stop.includes('没有合适')?' <button type="button" class="btn-subtle" data-free-persuade="60" style="min-height:30px;padding:2px 9px;font-size:12px;margin-left:4px;vertical-align:middle">开启 60% 概率引导</button>':'')+'</p>':'')+(mineTypes.size?'':'<p class="a5-free-last">还没有勾选接受的类型，自由模式不会进行。</p>')+
      '<p class="item-desc">开启后会自动推进时段并出现可拖动悬浮框（随时暂停/继续/调速）。每人每笔从共同接受类型里随机抽取 '+typesPerText+'（互动次数按人数 × 类型数累计，性交人次同一人一笔只计 1）。</p>'+
      fold('kinds','对象',kindOn+' 类'+(f.picks.length?' · 指定 '+f.picks.length+' 位':''),'<div class="a5-free-ways">'+Object.entries(KINDS).map(([k,v])=>opt('data-free-kind',k,f.kinds[k],v,kindCount(k))).join('')+opt('data-free-way','anon',f.ways.anon,'匿名者','共 '+f.totals.anon+' 次')+'</div>'+(partners.length>1?spouses:'')+'<p class="item-desc">没勾的类型不会自动发生。不勾「夫妻」，这段婚姻的每日自动恩爱也会停下。和第三者见面仍会按原规则降低夫妻恩爱值。</p>'+
        '<h4>指定人物（最多 '+PICKS+' 位）</h4><div class="a5-free-guests">'+(near.slice(pk*6,pk*6+6).map(t=>opt('data-free-pick',t.p.id,f.picks.includes(t.p.id),esc(t.p.name),t.kind==='spouse'?'配偶 · '+esc(spouseStatus(t)):KINDS[t.kind],t.kind==='spouse'&&!match.includes(t)&&!f.picks.includes(t.p.id),face(t.p))).join('')||'<p class="item-desc">暂时没有合适的熟人。</p>')+'</div>'+pager('data-free-pp',pk,pp)+opt('data-free-only',null,f.only,'只约指定的人','不勾则优先约他们'))+
      fold('persuade','引导与概率',persuadeText,'<p class="item-desc">当遇到「没有合适又愿意、类型也对得上的人」时，开启概率引导可按设定概率说服平时保守、婉拒或类型不重合的成年对象参与（仍严格遵守满 18 岁与无亲缘禁忌）。</p><div class="county-choices" style="margin:6px 0">'+[[0,'关闭 (0%)'],[30,'轻度引导 (30%)'],[60,'中度引导 (60%)'],[100,'总是愿意 (100%)']].map(([v,lbl])=>'<button type="button" class="btn-subtle" data-free-persuade="'+v+'" aria-pressed="'+(f.persuade===v)+'">'+lbl+'</button>').join('')+'</div>')+
      fold('prefs','偏好筛选（街区 / 人种 / 年龄）',prefBrief,'<p class="item-desc">均可多选；不勾选代表不限。街区偏好主要筛选街上陌生人与场景约来源。</p>'+
        (prefParts.length?'<div class="county-choices" style="margin-bottom:6px"><button type="button" class="btn-subtle" data-free-pref-clear>清空全部偏好</button></div>':'')+
        '<h4>街区偏好（多选）</h4><div class="a5-free-types">'+sceneList.map(([id,name])=>opt('data-free-scene',id,f.scenes.includes(id),esc(name))).join('')+'</div>'+
        '<h4>人种偏好（多选）</h4><div class="a5-free-types">'+Object.entries(RACES).map(([k,name])=>opt('data-free-race',k,f.races.includes(k),esc(name))).join('')+'</div>'+
        '<h4>年龄段偏好（多选）</h4><div class="a5-free-types">'+AGE_BANDS.map(([k,name])=>opt('data-free-age',k,f.ages.includes(k),esc(name))).join('')+'</div>')+
      fold('types','接受类型',(mineTypes.size?mineTypes.size+' 种':'未勾选')+' · 每人随机 '+typesPerText,'<p class="item-desc">和「分类接受」里的接受范围是同一份设置。下方可设每人每笔从共同接受类型里随机抽几种（例如勾 8 种选 3，则每人随机 3 种）。</p><div class="county-choices" style="margin:6px 0">'+[1,2,3,4,5,0].map(v=>'<button type="button" class="btn-subtle" data-free-types-per="'+v+'" aria-pressed="'+(f.typesPer===v)+'">'+(v?'随机 '+v+' 种':'全部')+'</button>').join('')+'</div><div class="a5-free-types">'+ordinary.map(typeCard).join('')+'</div><h4>特殊分类</h4><div class="a5-free-types">'+typeKeys().filter(k=>!ordinary.includes(k)).map(typeCard).join('')+'</div>')+
      fold('ways','方式',wayOn.length+' 种','<div class="a5-free-ways">'+Object.entries(WAYS).filter(([k])=>k!=='anon').map(([k,w])=>opt('data-free-way',k,f.ways[k],w.name,w.note+' · 共 '+f.totals[k]+' 次')).join('')+'</div>')+
      fold('limits','优先与排除','排除 '+f.excluded.length+' 位',
        '<p>指定人物按勾选顺序优先，排除优先于指定。关系概率按人物每时段筛选一次。</p>'+
        Object.entries(KINDS).map(([k,v])=>'<label class="n2-label">'+v+' %<input type="number" min="0" max="100" data-rate="'+k+'" value="'+f.rates[k]+'"></label>').join('')+
        '<label class="n2-label">同一人每天上限（0 不限）<input type="number" min="0" max="999" data-limit="repeat" value="'+f.repeat+'"></label>'+
        '<label class="n2-label">间隔完整天数（0–30）<input type="number" min="0" max="30" data-limit="cooldown" value="'+f.cooldown+'"></label>'+
        '<h4>排除名单</h4>'+[...new Set([...f.excluded,...rows.filter(t=>t.kind!=="street"||N().known(t.p.id)).map(t=>t.p.id)])].map(id=>opt('data-exclude',id,f.excluded.includes(id),esc(N().lookup(id)?.name||'已离开人物'),'')).join('')+
        '<p>本人累计 '+(c.p.freeActivity132?.total||0)+' 次 · 各方式合计 '+Object.values(c.p.freeActivity132?.byWay||{}).reduce((n,x)=>n+Number(x),0)+' 次（从本版起）</p>')+
      fold('times','次数与精力',(f.times?'每天 '+f.times+' 次':'不限')+(f.tireless?' · 不消耗':''),'<div class="a5-free-pair"><label class="n2-label">每天次数<input type="number" inputmode="numeric" min="1" step="1" data-free-times value="'+(f.times||'')+'" placeholder="不限" '+(f.times?'':'disabled')+'></label><label class="n2-label">精力保留<select data-free-rest>'+[10,30,50].map(v=>'<option value="'+v+'" '+(v===f.rest?'selected':'')+'>低于 '+v+' 就休息</option>').join('')+'</select></label></div><div class="county-choices" style="margin:6px 0">'+[3,6,15,30,0].map(v=>'<button type="button" class="btn-subtle" data-free-times-preset="'+v+'" aria-pressed="'+(f.times===v)+'">'+(v?v+' 次/天':'不限')+'</button>').join('')+'</div><div class="a5-free-ways">'+opt('data-free-endless',null,!f.times,'不限次数','到精力或健康不够才停')+opt('data-free-tireless',null,f.tireless,'不消耗精力和健康','想要很多次时打开')+'</div><p class="item-desc">按一天 3 个时段分配（上午起立即生效），每个时段最多 '+CAP+' 次。</p>')+
      fold('baby','安全措施与怀孕',(f.noGuard&&f.baby?'无措施 · 接受怀孕':f.noGuard?'不使用安全措施':f.baby?'接受怀孕':'默认安全'),'<div class="a5-free-ways">'+opt('data-free-noguard',null,f.noGuard,'不使用安全措施（无保护）','勾选后所有自动互动均计入「未使用安全措施」；若为可受孕阴交按正常 20% 概率可能怀孕')+opt('data-free-baby',null,f.baby,'主动接受怀孕',N().protected(c.a.id)?'主角现在有避孕或绝育，不会怀孕':'勾选后不用安全措施，并优先选阴交，约 20% 可能怀孕；须双方都接受阴交，对方也愿意生育')+'</div>')+
      (f.log.length?fold('log','最近经历',f.log.length+' 条','<ul class="a5-free-log">'+f.log.slice(0,6).map(r=>'<li><small>第 '+r.day+' 天 · '+(WAYS[r.way]?.name||'')+' · '+esc(r.kind&&r.kind!==WAYS[r.way]?.name&&r.kind!==r.names?r.kind+' · ':'')+esc(r.names||'')+(typeof r.type==='string'&&r.type?' · '+esc(r.type):'')+'</small>'+esc(r.text)+'</li>').join('')+'</ul>'):'')+'</section>';
    const partyDots=rs&&!over?'<div class="a5-step-dots" aria-label="派对回合进度">'+[0,1,2].map(i=>'<i class="'+(i<n?'is-done':i===n?'is-now':'')+'"></i>').join('')+'</div>':'';
    const play=no?'<p class="item-desc">'+esc(no)+'</p>':rs?(over?
        '<p class="a5-tg-line">'+(hits>=2?'气氛正好，没有人想先走。':'今晚聊得不错，不过也就到这儿了。')+'</p><p class="item-desc">读懂了 '+hits+' / 3 次</p><div class="a5-tg-list">'+(hits>=2?'<button type="button" data-party-end="stay"><strong>问问大家，愿不愿意留下</strong><small>愿意的留下，每人 +1</small></button>':'')+'<button type="button" data-party-end="home"><strong>道晚安</strong><small>不计次数</small></button></div>':
        '<div class="a5-fish-stage">'+partyDots+'<p class="item-desc">'+GAMES[st.game].name+' · 第 '+(n+1)+' / 3 回合</p><p class="a5-tg-line">'+esc(rs[n].text)+'</p><div class="a5-tg-list">'+Object.entries(rs[n].picks).map(([k,v])=>'<button type="button" data-party-pick="'+k+'"><strong>'+v+'</strong></button>').join('')+'</div></div>'):
      '<p class="item-desc">先选客人（最多 5 位，已选 '+ids.length+' 位），再选游戏。每天一场。</p>'+(ids.length?'<div class="a5-crowd">'+ids.map(id=>LOOK.chosen('data-party-drop',every.find(p=>p.id===id),esc)).join('')+'</div>':'')+(seen.length>1?LOOK.seg('data-party-show','对象',[['','全部'],...seen.map(k=>[k,KINDS[k]])],show,esc):'')+(hasForeign?LOOK.seg('data-party-country','国家',[['','不限'],['__foreign__','仅外籍客人']],ctry,esc):'')+(every.length?LOOK.search('data-party-find',st.find||'',esc,'搜姓名、职业或国家'):'')+(all.length||lastPartyIds.length?'<div class="county-choices" style="margin:4px 0 6px">'+(all.length?'<button type="button" class="btn-subtle" data-party-quick'+(ids.length>=Math.min(3,all.length)?' disabled':'')+'>一键选满 '+Math.min(3,all.length)+' 位</button>':'')+(lastPartyIds.length?'<button type="button" class="btn-subtle" data-party-last>再约上次（'+lastPartyIds.length+' 位）</button>':'')+(ids.length?'<button type="button" class="btn-subtle" data-party-clear>清空已选</button>':'')+'</div>':'')+'<div data-party-list>'+listOf()+'</div>'+
      LOOK.nowCard('data-party-open',SEALS[want],'玩什么 · 至少 '+GAMES[want].need+' 位客人',GAMES[want].name,GAMES[want].note,menu,'换游戏')+
      (menu?'<div class="a5-play-menu"><div class="a5-play-list">'+Object.entries(GAMES).map(([k,g])=>LOOK.row('data-party-choose="'+k+'"',SEALS[k],g.name,g.note+'（至少 '+g.need+' 位）',{on:k===want,tag:k===want?'已选':''})).join('')+'</div></div>':'')+
      '<div class="a5-tg-list a5-party-go"><button type="button" data-party-game="'+want+'" '+(ids.length<GAMES[want].need||ids.length>5?'disabled':'')+'><strong>开始'+GAMES[want].name+'</strong><small>'+(ids.length<GAMES[want].need?'至少 '+GAMES[want].need+' 位客人':'已选 '+ids.length+' 位客人')+'</small></button></div>';
    const tabs=!box?'':'<div class="a5-free-tabs" role="group" aria-label="自由之夜">'+[['party','派对小游戏'],['auto','自由模式'+(f.on?' · 开':'')]].map(([k,v])=>'<button type="button" data-free-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('')+'</div>';
    body.innerHTML='<section class="a5-free">'+tabs+(tab==='party'?spouses:'')+'<p role="status" data-free-msg>'+esc(note)+'</p>'+(tab==='auto'?auto:'<h3>派对小游戏</h3>'+play+'<p class="item-desc">办过 '+c.r.total+' 场，一起留下 '+c.r.stays+' 次。每个人都满 18 岁，都是自己愿意来的。</p>')+'</section>';
    const stillHere=window.A5View.capture();
    const bind=window.A5View.controls(body,available);
    const done=(r,next={})=>{if(r.ok)ui.renderAll();render(body,ui,r.msg,next);};
    const keepParty=(extra={})=>({tab,page:st.page,show,country:ctry,find:st.find,ids,...extra});
    const people=()=>{
      bind('[data-party-guest]','onchange',x=>render(body,ui,'',keepParty({ids:x.checked?[...ids,x.dataset.partyGuest]:ids.filter(id=>id!==x.dataset.partyGuest)})));
      bind('[data-party-page]','onclick',x=>{st.page=+x.dataset.partyPage;redraw();});
    };
    const redraw=()=>{body.querySelector('[data-party-list]').innerHTML=listOf();people();};
    people();
    bind('[data-party-find]','oninput',x=>{st.find=x.value;st.page=0;redraw();});
    bind('[data-party-drop]','onclick',x=>render(body,ui,'',keepParty({ids:ids.filter(id=>id!==x.dataset.partyDrop)})));
    bind('[data-party-open]','onclick',()=>render(body,ui,'',keepParty({menu:!menu})));
    bind('[data-party-quick]','onclick',()=>{
      const picked=ids.map(id=>every.find(p=>p.id===id)).filter(Boolean);
      for(const cand of all){
        if(picked.length>=3)break;
        if(picked.some(p=>p.id===cand.id))continue;
        if(picked.every(p=>window.M3Experience.allowed(c.e,p,cand)))picked.push(cand);
      }
      render(body,ui,'',keepParty({ids:picked.map(p=>p.id)}));
    });
    bind('[data-party-last]','onclick',()=>render(body,ui,'已载入上次派对嘉宾名单。',keepParty({page:0,find:'',ids:lastPartyIds})));
    bind('[data-party-clear]','onclick',()=>render(body,ui,'',keepParty({ids:[]})));
    bind('[data-party-show]','onclick',x=>render(body,ui,'',keepParty({show:x.dataset.freeplayPick,page:0})));
    bind('[data-party-country]','onclick',x=>render(body,ui,'',keepParty({country:x.dataset.freeplayPick,page:0})));
    // 重画后保留展开的分组。
    const keep=(extra={})=>({tab:'auto',pk,open:[...body.querySelectorAll('[data-free-fold][open]')].map(d=>d.dataset.freeFold),...extra}),set=patch=>done(setup(patch),keep());
    const toggleList=(arr,val,on)=>on?[...new Set([...arr,val])]:arr.filter(v=>v!==val);
    bind('[data-free-tab]','onclick',x=>render(body,ui,'',{tab:x.dataset.freeTab}));
    bind('[data-free-kind]','onchange',x=>set({kinds:{[x.dataset.freeKind]:x.checked}}));
    bind('[data-free-type]','onchange',x=>{const all=Object.keys(window.M386ExperienceDetails.preferenceLabels),k=x.dataset.freeType;done(window.M386ExperienceDetails.setRange(c.a.id,all.filter(v=>v===k?x.checked:window.M386ExperienceDetails.acceptsType(c.e,c.a.id,v))),keep());});
    bind('[data-free-types-per]','onclick',x=>set({typesPer:Number(x.dataset.freeTypesPer)}));
    bind('[data-free-persuade]','onclick',x=>set({persuade:Number(x.dataset.freePersuade)}));
    bind('[data-free-preset]','onclick',x=>{
      const id=x.dataset.freePreset;
      const map={
        casual:{times:3,persuade:0,typesPer:1,tireless:false,noGuard:false,baby:false},
        social:{times:12,persuade:60,typesPer:3,tireless:false},
        unlimited:{times:0,persuade:100,typesPer:3,tireless:true}
      };
      if(map[id])set(map[id]);
    });
    bind('[data-free-scene]','onchange',x=>set({scenes:toggleList(f.scenes,x.dataset.freeScene,x.checked)}));
    bind('[data-free-race]','onchange',x=>set({races:toggleList(f.races,x.dataset.freeRace,x.checked)}));
    bind('[data-free-age]','onchange',x=>set({ages:toggleList(f.ages,x.dataset.freeAge,x.checked)}));
    bind('[data-free-pref-clear]','onclick',()=>set({scenes:[],races:[],ages:[]}));
    bind('[data-rate],[data-limit]','onchange',x=>{
      if(!x.value||!x.checkValidity())return render(body,ui,'请输入范围内的整数。',keep());
      set(x.dataset.rate?{rates:{[x.dataset.rate]:Number(x.value)}}:{[x.dataset.limit]:Number(x.value)});
    });
    bind('[data-exclude]','onchange',x=>set({excluded:x.checked?[...f.excluded,x.dataset.exclude]:f.excluded.filter(id=>id!==x.dataset.exclude)}));
    bind('[data-free-pick]','onchange',x=>done(!x.checked||f.picks.length<PICKS?setup({picks:x.checked?[...f.picks,x.dataset.freePick]:f.picks.filter(id=>id!==x.dataset.freePick)}):fail('最多指定 '+PICKS+' 位。'),keep()));
    bind('[data-free-only]','onchange',x=>set({only:x.checked}));
    bind('[data-free-rest]','onchange',x=>set({rest:Number(x.value)}));
    bind('[data-free-pp]','onclick',x=>render(body,ui,'',keep({pk:+x.dataset.freePp})));
    bind('[data-party-choose]','onclick',x=>{want=x.dataset.partyChoose;render(body,ui,'',keepParty());});
    bind('[data-party-game]','onclick',x=>{const r=party(c,x.dataset.partyGame,ids);if(typeof r==='string')return render(body,ui,r,keepParty());try{localStorage.setItem('a5.free.lastGuests',JSON.stringify(ids));}catch{}render(body,ui,'',{tab,ids,game:x.dataset.partyGame,picks:[]});});
    bind('[data-party-pick]','onclick',x=>render(body,ui,x.dataset.partyPick===rs[n].best?'说到了心坎上，大家靠得更近了。':'有点冷场，不过很快又笑开了。',{...st,ids,picks:[...st.picks,x.dataset.partyPick]}));
    bind('[data-party-end]','onclick',x=>done(finish(st.game,ids,st.picks,x.dataset.partyEnd==='stay'),{tab}));
    const refreshFree=()=>{if(body.isConnected&&stillHere(true)&&available())render(body,ui,'',keep());};
    bind('[data-free-idle]','onclick',()=>{
      if(window.A5AutoPlay?.isIdleRunning?.()){
        window.A5AutoPlay.stopIdle();
        ui.toast?.('自由模式已暂停，点击悬浮框「继续」可随时恢复。','info');
      }else{
        window.A5AutoPlay?.startIdle?.(ui,refreshFree);
        ui.toast?.('自由模式已开始自动推进。','jade');
      }
      render(body,ui,'',keep());
    });
    bind('[data-free-on]','onclick',()=>{
      const inp=body.querySelector('[data-free-times]');
      const val=inp&&!inp.disabled?Math.floor(Number(inp.value)):NaN;
      const turnOn=!mine;
      const r=setup(Number.isSafeInteger(val)&&val>0?{on:turnOn,times:val}:{on:turnOn});
      if(r.ok){
        if(turnOn){
          window.A5AutoPlay?.startIdle?.(ui,refreshFree);
          r.msg='自由模式已开启并开始自动推进，可在悬浮框随时暂停/继续或调速。';
        }else{
          if(!window.A5AutoPlay?.config?.(c.e)?.enabled)window.A5AutoPlay?.stopIdle?.();
          else window.A5AutoPlay?.syncFloat?.();
        }
      }
      done(r,keep());
    });
    bind('[data-free-times]','oninput',x=>{
      const v=Math.floor(Number(x.value));
      if(Number.isSafeInteger(v)&&v>0){
        setup({times:v});
        const sum=body.querySelector('[data-free-fold="times"] summary span');
        if(sum)sum.textContent='每天 '+v+' 次'+(config(c.e).tireless?' · 不消耗':'');
      }
    });
    bind('[data-free-times]','onchange',x=>set({times:Math.floor(Number(x.value))>0?Math.floor(Number(x.value)):NaN}));
    bind('[data-free-times-preset]','onclick',x=>set({times:Number(x.dataset.freeTimesPreset)}));
    bind('[data-free-endless]','onchange',x=>set({times:x.checked?0:DEFAULT.times}));
    bind('[data-free-tireless]','onchange',x=>set({tireless:x.checked}));
    bind('[data-free-noguard]','onchange',x=>set({noGuard:x.checked}));
    bind('[data-free-baby]','onchange',x=>set({baby:x.checked}));
    bind('[data-free-way]','onchange',x=>set({ways:{[x.dataset.freeWay]:x.checked}}));
  }
  window.A5Free=Object.freeze({face,WAYS,KINDS,RACES,AGE_BANDS,GAMES,holdsSpouse,ties:()=>{const c=view();return c?ties(c.e,c.a):[];},config,setup,tick,tidy:()=>tidy(E()),available,summary,guests:()=>{const c=view();return c?guests(c):[];},rounds:(game,ids)=>{const c=view();return rounds(c,game,party(c,game,ids));},finish,render});
})();
