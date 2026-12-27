'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2,D=()=>window.M386ExperienceDetails;
  const price=500,fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
  const adult=p=>Number.isFinite(p?.age)&&p.age>=18&&N().playable(p)&&!N().isNearDeath(p.id);
  const pref=p=>p.privateDailyIntimacyPreference!==false&&p.n2OutingPreference!==false;
  const key='m389Club';
  function context(){
    const e=E(),a=N().actor();
    if(e.state.currentScene!=='nightclub'||e.state.period!==2||!adult(a)||!window.M3Experience?.enabled(e))return null;
    const p=N().profile(a.id),old=p[key];
    return {e,a,p,day:e.state.day,row:old?.day===e.state.day?old:null};
  }
  function allowed(c,b){
    return adult(b)&&b.id!==c.a.id&&pref(c.a)&&pref(b)&&window.M3Experience.allowed(c.e,c.a,b)&&
      window.RelationshipOrientation.mutual(c.a,b)&&D().clubRange(c.e,c.a,b).length>0;
  }
  const pick=(a,rng)=>a[Math.max(0,Math.min(a.length-1,Math.floor(rng()*a.length)||0))];
  const local=b=>['local','unknown'].includes(D().background(b));
  function candidates(c,rng){
    const all=N().people().filter(b=>allowed(c,b)),locals=all.filter(local),other=all.filter(b=>!local(b));
    const limit=Math.min(1+Math.max(0,Math.min(4,Math.floor(rng()*5)||0)),all.length),chosen=[];
    while(chosen.length<limit){
      const pool=locals.length&&(rng()<.72||!other.length)?locals:other.length?other:locals;
      const picked=pick(pool,rng);if(!picked)break;
      chosen.push(picked.id);pool.splice(pool.indexOf(picked),1);
    }
    return chosen;
  }
  function saveRow(c,row){
    const prev=c.p[key],had=Object.hasOwn(c.p,key);c.p[key]=row;
    if(N().save()!==false)return true;
    if(had)c.p[key]=prev;else delete c.p[key];
    return false;
  }
  function pay(){
    const c=context();
    if(!c||['social','offered'].includes(c.row?.stage))return fail('当前门票还在使用中，不用重复付款。');
    const balance=c.p.personalBalance;
    if(!N().pay(price,c.a.id,{source:'personal'}))return fail('个人钱包不足 ¥500。');
    if(!saveRow(c,{day:c.day,ticket:(Number.isSafeInteger(c.row?.ticket)?c.row.ticket:0)+1,stage:'social'})){
      c.p.personalBalance=balance;return fail('存档失败，未扣款。');
    }
    return ok('已支付 ¥500，尚未登记互动。');
  }
  function invite({sober=false,rng=Math.random}={}){
    const c=context();
    if(!c||c.row?.stage!=='social')return fail('没有可用的入场记录。');
    const a5=window.A5AdultDesk?.guardMain?.(c.a,'nightclub');
    if(a5)return fail(a5);
    if(sober!==true)return fail('请本人先确认清醒并愿意主动发起。');
    const candidateIds=candidates(c,rng);
    if(!candidateIds.length)return fail('今晚没有共同接受类型、且可以接受邀约的成年对象。未计次。');
    if(!saveRow(c,{...c.row,stage:'offered',candidateIds}))return fail('存档失败，邀约尚未发起。');
    return ok('抽到 '+candidateIds.length+' 位可选对象，尚未结算。');
  }
  function stop(){
    const c=context();
    if(!c||!['social','offered'].includes(c.row?.stage))return fail('本张票已结束。');
    const saved=saveRow(c,{...c.row,stage:'closed'});
    if(saved&&c.row?.stage==='social')window.A5AdultDesk?.ticketSocial?.();
    return saved?ok('本张票已结束，没有新增经历。'):fail('存档失败，请重试。');
  }
  const choices=r=>Array.isArray(r?.candidateIds)?[...new Set(r.candidateIds.filter(id=>typeof id==='string'))].slice(0,5):r?.peer?[r.peer]:[];
  const legacyCount=r=>!Array.isArray(r?.candidateIds)&&Number.isSafeInteger(r?.occurrences)&&r.occurrences>=1&&r.occurrences<=5?r.occurrences:1;
  function eligibility(c,b){
    const life=window.FamilyLife,pair=[c.a,b];
    if(pair.some(p=>p.childPlanPreference===false))return null;
    if(pair.some(p=>N().protected(p.id)))return null;
    const m=pair.find(life.canStartPregnancy),f=pair.find(life.canFatherBirth);
    if(!m||!f||life.pregnancyOccupied(c.e,m.id,m))return null;
    const spouse=(c.e.state.marriages||[]).find(x=>!c.e.isMarriageArchived(x)&&
      [x.male?.id,x.female?.id].every(id=>id===m.id||id===f.id));
    return {m,f,spouse};
  }
  function conception(c,qualifying,roster,rng){
    if(!qualifying.length)return '本场未抽到阴交，不判定怀孕。';
    const matches=qualifying.map(b=>eligibility(c,b)).filter(Boolean);
    if(!matches.length)return '已有保护、已有孕期或不符合生育条件，本场未判定。';
    const {m,f,spouse}=matches.length===1?matches[0]:pick(matches,rng);
    if(spouse)return window.SpousePregnancy.riskChance(c.e,spouse,[m.id,f.id],rng);
    if(rng()>=(N().ordinaryPregnancyRisk?.(m,.2)??.2))return '本次未怀孕。';
    for(const p of new Set([m,...(roster.get(m.id)||[])])){
      p.isUnmarriedPregnant=true;p.pregnancyDueDay=c.day+270;p.premaritalFather={id:f.id,name:f.name};
    }
    return '已登记孕期，预产期为 270 天后。';
  }
  function finish(ids,view,{rng=Math.random,drawRng}={}){
    const c=context(),r=c?.row,offers=choices(r);
    if(!c||r?.stage!=='offered'||view?.day!==c.day||view.actor!==c.a.id||view.ticket!==r.ticket)
      return fail('这场邀约已变更或已经处理。');
    const selected=view.selected??(r.peer&&view.peer===r.peer?[r.peer]:[]);
    if(!Array.isArray(selected)||!selected.length||selected.length>5||new Set(selected).size!==selected.length||
      !selected.every(id=>offers.includes(id)))return fail('请从这张门票的名单里选择至少 1 位对象。');
    const guests=selected.map(N().lookup);
    if(!guests.every(b=>allowed(c,b)))return fail('有对象已不可选，或双方接受范围已变化。请选择其他对象。');
    const participants=[c.a,...guests];
    if(!Array.isArray(ids)||ids.length!==participants.length||new Set(ids).size!==participants.length||
      !participants.every(p=>ids.includes(p.id)))return fail('你和每一位选中对象都要确认清醒、自愿，尚未计次。');
    const before=c.e.state.m36Experience,roster=window.FamilyLife.roster(c.e);
    const copies=new Set(participants.flatMap(p=>[p,...(roster.get(p.id)||[])]));
    const fields=['intimacyStatus','intimacyConfirmed','sexualHistoryLocked','isUnmarriedPregnant','pregnancyDueDay','premaritalFather'];
    const previous=[...copies].map(p=>[p,fields.map(k=>[k,Object.hasOwn(p,k),p[k]])]);
    for(const m of c.e.state.marriages||[])if(!c.e.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(c.a.id)&&
        selected.some(id=>[m.male?.id,m.female?.id].includes(id)))
      previous.push([m,[['spousePregnancyPlan',Object.hasOwn(m,'spousePregnancyPlan'),m.spousePregnancyPlan]]]);
    const oldEnergy=new Map();let undoHealth=()=>{};
    const rollback=()=>{
      for(const [id,energy] of oldEnergy)N().setEnergy(id,energy);
      c.e.state.m36Experience=before;undoHealth();
      for(const [p,fields] of previous)for(const [f,had,v] of fields){if(had)p[f]=v;else delete p[f];}
      return fail('这次没有写入存档，次数和孕期都未变动。');
    };
    const unprotected=view.usingProtection===false,completed=[],qualifying=[];
    const blocked=view.types?.length?D().healthBlock?.(c.e,participants,{types:view.types}):'';
    if(blocked)return fail(blocked);
    const planned=D().planClub(c.e,c.a,guests,{
      fixedCount:Array.isArray(r.candidateIds)?null:legacyCount(r),focus:view.focus,types:view.types,seed:r.ticket,rng:drawRng
    });
    if(!planned.length)return fail('没有符合双方选择的类型，未计次。');
    const costs=new Map();
    if(view.types?.length&&N().energyCost&&N().getEnergy&&N().setEnergy){
      for(const item of planned){
        const peer=guests.find(p=>p.id===item.id),pair=[c.a,peer];
        for(const p of pair){
          const cost=N().energyCost(p.id,5,{bodyActivity:'intimacy',intimacyPartners:pair,categoryItems:Object.keys(item.acts).length}).cost;
          costs.set(p.id,(costs.get(p.id)||0)+cost);
        }
      }
      for(const [id,cost] of costs){
        const value=N().getEnergy(id);
        if(value<=0||value<cost)return fail('有参与者精力不足，未记次或扣除。');
        oldEnergy.set(id,value);
      }
    }
    const health=window.M3174ProfileHealth;
    // Only the protagonist pays health/cleanliness wear; interactors lose 0.
    const wear=health?.batch(planned.map(item=>({person:c.a,counts:item.acts,occurrences:item.occurrences})),[c.a,...guests])||[];
    const warn=health?.checkWear(c.e,wear,{confirmLow:true});
    if(warn)return fail(warn);
    const commitNightclub=()=>{
      c.e.state.m36Experience={...before};
      const sessionPeers={id:c.a.id,count:new Set(planned.map(r=>r.id)).size};
      for(const item of planned){
        const {id,occurrences,acts}=item,b=guests.find(p=>p.id===id);
        if(!b||!window.PrivateHistory.recordMany(c.e,[c.a,b],{occurrences,activity:'club',unprotected,
          clubActCounts:acts,sessionPeers,groupSkipIds:completed.length?[c.a.id]:[]}))return rollback();
        if(acts.vaginal)qualifying.push(b);
        completed.push({peer:b.id,name:b.name,occurrences,acts});
      }
      undoHealth=health?.applyBatch(wear)??(()=>{});
      const pregnancy=unprotected?conception(c,qualifying,roster,rng):'';
      for(const [id,cost] of costs)if(cost)N().setEnergy(id,oldEnergy.get(id)-cost);
      c.p[key]={...r,stage:'done',unprotected:unprotected&&!(c.e.isSandbox()&&N().contracepted(c.a.id)),completed,selectedCount:selected.length,partitioned:true,...(pregnancy?{pregnancy}:{})};
      window.A5AdultDesk?.noteMain?.(c.a,'nightclub');
      return ok('已完成 '+completed.length+' 位对象的邀约。');
    };
    if(window.R4Tx?.runBatch){
      const out=window.R4Tx.runBatch('nightclub',{
        draft:r,
        lockKey:'nightclub:'+c.a.id+':'+(r.ticket??c.day),
        snapshotTargets:[[c.e.state,['m36Experience']],[c.p,[key]]],
        apply:commitNightclub,
        save:()=>N().save(),
        onRollback:rollback,
        failMsg:'这次没有写入存档，次数和孕期都未变动。'
      });
      return out.ok?ok(out.msg):fail(out.msg);
    }
    const res=commitNightclub();
    if(!res.ok)return res;
    if(!saveRow(c,c.p[key]))return rollback();
    return res;
  }
  function open(ui,back,result=null,inputs={}){
    const c=context();
    const button=(id,label,cl='btn-subtle')=>'<button type="button" id="'+id+'" class="'+cl+'">'+label+'</button>';
    if(!c){
      ui.openModal('<section class="n2-street-panel"><h2 class="section-heading">夜店小酌 · 散场再约</h2>'+
        '<p>限成年角色开启成人剧情后，在晚上的幻彩夜店参加。</p>'+button('m389ClubBack','返回负责人')+'</section>','n2-street-modal');
      document.getElementById('m389ClubBack')?.addEventListener('click',back);return;
    }
    const esc=ui.escapeAttr,r=c.row,offered=r?.stage==='offered',done=r?.stage==='done';
    const people=offered?choices(r).map(N().lookup).filter(b=>allowed(c,b)):[];
    const selected=(inputs.selected||(!r?.candidateIds&&r?.peer?[r.peer]:[])).filter(id=>people.some(p=>p.id===id));
    const protection=inputs.usingProtection!==false,perPeer=legacyCount(r);
    const eligibleFocus=[...new Set(people.filter(p=>selected.includes(p.id)).flatMap(b=>D().clubRange(c.e,c.a,b)))];
    const focus=eligibleFocus.includes(inputs.focus)?inputs.focus:'';
    const receipt=Array.isArray(r?.completed)?r.completed:r?.peer?[{peer:r.peer,name:N().lookup(r.peer)?.name||'该对象',occurrences:perPeer}]:[];
    const actions=(contents,solo=false)=>'<div class="m390-club-actions'+(solo?' m390-club-single':'')+'">'+contents+'</div>';
    const check=(p,attr,on,copy)=>'<label class="m390-club-check"><input type="checkbox" '+attr+'="'+esc(p.id)+'" '+
      (on?'checked':'')+'><span><strong>'+esc(p.name)+(p.id===c.a.id?' · 我':'')+'</strong>'+
      (copy?'<small>'+copy+'</small>':'')+'</span></label>';
    const numbers=(names,interactions,label)=>'<dl class="m390-club-numbers"><div><dt>邀约对象</dt><dd>'+names+
      ' <small>位</small></dd></div><div><dt>'+label+'</dt><dd>'+interactions+' <small>次</small></dd></div></dl>';
    const protectionLabel=(v)=>v?'计入「使用安全措施」，不判定怀孕。':
      '若本场抽到阴交且符合条件，则判定一次怀孕（通常 20%）。';
    function recordView(){
      const total=receipt.reduce((sum,v)=>sum+(Number(v.occurrences)||0),0),tallies={};
      for(const row of receipt)for(const [k,v] of Object.entries(row.acts||{}))
        if(Object.hasOwn(D().actLabels,k)&&Number.isSafeInteger(v)&&v>0)tallies[k]=(tallies[k]||0)+v;
      const types=Object.entries(tallies).map(([k,v])=>'<li><span>'+esc(D().actLabels[k])+'</span><strong>+'+v+'</strong></li>').join('');
      return numbers(r.selectedCount??receipt.length,total,'实际互动')+'<p class="m390-club-note">实际互动对象 '+receipt.length+
        ' 位，你的统计 +'+total+' 次。'+(r.partitioned?' 各类型相加 = '+total+' 次。':'')+'</p>'+
        '<ul class="m391-club-types m392-club-people" aria-label="按对象查看互动次数">'+
        receipt.map(x=>'<li><span>'+esc(x.name)+'</span><strong>'+Number(x.occurrences)+' 次</strong></li>').join('')+'</ul>'+
        '<p class="m390-club-receipt"><strong>'+(r.unprotected?'未使用安全措施':'使用安全措施')+
        '</strong><span>本张票不会重复记次。</span></p>'+
        (r.pregnancy?'<p class="m390-club-note">'+esc(r.pregnancy)+'</p>':'')+
        (types?'<h3 class="m391-club-types-title">本场分类增量</h3><ul class="m391-club-types">'+types+'</ul>':
          '<p class="m390-club-note">此旧票只保存了总次数，未保存本场分类明细。</p>')+
        actions(button('m389ClubPay','再买一张 · ¥500','btn-primary'),true);
    }
    const stageIdx=!r?0:r.stage==='social'?1:offered?2:3;
    const stageDots='<div class="a5-step-dots" aria-label="夜店流程进度" style="margin-bottom:8px">'+['入场','抽选','确认'].map((lbl,i)=>'<span class="'+(i<stageIdx?'is-done':i===stageIdx?'is-now':'')+'" title="'+lbl+'">'+(i+1)+'</span>').join('')+'</div>';
    const myEnergy=N().getEnergy?.(c.a.id)??0,myCash=N().balance(c.a.id,'personal');
    let body,tag;
    if(!r){
      tag='尚未入场';
      body='<p>票价 ¥500，从个人钱包支付。买票、小酌或聊天本身不计互动。</p>'+
        '<p class="m390-club-matched"><span>个人钱包 · 精力 '+myEnergy+'</span><strong>¥'+myCash.toLocaleString('zh-CN')+'</strong></p>'+
        actions(button('m389ClubPay','支付 ¥500 入场','btn-primary'),true);
    }else if(r.stage==='social'){
      tag='已入场';
      body='<p>清醒后可以随机抽出 <strong>1–5 位</strong>不同成年对象，再选想邀请的人。也可以只聊天（当前精力 '+myEnergy+'）。</p>'+
        '<label class="m390-club-check"><input type="checkbox" id="m389ClubSober" '+(inputs.sober?'checked':'')+
        '><span>我现在清醒，愿意主动选对象。</span></label>'+
        actions(button('m389ClubInvite','随机抽选对象','btn-primary')+button('m389ClubStop','只聊天'));
    }else if(offered){
      tag='待选人与确认';
      const confirmations=[c.a,...people.filter(p=>selected.includes(p.id))];
      const savedFocus=(()=>{try{return localStorage.getItem('rta_r4_club_last_focus')||'';}catch{return '';}})();
      const savedFold=(()=>{try{return localStorage.getItem('rta_r4_club_confirm_open')==='1';}catch{return false;}})();
      const effectiveFocus=focus||savedFocus;
      const pickBar=people.length>1?'<div class="a5g-quick" style="margin:6px 0 8px"><button type="button" class="btn-subtle" id="m389PickAll">全选对象 ('+people.length+')</button><button type="button" class="btn-subtle" id="m389PickNone">清空重选</button></div>':'';
      body=people.length?'<fieldset class="m390-club-confirm"><legend>可选对象 · '+people.length+' 位（已选 '+selected.length+'）</legend>'+pickBar+
        '<div class="m321810-club-grid">'+people.map(p=>'<label class="m390-club-check m396-guest-card"><input type="checkbox" data-m391-pick="'+esc(p.id)+'" '+(selected.includes(p.id)?'checked':'')+'>'+
        '<span class="m396-guest-face" aria-hidden="true">'+(window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true})||'')+'</span>'+
        '<span><strong>'+esc(p.name)+'</strong><small>'+esc(String(p.age||''))+(p.age?' 岁':'')+(p.gender==='F'?' · 女':p.gender==='M'?' · 男':'')+'</small></span></label>').join('')+'</div></fieldset>'+
        numbers(selected.length,Array.isArray(r.candidateIds)?'随机':selected.length*perPeer,'预计互动')+
        (selected.length&&Array.isArray(r.candidateIds)?
          '<p class="m390-club-note">本场可抽 1–'+D().clubLimit(selected.length)+' 次，有人确认后也可能不被抽中。每次只记一种共同接受的类型。</p>'+
          '<label class="n2-label">本场类型偏好 <select id="m392ClubFocus"><option value="">按普通权重抽</option>'+
          eligibleFocus.map(k=>'<option value="'+esc(k)+'" '+(k===effectiveFocus?'selected':'')+'>'+esc(D().actLabels[k])+'</option>').join('')+
          '</select><small class="m390-club-note">只提高该类型权重，不会抽到对方未接受的类型。</small></label>':'')+
        (selected.length?D().activityMarkup(c.e,confirmations,{soberByFlow:true}):'')+
        '<label class="m390-club-check m390-club-protection"><input type="checkbox" id="m390Protection" '+(protection?'checked':'')+
        '><span><strong>使用安全措施</strong><small id="m390ProtectionStatus">'+esc(protectionLabel(protection))+'</small></span></label>'+
        (selected.length?'<div class="m32188-confirm-wrap"><details class="m32188-confirm-fold" id="m389ConfirmFold"'+(savedFold?' open':'')+'>'+
          '<summary class="m32188-confirm-summary"><span class="m32188-confirm-title" id="m389ConfirmSummaryText">你和每位选中对象分别确认</span>'+
          '<button type="button" id="m389ConfirmAll" class="btn-subtle m32188-confirm-all">一键全选</button></summary>'+
          '<div class="m32188-confirm-list">'+confirmations.map(p=>check(p,'data-m389-clear',inputs.ids?.includes(p.id),'我已清醒，自愿同意本次邀约和上述安全措施选项。')).join('')+
          '</div></details></div>':'<p class="m390-club-note">选中对象后，会出现各人的确认选项。</p>')+
        actions(button('m389ClubFinish','确认并结算','btn-primary')+button('m389ClubStop','不继续')):
        '<p>对象暂不可选，无法结算这张票。</p>'+actions(button('m389ClubStop','结束本次邀约'),true);
    }else if(done){tag='已结算';body=recordView();}
    else{tag='已结束';body='<p>没有新增互动记录。</p>'+actions(button('m389ClubPay','再买一张 · ¥500','btn-primary'),true);}
    const feedback=result?.msg&&!(done&&result.ok)?'<p class="m390-club-feedback'+(result.ok?'':' m390-club-warning')+
      '" role="status">'+esc(result.msg)+'</p>':'';
    ui.openModal('<section id="m389Club" class="n2-street-panel m390-club" aria-labelledby="m389ClubTitle">'+
      '<header class="m390-club-head"><div><span class="m390-club-tag">'+tag+'</span>'+
      '<h2 class="section-heading" id="m389ClubTitle">夜店小酌 · 散场再约</h2></div>'+button('m389ClubBack','返回负责人')+
      '</header><div class="m390-club-body">'+stageDots+(window.M394Theatre?button('m394TheatreOpen','夜店剧场小表演','btn-jade'):'')+body+feedback+'</div></section>','n2-street-modal');
    const root=document.getElementById('m389Club'),at=id=>root.querySelector('#'+id);
    at('m389ConfirmFold')?.addEventListener('toggle',()=>{try{localStorage.setItem('rta_r4_club_confirm_open',at('m389ConfirmFold').open?'1':'0');}catch{}});
    at('m392ClubFocus')?.addEventListener('change',()=>{try{localStorage.setItem('rta_r4_club_last_focus',at('m392ClubFocus').value||'');}catch{}});
    const inputsFor=key=>[...root.querySelectorAll('['+key+']')];
    const chosen=key=>inputsFor(key).filter(i=>i.checked).map(i=>i.getAttribute(key));
    const snapshot=()=>({ids:chosen('data-m389-clear'),selected:chosen('data-m391-pick'),
      usingProtection:at('m390Protection')?.checked,sober:at('m389ClubSober')?.checked,focus:at('m392ClubFocus')?.value,types:D().activitySelection(root)});
    const act=(id,fn)=>at(id)?.addEventListener('click',()=>{
      if(!root.isConnected||context()?.a?.id!==c.a.id)return;
      const old=snapshot(),res=fn(old);open(ui,back,res,res.ok?{}:old);
    });
    const sync=()=>{
      const boxes=inputsFor('data-m389-clear'),done=boxes.filter(i=>i.checked).length,total=boxes.length;
      if(at('m389ConfirmSummaryText'))at('m389ConfirmSummaryText').textContent='逐人确认 · 清醒且自愿（已确认 '+done+'/'+total+'）';
      if(at('m389ConfirmAll')){
        at('m389ConfirmAll').disabled=total===0;
        at('m389ConfirmAll').textContent=total>0&&done===total?'取消全选':'一键全选';
      }
      if(at('m389ClubInvite'))at('m389ClubInvite').disabled=!at('m389ClubSober').checked;
      if(at('m389ClubFinish'))at('m389ClubFinish').disabled=selected.length===0||done!==selected.length+1;
    };
    at('m389PickAll')?.addEventListener('click',()=>{
      if(!root.isConnected)return;
      const v=snapshot();open(ui,back,null,{...v,selected:people.map(p=>p.id),ids:[],types:[]});
    });
    at('m389PickNone')?.addEventListener('click',()=>{
      if(!root.isConnected)return;
      const v=snapshot();open(ui,back,null,{...v,selected:[],ids:[],types:[]});
    });
    at('m389ConfirmAll')?.addEventListener('click',ev=>{
      ev.preventDefault();ev.stopPropagation();
      if(!root.isConnected)return;
      const rows=inputsFor('data-m389-clear');
      if(!rows.length)return;
      const checked=rows.some(row=>!row.checked);
      for(const row of rows)row.checked=checked;
      sync();
    });
    root.addEventListener('change',e=>{
      if(e.target.hasAttribute('data-m391-pick')){
        const v=snapshot(), focus=e.target.getAttribute('data-m391-pick'), scroll=document.getElementById('modalSheet')?.scrollTop||0;
        open(ui,back,null,{...v,ids:[],types:[]});
        for(const control of document.querySelectorAll('#m389Club [data-m391-pick]'))if(control.getAttribute('data-m391-pick')===focus)control.focus({preventScroll:true});
        if(document.getElementById('modalSheet'))document.getElementById('modalSheet').scrollTop=scroll;
        return;
      }
      if(e.target===at('m392ClubFocus'))for(const input of inputsFor('data-m389-clear'))input.checked=false;
      if(e.target===at('m390Protection')){
        for(const input of inputsFor('data-m389-clear'))input.checked=false;
        at('m390ProtectionStatus').textContent=protectionLabel(e.target.checked)+' 请各人重新确认。';
      }
      sync();
    });
    for(const box of root.querySelectorAll('[data-m398-type]'))box.checked=inputs.types?.includes(box.value)===true;
    D().bindActivity(root,()=>{for(const box of inputsFor('data-m389-clear'))box.checked=false;sync();});
    sync();
    at('m389ClubBack').addEventListener('click',back);
    at('m394TheatreOpen')?.addEventListener('click',()=>{if(root.isConnected)window.M394Theatre.open(ui,()=>open(ui,back,result,snapshot()));});
    act('m389ClubPay',pay);act('m389ClubStop',stop);
    act('m389ClubInvite',v=>invite({sober:v.sober}));
    at('m389ClubFinish')?.addEventListener('click',()=>{
      if(!root.isConnected||context()?.a?.id!==c.a.id)return;
      const v=snapshot();
      const view={day:c.day,actor:c.a.id,selected:v.selected,ticket:r?.ticket,usingProtection:v.usingProtection,focus:v.focus,types:v.types};
      const runFinish=()=>{const res=finish(v.ids,view);open(ui,back,res,res.ok?{}:v);};
      const health=window.M3174ProfileHealth;
      if(health?.confirmLowWearDialog&&v.selected.length&&r?.ticket!=null){
        const guests=v.selected.map(N().lookup).filter(Boolean);
        const planned=D().planClub(c.e,c.a,guests,{fixedCount:Array.isArray(r.candidateIds)?null:legacyCount(r),focus:v.focus,types:v.types,seed:r.ticket});
        if(planned?.length){
          const wear=health.batch(planned.map(item=>({person:c.a,counts:item.acts,occurrences:item.occurrences})),[c.a,...guests])||[];
          health.confirmLowWearDialog(root,c.e,wear,runFinish);
          return;
        }
      }
      runFinish();
    });
  }
  window.M389Nightclub=Object.freeze({open,context,pay,invite,stop,finish});
})();
