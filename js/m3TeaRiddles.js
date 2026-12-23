'use strict';
// 茶馆灯谜 · 每日三题轻玩法 (M3.223)
// Deterministic daily rotation (never consumes legacy Math.random stream).
// Immutable R4Tx.runBatch reward settlement with full rollback on save failure.
(() => {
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
  // 每月十五替换第三题的节令专题。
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
  const ALL_RIDDLES = Object.freeze([...RIDDLES, ...Object.values(FESTIVE)]);

  const REWARD_EACH = 60;
  const BONUS_ALL_THREE = 120;
  const ENERGY_BONUS = 2;
  const E = () => window.GameEngine;
  const N = () => window.N2;
  const esc = v => window.GameUI?.escapeAttr ? window.GameUI.escapeAttr(v) : String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function hashSeed(parts) {
    let h = 2166136261;
    const text = JSON.stringify(parts);
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  // 每轮把整套题洗一遍再发，轮内不重复；节令日第三题换成专题。
  function dailySet(day, year = 1, scope = 'agency', festiveMonth = 0) {
    const days = Math.floor(RIDDLES.length / 3), at = Math.max(0, day - 1), round = Math.floor(at / days), from = (at % days) * 3;
    const order = RIDDLES.map((r, i) => [hashSeed(['m3TeaRiddles', r.id, round, scope]), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const out = order.slice(from, from + 3).map(([, i]) => RIDDLES[i]);
    if (FESTIVE[festiveMonth]) out[2] = FESTIVE[festiveMonth];
    return out;
  }

  // 当天的题目写进存档，题库日后扩充也不会换掉正在作答的题。
  function todaySet(eng, bucket, scope) {
    const saved = Array.isArray(bucket.set) ? bucket.set.map(id => ALL_RIDDLES.find(r => r.id === id)).filter(Boolean) : [];
    if (saved.length === 3) return saved;
    const set = dailySet(eng.state.day, eng.state.year, scope, eng.state.dayOfMonth === 15 ? eng.state.month : 0);
    // 旧档当天已答过的题保留在前，避免重复领取。
    const answered = Object.keys(bucket.answers || {}).map(id => ALL_RIDDLES.find(r => r.id === id)).filter(Boolean);
    const merged = [...answered, ...set.filter(r => !answered.includes(r))].slice(0, 3);
    bucket.set = merged.map(r => r.id);
    return merged;
  }

  function actorScope(eng) {
    return window.N2?.selectedId?.() || 'agency';
  }

  function ensureStore(eng) {
    const s = eng.state;
    const scope = actorScope(eng);
    const key = scope === 'agency' ? 'agency' : 'p:' + scope;
    if (!s.m3TeaRiddles || typeof s.m3TeaRiddles !== 'object') s.m3TeaRiddles = {};
    const cur = s.m3TeaRiddles[key];
    if (!cur || cur.day !== s.day) {
      s.m3TeaRiddles[key] = {
        day: s.day,
        answers: {},
        bonusClaimed: false,
        hintUsed: null,
        totalCorrect: Number(cur?.totalCorrect) || 0,
        streak: Number(cur?.streak) || 0,
        bestStreak: Number(cur?.bestStreak) || 0,
        solved: Array.isArray(cur?.solved) ? cur.solved : []
      };
    }
    return { bucket: s.m3TeaRiddles[key], key, scope, isPersonal: scope !== 'agency', actorId: scope !== 'agency' ? scope : null };
  }

  function getToday(eng = E()) {
    if (!eng?.state) return null;
    const { bucket, scope, isPersonal, actorId } = ensureStore(eng);
    const set = todaySet(eng, bucket, scope);
    const answeredCount = set.filter(r => Object.hasOwn(bucket.answers || {}, r.id)).length;
    const correctCount = set.filter(r => bucket.answers?.[r.id] === r.ans).length;
    return {
      day: eng.state.day,
      set,
      answers: { ...(bucket.answers || {}) },
      bonusClaimed: Boolean(bucket.bonusClaimed),
      hintUsed: bucket.hintUsed || null,
      answeredCount,
      correctCount,
      totalCorrect: bucket.totalCorrect || 0,
      streak: bucket.streak || 0,
      bestStreak: bucket.bestStreak || 0,
      solved: [...(bucket.solved || [])],
      isPersonal,
      actorId
    };
  }

  function answerRiddle(riddleId, choiceIdx, eng = E()) {
    if (!eng?.state) return { ok: false, msg: '存档尚未就绪。' };
    const { bucket, key, scope, isPersonal, actorId } = ensureStore(eng);
    const set = todaySet(eng, bucket, scope);
    const riddle = set.find(r => r.id === riddleId);
    if (!riddle) return { ok: false, msg: '今日灯谜中未找到该题。' };
    if (Object.hasOwn(bucket.answers || {}, riddleId)) return { ok: false, msg: '这道题今天已经答过了。' };
    const idx = Number(choiceIdx);
    if (!Number.isInteger(idx) || idx < 0 || idx >= riddle.opts.length) return { ok: false, msg: '选项无效。' };
    const isCorrect = idx === riddle.ans;
    const nextAnswers = { ...(bucket.answers || {}), [riddleId]: idx };
    const allCorrect = set.every(r => nextAnswers[r.id] === r.ans);
    const awardBonus = isCorrect && allCorrect && !bucket.bonusClaimed;
    const totalMoney = isCorrect ? REWARD_EACH + (awardBonus ? BONUS_ALL_THREE : 0) : 0;
    const prevStats = eng.state.stats ? { ...eng.state.stats } : null;

    const apply = () => {
      if (isCorrect) {
        if (isPersonal && actorId && N()) {
          N().credit?.(totalMoney, actorId, { source: 'personal' });
          const cap = N().energyCap?.(actorId) ?? 100;
          const curE = N().getEnergy?.(actorId) ?? 0;
          if (curE < cap) N().setEnergy?.(actorId, Math.min(cap, curE + ENERGY_BONUS));
        } else {
          eng.state.money = (Number(eng.state.money) || 0) + totalMoney;
          if (eng.state.stats) eng.state.stats = { ...eng.state.stats, totalIncome: (Number(eng.state.stats.totalIncome) || 0) + totalMoney };
        }
      }
      const nextStreak = isCorrect ? (bucket.streak || 0) + 1 : 0;
      eng.state.m3TeaRiddles = {
        ...eng.state.m3TeaRiddles,
        [key]: {
          ...bucket,
          answers: nextAnswers,
          bonusClaimed: bucket.bonusClaimed || awardBonus,
          totalCorrect: (bucket.totalCorrect || 0) + (isCorrect ? 1 : 0),
          streak: nextStreak,
          bestStreak: Math.max(bucket.bestStreak || 0, nextStreak),
          solved: isCorrect ? [...new Set([...(bucket.solved || []), riddleId])] : (bucket.solved || [])
        }
      };
      const msg = isCorrect
        ? `答对了！+¥${REWARD_EACH}${awardBonus ? ` · 三题全对头彩 +¥${BONUS_ALL_THREE}！` : ''}`
        : `差一点，谜底是「${riddle.opts[riddle.ans]}」。`;
      return { ok: true, correct: isCorrect, bonus: awardBonus, msg };
    };

    const runSave = () => (typeof eng.saveGame === 'function' ? eng.saveGame() !== false : true);
    let out;
    if (window.R4Tx?.runBatch) {
      const targets = [[eng.state, ['m3TeaRiddles', 'money', 'stats']]];
      if (isPersonal && actorId && N()?.profile) targets.push([N().profile(actorId), ['personalBalance', 'energy', 'staminaReserve347']]);
      out = window.R4Tx.runBatch('tea_riddles', {
        lockKey: `tea_riddles:${key}:${eng.state.day}:${riddleId}`,
        snapshotTargets: targets,
        apply,
        save: runSave,
        failMsg: '存档未成功，本次作答未记录。'
      });
    } else {
      out = apply();
      if (out.ok && !runSave()) out = { ok: false, msg: '存档未成功，本次作答未记录。' };
    }
    if (!out.ok && prevStats && eng.state.stats) eng.state.stats = prevStats;
    return out;
  }

  function shuffledOptions(riddle, day, year, scope) {
    const entries = riddle.opts.map((text, origIdx) => ({ text, origIdx }));
    let seed = hashSeed(['optOrder', riddle.id, day, year, scope]);
    for (let i = entries.length - 1; i > 0; i--) {
      seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0;
      const j = seed % (i + 1);
      const tmp = entries[i];
      entries[i] = entries[j];
      entries[j] = tmp;
    }
    return entries;
  }

  function streakTitle(streak) {
    if (streak >= 10) return '县城谜王';
    if (streak >= 6) return '灯谜秀才';
    if (streak >= 3) return '连胜达人';
    return '';
  }

  function useHint(riddleId, eng = E()) {
    if (!eng?.state) return { ok: false, msg: '存档尚未就绪。' };
    const { bucket, key, scope } = ensureStore(eng);
    if (bucket.hintUsed) return { ok: false, msg: '今日排错锦囊已经用过了，明天再补给。' };
    const set = todaySet(eng, bucket, scope);
    const riddle = set.find(r => r.id === riddleId);
    if (!riddle) return { ok: false, msg: '今日灯谜中未找到该题。' };
    if (Object.hasOwn(bucket.answers || {}, riddleId)) return { ok: false, msg: '这道题已经作答过了。' };
    const wrong = riddle.opts.map((_, i) => i).filter(i => i !== riddle.ans);
    if (!wrong.length) return { ok: false, msg: '暂无可排除的选项。' };
    const removedIdx = wrong[hashSeed(['hint', riddleId, eng.state.day, eng.state.year, scope]) % wrong.length];

    const apply = () => {
      eng.state.m3TeaRiddles = {
        ...eng.state.m3TeaRiddles,
        [key]: { ...bucket, hintUsed: { riddleId, removedIdx } }
      };
      return { ok: true, removedIdx, msg: `排错锦囊已为你排除「${riddle.opts[removedIdx]}」。` };
    };
    const runSave = () => (typeof eng.saveGame === 'function' ? eng.saveGame() !== false : true);
    if (window.R4Tx?.runBatch) {
      return window.R4Tx.runBatch('tea_riddles_hint', {
        lockKey: `tea_riddles_hint:${key}:${eng.state.day}`,
        snapshotTargets: [[eng.state, ['m3TeaRiddles']]],
        apply,
        save: runSave,
        failMsg: '存档未成功，排错锦囊未使用。'
      });
    }
    const prev = eng.state.m3TeaRiddles;
    const out = apply();
    if (out.ok && !runSave()) {
      eng.state.m3TeaRiddles = prev;
      return { ok: false, msg: '存档未成功，排错锦囊未使用。' };
    }
    return out;
  }

  function render(body, statusMsg = '') {
    const eng = E(), ui = window.GameUI;
    if (!body || !eng?.state) return;
    const today = getToday(eng);
    const scope = actorScope(eng);
    const year = eng.state.year || 1;
    const pct = Math.round((today.answeredCount / 3) * 100);
    const titleTag = streakTitle(today.bestStreak);
    const allDone = today.answeredCount >= 3;
    const hintAvailable = !today.hintUsed && !allDone;

    const solved = new Set(today.solved);
    const itemsHtml = today.set.map((r, i) => {
      const picked = Object.hasOwn(today.answers, r.id) ? today.answers[r.id] : null;
      const done = picked !== null;
      const ordered = shuffledOptions(r, today.day, year, scope);
      const removedByHint = today.hintUsed?.riddleId === r.id ? today.hintUsed.removedIdx : null;
      return `
        <article class="m3tr-card ${done ? (picked === r.ans ? 'm3tr-card--correct' : 'm3tr-card--wrong') : ''}" data-riddle-id="${esc(r.id)}">
          <div class="m3tr-head">
            <h3>第 ${i + 1} 题 · ${esc(r.cat)}</h3>
            <div class="m3tr-head-actions">
              ${!done && hintAvailable ? `<button type="button" class="btn-subtle m3tr-hint-btn" data-m3tr-hint="${esc(r.id)}">排错锦囊</button>` : ''}
              <span class="m3tr-badge ${done ? (picked === r.ans ? 'm3tr-badge--jade' : 'm3tr-badge--warn') : 'm3tr-badge--gold'}">
                ${done ? (picked === r.ans ? '答对 +¥' + REWARD_EACH : '未中') : '待解答'}
              </span>
            </div>
          </div>
          <p class="m3tr-q">${esc(r.q)}</p>
          <div class="m3tr-options">
            ${ordered.map(({ text, origIdx }) => {
              const eliminated = !done && removedByHint === origIdx;
              let cls = 'btn-subtle m3tr-opt';
              if (done && origIdx === r.ans) cls += ' m3tr-opt--correct';
              else if (done && origIdx === picked && origIdx !== r.ans) cls += ' m3tr-opt--wrong';
              else if (eliminated) cls += ' m3tr-opt--eliminated';
              return `<button type="button" class="${cls}" data-m3tr-pick="${origIdx}" data-m3tr-id="${esc(r.id)}" ${done || eliminated ? 'disabled' : ''}>${esc(eliminated ? text + '（已排除）' : text)}</button>`;
            }).join('')}
          </div>
          ${done ? `<p class="m3tr-note"><strong>谜底：</strong>${esc(r.opts[r.ans])} · ${esc(r.note)}</p>` : ''}
        </article>`;
    }).join('');

    const completeHtml = allDone ? `
      <section class="m3tr-card m3tr-complete ${today.correctCount === 3 ? 'm3tr-complete--perfect' : ''}" role="status">
        <div class="m3tr-head">
          <h3>${today.correctCount === 3 ? '今日头彩 · 三题全中' : '今日灯谜已揭晓'}</h3>
          <span class="m3tr-badge ${today.correctCount === 3 ? 'm3tr-badge--gold' : 'm3tr-badge--jade'}">答对 ${today.correctCount} / 3</span>
        </div>
        <p class="item-desc" style="margin:0">
          ${today.correctCount === 3
            ? `已收获基础赏金 +¥${REWARD_EACH * 3} 与全中头彩 +¥${BONUS_ALL_THREE}（共 +¥${REWARD_EACH * 3 + BONUS_ALL_THREE}）。`
            : `今日已得 +¥${REWARD_EACH * today.correctCount}。明日茶馆将换上三道新谜，再来挑战全中头彩吧。`}
        </p>
      </section>` : '';

    body.innerHTML = `<div class="m3tr-wrap" data-m3tr-answered="${today.answeredCount}" data-m3tr-correct="${today.correctCount}">
      <p class="m3tr-status" id="m3trStatus" role="status">${esc(statusMsg)}</p>
      <section class="m3tr-card m3tr-hero">
        <div class="m3tr-head">
          <h3>茶馆灯谜 · 第 ${esc(today.day)} 天</h3>
          <button type="button" class="btn-subtle m3tr-back-btn" id="m3trBackFortune">红线锦囊</button>
        </div>
        <p class="item-desc" style="margin:0">每日三道县城灯谜，选项随机排布。答对每题 +¥${REWARD_EACH}，三题全对另享头彩 +¥${BONUS_ALL_THREE}；每日赠送 1 次排错锦囊。</p>
        <div class="m3tr-progress" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${today.answeredCount}">
          <span class="m3tr-progress-fill" style="width:${pct}%"></span>
        </div>
        <div class="m3tr-badges">
          <span class="m3tr-badge m3tr-badge--gold">今日 ${today.correctCount} / 3</span>
          <span class="m3tr-badge ${today.hintUsed ? '' : 'm3tr-badge--jade'}">${today.hintUsed ? '锦囊已用' : '排错锦囊 1/1'}</span>
          <span class="m3tr-badge">累计答对 ${today.totalCorrect}</span>
          <span class="m3tr-badge m3tr-badge--jade">当前连胜 ${today.streak}</span>
          <span class="m3tr-badge">最高连胜 ${today.bestStreak}</span>
          ${titleTag ? `<span class="m3tr-badge m3tr-badge--gold">${esc(titleTag)}</span>` : ''}
        </div>
      </section>
      ${completeHtml}
      ${itemsHtml}
      <details class="m3tr-card" id="m3248RiddleAlbum">
        <summary>谜底图鉴 · ${ALL_RIDDLES.filter(r => solved.has(r.id)).length} / ${ALL_RIDDLES.length}</summary>
        <ul class="m3248-album">${ALL_RIDDLES.filter(r => solved.has(r.id)).map(r => `<li><strong>${esc(r.opts[r.ans])}</strong><small>${esc(r.cat)} · ${esc(r.q)}</small></li>`).join('') || '<li class="is-locked"><small>猜中的灯谜会收录在这里。</small></li>'}</ul>
      </details>
    </div>`;

    body.querySelector('#m3trBackFortune')?.addEventListener('click', () => window.M3Desk?.open?.('fortune'));
    body.querySelectorAll('[data-m3tr-hint]').forEach(btn => btn.addEventListener('click', () => {
      const res = useHint(btn.dataset.m3trHint, eng);
      if (res.ok) ui?.renderAll?.();
      render(body, res.msg);
    }));
    body.querySelectorAll('[data-m3tr-pick]').forEach(btn => btn.addEventListener('click', () => {
      const res = answerRiddle(btn.dataset.m3trId, btn.dataset.m3trPick, eng);
      if (res.ok) ui?.renderAll?.();
      render(body, res.msg);
    }));
  }

  function open() {
    window.M3Desk?.open?.('riddles');
  }

  window.M3TeaRiddles = Object.freeze({ render, answerRiddle, useHint, getToday, dailySet, shuffledOptions, open });
})();
