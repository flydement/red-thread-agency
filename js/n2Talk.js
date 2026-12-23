'use strict';
// Shared scenery and a resident's first-person dialogue. No consultation secrets are read here.
(()=>{
  const N=()=>window.N2, E=()=>window.GameEngine, town=()=>window.N2Town;
  const config=()=>window.GAME_CONFIG;
  const fail=msg=>({ok:false,msg});
  const live=id=>N().lookup(id)||town().nearby().find(c=>c.id===id);
  const style=p=>config().STYLE_TAGS.find(s=>s.id===p.styleTag)?.name||'随和';
  const periods=['上午','午后','夜晚'];
  const scope=()=>E().state;
  const same=(a,root)=>N().actor()?.id===a.id&&root.isConnected;
  const talkable=(a,b)=>a&&b&&a.id!==b.id&&a.n2TalkPreference!==false&&b.n2TalkPreference!==false;
  const log=()=>scope().n2?.profiles?.['p:'+N().selectedId()]?.dialogue||[];
  const recent=id=>Array.isArray(log())?log().filter(row=>row?.peer===id).slice(0,10):[];
  const last=id=>recent(id)[0];
  const weatherReply={
    sunny:'日头这么好，连晾在窗外的被子都晒得蓬松了。',
    rainy:'屋檐的水滴了一路。还好出门带了伞。',
    hot:'刚才路过冰室，光听见冰块叮当响就觉得凉快。',
    breezy:'江风把树叶吹得沙沙响，我差点坐过站。',
    snowy:'天冷的时候，一双手抱着热茶杯，心也跟着暖了。'
  };
  function voice(p){
    if(['romantic','gentle','insecure'].includes(p.mainTrait))return 'warm';
    if(['fiery','generous','narcissist','flirtatious'].includes(p.mainTrait))return 'lively';
    if(['independent','ambitious','guarded','realistic'].includes(p.mainTrait))return 'quiet';
    return 'steady';
  }
  // A topic ends with a choice. The response depends on the other person's temperament.
  const tones={warm:'体贴',lively:'活泼',quiet:'安静',steady:'务实'};
  const topics={
    daily:{label:'聊聊近况',min:0,scenes:[
      {ask:'今天过得怎么样？',say:'刚忙完，难得有一会儿空。你平常怎么给自己放个假？',
        choices:[['去最热闹的摊子吃点东西','lively','好呀，我知道哪家摊主记得每个人爱吃几分辣。','下班路上有碗热的，确实舒坦。'],['找个能听见江水的地方','quiet','我也喜欢。桥墩下有条小路，只听得见风和水。','听你这么一说，脚步都慢下来了。']]},
      {ask:'最近有没有碰上开心的事？',say:'常坐的那班公交，司机居然记得我要在哪站下。临江有时真小。',
        choices:[['好像有人特意在等你','warm','对，就是这种感觉。有人记得自己，心里很踏实。','听你这么解释，还真挺暖和的。'],['记得下回跟师傅道声早','steady','已经约好了，明天给他捎个热烧饼。','好，下次遇上我就试试。']]},
      {ask:'回家的路上，你最喜欢哪一段？',say:'过桥那段。偶尔能看到满载着橘子的小船，远远看像一片灯。',
        choices:[['想拍张照留住这个瞬间','warm','下次碰上我喊你。天快黑的时候最好看。','我总是看得入迷，忘了拍照。'],['我想知道船开去哪儿','lively','沿江一直开，开到有晚市的渡口。等哪天去瞧瞧？','我猜是码头，那里每天都有人来收货。']]}
    ]},
    leisure:{label:'周末怎么过',min:0,scenes:[
      {ask:'多出半天时间，你会去哪儿？',say:'上周路过旧书铺，店主给每本书夹了张纸条，写着上一位读者的留言。',
        choices:[['留一句只有读完才懂的话','quiet','懂了，像把小小的暗号传给下一个人。','我也去找找，看能不能猜中。'],['写下附近最好吃的面馆','steady','这个好，书看完了正好肚子饿。','哈哈，这下我想知道是哪家面馆了。']]},
      {ask:'周末想出去走走吗？',say:'听说公园有场小演出，凳子得自己带。你会坐哪儿？',
        choices:[['坐前排，跟着鼓点打拍子','lively','第一排算我一个，掌声可不能少了。','前排看得清，我还真没坐过。'],['树荫下，听得清就好','quiet','跟我想的一样，我知道一棵大榕树，底下凉快。','听一半想走走也方便。']]}
    ]},
    hometown:{label:'聊聊临江',min:0,scenes:[
      {ask:'有朋友头一回来临江，你会带他去哪儿？',say:'我会先带他过桥，从桥上看两岸的店一盏盏把灯打开。',
        choices:[['再买两份糖炒栗子，边走边吃','lively','走！这时候栗子摊最香，排队的人都能聊起来。','好，买一纸袋就够咱们走到河边。'],['看完灯，找个安静的台阶坐会儿','quiet','那儿刚好有个旧码头，夜里只听得见水拍石阶。','坐一坐也好，省得光顾着赶路。']]},
      {ask:'县城有什么东西是你舍不得换掉的？',say:'马路边那块老钟。它慢了五分钟，但小时候放学就看它。',
        choices:[['给它留块牌子，写写它的来历','steady','我去问原来的修表师傅，他肯定知道比我多。','也行，别光写是哪一年装的。'],['走过它就像和小时候打招呼','warm','对，我妈当年就站在钟底下等我放学。','这么说的话，怪不得我一直舍不得。']]}
    ]},
    workday:{label:'聊聊工作',min:12,scenes:[
      {ask:'最近工作里有什么拿手的小本事？',say:'我每回收工前先把明早要用的东西摆好。别小看那几分钟，赶上雨就知道了。',
        choices:[['把这几步记下来，新同事也用得上','steady','这就写到门背后，开门的人都能看见。','好，先写三条，没人爱看一大页。'],['那能不能也给自己留杯热茶？','warm','还真没有。我总记得工具，忘了给自己留点舒服的。','说得对，喝完这杯再急也来得及。']]},
      {ask:'如果明天能多休息一小时，会怎么用？',say:'舍不得睡掉，可一时又想不到该干点什么。',
        choices:[['去从没去过的摊子吃顿午饭','lively','就挑排队最热闹的那家，点招牌，不做功课！','那我要问老板，他自己最爱吃哪一道。'],['沿江慢慢走，不定目的地','quiet','正好试试那条没走到底的河堤。一个小时就够。','不赶时间的话，走到哪儿算哪儿。']]}
    ]},
    future:{label:'说说心愿',min:20,scenes:[
      {ask:'今年想为自己做件什么事？',say:'想学点新东西，又怕过两天就没了劲。换成你，会怎么开始？',
        choices:[['把第一步拆得很小，今天就做','steady','那就先去问问学校什么时候开课吧。','今天就试一试，应该没那么难。'],['找个伴儿，互相打气','warm','和你说完我就想试了。过几天记得问我。','有个人听我说这些，已经很有用了。']]},
      {ask:'十年后的临江会是什么样？',say:'我盼着那时还有人在街口修伞。小时候坏了的东西总有人能修好。',
        choices:[['把这门手艺学下来','lively','先挑一把坏伞练手，修好了咱们就开张。','这倒是个有意思的主意。'],['去听老师傅讲讲过去','quiet','我也想多听听，坐一下午也不嫌长。','咱们可以把故事写下来。']]}
    ]},
    heart:{label:'坐下谈谈心',min:40,scenes:[
      {ask:'心里有事的时候，希望别人怎么陪你？',say:'有时候我都不知道从哪儿说起。你也会这样吗？',
        choices:[['会的。先坐会儿，想说再说','quiet','谢谢你没催我。其实能这样坐一会儿就很好。','嗯，我慢慢想，你也不用急着回答。'],['会。要不要我先说一件小事？','warm','好啊。听你讲的时候，我就没那么紧张了。','那就从今天的第一件事说起吧。']]},
      {ask:'总是忙着赶路，会不会累？',say:'有一点。有时等车的时候反而最轻松，什么都不用赶。',
        choices:[['下回早点出门，慢慢吃个早饭','steady','我要去老巷子坐下来喝豆浆，不拎着跑了。','吃点热乎的，一天都不一样。'],['今天就多等一班，咱们再聊会儿','lively','就这么办。说吧，这次聊点什么？','再坐一会儿也挺好。']]}
    ]}
  };
  function remember(a,p,entry){
    const owner=N().profile(a.id);
    owner.dialogueNo=(Number.isSafeInteger(owner.dialogueNo)?owner.dialogueNo:0)+1;
    const turn={peer:p.id,day:scope().day,scene:scope().currentScene,seq:owner.dialogueNo,...entry};
    owner.dialogue=[turn,...(Array.isArray(owner.dialogue)?owner.dialogue:[])].slice(0,80);
    if(N().lookup(p.id))owner.lastPeer=p.id;
    town()?.noteRequestDialogue?.(E(),a,p);
    N().save();
    return turn;
  }
  // Shared by the pair, even when the player switches the active character.
  // The current day's counters are independent of the bounded conversation history.
  const pairKey=(a,id)=>JSON.stringify([a.id,id].sort());
  function firstChatAttempt(a,b){
    if(!talkable(a,b))return ()=>0;
    const state=scope(),key=pairKey(a,b.id),saved=state.n2,ordinary=state.n2Conversation?.ordinary;
    const oldDialogue=(owner,peer)=>{
      const rows=saved?.profiles?.['p:'+owner]?.dialogue;
      return Array.isArray(rows)&&rows.some(turn=>turn?.peer===peer);
    };
    const coupled=r=>Boolean(r&&[r.male?.id,r.female?.id].includes(a.id)&&[r.male?.id,r.female?.id].includes(b.id));
    const attached=r=>r?.outsideRelations?.some(row=>{
      const primary=r[row?.lead==='female'?'female':'male']?.id,other=row?.person?.id;
      return primary===a.id&&other===b.id||primary===b.id&&other===a.id;
    });
    const seen=oldDialogue(a.id,b.id)||oldDialogue(b.id,a.id)||saved?.chatRounds?.pairs?.[key]?.length||
      ordinary?.[JSON.stringify([a.id,b.id])]?.stage||ordinary?.[JSON.stringify([b.id,a.id])]?.stage||
      state.friends?.some(coupled)||state.dating?.some(coupled)||state.marriages?.some(r=>coupled(r)||attached(r));
    return ()=>{
      if(state!==scope()||N().actor()?.id!==a.id)return 0;
      const d=state.n2 ||= {};
      if(!d.firstChatPairs115||typeof d.firstChatPairs115!=='object'||Array.isArray(d.firstChatPairs115))d.firstChatPairs115={};
      if(d.firstChatPairs115[key]===true)return 0;
      d.firstChatPairs115[key]=true;
      return !seen&&typeof a.district==='string'&&a.district.trim()&&a.district===b.district?
        N().gainRapport(b.id,3,{affection:false}):0;
    };
  }
  const neighborNote=gain=>gain?'同街区初聊 · 额外熟悉度 +'+gain:'';
  const readRounds=(a,id)=>{
    const d=scope().n2?.chatRounds;
    const row=d?.day===scope().day&&d.pairs?.[pairKey(a,id)];
    return Array.isArray(row)?[...new Set(row.filter(key=>Object.hasOwn(topics,key)))].slice(0,Object.keys(topics).length):[];
  };
  function recordRound(a,id,rounds){
    const d=scope().n2;
    if(d.chatRounds?.day!==scope().day||!d.chatRounds.pairs||typeof d.chatRounds.pairs!=='object'||Array.isArray(d.chatRounds.pairs))
      d.chatRounds={day:scope().day,pairs:{}};
    d.chatRounds.pairs[pairKey(a,id)]=rounds;
  }
  const topicBlock=(p,t,value)=>value<t.min?'熟悉度 '+t.min+' 解锁':t.min&&p?.n2FollowupPreference===false?'对方暂不想深聊':'';
  const rewardLimit=a=>N().conversationKing(a)?Object.keys(topics).length:2;
  const delta=(amount,id)=>amount?'熟悉度 +'+amount+'，现为 '+N().rapport(id)+'/100':'';
  function begin(id,key){
    const a=N().actor(),p=live(id),t=Object.hasOwn(topics,key)&&topics[key];
    if(!t||!talkable(a,p))return fail('对方现在不方便聊，改天再来吧。');
    const before=N().rapport(id),blocked=topicBlock(p,t,before);
    if(blocked)return fail(blocked+'。先换个话题吧。');
    const prior=recent(id).find(r=>r.key===key&&!r.response);
    const seed=[...String(p.id)].reduce((n,c)=>n+c.codePointAt(0),scope().day+scope().period);
    const index=Number.isSafeInteger(prior?.index)&&prior.index>=0?(prior.index+1)%t.scenes.length:seed%t.scenes.length;
    const rounds=readRounds(a,id),reward=!rounds.includes(key)&&rounds.length<rewardLimit(a)?Math.min(3,rounds.length+1):0;
    const neighbor=firstChatAttempt(a,p),turn=t.scenes[index],repeatBoost=!reward&&before<100&&N().conversationKing(a);
    let tidyPenalty=0;
    if(reward||repeatBoost){
      const out=N().talk(p,{limit:reward===1?12:reward===2?5:3,affection:reward===1});
      if(!out.ok)return out;
      tidyPenalty=out.tidyPenalty||0;
      if(reward)recordRound(a,id,[...rounds,key]);
    }else N().personalProgress('chat');
    const neighborGain=neighbor();
    const prefix=key==='daily'&&index===0?(weatherReply[scope().weather]||''):'';
    const entry=remember(a,p,{key,index,ask:turn.ask,say:prefix+turn.say,reward});
    const gain=N().rapport(id)-before;
    return {ok:true,entry,gain,neighborGain,rapport:N().rapport(id),msg:[
      delta(gain,id)||(before>=100||reward?'熟悉度已满。':'可以接着聊，今天这轮不再增加熟悉度。'),
      tidyPenalty?'个人整洁度较低，基础熟悉度少 1 点。':'',neighborNote(neighborGain)].filter(Boolean).join(' · ')};
  }
  function ordinary(id,kind,neighbor){
    const a=N().actor(),p=N().lookup(id),v=window.N2Conversation.view(id);
    if(!talkable(a,p)||!v||p.n2FollowupPreference===false)return;
    if(kind==='deepen'&&v.stage>=1)return remember(a,p,{
      neighborGain:neighbor?.()||0,ask:'你读书那会儿，有没有什么特别的记忆？',
      say:(v.education==='未登记'?'我的学历还没登记。':'我的学历是'+v.education+'。')+
        ({warm:'毕业那天，有人把全班的名字绣在了一张手帕上。',lively:'我最喜欢运动会，给同学加油能把嗓子喊哑。',steady:'有位老师还记得我，逢年过节总要去看看。',quiet:'最想念图书馆的窗边。坐在那里能把一本书读完。'})[voice(p)]
    });
    if(kind==='follow'&&v.stage>=2)return remember(a,p,{
      neighborGain:neighbor?.()||0,ask:'平时常在哪一带走动？',
      say:v.district==='未登记'?'我没什么固定的去处。临江的路慢慢走，总有些新鲜事。':
        '我常在'+v.district+'那边。'+({warm:'雨天闻得到桂花香。',lively:'晚上那边好热闹。',steady:'附近的小店都挺熟的。',quiet:'清早散步很舒服。'})[voice(p)]
    });
  }
  function replies(turn){
    if(!turn||turn.response||!Object.hasOwn(topics,turn.key))return [];
    return topics[turn.key].scenes[turn.index]?.choices||[];
  }
  function reply(id,seq,index){
    const a=N().actor(),p=live(id),turn=last(id);
    const choice=Number.isInteger(index)&&replies(turn)[index];
    if(!talkable(a,p)||!choice||turn.seq!==seq)return fail('这段话已经聊完，或对方现在不方便。');
    if(topics[turn.key].min&&p.n2FollowupPreference===false)return fail('先换个轻松点的话题吧。');
    const fit=choice[1]===voice(p);
    const reward=turn.day===scope().day&&(turn.reward===1||turn.reward===2)?turn.reward:0;
    const gain=reward?N().gainRapport(id,reward===1?(fit?4:2):(fit?2:1),{affection:false}):0;
    const entry=remember(a,p,{response:true,ask:choice[0],say:choice[fit?2:3],fit});
    return {ok:true,entry,gain,msg:(fit?'聊到一块儿了。':'')+(delta(gain,id)||(reward?'熟悉度已满。':'这次接话只记进聊天记录，不增加熟悉度。'))};
  }
  function approach(id,index,source){
    const a=N().actor(),p=town().nearby().find(r=>r.id===id),sc=town().scene();
    const ask=Number.isInteger(index)&&town().stories[sc.id]?.open[index];
    if(!talkable(a,p)||!ask||N().known(id))return fail('暂时不能这样搭话。');
    const item=sc.approaches[index],fee=item?.cost||0,fit=item?.bonusStyle?.includes(p.styleTag);
    if(fee&&source!==N().walletMode(a.id))return fail('钱包已更换，请重新确认。');
    if(fee&&!N().pay(fee,a.id))return fail('当前钱包余额不足，可以换个方式聊。');
    const neighbor=firstChatAttempt(a,p),out=N().talk(p);
    if(!out.ok)return out;
    if(fit)N().gainRapport(id,6);
    const neighborGain=neighbor();
    const entry=remember(a,p,{ask,say:(fit?'真巧，咱们想到一块儿去了！':'你好呀，')+'我叫'+p.name+'。'+
      ({warm:'谢谢你先跟我打招呼。',quiet:'我平时慢热，慢慢聊吧。',steady:'我常来这一带，有空一起坐坐。',lively:'来都来了，多聊两句嘛！'})[voice(p)],fit});
    return {ok:true,entry,neighborGain,msg:[fit?'投缘 +6':'已认识',neighborNote(neighborGain),
      fee?N().walletLabel(a.id)+' −¥'+fee:''].filter(Boolean).join(' · ')};
  }
  function paintScene(canvas,id){
    if(!canvas)return;
    const art=window.SceneArt, {shopTier,period}=scope();
    const draw=source=>{
      if(!source)return;
      const ctx=canvas.getContext('2d');
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(source,0,0,640,360);
      if(period!==0){
        ctx.fillStyle=period===2?'#1b244b63':'#e39b3921';
        ctx.fillRect(0,0,640,360);
      }
    };
    canvas.dataset.paintScene=id;
    draw(art.getPhoto(id)||art.getBakedScene(id,shopTier));
    art.loadPhoto(id)?.then(photo=>{
      if(canvas.isConnected && canvas.dataset.paintScene===id)draw(photo);
    });
  }
  const viewName=p=>N().known(p.id)?p.name:style(p)+'街坊';
  function postcard(ui,el,{scene,people,title,note='',mood='calm'}){
    const esc=ui.escapeAttr;
    el.innerHTML=`<div class="n2-postcard">
      <canvas aria-hidden="true" width="640" height="360"></canvas>
      ${people.map(p=>`<span>${window.PortraitEngine.renderPortraitSVG(p,{mode:'card',mood,decorative:true,ignoreDivorce:true})}</span>`).join('')}
      <div><strong>${esc(title)}</strong><small>${esc(note)}</small></div>
    </div>`;
    paintScene(el.querySelector('canvas'),scene);
  }
  function stage(ui,p,{title=p.name,meta='',line='',ask='',actor=N().actor(),sceneId=scope().currentScene,
    sceneName=config().SCENES[sceneId]?.name,closeId='n2TalkLeave',close='离开',mood='calm',value,label='熟悉度'}={}){
    const esc=ui.escapeAttr;
    const art=q=>window.PortraitEngine.renderPortraitSVG(q,{mood,decorative:true,ignoreDivorce:true});
    let peerBadgeHtml='';
    try{
      const b=window.M3226AgencyPulse?.boundaryBadge?.(window.GameEngine,p);
      if(b&&b.label)peerBadgeHtml=`<span class="m3226-pill m3226-tone-${esc(b.tone||'jade')} m3234-peer-badge" data-m3234-peer-badge="${esc(b.key||'')}">${esc(b.label)}</span>`;
    }catch{}
    const rapportPct=Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):0;
    return `<div class="n2-dialogue">
        <div class="n2-landscape">
          <canvas aria-hidden="true" width="640" height="360" data-n2-scenery="${esc(sceneId)}"></canvas>
          <span>${esc(sceneName)} · ${periods[scope().period]}</span>
          <button id="${closeId}" type="button" class="btn-close-lite">${esc(close)} ✕</button>
        </div>
        <div class="n2-dialogue-body">
          <div class="n2-peer-art">${art(p)}</div>
          <div class="n2-peer-name"><h2>${esc(title)}</h2><p class="item-desc m3233-peer-meta">${String(meta||'').split(' · ').filter(Boolean).map(seg=>/^(感情|好感|熟悉|熟悉度|满意度|契合)\s*\d+/.test(seg)?`<span class="m3233-meta-stat">${esc(seg)}</span>`:`<span class="m3233-meta-part">${esc(seg)}</span>`).join('<span class="m3233-meta-dot" aria-hidden="true">·</span>')}${peerBadgeHtml}</p>
          ${Number.isFinite(value)?`<div class="n2-rapport"><span>${esc(label)} ${value}/100</span><div class="m3226-rep-track m3234-rapport-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${rapportPct}"><span class="m3226-rep-fill" style="width:${rapportPct}%;"></span></div></div>`:''}</div>
          <div class="n2-lines" aria-live="polite">
            ${ask&&actor?`<div class="n2-mine"><span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(actor,{mode:'avatar',decorative:true})}</span><span>${esc(ask)}</span></div>`:''}
            <p class="n2-speech">${esc(line)}</p>
          </div>
        </div>
      </div>`;
  }
  function mount(ui,root,focus,onClose){
    const canvas=root.querySelector('[data-n2-scenery]');
    paintScene(canvas,canvas.dataset.n2Scenery);
    const sheet=document.getElementById('modalSheet');
    sheet.scrollTop=0;
    root.querySelector('.n2-landscape button').onclick=()=>typeof onClose==='function'?onClose():ui.closeModal();
    const control=focus&&root.querySelector(focus);
    if(control){
      control.focus({preventScroll:true});
      const status=root.querySelector('.n2-dialogue-controls > [role="status"]:not(:empty)');
      (status||control).scrollIntoView({block:'nearest'});
    }
  }
  function topicButtons(id,guest=false){
    const a=N().actor(),p=live(id),value=N().rapport(id),turn=last(id);
    const rounds=a?readRounds(a,id):[],choices=topics[turn?.key]&&topicBlock(p,topics[turn.key],value)?[]:replies(turn);
    const cap=rewardLimit(a);
    return `${choices.length?`<div class="n2-replies"><h3>我会这样接话</h3>${choices.map(([label,tone],i)=>
      `<button type="button" class="n2-choice m328-reply" data-n2-reply-line="${i}" data-n2-seq="${Number(turn.seq)}"><span>${label}<small>${tones[tone]}</small></span></button>`).join('')}</div>`:''}
      <section class="m328-topics" aria-label="街坊话题"><p class="m328-chat-rule"><strong>今日话题加成 ${Math.min(rounds.length,cap)}/${cap}</strong><span>${cap>2?'交流王者：重复聊同一个话题也能加熟悉度，最高 100。':'同一对每天两个不同话题有加成，之后仍可聊天。'}</span></p>
      <div class="n2-topics">${Object.entries(topics).map(([key,t])=>{
        const blocked=topicBlock(p,t,value);
        const note=blocked||(cap>2&&value>=100?'熟悉度已满':rounds.includes(key)?(cap>2?'继续聊 · 熟悉度 +3':'今天已聊'):rounds.length>=cap?'只聊天':rounds.length?'小幅加成':'可增熟悉度');
        const shortcut=key==='daily'?(guest?'id="n2ChatGuest"':'data-n2-relative="talk"'):'';
        return `<button type="button" class="${key==='daily'?'btn-primary':'btn-subtle'} m328-topic" ${shortcut} data-n2-say="${key}" ${blocked?'disabled':''}>
          <strong>${t.label}</strong><small>${note}</small></button>`;
      }).join('')}</div></section>`;
  }
  function bindTopics(ui,root,id,reopen){
    const a=N().actor(),state=scope();
    function run(fn){
      if(!same(a,root)||state!==scope())return;
      const result=fn();
      if(result.ok){
        window.AudioSys.play('tea');
        ui.world.rebuildEntities();ui.renderAll();
      }
      reopen(result);
    }
    root.querySelectorAll('[data-n2-say]').forEach(b=>b.onclick=()=>run(()=>begin(id,b.dataset.n2Say)));
    root.querySelectorAll('[data-n2-reply-line]').forEach(b=>b.onclick=()=>run(()=>reply(id,Number(b.dataset.n2Seq),Number(b.dataset.n2ReplyLine))));
  }
  function history(ui,id){
    const rows=recent(id),esc=ui.escapeAttr;
    if(!rows.length)return '';
    return `<details class="n2-words m3142-talk-history"><summary>最近聊过的话 · ${rows.length}</summary>
      <ol>${rows.map(r=>`<li><small>第 ${Number(r.day)} 天 · ${esc(config().SCENES[r.scene]?.name||'临江')}</small>
        <p>我说「${esc(r.ask)}」</p><p>对方「${esc(r.say)}」</p></li>`).join('')}</ol></details>`;
  }
  function guest(ui,id,result={}){
    const a=N().actor(),sc=town().scene(),p=town().nearby(sc).find(r=>r.id===id);
    if(!a||!p)return ui.toast('这位街坊已经离开。','warn');
    const esc=ui.escapeAttr,met=N().known(id),turn=last(id),able=talkable(a,p),value=N().rapport(id);
    const source=N().walletMode(a.id);
    const intro=able?(met?'真巧又碰上了。今天想聊点什么？':'刚好有点空，想一起坐坐吗？'):'我这会儿不方便聊天，改天见吧。';
    const caption=met?`${p.age} 岁 · ${town().job(p,a)} · ${style(p)}`:`看起来有些${style(p)}，选个合适的开场吧。`;
    const openers=town().stories[sc.id].open.map((text,i)=>{
      const price=sc.approaches[i]?.cost;
      return `<button type="button" class="n2-choice" data-n2-approach="${i}">${esc(text)}${price?' · ¥'+price:''}</button>`;
    }).join('');
    ui.openModal(`<section id="n2GuestPanel">
      ${stage(ui,p,{title:viewName(p),meta:caption,value,line:able&&turn?turn.say:intro,ask:turn?.ask,closeId:'n2CloseContact',mood:turn?.fit?'heart':'calm'})}
      <div class="n2-dialogue-controls"><p class="n2-feedback" role="status" id="n2TalkStatus">${esc(result.msg)}</p>
      ${window.M3169IndustryStage?.canInvite(p)?'<div class="county-choices"><button class="btn-jade" type="button" id="m3169PlayTogether">一起玩吧</button></div>':''}
      ${window.N2Relations?.isCurrentPartner(id)?'':`<div class="county-choices"><button class="btn-primary" type="button" id="n2AddFriendGuest" ${E().isFriendPair(a.id,id)?'disabled':''}>${E().isFriendPair(a.id,id)?'已是朋友':'新增为朋友'}</button></div>`}
      ${!able?'':met?`${topicButtons(id,true)}
        ${(()=>{const eng=window.GameEngine,bothAdult=a.age>=18&&p.age>=18,adultOn=window.HouseholdRelations?.adults?.(eng)===true;return `<div class="county-choices">
          <button class="btn-jade" type="button" id="n2InviteGuest" ${value<17?'disabled':''}>${value<17?'熟悉度 17 可邀请入会':'询问是否愿意入会'}</button>
          ${window.AnonymousLedger?.registered(eng,a.id,p.id)?'':`<button class="btn-subtle" type="button" id="n2AnonTogetherGuest" aria-describedby="m3150GuestAnonymousHint" ${!bothAdult?'disabled':''}>${!bothAdult?'匿名者活动（需双方满18岁）':!adultOn?'一起参与匿名者活动（需开启成人剧情）':'一起参与匿名者活动'}</button>`}
          ${(()=>{const m=(eng.state.marriages||[]).find(r=>r&&!eng.isMarriageArchived(r)&&(r.male?.id===id||r.female?.id===id));if(!m||m.male?.id===a.id||m.female?.id===a.id)return '';const canThird=bothAdult&&m.male?.age>=18&&m.female?.age>=18;return `<button class="btn-subtle" type="button" id="n2SecretThirdApplyGuest" ${!canThird?'disabled':''}>${!canThird?'秘密第三者（需满18岁）':'要求成为秘密第三者'}</button><button class="btn-primary" type="button" id="n2SecretThirdForceGuest" ${!canThird?'disabled':''}>${!canThird?'强制秘密第三者（需满18岁）':'付费强制成为秘密第三者（¥2000）'}</button>`;})()}
        </div>`;})()}
        <p class="m3150-anonymous-note" id="m3150GuestAnonymousHint" role="status" tabindex="-1"></p>
        <p class="item-desc">入会后可以继续联系，由对方自己决定。匿名者活动仅限双方满 18 岁且已开启成人剧情。</p>`:
        `<div class="n2-replies"><h3>怎么打招呼？</h3>${openers}</div>
        <p class="item-desc">聊得投缘可多得 6 点熟悉度。当前使用${N().walletLabel(a.id)}，余额 ¥${N().balance().toLocaleString()}。</p>`}
        ${history(ui,id)}
      </div></section>`,'n2-dialogue-sheet');
    const panel=document.getElementById('n2GuestPanel');
    panel.querySelector('#m3169PlayTogether')?.addEventListener('click',()=>{
      if(same(a,panel)&&town().scene()===sc)window.M3169IndustryStage.dialog(ui,p,()=>guest(ui,id,result));
    });
    mount(ui,panel,result.ok?'[data-n2-reply-line], [data-n2-say]':'');
    bindTopics(ui,panel,id,r=>guest(ui,id,r));
    panel.querySelectorAll('[data-n2-approach]').forEach(btn=>btn.onclick=()=>{
      if(!same(a,panel)||town().scene()!==sc)return;
      const r=approach(id,Number(btn.dataset.n2Approach),source);
      if(r.ok){window.AudioSys.play('tea');ui.world.rebuildEntities();ui.renderAll();}
      guest(ui,id,r);
    });
    panel.querySelector('#n2InviteGuest')?.addEventListener('click',()=>{
      if(!same(a,panel)||town().scene()!==sc)return;
      const r=N().invite(p);
      if(!r.ok)return guest(ui,id,r);
      ui.world.rebuildEntities();ui.renderAll();
      window.N2Relations.open(ui,p,r);
    });
    panel.querySelector('#n2AddFriendGuest')?.addEventListener('click',()=>{
      if(!same(a,panel)||town().scene()!==sc)return;
      const r=E().addPersonalFriend(id);
      if(r.ok){ui.world.rebuildEntities();ui.renderAll();ui.toast?.(r.msg,'jade');}
      guest(ui,id,r);
    });
    const handleSecretThird=force=>{
      if(!same(a,panel)||town().scene()!==sc)return;
      const eng=window.GameEngine;
      const m=(eng.state.marriages||[]).find(r=>r&&!eng.isMarriageArchived(r)&&(r.male?.id===id||r.female?.id===id));
      if(!m||m.male?.id===a.id||m.female?.id===a.id)return guest(ui,id,{ok:false,msg:'对方目前没有可加入的已婚家庭。'});
      if(!(a.age>=18&&p.age>=18&&m.male?.age>=18&&m.female?.age>=18))return guest(ui,id,{ok:false,msg:'第三者关系仅限涉事双方及配偶均满 18 岁。'});
      const lead=m.male?.id===id?'male':'female';
      const r=window.N2Relations?.joinThirdParty?.(m.id,lead,{visibility:'hidden',force,fee:2000})||{ok:false,msg:'关系模块未就绪。'};
      ui.toast?.(r.msg,r.ok?'jade':'warn');
      if(r.ok)ui.renderAll();
      guest(ui,id,r);
    };
    panel.querySelector('#n2SecretThirdApplyGuest')?.addEventListener('click',()=>handleSecretThird(false));
    panel.querySelector('#n2SecretThirdForceGuest')?.addEventListener('click',()=>handleSecretThird(true));
    panel.querySelector('#n2AnonTogetherGuest')?.addEventListener('click',()=>{
      if(!same(a,panel)||town().scene()!==sc)return;
      const eng=window.GameEngine;
      const show=msg=>{
        const note=panel.querySelector('#m3150GuestAnonymousHint');
        if(note){note.textContent=msg;note.scrollIntoView({block:'nearest'});note.focus({preventScroll:true});}
      };
      if(!(a.age>=18&&p.age>=18))return show('匿名者活动仅限双方均满 18 岁。');
      if(window.HouseholdRelations?.adults?.(eng)!==true)return show('请先在「待办与活动 → 匿名者」中开启成人关系与家庭剧情。');
      const r=window.AnonymousLedger?.chooseTogether?.(ui,eng,id)||{ok:false,msg:'匿名者活动模块未就绪。'};
      if(!r.ok)show(r.msg);
    });
  }
  window.N2Talk={stage,paintScene,postcard,mount,guest,topicButtons,bindTopics,history,viewName,topics,style,recent,last,begin,replies,reply,approach,ordinary,firstChatAttempt,neighborNote};
})();
