'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const fail=msg=>({ok:false,msg});
  const groups=Object.freeze({
    attire:{label:'外观升级',description:'提升外观评价一档，不改变五官、年龄或身高。'},
    style:{label:'外观风格',description:'重塑穿搭与气质风格，同步到个人资料与相亲匹配。'},
    wealth:{label:'家境升级',description:'通过资产置办与投资提升家境档位，最高可至顶流豪门。'},
    home:{label:'住房情况',description:'改为本人实际选用的住房条件。'},
    travel:{label:'出行代步',description:'购买或更换本人使用的代步工具。'},
    family:{label:'家庭氛围',description:'改善并重新登记本人的家庭氛围标签。'},
    habit:{label:'生活习惯',description:'选一个游戏内想养成的日常习惯。'},
    savings:{label:'存款底气',description:'升级本人的存款底气评价，提升婚恋条件。'},
    hidden:{label:'隐藏心事',description:'化解或调整本人的隐藏心事，立即生效并同步档案。'},
    temperament:{label:'性格私教',description:'只按本人选项改变性格（也可前往商业街「名媛管理铺」办理）。'},
    education:{label:'学历进修',description:'先付报名费，游戏内按报名时的学制学习后到商业街办理结业。'},
  });
  const wealthUpgradeCost={2:5000,3:15000,4:50000};
  const wealthDefaultSub={2:'稳定工薪有按揭',3:'全款房车无负担',4:'一线商业代言不断'};
  const defaultSubject='社会学';
  const subjects=[defaultSubject,'计算机科学','数学','物理学','生物学','医学','工程学','经济学','法学','文学','教育学','艺术学','农学','性教育'];
  const availableSubjects=a=>subjects.filter(x=>x!=='性教育'||(window.PrivateHistory?.grown?.(a)&&window.M3Experience?.enabled(E())));
  const rank=edu=>window.GAME_CONFIG.EDUCATION_TIERS.find(x=>x.edu===edu)?.rank??2;
  const certificates=p=>(Array.isArray(p.degrees82)?p.degrees82:[]).filter(x=>subjects.includes(x?.subject)&&rank(x.edu)>=3);
  function level(a,subject){
    const rows=certificates(N().profile(a.id));
    if(!subject||(!rows.length&&subject!=='性教育'))return a.edu||'高中';
    return rows.filter(x=>x.subject===subject).reduce((best,x)=>rank(x.edu)>rank(best)?x.edu:best,rank(a.edu)>=3?'大专':a.edu||'高中');
  }
  function options(group,subject=''){
    const a=N().actor(),cfg=window.GAME_CONFIG;
    if(!a||!Object.hasOwn(groups,group))return [];
    const row=(id,label,price)=>({id,label,price});
    if(group==='attire'){
      const tier=Math.max(1,Number(a.appTier)||1)+1,def=cfg.APPEARANCE_TIERS[tier];
      return def?[row(String(tier),a.gender==='F'?def.labelF:def.labelM,400*tier)]:[];
    }
    if(group==='style'){
      return (cfg.STYLE_TAGS||[]).filter(t=>t.id!==a.styleTag).map(t=>row(t.id,t.name,350));
    }
    if(group==='wealth'){
      const next=Math.max(1,Number(a.wealthTier)||1)+1,def=(cfg.WEALTH_TIERS||{})[next];
      return def?[row(String(next),`${def.name}（${def.desc||''}）`,wealthUpgradeCost[next]||12000)]:[];
    }
    if(group==='home')return [
      row('租房过渡','租房过渡',600),
      row('按揭商品房','按揭商品房',6000),
      row('县城全款房','县城全款房',22000),
      row('江景独栋大平层','江景独栋大平层',48000)
    ].filter(x=>a.lifeAttrs?.housing!==x.id);
    if(group==='travel')return [
      row('有电动车通勤','有电动车通勤',850),
      row('有代步轿车','有代步轿车',9000),
      row('豪华座驾','豪华座驾',28000)
    ].filter(x=>a.lifeAttrs?.car!==x.id);
    if(group==='family')return [
      row('父母开明健在','父母开明健在',1200),
      row('独生子女','独生子女',1500),
      row('和睦双职工家庭','和睦双职工家庭',1800),
      row('书香门第','书香门第',2800)
    ].filter(x=>a.lifeAttrs?.family!==x.id);
    if(group==='habit')return ['早睡晨练','不抽烟不喝酒','爱做饭收拾','喜欢养猫狗','规律健身饮食清淡']
      .filter(x=>a.lifeAttrs?.habit!==x).map(x=>row(x,x,180));
    if(group==='savings')return [
      row('略有存款','略有存款',500),
      row('攒有首付','攒有首付',2500),
      row('积蓄充裕','积蓄充裕',8000),
      row('资产稳健','资产稳健',18000)
    ].filter(x=>a.lifeAttrs?.savings!==x.id);
    if(group==='hidden'){
      const list=[];
      if(a.hiddenTrait)list.push(row('__clear__','彻底化解当前隐藏心事',1200));
      for(const h of (cfg.HIDDEN_TRAITS||[])){
        if(h.id!==a.hiddenTrait)list.push(row(h.id,`${h.name} · ${h.desc||''}`,800));
      }
      return list;
    }
    if(group==='temperament'){
      const adultOn=window.HouseholdRelations?.adults?.(E())===true;
      return Object.entries(cfg.MAIN_TRAITS||{}).filter(([key,v])=>key!==a.mainTrait&&(!v.adultOnly||adultOn))
        .map(([key,v])=>row(key,v.name,900));
    }
    if(subject&&!availableSubjects(a).includes(subject))return [];
    const tiers=cfg.EDUCATION_TIERS||[],prev=rank(level(a,subject));
    if(N().profile(a.id).educationProgram)return [];
    return tiers.filter(t=>t.rank===prev+1&&!/海归|海外/.test(t.edu)).map(t=>row(t.edu,t.edu,600+t.rank*400));
  }
  function apply(group,id,{source,subject=''}={}){
    const a=N().actor(),e=E(),row=options(group,subject).find(r=>r.id===id);
    if(!a||!row)return fail('该服务已不可办理，未扣款。');
    if(source&&N().walletMode(a.id)!==source)return fail('钱包已更换，请重新确认报名；未扣款。');
    if(group==='education'){
      const enroll=()=>{
      if(!N().pay(row.price,a.id,group==='education'?{source,ledger:'school75'}:source?{source}:undefined))return fail('当前钱包余额不足，未扣款。');
      const days=window.A5Study?.fast(e,a.id,a)?1:7;
      N().profile(a.id).educationProgram={from:level(a,subject),subject,to:row.id,due:e.state.day+days,days};
      return {ok:true,msg:`已报名进修并支付 ¥${row.price}。${days} 天后可来办理结业。`};
      };
      return window.M3VenueInvites.saveAction(e,enroll,'报名未保存，费用已退回。');
    }
    if(!N().pay(row.price,a.id,group==='education'?{source,ledger:'school75'}:source?{source}:undefined))return fail('当前钱包余额不足，未扣款。');
    for(const p of window.FamilyLife.roster(e).get(a.id)||[a]){
      if(group==='attire')p.appTier=Number(row.id);
      if(group==='style')p.styleTag=row.id;
      if(group==='wealth'){
        const next=Number(row.id);
        p.wealthTier=next;
        p.wealthSub=wealthDefaultSub[next]||p.wealthSub;
        p.knownWealthSub=true;
      }
      if(group==='temperament'){p.mainTrait=row.id;p.knownMainTrait=true;}
      if(group==='hidden'){
        if(row.id==='__clear__'){p.hiddenTrait=null;p.unlockedHidden=true;}
        else{p.hiddenTrait=row.id;p.unlockedHidden=true;}
      }
      if(['home','travel','family','habit','savings'].includes(group)){
        const key={home:'housing',travel:'car',family:'family',habit:'habit',savings:'savings'}[group];
        p.lifeAttrs={...p.lifeAttrs,[key]:row.id};
      }
    }
    N().save();return {ok:true,msg:`已办理「${row.label}」，支出 ¥${row.price.toLocaleString()}。档案已同步。`};
  }
  function finish(){
    const a=N().actor();if(!a)return fail('请先选择当前人物。');
    const e=E(),p=N().profile(a.id),course=p.educationProgram;
    if(!course||!Number.isSafeInteger(course.due)||e.state.day<course.due)return fail('尚未到结业日期。');
    const subject=subjects.includes(course.subject)?course.subject:'';
    if(subject&&!availableSubjects(a).includes(subject))return fail('当前无法办理这门学科，请稍后再来。');
    const target=window.GAME_CONFIG.EDUCATION_TIERS.find(t=>t.edu===course.to);
    if(!target)return fail('课程已失效。');
    return window.M3VenueInvites.saveAction(e,()=>{
      const rows=certificates(p);
      delete p.educationProgram;
      if((!subject&&rank(a.edu)>=target.rank)||rows.some(x=>x.subject===subject&&x.edu===course.to))
        return {ok:true,msg:'该学历已取得，无需重复结业。'};
      const date=e.getDateString();
      if(subject&&target.rank>=3){
        if(subject!=='性教育'&&!rows.length&&rank(course.from)>=3)rows.push({subject,edu:course.from,date:'原学历'});
        rows.push({subject,edu:course.to,date});
        p.degrees82=rows;p.studySubject=subject;
        if(subject==='性教育'&&target.rank>=4)window.M3Experience.awardDegree(e,a.id,target.rank);
      }
      for(const c of window.FamilyLife.roster(e).get(a.id)||[a]){
        c.educationHistory=[...(Array.isArray(c.educationHistory)?c.educationHistory:[]),
          {edu:course.from,to:course.to,subject,date,reason:'商业街进修结业'}].slice(-10);
        if(rank(c.edu)<target.rank)c.edu=course.to;
        if(subject)c.studySubject=subject;
      }
      return {ok:true,msg:'已结业 · '+(subject?subject+' · ':'')+course.to+'。'};
    },'结业未保存，课程保留。');
  }
  function migrateLegacySubjects(e=E()){
    const s=e?.state;if(!s)return 0;
    let updated=0;
    const profiles=s.n2?.profiles&&typeof s.n2.profiles==='object'?s.n2.profiles:null;
    const roster=window.FamilyLife?.roster?.(e);
    const allChars=[];
    if(roster&&roster.size){
      for(const copies of roster.values())for(const c of copies)if(c)allChars.push(c);
    }else{
      for(const c of (s.members||[]))if(c)allChars.push(c);
      for(const c of (s.walkIns||[]))if(c)allChars.push(c);
      for(const m of (s.marriages||[])){if(m?.male)allChars.push(m.male);if(m?.female)allChars.push(m.female);}
    }
    if(profiles){
      for(const p of Object.values(profiles)){
        if(!p||typeof p!=='object')continue;
        if(p.educationProgram&&!p.educationProgram.subject){p.educationProgram.subject=defaultSubject;updated++;}
        if(Array.isArray(p.degrees82)){
          for(const x of p.degrees82){
            if(x&&!x.subject&&rank(x.edu)>=3){x.subject=defaultSubject;updated++;}
          }
        }
        if(!p.studySubject){
          const first=certificates(p)[0]?.subject;
          p.studySubject=first||defaultSubject;updated++;
        }
      }
    }
    const actorId=s.n2?.actorId;
    for(const c of allChars){
      if(Array.isArray(c.educationHistory)){
        for(const h of c.educationHistory){
          if(h&&typeof h==='object'&&!h.subject&&rank(h.to||h.edu)>=3){h.subject=defaultSubject;updated++;}
        }
      }
      if(!c.id)continue;
      const p=profiles?.['p:'+c.id]||(actorId===c.id?N()?.profile?.(c.id):null);
      const subj=c.studySubject||p?.studySubject||defaultSubject;
      if(rank(c.edu)>=3){
        if(!c.studySubject){c.studySubject=subj;updated++;}
        if(p){
          if(!p.studySubject){p.studySubject=subj;updated++;}
          if(!certificates(p).length){
            p.degrees82=[{subject:p.studySubject,edu:c.edu,date:'原学历'}];
            updated++;
          }
        }
      }
    }
    return updated;
  }
  function currentText(a,group){
    const cfg=window.GAME_CONFIG,life=a.lifeAttrs||{};
    if(group==='attire'){const d=cfg.APPEARANCE_TIERS[a.appTier];return a.gender==='F'?d?.labelF:d?.labelM||'未登记';}
    if(group==='style')return (cfg.STYLE_TAGS||[]).find(t=>t.id===a.styleTag)?.name||'未登记';
    if(group==='wealth')return (cfg.WEALTH_TIERS||{})[a.wealthTier]?.name||'未登记';
    if(group==='home')return life.housing||'未登记';
    if(group==='travel')return life.car||'未登记';
    if(group==='family')return life.family||'未登记';
    if(group==='habit')return life.habit||'未登记';
    if(group==='savings')return life.savings||'未登记';
    if(group==='hidden')return (cfg.HIDDEN_TRAITS||[]).find(h=>h.id===a.hiddenTrait)?.name||'无隐藏心事';
    if(group==='temperament')return (cfg.MAIN_TRAITS||{})[a.mainTrait]?.name||'未登记';
    return a.edu||'未登记';
  }
  function open(ui,feedback='',initialGroup='',{onBack,position,selection}={}){
    const a=N().actor();if(!a)return;
    const esc=ui.escapeAttr,p=N().profile(a.id);
    const editableGroups=Object.entries(groups).filter(([id])=>id!=='education');
    const selectedGroup=editableGroups.some(([id])=>id===initialGroup)?initialGroup:'attire';
    ui.openModal(`<section class="relationship-desk" id="n2Growth">
      <h2 class="section-heading">华润商场 · 外观 / 家境 / 生活 / 心事升级</h2>
      <p class="item-desc">${N().walletLabel(a.id)} ¥${p.balance.toLocaleString()}。住房、代步、家庭氛围、生活习惯、存款底气、隐藏心事及外观家境均可在此付费修改。</p>
      <label class="n2-label">服务类别<select id="n2GrowthType">${editableGroups.map(([id,g])=>`<option value="${id}" ${id===selectedGroup?'selected':''}>${g.label}（当前：${esc(currentText(a,id))}）</option>`).join('')}</select></label>
      <label class="n2-label">选择项目<select id="n2GrowthOption"></select></label>
      <p class="item-desc" id="n2GrowthDescription"></p><p class="item-desc" id="n2GrowthFeedback" role="status">${esc(feedback)}</p>
      <div class="county-choices"><button class="btn-primary" type="button" id="n2GrowthApply">查看费用并确认</button>
      <button class="btn-subtle" type="button" id="n2GrowthSalon">前往名媛管理铺（改性格）</button>
      <button class="btn-subtle" type="button" id="n2GrowthBack">返回商场</button></div></section>`);
    const el=document.getElementById('n2Growth'),type=el.querySelector('#n2GrowthType'),pick=el.querySelector('#n2GrowthOption'),btn=el.querySelector('#n2GrowthApply');
    const sync=()=>{
      const choices=options(type.value);
      pick.replaceChildren(new Option(choices.length?'请选择':'当前已达最高档或无其他可选项',''),
        ...choices.map(r=>new Option(r.label+' · ¥'+r.price.toLocaleString(),r.id)));
      btn.disabled=true;el.querySelector('#n2GrowthDescription').textContent=groups[type.value].description;
    };
    type.onchange=sync;pick.onchange=()=>{btn.disabled=!pick.value;};sync();
    if(selection&&[...pick.options].some(row=>row.value===selection))pick.value=selection;
    btn.disabled=!pick.value;
    if(position)window.N2Street.restorePurchase(el,'#n2GrowthApply',position);
    btn.onclick=()=>{
      if(N().actor()?.id!==a.id)return ui.closeModal();
      const g=type.value,q=options(g).find(r=>r.id===pick.value);if(!q)return;
      window.N2Street.confirmPurchase(ui,a,btn,{title:'确认办理 · '+q.label,cost:q.price,description:groups[g].description,
        validate:()=>options(g).find(r=>r.id===q.id)?.price!==q.price?'项目或价格已变化，请返回重新选择。':'',
        onConfirm:source=>apply(g,q.id,{source}),
        onResult:(res,pos)=>{
          if(res.ok)ui.renderAll?.();
          open(ui,res.msg,g,{onBack,position:pos,selection:res.ok?'':q.id});
        }});
    };
    el.querySelector('#n2GrowthSalon').onclick=()=>window.N2Street.salon?.(ui);
    el.querySelector('#n2GrowthBack').onclick=()=>onBack?onBack():window.N2Street.shop(ui);
  }
  window.N2Growth={open,options,apply,finish,subjects,defaultSubject,availableSubjects,certificates,level,migrateLegacySubjects};
})();
