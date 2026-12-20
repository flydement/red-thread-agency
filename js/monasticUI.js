'use strict';

(function(){
  const ui=window.GameUI;
  const choiceBySave=new WeakMap();
  const stages={ordained:'修行中',returned:'已归家',reborn:'已重生'};
  const milestones={
    cleanse:{title:'六根清净',need:100,description:'净化可处理的负面台账记录，同一修行档案只可执行一次。净化不是删除这份出家档案。'},
    return:{title:'归家',need:500,description:'回到单身会员池，之前的婚姻、交往及台账关系不会恢复。归家后结束本段修行，不能继续累积禅点。'},
    rebirth:{title:'涅槃重生',need:1000,description:'以新身份回到单身会员池，外貌和装扮保持不变。原身份和经历保留在本档案，旧关系不会转给新身份，原子女不会自动成为新身份的子女。'}
  };
  const safe=value=>ui.escapeAttr(value==null?'':String(value));
  const count=value=>Number.isFinite(Number(value))?Math.max(0,Math.floor(Number(value))):0;
  const portrait=person=>person?.id?`<span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(person,{mode:'avatar',decorative:true})}</span>`:'';
  const stageOf=row=>stages[row.stage]||'已归档';
  const getChoice=(eng,actorId='')=>{
    if(!choiceBySave.has(eng.state))choiceBySave.set(eng.state,new Map());
    const choices=choiceBySave.get(eng.state);
    if(!choices.has(actorId))choices.set(actorId,{search:'',candidate:actorId,feedback:'',arrangeOpen:null,expanded:new Map()});
    return choices.get(actorId);
  };
  let clearDialog=null;

  function openDialog(title,body,buttons,restore){
    clearDialog?.();
    ui.openModal(`<section class="relationship-desk" id="monasticDialog">
      <h2 class="section-heading" id="monasticDialogTitle" tabindex="-1">${safe(title)}</h2>
      ${body}
      <div class="relationship-actions monastic-dialog-actions">${buttons}</div></section>`);
    const overlay=document.getElementById('modalOverlay'),sheet=document.getElementById('modalSheet');
    const heading=sheet.querySelector('#monasticDialogTitle');
    const previous=overlay.getAttribute('aria-labelledby');
    const finish=()=>{
      watcher.disconnect();
      if(overlay.getAttribute('aria-labelledby')===heading.id){
        if(previous==null)overlay.removeAttribute('aria-labelledby');else overlay.setAttribute('aria-labelledby',previous);
      }
      if(clearDialog===finish)clearDialog=null;
    };
    const watcher=new MutationObserver(()=>{
      const closed=overlay.classList.contains('is-hidden');
      if(closed||!sheet.contains(heading)){finish();if(closed)restore?.();}
    });
    clearDialog=finish;
    overlay.setAttribute('aria-labelledby',heading.id);
    watcher.observe(overlay,{attributes:true,attributeFilter:['class']});
    watcher.observe(sheet,{childList:true});
    sheet.querySelector('#monasticDialogBack')?.addEventListener('click',()=>ui.closeModal());
    heading.focus({preventScroll:true});
    return sheet;
  }

  function rowTitle(person,detail=''){
    return `<div class="relationship-person">${portrait(person)}<span class="relationship-identity">
      <strong>${safe(person?.name||'未登记姓名')}</strong>${detail?`<span class="item-desc">${safe(detail)}</span>`:''}
    </span></div>`;
  }

  function previewRow(row,prefs){
    const points=count(row.points),active=row.stage==='ordained',name=row.person?.name||'未登记姓名';
    const disabled=condition=>condition?' disabled':'';
    const act=(key,title,off,decor='')=>`<button type="button" class="btn-subtle" data-monastic-action="${safe(key)}" data-monastic-id="${safe(row.id)}"${disabled(off)}>${safe(title)}${decor}</button>`;
    const entries=Object.entries(milestones);
    const ready=entries.filter(([key,rule])=>!(key==='cleanse'&&row.cleansed)&&points>=rule.need).length;
    const next=entries.find(([key,rule])=>!(key==='cleanse'&&row.cleansed)&&points<rule.need)?.[1];
    const milestonesHtml=entries.map(([key,rule])=>{
      const done=key==='cleanse'&&Boolean(row.cleansed);
      return act(key,done?'已净化':rule.title,done||points<rule.need,`<small>${rule.need.toLocaleString()} 禅点</small>`);
    }).join('');
    const archiveMode=row.stage==='reborn'?'原身份封存，新身份独立进入会员池。':'原出家经历保留，个人已回到单身会员池。';
    const isOpen=prefs.expanded.get(row.id)??ready>0;
    return `<article class="dating-card relationship-controls monastic-record" data-monastic-row="${safe(row.id)}" aria-label="${safe(name+'的出家记录')}">
      <header class="monastic-record-head">
        <button type="button" class="btn-subtle monastic-profile-link" data-monastic-action="details" data-monastic-id="${safe(row.id)}" aria-label="查看${safe(name)}的人物资料">
          ${rowTitle(row.person,stageOf(row)+(row.cleansed?' · 已净化':''))}
        </button>
        <span class="monastic-points"><strong>${points.toLocaleString()}</strong> 禅点</span>
      </header>
      ${active?`<div class="relationship-actions monastic-record-actions">
          ${act('chant','念经',false)}
          ${act('teach','讲道',false)}
        </div>
        <details class="monastic-disclosure monastic-milestones"${isOpen?' open':''}>
          <summary><strong>禅点里程碑</strong><span>${ready?ready+' 项可办理':next?'距'+safe(next.title)+' '+(next.need-points).toLocaleString()+' 点':'已达最高门槛'}</span></summary>
          ${next?`<progress max="${next.need}" value="${points}" aria-label="${safe(next.title)}进度"></progress>`:''}
          <div class="relationship-actions monastic-steps">${milestonesHtml}</div>
        </details>`:`<p class="item-desc">${safe(archiveMode)}</p>`}
    </article>`;
  }

  function details(row,restore){
    const history=Array.isArray(row.history)?row.history.filter(item=>typeof item?.text==='string'&&item.text.trim()).slice(0,36):[];
    const person=row.person;
    const bits=[Number.isFinite(Number(person?.age))&&Number(person.age)>0?count(person.age)+' 岁':'',person?.gender==='M'?'男':person?.gender==='F'?'女':'',
      person?.job||'',person?.edu||''].filter(Boolean).join(' · ');
    const timeBits=[[row.enteredDay,'出家'],[row.leftDay,'结束修行']].filter(([day])=>Number.isInteger(day)&&day>0)
      .map(([day,label])=>label+'：第 '+day+' 天').join(' · ');
    openDialog('出家档案（只读）',`
      ${rowTitle(person,bits)}
      <p class="item-desc">${safe(stageOf(row))} · ${count(row.points).toLocaleString()} 禅点${row.cleansed?' · 已净化':''}</p>
      ${timeBits?`<p class="item-desc">${safe(timeBits)}</p>`:''}
      <div class="county-plan"><strong>修行与身份记录</strong>
        ${history.length?`<ol class="relationship-notes item-desc" id="monasticHistory">${history.map(item=>`<li>${Number.isInteger(item.day)&&item.day>=0?'第 '+item.day+' 天 · ':''}${safe(item.text)}</li>`).join('')}</ol>`:
        '<p class="item-desc">没有更多记录。</p>'}
      </div>
      ${Array.isArray(row.archivedRelations)&&row.archivedRelations.length?`<div class="county-plan"><strong>仅存档 · 原关系</strong>
        <ul class="item-desc">${row.archivedRelations.map(item=>`<li>${safe(item.kind)} · ${safe(item.person?.name||'未登记')}</li>`).join('')}</ul>
      </div>`:''}`,
      '<button type="button" class="btn-primary" id="monasticDialogBack">返回出家台账</button>',restore);
  }

  function confirmAction(title,person,description,callback,restore){
    const sheet=openDialog(title,`${rowTitle(person)}<p class="encounter-speech">${safe(description)}</p>`,
      '<button type="button" class="btn-subtle" id="monasticDialogBack">取消</button> <button type="button" class="btn-primary" id="monasticConfirm">确认办理</button>',restore);
    sheet.querySelector('#monasticConfirm').addEventListener('click',()=>{
      const button=sheet.querySelector('#monasticConfirm');
      if(button.disabled)return;
      button.disabled=true;
      clearDialog?.();ui.closeModal();callback();
    });
  }

  ui.renderMonasticLedger=function(pane,tabs,{actorId=window.N2?.selectedId?.()||''}={}){
    const eng=window.GameEngine,api=window.MonasticLife,view=api.snapshot(eng,actorId),S=getChoice(eng,actorId);
    const activeScope=()=>eng===window.GameEngine&&(window.N2?.selectedId?.()||'')===actorId;
    const candidates=Array.isArray(view.candidates)?view.candidates.filter(p=>p?.id):[];
    const rows=Array.isArray(view.rows)?view.rows.filter(r=>r?.id):[];
    const inPractice=rows.filter(row=>row.stage==='ordained').length;
    pane.innerHTML=tabs+`<section class="relationship-desk" id="monasticDesk">
      <header class="monastic-desk-head"><h2 class="section-heading">出家台账 <span class="relationship-tab-count" aria-label="${rows.length} 条出家档案">${rows.length}</span></h2>
        <span class="monastic-tag">修行中 ${inPractice} 位</span></header>
      <p class="item-desc monastic-caption">${actorId?'仅显示本人的出家档案。':''}出家结束活跃关系。点击头像或姓名查看资料；念经、讲道可重复。</p>
      <p class="county-plan" id="monasticFeedback" role="status" tabindex="-1" ${S.feedback?'':'hidden'}>${safe(S.feedback)}</p>
      <details class="monastic-disclosure monastic-enroll" id="monasticEnroll"${(S.arrangeOpen??rows.length===0)?' open':''}>
        <summary id="monasticEnterTitle"><strong>${actorId?'本人出家':'安排出家'}</strong><span>${candidates.length} 位可选</span></summary>
        <div class="monastic-enter-body">
          <div class="relationship-filters"${actorId?' hidden style="display:none"':''}>
            <label for="monasticSearch">按姓名查找<input type="search" id="monasticSearch" maxlength="40" placeholder="输入姓名" value="${safe(S.search)}"></label>
            <label for="monasticCandidate">在册人物<select id="monasticCandidate"></select></label>
          </div>
          <div class="county-plan" id="monasticCandidatePreview" hidden></div>
          <p class="item-desc" id="monasticCandidateHint"></p>
          <div class="relationship-actions"><button type="button" class="btn-primary" id="monasticEnter" disabled>${actorId?'本人出家':'安排出家'}</button></div>
        </div>
      </details>
      <div class="monastic-records">${rows.length?rows.map(row=>previewRow(row,S)).join(''):'<p class="item-desc monastic-empty">暂无出家档案。</p>'}</div>
    </section>`;
    pane.querySelectorAll('[data-msub]').forEach(btn=>btn.addEventListener('click',()=>{
      this.manageSubTab=btn.dataset.msub;this.renderManage();
    }));
    const desk=pane.querySelector('#monasticDesk'),select=desk.querySelector('#monasticCandidate'),search=desk.querySelector('#monasticSearch');
    const enroll=desk.querySelector('#monasticEnroll');
    enroll.querySelector('summary').addEventListener('click',()=>{S.arrangeOpen=!enroll.open;});
    desk.querySelectorAll('.monastic-milestones').forEach(el=>{
      el.querySelector('summary').addEventListener('click',()=>{S.expanded.set(el.closest('[data-monastic-row]').dataset.monasticRow,!el.open);});
    });
    const enter=desk.querySelector('#monasticEnter'),preview=desk.querySelector('#monasticCandidatePreview');
    const displayPick=()=>{
      const picked=candidates.find(p=>p.id===S.candidate);
      preview.hidden=!picked;
      preview.innerHTML=picked?rowTitle(picked,`${count(picked.age)} 岁`):'';
      enter.disabled=!picked;
    };
    const filter=()=>{
      const needle=S.search.trim().toLocaleLowerCase();
      const filtered=candidates.filter(p=>!needle||String(p.name||'').toLocaleLowerCase().includes(needle));
      select.replaceChildren(new Option(filtered.length?'请选择在册成年人':'没有符合条件的人物',''),
        ...filtered.map(p=>new Option(`${p.name} · ${count(p.age)} 岁`,p.id)));
      if(actorId)S.candidate=filtered[0]?.id||'';
      else if(!filtered.some(p=>p.id===S.candidate))S.candidate='';
      select.value=S.candidate;
      select.disabled=!filtered.length;
      desk.querySelector('#monasticCandidateHint').textContent=candidates.length?
        (filtered.length?`当前可安排出家：${filtered.length} 位成年人。`:'没有符合姓名筛选的成年人。'):'当前没有符合出家条件的在册成年人。';
      displayPick();
    };
    filter();
    search.addEventListener('input',()=>{S.search=search.value;filter();});
    select.addEventListener('change',()=>{S.candidate=select.value;displayPick();});
    const run=perform=>{
      if(!activeScope())return;
      const result=perform();
      const saved=getChoice(eng,actorId);
      saved.feedback=result?.msg||'当前无法办理，请查看人物或修行状态。';
      this.toast(saved.feedback,result?.ok?'jade':'warn');
      this.renderAll?.();
      if(pane.querySelector('#monasticDesk')===desk)this.renderMonasticLedger(pane,tabs,{actorId});
      pane.querySelector('#monasticFeedback')?.focus({preventScroll:true});
      return result;
    };
    enter.addEventListener('click',()=>{
      const person=candidates.find(p=>p.id===S.candidate);
      if(!person||!activeScope())return;
      const isCurrentPersonal=window.N2?.selectedId?.()===person.id;
      confirmAction('确认安排出家',person,isCurrentPersonal?
        '本人出家会结束婚姻、交往等活跃关系，原有经历和子女档案保留；出家后该角色将不可再选，并自动切回红娘模式查看出家台账。':
        '出家会结束婚姻、交往等活跃关系，原有经历和子女档案保留；修行期间不能继续参与其他关系台账活动。确认后请到这里查看修行档案。',
        ()=>{
          if(!activeScope()||!api.snapshot(eng,actorId).candidates.some(p=>p.id===person.id))return;
          const res=api.enter(eng,person.id,{confirmed:true});
          if(res?.ok){
            S.arrangeOpen=false;
            if(window.N2?.selectedId?.()===person.id){
              const saved=getChoice(eng);
              saved.feedback=res.msg+' 该角色已不可选，已自动切回红娘模式。';
              window.N2.select(this,'');
              this.manageSubTab='monastic';
              this.setTab('manage');
              this.toast(saved.feedback,'jade');
              return;
            }
          }
          run(()=>res);
        },()=>enter.focus({preventScroll:true}));
    });
    desk.querySelectorAll('[data-monastic-action]').forEach(btn=>btn.addEventListener('click',()=>{
      const {monasticAction:action,monasticId:id}=btn.dataset;
      if(!activeScope())return;
      const row=api.snapshot(eng,actorId).rows.find(r=>r.id===id);
      if(!row)return;
      const restore=()=>{if(btn.isConnected)btn.focus({preventScroll:true});};
      if(action==='details'){details(row,restore);return;}
      if(action==='chant'||action==='teach'){
        run(()=>api.practice(eng,id,action));
        [...pane.querySelectorAll('[data-monastic-action]')].find(el=>el.dataset.monasticAction===action&&el.dataset.monasticId===id)?.focus({preventScroll:true});
        return;
      }
      const rule=milestones[action];
      if(rule)confirmAction('确认'+rule.title,row.person,rule.description,()=>run(()=>api.milestone(eng,id,action,{confirmed:true})),restore);
    }));
  };
})();
