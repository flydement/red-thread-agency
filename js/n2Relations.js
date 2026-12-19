'use strict';

(()=>{
  const reward=1200, FORCE_PUBLIC_THIRD_FEE=1500, FORCE_SECRET_THIRD_FEE=2000;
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
    if(kind==='friend_wedding'){
      if(!friend)return bad('请先建立友谊。');
      if((friend.familiarity||0)<72)return bad('朋友熟悉度需达到 72 才能直接结婚。');
      if(e.isWeddingConflict?.(actor,person))return bad('两位当前存在婚礼冲突，没有办理婚姻登记。');
      const result=e.promoteFriendToMarriage(friend.id);
      if(!result.ok)return result;
      const received=n2().credit(reward);
      n2().save();
      return {...result,msg:'我们直接领证啦！'+(received?`${n2().walletLabel(actor.id)}收到婚礼礼金 +¥${reward.toLocaleString('zh-CN')}。`:'钱包已到上限，未入账。')};
    }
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
  function syncPrivateAffinity(e,actorId,peerId){
    const rap=Number(n2().rapport(peerId))||0;
    if(rap<=0)return;
    const list=e.state.privateCompanionSocial ||= [];
    const pair=[actorId,peerId].sort();
    let row=list.find(r=>Array.isArray(r?.ids)&&r.ids.length===2&&r.ids.includes(actorId)&&r.ids.includes(peerId));
    if(!row){row={ids:pair,affinity:0,count:0,chatCount:0,giftCount:0};list.push(row);}
    if((Number(row.affinity)||0)<rap)row.affinity=Math.min(100,rap);
  }
  function proactiveAdult(id,action,{confirmed=false}={}){ 
    const x=resolve(id);
    if(!x)return bad('未找到可互动的成年人物。');
    const {e,actor,person,family,own}=x;
    if(!window.HouseholdRelations?.adults?.(e))return bad('请先开启成人关系与家庭剧情。');
    const ownMarriage=marriages(e).find(m=>contains(m,actor.id))||null;
    if(action==='pc_social'){
      syncPrivateAffinity(e,actor.id,person.id);
      const out=window.PrivateCompanion.social(e,actor.id,person.id,'topic','daily');
      if(out.ok)n2().save();
      return out;
    }
    if(action==='pc_start'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      syncPrivateAffinity(e,actor.id,person.id);
      const out=window.PrivateCompanion.start(e,actor.id,person.id,{confirmed:true,source:'panel'});
      if(out.ok)n2().save();
      return out;
    }
    if(action==='pc_letter'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      syncPrivateAffinity(e,actor.id,person.id);
      const out=window.PrivateCompanionLetters.offer(e,actor.id,person.id);
      if(out.ok)n2().save();
      return out;
    }
    if(['third_public_apply','third_public_force','third_secret_apply','third_secret_force'].includes(action)){
      if(!family||own)return bad('对方目前没有可加入的已婚家庭。');
      const lead=family.male.id===person.id?'male':'female';
      const isPublic=action.startsWith('third_public');
      const isForce=action.endsWith('_force');
      const fee=isPublic?FORCE_PUBLIC_THIRD_FEE:FORCE_SECRET_THIRD_FEE;
      return joinThirdParty(family.id,lead,{visibility:isPublic?'open':'hidden',force:isForce,fee});
    }
    if(action==='third_join_them'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      if(!family||own)return bad('对方目前没有可申请加入的已婚家庭。');
      const lead=family.male.id===person.id?'male':'female';
      return household(family.id,'apply',{lead,consentIds:[family.male.id,family.female.id,actor.id]});
    }
    if(action==='third_invite_mine'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      if(!ownMarriage||contains(ownMarriage,person.id))return bad('需要本人已婚，且对方不在本人家庭中。');
      const lead=ownMarriage.male.id===actor.id?'male':'female';
      const out=window.HouseholdRelations.inviteSecret(e,ownMarriage.id,lead,person.id,'match',Math.random,{includeSameSex:true});
      if(out?.ok)n2().save();
      return out;
    }
    if(action==='neighbor_chat'){
      if(!ownMarriage||!family||ownMarriage.id===family.id)return bad('需要本人与对方分别处于不同已婚家庭，才能建立友邻往来。');
      const out=window.NeighborAffairs.interact(e,actor.id,person.id,'chat');
      if(out.ok){
        const entry=(e.state.neighborAffairs||[]).find(r=>r.id===out.id);
        const rap=Number(n2().rapport(person.id))||0;
        if(entry&&entry.status==='neighbor'&&rap>entry.affection)entry.affection=Math.min(100,rap);
        n2().save();
      }
      return out;
    }
    if(action==='neighbor_start'){
      if(!confirmed)return bad('请先勾选双方自愿确认框。');
      const entry=(e.state.neighborAffairs||[]).find(r=>Array.isArray(r?.participantIds)&&r.participantIds.includes(actor.id)&&r.participantIds.includes(person.id)&&!r.monasticClosed);
      if(!entry)return bad('请先点击「要求加入友邻」建立友邻联络。');
      const out=window.NeighborAffairs.start(e,entry.id);
      if(out.ok)n2().save();
      return out;
    }
    return bad('无效的邀约操作。');
  }
  function joinThirdParty(marriageId,lead,{visibility='open',force=false,fee=0,rng=Math.random}={}){
    const e=engine(),actor=n2().actor();
    const m=marriages(e).find(r=>r.id===marriageId);
    if(!actor||!m)return bad('未找到有效的已婚家庭。');
    if(![actor,m.male,m.female].every(adult))return bad('第三者关系仅限涉事双方及配偶均满 18 岁。');
    if(!window.HouseholdRelations?.adults?.(e))return bad('请先开启成人关系与家庭剧情。');
    if(contains(m,actor.id))return bad('你已经是该家庭的配偶，不能作为第三者加入。');
    const role=lead==='female'?'female':'male';
    const target=m[role];
    if(!Array.isArray(m.outsideRelations))m.outsideRelations=[];
    const existing=m.outsideRelations.find(r=>r?.person?.id===actor.id);
    if(existing)return bad(`你已经是该家庭的${existing.state==='open'?'公开':'秘密'}第三者了。`);
    if(force){
      const bal=Number(n2().profile?.(actor.id)?.balance);
      if(!Number.isFinite(bal)||bal<fee)return bad(`余额不足，强行加入需要 ¥${fee.toLocaleString('zh-CN')}（当前 ¥${Number.isFinite(bal)?bal.toLocaleString('zh-CN'):0}），未扣款。`);
      if(!n2().pay(fee,actor.id))return bad('余额不足，未扣款。');
    }else{
      const appeal=Math.min(100,Math.max(0,Number(n2().profile(actor.id)?.appeal)||0));
      const rap=Math.min(100,Math.max(0,Number(n2().rapport(target.id))||0));
      const chance=Math.min(0.92,0.28+appeal*0.004+rap*0.004);
      if(rng()>=chance)return bad(`${target.name} 暂时拒绝了你的${visibility==='open'?'公开':'秘密'}第三者申请，未扣费。`);
    }
    const row={
      id:'n2third_'+(e.uid++),
      lead:role,
      state:visibility==='open'?'open':'hidden',
      person:actor,
      sinceDay:e.state.day,
      affection:Math.max(55,Number(n2().rapport(target.id))||0),
      source:force?'personal_force':'personal_apply'
    };
    m.outsideRelations.push(row);
    n2().save();
    return {ok:true,row,msg:force?`已支付 ¥${fee.toLocaleString('zh-CN')}，强行成为「${target.name}」的${visibility==='open'?'公开':'秘密'}第三者。`:`申请成功！已成为「${target.name}」的${visibility==='open'?'公开':'秘密'}第三者。`};
  }
  function open(ui,person,result={}){
    const x=resolve(person?.id);
    if(!x){ui.toast?.('仅可互动当前有效的成年人物。','warn');return;}
    const {e,actor,friend,dating,family,own}=x, p=x.person;
    const wallet=n2().walletLabel(actor.id),actions=[];
    const privateRecord=journal(actor.id,p.id),shared=Boolean(friend||dating||own),known=Boolean(meets(x));
    if(known){
      if(dating)actions.push(['date','一起去约会'],['wedding','要求结婚领证']);
      else if(friend)actions.push(['dating','要求正式交往'],['friend_wedding','直接要求结婚']);
      else if(!busy(e,p.id)&&!busy(e,actor.id))actions.push(['friend','要求成为朋友']);
    }
    const adultOn=window.HouseholdRelations?.adults?.(e)===true;
    const ownMarriage=marriages(e).find(m=>contains(m,actor.id))||null;
    const canNeighbor=Boolean(ownMarriage&&family&&ownMarriage.id!==family.id);
    const neighborEntry=canNeighbor?(e.state.neighborAffairs||[]).find(r=>Array.isArray(r?.participantIds)&&r.participantIds.includes(actor.id)&&r.participantIds.includes(p.id)&&!r.monasticClosed):null;
    const pcThread=adultOn?(e.state.privateCompanionThreads||[]).find(t=>Array.isArray(t?.participantIds)&&t.participantIds.includes(actor.id)&&t.participantIds.includes(p.id)&&!t.monasticClosed):null;
    const pcSocial=adultOn&&!own&&!dating&&window.PrivateCompanion?.socialView?window.PrivateCompanion.socialView(e,actor.id,p.id):null;
    const pcDisplayAffinity=Math.max(Number(pcSocial?.affinity)||0,Number(n2().rapport(p.id))||0);
    const canJoinThemThird=Boolean(family&&!own);
    const canInviteMyThird=Boolean(ownMarriage&&!own&&!contains(ownMarriage,p.id));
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
        <button type="button" class="btn-subtle" id="n2OpenPeerProfile">查看对方资料</button>
        <button type="button" class="btn-primary" id="n2OpenConversation">打探隐私 / 付费强制坦白</button>
        ${known&&ready?'<button type="button" class="btn-jade" id="n2PeerInvite">约 TA 出门</button>':''}
        ${!own&&!dating?`<button type="button" class="${friend?'btn-subtle':'btn-primary'}" id="n2QuickAddFriend" ${friend?'disabled':''}>${friend?'已是朋友':'新增为朋友'}</button>`:''}
        ${dating?`<button type="button" class="btn-danger-subtle" id="n2ProactiveBreakup">主动要求分手</button>`:''}
        ${own?`<button type="button" class="btn-danger-subtle" id="n2ProactiveDivorce">主动要求离婚</button>`:''}
        ${!own?`<button type="button" class="btn-subtle" id="n2QuickAnonTogether" ${!(actor.age>=18&&p.age>=18)?'disabled':''}>${!(actor.age>=18&&p.age>=18)?'匿名者活动（需满18岁）':'一起参与匿名者活动'}</button>`:''}
        ${family?`<button type="button" id="n2RelativeFamily" class="btn-subtle">${own?'回家看看':'拜访家庭'}</button>`:''}
      </div>
      ${window.RelationshipBackground?.bonus(actor,p)>0?'<p class="item-desc">符合你的背景偏好，聊天可多得熟悉度。</p>':''}
      ${actions.length?`<details class="n2-words" id="n2Steps" open><summary>${dating?'主动推进：约会与结婚':friend?'主动推进：交往或结婚':'主动推进：成为朋友'}</summary>
        <p class="item-desc">${dating?'感情度达到 72，或约会至少两次且感情度达到 65，可要求结婚领证。':friend?'通过聊天深入：熟悉度 ≥ 50 可要求交往，熟悉度 ≥ 72 可直接要求结婚。':'通过聊天深入：熟悉度达到 25 后，即可主动要求成为朋友。'}</p>
        ${dating?`<label class="n2-label">约会地点 · ${wallet} ¥${n2().balance().toLocaleString()}<select id="n2DateSpot">
          ${window.GAME_CONFIG.DATE_SPOTS.map(spot=>`<option value="${spot.id}">${esc(spot.name)} · ${spot.cost?'¥'+spot.cost:'免费'}</option>`).join('')}
        </select></label><div id="n2DatePreview" aria-live="polite"></div>`:''}
        <label><input type="checkbox" id="n2RelativeActor"> ${esc(actor.name)} 本人同意本次邀请</label>
        <label><input type="checkbox" id="n2RelativeTarget"> ${esc(p.name)} 本人同意本次邀请</label>
        <div class="county-choices">${actions.map(([key,label])=>`<button type="button" class="btn-subtle" data-n2-relative="${key}">${label}</button>`).join('')}</div>
      </details>`:''}
      ${!own?`<details class="n2-words" id="n2AdultRequests" ${canNeighbor?'open':''}><summary>${ownMarriage?'主动邀约：加入友邻 / 私密伴侣 / 第三者':'主动邀约：私密伴侣 / 加入第三者'}</summary>
        ${!adultOn?'<p class="item-desc">尚未开启成人关系与家庭剧情。</p><button type="button" class="btn-primary" id="n2EnableAdultInline">一键开启成人关系与家庭剧情</button>':`
        <p class="item-desc">${canNeighbor?'双方均已结婚且分属不同家庭，可优先要求加入友邻往来。':'可在聊天深入后主动要求添加私密伴侣或加入第三者关系。'}</p>
        <label><input type="checkbox" id="n2AdultConsent"> 确认双方自愿发起本次关系邀约</label>
        ${canNeighbor?`<div class="county-plan"><strong>婚后友邻往来${neighborEntry?' · 当前好感 '+neighborEntry.affection+'/100（'+({neighbor:'友邻阶段',secret:'秘密友邻',exposed:'已公开'}[neighborEntry.status]||'已建立')+'）':''}</strong>
          <div class="county-choices">
            ${!neighborEntry||neighborEntry.status==='neighbor'?`<button type="button" class="btn-primary" data-n2-adult-act="neighbor_chat">${neighborEntry?'继续友邻聊天 (+好感)':'要求加入友邻'}</button>`:''}
            ${neighborEntry?.status==='neighbor'?`<button type="button" class="btn-jade" data-n2-adult-act="neighbor_start">要求发展秘密友邻${neighborEntry.affection<70?'（需好感70）':''}</button>`:''}
            <button type="button" class="btn-subtle" data-n2-adult-jump="neighbors">打开友邻台账</button>
          </div></div>`:''}
        ${!dating?`<div class="county-plan"><strong>私密伴侣${pcThread?' · 已建立':' · 好感 '+pcDisplayAffinity+'/60'}</strong>
          <div class="county-choices">
            ${pcThread?'<button type="button" class="btn-primary" data-n2-adult-jump="private-companion">打开私密伴侣台账</button>':`
              <button type="button" class="btn-subtle" data-n2-adult-act="pc_social">普通聊天提升好感</button>
              <button type="button" class="btn-primary" data-n2-adult-act="pc_start">要求添加私密伴侣</button>
              <button type="button" class="btn-subtle" data-n2-adult-act="pc_letter">寄送私密伴侣邀请</button>`}
          </div></div>`:''}
        ${canJoinThemThird||canInviteMyThird?`<div class="county-plan"><strong>第三者关系邀约</strong>
          <div class="county-choices">
            ${canJoinThemThird?`<button type="button" class="btn-subtle" data-n2-adult-act="third_public_apply">要求成为公开第三者</button>
              <button type="button" class="btn-primary" data-n2-adult-act="third_public_force">付费强行成为公开第三者（¥${FORCE_PUBLIC_THIRD_FEE}）</button>
              <button type="button" class="btn-subtle" data-n2-adult-act="third_secret_apply">要求成为秘密第三者</button>
              <button type="button" class="btn-primary" data-n2-adult-act="third_secret_force">付费强制成为秘密第三者（¥${FORCE_SECRET_THIRD_FEE}）</button>`:''}
            ${canInviteMyThird?'<button type="button" class="btn-subtle" data-n2-adult-act="third_invite_mine">要求对方加入我家（第三者）</button>':''}
            <button type="button" class="btn-subtle" data-n2-adult-jump="outside">打开第三者台账</button>
          </div></div>`:''}`}
      </details>`:''}
      ${known&&(shared||privateRecord.history?.length)?`<details class="county-plan" id="n2PersonalRelationTools"><summary>本人的礼物与谈心</summary>
      ${shared?`<label><input id="n2ToolsMe" type="checkbox"> ${esc(actor.name)} 本人同意本次操作</label>
      <label><input id="n2ToolsThem" type="checkbox"> ${esc(p.name)} 本人同意本次操作</label>
      <label>选择礼物 <select id="n2PersonalGift">${Object.entries(personalGifts).map(([key,g])=>`<option value="${key}">${g.name} · ¥${g.cost}</option>`).join('')}</select></label>
      <div class="county-choices"><button type="button" class="btn-subtle" data-n2-tool="gift">送礼（${wallet}）</button>
      <button type="button" class="btn-subtle" data-n2-tool="repair">修复谈心（免费）</button>
      ${friend||dating?`<button type="button" class="btn-danger-subtle" data-n2-tool="end">${dating?'双方结束交往':'双方结束友谊'}</button>`:''}</div>`:''}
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
      show();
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
    root.querySelector('#n2EnableAdultInline')?.addEventListener('click',()=>{
      if(!active())return;
      window.CountyChronicle?.setAdults(e,true);ui.renderAll?.();open(ui,p,{msg:'已开启成人关系与家庭剧情。'});
      const d=document.getElementById('n2AdultRequests');if(d)d.open=true;
    });
    root.querySelectorAll('[data-n2-adult-act]').forEach(btn=>btn.onclick=()=>{
      if(!active())return;
      const out=proactiveAdult(p.id,btn.dataset.n2AdultAct,{confirmed:Boolean(root.querySelector('#n2AdultConsent')?.checked)});
      ui.toast?.(out.msg,out.ok?'jade':'warn');
      if(out.ok){ui.renderAll?.();open(ui,p,out);const d=document.getElementById('n2AdultRequests');if(d)d.open=true;}
      else{
        const feedback=document.getElementById('n2RelativeFeedback');if(feedback)feedback.textContent=out.msg;
      }
    });
    root.querySelectorAll('[data-n2-adult-jump]').forEach(btn=>btn.onclick=()=>{
      if(!active())return;
      ui.closeModal();ui.manageSubTab=btn.dataset.n2AdultJump;ui.setTab('manage');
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
    root.querySelector('#n2OpenPeerProfile')?.addEventListener('click',()=>active()&&n2().openPeerProfile?.(ui,p));
    root.querySelector('#n2OpenConversation').onclick=()=>active()&&window.N2Conversation.open(ui,p);
    root.querySelector('#n2PeerInvite')?.addEventListener('click',()=>active()&&window.N2Life.open(ui,'invite','',p.id));
    root.querySelector('#n2QuickAddFriend')?.addEventListener('click',()=>{
      if(!active())return;
      if(friend)return open(ui,p,{ok:false,msg:'你们已经是朋友了。'});
      const r=e.addFriendPair(actor.id,p.id,{familiarity:Math.max(35,n2().rapport(p.id)),lastNote:'在个人模式中结为朋友。'});
      if(r?.ok){e.saveGame?.();ui.renderAll();ui.toast?.(r.msg||'已结为朋友。','jade');}
      open(ui,p,r||{ok:false,msg:'暂时无法添加为朋友。'});
    });
    root.querySelector('#n2QuickAnonTogether')?.addEventListener('click',()=>{
      if(!active())return;
      if(!(actor.age>=18&&p.age>=18))return open(ui,p,{ok:false,msg:'匿名者活动仅限双方均满 18 岁。'});
      if(!adultOn)return open(ui,p,{ok:false,msg:'请先开启成人关系与家庭剧情。'});
      const r=window.AnonymousLedger?.begin?.(e,[actor.id,p.id],'safe',{confirmedWilling:true})||{ok:false,msg:'匿名者活动模块未就绪。'};
      if(r.ok){ui.renderAll();ui.toast?.(r.msg,'jade');}
      open(ui,p,r);
    });
    root.querySelector('#n2ProactiveBreakup')?.addEventListener('click',ev=>{
      if(!active()||!dating)return;
      const btn=ev.currentTarget;
      if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='确认分手（记为前任）？';return;}
      const out=e.breakupDating(dating.id,'个人主角主动提出分手',true);
      if(out?.ok){e.saveGame?.();ui.renderAll();ui.toast?.(out.msg||'已分手并记录前任。','gold');ui.closeModal();}
      else ui.toast?.(out?.msg||'分手操作失败。','warn');
    });
    root.querySelector('#n2ProactiveDivorce')?.addEventListener('click',ev=>{
      if(!active()||!own||!family)return;
      const btn=ev.currentTarget;
      if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='确认离婚（记为前配偶）？';return;}
      const out=e.adviseDivorce(family.id);
      if(out?.ok){e.saveGame?.();ui.renderAll();ui.toast?.(out.msg||'已离婚并记录前配偶。','gold');ui.closeModal();}
      else ui.toast?.(out?.msg||'离婚操作失败。','warn');
    });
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
        ${own?'<div class="county-choices"><button type="button" id="n2FamilyBirth" class="btn-subtle">提出自愿子女计划</button><button type="button" id="n2FamilyDivorce" class="btn-danger-subtle">主动要求离婚</button></div>':
        `<label class="n2-label">申请与谁建立第三方关系<select id="n2FamilyLead"><option value="male">${esc(m.male.name)}</option><option value="female">${esc(m.female.name)}</option></select></label>
        <p class="item-desc">可普通申请或付费强行加入（仅限成年角色，公开 ¥${FORCE_PUBLIC_THIRD_FEE} / 秘密 ¥${FORCE_SECRET_THIRD_FEE}）。</p>
        <div class="county-choices">
          <button type="button" id="n2FamilyApply" class="btn-subtle">自愿申请</button>
          <button type="button" id="n2FamilyPublicApply" class="btn-subtle">要求成为公开第三者</button>
          <button type="button" id="n2FamilyPublicForce" class="btn-primary">付费强行公开第三者（¥${FORCE_PUBLIC_THIRD_FEE}）</button>
        </div>`}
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
    pane.querySelector('#n2FamilyDivorce')?.addEventListener('click',ev=>{
      if(!active()||!own)return;
      const btn=ev.currentTarget;
      if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='确认离婚（记为前配偶）？';return;}
      const out=e.adviseDivorce(m.id);
      if(out?.ok){e.saveGame?.();ui.renderAll();ui.toast?.(out.msg||'已离婚并记录前配偶。','gold');ui.closeModal();}
      else ui.toast?.(out?.msg||'离婚操作失败。','warn');
    });
    pane.querySelector('#n2FamilyPublicApply')?.addEventListener('click',()=>{
      if(!active()||own)return;
      const out=joinThirdParty(m.id,pane.querySelector('#n2FamilyLead')?.value||'male',{visibility:'open',force:false,fee:0});
      ui.toast?.(out.msg,out.ok?'jade':'warn');
      if(out.ok){ui.renderAll();family(ui,m,out.msg);}
      else{const info=pane.querySelector('#n2FamilyFeedback');if(info)info.textContent=out.msg;}
    });
    pane.querySelector('#n2FamilyPublicForce')?.addEventListener('click',()=>{
      if(!active()||own)return;
      const out=joinThirdParty(m.id,pane.querySelector('#n2FamilyLead')?.value||'male',{visibility:'open',force:true,fee:FORCE_PUBLIC_THIRD_FEE});
      ui.toast?.(out.msg,out.ok?'jade':'warn');
      if(out.ok){ui.renderAll();family(ui,m,out.msg);}
      else{const info=pane.querySelector('#n2FamilyFeedback');if(info)info.textContent=out.msg;}
    });
    pane.querySelector('#n2FamilyClose').onclick=()=>ui.closeModal();
  }
  function datingVisit(ui,d,feedback=''){
    const e=engine(),actor=n2().actor();
    d=(e.state.dating||[]).find(p=>p.id===d?.id);
    if(!d||!actor||![d.male,d.female].every(adult))return ui.toast('这对交往中的街坊现在不便接待。','warn');
    const own=contains(d,actor.id),couple=[d.male,d.female];
    const p=n2().profile(actor.id);
    const key='dating:'+d.id;
    const book=p.visits?.[key]||{};
    const visited=book.day===e.state.day;
    const familiar=own||couple.some(q=>n2().known(q.id));
    const log=(own?d:book).n2DatingDays||[];
    const done=pastimes[log.find(row=>row.day===e.state.day)?.activity];
    const title=own?'我们的二人时光':d.male.name+'与'+d.female.name+'（交往中）';
    const status=`交往中 · 感情 ${Number(d.affection||0)}/100 · 契合 ${Number(d.compatibility||0)}/100`;
    const say=done?done.say:own?'难得聚在一起，今天想一起做点什么？':visited?'快请坐！正好刚泡好茶，一块儿聊会儿。':
      familiar?'真巧呀，要不要一起坐下来聊两句？':'你好呀，我们正在这儿逛逛，有空打个招呼吧。';
    ui.openModal(`<section id="n2DatingVisitPanel">
      <div id="n2DatingVisitPhoto"></div><div class="n2-dialogue-controls">
      <p class="n2-speech">${esc(say)}</p>
      <p class="n2-feedback" id="n2DatingVisitFeedback" role="status">${esc(feedback)}</p>
      <div class="county-choices">
        ${!own&&familiar&&!visited?'<button type="button" id="n2DatingDoVisit" class="btn-primary">上门拜访</button>':''}
        ${couple.filter(q=>q.id!==actor.id).map(q=>`<button type="button" class="btn-jade" data-n2-dating-talk="${esc(q.id)}">和${esc(q.name)}聊聊</button>`).join('')}
        ${couple.filter(q=>q.id!==actor.id).map(q=>`<button type="button" class="btn-subtle" data-n2-dating-profile="${esc(q.id)}">查看${esc(q.name)}资料</button>`).join('')}
      </div>
      ${own||visited?`<div class="n2-replies"><h3>${done?'今天一起做的事':'今天一起做些什么？'}</h3>
        ${done?`<strong>${done.name} · 明天再来</strong>`:Object.entries(pastimes).map(([id,x])=>`<button class="n2-choice" type="button" data-n2-dating-together="${id}">${x.name}</button>`).join('')}
      </div>`:''}
      ${log.length?`<details class="n2-words"><summary>${own?'交往回忆录':'我的拜访日记'} · ${log.length} 段回忆</summary>
        <ol>${log.map(row=>`<li><small>第 ${Number(row.day)} 天 · ${esc(pastimes[row.activity]?.name)}</small><br>${esc(pastimes[row.activity]?.say)}</li>`).join('')}</ol>
      </details>`:''}
      <button id="n2DatingVisitClose" type="button" class="btn-subtle">离开</button></div></section>`,'n2-dialogue-sheet');
    const pane=document.getElementById('n2DatingVisitPanel');
    const active=()=>pane.isConnected&&actor.id===n2().actor()?.id;
    window.N2Talk.postcard(ui,pane.querySelector('#n2DatingVisitPhoto'),{scene:done?.scene||'park',people:couple,title,note:status,mood:own?'heart':'calm'});
    document.getElementById('modalSheet').scrollTop=0;
    pane.querySelector('#n2DatingDoVisit')?.addEventListener('click',()=>{
      if(!active())return;
      if([d.male,d.female].some(q=>q.n2VisitPreference===false))return datingVisit(ui,d,'这对情侣现在不便接待。');
      couple.filter(q=>q.id!==actor.id).forEach(q=>n2().recognize(q));
      p.visits ||= {};p.visits[key]={...(p.visits[key]||{}),day:e.state.day};
      n2().personalProgress?.('visit');n2().save();ui.renderAll();
      datingVisit(ui,d,'拜访完成，已认识这对交往中的两位成员。');
    });
    pane.querySelectorAll('[data-n2-dating-together]').forEach(b=>b.onclick=()=>{
      if(!active())return;
      const actId=b.dataset.n2DatingTogether;
      if(!Object.hasOwn(pastimes,actId))return;
      p.visits ||= {};p.visits[key] ||= {};
      const targetBook=own?d:p.visits[key];
      const list=Array.isArray(targetBook.n2DatingDays)?targetBook.n2DatingDays:[];
      if(list.some(entry=>entry.day===e.state.day))return datingVisit(ui,d,'今天已经一起度过一段时光，明天再来吧。');
      const peers=couple.filter(q=>q.id!==actor.id);
      let message=peers.map(q=>q.name+' 熟悉度 +'+n2().gainRapport(q.id,4)).join(' · ');
      if(own){
        const before=Number.isFinite(d.affection)?d.affection:50;
        d.affection=Math.min(100,before+3);
        message+=' · 感情度 +'+(d.affection-before);
      }
      targetBook.n2DatingDays=[{day:e.state.day,activity:actId},...list].slice(0,12);
      n2().personalProgress?.('visit');n2().save();ui.renderAll();
      datingVisit(ui,d,message);
    });
    pane.querySelectorAll('[data-n2-dating-talk]').forEach(b=>b.onclick=()=>active()&&open(ui,n2().lookup(b.dataset.n2DatingTalk)));
    pane.querySelectorAll('[data-n2-dating-profile]').forEach(b=>b.onclick=()=>active()&&n2().openPeerProfile?.(ui,n2().lookup(b.dataset.n2DatingProfile)));
    pane.querySelector('#n2DatingVisitClose').onclick=()=>ui.closeModal();
  }
  window.N2Relations={open,family,datingVisit,relationship,household,personal,joinThirdParty};
})();
