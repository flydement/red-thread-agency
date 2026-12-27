'use strict';
// A private, read-only index into existing loops. Opening a link never starts
// a round, agrees for somebody, advances time, or records participation.
(()=>{
  const ui=window.GameUI,desk=window.A5AdultDesk;
  const esc=text=>ui.escapeAttr(String(text));
  let expanded=false;
  window.A5View.onChange(()=>{expanded=false;});
  const enabled=()=>Boolean(desk.visible()&&window.N2.selectedId()===window.N2.actor()?.id);
  const show=(section,selector)=>ui.navigateDesk('manage',section,selector);
  const toDesk=selector=>show('a5-desk',selector||'#a5DeskRoot');
  const openTab=(id,selector)=>{desk.setTab(id);toDesk(selector);};

  function snapshot(){
    if(!enabled())return null;
    const rounds=window.A5PlayRounds,rec=desk.read(),current=rounds.openRound();
    const follow=rounds.pendingFollow().length,pact=window.A5Pact.due().length;
    const pending=[],plays=[],ledgers=[];
    const add=(key,title,note,go)=>pending.push({key,title,note,go});
    if(current)add('round','继续回合','返回上次停下的步骤',()=>{desk.showOpenRound();toDesk('.a5-now');});
    if(rec.aftermath?.pending)add('after','事后选择','查看尚未决定的后续',()=>openTab('after','[data-a5-tab="after"]'));
    if(follow&&!current)add('follow','查看待续',follow+' 条已到期',()=>openTab('home','[data-a5-follow-home]'));
    const free=window.A5FreePlay.continuations();
    const resume=row=>add('play-'+row.id,row.label,row.note,()=>{
      window.A5FreePlay.focus(row.id);
      window.M3Desk.open('freeplay');
    });
    free.filter(row=>!row.later).forEach(resume);
    if(pact)add('pact','伴侣约定',pact+' 项今天可以做',()=>openTab('partner','.a5-pact-list'));
    free.filter(row=>row.later).forEach(resume);

    const e=window.GameEngine,a=window.N2.actor();
    const prof=a?window.N2.profile(a.id):null,fp=prof?.a5FreePlay||{};
    const fpUsed=fp.intimateDay===e?.state?.day,photoDone=fp.photoDay===e?.state?.day;
    const photoCount=Array.isArray(fp.photos)?fp.photos.length:0;
    const afterPeerId=fpUsed&&!photoDone&&Array.isArray(fp.lastCrew)?fp.lastCrew.find(id=>id&&id!==a?.id&&window.N2.lookup(id)):null;
    if(afterPeerId&&window.A5FreePlay.available()){
      const ap=window.N2.lookup(afterPeerId);
      add('after-photo','事后约拍私房写真','邀 '+(ap?.name||'对方')+' 拍一组',()=>{
        window.A5FreePlay.focus('photo',{more:{peer:afterPeerId}});
        window.M3Desk.open('freeplay');
      });
    }
    const freeOn=Boolean(e&&window.A5Free?.config?.(e)?.on);
    plays.push({key:'desk',title:'安排台',go:()=>openTab('home')},
      {key:'schedule',title:'安排日程',go:()=>openTab('schedule')});
    for(const [id,title,ok,note] of [
      ['moments','夜话与邂逅',true,''],['gather','夜聚',window.A5NightGather.available(),''],
      ['free','自由之夜',window.A5Free.available(),freeOn?'自由模式 · 开':''],
      ['freeplay','自由场',window.A5FreePlay.available(),fpUsed?'今日已结算':'今日可结算'],
      ['photo','私房写真',window.A5FreePlay.available(),photoDone?'今日已拍':photoCount?'相册 '+photoCount+' 张':'可约拍']
    ])if(ok)plays.push({key:id,title,note,go:()=>window.M3Desk.open(id)});
    const anonCount=e&&a?window.AnonymousLedger?.countForPerson?.(e,a.id):0;
    const marriage=e&&a?(e.state?.marriages||[]).find(m=>m&&!e.isMarriageArchived?.(m)&&[m.male?.id,m.female?.id].includes(a.id)):null;
    const thirdCount=marriage?(window.HouseholdRelations?.getVisible?.(e,marriage)||[]).filter(r=>r&&r.state!=='hidden').length:0;
    const outsideCases=e&&a?window.HouseholdRelations?.profileOutsideCases?.(e,a.id)||[]:[];
    const pcCount=e&&a?window.PrivateCompanion?.count?.(e,a.id,{includeEnded:false})||0:0;
    const neighborThreads=e&&a?(window.NeighborAffairs?.snapshot?.(e)?.threads||[]).filter(t=>t?.people?.some(p=>p.id===a.id)).length:0;
    const ledgerNotes={
      anonymous:Number.isSafeInteger(anonCount)&&anonCount>0?anonCount+' 次':'暂无',
      outside:thirdCount>0?thirdCount+' 位':outsideCases.length>0?outsideCases.length+' 段':'暂无',
      'private-companion':pcCount>0?pcCount+' 段':'暂无',
      neighbors:neighborThreads>0?neighborThreads+' 段':'暂无'
    };
    for(const [id,title] of [['anonymous','匿名者'],['outside','第三者'],['private-companion','私密伴侣'],['neighbors','友邻']]){
      ledgers.push({key:id,title,note:ledgerNotes[id],go:()=>show(id)});
    }
    return {pending,plays,ledgers,meta:{fpUsed,photoCount}};
  }
  function markup(){
    const data=snapshot();
    if(!data)return '';
    const {pending,plays,ledgers,meta}=data;
    const next=pending[0];
    const button=row=>`<button type="button" data-evening-go="${esc(row.key)}">${esc(row.title)}${row.note?`<small>${esc(row.note)}</small>`:''}</button>`;
    const kpis=`<div class="a5-ledger-kpis" aria-label="今晚概览" style="margin:6px 0 8px">
      <div class="${pending.length?'is-hi':''}"><span>待续安排</span><strong>${pending.length} 项</strong></div>
      <div><span>自由场状态</span><strong>${meta.fpUsed?'今日已结算':'今日可结算'}</strong></div>
      <div><span>私房相册</span><strong>${meta.photoCount} 张</strong></div>
    </div>`;
    return `<section class="a5-evening" aria-label="今晚与后续">
      <div class="a5-eve-head">
        <button type="button" data-evening-toggle aria-expanded="${expanded}" aria-controls="a5EveningBody">
          <svg aria-hidden="true" viewBox="0 0 24 24" class="a5-symbol"><path d="M20.5 14A9 9 0 0 1 10 3a9 9 0 1 0 10.5 11Z"/><path d="M17 3v6m-3-3h6"/></svg>
          今晚与后续${next?`<span>${pending.length}</span>`:''}
        </button>
        ${next?`<button type="button" data-evening-next="${esc(next.key)}">${esc(next.title)} ›</button>`:
          '<button type="button" data-evening-next="desk">安排台 ›</button>'}
      </div>
      <div id="a5EveningBody" ${expanded?'':'hidden'}>
        ${kpis}
        ${pending.length?`<h3>未完成的安排</h3><div class="a5-eve-pending">${pending.map(button).join('')}</div>`:''}
        <h3>夜晚玩法</h3><div class="a5-eve-plays">${plays.map(button).join('')}</div>
        <h3>关系台账</h3><div class="a5-eve-ledgers">${ledgers.map(button).join('')}</div>
      </div>
    </section>`;
  }
  function bind(pane){
    const root=pane.querySelector('.a5-evening');
    if(!root)return;
    window.A5View.guard(root,enabled);
    root.onclick=event=>{
      const button=event.target.closest('button');
      if(!button||!root.isConnected)return;
      if(button.hasAttribute('data-evening-toggle')){
        expanded=!expanded;
        root.querySelector('#a5EveningBody').hidden=!expanded;
        button.setAttribute('aria-expanded',String(expanded));
        return;
      }
      const key=button.dataset.eveningGo||button.dataset.eveningNext;
      const data=snapshot();
      const item=data&&[...data.pending,...data.plays,...data.ledgers].find(row=>row.key===key);
      if(!item){ui.renderActiveTab();ui.toast('这项安排已经变化，请重新查看。','warn');return;}
      item.go();
    };
  }
  function open(){
    if(!enabled())return;
    expanded=true;
    ui.navigateDesk('matchboard','todo','[data-evening-toggle]');
  }
  window.A5Evening=Object.freeze({markup,bind,open});
})();
