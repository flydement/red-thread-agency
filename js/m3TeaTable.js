'use strict';
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
 const fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 const topics=Object.freeze({
  oldshop:{label:'老店的招牌',opening:'老茶馆那块招牌掉了一角。掌柜说不换，可路过的人总问起。',
   choices:[['warm','问问是哪一年来的，陪掌柜慢慢讲。','我也想知道。这块牌子肯定记得比我们多。'],
    ['practical','先把它修牢，旧字和旧颜色都留下。','对，修牢是第一件事。旧字描一下就好。'],
    ['playful','给缺掉的一角办个小展，说不定比招牌还红。','那我来写展签：「据说是给一阵风拐跑了。」']]},
  sunday:{label:'偷得半天空',opening:'掌柜今天要晚半天开门，说要给自己放个假。如果你多出半天，会拿来做什么？',
   choices:[['warm','找一个许久没见的人聊聊天。','我想到一个人，已经好几次说改天见了。'],
    ['practical','把几件拖了很久的小事做完，踏踏实实歇一会儿。','也好。事情做完，睡午觉都更香。'],
    ['playful','去车站坐第一班不认识的车，到终点再决定。','那倒省得做计划，到站给我带张车票！']]},
  rain:{label:'一场阵雨',opening:'昨天下雨，一群人挤在檐下。有个小孩说，这就算临时开了一间茶馆。',
   choices:[['warm','有谁冻着了吗？我会先问一句。','嗯，话倒不必多，递条毛巾就知道有人惦记。'],
    ['practical','下次在檐下备两个折叠凳，站着怪累的。','好主意，靠墙收起来也不挡路。'],
    ['playful','那可得有人说书，我能编到雨停为止。','赶紧坐下，第一段叫《屋檐下没有门票》。']]}
 });
 const vibes=Object.freeze({
   warm:'我想听听那件事里的人怎么想。',
   practical:'我比较想知道，这件事能怎么办。',
   playful:'今天不赶时间，想听个意想不到的说法。'
 });
 const tone=p=>['gentle','romantic','insecure','honest'].includes(p.mainTrait)?'warm':
  ['fiery','narcissist','flirtatious','generous','humorous'].includes(p.mainTrait)?'playful':'practical';
 const atTable=()=>S().currentScene==='teahouse'&&S().period!==2;
 const eligible=p=>Boolean(p?.age>=18&&N().playable(p)&&p.n2TalkPreference!==false&&!p.countyHouseholdPressure);
 const pair=(a,b)=>JSON.stringify([a,b].sort());
 function current(){
  const a=N().actor(),day=S().day;
  if(!atTable()||!eligible(a)||!Number.isSafeInteger(day)||day<1)return null;
  const d=S().m333TeaTable||{};
  const pairs=d.day===day&&d.pairs&&typeof d.pairs==='object'&&!Array.isArray(d.pairs)?d.pairs:{};
  const drafts=d.day===day&&d.drafts&&typeof d.drafts==='object'&&!Array.isArray(d.drafts)?d.drafts:{};
  const recent=(Array.isArray(d.recent)?d.recent:[]).filter(r=>r&&Number.isSafeInteger(r.day)&&r.day>=day-14&&r.day<=day&&
   typeof r.from==='string'&&typeof r.to==='string'&&Object.hasOwn(topics,r.topic)&&Number.isInteger(r.choice)&&r.choice>=0&&r.choice<3);
  return {a,day,pairs,drafts,recent};
 }
 function store(c){window.M3StreetPlay?.migrateLegacy();S().m333TeaTable={day:c.day,pairs:c.pairs,drafts:c.drafts,recent:c.recent.slice(0,120)};}
 const ownDraft=c=>Object.hasOwn(c.drafts,c.a.id)?c.drafts[c.a.id]:null;
 const mayTalk=(a,b)=>eligible(a)&&eligible(b)&&a.id!==b.id&&N().known(b.id)&&!N().isNearDeath(a.id);
 const pairDone=(c,b)=>Object.hasOwn(c.pairs,pair(c.a.id,b.id));
 const counted=(c,id=c.a.id)=>Object.values(c.pairs).filter(row=>Array.isArray(row)&&row.includes(id)).length;
 const closed=(c,b)=>pairDone(c,b)||counted(c)>=3||counted(c,b.id)>=3;
 function act(action,value='',chosenTopic=''){
  const tx=window.M3VenueInvites?.saveAction;return tx?tx(E(),()=>mutate(action,value,chosenTopic),'存档未写入，本次茶话未变动。'):fail('存档事务暂不可用。');
 }
 function mutate(action,value='',chosenTopic=''){
  const c=current();if(!c)return fail('只有白天在老街茶馆的成年人物本人才能拼桌。');
  if(action==='cancel'){
   delete c.drafts[c.a.id];store(c);return ok('已结束这桌茶话，不增加数值。');
  }
  if(action==='start'){
   const target=N().lookup(value);
   if(ownDraft(c))return fail('请先结束当前茶桌。');
   if(!Object.hasOwn(topics,chosenTopic)||!mayTalk(c.a,target))return fail('请选择已认识、愿意闲聊的成年人物和有效话题。');
   if(closed(c,target))return fail('这桌今天已经结算，或今日已聊三桌。明天再来吧。');
   c.drafts={...c.drafts,[c.a.id]:{target:target.id,topic:chosenTopic}};
   store(c);
   return ok('对方愿意拼桌，听听这句开场。');
  }
  if(action!=='reply')return fail('没有这个操作。');
  const pending=ownDraft(c),target=N().lookup(pending?.target);
  const t=pending&&Object.hasOwn(topics,pending.topic)&&topics[pending.topic];
  const index=Number(value);
  if(!t||!Number.isInteger(index)||index<0||index>=t.choices.length||!mayTalk(c.a,target))return fail('这桌已无法继续，请结束后换个人。');
  if(closed(c,target))return fail('今天的拼桌加成已结算，茶话未重复计分。');
  const matched=t.choices[index][0]===tone(target);
  const gain=N().gainRapport(target.id,matched?3:1,{affection:false});
  c.pairs[pair(c.a.id,target.id)]=[c.a.id,target.id];
  delete c.drafts[c.a.id];
  const receipt={from:c.a.id,to:target.id,day:c.day,topic:pending.topic,choice:index,matched,gain};
  window.M3StreetPlay?.recordLegacy('teaTable',receipt,[c.a.id,target.id]);
  c.recent.unshift(receipt);
  store(c);
  return ok((matched?'这句话接得投缘。':'你们都笑了，但各自想的重点不同。')+(gain?'熟悉度 +'+gain+'。':'熟悉度已满。'));
 }
 function open(ui,feedback='',onBack,draft={}){
  const c=current();if(!c)return ui.toast?.('拼桌茶话只在茶馆白天开放。','warn');
  const a=c.a,esc=ui.escapeAttr,pending=ownDraft(c),target=N().lookup(pending?.target);
  const t=pending&&Object.hasOwn(topics,pending.topic)&&topics[pending.topic];
  const canFinish=t&&mayTalk(a,target)&&!closed(c,target);
  const choices=!pending?N().people().filter(p=>mayTalk(a,p)&&!closed(c,p)):[];
  const recent=c.recent.filter(r=>[r.from,r.to].includes(a.id)).slice(0,5);
  const say=(x)=>topics[x.topic]?.choices[x.choice];
  const btn=(key,label)=>`<button type="button" class="btn-subtle" data-m333-tea="${key}">${label}</button>`;
  ui.openModal(`<section id="m333TeaTable" class="n2-street-panel">
    <header class="n2-street-top"><h2 class="section-heading">拼桌茶话</h2>${btn('back',onBack?'返回掌柜':'关闭')}</header>
    <p class="item-desc">白天免费拼桌。根据对方给的线索接一句，聊得投缘加 3 点熟悉度，其他接法加 1 点。不自动改变关系。</p>
    <p class="item-desc">今日已聊 ${counted(c)}/3 桌 · 同一对角色每天只结算一桌。</p><p role="status">${esc(feedback)}</p>
    ${pending?canFinish?`<article class="county-plan">
       <h3>${esc(target.name)} · ${t.label}</h3>${window.M3VenuePortrait.card(ui,target)}<p>掌柜开场：「${t.opening}」</p>
       <p>${esc(target.name)}：「${vibes[tone(target)]}」</p>
       ${t.choices.map((row,i)=>`<button type="button" class="n2-choice" data-m333-tea="reply" data-m333-choice="${i}">${row[1]}</button>`).join('')}
       ${btn('cancel','先到这里')}</article>`:`<p>对方已不便继续，或今日已经结算。</p>${btn('cancel','结束本桌')}`:
      counted(c)>=3?'<p>今天已经聊了三桌，明天再来。</p>':choices.length?`
      <label class="n2-label">跟谁拼桌<select id="m333TeaPerson"><option value="">请选择</option>${choices.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>
      <div id="m338TeaTablePortrait"></div>
      <label class="n2-label">请掌柜开个话题<select id="m333TeaTopic">${Object.entries(topics).map(([key,t])=>`<option value="${key}">${t.label}</option>`).join('')}</select></label>
      ${btn('start','询问是否愿拼桌')}`:'<p>暂无可拼桌的熟人。先去认识街坊，或明天再来。</p>'}
    ${recent.length?`<details class="county-plan" ${feedback.includes('投缘')||feedback.includes('重点')?'open':''}><summary>最近的茶话</summary><ol>${recent.map(r=>`<li>
      <strong>第 ${r.day} 天 · ${esc(N().lookup(r.from===a.id?r.to:r.from)?.name||'旧识')} · ${topics[r.topic].label}</strong>
      <p>接话：「${say(r)?.[1]||''}」</p><p>回应：「${r.matched?(say(r)?.[2]||''):'我倒没从这个角度想过，听着也有意思。'}」 · 熟悉度 +${Number(r.gain)||0}</p></li>`).join('')}</ol></details>`:''}
   </section>`,'n2-street-modal');
  const pane=document.getElementById('m333TeaTable'),state=S();
  const select=pane.querySelector('#m333TeaPerson'),topic=pane.querySelector('#m333TeaTopic'),portrait=pane.querySelector('#m338TeaTablePortrait');
  const currentPick=()=>choices.find(p=>p.id===select?.value);
  const refresh=()=>{if(portrait)portrait.innerHTML=window.M3VenuePortrait.card(ui,currentPick());};
  if(select){
    if(choices.some(p=>p.id===draft.target))select.value=draft.target;
    if(Object.hasOwn(topics,draft.topic))topic.value=draft.topic;
    select.addEventListener('change',refresh);refresh();
  }
  pane.addEventListener('click',ev=>{
    const button=ev.target.closest('[data-m338-venue-profile]');
    if(!button||!pane.isConnected||S()!==state||N().actor()?.id!==a.id||!atTable())return;
    const p=canFinish?target:currentPick();
    if(p?.id!==button.dataset.m338VenueProfile)return;
    const before={target:select?.value,topic:topic?.value};
    window.M3VenuePortrait.open(ui,p,'返回拼桌茶话',()=>{
      open(ui,feedback,onBack,before);return document.getElementById('m333TeaTable');
    });
  });
  pane.querySelectorAll('[data-m333-tea]').forEach(el=>el.onclick=()=>{
   if(!pane.isConnected||S()!==state||N().actor()?.id!==a.id||!atTable())return;
   const action=el.dataset.m333Tea;
   if(action==='back')return onBack?onBack():ui.closeModal();
   const result=act(action,el.dataset.m333Choice??pane.querySelector('#m333TeaPerson')?.value??'',pane.querySelector('#m333TeaTopic')?.value);
   if(result.ok)ui.renderAll?.();
   open(ui,result.msg,onBack,result.ok?{}:{target:select?.value,topic:topic?.value});document.querySelector('#m333TeaTable [role=status]')?.scrollIntoView({block:'nearest'});
  });
 }
 window.M3TeaTable={open,act};
})();
