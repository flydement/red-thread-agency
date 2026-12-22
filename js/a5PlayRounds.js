'use strict';
// A5.3 playable rounds: enter, choose, resolve, follow up. Structure only.
(()=>{
  const MIN_AGE=21;
  const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const count=x=>Number.isSafeInteger(x)&&x>=0?x:0;
  const esc=x=>window.GameUI?.escapeAttr?window.GameUI.escapeAttr(String(x??'')):String(x??'');
  const good=msg=>({ok:true,msg}),bad=msg=>({ok:false,msg});
  const ordinary={hand:'手',oral:'口',chest:'胸',foot:'足',vaginal:'阴部',anal:'肛',sm:'调教',exposure:'露出'};
  const special={fist:'特殊·拳',dog:'特殊·犬道具',horse:'特殊·马道具',servitude:'特殊·自愿扮演',urine:'特殊·饮用',swallow:'特殊·吞咽',scope:'特殊·检查',wax:'特殊·滴蜡',props:'特殊·道具',intoxication:'特殊·清醒确认'};
  const categoryNames={...ordinary,...special};
  const venues={
    teahouse:{name:'茶馆夜谈',period:2,scene:'teahouse',cats:['hand','oral','chest']},
    nightmarket:{name:'夜市停留',period:2,scene:'nightmarket',cats:['hand','exposure','foot']},
    park:{name:'公园停留',period:null,scene:'park',cats:['exposure','foot','chest']},
    bath:{name:'澡堂一楼',period:null,scene:'bath',cats:['chest','foot','hand']},
    club:{name:'夜店门口',period:2,scene:'nightclub',cats:['exposure','sm','props']},
    hotel:{name:'酒店大堂',period:null,scene:'hotel',cats:['hand','oral','vaginal']},
    school:{name:'怡红院练习',period:null,scene:'school',cats:Object.keys(categoryNames)}
  };
  const followChoices={visit:'回访',again:'改日再约',stop:'到此为止'};
  const letterChoices={today:'今日处理',later:'改日再回',skip:'跳过并记下'};
  const adultsOn=()=>window.HouseholdRelations?.adults?.(E())===true&&window.CountyChronicle?.data?.(S())?.adults===true;
  const ageOk=p=>Number.isFinite(p?.age)&&p.age>=MIN_AGE;
  function actor(){return N()?.actor?.()||null;}
  function visible(p=actor()){return Boolean(p&&adultsOn()&&N()?.playable?.(p)&&ageOk(p)&&N()?.selectedId?.()===p.id);}
  const key=id=>'p:'+id;
  function desk(){return window.A5AdultDesk;}
  function read(id=actor()?.id){
    const r=S().a5AdultDesk?.records?.[key(id)];
    return obj(r)?r:{};
  }
  function edit(id=actor()?.id){
    const s=S();
    if(!obj(s.a5AdultDesk))s.a5AdultDesk={};
    if(!obj(s.a5AdultDesk.records))s.a5AdultDesk.records={};
    const k=key(id);if(!obj(s.a5AdultDesk.records[k]))s.a5AdultDesk.records[k]={};
    const r=s.a5AdultDesk.records[k];
    if(!obj(r.rounds))r.rounds={};
    if(!Array.isArray(r.followups))r.followups=[];
    if(!obj(r.practice))r.practice={};
    return r;
  }
  function transact(fn){
    if(window.M3VenueInvites?.saveAction)return window.M3VenueInvites.saveAction(E(),fn,'存档未写入，本次回合未改变。');
    const before=JSON.stringify(S().a5AdultDesk??null);
    const out=fn();
    if(out?.ok&&N()?.save?.()!==false)return out;
    if(before==null)delete S().a5AdultDesk;else S().a5AdultDesk=JSON.parse(before);
    return out?.ok?bad('存档未写入，本次回合未改变。'):out;
  }
  function accepted(id){
    const saved=S().m36Experience?.[key(id)]?.accepted386;
    if(Array.isArray(saved))return saved.filter(k=>Object.hasOwn(categoryNames,k));
    return ['hand','oral','chest','foot','vaginal'];
  }
  function preferred(id){
    const list=window.M386ExperienceDetails?.preference?.(E(),id);
    return Array.isArray(list)?list:[];
  }
  function level(id,cat){
    const learned=window.M3125CategorySchool?.learned?.(E(),id,cat)||0;
    return window.M3115IntimacyQuality?.level?.(E(),id,cat,learned)??learned;
  }
  function training(id,cat){
    const list=window.M3125CategorySchool?.courses?.(E(),id);
    const saved=Array.isArray(list)?list:(Array.isArray(N().profile(id).categoryTraining125)?N().profile(id).categoryTraining125:[]);
    return saved.some(c=>c&&c.category===cat);
  }
  function paused(){
    const until=read().pauseUntil;
    return Number.isSafeInteger(until)&&S().day<=until;
  }
  function peers(){
    const a=actor();if(!a)return [];
    return (N().people?.()||[]).filter(p=>p&&p.id!==a.id&&ageOk(p)&&N().playable?.(p)&&N().known?.(p.id));
  }
  function openRound(){
    const r=read().rounds?.current;
    return obj(r)&&r.status==='open'?r:null;
  }
  function gate(kind){
    const a=actor();
    if(!visible(a))return '回合只对满 21 岁、已开启成人剧情的本人开放。';
    if(N().isNearDeath?.(a.id))return '当前健康状态不能开始回合。';
    if((N().getEnergy?.(a.id)??1)<=0)return '精力不足，今天不能开始回合。';
    if(paused())return '本周处于处理期，只保留谈心和普通往来。';
    if(openRound()&&openRound().kind!==kind)return '还有未结束的回合，请先完成或取消。';
    return '';
  }
  function start(kind,extra={}){
    const block=gate(kind);if(block)return bad(block);
    const venue=venues[kind];
    if(kind!=='practice'&&kind!=='follow'&&kind!=='letter'&&!venue)return bad('没有这个回合。');
    if(venue&&venue.period!=null&&S().period!==venue.period)return bad(venue.name+'只在晚上开放。');
    const rec=read();
    if(kind==='practice'){
      const cat=extra.category;
      if(!Object.hasOwn(categoryNames,cat))return bad('请选择一项分类。');
      if(!accepted(actor().id).includes(cat))return bad('这项分类不在你的接受范围里，不能开始练习。');
      if(rec.practice?.[cat]===S().day)return bad('这项分类今天已经练过，明天可以再来。');
    }
    if(venue&&rec.rounds?.[kind]===S().day)return bad(venue.name+'今天已经完成，明天可以再开一回。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:kind+'-'+S().day,kind,day:S().day,step:'choose',category:extra.category||'',peerId:'',venue:venue?.scene||kind,status:'open'};
      return good('已进入回合。请选择动作。');
    });
  }
  function choose(action,extra={}){
    const a=actor();
    const cur=openRound();
    if(!visible(a)||!cur)return bad('当前没有进行中的回合。');
    if(action==='cancel'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:'本人取消'};
        return good('已取消本回合，不记完成。今天可以改开别的回合。');
      });
    }
    if(cur.kind==='practice')return choosePractice(cur,action,extra);
    if(cur.kind==='follow')return chooseFollow(cur,action);
    if(cur.kind==='letter')return chooseLetter(cur,action);
    return chooseVenue(cur,action,extra);
  }
  function finishRound(cur,result,follow){
    const r=edit();
    r.rounds.current={...cur,status:'done',step:'done',result};
    r.rounds[cur.kind==='practice'?'practice-'+cur.category:cur.kind]=S().day;
    if(cur.kind==='practice')r.practice[cur.category]=S().day;
    if(follow)r.followups.push({day:S().day,due:S().day+1,kind:cur.kind,category:cur.category||'',peerId:cur.peerId||'',result,done:false});
    const doneCount=Object.keys(r.practice||{}).length;
    if(doneCount>=3)desk()?.stamp?.(actor().id,'practice-three');
    if(venues[cur.kind])desk()?.stamp?.(actor().id,'venue-round');
    return result;
  }
  function choosePractice(cur,action,extra){
    const a=actor(),cat=cur.category;
    if(action==='solo'){
      return transact(()=>{
        const lv=level(a.id,cat),pref=preferred(a.id).includes(cat),trained=training(a.id,cat);
        const gain=1+(pref?1:0)+(trained?1:0)+(lv>=10?1:0);
        const r=edit();r.practiceScore=count(r.practiceScore)+gain;
        const result='独自练习完成 · '+categoryNames[cat]+' · 本次进度 +'+gain+(pref?' · 偏好吻合':'')+(trained?' · 培训加成':'');
        finishRound({...cur,category:cat},result,true);
        return good(result+'。明天可以复查，或改练另一项。');
      });
    }
    if(action==='train'){
      if(level(a.id,cat)<3&&!training(a.id,cat))return bad('经验或培训还不够，先独自练习或去怡红院报名。');
      window.M3125CategorySchool?.open?.(window.GameUI);
      return transact(()=>{
        finishRound({...cur,category:cat},'已转到分类培训 · '+categoryNames[cat],true);
        return good('已打开怡红院培训。练完后明天可复查。');
      });
    }
    if(action==='invite'){
      const peer=N().lookup?.(extra.peerId);
      if(!peer||!ageOk(peer))return bad('请选择一位满 21 岁的已知对象。');
      if(desk()?.refusedToday?.(a,cur.venue||'practice',peer.id,'practice'))return bad('对方今天已谢绝，明天可以再约。');
      if(!accepted(peer.id).includes(cat)){
        return transact(()=>{
          desk()?.noteRefusal?.(a,'practice',peer.id,'practice');
          const r=edit();
          r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,result:'对方谢绝'};
          r.followups.push({day:S().day,due:S().day+1,kind:'practice',category:cat,peerId:peer.id,result:'对方谢绝',done:false});
          return good(peer.name+' 谢绝了这项分类。今天不能再约同一人，明天可回访或改约别人。');
        });
      }
      return transact(()=>{
        const bothPref=preferred(a.id).includes(cat)&&preferred(peer.id).includes(cat);
        const result='双方确认完成 · '+categoryNames[cat]+(bothPref?' · 双方偏好吻合，后续更容易再约':' · 已记下后续');
        finishRound({...cur,category:cat,peerId:peer.id},result,true);
        return good(result+'。');
      });
    }
    if(action==='advanced'){
      if(level(a.id,cat)<10&&!training(a.id,cat))return bad('加练需要这项分类经验达到 10，或正在培训。');
      return transact(()=>{
        const r=edit();r.practiceScore=count(r.practiceScore)+2;
        finishRound({...cur,category:cat},'加练完成 · '+categoryNames[cat],true);
        return good('加练已记下。明天可以再练或改约。');
      });
    }
    return bad('请选择练习方式。');
  }
  function chooseVenue(cur,action,extra){
    const a=actor(),venue=venues[cur.kind];
    if(!venue)return bad('没有这个场所回合。');
    if(action==='leave'){
      return transact(()=>{
        const r=edit();
        r.rounds.current={...cur,status:'cancelled',step:'done',result:'离开，未完成'};
        return good('已离开'+venue.name+'，今天还可以再进一次。');
      });
    }
    if(action==='stay'){
      return transact(()=>{
        finishRound(cur,venue.name+' · 只停留，未进入下一步',true);
        return good('已记下只停留。明天可回访，也可改做别的安排。');
      });
    }
    if(action==='category'){
      const cat=extra.category;
      if(!venue.cats.includes(cat))return bad('这个场所本回合不开放这项分类。');
      if(!accepted(a.id).includes(cat))return bad('这项分类不在你的接受范围里。');
      const peer=extra.peerId?N().lookup?.(extra.peerId):null;
      if(extra.peerId){
        if(!peer||!ageOk(peer))return bad('请选择一位满 21 岁的已知对象。');
        if(!accepted(peer.id).includes(cat)){
          return transact(()=>{
            desk()?.noteRefusal?.(a,venue.scene,peer.id,cur.kind);
            const r=edit();
            r.rounds.current={...cur,status:'refused',step:'done',peerId:peer.id,category:cat,result:'对方谢绝'};
            r.followups.push({day:S().day,due:S().day+1,kind:cur.kind,category:cat,peerId:peer.id,result:'对方谢绝',done:false});
            return good(peer.name+' 谢绝了。今天不能再向同一人提出这项安排。');
          });
        }
      }
      return transact(()=>{
        const pref=preferred(a.id).includes(cat);
        const trained=training(a.id,cat)||level(a.id,cat)>=10;
        const result=venue.name+'完成 · '+categoryNames[cat]+(pref?' · 偏好吻合':'')+(trained?' · 经验或培训让后续可选加练':'')+(peer?' · 对象 '+peer.name:' · 独自完成');
        finishRound({...cur,category:cat,peerId:peer?.id||''},result,true);
        return good(result+'。事后可在安排台做选择，明天有后续。');
      });
    }
    return bad('请选择停留、按分类进行，或离开。');
  }
  function pendingFollow(){
    return (read().followups||[]).filter(f=>f&&f.done!==true&&f.due<=S().day);
  }
  function startFollow(){
    const block=gate('follow');if(block)return bad(block);
    if(!pendingFollow().length)return bad('当前没有到期的后续。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:'follow-'+S().day,kind:'follow',day:S().day,step:'choose',status:'open'};
      return good('已打开到期待续。请选择回访、改日再约或到此为止。');
    });
  }
  function chooseFollow(cur,action){
    if(!Object.hasOwn(followChoices,action))return bad('请选择一项后续。');
    const item=pendingFollow()[0];
    if(!item)return bad('当前没有到期的后续。');
    return transact(()=>{
      const r=edit();
      const row=r.followups.find(f=>f&&f.done!==true&&f.due<=S().day);
      if(row)row.done=true;
      if(action==='again')row.due=S().day+1,row.done=false;
      r.rounds.current={...cur,status:'done',step:'done',result:followChoices[action]};
      desk()?.stamp?.(actor().id,'follow-next');
      return good(action==='again'?'已改到明天再约。':'已记下后续：'+followChoices[action]+'。');
    });
  }
  function startLetter(){
    const block=gate('letter');if(block)return bad(block);
    const letters=window.CountyChronicle?.readInbox?.(E())||[];
    const pending=(Array.isArray(letters)?letters:[]).filter(r=>r&&r.status!=='done'&&r.status!=='skipped');
    if(!pending.length)return bad('当前没有待处理来信。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={id:'letter-'+S().day,kind:'letter',day:S().day,step:'choose',status:'open'};
      return good('已打开来信回合。请选择今日处理、改日再回或跳过并记下。');
    });
  }
  function chooseLetter(cur,action){
    if(!Object.hasOwn(letterChoices,action))return bad('请选择一项来信处理。');
    return transact(()=>{
      const r=edit();
      r.rounds.current={...cur,status:'done',step:'done',result:letterChoices[action]};
      r.letterRoundDay=S().day;
      desk()?.stamp?.(actor().id,'letter-reply');
      if(action==='today'){
        window.GameUI.manageSubTab='letters';
      }
      return good('已记下：'+letterChoices[action]+'。'+(action==='today'?'请到县城来信完成处理。':'明天还可以再处理。'));
    });
  }
  function setPlan(kind){
    const a=actor();
    if(!visible(a))return bad('当前不能排今晚计划。');
    if(!venues[kind]&&kind!=='practice')return bad('没有这项计划。');
    return transact(()=>{
      const r=edit();
      r.plan={day:S().day,kind,done:false};
      return good('已排进今晚计划。完成后会记到日程。');
    });
  }
  function cancelPlan(){
    if(!visible())return bad('当前不能取消计划。');
    return transact(()=>{
      const r=edit();
      if(!r.plan||r.plan.day!==S().day)return bad('今天没有待完成计划。');
      r.plan={...r.plan,cancelled:true};
      return good('已取消今晚计划，今天可以重排。');
    });
  }
  function notePlanDone(kind){
    const r=read();
    if(r.plan&&r.plan.day===S().day&&r.plan.kind===kind&&!r.plan.cancelled){
      const w=edit();w.plan={...w.plan,done:true};
      desk()?.stamp?.(actor().id,'schedule-done');
    }
  }
  function markup(){
    const a=actor();
    if(!a)return '<p class="item-desc">请先选择居民。</p>';
    if(!visible(a))return '<p class="item-desc">玩法回合只对满 21 岁且已开启成人剧情的本人开放。</p>';
    const cur=openRound(),follows=pendingFollow(),plan=read().plan;
    const cats=accepted(a.id);
    const peerOpts=peers().map(p=>`<option value="${esc(p.id)}">${esc(p.name)} · ${p.age} 岁</option>`).join('');
    let body='';
    if(cur){
      body+=`<p class="item-desc">进行中：${esc(cur.kind==='practice'?'分类练习 · '+(categoryNames[cur.category]||''):cur.kind==='follow'?'到期待续':cur.kind==='letter'?'来信回合':(venues[cur.kind]?.name||cur.kind))}</p>`;
      if(cur.kind==='practice'){
        body+=`<div class="county-choices">
          <button type="button" class="btn-subtle" data-a5-round="solo">独自练习</button>
          <button type="button" class="btn-subtle" data-a5-round="train">去培训</button>
          <button type="button" class="btn-subtle" data-a5-round="advanced">加练</button>
          <label class="n2-label">约人 <select data-a5-peer>${peerOpts||'<option value="">暂无满 21 岁对象</option>'}</select></label>
          <button type="button" class="btn-subtle" data-a5-round="invite">提出邀约</button>
          <button type="button" class="btn-subtle" data-a5-round="cancel">取消</button>
        </div>`;
      }else if(cur.kind==='follow'){
        body+=`<div class="county-choices">${Object.entries(followChoices).map(([id,label])=>`<button type="button" class="btn-subtle" data-a5-round="${id}">${label}</button>`).join('')}</div>`;
      }else if(cur.kind==='letter'){
        body+=`<div class="county-choices">${Object.entries(letterChoices).map(([id,label])=>`<button type="button" class="btn-subtle" data-a5-round="${id}">${label}</button>`).join('')}</div>`;
      }else{
        const venue=venues[cur.kind];
        body+=`<div class="county-choices">
          <button type="button" class="btn-subtle" data-a5-round="stay">只停留</button>
          <button type="button" class="btn-subtle" data-a5-round="leave">离开</button>
          <button type="button" class="btn-subtle" data-a5-round="cancel">取消回合</button>
        </div>
        <p class="item-desc">按已接受分类进行。未接受的分类不会出现。</p>
        <div class="a5-list">${(venue?.cats||[]).filter(c=>cats.includes(c)).map(c=>`<div class="a5-row"><span>${esc(categoryNames[c])} · 经验 ${level(a.id,c)}${preferred(a.id).includes(c)?' · 偏好':''}${training(a.id,c)?' · 在学':''}</span>
          <button type="button" class="btn-subtle" data-a5-cat="${esc(c)}">独自进行</button>
          <label>对象 <select data-a5-peer-for="${esc(c)}">${peerOpts||'<option value="">无</option>'}</select></label>
          <button type="button" class="btn-subtle" data-a5-cat-peer="${esc(c)}">约人确认</button></div>`).join('')||'<p class="item-desc">当前接受范围里没有本场所可用分类，可先改分类，或只停留。</p>'}</div>`;
      }
    }else{
      body+=`<p class="item-desc">选一个回合进入。每天每类一次。拒绝后当天不能再约同一人。</p>
        <h3>分类练习</h3>
        <div class="a5-list">${cats.map(c=>`<div class="a5-row"><span>${esc(categoryNames[c]||c)} · 经验 ${level(a.id,c)}${preferred(a.id).includes(c)?' · 偏好':''}${training(a.id,c)?' · 在学':''}</span>
          <button type="button" class="btn-subtle" data-a5-practice="${esc(c)}">开始练习</button></div>`).join('')||'<p class="item-desc">还没有接受任何分类，请先到分类页保存接受范围。</p>'}</div>
        <h3>场所回合</h3>
        <div class="a5-list">${Object.entries(venues).map(([id,v])=>`<div class="a5-row"><span>${esc(v.name)} · ${v.period===2?(S().period===2?'今晚可进':'仅晚上'):'今日可进'}</span>
          <button type="button" class="btn-subtle" data-a5-venue="${id}">进入</button></div>`).join('')}</div>
        <h3>后续与来信</h3>
        <p class="item-desc">${follows.length?'有 '+follows.length+' 条到期待续':'暂无到期待续'} · ${plan&&plan.day===S().day?(plan.done?'今晚计划已完成':plan.cancelled?'今晚计划已取消':'今晚计划：'+(venues[plan.kind]?.name||plan.kind)):'今晚尚未排计划'}</p>
        <div class="county-choices">
          <button type="button" class="btn-subtle" data-a5-follow>处理到期待续</button>
          <button type="button" class="btn-subtle" data-a5-letter>打开来信回合</button>
          <button type="button" class="btn-subtle" data-a5-plan-cancel>取消今晚计划</button>
        </div>
        <div class="county-choices">${Object.entries(venues).map(([id,v])=>`<button type="button" class="btn-subtle" data-a5-plan="${id}">排进今晚 · ${esc(v.name)}</button>`).join('')}
          <button type="button" class="btn-subtle" data-a5-plan="practice">排进今晚 · 分类练习</button></div>`;
    }
    const last=read().rounds?.current;
    if(last&&last.status&&last.status!=='open')body+=`<p class="item-desc">上一回结果：${esc(last.result||last.status)}。明天可做后续，或再开新回合。</p>`;
    return `<section class="a5-rounds"><h3>玩法回合 · 满 21 岁</h3>${body}<p class="item-desc" id="a5RoundFeedback" role="status"></p></section>`;
  }
  function bind(root,rerender){
    if(!root||typeof root.querySelectorAll!=='function')return;
    const feedback=msg=>{const el=root.querySelector('#a5RoundFeedback');if(el)el.textContent=msg||'';};
    const run=(out)=>{feedback(out.msg);window.GameUI?.toast?.(out.msg,out.ok?'jade':'warn');if(out.ok){const cur=read().rounds?.current;if(cur?.status==='done')notePlanDone(cur.kind);rerender?.();}};
    root.querySelectorAll('[data-a5-practice]').forEach(btn=>btn.onclick=()=>run(start('practice',{category:btn.dataset.a5Practice})));
    root.querySelectorAll('[data-a5-venue]').forEach(btn=>btn.onclick=()=>run(start(btn.dataset.a5Venue)));
    root.querySelector('[data-a5-follow]')?.addEventListener('click',()=>run(startFollow()));
    root.querySelector('[data-a5-letter]')?.addEventListener('click',()=>run(startLetter()));
    root.querySelector('[data-a5-plan-cancel]')?.addEventListener('click',()=>run(cancelPlan()));
    root.querySelectorAll('[data-a5-plan]').forEach(btn=>btn.onclick=()=>run(setPlan(btn.dataset.a5Plan)));
    root.querySelectorAll('[data-a5-round]').forEach(btn=>btn.onclick=()=>{
      const peer=root.querySelector('[data-a5-peer]')?.value||'';
      run(choose(btn.dataset.a5Round,{peerId:peer}));
    });
    root.querySelectorAll('[data-a5-cat]').forEach(btn=>btn.onclick=()=>run(choose('category',{category:btn.dataset.a5Cat})));
    root.querySelectorAll('[data-a5-cat-peer]').forEach(btn=>btn.onclick=()=>{
      const cat=btn.dataset.a5CatPeer;
      const peer=root.querySelector('[data-a5-peer-for="'+cat+'"]')?.value||'';
      run(choose('category',{category:cat,peerId:peer}));
    });
  }
  function openVenue(kind){
    const out=start(kind);
    window.GameUI?.toast?.(out.msg,out.ok?'jade':'warn');
    if(out.ok){
      window.GameUI.closeModal?.();
      window.GameUI.manageSubTab='a5-desk';
      window.A5AdultDesk?.setTab?.('round');
      window.GameUI.setTab?.('manage');
    }
    return out;
  }
  window.A5PlayRounds={MIN_AGE,visible,start,choose,startFollow,startLetter,setPlan,cancelPlan,markup,bind,openVenue,pendingFollow,openRound,categoryNames,venues};
})();
