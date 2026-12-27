'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const choices=Object.freeze({
    boundaries:{label:'边界与期待',desc:'各说一件希望对方理解的事。双方完成后各加 3 点信任，不记亲密次数。'},
    reconcile:{label:'信任复谈',desc:'聊聊猜疑、外界传言或误会，把下一次怎样求证说清楚。信任各加 2，契合度加 3，不主动揭露任何私事。'},
    outing:{label:'只约会，不安排亲密',desc:'散步、回访旧地点或把一顿晚饭慢慢吃完。不会记亲密次数，不扣费。'},
    closeness:{label:'自愿亲密',desc:'双方本人逐次确认并消耗精力，完成后各记一次。不判定怀孕、不扣款。'},
    body:{label:'身体值专属邀约',desc:'由发起人的身体值解锁。双方本人确认后才会完成并结算精力；不判定怀孕。'},
    values:{label:'我们怎么相处',desc:'选择一个关系议题，请伴侣一起确认。只写入两人的约定，不改数值、不曝光旧事、不代替任何人同意。'},
    checkin:{label:'说说那天的感受',desc:'回想彼此舒服和不舒服的地方。完成后双方信任各 +2；夫妻满意度 +3，交往伴侣好感度 +3。'},
    space:{label:'给彼此两天空间',desc:'双方确认后，暂停夫妻恩爱、伴侣私密档案中的亲密确认和本页邀约，到第 3 天恢复。仍可谈心，不扣关系数值。'}
  });
  const themes=Object.freeze({
    quiet:{label:'安静相伴',reward:'双方信任各 +2',line:'两人关掉手机，留出一段不必赶时间的晚上。'},
    rhythm:{label:'换个节奏',reward:'契合度 +3',line:'两人把平日的安排换了个顺序，发现彼此都喜欢更从容一点。'},
    date:{label:'把今晚留给彼此',reward:'满意度或好感 +3',line:'晚餐后谁也没急着收桌，两人又坐了一会儿。'}
  });
  const outings=Object.freeze({
    walk:{label:'河边关机散步',line:'走到第一盏桥灯下，两个人才聊起这周一直没来得及说的事。',axis:'trust'},
    revisit:{label:'重走第一次见面的路',line:'回到第一次见面的地方，才发现两人记住的是完全不同的细节。',axis:'compatibility'},
    supper:{label:'晚饭不赶场',line:'最后一口汤喝完，谁也没催下一场，就坐着听外面的雨。',axis:'bond'}
  });
  const declineNotes=Object.freeze({rest:'我今天想休息',timing:'这次时间不合适',boundary:'我希望先聊清楚边界'});
  const outingQuote=(c,key)=>{
    const item=Object.hasOwn(outings,key)?outings[key]:null,r=c.pair.m352LastOuting;
    if(!item)return {text:'请选择一个约会主题。'};
    if(r?.key===c.pairKey&&validDay(r.day,c.day)&&c.day-r.day<7)return {text:'仍可约会；第 '+(r.day+7)+' 天起可再获得约会加成。'};
    return {eligible:true,text:'完成后 '+(item.axis==='trust'?'双方信任各最多 +2':item.axis==='compatibility'?'契合度最多 +3':(c.married?'满意度':'好感度')+'最多 +3')+'。每对伴侣 7 天最多领一次约会加成。'};
  };
  const bodyPlans=Object.freeze({
    unwind:{label:'约会后一起放松',min:600,energy:0,line:'两人把闹钟关掉，喝完热茶才各自回去。'},
    pace:{label:'聊聊亲密偏好',min:700,energy:2,line:'两人各说了一件喜欢的事，也约好不舒服时可以随时停下。'},
    evening:{label:'留给彼此的夜晚',min:750,energy:8,intimate:true,line:'两人把今晚留给彼此，约好谁想停都可以直说。'},
    quietNight:{label:'安静相伴',min:825,energy:11,intimate:true,line:'两人选了不受打扰的地方，按都舒服的节奏度过了这一晚。'},
    keepsake:{label:'纪念日小约会',min:900,energy:6,memory:true,line:'散场后，两人把当天的车票夹进相册。'}
  });
  const bodyOption=key=>Object.hasOwn(bodyPlans,key)?bodyPlans[key]:null;
  const intimate=(kind,key)=>kind==='closeness'||(kind==='body'&&bodyOption(key)?.intimate===true);
  const memories=c=>(Array.isArray(c.pair.m331Memories)?c.pair.m331Memories:[]).filter(row=>
    row?.pairKey===c.pairKey&&validDay(row.day,c.day)).slice(0,3);
  function bodyQuote(c,key,from=c.own.id,sending=true){
    const plan=bodyOption(key);
    if(!plan)return {block:'请选择一项相处安排。',text:''};
    const points=window.M3Body.score(from);
    const recentMemory=plan.memory&&memories(c).find(row=>c.day-row.day<7);
    const cost=[c.own,c.other].map(p=>({id:p.id,name:p.name,cost:N().energyCost(p.id,plan.energy,{bodyActivity:'intimacy'}).cost}));
    const low=cost.find(row=>row.cost>0&&N().getEnergy(row.id)<=row.cost);
    const block=c.reasons.body||(plan.intimate?c.reasons.closeness:sending&&c.entry?.day===c.day?'普通邀约当天已寄过。':'')||
      (points<plan.min?'发起者身体值 '+points+'，需达到 '+plan.min+'。':'')||
      (recentMemory?'这段纪念回忆第 '+(recentMemory.day+7)+' 天可再安排。':'')||
      (low?low.name+'的精力不足，完成后须至少保留 1 点精力。':'');
    const text=(plan.energy?cost.map(x=>x.name+' −'+x.cost+' 精力').join(' · '):'不耗精力')+
      '。'+(plan.intimate?'本次完成记一次，可重新发起。':'不计亲密次数。')+(plan.memory?'完成后留一条双方可见的回忆。':'');
    return {plan,cost,block,text};
  }
  const values=Object.freeze({
    honesty:{label:'遇到传言先问本人',line:'听见传言先问彼此，不把猜测当作事实。'},
    privacy:{label:'隐私先征求本人同意',line:'别人的私事要得到本人许可再分享。'},
    promises:{label:'改变关系前先谈清楚',line:'想改变原有关系约定，先说清楚；任何人仍可不同意。'}
  });
  const validDay=(day,today)=>Number.isSafeInteger(day)&&day>0&&day<=today;
  const spaceUntil=(pair,day)=>validDay(day,day)&&Number.isSafeInteger(pair?.m317SpaceUntil)&&pair.m317SpaceUntil>day?pair.m317SpaceUntil:0;
  const countWindow=(pair,day)=>[...new Set((Array.isArray(pair.m318SessionDays)?pair.m318SessionDays:[]).filter(d=>validDay(d,day)&&day-d<7))];
  const rewardsWithin=(pair,day)=>Object.entries(themes).flatMap(([key])=>{
    const at=pair.m318ThemeDays?.[key];
    return validDay(at,day)&&day-at<7?[{key,at}]:[];
  });
  function quote(c,key){
    const t=Object.hasOwn(themes,key)?themes[key]:null;
    if(!t)return {text:'只记录亲密经历，不增加关系值。'};
    const used=rewardsWithin(c.pair,c.day),own=used.find(x=>x.key===key);
    if(own)return {text:'该主题第 '+(own.at+7)+' 天恢复加成；现在仍可安排。'};
    if(used.length>=2)return {text:'近 7 天已领两项主题加成，第 '+(Math.min(...used.map(x=>x.at))+7)+' 天可再领；现在仍可安排。'};
    return {eligible:true,text:'完成后最多 '+(key==='date'?(c.married?'满意度':'好感度')+' +3':t.reward)+'。'};
  }
  const outcomes=Object.freeze({done:'已完成',declined:'已谢绝',withdrawn:'已撤回',expired:'已过期',countered:'已提出替代邀约'});
  const followupKind=kind=>kind==='checkin'||kind==='space';
  const fail=msg=>({ok:false,msg});
  const score=(v,fallback=60)=>Number.isFinite(v)?Math.max(0,Math.min(100,v)):fallback;
  const personOk=p=>p?.age>=18&&N().playable(p);
  function viewAs(id){
    const e=E(),me=id===undefined?N().actor():N().lookup(id);
    if(!personOk(me)||!window.CountyChronicle.data(e.state).adults)return null;
    const match=p=>p&&[p.male,p.female].every(personOk)&&p.male.id!==p.female.id&&[p.male.id,p.female.id].includes(me.id);
    const married=(e.state.marriages||[]).find(p=>match(p)&&!e.isMarriageArchived(p));
    const pair=married||(e.state.dating||[]).find(match);
    if(!pair)return null;
    const [a,b]=[pair.male,pair.female], own=a.id===me.id?a:b, other=a.id===me.id?b:a, day=e.state.day;
    const member=id=>id===a.id||id===b.id;
    const prefs=pair.m34InvitePrefs||{},paused=p=>Object.hasOwn(prefs,p.id)&&prefs[p.id]===false;
    const row=pair.m34PartnerInvite;
    const valid=r=>Boolean(r&&Object.hasOwn(choices,r.kind)&&member(r.from)&&member(r.to)&&r.from!==r.to&&Number.isSafeInteger(r.day)&&r.day>0&&r.day<=day);
    const entry=valid(row)?row:null;
    const sourceDay=pair.m34LastIntimacyDay;
    const followupWindow=Number.isSafeInteger(sourceDay)&&sourceDay>0&&day>sourceDay&&day<=sourceDay+3&&pair.m317FollowupDone!==sourceDay;
    const baseDay=entry?.day??day;
    const deferred=entry?.deferredOn===baseDay||entry?.deferredOn===baseDay+1;
    const normalDeadline=deferred?entry.deferredOn+1:baseDay+1;
    const followupDeadline=followupKind(entry?.kind)&&Number.isSafeInteger(entry?.sourceDay)?entry.sourceDay+3:Infinity;
    const deadline=Math.min(normalDeadline,followupDeadline);
    const canDefer=Boolean(!deferred&&day<followupDeadline);
    const waiting=Boolean(entry?.status==='waiting'&&day<=deadline);
    const notYet=waiting&&deferred&&day<deadline;
    const snapshots=(Array.isArray(pair.m34InviteHistory)?pair.m34InviteHistory:[]).filter(r=>valid(r)&&Object.hasOwn(outcomes,r.status)).slice(0,5);
    const common=pair.forced||[a,b].some(p=>p.countyHouseholdPressure)?'有一方处于压力中，本次不能安排伴侣互动。':
      window.FamilyLife.related(e,a.id,b.id)?'亲缘关系不能安排此类邀约。':'';
    const talk=common||([a,b].some(p=>p.privateDailyTalkPreference===false||p.n2TalkPreference===false)?'有一方目前不愿谈心。':'');
    const spaceDays=spaceUntil(pair,day)>0?pair.m317SpaceUntil-day:0;
    const interrupted=[a,b].some(p=>N().isNearDeath(p.id))?'有人目前身体不适，不能安排亲密。':'';
    const intimacy=common||interrupted||(spaceDays?'双方约定暂缓亲密邀约，第 '+pair.m317SpaceUntil+' 天恢复。':'')||([a,b].some(p=>paused(p)||p.privateDailyIntimacyPreference===false)||
      (married&&['male','female'].some(role=>pair.spouseIntimacyPrefs?.[role]==='no'))?'有一方暂停了亲密或明确不同意。':'');
    const pairKey=JSON.stringify([a.id,b.id].sort());
    const hasBoundary=pair.m35BoundariesAgreement===pairKey||snapshots.some(r=>r.status==='done'&&r.kind==='boundaries');
    const crisis=married&&window.MarriageReconciliation?.pending(e,pair)?'先处理仍未结束的婚姻危机。':'';
    const reopen=talk||crisis||(score(a.trust)>65&&score(b.trust)>65&&!hasBoundary?'先完成一次边界谈心；信任偏低时也可直接发起复谈。':'');
    const followup=talk||crisis||(!followupWindow?'只有完成自愿亲密后的 3 天内可回访，且每次只能落实一项。':'');
    const staleFollowup=followupKind(entry?.kind)&&entry?.sourceDay!==sourceDay;
    return {e,own,other,pair,pairKey,hasBoundary,married:Boolean(married),day,entry,waiting,deferred,canDefer,deadline,notYet,paused:paused(own),
      sourceDay,followupWindow,staleFollowup,spaceDays,recentDays:countWindow(pair,day),
      reasons:{boundaries:talk,reconcile:reopen,outing:talk||crisis,closeness:intimacy,body:talk||crisis,values:talk||crisis,checkin:followup,space:followup},history:snapshots};
  }
  const view=()=>viewAs();
  const act=(action,kind,option='',signalKey='')=>actAs(view(),action,kind,option,signalKey);
  const signalOptions=Object.freeze(Object.fromEntries([
    ['boundaries',{kind:'boundaries',option:'',label:choices.boundaries.label}],
    ['reconcile',{kind:'reconcile',option:'',label:choices.reconcile.label}],
    ...Object.entries(outings).map(([option,item])=>['outing-'+option,{kind:'outing',option,label:item.label}]),
    ['closeness',{kind:'closeness',option:'',label:'自愿亲密 · 日常相伴'}],
    ...Object.entries(themes).map(([option,item])=>['closeness-'+option,{kind:'closeness',option,label:'自愿亲密 · '+item.label}])
  ].map(([key,item])=>[key,Object.freeze(item)])));
  function sendBlock(c,kind,option=''){
    if(c.waiting)return '已有待答复的邀约。';
    if(c.entry?.day===c.day&&!intimate(kind,option))return '今天已经发过邀约，普通邀约第 '+(c.day+1)+' 天可再发。';
    if(c.reasons[kind])return c.reasons[kind];
    if(kind==='closeness')return window.PrivateHistory.energyQuote([c.own,c.other]).reason||'';
    if(kind==='body')return bodyQuote(c,option).block||'';
    return '';
  }
  const signalChoices=c=>Object.entries(signalOptions).map(([key,item])=>({...item,key,block:sendBlock(c,item.kind,item.option)||(item.kind==='closeness'?c.reasons.body:'')}));

  function closeEntry(c,status){
    c.entry.status=status;
    if(c.hasBoundary||(status==='done'&&c.entry.kind==='boundaries'))c.pair.m35BoundariesAgreement=c.pairKey;
    c.pair.m34InviteHistory=[{...c.entry},...c.history].slice(0,5);
  }
  function actAs(c,action,kind,option='',signalKey='',persist=true){
    if(!c)return fail('须开启成人剧情，并使用现任成年伴侣之一的本人身份。');
    const run=()=>runAct(c,action,kind,option,signalKey);
    return persist?window.M3VenueInvites.saveAction(c.e,run):run();
  }
  function runAct(c,action,kind,option,signalKey){
    const {pair,entry,day,own,other}=c;
    if(action==='pause'||action==='resume'){
      pair.m34InvitePrefs={...pair.m34InvitePrefs,[own.id]:action==='resume'};
      if(action==='pause'&&c.waiting&&intimate(entry.kind,entry.option))closeEntry(c,entry.from===own.id?'withdrawn':'declined');
      return {ok:true,msg:action==='pause'?'已暂停本人的自愿亲密邀约。未改变其他关系或数值。':'已恢复接收亲密邀约，仍须逐次以本人身份确认。'};
    }
    if(action==='send'){
      if(signalKey&&(window.M3HeartCards?.activeSignal(c)!==signalKey||
        !Object.values(signalOptions).some(item=>item.kind===kind&&item.option===option)))return fail('没有可用的双人暗号或所选方式无效。');
      if(signalKey&&kind==='closeness'&&c.reasons.body)return fail(c.reasons.body);
      if(!Object.hasOwn(choices,kind))return fail('请选择一个有效的邀约主题。');
      if(kind==='outing'&&!Object.hasOwn(outings,option))return fail('请选择有效的约会主题。');
      if(kind==='values'&&!Object.hasOwn(values,option))return fail('请选择要谈的关系议题。');
      if(kind==='closeness'&&option&&!Object.hasOwn(themes,option))return fail('请选择有效的相处主题。');
      const block=sendBlock(c,kind,option);
      if(block)return fail(block);
      if(entry?.status==='waiting')closeEntry(c,'expired');
      pair.m34PartnerInvite={kind,from:own.id,to:other.id,day,status:'waiting',
        ...(signalKey?{signalKey}:{}),
        ...(followupKind(kind)?{sourceDay:c.sourceDay}:{}),
        ...(option&&(kind==='closeness'||kind==='values'||kind==='body'||kind==='outing')?{option}:{})};
      const until=followupKind(kind)?Math.min(day+1,c.sourceDay+3):day+1;
      return {ok:true,msg:'已寄给现任伴侣，可在第 '+until+' 天结束前从个人来信答复。未扣费、未记次。'};
    }
    if(!c.waiting)return fail('这封邀约已处理或已过期。');
    if(action==='withdraw'){
      if(entry.from!==own.id)return fail('只有发起人能撤回。');
      closeEntry(c,'withdrawn');return {ok:true,msg:'已撤回，不扣费、不扣关系数值。'};
    }
    if(entry.to!==own.id)return fail('请切换到收件人。不能替对方答复。');
    if(action==='decline'){
      if(Object.hasOwn(declineNotes,option))entry.declineNote=option;
      closeEntry(c,'declined');return {ok:true,msg:'已谢绝，不扣费、不扣关系数值。'};
    }
    if(c.notYet)return fail('已约定明天再答复；现在可以谢绝，不能提前确认。');
    if(action==='defer'){
      if(!c.canDefer)return fail('这封邀约已经延后过，或今天是最后答复日。');
      entry.deferredOn=day;
      return {ok:true,msg:'已改为明天再答复。暂缓不代表同意，不扣费、不记次。'};
    }
    if(action==='counter'){
      if(!intimate(entry.kind,entry.option))return fail('只能把亲密邀约改为另一项非亲密提议。');
      if(!['boundaries','reconcile','outing'].includes(kind)||kind==='outing'&&!Object.hasOwn(outings,option))return fail('请选择一种谈心或普通约会主题。');
      if(c.reasons[kind])return fail(c.reasons[kind]);
      closeEntry(c,'countered');
      pair.m34PartnerInvite={kind,from:own.id,to:other.id,day,status:'waiting',counter:true,...(kind==='outing'?{option}:{})};
      return {ok:true,msg:'原邀约已结束，已改提「'+choices[kind].label+'」。等待原发起人用本人身份答复；未扣费、未记次。'};
    }
    if(action!=='accept')return fail('无法识别此操作。');
    const block=c.reasons[entry.kind]||(c.staleFollowup?'这场回访已失效，未改变任何数值。':'');
    if(block)return fail(block);
    const body=entry.kind==='body'?bodyQuote(c,entry.option,entry.from,false):null;
    if(body?.block)return fail(body.block);
    const energy=entry.kind==='closeness'?window.PrivateHistory.energyQuote([own,other]):null;
    if(energy?.reason)return fail(energy.reason);
    let energyNote='',themeNote='';
    if(intimate(entry.kind,entry.option)){
      if(!window.PrivateHistory.record(c.e,pair))return fail('当前不能登记，未增加次数。');
      if(c.married)window.SpouseIntimacy.credit(c.e,pair);
      energyNote=window.PrivateHistory.chargeEnergy(energy);
      pair.m34LastIntimacyDay=day;
      pair.m318SessionDays=[day,...c.recentDays.filter(d=>d!==day)].slice(0,7);
      if(Object.hasOwn(themes,entry.option)){
        const t=themes[entry.option],benefit=quote(c,entry.option);
        if(benefit.eligible){
          pair.m318ThemeDays={...pair.m318ThemeDays,[entry.option]:day};
          if(entry.option==='quiet')for(const p of [own,other])p.trust=score(score(p.trust)+2);
          if(entry.option==='rhythm')pair.compatibility=score(score(pair.compatibility)+3);
          if(entry.option==='date'){
            const field=c.married?'satisfaction':'affection';
            pair[field]=score(score(pair[field])+3);
          }
        }
        themeNote=t.line+' '+benefit.text.replace('完成后最多','本次最多');
      }
    }else if(entry.kind==='outing'){
      if(!Object.hasOwn(outings,entry.option))return fail('这场约会已失效。');
      const item=outings[entry.option],benefit=outingQuote(c,entry.option);
      if(benefit.eligible){
        pair.m352LastOuting={key:c.pairKey,day};
        if(item.axis==='trust')for(const person of [own,other])person.trust=score(score(person.trust)+2);
        else if(item.axis==='compatibility')pair.compatibility=score(score(pair.compatibility)+3);
        else {const field=c.married?'satisfaction':'affection';pair[field]=score(score(pair[field])+3);}
      }
      themeNote=item.line+' '+benefit.text.replace('完成后','本次');
    }else if(entry.kind==='values'){
      if(!Object.hasOwn(values,entry.option))return fail('这条提议已失效。');
      pair.m318Agreement={kind:entry.option,day,key:c.pairKey};
    }else if(followupKind(entry.kind)){
      pair.m317FollowupDone=entry.sourceDay;
      if(entry.kind==='checkin'){
        for(const p of [own,other])p.trust=score(score(p.trust)+2);
        const field=c.married?'satisfaction':'affection';
        pair[field]=score(score(pair[field])+3);
      }else{
        pair.m317SpaceUntil=day+3;
        if(pair.privateDaily?.day===day)pair.privateDaily.confirmedIds=[];
        window.PrivatePartnerDaily?.clearRelief(pair);
        delete pair.spouseIntimacyProgress;
      }
    }else if(entry.kind!=='body'){
      const gain=entry.kind==='reconcile'?2:3;
      for(const p of [own,other])p.trust=score(score(p.trust)+gain);
      if(entry.kind==='reconcile')pair.compatibility=score(score(pair.compatibility)+3);
    }
    if(body){
      for(const x of body.cost)if(x.cost>0)N().setEnergy(x.id,N().getEnergy(x.id)-x.cost);
      if(body.plan.memory)pair.m331Memories=[{pairKey:c.pairKey,day},...memories(c)].slice(0,3);
    }
    closeEntry(c,'done');
    if(body)return {ok:true,msg:body.plan.line+' '+body.text+' 未扣款，不判定怀孕。'};
    if(entry.kind==='outing')return {ok:true,msg:themeNote+' 不计亲密次数。'};
    if(entry.kind==='values')return {ok:true,msg:'两人记下了这条约定：'+values[entry.option].line+' 未公开任何私事。'};
    if(entry.kind==='checkin')return {ok:true,msg:'「下次不舒服，我们就直接说。」两人把感受说开了，信任各最多 +2，'+(c.married?'满意度':'好感度')+'最多 +3。不记亲密次数。'};
    if(entry.kind==='space')return {ok:true,msg:'「过两天我们再约，晚上还是一起吃饭。」亲密安排将于第 '+pair.m317SpaceUntil+' 天恢复，不影响谈心或关系数值。'};
    return {ok:true,msg:entry.kind==='boundaries'?'两人把各自的底线说清了：亲近之前先问，想安静时也可以直说。信任最多各 +3，不记亲密次数。':
      entry.kind==='reconcile'?'「下次听到传言，我先问你，不替你下结论。」两人重新约好了求证的方式。信任最多各 +2，契合度最多 +3，不记亲密次数。':
      '双方分别确认。亲密经历已记录'+(c.married?'，夫妻恩爱次数 +1':'，交往恩爱次数 +1')+'。未扣费、不判定怀孕、不计私密伴侣台账。'+(themeNote?' '+themeNote:'')+energyNote};
  }
  const unread=id=>{const c=view();return c?.own.id===id&&c.waiting&&!c.notYet&&c.entry.to===id?1:0;};
  function inPerson(ui,c,kind,option,onBack,pending=false,draft={}){
    const {own,other,pair,day,entry}=c,esc=ui.escapeAttr,topic=pending?entry.kind:kind,key=pending?entry.option:option;
    const title=choices[topic]?.label;if(!title)return;
    const label=topic==='outing'?outings[key]?.label:topic==='body'?bodyOption(key)?.label:topic==='closeness'?themes[key]?.label:topic==='values'?values[key]?.label:'';
    const detail=topic==='outing'?outingQuote(c,key).text:topic==='body'?bodyQuote(c,key,pending?entry.from:own.id,!pending).text:topic==='closeness'?quote(c,key).text:'';
    ui.openModal(`<section id="m352InPerson" class="n2-street-panel m348-panel">
      <header class="n2-street-top"><h2 class="section-heading">两人当面确认</h2><button type="button" class="btn-subtle" data-m352-back>返回邀约</button></header>
      <h3>${esc(title+(label?' · '+label:''))}</h3><p>${esc(choices[topic].desc)} ${esc(detail)}</p>
      <p>分别选择两人的意愿。默认未选；任一方不同意，都不会发生本次活动。</p>
      <form><p role="status" tabindex="-1" id="m352Status"></p>
      ${intimate(topic,key)?window.M386ExperienceDetails?.activityMarkup(c.e,[own,other])||'':''}
      ${[own,other].map((p,i)=>`<fieldset><legend>${esc(p.name)}${i===0?'（当前角色）':''}</legend>
       <label class="m348-check"><input required type="radio" name="party${i}" value="yes">愿意进行这一次</label>
       <label class="m348-check"><input type="radio" name="party${i}" value="no">这次不愿意</label></fieldset>`).join('')}
      <button type="submit" class="btn-primary">一次提交两人的选择</button></form></section>`,'n2-street-modal');
    const el=document.querySelector('#m352InPerson');
    el.querySelector('[data-m352-back]').onclick=()=>open(ui,'',onBack,draft);
    window.M386ExperienceDetails?.bindActivity(el,()=>el.querySelectorAll('input[type=radio]').forEach(box=>{box.checked=false;}));
    el.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const active=view();
      const show=msg=>{const n=el.querySelector('#m352Status');n.textContent=msg;n.focus();};
      if(!el.isConnected||active?.own.id!==own.id||active.other.id!==other.id||active.day!==day||active.pair!==pair||active.entry!==entry)
        return show('人物、关系或日期已经变化，请返回后重新核对。');
      const data=new FormData(event.currentTarget), first=data.get('party0'),second=data.get('party1');
      if(!['yes','no'].includes(first)||!['yes','no'].includes(second))return show('请分别选择两人的意愿。');
      const peer=viewAs(other.id);
      if(peer?.pair!==pair||peer.other.id!==own.id||peer.entry!==entry)return show('两人已不是同一对现任伴侣。');
      if(pending&&!active.waiting)return show('原邀约已处理或已过期。');
      if(pending&&active.notYet&&first==='yes'&&second==='yes')return show('尚未到答复日，可以谢绝但不能提前完成。');
      let res;
      if(first==='no'||second==='no'){
        if(!pending){open(ui,'有人不愿意，本次未发起、未扣分，也不记次。',onBack,draft);return;}
        const refused=first==='no'?own.id:other.id;
        res=actAs(viewAs(refused),entry.from===refused?'withdraw':'decline','');
      }else if(pending){
        res=window.M386ExperienceDetails.withActivity(c.e,[own,other],el,()=>actAs(viewAs(entry.to),'accept',''));
      }else{
        res=window.M3VenueInvites.saveAction(c.e,()=>{
          const sent=actAs(active,'send',kind,option,'',false);
          if(!sent.ok)return sent;
          const recipient=viewAs(other.id);
          return recipient?.pair===pair&&recipient.entry===pair.m34PartnerInvite
            ?window.M386ExperienceDetails.withActivity(c.e,[own,other],el,()=>actAs(recipient,'accept','','',false))
            :fail('本次邀约没有写入。');
        });
      }
      if(!res.ok)return show(res.msg);
      ui.renderAll();open(ui,res.msg,onBack,draft);document.querySelector('#m34InviteFeedback')?.focus({preventScroll:true});
    };
  }
  function open(ui,feedback='',onBack,draft={}){
    const c=view();
    if(!c)return ui.toast('开启成人剧情后，可由现任成年伴侣本人发起和答复。','warn');
    const {entry,waiting,reasons,own,other,history}=c,esc=ui.escapeAttr,sent=entry?.from===own.id;
    const body=entry?.kind==='body'?bodyQuote(c,entry.option,entry.from,false):null;
    const signalLabel=window.M3HeartCards?.signalText(entry?.signalKey);
    const blocked=waiting&&(reasons[entry.kind]||body?.block||(c.staleFollowup?'这场回访已失效。':'')||
      (entry.kind==='closeness'?window.PrivateHistory.energyQuote([own,other]).reason:''));
    const theme=entry?.kind==='closeness'&&Object.hasOwn(themes,entry.option)?themes[entry.option]:null;
    const outing=entry?.kind==='outing'&&Object.hasOwn(outings,entry.option)?outings[entry.option]:null;
    const value=entry?.kind==='values'&&Object.hasOwn(values,entry.option)?values[entry.option]:null;
    const agreement=c.pair.m318Agreement;
    const agreed=agreement?.key===c.pairKey&&Object.hasOwn(values,agreement.kind)?values[agreement.kind]:null;
    const choice=(id,options,label,block)=>`<label class="n2-label">${label}<select id="m318Option-${id}" ${block?'disabled aria-describedby="m3142OfferBlock-'+id+'"':''}>
      ${id==='closeness'?'<option value="">日常相伴 · 不加数值</option>':''}
      ${Object.entries(options).map(([key,o])=>`<option value="${key}">${o.label}</option>`).join('')}</select></label>`;
    const outingKey=Object.hasOwn(outings,draft.outing)?draft.outing:'walk';
    const counterKey=Object.hasOwn(outings,draft.counter)?draft.counter:'walk';
    const outingOptions=(name,label,current,disabled,explanation='')=>`<fieldset class="m3137-outing-options" ${disabled?'disabled':''} ${explanation?'aria-describedby="'+explanation+'"':''}><legend>${label}</legend>
      ${Object.entries(outings).map(([key,o])=>`<label><input type="radio" name="${name}" value="${key}" ${key===current?'checked':''}><span>${o.label}</span></label>`).join('')}
      </fieldset>`;
    const scoreNow=window.M3Body.score(own.id);
    const bodyChoices=()=>`<p class="item-desc">发起者身体值：${scoreNow}/${window.M3Body.capacity(own.id)}</p>
      <label class="n2-label">相处安排<select id="m318Option-body" ${reasons.body?'disabled':''}>
        <option value="">请选择</option>
        ${Object.entries(bodyPlans).map(([key,plan])=>`<option value="${key}" ${scoreNow<plan.min?'disabled':''}>${plan.min} · ${plan.label}</option>`).join('')}
      </select></label><p id="m331BodyQuote" class="item-desc" aria-live="polite">先选一项满足身体值要求的安排。</p>`;
    const TAB_KEY='rta_r4_partner_invite_tab';
    const tabGroups={
      boundaries:'talk',reconcile:'talk',values:'talk',checkin:'talk',space:'talk',
      outing:'date',
      closeness:'intimate',body:'intimate'
    };
    const pills={
      boundaries:'信任 +3',
      reconcile:'信任 +2 · 契合 +3',
      outing:'免费 · 无亲密',
      closeness:'消耗精力 · 记 1 次',
      body:'身体值解锁',
      values:'写入约定',
      checkin:'信任 +2 · 关系 +3',
      space:'暂停 2 天'
    };
    const tabDefs=[['all','全部'],['talk','沟通'],['date','约会'],['intimate','亲密']];
    const readTab=()=>{try{const v=localStorage.getItem(TAB_KEY)||'all';return tabDefs.some(([k])=>k===v)?v:'all';}catch{return 'all';}};
    const activeTab=readTab();
    const offer=([id,x])=>{
      const block=id==='body'?reasons.body:sendBlock(c,id,id==='outing'?outingKey:'');
      const unavailable=id==='body'||Boolean(block);
      const reasonId=id==='body'?'m331BodyQuote':'m3142OfferBlock-'+id;
      const grp=tabGroups[id]||'talk';
      return `<article class="county-plan m3137-invite-card" data-m34-group="${grp}"${activeTab!=='all'&&activeTab!==grp?' hidden':''}>
      <div class="m3137-invite-card-head"><h3>${x.label}</h3><span class="m3137-invite-pill">${pills[id]||''}</span></div>
      <p class="item-desc m3137-invite-desc">${x.desc}</p>
      ${block?`<p class="m3142-invite-block" id="m3142OfferBlock-${id}">暂不可用：${esc(block)}</p>`:''}
      ${id==='closeness'?choice(id,themes,'安排今晚',block)+'<p id="m318ThemeQuote" class="item-desc" aria-live="polite">只记录亲密经历，不增加关系值。</p>':
        id==='outing'?outingOptions('m318Option-outing','选一个普通约会',outingKey,Boolean(block),block?reasonId:'')+'<p id="m352OutingQuote" class="item-desc" aria-live="polite">'+outingQuote(c,outingKey).text+'</p>':
        id==='body'?bodyChoices():
        id==='values'?choice(id,values,'关系议题',block)+'<p id="m318ValueQuote" class="item-desc" aria-live="polite">'+values.honesty.line+'</p>':''}
      <div class="m3137-invite-actions"><button type="button" class="btn-subtle" data-m34-act="send" data-m34-kind="${id}" ${unavailable?'disabled aria-describedby="'+reasonId+'"':''}>寄出邀约</button>
      <button type="button" class="btn-jade" data-m352-inperson="${id}" ${unavailable?'disabled aria-describedby="'+reasonId+'"':''}>当面确认两人</button></div></article>`;
    };
    const allVisibleEntries=Object.entries(choices).filter(([id])=>c.followupWindow||!followupKind(id));
    const groupCount=k=>k==='all'?allVisibleEntries.length:allVisibleEntries.filter(([id])=>(tabGroups[id]||'talk')===k).length;
    const tabsMarkup=waiting?'':`<div class="m3137-invite-tabs" role="tablist" aria-label="按类型筛选邀约">${tabDefs.map(([k,label])=>
      `<button type="button" class="btn-subtle" role="tab" data-m34-tab="${k}" aria-selected="${activeTab===k}" aria-pressed="${activeTab===k}">${label} (${groupCount(k)})</button>`).join('')}</div>`;
    const faceSvg=p=>{try{const svg=window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true})||'';return svg?'<span class="a5m-face" style="width:42px;height:42px">'+svg+'</span>':'';}catch{return '';}};
    const bondVal=score(c.married?c.pair.satisfaction:c.pair.affection);
    const eOwn=N().getEnergy?.(own.id)??0,eOther=N().getEnergy?.(other.id)??0;
    const partnerHero=`<div class="a5-mood-hero" aria-label="伴侣状态"><div class="a5-mood-peer">${faceSvg(own)}${faceSvg(other)}<div><h3>${esc(own.name)} ↔ ${esc(other.name)}</h3><small>${c.married?'夫妻 · 满意度 ':'交往中 · 好感度 '}${bondVal}/100${c.spaceDays?' · 留白期余 '+c.spaceDays+' 天':c.paused?' · 已暂停亲密邀约':''}</small></div></div><span class="a5g-state${c.paused||c.spaceDays?' is-off':''}">${c.waiting?(sent?'已寄出':'待答复'):c.spaceDays?'留白中':'可邀约'}</span></div>
      <div class="a5-ledger-kpis" aria-label="伴侣关键指标">
        <div><span>近 7 日亲密</span><strong>${c.recentDays.length} 天</strong></div>
        <div><span>双方信任</span><strong>${score(own.trust)} / ${score(other.trust)}</strong></div>
        <div><span>当前精力</span><strong>${eOwn} / ${eOther}</strong></div>
      </div>`;
    ui.openModal(`<section id="m34PartnerInvite" class="n2-street-panel">
      <header class="n2-street-head m3137-invite-head"><div class="n2-street-top"><h2 class="section-heading">伴侣私密邀约</h2><div class="m3137-invite-nav">${onBack?`<button type="button" class="btn-subtle" id="m317InviteBack">${esc(draft.backLabel||'返回来信')}</button>`:''}<button type="button" class="btn-subtle" id="m34InviteClose">关闭</button></div></div></header>
      <div class="n2-street-body m3137-invite-body">
      ${partnerHero}
      <p id="m34InviteFeedback" role="status" tabindex="-1">${esc(feedback)}</p>
      <div class="m3137-invite-actions m3142-partner-shortcuts">
        <button type="button" id="m332HeartOpen" class="btn-subtle">双盲心动卡与暗号</button>
        <button type="button" id="m3142PartnerConfess" class="btn-subtle">主动坦白</button>
      </div>
      ${tabsMarkup}
      ${waiting?`<article class="county-plan m3137-invite-card"><h3>${choices[entry.kind].label} · ${sent?'已寄出':'待本人答复'}</h3><p>${entry.counter?'这是替代提议，原亲密邀约已结束。':''}${c.notYet?'明天再答复。':'第 '+c.deadline+' 天结束前答复。'}拒绝或撤回不扣关系数值。</p>
        ${signalLabel?`<p><strong>暗号来信：</strong>「${esc(signalLabel)}」。请独立决定是否愿意。</p>`: ''}<p>${choices[entry.kind].desc}</p>${body?.plan?`<p><strong>${body.plan.label}</strong>：${esc(body.text)}</p>`:theme?`<p><strong>${theme.label}</strong>：${quote(c,entry.option).text}</p>`:outing?`<p><strong>${outing.label}</strong>：${outingQuote(c,entry.option).text}</p>`:value?`<p><strong>${value.label}</strong>：${value.line}</p>`:''}${blocked?`<p class="m3142-invite-block" id="m3142PendingBlock">暂不能完成：${esc(blocked)}</p>`:''}
        ${!sent?`<label class="n2-label">谢绝时的附言（可不填）<select id="m352DeclineNote"><option value="">不附言</option>${Object.entries(declineNotes).map(([key,text])=>`<option value="${key}">${text}</option>`).join('')}</select></label>`:''}
        <div class="m3137-invite-actions"><button type="button" class="btn-subtle" data-m352-inperson="pending">当面确认两人</button>${sent?'<button type="button" class="btn-subtle" data-m34-act="withdraw">撤回邀约</button>':
          `<button type="button" class="btn-primary" data-m34-act="accept" ${blocked||c.notYet?'disabled':''}>本人同意并完成</button><button type="button" class="btn-subtle" data-m34-act="decline">本人谢绝</button>
          ${c.canDefer?'<button type="button" class="btn-subtle" data-m34-act="defer">明天再答复</button>':''}
          ${intimate(entry.kind,entry.option)&&!c.notYet?`<button type="button" class="btn-subtle" data-m34-act="counter" data-m34-kind="boundaries" ${reasons.boundaries?'disabled':''}>改为聊边界</button>
          <button type="button" class="btn-subtle" data-m34-act="counter" data-m34-kind="reconcile" ${reasons.reconcile?'disabled':''}>改为信任复谈</button>
          ${outingOptions('m352CounterOuting','改成普通约会',counterKey,reasons.outing)}
          <button type="button" class="btn-subtle" data-m34-act="counter" data-m34-kind="outing" ${reasons.outing?'disabled':''}>发出替代约会</button>`:''}`}</div></article>`:
        `${entry?.status==='waiting'?'<p>上一封邀约已到期，未发生互动。</p>':''}
        ${c.followupWindow?`<section class="m3137-invite-followup" aria-label="亲密后回访"><h3>亲密后回访 · 第 ${c.sourceDay+3} 天截止</h3><p class="item-desc">这次亲密经历可以落实一项回访。拒绝不扣分，回访不另记亲密次数。</p>
        ${Object.entries(choices).filter(([id])=>followupKind(id)).map(offer).join('')}</section>`:''}
        ${Object.entries(choices).filter(([id])=>!followupKind(id)).map(offer).join('')}
        ${entry?.day===c.day?'<p class="item-desc">体力允许时可再发起亲密邀约。每次须重新确认；普通邀约仍按日结算。</p>':''}`}
      ${memories(c).length?`<details class="county-plan" id="m331Memories"><summary>我们的纪念回忆</summary><ol>${memories(c).map(row=>`<li>第 ${row.day} 天 · ${bodyPlans.keepsake.line}</li>`).join('')}</ol></details>`:''}
      <details class="county-plan"><summary>相处约定与最近节奏</summary>
        <p>${agreed?'当前约定：'+agreed.line:'尚无共同约定。可通过「我们怎么相处」提出。'}</p>
        <p>近 7 个游戏日内，${c.recentDays.length} 天完成了本页亲密邀约。只记录本版本起的新邀约，不补算旧档或其他台账，也不把频率当作诊断。</p>
        <p>每对伴侣在滚动 7 天内最多享受两项主题加成，同一主题每 7 天只加一次。无加成仍可自愿安排。</p>
      </details>
      <article class="county-plan m3137-invite-card m3137-invite-consent"><div><h3>本人意愿</h3><p class="item-desc">仅影响本对亲密邀约，不影响谈心。</p></div>
        <button class="btn-subtle" type="button" data-m34-act="${c.paused?'resume':'pause'}">${c.paused?'恢复接收':'暂停亲密邀约'}</button></article>
      ${history.length?`<details class="county-plan"><summary>双方的最近邀约 · ${history.length} 条</summary><ul>${history.map(r=>`<li>第 ${r.day} 天 · ${choices[r.kind].label}${r.kind==='body'&&bodyOption(r.option)?'／'+bodyOption(r.option).label:r.kind==='closeness'&&Object.hasOwn(themes,r.option)?'／'+themes[r.option].label:r.kind==='values'&&Object.hasOwn(values,r.option)?'／'+values[r.option].label:''}${r.kind==='outing'&&Object.hasOwn(outings,r.option)?'／'+outings[r.option].label:''} · ${outcomes[r.status]}${r.status==='declined'&&Object.hasOwn(declineNotes,r.declineNote)?'：「'+declineNotes[r.declineNote]+'」':''}</li>`).join('')}</ul></details>`:''}
    </div></section>`,'n2-street-modal m3137-invite-modal',{viewKey:'partner-invite:'+c.pairKey});
    const el=document.getElementById('m34PartnerInvite');
    if(Number.isFinite(draft.top))document.getElementById('modalSheet').scrollTop=draft.top;
    el.querySelectorAll('[data-m34-tab]').forEach(btn=>btn.addEventListener('click',()=>{
      const next=btn.dataset.m34Tab||'all';
      try{localStorage.setItem(TAB_KEY,next);}catch{}
      el.querySelectorAll('[data-m34-tab]').forEach(b=>{
        const on=b.dataset.m34Tab===next;
        b.setAttribute('aria-selected',String(on));
        b.setAttribute('aria-pressed',String(on));
      });
      el.querySelectorAll('[data-m34-group]').forEach(card=>{
        card.hidden=next!=='all'&&card.dataset.m34Group!==next;
      });
    }));
    el.querySelector('#m332HeartOpen')?.addEventListener('click',()=>window.M3HeartCards?.open(ui,'',onBack,currentDraft()));
    el.querySelector('#m3142PartnerConfess')?.addEventListener('click',()=>{
      if(!el.isConnected||N().actor()?.id!==own.id||view()?.other.id!==other.id)return;
      const saved=currentDraft();
      window.M3Marriage?.open(ui,'',{confession:true,onBack:()=>{
        if(view()?.other.id===other.id)open(ui,'',onBack,saved);
        else if(onBack)onBack();
        else ui.closeModal();
      }});
    });
    el.querySelector('#m317InviteBack')?.addEventListener('click',onBack);
    el.querySelector('#m34InviteClose').onclick=()=>ui.closeModal();
    const THEME_KEY='rta_r4_partner_theme',VALUE_KEY='rta_r4_partner_value';
    const chosenTheme=el.querySelector('#m318Option-closeness'),chosenValue=el.querySelector('#m318Option-values');
    try{
      const st=localStorage.getItem(THEME_KEY);
      if(chosenTheme&&st&&Object.hasOwn(themes,st)){chosenTheme.value=st;el.querySelector('#m318ThemeQuote').textContent=quote(c,st).text;}
      const sv=localStorage.getItem(VALUE_KEY);
      if(chosenValue&&sv&&Object.hasOwn(values,sv)){chosenValue.value=sv;el.querySelector('#m318ValueQuote').textContent=values[sv].line;}
    }catch{}
    const bodySelect=el.querySelector('#m318Option-body');
    bodySelect?.addEventListener('change',()=>{
      const q=bodyQuote(c,bodySelect.value),block=sendBlock(c,'body',bodySelect.value);
      el.querySelector('#m331BodyQuote').textContent=block||q.text;
      for(const button of el.querySelectorAll('[data-m34-kind="body"][data-m34-act="send"],[data-m352-inperson="body"]')){
        button.disabled=Boolean(block);
        if(block)button.setAttribute('aria-describedby','m331BodyQuote');else button.removeAttribute('aria-describedby');
      }
    });
    chosenTheme?.addEventListener('change',()=>{try{localStorage.setItem(THEME_KEY,chosenTheme.value||'');}catch{}el.querySelector('#m318ThemeQuote').textContent=quote(c,chosenTheme.value).text;});
    chosenValue?.addEventListener('change',()=>{try{localStorage.setItem(VALUE_KEY,chosenValue.value||'');}catch{}el.querySelector('#m318ValueQuote').textContent=values[chosenValue.value].line;});
    const picked=name=>el.querySelector(`input[name="${name}"]:checked`)?.value;
    const selectedOption=kind=>kind==='outing'?picked('m318Option-outing'):el.querySelector('#m318Option-'+kind)?.value;
    const currentDraft=()=>({backLabel:draft.backLabel,outing:picked('m318Option-outing')||outingKey,counter:picked('m352CounterOuting')||counterKey,top:document.getElementById('modalSheet').scrollTop});
    el.addEventListener('change',event=>{
      if(event.target.name==='m318Option-outing')el.querySelector('#m352OutingQuote').textContent=outingQuote(c,event.target.value).text;
    });
    el.querySelectorAll('[data-m352-inperson]').forEach(b=>b.onclick=()=>{
      if(!el.isConnected||N().actor()?.id!==own.id)return;
      const kind=b.dataset.m352Inperson;
      inPerson(ui,c,kind,selectedOption(kind)||'',onBack,kind==='pending',currentDraft());
    });
    el.querySelectorAll('[data-m34-act]').forEach(b=>b.onclick=()=>{
      if(!el.isConnected||N().actor()?.id!==own.id)return;
      const kind=b.dataset.m34Kind;
      const action=b.dataset.m34Act, option=action==='decline'?el.querySelector('#m352DeclineNote')?.value:
        action==='counter'&&kind==='outing'?picked('m352CounterOuting'):selectedOption(kind);
      const res=act(action,kind,option||'');
      if(res.ok){const nextDraft=currentDraft();ui.renderAll();open(ui,res.msg,onBack,nextDraft);document.querySelector('#m34InviteFeedback')?.focus({preventScroll:true});}
      else el.querySelector('#m34InviteFeedback').textContent=res.msg;
    });
  }
  window.M3PartnerInvites={open,view,act,unread,spaceUntil,signalChoices};
})();
