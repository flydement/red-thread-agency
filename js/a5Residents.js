'use strict';
// A5.63 沙盒：人口与离开。人数上限、意外离世、搬离县城，以及没有选项的场景默认是否使用安全措施。
// 全部只在测试档生效，默认都不改变原来的玩法；正式档既不读也不写。
(() => {
  const ui=window.GameUI,E=()=>window.GameEngine,LOG=20,PICKS=12,MAX=5000,PER=6;
  const FULL='沙盒人数已到上限，不再新增邻居。可在沙盒工具箱「人口与离开」里调高。';
  const HOW={person:'个人搬离',family:'全家搬离',any:'随机'};
  const num=(v,max)=>Number.isSafeInteger(v)&&v>=0?Math.min(max,v):0;
  const ids=v=>[...new Set((Array.isArray(v)?v:[]).filter(x=>typeof x==='string'))].slice(0,PICKS);
  function config(e=E()){
    const r=e.state.a5Residents&&typeof e.state.a5Residents==='object'?e.state.a5Residents:{},part=x=>({on:x?.on===true,rate:num(x?.rate,100),picks:ids(x?.picks)});
    return {guard:r.guard!==false,cap:num(r.cap,MAX),death:part(r.death),move:{...part(r.move),how:Object.hasOwn(HOW,r.move?.how)?r.move.how:'person'},
      log:(Array.isArray(r.log)?r.log:[]).filter(x=>x&&typeof x.text==='string').slice(0,LOG)};
  }
  const active=e=>Boolean(e?.isSandbox?.());

  /* ---------- 安全措施 ---------- */
  // 诊所绝育、药店避孕一律算使用；天生绝育不算，只看当次。asked 为空表示这个场景没有让玩家选。
  function unsafe(e,people,asked){
    if(!active(e))return asked===true;
    if(people.length<2||people.some(p=>window.N2?.contracepted(p.id,e.state)))return false;
    return asked===undefined?!config(e).guard:asked===true;
  }

  /* ---------- 人数上限 ---------- */
  function census(e){
    const s=e.state,known=new Set(window.FamilyLife.roster(e).keys()),street=new Set(),guests=new Set();
    for(const p of s.walkIns||[])if(p?.id&&!known.has(p.id))guests.add(p.id);
    for(const rows of Object.values(s.sceneCandidates||{}))for(const p of rows||[])if(p?.id&&!known.has(p.id)&&!guests.has(p.id))street.add(p.id);
    return {known,guests,street,total:known.size+guests.size+street.size};
  }
  // 还能新增几人。换掉今日来客或某个街区的路人时，先把原来的人腾出来。
  function room(e,replacing=''){
    const cap=active(e)?config(e).cap:0;if(!cap)return Infinity;
    const c=census(e);let n=cap-c.total;
    if(replacing==='walkIns')n+=c.guests.size;
    else if(replacing)n+=new Set((e.state.sceneCandidates?.[replacing]||[]).map(p=>p?.id).filter(id=>c.street.has(id))).size;
    return Math.max(0,n);
  }
  function stay(e,previous,kept){
    const known=window.FamilyLife.roster(e),have=new Set(kept.map(p=>p.id));
    return previous.filter(p=>p?.id&&!have.has(p.id)&&!known.has(p.id)&&!p.familyLifeKey&&!window.MonasticLife?.isUnavailable(e,p.id));
  }

  /* ---------- 离世与搬离 ---------- */
  const spouseOf=(e,id)=>{const m=(e.state.marriages||[]).find(m=>m&&!e.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(id));return m?(m.male.id===id?m.female:m.male):null;};
  function candidates(e=E()){
    const me=e.state.n2?.actorId;
    return [...window.FamilyLife.roster(e).values()].map(x=>x[0]).filter(p=>p?.id&&p.id!==me&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&!['dead','deceased','archived','arrested','ordained'].includes(p.status));
  }
  const pick=(rows,rng)=>rows[Math.min(rows.length-1,Math.floor(rng()*rows.length))];
  function leave(e,id,kind,how,rng){
    const spouse=spouseOf(e,id),together=kind==='moved'&&(how==='family'||how==='any'&&rng()<.5);
    if(together&&spouse?.id===e.state.n2?.actorId)return null;
    const p=candidates(e).find(x=>x.id===id);if(!p)return null;
    const out=window.MonasticLife.depart(e,id,kind,{together});if(!out.ok)return null;
    const text=kind==='dead'?p.name+'（'+p.age+' 岁）因意外离世。'+(spouse?spouse.name+'以丧偶身份重新登记。':''):
      out.family?out.names.join('和')+'一家搬离了县城'+(out.kids?'，带走 '+out.kids+' 名未成年子女':'')+'。':
      p.name+'独自搬离了县城'+(spouse?'，与'+spouse.name+'离婚':'')+'，断绝了这里的全部关系。';
    return {day:e.state.day,kind,text};
  }
  // 新的一天结算完之后调用：先处理指定人物，再按概率随机一人。
  function dawn(e,rng=Math.random){
    if(!active(e))return 0;const c=config(e);if(!c.death.on&&!c.move.on)return 0;
    const done=[];
    for(const [part,kind] of [[c.death,'dead'],[c.move,'moved']]){
      if(!part.on)continue;
      for(const id of part.picks){const r=leave(e,id,kind,part.how,rng);if(r)done.push(r);}
      part.picks=part.picks.filter(id=>candidates(e).some(p=>p.id===id)||id===e.state.n2?.actorId);
      if(part.rate&&rng()*100<part.rate){
        const me=e.state.n2?.actorId,rows=candidates(e).filter(p=>!(part.how==='family'&&spouseOf(e,p.id)?.id===me));
        const r=rows.length&&leave(e,pick(rows,rng).id,kind,part.how,rng);if(r)done.push(r);
      }
    }
    e.state.a5Residents={...c,log:[...done.slice().reverse(),...c.log].slice(0,LOG)};
    for(const r of done){
      e.addHandbook(r.kind==='dead'?'意外离世':'搬离县城',r.text);
      if(!e.fastForwarding)e.emit('toast',{type:'info',text:r.text});
    }
    return done.length;
  }
  function setup(patch){
    const e=E();if(!active(e))return {ok:false,msg:'只在沙盒里可用。'};
    const c=config(e),next={...c,...patch,death:{...c.death,...patch.death},move:{...c.move,...patch.move}};
    const bad=[next.death.rate,next.move.rate].some(n=>!Number.isSafeInteger(n)||n<0||n>100);
    if(bad)return {ok:false,msg:'概率请填 0 到 100 的整数。'};
    if(!Number.isSafeInteger(next.cap)||next.cap<0||next.cap>MAX)return {ok:false,msg:'人数请填 0 到 '+MAX+' 的整数，0 表示不限。'};
    if([next.death,next.move].some(x=>x.picks.length>PICKS))return {ok:false,msg:'每项最多指定 '+PICKS+' 位。'};
    e.state.a5Residents=next;const out=e.saveSandboxChanges({ok:true,msg:'已保存。'});
    return out?.ok===false?out:{ok:true,msg:'已保存。'+(patch.death||patch.move?'第二天生效。':'')};
  }

  /* ---------- 沙盒工具箱里的面板 ---------- */
  let view={death:{q:'',page:0},move:{q:'',page:0}},opened=false;
  function picker(e,c,key){
    const esc=ui.escapeAttr,v=view[key],q=v.q.trim(),all=candidates(e).filter(p=>!q||String(p.name).includes(q));
    const chosen=c[key].picks,rows=all,pages=Math.max(1,Math.ceil(rows.length/PER)),page=v.page=Math.min(v.page,pages-1);
    const tag=p=>{const m=spouseOf(e,p.id);return p.age+' 岁 · '+(m?'配偶 '+m.name:'未婚或单身');};
    return '<input type="search" data-res-find="'+key+'" value="'+esc(v.q)+'" placeholder="搜姓名，按回车" aria-label="搜索要指定的人物">'+
      '<div class="a5-free-guests">'+(rows.slice(page*PER,page*PER+PER).map(p=>'<label class="county-opt"><input type="checkbox" data-res-pick="'+key+'" value="'+esc(p.id)+'" '+(chosen.includes(p.id)?'checked':'')+'>'+(window.A5Free?.face?.(p)||'')+'<span>'+esc(p.name)+'<small>'+esc(tag(p))+'</small></span></label>').join('')||'<p class="item-desc">没有找到。</p>')+'</div>'+
      (pages>1?'<div class="a5-free-page"><button type="button" class="btn-subtle" data-res-page="'+key+'" value="'+(page-1)+'" '+(page?'':'disabled')+'>上一页</button><span>'+(page+1)+' / '+pages+'</span><button type="button" class="btn-subtle" data-res-page="'+key+'" value="'+(page+1)+'" '+(page<pages-1?'':'disabled')+'>下一页</button></div>':'')+
      '<p class="item-desc">已指定：'+(chosen.map(id=>esc(window.N2.lookup(id)?.name||'')).filter(Boolean).join('、')||'无')+'</p>';
  }
  function render(el,note=''){
    const e=E(),c=config(e),n=census(e),esc=ui.escapeAttr;
    const part=(key,name,tip,extra='')=>'<h4>'+name+'</h4><label class="county-opt"><input type="checkbox" data-res-on="'+key+'" '+(c[key].on?'checked':'')+'> 开启'+name+'<small>'+tip+'</small></label>'+
      (c[key].on?extra+'<label class="n2-label">每天随机发生的概率（%，0 为只处理指定人物）<input type="number" inputmode="numeric" min="0" max="100" step="1" data-res-rate="'+key+'" value="'+c[key].rate+'"></label><p class="item-desc">指定人物（可多选，第二天一定发生）</p>'+picker(e,c,key):'');
    el.innerHTML='<summary>人口与离开</summary><p role="status" class="item-desc" data-res-msg>'+esc(note)+'</p>'+
      '<h4>安全措施</h4><label class="county-opt"><input type="checkbox" data-res-guard '+(c.guard?'checked':'')+'> 默认使用安全措施<small>用于没有让你选择的场景，只影响次数记录</small></label>'+
      '<p class="item-desc">诊所绝育、药店避孕都算「使用安全措施」。天生绝育不算，按当次实际有没有用来记；同样不会怀孕。</p>'+
      '<h4>人物数量</h4><label class="n2-label">人数上限（0 为不限）<input type="number" inputmode="numeric" min="0" max="'+MAX+'" step="1" data-res-cap value="'+c.cap+'"></label>'+
      '<p class="item-desc">现在 '+n.total+' 人：已登记 '+n.known.size+'，街上 '+n.street.size+'，今日来客 '+n.guests.size+'。到了上限就不再新增邻居，已有的人不会减少；子女出生和成年独立不受限制，沙盒里手动生成人物也不受限制。</p>'+
      part('death','意外离世','第二天生效。伴侣转为丧偶，未成年子女由另一位家长照顾')+
      part('move','搬离县城','第二天生效。离开的人不会再出现','<label class="n2-label">搬离方式<select data-res-how>'+Object.entries(HOW).map(([k,v])=>'<option value="'+k+'" '+(k===c.move.how?'selected':'')+'>'+v+'</option>').join('')+'</select></label><p class="item-desc">'+(
        {person:'个人搬离：主动分手、离婚，断绝全部关系，孩子留给另一位家长。',family:'全家搬离：夫妻带未成年子女一起走，不离婚；与其他人的关系全部结束。未婚的人独自搬走。',any:'每次在个人和全家之间随机。'}[c.move.how])+'</p>')+
      '<p class="item-desc">只会发生在满 18 岁的人物身上，正在扮演的人物不会被选中。做之前可以先存测试快照。</p>'+
      (c.log.length?'<h4>最近记录</h4><ul class="a5-free-log">'+c.log.slice(0,6).map(r=>'<li><small>第 '+r.day+' 天</small>'+esc(r.text)+'</li>').join('')+'</ul>':'');
    const on=(q,ev,fn)=>{for(const x of el.querySelectorAll(q))x[ev]=()=>{if(el.isConnected&&active(E()))fn(x);};};
    const save=patch=>render(el,setup(patch).msg),val=x=>x.value.trim()===''?0:Number(x.value);
    on('[data-res-guard]','onchange',x=>save({guard:x.checked}));
    // 数字框失焦时只更新提示，不重画，免得接着点的那一下落空。
    const tell=(x,patch,now)=>{const r=setup(patch);el.querySelector('[data-res-msg]').textContent=r.msg;if(!r.ok){x.value=now();ui.toast(r.msg,'warn');}};
    on('[data-res-cap]','onchange',x=>tell(x,{cap:val(x)},()=>config().cap));
    on('[data-res-on]','onchange',x=>save({[x.dataset.resOn]:{on:x.checked}}));
    on('[data-res-rate]','onchange',x=>tell(x,{[x.dataset.resRate]:{rate:val(x)}},()=>config()[x.dataset.resRate].rate));
    on('[data-res-how]','onchange',x=>save({move:{how:x.value}}));
    on('[data-res-pick]','onchange',x=>{const k=x.dataset.resPick,old=config()[k].picks;save({[k]:{picks:x.checked?[...old,x.value]:old.filter(id=>id!==x.value)}});});
    on('[data-res-page]','onclick',x=>{view[x.dataset.resPage].page=Number(x.value);render(el);});
    on('[data-res-find]','onchange',x=>{view[x.dataset.resFind]={q:x.value,page:0};render(el);});
  }
  const open=ui.openSandboxModal;
  ui.openSandboxModal=function(...args){
    const again=Boolean(document.getElementById('a5ResidentsSection'));if(!again){view={death:{q:'',page:0},move:{q:'',page:0}};opened=false;}
    const out=open.apply(this,args),after=document.getElementById('r4AutonomySection');
    if(!after||!active(E()))return out;
    const el=document.createElement('details');el.className='sb-section a5-free';el.id='a5ResidentsSection';el.open=opened;el.addEventListener('toggle',()=>{opened=el.open;});
    after.after(el);render(el);return out;
  };
  window.A5Residents=Object.freeze({FULL,config,setup,unsafe,census:()=>census(E()),room,stay,candidates,dawn});
})();
