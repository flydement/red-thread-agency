'use strict';
// 夜话 (M3.249，M3.250 增加互动与小游戏)：成年情侣与夫妻的亲密互动和剧情。性爱内容只写氛围与感受，不做露骨描写。
// 只对双方都满 18 岁（在读中学生除外）、都愿意、且已开启成人剧情的伴侣开放；不收费。
// SEX 中的内容与安排台共用个人账本：每次给双方各记 1 次，并按通用规则消耗健康与整洁。
(()=>{
  // 每种互动两段文字，按日期轮换。
  const ACTIONS=Object.freeze([
    {id:'text',name:'暧昧短信',need:20,gain:1,text:['「睡了吗？」「没，在想你。」{a}盯着屏幕笑了半天，{b}又补来一句：「想什么，见面告诉你。」','{b}发来一张刚洗完头的侧影，只配了两个字：「好看？」{a}打了又删，最后回：「别给别人看。」']},
    {id:'hands',name:'十指紧扣',need:25,gain:1,text:['人群挤过来，{a}顺势扣住{b}的手指。人早散了，手却谁也没松。','桌子底下，{b}的指尖悄悄钻进{a}掌心，画了一个圈。桌上的人还在聊天气。']},
    {id:'dance',name:'关灯慢舞',need:30,gain:2,text:['{a}把灯调暗，只留一首老歌。{b}的手搭上来，两个人慢慢地晃，谁也没踩准拍子，也谁都不想先停。','{b}踩着{a}的脚背转圈，转到第三圈就靠进怀里不动了：「头晕，抱一会儿。」','阳台上风刚好，{a}哼着走了调的曲子，{b}笑得额头抵在肩窝里，把一首三分钟的歌硬是跳了十分钟。']},
    {id:'cook',name:'贴身下厨',need:35,gain:2,text:['厨房太窄，{a}从身后伸手去拿盐，下巴正好搁在{b}肩上。锅里的菜糊了一半。','{b}舀了一勺让{a}尝咸淡，拇指顺手擦过对方嘴角：「甜的？我可没放糖。」']},
    {id:'wine',name:'对饮夜聊',need:40,gain:2,text:['一瓶酒喝到见底，{b}托着下巴看过来，眼尾微红。{a}忘了刚才说到哪儿，只记得那一眼。','两个人共用一只杯子，{b}偏要转到{a}喝过的那一侧，才慢慢抿下去。','微醺时话反而少了。{b}把杯沿搁在桌上，伸手替{a}理了理衣领，指尖顺着锁骨停了半秒。']},
    {id:'carry',name:'拦腰抱起',need:45,gain:2,text:['{b}说脚酸，{a}二话不说把人抱了起来。{b}嘴上喊着放我下来，手却搂得更紧。','{b}忽然把{a}拦腰抱起，走了三步就笑得站不稳，两个人一起跌进沙发里。']},
    {id:'massage',name:'肩颈按摩',need:50,gain:3,text:['{a}的掌心贴着{b}的后颈，一点点揉开绷了一天的劲儿。{b}轻轻叹了口气，往后靠进怀里。','{b}把手搓热了才按下来，力道由轻到重。{a}闭着眼说：「别停，再一会儿。」']},
    {id:'whisper',name:'耳边低语',need:55,gain:3,text:['{a}凑近{b}耳边说了一句话。{b}的耳朵一下子红透了，半天才憋出一句：「回家再说。」','电影正放到紧要处，{b}却贴过来低声说了几个字。{a}后来完全不记得结局。']},
    {id:'kiss',name:'深吻',need:60,gain:3,text:['话说到一半就停了。{a}低头靠近，{b}没有躲，反而拽住了衣领。窗外的车声远了很久。','{b}把{a}抵在门边，先吻了嘴角，再吻回来。钥匙掉在地上，没人去捡。','雨声敲着窗玻璃，{a}轻声问了一句「过来点」，{b}就乖乖凑近，把剩下的半句叹息全都收进了吻里。']},
    {id:'robe',name:'丝绸睡袍',need:65,gain:3,text:['{b}换上新买的睡袍，系带松松打了个结，倚着门框问：「好看吗？」{a}手里的书拿反了。','{a}披着睡袍出来倒水，领口没有拢好。{b}放下手机，走过去慢慢替人拢上，又停住了。']},
    {id:'bath',name:'温泉夜浴',need:70,gain:4,text:['水汽漫上来，灯影在水面碎成一片。{b}隔着雾气伸出手，{a}握住，顺势把人带到身边。','{a}靠在池边，{b}掬起热水淋过对方肩头。雾越来越浓，说话声越来越低。','庭院里落了一片花瓣，漂在两个人之间。{b}吹了口气把它拨开，笑着往{a}那边又挪近半步。']},
    {id:'candle',name:'满屋烛光',need:75,gain:4,text:['推开门，烛光从玄关一路亮到窗边。{a}还没开口，{b}已经伸手蒙住了那双眼睛。','烛火晃了一下，墙上的两道影子就叠成了一道。{b}轻声说：「把手机关掉。」','蜡烛快烧到一半，屋里全是淡淡的松木香。{a}把{b}的手贴在自己心口，谁也没再看时间。']},
    {id:'undress',bed:true,name:'慢慢宽衣',need:70,gain:4,text:['{a}一颗一颗解开{b}的扣子，每解一颗就停下来问一句：「可以吗？」问到第三颗，{b}自己动了手。','衣服从门口一路落到床边。{b}忽然害羞，拉过被子遮住，{a}笑着钻了进去。','{b}替{a}把衬衫脱到一半，忽地俯身在肩头落下一个轻吻：「今晚慢一点，我想多看你一会儿。」']},
    {id:'foreplay',bed:true,name:'漫长前戏',need:74,gain:4,text:['{a}不急，从指尖吻到肩头，再慢慢往下。{b}攥紧床单，呼吸全乱了：「你是故意的。」','{b}凑在耳边，小声说了喜欢怎样被触碰。{a}听得很认真，学得也很快。']},
    {id:'love',bed:true,name:'共度云雨',need:78,gain:5,text:['套子就放在枕边。确认过彼此的眼神，两个人终于贴到了一起。床头灯晃了很久，{b}咬着{a}的肩，才没有喊出声。','起初很慢，后来谁也慢不下来。{b}喊着{a}的名字，两个人几乎同时到了，抱在一起半天说不出话。','窗外霓虹透进一丝微光，映着交叠的呼吸。事后谁也没急着起身，{a}替{b}撩开汗湿的鬓发，屋里只剩安稳的心跳。']},
    {id:'lead',bed:true,name:'换你主导',need:82,gain:5,text:['{b}翻身坐到上面，按住{a}的手腕：「今晚听我的。」{a}点头，从头到尾都没舍得移开眼睛。','{a}把主动权交出去，{b}偏要慢慢折磨人，每次快到了就停。最后求饶的那个，声音都哑了。','{a}笑着举手投降：「今天你说了算。」{b}眼睛一亮，把人往怀里一带，连眼神都温柔得像是在哄人。']},
    {id:'newplay',bed:true,name:'解锁新花样',need:86,gain:5,text:['两个人先约好了喊停的暗号，才用丝巾松松系住手腕。暗号一整晚都没用上，丝巾倒是皱得不成样子。','{b}从抽屉里拿出一只小盒子，脸红着推过来：「试试？」试到半夜，电池先认了输。']},
    {id:'again',bed:true,name:'再来一次',need:90,gain:6,text:['刚洗完澡，浴巾还没系好，{b}就从背后贴了上来：「刚才那次不算。」水又白洗了一遍。','本来说好睡觉，黑暗里不知谁先动了一下。第二次更慢，也更深，窗外已经泛白。']},
    {id:'night',bed:true,name:'相拥过夜',need:80,gain:5,text:['{b}在门口回过头：「今晚别走了。」{a}关上门，灯灭了。第二天早上，两个人都起晚了。','被子只剩一床，谁也没说要再拿。{a}把人往怀里带了带，灯就熄了。','夜里起风，{b}迷迷糊糊往温热处蹭。{a}顺手替人掖好被角，在额头上印了个极轻的晚安吻。']},
    {id:'morning',bed:true,name:'清晨赖床',need:88,gain:5,text:['闹钟响了三遍，每次都是{b}伸手按掉，再钻回{a}怀里：「就五分钟。」后来两个人都没吃上早饭。','阳光爬上枕头，{a}用指尖描{b}的眉毛，描到嘴唇时被轻轻咬了一下。原来早就醒了。','窗帘缝里漏进一条金线。{b}伸手把{a}的胳膊拉回来枕着，含糊嘟囔：「再陪我赖十分钟，今天什么都不赶。」']}
  ].map(Object.freeze));
  // 情侣小游戏：每天每对一局、三回合。线索藏在对方的神态里，选中对方心意得分。
  const round=(tell,good,bad1,bad2)=>Object.freeze({tell,options:Object.freeze([good,bad1,bad2])});
  const GAMES=Object.freeze([
    {id:'truth',name:'真心话大冒险',need:30,desc:'看神态，猜对方想听真心话，还是想要大冒险。',rounds:[
      round('{b}咬着吸管，眼睛直勾勾盯着你的嘴唇。','大冒险：亲一下','真心话：初恋是谁','大冒险：做二十个深蹲'),
      round('{b}抱着抱枕，声音忽然变小：「你……到底喜欢我什么？」','真心话：一条条说给对方听','大冒险：去阳台喊一嗓子','真心话：工资多少'),
      round('{b}把脚搭在你腿上，冲你晃了晃脚尖。','大冒险：揉揉脚踝','真心话：今天吃了几碗饭','大冒险：蒙眼画猪'),
      round('{b}把灯调暗了一格，说：「问个你平时不敢问的。」','真心话：今晚想不想我留下','真心话：明天天气如何','大冒险：学猫叫'),
      round('{b}背过身去，把衣领拨到一边，露出后颈。','大冒险：在后颈写一个字','真心话：身份证哪年到期','大冒险：绕口令'),
      round('{b}红着眼眶笑：「其实我一直怕你后悔。」','真心话：说一句从没说过的承诺','大冒险：干一杯醋','真心话：前任好在哪')]},
    {id:'blind',name:'蒙眼猜猜看',need:45,desc:'丝巾蒙上眼睛，只凭触感和气息来猜。',rounds:[
      round('有什么轻轻扫过手腕，带着洗发水的香味。','{b}的发梢','毛笔','鸡毛掸子'),
      round('一点冰凉落在锁骨上，慢慢化开。','一小块冰','硬币','瓶盖'),
      round('温热的气息停在耳边，迟迟没有说话。','{b}忍着笑靠过来了','电吹风','开着的窗'),
      round('唇边碰到一点甜，还有很轻的一声笑。','{b}喂来的草莓','药片','黄瓜'),
      round('指尖被牵着，按到一处咚咚直跳的地方。','{b}的心口','闹钟','洗衣机'),
      round('滑滑凉凉的布料从手背上掠过。','{b}的丝绸睡袍','桌布','雨衣')]},
    {id:'pillow',name:'枕头大战',need:60,desc:'看准{b}的破绽再出手，输的人听赢的人一个要求。',rounds:[
      round('{b}高高举起枕头，腰侧完全露了出来。','挠腰','硬挡','认输'),
      round('{b}躲进被子里，只露出一双笑弯的眼睛。','连人带被抱住','后退三步','关灯睡觉'),
      round('{b}假装生气背过身，肩膀却在抖。','从身后抱住','道歉写检讨','继续猛砸'),
      round('{b}扑过来，脚下的被子一滑。','接住，顺势倒在床上','闪开','喊暂停'),
      round('{b}丢掉枕头，喘着气伸出手：「休战？」','握住手，把人拉进怀里','偷袭','去喝水'),
      round('{b}把你压在枕头堆里，得意地问：「服不服？」','仰头亲一下','说不服','装睡')]}
  ].map(g=>Object.freeze({...g,rounds:Object.freeze(g.rounds)})));
  const ENDINGS=Object.freeze([
    '三回合全猜错，{b}笑得直不起腰：「笨，过来，我教你。」',
    '只对了一回，{b}撇撇嘴，还是伸手把{a}拉到身边坐下。',
    '猜中两回，{b}眼睛亮亮地凑过来：「奖励先欠着，晚点给。」',
    '全都猜中了。{b}一把扯掉{a}手里的东西：「不玩了。」灯灭得很快。'
  ]);
  const GAME_GAIN=Object.freeze([1,2,3,5]);
  const story=(id,title,need,text,choices,who='')=>Object.freeze({id,title,need,text,choices:Object.freeze(choices.map(Object.freeze)),who});
  const STORIES=Object.freeze([
    story('rain','末班车之后',35,'大雨截停了末班车，{a}和{b}挤在一把伞下，肩膀早就湿透。旅馆的灯牌在街对面一闪一闪。',[
      {label:'去躲雨，开两间房',gain:3,text:'两间房隔着一面墙。半夜{b}轻轻敲了三下，{a}也敲了三下。谁都没过去，谁都没睡着。'},
      {label:'撑着伞慢慢走回去',gain:3,text:'走到家时雨已经停了，伞却一直没收。{b}踮脚替{a}擦掉脸上的水，指尖停得久了一点。'}]),
    story('shirt','借来的衬衫',50,'一杯茶全洒在{b}身上。{a}翻出自己的衬衫递过去，等门再打开，袖口长出一截，{a}忽然不知道该看哪儿。',[
      {label:'替对方挽好袖子',gain:4,text:'袖子挽得很慢，一圈，又一圈。「好了。」{a}说完却没松手，{b}也没有提醒。'},
      {label:'嘴硬说一句「还行」',gain:3,text:'「只是还行？」{b}走近一步。{a}败下阵来，从耳朵红到脖子。衬衫后来再没还回来。'}]),
    story('blackout','停电的晚上',60,'整条街忽然黑了。{b}摸索着去找蜡烛，却先摸到了{a}的手。黑暗里，两个人的呼吸都清楚得过分。',[
      {label:'点上蜡烛说心里话',gain:4,text:'烛光很小，刚好照见两张脸。那些白天说不出口的想念，一句一句全说了。'},
      {label:'别点灯，就这样待着',gain:4,text:'来电的时候，没有人去开灯。街坊只听见那扇窗里传来一声很轻的笑。'}]),
    story('trip','山顶民宿',70,'老板抱歉地说只剩一间大床房。{a}看看{b}，{b}看看窗外的星星，嘴角先弯了。',[
      {label:'「那就住下吧」',gain:5,text:'星星看了一半，窗帘就拉上了。退房时老板问睡得好不好，两个人同时咳了一声。'},
      {label:'裹一床被子看星星',gain:4,text:'山风很凉，被子底下很暖。{b}数到第四十七颗就靠着{a}睡着了，{a}一夜没舍得动。'}]),
    story('promise','清晨的钥匙',85,'天刚亮，{b}枕着{a}的手臂，把一把钥匙放进那只掌心：「以后别敲门了。」',[
      {label:'把钥匙收进贴身口袋',gain:5,text:'{a}没说话，只把人搂紧了些。早饭凉了两回，才终于有人想起来吃。'},
      {label:'交换自己的那一把',gain:5,text:'两把钥匙串在同一个扣上，叮的一声。{b}笑着说，这下谁也跑不掉了。'}]),
    story('firsttime','第一次留宿',72,'灯只剩一盏。{b}坐在床沿，手指绕着衣角：「我有点紧张，但是我想和你。」{a}蹲下来，与那双眼睛平视。',[
      {label:'「不急，随时可以停」',gain:6,text:'那一夜很慢，慢到每一步都先问过。第一次并不完美，中间还笑了场，可做完以后，{b}窝在{a}怀里说：「幸好是你。」'},
      {label:'先聊聊彼此喜欢什么',gain:6,text:'越聊声音越低，越聊靠得越近。后来话都用不上了，身体自己记住了答案，一次，又一次。'}]),
    story('hotel','隔音不好的旅馆',80,'薄薄一面墙，隔壁连咳嗽都听得见。{b}偏偏在这时候跨坐到{a}腿上，用气声说：「看你能忍多久。」',[
      {label:'捂住对方的嘴',gain:6,text:'越要安静，就越要命。{b}在{a}掌心里闷闷地哼，床头还是撞了墙。第二天退房，两个人谁都不敢看隔壁。'},
      {label:'把战场挪到浴室',gain:6,text:'水声开到最大，镜子上全是雾，后来多了两只手印。热水用完了，两个人才舍得出来。'}]),
    story('fantasy','说出那个幻想',88,'关了灯，{a}说：「讲一个你从没告诉过别人的幻想。」沉默了很久，{b}贴着耳朵，一口气全说了。',[
      {label:'「那就今晚」',gain:7,text:'陌生人在酒吧搭讪，互报假名，一路装到进门。衣服落地时，{b}先破功喊了真名，之后喊了整整一夜。'},
      {label:'交换自己的幻想',gain:7,text:'两份幻想一对，竟有一半是一样的。那一晚从床上到窗边，再到地毯，天亮时谁都没力气下楼买早饭。'}]),
    story('meng','打烊以后',45,'小酒馆打了烊，孟书仪反锁上门，只留吧台一盏灯：「最后一杯不在酒单上，要不要试？」{p}坐了下来。',[
      {label:'问这杯叫什么',gain:5,text:'「叫明天见。」孟书仪俯身过来，长发扫过{p}的手背，「喝了，可就得天天来。」'},
      {label:'绕进吧台替对方调一杯',gain:5,text:'吧台很窄，转身就会碰到。孟书仪就着{p}的手尝了一口：「太甜了。不过，我喜欢。」'}],'c_mengshuyi'),
    story('xu','只唱给一个人',45,'散场后的舞台上，许兆林抱着吉他，朝{p}招了招手：「有首歌没写完，差最后一句。」',[
      {label:'坐到旁边听',gain:5,text:'唱到最后，许兆林停下来，额头轻轻抵着{p}的：「现在有了。」那一句始终没有唱出声。'},
      {label:'帮忙想最后一句',gain:5,text:'{p}凑到耳边说了几个字。许兆林弹错了一个和弦，红着脸说，就用这句。'}],'c_xuzhaolin'),
    story('he','暗房红灯',45,'暗房里只亮着红灯，相纸上慢慢显出{p}的侧脸，一张，又一张。何明轩轻声说：「被你发现了。」',[
      {label:'问到底拍了多少张',gain:5,text:'「从认识那天起，每天一张。」红光里，何明轩的影子慢慢和{p}的叠在了一起。'},
      {label:'拿起相机反拍一张',gain:5,text:'快门响时两个人离得太近，照片全糊了。何明轩却说，这是他最好的一张。'}],'c_hemingxuan'),
    story('lu','十指沾泥',45,'拉坯机缓缓转着，陆清禾从身后环过来，带着{p}的手往上提：「别急，跟着我。」',[
      {label:'顺着对方的力道',gain:5,text:'泥坯越长越高，两双手早就分不清是谁的。杯子最后歪了，陆清禾说，歪的才舍不得卖。'},
      {label:'故意弄歪它',gain:5,text:'陆清禾识破了，用沾泥的指尖点了点{p}的鼻尖：「想多学一会儿，可以直说。」'}],'c_luqinghe'),
    story('jiang','凌晨四点的蒸汽',45,'天还没亮，铺子里全是白茫茫的蒸汽。江曼青挽着袖子揉面，回头冲{p}一笑：「站那么远做什么，怕我吃了你？」',[
      {label:'过去帮忙系围裙',gain:5,text:'带子绕过腰，打了个很慢的结。江曼青低声说：「系这么紧，是不打算让我跑了？」'},
      {label:'替对方擦掉脸上的面粉',gain:5,text:'面粉没擦净，{p}的手却被按住了。第一笼包子蒸过了头，那天开门晚了一刻钟。'}],'c_jiangmanqing'),
    story('duan','岸边的外套',45,'夜里收了队，段洪波把外套披到{p}肩上，衣服还带着体温：「江风凉，靠过来点。」',[
      {label:'靠到肩上',gain:5,text:'段洪波救过那么多人，这会儿却紧张得坐得笔直。过了很久，手才轻轻落在{p}腰侧。'},
      {label:'把外套分一半回去',gain:5,text:'一件外套裹住两个人。段洪波低笑：「这样我今晚更不想回去了。」'}],'c_duanhongbo')
  ]);
  const SEX=new Set(['love','lead','newplay','again','firsttime','hotel','fantasy']);
  const grown=p=>Boolean(p?.id&&window.A5AdultDesk?.ageOk(p)&&!p.dead&&!p.deceased&&p.status!=='arrested'&&!p.arrested);
  const DAILY=3,fill=(t,v)=>t.replace(/\{([abp])\}/g,(_,k)=>v[k]);
  const E=()=>window.GameEngine,X=()=>window.A5NightScenes;
  const enabled=e=>Boolean(window.HouseholdRelations?.adults(e));
  const clamp=n=>Math.max(0,Math.min(100,Math.round(Number(n)||0)));

  function pairs(e){
    const s=e.state,actor=window.N2?.selectedId?.()||'';
    const rows=[...(s.dating||[]).map(row=>({row,kind:'dating'})),
      ...(s.marriages||[]).filter(m=>!e.isMarriageArchived(m)).map(row=>({row,kind:'marriage'}))];
    return rows.filter(({row})=>row?.id&&grown(row.male)&&grown(row.female)&&(!actor||[row.male.id,row.female.id].includes(actor)))
      .map(({row,kind})=>({row,kind,id:kind+':'+row.id,
        closeness:clamp(kind==='dating'?row.affection??60:row.satisfaction??60)}));
  }
  function blocked(e,c){
    const {row,kind}=c,people=[row.male,row.female];
    if(!enabled(e))return '尚未开启成人剧情。';
    if(!people.every(grown))return '双方须年满 18 岁，且不能是在读中学生。';
    if(window.FamilyLife?.related(e,row.male.id,row.female.id))return '存在亲缘限制，不能进行亲密互动。';
    if(row.forced)return '受压婚姻不能进行亲密互动。';
    if(people.some(p=>window.TodayPressure?.blocked?.(e,p)??p.countyHouseholdPressure))return '有一方仍受外部压力，今天不合适。';
    if(people.some(p=>p.privateDailyIntimacyPreference===false||p.n2RelationshipPreference===false)||
      Object.values(row.spouseIntimacyPrefs||{}).includes('no'))return '有一方目前不愿意，请尊重对方的意思。';
    const until=kind==='marriage'?window.M3PartnerInvites?.spaceUntil?.(row,e.state.day):0;
    return until?'双方约定的留白期到第 '+until+' 天。':'';
  }
  const sexBlocked=(e,c)=>window.M386ExperienceDetails?.healthBlock?.(e,[c.row.male,c.row.female],{confirmLow:true})||'';
  const record=(e,id)=>{
    const r=e.state.m3Moments?.[id];
    return {done:Array.isArray(r?.done)?r.done:[],used:r?.day===e.state.day&&Array.isArray(r?.used)?r.used:[],count:Number(r?.count)||0,
      game:r?.game?.day===e.state.day&&Array.isArray(r.game.answers)?r.game:null};
  };
  const storiesFor=c=>STORIES.filter(x=>!x.who||[c.row.male.id,c.row.female.id].includes(x.who));
  const names=(c,x)=>({a:c.row.male.name,b:c.row.female.name,p:x?.who===c.row.male.id?c.row.female.name:c.row.male.name});

  // 每对每天 3 次；同一互动当天不重复，每章剧情只能走一遍。
  function perform(e,pairId,kind,key,choice=0){
    const c=pairs(e).find(x=>x.id===pairId);
    if(!c)return {ok:false,msg:'没有找到这对成年伴侣。'};
    const why=blocked(e,c);if(why)return {ok:false,msg:why};
    const r=record(e,pairId);
    const item=kind==='story'?storiesFor(c).find(x=>x.id===key):ACTIONS.find(x=>x.id===key);
    const pick=kind==='story'?item?.choices[choice]:item;
    if(!item||!pick)return {ok:false,msg:'没有找到这项内容。'};
    if(c.closeness<item.need)return {ok:false,msg:'两人还没到这一步，亲密度需达到 '+item.need+'。'};
    if(kind==='story'?r.done.includes(key):r.used.includes(key))return {ok:false,msg:kind==='story'?'这一章已经发生过了。':'今天已经有过了，明天再来。'};
    if(r.used.length>=DAILY)return {ok:false,msg:'今晚到此为止，明天再继续。'};
    const sex=SEX.has(key),unfit=sex?sexBlocked(e,c):'';if(unfit)return {ok:false,msg:unfit};
    return e.commitGameplay('relationship','adultMoment',()=>{
      if(sex&&!window.PrivateHistory.record(e,c.row))throw Error('这次没有记录成功，请稍后再试。');
      const s=e.state,field=c.kind==='dating'?'affection':'satisfaction',next=clamp(c.closeness+pick.gain),gain=next-c.closeness;
      c.row[field]=next;
      s.m3Moments={...s.m3Moments,[pairId]:{...s.m3Moments?.[pairId],day:s.day,used:[...r.used,key],done:kind==='story'?[...r.done,key]:r.done,count:r.count+1,...(X()?{scenes:X().addScene(e,pairId,X().sceneFor(key))}:{})}};
      e.saveGame();
      return {ok:true,gain,scene:X()?.sceneFor(key),text:fill(Array.isArray(pick.text)?pick.text[s.day%pick.text.length]:pick.text,names(c,item)),
        msg:(c.kind==='dating'?'感情度':'满意度')+' +'+gain+'（当前 '+next+'）'+(sex?' · 双方各 +1 次':'')};
    });
  }

  const hash=t=>{let h=2166136261;for(const ch of String(t))h=Math.imul(h^ch.codePointAt(0),16777619)>>>0;return h;};
  const order=(list,seed)=>list.map((x,i)=>[hash(seed+':'+i),i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(([,i])=>i);
  // 当天这对伴侣的三回合题目与选项顺序固定，重开页面也不会换题。
  function gameView(e,c,key){
    const game=GAMES.find(g=>g.id===key);if(!game)return null;
    const seed=[c.id,e.state.day,key].join(':'),v=names(c),answers=record(e,c.id).game?.key===key?record(e,c.id).game.answers:[];
    const rounds=order(game.rounds,seed).slice(0,3).map((i,n)=>{
      const q=game.rounds[i],seq=order(q.options,seed+':'+n);
      return {tell:fill(q.tell,v),options:seq.map(k=>fill(q.options[k],v)),good:seq.indexOf(0)};
    });
    const score=answers.filter((x,i)=>x===rounds[i]?.good).length;
    return {game,rounds,answers,score,over:answers.length>=3};
  }
  // 每回合作答即存档；第三回合结算。每对每天只玩一局。
  function play(e,pairId,key,choice){
    const c=pairs(e).find(x=>x.id===pairId);
    if(!c)return {ok:false,msg:'没有找到这对成年伴侣。'};
    const why=blocked(e,c);if(why)return {ok:false,msg:why};
    const g=GAMES.find(x=>x.id===key),now=record(e,pairId).game;
    if(!g||![0,1,2].includes(choice))return {ok:false,msg:'没有找到这项内容。'};
    if(c.closeness<g.need)return {ok:false,msg:'两人还没到这一步，亲密度需达到 '+g.need+'。'};
    if(now&&now.key!==key)return {ok:false,msg:'今天已经选了另一个游戏，明天再换。'};
    const view=gameView(e,c,key);
    if(view.over)return {ok:false,msg:'今天这局已经玩完了，明天再来。'};
    const n=view.answers.length,right=view.rounds[n].good===choice,answers=[...view.answers,choice],over=answers.length===3,score=view.score+(right?1:0);
    return e.commitGameplay('relationship','adultGame',()=>{
      const s=e.state,field=c.kind==='dating'?'affection':'satisfaction',next=clamp(c.closeness+(over?GAME_GAIN[score]:0)),gain=next-c.closeness;
      if(over)c.row[field]=next;
      s.m3Moments={...s.m3Moments,[pairId]:{...s.m3Moments?.[pairId],game:{day:s.day,key,answers}}};
      e.saveGame();
      return {ok:true,right,over,score,gain,text:(right?'猜中了！':'没猜中，对方想的是「'+view.rounds[n].options[view.rounds[n].good]+'」。')+(over?fill(ENDINGS[score],names(c)):''),
        msg:over?'猜中 '+score+' / 3 · '+(c.kind==='dating'?'感情度':'满意度')+' +'+gain+'（当前 '+next+'）':'第 '+answers.length+' / 3 回合'};
    });
  }

  let selected='',last=null,openGame='',part='flirt',storyFilter='all';
  const PARTS=[['flirt','调情'],['night','深夜'],['game','小游戏'],['story','剧情'],['serial','长篇'],['album','画册']];
  const face=p=>{try{return window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true,ignoreDivorce:true});}catch{return '';}};
  const pipsMarkup=(used,total)=>'<div class="a5m-pips" aria-label="今晚余次"><span>今晚余次 '+Math.max(0,total-used)+' / '+total+'</span><i>'+Array.from({length:total},(_,i)=>'<b class="'+(i<used?'is-used':'is-left')+'"></b>').join('')+'</i></div>';
  // 夜话与邂逅共用的双人头图：左右头像、中间数值、下方进度条。
  function banner(a,b,label,value,note){
    const esc=x=>window.GameUI.escapeAttr(String(x)),one=p=>'<figure><span class="a5m-face">'+face(p)+'</span><figcaption>'+esc(p.name)+'<small>'+esc(p.age+' 岁')+'</small></figcaption></figure>';
    return '<div class="a5m-pair">'+one(a)+'<div class="a5m-heart"><small>'+label+'</small><strong>'+value+'</strong><i role="presentation"><b style="width:'+value+'%"></b></i></div>'+one(b)+'</div><p class="a5m-note">'+esc(note)+'</p>';
  }
  const resultMarkup=x=>{const esc=v=>window.GameUI.escapeAttr(String(v));return x?'<div class="a5m-result" role="status">'+(x.scene&&X()?X().art(x.scene):'')+'<p>'+esc(x.text)+'</p>'+(x.msg?'<small>'+esc(x.msg)+'</small>':'')+'</div>':'';};
  function renderPairs(body){
    const e=E(),ui=window.GameUI,esc=x=>ui.escapeAttr(String(x)),list=pairs(e);
    if(!list.length){
      body.innerHTML='<section class="a5m-card" id="m3249Moments"><h3>还没有伴侣</h3><p>交往中或已婚的成年伴侣会出现在这里。单身的人可以先去「邂逅陌生人」。</p></section>';
      return;
    }
    const c=list.find(x=>x.id===selected)||list[0];selected=c.id;
    const r=record(e,c.id),why=blocked(e,c),left=Math.max(0,DAILY-r.used.length),v=names(c),unfit=why?'':sexBlocked(e,c);
    const canAct=(x,used)=>!(why||left<1||used||c.closeness<x.need||(unfit&&SEX.has(x.id)));
    const off=(x,used)=>canAct(x,used)?'':' disabled';
    const note=(x,used)=>used?'今天已有过':c.closeness<x.need?'亲密度 '+x.need+' 解锁':'+'+x.gain+(SEX.has(x.id)?' · 各记 1 次':'');
    const acts=rows=>{
      const avail=rows.filter(x=>canAct(x,r.used.includes(x.id)));
      const bar=avail.length?'<div class="a5m-quickbar"><span>当前可进行 <strong>'+avail.length+'</strong> / '+rows.length+' 项</span><button type="button" class="btn-subtle" data-m3249-rand="'+(rows[0]?.bed?'night':'flirt')+'">随缘来一次</button></div>':'';
      return bar+'<div class="a5m-grid">'+rows.map(x=>{const u=r.used.includes(x.id);
        return '<button type="button" class="a5m-tile" data-m3249-act="'+x.id+'"'+off(x,u)+'><strong>'+esc(x.name)+'</strong><small>'+esc(note(x,u))+'</small></button>';}).join('')+'</div>';
    };
    const playing=r.game&&gameView(e,c,r.game.key),opened=playing||(openGame&&gameView(e,c,openGame));
    const gameDots=g=>'<div class="a5-step-dots" aria-label="游戏进度">'+[0,1,2].map(i=>'<span class="'+(i<g.answers.length?'is-done':(!g.over&&i===g.answers.length?'is-now':''))+'">'+(i+1)+'</span>').join('')+'</div>';
    const stories=storiesFor(c),doneStories=stories.filter(x=>r.done.includes(x.id)).length,openStories=stories.filter(x=>!r.done.includes(x.id)&&c.closeness>=x.need).length,storyPct=stories.length?Math.round(doneStories*100/stories.length):0;
    const panels={
      flirt:()=>acts(ACTIONS.filter(x=>!x.bed)),
      night:()=>'<p class="a5m-note">双方自愿、已做好措施，不会怀孕。标着「各记 1 次」的会计入两人的次数，也会消耗健康与整洁。</p>'+(unfit?'<p class="a5m-why">'+esc(unfit)+'</p>':'')+acts(ACTIONS.filter(x=>x.bed)),
      game:()=>'<div id="m3250Games"><p class="a5m-note">每天一局，三回合，最多 +'+GAME_GAIN[3]+'。看对方的神态，猜心里想的是哪一个。</p>'+
        (playing?'':'<div class="a5m-grid">'+GAMES.map(g=>'<button type="button" class="a5m-tile" data-m3250-open="'+g.id+'" aria-pressed="'+(openGame===g.id)+'"'+(why||c.closeness<g.need?' disabled':'')+'><strong>'+esc(g.name)+'</strong><small>'+(c.closeness<g.need?'亲密度 '+g.need+' 解锁':'三回合')+'</small></button>').join('')+'</div>')+
        (opened&&(playing||!why&&c.closeness>=opened.game.need)?'<section class="a5m-card"><div class="a5-fish-stage"><h3>'+esc(opened.game.name)+'</h3>'+gameDots(opened)+'</div><p>'+esc(fill(opened.game.desc,v))+'</p>'+
          (opened.over?'<p>今天这局已玩完，猜中 '+opened.score+' / 3。</p>':'<p><strong>第 '+(opened.answers.length+1)+' / 3 回合</strong> · '+esc(opened.rounds[opened.answers.length].tell)+'</p><div class="a5m-choices">'+
            opened.rounds[opened.answers.length].options.map((x,i)=>'<button type="button" class="btn-subtle" data-m3250-play="'+opened.game.id+'" data-choice="'+i+'"'+(why?' disabled':'')+'>'+esc(x)+'</button>').join('')+'</div>')+'</section>':'')+'</div>'+(X()?.diceMarkup(e,c)||''),
      serial:()=>X()?.serialMarkup(e,c)||'',
      album:()=>X()?.albumMarkup(e,c)||'',
      story:()=>{
        const shown=[...stories].filter(x=>storyFilter==='all'||(storyFilter==='open'?!r.done.includes(x.id)&&c.closeness>=x.need:r.done.includes(x.id))).sort((x,y)=>r.done.includes(x.id)-r.done.includes(y.id)||x.need-y.need);
        return '<div class="a5m-prog"><div class="a5m-prog-head"><span>剧情进度 · 已发生 '+doneStories+' / '+stories.length+' 章</span><strong>'+storyPct+'%</strong></div><i role="presentation"><b style="width:'+storyPct+'%"></b></i></div>'+
          '<div class="a5m-sfilters" role="group" aria-label="剧情筛选">'+[['all','全部 '+stories.length],['open','可进行 '+openStories],['done','已完成 '+doneStories]].map(([k,lbl])=>'<button type="button" class="btn-subtle" data-m3249-sfilter="'+k+'" aria-pressed="'+(storyFilter===k)+'">'+lbl+'</button>').join('')+'</div>'+
          (shown.length?shown.map(x=>{
            const done=r.done.includes(x.id),open=!done&&c.closeness>=x.need;
            return '<article class="a5m-story'+(open?' is-open':'')+'"><header><strong>'+esc(x.title)+(x.who?' · 专属':'')+'</strong><small>'+(done?'已发生':open?(SEX.has(x.id)?'各记 1 次':'可进行'):'亲密度 '+x.need+' 解锁')+'</small></header>'+
              (open?'<p>'+esc(fill(x.text,names(c,x)))+'</p><div class="a5m-choices">'+x.choices.map((q,i)=>'<button type="button" class="btn-subtle" data-m3249-story="'+x.id+'" data-choice="'+i+'"'+off(x,false)+'>'+esc(q.label)+'</button>').join('')+'</div>':'')+'</article>';
          }).join(''):'<p class="a5m-note">当前筛选下暂无章节。</p>');
      }
    };
    body.innerHTML='<div class="a5m-wrap" id="m3249Moments"><section class="a5m-hero">'+
      (list.length>1?'<label class="a5m-pick">伴侣<select id="m3249Pair">'+list.map(x=>'<option value="'+esc(x.id)+'"'+(x===c?' selected':'')+'>'+esc(x.row.male.name+' × '+x.row.female.name+(x.kind==='dating'?' · 交往中':' · 夫妻'))+'</option>').join('')+'</select></label>':'')+
      banner(c.row.male,c.row.female,'亲密度',c.closeness,(c.kind==='dating'?'交往中':'夫妻')+' · 累计夜话 '+r.count+' 次')+
      pipsMarkup(r.used.length,DAILY)+
      (why?'<p class="a5m-why">'+esc(why)+'</p>':'')+'</section>'+resultMarkup(last&&last.id===c.id?last:null)+
      '<div class="a5m-seg" role="group" aria-label="夜话内容">'+PARTS.map(([id,name])=>'<button type="button" data-a5m-part="'+id+'" aria-pressed="'+(part===id)+'">'+name+'</button>').join('')+'</div>'+panels[part]()+'</div>';
    const run=(kind,key,choice)=>show(kind==='game'?play(e,c.id,key,choice):perform(e,c.id,kind,key,choice));
    const show=out=>{
      last={id:c.id,scene:out.ok?out.scene:'',text:out.ok?out.text:out.msg||'没有保存成功，请重试。',msg:out.ok?out.msg:''};
      renderPairs(body);if(out.ok)ui.renderAll?.();
      body.querySelector('.a5m-result')?.scrollIntoView({block:'nearest'});
    };
    X()?.bind(body,e,c,show,()=>renderPairs(body));
    const choose=body.querySelector('#m3249Pair');
    if(choose)choose.onchange=ev=>{selected=ev.target.value;last=null;openGame='';renderPairs(body);};
    body.querySelectorAll('[data-a5m-part]').forEach(b=>b.onclick=()=>{part=b.dataset.a5mPart;last=null;renderPairs(body);});
    body.querySelectorAll('[data-m3249-sfilter]').forEach(b=>b.onclick=()=>{storyFilter=b.dataset.m3249Sfilter;renderPairs(body);});
    body.querySelectorAll('[data-m3249-rand]').forEach(b=>b.onclick=()=>{
      const pool=ACTIONS.filter(x=>(b.dataset.m3249Rand==='night'?Boolean(x.bed):!x.bed)&&canAct(x,r.used.includes(x.id)));
      if(pool.length)run('action',pool[Math.floor(Math.random()*pool.length)].id);
    });
    body.querySelectorAll('[data-m3250-open]').forEach(b=>b.onclick=()=>{openGame=b.dataset.m3250Open;renderPairs(body);});
    body.querySelectorAll('[data-m3250-play]').forEach(b=>b.onclick=()=>run('game',b.dataset.m3250Play,Number(b.dataset.choice)));
    body.querySelectorAll('[data-m3249-act]').forEach(b=>b.onclick=()=>run('action',b.dataset.m3249Act));
    body.querySelectorAll('[data-m3249-story]').forEach(b=>b.onclick=()=>run('story',b.dataset.m3249Story,Number(b.dataset.choice)));
  }
  let mode='';
  window.A5View?.onChange(()=>{mode='';selected='';last=null;openGame='';part='flirt';storyFilter='all';});
  function render(body){
    window.A5View?.guard(body,()=>!window.N2?.selectedId?.()||grown(window.N2.actor()),event=>{
      const tab=event.target.closest('[data-a5m-part]')?.dataset.a5mPart;
      if(event.type!=='click'||!enabled(E())||!PARTS.some(([id])=>id===tab))return false;
      mode='pairs';part=tab;last=null;openGame='';
      render(body);
      return true;
    });
    const e=E(),actor=window.N2?.actor?.();
    if(window.N2?.selectedId?.()&&!grown(actor)){
      body.innerHTML='<section class="a5m-card" id="m3249Moments"><h3>夜话</h3><p>这个人物还不能使用夜话。</p></section>';return;
    }
    if(!enabled(e)){
      body.innerHTML='<section class="a5m-card" id="m3249Moments"><h3>夜话</h3><p>成年人的暧昧、性爱与邂逅剧情，仅限 18 岁以上、双方都愿意的人物。</p><button type="button" class="btn-jade" id="m3249Enable">我已成年，开启成人剧情</button></section>';
      body.querySelector('#m3249Enable').onclick=()=>{window.CountyChronicle.setAdults(e,true);render(body);};
      return;
    }
    // 没有伴侣时直接打开邂逅，少走一步。
    const pairCount=pairs(e).length,flingCount=Array.isArray(e.state.m3Flings)?e.state.m3Flings.length:0;
    const now=mode||(pairCount?'pairs':'strangers');
    body.innerHTML='<div class="a5m-seg is-main" role="group" aria-label="夜话类型">'+[['pairs','伴侣'+(pairCount?' ('+pairCount+')':'')],['strangers','邂逅'+(flingCount?' · '+flingCount:'')],['street','街头艳遇'],['show','小剧场']].map(([id,name])=>
      '<button type="button" data-m3251-mode="'+id+'" aria-pressed="'+(now===id)+'">'+name+'</button>').join('')+'</div><div data-m3251-body></div>';
    body.querySelectorAll('[data-m3251-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.m3251Mode;render(body);});
    (now==='pairs'?renderPairs:now==='street'?window.A5StreetAffairs.render:now==='show'?window.A5StreetShow.render:window.M3Strangers.render)(body.querySelector('[data-m3251-body]'));
  }
  function open(next=''){mode=next;last=null;window.M3Desk.open('moments');}
  window.M3AdultMoments=Object.freeze({ACTIONS,STORIES,GAMES,SEX,grown,banner,pipsMarkup,resultMarkup,pairs,blocked,sexBlocked,perform,gameView,play,render,open});
})();
