'use strict';
// A5.63 沙盒：人口与离开。人数上限、意外离世、搬离县城，以及没有选项的场景默认是否使用安全措施。
// 全部只在测试档生效，默认都不改变原来的玩法；正式档既不读也不写。
(() => {
  const ui=window.GameUI,E=()=>window.GameEngine,LOG=20,PICKS=12,MAX=5000,PER=6,FAV_MAX=100,NPC_MAX=71;
  const FULL='沙盒人数已到上限，不再新增邻居。可在沙盒工具箱「人口与离开」里调高。';
  const HOW={person:'个人搬离',family:'全家搬离',any:'随机'};
  const num=(v,max)=>Number.isSafeInteger(v)&&v>=0?Math.min(max,v):0;
  const ids=v=>[...new Set((Array.isArray(v)?v:[]).filter(x=>typeof x==='string'))].slice(0,PICKS);
  function config(e=E()){
    const r=e.state.a5Residents&&typeof e.state.a5Residents==='object'?e.state.a5Residents:{},part=x=>({on:x?.on===true,rate:num(x?.rate,100),picks:ids(x?.picks)});
    return {guard:r.guard!==false,cap:num(r.cap,MAX),natural:r.natural!==false,lastNaturalMonth:Number.isSafeInteger(r.lastNaturalMonth)?r.lastNaturalMonth:-1,death:part(r.death),move:{...part(r.move),how:Object.hasOwn(HOW,r.move?.how)?r.move.how:'person'},
      log:(Array.isArray(r.log)?r.log:[]).filter(x=>x&&typeof x.text==='string').slice(0,LOG)};
  }
  const active=e=>Boolean(e?.isSandbox?.());
  const favorited=(e,id)=>Array.isArray(e.state.n2?.favorites)&&e.state.n2.favorites.includes(id);
  function protectedRelationIds(e=E()){
    const out=new Set(),s=e?.state;
    if(!s)return out;
    for(const id of s.protected133||[])out.add(id);
    for(const f of s.friends||[]){
      if(f?.male?.id)out.add(f.male.id);
      if(f?.female?.id)out.add(f.female.id);
    }
    for(const m of s.marriages||[]){
      if(!m||e.isMarriageArchived?.(m))continue;
      for(const r of m.outsideRelations||[])if(r?.person?.id&&!r.promoted)out.add(r.person.id);
    }
    for(const t of s.privateCompanionThreads||[]){
      if(!t||t.monasticClosed||(Number.isSafeInteger(t.endedDay)&&t.endedDay>0))continue;
      for(const id of t.participantIds||[])if(id)out.add(id);
    }
    for(const n of s.neighborAffairs||[]){
      if(!n||n.monasticClosed||!['neighbor','secret','exposed'].includes(n.status))continue;
      for(const id of n.participantIds||[])if(id)out.add(id);
    }
    for(const row of s.monastic?.ordained||[]){
      const id=row?.person?.id||row?.id;
      if(id&&row.stage==='ordained')out.add(id);
    }
    return out;
  }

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
  // 统一的人口额度：只算尚未使用的名额，刷新不能提前借用旧路人的名额。
  function room(e){
    const cap=active(e)?config(e).cap:0;
    return cap?Math.max(0,cap-census(e).total):Infinity;
  }
  // 登记已存在的街坊不是创造新人口，即便满员也可以移动到正式名册。
  function admit(e,id){
    const cap=active(e)?config(e).cap:0;
    if(!cap)return true;
    const c=census(e);
    return c.known.has(id)||c.guests.has(id)||c.street.has(id)||c.total<cap;
  }
  function stay(e,previous,kept){
    const known=window.FamilyLife.roster(e),have=new Set(kept.map(p=>p.id));
    return previous.filter(p=>{
      if(!p?.id||have.has(p.id)||known.has(p.id)||p.familyLifeKey||window.MonasticLife?.isUnavailable(e,p.id))return false;
      have.add(p.id);return true;
    });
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
        const me=e.state.n2?.actorId,relSafe=protectedRelationIds(e),rows=candidates(e).filter(p=>{
          if(favorited(e,p.id)||relSafe.has(p.id))return false;
          const spouse=spouseOf(e,p.id);
          return kind!=='moved'||part.how==='person'||!spouse||spouse.id!==me&&!favorited(e,spouse.id)&&!relSafe.has(spouse.id);
        });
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

  /* ---------- 长期人口循环：正常老化与空缺补充 ---------- */
  const naturalEnabled=e=>active(e)&&config(e).natural;
  const maxAge=(e,id)=>favorited(e,id)?FAV_MAX:NPC_MAX;
  const canAct=(e,p)=>!active(e)||Number(p?.age)<maxAge(e,p?.id);
  function population(e){
    const s=e.state,all=new Map(),add=(p,slot,scene='')=>{
      if(p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&
         !['dead','deceased','archived','arrested','ordained'].includes(p.status)&&
         !window.MonasticLife?.isUnavailable(e,p.id)&&!all.has(p.id))all.set(p.id,{p,slot,scene});
    };
    for(const group of window.FamilyLife.roster(e).values())add(group[0],'member');
    for(const p of s.walkIns||[])add(p,'walkIn');
    for(const [scene,rows] of Object.entries(s.sceneCandidates||{}))for(const p of rows||[])add(p,'street',scene);
    return [...all.values()];
  }
  function replenish(e,slots){
    const s=e.state;let added=0;
    for(const {slot,scene} of slots){
      if(room(e)<=0)break;
      const ch=e.generateRandomCharacter(scene||'park',{forceRandom:true,populationNewcomer:true,streetEncounter:slot==='street'});
      if(!ch?.id)continue;
      if(slot==='member'){
        Object.assign(ch,{status:'single',greeted:true,knownMainTrait:true,source:'人口自然补充'});
        s.members.unshift(ch);
      }else if(slot==='walkIn'){
        Object.assign(ch,{walkInType:'self',walkInTypeLabel:'登门问姻缘',source:'人口自然补充',knownWealthSub:true});
        s.walkIns.push(ch);
      }else if(Array.isArray(s.sceneCandidates?.[scene]))s.sceneCandidates[scene].push(ch);
      else continue;
      added++;
    }
    return added;
  }
  function naturalCycle(e,{months=1,rng=Math.random,handoffOnly=false}={}){
    if(!active(e))return {departed:0,added:0,handoff:false};
    const s=e.state,c=config(e),now=Math.floor(Math.max(0,s.day-1)/30);
    const periodDue=!handoffOnly&&c.natural&&c.lastNaturalMonth!==now;
    const actorId=s.n2?.actorId,leadLimit=maxAge(e,actorId);
    if(!periodDue){
      if(!actorId)return {departed:0,added:0,handoff:false};
      const current=e.findCharacterTarget?.(actorId)?.char;
      if(current&&current.age<leadLimit)return {departed:0,added:0,handoff:false};
    }
    // 主角达到年龄上限（未收藏 70 岁以上 / 收藏 100 岁）时退出扮演，旧履历及子女仍保留，等待玩家选择新主角。
    const all=population(e),lead=all.find(row=>row.p.id===actorId);
    const done=[],slots=[];let handoff=false;
    const retire=(row,asLead=false)=>{
      const {p}=row,spouse=spouseOf(e,p.id);
      const out=window.MonasticLife.depart(e,p.id,'dead',{cause:'natural'});
      if(!out.ok)return false;
      done.push({day:s.day,kind:'natural',text:p.name+'（'+p.age+' 岁）自然离世，历史档案保留。'+(spouse?spouse.name+'以丧偶身份保留。':'')+(asLead?' 已结束主角扮演，请重新选择人物。':'')});
      slots.push(row);return true;
    };
    // 有成年子女接班时，家业直接传下去，长辈留在县城。
    if(lead?.p.age>=leadLimit&&!window.A5Legacy?.auto(e)){
      const old={actorId:s.n2.actorId,actorName:s.n2.actorName,officeScene:s.n2.officeScene,currentScene:s.currentScene};
      delete s.n2.actorId;delete s.n2.actorName;delete s.n2.officeScene;s.currentScene='shop';
      if(retire(lead,true)){
        handoff=true;if(ui){ui.manageSubTab='todo';ui.pendingDateReport=null;}
      }else{
        s.n2.actorId=old.actorId;s.n2.actorName=old.actorName;s.n2.officeScene=old.officeScene;s.currentScene=old.currentScene;
      }
    }
    if(periodDue){
      c.lastNaturalMonth=now;
      // 70 岁以上普通人物有序清退，收藏人物可保留至 100 岁；已添加的朋友、第三者、私密伴侣、友邻及出家人物不参与自动清退或死亡。
      const limit=32,relSafe=protectedRelationIds(e);
      for(const row of all.filter(x=>x.p.id!==actorId&&!relSafe.has(x.p.id)&&x.p.age>=maxAge(e,x.p.id)).sort((a,b)=>b.p.age-a.p.age||a.p.id.localeCompare(b.p.id))){
        if(done.length>=limit)break;
        retire(row);
      }
    }
    const added=replenish(e,slots);
    if(done.length||periodDue){
      const summary=done.length?{day:s.day,kind:'natural',text:'人口自然循环：离世 '+done.length+' 人，补充 '+added+' 位年轻成年人。'}:null;
      c.log=[...(summary?[summary]:[]),...done.slice().reverse(),...c.log].slice(0,LOG);
      s.a5Residents=c;
      for(const r of done)e.addHandbook('自然离世',r.text);
      if(summary)e.addHandbook('人口自然循环',summary.text);
      if(handoff)e.emit('toast',{type:'info',text:'主角已达到 '+(lead?.p.age||leadLimit)+' 岁并结束扮演。请重新选择人物。'});
      else if(summary&&!e.fastForwarding)e.emit('toast',{type:'info',text:summary.text});
    }
    return {departed:done.length,added,handoff};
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
      '<h4>长期人口循环</h4><label class="county-opt"><input type="checkbox" data-res-natural '+(c.natural?'checked':'')+'> 自然老化退出与补充新人<small>每月按年龄结算，70 岁以上普通人物有序清退，空出的名额补充 20–45 岁成年人。仅沙盒生效；收藏人物可保留至 100 岁，已添加的朋友、第三者、私密伴侣、友邻及出家人物不会被自动清退或死亡。</small></label>'+
      '<h4>人物数量</h4><label class="n2-label">人数上限（0 为不限）<input type="number" inputmode="numeric" min="0" max="'+MAX+'" step="1" data-res-cap value="'+c.cap+'"></label>'+
      '<p class="item-desc">现在 '+n.total+' 人：已登记 '+n.known.size+'，街上 '+n.street.size+'，今日来客 '+n.guests.size+'。到了上限时，街区优先保留原有路人，停止自动新增。已有登记人物不删除；子女出生、成年独立和沙盒手动生成人物仍不受限制。</p>'+
      part('death','意外离世','第二天生效。伴侣转为丧偶，未成年子女由另一位家长照顾')+
      part('move','搬离县城','第二天生效。离开的人不会再出现','<label class="n2-label">搬离方式<select data-res-how>'+Object.entries(HOW).map(([k,v])=>'<option value="'+k+'" '+(k===c.move.how?'selected':'')+'>'+v+'</option>').join('')+'</select></label><p class="item-desc">'+(
        {person:'个人搬离：主动分手、离婚，断绝全部关系，孩子留给另一位家长。',family:'全家搬离：夫妻带未成年子女一起走，不离婚；与其他人的关系全部结束。未婚的人独自搬走。',any:'每次在个人和全家之间随机。'}[c.move.how])+'</p>')+
      '<p class="item-desc">只会发生在满 18 岁的人物身上。收藏人物（保留至 100 岁）以及已添加的朋友、第三者、私密伴侣、友邻、出家人物均不参与随机离世、搬迁及 70 岁清退。明确指定的人物仍按指定处理。做之前可以先存测试快照。</p>'+
      (c.log.length?'<h4>最近记录</h4><ul class="a5-free-log">'+c.log.slice(0,6).map(r=>'<li><small>第 '+r.day+' 天</small>'+esc(r.text)+'</li>').join('')+'</ul>':'');
    const on=(q,ev,fn)=>{for(const x of el.querySelectorAll(q))x[ev]=()=>{if(el.isConnected&&active(E()))fn(x);};};
    const save=patch=>render(el,setup(patch).msg),val=x=>x.value.trim()===''?0:Number(x.value);
    on('[data-res-guard]','onchange',x=>save({guard:x.checked}));
    on('[data-res-natural]','onchange',x=>save({natural:x.checked}));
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
  window.A5Residents=Object.freeze({FULL,config,setup,unsafe,census:()=>census(E()),room,admit,stay,candidates,dawn,naturalEnabled,naturalCycle,canAct,maxAge,protectedIds:e=>[...protectedRelationIds(e)]});
})();
