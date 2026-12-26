'use strict';
(function(){
  const E=()=>window.GameEngine,N=()=>window.N2,B=()=>window.M3Body;
  const labels=Object.freeze({charm:'魅力',appeal:'性感值',flirt:'风骚值'});
  const selfLabels=Object.freeze({record:'按原记录显示',hidden:'不公开自述',experienced:'自述有性经历',none:'自述无性经历'});
  const catalog=Object.freeze([
    {key:'photon',name:'光子嫩肤',icon:'✧',part:'head',price:450,body:25,stats:{charm:4},desc:'提升头部外观护理评分。'},
    {key:'contour',name:'胸部增大',icon:'◇',part:'chest',price:1200,body:45,stats:{appeal:6},desc:'提升胸部外观护理评分。'},
    {key:'laser',name:'激光脱毛',icon:'✦',part:'legs',price:600,body:30,stats:{},desc:'提升腿部外观护理评分，不改其他属性。'},
    {key:'personal',name:'私处美容',icon:'❀',part:'pelvis',price:950,body:35,stats:{appeal:2,flirt:4},desc:'提升私密部位外观护理评分。'},
    {key:'koreanMakeover',name:'韩式整容',icon:'✦',part:'head',price:20000,body:0,stats:{},makeover:true,
     desc:'按角色性别选择新立绘，可对比预览。只改变立绘，不改身体值、属性或关系。'},
    {key:'selfDescription',name:'处女膜修复',icon:'◇',part:'pelvis',price:5000,body:0,stats:{},selfDescription:true,
     desc:'仅限虚构游戏。办理后解锁「经历自述」；只改个人档案的自述展示，不修改真实记录、次数或属性。外观不能证明性经历。'}
  ].map(row=>Object.freeze({...row,stats:Object.freeze(row.stats)})));
  const byKey=new Map(catalog.map(row=>[row.key,row]));
  const fail=msg=>({ok:false,msg});
  function eligible(p){
    return Boolean(p&&Number.isFinite(p.age)&&p.age>=18&&N().playable(p)&&!N().isNearDeath(p.id));
  }
  const portraits=()=>window.PortraitEngine;
  function portraitClone(actor,templateId){
    const clone={...actor,look:{...actor.look}};
    if(templateId)Object.assign(clone.look,{templateId,_v2Resolved:true,_manualLocked:true});
    return clone;
  }
  // Append only. Numbers survive sorting, aging and regional filters.
  const portraitCodes=new Map();
  `f_a56_f_guoren_01 f_a56_f_guoren_02 f_a56_f_guoren_03 f_a56_f_guoren_04 f_a56_f_guoren_05 f_a56_f_guoren_06
    f_a56_f_guoren_07 f_a56_f_guoren_08 f_a56_f_guoren_09 f_a56_f_guoren_10 f_a56_f_guoren_11 f_a56_f_guoren_12
    f_a56_f_guoren_13 f_a56_f_guoren_14 f_a56_f_guoren_15 f_a56_f_guoren_16 f_a56_f_id_01 f_a56_f_id_02
    f_a56_f_id_03 f_a56_f_id_04 f_a56_f_id_05 f_a56_f_id_06 f_a56_f_id_07 f_a56_f_id_08
    f_a56_f_id_09 f_a56_f_id_10 f_a56_f_id_11 f_a56_f_id_12 f_a56_f_id_13 f_a56_f_id_14
    f_a56_f_id_15 f_a56_f_id_16 f_a56_f_india_01 f_a56_f_india_02 f_a56_f_india_03 f_a56_f_india_04
    f_a56_f_india_05 f_a56_f_india_06 f_a56_f_india_07 f_a56_f_india_08 f_a56_f_india_09 f_a56_f_india_10
    f_a56_f_india_11 f_m363_reference_01 f_a56_f_india_12 f_a56_f_india_13 f_a56_f_india_14 f_a56_f_india_15
    f_a56_f_india_16 f_a56_f_jk_01 f_a56_f_jk_02 f_a56_f_jk_03 f_a56_f_jk_04 f_a56_f_jk_05
    f_a56_f_jk_06 f_a56_f_jk_07 f_a56_f_jk_08 f_a56_f_jk_09 f_a56_f_jk_10 f_a56_f_jk_11
    f_a56_f_jk_12 f_a56_f_jk_13 f_a56_f_jk_14 f_a56_f_jk_15 f_a56_f_jk_16 f_a56_f_sg_01
    f_a56_f_sg_02 f_a56_f_sg_03 f_a56_f_sg_04 f_a56_f_sg_05 f_a56_f_sg_06 f_a56_f_sg_07
    f_a56_f_sg_08 f_a56_f_sg_09 f_a56_f_sg_10 f_a56_f_sg_11 f_a56_f_sg_12 f_a56_f_sg_13
    f_a56_f_sg_14 f_a56_f_sg_15 f_a56_f_sg_16 f_a56_f_west_01 f_a56_f_west_02 f_a56_f_west_03
    f_a56_f_west_04 f_a56_f_west_05 f_a56_f_west_06 f_a56_f_west_07 f_a56_f_west_08 f_a56_f_west_09
    f_a56_f_west_10 f_a56_f_west_11 f_a56_f_west_12 f_a56_f_west_13 f_a56_f_west_14 f_a56_f_west_15
    f_a56_f_west_16 f_artist_gentle f_auntie_market f_campus_bright f_career_thirty f_cool_teacher
    f_cozy_ribbon f_elder_sixty f_elegant_jade f_gentle_nurse f_glam_velvet f_intl_black_muslim
    f_intl_black_ochre f_intl_black_sec f_intl_black_twists f_intl_jp_haruka f_intl_jp_kaori f_intl_jp_misaki
    f_intl_kr_eunhee f_intl_kr_jimin f_intl_kr_soyeon f_intl_sea_nida f_intl_sea_nora f_intl_sea_thuha
    f_intl_wf_blonde_chic f_intl_wf_brunette_office f_intl_wf_chestnut f_intl_wf_redhead_artsy f_intl_wf_silver_bob f_intl_white_chris
    f_intl_white_sec f_m363_black_01 f_m363_black_02 f_m363_black_03 f_m363_black_04 f_m363_black_05
    f_m363_black_06 f_m363_black_07 f_m363_black_08 f_m363_black_09 f_m363_black_10 f_m363_black_11
    f_m363_black_12 f_m363_japan_01 f_m363_japan_02 f_m363_japan_03 f_m363_japan_04 f_m363_japan_05
    f_m363_japan_06 f_m363_japan_07 f_m363_japan_08 f_m363_japan_09 f_m363_japan_10 f_m363_japan_11
    f_m363_japan_12 f_m363_korea_01 f_m363_korea_02 f_m363_korea_03 f_m363_korea_04 f_m363_korea_05
    f_m363_korea_06 f_m363_korea_07 f_m363_korea_08 f_m363_korea_09 f_m363_korea_10 f_m363_korea_11
    f_m363_korea_12 f_m363_local_a_01 f_m363_local_a_02 f_m363_local_a_03 f_m363_local_a_04 f_m363_local_a_05
    f_m363_local_a_06 f_m363_local_a_07 f_m363_local_a_08 f_m363_local_a_09 f_m363_local_a_10 f_m363_local_a_11
    f_m363_local_a_12 f_m363_local_b_01 f_m363_local_b_02 f_m363_local_b_03 f_m363_local_b_04 f_m363_local_b_05
    f_m363_local_b_06 f_m363_local_b_07 f_m363_local_b_08 f_m363_local_b_09 f_m363_local_b_10 f_m363_local_b_11
    f_m363_local_b_12 f_m363_local_c_01 f_m363_local_c_02 f_m363_local_c_03 f_m363_local_c_04 f_m363_local_c_05
    f_m363_local_c_06 f_m363_local_c_07 f_m363_local_c_08 f_m363_local_c_09 f_m363_local_c_10 f_m363_local_c_11
    f_m363_local_c_12 f_m363_local_d_01 f_m363_local_d_02 f_m363_local_d_03 f_m363_local_d_04 f_m363_local_d_05
    f_m363_local_d_06 f_m363_local_d_07 f_m363_local_d_08 f_m363_local_d_09 f_m363_local_d_10 f_m363_local_d_11
    f_m363_local_d_12 f_m363_sea_01 f_m363_sea_02 f_m363_sea_03 f_m363_sea_04 f_m363_sea_05
    f_m363_sea_06 f_m363_sea_07 f_m363_sea_08 f_m363_sea_09 f_m363_sea_10 f_m363_sea_11
    f_m363_sea_12 f_m363_west_01 f_m363_west_02 f_m363_west_03 f_m363_west_04 f_m363_west_05
    f_m363_west_06 f_m363_west_07 f_m363_west_08 f_m363_west_09 f_m363_west_10 f_m363_west_11
    f_m363_west_12 f_m367_copper_auburn f_m367_copper_ivory f_m367_copper_mist f_m367_copper_olive f_m367_copper_pearl
    f_m367_ribbon_ink f_m367_ribbon_ivory f_m367_ribbon_jade f_m367_ribbon_rose f_m367_ribbon_wine f_m369_seven_burgundy
    f_m369_seven_camibow f_m369_seven_copper f_m369_seven_lacebow f_m369_seven_sage f_m369_seven_stripe f_m369_seven_studio
    f_m390_india_cream f_m390_india_teal f_mature_forty f_midlife_tea f_night_allure f_night_glam
    f_plain_honest f_playful_beret f_refined_snob f_retro_camellia f_retro_qipao f_senior_warm
    f_sport_youth f_summer_breeze f_summer_chic f_sweet_baker f_teen_fresh`.split(/\s+/).forEach((id,i)=>portraitCodes.set(id,'F'+String(i+1).padStart(3,'0')));
  `m_a56_m_guoren_01 m_a56_m_guoren_02 m_a56_m_guoren_03 m_a56_m_guoren_04 m_a56_m_guoren_05 m_a56_m_guoren_06
    m_a56_m_guoren_07 m_a56_m_guoren_08 m_a56_m_guoren_09 m_a56_m_guoren_10 m_a56_m_guoren_11 m_a56_m_guoren_12
    m_a56_m_guoren_13 m_a56_m_guoren_14 m_a56_m_guoren_15 m_a56_m_guoren_16 m_a56_m_guoren_17 m_a56_m_guoren_18
    m_a56_m_guoren_19 m_a56_m_guoren_20 m_a56_m_guoren_21 m_a56_m_guoren_22 m_a56_m_guoren_23 m_a56_m_guoren_24
    m_a56_m_huaren_01 m_a56_m_huaren_02 m_a56_m_huaren_03 m_a56_m_huaren_04 m_a56_m_huaren_05 m_a56_m_huaren_06
    m_a56_m_huaren_07 m_a56_m_huaren_08 m_a56_m_huaren_09 m_a56_m_huaren_10 m_a56_m_huaren_11 m_a56_m_huaren_12
    m_a56_m_huaren_13 m_a56_m_huaren_14 m_a56_m_huaren_15 m_a56_m_huaren_16 m_a56_m_huaren_17 m_a56_m_huaren_18
    m_a56_m_huaren_19 m_a56_m_huaren_20 m_a56_m_huaren_21 m_a56_m_huaren_22 m_a56_m_huaren_23 m_a56_m_huaren_24
    m_a56_m_india_01 m_a56_m_india_02 m_a56_m_india_03 m_a56_m_india_04 m_a56_m_india_05 m_a56_m_india_06
    m_a56_m_india_07 m_a56_m_india_08 m_a56_m_india_09 m_a56_m_india_10 m_a56_m_india_11 m_a56_m_india_12
    m_a56_m_india_13 m_a56_m_india_14 m_a56_m_india_15 m_a56_m_india_16 m_a56_m_india_17 m_a56_m_india_18
    m_a56_m_india_19 m_a56_m_india_20 m_a56_m_india_21 m_a56_m_india_22 m_a56_m_india_23 m_a56_m_india_24
    m_a56_m_west_01 m_a56_m_west_02 m_a56_m_west_03 m_a56_m_west_04 m_a56_m_west_05 m_a56_m_west_06
    m_a56_m_west_07 m_a56_m_west_08 m_a56_m_west_09 m_a56_m_west_10 m_a56_m_west_11 m_a56_m_west_12
    m_a56_m_west_13 m_a56_m_west_14 m_a56_m_west_15 m_a56_m_west_16 m_a56_m_west_17 m_a56_m_west_18
    m_a56_m_west_19 m_a56_m_west_20 m_a56_m_west_21 m_a56_m_west_22 m_a56_m_west_23 m_a56_m_west_24
    m_artist_glasses m_bookish_civil m_charm_sales m_chubby_merchant m_doctor_clean m_elder_sixty
    m_handsome_casual m_handsome_charm m_honest_tech m_intl_black_chris m_intl_black_muslim m_intl_jp_kenta
    m_intl_kr_minjun m_intl_sea_arun m_intl_white_chris m_intl_white_muslim m_intl_wm_blonde_sporty m_intl_wm_brunette_suit
    m_intl_wm_senior_warm m_m363_local_men_01 m_m363_local_men_02 m_m363_local_men_03 m_m363_local_men_04 m_m363_local_men_05
    m_m363_local_men_06 m_m363_local_men_07 m_m363_local_men_08 m_m363_local_men_09 m_m363_local_men_10 m_m363_local_men_11
    m_m363_local_men_12 m_m363_west_men_01 m_m363_west_men_02 m_m363_west_men_03 m_m363_west_men_04 m_m363_west_men_05
    m_m363_west_men_06 m_m363_west_men_07 m_m363_west_men_08 m_m363_west_men_09 m_m363_west_men_10 m_m363_west_men_11
    m_m363_west_men_12 m_m373_black_charcoal m_m373_black_knit m_m373_black_navy m_m373_black_olive m_m373_black_plum
    m_m373_black_sage m_m373_black_sand m_m373_black_teal m_m373_black_twist m_m373_black_wave m_m390_india_denim
    m_m390_india_sage m_mature_forty m_retro_artisan m_rugged_worker m_senior_scholar m_sport_coach
    m_sporty_handsome m_station_site_worker m_steady_thirty m_sunny_founder m_teen_campus m_tough_boss`.split(/\s+/).forEach((id,i)=>portraitCodes.set(id,'M'+String(i+1).padStart(3,'0')));
  function tone(hex){
    if(!/^#[a-f0-9]{6}$/i.test(hex))return '';
    const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
    if(Math.max(r,g,b)-Math.min(r,g,b)<35)return r<110?'深色':'浅色';
    return r>g&&r>b?'暖色':'冷色';
  }
  function makeoverOptions(actor){
    const engine=portraits(),gender=actor.gender,prefix=gender==='F'?'f_':'m_';
    const before=engine.resolveLook(portraitClone(actor)).templateId;
    const meta={...window.PORTRAIT_SUMMER,...window.PORTRAIT_RETRO};
    const catalogIds=[...new Set([
      ...engine.getTemplatesByGender(gender,actor),
      ...Object.keys(meta)
    ])];
    const candidates=catalogIds.filter(id=>
      id.startsWith(prefix)&&id!==before&&!['f_teen_fresh','m_teen_campus'].includes(id)&&
      engine.resolveLook(portraitClone(actor,id)).templateId===id);
    const ageGap=id=>Number.isFinite(meta[id]?.age)?Math.abs(meta[id].age-actor.age):100;
    candidates.sort((a,b)=>ageGap(a)-ageGap(b));
    return {before,gender,candidates:candidates.map(id=>{
      const m=meta[id]||{},code=portraitCodes.get(id)||id;
      return {id,code,label:m.name||((gender==='F'?'女士':'男士')+'方案 '+code),
        glasses:engine.nativeGlasses(id),hair:m.hair||'',tone:tone(m.top)};
    })};
  }
  function makeoverArt(actor,templateId){
    return portraits().renderPortraitSVG(portraitClone(actor,templateId));
  }
  function loadMakeoverArt(actor,templateId,retry){
    return portraits().loadExactPortrait(portraitClone(actor,templateId),templateId,{retry});
  }
  function preview(actor,key){
    const row=byKey.get(key);
    if(!row||!eligible(actor)||N().actor()?.id!==actor.id)return fail('仅当前可行动的成年角色可办理。');
    if(row.makeover){
      if(!['F','M'].includes(actor.gender)||!portraits())return fail('没有可用的立绘方案。');
      const options=makeoverOptions(actor);
      if(!options.candidates.length)return fail('当前人物没有其他可换的立绘。');
      return {ok:true,row,body:0,stats:[],hasChange:true,...options};
    }
    const p=N().profile(actor.id);
    if(row.selfDescription){
      if(!window.CountyChronicle.data(E().state).adults)return fail('请先开启成人剧情。');
      if(p.m332SelfDescription?.unlocked===true)return fail('已解锁经历自述，可在本人的私密档案免费修改。');
      return {ok:true,body:0,stats:[],hasChange:true,row};
    }
    const body=Math.max(0,Math.min(row.body,B().MAX-B().foundation(actor.id)));
    const stats=Object.entries(row.stats).map(([key,n])=>({key,label:labels[key],gain:Math.max(0,Math.min(n,100-p[key]))}));
    const hasChange=body>0||stats.some(s=>s.gain>0);
    return {ok:true,body,stats,hasChange,row};
  }
  function buy(actorId,key,source,selection){
    const model=N(),e=E(),actor=model.actor();
    if(!actor||actor.id!==actorId||source!==model.walletMode(actorId))return fail('主角或付款钱包已切换，请返回重新确认。');
    const q=preview(actor,key);
    if(!q.ok)return q;
    if(!q.hasChange)return fail('该项目涉及的属性都已到上限，未扣款。');
    if(q.row.makeover&&(!selection||selection.before!==q.before||
       !q.candidates.some(row=>row.id===selection.templateId)))return fail('请选择不同的有效立绘；原立绘变更后需要重新预览。未扣款。');
    if(q.row.makeover&&!portraits().exactPortraitReady(portraitClone(actor,selection.templateId),selection.templateId))
      return fail('所选立绘尚未加载，未扣款。');
    const profile=model.profile(actorId);

    const result=window.M3VenueInvites.saveAction(e,()=>{
      if(!model.pay(q.row.price,actorId,{source}))return fail('当前钱包余额不足，未扣款。');
      if(q.row.makeover){
        profile.recentLooks=[...new Set([q.before,...(profile.recentLooks||[])])].slice(0,12);
        const copies=new Set([actor,...(window.FamilyLife.roster(e).get(actorId)||[])]);
        for(const person of copies)person.look=portraitClone(person,selection.templateId).look;
        B().recordService(actorId,{...q.row,desc:'已更换立绘，未改变属性或关系。'},0,[]);
        return {ok:true,msg:'已支付 ¥20,000，韩式整容的新立绘已生效。'};
      }
      if(q.row.selfDescription){
        profile.m332SelfDescription={unlocked:true,choice:'record'};
        return {ok:true,msg:'已支付 ¥5,000 并解锁「经历自述」。只改变个人档案的自述显示，原有记录、次数及规则均未改变。'};
      }
      const copies=window.FamilyLife.roster(e).get(actorId)||[actor];
      const stats=q.stats.filter(s=>s.gain>0);
      for(const s of stats){
        profile[s.key]+=s.gain;
        for(const p of copies)p[s.key]=profile[s.key];
      }
      B().recordService(actorId,q.row,q.body,stats);
      return {ok:true,msg:'已完成「'+q.row.name+'」，支付 '+q.row.price.toLocaleString('zh-CN',{style:'currency',currency:'CNY',maximumFractionDigits:0})+'。'+
        ['身体值 +'+q.body,...stats.map(s=>s.label+' +'+s.gain)].join('、')+'。'};
    },'存档失败，未扣款；美容项目与个人资料均未变动。');
    if(result.ok&&q.row.makeover)portraits().clearCacheForCharacter(actorId);
    return result;
  }
  function selfDescription(id){
    const actor=N().actor();
    if(actor?.id!==id||!(actor?.age>=18)||!N().playable(actor)||!window.CountyChronicle.data(E().state).adults)return null;
    const saved=E().state.n2?.profiles?.['p:'+id]?.m332SelfDescription;
    return saved?.unlocked===true?(Object.hasOwn(selfLabels,saved.choice)?saved.choice:'record'):null;
  }
  function updateSelfDescription(id,choice){
    if(!selfDescription(id)||!Object.hasOwn(selfLabels,choice))return fail('请用本人身份选择有效的经历自述。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      N().profile(id).m332SelfDescription={unlocked:true,choice};
      return {ok:true,msg:'已保存经历自述。原有统计和规则未改动。'};
    },'存档失败，经历自述未变动。');
  }
  window.M3Beauty=Object.freeze({catalog,preview,buy,makeoverArt,loadMakeoverArt,selfLabels,selfDescription,updateSelfDescription});
})();
