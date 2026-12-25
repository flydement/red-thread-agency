'use strict';
// The map is shared. A resident's visits, introductions and favours belong to that resident.
(()=>{
  const E=()=>window.GameEngine, N=()=>window.N2, scenes=()=>window.GAME_CONFIG.SCENES;
  const scene=()=>scenes()[E().state.currentScene];
  const fail=msg=>({ok:false,msg});
  const current=()=>N().selectedId()&&N().actor();
  const clamp=n=>Math.max(0,Math.min(100,Math.round(n)||0));
  const day=()=>E().state.day;
  const name=sc=>sc.id==='shop'&&N().selectedId()?'事务所':sc.shortName;
  const locked=sc=>N().selectedId()?!N().actor():E().state.level<sc.unlockLevel;
  const job=(person,viewer=N().actor())=>window.CareerDisclosure?.known(E(),person,viewer)?.state==='hidden'?'暂未公开':person.job||'职业未登记';
  const records=()=>E().state.n2?.profiles?.['p:'+N().selectedId()]?.neighborhoods||{};
  const read=(id=scene().id)=>records()[id]||{};
  function edit(id){
    const p=N().profile(N().selectedId());
    p.neighborhoods ||= {};
    return p.neighborhoods[id] ||= {familiarity:0,favor:0};
  }
  function visit(id){
    if(!current()||!Object.hasOwn(scenes(),id))return;
    trackRequest('visit',id);
    const row=edit(id);
    if(row.visited===day())return;
    row.visited=day();
    row.familiarity=clamp((row.familiarity||0)+6);
  }
  function locationFor(id,prior){
    const s=E().state;
    if(!prior&&id)s.n2.officeScene=s.currentScene;
    if(prior&&N().actor())N().profile(prior).lastScene=s.currentScene;
    const next=id?N().profile(id).lastScene||s.currentScene:s.n2.officeScene||s.currentScene;
    return Object.hasOwn(scenes(),next)&&(id||s.level>=scenes()[next].unlockLevel)?next:'shop';
  }
  function travel(id){
    const e=E(),s=e.state,a=current();
    if(!a||!Object.hasOwn(scenes(),id))return fail('当前人物暂时无法出行。');
    if(N()?.isNearDeath?.(a.id))return fail('当前处于濒死状态，请先前往医院（华佗诊所）进行起死回生。');
    const trip=window.A5Trip?.block(a.id);if(trip)return fail(trip);
    const action=()=>{
      if(id!=='shop'&&(!s.sceneCandidates[id]?.length||window.R4TownSchedule?.stale(e,id)))e.refreshSceneCandidates(id);
      window.M3169IndustryStage?.clear(e,id);
      s.currentScene=id;
      N().profile(a.id).lastScene=id;
      visit(id);
      window.FamilyLife.syncScenes(e);
      return {ok:true,scene:scenes()[id]};
    };
    const result=window.M3VenueInvites.saveAction(e,action,'出行存档失败，地点及街区进度未改变。');
    if(result.ok)e.emit('scene_changed',id);
    return result;
  }
  const nearby=(sc=scene())=>{
    const s=E().state;
    const list=sc.id==='shop'?s.walkIns:s.sceneCandidates[sc.id];
    return (list||[]).filter(p=>N().playable(p)&&p.id!==N().selectedId()&&!p.needsParentConfirm);
  };
  function guests(){
    const list=E().state.members.filter(p=>N().playable(p)&&p.status==='single'&&p.id!==N().selectedId());
    const offset=read('shop').teaOffset||0;
    return list.length?Array.from({length:Math.min(2,list.length)},(_,i)=>list[(offset+i)%list.length]):[];
  }
  function refresh(ui){
    if(!current())return;
    if(ui.world.mode==='county_map')return ui.switchWorldView('scene');
    const sc=scene();
    const result=window.M3VenueInvites.saveAction(E(),()=>{
      if(sc.id==='shop'){
        const row=edit('shop');
        row.teaOffset=(row.teaOffset||0)+2;
        return {ok:true,msg:'换了个茶座，看看谁也在这里。'};
      }
      const out=E().refreshSceneCandidates(sc.id,{fresh:true});
      return {ok:true,msg:out&&out.created===0?'当前沙盒人数已达上限，暂无新面孔可刷新。':'沿街逛了一圈，换了一批新面孔。'};
    },'存档未写入，休息片刻后重试；本次街景与茶座未改变。');
    ui.toast(result.msg,result.ok?'jade':'warn');
    if(result.ok){ui.world.rebuildEntities();ui.renderAll();}
    return result;
  }
  // Each location supplies a question, two ways of helping, and a keepsake.
  // Resident opening lines follow the same style matches and prices as the scene approaches.
  const stories={
    shop:{
      stamp:'红豆爪印',line:'红豆又趴在刚写好的信上。街坊快来取信了，你说怎么办？',
      help:[['拿个纸箱哄它挪窝','它钻进去就睡了。我把箱子搁窗边，往后这儿就是它的座了。'],['在信封上补一枚猫爪印','你瞧，收信人笑了。她说，以后寄信都请红豆来盖章。']],
      open:['一起给红豆挠挠下巴','聊聊来事务所的路','倒杯热茶，先自我介绍']
    },
    market:{
      stamp:'竹篮青鱼',line:'鱼摊刚开张，隔壁阿婆买了条鲫鱼，一手撑伞一手拎菜，腾不出手了。',
      help:[['把鱼袋扎牢，跟她送一程','她回头塞给你两根小葱，说煮鱼汤少了这个可不行。'],['借她我的菜篮车','她让孙子送回了车，还带了一碟自己腌的萝卜。']],
      open:['帮着拎一把菜篮','请教怎么挑一条鲜鱼','分享一张拿手菜方子']
    },
    park:{
      stamp:'榕树红伞',line:'舞队里新来两位，光站树下看，音乐响了也不敢往前走。',
      help:[['陪她们从慢四拍学起','这下好，慢拍班一下就凑了六个人，明天还来不来？'],['拉开一点队形，留个空位','最后一个转身，她俩居然跟上了！你看树下那两把伞都忘了拿。']],
      open:['跟着拍子夸一句舞步','聊聊红伞下写的心愿','在江边长椅边递瓶水']
    },
    milktea:{
      stamp:'百花冰杯',line:'店里的新饮品还没名字，青梅加桂花，酸甜各占一半，你给出个主意？',
      help:[['写上「桂花落梅」','招牌一挂，来拍照的人排到巷口。第一杯留给你。'],['叫「放学路上」','刚才有位客人读着名字就乐了，说想起了中学门口的冰袋。']],
      open:['请喝杯杨枝甘露','一起抽支心愿签','问问拼桌等餐行不行']
    },
    teachers:{
      stamp:'粉笔板书',line:'楼下办了个旧书角，孩子们一股脑把书堆上来，找一本要翻半天。',
      help:[['按书脊颜色排出彩虹','那排蓝封皮的科普书最抢手，半天就借空了。'],['写几张不剧透的推荐卡','你那句「最后一页藏着一只船」把大人都勾来了。']],
      open:['问问旧书角什么时候开放','一起读阅报栏上的短文','分享一本最近读过的书']
    },
    industrial:{
      stamp:'蓝色齿轮',line:'夜班散场，最后一趟厂车改道了，还有人正往老车站跑呢。',
      help:[['去旧站台带个路','赶上了！车窗里那几双手是在跟你道谢呢。'],['把新路线画在公告板上','大伙把你的地图拍进了手机，连新来的学徒都能看明白。']],
      open:['在夜宵摊问哪家好吃','聊聊换班后的休息日','说说在县城安家的打算']
    },
    station:{
      stamp:'返乡车票',line:'这位大爷要去的老街换了名字，偏偏手里只攥着一张老照片。',
      help:[['认一认照片里的桥','就是临江桥！到了桥头，大爷一眼就认出了自家的窗。'],['请老街司机来看看','老师傅认得那块匾，顺手在票背面画好了路。']],
      open:['搭把手抬行李','到候车亭坐下歇歇','用临江乡音聊老街']
    },
    mahjong:{
      stamp:'白玉棋子',line:'门口一盘残棋，少了一枚红车。两位棋友谁也不肯先散场。',
      help:[['捡颗扁石头写个「车」','这枚石头立了功，三步将军！他们说下回还要用。'],['借颗瓶盖做记号','小孙子看得入神，收了半口袋瓶盖，要给爷爷做副新棋。']],
      open:['添杯茶，夸一句棋艺','坐在廊下聊聊老朋友','开个手气好的小玩笑']
    },
    teahouse:{
      stamp:'古榕茶盏',line:'说书先生讲到紧要关头嗓子哑了，下面一屋子人都在等结局。',
      help:[['端去一盏温茶','他喝完一拍醒木，说书里那人，正是当年茶馆的小伙计。'],['请老茶客接着讲一段','你一言我一语，硬是给故事添了个团圆结局。']],
      open:['聊一本本地旧书','一起听半段评书','闻闻这壶茶的香气']
    },
    nightmarket:{
      stamp:'江畔灯串',line:'江风把价签都吹跑了，客人端着空盘，愣是不知道点什么。',
      help:[['拿竹签把价目表支起来','风一吹，菜单像船帆似的鼓起来。有人冲着这小帆船点了一桌。'],['帮着喊一回今日招牌','这句「先尝一口再选辣」够亲切，连隔壁摊主都过来了。']],
      open:['请一份烤串和冰粉','聊聊在临江打拼的趣事','打听哪儿看江景最好']
    },
    nightclub:{
      stamp:'幻彩柠檬',line:'舞台灯刚熄，一条银手链落在吧台角落。得想法子让主人找回来。',
      help:[['写张不带细节的失物招领','来认领的人说出了内侧的小字，原来是她姐姐送的。'],['请吧台同事保管并留条','人回来了，看到纸条直说幸好。她托我跟你说声谢谢。']],
      open:['递杯温柠檬水','聊夜班结束后怎么放松','问问今晚最喜欢哪首歌']
    },
    ktv:{
      stamp:'金色话筒',line:'隔壁包间在办同学会，大家都想不起当年的校歌叫什么了。',
      help:[['跟着哼两句找旋律','才哼到第三句，走廊里的人就跟着唱上了。'],['找找歌单里的校庆合唱','就是这一版！领唱还是他们当年的班长呢。']],
      open:['去茶水间聊聊点歌单','夸一句刚才的高音','找一首大家都会的老歌']
    },
    morning_alley:{
      stamp:'巷口油条',line:'豆浆锅一开，来不及给甜咸两种碗分记号了。',
      help:[['甜的碗边点一粒红豆','刚好！小朋友指着红豆，说这碗一看就甜。'],['在桌上摆两块小木牌','你画的糖罐和葱花，不认字的老街坊也看懂了。']],
      open:['端碗豆浆问声早','聊聊甜口咸口','分享一家藏在巷里的早餐铺']
    },
    creative_park:{
      stamp:'棉纺线轴',line:'老纺织厂头一次办市集，入口这段空墙，该挂点什么才好？',
      help:[['把旧线轴串成一道帘','风一吹，木头轻轻碰着。退休的师傅说，真像当年的车间。'],['贴上街坊带来的老照片','照片里有个抱着布匹的姑娘，她女儿今天也来摆摊了。']],
      open:['夸夸手作的配色','请喝手冲，听创作故事','约着逛一圈版画摊']
    },
    river_jog:{
      stamp:'逆风跑鞋',line:'跑团最后一位落下好远，前头的人都快拐过桥洞了。',
      help:[['慢下来陪着跑完这段','最后一百米是大家一起跑的，今天谁也没落单。'],['在岔路口等着指路','他看见你就笑了，原来是停下来拍了一张白鹭。']],
      open:['递瓶水，聊坚持的诀窍','问问桥下那段跑道','打听周末徒步路线']
    },
    old_town_lane:{
      stamp:'青石书签',line:'晒旧书时掉出来一片压平的银杏叶，还能看见当年的墨迹。',
      help:[['替它做一枚透明书签','叶脉透着光，背面那行字是「秋天再见」。'],['翻一翻是哪本书夹的','找着了，《城南旧事》。这一页正好留着淡淡的叶影。']],
      open:['借本旧县志一起看','邀坐石凳品桂花乌龙','聊聊书页里夹的纪念品']
    },
    office_plaza:{
      stamp:'午休咖啡',line:'午休高峰，两个客人都叫小李，咖啡一杯要热的，一杯要冰的。',
      help:[['在杯套上画太阳和雪花','以后店里就用你这两个记号了，远远一看就知道。'],['对一下小票，分开放好','一人一杯没拿错，两个小李还交换了名片。']],
      open:['问哪张桌子适合看书','请杯拿铁，聊下班生活','说说上班路上的小确幸']
    },
    bistro_alley:{
      stamp:'木吉他弦',line:'今晚开放麦，台上那位第一次唱自己的歌，握着拨片不敢开头。',
      help:[['给她拍一段轻轻的节奏','她顺着拍子唱起来，唱的是桥边卖花的阿婆。'],['把靠近舞台的灯调暖','暖灯底下，她把最后一段又唱了一遍，送给第一排的你。']],
      open:['聊聊民谣的歌词','请一杯无酒精果饮','听听今天工作里发生的趣事']
    },
    police_compound:{
      stamp:'梧桐树影',line:'院里准备放露天电影，大伙儿搬来的小凳子快把过道堵住了。',
      help:[['用粉笔划一条通道','推婴儿车的街坊也能进来了。给你留了个正中间的位置。'],['把高凳子搬去最后一排','这下坐前面的小朋友都能看清了，片头一亮就拍起手来。']],
      open:['在梧桐树下泡壶茶','聊一部喜欢的老电影','到球场旁递瓶水']
    },
    dock_billiards:{
      stamp:'码头八号球',line:'新人局开张了，来围观的多，没几个敢拿球杆。',
      help:[['摆一颗最容易进袋的球','第一杆进了！大家围上来要试，球杆都不够分。'],['和新手组队打一场','最后一杆没进，倒是交了几个新朋友，这才叫好玩。']],
      open:['请教功夫茶怎么冲','夸一句清台的手艺','聊聊码头这几年的变化']
    },
    intl_district:{
      stamp:'双语明信片',line:'读书会来了一桌新朋友，大家说的语言不一样，开场还有点拘谨。',
      help:[['请大家画出家乡的早餐','有面包、有米粉，还有一碗画得特别认真的汤。大家都聊饿了。'],['教大家用临江话打招呼','听起来还挺地道，走的时候连「下回见」都会说了。']],
      open:['请喝手冲，一起参加双语读书会','聊聊各自喜欢的节日','推荐一条老街美食路线']
    },
    film_studio:{
      stamp:'星光场记板',line:'电影散场了，有位爷爷还在等片尾字幕，想找到孙女的名字。',
      help:[['陪着看完美术组的名单','找到了！他把名字念了两遍，说等会儿得打电话告诉家里。'],['问场务能不能留张海报','海报背后写满了剧组的祝福，老人一路抱着都舍不得卷。']],
      open:['问问散场后的彩蛋','请杯美式，聊聊片场趣闻','互相推荐一部好电影']
    }
  };
  function host(sc=scene()){
    return sc.keyNpc||{...N().matchmaker(),role:'红线事务所店主',giftName:'桂花糕',giftCost:40};
  }
  const progress=()=>Object.keys(scenes()).reduce((out,id)=>{
    const row=read(id);
    if(row.visited)out.visited++;
    if(row.stamp)out.stamps++;
    return out;
  },{visited:0,stamps:0,total:Object.keys(scenes()).length});
  const chatGain=(row,a=current())=>row.chatted!==day()||N().conversationKing?.(a)?
    Math.max(0,Math.min((window.M3174ProfileHealth?.read(E(),a?.id).overallCleanliness??100)<40?9:10,100-clamp(row.favor))):0;
  function interact(npcId,kind,choice,{source=N().walletMode()}={}){
    const a=current(),sc=scene(),npc=host(sc),story=stories[sc.id];
    if(!a||!story||npc.id!==npcId)return fail('请先到这位街坊所在的地方。');
    const row=edit(sc.id),before=row.favor||0;
    let line,amount=0;
    if(kind==='help'){
      if(row.helped===day())return fail('今天已经帮过忙了，明天再来坐坐。');
      if(!Number.isInteger(choice)||!story.help[choice])return fail('请选择一种帮忙方式。');
      row.helped=day();
      row.stamp ||= {day:day(),choice};
      row.favor=clamp(before+15);
      row.familiarity=clamp(row.familiarity+10);
      line=story.help[choice][1];
      N().personalProgress('help');
      trackRequest('help',sc.id);
    }else if(kind==='gift'){
      if(row.gifted===day()||before>=100)return fail('心意已经收到，不用再破费啦。');
      if(source!==N().walletMode(a.id))return fail('钱包已更换，请重新确认。');
      amount=npc.giftCost;
      if(!N().pay(amount,a.id,{ledger:'gift'}))return fail('当前钱包余额不足，没送出礼物。');
      row.gifted=day();
      row.favor=clamp(before+12);
      line='你还记得我喜欢'+npc.giftName+'啊。快坐，给你留着好位置呢。';
    }else if(kind==='chat'){
      line=row.helped===day()?'刚才多亏了你。要认识这附近的朋友，就让我来引个见。':story.line;
      row.favor=clamp(before+chatGain(row,a));
      row.chatted=day();
      N().personalProgress('chat');
      trackRequest('chat',sc.id);
    }else if(kind==='introduce'){
      if(before<25)return fail('再熟悉一点吧，好感达到 25 就可以引见。');
      const peer=[...guestsAt(sc)].find(p=>!N().known(p.id)&&p.n2TalkPreference!==false);
      if(!peer)return fail('现在没有能引见的新朋友，换个时段再来吧。');
      N().recognize(peer);
      line='给你介绍一位新朋友，这位是'+peer.name+'。你们先聊，我去忙一会儿。';
      N().save();return {ok:true,line,peer,msg:'已认识 '+peer.name+'，可以打个招呼了。'};
    }else return fail('没有这项街坊互动。');
    visit(sc.id);
    N().save();
    return {ok:true,line,msg:[row.favor>before?'好感 +'+(row.favor-before):'',
      kind==='help'?'街区印章 · '+story.stamp:'',amount?N().walletLabel(a.id)+' −¥'+amount:''].filter(Boolean).join(' · ')};
  }
  const guestsAt=sc=>sc.id==='shop'?[...guests(),...nearby(sc)]:nearby(sc);
  const routes=[
    {label:'江边到夜市',stops:['park','nightmarket']},
    {label:'清晨买菜、午后听书',stops:['market','teahouse']},
    {label:'旧书角与候车亭',stops:['teachers','station']}
  ];
  function route(){
    if(!current()||!Number.isSafeInteger(day())||day()<1)return null;
    const cycle=Math.floor((day()-1)/3), start=cycle*3+1, def=routes[cycle%routes.length];
    const visited=def.stops.filter(id=>Number.isSafeInteger(read(id).visited)&&read(id).visited>=start&&read(id).visited<=day());
    const helped=def.stops.some(id=>Number.isSafeInteger(read(id).helped)&&read(id).helped>=start&&read(id).helped<=day());
    const claimed=N().profile(current().id).walkingRouteClaimed===cycle;
    return {cycle,start,end:start+2,...def,visited,helped,claimed,ready:visited.length===def.stops.length&&helped&&!claimed};
  }
  function claimRoute(){
    const a=current(), r=route();
    if(!a||!r?.ready||N().isNearDeath?.(a.id))return fail('需完成本期行程且尚未领奖。');
    let gained=0;
    for(const id of r.stops){
      const row=edit(id),before=clamp(row.familiarity||0);
      row.familiarity=clamp(before+12);gained+=row.familiarity-before;
    }
    N().profile(a.id).walkingRouteClaimed=r.cycle;N().save();
    return {ok:true,msg:gained?`两处街区共增加 ${gained} 点本人的熟悉度。`:'已记下本期足迹，两处熟悉度皆已满。'};
  }
  const boardStops=[['market','station','park','teahouse'],['teachers','park','teahouse','market'],['nightmarket','teahouse','station','teachers']];
  const privateBoardEnabled=()=>window.M3Experience?.enabled(E())===true;
  const canTalk=p=>p?.n2TalkPreference!==false;
  function requestPeerAllowed(a,b){
    return privateBoardEnabled()&&N().playable(a)&&N().playable(b)&&a.id!==b.id&&
      canTalk(a)&&canTalk(b)&&!a.countyHouseholdPressure&&!b.countyHouseholdPressure&&
      ![a,b].some(p=>p.privateDailyIntimacyPreference===false)&&
      !window.FamilyLife?.related(E(),a.id,b.id)&&
      !(E().state.marriages||[]).some(m=>m.forced&&!E().isMarriageArchived?.(m)&&
        [m.male?.id,m.female?.id].some(id=>id===a.id||id===b.id));
  }
  function drawRequestPeer(a,cycle){
    const pool=N().people().filter(b=>requestPeerAllowed(a,b)).sort((x,y)=>x.id.localeCompare(y.id));
    if(!pool.length)return null;
    // Stable per actor and board cycle; reopening does not reroll the same roster.
    let hash=2166136261;
    for(const c of JSON.stringify([a.id,cycle,'neighborhood-private']))hash=Math.imul(hash^c.codePointAt(0),16777619);
    return pool[(hash>>>0)%pool.length];
  }
  function publicRequestOffers(cycle){
    const [aStop,bStop,helper,cStop]=boardStops[cycle%boardStops.length];
    return [
      {id:'delivery',label:'送社区告示',detail:'将本期告示分送到两处站点；到站即记一份。',pay:140,steps:[['visit',aStop],['visit',bStop]]},
      {id:'help',label:'支援街区摊位',detail:'到指定街区，为当地熟人实际帮一次忙。',pay:120,steps:[['help',helper]]},
      {id:'interview',label:'收集街坊口述',detail:'分别到两处街区，与当地熟人聊聊近况。',pay:160,steps:[['chat',helper],['chat',cStop]]}
    ];
  }
  const privateReward=(peer)=>({id:'privateMeet',label:'已完成的特殊委托',pay:180,steps:[['person-chat',peer],['person-close',peer]]});
  function completedRequest(row){
    if(!Number.isSafeInteger(row?.cycle)||row.cycle<0||row.claimed||!Array.isArray(row.done))return null;
    const offer=row.id==='privateMeet'?
      (typeof row.peer==='string'&&row.peer?privateReward(row.peer):null):
      publicRequestOffers(row.cycle).find(o=>o.id===row.id);
    return offer?.steps.every(([k,x])=>row.done.includes(k+':'+x))?{...offer,cycle:row.cycle}:null;
  }
  const bankedRows=p=>Array.isArray(p.neighborhoodPendingRequests)?p.neighborhoodPendingRequests:[];
  function pendingRequests(p,cycle){
    const pending=new Map();
    for(const row of [p.neighborhoodRequest,...bankedRows(p)]){
      const task=completedRequest(row);
      if(task&&task.cycle<cycle&&!pending.has(task.cycle))pending.set(task.cycle,task);
    }
    return [...pending.values()].sort((a,b)=>a.cycle-b.cycle);
  }
  const saveRequest=()=>{try{return N().save()!==false;}catch{return false;}};
  function snapshotRequest(p){
    const fields=['personalBalance','neighborhoodRequest','neighborhoodPendingRequests'];
    const backups=fields.map(k=>[k,Object.getOwnPropertyDescriptor(p,k)]);
    return ()=>{for(const [k,d] of backups){if(d)Object.defineProperty(p,k,d);else delete p[k];}};
  }
  function requests(){
    const a=current(),today=day();
    if(!a||!Number.isSafeInteger(today)||today<1)return null;
    const cycle=Math.floor((today-1)/4),end=cycle*4+4,p=N().profile(a.id);
    const offers=publicRequestOffers(cycle);
    const row=p.neighborhoodRequest;
    const stored=(!row||row.cycle!==cycle)?null:row;
    if(privateBoardEnabled()){
      const peer=stored?.id==='privateMeet'
        ?(typeof stored.peer==='string'?N().lookup(stored.peer):null)
        :stored?null:drawRequestPeer(a,cycle);
      if(peer||stored?.id==='privateMeet'){
        const target=peer?.id||stored.peer;
        offers.push({id:'privateMeet',label:'欲火难耐',detail:'先完成一次对话，再通过现有玩法与同一位成年角色完成双方自愿的亲密互动。对方可以拒绝，委托本身不会发出邀约。',
          pay:180,peer:target,peerName:peer?.name||'对象暂不可联系',
          talkable:requestPeerAllowed(a,peer),steps:[['person-chat',target],['person-close',target]]});
      }
    }
    const offer=stored&&offers.find(x=>x.id===stored.id);
    const done=Array.isArray(stored?.done)?stored.done:[];
    const completed=offer?offer.steps.filter(([action,id])=>done.includes(action+':'+id)).length:0;
    return {cycle,end,offers,offer,hasAccepted:Boolean(stored),completed,done,claimed:stored?.claimed===true,
      ready:Boolean(offer&&completed===offer.steps.length&&!stored?.claimed),pending:pendingRequests(p,cycle)};
  }
  function trackRequest(action,id){
    const a=current(), board=requests();
    if(!a||!board?.offer||board.claimed||!board.offer.steps.some(([key,place])=>key===action&&place===id))return;
    const token=action+':'+id, row=N().profile(a.id).neighborhoodRequest;
    if(!board.done.includes(token))row.done=[...board.done,token];
  }
  function noteRequestDialogue(e,a,b){
    if(e!==E()||current()?.id!==a?.id||!requestPeerAllowed(a,b))return;
    const row=N().profile(a.id).neighborhoodRequest;
    if(row?.id==='privateMeet'&&row.peer===b.id)trackRequest('person-chat',b.id);
  }
  function noteRequestIntimacy(e,people,activity){
    if(e!==E()||!privateBoardEnabled()||['contest','fifty','feast'].includes(activity))return;
    const a=current(),row=a&&N().profile(a.id).neighborhoodRequest;
    if(row?.id!=='privateMeet'||!Array.isArray(row.done)||!row.done.includes('person-chat:'+row.peer))return;
    if(!people.some(p=>p.id===a.id))return;
    const b=people.find(p=>p.id===row.peer);
    if(b&&requestPeerAllowed(a,b))trackRequest('person-close',b.id);
  }
  function acceptRequest(id,expectedPeer,expectedCycle){
    const a=current(),board=requests();
    if(!a||!board||N().isNearDeath?.(a.id))return fail('当前人物暂不可接委托。');
    if(expectedCycle!==undefined&&expectedCycle!==board.cycle)return fail('委托已换期，请重新打开告示。');
    if(board.hasAccepted)return fail('本期已选择一项委托，每期只可接一项。');
    const offer=board.offers.find(o=>o.id===id);
    if(!offer)return fail('这项委托已不在本期告示上。');
    if(id==='privateMeet'&&(!offer.talkable||expectedPeer!==undefined&&expectedPeer!==offer.peer))
      return fail('对象已变化或暂不可对话，请重新打开委托。');
    const p=N().profile(a.id),undo=snapshotRequest(p),old=p.neighborhoodRequest;
    if(old?.cycle<board.cycle&&completedRequest(old)){
      p.neighborhoodPendingRequests=[...bankedRows(p).filter(r=>r?.cycle!==old.cycle),{...old,done:[...old.done]}];
    }
    p.neighborhoodRequest={cycle:board.cycle,id,done:[],claimed:false,...(offer.peer?{peer:offer.peer}:{})};
    if(!saveRequest()){undo();return fail('未能保存，本期委托没有接下。');}
    return {ok:true,msg:'已接委托，只记录从现在起完成的指定任务。'};
  }
  function claimRequest(cycle){
    const a=current(),board=requests();
    if(!a||!board)return fail('没有可领取的街坊委托。');
    const p=N().profile(a.id),currentReward=completedRequest(p.neighborhoodRequest);
    const currentReady=currentReward?.cycle===board.cycle?currentReward:null;
    const candidates=[...(currentReady?[currentReady]:[]),...board.pending];
    const reward=cycle===undefined?candidates[0]:candidates.find(task=>task.cycle===cycle);
    if(!reward)return fail('该委托尚未完成或已经领取。');
    const undo=snapshotRequest(p);
    if(!N().credit(reward.pay,a.id,{source:'personal',ledger:'request'}))return fail('暂时无法存入本人的钱包，委托仍可领取。');
    if(p.neighborhoodRequest?.cycle===reward.cycle)p.neighborhoodRequest={...p.neighborhoodRequest,claimed:true};
    const banked=bankedRows(p);
    if(banked.some(r=>r?.cycle===reward.cycle))p.neighborhoodPendingRequests=banked.filter(r=>r?.cycle!==reward.cycle);
    if(!saveRequest()){undo();return fail('未能保存，报酬未到账，委托仍可领取。');}
    return {ok:true,msg:`委托已结算，本人钱包 +¥${reward.pay}。`};
  }
  function saveSandboxNeighborhoods(id,changes){
    const e=E(),a=current();
    if(!e.isSandbox()||!a||a.id!==id)return fail('只可在沙盒中修改当前角色的街区记录。');
    if(!Array.isArray(changes)||!changes.length||changes.length>Object.keys(scenes()).length||
      changes.some(d=>!d||!Object.hasOwn(scenes(),d.id)||!Number.isInteger(d.familiarity)||d.familiarity<0||
        d.familiarity>100||typeof d.stamped!=='boolean')||new Set(changes.map(d=>d.id)).size!==changes.length)
      return fail('熟悉度必须是 0–100 的整数，请检查后再保存。');
    const p=N().profile(id),before=p.neighborhoods,next={...before};
    let updated=0;
    for(const d of changes){
      const old=next[d.id]||{};
      if(clamp(old.familiarity)===d.familiarity&&Boolean(old.stamp)===d.stamped)continue;
      const row={...old,familiarity:d.familiarity};
      if(d.stamped)row.stamp ||= {day:day(),source:'sandbox'};
      else delete row.stamp;
      next[d.id]=row;updated++;
    }
    if(!updated)return {ok:true,msg:'没有需要保存的更改。'};
    p.neighborhoods=next;
    let saved=false;try{saved=N().save()!==false;}catch{}
    if(!saved){
      if(before===undefined)delete p.neighborhoods;
      else p.neighborhoods=before;
      return fail('未能写入测试档，街区记录未变更。');
    }
    return {ok:true,msg:'已保存 '+updated+' 个街区，只影响当前角色的测试档。'};
  }
  function sandboxNeighborhoods(ui,back){
    const e=E(),a=current(),state=e.state,esc=ui.escapeAttr;
    if(!e.isSandbox()||!a)return;
    const places=Object.values(scenes());
    const baselines=()=>new Map(places.map(sc=>[sc.id,{familiarity:clamp(read(sc.id).familiarity),stamped:Boolean(read(sc.id).stamp)}]));
    let baseline=baselines();
    ui.openModal(`<section id="m3161Neighborhoods" class="n2-street-panel m3161-neighborhoods">
      <header class="n2-street-head n2-street-top m3161-street-head"><div><h2 class="section-heading">街区熟悉度与盖章</h2>
      <p class="item-desc">${esc(a.name)} · 独立测试档</p></div><button type="button" class="btn-subtle" id="m3161Back">返回沙盒</button></header>
      <form class="n2-street-body m3161-street-form" novalidate>
      <p class="item-desc">熟悉度和盖章独立调整。不计作到访、帮忙或完成委托，也不改当地街坊好感。</p>
      <label class="n2-label">搜索街区<input type="search" id="m3161StreetSearch" placeholder="街区名称或印章"></label>
      <p id="m3161StreetCount" class="item-desc" aria-live="polite"></p>
      <div class="m3161-street-list">${places.map(sc=>{
        const d=baseline.get(sc.id);
        return `<section class="m3161-street-card" data-m3161-street="${esc(sc.id)}">
          <header><strong>${esc(name(sc))}</strong><small>${esc(stories[sc.id]?.stamp||sc.name)}</small></header>
          <div class="m3161-street-controls"><label>熟悉度 <input name="familiarity" type="number" min="0" max="100"
             step="1" required value="${d.familiarity}" aria-label="${esc(name(sc))}熟悉度"></label>
          <label><input name="stamped" type="checkbox" aria-label="${esc(name(sc))}已盖章" ${d.stamped?'checked':''}> 已盖章</label></div></section>`;
      }).join('')}</div>
      <footer class="m3161-street-footer"><p class="item-desc" role="status" id="m3161StreetFeedback"></p>
      <button type="submit" class="btn-primary">保存更改</button></footer></form></section>`,'n2-street-modal');
    const root=document.getElementById('m3161Neighborhoods'),form=root.querySelector('form'),search=root.querySelector('#m3161StreetSearch');
    const rows=[...root.querySelectorAll('[data-m3161-street]')];
    const feedback=root.querySelector('#m3161StreetFeedback');
    const active=()=>root.isConnected&&e.state===state&&e.isSandbox()&&current()?.id===a.id;
    function filter(){
      const q=search.value.trim().toLowerCase();
      for(const row of rows)row.hidden=!row.querySelector('header').textContent.toLowerCase().includes(q);
      root.querySelector('#m3161StreetCount').textContent='显示 '+rows.filter(row=>!row.hidden).length+' / '+rows.length+
        ' 个街区 · 已盖章 '+rows.filter(row=>row.querySelector('[name=stamped]').checked).length+' 枚';
    }
    const readDraft=()=>rows.map(row=>{
      const input=row.querySelector('[name=familiarity]');
      return {id:row.dataset.m3161Street,familiarity:input.valueAsNumber,stamped:row.querySelector('[name=stamped]').checked};
    });
    const changed=()=>readDraft().filter(d=>d.familiarity!==baseline.get(d.id).familiarity||d.stamped!==baseline.get(d.id).stamped);
    search.addEventListener('input',filter);
    form.addEventListener('input',event=>{if(event.target!==search){filter();feedback.textContent='有未保存的更改。';}});
    form.addEventListener('submit',event=>{
      event.preventDefault();if(!active())return;
      const updates=changed();
      const invalid=updates.find(d=>!Number.isInteger(d.familiarity)||d.familiarity<0||d.familiarity>100);
      if(invalid){
        const row=rows.find(row=>row.dataset.m3161Street===invalid.id);
        if(row.hidden){search.value='';filter();}
        feedback.textContent='请将熟悉度填为 0–100 的整数。';row.querySelector('[name=familiarity]').focus();return;
      }
      const out=updates.length?saveSandboxNeighborhoods(a.id,updates):{ok:true,msg:'没有需要保存的更改。'};
      if(out.ok){baseline=baselines();ui.renderAll();}
      feedback.textContent=out.msg;
    });
    root.querySelector('#m3161Back').onclick=async()=>{
      if(!active())return ui.closeModal();
      if(changed().length){
        const ok=ui.confirmDialog?await ui.confirmDialog({title:'离开前确认',message:'不保存当前更改，返回沙盒？',confirmLabel:'不保存返回',cancelLabel:'继续编辑'}):window.confirm('不保存当前更改，返回沙盒？');
        if(!ok)return;
      }
      back();
    };
    filter();
  }
  function requestTarget(o,esc,accepted){
    if(o.id!=='privateMeet')return '';
    const peer=N().lookup(o.peer);
    const art=peer&&N().playable(peer)?window.PortraitEngine.renderPortraitSVG(peer,{mode:'avatar',decorative:true}):'';
    const content=`<span class="m3128-target-avatar" aria-hidden="true">${art}</span>
      <span class="m3128-target-copy"><small>委托对象</small><strong>${esc(o.peerName)}</strong>
      <small>${o.talkable?(accepted?'点头像或姓名去对话':'可以先对话，接下后才计进度'):'暂不可对话'}</small></span>`;
    return o.talkable?`<button type="button" class="btn-subtle m3128-request-target" data-m3110-request-talk="${esc(o.peer)}">${content}<span aria-hidden="true">›</span></button>`:
      `<div class="m3128-request-target">${content}</div>`;
  }
  function requestMarkup(board,esc){
    const cards=board.offer?[board.offer]:board.offers;
    return `<section id="n2NeighborhoodRequests"><header class="m3110-board-head"><h3>${board.hasAccepted?'本期委托':'可接委托'}</h3>
      <p>第 ${board.end} 天截止 · 每期可接一项</p></header>
      ${board.pending.length?`<section class="county-plan" aria-label="往期待领取委托">
        <h4>往期报酬待领取</h4><ul>${board.pending.map(task=>`<li>第 ${task.cycle*4+1}–${task.cycle*4+4} 天 · ${esc(task.label)}
          <button type="button" class="btn-subtle" data-n2-request-claim-cycle="${task.cycle}">领取 ¥${task.pay}</button></li>`).join('')}</ul></section>`:''}
      ${board.hasAccepted&&!board.offer?'<p>本期已接委托，当前不可用。</p>':''}
      <div class="m3110-request-cards">${(board.hasAccepted&&!board.offer?[]:cards).map(o=>`<article class="m3110-request-card">
        <header><h4>${esc(o.label)}</h4><strong>¥${o.pay}</strong></header>
        ${requestTarget(o,esc,Boolean(board.offer))}
        ${board.offer?`<div class="m3128-request-progress"><strong>${board.claimed?'本期已领取':board.ready?'可领取':'进行中'}</strong><span>${board.completed} / ${o.steps.length} 步</span></div>`:''}
        <details class="m3110-request-steps" ${board.offer?'open':''}><summary>任务步骤</summary><p>${esc(o.detail)}</p>
        <ol class="m3-request-steps">${o.steps.map(([action,id])=>{
          const done=board.done.includes(action+':'+id);
          const person=o.id==='privateMeet';
          const text=person?(action==='person-chat'?'与目标完成一次对话':'与同一对象完成一次自愿亲密互动'):
            `${{visit:'到访',chat:'聊天',help:'帮忙'}[action]} · ${esc(scenes()[id].name)}`;
          const go=person?'':`<button type="button" class="btn-subtle" data-m3-request-go="${id}" data-action="${action}">${scene().id===id&&action!=='visit'?'找当地街坊':'前往'}</button>`;
          return `<li><div class="m3128-request-step"><span>${text}</span>${board.offer?`<small data-state="${done?'done':'pending'}">${done?'已完成':'待完成'}</small>`:''}</div>${board.offer&&!done?go:''}</li>`;
        }).join('')}</ol></details>
        ${board.offer?(board.claimed?'':`<footer class="m3128-request-payment"><small>${board.ready?'报酬存入本人钱包':'完成全部步骤后可领取'}</small><button type="button" class="btn-primary" id="n2ClaimNeighborhoodRequest" ${board.ready?'':'disabled'}>领取 ¥${o.pay}</button></footer>`):
          `<button type="button" class="btn-subtle m3110-request-action" data-n2-neighborhood-request="${o.id}" ${o.id==='privateMeet'&&!o.talkable?'disabled':''}${o.peer?` data-request-peer="${esc(o.peer)}"`:''}>接下委托</button>`}
      </article>`).join('')}</div></section>`;
  }
  function notebook(ui,requestsOnly=false){
    const a=current();if(!a)return;
    const esc=ui.escapeAttr,p=progress(),list=Object.values(scenes()),r=route(),board=requests();
    ui.openModal(`<section class="n2-book ${requestsOnly?'m341-action-panel':''}"><header class="n2-sheet-head ${requestsOnly?'n2-street-top':''}"><h2>${requestsOnly?'街坊委托':'我的临江手账'}</h2>
      <button class="btn-subtle" id="n2BookClose" type="button">${requestsOnly?'关闭':'合上'}</button></header>
      ${requestsOnly?'':`<p>走过 ${p.visited} / ${p.total} 处 · 收集 ${p.stamps} 枚街区印章</p>
      <div class="n2-book-actions"><button class="btn-subtle" id="n2BookDiary" type="button">出行手账</button>
      <button class="btn-subtle" id="n2BookGossip" type="button">街坊传闻</button></div>
      <p class="item-desc">点击街区前往，和当地熟人说说话、搭把手，留下一枚印章。</p>
      ${r?`<section class="county-plan" id="n2WalkingRoute"><h3>三日走读 · ${esc(r.label)}</h3>
      <p>第 ${r.start}–${r.end} 天 · 到访 ${r.visited.length}/2 · ${r.helped?'已帮忙':'在任一站帮一次忙'}</p>
      <ul>${r.stops.map(id=>`<li>${esc(scenes()[id].name)} · ${r.visited.includes(id)?'已到访':'未到访'}</li>`).join('')}</ul>
      <p class="item-desc">办完后，每站为本人增加至多 12 点街区熟悉度。</p>
      ${r.claimed?'<p>本期已领取。</p>':`<button class="btn-subtle" id="n2ClaimWalkingRoute" type="button" ${r.ready?'':'disabled'}>记录本期足迹</button>`}</section>`:''}`}
      ${board?requestMarkup(board,esc):''}
      ${requestsOnly?'<p class="item-desc">委托每四天刷新。按期完成的报酬可跨期领取，存入本人钱包。</p>':`<div class="n2-stamps">${list.map(sc=>{
        const row=read(sc.id),story=stories[sc.id],stamp=row.stamp;
        return `<button type="button" data-n2-visit="${sc.id}" class="n2-stamp ${stamp?'is-stamped':''}">
          <small>${esc(sc.name)}</small><strong>${stamp?story.stamp:row.visited?'到访过':'未到访'}</strong>
          <span>${stamp?'第 '+Number(stamp.day)+' 天 · '+esc(stamp.source==='sandbox'?'沙盒补章':story.help[stamp.choice]?.[0]||'已盖章'):'找 '+esc(host(sc).name)}</span></button>`;
      }).join('')}</div>`}</section>`,requestsOnly?'n2-street-modal m341-action-sheet':'n2-book-sheet');
    const sheet=document.getElementById('modalSheet');
    sheet.scrollTop=0;
    sheet.querySelectorAll('[data-n2-visit]').forEach(btn=>btn.onclick=()=>{
      if(current()?.id!==a.id)return;
      ui.closeModal();ui.travelAndEnterScene(btn.dataset.n2Visit);
      ui.focusWorld?.();
    });
    sheet.querySelector('#n2ClaimWalkingRoute')?.addEventListener('click',()=>{
      if(current()?.id!==a.id)return;
      const out=claimRoute();if(out.ok)notebook(ui);
      ui.toast(out.msg,out.ok?'jade':'warn');
    });
    const act=fn=>{if(current()?.id!==a.id)return;const out=fn();if(out.ok)openRequests(ui);ui.toast(out.msg,out.ok?'jade':'warn');};
    sheet.querySelectorAll('[data-m3-request-go]').forEach(btn=>btn.onclick=()=>{
      if(current()?.id!==a.id)return;
      const id=btn.dataset.m3RequestGo;
      if(scene().id===id&&btn.dataset.action!=='visit')return window.N2Gossip.open(ui,host().id);
      ui.closeModal();ui.travelAndEnterScene(id);ui.focusWorld?.();
    });
    sheet.querySelectorAll('[data-n2-neighborhood-request]').forEach(btn=>btn.onclick=()=>act(()=>acceptRequest(btn.dataset.n2NeighborhoodRequest,btn.dataset.requestPeer,board.cycle)));
    sheet.querySelectorAll('[data-m3110-request-talk]').forEach(btn=>btn.addEventListener('click',()=>{
      const state=E().state,now=requests();
      const task=now?.offers.find(x=>x.id==='privateMeet'&&x.peer===btn.dataset.m3110RequestTalk);
      const peer=task&&N().lookup(task.peer);
      if(current()?.id!==a.id||now?.cycle!==board.cycle||!requestPeerAllowed(a,peer))
        return ui.toast('目标暂时无法对话。','warn');
      const offset=sheet.scrollTop,reopen=()=>{
        if(E().state!==state||current()?.id!==a.id)return ui.closeModal();
        notebook(ui,requestsOnly);
        const shown=document.getElementById('modalSheet');
        shown.scrollTop=offset;
        [...shown.querySelectorAll('[data-m3110-request-talk]')]
          .find(el=>el.dataset.m3110RequestTalk===peer.id)?.focus({preventScroll:true});
      };
      window.N2Conversation.open(ui,peer,'',null,{back:reopen,backLabel:'返回街坊委托'});
    }));
    sheet.querySelector('#n2ClaimNeighborhoodRequest')?.addEventListener('click',()=>act(()=>claimRequest(board.cycle)));
    sheet.querySelectorAll('[data-n2-request-claim-cycle]').forEach(btn=>
      btn.addEventListener('click',()=>act(()=>claimRequest(Number(btn.dataset.n2RequestClaimCycle)))));
    sheet.querySelector('#n2BookClose').onclick=()=>ui.closeModal();
    sheet.querySelector('#n2BookDiary')?.addEventListener('click',()=>window.N2Life.open(ui,'journal'));
    sheet.querySelector('#n2BookGossip')?.addEventListener('click',()=>window.N2Gossip.notebook(ui));
  }
  function openRequests(ui){
    notebook(ui,true);
  }
  window.N2Town={chatGain,scene,stories,read,visit,travel,locationFor,locked,name,job,nearby,guests,refresh,host,interact,progress,notebook,sandboxNeighborhoods,saveSandboxNeighborhoods,route,claimRoute,requests,acceptRequest,claimRequest,openRequests,noteRequestDialogue,noteRequestIntimacy};
})();
