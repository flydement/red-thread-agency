'use strict';
// A5.96 自由场：八种不走夜聚流程的成人玩法。每位参与者须年满 21 岁、可参加成人玩法，并亲自确认。文字含蓄。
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
    tea:{name:'四户茶会',note:'两条友邻线都到门槛后，四人各自确认'}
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
  function crew(c,ids,intimate=true){
    const list=[c.a,...[...new Set(ids||[])].map(person)];
    if(list.some(p=>!p))return '有人已经不在。';
    if(list.length<2||list.length>5)return '每次 2 到 5 人。';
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
    if(!window.PrivateHistory.recordMany(c.e,list,{activity:'freeplay'}))return '这次没有记录成功。';
    window.PrivateHistory.chargeEnergy(q);
    return '';
  }
  function finish(play,ids,consentIds,extra={}){
    const c=view();if(!c)return fail('须年满 21 岁、开启成人剧情，并选择本人。');
    if(!PLAYS[play])return fail('请选择一种玩法。');
    const busy=once(c,play);if(busy&&play!=='late'&&play!=='street'&&!(play==='anon'&&extra.upgrade))return fail(busy);
    if(play==='theatre')return theatre(c,ids,consentIds);
    if(play==='anon')return anon(c,ids,consentIds,extra);
    if(play==='street')return street(c,ids,consentIds);
    if(play==='late')return late(c,ids,consentIds,extra);
    if(play==='trip')return trip(c,ids,consentIds);
    if(play==='morning')return morning(c,consentIds,extra);
    if(play==='companion')return companion(c,ids,consentIds);
    if(play==='tea')return tea(c,consentIds);
    return fail('请选择一种玩法。');
  }
  function theatre(c,ids,consentIds){
    if(c.e.state.period!==2)return fail('互动席只在晚上开放。');
    const list=crew(c,ids);if(typeof list==='string')return fail(list);
    if(list.length<3)return fail('互动席需要表演者之外再有至少两位观众。');
    if(!consented(list,consentIds))return fail('散场后须每个人都再确认一次。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'theatre');
      return {ok:true,msg:'互动席散了。每个人都重新说了愿意，随后各自离开。'};
    },'保存失败，互动席没有生效。');
  }
  function anon(c,ids,consentIds,extra){
    const list=crew(c,ids,Boolean(extra.upgrade));if(typeof list==='string')return fail(list);
    for(const p of list){
      const rules=window.AnonymousLedger?.anonRules?.(c.e,p.id);
      if(rules&&(!rules.willing||!rules.modes?.length))return fail(p.name+'谢绝了匿名桌。');
    }
    if(!extra.upgrade){
      return window.M3VenueInvites.saveAction(c.e,()=>{
        c.p.a5FreePlay={...read(c.p),anonSafe:c.day,anonIds:list.map(p=>p.id)};
        for(const p of list.slice(1))N().gainRapport(p.id,1,{affection:false});
        return {ok:true,msg:'桌上只用代号。安全交流结束，没有人被要求留下真名。'};
      },'保存失败，匿名桌没有生效。');
    }
    if(!consented(list,consentIds))return fail('升级前须每个人都确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'anon');
      return {ok:true,msg:'愿意升级的人都确认了。灯暗下去，出门后各走各的。'};
    },'保存失败，匿名桌没有生效。');
  }
  function street(c,ids,consentIds){
    const scene=c.e.state.currentScene||'';
    if(!scene)return fail('先走到一个街区。');
    const list=crew(c,ids);if(typeof list==='string')return fail(list);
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
    const list=crew(c,arrived);if(typeof list==='string')return fail(list);
    if(arrived.length<pending.ids.length)return fail('还有人没到。可以等，也可以只和已到的人确认。');
    if(!consented(list,consentIds))return fail('须已到的每个人都确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'late',{late:null});
      return {ok:true,msg:'迟到的人都到了，并且都说了愿意。门关上以后，谁也没有再看时间。'};
    },'保存失败，聚会没有生效。');
  }
  function trip(c,ids,consentIds){
    const t=window.A5Trip?.away?.(c.a.id);
    if(!t?.mate)return fail('旅途加签只在和伴侣同行时开放。');
    const mate=person(t.mate),third=person(ids?.[0]);
    if(!free(mate)||!free(third))return fail('同行伴侣和第三人都须年满 21 岁。');
    const list=crew(c,[mate.id,third.id]);if(typeof list==='string')return fail(list);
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
    const list=crew(c,last.stayIds,extra.stay===true);if(typeof list==='string')return fail(list);
    if(extra.stay&&!consented(list,consentIds))return fail('留下的人都要再确认一次。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      if(extra.stay){const bad=record(c,list);if(bad)throw Error(bad);}
      else for(const p of list.slice(1))N().gainRapport(p.id,1,{affection:false});
      savePlay(c,'morning');
      return {ok:true,msg:extra.stay?'早上的人都还在，并且都说了愿意。':'大家喝了茶，各自回家。'};
    },'保存失败，翌晨没有生效。');
  }
  function companion(c,ids,consentIds){
    const lover=window.PrivateCompanion?.linked?.(c.e,c.a.id)?.[0]?.person;
    const guest=person(ids?.[0]);
    if(!lover||!guest)return fail('需要一位私密伴侣，以及一位被引荐的熟人。');
    if(!N().known(guest.id))return fail('需要先认识被引荐的人。');
    const list=crew(c,[lover.id,guest.id]);if(typeof list==='string')return fail(list);
    if(!consented(list,consentIds))return fail('你、私密伴侣和被引荐的人都要确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'companion');
      return {ok:true,msg:'私密伴侣先同意引荐，被引荐的人也确认了。这一晚到此淡出。'};
    },'保存失败，引荐没有生效。');
  }
  function tea(c,consentIds){
    const rows=(c.e.state.neighborAffairs||[]).filter(n=>n?.participantIds?.includes(c.a.id)&&['secret','exposed','neighbor'].includes(n.status)&&!n.monasticClosed&&(Number(n.affection)||0)>=70);
    if(rows.length<2)return fail('需要两条好感达到 70 的友邻往来。');
    const ids=[...new Set(rows.slice(0,2).flatMap(n=>n.participantIds))].filter(id=>id!==c.a.id);
    for(const id of [...ids]){
      const m=(c.e.state.marriages||[]).find(r=>r&&!c.e.isMarriageArchived(r)&&[r.male?.id,r.female?.id].includes(id));
      const spouse=m&&(m.male.id===id?m.female:m.male);
      if(spouse&&free(spouse)&&!ids.includes(spouse.id)&&spouse.id!==c.a.id)ids.push(spouse.id);
    }
    const list=crew(c,ids);if(typeof list==='string')return fail(list);
    if(list.length<3)return fail('茶会需要两条友邻线上的人都在。');
    if(!consented(list,consentIds))return fail('到场的每个人都要各自确认。');
    return window.M3VenueInvites.saveAction(c.e,()=>{
      const bad=record(c,list);if(bad)throw Error(bad);
      savePlay(c,'tea');
      return {ok:true,msg:'两桌茶并到一起。到场的人都确认之后，这一晚淡出。'};
    },'保存失败，茶会没有生效。');
  }
  const available=()=>Boolean(view());
  const summary=()=>available()?'八种自由场':'';
  function render(body,ui,note=''){
    const c=view(),esc=ui.escapeAttr;
    if(!c){body.innerHTML='<p>自由场须本人年满 21 岁、开启成人剧情，并且可以参加成人玩法。</p>';return;}
    const people=N().people().filter(p=>p.id!==c.a.id&&free(p)&&N().known(p.id)).slice(0,8);
    body.innerHTML='<section class="a5-free a5-freeplay"><p role="status" data-freeplay-msg>'+esc(note)+'</p><h3>自由场</h3><p class="item-desc">八种玩法都不走夜聚的三回合。每位参与者须年满 21 岁，并且亲自确认。可以拒绝。</p><div class="a5-free-guests">'+people.map(p=>'<label class="county-opt"><input type="checkbox" data-freeplay-guest="'+esc(p.id)+'"> '+esc(p.name)+'<small>'+p.age+' 岁</small></label>').join('')+'</div><div class="a5-tg-list">'+Object.entries(PLAYS).map(([id,p])=>'<button type="button" data-freeplay="'+id+'"><strong>'+p.name+'</strong><small>'+p.note+'</small></button>').join('')+'</div></section>';
    const ids=()=>[...body.querySelectorAll('[data-freeplay-guest]:checked')].map(x=>x.dataset.freeplayGuest);
    for(const b of body.querySelectorAll('[data-freeplay]'))b.onclick=()=>{
      const play=b.dataset.freeplay,picked=ids(),all=[c.a.id,...picked];
      const extra=play==='late'?(c.r.late?{step:c.r.late.arrived?.length?'settle':'arrive',arriveIds:picked}:{step:'invite'}):play==='anon'?{upgrade:c.r.anonSafe===c.day}:play==='morning'?{stay:true}:{};
      const r=finish(play,picked,all,extra);
      if(r.ok)ui.renderAll();
      render(body,ui,r.msg);
    };
  }
  window.A5FreePlay=Object.freeze({PLAYS,available,summary,finish,render,free});
})();
