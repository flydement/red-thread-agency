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

    plays.push({key:'desk',title:'安排台',go:()=>openTab('home')},
      {key:'schedule',title:'安排日程',go:()=>openTab('schedule')});
    for(const [id,title,ok] of [
      ['moments','夜话与邂逅',true],['gather','夜聚',window.A5NightGather.available()],
      ['free','自由之夜',window.A5Free.available()],['freeplay','自由场',window.A5FreePlay.available()]
    ])if(ok)plays.push({key:id,title,go:()=>window.M3Desk.open(id)});
    for(const [id,title] of [['anonymous','匿名者'],['outside','第三者'],['private-companion','私密伴侣'],['neighbors','友邻']]){
      ledgers.push({key:id,title,go:()=>show(id)});
    }
    return {pending,plays,ledgers};
  }
  function markup(){
    const data=snapshot();
    if(!data)return '';
    const {pending,plays,ledgers}=data;
    const next=pending[0];
    const button=row=>`<button type="button" data-evening-go="${esc(row.key)}">${esc(row.title)}${row.note?`<small>${esc(row.note)}</small>`:''}</button>`;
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
