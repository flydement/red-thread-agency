'use strict';
(()=>{
 const E=()=>window.GameEngine,N=()=>window.N2,S=()=>E().state;
 // [venue title, [plan, period, familiarity, gain, ending], second plan].
 const venues=Object.freeze({
  shop:['红豆悄悄话',['柜台后读一封没寄出的信',1,18,3,'红豆趴上信封，两人索性把没写完的最后一句念了出来。'],['关门后在门槛上坐一会儿',2,30,5,'最后一盏灯灭了，门外却还有两个人在说话。']],
  market:['摊边留一位',['趁早市没挤满，分一碗热汤',0,18,4,'两人各说一味汤里的料，摊主在旁边笑而不答。'],['收摊后交换今天最中意的菜',1,26,5,'空筐叠起来，两人用剩下的青菜换了对方的晚饭主意。']],
  park:['榕影再见',['绕长椅走一圈，只聊近况',0,16,3,'榕叶落了两片，两人走慢了一点。'],['灯下交换一支慢舞',2,34,6,'一段舞跳完，下一首响起时，两个人还站在原地。']],
  milktea:['双杯暗号',['只报口味，请对方替自己点',1,18,4,'两杯端上来，想不到彼此都记得对方怕甜。'],['打烊前试喝没上菜单的那杯',2,28,5,'颜色普普通通，后味却是老板没说的桂花。']],
  teachers:['借一本书的理由',['银杏树下换一句批注',0,18,4,'借来的那本书，最意外的地方是一张手写书签。'],['等书角安静下来再换书',1,28,5,'两人约好，下一次读完再来争那段结尾。']],
  industrial:['交班之后',['在厂牌旁留一张旧照片',1,22,4,'看了半天才发现，旧照片里也有今天这扇窗。'],['末班交接后去看灯亮',2,34,6,'厂房里最后一盏灯一亮，两人顺着门口慢慢往外走。']],
  station:['票背的下次',['把没说完的话写在票背',0,18,3,'小纸片递过去，没人急着问下一班车。'],['末班之前在旧站牌见面',2,34,6,'广播喊了第三遍，两人才从旧站牌下起身。']],
  mahjong:['散桌后的对手',['把残局留给熟悉的人',1,20,4,'对方没照棋谱走，两人反而有了新的解法。'],['茶盏没凉，单独复盘一局',2,32,6,'旁桌散了，两个人还在为最后一着各执一词。']],
  teahouse:['留灯茶约',['二楼靠窗，换一个故事结尾',1,18,4,'醒木拍过了，两个人还各有一段没讲完。'],['留最后一盏灯，只给彼此讲一回',2,32,6,'下面的茶客散席，窗边那盏灯多亮了一回。']],
  nightmarket:['江灯收摊约',['开市前各留一口喜欢的小吃',1,18,4,'摊主还在挂灯，两人先交换了各自的第一口。'],['收灯前沿江走半程',2,36,6,'走到一半，街上音乐停了，江上的灯还没灭。']],
  nightclub:['点歌单上的名字',['排练时各写一首给对方的歌',1,24,4,'歌单翻到第二页，两行字恰好是同一首歌。'],['末曲响前交换舞伴邀约',2,42,7,'最后一首没跳完，两个人却都没再看时间。']],
  ktv:['封麦前点给你',['合唱之前先留十分钟单曲',1,20,4,'一个人唱前半句，另一个自然接上了。'],['不看屏幕试一首旧歌',2,32,6,'最后一句一起唱错，等听出原调时，两人都笑了。']],
  morning_alley:['早巷预留碗',['早点摊替彼此留甜咸签',0,16,4,'豆浆端过来，摊主把两张纸签夹在同一只碟下。'],['午前把长凳让给下一桌',1,24,5,'临走前两个人把碗叠好，长凳空出来，还留着太阳。']],
  creative_park:['版画背面的落款',['双人套印，颜色各挑一层',1,20,4,'颜色没完全对齐，可两人都不想再重印。'],['工作室熄灯前交换签名样张',2,32,6,'各带走一张，背面只写今天的日期。']],
  river_jog:['桥灯下会合',['不用计时，陪跑到第三盏灯',0,17,4,'走到第三盏灯，倒没有人问今天跑了多快。'],['不跑步，只等桥灯亮',2,28,5,'桥灯亮起时，一行鸟正好掠过水面。']],
  old_town_lane:['门环两声',['约在老门环前重拍一张',0,18,4,'照相时行人都走开了，石缝里的字清清楚楚。'],['旧巷绕路，去听一回事',2,28,6,'拐了几个弯，两人还没把同一件旧事说完。']],
  office_plaza:['午休只留一桌',['午后碰杯，把办公消息静音',1,20,4,'手机震了两次，两人都没把屏幕翻过来。'],['加班散场后去认城市的灯',2,34,6,'写字楼没多少灯连着亮，街口却还有人慢慢回家。']],
  bistro_alley:['吧台留声约',['背着菜单点一杯无酒精特调',1,19,4,'杯子递来时闻到一段烤橙香，谁也没先猜出来。'],['把最后一个双人位留给彼此',2,34,6,'店员擦完吧台，那张双人桌旁还剩半杯冰。']],
  police_compound:['院外晚风',['在公开步道交换散步路线',1,20,4,'公告看完了，两人把脚步留给了院外那一圈路。'],['沿公开街道去公告栏外等对方',2,30,5,'他们绕开下班的人流，在公告栏外慢慢聊到路灯亮。']],
  dock_billiards:['最后一杆留给你',['打完一库，交换球桌签名',1,22,4,'一库打成之后，旁人散去，两个人各记了一杆。'],['关灯前只打一局双人球',2,36,7,'最后一球落袋时，老板故意晚收了一分钟。']],
  intl_district:['家乡话的回信',['互写一句母语问候',1,19,4,'发音没有学得全准，两人还是一字一句读完了。'],['等邮筒街灯亮，再交换明信片',2,32,6,'两张明信片没有马上寄出去，各自先把它收好了。']],
  film_studio:['字幕之后再见',['把同一段无声片配两版台词',1,22,4,'一个配成喜剧，一个配成告别，两人把两版都留了下来。'],['等字幕打完再留三分钟',2,36,7,'剧组散场，空银幕亮了一小会儿，谁也没先开口。']]
 });
 const periodNames=['上午','下午','晚上'];
 const allowed=(id,k)=>Object.hasOwn(venues,id)&&[0,1].includes(k);
 const plan=(id,k)=>allowed(id,k)?venues[id][k+1]:null;
 const own=()=>N().actor();
 const adults=()=>window.CountyChronicle?.data(S())?.adults===true&&window.HouseholdRelations?.adults(E())===true;
 const okPerson=p=>!!p&&N().playable(p)&&!p.needsParentConfirm&&!p.countyHouseholdPressure&&p.n2TalkPreference!==false&&p.n2OutingPreference!==false&&!N().isNearDeath(p.id);
 const integer=x=>Number.isSafeInteger(x)&&x>=0?x:0;
 const good=(msg)=>({ok:true,msg}),bad=(msg)=>({ok:false,msg});
  // These actions can affect other gameplay subsystems. Retain the original
  // save graph and restore its object identities if the single write fails.
  // Only for ordinary purchases whose entire write set lives on this profile.
  function saveProfile(e,p,run,failure){
    if(!p||e.state.n2?.profiles?.['p:'+N().selectedId()]!==p)return bad('当前角色已改变。');
    return saveAction(e,run,failure,p);
  }
  function saveAction(e,run,failure='存档未写入，本次邀约和相关数值均未变动。',scope=null){
    const state=e.state,seen=new WeakSet(),before=[],queue=[scope||state],uid=e.uid;
    const restoreNotes=window.R4DailyPanel?.checkpointNotes?.(scope?[scope]:state.n2?.profiles);
    while(queue.length){
      const object=queue.pop();
      if(!object||typeof object!=='object'||seen.has(object))continue;
      seen.add(object);
      const properties=Object.getOwnPropertyDescriptors(object);
      if(!Object.isFrozen(object))before.push([object,properties]);
      for(const key of Reflect.ownKeys(properties)){
        const {value}=properties[key];if(value&&typeof value==='object')queue.push(value);
      }
    }
    const restore=()=>{
      for(const [object,properties] of before){
        for(const key of Reflect.ownKeys(object))if(!Object.hasOwn(properties,key))delete object[key];
        Object.defineProperties(object,properties);
      }
      e.state=state;e.uid=uid;restoreNotes?.();window.R4Index?.invalidate?.(e);
    };
    try{
      const out=run();
      if(out?.ok&&N().save()!==false)return out;
      restore();
      return out?.ok?bad(failure):out;
    }catch{
      restore();
      return bad(failure);
    }
  }
 const save=run=>saveAction(E(),run,'存档未写入，本次街景预约和相关数值均未变动。');
 const sceneName=sc=>window.GAME_CONFIG.SCENES[sc]?.shortName||sc;
 const now=()=>S().day*3+S().period;
 const at=r=>r.day*3+plan(r.scene,r.choice)[1];
 const personContext=()=>own()?.id;
 function keep(r){
  return r&&typeof r.from==='string'&&typeof r.to==='string'&&r.from!==r.to&&plan(r.scene,r.choice)&&
    Number.isSafeInteger(r.day)&&r.day>=1&&r.day>=S().day-1&&r.day<=S().day+1&&['booked','met','closed','done','cancelled'].includes(r.status);
 }
 const rows=()=>(Array.isArray(S().m354VenueInvites)?S().m354VenueInvites:[]).filter(keep);
 const ids=r=>[r.from,r.to];
 const has=(r,id)=>r.from===id||r.to===id;
 const other=(r,id)=>N().lookup(r.from===id?r.to:r.from);
 const future=r=>['booked','met'].includes(r.status)&&at(r)>=now();
 const validDay=()=>Number.isSafeInteger(S().day)&&S().day>0&&[0,1,2].includes(S().period);
 const shouldShow=r=>future(r)||r.day===S().day&&r.status!=='cancelled';
 const key=r=>JSON.stringify([r.from,r.to,r.scene,r.day,r.choice,r.m375Serial??0]);
 function pairBlock(a,b,sc,choice){
  if(!adults())return '请先开启成人关系剧情。';
  if(!okPerson(a)||!okPerson(b)||a.id===b.id||!N().known(b.id))return '请选一位已认识、目前愿意交谈和赴约的成年人。';
  if(window.FamilyLife.related(E(),a.id,b.id)||!window.RelationshipOrientation.mutual(a,b))return '两位人物不符合亲缘或关系偏好条件。';
  const p=plan(sc,choice);
  if(!p)return '请选择有效安排。';
  const r=N().rapport(b.id);
  if(r<p[2])return '熟悉度 '+r+'/'+p[2]+'，先多聊几次再来吧。';
  return '';
 }
 const checkBoth=(a,consents)=>Array.isArray(consents)&&consents.length===2&&new Set(consents).size===2&&a.every(id=>consents.includes(id));
 const counts=(id)=>S().n2?.profiles?.['p:'+id]?.venueInvites354;
 function record(id,type){
  const p=N().profile(id);
  if(!p.venueInvites354||typeof p.venueInvites354!=='object'||Array.isArray(p.venueInvites354))p.venueInvites354={};
  const d=p.venueInvites354;d[type]=Math.min(Number.MAX_SAFE_INTEGER,integer(d[type])+1);
 }
 function meet(a,b,sc,selectedA,selectedB){
  if(!validDay()||own()?.id!==a.id||S().currentScene!==sc||!Object.hasOwn(venues,sc))return bad('请返回当前街景重新选择。');
  const combined=[0,1].filter(i=>selectedA.includes(i)&&selectedB.includes(i));
  if(!combined.length)return bad('没有共同选中的安排。本次未预约、不扣分、不计次。');
  const times=combined.map(i=>{
   const hour=plan(sc,i)[1];return {choice:i,day:S().day+(S().period>hour?1:0),hour};
  }).sort((a,b)=>a.day-b.day||a.hour-b.hour);
  const match=times.find(r=>!pairBlock(a,b,sc,r.choice));
  if(!match)return bad(pairBlock(a,b,sc,times[0].choice));
  const old=rows().filter(r=>r.status!=='cancelled');
  if(old.some(r=>(has(r,a.id)||has(r,b.id))&&future(r)))return bad('有人已有未结束的预约，请先完成或取消。');
  const serial=Math.max(integer(S().m375VenueSequence),...old.map(r=>integer(r.m375Serial)))+1;
  S().m375VenueSequence=serial;
  const completed=old.filter(r=>!future(r)).slice(-120);
  S().m354VenueInvites=[...old.filter(future),...completed,
    {from:a.id,to:b.id,scene:sc,choice:match.choice,day:match.day,status:'booked',m375Serial:serial}];
  return good('已预约：第 '+match.day+' 天'+periodNames[match.hour]+'见。现在不扣费，也不计经历。');
 }
 function settled(r,action,confirmations){
  if(!r)return bad("这条预约已变化，请重新打开。");
  const a=own(),b=a&&other(r,a.id);
  if(!a||!has(r,a.id)||!rows().includes(r))return bad('这条预约无法查看。');
  if(action==='cancel'&&['booked','met'].includes(r.status)){
   r.status=r.status==='met'?'closed':'cancelled';return good('已结束本次安排，没有新增性行为记录。');
  }
  if(!validDay()||S().currentScene!==r.scene||at(r)!==now())return bad('请在预约的游戏日和时段到对应街景。');
  const block=pairBlock(a,b,r.scene,r.choice);if(block)return bad(block);
  if(!checkBoth(ids(r),confirmations))return bad('双方需分别确认本次选择，未勾选不算同意。');
  if(action==='arrive'&&r.status==='booked'){
   const todayBonus=rows().some(x=>x!==r&&x.day===r.day&&(has(x,a.id)||has(x,b.id))&&['met','closed','done'].includes(x.status));
   r.status='met';record(a.id,'dates');record(b.id,'dates');
   window.A5AdultDesk?.noteBookingMeet?.();
   const p=plan(r.scene,r.choice),pts=todayBonus?0:N().gainRapport(b.id,p[3],{affection:false});
   return good(p[4]+' 熟悉度 +'+pts+'。签到不计亲密经历。');
  }
  if(action==='private'&&r.status==='met'){
   if(!window.M3Experience?.enabled(E()))return bad('当前不能记录个人经历，未结算。');
   const out=window.M3StreetPlay.finish({actor:a.id,scene:r.scene,day:r.day,kind:'duo',guests:[b.id],fromBooking:true},confirmations,{persist:false});
   if(!out.ok)return out;
   r.status='done';record(a.id,'private');record(b.id,'private');
   return good('本次已完成。双方各记 1 次亲密经历、1 点经验；不改变关系，也不触发生育剧情。');
  }
  return bad('这一步已处理，不能重复登记。');
 }
 function listMarkup(ui,id){
  if(personContext()!==id)return '';
  const e=ui.escapeAttr,d=counts(id),waiting=rows().filter(r=>has(r,id)&&future(r));
  const duo=Object.values(window.M3StreetPlay?.counts(id)||{}).reduce((sum,row)=>sum+integer(row.duo),0);
  return '<details class="profile-fold county-plan" id="m354MeetupsProfile"><summary>街景私密预约</summary><p>两人私密共完成 '+duo+' 次</p><p>互选再见：已赴约 '+integer(d?.dates)+' 次 · 其中完成亲密 '+integer(d?.private)+' 次</p>'+
    (waiting.length?'<ul>'+waiting.map(r=>'<li>'+e(sceneName(r.scene))+' · 第 '+r.day+' 天'+periodNames[plan(r.scene,r.choice)[1]]+' · '+e(plan(r.scene,r.choice)[0])+'</li>').join('')+'</ul>':'')+
    '<p>通用性行为总数和性经验在个人统计查看；仅预约和赴约不会增加这些次数。</p></details>';
 }
 function open(ui,onBack,feedback='',peerId=''){
  const a=own(),scene=S().currentScene;
  if(!a||!Object.hasOwn(venues,scene))return;
  const stamp=now(),esc=ui.escapeAttr,n=venues[scene], id=a.id, all=rows(), available=adults()&&okPerson(a);
  const local=all.filter(r=>r.scene===scene&&has(r,id)&&shouldShow(r));
  const elsewhere=all.find(r=>r.scene!==scene&&has(r,id)&&future(r));
  const occupied=local.some(future)||Boolean(elsewhere);
  const peers=available?N().people().filter(p=>p.id!==a.id&&N().known(p.id)&&okPerson(p)&&!window.FamilyLife.related(E(),a.id,p.id)&&window.RelationshipOrientation.mutual(a,p)):[];
  const selected=peers.find(p=>p.id===peerId)||null;
  const offerLabels=selected=>n.slice(1).map((p,i)=>{
   const day=S().day+(S().period>p[1]?1:0),blocked=pairBlock(a,selected,scene,i);
   return {i,p,tip:'第 '+day+' 天'+periodNames[p[1]]+' · 需熟悉度 '+p[2]+' · 赴约后 +'+p[3],blocked};
  });
  const roster=selected?offerLabels(selected):[];
  const cancelButton=step=>'<button type="button" class="btn-subtle" data-m354-cancel>'+(step==='met'?'到这里就好':'取消预约')+'</button>';
  function confirmForm(r,step){
   const peer=other(r,id), action=step==='met'?'private':'arrive';
   const rule=window.M3StreetPlay.quote(scene,'duo');
   return '<form data-m354-action="'+action+'"><fieldset><legend>'+(action==='arrive'?'签到确认（免费）':'可选：再多留一会儿')+'</legend>'+
    '<p>'+(action==='arrive'?'两人分别确认到场。签到免费，不代表同意后续互动。':'这是独立确认，可直接结束赴约。基础精力每人 −'+rule.energy+'，当前操作者个人钱包 ¥'+rule.price+'。'+(N().rapport(peer.id)<30?'完成还需熟悉度 30，目前 '+N().rapport(peer.id)+'，可以先多聊聊。':''))+'</p>'+
    (action==='private'?window.M386ExperienceDetails?.activityMarkup(E(),[a,peer])||'':'')+
    [a,peer].map(x=>'<label class="m348-check"><input name="consent" type="checkbox" value="'+esc(x.id)+'"><span>'+esc(x.name)+' · 本人同意这一次</span></label>').join('')+
    '</fieldset><div class="m3113-venue-actions"><button type="submit" class="btn-primary" disabled>'+
    (action==='arrive'?'完成本次赴约':'双方确认后完成')+'</button>'+cancelButton(step)+'</div></form>';
  }
  const labels={booked:'已预约',met:'已赴约',closed:'已结束',done:'已完成亲密'};
  const content=local.map(r=>{
   const p=plan(r.scene,r.choice),peer=other(r,id), status=at(r)<now()&&r.status==='booked'?'已错过':labels[r.status];
   const actions=future(r), time=at(r)===now(),block=peer?pairBlock(a,peer,r.scene,r.choice):'对方目前不可用。';
   const confirm=actions&&time&&!block;
   return '<article class="m3113-venue-card" data-m354-row="'+esc(key(r))+'"><header><h3>'+esc(p[0])+
    '</h3><span class="m3113-venue-status">'+esc(status||'')+'</span></header><p class="m3113-venue-meta">与 '+esc(peer?.name||'该角色')+
    ' · 第 '+r.day+' 天'+periodNames[p[1]]+'</p>'+
    (confirm?confirmForm(r,r.status):actions&&time&&block?'<p class="m3113-venue-meta">'+esc(block)+'</p>':'')+
    (actions&&!confirm?'<div class="m3113-venue-actions">'+cancelButton(r.status)+'</div>':'')+'</article>';
  }).join('');
  const heroFace=p=>{try{const svg=window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true})||'';return svg?'<span class="a5m-face" style="width:42px;height:42px">'+svg+'</span>':'';}catch{return '';}};
  const venueState=!available?'暂未开放':occupied?'已有预约':'可选 '+peers.length+' 位熟人';
  const venueHero='<div class="a5-mood-hero" aria-label="街景私密预约状态"><div class="a5-mood-peer">'+heroFace(a)+(selected?heroFace(selected):'')+'<div><h3>'+esc(n[0])+' · '+esc(sceneName(scene))+'</h3><small>只预约双方都勾选的安排 · 签到与后续分别确认</small></div></div><span class="a5g-state'+(!available?' is-off':'')+'">'+venueState+'</span></div>';
  ui.openModal('<section id="m354Venue" class="n2-street-panel m348-panel m354-venue"><header class="n2-street-top"><h2 class="section-heading">'+esc(n[0])+' · 互选再见</h2><button type="button" class="btn-subtle" data-m354-back>返回负责人</button></header>'+
   venueHero+
   '<p class="m348-feedback" role="status">'+esc(feedback)+'</p>'+content+
   (elsewhere?'<p>已有预约在 '+esc(sceneName(elsewhere.scene))+' · 第 '+elsewhere.day+' 天'+periodNames[plan(elsewhere.scene,elsewhere.choice)[1]]+'。</p>':'')+
   (!available?'<p>需开启成人关系剧情，且角色当前愿意交流。可取消已有预约。</p>':occupied?'':!peers.length?'<p>暂无符合条件的熟人。可以在街上先聊聊。</p>':
    '<div class="a5g-quick" style="margin:6px 0"><button type="button" class="btn-subtle" id="m354RandGuest">随缘选一位熟人 ('+peers.length+')</button></div>'+
    '<label class="n2-label">选择一位熟人 <select id="m354Guest"><option value="">请选择</option>'+peers.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?.id?'selected':'')+'>'+esc(p.name)+' · '+(p.gender==='F'?'女':'男')+' · '+p.age+' 岁 · 熟悉度 '+N().rapport(p.id)+'</option>').join('')+'</select></label>'+
    (selected?'<form id="m354Pick"><div class="m354-choice-grid">'+[a,selected].map((p,k)=>'<fieldset><legend>'+esc(p.name)+'</legend>'+roster.map(({i,p,tip,blocked})=>
     '<label class="m348-check"><input type="checkbox" name="side'+k+'" value="'+i+'" '+(blocked?'disabled':'')+'><span><strong>'+esc(p[0])+'</strong><small>'+esc(tip+(blocked?' · '+blocked:''))+'</small></span></label>').join('')+'</fieldset>').join('')+'</div><button type="submit" class="btn-primary">核对共同预约</button></form>':''))+'</section>','n2-street-modal');
  const root=document.querySelector('#m354Venue');
  const same=()=>root.isConnected&&personContext()===id&&S().currentScene===scene&&now()===stamp;
  const done=out=>{if(out.ok)ui.renderAll?.();open(ui,onBack,out.msg,peerId);};
  root.querySelector('[data-m354-back]').onclick=()=>same()?onBack():ui.closeModal();
  root.querySelector('#m354RandGuest')?.addEventListener('click',()=>{
   if(!same()||!peers.length)return;
   const pool=peers.length>1?peers.filter(p=>p.id!==selected?.id):peers;
   const pick=pool[Math.floor(Math.random()*pool.length)];
   if(pick)open(ui,onBack,'',pick.id);
  });
  root.querySelector('#m354Guest')?.addEventListener('change',e=>same()?open(ui,onBack,'',e.target.value):ui.closeModal());
  root.querySelector('#m354Pick')?.addEventListener('submit',e=>{
   e.preventDefault();if(!same())return ui.closeModal();
   const d=new FormData(e.target), res=save(()=>meet(own(),N().lookup(selected.id),scene,d.getAll('side0').map(Number),d.getAll('side1').map(Number)));done(res);
  });
  root.querySelectorAll('[data-m354-row]').forEach(node=>{
   const row=local.find(r=>key(r)===node.dataset.m354Row), form=node.querySelector('form');
   node.querySelector('[data-m354-cancel]')?.addEventListener('click',()=>same()?done(save(()=>settled(row,'cancel'))):ui.closeModal());
   if(!form)return;
   const sync=()=>{form.querySelector('[type=submit]').disabled=!!form.querySelector('input[name=consent]:not(:checked)');};
   form.addEventListener('change',sync);
   window.M386ExperienceDetails?.bindActivity(form,()=>{form.querySelectorAll('[name=consent]').forEach(x=>{x.checked=false;});sync();});
   form.addEventListener('submit',e=>{
    e.preventDefault();if(!same())return ui.closeModal();
    const run=()=>save(()=>settled(row,form.dataset.m354Action,new FormData(form).getAll('consent')));
    done(form.dataset.m354Action==='private'?window.M386ExperienceDetails.withActivity(E(),[a,other(row,id)],form,run):run());
   });
  });
 }
 window.M3VenueInvites={venues,open,listMarkup,saveAction,saveProfile};
})();
