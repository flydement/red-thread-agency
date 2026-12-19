'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const fail=msg=>({ok:false,msg});
  const groups=Object.freeze({
    attire:{label:'形象顾问',description:'提升外观评价一档，不改变五官、年龄或身高。'},
    home:{label:'住房安排',description:'改为本人实际选用的住房。'},
    travel:{label:'通勤方式',description:'购买本人使用的代步工具。'},
    habit:{label:'生活习惯',description:'选一个游戏内想养成的日常习惯。'},
    temperament:{label:'性格私教',description:'只按本人选项改变，不自动更换性格。'},
    education:{label:'学历进修',description:'先付报名费，游戏内学习 7 天后到商业街办理结业。'},
  });
  function options(group){
    const a=N().actor(),cfg=window.GAME_CONFIG;
    if(!a||!Object.hasOwn(groups,group))return [];
    const row=(id,label,price)=>({id,label,price});
    if(group==='attire'){
      const tier=Math.max(1,Number(a.appTier)||1)+1,def=cfg.APPEARANCE_TIERS[tier];
      return def?[row(String(tier),a.gender==='F'?def.labelF:def.labelM,400*tier)]:[];
    }
    if(group==='home')return [row('租房过渡','租房过渡',600),row('按揭商品房','按揭商品房',6000),row('县城全款房','县城全款房',22000)].filter(x=>a.lifeAttrs?.housing!==x.id);
    if(group==='travel')return [row('有电动车通勤','有电动车通勤',850),row('有代步轿车','有代步轿车',9000)].filter(x=>a.lifeAttrs?.car!==x.id);
    if(group==='habit')return ['早睡晨练','不抽烟不喝酒','爱做饭收拾','喜欢养猫狗'].filter(x=>a.lifeAttrs?.habit!==x).map(x=>row(x,x,180));
    if(group==='temperament')return Object.entries(cfg.MAIN_TRAITS||{}).filter(([key])=>key!==a.mainTrait)
      .map(([key,v])=>row(key,v.name,900));
    const tiers=cfg.EDUCATION_TIERS||[],prev=tiers.find(t=>t.edu===a.edu)?.rank??2;
    if(N().profile(a.id).educationProgram)return [];
    return tiers.filter(t=>t.rank===prev+1&&!/海归|海外/.test(t.edu)).map(t=>row(t.edu,t.edu,600+t.rank*400));
  }
  function apply(group,id){
    const a=N().actor(),e=E(),row=options(group).find(r=>r.id===id);
    if(!a||!row)return fail('该服务已不可办理，未扣款。');
    if(!N().pay(row.price,a.id))return fail('当前钱包余额不足，未扣款。');
    if(group==='education'){
      N().profile(a.id).educationProgram={from:a.edu||'高中',to:row.id,due:e.state.day+7};
      N().save();return {ok:true,msg:`已报名进修并支付 ¥${row.price}。七天后可来办理结业。`};
    }
    for(const p of window.FamilyLife.roster(e).get(a.id)||[a]){
      if(group==='attire')p.appTier=Number(row.id);
      if(group==='temperament'){p.mainTrait=row.id;p.knownMainTrait=true;}
      if(['home','travel','habit'].includes(group)){
        const key={home:'housing',travel:'car',habit:'habit'}[group];p.lifeAttrs={...p.lifeAttrs,[key]:row.id};
      }
    }
    N().save();return {ok:true,msg:`已办理「${row.label}」，支出 ¥${row.price}。档案已同步。`};
  }
  function finish(){
    const a=N().actor();if(!a)return fail('请先选择当前人物。');
    const e=E(),p=N().profile(a.id),course=p.educationProgram;
    if(!course||!Number.isSafeInteger(course.due)||e.state.day<course.due)return fail('尚未到结业日期。');
    const cfg=window.GAME_CONFIG,tiers=cfg.EDUCATION_TIERS||[];
    const to=tiers.find(t=>t.edu===course.to),from=tiers.find(t=>t.edu===a.edu);
    if(!to)return fail('该课程已不可用。');
    if(from&&from.rank>=to.rank){
      delete p.educationProgram;N().save();
      return {ok:true,msg:'当前学历已达到该课程等级，课程已结案，现学历不变。'};
    }
    for(const c of window.FamilyLife.roster(e).get(a.id)||[a]){
      c.educationHistory=[...(Array.isArray(c.educationHistory)?c.educationHistory:[]),
        {edu:c.edu||course.from,to:course.to,date:e.getDateString(),reason:'商业街进修结业'}].slice(-10);
      c.edu=course.to;
    }
    delete p.educationProgram;N().save();return {ok:true,msg:`已结业，学历更新为「${course.to}」，无需再次付费。`};
  }
  function open(ui,feedback=''){
    const a=N().actor();if(!a)return;
    const esc=ui.escapeAttr,p=N().profile(a.id),course=p.educationProgram;
    ui.openModal(`<section class="relationship-desk" id="n2Growth">
      <h2 class="section-heading">华润商场 · 属性服务</h2>
      <p class="item-desc">${N().walletLabel(a.id)} ¥${p.balance.toLocaleString()}。历史统计不能购买或改写。</p>
      ${course?`<p class="county-plan">当前进修：${esc(course.to)} · 第 ${Number(course.due)} 天结业
        <button class="btn-subtle" id="n2GrowthFinish" type="button" ${E().state.day<course.due?'disabled':''}>办理结业</button></p>`:''}
      <label class="n2-label">服务类别<select id="n2GrowthType">${Object.entries(groups).map(([id,g])=>`<option value="${id}">${g.label}</option>`).join('')}</select></label>
      <label class="n2-label">选择项目<select id="n2GrowthOption"></select></label>
      <p class="item-desc" id="n2GrowthDescription"></p><p class="item-desc" id="n2GrowthFeedback" role="status">${esc(feedback)}</p>
      <div class="county-choices"><button class="btn-primary" type="button" id="n2GrowthApply">确认付款</button>
      <button class="btn-subtle" type="button" id="n2GrowthBack">返回商场</button></div></section>`);
    const el=document.getElementById('n2Growth'),type=el.querySelector('#n2GrowthType'),pick=el.querySelector('#n2GrowthOption'),btn=el.querySelector('#n2GrowthApply');
    const sync=()=>{
      const choices=options(type.value);
      pick.replaceChildren(new Option(choices.length?'请选择':'当前没有可办项目',''),
        ...choices.map(r=>new Option(r.label+' · ¥'+r.price.toLocaleString(),r.id)));
      btn.disabled=true;el.querySelector('#n2GrowthDescription').textContent=groups[type.value].description;
    };
    type.onchange=sync;pick.onchange=()=>{btn.disabled=!pick.value;};sync();
    btn.onclick=()=>{
      if(N().actor()?.id!==a.id)return ui.closeModal();
      const q=options(type.value).find(r=>r.id===pick.value);if(!q)return;
      if(!window.confirm(`从${N().walletLabel(a.id)}支付 ¥${q.price.toLocaleString()} 办理「${q.label}」？`))return;
      open(ui,apply(type.value,q.id).msg);
    };
    const finishBtn=el.querySelector('#n2GrowthFinish');if(finishBtn)finishBtn.onclick=()=>{if(N().actor()?.id===a.id)open(ui,finish().msg);};
    el.querySelector('#n2GrowthBack').onclick=()=>window.N2Street.shop(ui);
  }
  window.N2Growth={open,options,apply,finish};
})();
