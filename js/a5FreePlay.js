'use strict';
// 自由场：成人玩法。每位参与者须年满 18 岁、可参加成人玩法，并亲自确认。结算前可以改主意。文字含蓄。
// 规则在各玩法函数里；界面只从 stage() 取“现在能做什么”，两边共用同一套检查。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const {seg,match,nowCard,row,chosen,people,search}=window.A5Look;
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
    restart:{name:'换人重来',note:'有人中途离开后，剩下的人可以散场或另约'},
    walls:{name:'隔墙有耳',note:'酒店或澡堂进行时隔壁过来，先暂停再一起确认'},
    checkout:{name:'退房将至',note:'套房时间快到，可加时继续或散场'},
    clash:{name:'双线撞期',note:'同一晚两拨人都约了，只能赴一处'},
    rewrite:{name:'规则中改',note:'进行到一半改规矩，须每个人重新确认'},
    watchturn:{name:'旁观改口',note:'旁观的伴侣忽然要加入或喊停'},
    exseat:{name:'旧人同席',note:'旧交往对象出现，可离开或经全员同意留下'},
    rainstay:{name:'雨夜困场',note:'暴雨封路，留下过夜须再确认'},
    phonecall:{name:'电话亮了',note:'进行中电话亮起，先暂停再决定接或不接'},
    ...(window.A5FreeMore?.PLAYS||{})
  };
  // grown() 会挡住仍在读中学或复读的 18–20 岁角色，和夜聚、安排台同一条规则。
  const free=p=>Boolean(p&&Number.isFinite(p.age)&&p.age>=18&&window.PrivateHistory?.grown?.(p)&&N().playable(p)&&!p.needsParentConfirm);
  const on=e=>Boolean(window.HouseholdRelations?.adults(e));
  const read=p=>{const r=p?.a5FreePlay&&typeof p.a5FreePlay==='object'?p.a5FreePlay:{};return r;};
  function view(){
    const e=E(),a=N()?.actor();
    if(!a||!N().selectedId()||!free(a)||!on(e))return null;
    return {e,a,p:N().profile(a.id),r:read(N().profile(a.id)),day:e.state.day};
  }
  function person(id){return N().lookup(id);}
  // remote：隔着电话，不要求两个人在同一处。
  function block(c,p,intimate=true,remote=false){
    if(!free(p))return (p?.name||'对方')+'须年满 18 岁、不在读，并且可以参加成人玩法。';
    if(p.id!==c.a.id&&window.FamilyLife?.related?.(c.e,c.a.id,p.id))return '亲属不能参加。';
    if(p.privateDailyIntimacyPreference===false&&intimate)return p.name+'目前不愿意亲密往来。';
    if(N().isNearDeath?.(p.id)||!remote&&window.A5Trip?.away(p.id)&&p.id!==c.a.id&&!window.A5Trip.away(c.a.id))return p.name+'现在不方便。';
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
    const list=[c.a,...picked.map(id=>extra.people?.find(p=>p.id===id)||person(id))];
    if(list.some(p=>!p))return '有人已经不在。';
    const cap=Math.min(...list.map(p=>capOf(c,p)));
    if(list.length<2||list.length>cap)return '今晚人数超过有人写下的上限 '+cap+' 人。';
    for(const p of list){const no=block(c,p,intimate,extra.remote);if(no)return no;}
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
  // 返回空串才算记录成功；否则返回原因，由 act() 回滚并原样告诉玩家。
  function record(c,list){
    const sick=window.M386ExperienceDetails?.healthBlock?.(c.e,list,{confirmLow:true});
    if(sick)return sick;
    const q=window.PrivateHistory.energyQuote(list,5,[c.a]);
    if(q.reason)return q.reason;
    if(c.r.intimateDay===c.day)return '今天已经做过一次亲密结算。';
    if(!window.PrivateHistory.recordMany(c.e,list,{activity:'freeplay'}))return '这次没有记录成功。';
    window.PrivateHistory.chargeEnergy(q);
    c.p.a5FreePlay={...read(c.p),intimateDay:c.day,lastCrew:list.map(p=>p.id)};
    return '';
  }
  function aliasNote(list,extra){
    const hidden=new Set(extra.aliasIds||[]);
    if(!hidden.size)return '';
    return ' '+list.filter(p=>hidden.has(p.id)).map((p,i)=>'代号'+(i+1)).join('、')+'没有公开姓名。';
  }
  // 所有步骤共用：凑齐名单、逐人确认、原子保存。settle 才记经历。
  function act(c,o){
    const list=crew(c,o.ids,o.intimate!==false,o.extra);if(typeof list==='string')return fail(list);
    if(o.min&&list.length<o.min)return fail(o.need);
    if(o.ask&&!consented(list,o.consent))return fail(o.ask);
    const no=o.check?.(list);if(no)return fail(no);
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(o.fee&&!N().pay(o.fee,c.a.id,{source:'personal',ledger:'gather'}))return fail(o.poor);
      if(o.settle){const bad=record(c,list);if(bad)return fail(bad);}
      o.apply?.(list);
      savePlay(c,o.key,typeof o.save==='function'?o.save(list):o.save);
      return {ok:true,msg:typeof o.msg==='function'?o.msg(list):o.msg};
    },o.err);
  }
  const idsOf=list=>list.map(p=>p.id),others=(c,ids)=>(ids||[]).filter(id=>id!==c.a.id);
  const AGAIN='暂停后必须重新确认。',START='开始前须每个人都确认。';
  function finish(play,ids,consentIds,extra={}){
    const c=view();if(!c)return fail('须年满 18 岁、开启成人剧情，并选择本人。');
    if(!Object.hasOwn(PLAYS,play))return fail('请选择一种玩法。');
    const holdKey=HOLDS[play];
    if(once(c,play)&&!['late','street'].includes(play)&&!(play==='anon'&&extra.upgrade)&&!(holdKey&&pending(c,play)))return fail(once(c,play));
    return RUN[play]?RUN[play](c,ids||[],consentIds||[],extra):window.A5FreeMore.run(CORE,c,play,ids||[],consentIds||[],extra);
  }
  function theatre(c,ids,consent,extra){
    if(c.e.state.period!==2)return fail('互动席只在晚上开放。');
    return act(c,{ids,consent,extra,settle:true,key:'theatre',min:3,need:'互动席需要表演者之外再有至少两位观众。',ask:'散场后须每个人都再确认一次。',
      msg:list=>'互动席散了。每个人都重新说了愿意，随后各自离开。'+aliasNote(list,extra),err:'保存失败，互动席没有生效。'});
  }
  function anon(c,ids,consent,extra){
    const check=list=>{for(const p of list){const rules=window.AnonymousLedger?.anonRules?.(c.e,p.id);if(rules&&(!rules.willing||!rules.modes?.length))return p.name+'谢绝了匿名桌。';}return '';};
    const err='保存失败，匿名桌没有生效。';
    if(extra.upgrade)return act(c,{ids,consent,extra,check,err,settle:true,key:'anon',ask:'升级前须每个人都确认。',msg:'愿意升级的人都确认了。灯暗下去，出门后各走各的。'});
    if(c.r.anonSafe===c.day)return fail('今天已经在匿名桌聊过了。');
    return act(c,{ids,extra,check,err,intimate:false,key:'anonSafe',save:list=>({anonIds:idsOf(list)}),
      apply:list=>{for(const p of list.slice(1))N().gainRapport(p.id,1,{affection:false});},
      msg:list=>'桌上只用代号。安全交流结束，没有人被要求留下真名。'+aliasNote(list,{aliasIds:idsOf(list)})});
  }
  const streetLog=c=>(Array.isArray(c.r.streets)?c.r.streets:[]).filter(r=>r&&c.day-r.day<7);
  function street(c,ids,consent,extra){
    const scene=c.e.state.currentScene||'';if(!scene)return fail('先走到一个街区。');
    const log=streetLog(c);if(log.some(r=>r.day===c.day))return fail('今天已经做过街景连环。');
    const next=[...log,{day:c.day,scene}].slice(-6);
    return act(c,{ids,consent,extra,settle:true,key:'street',min:3,need:'多人街景至少再请两位。',ask:'须每个人都确认。',save:{streets:next},
      msg:new Set(next.map(r=>r.scene)).size>=3?'三个街区都走过了，今晚合成一局。人都到齐，并且都说了愿意。':'这一街记下了。七天内再走另外两个街区，就能开合成局。',err:'保存失败，街景没有生效。'});
  }
  const lateOf=c=>{const d=c.r.late;return d&&typeof d==='object'&&Array.isArray(d.ids)&&c.day-d.day<3?d:null;};
  function late(c,ids,consent,extra){
    const wait=lateOf(c);
    if(extra.step==='invite'){
      if(wait)return fail('已经有一场迟到的聚会在等人。');
      return act(c,{ids,intimate:false,key:'lateInvite',save:list=>({late:{day:c.day,ids:idsOf(list.slice(1)),arrived:[]}}),msg:'邀请已经发出。人可以在随后两天陆续到。',err:'保存失败，邀请没有发出。'});
    }
    if(!wait||c.day<=wait.day)return fail('现在没有可以赴约的迟到聚会。');
    const arrived=[...new Set([...(wait.arrived||[]),...(extra.arriveIds||[])])].filter(id=>wait.ids.includes(id));
    if(!arrived.length)return fail('还没有人到。');
    if(extra.step==='arrive')return window.M3VenueInvites.saveAction(c.e,()=>{
      savePlay(c,'lateArrive',{late:{...wait,arrived}});
      return {ok:true,msg:'到了 '+arrived.length+' 位。可以继续等，也可以只和已到的人确认。'};
    },'保存失败，到场没有记下。');
    return act(c,{ids:arrived,consent,extra,settle:true,key:'late',ask:'须已到的每个人都确认。',save:{late:null},
      msg:(arrived.length<wait.ids.length?'已经到的人':'迟到的人都到了，并且')+'都说了愿意。门关上以后，谁也没有再看时间。',err:'保存失败，聚会没有生效。'});
  }
  function trip(c,ids,consent,extra){
    const mate=window.A5Trip?.away?.(c.a.id)?.mate;if(!mate)return fail('旅途加签只在和伴侣同行时开放。');
    if(!free(person(mate))||!free(person(ids[0])))return fail('同行伴侣和第三人都须年满 18 岁。');
    return act(c,{ids:[mate,ids[0]],consent,extra,settle:true,key:'trip',min:3,need:'还需要一位第三人。',ask:'伴侣和第三人都要单独确认。',msg:'同行的人先点了头，第三人随后也确认了。旅途住处的灯暗了下来。',err:'保存失败，旅途加签没有生效。'});
  }
  const stayed=c=>{const last=c.p.a5Gather;return last&&last.day===c.day-1&&Array.isArray(last.stayIds)?last.stayIds:[];};
  function morning(c,ids,consent,extra){
    const stay=extra.stay===true;
    if(!stayed(c).length)return fail('昨晚没有留下的夜聚。');
    if(!home(c))return fail('翌晨再聚需要一处住所。');
    return act(c,{ids:stayed(c),consent,extra,intimate:stay,settle:stay,key:'morning',ask:stay?'留下的人都要再确认一次。':'',
      apply:list=>{if(!stay)for(const p of list.slice(1))N().gainRapport(p.id,1,{affection:false});},
      msg:stay?'早上的人都还在，并且都说了愿意。':'大家喝了茶，各自回家。',err:'保存失败，翌晨没有生效。'});
  }
  const lover=c=>window.PrivateCompanion?.linked?.(c.e,c.a.id)?.[0]?.person;
  function companion(c,ids,consent,extra){
    const mate=lover(c),guest=person(ids[0]);
    if(!mate||!guest)return fail('需要一位私密伴侣，以及一位被引荐的熟人。');
    if(!N().known(guest.id))return fail('需要先认识被引荐的人。');
    return act(c,{ids:[mate.id,guest.id],consent,extra,settle:true,key:'companion',min:3,need:'被引荐的人不能是私密伴侣本人。',ask:'你、私密伴侣和被引荐的人都要确认。',msg:'私密伴侣先同意引荐，被引荐的人也确认了。这一晚到此淡出。',err:'保存失败，引荐没有生效。'});
  }
  function teaIds(c){
    const rows=(c.e.state.neighborAffairs||[]).filter(n=>n?.participantIds?.includes(c.a.id)&&['secret','exposed','neighbor'].includes(n.status)&&!n.monasticClosed&&(Number(n.affection)||0)>=70);
    if(rows.length<2)return [];
    const ids=[...new Set(rows.slice(0,2).flatMap(n=>n.participantIds))].filter(id=>id!==c.a.id);
    for(const id of [...ids]){
      const m=(c.e.state.marriages||[]).find(r=>r&&!c.e.isMarriageArchived(r)&&[r.male?.id,r.female?.id].includes(id));
      const spouse=m&&(m.male.id===id?m.female:m.male);
      if(spouse&&free(spouse)&&!ids.includes(spouse.id)&&spouse.id!==c.a.id)ids.push(spouse.id);
    }
    return ids;
  }
  function tea(c,ids,consent,extra){
    const all=teaIds(c);if(!all.length)return fail('需要两条好感达到 70 的友邻往来。');
    return act(c,{ids:all,consent,extra,settle:true,key:'tea',min:3,need:'茶会需要两条友邻线上的人都在。',ask:'到场的每个人都要各自确认。',msg:'两桌茶并到一起。到场的人都确认之后，这一晚淡出。',err:'保存失败，茶会没有生效。'});
  }
  function night(c,ids,consent,extra){
    return act(c,{ids,consent,extra,settle:true,key:'night',ask:'须每个人都确认。',save:list=>({lastCrew:idsOf(list),lastScene:'night'}),
      msg:list=>'这一晚只记下经历。没有人因此开始交往或结婚。'+aliasNote(list,extra),err:'保存失败，这一晚没有生效。'});
  }
  const lastCrew=c=>Array.isArray(c.r.lastCrew)?others(c,c.r.lastCrew):[];
  function move(c,ids,consent,extra){
    const use=ids.length?ids:lastCrew(c),scene=extra.scene==='home'?'家里':'江边';
    if(!use.length)return fail('先有一批已经到过的人，才能换场。');
    return act(c,{ids:use,consent,extra,settle:true,key:'move',ask:'换场后须每个人都重新确认。',check:()=>extra.scene==='home'&&!home(c)?'换到家里需要一处住所。':'',
      save:list=>({lastCrew:idsOf(list),lastScene:scene}),msg:list=>'人没有换，地方改到'+scene+'。每个人都重新确认了。'+aliasNote(list,extra),err:'保存失败，换场没有生效。'});
  }
  const home=c=>Boolean(window.R4Housing?.active?.(c.p,c.day));
  // 会被打断的玩法：先开始，再暂停，最后重新确认。暂停状态只在当天有效；另约、改期除外。
  const HOLDS={doorbell:'door',restart:'restartWait',walls:'wallsHold',checkout:'checkoutHold',clash:'clashHold',rewrite:'rewriteHold',watchturn:'watchHold',exseat:'exHold',rainstay:'rainHold',phonecall:'phoneHold'};
  function pending(c,play){const d=c.r[HOLDS[play]];return d&&Array.isArray(d.ids)&&(d.day===c.day||d.phase==='later')?d:null;}
  function secretRow(c){
    return (c.e.state.neighborAffairs||[]).find(n=>n?.participantIds?.includes(c.a.id)&&n.status==='secret'&&!n.monasticClosed)||null;
  }
  function outsider(c,list,id){
    return person(id)||N().people().find(p=>p.id!==c.a.id&&!list.some(x=>x.id===p.id)&&free(p)&&N().known(p.id));
  }
  function doorbell(c,ids,consent,extra){
    const wait=pending(c,'doorbell');
    if(!wait){
      if(!home(c))return fail('门外有人只在家里进行。');
      let visitor;
      return act(c,{ids,consent,extra,intimate:false,key:'doorPause',ask:START,check:list=>{visitor=outsider(c,list,extra.visitorId);return !visitor?'需要一位可能按铃的访客。':list.some(p=>p.id===visitor.id)?'访客不能已经在屋里。':'';},
        save:list=>({door:{day:c.day,ids:idsOf(list),visitorId:visitor.id}}),msg:()=>visitor.name+'在门外按铃。屋里先暂停。暂停后必须重新确认，再决定访客加入继续，或今晚结束。',err:'保存失败，门铃没有记下。'});
    }
    if(extra.reconfirm!==true)return fail(AGAIN);
    if(extra.step==='end')return act(c,{ids:others(c,wait.ids),consent,extra,intimate:false,key:'doorbell',ask:'结束后须原来的每个人都重新确认。',save:{door:null},msg:'门铃之后，屋里的人重新确认并结束了今晚。没有人被勉强留下。',err:'保存失败，今晚没有结束。'});
    if(extra.step!=='join')return fail('暂停后请选择访客加入继续，或今晚结束。');
    return act(c,{ids:[...others(c,wait.ids),wait.visitorId],consent,extra,settle:true,key:'doorbell',ask:'访客加入后，须每个人都重新确认。',save:list=>({door:null,lastCrew:idsOf(list),lastScene:'home'}),msg:'暂停之后，原来的人和访客都重新确认了。门重新关上。',err:'保存失败，访客加入没有生效。'});
  }
  function expose(c,ids,consent,extra){
    const row=secretRow(c);if(!row)return fail('需要一段尚未公开的友邻往来。');
    const list=crew(c,others(c,row.participantIds).slice(0,1),false,{});if(typeof list==='string')return fail(list);
    const choice=extra.choice;if(!['public','confess','stop'].includes(choice))return fail('请选择公开、坦白，或今晚停止。');
    const refused=choice!=='stop'&&!consented(list,consent);
    if(choice==='stop'||refused)return window.M3VenueInvites.saveAction(c.e,()=>{
      savePlay(c,'expose',{exposeStop:c.day});
      return {ok:true,msg:refused?'有人没有同意公开或坦白。今晚停止，拒绝的人不受罚。':'今晚停止。友邻往来仍未公开，拒绝或喊停的人不受罚。'};
    },'保存失败，今晚没有停住。');
    const api=window.NeighborAffairs;
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const done=choice==='confess'?api?.voluntaryExpose?.(c.e,row.id,c.a.id,{confirmed:true}):api?.radioExpose?.(c.e,row.id);
      if(!done?.ok)return fail(done?.msg||'这次没有公开成功。');
      savePlay(c,'expose');
      return {ok:true,msg:choice==='confess'?'当事人选择坦白。这段友邻往来转为公开记录。':'当事人选择公开。这段友邻往来不再保密。'};
    },'保存失败，公开没有生效。');
  }
  // 另约或改期的人可能一直凑不齐，允许直接作罢，免得这项玩法永远卡住。
  function drop(c,play){
    return window.M3VenueInvites.saveAction(c.e,()=>{
      savePlay(c,play+'Drop',{[HOLDS[play]]:null});
      return {ok:true,msg:'这次约定作罢，没有人受罚。'};
    },'保存失败，约定没有取消。');
  }
  function restart(c,ids,consent,extra){
    const wait=pending(c,'restart'),remain=wait?others(c,wait.ids).filter(id=>id!==wait.leftId):[];
    if(wait?.phase==='later'){
      if(extra.step==='drop')return drop(c,'restart');
      if(c.day<wait.day)return fail('另约的时间还没到。');
      if(extra.step!=='settle')return fail('另约之后，剩下的人可以赴约，离开的人不再被询问。');
      return act(c,{ids:remain,consent,extra,settle:true,key:'restart',ask:'另约后须剩下的每个人都重新确认。',check:list=>list.some(p=>p.id===wait.leftId)?'离开的人不再被询问。':'',
        save:list=>({restartWait:null,lastCrew:idsOf(list)}),msg:'另约的时间到了。剩下的人都重新确认，离开的人没有再被问。',err:'保存失败，另约没有生效。'});
    }
    if(wait){
      if(extra.reconfirm!==true)return fail('有人离开后，剩下的人必须重新确认。');
      if(extra.step==='later')return act(c,{ids:remain,consent,extra,intimate:false,key:'restartHold',ask:'另约前须剩下的每个人都重新确认。',
        save:list=>({restartWait:{day:c.day+1,ids:idsOf(list),leftId:wait.leftId,phase:'later'}}),msg:'剩下的人另约了时间。离开的人不再被询问。',err:'保存失败，另约没有记下。'});
      if(extra.step!=='end')return fail('有人离开后，请选择散场或另约时间。');
      return act(c,{ids:remain,consent,extra,intimate:false,key:'restart',ask:'散场前须剩下的每个人都重新确认。',save:{restartWait:null},msg:'有人离开后，剩下的人重新确认并散场。离开的人没有再被问。',err:'保存失败，散场没有生效。'});
    }
    const leftOf=list=>extra.leaveId||list[list.length-1].id;
    return act(c,{ids,consent,extra,intimate:false,key:'restartPause',min:3,need:'换人重来需要至少三人，才有人可以中途离开。',ask:START,
      check:list=>leftOf(list)===c.a.id||!list.some(p=>p.id===leftOf(list))?'请指定一位中途离开的客人。':'',
      save:list=>({restartWait:{day:c.day,ids:idsOf(list),leftId:leftOf(list),phase:'paused'}}),
      msg:list=>(person(leftOf(list))?.name||'有人')+'中途离开。剩下的人先停下，重新确认后可以散场，也可以另约时间。离开的人不再被询问。',err:'保存失败，离开没有记下。'});
  }
  function walls(c,ids,consent,extra){
    const wait=pending(c,'walls');
    if(!wait){
      if(!['hotel','bath','bathhouse'].includes(extra.scene||c.e.state.currentScene||''))return fail('隔墙有耳只在酒店或澡堂进行。');
      let next=[];
      return act(c,{ids,consent,extra,intimate:false,key:'wallsPause',ask:START,check:list=>{
        next=[...new Set(extra.neighborIds||(extra.visitorId?[extra.visitorId]:[]))].map(person).filter(Boolean);
        if(!next.length)next=[outsider(c,list)].filter(Boolean);
        return !next.length?'需要隔壁有人可以过来。':next.some(p=>list.some(x=>x.id===p.id))?'隔壁的人不能已经在屋里。':next.map(p=>block(c,p,false)).find(Boolean)||'';
      },save:list=>({wallsHold:{day:c.day,ids:idsOf(list),neighborIds:idsOf(next)}}),msg:()=>next.map(p=>p.name).join('、')+'从隔壁过来。屋里先暂停。暂停后必须重新确认，隔壁的人可以一起参加，或今晚结束。',err:'保存失败，隔壁来人没有记下。'});
    }
    if(extra.reconfirm!==true)return fail(AGAIN);
    if(extra.step==='end')return act(c,{ids:others(c,wait.ids),consent,extra,intimate:false,key:'walls',ask:'结束后须原来的每个人都重新确认。',save:{wallsHold:null},msg:'隔壁来人之后，原来的人重新确认并结束了今晚。没有人被勉强留下。',err:'保存失败，今晚没有结束。'});
    if(extra.step!=='join')return fail('暂停后请选择隔壁的人一起参加，或今晚结束。');
    return act(c,{ids:[...others(c,wait.ids),...(wait.neighborIds||[])],consent,extra,settle:true,key:'walls',ask:'隔壁的人加入后，须每个人都重新确认。',
      save:list=>({wallsHold:null,lastCrew:idsOf(list),lastScene:c.e.state.currentScene||'hotel'}),msg:'暂停之后，原来的人和隔壁过来的人都重新确认了。这一晚一起继续。',err:'保存失败，隔壁加入没有生效。'});
  }
  function checkout(c,ids,consent,extra){
    const wait=pending(c,'checkout');
    if(!wait){
      if((extra.scene||c.e.state.currentScene||'')!=='hotel')return fail('退房将至只在酒店套房进行。');
      return act(c,{ids,consent,extra,intimate:false,key:'checkoutPause',ask:START,save:list=>({checkoutHold:{day:c.day,ids:idsOf(list)}}),msg:'退房时间快到了。屋里先暂停。暂停后必须重新确认，再决定加时继续，或散场。',err:'保存失败，退房提醒没有记下。'});
    }
    if(extra.reconfirm!==true)return fail(AGAIN);
    const base={ids:others(c,wait.ids),consent,extra,key:'checkout'};
    if(extra.step==='leave'||extra.step==='end'){
      return act(c,{...base,intimate:false,ask:'散场前须留下的每个人都重新确认。',save:{checkoutHold:null},msg:'没有加时。留下的人重新确认后散场。中途离开的人不受罚。',err:'保存失败，散场没有生效。'});
    }
    if(extra.step!=='extend')return fail('暂停后请选择加时继续，或散场。');
    if(c.p.personalBalance<EXTEND)return fail('个人钱包不够支付加时房费。');
    return act(c,{...base,settle:true,fee:EXTEND,poor:'个人钱包不够支付加时房费。',ask:'加时后须留下的每个人都重新确认。',save:list=>({checkoutHold:null,lastCrew:idsOf(list),lastScene:'hotel'}),msg:'加时房费已付。留下的人都重新确认了。中途离开的人不受罚。',err:'保存失败，加时没有生效。'});
  }
  const EXTEND=80;
  function clash(c,ids,consent,extra){
    const wait=pending(c,'clash'),err='保存失败，撞期没有生效。';
    if(wait?.phase==='later'){
      if(extra.step==='drop')return drop(c,'clash');
      if(c.day<wait.day)return fail('改期的时间还没到。');
      if(extra.step!=='settle')return fail('改期之后，另一拨人可以赴约。拒绝改期的人不再被询问。');
      return act(c,{ids:others(c,wait.otherIds),consent,extra,settle:true,key:'clash',ask:'改期赴约须每个人都确认。',save:list=>({clashHold:null,lastCrew:idsOf(list)}),msg:'改期的人都到了，并且都说了愿意。拒绝改期的人没有被追问。',err:'保存失败，改期没有生效。'});
    }
    if(!wait){
      let there;
      return act(c,{ids,consent,extra,intimate:false,key:'clashInvite',ask:'发出撞期之前，先到的这一拨须确认。',check:list=>{
        const next=[...new Set(extra.otherIds||[])].filter(id=>!list.some(p=>p.id===id));
        if(!next.length)return '需要另一拨今晚也约了的人。';
        there=crew(c,next,false,{});return typeof there==='string'?there:'';
      },save:list=>({clashHold:{day:c.day,phase:'invite',ids:idsOf(list),otherIds:idsOf(there)}}),msg:'两拨人都约了今晚。只能赴一处。没被选中的人可以改期，也可以拒绝，拒绝不受罚。',err:'保存失败，撞期没有记下。'});
    }
    if(!['refuse','later',undefined,''].includes(extra.otherChoice))return fail('另一拨人可以改期，也可以拒绝。');
    const [chosen,other]=extra.pick==='there'?[wait.otherIds,wait.ids]:[wait.ids,wait.otherIds],later=extra.otherChoice==='later';
    return act(c,{ids:others(c,chosen),consent,extra,settle:true,key:later?'clashHoldDay':'clash',ask:'赴约的每个人都要确认。',err,
      save:list=>later?{clashHold:{day:c.day+1,phase:'later',ids:chosen,otherIds:other}}:{clashHold:null,lastCrew:idsOf(list)},
      msg:later?'今晚赴了一处。另一拨人改到明天，拒绝的人不受罚。':'今晚赴了一处。另一拨人没有被勉强改期，拒绝的人不受罚。'});
  }
  function rewrite(c,ids,consent,extra){
    const wait=pending(c,'rewrite'),err='保存失败，改规矩没有生效。';
    if(!wait)return act(c,{ids,consent,extra,intimate:false,key:'rewritePause',ask:START,save:list=>({rewriteHold:{day:c.day,ids:idsOf(list)}}),msg:'进行到一半，有人提出改今晚的规矩。先暂停。新规矩须每个人重新确认。',err:'保存失败，改规矩没有记下。'});
    if(extra.reconfirm!==true)return fail('改规矩后必须重新确认。');
    const next=others(c,wait.ids),keep=extra.rule==='keep';
    if(extra.step==='end'||keep)return act(c,{ids:next,consent,extra,err,intimate:keep,settle:keep,key:'rewrite',ask:'维持原样或散场前，须每个人都重新确认。',save:{rewriteHold:null},
      msg:keep?'有人不同意新规矩。今晚维持原样，不同意的人不受罚。':'新规矩没有通过。今晚散场，拒绝的人不受罚。'});
    if(extra.rule==='add'){
      const add=person(extra.addId||extra.visitorId);if(!add||wait.ids.includes(add.id))return fail('加人需要指定一位新来的人。');
      next.push(add.id);
    }
    return act(c,{ids:next,consent,extra,err,settle:true,key:'rewrite',ask:'新规矩须每个人都重新确认。',check:()=>extra.rule==='move'&&extra.scene==='home'&&!home(c)?'换到家里需要一处住所。':'',
      save:list=>({rewriteHold:null,lastCrew:idsOf(list)}),msg:'新规矩通过了。每个人都重新确认。'});
  }
  function watchturn(c,ids,consent,extra){
    const wait=pending(c,'watchturn');
    if(!wait){
      const partner=partnerOf(c);if(!free(partner))return fail('旁观改口需要一位年满 18 岁的现任伴侣。');
      return act(c,{ids,consent,extra:{...extra,partnerSeat:'watch'},intimate:false,key:'watchPause',ask:'开始前须到场的每个人都确认。',save:list=>({watchHold:{day:c.day,ids:idsOf(list),partnerId:partner.id}}),
        msg:partner.name+'原本只旁观，忽然开口。先暂停。改口后须每个人重新确认。',err:'保存失败，旁观改口没有记下。'});
    }
    if(extra.reconfirm!==true)return fail('旁观者改口后，必须重新确认。');
    const base={ids:others(c,wait.ids),consent,extra:{partnerSeat:'watch'},key:'watchturn',save:{watchHold:null}};
    if(extra.watchChoice==='stop'||extra.step==='end')return act(c,{...base,intimate:false,ask:'喊停后须到场的每个人都重新确认。',msg:'旁观的伴侣喊停。今晚结束，喊停的人不受罚。',err:'保存失败，喊停没有生效。'});
    if(extra.watchChoice==='stay')return act(c,{...base,settle:true,ask:'继续旁观前，须到场的每个人都重新确认。',msg:'旁观的伴侣选择继续看，也可以先走。到场的人都重新确认了。',err:'保存失败，旁观没有生效。'});
    if(extra.watchChoice!=='join')return fail('旁观者改口后，请选择加入、继续旁观，或今晚停止。');
    return act(c,{...base,ids:[...base.ids,wait.partnerId],extra:{},settle:true,ask:'伴侣加入后，须每个人都重新确认。',save:list=>({watchHold:null,lastCrew:idsOf(list)}),msg:'旁观的伴侣加入了。每个人都重新确认。',err:'保存失败，旁观改口没有生效。'});
  }
  function exseat(c,ids,consent,extra){
    const wait=pending(c,'exseat');
    if(!wait){
      let ex;
      return act(c,{ids,consent,extra,intimate:false,key:'exPause',ask:START,check:list=>{
        ex=outsider(c,list,extra.exId||extra.visitorId);
        return !ex?'需要一位可能同席的旧交往对象。':list.some(p=>p.id===ex.id)?'旧人不能已经在这一局里。':partnerOf(c)?.id===ex.id?'现任伴侣不是旧人同席里的旧人。':block(c,ex,false);
      },save:list=>({exHold:{day:c.day,ids:idsOf(list),exId:ex.id}}),msg:()=>ex.name+'出现在同一场所。先暂停。旧人可以离开，也可以在全员同意后留下。',err:'保存失败，旧人出现没有记下。'});
    }
    if(extra.reconfirm!==true)return fail('旧人出现后，必须重新确认。');
    const base={ids:others(c,wait.ids),extra,settle:true,key:'exseat'};
    // 旧人自己没有点头，就当作离开。
    if(extra.exChoice!=='stay'||!consent.includes(wait.exId))return act(c,{...base,consent:consent.filter(id=>id!==wait.exId),ask:'旧人离开后，须原来的每个人都重新确认。',save:{exHold:null},msg:'旧人离开了，没有被强迫留下。原来的人都重新确认。',err:'保存失败，旧人离开没有生效。'});
    return act(c,{...base,ids:[...base.ids,wait.exId],consent,ask:'旧人留下须每个人都重新确认。',save:list=>({exHold:null,lastCrew:idsOf(list)}),msg:'全员同意后，旧人留下。每个人都重新确认。',err:'保存失败，旧人留下没有生效。'});
  }
  function rainstay(c,ids,consent,extra){
    const wait=pending(c,'rainstay');
    if(!wait)return act(c,{ids,consent,extra,intimate:false,key:'rainPause',ask:START,save:list=>({rainHold:{day:c.day,ids:idsOf(list)}}),msg:'散场时暴雨封路。可以各自等雨停，也可以留下过夜。留下须再确认。',err:'保存失败，雨夜没有记下。'});
    if(extra.reconfirm!==true)return fail('雨夜留下前必须重新确认。');
    if(extra.rainChoice==='wait'||extra.step==='wait')return window.M3VenueInvites.saveAction(c.e,()=>{
      savePlay(c,'rainstay',{rainHold:null});
      return {ok:true,msg:'大家等雨停再走。不愿留下的人不受罚。'};
    },'保存失败，等雨没有生效。');
    if(extra.rainChoice!=='stay')return fail('请选择留下过夜，或等雨停。');
    const gone=new Set(extra.withdrawIds||[]);
    return act(c,{ids:others(c,wait.ids),consent:consent.filter(id=>wait.ids.includes(id)&&!gone.has(id)),extra,settle:true,key:'rainstay',ask:'留下过夜须留下的每个人都再确认一次。',
      save:list=>({rainHold:null,lastCrew:idsOf(list)}),msg:'愿意留下的人都重新确认了。'+(gone.size?'等雨的人已经离开，不受罚。':''),err:'保存失败，雨夜留下没有生效。'});
  }
  function phonecall(c,ids,consent,extra){
    const wait=pending(c,'phonecall');
    if(!wait)return act(c,{ids,consent,extra,intimate:false,key:'phonePause',ask:START,save:list=>({phoneHold:{day:c.day,ids:idsOf(list)}}),msg:'有人的电话亮了。屋里先暂停。暂停后必须重新确认，再决定先接、稍后回，或今晚结束。',err:'保存失败，来电没有记下。'});
    if(extra.reconfirm!==true)return fail(AGAIN);
    const base={ids:others(c,wait.ids),consent,extra,key:'phonecall',ask:'来电之后须每个人都重新确认。'};
    if(extra.phoneChoice==='end'||extra.step==='end')return act(c,{...base,intimate:false,save:{phoneHold:null},msg:'电话之后，今晚结束。不接电话的人不受罚。',err:'保存失败，今晚没有结束。'});
    if(!['answer','later'].includes(extra.phoneChoice))return fail('暂停后请选择先接、稍后回，或今晚结束。');
    return act(c,{...base,settle:true,save:list=>({phoneHold:null,lastCrew:idsOf(list)}),msg:extra.phoneChoice==='answer'?'电话先接了。回来以后，每个人都重新确认。':'电话稍后回。屋里的人都重新确认，继续今晚。',err:'保存失败，来电之后没有生效。'});
  }
  const RUN={theatre,anon,street,late,trip,morning,companion,tea,night,move,doorbell,expose,restart,walls,checkout,clash,rewrite,watchturn,exseat,rainstay,phonecall};
  const CORE={act,block,partnerOf,home,savePlay,seg};
  const available=()=>Boolean(view());
  const summary=()=>available()?Object.keys(PLAYS).length+'种自由场':'';

  // ---- 界面 ----
  const GROUPS=[['今晚就能开',['night','theatre','anon','move','companion','tea','morning','trip']],['中途打断',['doorbell','walls','checkout','rainstay','phonecall','rewrite','watchturn','exseat','restart','clash','expose']],['要分几天',['street','late']]];
  // A5.186 “慢慢玩”按人数和玩法分开；没有登记的新玩法先放进“两人慢热”，不会漏掉。
  if(window.A5FreeMore){
    const has=id=>Object.hasOwn(window.A5FreeMore.PLAYS,id),duel=['cards','slowdance','edge','pairs','candle','lock','fist'],party=['dare','blind','dice','box','auction','blackout','vote'],days=['cast','wish','inn','call','cruise','letters'];
    const placed=new Set([...duel,...party,...days]);
    GROUPS.find(g=>g[0]==='要分几天')[1].push(...days.filter(has));
    GROUPS.push(['两人慢热',Object.keys(window.A5FreeMore.PLAYS).filter(id=>!placed.has(id)).sort((x,y)=>(y==='evening')-(x==='evening'))],['两人较量',duel.filter(has)],['多人夜局',party.filter(has)]);
  }
  const playIds=GROUPS.flatMap(g=>g[1]);
  function continuations(c=view()){
    if(!c)return [];
    const rows=[];
    for(const id of playIds){
      const hold=HOLDS[id]&&pending(c,id);
      const late=id==='late'&&lateOf(c);
      const more=!RUN[id]&&!once(c,id)&&window.A5FreeMore?.continuing(c,id,CORE);
      if(!hold&&!late&&!more)continue;
      const due=hold?.phase==='later'?hold.day:late?late.day+1:0;
      const note=due>c.day?'第 '+due+' 天赴约':hold?'等你重新确认':late?'查看到场情况':'继续上次的安排';
      rows.push({id,label:PLAYS[id].name,note,later:due>c.day});
    }
    return rows;
  }
  const names=ids=>ids.map(id=>person(id)?.name||'已离开的人').join('、');
  // 一种玩法此刻的样子：why 不能开的原因；pick 需要勾人；seat 可选伴侣位置；select 需要指定一人；
  // tick 可勾的名单（中途离开或已到场）；acts 可按的选择。acts 的 ids 是请求确认的人，send 是交给规则的人（默认相同）。
  function stage(c,play,st){
    const wait=HOLDS[play]?pending(c,play):null,mine=others(c,wait?.ids),ids=st.ids,partner=partnerOf(c),X=(name,note,extra,o={})=>({name,note,extra,ids,settle:true,...o}),end=(name,note,extra,o={})=>X(name,note,extra,{settle:false,...o});
    const done=once(c,play);
    if(!wait&&done&&play!=='late')return {why:'今天做过了'};
    if(!RUN[play])return {acts:[],...window.A5FreeMore.stage(CORE,c,play,st)};
    const begin=(o={})=>({pick:o.min||1,seat:play!=='watchturn',...o,acts:[end('请每个人确认并开始','开始后会暂停一次，再决定怎么收场',{visitorId:st.other,neighborIds:st.other?[st.other]:undefined,otherIds:[st.other],exId:st.other,leaveId:st.leave,scene:st.scene})]});
    const back=(text,acts,o={})=>({wait,text,again:true,...o,acts:acts.map(a=>({ids:mine,...a,ids:a.ids===ids?mine:a.ids}))});
    switch(play){
      case 'theatre':return c.e.state.period!==2?{why:'只在晚上开放'}:{pick:2,seat:true,acts:[X('请每个人确认并开场','每人经历 +1',{})]};
      case 'night':return {pick:1,seat:true,acts:[X('请每个人确认','只记这一晚，每人经历 +1',{}),X('用代号，不公开姓名','同样每人经历 +1',{aliasIds:ids})]};
      case 'anon':{
        if(c.r.anonSafe!==c.day)return {pick:1,seat:true,acts:[end('坐下聊聊，只用代号','不记经历，熟悉度 +1',{})]};
        const table=others(c,c.r.anonIds);
        return {text:'安全交流已经结束。愿意升级的人可以留下，其他人先走。',tick:{key:'gone',label:'谁先走',ids:table},acts:[X('留下的人各自确认升级','每人经历 +1',{upgrade:true,withdrawIds:st.gone},{ids:table})]};
      }
      case 'street':{
        const log=streetLog(c),scene=c.e.state.currentScene,cfg=window.GAME_CONFIG?.SCENES?.[scene];
        if(!scene)return {why:'先走到一个街区'};if(log.some(r=>r.day===c.day))return {why:'今天做过了'};
        return {text:'七天内走过 '+new Set(log.map(r=>r.scene)).size+' / 3 个街区，现在在'+(cfg?.shortName||cfg?.name||'街上')+'。',pick:2,seat:true,acts:[X('请每个人确认，记下这一街','每人经历 +1',{})]};
      }
      case 'late':{
        const d=lateOf(c);
        if(!d)return {pick:1,acts:[end('发出邀请','随后两天陆续到，不记经历',{step:'invite'})]};
        if(d.day===c.day)return {text:'已邀请'+names(d.ids)+'。明天起陆续到。',acts:[]};
        const come=[...new Set([...(d.arrived||[]),...st.come])].filter(id=>d.ids.includes(id)),left=d.ids.filter(id=>!(d.arrived||[]).includes(id));
        return {text:'第 '+(d.day+2)+' 天前有效。已到：'+(d.arrived?.length?names(d.arrived):'还没有人')+'。',tick:left.length?{key:'come',label:'今天谁到了',ids:left}:null,acts:[...(left.length?[end('记下今天到的人','继续等其他人',{step:'arrive',arriveIds:come},{ids:st.come,need:'先勾选今天到的人'})]:[]),X(come.length<d.ids.length?'只和已到的人确认':'人齐了，请每个人确认','每人经历 +1',{step:'settle',arriveIds:come},{ids:come})]};
      }
      case 'trip':{
        const mate=window.A5Trip?.away?.(c.a.id)?.mate;if(!mate)return {why:'和伴侣一起旅行时开放'};
        return {fixed:[mate],pick:1,only:true,acts:[X('先问伴侣，再问第三人','每人经历 +1',{},{ids:[mate,...ids],send:ids})]};
      }
      case 'companion':{
        const mate=lover(c);if(!mate)return {why:'需要一位私密伴侣'};
        return {fixed:[mate.id],pick:1,only:true,acts:[X('请每个人确认引荐','每人经历 +1',{},{ids:[mate.id,...ids],send:ids})]};
      }
      case 'morning':{
        const list=stayed(c);if(!list.length)return {why:'昨晚没有留下的夜聚'};if(!home(c))return {why:'需要一处住所'};
        return {fixed:list,acts:[X('请留下的人再确认一次','每人经历 +1',{stay:true},{ids:list}),end('一起喝杯茶再走','不记经历，熟悉度 +1',{stay:false},{ids:list})]};
      }
      case 'tea':{const list=teaIds(c);return list.length?{fixed:list,acts:[X('请到场的人各自确认','每人经历 +1',{},{ids:list})]}:{why:'需要两条好感 70 的友邻往来'};}
      case 'move':{
        const list=lastCrew(c);if(!list.length)return {why:'先有一批到过的人'};
        return {fixed:list,acts:[X('换到江边','每人经历 +1',{scene:'river'},{ids:list}),X('换到家里',home(c)?'每人经历 +1':'需要一处住所',{scene:'home'},{ids:list,off:!home(c)})]};
      }
      case 'expose':{
        const row=secretRow(c);if(!row)return {why:'需要一段未公开的友邻往来'};
        const who={ids:others(c,row.participantIds).slice(0,1)};
        return {fixed:who.ids,acts:[end('今晚停止','继续保密',{choice:'stop'},who),end('坦白','转为公开记录',{choice:'confess'},who),end('公开','不再保密',{choice:'public'},who)]};
      }
      case 'doorbell':
        if(!wait)return home(c)?begin({select:{key:'other',label:'谁会按门铃'}}):{why:'需要一处住所'};
        return back(names([wait.visitorId])+'在门外按铃，屋里先暂停。',[X('访客加入，继续','每人经历 +1',{step:'join'},{ids:[...mine,wait.visitorId]}),end('今晚结束','不记经历',{step:'end'})]);
      case 'walls':
        if(!wait)return begin({select:{key:'other',label:'隔壁是谁'},scene:true});
        return back(names(wait.neighborIds||[])+'从隔壁过来，屋里先暂停。',[X('一起参加','每人经历 +1',{step:'join'},{ids:[...mine,...(wait.neighborIds||[])]}),end('今晚结束','不记经历',{step:'end'})]);
      case 'checkout':
        if(!wait)return begin();
        return back('退房时间快到了，屋里先暂停。',[X('加时继续','房费 ¥'+EXTEND+' · 每人经历 +1',{step:'extend',withdrawIds:st.gone},{off:c.p.personalBalance<EXTEND}),end('散场','不加时，不记经历',{step:'leave',withdrawIds:st.gone})],{tick:{key:'gone',label:'谁先走',ids:mine}});
      case 'rainstay':
        if(!wait)return begin();
        return back('暴雨封路，散场先停下。',[X('留下过夜','每人经历 +1',{rainChoice:'stay',withdrawIds:st.gone}),end('等雨停再走','不记经历',{rainChoice:'wait'})],{tick:{key:'gone',label:'谁等雨停先走',ids:mine}});
      case 'phonecall':
        if(!wait)return begin();
        return back('有人的电话亮了，屋里先暂停。',[X('先接电话，再继续','每人经历 +1',{phoneChoice:'answer'}),X('稍后回，继续今晚','每人经历 +1',{phoneChoice:'later'}),end('今晚结束','不记经历',{phoneChoice:'end'})]);
      case 'rewrite':
        if(!wait)return begin();
        return back('有人提出改今晚的规矩，先暂停。',[X('加一位新来的人',st.other?'请'+names([st.other])+'一起，每人经历 +1':'先在上面选人',{rule:'add',addId:st.other},{ids:[...mine,st.other].filter(Boolean),off:!st.other}),X('换到家里',home(c)?'每人经历 +1':'需要一处住所',{rule:'move',scene:'home'},{off:!home(c)}),X('维持原样','每人经历 +1',{rule:'keep'}),end('今晚散场','不记经历',{step:'end'})],{select:{key:'other',label:'想加谁'}});
      case 'watchturn':
        if(!wait)return free(partner)?begin():{why:'需要一位现任伴侣'};
        return back(names([wait.partnerId])+'原本只旁观，忽然改口。',[X('伴侣加入','每人经历 +1',{watchChoice:'join'},{ids:[...mine,wait.partnerId]}),X('伴侣继续旁观','到场的人经历 +1',{watchChoice:'stay'}),end('听伴侣的，今晚停止','不记经历',{watchChoice:'stop'})]);
      case 'exseat':
        if(!wait)return begin({select:{key:'other',label:'会遇到谁',exFirst:true}});
        return back(names([wait.exId])+'出现在同一场所，先暂停。',[X('全员同意，旧人留下','每人经历 +1',{exChoice:'stay'},{ids:[...mine,wait.exId]}),X('旧人离开，原来的人继续','每人经历 +1',{exChoice:'leave'})]);
      case 'restart':{
        if(!wait)return begin({min:2,leave:true});
        const list=mine.filter(id=>id!==wait.leftId);
        if(wait.phase==='later')return c.day<wait.day?{wait,text:'已和'+names(list)+'另约到第 '+wait.day+' 天。',acts:[end('取消另约','没有人受罚',{step:'drop'},{ids:list,solo:true})]}:{wait,text:'另约的时间到了。',fixed:list,acts:[X('请每个人确认赴约','每人经历 +1',{step:'settle'},{ids:list}),end('取消另约','没有人受罚',{step:'drop'},{ids:list,solo:true})]};
        return back(names([wait.leftId])+'中途离开了，不会再被询问。',[end('散场','不记经历',{step:'end'},{ids:list}),end('另约明天','明天再确认',{step:'later'},{ids:list})]);
      }
      case 'clash':{
        if(!wait)return begin({select:{key:'other',label:'另一拨是谁'}});
        const there=others(c,wait.otherIds),drop=end('取消改期','没有人受罚',{step:'drop'},{ids:there,solo:true});
        if(wait.phase==='later')return c.day<wait.day?{wait,text:names(there)+'改到第 '+wait.day+' 天。',acts:[drop]}:{wait,text:'改期的时间到了。',fixed:there,acts:[X('请每个人确认赴约','每人经历 +1',{step:'settle'},{ids:there}),drop]};
        return {wait,text:'今晚只能赴一处，另一拨可以改期，也可以算了。',acts:[['here',mine,there],['there',there,mine]].flatMap(([pick,go,rest])=>[X('赴'+names(go)+'的约',names(rest)+'这边算了',{pick,otherChoice:'refuse'},{ids:go}),X('赴'+names(go)+'的约',names(rest)+'改到明天',{pick,otherChoice:'later'},{ids:go})])};
      }
    }
    return {why:'暂不可用'};
  }
  // 每种玩法一个字的小印章，和安排台一致。
  const SEALS={night:'夜',theatre:'席',anon:'匿',move:'换',companion:'荐',tea:'茶',morning:'晨',trip:'旅',doorbell:'门',walls:'墙',checkout:'退',rainstay:'雨',phonecall:'电',rewrite:'规',watchturn:'观',exseat:'旧',restart:'重',clash:'撞',expose:'密',street:'街',late:'迟',dare:'牌',role:'戏',blind:'猜',wish:'愿',inn:'泉',photo:'影',call:'话',cruise:'船',oil:'香',signal:'灯',dice:'骰',letters:'笺',safe:'诺',bath:'浴',room:'帐',box:'信',cards:'牌',slowdance:'舞',edge:'忍',trail:'吻',auction:'拍',pairs:'对',backnote:'写',blackout:'暗',candle:'烛',cast:'新',evening:'幕',lock:'锁',fist:'拳',vote:'票'};
  const seal=id=>SEALS[id]||PLAYS[id].name[0];
  const SIZE=8,face=p=>window.A5Free?.face?.(p)||'';
  // 别的页面可以指定下一次打开时选中哪种玩法（可选附带初始状态，例如事后指定写真对象）。
  let wanted='',wantedState=null;
  window.A5View?.onChange(()=>{wanted='';wantedState=null;});
  const focus=(play,extra)=>{wanted=Object.hasOwn(PLAYS,play)?play:'';wantedState=extra&&typeof extra==='object'?extra:null;};
  function render(body,ui,note='',state={}){
    if(wanted){state={play:wanted,...(wantedState||{}),...state};wanted='';wantedState=null;}
    return N().withDirectory(()=>draw(body,ui,note,state));}
  function draw(body,ui,note,state){
    const c=view(),esc=ui.escapeAttr;
    if(!c){body.innerHTML='<p>自由场须本人年满 18 岁、开启成人剧情，并且可以参加成人玩法。</p>';return;}
    const st={play:'',ids:[],gone:[],come:[],other:'',leave:'',scene:'hotel',seat:'away',again:false,more:{},menu:false,tab:-1,...state};
    st.find={guest:'',other:'',...state.find};st.pages={guest:0,other:0,...state.pages};
    const used=c.r.intimateDay===c.day,partner=partnerOf(c);
    const top='<p role="status" data-freeplay-msg>'+esc(note)+'</p>';
    const go=(extra={},msg='')=>render(body,ui,msg,{...st,...extra});
    const bind=window.A5View.controls(body,available);
    const up=()=>{const box=body.closest('.r4-standard-modal-body'),m=body.querySelector('.a5-freeplay');if(box&&m)box.scrollTop+=m.getBoundingClientRect().top-box.getBoundingClientRect().top-10;};
    const all=Object.fromEntries(Object.keys(PLAYS).map(id=>[id,stage(c,id,st)])),ids=playIds;
    const going=continuations(c).map(row=>row.id);
    if(!PLAYS[st.play])st.play=going.find(id=>!all[id].going)||ids.find(id=>!all[id].why)||ids[0];
    const tab=st.tab<0?GROUPS.findIndex(g=>g[1].includes(st.play)):st.tab;
    const chooser=going.filter(id=>id!==st.play).map(id=>'<button type="button" class="a5-play-held" data-freeplay-held="'+id+'"><strong>'+PLAYS[id].name+' · 继续</strong><small>'+esc(all[id].text)+'</small></button>').join('')+
      nowCard('data-freeplay-open',seal(st.play),'当前玩法',PLAYS[st.play].name,PLAYS[st.play].note,st.menu,'换玩法')+
      (st.menu?'<div class="a5-play-menu"><div class="a5-play-tabs">'+GROUPS.map(([name,list],i)=>'<button type="button" data-freeplay-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+name+'<small>'+list.filter(id=>!all[id].why).length+' / '+list.length+' 可玩</small></button>').join('')+'</div>'+
        GROUPS.map(([,list],i)=>'<div class="a5-play-list" data-freeplay-group="'+i+'" '+(i===tab?'':'hidden')+'>'+[...list].sort((x,y)=>Boolean(all[x].why)-Boolean(all[y].why)).map(id=>row('data-freeplay-play="'+id+'"',seal(id),PLAYS[id].name,all[id].why?esc(all[id].why):PLAYS[id].note,{on:id===st.play,off:Boolean(all[id].why)&&id!==st.play,tag:going.includes(id)?'进行中':id===st.play?'已选':''})).join('')+'</div>').join('')+'</div>':'');
    let s=all[st.play];
    // 名单只列能来的人；伴侣由“伴侣今晚”决定，不在这里重复出现。
    const held=new Set([...(s.wait?.ids||[]),...(s.fixed||[])]);
    const pool=s.pick||s.select?N().people().filter(p=>p.id!==c.a.id&&N().known(p.id)&&!held.has(p.id)&&!block(c,p,true)).sort((x,y)=>N().rapport(y.id)-N().rapport(x.id)):[];
    const can=new Set(pool.map(p=>p.id)),guests=pool.filter(p=>s.only||s.mates||p.id!==partner?.id);
    st.ids=st.ids.filter(id=>can.has(id));
    let options=[];
    if(s.select){
      const exes=new Set((c.a.exes||[]).map(x=>x?.id));
      options=guests.filter(p=>!st.ids.includes(p.id));
      if(s.select.exFirst)options.sort((x,y)=>exes.has(y.id)-exes.has(x.id));
      if(!options.some(p=>p.id===st.other))st.other=options[0]?.id||'';
    }
    if(s.leave&&!st.ids.includes(st.leave))st.leave=st.ids[st.ids.length-1]||'';
    s=stage(c,st.play,st);
    const max=s.only?1:4;
    const seat=s.seat&&free(partner),seated=seat&&st.seat!=='away'?{partnerSeat:st.seat}:{};
    const total=st.ids.length+(seated.partnerSeat==='join'?1:0);
    const plan=s.acts?.map(a=>{
      const extra={...a.extra,...seated,reconfirm:st.again};
      if(a.solo)return {...a,extra,who:[],off:false};
      const list=a.ids.length||seated.partnerSeat==='join'?crew(c,a.ids,a.settle,extra):'';
      const why=s.pick&&total<s.pick?'再选 '+(s.pick-total)+' 位':!list?a.need||'还没有人':typeof list==='string'?list:a.settle&&used?'今天的亲密结算已经用过':s.again&&!st.again?'先勾选重新确认':'';
      return {...a,extra,who:typeof list==='string'?[]:idsOf(list),why,off:a.off||Boolean(why)};
    })||[];
    const box=(attr,id,on,off,small,type='checkbox')=>{const p=person(id);return '<label class="county-opt"><input type="'+type+'" '+(type==='radio'?'name="freeplay-one" ':'')+attr+'="'+esc(id)+'" '+(on?'checked':'')+' '+(off?'disabled':'')+'>'+face(p)+'<span>'+esc(p?.name||'已离开的人')+(small?'<small>'+small(p)+'</small>':'')+'</span></label>';};
    const crowd=(label,list)=>'<div class="a5-crowd"><span>'+label+'</span>'+list.map(id=>'<span>'+face(person(id))+esc(person(id)?.name||'已离开的人')+'</span>').join('')+'</div>';
    const pickOf=(key,label,rows)=>seg('data-freeplay-'+key,label,rows,st[key],esc);
    // 找人：搜索、头像卡、翻页。guest 可多选，other 只选一位。
    const pools={guest:guests,other:options},small=x=>x.age+'岁 · 熟悉度'+N().rapport(x.id);
    const listOf=key=>{
      const word=st.find[key].trim().toLowerCase(),mate=key==='guest'&&seat&&word&&match(partner,word)&&!guests.some(p=>match(p,word));
      return people({rows:pools[key],find:st.find[key],at:st.pages[key],size:SIZE,turn:'data-key="'+key+'" data-freeplay-page',esc,
        empty:mate?esc(partner.name)+'是现任伴侣，来不来在下面的“'+esc(partner.name)+'今晚”里选。':'',
        card:p=>key==='guest'?box('data-freeplay-guest',p.id,st.ids.includes(p.id),max>1&&st.ids.length>=max&&!st.ids.includes(p.id),small):box('data-freeplay-other',p.id,p.id===st.other,false,small,'radio')});
    };
    const finder=key=>search('data-freeplay-find="'+key+'"',st.find[key],esc)+'<div data-freeplay-list="'+key+'">'+listOf(key)+'</div>';
    const playableIds=ids.filter(id=>!all[id].why);
    const quickPlays=[...new Set([...going,...playableIds])].slice(0,5);
    const hero=`<div class="a5g-hero"><div><h3>自由场</h3><small>当前可玩 ${playableIds.length} / ${ids.length} 项${going.length?' · 进行中 '+going.length+' 项':''}</small></div><span class="a5g-state${used?' is-off':''}">${used?'今日已结算':'今日可结算'}</span></div>`;
    const afterPeer=st.play!=='photo'&&PLAYS.photo&&c.r.photoDay!==c.day&&used?lastCrew(c).map(person).find(p=>p&&!block(c,p,true)):null;
    const afterPhotoBar=afterPeer?`<div class="a5g-quick" style="margin:6px 0"><button type="button" class="btn-subtle" data-freeplay-after-photo="${esc(afterPeer.id)}">📸 事后约拍私房写真 · 邀 ${esc(afterPeer.name)}</button></div>`:'';
    const quickStrip=quickPlays.length>1?`<div class="r486-quick-pills" aria-label="快捷切换玩法">${quickPlays.map(id=>`<button type="button" class="r486-qpill${id===st.play?' is-on':''}${going.includes(id)?' is-cur':''}" data-freeplay-quick="${id}">${PLAYS[id].name}${going.includes(id)?' · 续':''}</button>`).join('')}</div>`:'';
    const guestTools=s.pick&&guests.length?`<div class="a5g-quick" style="margin:4px 0 6px"><button type="button" class="btn-subtle" data-freeplay-auto ${st.ids.length>=Math.min(max,guests.length)?'disabled':''}>一键速选</button>${st.ids.length?'<button type="button" class="btn-subtle" data-freeplay-clear>清空已选</button>':''}</div>`:'';
    body.innerHTML='<section class="a5-free a5-freeplay">'+hero+top+afterPhotoBar+'<p class="item-desc">每位参与者须年满 18 岁，并且亲自确认。在读的 18–20 岁角色不能参加。结算前可以退出。亲密结算每天一次'+(used?'，今天已经用过。':'。')+'</p>'+quickStrip+chooser+
      (s.why?'<p class="a5-free-last">'+esc(s.why)+'</p>':'')+(s.text?'<p class="a5-free-last">'+esc(s.text)+'</p>':'')+
      (s.wait?crowd('在场',s.wait.ids):'')+(s.fixed?.length?crowd('会请',s.fixed):'')+
      (s.pick?'<h4>请谁来 · 已选 '+st.ids.length+' / '+max+'</h4>'+guestTools+(st.ids.length?'<div class="a5-crowd">'+st.ids.map(id=>chosen('data-freeplay-drop',person(id),esc)).join('')+'</div>':'')+(guests.length?finder('guest'):'<p class="item-desc">还没有合适的熟人。先去认识几位年满 18 岁、愿意往来的人。</p>'):'')+
      (seat?pickOf('seat',face(partner)+esc(partner.name)+'今晚',[['away','不来'],['watch','旁观'],['join','到场']]):'')+
      (s.select?options.length?'<h4>'+s.select.label+' · '+esc(person(st.other).name)+'</h4>'+finder('other'):'<p class="item-desc">'+s.select.label+'：暂时没有其他合适的人。</p>':'')+
      (s.scene?pickOf('scene','在哪里',[['hotel','酒店套房'],['bath','澡堂休息厅']]):'')+
      (s.leave&&st.ids.length>1?pickOf('leave','谁会中途离开',st.ids.map(id=>[id,person(id).name,'',face(person(id))])):'')+
      (s.tick?.ids.length?'<h4>'+s.tick.label+'</h4><div class="a5-free-guests">'+s.tick.ids.map(id=>box('data-freeplay-tick',id,st[s.tick.key].includes(id))).join('')+'</div>':'')+
      (s.again?'<label class="county-opt a5-play-again"><input type="checkbox" data-freeplay-reconfirm '+(st.again?'checked':'')+'><span>重新问过每个人了<small>不愿意的人可以离开，不受罚</small></span></label>':'')+
      (plan.length?'<div class="a5-tg-list a5-play-acts">'+plan.map((a,i)=>'<button type="button" data-freeplay-go="'+i+'" '+(a.off?'disabled':'')+'><strong>'+esc(a.name)+'</strong><small>'+esc(a.why||a.note)+'</small></button>').join('')+'</div>':'')+(s.mount?window.A5FreeMore.panel(CORE,c,st.play,st,esc):'')+'</section>';
    bind('[data-freeplay-open]','onclick',()=>go({menu:!st.menu,tab:-1}));
    bind('[data-freeplay-tab]','onclick',x=>{
      st.tab=Number(x.dataset.freeplayTab);
      for(const b of body.querySelectorAll('[data-freeplay-tab]'))b.setAttribute('aria-pressed',String(b===x));
      for(const g of body.querySelectorAll('[data-freeplay-group]'))g.hidden=g.dataset.freeplayGroup!==x.dataset.freeplayTab;
    });
    bind('[data-freeplay-play],[data-freeplay-quick]','onclick',x=>{render(body,ui,'',{play:x.dataset.freeplayPlay||x.dataset.freeplayQuick});up();});
    bind('[data-freeplay-after-photo]','onclick',x=>{render(body,ui,'',{play:'photo',more:{peer:x.dataset.freeplayAfterPhoto}});up();});
    bind('[data-freeplay-held]','onclick',x=>render(body,ui,'',{play:x.dataset.freeplayHeld}));
    bind('[data-freeplay-clear]','onclick',()=>go({ids:[]}));
    bind('[data-freeplay-auto]','onclick',()=>{
      const want=Math.min(max,Math.max(s.pick||1,Math.min(2,guests.length)));
      const nextIds=[...st.ids,...guests.filter(p=>!st.ids.includes(p.id)).slice(0,Math.max(0,want-st.ids.length)).map(p=>p.id)].slice(0,max);
      go({ids:nextIds});
    });
    const redraw=key=>{body.querySelector('[data-freeplay-list="'+key+'"]').innerHTML=listOf(key);bindPeople();};
    function bindPeople(){
      bind('[data-freeplay-guest]','onchange',x=>{const id=x.dataset.freeplayGuest;go({ids:max===1?(x.checked?[id]:[]):x.checked?[...st.ids,id]:st.ids.filter(v=>v!==id)});});
      bind('[data-freeplay-other]','onchange',x=>go({other:x.dataset.freeplayOther}));
      bind('[data-freeplay-page]','onclick',x=>{const key=x.dataset.key;st.pages[key]=Number(x.dataset.freeplayPage);redraw(key);});
    }
    bindPeople();
    bind('[data-freeplay-drop]','onclick',x=>go({ids:st.ids.filter(id=>id!==x.dataset.freeplayDrop)}));
    // 只换名单，不重画输入框，打字和拼音输入不会被打断。
    bind('[data-freeplay-find]','oninput',x=>{const key=x.dataset.freeplayFind;st.find[key]=x.value;st.pages[key]=0;redraw(key);});
    for(const key of ['seat','scene','leave'])bind('[data-freeplay-'+key+']','onclick',x=>go({[key]:x.dataset.freeplayPick}));
    bind('[data-freeplay-tick]','onchange',x=>{const id=x.dataset.freeplayTick,key=s.tick.key;go({[key]:x.checked?[...st[key],id]:st[key].filter(v=>v!==id),again:false});});
    bind('[data-freeplay-reconfirm]','onchange',x=>go({again:x.checked}));
    const more=patch=>go({more:{...st.more,...patch}}),toggle=(rows,k,on)=>on?[...(rows||[]),k]:(rows||[]).filter(v=>v!==k);
    bind('[data-more-set]','onclick',x=>more({[x.dataset.moreSet]:x.dataset.freeplayPick}));
    bind('[data-more-mine]','onchange',x=>more({mine:toggle(st.more.mine,x.dataset.moreMine,x.checked)}));
    bind('[data-more-accept]','onchange',x=>more({accept:toggle(st.more.accept,x.dataset.moreAccept,x.checked)}));
    bind('[data-more]','onclick',x=>{
      const next=window.A5FreeMore.press(CORE,c,st.play,st,x.dataset.more,x.dataset.v);
      if(next.more){go({more:next.more},next.msg);up();return;}
      const run=()=>finish(st.play,next.ids,[c.a.id,...next.who.filter(Boolean)],next.extra),r=next.newcomer?run():N().withRoster(run); // newcomer：这一步会多出一个人，不能用旧名单
      if(r.ok)ui.renderAll();
      render(body,ui,r.msg,r.ok?{play:st.play}:st);up();
    });
    bind('[data-freeplay-go]','onclick',x=>{
      const a=plan[Number(x.dataset.freeplayGo)];if(!a||a.off)return;
      const r=N().withRoster(()=>finish(st.play,a.send||a.ids,a.who,a.extra));
      if(r.ok)ui.renderAll();
      render(body,ui,r.msg,r.ok?{play:st.play}:st);up();
    });
  }
  window.A5FreePlay=Object.freeze({desk:Object.freeze({view,core:CORE}),PLAYS,available,summary,continuations:()=>continuations(),finish,render,free,focus});
})();
