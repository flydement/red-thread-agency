'use strict';

(function(){
  // Each tile plan has five walkable standing points, numbered in participant order.
  const primaryVenues={
    chinese_room:{name:'中式酒店大床房',description:'木格窗、纸灯和靠墙的大床，床尾留出宽走道。',tiles:[
      'wlhhhhlwww','w.eeee..pw','w1....2.bw','wp.3..b..w','w4...t..5w','wwwwddwwww'],
      talk:[
        ['窗上的木格影子像一张没写字的棋盘。','先别落子，枕头已经替我们占了两个角。'],
        ['纸灯一亮，我还以为到了哪家老茶馆。','老茶馆可没有这么松软的拖鞋。'],
        ['床头放了个小瓷罐，你猜里面是茶还是糖？','我猜是空的，专等住客拿它编故事。']
      ]},
    western_room:{name:'西式酒店大床房',description:'高床头、落地窗、小圆桌，入门与窗边分开。',tiles:[
      'wlyyyyylww','w.1...hhew','w.t...eeew','wp2.....3w','w4..b..5.w','wwddwwwwww'],
      talk:[
        ['窗帘拉开的时候，我还以为外面下雪了。','是对楼的白色屋顶。灯一亮，它比天气预报还会骗人。'],
        ['这么多枕头，酒店是打算让我们垒面墙吗？','先留一个，不然明早闹钟都得爬过枕头来叫人。'],
        ['这张圆桌刚够放两杯热水和一张地图。','够用了。出门前唯一需要排队的，是谁先找着北。']
      ]},
    tent_camp:{name:'帐篷营地',description:'双帐篷、地垫和营灯，中间是一片平缓草地。',tiles:[
      'pggnggnngp','gnn1..2ngp','gg3..c.ggg','g..p.c.4gg','gp5..gggpg','gggddggggg'],
      talk:[
        ['帐篷被风吹得一鼓一瘪，像在偷偷打呼噜。','希望不是我们忘记拉紧哪根绳。明早再笑它也不迟。'],
        ['我带了一张观星图，结果大半都被云遮了。','那先认营灯吧。它是今晚唯一肯在原地等我们的星星。'],
        ['地垫铺反了，我摸了半天才找到粗糙的那面。','翻过来正好，刚刚那面已经被我踩得比地图还真。']
      ]},
    cabin:{name:'山景木屋',description:'壁炉、厚毯座椅与两扇面向山坡的窗。',tiles:[
      'wyywllwyyw','wf1......w','w..tt..2pw','w3..e.e..w','w..4..5.bw','wwwwddwwww'],
      talk:[
        ['炉边那根木柴一响，我还以为有人在敲门。','屋里比屋外还热闹。它一会儿可能还会打第二声。'],
        ['明早如果有雾，这扇窗大概什么都看不见。','那就多睡一会儿。山又不赶着下班。'],
        ['这条毯子叠得太整齐，像不准人碰。','别客气，折最后一下的人一定盼着终于有人用它。']
      ]}
  };
  const defaultVenue='chinese_room';
  const catalog=window.AnonymousVenueCatalog||{};
  const venues={...primaryVenues,...catalog.venues};
  const activities=catalog.activities||{};
  const venueGroup=id=>venues[id]?.group||(id==='tent_camp'?'outdoor':'indoor');
  const canWalk=tile=>/[.dg1-5]/.test(tile||'')&&Boolean(tile);
  function adjacent(i){
    const ns=[];
    if(i%10>0)ns.push(i-1);
    if(i%10<9)ns.push(i+1);
    if(i>=10)ns.push(i-10);
    if(i<50)ns.push(i+10);
    return ns;
  }
  function route(tiles,from,to,blocked){
    if(!Number.isInteger(from)||!Number.isInteger(to)||!canWalk(tiles[to])||blocked.has(to))return [];
    const queue=[from],previous=new Map([[from,null]]);
    for(let i=0;i<queue.length&&!previous.has(to);i++)
      for(const next of adjacent(queue[i])){
        if(previous.has(next)||blocked.has(next)||!canWalk(tiles[next]))continue;
        previous.set(next,queue[i]);queue.push(next);
      }
    if(!previous.has(to))return [];
    const path=[];
    for(let i=to;i!==from;i=previous.get(i))path.unshift(i);
    return path;
  }
  const point=(i)=>({x:(i%10+.5)*10,y:(Math.floor(i/10)+.93)*100/6});
  const positionStyle=i=>{const p=point(i);return `--cx:${p.x}%;--cy:${p.y}%`;};
  // Keep conversation entirely in this runtime session; names never enter the save.
  const drafts=new WeakMap();
  const topics={
    greeting:{label:'打个招呼',lines:[
      ['我来得有点早，刚好占了个不挡风的位置。','那太好了，我方向感不太行，能找到这里已经很不容易。'],
      ['刚才差点认错人，还好你先看过来。','我也是。我们就当刚才那次是排练。'],
      ['想说句不太像开场白的开场白，结果卡住了。','那就省了开场白吧。你今天路上看见什么有意思的？']
    ]},
    place:{label:'聊聊眼前的场地'},
    story:{label:'讲个县城趣事',lines:[
      ['东门那只橘猫今天又霸占了修鞋摊。','它比摊主守时，每天晒完太阳还准点收工。'],
      ['听说旧街招牌刷了新漆，字却写反了。','老板说故意的。反正大家为了纠正它都停下来买了一杯。'],
      ['早上坐公交，我听见司机跟一只麻雀打招呼。','它大概是常客。你下次看看，它是不是在总站才下车。']
    ]},
    boundaries:{label:'聊聊交流边界',lines:[
      ['先说好，想停就说，不用找理由。','好。那我们就按舒服的节奏来，有想法直接告诉我。'],
      ['我今天只想坐一会儿聊聊天。','没问题。我们就聊聊天，谁都不用勉强自己。'],
      ['有不想聊的话题就跳过，你觉得怎么样？','行。比起猜来猜去，我更喜欢把话说清楚。']
    ]}
  };
  const friendKey=ids=>JSON.stringify([...ids].sort());
  const friendRows=eng=>Array.isArray(eng.state.platonicFriends)?eng.state.platonicFriends:[];
  const pendingId=ids=>'pending-friend:'+encodeURIComponent(friendKey(ids));
  const score=(value,fallback)=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):fallback;
  function pairConditions(eng,ids,roster=window.FamilyLife.roster(eng)){
    if(ids.length!==2||ids[0]===ids[1])return ['需两位不同的人物'];
    const copies=ids.map(id=>roster.get(id)||[]), people=copies.map(list=>list[0]);
    if(people.some(p=>!p||p.deceased||p.dead))return ['需双方仍在册'];
    const reasons=[];
    if(people.some(p=>!(p.age>=18)))reasons.push('双方须年满 18 岁');
    const linkedPair=r=>[r.male?.id,r.female?.id].some(id=>ids.includes(id));
    const live=(eng.state.marriages||[]).filter(m=>m&&!eng.isMarriageArchived(m));
    if(live.some(linkedPair)||(eng.state.dating||[]).some(linkedPair)||
      live.some(m=>(m.outsideRelations||[]).some(r=>ids.includes(r?.person?.id)))||
      window.HouseholdRelations.deskCases(eng).some(c=>ids.includes(c.row?.person?.id)))reasons.push('双方须先恢复单身');
    else if(ids.some(id=>!(eng.state.friends||[]).some(r=>[r.male?.id,r.female?.id].includes(id))&&
      !eng.state.members.some(p=>p?.id===id&&p.status==='single')))
      reasons.push('双方须是在册单身人物或已有普通朋友记录');
    if(window.FamilyLife.related(eng,...ids))reasons.push('双方不得是近亲');
    if(!window.RelationshipOrientation.mutual(...people))reasons.push('双方匹配偏好须相符');
    if(copies.some(list=>list.some(p=>p.anonymousFriendPreference===false)))reasons.push('双方须确认朋友意愿');
    return reasons;
  }
  function listedFriends(eng) {
    if(!friendRows(eng).length)return [];
    const roster=window.FamilyLife.roster(eng);
    return friendRows(eng).flatMap(row=>{
      if(!Array.isArray(row?.ids)||row.ids.length!==2||row.ids[0]===row.ids[1])return [];
      const people=row.ids.map(id=>roster.get(id)?.[0]);
      if(!people.every(p=>p&&!p.deceased&&!p.dead))return [];
      return [{id:pendingId(row.ids),ids:row.ids,key:friendKey(row.ids),people,male:people[0],female:people[1],pendingFriend:true,
        reasons:pairConditions(eng,row.ids,roster),familiarity:score(row.familiarity,50),compatibility:score(row.compatibility,55),
        weeksKnown:row.weeksKnown||0,addedDate:row.addedDate||'',lastNote:row.lastNote||''}];
    });
  }
  function standardFriend(eng,ids,initialFriendship){
    initialFriendship={...initialFriendship,source:'anonymous'};
    const roster=window.FamilyLife.roster(eng);
    const [a,b]=ids.map(id=>roster.get(id)?.[0]);
    if(!a||!b)return {ok:false,msg:'双方须仍在册。'};
    return a.gender==='F'&&b.gender==='M'?eng.addFriendPair(b.id,a.id,initialFriendship):eng.addFriendPair(a.id,b.id,initialFriendship);
  }
  function findPending(eng,id){
    return friendRows(eng).find(row=>Array.isArray(row?.ids)&&row.ids.length===2&&pendingId(row.ids)===id);
  }
  function pendingFriendUpdate(eng,id,values){
    const row=findPending(eng,id);
    if(!row)return false;
    row.familiarity=score(values.familiarity,50);row.compatibility=score(values.compatibility,55);
    row.lastNote=values.lastNote;
    if(!row.addedDate)row.addedDate=eng.getDateString();
    return true;
  }
  function pendingFriendAction(eng,id,mode){
    const row=findPending(eng,id);
    if(!row)return {ok:false,msg:'未找到该朋友记录。'};
    if(mode==='remove'){
      eng.state.platonicFriends=friendRows(eng).filter(r=>r!==row);
      eng.saveGame();
      return {ok:true,msg:'已结束朋友联络，人物及现有关系不变。'};
    }
    const fr=listedFriends(eng).find(r=>r.id===id);
    if(!fr)return {ok:false,msg:'这段朋友关系当前不可联络。'};
    const cold=mode==='cold';
    const random=(low,high)=>low+Math.floor(Math.random()*(high-low+1));
    const f=cold?-random(15,22):random(8,12), c=cold?-random(2,4):random(1,3);
    row.familiarity=score(fr.familiarity+f,50);row.compatibility=score(fr.compatibility+c,55);
    if(cold&&row.familiarity===0)return pendingFriendAction(eng,id,'remove');
    if(!row.addedDate)row.addedDate=eng.getDateString();
    row.lastNote=cold?'这次话不投机，熟悉度下降。':'日常闲聊联络，熟悉度提高。';
    eng.saveGame();
    return {ok:true,msg:row.lastNote+' 当前熟悉度 '+row.familiarity+'。'};
  }
  function isExistingFriend(eng,ids){
    const key=friendKey(ids);
    return friendRows(eng).some(r=>r?.ids&&friendKey(r.ids)===key)||
      (eng.state.friends||[]).some(r=>r.male?.id&&r.female?.id&&friendKey([r.male.id,r.female.id])===key);
  }
  const friendThreshold=0;
  function completedFriendCandidates(eng,ids,targetId){
    const roster=window.FamilyLife.roster(eng), result=[];
    const people=[...new Set(ids)].map(id=>roster.get(id)?.[0])
      .filter(p=>p&&p.age>=18&&!p.dead&&!p.deceased&&
        !roster.get(p.id).some(q=>q.anonymousFriendPreference===false));
    const selected=people.find(p=>p.id===targetId);
    // A specific selected target limits the suggestions to that person.
    if(targetId&&!selected)return result;
    const add=(a,b)=>{
      const ids=[a.id,b.id];
      if(isExistingFriend(eng,ids))return;
      const fit=eng.computeInitialCompatibility(a,b,null,false);
      result.push({ids,names:[a.name,b.name],fit});
    };
    if(selected)for(const other of people){
      if(other.id!==targetId)add(other,selected);
    }
    else people.forEach((a,i)=>people.slice(i+1).forEach(b=>add(a,b)));
    return result.sort((a,b)=>b.fit-a.fit);
  }
  function inviteFriend(eng,ids){
    const fail=msg=>({ok:false,msg});
    if(ids.length!==2||new Set(ids).size!==2)return fail('请选择两位不同人物。');
    const roster=window.FamilyLife.roster(eng);
    const people=ids.map(id=>roster.get(id)?.[0]);
    if(people.some(p=>!p||p.age<18||p.deceased||p.dead))return fail('有参与者已无法建立朋友关系。');
    if(isExistingFriend(eng,ids))return fail('两人已经是朋友。');
    const target=people[1], unwilling=people.find(person=>roster.get(person.id).some(p=>p.anonymousFriendPreference===false));
    if(unwilling)return fail(`${unwilling.name}暂不愿意登记朋友关系。`);
    const r=standardFriend(eng,ids);
    return r.ok?{...r,msg:`${target.name}已加入双方的朋友台账；原有关系不变。`}:r;
  }
  function reconcileFriends(eng){
    const old=friendRows(eng);
    if(!old.length)return 0;
    const roster=window.FamilyLife.roster(eng), seen=new Set();
    const keyFor=r=>Array.isArray(r?.ids)&&r.ids.length===2&&r.ids[0]!==r.ids[1]?friendKey(r.ids):null;
    const normal=new Set((eng.state.friends||[]).filter(r=>r?.male?.id&&r?.female?.id).map(r=>friendKey([r.male.id,r.female.id])));
    // Remove a legacy duplicate only when the same pair already has the everyday friend card.
    const pending=old.filter(r=>{
      const key=keyFor(r);
      if(!key)return true;
      if(seen.has(key)||normal.has(key))return false;
      seen.add(key);
      return true;
    });
    if(pending.length!==old.length)eng.state.platonicFriends=pending;
    let moved=0;
    for(const r of pending){
      const key=keyFor(r);
      if(!key||pairConditions(eng,r.ids,roster).length)continue;
      // The original invitation already established mutual agreement to be friends.
      // Move through the same entry point as all other friends; don't grant extra familiarity.
      const before=eng.state.platonicFriends;
      eng.state.platonicFriends=before.filter(row=>keyFor(row)!==key);
      const result=standardFriend(eng,r.ids,r);
      if(result.ok)moved++;
      else eng.state.platonicFriends=before;
    }
    if(!moved&&pending.length!==old.length)eng.saveGame();
    return moved;
  }
  const gains={greeting:20,place:24,story:25,boundaries:31};
  const get=id=>Object.hasOwn(venues,id)?venues[id]:null;
  const current=eng=>{
    const role=eng.state.n2?.actorId||'';
    let byRole=drafts.get(eng.state);
    if(!byRole){byRole=new Map();drafts.set(eng.state,byRole);}
    if(!byRole.has(role))byRole.set(role,{venue:defaultVenue,actor:null,target:null,group:'',lines:[],turn:0,rapport:new Map(),notice:'',positions:new Map(),used:new Set(),walkSeq:0,walking:false});
    return byRole.get(role);
  };
  function markup(ui,eng) {
    const state=current(eng),chosen=state.venue;
    return `<details class="county-plan anonymous-venue-section" id="anonymousVenueSection" ${state.venueOpen===false?'':'open'}>
      <summary>场景与人物对话</summary>
      <label class="anonymous-venue-picker"><span>选择场地</span>
        <select id="anonymousVenueSelect">${Object.entries(venues).map(([id,v])=>
          `<option value="${id}"${chosen===id?' selected':''}>${ui.escapeAttr(v.name)}</option>`).join('')}</select>
      </label>
      <p class="item-desc" id="anonymousVenueDescription"></p>
      <p class="item-desc anonymous-scene-status" id="anonymousVenueStatus"></p>
      <div class="anonymous-venue-map" id="anonymousVenueMap" role="group" aria-label="场景导航" aria-describedby="anonymousVenueGuide"></div>
      <p class="item-desc" id="anonymousVenueGuide">点空地移动；点其他人物互动。要换主角，可用头像旁的「选他／选她」。</p>
      <div id="anonymousVenueControls"></div>
      <p class="item-desc" id="anonymousVenueNotice" role="status"></p>
      <ol class="anonymous-venue-dialogue" id="anonymousVenueDialogue" aria-live="polite" aria-label="场景对话"></ol>
    </details>`;
  }
  function bind(ui,pane,eng,openProfile,lockedActorId=null) {
    const state=current(eng);
    const picker=pane.querySelector('#anonymousVenueSelect');
    const stage=pane.querySelector('#anonymousVenueMap');
    const desc=pane.querySelector('#anonymousVenueDescription');
    const sceneStatus=pane.querySelector('#anonymousVenueStatus');
    const controls=pane.querySelector('#anonymousVenueControls');
    const log=pane.querySelector('#anonymousVenueDialogue');
    const notice=pane.querySelector('#anonymousVenueNotice');
    if(!picker)return null;
    const esc=x=>ui.escapeAttr(String(x)),venueFold=picker.closest('details');
    venueFold?.addEventListener('toggle',()=>{if(venueFold.isConnected)state.venueOpen=venueFold.open;});
    let people=[];
    function clearRoute(all=true){
      stage.querySelectorAll(all?'.is-route,.is-destination':'.is-route').forEach(el=>{
        el.classList.remove('is-route');
        if(all)el.classList.remove('is-destination');
      });
    }
    function stopWalking(){state.walkSeq++;state.walking=false;clearRoute();}
    function resetPositions(){
      stopWalking();
      const tiles=get(state.venue).tiles.join('');
      state.positions=new Map(people.map((p,i)=>[p.id,tiles.indexOf(String(i+1))]));
    }
    function resetDialogue(){
      state.lines=[];state.turn=0;state.actor=null;state.target=null;
      state.rapport.clear();state.used.clear();state.notice='';resetPositions();
    }
    const actorButton=id=>[...stage.querySelectorAll('[data-anonymous-scene-person]')].find(el=>el.dataset.anonymousScenePerson===id);
    function drawActor(canvas,who,walking=false,frame=0){
      if(!canvas||!who)return;
      const ctx=canvas.getContext('2d');
      if(!ctx)return;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const spec=window.PortraitEngine.getPixelSpriteSpec(who);
      window.PixelWorld.prototype.drawHD2DHumanSprite.call({bctx:ctx,tick:frame},17,54,spec,walking,frame,false,false);
    }
    function drawActors(){
      for(const canvas of stage.querySelectorAll('canvas')){
        const who=people.find(p=>p.id===canvas.closest('button').dataset.anonymousScenePerson);
        drawActor(canvas,who);
      }
    }
    function chooseActor(id,{scroll=false}={}){
      if((lockedActorId&&id!==lockedActorId)||!people.some(p=>p.id===id))return;
      stopWalking();
      const old=state.actor;
      if(old&&old!==id)state.target=old;
      else if(!old)state.target=people.find(p=>p.id!==id)?.id||null;
      state.actor=id;
      state.notice='';
      render();
      if(scroll)stage.scrollIntoView({block:'nearest'});
    }
    function moveTo(to){
      const id=state.actor, from=state.positions.get(id);
      if(!id){state.notice='先选一个主角，再点地面移动。';notice.textContent=state.notice;return;}
      const occupied=new Set([...state.positions].filter(([person])=>person!==id).map(([,cell])=>cell));
      const tiles=get(state.venue).tiles.join('');
      if(to===from)return;
      const path=route(tiles,from,to,occupied);
      if(!path.length){state.notice='这处不可走，试试通道或空地。';notice.textContent=state.notice;return;}
      const sprite=actorButton(id),canvas=sprite?.querySelector('canvas'),who=people.find(p=>p.id===id);
      if(!sprite)return;
      clearRoute();
      const token=++state.walkSeq;
      const destination=stage.querySelector(`[data-venue-cell="${to}"]`);
      for(const point of path.slice(0,-1))stage.querySelector(`[data-venue-cell="${point}"]`)?.classList.add('is-route');
      destination?.classList.add('is-destination');
      state.walking=true;
      state.notice='';
      notice.textContent='';
      const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const step=i=>{
        if(token!==state.walkSeq)return;
        const cell=path[i],xy=point(cell);
        state.positions.set(id,cell);
        sprite.style.setProperty('--cx',xy.x+'%');
        sprite.style.setProperty('--cy',xy.y+'%');
        sprite.dataset.sceneCell=String(cell);
        drawActor(canvas,who,!reduced,i);
        if(!reduced&&i+1<path.length)setTimeout(()=>step(i+1),105);
        else {
          state.walking=false;drawActor(canvas,who);clearRoute(false);
          setTimeout(()=>{if(token===state.walkSeq)destination?.classList.remove('is-destination');},1250);
        }
      };
      step(reduced?path.length-1:0);
    }
    function render(){
      const venue=get(state.venue);
      desc.textContent=venue.description;
      if(state.walking)stopWalking();
      stage.dataset.venue=state.venue;
      stage.dataset.navigating=state.actor?'yes':'no';
      stage.innerHTML=venue.tiles.flatMap(row=>[...row]).map((tile,i)=>
        `<div class="anonymous-venue-tile tile-${/[1-5]/.test(tile)?'s':tile}${canWalk(tile)?' is-walkable':''}" data-venue-cell="${i}" aria-hidden="true"></div>`).join('')+
        people.map((p,index)=>{
          const i=state.positions.get(p.id);
          if(!Number.isInteger(i)||i<0)return '';
          const active=p.id===state.actor?' is-actor':p.id===state.target?' is-target':'';
          const xs=i%10;
          const nameSide=xs<2?' is-label-left':xs>7?' is-label-right':'';
          return `<button type="button" class="anonymous-venue-actor${active}${nameSide}" style="${positionStyle(i)}"
            data-anonymous-scene-person="${esc(p.id)}" data-scene-cell="${i}" aria-label="${esc((state.actor===p.id?'当前主角 ':state.actor?'与 ':'扮演 ')+p.name+(state.actor&&state.actor!==p.id?'互动':''))}"
            aria-pressed="${p.id===state.actor}" title="${esc(p.name)}">
            <span class="anonymous-scene-nameplate" aria-hidden="true">
              <span class="anonymous-scene-avatar">${window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true})}</span><span>${esc(p.name)}</span>
            </span>
            <canvas width="34" height="59" aria-hidden="true"></canvas>
            <span class="anonymous-scene-index" aria-hidden="true">${index+1}</span></button>`;
        }).join('');
      drawActors();
      const actor=people.find(p=>p.id===state.actor),target=people.find(p=>p.id===state.target);
      sceneStatus.textContent=actor?('主角：'+actor.name+(target?' · 对话：'+target.name:'')):
        (people.length?'点场景人物或「选他／选她」设为主角。':'先在上方选参与者。');
      const pair=actor&&target?[actor.id,target.id]:null;
      const score=pair?(state.rapport.get(friendKey(pair))||0):0;
      const isFriend=pair&&isExistingFriend(eng,pair);
      const available=Object.entries(activities).filter(([,e])=>!e.venueGroups||e.venueGroups.includes(venueGroup(state.venue)));
      const eventKey=(id)=>JSON.stringify([state.venue,friendKey(pair||[]),id]);
      pane.querySelectorAll('[data-anonymous-lead]').forEach(btn=>{
        const selected=btn.dataset.anonymousLead===state.actor;
        btn.setAttribute('aria-pressed',String(selected));
      });
      notice.textContent=state.notice;
      for(const fold of controls.querySelectorAll('[data-anonymous-scene-fold]'))state[fold.dataset.anonymousSceneFold]=fold.open;
      controls.innerHTML=actor?`<p class="item-desc anonymous-scene-identity" id="anonymousVenueIdentity">当前扮演：${esc(actor.name)}${target?' · 对话对象：'+esc(target.name):' · 还未选对话对象'}</p>
        <label class="anonymous-target-picker"><span>对话对象</span><select id="anonymousSceneTarget">
          <option value="">请选择人物</option>
          ${people.filter(p=>p.id!==actor.id).map(p=>`<option value="${esc(p.id)}" ${p.id===state.target?'selected':''}>${esc(p.name)}</option>`).join('')}
        </select></label>
        ${pair?`<div id="anonymousVenueRapport"><label>本次匿名好感：<strong>${score}/100</strong><progress value="${score}" max="100"></progress></label></div>`:''}
        <details class="m3141-scene-fold" data-anonymous-scene-fold="topicsOpen" ${state.topicsOpen===false?'':'open'}>
          <summary><strong>对话选项</strong><small>聊天、资料与好友</small></summary>
        <div class="anonymous-venue-actions">
          ${target?`<button type="button" class="btn-subtle" data-anonymous-scene-action="profile">查看${esc(target.name)}的资料</button>`:''}
          <button type="button" class="btn-subtle" data-anonymous-scene-action="lead-profile">查看主角资料</button>
          ${target&&!lockedActorId?'<button type="button" class="btn-subtle" data-anonymous-scene-action="swap">改为扮演对方</button>':''}
          ${target?Object.entries(topics).map(([id,t])=>`<button type="button" class="btn-subtle" data-anonymous-scene-action="${id}">${esc(t.label)}</button>`).join(''):''}
          ${pair?isFriend?'<span class="item-desc">已是朋友</span>':`<button type="button" class="btn-subtle" data-anonymous-scene-action="friend">邀请成为朋友</button>`:''}
        </div></details>
        ${pair&&available.length?`<details class="anonymous-extras m3141-scene-fold" data-anonymous-scene-fold="eventsOpen" ${state.eventsOpen?'open':''}>
          <summary><strong>场景活动</strong><small>${available.length} 项</small></summary>
          <p class="item-desc">每组人物在每个场地的同一活动，本次只能参加一次。${lockedActorId?'付费按人物私人钱包在完成后结算。':'付费仅扣游戏币。'}</p>
          <div class="anonymous-event-grid">${available.map(([id,event])=>{
            const used=state.used.has(eventKey(id));
            return `<button type="button" class="btn-subtle anonymous-event" data-anonymous-venue-event="${esc(id)}" ${used?'disabled':''}>
              <strong>${esc(event.label)}</strong><small>${used?'本次已完成':event.cost?'¥'+Number(event.cost).toLocaleString('zh-CN'):'免费'}${used?'':' · 好感 +'+event.gain}</small>
            </button>`;
          }).join('')}</div></details>`:''}`:'<p class="item-desc">尚未选择扮演的人物。</p>';
      controls.querySelectorAll('[data-anonymous-scene-fold]').forEach(fold=>fold.addEventListener('toggle',()=>{
        if(fold.isConnected)state[fold.dataset.anonymousSceneFold]=fold.open;
      }));
      log.innerHTML=state.lines.map(r=>`<li><p><strong>${esc(r.actor)}：</strong>${esc(r.say)}</p><p><strong>${esc(r.target)}：</strong>${esc(r.reply)}</p></li>`).join('');
    }
    picker.addEventListener('change',()=>{
      if(!get(picker.value))return;
      state.venue=picker.value;
      state.lines=[];state.turn=0;resetPositions();
      render();
    });
    function openEncounter(id){
      const actor=people.find(p=>p.id===state.actor),target=people.find(p=>p.id===id);
      if(!target)return;
      if(!actor){chooseActor(id);actorButton(id)?.focus({preventScroll:true});return;}
      if(actor.id===id)return;
      if(window.AnonymousLedger?.registered(eng,actor.id,id))return ui.toast?.('已有在册关系，请从普通对话或伴侣活动进入。','warn');
      stopWalking();
      state.target=id;
      state.notice='';render();
      const group=venueGroup(state.venue),key=friendKey([actor.id,target.id]);
      const events=Object.entries(activities).filter(([,r])=>!r.venueGroups||r.venueGroups.includes(group));
      const compact=window.matchMedia('(max-width:620px), (max-width:950px) and (max-height:520px)').matches;
      const score=state.rapport.get(key)||0;
      ui.openModal(`
        <section id="anonymousEncounter" aria-labelledby="anonymousEncounterTitle">
          <header class="anonymous-encounter-head">
            <h2 class="section-heading" id="anonymousEncounterTitle" tabindex="-1">与 ${esc(target.name)} 互动</h2>
            <span class="anonymous-encounter-score">匿名好感 <strong>${score}/100</strong></span>
          </header>
          <div class="anonymous-encounter-body">
            <div class="relationship-pair anonymous-encounter-pair">
              ${[actor,target].map((p,i)=>`<span class="relationship-person"><span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true})}</span>
                <span class="relationship-identity"><strong>${esc(p.name)}</strong><span class="item-desc">${i?'对话对象':'当前主角'}</span></span></span>`).join('')}
            </div>
            <h3>免费聊天</h3>
            <div class="anonymous-encounter-topics" aria-label="免费聊天">${Object.entries(topics).map(([id,t])=>`<button type="button" class="btn-subtle" data-scene-encounter-topic="${esc(id)}">${esc(t.label)}</button>`).join('')}</div>
            ${events.length?`<details class="anonymous-encounter-events" ${compact?'':'open'}>
              <summary><strong>场景活动</strong><span>${events.length} 项 · 含免费及付费</span></summary>
              <p class="item-desc">${lockedActorId?'只有成功参加后才结算个人钱包。':'付费活动只在成功参加时扣游戏币。'}</p>
              <div class="anonymous-event-grid">${events.map(([id,event])=>{
                const done=state.used.has(JSON.stringify([state.venue,key,id]));
                return `<button type="button" class="btn-subtle anonymous-event" data-scene-encounter-event="${esc(id)}" ${done?'disabled':''}>
                  <strong>${esc(event.label)}</strong><small>${done?'本次已完成':event.cost?'¥'+Number(event.cost).toLocaleString('zh-CN'):'免费'}</small></button>`;
              }).join('')}</div></details>`:''}
          </div>
          <footer class="anonymous-encounter-foot">
            <p class="item-desc" id="anonymousEncounterFeedback" role="status"></p>
            <div class="anonymous-encounter-controls">
              <button type="button" class="btn-subtle" id="anonymousEncounterProfile">人物资料</button>
              ${lockedActorId?'':'<button type="button" class="btn-subtle" id="anonymousEncounterSwitch">切换主角</button>'}
              <button type="button" class="btn-primary" id="anonymousEncounterBack">返回场景</button>
            </div>
          </footer>
        </section>`,'anonymous-encounter-sheet');
      const modal=document.getElementById('anonymousEncounter');
      modal.querySelector('#anonymousEncounterTitle').focus({preventScroll:true});
      const exit=()=>{ui.closeModal();actorButton(id)?.focus({preventScroll:true});};
      modal.querySelector('#anonymousEncounterBack').addEventListener('click',exit);
      modal.querySelector('#anonymousEncounterSwitch')?.addEventListener('click',()=>{ui.closeModal();chooseActor(id);actorButton(id)?.focus({preventScroll:true});});
      modal.querySelector('#anonymousEncounterProfile').addEventListener('click',()=>openProfile(id));
      modal.querySelectorAll('[data-scene-encounter-topic]').forEach(btn=>btn.addEventListener('click',()=>{
        if(topicAction(btn.dataset.sceneEncounterTopic,actor,target))exit();
      }));
      modal.querySelectorAll('[data-scene-encounter-event]').forEach(btn=>btn.addEventListener('click',()=>{
        if(eventActivity(btn.dataset.sceneEncounterEvent,actor,target))exit();
        else modal.querySelector('#anonymousEncounterFeedback').textContent=state.notice||'该活动暂不可选。';
      }));
    }
    stage.addEventListener('click',e=>{
      const button=e.target.closest('[data-anonymous-scene-person]');
      if(button){openEncounter(button.dataset.anonymousScenePerson);return;}
      const cell=e.target.closest('[data-venue-cell]');
      if(cell)moveTo(Number(cell.dataset.venueCell));
    });
    controls.addEventListener('change',e=>{
      if(e.target.id!=='anonymousSceneTarget')return;
      const id=e.target.value;
      state.target=id!==state.actor&&people.some(p=>p.id===id)?id:null;
      state.notice='';render();
      controls.querySelector('#anonymousSceneTarget')?.focus({preventScroll:true});
    });
    function eventActivity(id,a,b){
      const event=activities[id];
      if(!event||!a||!b||window.AnonymousLedger?.registered(eng,a.id,b.id)||state.walking||event.venueGroups&&!event.venueGroups.includes(venueGroup(state.venue)))return;
      const pair=[a.id,b.id],key=friendKey(pair),eventKey=JSON.stringify([state.venue,key,id]);
      if(state.used.has(eventKey))return;
      const price=event.cost;
      const payment=price>0?window.AnonymousLedger.preparePersonalPayment(eng,a,[a,b],price):null;
      if(payment&&!payment.ok){state.notice=payment.msg;render();return;}
      if(price>0&&!payment.personal&&(!Number.isFinite(eng.state.money)||eng.state.money<price)){
        state.notice='资金不足：需要 ¥'+price.toLocaleString('zh-CN')+' 游戏币，未扣款。';render();return;
      }
      if(payment?.personal){
        const eligible=new Set(window.AnonymousLedger.candidates(eng).map(p=>p.id));
        if(lockedActorId!==a.id||!eligible.has(a.id)||!eligible.has(b.id)||window.FamilyLife.related(eng,a.id,b.id)){
          state.notice='当前身份或对话对象不符合活动条件，未扣款。';render();return;
        }
        if(!payment.debit()){state.notice='个人余额不足，未扣款。';render();return;}
      }
      state.used.add(eventKey);
      if(price>0&&!payment.personal){
        eng.state.money-=price;
        eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+price;
        const top=document.getElementById('topMoneyText');
        if(top)top.textContent='¥'+eng.state.money.toLocaleString();
        const shared=document.getElementById('anonymousPersonalBalance');
        if(shared)shared.textContent='¥'+eng.state.money.toLocaleString('zh-CN');
      }
      const prior=state.rapport.get(key)||0,next=Math.min(100,prior+event.gain+(window.RelationshipBackground?.pair(a,b)||0));
      state.rapport.set(key,next);
      const [say,reply]=event.lines[(state.turn++)%event.lines.length];
      state.lines.push({actor:a.name,target:b.name,say,reply});
      if(state.lines.length>4)state.lines.shift();
      if(payment?.personal){
        payment.credit();
        const balance=pane.querySelector('#anonymousPersonalBalance');
        if(balance)balance.textContent='¥'+window.N2.profile(a.id).balance.toLocaleString('zh-CN');
      }
      if(price>0)eng.saveGame();
      state.notice=`「${event.label}」完成${price?' · '+(payment.personal?payment.summary:'扣除 ¥'+price.toLocaleString('zh-CN')):''} · 本次匿名好感 +${next-prior}。`;
      render();return true;
    }
    function topicAction(id,a,b){
      if(!a||!b||state.walking||window.AnonymousLedger?.registered(eng,a.id,b.id)||!Object.hasOwn(topics,id))return false;
      const key=friendKey([a.id,b.id]);
      const lines=id==='place'?get(state.venue).talk:topics[id].lines;
      const [say,reply]=lines[(state.turn++)%lines.length];
      const prior=state.rapport.get(key)||0,next=Math.min(100,prior+gains[id]+(window.RelationshipBackground?.pair(a,b)||0));
      state.rapport.set(key,next);
      state.notice=next>prior?'本次匿名好感 +'+(next-prior)+'。':'本次匿名好感已达 100。';
      state.lines.push({actor:a.name,target:b.name,say,reply});
      if(state.lines.length>4)state.lines.shift();
      render();
      return true;
    }
    controls.addEventListener('click',e=>{
      const btn=e.target.closest('[data-anonymous-scene-action]');
      const event=e.target.closest('[data-anonymous-venue-event]');
      if(event){
        eventActivity(event.dataset.anonymousVenueEvent,people.find(p=>p.id===state.actor),people.find(p=>p.id===state.target));return;
      }
      if(!btn||state.walking)return;
      const id=btn.dataset.anonymousSceneAction;
      const a=people.find(p=>p.id===state.actor),b=people.find(p=>p.id===state.target);
      if(!a)return;
      if(id==='profile'||id==='lead-profile'){openProfile(id==='profile'&&b?b.id:a.id);return;}
      if(!b)return;
      if(id==='swap'){chooseActor(b.id);return;}
      const pair=[a.id,b.id],key=friendKey(pair);
      if(id==='friend'){
        const result=inviteFriend(eng,pair);
        state.notice=result.msg;
        if(result.ok){ui.renderManage();return;}
        render();
        return;
      }
      if(topicAction(id,a,b))controls.querySelector(`[data-anonymous-scene-action="${id}"]`)?.focus({preventScroll:true});
    });
    return {refresh(list){
      people=list.filter(Boolean);
      const group=JSON.stringify(people.map(p=>p.id));
      if(group!==state.group){state.group=group;resetDialogue();}
      if(lockedActorId&&people.some(p=>p.id===lockedActorId)&&state.actor!==lockedActorId){
        state.actor=lockedActorId;
        state.target=people.find(p=>p.id!==lockedActorId)?.id||null;
      }
      render();
    },chooseActor,selectedVenue:()=>state.venue,chosenTarget:()=>state.target||null};
  }
  window.AnonymousVenues={get,defaultVenue,markup,bind,listedFriends,reconcileFriends,pendingFriendAction,pendingFriendUpdate,friendThreshold,completedFriendCandidates,inviteFriend};
})();
