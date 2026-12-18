'use strict';

(function(){
  // Each tile plan has five walkable standing points, numbered in participant order.
  const venues={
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
  function listedFriends(eng) {
    if(!friendRows(eng).length)return [];
    const roster=window.FamilyLife.roster(eng);
    return friendRows(eng).flatMap(row=>{
      if(!Array.isArray(row?.ids)||row.ids.length!==2)return [];
      const people=row.ids.map(id=>roster.get(id)?.[0]);
      return people.every(p=>p&&!p.deceased&&!p.dead)?[{ids:row.ids,key:friendKey(row.ids),people}]:[];
    });
  }
  function standardEligible(eng,ids){
    const people=ids.map(id=>eng.state.members.find(p=>p.id===id&&p.status==='single'&&p.age>=18&&!p.deceased&&!p.dead));
    if(people.some(p=>!p))return false;
    if(ids.some(id=>window.HouseholdRelations.deskCases(eng).some(c=>c.row.person.id===id)))return false;
    if((eng.state.marriages||[]).some(m=>!eng.isMarriageArchived(m)&&[m.male?.id,m.female?.id].some(id=>ids.includes(id)))||
      [...(eng.state.dating||[]),...(eng.state.friends||[])].some(r=>[r.male?.id,r.female?.id].some(id=>ids.includes(id))))return false;
    if(window.FamilyLife.related(eng,...ids))return false;
    const same=people[0].gender===people[1].gender;
    return people.every(p=>(p.orientation==='same_sex')===same);
  }
  function standardFriend(eng,ids){
    const a=eng.state.members.find(p=>p.id===ids[0]),b=eng.state.members.find(p=>p.id===ids[1]);
    return a.gender==='F'&&b.gender==='M'?eng.addFriendPair(b.id,a.id):eng.addFriendPair(a.id,b.id);
  }
  function isExistingFriend(eng,ids){
    const key=friendKey(ids);
    return friendRows(eng).some(r=>r?.ids&&friendKey(r.ids)===key)||
      (eng.state.friends||[]).some(r=>r.male?.id&&r.female?.id&&friendKey([r.male.id,r.female.id])===key);
  }
  function inviteFriend(eng,ids){
    const fail=msg=>({ok:false,msg});
    if(ids.length!==2||new Set(ids).size!==2)return fail('请选择两位不同人物。');
    const roster=window.FamilyLife.roster(eng);
    const people=ids.map(id=>roster.get(id)?.[0]);
    if(people.some(p=>!p||p.age<18||p.deceased||p.dead))return fail('有参与者已无法建立朋友关系。');
    if(isExistingFriend(eng,ids))return fail('两人已经是朋友。');
    const target=people[1];
    if(roster.get(target.id).some(p=>p.anonymousFriendPreference===false))
      return fail(`${target.name}暂不愿意登记朋友关系。`);
    if(standardEligible(eng,ids)){
      const r=standardFriend(eng,ids);
      if(r.ok)return {ok:true,msg:`${target.name}接受了朋友邀请。已加入「经营与活动 → 朋友」。`};
      return r;
    }
    eng.state.platonicFriends=[...friendRows(eng),{ids:[...ids].sort()}];
    eng.saveGame();
    return {ok:true,msg:`${target.name}接受了朋友邀请。已登记纯友谊，不改现有关系。`};
  }
  function promotePlatonic(eng,key){
    const row=listedFriends(eng).find(r=>r.key===key);
    if(!row||!standardEligible(eng,row.ids))
      return {ok:false,msg:'现阶段只能保持纯友谊；双方须单身且符合交往条件，才可转入可发展列表。'};
    const old=friendRows(eng);
    eng.state.platonicFriends=old.filter(r=>!r?.ids||friendKey(r.ids)!==key);
    const r=standardFriend(eng,row.ids);
    if(!r.ok)eng.state.platonicFriends=old;
    return r;
  }
  const gains={greeting:20,place:24,story:25,boundaries:31};
  const get=id=>Object.hasOwn(venues,id)?venues[id]:null;
  const current=eng=>{
    if(!drafts.has(eng.state))drafts.set(eng.state,{venue:defaultVenue,actor:null,target:null,group:'',lines:[],turn:0,rapport:new Map(),notice:''});
    return drafts.get(eng.state);
  };
  function markup(ui,eng) {
    const chosen=current(eng).venue;
    return `<details class="county-plan anonymous-venue-section" open>
      <summary>场景与人物对话</summary>
      <label class="anonymous-venue-picker">选择场地
        <select id="anonymousVenueSelect">${Object.entries(venues).map(([id,v])=>
          `<option value="${id}"${chosen===id?' selected':''}>${ui.escapeAttr(v.name)}</option>`).join('')}</select>
      </label>
      <p class="item-desc" id="anonymousVenueDescription"></p>
      <div class="anonymous-venue-map" id="anonymousVenueMap" role="group" aria-label="人物站位"></div>
      <p class="item-desc">点一个小人扮演该角色，再点另一位作为对话对象。也可单独打开资料。</p>
      <div id="anonymousVenueControls"></div>
      <p class="item-desc" id="anonymousVenueNotice" role="status"></p>
      <ol class="anonymous-venue-dialogue" id="anonymousVenueDialogue" aria-live="polite" aria-label="场景对话"></ol>
    </details>`;
  }
  function bind(ui,pane,eng,openProfile) {
    const state=current(eng);
    const picker=pane.querySelector('#anonymousVenueSelect');
    const stage=pane.querySelector('#anonymousVenueMap');
    const desc=pane.querySelector('#anonymousVenueDescription');
    const controls=pane.querySelector('#anonymousVenueControls');
    const log=pane.querySelector('#anonymousVenueDialogue');
    const notice=pane.querySelector('#anonymousVenueNotice');
    if(!picker)return null;
    const esc=x=>ui.escapeAttr(String(x));
    let people=[];
    function resetDialogue(){state.lines=[];state.turn=0;state.actor=null;state.target=null;state.rapport.clear();state.notice='';}
    function drawActors(){
      for(const canvas of stage.querySelectorAll('canvas')){
        const who=people.find(p=>p.id===canvas.parentElement.dataset.anonymousScenePerson);
        if(!who)continue;
        const spec=window.PortraitEngine.getPixelSpriteSpec(who);
        window.PixelWorld.prototype.drawHD2DHumanSprite.call({bctx:canvas.getContext('2d'),tick:0},17,54,spec,false,0,false,false);
      }
    }
    function render(){
      const venue=get(state.venue);
      desc.textContent=venue.description;
      stage.dataset.venue=state.venue;
      stage.innerHTML=venue.tiles.flatMap(row=>[...row]).map((tile,i)=>{
        const index=Number(tile)-1,p=Number.isInteger(index)&&index>=0?people[index]:null;
        const active=p?.id===state.actor?' is-actor':p?.id===state.target?' is-target':'';
        return `<div class="anonymous-venue-tile tile-${Number.isInteger(index)&&index>=0?'s':tile}" aria-hidden="true"></div>`+
          (p?`<button type="button" class="anonymous-venue-actor${active}" style="--cx:${(i%10+.5)*10}%;--cy:${(Math.floor(i/10)+.94)*100/6}%"
            data-anonymous-scene-person="${esc(p.id)}" aria-label="${esc('选择 '+p.name)}" title="${esc(p.name)}">
            <canvas width="34" height="59" aria-hidden="true"></canvas><span aria-hidden="true">${index+1}</span></button>`:'');
      }).join('');
      drawActors();
      const actor=people.find(p=>p.id===state.actor),target=people.find(p=>p.id===state.target);
      const pair=actor&&target?[actor.id,target.id]:null;
      const score=pair?(state.rapport.get(friendKey(pair))||0):0;
      const isFriend=pair&&isExistingFriend(eng,pair);
      notice.textContent=state.notice;
      controls.innerHTML=actor?`<p class="item-desc" id="anonymousVenueIdentity">当前扮演：${esc(actor.name)}${target?' · 对话对象：'+esc(target.name):' · 还未选对话对象'}</p>
        ${pair?`<div id="anonymousVenueRapport"><label>本次匿名好感：<strong>${score}/100</strong><progress value="${score}" max="100"></progress></label></div>`:''}
        <div class="anonymous-venue-actions">
          <button type="button" class="btn-subtle" data-anonymous-scene-action="profile">查看当前人物资料</button>
          ${target?'<button type="button" class="btn-subtle" data-anonymous-scene-action="swap">改为扮演对方</button>':''}
          ${target?Object.entries(topics).map(([id,t])=>`<button type="button" class="btn-subtle" data-anonymous-scene-action="${id}">${esc(t.label)}</button>`).join(''):''}
          ${pair?isFriend?'<span class="item-desc">已是朋友</span>':`<button type="button" class="btn-subtle" data-anonymous-scene-action="friend" ${score<100?'disabled':''}>邀请成为朋友${score<100?'（好感需 100）':''}</button>`:''}
        </div>`:'<p class="item-desc">尚未选择扮演的人物。</p>';
      log.innerHTML=state.lines.map(r=>`<li><p><strong>${esc(r.actor)}：</strong>${esc(r.say)}</p><p><strong>${esc(r.target)}：</strong>${esc(r.reply)}</p></li>`).join('');
    }
    picker.addEventListener('change',()=>{
      if(!get(picker.value))return;
      state.venue=picker.value;
      state.lines=[];state.turn=0;
      render();
    });
    stage.addEventListener('click',e=>{
      const button=e.target.closest('[data-anonymous-scene-person]');
      if(!button)return;
      const id=button.dataset.anonymousScenePerson;
      if(!people.some(p=>p.id===id))return;
      if(!state.actor)state.actor=id;
      else if(id!==state.actor)state.target=id;
      else state.target=null;
      state.notice='';
      render();
      [...stage.querySelectorAll('button')].find(p=>p.dataset.anonymousScenePerson===id)?.focus({preventScroll:true});
    });
    controls.addEventListener('click',e=>{
      const btn=e.target.closest('[data-anonymous-scene-action]');
      if(!btn)return;
      const id=btn.dataset.anonymousSceneAction;
      const a=people.find(p=>p.id===state.actor),b=people.find(p=>p.id===state.target);
      if(!a)return;
      if(id==='profile'){openProfile(a.id);return;}
      if(!b)return;
      if(id==='swap'){[state.actor,state.target]=[state.target,state.actor];render();return;}
      const pair=[a.id,b.id],key=friendKey(pair);
      if(id==='friend'){
        if((state.rapport.get(key)||0)<100)return;
        const result=inviteFriend(eng,pair);
        state.notice=result.msg;
        if(result.ok){ui.renderManage();return;}
        render();
        return;
      }
      if(!Object.hasOwn(topics,id))return;
      const lines=id==='place'?get(state.venue).talk:topics[id].lines;
      const offset=state.turn++;
      const [say,reply]=lines[offset%lines.length];
      const prior=state.rapport.get(key)||0;
      const next=Math.min(100,prior+gains[id]);
      state.rapport.set(key,next);
      state.notice=next>prior?'本次匿名好感 +'+(next-prior)+'。':'本次匿名好感已达 100。';
      state.lines.push({actor:a.name,target:b.name,say,reply});
      if(state.lines.length>4)state.lines.shift();
      render();
      controls.querySelector(`[data-anonymous-scene-action="${id}"]`)?.focus({preventScroll:true});
    });
    return {refresh(list){
      people=list.filter(Boolean);
      const group=JSON.stringify(people.map(p=>p.id));
      if(group!==state.group){state.group=group;resetDialogue();}
      render();
    },selectedVenue:()=>state.venue};
  }
  window.AnonymousVenues={get,defaultVenue,markup,bind,listedFriends,standardEligible,promotePlatonic};
})();
