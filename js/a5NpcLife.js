'use strict';
// A5.51 街坊动态：按日期、类别、人物追溯沙盒人物的自主行为。只读记录，不改任何数据。
(() => {
  const labels={work:'工作',social:'社交',invite:'邀约',romanceFamily:'感情与家庭',career:'进修',relocation:'迁居',daily:'休息',marry:'恋爱与结婚',loving:'夫妻恩爱',children:'怀孕生子'};
  const E=()=>window.GameEngine,label=id=>labels[id]||'其他',DAYS=7;
  const rows=()=>window.R4Scheduler.getDailySummary(E()).filter(r=>r.day>E().state.day-DAYS&&r.day<=E().state.day);
  const enabled=()=>E().isSandbox()&&window.R4Scheduler.getConfig(E()).enabled;
  const summary=()=>{const n=rows().filter(r=>r.day===E().state.day).length;return n?'今天 '+n+' 件事':'今天还没有动静';};
  function open(ui,{cat='all',who='',back}={}){
    if(!E().isSandbox())return ui.toast('街坊动态只在沙盒里记录。','warn');
    const esc=ui.escapeAttr,list=rows(),people=new Map(),periods=window.GAME_CONFIG.PERIODS||[];
    for(const r of list)for(const id of r.knownToIds)if(!people.has(id)){const p=window.N2.lookup(id);if(p)people.set(id,p.name);}
    const cats=[...new Set(list.map(r=>r.category))],show=list.filter(r=>(cat==='all'||r.category===cat)&&(!who||r.knownToIds.includes(who))).reverse();
    const days=[...new Set(show.map(r=>r.day))];
    ui.openModal('<section id="a5NpcLife" class="a5-npc"><h2 class="section-heading">街坊动态</h2>'+
      '<p class="item-desc">最近 '+DAYS+' 天 · '+(window.N2.selectedId()?'只显示公开的和与你有关的事':'显示全部记录')+(enabled()?'':' · 自主行为已关闭')+'</p>'+
      '<label class="n2-label">看谁<select data-npc-who><option value="">所有人</option>'+[...people].map(([id,name])=>'<option value="'+esc(id)+'" '+(id===who?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>'+
      '<div class="a5-sb-tabs" role="group" aria-label="动态类别">'+['all',...cats].map(id=>'<button type="button" data-npc-cat="'+esc(id)+'" aria-pressed="'+(id===cat)+'">'+(id==='all'?'全部':label(id))+'</button>').join('')+'</div>'+
      (days.length?days.map(day=>'<h3>第 '+day+' 天'+(day===E().state.day?' · 今天':'')+'</h3><ul class="a5-npc-list">'+show.filter(r=>r.day===day).map(r=>
        '<li><small>'+esc(periods[r.period]?.name||'')+' · '+label(r.category)+'</small><span>'+esc(r.summary)+'</span><div>'+
        r.knownToIds.filter(id=>people.has(id)).map(id=>'<button type="button" class="btn-subtle" data-npc-person="'+esc(id)+'" aria-label="查看'+esc(people.get(id))+'的资料">'+esc(people.get(id))+'</button>').join('')+'</div></li>').join('')+'</ul>').join(''):
        '<p class="county-plan">还没有符合的记录。在沙盒工具箱打开「人物自主行为」，再推进时段。</p>')+
      '<button type="button" class="btn-subtle" data-npc-close>'+(back?'返回':'关闭')+'</button></section>');
    const el=document.getElementById('a5NpcLife'),again=x=>open(ui,{cat,who,back,...x});
    el.querySelector('[data-npc-who]').onchange=ev=>again({who:ev.target.value});
    for(const b of el.querySelectorAll('[data-npc-cat]'))b.onclick=()=>again({cat:b.dataset.npcCat});
    for(const b of el.querySelectorAll('[data-npc-person]'))b.onclick=()=>{const p=window.N2.lookup(b.dataset.npcPerson);if(!p)return;if(window.N2.selectedId())window.N2.openPeerProfile(ui,p);else ui.openCharacterProfileModal(p);};
    el.querySelector('[data-npc-close]').onclick=()=>back?back():ui.closeModal();
  }
  window.A5NpcLife={open,label,summary,enabled};
})();
