'use strict';
(function(){
  const enabled=eng=>window.HouseholdRelations.adults(eng);
  const adult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&
    !['dead','deceased','archived','arrested','ordained'].includes(p.status));
  const disputed=job=>Boolean(job&&(window.GAME_CONFIG.RARE_OCCUPATIONS?.some(c=>(c.controversial||c.careerDisclosure)&&c.name===job)||
    (window.GAME_CONFIG.UNDERWORLD_JOBS||[]).includes(job)));
  const items=eng=>Array.isArray(eng.state.careerDisclosures)?eng.state.careerDisclosures:[];
  const key=(actor,peer,job)=>JSON.stringify([actor,peer,job]);
  const known=(eng,actor,peer)=>actor&&peer?items(eng).find(r=>r?.key===key(actor.id,peer.id,actor.job)):null;
  const exact=(pair,a,b)=>pair?.male?.id===a&&pair.female?.id===b||pair?.male?.id===b&&pair.female?.id===a;
  const modes={auto:[.09,.55,1],normal:[.07,.46,.8],strong:[.16,.70,1.1],very:[.28,.86,1.3],strict:[.40,1,1.5]};
  const mode=p=>window.RelationshipDisclosure.mode(p);
  function context(eng,actorId,peerId,matching=false){
    if(!enabled(eng)||!actorId||!peerId||actorId===peerId)return null;
    for(const [slot,stage] of [['marriages','married'],['dating','dating']]){
      const pair=(eng.state[slot]||[]).find(p=>exact(p,actorId,peerId)&&(stage!=='married'||!eng.isMarriageArchived(p)));
      if(!pair||![pair.male,pair.female].every(adult))continue;
      const actor=pair.male.id===actorId?pair.male:pair.female;
      return {actor,peer:pair.male.id===peerId?pair.male:pair.female,pair,stage};
    }
    if(!matching)return null;
    const actor=(eng.state.members||[]).find(p=>p?.id===actorId&&p.status==='single');
    const peer=(eng.state.members||[]).find(p=>p?.id===peerId&&p.status==='single');
    if(!adult(actor)||!adult(peer)||window.FamilyLife.related(eng,actorId,peerId)||
      [actor,peer].some(p=>p.exes?.some(x=>x?.id===(p===actor?peerId:actorId)||x?.personId===(p===actor?peerId:actorId))))return null;
    return {actor,peer,pair:null,stage:'match'};
  }
  function profileContext(eng,actorId){
    for(const pairs of [eng.state.marriages,eng.state.dating])for(const p of pairs||[]){
      const peerId=p.male?.id===actorId?p.female?.id:p.female?.id===actorId?p.male?.id:null;
      const c=peerId&&context(eng,actorId,peerId);
      if(c)return c;
    }
    const {selectedMaleId:a,selectedFemaleId:b}=eng.state;
    return a===actorId||b===actorId?context(eng,actorId,a===actorId?b:a,true):null;
  }
  const clamp=n=>Math.max(0,Math.min(100,n));
  const drop=(n,d)=>clamp((Number.isFinite(n)?n:60)-d);
  function affect(eng,c,fromRadio,rng){
    const preference=mode(c.peer);
    if(preference==='easy')return {impact:0,pending:false,separated:false};
    const [low,high,scale]=modes[preference]||modes.auto;
    const impact=Math.round((fromRadio?24:8)*scale);
    if(c.stage==='match')return {impact,pending:false,separated:false};
    const married=c.stage==='married',main=married?'satisfaction':'affection';
    c.pair[main]=drop(c.pair[main],impact);
    c.pair.compatibility=drop(c.pair.compatibility,Math.round(impact*.6));
    c.peer.trust=drop(c.peer.trust,Math.round(impact*.65));
    if(married){
      eng.ensureMarriagePatience?.(c.pair);
      const role=c.pair.male.id===c.peer.id?'male':'female';
      if(c.pair.spousePatience)c.pair.spousePatience[role]=drop(c.pair.spousePatience[role],Math.ceil(impact*.55));
    }
    const risk=fromRadio?high:low;
    const separation=preference==='strict'&&fromRadio||rng()<Math.min(1,risk+(c.pair[main]<35?.12:0));
    if(!separation)return {impact,pending:false,separated:false};
    if(married)return {impact,pending:window.MarriageReconciliation.request(eng,c.pair,c.peer,{kind:'career'}),separated:false};
    const separated=Boolean(eng.breakupDating?.(c.pair.id,'职业信息风波后分手',false)?.ok);
    return {impact,pending:false,separated};
  }
  function record(eng,c,setting,rng){
    const k=key(c.actor.id,c.peer.id,c.actor.job);
    const prior=known(eng,c.actor,c.peer);
    if(prior&&prior.state!=='hidden')return {ok:false,msg:'对方已知情，不能重新隐瞒或重复告知。'};
    if(setting==='hidden'&&prior)return {ok:false,msg:'这项职业已设为暂不告知。'};
    const row={key:k,id:prior?.id||'career_notice_'+eng.uid++,actorId:c.actor.id,peerId:c.peer.id,
      job:c.actor.job,state:setting,stage:c.stage,day:eng.state.day};
    eng.state.careerDisclosures=[...items(eng).filter(r=>r?.key!==k),row];
    if(setting==='hidden'){if(c.stage==='match')eng.getOrInitBond(c.actor.id,c.peer.id);eng.saveGame();return {ok:true,msg:'已设为暂不告知当前对象。若被八卦电台播出，关系风险更高。'};}
    const out=affect(eng,c,setting==='exposed',rng);row.impact=out.impact;
    const suffix=out.pending?' 婚姻等待处理县城来信。':out.separated?' 交往关系已结束。':
      out.impact?(c.stage==='match'?' 相亲评分受到影响。':' 对方知情后，关系数值下降。'):' 对方毫不介意，关系数值不变。';
    eng.saveGame();
    return {ok:true,...out,msg:(setting==='exposed'?'职业记录已由电台曝光。':'已主动告知当前对象。')+suffix};
  }
  function set(eng,actorId,peerId,setting,rng=Math.random){
    const {selectedMaleId:a,selectedFemaleId:b}=eng.state;
    const c=context(eng,actorId,peerId,(a===actorId&&b===peerId)||(a===peerId&&b===actorId));
    if(!c||!disputed(c.actor.job)||!['hidden','disclosed'].includes(setting))return {ok:false,msg:'这对人物没有可登记告知意愿的争议职业。'};
    return record(eng,c,setting,rng);
  }
  function radioCases(eng,area){
    if(!enabled(eng))return [];
    return items(eng).filter(r=>r?.state==='hidden'&&disputed(r.job)).flatMap(r=>{
      const c=context(eng,r.actorId,r.peerId,r.stage==='match'&&Object.hasOwn(eng.state.pairBonds||{},eng.getPairKey(r.actorId,r.peerId)));
      if(!c||c.actor.job!==r.job||c.actor.district!==area)return [];
      return [{id:r.id,actor:c.actor,job:r.job,context:c}];
    });
  }
  function expose(eng,area,id,rng=Math.random){
    const c=radioCases(eng,area).find(x=>x.id===id)?.context;
    return c?record(eng,c,'exposed',rng):{ok:false,msg:'这项职业消息已处理，未扣费。'};
  }
  function matchImpact(eng,viewer,target){
    const row=known(eng,target,viewer);
    return row&&row.state!=='hidden'&&mode(viewer)!=='easy'?row.impact||0:0;
  }
  function markup(eng,c,esc,feedback=''){
    if(!c||!disputed(c.actor.job))return '';
    const r=known(eng,c.actor,c.peer),finish=r?.state==='disclosed'||r?.state==='exposed';
    return `<details class="profile-fold county-plan" data-career-disclosure ${feedback?'open':''}>
      <summary>职业告知 · ${esc(c.actor.name)} → ${esc(c.peer.name)}</summary>
      <p class="item-desc">${esc(c.actor.job)} · ${finish?(r.state==='disclosed'?'本人已告知':'已被电台曝光'):r?'暂不告知':'尚未选择'}</p>
      <div class="county-choices">${finish?'':`<button class="btn-subtle btn-xs" type="button" data-career-choice="disclosed" data-career-actor="${esc(c.actor.id)}" data-career-peer="${esc(c.peer.id)}">主动告知伴侣</button>
        <button class="btn-subtle btn-xs" type="button" data-career-choice="hidden" data-career-actor="${esc(c.actor.id)}" data-career-peer="${esc(c.peer.id)}" ${r?'disabled':''}>暂不告知</button>`}</div>
      <p class="item-desc" role="status">${esc(feedback||'仅针对这位对象。主动告知风险较小，隐瞒被电台曝光时后果更重。')}</p>
    </details>`;
  }
  window.CareerDisclosure={disputed,known,context,profileContext,set,radioCases,expose,matchImpact,markup};
})();
