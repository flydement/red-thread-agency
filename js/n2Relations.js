'use strict';

(()=>{
  const reward=1200;
  const bad=msg=>({ok:false,msg});
  const contains=(pair,id)=>pair?.male?.id===id||pair?.female?.id===id;
  const both=(pair,a,b)=>a!==b&&contains(pair,a)&&contains(pair,b);
  const adult=p=>p?.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&!['dead','deceased','arrested','archived','ordained'].includes(p.status);
  const engine=()=>window.GameEngine, n2=()=>window.N2;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const marriages=e=>(e.state.marriages||[]).filter(m=>m&&!e.isMarriageArchived(m));
  function resolve(id){
    const e=engine(), actor=n2().actor();
    const person=e.findCharacterTarget(id)?.char||n2().people().find(p=>p.id===id);
    if(!adult(actor)||!adult(person)||actor.id===id)return null;
    const friend=(e.state.friends||[]).find(p=>both(p,actor.id,id));
    const dating=(e.state.dating||[]).find(p=>both(p,actor.id,id));
    const family=marriages(e).find(p=>contains(p,id));
    const own=family&&contains(family,actor.id);
    return {e,actor,person,friend,dating,family,own};
  }
  function meets(ctx){return n2().known(ctx.person.id)||ctx.friend||ctx.dating||ctx.own;}
  function busy(e,id){
    return marriages(e).some(p=>contains(p,id)||(p.outsideRelations||[]).some(r=>r.person?.id===id))||
      (e.state.dating||[]).some(p=>contains(p,id))||(e.state.friends||[]).some(p=>contains(p,id));
  }
  const placeKey=spotId=>spotId==='park_walk'?'park':spotId;
  function relationship(id,kind,{confirmed=false,rng=Math.random,spotId=''}={}){
    const x=resolve(id);
    if(!x)return bad('未找到可互动的成年人物。');
    const {e,actor,person,friend,dating}=x;
    if(kind==='talk'){
      if(person.n2TalkPreference===false)return bad('对方暂时不想聊天。');
      return window.N2Talk.begin(id,'daily');
    }
    if(!meets(x)||!confirmed)return bad('先认识对方，并分别确认这次邀请。');
    if(person.n2RelationshipPreference===false||actor.n2RelationshipPreference===false)return bad('有人拒绝推进这段关系。');
    if(kind==='friend'){
      if(busy(e,actor.id)||busy(e,id))return bad('有一方已在其他关系名单中，不能建立重复记录。');
      const rapport=n2().rapport(id);
      if(rapport<25)return bad('个人好感达到 25 后才能建立友谊。');
      return e.addFriendPair(actor.id,id,{familiarity:Math.max(35,rapport),lastNote:'在个人模式中保持来往。'});
    }
    if(window.FamilyLife.related(e,actor.id,id))return bad('存在亲缘限制，不能推进恋爱或结婚。');
    const preference=e.romanticPreferenceReason(actor,person);
    if(preference)return bad(preference);
    if(kind==='dating')return friend?e.promoteFriendToDating(friend.id,{personalActorId:actor.id}):bad('请先建立友谊。');
    if(!dating)return bad('此操作需要当前的正式交往记录。');
    if(kind==='date'){
      const spot=window.GAME_CONFIG.DATE_SPOTS.find(p=>p.id===spotId);
      if(spotId&&!spot)return bad('请选择有效的约会地点。');
      if([actor,person].some(p=>p.n2OutingPreference===false||p.n2TalkPreference===false))return bad('有一方现在不方便约会。');
      const charm=Number(n2().profile(actor.id)?.charm)||0;
      if(rng()>=Math.min(.98,.52+charm*.004+(n2().rapport(id)||0)*.0007))
        return bad('对方没能赴约。未从个人钱包扣费。');
      const result=e.dateDatingCouple(dating.id,{personalPayerId:actor.id,spotId});
      if(!result.ok)return result;
      const before=dating.affection;
      dating.affection=Math.min(100,before+Math.min(8,Math.floor((Number(n2().profile(actor.id)?.charm)||0)/12)));
      if(spot){
        const s=e.state,entries=Array.isArray(s.n2Outings)?s.n2Outings:[];
        result.momentId='n2out_'+(e.uid++);
        s.n2Outings=[...entries.filter(r=>r?.day>=s.day-30),{
          id:result.momentId,from:actor.id,to:id,day:s.day,kind:'date',place:placeKey(spotId),
          created:s.day,status:'done',completed:s.day,attendance:[actor.id,id],source:n2().walletMode(actor.id)
        }];
      }
      n2().save();
      return {...result,msg:result.msg+(dating.affection>before?` 个人魅力额外增加 ${dating.affection-before} 点感情度。`:'')};
    }
    if(kind==='wedding'){
      if(e.isWeddingConflict?.(actor,person))return bad('两位当前存在婚礼冲突，没有办理婚姻登记。');
      if(!e.getDatingBreakupRisk(dating).canMarry)return bad('感情度需达到 72，或约会两次且感情度达到 65。');
      const result=e.promoteDatingToMarriage(dating.id,{personalActorId:actor.id});
      if(!result.ok)return result;
      const received=n2().credit(reward);
      n2().save();
      return {...result,msg:'我们领证啦！'+(received?`${n2().walletLabel(actor.id)}收到婚礼礼金 +¥${reward.toLocaleString('zh-CN')}。`:'钱包已到上限，未入账。')};
    }
    return bad('请选择有效的互动。');
  }
  const personalGifts=Object.freeze({tea:{name:'茶点',cost:40,gain:3},book:{name:'喜欢的书',cost:100,gain:5},flowers:{name:'时令花束',cost:180,gain:8}});
  const recentLimit=18, noteLimit=120;
  function journal(actorId,id,create=false){
    const p=n2().profile(actorId), key='r:'+id;
    if(!p||(!create&&!p.personalContacts))return {};
    if(create)p.personalContacts ||= {};
    if(create&&!Object.hasOwn(p.personalContacts,key))p.personalContacts[key]={};
    return p.personalContacts?.[key]||{};
  }
  function remember(x,label){
    const r=journal(x.actor.id,x.person.id,true);
    r.history=[{label,day:x.e.state.day},...(Array.isArray(r.history)?r.history:[])].slice(0,recentLimit);
    n2().save();
  }
  function personal(id,kind,{key,actorConfirmed=false,targetConfirmed=false,note=''}={}){
    const x=resolve(id);
    if(!x||!meets(x))return bad('请先认识对方。');
    const {actor,person,e,friend,dating,family,own}=x;
    if(kind==='note'){
      journal(actor.id,id,true).note=String(note).trim().slice(0,noteLimit);
      n2().save();
      return {ok:true,msg:'已保存本人私记，对方不会看到。'};
    }
    if(kind==='end'){
      if(!actorConfirmed||!targetConfirmed)return bad('解除记录前，需两位当事人分别确认。');
      if([actor,person].some(p=>p.n2EndPreference===false))return bad('双方尚未达成共同结束的约定。');
      const out=dating?e.breakupDating(dating.id,'双方自行结束交往',false):
        friend?e.returnFriendToRoster(friend.id):bad('只能结束本人的当前交往或友谊；婚姻请使用家庭协商。');
      if(out?.ok)remember(x,dating?'双方结束交往':'双方结束友谊');
      return out;
    }
    const pair=dating||friend||(own?family:null), stat=dating?'affection':friend?'familiarity':'satisfaction';
    if(!pair||pair.forced||[actor,person].some(p=>p.countyHouseholdPressure))return bad('只有当前自愿建立的关系可以执行此操作。');
    if(!actorConfirmed||!targetConfirmed)return bad('需要两位当事人分别确认这一次互动。');
    if([actor,person].some(p=>(kind==='gift'?p.n2GiftPreference:p.n2RepairPreference)===false))return bad('有一方不愿进行这项互动。');
    if(kind!=='gift'&&kind!=='repair')return bad('没有这项个人行动。');
    const gift=kind==='gift'&&Object.hasOwn(personalGifts,key)?personalGifts[key]:null;
    if(kind==='gift'&&!gift)return bad('请选择礼物。');
    const r=journal(actor.id,id), day=e.state.day;
    if(r[kind+'Day']===day)return bad('今天已经进行过这项互动，明天再来。');
    const before=Number.isFinite(pair[stat])?pair[stat]:50;
    const gain=Math.max(0,Math.min(100-before,gift?.gain||4));
    const compat=Number.isFinite(pair.compatibility)?pair.compatibility:55;
    if(!gain&&(gift||compat>=100))return bad('当前关系值已达上限，不扣款。');
    if(gift&&!n2().pay(gift.cost,actor.id))return bad('个人钱包余额不足，未扣款。');
    pair[stat]=before+gain;
    if(!gift)pair.compatibility=Math.min(100,compat+3);
    journal(actor.id,id,true)[kind+'Day']=day;
    const label=gift?`送出「${gift.name}」 · ${n2().walletLabel(actor.id)} −¥${gift.cost} · 关系 +${gain}`:`完成修复谈心 · 关系 +${gain} · 契合 +${Math.min(3,100-compat)}`;
    remember(x,label);
    return {ok:true,msg:label+'。'};
  }
  const pastimes={
    noodles:{name:'一起做手擀面',scene:'morning_alley',say:'案板上撒了薄薄的面粉。你擀面，我切葱，最后那一小团捏成了小刺猬。'},
    album:{name:'翻一翻老相册',scene:'old_town_lane',say:'看，江边那棵榕树还这么小！等下次路过，我们站在同一个位置再拍一张。'},
    garden:{name:'给阳台添点绿',scene:'park',say:'薄荷扦插好啦。过两天生了根就能分盆，等盛夏拿来泡柠檬茶。'},
    cards:{name:'围坐玩纸牌',scene:'teahouse',say:'谁都没想到，一手散牌竟也能翻盘。连隔壁都听见我们笑了。'}
  };
  function visitLog(actor,m,create=false){
    const p=n2().profile(actor.id),key='home:'+m.id;
    if(create){
      p.visits ||= {};
      p.visits[key] ||= {};
    }
    return p.visits?.[key]||{};
  }
  function household(mid,kind,{lead,consentIds=[],rng=Math.random,activity}={}){
    const e=engine(), actor=n2().actor(), m=marriages(e).find(p=>p.id===mid);
    if(!adult(actor)||!m||![m.male,m.female].every(adult))return bad('未找到有效的成年家庭。');
    const spouseIds=[m.male.id,m.female.id];
    const own=contains(m,actor.id),visit=own||spouseIds.some(id=>n2().known(id));
    if(!visit)return bad('请先认识这户家庭的一位成员。');
    if(kind==='visit'){
      if([m.male,m.female].some(p=>p.n2VisitPreference===false))return bad('这户家庭现在不便接待。');
      [m.male,m.female].filter(p=>p.id!==actor.id).forEach(p=>n2().recognize(p));
      visitLog(actor,m,true).day=e.state.day;
      n2().personalProgress?.('visit');
      n2().save();
      return {ok:true,msg:own?'到家了，坐下来一起做点什么吧。':'拜访完成，已认识这户家庭的两位成员。'};
    }
    if(kind==='together'){
      if(!Object.hasOwn(pastimes,activity))return bad('请先选一件想做的事。');
      if(!own&&visitLog(actor,m).day!==e.state.day)return bad('先约好今天的拜访吧。');
      if(m.forced||[actor,m.male,m.female].some(p=>p.countyHouseholdPressure||p.n2TalkPreference===false||p.n2VisitPreference===false))
        return bad('今天不方便聚在一起，改天再来。');
      // The household shares one activity between spouses. Visitors only write to their own diary.
      const book=own?m:visitLog(actor,m,true);
      const log=Array.isArray(book.n2FamilyDays)?book.n2FamilyDays:[];
      if(log.some(entry=>entry.day===e.state.day))return bad('今天已经一起度过一段时光，明天再来吧。');
      const friends=[m.male,m.female].filter(p=>p.id!==actor.id);
      let message=friends.map(p=>p.name+' 熟悉度 +'+n2().gainRapport(p.id,4)).join(' · ');
      if(own){
        const score=Number.isFinite(m.satisfaction)?m.satisfaction:50;
        m.satisfaction=Math.min(100,score+3);
        message+=' · 家庭满意度 +'+(m.satisfaction-score);
      }
      book.n2FamilyDays=[{day:e.state.day,activity},...log].slice(0,12);
      n2().personalProgress('visit');n2().save();
      return {ok:true,msg:message};
    }
    const ids=new Set(consentIds);
    if(m.forced||[m.male,m.female].some(p=>p.countyHouseholdPressure)||!spouseIds.every(id=>ids.has(id)))
      return bad('需要夫妻两人分别同意，不接受受压确认。');
    if(kind==='birth'){
      if(!contains(m,actor.id))return bad('只可向自己的家庭提出子女计划。');
      const profiles=spouseIds.map(id=>n2().profile(id));
      if(profiles.some(p=>p?.sterile||p?.contraceptionUntil>e.state.day))return bad('有一方当前开启了避孕或永久避孕。');
      const mother=[m.male,m.female].find(p=>p.gender==='F');
      return mother?window.SpousePregnancy.start(e,mid,mother.id,{paid:false}):bad('这户家庭不满足当前生育机制。');
    }
    if(kind!=='apply'||contains(m,actor.id)||!ids.has(actor.id)||!['male','female'].includes(lead))return bad('请由本人及这户家庭两位成员分别确认。');
    if(!window.HouseholdRelations.adults(e))return bad('尚未开启成人关系与家庭剧情。');
    if(busy(e,actor.id)||actor.countyHouseholdPressure||[actor,m.male,m.female].some(p=>p.openRelationshipPreference===false||p.n2OutsidePreference===false))return bad('有一方明确拒绝、受到压力或申请人已有关系。');
    if(window.FamilyLife.related(e,actor.id,m.male.id)||window.FamilyLife.related(e,actor.id,m.female.id))return bad('存在亲缘限制。');
    const refusal=e.romanticPreferenceReason(actor,m[lead]);
    if(refusal)return bad(refusal);
    const appeal=Math.min(100,Math.max(0,Number(n2().profile(actor.id)?.appeal)||0));
    // Appeal affects only whether the application gets a favourable reception,
    // not anybody's explicit answer or the existing invitation checks.
    if(rng()>=.25+appeal*.006)return bad('家庭暂未接受申请。没有新增关系或扣费。');
    return window.HouseholdRelations.inviteSecret(e,mid,lead,actor.id,'match',rng,{includeSameSex:true});
  }
  function open(ui,person,result={}){
    const x=resolve(person?.id);
    if(!x){ui.toast?.('仅可互动当前有效的成年人物。','warn');return;}
    const {actor,friend,dating,family,own}=x, p=x.person;
    const wallet=n2().walletLabel(actor.id),actions=[];
    const privateRecord=journal(actor.id,p.id),shared=Boolean(friend||dating||own),known=Boolean(meets(x));
    if(known){
      if(dating)actions.push(['date','一起去约会'],['wedding','自愿结婚']);
      else if(friend)actions.push(['dating','提出正式交往']);
      else if(!busy(x.e,p.id)&&!busy(x.e,actor.id))actions.push(['friend','结为朋友']);
    }
    const talk=window.N2Talk,turn=talk.last(p.id);
    const ready=[actor,p].every(q=>q.n2TalkPreference!==false);
    const status=dating?'交往中 · 感情 '+dating.affection:friend?'朋友 · 熟悉 '+friend.familiarity:own?'伴侣 · 满意度 '+family.satisfaction:known?'已认识':'初次见面';
    const greeting=own?'回来啦。今天有什么想跟我说的吗？':dating?'今天想怎么过？我听你的。':known?'又见面了，上次聊得挺开心。':'你好，我叫'+p.name+'。你也是来这边逛逛的？';
    ui.openModal(`<section id="n2RelationshipPanel">
      ${talk.stage(ui,p,{meta:p.age+' 岁 · '+window.N2Town.job(p,actor)+' · '+status,value:n2().rapport(p.id),
        ask:ready?turn?.ask:'',line:ready?turn?.say||greeting:'想自己静一静，今天先不聊了。',mood:turn?.fit?'heart':'calm',closeId:'n2RelativeClose'})}
      <div class="n2-dialogue-controls">
      <p class="n2-feedback" id="n2RelativeFeedback" role="status">${esc(result.msg)}</p>
      ${ready?talk.topicButtons(p.id):''}
      <div class="county-choices n2-related-links">
        <button type="button" class="btn-subtle" id="n2OpenConversation">了解资料与坦白</button>
        ${known&&ready?'<button type="button" class="btn-jade" id="n2PeerInvite">约 TA 出门</button>':''}
        ${family?`<button type="button" id="n2RelativeFamily" class="btn-subtle">${own?'回家看看':'拜访家庭'}</button>`:''}
      </div>
      ${window.RelationshipBackground?.bonus(actor,p)>0?'<p class="item-desc">符合你的背景偏好，聊天可多得熟悉度。</p>':''}
      ${actions.length?`<details class="n2-words" id="n2Steps"><summary>${dating?'约会与结婚':friend?'从朋友到交往':'结为朋友'}</summary>
        <p class="item-desc">${dating?'感情度达到 72，或约会至少两次且感情度达到 65，可自愿结婚。':friend?'朋友熟悉度达到 50 后可提出交往。':'熟悉度达到 25 后，可提出结为朋友。'}</p>
        ${dating?`<label class="n2-label">约会地点 · ${wallet} ¥${n2().balance().toLocaleString()}<select id="n2DateSpot">
          ${window.GAME_CONFIG.DATE_SPOTS.map(spot=>`<option value="${spot.id}">${esc(spot.name)} · ${spot.cost?'¥'+spot.cost:'免费'}</option>`).join('')}
        </select></label><div id="n2DatePreview" aria-live="polite"></div>`:''}
        <label><input type="checkbox" id="n2RelativeActor"> ${esc(actor.name)} 本人同意本次邀请</label>
        <label><input type="checkbox" id="n2RelativeTarget"> ${esc(p.name)} 本人同意本次邀请</label>
        <div class="county-choices">${actions.map(([key,label])=>`<button type="button" class="btn-subtle" data-n2-relative="${key}">${label}</button>`).join('')}</div>
      </details>`:''}
      ${known?`<details class="county-plan" id="n2PersonalRelationTools"><summary>本人的礼物、谈心和私记</summary>
      ${shared?`<label><input id="n2ToolsMe" type="checkbox"> ${esc(actor.name)} 本人同意本次操作</label>
      <label><input id="n2ToolsThem" type="checkbox"> ${esc(p.name)} 本人同意本次操作</label>
      <label>选择礼物 <select id="n2PersonalGift">${Object.entries(personalGifts).map(([key,g])=>`<option value="${key}">${g.name} · ¥${g.cost}</option>`).join('')}</select></label>
      <div class="county-choices"><button type="button" class="btn-subtle" data-n2-tool="gift">送礼（${wallet}）</button>
      <button type="button" class="btn-subtle" data-n2-tool="repair">修复谈心（免费）</button>
      ${friend||dating?`<button type="button" class="btn-danger-subtle" data-n2-tool="end">${dating?'双方结束交往':'双方结束友谊'}</button>`:''}</div>`:''}
      <label>本人私记（最多 ${noteLimit} 字） <textarea id="n2PersonalNote" maxlength="${noteLimit}">${esc(privateRecord.note||'')}</textarea></label>
      <button type="button" class="btn-subtle" data-n2-tool="note">保存私记</button>
      <h3>本人的来往记录</h3>${privateRecord.history?.length?`<ol>${privateRecord.history.map(r=>`<li>第 ${r.day} 天 · ${esc(r.label)}</li>`).join('')}</ol>`:'<p>暂无个人记录。</p>'}
      </details>`:''}
      ${talk.history(ui,p.id)}</div></section>`,'n2-dialogue-sheet');
    const root=document.getElementById('n2RelationshipPanel');
    talk.mount(ui,root,result.entry?'[data-n2-reply-line], [data-n2-say]':'');
    talk.bindTopics(ui,root,p.id,out=>open(ui,p,out));
    const active=()=>n2().actor()?.id===actor.id&&root.isConnected;
    const place=root.querySelector('#n2DateSpot');
    if(place){
      const show=()=>{
        if(!active())return;
        root.querySelectorAll('#n2Steps input').forEach(input=>input.checked=false);
        window.N2Life.preview(ui,root.querySelector('#n2DatePreview'),actor,p,placeKey(place.value));
        const spot=window.GAME_CONFIG.DATE_SPOTS.find(s=>s.id===place.value);
        root.querySelector('[data-n2-relative=date]').textContent='一起去约会 · '+(spot.cost?'¥'+spot.cost:'免费');
      };
      place.onchange=show;
      root.querySelector('#n2Steps').ontoggle=ev=>{if(ev.currentTarget.open)show();};
    }
    root.querySelectorAll('#n2Steps [data-n2-relative]').forEach(btn=>btn.onclick=()=>{
      if(!active())return;
      const out=relationship(p.id,btn.dataset.n2Relative,{spotId:place?.value,confirmed:root.querySelector('#n2RelativeActor').checked&&root.querySelector('#n2RelativeTarget').checked});
      if(out.ok){
        remember(x,out.momentId?place.selectedOptions[0].textContent:actions.find(([key])=>key===btn.dataset.n2Relative)?.[1]||'个人互动');
        ui.renderAll?.();
        if(out.momentId)return window.N2Moments.open(ui,out.momentId,out.msg);
        if(out.marriage)return window.N2Relations.family(ui,out.marriage,out.msg);
        open(ui,p,out);
      }
      else for(const input of root.querySelectorAll('#n2Steps input'))input.checked=false;
      const feedback=document.getElementById('n2RelativeFeedback');if(feedback)feedback.textContent=out.msg;
    });
    root.querySelectorAll('[data-n2-tool]').forEach(btn=>btn.onclick=()=>{
      if(!active())return;
      const out=personal(p.id,btn.dataset.n2Tool,{key:root.querySelector('#n2PersonalGift')?.value,
        note:root.querySelector('#n2PersonalNote')?.value,actorConfirmed:root.querySelector('#n2ToolsMe')?.checked,
        targetConfirmed:root.querySelector('#n2ToolsThem')?.checked});
      if(out?.ok){ui.renderAll?.();open(ui,p);const details=document.getElementById('n2PersonalRelationTools');if(details)details.open=true;}
      else if(out&&btn.dataset.n2Tool!=='note')for(const input of root.querySelectorAll('#n2ToolsMe,#n2ToolsThem'))input.checked=false;
      const feedback=document.getElementById('n2RelativeFeedback');if(feedback)feedback.textContent=out?.msg||'操作未完成。';
    });
    root.querySelector('#n2OpenConversation').onclick=()=>active()&&window.N2Conversation.open(ui,p);
    root.querySelector('#n2PeerInvite')?.addEventListener('click',()=>active()&&window.N2Life.open(ui,'invite','',p.id));
    const fam=root.querySelector('#n2RelativeFamily');if(fam)fam.onclick=()=>active()&&window.N2Relations.family(ui,family);
  }
  function family(ui,m,feedback=''){
    const e=engine(),actor=n2().actor();
    m=marriages(e).find(p=>p.id===m?.id);
    if(!m||!actor||![m.male,m.female].every(adult))return ui.toast('这户家庭现在不方便接待。','warn');
    const own=contains(m,actor.id),couple=[m.male,m.female],people=own?couple:[...couple,actor];
    const book=visitLog(actor,m),visited=book.day===e.state.day;
    const familiar=own||couple.some(p=>n2().known(p.id));
    const log=(own?m:book).n2FamilyDays||[];
    const done=pastimes[log.find(row=>row.day===e.state.day)?.activity];
    const showPlans=own||familiar&&window.HouseholdRelations.adults(e);
    const title=own?'我们的家':m.male.name+'与'+m.female.name+'的家';
    const status=own?'家庭满意度 '+Number(m.satisfaction||0)+'/100':visited?'今天的客人 · '+actor.name:familiar?'街坊家门前':'初次见面';
    const say=done?done.say:own?'今天难得都在家，你想一起做点什么？':visited?'快进来！正好烧了一壶水，咱们坐坐。':
      familiar?'来啦！今天有空的话，进屋坐一会儿吧。':'你好呀，咱们先在门口聊两句吧。';
    ui.openModal(`<section id="n2FamilyPanel">
      <div id="n2FamilyPhoto"></div><div class="n2-dialogue-controls">
      <p class="n2-speech">${esc(say)}</p>
      <p class="n2-feedback" id="n2FamilyFeedback" role="status">${esc(feedback)}</p>
      <div class="county-choices">
        ${!own&&familiar&&!visited?'<button type="button" id="n2FamilyVisit" class="btn-primary">进门拜访</button>':''}
        ${couple.filter(p=>p.id!==actor.id).map(p=>`<button type="button" class="btn-jade" data-n2-family-talk="${esc(p.id)}">和${esc(p.name)}聊聊</button>`).join('')}
      </div>
      ${own||visited?`<div class="n2-replies"><h3>${done?'今天一起做的事':'今天一起做些什么？'}</h3>
        ${done?`<strong>${done.name} · 明天再来</strong>`:Object.entries(pastimes).map(([id,x])=>`<button class="n2-choice" type="button" data-n2-together="${id}">${x.name}</button>`).join('')}
      </div>`:''}
      ${log.length?`<details class="n2-words"><summary>${own?'家庭相册':'我的拜访日记'} · ${log.length} 段回忆</summary>
        <ol>${log.map(row=>`<li><small>第 ${Number(row.day)} 天 · ${esc(pastimes[row.activity]?.name)}</small><br>${esc(pastimes[row.activity]?.say)}</li>`).join('')}</ol>
      </details>`:''}
      ${showPlans?`<details class="n2-words" id="n2FamilyPlans"><summary>${own?'商量家庭计划':'商量家庭关系'}</summary>
        ${people.map(p=>`<label><input type="checkbox" data-n2-family-consent="${esc(p.id)}"> ${esc(p.name)} 本人同意</label>`).join('')}
        ${own?'<button type="button" id="n2FamilyBirth" class="btn-subtle">提出自愿子女计划</button>':
        `<label class="n2-label">申请与谁建立第三方关系<select id="n2FamilyLead"><option value="male">${esc(m.male.name)}</option><option value="female">${esc(m.female.name)}</option></select></label>
        <p class="item-desc">申请须三人分别同意。个人吸引力只影响申请机会，获接纳后按原规则私下登记。</p>
        <button type="button" id="n2FamilyApply" class="btn-subtle">自愿申请</button>`}
      </details>`:''}
      <button id="n2FamilyClose" type="button" class="btn-subtle">离开</button></div></section>`,'n2-dialogue-sheet');
    const pane=document.getElementById('n2FamilyPanel');
    const active=()=>pane.isConnected&&actor.id===n2().actor()?.id;
    window.N2Talk.postcard(ui,pane.querySelector('#n2FamilyPhoto'),{scene:done?.scene||'old_town_lane',people:couple,title,note:status,mood:own?'heart':'calm'});
    document.getElementById('modalSheet').scrollTop=0;
    const run=(kind,activity)=>{
      if(!active())return;
      const consentIds=[...pane.querySelectorAll('[data-n2-family-consent]:checked')].map(el=>el.dataset.n2FamilyConsent);
      const out=household(m.id,kind,{lead:pane.querySelector('#n2FamilyLead')?.value,consentIds,activity});
      if(out.ok){
        ui.renderAll();
        family(ui,m,out.msg);
      }else{
        const info=pane.querySelector('#n2FamilyFeedback');
        info.textContent=out.msg;
        info.scrollIntoView({block:'nearest'});
        pane.querySelectorAll('[data-n2-family-consent]').forEach(el=>{el.checked=false;});
      }
    };
    for(const [selector,kind] of [['#n2FamilyVisit','visit'],['#n2FamilyBirth','birth'],['#n2FamilyApply','apply']]){
      pane.querySelector(selector)?.addEventListener('click',()=>run(kind));
    }
    pane.querySelectorAll('[data-n2-together]').forEach(b=>b.onclick=()=>run('together',b.dataset.n2Together));
    pane.querySelectorAll('[data-n2-family-talk]').forEach(b=>b.onclick=()=>active()&&open(ui,n2().lookup(b.dataset.n2FamilyTalk)));
    pane.querySelector('#n2FamilyLead')?.addEventListener('change',()=>pane.querySelectorAll('input').forEach(el=>el.checked=false));
    pane.querySelector('#n2FamilyClose').onclick=()=>ui.closeModal();
  }
  window.N2Relations={open,family,relationship,household,personal};
})();
