'use strict';
(()=>{
  const TITLE='农民工福利',MAX_CAST=12;
  const programs=Object.freeze(Object.fromEntries([
    ['crew_power','农民工大力日屄',1000],['crew_dust','脏屌入嫩穴',1000],['crew_site','工地操屄',1000],
    ['crew_tongue','农民工舔屄',500],['crew_hold','农民工大力揉胸',500],['crew_back','农民工进后门',1500],
    ['crew_trio','工地三人成行',2000,2],['crew_tease','舔农民工黑屌',500],['crew_finish','农民工口爆',500],
    ['crew_close','民工式粗糙内射',3000],['crew_drill','电钻打屄',5000],['crew_queue','工地排队打饭',8000,3]
  ].map(([key,label,price,min=1])=>[key,Object.freeze({label,price,min})])));
  const E=()=>window.GameEngine,N=()=>window.N2,S=()=>window.M393PerformanceStats, scene='industrial',stateKey='m3169IndustryStage';
  const worker=p=>p?.age>=18&&p.job==='农民工';
  const adult=p=>p?.age>=18&&N().playable(p)&&!N().isNearDeath(p.id);
  const qualified=(e,p)=>adult(p)&&(p.job==='失足妇女'||e.getUnspokenSecretEntries?.(p)?.some(x=>x.effect==='sweat_preference'));
  const now=(e=E())=>e.state.currentScene===scene&&window.M3Experience?.enabled(e);
  const ctx=()=>{
    const e=E(),a=N().actor();return now(e)&&qualified(e,a)?{e,a,s:e.state,book:e.state[stateKey]||{}}:null;
  };
  const ticket=c=>c?.book?.tickets?.['p:'+c.a.id];
  const heldCrew=c=>c?.book?.performers?.['p:'+c.a.id];
  const get=key=>Object.hasOwn(programs,key)?programs[key]:null;
  const prefKey='theatreProgramsIndustrial175';
  function programAllowed(e,id,key){
    if(!get(key))return false;
    const saved=e.state.n2?.profiles?.['p:'+id]?.[prefKey];
    return !Array.isArray(saved)||saved.includes(key);
  }
  const quote=(actor,key)=>get(key)?get(key).price*(actor?.job==='失足妇女'?1:1.5):0;
  const selected=(keys,key)=>keys==null?(key?[key]:[]):keys;
  const validPrograms=keys=>Array.isArray(keys)&&keys.length>0&&new Set(keys).size===keys.length&&keys.every(key=>get(key));
  const ticketPrograms=pass=>selected(pass?.keys,pass?.key);
  const exactTrio=keys=>keys.includes('crew_trio')&&!keys.includes('crew_queue');
  const ticketTotal=(a,keys)=>keys.reduce((sum,key)=>sum+quote(a,key),0);
  const fail=msg=>({ok:false,msg});
  const toID=p=>'p:'+p;
  const oldDebit=pass=>Number.isSafeInteger(pass?.cost)&&pass.cost>0?pass.cost:0;
  const rewardOf=(a,pass)=>Number.isSafeInteger(pass?.reward)&&pass.reward>0?pass.reward:ticketTotal(a,ticketPrograms(pass));
  const clear=(e,next)=>{
    const book=e.state[stateKey];
    if(e.state.currentScene!==scene||next===scene||!book)return;
    const refunds={...book.refunds};
    for(const [owner,pass] of Object.entries(book.tickets||{})){
      const amount=oldDebit(pass);
      if(amount&&owner.startsWith('p:')&&!N().credit(amount,owner.slice(2),{source:'personal'}))
        refunds[owner]=(refunds[owner]||0)+amount;
    }
    e.state[stateKey]={...book,tickets:{},performers:{},refunds};
  };
  const stars=c=>N().people().filter(p=>p.id!==c.a.id&&qualified(c.e,p)&&
    c.s.n2?.profiles?.[toID(p.id)]?.theatrePerformanceEnabled!==false);
  const staging=c=>N().profile(c.a.id).theatrePerformanceEnabled===true;
  const contactOK=p=>p.privateDailyIntimacyPreference!==false;
  const nearby=()=>window.N2Town.nearby();
  const reachable=p=>adult(p)&&worker(p)&&contactOK(p)&&p.n2TalkPreference!==false;
  function canInvite(p){
    const c=ctx(),pass=ticket(c);
    return !!(c&&(pass?!pass.crew:staging(c)&&!heldCrew(c))&&c.a.n2TalkPreference!==false&&reachable(p)&&p.id!==pass?.starId&&nearby().some(q=>q.id===p.id));
  }
  function acceptCrew(id,confirmed){
    const c=ctx(),p=nearby().find(q=>q.id===id);
    if(!confirmed||!p||!canInvite(p))return fail('该工友当前不能加入，或尚未确认。');
    const pass=ticket(c),old=c.s[stateKey],crew={
      id:p.id,name:p.name,age:p.age,job:p.job,gender:p.gender,look:p.look,privateDailyIntimacyPreference:p.privateDailyIntimacyPreference};
    c.s[stateKey]=pass?{...c.book,tickets:{...c.book.tickets,[toID(c.a.id)]:{...pass,crew}}}:
      {...c.book,performers:{...c.book.performers,[toID(c.a.id)]:crew}};
    if(!saved()){restore(c.s,stateKey,old);return fail('存档失败，尚未锁定工友。');}
    return {ok:true,msg:'工友已确认并锁定在本场名单。未新增联络人。'};
  }
  function dialog(ui,p,back){
    if(!canInvite(p))return;
    const c=ctx(),esc=ui.escapeAttr;
    ui.openModal('<section id="m3169CrewConsent"><h2 class="section-heading">一起玩吧 · '+esc(p.name)+'</h2>'+
      '<p class="item-desc">只确认这位工友参加本场演出，不会添加到联络簿。其他角色仍须逐位确认。</p>'+
      '<div class="county-choices"><button type="button" id="m3169CrewYes" class="btn-primary">由 '+esc(p.name)+' 确认参加</button>'+
      '<button type="button" id="m3169CrewNo" class="btn-subtle">暂不参加</button></div><p id="m3169CrewFeedback" role="status"></p></section>');
    const marker=document.getElementById('m3169CrewConsent');
    document.getElementById('m3169CrewNo').onclick=()=>back?back():ui.closeModal();
    document.getElementById('m3169CrewYes').onclick=()=>{
      if(!marker.isConnected||ctx()?.a.id!==c.a.id)return;
      const out=acceptCrew(p.id,true);
      if(out.ok)open(ui,null,ticket(ctx())?'paid':'perform',out.msg);
      else document.getElementById('m3169CrewFeedback').textContent=out.msg;
    };
  }
  const roster=c=>N().people().filter(adult);
  function restore(obj,key,old){if(old===undefined)delete obj[key];else obj[key]=old;}
  const saved=()=>{try{return N().save()!==false;}catch{return false;}};
  function buy({key,keys,starId,join=false,confirm=false}={}){
    const c=ctx(),types=selected(keys,key);
    if(!c||!validPrograms(types))return fail('请至少勾选一个有效节目。');
    if(ticket(c))return fail('已有未完成的登记，请先完成、取消或离开工业区。');
    const star=stars(c).find(x=>x.id===starId);
    if(!star||!contactOK(star))return fail('请选择符合条件的表演者。');
    if(types.some(key=>!programAllowed(c.e,star.id,key)))return fail('所选表演者未开启其中的工厂节目，请更换节目。');
    if(exactTrio(types)&&join!==true)return fail('三人成行必须勾选「我也参与互动」。');
    if(confirm!==true)return fail('请先确认登记，完成后才能领取奖励。');
    const reward=ticketTotal(c.a,types);
    const serial=(c.book.issued||0)+1;
    if(!Number.isSafeInteger(serial)||serial<1)return fail('登记编号异常，未登记。');
    const prior=c.s[stateKey];
    const row={serial,keys:[...types],starId,join:join===true,reward};
    c.s[stateKey]={...c.book,issued:serial,tickets:{...c.book.tickets,[toID(c.a.id)]:row}};
    if(!saved()){restore(c.s,stateKey,prior);return fail('存档失败，尚未登记。');}
    return {ok:true,msg:'已登记，不扣钱。现在去工地找一位工友；刷新不会取消登记。'};
  }
  function discard(){
    const c=ctx(),pass=ticket(c);if(!pass)return fail('没有待完成的登记。');
    const old=c.s[stateKey],tickets={...c.book.tickets},refunds={...c.book.refunds},owner=toID(c.a.id),
      refund=oldDebit(pass),wallet=N().profile(c.a.id),balance=wallet.personalBalance;
    const returned=!refund||N().credit(refund,c.a.id,{source:'personal'});
    if(!returned)refunds[owner]=(refunds[owner]||0)+refund;
    delete tickets[owner];c.s[stateKey]={...c.book,tickets,refunds};
    if(!saved()){wallet.personalBalance=balance;restore(c.s,stateKey,old);return fail('存档失败，登记未取消。');}
    return {ok:true,msg:'已取消本场登记，无完成奖励。'+(refund?(returned?'旧版扣款已退回。':'钱包空间不足，旧版扣款保留待退。'):'')};
  }
  function claimRefund(c){
    const owner=toID(c.a.id),refund=c.book.refunds?.[owner];
    if(!Number.isSafeInteger(refund)||refund<=0)return '';
    const wallet=N().profile(c.a.id),before=wallet.personalBalance;
    if(!N().credit(refund,c.a.id,{source:'personal'}))return '钱包空间不足，旧版扣款仍待退回。';
    const old=c.s[stateKey],refunds={...c.book.refunds};delete refunds[owner];
    c.s[stateKey]={...c.book,refunds};
    if(!saved()){wallet.personalBalance=before;restore(c.s,stateKey,old);return '旧版扣款待退回。';}
    c.book=c.s[stateKey];return '已退回旧版扣款 '+money(refund)+'。';
  }
  // Game-only script rules. A programme contributes one wear event to the lead;
  // the count multiplier affects records, not the fixed condition cost.
  const programmeRules=Object.freeze({
    crew_power:{part:'pelvis',cost:100,act:'vaginal',conditions:['stage_pelvic_injury']},
    crew_dust:{part:'pelvis',cost:60,act:'vaginal'},
    crew_site:{part:'pelvis',cost:50,act:'vaginal'},
    crew_tongue:{part:'pelvis',cost:30,act:'vaginal'},
    crew_hold:{part:'chest',cost:30,act:'chest'},
    crew_back:{part:'anus',cost:100,act:'anal',conditions:['stage_anal_injury']},
    crew_finish:{part:'mouth',cost:100,act:'oral',conditions:['stage_jaw_injury']},
    crew_close:{part:'pelvis',cost:100,act:'vaginal',qty:5,conditions:['stage_pelvic_injury','stage_syphilis']},
    crew_drill:{part:'pelvis',cost:100,conditions:['stage_pelvic_injury','stage_abdominal_injury']},
    crew_queue:{part:'pelvis',cost:90,act:'vaginal',all:true}
  });
  function experiencePlan(e,star,joined,byId,types){
    const result=[];
    for(const type of types){
      const rule=programmeRules[type];if(!rule?.act)continue;
      const peers=joined.map(id=>byId.get(id)).filter(p=>rule.all||worker(p));
      const qty=rule.qty||1;
      for(const peer of peers){
        const block=window.M386ExperienceDetails?.healthBlock(e,[star,peer],{types:[rule.act],activity:'industrial'});
        if(block)return {error:block};
        if(!window.M386ExperienceDetails?.commonTypes(e,[star,peer]).includes(rule.act))
          return {error:peer.name+'与表演者的接受范围未同时开放「'+window.M386ExperienceDetails.actLabels[rule.act]+'」，未结算。'};
        if(rule.act==='vaginal'&&star.gender!=='F'&&peer.gender!=='F')
          return {error:'所选节目有不适用的互动组合，未结算。'};
        result.push({peer,type,occurrences:qty,acts:{[rule.act]:qty}});
      }
    }
    return {result};
  }
  function industryWear(star,joined,byId,types,trioCast,records){
    const health=window.M3174ProfileHealth;
    return health?.batch(types.flatMap(type=>{
      const rule=programmeRules[type],acting=type==='crew_trio'&&exactTrio(types)?trioCast:joined;
      const affected=rule?{overall:{health:1,clean:4},parts:{[rule.part]:{health:rule.cost,clean:rule.cost}}}:null;
      const events=[affected?{person:star,loss:affected}:{person:star,counts:{stage_body:1},stage:true}];
      for(const id of acting){
        const person=byId.get(id),record=records.result.find(r=>r.type===type&&r.peer.id===id);
        events.push(type==='crew_power'&&person.gender==='F'
          ?{person,loss:affected}
          :record?{person,counts:record.acts,occurrences:record.occurrences}
          :{person,counts:{stage_body:1},stage:true});
      }
      return events;
    }))||[];
  }
  function recordExperience(e,star,plan){
    const state=e.state,old=state.m36Experience;
    const people=new Set([star,...plan.map(row=>row.peer)]),roster=window.FamilyLife?.roster?.(e);
    for(const p of [...people])for(const copy of roster?.get(p.id)||[])people.add(copy);
    const fields=['intimacyStatus','intimacyConfirmed','sexualHistoryLocked'];
    const before=[...people].map(p=>[p,fields.map(key=>[key,Object.hasOwn(p,key),p[key]])]);
    const undo=()=>{
      restore(state,'m36Experience',old);
      for(const [p,prior] of before)for(const [key,had,value] of prior){if(had)p[key]=value;else delete p[key];}
    };
    if(!plan.length)return {ok:true,undo:()=>{}};
    state.m36Experience={...old};
    const sessionPeers={id:star.id,count:new Set(plan.map(r=>r.peer.id)).size};
    const already=new Set();
    for(const {peer,occurrences,acts} of plan){
      const pair=[star,peer];
      if(!window.PrivateHistory?.recordMany(e,pair,{activity:'industrial',occurrences,clubActCounts:acts,
        sessionPeers,groupSkipIds:pair.filter(p=>already.has(p.id)).map(p=>p.id)})){
        undo();return {ok:false};
      }
      for(const p of pair)already.add(p.id);
    }
    return {ok:true,undo};
  }
  function finish({mode,key,keys,trio=[],audience=[],interact=[],confirmed=[],serial=null,performStamp=null}={}){
    const c=ctx();
    if(!c)return fail('请在工业区以符合条件的成年角色参加。');
    const pass=ticket(c),watch=mode==='watch',live=mode==='perform',fixed=watch?pass?.crew:heldCrew(c);
    if(!watch&&!live)return fail('请选择参与方式。');
    if(watch&&(!pass||pass.serial!==serial))return fail('这次登记已失效或已经结算。');
    if(watch&&!pass.crew)return fail('请先去工友对话，点击「一起玩吧」并确认。');
    if(live&&performStamp!==(c.book.shows||0))return fail('本场页面已过期，请重新打开。');
    const types=watch?ticketPrograms(pass):selected(keys,key);
    const star=watch?stars(c).find(x=>x.id===pass.starId):c.a;
    if(!validPrograms(types)||!star||!contactOK(star)||live&&!staging(c))
      return fail('演员或节目不符合条件，登台须在个人设置里开启。');
    if(types.some(key=>!programAllowed(c.e,star.id,key)))return fail('所选表演者未开启其中的工厂节目。');
    const validList=xs=>Array.isArray(xs)&&xs.length<=MAX_CAST&&new Set(xs).size===xs.length;
    if(!validList(audience)||!validList(interact)||!Array.isArray(confirmed)||new Set(confirmed).size!==confirmed.length)
      return fail('名单中不能有重复角色。');
    const byId=new Map(roster(c).map(x=>[x.id,x]));
    if(watch)for(const row of nearby())if(!byId.has(row.id))byId.set(row.id,row);
    if(fixed&&!byId.has(fixed.id))byId.set(fixed.id,fixed);
    const cast=watch?[c.a.id,fixed.id,...interact]:fixed?[fixed.id,...audience]:audience;
    const joined=watch?(pass.join?cast.slice():cast.slice(1)):fixed?[fixed.id,...interact]:interact;
    if(!validList(cast)||!validList(joined)||cast.includes(star.id)||joined.some(id=>!cast.includes(id)||!contactOK(byId.get(id)))||
      cast.some(id=>!byId.has(id)))return fail('互动者必须来自名单，且同意互动。');
    const minimum=Math.max(...types.map(type=>get(type).min));
    if(joined.length<minimum)return fail('所选节目至少需要 '+minimum+' 位勾选互动（不含主表演者）。');
    if(!joined.some(id=>worker(byId.get(id)))||cast.some(id=>worker(byId.get(id))&&!joined.includes(id)))
      return fail('至少要有一位农民工，而且所有入场工友都须勾选互动。');
    let trioCast=joined;
    if(exactTrio(types)){
      if(watch&&!pass.join)return fail('三人成行须由当前角色勾选互动。');
      if(joined.length!==2)trioCast=trio;
      if(!validList(trioCast)||trioCast.length!==2||trioCast.some(id=>!joined.includes(id))||
        !trioCast.some(id=>worker(byId.get(id)))||fixed&&!trioCast.includes(fixed.id)||watch&&!trioCast.includes(c.a.id))
        return fail('请给三人成行单独指定两位互动者，须包含工友；观众登记须包含本人。');
    }
    if(watch&&interact.some(id=>id===c.a.id||id===pass.crew.id||!nearby().some(q=>q.id===id)||!N().known(id)))
      return fail('其他互动者请从在场、自己认识的人里选。已确认的工友无需再次选择。');
    const all=[star.id,...cast];
    if((fixed?new Set([...confirmed,fixed.id]):new Set(confirmed)).size!==all.length||!all.every(id=>confirmed.includes(id)||id===fixed?.id))return fail('请让每一位到场角色分别确认。');
    const pelvicTypes=new Set(['crew_trio',...Object.keys(programmeRules).filter(type=>programmeRules[type].part==='pelvis')]);
    for(const type of types)if(pelvicTypes.has(type)){
      const acting=type==='crew_trio'&&exactTrio(types)?trioCast:joined;
      const blocked=window.M3174ProfileHealth?.pelvicReason(c.e,[star,...acting.map(id=>byId.get(id))]);
      if(blocked)return fail(blocked);
    }
    const show=(c.book.shows||0)+1;
    if(!Number.isSafeInteger(show)||show<1)return fail('场次编号异常。');
    const records=experiencePlan(c.e,star,joined,byId,types);
    if(records.error)return fail(records.error);
    const health=window.M3174ProfileHealth;
    const wear=industryWear(star,joined,byId,types,trioCast,records);
    const warning=health?.checkWear(c.e,wear,{confirmLow:true});
    if(warning)return fail(warning);
    const oldStats=c.s.m393PerformanceStats,bookBefore=c.s[stateKey];
    let next=oldStats;
    for(const type of types){
      const p=get(type),acting=type==='crew_trio'&&exactTrio(types)?trioCast:joined;
      next=S().nextState(next,{id:star.id,receipt:'industrial-'+show+'-'+type,type,label:p.label,
        audience:cast.length-acting.length,interactions:acting.length,completed:true});
      if(!next)return fail('场次已登记。');
      for(const id of cast){
        next=S().nextVisitorState(next,{id,type,label:p.label,interacted:acting.includes(id)});
        if(!next)return fail('无法登记观演统计。');
      }
    }
    const payee=N().profile(c.a.id),balance=payee.personalBalance,
      wage=watch?rewardOf(c.a,pass):types.reduce((sum,type)=>sum+get(type).price,0),refund=watch?oldDebit(pass):0;
    const undoHealth=[];
    let recorded=null;
    const undoAll=()=>{
      undoHealth.reverse().forEach(undo=>undo());
      undoHealth.length=0;
      recorded?.undo?.();
      recorded=null;
      payee.personalBalance=balance;
      restore(c.s,'m393PerformanceStats',oldStats);
      restore(c.s,stateKey,bookBefore);
    };
    const commitStage=()=>{
      if(!N().credit(wage+refund,c.a.id,{source:'personal'}))return fail('个人钱包达上限，无法领取本场奖励。');
      recorded=recordExperience(c.e,star,records.result);
      if(!recorded.ok){payee.personalBalance=balance;return fail('实际互动记录未写入，未结算本场。');}
      undoHealth.push(health?.applyBatch(wear)??(()=>{}));
      const conditions=[...new Set(types.flatMap(type=>programmeRules[type]?.conditions||[]))];
      if(conditions.length&&health)undoHealth.push(health.addConditions(N().profile(star.id),conditions));
      if(types.includes('crew_power')&&health)for(const id of joined){
        if(byId.get(id)?.gender==='F')undoHealth.push(health.addConditions(N().profile(id),['stage_pelvic_injury']));
      }
      const tickets={...c.book.tickets},performers={...c.book.performers};
      if(watch)delete tickets[toID(c.a.id)];
      if(live)delete performers[toID(c.a.id)];
      c.s.m393PerformanceStats=next;c.s[stateKey]={...c.book,shows:show,tickets,performers};
      window.M3Settlement?.note(c.e,[c.a],'工厂剧场结算',true);
      return {ok:true,msg:'已完成 '+types.length+' 项节目。已到账 '+money(wage)+'，计入观演次数。'+(records.result.length?'实际互动已按分类计次；对象按人去重。':'')+(undoHealth.length>1?'已记录本场产生的特殊状态，可在「我的档案」查看。':'')+(refund?'另退回旧版扣款 '+money(refund)+'。':'')};
    };
    if(window.R4Tx?.runBatch){
      const out=window.R4Tx.runBatch('industry_stage',{
        lockKey:'industry:'+c.a.id+':'+show,
        snapshotTargets:[[c.s,['m393PerformanceStats',stateKey]],[payee,['personalBalance']]],
        apply:commitStage,
        save:()=>N().save(),
        onRollback:undoAll,
        failMsg:'存档失败，未计次或发放收入，可重试。'
      });
      return out.ok?{ok:true,msg:out.msg}:fail(out.msg);
    }
    const res=commitStage();
    if(!res.ok){undoAll();return res;}
    if(!saved()){undoAll();return fail('存档失败，未计次或发放收入，可重试。');}
    return res;
  }
  const money=n=>'¥'+Number(n).toLocaleString('zh-CN');
  function fillCast(rows,chosen,fixed,rng=Math.random){
    const existing=new Set(chosen);
    if(fixed)existing.add(fixed.id);
    const remaining=Math.max(0,MAX_CAST-existing.size),unique=new Map();
    for(const p of rows)if(p?.id&&!existing.has(p.id)&&(!worker(p)||contactOK(p)))unique.set(p.id,p);
    const pool=[...unique.values()];
    const draw=list=>list.length?list.splice(Math.floor(rng()*list.length),1)[0]:null;
    const workers=pool.filter(p=>worker(p)&&contactOK(p)),watchers=pool.filter(p=>!worker(p)),result=[];
    // Reserve a worker if needed. Prefer observers for the other seats, then
    // use remaining eligible workers instead of leaving available seats empty.
    // Adding someone never marks interaction or confirmation.
    if(remaining&&!worker(fixed)&&!rows.some(p=>chosen.has(p.id)&&worker(p)&&contactOK(p))){
      const workerChoice=draw(workers);if(workerChoice)result.push(workerChoice.id);
    }
    while(result.length<remaining&&(watchers.length||workers.length))
      result.push(draw(watchers.length?watchers:workers).id);
    return result;
  }
  function open(ui,back,mode='',msg=''){
    const c=ctx();
    if(!c){
      ui.openModal('<h2 class="section-heading">'+TITLE+'</h2><p class="item-desc">仅限成年「失足妇女」或持有「我爱汗臭味」的角色登记或登台。</p><button class="btn-subtle" id="m3169Back" type="button">返回工业区</button>');
      document.getElementById('m3169Back').onclick=()=>back?back():ui.closeModal();return;
    }
    const refunded=claimRefund(c);if(refunded)msg=(msg?msg+' ':'')+refunded;
    const esc=ui.escapeAttr,pass=ticket(c),locked=heldCrew(c),modeNow=pass?'paid':mode||(locked?'perform':''),en=c.a.id;
    const face=p=>'<span class="m3170-face" aria-hidden="true">'+(window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true})||'')+'</span>';
    const identity=p=>face(p)+'<span class="m3170-person-text"><strong>'+esc(p.name)+'</strong><small>'+esc(p.job||'职业未登记')+
      (p.age>=18?' · '+p.age+' 岁':'')+'</small></span>';
    const fixedCard=p=>'<div class="m3170-fixed">'+identity(N().lookup(p.id)||nearby().find(q=>q.id===p.id)||p)+
      '<small>固定工友 · 已确认互动</small></div>';
    const choicesFor=id=>Object.entries(programs).filter(([key])=>!id||programAllowed(c.e,id,key));
    const programme='<fieldset id="m3169Program" class="m3170-programmes"><legend>节目（可多选）</legend>'+
      choicesFor(modeNow==='perform'?en:null).map(([id,p])=>'<label class="county-opt"><input type="checkbox" data-m3170-program value="'+id+'"><span>'+
        esc(p.label)+'<small>'+money(modeNow==='perform'?p.price:quote(c.a,id))+'</small>'+(programmeRules[id]?'<small>主表演者 '+({pelvis:'阴部',chest:'胸部',anus:'肛门',mouth:'口部'}[programmeRules[id].part])+
        '健康度、整洁度各 −'+programmeRules[id].cost+(programmeRules[id].conditions?'；会增加特殊状态':'')+'。</small>':'')+'</span></label>').join('')+'<p class="item-desc" id="m3175NoProgram" hidden>没有开放的工厂节目。可在个人设置中启用，或更换表演者。</p></fieldset>';
    const button=(id,title,cls='btn-subtle')=>'<button type="button" id="'+id+'" class="'+cls+'">'+title+'</button>';
    const check=(id,copy)=>'<label class="county-opt"><input type="checkbox" id="'+id+'"> '+copy+'</label>';
    const toolbar='<div class="county-choices">'+button('m3169Back',modeNow==='paid'?'返回工地（保留登记）':'返回工业区')+
      (modeNow==='paid'?button('m3169Refresh','刷新工地人员'):'')+(modeNow==='perform'&&locked?button('m3169ReleaseCrew','取消这位工友'):'')+'</div>';
    let body='';
    if(modeNow==='watch')body='<h3>第 1 步 · 选表演者和节目</h3>'+
      '<h4>表演者</h4><div id="m3169Star"></div>'+programme+
      check('m3169Join','我也参与互动')+'<p class="item-desc" id="m3169Rules"></p>'+
      check('m3169PayConsent','确认登记，不扣钱；离开工业区或取消不发奖励')+button('m3169Buy','确认登记','btn-primary');
    else if(modeNow==='paid')body='<h3>第 2 步 · 在工地找人</h3><p class="item-desc">预计奖励 '+money(rewardOf(c.a,pass))+' · '+esc(ticketPrograms(pass).map(key=>get(key)?.label).filter(Boolean).join('、')||'节目')+'。在这里认识农民工后可回本页。离开工业区会取消登记，不扣钱也不发奖励。</p>'+
      (pass.crew?fixedCard(pass.crew)+
        '<p class="item-desc">可另选其他在场人员。'+(ticketPrograms(pass).includes('crew_queue')?
          '排队打饭至少三位勾选互动（不含主表演者）；同场的三人成行沿用完整互动名单。':
          exactTrio(ticketPrograms(pass))?'三人成行使用两位互动者，加上主表演者共三人。':'至少一位工友参与互动。')+'</p>'+
        '<div id="m3169List"></div><div id="m3170Trio"></div><div id="m3169Confirm"></div>'+button('m3169Finish','确认完成','btn-primary'):
        '<p class="item-desc">先返回工地，找农民工对话，点击「一起玩吧」，以这位角色的身份确认。确认后会自动回到这一步。</p>')+
      '<div class="county-choices">'+button('m3169CancelTicket','取消登记')+'</div>';
    else if(modeNow==='perform')body=staging(c)?'<h3>登台 · 选节目与到场人员</h3>'+(locked?fixedCard(locked):'')+programme+
      '<p class="item-desc" id="m3169Rules"></p><div id="m3169List"></div><div id="m3170Trio"></div><div id="m3169Confirm"></div>'+button('m3169Finish','确认完成','btn-primary'):
      '<p class="item-desc">请先到个人设置，勾选并保存「允许本人在剧场登台」。</p>'+button('m3169Settings','打开个人设置');
    else body='<p class="item-desc">登记不扣钱。完成后奖励发到当前角色的个人钱包；观众路线中，失足妇女按基础奖励结算，其余符合偏好的角色奖励多 50%。完成才记观演次数。</p>'+
      '<div class="county-choices">'+button('m3169Watch','我是观众','btn-primary')+button('m3169Perform','我要登台')+'</div>';
    ui.openModal('<section id="m3169Industry" class="m394-theatre"><h2 class="section-heading">'+TITLE+'</h2><div class="m390-club-body">'+
      '<p class="item-desc">这是成年角色的虚构舞台演出，画面淡出。道具节目只用舞台仿制品，不进行真实操作。</p>'+
      (()=>{const rx=window.M3Clothing?.workshopReaction?.(c.a.id,'theatre');return rx?'<p class="item-desc">套装联动（'+rx.count+'/'+rx.total+'）：'+esc(rx.text)+'</p>':'';})()+
      body+'<p id="m3169Feedback" class="item-desc" role="status">'+esc(msg)+'</p>'+toolbar+'</div></section>','n2-street-modal');
    const root=document.getElementById('m3169Industry');
    const f=id=>root.querySelector('#'+id), active=()=>root.isConnected&&N().actor()?.id===en&&now()&&E().state===c.s;
    const on=(id,type,fn)=>f(id)?.addEventListener(type,ev=>{if(active())fn(ev);});
    const show=out=>{f('m3169Feedback').textContent=out.msg;};
    const close=()=>back?back():ui.closeModal();
    on('m3169Back','click',()=>modeNow==='paid'?ui.closeModal():close());
    on('m3169Watch','click',()=>open(ui,back,'watch'));
    on('m3169Perform','click',()=>open(ui,back,'perform'));
    on('m3169Settings','click',()=>N().settings(ui,{onBack:()=>open(ui,back,'perform')}));
    on('m3169Refresh','click',()=>{window.N2Town.refresh(ui);open(ui,back,'paid','已刷新。原登记仍有效。');});
    on('m3169ReleaseCrew','click',()=>{
      if(!locked)return;
      const before=c.s[stateKey],performers={...before.performers};
      delete performers[toID(c.a.id)];
      c.s[stateKey]={...before,performers};
      if(!saved()){restore(c.s,stateKey,before);return show(fail('存档失败，未取消。'));}
      open(ui,back,'perform','固定工友已取消。');
    });
    on('m3169Buy','click',()=>{
      const out=buy({keys:getKeys(),starId:starId,join:f('m3169Join').checked,confirm:f('m3169PayConsent').checked});
      if(out.ok)open(ui,back,'paid',out.msg);else show(out);
    });
    on('m3169CancelTicket','click',()=>{
      const btn=f('m3169CancelTicket');
      if(btn.dataset.armed!=='yes'){btn.dataset.armed='yes';btn.textContent='确认取消，不领取奖励';return;}
      const out=discard();if(out.ok)open(ui,back,'',out.msg);else show(out);
    });
    const rosterList=f('m3169List'),confirm=f('m3169Confirm'),trioBox=f('m3170Trio'),star=pass?N().lookup(pass.starId):c.a;
    const chosen=new Set(),joined=new Set(),agree=new Set(),trio=new Set();
    let starId='';
    const getKeys=()=>pass?ticketPrograms(pass):[...root.querySelectorAll('[data-m3170-program]:checked')].map(x=>x.value);
    const selectedCrew=pass?.crew||locked;
    const available=pass?nearby().filter(p=>N().known(p.id)&&contactOK(p)&&p.id!==star?.id&&p.id!==pass.crew?.id):
      roster(c).filter(p=>p.id!==c.a.id&&p.id!==locked?.id);
    const people=new Map([c.a,star,selectedCrew,...available].filter(Boolean).map(p=>[p.id,p]));
    const personName=id=>people.get(id)?.name||'已不在场';
    const eligibleToJoin=()=>available.filter(p=>chosen.has(p.id)&&contactOK(p)&&!joined.has(p.id));
    const toggle=(set,id,checked)=>checked?set.add(id):set.delete(id);
    const rule=()=>{
      const keys=getKeys(),fRule=f('m3169Rules');
      const none=f('m3175NoProgram');
      if(none)none.hidden=(modeNow==='perform'?choicesFor(en).length:choicesFor(starId).length)>0;
      if(!fRule)return;
      const total=modeNow==='watch'?ticketTotal(c.a,keys):keys.reduce((sum,key)=>sum+get(key).price,0);
      fRule.textContent=keys.length?'已选 '+keys.length+' 项 · '+'预计奖励 '+money(total)+
        (keys.includes('crew_queue')&&keys.includes('crew_trio')?'。两个节目共用完整互动名单，至少 3 位。':'。每项按该节目人数要求核对。'):'先勾选节目，再逐位确认。';
    };
    const presentLabel=(key,p,copy,checked,type='checkbox')=>'<label class="county-opt"><input type="'+type+'" data-m3169-'+key+
      ' value="'+esc(p.id)+'" '+(type==='radio'?'name="m3170StarChoice" ':'')+(checked?'checked':'')+'> '+copy+'</label>';
    function picker(target,rows,{kind,card,onChoice,summary}){
      if(!target)return;
      let page=0,selectedOnly=false;
      target.innerHTML='<label class="n2-label">按姓名或职业搜索<input type="search" placeholder="姓名或职业" '+(kind==='cast'?'id="m3169Search"':'id="m3170StarSearch"')+'></label>'+
        '<label class="n2-label">性别<select data-picker-gender><option value="">全部</option><option value="F">女</option><option value="M">男</option></select></label>'+
        (kind==='cast'&&!pass?'<div class="county-choices">'+button('m3171RandomFill','随机补满 12 人','btn-jade')+button('m3192AllInteract','全部互动')+'</div>':'')+
        (kind==='cast'?'<div class="m3172-roster-tabs" role="group" aria-label="名单筛选">'+
          '<button type="button" class="btn-subtle" data-m3172-view="all" aria-pressed="true">全部人员</button>'+
          '<button type="button" class="btn-subtle" data-m3172-view="selected" aria-pressed="false">已选名单（0）</button></div>':'')+
        '<p data-picker-summary class="item-desc" role="status"></p><div class="m3169-cast" data-picker-cards></div>'+
        '<nav class="m3170-pager" aria-label="人员分页"><button type="button" data-page-delta="-1">上一页</button>'+
        '<span data-picker-page aria-live="polite"></span><button type="button" data-page-delta="1">下一页</button></nav>';
      const input=target.querySelector('input[type=search]'),gender=target.querySelector('[data-picker-gender]'),cards=target.querySelector('[data-picker-cards]');
      const summaryText=()=>{
        target.querySelector('[data-picker-summary]').textContent=summary();
        const fill=target.querySelector('#m3171RandomFill');
        if(fill)fill.disabled=chosen.size+(locked?1:0)>=MAX_CAST;
        const allInteract=target.querySelector('#m3192AllInteract');
        if(allInteract)allInteract.disabled=!eligibleToJoin().length;
        const selectedButton=target.querySelector('[data-m3172-view="selected"]');
        if(selectedButton)selectedButton.textContent='已选名单（'+((pass?joined.size:chosen.size)+(selectedCrew?1:0))+'）';

      };
      function render(){
        const query=input.value.trim().toLocaleLowerCase(),members=pass?joined:chosen;
        const filtered=rows.filter(p=>(!selectedOnly||members.has(p.id))&&
          (!gender.value||p.gender===gender.value)&&(p.name+' '+(p.job||'')).toLocaleLowerCase().includes(query));
        const perPage=selectedOnly?MAX_CAST:5;
        const pages=Math.max(1,Math.ceil(filtered.length/perPage));page=Math.min(pages-1,Math.max(0,page));
        const pinned=selectedOnly&&selectedCrew?fixedCard(selectedCrew):'';
        cards.innerHTML=pinned+(filtered.slice(page*perPage,page*perPage+perPage).map(p=>'<section data-cast="'+esc(p.id)+'"><div class="m3170-identity">'+identity(p)+'</div>'+
          card(p)+'</section>').join('')||(pinned?'':'<p class="item-desc">'+
          (selectedOnly?'这里还没有符合条件的已选人员。可返回「全部人员」继续选择。':'没有符合条件的人员。')+'</p>'));
        target.querySelector('.m3170-pager').hidden=selectedOnly;
        target.querySelectorAll('[data-m3172-view]').forEach(btn=>
          btn.setAttribute('aria-pressed',String((btn.dataset.m3172View==='selected')===selectedOnly)));
        target.querySelector('[data-picker-page]').textContent=(page+1)+' / '+pages+' 页 · '+filtered.length+' 人';
        target.querySelector('[data-page-delta="-1"]').disabled=page===0;
        target.querySelector('[data-page-delta="1"]').disabled=page+1===pages;
        summaryText();
      }
      input.oninput=gender.onchange=()=>{if(active()){page=0;render();}};
      target.querySelectorAll('[data-page-delta]').forEach(btn=>btn.onclick=()=>{if(active()){page+=Number(btn.dataset.pageDelta);render();}});
      function switchView(selected){
        selectedOnly=selected;page=0;input.value='';render();
      }
      target.querySelectorAll('[data-m3172-view]').forEach(btn=>btn.onclick=()=>{
        if(active())switchView(btn.dataset.m3172View==='selected');
      });
      cards.onchange=ev=>{if(active()){onChoice(ev);if(selectedOnly)render();else summaryText();}};
      render();return {render,showSelected:()=>switchView(true)};
    }
    function sync(reset=false){
      if(!confirm)return;
      if(reset){agree.clear();trio.clear();}
      const ids=[star?.id,...(pass?[c.a.id,...joined]:chosen)].filter(Boolean);
      const confirmDone=ids.filter(id=>agree.has(id)).length;
      const confirmOpen=(()=>{try{return localStorage.getItem('rta_r4_industry_confirm_open')!=='0';}catch{return true;}})();
      confirm.innerHTML=ids.length?'<div class="m32188-confirm-wrap"><details class="m32188-confirm-fold" id="m3169ConfirmFold"'+(confirmOpen?' open':'')+'>'+
        '<summary class="m32188-confirm-summary">'+
          '<span class="m32188-confirm-title" id="m3169ConfirmSummaryText">逐位确认本场参与（已确认 '+confirmDone+'/'+ids.length+'）</span>'+
          '<button type="button" id="m3169ConfirmAll" class="btn-subtle m32188-confirm-all">'+(confirmDone===ids.length?'取消全选':'一键全选')+'</button>'+
        '</summary>'+
        '<div class="m32188-confirm-list">'+ids.map(id=>
          '<label class="county-opt"><input type="checkbox" data-m3169-confirm value="'+esc(id)+'" '+(agree.has(id)?'checked':'')+'> '+esc(personName(id))+' · 本人确认</label>').join('')+
        '</div></details></div>':'';
      const syncConfirmHeader=()=>{
        const boxes=[...confirm.querySelectorAll('[data-m3169-confirm]')];
        const done=boxes.filter(x=>x.checked).length;
        const txt=confirm.querySelector('#m3169ConfirmSummaryText');
        const allBtn=confirm.querySelector('#m3169ConfirmAll');
        if(txt)txt.textContent='逐位确认本场参与（已确认 '+done+'/'+boxes.length+'）';
        if(allBtn){allBtn.disabled=!boxes.length;allBtn.textContent=boxes.length&&done===boxes.length?'取消全选':'一键全选';}
      };
      confirm.querySelector('#m3169ConfirmFold')?.addEventListener('toggle',ev=>{
        try{localStorage.setItem('rta_r4_industry_confirm_open',ev.target.open?'1':'0');}catch{}
      });
      confirm.querySelector('#m3169ConfirmAll')?.addEventListener('click',ev=>{
        ev.preventDefault();ev.stopPropagation();
        if(!active())return;
        const boxes=[...confirm.querySelectorAll('[data-m3169-confirm]')];
        const check=boxes.some(x=>!x.checked);
        for(const box of boxes){box.checked=check;toggle(agree,box.value,check);}
        syncConfirmHeader();
      });
      const activeCast=[...(selectedCrew?[selectedCrew.id]:[]),...(pass?.join?[c.a.id]:[]),...joined];
      const preview=document.createElement('p');
      preview.className='item-desc';preview.dataset.wearPreview='yes';
      const types=getKeys(),byId=new Map([...available,...nearby(),c.a,...(selectedCrew?[selectedCrew]:[])].map(p=>[p.id,p]));
      const peers=activeCast.filter(id=>byId.has(id));
      const trioPlan=exactTrio(types)&&peers.length>2?[...trio].filter(id=>byId.has(id)):peers;
      if(star&&types.length){
        const records=experiencePlan(c.e,star,peers,byId,types);
        if(records.error){
          preview.textContent=records.error;
          confirm.append(preview);
        }else if(window.M3174ProfileHealth?.renderWearDetails){
          const fold=document.createElement('details');fold.className='m32189-wear-fold';fold.dataset.wearPreview='yes';
          const sum=document.createElement('summary');sum.className='m32189-wear-summary';
          sum.innerHTML='<span class="m32189-wear-title">扣减预览 · 合并</span><span class="m32189-wear-meta">展开查看明细</span>';
          const box=document.createElement('div');box.className='m32189-wear-body';
          window.M3174ProfileHealth.renderWearDetails(box,c.e,industryWear(star,peers,byId,types,trioPlan,records));
          if(box.childNodes.length){fold.append(sum,box);confirm.append(fold);}
        }
      }
      if(!trioBox)return;
      const showTrio=exactTrio(getKeys())&&activeCast.length>2;
      const forced=showTrio?activeCast.filter(id=>id===selectedCrew?.id||pass?.join&&id===c.a.id):[];
      for(const id of forced)trio.add(id);
      trioBox.innerHTML=showTrio?'<fieldset><legend>三人成行 · 单独选择两位互动者</legend><p class="item-desc">其他节目仍用完整互动名单。</p>'+
        activeCast.map(id=>'<label class="county-opt"><input type="checkbox" data-m3169-trio value="'+esc(id)+'" '+(trio.has(id)?'checked ':'')+
        (forced.includes(id)?'disabled':'')+'> '+esc(personName(id))+'</label>').join('')+'</fieldset>':'';
    }
    if(confirm)confirm.onchange=ev=>{
      if(active()&&ev.target.matches('[data-m3169-confirm]')){
        toggle(agree,ev.target.value,ev.target.checked);
        const boxes=[...confirm.querySelectorAll('[data-m3169-confirm]')];
        const done=boxes.filter(x=>x.checked).length;
        const txt=confirm.querySelector('#m3169ConfirmSummaryText');
        const allBtn=confirm.querySelector('#m3169ConfirmAll');
        if(txt)txt.textContent='逐位确认本场参与（已确认 '+done+'/'+boxes.length+'）';
        if(allBtn){allBtn.disabled=!boxes.length;allBtn.textContent=boxes.length&&done===boxes.length?'取消全选':'一键全选';}
      }
    };
    if(trioBox)trioBox.onchange=ev=>{if(active()&&ev.target.matches('[data-m3169-trio]')){
      if(ev.target.checked&&trio.size>=2){ev.target.checked=false;return;}
      toggle(trio,ev.target.value,ev.target.checked);sync();}};
    picker(f('m3169Star'),stars(c),{kind:'star',
      card:p=>presentLabel('star',p,'选择表演者',starId===p.id,'radio'),
      onChoice:ev=>{
        if(!ev.target.matches('[data-m3169-star]'))return;
        starId=ev.target.value;
        for(const input of root.querySelectorAll('[data-m3170-program]')){
          const allowed=programAllowed(c.e,starId,input.value);
          input.closest('label').hidden=!allowed;
          if(!allowed)input.checked=false;
        }
        rule();
      },
      summary:()=>starId?'已选：'+(N().lookup(starId)?.name||'表演者'):'请选择一位表演者'});
    const renderCast=picker(rosterList,available.sort((a,b)=>Number(worker(b))-Number(worker(a))||a.name.localeCompare(b.name,'zh-CN')),{kind:'cast',
      card:p=>worker(p)&&!contactOK(p)?'<small>工友须参与互动；此角色未开放互动，不能加入。</small>':
        (pass?'':presentLabel('present',p,'加入名单',chosen.has(p.id)))+
        (contactOK(p)?presentLabel('interact',p,'参与互动',joined.has(p.id)):'<small>未开放互动，只可观看</small>'),
      onChoice:ev=>{
        if(!ev.target.matches('[data-m3169-present],[data-m3169-interact]'))return;
        const id=ev.target.value,row=ev.target.closest('[data-cast]'),present=row.querySelector('[data-m3169-present]'),interact=row.querySelector('[data-m3169-interact]');
        if(!pass&&ev.target.checked&&!chosen.has(id)&&chosen.size+(locked?1:0)>=MAX_CAST){
          ev.target.checked=false;return show(fail('到场名单已满 12 人，请先移除一位。'));
        }
        if(ev.target===interact){toggle(joined,id,interact.checked);if(present&&interact.checked){chosen.add(id);present.checked=true;}}
        else{toggle(chosen,id,present.checked);if(!present.checked&&interact){joined.delete(id);interact.checked=false;}}
        sync(true);
      },
      summary:()=>pass?'已选其他互动者 '+joined.size+' 位':'已选 '+(chosen.size+(locked?1:0))+' 人 · 互动 '+(joined.size+(locked?1:0))+' 位'});
    on('m3171RandomFill','click',()=>{
      const gender=rosterList?.querySelector('[data-picker-gender]')?.value||'';
      const pool=gender?available.filter(p=>p.gender===gender):available;
      const gLabel=gender==='M'?'男':gender==='F'?'女':'';
      const added=fillCast(pool,chosen,locked);
      for(const id of added)chosen.add(id);
      renderCast?.showSelected();sync();
      const poolShort=chosen.size+(locked?1:0)<MAX_CAST;
      show({msg:added.length?'已'+(gLabel?'按「'+gLabel+'」':'')+'随机补入 '+added.length+' 人，未替任何人勾选互动或确认。'+
        (poolShort?'当前'+(gLabel?'「'+gLabel+'」':'')+'没有更多符合条件的人选。':''):'没有更多'+(gLabel?'「'+gLabel+'」':'')+'可补入的人选。'});
    });
    on('m3192AllInteract','click',()=>{
      const added=eligibleToJoin();
      if(!added.length)return;
      for(const person of added)joined.add(person.id);
      renderCast?.showSelected();sync(true);
      show({msg:'已勾选 '+added.length+' 位互动者。仅观看者不变，请逐位确认。'});
    });
    on('m3169Program','change',()=>{rule();sync(true);});rule();sync();
    on('m3169Finish','click',()=>{
      const payload={mode:pass?'watch':'perform',keys:getKeys(),trio:[...trio],audience:[...chosen],interact:[...joined],
        confirmed:[...agree],serial:pass?.serial,performStamp:c.book.shows||0};
      const runFinish=()=>{
        const out=finish(payload);
        if(out.ok){ui.renderAll();open(ui,back,'',out.msg);}else show(out);
      };
      const health=window.M3174ProfileHealth;
      if(star&&payload.keys.length&&health?.lowWearList&&health?.preConfirm){
        const byId=new Map([...available,...nearby(),c.a,...(selectedCrew?[selectedCrew]:[])].map(p=>[p.id,p]));
        const peers=[...(selectedCrew?[selectedCrew.id]:[]),...(pass?.join?[c.a.id]:[]),...joined].filter(id=>byId.has(id));
        const trioPlan=exactTrio(payload.keys)&&peers.length>2?[...trio].filter(id=>byId.has(id)):peers;
        const records=experiencePlan(c.e,star,peers,byId,payload.keys);
        if(!records.error){
          const lowItems=health.lowWearList(c.e,industryWear(star,peers,byId,payload.keys,trioPlan,records));
          if(lowItems.length){
            document.getElementById('m3169LowWearDialog')?.remove();
            const d=document.createElement('dialog');
            d.id='m3169LowWearDialog';
            d.className='m344-purchase-dialog';
            d.setAttribute('aria-labelledby','m3169LowWearTitle');
            d.innerHTML='<h3 id="m3169LowWearTitle" style="color:#a01c1c;margin-top:0">⚠ 低健康度提示</h3>'+
              '<p class="item-desc">本次可能耗损低健康部位：</p>'+
              '<ul class="m391-club-types" style="background:#fbe2df;border-radius:8px;padding:8px 12px;margin:8px 0;">'+
              lowItems.map(it=>'<li style="color:#a01c1c;font-weight:600">'+esc(it.text)+'</li>').join('')+'</ul>'+
              '<p class="item-desc">仍要继续？此确认不代替参与者本人同意。</p>'+
              '<div class="county-choices">'+button('m3169LowWearCancel','取消')+button('m3169LowWearOk','确认继续','btn-primary')+'</div>';
            root.append(d);
            const close=()=>{d.close();d.remove();};
            d.querySelector('#m3169LowWearCancel').onclick=close;
            d.addEventListener('cancel',ev=>{ev.preventDefault();close();});
            d.querySelector('#m3169LowWearOk').onclick=()=>{close();health.preConfirm(c.e,lowItems);runFinish();};
            d.showModal();
            return;
          }
        }
      }
      runFinish();
    });
  }
  window.M3169IndustryStage=Object.freeze({programs,worker,qualified,clear,quote,buy,discard,finish,open,fillCast,prefKey,programAllowed,canInvite,acceptCrew,dialog});
})();
