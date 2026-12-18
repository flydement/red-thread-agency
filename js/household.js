'use strict';

/* Adult, opt-in family story state. A household card is not a change in legal marital status. */
(function () {
  const LIMIT=3;
  const cap=(v,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v));
  const isAdult=p=>Boolean(p&&Number.isFinite(p.age)&&p.age>=18);
  const roles=new Set(['male','female']);
  const states={hidden:'未公开',discovered:'已发现 · 待协商',open:'三方自愿开放',pressured:'迫于压力维持 · 非自愿'};
  const list=m=>Array.isArray(m?.outsideRelations)?m.outsideRelations:[];
  const adults=eng=>window.CountyChronicle.data(eng.state).adults===true;
  const valid=(eng,m)=>Boolean(m && !eng.isMarriageArchived(m) && isAdult(m.male)&&isAdult(m.female)&&m.male.id!==m.female.id);
  const partnerKey=role=>role==='male'?'female':'male';
  const getMarriage=(eng,id)=>(eng.state.marriages||[]).find(m=>m?.id===id);
  const canSee=caseRow=>caseRow?.state!=='hidden'&&Boolean(states[caseRow?.state]);
  const canOpen=(m,row)=>Boolean(!m.forced&&row.consent?.lead===true&&row.consent?.partner===true&&row.consent?.third===true);

  function getVisible(eng,m) {
    if(!adults(eng)||!valid(eng,m))return [];
    return list(m).filter(row=>row?.id&&roles.has(row.lead)&&isAdult(row.person)&&canSee(row)).slice(0,LIMIT);
  }
  function getAlerts(eng) {
    if(!adults(eng))return [];
    return (eng.state.marriages||[]).flatMap(m=>getVisible(eng,m)
      .filter(row=>row.state==='discovered'||(row.state==='pressured'&&eng.state.day>=(row.reviewOn||Infinity)))
      .map(row=>({marriage:m,row})));
  }

  function registerOutside(eng,m,lead,gender,mode,rng=Math.random) {
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!['M','F'].includes(gender))return {ok:false,msg:'需要有效的成年夫妻，且已开启成人剧情。'};
    if(list(m).length>=LIMIT)return {ok:false,msg:'这户已有 3 段在场第三方关系，须先结束一段。'};
    const key=partnerKey(lead);
    const person=eng.generateRandomCharacter('park',{forceRandom:true,gender});
    person.age=Math.max(person.age||0,22);
    person.status='household_other';
    person.orientation=person.gender===m[lead].gender?'same_sex':'hetero';
    // When the generator picked a youth template, rebuild the current adult visual.
    if(person.look?.templateId?.includes('_teen_')){
      person.look=null;
      window.PortraitEngine.resolveLook(person);
    }
    const trustOf=p=>Number.isFinite(p.trust)?p.trust:58;
    const willingness={
      lead:true,
      partner:!m.forced&&rng()<cap(.16+(trustOf(m[key])-55)*.006+((m.satisfaction||55)-55)*.005,.07,.56),
      third:rng()<.78
    };
    if(mode==='all') Object.assign(willingness,{partner:true,third:true});
    if(mode==='partner_no') Object.assign(willingness,{partner:false,third:true});
    if(mode==='third_no') Object.assign(willingness,{partner:true,third:false});
    const row={id:'outside_'+(eng.uid++),lead,person,state:'hidden',consent:willingness,startDay:eng.state.day,decisions:[]};
    m.outsideRelations=[...list(m),row];
    m.outsideNextDay=eng.state.day+7;
    return {ok:true,msg:'已加入一段尚未曝光的测试关系。',row};
  }

  function reveal(eng,m,row) {
    if(!adults(eng)||!valid(eng,m)||row?.state!=='hidden'||!list(m).includes(row)||!isAdult(row.person))return {ok:false,msg:'目前没有可曝光的关系。'};
    row.state='discovered';row.revealedOn=eng.state.day;
    m.satisfaction=cap((m.satisfaction||0)-8);
    m.compatibility=cap((m.compatibility||0)-5,5);
    return {ok:true,msg:'新出现一件待协商的家庭关系，可到「县城来信」或家庭面板处理。'};
  }

  function release(eng,row,reason) {
    const person=row?.person;
    if(!isAdult(person)||!person.id)return;
    const members=eng.state.members||[];
    if(members.some(c=>c?.id===person.id))return;
    const ch={...person,status:'single',source:reason};
    members.push(ch);
  }
  function careAfterLeaving(m,row) {
    if(m.familyChildPlan?.outsideId===row.id) delete m.familyChildPlan;
    for(const child of m.children||[]){
      if(!Array.isArray(child?.householdCareIds)||!child.householdCareIds.includes(row.person.id)) continue;
      child.householdCareIds=child.householdCareIds.filter(id=>id!==row.person.id);
      child.householdCareStatus='成年人离开同住，照护待重新协商';
    }
  }

  function endMarriage(eng,m) {
    const rows=list(m);
    for(const row of rows) {
      careAfterLeaving(m,row);
      release(eng,row,'原关系已结束，独立登记');
    }
    if((m.children||[]).some(child=>child?.householdOrigin)) {
      (m.countyRelationship ||= {}).carePlan='原家庭结构已改变；先维持孩子日常，再重新协商照护。';
    }
    m.outsideRelations=[];
    clearPressure(m);
  }

  function consequences(eng,m,row,act) {
    const old=Number(m.satisfaction)||0, co=Number(m.compatibility)||0;
    const partner=m[partnerKey(row.lead)], before=Number(partner.trust)||0;
    if(act==='open'){
      row.state='open';
      row.reviewOn=null;
      m.satisfaction=cap(old+4);m.compatibility=cap(co+3,5);
      partner.trust=cap(before+3);
    }else if(act==='pressure'){
      row.state='pressured';row.reviewOn=eng.state.day+7;
      m.satisfaction=cap(old-12);m.compatibility=cap(co-8,5);
      partner.trust=cap(before-15);
      partner.countyHouseholdPressure=true;
    }else{
      m.satisfaction=cap(old+4);m.compatibility=cap(co+2,5);
      partner.trust=cap(before+3);
    }
    delete m.countyHouseholdIgnored;
  }
  function clearPressure(m) {
    for(const role of roles){
      if(m[role] && !list(m).some(r=>r?.state==='pressured'&&partnerKey(r.lead)===role)) delete m[role].countyHouseholdPressure;
    }
  }

  function resolve(eng,mid,rid,act) {
    const m=getMarriage(eng,mid);
    const row=getVisible(eng,m).find(x=>x.id===rid);
    if(!row)return {ok:false,msg:'这段关系尚未公开、已结束，或成人剧情已关闭。'};
    if(act==='divorce'){
      const res=eng.adviseDivorce(m.id);
      return res.ok?{...res,msg:'夫妻已离异并回到牵线池；第三方也不再占用这户家庭。'}:res;
    }
    if(act==='open'){
      if(row.state!=='discovered' || !canOpen(m,row))return {ok:false,msg:'只有三人都明确愿意，才能登记为自愿开放关系。'};
      consequences(eng,m,row,'open');
    }else if(act==='pressure'){
      if(row.state!=='discovered'||row.consent?.third!==true||canOpen(m,row))return {ok:false,msg:'这个情形不能选择维持在压力下的同住。'};
      consequences(eng,m,row,'pressure');
    }else if(act==='end'){
      m.outsideRelations=list(m).filter(x=>x!==row);
      careAfterLeaving(m,row);
      release(eng,row,'家庭关系已结束，独立登记');
      consequences(eng,m,row,'end');
    }else return {ok:false,msg:'没有这个处理选项。'};
    clearPressure(m);
    (row.decisions ||= []).push({day:eng.state.day,act});
    eng.saveGame();
    const msg={
      open:'第三方已与夫妻并排显示；这是三方自愿的开放安排，不改变法定夫妻记录。',
      pressure:'第三方留在家庭中；配偶处于压力下，信任、满意与契合下降，之后可能自动分开。',
      end:'已结束第三方关系。对方从家庭卡片移除，作为独立会员重新登记。'
    }[act];
    return {ok:true,msg};
  }

  function inviteOpen(eng,mid,lead,gender,opts={}) {
    const m=getMarriage(eng,mid);
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!['M','F'].includes(gender))return {ok:false,msg:'请进入已开启成人剧情的成年家庭。'};
    if(list(m).length>=LIMIT)return {ok:false,msg:getVisible(eng,m).length>=LIMIT?'夫妻两人加三位第三方，最多五人。':'目前没有可用的邀请名额。'};
    if(m.forced||list(m).some(row=>row?.state==='pressured'))return {ok:false,msg:'先处理现有的勉强关系，不能把压力当作同意。'};
    if(m.openInviteRetryDay===eng.state.day)return {ok:false,msg:'今天有人拒绝了邀请，下一天才能重新提出。'};
    // Sandbox can supply a prepared test response. Formal play always keeps independent stances.
    const test=eng.canUseSandboxTools()&&['all','partner_no','third_no'].includes(opts.fixture)?opts.fixture:null;
    const rng=Math.random;
    const willing = (person,offset=0) => {
      if (typeof person.openRelationshipPreference==='boolean')return person.openRelationshipPreference;
      const trust=Number.isFinite(person.trust)?person.trust:55;
      return rng()<cap(.34+(trust-55)*.005+((m.compatibility||55)-55)*.007+offset,.08,.88);
    };
    const leadOK=test?true:willing(m[lead],.22);
    const partnerOK=test?test!=='partner_no':willing(m[partnerKey(lead)]);
    const guestOK=test?test!=='third_no':rng()<.75;
    if(!(leadOK&&partnerOK&&guestOK)){
      const refused=!leadOK?m[lead].name:(!partnerOK?m[partnerKey(lead)].name:'受邀者');
      m.openInviteRetryDay=eng.state.day;
      eng.saveGame();return {ok:false,msg:refused+'没有同意。没有新增关系，也没有改为开放。'};
    }
    const res=registerOutside(eng,m,lead,gender,'all',rng);
    if(!res.ok)return res;
    res.row.state='open';
    res.row.publicInvite=true;
    res.row.revealedOn=eng.state.day;
    (res.row.decisions ||= []).push({day:eng.state.day,act:'public_invite'});
    // Accepted invitations occupy a household slot but are not repeatable satisfaction bonuses.
    eng.saveGame();
    return {ok:true,row:res.row,msg:'三人都同意；受邀者已公开加入家庭面板，不需要先走曝光剧情。'};
  }

  function normalizeMarriage(m) {
    if(!m)return;
    const used=new Set();
    m.outsideRelations=list(m).filter(row=>{
      if(!row?.id||!roles.has(row.lead)||!Object.hasOwn(states,row.state)||!isAdult(row.person)||!row.person.id||
        row.person.id===m.male?.id||row.person.id===m.female?.id||used.has(row.person.id))return false;
      used.add(row.person.id);
      return true;
    }).slice(0,LIMIT);
    clearPressure(m);
  }

  function weekly(eng,rng=Math.random) {
    if(!adults(eng))return 0;
    const day=eng.state.day;
    let revealed=0;
    for(const m of [...(eng.state.marriages||[])]){
      if(!valid(eng,m))continue;
      const entries=list(m);
      // No bias by sex/gender/orientation: willingness and ongoing strain drive the story.
      const review=entries.find(x=>x?.state==='pressured'&&x.reviewOn<=day);
      if(review){
        const risk=cap(.23+(55-(m.satisfaction||0))*.009,.12,.65);
        if(rng()<risk){
          const done=eng.adviseDivorce(m.id);
          if(done.ok){
            const history=window.CountyChronicle.data(eng.state).history;
            history.unshift({day,title:'长期受压 · 协议离婚',note:'受压维持的家庭关系最终结束，当事人重新登记。',adult:true});
            if(history.length>25)history.length=25;
            eng.emit('toast',{type:'warn',text:'一户持续受压的家庭已协议离婚，后续可在县城来信查看。'});
            eng.saveGame();
          }
          continue;
        }
        m.satisfaction=cap((m.satisfaction||0)-5);m.compatibility=cap((m.compatibility||0)-3,5);
        review.reviewOn=day+7;
      }
      for(const row of entries){
        if(!(row?.state==='hidden' && day>row.startDay && isAdult(row.person)))continue;
        const risk=cap(.19+(day-row.startDay)*.01+(m.compatibility<50?.09:0),.18,.62);
        if(rng()<risk && reveal(eng,m,row).ok)revealed++;
      }
      if(entries.length<LIMIT && (m.monthsMarried||0)>=1 && day>=(m.outsideNextDay||0)){
        const stable=list(m).some(x=>x?.state==='open');
        const strain=cap(.035+(60-(m.satisfaction||0))*.0022+(m.compatibility<50?.045:0),.012,.19);
        if(!stable && rng()<strain){
          const role=rng()<.5?'male':'female';
          const spouse=m[role], gender=spouse.orientation==='same_sex' ? spouse.gender : (spouse.gender==='M'?'F':'M');
          registerOutside(eng,m,role,gender,'natural',rng);
        }
      }
    }
    if(revealed)eng.emit('toast',{type:'info',text:'县城来信有新的家庭协商。'});
    return revealed;
  }
  function sandboxAdd(eng,mid,lead,gender,mode) {
    if(!eng.canUseSandboxTools())return {ok:false,msg:'第三方关系测试仅限沙盒工具。'};
    const m=getMarriage(eng,mid);
    const result=registerOutside(eng,m,lead,gender,mode);
    if(result.ok) eng.saveGame();
    return result;
  }
  function sandboxReveal(eng,mid) {
    if(!eng.canUseSandboxTools())return {ok:false,msg:'曝光测试仅限沙盒工具。'};
    const m=getMarriage(eng,mid);
    const row=list(m).find(x=>x?.state==='hidden');
    const r=reveal(eng,m,row);
    if(r.ok)eng.saveGame();
    return r;
  }
  function sandboxReview(eng,mid,split=false) {
    if(!eng.canUseSandboxTools()||!adults(eng))return {ok:false,msg:'只可在沙盒工具演练复盘。'};
    const m=getMarriage(eng,mid);
    const row=getVisible(eng,m).find(x=>x.state==='pressured');
    if(!row)return {ok:false,msg:'没有处于压力下的在场关系。'};
    if(split)return resolve(eng,mid,row.id,'divorce');
    row.reviewOn=eng.state.day;
    m.satisfaction=cap((m.satisfaction||0)-5);
    m.compatibility=cap((m.compatibility||0)-3,5);
    eng.saveGame();
    return {ok:true,msg:'已模拟压力延续，当前家庭面板可重新处理。'};
  }
  const monthKey=s=>(s.year||1)*12+(s.month||1);
  function birthPair(m,row) {
    const people=[m[row.lead],row.person];
    const mother=people.find(ch=>ch.gender==='F'),father=people.find(ch=>ch.gender==='M');
    return mother&&father&&mother.age<=46&&father.age<=65 ? {mother,father} : null;
  }
  function careCases(eng,m) {
    const visible=getVisible(eng,m);
    if(visible.some(row=>row.state==='pressured'))return [];
    return visible.filter(row=>row.state==='open'&&canOpen(m,row));
  }
  const birthAvailable=(m,row)=>Boolean(birthPair(m,row));
  const hasChildPlan=m=>Boolean(m?.familyChildPlan);
  function planChild(eng,mid,rid,kind) {
    const m=getMarriage(eng,mid),row=careCases(eng,m).find(r=>r.id===rid);
    if(!row)return {ok:false,msg:'只有三方自愿的成年家庭，才能登记共同照护计划。'};
    if(!['birth','care'].includes(kind))return {ok:false,msg:'请选择亲生计划或共同照护已有孩子。'};
    if(hasChildPlan(m))return {ok:false,msg:'本家已有一项未完成的照护计划。'};
    if((m.children||[]).length>=4)return {ok:false,msg:'本家现有子女已达游戏上限四位。'};
    const pair=kind==='birth'?birthPair(m,row):null;
    if(kind==='birth'&&!pair)return {ok:false,msg:'此组合不符合游戏内亲生计划条件，可选共同照护已有孩子。'};
    const careIds=[m.male.id,m.female.id,row.person.id];
    m.familyChildPlan={kind,outsideId:row.id,due:monthKey(eng.state)+(kind==='birth'?9:1),careIds,
      parentIds:pair?[pair.mother.id,pair.father.id]:[],
      parentLabels:pair?[pair.mother.name,pair.father.name]:[]};
    eng.saveGame();
    return {ok:true,msg:kind==='birth'?'已记录亲生子女计划，9 个月后结算。':'已记录共同照护计划，下月将孩子纳入家庭。'};
  }
  function finishChildPlan(eng,m) {
    const q=m?.familyChildPlan;
    if(!q||monthKey(eng.state)<q.due)return null;
    delete m.familyChildPlan;
    const row=list(m).find(r=>r?.id===q.outsideId&&r.state==='open'&&canOpen(m,r));
    if(!row||list(m).some(x=>x?.state==='pressured')||!valid(eng,m)||(m.children||[]).length>=4||!['birth','care'].includes(q.kind))return {ok:false,msg:'照护计划的家庭条件已变化，本次不新增子女。'};
    const s=eng.state;
    const didBirth=q.kind==='birth';
    const boy=Math.random()<.5;
    const used=new Set((m.children||[]).map(ch=>ch.nickname));
    const wardrobe=boy?['小松','小桥','小禾','小川','阿岩']:['小棠','小满','小禾','小汐','阿枝'];
    const nickname=wardrobe.find(n=>!used.has(n))||'小新';
    const careIds=[m.male.id,m.female.id,row.person.id];
    const child={
      id:'kid_'+(eng.uid++),nickname,gender:boy?'m':'f',
      age:didBirth?0:5,birthYear:didBirth?s.year:s.year-5,birthMonth:s.month,lastAgedYear:s.year,
      householdOrigin:didBirth?'多关系家庭亲生子女':'家庭接回共同照护',
      householdParentIds:didBirth?(q.parentIds||[]).slice(0,2):[],
      householdParentLabels:didBirth?(q.parentLabels||[]).slice(0,2):[],
      householdCareIds:careIds,householdCareStatus:'三位成年人共同照护'
    };
    (m.children ||= []).push(child);
    for(const person of [m.male,m.female,row.person]){
      if(child.householdParentIds.includes(person.id) || (!didBirth && person.id===row.person.id)){
        person.hasKids=true;
        person.childrenCount=(person.childrenCount||0)+1;
      }
    }
    if(didBirth)s.stats.births=(s.stats.births||0)+1;
    if(adults(eng))eng.emit('toast',{type:'jade',text:didBirth?'多关系家庭迎来新成员，照护安排已写进家庭档案。':'共同照护计划已完成，可在家庭面板查看。'});
    eng.saveGame();
    return {ok:true,msg:'已将孩子纳入家庭档案。',child};
  }
  function sandboxFinishChild(eng,mid) {
    if(!eng.canUseSandboxTools())return {ok:false,msg:'立即完成只在沙盒工具可用。'};
    const m=getMarriage(eng,mid);
    if(!m?.familyChildPlan)return {ok:false,msg:'先在家庭协商面板登记一项照护计划。'};
    m.familyChildPlan.due=monthKey(eng.state);
    return finishChildPlan(eng,m);
  }
  function childPlanRemaining(eng,m) { return m?.familyChildPlan ? Math.max(0,m.familyChildPlan.due-monthKey(eng.state)):null; }

  function fixtures(eng) {
    if(!eng.canUseSandboxTools())return [];
    return (eng.state.marriages||[]).filter(m=>valid(eng,m)).map(m=>({
      id:m.id,names:`${m.male.name} × ${m.female.name}`,male:m.male.name,female:m.female.name,
      slots:list(m).length, hidden:list(m).filter(row=>row?.state==='hidden').length
    }));
  }
  const characters=m=> list(m).map(r=>r?.person).filter(Boolean);
  const allowPressure=(m,row)=>row.state==='discovered'&&row.consent?.third===true&&!canOpen(m,row);
  window.HouseholdRelations={LIMIT,states,adults,getVisible,getAlerts,canOpen,allowPressure,resolve,inviteOpen,normalizeMarriage,weekly,endMarriage,sandboxAdd,sandboxReveal,sandboxReview,fixtures,characters,careCases,birthAvailable,hasChildPlan,planChild,finishChildPlan,sandboxFinishChild,childPlanRemaining};
})();
