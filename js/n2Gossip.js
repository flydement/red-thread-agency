'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const topics={family:'家庭往事',social:'街坊往来'};
  const fail=msg=>({ok:false,msg});
  const state=()=>E().state;
  const list=()=>Array.isArray(state().n2GossipNotes)?state().n2GossipNotes:[];
  const person=id=>N().people().find(p=>p.id===id);
  const scene=()=>window.GAME_CONFIG.SCENES[state().currentScene];
  const enabled=()=>window.HouseholdRelations.adults(E());
  function source(id){
    const sc=scene();
    if(sc?.keyNpc?.id===id)return {id,name:sc.keyNpc.name,street:sc.name};
    if(sc?.id==='shop'&&id==='n2-matchmaker')return {id,name:'红娘',street:sc.name};
    if(sc?.id==='shop'&&['npc_xiaomei','staff_rec'].includes(id)&&(state().staff||[]).includes('receptionist'))
      return {id:'npc_xiaomei',name:'前台小妹',street:sc.name};
    return null;
  }
  const ordinary={
    family:['街坊说近来看见这位人物筷子多备了一双，也可能只是待客。','有人说这位街坊很关心孩子的事，谁家的事没人讲清。','这桩家庭往事传了好几个版本，没有可靠细节。'],
    social:['有人说这位街坊最近常跑两处街区，也可能只是工作。','茶馆里提到这位街坊近来忙着串门，具体缘由没人知道。','有人把不同日子的碰面连成一个故事，没法核实。']
  };
  const pick=(a,b,c)=>{
    let h=0;for(const ch of a+'|'+b+'|'+c)h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;
    return h;
  };
  function confirmedPublic(id,topic){
    const s=state();
    if(topic==='family')return (s.secretFamilyRecords||[]).some(x=>x?.status==='born'&&x.exposed===true&&x.parentIds?.includes(id));
    return (s.neighborAffairs||[]).some(r=>r?.participantIds?.includes(id)&&(r.status==='exposed'||r.wasExposed===true));
  }
  function hear(npcId,targetId,topic){
    const actor=N().actor(),npc=source(npcId),target=person(targetId);
    if(!actor||!npc||!target||target.id===actor.id||!N().known(target.id))return fail('请在当前街区找到 NPC，并选择本人认识的街坊。');
    if(!enabled()||!Object.hasOwn(topics,topic))return fail('需开启成人关系与家庭剧情，才能询问此类传闻。');
    const old=list(),day=state().day,previous=old.find(r=>r.ownerId===actor.id&&r.subjectId===target.id&&r.npcId===npc.id&&r.topic===topic&&r.day===day);
    if(previous)return {ok:true,msg:'同一天问同一位 NPC，只会听到相同线索。',row:previous};
    const actual=confirmedPublic(target.id,topic);
    const msg=actual?(topic==='family'?'有已公开的亲子往事，NPC 不提供孩子姓名、身份或未公开档案。':'有已公开的往来事件，NPC 不提供私密次数和参与细节。'):
      ordinary[topic][pick(npc.id,target.id,day+topic)%ordinary[topic].length];
    const row={ownerId:actor.id,subjectId:target.id,npcId:npc.id,sourceName:npc.name,street:npc.street,topic,day,kind:actual?'public':'rumor',msg};
    const own=old.filter(r=>r.ownerId===actor.id).slice(-39);
    const others=old.filter(r=>r.ownerId!==actor.id).slice(-400);
    state().n2GossipNotes=[...others,...own,row];N().save();
    return {ok:true,msg:actual?'已记入公开线索。':'已记下传闻，尚未证实。',row};
  }
  const notes=id=>N().actor()?.id===id?list().filter(r=>r.ownerId===id).slice().reverse():[];
  function renderClue(ui,row,route=false){
    const esc=ui.escapeAttr,target=person(row.subjectId),kind=row.kind==='public'?'公开线索':'未经证实';
    return `<article class="county-plan n2-gossip-clue">
      <p><strong>${esc(target?.name||'暂不在档的人物')} · ${esc(topics[row.topic]||'街坊消息')}</strong> <span class="county-tag">${kind}</span></p>
      <p class="item-desc">第 ${Number(row.day)||0} 天 · ${esc(row.street)} · ${esc(row.sourceName)}</p>
      <p>${esc(row.msg)}</p>
      ${route&&target?`<button class="btn-subtle" type="button" data-n2-gossip-subject="${esc(target.id)}">找本人聊聊</button>`:''}
    </article>`;
  }
  function bindRoutes(pane,ui,id){
    pane.querySelectorAll('[data-n2-gossip-subject]').forEach(btn=>btn.onclick=()=>{
      if(N().actor()?.id!==id)return;
      const target=person(btn.dataset.n2GossipSubject);if(target)window.N2Conversation.open(ui,target);
    });
  }
  function open(ui,npcId,feedback='',clue=null){
    const actor=N().actor(),npc=source(npcId),esc=ui.escapeAttr;
    if(!actor||!npc)return;
    const known=N().people().filter(p=>p.id!==actor.id&&N().known(p.id));
    ui.openModal(`<section class="relationship-desk" id="n2GossipVisit"><h2 class="section-heading">${esc(npc.name)} · 街坊闲聊</h2>
      <p class="item-desc">${esc(npc.street)}。NPC 只转述公开线索或未经证实的闲谈，不会确定秘密亲子身份或报出私密次数。</p>
      ${!enabled()?'<p class="item-desc">如要打听家庭传闻，请先切回红娘，在「县城来信」开启成人关系与家庭剧情。</p>':
        known.length?`<label class="n2-label">打听已认识的人 <select id="n2GossipTarget">${known.map(p=>`<option value="${esc(p.id)}" ${p.id===clue?.subjectId?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
        <label class="n2-label">话题 <select id="n2GossipTopic">${Object.entries(topics).map(([id,label])=>`<option value="${id}" ${id===clue?.topic?'selected':''}>${label}</option>`).join('')}</select></label>
        <button type="button" class="btn-primary" id="n2GossipAsk">聊聊八卦（免费）</button>`:'<p>先认识一位会员，再来问相关消息。</p>'}
      <p class="item-desc" id="n2GossipFeedback" role="status">${esc(feedback)}</p>
      ${clue?renderClue(ui,clue,true):''}
      <div class="county-choices"><button type="button" class="btn-subtle" id="n2GossipNotes">我的传闻手账</button>
      <button type="button" class="btn-subtle" id="n2GossipClose">关闭</button></div></section>`);
    const pane=document.getElementById('n2GossipVisit');
    pane.querySelector('#n2GossipAsk')?.addEventListener('click',()=>{
      if(N().actor()?.id!==actor.id)return ui.closeModal();
      const r=hear(npc.id,pane.querySelector('#n2GossipTarget').value,pane.querySelector('#n2GossipTopic').value);
      open(ui,npc.id,r.msg,r.row);
    });
    pane.querySelector('#n2GossipNotes').onclick=()=>notebook(ui,npc.id);
    pane.querySelector('#n2GossipClose').onclick=()=>ui.closeModal();
    bindRoutes(pane,ui,actor.id);
  }
  function notebook(ui,npcId){
    const actor=N().actor();if(!actor)return;
    const feed=enabled()?notes(actor.id).slice(0,15):[];
    ui.openModal(`<section class="relationship-desk" id="n2GossipNotebook"><h2 class="section-heading">我的传闻手账</h2>
      <p class="item-desc">只存本人听过的消息。未经证实的闲谈不会改变婚姻、子女归属或互动次数。</p>
      ${feed.map(row=>renderClue(ui,row,true)).join('')||'<p>暂无可查看的线索。可去街景点击固定 NPC 打听。</p>'}
      <button type="button" class="btn-subtle" id="n2GossipBookClose">${npcId?'返回闲聊':'关闭'}</button></section>`);
    const pane=document.getElementById('n2GossipNotebook');
    pane.querySelector('#n2GossipBookClose').onclick=()=>npcId&&source(npcId)?open(ui,npcId):ui.closeModal();
    bindRoutes(pane,ui,actor.id);
  }
  window.N2Gossip={open,hear,source,notes,notebook};
})();
