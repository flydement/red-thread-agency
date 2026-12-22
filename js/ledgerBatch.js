'use strict';
(function(){
  const actions={
    marriage:{label:'批量结婚'},
    dating:{label:'推进交往'},
    warm:{label:['闲聊联络','谈心']},
    date:{label:'约会升温'},
    care:{label:['茶馆联络','主题谈心']},
    end:{label:['退回名册／结束联络','劝分'],destructive:true}
  };
  const menus={friends:['marriage','dating','warm','care','end'],dating:['marriage','warm','date','care','end']};
  const label=(kind,action)=>Array.isArray(actions[action].label)?actions[action].label[kind==='friends'?0:1]:actions[action].label;
  const rows=(eng,kind)=>kind==='friends'?[...(eng.state.friends||[]),...window.AnonymousVenues.listedFriends(eng)]:(eng.state.dating||[]);
  const people=row=>[row.male,row.female];
  const ids=row=>JSON.stringify(people(row).map(p=>p.id));
  const names=row=>people(row).map(p=>p.name).join(' 与 ');
  const reason=(eng,kind,row,action)=>{
    const [a,b]=people(row);
    if(!a?.id||!b?.id||a.id===b.id||[a,b].some(p=>p.dead||p.deceased||p.arrested||window.MonasticLife?.isUnavailable(eng,p.id)))return '人物已不在当前关系名单中。';
    if(action==='end')return '';
    if(action==='care'){
      const offer=eng.ledgerCareOffer(kind,row.id);
      return offer.reason?.startsWith('现金不足')?'':offer.reason||'';
    }
    if(kind==='dating'&&window.FamilyLife.related(eng,a.id,b.id))return '双方是近亲，不能安排这项交往操作。';
    if(action==='warm')return '';
    if([a,b].some(p=>!(p.age>=18)))return '双方需年满 18 岁。';
    if(action==='date')return '';
    if(row.pendingFriend)return row.reasons?.join('；')||'这组需先满足普通朋友的推进条件。';
    if(window.FamilyLife.related(eng,a.id,b.id))return '双方是近亲，不能推进关系。';
    if([a,b].some(p=>p.needsParentConfirm||p.willingness===0))return '有人尚未确认意愿或目前不愿推进。';
    if(!window.RelationshipOrientation.mutual(a,b))return '双方匹配偏好不相符。';
    const preference=eng.romanticPreferenceReason(a,b);
    if(preference)return preference;
    if(action==='marriage'&&eng.isWeddingConflict(a,b))return '职业冲突，不自动办理领证。';
    if(kind==='friends'){
      const threshold=action==='marriage'?72:50;
      return (row.familiarity||0)<threshold?`熟悉度需达到 ${threshold}（当前 ${row.familiarity||0}）。`:'';
    }
    return eng.getDatingBreakupRisk(row).canMarry?'':`需感情度 ≥ 72，或约会 ≥ 2 次且感情度 ≥ 65（当前 ${row.affection??60} · 约会 ${row.dates||0} 次）。`;
  };
  function quote(eng,kind,row,action){
    const block=reason(eng,kind,row,action);
    return {block,cost:block?0:action==='date'?60:action==='care'?eng.ledgerCareOffer(kind,row.id).fee:0};
  }
  function execute(eng,kind,row,action){
    if(action==='marriage')return kind==='friends'?eng.promoteFriendToMarriage(row.id):eng.promoteDatingToMarriage(row.id);
    if(action==='dating')return eng.promoteFriendToDating(row.id);
    if(action==='date')return eng.dateDatingCouple(row.id);
    if(action==='care')return eng.purchaseLedgerCare(kind,row.id);
    if(row.pendingFriend)return window.AnonymousVenues.pendingFriendAction(eng,row.id,action==='end'?'remove':'warm');
    if(action==='warm')return kind==='friends'?eng.chatFriendPair(row.id,'warm'):eng.chatDatingCouple(row.id,'warm');
    return kind==='friends'?eng.returnFriendToRoster(row.id):eng.breakupDating(row.id,'经红娘劝分，好聚好散',true);
  }
  function open(ui,kind,initial,trigger){
    const eng=window.GameEngine,state=eng.state,esc=x=>ui.escapeAttr(x);
    const list=menus[kind], area=kind==='friends'?'朋友':'交往';
    ui.openModal(`<h2 class="section-heading">${area} · 批量操作</h2>
      <p class="item-desc">同一批只办理一个操作。未选中或不符合条件的关系保留原样。</p>
      <label class="ledger-batch-picker" for="ledgerBatchAction">处理方式</label>
      <select id="ledgerBatchAction">${list.map(a=>`<option value="${a}">${label(kind,a)}</option>`).join('')}</select>
      <div class="county-choices">
        <button type="button" class="btn-subtle" id="ledgerBatchSelectAll">全选符合条件</button>
        <button type="button" class="btn-subtle" id="ledgerBatchClear">清空勾选</button>
      </div>
      <div id="ledgerBatchRows"></div>
      <p class="item-desc" id="ledgerBatchStatus" role="status"></p>
      <div class="county-choices">
        <button type="button" class="btn-primary" id="ledgerBatchApply" disabled>确认办理</button>
        <button type="button" class="btn-subtle" id="ledgerBatchClose">关闭</button>
      </div>`);
    const sheet=document.getElementById('modalSheet'),get=id=>sheet.querySelector('#'+id);
    const picker=get('ledgerBatchAction'),box=get('ledgerBatchRows'),status=get('ledgerBatchStatus');
    const submit=get('ledgerBatchApply'),all=get('ledgerBatchSelectAll'),clear=get('ledgerBatchClear');
    let plan=[],done=false,busy=false;
    const inputs=()=>[...box.querySelectorAll('input[type=checkbox]:enabled')];
    const picked=()=>inputs().filter(el=>el.checked).map(el=>plan[Number(el.value)]);
    const update=()=>{
      const chosen=picked(), cost=chosen.reduce((n,p)=>n+p.cost,0);
      status.textContent=`已选 ${chosen.length} 对 · 不符合条件 ${plan.filter(p=>p.block).length} 对${cost?` · 共 ¥${cost.toLocaleString()}`:''}${cost>eng.state.money?' · 余额不足，请减少勾选。':''}`;
      submit.disabled=done||!chosen.length||cost>eng.state.money;
      submit.textContent=label(kind,picker.value)+' · 确认';
      all.disabled=done||!inputs().length||chosen.length===inputs().length;
      clear.disabled=done||!chosen.length;
    };
    const refresh=()=>{
      if(eng.state!==state){ui.closeModal();return;}
      done=false;
      const action=picker.value;
      plan=rows(eng,kind).filter(r=>r?.id&&r.male?.id&&r.female?.id).map(row=>({
        id:row.id,ids:ids(row),names:names(row),...quote(eng,kind,row,action)
      }));
      box.innerHTML=plan.length?plan.map((p,i)=>`<label class="ledger-batch-row county-plan">
        <input type="checkbox" value="${i}" ${p.block?'disabled':action==='marriage'?'checked':''}>
        <span><strong>${esc(p.names)}</strong>${p.block?`<small>${esc(p.block)}</small>`:
          p.cost?`<small>¥${p.cost.toLocaleString()}</small>`:''}</span></label>`).join(''):
        '<p class="item-desc">当前列表没有可处理的关系。</p>';
      update();
    };
    picker.value=initial;
    picker.addEventListener('change',refresh);
    box.addEventListener('change',update);
    all.addEventListener('click',()=>{inputs().forEach(e=>e.checked=true);update();});
    clear.addEventListener('click',()=>{inputs().forEach(e=>e.checked=false);update();});
    get('ledgerBatchClose').addEventListener('click',()=>{
      ui.closeModal();
      (trigger?.isConnected?trigger:document.getElementById(trigger?.id))?.focus({preventScroll:true});
    });
    submit.addEventListener('click',async()=>{
      if(done||busy||eng.state!==state)return;
      const action=picker.value,chosen=picked();
      if(!chosen.length)return;
      const quoted=chosen.reduce((n,p)=>n+p.cost,0);
      const effect=action==='end'?(kind==='dating'?'分手双方会回到名册，并互记前任。':'结束联络不记前任；已存在的其他关系不变。'):'不符合条件的仍留在原列表。';
      if(action==='end'){
        const msg=`确认对勾选的 ${chosen.length} 对执行「${label(kind,action)}」？${effect}`;
        const ok=ui.confirmDialog?await ui.confirmDialog({title:'结束关系确认',message:msg,confirmLabel:'确认执行',cancelLabel:'取消',tone:'warn'}):window.confirm(msg);
        if(!ok)return;
      }
      if(eng.state!==state)return;
      if(quoted>state.money){update();return;}
      busy=true;
      const results=[],used=new Set(),previous=ui._batchMatchApplying;
      let paid=0;
      ui._batchMatchApplying=true;
      try{
        for(const p of chosen){
          const row=(p.id.startsWith('pending-friend:')?window.AnonymousVenues.listedFriends(eng):state[kind]||[]).find(x=>x.id===p.id);
          if(!row?.male||!row?.female||ids(row)!==p.ids){
            results.push({...p,reason:'名单已变动，未办理。'});continue;
          }
          const q=quote(eng,kind,row,action);
          const idsNow=people(row).map(x=>x.id);
          const conflicts=(action==='marriage'||action==='dating')&&idsNow.some(id=>used.has(id)||
            (kind==='friends'&&(state.dating||[]).some(r=>r.male?.id===id||r.female?.id===id))||
            (state.marriages||[]).some(r=>!eng.isMarriageArchived(r)&&(r.male?.id===id||r.female?.id===id)));
          if(q.block||q.cost!==p.cost||q.cost>state.money||conflicts){
            results.push({...p,reason:q.block||(conflicts?'人物已在另一组关系中。':'费用或余额已变动，未办理。')});continue;
          }
          const r=execute(eng,kind,row,action);
          if(r?.ok){paid+=q.cost;idsNow.forEach(id=>used.add(id));}
          results.push({...p,reason:r?.ok?'':r?.msg||'条件不足，未办理。'});
        }
      } finally{ui._batchMatchApplying=previous;busy=false;}
      done=true;
      const passed=results.filter(p=>!p.reason).length;
      status.textContent=`完成 ${passed} 对，未办理 ${results.length-passed} 对${paid?` · 已支出 ¥${paid.toLocaleString()}`:''}。`;
      box.innerHTML=results.map(p=>`<p class="county-plan ledger-batch-result"><strong>${esc(p.names)}</strong> · ${p.reason?esc(p.reason):'已办理'}</p>`).join('');
      all.disabled=clear.disabled=submit.disabled=true;
      ui.renderAll();
    });
    refresh();
  }
  function markup(){
    return `<div class="county-choices ledger-batch-entry">
      <button type="button" class="btn-jade" id="btnLedgerBatchMarriage">批量结婚</button>
      <button type="button" class="btn-subtle" id="btnLedgerBatchActions">批量处理关系</button>
    </div>`;
  }
  function bind(ui,pane,kind){
    for(const [id,action] of [['btnLedgerBatchMarriage','marriage'],['btnLedgerBatchActions','warm']]){
      const trigger=pane.querySelector('#'+id);
      trigger?.addEventListener('click',()=>open(ui,kind,action,trigger));
    }
  }
  window.LedgerBatch={markup,bind};
})();
