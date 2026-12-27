'use strict';
// A5.147 传给下一代：由成年子女接着当主角，继承存款、房产、店铺、口碑和人脉。可到年龄自动交接，也可随时手动交接。
(() => {
  const E=()=>window.GameEngine,N=()=>window.N2,fail=msg=>({ok:false,msg});
  const KEEP=10000,TOP=1e9,SHARE=.6,AGES=[0,50,55,60,65,70,80,90];
  const whole=n=>Number.isSafeInteger(n)&&n>0?n:0,cash=n=>'¥'+Number(n||0).toLocaleString('zh-CN');
  const saved=(e,id)=>e?.state?.n2?.profiles?.['p:'+id];
  // on 默认开启：到了扮演年龄上限就自动交接；at 为提前交接的年龄，0 表示不提前。
  function config(p){
    const r=p?.a5Legacy&&typeof p.a5Legacy==='object'?p.a5Legacy:{};
    return {...r,on:r.on!==false,at:AGES.includes(r.at)?r.at:0,heir:typeof r.heir==='string'?r.heir:'',acts:whole(r.acts),gen:whole(r.gen)||1};
  }
  // 能接班的子女：年满 18 岁、档案可见。还住在家里的，交接时才独立登记。
  function heirs(e,id){
    const F=window.FamilyLife;if(!id||!F)return [];
    return F.forParent(e,id).map(row=>{
      const st=F.status(e,row);if(!st.adult)return null;
      const person=st.grown?F.personFor(e,st.grown):null;
      if(person&&(!N().playable(person)||window.A5Residents?.canAct?.(e,person)===false||window.MonasticLife?.isUnavailable?.(e,person.id)))return null;
      return {key:row.key,person,name:person?.name||row.child.nickname||'孩子',age:person?.age||Math.floor(F.age(e,row.child)/12),edu:person?.edu||'',job:person?.job||'',cash:person?whole(saved(e,person.id)?.personalBalance):0};
    }).filter(Boolean).sort((a,b)=>b.age-a.age||a.key.localeCompare(b.key));
  }
  const chosen=(e,id)=>{const list=heirs(e,id),want=config(saved(e,id)).heir;return list.find(h=>h.key===want)||list[0]||null;};
  const mates=(e,id)=>new Set([...(e.state.marriages||[]).filter(m=>!e.isMarriageArchived(m)),...(e.state.dating||[])].filter(r=>[r?.male?.id,r?.female?.id].includes(id)).flatMap(r=>[r.male.id,r.female.id])
    .concat((window.PrivateCompanion?.linked?.(e,id)||[]).map(x=>x.person?.id)));
  // 只算账，不改存档；页面预览和真正交接用同一份。
  function estate(e,fromId,heirId,gone=false){
    const s=e.state,p=saved(e,fromId)||{},q=saved(e,heirId)||{},H=window.R4Housing,R=window.A5Rental,homes=H.homes;
    const mine=H.read(p),theirs=H.read(q),own=mine?.mode==='own',better=own&&(theirs?.mode!=='own'||homes[mine.home].buy>homes[theirs.home].buy);
    const units=[...R.read(q)],sold=[];
    const add=(type,start=0,end=false,net=0)=>{if(units.length<R.MAX)units.push({id:Math.max(0,...units.map(x=>x.id))+1,type,paid:homes[type].buy,net,start,end});else sold.push(Math.floor(homes[type].buy*.9));};
    // 换下来的自住房按当年买价：原价的收作出租房，早年低价买的按置换价折现。
    const spare=better?(theirs?.mode==='own'?theirs:null):own?mine:null;
    if(spare){if(spare.paid===homes[spare.home].buy)add(spare.home);else sold.push(Math.floor(spare.paid*.6));}
    for(const h of R.read(p))add(h.type,h.start,h.end,h.net);
    const has=whole(p.personalBalance),keep=gone?0:Math.min(KEEP,has),total=has-keep+sold.reduce((n,x)=>n+x,0),room=TOP-whole(q.personalBalance),money=Math.min(total,room);
    const shops=p.r4Enterprise87&&typeof p.r4Enterprise87==='object'?p.r4Enterprise87:{},had=window.R4Enterprise.read(q),moved=Object.keys(window.R4Enterprise.read(p)).filter(k=>!Object.hasOwn(had,k));
    const acts=Math.floor((window.M3TownEffects?.acts?.(e,fromId)||0)/2),skip=mates(e,fromId),ties=[];
    for(const [key,value] of Object.entries(s.n2?.rapport||{})){
      let pair;try{pair=JSON.parse(key);}catch{continue;}
      if(!Array.isArray(pair)||pair.length!==2||!pair.includes(fromId))continue;
      const other=pair[0]===fromId?pair[1]:pair[0],gain=Math.floor(Number(value)*SHARE);
      if(other===heirId||skip.has(other)||!(gain>0))continue;
      ties.push([other,gain]);
    }
    return {keep:keep+total-money,money,home:better?mine:null,units:units.slice(0,R.MAX),unitsAdded:units.length-R.read(q).length,sold,shops:moved,shopData:shops,acts,ties,skill:Math.min(5,whole(p.county65?.skill))};
  }
  function adopt(e,person,key){
    const s=e.state;
    if(!N().lookup(person.id)){
      for(const list of Object.values(s.sceneCandidates||{}))if(Array.isArray(list)){const i=list.findIndex(p=>p?.id===person.id);if(i>=0)list.splice(i,1);}
      s.members=[Object.assign(person,{status:person.status||'single',greeted:true,knownMainTrait:true,source:'接过家业'}),...(s.members||[])];
      window.FamilyLife.markRegistered(e,person.id);
      window.R4Index?.invalidate?.(e);
    }
    return N().lookup(person.id);
  }
  // 真正交接。只改内存，由调用者负责保存和回滚。
  function pass(e,key,{gone=false,auto=false}={}){
    const s=e.state,fromId=s.n2?.actorId,p=saved(e,fromId),fromName=s.n2?.actorName||N().lookup(fromId)?.name||'长辈';
    if(!fromId||!p)return fail('请先选择当前人物。');
    const row=heirs(e,fromId).find(h=>h.key===key);if(!row)return fail('这位子女现在不能接班。');
    if(!row.person){
      const out=window.FamilyLife.choose(e,key,'leave',null,{save:false});if(!out.ok)return out;
    }
    const grown=window.FamilyLife.byKey(e,key),raw=window.FamilyLife.personFor(e,grown);
    if(!raw)return fail('这位子女的档案尚未就绪，暂不能接班。');
    const b=adopt(e,raw,key);
    if(!b||!N().playable(b))return fail('这位子女现在不能接班。');
    const q=N().profile(b.id),g=estate(e,fromId,b.id,gone),was=[p.personalBalance,q.personalBalance];
    p.personalBalance=g.keep;q.personalBalance=whole(q.personalBalance)+g.money;
    window.R4DailyPanel?.note(p,was[0],p.personalBalance,'legacy77');window.R4DailyPanel?.note(q,was[1],q.personalBalance,'legacy77');
    if(g.home){q.r4Housing88={...p.r4Housing88};}
    if(window.R4Housing.read(p)?.mode==='own')delete p.r4Housing88;
    if(g.unitsAdded>0||g.units.length)q.rental75=g.units;
    delete p.rental75;
    if(g.shops.length){
      q.r4Enterprise87={...(q.r4Enterprise87||{}),...Object.fromEntries(g.shops.map(k=>[k,g.shopData[k]]))};
      p.r4Enterprise87=Object.fromEntries(Object.entries(g.shopData).filter(([k])=>!g.shops.includes(k)));
    }
    const skill=Math.max(whole(q.county65?.skill),g.skill);if(skill)q.county65={...(q.county65||{}),skill};
    const table=s.n2.rapport||={};
    for(const [other,gain] of g.ties){const k=JSON.stringify([b.id,other].sort());table[k]=Math.max(Number(table[k])||0,gain);}
    const got={money:g.money,homes:(g.home?1:0)+Math.max(0,g.unitsAdded),shops:g.shops.length,acts:g.acts,ties:g.ties.length};
    // 接班人已经过了约定年龄时改为到上限再交接，避免马上又传一代。
    q.a5Legacy={...config(q),on:config(p).on,at:config(p).at>b.age?config(p).at:0,heir:'',acts:Math.max(config(q).acts,g.acts),gen:Math.max(whole(config(q).gen),config(p).gen+1),from:{name:fromName,day:s.day,got}};
    p.a5Legacy={...config(p),heir:'',acts:0,to:{name:b.name,day:s.day}};
    // 托管设置跟着交接，挂机不会断；自由模式要由新主角自己开启。
    const plans=s.autoPlans,plan=plans?.['p:'+fromId]||s.a5AutoPlay;
    if(plan?.enabled){
      s.autoPlans={...(plans||{}),['p:'+b.id]:{...plan,free:false,log:[],reports:[],net:0,lastDay:0},['p:'+fromId]:{...plan,enabled:false}};delete s.a5AutoPlay;
      if(auto&&plan.pauseMajor)e._autoPauseDay=s.day;
    }
    s.n2.actorId=b.id;s.n2.actorName=b.name;s.n2.legacy={from:fromId,to:b.id,day:s.day};
    const text=fromName+'把家业传给了'+b.name+'：'+said(got)+'。';
    e.addHandbook?.('传给下一代',text);
    const ui=window.GameUI;if(ui){ui.pendingDateReport=null;ui.manageSubTab='todo';}
    if(auto&&!e.fastForwarding)e.emit?.('toast',{type:'gold',text});
    return {ok:true,msg:text,from:fromId,to:b.id};
  }
  const said=g=>['存款 '+cash(g.money),g.homes&&'房产 '+g.homes+' 处',g.shops&&'店铺 '+g.shops+' 家',g.acts&&'口碑资历 '+g.acts,g.ties&&'人脉 '+g.ties+' 位'].filter(Boolean).join('、');
  // 自动交接。没有成年子女、或玩家关掉了，就返回 false，照原来的规则处理。
  function auto(e,gone=false){
    const id=e.state.n2?.actorId,p=saved(e,id);if(!id||!p||!config(p).on)return false;
    const next=chosen(e,id);return Boolean(next&&pass(e,next.key,{gone,auto:true}).ok);
  }
  // 每个时段开始时看一眼是否到了约定的年龄。
  function due(e){
    const id=e.state.n2?.actorId,c=config(saved(e,id));if(!id||!c.on||!c.at)return false;
    const a=e.findCharacterTarget?.(id)?.char;return Boolean(a&&a.age>=c.at&&auto(e));
  }
  const died=(e,id)=>e.state.n2?.actorId===id&&auto(e,true);
  // 托管和挂机用来认出“主角换成了接班的孩子”，不当成玩家手动切换。
  const follows=(e,id)=>{const r=e.state.n2?.legacy;return Boolean(r&&r.from===id&&r.to===e.state.n2.actorId&&e.state.day-r.day<=1);};
  function setup(patch){
    const e=E(),a=N().actor();if(!a||N().selectedId()!==a.id)return fail('请先选择当前人物。');
    if('at' in patch&&!AGES.includes(patch.at))return fail('请选择列出的年龄。');
    if(patch.heir&&!heirs(e,a.id).some(h=>h.key===patch.heir))return fail('这位子女现在不能接班。');
    const p=N().profile(a.id);
    return window.M3VenueInvites.saveAction(e,()=>{p.a5Legacy={...config(p),...patch};return {ok:true,msg:'已保存。'};},'保存失败，设置没有变化。');
  }
  function handover(key){
    const e=E(),a=N().actor();if(!a||N().selectedId()!==a.id)return fail('请先选择当前人物。');
    if(e.fastForwarding||e.deferBatchSave)return fail('正在结算，请稍后再交接。');
    return window.M3VenueInvites.saveAction(e,()=>pass(e,key),'保存失败，没有交接，什么都没有变。');
  }
  function summary(){
    const e=E(),a=N().actor();if(!a)return '';
    const c=config(saved(e,a.id)),next=chosen(e,a.id),gen=c.gen>1?'第 '+c.gen+' 代 · ':'';
    return gen+(next?'接班人 '+next.name+(c.on?c.at?' · '+c.at+' 岁自动交接':' · 自动交接':' · 手动交接'):'还没有成年子女');
  }
  const upTo=(e,a)=>e.isSandbox?.()?window.A5Residents?.maxAge?.(e,a.id)||71:0;
  function render(body,ui,note='',sure=false){
    const e=E(),a=N().actor(),esc=ui.escapeAttr,s=e.state;
    if(!a){body.innerHTML='<p>请先选择当前人物。</p>';return;}
    const p=N().profile(a.id),c=config(p),list=heirs(e,a.id),next=chosen(e,a.id),limit=upTo(e,a),bind=window.A5View.controls(body,()=>E().state===s&&N().selectedId()===a.id&&s.day===day),day=s.day;
    const g=next&&estate(e,a.id,next.person?.id||''),homes=window.R4Housing.homes,kids=window.FamilyLife.forParent(e,a.id).length;
    const rows=g?[
      ['存款',cash(g.money)+(g.keep?'，'+a.name+'自己留 '+cash(g.keep)+' 养老':'')],
      ['房产',[g.home&&'自住的'+homes[g.home.home].name+'，家具一起',g.unitsAdded>0&&'出租房 '+g.unitsAdded+' 套',g.sold.length&&g.sold.length+' 套放不下，折现已算进存款'].filter(Boolean).join('；')||'没有可以传下去的房产'],
      ['店铺',g.shops.length?g.shops.length+' 家，库存和员工照旧':'没有可以传下去的店铺'],
      ['口碑',g.acts?'带走一半资历，相当于上班或登台 '+g.acts+' 次':'还没有攒下资历'],
      ['人脉',g.ties.length?g.ties.length+' 位熟人，熟悉度按六成算':'还没有熟人']]:[];
    const heirMeta=h=>h.person?[h.edu,h.job,h.cash?'自有 '+cash(h.cash):'已独立'].filter(Boolean).join(' · '):'还住在家里';
    body.innerHTML='<section class="a5-free a5-legacy"><p role="status" data-legacy-msg>'+esc(note)+'</p><h3>传给下一代'+(c.gen>1||c.from?'<span class="a5-legacy-gen">第 '+c.gen+' 代</span>':'')+'</h3>'+
      (c.from?'<p class="a5-free-last">第 '+Number(c.from.day)+' 天从'+esc(c.from.name)+'手里接过家业：'+esc(said(c.from.got||{}))+'。</p>':'')+
      '<p class="item-desc">选一位成年子女接着玩。'+esc(a.name)+'会留在县城，成为家里的长辈，之后仍可以在选人物里切回来。</p>'+
      '<h4>谁来接班</h4>'+(list.length?'<div class="a5-free-guests">'+list.map(h=>'<label class="county-opt"><input type="radio" name="legacy-heir" data-legacy-heir="'+esc(h.key)+'" '+(h.key===next.key?'checked':'')+'>'+(h.person?window.A5Free?.face?.(h.person)||'':'<i class="a5-seal" aria-hidden="true">子</i>')+'<span>'+esc(h.name)+'<small>'+h.age+' 岁 · '+esc(heirMeta(h))+'</small></span></label>').join('')+'</div>':
        '<p class="item-desc">'+(kids?'孩子还没满 18 岁，长大后就会出现在这里。':'还没有子女。成家生子后，孩子满 18 岁就能接班。')+'</p>')+
      '<h4>自动交接</h4><label class="county-opt"><input type="checkbox" data-legacy-on '+(c.on?'checked':'')+'><span>到了年龄自动交给接班人<small>没有指定时，由最年长的成年子女接手。全自动人生会接着运行</small></span></label>'+
      (c.on?window.A5Look.seg('data-legacy-at','什么时候交接',AGES.filter(n=>!n||!limit||n<limit).map(n=>[String(n),n?n+' 岁':limit?'到 '+limit+' 岁上限':'离世时']),String(c.at),esc):'<p class="item-desc">'+(limit?'到 '+limit+' 岁会结束扮演，需要重新选择人物。':'不会自动交接。')+'</p>')+
      (g?'<h4>'+esc(next.name)+'会接到什么</h4><dl class="a5-legacy-list">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'+
        '<label class="county-opt"><input type="checkbox" data-legacy-sure '+(sure?'checked':'')+'><span>想好了，现在就交接<small>交接后不能自动退回</small></span></label><button type="button" class="btn-primary" data-legacy-go '+(sure?'':'disabled')+'>传给'+esc(next.name)+'，接着玩</button>':'')+'</section>';
    const save=patch=>render(body,ui,setup(patch).msg);
    bind('[data-legacy-heir]','onchange',x=>save({heir:x.dataset.legacyHeir}));
    bind('[data-legacy-on]','onchange',x=>save({on:x.checked}));
    bind('[data-legacy-at]','onclick',x=>save({at:Number(x.dataset.freeplayPick)}));
    bind('[data-legacy-sure]','onchange',x=>{body.querySelector('[data-legacy-go]').disabled=!x.checked;});
    bind('[data-legacy-go]','onclick',x=>{
      if(!body.querySelector('[data-legacy-sure]').checked)return;
      x.disabled=true;const r=handover(next.key);
      if(!r.ok){render(body,ui,r.msg);return;}
      ui.renderAll();window.A5AutoPlay?.syncFloat?.();window.M3Desk.open('legacy');ui.toast(r.msg,'gold');
    });
  }
  window.A5Legacy=Object.freeze({AGES,config,heirs,chosen,estate,handover,setup,auto,due,died,follows,summary,render});
})();
