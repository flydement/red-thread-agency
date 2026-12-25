'use strict';
// A5.98 自由场：成人玩法。每位参与者须年满 21 岁、可参加成人玩法，并亲自确认。结算前可以改主意。文字含蓄。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const PLAYS={
    theatre:{name:'夜店互动席',note:'表演者加两三位观众，散场后各自再确认'},
    anon:{name:'匿名安全桌',note:'先用代号交流，愿意的人再各自升级'},
    street:{name:'三街连环',note:'七天内三个街区各一次，再开合成局'},
    late:{name:'迟到的聚会',note:'今天发邀请，随后两天陆续到齐'},
    trip:{name:'旅途加签',note:'同行伴侣先同意，第三人再单独确认'},
    morning:{name:'夜聚翌晨',note:'昨晚留下的人，第二天在家再确认一次'},
    companion:{name:'情人引荐',note:'私密伴侣双方同意后，熟人才进入同一晚'},
    tea:{name:'四户茶会',note:'两条友邻线都到门槛后，四人各自确认'},
    night:{name:'无关系过夜',note:'只记这一晚，不建立交往或婚姻'},
    move:{name:'换场不换人',note:'同一批人换一个地方，要重新确认'},
    doorbell:{name:'门外有人',note:'家里进行时访客按铃，先暂停，再决定加入或结束'},
    expose:{name:'秘密将露',note:'友邻往来接近曝光，可公开、坦白或今晚停止'},
    restart:{name:'换人重来',note:'有人中途离开后，剩下的人可以散场或另约'}
  };
  const free=p=>Boolean(p&&Number.isFinite(p.age)&&p.age>=21&&window.PrivateHistory?.grown?.(p)&&N().playable(p)&&!p.needsParentConfirm);
  const on=e=>Boolean(window.HouseholdRelations?.adults(e));
  const read=p=>{const r=p?.a5FreePlay&&typeof p.a5FreePlay==='object'?p.a5FreePlay:{};return r;};
  function view(){
    const e=E(),a=N()?.actor();
    if(!a||!N().selectedId()||!free(a)||!on(e))return null;
    return {e,a,p:N().profile(a.id),r:read(N().profile(a.id)),day:e.state.day};
  }
  function person(id){return N().lookup(id);}
  function block(c,p,intimate=true){
    if(!free(p))return (p?.name||'对方')+'须年满 21 岁，并且可以参加成人玩法。';
    if(p.id!==c.a.id&&window.FamilyLife?.related?.(c.e,c.a.id,p.id))return '亲属不能参加。';
    if(p.privateDailyIntimacyPreference===false&&intimate)return p.name+'目前不愿意亲密往来。';
    if(N().isNearDeath?.(p.id)||window.A5Trip?.away(p.id)&&p.id!==c.a.id&&!window.A5Trip.away(c.a.id))return p.name+'现在不方便。';
    if(window.A5Memory?.block?.(p.id))return window.A5Memory.block(p.id);
    return '';
  }
  function capOf(c,p){
    const rules=window.AnonymousLedger?.anonRules?.(c.e,p.id);
    const own=Number.isInteger(p.freePlayCap)?p.freePlayCap:null;
    return Math.max(2,Math.min(5,own||rules?.cap||5));
  }
  function partnerOf(c){
    const e=c.e,has=r=>r&&[r.male?.id,r.female?.id].includes(c.a.id);
    const m=(e.state.marriages||[]).find(r=>has(r)&&!e.isMarriageArchived(r));
    const row=m||(e.state.dating||[]).find(has);
    return row?(row.male.id===c.a.id?row.female:row.male):null;
  }
  function crew(c,ids,intimate=true,extra={}){
    const left=new Set(extra.withdrawIds||[]);
    let picked=[...new Set(ids||[])].filter(id=>!left.has(id));
    const partner=partnerOf(c);
    if(extra.partnerSeat==='join'&&partner&&!picked.includes(partner.id))picked.push(partner.id);
    if(extra.partnerSeat==='watch'||extra.partnerSeat==='away')picked=picked.filter(id=>id!==partner?.id);
    const list=[c.a,...picked.map(person)];
    if(list.some(p=>!p))return '有人已经不在。';
    const cap=Math.min(...list.map(p=>capOf(c,p)));
    if(list.length<2||list.length>cap)return '今晚人数超过有人写下的上限 '+cap+' 人。';
    for(const p of list){const no=block(c,p,intimate);if(no)return no;}
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)if(window.FamilyLife?.related?.(c.e,list[i].id,list[j].id))return '有亲缘限制。';
    return list;
  }
  function consented(list,consentIds){
    const want=list.map(p=>p.id).sort().join(','),got=[...new Set(consentIds||[])].sort().join(',');
    return want===got;
  }
  function once(c,key){return c.r[key]===c.day?'今天这项已经做过了。':'';}
  function savePlay(c,key,extra={}){
    c.p.a5FreePlay={...read(c.p),...extra,[key]:c.day};
  }
  function record(c,list){
    const sick=window.M386ExperienceDetails?.healthBlock?.(c.e,list,{confirmLow:true});
    if(sick)return sick;
    const q=window.PrivateHistory.energyQuote(list,5,[c.a]);
    if(q.reason)return q.reason;
    if(c.r.intimateDay===c.day)return '今天已经做过一次亲密结算。';
    if(!window.PrivateHistory.recordMany(c.e,list,{activity:'freeplay'}))return '这次没有记录成功。';
    window.PrivateHistory.chargeEnergy(q);
    c.p.a5FreePlay={...read(c.p),intimateDay:c.day};
    return '';
  }
  function aliasNote(list,extra){
    const hidden=new Set(extra.aliasIds||[]);
    if(!hidden.size)return '';
    return ' '+list.filter(p=>hidden.has(p.id)).map((p,i)=>'代号'+(i+1)).join('、')+'没有公开姓名。';
  }
  function finish(play,ids,consentIds,extra={}){
    const c=view();if(!c)return fail('须年满 21 岁、开启成人剧情，并选择本人。');
    if(!PLAYS[play])return fail('请选择一种玩法。');
    const busy=once(c,play);if(busy&&play!=='late'&&play!=='street'&&play!=='doorbell'&&play!=='restart'&&!(play==='anon'&&extra.upgrade))return fail(busy);
    if(play==='theatre')return theatre(c,ids,consentIds,extra);
    if(play==='anon')return anon(c,ids,consentIds,extra);
    if(play==='street')return street(c,ids,consentIds,extra);
    if(play==='late')return late(c,ids,consentIds,extra);
    if(play==='trip')return trip(c,ids,consentIds,extra);
    if(play==='morning')return morning(c,consentIds,extra);
    if(play==='companion')return companion(c,ids,consentIds,extra);
    if(play==='tea')return tea(c,consentIds,extra);
    if(play==='night')return night(c,ids,consentIds,extra);
    if(play==='move')return move(c,ids,consentIds,extra);
    if(play==='doorbell')return doorbell(c,ids,consentIds,extra);
    if(play==='expose')return exposePlay(c,consentIds,extra);
    if(play==='restart')return restart(c,ids,consentIds,extra);
    return fail('请选择一种玩法。');
  }
  function theatre(c,ids,consentIds,extra={}){
    if(c.e.state.period!==2)return fail('互动席只在晚上开放。');
    const list=crew(c,ids,true,extra);if(typeof list==='string')return fail(list);
    if(list.length<3)return fail('互动席需要表演者之外再有至少两位观众。');
    if(!consented(list,consentIds))return fail('散场后须每个人都再确认一次。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'theatre');
      return {ok:true,msg:'互动席散了。每个人都重新说了愿意，随后各自离开。'+aliasNote(list,extra)};
    },'保存失败，互动席没有生效。');
  }
  function anon(c,ids,consentIds,extra){
    const list=crew(c,ids,Boolean(extra.upgrade),extra);if(typeof list==='string')return fail(list);
    for(const p of list){
      const rules=window.AnonymousLedger?.anonRules?.(c.e,p.id);
      if(rules&&(!rules.willing||!rules.modes?.length))return fail(p.name+'谢绝了匿名桌。');
    }
    if(!extra.upgrade){
      return window.M3VenueInvites.saveAction(c.e,()=>{
        c.p.a5FreePlay={...read(c.p),anonSafe:c.day,anonIds:list.map(p=>p.id)};
        for(const p of list.slice(1))N().gainRapport(p.id,1,{affection:false});
        return {ok:true,msg:'桌上只用代号。安全交流结束，没有人被要求留下真名。'+aliasNote(list,{aliasIds:list.map(p=>p.id)})};
      },'保存失败，匿名桌没有生效。');
    }
    if(!consented(list,consentIds))return fail('升级前须每个人都确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'anon');
      return {ok:true,msg:'愿意升级的人都确认了。灯暗下去，出门后各走各的。'};
    },'保存失败，匿名桌没有生效。');
  }
  function street(c,ids,consentIds,extra={}){
    const scene=c.e.state.currentScene||'';
    if(!scene)return fail('先走到一个街区。');
    const list=crew(c,ids,true,extra);if(typeof list==='string')return fail(list);
    if(list.length<3)return fail('多人街景至少再请两位。');
    if(!consented(list,consentIds))return fail('须每个人都确认。');
    const log=(Array.isArray(c.r.streets)?c.r.streets:[]).filter(r=>r&&c.day-r.day<7);
    if(log.some(r=>r.day===c.day))return fail('今天已经做过街景连环。');
    const scenes=new Set(log.map(r=>r.scene));
    const finale=scenes.size>=3&&!scenes.has(scene)||scenes.size>=2&&!scenes.has(scene)&&log.length>=2;
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      const next=[...log,{day:c.day,scene}].slice(-6);
      savePlay(c,'street',{streets:next});
      return {ok:true,msg:finale||new Set(next.map(r=>r.scene)).size>=3?'三个街区都走过了，今晚合成一局。人都到齐，并且都说了愿意。':'这一街记下了。七天内再走另外两个街区，就能开合成局。'};
    },'保存失败，街景没有生效。');
  }
  function late(c,ids,consentIds,extra){
    const pending=c.r.late&&typeof c.r.late==='object'?c.r.late:null;
    if(extra.step==='invite'){
      if(pending&&c.day-pending.day<3)return fail('已经有一场迟到的聚会在等人。');
      const list=crew(c,ids,false);if(typeof list==='string')return fail(list);
      return window.M3VenueInvites.saveAction(c.e,()=>{
        savePlay(c,'lateInvite',{late:{day:c.day,ids:list.slice(1).map(p=>p.id),arrived:[]}});
        return {ok:true,msg:'邀请已经发出。人可以在随后两天陆续到。'};
      },'保存失败，邀请没有发出。');
    }
    if(!pending||c.day<=pending.day||c.day>pending.day+2)return fail('现在没有可以赴约的迟到聚会。');
    const arrived=[...new Set([...(pending.arrived||[]),...(extra.arriveIds||[])])].filter(id=>pending.ids.includes(id));
    if(extra.step==='arrive'){
      if(!arrived.length)return fail('还没有人到。');
      return window.M3VenueInvites.saveAction(c.e,()=>{
        savePlay(c,'lateArrive',{late:{...pending,arrived}});
        return {ok:true,msg:'到了 '+arrived.length+' 位。人齐了再一起确认。'};
      },'保存失败，到场没有记下。');
    }
    const list=crew(c,arrived,true,extra);if(typeof list==='string')return fail(list);
    if(arrived.length<pending.ids.length)return fail('还有人没到。可以等，也可以只和已到的人确认。');
    if(!consented(list,consentIds))return fail('须已到的每个人都确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'late',{late:null});
      return {ok:true,msg:'迟到的人都到了，并且都说了愿意。门关上以后，谁也没有再看时间。'};
    },'保存失败，聚会没有生效。');
  }
  function trip(c,ids,consentIds,extra={}){
    const t=window.A5Trip?.away?.(c.a.id);
    if(!t?.mate)return fail('旅途加签只在和伴侣同行时开放。');
    const mate=person(t.mate),third=person(ids?.[0]);
    if(!free(mate)||!free(third))return fail('同行伴侣和第三人都须年满 21 岁。');
    const list=crew(c,[mate.id,third.id],true,extra);if(typeof list==='string')return fail(list);
    if(!consented(list,consentIds))return fail('伴侣和第三人都要单独确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'trip');
      return {ok:true,msg:'同行的人先点了头，第三人随后也确认了。旅途住处的灯暗了下来。'};
    },'保存失败，旅途加签没有生效。');
  }
  function morning(c,consentIds,extra){
    const last=c.p.a5Gather;
    if(!last||last.day!==c.day-1||!Array.isArray(last.stayIds)||!last.stayIds.length)return fail('昨晚没有留下的夜聚。');
    if(!window.R4Housing?.active?.(c.p,c.day))return fail('翌晨再聚需要一处住所。');
    const list=crew(c,last.stayIds,extra.stay===true,extra);if(typeof list==='string')return fail(list);
    if(extra.stay&&!consented(list,consentIds))return fail('留下的人都要再确认一次。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(extra.stay){const bad=record(c,list);if(bad)throw Error(bad);}
      else for(const p of list.slice(1))N().gainRapport(p.id,1,{affection:false});
      savePlay(c,'morning');
      return {ok:true,msg:extra.stay?'早上的人都还在，并且都说了愿意。':'大家喝了茶，各自回家。'};
    },'保存失败，翌晨没有生效。');
  }
  function companion(c,ids,consentIds,extra={}){
    const lover=window.PrivateCompanion?.linked?.(c.e,c.a.id)?.[0]?.person;
    const guest=person(ids?.[0]);
    if(!lover||!guest)return fail('需要一位私密伴侣，以及一位被引荐的熟人。');
    if(!N().known(guest.id))return fail('需要先认识被引荐的人。');
    const list=crew(c,[lover.id,guest.id],true,extra);if(typeof list==='string')return fail(list);
    if(!consented(list,consentIds))return fail('你、私密伴侣和被引荐的人都要确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'companion');
      return {ok:true,msg:'私密伴侣先同意引荐，被引荐的人也确认了。这一晚到此淡出。'};
    },'保存失败，引荐没有生效。');
  }
  function tea(c,consentIds,extra={}){
    const rows=(c.e.state.neighborAffairs||[]).filter(n=>n?.participantIds?.includes(c.a.id)&&['secret','exposed','neighbor'].includes(n.status)&&!n.monasticClosed&&(Number(n.affection)||0)>=70);
    if(rows.length<2)return fail('需要两条好感达到 70 的友邻往来。');
    const ids=[...new Set(rows.slice(0,2).flatMap(n=>n.participantIds))].filter(id=>id!==c.a.id);
    for(const id of [...ids]){
      const m=(c.e.state.marriages||[]).find(r=>r&&!c.e.isMarriageArchived(r)&&[r.male?.id,r.female?.id].includes(id));
      const spouse=m&&(m.male.id===id?m.female:m.male);
      if(spouse&&free(spouse)&&!ids.includes(spouse.id)&&spouse.id!==c.a.id)ids.push(spouse.id);
    }
    const list=crew(c,ids,true,extra);if(typeof list==='string')return fail(list);
    if(list.length<3)return fail('茶会需要两条友邻线上的人都在。');
    if(!consented(list,consentIds))return fail('到场的每个人都要各自确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'tea');
      return {ok:true,msg:'两桌茶并到一起。到场的人都确认之后，这一晚淡出。'};
    },'保存失败，茶会没有生效。');
  }
  function night(c,ids,consentIds,extra={}){
    const list=crew(c,ids,true,extra);if(typeof list==='string')return fail(list);
    if(!consented(list,consentIds))return fail('须每个人都确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)return {ok:false,msg:bad};
      savePlay(c,'night',{lastCrew:list.map(p=>p.id),lastScene:'night'});
      return {ok:true,msg:'这一晚只记下经历。没有人因此开始交往或结婚。'+aliasNote(list,extra)};
    },'保存失败，这一晚没有生效。');
  }
  function move(c,ids,consentIds,extra={}){
    const last=Array.isArray(c.r.lastCrew)?c.r.lastCrew.filter(id=>id!==c.a.id):[];
    const use=ids?.length?ids:last;
    if(!use.length)return fail('先有一批已经到过的人，才能换场。');
    const scene=extra.scene==='home'?'家里':'江边';
    const list=crew(c,use,true,extra);if(typeof list==='string')return fail(list);
    if(!consented(list,consentIds))return fail('换场后须每个人都重新确认。');
    if(extra.scene==='home'&&!window.R4Housing?.active?.(c.p,c.day))return fail('换到家里需要一处住所。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'move',{lastCrew:list.map(p=>p.id),lastScene:scene});
      return {ok:true,msg:'人没有换，地方改到'+scene+'。每个人都重新确认了。'+aliasNote(list,extra)};
    },'保存失败，换场没有生效。');
  }
  function pendingDoor(c){const d=c.r.door;return d&&d.day===c.day&&Array.isArray(d.ids)?d:null;}
  function pendingRestart(c){const d=c.r.restartWait;return d&&Array.isArray(d.ids)?d:null;}
  function secretRow(c){
    return (c.e.state.neighborAffairs||[]).find(n=>n?.participantIds?.includes(c.a.id)&&n.status==='secret'&&!n.monasticClosed)||null;
  }
  function doorbell(c,ids,consentIds,extra={}){
    if(once(c,'doorbell')&&!pendingDoor(c))return fail(once(c,'doorbell'));
    const paused=pendingDoor(c);
    if(!paused){
      if(!window.R4Housing?.active?.(c.p,c.day))return fail('门外有人只在家里进行。');
      const list=crew(c,ids,false,extra);if(typeof list==='string')return fail(list);
      if(!consented(list,consentIds))return fail('开始前须每个人都确认。');
      const visitor=person(extra.visitorId)||N().people().find(p=>p.id!==c.a.id&&!list.some(x=>x.id===p.id)&&free(p)&&N().known(p.id));
      if(!visitor)return fail('需要一位可能按铃的访客。');
      if(list.some(p=>p.id===visitor.id))return fail('访客不能已经在屋里。');
      return window.M3VenueInvites.saveAction(c.e,()=>{
        savePlay(c,'doorPause',{door:{day:c.day,ids:list.map(p=>p.id),visitorId:visitor.id}});
        return {ok:true,msg:visitor.name+'在门外按铃。屋里先暂停。暂停后必须重新确认，再决定访客加入继续，或今晚结束。'};
      },'保存失败，门铃没有记下。');
    }
    if(extra.reconfirm!==true)return fail('暂停后必须重新确认。');
    if(extra.step==='end'){
      const list=crew(c,paused.ids.filter(id=>id!==c.a.id),false,extra);if(typeof list==='string')return fail(list);
      if(!consented(list,consentIds))return fail('结束后须原来的每个人都重新确认。');
      return window.M3VenueInvites.saveAction(c.e,()=>{
        savePlay(c,'doorbell',{door:null});
        return {ok:true,msg:'门铃之后，屋里的人重新确认并结束了今晚。没有人被勉强留下。'};
      },'保存失败，今晚没有结束。');
    }
    if(extra.step!=='join')return fail('暂停后请选择访客加入继续，或今晚结束。');
    const visitor=person(paused.visitorId);
    if(!free(visitor))return fail((visitor?.name||'访客')+'须年满 21 岁，并且可以参加成人玩法。');
    const list=crew(c,[...paused.ids.filter(id=>id!==c.a.id),visitor.id],true,extra);if(typeof list==='string')return fail(list);
    if(!consented(list,consentIds))return fail('访客加入后，须每个人都重新确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'doorbell',{door:null,lastCrew:list.map(p=>p.id),lastScene:'home'});
      return {ok:true,msg:'暂停之后，原来的人和访客都重新确认了。门重新关上。'};
    },'保存失败，访客加入没有生效。');
  }
  function exposePlay(c,consentIds,extra={}){
    const row=secretRow(c);
    if(!row)return fail('需要一段尚未公开的友邻往来。');
    const otherId=row.participantIds.find(id=>id!==c.a.id);
    const list=crew(c,[otherId],false,{});if(typeof list==='string')return fail(list);
    const choice=extra.choice;
    if(!['public','confess','stop'].includes(choice))return fail('请选择公开、坦白，或今晚停止。');
    const refused=choice!=='stop'&&!consented(list,consentIds);
    if(choice==='stop'||refused){
      return window.M3VenueInvites.saveAction(c.e,()=>{
        savePlay(c,'expose',{exposeStop:c.day});
        return {ok:true,msg:refused?'有人没有同意公开或坦白。今晚停止，拒绝的人不受罚。':'今晚停止。友邻往来仍未公开，拒绝或喊停的人不受罚。'};
      },'保存失败，今晚没有停住。');
    }
    const api=window.NeighborAffairs;
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const done=choice==='confess'?api?.voluntaryExpose?.(c.e,row.id,c.a.id,{confirmed:true}):api?.radioExpose?.(c.e,row.id);
      if(!done?.ok)return fail(done?.msg||'这次没有公开成功。');
      savePlay(c,'expose');
      return {ok:true,msg:choice==='confess'?'当事人选择坦白。这段友邻往来转为公开记录。':'当事人选择公开。这段友邻往来不再保密。'};
    },'保存失败，公开没有生效。');
  }
  function restart(c,ids,consentIds,extra={}){
    const wait=pendingRestart(c);
    if(wait&&wait.phase==='later'){
      if(c.day<wait.day)return fail('另约的时间还没到。');
      if(extra.step!=='settle')return fail('另约之后，剩下的人可以赴约，离开的人不再被询问。');
      const remain=wait.ids.filter(id=>id!==c.a.id&&id!==wait.leftId);
      const list=crew(c,remain,true,extra);if(typeof list==='string')return fail(list);
      if(list.some(p=>p.id===wait.leftId))return fail('离开的人不再被询问。');
      if(!consented(list,consentIds))return fail('另约后须剩下的每个人都重新确认。');
      return window.M3VenueInvites.saveAction(c.e,()=>{
        const bad=record(c,list);if(bad)throw Error(bad);
        savePlay(c,'restart',{restartWait:null,lastCrew:list.map(p=>p.id)});
        return {ok:true,msg:'另约的时间到了。剩下的人都重新确认，离开的人没有再被问。'};
      },'保存失败，另约没有生效。');
    }
    if(wait&&wait.phase==='paused'&&wait.day===c.day){
      if(extra.reconfirm!==true)return fail('有人离开后，剩下的人必须重新确认。');
      const remain=wait.ids.filter(id=>id!==c.a.id&&id!==wait.leftId);
      if(extra.step==='later'){
        if(remain.length<1)return fail('剩下的人不够另约。可以散场。');
        const list=crew(c,remain,false,extra);if(typeof list==='string')return fail(list);
        if(!consented(list,consentIds))return fail('另约前须剩下的每个人都重新确认。');
        return window.M3VenueInvites.saveAction(c.e,()=>{
          savePlay(c,'restartHold',{restartWait:{day:c.day+1,ids:list.map(p=>p.id),leftId:wait.leftId,phase:'later'}});
          return {ok:true,msg:'剩下的人另约了时间。离开的人不再被询问。'};
        },'保存失败，另约没有记下。');
      }
      if(extra.step!=='end')return fail('有人离开后，请选择散场或另约时间。');
      const list=crew(c,remain,false,extra);if(typeof list==='string')return fail(list);
      if(!consented(list,consentIds))return fail('散场前须剩下的每个人都重新确认。');
      return window.M3VenueInvites.saveAction(c.e,()=>{
        savePlay(c,'restart',{restartWait:null});
        return {ok:true,msg:'有人离开后，剩下的人重新确认并散场。离开的人没有再被问。'};
      },'保存失败，散场没有生效。');
    }
    if(once(c,'restart'))return fail(once(c,'restart'));
    const list=crew(c,ids,false,extra);if(typeof list==='string')return fail(list);
    if(list.length<3)return fail('换人重来需要至少三人，才有人可以中途离开。');
    if(!consented(list,consentIds))return fail('开始前须每个人都确认。');
    const leftId=extra.leaveId||list[list.length-1].id;
    if(leftId===c.a.id||!list.some(p=>p.id===leftId))return fail('请指定一位中途离开的客人。');
    const left=person(leftId);
    return window.M3VenueInvites.saveAction(c.e,()=>{
      savePlay(c,'restartPause',{restartWait:{day:c.day,ids:list.map(p=>p.id),leftId,phase:'paused'}});
      return {ok:true,msg:(left?.name||'有人')+'中途离开。剩下的人先停下，重新确认后可以散场，也可以另约时间。离开的人不再被询问。'};
    },'保存失败，离开没有记下。');
  }
  const available=()=>Boolean(view());
  const summary=()=>available()?Object.keys(PLAYS).length+'种自由场':'';
  function render(body,ui,note=''){
    const c=view(),esc=ui.escapeAttr;
    if(!c){body.innerHTML='<p>自由场须本人年满 21 岁、开启成人剧情，并且可以参加成人玩法。</p>';return;}
    const people=N().people().filter(p=>p.id!==c.a.id&&free(p)&&N().known(p.id)).slice(0,8);
    const door=pendingDoor(c),wait=pendingRestart(c);
    const pending=door?'门铃已响，屋里暂停。须重新确认后，再决定访客加入或今晚结束。':wait?.phase==='paused'?'有人中途离开。剩下的人须重新确认，再决定散场或另约。':wait?.phase==='later'?'已另约时间。离开的人不再被询问。':'';
    body.innerHTML='<section class="a5-free a5-freeplay"><p role="status" data-freeplay-msg>'+esc(note)+'</p><h3>自由场</h3><p class="item-desc">每位参与者须年满 21 岁，并且亲自确认。结算前可以退出。同一天可以先做不记经历的往来，亲密结算每天一次。</p>'+(pending?'<p class="item-desc" data-freeplay-pending>'+esc(pending)+'</p>':'')+'<label class="n2-label">伴侣今晚<select data-freeplay-seat><option value="away">不来</option><option value="watch">旁观</option><option value="join">到场</option></select></label><label class="n2-label">门外访客<select data-freeplay-visitor>'+people.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label><label class="n2-label">中途离开<select data-freeplay-leave>'+people.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label><label class="n2-label">门铃之后<select data-freeplay-door><option value="join">访客加入继续</option><option value="end">今晚结束</option></select></label><label class="n2-label">秘密将露<select data-freeplay-expose><option value="stop">今晚停止</option><option value="confess">坦白</option><option value="public">公开</option></select></label><label class="n2-label">换人之后<select data-freeplay-restart><option value="end">散场</option><option value="later">另约时间</option><option value="settle">赴另约</option></select></label><label class="county-opt"><input type="checkbox" data-freeplay-reconfirm> 暂停后重新确认</label><div class="a5-free-guests">'+people.map(p=>'<label class="county-opt"><input type="checkbox" data-freeplay-guest="'+esc(p.id)+'"> '+esc(p.name)+'<small>'+p.age+' 岁</small></label>').join('')+'</div><div class="a5-tg-list">'+Object.entries(PLAYS).map(([id,p])=>'<button type="button" data-freeplay="'+id+'"><strong>'+p.name+'</strong><small>'+p.note+'</small></button>').join('')+'</div></section>';
    const ids=()=>[...body.querySelectorAll('[data-freeplay-guest]:checked')].map(x=>x.dataset.freeplayGuest);
    for(const b of body.querySelectorAll('[data-freeplay]'))b.onclick=()=>{
      const play=b.dataset.freeplay,picked=ids();
      const extra=play==='late'?(c.r.late?{step:c.r.late.arrived?.length?'settle':'arrive',arriveIds:picked}:{step:'invite'}):play==='anon'?{upgrade:c.r.anonSafe===c.day}:play==='morning'?{stay:true}:play==='move'?{scene:'home'}:{};
      extra.partnerSeat=body.querySelector('[data-freeplay-seat]')?.value||'away';
      extra.aliasIds=play==='anon'?picked:[];
      extra.reconfirm=Boolean(body.querySelector('[data-freeplay-reconfirm]')?.checked);
      extra.visitorId=body.querySelector('[data-freeplay-visitor]')?.value||'';
      if(picked.includes(extra.visitorId))extra.visitorId=people.find(p=>!picked.includes(p.id))?.id||'';
      extra.leaveId=body.querySelector('[data-freeplay-leave]')?.value||'';
      if(!picked.includes(extra.leaveId))extra.leaveId=picked[picked.length-1]||'';
      extra.choice=body.querySelector('[data-freeplay-expose]')?.value||'stop';
      if(play==='doorbell')extra.step=pendingDoor(view()||c)?(body.querySelector('[data-freeplay-door]')?.value||'end'):'start';
      if(play==='restart'){
        const hold=pendingRestart(view()||c);
        extra.step=hold?.phase==='later'?'settle':hold?.phase==='paused'?(body.querySelector('[data-freeplay-restart]')?.value||'end'):'leave';
      }
      const pausedDoor=pendingDoor(view()||c),pausedRestart=pendingRestart(view()||c);
      let consent=play==='doorbell'&&pausedDoor?(extra.step==='join'?[...pausedDoor.ids,pausedDoor.visitorId]:pausedDoor.ids):play==='restart'&&pausedRestart?(pausedRestart.ids||[]).filter(id=>id!==pausedRestart.leftId):play==='expose'?[c.a.id,...((secretRow(view()||c)?.participantIds)||[]).filter(id=>id!==c.a.id)]:[c.a.id,...picked];
      consent=[...new Set(consent.filter(Boolean))];
      const r=finish(play,picked,consent,extra);
      if(r.ok)ui.renderAll();
      render(body,ui,r.msg);
    };
  }
  window.A5FreePlay=Object.freeze({PLAYS,available,summary,finish,render,free});
})();
