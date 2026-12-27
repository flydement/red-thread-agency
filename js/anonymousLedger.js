'use strict';

(function () {
  const minimum = 2, maximum = 5, fee = 300, categoryFee = 300, askFee = 10000, guaranteedFee = 50000, duration = 270;
  const riskPercent = size => Number.isInteger(size)&&size>=minimum&&size<=maximum?25+(size-minimum)*10:0;
  const formats = new Intl.NumberFormat('zh-CN');
  const money = value => '¥'+formats.format(value);
  const active = eng => window.HouseholdRelations.adults(eng);
  const identity=()=>window.N2?.actor?.()||null;
  const hasProtection=id=>window.N2?.protected?.(id)===true;
  const rateFee=(id,n)=>window.N2?.adultFee?.(id,n)??n;
  const rateRevenue=(id,n)=>window.N2?.adultRevenue?.(id,n)??n;
  const personRisk=(p,n)=>Math.round((window.N2?.ordinaryPregnancyRisk?.(p,n/100)??n/100)*100);
  function selectedTotal(actor,n){
    const base=guaranteedFee*n;
    if(!actor)return base;
    if(actor.gender!=='F')return rateFee(actor.id,base);
    return rateRevenue(actor.id,window.N2?.hasSuccubusTraining?.(actor.id)?base*2:base);
  }
  function preparePersonalPayment(eng,acting,participants,amount,recipients=participants,{adultActivity=false,surcharge=0}={}){
    const fail=msg=>({ok:false,msg});
    const actor=identity();
    if(!actor)return {ok:true,personal:false};
    if(!acting||acting.id!==actor.id)return fail('请以当前身份参与，未扣款。');
    const n2=window.N2;
    if(n2.sharedWallet)return {ok:true,personal:false};
    const peers=participants.filter(p=>p.id!==actor.id);
    const female=acting.gender==='F';
    const costFor=p=>(adultActivity?rateFee(p?.id,amount):amount)+surcharge;
    const payer=female?peers.find(p=>p.gender==='M'&&n2.profile?.(p.id)?.balance>=costFor(p)):acting;
    const cost=costFor(payer);
    if(female&&!payer)return fail('没有余额充足的成年男参与者，未扣款。');
    if(!payer||n2.profile?.(payer.id)?.balance<cost||!Number.isFinite(n2.profile?.(payer.id)?.balance))
      return fail('个人余额不足，需要 '+money(cost)+'，未扣款。');
    const receivers=female?[acting]:acting.gender==='M'?recipients.filter(p=>p.id!==actor.id&&p.gender==='F'):[];
    const gross=amount+surcharge,portion=receivers.length?Math.floor(gross/receivers.length):0;
    const receipts=receivers.map((p,i)=>{const base=portion+(i<gross%receivers.length?1:0);return [p,adultActivity?rateRevenue(p.id,base):base];});
    return {ok:true,personal:true,cost,debit:()=>n2.pay(cost,payer.id),credit:()=>{
      for(const [p,value] of receipts)n2.credit(value,p.id,{ledger:'night75'});
    },summary:female?'个人钱包到账 '+money(receipts[0][1]):'个人钱包扣除 '+money(cost)};
  }
  const pregnancies = eng => Array.isArray(eng.state.anonymousPregnancies) ? eng.state.anonymousPregnancies : [];
  const activeForMother = (eng, id) => pregnancies(eng).find(r => r?.motherId === id && Number.isSafeInteger(r.dueDay));
  const counts = eng => {
    const v = eng.state.anonymousCounts;
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  };
  const count = (eng, id) => {
    const n = Object.hasOwn(counts(eng), id) ? counts(eng)[id] : 0;
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  };

  const anonymousBaseline=(eng,id)=>Math.max(0,Math.floor(Number(eng.state.monasticAnonymousBaselines?.[id])||0));
  // Record only the shared portion with the participant's formal partner, not the anonymous roster.
  function recordKnownPartner(eng,id,people,after){
    const partner=window.RelationshipDisclosure?.currentPair(eng,id)?.partner.id;
    if(!partner||!people.some(person=>person.id===partner))return;
    const baseline=anonymousBaseline(eng,id),k='p:'+id,key='p:'+partner;
    if(!eng.state.anonymousShared144||typeof eng.state.anonymousShared144!=='object'||Array.isArray(eng.state.anonymousShared144))eng.state.anonymousShared144={};
    const ledger=eng.state.anonymousShared144;
    const old=ledger[k],prior=count(eng,id);
    const peers=old?.baseline===baseline&&old.total<=prior?{...old.peers}:{};
    const previous=Number.isSafeInteger(peers[key])?peers[key]:0;
    peers[key]=Math.min(Number.MAX_SAFE_INTEGER,previous+1);
    ledger[k]={baseline,total:after,peers};
  }
  function outsideCount(eng,id,partner){
    const baseline=anonymousBaseline(eng,id),total=count(eng,id);
    const row=eng.state.anonymousShared144?.['p:'+id],shared=row?.baseline===baseline&&row.total<=total?row.peers?.['p:'+partner]:0;
    return Math.max(0,total-baseline-(Number.isSafeInteger(shared)&&shared>0?shared:0));
  }

  function roster(eng) {
    return window.FamilyLife.roster(eng);
  }
  const modeLabels=Object.freeze({safe:'免费安全交流',paid_safe:'付费安全交流',risk:'付费冒险交流',guaranteed:'指定怀孕'});
  const modeKeys=Object.keys(modeLabels);
  const savedAnonRules=(eng,id)=>eng.state.n2?.profiles?.['p:'+id]?.anonymousPrefs151;
  function anonRules(eng,id,copies){
    const saved=savedAnonRules(eng,id);
    const prior=Number.isInteger(saved?.willing)&&saved.willing>=0&&saved.willing<=100?saved.willing:null;
    return {
      willing:prior??((copies||roster(eng).get(id)||[]).some(person=>person.anonymousPreference===false)?0:65),
      cap:Number.isInteger(saved?.cap)&&saved.cap>=minimum&&saved.cap<=maximum?saved.cap:maximum,
      modes:Array.isArray(saved?.modes)?modeKeys.filter(mode=>saved.modes.includes(mode)):modeKeys.slice()
    };
  }
  function groupConditions(eng,ids,known=roster(eng)){
    const rules=ids.map(id=>anonRules(eng,id,known.get(id)||[]));
    if(rules.some(item=>!item.willing))return {modes:[],reason:'有参与者谢绝了匿名者活动，未扣费、未记次。'};
    if(rules.some(item=>ids.length>item.cap))return {modes:[],reason:'人数超过一位参与者设置的上限，请减少人数。'};
    const modes=modeKeys.filter(mode=>rules.every(item=>item.modes.includes(mode)));
    return {modes,reason:modes.length?'':'当前参与者没有共同接受的活动类型。'};
  }
  function preferenceMarkup(eng,id){
    if(identity()?.id!==id||!(window.PrivateHistory?.grown?window.PrivateHistory.grown(identity()):identity().age>=18))return '';
    const live=anonRules(eng,id);
    return `<details class="county-plan m3151-anon-preferences" id="m3151AnonPrefs"><summary>匿名活动偏好</summary>
      <p class="item-desc">意愿度为 0 时谢绝邀请。意愿度越高，越容易被自动匹配选中；不会自动同意。</p>
      <label for="m3151AnonWilling">参加意愿度 <output id="m3151AnonLevel" for="m3151AnonWilling">${live.willing}/100</output></label>
      <input type="range" id="m3151AnonWilling" min="0" max="100" step="1" value="${live.willing}">
      <label class="n2-label">总人数上限（含自己）
        <select id="m3151AnonCap">${[2,3,4,5].map(n=>`<option value="${n}" ${n===live.cap?'selected':''}>${n} 人</option>`).join('')}</select></label>
      <fieldset><legend>可接受的活动类型</legend>
        ${modeKeys.map(key=>`<label class="county-opt"><input type="checkbox" data-m3151-anon-mode="${key}" ${live.modes.includes(key)?'checked':''}> ${modeLabels[key]}</label>`).join('')}
      </fieldset>
      <p class="item-desc">只按勾选的类型参与。生育意愿仍须单独设置，本次活动仍要逐人确认。</p>
    </details>`;
  }
  function applyPreferences(eng,id,root){
    const a=identity(),scope=root.querySelector('#m3151AnonPrefs');
    if(!scope||a?.id!==id||!(window.PrivateHistory?.grown?window.PrivateHistory.grown(a):a.age>=18))return false;
    const willing=Number(scope.querySelector('#m3151AnonWilling').value),cap=Number(scope.querySelector('#m3151AnonCap').value);
    if(!Number.isInteger(willing)||willing<0||willing>100||!Number.isInteger(cap)||cap<minimum||cap>maximum)return false;
    const modes=[...scope.querySelectorAll('[data-m3151-anon-mode]:checked')].map(el=>el.dataset.m3151AnonMode);
    window.N2.profile(id).anonymousPrefs151={willing,cap,modes:modeKeys.filter(mode=>modes.includes(mode))};
    return true;
  }
  function candidates(eng) {
    const seen = [];
    if (!active(eng)) return seen;
    for (const copies of roster(eng).values()) {
      const person = copies[0];
      const rules=anonRules(eng,person.id,copies);
      if((window.PrivateHistory?.grown?window.PrivateHistory.grown(person):Number.isFinite(person.age)&&person.age>=18)&&rules.willing&&rules.modes.length&&
        copies.every(p=>!p.deceased&&!p.dead))seen.push(person);
    }
    return seen.sort((a,b) => String(a.name).localeCompare(String(b.name),'zh-Hans-CN'));
  }
  // Only newly generated fixtures receive the preset; never edit an existing person's reply.
  const relationshipKey=(a,b)=>JSON.stringify([a,b].sort());
  function registeredPairs(eng){
    const s=eng.state,set=new Set(),add=(a,b)=>{if(typeof a==='string'&&a&&typeof b==='string'&&b&&a!==b)set.add(relationshipKey(a,b));};
    for(const r of [...(s.dating||[]),...(s.friends||[]),...(s.marriages||[]).filter(m=>m&&!eng.isMarriageArchived(m))])
      if(r&&!r.archived&&!(r.endedDay>0))add(r.male?.id,r.female?.id);
    for(const r of s.platonicFriends||[])if(r?.ids?.length===2)add(...r.ids);
    for(const r of s.privateCompanionThreads||[])if(r?.participantIds?.length===2&&!r.monasticClosed&&!(r.endedDay>0))add(...r.participantIds);
    for(const r of s.neighborAffairs||[])if(r?.participantIds?.length===2&&!r.monasticClosed&&r.status!=='ended')add(...r.participantIds);
    for(const r of window.HouseholdRelations?.deskCases?.(eng)||[])add(r.owner?.id,r.row?.person?.id);
    return set;
  }
  const registered=(eng,a,b)=>registeredPairs(eng).has(relationshipKey(a,b));
  const compatibleGroup=(eng,ids,pairs=registeredPairs(eng))=>!ids.some((a,i)=>ids.slice(0,i).some(b=>pairs.has(relationshipKey(a,b))));
  const registeredReason='匿名者活动仅限彼此没有在册关系的人，请更换参与者。';
  function recommend(eng,pool,retained,size,rng=Math.random){
    if(!Number.isInteger(size)||size<minimum||size>maximum||retained.length>size||
      retained.some(id=>!id)||new Set(retained).size!==retained.length)return null;
    const cache=new Map(),live=registeredPairs(eng),known=roster(eng);
    const rules=new Map([...new Set([...pool,...retained])].map(id=>[id,anonRules(eng,id,known.get(id)||[])]));
    const fits=ids=>ids.every(id=>rules.get(id)?.willing&&rules.get(id).cap>=size)&&
      modeKeys.some(mode=>ids.every(id=>rules.get(id).modes.includes(mode)));
    const compatible=(a,b)=>{
      const key=JSON.stringify(a<b?[a,b]:[b,a]);
      if(!cache.has(key))cache.set(key,!live.has(key)&&!window.FamilyLife.related(eng,a,b));
      return cache.get(key);
    };
    if(!fits(retained)||retained.some((a,i)=>retained.slice(0,i).some(b=>!compatible(a,b))))return null;
    const remaining=[...new Set(pool)].filter(id=>!retained.includes(id)&&retained.every(existing=>compatible(existing,id)));
    if(remaining.length<size-retained.length)return null;
    for(let attempt=0;attempt<12;attempt++){
      const shuffled=[...remaining],out=[...retained];
      for(let i=shuffled.length-1;i>0;i--){
        const j=Math.floor(rng()*(i+1));
        [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
      }
      shuffled.sort((a,b)=>rules.get(b).willing-rules.get(a).willing);
      for(const id of shuffled){
        if(out.length===size)break;
        if(fits([...out,id])&&out.every(existing=>compatible(existing,id)))out.push(id);
      }
      if(out.length===size)return out;
    }
    return null;
  }
  function sandboxPair(eng) {
    if(!active(eng))return {ok:false,msg:'请先开启成人关系与家庭剧情。'};
    const pair=['F','M'].map((gender,i)=>{
      const ch=eng.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true});
      Object.assign(ch,{age:28+i,marital:'未婚',marriageCount:0,divorcedBefore:false,
        status:'single',greeted:true,knownMainTrait:true,hasKids:false,childrenCount:0,
        needsParentConfirm:false,isUnmarriedPregnant:false,pregnancyDueDay:undefined,
        anonymousPreference:true,anonymousSandboxFixture:true});
      if(gender==='F')ch.anonymousPregnancyPreference=true;
      return ch;
    });
    eng.state.members.unshift(...pair);
    eng.saveGame();
    return {ok:true,ids:pair.map(p=>p.id),msg:'已生成并选中 2 位成年测试角色。没有扣款，也没有登记孕期。'};
  }
  function home(eng, id) {
    return (eng.state.marriages || []).find(m => !eng.isMarriageArchived(m) &&
      (m.male?.id === id || m.female?.id === id));
  }
  function preference(person) {
    const value=person?.anonymousPregnancyPreference;
    if(typeof value==='boolean')return value;
    if(value==='ask')return null;
    return typeof person?.childPlanPreference==='boolean'?person.childPlanPreference:null;
  }
  function setPreference(eng,id,value) {
    const copies=roster(eng).get(id);
    if(!active(eng)||!copies?.length||!copies.every(p=>(window.PrivateHistory?.grown?window.PrivateHistory.grown(p):p.age>=18)&&!p.deceased&&!p.dead)||
      ![true,false,null].includes(value))return false;
    copies.forEach(p=>{p.anonymousPregnancyPreference=value??'ask';});
    eng.saveGame();
    return true;
  }
  const replyText=value=>value===true?'本人同意':value===false?'本人不同意':'尚未答复';
  const paidConsentEnabled=eng=>active(eng)&&eng.state.anonymousPaidConsent===true;
  function setPaidConsent(eng,enabled){
    if(!active(eng)||typeof enabled!=='boolean')return false;
    if(enabled)eng.state.anonymousPaidConsent=true;
    else delete eng.state.anonymousPaidConsent;
    eng.saveGame();
    return true;
  }
  function inquiryDraw(id) {
    let h=2166136261;
    for(const ch of String(id))h=Math.imul(h^ch.charCodeAt(0),16777619);
    h=Math.imul(h^(h>>>16),0x7feb352d);
    h=Math.imul(h^(h>>>15),0x846ca68b);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function askPregnancy(eng,id) {
    const fail=msg=>({ok:false,msg});
    if(!active(eng))return fail('请先开启成人关系与家庭剧情。');
    const copies=roster(eng).get(id);
    const p=copies?.[0];
    if(!p||!anonRules(eng,id,copies).willing||copies.some(ch=>ch.deceased||ch.dead||ch.age<18))
      return fail('该人物目前不参加匿名交流，未记录答复。');
    if(!window.FamilyLife.canStartPregnancy(p))return fail('该人物不符合匿名怀孕登记的年龄或性别条件。');
    const current=copies.some(ch=>preference(ch)===false)?false:preference(p);
    if(typeof current==='boolean'){
      return {ok:true,answer:current,changed:false,msg:`${p.name}：${replyText(current)}。没有登记孕期。`};
    }
    if(window.FamilyLife.pregnancyOccupied(eng,id,p))
      return fail('当事人已有孕期安排，暂不登记新的意愿。');
    const intent=Number.isFinite(p.willingness)?p.willingness:60;
    const chance=Math.max(.10,Math.min(.92,.48+(intent-60)*.006));
    const answer=inquiryDraw(id)<chance;
    if(answer){
      return {ok:true,answer:true,preview:true,changed:false,
        msg:`${p.name}表示愿意，目前未记录也未扣款。`};
    }
    if(!setPreference(eng,id,false))return fail('当前无法记录答复。');
    return {ok:true,answer:false,changed:true,msg:`${p.name}：本人不同意。没有扣款，也没有登记孕期。`};
  }

  // A player acting as the open character may declare that character's own current choice.
  // The declaration cannot set any other participant's preference or start a pregnancy.
  function recordOwnPregnancyConsent(eng,id) {
    const fail=msg=>({ok:false,msg});
    if(!paidConsentEnabled(eng))return fail('付费同意未开启。请先在沙盒开启，未扣款。');
    const actor=identity();
    if(actor&&actor.id!==id)return fail('只能以当前身份记录自己的意愿，未扣款。');
    const p=roster(eng).get(id)?.[0];
    if(!window.FamilyLife.canStartPregnancy(p)||!candidates(eng).some(ch=>ch.id===id))
      return fail('当前人物不符合匿名怀孕登记条件，未扣款。');
    if(consented(eng,p))return {ok:true,answer:true,changed:false,msg:`${p.name}已记录本人同意，不再扣款。`};
    if(window.FamilyLife.pregnancyOccupied(eng,id,p))return fail('当前人物已有孕期安排，没有扣款。');
    const fee=rateFee(actor?.id,askFee);
    if(actor&&!window.N2.sharedWallet){
      if(window.N2.pay(fee,actor.id)!==true)
        return fail(`个人余额不足：需要 ${money(fee)}，没有扣款，也未登记孕期。`);
    }else{
      if(!Number.isFinite(eng.state.money)||eng.state.money<fee)
        return fail(`记录本人的决定需要 ${money(fee)} 游戏币。余额不足，没有扣款，也未登记孕期。`);
      eng.state.money-=fee;
    }
    if(!setPreference(eng,id,true)){
      if(actor&&!window.N2.sharedWallet)window.N2.credit(fee,actor.id,{ledger:'night75'});else eng.state.money+=fee;
      return fail('当前无法记录本人的决定，未扣款。');
    }
    if(actor&&window.N2.sharedWallet){eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+fee;eng.saveGame();}
    return {ok:true,answer:true,changed:true,msg:`${p.name}：本人同意。已支付 ${money(fee)} 游戏币记录本人决定，未登记孕期。`};
  }
  function consented(eng,person){
    const copies=roster(eng).get(person.id)||[];
    return copies.every(p=>preference(p)!==false)&&preference(person)===true;
  }
  function possibleMothers(eng,group) {
    if (!group.some(p=>window.FamilyLife.canFatherBirth(p)&&!hasProtection(p.id))) return [];
    return group.filter(p=>!hasProtection(p.id)&&window.FamilyLife.canStartPregnancy(p)&&!window.FamilyLife.pregnancyOccupied(eng,p.id,p));
  }
  const reactionPool = [
    { mood:'愉快', text:'比预想中聊得更投缘，散场时心情很好。' },
    { mood:'愉快', text:'原本有点拘谨，后来被轻松的气氛带笑了。' },
    { mood:'平淡', text:'谈不上惊喜，但这次交流很自在。' },
    { mood:'平淡', text:'各自聊了些近况，平平淡淡地结束。' },
    { mood:'不太自在', text:'几次没接上话，觉得自己更适合人少一点的场合。' },
    { mood:'不太自在', text:'话题没有聊到一起，散场后只想一个人静静。' }
  ];
  const feedback = size => Array.from({length:size},()=>reactionPool[Math.floor(Math.random()*reactionPool.length)]);

  function begin(eng, ids, mode, {confirmedWilling = false, motherIds = [], venueId=window.AnonymousVenues.defaultVenue} = {}) {
    const fail = msg => ({ok:false,msg});
    if (!active(eng)) return fail('请先开启成人关系与家庭剧情。');
    const venue=window.AnonymousVenues.get(venueId);
    if(!venue)return fail('请选择可用的场地。');
    if (!['safe','paid_safe','risk','guaranteed'].includes(mode)) return fail('请选择有效的安排。');
    const a5safe=window.A5AdultDesk?.guardAnonymous?.(mode);
    if(a5safe)return fail(a5safe);
    const a5main=window.A5AdultDesk?.guardMain?.(identity(),'anonymous');
    if(a5main)return fail(a5main);
    if (!Array.isArray(ids) || ids.length < minimum || ids.length > maximum || new Set(ids).size !== ids.length)
      return fail('请选择 2–5 位不同的成年角色。');
    const options = new Map(candidates(eng).map(p => [p.id,p]));
    const group = ids.map(id => options.get(id));
    const actor=identity();
    if(actor&&ids[0]!==actor.id)return fail('当前身份必须是第一位参与者。');
    if(group.some(p=>!p)){
      const current=roster(eng);
      if(ids.some(id=>anonRules(eng,id,current.get(id)||[]).willing===0)){
        window.A5AdultDesk?.noteAnonymous?.(false,true);
        return fail('有参与者谢绝了匿名者活动，未扣费、未记次。');
      }
      return fail('有角色目前不符合参加条件，未扣费、未记次。');
    }
    if(!compatibleGroup(eng,ids))return fail(registeredReason);
    const conditions=groupConditions(eng,ids);
    if(conditions.reason)return fail(conditions.reason+' 未扣费、未记次。');
    if(!conditions.modes.includes(mode))return fail('有参与者不接受「'+modeLabels[mode]+'」，未扣费、未记次。');
    for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++)
      if (window.FamilyLife.related(eng,group[i].id,group[j].id))
        return fail('有直系亲属或同父母的兄弟姐妹，无法登记。');
    if (confirmedWilling !== true) return fail('仅在每位成年人明确自愿后才能登记。');
    if (actor && window.N2?.canSpendEnergy) {
      const ec = window.N2.canSpendEnergy(actor.id, '匿名者活动');
      if (!ec.ok) return fail(ec.msg);
      const cost=window.N2.energyCost?.(actor.id,5*ids.length,{bodyActivity:'intimacy',intimacyPartners:group})?.cost;
      if((window.M386ExperienceDetails?.energyItems(eng,actor.id)??1)>1&&Number.isFinite(cost)&&window.N2.getEnergy?.(actor.id)<cost)return fail('精力不足，所选项目共需 '+cost+' 点，未扣费。');
    }

    const risky = mode === 'risk', paidSafe = mode === 'paid_safe', guaranteed = mode === 'guaranteed';
    const blocked=window.M386ExperienceDetails?.healthBlock?.(eng,group,{force:risky||guaranteed,activity:'anonymous',occurrences:group.length-1,perPeerOccurrences:1,confirmLow:true});
    if(blocked)return fail(blocked);
    const mothers = risky||guaranteed ? possibleMothers(eng,group) : [];
    const accepted=mothers.filter(p=>consented(eng,p));
    const selected=guaranteed&&Array.isArray(motherIds)&&new Set(motherIds).size===motherIds.length?
      accepted.filter(p=>motherIds.includes(p.id)):[];
    if(guaranteed&&(!selected.length||selected.length!==motherIds.length))
      return fail('请选择本次符合条件且本人明确同意的参与者；有退选、拒绝或未答复时不会扣款。');
    if(guaranteed&&group.some(p=>!Number.isFinite(p?.age)||p.age<18))
      return fail('指定怀孕仅限双方均满 18 岁，未结算。');
    const price = guaranteed ? guaranteedFee*selected.length : (risky||paidSafe) ? fee : 0;
    const categoryCount=risky||paidSafe?(window.M386ExperienceDetails?.sceneTypes(eng,group).length??0):0;
    const surcharge=categoryCount*categoryFee;
    let guaranteedPay=null;
    if(guaranteed){
      if(actor&&actor.gender==='F'){
        const payout=selectedTotal(actor,selected.length);
        guaranteedPay={ok:true,delta:+payout,summary:`${window.N2.walletLabel(actor.id)}入账 +${money(payout)}`,apply:()=>window.N2.credit(payout,actor.id,{ledger:'night75'})};
      }else if(actor){
        const cost=selectedTotal(actor,selected.length),bal=Number(window.N2.profile?.(actor.id)?.balance);
        if(!Number.isFinite(bal)||bal<cost)return fail(`余额不足，需要 -${money(cost)}（当前 ${money(Number.isFinite(bal)?bal:0)}），未扣款。`);
        guaranteedPay={ok:true,delta:-cost,summary:`${window.N2.walletLabel(actor.id)}扣除 -${money(cost)}`,apply:()=>window.N2.pay(cost,actor.id)};
      }else{
        const bal=Number(eng.state.money);
        if(!Number.isFinite(bal)||bal<price)return fail(`资金不足，需要 -${money(price)} 游戏经费（当前 ${money(Number.isFinite(bal)?bal:0)}），未扣款。`);
        guaranteedPay={ok:true,delta:-price,summary:`红娘公账扣除 -${money(price)}`,apply:()=>{eng.state.money-=price;if(eng.state.stats)eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+price;return true;}};
      }
    }
    const payment=(!guaranteed&&price)?preparePersonalPayment(eng,group[0],group,price,group,{adultActivity:true,surcharge}):null;
    if(payment&&!payment.ok)return payment;
    const sharedCost=rateFee(actor?.id,price)+surcharge;
    if (!guaranteed && price && !payment.personal && (!Number.isFinite(eng.state.money) || eng.state.money < sharedCost))
      return fail('资金不足，需要 '+money(sharedCost)+' 游戏经费，没有扣款。');
    if(payment?.personal&&!payment.debit())return fail('个人余额不足，未扣款。');
    if(guaranteed&&guaranteedPay&&!guaranteedPay.apply())
      return fail(guaranteedPay.delta>0?'钱包已达上限，未扣精力或登记。':'余额不足，未扣精力或登记。');

    if (actor && window.N2?.spendEnergy) {
      window.N2.spendEnergy(actor.id, 5 * ids.length, '匿名者活动',{bodyActivity:'intimacy',intimacyPartners:group});
    }
    // Every participant counts each other participant once. A specific pair still shares one encounter.
    const occurrences=group.length-1;
    window.PrivateHistory?.recordMany?.(eng,group,{unprotected:risky||guaranteed,occurrences,perPeerOccurrences:1,activity:'anonymous'});
    const nextCounts = Object.create(null);
    Object.assign(nextCounts,counts(eng));
    for (const p of group){
      nextCounts[p.id]=Math.min(Number.MAX_SAFE_INTEGER,count(eng,p.id)+occurrences);
      if(nextCounts[p.id]>count(eng,p.id))recordKnownPartner(eng,p.id,group,nextCounts[p.id]);
    }
    eng.state.anonymousCounts = nextCounts;
    if(!guaranteed&&price&&!payment.personal){eng.state.money-=sharedCost;if(identity()&&window.N2.sharedWallet)eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+sharedCost;}
    if (risky || guaranteed) {
      const dueDay = eng.state.day + duration;
      const starts = guaranteed ? selected : accepted.filter(p => Math.random()*100 < personRisk(p,riskPercent(group.length)));
      if (starts.length) eng.state.anonymousPregnancies = [...pregnancies(eng),...starts.map(p=>({motherId:p.id,dueDay}))];
    }
    if(payment?.personal)payment.credit();
    window.A5AdultDesk?.noteAnonymous?.(true,false);
    const flirtReward=window.N2?.awardFlirtBonus?.(group,'匿名活动')||{total:0,msg:''};
    eng.saveGame();
    const paid=guaranteed?guaranteedPay.summary:payment?.personal?payment.summary:'已支付 '+money(sharedCost)+' 游戏经费';
    return {ok:true,venue:venueId,occurrences,reactions:feedback(group.length),flirtBonus:flirtReward.total,guaranteedDelta:guaranteed?guaranteedPay.delta:0,msg:(guaranteed?paid+'，已为 '+selected.length+' 位本人同意的参与者登记预产期。':
      paidSafe?'已安全付费登记 · '+paid+'，不会新增怀孕。':
      risky?'已登记 · '+paid+'。'+(accepted.length?'若有后续，仅在当事人个人页显示。':'当前组合不会产生孕期。'):
        '已安全登记，不会新增怀孕。')+(categoryCount?' 本次 '+categoryCount+' 项分类加收 '+money(surcharge)+'。':'')+`本场 ${group.length} 人，每位参与者计 +${occurrences} 次。`+flirtReward.msg};
  }

  function settle(eng) {
    if (!pregnancies(eng).some(p => p?.dueDay <= eng.state.day)) return 0;
    const people = window.FamilyLife.roster(eng,{includeOrdained:true}), kept = [], completed = new Set();
    const s = eng.state;
    for (const pending of pregnancies(eng)) {
      if (!pending?.motherId || !Number.isSafeInteger(pending.dueDay) || completed.has(pending.motherId)) continue;
      const mother = people.get(pending.motherId)?.[0];
      if (pending.dueDay > s.day || !mother) {
        kept.push(pending);
        continue;
      }
      if (mother.deceased || mother.dead) continue;
      completed.add(mother.id);
      const id = 'kid_' + (eng.uid++);
      const dob = window.FamilyLife.calendarAt(eng,pending.dueDay);
      const names = ['小满','豆豆','小禾','安安','柚子','小雨','念念','星星'];
      const child = {id,nickname:names[eng.uid%names.length],gender:Math.random()<.5?'f':'m',
        birthYear:dob.year,birthMonth:dob.month,birthDay:dob.day,age:0,lastAgedYear:s.year,fatherUnknown:true,
        anonymousOrigin:true,anonymousPregnancyDay:pending.dueDay-duration,biologicalToHusband:false,householdParentIds:[mother.id],householdParentLabels:[mother.name],
        custodianId:mother.id,custodianName:mother.name,gifted:false};
      (s.childLifeArchive ||= []).push({key:id,child,parents:[{id:mother.id,name:mother.name}],careIds:[],familyId:''});
      const family = home(eng,mother.id);
      if (family) {
        const futureSlots = Math.max(0,window.FamilyLife.reservedChildren(eng,family) - (family.children || []).length - 1);
        window.ChildCustody.attach(eng,family,{limit:Math.max(0,4-futureSlots)});
      }
      window.FamilyGrowth?.syncPerson?.(eng,mother);
      s.stats.births = (s.stats.births || 0) + 1;
    }
    eng.state.anonymousPregnancies = kept.filter(p => !completed.has(p.motherId));
    return completed.size;
  }

  // Only one partner having a history is eligible. The stored review tracks the
  // couple's own discovery, never who their anonymous contacts were.
  function settleExposure(eng,{rng=Math.random}={}) {
    if(!active(eng))return 0;
    const s=eng.state,week=Math.floor(s.day/7);
    const pairs=[
      ...(s.dating||[]).map(pair=>({pair,married:false})),
      ...(s.marriages||[]).filter(m=>m&&!eng.isMarriageArchived(m)).map(pair=>({pair,married:true}))
    ];
    const down=(x,amount,fallback)=>Math.max(0,Math.min(100,(Number.isFinite(x)?x:fallback)-amount));
    let changed=false,exposures=0;
    for(const {pair,married} of pairs){
      const a=pair?.male,b=pair?.female;
      if(!a?.id||!b?.id||a.id===b.id||a.age<18||b.age<18||a.deceased||b.deceased||a.dead||b.dead)continue;
      const nA=outsideCount(eng,a.id,b.id),nB=outsideCount(eng,b.id,a.id);
      const n=Math.max(nA,nB),source=nA>0?a:b;
      const policy=window.RelationshipDisclosure;
      const disclosed=(s.relationshipDisclosures||[]).some(r=>r.kind==='anonymous'&&r.pairId===pair.id&&r.actorId===source.id&&r.quantity>=n);
      if(disclosed)continue;
      if(n<3||(nA>0&&nB>0))continue;
      const key=JSON.stringify([a.id,b.id].sort());
      if(!s.anonymousExposure||typeof s.anonymousExposure!=='object'||Array.isArray(s.anonymousExposure))s.anonymousExposure={};
      const seen=s.anonymousExposure[key];
      if(seen?.week===week||(seen?.person===source.id&&seen.exposed>=n))continue;
      if(Number.isFinite(seen?.exposedDay)&&s.day-seen.exposedDay<14)continue;
      const memo=s.anonymousExposure[key]={...seen,week};
      changed=true;
      if(rng()>=Math.min(.48,.08+.045*(n-3)))continue;
      exposures++;
      Object.assign(memo,{person:source.id,exposed:n,exposedDay:s.day});
      const impact=Math.min(26,10+(n-3)*2);
      const custom=policy?.react(eng,pair,married,source===a?b:a,{kind:'anonymous',impact,rng});
      if(custom){
        const note=custom.noImpact?'一方得知伴侣的匿名经历，但并不介意，关系数值未改变。':
          custom.pending?'匿名经历曝光，夫妻等待处理来信。':custom.separated?'匿名经历曝光后，伴侣选择结束关系。':'匿名经历曝光后，两人对这段关系有分歧。';
        eng.addEventLog('匿名经历曝光',note,'crisis');
        continue;
      }
      pair.compatibility=down(pair.compatibility,Math.ceil(impact*.65),65);
      for(const p of [a,b])p.trust=down(p.trust,Math.ceil(impact*.55),60);
      if(married){
        pair.satisfaction=down(pair.satisfaction,impact,65);
        eng.ensureMarriagePatience(pair);
        for(const role of ['male','female'])pair.spousePatience[role]=down(pair.spousePatience[role],Math.ceil(impact*.6),65);
      }else pair.affection=down(pair.affection,impact,65);
      const remaining=married?pair.satisfaction:pair.affection;
      const odds=n>=5?Math.min(.44,.055+(n-5)*.025+(remaining<35?.18:remaining<60?.08:0)):0;
      const separated=remaining===0||odds>0&&rng()<odds;
      const discovery=`${a.name}与${b.name}因其中一人较多的匿名经历产生分歧。未披露任何匿名往来对象或场地。`;
      pair.lastEventNote=discovery;
      eng.addEventLog('匿名经历曝光',discovery,'crisis');
      if(separated){
        if(married&&window.MarriageReconciliation?.request(eng,pair,source===a?b:a,{kind:'anonymous'}))continue;
        if(married){
          const i=s.marriages.indexOf(pair);
          if(i>=0){
            s.marriages.splice(i,1);
            pair.anonymousBreakReason='匿名经历曝光后失去信任';
            eng.addEventLog('匿名经历导致离婚',`${a.name}与${b.name}因匿名经历曝光后无法重建信任，结束婚姻。`,'crisis');
            eng.handleDivorceReturn(pair);
          }
        }else eng.breakupDating(pair.id,'匿名经历曝光后失去信任',false);
      }else eng.emit('toast',{type:'warn',text:`${a.name}与${b.name}因匿名经历曝光，关系数值下降。`});
    }
    if(changed)eng.saveGame();
    return exposures;
  }

  const drafts=new WeakMap(), completedFriends=new WeakMap(), pickerFolds=new WeakMap();
  const scope=()=>identity()?.id??null;
  const ownData=(map,state)=>{const entry=map.get(state);return entry?.scope===scope()?entry.data:undefined;};
  const setOwnData=(map,state,data)=>map.set(state,{scope:scope(),data});
  function optionLabel(p,includeSandbox=true) {
    const gender=p.gender==='M'?'男':p.gender==='F'?'女':'性别未登记';
    return `${p.name}（${gender} · ${p.age} 岁）${includeSandbox&&p.anonymousSandboxFixture?' · 沙盒测试':''}`;
  }
  const visibleOutside=(eng,actor)=>window.HouseholdRelations.deskCases(eng).filter(c=>!actor||
    c.row.state!=='hidden'||actor.id===c.owner.id||actor.id===c.row.person.id);
  function picker(ui,eng,people,attr,actor=null) {
    const married=new Set((eng.state.marriages||[]).filter(m=>m&&!eng.isMarriageArchived(m)).flatMap(m=>[m.male?.id,m.female?.id]));
    const dating=new Set((eng.state.dating||[]).flatMap(r=>[r?.male?.id,r?.female?.id]));
    const outside=new Set(visibleOutside(eng,actor).map(c=>c.row.person.id));
    const groups={single:[],married:[],other:[]}, labels={single:'单身',married:'已婚',other:'其他关系'};
    for(const p of people){
      const group=married.has(p.id)?'married':dating.has(p.id)||outside.has(p.id)?'other':'single';
      const status=group==='married'?'已婚':dating.has(p.id)?'交往中':outside.has(p.id)?'第三者':p.marital==='离异'||p.marital==='丧偶'?'单身 · '+p.marital:'单身';
      const compact=p.name+' · '+(p.gender==='M'?'男':p.gender==='F'?'女':'')+' '+p.age+' 岁';
      const suffix=p.anonymousSandboxFixture?' · 测试':'';
      groups[group].push(`<option value="${ui.escapeAttr(p.id)}" data-person-status="${group}" data-person-gender="${p.gender==='F'||p.gender==='M'?p.gender:''}" data-person-query="${ui.escapeAttr(optionLabel(p)+' · '+status)}">${ui.escapeAttr(compact+suffix)}</option>`);
    }
    const opts=Object.entries(groups).filter(([,rows])=>rows.length).map(([key,rows])=>`<optgroup label="${labels[key]}">${rows.join('')}</optgroup>`).join('');
    return `<div class="anonymous-picker-shell${actor?' anonymous-fixed-lead':''}">
      <div class="anonymous-filter" role="group" aria-label="筛选参与者状态">
        ${[['all','全部'],['single','单身'],['married','已婚'],['other','其他关系']].map(([val,label])=>
          `<button type="button" class="btn-subtle anonymous-filter-chip" data-anonymous-filter="${val}" aria-pressed="${val==='all'}">${label}</button>`).join('')}
      </div>
      <label>搜索人物 <input type="search" data-anonymous-query placeholder="姓名、性别、年龄或关系状态" autocomplete="off"></label>
      <label>性别 <select data-anonymous-gender><option value="all">全部</option><option value="F">女</option><option value="M">男</option></select></label>
      <span class="item-desc" data-anonymous-match-count role="status">找到 ${people.length} 位人物</span>
      <div class="anonymous-picker-grid">${Array.from({length:maximum},(_,i)=>{
        if(i===0&&actor)return `<input ${attr} class="m3139-fixed-participant" type="hidden" value="${ui.escapeAttr(actor.id)}" hidden disabled>`;
        return `<label><span>${actor?'同伴 '+i:'参与者 '+(i+1)}${i>=minimum?'<small>可选</small>':''}</span><select ${attr} aria-label="参与者 ${i+1}"><option value="">${i<minimum?'请选择人物':'可留空'}</option>${opts}</select></label>`;
      }).join('')}</div>
      </div>`;
  }
  const picked=picks=>picks.map(p=>p.value).filter(Boolean);
  const searchValue=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  function withoutDuplicates(picks,ids){
    const used=new Set(ids);
    const shell=picks[0]?.closest('.anonymous-picker-shell');
    if(!shell)return;
    const filter=shell.dataset.filter||'all',gender=shell.querySelector('[data-anonymous-gender]')?.value||'all';
    const words=(shell.querySelector('[data-anonymous-query]')?.value||'').trim().split(/\s+/).map(searchValue).filter(Boolean);
    const source=picks.find(p=>p.options),fixed=picks.find(p=>!p.options)?.value;
    if(!source)return;
    const matches=new Set([...source.options].filter(opt=>opt.value&&opt.value!==fixed&&
      (filter==='all'||opt.dataset.personStatus===filter)&&(gender==='all'||opt.dataset.personGender===gender)&&words.every(word=>searchValue(opt.dataset.personQuery||opt.textContent).includes(word)))
      .map(opt=>opt.value));
    const count=shell.querySelector('[data-anonymous-match-count]');
    if(count)count.textContent=matches.size?'找到 '+matches.size+(fixed?' 位候选同伴':' 位人物'):'没有符合条件的人物。已选人物保留。';
    picks.forEach(p=>{
      for(const opt of (p.options||[])){
        const filtered=Boolean(opt.value&&opt.value!==p.value&&!matches.has(opt.value));
        opt.hidden=filtered;
        opt.disabled=filtered||opt.value!==p.value&&used.has(opt.value);
      }
      for(const group of p.querySelectorAll('optgroup'))group.hidden=[...group.children].every(opt=>opt.hidden);
    });
  }
  function bindPickerFilter(picks){
    const shell=picks[0]?.closest('.anonymous-picker-shell');
    if(!shell)return;
    const refresh=()=>withoutDuplicates(picks,picked(picks));
    shell.querySelector('[data-anonymous-query]')?.addEventListener('input',event=>{if(!event.isComposing)refresh();});
    shell.querySelector('[data-anonymous-query]')?.addEventListener('compositionend',refresh);
    shell.querySelector('[data-anonymous-gender]')?.addEventListener('change',refresh);
    shell.querySelectorAll('[data-anonymous-filter]').forEach(btn=>btn.addEventListener('click',()=>{
      shell.dataset.filter=btn.dataset.anonymousFilter;
      shell.querySelectorAll('[data-anonymous-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));
      refresh();
    }));
  }
  function sandboxPicker(ui,eng){
    if(!active(eng))return '';
    const people=candidates(eng);
    return people.length<minimum?'<p class="item-desc">现有人物不足两位，可先生成测试角色。</p>':
      `<details class="sb-section"><summary>指定现有人物（多选）</summary>
        <p class="item-desc">选择 2–5 位成年人。只预选，不改已有角色的意愿或关系。</p>
        ${picker(ui,eng,people,'data-anonymous-sandbox-person')}
        <p class="item-desc" id="anonymousSandboxCount" role="status">已选 0 位，至少选 2 位。</p>
        <button type="button" class="btn-subtle" id="anonymousSandboxUse" disabled>带入匿名者台账</button>
      </details>`;
  }
  function bindSandboxPicker(root,eng,go){
    const btn=root.querySelector('#anonymousSandboxUse');
    if(!btn)return;
    const picks=[...root.querySelectorAll('[data-anonymous-sandbox-person]')];
    const count=root.querySelector('#anonymousSandboxCount');
    bindPickerFilter(picks);
    function sync() {
      const ids=picked(picks);
      withoutDuplicates(picks,ids);
      btn.disabled=ids.length<minimum||new Set(ids).size!==ids.length;
      count.textContent=`已选 ${ids.length} / ${maximum} 位${ids.length<minimum?'，至少选 2 位。':'。'}`;
      return ids;
    }
    picks.forEach(p=>p.addEventListener('change',sync));
    btn.addEventListener('click',()=>{
      const ids=sync();
      if(btn.disabled)return;
      const eligible=new Set(candidates(eng).map(p=>p.id));
      if(ids.some(id=>!eligible.has(id))){
        count.textContent='有角色已不符合条件，请重新选择。';
        return;
      }
      go(ids);
    });
  }
  function participantSummary(ui,eng,p,external,actor=null) {
    const t=ui.resolveLinkedProfile(p.id,actor?.id??p.id);
    const status=home(eng,p.id)?'已婚':t?.openOpts?.isDating?'交往中':
      ['离异','丧偶'].includes(p.marital)?p.marital:'单身';
    const rel=external?external.row.state==='hidden'?'第三者 · 未曝光':'第三者':'';
    const pregnant=(!actor||actor.id===p.id)&&p.gender==='F'&&(window.FamilyLife.pregnancyInfo(eng,p)||
      (window.HouseholdRelations.pregnanciesForPerson(eng,p.id)||[]).some(r=>r.motherId===p.id));
    return [status,rel,pregnant?'怀孕中':'',p.anonymousSandboxFixture?'沙盒测试':''].filter(Boolean).join(' · ');
  }
  function participantCard(ui,eng,p,external,actor=null) {
    const description=participantSummary(ui,eng,p,external,actor);
    const name=ui.escapeAttr(p.name),isLead=actor?.id===p.id;
    return `<article class="anonymous-person-card${isLead?' m3139-current-participant':''}">
      <button type="button" class="anonymous-card-info" data-anonymous-profile="${ui.escapeAttr(p.id)}" aria-label="${ui.escapeAttr('查看 '+p.name+' 的资料')}">
        <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true})}</span>
        <span class="relationship-identity"><strong>${name}</strong>${isLead?'<span class="county-tag m3139-current-label">当前主角</span>':''}<span class="item-desc">${p.age} 岁 · ${ui.escapeAttr(description)}</span></span>
      </button>
      ${actor?'':`<button type="button" class="btn-subtle anonymous-choose-person" data-anonymous-lead="${ui.escapeAttr(p.id)}"
        aria-label="${ui.escapeAttr('以 '+p.name+' 为主角')}" aria-pressed="false">${p.gender==='F'?'选她':p.gender==='M'?'选他':'选此人'}</button>`}
    </article>`;
  }

  function chooseTogether(ui,eng,id){
    const actor=identity(),fail=msg=>({ok:false,msg});
    if(!actor||actor.id===id)return fail('请先选择两位不同的成年角色。');
    const ids=[actor.id,id];
    if(!compatibleGroup(eng,ids))return fail(registeredReason);
    const live=roster(eng),peer=live.get(id)||[],self=live.get(actor.id)||[];
    const theirRules=anonRules(eng,id,peer),ownRules=anonRules(eng,actor.id,self);
    if(!theirRules.willing||!theirRules.modes.length)return fail('对方谢绝了匿名者邀请。本次未预约、未扣费。');
    if(!ownRules.willing||!ownRules.modes.length)return fail('你当前关闭了匿名者活动意愿，本次未预约。');
    if(!ownRules.modes.some(mode=>theirRules.modes.includes(mode)))return fail('双方没有共同接受的匿名活动类型，本次未预约。');
    const eligible=new Set(candidates(eng).map(person=>person.id));
    if(!ids.every(key=>eligible.has(key)))return fail('当前对象无法参加匿名者活动，本次未预约。');
    if(window.FamilyLife.related(eng,...ids))return fail('亲属不能参加同一场匿名者活动。');
    ui.anonymousTogetherSelection={state:eng.state,actorId:actor.id,ids};
    ui.closeModal();
    ui.manageSubTab='anonymous';
    ui.setTab('manage');
    const target=document.querySelector('#pane-manage #anonymousEnrollment');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'start'});
    return {ok:true};
  }

  function render(ui,pane,tabs) {
    const eng = window.GameEngine, escape = s => ui.escapeAttr(String(s));
    const actor=identity(),live=registeredPairs(eng);
    const people=candidates(eng).filter(p=>!actor||p.id===actor.id||!live.has(relationshipKey(actor.id,p.id)));
    const cases=new Map();
    const currentFold=ownData(pickerFolds,eng.state);
    for(const row of visibleOutside(eng,actor))
      if(!cases.has(row.row.person.id))cases.set(row.row.person.id,row);
    const myRules=actor?anonRules(eng,actor.id):null;
    const anonKpis=active(eng)?`<div class="a5-ledger-kpis" aria-label="匿名者台账概览">
      <div><span>可用候选</span><strong>${Math.max(0,people.length-(actor?1:0))} 位</strong></div>
      <div><span>${actor?'本人已登记':'单桌人数'}</span><strong>${actor?count(eng,actor.id)+' 次':minimum+'–'+maximum+' 人'}</strong></div>
      <div><span>${actor?'意愿 / 上限':'免费档位'}</span><strong>${actor?myRules.willing+'% · '+myRules.cap+'人':'安全交流'}</strong></div>
    </div>`:'';
    pane.innerHTML = `${tabs}<section class="county-card anonymous-desk m342-anonymous-desk" aria-label="匿名者台账">
      <header class="m342-ledger-head"><div class="county-title"><h2 class="section-heading">匿名者台账</h2>
        ${actor?`<span class="county-tag">${escape(actor.name)} · 当前身份</span>`:''}</div>
        ${actor&&active(eng)?`<p class="item-desc" id="anonymousPersonalCount">本人已登记 ${count(eng,actor.id)} 次</p>`:''}</header>
      ${anonKpis}
      ${window.A5AdultDesk?.safeTableOn?.()?'<p class="item-desc">当前是只交流桌：只接受安全交流档，有人拒绝则全桌停止。</p>':''}
      ${!active(eng)?'<p class="item-desc">请在县城来信开启成人关系与家庭剧情。</p>':!people.length?
      '<p class="item-desc">当前没有可选择的成年角色。</p>':actor&&!people.some(p=>p.id===actor.id)?
      '<p class="item-desc">当前身份不能参加成人匿名交流。请切换到符合条件且愿意的成年角色。</p>':`<p class="item-desc">选择 2–5 位彼此没有在册关系的成年人。完成后每人按同场其他参与者人数计次，不计自己；例如 4 人场每人记 3 次。台账只显示本人累计次数。</p>
      <nav class="anonymous-local-nav" aria-label="匿名者台账分区">
        <button type="button" class="btn-subtle" data-anonymous-jump="anonymousParticipants">① 选人物 <span id="anonymousPickerCount">0/5</span></button>
        <button type="button" class="btn-subtle" data-anonymous-jump="anonymousVenueSection">② 场景互动</button>
        <button type="button" class="btn-subtle" data-anonymous-jump="anonymousEnrollment">③ 交流登记</button>
      </nav>
      <section id="anonymousParticipants" class="anonymous-desk-part" tabindex="-1" aria-label="选择参与者">
      <h3>参与者</h3>
      <div id="anonymousSelected" class="anonymous-selected-grid" aria-label="已选人物"></div>
      <details class="m3141-picker-fold" id="anonymousPickerFold" ${currentFold===false?'':'open'}>
        <summary><strong>${actor?'选择同伴':'选择参与者'}</strong><small id="anonymousPickerFoldCount"></small></summary>
      ${picker(ui,eng,people,'data-anonymous-person',actor)}
      <div class="a5g-quick" style="margin:6px 0">
        <button type="button" class="btn-subtle" data-anon-quick-size="2">快组 2 人</button>
        <button type="button" class="btn-subtle" data-anon-quick-size="3">快组 3 人</button>
        <button type="button" class="btn-subtle" data-anon-quick-size="5">快组 5 人</button>
        <button type="button" class="btn-subtle" id="anonymousQuickClear">清空已选</button>
      </div>
      <div class="m3139-anonymous-match">
        <label>匹配人数 <select id="anonymousAutoSize">${Array.from({length:maximum-minimum+1},(_,i)=>`<option value="${i+minimum}">${i+minimum} 人</option>`).join('')}</select></label>
        <button class="btn-subtle" type="button" id="anonymousAutoMatch">自动匹配</button>
      </div>
      <p class="item-desc" id="anonymousAutoFeedback" role="status"></p>
      </details></section>
      ${window.AnonymousVenues.markup(ui,eng)}
      <section id="anonymousEnrollment" class="anonymous-desk-part" tabindex="-1" aria-label="交流登记">
      <h3>交流登记</h3>
      <p class="item-desc" id="m3142AnonymousGroup" aria-live="polite"></p>
      <p class="item-desc" id="m3151AnonModes" role="status"></p>
      ${actor?`<p class="item-desc" id="anonymousPersonalWallet">当前身份：${escape(actor.name)} · ${window.N2.walletLabel(actor.id)} <span id="anonymousPersonalBalance">${money(window.N2.profile(actor.id).balance)}</span>。${window.N2.sharedWallet?'付费从共用钱包结算，只扣一次。':actor.gender==='F'?'付费交流须有余额充足的成年男参与者支付。':'付费从本人钱包扣除，符合条件的女参与者在完成后到账。'}</p>`:''}
      <div id="m398AnonymousTypes"></div>
      <label style="display:flex;align-items:flex-start;gap:.4em"><input type="checkbox" id="anonymousWilling">确认每位成年角色都明确自愿，没有任何人受到压力。</label>
      <div class="county-choices"><button type="button" class="btn-subtle" data-anonymous-mode="safe" disabled>安全交流 · 免费</button>
      <button type="button" class="btn-subtle" data-anonymous-mode="paid_safe" disabled>付费安全交流 · ${money(fee)}</button>
      <button type="button" class="btn-subtle" data-anonymous-mode="risk" disabled>付费冒险交流 · ${money(fee)}</button></div>
      <p class="item-desc" id="m3104AnonymousFee" aria-live="polite"></p>
      <p class="item-desc m342-anonymous-feedback" id="anonymousFeedback" role="status"></p>
      <p class="item-desc" id="anonymousOdds" aria-live="polite">冒险交流：2 人 25%、3 人 35%、4 人 45%、5 人 55%。</p>
      <ul id="anonymousReplies" class="item-desc" aria-label="各人怀孕意愿"></ul>
      <details class="county-plan" id="anonymousGuaranteedPlan">
        <summary>指定怀孕</summary>
        <p class="item-desc">符合条件时为 100%。每位 ${money(selectedTotal(actor,1))}。</p>
        <p class="item-desc">仅可勾选本人已同意的参与者，可选多位。${actor?'每位勾选对象的结算按当前主角的职业与秘密计算。':'红娘模式：使用公账支付。'}</p>
        <div id="anonymousMothers"></div>
        <button type="button" class="btn-subtle" data-anonymous-mode="guaranteed" disabled>确认登记</button>
        <p class="item-desc" id="anonymousTotal" aria-live="polite"></p>
      </details>
      <details class="county-plan m342-detail"><summary>规则与记录说明</summary><p class="item-desc">安全交流不会怀孕。性别不限；有符合生育年龄的男方时，只有符合条件且明确同意的女方才会独立判定。可在个人页「私密档案」查看本人意愿。父亲始终为未知。生育年龄：${window.FamilyLife.birthAgeLabel}。</p></details></section>`}
      <section class="county-plan" id="anonymousReactions" aria-labelledby="anonymousReactionTitle" hidden></section>
      <section class="county-plan" id="anonymousCompletedFriends" aria-labelledby="anonymousCompletedFriendsTitle" hidden></section></section>`;
    pane.querySelectorAll('[data-msub]').forEach(btn=>btn.addEventListener('click',()=>{ui.manageSubTab=btn.dataset.msub;ui.renderManage();}));
    const willing = pane.querySelector('#anonymousWilling');
    if (!willing) return;
    const picks = [...pane.querySelectorAll('[data-anonymous-person]')];
    const buttons = [...pane.querySelectorAll('[data-anonymous-mode]')];
    bindPickerFilter(picks);
    const pickerFold=pane.querySelector('#anonymousPickerFold'),foldCount=pane.querySelector('#anonymousPickerFoldCount');
    pickerFold?.addEventListener('toggle',()=>{
      if(pickerFold.isConnected&&(actor?.id??null)===scope())setOwnData(pickerFolds,eng.state,pickerFold.open);
    });
    const pickerCount=pane.querySelector('#anonymousPickerCount');
    pane.querySelectorAll('[data-anonymous-jump]').forEach(btn=>btn.addEventListener('click',()=>{
      const target=pane.querySelector('#'+btn.dataset.anonymousJump);
      if(!target)return;
      if(target.matches('details'))target.open=true;
      (target.matches('details')?target.querySelector('summary'):target)?.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    }));
    const byId = new Map(people.map(p=>[p.id,p]));
    const holder=pane.querySelector('#anonymousMothers'), replies=pane.querySelector('#anonymousReplies');
    const cards=pane.querySelector('#anonymousSelected');
    const odds=pane.querySelector('#anonymousOdds'), total=pane.querySelector('#anonymousTotal');
    const scale='2 人 25%、3 人 35%、4 人 45%、5 人 55%。';
    const selected = () => picked(picks);
    const chosen = () => [...holder.querySelectorAll('input:checked')].map(el=>el.value);
    function sync(rebuild=false){
      const ids=selected();
      pickerCount.textContent=ids.length+'/'+maximum;
      if(foldCount)foldCount.textContent=actor?'已选 '+Math.max(0,ids.length-1)+' / '+(maximum-1)+' 位同伴':'已选 '+ids.length+' / '+maximum+' 位';
      const eligiblePair=compatibleGroup(eng,ids);
      const rules=ids.length>=minimum?groupConditions(eng,ids):{modes:[],reason:''};
      const valid=ids.length>=minimum&&new Set(ids).size===ids.length&&eligiblePair&&!rules.reason;
      const mothers=valid?possibleMothers(eng,ids.map(id=>byId.get(id))):[];
      const allowed=mothers.filter(p=>consented(eng,p));
      if(rebuild){
        const chooser=pane.querySelector('#m398AnonymousTypes');const people=ids.map(id=>byId.get(id));
        if(chooser){
          chooser.innerHTML=valid?window.M386ExperienceDetails?.activityMarkup(eng,people)||'':'';
          window.M386ExperienceDetails?.bindActivity(chooser,()=>{willing.checked=false;sync();});
        }
        const card=id=>participantCard(ui,eng,byId.get(id),cases.get(id),actor);
        const companionIds=actor?ids.filter(id=>id!==actor.id):ids;
        cards.innerHTML=(actor&&ids.includes(actor.id)?card(actor.id):'')+(companionIds.length?
          '<div class="m3141-companion-cards">'+companionIds.map(card).join('')+'</div>':!actor?'<p class="item-desc">还没选人。选中后会显示头像和状态。</p>':'');
        venue?.refresh(eligiblePair?ids.map(id=>byId.get(id)):actor&&byId.has(actor.id)?[byId.get(actor.id)]:[]);
        holder.innerHTML=allowed.length?allowed.map(p=>`<label style="display:flex;gap:.4em;align-items:flex-start"><input type="checkbox" value="${escape(p.id)}"> ${escape(p.name)}</label>`).join(''):'<p class="item-desc">暂无符合条件且明确同意的参与者。</p>';
        replies.innerHTML=mothers.map(p=>{
          const vote=allowed.includes(p)?'本人同意':preference(p)===null?'尚未答复':'本人不同意';
          return `<li>${escape(p.name)}：${vote}</li>`;
        }).join('');
      }
      odds.textContent=!valid?'冒险交流：'+scale:allowed.length?`本次 ${ids.length} 人，明确同意的 ${allowed.length} 位女性：${allowed.map(p=>p.name+' '+personRisk(p,riskPercent(ids.length))+'%').join('、')}。`:
        '当前无人符合条件并明确同意，怀孕概率为 0%，建议选择免费安全交流。';
      const n=chosen().length;
      total.textContent=n?`已选 ${n} 位，结算 ${actor&&actor.gender==='F'?'+':'-'}${money(selectedTotal(actor,n))}（${actor?window.N2.walletLabel(actor.id):'红娘公账'}）。`:'任选已同意的人，勾选后显示合计。';
      const team=ids.map(id=>byId.get(id)).filter(Boolean);
      const groupNote=pane.querySelector('#m3142AnonymousGroup');
      groupNote.textContent=!eligiblePair?registeredReason:team.length?'本次参与：'+team.map(p=>p.name).join('、'):'请先选择参与者。';

      const modeInfo=pane.querySelector('#m3151AnonModes');
      if(modeInfo)modeInfo.textContent=rules.reason||(valid?'本组可选：'+rules.modes.map(key=>modeLabels[key]).join('、')+'。仍需当次确认。':'');
      const categoryCount=window.M386ExperienceDetails?.billableActivity(eng,team,pane).length??0;
      const surcharge=categoryCount*categoryFee;
      const preview=actor&&!window.N2.sharedWallet&&team.length>1?preparePersonalPayment(eng,actor,team,fee,team,{adultActivity:true,surcharge}):null;
      const feePreview=preview?.cost??rateFee(actor?.id,fee)+surcharge;
      const costHint=pane.querySelector('#m3104AnonymousFee');
      if(costHint)costHint.textContent=categoryCount?'付费分类 '+categoryCount+' 项 × '+money(categoryFee)+' = '+money(surcharge)+'，已含在按钮金额里。免费交流不收。':
        '付费交流每选一项分类加 '+money(categoryFee)+'；免费交流不加价。';
      buttons.forEach(btn=>{if(['risk','paid_safe'].includes(btn.dataset.anonymousMode))btn.textContent=(btn.dataset.anonymousMode==='risk'?'付费冒险交流 · ':'付费安全交流 · ')+money(feePreview);btn.disabled=!willing.checked||!valid||!rules.modes.includes(btn.dataset.anonymousMode)||(btn.dataset.anonymousMode==='guaranteed'&&!n);});
      withoutDuplicates(picks,ids);
    }
    function openProfile(id){
      const p=byId.get(id);
      if(!p||(actor?.id??null)!==scope())return;
      const restore=()=>{
        ui.closeModal();
        [...pane.querySelectorAll('[data-anonymous-profile]')].find(el=>el.dataset.anonymousProfile===p.id)?.focus({preventScroll:true});
      };
      // Other participants are candidates, not playable profiles with private records.
      if(actor&&p.id!==actor.id){
        ui.openModal(`<section id="anonymousPublicProfile"><h2 class="section-heading" tabindex="-1">${escape(p.name)}</h2>
          <div class="relationship-person"><span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true})}</span>
          <span class="relationship-identity">${escape(optionLabel(p))} · ${escape(participantSummary(ui,eng,p,cases.get(p.id),actor))}</span></div>
          ${p.job?`<p class="item-desc">职业：${escape(p.job)}</p>`:''}
          <button type="button" class="btn-primary" id="anonymousPublicBack">返回匿名者台账</button></section>`);
        const root=document.getElementById('anonymousPublicProfile');
        root?.querySelector('h2')?.focus({preventScroll:true});
        root?.querySelector('#anonymousPublicBack')?.addEventListener('click',restore);
        return;
      }
      const t=ui.resolveLinkedProfile(p.id,p.id);
      ui.openCharacterProfileModal(t?.person||p,{...t?.openOpts,privateFamilyViewer:p.id,fromAnonymous:true,
        profileBackLabel:'返回匿名者台账',onProfileBack:restore});
    }
    cards.addEventListener('click',event=>{
      const button=event.target.closest('[data-anonymous-profile]');
      if(button){openProfile(button.dataset.anonymousProfile);return;}
      const lead=event.target.closest('[data-anonymous-lead]');
      if(lead)venue?.chooseActor(lead.dataset.anonymousLead,{scroll:true});
    });
    const venue=window.AnonymousVenues.bind(ui,pane,eng,openProfile,actor?.id);
    for (const el of picks) el.addEventListener('change',()=>{
      willing.checked=false;setOwnData(drafts,eng.state,picks.map(p=>p.value));sync(true);
    });
    pane.querySelector('#anonymousAutoMatch')?.addEventListener('click',()=>{
      const size=Number(pane.querySelector('#anonymousAutoSize').value);
      const ids=selected();
      const pool=[...new Set(picks.flatMap(el=>[...(el.options||[])].filter(o=>o.value&&!o.hidden&&!o.disabled).map(o=>o.value)))].filter(id=>byId.has(id));
      const status=pane.querySelector('#anonymousAutoFeedback');
      const out=recommend(eng,pool,ids,size);
      if(!out){
        status.textContent=ids.length>size?'当前已选人数超过目标。请减少已选人数，或提高匹配人数。':
          '找不到符合筛选、人数与类型偏好的一组人。原有选择未改动。';
        return;
      }
      let index=ids.length;
      for(const el of picks)if(!el.value&&index<out.length)el.value=out[index++];
      willing.checked=false;
      setOwnData(drafts,eng.state,picks.map(p=>p.value));sync(true);
      status.textContent='已选 '+out.length+' 位候选。请另行确认每位人物的意愿。';
    });
    pane.querySelector('#anonymousQuickClear')?.addEventListener('click',()=>{
      for(const el of picks)if(!el.disabled)el.value='';
      willing.checked=false;
      setOwnData(drafts,eng.state,picks.map(p=>p.value));sync(true);
      const st=pane.querySelector('#anonymousAutoFeedback');if(st)st.textContent='已清空所选同伴。';
    });
    pane.querySelectorAll('[data-anon-quick-size]').forEach(btn=>btn.addEventListener('click',()=>{
      const size=Number(btn.dataset.anonQuickSize);
      const sizeSel=pane.querySelector('#anonymousAutoSize');if(sizeSel)sizeSel.value=String(size);
      for(const el of picks)if(!el.disabled)el.value='';
      const ids=selected();
      const pool=[...new Set(picks.flatMap(el=>[...(el.options||[])].filter(o=>o.value&&!o.hidden&&!o.disabled).map(o=>o.value)))].filter(id=>byId.has(id));
      const status=pane.querySelector('#anonymousAutoFeedback');
      const out=recommend(eng,pool,ids,size);
      if(!out){
        status.textContent='当前凑不齐 '+size+' 位符合条件的参与者，可试试更少人数或调整筛选。';
        setOwnData(drafts,eng.state,picks.map(p=>p.value));sync(true);
        return;
      }
      let index=ids.length;
      for(const el of picks)if(!el.value&&index<out.length)el.value=out[index++];
      willing.checked=false;
      setOwnData(drafts,eng.state,picks.map(p=>p.value));sync(true);
      status.textContent='已快速凑齐 '+out.length+' 人桌。请另行确认每位人物的意愿。';
    }));
    willing.addEventListener('change',()=>sync());
    holder.addEventListener('change',()=>sync());
    function drawCompletedFriends(){
      const box=pane.querySelector('#anonymousCompletedFriends'),data=ownData(completedFriends,eng.state);
      if(!box||!data||!active(eng)||(!data.options.length&&!data.notice))return;
      const venues=window.AnonymousVenues;
      box.hidden=false;
      box.innerHTML=`<h3 id="anonymousCompletedFriendsTitle">添加本场认识的朋友</h3>
        <p class="item-desc">可直接添加好友，不要求契合度或匿名好感。</p>
        <div class="county-choices">${data.options.map((o,i)=>`<button type="button" class="btn-subtle" data-anonymous-completed-friend="${i}">
          添加朋友：${escape(o.names.join('、'))}（契合 ${o.fit}）</button>`).join('')}</div>
        <p role="status" class="item-desc" id="anonymousFriendResult">${escape(data.notice)}</p>`;
      box.querySelectorAll('[data-anonymous-completed-friend]').forEach(btn=>btn.addEventListener('click',()=>{
        const i=Number(btn.dataset.anonymousCompletedFriend),pick=data.options[i];
        if(ownData(completedFriends,eng.state)!==data||!pick||!active(eng))return;
        const still=venues.completedFriendCandidates(eng,pick.ids).length>0;
        const out=still?venues.inviteFriend(eng,pick.ids):{ok:false,msg:'有一方当前无法添加，或两人已经是朋友。'};
        data.options.splice(i,1);data.notice=out.msg;
        ui.renderAll();
        pane.querySelector('#anonymousFriendResult')?.setAttribute('tabindex','-1');
        pane.querySelector('#anonymousFriendResult')?.focus({preventScroll:true});
      }));
    }
    function drawReactions(){
      const data=ownData(completedFriends,eng.state),box=pane.querySelector('#anonymousReactions');
      if(!box||!data)return null;
      box.innerHTML=`<h3 id="anonymousReactionTitle">本次交流反馈</h3><p class="item-desc">按登记时的参与者顺序显示。反馈只在这里显示，不保存，也不改变关系。</p><ol>${data.reactions.map(r=>`<li><strong>${escape(r.mood)}</strong>：${escape(r.text)}</li>`).join('')}</ol>`;
      box.hidden=false;box.tabIndex=-1;
      return box;
    }
    drawCompletedFriends();
    drawReactions();
    buttons.forEach(btn=>btn.addEventListener('click',()=>{
      const ids=selected(), targetId=venue?.chosenTarget();
      const run=()=>begin(eng,ids,btn.dataset.anonymousMode,{confirmedWilling:willing.checked,motherIds:chosen(),venueId:venue?.selectedVenue()});
      const out=window.M386ExperienceDetails.withActivity(eng,ids.map(id=>byId.get(id)),pane,run);
      if(out.ok){
        const options=window.AnonymousVenues.completedFriendCandidates(eng,ids,targetId).filter(o=>!actor||o.ids.includes(actor.id));
        setOwnData(completedFriends,eng.state,{options,notice:'',reactions:out.reactions});
        drafts.delete(eng.state);willing.checked=false;picks.forEach(el=>{el.value='';});ui.renderAll();
      }
      const status = document.querySelector('#anonymousFeedback');
      if(status) status.textContent=out.msg+(out.ok?' · 场地：'+window.AnonymousVenues.get(out.venue).name:'');
      if(out.ok){
        const box=pane.querySelector('#anonymousReactions');
        if(box){
          box.focus({preventScroll:true});
          box.scrollIntoView({block:'nearest'});
        }
      }else{
        sync();
        status?.scrollIntoView({block:'nearest'});
      }
    }));
    const fromSandbox=ui.anonymousSandboxSelection,quick=ui.anonymousTogetherSelection;
    const fromTogether=quick?.state===eng.state&&quick.actorId===actor?.id?quick.ids:null;
    const preset=fromTogether||fromSandbox||ownData(drafts,eng.state);
    ui.anonymousSandboxSelection=null;
    ui.anonymousTogetherSelection=null;
    if(actor){
      picks[0].value=actor.id;
      if(Array.isArray(preset))preset.filter(id=>id!==actor.id&&byId.has(id)).slice(0,picks.length-1)
        .forEach((id,i)=>{picks[i+1].value=id;});
    }else if(Array.isArray(preset)){
      preset.slice(0,picks.length).forEach((id,i)=>{if(byId.has(id))picks[i].value=id;});
    }
    if(fromSandbox&&selected().length>=minimum){
      const status=pane.querySelector('#anonymousFeedback');
      if(status)status.textContent='已从沙盒预选角色，请先确认本次交流，再选择登记方式。';
    }
    setOwnData(drafts,eng.state,picks.map(p=>p.value));
    sync(true);
  }

  window.AnonymousLedger = {rateFee,preparePersonalPayment,activeForMother,begin,candidates,anonRules,preferenceMarkup,applyPreferences,registered,compatibleGroup,sandboxPair,sandboxPicker,bindSandboxPicker,chooseTogether,riskPercent,preference,setPreference,askFee,paidConsentEnabled,setPaidConsent,askPregnancy,recordOwnPregnancyConsent,replyText,countForPerson:count,outsideCount,settle,settleExposure,render};
})();
