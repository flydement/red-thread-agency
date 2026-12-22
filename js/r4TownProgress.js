'use strict';
// Ordinary town-life milestones. Read views never create records or award money.
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,T=()=>window.N2Town,S=()=>E().state;
 const scenes=()=>window.GAME_CONFIG.SCENES,actorId=()=>N().selectedId()||'';
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const count=x=>Number.isSafeInteger(x)&&x>=0?x:0;
 const esc=x=>window.GameUI.escapeAttr(String(x??''));
 const good=msg=>({ok:true,msg}),bad=msg=>({ok:false,msg});
 const key=id=>id?'p:'+id:'office';
 const read=(id=actorId())=>{const r=S().r4TownProgress?.records?.[key(id)];return obj(r)?r:{};};
 function edit(id=actorId()){
  const s=S();
  if(!obj(s.r4TownProgress))s.r4TownProgress={};
  if(!obj(s.r4TownProgress.records))s.r4TownProgress.records={};
  const k=key(id);if(!obj(s.r4TownProgress.records[k]))s.r4TownProgress.records[k]={};
  return s.r4TownProgress.records[k];
 }
 const transact=fn=>window.M3VenueInvites.saveAction(E(),fn,'存档未写入，手账及奖励均未改变。');
 const current=()=>{const id=actorId(),a=N().actor();return id&&a?.id===id&&N().playable(a)?a:null;};
 const btn=(label,act,disabled=false)=>`<button class="btn-subtle r4-town-button" type="button" data-town-action="${esc(act)}" ${disabled?'disabled':''}>${esc(label)}</button>`;
 const panel=(name,content)=>`<details class="r4-town-panel"><summary>${esc(name)}</summary>${content}</details>`;
 const sections=[],actions=new Map();
 const add=(name,render)=>sections.push({name,render});
 const register=(name,fn)=>actions.set(name,fn);
 function run(action){
  const [name,...args]=String(action).split('|'),fn=actions.get(name);
  return fn?fn(...args):bad('该事项不存在。');
 }
 const milestones=[{id:'visit5',field:'visited',goal:5,reward:100},{id:'visit12',field:'visited',goal:12,reward:240},{id:'visit22',field:'visited',goal:22,reward:500},{id:'stamp6',field:'stamps',goal:6,reward:180},{id:'stamp12',field:'stamps',goal:12,reward:360},{id:'stamp22',field:'stamps',goal:22,reward:800}];
 const title=m=>(m.field==='visited'?'探访':'集章')+' '+m.goal+' 个街区';
 const validRecord=(r,k)=>obj(r[k])?r[k]:{};
 register('claim-explore',id=>{
  const a=current(),m=milestones.find(x=>x.id===id);
  if(!a||!m)return bad('请选择居民及有效里程碑。');
  if(validRecord(read(),'exploration')[id]||T().progress()[m.field]<m.goal)return bad('未达成或已经领取。');
  return transact(()=>{
   if(!N().credit(m.reward,a.id,{source:'personal'}))return bad('个人钱包无法收款。');
   const r=edit();r.exploration={...validRecord(r,'exploration'),[id]:S().day};return good('已领取 '+m.reward+' 元探索奖励。');
  });
 });
 register('visit-scene',id=>{
  if(!current()||!Object.hasOwn(scenes(),id))return bad('街区无法访问。');
  // Navigation itself uses the existing game route and restrictions.
  const result=T().travel(id);
  if(result?.ok)window.GameUI.closeModal();
  return result;
 });
 add('街区探索与盖章',()=>{
  if(!current())return '<p>请切换到居民，使用该居民的真实街区访问和盖章记录。</p>';
  const p=T().progress(),claims=validRecord(read(),'exploration');
  return `<p>足迹 ${p.visited}/${p.total} · 印章 ${p.stamps}/${p.total}</p><div class="r4-town-list">`+milestones.map(m=>`<div class="r4-town-row"><span>${title(m)} · ¥${m.reward}</span>${btn(claims[m.id]?'已领取':p[m.field]>=m.goal?'领取':'未达成','claim-explore|'+m.id,!!claims[m.id]||p[m.field]<m.goal)}</div>`).join('')+
    '</div><div class="r4-town-list">'+Object.entries(scenes()).map(([id,sc])=>{const r=T().read(id);return `<div class="r4-town-row"><span>${esc(sc.shortName||sc.name)} · ${r.visited?'已探访':'未探访'} · ${r.stamp?'已盖章':'未盖章'}</span>${btn('前往','visit-scene|'+id)}</div>`;}).join('')+'</div>';
 });
 function render(root,status=''){
  const state=S(),id=actorId(),slot=E().saveSlot,day=state.day;
  const opened=new Set([...root.querySelectorAll('details[open]')].map(el=>el.dataset.townPanel));
  root.innerHTML='<h3>县城手账 · '+esc(id?current()?.name||'居民':'红娘')+'</h3><p>真实生活记录、里程碑、街区任务。各身份独立记录。</p><div role="status" class="r4-town-status">'+esc(status)+'</div>'+sections.map(({name,render:draw})=>panel(name,draw())).join('');
  root.querySelectorAll('details.r4-town-panel').forEach((el,i)=>{el.dataset.townPanel=sections[i].name;el.open=opened.has(sections[i].name)||(!opened.size&&i===0);});
  root.onclick=event=>{
   const b=event.target.closest('[data-town-action]');if(!b||!root.contains(b)||b.disabled)return;
   if(!root.isConnected||state!==S()||slot!==E().saveSlot||day!==S().day||id!==actorId())return;
   const out=run(b.dataset.townAction);if(root.isConnected)render(root,out?.msg||'');
  };
 }
 window.R4TownProgress={render,run,read};
})();
