'use strict';
// A5.61 自由之夜：多人派对小游戏，以及只在沙盒运行的「主角自由模式」。
// 每个人都须满 18 岁、非在读中学生、自己愿意；随时可以说不。次数规则：每人每次 +1。文字含蓄，不写过程。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg}),LOG=30;
  const hash=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>0;};
  const WAYS={
    active:{name:'主动出击',note:'街上看对眼的人',lines:['{a}先开了口：「我喜欢你，今晚有空吗？」{b}愣了一下，笑着点了头。','{a}说得很直接，想要什么、不要什么，都讲在前面。{b}说：「我喜欢你这样。」','{b}问为什么是自己。{a}理了理头发：「因为我想。」这个理由已经够了。']},
    private:{name:'私下约',note:'认识的人',lines:['{a}发去一条消息：「想你了，过来吗？」{b}二十分钟后就到了楼下。','门一关，{a}先把手机调成静音。这一晚，只照自己想要的样子来。','{a}和{b}都没有问以后。灯暗下来，两个人都很清楚自己在做什么。']},
    anon:{name:'匿名约',note:'不问姓名',lines:['说好不问名字。{a}只记得对方手腕上的香水味，和一句很轻的「可以吗」。','房间里没有开灯。{a}说停就停，说继续才继续，陌生反而让人放松。','天亮前{a}先走了，留了张纸条：「很开心，不必找我。」']},
    scene:{name:'场景约',note:'当前街区',lines:['{s}的热闹散了，{a}和{b}还没走。眼神撞上第三次，谁也没再装作没看见。','在{s}的角落里，{a}笑着勾了勾手指。{b}跟着去了附近的小旅馆。','{s}的灯一盏盏灭了。{a}说：「再待一会儿？」{b}把外套递过来：「待多久都行。」']},
    group:{name:'多人约',note:'三到四人，人人同意',lines:['{a}先问了一圈：「都愿意吗？」每个人都点了头，这才拉上窗帘。','规矩是{a}定的：谁说停，所有人都停。然后一整晚，谁也没有喊停。','笑声、音乐、散落一地的外套。{a}靠在中间想，自由大概就是这个样子。']},
    swap:{name:'交换约',note:'两对伴侣，四人同意',lines:['四个人把话说开了才开始。{a}和伴侣碰了碰杯：「回家以后，还是我们。」','{a}看了伴侣一眼，得到一个安心的笑，才牵起另一只手。','第二天早上四个人一起吃了早饭，谁也没有躲开谁的眼睛。']}
  };
  const BOLD=new Set(['flirtatious','romantic','fiery','generous','narcissist']),SHY=new Set(['guarded','insecure','mama','honest']);
  const fill=(t,a,b,s='')=>t.replaceAll('{a}',a).replaceAll('{b}',b).replaceAll('{s}',s);
  const on=e=>Boolean(window.HouseholdRelations?.adults(e));
  const adult=p=>Boolean(window.PrivateHistory?.grown(p));
  const fits=(e,a,b)=>adult(a)&&adult(b)&&window.M3Experience.allowed(e,a,b)&&!b.needsParentConfirm&&b.privateDailyIntimacyPreference!==false&&a.privateDailyIntimacyPreference!==false&&
    window.RelationshipOrientation.mutual(a,b)&&!N().isNearDeath?.(b.id)&&!window.A5Trip?.away(b.id)&&!window.A5Memory?.block(b.id);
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
    const calm=r=>!r.forced&&!Object.values(r.m34InvitePrefs||{}).includes(false)&&!window.M3PartnerInvites?.spaceUntil?.(r,s.day);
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
  const PICKS=12,CAP=1000,DEFAULT={on:false,who:'',times:2,ways:Object.fromEntries(Object.keys(WAYS).map(k=>[k,true]))};
  function config(e=E()){
    const r=e.state.a5Free&&typeof e.state.a5Free==='object'?e.state.a5Free:{};
    return {on:r.on===true,who:typeof r.who==='string'?r.who:'',times:Number.isSafeInteger(r.times)&&r.times>=0?r.times:DEFAULT.times,tireless:r.tireless===true,baby:r.baby===true,
      ways:Object.fromEntries(Object.keys(WAYS).map(k=>[k,r.ways?.[k]!==false])),kinds:Object.fromEntries(Object.keys(KINDS).map(k=>[k,r.kinds?.[k]!==false])),
      picks:(Array.isArray(r.picks)?r.picks:[]).filter(x=>typeof x==='string').slice(0,PICKS),only:r.only===true,rest:[10,30,50].includes(r.rest)?r.rest:10,log:(Array.isArray(r.log)?r.log:[]).filter(x=>x&&typeof x.text==='string').slice(0,LOG),
      totals:Object.fromEntries(Object.keys(WAYS).map(k=>[k,Number.isSafeInteger(r.totals?.[k])&&r.totals[k]>0?r.totals[k]:0])),stop:typeof r.stop==='string'?r.stop:'',ticks:typeof r.ticks==='string'?r.ticks:''};
  }
  function setup(patch){
    const e=E(),a=N().actor();if(!e.isSandbox())return fail('主角自由模式只在沙盒里使用。');
    if(!a||!N().selectedId()||!adult(a)||!on(e))return fail('选一位满 18 岁的主角，并开启成人剧情。');
    const c=config(e),next={...c,...patch,ways:{...c.ways,...patch.ways},kinds:{...c.kinds,...patch.kinds}};next.picks=[...new Set(next.picks)].slice(0,PICKS);
    if(next.on&&!Object.values(next.ways).some(Boolean))return fail('至少留一种方式。');
    if(next.on&&!next.ways.anon&&!Object.values(next.kinds).some(Boolean))return fail('至少勾选一类对象。');
    if(next.on&&next.only&&!next.picks.length)return fail('先指定人物，再选「只约指定的人」。');
    if(!Number.isSafeInteger(next.times)||next.times<0)return fail('次数请填正整数，或勾选不限次数。');
    if(patch.on)next.who=a.id;next.stop='';
    return window.M3VenueInvites.saveAction(e,()=>{e.state.a5Free=next;return {ok:true,msg:next.on?'自由模式开着，推进时段时自动进行。':'自由模式已关闭。'};});
  }
  // 给一种方式找到人；返回要记录的组合（每组内每人 +1）。
  function find(e,a,way,key,rows,c){
    const first=p=>c.picks.includes(p.id)?0:1,open2=(t,free=false)=>t.ok&&(free||c.kinds[t.kind])&&(!c.only||c.picks.includes(t.p.id)),day=e.state.day;
    const pick=(rows,n)=>{const out=[];for(const p of rows.map(t=>t.p).filter(p=>fits(e,a,p)&&yes(p,day,way)).sort((x,y)=>first(x)-first(y)||hash(key+x.id)-hash(key+y.id))){if(!out.every(q=>window.M3Experience.allowed(e,p,q)))continue;if(hurt(e,[a,p])){c.sick=true;continue;}out.push(p);if(out.length===n)break;}return out;};
    if(way==='group'){const got=pick(rows.filter(t=>open2(t)),2+hash(key)%2);return got.length>1?{sets:[[a,...got]],who:got}:null;}
    if(way==='swap'){
      const mine=pairsOf(e).find(r=>[r.male.id,r.female.id].includes(a.id)),b=mine&&(mine.male.id===a.id?mine.female:mine.male);
      const tie=b&&rows.find(t=>t.p.id===b.id);if(!tie||!open2(tie))return null;
      if(!b||!open(a)||!open(b)||!adult(b))return null;
      for(const r of pairsOf(e)){
        if(r===mine||c.only&&![r.male,r.female].some(p=>c.picks.includes(p.id)))continue;for(const [x,y] of [[r.male,r.female],[r.female,r.male]])
          if([x,y].every(p=>adult(p)&&open(p)&&yes(p,day,way))&&yes(b,day,way)&&fits(e,a,x)&&fits(e,b,y))return {sets:[[a,x],[b,y]],who:[x,y,b]};
      }
      return null;
    }
    const here=way==='scene'?new Set(street(e,e.state.currentScene).map(p=>p.id)):null;
    const got=pick(rows.filter(t=>way==='anon'?open2(t,true)&&['friend','street'].includes(t.kind)&&t.p.anonymousPreference!==false:open2(t)&&(way==='private'?t.kind!=='street':way==='scene'?here.has(t.p.id):true)),1);
    return got.length?{sets:[[a,...got]],who:got}:null;
  }
  function act(e,a,way,key,rows,c){
    const hit=find(e,a,way,key,rows,c);if(!hit)return {ok:false,none:true};
    const people=uniq(hit.sets.flat()),sick=hurt(e,people);if(sick)return {ok:false,stop:'有人健康度过低，先休息'};
    const q=c.tireless?{costs:[],reason:''}:quote(hit.sets[0],a);if(q.reason||!c.tireless&&N().getEnergy(a.id)-q.costs.reduce((n,c)=>n+c.cost,0)<c.rest)return {ok:false,stop:'主角精力到了保留线（'+c.rest+'），先休息'};
    const body=c.tireless?people.map(p=>{const x=N().profile(p.id);return x&&[x,x.health174===undefined?undefined:structuredClone(x.health174)];}).filter(Boolean):[];
    // 接受怀孕时不用安全措施；身体状况不允许的话，这次照常按安全的来。
    const bare=c.baby&&hit.sets.some(set=>set.includes(a)&&set.some(p=>p.gender!==a.gender))&&!window.M386ExperienceDetails?.healthBlock?.(e,people,{force:true,confirmLow:true});
    const risky=bare?chance(e,a,hit.sets):[];
    for(const set of hit.sets)if(!settle(e,a,set,rows,way,bare&&set.includes(a)?true:undefined))return {ok:false,stop:'这次没有记录成功'};
    window.PrivateHistory.chargeEnergy(q);for(const [x,old] of body)if(old===undefined)delete x.health174;else x.health174=old;
    const born=risky.length?conceive(e,risky[hash(key+':baby')%risky.length],way==='anon'):'';
    const names=way==='anon'?'匿名者':hit.who.map(p=>p.name).join('、'),lines=WAYS[way].lines;
    return {ok:true,text:fill(lines[hash(key)%lines.length],a.name,names,window.GAME_CONFIG.SCENES[e.state.currentScene]?.shortName||'街角')+born,born,names,kind:way==='anon'?'匿名者':hit.sets.length===1&&hit.who.length===1?KINDS[rows.find(t=>t.p.id===hit.who[0].id).kind]:WAYS[way].name,count:people.length};
  }
  // 每次推进时段前调用。每个时段只结算一次，读档或重复调用不会多记。
  function tick(e=E()){
    if(!e.isSandbox()||!on(e))return 0;const c=config(e),s=e.state,stamp=s.day+':'+s.period;
    if(!c.on||c.ticks===stamp)return 0;
    const a=N().lookup(c.who);if(!a||!adult(a)||N().actor()?.id!==c.who||!N().selectedId())return 0;
    const k=s.period,n=Math.min(CAP,c.times?Math.floor((k+1)*c.times/3)-Math.floor(k*c.times/3):CAP),ways=Object.keys(WAYS).filter(w=>c.ways[w]),log=[...c.log],totals={...c.totals},rows=ties(e,a);
    let done=0,stop=window.A5Trip?.block(a.id)||'';
    for(let i=0;i<n&&!stop;i++){
      const from=hash('way:'+stamp+':'+i+':'+a.id)%ways.length;let hit=null;
      for(let j=0;j<ways.length&&!hit&&!stop;j++){const w=ways[(from+j)%ways.length],r=act(e,a,w,stamp+':'+i+':'+w,rows,c);if(r.ok){hit=r;if(r.born)e.emit?.('toast',{type:'jade',text:r.born});totals[w]++;log.unshift({day:s.day,period:k,way:w,text:r.text,names:r.names,kind:r.kind});}else if(r.stop)stop=r.stop;}
      if(hit)done++;else if(!stop)stop=c.sick?'健康度不够了，先休息或去诊所':'没有合适又愿意的人，换个时段再看';
    }
    s.a5Free={on:true,who:c.who,times:c.times,ways:c.ways,kinds:c.kinds,picks:c.picks,only:c.only,rest:c.rest,tireless:c.tireless,baby:c.baby,log:log.slice(0,LOG),totals,stop,ticks:stamp};
    if(done)e.emit?.('toast',{type:'info',text:a.name+'的自由之夜：这个时段 '+done+' 次。'});
    return done;
  }

  // 自由模式开着又没勾「夫妻」：主角这段婚姻不做任何自动恩爱，包括每天的自动结算。
  function holdsSpouse(e,m){if(!e?.state?.a5Free?.on||!e.isSandbox())return false;const c=config(e);return c.on&&!c.kinds.spouse&&[m?.male?.id,m?.female?.id].includes(c.who);}

  /* ---------- 派对小游戏 ---------- */
  const GAMES={
    bottle:{name:'转瓶子',need:1,note:'瓶口指向谁，谁接招。看反应选分寸',picks:{bold:'大胆一点',soft:'温柔一点',skip:'换个玩笑'},
      beats:[['瓶口停在{x}面前。{x}舔了舔嘴唇，坐直了身子。','bold'],['瓶口指着{x}。{x}的脸一下红了，手指绞着衣角。','soft'],['轮到{x}。{x}摆摆手：「让我先喘口气。」','skip'],['{x}主动按住瓶子：「就等这一下呢。」','bold'],['{x}没说话，往你这边挪了一点点。','soft'],['{x}打了个哈欠，又笑着道歉。','skip']]},
    wish:{name:'匿名心愿条',need:2,note:'念出一张没署名的纸条，猜猜是谁写的',picks:null},
    dance:{name:'交换舞伴',need:3,note:'每支歌换一次人，读懂眼神再伸手',picks:{near:'靠近，贴着跳',lead:'牵手，转一圈',wait:'退半步，等TA来'},
      beats:[['慢歌响起，{x}的目光一直没从你身上移开。','near'],['快歌，{x}已经踩着拍子晃起来了。','lead'],['{x}看了你一眼又低下头，像是在犹豫。','wait'],['{x}把手搭上你的肩，等着你下一步。','near'],['{x}笑着朝你伸出手，掌心向上。','lead'],['{x}靠在墙边喝水，朝你点了点头。','wait']]}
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
  function render(body,ui,note='',st={}){
    const c=view(),esc=ui.escapeAttr,s=E().state;if(!c){body.innerHTML='<p>'+gate(c)+'</p>';return;}
    const f=config(c.e),box=c.e.isSandbox(),no=gate(c),rows=ties(c.e,c.a),kindOf=new Map(rows.map(t=>[t.p.id,t.kind])),every=guests(c),seen=[...new Set(every.map(p=>kindOf.get(p.id)))],show=seen.includes(st.show)?st.show:'',all=show?every.filter(p=>kindOf.get(p.id)===show):every,pages=Math.max(1,Math.ceil(all.length/6)),page=Math.min(st.page||0,pages-1),ids=(st.ids||[]).filter(id=>every.some(p=>p.id===id));
    const fit=rows.filter(t=>t.ok&&fits(c.e,c.a,t.p)),near=fit.filter(t=>t.kind!=='street'||f.picks.includes(t.p.id)),pp=Math.max(1,Math.ceil(near.length/6)),pk=Math.min(st.pk||0,pp-1),num=k=>fit.filter(t=>t.kind===k).length;
    const list=st.game&&!no?party(c,st.game,ids):null,rs=Array.isArray(list)?rounds(c,st.game,list):null,n=st.picks?.length||0,over=rs&&n===3,hits=over?st.picks.filter((k,i)=>k===rs[i].best).length:0;
    const auto=!box?'':'<details class="a5-free-auto" '+(f.on||st.auto?'open':'')+'><summary>主角自由模式 · '+(f.on?'开着':'关着')+'</summary><p class="item-desc">只在沙盒运行。推进时段时，'+esc(c.a.name)+'会按自己的意愿赴约，每人每次经历 +1，消耗精力和健康。对方不愿意就换人，现有的关系不会因此结束。</p>'+
      '<label class="n2-label">每天次数（可填任意数字）<input type="number" inputmode="numeric" min="1" step="1" data-free-times value="'+(f.times||'')+'" placeholder="不限" '+(f.times?'':'disabled')+'></label><label class="county-opt"><input type="checkbox" data-free-endless '+(f.times?'':'checked')+'> 不限次数<small>一直进行，到精力或健康不够才停</small></label><label class="county-opt"><input type="checkbox" data-free-tireless '+(f.tireless?'checked':'')+'> 不消耗精力和健康<small>想要很多次时打开；每个时段最多结算 '+CAP+' 次，免得卡住</small></label><label class="n2-label">精力保留<select data-free-rest>'+[10,30,50].map(x=>'<option value="'+x+'" '+(x===f.rest?'selected':'')+'>低于 '+x+' 就休息</option>').join('')+'</select></label>'+
      '<h4>对象类型（可多选）</h4><div class="a5-free-ways">'+Object.entries(KINDS).map(([k,v])=>'<label class="county-opt"><input type="checkbox" data-free-kind="'+k+'" '+(f.kinds[k]?'checked':'')+'> '+v+'<small>现在 '+num(k)+' 位合适</small></label>').join('')+
      '<label class="county-opt"><input type="checkbox" data-free-way="anon" '+(f.ways.anon?'checked':'')+'> 匿名者<small>不问姓名 · 共 '+f.totals.anon+' 次</small></label></div><p class="item-desc">没勾的类型不会自动发生。不勾「夫妻」，这段婚姻的每日自动恩爱也会停下。和第三者见面仍会按原规则降低夫妻恩爱值。</p>'+
      '<h4>指定人物（可多选，最多 '+PICKS+' 位）</h4><div class="a5-free-guests">'+(near.slice(pk*6,pk*6+6).map(t=>'<label class="county-opt"><input type="checkbox" data-free-pick="'+esc(t.p.id)+'" '+(f.picks.includes(t.p.id)?'checked':'')+'> '+esc(t.p.name)+'<small>'+KINDS[t.kind]+'</small></label>').join('')||'<p class="item-desc">暂时没有合适的熟人。</p>')+'</div>'+
      (pp>1?'<div class="a5-free-page"><button type="button" class="btn-subtle" data-free-pp="'+(pk-1)+'" '+(pk?'':'disabled')+'>上一页</button><span>'+(pk+1)+' / '+pp+'</span><button type="button" class="btn-subtle" data-free-pp="'+(pk+1)+'" '+(pk<pp-1?'':'disabled')+'>下一页</button></div>':'')+
      '<label class="county-opt"><input type="checkbox" data-free-only '+(f.only?'checked':'')+'> 只约指定的人<small>不勾则优先约他们，已指定 '+f.picks.length+' 位</small></label>'+
      '<h4>怀孕</h4><label class="county-opt"><input type="checkbox" data-free-baby '+(f.baby?'checked':'')+'> 主动接受怀孕<small>'+(N().protected(c.a.id)?'主角现在有避孕或绝育，不会怀孕':'默认不会怀孕。勾选后每次都不用安全措施，约 20% 可能怀孕；对方也要愿意生育')+'</small></label>'+
      '<h4>方式（可多选）</h4><div class="a5-free-ways">'+
      Object.entries(WAYS).filter(([k])=>k!=='anon').map(([k,w])=>'<label class="county-opt"><input type="checkbox" data-free-way="'+k+'" '+(f.ways[k]?'checked':'')+'> '+w.name+'<small>'+w.note+' · 共 '+f.totals[k]+' 次</small></label>').join('')+'</div>'+
      '<button type="button" class="btn-primary" data-free-on>'+(f.on?'关闭自由模式':'开启自由模式')+'</button>'+(f.on&&f.who!==c.a.id?'<p class="item-desc">现在为另一位主角开着；切换回那位主角才会继续。</p>':'')+(f.stop?'<p class="item-desc">上个时段：'+esc(f.stop)+'。</p>':'')+
      (f.log.length?'<h4>最近经历</h4><ul class="a5-free-log">'+f.log.slice(0,6).map(r=>'<li><small>第 '+r.day+' 天 · '+(WAYS[r.way]?.name||'')+' · '+esc(r.kind&&r.kind!==WAYS[r.way]?.name&&r.kind!==r.names?r.kind+' · ':'')+esc(r.names||'')+'</small>'+esc(r.text)+'</li>').join('')+'</ul>':'')+'</details>';
    const play=no?'<p class="item-desc">'+esc(no)+'</p>':rs?(over?
        '<p class="a5-tg-line">'+(hits>=2?'气氛正好，没有人想先走。':'今晚聊得不错，不过也就到这儿了。')+'</p><p class="item-desc">读懂了 '+hits+' / 3 次</p><div class="a5-tg-list">'+(hits>=2?'<button type="button" data-party-end="stay"><strong>问问大家，愿不愿意留下</strong><small>愿意的留下，每人 +1</small></button>':'')+'<button type="button" data-party-end="home"><strong>道晚安</strong><small>不计次数</small></button></div>':
        '<p class="item-desc">'+GAMES[st.game].name+' · 第 '+(n+1)+' / 3 回合</p><p class="a5-tg-line">'+esc(rs[n].text)+'</p><div class="a5-tg-list">'+Object.entries(rs[n].picks).map(([k,v])=>'<button type="button" data-party-pick="'+k+'"><strong>'+v+'</strong></button>').join('')+'</div>'):
      '<p class="item-desc">先选客人（最多 5 位），再选游戏。每天一场。</p>'+(seen.length>1?'<label class="n2-label">对象类型<select data-party-show><option value="">全部</option>'+seen.map(k=>'<option value="'+k+'" '+(k===show?'selected':'')+'>'+KINDS[k]+'</option>').join('')+'</select></label>':'')+'<div class="a5-free-guests">'+(all.slice(page*6,page*6+6).map(p=>'<label class="county-opt"><input type="checkbox" data-party-guest="'+esc(p.id)+'" '+(ids.includes(p.id)?'checked':'')+'> '+esc(p.name)+'<small>'+KINDS[kindOf.get(p.id)]+' · '+kindName[kind(p)]+' · 熟悉度 '+N().rapport(p.id)+'</small></label>').join('')||'<p class="item-desc">还没有合适又愿意来的熟人，先去街上认识几位吧。</p>')+'</div>'+
      (pages>1?'<div class="a5-free-page"><button type="button" class="btn-subtle" data-party-page="'+(page-1)+'" '+(page?'':'disabled')+'>上一页</button><span>'+(page+1)+' / '+pages+'</span><button type="button" class="btn-subtle" data-party-page="'+(page+1)+'" '+(page<pages-1?'':'disabled')+'>下一页</button></div>':'')+
      '<div class="a5-tg-list">'+Object.entries(GAMES).map(([k,g])=>'<button type="button" data-party-game="'+k+'" '+(ids.length<g.need||ids.length>5?'disabled':'')+'><strong>'+g.name+'</strong><small>'+(ids.length<g.need?'至少 '+g.need+' 位客人':g.note)+'</small></button>').join('')+'</div>';
    body.innerHTML='<section class="a5-free"><p role="status" data-free-msg>'+esc(note)+'</p><h3>派对小游戏</h3>'+play+'<p class="item-desc">办过 '+c.r.total+' 场，一起留下 '+c.r.stays+' 次。每个人都满 18 岁，都是自己愿意来的。</p>'+auto+'</section>';
    const live=()=>{const v=view();return body.isConnected&&v&&E().state===s&&v.day===c.day&&v.a.id===c.a.id;};
    const bind=(q,ev,fn)=>{for(const x of body.querySelectorAll(q))x[ev]=()=>{if(live())fn(x);};};
    const done=(r,next={})=>{if(r.ok)ui.renderAll();render(body,ui,r.msg,next);};
    bind('[data-party-guest]','onchange',x=>render(body,ui,'',{page,show,ids:x.checked?[...ids,x.dataset.partyGuest]:ids.filter(id=>id!==x.dataset.partyGuest)}));
    bind('[data-party-page]','onclick',x=>render(body,ui,'',{ids,show,page:+x.dataset.partyPage}));
    bind('[data-party-show]','onchange',x=>render(body,ui,'',{ids,show:x.value}));
    bind('[data-free-kind]','onchange',x=>done(setup({kinds:{[x.dataset.freeKind]:x.checked}}),{auto:true,pk}));
    bind('[data-free-pick]','onchange',x=>done(!x.checked||f.picks.length<PICKS?setup({picks:x.checked?[...f.picks,x.dataset.freePick]:f.picks.filter(id=>id!==x.dataset.freePick)}):fail('最多指定 '+PICKS+' 位。'),{auto:true,pk}));
    bind('[data-free-only]','onchange',x=>done(setup({only:x.checked}),{auto:true,pk}));
    bind('[data-free-rest]','onchange',x=>done(setup({rest:Number(x.value)}),{auto:true,pk}));
    bind('[data-free-pp]','onclick',x=>render(body,ui,'',{auto:true,pk:+x.dataset.freePp}));
    bind('[data-party-game]','onclick',x=>{const r=party(c,x.dataset.partyGame,ids);if(typeof r==='string')return render(body,ui,r,{ids,page});render(body,ui,'',{ids,game:x.dataset.partyGame,picks:[]});});
    bind('[data-party-pick]','onclick',x=>render(body,ui,x.dataset.partyPick===rs[n].best?'说到了心坎上，大家靠得更近了。':'有点冷场，不过很快又笑开了。',{...st,ids,picks:[...st.picks,x.dataset.partyPick]}));
    bind('[data-party-end]','onclick',x=>done(finish(st.game,ids,st.picks,x.dataset.partyEnd==='stay')));
    bind('[data-free-on]','onclick',()=>done(setup({on:!(f.on&&f.who===c.a.id)}),{auto:true}));
    bind('[data-free-times]','onchange',x=>done(setup({times:Number(x.value)>0?Number(x.value):NaN}),{auto:true}));
    bind('[data-free-endless]','onchange',x=>done(setup({times:x.checked?0:DEFAULT.times}),{auto:true}));
    bind('[data-free-tireless]','onchange',x=>done(setup({tireless:x.checked}),{auto:true}));
    bind('[data-free-baby]','onchange',x=>done(setup({baby:x.checked}),{auto:true}));
    bind('[data-free-way]','onchange',x=>done(setup({ways:{[x.dataset.freeWay]:x.checked}}),{auto:true}));
  }
  window.A5Free=Object.freeze({WAYS,KINDS,GAMES,holdsSpouse,ties:()=>{const c=view();return c?ties(c.e,c.a):[];},config,setup,tick,available,summary,guests:()=>{const c=view();return c?guests(c):[];},rounds:(game,ids)=>{const c=view();return rounds(c,game,party(c,game,ids));},finish,render});
})();
