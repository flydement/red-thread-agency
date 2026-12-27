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
 const personOK=p=>Boolean((window.PrivateHistory?.grown?window.PrivateHistory.grown(p):p?.age>=18)&&N().playable(p)&&!p.countyHouseholdPressure&&p.n2TalkPreference!==false);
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
 const TONIGHT_RAPPORT=55;
 const adultStory=()=>Boolean(window.HouseholdRelations?.adults(E()));
 const tonightState=r=>r?.tonight&&['offered','accepted','done','stopped'].includes(r.tonight.phase)&&
    r.ids.includes(r.tonight.from)?r.tonight:null;
 function tonightBlock(c,forIntimacy=false){
   if(!c.match||c.day!==c.match.day||!night()||!Object.hasOwn(lines,c.match.line))return '仅能在互选并聊过的当晚安排。';
   const rapport=N().rapport(c.b.id);
   if(rapport<TONIGHT_RAPPORT)return '熟悉度 '+rapport+'/'+TONIGHT_RAPPORT+'；先熟悉彼此再约。';
   if([c.a,c.b].some(p=>p.n2OutingPreference===false||N().isNearDeath(p.id)))return '有一方目前不愿或不便赴约。';
   if(forIntimacy&&!adultStory())return '开启成人剧情后才可提出亲密，普通约会不受影响。';
   if(forIntimacy&&[c.a,c.b].some(p=>p.privateDailyIntimacyPreference===false))return '有一方未接受亲密安排。';
   return '';
 }
 function completeTonight(c,row){
   const people=[c.a,c.b],selected=window.M386ExperienceDetails?.sceneTypes(E(),people)||[];
   const energy=selected.length?window.PrivateHistory.energyQuote(people):null;
   if(energy?.reason)return fail(energy.reason);
   if(!window.PrivateHistory?.recordMany(E(),people,{activity:'street'}))return fail('现在无法记入本人经历，没有增加次数。');
   const energyNote=window.PrivateHistory?.chargeEnergy(energy)||'';
   row.phase='done';delete row.confirmed;
   window.M3StreetPlay?.recordLegacy('neon',row,[c.a.id,c.b.id],c.day);
   save(c);return ok('两人都已确认。画面淡出，只给参与者记一次经历。不生成伴侣通知或公开事件。'+energyNote);
 }
 function tonightAct(c,action,value){
   const r=c.match,a=c.a.id,row=tonightState(r);
   if(!r||c.day!==r.day||!night())return fail('已过了当晚。');
   if(action==='tonightStop'){
     if(!row||!['offered','accepted'].includes(row.phase))return fail('没有可取消的预约。');
     row.phase='stopped';delete row.confirmed;save(c);return ok('已结束当晚邀约，没有新增亲密记录。');
   }
   const block=tonightBlock(c,action==='tonightPrivate'||action==='tonightConfirmPrivate');
   if(block)return fail(block);
   if(action==='tonightOffer'){
     if(row)return fail('当晚邀请已处理，不重复发起。');
     r.tonight={phase:'offered',from:a};
     save(c);return ok('已向舞伴提出当晚约，等待对方本人确认。');
   }
   if(action==='tonightConfirmDate'||action==='tonightConfirmPrivate'){
     const isPrivate=action==='tonightConfirmPrivate';
     if(row?.phase!==(isPrivate?'accepted':'offered'))return fail('这一步已处理或尚未开放，请返回查看。');
     if(!Array.isArray(value)||value.length!==2||!r.ids.every(id=>value.includes(id)))
       return fail('请分别确认两位人物的意愿；任何一位不愿意，就不要继续。');
     if(isPrivate)return completeTonight(c,row);
     row.phase='accepted';row.confirmed=[];
     save(c);return ok('两位人物已确认当晚约。亲密安排仍需另行确认。');
   }
   if(action==='tonightAccept'){
     if(row?.phase!=='offered'||row.from===a)return fail('只有收件人能确认今晚约。');
     row.phase='accepted';row.confirmed=[];
     save(c);return ok('当晚约已约定。约会不代表同意亲密。');
   }
   if(action!=='tonightPrivate'||row?.phase!=='accepted')return fail('要先各自同意当晚约。');
   const ids=r.ids.filter(id=>Array.isArray(row.confirmed)&&row.confirmed.includes(id));
   if(ids.includes(a))return fail('你已确认，请等对方本人答复。');
   if(ids.length===1)return completeTonight(c,row);
   row.confirmed=[a];save(c);return ok('已记录你本人的确认。等对方同意之前，什么都不会发生。');
 }
 const ownPick=c=>Object.hasOwn(c.picks,c.a.id)?c.picks[c.a.id]:null;
 const matchedToday=(c,id)=>c.encounters.some(r=>r.day===c.day&&r.ids.includes(id));
 const interests=r=>[...new Set((Array.isArray(r?.interest)?r.interest:[]).filter(id=>r.ids.includes(id)))];
 const followReady=r=>interests(r).length===2;
 const save=c=>{window.M3StreetPlay?.migrateLegacy();S().m332NightMeet={today:c.day,picks:c.picks,encounters:c.encounters};};
 function matchPair(c,who){
   const ids=[c.a.id,who.id].sort();
   delete c.picks[c.a.id];delete c.picks[who.id];
   c.encounters=[{ids,day:c.day,interest:[]},...c.encounters];
   N().recognize(who);
   save(c);return ok('你们选中了彼此，可以一起聊两句。');
 }
 function act(action,value='',sessionDay){const tx=window.M3VenueInvites?.saveAction;return tx?tx(E(),()=>mutate(action,value,sessionDay),'存档未写入，本次邀约未变动。'):fail('存档事务暂不可用。');}
 function mutate(action,value='',sessionDay){
   const c=context(sessionDay);
   if(!c)return fail('请用符合条件的成年人物本人，在滨江夜市操作。');
   const {a,b,match}=c;
   if(['tonightOffer','tonightAccept','tonightPrivate','tonightStop','tonightConfirmDate','tonightConfirmPrivate'].includes(action))return tonightAct(c,action,value);
   if(['pick','pickPeer','line'].includes(action)&&!night())return fail('霓虹舞邀晚上才开放；白天仍可处理昨晚的再约。');
   if(['pick','pickPeer','withdraw'].includes(action)){
     if(matchedToday(c,a.id))return fail('今天已互选成功，明天再选新的舞伴。');
     if(action==='withdraw'){delete c.picks[a.id];save(c);return ok('已撤回自己的选择。');}
     const who=N().lookup(value);
     if(!pairOK(a,who))return fail('这位人物当前不可选。');
     if(action==='pickPeer'){
       if(ownPick(c)!==who.id)return fail('请先保存你本人对这位人物的选择。');
       if(matchedToday(c,who.id))return fail('这位人物今晚已完成互选，不能再另选。');
       // This explicit action plays the other character's choice for this pairing only.
       return matchPair(c,who);
     }
     c.picks={...c.picks,[a.id]:who.id};
     if(!matchedToday(c,who.id)&&Object.hasOwn(c.picks,who.id)&&c.picks[who.id]===a.id)return matchPair(c,who);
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
     const result=window.N2Life.send(b.id,'night_market',c.day,{persist:false});
     if(!result.ok)return result;
     match.sent=true;save(c);return result;
   }
   return fail('没有这个操作。');
 }
 const genderLabel=p=>p.gender==='F'?'女':p.gender==='M'?'男':'未登记';
 const publicStatus=p=>{
   const status=N().status(p.id);
   return status==='已婚'||status==='交往'?status:'未显示伴侣';
 };
 function open(ui,feedback='',onBack,sessionDay,filters={}){

   const c=context(sessionDay);
   if(!c)return ui.toast?.('请用符合条件的成年人物本人，在滨江夜市操作。','warn');
   const esc=ui.escapeAttr,{a,b,match}=c;
   const chosen=ownPick(c);
   const pickedToday=matchedToday(c,a.id),savedPerson=chosen?N().lookup(chosen):null;
   const opts=pickedToday||!night()?[]:N().people().filter(p=>pairOK(a,p))
     .map(p=>({id:p.id,name:p.name,gender:p.gender,age:p.age,label:genderLabel(p),status:publicStatus(p)}));
   const go=(feedback='',day=sessionDay)=>open(ui,feedback,onBack,day,filters);
   const btn=(action,label)=>`<button type="button" class="btn-subtle" data-m332-night="${action}">${label}</button>`;
   const portraitCard=(p,caption='查看人物资料')=>p?`<button type="button" class="btn-subtle m337-night-portrait" data-m337-night-profile="${esc(p.id)}" aria-label="${esc('查看 '+p.name+' 的人物资料')}">
     <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true})}</span>
     <span><strong>${esc(p.name)}</strong><small>${esc(genderLabel(p))} · ${p.age} 岁 · ${esc(caption)}</small></span></button>`:'';
   const tonight=(()=>{
     if(!match?.line||match.day!==c.day||!night())return '';
     const row=tonightState(match),block=tonightBlock(c),privateBlock=tonightBlock(c,true);
     if(!row)return `<section class="county-plan" id="m335Tonight"><h3>当晚约</h3>
       <p>熟悉度达到 ${TONIGHT_RAPPORT} 可约当晚。普通约会和亲密确认分开。</p>
       ${block?`<p>${esc(block)}</p>`:btn('tonightOffer','打开当晚确认')}</section>`;
     if(row.phase==='stopped'||row.phase==='done')return `<section class="county-plan" id="m335Tonight"><h3>当晚约</h3>
       <p>${row.phase==='stopped'?'今晚已取消，未新增亲密经历。':'双方已确认亲密，只记录参与者本人的经历；没有发送伴侣通知。'}</p></section>`;
     const offered=row.phase==='offered',reason=offered?block:privateBlock;
     const action=offered?'tonightConfirmDate':'tonightConfirmPrivate',what=offered?'同意本次当晚约':'同意本次私密剧情';
     const legacyNote=!offered&&row.confirmed?.includes(a.id)?'<p>你已确认过；用同一页操作时，请重新核对两人的意愿。</p>':'';
     return `<section class="county-plan" id="m335Tonight"><h3>当晚约 · ${offered?'约会确认':'双方已约定'}</h3>
       <p>${offered?'同意赴约不代表同意亲密。':'亲密是独立选择，不通知伴侣，也不触发生育剧情。'}</p>
       ${reason?`<p>${esc(reason)}</p>`:`<fieldset class="m336-neon-confirm" data-m336-confirm="${action}">
         <legend>${offered?'当晚约确认':'私密剧情确认'}</legend>
         <p>在这里分别代入两位人物作答，不用切换身份。选项默认不勾选，任何一位不愿意都可以结束。</p>
         ${offered?'':window.M386ExperienceDetails?.activityMarkup(E(),[a,b])||''}
         ${[a,b].map(p=>`<label><input type="checkbox" data-m398-neon-consent value="${esc(p.id)}"><span>${esc(p.name)} ${what}</span></label>`).join('')}
         ${legacyNote}
         <button type="button" class="btn-subtle" data-m332-night="${action}" disabled>${offered?'确认当晚约':'确认并结束剧情'}</button>
       </fieldset>`}
       <div class="county-choices">${btn('tonightStop',offered?(row.from===a.id?'撤回':'谢绝'):'只赴约，不继续')}</div></section>`;
   })();
   const pairView=match?`<article class="county-plan"><h3>${esc(b.name)} · 互选成功</h3>
     ${portraitCard(b)}
     ${!match.line?(c.day===match.day&&night()?`<p>一首歌就要结束了，你打算怎么开口？</p>${Object.entries(lines).map(([key,[ask]])=>
       `<button type="button" class="n2-choice" data-m332-night="line" data-m332-line="${key}">${ask}</button>`).join('')}`:'<p>昨晚没来得及说话，这轮已经结束。</p>'):`
       <p>「${lines[match.line]?.[0]||''}」</p><p>「${lines[match.line]?.[1]||''}」</p>
       ${c.day===match.day?'<p>明天再来，各自决定还想不想见面。</p>':match.sent?'<p>普通邀约已发出，对方需到个人来信答复。</p>':`
         <p>${followReady(match)?'双方均愿意再见。':interests(match).includes(a.id)?'你已登记本人意愿。':'你还没登记本人意愿。'}单方面的选择不会显示给另一方。</p>
         <div class="county-choices">${btn('yes','本人愿意再见')}${btn('no','暂不再约')}${followReady(match)?btn('invite','寄出今日夜市邀约'):' '}</div>`}`}
   </article>`:'';
   const heroFace=p=>{try{const svg=window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true})||'';return svg?'<span class="a5m-face" style="width:42px;height:42px">'+svg+'</span>':'';}catch{return '';}};
   const neonState=pickedToday?'今晚已互选':!night()?'晚间开放选人':chosen?'已选待互选':'可选 '+opts.length+' 人';
   const neonHero=`<div class="a5-mood-hero" aria-label="霓虹舞邀状态"><div class="a5-mood-peer">${heroFace(a)}${b?heroFace(b):''}<div><h3>${esc(a.name)} · 霓虹舞邀</h3><small>滨江夜市 · 免费互选，仅双方同时选中才揭晓</small></div></div><span class="a5g-state${!night()&&!match?' is-off':''}">${neonState}</span></div>`;
   ui.openModal(`<section id="m332NightMeet" class="n2-street-panel"><header class="n2-street-top"><h2 class="section-heading">霓虹舞邀</h2>
     ${btn('back',onBack?'返回夜市':'关闭')}</header>
     ${neonHero}
     <p role="status">${esc(feedback)}</p>
     ${c.own.length>1?`<div class="county-choices">${btn('today','今天的互选')}${btn('yesterday','昨晚的互选')}</div>`:''}${pairView}${tonight}
     ${pickedToday?'<p>今天已互选，明天还能再来看看。</p>':!night()?'<p>晚间可选今晚的舞伴。白天仍可处理昨晚的再约。</p>':opts.length?`
       <div class="m336-neon-filters">
         <label class="n2-label m336-neon-search">按姓名搜<input id="m336NightSearch" type="search" autocomplete="off" placeholder="输入名字"></label>
         <label class="n2-label">性别<select id="m336NightGender"><option value="">不限</option><option value="F">女</option><option value="M">男</option></select></label>
         <label class="n2-label">关系状态<select id="m336NightStatus"><option value="">不限</option><option>未显示伴侣</option><option>交往</option><option>已婚</option></select></label>
       </div>
       <label class="n2-label">今晚想邀请谁<select id="m332NightTarget"></select></label>
       <small id="m336NightResults" class="item-desc" aria-live="polite"></small>
       <div id="m337NightPreview"></div>
       ${chosen?`<p class="item-desc">已保存：${esc(N().lookup(chosen)?.name||'原人选')}。对方也选你后，舞池对话会出现在这里。</p>`:''}
       <div class="county-choices">${btn('pick','保存本人选择')}<button type="button" class="btn-subtle" id="m336NightRand">随缘选一位</button>${chosen?btn('withdraw','撤回本人选择'):''}</div>
       ${pairOK(a,savedPerson)&&!matchedToday(c,savedPerson.id)?`<section class="county-plan" id="m339OtherChoice">
         <h3>代入 ${esc(savedPerson.name)}</h3>
         <p>只有你希望以 ${esc(savedPerson.name)} 的身份选择 ${esc(a.name)} 时才保存。不想互选，可以保留现状。</p>
         ${btn('pickPeer','保存 '+esc(savedPerson.name)+' 的选择')}</section>`:''}`:'<p>当前没有可选的人物。</p>'}
     <small class="item-desc">未互选的内容不会出现在游戏公开资料。若再约，仍走普通来信，场地费按原规则结算。</small></section>`,'n2-street-modal');
   const pane=document.getElementById('m332NightMeet'),state=S();
   const target=pane.querySelector('#m332NightTarget');
   const preview=pane.querySelector('#m337NightPreview');
   const showPick=()=>{
     if(!target||!preview)return;
     const p=target.value&&N().lookup(target.value);
     preview.innerHTML=p?portraitCard(p,p.id===chosen?'已保存':'尚未保存'):'';
     const quick=pane.querySelector('#m339OtherChoice');if(quick)quick.hidden=target.value!==chosen;
   };
   if(target){
     const search=pane.querySelector('#m336NightSearch'),gender=pane.querySelector('#m336NightGender'),status=pane.querySelector('#m336NightStatus');
     const results=pane.querySelector('#m336NightResults'),pick=pane.querySelector('[data-m332-night=pick]'),randBtn=pane.querySelector('#m336NightRand');
     search.value=filters.name||'';gender.value=filters.gender||'';status.value=filters.status||'';
     let currentRows=[];
     const refresh=(wanted=target.value)=>{
       const name=search.value.trim().toLowerCase();
       const rows=opts.filter(p=>(!name||String(p.name||'').toLowerCase().includes(name))&&
         (!gender.value||p.gender===gender.value)&&(!status.value||p.status===status.value));
       currentRows=rows;
       target.replaceChildren(new Option(rows.length?'请选择':'没有符合条件的人物',''),
         ...rows.map(p=>new Option(p.name+' · '+p.label+' · '+p.age+' 岁 · '+p.status,p.id)));
       if(rows.some(p=>p.id===wanted))target.value=wanted;
       target.disabled=!rows.length;pick.disabled=!target.value;
       if(randBtn)randBtn.disabled=!rows.length;
       showPick();
       results.textContent=rows.length?`可选 ${rows.length} 人`:'没有匹配的人物，试试清空姓名或放宽筛选。';
     };
     if(randBtn)randBtn.onclick=()=>{
       if(!currentRows.length)return;
       const pool=currentRows.length>1?currentRows.filter(p=>p.id!==target.value):currentRows;
       const one=pool[Math.floor(Math.random()*pool.length)];
       if(one){target.value=one.id;pick.disabled=false;showPick();}
     };
     const applyFilters=()=>{Object.assign(filters,{name:search.value,gender:gender.value,status:status.value});refresh();};
     search.addEventListener('input',applyFilters);
     gender.onchange=status.onchange=applyFilters;
     target.onchange=()=>{pick.disabled=!target.value;showPick();};
     refresh(filters.target??chosen);
   }
   pane.addEventListener('click',ev=>{
     const button=ev.target.closest('[data-m337-night-profile]');
     if(!button||!pane.isConnected||S()!==state||N().actor()?.id!==a.id||!venue())return;
     const id=button.dataset.m337NightProfile,person=N().lookup(id);
     if(!pairOK(a,person)||id!==target?.value&&id!==b?.id)return;
     if(target)filters.target=target.value;
     N().openPeerProfile(ui,person,{onClose:()=>{
       go(feedback);
       const updated=document.getElementById('m332NightMeet');
       [...(updated?.querySelectorAll('[data-m337-night-profile]')||[])].find(el=>el.dataset.m337NightProfile===id)?.focus();
     }});
     const back=document.getElementById('n2ClosePeerProfile');
     if(back){
       back.textContent='返回霓虹舞邀';
       const close=document.createElement('button');close.type='button';close.className='btn-subtle';
       close.textContent='关闭';close.onclick=()=>ui.closeModal();back.after(close);
     }
   });
   const group=pane.querySelector('[data-m336-confirm]');
   if(group)group.onchange=()=>{
     group.querySelector('[data-m332-night]').disabled=group.querySelectorAll('[data-m398-neon-consent]:checked').length!==2;
   };
   window.M386ExperienceDetails?.bindActivity(group,()=>{
     group.querySelectorAll('[data-m398-neon-consent]').forEach(box=>{box.checked=false;});group.onchange();
   });
   pane.querySelectorAll('[data-m332-night]').forEach(el=>el.onclick=()=>{
     if(!pane.isConnected||S()!==state||N().actor()?.id!==a.id||!venue())return;
     const action=el.dataset.m332Night;
     if(action==='back')return onBack?onBack():ui.closeModal();
     if(action==='today'||action==='yesterday')return go('',action==='today'?c.day:c.day-1);
     const confirmations=action===group?.dataset.m336Confirm?Array.from(group.querySelectorAll('[data-m398-neon-consent]:checked'),el=>el.value):null;
     const run=()=>act(action,confirmations||el.dataset.m332Line||target?.value||'',match?.day);
     const result=action==='tonightConfirmPrivate'?window.M386ExperienceDetails.withActivity(E(),[a,b],group,run):run();
     if(result.ok){
       if(['pick','pickPeer','withdraw'].includes(action))delete filters.target;
       ui.renderAll?.();
       open(ui,result.msg,onBack,['pick','pickPeer','withdraw'].includes(action)?undefined:sessionDay,filters);
     }else pane.querySelector('[role=status]').textContent=result.msg;
     const updated=document.getElementById('m332NightMeet');
     (result.ok&&action.startsWith('tonight')?updated?.querySelector('#m335Tonight h3'):updated?.querySelector('[role=status]'))
       ?.scrollIntoView({block:'nearest'});
   });
 }
 window.M3NeonMeet={open,act};
})();
