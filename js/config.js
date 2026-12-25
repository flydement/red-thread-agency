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
    4: { name: '春雨踏青季', bonusDesc: '江滨公园花开正好，散步约会更易打开话匣', dateBonus: 2, parkBonus: 1 },
    5: { name: '520 告白季', bonusDesc: '全县表白高峰，约会成功率与成单谢媒红包提升', dateBonus: 5, feeMult: 1.2 },
    6: { name: '端午龙舟节', bonusDesc: '江边看龙舟热闹非凡，外地打工青年短暂回乡', familiarityBonus: 2, walkInBonus: 1 },
    7: { name: '七夕相亲月', bonusDesc: '江滨公园相亲角人山人海，流动单身客源大增', parkBonus: 2, dateBonus: 4 },
    8: { name: '中秋团圆夜', bonusDesc: '老街灯谜与茶话会升温，长辈撮合热情高涨', dateBonus: 3, referralBonus: 0.1 },
    9: { name: '金秋同学会', bonusDesc: '老同学重逢季，转介绍增多，也容易触发前任涟漪', referralBonus: 0.15 },
    10: { name: '国庆婚礼季', bonusDesc: '喝喜酒受刺激，上门咨询意愿高涨', walkInBonus: 1 },
    11: { name: '初冬火锅季', bonusDesc: '天冷最适合吃顿热锅交心，夜市与包厢约会升温', dateBonus: 3 },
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
    { id: 'neighbor', name: '邻家', match: ['sunny', 'pure', 'rustic'], clash: ['cool', 'luxe'] },
    { id: 'glam',     name: '明艳', match: ['edgy', 'luxe', 'refined'], clash: ['pure', 'rustic'] }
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
    },
    4: {
      score: 4, weight: 0, name: '顶流豪门', baseFee: 18000,
      subTags: ['顶流片酬·全县收入断层第一', '一线商业代言不断', '聚光灯顶级身价'],
      desc: '全县收入断层第一的明星顶流身价，出手极阔绰，但伴随高强度舆论与聚光灯考验'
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
    flirtatious:{ id:'flirtatious', name:'风骚', adultOnly:true, appReq:2.5, wealthReq:2, hate:['冷淡'], desc:'外放大胆，擅长调情，对私下邀约更开放', quote:'喜欢就大方说出来，但要不要答应，还是我自己拿主意。' },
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
    'flirtatious:romantic':12, 'flirtatious:generous':8, 'flirtatious:guarded':-10, 'flirtatious:pragmatic':-7,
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
      mapPos: { x: 50, y: 32 },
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
      mapPos: { x: 10, y: 32 },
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
      mapPos: { x: 70, y: 32 },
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
      mapPos: { x: 50, y: 61 },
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
      mapPos: { x: 58, y: 10 },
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
      localStreetCareer: { job: '农民工', chance: 0.30, minAge: 45, maxAge: 50, gender: 'M', template: 'm_station_site_worker' },
      desc: '傍晚下班铃一响，技术员、工程师、年轻厂工和附近工地的工友从园区出来歇脚。',
      mapPos: { x: 10, y: 61 },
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
      localStreetCareer: { job: '农民工', chance: 0.14, minAge: 45, maxAge: 50, gender: 'M', template: 'm_station_site_worker' },
      desc: '南来北往的县城门户。返乡创业青年、跑车司机和省城回来的白领都在这儿落脚，节假日客流爆棚。',
      mapPos: { x: 30, y: 61 },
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
      mapPos: { x: 25, y: 10 },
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
    },
    teahouse: {
      id: 'teahouse',
      name: '古榕青砖茶馆',
      shortName: '古榕茶馆',
      district: '古榕巷口',
      unlockLevel: 1,
      goldenPeriods: [0, 1],
      bgTheme: 'teahouse',
      desc: '青砖黛瓦掩映竹影，一壶明前毛峰配一折慢评书。爱清静的文艺青年、体面职场人和退休长者都爱在这儿歇脚。',
      mapPos: { x: 42, y: 10 },
      keyNpc: {
        id: 'npc_wen',
        name: '茶馆温掌柜',
        role: '古榕茶社东家 · 县城雅集东道主',
        giftName: '紫砂茶宠与手工茶点',
        giftCost: 90,
        favorTip: '帮温掌柜整理茶席与评书排期（熟悉度+10，好感+12）',
        clueAction: '打听爱喝茶看书的靠谱单身常客',
        appearance: { gender: 'M', age: 44, face: 3, hair: 'short_part', hairColor: '#2c2523', outfit: 'tang_vest', acc: 'glasses_gold', appTier: 3 }
      },
      approaches: [
        { id: 'tea_pour', label: '斟一杯热茶聊聊本地旧书与慢生活', bonusStyle: ['bookish', 'artsy', 'pure'], rateBonus: 20 },
        { id: 'quiet_listen', label: '陪听半段评书自然打开话匣', bonusStyle: ['refined', 'cool', 'neighbor'], rateBonus: 16 },
        { id: 'warm_intro', label: '借茶席雅致氛围递上烫金名片', bonusStyle: ['luxe', 'sunny'], rateBonus: 14 }
      ]
    },
    nightmarket: {
      id: 'nightmarket',
      name: '滨江烟火夜市',
      shortName: '滨江夜市',
      district: '沿江夜市街',
      unlockLevel: 2,
      goldenPeriods: [2],
      weekendHot: true,
      bgTheme: 'nightmarket',
      desc: '入夜霓虹倒映江水，炭火烧烤、冰粉糖水香气四溢。下班放松的蓝领、司机、年轻创客和夜猫子都在这儿碰杯畅聊。',
      mapPos: { x: 70, y: 61 },
      keyNpc: {
        id: 'npc_ma',
        name: '烧烤老马',
        role: '夜市头号摊主 · 烟火夜生活百事通',
        giftName: '精酿啤酒与特制孜然',
        giftCost: 70,
        favorTip: '帮老马招呼两桌夜市客串场（熟悉度+10，好感+12）',
        clueAction: '打听爱吃宵夜的爽快单身男女',
        appearance: { gender: 'M', age: 48, face: 2, hair: 'crew_cut', hairColor: '#221f1e', outfit: 'jacket_work', acc: 'apron_cloth', appTier: 2 }
      },
      approaches: [
        { id: 'bbq_treat', label: '请串烤腰子和冰粉爽快破冰', bonusStyle: ['tough', 'rustic', 'sunny'], rateBonus: 20, cost: 22 },
        { id: 'river_breeze', label: '吹着江风聊起县城打拼不容易', bonusStyle: ['neighbor', 'edgy', 'sweet'], rateBonus: 16 },
        { id: 'jovial_toast', label: '笑着碰杯递上红线夜场联谊卡', bonusStyle: ['glam', 'luxe', 'refined'], rateBonus: 14 }
      ]
    },
    nightclub: {
      id: 'nightclub',
      name: '霓虹夜店·幻彩吧',
      shortName: '幻彩夜店',
      district: '西环夜巷',
      unlockLevel: 2,
      goldenPeriods: [2],
      weekendHot: true,
      adultOnly: true,
      bgTheme: 'nightclub',
      desc: '西环霓虹深处的成人夜场（仅限18+）。熬夜讨生活的调酒师、代驾、迷茫待业青年与渴望上岸的姑娘常在此歇脚。',
      mapPos: { x: 25, y: 84 },
      keyNpc: {
        id: 'npc_qiao',
        name: '调酒师小乔',
        role: '幻彩吧吧台主管 · 看透夜色冷暖',
        giftName: '无酒精青柠气泡饮',
        giftCost: 80,
        favorTip: '帮小乔整理晚场代驾与安全提醒牌（熟悉度+10，好感+12）',
        clueAction: '打听夜场里想找踏实归宿的成年男女',
        appearance: { gender: 'M', age: 30, face: 2, hair: 'short_part', hairColor: '#242024', outfit: 'cafe_apron', acc: 'lanyard', appTier: 3 }
      },
      approaches: [
        { id: 'warm_soda', label: '递杯热柠檬水聊聊「早点上岸安稳过日子」', bonusStyle: ['pure', 'neighbor', 'refined'], rateBonus: 20 },
        { id: 'bar_listen', label: '安静听对方吐露熬夜讨生活的委屈', bonusStyle: ['glam', 'edgy', 'cool'], rateBonus: 18 },
        { id: 'no_judge', label: '承诺严格保密、不带偏见认真帮介绍', bonusStyle: ['tough', 'sweet', 'sunny'], rateBonus: 16 }
      ]
    },
    ktv: {
      id: 'ktv',
      name: '午夜歌厅·金碧 KTV',
      shortName: '金碧KTV',
      district: '西环夜巷',
      unlockLevel: 2,
      goldenPeriods: [2],
      weekendHot: true,
      adultOnly: true,
      bgTheme: 'ktv',
      desc: '灯光昏黄的午夜量贩歌厅（仅限18+）。白天打零工、晚上来唱歌解闷的待业游民和经历坎坷的夜场从业者常在这里碰面。',
      mapPos: { x: 42, y: 84 },
      keyNpc: {
        id: 'npc_hua',
        name: '前台花姐',
        role: '金碧KTV老前台 · 嘴严心善的大姐',
        giftName: '润喉雪梨茶礼盒',
        giftCost: 75,
        favorTip: '帮花姐把关夜间拼房联谊名单（熟悉度+10，好感+12）',
        clueAction: '打听哪些成年客人真心想告别过去成个家',
        appearance: { gender: 'F', age: 43, face: 3, hair: 'perm_short', hairColor: '#3a2229', outfit: 'jacket_work', acc: 'silk_scarf', appTier: 2 }
      },
      approaches: [
        { id: 'tea_room', label: '邀到安静茶水间递上名片温和交谈', bonusStyle: ['pure', 'neighbor', 'bookish'], rateBonus: 19 },
        { id: 'song_praise', label: '顺势夸一句唱功不错拉近距离', bonusStyle: ['glam', 'sunny', 'sweet'], rateBonus: 17 },
        { id: 'reset_offer', label: '认真提起「事务所有帮扶转行重新开始」', bonusStyle: ['rustic', 'tough', 'edgy'], rateBonus: 20 }
      ]
    },
    morning_alley: {
      id: 'morning_alley',
      name: '老巷烟火早市',
      shortName: '老巷早市',
      district: '老街东段',
      unlockLevel: 1,
      goldenPeriods: [0],
      weekendHot: true,
      bgTheme: 'market',
      desc: '清晨六点豆浆油条飘香，青石巷口满是早起买菜的街坊、早餐摊主和实在热心的邻里，最容易遇到会过日子的踏实人。',
      mapPos: { x: 9, y: 10 },
      keyNpc: {
        id: 'npc_zhao_zaoshi',
        name: '油条赵叔',
        role: '老巷早市三十年早点摊主',
        giftName: '现磨黑芝麻糊礼盒',
        giftCost: 55,
        favorTip: '帮赵叔搭把手装豆浆（熟悉度+10，好感+12）',
        clueAction: '打听早起踏实顾家的单身青年',
        appearance: { gender: 'M', age: 52, face: 2, hair: 'crew_cut', hairColor: '#2c2624', outfit: 'jacket_work', acc: 'apron_cloth', appTier: 2 }
      },
      approaches: [
        { id: 'soy_chat', label: '端碗热豆浆夸句「早起的人最靠谱」', bonusStyle: ['neighbor', 'rustic', 'pure'], rateBonus: 20 },
        { id: 'recipe_talk', label: '聊起本地早点口味自然攀谈', bonusStyle: ['sweet', 'sunny', 'tough'], rateBonus: 16 },
        { id: 'card_hand', label: '递上印着老街地址的红线名片', bonusStyle: ['refined', 'bookish'], rateBonus: 14 }
      ]
    },
    creative_park: {
      id: 'creative_park',
      name: '旧棉纺文创市集',
      shortName: '文创市集',
      district: '红砖创意园',
      unlockLevel: 1,
      goldenPeriods: [1],
      weekendHot: true,
      bgTheme: 'milktea',
      desc: '老厂房改造的红砖市集，聚集了独立摄影师、烘焙甜点师、非遗手艺人与自媒体青年，文艺浪漫气息拉满。',
      mapPos: { x: 30, y: 32 },
      keyNpc: {
        id: 'npc_xu_curator',
        name: '策展人许晴',
        role: '红砖文创园市集主理人',
        giftName: '手工冷萃咖啡豆',
        giftCost: 75,
        favorTip: '帮许晴布置周末手作市集摊位（熟悉度+10，好感+12）',
        clueAction: '打听有才气又单身的青年主理人',
        appearance: { gender: 'F', age: 31, face: 1, hair: 'bob_sleek', hairColor: '#2e2422', outfit: 'trench_coat', acc: 'glasses_round', appTier: 4 }
      },
      approaches: [
        { id: 'craft_praise', label: '真诚赞美对方的手工作品或穿搭品味', bonusStyle: ['artsy', 'bookish', 'cool'], rateBonus: 20 },
        { id: 'coffee_invite', label: '请喝杯市集手冲聊起创作故事', bonusStyle: ['sweet', 'sunny', 'refined'], rateBonus: 17, cost: 20 },
        { id: 'salon_card', label: '递上事务所文艺沙龙邀请函', bonusStyle: ['glam', 'luxe', 'pure'], rateBonus: 15 }
      ]
    },
    river_jog: {
      id: 'river_jog',
      name: '滨江晨跑绿道',
      shortName: '滨江绿道',
      district: '临江绿道',
      unlockLevel: 1,
      goldenPeriods: [0, 2],
      weekendHot: true,
      bgTheme: 'park',
      desc: '江风清朗、塑胶跑道沿江蜿蜒。爱运动自律的医生、教师、宠物医生与阳光白领常来晨跑夜跑，身心状态极佳。',
      mapPos: { x: 90, y: 32 },
      keyNpc: {
        id: 'npc_lu_runner',
        name: '跑团团长陆哥',
        role: '临江十公里跑团发起人',
        giftName: '电解质运动水壶',
        giftCost: 65,
        favorTip: '帮陆哥分发晨跑补给水（熟悉度+10，好感+12）',
        clueAction: '打听自律爱运动的优质单身跑友',
        appearance: { gender: 'M', age: 34, face: 2, hair: 'short_part', hairColor: '#201d1c', outfit: 'sport_zip', acc: 'none', appTier: 3 }
      },
      approaches: [
        { id: 'water_offer', label: '递瓶温水顺势夸赞坚持锻炼真自律', bonusStyle: ['sunny', 'pure', 'tough'], rateBonus: 20 },
        { id: 'route_chat', label: '聊起江边跑步路线与周末徒步', bonusStyle: ['neighbor', 'cool', 'refined'], rateBonus: 16 },
        { id: 'club_invite', label: '邀请参加红线户外徒步联谊', bonusStyle: ['artsy', 'sweet', 'bookish'], rateBonus: 15 }
      ]
    },
    old_town_lane: {
      id: 'old_town_lane',
      name: '古城青石茶肆巷',
      shortName: '古城老街',
      district: '文昌古城',
      unlockLevel: 2,
      goldenPeriods: [1],
      weekendHot: true,
      bgTheme: 'teahouse',
      desc: '白墙黛瓦、灯笼轻摇的古城慢街。非遗手艺人、书画茶客与温和内敛的慢热单身常在此淘旧书、品清茶。',
      mapPos: { x: 75, y: 10 },
      keyNpc: {
        id: 'npc_shen_antique',
        name: '旧书铺沈老',
        role: '古城文昌巷老掌柜',
        giftName: '徽墨宣纸小笺',
        giftCost: 80,
        favorTip: '帮沈老晾晒整理旧书画册（熟悉度+10，好感+12）',
        clueAction: '打听常来古城品茶读书的温雅单身',
        appearance: { gender: 'M', age: 65, face: 3, hair: 'short_part', hairColor: '#5a5652', outfit: 'tang_vest', acc: 'glasses_gold', appTier: 3 }
      },
      approaches: [
        { id: 'book_chat', label: '借一本旧县志聊起慢节奏生活', bonusStyle: ['bookish', 'artsy', 'refined'], rateBonus: 20 },
        { id: 'tea_taste', label: '邀坐石凳共品一盏桂花乌龙', bonusStyle: ['pure', 'neighbor', 'sweet'], rateBonus: 17 },
        { id: 'sincere_card', label: '轻声自我介绍并递上手写名片', bonusStyle: ['cool', 'luxe'], rateBonus: 14 }
      ]
    },
    office_plaza: {
      id: 'office_plaza',
      name: '新城写字楼午休街',
      shortName: '写字楼街',
      district: '新城商务区',
      unlockLevel: 2,
      goldenPeriods: [1],
      weekendHot: false,
      bgTheme: 'teachers',
      desc: '玻璃幕墙下咖啡与轻食飘香，午休走出大楼的律师、金融白领、工程师与医护人员步履匆匆，最缺高效靠谱的红娘牵线。',
      mapPos: { x: 90, y: 61 },
      keyNpc: {
        id: 'npc_he_barista',
        name: '咖啡师何安',
        role: '写字楼大堂精品咖啡主理人',
        giftName: '手冲滤纸与燕麦奶礼盒',
        giftCost: 85,
        favorTip: '帮何安整理午高峰外卖咖啡袋（熟悉度+10，好感+12）',
        clueAction: '打听工作体面但圈子窄的单身白领',
        appearance: { gender: 'M', age: 29, face: 1, hair: 'short_part', hairColor: '#25211f', outfit: 'cafe_apron', acc: 'glasses_round', appTier: 3 }
      },
      approaches: [
        { id: 'efficient_pitch', label: '利落介绍「精准筛选、省时保密」服务', bonusStyle: ['refined', 'cool', 'luxe'], rateBonus: 20 },
        { id: 'coffee_break', label: '趁午休买杯拿铁聊聊下班后的理想生活', bonusStyle: ['bookish', 'artsy', 'sunny'], rateBonus: 17, cost: 25 },
        { id: 'warm_empathy', label: '体谅加班辛苦，承诺量身匹配体贴伴侣', bonusStyle: ['neighbor', 'pure', 'sweet'], rateBonus: 16 }
      ]
    },
    bistro_alley: {
      id: 'bistro_alley',
      name: '西环微醺小酒馆街',
      shortName: '小酒馆街',
      district: '西环微醺巷',
      unlockLevel: 2,
      goldenPeriods: [2],
      weekendHot: true,
      adultOnly: true,
      bgTheme: 'nightclub',
      desc: '暖黄串灯下的成年人清吧微醺巷（仅限18+）。下班小酌的律师、摄影师、主播、夜班医护与都市单身在此卸下疲惫、坦诚交心。',
      mapPos: { x: 58, y: 84 },
      keyNpc: {
        id: 'npc_lin_bistro',
        name: '清吧老板林舟',
        role: '晚风小酒馆主理人 · 故事倾听者',
        giftName: '手工桂花酿与烤坚果',
        giftCost: 90,
        favorTip: '帮林舟核对周末单身音乐会座位（熟悉度+10，好感+12）',
        clueAction: '打听常来小酌且真心想脱单的成年熟客',
        appearance: { gender: 'M', age: 36, face: 2, hair: 'short_part', hairColor: '#262120', outfit: 'trench_coat', acc: 'glasses_gold', appTier: 4 }
      },
      approaches: [
        { id: 'music_chat', label: '借民谣吉他声自然聊起彼此的理想伴侣', bonusStyle: ['artsy', 'cool', 'glam'], rateBonus: 20 },
        { id: 'sparkling_treat', label: '请一杯特调无酒精果饮温和破冰', bonusStyle: ['refined', 'sweet', 'sunny'], rateBonus: 18, cost: 25 },
        { id: 'sincere_listen', label: '安静听完工作吐槽再诚恳递上名片', bonusStyle: ['pure', 'neighbor', 'tough'], rateBonus: 16 }
      ]
    },
    police_compound: {
      id: 'police_compound',
      name: '警察局家属院',
      shortName: '警局家属院',
      district: '平安路片区',
      unlockLevel: 1,
      goldenPeriods: [0, 2],
      weekendHot: true,
      adultOnly: true,
      bgTheme: 'police_compound',
      desc: '老梧桐遮荫的红砖家属院（仅限18+）。院门口挂着平安执勤公告栏，傍晚篮球场满是刚下执勤的年轻刑警、民警、交警与法医，邻里热心靠谱，最看重人品与清白家风。',
      mapPos: { x: 91, y: 10 },
      keyNpc: {
        id: 'npc_zhao_police',
        name: '退休老赵政委',
        role: '县局退休老政委 · 家属院热心主心骨',
        giftName: '浓香茉莉茶与护膝礼盒',
        giftCost: 90,
        favorTip: '帮老赵整理院里平安宣传栏和光荣榜（熟悉度+10，好感+12）',
        clueAction: '打听警队与政法系统里踏实靠谱的单身青年',
        appearance: { gender: 'M', age: 61, face: 5, hair: 'crew_cut', hairColor: '#6d6b69', outfit: 'cardigan_scholar', acc: 'glasses_gold', appTier: 3 }
      },
      approaches: [
        { id: 'courtyard_tea', label: '在梧桐树下石桌泡茶，夸赞警队辛苦顺势聊缘分', bonusStyle: ['sunny', 'neighbor', 'tough'], rateBonus: 20 },
        { id: 'serious_vet', label: '郑重承诺严格核实人品家风，绝不糊弄牵线', bonusStyle: ['cool', 'bookish', 'refined'], rateBonus: 18 },
        { id: 'basketball_water', label: '在院内篮球场边递瓶矿泉水自然熟络', bonusStyle: ['pure', 'sweet', 'artsy'], rateBonus: 15 }
      ]
    },
    dock_billiards: {
      id: 'dock_billiards',
      name: '老码头台球巷',
      shortName: '台球巷',
      district: '西港老码头',
      unlockLevel: 1,
      goldenPeriods: [1, 2],
      weekendHot: true,
      adultOnly: true,
      bgTheme: 'dock_billiards',
      desc: '老码头红砖巷里的怀旧霓虹台球厅与深夜功夫茶摊（仅限18+）。爱打台球的爽快老哥、夜宵跑腿与行踪神秘的江湖人物常在此聚首，牵线前务必摸清底细。',
      mapPos: { x: 9, y: 84 },
      keyNpc: {
        id: 'npc_biao_dock',
        name: '台球厅彪哥',
        role: '老码头台球厅掌柜 · 江湖百事通',
        giftName: '铁观音老茶与冰镇汽水',
        giftCost: 80,
        favorTip: '帮彪哥整理台球杆和茶桌计分板（熟悉度+10，好感+12）',
        clueAction: '打听巷子里手头宽裕但缺伴的熟客底细',
        appearance: { gender: 'M', age: 44, face: 2, hair: 'crew_cut', hairColor: '#252222', outfit: 'jacket_work', acc: 'none', appTier: 2 }
      },
      approaches: [
        { id: 'dock_tea', label: '在霓虹招牌下递杯热功夫茶豪爽攀谈', bonusStyle: ['tough', 'edgy', 'luxe'], rateBonus: 20 },
        { id: 'pool_cheer', label: '夸赞一杆清台好手艺顺势递名片', bonusStyle: ['sunny', 'glam', 'cool'], rateBonus: 17 },
        { id: 'honest_chat', label: '坦诚聊聊想收心安稳过日子的心愿', bonusStyle: ['neighbor', 'rustic', 'refined'], rateBonus: 15 }
      ]
    },
    intl_district: {
      id: 'intl_district',
      name: '国际文化街',
      shortName: '国际街区',
      district: '涉外交流区',
      unlockLevel: 1,
      goldenPeriods: [0, 1, 2],
      weekendHot: true,
      adultOnly: true,
      bgTheme: 'intl_district',
      desc: '外文书店、手工烘焙坊、露天咖啡露台与双语路牌相映成趣（仅限18+）。常有在本地任教、行医、做设计或经营咖啡烘焙的各国友人漫步交流，适合结识跨国缘分！',
      mapPos: { x: 75, y: 84 },
      keyNpc: {
        id: 'npc_maya_cafe',
        name: '玛雅老板娘',
        role: '国际街双语书咖主理人 · 文化沙龙召集人',
        giftName: '手冲埃塞俄比亚咖啡豆礼盒',
        giftCost: 95,
        favorTip: '帮玛雅布置周末跨文化读书角（熟悉度+10，好感+12）',
        clueAction: '打听近期想在本地安家落户的各国友人',
        appearance: { gender: 'F', age: 34, face: 2, hair: 'bun_neat', hairColor: '#3a2a24', outfit: 'cardigan_warm', acc: 'glasses_gold', appTier: 3 },
        chatLines: [
          '来这里喝咖啡的各国朋友都很随和，牵跨国红线最重要的是先聊聊生活习惯和信仰尊重。',
          '这周来了几位新到大学任教的外教和国际诊所医生，想认识踏实顾家的本地朋友。'
        ]
      },
      approaches: [
        { id: 'bilingual_salon', label: '邀对方参加周末双语读书与手冲咖啡沙龙', bonusStyle: ['literary', 'artistic', 'smart_casual', 'elegant'], rateBonus: 20, cost: 25 },
        { id: 'culture_respect', label: '真诚询问饮食习惯、节日与信仰尊重底线', bonusStyle: ['career', 'steady', 'tech', 'retro'], rateBonus: 22 },
        { id: 'local_guide', label: '热情推荐县城宝藏餐馆与老街漫步路线', bonusStyle: ['lively', 'romantic', 'sunny', 'neighbor'], rateBonus: 18 }
      ]
    },
    film_studio: {
      id: 'film_studio',
      name: '星光影视片场街',
      shortName: '星光影城',
      district: '星光影视基地',
      unlockLevel: 1,
      goldenPeriods: [1, 2],
      weekendHot: true,
      adultOnly: true,
      bgTheme: 'film_studio',
      desc: '复古影城霓虹灯牌、场记板拱门与片场咖啡车林立（仅限18+）。常有回乡取景的顶流明星、导演、制片人、金牌经纪人与顶奢造型师出没，高颜值高收入云集！',
      mapPos: { x: 91, y: 84 },
      keyNpc: {
        id: 'npc_qi_director',
        name: '制片齐姐',
        role: '星光影城外联制片 · 圈内人脉王',
        giftName: '手冲精品咖啡与润喉糖礼盒',
        giftCost: 110,
        favorTip: '帮齐姐协调片场咖啡车和探班动线（熟悉度+10，好感+12）',
        clueAction: '打听剧组里想悄悄脱单的明星与幕后大咖',
        appearance: { gender: 'F', age: 38, face: 3, hair: 'bun_neat', hairColor: '#2c2220', outfit: 'trench_coat', acc: 'glasses_gold', appTier: 3 }
      },
      approaches: [
        { id: 'vip_privacy', label: '郑重承诺绝对保密VIP通道、严防狗仔打扰', bonusStyle: ['luxe', 'glam', 'cool'], rateBonus: 22 },
        { id: 'coffee_van', label: '在片场咖啡车递杯美式轻松聊圈内趣闻', bonusStyle: ['artsy', 'refined', 'sunny'], rateBonus: 18, cost: 25 },
        { id: 'sincere_match', label: '介绍「懂圈内节奏、抗压护航」的精准配对服务', bonusStyle: ['bookish', 'pure', 'sweet'], rateBonus: 16 }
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
    { id: 'milktea_date',name: '百花冰室喝茶', cost: 35,  baseBonus: 3, prefTraits: ['generous', 'gentle', 'insecure', 'lazy'],      desc: '甜滋滋不拘束，适合慢热年轻人破冰' },
    { id: 'night_market',name: '沿江夜市小吃', cost: 55,  baseBonus: 4, prefTraits: ['fiery', 'generous', 'honest', 'lazy'],     desc: '烟火气十足，吃顿烧烤什么端着的架子都放下了' },
    { id: 'cafe_corner', name: '梧桐街咖啡馆', cost: 85,  baseBonus: 5, prefTraits: ['independent', 'ambitious', 'narcissist', 'realistic'], desc: '安静有格调，白领与独立性格最买账' },
    { id: 'cinema_date', name: '临江影城看片', cost: 120, baseBonus: 6, prefTraits: ['romantic', 'gentle', 'narcissist'],         desc: '灯光一暗气氛升温，浪漫派的心头好' },
    { id: 'banquet_room',name: '老字号包厢饭局',cost: 280,baseBonus: 8, prefTraits: ['snob', 'mama', 'generous'],                desc: '排面拉满，适合看重家境和长辈意见的组合' },
    { id: 'teahouse_date',name: '古榕茶社听评书',cost: 65, baseBonus: 5, prefTraits: ['gentle', 'pragmatic', 'independent', 'honest'], desc: '竹影茶香不喧闹，细雨天尤佳，文艺与银发最青睐' },
    { id: 'bookstore_date',name: '文昌旧书店淘书',cost: 20,baseBonus: 3, prefTraits: ['romantic', 'gentle', 'independent', 'stingy'], desc: '花小钱挑一本旧书互赠，慢热文青一秒破冰' },
    { id: 'ancient_bookfair', name: '古镇书市淘旧藏', cost: 25, baseBonus: 4, prefTraits: ['romantic', 'gentle', 'independent', 'stingy'], desc: '青石巷口逛旧书摊、挑明信片，慢热文艺青年极易同频' },
    { id: 'riverside_cycling', name: '滨江骑行道吹风', cost: 15, baseBonus: 4, prefTraits: ['generous', 'fiery', 'independent', 'pragmatic'], desc: '租两辆单车沿江骑行，阳光微风里最容易卸下拘谨' },
    { id: 'pottery_studio', name: '手作陶艺坊拉坯', cost: 95, baseBonus: 6, prefTraits: ['gentle', 'romantic', 'honest', 'pragmatic'], desc: '一起捏杯子做手作，指尖互动默契满分、室内晴雨皆宜' },
    { id: 'street_stalls', name: '市井大排档宵夜', cost: 60, baseBonus: 5, adultOnly: true, prefTraits: ['fiery', 'generous', 'honest', 'lazy'], desc: '晚风小龙虾配冰汽水，热热闹闹聊开最见真性情（18+晚间）' },
    { id: 'hilltop_lookout', name: '山顶观景台看日落', cost: 40, baseBonus: 6, prefTraits: ['romantic', 'generous', 'ambitious', 'gentle'], desc: '俯瞰县城万家灯火与晚霞，浪漫升温指数拉满' },
    { id: 'charity_bazaar', name: '社区公益集市', cost: 10, baseBonus: 4, prefTraits: ['honest', 'gentle', 'generous', 'pragmatic'], desc: '一起逛义卖摊、逗流浪小动物，踏实暖心最拉好感' }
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
    },
    {
      id: 'flower_surprise',
      title: '夜市花摊前的眼神试探',
      triggerTrait: 'romantic',
      prompt: '路过卖茉莉手串的小摊，浪漫的一方放慢脚步多看了两眼，另一方却还在研究旁边的烤面筋。',
      choices: [
        { label: '悄悄给另一方发微信：买两串花送过去稳赚！', cost: 20, delta: 14, note: '淡淡茉莉香递到手里，嘴角根本压不住！' },
        { label: '发段话夸这叫烟火气与浪漫兼得', cost: 0, delta: 7, skill: 'eloquence', note: '两人笑着一手烤串一手闻花，氛围轻松极了。' },
        { label: '不动声色，看TA自己有没有眼力见', cost: 0, delta: -4, note: '错过了一次小悸动，心里默默扣了分。' }
      ]
    },
    {
      id: 'career_debate',
      title: '留县城还是去省城的夜谈',
      triggerTrait: 'ambitious',
      prompt: '两人散步走到临江大桥，话题不知不觉滑到未来三年规划——一个想往外闯，一个犹豫离家太远。',
      choices: [
        { label: '点拨两人先聊「一起变更好」而不是二选一', cost: 0, delta: 13, skill: 'insight', note: '从争论变成结盟，聊起了彼此的蓝图！' },
        { label: '托小美送两杯温热桂花拿铁压压节奏', cost: 35, delta: 8, note: '握着热杯吹江风，语气也柔软了下来。' },
        { label: '让他们自己争出个结果', cost: 0, delta: -5, note: '说到最后各自沉默，道别时有点客套。' }
      ]
    },
    {
      id: 'boundary_check',
      title: '突然被问起「什么时候生娃」',
      triggerTrait: 'independent',
      prompt: '才吃到一半，一方随口问了句「婚后是不是跟爸妈住、明年能不能要孩子」，对方筷子顿在了半空。',
      choices: [
        { label: '火速发语音提醒TA收回太急的话头', cost: 0, delta: 10, skill: 'eloquence', note: '赶紧笑称「我就是随口一说，听你的」，救回一局。' },
        { label: '教另一方大方幽默地亮明自己的边界', cost: 0, delta: 12, skill: 'insight', note: '既有主见又不失礼貌，反而赢得欣赏！' },
        { label: '保持沉默，由他们现场碰撞观念', cost: 0, delta: -7, note: '餐桌瞬间安静得能听见风扇声。' }
      ]
    },
    {
      id: 'waiter_spill',
      title: '隔壁桌碰洒了辣汤',
      triggerTrait: 'fiery',
      prompt: '店里人多，邻桌不小心把半碗辣汤溅到桌角，急脾气的一方腾地就要站起来理论。',
      choices: [
        { label: '先发消息安抚火气，再提醒顺手照顾对面情绪', cost: 0, delta: 11, skill: 'affinity', note: '火气压下去转而递纸巾问对方烫着没，瞬间加分！' },
        { label: '替店里垫份果盘赔个不是', cost: 30, delta: 9, note: '小插曲变成共同吐槽的笑料，距离拉近。' },
        { label: '任其发泄看另一方能不能接住脾气', cost: 0, delta: -6, note: '声音大了点，旁边几桌都看过来了。' }
      ]
    },
    {
      id: 'old_song',
      title: '路边音响放起旧情歌',
      triggerTrait: 'guarded',
      prompt: '百花街口突然响起十年前流行的慢歌，一方明显愣了神，笑容淡了几分。',
      choices: [
        { label: '发锦囊建议聊件眼下开心的琐事拉回当下', cost: 0, delta: 10, skill: 'insight', note: '话头轻轻一转，眼里重新有了笑意。' },
        { label: '请老板换首轻快的城市民谣', cost: 20, delta: 9, note: '熟悉又轻松的旋律让人慢慢卸下防备。' },
        { label: '什么也不做，静待气氛自然过去', cost: 0, delta: -3, note: '后半程略显拘谨，眼神总有点飘。' }
      ]
    },
    {
      id: 'pet_cafe',
      title: '街角橘猫蹭上裤脚',
      triggerTrait: 'gentle',
      prompt: '百花街那只出了名的肥橘猫歪头蹲在两人脚边呼噜噜转圈，瞬间把紧张气氛撞散了一半。',
      choices: [
        { label: '递上两小包猫条让两人一起蹲着逗猫', cost: 15, delta: 13, note: '并肩摸猫笑声不断，顺便聊起了彼此的小温柔！' },
        { label: '支招顺势聊起童年养宠物的趣事', cost: 0, delta: 9, skill: 'affinity', note: '原来两个人都心软爱小动物，好感蹭蹭涨！' },
        { label: '提醒离远点别沾一身猫毛', cost: 0, delta: -4, note: '对方嘴上应着，手却悄悄收了回去。' }
      ]
    },
    {
      id: 'elder_chess',
      title: '石桌边杀得难解难分',
      triggerTrait: 'pragmatic',
      prompt: '两位老伙计在公园石桌旁摆起残局，一方连输两盘还嘴硬说「刚才那步不算」。',
      choices: [
        { label: '端去一壶热普洱笑着打圆场「棋逢对手才有趣」', cost: 20, delta: 12, note: '笑呵呵握手言和，约好明早接着杀一盘！' },
        { label: '夸对方格局大、让棋懂得照顾人', cost: 0, delta: 8, skill: 'eloquence', note: '一句好听话把面子给足，俩人都乐开了花。' },
        { label: '站旁边认真指点谁走错了', cost: 0, delta: -5, note: '观棋不语真君子，场面一下更较真了。' }
      ]
    },
    {
      id: 'photo_booth',
      title: '大头贴机器前的犹豫',
      triggerTrait: 'lazy',
      prompt: '路过商场老式拍贴机，一方跃跃欲试拉袖子，另一方却担心拍出来表情僵硬不好看。',
      choices: [
        { label: '塞个硬币鼓励两人做个搞怪鬼脸留念', cost: 10, delta: 12, note: '捧着热乎乎的小贴纸笑成一团，成了珍贵的第一次合影！' },
        { label: '发微信支招改成在路边互拍风景照', cost: 0, delta: 7, note: '轻松自在没负担，气氛融洽不少。' },
        { label: '算了直接往前走吧', cost: 0, delta: -2, note: '少了一点小惊喜，走得规规矩矩。' }
      ]
    },
    {
      id: 'rainy_noodles',
      title: '深夜一碗热腾腾的酸菜面',
      triggerTrait: 'insecure',
      prompt: '约会快结束时微凉起风，两人拐进巷口老面馆，老板娘刚端出冒着白气的双人热面。',
      choices: [
        { label: '悄悄叮嘱一方把荷包蛋夹到对面碗里', cost: 0, delta: 14, skill: 'insight', note: '一个简单的夹蛋动作，瞬间暖透了没底气的心！' },
        { label: '托老板多加两勺招牌酸菜免收加料费', cost: 15, delta: 10, note: '吃得额头微微冒汗，话也比白天多了一倍。' },
        { label: '吃完各自扫码AA道别', cost: 0, delta: 1, note: '体面但略显生分。' }
      ]
    }
    ,
    {
      id: 'teahouse_chess',
      title: '茶馆残局的默契',
      triggerTrait: 'gentle',
      prompt: '隔壁老伯摆下象棋残局，其中一方忍不住指点两步，另一方端茶笑看没有催促。',
      choices: [
        { label: '鼓励两人合手破解残局赢一壶桂花茶', bonusA: 9, eloBonus: 4, note: '配合赢下老伯，两人相视一笑，气氛融洽得像老相识！' },
        { label: '安静续上热茶给他们留出二人世界', bonusA: 6, note: '细水长流的松弛感，让慢热的心防悄然卸下。' }
      ]
    },
    {
      id: 'night_bbq_spice',
      title: '夜市微辣还是特辣',
      triggerTrait: 'fiery',
      prompt: '烤串端上来，一方豪爽喊了变态辣，另一方其实不太能吃辣，正拿纸巾擦汗不好意思开口……',
      choices: [
        { label: '悄悄让老板加份冰粉与不辣年糕中和', bonusA: 8, note: '贴心照顾双方口味，豪爽派直夸对方真细致！' },
        { label: '打趣说「正好一人一半互补」', bonusA: 5, note: '一句话化解小尴尬，桌上笑声不断。' }
      ]
    },
    {
      id: 'rain_umbrella_teahouse',
      title: '突发小雨的一把伞',
      triggerTrait: 'romantic',
      prompt: '刚走出书店门口就飘起细雨，屋檐下两人只有一把折叠伞，谁都不好意思先迈步。',
      choices: [
        { label: '笑着递过去一句「共撑一把顺路走去车站吧」', bonusA: 10, note: '肩头轻轻靠在一起，雨声成了最动听的背景音。' },
        { label: '建议先躲进旁边茶馆再喝杯热茶等雨停', bonusA: 7, note: '雨停时话匣子已经完全打开，约好了下次再见。' }
      ]
    },
    {
      id: 'bookstore_note',
      title: '旧书页里的手写便签',
      triggerTrait: 'romantic',
      prompt: '两人在青石书店翻同一排散文集，竟翻出一张前人留下的「愿有岁月可回首」书签，双方同时笑出声。',
      choices: [
        { label: '提议各自写一句寄语夹回书页留作纪念', cost: 10, delta: 12, skill: 'insight', note: '文艺气场瞬间同频，两人约好下个月一起再来看那本书！' },
        { label: '夸两人眼光默契顺势聊起最爱的电影', cost: 0, delta: 7, note: '话题自然接上，氛围轻松又舒服。' }
      ]
    },
    {
      id: 'morning_market_breakfast',
      title: '早市豆浆油条的烟火气',
      triggerTrait: 'pragmatic',
      prompt: '顺路逛进县城早市，热腾腾的现炸油条配咸豆花香飘半条街，一方犹豫要不要讲究点去咖啡馆。',
      choices: [
        { label: '笑着招呼「就在巷口小桌吃顿地道早茶才最见真性情」', cost: 16, delta: 11, note: '边吹热气边聊柴米油盐，务实派心里直呼「这人能过日子」！' },
        { label: '尊重礼数还是带去临街清静茶座', cost: 35, delta: 6, note: '体面周到，给彼此留足了分寸感。' }
      ]
    },
    {
      id: 'riverside_lantern_walk',
      title: '江滨晚风与冰镇橘子汽水',
      triggerTrait: 'honest',
      prompt: '傍晚江边微风习习，小卖部冰柜里摆着玻璃瓶橘子汽水，两人并肩散步却都有点不好意思先开口。',
      choices: [
        { label: '帮着买两瓶汽水递过去，顺口聊聊小时候的县城趣事', cost: 12, delta: 10, note: '童年回忆一打开就收不住，憨厚紧张感一扫而空！' },
        { label: '留他们安静吹风看江景，不打扰节奏', cost: 0, delta: 6, note: '安静的陪伴反而让人觉得踏实不尴尬。' }
      ]
    },
    {
      id: 'old_bookstore_rain',
      title: '旧书店避雨共撑一把伞',
      triggerTrait: 'gentle',
      prompt: '午后突降一阵急雨，两人在老街旧书店屋檐下避雨，老板递来一把旧油纸伞，两人各自往伞边让着怕淋湿对方肩膀。',
      choices: [
        { label: '打趣提醒「往中间靠靠，省得两边肩膀都湿透」', cost: 0, delta: 11, skill: 'affinity', note: '两人笑着靠拢半步，雨帘里一路聊到巷口都舍不得分开！' },
        { label: '顺手买两杯热桂花茶让他们边喝边等雨停', cost: 18, delta: 9, note: '茶香混着旧书墨香，温柔氛围直接拉满。' }
      ]
    },
    {
      id: 'riverside_fireworks_jog',
      title: '江边夜跑撞见烟花',
      triggerTrait: 'sunny',
      prompt: '傍晚沿江绿道散步夜跑，对岸刚好有新人办喜酒放起满天烟花，江面映得一片金红，两人同时停下脚步抬头看呆了。',
      choices: [
        { label: '帮他们抓拍一张江边烟花剪影发给双方留念', cost: 0, delta: 12, skill: 'insight', note: '照片里两人笑眼弯弯，当晚回家就互道了晚安！' },
        { label: '递上两瓶温矿泉水，顺势聊起对未来小家的向往', cost: 10, delta: 8, note: '烟火气与浪漫感兼具，彼此心里都暖融融的。' }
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
      riskRate: 0.1,
      repPenalty: { conscience: -2 },
      desc: '凭红娘一张巧嘴把缺点夸成优点（不限次数，无花费，温和助推犹豫中的配对）。'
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
  EVENT_CATEGORIES: {
    finance:  { label: '财务理财', icon: '💰', color: '#a66314' },
    family:   { label: '家庭代际', icon: '👨‍👩‍👧', color: '#8d4b2d' },
    social:   { label: '社交八卦', icon: '💬', color: '#3f5f8a' },
    festival: { label: '岁时奇遇', icon: '🏮', color: '#c4312b' },
    agency:    { label: '红娘馆突发', icon: '📺', color: '#7a3b7d' },
    celebrity: { label: '明星风云', icon: '🌟', color: '#c98816' },
    intl_culture: { label: '跨国文化', icon: '🌍', color: '#2b6cb0' }
  },

  MARRIAGE_EVENTS: [
    {
      id: 'ev_intl_diet_harmony',
      category: 'intl_culture',
      requireInternational: true,
      title: '餐桌上的习惯磨合',
      mood: 'intl_culture',
      desc: '婚后第一次在家招待双方好友，中式家常菜与清真/西式饮食忌口产生了小分歧：一方习惯重油爆炒与传统菜肴，另一方则严格遵循清真饮食或清淡西餐习惯，厨房里气氛一度有点僵。',
      choices: [
        { label: '共同制定双菜单与分厨器具，互相尊重忌口', cost: 180, satDelta: 9, compDelta: 7, patienceDelta: 6, rep: { reliable: 2 }, outcome: '两人一起添置专用厨具并研究融合菜，既守住了饮食原则又吃得暖心。' },
        { label: '各吃各的外卖凑合一顿，先避开矛盾', cost: 60, satDelta: -3, compDelta: -2, patienceDelta: -2, outcome: '虽然没吵起来，但同桌吃饭少了烟火气，心里留了点小疙瘩。' },
        { label: '固执要求对方入乡随俗彻底迁就自己', cost: 0, satDelta: -15, compDelta: -12, patienceDelta: -14, rep: { reliable: -2 }, outcome: '对方觉得自己的信仰与生活底线未受尊重，爆发激烈争执，婚姻亮起红灯。' }
      ]
    },
    {
      id: 'ev_intl_holiday_schedule',
      category: 'intl_culture',
      requireInternational: true,
      title: '节日与周末作息冲突',
      mood: 'intl_culture',
      desc: '年底临近，春节团圆饭、圣诞礼拜/开斋节聚会与周末作息安排撞在了一起。双方亲友都盼着小两口到场，究竟先顾哪一边成了考验。',
      choices: [
        { label: '坦诚排期：今年各自重要节日轮流全力陪伴', cost: 220, satDelta: 10, compDelta: 8, patienceDelta: 7, rep: { conscience: 2 }, outcome: '把双方节日都写进家庭日历，彼此都感受到了满满的重视与尊重。' },
        { label: '干脆各自回各自亲友聚会，分开过节', cost: 0, satDelta: -4, compDelta: -4, patienceDelta: -3, outcome: '虽然省了奔波，但少了夫妻并肩过节的仪式感，彼此略显落寞。' },
        { label: '抱怨对方节日规矩太多，拒绝参加其礼拜/聚会', cost: 0, satDelta: -16, compDelta: -13, patienceDelta: -15, rep: { conscience: -2 }, outcome: '冷漠态度深深刺痛了伴侣的心，信仰与文化隔阂迅速加深，甚至提起离婚。' }
      ]
    },
    {
      id: 'ev_intl_family_boundary',
      category: 'intl_culture',
      requireInternational: true,
      title: '大家庭同住与独立边界',
      mood: 'intl_culture',
      desc: '长辈提出搬来同住方便照应日常，但跨国伴侣更看重小家庭的独立隐私空间与事前沟通，两种家庭观念在客厅里正面碰撞。',
      choices: [
        { label: '请长辈住同小区隔壁单元，保持「一碗汤的距离」', cost: 300, satDelta: 10, compDelta: 7, patienceDelta: 8, rep: { reliable: 2 }, outcome: '既照顾了孝心又守住了隐私边界，长辈与伴侣都竖起大拇指！' },
        { label: '先暂住一个月磨合看看，不提前立规矩', cost: 0, satDelta: -5, compDelta: -4, patienceDelta: -5, outcome: '生活作息与带娃观念不断产生小摩擦，双方都倍感疲惫。' },
        { label: '直接拍板让长辈搬进主卧，责怪伴侣「太见外」', cost: 0, satDelta: -15, compDelta: -12, patienceDelta: -14, outcome: '伴侣感到在家毫无话语权与空间，情绪彻底爆发，提出冷静分居。' }
      ]
    },
    {
      id: 'ev_intl_child_education',
      category: 'intl_culture',
      requireInternational: true,
      title: '双语与信仰启蒙讨论',
      mood: 'intl_culture',
      desc: '两人认真聊起未来孩子的成长规划：希望孩子接受怎样的双语教育、是否参与宗教礼仪或保持自由选择，双方各自都有坚持的理想蓝图。',
      choices: [
        { label: '约定双语并行、开放介绍双方文化，由孩子长大自主选择', cost: 120, satDelta: 11, compDelta: 9, patienceDelta: 8, rep: { prestige: 2 }, outcome: '理性开明的共识让两人对未来充满期待，感情更上一层楼。' },
        { label: '先搁置分歧，等以后有了孩子再慢慢争论', cost: 0, satDelta: -3, compDelta: -3, patienceDelta: -2, outcome: '核心价值分歧悬而未决，偶尔聊起还是会让气氛冷下来。' },
        { label: '强硬坚持必须完全按单一信仰/传统路线培养', cost: 0, satDelta: -17, compDelta: -14, patienceDelta: -16, outcome: '价值观底层冲突难以调和，双方开始怀疑这段跨国婚姻能否走下去。' }
      ]
    },
    {
      id: 'ev_intl_language_nuance',
      category: 'intl_culture',
      requireInternational: true,
      title: '双语表达引发的小误会',
      mood: 'intl_culture',
      desc: '一句中文里的客套话被直译成外语后，伴侣误以为自己哪里做得不够好，闷闷不乐地独自在阳台吹风，直到红娘回访才发现是语境误会。',
      choices: [
        { label: '坐下来慢聊语境，顺便互教三句暖心土味情话', cost: 40, satDelta: 9, compDelta: 6, patienceDelta: 6, outcome: '误会解开后两人笑作一团，约定以后有困惑当场直说不憋着。' },
        { label: '发个表情包敷衍过去，懒得细解释', cost: 0, satDelta: -4, compDelta: -3, patienceDelta: -4, outcome: '表面翻篇了，可语言隔阂带来的孤独感悄悄积攒了起来。' },
        { label: '不耐烦抱怨「跟你说话真费劲」', cost: 0, satDelta: -14, compDelta: -11, patienceDelta: -13, outcome: '一句话伤透了异国他乡伴侣的心，冷战持续升级。' }
      ]
    },
    {
      id: 'ev_intl_relocation_visit',
      category: 'intl_culture',
      requireInternational: true,
      title: '跨国探亲与事业取舍',
      mood: 'intl_culture',
      desc: '伴侣故乡的亲人思念甚切，恰逢一份海外远程/外派机会出现；但本地事业正处上升期，一年回几趟娘家/故乡与机票预算需要重新规划。',
      choices: [
        { label: '设立「年度跨国探亲基金」，每年错峰同飞一次', cost: 350, satDelta: 11, compDelta: 8, patienceDelta: 8, rep: { reliable: 2 }, outcome: '踏实的财务与假期规划彻底安抚了思乡之情，夫妻默契倍增。' },
        { label: '只让伴侣独自回去探亲，自己忙工作不陪同', cost: 150, satDelta: -4, compDelta: -3, patienceDelta: -4, outcome: '长途飞行独自奔波，伴侣心里难免泛起孤单。' },
        { label: '以花钱太多为由反对频繁回国探亲', cost: 0, satDelta: -16, compDelta: -13, patienceDelta: -15, outcome: '伴侣感到自己被困在异乡且不被理解，婚姻陷入严重危机。' }
      ]
    },
    {
      id: 'ev_intl_home_cooking_joy',
      category: 'intl_culture',
      requireInternational: true,
      title: '厨房里的跨国美食夜',
      mood: 'intl_culture',
      desc: '周末傍晚，夫妻俩在厨房互相教学各自的家乡拿手菜——手工饺子配摩洛哥薄荷茶/法式苹果塔，香气飘满楼道，邻里街坊纷纷点赞！',
      choices: [
        { label: '热情打包几份送给左右邻舍，办场小型文化品鉴', cost: 80, satDelta: 10, compDelta: 8, patienceDelta: 7, rep: { prestige: 3, conscience: 2 }, outcome: '跨国小家庭成了楼道里的开心果，口碑与感情双丰收！' },
        { label: '留作两人浪漫烛光晚餐，拍照发圈留念', cost: 30, satDelta: 8, compDelta: 6, patienceDelta: 5, outcome: '温馨甜蜜的二人世界让文化差异化作最动人的日常浪漫。' }
      ]
    },
    {
      id: 'ev_intl_west_roast',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['white'],
      title: '感恩节/圣诞烤鸡大翻车',
      mood: 'intl_culture',
      desc: '家庭聚餐这天，外籍伴侣信心满满地想烤一只金黄火鸡配土豆泥，结果温控没掌握好烤得微焦，正撞上长辈端出的红烧肉。',
      choices: [
        { label: '笑着把微焦火鸡改做成手撕沙拉，与红烧肉同桌拼盘', cost: 60, satDelta: 11, compDelta: 9, patienceDelta: 8, rep: { prestige: 2 }, outcome: '中西合璧的餐桌笑声不断，长辈反而夸伴侣手巧有趣。' },
        { label: '点几份外卖披萨急救，大家边聊文化趣事边吃', cost: 100, satDelta: 7, compDelta: 5, patienceDelta: 6, outcome: '虽然没吃到完美火鸡，但轻松化解了尴尬，气氛融洽。' },
        { label: '当场抱怨折腾半天浪费食材', cost: 0, satDelta: -10, compDelta: -8, patienceDelta: -9, outcome: '原本满怀期待的节日惊喜变成冷场，双方心里都憋着委屈。' }
      ]
    },
    {
      id: 'ev_intl_west_video_call',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['white'],
      title: '跨时区视频见家长',
      mood: 'intl_culture',
      desc: '因为时差，远洋父母终于约在周末清晨连线视频，想看看孩子在临江的小家和生活近况。',
      choices: [
        { label: '提前准备双语问候与家乡特产镜头，耐心互动', cost: 40, satDelta: 10, compDelta: 8, patienceDelta: 8, rep: { conscience: 2 }, outcome: '屏幕那头的父母连连点赞，跨洋亲情瞬间拉近一大步。' },
        { label: '简单打个招呼就让伴侣独自聊完', cost: 0, satDelta: -5, compDelta: -4, patienceDelta: -5, outcome: '伴侣虽然理解语言门槛，但仍希望得到更多主动陪伴。' }
      ]
    },
    {
      id: 'ev_intl_black_music_night',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['black'],
      title: '热烈节奏 · 社区音乐夜',
      mood: 'intl_culture',
      desc: '伴侣在国际文化街的小露台办起手鼓音乐与手冲咖啡之夜，热情邀请左右邻里和红线事务所一同体验家乡律动。',
      choices: [
        { label: '帮忙协调场地与茶点，全场一起欢快打拍子', cost: 90, satDelta: 13, compDelta: 10, patienceDelta: 9, rep: { prestige: 4, conscience: 2 }, outcome: '街坊们直呼大开眼界，夫妻俩的口碑与心情一起飞涨！' },
        { label: '在家安静听歌喝咖啡，享受温暖二人世界', cost: 30, satDelta: 8, compDelta: 6, patienceDelta: 6, outcome: '轻松惬意的旋律让彼此更懂得欣赏对方的文化根脉。' }
      ]
    },
    {
      id: 'ev_intl_black_spice_market',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['black'],
      title: '香料市集寻味记',
      mood: 'intl_culture',
      desc: '伴侣想念家乡的炖菜风味，却在县城菜市场转了两圈没找齐香料，眼神里透着一点点想家的失落。',
      choices: [
        { label: '网购加跑遍进口小铺凑齐香料，一起做一顿特别晚餐', cost: 80, satDelta: 11, compDelta: 9, patienceDelta: 8, outcome: '熟悉的家乡香气扑鼻而来，伴侣感动得眼眶微微发亮。' },
        { label: '安慰先用本地八角桂皮凑合一下', cost: 0, satDelta: -6, compDelta: -5, patienceDelta: -5, outcome: '虽然填饱了肚子，但那份淡淡的思乡情没能被真正安放。' }
      ]
    },
    {
      id: 'ev_intl_jp_bento',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['japan'],
      title: '樱花季便当与礼仪小插曲',
      mood: 'intl_culture',
      desc: '周末春游，日本伴侣早起做了配色精致的便当并细心准备了手帕与湿巾，却因为本地亲戚随口夸“太客气像见外”而有点拘谨。',
      choices: [
        { label: '温柔解释双方表达关心的方式不同，一起开心享用便当', cost: 40, satDelta: 11, compDelta: 9, patienceDelta: 8, rep: { conscience: 2 }, outcome: '细致的体贴被大家真正看见，春游合影格外温馨。' },
        { label: '笑着打圆场说下次直接大碗吃面更自在', cost: 0, satDelta: 4, compDelta: 3, patienceDelta: 2, outcome: '气氛缓和了，但伴侣还是悄悄记住了要更放松一些。' }
      ]
    },
    {
      id: 'ev_intl_jp_declutter',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['japan'],
      title: '断舍离与囤货大战',
      mood: 'intl_culture',
      desc: '日本伴侣推崇极简收纳，定期清理闲置物品；偏偏本地长辈爱囤米面油与塑料袋，阳台差点爆发“空间拉锯战”。',
      choices: [
        { label: '购置统一收纳箱划分专属储物角，兼顾整洁与实用', cost: 90, satDelta: 10, compDelta: 9, patienceDelta: 8, outcome: '既留住了长辈的安心感，也保住了客厅的清爽秩序！' },
        { label: '一刀切强行扔掉长辈囤的日用品', cost: 0, satDelta: -10, compDelta: -8, patienceDelta: -9, outcome: '长辈心疼唠叨了好几天，家里一时有些僵硬。' }
      ]
    },
    {
      id: 'ev_intl_kr_ramen',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['korea'],
      title: '深夜泡菜拉面与家族礼节',
      mood: 'intl_culture',
      desc: '周末熬夜追剧，韩国伴侣煮起热腾腾的泡菜拉面，顺便聊起长辈聚会时敬语、座次与夹菜的细微礼节。',
      choices: [
        { label: '一边嗦面一边认真记下几句实用敬语与礼节', cost: 30, satDelta: 10, compDelta: 9, patienceDelta: 8, outcome: '伴侣笑得眉眼弯弯，直言这份用心比礼物还珍贵。' },
        { label: '笑着说“到了中国就不用讲究那么多”敷衍过去', cost: 0, satDelta: -6, compDelta: -5, patienceDelta: -6, outcome: '伴侣嘴上没说什么，心里却觉得自己的家庭习惯没被重视。' }
      ]
    },
    {
      id: 'ev_intl_kr_skincare',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['korea'],
      title: '护肤与拍照大作战',
      mood: 'intl_culture',
      desc: '约会出门前，韩国伴侣认真完成了六步护肤与穿搭检查，还拉着对方一起拍九宫格情侣照留念。',
      choices: [
        { label: '开心配合护肤与找角度合照，把甜蜜发进相册', cost: 50, satDelta: 11, compDelta: 8, patienceDelta: 7, outcome: '两人状态清爽亮眼，连路过的街坊都夸郎才女貌！' },
        { label: '嫌步骤太慢在门口不停催促', cost: 0, satDelta: -7, compDelta: -6, patienceDelta: -7, outcome: '原本充满仪式感的出门瞬间变得匆忙扫兴。' }
      ]
    },
    {
      id: 'ev_intl_sea_soup',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['sea'],
      title: '雨季热带香料汤锅',
      mood: 'intl_culture',
      desc: '连绵雨季湿冷袭人，东南亚伴侣用香茅、柠檬叶与生姜熬出一锅热气腾腾的热带汤锅，想替大家驱散寒意与疲惫。',
      choices: [
        { label: '添置鲜虾与时蔬一起煮锅，邀好友小聚共享', cost: 70, satDelta: 11, compDelta: 9, patienceDelta: 8, rep: { prestige: 2 }, outcome: '酸辣清香暖遍全身，连湿漉漉的阴雨天也变得温柔起来。' },
        { label: '因为不习惯香茅味道只吃白米饭', cost: 0, satDelta: -6, compDelta: -5, patienceDelta: -5, outcome: '伴侣略微失落，决定下次提前问清口味再下厨。' }
      ]
    },
    {
      id: 'ev_intl_sea_festival',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['sea'],
      title: '泼水节/开斋节市集邀约',
      mood: 'intl_culture',
      desc: '东南亚伴侣兴奋地准备了家乡特色糕点与花环，邀请另一半去国际街市集感受热带节庆的热闹祝福。',
      choices: [
        { label: '换上清爽服饰一起逛市集、送祝福拍照', cost: 60, satDelta: 12, compDelta: 9, patienceDelta: 8, rep: { prestige: 3 }, outcome: '笑声与彩灯交织，两人的感情在异域节庆氛围里迅速升温。' },
        { label: '借口太挤太吵拒绝出门', cost: 0, satDelta: -8, compDelta: -7, patienceDelta: -7, outcome: '伴侣独自提着糕点回来，眼里少了刚才的光彩。' }
      ]
    },
    {
      id: 'ev_intl_visa_language',
      category: 'intl_culture',
      requireInternational: true,
      targetRegions: ['any'],
      title: '居留续签与双语备考',
      mood: 'intl_culture',
      desc: '临近签证续签与中文口语测试，一堆双语表格与预约材料堆在书桌上，伴侣最近明显有些焦虑。',
      choices: [
        { label: '一起整理清单、每晚陪练半小时情景对话', cost: 50, satDelta: 12, compDelta: 10, patienceDelta: 9, rep: { conscience: 2 }, outcome: '顺利通过续签与口语测试！两人击掌相拥，信任感倍增。' },
        { label: '觉得材料太麻烦让伴侣自己想办法', cost: 0, satDelta: -12, compDelta: -10, patienceDelta: -10, outcome: '孤立无援的焦虑让伴侣对在异乡定居产生了深深的动摇。' }
      ]
    },
    {
      id: 'ev_overseas_credential',
      category: 'intl_culture',
      requireOverseasEdu: true,
      title: '落户档案与学历认证',
      mood: 'intl_culture',
      desc: '办理海外留服学历认证与本地落户档案对接，跑了几趟窗口仍缺一份译文公证，海归伴侣有点焦头烂额。',
      choices: [
        { label: '请假陪跑翻译公证并一起整理材料袋', cost: 80, satDelta: 11, compDelta: 9, patienceDelta: 8, rep: { conscience: 2 }, outcome: '一次性顺利过审拿到认证书！伴侣感激不已，直夸有你在真安心。' },
        { label: '抱怨流程太麻烦早知道就在本地读了', cost: 0, satDelta: -8, compDelta: -7, patienceDelta: -8, outcome: '本就疲惫的伴侣心里一沉，对沟通多了一层小心翼翼。' }
      ]
    },
    {
      id: 'ev_overseas_reunion',
      category: 'intl_culture',
      requireOverseasEdu: true,
      title: '同学会 · 留学回忆杀',
      mood: 'intl_culture',
      desc: '周末参加海外留学同窗聚会，大家用外语夹杂中文聊起当年的图书馆通宵与异国租房趣事，另一半在一旁略感插不上话。',
      choices: [
        { label: '主动牵起伴侣的手介绍给大家，并把趣事笑着翻译分享', cost: 60, satDelta: 11, compDelta: 9, patienceDelta: 8, rep: { prestige: 2 }, outcome: '伴侣迅速融入欢声笑语，还顺便交到了几位热心的海归朋友！' },
        { label: '只顾着和老同学畅聊，忽略了身旁的伴侣', cost: 0, satDelta: -9, compDelta: -6, patienceDelta: -7, outcome: '回程路上有些安静，小小醋意与孤单需要好好安抚。' }
      ]
    },
    {
      id: 'ev_overseas_lifestyle',
      category: 'intl_culture',
      requireOverseasEdu: true,
      title: '中西生活节奏磨合',
      mood: 'intl_culture',
      desc: '海归伴侣习惯早起一杯黑咖啡、看重独立边界感；本地家人则偏爱热乎早粥与周末随时串门，两种生活节奏在客厅轻轻碰撞。',
      choices: [
        { label: '约定工作日各自节奏、周末留出温馨家庭聚餐时间', cost: 40, satDelta: 10, compDelta: 9, patienceDelta: 8, outcome: '既有呼吸感又有烟火气，小日子过得舒心又体面！' },
        { label: '强硬要求一方彻底按另一方习惯改', cost: 0, satDelta: -9, compDelta: -8, patienceDelta: -8, outcome: '谁也不想被完全否定，磨合变成了拉锯。' }
      ]
    },
    {
      id: 'ev_overseas_career_choice',
      category: 'intl_culture',
      requireOverseasEdu: true,
      title: '海归创业 vs 进国企抉择',
      mood: 'intl_culture',
      desc: '眼前摆着两个机会：一个是和留学伙伴合伙做跨境品牌创业，风险高回报大；一个是稳妥体面的本地企事业单位岗位。',
      choices: [
        { label: '理性算清家庭现金流与风险底线，支持其稳健闯一闯', cost: 120, satDelta: 10, compDelta: 8, patienceDelta: 7, rep: { prestige: 3 }, outcome: '共同制定的财务计划让人踏实，无论结果如何都并肩同行。' },
        { label: '强烈反对折腾，要求必须选安稳铁饭碗', cost: 0, satDelta: -8, compDelta: -7, patienceDelta: -8, outcome: '伴侣虽然表面妥协，心里却留下了没被理解的遗憾。' }
      ]
    },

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
    },
    {
      id: 'holiday_red_packet',
      title: '过年双方老人红包厚薄',
      desc: '快到年关，小两口为给哪边长辈封多少红包差点吵起来，电话打来请红娘拿主意。',
      choices: [
        { label: '帮定「基础同额 + 心意小礼」折中方案', cost: 80, satDelta: 10, warmUp: true, note: '账面公平、礼数周到，两边长辈直夸懂事。' },
        { label: '建议各管各家自己发', cost: 0, satDelta: -4, note: '表面省事，私下还是暗暗较起了劲。' }
      ]
    },
    {
      id: 'career_city',
      title: '省城分公司调岗邀请',
      desc: '一方突然拿到去省城涨薪调岗的机会，小家庭面临异地还是辞职同行的艰难抉择。',
      choices: [
        { label: '组织茶桌复盘，帮算半年试行期账本', cost: 0, satDelta: 9, note: '有了退路和期限，焦虑一下子少了一半。' },
        { label: '直劝「稳妥起见别折腾了」', cost: 0, satDelta: -7, note: '留下来的一方心里总压着一丝遗憾。' }
      ]
    },
    {
      id: 'baby_plan',
      title: '亲戚酒桌上的催生连环问',
      desc: '周末喝完表哥喜酒，满桌亲戚催着两人明年添丁，回家路上谁也没说话。',
      choices: [
        { label: '送去两张电影票帮小两口喘口气谈清规划', cost: 100, satDelta: 11, warmUp: true, note: '把节奏握回自己手里，两人笑着约定顺其自然。' },
        { label: '顺着长辈的话劝早生早省心', cost: 0, satDelta: -6, note: '压力更大了，回家冷战了一整晚。' }
      ]
    },
    {
      id: 'neighbor_gossip',
      title: '老街茶摊的闲话误会',
      desc: '有爱嚼舌根的街坊乱传一方婚前有过相亲波折，惹得另一方心里犯了嘀咕。',
      choices: [
        { label: '亲自出面请茶摊几位大姨澄清并把话说透', cost: 50, satDelta: 10, note: '谣言止于红娘一张稳嘴，小夫妻反而更珍惜彼此。' },
        { label: '劝他们别理外人闲话', cost: 0, satDelta: -3, note: '话虽没错，心里那根小刺还没完全拔掉。' }
      ]
    },
    {
      id: 'pet_debate',
      title: '家里能不能再养只小奶猫',
      desc: '一方下班在雨夜捡回一只流浪小猫，另一方担心掉毛抓沙发，打电话来求红娘断案。',
      choices: [
        { label: '赞助一张宠物除毛滚刷和疫苗券帮忙定家规', cost: 60, satDelta: 11, warmUp: true, note: '小猫成了家庭开心果，两人天天围着它商量起名字！' },
        { label: '劝两人尽快送给别人别添麻烦', cost: 0, satDelta: -4, note: '话很现实，但捡猫那一方心里失落了好几天。' }
      ]
    },
    {
      id: 'class_reunion',
      title: '高中同学会上的小醋意',
      desc: '一方参加完十年同学会回来手机响个不停，另一方越看越闷声不吭。',
      choices: [
        { label: '建议趁周末大方带着伴侣一起约几位老同学喝茶', cost: 50, satDelta: 10, warmUp: true, note: '把彼此介绍进圈子，猜疑瞬间烟消云散！' },
        { label: '劝其以后少参加聚会免得误会', cost: 0, satDelta: -5, note: '表面消停了，心里却觉得被管得太紧。' }
      ]
    },
    {
      id: 'anniversary_trip',
      title: '结婚一周年的小惊喜',
      desc: '快到领证一周年，两人都在悄悄打听对方最想去哪儿过节。',
      choices: [
        { label: '帮忙订好周边古镇两日小住攻略与花束', cost: 120, satDelta: 14, warmUp: true, note: '朋友圈九宫格甜翻了半条老街，街坊都夸你媒做得好！' },
        { label: '鼓励两人各自写一封手写感谢信', cost: 0, satDelta: 9, note: '没花一分钱却把眼眶读红了，平淡日子闪着光。' }
      ]
    }
    ,
    {
      id: 'night_stall_business',
      title: '要不要在夜市支个副业小摊',
      category: 'finance',
      artMood: 'finance_wave',
      desc: '婚后手头有点紧，一方兴致勃勃想周末去滨江夜市摆个冰粉糖水摊，另一方担心太累又怕熟人撞见。',
      choices: [
        { label: '红娘出点子「试摆两周体验烟火气」', sat: 8, cost: 60, note: '结果生意红火赚回本钱，夫妻俩反而越干越带劲！' },
        { label: '劝他们先守好主业保重身体', sat: 3, cost: 0, note: '稳扎稳打虽少了惊喜，但也少了争执劳累。' }
      ]
    },
    {
      id: 'teahouse_elder_visit',
      title: '公婆爱泡茶馆怕乱花钱',
      category: 'family',
      artMood: 'family_table',
      desc: '老人退休后每天去古榕茶馆坐着，一方觉得花点茶钱图个开心没啥，另一方心疼钱总爱念叨几句。',
      choices: [
        { label: '帮他们办张平价街坊月卡当孝敬心意', sat: 9, cost: 120, note: '老人乐得合不拢嘴，小两口也少了嘴皮摩擦！' },
        { label: '劝小辈换位思考多陪老人家聊聊天', sat: 4, cost: 0, note: '情绪安抚下来，家里气氛暖了不少。' }
      ]
    },
    {
      id: 'flower_shop_anniv',
      title: '结婚纪念日的意外小惊喜',
      category: 'festival',
      artMood: 'festival_warm',
      desc: '忙碌一年差点忘了纪念日，下班路过花店才猛然想起，心里慌慌张张来找红娘支招。',
      choices: [
        { label: '帮忙定制一束当季小雏菊附上手写便签', sat: 10, cost: 80, note: '一开门看见花与诚挚的话，对方眼眶都亮了！' },
        { label: '提醒回家亲自做顿拿手热菜赔罪', sat: 6, cost: 0, note: '热腾腾的烟火饭菜照样暖到了心坎里。' }
      ]
    },
    {
      id: 'baby_full_moon_banquet',
      title: '宝宝满月酒与抓周小宴',
      requireChildren: true,
      desc: '家里迎来了小宝贝，两家老人对办满月酒和周岁抓周的排场意见不一：一方想请遍亲友热闹风光，另一方想精简省钱留作育儿基金。',
      choices: [
        { label: '红娘牵头定「温馨家宴+定制伴手红蛋」折中方案', cost: 80, satDelta: 12, warmUp: true, note: '既给足了两家老人面子又省下大笔开销，全家举杯夸红娘周到！' },
        { label: '建议小两口把预算摊开坦诚商量，一切量力而行', cost: 0, satDelta: 7, note: '把账算明白后各自退让一步，小家反而更齐心。' }
      ]
    },
    {
      id: 'baby_first_words',
      title: '宝宝第一次开口叫爸妈',
      requireChildren: true,
      desc: '小宝贝咿咿呀呀蹦出第一个清晰音节，小两口笑闹着争「明明先叫的是爸爸/妈妈」，顺手把视频发来跟红娘报喜！',
      choices: [
        { label: '送上祝福并寄份县城手工虎头鞋小礼物', cost: 45, satDelta: 11, warmUp: true, note: '收到虎头鞋小两口甜得合不拢嘴，直说逢年过节一定常回事务所看你！' },
        { label: '语音热热闹闹夸赞宝宝聪明机灵', cost: 0, satDelta: 6, note: '满屏欢笑声，家里烟火气暖意融融。' }
      ]
    },
    {
      id: 'kindergarten_choice',
      title: '幼儿园择园起小拌嘴',
      requireChildren: true,
      desc: '眼看宝宝快到入园年纪，一方主张报离家步行五分钟的县实验公办园，另一方看中新区带绘本馆的民办双语园，两人各执一词。',
      choices: [
        { label: '陪他们理清接送时间与家庭预算，约定先去两家试听再定', cost: 30, satDelta: 10, warmUp: true, note: '把情绪拉回实际体验，试听完两人很快达成一致！' },
        { label: '提醒双方别为育儿焦虑伤了夫妻和气', cost: 0, satDelta: 5, note: '冷静下来后互相道了歉，决定周末一起去探园。' }
      ]
    },
    {
      id: 'anniversary_surprise_letter',
      title: '翻出当年相亲旧票根',
      desc: '大扫除时翻出了当年在红线事务所牵线留下的约会电影票根和茶馆小票，一方提议重走一遍初次约会路线。',
      choices: [
        { label: '帮忙联系老茶馆预留当年那张靠窗位并附赠桂花糕', cost: 65, satDelta: 13, warmUp: true, note: '坐在老位置重温初见心动，两人感动得给事务所送来一面锦旗！' },
        { label: '鼓励他们拍张今昔对比合影留念', cost: 0, satDelta: 8, note: '照片发到街坊群里收获满满点赞，甜蜜感直线回升。' }
      ]
    },
    {
      id: 'affair_midnight_chat',
      title: '深夜暧昧消息截图风波',
      isAffairCrisis: true,
      desc: '半夜手机屏幕接连亮起，备注为「老同学」的联系人发来数条越界问候。配偶截了图气得浑身发抖，连夜打电话向红娘哭诉。',
      choices: [
        { label: '私下约齐双方查明真相，当面删联立规矩（-¥80）', cost: 80, satDelta: 8, conscienceDelta: 3, warmUp: true, affairOutcome: 'mediated', note: '把话说透并当面断了越界联系，当事人红着脸认错，危机总算稳住。' },
        { label: '先帮着打圆场压下闲话，私下叮嘱赶紧收心', cost: 0, satDelta: 3, discreetDelta: 2, conscienceDelta: -2, affairOutcome: 'hushed', note: '表面风平浪静没传进街坊耳朵，但对方心里仍留了一根刺。' },
        { label: '底线已破难再将就，建议冷静体面分开（劝离婚）', cost: 0, satDelta: 0, conscienceDelta: 2, triggerDivorce: true, affairOutcome: 'divorced', note: '你尊重当事人的底线与尊严，协助双方好聚好散体面办妥了手续。' }
      ]
    },
    {
      id: 'affair_business_receipts',
      title: '邻县出差多出的两张票根',
      isAffairCrisis: true,
      desc: '整理换季外套时，口袋里掉出两张邻县电影院与情侣套餐票根，日期恰好对上对方说「加班手机没电」的那天晚上。',
      choices: [
        { label: '出面做中间人核实来龙去脉并促膝深谈（-¥60）', cost: 60, satDelta: 7, conscienceDelta: 3, warmUp: true, affairOutcome: 'mediated', note: '一番对质与推心置腹后，犯错一方彻底断念并交出工资卡表决心。' },
        { label: '劝发现一方先别闹大，给彼此留点体面慢慢观察', cost: 0, satDelta: 1, discreetDelta: 1, conscienceDelta: -1, affairOutcome: 'hushed', note: '暂且按下了火气，但家里好几天都闷着低气压。' },
        { label: '欺瞒比争吵更伤人，支持对方体面止损离婚', cost: 0, satDelta: 0, conscienceDelta: 2, triggerDivorce: true, affairOutcome: 'divorced', note: '与其在猜忌里内耗，不如体面分开重新开始。' }
      ]
    },
    {
      id: 'affair_nightmarket_gossip',
      title: '夜市烧烤摊撞见熟人流言',
      isAffairCrisis: true,
      desc: '热心街坊深夜去滨江夜市吃串，撞见夫妻中一方与异性并肩说笑甚欢，第二天风言风语传遍了整条老街。',
      choices: [
        { label: '登门把当事人和老街坊都约清，当面澄清划界限（-¥50）', cost: 50, satDelta: 9, reliableDelta: 2, conscienceDelta: 2, warmUp: true, affairOutcome: 'mediated', note: '误会与分寸一并说清，小两口重拾信任，老街坊也不再乱嚼舌根。' },
        { label: '托茶馆熟人帮忙压一压县城闲话，少提此事', cost: 20, satDelta: 2, discreetDelta: 3, affairOutcome: 'hushed', note: '流言很快平息下来，小两口决定关起门来自己消化。' },
        { label: '屡劝不听情分已尽，协助体面分开', cost: 0, satDelta: 0, conscienceDelta: 1, triggerDivorce: true, affairOutcome: 'divorced', note: '两人平和签字散伙，回头各自重回事务所寻找更合适的人。' }
      ]
    },
    {
      id: 'affair_coworker_rides',
      title: '同事频繁顺路接送生嫌隙',
      isAffairCrisis: true,
      desc: '单位新同事连续两周下班「顺路」接送，小区门口碰见几次后，夫妻俩从阴阳怪气升级到了分房冷战。',
      choices: [
        { label: '邀小两口喝茶调解，约定以后聚会都带上伴侣（-¥40）', cost: 40, satDelta: 10, conscienceDelta: 2, warmUp: true, affairOutcome: 'mediated', note: '把社交圈大方敞亮给伴侣看，猜疑瞬间烟消云散！' },
        { label: '私下劝吃醋一方大度些，别把同事关系想歪', cost: 0, satDelta: -3, affairOutcome: 'hushed', note: '对方嘴上答应了，心里却觉得连红娘都在偏袒。' },
        { label: '长期缺乏边界感太消耗，建议冷静考虑分开', cost: 0, satDelta: 0, conscienceDelta: 1, triggerDivorce: true, affairOutcome: 'divorced', note: '双方商量后决定和平离婚，各自重新出发。' }
      ]
    },
    {
      id: 'affair_twist_surprise',
      title: '虚惊一场：深夜外出竟是暗中攒惊喜',
      isAffairCrisis: true,
      isTwist: true,
      desc: '连着一星期早出晚归、回家还总背着人回消息，配偶急得红着眼眶来找红娘求助。你帮忙一打听，原来TA是偷偷去邻街打零工攒钱，想给伴侣买心仪已久的礼物补家用！',
      choices: [
        { label: '顺水推舟帮着揭开温暖真相，附赠一束鲜花助兴（-¥40）', cost: 40, satDelta: 15, conscienceDelta: 3, prestigeDelta: 2, warmUp: true, affairOutcome: 'mediated', note: '误会解除瞬间抱头痛哭又破涕为笑，甜翻了整条巷子！' },
        { label: '笑着把实情告诉对方，提醒以后再好的惊喜也别瞒着让人悬心', cost: 0, satDelta: 11, conscienceDelta: 2, warmUp: true, affairOutcome: 'mediated', note: '一场大乌龙反倒把两人的心贴得更紧了。' },
        { label: '把两人拉到事务所喝杯桂花茶好好聊聊透明沟通', cost: 0, satDelta: 8, reliableDelta: 1, affairOutcome: 'mediated', note: '小两口相视一笑，约好以后家里大事小事都坦诚商量。' }
      ]
    },
    {
      id: 'inlaw_cooking_clash',
      title: '婆媳做饭口味大作战',
      artMood: 'warm_anniversary',
      desc: '婆婆偏爱重油咸香的家乡炖菜，年轻小辈却习惯少油清淡的减脂餐，餐桌上为了多放一勺盐闹得面红耳赤。',
      choices: [
        { label: '出主意「一荤一素分锅做，周末轮流掌勺」并送套分格餐盘（-¥45）', cost: 45, satDelta: 10, conscienceDelta: 1, warmUp: true, note: '各吃各的顺口又热闹，婆媳俩反而互相夸起对方的手艺！' },
        { label: '劝小辈顺着老人多忍让两口', cost: 0, satDelta: 2, note: '餐桌表面和气了，但心里难免还有点憋屈。' }
      ]
    },
    {
      id: 'relative_loan_dilemma',
      title: '老家盖房与亲戚借钱风波',
      artMood: 'affair_crisis',
      desc: '老家远房亲戚盖新房差三万块钱，开口找小两口周转。一方顾念亲情想立刻转钱，另一方担心有去无回伤了小家积蓄。',
      choices: [
        { label: '教他们定下「量力借一小笔+正规写借条」的体面边界', cost: 0, satDelta: 9, reliableDelta: 2, warmUp: true, note: '既保全了亲戚脸面又守住了小家底线，两人都服气！' },
        { label: '劝他们婉拒借钱，先把自家房贷和应急金捂紧', cost: 0, satDelta: 5, note: '虽得罪了半个远亲，但小两口心里踏实多了。' },
        { label: '鼓励咬牙全借出去攒人情', cost: 0, satDelta: -5, note: '钱转出去当晚两人就因为手头紧拌了嘴。' }
      ]
    },
    {
      id: 'weekend_hustle_stall',
      title: '两人合伙摆个周末小摊',
      artMood: 'affair_twist',
      desc: '小两口商量周末傍晚去江滨广场摆摊卖手作柠檬茶和烤肠，既能补贴家用又想试试夫妻档的默契。',
      choices: [
        { label: '红娘帮忙在街坊群里转发吆喝捧场（-¥30）', cost: 30, satDelta: 12, prestigeDelta: 2, warmUp: true, note: '头一晚就卖断货净赚四百多，小两口数着零钱乐开了花！' },
        { label: '提醒他们别熬太晚，当成周末约会体验就好', cost: 0, satDelta: 7, note: '没太累着，收摊后还顺路吹了江风吃夜宵。' }
      ]
    },
    {
      id: 'national_day_visit',
      title: '国庆自驾回娘家还是婆家',
      artMood: 'warm_anniversary',
      desc: '七天长假将至，两边老人都早早杀鸡备菜盼着团聚，小两口在客厅拿着日历为先回哪家争执不下。',
      choices: [
        { label: '排好「前三天婆家、后三天娘家，顺道带特产」双赢行程', cost: 40, satDelta: 11, reliableDelta: 1, warmUp: true, note: '两头老人都眉开眼笑，小两口路上还拍了一堆风景照！' },
        { label: '提议今年把两边老人一起接到县城聚顿团圆饭', cost: 60, satDelta: 13, conscienceDelta: 2, warmUp: true, note: '一大家子热热闹闹围坐一桌，成了老街佳话！' }
      ]
    },
    {
      id: 'sudden_layoff_test',
      title: '一方突然遭遇行业裁员',
      artMood: 'affair_crisis',
      desc: '厂里/公司突发裁员，其中一方拿着补偿金失魂落魄回到家，既焦虑断供又怕在伴侣面前抬不起头。',
      choices: [
        { label: '帮忙牵线县城熟人打听靠谱岗位并宽慰伴侣共度难关（-¥50）', cost: 50, satDelta: 13, conscienceDelta: 3, reliableDelta: 2, warmUp: true, note: '患难见真情！伴侣一句「有我在别怕」让感情瞬间升华！' },
        { label: '建议先喘口气休息半月，一起盘点家庭备用金', cost: 0, satDelta: 7, note: '把账算清楚后焦虑消了一大半，决定慢慢找合适工作。' }
      ]
    },
    {
      id: 'midnight_vet_run',
      title: '家里毛孩子半夜生病跑诊所',
      artMood: 'affair_twist',
      desc: '养的小橘猫/小土狗半夜突然呕吐发蔫，一方急得直掉眼泪要立刻送急诊，另一方睡眼惺忪嘟囔着诊所太贵。',
      choices: [
        { label: '连夜帮忙联系县城值班兽医站并垫付挂号费（-¥60）', cost: 60, satDelta: 12, conscienceDelta: 2, warmUp: true, note: '天亮时毛孩子活蹦乱跳了，两人并肩吃着早点笑出了泪花！' },
        { label: '安抚双方先冷静按急救指南照看，天一亮就去复查', cost: 0, satDelta: 6, note: '虚惊一场后两人互相道了歉，感情更默契。' }
      ]
    },
    {
      id: 'new_neighbor_noise',
      title: '老街新租客深夜吵闹起摩擦',
      artMood: 'warm_anniversary',
      desc: '楼上新搬来爱熬夜打游戏的年轻租客，半夜脚步声吵得小两口睡不好，两人商量是上门理论还是直接找物业。',
      choices: [
        { label: '提议拎袋水果笑着上门沟通，远亲不如近邻（-¥25）', cost: 25, satDelta: 9, discreetDelta: 1, warmUp: true, note: '新邻居不好意思地连忙铺上隔音垫，两家还成了饭搭子！' },
        { label: '建议先找社区物业出面协调，免得伤和气', cost: 0, satDelta: 5, note: '物业沟通后安静了不少，小两口终于睡了个安稳觉。' }
      ]
    },
    {
      id: 'silver_square_dance',
      title: '银发夫妻广场舞C位与体检互伴',
      requireSenior: true,
      artMood: 'warm_anniversary',
      desc: '两位长辈婚后越活越年轻，一个热衷在江滨广场领舞交际，一个惦记着按时去县医院做秋季体检，互相拌着嘴却又处处挂念。',
      choices: [
        { label: '帮老两口预约县医院双人体检套餐，下午一起去听评书（-¥70）', cost: 70, satDelta: 14, conscienceDelta: 3, warmUp: true, note: '老两口牵着手去体检又牵着手逛茶馆，羡煞一众老街坊！' },
        { label: '打趣劝老伴「陪跳两曲再陪去体检，两全其美」', cost: 0, satDelta: 9, note: '两位长辈笑得合不拢嘴，夕阳红日子过得有滋有味。' }
      ]
    },
    {
      id: 'ev_second_child_press',
      title: '双方父母催生二胎/三胎',
      requireChildren: true,
      artMood: 'baby_milestone',
      desc: '家庭聚餐上双方长辈又提起了「趁年轻再生一个作伴」，小两口一边算着托育账单、一边看着长辈期待的眼神左右为难。',
      choices: [
        { label: '帮小两口列份育儿时间与预算表，温和同长辈沟通「先养好眼前娃」', cost: 40, satDelta: 11, conscienceDelta: 3, warmUp: true, note: '有理有据又给足长辈台阶，小两口松了老大一口气，默契更上一层！' },
        { label: '鼓励夫妻俩先关起门把真实想法对齐，再统一口径回应家里', cost: 0, satDelta: 7, reliableDelta: 2, note: '夫妻先站成一条心，家里长辈见两人商量得妥帖也不再硬催。' },
        { label: '随口附和长辈「多子多福嘛」，让小两口自己扛着', cost: 0, satDelta: -10, conscienceDelta: -2, note: '小两口觉得没人理解自己的压力，回家闷声冷战了好几天。' }
      ]
    },
    {
      id: 'ev_buy_car_debate',
      title: '夫妻合伙买车纠结',
      artMood: 'warm_anniversary',
      desc: '攒下一笔积蓄后，一方看中省油耐开的紧凑代步车，另一方想一步到位买辆大空间新能源SUV方便周末带全家出游，在4S店门口僵住了。',
      choices: [
        { label: '陪他们算清油电保养与五年总账，折中选了高性价比家用款（-¥50茶歇）', cost: 50, satDelta: 12, reliableDelta: 3, warmUp: true, note: '账目一清二楚，两人都觉得对方是为小家精打细算，高高兴兴提了车！' },
        { label: '提议先各自试驾半小时，把「周末自驾游」和「日常通勤」需求排个序', cost: 0, satDelta: 8, note: '试驾完笑声不断，顺顺当当敲定了心仪车型。' },
        { label: '劝他们干脆咬牙贷款买顶配，面子最重要', cost: 0, satDelta: -11, conscienceDelta: -2, note: '月供压力上来后两人频频为油费账单拌嘴。' }
      ]
    },
    {
      id: 'ev_old_trade_relapse',
      title: '夜色复返 · 旧业重操',
      isAffairCrisis: true,
      isOldTradeRelapse: true,
      requireUnreformedOldTrade: true,
      artMood: 'affair_crisis',
      desc: '婚后始终没能落定一份稳妥的正经出路，近来晚归与旧圈子的往来渐多。县城里传得快，流言很快传回家里，另一半神色渐冷，夫妻间的信任与感情明显下滑。',
      choices: [
        { label: '资助转行并托人介绍正经工作 (-¥380 · 彻底转正)', cost: 380, satDelta: 6, compDelta: 5, reformOldTrade: true, conscienceDelta: 5, reliableDelta: 4, warmUp: true, note: '帮她正式转行落定了正经工作，彻底告别旧圈子，夫妻卸下心结、关系重新回暖，此后不再复发！' },
        { label: '出面深入调解安抚 (-¥80 · 暂缓矛盾)', cost: 80, satDelta: -4, compDelta: -3, conscienceDelta: 1, note: '暂时稳住了家里情绪，但只要还没正式转正，后续仍可能因生计与旧圈子再起风波。' },
        { label: '睁一只眼闭一只眼、放任不管', cost: 0, satDelta: -16, compDelta: -10, conscienceDelta: -3, reliableDelta: -2, note: '流言愈演愈烈，夫妻信任出现明显裂痕，满意度与契合度双双大幅下滑。' }
      ]
    },
    {
      id: 'ev_weekend_cooking_battle',
      title: '厨房争霸 · 咸口甜口大对决',
      artMood: 'warm_anniversary',
      desc: '周末小两口心血来潮比赛下厨，一方坚持红烧肉要放冰糖，另一方觉得咸鲜才正宗，锅铲碰得叮当响，笑着把你拉来当评委！',
      choices: [
        { label: '两边各夹一筷子大赞「一甜一咸绝配」，顺手送瓶手工陈醋 (-¥20)', cost: 20, satDelta: 10, compDelta: 4, patienceDelta: 12, reliableDelta: 2, note: '两位大厨都笑得合不拢嘴，饭桌气氛甜得冒泡！' },
        { label: '提议以后单双周轮流当主厨，谁掌勺听谁的', cost: 0, satDelta: 7, compDelta: 3, patienceDelta: 8, note: '简单公平的家务约定让小日子越过越有滋味。' }
      ]
    },
    {
      id: 'ev_holiday_travel_plan',
      title: '小长假去哪儿 · 躺平派与特种兵之争',
      artMood: 'warm_anniversary',
      desc: '难得凑出三天年假，一方想在古镇民宿睡到自然醒喝茶，另一方做了密密麻麻的打卡攻略，行李箱还没收完先拌起嘴来。',
      choices: [
        { label: '帮他们拆成「前两天逛景点、最后一天民宿躺平」折中行程', cost: 0, satDelta: 9, compDelta: 5, patienceDelta: 14, reliableDelta: 2, note: '两个人的心愿都照顾到了，高高兴兴拖着箱子出发！' },
        { label: '赞助一张双人温泉套票让他们彻底松弛一下 (-¥60)', cost: 60, satDelta: 12, compDelta: 6, patienceDelta: 18, conscienceDelta: 2, note: '泡完温泉回来满脸笑意，连说红娘比旅游顾问还懂人心！' }
      ]
    },
    {
      id: 'ev_v18_promotion_feast',
      title: '伴侣升职加薪 · 登门送喜糖分红',
      artMood: 'birth_joy',
      desc: '好消息传来！夫妻中一方凭踏实肯干顺利升职加薪，两人特地在老街买了喜糖和好茶登门报喜，说多亏成家后心稳了干劲更足！',
      choices: [
        { label: '收下喜糖顺便送上红线事务所定制祝福贺卡 (-¥30)', cost: 30, satDelta: 11, compDelta: 5, patienceDelta: 14, prestigeDelta: 2, reliableDelta: 2, note: '小两口喜笑颜开，还在朋友圈狠狠夸了红线事务所一把！' },
        { label: '笑着送上祝福并叮嘱「升职更要多抽空陪伴侣」', cost: 0, satDelta: 8, compDelta: 3, patienceDelta: 10, conscienceDelta: 1, note: '贴心叮嘱让两人心里暖融融的。' }
      ]
    },
    {
      id: 'ev_v18_rescue_puppy',
      title: '街角合力救助走失小狗 · 暖心上报',
      artMood: 'baby_milestone',
      desc: '晚饭后散步时小两口合力护下了一只受惊走失的小狗，一路联系失主安全送回，社区群和县城公众号都夸这对小夫妻有爱心！',
      choices: [
        { label: '在店里红榜贴出暖心故事并送份宠物零食小礼包 (-¥25)', cost: 25, satDelta: 10, compDelta: 5, patienceDelta: 12, conscienceDelta: 3, prestigeDelta: 2, note: '善意让两人更有默契，事务所口碑也跟着水涨船高！' },
        { label: '热情点赞转发，夸他们是模范暖心夫妻', cost: 0, satDelta: 7, compDelta: 3, patienceDelta: 8, conscienceDelta: 1, note: '两人笑着说以后还要一起多做暖心事。' }
      ]
    },
    {
      id: 'ev_v18_hometown_parcel',
      title: '老家寄来满箱土特产 · 烟火暖心',
      artMood: 'warm_anniversary',
      desc: '双方老家不约而同寄来两大箱腊味、干货和手工点心，小两口忙着分装给街坊，还特地拎了一袋来请红娘尝鲜！',
      choices: [
        { label: '回赠一盒养生花茶祝两家常来常往 (-¥35)', cost: 35, satDelta: 9, compDelta: 4, patienceDelta: 12, reliableDelta: 2, note: '两家亲家越走越近，小家庭的底气也更足了。' },
        { label: '开心收下并拉着他们喝杯热茶唠家常', cost: 0, satDelta: 6, compDelta: 3, patienceDelta: 8, note: '一杯热茶聊得其乐融融。' }
      ]
    },
    {
      id: 'ev_v18_rainy_umbrella',
      title: '暴雨夜车站送伞 · 患难见真情',
      artMood: 'warm_anniversary',
      desc: '傍晚突降倾盆大雨，下班被困在公交站的一方正发愁，抬头就看见伴侣卷着裤脚拎着两把伞和干毛巾一路小跑赶来！',
      choices: [
        { label: '帮他们定一顿热乎乎的姜茶砂锅粥暖暖身子 (-¥40)', cost: 40, satDelta: 12, compDelta: 6, patienceDelta: 16, conscienceDelta: 2, note: '患难时刻的奔赴最动人，两人感情直接升温一大截！' },
        { label: '在手账记下这段暖心佳话并电话问候', cost: 0, satDelta: 8, compDelta: 4, patienceDelta: 10, note: '平淡日子里的真心最让人踏实。' }
      ]
    },
    {
      id: 'ev_v18_relative_loan',
      title: '亲戚登门借大钱 · 夫妻意见撕裂',
      artMood: 'affair_crisis',
      desc: '一方亲戚突然登门开口借一笔大额周转资金，一个怕伤和气想答应，一个担心掏空小家存款坚决反对，两人吵得不可开交！',
      choices: [
        { label: '出面支招「量力而行、立正规借条并由双方共同商定上限」 (-¥40)', cost: 40, satDelta: 2, compDelta: 2, patienceDelta: 6, reliableDelta: 2, note: '既守住了小家居家底线又给足了情面，风波总算平稳化解。' },
        { label: '劝他们先各自冷静，暂时不管亲戚家务事', cost: 0, satDelta: -9, compDelta: -5, patienceDelta: -10, note: '僵局持续发酵，两人心里都憋着一股委屈。' }
      ]
    },
    {
      id: 'ev_v18_appliance_breakdown',
      title: '家电连环罢工 · 账单压得喘不过气',
      artMood: 'affair_crisis',
      desc: '热水器漏水、冰箱不制冷接连找上门，修理费换新费一笔接一笔，小两口对着账单互相埋怨当初谁乱花钱，家里气压极低。',
      choices: [
        { label: '帮忙联系熟人维修师傅打折并送张家电补贴券 (-¥60)', cost: 60, satDelta: 4, compDelta: 2, patienceDelta: 10, conscienceDelta: 2, note: '省下一大笔开销，两人松了口气也互相道了歉。' },
        { label: '安慰几句「过日子难免有磕绊」让他们自己消化', cost: 0, satDelta: -8, compDelta: -4, patienceDelta: -8, note: '现实账单压力让双方情绪紧绷了不少。' }
      ]
    },
    {
      id: 'ev_v18_inlaw_clash',
      title: '双方父母习惯碰撞 · 夹心饼干两头难',
      artMood: 'affair_crisis',
      desc: '家里长辈小住期间，围绕作息、饮食和花钱习惯频频摩擦，小两口夹在中间左右为难，回到卧室忍不住互相数落起来。',
      choices: [
        { label: '约小两口喝茶传授「各劝自家父母、统一小家口径」沟通法 (-¥30)', cost: 30, satDelta: 4, compDelta: 3, patienceDelta: 10, reliableDelta: 2, note: '学会站在同一战线后，代际摩擦立刻缓和了大半！' },
        { label: '觉得清官难断家务事，建议忍一忍就过去', cost: 0, satDelta: -10, compDelta: -5, patienceDelta: -12, note: '委屈越积越深，夫妻俩的耐心肉眼可见地滑坡。' }
      ]
    },
    {
      id: 'ev_v18_midnight_ping',
      title: '深夜手机弹消息 · 猜忌盘问起波澜',
      artMood: 'affair_crisis',
      desc: '深夜手机接连震动弹出陌生头像消息，敏感的一方越想越不对劲当场盘问，另一方嫌对方不信任摔下手机，气氛瞬间僵住！',
      choices: [
        { label: '温和引导双方坦诚说清来龙去脉并约定边界感 (-¥30)', cost: 30, satDelta: 3, compDelta: 2, patienceDelta: 8, discreetDelta: 2, note: '说开后发现只是工作群乌龙，但彼此也更懂得照顾对方安全感。' },
        { label: '置之不理，让两人自己熬过冷战', cost: 0, satDelta: -11, compDelta: -6, patienceDelta: -12, note: '误会没有及时解开，猜忌的种子悄悄埋进了心里。' }
      ]
    },
    // === v19 新增：财务与投资理财风波 (finance) ===
    {
      id: 'ev_v19_fin_relative_startup',
      title: '亲戚拉入伙创业 · 份子钱投不投',
      category: 'finance',
      artMood: 'finance_wave',
      desc: '表哥拎着企划书找上门，热情游说小两口拿出一笔积蓄合开县城奶茶加盟店。一方心动想搏一搏副业，另一方觉得账目不清怕血本无归。',
      choices: [
        { label: '帮他们拆解成本账本，建议「只出小额体验股并签清权责」 (-¥40)', cost: 40, satDelta: 5, compDelta: 3, patienceDelta: 8, reliableDelta: 3, note: '算清账目后表哥也服气，既没伤亲戚和气又守住了小家底线！' },
        { label: '干脆婉拒入伙，把积蓄转存稳健定期', cost: 0, satDelta: 3, compDelta: 2, patienceDelta: 4, discreetDelta: 2, note: '小家稳字当头，虽少了暴富幻想，晚上睡觉踏实多了。' },
        { label: '顺口怂恿「趁年轻梭哈一把」，结果俩人回家吵翻天', cost: 0, satDelta: -9, compDelta: -4, patienceDelta: -10, note: '风险没评估清楚就拍板，夫妻俩为这事互相埋怨了好几天。' }
      ]
    },
    {
      id: 'ev_v19_fin_impulsive_fund',
      title: '伴侣冲动买理财被套 · 账面吃紧',
      category: 'finance',
      artMood: 'finance_wave',
      desc: '一方听信同事「稳赚不赔」的小道消息，瞒着家里买了高波动基金，结果连跌两周浮亏不少，急得整宿睡不着，生怕被另一半发现发火。',
      choices: [
        { label: '陪着一起向伴侣坦白并立下「大额支出双签」家规 (-¥30)', cost: 30, satDelta: 4, compDelta: 4, patienceDelta: 9, conscienceDelta: 3, note: '坦诚相告反而换来体谅，两人一起止损还学会了共同管账！' },
        { label: '自掏腰包帮垫个小红包周转，劝他们慢慢补回窟窿 (-¥120)', cost: 120, satDelta: 7, compDelta: 2, patienceDelta: 10, reliableDelta: 3, note: '解了燃眉之急，小两口记下教训，对红娘馆更是感激不尽。' },
        { label: '劝当事人先瞒着等回本，结果越拖越慌', cost: 0, satDelta: -8, compDelta: -5, patienceDelta: -9, note: '纸终究包不住火，瞒报带来的信任裂痕比亏钱更难修补。' }
      ]
    },
    {
      id: 'ev_v19_fin_dividend_windfall',
      title: '意外收到集体分红与老宅补贴',
      category: 'finance',
      artMood: 'finance_wave',
      desc: '村里年底核算分红加上老宅微改造补贴，小两口意外进账一笔可观余钱！一方想提前还房贷减压，另一方想带双方父母短途旅游顺便换套新家具。',
      choices: [
        { label: '支招「六成还贷存底、四成改善生活与孝敬长辈」', cost: 0, satDelta: 8, compDelta: 4, patienceDelta: 8, money: 80, reliableDelta: 2, note: '两头兼顾人人开心，小两口还顺手给红娘馆包了个喜庆咨询红包 +¥80！' },
        { label: '建议趁机把家里老旧电器全换新，提升日常幸福感', cost: 0, satDelta: 6, compDelta: 2, patienceDelta: 6, prestigeDelta: 2, note: '新空调新沙发一进门，日子过得更有盼头了。' }
      ]
    },
    {
      id: 'ev_v19_fin_couple_shop',
      title: '合开老街小铺 · 启动资金抉择',
      category: 'finance',
      artMood: 'finance_wave',
      desc: '老街口空出一间租金实惠的小门面，小两口一直梦想合开一家早餐甜品铺，但启动资金还差一截，俩人在「辞职全干」和「周末试水」之间拿不定主意。',
      choices: [
        { label: '推荐「一人保底上班、一人先做周末快闪」低成本试错 (-¥50)', cost: 50, satDelta: 7, compDelta: 4, patienceDelta: 8, reliableDelta: 3, note: '试营业两周就攒下回头客，既稳住收入又圆了共同创业梦！' },
        { label: '帮他们对接老街熟人房东谈下免租装修期', cost: 0, satDelta: 5, compDelta: 3, patienceDelta: 6, prestigeDelta: 3, note: '省下两个月房租压力大减，夫妻同心干劲十足！' }
      ]
    },
    // === v19 新增：双方父母与家庭代际 (family) ===
    {
      id: 'ev_v19_fam_parents_meet',
      title: '双方父母饭局拉锯 · 帮衬与面子',
      category: 'family',
      artMood: 'family_table',
      desc: '周末两家老人聚在一起吃家常饭，聊到添置大件、日后带娃和逢年过节礼数，两边长辈各有各的讲究，饭桌气氛一度有点微妙。',
      choices: [
        { label: '提前教小两口「多夸对方父母、敏感话题由自家娃接招」 (-¥30)', cost: 30, satDelta: 7, compDelta: 4, patienceDelta: 9, reliableDelta: 3, note: '饭局全程笑声不断，两家老人散席时还互加了微信晒做菜！' },
        { label: '送一盒临江老字号茶礼帮小两口圆场助兴 (-¥80)', cost: 80, satDelta: 9, compDelta: 3, patienceDelta: 10, prestigeDelta: 3, note: '礼数周到面子十足，长辈连连称赞这门亲事结得好！' },
        { label: '让他们顺其自然硬扛，结果饭局草草收场', cost: 0, satDelta: -7, compDelta: -3, patienceDelta: -8, note: '双方心里都攒了点小疙瘩，回去路上沉默了一整晚。' }
      ]
    },
    {
      id: 'ev_v19_fam_elder_care',
      title: '长辈住院照护分工 · 谁请假谁守夜',
      category: 'family',
      artMood: 'family_table',
      desc: '家里一位老人突发小毛病需要住院调养一周，正好撞上小两口工作都忙，关于谁请假跑腿、要不要花钱请护工，两人累得情绪都有点急躁。',
      choices: [
        { label: '帮忙联系靠谱护工并排好「白天护工+晚上轮班」表 (-¥60)', cost: 60, satDelta: 8, compDelta: 5, patienceDelta: 12, conscienceDelta: 4, note: '老人照顾得妥妥帖帖，夫妻俩也没熬垮身子，感情患难见真情！' },
        { label: '劝他们坦诚商量轮休方案，互相体谅别说气话', cost: 0, satDelta: 4, compDelta: 3, patienceDelta: 6, reliableDelta: 2, note: '分工明确后压力减半，老人出院时还拉着小辈的手直夸孝顺。' }
      ]
    },
    {
      id: 'ev_v19_fam_newyear_home',
      title: '过年回谁家吃年夜饭 · 年度大考',
      category: 'family',
      artMood: 'family_table',
      desc: '眼看快到腊月，两边老家都早早备好了腊肉香肠盼着小两口回家过年，车票难抢、路程又远，到底今年先回哪边，两人僵持不下。',
      choices: [
        { label: '出主意「今年轮流制+初二错峰团圆」或把两边老人接来一起过 (-¥40)', cost: 40, satDelta: 8, compDelta: 4, patienceDelta: 10, reliableDelta: 2, note: '定了清晰的轮流约定，两边长辈都欣然接受，年味更浓了！' },
        { label: '建议各回各家陪父母两天，初三再汇合短途游', cost: 0, satDelta: 5, compDelta: 2, patienceDelta: 6, note: '虽然短暂分开两天，但各自尽了孝心，重逢反而更黏糊。' },
        { label: '劝一方「先委屈忍让今年」，结果心里越想越堵', cost: 0, satDelta: -8, compDelta: -4, patienceDelta: -9, note: '单方面让步留下了心结，年夜饭吃得也没那么痛快。' }
      ]
    },
    {
      id: 'ev_v19_fam_parents_gift',
      title: '长辈默默帮衬添置新家电',
      category: 'family',
      artMood: 'family_table',
      desc: '梅雨季刚到，两边老人心疼小两口上班晾不干衣服，偷偷凑钱订了一台洗烘一体机送到门上，还附了张字条说「别舍不得用电」。',
      choices: [
        { label: '建议小两口周末亲自下厨请两家老人吃饭回谢', cost: 0, satDelta: 9, compDelta: 4, patienceDelta: 10, conscienceDelta: 2, note: '一顿热腾腾的家宴吃得满屋欢笑，亲情与爱情双丰收！' },
        { label: '鼓励他们拍段暖心开箱短视频发家族群夸夸长辈', cost: 0, satDelta: 7, compDelta: 3, patienceDelta: 8, prestigeDelta: 2, note: '老人们在家族群里刷了一排大拇指，别提多开心了！' }
      ]
    },
    // === v19 新增：社交圈与同事八卦 (social) ===
    {
      id: 'ev_v19_soc_team_gossip',
      title: '公司团建合照误会 · 茶水间流言',
      category: 'social',
      artMood: 'social_gossip',
      desc: '单位团建的大合照因为站位凑巧，被爱嚼舌根的同事截了局部图在群里乱开玩笑，话传到伴侣耳朵里变了味，差点引起一场大误会！',
      choices: [
        { label: '提醒当事人立刻把完整原图与团建趣事大方分享给伴侣', cost: 0, satDelta: 7, compDelta: 4, patienceDelta: 9, discreetDelta: 3, note: '原图一发真相大白，伴侣不但消气还跟着吐槽起爱八卦的同事！' },
        { label: '支招顺手带伴侣参加下次单位家属聚餐，彻底破除流言 (-¥40)', cost: 40, satDelta: 9, compDelta: 4, patienceDelta: 10, prestigeDelta: 2, note: '夫妻俩大方亮相恩爱自然，流言不攻自破！' },
        { label: '觉得清者自清懒得解释，任由冷空气蔓延', cost: 0, satDelta: -7, compDelta: -4, patienceDelta: -8, note: '不解释反而让对方越想越委屈，冷战了整整两天。' }
      ]
    },
    {
      id: 'ev_v19_soc_bestie_advice',
      title: '闺蜜/兄弟好心办坏事 · 激情劝分',
      category: 'social',
      artMood: 'social_gossip',
      desc: '夫妻俩本只是为晚饭洗碗拌了两句嘴，一方找死党吐槽时对方义愤填膺激情输出「这种委屈可不能忍」，差点把芝麻小事搅成了大风波。',
      choices: [
        { label: '约小两口喝茶点破「家事少让外人当裁判」，引导直接沟通 (-¥30)', cost: 30, satDelta: 7, compDelta: 4, patienceDelta: 9, reliableDelta: 3, note: '俩人把话说开相视一笑，约定以后有气当面消、不过夜！' },
        { label: '建议请这位热心好友一起吃顿烧烤，现场看清小两口其实挺甜', cost: 0, satDelta: 5, compDelta: 3, patienceDelta: 6, note: '死党看完直呼「被塞一嘴狗粮」，以后再也不瞎起哄了。' }
      ]
    },
    {
      id: 'ev_v19_soc_old_classmate',
      title: '街角偶遇老同学 · 聚会带不带伴侣',
      category: 'social',
      artMood: 'social_gossip',
      desc: '下班路过临江书店偶遇多年未见的老同学，对方热情约周末吃顿饭叙旧。一方担心带伴侣去对方插不上话，不带又怕另一半多心。',
      choices: [
        { label: '建议大大方方带伴侣同行，开场先介绍彼此闪光点', cost: 0, satDelta: 8, compDelta: 4, patienceDelta: 8, reliableDelta: 2, note: '伴侣落落大方，老同学直夸「眼光真好」，感情更稳了！' },
        { label: '提前报备时间地点，饭后顺路带份伴侣爱吃的甜品回家', cost: 0, satDelta: 6, compDelta: 3, patienceDelta: 7, discreetDelta: 2, note: '有边界又有心意，既叙了旧情又给足了安全感。' }
      ]
    },
    {
      id: 'ev_v19_soc_neighbor_help',
      title: '楼下热心邻里串门 · 顺手牵红线',
      category: 'social',
      artMood: 'social_gossip',
      desc: '楼下张阿姨平时总帮小两口收快递、分自家卤味，今天夸这小两口过得和睦，还顺嘴打听「当初是哪家红娘馆牵的线？我家侄子也想登记！」',
      choices: [
        { label: '托小两口回赠邻里一份红线馆茶点礼盒顺手递上名片 (-¥30)', cost: 30, satDelta: 7, compDelta: 3, patienceDelta: 8, money: 120, prestigeDelta: 4, reliableDelta: 3, note: '邻里口口相传是最好的活广告，当场收获咨询定金 +¥120！' },
        { label: '感谢邻里好意，让小两口先顾好自己小日子顺带推荐', cost: 0, satDelta: 5, compDelta: 2, patienceDelta: 6, prestigeDelta: 2, note: '邻里关系融洽，楼道里天天都是好心情。' }
      ]
    },
    // === v19 新增：节日与季节限定奇遇 (festival) ===
    {
      id: 'ev_v19_fest_qixi_rain',
      title: '七夕骤雨打乱计划 · 伞下老面馆',
      category: 'festival',
      artMood: 'festival_warm',
      desc: '七夕傍晚临江突然下起倾盆雷阵雨，原本预订好的江边露天晚餐泡了汤。两人挤在一把伞下浑身微湿，躲进巷口热气腾腾的牛肉面馆。',
      choices: [
        { label: '发消息鼓励他们「顺势把雨夜面馆过成独家纪念日」', cost: 0, satDelta: 9, compDelta: 5, patienceDelta: 10, conscienceDelta: 2, note: '两碗加蛋热面配着窗外雨声，反倒成了婚后最难忘的浪漫夜晚！' },
        { label: '顺手帮忙叫一辆暖心专车并送上一束小玫瑰应急 (-¥60)', cost: 60, satDelta: 11, compDelta: 4, patienceDelta: 10, prestigeDelta: 3, note: '仪式感满分！小两口在朋友圈晒图狂夸红娘馆售后太贴心！' }
      ]
    },
    {
      id: 'ev_v19_fest_midautumn_mooncake',
      title: '中秋月饼口味大战 · 五仁还是流心',
      category: 'festival',
      artMood: 'festival_warm',
      desc: '中秋临近，客厅茶几摆满试吃月饼：一方是坚定的传统五仁派，另一方力挺爆浆奶黄流心，连给两边长辈选礼盒都差点争出火花。',
      choices: [
        { label: '帮他们定制「一半传统五仁、一半奶黄流心」双拼礼盒 (-¥50)', cost: 50, satDelta: 8, compDelta: 4, patienceDelta: 9, reliableDelta: 2, note: '全家人各取所爱，赏月吃饼笑得合不拢嘴！' },
        { label: '提议周末一起在家DIY冰皮月饼，输赢靠手艺说话', cost: 0, satDelta: 7, compDelta: 5, patienceDelta: 8, note: '厨房里沾满面粉却欢笑不断，默契度蹭蹭往上涨！' }
      ]
    },
    // === v19 新增：明星专属系列事件 (celebrity) ===
    {
      id: 'ev_v19_celeb_paparazzi',
      title: '📸 狗仔偷拍 · 恋情曝光登热搜',
      category: 'celebrity',
      artMood: 'celebrity_spot',
      requireCelebrity: true,
      desc: '两人在临江老街吃夜宵的牵手照被蹲点狗仔高清偷拍，短短半小时冲上娱乐热搜第一！电话被打爆、评论区沸沸扬扬，小两口急忙找红娘商量公关策略。',
      choices: [
        { label: '果断大方官宣晒结婚照，把吃瓜流量变成全网祝福', cost: 0, satDelta: 7, compDelta: 4, patienceDelta: 8, prestigeDelta: 5, note: '真诚官宣反倒圈粉无数，全网都在夸这对「烟火神仙眷侣」！' },
        { label: '委托律师发严正维权函，护住伴侣隐私不曝光 (-¥100)', cost: 100, satDelta: 6, compDelta: 3, patienceDelta: 10, discreetDelta: 5, note: '律师函一出偷拍账号连夜删帖道歉，伴侣安全感拉满！' },
        { label: '采取公关冷处理假装不熟，结果伴侣觉得被藏着掖着', cost: 0, satDelta: -10, compDelta: -6, patienceDelta: -12, note: '冷处理虽压下热度，却让另一半心里凉了半截。' }
      ]
    },
    {
      id: 'ev_v19_celeb_fan_backlash',
      title: '粉丝脱粉潮 · 舆论反扑压力',
      category: 'celebrity',
      artMood: 'celebrity_spot',
      requireCelebrity: true,
      desc: '婚讯传开后，部分极端唯粉在超话刷屏脱粉回踩，甚至有人顺藤摸瓜去伴侣社交账号下指指点点，家里气氛瞬间紧绷到了极点！',
      choices: [
        { label: '由明星本人发长文温柔立界限「尊重粉丝，但家人不可冒犯」', cost: 0, satDelta: 8, compDelta: 5, patienceDelta: 10, conscienceDelta: 4, note: '有担当的态度赢得路人好感，伴侣紧皱的眉头终于舒展开！' },
        { label: '请红娘与团队联手做正面专访，引导粉丝理性祝福 (-¥120)', cost: 120, satDelta: 6, compDelta: 3, patienceDelta: 8, prestigeDelta: 4, note: '舆论风向很快扭转，脱粉风波平稳落地。' },
        { label: '劝伴侣先注销账号忍气吞声躲风头', cost: 0, satDelta: -12, compDelta: -8, patienceDelta: -14, note: '无休止的网暴与委屈让普通人伴侣彻底心力交瘁！' }
      ]
    },
    {
      id: 'ev_v19_celeb_red_carpet',
      title: '红毯之夜 · 聚光灯考验',
      category: 'celebrity',
      artMood: 'celebrity_spot',
      requireCelebrity: true,
      desc: '年度影视盛典红毯镁光灯闪烁不停，明星携伴侣受邀出席。镜头长枪短炮对准过来，有圈内底气的伴侣从容挥手、普通背景的伴侣却紧张得手心冒汗。',
      choices: [
        { label: '全程十指紧扣放慢脚步，用默契互动化解镜头压力', cost: 0, satDelta: 8, compDelta: 4, patienceDelta: 9, money: 300, prestigeDelta: 4, note: '甜蜜同框登上时尚头条，品牌方还顺手给红娘馆送来联名礼金 +¥300！' },
        { label: '安排伴侣走VIP通道避开红毯，盛典结束后私下庆功 (-¥60)', cost: 60, satDelta: 5, compDelta: 2, patienceDelta: 7, discreetDelta: 3, note: '既顾全了体面又照顾到伴侣的自在感，贴心满分！' },
        { label: '顾着和媒体寒暄把伴侣晾在角落，回家大吵一架', cost: 0, satDelta: -11, compDelta: -7, patienceDelta: -12, note: '聚光灯下的落差感被无限放大，两人回去一路无言。' }
      ]
    },
    {
      id: 'ev_v19_celeb_overseas_shoot',
      title: '天价片约 · 跨国进组聚少离多',
      category: 'celebrity',
      artMood: 'celebrity_spot',
      requireCelebrity: true,
      desc: '一部国际大制作抛出天价片约，但需要封闭进组拍摄整整五个月、时差颠倒难见面。事业巅峰近在眼前，小家的陪伴却要面临严峻考验。',
      choices: [
        { label: '支持接下片约，并约定「每月探班+每晚固定视频」双向奔赴', cost: 0, satDelta: 6, compDelta: 4, patienceDelta: 8, money: 500, prestigeDelta: 3, note: '事业大获全胜还给红娘馆包来庆功红包 +¥500，距离反而让思念更甜！' },
        { label: '协调剧组压缩档期，顺便给伴侣安排带薪探班行程 (-¥150)', cost: 150, satDelta: 9, compDelta: 5, patienceDelta: 11, reliableDelta: 3, note: '两全其美的安排让夫妻俩在片场都撒了一把好狗粮！' },
        { label: '硬要求推掉片约留在家，结果双方都觉得彼此不理解', cost: 0, satDelta: -9, compDelta: -6, patienceDelta: -10, note: '错失良机后的遗憾成了两人心里挥之不去的刺。' }
      ]
    },
    {
      id: 'ev_v19_celeb_flash_divorce',
      title: '闪婚闪离 · 声明风波',
      category: 'celebrity',
      artMood: 'affair_crisis',
      requireCelebrity: true,
      requireCelebrityOrdinary: true,
      desc: '聚光灯落差、狗仔跟拍与聚少离多终于压垮了这段跨阶层婚姻！双方团队已经起草好「和平分手、祝各自安好」的联合声明，只等最后一刻决定是否签字官宣离婚！',
      choices: [
        { label: '紧急介入危机公关，陪两人推心置腹做最后一次挽回 (-¥200)', cost: 200, satDelta: 8, compDelta: 5, patienceDelta: 12, reliableDelta: 3, note: '千钧一发之际说开了积怨，联合声明被撤回，两人决定再努力一次！' },
        { label: '尊重彼此界限，协助体面发布和平离婚声明（闪离）', cost: 0, satDelta: 0, conscienceDelta: 2, prestigeDelta: -3, triggerDivorce: true, note: '热搜瞬间「爆」了！两人体面和平官宣离婚，各自回归原本的生活轨道。' }
      ]
    },
    {
      id: 'ev_v19_celeb_power_couple',
      title: '金牌护航 · 圈内官宣赢麻了',
      category: 'celebrity',
      artMood: 'celebrity_spot',
      requireCelebrity: true,
      requireCelebrityCircle: true,
      desc: '同行/圈内护航伴侣强强联手！不仅把热搜节奏拿捏得死死的，还顺势拿下了顶级夫妻双人代言，连临江红线事务所都被媒体夸成「最懂强强联合的神仙红娘馆」！',
      choices: [
        { label: '趁热打铁收下夫妻俩的联名谢媒大礼，并在店里挂出合影', cost: 0, satDelta: 12, compDelta: 6, patienceDelta: 12, money: 680, prestigeDelta: 8, reliableDelta: 4, note: '豪赚谢媒大礼 +¥680，口碑排面直接拉满，堪称明星婚配典范！' },
        { label: '低调收下心意并把部分礼金捐给县城艺术公益课堂', cost: 0, satDelta: 10, compDelta: 6, patienceDelta: 10, money: 300, conscienceDelta: 8, prestigeDelta: 6, note: '公益美名传遍全县，全网盛赞这对夫妻格局大气！' }
      ]
    }
  ],

  // 县城主线与口碑风波故事事件（按天数与里程碑触发）
  STORY_EVENTS: [
    {
      id: 'ev_first_month',
      title: '开业满月 · 老街送来两筐橘子',
      desc: '红线事务所开门正好满一个月。早上推开木门，卖鱼陈大姐和王阿姨联名拎来两筐水灵灵的本地橘子，还附带一张写满街坊寄语的红纸条。',
      trigger: { minDay: 30 },
      choices: [
        { label: '把橘子分给今天路过的街坊沾喜气 (-¥40买瓜子)', cost: 40, rep: { reliable: 4, conscience: 4, prestige: 3 }, skill: { affinity: 3 }, note: '老街人都夸红线事务所敞亮大气，招牌在巷口站稳了！' },
        { label: '在店里留着给登门客人泡橘皮茶', cost: 0, rep: { reliable: 2, conscience: 2 }, skill: { insight: 2 }, note: '满屋柑橘清香，进门聊天的客人神色也松弛了不少。' }
      ]
    },
    {
      id: 'ev_county_paper',
      title: '《临江晚报》记者上门采访',
      desc: '县城晚报想做一期「小城新媒人」专栏，听说你家的红线板能写双方真实心事，记者扛着相机来了店门口。',
      trigger: { minRep: 380 },
      choices: [
        { label: '大方分享「宁可慢一点、不硬凑错缘」的理念', cost: 0, rep: { prestige: 6, conscience: 5, reliable: 3 }, money: 500, note: '稿子见报当天阅读量爆表，县里不少人慕名来电问询！' },
        { label: '重点突出「高效成单数据」吸引流量', cost: 0, rep: { prestige: 8, success: 3, conscience: -2 }, money: 1200, note: '名气和咨询量暴涨，但老街坊隐约觉得有点商业化。' },
        { label: '婉拒拍照，只说保护会员隐私最要紧', cost: 0, rep: { discreet: 10, reliable: 3 }, note: '「嘴严」口碑在教师新村与机关单位疯传！' }
      ]
    },
    {
      id: 'ev_after_divorce',
      title: '巷口茶摊的私下议论',
      desc: '头一桩离婚退赔的事终究还是传开了。午后经过老街茶摊，隐约听见几个大爷在叹气：「红娘这碗饭，不好端哟……」',
      trigger: { minDivorces: 1 },
      choices: [
        { label: '坦荡走过去坐下，认下自己的疏忽并请一壶好茶', cost: 60, rep: { conscience: 8, reliable: 5 }, skill: { eloquence: 2 }, note: '大爷们点头说：「知错不遮掩，冲这点还信你！」' },
        { label: '默默转身回店，连夜重做所有在库档案的核验', cost: 0, rep: { reliable: 6, discreet: 4 }, skill: { insight: 3 }, note: '把教训写进红娘手账第一页，从此查得更细。' }
      ]
    },
    {
      id: 'ev_qixi_rain',
      title: '七夕夜江边的临时红灯笼',
      desc: '七夕当晚江滨公园下起毛毛细雨，相亲角的红伞被风吹歪了好几把，王阿姨急得直挥手喊你过去搭把手。',
      trigger: { month: 7, minDay: 12 },
      choices: [
        { label: '连夜搬来事务所备用的暖光灯笼与姜茶桶', cost: 120, rep: { prestige: 5, conscience: 6, reliable: 3 }, skill: { planning: 3 }, note: '雨夜江滨一片红晕，好几对年轻人就在灯笼下聊红了脸！' },
        { label: '趁机在雨棚下发一轮事务所名片', cost: 0, rep: { prestige: 4, success: 2 }, money: 240, note: '收回一沓意向登记表，实惠又省力。' }
      ]
    },
    {
      id: 'ev_old_couple_visit',
      title: '第一对新人的满月喜蛋',
      desc: '阳光斜斜照进木格窗，你亲手牵成的夫妻提着红篮子回来送喜蛋，红纸上歪歪扭扭写着「谢谢红娘」。',
      trigger: { minDeals: 3 },
      choices: [
        { label: '拉着他们贴张合照在门面荣誉角', cost: 0, rep: { prestige: 6, success: 4, reliable: 4 }, money: 300, note: '照片刚贴上墙，路过的三位单身小伙驻足看了半天！' },
        { label: '收下两枚喜蛋，请他们帮忙保密把幸福过扎实', cost: 0, rep: { discreet: 6, conscience: 5 }, skill: { affinity: 2 }, note: '最实在的口碑，从来都在热气腾腾的烟火日子里。' }
      ]
    },
    {
      id: 'ev_rival_agency',
      title: '对街新开「速配缘分吧」',
      desc: '听说对面新开了家打着「三天闪婚、包你满意」旗号的中介，还发了不少折扣传单，几个老客跑来问你咋看。',
      trigger: { minDay: 45 },
      choices: [
        { label: '坚持「宁缺毋滥、核验家底」，挂出透明服务公示牌', cost: 150, rep: { reliable: 6, conscience: 5, discreet: 3 }, skill: { insight: 2 }, note: '不少吃过亏的街坊转头就来你家重新登记了！' },
        { label: '也推一波限时半价引流活动抢客源', cost: 80, rep: { prestige: 4, success: 2, conscience: -1 }, money: 600, note: '咨询量涨了一波，但也要小心别拉低质量门槛。' }
      ]
    },
    {
      id: 'ev_mid_autumn',
      title: '中秋老街灯谜茶话夜',
      desc: '八月十五晚上，老街挂满纸灯笼。王阿姨和小美合伙张罗了一场露天月饼茶摊，喊你上去主持猜灯谜牵红线。',
      trigger: { month: 8, minDay: 15 },
      choices: [
        { label: '自掏腰包买盒手工月饼做头奖 (+人气与排面)', cost: 140, rep: { prestige: 6, conscience: 5, reliable: 3 }, skill: { planning: 3, affinity: 2 }, note: '笑声传过半条江滨绿道，三对年轻人当场互加了微信！' },
        { label: '免费主持活动顺便摆个登记小桌', cost: 0, rep: { prestige: 3, reliable: 2 }, money: 320, note: '热闹又实惠，老街坊对红线事务所更亲近了。' }
      ]
    },
    {
      id: 'ev_spring_rush',
      title: '春节返乡咨询爆棚',
      desc: '大年初三刚开市，门外就已经排起了带着腊肉和红包来问姻缘的家长长队，木门槛都快被踩热了！',
      trigger: { month: 1, minDay: 5 },
      choices: [
        { label: '泡好大壶姜茶挨个登记，提醒必须本人先松口', cost: 90, rep: { conscience: 6, reliable: 5 }, skill: { affinity: 3 }, note: '既守住了规矩又暖了长辈心，年后成单率明显更高！' },
        { label: '加急收费收下一批红包意向单', cost: 0, rep: { prestige: 3, success: 2, conscience: -2 }, money: 900, note: '账面红红火火，但接下来得花更多心力逐个沟通。' }
      ]
    }
    ,
    {
      id: 'ev_rainy_salon',
      title: '梅雨季青砖茶社雅集',
      desc: '连绵春雨让公园相亲角歇了业，茶馆温掌柜主动提出把二楼腾出来，办一场「听雨品茗·慢聊缘分」室内茶会。',
      trigger: { month: 4, minDay: 8 },
      choices: [
        { label: '包场茶室并附赠每人一碟手工桂花糕', cost: 160, rep: { prestige: 5, reliable: 5, conscience: 4 }, skill: { affinity: 3, planning: 2 }, note: '雨声滴答中聊得格外投契，全县文青都打听下次茶会！' },
        { label: 'AA 茶水费轻松办一场熟人茶局', cost: 0, rep: { reliable: 3, conscience: 3 }, money: 260, note: '成本低、氛围真，顺便又攒下好几位高素质备选会员。' }
      ]
    },
    {
      id: 'ev_nightmarket_fest',
      title: '滨江夜市「夏日烧烤联谊夜」',
      desc: '烧烤老马在江堤挂起横幅想搞一场夜市相亲趴，喊你来当开场主持，听说工业园和客运站的小伙们都报了名！',
      trigger: { month: 7, minDay: 12 },
      choices: [
        { label: '赞助两箱冰饮+抽奖红线券引爆全场', cost: 180, rep: { prestige: 8, success: 4 }, skill: { eloquence: 3 }, note: '人声鼎沸热闹非凡，当场撮合出好几对互留电话的男女！' },
        { label: '免费露脸摆个夜景登记台攒人气', cost: 0, rep: { prestige: 4, reliable: 2 }, money: 420, note: '烟火气是最好的破冰剂，名片一晚上发空了两盒。' }
      ]
    },
    {
      id: 'ev_grand_county_fair',
      title: '临江季度相亲游园会',
      desc: '县文化馆联合老街商户举办季度「临江红线游园会」，特邀你的事务所担任主理展位，现场聚集了各行各业的优质单身青年与热心长辈！',
      trigger: { minDay: 60 },
      choices: [
        { label: '精心布置趣味默契问答摊位，免费帮路人做契合度测评 (-¥160)', cost: 160, rep: { prestige: 8, reliable: 5, conscience: 5 }, skill: { planning: 3, insight: 2 }, note: '展位前排起长龙，大家都说红线事务所既专业又有人情味！' },
        { label: '主推红线事务所实惠会员登记套餐，现场签单增收', cost: 40, rep: { prestige: 4, success: 4 }, money: 680, note: '展位人气爆棚，一口气谈下好几笔实在的咨询与登记单！' }
      ]
    },
    {
      id: 'ev_old_street_tea_talk',
      title: '老街茶摊金婚秘诀',
      desc: '巷口槐树下，结婚五十周年的陈爷爷和林奶奶正互相剥着炒花生，周围街坊起哄让他们给年轻人传授「一辈子不散伙」的诀窍。',
      trigger: { minDeals: 5 },
      choices: [
        { label: '泡上一壶好明前茶，认真把老两口的相处心得记进红娘手账 (-¥50)', cost: 50, rep: { conscience: 5, reliable: 5, prestige: 3 }, skill: { insight: 4, affinity: 2 }, note: '「满意靠哄，长久靠合」——老两口一句话点透了婚后契合度的真谛！' },
        { label: '顺手请老两口帮事务所题一幅「佳偶天成」小横幅挂门头', cost: 80, rep: { prestige: 7, success: 3 }, note: '金婚长辈亲手题字，老街坊路过都要夸两句好彩头！' }
      ]
    },
    // === v19 新增：节日奇遇 (festival) ===
    {
      id: 'ev_v19_fest_temple_fair',
      title: '新春庙会红线签 · 临江古街奇遇',
      category: 'festival',
      artMood: 'festival_warm',
      desc: '临江古街张灯结彩办起了新春庙会，戏台锣鼓喧天、糖画飘香。庙会主办方特邀红线事务所在姻缘树下设一处「求上上签·挂红绸」摊位！',
      trigger: { minDay: 12 },
      choices: [
        { label: '免费派发手写祈福红绸，顺带收集单身青年择偶心愿 (-¥80)', cost: 80, rep: { prestige: 7, conscience: 5, reliable: 4 }, skill: { affinity: 3, planning: 2 }, note: '姻缘树挂满红绸，满街欢声笑语，红线事务所成了庙会最火打卡点！' },
        { label: '推出「庙会限定速配盲盒茶券」，既热闹又增收', cost: 0, rep: { prestige: 5, success: 3 }, money: 480, note: '现场年轻人排起长队抽茶券，当天净赚咨询活动收入 +¥480！' }
      ]
    },
    {
      id: 'ev_v19_fest_winter_dumplings',
      title: '冬至包饺子茶话会 · 热气暖人心',
      category: 'festival',
      artMood: 'festival_warm',
      desc: '冬至寒风起，店里飘出姜枣茶香。几位老客户提议一起在事务所支起案板包饺子，顺便请最近有点闹别扭的小两口和腼腆单身会员都来搭把手。',
      trigger: { minDay: 24 },
      choices: [
        { label: '自费备齐三种馅料和热羊汤，办一场团圆暖心饺子宴 (-¥100)', cost: 100, rep: { conscience: 6, reliable: 5, prestige: 4 }, skill: { affinity: 4 }, note: '热气腾腾的一锅饺子下肚，腼腆的开口笑了，闹别扭的也悄悄牵了手！' },
        { label: '大家AA自带拿手小菜，轻松热闹不铺张', cost: 0, rep: { reliable: 4, conscience: 3 }, skill: { eloquence: 2 }, note: '简朴却真挚的烟火气，让大伙儿都把事务所当成了娘家。' }
      ]
    },
    // === v19 新增：红娘馆口碑与行业突发 (agency) ===
    {
      id: 'ev_v19_ag_tv_interview',
      title: '县城电视台来采访 · 镜头前的招牌',
      category: 'agency',
      artMood: 'agency_spot',
      desc: '临江县融媒体中心扛着摄像机上门，想拍一期《小城烟火里的牵线人》专题短片，镜头正对着你的红线木板和茶桌，怎么配合最加分？',
      trigger: { minDay: 18 },
      choices: [
        { label: '真诚讲述「先懂人再牵线」的用心故事，并隐去会员真实姓名', cost: 0, rep: { prestige: 8, discreet: 6, conscience: 4 }, skill: { eloquence: 3 }, money: 360, note: '节目播出后县里反响热烈，既赚足排面又守住嘴严金字招牌！' },
        { label: '顺势推出「电视观众专属首诊优惠」，把流量变成客源 (-¥60)', cost: 60, rep: { prestige: 6, success: 5 }, money: 720, note: '热线电话响了一整天，新客咨询蜂拥而至！' }
      ]
    },
    {
      id: 'ev_v19_ag_rival_poach',
      title: '竞争对手挖墙脚 · 贴吧恶意差评',
      category: 'agency',
      artMood: 'agency_spot',
      desc: '街对面新开了一家花哨连锁婚介，不仅派人在巷口发低价传单挖客，还在本地论坛发了几条阴阳怪气的匿名帖子暗讽老店「太土气」。',
      trigger: { minDay: 35 },
      choices: [
        { label: '不打口水仗，公开透明服务细则并请老客户现身分享真实好评 (-¥50)', cost: 50, rep: { reliable: 8, conscience: 5, prestige: 5 }, skill: { planning: 3 }, note: '真金不怕火炼！街坊和老客户自发刷屏力挺，谣言不攻自破！' },
        { label: '沉住气苦练内功，趁机升级店内茶水与免费回访服务', cost: 0, rep: { reliable: 6, discreet: 4 }, skill: { insight: 3 }, note: '对手越浮躁，老店的踏实靠谱反而越显得难能可贵。' },
        { label: '跟风打折促销硬刚价格战', cost: 120, rep: { prestige: 2, reliable: -2 }, money: 220, note: '虽然抢回几单生意，但利润变薄、店里忙得团团转。' }
      ]
    },
    {
      id: 'ev_v19_ag_grateful_village',
      title: '老客户带全村亲戚上门报恩',
      category: 'agency',
      artMood: 'agency_spot',
      desc: '去年促成的一对恩爱夫妻趁着赶集日，拎着两大篮土鸡蛋和腊味领着七八位单身表亲热热闹闹涌进店里，直说「全村都认准你家红线馆」！',
      trigger: { minDeals: 2 },
      choices: [
        { label: '热情奉茶挨个细心登记需求，并回赠喜糖礼袋 (-¥60)', cost: 60, rep: { prestige: 7, reliable: 6, success: 4 }, money: 520, skill: { affinity: 3 }, note: '满屋欢笑声传出半条街，口碑与账面双双飘红！' },
        { label: '先把亲戚们的条件分类归档，约定错峰一对一深聊', cost: 0, rep: { reliable: 6, discreet: 4 }, money: 320, skill: { insight: 2 }, note: '井井有条的专业劲头让长辈们直竖大拇指！' }
      ]
    },
    {
      id: 'ev_v19_ag_blackout_candle',
      title: '老街突发停电 · 烛光相亲茶话会',
      category: 'agency',
      artMood: 'agency_spot',
      desc: '傍晚正是店里人气最旺的时候，老街电网检修突然一片漆黑！屋里好几位刚见面的男女正手足无措，你灵机一动翻出柜子里的红蜡烛和应急灯。',
      trigger: { minDay: 15 },
      choices: [
        { label: '点起暖黄烛光改办「不看条件只听声音」蒙面破冰茶话会', cost: 0, rep: { prestige: 6, conscience: 5, reliable: 4 }, skill: { planning: 4, eloquence: 2 }, note: '卸下拘谨后大家聊得格外走心，来电时好几对已经相谈甚欢！' },
        { label: '发一轮手工桂花糕压惊并爽快退还当晚茶位费 (-¥80)', cost: 80, rep: { conscience: 8, reliable: 5 }, note: '贴心周到的应急处理赢得满堂喝彩，没人抱怨半句！' }
      ]
    }
  ],

  // 每周急单 / 委托任务模板
  COMMISSION_TEMPLATES: [
    { id: 'com_same_district', title: '同片区近缘委托', desc: '促成一对居住在同一片区的佳偶，少奔波更稳当。', rewardMoney: 800, rewardRep: { reliable: 4, prestige: 2 }, daysLimit: 18, rule: 'same_district' },
    { id: 'com_med_edu',       title: '医教同行佳话',   desc: '促成一对医护或教育系统同行，工作节奏彼此体谅。', rewardMoney: 1200, rewardRep: { reliable: 5, prestige: 4 }, daysLimit: 22, rule: 'med_or_edu' },
    { id: 'com_silver',        title: '桑榆晚晴心愿',   desc: '促成一对 50 岁以上的温和伴侣，相互照应安度晚年。', rewardMoney: 1000, rewardRep: { conscience: 6, reliable: 3 }, daysLimit: 25, rule: 'senior_50' },
    { id: 'com_pure_love',     title: '拒绝强扭良缘单', desc: '在不使用任何强扭道具的情况下，两情相悦喜结连理。', rewardMoney: 900, rewardRep: { conscience: 5, success: 3 }, daysLimit: 20, rule: 'normal_marriage' },
    { id: 'com_new_leaf',      title: '暖心帮扶重启',   desc: '成功帮一位罕见职业（无业游民/失足妇女）会员转行重启。', rewardMoney: 1500, rewardRep: { conscience: 8, reliable: 5 }, daysLimit: 28, rule: 'career_reset' }
  ],

  // 天气系统（影响当日客流与约会场所契合度）
  WEATHER_TYPES: {
    sunny:  { id: 'sunny',  name: '晴朗微风', icon: '☀️', walkInBonus: 1, outdoorBonus: 2, indoorBonus: 0, desc: '全城出行心情好，公园散步与江堤约会加分！' },
    rainy:  { id: 'rainy',  name: '细雨蒙蒙', icon: '🌧️', walkInBonus: 0, outdoorBonus: -2, indoorBonus: 3, desc: '茶馆、冰室、旧书店等室内约会氛围大增！' },
    breezy: { id: 'breezy', name: '秋高气爽', icon: '🍂', walkInBonus: 1, outdoorBonus: 3, indoorBonus: 1, desc: '最宜漫步江滨绿道与古榕茶社，客流旺盛！' },
    hot:    { id: 'hot',    name: '盛夏闷热', icon: '🥵', walkInBonus: -1, outdoorBonus: -2, indoorBonus: 2, desc: '午后偏闷，冷饮冰室与夜晚夜市热度飙升！' },
    snowy:  { id: 'snowy',  name: '冬日暖阳', icon: '❄️', walkInBonus: 0, outdoorBonus: -1, indoorBonus: 2, desc: '天冷好暖茶，古榕茶馆与包厢饭局格外温馨！' }
  },

  // 门面软装升级（独立于铺面等级，永久被动增益）
  SHOP_DECOR_UPGRADES: [
    { id: 'tea_set',      name: '景德镇盖碗茶具', cost: 1200, reqDeals: 0, desc: '接待看茶深聊更显诚意，全会员初始信任+5，安抚费用减半。' },
    { id: 'photo_wall',   name: '喜报红线荣誉墙', cost: 2400, reqDeals: 2, desc: '贴满成婚合影与锦旗，每日额外吸引+1位高质量上门客，排面+4。' },
    { id: 'air_con',      name: '静谧冷暖小茶室', cost: 3600, reqDeals: 4, desc: '无惧盛夏与寒雨，店内约会与沟通基础契合+4，耐心流失减缓。' },
    { id: 'sign_lantern', name: '百年好合霓虹牌', cost: 5200, reqDeals: 6, desc: '老街夜色最醒目的招牌，夜间夜市与街坊客源显著增加，口碑加成+10%。' },
    { id: 'lucky_knot',   name: '招财平安结挂饰', cost: 680,  reqDeals: 0, desc: '门口挂上大红流苏中国结，喜气洋洋，购置立即回流街坊贺喜礼金 +¥200。' },
    { id: 'wood_screen',  name: '红木雕花老屏风', cost: 1800, reqDeals: 1, desc: '半遮半掩最护隐私，谈话更放得开，全员信任 +4，嘴严口碑 +4。' },
    { id: 'orchid_pot',   name: '四季蝴蝶兰盆景', cost: 980,  reqDeals: 0, desc: '窗台摆一盆清雅兰花，会员看着舒心，全体在册耐心 +5。' },
    { id: 'fate_board',   name: '手写缘分黑板报', cost: 1450, reqDeals: 1, desc: '粉笔写满今日缘分小贴士，急单委托赏金 +15%，进店氛围更亲切。' },
    { id: 'brass_clock',  name: '双铃挂钟与香薰', cost: 1600, reqDeals: 2, desc: '轻烟缕缕配合滴答钟声，安抚焦虑情绪，桂花糖水安抚额外耐心 +6。' },
    { id: 'lacquer_table',name: '红漆八仙迎宾桌', cost: 2800, reqDeals: 3, desc: '宽敞体面能同时招呼几家亲友，可靠口碑 +4，专场活动氛围升级。' },
    { id: 'cross_stitch', name: '锦绣百喜十字绣', cost: 3200, reqDeals: 4, desc: '墙面镇店手工佳作，寓意百年好合，良心口碑 +5，已婚满意度 +3。' },
    { id: 'vinyl_player', name: '复古黑胶留声机', cost: 2200, reqDeals: 2, desc: '午后轻放温润老情歌，店内约会沟通契合额外 +2，舒缓又浪漫。' }
  ],

  // 职业协同与作息互补规则
  OCCUPATION_SYNERGY: [
    { groupA: ['茶馆老板', '花店店主', '图书装帧师', '摄影师', '图书馆管理员'], groupB: ['茶馆老板', '花店店主', '图书装帧师', '摄影师', '中学数学老师', '退休教师', '咖啡'], bonus: 6, label: '文艺慢生活同频' },
    { groupA: ['水暖工', '维修电工', '电工', '汽修工', '驾校教练', '货车司机', '公交司机', '数控机床技师'], groupB: ['幼儿园老师', '牙科护士', '县医院护士', '会计', '银行柜员', '药店店员'], bonus: 6, label: '踏实互补搭档' },
    { groupA: ['夜市烧烤摊主', '外卖骑手', '货车司机', '省际大巴车长'], groupB: ['早睡晨练', '牙科护士', '退休教师', '公务员科员'], bonus: -4, label: '作息节奏差异' }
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
    { id: 'front_sweet',    name: '前台接待 · 周小甜', salary: 1200, hireCost: 600,  reqShop: 1, specialty: '温和接待', desc: '上门客与新会员初始耐心+8、信任+5，显著降低会员流失与退费倾向。' },
    { id: 'archivist_zhao', name: '档案梳理员 · 老赵头', salary: 1500, hireCost: 750,  reqShop: 1, specialty: '档案摸底', desc: '新会员入库即自动摸清主要性格，整理档案更省心、深聊破冰更快。' },
    { id: 'stylist_chen',   name: '妆造顾问 · 陈可馨', salary: 1900, hireCost: 950,  reqShop: 1, specialty: '形象道具', desc: '红娘道具铺全场85折（省15%），并让「保养好/显年轻」会员眼缘额外+3。' },
    { id: 'mediator_li',    name: '情感调解师 · 李素华', salary: 2200, hireCost: 1100, reqShop: 1, specialty: '婚后调解', desc: '真心话调解与婚后回访建议效果额外+4，体面劝离时减少口碑波动。' },
    { id: 'receptionist',   name: '伶俐前台小妹',     salary: 1600, hireCost: 800,  reqShop: 2, specialty: '防跑单',   desc: '红娘外出时自动留住并登记普通上门客，不再跑单掉口碑！' },
    { id: 'outreach_ajie',  name: '夜市外联 · 阿杰',   salary: 1800, hireCost: 900,  reqShop: 2, specialty: '夜场外联', desc: '熟悉夜市/夜店/KTV等片区，使用「体面转行推荐信」额外提升口碑与意愿。' },
    { id: 'promoter_wang',  name: '口碑推广 · 王大鹏', salary: 2400, hireCost: 1200, reqShop: 2, specialty: '口碑增收', desc: '急单委托赏金额外+15%，红娘连击喜钱每单再加 ¥120！' },
    { id: 'jr_matchmaker',  name: '助理红娘阿芳',     salary: 2800, hireCost: 1500, reqShop: 2, specialty: '安抚回访', desc: '每周自动回访安抚会员耐心+4，约会成功率额外+5%。' },
    { id: 'planner',        name: '活动策划小陈',     salary: 3200, hireCost: 1800, reqShop: 3, specialty: '活动降本', desc: '举办专场联谊活动费用立减25%，引流人数与排面提升。' }
  ],

  SHOP_PROPS: [
    { id: 'prop_skincare',         name: '精致护肤礼盒',     cost: 160, icon: '✨', category: '外观', desc: '赋予「保养好」魅力标签，外观档次+1（最高4星），显著提升眼缘与婚后亲密感。' },
    { id: 'prop_youth_style',      name: '青春穿搭顾问券',   cost: 220, icon: '👗', category: '外观', desc: '赋予「显年轻」标签；对40~58岁女性使用还能解锁冻龄年轻立绘焕新！' },
    { id: 'prop_portrait_makeover',name: '形象造型焕新卡',   cost: 240, icon: '🪞', category: '外观', desc: '全套发型穿搭重塑：更换同性别新立绘形象并提升外观档次，已婚还可涨伴侣好感！' },
    { id: 'prop_finance',          name: '理财规划体验卡',   cost: 260, icon: '💰', category: '家境', desc: '改善存款状态并提升家境档次/赋予「有钱」标签，大幅提升婚后经济稳定度。' },
    { id: 'prop_wealth_boost',     name: '置业跃升助推包',   cost: 520, icon: '🏡', category: '家境', desc: '强力改善家境：家境档次+1（最高优渥）、同步升级住房/代步/存款，夫妻安心度大涨。' },
    { id: 'prop_trait_coach',      name: '指定性格私教课',   cost: 320, icon: '🧠', category: '属性', desc: '需手动选择目标才会调整主性格，同步提升耐心、信任与婚姻契合。' },
    { id: 'prop_comm',             name: '温柔沟通小册子',   cost: 100, icon: '📖', category: '属性', desc: '立刻提升耐心 +20、信任 +15、意愿 +12；已婚使用可显著提升忍耐度与满意度。' },
    { id: 'prop_couple_spa',       name: '舒心减压温泉券',   cost: 180, icon: '♨️', category: '属性', desc: '深度放松疗愈：未婚大幅提意愿耐心；已婚双人忍耐度+18、满意度+8并化解委屈！' },
    { id: 'prop_cooking',          name: '家常私房菜体验课', cost: 120, icon: '🍲', category: '生活', desc: '将生活习惯提升为「爱做饭收拾」，显著提升眼缘与婚后餐饮维度。' },
    { id: 'prop_tea_habit',        name: '作息调理香茶包',   cost: 140, icon: '🍵', category: '生活', desc: '改善熬夜/抽烟作息为「早睡晨练」或「不抽烟不喝酒」，消除作息摩擦。' },
    { id: 'prop_pet_pass',         name: '萌宠陪伴体验券',   cost: 150, icon: '🐾', category: '生活', desc: '增添「喜欢养猫狗」同好与情绪价值，提升耐心 +10、信任 +10 与眼缘。' },
    { id: 'prop_career_ref',       name: '体面转行推荐信',   cost: 280, icon: '📜', category: '职业', desc: '协助待业或争议职业人物按意愿转行，保留履历并提升信任。' }
  ],

  CAREER_REFERRAL_LIST: [
    { job: '花店花艺师',   fee: 200, minAge: 18, wealthBoost: false, desc: '文艺体面、时间灵活，邻里眼缘佳' },
    { job: '烘焙甜点师',   fee: 200, minAge: 18, wealthBoost: false, desc: '手艺傍身、氛围温馨，极受家庭欢迎' },
    { job: '社区物业电工', fee: 200, minAge: 18, wealthBoost: false, desc: '实干稳当、街坊都认，细水长流' },
    { job: '书店店长',     fee: 220, minAge: 18, wealthBoost: false, desc: '清雅安稳、书卷气足，情绪稳定' },
    { job: '社区网格员',   fee: 220, minAge: 18, wealthBoost: false, desc: '本地人脉广、工作踏实体面' },
    { job: '奶茶店合伙人', fee: 260, minAge: 18, wealthBoost: true,  desc: '县城热门小生意，现金流稳健' },
    { job: '宠物医生',     fee: 300, minAge: 20, wealthBoost: true,  desc: '专业吃香、有爱心，收入渐涨' },
    { job: '急诊护士',     fee: 300, minAge: 20, wealthBoost: false, desc: '白衣天使、县医院正式岗，长辈认可' },
    { job: '小学美术老师', fee: 320, minAge: 20, wealthBoost: false, desc: '寒暑假双休、工作稳定、气质温润' },
    { job: '非遗手艺人',   fee: 320, minAge: 18, wealthBoost: false, desc: '文创扶持匠人，自带独特魅力' },
    { job: '独立摄影师',   fee: 320, minAge: 18, wealthBoost: true,  desc: '接婚庆旅拍订单，审美好收入活' },
    { job: '会计师',       fee: 340, minAge: 20, wealthBoost: true,  desc: '精打细算持家有方，各企刚需' },
    { job: '程序员',       fee: 380, minAge: 20, wealthBoost: true,  desc: '高薪远程技术岗，家底积累快' },
    { job: '室内设计师',   fee: 380, minAge: 20, wealthBoost: true,  desc: '县城新房装修旺季单多钱稳' },
    { job: '公务员',       fee: 460, minAge: 20, wealthBoost: true,  desc: '铁饭碗排面足，全县相亲市场硬通货' },
    { job: '律师',         fee: 480, minAge: 22, wealthBoost: true,  desc: '体面高薪专业人士，说话有分量' },
    { job: '医生',         fee: 480, minAge: 22, wealthBoost: true,  desc: '县人民医院骨干，社会地位高' },
    { job: '私企高管',     fee: 520, minAge: 24, wealthBoost: true,  desc: '管理层高薪岗位，可显著改善家境' }
  ],

  EDUCATION_TIERS: [
    { edu: '小学', rank: 0, baseCost: 60,  desc: '基础文化程度' },
    { edu: '初中', rank: 1, baseCost: 80,  desc: '九年义务教育' },
    { edu: '高中', rank: 2, baseCost: 120, desc: '普通高中文凭' },
    { edu: '中专', rank: 2, baseCost: 120, desc: '中等专业技能文凭' },
    { edu: '大专', rank: 3, baseCost: 220, desc: '成人/全日制大专进修' },
    { edu: '本科', rank: 4, baseCost: 380, desc: '本科学历（县城相亲硬通货）' },
    { edu: '硕士', rank: 5, baseCost: 620, desc: '研究生学历，排面与谈吐俱佳' },
    { edu: '院士', rank: 7, baseCost: 2000, desc: '游戏内博士后的最高学术荣誉' },
    { edu: '博士', rank: 6, baseCost: 960, desc: '高层次学术人才，全县瞩目' },
    { edu: '海归本科', rank: 4, baseCost: 680, isOverseas: true, desc: '海外本科留学背景，跨文化视野开阔' },
    { edu: '海外硕士', rank: 5, baseCost: 980, isOverseas: true, desc: '海外名校硕士，双语与专业俱佳' },
    { edu: '海外博士', rank: 6, baseCost: 1380, isOverseas: true, desc: '海外博士学位，顶尖学术与国际视野' }
  ],

  ACTIVITIES: [
    { id: 'park_booth',   name: '周末相亲角摆摊', cost: 180,  reqLevel: 1, cooldownDays: 5, newCount: [2, 3], regFeeMult: 0.5, repGain: { prestige: 2, reliable: 1 }, desc: '带着红牌去江滨公园榕树下支摊，现场半价引流2~3位主动建档单身客。' },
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
      relation: '常去百花冰室买喝的，与店长小美是互相串门的邻铺姐妹。',
      dialogues: [
        '红娘姐，我要求真不高，就是不想结了婚还跟着人紧巴巴算柴米油盐。',
        '其实店里去年换装修压了不少货……这话你可千万别对外面乱说。'
      ],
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
      relation: '与车间林班长同班组，妹妹今年刚考上省城编制。',
      dialogues: [
        '我平时就在厂里和出租屋两点一线，不太会找话题，让您笑话了。',
        '妹妹已经能照顾自己了，我也想把攒下的钱安安稳稳置个家。'
      ],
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
      relation: '在县人民医院与林哲医生同事，下夜班总去东门菜市场买热豆浆。',
      dialogues: [
        '夜班回来屋里黑漆漆的时候，总觉得要是有个人留盏灯就好了。',
        '我不太挑人家是不是大富大贵，脾气稳、懂心疼人就行。'
      ],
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
      relation: '退休周老师最器重的年轻骨干，周末爱在图书馆角落备课。',
      dialogues: [
        '离过一次不可怕，怕的是为了面子再将就一次。',
        '我不需要谁养着我，只需要一个能平起平坐商量事的人。'
      ],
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
      relation: '曾与竹编主播邓雅欣合作过礼盒直播，老赵百货亭是他常去发快递的落脚点。',
      dialogues: [
        '县城的节奏慢，但我不想混日子，想趁这几年把本地特产做起来！',
        '如果遇到真正合拍的人，去省城拓渠道还是留在家乡我都愿意一起商量。'
      ],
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
      id: 'c_liufugui',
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
      relation: '东门菜市场卖鱼陈大姐的大客户，常帮街坊垫付货款。',
      dialogues: [
        '咱大老粗没读几天书，但对人实在，绝不让跟着我的人受半分委屈！',
        '以前总觉得有钱就行，离了一次才明白，知冷热比排面难求多了。'
      ],
      look: { face: 4, skin: 3, eyes: 'honest_round', hair: 'messy_short', hairColor: '#252220', outfit: 'boss_jacket', acc: 'gold_chain' }
    },
    {
      id: 'c_shenwenqing',
      name: '沈婉清',
      gender: 'F',
      age: 29,
      job: '县图书馆馆员',
      edu: '本科',
      district: '文昌路片区',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'artsy',
      wealthTier: 2,
      wealthSub: '县城双职工',
      mainTrait: 'guarded',
      subTraits: ['慢热', '感性'],
      hiddenTrait: 'ex_linger',
      willingness: 65,
      patience: 78,
      trust: 48,
      scenePool: 'teachers',
      bio: '说话轻缓、书包里常备一本散文集。曾有一段谈了四年的异地恋无疾而终，从此不再轻易交出真心。',
      relation: '退休周老师的得意门生，常去文昌路书店借旧刊。',
      dialogues: [
        '我不太习惯第一次见面就把房子车子摆在桌上算，先聊聊平时看什么书吧。',
        '慢一点没关系，怕就怕开头热得快，冷得也快。'
      ],
      look: { face: 0, skin: 0, eyes: 'gentle_crescent', hair: 'shoulder_soft', hairColor: '#241f22', outfit: 'cardigan_cream', acc: 'glasses_gold' }
    },
    {
      id: 'c_linzhe',
      name: '林哲',
      gender: 'M',
      age: 30,
      job: '县医院口腔科医生',
      edu: '硕士',
      district: '文昌路片区',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'refined',
      wealthTier: 3,
      wealthSub: '全款房车无负担',
      mainTrait: 'pragmatic',
      subTraits: ['洁癖', '专一'],
      hiddenTrait: 'passive_marry',
      willingness: 52,
      patience: 76,
      trust: 60,
      scenePool: 'teachers',
      bio: '工作稳定体面、衬衫永远熨得笔直，因为平时门诊忙加上家里催得紧，私下对相亲有些疲惫。',
      relation: '与儿科护士苏晴是同事，常在医院食堂碰面。',
      dialogues: [
        '家里几乎每周都在催，我其实不急，但也不想再和家人吵架了。',
        '希望另一半情绪稳定、讲卫生，下班回家能安安静静吃顿热饭。'
      ],
      look: { face: 0, skin: 0, eyes: 'gentle_round', hair: 'part_scholar', hairColor: '#212024', outfit: 'sweater_vest', acc: 'glasses_black' }
    },
    {
      id: 'c_huanghai',
      name: '黄海涛',
      gender: 'M',
      age: 33,
      job: '省际大巴车长',
      edu: '高中',
      district: '南门交通口',
      marital: '未婚',
      hasKids: false,
      appTier: 2,
      styleTag: 'tough',
      wealthTier: 2,
      wealthSub: '稳定工薪有按揭',
      mainTrait: 'honest',
      subTraits: ['幽默', '嘴硬心软'],
      hiddenTrait: 'fear_lonely',
      willingness: 79,
      patience: 82,
      trust: 64,
      scenePool: 'station',
      bio: '跑了十年省城往返专线，性格爽朗路况门儿清，因为作息跟着班次走，一直没赶上合适的缘分。',
      relation: '客运站小卖部老赵的老酒友，回站必来买包瓜子。',
      dialogues: [
        '方向盘我握得稳稳的，就是不知道咋跟姑娘开场聊微信。',
        '今年调到白班线了，晚上总算能赶回家吃口热乎饭！'
      ],
      look: { face: 2, skin: 3, eyes: 'bright_determined', hair: 'crew_cut', hairColor: '#24201c', outfit: 'jacket_work', acc: 'thermos' }
    },
    {
      id: 'c_dengyaxin',
      name: '邓雅欣',
      gender: 'F',
      age: 26,
      job: '非遗竹编主播',
      edu: '本科',
      district: '南门交通口',
      marital: '未婚',
      hasKids: false,
      appTier: 4,
      styleTag: 'glam',
      wealthTier: 2,
      wealthSub: '街口小生意',
      mainTrait: 'independent',
      subTraits: ['好胜', '潇洒'],
      hiddenTrait: 'leave_county',
      willingness: 71,
      patience: 66,
      trust: 54,
      scenePool: 'station',
      bio: '放弃大城设计工作回乡做竹编直播的明艳姑娘，镜头前飒爽利落，心里装着把临江手艺卖向全国的梦。',
      relation: '与返乡电商陆远有过一次脐橙竹篮联名合作。',
      dialogues: [
        '结了婚我也不会关掉直播间，我想要并肩走的合伙人，不是守门人。',
        '县城挺好的，但要是机会来了，我也敢拉着行李箱去闯。'
      ],
      look: { face: 3, skin: 0, eyes: 'phoenix_cool', hair: 'wave_long', hairColor: '#3a221c', outfit: 'trench_silk', acc: 'earring_pearl' }
    },
    {
      id: 'c_chenming',
      name: '陈明远',
      gender: 'M',
      age: 31,
      job: '数控模具班组长',
      edu: '大专',
      district: '城西开发区',
      marital: '未婚',
      hasKids: false,
      appTier: 2,
      styleTag: 'rustic',
      wealthTier: 2,
      wealthSub: '镇上有自建房',
      mainTrait: 'pragmatic',
      subTraits: ['专一', '固执'],
      hiddenTrait: 'secret_savings',
      willingness: 74,
      patience: 84,
      trust: 58,
      scenePool: 'industrial',
      bio: '厂里出了名的技术定海神针，话少但心里有数，省吃俭用五年攒下了一笔不小的婚房首付。',
      relation: '车间林班长口中最稳当的接班苗子，也是周建军的师兄。',
      dialogues: [
        '花言巧语我学不会，但答应的事我一定会做到。',
        '县城买房的首付其实我备差不多了，没对外说过而已。'
      ],
      look: { face: 2, skin: 2, eyes: 'honest_round', hair: 'short_neat', hairColor: '#1e1c1c', outfit: 'hoodie_plaid', acc: 'lanyard' }
    },
    {
      id: 'c_songmeifang',
      name: '宋美芳',
      gender: 'F',
      age: 49,
      job: '老街旗袍裁缝',
      edu: '中专',
      district: '古榕巷深处',
      marital: '离异',
      hasKids: true,
      appTier: 3,
      styleTag: 'refined',
      wealthTier: 2,
      wealthSub: '街口小生意',
      mainTrait: 'realistic',
      subTraits: ['嘴硬心软', '洁癖'],
      hiddenTrait: 'admire_strong',
      willingness: 62,
      patience: 74,
      trust: 52,
      scenePool: 'mahjong',
      bio: '在古榕巷开了二十年裁缝铺，眼毒心细，量体裁衣从不出差错，一个人把女儿供到毕业。',
      relation: '老街棋牌室钱老板的牌友，也是王阿姨广场舞演出服的指定师傅。',
      dialogues: [
        '到我这个年纪，图的就是个干干净净、说话算数的伴儿。',
        '嘴甜的男人我见多了，真肯搭把手过日子才算数。'
      ],
      look: { face: 4, skin: 1, eyes: 'almond_lashes', hair: 'bun_neat', hairColor: '#3a2d2b', outfit: 'knit_shawl', acc: 'jade_pendant' }
    },
    {
      id: 'c_xuexiaoyu',
      name: '薛小雨',
      gender: 'F',
      age: 19,
      job: '烘焙见习生',
      edu: '中专',
      district: '百花商业街',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'sweet',
      wealthTier: 1,
      wealthSub: '打零工供弟妹',
      mainTrait: 'gentle',
      subTraits: ['慢热', '感性'],
      hiddenTrait: 'admire_strong',
      willingness: 74,
      patience: 82,
      trust: 66,
      scenePool: 'milktea',
      bio: '刚从技校毕业在百花街当学徒，笑起来有两个浅酒窝，希望认识年纪相近、上进踏实的同龄伙伴。',
      relation: '与烘焙师唐小棠同店共事，下班爱去公园遛弯。',
      dialogues: [
        '我年纪还小不急着办酒，就是想先交个三观合得来的朋友。',
        '等我学成出师，我想在老街口支个卖曲奇的小摊！'
      ],
      lifeAttrs: { housing: '租房过渡', car: '有电动车通勤', family: '家有一弟', habit: '爱做饭收拾', savings: '略有存款' },
      look: { templateId: 'f_teen_fresh', wardrobeIdx: 0, acc: 'hairpin_flower' }
    },
    {
      id: 'c_gaozixuan',
      name: '高子轩',
      gender: 'M',
      age: 20,
      job: '汽修学徒',
      edu: '中专',
      district: '城西开发区',
      marital: '未婚',
      hasKids: false,
      appTier: 2,
      styleTag: 'sunny',
      wealthTier: 1,
      wealthSub: '务农家庭',
      mainTrait: 'honest',
      subTraits: ['幽默', '急性子'],
      hiddenTrait: 'secret_savings',
      willingness: 76,
      patience: 80,
      trust: 64,
      scenePool: 'industrial',
      bio: '城西汽修铺最勤快的年轻学徒，手艺学得快、待人真诚，偷偷把每月工资存下一大半。',
      relation: '老赵百货亭常客，帮车间林班长修过两次小踏板。',
      dialogues: [
        '我现在还年轻，正在拼手艺，希望能找个同龄愿意一起努力的姑娘。',
        '修车沾机油不怕，下班洗干净一样精神！'
      ],
      lifeAttrs: { housing: '父母同住自建房', car: '有电动车通勤', family: '家有一妹', habit: '早睡晨练', savings: '略有存款' },
      look: { templateId: 'm_teen_campus', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_panwei',
      name: '潘伟国',
      gender: 'M',
      age: 44,
      job: '货车司机',
      edu: '初中',
      district: '南门交通口',
      marital: '离异',
      hasKids: true,
      appTier: 2,
      styleTag: 'tough',
      wealthTier: 2,
      wealthSub: '稳定工薪有按揭',
      mainTrait: 'pragmatic',
      subTraits: ['固执', '嘴硬心软'],
      hiddenTrait: 'fear_lonely',
      willingness: 68,
      patience: 74,
      trust: 56,
      scenePool: 'station',
      bio: '常年跑县城到省城货运线，为人仗义话不多，离异五年一直把儿子拉扯上高中，如今想找个踏实伴儿。',
      relation: '与省际大巴车长黄海涛是老乡，常在南门饭馆拼桌。',
      dialogues: [
        '跑夜车久了，就盼着手机里有个提醒我「慢点开」的人。',
        '我不图人家漂亮年轻，能相互体谅过日子就是福气。'
      ],
      lifeAttrs: { housing: '按揭商品房', car: '面包车/货车营运', family: '单亲靠母亲拉扯', habit: '熬夜倒班', savings: '略有存款' },
      look: { templateId: 'm_mature_forty', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_liangqiufen',
      name: '梁秋芬',
      gender: 'F',
      age: 46,
      job: '早餐摊主',
      edu: '高中',
      district: '东门老街',
      marital: '丧偶',
      hasKids: true,
      appTier: 2,
      styleTag: 'neighbor',
      wealthTier: 2,
      wealthSub: '街口小生意',
      mainTrait: 'fiery',
      subTraits: ['随和', '爱热闹'],
      hiddenTrait: 'stubborn_heart',
      willingness: 70,
      patience: 72,
      trust: 62,
      scenePool: 'market',
      bio: '东门米粉摊老板娘，凌晨四点支锅、手艺一绝，性子爽利刀子嘴豆腐心。',
      relation: '卖鱼陈大姐的隔壁摊友，常互留新鲜菜和热豆浆。',
      dialogues: [
        '做早点辛苦归辛苦，自己挣钱心里踏实！',
        '找伴儿得找个勤快的，大男人整天躺着可不行。'
      ],
      lifeAttrs: { housing: '镇上老屋', car: '有电动车通勤', family: '大家庭兄弟多', habit: '早睡晨练', savings: '攒有首付' },
      look: { templateId: 'f_mature_forty', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_dengguang',
      name: '邓光荣',
      gender: 'M',
      age: 66,
      job: '退休钳工',
      edu: '中专',
      district: '古榕巷深处',
      marital: '丧偶',
      hasKids: true,
      appTier: 2,
      styleTag: 'bookish',
      wealthTier: 2,
      wealthSub: '县城双职工',
      mainTrait: 'gentle',
      subTraits: ['专一', '幽默'],
      hiddenTrait: 'fear_lonely',
      willingness: 60,
      patience: 88,
      trust: 64,
      scenePool: 'mahjong',
      bio: '老机械厂退休八级钳工，退休金稳定、爱下象棋养花，子女在外省安家后房子里冷清得很。',
      relation: '茶室钱老板的棋友，退休周老师的老熟人。',
      dialogues: [
        '岁数大了不图轰轰烈烈，就想找个伴儿一块买菜、看新闻联播。',
        '家里水龙头坏了、电扇不转了，我这双手还能修！'
      ],
      lifeAttrs: { housing: '县城全款房', car: '暂无车', family: '父母开明健在', habit: '早睡晨练', savings: '攒有首付' },
      look: { templateId: 'm_elder_sixty', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_wenlihua',
      name: '温丽华',
      gender: 'F',
      age: 56,
      job: '退休厂医',
      edu: '大专',
      district: '文昌路片区',
      marital: '丧偶',
      hasKids: true,
      appTier: 2,
      styleTag: 'refined',
      wealthTier: 3,
      wealthSub: '退休干部家庭',
      mainTrait: 'realistic',
      subTraits: ['洁癖', '随和'],
      hiddenTrait: 'fear_lonely',
      willingness: 58,
      patience: 85,
      trust: 60,
      scenePool: 'teachers',
      bio: '气质慈祥整洁的退休厂医，懂养生会煲汤，想找个脾气温和、作息规律的老伴相互照应。',
      relation: '退休周老师的老邻居，常去江滨公园领晨练八段锦。',
      dialogues: [
        '老年人搭伴，讲究的是三观相合、子女明理、不图占谁便宜。',
        '早起打打八段锦，晚上泡泡脚聊两句，晚年也就圆满喽。'
      ],
      lifeAttrs: { housing: '县城全款房', car: '暂无车', family: '独生子女', habit: '不抽烟不喝酒', savings: '攒有首付' },
      look: { templateId: 'f_senior_warm', wardrobeIdx: 0, acc: 'jade_pendant' }
    },
    {
      id: 'c_zhoumiao',
      name: '周苗苗',
      gender: 'F',
      age: 24,
      job: '宠物店美容师',
      edu: '大专',
      district: '东门老街',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'sunny',
      wealthTier: 2,
      wealthSub: '街口小生意',
      mainTrait: 'gentle',
      subTraits: ['幽默', '爱热闹'],
      hiddenTrait: 'fear_lonely',
      willingness: 82,
      patience: 78,
      trust: 70,
      scenePool: 'market',
      bio: '东门拐角小宠物店的元气店主，自己养了两只黏人橘猫，爱笑健谈，心眼特别软。',
      relation: '和甜点师唐小棠常互送小饼干与猫薄荷，也是卖鱼陈大姐家的常客。',
      dialogues: [
        '对象可以慢点找，但一定要对小动物有爱心！',
        '下班回家有猫蹭着脚踝，总觉得再添个人一块做饭就齐活了。'
      ],
      lifeAttrs: { housing: '租房过渡', car: '有电动车通勤', family: '独生子女', habit: '喜欢养猫狗', savings: '略有存款' },
      look: { templateId: 'f_sport_youth', wardrobeIdx: 0, acc: 'ribbon_bow' }
    },
    {
      id: 'c_xuhang',
      name: '徐航',
      gender: 'M',
      age: 25,
      job: '外卖骑手',
      edu: '高中',
      district: '百花商业街',
      marital: '未婚',
      hasKids: false,
      appTier: 2,
      styleTag: 'tough',
      wealthTier: 1,
      wealthSub: '打零工供弟妹',
      mainTrait: 'ambitious',
      subTraits: ['急性子', '专一'],
      hiddenTrait: 'secret_savings',
      willingness: 76,
      patience: 72,
      trust: 62,
      scenePool: 'milktea',
      bio: '百花街出了名的「准点王」骑手，风吹日晒从不喊苦，目标两年后在老街盘间属于自己的牛肉面馆。',
      relation: '和小美冰室是黄金搭档，每天下午顺路帮忙送外卖大单。',
      dialogues: [
        '跑单虽然辛苦，但每跑一单离我的小面馆就近一步！',
        '我想找个不嫌我晒得黑、愿意跟我一起奔日子的姑娘。'
      ],
      lifeAttrs: { housing: '租房过渡', car: '有电动车通勤', family: '家有一妹', habit: '早睡晨练', savings: '攒有首付' },
      look: { templateId: 'm_rugged_worker', wardrobeIdx: 0, acc: 'lanyard' }
    },
    {
      id: 'c_fengyajing',
      name: '冯雅静',
      gender: 'F',
      age: 35,
      job: '银行柜员',
      edu: '本科',
      district: '文昌路片区',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'refined',
      wealthTier: 2,
      wealthSub: '稳定工薪有按揭',
      mainTrait: 'guarded',
      subTraits: ['慢热', '洁癖'],
      hiddenTrait: 'secretly_insecure',
      willingness: 60,
      patience: 74,
      trust: 50,
      scenePool: 'teachers',
      bio: '说话条理清晰、待人客气周到的银行骨干，被家里安排相过十几次亲后越来越谨慎，其实内心柔软渴望被坚定选择。',
      relation: '退休周老师的邻居侄女，常去沈婉清所在的图书馆借书。',
      dialogues: [
        '不是我挑剔，是真的怕再遇到聊两句就开始打听陪嫁的人。',
        '只要人稳重、真心实意，条件差一点我都能一起慢慢攒。'
      ],
      lifeAttrs: { housing: '按揭商品房', car: '有代步轿车', family: '独生子女', habit: '不抽烟不喝酒', savings: '略有存款' },
      look: { templateId: 'f_artist_gentle', wardrobeIdx: 0, acc: 'glasses_round' }
    },
    {
      id: 'c_hanjie',
      name: '韩杰',
      gender: 'M',
      age: 38,
      job: '装修木工',
      edu: '中专',
      district: '城西开发区',
      marital: '离异',
      hasKids: true,
      appTier: 2,
      styleTag: 'rustic',
      wealthTier: 2,
      wealthSub: '镇上有自建房',
      mainTrait: 'honest',
      subTraits: ['嘴硬心软', '随和'],
      hiddenTrait: 'fear_lonely',
      willingness: 74,
      patience: 80,
      trust: 60,
      scenePool: 'industrial',
      bio: '十里八乡出名的手艺木工，话不多但打出来的柜子严丝合缝，为人实诚不爱占便宜。',
      relation: '建材少东家赵大勇的金牌合作师傅，活儿好从不拖工期。',
      dialogues: [
        '我这双手虽然糙，但家里大大小小的木工活全交给我！',
        '离婚两年了，想找个能坐一块说说话、不嫌我闷的实在人。'
      ],
      lifeAttrs: { housing: '镇上老屋', car: '面包车/货车营运', family: '父母开明健在', habit: '爱做饭收拾', savings: '略有存款' },
      look: { templateId: 'm_rugged_worker', wardrobeIdx: 3, acc: 'none' }
    },
    {
      id: 'c_wufeng',
      name: '吴凤英',
      gender: 'F',
      age: 57,
      job: '退休会计',
      edu: '大专',
      district: '古榕巷深处',
      marital: '丧偶',
      hasKids: true,
      appTier: 2,
      styleTag: 'bookish',
      wealthTier: 3,
      wealthSub: '退休干部家庭',
      mainTrait: 'pragmatic',
      subTraits: ['幽默', '爱热闹'],
      hiddenTrait: 'stubborn_heart',
      willingness: 68,
      patience: 82,
      trust: 62,
      scenePool: 'mahjong',
      bio: '爱穿丝巾、打得一手好太极的退休会计，记账门儿清、热心爽朗，儿女非常支持她找个知冷热老伴。',
      relation: '王阿姨广场舞队的副队长，常与宋美芳讨论演出服配色。',
      dialogues: [
        '把账算清楚不是小气，是让两家子女都放心安心！',
        '周末一块去江滨散散步、打打太极，这日子比啥都美。'
      ],
      lifeAttrs: { housing: '县城全款房', car: '暂无车', family: '独生子女', habit: '早睡晨练', savings: '攒有首付' },
      look: { templateId: 'f_senior_warm', wardrobeIdx: 1, acc: 'silk_scarf' }
    },
    {
      id: 'c_lucheng',
      name: '卢成章',
      gender: 'M',
      age: 68,
      job: '退休教师',
      edu: '本科',
      district: '沿江绿道',
      marital: '丧偶',
      hasKids: true,
      appTier: 2,
      styleTag: 'bookish',
      wealthTier: 2,
      wealthSub: '县城双职工',
      mainTrait: 'gentle',
      subTraits: ['专一', '随和'],
      hiddenTrait: 'fear_lonely',
      willingness: 60,
      patience: 88,
      trust: 66,
      scenePool: 'park',
      bio: '写得一手飘逸毛笔字的老语文教师，每天清晨带着收音机在江滨公园练地书，儒雅豁达。',
      relation: '退休周老师四十年的老同事，每年春节替街坊免费写春联。',
      dialogues: [
        '年纪大了，身边有个能一块喝杯热茶说几句闲话的人，就是最大的福分。',
        '我平时爱侍弄阳台几盆兰花，也喜欢听人聊聊家常。'
      ],
      lifeAttrs: { housing: '县城全款房', car: '暂无车', family: '独生子女', habit: '早睡晨练', savings: '攒有首付' },
      look: { templateId: 'm_elder_sixty', wardrobeIdx: 0, acc: 'wool_scarf' }
    }
    ,
    {
      id: 'c_wenhuaiyuan',
      name: '温怀远',
      gender: 'M',
      age: 38,
      job: '茶馆老板',
      edu: '本科',
      district: '古榕巷口',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'bookish',
      wealthTier: 2,
      wealthSub: '县城小店主',
      mainTrait: 'gentle',
      subTraits: ['慢热', '专一'],
      hiddenTrait: 'fear_lonely',
      willingness: 68,
      patience: 86,
      trust: 70,
      scenePool: 'teahouse',
      bio: '把老宅改造成古榕青砖茶馆的儒雅掌柜，泡得一手好岩茶，爱在雨天放老唱片听评书。',
      relation: '茶馆温掌柜的堂弟，常和退休周老师切磋书法。',
      dialogues: [
        '婚姻像泡茶，急不得，水温正好、茶气舒展了才甜。',
        '我就盼着有个人，闲时能陪我在廊下听听雨声。'
      ],
      lifeAttrs: { housing: '县城全款房', car: '有代步轿车', family: '父母开明健在', habit: '早睡晨练', savings: '略有存款' },
      look: { templateId: 'm_artist_glasses', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_madapeng',
      name: '马大鹏',
      gender: 'M',
      age: 34,
      job: '夜市烧烤摊主',
      edu: '高中',
      district: '沿江夜市街',
      marital: '离异无孩',
      hasKids: false,
      appTier: 2,
      styleTag: 'tough',
      wealthTier: 2,
      wealthSub: '烟火小康',
      mainTrait: 'generous',
      subTraits: ['爽快', '顾家'],
      hiddenTrait: 'secretly_insecure',
      willingness: 76,
      patience: 74,
      trust: 68,
      scenePool: 'nightmarket',
      bio: '滨江夜市最受欢迎的炭火烧烤主理人，收摊虽晚但极其讲义气，手头攒下不少踏实积蓄。',
      relation: '烧烤老马的亲侄子，经常给街坊加班人多塞几串烤肉。',
      dialogues: [
        '我就图个热热闹闹过日子，对方别嫌弃我身上带点烟火味就行。',
        '以后真成家了，我盘个白天门面，准时回家陪吃饭！'
      ],
      lifeAttrs: { housing: '按揭商品房', car: '面包车/货车营运', family: '大家庭兄弟多', habit: '熬夜倒班', savings: '攒有首付' },
      look: { templateId: 'm_rugged_worker', wardrobeIdx: 0, acc: 'apron_cloth' }
    },
    {
      id: 'c_songqinghe',
      name: '宋清荷',
      gender: 'F',
      age: 29,
      job: '花店店主',
      edu: '大专',
      district: '古榕巷口',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'artsy',
      wealthTier: 2,
      wealthSub: '文艺个体户',
      mainTrait: 'romantic',
      subTraits: ['细心', '随和'],
      hiddenTrait: 'ex_linger',
      willingness: 72,
      patience: 80,
      trust: 66,
      scenePool: 'teahouse',
      bio: '在古榕巷口经营一家小而美的四季花房，指尖常带淡淡花香，笑起来让人心里一暖。',
      relation: '常给百花冰室和古榕茶社插花，与温怀远相熟却一直只是好友。',
      dialogues: [
        '每天修剪花枝很治愈，就是晚上关店一个人走巷子有点冷清。',
        '我不需要大富大贵，希望他懂得珍惜生活里的小细节。'
      ],
      lifeAttrs: { housing: '租房过渡', car: '有电动车通勤', family: '独生子女', habit: '喜欢养猫狗', savings: '略有存款' },
      look: { templateId: 'f_artist_gentle', wardrobeIdx: 0, acc: 'beret_hat' }
    },
    {
      id: 'c_chengzhiyuan',
      name: '程志远',
      gender: 'M',
      age: 32,
      job: '驾校教练',
      edu: '中专',
      district: '城西开发区',
      marital: '未婚',
      hasKids: false,
      appTier: 3,
      styleTag: 'sunny',
      wealthTier: 2,
      wealthSub: '稳健蓝领',
      mainTrait: 'honest',
      subTraits: ['耐心', '幽默'],
      hiddenTrait: 'stubborn_heart',
      willingness: 80,
      patience: 90,
      trust: 72,
      scenePool: 'nightmarket',
      bio: '县城口碑最好的金牌驾校教练，脾气超好从不骂学员，下班爱去江边夜跑和吃碗牛肉面。',
      relation: '车队老班长的表弟，教过半个县城的年轻司机。',
      dialogues: [
        '方向盘握得稳，对人也一样，真诚踏实才走得远。',
        '以后家里谁开车我负责免费VIP终身陪练！'
      ],
      lifeAttrs: { housing: '按揭商品房', car: '有代步轿车', family: '家有一妹', habit: '早睡晨练', savings: '攒有首付' },
      look: { templateId: 'm_sport_coach', wardrobeIdx: 0, acc: 'baseball_cap' }
    },
    {
      id: 'c_bailu',
      name: '白璐',
      gender: 'F',
      age: 27,
      job: '牙科护士',
      edu: '大专',
      district: '文昌路片区',
      marital: '未婚',
      hasKids: false,
      appTier: 4,
      styleTag: 'glam',
      wealthTier: 2,
      wealthSub: '医疗稳定职',
      mainTrait: 'independent',
      subTraits: ['干练', '爱美'],
      hiddenTrait: 'admire_strong',
      willingness: 65,
      patience: 70,
      trust: 62,
      scenePool: 'nightmarket',
      bio: '文昌路牙科诊所的颜值担当，白天细致专业，周末爱约闺蜜逛夜市拍美照，生活过得讲究精致。',
      relation: '和县医院苏晴是卫校同学，常常互通相亲情报。',
      dialogues: [
        '我不急着凑合结婚，但遇到眼里有光、干干净净的人，我愿意主动一点。',
        '希望对方情绪稳定，别动不动就冷战。'
      ],
      lifeAttrs: { housing: '租房过渡', car: '有代步轿车', family: '独生子女', habit: '不抽烟不喝酒', savings: '略有存款' },
      look: { templateId: 'f_night_glam', wardrobeIdx: 0, acc: 'pearl_necklace' }
    },
    {
      id: 'c_yansuqin',
      name: '严素琴',
      gender: 'F',
      age: 57,
      job: '退休合唱团领队',
      edu: '中专',
      district: '沿江绿道',
      marital: '丧偶',
      hasKids: true,
      appTier: 2,
      styleTag: 'neighbor',
      wealthTier: 2,
      wealthSub: '退休双薪',
      mainTrait: 'gentle',
      subTraits: ['热心', '开朗'],
      hiddenTrait: 'fear_lonely',
      willingness: 62,
      patience: 85,
      trust: 70,
      scenePool: 'teahouse',
      bio: '精神矍铄的江滨合唱团领队，声音洪亮笑容温暖，每周三五带老街坊唱红歌、喝午茶。',
      relation: '王阿姨的老姐妹，常常和卢成章在公园一唱一和。',
      dialogues: [
        '黄昏也有夕阳红嘛，找个脾气好爱听我唱歌的老伴一起遛弯多美。',
        '子女都在外地忙，咱们老两口把日子过舒心才是帮他们最大的忙。'
      ],
      lifeAttrs: { housing: '县城全款房', car: '暂无车', family: '独生子女', habit: '早睡晨练', savings: '攒有首付' },
      look: { templateId: 'f_senior_warm', wardrobeIdx: 0, acc: 'silk_scarf' }
    }
    ,
    {
      id: 'c_xuyuting',
      name: '许雨婷',
      gender: 'F',
      age: 24,
      job: '药店店员',
      edu: '大专',
      district: '百花商业街',
      marital: '未婚',
      hasKids: false,
      isUnmarriedPregnant: true,
      premaritalFather: {id:'background_xuyuting_former',name:'周明远'},
      appTier: 3,
      styleTag: 'pure',
      wealthTier: 1,
      wealthSub: '独立攒钱中',
      mainTrait: 'gentle',
      subTraits: ['坚强', '顾家'],
      hiddenTrait: 'ex_linger',
      willingness: 76,
      patience: 82,
      trust: 62,
      scenePool: 'milktea',
      bio: '前任分手后才发现有了身孕，决定坚强把孩子留下来。平时在药店踏实上班，性子温柔细心，最怕县城闲言碎语。',
      relation: '和县医院苏晴是老乡，产检时常得到她细心关照。',
      dialogues: [
        '我知道自己情况特殊，不奢求大富大贵，只盼遇到一个心软踏实、肯疼我和孩子的人。',
        '我现在还照常上班攒钱，不想白白拖累谁。'
      ],
      lifeAttrs: { housing: '租房过渡', car: '有电动车通勤', family: '单亲靠母亲拉扯', habit: '不抽烟不喝酒', savings: '略有存款' },
      look: { templateId: 'f_gentle_nurse', wardrobeIdx: 0, acc: 'silk_scarf' }
    },
    {
      id: 'c_linwanqing',
      name: '林晚晴',
      gender: 'F',
      age: 29,
      job: '儿童绘本插画师',
      edu: '本科',
      district: '青石书店片区',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'artsy',
      wealthTier: 2,
      wealthSub: '自由接稿收入稳',
      mainTrait: 'romantic',
      subTraits: ['细腻', '爱猫'],
      hiddenTrait: 'secret_savings',
      willingness: 74,
      patience: 80,
      trust: 66,
      scenePool: 'teahouse',
      bio: '返乡定居的独立插画师，常在青石书店角落画临江县水彩明信片，偏爱安静有审美的慢节奏生活。',
      relation: '青石书店老板的熟客，偶尔帮社区活动免费画海报。',
      dialogues: [
        '大城市画稿太赶了，回到临江县听着雨声画画才找回自己。',
        '不要求对方多懂艺术，但希望他愿意听我分享今天画的小猫。'
      ],
      lifeAttrs: { housing: '县城按揭房', car: '有代步小车', family: '父母双全开明', habit: '早睡不烟酒', savings: '有稳健理财' },
      look: { templateId: 'f_artist_gentle', wardrobeIdx: 1, acc: 'none' }
    },
    {
      id: 'c_qiaozhiyuan',
      name: '乔致远',
      gender: 'M',
      age: 33,
      job: '口腔诊所主治医师',
      edu: '硕士',
      district: '文教新城',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'sunny',
      wealthTier: 3,
      wealthSub: '诊所合伙分红',
      mainTrait: 'gentle',
      subTraits: ['自律', '讲卫生'],
      hiddenTrait: 'stubborn_heart',
      willingness: 78,
      patience: 75,
      trust: 68,
      scenePool: 'teachers',
      bio: '省城医院规培归来在县城合伙开了口腔诊所，谈吐温和衣着整洁，唯独看诊忙起来常常错过饭点。',
      relation: '县医院苏晴的大学师兄，两人偶尔交流医疗科普。',
      dialogues: [
        '天天看别人露齿笑，也想找个回家能一起笑出声的人。',
        '诊所现在步入正轨了，周末我一定能腾出时间陪伴侣。'
      ],
      lifeAttrs: { housing: '县城全款房', car: '有家用轿车', family: '书香门第', habit: '不烟少酒爱健身', savings: '积蓄充裕' },
      look: { templateId: 'm_handsome_charm', wardrobeIdx: 0, acc: 'glasses_round' }
    },
    {
      id: 'c_yeqiaoxia',
      name: '叶巧霞',
      gender: 'F',
      age: 26,
      job: '手作冰粉糖水摊主',
      edu: '大专',
      district: '滨江夜市',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'sweet',
      wealthTier: 2,
      wealthSub: '夜市人气旺月入过万',
      mainTrait: 'fiery',
      subTraits: ['能干', '爱笑'],
      hiddenTrait: 'secret_savings',
      willingness: 82,
      patience: 76,
      trust: 70,
      scenePool: 'nightmarket',
      bio: '滨江夜市最受欢迎的桂花冰粉摊老板娘，一袭清爽夏装干活麻利又爱笑，靠一双手攒下了小店首付。',
      relation: '夜市老马烧烤的邻摊，街坊年轻人都爱去她摊上解暑。',
      dialogues: [
        '别看我出摊晒得微黑，我这手艺可养活过整条街的夏天！',
        '我就喜欢实在肯干的男生，两个人齐心比啥都强。'
      ],
      lifeAttrs: { housing: '攒够首付准备买房', car: '有电动三轮与小电驴', family: '父母朴实勤快', habit: '作息偏晚但爱干净', savings: '攒有可观存款' },
      look: { templateId: 'f_summer_breeze', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_tangjianguo',
      name: '唐建国',
      gender: 'M',
      age: 58,
      job: '退休中学语文特级教师',
      edu: '本科',
      district: '古榕茶馆',
      marital: '离异',
      marriageCount: 1,
      divorcedBefore: true,
      hasKids: true,
      appTier: 3,
      styleTag: 'bookish',
      wealthTier: 2,
      wealthSub: '退休金优厚无负担',
      mainTrait: 'gentle',
      subTraits: ['儒雅', '爱下棋'],
      hiddenTrait: 'none',
      willingness: 75,
      patience: 88,
      trust: 74,
      scenePool: 'teahouse',
      bio: '刚办完退休手续的县一中老教师，一手毛笔字写得俊秀，女儿已在省城成家，想寻位知冷知热的老伴共度晚年。',
      relation: '古榕茶馆的常客棋友，和合唱团严素琴阿姨颇有共同话题。',
      dialogues: [
        '教了三十多年书，退休后屋子静下来才觉得缺个一起喝茶聊天的人。',
        '女儿非常支持我再找老伴，经济各自清清楚楚，舒心最重要。'
      ],
      lifeAttrs: { housing: '县城全款电梯房', car: '暂无车习惯步行', family: '女儿省城成家无负担', habit: '早睡早起爱书法', savings: '退休金宽裕' },
      look: { templateId: 'm_senior_scholar', wardrobeIdx: 0, acc: 'glasses' }
    },
    {
      id: 'c_xiamengyao',
      name: '夏梦瑶',
      gender: 'F',
      age: 31,
      job: '瑜伽与普拉提主理人',
      edu: '本科',
      district: '百花商业街',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'refined',
      wealthTier: 2,
      wealthSub: '工作室稳定盈利',
      mainTrait: 'pragmatic',
      subTraits: ['自律', '通透'],
      hiddenTrait: 'admire_strong',
      willingness: 70,
      patience: 72,
      trust: 64,
      scenePool: 'milktea',
      bio: '气质舒展的县城普拉提馆主理人，穿搭清爽大方，信奉经济独立与情绪稳定，对敷衍式相亲零容忍。',
      relation: '百花商业街不少白领女会员的形体私教。',
      dialogues: [
        '三十岁以后更清楚自己要什么，宁缺毋滥，但遇到对的人我也很果断。',
        '能一起运动、聊得来三观，比光画大饼实在得多。'
      ],
      lifeAttrs: { housing: '县城独立小户型', car: '有代步小车', family: '父母开明不催婚', habit: '规律健身饮食清淡', savings: '独立存款充裕' },
      look: { templateId: 'f_summer_chic', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_chenzhihao',
      name: '陈志豪',
      gender: 'M',
      age: 27,
      job: '新能源充电站运维工程师',
      edu: '本科',
      district: '新城区',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'sunny',
      wealthTier: 2,
      wealthSub: '国企编外待遇好',
      mainTrait: 'honest',
      subTraits: ['阳光', '爱打球'],
      hiddenTrait: 'none',
      willingness: 84,
      patience: 82,
      trust: 72,
      scenePool: 'park',
      bio: '爱跑江滨夜跑和打篮球的阳光工科男生，负责县城新能源充电桩巡检，性格直爽热心，动手能力满分。',
      relation: '江滨公园夜跑团副团长，认识不少本地年轻白领。',
      dialogues: [
        '家里水电家电坏了我都能修，就是不太会说花言巧语，全靠行动！',
        '周末喜欢去江边跑步或者周边自驾露营，想找个爱笑的搭子。'
      ],
      lifeAttrs: { housing: '新区按揭三居室', car: '有新能源家用车', family: '父母有退休金', habit: '不烟少酒爱运动', savings: '稳步攒钱中' },
      look: { templateId: 'm_sporty_handsome', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_shenjiayi',
      name: '沈嘉怡',
      gender: 'F',
      age: 26,
      job: '急诊护士',
      edu: '本科',
      district: '临江绿道',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'pure',
      wealthTier: 2,
      wealthSub: '三甲编制稳定',
      mainTrait: 'gentle',
      subTraits: ['细心', '抗压'],
      hiddenTrait: 'none',
      willingness: 82,
      patience: 76,
      trust: 74,
      scenePool: 'river_jog',
      bio: '县医院急诊科的温柔骨干，换下白大褂爱去滨江绿道慢跑解压。因为三班倒圈子窄，一直想找个懂体谅、能一起吃顿热乎饭的伴侣。',
      relation: '在江边跑团常帮大家处理崴脚擦伤，人缘极好。',
      dialogues: [
        '夜班下班最幸福的事，就是街口还有一盏灯和一碗热馄饨等着自己。',
        '我不图大富大贵，只盼对方情绪稳定、彼此心疼。'
      ],
      lifeAttrs: { housing: '医院附近一居室', car: '代步电瓶车', family: '父母通情达理', habit: '早睡补觉爱慢跑', savings: '稳步攒钱中' },
      look: { templateId: 'f_campus_bright', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_gucheng',
      name: '顾诚',
      gender: 'M',
      age: 31,
      job: '律师',
      edu: '硕士',
      district: '新城商务区',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'refined',
      wealthTier: 3,
      wealthSub: '律所合伙人',
      mainTrait: 'independent',
      subTraits: ['克制', '护短'],
      hiddenTrait: 'none',
      willingness: 76,
      patience: 74,
      trust: 68,
      scenePool: 'office_plaza',
      bio: '新城律所里出了名的冷静派律师，庭上言辞犀利，私下其实很爱逛旧书店和做手冲咖啡，想找一位三观契合、能平等对话的伴侣。',
      relation: '写字楼咖啡馆的常客，帮不少街坊免费看过租房合同。',
      dialogues: [
        '平时打交道全是条款与是非，回到家只想和爱的人聊聊晚饭吃什么。',
        '如果认定了一个人，我会把底线和温柔都留给小家。'
      ],
      lifeAttrs: { housing: '新城全款大三居', car: '有中端轿车', family: '父母退休无负担', habit: '作息规律爱看书', savings: '资产稳健' },
      look: { templateId: 'm_doctor_clean', wardrobeIdx: 0, acc: 'glasses_gold' }
    },
    {
      id: 'c_tangxiaonuo',
      name: '唐小糯',
      gender: 'F',
      age: 25,
      job: '烘焙甜点师',
      edu: '大专',
      district: '红砖创意园',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'sweet',
      wealthTier: 2,
      wealthSub: '独立甜品铺主理人',
      mainTrait: 'romantic',
      subTraits: ['治愈', '手巧'],
      hiddenTrait: 'none',
      willingness: 86,
      patience: 80,
      trust: 78,
      scenePool: 'creative_park',
      bio: '在红砖文创园经营一间飘满黄油香的小烘焙铺，爱研发低糖栗子蛋糕和手写卡片，笑容极具感染力。',
      relation: '文创市集人气摊主，常把试吃小蛋糕分给隔壁摊友。',
      dialogues: [
        '刚出炉的司康配热红茶，能治好百分之九十的小情绪！',
        '想找一个愿意陪我逛菜场挑草莓、也会认真夸我手艺的伴侣。'
      ],
      lifeAttrs: { housing: '创意园旁整租公寓', car: '小型新能源代步车', family: '家庭和睦爱热闹', habit: '早起烘焙爱拍照', savings: '小店盈利稳健' },
      look: { templateId: 'f_retro_qipao', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_songmuye',
      name: '宋木野',
      gender: 'M',
      age: 29,
      job: '非遗手艺人',
      edu: '本科',
      district: '文昌古城',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'artsy',
      wealthTier: 2,
      wealthSub: '老街木艺工作室',
      mainTrait: 'pragmatic',
      subTraits: ['沉静', '专一'],
      hiddenTrait: 'none',
      willingness: 78,
      patience: 85,
      trust: 75,
      scenePool: 'old_town_lane',
      bio: '守在古城青石巷里做榫卯木雕与漆器文创的青年手艺人，性子温和沉静、手工细腻，谈起恋爱极其专一长情。',
      relation: '古城沈老的忘年交，常受邀去文创园开公益体验课。',
      dialogues: [
        '打磨一块老榆木需要耐心，经营两个人的感情也是一样。',
        '如果你愿意听木刨子的沙沙声，我能把日子雕得安安稳稳。'
      ],
      lifeAttrs: { housing: '古城自有小院', car: '代步电瓶车', family: '书香手作世家', habit: '喝茶听曲不抽烟', savings: '略有存款' },
      look: { templateId: 'm_retro_artisan', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_jiangmanqing',
      name: '江曼青',
      gender: 'F',
      age: 34,
      job: '早餐铺老板',
      edu: '高中',
      district: '老街东段',
      marital: '离异',
      marriageCount: 1,
      hasKids: true,
      appTier: 3,
      styleTag: 'glam',
      wealthTier: 2,
      wealthSub: '街口小生意',
      mainTrait: 'fiery',
      subTraits: ['急性子', '嘴硬心软'],
      hiddenTrait: 'fear_lonely',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'morning_alley',
      bio: '凌晨四点就起来揉面，嗓门大手脚快，笑起来却明艳得晃眼。一个人带着女儿，把两张小桌的铺子做成了早市排队王。',
      relation: '常给环卫工人留热豆浆，跟早市的摊主都熟。',
      dialogues: [
        '天天来买包子，到底是馋包子，还是想看我？',
        '我女儿点头了才算数，她比我会看人。'
      ],
      lifeAttrs: { housing: '店铺楼上自住', car: '送货三轮车', family: '独自抚养女儿', habit: '早睡早起', savings: '每月固定存一笔' },
      look: { templateId: 'f_retro_camellia', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_fangshuoyan',
      name: '方硕言',
      gender: 'M',
      age: 41,
      job: '粮油店老板',
      edu: '高中',
      district: '老街东段',
      marital: '丧偶',
      marriageCount: 1,
      hasKids: true,
      appTier: 2,
      styleTag: 'rustic',
      wealthTier: 3,
      wealthSub: '全款房车无负担',
      mainTrait: 'generous',
      subTraits: ['随和', '爱热闹'],
      hiddenTrait: 'fear_lonely',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'morning_alley',
      bio: '三代人的粮油铺传到手里，见谁都笑呵呵。妻子病逝五年，儿子上了寄宿中学，家里忽然静得慌。',
      relation: '江曼青铺子的面粉都是他送的，两家账本从没红过脸。',
      dialogues: [
        '家里锅碗都全，就是吃饭时少个人说话。',
        '我不图别的，合得来就把日子过热闹点。'
      ],
      lifeAttrs: { housing: '老街自有门面房', car: '送货面包车', family: '儿子读寄宿中学', habit: '爱下厨待客', savings: '积蓄稳当' },
      look: { templateId: 'm_chubby_merchant', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_luqinghe',
      name: '陆清禾',
      gender: 'F',
      age: 28,
      job: '陶艺工作室主理人',
      edu: '本科',
      district: '红砖创意园',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'artsy',
      wealthTier: 2,
      wealthSub: '街口小生意',
      mainTrait: 'romantic',
      subTraits: ['慢热', '专一'],
      hiddenTrait: 'stubborn_heart',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'creative_park',
      bio: '辞掉省城的设计工作回县城烧陶，手上总有洗不净的泥点，订单不多但件件自己画样。',
      relation: '宋木野的木托盘配她的茶杯，市集上常常一起卖。',
      dialogues: [
        '想学拉坯？手给我，慢一点，要顺着它的劲儿来。',
        '结婚可以，工作室我得留着。'
      ],
      lifeAttrs: { housing: '工作室阁楼', car: '共享单车出行', family: '父母在邻县', habit: '喝茶听雨', savings: '收支刚好平衡' },
      look: { templateId: 'f_elegant_jade', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_hemingxuan',
      name: '何明轩',
      gender: 'M',
      age: 29,
      job: '独立摄影师',
      edu: '本科',
      district: '红砖创意园',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'sunny',
      wealthTier: 2,
      wealthSub: '稳定工薪有按揭',
      mainTrait: 'flirtatious',
      subTraits: ['感性', '幽默'],
      hiddenTrait: 'leave_county',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'creative_park',
      bio: '替县城人拍全家福和婚礼，自己却还单着。抽屉里有一份省城杂志社的邀请函，一直没回。',
      relation: '替事务所拍过几对新人的证件照。',
      dialogues: [
        '别躲镜头，你刚才那一眼，我舍不得只拍一张。',
        '要是真去省城，我希望是两个人一起商量的。'
      ],
      lifeAttrs: { housing: '按揭小两居', car: '二手小轿车', family: '父母退休', habit: '周末追日落', savings: '器材占了大半积蓄' },
      look: { templateId: 'm_charm_sales', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_qinyue',
      name: '秦悦',
      gender: 'F',
      age: 31,
      job: '康复治疗师',
      edu: '本科',
      district: '临江绿道',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'sunny',
      wealthTier: 2,
      wealthSub: '县城双职工',
      mainTrait: 'gentle',
      subTraits: ['随和', '专一'],
      hiddenTrait: 'admire_strong',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'river_jog',
      bio: '白天陪病人一步步练走路，傍晚沿江慢跑五公里，耐心好得出名，唯独对自己的事不上心。',
      relation: '沈嘉怡的同院同事，两人常约着夜跑。',
      dialogues: [
        '能陪人慢慢变好，是件很踏实的事。',
        '我照顾人习惯了，也想有人问问我累不累。'
      ],
      lifeAttrs: { housing: '单位附近租房', car: '电动车', family: '家有一弟', habit: '每天慢跑', savings: '每月有结余' },
      look: { templateId: 'f_sweet_baker', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_duanhongbo',
      name: '段洪波',
      gender: 'M',
      age: 45,
      job: '水上救援队队长',
      edu: '大专',
      district: '临江绿道',
      marital: '离异',
      marriageCount: 1,
      hasKids: false,
      appTier: 3,
      styleTag: 'tough',
      wealthTier: 2,
      wealthSub: '稳定工薪有按揭',
      mainTrait: 'realistic',
      subTraits: ['固执', '潇洒'],
      hiddenTrait: 'stubborn_heart',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'river_jog',
      bio: '在江边救过十几个人，前一段婚姻散在常年值班上，如今调了班，想认真学着顾家。',
      relation: '每年夏天去学校讲防溺水课，孩子们都叫他段队。',
      dialogues: [
        '以前总觉得家里人能等，后来才知道不能。',
        '肩膀借你靠一会儿，我七点下班，今晚哪儿也不去。'
      ],
      lifeAttrs: { housing: '按揭商品房', car: '皮卡车', family: '独居', habit: '晨游锻炼', savings: '存款中等' },
      look: { templateId: 'm_steady_thirty', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_guyinqiu',
      name: '顾吟秋',
      gender: 'F',
      age: 52,
      job: '古籍修复师',
      edu: '大专',
      district: '文昌古城',
      marital: '丧偶',
      marriageCount: 1,
      hasKids: true,
      appTier: 2,
      styleTag: 'bookish',
      wealthTier: 2,
      wealthSub: '镇上有自建房',
      mainTrait: 'gentle',
      subTraits: ['慢热', '洁癖'],
      hiddenTrait: 'fear_lonely',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'old_town_lane',
      bio: '在文化馆修了二十多年旧书，一页纸能坐一下午。女儿在外地成家后，劝她也为自己打算。',
      relation: '周老师送修过几本旧课本，从此常来聊天。',
      dialogues: [
        '书脊断了能补，日子断了一截，也能慢慢接上。',
        '不用天天陪着，傍晚一起走走巷子就很好。'
      ],
      lifeAttrs: { housing: '古城带院小屋', car: '步行上班', family: '女儿在外地成家', habit: '练字养花', savings: '退休有保障' },
      look: { templateId: 'f_midlife_tea', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_shaowenbin',
      name: '邵文彬',
      gender: 'M',
      age: 36,
      job: '茶叶店老板',
      edu: '本科',
      district: '文昌古城',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'bookish',
      wealthTier: 3,
      wealthSub: '家族开厂经商',
      mainTrait: 'pragmatic',
      subTraits: ['随和', '固执'],
      hiddenTrait: 'passive_marry',
      willingness: 52,
      patience: 78,
      trust: 66,
      scenePool: 'old_town_lane',
      bio: '家里的茶厂催他接班也催他结婚，他守着巷子里的小茶铺，两样都说再等等。',
      relation: '温怀远茶馆的茶叶多半从他这里进。',
      dialogues: [
        '来相亲是给我妈交差，不过茶是真的好，您先尝尝。',
        '真要成家，得先说清楚谁也别替谁做主。'
      ],
      lifeAttrs: { housing: '临街两层小楼', car: '家用轿车', family: '父母经营茶厂', habit: '每日试茶', savings: '家底厚实' },
      look: { templateId: 'm_bookish_civil', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_yejiaxin',
      name: '叶嘉欣',
      gender: 'F',
      age: 27,
      job: '人事专员',
      edu: '本科',
      district: '新城商务区',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'sweet',
      wealthTier: 2,
      wealthSub: '稳定工薪有按揭',
      mainTrait: 'ambitious',
      subTraits: ['好胜', '爱热闹'],
      hiddenTrait: 'leave_county',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'office_plaza',
      bio: '每天面试别人，轮到自己相亲反倒紧张。正在备考人力资源证书，午休都在刷题。',
      relation: '顾诚律所楼下那家公司的，常替同事张罗聚餐。',
      dialogues: [
        '我问问题像面试是职业病，您别介意。',
        '我还想往上走，希望另一半别觉得这是折腾。'
      ],
      lifeAttrs: { housing: '按揭单身公寓', car: '地铁和公交', family: '父母双职工', habit: '周末上课', savings: '按月还贷略有结余' },
      look: { templateId: 'f_cozy_ribbon', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_zhouyichen',
      name: '周亦辰',
      gender: 'M',
      age: 33,
      job: '软件工程师',
      edu: '硕士',
      district: '新城商务区',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'neighbor',
      wealthTier: 3,
      wealthSub: '全款房车无负担',
      mainTrait: 'honest',
      subTraits: ['慢热', '专一'],
      hiddenTrait: 'secret_savings',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'office_plaza',
      bio: '从大厂回县城远程办公，衣柜里全是同款衬衫。话不多，但答应过的事都记在备忘录里。',
      relation: '帮街坊修过不少电脑，从来不收钱。',
      dialogues: [
        '我不太会聊天，但你说过的话我会记住。',
        '回来是因为爸妈年纪大了，也因为这里晚上看得见星星。'
      ],
      lifeAttrs: { housing: '新城全款两居', car: '电动轿车', family: '父母同城', habit: '晚饭后散步', savings: '积蓄丰厚但不声张' },
      look: { templateId: 'm_honest_tech', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_mengshuyi',
      name: '孟书仪',
      gender: 'F',
      age: 38,
      job: '小酒馆老板',
      edu: '本科',
      district: '西环微醺巷',
      marital: '离异',
      marriageCount: 1,
      hasKids: false,
      appTier: 3,
      styleTag: 'glam',
      wealthTier: 3,
      wealthSub: '全款房车无负担',
      mainTrait: 'flirtatious',
      subTraits: ['潇洒', '记仇'],
      hiddenTrait: 'ex_linger',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'bistro_alley',
      bio: '离婚后盘下巷尾的小酒馆，酒单只有八款。红裙长发往吧台后一站，眼神慢悠悠地扫过来，半条巷子都会安静一下。',
      relation: '跟巷子里的几家店主约好，谁家忙不过来就互相搭把手。',
      dialogues: [
        '一直看着我做什么？想请我喝一杯，得先告诉我你的名字。',
        '打烊以后我只给一个人留灯。至于是谁，看你明晚还来不来。'
      ],
      lifeAttrs: { housing: '酒馆楼上公寓', car: '白色小轿车', family: '独居有猫', habit: '晚睡晚起', savings: '经营稳健' },
      look: { templateId: 'f_glam_velvet', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'c_xuzhaolin',
      name: '许兆林',
      gender: 'M',
      age: 30,
      job: '民谣歌手',
      edu: '大专',
      district: '西环微醺巷',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'artsy',
      wealthTier: 1,
      wealthSub: '打零工供弟妹',
      mainTrait: 'romantic',
      subTraits: ['感性', '信缘分'],
      hiddenTrait: 'secretly_insecure',
      willingness: 76,
      patience: 78,
      trust: 66,
      scenePool: 'bistro_alley',
      bio: '白天教小孩弹吉他，晚上在酒馆驻唱，低低的嗓子一开口，台下就有人忘了喝酒。挣的钱多半寄给读大学的妹妹，嘴上会撩，心里却怕耽误人。',
      relation: '孟书仪的酒馆每周五留给他唱。',
      dialogues: [
        '刚才那首歌我只看着你唱的，你听出来了吗？',
        '靠近一点，下一句我不想让别人听见。'
      ],
      lifeAttrs: { housing: '合租房', car: '骑行上下班', family: '妹妹读大学', habit: '深夜写歌', savings: '积蓄不多' },
      look: { templateId: 'm_handsome_charm', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'hc_police_lu',
      name: '陆振东',
      gender: 'M',
      age: 30,
      job: '刑警',
      edu: '本科',
      district: '平安路片区',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'tough',
      wealthTier: 3,
      wealthSub: '警队骨干·单位分房',
      mainTrait: 'honest',
      subTraits: ['正直', '靠谱', '有担当'],
      hiddenTrait: 'none',
      willingness: 76,
      patience: 84,
      trust: 78,
      scenePool: 'police_compound',
      bio: '县刑侦大队骨干，身板挺拔眼神清亮，办案雷厉风行、私下却是个会煲排骨汤的实在人。因为常年值班出外勤耽误了个人问题，家属院老赵政委天天替他张罗。',
      relation: '退休老赵政委最看好的徒弟，院里街坊公认的模范青年。',
      dialogues: [
        '干我们这行作息不算规律，但我保证人品端正、绝不藏着掖着。',
        '要是遇上通情达理的另一半，休息日家务买菜我全包！'
      ],
      lifeAttrs: { housing: '警察局家属院两居', car: '国产硬派SUV', family: '军人世家家风严正', habit: '晨跑自律不沾恶习', savings: '稳健积蓄' },
      look: { templateId: 'm_sporty_handsome', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'hc_police_lin',
      name: '林清越',
      gender: 'F',
      age: 27,
      job: '社区民警',
      edu: '本科',
      district: '平安路片区',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'sunny',
      wealthTier: 3,
      wealthSub: '编内稳定·福利好',
      mainTrait: 'gentle',
      subTraits: ['热心', '机敏', '好沟通'],
      hiddenTrait: 'none',
      willingness: 80,
      patience: 86,
      trust: 80,
      scenePool: 'police_compound',
      bio: '老街片区的社区女民警，笑起来爽朗亲切，全县哪家丢了猫、哪户邻里拌嘴都找她调解。想找个三观正、懂得互相体谅的踏实伴侣。',
      relation: '和老街商户、红线事务所都熟络，是邻里口中的「小太阳」。',
      dialogues: [
        '天天帮街坊调解家庭矛盾，轮到自己相亲倒有点不好意思啦。',
        '我不图大富大贵，就图人正心善、遇事能坐下来好好商量。'
      ],
      lifeAttrs: { housing: '单位公租暖居', car: '白色代步小电车', family: '和睦双职工家庭', habit: '爱逛早市爱养花', savings: '小有积蓄' },
      look: { templateId: 'f_cool_teacher', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'hc_police_shen',
      name: '沈昭',
      gender: 'F',
      age: 29,
      job: '法医',
      edu: '硕士',
      district: '平安路片区',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'cool',
      wealthTier: 3,
      wealthSub: '专业技术编制',
      mainTrait: 'pragmatic',
      subTraits: ['冷静', '细心', '反差萌'],
      hiddenTrait: 'none',
      willingness: 72,
      patience: 82,
      trust: 74,
      scenePool: 'police_compound',
      bio: '县局技术室高材生法医，外冷内热、思路极其清晰。不少相亲对象一听职业就打退堂鼓，其实她下班爱做甜点、撸橘猫，温柔得很。',
      relation: '陆振东的办案搭档，偶尔去文创园和家属院散步。',
      dialogues: [
        '别被「法医」两个字吓到，我平时最大的爱好其实是烤戚风蛋糕。',
        '逻辑清楚、情绪稳定、不迷信偏见的人，最能打动我。'
      ],
      lifeAttrs: { housing: '平安路电梯小两居', car: '银色家用轿车', family: '高知书香家庭', habit: '爱干净爱烘焙', savings: '积蓄丰厚' },
      look: { templateId: 'f_career_thirty', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'hc_mob_chen',
      name: '陈九爷',
      gender: 'M',
      age: 36,
      job: '社团大哥',
      edu: '高中',
      district: '西环微醺巷',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 3,
      styleTag: 'tough',
      wealthTier: 3,
      wealthSub: '夜场多处暗股·现金阔绰',
      mainTrait: 'flashy',
      subTraits: ['讲义气', '行踪神秘', '出手阔绰'],
      hiddenTrait: 'debt_secret',
      willingness: 74,
      patience: 66,
      trust: 62,
      scenePool: 'dock_billiards',
      bio: '西环夜场和老巷一带人称「九哥」的江湖人物，西装笔挺、墨镜不离身，表面做娱乐城生意出手极大方，实则往来复杂、行踪神秘。最近突然动了收心成家的念头。',
      relation: '常在西环小酒馆与夜店包厢出没，街坊对其背景讳莫如深。',
      dialogues: [
        '钱不是问题，排场管够！我陈九只想找个懂事的过安稳日子。',
        '别打听我以前混哪条道的——对了，尽量别给我介绍穿制服的啊。'
      ],
      lifeAttrs: { housing: '江边顶楼复式', car: '黑色加长豪车', family: '江湖人脉复杂', habit: '深夜喝功夫茶', savings: '现金流神秘' },
      look: { templateId: 'm_tough_boss', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'hc_mob_lan',
      name: '阿岚',
      gender: 'F',
      age: 28,
      job: '黑社会',
      edu: '大专',
      district: '西环微醺巷',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'glam',
      wealthTier: 3,
      wealthSub: '老巷场子管事·来路神秘',
      mainTrait: 'flashy',
      subTraits: ['飒爽', '嘴硬心软', '背景复杂'],
      hiddenTrait: 'ex_linger',
      willingness: 70,
      patience: 68,
      trust: 60,
      scenePool: 'dock_billiards',
      bio: '老巷夜场里说一不二的「白玫瑰」大姐头，气质明艳气场十足，手下管着几处娱乐摊子，往来复杂、行踪神秘。嘴上说不想靠男人，心里却羡慕普通人家的灯火。',
      relation: '与陈九爷同片区往来，常在夜店与清吧露面。',
      dialogues: [
        '姐自己挣钱自己花，来相亲就是想看看这世上还有没有能降得住我的人。',
        '以前的事翻篇了，可千万别给我牵线什么查户口的，我嫌拘束！'
      ],
      lifeAttrs: { housing: '新城高层精装房', car: '酒红色轿跑', family: '独闯江湖多年', habit: '晚睡听黑胶', savings: '灰色积蓄颇丰' },
      look: { templateId: 'f_night_glam', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'hc_celeb_su',
      name: '苏晚晴',
      gender: 'F',
      age: 26,
      job: '明星',
      edu: '本科',
      district: '滨江文创园',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'glam',
      wealthTier: 4,
      wealthSub: '顶流片酬·全县收入断层第一',
      celebTags: ['🌟 流量光环', '📸 狗仔关注', '✨ 聚光灯体质'],
      mainTrait: 'romantic',
      subTraits: ['流量光环', '行程极忙', '外冷内热'],
      hiddenTrait: 'none',
      willingness: 74,
      patience: 76,
      trust: 70,
      scenePool: 'film_studio',
      bio: '从临江走出去的当红影视小花，回乡拍文艺片期间偷偷戴着墨镜来红线事务所登记。收入全县断层第一，却深受狗仔与热搜困扰，渴望找到懂圈内规则、能并肩抗住聚光灯的伴侣。',
      relation: '滨江文创园剧组常客，连剧组导演和经纪人都操心她的终身大事。',
      dialogues: [
        '钱我多得花不完，只是每次恋情被狗仔拍到，普通人真的扛不住热搜压力。',
        '要是能遇上经纪人、导演、律师或同样抗压的圈内人，日子肯定稳当得多！'
      ],
      lifeAttrs: { housing: '江景独栋大平层', car: '定制保姆车+豪车', family: '演艺工作室核心', habit: '深夜研读剧本', savings: '顶流千万级身价' },
      look: { templateId: 'f_summer_chic', wardrobeIdx: 0, acc: 'none' }
    },
    {
      id: 'hc_intl_emily',
      name: '艾米丽·克拉克',
      gender: 'F',
      age: 27,
      edu: '硕士',
      job: '大学英语外教',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '英国',
      ethnicityTag: '白人',
      faith: '基督教',
      preferredTemplateId: 'f_intl_white_chris',
      appTier: 3,
      lookScore: 84,
      wealthTier: 2,
      wealthSub: '高校外教年薪稳定',
      mainTrait: 'gentle',
      subTraits: ['热爱阅读', '守时礼貌'],
      styleTag: 'bookish',
      hiddenTrait: 'secret_savings',
      willingness: 73,
      patience: 85,
      trust: 71,
      bio: '来自英国的大学英语外教，喜欢逛外文书店与周末去教堂唱诗班，欣赏真诚尊重彼此文化习惯的伴侣。'
    },
    {
      id: "hc_intl_misaki",
      name: "铃木美咲",
      gender: "F",
      age: 35,
      edu: "本科",
      job: "法式烘焙主理人",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "日本",
      ethnicityTag: "东亚",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_jp_misaki",
      appTier: 3,
      wealthTier: 2,
      mainTrait: "ambitious",
      styleTag: "neighbor",
      subTraits: ["专一", "随和"],
      bio: "开店前会在本子上标出面团温度，休息时却最爱随便走走。希望找一个忙季也愿意相互照应的人。",
    },
    {
      id: 'hc_intl_amina',
      name: '阿米娜·哈桑',
      gender: 'F',
      age: 29,
      edu: '硕士',
      job: '国际贸易顾问',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '摩洛哥',
      ethnicityTag: '黑人',
      faith: '穆斯林',
      preferredTemplateId: 'f_intl_black_muslim',
      appTier: 3,
      lookScore: 83,
      wealthTier: 3,
      wealthSub: '跨境贸易合伙人',
      mainTrait: 'honest',
      subTraits: ['干练大方', '注重原则'],
      styleTag: 'refined',
      hiddenTrait: 'none',
      willingness: 72,
      patience: 82,
      trust: 82,
      bio: '摩洛哥籍国际贸易顾问，性格沉稳温和，严格遵守清真饮食与家庭礼仪，希望找到彼此尊重、三观端正的人生搭档。'
    },
    {
      id: "hc_intl_wanjiku",
      name: "万吉库·卡马乌",
      gender: "F",
      age: 36,
      edu: "本科",
      job: "独立摄影师",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "肯尼亚",
      ethnicityTag: "黑人",
      faith: "基督教",
      preferredTemplateId: "f_intl_black_twists",
      appTier: 3,
      wealthTier: 2,
      mainTrait: "independent",
      styleTag: "artsy",
      subTraits: ["专一", "随和"],
      bio: "给县城街坊拍家庭合照，也会把拍砸的照片洗出来当书签。想和说话坦诚的人一起慢慢规划接下来的生活。",
    },
    {
      id: 'hc_intl_zoe',
      name: '佐伊·奥卡福',
      gender: 'F',
      age: 25,
      edu: '本科',
      job: '独立摄影师',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '尼日利亚',
      ethnicityTag: '黑人',
      faith: '无宗教信仰',
      preferredTemplateId: 'f_intl_black_sec',
      appTier: 3,
      lookScore: 85,
      wealthTier: 2,
      wealthSub: '商业人像工作室',
      mainTrait: 'generous',
      subTraits: ['审美在线', '开朗幽默'],
      styleTag: 'artsy',
      hiddenTrait: 'none',
      willingness: 83,
      patience: 79,
      trust: 77,
      bio: '在国际文化街开了间人文摄影工作室，性格明朗直率、无宗教束缚，爱拍县城烟火气，想找一起环游拍照的伴侣。'
    },
    {
      id: "hc_intl_soyeon",
      name: "李秀妍",
      gender: "F",
      age: 33,
      edu: "本科",
      job: "全栈软件工程师",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "韩国",
      ethnicityTag: "东亚",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_kr_soyeon",
      appTier: 3,
      wealthTier: 2,
      mainTrait: "gentle",
      styleTag: "bookish",
      subTraits: ["专一", "随和"],
      bio: "下班爱修旧收音机，在国际街攒了不少来换磁带的朋友。她想找能直接说出彼此需求的人。",
    },
    {
      id: 'hc_intl_claire',
      name: '克莱尔·杜邦',
      gender: 'F',
      age: 31,
      edu: '本科',
      job: '法式烘焙主理人',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '法国',
      ethnicityTag: '白人',
      faith: '无宗教信仰',
      preferredTemplateId: 'f_intl_white_sec',
      appTier: 3,
      lookScore: 86,
      wealthTier: 3,
      wealthSub: '人气法式烘焙坊老板',
      mainTrait: 'romantic',
      subTraits: ['讲究生活品质', '手艺精湛'],
      styleTag: 'refined',
      hiddenTrait: 'secret_savings',
      willingness: 82,
      patience: 76,
      trust: 72,
      bio: '来自里昂的甜点师，把法式可颂带到了临江县城。生活独立洒脱、无宗教信仰，期待一场平等而浪漫的跨国恋情。'
    },
    {
      id: 'hc_intl_daniel',
      name: '丹尼尔·米勒',
      gender: 'M',
      age: 30,
      edu: '硕士',
      job: '建筑设计师',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '美国',
      ethnicityTag: '白人',
      faith: '基督教',
      preferredTemplateId: 'm_intl_white_chris',
      appTier: 3,
      lookScore: 85,
      wealthTier: 3,
      wealthSub: '涉外建筑事务所主创',
      mainTrait: 'honest',
      subTraits: ['有责任感', '热爱徒步'],
      styleTag: 'sunny',
      hiddenTrait: 'none',
      willingness: 81,
      patience: 87,
      trust: 83,
      bio: '美国建筑设计师，驻留临江参与老街保护改造。温和守礼、重视周日礼拜与家庭陪伴，希望在本地安家落户。'
    },
    {
      id: 'hc_intl_marcus',
      name: '马库斯·门萨',
      gender: 'M',
      age: 32,
      edu: '博士',
      job: '国际诊所医师',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '加纳',
      ethnicityTag: '黑人',
      faith: '基督教',
      preferredTemplateId: 'm_intl_black_chris',
      appTier: 3,
      lookScore: 82,
      wealthTier: 3,
      wealthSub: '国际医疗部主治医师',
      mainTrait: 'honest',
      subTraits: ['儒雅细心', '医德仁厚'],
      styleTag: 'refined',
      hiddenTrait: 'none',
      willingness: 80,
      patience: 84,
      trust: 78,
      bio: '加纳籍医学博士，在本地涉外诊所担任主治医师。耐心体贴、信仰虔诚，盼望遇到温暖善良、重视家庭的另一半。'
    },
    {
      id: 'hc_intl_omar',
      name: '奥马尔·迪亚洛',
      gender: 'M',
      age: 28,
      edu: '硕士',
      job: '全栈软件工程师',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '肯尼亚',
      ethnicityTag: '黑人',
      faith: '穆斯林',
      preferredTemplateId: 'm_intl_black_muslim',
      appTier: 2,
      lookScore: 78,
      wealthTier: 3,
      wealthSub: '跨国科技远程高薪',
      mainTrait: 'honest',
      subTraits: ['逻辑清晰', '不烟不酒'],
      styleTag: 'bookish',
      hiddenTrait: 'secret_savings',
      willingness: 79,
      patience: 81,
      trust: 73,
      bio: '肯尼亚籍软件工程师，自律踏实、不抽烟不喝酒，习惯清真饮食与规律作息，希望能与伴侣互相理解共同成长。'
    },
    {
      id: 'hc_intl_tariq',
      name: '塔里克·德米尔',
      gender: 'M',
      age: 33,
      edu: '本科',
      job: '精品咖啡馆主理人',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '土耳其',
      ethnicityTag: '白人',
      faith: '穆斯林',
      preferredTemplateId: 'm_intl_white_muslim',
      appTier: 3,
      lookScore: 83,
      wealthTier: 2,
      wealthSub: '国际街热门咖啡馆店主',
      mainTrait: 'generous',
      subTraits: ['待客热情', '厨艺出众'],
      styleTag: 'artsy',
      hiddenTrait: 'none',
      willingness: 78,
      patience: 78,
      trust: 84,
      bio: '来自伊斯坦布尔的咖啡烘焙师，热情好客又顾家，尊重传统家庭情谊，擅长做土耳其烤肉与手冲咖啡。'
    },
    {
      id: 'hc_intl_jp_haruka',
      name: '佐藤遥',
      gender: 'F',
      age: 26,
      edu: '本科',
      job: '跨境品牌设计师',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '日本',
      ethnicityTag: '东亚',
      faith: '无宗教信仰',
      preferredTemplateId: 'f_intl_jp_haruka',
      appTier: 3,
      lookScore: 84,
      wealthTier: 2,
      wealthSub: '独立插画与平面设计工作室',
      mainTrait: 'gentle',
      subTraits: ['审美细腻', '做事细致'],
      styleTag: 'artsy',
      hiddenTrait: 'none',
      willingness: 77,
      patience: 75,
      trust: 79,
      bio: '来自京都的平面设计师与插画师，性格温和细心，喜欢逛独立书店、手绘城市明信片与做精致便当。'
    },
    {
      id: 'hc_intl_jp_kenta',
      name: '高桥健太',
      gender: 'M',
      age: 30,
      edu: '本科',
      job: '法式烘焙主理人',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '日本',
      ethnicityTag: '东亚',
      faith: '无宗教信仰',
      preferredTemplateId: 'm_intl_jp_kenta',
      appTier: 3,
      lookScore: 79,
      wealthTier: 2,
      wealthSub: '国际街人气和风日料与烘焙小馆',
      mainTrait: 'honest',
      subTraits: ['厨艺出众', '待人诚恳'],
      styleTag: 'sunny',
      hiddenTrait: 'none',
      willingness: 76,
      patience: 86,
      trust: 74,
      bio: '来自大阪的料理与烘焙主厨，为人踏实谦和，最擅长把家常食材做得温暖有仪式感，渴望安稳细腻的婚姻生活。'
    },
    {
      id: 'hc_intl_kr_jimin',
      name: '金智敏',
      gender: 'F',
      age: 27,
      edu: '硕士',
      job: '跨境品牌设计师',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '韩国',
      ethnicityTag: '东亚',
      faith: '基督教',
      preferredTemplateId: 'f_intl_kr_jimin',
      appTier: 3,
      lookScore: 88,
      wealthTier: 3,
      wealthSub: '独立时尚买手店与美妆主理人',
      mainTrait: 'independent',
      subTraits: ['穿搭出众', '沟通坦诚'],
      styleTag: 'refined',
      hiddenTrait: 'secret_savings',
      willingness: 75,
      patience: 83,
      trust: 85,
      bio: '来自首尔的时尚买手与美妆主理人，礼拜日喜欢去安静的礼拜堂，平日里热情利落，重视彼此间的尊重与共同成长。'
    },
    {
      id: 'hc_intl_kr_minjun',
      name: '朴敏俊',
      gender: 'M',
      age: 29,
      edu: '本科',
      job: '独立摄影师',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '韩国',
      ethnicityTag: '东亚',
      faith: '无宗教信仰',
      preferredTemplateId: 'm_intl_kr_minjun',
      appTier: 3,
      lookScore: 86,
      wealthTier: 2,
      wealthSub: '人文摄影与空间建筑工作室',
      mainTrait: 'gentle',
      subTraits: ['审美在线', '倾听耐心'],
      styleTag: 'artsy',
      hiddenTrait: 'none',
      willingness: 74,
      patience: 80,
      trust: 80,
      bio: '来自釜山的摄影师与建筑爱好者，偏爱柔和胶片光影与安静咖啡馆，期待与同频的人一起记录四季日常。'
    },
    {
      id: 'hc_intl_sea_nora',
      name: '诺拉·拉赫曼',
      gender: 'F',
      age: 28,
      edu: '硕士',
      job: '国际贸易顾问',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '马来西亚',
      ethnicityTag: '东南亚',
      faith: '穆斯林',
      preferredTemplateId: 'f_intl_sea_nora',
      appTier: 3,
      lookScore: 82,
      wealthTier: 2,
      wealthSub: '跨境贸易顾问与英语讲师',
      mainTrait: 'gentle',
      subTraits: ['开朗大气', '重视家庭'],
      styleTag: 'refined',
      hiddenTrait: 'none',
      willingness: 73,
      patience: 77,
      trust: 75,
      bio: '来自吉隆坡的国际贸易顾问，精通多语种，待人真诚友善，希望找到尊重彼此信仰与饮食习惯、温柔相伴的另一半。'
    },
    {
      id: 'hc_intl_sea_arun',
      name: '阿伦·颂猜',
      gender: 'M',
      age: 31,
      edu: '本科',
      job: '精品咖啡馆主理人',
      scenePool: 'intl_district',
      isForeign: true,
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      district: '国际文化街',
      nationality: '泰国',
      ethnicityTag: '东南亚',
      faith: '无宗教信仰',
      preferredTemplateId: 'm_intl_sea_arun',
      appTier: 3,
      lookScore: 80,
      wealthTier: 2,
      wealthSub: '热带手冲咖啡馆与软件自由职业',
      mainTrait: 'generous',
      subTraits: ['阳光幽默', '动手能力强'],
      styleTag: 'sunny',
      hiddenTrait: 'none',
      willingness: 72,
      patience: 74,
      trust: 70,
      bio: '来自清迈的咖啡馆主理人兼工程师，性格温暖松弛，擅长椰香甜点与手冲咖啡，向往轻松互助的跨文化家庭生活。'
    },
    {
      id: "hc_intl_camille",
      name: "卡米尔·莫罗",
      gender: "F",
      age: 35,
      edu: "本科",
      job: "建筑设计师",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "法国",
      ethnicityTag: "白人",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_wf_brunette_office",
      appTier: 3,
      wealthTier: 2,
      mainTrait: "independent",
      styleTag: "refined",
      subTraits: ["专一", "随和"],
      bio: "在江边负责改造一栋老仓库，周末喜欢逛二手家具市场。想找愿意各忙各的、也能一起吃晚饭的人。",
    },
    {
      id: "hc_intl_giulia",
      name: "朱莉娅·里奇",
      gender: "F",
      age: 47,
      edu: "本科",
      job: "跨境品牌设计师",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "意大利",
      ethnicityTag: "白人",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_wf_silver_bob",
      appTier: 2,
      wealthTier: 2,
      mainTrait: "pragmatic",
      styleTag: "refined",
      subTraits: ["专一", "随和"],
      bio: "给街上老店做双语招牌，闲下来最爱去河边散步。她希望未来的伴侣能把家务和假期安排说开。",
    },
    {
      id: "hc_intl_aoife",
      name: "伊法·奥布莱恩",
      gender: "F",
      age: 29,
      edu: "本科",
      job: "大学英语外教",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "爱尔兰",
      ethnicityTag: "白人",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_wf_chestnut",
      appTier: 3,
      wealthTier: 2,
      mainTrait: "romantic",
      styleTag: "artsy",
      subTraits: ["专一", "随和"],
      bio: "喜欢收集双语旧书，在临江带一个周末读书小组。比起盛大的约会，她更喜欢一起淘到喜欢的书。",
    },
    {
      id: "hc_intl_fatou",
      name: "法图·迪奥普",
      gender: "F",
      age: 41,
      edu: "本科",
      job: "国际贸易顾问",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "塞内加尔",
      ethnicityTag: "黑人",
      faith: "穆斯林",
      preferredTemplateId: "f_intl_black_ochre",
      appTier: 2,
      wealthTier: 2,
      mainTrait: "honest",
      styleTag: "bookish",
      subTraits: ["专一", "随和"],
      bio: "替本地手工艺人找海外订单，闲暇时参加河岸净滩。她在意能商量、也能尊重各自生活习惯的伴侣。",
    },
    {
      id: "hc_intl_kaori",
      name: "小林薰",
      gender: "F",
      age: 43,
      edu: "本科",
      job: "建筑设计师",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "日本",
      ethnicityTag: "东亚",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_jp_kaori",
      appTier: 2,
      wealthTier: 2,
      mainTrait: "pragmatic",
      styleTag: "cool",
      subTraits: ["专一", "随和"],
      bio: "研究老店招牌和雨棚怎么保留，周末常去临江河堤写生。她把能好好商量放在第一位。",
    },
    {
      id: "hc_intl_eunhee",
      name: "朴恩熙",
      gender: "F",
      age: 44,
      edu: "本科",
      job: "国际诊所医师",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "韩国",
      ethnicityTag: "东亚",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_kr_eunhee",
      appTier: 2,
      wealthTier: 2,
      mainTrait: "gentle",
      styleTag: "refined",
      subTraits: ["专一", "随和"],
      bio: "把休息日留给家人和她的菜园。希望对方忙时能互相体谅，空下来能踏实把话聊完。",
    },
    {
      id: "hc_intl_thuha",
      name: "阮秋荷",
      gender: "F",
      age: 34,
      edu: "本科",
      job: "精品咖啡馆主理人",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "越南",
      ethnicityTag: "东南亚",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_sea_thuha",
      appTier: 3,
      wealthTier: 2,
      mainTrait: "gentle",
      styleTag: "neighbor",
      subTraits: ["专一", "随和"],
      bio: "在临江开了家只营业到傍晚的咖啡馆。她想认识愿意一起做饭、在饭桌上认真说话的人。",
    },
    {
      id: "hc_intl_nida",
      name: "妮达·颂蓬",
      gender: "F",
      age: 41,
      edu: "本科",
      job: "跨境品牌设计师",
      scenePool: "intl_district",
      isForeign: true,
      marital: "未婚",
      marriageCount: 0,
      hasKids: false,
      district: "国际文化街",
      nationality: "泰国",
      ethnicityTag: "东南亚",
      faith: "无宗教信仰",
      preferredTemplateId: "f_intl_sea_nida",
      appTier: 2,
      wealthTier: 2,
      mainTrait: "independent",
      styleTag: "artsy",
      subTraits: ["专一", "随和"],
      bio: "在街角开了一间能看到江的设计工作室，假日会去旧货市场找老灯。她希望恋爱和工作都留一点独处时间。",
    },
    {
      id: 'hc_celeb_gu',
      name: '顾星河',
      gender: 'M',
      age: 28,
      job: '明星',
      edu: '本科',
      district: '滨江文创园',
      marital: '未婚',
      marriageCount: 0,
      hasKids: false,
      appTier: 4,
      styleTag: 'luxe',
      wealthTier: 4,
      wealthSub: '一线顶流·商业代言不断',
      celebTags: ['🌟 流量光环', '📸 狗仔关注', '✨ 聚光灯体质'],
      mainTrait: 'generous',
      subTraits: ['聚光灯体质', '绅士体面', '聚少离多'],
      hiddenTrait: 'none',
      willingness: 72,
      patience: 74,
      trust: 72,
      scenePool: 'film_studio',
      bio: '唱演双栖的国民男神，回乡休整期间低调造访红线事务所。身价断层第一、出手极大方，但常年进组跑通告且粉丝敏锐，与普通人成婚极易爆发舆论摩擦，急需同频护航伴侣。',
      relation: '偶尔深夜在西环清吧包厢小坐，红线事务所最高规格VIP。',
      dialogues: [
        '镜头前风光无限，收工后其实只想找个懂我节奏、不怕闪光灯的人说说话。',
        '圈外人往往受不了狗仔跟拍和聚少离多，红娘帮我把把关，最好找圈内或高抗压的！'
      ],
      lifeAttrs: { housing: '临江顶奢江景墅', car: '限量定制超跑', family: '个人演艺公司老板', habit: '健身练声控糖', savings: '顶流断层身价' },
      look: { templateId: 'm_handsome_charm', wardrobeIdx: 0, acc: 'none' }
    }
  ],

  // 随机生成词库
  SURNAMES: ['林', '周', '陈', '苏', '赵', '许', '吴', '唐', '陆', '何', '郑', '刘', '黄', '沈', '徐', '梁', '宋', '谢', '邓', '冯', '叶', '潘', '温', '罗'],
  NAMES_F: ['婉清', '雨桐', '佳怡', '秀芳', '晓敏', '思思', '雅琴', '静姝', '小燕', '诗涵', '秋月', '丽娟', '文静', '芷若', '梦洁', '翠翠', '佩珊', '舒然'],
  NAMES_M: ['志强', '浩然', '家豪', '文博', '建辉', '宇轩', '明哲', '国良', '阿伟', '泽楷', '子墨', '海涛', '振华', '嘉诚', '俊杰', '少华', '庆丰', '成龙'],

  // 年龄段生成权重（覆盖 16~70 岁，16~20 与 60~70 出现概率显著较低）
  AGE_BRACKETS: [
    { id: 'youth_16_19',  min: 16, max: 19, weight: 8,  label: '青春同龄' },
    { id: 'prime_20_35',  min: 20, max: 35, weight: 78, label: '适婚主力' },
    { id: 'mid_36_39',    min: 36, max: 39, weight: 8,  label: '轻熟骨干' },
    { id: 'prime_40_49',  min: 40, max: 49, weight: 3,  label: '中年熟龄' },
    { id: 'silver_50_58', min: 50, max: 58, weight: 2,  label: '熟龄搭伴' },
    { id: 'elder_59_70',  min: 59, max: 70, weight: 1,  label: '晚晴长者' }
  ],

  JOBS_YOUTH: ['在读大专生', '返乡实习生', '汽修学徒', '烘焙见习生', '职高毕业待业', '奶茶店兼职', '美甲学徒', '县中复读青年'],
  JOBS_SENIOR: ['退休教师', '退休粮站职工', '退休厂医', '退休工程师', '社区书画爱好者', '公园晨练领队', '老街茶客', '退休财务', '退休合唱团领队', '中医理疗师'],

  JOBS_BY_SCENE: {
    market:     ['生鲜店主', '装修工头', '外卖骑手', '烘焙甜点师', '熟食铺老板', '早餐摊主', '社区团购团长', '粮油批发会计', '早点铺传人', '果园种植户', '理发师', '宠物店美容师', '快递员'],
    park:       ['园林绿化员', '宠物医生', '独立摄影师', '小学体育老师', '社区网格员', '药店店员', '药店执业药师', '市政工程监理', '物业主管', '退休钳工', '保险顾问'],
    milktea:    ['婚庆摄影师', '直播带货主播', '烘焙甜点师', '独立摄影师', '花店店主', '服装买手店主', '自媒体剪辑师', '美甲师', '宠物美容师', '健身教练', '烘焙师', '外卖骑手', '理发师', '奶茶研发师'],
    teachers:   ['中学数学老师', '急诊护士', '小学班主任', '律师', '幼儿园老师', '县医院护士', '县医院药剂师', '公务员科员', '银行柜员', '会计', '图书馆管理员', '牙科护士', '社区社工', '图书装帧师', '退休教师'],
    industrial: ['数控机床技师', '装修工头', '汽修工', '维修电工', '水暖工', '驾校教练', '质检主管', '自动化工程师', '物流车队调度', '模具设计师', '厂区行政文员', '装修木工'],
    station:    ['货车司机', '公交司机', '乡村邮递员', '省际大巴车长', '快递员', '外卖骑手', '跨境电商运营', '返乡民宿掌柜', '旅游专线导游', '工程测量员', '保险顾问'],
    mahjong:    ['收租包租公', '律师', '装修工头', '非遗手艺人', '茶行掌柜', '古玩杂货店主', '退休教师', '退休钳工', '私房菜老板', '物业主管', '装修工程包工头', '个体会计', '退休合唱团领队'],
    teahouse:   ['茶馆老板', '非遗手艺人', '独立摄影师', '宠物医生', '花店店主', '图书装帧师', '婚庆摄影师', '花艺学徒', '社区社工', '中医理疗师', '退休教师', '退休合唱团领队', '宠物美容师'],
    nightmarket:['夜市烧烤摊主', '直播带货主播', '急诊护士', '面馆主厨', '驾校教练', '水暖工', '维修电工', '公交司机', '乡村邮递员', '美甲师', '外卖骑手', '二手车评估师'],
    nightclub:  ['夜店调酒师', '驻唱歌手', 'DJ打碟师', '代驾司机', '夜宵跑腿', '台球助教', 'KTV前台'],
    ktv:        ['KTV前台', '驻唱歌手', '代驾司机', '夜宵跑腿', '台球助教', '夜店调酒师', '二手车评估师'],
    morning_alley: ['早餐摊主', '生鲜店主', '外卖骑手', '社区网格员', '退休教师', '烘焙甜点师', '装修工头', '药店店员'],
    creative_park: ['独立摄影师', '烘焙甜点师', '非遗手艺人', '花店店主', '直播带货主播', '自媒体剪辑师', '服装买手店主', '宠物医生', '导演', '制片人', '顶奢造型师', '金牌经纪人'],
    river_jog:     ['急诊护士', '小学班主任', '宠物医生', '健身教练', '律师', '中学数学老师', '园林绿化员', '县医院药剂师'],
    old_town_lane: ['非遗手艺人', '茶馆老板', '图书装帧师', '中医理疗师', '独立摄影师', '退休教师', '社区社工', '花艺学徒'],
    office_plaza:  ['律师', '银行柜员', '公务员科员', '会计', '自动化工程师', '跨境电商运营', '急诊护士', '保险顾问', '投资人', '金牌经纪人', '私家医生'],
    bistro_alley:    ['律师', '独立摄影师', '直播带货主播', '急诊护士', '夜店调酒师', '驻唱歌手', '代驾司机', '服装买手店主'],
    police_compound: ['刑警', '社区民警', '交警', '法医', '警务辅警', '警校教官', '急诊护士', '小学班主任', '公务员科员', '律师', '中学数学老师', '县医院药剂师', '银行柜员', '会计'],
    dock_billiards:  ['社团大哥', '道上混混', '台球助教', '夜宵跑腿', '代驾司机', '货车司机', '汽修工', '夜市烧烤摊主', '茶馆老板', '健身教练'],
    film_studio:     ['导演', '制片人', '金牌经纪人', '顶奢造型师', '独立摄影师', '直播带货主播', '投资人', '律师', '私家医生', '服装买手店主'],
    intl_district:   ['大学英语外教', '建筑设计师', '国际贸易顾问', '国际诊所医师', '法式烘焙主理人', '独立摄影师', '精品咖啡馆主理人', '全栈软件工程师', '跨境品牌设计师']
  },

  POLICE_JOBS: ['刑警', '社区民警', '交警', '法医', '警务辅警', '警校教官'],
  UNDERWORLD_JOBS: ['黑社会', '社团大哥', '道上混混', '江湖大佬'],
  CELEBRITY_JOBS: ['明星'],
  CELEBRITY_COMPAT_JOBS: ['明星', '金牌经纪人', '导演', '制片人', '律师', '投资人', '私家医生', '顶奢造型师', '独立摄影师', '直播带货主播'],
  CELEBRITY_TAGS: ['🌟 流量光环', '📸 狗仔关注', '✨ 聚光灯体质'],
  OVERSEAS_EDU_REGIONS: ['英国', '美国', '日本', '法国', '澳大利亚', '新加坡'],
  FAITH_OPTIONS: ['基督教', '穆斯林', '无宗教信仰'],
  INTL_ORIGINS: [
    { nationality: '英国', ethnicityTag: '白人', defaultFaiths: ['基督教', '无宗教信仰'], namesF: ['索菲娅', '夏洛特', '奥利维亚', '汉娜'], namesM: ['奥利弗', '亚瑟', '威廉', '詹姆斯'] },
    { nationality: '美国', ethnicityTag: '白人', defaultFaiths: ['基督教', '无宗教信仰'], namesF: ['艾玛', '格蕾丝', '克洛伊', '瑞秋'], namesM: ['卢卡斯', '伊桑', '诺亚', '山姆'] },
    { nationality: '法国', ethnicityTag: '白人', defaultFaiths: ['无宗教信仰', '基督教'], namesF: ['卡米尔', '露易丝', '玛农', '伊内斯'], namesM: ['雨果', '利奥', '路易', '朱尔斯'] },
    { nationality: '德国', ethnicityTag: '白人', defaultFaiths: ['无宗教信仰', '基督教'], namesF: ['安娜', '莱娜', '克拉拉', '米娅'], namesM: ['菲利克斯', '保罗', '马克斯', '莱昂'] },
    { nationality: '土耳其', ethnicityTag: '白人', defaultFaiths: ['穆斯林', '无宗教信仰'], namesF: ['艾琳', '莱拉', '塞琳', '雅丝敏'], namesM: ['凯末尔', '埃米尔', '尤素福', '阿里'] },
    { nationality: '尼日利亚', ethnicityTag: '黑人', defaultFaiths: ['基督教', '穆斯林', '无宗教信仰'], namesF: ['阿达', '妮娅', '奇奥玛', '伊菲'], namesM: ['戴维', '塞缪尔', '奇迪', '托比'] },
    { nationality: '肯尼亚', ethnicityTag: '黑人', defaultFaiths: ['基督教', '穆斯林', '无宗教信仰'], namesF: ['阿米娜', '万吉库', '法蒂玛', '娜拉'], namesM: ['奥马尔', '丹尼斯', '伊布拉欣', '凯文'] },
    { nationality: '加纳', ethnicityTag: '黑人', defaultFaiths: ['基督教', '无宗教信仰', '穆斯林'], namesF: ['阿库娅', '阿贝娜', '纳娜', '玛丽'], namesM: ['夸梅', '科菲', '马库斯', '约瑟夫'] },
    { nationality: '摩洛哥', ethnicityTag: '黑人', defaultFaiths: ['穆斯林'], namesF: ['萨尔玛', '玛丽亚姆', '纳迪亚', '哈迪贾'], namesM: ['卡里姆', '拉希德', '塔里克', '哈姆扎'] },
    { nationality: '日本', ethnicityTag: '东亚', defaultFaiths: ['无宗教信仰', '基督教'], namesF: ['佐藤遥', '铃木美咲', '高桥结衣', '田中奈奈'], namesM: ['高桥健太', '山本翔太', '中村悠人', '小林阳介'] },
    { nationality: '韩国', ethnicityTag: '东亚', defaultFaiths: ['无宗教信仰', '基督教'], namesF: ['金智敏', '李秀妍', '朴恩熙', '崔多惠'], namesM: ['朴敏俊', '金俊浩', '李泰宇', '郑在勋'] },
    { nationality: '马来西亚', ethnicityTag: '东南亚', defaultFaiths: ['穆斯林', '基督教', '无宗教信仰'], namesF: ['诺拉·拉赫曼', '艾莎·阿兹曼', '林佩珊', '哈娜·依斯迈'], namesM: ['阿兹兰·哈山', '丹尼尔·陈', '法里斯·纳吉', '凯鲁·阿敏'] },
    { nationality: '新加坡', ethnicityTag: '东南亚', defaultFaiths: ['无宗教信仰', '基督教', '穆斯林'], namesF: ['瑞秋·林', '雪莉·陈', '娜塔莉·吴', '雅斯敏·阿里'], namesM: ['杰森·林', '马库斯·黄', '伊桑·陈', '阿米尔·哈山'] },
    { nationality: '泰国', ethnicityTag: '东南亚', defaultFaiths: ['无宗教信仰', '基督教'], namesF: ['妮达·颂蓬', '小梅·瓦塔纳', '普洛伊·披查', '安娜·猜亚'], namesM: ['阿伦·颂猜', '阿南·瓦塔纳', '提姆·披查', '苏拉·猜亚'] },
    { nationality: '越南', ethnicityTag: '东南亚', defaultFaiths: ['无宗教信仰', '基督教'], namesF: ['阮秋荷', '陈美玲', '黎芳草', '范海燕'], namesM: ['阮明军', '陈俊英', '黎光辉', '范德盛'] },
    { nationality: '印尼', ethnicityTag: '东南亚', defaultFaiths: ['穆斯林', '基督教', '无宗教信仰'], namesF: ['丝蒂·拉赫玛', '普特丽·萨普特拉', '德维·库苏玛', '阿尤·兰妮'], namesM: ['阿迪·库苏玛', '巴格斯·维博沃', '里兹基·普拉塔玛', '法贾尔·希达亚特'] }
  ],


  // 罕见职业（低概率触发，强调处境共情、流言风险与帮扶转行弧线）
  RARE_OCCUPATIONS: [
    {
      name: '无业游民',
      chance: 0.016,
      genders: ['M', 'F'],
      minAge: 18,
      maxAge: 58,
      wealthTier: 1,
      wealthSub: '暂无固定收入',
      resetJobPool: ['快递员', '汽修工', '早餐摊主', '社区网格员', '外卖骑手', '厂区仓管员'],
      resetCost: 160,
      desc: '曾短暂失业或生意受挫，四处打零工过渡，内心渴望稳定却怕被人看轻。'
    },
    {
      name: '失足妇女',
      careerDisclosure: true,
      chance: 0.015,
      genders: ['F'],
      minAge: 18,
      maxAge: 42,
      wealthTier: 1,
      wealthSub: '经历曲折待重启',
      resetJobPool: ['烘焙师', '药店店员', '服装买手店主', '美甲店老板', '幼儿园保育员', '茶室接待'],
      resetCost: 220,
      desc: '过往经历坎坷、承受流言压力，如今只想彻底告别从前，踏实找份正当营生与善意归宿。'
    },
    {
      name: '脱衣舞女', controversial: true, chance: 0.025, scenes: ['nightclub'],
      genders: ['F'], minAge: 18, maxAge: 58, resetCost: 200,
      resetJobPool: ['婚庆摄影师', '服装买手店主', '花店店主'],
      desc: '成年夜场表演从业者。街坊对此评价不一，也有人只在意相处是否合拍。'
    },
    {
      name: '黑市掮客', controversial: true, chance: 0.012, scenes: ['bistro_alley', 'old_town_lane'],
      genders: ['M', 'F'], minAge: 18, maxAge: 70, resetCost: 210,
      resetJobPool: ['个体会计', '茶行掌柜', '保险顾问'],
      desc: '过去替灰色交易牵线，街坊对这段职业经历看法不一。'
    },
    {
      name: '地下赌场跑腿', controversial: true, chance: 0.016, scenes: ['dock_billiards'],
      genders: ['M', 'F'], minAge: 18, maxAge: 70, resetCost: 180,
      resetJobPool: ['快递员', '维修电工', '物流车队调度'],
      desc: '曾在地下赌场做杂务，登门相亲时知道有人会介意这份职业经历。'
    },
    {
      name: '假货推销员', controversial: true, chance: 0.014, scenes: ['market', 'nightmarket'],
      genders: ['M', 'F'], minAge: 18, maxAge: 70, resetCost: 180,
      resetJobPool: ['生鲜店主', '社区团购团长', '银行柜员'],
      desc: '曾从事假货推销，打算寻找更稳定的工作。'
    },
    {
      name: '黑社会',
      chance: 0.012,
      genders: ['M', 'F'],
      minAge: 20,
      maxAge: 52,
      wealthTier: 3,
      wealthSub: '道上往来复杂',
      resetJobPool: ['烧烤摊主', '健身教练', '物流车队调度', '茶馆老板', '汽修工'],
      resetCost: 260,
      desc: '常年在老巷夜场混迹、人脉复杂行踪神秘，表面出手阔绰讲义气，实则身背协查隐患，切忌乱往警察面前凑！'
    },
    {
      name: '明星',
      chance: 0.010,
      genders: ['M', 'F'],
      minAge: 18,
      maxAge: 42,
      wealthTier: 4,
      wealthSub: '顶流片酬·全县收入断层第一',
      celebTags: ['🌟 流量光环', '📸 狗仔关注', '✨ 聚光灯体质'],
      resetJobPool: ['导演', '制片人', '金牌经纪人', '独立摄影师'],
      resetCost: 300,
      desc: '自带流量光环与狗仔关注，收入全县断层最高！但与普通人结婚极易因舆论与聚少离多闪离，需匹配金牌经纪人/导演/制片人/律师/投资人等圈内护航职业方能长久。'
    }
  ],

  // v12 不同职业专属事件库（约会偶遇 + 婚后/回访专属剧情）
  OCCUPATION_EVENTS: [
    {
      id: 'occ_police_criminal',
      matchJobs: ['刑警', '法医', '警校教官'],
      dateEvent: {
        id: 'de_occ_police_criminal', artMood: 'affair_twist', title: '职业插曲 · 约会中途紧急出警',
        desc: '电影刚开场十分钟，警队紧急来电要回队核查线索！虽然临时爽约，但TA忙完连夜绕路送来两杯热奶茶并诚恳道歉，靠谱担当反而让人心动！',
        bonusA: 6, willDelta: 5, patDelta: 3, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_police_criminal', title: '执勤错过纪念日 · 锦旗暖了全家', artMood: 'festival_warm', isOccupationEvent: true,
        desc: '结婚纪念日当天正好撞上跨县专案收网，警队一方连夜加班没能回家切蛋糕，另一半嘴上说理解，心里难免有点小失落。第二天受助群众却登门送来一面红彤彤的锦旗！',
        choices: [
          { label: '帮他们把锦旗和纪念日补拍合影挂进客厅并送束鲜花 (-¥50)', cost: 50, satDelta: 9, compDelta: 5, patienceDelta: 10, prestigeDelta: 3, note: '失落瞬间化作满心骄傲，小两口约定周末补吃一顿大餐！' },
          { label: '劝警队一方回家立刻补写一张走心手写情书赔罪', cost: 0, satDelta: 6, compDelta: 3, patienceDelta: 7, note: '硬汉/飒姐笨拙却真挚的字句，一下子把委屈全都哄没了！' }
        ]
      }
    },
    {
      id: 'occ_police_community',
      matchJobs: ['社区民警', '交警', '警务辅警'],
      dateEvent: {
        id: 'de_occ_police_community', artMood: 'warm_anniversary', title: '职业插曲 · 雨夜执勤暖心接送',
        desc: '傍晚突降暴雨，执勤岗亭旁积水深，刚换班的民警/交警顺手扶老奶奶过完马路，又一路撑伞把约会对象安全护送到家门口，安全感爆棚！',
        bonusA: 6, willDelta: 5, patDelta: 4, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_police_community', title: '调解邻里拌嘴 · 顺带治好自家冷战', artMood: 'family_table', isOccupationEvent: true,
        desc: '小两口早上刚为一点琐事互相赌气，白天警务一方帮社区一对吵架夫妻调解完，听完别人的委屈猛然反思自己，下班拎着伴侣最爱的卤味回家主动认错！',
        choices: [
          { label: '借势夸赞「会调解更会疼人」，送张双人茶馆券助兴 (-¥40)', cost: 40, satDelta: 8, compDelta: 4, patienceDelta: 9, reliableDelta: 2, note: '一顿热卤味配一壶好茶，小别扭烟消云散，感情比从前还甜！' },
          { label: '笑着提醒他们把「先听对方说完」写进自家公约', cost: 0, satDelta: 5, compDelta: 3, patienceDelta: 6, note: '两人相视一笑，默契又上了一个台阶。' }
        ]
      }
    },
    {
      id: 'occ_er_nurse',
      matchJobs: ['急诊护士', '县医院护士', '牙科护士'],
      dateEvent: {
        id: 'de_occ_er_nurse', artMood: 'affair_twist', title: '职业插曲 · 急诊科临时呼唤值夜班',
        desc: '正聊到兴头上，护士手机响起科室紧急排班通知，另一半二话不说打包好热粥送TA去医院门口，体谅瞬间拉满！',
        bonusA: 5, willDelta: 4, patDelta: 2, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_er_nurse', title: '急诊夜班连轴转 · 错峰夫妻的疲惫', artMood: 'affair_crisis', isOccupationEvent: true,
        desc: '连着三周夜班倒班，回家时另一半已经睡熟，餐桌上只剩冷掉的饭菜，双方都攒了一肚子委屈。',
        choices: [
          { label: '替他们安排周末双人温泉/调休小聚 (-¥60)', cost: 60, satDelta: 10, compDelta: 5, patienceDelta: 16, conscienceDelta: 2, note: '难得睡了个整觉又吃上热乎早茶，小两口抱在一起把委屈全说开了。' },
          { label: '教他们贴一张「夜班留言冰箱贴」互相留暖心纸条', cost: 0, satDelta: 6, compDelta: 3, patienceDelta: 10, reliableDelta: 2, note: '每天清晨的小纸条成了家里最暖的仪式感。' },
          { label: '劝他们「医护家都这样，忍忍就习惯了」', cost: 0, satDelta: -8, compDelta: -4, patienceDelta: -12, note: '敷衍安慰没解开疲惫，夜班错峰的怨气越积越深。' }
        ]
      }
    },
    {
      id: 'occ_delivery',
      matchJobs: ['外卖骑手', '快递员'],
      dateEvent: {
        id: 'de_occ_delivery', artMood: 'warm_anniversary', title: '职业插曲 · 顺路送热汤救急却误了开场',
        desc: '赴约路上顺手帮独居老人送了单热汤耽误了十分钟，对方得知缘由不仅没生气，反倒夸TA心眼实诚！',
        bonusA: 5, willDelta: 5, patDelta: 3, cashDelta: 15, cashNote: '顺路跑单小费 +¥15'
      },
      marriageEvent: {
        id: 'ev_occ_delivery', title: '暴雨天跑单晚归 · 家里人的揪心', artMood: 'warm_anniversary', isOccupationEvent: true,
        desc: '大雨天单价翻倍，骑手舍不得收工淋着雨跑单到深夜，另一半在门口等得又急又心疼，忍不住红着眼眶拌了几句嘴。',
        choices: [
          { label: '送上一套防雨护具并叮嘱两人定好「暴雨收工线」 (-¥50)', cost: 50, satDelta: 10, compDelta: 5, patienceDelta: 16, conscienceDelta: 3, note: '定下平安第一的规矩后，两人都红了眼眶、抱得更紧了。' },
          { label: '帮着劝和「挣钱是为了小家，平安归来才是福」', cost: 0, satDelta: 6, compDelta: 3, patienceDelta: 9, note: '气话瞬间化作心疼，一碗热姜汤喝得心里暖烘烘。' },
          { label: '只夸能挣钱、劝另一半别太啰嗦', cost: 0, satDelta: -9, compDelta: -4, patienceDelta: -11, note: '担忧没被理解，家里气氛冷了好几天。' }
        ]
      }
    },
    {
      id: 'occ_artisan',
      matchJobs: ['非遗手艺人', '图书装帧师'],
      dateEvent: {
        id: 'de_occ_artisan', artMood: 'warm_anniversary', title: '职业插曲 · 亲手雕一对小木簪赠佳人',
        desc: '手艺人从随身布袋掏出亲手打磨的桂花木书签与小木簪，细密木纹里满是诚意，对方爱不释手！',
        bonusA: 7, willDelta: 6, patDelta: 4, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_artisan', title: '手工作坊订单淡季 · 慢工与生计的拉扯', artMood: 'warm_anniversary', isOccupationEvent: true,
        desc: '非遗手作耗时费心、旺季排单满、淡季收入波动，小两口正为要不要接商业快单还是守住老手艺犯愁。',
        choices: [
          { label: '帮忙牵线县城文创展位与伴手礼合作 (-¥40)', cost: 40, satDelta: 11, compDelta: 6, patienceDelta: 15, prestigeDelta: 2, note: '手作摆上文创集市大受欢迎，既守住手艺又稳了收入！' },
          { label: '建议开辟周末亲子体验课补贴家用', cost: 0, satDelta: 7, compDelta: 4, patienceDelta: 10, note: '两人一拍即合，周末小作坊热闹又充实。' },
          { label: '劝TA干脆放弃老手艺去打零工', cost: 0, satDelta: -8, compDelta: -5, patienceDelta: -10, note: '心血被泼了冷水，手艺人闷闷不乐了好一阵。' }
        ]
      }
    },
    {
      id: 'occ_streamer',
      matchJobs: ['直播带货主播', '自媒体剪辑师'],
      dateEvent: {
        id: 'de_occ_streamer', artMood: 'affair_twist', title: '职业插曲 · 带货小翻车求安慰',
        desc: '约会前刚因直播间口误被弹幕调侃，本来心情低落，对方一句幽默解围把TA逗得破涕为笑！',
        bonusA: 5, willDelta: 5, patDelta: 3, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_streamer', title: '深夜直播间弹幕风波 · 流量与隐私边界', artMood: 'affair_crisis', isOccupationEvent: true,
        desc: '直播间老粉刷屏打听私生活，甚至把镜头扫到了客厅，另一半觉得家里毫无隐私、心里颇不是滋味。',
        choices: [
          { label: '帮他们隔出独立直播小角并立好「下播不谈流量」家规 (-¥50)', cost: 50, satDelta: 10, compDelta: 6, patienceDelta: 16, discreetDelta: 2, note: '工作与生活清清爽爽分开，夫妻信任重新拉满！' },
          { label: '居中劝主播少拿家庭当话题、多体谅另一半感受', cost: 0, satDelta: 6, compDelta: 3, patienceDelta: 9, note: '主播当场表态以后绝不拍家里人，矛盾顺利化解。' },
          { label: '觉得黑红也是红、怂恿夫妻俩合体炒CP', cost: 0, satDelta: -11, compDelta: -6, patienceDelta: -14, note: '另一半气得直摇头，夫妻嫌隙明显扩大。' }
        ]
      }
    },
    {
      id: 'occ_teacher',
      matchJobs: ['小学班主任', '中学数学老师', '幼儿园老师', '小学体育老师'],
      dateEvent: {
        id: 'de_occ_teacher', artMood: 'warm_anniversary', title: '职业插曲 · 偶遇学生家长热情打招呼',
        desc: '街口迎面撞上学生一家，家长连声夸老师负责又温柔，把身旁的约会对象也夸得红了脸，好感蹭蹭涨！',
        bonusA: 5, willDelta: 4, patDelta: 3, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_teacher', title: '家长群消息响到半夜 · 嗓子哑了还备课', artMood: 'warm_anniversary', isOccupationEvent: true,
        desc: '期末季家长群叮咚响个不停，班主任嗓子沙哑还要改卷子，另一半心疼又无奈，抱怨连散步的功夫都没有。',
        choices: [
          { label: '送一罐润喉罗汉果茶，劝另一半周末接手家务让老师歇两天 (-¥35)', cost: 35, satDelta: 9, compDelta: 5, patienceDelta: 15, conscienceDelta: 2, note: '润喉茶喝下去甜到心里，两人约定晚上九点后手机静音陪家人。' },
          { label: '支招定好「晚间统一答疑半小时」规矩', cost: 0, satDelta: 6, compDelta: 3, patienceDelta: 10, note: '既不耽误学生又保住了晚间二人时光。' },
          { label: '打趣说老师就是操心命，听完就散', cost: 0, satDelta: -6, compDelta: -3, patienceDelta: -9, note: '疲惫没得到体恤，小两口各自叹气。' }
        ]
      }
    },
    {
      id: 'occ_vet',
      matchJobs: ['宠物医生', '宠物美容师', '宠物店美容师'],
      dateEvent: {
        id: 'de_occ_vet', artMood: 'warm_anniversary', title: '职业插曲 · 巷口救助淋雨小奶猫',
        desc: '路边发现一只发抖的小流浪猫，宠物医生熟练检查包扎，两人一起商量收养名字，话题顺理成章聊到未来小家！',
        bonusA: 6, willDelta: 6, patDelta: 4, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_vet', title: '家里多了只待领养小毛孩 · 换毛季小摩擦', artMood: 'warm_anniversary', isOccupationEvent: true,
        desc: '心软把诊所待领养的小橘猫带回家暂住，沙发上沾满猫毛，爱干净的另一半正举着粘毛滚筒哭笑不得。',
        choices: [
          { label: '帮忙在红娘朋友圈发布暖心领养启事并送台除毛刷 (-¥30)', cost: 30, satDelta: 10, compDelta: 5, patienceDelta: 15, note: '小猫顺利找到好人家，两人看着空出来的猫窝居然还有点舍不得！' },
          { label: '教两人分工「谁抱回家谁负责每日梳毛吸尘」', cost: 0, satDelta: 6, compDelta: 3, patienceDelta: 9, note: '分工明确后家里干净又多了一团毛茸茸的治愈。' },
          { label: '催着赶紧送走别给家里添乱', cost: 0, satDelta: -7, compDelta: -4, patienceDelta: -10, note: '爱心被浇了冷水，好几天没怎么说话。' }
        ]
      }
    },
    {
      id: 'occ_foreman',
      matchJobs: ['装修工头', '装修工程包工头', '装修木工', '水暖工', '维修电工'],
      dateEvent: {
        id: 'de_occ_foreman', artMood: 'warm_anniversary', title: '职业插曲 · 顺手看出店家水管隐患获免单',
        desc: '吃饭时一眼瞧出吧台角落水管暗渗，三两下帮老板紧好接头省下大笔维修费，店家感动免单，约会对象眼里满是佩服！',
        bonusA: 6, willDelta: 5, patDelta: 3, cashDelta: 35, cashNote: '店家感谢免单返现 +¥35'
      },
      marriageEvent: {
        id: 'ev_occ_foreman', title: '免费帮亲戚排查老房水电 · 累坏腰却赚足口碑', artMood: 'warm_anniversary', isOccupationEvent: true,
        desc: '周末免费帮岳家亲戚排查漏水省了上千元，满身灰尘回家腰酸背痛，另一半既骄傲又心疼。',
        choices: [
          { label: '送两张老街推拿券让两口子一起放松 (-¥45)', cost: 45, satDelta: 10, compDelta: 5, patienceDelta: 16, reliableDelta: 2, note: '按完肩颈浑身舒坦，亲戚也逢人就夸这女婿/家人实在靠谱！' },
          { label: '夸他手艺过硬，顺便提醒亲戚情分也要量力而行', cost: 0, satDelta: 7, compDelta: 3, patienceDelta: 10, note: '心里熨帖极了，小两口感情更铁了。' },
          { label: '吐槽干嘛白白出力不收钱', cost: 0, satDelta: -6, compDelta: -3, patienceDelta: -8, note: '好心被泼冷水，工头闷头抽烟不吭声。' }
        ]
      }
    },
    {
      id: 'occ_lawyer',
      matchJobs: ['律师'],
      dateEvent: {
        id: 'de_occ_lawyer', artMood: 'hidden_identity', title: '职业插曲 · 一眼识破霸王消费条款',
        desc: '店家推销办卡藏着隐形扣费条款，律师温声细语三句话指出漏洞，优雅护住钱包，对方安全感爆棚！',
        bonusA: 6, willDelta: 5, patDelta: 3, cashDelta: 25, cashNote: '避开隐形消费省下 +¥25'
      },
      marriageEvent: {
        id: 'ev_occ_lawyer', title: '一眼识破亲戚借条合同坑 · 情面与原则的拿捏', artMood: 'affair_twist', isOccupationEvent: true,
        desc: '亲戚拿来一份漏洞百出的合伙担保协议求签字，律师当场指出风险拦了下来，却差点因措辞太专业让亲戚挂不住脸。',
        choices: [
          { label: '帮忙准备规范又留情面的稳妥协议模板 (-¥30)', cost: 30, satDelta: 11, compDelta: 6, patienceDelta: 15, reliableDelta: 3, note: '既守住了小家财产底线又顾全亲戚颜面，另一半直呼嫁/娶对人了！' },
          { label: '劝伴侣先肯定律师护家苦心，再由另一方出面温言沟通', cost: 0, satDelta: 7, compDelta: 4, patienceDelta: 10, note: '一个唱红脸一个守底线，夫妻配合天衣无缝。' },
          { label: '抱怨律师太较真把家里气氛弄僵', cost: 0, satDelta: -9, compDelta: -5, patienceDelta: -12, note: '好心护家反被埋怨，律师心里委屈得紧。' }
        ]
      }
    },
    {
      id: 'occ_baker',
      matchJobs: ['烘焙甜点师', '烘焙师', '烘焙见习生'],
      dateEvent: {
        id: 'de_occ_baker', artMood: 'warm_anniversary', title: '职业插曲 · 随身带出炉小马卡龙甜化全场',
        desc: '甜点师悄悄带了清晨刚烤好的低糖栗子小蛋糕，甜而不腻，一口下去两人的笑意根本藏不住！',
        bonusA: 6, willDelta: 6, patDelta: 4, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_baker', title: '定制纪念日蛋糕暖心回温 · 烤箱里的烟火气', artMood: 'warm_anniversary', isOccupationEvent: true,
        desc: '忙完店里订单后，烘焙师偷偷烤了一只印着两人初遇日期的定制蛋糕，满屋黄油香气把近来的小疲惫一扫而空。',
        choices: [
          { label: '红娘顺手送上鲜花贺卡替他们定格纪念日 (-¥30)', cost: 30, satDelta: 12, compDelta: 6, patienceDelta: 18, prestigeDelta: 2, note: '仪式感拉满！小两口把合影晒到朋友圈直夸红娘贴心。' },
          { label: '送上祝福并趁热夸赞两人懂得经营小浪漫', cost: 0, satDelta: 8, compDelta: 4, patienceDelta: 12, note: '甜到心坎里，两人默契与耐心双双回升！' }
        ]
      }
    },
    {
      id: 'occ_photographer',
      matchJobs: ['独立摄影师', '婚庆摄影师'],
      dateEvent: {
        id: 'de_occ_photographer', artMood: 'warm_anniversary', title: '职业插曲 · 晚霞下抓拍最自然的一帧合影',
        desc: '摄影师举起随身胶片机抓拍到对方被晚风吹起发丝的瞬间，递过去一看，美得让对方当场设为手机壁纸！',
        bonusA: 6, willDelta: 6, patDelta: 4, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_photographer', title: '周末翻出胶片相册 · 镜头定格烟火日常', artMood: 'warm_anniversary', isOccupationEvent: true,
        desc: '摄影师把婚后偷拍的做饭、散步、赖床瞬间洗成一整本拍立得相册，另一半一页页翻着眼眶都湿润了。',
        choices: [
          { label: '帮他们装裱一张最甜合影挂上事务所喜结良缘墙 (-¥20)', cost: 20, satDelta: 11, compDelta: 5, patienceDelta: 16, prestigeDelta: 3, note: '既甜透了小两口，又替事务所攒足了活招牌口碑！' },
          { label: '笑着夸摄影师太会捕捉幸福细节', cost: 0, satDelta: 7, compDelta: 4, patienceDelta: 11, note: '翻着相册想起当初的心动，小摩擦瞬间烟消云散。' }
        ]
      }
    },
    {
      id: 'occ_doctor',
      matchJobs: ['县医院药剂师', '中医理疗师', '退休厂医', '医生'],
      dateEvent: {
        id: 'de_occ_doctor', artMood: 'warm_anniversary', title: '职业插曲 · 细心看出对方最近熬夜上火',
        desc: '聊天时一眼看出对方眼底泛红、贴心点了清润雪梨饮还叮嘱少熬夜，专业又温柔的关照瞬间戳中心窝！',
        bonusA: 5, willDelta: 5, patDelta: 3, cashDelta: 0
      },
      marriageEvent: {
        id: 'ev_occ_doctor', title: '换季养生叮嘱太细碎 · 关心变成「唠叨」', artMood: 'warm_anniversary', isOccupationEvent: true,
        desc: '换季降温天天盯着喝温水、穿秋裤、少吃夜宵，关心出发点全是爱，却让另一半觉得管得有点严。',
        choices: [
          { label: '帮忙调解成「一周留一天放纵餐日」的温柔约定', cost: 0, satDelta: 8, compDelta: 4, patienceDelta: 13, note: '有商有量既保健康又不失生活乐趣，两人笑作一团！' },
          { label: '劝另一半别嫌唠叨，健康管得严都是福气', cost: 0, satDelta: 4, compDelta: 2, patienceDelta: 6, note: '气消了大半，乖乖喝下了保温杯里的枸杞水。' }
        ]
      }
    }
  ],

  // 写实生活属性词库（影响双向匹配、日常吐槽与婚后摩擦）
  LIFE_ATTR_POOLS: {
    housing: ['县城全款房', '按揭商品房', '父母同住自建房', '镇上老屋', '租房过渡'],
    car: ['有代步轿车', '有电动车通勤', '面包车/货车营运', '暂无车'],
    family: ['独生子女', '家有一妹', '家有一弟', '父母开明健在', '单亲靠母亲拉扯', '大家庭兄弟多'],
    habit: ['不抽烟不喝酒', '偶尔应酬', '熬夜倒班', '早睡晨练', '爱做饭收拾', '轻微烟瘾', '喜欢养猫狗'],
    savings: ['攒有首付', '略有存款', '无债月光', '背有房贷', '手里紧巴']
  },

  // 隐藏身份反转事件（喝茶深聊 / 约会 / 回访触发）
  HIDDEN_IDENTITY_EVENTS: [
    {
      id: 'id_demolition_landlord',
      badge: '低调拆迁房东',
      title: '隐藏身份揭晓：老街拆迁房幕后房东',
      desc: '平时衣着朴素、点菜都看特价区的TA，深聊之下才不好意思地说出实情——家里老街旧改分了三套沿街门面房，只是怕遇到图钱的人一直没往外说。',
      choices: [
        { label: '替TA严守家底秘密，专挑真心踏实的良缘匹配', trustDelta: 12, discreetDelta: 3, wealthBoost: 1, charmTag: '低调房东', note: 'TA松了一大口气，对你信任倍增，家境底气档次提升！' },
        { label: '建议适当透点底气，能筛出更匹配的生活圈', trustDelta: 6, prestigeDelta: 2, wealthBoost: 1, charmTag: '低调房东', note: '实打实的家底让牵线底气足了不少。' }
      ]
    },
    {
      id: 'id_past_business_debt',
      badge: '坦诚还债人',
      title: '隐藏身份揭晓：早年创业留下的小额负债',
      desc: '喝到第三杯茶，TA低声坦白早年和亲戚合伙开小作坊赔过一笔钱，如今踏实打工已经还掉七成，纠结相亲时要不要先如实相告。',
      choices: [
        { label: '鼓励坦诚交代并展示还款记录，真心人看重的是担当', trustDelta: 14, conscienceDelta: 3, patienceDelta: 10, note: '卸下心头大石的TA眼眶泛红，直说遇到靠谱红娘太难得！' },
        { label: '帮TA整理收支计划，先稳步清债再谈高攀对象', trustDelta: 8, reliableDelta: 2, note: '务实的建议让TA踏实了不少，对红娘格外服气。' }
      ]
    },
    {
      id: 'id_provincial_expert',
      badge: '省城归乡大拿',
      title: '隐藏身份揭晓：省城三甲/大厂退隐骨干',
      desc: '原以为只是县城普通上班族，聊起旧事才发现TA曾在省城顶尖医院/科技大厂独当一面，为了陪伴父母慢生活才低调返乡定居。',
      choices: [
        { label: '尊重TA的低调节奏，精准匹配谈吐契合的知音', trustDelta: 11, prestigeDelta: 3, charmTag: '深藏不露', note: '这份眼界与涵养令红线事务所的档次也跟着水涨船高！' },
        { label: '请TA偶尔在联谊沙龙分享见闻，顺势扩大良缘圈', trustDelta: 7, prestigeDelta: 4, charmTag: '深藏不露', note: '街坊听闻事务所卧虎藏龙，口碑排面大涨！' }
      ]
    },
    {
      id: 'id_quiet_philanthropist',
      badge: '匿名行善人',
      title: '隐藏身份揭晓：十年匿名资助乡下小学的暖心人',
      desc: '别人以为TA平时省吃俭用是抠门，你偶然看到夹在户口本里的助学汇款单，才知TA十年来一直悄悄资助邻乡山村小学与照料病母。',
      choices: [
        { label: '悄悄把汇款单折好替TA保密，发自内心敬佩这份善良', trustDelta: 15, conscienceDelta: 4, reliableDelta: 2, charmTag: '心怀大爱', note: '遇到懂自己的人，TA对红娘敞开了全部心扉！' },
        { label: '在合适的时候向有缘人轻描淡写提一句TA的仁厚人品', trustDelta: 10, conscienceDelta: 3, charmTag: '心怀大爱', note: '真正的好人品成了最动人的加分项！' }
      ]
    },
    {
      id: 'id_ex_is_cousin',
      badge: '县城熟人圈',
      title: '隐藏身份揭晓：前任竟是本店熟客的表亲',
      desc: '聊起老家村口和中学往事，两人一核对竟哭笑不得——TA几年前分手的前任，正是事务所里另一位熟客的表亲，临江县果然小得抬头不见低头见！',
      choices: [
        { label: '笑着打圆场承诺绝对保密，牵线时避开尴尬亲戚圈', trustDelta: 9, discreetDelta: 3, patienceDelta: 8, note: '你的专业嘴严让TA彻底放下尴尬，安心继续寻缘。' },
        { label: '借机摸清TA上一段感情的真实雷区，精准避坑', trustDelta: 7, reliableDelta: 2, note: '摸透了前车之鉴，接下来牵线少走一大段弯路！' }
      ]
    },
    {
      id: 'id_nightlife_reformed',
      badge: '重启新生活',
      title: '隐藏身份揭晓：早年夜场旧事被老乡认出',
      desc: 'TA多年前为还家债曾在夜场打拼，如今早已上岸踏实工作，却在街角被多嘴老乡认出，急得差点想退会躲起来。',
      choices: [
        { label: '坚定替TA护住隐私并当面撑腰：「过去凭本事扛家，不丢人！」', trustDelta: 16, conscienceDelta: 4, discreetDelta: 3, patienceDelta: 14, note: '一句话暖透心底，TA擦干眼泪坚定留了下来，口碑良心双双暴涨！' },
        { label: '帮TA挑选开明包容的对象，提前做好心理铺垫', trustDelta: 10, reliableDelta: 2, conscienceDelta: 2, note: '稳妥周到的安排让TA重新燃起了对新生活的信心。' }
      ]
    }
  ],

  // 全成就图鉴（用于红娘生涯数据总览与进度条）
  ACHIEVEMENT_CATALOG: [
    { id: 'first_deal', title: '开张第一挂鞭炮', desc: '促成开业以来的第一桩姻缘' },
    { id: 'grand_roster', title: '桃李满巷档案册', desc: '在库单身会员人数达到 10 位以上' },
    { id: 'peacemaker', title: '一碗糖水暖人心', desc: '用桂花糖水耐心安抚会员情绪' },
    { id: 'commission_pro', title: '金牌急单王', desc: '累计完成 2 笔县城急单委托' },
    { id: 'decor_mogul', title: '雅致掌柜', desc: '购置 2 项以上门面软装升级' },
    { id: 'decor_master', title: '十里红妆掌柜', desc: '累计购置 6 项以上门面软装' },
    { id: 'silver_love', title: '桑榆晚晴第一对', desc: '成功促成一对银发长者搭伴安度晚年' },
    { id: 'rainbow_thread', title: '彩线良缘', desc: '以善意与保密促成一对同性伴侣' },
    { id: 'new_leaf', title: '帮人重启新生活', desc: '为罕见职业会员牵线转行开启新篇' },
    { id: 'warm_melon', title: '把强扭的瓜捂甜了', desc: '将勉强成婚的夫妻捂热为真感情' },
    { id: 'gold_revisit', title: '金牌回访顾问', desc: '累计完成 3 次婚后多维回访' },
    { id: 'both_boy_girl', title: '儿女双全', desc: '见证促成的夫妻喜获一儿一女' },
    { id: 'big_family', title: '人丁兴旺', desc: '见证促成的夫妻育有 3 个及以上宝宝' },
    { id: 'dream_team', title: '红线梦之队', desc: '同时聘用 4 位及以上专业助手' },
    { id: 'fair_refund', title: '体面退费良商', desc: '累计完成 2 次及以上全额体面退费' },
    { id: 'county_knowitall', title: '百事通掌柜', desc: '累计摸清 6 位及以上会员的深层秘密或熟人档案' },
    { id: 'hall_of_fame', title: '县城红娘名人堂', desc: '累计促成 10 对佳偶或县城总口碑达到 420' },
    { id: 'truth_keeper', title: '真相守门人', desc: '累计见证并妥善处理 2 起及以上会员隐藏身份反转事件' },
    { id: 'crisis_defuser', title: '危机拆弹手', desc: '累计成功调解或化解 2 起及以上婚外情/出轨流言风波' },
    { id: 'golden_escort', title: '金婚护航师', desc: '通过默契沙龙与回访，将低契合婚姻提升至 75 分以上或累计化解 3 次婚后危机' },
    { id: 'match_bridge_rainbow', title: '彩虹红娘', desc: '以尊重与专业促成同性伴侣喜结良缘' }
  ]
};
