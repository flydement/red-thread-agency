'use strict';
// Short playable scenes after an outing has actually been settled. No payment happens on replay.
(()=>{
  const N=()=>window.N2,E=()=>window.GameEngine;
  const story=(scene,title,prompt,first,second)=>({scene,title,prompt,choices:[first,second]});
  const scripts={
    park:story('park','桥下的小船','一只纸船让芦苇拦住了，两个孩子在岸边急得直跺脚。',
      ['拿长树枝轻轻送它一程','纸船绕过桥墩，他们一路追着跑。你看，我们都跟着走了这么远。'],
      ['教他们再折一只结实的','两只船一前一后出发，还真有点像我们。']),
    book:story('old_town_lane','读到一半的结尾','读书会让我们交换一段最喜欢的话。你翻到了哪一页？',
      ['念一小段写家乡的文字','原来你也记得老街的栀子花。下回花开一起去吧。'],
      ['把书翻回最初相遇的那页','再读一遍，好多细节才看懂。认识一个人也是这样吧。']),
    teahouse:story('teahouse','茶还没凉','掌柜送来一小碟桂花糕，窗外的评书刚好说到离别。',
      ['把最后一块糕一分为二','这半块比第一块还甜。你慢慢吃，我再续壶水。'],
      ['猜猜书里的人会不会重逢','我赌会。讲故事的人已经把两张船票都写好了。']),
    milktea_date:story('milktea','杯套上的画','小美递来两支彩笔，说画好的杯套可以贴到冰室的纪念墙上。',
      ['画两张并排的凳子','那我添两只杯子，等下回来看它还在不在。'],
      ['画一条临江街巷地图','这条小路你也走过？原来我们以前只隔着一个路口。']),
    night_market:story('nightmarket','花摊前的一步','卖茉莉花的阿婆说，今天收摊前，愿意教最后两位客人串花。',
      ['坐下来学穿一串茉莉','第一朵歪了，最后一朵正好。闻着这香就会想起今晚。'],
      ['请她讲讲茉莉花的花期','原来天暗下来才最香，我们来得正是时候。']),
    cafe_corner:story('office_plaza','靠窗的位置','咖啡师端来两杯拿铁。有人在窗上贴了张便利贴，写着「一年后，你在哪里？」',
      ['写下一个很具体的愿望','等这天到了，我来提醒你。咱们还坐这张桌子。'],
      ['在旁边添一句「今天也很好」','刚才还在担心明天，看见你写的字，忽然想好好喝完这杯。']),
    cinema_date:story('film_studio','片尾灯亮以后','银幕黑了，主题曲还在放。要是让你改一次结局，你会怎么改？',
      ['让主角坐上返乡的列车','那站台得有个人举着伞，接得住他的行李。'],
      ['留一段空白给观众去想','我想了一路，后来觉得这样刚好。每个人都有自己的下一幕。']),
    banquet_room:story('teahouse','一桌家乡味','菜单背面写着「可以做一道记忆里的家常菜」。你会点什么？',
      ['点一碗小时候的蒸蛋','葱花、酱油，一勺下去还真有放学回家的感觉。'],
      ['请你讲讲最想念的味道','冬天灶边的烤红薯。等下次天冷，我烤给你尝。']),
    teahouse_date:story('teahouse','醒木落下之前','说书人突然问到我们这一桌，故事里的客人，该走水路还是山路？',
      ['水路，可以顺便看江灯','那船上一定要有两把竹椅。我们替他把行程都想好了。'],
      ['山路，到山顶等日出','你这一说，先生把天边那抹红足足讲了半刻钟。']),
    bookstore_date:story('old_town_lane','一人挑一本','小书铺开了盲选书架。你会用什么线索为我挑一本？',
      ['找一本被翻得起毛的书','这本有很多人喜欢过，角落里还有上一位读者画的笑脸。'],
      ['挑书名里有我们名字的字','没找到名字，却找到一本写临江的书。这个也算。']),
    ancient_bookfair:story('old_town_lane','寄往未来的明信片','摊主拿出一摞旧明信片，说可以替我们留到明年春天。',
      ['写下今天最想记住的一刻','好，我也写。明年拆开，看看我们记的是不是同一件事。'],
      ['只画下这块青石板的花纹','一看就会想起今天，连旁边那撮小草都一样。']),
    riverside_cycling:story('river_jog','逆风的后半段','风向忽然变了，前面还有一座桥。你想怎么骑？',
      ['轮流在前面挡风','跟在你后面确实省劲，过了弯换我。'],
      ['下车推一段，看看白鹭','慢下来才看见浅滩上有一整群，今天出来真值。']),
    pottery_studio:story('creative_park','歪了一点的杯子','拉坯时手一抖，杯口歪了。师傅笑着说，泥还软，来得及改。',
      ['把歪的地方捏成小壶嘴','倒起茶来刚刚好。以后就叫它临江第一壶吧。'],
      ['把另一只也捏出同样的弧度','两只摆在一块儿才看得出来，原来是对小月亮。']),
    street_stalls:story('nightmarket','收摊前的晚风','大排档快收摊了，隔壁桌的吉他手问我们想听一首什么歌。',
      ['点首老街人人会唱的歌','老板也从后厨探出头来跟着唱，连锅铲都打着拍子。'],
      ['请他唱一首自己写的歌','唱的是今天这条街。等哪天再听，就知道我们也在歌里。']),
    hilltop_lookout:story('river_jog','第一盏灯','暮色从江面往上漫，县城的灯一盏一盏亮起来。',
      ['从高处一起找那条常走的路','看到了，拐角那盏一直亮着的灯就是。原来我们走了那么远。'],
      ['把这一刻画在票根背后','你画江面，我画桥。等墨水干了再收好。']),
    charity_bazaar:story('creative_park','义卖摊最后的客人','一只旧布偶没能找到主人，摊主正准备收箱子。',
      ['帮它把松开的耳朵缝好','新主人说要带它去旅行，刚才那一针真值。'],
      ['给它编一个有趣的身世','小小的布偶船长要出航了。我们俩成了它的第一批船员。'])
  };
  function resolve(id){
    const a=N().actor(),s=E().state;
    const r=s.n2Outings?.find(r=>r?.id===id&&r.status==='done'&&r.day<=s.day&&r.day>=s.day-30);
    if(!a||!r||![r.from,r.to].includes(a.id)||!Object.hasOwn(scripts,r.place))return null;
    const p=N().lookup(r.from===a.id?r.to:r.from);
    if(!p||a.id===p.id||![r.from,r.to].every(id=>r.attendance?.includes(id)))return null;
    return {a,p,r,script:scripts[r.place]};
  }
  function choose(id,index){
    const x=resolve(id);
    if(!x||!Number.isInteger(index)||!x.script.choices[index])return {ok:false,msg:'这场出行还不能回顾。'};
    const {a,p,r}=x;
    if(r.memory)return {ok:false,msg:'已经留下了这段回忆。'};
    if([a,p].some(q=>q.n2TalkPreference===false||q.n2OutingPreference===false))return {ok:false,msg:'有人现在不想继续这段谈话。'};
    const spot=window.GAME_CONFIG.DATE_SPOTS.find(row=>row.id===(r.place==='park'?'park_walk':r.place));
    const resonates=index===0?spot?.prefTraits.includes(p.mainTrait):['gentle','romantic','independent','guarded'].includes(p.mainTrait);
    const gain=N().gainRapport(p.id,resonates?5:3);
    r.memory={by:a.id,index,gain,day:E().state.day};
    N().personalProgress('chat');N().save();
    return {ok:true,msg:'已写进两人的出行手账。'+(gain?'熟悉度 +'+gain:'熟悉度已满。')};
  }
  function open(ui,id,feedback=''){
    const x=resolve(id);
    if(!x)return ui.toast('找不到属于你的已完成行程。','warn');
    const {a,p,r,script}=x,esc=ui.escapeAttr,choice=script.choices[r.memory?.index];
    const mine=r.memory?.by===a.id;
    const question=choice?(mine?choice[0]:choice[1]):'';
    const line=choice?(mine?choice[1]:choice[0]):script.prompt;
    const label=window.N2Life.places[r.place].label;
    ui.openModal(`<section id="n2Moment">
      ${window.N2Talk.stage(ui,p,{sceneId:script.scene,sceneName:label,title:script.title,
        ask:question,line,meta:'第 '+r.day+' 天 · 我和'+p.name+(r.kind==='date'?'的约会':'的同行'),mood:choice?'heart':'calm',closeId:'n2MomentClose'})}
      <div class="n2-dialogue-controls">
        <p class="n2-feedback" id="n2MomentFeedback" role="status">${esc(feedback)}</p>
        ${choice?`<p class="item-desc">${esc(script.prompt)} · 已写进手账，熟悉度 +${Number(r.memory.gain)||0}</p>`:
          `<div class="n2-replies"><h3>我会怎么做？</h3>${script.choices.map(([ask],i)=>`<button type="button" class="n2-choice" data-n2-moment-choice="${i}">${esc(ask)}</button>`).join('')}</div>`}
        <div class="county-choices">
          <button class="btn-subtle" type="button" id="n2MomentTalk">和${esc(p.name)}继续聊</button>
          <button class="btn-subtle" type="button" id="n2MomentJournal">出行手账</button>
          <button class="btn-subtle" type="button" id="n2MomentGo">去${esc(window.GAME_CONFIG.SCENES[script.scene].name)}</button>
        </div>
      </div></section>`,'n2-dialogue-sheet');
    const root=document.getElementById('n2Moment');
    window.N2Talk.mount(ui,root);
    const valid=()=>N().actor()?.id===a.id&&root.isConnected;
    root.querySelectorAll('[data-n2-moment-choice]').forEach(b=>b.onclick=()=>{
      if(!valid())return;
      const out=choose(id,Number(b.dataset.n2MomentChoice));
      if(out.ok){window.AudioSys.play('tea');ui.renderAll();}
      open(ui,id,out.msg);
    });
    root.querySelector('#n2MomentTalk').onclick=()=>valid()&&N().contact(ui,p);
    root.querySelector('#n2MomentJournal').onclick=()=>valid()&&window.N2Life.open(ui,'journal');
    root.querySelector('#n2MomentGo').onclick=()=>{
      if(!valid())return;
      ui.closeModal();ui.travelAndEnterScene(script.scene);ui.focusWorld();
    };
  }
  window.N2Moments={scripts,choose,open};
})();
