'use strict';
// Private, reciprocal invitation in the existing riverside night market.
(()=>{
 const N=()=>window.N2,S=()=>window.GameEngine.state,E=()=>window.GameEngine;
 const fail=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 const lines=Object.freeze({
   rhythm:['听说你很会踩拍子，今晚借我一曲？','一曲可以。要是踩到你，你得记得先笑。'],
   eye:['你从刚才就朝这边看，是在等歌还是等人？','本来在等歌。你一开口，我得改答案了。'],
   exit:['灯要亮了。现在说晚安，是不是有点早？','那就先不说。陪我听完这段副歌。']
 });
 const venue=()=>S().currentScene==='nightmarket';
 const night=()=>S().period===2;
 const personOK=p=>Boolean(p?.age>=18&&N().playable(p)&&!p.countyHouseholdPressure&&p.n2TalkPreference!==false);
 const member=(r,id)=>r?.male?.id===id||r?.female?.id===id;
 function pairOK(a,b){
   return personOK(a)&&personOK(b)&&a.id!==b.id&&
     !window.FamilyLife.related(E(),a.id,b.id)&&
     !S().dating.some(r=>member(r,a.id)&&member(r,b.id))&&
     !S().marriages.some(r=>!E().isMarriageArchived(r)&&member(r,a.id)&&member(r,b.id));
 }
 function context(sessionDay){
   const a=N().actor(),day=S().day;
   if(!venue()||!personOK(a)||!Number.isSafeInteger(day)||day<1)return null;
   const d=S().m332NightMeet||{};
   const picks=d.today===day&&d.picks&&typeof d.picks==='object'&&!Array.isArray(d.picks)?d.picks:{};
   const encounters=(Array.isArray(d.encounters)?d.encounters:[]).filter(r=>r&&Number.isSafeInteger(r.day)&&
     day-r.day>=0&&day-r.day<=1&&Array.isArray(r.ids)&&r.ids.length===2&&r.ids.every(x=>typeof x==='string')&&r.ids[0]!==r.ids[1]);
   const own=encounters.filter(r=>r.ids.includes(a.id)).sort((a,b)=>b.day-a.day);
   const latest=sessionDay===undefined?own[0]:own.find(r=>r.day===sessionDay);
   const b=latest&&N().lookup(latest.ids.find(x=>x!==a.id));
   const match=pairOK(a,b)?latest:null;
   return {a,b,day,picks,encounters,own,match};
 }
 const ownPick=c=>Object.hasOwn(c.picks,c.a.id)?c.picks[c.a.id]:null;
 const matchedToday=(c,id)=>c.encounters.some(r=>r.day===c.day&&r.ids.includes(id));
 const interests=r=>[...new Set((Array.isArray(r?.interest)?r.interest:[]).filter(id=>r.ids.includes(id)))];
 const followReady=r=>interests(r).length===2;
 const save=c=>{S().m332NightMeet={today:c.day,picks:c.picks,encounters:c.encounters};N().save();};
 function act(action,value='',sessionDay){
   const c=context(sessionDay);
   if(!c)return fail('请用符合条件的成年人物本人，在滨江夜市操作。');
   const {a,b,match}=c;
   if((action==='pick'||action==='line')&&!night())return fail('霓虹舞邀晚上才开放；白天仍可处理昨晚的再约。');
   if(action==='pick'||action==='withdraw'){
     if(matchedToday(c,a.id))return fail('今天已互选成功，明天再选新的舞伴。');
     if(action==='withdraw'){delete c.picks[a.id];save(c);return ok('已撤回自己的选择。');}
     const who=N().lookup(value);
     if(!pairOK(a,who))return fail('这位人物当前不可选。');
     c.picks={...c.picks,[a.id]:who.id};
     if(!matchedToday(c,who.id)&&Object.hasOwn(c.picks,who.id)&&c.picks[who.id]===a.id){
       const ids=[a.id,who.id].sort();
       delete c.picks[a.id];delete c.picks[who.id];
       c.encounters=[{ids,day:c.day,interest:[]},...c.encounters];
       N().recognize(who);
       save(c);return ok('你们选中了彼此，可以一起聊两句。');
     }
     save(c);return ok('已保存自己的选择。只有互选成功才会公开。');
   }
   if(!match)return fail('当前没有有效的互选。');
   if(action==='line'){
     if(c.day!==match.day||match.line||!Object.hasOwn(lines,value))return fail('这段对话不再开放。');
     match.line=value;save(c);return ok('已留下一句舞池对话。');
   }
   if(c.day!==match.day+1||!Object.hasOwn(lines,match.line))return fail('要先聊完，当晚过后才能决定是否再见。');
   if(action==='yes'||action==='no'){
     if(match.sent)return fail('普通邀约已发出，请到来信处理。');
     match.interest=interests(match).filter(x=>x!==a.id);
     if(action==='yes')match.interest.push(a.id);
     save(c);return ok(action==='yes'?'已记录你本人的意愿，只有两人都愿意才开放邀约。':'已清除本人意愿，不扣任何数值。');
   }
   if(action==='invite'){
     if(match.sent||!followReady(match))return fail('须双方都愿再见，而且还没发过邀约。');
     const result=window.N2Life.send(b.id,'night_market',c.day);
     if(!result.ok)return result;
     match.sent=true;save(c);return result;
   }
   return fail('没有这个操作。');
 }
 function open(ui,feedback='',onBack,sessionDay){
   const c=context(sessionDay);
   if(!c)return ui.toast?.('请用符合条件的成年人物本人，在滨江夜市操作。','warn');
   const esc=ui.escapeAttr,{a,b,match}=c;
   const chosen=ownPick(c);
   const pickedToday=matchedToday(c,a.id);
   const opts=pickedToday?[]:N().people().filter(p=>pairOK(a,p));
   const btn=(action,label)=>`<button type="button" class="btn-subtle" data-m332-night="${action}">${label}</button>`;
   const pairView=match?`<article class="county-plan"><h3>${esc(b.name)} · 互选成功</h3>
     ${!match.line?(c.day===match.day&&night()?`<p>一首歌就要结束了，你打算怎么开口？</p>${Object.entries(lines).map(([key,[ask]])=>
       `<button type="button" class="n2-choice" data-m332-night="line" data-m332-line="${key}">${ask}</button>`).join('')}`:'<p>昨晚没来得及说话，这轮已经结束。</p>'):`
       <p>「${lines[match.line]?.[0]||''}」</p><p>「${lines[match.line]?.[1]||''}」</p>
       ${c.day===match.day?'<p>明天再来，各自决定还想不想见面。</p>':match.sent?'<p>普通邀约已发出，对方需到个人来信答复。</p>':`
         <p>${followReady(match)?'双方均愿意再见。':interests(match).includes(a.id)?'你已登记本人意愿。':'你还没登记本人意愿。'}单方面的选择不会显示给另一方。</p>
         <div class="county-choices">${btn('yes','本人愿意再见')}${btn('no','暂不再约')}${followReady(match)?btn('invite','寄出今日夜市邀约'):' '}</div>`}`}
   </article>`:'';
   ui.openModal(`<section id="m332NightMeet" class="n2-street-panel"><header class="n2-street-top"><h2 class="section-heading">霓虹舞邀</h2>
     ${btn('back',onBack?'返回夜市':'关闭')}</header>
     <p class="item-desc">${esc(a.name)} · 滨江夜市。免费选一位成年非伴侣，只有互选才揭晓。不会自动交往或成为第三者。</p>
     <p role="status">${esc(feedback)}</p>
     ${c.own.length>1?`<div class="county-choices">${btn('today','今天的互选')}${btn('yesterday','昨晚的互选')}</div>`:''}${pairView}
     ${pickedToday?'<p>今天已互选，明天还能再来看看。</p>':!night()?'<p>晚间可选今晚的舞伴。白天仍可处理昨晚的再约。</p>':opts.length?`
       <label class="n2-label">今晚想邀请谁<select id="m332NightTarget"><option value="">请选择</option>
         ${opts.map(p=>`<option value="${esc(p.id)}" ${p.id===chosen?'selected':''}>${esc(p.name)} · ${p.age} 岁</option>`).join('')}
       </select></label>
       <div class="county-choices">${btn('pick','保存本人选择')}${chosen?btn('withdraw','撤回本人选择'):''}</div>`:'<p>当前没有可选的人物。</p>'}
     <small class="item-desc">未互选的内容不会出现在游戏公开资料。若再约，仍走普通来信，场地费按原规则结算。</small></section>`,'n2-street-modal');
   const pane=document.getElementById('m332NightMeet'),state=S();
   pane.querySelectorAll('[data-m332-night]').forEach(el=>el.onclick=()=>{
     if(!pane.isConnected||S()!==state||N().actor()?.id!==a.id||!venue())return;
     const action=el.dataset.m332Night;
     if(action==='back')return onBack?onBack():ui.closeModal();
     if(action==='today'||action==='yesterday')return open(ui,'',onBack,action==='today'?c.day:c.day-1);
     const result=act(action,el.dataset.m332Line||pane.querySelector('#m332NightTarget')?.value||'',match?.day);
     if(result.ok)ui.renderAll?.();
     open(ui,result.msg,onBack,['pick','withdraw'].includes(action)?undefined:sessionDay);
     document.getElementById('m332NightMeet')?.querySelector('[role=status]')?.scrollIntoView({block:'nearest'});
   });
 }
 window.M3NeonMeet={open,act};
})();
