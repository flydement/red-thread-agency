'use strict';
// Ordinary street rhythms. Existing identities and sandbox generation rules stay intact.
(()=>{
 const ordinary=new Set(['market','park','milktea','teachers','station','mahjong','teahouse','nightmarket','morning_alley','creative_park','river_jog','office_plaza']);
 const timeNames=['上午','下午','晚上'];
 const groups={
   retiree:'退休与社区活动',student:'学生与见习人员',market:'摊主与商贩',
   mobile:'交通与配送人员',office:'机关与职员',care:'医护与服务人员',flex:'自由职业与手艺人'
 };
 const rules=[
   ['retiree',/退休|晨练领队|书画爱好者|老街茶客|合唱团领队|收租/],
   ['student',/在读|学生|复读|实习|学徒|见习|职高|兼职/],
   ['market',/摊主|生鲜|熟食|早点铺|茶馆老板|茶行掌柜|民宿掌柜|店主|店老板|私房菜|面馆|团购|果园/],
   ['mobile',/司机|骑手|快递|邮递|车长|导游|车队/],
   ['office',/教师|老师|班主任|公务员|科员|柜员|会计|工程师|律师|文员|管理员|保险|监理|主管/],
   ['care',/医生|护士|药师|医师|理疗师|教练|店员|美容|理发|社工|网格员/]
 ];
 function group(job,age){
   const s=String(job||'');
   return rules.find(([,rule])=>rule.test(s))?.[0]||(age>=60?'retiree':'flex');
 }
 const rhythm={
   retiree:[1.5,1.2,.65],student:[.65,1.25,1.4],market:[1.6,1,.65],
   mobile:[1.5,1.25,.95],office:[.85,1.35,.85],care:[1.05,1.1,1.05],flex:[1,1.15,1.2]
 };
 // Location effects supplement time-of-day: weight floor ensures no profession is excluded.
 const placeWeights={
   market:{market:2,retiree:1.5,mobile:1.3},
   morning_alley:{market:2,retiree:1.35,mobile:1.4},
   park:{retiree:2,student:1.2,care:1.3},
   river_jog:{retiree:1.5,care:1.5,office:1.1},
   milktea:{student:1.7,flex:1.4,market:1.2},
   teachers:{office:1.6,retiree:1.4,care:1.2},
   station:{mobile:2,market:1.3},
   mahjong:{retiree:1.6,flex:1.2},
   teahouse:{retiree:1.6,flex:1.4},
   nightmarket:{market:1.7,flex:1.2,mobile:1.1},
   creative_park:{flex:1.7,student:1.3},
   office_plaza:{office:2,care:1.1}
 };
 const enabled=(eng,id)=>Boolean(eng?.state?.n2?.actorId&&!eng.state.sandboxSpawn?.enabled&&ordinary.has(id)&&!window.GAME_CONFIG?.SCENES?.[id]?.adultOnly);
 const currentPeriod=eng=>[0,1,2].includes(eng?.state?.period)?eng.state.period:0;
 // Align with the county calendar: day 1 is Monday.
 const weekend=eng=>(eng.state.day-1)%7>=5;
 function weight(eng,id,age,job){
   const t=currentPeriod(eng),g=group(job,age),off=weekend(eng),match=placeWeights[id]?.[g]||1;
   let w=rhythm[g][t]*match;
   if(off){
     if(g==='office')w*=id==='office_plaza'?.62:1.35;
     if(g==='student'||g==='flex')w*=1.25;
   }else{
     if(g==='office'&&id==='office_plaza'&&t<2)w*=1.5;
     if(g==='student'&&t===0)w*=.77;
   }
   if(id==='nightmarket'&&g==='market')w*=t===2?2.1:.6;
   if(age>=50){w*=t===0?1.25:t===2?.85:1;}
   if(age>=18&&age<=24){w*=t===1?1.18:t===2?1.12:.87;}
   return Math.max(.22,Math.min(8,w));
 }
 function pickJob(eng,id,age,pool,rng=Math.random){
   if(!enabled(eng,id)||!Array.isArray(pool)||!pool.length)return null;
   const weights=pool.map(j=>weight(eng,id,age,j));
   let cursor=rng()*weights.reduce((a,b)=>a+b,0);
   for(let i=0;i<pool.length;i++){cursor-=weights[i];if(cursor<0)return pool[i];}
   return pool[pool.length-1];
 }
 function hash(value){
   let h=2166136261;
   for(const c of value)h=Math.imul(h^c.charCodeAt(0),16777619);
   return (h>>>0)/4294967296;
 }
 function retain(eng,id,previous,count,opts={}){
   if(!enabled(eng,id)||!Array.isArray(previous)||count<3)return [];
   const s=eng.state,actor=s.n2.actorId,registered=new Set((s.members||[]).map(p=>p?.id));
   const knownOnly=Boolean(opts?.knownOnly);
   // Never insert registered characters into sceneCandidates (their saved identity is canonical),
   // and leave FamilyLife independent children exclusively to its existing synchronizer.
   for(const row of [...(s.friends||[]),...(s.dating||[]),...(s.marriages||[])]){
     registered.add(row?.male?.id);registered.add(row?.female?.id);
   }
   const seen=new Set(),ranked=[];
   for(const p of previous){
     if(!p?.id||seen.has(p.id)||p.id===actor||registered.has(p.id)||p.familyLifeKey||p.age<18||
       p.needsParentConfirm||p.dead||p.deceased||p.arrested||
       ['dead','deceased','archived','arrested','ordained'].includes(p.status)||
       window.MonasticLife?.isUnavailable?.(eng,p.id))continue;
     seen.add(p.id);
     const familiarity=Math.max(0,Math.min(100,Number(s.n2.rapport?.[JSON.stringify([actor,p.id].sort())])||0));
     if(knownOnly&&familiarity<=0)continue;
     const w=weight(eng,id,p.age,p.job);
     // Same-period repeat visits have a stable anchor chosen by a deterministic priority.
     const roll=hash([id,p.id,s.day,currentPeriod(eng)].join('|'));
     // Infrequent occupations are less likely to stay, particularly across long time spans.
     const certainty=familiarity>0?Math.min(.94,.45+w*.12+familiarity*.003):Math.min(.6,w*.16);
     if(roll>=certainty)continue;
     ranked.push({p,score:w*(1+familiarity/22)+roll*.25,known:familiarity>0});
   }
   ranked.sort((a,b)=>b.score-a.score||String(a.p.id).localeCompare(String(b.p.id)));
   // Keep at most two anchors, always leave >=2 openings for fresh faces and specialties.
   return ranked.slice(0,Math.min(count-2,ranked.some(r=>r.known)?2:1)).map(r=>r.p);
 }
 function summary(eng,id){
   if(!enabled(eng,id))return '';
   const sc=window.GAME_CONFIG.SCENES[id],t=currentPeriod(eng);
   const sample=window.GAME_CONFIG.JOBS_BY_SCENE?.[id]||[],scores=new Map();
   for(const job of sample){
     const g=group(job,32);scores.set(g,Math.max(scores.get(g)||0,weight(eng,id,32,job)));
   }
   const common=[...scores.entries()].sort((a,b)=>b[1]-a[1]).slice(0,2).map(([g])=>groups[g]);
   return `${weekend(eng)?'周末':'工作日'}·${timeNames[t]}，常见较活跃人群：${common.join('、')||'街坊居民'}。热闹时段：${(sc.goldenPeriods||[]).map(i=>timeNames[i]).join('、')||'全天'}；熟人可能再次遇见，非固定行程。`;
 }
 // One stamp per supported district, saved and rolled back together with the street.
 const stamp=eng=>`${eng.state.day}:${currentPeriod(eng)}`;
 function stale(eng,id){
   return enabled(eng,id)&&eng.state.scenes?.[id]?.r4ScheduleStamp!==stamp(eng);
 }
 function markRefreshed(eng,id){
   const row=eng.state.scenes?.[id];
   if(enabled(eng,id)&&row&&typeof row==='object')row.r4ScheduleStamp=stamp(eng);
 }
 window.R4TownSchedule={enabled,weight,pickJob,retain,summary,group,weekend,stale,markRefreshed};
})();
