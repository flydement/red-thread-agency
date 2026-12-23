'use strict';

(function(){
  const rows=v=>Array.isArray(v)?v:[];
  const n=v=>Number.isFinite(v)&&v>0?Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v)):0;
  const sum=(list,read)=>list.reduce((total,row)=>Math.min(Number.MAX_SAFE_INTEGER,total+n(read(row))),0);
  const on=(s,p)=>s?.countyV28?.adults===true&&Number.isFinite(p?.age)&&p.age>=18;
  const pairHas=(row,id)=>row?.male?.id===id||row?.female?.id===id;
  const participants=(row,key,id)=>Array.isArray(row?.[key])&&row[key].includes(id);
  const archived=(eng,row)=>typeof eng.isMarriageArchived==='function'?eng.isMarriageArchived(row):Boolean(row?.archived);
  const byPair=(list,key,id)=>{
    const seen=new Set();
    return rows(list).filter(row=>{
      if(!participants(row,key,id)||row[key].length!==2||row[key][0]===row[key][1])return false;
      const token=row.id??row;
      if(seen.has(token))return false;
      seen.add(token);return true;
    });
  };
  function person(eng,id){
    const s=eng.state;
    const live=window.FamilyLife?.roster?.(eng,{includeOrdained:true})?.get(id)?.[0];
    if(live)return live;
    const looked=window.N2?.lookup?.(id);
    if(looked)return looked;
    for(const p of [...rows(s.members),...rows(s.walkIns),...rows(s.independentChildren).map(r=>r?.person),
      ...Object.values(s.sceneCandidates||{}).flatMap(rows)])if(p?.id===id)return p;
    for(const m of rows(s.marriages))
      for(const p of [m?.male,m?.female,...rows(m?.outsideRelations).map(r=>r?.person)])if(p?.id===id)return p;
    return null;
  }
  function privateRows(eng,id){
    const s=eng.state;
    return {neighbors:byPair(s.neighborAffairs,'participantIds',id),
      companion:byPair(s.privateCompanionThreads,'participantIds',id),
      companionSocial:byPair(s.privateCompanionSocial,'ids',id)};
  }
  function outsideRows(eng,id){
    const s=eng.state, out=new Map(), owners=[];
    const add=(row,owner)=>{
      if(!row?.id||out.has(row.id)||!(row.person?.id===id||owner?.id===id))return;
      out.set(row.id,row);
    };
    for(const m of rows(s.marriages)){
      if(!m||archived(eng,m))continue;
      owners.push(m.male,m.female);
      for(const row of rows(m.outsideRelations)){
        if(!row)continue;
        add(row,m[row.lead]);owners.push(row.person);
      }
    }
    for(const key of ['dating','friends'])for(const r of rows(s[key]))if(r)owners.push(r.male,r.female);
    owners.push(...rows(s.members));
    const seen=new Set();
    for(let i=0;i<owners.length;i++){
      const owner=owners[i];
      if(!owner?.id||seen.has(owner.id))continue;
      seen.add(owner.id);
      for(const row of window.HouseholdRelations?.continuations?.(owner)||[]){
        add(row,owner);owners.push(row.person);
      }
    }
    return [...out.values()];
  }
  function childRecords(eng,p,privateAllowed){
    const s=eng.state,id=p.id, map=new Map(), ownKeys=new Set(rows(p.profileChildIds).filter(x=>typeof x==='string'));
    const add=(key,child,own,care)=>{
      if(!key||!child)return;
      const prior=map.get(key);
      if(!prior&&!own&&!care)return;
      map.set(key,{child,own:Boolean(own||prior?.own),care:Boolean(care||prior?.care)});
    };
    for(const r of rows(s.childLifeArchive))if(r&&!r.secretRef)
      add(r.key,r.child,rows(r.parents).some(parent=>parent?.id===id),rows(r.careIds).includes(id)||r.child?.custodianId===id);
    for(const m of rows(s.marriages))rows(m?.children).forEach((c,i)=>{
      if(!c)return;
      const own=Array.isArray(c.householdParentIds)?c.householdParentIds.includes(id):
        !c.householdOrigin&&pairHas(m,id)&&(m.female?.id===id||!(c.fatherUnknown||c.biologicalToHusband===false));
      add(c.id||m.id+':child:'+i,c,own,rows(c.householdCareIds).includes(id)||c.custodianId===id);
    });
    for(const r of rows(s.secretFamilyRecords))if(r?.status==='born'&&r.child&&participants(r,'parentIds',id)&&(r.exposed||privateAllowed)&&!map.has(r.child.id))
      add(r.child.id,r.child,true,false);
    for(const [key,r] of map)if(r.own)ownKeys.add(key);
    const unknown=Boolean(p.profileChildUnknown||p.hasKids&&!n(p.childrenCount)&&!ownKeys.size&&!map.size);
    const count=Math.max(n(p.childrenCount),n(p.profileChildBase)+ownKeys.size+Number(unknown));
    return {count,unknown,care:[...map.values()].filter(r=>r.care&&!r.own).length,
      growth:sum([...map.values()],r=>rows(r.child?.growthHistory).filter(h=>h?.stage).length)};
  }
  function disclosureCounts(s,id){
    const sent=new Set(), forgiven=new Set();
    for(const row of rows(s.relationshipDisclosures)){
      if(!row||!row.actorId||!row.partnerId||row.actorId===row.partnerId||!row.pairId||!row.incident||
        !['anonymous','neighbor','private','outside'].includes(row.kind)||(row.actorId!==id&&row.partnerId!==id))continue;
      const key=JSON.stringify([row.kind,row.incident,row.pairId,row.actorId,row.partnerId,
        row.kind==='anonymous'?n(row.quantity):0]);
      if(row.actorId===id)sent.add(key);
      if(row.partnerId===id&&row.forgiven===true)forgiven.add(key);
    }
    return {sent:sent.size,forgiven:forgiven.size};
  }
  const occurrence=(e,id,metric,value,record)=>window.M3117ArchiveReset?.sharedCount(e,id,metric,n(Number(value)),record)??n(Number(value));
  const recordKey=r=>r?.id||JSON.stringify([rows(r?.participantIds),r?.day??null]);
  const perRecord=(list,field)=>Object.fromEntries(list.map(r=>['r:'+recordKey(r),n(Number(r[field]))]));
  function intimacySnapshot(eng,id){
    const s=eng.state,{neighbors,companion}=privateRows(eng,id);
    return {
      'spouse-intimacy':window.SpouseIntimacy?.countFor(eng,id)||0,
      anonymous:Object.hasOwn(s.anonymousCounts||{},id)?n(s.anonymousCounts[id]):0,
      'anonymous-discovery':n(Object.values(s.anonymousExposure||{}).filter(r=>r?.person===id&&n(r.exposed)>0).length),
      'companion-intimate':perRecord(companion,'intimateCount'),
      'companion-discovered':perRecord(companion.map(r=>({...r,seen:Number(r.discovered===true)})),'seen'),
      'neighbor-safe':perRecord(neighbors,'safeCount'),
      'neighbor-deep':perRecord(neighbors,'deepCount')
    };
  }
  function forPerson(eng,id){
    if(!eng?.state||typeof id!=='string'||!id)return [];
    const s=eng.state,p=person(eng,id);
    if(!p)return [];
    const groups=[];
    const units={
      friends:' 位',dating:' 段',marriages:' 段','current-marriages':' 段',exes:' 条',
      children:' 位',care:' 位','growth':' 次','relationship-history':' 条',
      'occupation-history':' 条','education-history':' 条','monastic-records':' 条',
      'anonymous-discovery':' 条','companion-links':' 段','companion-discovered':' 条',
      'neighbor-links':' 段','neighbor-activity-kinds':' 项','neighbor-discovered':' 段',
      'outside-involved':' 段','outside-unexposed':' 段','outside-history':' 条','unfaithful-history':' 条','secret-birth-pending':' 项'
    };
    const showZero=new Set(['dating-intimacy','spouse-intimacy','confessions','forgiveness','hotel-count','body-feast','sell-body','fifty-shades','hotel-contest','hotel-play','nude-model','a5-exp','a5-people','a5-times','a5-category-times']);
    const group=(id,label,items)=>{
      const kept=items.filter(row=>showZero.has(row[0])||n(row[2])>0).map(([id,label,count,qualifier])=>({id,label,count:n(count),...(units[id]?{unit:units[id]}:{}),...(qualifier?{qualifier}:{})}));
      if(kept.length)groups.push({id,label,items:kept});
    };
    const adult=on(s,p);
    const friends=rows(s.friends).filter(r=>pairHas(r,id)), dates=rows(s.dating).filter(r=>pairHas(r,id)),
      marriages=rows(s.marriages).filter(r=>pairHas(r,id)), active=marriages.filter(r=>!archived(eng,r));
    const pending=byPair(s.platonicFriends,'ids',id).filter(r=>!friends.some(f=>r.ids.includes(f?.male?.id)&&r.ids.includes(f?.female?.id)));
    const match=Object.entries(s.pairBonds||{}).filter(([key])=>key.split('|').includes(id));
    group('relationships','关系与交往',[
      ['friends','在册朋友',friends.length+pending.length],
      ['friend-dates','朋友档案约会',sum(friends,r=>r.dates)],
      ['dating','当前交往关系',dates.length],
      ['dating-dates','交往档案约会',sum(dates,r=>r.dates)],
      ['match-dates','牵线板记录约会',sum(match,([,r])=>r?.dates)],
      ['marriages','婚姻经历',Math.max(n(p.marriageCount),marriages.length)],
      ['current-marriages','当前婚姻',active.length],
      ...(adult?[['dating-intimacy','交往恩爱次数',window.PrivateHistory?.datingTotal(eng,id)],['spouse-intimacy','夫妻恩爱次数',occurrence(eng,id,'spouse-intimacy',window.SpouseIntimacy?.countFor(eng,id))]]:[]),
      ['spouse-warm','婚后关系升温',sum(marriages,r=>r.warmCount)],
      ['spouse-visits','婚后回访',sum(marriages,r=>rows(r.revisitHistory).filter(Boolean).length),'现存记录'],
      ['exes','前任记录',rows(p.exes).filter(Boolean).length,'现存记录']
    ]);

    const family=childRecords(eng,p,adult);
    group('family','子女与照护',[
      ['children','子女',family.count,family.unknown?'至少':null],
      ['care','共同照护子女',family.care],
      ['growth','子女成长与教育安排',family.growth,'现存记录']
    ]);
    const monastic=rows(s.monasticLives).filter(r=>r?.person?.id===id);
    group('history','个人历程',[
      ['relationship-history','关系经历条目',rows(p.relationshipHistory).filter(h=>h&&(adult||!['third','unfaithful','neighbor_affair'].includes(h.kind))).length,'现存记录'],
      ['occupation-history','职业变动记录',rows(p.occupationHistory).filter(Boolean).length,'现存记录'],
      ['education-history','学历变动记录',rows(p.educationHistory).filter(Boolean).length,'现存记录'],
      ['ordained','出家登记',monastic.length],
      ['monastic-records','修行历程条目',sum(monastic,r=>rows(r.history).filter(Boolean).length),'现存记录'],
      ['monastic-cleanse','六根清净',monastic.filter(r=>r.cleansed===true).length],
      ['monastic-return','归家',monastic.filter(r=>r.stage==='returned').length],
      ['monastic-rebirth','涅槃重生',monastic.filter(r=>r.stage==='reborn').length]
    ]);
    if(Number.isFinite(p.age)&&p.age>=18)group('art','艺术献身 · 公开',[
      ['nude-model','裸体模特',s.n2?.profiles?.['p:'+id]?.artFigureModelCount]
    ]);
    if(!adult)return groups;
    const disclosure=disclosureCounts(s,id);
    group('disclosure','坦白与原谅',[
      ['confessions','主动坦白次数',disclosure.sent],
      ['forgiveness','原谅次数',disclosure.forgiven,'本人原谅伴侣']
    ]);
    const {neighbors,companion,companionSocial}=privateRows(eng,id);
    const outside=outsideRows(eng,id);
    const outsideHistory=rows(p.relationshipHistory);
    const recordedBirthPlans=rows(s.secretFamilyRecords).filter(r=>participants(r,'parentIds',id)&&r.status==='pending');
    const anon=Object.hasOwn(s.anonymousCounts||{},id)?n(s.anonymousCounts[id]):0;
    group('private','私密台账',[
      ['anonymous','匿名交流',occurrence(eng,id,'anonymous',anon)],
      ['anonymous-discovery','匿名经历已发现记录',occurrence(eng,id,'anonymous-discovery',Object.values(s.anonymousExposure||{}).filter(r=>r?.person===id&&n(r.exposed)>0).length),'现存记录'],
      ['companion-links','私密伴侣台账记录',companion.length],
      ['companion-social','私密伴侣社交互动',sum(companionSocial,r=>r.count)+sum(companion,r=>r.count)],
      ['companion-chat','私密伴侣聊天',sum(companionSocial,r=>r.chatCount)+sum(companion,r=>r.chatCount)],
      ['companion-gifts','私密伴侣礼物',sum(companionSocial,r=>r.giftCount)+sum(companion,r=>r.giftCount)],
      ['companion-intimate','私密沟通',sum(companion,r=>occurrence(eng,id,'companion-intimate',r.intimateCount,recordKey(r)))],
      ['companion-discovered','已被发现的私密沟通记录',sum(companion,r=>occurrence(eng,id,'companion-discovered',Number(r.discovered===true),recordKey(r)))]
    ]);
    group('neighbors','友邻',[
      ['neighbor-links','友邻往来记录',neighbors.length],
      ['neighbor-activity-kinds','参加过的友邻活动项目',sum(neighbors,r=>Object.values(r.activityDays||{}).filter(Number.isFinite).length),'按往来记录统计'],
      ['neighbor-ordinary','友邻普通交流',sum(neighbors,r=>r.ordinaryCount)],
      ['neighbor-safe','友邻安全交流',sum(neighbors,r=>occurrence(eng,id,'neighbor-safe',r.safeCount,recordKey(r)))],
      ['neighbor-deep','友邻深入交流',sum(neighbors,r=>occurrence(eng,id,'neighbor-deep',r.deepCount,recordKey(r)))],
      ['neighbor-discovered','已公开的友邻越界关系',neighbors.filter(r=>r.status==='exposed'||r.wasExposed===true).length]
    ]);
    const tpInteractions=window.N2Relations?.thirdPartyInteractionCountFor?window.N2Relations.thirdPartyInteractionCountFor(eng,id):sum(outside,r=>r.interactionCount);
    const personalOutside=window.M3117ArchiveReset?.revision(eng,id)?
      n(Number(s.m36Experience?.['p:'+id]?.details386?.sources?.outside)):
      occurrence(eng,id,'outside-interactions',tpInteractions);
    group('outside','家庭边界与第三者',[
      ['outside-involved','在册第三者关系',outside.length],
      ['outside-interactions','第三者互动',personalOutside],
      ['outside-unexposed','尚未曝光的第三者关系',outside.filter(r=>r.state==='hidden').length],
      ['outside-decisions','第三者关系处理记录',sum(outside,r=>rows(r.decisions).filter(Boolean).length),'现存记录'],
      ['outside-history','第三者经历记录',outsideHistory.filter(r=>r?.kind==='third').length,'现存记录'],
      ['unfaithful-history','不忠经历记录',outsideHistory.filter(r=>r?.kind==='unfaithful').length,'现存记录'],
      ['secret-birth-pending','进行中的秘密生育计划',recordedBirthPlans.length]
    ]);
    const deskRec=s.a5AdultDesk?.records?.['p:'+id]||{};
    const deskStats=deskRec.stats&&typeof deskRec.stats==='object'?deskRec.stats:{};
    const stampCount=obj=>{
      if(!obj||typeof obj!=='object'||Array.isArray(obj))return 0;
      return Object.keys(obj).filter(k=>k!=='current'&&Number.isFinite(obj[k])).length;
    };
    const deskCount=(key,fallback)=>Math.max(n(deskStats[key]),fallback);
    group('a5-desk','安排台',[
      ['a5-rounds','安排台完成回合',deskCount('rounds',stampCount(deskRec.practice)+stampCount(deskRec.meets)+stampCount(deskRec.interacts)+stampCount(deskRec.venueDone))],
      ['a5-meets','安排台约法',deskCount('meets',stampCount(deskRec.meets))],
      ['a5-interacts','安排台互动',deskCount('interacts',stampCount(deskRec.interacts))],
      ['a5-venues','安排台场所回合',deskCount('venues',stampCount(deskRec.venueDone))],
      ['a5-practice','安排台分类练习',deskCount('practice',stampCount(deskRec.practice))],
      ['a5-exp','安排台经验度',deskCount('exp',0)],
      ['a5-category-times','安排台分类次数',deskCount('categoryTimes',0)],
      ['a5-people','安排台参与人数',deskCount('people',0)],
      ['a5-times','安排台次数',deskCount('times',deskCount('rounds',stampCount(deskRec.practice)+stampCount(deskRec.meets)+stampCount(deskRec.interacts)+stampCount(deskRec.venueDone)))],
      ...Object.entries(deskStats.categoryCounts&&typeof deskStats.categoryCounts==='object'?deskStats.categoryCounts:{}).filter(([,qty])=>n(qty)>0).map(([cat,qty])=>['a5-cat-'+cat,'安排台·'+((window.A5PlayRounds?.categoryNames||{})[cat]||cat),n(qty)])
    ]);
    const viewer=window.N2?.selectedId?.();
    const contest=!viewer||viewer===id?window.M3Experience?.contestStats(eng,id):null;
    group('yihongyuan','怡红院内',[
      ...(contest?[['hotel-contest','百人大赛次数',contest.contests],['hotel-play','爱玩次数',contest.play]]:[]),
      ['hotel-count','开房次数',Math.max(0,Math.floor(Number(window.N2?.profile?.(id)?.hotelCount)||0),Math.floor(Number(eng?.state?.n2?.profiles?.['p:'+id]?.hotelCount)||0),Math.floor(Number(window.M3117ArchiveReset?.legacyCounter(eng,p,'hotelCount')??p?.hotelCount)||0))],
      ['body-feast','人体盛宴次数',Math.max(0,Math.floor(Number(window.N2?.profile?.(id)?.bodyFeastCount)||0),Math.floor(Number(eng?.state?.n2?.profiles?.['p:'+id]?.bodyFeastCount)||0))],
      ['sell-body','卖身次数',Math.max(0,Math.floor(Number(window.N2?.profile?.(id)?.sellBodyCount)||0),Math.floor(Number(eng?.state?.n2?.profiles?.['p:'+id]?.sellBodyCount)||0),Math.floor(Number(eng?.state?.n2?.profiles?.['p:'+id]?.prostitutionCount)||0))],
      ['fifty-shades','五十度灰次数',Math.max(0,Math.floor(Number(window.N2?.profile?.(id)?.fiftyShadesCount)||0),Math.floor(Number(eng?.state?.n2?.profiles?.['p:'+id]?.fiftyShadesCount)||0),Math.floor(Number(window.M3117ArchiveReset?.legacyCounter(eng,p,'fiftyShadesCount')??p?.fiftyShadesCount)||0))]
    ]);
    return groups;
  }

  window.ProfileActivityStats=Object.freeze({forPerson,intimacySnapshot});
})();
