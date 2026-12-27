'use strict';
// A5.103 伴侣约定：和现任伴侣说好的事。各项约定互不影响，随时能停，没做到不罚。
// 记录放在本人的安排台档案 records['p:'+id].pacts；对方一侧由 free() 反查，两个人都算数。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
  const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),bad=msg=>({ok:false,msg});
  const KINDS={
    free:{name:'各玩各的',note:'两个人都可以有自己的往来。发现对方有婚外情，不能拿来当离婚理由，满意度也不会因此下降。'},
    outing:{name:'共同出行',note:'每 3 天一起出门一次，感情 +3，精力 -3。',gap:3,gain:3,energy:3,act:'今天一起出门',line:'你们沿着江边走了一圈，回来时手里多了一袋热栗子。'},
    talk:{name:'定期谈心',note:'每 3 天坐下来聊一次，感情 +2。',gap:3,gain:2,act:'今天坐下来谈心',line:'手机放在一边，你们把这几天没说的话说完了。'},
    pause:{name:'互相暂停',note:'3 天内不提亲密安排。到期一起收尾，感情 +3。',gap:3,gain:3,once:true,act:'到期了，一起收尾',line:'三天到了，你们先笑了出来，说好像也没有那么难。'}
  };
  const record=id=>{const r=S().a5AdultDesk?.records?.['p:'+id];return obj(r)?r:null;};
  function saved(id,kind){
    const r=record(id),x=obj(r?.pacts)?r.pacts[kind]:null;
    if(obj(x))return x;
    // A5.102 及以前只有一项约定，存在 r.pact。
    const old=r?.pact;
    return old?.status==='active'&&old.kind===kind?{on:true,day:old.day,partnerId:old.partnerId,next:old.day+(KINDS[kind].gap||0),hits:0}:null;
  }
  const active=(id,kind,partnerId)=>{const x=saved(id,kind);return Boolean(x?.on===true&&x.partnerId===partnerId);};
  // 任何一方名下有“各玩各的”，对两个人都有效。
  function free(eng,pair){
    const a=pair?.male?.id,b=pair?.female?.id;
    if(!a||!b||eng?.state!==S()||!(pair.male.age>=18&&pair.female.age>=18))return false;
    return active(a,'free',b)||active(b,'free',a);
  }
  function context(){
    const a=N()?.actor?.();
    if(!a||!window.A5AdultDesk?.visible?.(a))return null;
    const partner=window.A5PlayRounds?.currentPartner?.(a.id),mate=partner&&N().lookup(partner.id);
    return {a,pair:partner?.pair,mate:mate&&window.A5AdultDesk.ageOk(mate)?mate:null,married:partner?.kind==='marriage',day:S().day};
  }
  const absent=c=>!N().playable(c.mate)||window.MonasticLife?.isUnavailable?.(E(),c.mate.id)?c.mate.name+'现在不在县城。':
    c.married&&window.MarriageReconciliation?.pending?.(E(),c.pair)?'先处理还没有结束的离婚协商。':'';
  function refusal(c,kind){
    const p=c.mate;
    if(kind==='free'&&(p.openRelationshipPreference===false||p.relationshipConcern==='strict'))return p.name+'很在意这件事，不同意各玩各的。';
    if(kind==='outing'&&p.n2OutingPreference===false)return p.name+'最近不想出门。';
    if(kind==='talk'&&p.n2TalkPreference===false)return p.name+'最近不想多聊。';
    return '';
  }
  const spaceLeft=c=>window.M3PartnerInvites?.spaceUntil?.(c.pair,c.day)||0;
  function edit(id){
    const s=S();
    if(!obj(s.a5AdultDesk))s.a5AdultDesk={};
    if(!obj(s.a5AdultDesk.records))s.a5AdultDesk.records={};
    const all=s.a5AdultDesk.records,r=obj(all['p:'+id])?all['p:'+id]:all['p:'+id]={};
    if(!obj(r.pacts))r.pacts={};
    if(r.pact?.status==='active'&&Object.hasOwn(KINDS,r.pact.kind)){
      r.pacts[r.pact.kind]=saved(id,r.pact.kind);
      r.pact={...r.pact,status:'moved'};
    }
    return r;
  }
  function act(kind,needsMate,run){
    if(!Object.hasOwn(KINDS,kind))return bad('没有这项约定。');
    const c=context();
    if(!c)return bad('满 18 岁并开启成人剧情后，本人才能处理伴侣约定。');
    if(!c.mate)return bad('需要满 18 岁的现任伴侣。');
    const why=needsMate?absent(c):'';if(why)return bad(why);
    return window.M3VenueInvites.saveAction(E(),()=>run(c),'存档未写入，约定没有变化。');
  }
  function gain(c,n){
    const f=c.married?'satisfaction':'affection',was=Number.isFinite(c.pair[f])?c.pair[f]:50;
    c.pair[f]=Math.min(100,was+n);
    return (c.married?'满意度':'好感')+' +'+(c.pair[f]-was);
  }
  function propose(kind){
    return act(kind,true,c=>{
      const x=KINDS[kind],r=edit(c.a.id),old=r.pacts[kind];
      if(kind==='free'?free(E(),c.pair):active(c.a.id,kind,c.mate.id))return bad('这项约定已经在进行中。');
      if(r.pactNo?.[kind]===c.day)return bad(c.mate.name+'今天已经谢绝过，明天可以再谈。');
      if(kind==='outing'&&spaceLeft(c))return bad('暂停期内先不约出行。');
      const no=refusal(c,kind);
      if(no){r.pactNo={...r.pactNo,[kind]:c.day};return {ok:true,refused:true,msg:no+'今天不再提，明天可以再谈。'};}
      if(kind==='pause'){
        c.pair.m317SpaceUntil=Math.max(spaceLeft(c),c.day+x.gap);
        if(c.pair.privateDaily?.day===c.day)c.pair.privateDaily.confirmedIds=[];
        window.PrivatePartnerDaily?.clearRelief?.(c.pair);
        delete c.pair.spouseIntimacyProgress;
      }
      // 停下再订不会提前到期。
      const next=kind==='pause'?c.day+x.gap:Math.max(c.day,old?.partnerId===c.mate.id?Number(old.next)||0:0);
      r.pacts[kind]={on:true,day:c.day,partnerId:c.mate.id,next,hits:Number(old?.hits)||0};
      window.A5AdultDesk.stamp?.(c.a.id,'pact-keep');
      return {ok:true,msg:c.mate.name+'点头了。「'+x.name+'」从今天开始，谁都可以随时停下。'};
    });
  }
  function keep(kind){
    return act(kind,true,c=>{
      const x=KINDS[kind],r=edit(c.a.id),p=r.pacts[kind];
      if(!x.gain||!active(c.a.id,kind,c.mate.id))return bad('这项约定没有在进行中。');
      if(c.day<p.next)return bad('还没到日子，第 '+p.next+' 天再来。');
      const no=refusal(c,kind);if(no)return bad(no);
      if(kind==='outing'&&spaceLeft(c))return bad('暂停期内先不约出行。');
      if(x.energy){
        if(N().getEnergy(c.a.id)<=x.energy)return bad('精力不够，先休息一下。');
        N().setEnergy(c.a.id,N().getEnergy(c.a.id)-x.energy);
      }
      r.pacts[kind]={...p,on:!x.once,next:c.day+x.gap,hits:(Number(p.hits)||0)+1};
      return {ok:true,msg:x.line+' '+gain(c,x.gain)+'。'};
    });
  }
  function stop(kind){
    return act(kind,false,c=>{
      const mine=active(c.a.id,kind,c.mate.id),theirs=kind==='free'&&active(c.mate.id,kind,c.a.id);
      if(!mine&&!theirs)return bad('这项约定没有在进行中。');
      for(const [id,on] of [[c.a.id,mine],[c.mate.id,theirs]])if(on){
        const r=edit(id),p=r.pacts[kind];
        if(kind==='pause'&&c.pair.m317SpaceUntil===p.next)delete c.pair.m317SpaceUntil;
        r.pacts[kind]={...p,on:false};
      }
      return {ok:true,msg:'「'+KINDS[kind].name+'」已经停下，没有人受罚。'};
    });
  }
  // 今天该做的约定，只读。
  function due(){
    const c=context();
    if(!c?.mate||absent(c))return [];
    return Object.keys(KINDS).filter(k=>KINDS[k].gain&&active(c.a.id,k,c.mate.id)&&saved(c.a.id,k).next<=c.day&&!refusal(c,k)&&!(k==='outing'&&spaceLeft(c)));
  }
  function keepAll(){
    const c=context();
    if(!c)return bad('满 18 岁并开启成人剧情后，本人才能处理伴侣约定。');
    if(!c.mate)return bad('需要满 18 岁的现任伴侣。');
    const why=absent(c);if(why)return bad(why);
    const list=due();if(!list.length)return bad('今天没有可完成的伴侣约定。');
    return window.M3VenueInvites.saveAction(E(),()=>{
      const doneNames=[];let totalGain=0;
      for(const k of list){
        const x=KINDS[k],r=edit(c.a.id),p=r.pacts[k];
        if(!x?.gain||!active(c.a.id,k,c.mate.id)||c.day<p.next)continue;
        if(x.energy&&N().getEnergy(c.a.id)<=x.energy)continue;
        if(x.energy)N().setEnergy(c.a.id,N().getEnergy(c.a.id)-x.energy);
        r.pacts[k]={...p,on:!x.once,next:c.day+x.gap,hits:(Number(p.hits)||0)+1};
        const f=c.married?'satisfaction':'affection',was=Number.isFinite(c.pair[f])?c.pair[f]:50;
        c.pair[f]=Math.min(100,was+x.gain);totalGain+=c.pair[f]-was;
        doneNames.push(x.name);
      }
      if(!doneNames.length)return bad('精力不足，暂未能完成今日约定。');
      return {ok:true,msg:'已一键完成 '+doneNames.length+' 项伴侣约定（'+doneNames.join('、')+'）'+(totalGain?' · '+(c.married?'满意度':'好感')+' +'+totalGain:'')+'。'};
    },'存档未写入，约定没有变化。');
  }
  const names=()=>{const c=context();return c?.mate?Object.keys(KINDS).filter(k=>k==='free'?free(E(),c.pair):active(c.a.id,k,c.mate.id)).map(k=>KINDS[k].name):[];};
  function panel(esc){
    const c=context();if(!c?.mate)return '';
    const why=absent(c),ready=due(),activeCount=names().length;
    return '<div class="r489-head"><h3>伴侣约定</h3><span class="r489-pill">进行中 '+activeCount+' / '+Object.keys(KINDS).length+'</span></div><p class="item-desc">两个人都同意才算数。几项可以同时进行，没做到不罚。</p>'+(why?'<p class="item-desc">'+esc(why)+'</p>':'')+
      (ready.length>=2?'<div class="r4-town-batch"><button type="button" class="btn-primary" data-a5-pact-keep-all>一键完成今日 '+ready.length+' 项约定</button></div>':'')+
      '<div class="a5-pact-list">'+Object.entries(KINDS).map(([k,x])=>{
        const on=k==='free'?free(E(),c.pair):active(c.a.id,k,c.mate.id),p=saved(c.a.id,k);
        const state=!on?'未约定':!x.gain?'进行中':ready.includes(k)?'今天可以做':'第 '+p.next+' 天可以做';
        const pillCls=!on?'is-off':ready.includes(k)?'is-ready':'is-on';
        const b=(attr,label,css,off)=>'<button type="button" class="'+css+'" '+attr+'="'+k+'" '+(off?'disabled':'')+'>'+label+'</button>';
        return '<article class="a5-pact-row'+(on?' is-on':'')+(ready.includes(k)?' is-ready':'')+'"><div><div class="r489-qhead"><strong>'+x.name+'</strong><em class="a5-pact-tag '+pillCls+'">'+state+'</em></div>'+(p?.hits?'<small>累计做到 '+p.hits+' 次</small>':'')+'<p>'+x.note+'</p></div><div class="a5-pact-acts">'+
          (on?(ready.includes(k)?b('data-a5-pact-keep',x.act,'btn-primary'):'')+b('data-a5-pact-stop','停下','btn-subtle'):b('data-a5-pact-ask','提出约定','btn-subtle',Boolean(why)))+'</div></article>';
      }).join('')+'</div>';
  }
  window.A5Pact=Object.freeze({KINDS,free,propose,keep,keepAll,stop,due,names,panel});
})();
