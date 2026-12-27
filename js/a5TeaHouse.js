'use strict';
// 茶馆签谜 (A5.33)：每日一签、连签奖励、三道灯谜和两本图鉴。人人可玩，不含成人内容。
// 题目按天固定，不消耗随机数；读取不改存档，只有抽签、答题和用锦囊才写入。
(()=>{
  const FORTUNES = Object.freeze([
    { id: 'f01', code: '第一签', tier: '上上签', tone: 'top', title: '红线逢春', verse: '东风先拂老街槐，千里良缘一线开。', tip: '宜主动梳理名册，多留意同街区单身。', district: '老街巷', money: 320, energy: 8 },
    { id: 'f02', code: '第二签', tier: '上上签', tone: 'top', title: '喜鹊登枝', verse: '晨光未落鹊先鸣，案上红笺自有名。', tip: '宜安排一次轻松约会，顺水推舟更容易。', district: '河滨公园', money: 280, energy: 8 },
    { id: 'f03', code: '第三签', tier: '上签', tone: 'good', title: '双鱼戏水', verse: '浅水清波映并肩，一言合拍胜千言。', tip: '性格契合比排场更重要，先聊日常最稳。', district: '东门菜市', money: 200, energy: 6 },
    { id: 'f04', code: '第四签', tier: '上签', tone: 'good', title: '桂香盈袖', verse: '青石巷口暮色温，笑谈半日意先亲。', tip: '宜做一回牵线复盘，稳住已有关系。', district: '老街巷', money: 200, energy: 6 },
    { id: 'f05', code: '第五签', tier: '上签', tone: 'good', title: '金梭织锦', verse: '细数经纬莫急躁，锦缎成时满堂春。', tip: '给犹豫的双方多一点时间，耐心有回报。', district: '城西工业园', money: 180, energy: 6 },
    { id: 'f06', code: '第六签', tier: '上签', tone: 'good', title: '明灯照巷', verse: '街灯一盏暖归人，小本生财岁岁新。', tip: '留意待办事项，及时处理可少走弯路。', district: '商业街', money: 180, energy: 5 },
    { id: 'f07', code: '第七签', tier: '中吉', tone: 'mid', title: '青梅煮茶', verse: '半盏清茶慢品香，细水长流见真章。', tip: '不求一蹴而就，先把朋友关系铺垫好。', district: '茶楼', money: 140, energy: 5 },
    { id: 'f08', code: '第八签', tier: '中吉', tone: 'mid', title: '柳暗花明', verse: '转角忽闻笑语声，莫辞小步访新邻。', tip: '多去不同街区走走，或许能遇见新面孔。', district: '河滨公园', money: 140, energy: 5 },
    { id: 'f09', code: '第九签', tier: '中吉', tone: 'mid', title: '和风细雨', verse: '润物无声情渐笃，小事用心最动人。', tip: '账本保持宽裕，关键时刻才不慌。', district: '商业街', money: 120, energy: 4 },
    { id: 'f10', code: '第十签', tier: '中吉', tone: 'mid', title: '并蒂微开', verse: '花苞初绽需温护，莫催春风自有时。', tip: '尊重彼此意愿，强扭不如两情相悦。', district: '东门菜市', money: 120, energy: 4 },
    { id: 'f11', code: '第十一签', tier: '平吉', tone: 'calm', title: '守拙安常', verse: '平安二字值千金，静待佳音入小门。', tip: '今日适合整理档案与分组，打好基础。', district: '事务所', money: 100, energy: 4 },
    { id: 'f12', code: '第十二签', tier: '平吉', tone: 'calm', title: '松烟墨暖', verse: '案头清净心自宽，明日红丝更好牵。', tip: '早些收工歇息，蓄力迎接明天的新委托。', district: '事务所', money: 80, energy: 3 },
    { id: 'f13', code: '第十三签', tier: '上上签', tone: 'top', title: '花灯引路', verse: '灯市千盏照归途，回眸便是意中人。', tip: '适合带双方去热闹处走走，人多反而不拘束。', district: '老街巷', money: 300, energy: 8 },
    { id: 'f14', code: '第十四签', tier: '上上签', tone: 'top', title: '同心结成', verse: '红绳绕指结双环，不紧不松恰正好。', tip: '关系已稳的几对，可以聊聊定亲的事。', district: '事务所', money: 280, energy: 8 },
    { id: 'f15', code: '第十五签', tier: '上签', tone: 'good', title: '春江泛舟', verse: '一篙撑破春江绿，两岸桃花逐水来。', tip: '先从共同爱好聊起，话题自然会来。', district: '河滨公园', money: 200, energy: 6 },
    { id: 'f16', code: '第十六签', tier: '上签', tone: 'good', title: '书香留座', verse: '旧书摊前同驻足，一页未翻已识君。', tip: '读书看戏的安排，比大排场更能见真性情。', district: '老街巷', money: 200, energy: 6 },
    { id: 'f17', code: '第十七签', tier: '上签', tone: 'good', title: '炊烟相唤', verse: '人间最暖是炊烟，一粥一饭话当年。', tip: '回访一户婚后家庭，听听他们的近况。', district: '东门菜市', money: 180, energy: 6 },
    { id: 'f18', code: '第十八签', tier: '上签', tone: 'good', title: '金风送爽', verse: '秋风不扰有心人，稻熟时节信自真。', tip: '守时守约最加分，提前确认见面时间。', district: '城西工业园', money: 180, energy: 5 },
    { id: 'f19', code: '第十九签', tier: '中吉', tone: 'mid', title: '檐下听雨', verse: '一檐细雨慢慢落，半日闲谈渐渐亲。', tip: '雨天不必改期，换个室内去处就好。', district: '茶楼', money: 140, energy: 5 },
    { id: 'f20', code: '第二十签', tier: '中吉', tone: 'mid', title: '石桥待月', verse: '桥头且等云移过，月到中天影自圆。', tip: '暂时没回音也别催，给对方留些余地。', district: '河滨公园', money: 140, energy: 5 },
    { id: 'f21', code: '第二十一签', tier: '中吉', tone: 'mid', title: '新竹出墙', verse: '新竹一夜高三尺，不负平时细浇培。', tip: '手艺和口才都要常练，今天宜进修。', district: '事务所', money: 120, energy: 4 },
    { id: 'f22', code: '第二十二签', tier: '中吉', tone: 'mid', title: '巷口卖花', verse: '一担春色沿街唤，谁家窗内笑声来。', tip: '去街上走走，留意新搬来的邻居。', district: '商业街', money: 120, energy: 4 },
    { id: 'f23', code: '第二十三签', tier: '平吉', tone: 'calm', title: '闭门整册', verse: '旧册新添三两笔，来年翻看尽是缘。', tip: '把会员分组和星标理一理，牵线更快。', district: '事务所', money: 100, energy: 4 },
    { id: 'f24', code: '第二十四签', tier: '平吉', tone: 'calm', title: '温酒待雪', verse: '炉火温酒待初雪，知己来时夜未深。', tip: '今天不求成单，陪老会员说说话也好。', district: '茶楼', money: 100, energy: 4 }
  ]);
  const RIDDLES = Object.freeze([
    { id: 'r01', cat: '婚俗', q: '红丝一线牵两端，莫问千山万水远（打一传统称谓）', opts: ['月老', '账房', '木匠', '更夫'], ans: 0, note: '传说月老以红绳系足，促成良缘。' },
    { id: 'r02', cat: '风物', q: '青石巷口热气腾，一盏清香话平生（打一临江去处）', opts: ['茶楼', '当铺', '铁匠铺', '渡口'], ans: 0, note: '县城里谈心相亲，常约在茶楼喝一壶热茶。' },
    { id: 'r03', cat: '字谜', q: '一口咬掉牛尾巴（打一字）', opts: ['告', '午', '先', '牛'], ans: 0, note: '「牛」去尾与「口」相合为「告」。' },
    { id: 'r04', cat: '婚俗', q: '两家喜帖换着看，先定日子再办宴（打一习俗）', opts: ['合八字择期', '赶集', '修桥', '拜师'], ans: 0, note: '定亲后通常会择吉日筹备婚宴。' },
    { id: 'r05', cat: '成语', q: '同船共济不相弃，风波过后更相亲（打一成语）', opts: ['风雨同舟', '刻舟求剑', '画蛇添足', '掩耳盗铃'], ans: 0, note: '比喻伴侣共同面对难关。' },
    { id: 'r06', cat: '字谜', q: '两人并肩土上坐（打一字）', opts: ['坐', '从', '双', '伙'], ans: 0, note: '两「人」一「土」，正是「坐」字。' },
    { id: 'r07', cat: '风物', q: '清晨吆喝声不断，青菜萝卜满篮装（打一去处）', opts: ['东门菜市', '河滨公园', '城西工厂', '夜店'], ans: 0, note: '烟火气最足的东门菜市，早上最热闹。' },
    { id: 'r08', cat: '生活', q: '相处最怕硬撮合，顺其自然最稳妥（打一原则）', opts: ['两情相悦', '强扭瓜甜', '闭门造车', '半途而废'], ans: 0, note: '尊重双方意愿，才能长久安稳。' },
    { id: 'r09', cat: '字谜', q: '亭子少了丁，几字来补上（打一字）', opts: ['高', '亮', '享', '市'], ans: 1, note: '「亭」去「丁」换上「几」，就是「亮」。' },
    { id: 'r10', cat: '婚俗', q: '喜鹊站在梅梢头，一声轻啼报好音（打一寓意）', opts: ['喜上眉梢', '水落石出', '对牛弹琴', '画龙点睛'], ans: 0, note: '「梅」谐音「眉」，寓意喜事临门。' },
    { id: 'r11', cat: '成语', q: '一诺值千金，莫叫真心空等（打一成语）', opts: ['言而有信', '信口开河', '走马观花', '顺手牵羊'], ans: 0, note: '信任是关系中最稳的基石。' },
    { id: 'r12', cat: '字谜', q: '日头落在木梢上（打一字）', opts: ['东', '杲', '杳', '呆'], ans: 1, note: '「日」在「木」上为「杲」，意为明亮；日在木下才是「杳」。' },
    { id: 'r13', cat: '风物', q: '傍晚河风吹柳絮，牵手散步灯影长（打一去处）', opts: ['河滨公园', '仓库', '医馆', '当铺'], ans: 0, note: '河滨公园适合散步聊天、不赶时间。' },
    { id: 'r14', cat: '婚俗', q: '莲子枣子花生桂圆，样样讨个好彩头（打一寓意）', opts: ['早生贵子', '步步高升', '岁岁平安', '五谷丰登'], ans: 0, note: '枣、生、桂、子谐音「早生贵子」。' },
    { id: 'r15', cat: '字谜', q: '有水能养鱼，有土能种庄稼（打一字）', opts: ['也', '青', '主', '巴'], ans: 0, note: '加三点水为「池」，加土为「地」。' },
    { id: 'r16', cat: '生活', q: '遇事先把账理清，急花不如稳留底（打一做法）', opts: ['量入为出', '挥金如土', '寅吃卯粮', '盲目攀比'], ans: 0, note: '无论是小家还是事务所，账本稳健最重要。' },
    { id: 'r17', cat: '成语', q: '细水长流不嫌慢，日久更见人心暖（打一成语）', opts: ['日久见人心', '一见钟情', '急功近利', '朝三暮四'], ans: 0, note: '慢慢了解彼此，关系更经得起考验。' },
    { id: 'r18', cat: '字谜', q: '门里站着一轮月（打一字）', opts: ['闲', '问', '间', '闷'], ans: 0, note: '「閒」是「闲」的旧写法，门中正有一轮月。' },
    { id: 'r19', cat: '婚俗', q: '圆圆满满一盏灯，照亮新家暖融融（打一节俗物）', opts: ['灯笼', '秤杆', '折扇', '竹篮'], ans: 0, note: '节庆灯笼象征团圆与红火。' },
    { id: 'r20', cat: '成语', q: '彼此各退一小步，矛盾很快烟消散（打一成语）', opts: ['互谅互让', '各执一词', '针锋相对', '置之不理'], ans: 0, note: '肯好好沟通和体谅，比争输赢更重要。' },
    { id: 'r21', cat: '字谜', q: '半个月亮挂天边（打一字）', opts: ['胖', '明', '朗', '期'], ans: 0, note: '「半」与「月」相合为「胖」。' },
    { id: 'r22', cat: '风物', q: '青砖老墙苔痕浅，旧事新茶慢慢谈（打一去处）', opts: ['老街巷', '车站', '工地', '停车场'], ans: 0, note: '老街巷保留着临江最久远的故事。' },
    { id: 'r23', cat: '生活', q: '闲来读懂眉间意，不必事事等开口（打一成语）', opts: ['心有灵犀', '各奔东西', '半信半疑', '敷衍了事'], ans: 0, note: '默契是在日常相处里一点点攒出来的。' },
    { id: 'r24', cat: '字谜', q: '十张口，一颗心（打一字）', opts: ['思', '田', '古', '叶'], ans: 0, note: '「十」与「口」合为「田」，下加「心」成「思」。' },
    { id: 'r25', cat: '字谜', q: '一加一（打一字，不是二）', opts: ['王', '三', '土', '干'], ans: 0, note: '「一」「十」「一」叠起来，正是「王」字。' },
    { id: 'r26', cat: '字谜', q: '人在草木中（打一字）', opts: ['茶', '苏', '荣', '菜'], ans: 0, note: '草字头、人、木相叠，就是「茶」。' },
    { id: 'r27', cat: '字谜', q: '千里相逢（打一字）', opts: ['重', '量', '野', '童'], ans: 0, note: '「千」与「里」相叠成「重」。' },
    { id: 'r28', cat: '字谜', q: '有人是他，有马能驰（打一字）', opts: ['也', '它', '包', '可'], ans: 0, note: '加「亻」为「他」，加「马」为「驰」。' },
    { id: 'r29', cat: '字谜', q: '女子并肩站（打一字）', opts: ['好', '妙', '安', '如'], ans: 0, note: '「女」与「子」相合为「好」。' },
    { id: 'r30', cat: '字谜', q: '日月同辉（打一字）', opts: ['明', '朋', '昌', '晶'], ans: 0, note: '「日」「月」并列为「明」。' },
    { id: 'r31', cat: '字谜', q: '三人同日来（打一字）', opts: ['春', '众', '晶', '旦'], ans: 0, note: '「三」「人」「日」相叠为「春」。' },
    { id: 'r32', cat: '字谜', q: '山上还有山（打一字）', opts: ['出', '岗', '峰', '岩'], ans: 0, note: '两「山」相叠，形似「出」字。' },
    { id: 'r33', cat: '字谜', q: '太阳西边下，月亮东边挂（打一字）', opts: ['明', '阴', '朗', '胆'], ans: 0, note: '左（西）为「日」，右（东）为「月」，合为「明」。' },
    { id: 'r34', cat: '字谜', q: '十月十日聚一堂（打一字）', opts: ['朝', '明', '胡', '萌'], ans: 0, note: '「十」「日」「十」「月」拼起来就是「朝」。' },
    { id: 'r35', cat: '字谜', q: '心里有个你（打一字）', opts: ['您', '想', '念', '意'], ans: 0, note: '「你」在「心」上，就是「您」。' },
    { id: 'r36', cat: '字谜', q: '田里出力气（打一字）', opts: ['男', '界', '畜', '留'], ans: 0, note: '「田」下加「力」为「男」。' },
    { id: 'r37', cat: '成语', q: '两个人只用一双筷子的恩爱（打一成语）', opts: ['举案齐眉', '一日三餐', '津津有味', '狼吞虎咽'], ans: 0, note: '夫妻相敬相爱，称「举案齐眉」。' },
    { id: 'r38', cat: '成语', q: '青梅树下骑竹马（打一成语）', opts: ['青梅竹马', '望梅止渴', '胸有成竹', '马到成功'], ans: 0, note: '形容从小相识、天真无邪的情谊。' },
    { id: 'r39', cat: '成语', q: '头发白了还牵手（打一成语）', opts: ['白头偕老', '白手起家', '老当益壮', '头重脚轻'], ans: 0, note: '夫妻相伴到老，称「白头偕老」。' },
    { id: 'r40', cat: '成语', q: '乌鸦停在自家屋顶也好看（打一成语）', opts: ['爱屋及乌', '鸦雀无声', '乌合之众', '家喻户晓'], ans: 0, note: '因爱一个人而连带喜爱相关的事物。' },
    { id: 'r41', cat: '成语', q: '破了的镜子又合成一面（打一成语）', opts: ['破镜重圆', '镜花水月', '明镜高悬', '支离破碎'], ans: 0, note: '比喻夫妻失散或决裂后重新团聚。' },
    { id: 'r42', cat: '成语', q: '一个巴掌拍不响，两颗心儿一起跳（打一成语）', opts: ['心心相印', '孤掌难鸣', '心灰意冷', '拍手称快'], ans: 0, note: '彼此心意相通，称「心心相印」。' },
    { id: 'r43', cat: '成语', q: '客人来了像回家（打一成语）', opts: ['宾至如归', '反客为主', '四海为家', '不速之客'], ans: 0, note: '招待周到，客人感到像回到家一样。' },
    { id: 'r44', cat: '成语', q: '守约不改千斤重（打一成语）', opts: ['一诺千金', '千钧一发', '一刻千金', '日进斗金'], ans: 0, note: '答应的事绝不更改，称「一诺千金」。' },
    { id: 'r45', cat: '婚俗', q: '新娘出门一方红，遮住娇颜等人掀（打一物）', opts: ['红盖头', '红包', '红灯笼', '红地毯'], ans: 0, note: '传统婚礼上，新郎用秤杆挑起红盖头。' },
    { id: 'r46', cat: '婚俗', q: '两杯酒，手臂绕，喝完便是一家人（打一婚俗）', opts: ['交杯酒', '敬茶', '回门', '闹洞房'], ans: 0, note: '新人交臂同饮，寓意从此同甘共苦。' },
    { id: 'r47', cat: '婚俗', q: '嫁出三天回娘家（打一婚俗）', opts: ['回门', '提亲', '过大礼', '抓周'], ans: 0, note: '婚后第三天新人回娘家，俗称「回门」。' },
    { id: 'r48', cat: '婚俗', q: '双喜并肩贴窗上（打一物）', opts: ['囍字剪纸', '对联', '年画', '门神'], ans: 0, note: '「囍」字成双，婚房里最常见。' },
    { id: 'r49', cat: '婚俗', q: '男方登门带厚礼，两家亲事初说定（打一婚俗）', opts: ['提亲', '拜年', '满月酒', '回门'], ans: 0, note: '男方请媒人或长辈上门说亲，称「提亲」。' },
    { id: 'r50', cat: '婚俗', q: '秤杆挑开红布，讨个什么彩头（打一寓意）', opts: ['称心如意', '步步高升', '五谷丰登', '金榜题名'], ans: 0, note: '「秤」谐音「称」，取「称心如意」之意。' },
    { id: 'r51', cat: '风物', q: '水里煮，壶里泡，绿叶翻身满屋香（打一物）', opts: ['茶叶', '紫菜', '荷叶', '薄荷糖'], ans: 0, note: '一壶好茶，是相亲谈话的老搭档。' },
    { id: 'r52', cat: '风物', q: '有脚不走路，有面不洗脸，吃饭全靠它（打一物）', opts: ['桌子', '椅子', '闹钟', '镜子'], ans: 0, note: '桌有「脚」有「面」，一家人围着它吃饭。' },
    { id: 'r53', cat: '风物', q: '身穿红衣，肚里点灯，过节高高挂门前（打一物）', opts: ['灯笼', '鞭炮', '风筝', '春联'], ans: 0, note: '红灯笼一挂，节日就到了。' },
    { id: 'r54', cat: '风物', q: '平时肩并肩，下雨才撑开（打一物）', opts: ['雨伞', '扇子', '帆船', '帐篷'], ans: 0, note: '雨天共撑一把伞，最容易拉近距离。' },
    { id: 'r55', cat: '风物', q: '两姐妹，一样长，酸甜苦辣一起尝（打一物）', opts: ['筷子', '鞋子', '耳环', '手套'], ans: 0, note: '筷子成双，也常被当作新婚礼物。' },
    { id: 'r56', cat: '风物', q: '没有嘴却会报时，没有脚却一直走（打一物）', opts: ['时钟', '日历', '风车', '水车'], ans: 0, note: '赴约看时间，迟到可不好。' },
    { id: 'r57', cat: '生活', q: '初次见面，怎样最容易给人好印象（打一做法）', opts: ['准时赴约', '频频看手机', '只谈收入', '迟到半小时'], ans: 0, note: '守时是对对方最基本的尊重。' },
    { id: 'r58', cat: '生活', q: '对方说「今天不想聊这个」，应该怎么做（打一做法）', opts: ['换个话题', '继续追问', '当场翻脸', '告诉旁人'], ans: 0, note: '尊重边界，信任才会慢慢建立。' },
    { id: 'r59', cat: '生活', q: '两人意见不同，先做什么最好（打一做法）', opts: ['听对方说完', '大声压过去', '摔门离开', '找人评理'], ans: 0, note: '先听清楚，再谈分歧。' },
    { id: 'r60', cat: '生活', q: '婚后家务多，怎么分才长久（打一做法）', opts: ['商量着分担', '全推给对方', '谁输谁做', '放着不管'], ans: 0, note: '一起商量、一起承担，日子才顺。' }
  ]);
  // 每月十五，第三题换成当月节令。
  const FESTIVE = Object.freeze({
    1: { id: 'fest1', cat: '节令 · 春节', q: '守岁钟声一响，长辈递来红纸包（打一物）', opts: ['压岁钱', '请柬', '春联', '年历'], ans: 0, note: '压岁钱寄托着平安长大的祝愿。' },
    2: { id: 'fest2', cat: '节令 · 元宵', q: '圆圆身子白又胖，肚里藏着芝麻糖（打一食物）', opts: ['汤圆', '月饼', '粽子', '青团'], ans: 0, note: '元宵吃汤圆，取团团圆圆之意。' },
    3: { id: 'fest3', cat: '节令 · 上巳', q: '三月三，水边走，踏青祈福会朋友（打一节日）', opts: ['上巳节', '重阳节', '腊八节', '中元节'], ans: 0, note: '农历三月初三是上巳节，古人临水祈福、踏青相会。' },
    4: { id: 'fest4', cat: '节令 · 清明', q: '艾草染得一身绿，清明时节蒸笼香（打一食物）', opts: ['青团', '年糕', '月饼', '饺子'], ans: 0, note: '青团用艾草或麦青汁和面，是清明前后的时令点心。' },
    5: { id: 'fest5', cat: '节令 · 五月', q: '五月二十日，为什么被当作表白日（打一原因）', opts: ['谐音「我爱你」', '是立夏', '是端午', '是满月'], ans: 0, note: '「520」读来近似「我爱你」。' },
    6: { id: 'fest6', cat: '节令 · 端午', q: '有棱有角，绿衣白肉，五月初五才下水（打一食物）', opts: ['粽子', '汤圆', '青团', '馒头'], ans: 0, note: '端午吃粽子、赛龙舟，纪念屈原。' },
    7: { id: 'fest7', cat: '节令 · 七夕', q: '银河两岸遥相望，一年一度过鹊桥（打一对人物）', opts: ['牛郎织女', '梁山伯祝英台', '许仙白娘子', '董永七仙女'], ans: 0, note: '传说七月初七，喜鹊搭桥让牛郎织女相会。' },
    8: { id: 'fest8', cat: '节令 · 中秋', q: '中秋桌上一块饼，圆圆正正寄相思（打一食物）', opts: ['月饼', '烧饼', '煎饼', '油饼'], ans: 0, note: '月饼圆如满月，寓意团圆。' },
    9: { id: 'fest9', cat: '节令 · 重阳', q: '九月初九登高处，遍插什么少一人（打一植物）', opts: ['茱萸', '桂花', '艾草', '菖蒲'], ans: 0, note: '出自王维《九月九日忆山东兄弟》。' },
    10: { id: 'fest10', cat: '节令 · 国庆', q: '十月一日，全国同庆什么（打一节日）', opts: ['国庆节', '劳动节', '建军节', '元旦'], ans: 0, note: '国庆长假也是县城办婚礼最集中的时候。' },
    11: { id: 'fest11', cat: '节令 · 立冬', q: '北风起，锅沸腾，一家围坐涮个够（打一食物）', opts: ['火锅', '凉面', '冰粉', '沙拉'], ans: 0, note: '天冷时围炉吃火锅，最容易聊开。' },
    12: { id: 'fest12', cat: '节令 · 冬至', q: '冬至不端它，冻掉耳朵没人管（打一食物）', opts: ['饺子', '汤包', '粽子', '月饼'], ans: 0, note: '北方有冬至吃饺子的俗语。' }
  });

  const ALL=Object.freeze([...RIDDLES,...Object.values(FESTIVE)]);
  const STREAK=Object.freeze({3:150,7:500}); // 每 7 天一轮
  // 个人钱包按小额发放，免得比上班还划算。
  const PAY=Object.freeze({agency:{fortune:1,each:60,all:120},person:{fortune:.25,each:15,all:30}});
  const E=()=>window.GameEngine,N=()=>window.N2,esc=v=>window.GameUI.escapeAttr(String(v??''));
  function hash(parts){let h=2166136261;const t=JSON.stringify(parts);for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return h>>>0;}
  const mix=h=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^h>>>16)>>>0;};
  // 整套洗一遍再发，一轮内不重复。
  const shuffled=(list,seed)=>list.map((x,i)=>[mix(hash([...seed,i])),i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(([,i])=>list[i]);
  const actorId=()=>N()?.selectedId?.()||'',list=v=>Array.isArray(v)?v:[],num=v=>Math.max(0,Math.floor(Number(v)||0));
  const pay=id=>PAY[id?'person':'agency'],bonusFor=n=>Math.round((STREAK[(n-1)%7+1]||0)*(actorId()?.5:1));

  function view(e=E()){
    const s=e.state,id=actorId(),key=id?'p:'+id:'agency',r=s.a5TeaHouse?.[key]||{},same=r.day===s.day,scope=id||'agency';
    const at=Math.max(0,s.day-1),fortune=shuffled(FORTUNES,['fortune',scope,Math.floor(at/FORTUNES.length)])[at%FORTUNES.length];
    const days=Math.floor(RIDDLES.length/3),from=at%days*3;
    let set=same?list(r.set).map(x=>ALL.find(q=>q.id===x)).filter(Boolean):[];
    if(set.length!==3){
      set=shuffled(RIDDLES,['riddle',scope,Math.floor(at/days)]).slice(from,from+3);
      if(s.dayOfMonth===15&&FESTIVE[s.month])set[2]=FESTIVE[s.month];
    }
    const answers=same&&r.answers&&typeof r.answers==='object'?r.answers:{},drawn=r.lastDraw===s.day;
    return {id,key,day:s.day,drawn,fortune,streak:drawn||r.lastDraw===s.day-1?num(r.streak):0,seen:list(r.seen),
      set,answers,hint:same?r.hint||null:null,answered:set.filter(q=>Object.hasOwn(answers,q.id)).length,
      correct:set.filter(q=>answers[q.id]===q.ans).length,solved:list(r.solved),win:num(r.win),bestWin:num(r.bestWin)};
  }
  // 当前身份的奖金进当前身份的钱包；存盘失败时金额、精力和记录一起回滚。
  function commit(e,v,action,change){
    return e.commitGameplay('charge',action,()=>{
      const out=change(),s=e.state,old=s.a5TeaHouse?.[v.key]||{};
      if(out.money>0){
        if(v.id){if(!N().credit(out.money,v.id,{source:'personal',ledger:'tea75'}))throw Error('暂时无法记入个人钱包。');}
        else{s.money+=out.money;if(s.stats)s.stats.totalIncome=(Number(s.stats.totalIncome)||0)+out.money;}
      }
      let energy=0;
      if(v.id&&out.energy>0){const now=N().getEnergy(v.id),cap=N().energyCap?.(v.id)??100;energy=Math.max(0,Math.min(out.energy,cap-now));if(energy)N().setEnergy(v.id,now+energy);}
      const base={...old,day:v.day,set:v.set.map(q=>q.id),answers:v.answers,hint:v.hint};
      s.a5TeaHouse={...s.a5TeaHouse,[v.key]:{...base,...out.record}};
      if(e.saveGame()===false)throw Error('存档未成功，本次没有记录，请重试。');
      return {ok:true,money:out.money,energy,msg:out.msg+(energy?' · 精力 +'+energy:'')};
    });
  }
  function draw(e=E()){
    const v=view(e);if(v.drawn)return {ok:false,msg:'今天已经抽过签了，明天再来。'};
    const streak=v.streak+1,bonus=bonusFor(streak),money=Math.round(v.fortune.money*pay(v.id).fortune)+bonus;
    return commit(e,v,'teaFortune',()=>({money,energy:v.fortune.energy,record:{lastDraw:v.day,streak,seen:[...new Set([...v.seen,v.fortune.id])]},
      msg:'抽得「'+v.fortune.title+'」· +¥'+money+(bonus?'（含连签 '+streak+' 天奖励 ¥'+bonus+'）':'')}));
  }
  function answer(id,choice,e=E()){
    const v=view(e),q=v.set.find(x=>x.id===id);
    if(!q||!Number.isInteger(choice)||!q.opts[choice])return {ok:false,msg:'没有找到这道灯谜。'};
    if(Object.hasOwn(v.answers,id))return {ok:false,msg:'这道题今天已经答过了。'};
    const right=choice===q.ans,answers={...v.answers,[id]:choice},all=right&&v.set.every(x=>answers[x.id]===x.ans),p=pay(v.id);
    const money=right?p.each+(all?p.all:0):0,win=right?v.win+1:0;
    return commit(e,v,'teaRiddle',()=>({money,energy:right?2:0,record:{answers,win,bestWin:Math.max(v.bestWin,win),solved:right?[...new Set([...v.solved,id])]:v.solved},
      msg:right?'猜中了 · +¥'+p.each+(all?' · 三题全中再得 ¥'+p.all:''):'差一点，谜底是「'+q.opts[q.ans]+'」'}));
  }
  function hint(id,e=E()){
    const v=view(e),q=v.set.find(x=>x.id===id);
    if(!q||Object.hasOwn(v.answers,id))return {ok:false,msg:'这道题不能再用锦囊。'};
    if(v.hint)return {ok:false,msg:'今天的锦囊已经用过了。'};
    const wrong=q.opts.map((_,i)=>i).filter(i=>i!==q.ans),out=wrong[mix(hash(['hint',id,v.day,v.key]))%wrong.length];
    return commit(e,v,'teaHint',()=>({money:0,energy:0,record:{hint:{id,out}},msg:'锦囊排除了「'+q.opts[out]+'」'}));
  }

  let part='fortune',album=false;
  function fortunePanel(v){
    const f=v.fortune,next=v.drawn?v.streak:v.streak+1,mark=(next-1)%7+1;
    const days='<ol class="a5t-days" aria-label="本轮连签">'+[1,2,3,4,5,6,7].map(n=>'<li class="'+(n<mark||n===mark&&v.drawn?'is-done':n===mark?'is-now':'')+'">'+(STREAK[n]?'礼':n)+'</li>').join('')+'</ol>';
    return '<section class="a5t-slip'+(v.drawn?'':' is-closed')+'">'+(v.drawn
      ?'<span class="a5t-tier">'+esc(f.tier)+'</span><h3>'+esc(f.title)+'</h3><p class="a5t-verse">'+esc(f.verse).replace('，','，<br>')+'</p><p>'+esc(f.tip)+'</p><small>'+esc(f.code)+' · 明天可再抽一支</small>'
      :'<span class="a5t-tube" aria-hidden="true">签</span><h3>今日还没抽签</h3><p>每天一支，附一份小吉礼。</p><button type="button" class="btn-primary" data-a5t-draw>摇一支签</button>')+'</section>'+
      '<section class="a5m-card"><h3>连签 '+v.streak+' 天</h3>'+days+'<p class="a5m-note">每 7 天一轮，第 3 天多得 ¥'+bonusFor(3)+'，第 7 天多得 ¥'+bonusFor(7)+'。断签从头算。</p></section>';
  }
  function riddlePanel(v){
    const p=pay(v.id);
    return '<p class="a5m-note">今日猜中 '+v.correct+' / 3 · 连中 '+v.win+'（最高 '+v.bestWin+'）。每题 ¥'+p.each+'，三题全中再得 ¥'+p.all+'。</p>'+v.set.map((q,i)=>{
      const done=Object.hasOwn(v.answers,q.id),mine=v.answers[q.id],opts=shuffled(q.opts.map((text,k)=>({text,k})),['opts',q.id,v.day,v.key]);
      return '<article class="a5m-card a5t-riddle"><header><strong>第 '+(i+1)+' 题 · '+esc(q.cat)+'</strong>'+(done?'<span class="a5t-mark'+(mine===q.ans?' is-right':'')+'">'+(mine===q.ans?'猜中':'未中')+'</span>':v.hint?'':'<button type="button" class="btn-subtle" data-a5t-hint="'+esc(q.id)+'">用锦囊</button>')+'</header><p class="a5t-q">'+esc(q.q)+'</p><div class="a5t-opts">'+
        opts.map(({text,k})=>{const out=v.hint?.id===q.id&&v.hint.out===k;return '<button type="button" class="a5m-tile'+(done&&k===q.ans?' is-right':done&&k===mine?' is-wrong':'')+'" data-a5t-pick="'+k+'" data-id="'+esc(q.id)+'"'+(done||out?' disabled':'')+'>'+esc(text)+(out?'<small>已排除</small>':'')+'</button>';}).join('')+'</div>'+
        (done?'<p class="a5m-note">'+esc(q.note)+'</p>':'')+'</article>';}).join('');
  }
  function albumPanel(v){
    const rows=part==='fortune'?FORTUNES.map(f=>v.seen.includes(f.id)&&[f.title,f.tier+' · '+f.verse]):ALL.map(q=>v.solved.includes(q.id)&&[q.opts[q.ans],q.cat+' · '+q.q]),got=rows.filter(Boolean);
    const pct=Math.round(got.length/Math.max(1,rows.length)*100);
    return '<details class="a5m-card" data-a5t-album'+(album?' open':'')+'><summary>'+(part==='fortune'?'签文':'谜底')+'图鉴 · '+got.length+' / '+rows.length+' ('+pct+'%)</summary><i class="a5-goal-bar"><b style="width:'+pct+'%"></b></i>'+(got.length?'<ul class="a5t-album">'+got.map(([a,b])=>'<li><strong>'+esc(a)+'</strong><small>'+esc(b)+'</small></li>').join('')+'</ul>':'<p class="a5m-note">'+(part==='fortune'?'抽到的签':'猜中的谜底')+'会收在这里。</p>')+'</details>';
  }
  function render(body,note=''){
    const e=E(),ui=window.GameUI,v=view(e),left=3-v.answered;
    const stats=`<div class="a5t-hero"><div><small>连签</small><b>${v.streak} 天</b></div><div><small>今日灯谜</small><b>${v.correct} / 3</b></div><div><small>最高连中</small><b>${v.bestWin}</b></div><div><small>锦囊</small><b>${v.hint?'已用':'可用'}</b></div></div>`;
    body.innerHTML='<div class="a5m-wrap" id="a5TeaHouse">'+stats+'<div class="a5m-seg" role="group" aria-label="茶馆内容">'+[['fortune','今日签'+(v.drawn?'':' · 可抽')],['riddle','灯谜'+(left?' · 剩 '+left:'')]].map(([id,name])=>'<button type="button" data-a5t-part="'+id+'" aria-pressed="'+(part===id)+'">'+name+'</button>').join('')+'</div>'+
      '<p class="a5t-status" role="status">'+esc(note)+'</p>'+(part==='fortune'?fortunePanel(v):riddlePanel(v))+albumPanel(v)+'</div>';
    const done=out=>{render(body,out.msg||'没有保存成功，请重试。');if(out.ok)ui.renderAll?.();};
    body.querySelectorAll('[data-a5t-part]').forEach(b=>b.onclick=()=>{part=b.dataset.a5tPart;album=false;render(body);});
    body.querySelectorAll('[data-a5t-pick]').forEach(b=>b.onclick=()=>done(answer(b.dataset.id,Number(b.dataset.a5tPick))));
    body.querySelectorAll('[data-a5t-hint]').forEach(b=>b.onclick=()=>done(hint(b.dataset.a5tHint)));
    const d=body.querySelector('[data-a5t-draw]');if(d)d.onclick=()=>done(draw());
    body.querySelector('[data-a5t-album]').ontoggle=ev=>{album=ev.target.open;};
  }
  const summary=()=>{const v=view();return (v.drawn?'今日已抽签':'今日签可抽')+' · 灯谜 '+v.answered+'/3';};
  window.A5TeaHouse=Object.freeze({FORTUNES,RIDDLES,FESTIVE,view,draw,answer,hint,render,summary});
})();
