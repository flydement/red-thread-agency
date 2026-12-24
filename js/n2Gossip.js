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
  const hostLines=Object.freeze({
    shop:'红豆今天又守着信封呢。想找点事做，我给你说说。',
    market:'秤和菜篮都备好了。先挑个玩法，再喊上你想约的人。',
    park:'榕树下今天留了空位。想学舞步，还是另约一场？',
    milktea:'新配方刚冰好。试一杯也行，等收店了再约也行。',
    teachers:'旧书角的新卡片到了。来挑一张，或者留个回约。',
    industrial:'等最后一班厂车走，就有空了。今天的活动在这儿。',
    station:'车站不只送别。有人在等车，也有人想再见一面。',
    mahjong:'棋都摆齐了。先下一盘，散桌以后想去哪里再商量。',
    teahouse:'醒木刚放下。想续一段故事，还是另外留一桌？',
    nightmarket:'来早了就挑小吃，来晚了还能赶上最后一曲。',
    nightclub:'点什么曲你说了算。散场另有安排，得大家都点头。',
    ktv:'包间的歌单在这儿。先唱哪首，你们自己挑。',
    morning_alley:'锅才开呢。甜的咸的都尝尝，想留位也能说一声。',
    creative_park:'油墨还没干，试试这张版。想另约，同样从这儿登记。',
    river_jog:'桥边灯都亮了。想跑一圈还是散步，我给你说说路线。',
    old_town_lane:'老门环还在，别走错巷。要约谁，先在这里商量。',
    office_plaza:'午休还有一点时间。线索卡够玩一轮，其他安排也能先看看。',
    bistro_alley:'先尝杯没酒精的特调。要留桌，也别忘了问同行的人。',
    police_compound:'院里有个寻线索的小活动；晚些要约的话，去院外更合适。',
    dock_billiards:'球杆都擦过了。想试一杆花式，还是约散桌后的时间？',
    intl_district:'明信片就在架上，想听谁讲家乡话，可以从这里约。',
    film_studio:'字幕马上滚完。愿意的话，先给这段片子配一句台词。'
  });
  function streetGuide(ui,sc,npc){
    const m=window.M3StreetPlay,esc=ui.escapeAttr;
    if(!m||!Object.hasOwn(m.venues,sc.id))return '';
    const craft=window.M3StreetCraft?.nav[sc.id],venue=window.M3VenueInvites?.venues[sc.id];
    const story=window.M3StreetStories?.cards[sc.id],market=window.M3StreetMarket?.cards[sc.id];
    const extras=[
      sc.id==='nightclub'&&window.M389Nightclub&&['m389ClubOpen','夜店小酌 · 散场再约'],
      sc.id==='nightmarket'&&window.M3NeonMeet&&['m332NightOpen','霓虹舞邀 · 互选再见'],
      sc.id==='teahouse'&&state().period!==2&&window.M3TeaTable&&['m333TeaOpen','拼桌茶话'],
      sc.id==='teahouse'&&window.M3TeaEvenings&&['m334TeaEveningsOpen','晚间预约']
    ].filter(Boolean);
    const extraButton=([id,label])=>`<button type="button" class="btn-subtle" id="${id}"><strong>${label}</strong></button>`;
    return `<section id="m350HostActivities" class="county-plan" aria-labelledby="m350HostTitle">
      <h3 id="m350HostTitle">问${esc(npc.name)} · 本地活动</h3>
      <p class="item-desc">${esc(hostLines[sc.id])}</p>
      <div class="m350-host-menu">
        ${market?`<button type="button" class="btn-subtle m355-host-feature" id="m384StreetMarketOpen"><strong>${esc(market[0])}</strong><small>${esc(market[1])}</small></button>`:''}
        ${craft?`<button type="button" class="btn-subtle m355-host-feature" id="m353CraftOpen"><strong>${esc(craft.title)}</strong><small>场景小游戏</small></button>`:''}
        ${venue?`<button type="button" class="btn-subtle m355-host-feature" id="m354VenueOpen"><strong>${esc(venue[0])} · 互选再见</strong><small>双方互选后预约</small></button>`:''}
        ${[['social','普通活动'],['duo','两人私密邀约'],['group','多人夜场']].map(([kind,label])=>`
          <button type="button" class="btn-subtle" data-m350-host="${kind}"><strong>${label}</strong><small>${esc(m.title(sc.id,kind))}</small></button>`).join('')}
        ${story?`<button type="button" class="btn-subtle" id="m351StoryOpen"><strong>${esc(story[0])}</strong><small>街坊故事 · ${esc(window.M3StreetStories.status(N().actor().id,sc.id))}</small></button>`:''}
        ${extras.map(extraButton).join('')}
      </div>
      <p class="item-desc">邀约和确认都在活动页，不用切换人物。</p>
    </section>`;
  }
  function open(ui,npcId,feedback='',clue=null,result={}){
    const actor=N().actor(),npc=source(npcId),esc=ui.escapeAttr;
    if(!actor||!npc)return;
    const known=N().people().filter(p=>p.id!==actor.id&&N().known(p.id));
    const town=window.N2Town,sc=scene(),host=town.host(sc),story=town.stories[sc.id],row=town.read(sc.id);
    const isHost=npc.id===host.id,day=state().day;
    const oldTown=isHost&&sc.id==='old_town_lane'&&npc.id==='npc_shen_antique'&&window.M3205OldTownStage?.available();
    const oldTownOpen=oldTown&&window.M3205OldTownStage.unlocked();
    const heritage=!oldTown&&isHost&&sc.id==='old_town_lane'&&npc.id==='npc_shen_antique'&&actor.age>=18&&window.M3213HeritageTheatre;
    const showStage=isHost&&window.M394Theatre&&actor.age>=18&&window.M3Experience?.enabled(window.GameEngine);
    const stageEntry=showStage?(sc.id==='shop'&&npc.id==='n2-matchmaker'?['m3153Backroom','后门表演']:
      sc.id==='market'&&npc.id==='npc_chen'?['m3162MarketStage','菜市口奇观']:
      sc.id==='industrial'&&window.M3169IndustryStage?['m3169IndustryStage','农民工福利']:
      sc.id==='park'?['m3189ParkTheatreHost','健康的身体 · 公园小剧场']:
      sc.id==='nightclub'&&state().period===2?['m394TheatreHost','夜店剧场小表演']:null):null;
    // 没有固定剧场的街景，用街头小剧场补上同样的「只观看 / 申请登台」。
    const streetShow=isHost&&!stageEntry&&window.A5StreetShow?.has(sc.id)&&window.A5AdultDesk?.ageOk(actor)&&window.HouseholdRelations?.adults(window.GameEngine);
    const king=N().conversationKing?.(actor)===true;
    const reception=!isHost&&npc.id==='npc_xiaomei'&&king;
    const receptionFavor=()=>Math.min(100,Math.max(0,Math.floor(Number(N().profile(actor.id).receptionFavor144)||0)));
    const gain=isHost?town.chatGain(row,actor):reception?Math.min(10,100-receptionFavor()):0;
    const person=ui.world.entities.find(r=>r.id===npcId)?.char||(npc.id==='n2-matchmaker'?N().matchmaker():sc.id==='shop'
      ?{...npc,portraitRole:'staff_rec',gender:'F',age:24}
      :{...npc,...sc.keyNpc?.appearance});
    const gift=host.giftCost,sourceWallet=N().walletMode();
    const greeting=isHost?(row.helped===day?'今天帮了我大忙！歇一会儿，想听点什么？':story.line):'你好呀，喝杯茶吧。红娘在里头，街上的新鲜事也可以问我。';
    ui.openModal(`<section id="n2GossipVisit"${isHost?' class="m355-host-dialogue"':''}>
      ${window.N2Talk.stage(ui,person,{title:npc.name,meta:isHost?host.role+(oldTown?' · '+sc.keyNpc.appearance.age+' 岁':''):'事务所前台',value:isHost?row.favor||0:reception?receptionFavor():undefined,
        label:'好感',line:result.line||greeting,ask:result.ask,closeId:'n2GossipClose'})}
      <div class="n2-dialogue-controls">
      <p class="n2-feedback" id="n2GossipFeedback" role="status">${esc(feedback)}</p>
      ${isHost?`
        ${heritage?`<div class="county-choices m3156-stage-entry"><button type="button" class="btn-jade" id="m3213HeritageHost">古城故事汇</button></div>`:''}
        ${oldTown?`<div class="county-choices m3156-stage-entry"><button type="button" class="btn-jade" id="m3205OldTownHost">${oldTownOpen?'古城故事汇':'和沈老私下聊聊 · 解锁古城故事汇'}</button></div>`:''}
        ${stageEntry?(window.A5AdultDesk?.ageOk(actor)?`<div class="county-choices m3156-stage-entry"><button type="button" class="btn-jade" id="${stageEntry[0]}Watch">只观看 · ${stageEntry[1]}</button><button type="button" class="btn-subtle" id="${stageEntry[0]}Perform">申请登台 · ${stageEntry[1]}</button></div>`:`<div class="county-choices m3156-stage-entry"><button type="button" class="btn-jade" id="${stageEntry[0]}">${stageEntry[1]}</button></div>`):''}
        ${streetShow?`<div class="county-choices m3156-stage-entry"><button type="button" class="btn-jade" id="a5ShowWatch">只观看 · ${esc(window.A5StreetShow.label(sc.id))}</button><button type="button" class="btn-subtle" id="a5ShowPerform">申请登台 · ${esc(window.A5StreetShow.label(sc.id))}</button></div>`:''}
        ${isHost&&window.A5AdultDesk?.ageOk(actor)&&window.A5PlayRounds?.visible?.()?`<div class="county-choices"><button type="button" class="btn-subtle" id="a5VenueRound">${window.A5PlayRounds.openRound?.()?'继续未结束的回合':'本场所回合 · 满 18 岁'}</button></div>`:''}
        ${streetGuide(ui,sc,npc)}
        ${row.helped===day?`<p class="n2-earned">今日已帮忙 · ${story.stamp}</p>`:
          `<div class="n2-replies"><h3>搭把手 · 收集「${story.stamp}」</h3>
          ${story.help.map(([label],i)=>`<button type="button" class="n2-choice" data-n2-local="help" data-n2-option="${i}">${esc(label)}</button>`).join('')}</div>`}
        <div class="county-choices m355-host-local">
        <button class="btn-subtle" type="button" data-n2-local="chat">闲聊${gain?' · 好感 +'+gain:(row.favor||0)>=100?' · 好感已满':''}</button>
        <button class="btn-subtle" type="button" data-n2-local="gift" ${row.gifted===day||row.favor>=100?'disabled':''}>${row.gifted===day?'今天已送礼':'送'+esc(host.giftName)+' · ¥'+gift}</button>
        <button class="btn-jade" type="button" data-n2-local="introduce" ${(row.favor||0)<25?'disabled':''}>引见新朋友${(row.favor||0)<25?' · 好感 25':''}</button>
        </div><p class="item-desc">送礼使用${N().walletLabel()}，余额 ¥${N().balance().toLocaleString()}。帮忙和闲聊都免费。</p>
        ${result.peer?`<button type="button" id="n2MeetPeer" class="btn-primary">和${esc(result.peer.name)}打招呼</button>`:''}`:
        `<div class="county-choices"><button type="button" id="n2FrontDesk" class="btn-subtle">去找红娘</button>
        ${reception?`<button type="button" id="m3144ReceptionChat" class="btn-subtle">闲聊 · ${gain?'好感 +'+gain:'好感已满'}</button>`:''}</div>`}
      ${king&&(isHost||reception)?'<p class="item-desc">交流王者：普通闲聊可以反复提升好感，上限 100。</p>':''}
      <h3>街坊闲聊</h3>
      <p class="item-desc">${esc(npc.street)}。NPC 只转述公开线索或未经证实的闲谈，不会确定秘密亲子身份或报出私密次数。</p>
      ${!enabled()?'<p class="item-desc">如要打听家庭传闻，请先切回红娘，在「县城来信」开启成人关系与家庭剧情。</p>':
        known.length?`<div class="m3113-gossip-fields"><label class="n2-label">打听已认识的人 <select id="n2GossipTarget">${known.map(p=>`<option value="${esc(p.id)}" ${p.id===clue?.subjectId?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
        <label class="n2-label">话题 <select id="n2GossipTopic">${Object.entries(topics).map(([id,label])=>`<option value="${id}" ${id===clue?.topic?'selected':''}>${label}</option>`).join('')}</select></label>
        <button type="button" class="btn-primary" id="n2GossipAsk">聊聊八卦（免费）</button></div>`:'<p>先认识一位会员，再来问相关消息。</p>'}
      ${clue?renderClue(ui,clue,true):''}
      <div class="county-choices"><button type="button" class="btn-subtle" id="n2GossipNotes">我的传闻手账</button>
      <button type="button" class="btn-subtle" id="n2GossipBook">街区印章</button></div></div></section>`,'n2-dialogue-sheet');
    const pane=document.getElementById('n2GossipVisit');
    window.N2Talk.mount(ui,pane);
    const active=()=>N().actor()?.id===actor.id&&scene()===sc&&pane.isConnected;
    pane.querySelectorAll('[data-m350-host]').forEach(b=>b.addEventListener('click',()=>{
      if(!active())return;
      window.M3StreetPlay.openFromHost(ui,b.dataset.m350Host,kind=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,feedback,clue,result);
        document.querySelector('#n2GossipVisit [data-m350-host="'+kind+'"]')?.focus();
      });
    }));
    pane.querySelector('#m384StreetMarketOpen')?.addEventListener('click',()=>{
      if(!active())return;
      window.M3StreetMarket.open(ui,()=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,feedback,clue,result);
        document.querySelector('#m384StreetMarketOpen')?.focus();
      });
    });
    pane.querySelector('#m354VenueOpen')?.addEventListener('click',()=>{
      if(!active())return;
      window.M3VenueInvites.open(ui,()=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,feedback,clue,result);
        document.querySelector('#m354VenueOpen')?.focus();
      });
    });
    pane.querySelector('#m353CraftOpen')?.addEventListener('click',()=>{
      if(!active())return;
      window.M3StreetCraft.open(ui,()=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,feedback,clue,result);
        document.querySelector('#m353CraftOpen')?.focus();
      });
    });
    pane.querySelector('#m351StoryOpen')?.addEventListener('click',()=>{
      if(!active())return;
      window.M3StreetStories.open(ui,()=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,feedback,clue,result);
        document.querySelector('#m351StoryOpen')?.focus();
      });
    });
    pane.querySelectorAll('[data-n2-local]').forEach(b=>b.onclick=()=>{
      if(!active())return;
      const out=town.interact(npcId,b.dataset.n2Local,Number(b.dataset.n2Option),{source:sourceWallet});
      if(out.ok){
        out.ask=b.textContent.split(' · ')[0];
        window.AudioSys.play(out.peer?'bell':'tea');
        ui.world.rebuildEntities();ui.renderAll();
      }
      open(ui,npcId,out.msg,null,out);
    });
    pane.querySelector('#m3213HeritageHost')?.addEventListener('click',()=>{
      if(!active())return;
      window.M3213HeritageTheatre.open(ui,()=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,feedback,clue,result);
      });
    });
    pane.querySelector('#m3205OldTownHost')?.addEventListener('click',()=>{
      if(!active()||state().day!==day)return;
      window.M3205OldTownStage.open(ui,msg=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,msg||feedback,clue,result);
      });
    });
    const openStage=(mode='')=>{
      if(!active())return;
      const offset=document.getElementById('modalSheet')?.scrollTop||0;
      const reopen=()=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,feedback,clue,result);
        document.getElementById('modalSheet').scrollTop=offset;
        document.getElementById(stageEntry[0])?.focus({preventScroll:true});
      };
      if(stageEntry[0]==='m3153Backroom')window.M394Theatre.open(ui,reopen,mode,null,'backroom');
      else if(stageEntry[0]==='m3162MarketStage')window.M394Theatre.open(ui,reopen,mode,null,'market');
      else if(stageEntry[0]==='m3189ParkTheatreHost')window.M394Theatre.open(ui,reopen,mode,null,'park');
      else if(stageEntry[0]==='m3169IndustryStage')window.M3169IndustryStage.open(ui,reopen);
      else window.M394Theatre.open(ui,reopen,mode);
    };
    if(stageEntry){
      pane.querySelector('#'+stageEntry[0])?.addEventListener('click',()=>openStage());
      pane.querySelector('#'+stageEntry[0]+'Watch')?.addEventListener('click',()=>openStage('watch'));
      pane.querySelector('#'+stageEntry[0]+'Perform')?.addEventListener('click',()=>openStage('perform'));
    }
    for(const [id,mode] of [['a5ShowWatch','watch'],['a5ShowPerform','perform']])pane.querySelector('#'+id)?.addEventListener('click',()=>{
      if(!active())return;
      window.A5StreetShow.openHost(sc.id,mode,()=>{
        if(N().actor()?.id!==actor.id||scene()!==sc)return ui.closeModal();
        open(ui,npcId,feedback,clue,result);
        document.getElementById(id)?.focus();
      });
    });
    pane.querySelector('#a5VenueRound')?.addEventListener('click',()=>{
      if(!active())return;
      const kind=sc.id==='teahouse'?'teahouse':sc.id==='nightmarket'?'nightmarket':sc.id==='park'?'park':sc.id==='nightclub'?'club':sc.id==='bath'?'bath':sc.id==='hotel'?'hotel':sc.id==='gallery'?'gallery':sc.id==='market'?'market':sc.id==='shop'?'shop':sc.id==='industrial'?'industrial':sc.id==='station'?'station':sc.id==='milktea'?'milktea':sc.id==='teachers'?'teachers':sc.id==='mahjong'?'mahjong':sc.id==='dock_billiards'?'dock':sc.id==='old_town_lane'?'oldtown':'park';
      window.A5PlayRounds?.openVenue?.(kind);
    });
    pane.querySelector('#m389ClubOpen')?.addEventListener('click',()=>{if(active())window.M389Nightclub.open(ui,()=>open(ui,npcId));});
    pane.querySelector('#m332NightOpen')?.addEventListener('click',()=>{if(active())window.M3NeonMeet.open(ui,'',()=>open(ui,npcId));});
    pane.querySelector('#m333TeaOpen')?.addEventListener('click',()=>{if(active())window.M3TeaTable.open(ui,'',()=>open(ui,npcId));});
    pane.querySelector('#m334TeaEveningsOpen')?.addEventListener('click',()=>{if(active())window.M3TeaEvenings.open(ui,'',()=>open(ui,npcId));});
    pane.querySelector('#n2MeetPeer')?.addEventListener('click',()=>{if(active())N().contact(ui,result.peer);});
    pane.querySelector('#m3144ReceptionChat')?.addEventListener('click',()=>{
      if(!active()||!source(npcId)||!N().conversationKing?.(actor))return;
      const bump=Math.min(10,100-receptionFavor());
      if(bump){
        N().profile(actor.id).receptionFavor144=receptionFavor()+bump;
        N().save();
      }
      open(ui,npcId,bump?'好感 +'+bump:'好感已满。',null,{line:'又见面啦。进来坐会儿，茶还是热的。',ask:'闲聊'});
      document.getElementById('m3144ReceptionChat')?.focus({preventScroll:true});
    });
    pane.querySelector('#n2FrontDesk')?.addEventListener('click',()=>{if(active())open(ui,host.id);});
    pane.querySelector('#n2GossipBook').onclick=()=>active()&&town.notebook(ui);
    pane.querySelector('#n2GossipAsk')?.addEventListener('click',()=>{
      if(N().actor()?.id!==actor.id)return ui.closeModal();
      const r=hear(npc.id,pane.querySelector('#n2GossipTarget').value,pane.querySelector('#n2GossipTopic').value);
      open(ui,npc.id,r.msg,r.row);
      document.querySelector('.n2-gossip-clue')?.scrollIntoView({block:'nearest'});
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
