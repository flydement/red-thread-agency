'use strict';

/* ==========================================================================
   《红线事务所：临江县婚介所》数据驱动配置表 (config.js)
   涵盖：外观/家境/性格相性矩阵、8大像素场景与关键人、道具、约会小剧场、婚后事件、手写NPC库
   ========================================================================== */

window.GAME_CONFIG = {
  VERSION: '1.0.0',

  PERIODS: [
    { id: 0, name: '上午', label: '晨光街市', sky: 'morning', hour: '08:30' },
    { id: 1, name: '下午', label: '午后暖阳', sky: 'afternoon', hour: '14:30' },
    { id: 2, name: '晚上', label: '万家灯火', sky: 'evening', hour: '19:30' }
  ],

  WEEKDAYS: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],

  FESTIVALS: {
    1: { name: '春节返乡潮', bonusDesc: '返乡青年暴增，汽车站客流翻倍，家人代报增多', stationMult: 2, walkInBonus: 1 },
    2: { name: '新春定亲月', bonusDesc: '长辈催婚热潮，相亲意愿普遍提升', dateBonus: 3 },
    3: { name: '开春复工季', bonusDesc: '县城日常烟火恢复，适合走街串巷建档', familiarityBonus: 2 },
    5: { name: '520 告白季', bonusDesc: '全县表白高峰，约会成功率与成单谢媒红包提升', dateBonus: 5, feeMult: 1.2 },
    7: { name: '七夕相亲月', bonusDesc: '江滨公园相亲角人山人海，流动单身客源大增', parkBonus: 2, dateBonus: 4 },
    9: { name: '金秋同学会', bonusDesc: '老同学重逢季，转介绍增多，也容易触发前任涟漪', referralBonus: 0.15 },
    10: { name: '国庆婚礼季', bonusDesc: '喝喜酒受刺激，上门咨询意愿高涨', walkInBonus: 1 },
    12: { name: '年底定亲季', bonusDesc: '年底冲刺定亲，父母代问询与饭局相亲加成提升', dateBonus: 4 }
  },

  APPEARANCE_TIERS: {
    1: { score: 1, weight: 12, labelF: '朴拙', labelM: '朴拙', docLabel: '不修边幅', stars: '★☆☆☆', desc: '略显憔悴或不修边幅，穿搭随意' },
    2: { score: 2, weight: 50, labelF: '清秀', labelM: '端正', docLabel: '普通耐看', stars: '★★☆☆', desc: '五官端正干净，县城常见清爽长相' },
    3: { score: 3, weight: 28, labelF: '美丽', labelM: '英俊', docLabel: '亮眼出众', stars: '★★★☆', desc: '眉眼精致有神采，打扮得体利落' },
    4: { score: 4, weight: 10, labelF: '惊艳', labelM: '魅力', docLabel: '气场夺目', stars: '★★★★', desc: '气质出众会打扮，走到哪都有回头率' }
  },

  STYLE_TAGS: [
    { id: 'pure', name: '清纯', match: ['sunny', 'bookish', 'neighbor'], clash: ['edgy', 'glam'] },
    { id: 'cool', name: '冷艳', match: ['refined', 'luxe', 'artsy'], clash: ['rustic', 'neighbor'] },
    { id: 'sunny', name: '阳光', match: ['pure', 'sweet', 'neighbor'], clash: ['cool'] },
    { id: 'bookish', name: '书卷气', match: ['artsy', 'pure', 'refined'], clash: ['edgy', 'rustic'] },
    { id: 'rustic', name: '接地气', match: ['neighbor', 'tough'], clash: ['refined', 'luxe', 'cool'] },
    { id: 'refined', name: '精致', match: ['luxe', 'cool', 'bookish'], clash: ['rustic'] },
    { id: 'tough', name: '硬朗', match: ['sweet', 'sunny', 'rustic'], clash: ['bookish'] },
    { id: 'sweet', name: '甜美', match: ['sunny', 'tough', 'refined'], clash: ['cool'] },
    { id: 'edgy', name: '痞帅不羁', match: ['glam', 'artsy'], clash: ['pure', 'bookish'] },
    { id: 'luxe', name: '贵气', match: ['refined', 'cool'], clash: ['rustic'] },
    { id: 'artsy', name: '文艺', match: ['bookish', 'cool'], clash: ['rustic'] },
    { id: 'neighbor', name: '邻家', match: ['sunny', 'pure', 'rustic'], clash: ['cool', 'luxe'] }
  ],

  WEALTH_TIERS: {
    1: {
      score: 1, weight: 25, name: '拮据', baseFee: 800,
      subTags: ['务农家庭', '家里有外债', '打零工供弟妹', '老屋待修'],
      desc: '手头紧巴，对彩礼和开销比较敏感'
    },
    2: {
      score: 2, weight: 55, name: '殷实', baseFee: 2500,
      subTags: ['县城双职工', '街口小生意', '稳定工薪有按揭', '镇上有自建房'],
      desc: '县城大众水平，日子安稳踏实'
    },
    3: {
      score: 3, weight: 20, name: '优渥', baseFee: 6000,
      subTags: ['江滨拆迁三套房', '家族开厂经商', '退休干部家庭', '全款房车无负担'],
      desc: '家底厚实，看重门当户对，长辈话语权也大'
    }
  },

  MAIN_TRAITS: {
    snob:     { id: 'snob',     name: '势利', appReq: 2.5, wealthReq: 3, hate: ['贫穷', '抠门'], desc: '看重条件和排面，怕嫁娶掉价', quote: '不是我现实，在县城过日子没房没底子让人笑话。' },
    honest:   { id: 'honest',   name: '老实', appReq: 1.5, wealthReq: 1, hate: ['强势', '花心'], desc: '本分肯干不爱争，嘴笨心热', quote: '我不太会说好听话，但发了工资肯定都交家里。' },
    gentle:   { id: 'gentle',   name: '温柔', appReq: 2.0, wealthReq: 2, hate: ['刻薄'],         desc: '体贴细腻共情深，懂得照顾人', quote: '两个人在一起，知冷知热比啥都强。' },
    fiery:    { id: 'fiery',    name: '暴躁', appReq: 1.8, wealthReq: 2, hate: ['自卑', '慢热'], desc: '直肠子点火就着，其实不记隔夜仇', quote: '有话直说别藏着掖着，磨磨唧唧最烦人！' },
    ambitious:{ id: 'ambitious',name: '上进', appReq: 2.0, wealthReq: 2, hate: ['懒散'],         desc: '有规划肯折腾，总想把日子往上奔', quote: '我今年在考证，过两年想往市里或者店长升一升。' },
    lazy:     { id: 'lazy',     name: '随性', appReq: 2.0, wealthReq: 2, hate: ['上进', '洁癖'], desc: '图个舒坦安逸，不爱卷也不爱管束', quote: '下班躺着刷会儿手机吃顿烧烤，多自在啊。' },
    romantic: { id: 'romantic', name: '浪漫', appReq: 2.8, wealthReq: 2, hate: ['务实', '抠门'], desc: '重眼缘重仪式感，盼着双向心动', quote: '过节连束花都没有的话，结婚和搭伙有啥区别？' },
    pragmatic:{ id: 'pragmatic',name: '务实', appReq: 2.0, wealthReq: 2, hate: ['浪漫', '花心'], desc: '算得清柴米油盐，看重踏实过日子', quote: '虚头巴脑的就算了，咱们聊聊以后谁做饭谁管账。' },
    stingy:   { id: 'stingy',   name: '节俭', appReq: 1.5, wealthReq: 2, hate: ['大方', '爱面子'], desc: '一分钱掰两半花，精打细算过头', quote: '外面奶茶十几块一杯全是糖水，我带了晾好的白开水。' },
    generous: { id: 'generous', name: '大方', appReq: 2.8, wealthReq: 2, hate: ['抠门'],         desc: '出手阔绰讲排面，喜欢热闹请客', quote: '第一次见面哪能让对方掏钱，喜欢啥随便点！' },
    narcissist:{id: 'narcissist',name:'自恋', appReq: 3.4, wealthReq: 2, hate: ['朴拙', '自卑'], desc: '自我感觉极佳，十分挑剔另一半颜值', quote: '追我的人从老街排到江滨，我主要看眼缘和气质。' },
    independent:{id:'independent',name:'独立',appReq: 2.2, wealthReq: 2, hate: ['妈宝', '暴躁'], desc: '主见强有边界感，拒绝被长辈安排', quote: '结了婚也得有各自空间，可别整天拿长辈压人。' },
    insecure: { id: 'insecure', name: '敏感', appReq: 1.0, wealthReq: 1, hate: ['自恋', '势利'], desc: '容易没底气，生怕被人瞧不起', quote: '像我这样的条件，人家真能看上我吗……' },
    mama:     { id: 'mama',     name: '恋家', appReq: 2.0, wealthReq: 2, hate: ['独立'],         desc: '凡事听爸妈意见，开口闭口我妈说', quote: '这事我得回去问问我妈，我妈看人最准了。' },
    realistic:{ id: 'realistic',name: '清醒', appReq: 2.0, wealthReq: 2, hate: ['花心'],         desc: '经历过风浪，不再听空头支票', quote: '好听话听够了，看一个人得看事上见真章。' },
    guarded:  { id: 'guarded',  name: '多疑', appReq: 1.8, wealthReq: 2, hate: ['花心', '势利'], desc: '受过伤心里有墙，慢热难信任', quote: '先处着看吧，知人知面不知心。' }
  },

  SUB_TRAITS: [
    '爱热闹', '慢热', '嘴硬心软', '洁癖', '爱面子', '记仇', '感性', '幽默',
    '固执', '随和', '急性子', '吃醋王', '潇洒', '专一', '信缘分', '好胜'
  ],

  HIDDEN_TRAITS: [
    { id: 'secretly_insecure', name: '其实没底气', clueProp: 'ring_fidget', desc: '表面挑剔端着架子，实则怕被拒绝，家境门槛自动降一档', effect: 'wealthReqDown' },
    { id: 'admire_strong',     name: '其实慕强',   clueProp: 'notebook',    desc: '嘴上说随便，心里特别欣赏有主见肯上进的人', effect: 'bonusAmbitious' },
    { id: 'leave_county',      name: '想往大城走', clueProp: 'ticket',      desc: '心里向往去省城或市里发展，和独立/上进型格外聊得来', effect: 'bonusCity' },
    { id: 'passive_marry',     name: '其实不想结', clueProp: 'earphone',    desc: '纯粹被家里催得没招才来应付，需先喝茶开导解开心结', effect: 'capWillingness' },
    { id: 'secret_savings',    name: '藏着小金库', clueProp: 'bankbook',    desc: '平时穿得朴素哭穷，其实手里攒下不少存款，家境按高一档算', effect: 'wealthUp' },
    { id: 'ex_linger',         name: '放不下前任', clueProp: 'old_photo',   desc: '钱包夹层还留着旧照片，约会中途可能遇到前任风波', effect: 'exRisk' },
    { id: 'fear_lonely',       name: '其实怕孤单', clueProp: 'warm_cup',    desc: '嘴硬说一个人挺好，遇到温柔体贴的人很快破防', effect: 'bonusGentle' },
    { id: 'stubborn_heart',    name: '心里早有谱', clueProp: 'glasses_push',desc: '看着老实听话，真遇到原则问题比谁都犟', effect: 'leanIndependent' }
  ],

  // 主性格双向相性表（未列出组合按中性 0 计算）
  TRAIT_AFFINITY: {
    'gentle:fiery': 20,
    'gentle:honest': 18,
    'gentle:insecure': 16,
    'gentle:mama': 8,
    'pragmatic:pragmatic': 20,
    'pragmatic:honest': 16,
    'ambitious:ambitious': 20,
    'ambitious:independent': 14,
    'independent:independent': 18,
    'romantic:generous': 18,
    'romantic:romantic': 15,
    'generous:snob': 12,
    'honest:honest': 14,
    'lazy:lazy': 14,
    'realistic:pragmatic': 15,
    'gentle:guarded': 14,

    // 低相性与冲突
    'snob:honest': -15,
    'snob:stingy': -22,
    'fiery:insecure': -18,
    'fiery:fiery': -16,
    'mama:independent': -22,
    'stingy:generous': -20,
    'romantic:pragmatic': -15,
    'romantic:stingy': -20,
    'ambitious:lazy': -18,
    'narcissist:insecure': -18,
    'narcissist:stingy': -15
  },

  // 8大场景配置（含门面 + 7个外出像素小地图）
  SCENES: {
    shop: {
      id: 'shop',
      name: '红线事务所',
      shortName: '自家门面',
      district: '老街巷口',
      unlockLevel: 1,
      goldenPeriods: [0, 1],
      bgTheme: 'shop',
      desc: '你的婚介小门面。八仙桌沏着热茶，墙上挂着红绳牵线木板，守店时街坊会推门进来问姻缘。',
      mapPos: { x: 46, y: 52 },
      keyNpc: null,
      approaches: []
    },
    market: {
      id: 'market',
      name: '东门菜市场',
      shortName: '菜市场',
      district: '东门老街',
      unlockLevel: 1,
      goldenPeriods: [0],
      bgTheme: 'market',
      desc: '清晨最热闹的烟火集市。买菜街坊和摊主消息最灵通，帮人搭把手就能聊出谁家孩子还没对象。',
      mapPos: { x: 24, y: 36 },
      keyNpc: {
        id: 'npc_chen',
        name: '卖鱼陈大姐',
        role: '东门水产摊主 · 街坊包打听',
        giftName: '护手霜与热豆浆',
        giftCost: 60,
        favorTip: '帮陈大姐照看一会儿鱼摊（消耗当次行动，熟悉度+10，好感+12）',
        clueAction: '打听东门适龄单身线索',
        appearance: { gender: 'F', age: 46, face: 4, hair: 'perm_short', hairColor: '#2c2422', outfit: 'apron_vendor', acc: 'towel', appTier: 2 }
      },
      approaches: [
        { id: 'help_bag', label: '顺手帮拎一把重菜篮', bonusStyle: ['neighbor', 'rustic', 'sunny'], rateBonus: 18 },
        { id: 'chat_price', label: '借挑菜聊起过日子家常', bonusStyle: ['refined', 'bookish', 'pure'], rateBonus: 14 },
        { id: 'card_direct', label: '笑着递上红线事务所名片', bonusStyle: ['luxe', 'tough'], rateBonus: 10 }
      ]
    },
    park: {
      id: 'park',
      name: '江滨公园广场',
      shortName: '公园广场',
      district: '沿江绿道',
      unlockLevel: 1,
      goldenPeriods: [0, 2],
      weekendHot: true,
      bgTheme: 'park',
      desc: '大榕树下早上有晨练老人，晚上有王阿姨广场舞队，每逢周末更是全县最火的红伞相亲角！',
      mapPos: { x: 68, y: 32 },
      keyNpc: {
        id: 'npc_wang',
        name: '领队王阿姨',
        role: '江滨广场舞团长 · 相亲角常驻代表',
        giftName: '精品果篮与音响电池',
        giftCost: 80,
        favorTip: '帮舞队拍一段整齐的短视频（熟悉度+10，好感+12）',
        clueAction: '请王阿姨翻翻她的单身小本本',
        appearance: { gender: 'F', age: 55, face: 4, hair: 'bun_neat', hairColor: '#3a2d2b', outfit: 'dance_red', acc: 'fan', appTier: 3 }
      },
      approaches: [
        { id: 'join_dance', label: '跟着节拍夸舞步顺便唠嗑', bonusStyle: ['sunny', 'sweet', 'neighbor'], rateBonus: 18 },
        { id: 'umbrella_talk', label: '在相亲牌前温和聊择偶观', bonusStyle: ['bookish', 'pure', 'artsy'], rateBonus: 16 },
        { id: 'tea_bench', label: '在江边长椅递瓶水慢慢聊', bonusStyle: ['cool', 'tough', 'refined'], rateBonus: 14 }
      ]
    },
    milktea: {
      id: 'milktea',
      name: '百花奶茶小吃街',
      shortName: '奶茶小吃街',
      district: '百花商业街',
      unlockLevel: 1,
      goldenPeriods: [1, 2],
      bgTheme: 'milktea',
      desc: '县城年轻人扎堆的霓虹步行街。小美的百花冰室就在街口，不仅能偶遇潮男靓女，还是热门约会地。',
      mapPos: { x: 58, y: 68 },
      keyNpc: {
        id: 'npc_xiaomei',
        name: '店长小美',
        role: '百花冰室主理人 · 年轻人情报站',
        giftName: '网红甜品试吃礼盒',
        giftCost: 75,
        favorTip: '帮小美布置门头红线许愿牌（熟悉度+10，好感+12）',
        clueAction: '问问最近常来喝奶茶的单身常客',
        appearance: { gender: 'F', age: 26, face: 1, hair: 'bun_cute', hairColor: '#5c3828', outfit: 'cafe_apron', acc: 'hairpin_pearl', appTier: 3 }
      },
      approaches: [
        { id: 'treat_drink', label: '请喝一杯招牌杨枝甘露破冰', bonusStyle: ['sweet', 'glam', 'luxe', 'refined'], rateBonus: 20, cost: 18 },
        { id: 'board_quiz', label: '借门口姻缘签筒趣味搭话', bonusStyle: ['sunny', 'artsy', 'pure'], rateBonus: 16 },
        { id: 'casual_table', label: '拼桌等餐时自然聊起近况', bonusStyle: ['cool', 'edgy', 'neighbor'], rateBonus: 13 }
      ]
    },
    teachers: {
      id: 'teachers',
      name: '教师新村家属院',
      shortName: '教师新村',
      district: '文昌路片区',
      unlockLevel: 1,
      goldenPeriods: [1],
      bgTheme: 'teachers',
      desc: '绿树成荫的红砖机关与学校家属院。住的多是老师、医生和公务员，资料真实靠谱，但眼光也挑。',
      mapPos: { x: 78, y: 55 },
      keyNpc: {
        id: 'npc_zhou',
        name: '退休周老师',
        role: '县一中老教导主任 · 院里德高望重',
        giftName: '明前毛峰与毛笔字帖',
        giftCost: 120,
        favorTip: '陪周老师杀一盘象棋整理宣传栏（熟悉度+10，好感+12）',
        clueAction: '请教学校和医院有哪些青年才俊',
        appearance: { gender: 'M', age: 63, face: 5, hair: 'silver_back', hairColor: '#8d8b88', outfit: 'cardigan_scholar', acc: 'glasses_gold', appTier: 2 }
      },
      approaches: [
        { id: 'polite_visit', label: '提着周老师名头温文尔雅请教', bonusStyle: ['bookish', 'refined', 'cool'], rateBonus: 20 },
        { id: 'notice_board', label: '在社区阅报栏旁聊工作冷暖', bonusStyle: ['pure', 'artsy', 'neighbor'], rateBonus: 15 },
        { id: 'serious_card', label: '郑重承诺严格保密一对一介绍', bonusStyle: ['luxe', 'sunny'], rateBonus: 16 }
      ]
    },
    industrial: {
      id: 'industrial',
      name: '城西工业园',
      shortName: '城西工业园',
      district: '城西开发区',
      unlockLevel: 2,
      goldenPeriods: [2],
      bgTheme: 'industrial',
      desc: '傍晚下班铃一响，大批技术员、工程师和年轻厂工涌出大门。踏实肯干的适龄男青年尤其多。',
      mapPos: { x: 18, y: 66 },
      keyNpc: {
        id: 'npc_guard',
        name: '车间林班长',
        role: '精密电子厂老班长 · 年轻工友老大哥',
        giftName: '浓茶保温杯与提神点心',
        giftCost: 70,
        favorTip: '帮厂区工会整理联谊报名表（熟悉度+10，好感+12）',
        clueAction: '打听厂里技术骨干单身名单',
        appearance: { gender: 'M', age: 42, face: 2, hair: 'crew_cut', hairColor: '#232020', outfit: 'jacket_work', acc: 'lanyard', appTier: 2 }
      },
      approaches: [
        { id: 'night_snack', label: '在夜宵摊递串烤肠爽快唠嗑', bonusStyle: ['tough', 'rustic', 'sunny'], rateBonus: 18 },
        { id: 'union_intro', label: '说是厂工会联谊合作红娘', bonusStyle: ['bookish', 'neighbor'], rateBonus: 16 },
        { id: 'future_plan', label: '聊在县城安家买房的实在规划', bonusStyle: ['refined', 'edgy'], rateBonus: 14 }
      ]
    },
    station: {
      id: 'station',
      name: '临江客运汽车站',
      shortName: '客运汽车站',
      district: '南门交通口',
      unlockLevel: 2,
      goldenPeriods: [0, 1],
      bgTheme: 'station',
      desc: '南来北往的县城门户。返乡创业青年、跑车司机和省城回来的白领都在这儿落脚，节假日客流爆棚。',
      mapPos: { x: 34, y: 78 },
      keyNpc: {
        id: 'npc_zhao',
        name: '小卖部老赵',
        role: '车站百货亭老板 · 见惯迎来送往',
        giftName: '陈皮普洱茶饼',
        giftCost: 90,
        favorTip: '帮老赵照看行李寄存牌半天（熟悉度+10，好感+12）',
        clueAction: '打听最近刚回县城发展的年轻人',
        appearance: { gender: 'M', age: 51, face: 2, hair: 'short_part', hairColor: '#332c28', outfit: 'vest_casual', acc: 'thermos', appTier: 2 }
      },
      approaches: [
        { id: 'help_luggage', label: '帮忙搭手提行李箱聊返乡打算', bonusStyle: ['sunny', 'neighbor', 'pure'], rateBonus: 18 },
        { id: 'booth_tea', label: '邀请到车站红线咨询亭歇脚喝水', bonusStyle: ['refined', 'cool', 'luxe'], rateBonus: 16 },
        { id: 'hometown_chat', label: '用亲切临江乡音聊老街新变化', bonusStyle: ['rustic', 'tough', 'artsy'], rateBonus: 15 }
      ]
    },
    mahjong: {
      id: 'mahjong',
      name: '老街棋牌茶室',
      shortName: '老街棋牌室',
      district: '古榕巷深处',
      unlockLevel: 2,
      goldenPeriods: [1, 2],
      bgTheme: 'mahjong',
      desc: '竹椅盖碗茶配清脆麻将声。离异单身、银发搭伴和家里有矿的闲散房东常在这儿消磨半天。',
      mapPos: { x: 36, y: 20 },
      keyNpc: {
        id: 'npc_qian',
        name: '茶室钱老板',
        role: '古榕茶棋社掌柜 · 熟知半城家底',
        giftName: '椒盐瓜子礼袋与铁观音',
        giftCost: 85,
        favorTip: '帮茶室记账招呼两桌茶客（熟悉度+10，好感+12）',
        clueAction: '探听靠谱的再婚与银发择偶街坊',
        appearance: { gender: 'M', age: 57, face: 4, hair: 'silver_back', hairColor: '#5b5653', outfit: 'tang_vest', acc: 'glasses_gold', appTier: 2 }
      },
      approaches: [
        { id: 'pass_seeds', label: '添上热茶瓜子夸牌技好打开话匣', bonusStyle: ['luxe', 'neighbor', 'rustic'], rateBonus: 18 },
        { id: 'quiet_corner', label: '在廊下安静聊找个知冷热老伴的事', bonusStyle: ['cool', 'bookish', 'refined'], rateBonus: 17 },
        { id: 'humor_fortune', label: '笑谈手气与桃花运顺势留名片', bonusStyle: ['edgy', 'sunny', 'sweet'], rateBonus: 15 }
      ]
    }
  },

  FAMILIARITY_TIERS: [
    { min: 0,  name: '初来乍到', bonus: 0,  extraClue: false },
    { min: 25, name: '街坊眼熟', bonus: 10, extraClue: true },
    { min: 60, name: '熟门熟路', bonus: 20, extraClue: true },
    { min: 90, name: '红线据点', bonus: 35, extraClue: true }
  ],

  DATE_SPOTS: [
    { id: 'park_walk',   name: '江滨公园散步', cost: 0,   baseBonus: 1, prefTraits: ['pragmatic', 'honest', 'stingy', 'gentle'], desc: '吹吹江风不花钱，老实务实的人觉得最自在' },
    { id: 'milktea_date',name: '百花冰室喝茶', cost: 35,  baseBonus: 3, prefTraits: ['sunny', 'sweet', 'insecure', 'lazy'],      desc: '甜滋滋不拘束，适合慢热年轻人破冰' },
    { id: 'night_market',name: '沿江夜市小吃', cost: 55,  baseBonus: 4, prefTraits: ['fiery', 'generous', 'honest', 'lazy'],     desc: '烟火气十足，吃顿烧烤什么端着的架子都放下了' },
    { id: 'cafe_corner', name: '梧桐街咖啡馆', cost: 85,  baseBonus: 5, prefTraits: ['independent', 'ambitious', 'narcissist', 'realistic'], desc: '安静有格调，白领与独立性格最买账' },
    { id: 'cinema_date', name: '临江影城看片', cost: 120, baseBonus: 6, prefTraits: ['romantic', 'gentle', 'narcissist'],         desc: '灯光一暗气氛升温，浪漫派的心头好' },
    { id: 'banquet_room',name: '老字号包厢饭局',cost: 280,baseBonus: 8, prefTraits: ['snob', 'mama', 'generous'],                desc: '排面拉满，适合看重家境和长辈意见的组合' }
  ],

  // 约会中途小插曲与红娘支招选项
  DATE_VIGNETTES: [
    {
      id: 'bill_moment',
      title: '结账买单的微妙三秒',
      triggerTrait: 'stingy',
      prompt: '服务员递来账单，一方下意识摸出自带保温杯开始核对纸巾费两块钱，对面神色微妙起来……',
      choices: [
        { label: '悄悄发微信劝TA爽快买单，事务所补张券', cost: 30, delta: 12, note: '红娘暗中垫了零头给足台阶，场面体面收尾。' },
        { label: '笑着打圆场夸这叫会过日子精打细算', cost: 0, delta: 6, skill: 'eloquence', note: '用口才把抠门圆成了持家有道。' },
        { label: '按兵不动，看两人真实消费观能不能磨合', cost: 0, delta: -4, note: '两人各自心里记了一笔账。' }
      ]
    },
    {
      id: 'mama_call',
      title: '准长辈连环查岗电话',
      triggerTrait: 'mama',
      prompt: '菜刚上齐，一方手机响个不停，接起来连汇报带开免提：「妈，对，人家坐我对面呢……」',
      choices: [
        { label: '发消息提醒TA先挂电话专注眼前人', cost: 0, delta: 10, skill: 'affinity', note: '及时止住免提社死，对方松了口气。' },
        { label: '顺势教TA夸对方两句给电话那头听', cost: 0, delta: 7, skill: 'eloquence', note: '电话那头长辈乐开了花，气氛居然缓和了。' },
        { label: '任由发挥，暴露真实家庭黏度', cost: 0, delta: -6, note: '对面默默把茶杯往后挪了半寸。' }
      ]
    },
    {
      id: 'rain_umbrella',
      title: '江边突如其来的阵雨',
      triggerTrait: null,
      prompt: '刚走出门面，县城午后雷阵雨哗啦落下，屋檐下只剩一把伞。',
      choices: [
        { label: '提前托小美送去一把大号双人油纸伞', cost: 25, delta: 14, note: '共撑一伞走过青石街，肩头微靠心动升温！' },
        { label: '发消息支招去旁边糖水铺躲雨深聊', cost: 0, delta: 8, note: '多聊了半小时童年趣事，距离拉近不少。' },
        { label: '让他们自己商量怎么打车回去', cost: 0, delta: 2, note: '规规矩矩道别，无功无过。' }
      ]
    },
    {
      id: 'flex_wealth',
      title: '餐桌上的排面试探',
      triggerTrait: 'snob',
      prompt: '聊起县城房价与车位，一方故意把车钥匙往桌上一放，试探对方的家底与口风。',
      choices: [
        { label: '提前嘱咐另一方不卑不亢聊自身规划', cost: 0, delta: 11, skill: 'insight', note: '既没露怯也没硬撑，反而赢得几分尊重。' },
        { label: '送上一壶好茶转移话题聊共同爱好', cost: 40, delta: 9, note: '茶香压住了火药味，聊到旅行渐渐投机。' },
        { label: '不插手，看硬条件硬碰硬', cost: 0, delta: -5, note: '话里话外都在算条件，气氛略显紧绷。' }
      ]
    },
    {
      id: 'shy_silence',
      title: '茶杯见底的冷场危机',
      triggerTrait: 'honest',
      prompt: '两人都有些拘谨，柠檬水添了三回，谁也不好意思先挑起下一个话题。',
      choices: [
        { label: '发去你提前摸底的共同话题锦囊', cost: 0, delta: 12, skill: 'insight', note: '一聊起老街中学和爱吃的米粉，话匣子一下打开了！' },
        { label: '借口路过笑眯眯帮两人拍张俏皮合影', cost: 0, delta: 8, skill: 'affinity', note: '尴尬一笑化开，眼神多了几分羞涩。' },
        { label: '留空间让他们慢慢适应安静', cost: 0, delta: 1, note: '虽然没怎么说话，倒也不讨厌彼此。' }
      ]
    }
  ],

  // 说合与强制道具（第7节）
  FORCE_ITEMS: [
    {
      id: 'sweet_tongue',
      name: '三寸不烂之舌',
      cost: 0,
      unlockLevel: 1,
      forceVal: 24,
      dailyLimit: 1,
      riskRate: 0.1,
      repPenalty: { conscience: -2 },
      desc: '凭红娘一张巧嘴把缺点夸成优点（每日限1次，无花费，温和助推犹豫中的配对）。'
    },
    {
      id: 'bazi_sheet',
      name: '八字合婚吉帖',
      cost: 300,
      unlockLevel: 1,
      forceVal: 34,
      riskRate: 0.18,
      repPenalty: { conscience: -12 },
      desc: '请老街算命先生写的天作之合红帖，对信缘分与家长代报格外管用，但有被识破风险。'
    },
    {
      id: 'elder_press',
      name: '长辈人情施压',
      cost: 500,
      unlockLevel: 1,
      forceVal: 42,
      riskRate: 0.12,
      repPenalty: { conscience: -8 },
      desc: '备礼请双方长辈出面拍板「过了这村没这店」，强制力高，但双方意愿与婚后初值受损。'
    },
    {
      id: 'dowry_boost',
      name: '彩礼嫁妆斡旋金',
      cost: 2400,
      unlockLevel: 2,
      forceVal: 40,
      riskRate: 0.05,
      repPenalty: { conscience: -4 },
      desc: '事务所真金白银补贴置办新婚家电礼金，专门摆平家境门槛差一截的卡点。'
    },
    {
      id: 'destiny_cord',
      name: '宿命硬牵红绳',
      cost: 9800,
      unlockLevel: 3,
      forceVal: 100,
      riskRate: 0.0,
      repPenalty: { conscience: -20 },
      desc: '砸下重金排场直接办酒成婚！但强扭的瓜初始满意度极低，若不赶紧捂热极易离婚反噬。'
    }
  ],

  // 婚后生活事件池（第7.3节）
  MARRIAGE_EVENTS: [
    {
      id: 'inlaw_dinner',
      title: '周末回谁家吃饭',
      desc: '小两口为周末回婆家还是娘家拌了嘴，电话打到了红线事务所求评理。',
      choices: [
        { label: '上门拎袋水果教两人排单双周轮流表', cost: 60, satDelta: 8, note: '一碗水端平，两边老人和夫妻俩都顺了气。' },
        { label: '劝他们干脆小两口自己过周末', cost: 0, satDelta: 3, note: '省了奔波，但长辈嘴上还是嘀咕了两句。' }
      ]
    },
    {
      id: 'spend_clash',
      title: '双十一快递堆满门',
      desc: '一方嫌另一方乱买东西不会过日子，另一方委屈觉得连花自己工资都不自由。',
      choices: [
        { label: '请两人回店喝茶，帮设共同账本+零花自由金', cost: 50, satDelta: 9, note: '既有大账安全感又有小钱自由，矛盾迎刃而解。' },
        { label: '两边各哄几句劝忍忍就过去了', cost: 0, satDelta: -4, note: '表面没再吵，心里疙瘩还留着。' }
      ]
    },
    {
      id: 'chores_war',
      title: '洗碗拖地的冷战',
      desc: '下班都累，水槽里的碗堆了两晚没人动，气氛降到冰点。',
      choices: [
        { label: '送去一台合作商户折扣洗碗小家电贺礼', cost: 260, satDelta: 12, note: '机器替人干活，家里顿时恢复欢声笑语！' },
        { label: '用红娘口才调解分工：做饭的不洗碗', cost: 0, satDelta: 5, note: '立下规矩后总算不再大眼瞪小眼。' }
      ]
    },
    {
      id: 'relative_borrow',
      title: '远房亲戚开口借钱',
      desc: '家里亲戚想借两万周转，一方想讲人情，一方怕肉包子打狗。',
      choices: [
        { label: '支招由红娘背锅说钱刚锁进定期婚育基金', cost: 0, satDelta: 8, note: '既保住了小家存款又没撕破脸，两人直夸红娘机灵。' },
        { label: '劝他们抹不开面子就少借一点', cost: 0, satDelta: -6, note: '钱借出去后家里冷战了半个月。' }
      ]
    },
    {
      id: 'sweet_sick',
      title: '换季发烧的深夜粥',
      desc: '一方夜里突发高烧，另一方忙前忙后熬粥守了一宿。',
      choices: [
        { label: '顺水推舟送束康乃馨祝贺两人感情升温', cost: 40, satDelta: 11, warmUp: true, note: '患难见真情，心里的隔阂消融了一大半！' },
        { label: '在红娘手账记下这桩暖心事', cost: 0, satDelta: 6, note: '日子在烟火照顾里越过越稳当。' }
      ]
    },
    {
      id: 'ex_message',
      title: '深夜旧人一条问候',
      desc: '前任突然发来近况消息，被伴侣瞥见锁屏，家里顿时醋意翻涌。',
      choices: [
        { label: '约两人做一次坦诚真心话复盘当面拉黑', cost: 80, satDelta: 9, warmUp: true, note: '把话说透当场删净，信任反而比从前更深一步。' },
        { label: '劝伴侣大度别翻旧账', cost: 0, satDelta: -8, note: '越劝大度心里越憋屈，信任裂了道缝。' }
      ]
    }
  ],

  // 事务所场地升级（第9.1节）
  SHOP_TIERS: [
    { level: 1, name: '巷口小门面', rent: 800,   upgradeCost: 0,     reqLevel: 1, reqRep: 0,   maxWalkIn: 2, desc: '老街巷口一间暖灯小铺，摆着八仙茶桌和红绳木板。' },
    { level: 2, name: '临街双门面', rent: 2600,  upgradeCost: 6800,  reqLevel: 2, reqRep: 330, maxWalkIn: 3, desc: '打通隔壁铺面，增设私密茶室与小型联谊角，可雇前台。' },
    { level: 3, name: '县城中心大店', rent: 6500, upgradeCost: 18000, reqLevel: 3, reqRep: 520, maxWalkIn: 4, desc: '百花十字街口金字招牌，带雅致活动厅与红线荣誉墙。' },
    { level: 4, name: '临江红线总馆', rent: 15000,upgradeCost: 42000, reqLevel: 4, reqRep: 720, maxWalkIn: 5, desc: '全县地标级婚恋会馆，名声响彻十里八乡。' }
  ],

  // 红娘等级成长（第9.3节）
  MATCHMAKER_LEVELS: [
    { level: 1, title: '热心新红娘', reqDeals: 0,  reqRep: 0,   unlockText: '解锁菜市场/公园/奶茶街/教师新村，开启牵线板' },
    { level: 2, title: '街坊巧媒人', reqDeals: 2,  reqRep: 280, unlockText: '解锁城西工业园/汽车站/老街棋牌室、专场活动与登记费调价' },
    { level: 3, title: '临江金名嘴', reqDeals: 6,  reqRep: 460, unlockText: '解锁异业联盟、初级红娘招聘与大型节令联谊' },
    { level: 4, title: '金牌月老掌柜', reqDeals: 12, reqRep: 650, unlockText: '解锁临江红线总馆与全县高端转介绍客群' },
    { level: 5, title: '十里红线传奇', reqDeals: 20, reqRep: 820, unlockText: '登顶临江县年度红线榜首，成就一段县城佳话' }
  ],

  REPUTATION_TIERS: [
    { min: 0,   name: '巷口无名', walkInBonus: 0, feeBonus: 1.0 },
    { min: 300, name: '街坊信得过', walkInBonus: 1, feeBonus: 1.1 },
    { min: 500, name: '小有名气', walkInBonus: 1, feeBonus: 1.2 },
    { min: 650, name: '全县有名', walkInBonus: 2, feeBonus: 1.32 },
    { min: 800, name: '金字招牌', walkInBonus: 2, feeBonus: 1.45 },
    { min: 950, name: '临江传奇', walkInBonus: 3, feeBonus: 1.6 }
  ],

  STAFF_ROLES: [
    { id: 'receptionist', name: '伶俐前台小妹', salary: 1600, hireCost: 800,  reqShop: 2, desc: '红娘外出时自动留住并登记普通上门客，不再跑单掉口碑！' },
    { id: 'jr_matchmaker', name: '助理红娘阿芳', salary: 2800, hireCost: 1500, reqShop: 2, desc: '每周自动回访安抚会员耐心+4，约会成功率额外+5%。' },
    { id: 'planner',      name: '活动策划小陈', salary: 3200, hireCost: 1800, reqShop: 3, desc: '举办专场联谊活动费用立减25%，引流人数与排面提升。' }
  ],

  ACTIVITIES: [
    { id: 'park_booth',   name: '周末相亲角摆摊', cost: 80,   reqLevel: 1, cooldownDays: 5, newCount: [2, 3], repGain: { prestige: 2, reliable: 1 }, desc: '带着红牌去江滨公园榕树下支摊，吸引2~3位主动建档单身客。' },
    { id: 'youth_mixer',  name: '百花奶茶破冰局', cost: 680,  reqLevel: 2, cooldownDays: 10, newCount: [3, 4], repGain: { prestige: 5, success: 2 }, desc: '在小美冰室包场办桌游茶话会，吸引3~4位年轻会员且初始意愿高。' },
    { id: 'teacher_salon',name: '文昌读书联谊会', cost: 1100, reqLevel: 2, cooldownDays: 14, newCount: [3, 4], highQuality: true, repGain: { prestige: 6, reliable: 4 }, desc: '联合周老师办青年职工读书会，零假资料，高质量稳定客群！' },
    { id: 'silver_tea',   name: '古榕银发茶话会', cost: 750,  reqLevel: 2, cooldownDays: 14, newCount: [2, 4], seniorFocus: true, repGain: { conscience: 6, reliable: 3 }, desc: '为中老年与再婚街坊办一场体面温暖的早茶局，街坊良心口碑大涨。' },
    { id: 'grand_gala',   name: '临江良缘千人集', cost: 2400, reqLevel: 3, cooldownDays: 20, newCount: [5, 6], highQuality: true, repGain: { prestige: 12, success: 5 }, desc: '全县瞩目的红线盛会，排面拉满并吸引大批优质单身男女入库！' }
  ],

  ALLIANCES: [
    { id: 'ally_milktea', name: '百花冰室红娘角', cost: 1200, reqLevel: 1, desc: '约会选奶茶店免费，每成1单返佣 ¥60，年轻客源出现率提升', rebate: 60 },
    { id: 'ally_cafe',    name: '梧桐咖啡情侣座', cost: 2000, reqLevel: 2, desc: '咖啡馆约会效果+3，每成1单返佣 ¥120', rebate: 120 },
    { id: 'ally_photo',   name: '天长地久婚纱影楼', cost: 4500, reqLevel: 3, desc: '成单赠送婚纱照礼包（新婚满意度+6），每单返佣 ¥320', rebate: 320 },
    { id: 'ally_gold',    name: '老凤祥县城金铺', cost: 6800, reqLevel: 3, desc: '订婚买三金专属返佣 ¥550/单，每月排面稳定+2', rebate: 550 }
  ],

  // 手写标志性人物模板（含文档经典验证配对 & 饱满县城众生相）
  HANDCRAFTED_CHARACTERS: [
    {
      id: 'c_linxiaowei',
      name: '林晓薇',
      gender: 'F',
      age: 26,
      job: '县城美妆店店长',
      edu: '大专',
      district: '百花商业街',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'refined',
      wealthTier: 2,
      wealthSub: '街口小生意',
      mainTrait: 'snob',
      subTraits: ['爱面子', '嘴硬心软'],
      hiddenTrait: 'secretly_insecure',
      willingness: 78,
      patience: 74,
      trust: 72,
      source: '亲戚托付初始卡',
      starter: true,
      bio: '打扮精致利落，开口先问对方有没有全款县城房，其实夜里总担心自己店面生意不稳。',
      look: { face: 1, skin: 0, eyes: 'almond_lashes', hair: 'wave_long', hairColor: '#3a231c', outfit: 'chanel_jacket', acc: 'earring_pearl' }
    },
    {
      id: 'c_zhoujianjun',
      name: '周建军',
      gender: 'M',
      age: 28,
      job: '精密电子厂技术员',
      edu: '本科',
      district: '城西开发区',
      marital: '未婚',
      hasKids: false,
      appTier: 2,
      styleTag: 'neighbor',
      wealthTier: 1,
      wealthSub: '打零工供弟妹',
      mainTrait: 'honest',
      subTraits: ['专一', '慢热'],
      hiddenTrait: 'secret_savings',
      willingness: 82,
      patience: 80,
      trust: 75,
      source: '亲戚托付初始卡',
      starter: true,
      bio: '说话前先红脸的工科男，前几年帮家里供妹妹读完大学，穿得朴素其实悄悄攒下了首付。',
      look: { face: 2, skin: 2, eyes: 'honest_round', hair: 'short_neat', hairColor: '#1f1d1e', outfit: 'hoodie_plaid', acc: 'lanyard' }
    },
    {
      id: 'c_suqing',
      name: '苏晴',
      gender: 'F',
      age: 27,
      job: '县人民医院儿科护士',
      edu: '本科',
      district: '文昌路片区',
      marital: '未婚',
      hasKids: false,
      appTier: 2,
      styleTag: 'pure',
      wealthTier: 2,
      wealthSub: '县城双职工',
      mainTrait: 'gentle',
      subTraits: ['随和', '感性'],
      hiddenTrait: 'fear_lonely',
      willingness: 80,
      patience: 78,
      trust: 74,
      source: '亲戚托付初始卡',
      starter: true,
      bio: '说话轻声细语，倒班虽然辛苦但总带笑意，只盼找个知冷知热踏实过日子的人。',
      look: { face: 0, skin: 0, eyes: 'gentle_crescent', hair: 'shoulder_soft', hairColor: '#292220', outfit: 'cardigan_cream', acc: 'hairpin_flower' }
    },
    {
      id: 'c_zhaodayong',
      name: '赵大勇',
      gender: 'M',
      age: 30,
      job: '建材批发少东家',
      edu: '高中',
      district: '沿江绿道',
      marital: '未婚',
      hasKids: false,
      appTier: 2,
      styleTag: 'tough',
      wealthTier: 3,
      wealthSub: '江滨拆迁三套房',
      mainTrait: 'fiery',
      subTraits: ['嘴硬心软', '爱热闹'],
      hiddenTrait: 'fear_lonely',
      willingness: 68,
      patience: 65,
      trust: 50,
      scenePool: 'market',
      bio: '嗓门大脾气急，但街坊搬重物喊一声准帮忙，家里拆迁分了三套房却一直没遇到能接住他火气的人。',
      look: { face: 2, skin: 3, eyes: 'sharp_brows', hair: 'crew_cut', hairColor: '#221d1a', outfit: 'leather_polo', acc: 'gold_chain' }
    },
    {
      id: 'c_xumanli',
      name: '许曼丽',
      gender: 'F',
      age: 32,
      job: '县一中语文老师',
      edu: '硕士',
      district: '文昌路片区',
      marital: '离异',
      hasKids: false,
      appTier: 4,
      styleTag: 'cool',
      wealthTier: 2,
      wealthSub: '县城双职工',
      mainTrait: 'independent',
      subTraits: ['洁癖', '专一'],
      hiddenTrait: 'admire_strong',
      willingness: 62,
      patience: 70,
      trust: 55,
      scenePool: 'teachers',
      bio: '气质清冷出众的重点中学骨干教师，上一段婚姻因前夫太妈宝果断止损，宁缺毋滥。',
      look: { face: 3, skin: 0, eyes: 'phoenix_cool', hair: 'low_bun_elegant', hairColor: '#1e1b20', outfit: 'trench_silk', acc: 'glasses_gold' }
    },
    {
      id: 'c_wukai',
      name: '吴凯',
      gender: 'M',
      age: 27,
      job: '汽车4S店金牌销售',
      edu: '大专',
      district: '百花商业街',
      marital: '未婚',
      hasKids: false,
      appTier: 4,
      styleTag: 'edgy',
      wealthTier: 2,
      wealthSub: '稳定工薪有按揭',
      mainTrait: 'narcissist',
      subTraits: ['爱面子', '幽默'],
      hiddenTrait: 'secretly_insecure',
      willingness: 72,
      patience: 64,
      trust: 48,
      scenePool: 'milktea',
      bio: '发型一丝不苟、西装喷着淡香水的县城帅哥，挑对象第一眼先看颜值够不够带出去撑场面。',
      look: { face: 3, skin: 1, eyes: 'charm_narrow', hair: 'comma_styled', hairColor: '#2b201b', outfit: 'blazer_open', acc: 'sunglasses_head' }
    },
    {
      id: 'c_chenjiabao',
      name: '陈家宝',
      gender: 'M',
      age: 26,
      job: '街道办文员',
      edu: '本科',
      district: '东门老街',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'bookish',
      wealthTier: 3,
      wealthSub: '退休干部家庭',
      mainTrait: 'mama',
      subTraits: ['随和', '信缘分'],
      hiddenTrait: 'passive_marry',
      willingness: 46,
      patience: 72,
      trust: 45,
      scenePool: 'park',
      bio: '白净斯文、条件优渥，就是相亲时每聊三句就要掏手机问老妈满不满意。',
      look: { face: 0, skin: 0, eyes: 'gentle_round', hair: 'part_scholar', hairColor: '#252120', outfit: 'sweater_vest', acc: 'thermos' }
    },
    {
      id: 'c_tangtang',
      name: '唐小棠',
      gender: 'F',
      age: 24,
      job: '烘焙工作室甜点师',
      edu: '大专',
      district: '百花商业街',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'sweet',
      wealthTier: 2,
      wealthSub: '街口小生意',
      mainTrait: 'romantic',
      subTraits: ['感性', '爱热闹'],
      hiddenTrait: 'leave_county',
      willingness: 75,
      patience: 68,
      trust: 52,
      scenePool: 'milktea',
      bio: '身上总带着奶油香气的甜妹，憧憬电影般的浪漫告白，心里还藏着去省城开分店的梦。',
      look: { face: 1, skin: 0, eyes: 'sparkle_big', hair: 'twin_braid_ribbon', hairColor: '#5a3626', outfit: 'ruffle_dress', acc: 'ribbon_bow' }
    },
    {
      id: 'c_luoyuan',
      name: '陆远',
      gender: 'M',
      age: 31,
      job: '返乡电商创业者',
      edu: '本科',
      district: '南门交通口',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'sunny',
      wealthTier: 2,
      wealthSub: '镇上有自建房',
      mainTrait: 'ambitious',
      subTraits: ['专一', '急性子'],
      hiddenTrait: 'leave_county',
      willingness: 74,
      patience: 70,
      trust: 55,
      scenePool: 'station',
      bio: '从杭州回临江做脐橙生鲜电商的实干青年，做事风风火火，想找个能并肩奔日子的伙伴。',
      look: { face: 2, skin: 1, eyes: 'bright_determined', hair: 'fluffy_crop', hairColor: '#26201d', outfit: 'windbreaker_smart', acc: 'earphone_bt' }
    },
    {
      id: 'c_hexiuying',
      name: '何秀英',
      gender: 'F',
      age: 54,
      job: '退休粮站会计',
      edu: '中专',
      district: '古榕巷深处',
      marital: '丧偶',
      hasKids: true,
      appTier: 2,
      styleTag: 'neighbor',
      wealthTier: 2,
      wealthSub: '县城双职工',
      mainTrait: 'pragmatic',
      subTraits: ['洁癖', '随和'],
      hiddenTrait: 'fear_lonely',
      willingness: 64,
      patience: 76,
      trust: 50,
      scenePool: 'mahjong',
      bio: '儿女都在外地成家，家里收拾得一尘不染，想找个脾气温和、能一块早起买菜散步的老伴。',
      look: { face: 5, skin: 1, eyes: 'warm_senior', hair: 'bun_neat', hairColor: '#4c4644', outfit: 'knit_shawl', acc: 'jade_pendant' }
    },
    {
      id: 'c_zhengguodong',
      name: '郑国栋',
      gender: 'M',
      age: 58,
      job: '退休农机站工程师',
      edu: '大专',
      district: '沿江绿道',
      marital: '丧偶',
      hasKids: true,
      appTier: 2,
      styleTag: 'bookish',
      wealthTier: 2,
      wealthSub: '县城双职工',
      mainTrait: 'gentle',
      subTraits: ['幽默', '专一'],
      hiddenTrait: 'stubborn_heart',
      willingness: 66,
      patience: 80,
      trust: 54,
      scenePool: 'park',
      bio: '爱拉二胡也会修家里一切电器，老伴走后独居多年，待人温和儒雅。',
      look: { face: 5, skin: 2, eyes: 'warm_senior', hair: 'silver_back', hairColor: '#787470', outfit: 'cardigan_scholar', acc: 'glasses_black' }
    },
    {
      id: 'c_qianf贵',
      name: '刘富贵',
      gender: 'M',
      age: 35,
      job: '水产冷链老板',
      edu: '初中',
      district: '东门老街',
      marital: '离异',
      hasKids: true,
      appTier: 1,
      styleTag: 'rustic',
      wealthTier: 3,
      wealthSub: '家族开厂经商',
      mainTrait: 'generous',
      subTraits: ['爱热闹', '好胜'],
      hiddenTrait: 'secretly_insecure',
      willingness: 76,
      patience: 66,
      trust: 52,
      scenePool: 'market',
      bio: '长相糙了点还有点微胖，但生意做得风生水起，出手大方心眼实，总怕姑娘嫌弃自己没文化。',
      look: { face: 4, skin: 3, eyes: 'honest_round', hair: 'messy_short', hairColor: '#252220', outfit: 'boss_jacket', acc: 'gold_chain' }
    }
  ],

  // 随机生成词库
  SURNAMES: ['林', '周', '陈', '苏', '赵', '许', '吴', '唐', '陆', '何', '郑', '刘', '黄', '沈', '徐', '梁', '宋', '谢', '邓', '冯', '叶', '潘', '温', '罗'],
  NAMES_F: ['婉清', '雨桐', '佳怡', '秀芳', '晓敏', '思思', '雅琴', '静姝', '小燕', '诗涵', '秋月', '丽娟', '文静', '芷若', '梦洁', '翠翠', '佩珊', '舒然'],
  NAMES_M: ['志强', '浩然', '家豪', '文博', '建辉', '宇轩', '明哲', '国良', '阿伟', '泽楷', '子墨', '海涛', '振华', '嘉诚', '俊杰', '少华', '庆丰', '成龙'],

  JOBS_BY_SCENE: {
    market:     ['生鲜店主', '熟食铺老板', '社区团购团长', '粮油批发会计', '早点铺传人', '果园种植户'],
    park:       ['园林绿化员', '小学体育老师', '社区网格员', '退休职工', '药店执业药师', '市政工程监理'],
    milktea:    ['摄影师助理', '服装买手店主', '自媒体剪辑师', '美甲店老板', '健身教练', '奶茶研发师'],
    teachers:   ['中学数学老师', '县医院药剂师', '税务局科员', '银行大堂经理', '图书馆管理员', '幼儿园园长'],
    industrial: ['数控机床技师', '质检主管', '自动化工程师', '物流车队调度', '模具设计师', '厂区行政文员'],
    station:    ['省际大巴车长', '跨境电商运营', '返乡民宿掌柜', '快递网点站长', '工程测量员', '旅游专线导游'],
    mahjong:    ['收租包租公', '茶行掌柜', '古玩杂货店主', '退休教师', '私房菜老板', '装修工程包工头']
  }
};
