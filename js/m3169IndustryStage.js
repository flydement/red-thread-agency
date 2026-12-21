'use strict';
(()=>{
  const TITLE='农民工福利';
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
  const quote=(actor,key)=>get(key)?get(key).price*(actor?.job==='失足妇女'?1:1.5):0;
  const fail=msg=>({ok:false,msg});
  const toID=p=>'p:'+p;
  const clear=(e,next)=>{
    const book=e.state[stateKey];
    if(e.state.currentScene===scene&&next!==scene&&book)
      e.state[stateKey]={...book,tickets:{},performers:{}};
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
      id:p.id,name:p.name,age:p.age,job:p.job,privateDailyIntimacyPreference:p.privateDailyIntimacyPreference};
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
  function buy({key,starId,join=false,confirm=false}={}){
    const c=ctx(),p=get(key);
    if(!c||!p)return fail('目前无法购买该节目。');
    if(ticket(c))return fail('已有未完成的票，请先完成、取消或离开工业区。');
    const star=stars(c).find(x=>x.id===starId);
    if(!star||!contactOK(star))return fail('请选择符合条件且开放本节目的表演者。');
    if(key==='crew_trio'&&join!==true)return fail('三人成行必须勾选「我也参与互动」。');
    if(confirm!==true)return fail('请先确认票价和离场不退款规则。');
    const cost=quote(c.a,key),purse=N().profile(c.a.id),balance=purse.personalBalance;
    const serial=(c.book.issued||0)+1;
    if(!Number.isSafeInteger(serial)||serial<1)return fail('票号异常，未扣费。');
    if(!N().pay(cost,c.a.id,{source:'personal'}))return fail('个人钱包余额不足，未出票。');
    const prior=c.s[stateKey];
    const row={serial,key,starId,join:join===true,cost};
    c.s[stateKey]={...c.book,issued:serial,tickets:{...c.book.tickets,[toID(c.a.id)]:row}};
    if(!saved()){purse.personalBalance=balance;restore(c.s,stateKey,prior);return fail('存档失败，未扣费。');}
    return {ok:true,msg:'已出票。现在找一位认识的农民工；刷新工地不会作废。'};
  }
  function discard(){
    const c=ctx();if(!c||!ticket(c))return fail('没有待完成的票。');
    const old=c.s[stateKey],tickets={...c.book.tickets};delete tickets[toID(c.a.id)];
    c.s[stateKey]={...c.book,tickets};
    if(!saved()){restore(c.s,stateKey,old);return fail('存档失败，票未取消。');}
    return {ok:true,msg:'已取消本场票，不退费。'};
  }
  function finish({mode,key,audience=[],interact=[],confirmed=[],serial=null,performStamp=null}={}){
    const c=ctx();
    if(!c)return fail('请在工业区以符合条件的成年角色参加。');
    const pass=ticket(c),watch=mode==='watch',live=mode==='perform',fixed=watch?pass?.crew:heldCrew(c);
    if(!watch&&!live)return fail('请选择参与方式。');
    if(watch&&(!pass||pass.serial!==serial))return fail('这张票已失效或已经结算。');
    if(watch&&!pass.crew)return fail('请先去工友对话，点击「一起玩吧」并确认。');
    if(live&&performStamp!==(c.book.shows||0))return fail('本场页面已过期，请重新打开。');
    const type=watch?pass.key:key,p=get(type);
    const star=watch?stars(c).find(x=>x.id===pass.starId):c.a;
    if(!p||!star||!contactOK(star)||live&&!staging(c))
      return fail('演员或节目不符合条件，登台须在个人设置里开启。');
    const validList=xs=>Array.isArray(xs)&&xs.length<=12&&new Set(xs).size===xs.length;
    if(!validList(audience)||!validList(interact)||!Array.isArray(confirmed)||new Set(confirmed).size!==confirmed.length)
      return fail('名单中不能有重复角色。');
    const byId=new Map(roster(c).map(x=>[x.id,x]));
    if(watch)for(const row of nearby())if(!byId.has(row.id))byId.set(row.id,row);
    if(fixed&&!byId.has(fixed.id))byId.set(fixed.id,fixed);
    const cast=watch?[c.a.id,fixed.id,...interact]:fixed?[fixed.id,...audience]:audience;
    const joined=watch?(pass.join?cast.slice():cast.slice(1)):fixed?[fixed.id,...interact]:interact;
    if(!validList(cast)||!validList(joined)||cast.includes(star.id)||joined.some(id=>!cast.includes(id)||!contactOK(byId.get(id)))||
      cast.some(id=>!byId.has(id)))return fail('互动者必须来自名单，且同意互动。');
    if(joined.length<p.min)return fail('此节目至少需要 '+p.min+' 位勾选互动（不含主表演者）。');
    if(!joined.some(id=>worker(byId.get(id)))||cast.some(id=>worker(byId.get(id))&&!joined.includes(id)))
      return fail('至少要有一位农民工，而且所有入场工友都须勾选互动。');
    if(type==='crew_trio'&&joined.length!==2)return fail('三人成行须恰好两位互动者，加上主表演者共三人。');
    if(watch&&interact.some(id=>id===c.a.id||id===pass.crew.id||!nearby().some(q=>q.id===id)||!N().known(id)))
      return fail('其他互动者请从在场、自己认识的人里选。已确认的工友无需再次选择。');
    const all=[star.id,...cast];
    if((fixed?new Set([...confirmed,fixed.id]):new Set(confirmed)).size!==all.length||!all.every(id=>confirmed.includes(id)||id===fixed?.id))return fail('请让每一位到场角色分别确认。');
    const show=(c.book.shows||0)+1;
    if(!Number.isSafeInteger(show)||show<1)return fail('场次编号异常。');
    const oldStats=c.s.m393PerformanceStats,bookBefore=c.s[stateKey];
    let next=S().nextState(oldStats,{id:star.id,receipt:'industrial-'+show,type,label:p.label,
      audience:cast.length-joined.length,interactions:joined.length,completed:true});
    if(!next)return fail('场次已登记。');
    for(const id of cast)next=S().nextVisitorState(next,{id,type,label:p.label,interacted:joined.includes(id)});
    if(!next)return fail('无法登记观演统计。');
    const payee=N().profile(star.id),balance=payee.personalBalance,wage=watch?pass.cost:p.price;
    if(!N().credit(wage,star.id,{source:'personal'}))return fail('演员钱包无法收款。');
    const tickets={...c.book.tickets},performers={...c.book.performers};
    if(watch)delete tickets[toID(c.a.id)];
    if(live)delete performers[toID(c.a.id)];
    c.s.m393PerformanceStats=next;c.s[stateKey]={...c.book,shows:show,tickets,performers};
    if(!saved()){
      payee.personalBalance=balance;restore(c.s,'m393PerformanceStats',oldStats);restore(c.s,stateKey,bookBefore);
      return fail('存档失败，未计次或发放收入，可重试。');
    }
    return {ok:true,msg:'已完成「'+p.label+'」。本场只进入观演统计，收入 '+money(wage)+'。'};
  }
  const money=n=>'¥'+Number(n).toLocaleString('zh-CN');
  function open(ui,back,mode='',msg=''){
    const c=ctx();
    if(!c){
      ui.openModal('<h2 class="section-heading">'+TITLE+'</h2><p class="item-desc">仅限成年「失足妇女」或持有「我爱汗臭味」的角色购票或登台。</p><button class="btn-subtle" id="m3169Back" type="button">返回工业区</button>');
      document.getElementById('m3169Back').onclick=()=>back?back():ui.closeModal();return;
    }
    const esc=ui.escapeAttr,pass=ticket(c),locked=heldCrew(c),modeNow=pass?'paid':mode||(locked?'perform':''),en=c.a.id;
    const options=(rows)=>'<option value="">请选择</option>'+rows.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+esc(p.job||'职业未登记')+'</option>').join('');
    const programMenu='<label class="n2-label">节目<select id="m3169Program"><option value="">请选择节目</option>'+
      Object.entries(programs).map(([id,p])=>'<option value="'+id+'">'+esc(p.label)+' · '+money(modeNow==='perform'?p.price:quote(c.a,id))+'</option>').join('')+'</select></label>';
    const button=(id,title,cls='btn-subtle')=>'<button type="button" id="'+id+'" class="'+cls+'">'+title+'</button>';
    const check=(id,copy)=>'<label class="county-opt"><input type="checkbox" id="'+id+'"> '+copy+'</label>';
    const toolbar='<div class="county-choices">'+button('m3169Back',modeNow==='paid'?'返回工地（保留票）':'返回工业区')+
      (modeNow==='paid'?button('m3169Refresh','刷新工地人员'):'')+(modeNow==='perform'&&locked?button('m3169ReleaseCrew','取消这位工友'):'')+'</div>';
    let body='';
    if(modeNow==='watch')body='<h3>第 1 步 · 选表演者并购票</h3>'+
      '<label class="n2-label">表演者<select id="m3169Star">'+options(stars(c))+'</select></label>'+programMenu+
      check('m3169Join','我也参与互动')+'<p class="item-desc" id="m3169Rules"></p>'+
      check('m3169PayConsent','确认从个人钱包购票，离开工业区或取消不退款')+button('m3169Buy','付款出票','btn-primary');
    else if(modeNow==='paid')body='<h3>第 2 步 · 在工地找人</h3><p class="item-desc">已付 '+money(pass.cost)+' · '+esc(get(pass.key)?.label||'节目')+'。在这里认识农民工后可回本页。离开工业区则票作废。</p>'+
      (pass.crew?'<p class="item-desc"><strong>固定工友：'+esc(pass.crew.name)+' · 已确认互动</strong></p>'+
        '<p class="item-desc">可另选其他在场人员。三人成行固定三人；排队打饭至少三位勾选互动（不含主表演者）。</p>'+
        '<div id="m3169List"></div><div id="m3169Confirm"></div>'+button('m3169Finish','确认完成','btn-primary'):
        '<p class="item-desc">先返回工地，找农民工对话，点击「一起玩吧」，以这位角色的身份确认。确认后会自动回到这一步。</p>')+
      '<div class="county-choices">'+button('m3169CancelTicket','取消票（不退款）')+'</div>';
    else if(modeNow==='perform')body=staging(c)?'<h3>登台 · 选节目与到场人员</h3>'+(locked?'<p class="item-desc"><strong>固定工友：'+esc(locked.name)+' · 已确认互动</strong></p>':'')+programMenu+
      '<p class="item-desc" id="m3169Rules"></p><div id="m3169List"></div><div id="m3169Confirm"></div>'+button('m3169Finish','确认完成','btn-primary'):
      '<p class="item-desc">请先到个人设置，勾选并保存「允许本人在剧场登台」。</p>'+button('m3169Settings','打开个人设置');
    else body='<p class="item-desc">失足妇女按原价购票，其余符合偏好的角色加价 50%。先购票，再到工业区找自己认识的农民工。正式完成才记观演次数。</p>'+
      '<div class="county-choices">'+button('m3169Watch','我是观众','btn-primary')+button('m3169Perform','我要登台')+'</div>';
    ui.openModal('<section id="m3169Industry" class="m394-theatre"><h2 class="section-heading">'+TITLE+'</h2><div class="m390-club-body">'+
      '<p class="item-desc">这是成年角色的虚构舞台演出，画面淡出。道具节目只用舞台仿制品，不进行真实操作。</p>'+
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
    on('m3169Refresh','click',()=>{window.N2Town.refresh(ui);open(ui,back,'paid','已刷新。原票仍有效。');});
    on('m3169ReleaseCrew','click',()=>{
      if(!locked)return;
      const before=c.s[stateKey],performers={...before.performers};
      delete performers[toID(c.a.id)];
      c.s[stateKey]={...before,performers};
      if(!saved()){restore(c.s,stateKey,before);return show(fail('存档失败，未取消。'));}
      open(ui,back,'perform','固定工友已取消。');
    });
    on('m3169Buy','click',()=>{
      const out=buy({key:f('m3169Program').value,starId:f('m3169Star').value,join:f('m3169Join').checked,confirm:f('m3169PayConsent').checked});
      if(out.ok)open(ui,back,'paid',out.msg);else show(out);
    });
    on('m3169CancelTicket','click',()=>{
      const btn=f('m3169CancelTicket');
      if(btn.dataset.armed!=='yes'){btn.dataset.armed='yes';btn.textContent='确认取消，不退款';return;}
      const out=discard();if(out.ok)open(ui,back,'',out.msg);else show(out);
    });
    const checked=(group)=>[...root.querySelectorAll('[data-m3169-'+group+']:checked')].map(el=>el.value);
    const getKey=()=>f('m3169Program')?.value||pass?.key;
    const rule=()=>{
      const p=get(getKey());
      if(f('m3169Rules'))f('m3169Rules').textContent=p?(getKey()==='crew_trio'?'须有一位农民工，恰好两位互动者；加上主表演者共三人。':'须有农民工勾选互动；最少 '+p.min+' 位互动者（不含主表演者）。'):'先选节目，再逐位确认。';
    };
    const list=f('m3169List'),confirm=f('m3169Confirm'),star=pass?N().lookup(pass.starId):c.a;
    const sync=()=>{
      if(!confirm)return;
      const ids=[star?.id,...(pass?[c.a.id,...checked('interact')]:checked('present'))].filter(Boolean);
      confirm.innerHTML=ids.length?'<fieldset><legend>逐位确认本场参与</legend>'+ids.map(id=>
        '<label class="county-opt"><input type="checkbox" data-m3169-confirm value="'+esc(id)+'"> '+esc(N().lookup(id)?.name||'已不在场')+' · 本人确认</label>').join('')+'</fieldset>':'';
    };
    if(list){
      const near=pass?window.N2Town.nearby().filter(p=>N().known(p.id)&&contactOK(p)&&p.id!==star?.id&&p.id!==pass.crew?.id):roster(c).filter(p=>p.id!==c.a.id&&p.id!==locked?.id);
      const shown=near.sort((a,b)=>Number(worker(b))-Number(worker(a))||a.name.localeCompare(b.name,'zh-CN'));
      const label=(key,row,copy)=>'<label class="county-opt"><input type="checkbox" data-m3169-'+key+' value="'+esc(row.id)+'"> '+copy+'</label>';
      list.innerHTML='<label class="n2-label">筛选人员<input type="search" id="m3169Search" placeholder="姓名或职业"></label>'+
        (shown.length?'<div class="m3169-cast">'+shown.map(p=>'<section data-cast="'+esc(p.name+' '+p.job)+'"><strong>'+esc(p.name)+' · '+esc(p.job||'职业未登记')+'</strong>'+
          (pass?'':label('present',p,'加入名单'))+(contactOK(p)?label('interact',p,'参与互动'):'<small>未开放互动，只可观看</small>')+'</section>').join('')+'</div>':
          '<p class="item-desc">暂时没有可选人员。可返回工地打招呼，或刷新现场。</p>');
      on('m3169Search','input',ev=>{const q=ev.target.value.trim();for(const row of list.querySelectorAll('[data-cast]'))row.hidden=!!q&&!row.dataset.cast.includes(q);});
      list.onchange=ev=>{
        if(!active()||!ev.target.matches('[data-m3169-present],[data-m3169-interact]'))return;
        const holder=ev.target.closest('section'),present=holder.querySelector('[data-m3169-present]'),interact=holder.querySelector('[data-m3169-interact]');
        if(present&&interact){if(ev.target===interact&&interact.checked)present.checked=true;if(ev.target===present&&!present.checked)interact.checked=false;}
        sync();
      };
      sync();
    }
    on('m3169Program','change',()=>{rule();sync();});rule();
    on('m3169Finish','click',()=>{
      const out=finish({mode:pass?'watch':'perform',key:getKey(),audience:checked('present'),interact:checked('interact'),
        confirmed:checked('confirm'),serial:pass?.serial,performStamp:c.book.shows||0});
      if(out.ok){ui.renderAll();open(ui,back,'',out.msg);}else show(out);
    });
  }
  window.M3169IndustryStage=Object.freeze({programs,worker,qualified,clear,quote,buy,discard,finish,open,canInvite,acceptCrew,dialog});
})();
