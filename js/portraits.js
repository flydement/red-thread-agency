'use strict';

/* ==========================================================================
   《红线事务所》写实国风人物立绘合成与换装引擎 V2 (portraits.js)
   - 使用统一画风的半写实角色图集与独立 NPC 肖像
   - 自动边缘漫水抠像（完整保留白衬衫/小香风外套等衣物内部亮部，仅剔除纯白外背景）
   - 像素级 HSL 服装换色（100% 保留粗花呢/针织/西装/风衣真实布料纹理、纽扣与光影褶皱）
   - 自动轮廓锚点识别：精准叠加写实细金丝眼镜、珍珠/玉兰发簪、耳坠、金链/玉坠与工牌挂绳
   - 6 种写实情绪氛围光影（平静 / 心动暖霞 / 犹豫微汗 / 嫌弃冷影 / 勉强成婚 / 离婚沧桑）
   ========================================================================== */

(function () {
  const summer = window.PORTRAIT_SUMMER || {};
  const legacy = window.PORTRAIT_ATLAS || {};
  const residents = window.PORTRAIT_NPC || {};
  const accessoryFit = window.PORTRAIT_FIT || {};
  const residentFaces = Object.fromEntries(Object.values(residents).map(entry=>[entry.template,entry]));
  const fallback = { f:'assets/portraits/unified/redraw64-fallback-f.webp',m:'assets/portraits/unified/redraw64-fallback-m.webp' };
  const portraitExtra = {...summer,...residentFaces};
  const ATLAS = {...legacy,...Object.fromEntries(Object.entries(portraitExtra).map(([id,entry])=>[id,entry.tile]))};
  const TEMPLATE_FILES = Object.fromEntries(Object.keys(ATLAS).map(id=>[id,fallback[id[0]]]));
  const ATLAS_ROOT = 'assets/portraits/unified/';
  const STYLE_CHOICES = [
    ['auto','按人物气质'], ['sweet','甜美可爱'], ['playful','俏皮灵动'], ['elegant','温婉优雅'],
    ['glam','明艳迷人'], ['retro','复古文艺'], ['smart','清爽利落'],
    ['sultry','妖艳'], ['allure','性感']
  ];
  const OUTFIT_CHOICES = [
    ['original','沿用原风格'], ['summer','清凉夏装'], ['daily','日常便装'], ['formal','华丽宴会装']
  ];
  const GARMENT_CHOICES = [
    ['original','保留原装款式'], ['tshirt','短袖圆领衫'], ['polo','翻领短袖 Polo'], ['camisole','清爽吊带背心'],
    ['tank','运动无袖背心'], ['chiffon','雪纺短袖衫'], ['hoodie','休闲连帽卫衣'], ['skirt','衬衣百褶裙'],
    ['suit','翻领西装'], ['hanfu','交领汉服'], ['qipao','盘扣旗袍'], ['western','复古洋装'],
    ['knit','学院针织衫'], ['trench','双排扣风衣']
  ];
  const COLOR_CHOICES = [
    ['auto','跟随原装'], ['navy','藏蓝'], ['vermilion','朱砂红'], ['jade','松石绿'], ['ivory','米白'],
    ['lilac','烟紫'], ['sand','茶棕'], ['rose','藕粉']
  ];
  const HAIR_CHOICES = [
    ['none','原本妆发'], ['side_fringe','侧分短刘海'], ['gathered_bun','侧挽发髻'], ['tied_pony','低扎马尾'],
    ['silk_band','缎面发带 · 淡胭脂'], ['jade_pin','翡翠发簪 · 暖调妆'], ['pearl_comb','珍珠发梳 · 清透妆']
  ];
  // Individual tailoring keeps the source portrait's lighting, head geometry and silhouette.
  const GARMENT_SWATCHES = {
    summer:[200,.25,.08], daily:[132,.19,-.045], formal:[338,.41,-.19],
    tshirt:[196,.32,.07], polo:[204,.34,-.02], camisole:[345,.36,.08], tank:[188,.28,.05],
    chiffon:[26,.34,.11], hoodie:[222,.24,-.06], skirt:[349,.29,-.025], suit:[224,.25,-.23],
    hanfu:[166,.30,.04], qipao:[355,.46,-.12], western:[276,.28,-.04], knit:[32,.29,.04], trench:[35,.33,.05]
  };
  const COLOR_SWATCHES = {
    navy:[216,.29,-.12,'#536988'],vermilion:[3,.55,-.01,'#b35f56'],jade:[162,.32,-.02,'#5e8c79'],
    ivory:[39,.21,.15,'#e9dcc0'],lilac:[277,.25,.02,'#9b80a7'],sand:[31,.34,-.04,'#a57e60'],
    rose:[350,.40,.06,'#c38b9b']
  };
  const ACCESSORIES = [
    ['auto','跟随气质'], ['none','不额外佩戴'], ['ribbon_bow','丝带蝴蝶结'], ['hairpin_flower','花朵发夹'],
    ['earring_pearl','珍珠耳环'], ['jade_pendant','翡翠挂坠'], ['silk_scarf','丝巾'],
    ['glasses_gold','金边眼镜'], ['wool_scarf','针织围巾'], ['camellia_brooch','山茶花胸针'],
    ['star_pin','星星发卡'], ['pocket_square','缎面口袋巾']
  ];
  const STYLE_LOOK = {
    sweet:   { acc: 'ribbon_bow', swatch: [343, .26, .04], tint: '#e4a3a9' },
    playful: { acc: 'star_pin', swatch: [191, .29, .02], tint: '#8cb9bb' },
    elegant: { acc: 'earring_pearl', swatch: [96, .16, .04], tint: '#b5c3a4' },
    glam:    { acc: 'camellia_brooch', swatch: [337, .34, -.08], tint: '#9e526b' },
    retro:   { acc: 'jade_pendant', swatch: [35, .34, .01], tint: '#c29d69' },
    smart:   { acc: 'pocket_square', swatch: [212, .23, -.03], tint: '#728cac' },
    sultry:  { acc: 'camellia_brooch', swatch: [326, .56, -.16], tint:'#875071', cheek:[181,81,118,.22] },
    allure:  { acc: 'earring_pearl', swatch: [4, .44, -.12], tint:'#a65751', cheek:[190,91,87,.20] }
  };

  function getStylingChoices(char) {
    return {
      style: STYLE_CHOICES.filter(([id]) => Number(char.age) >= 18 || !['glam','sultry','allure'].includes(id)),
      outfit: OUTFIT_CHOICES,
      accessory: ACCESSORIES,
      garment: GARMENT_CHOICES,
      hair: HAIR_CHOICES,
      color: COLOR_CHOICES
    };
  }

  function normalizeStyling(char, raw = char.portraitStyling) {
    const options = getStylingChoices(char);
    return Object.fromEntries(Object.keys(options).map(key => {
      const value = raw && raw[key];
      return [key, options[key].some(([id]) => id === value) ? value : options[key][0][0]];
    }));
  }

  function getWardrobeRendering(char, look, override) {
    const styling = normalizeStyling(char, override);
    const persona = { pure:'sweet', sweet:'sweet', sunny:'playful', edgy:'playful', refined:'elegant',
      glam:'glam', luxe:'glam', artsy:'retro', bookish:'retro', cool:'smart', tough:'smart' }[char.styleTag];
    const auto = persona === 'glam' && !(Number(char.age) >= 18) ? 'smart' : persona;
    const style = STYLE_LOOK[styling.style === 'auto' ? auto : styling.style];
    const preferredAccessory = style && style.acc;
    const keepsUniform = styling.style === 'auto' && ['stethoscope','apron_cloth'].includes(look.acc);
    const acc = styling.accessory !== 'auto' ? styling.accessory
      : (keepsUniform ? look.acc : (preferredAccessory || look.acc || 'none'));
    return { styling, style, acc };
  }

  function minorTemplate(char, key) {
    if (!(Number(char.age) < 18)) return key;
    return String(char.gender || '').toUpperCase() === 'F'
      ? (['f_teen_fresh','f_campus_bright'].includes(key) ? key : 'f_teen_fresh')
      : 'm_teen_campus';
  }

  // 同名母版兼容旧档；国际照片均为虚构成年人物，不引用真人图库。
  const INTL_PHOTOS = {
    f_intl_white_chris: ["west", 27, "#b38b62", "#efd2bf", "#c2a686", "long"],
    f_intl_white_sec: ["west", 31, "#37251f", "#e8bda3", "#733644", "long"],
    f_intl_wf_blonde_chic: ["west", 26, "#b89162", "#f0cbbb", "#654256", "long"],
    f_intl_wf_brunette_office: ["west", 35, "#382820", "#e9bb9f", "#66715b", "long"],
    f_intl_wf_redhead_artsy: ["west", 30, "#9b4c2c", "#f0c2aa", "#415f5c", "long"],
    f_intl_wf_silver_bob: ["west", 47, "#50423a", "#d8a78a", "#45454c", "long"],
    f_intl_wf_chestnut: ["west", 29, "#663922", "#ebbea5", "#415b70", "long"],
    m_intl_white_chris: ["west", 30, "#493226", "#e2b89b", "#6b8c9e", ""],
    m_intl_white_muslim: ["west", 33, "#2c241e", "#c69b7b", "#616451", ""],
    m_intl_wm_blonde_sporty: ["west", 28, "#a1835e", "#e6b99a", "#505458", ""],
    m_intl_wm_brunette_suit: ["west", 36, "#342922", "#d8a888", "#3e5066", ""],
    m_intl_wm_senior_warm: ["west", 57, "#ada7a0", "#ddb498", "#715745", ""],
    f_intl_black_muslim: ["africa", 29, "#2f405a", "#936448", "#7e7363", "scarf"],
    f_intl_black_sec: ["africa", 25, "#25211c", "#855137", "#98533a", ""],
    f_intl_black_twists: ["africa", 36, "#31251f", "#986244", "#576247", "long"],
    f_intl_black_ochre: ["africa", 41, "#9b6c32", "#815139", "#5e6449", "scarf"],
    m_intl_black_chris: ["africa", 32, "#2c2420", "#845136", "#566f7e", ""],
    m_intl_black_muslim: ["africa", 28, "#2d251e", "#966246", "#935642", ""],
    f_intl_jp_haruka: ["jp", 26, "#342924", "#e3b89d", "#607885", "long"],
    f_intl_jp_misaki: ["jp", 35, "#382a23", "#e6bca4", "#c9b895", "long"],
    f_intl_jp_kaori: ["jp", 43, "#34302a", "#d9ae94", "#446353", ""],
    f_intl_kr_jimin: ["kr", 27, "#302521", "#e8bda7", "#a7797f", "long"],
    f_intl_kr_soyeon: ["kr", 33, "#352923", "#e7bca2", "#52505a", "bun"],
    f_intl_kr_eunhee: ["kr", 44, "#3a2c26", "#d9ad93", "#3f4e6b", "long"],
    f_intl_sea_nora: ["sea", 28, "#684457", "#b78763", "#bdb097", "scarf"],
    f_intl_sea_thuha: ["sea", 34, "#3c2c24", "#c99875", "#9a795c", "long"],
    f_intl_sea_nida: ["sea", 41, "#3b2d26", "#b88864", "#486969", "long"],
    m_intl_jp_kenta: ["jp", 30, "#3c312b", "#d1a589", "#536e81", ""],
    m_intl_kr_minjun: ["kr", 29, "#302622", "#d7a98b", "#485e52", ""],
    m_intl_sea_arun: ["sea", 31, "#322720", "#b78964", "#a27455", ""],
  };
  for (const [id,entry] of Object.entries(summer)) {
    if (entry.region) INTL_PHOTOS[id] = [entry.region,entry.age,entry.hairColor,entry.skin,entry.top,entry.hair];
  }
  // 部分母版自带原生眼镜，避免重复叠加镜框
  const NATIVE_GLASSES_TEMPLATES = new Set(['m_bookish_civil', 'm_artist_glasses', 'm_teen_campus', 'm_senior_scholar', 'm_elder_sixty', 'm_intl_wm_senior_warm', 'f_intl_jp_kaori', ...Object.keys(portraitExtra).filter(id=>portraitExtra[id].glasses)]);

  // 29套写实母版精确眼部锚点标定（基于 360x480 规范画布，彻底解决眼镜上下/左右偏移与比例失调）
  const TEMPLATE_EYE_CALIBRATION = {
    f_intl_white_chris: { cx: 180, eyeY: 217, eyeSpan: 90 },
    f_intl_white_sec: { cx: 192, eyeY: 211, eyeSpan: 90 },
    f_intl_wf_blonde_chic: { cx: 176, eyeY: 218, eyeSpan: 98 },
    f_intl_wf_brunette_office: { cx: 192, eyeY: 218, eyeSpan: 90 },
    f_intl_wf_redhead_artsy: { cx: 176, eyeY: 218, eyeSpan: 94 },
    f_intl_wf_silver_bob: { cx: 176, eyeY: 229, eyeSpan: 86 },
    f_intl_wf_chestnut: { cx: 184, eyeY: 227, eyeSpan: 90 },
    m_intl_white_chris: { cx: 176, eyeY: 222, eyeSpan: 90 },
    m_intl_white_muslim: { cx: 172, eyeY: 229, eyeSpan: 90 },
    m_intl_wm_blonde_sporty: { cx: 188, eyeY: 226, eyeSpan: 90 },
    m_intl_wm_brunette_suit: { cx: 176, eyeY: 219, eyeSpan: 90 },
    m_intl_wm_senior_warm: { cx: 180, eyeY: 237, eyeSpan: 94 },
    f_intl_black_muslim: { cx: 184, eyeY: 179, eyeSpan: 76 },
    f_intl_black_sec: { cx: 180, eyeY: 189, eyeSpan: 79 },
    f_intl_black_twists: { cx: 184, eyeY: 179, eyeSpan: 79 },
    f_intl_black_ochre: { cx: 187, eyeY: 169, eyeSpan: 83 },
    m_intl_black_chris: { cx: 187, eyeY: 180, eyeSpan: 83 },
    m_intl_black_muslim: { cx: 180, eyeY: 174, eyeSpan: 83 },
    f_intl_jp_haruka: { cx: 180, eyeY: 206, eyeSpan: 82 },
    f_intl_jp_misaki: { cx: 180, eyeY: 213, eyeSpan: 90 },
    f_intl_jp_kaori: { cx: 184, eyeY: 206, eyeSpan: 90 },
    f_intl_kr_jimin: { cx: 184, eyeY: 223, eyeSpan: 90 },
    f_intl_kr_soyeon: { cx: 192, eyeY: 218, eyeSpan: 86 },
    f_intl_kr_eunhee: { cx: 180, eyeY: 207, eyeSpan: 90 },
    f_intl_sea_nora: { cx: 180, eyeY: 216, eyeSpan: 90 },
    f_intl_sea_thuha: { cx: 184, eyeY: 218, eyeSpan: 90 },
    f_intl_sea_nida: { cx: 176, eyeY: 218, eyeSpan: 94 },
    m_intl_jp_kenta: { cx: 184, eyeY: 231, eyeSpan: 90 },
    m_intl_kr_minjun: { cx: 184, eyeY: 223, eyeSpan: 98 },
    m_intl_sea_arun: { cx: 180, eyeY: 231, eyeSpan: 94 },
    f_artist_gentle:   { cx: 180, eyeY: 158, eyeSpan: 52 },
    f_auntie_market:   { cx: 176, eyeY: 141, eyeSpan: 48 },
    f_career_thirty:   { cx: 184, eyeY: 145, eyeSpan: 52 },
    f_cool_teacher:    { cx: 175, eyeY: 145, eyeSpan: 52 },
    f_elder_sixty:     { cx: 186, eyeY: 115, eyeSpan: 40 },
    f_gentle_nurse:    { cx: 179, eyeY: 158, eyeSpan: 52 },
    f_mature_forty:    { cx: 182, eyeY: 141, eyeSpan: 50 },
    f_night_allure:    { cx: 171, eyeY: 135, eyeSpan: 48 },
    f_night_glam:      { cx: 173, eyeY: 135, eyeSpan: 48 },
    f_plain_honest:    { cx: 179, eyeY: 149, eyeSpan: 50 },
    f_refined_snob:    { cx: 171, eyeY: 135, eyeSpan: 48 },
    f_senior_warm:     { cx: 172, eyeY: 115, eyeSpan: 38 },
    f_sport_youth:     { cx: 180, eyeY: 149, eyeSpan: 50 },
    f_summer_breeze:   { cx: 177, eyeY: 160, eyeSpan: 54 },
    f_summer_chic:     { cx: 171, eyeY: 135, eyeSpan: 48 },

    f_sweet_baker:     { cx: 177, eyeY: 160, eyeSpan: 54 },
    f_teen_fresh:      { cx: 182, eyeY: 160, eyeSpan: 54 },
    f_retro_qipao:     { cx: 181, eyeY: 158, eyeSpan: 52 },
    f_campus_bright:   { cx: 180, eyeY: 149, eyeSpan: 50 },
    m_artist_glasses:  { cx: 169, eyeY: 113, eyeSpan: 46 },
    m_bookish_civil:   { cx: 169, eyeY: 113, eyeSpan: 46 },
    m_charm_sales:     { cx: 179, eyeY: 138, eyeSpan: 48 },
    m_handsome_casual: { cx: 179, eyeY: 138, eyeSpan: 48 },
    m_handsome_charm:  { cx: 179, eyeY: 132, eyeSpan: 44 },
    m_sporty_handsome: { cx: 179, eyeY: 132, eyeSpan: 44 },
    m_chubby_merchant: { cx: 179, eyeY: 133, eyeSpan: 50 },
    m_elder_sixty:     { cx: 173, eyeY: 117, eyeSpan: 48 },
    m_honest_tech:     { cx: 179, eyeY: 141, eyeSpan: 44 },
    m_mature_forty:    { cx: 180, eyeY: 160, eyeSpan: 44 },
    m_rugged_worker:   { cx: 180, eyeY: 141, eyeSpan: 44 },
    m_senior_scholar:  { cx: 186, eyeY: 117, eyeSpan: 48 },
    m_sport_coach:     { cx: 179, eyeY: 132, eyeSpan: 44 },
    m_steady_thirty:   { cx: 180, eyeY: 132, eyeSpan: 44 },
    m_sunny_founder:   { cx: 179, eyeY: 132, eyeSpan: 44 },
    m_teen_campus:     { cx: 190, eyeY: 113, eyeSpan: 46 },
    m_tough_boss:      { cx: 179, eyeY: 160, eyeSpan: 44 },
    m_doctor_clean:    { cx: 181, eyeY: 138, eyeSpan: 48 },
    m_retro_artisan:   { cx: 181, eyeY: 141, eyeSpan: 44 }
  };

  // 8 套写实县城服饰变色调色盘（保留布料明暗褶皱，仅平滑迁移色相与饱和度）
  const WARDROBE_PALETTES = [
    null, // 0: 保持母版原色
    { name: '绛红喜庆', h: 354, s: 0.48, lShift: -0.06, spriteHex: '#9e2a33' },
    { name: '竹青松绿', h: 162, s: 0.34, lShift: -0.05, spriteHex: '#2d6357' },
    { name: '靛蓝沉稳', h: 215, s: 0.38, lShift: -0.06, spriteHex: '#334e6e' },
    { name: '暖驼雅致', h: 32,  s: 0.34, lShift: -0.02, spriteHex: '#b5926b' },
    { name: '烟紫豆沙', h: 328, s: 0.26, lShift: -0.03, spriteHex: '#8c5b6e' },
    { name: '玄墨干练', h: 220, s: 0.12, lShift: -0.14, spriteHex: '#323740' },
    { name: '秋香橄榄', h: 82,  s: 0.24, lShift: -0.05, spriteHex: '#5b6649' },
    { name: '月白雅青', h: 192, s: 0.24, lShift: 0.04,  spriteHex: '#6c929c' },
    { name: '栗棕暖秋', h: 24,  s: 0.36, lShift: -0.08, spriteHex: '#7d5034' },
    { name: '海棠玫粉', h: 344, s: 0.38, lShift: 0.02,  spriteHex: '#c96f82' },
    { name: '雾霾蓝灰', h: 206, s: 0.22, lShift: 0.03,  spriteHex: '#6a8299' },
    { name: '茶褐琥珀', h: 30,  s: 0.42, lShift: -0.07, spriteHex: '#8d5b2e' },
    { name: '浅杏米白', h: 38,  s: 0.22, lShift: 0.08,  spriteHex: '#d4c3a3' }
  ];

  const CW = 360;
  const CH = 480;

  const processedTemplates = {}; // key -> { width, height, rgba, bgMask, anchors }
  const compositeCache = new Map();
  const avatarImages = new Map();
  let isPreloaded = false;

  function hashSeed(str) {
    let h = 2166136261;
    const s = String(str || 'seed');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h *= 60;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;
    if (h < 60) { r1 = c; g1 = x; }
    else if (h < 120) { r1 = x; g1 = c; }
    else if (h < 180) { g1 = c; b1 = x; }
    else if (h < 240) { g1 = x; b1 = c; }
    else if (h < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }
    return [
      Math.round(Math.max(0, Math.min(255, (r1 + m) * 255))),
      Math.round(Math.max(0, Math.min(255, (g1 + m) * 255))),
      Math.round(Math.max(0, Math.min(255, (b1 + m) * 255)))
    ];
  }

  // 判断像素是否为自然人脸/手部肌肤，换衣变色时严格保护皮肤与发丝
  function isSkinPixel(r, g, b) {
    return (
      r > 125 && g > 82 && b > 60 &&
      r > g && g >= b - 8 &&
      (r - g) >= 11 && (r - g) <= 72 &&
      (r - b) >= 22 && (r - b) <= 125
    );
  }

  // 对加载后的母版执行一次性边缘漫水抠像 + 人体五官/发际/领口坐标自动测算
  function analyzeAndKeyTemplate(img, key, tile = null) {
    const can = document.createElement('canvas');
    can.width = CW;
    can.height = CH;
    const ctx = can.getContext('2d', { willReadFrequently: true });
    if (tile) ctx.drawImage(img, tile[1] * CW, tile[2] * CH, CW, CH, 0, 0, CW, CH);
    else ctx.drawImage(img, 0, 0, CW, CH);
    const imgData = ctx.getImageData(0, 0, CW, CH);
    const data = imgData.data;
    const total = CW * CH;

    // 1. 从上、左、右三边进行 BFS 漫水填充识别纯白外背景
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qHead = 0, qTail = 0;

    const isNearWhite = (idx) => {
      const p = idx * 4;
      return data[p] >= 234 && data[p + 1] >= 234 && data[p + 2] >= 232;
    };

    for (let x = 0; x < CW; x++) {
      if (isNearWhite(x)) { bgMask[x] = 1; queue[qTail++] = x; }
    }
    for (let y = 1; y < CH - 20; y++) {
      const left = y * CW;
      const right = y * CW + (CW - 1);
      if (!bgMask[left] && isNearWhite(left)) { bgMask[left] = 1; queue[qTail++] = left; }
      if (!bgMask[right] && isNearWhite(right)) { bgMask[right] = 1; queue[qTail++] = right; }
    }

    while (qHead < qTail) {
      const cur = queue[qHead++];
      const cx = cur % CW;
      const cy = (cur / CW) | 0;
      const neighbors = [];
      if (cx > 0) neighbors.push(cur - 1);
      if (cx < CW - 1) neighbors.push(cur + 1);
      if (cy > 0) neighbors.push(cur - CW);
      if (cy < CH - 1) neighbors.push(cur + CW);

      for (let i = 0; i < neighbors.length; i++) {
        const nb = neighbors[i];
        if (!bgMask[nb] && isNearWhite(nb)) {
          bgMask[nb] = 1;
          queue[qTail++] = nb;
        }
      }
    }

    // 2. 边缘柔化羽化 + 测量头顶、面部中心、太阳穴发际与衣领坐标
    let headTopY = 50;
    let foundTop = false;
    let skinSumX = 0, skinSumY = 0, skinCount = 0;

    for (let y = 0; y < CH; y++) {
      for (let x = 0; x < CW; x++) {
        const idx = y * CW + x;
        const p = idx * 4;
        if (bgMask[idx]) {
          data[p + 3] = 0;
          continue;
        }
        if (!foundTop && y > 12) {
          headTopY = y;
          foundTop = true;
        }
        // 若紧邻背景像素，做自然抗锯齿半透明过渡并消除白边
        const touchesBg =
          (x > 0 && bgMask[idx - 1]) ||
          (x < CW - 1 && bgMask[idx + 1]) ||
          (y > 0 && bgMask[idx - CW]) ||
          (y < CH - 1 && bgMask[idx + CW]);
        if (touchesBg) {
          const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
          data[p + 3] = lum > 225 ? 95 : 190;
        }

        // 采样上半幅人脸皮肤重心
        if (y > headTopY + 25 && y < CH * 0.46 && x > CW * 0.25 && x < CW * 0.75) {
          if (isSkinPixel(data[p], data[p + 1], data[p + 2])) {
            skinSumX += x;
            skinSumY += y;
            skinCount++;
          }
        }
      }
    }

    const cal = tile ? {cx:180, eyeY:151, eyeSpan:62} : TEMPLATE_EYE_CALIBRATION[key];
    const faceCX = cal ? cal.cx : (skinCount > 80 ? Math.round(skinSumX / skinCount) : Math.round(CW * 0.5));
    const faceCY = tile ? cal.eyeY + 19 : skinCount > 80 ? Math.round(skinSumY / skinCount) : Math.round(CH * 0.29);
    const eyeY = cal ? cal.eyeY : Math.round(headTopY + (faceCY - headTopY) * 0.86);
    const eyeSpan = cal ? cal.eyeSpan : 48;
    const earY = eyeY + 14;

    // 测量发际左右边界与耳垂位置
    let hairLeftX = faceCX - 54, hairRightX = faceCX + 54;
    const scanY = Math.max(20, Math.min(CH - 20, eyeY - 16));
    for (let x = 10; x < faceCX; x++) {
      if (!bgMask[scanY * CW + x]) { hairLeftX = x; break; }
    }
    for (let x = CW - 10; x > faceCX; x--) {
      if (!bgMask[scanY * CW + x]) { hairRightX = x; break; }
    }

    const collarY = Math.round(faceCY + (CH - faceCY) * 0.28);

    return {
      width: CW,
      height: CH,
      rgba: data,
      bgMask,
      anchors: { headTopY, faceCX, faceCY, eyeY, eyeSpan, earY, hairLeftX, hairRightX, collarY, fit:accessoryFit[key] }
    };
  }

  function pickOccupationTemplate(char, isF, seed) {
    const job = String((char && char.job) || '');
    const age = (char && char.age) || 27;
    if (!job) return null;
    if (isF) {
      if (job === '失足妇女') return (seed % 3 === 0) ? 'f_night_glam' : 'f_night_allure';
      if (job === '无业游民') return 'f_plain_honest';
      if (/医生|医师|护士|药师/.test(job)) return 'f_gentle_nurse';
      if (/老师|教师|教授|公务员|科员|律师|会计/.test(job)) return 'f_cool_teacher';
      if (/非遗|手艺|旗袍|茶艺|古风/.test(job)) return 'f_retro_qipao';
      if (/烘焙|甜品|花店|咖啡|奶茶/.test(job)) return 'f_sweet_baker';
      if (/画|艺术|设计|摄影|音乐|图书/.test(job)) return 'f_artist_gentle';
      if (/教练|健身|体育|运动/.test(job)) return 'f_sport_youth';
      if (/学生/.test(job)) return 'f_campus_bright';
      if (/经理|主管|高管|老板|创业|白领/.test(job)) return 'f_career_thirty';
      return null;
    } else {
      if (/医生|医师|药师|护士/.test(job)) return 'm_doctor_clean';
      if (/非遗|手艺|木匠|陶艺|茶艺|古玩/.test(job)) return 'm_retro_artisan';
      if (/公务员|科员|教师|老师|教授|图书|会计|律师/.test(job)) return 'm_bookish_civil';
      if (/教练|健身|体育|运动/.test(job)) return 'm_sport_coach';
      if (/画|艺术|设计|摄影|音乐|驻唱/.test(job)) return 'm_artist_glasses';
      if (/学生/.test(job)) return 'm_teen_campus';
      if (/老板|创业|高管|经理|主管|少东家/.test(job)) return age >= 38 ? 'm_tough_boss' : 'm_sunny_founder';
      if (/销售|中介|主播|DJ|调酒/.test(job)) return 'm_charm_sales';
      if (/程序员|工程师|IT|技师|维修/.test(job)) return 'm_honest_tech';
      if (/工人|外卖|快递|货车|代驾|装修|烧烤|无业游民/.test(job)) return 'm_rugged_worker';
      return null;
    }
  }

  // 角色 -> 写实母版 + 服装色盘 + 配饰映射

  function getInternationalPool(char) {
    if (!char || !char.isForeign || Number(char.age) < 18) return [];
    const reqPrefix = String(char.gender || '').toUpperCase() === 'F' ? 'f_' : 'm_';
    const group = char.ethnicityTag === '黑人' ? 'africa'
      : char.ethnicityTag === '东亚' ? (char.nationality === '日本' ? 'jp' : (char.nationality === '韩国' ? 'kr' : 'eastAsia'))
      : char.ethnicityTag === '东南亚' ? 'sea' : 'west';
    return Object.keys(INTL_PHOTOS).filter(id => {
      if (!id.startsWith(reqPrefix)) return false;
      const [region, , , , , hair] = INTL_PHOTOS[id];
      return (region === group || (group === 'eastAsia' && (region === 'jp' || region === 'kr')))
        && (hair !== 'scarf' || char.faith === '穆斯林');
    });
  }

  function pickInternationalTemplate(char, opts = {}) {
    let pool = getInternationalPool(char);
    if (!pool.length) return null;
    const pref = char.preferredTemplateId;
    if (pool.includes(pref) && (!opts.force || pref !== opts.prevTemplateId)) return pref;
    const age = Number(char.age) || 30;
    // Do not prefer young summer faces for older new people; keep saved/manual ones.
    const matchesAge = pool.filter(id => !summer[id] || Math.abs(summer[id].age-age) <= 10);
    if (matchesAge.length) pool = matchesAge;
    if (pool.length > 1) pool = pool.filter(id => id !== opts.prevTemplateId);
    const target = char.useYoungPortrait ? Math.min(age, 34) : age;
    const distance = id => Math.abs(INTL_PHOTOS[id][1] - target);
    const nearest = Math.min(...pool.map(distance));
    const nearAge = pool.filter(id => distance(id) <= nearest + 9);
    return nearAge[hashSeed(char.id || char.name) % nearAge.length];
  }

  const summerLocal = {
    F:Object.keys(summer).filter(id=>id.startsWith('f_')&&!summer[id].region),
    M:Object.keys(summer).filter(id=>id.startsWith('m_')&&!summer[id].region)
  };
  function rotateStreetPortrait(char, used, shown) {
    const first=resolveLook(char);
    // Only new, automatically illustrated adult street extras in the new art's age range.
    if (!/^char_\d+$/.test(String(char?.id)) || char.age < 18 || char.age > 38 ||
        first._manualLocked || char.preferredTemplateId) {
      shown.add(first.templateId);
      return first.templateId;
    }
    const gender=char.gender==='F'?'F':'M';
    const source=char.isForeign?getInternationalPool(char).filter(id=>summer[id]):summerLocal[gender];
    const similar=source.filter(id=>Math.abs(summer[id].age-char.age)<=8);
    const pick=(ids)=>ids.length?ids[hashSeed(char.id+'|summer')%ids.length]:null;
    const key=pick(similar.filter(id=>!shown.has(id)&&!used.has(id)))||
      pick(similar.filter(id=>!shown.has(id)))||first.templateId;
    if(key!==first.templateId)char.look={...first,templateId:key,_v2Resolved:true};
    shown.add(key);
    return key;
  }

  function resolveLook(char, opts = {}) {
    const isF = String(char.gender || '').toUpperCase() === 'F';
    const reqPrefix = isF ? 'f_' : 'm_';
    if (Number(char.age) < 18) {
      const look = char.look || {};
      const key = minorTemplate(char, look.templateId);
      if (!look._v2Resolved || look.templateId !== key) {
        char.look = { templateId: key, _v2Resolved:true, wardrobeIdx:0, flipX:false, acc:'none' };
      }
      return char.look;
    }
    const resident = residents[char.portraitRole || char.id];
    if (resident && resident.template.startsWith(reqPrefix)) {
      // Presentation-only override: no roster or save rewrite for fixed NPCs.
      return {...char.look,templateId:resident.template,_v2Resolved:true,wardrobeIdx:0,acc:'none',flipX:false};
    }
    // Update only the mismatched automatic portrait on older random saves.
    // Handwritten and manually picked faces keep their original appearance.
    if (!opts.force && isF && !char.isForeign && /^char_\d+$/.test(String(char.id)) &&
        char.age >= 50 && char.age < 60 && char.look?.templateId === 'f_senior_warm' && !char.look._manualLocked) {
      char.look = {...char.look,templateId:'f_midlife_tea'};
    }
    if (
      !opts.force &&
      char.look &&
      char.look._v2Resolved &&
      char.look.templateId &&
      TEMPLATE_FILES[char.look.templateId] &&
      char.look.templateId.startsWith(reqPrefix) &&
      (char.isForeign ? getInternationalPool(char).includes(char.look.templateId) : !INTL_PHOTOS[char.look.templateId])
    ) {
      return char.look;
    }
    const intlTpl = pickInternationalTemplate(char, opts);
    if (intlTpl && TEMPLATE_FILES[intlTpl]) {
      const baseIntl = char.look ? Object.assign({}, char.look) : {};
      baseIntl.templateId = intlTpl;
      baseIntl._v2Resolved = true;
      // 不让旧插画的默认调色覆盖照片原有的服饰与肤色。
      delete baseIntl.wardrobeIdx;
      char.look = baseIntl;
      return char.look;
    }
    const base = char.look ? Object.assign({}, char.look) : {};
    if (base.templateId && (!TEMPLATE_FILES[base.templateId] || !base.templateId.startsWith(reqPrefix) || INTL_PHOTOS[base.templateId])) {
      delete base.templateId;
    }
    const age = char.age || 27;
    const app = char.appTier || 2;
    const wealth = char.wealthTier || 2;
    const trait = char.mainTrait || 'honest';
    const style = char.styleTag || 'neighbor';
    const seed = hashSeed(char.id || char.name || 'char');

    const getLookScore = (c) => {
      if (typeof c.lookScore === 'number' && !Number.isNaN(c.lookScore)) return Math.max(0, Math.min(100, c.lookScore));
      const tierMap = { 1: 42, 2: 62, 3: 78, 4: 92 };
      let sc = tierMap[c.appTier || 2] || 62;
      if (String(c.job || '') === '明星') sc = Math.max(sc, 92);
      return sc;
    };
    const pickAttractivenessTemplate = (c, isFemale, sSeed, prevTplId) => {
      const sc = getLookScore(c);
      const poolsF = {
        low:  ['f_plain_honest', 'f_auntie_market'],
        mid:  ['f_gentle_nurse', 'f_sweet_baker', 'f_cool_teacher', 'f_sport_youth', 'f_artist_gentle', 'f_career_thirty', 'f_summer_breeze'],
        high: ['f_summer_chic', 'f_retro_qipao', 'f_night_allure', 'f_campus_bright', 'f_refined_snob', 'f_night_glam']
      };
      const poolsM = {
        low:  ['m_rugged_worker', 'm_chubby_merchant'],
        mid:  ['m_honest_tech', 'm_bookish_civil', 'm_steady_thirty', 'm_sunny_founder', 'm_retro_artisan'],
        high: ['m_handsome_charm', 'm_handsome_casual', 'm_sporty_handsome', 'm_doctor_clean', 'm_charm_sales']
      };
      const bucket = sc >= 75 ? 'high' : (sc >= 55 ? 'mid' : 'low');
      const pool = (isFemale ? poolsF[bucket] : poolsM[bucket]).filter(k => TEMPLATE_FILES[k]);
      if (!pool.length) return null;
      const filtered = (prevTplId && pool.length > 1) ? pool.filter(k => k !== prevTplId) : pool;
      return filtered[(sSeed + Math.floor(sc / 10)) % filtered.length];
    };

    // 1. 精确绑定手写角色与随机角色最契合的写实母版（属性变动刷新时优先响应颜值档位/职业/年龄段）
    if (!base.templateId && opts.force) {
      const lookSc = getLookScore(char);
      const occTpl = opts.preferOccupation !== false ? pickOccupationTemplate(char, isF, seed) : null;
      const tags = Array.isArray(char.charmTags) ? char.charmTags : [];
      const wantsYoungLook = Boolean(char.useYoungPortrait || tags.includes('保养好') || tags.includes('显年轻'));
      if (opts.preferAttractiveness || lookSc >= 75 || (typeof char.lookScore === 'number')) {
        const attrTpl = pickAttractivenessTemplate(char, isF, seed, opts.prevTemplateId || '');
        if (attrTpl && TEMPLATE_FILES[attrTpl] && attrTpl.startsWith(reqPrefix)) {
          base.templateId = attrTpl;
          base.wardrobeIdx = (seed + (lookSc >= 85 ? 4 : (lookSc >= 75 ? 2 : 1))) % (WARDROBE_PALETTES.length || 6);
          base.lookTier = lookSc >= 85 ? 'radiant' : (lookSc >= 75 ? 'high' : (lookSc >= 55 ? 'mid' : 'low'));
        }
      }
      if (!base.templateId && occTpl && TEMPLATE_FILES[occTpl] && occTpl.startsWith(reqPrefix)) {
        base.templateId = occTpl;
      } else if (!base.templateId && isF && age >= 40 && wantsYoungLook) {
        base.templateId = ['f_summer_breeze', 'f_summer_chic', 'f_refined_snob', 'f_night_glam', 'f_cool_teacher', 'f_career_thirty', 'f_gentle_nurse', 'f_artist_gentle'][seed % 8];
      }
    }
    if (!base.templateId) {
      if (!opts.force) {
      if (char.id === 'c_linxiaowei') base.templateId = 'f_refined_snob';
      else if (char.id === 'c_suqing') base.templateId = 'f_gentle_nurse';
      else if (char.id === 'c_xumanli') base.templateId = 'f_cool_teacher';
      else if (char.id === 'c_tangtang') base.templateId = (seed % 2 === 0) ? 'f_summer_breeze' : 'f_sweet_baker';
      else if (char.id === 'c_hexiuying') base.templateId = 'f_senior_warm';
      else if (char.id === 'npc_chen') base.templateId = 'f_auntie_market';
      else if (char.id === 'npc_wang') { base.templateId = 'f_auntie_market'; base.wardrobeIdx = 1; }
      else if (char.id === 'npc_xiaomei') { base.templateId = 'f_sweet_baker'; base.wardrobeIdx = 2; }
      else if (char.id === 'c_zhoujianjun') base.templateId = 'm_honest_tech';
      else if (char.id === 'c_zhaodayong') base.templateId = 'm_tough_boss';
      else if (char.id === 'c_wukai') base.templateId = 'm_charm_sales';
      else if (char.id === 'c_chenjiabao') base.templateId = 'm_bookish_civil';
      else if (char.id === 'c_luoyuan') base.templateId = 'm_sunny_founder';
      else if (char.id === 'c_liufugui' || char.id === 'c_qianf贵' || char.name === '刘富贵') base.templateId = 'm_chubby_merchant';
      else if (char.id === 'c_shenwenqing') base.templateId = 'f_career_thirty';
      else if (char.id === 'c_dengyaxin') base.templateId = 'f_refined_snob';
      else if (char.id === 'c_songmeifang') base.templateId = 'f_mature_forty';
      else if (char.id === 'c_linzhe') base.templateId = 'm_bookish_civil';
      else if (char.id === 'c_huanghai') base.templateId = 'm_mature_forty';
      else if (char.id === 'c_chenming') base.templateId = 'm_steady_thirty';
      else if (char.id === 'c_zhoumiao') base.templateId = 'f_sport_youth';
      else if (char.id === 'c_xuhang') base.templateId = 'm_rugged_worker';
      else if (char.id === 'c_fengyajing') base.templateId = 'f_artist_gentle';
      else if (char.id === 'c_hanjie') base.templateId = 'm_rugged_worker';
      else if (char.id === 'c_wufeng') base.templateId = 'f_senior_warm';
      else if (char.id === 'c_lucheng') base.templateId = 'm_elder_sixty';
      else if (['c_zhengguodong', 'npc_zhou', 'npc_qian'].includes(char.id)) base.templateId = 'm_senior_scholar';
      else if (char.id === 'npc_guard') { base.templateId = 'm_tough_boss'; base.wardrobeIdx = 3; }
      else if (char.id === 'npc_zhao') { base.templateId = 'm_chubby_merchant'; base.wardrobeIdx = 4; }
      }
      if (!base.templateId) {
        if (isF) {
        const tags = Array.isArray(char.charmTags) ? char.charmTags : [];
        const styleSet = {
          sweet:['f_cozy_ribbon','f_sweet_baker'], sunny:['f_playful_beret','f_sport_youth'],
          refined:['f_elegant_jade','f_refined_snob'], glam:['f_glam_velvet','f_night_glam'],
          artsy:['f_retro_camellia','f_artist_gentle']
        }[style];
        if (age >= 23 && age < 50 && styleSet && seed % 3 < 2 && !pickOccupationTemplate(char, true, seed)) {
          base.templateId = styleSet[age >= 40 && style === 'sweet' ? 1 : (seed % 2)];
        } else if (char.job === '失足妇女') {
          base.templateId = (seed % 3 === 0) ? 'f_night_glam' : 'f_night_allure';
        } else {
          const wantsYoungLook = Boolean(char.useYoungPortrait || tags.includes('保养好') || tags.includes('显年轻'));
          if (age >= 40 && wantsYoungLook) {
          base.templateId = ['f_summer_breeze', 'f_summer_chic', 'f_refined_snob', 'f_night_glam', 'f_cool_teacher', 'f_career_thirty', 'f_gentle_nurse', 'f_artist_gentle'][seed % 8];
        } else if (age >= 60) {
          base.templateId = (seed % 2 === 0) ? 'f_senior_warm' : 'f_elder_sixty';
        } else if (age >= 50) {
          base.templateId = (seed % 2 === 0) ? 'f_midlife_tea' : 'f_mature_forty';
        } else if (age >= 40) {
          base.templateId = (seed % 2 === 0) ? 'f_mature_forty' : 'f_auntie_market';
        } else if (age >= 30) {
          if (style === 'cool' || trait === 'independent' || style === 'bookish' || style === 'artsy') {
            base.templateId = (seed % 2 === 0) ? 'f_career_thirty' : 'f_cool_teacher';
          } else if (app === 4 || trait === 'snob' || style === 'luxe' || style === 'refined' || style === 'glam') {
            base.templateId = ['f_summer_chic', 'f_refined_snob', 'f_career_thirty'][seed % 3];
          } else {
            base.templateId = ['f_career_thirty', 'f_gentle_nurse', 'f_cool_teacher', 'f_plain_honest', 'f_retro_qipao'][seed % 5];
          }
        } else if (age <= 20) {
          base.templateId = ['f_summer_breeze', 'f_teen_fresh', 'f_sweet_baker', 'f_campus_bright'][seed % 4];
        } else {
          if (app === 1) base.templateId = 'f_plain_honest';
          else if (app === 4 || trait === 'snob' || style === 'luxe' || style === 'refined' || style === 'glam') {
            base.templateId = ['f_summer_chic', 'f_summer_breeze', 'f_refined_snob', 'f_night_glam', 'f_cool_teacher'][seed % 5];
          } else if (style === 'sweet' || trait === 'romantic' || age <= 25) {
            base.templateId = 'f_sweet_baker';
          } else {
            base.templateId = ['f_summer_breeze', 'f_summer_chic', 'f_retro_qipao', 'f_campus_bright', 'f_gentle_nurse', 'f_artist_gentle', 'f_sport_youth', 'f_sweet_baker', 'f_plain_honest', 'f_refined_snob', 'f_night_glam'][seed % 11];
          }
        }
        }
      } else {
        if (age >= 60) {
          base.templateId = (seed % 3 === 0) ? 'm_senior_scholar' : 'm_elder_sixty';
        } else if (age >= 50) {
          base.templateId = (seed % 2 === 0) ? 'm_senior_scholar' : 'm_mature_forty';
        } else if (age >= 40) {
          base.templateId = ['m_mature_forty', 'm_tough_boss', 'm_chubby_merchant'][seed % 3];
        } else if (age >= 30) {
          if (app === 1 || style === 'rustic') base.templateId = (seed % 2 === 0) ? 'm_chubby_merchant' : 'm_steady_thirty';
          else if (app === 4 || trait === 'narcissist' || style === 'edgy' || style === 'luxe') base.templateId = ['m_handsome_casual', 'm_handsome_charm', 'm_charm_sales'][seed % 3];
          else if (style === 'tough' || trait === 'fiery') base.templateId = 'm_tough_boss';
          else base.templateId = ['m_handsome_casual', 'm_handsome_charm', 'm_sporty_handsome', 'm_doctor_clean', 'm_retro_artisan', 'm_steady_thirty', 'm_honest_tech', 'm_sunny_founder', 'm_bookish_civil', 'm_artist_glasses', 'm_sport_coach'][seed % 11];
        } else if (age <= 20) {
          base.templateId = ['m_sporty_handsome', 'm_sunny_founder', 'm_teen_campus'][seed % 3];
        } else {
          if (app === 1 || style === 'rustic') base.templateId = 'm_chubby_merchant';
          else if (app === 4 || trait === 'narcissist' || style === 'edgy' || style === 'luxe') base.templateId = ['m_handsome_casual', 'm_handsome_charm', 'm_charm_sales'][seed % 3];
          else if (style === 'tough' || trait === 'fiery') base.templateId = 'm_tough_boss';
          else if (style === 'bookish' || trait === 'mama') base.templateId = 'm_bookish_civil';
          else if (trait === 'ambitious' || style === 'sunny') base.templateId = ['m_handsome_charm', 'm_sporty_handsome', 'm_sunny_founder'][seed % 3];
          else base.templateId = ['m_handsome_casual', 'm_handsome_charm', 'm_sporty_handsome', 'm_doctor_clean', 'm_retro_artisan', 'm_honest_tech', 'm_rugged_worker', 'm_sunny_founder', 'm_bookish_civil', 'm_artist_glasses', 'm_sport_coach', 'm_chubby_merchant'][seed % 12];
        }
      }
      }
    }

    // 2. 服装颜色变更：手写主角默认原色(0)，复用母版的随机会员自动分配不同雅致服装色系！
    if (base.wardrobeIdx === undefined) {
      const isSignature = char.starter || (char.id && char.id.startsWith('c_'));
      if (isSignature) {
        base.wardrobeIdx = 0;
      } else {
        base.wardrobeIdx = (seed % (WARDROBE_PALETTES.length - 1)) + 1;
      }
    }

    // 3. 镜像微调：让复用同一母版的随机角色站姿朝向也有自然差异
    if (base.flipX === undefined) {
      const isSignature = char.starter || (char.id && (char.id.startsWith('c_') || char.id.startsWith('npc_')));
      base.flipX = !isSignature && (seed % 2 === 1);
    }

    // 4. 发饰、眼镜、耳饰、项链配饰配置
    if (!base.acc) {
      const jobStr = char.job || '';
      if (jobStr.includes('医') || jobStr.includes('护士')) {
        base.acc = 'stethoscope';
      } else if (isF) {
        if (age >= 58) base.acc = ['jade_pendant', 'wool_scarf', 'silk_scarf'][seed % 3];
        else if (age <= 20) base.acc = ['ribbon_bow', 'hairpin_flower', 'none'][seed % 3];
        else if (wealth === 3 || trait === 'snob') base.acc = (seed % 2 === 0) ? 'earring_pearl' : 'silk_scarf';
        else if (style === 'bookish' || style === 'artsy') base.acc = (seed % 2 === 0) ? 'glasses_round' : 'glasses_gold';
        else if (style === 'sweet' || trait === 'romantic') base.acc = (seed % 2 === 0) ? 'ribbon_bow' : 'hairpin_pearl';
        else if (trait === 'gentle') base.acc = (seed % 2 === 0) ? 'hairpin_flower' : 'silver_earring';
        else if (jobStr.includes('烘焙') || jobStr.includes('花店') || jobStr.includes('咖啡') || jobStr.includes('茶')) base.acc = (seed % 2 === 0) ? 'apron_cloth' : 'beret_hat';
        else if (jobStr.includes('美甲') || jobStr.includes('美容')) base.acc = (seed % 2 === 0) ? 'hair_clip' : 'pearl_necklace';
        else base.acc = ['none', 'hairpin_pearl', 'jade_pendant', 'silver_earring', 'silk_scarf', 'pearl_necklace', 'hair_clip', 'beret_hat'][seed % 8];
      } else {
        if (age >= 58) base.acc = ['wool_scarf', 'none', 'jade_pendant'][seed % 3];
        else if (wealth === 3 && (trait === 'fiery' || trait === 'generous')) base.acc = 'gold_chain';
        else if ((style === 'bookish' || style === 'artsy') && !NATIVE_GLASSES_TEMPLATES.has(base.templateId)) base.acc = (seed % 2 === 0) ? 'glasses_round' : 'glasses_gold';
        else if (jobStr.includes('厂') || jobStr.includes('技') || jobStr.includes('汽修') || jobStr.includes('快递')) base.acc = 'lanyard';
        else if (jobStr.includes('教练') || jobStr.includes('外卖') || jobStr.includes('烧烤') || jobStr.includes('邮递')) base.acc = (seed % 2 === 0) ? 'baseball_cap' : 'apron_cloth';
        else base.acc = ['none', 'wool_scarf', 'lanyard', 'baseball_cap', 'apron_cloth'][seed % 5];
      }
    }

    // 终极性别防呆校验：严禁女性立绘落到男性角色或反向错配
    if (!base.templateId || !TEMPLATE_FILES[base.templateId] || !base.templateId.startsWith(reqPrefix)) {
      base.templateId = isF ? 'f_gentle_nurse' : 'm_honest_tech';
    }
    base._v2Resolved = true;
    char.look = base;
    return base;
  }

  // 绘制国风暖宣纸与木格窗光影背景
  function drawStudioBackdrop(ctx, char, mood) {
    const isRich = char.wealthTier === 3;
    const grad = ctx.createRadialGradient(CW * 0.5, CH * 0.34, 24, CW * 0.5, CH * 0.45, CH * 0.72);

    if (mood === 'heart') {
      grad.addColorStop(0, '#fff7f5');
      grad.addColorStop(0.55, '#f7e1dc');
      grad.addColorStop(1, '#e4c2ba');
    } else if (mood === 'disgust') {
      grad.addColorStop(0, '#f0f1f4');
      grad.addColorStop(0.65, '#d9dce2');
      grad.addColorStop(1, '#bcc2cc');
    } else if (mood === 'divorced') {
      grad.addColorStop(0, '#efeae4');
      grad.addColorStop(0.65, '#d6cec4');
      grad.addColorStop(1, '#b8afa4');
    } else if (isRich) {
      grad.addColorStop(0, '#fffaf0');
      grad.addColorStop(0.6, '#f3e4c8');
      grad.addColorStop(1, '#dec59a');
    } else {
      grad.addColorStop(0, '#fcf8f2');
      grad.addColorStop(0.6, '#ede3d4');
      grad.addColorStop(1, '#d8cab7');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);

    // 柔和中式月亮门光晕与古典窗棂暗影
    ctx.save();
    ctx.fillStyle = 'rgba(255, 252, 246, 0.46)';
    ctx.beginPath();
    ctx.arc(CW * 0.5, CH * 0.35, 132, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(138, 108, 78, 0.13)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(CW * 0.5, CH * 0.35, 122, 0, Math.PI * 2);
    ctx.stroke();

    // 顶部雅致窗格纹理
    ctx.strokeStyle = 'rgba(120, 90, 65, 0.08)';
    ctx.lineWidth = 1;
    for (let gx = 24; gx < CW; gx += 36) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, 96);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.lineTo(CW, 46);
    ctx.stroke();
    ctx.restore();
  }

  // 绘制写实高质感发饰、细金丝眼镜、珍珠耳饰与项链挂绳
  function drawRealisticAccessories(ctx, look, anchors, char) {
    const acc = look.acc;
    if (!acc || acc === 'none') return;
    if ((acc === 'glasses_gold' || acc === 'glasses_black' || acc === 'glasses_round') && NATIVE_GLASSES_TEMPLATES.has(look.templateId)) {
      return;
    }

    const fit=anchors.fit;
    const mirror=x=>look.flipX?CW-x:x;
    const face=fit?.eye;
    const cx=mirror(face?(face[0]+face[2])/2:anchors.faceCX);
    const eyeY=face?(face[1]+face[3])/2:anchors.eyeY;
    const span=face?Math.hypot(face[2]-face[0],face[3]-face[1]):anchors.eyeSpan||48;
    const eyeTilt=face?Math.atan2(face[3]-face[1],face[2]-face[0])*(look.flipX?-1:1):0;
    const leftPin=fit?.pin?.[0]?[fit.pin[0],fit.pin[1]]:null;
    const rightPin=fit?.pin?.[2]?[fit.pin[2],fit.pin[3]]:null;
    const isHairClip=acc==='hair_clip';
    const pin=isHairClip?(rightPin||leftPin):(leftPin||rightPin);
    const pinAcc=['star_pin','hairpin_pearl','hairpin_flower','ribbon_bow','hair_clip'].includes(acc);
    if(fit&&pinAcc&&!pin)return; // No visible hair at this pose (e.g. a headscarf).
    const pinX=pin?mirror(pin[0]):mirror(anchors.hairLeftX+30);
    const pinY=pin?pin[1]:eyeY-35;
    const ears=fit?[fit.ear.slice(0,3),fit.ear.slice(3,6)].filter(p=>p[2]).map(p=>[mirror(p[0]),p[1]+4])
      :[[cx-46,anchors.earY+14],[cx+46,anchors.earY+14]];
    const neckAcc=['gold_chain','silk_scarf','wool_scarf','stethoscope','apron_cloth','pearl_necklace','jade_pendant','lanyard'].includes(acc);
    const glasses=['glasses_gold','glasses_black','glasses_round'].includes(acc);
    const top=fit?.top??anchors.headTopY;
    const bodyX=fit?mirror(fit.neck[4]):cx;
    const bodyY=fit?fit.neck[6]:anchors.collarY;
    const hatScale=Math.min(1.28,Math.max(.69,span/58));

    ctx.save();
    if(neckAcc&&fit){
      // The visible silhouette is measured on the original (unflipped) tile.
      // Clip the overlay before the necklace/scarf transform, so long hair naturally covers it.
      if(fit.clip.length>=2){
        ctx.beginPath();
        fit.clip.forEach(([y,l],i)=>i?ctx.lineTo(mirror(l),y):ctx.moveTo(mirror(l),y));
        if(acc==='apron_cloth'||acc==='lanyard'){
          const [y,l,r]=fit.clip.at(-1);
          ctx.lineTo(mirror(l),CH);ctx.lineTo(mirror(r),CH);ctx.lineTo(mirror(r),y);
        }
        for(let i=fit.clip.length-1;i>=0;i--){const [y,,r]=fit.clip[i];ctx.lineTo(mirror(r),y);}
        ctx.closePath();ctx.clip();
      }
      const [lx,ly,rx,ry,nx,ny]=fit.neck;
      const size=Math.min(1.37,Math.max(.68,(rx-lx)/61));
      const tilt=Math.atan2(ry-ly,rx-lx)*(look.flipX?-1:1);
      ctx.translate(mirror(nx),ny-3);ctx.rotate(tilt);ctx.scale(size,size);
      ctx.translate(-cx,-anchors.collarY);
    }else if(glasses&&fit){
      ctx.translate(cx,eyeY);ctx.rotate(eyeTilt);ctx.translate(-cx,-eyeY);
    }
    ctx.shadowColor = 'rgba(28, 18, 14, 0.28)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;

    if (acc === 'camellia_brooch' || acc === 'star_pin') {
      const x = acc === 'star_pin' ? pinX : bodyX + 52;
      const y = acc === 'star_pin' ? pinY : bodyY + 38;
      ctx.translate(x, y);
      ctx.strokeStyle = '#a9743e';
      ctx.fillStyle = acc === 'star_pin' ? '#f2db89' : '#e9a6ab';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5 - Math.PI / 2;
        const r = i % 2 ? 4 : 9;
        if (!i) ctx.moveTo(r * Math.cos(a), r * Math.sin(a));
        else ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b17f48';
      ctx.beginPath(); ctx.arc(0,0,2,0,Math.PI * 2); ctx.fill();
    } else if (acc === 'pocket_square') {
      const x = bodyX + 54, y = bodyY + 44;
      ctx.fillStyle = '#e5c2a1';
      ctx.strokeStyle = '#b9866b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 13,y + 6); ctx.lineTo(x - 8,y - 7); ctx.lineTo(x - 2,y);
      ctx.lineTo(x + 5,y - 6); ctx.lineTo(x + 11,y + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (acc === 'hairpin_pearl') {
      const px = pinX - 6;
      const py = pinY;
      ctx.strokeStyle = '#d8b25c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px - 2, py + 4);
      ctx.lineTo(px + 24, py - 4);
      ctx.stroke();
      [0, 8, 16].forEach((dx, i) => {
        const r = 4.2 - i * 0.5;
        const g = ctx.createRadialGradient(px + dx - 1, py + 2 - dx * 0.25 - 1, 0.5, px + dx, py + 2 - dx * 0.25, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.7, '#f5ead8');
        g.addColorStop(1, '#c7b299');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px + dx, py + 2 - dx * 0.25, r, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (acc === 'hairpin_flower') {
      const px = pinX;
      const py = pinY;
      ctx.strokeStyle = '#829c7a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 22, py + 7);
      ctx.stroke();
      for (let a = 0; a < 5; a++) {
        const ang = (a * Math.PI * 2) / 5;
        ctx.fillStyle = '#fcf7ef';
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(ang) * 5.2, py + Math.sin(ang) * 5.2, 4.2, 2.8, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e5b249';
      ctx.beginPath();
      ctx.arc(px, py, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc === 'earring_pearl') {
      ears.forEach(([ex,ey]) => {
        ctx.strokeStyle = '#d9b462';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ex, ey - 5);
        ctx.lineTo(ex, ey + 2);
        ctx.stroke();
        const g = ctx.createRadialGradient(ex - 1, ey + 3, 0.5, ex, ey + 4, 4.5);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.75, '#f2e4ce');
        g.addColorStop(1, '#bfa88a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex, ey + 4, 4.2, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (acc === 'glasses_gold' || acc === 'glasses_black') {
      const ey = eyeY;
      const hs = span / 2;
      const lw = Math.round(span * 0.60);
      const lh = Math.round(span * 0.42);
      const halfLw = lw / 2;
      const halfLh = lh / 2;
      const isGold = acc === 'glasses_gold';
      ctx.strokeStyle = isGold ? 'rgba(196, 154, 72, 0.94)' : 'rgba(38, 36, 40, 0.90)';
      ctx.lineWidth = isGold ? 1.8 : 2.3;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.roundRect(cx - hs - halfLw, ey - halfLh, lw, lh, 5);
      ctx.roundRect(cx + hs - halfLw, ey - halfLh, lw, lh, 5);
      ctx.fill();
      ctx.stroke();
      // 鼻梁与镜腿
      const bridgeL = cx - hs + halfLw;
      const bridgeR = cx + hs - halfLw;
      ctx.beginPath();
      ctx.moveTo(bridgeL, ey - 1);
      ctx.quadraticCurveTo(cx, ey - 4, bridgeR, ey - 1);
      ctx.moveTo(cx - hs - halfLw, ey - 2);
      ctx.lineTo(cx - hs - halfLw - Math.round(span * 0.14), ey - 4);
      ctx.moveTo(cx + hs + halfLw, ey - 2);
      ctx.lineTo(cx + hs + halfLw + Math.round(span * 0.14), ey - 4);
      ctx.stroke();
    } else if (acc === 'gold_chain') {
      const ny = anchors.collarY + 8;
      ctx.strokeStyle = '#dfb04a';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([4, 2]);
      ctx.beginPath();
      ctx.moveTo(cx - 30, ny - 10);
      ctx.quadraticCurveTo(cx, ny + 32, cx + 30, ny - 10);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (acc === 'silk_scarf') {
      const ny = anchors.collarY + 6;
      ctx.fillStyle = '#c84b47';
      ctx.beginPath();
      ctx.moveTo(cx - 28, ny - 6);
      ctx.quadraticCurveTo(cx, ny + 18, cx + 28, ny - 6);
      ctx.quadraticCurveTo(cx, ny + 2, cx - 28, ny - 6);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 8, ny + 6);
      ctx.lineTo(cx + 22, ny + 34);
      ctx.lineTo(cx + 10, ny + 38);
      ctx.lineTo(cx + 1, ny + 8);
      ctx.fill();
    } else if (acc === 'wool_scarf') {
      const ny = anchors.collarY + 4;
      ctx.fillStyle = (char.gender === 'F') ? '#b65b64' : '#6c6a63';
      ctx.beginPath();
      ctx.roundRect(cx - 38, ny - 6, 76, 18, 9);
      ctx.fill();
      ctx.fillRect(cx + 10, ny + 8, 16, 36);
    } else if (acc === 'stethoscope') {
      const ny = anchors.collarY + 8;
      ctx.strokeStyle = '#3b424c';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - 26, ny - 10);
      ctx.quadraticCurveTo(cx - 24, ny + 32, cx - 2, ny + 44);
      ctx.moveTo(cx + 26, ny - 10);
      ctx.quadraticCurveTo(cx + 24, ny + 32, cx + 2, ny + 44);
      ctx.stroke();
      ctx.fillStyle = '#c5ccd4';
      ctx.beginPath();
      ctx.arc(cx, ny + 48, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc === 'glasses_round' && !NATIVE_GLASSES_TEMPLATES.has(look.templateId)) {
      const ey = eyeY;
      const hs = span / 2;
      const rad = Math.round(span * 0.27);
      ctx.strokeStyle = 'rgba(130, 96, 56, 0.92)';
      ctx.lineWidth = 1.9;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(cx - hs, ey, rad, 0, Math.PI * 2);
      ctx.arc(cx + hs, ey, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - hs + rad, ey - 1);
      ctx.quadraticCurveTo(cx, ey - 4, cx + hs - rad, ey - 1);
      ctx.moveTo(cx - hs - rad, ey - 1);
      ctx.lineTo(cx - hs - rad - Math.round(span * 0.14), ey - 3);
      ctx.moveTo(cx + hs + rad, ey - 1);
      ctx.lineTo(cx + hs + rad + Math.round(span * 0.14), ey - 3);
      ctx.stroke();
    } else if (acc === 'ribbon_bow') {
      const px = pinX;
      const py = pinY;
      ctx.fillStyle = '#e48ca0';
      ctx.beginPath();
      ctx.ellipse(px - 8, py, 9, 5, -0.3, 0, Math.PI * 2);
      ctx.ellipse(px + 8, py, 9, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8dce2';
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc === 'silver_earring') {
      ears.forEach(([ex,ey]) => {
        ctx.strokeStyle = '#d7dde4';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ex, ey + 2, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (acc === 'jade_pendant') {
      const ny = anchors.collarY + 12;
      ctx.strokeStyle = '#9e2a25';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 24, ny - 14);
      ctx.quadraticCurveTo(cx, ny + 28, cx + 24, ny - 14);
      ctx.stroke();
      const g = ctx.createRadialGradient(cx - 2, ny + 12, 1, cx, ny + 14, 8);
      g.addColorStop(0, '#bcebd5');
      g.addColorStop(0.6, '#56ab87');
      g.addColorStop(1, '#2e7356');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, ny + 14, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eefaf4';
      ctx.beginPath();
      ctx.arc(cx, ny + 14, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc === 'beret_hat') {
      const hx = cx + (look.flipX ? -5 : 5);
      const hy = Math.max(26,top + 19);
      ctx.translate(hx,hy);ctx.scale(hatScale,hatScale);
      ctx.rotate((look.flipX ? .14 : -.14)+eyeTilt*.20);
      const wool=ctx.createLinearGradient(0,-26,0,16);
      wool.addColorStop(0,'#a75565');wool.addColorStop(.55,'#8b2f43');wool.addColorStop(1,'#572635');
      ctx.fillStyle=wool;
      ctx.beginPath();ctx.moveTo(-57,4);
      ctx.bezierCurveTo(-69,-16,-35,-28,-7,-28);
      ctx.bezierCurveTo(27,-29,58,-20,59,-1);
      ctx.quadraticCurveTo(43,16,5,16);ctx.quadraticCurveTo(-39,17,-57,4);
      ctx.fill();
      ctx.fillStyle='#552431';ctx.beginPath();
      ctx.moveTo(-43,9);ctx.quadraticCurveTo(1,18,43,8);ctx.quadraticCurveTo(3,25,-43,15);ctx.fill();
    } else if (acc === 'baseball_cap') {
      const hy = Math.max(27,top + 23);
      ctx.translate(cx,hy);ctx.rotate(eyeTilt*.28);
      ctx.scale(look.flipX?-hatScale:hatScale,hatScale);
      const fabric=ctx.createLinearGradient(0,-36,0,20);
      fabric.addColorStop(0,'#526e90');fabric.addColorStop(.62,'#304e74');fabric.addColorStop(1,'#1e3554');
      ctx.fillStyle=fabric;
      ctx.beginPath();ctx.moveTo(-53,11);
      ctx.bezierCurveTo(-54,-28,-23,-37,2,-36);
      ctx.bezierCurveTo(29,-36,51,-19,50,10);
      ctx.quadraticCurveTo(5,23,-53,11);ctx.fill();
      ctx.strokeStyle='rgba(206,219,237,.29)';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(1,-35);ctx.quadraticCurveTo(27,-19,26,11);ctx.stroke();
      ctx.fillStyle='#233a5c';ctx.beginPath();ctx.moveTo(-29,13);
      ctx.quadraticCurveTo(23,10,50,9);ctx.quadraticCurveTo(75,15,60,22);
      ctx.quadraticCurveTo(36,29,-29,17);ctx.fill();
    } else if (acc === 'apron_cloth') {
      const ny = anchors.collarY + 20;
      ctx.fillStyle = 'rgba(222, 206, 178, 0.90)';
      ctx.strokeStyle = '#9c8360';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 46, ny + 26, 92, 120, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 32, ny - 4);
      ctx.lineTo(cx - 34, ny + 28);
      ctx.moveTo(cx + 32, ny - 4);
      ctx.lineTo(cx + 34, ny + 28);
      ctx.stroke();
      ctx.fillStyle = '#b59d78';
      ctx.fillRect(cx - 22, ny + 68, 44, 24);
    } else if (acc === 'pearl_necklace') {
      const ny = anchors.collarY + 2;
      for (let i = -5; i <= 5; i++) {
        const px = cx + i * 7.2;
        const py = ny + Math.cos(i * 0.24) * 14 - 2;
        ctx.fillStyle = '#fdf8ef';
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(180,165,140,0.65)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    } else if (acc === 'hair_clip') {
      const hx = pinX;
      const hy = pinY;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#e5b869';
      ctx.beginPath();
      ctx.roundRect(-14, -4, 28, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#f8e6ba';
      ctx.beginPath();
      ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (acc === 'lanyard') {
      const ny = anchors.collarY + 6;
      ctx.strokeStyle = '#2d6cdf';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(cx - 26, ny - 6);
      ctx.lineTo(cx, ny + 72);
      ctx.lineTo(cx + 26, ny - 6);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(cx - 13, ny + 68, 26, 34, 3);
      ctx.fill();
      ctx.fillStyle = '#2d6cdf';
      ctx.fillRect(cx - 10, ny + 72, 20, 7);
    }
    ctx.restore();
  }

  // 绘制写实情绪光影滤镜 + 隐藏心事朱砂印签
  function drawMoodAndSealOverlay(ctx, char, mood, anchors, look, isAvatar) {
    const cx = look.flipX ? (CW - anchors.faceCX) : anchors.faceCX;
    const cy = anchors.faceCY;

    ctx.save();
    if (mood === 'heart') {
      // 自然红晕与暖金柔光花瓣
      [cx - 24, cx + 24].forEach((bx) => {
        const rg = ctx.createRadialGradient(bx, cy + 8, 1, bx, cy + 8, 20);
        rg.addColorStop(0, 'rgba(235, 105, 120, 0.28)');
        rg.addColorStop(1, 'rgba(235, 105, 120, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(bx - 22, cy - 14, 44, 44);
      });
      // 柔和良缘光斑
      [[54, 78, 5], [304, 92, 6], [286, 152, 4]].forEach(([px, py, r]) => {
        ctx.fillStyle = 'rgba(220, 58, 72, 0.65)';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (mood === 'hesitate' || mood === 'forced') {
      // 额角微汗水珠与暖黄思索光晕
      const sx = cx + 38;
      const sy = anchors.eyeY - 12;
      ctx.fillStyle = 'rgba(145, 208, 242, 0.88)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.quadraticCurveTo(sx + 5, sy + 2, sx, sy + 6);
      ctx.quadraticCurveTo(sx - 5, sy + 2, sx, sy - 6);
      ctx.fill();
    } else if (mood === 'disgust') {
      // 冷调阴影压暗上半部
      const dg = ctx.createLinearGradient(0, 0, 0, CH * 0.55);
      dg.addColorStop(0, 'rgba(38, 46, 62, 0.28)');
      dg.addColorStop(1, 'rgba(38, 46, 62, 0)');
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, CW, CH);
    } else if (mood === 'divorced') {
      // 沧桑电影感暗角
      const vg = ctx.createRadialGradient(CW * 0.5, CH * 0.4, CW * 0.28, CW * 0.5, CH * 0.45, CH * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(42, 36, 34, 0.34)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, CW, CH);
    }

    // 非小头像模式下：展示解锁的隐藏心事朱砂印签 + 服饰特色微标
    if (!isAvatar) {
      if (char.unlockedHidden && char.hiddenTrait) {
        const hObj = (window.GAME_CONFIG.HIDDEN_TRAITS || []).find(h => h.id === char.hiddenTrait);
        if (hObj) {
          ctx.fillStyle = 'rgba(28, 20, 18, 0.84)';
          ctx.strokeStyle = '#d9a85c';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(16, CH - 46, 128, 30, 15);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#c82829';
          ctx.beginPath();
          ctx.arc(32, CH - 31, 5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#faf5ed';
          ctx.font = '600 13px "Noto Sans SC", sans-serif';
          ctx.fillText(hObj.name, 43, CH - 26);
        }
      }
    }
    ctx.restore();
  }

  function drawHairAdornment(ctx, look, anchors, key) {
    if(!['silk_band','jade_pin','pearl_comb'].includes(key))return;
    const fit=anchors.fit,eye=fit?.eye, pin=fit?.pin;
    const preferred=pin?.[2]?[pin[2],pin[3]]:pin?.[0]?[pin[0],pin[1]]:null;
    if(fit&&!preferred)return;
    const span=eye?Math.hypot(eye[2]-eye[0],eye[3]-eye[1]):anchors.eyeSpan||54;
    const scale=Math.max(.62,Math.min(1.05,span/74));
    const dx=preferred?.[0]??anchors.faceCX+Math.round(span*.58);
    const x=look.flipX?CW-dx:dx, y=preferred?.[1]??anchors.eyeY-Math.round(span*.62);
    ctx.save();
    ctx.translate(x,y);
    if(look.flipX)ctx.scale(-1,1);
    ctx.scale(scale,scale);
    ctx.rotate(-.24);
    ctx.shadowColor='rgba(24,13,17,.32)';
    ctx.shadowBlur=3;ctx.shadowOffsetY=1.5;
    const oval=(x,y,rx,ry,shade)=>{ctx.fillStyle=shade;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();};
    const gloss=ctx.createLinearGradient(-12,0,14,4);
    if(key==='silk_band'){
      gloss.addColorStop(0,'#75414f');gloss.addColorStop(.45,'#e6adb2');gloss.addColorStop(1,'#9e5067');
      oval(-7,0,9,5.5,gloss);oval(7,0,9,5.5,gloss);oval(0,0,3.4,4,'#f4c7c2');
      ctx.fillStyle=gloss;ctx.beginPath();ctx.moveTo(-3,2);ctx.lineTo(4,2);ctx.lineTo(9,13);ctx.lineTo(3,10);ctx.lineTo(1,14);ctx.closePath();ctx.fill();
    }else if(key==='jade_pin'){
      ctx.strokeStyle='#c99b61';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-17,2);ctx.lineTo(11,2);ctx.stroke();
      gloss.addColorStop(0,'#46765d');gloss.addColorStop(.45,'#bfd4aa');gloss.addColorStop(1,'#589076');
      oval(10,1,6.8,4.3,gloss);oval(9,0,2.2,1.1,'#e9ecd0');
    }else{
      ctx.strokeStyle='#c09965';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,4);ctx.quadraticCurveTo(1,-4,12,3);ctx.stroke();
      for(let i=0;i<5;i++){
        const xx=-9+i*4.8, yy=Math.abs(i-2)*1.4-2;
        oval(xx,yy,2.8,3.2,'#d7bfb0');oval(xx-.6,yy-.8,1.6,1.8,'#fff4e0');
      }
    }
    ctx.restore();
  }

  const REAR_HAIR=new Set(['gathered_bun','tied_pony']);

  function hairTint(tpl) {
    if(tpl.hairTint)return tpl.hairTint;
    const {faceCX,eyeY,headTopY}=tpl.anchors;
    const swatches=[];
    const start=Math.max(12,headTopY+6),end=Math.max(start+8,eyeY-Math.round((tpl.anchors.eyeSpan||54)*.62));
    for(let y=start;y<end;y+=4)for(let x=faceCX-46;x<faceCX+46;x+=5){
      const p=(y*CW+x)*4,px=tpl.rgba;
      if(px[p+3]<220||px[p]+px[p+1]+px[p+2]>660)continue;
      swatches.push([px[p],px[p+1],px[p+2]]);
    }
    swatches.sort((a,b)=>(a[0]+a[1]+a[2])-(b[0]+b[1]+b[2]));
    return (tpl.hairTint=swatches[Math.round((swatches.length-1)*.45)]||[54,37,33]);
  }

  function drawHairSilhouette(ctx,tpl,look,key,rear) {
    if(rear?!REAR_HAIR.has(key):key!=='side_fringe')return;
    const f=tpl.anchors.fit, e=f?.eye;
    if(f&&!f.pin[0]&&!f.pin[2])return;
    const faceCX=e?(e[0]+e[2])*.5:tpl.anchors.faceCX;
    const eyeY=e?(e[1]+e[3])*.5:tpl.anchors.eyeY;
    const eyeSpan=e?Math.hypot(e[2]-e[0],e[3]-e[1]):tpl.anchors.eyeSpan;
    const scale=Math.max(.52,Math.min(1.02,(eyeSpan||54)/84));
    const [r,g,b]=hairTint(tpl);
    const shade=(amount,alpha=1)=>`rgba(${Math.max(0,Math.min(255,r+amount))},${Math.max(0,Math.min(255,g+amount))},${Math.max(0,Math.min(255,b+amount))},${alpha})`;
    ctx.save();
    if(look.flipX){ctx.translate(CW,0);ctx.scale(-1,1);}
    ctx.translate(faceCX,eyeY);
    ctx.scale(scale,scale);
    let contour,ox,oy,endX,endY;
    if(key==='gathered_bun'){
      ox=54;oy=-76;endX=102;endY=-22;
      contour=new Path2D('M42 -32 C54 -44 50 -60 56 -78 C62 -98 84 -100 100 -86 C115 -72 115 -46 102 -32 C88 -19 68 -20 56 -27 Z');
    }else if(key==='tied_pony'){
      ox=52;oy=0;endX=118;endY=128;
      contour=new Path2D('M50 -14 C70 -10 88 2 98 22 C106 42 100 76 109 96 C116 114 122 122 128 130 C104 130 90 116 80 94 C69 69 72 44 62 24 C55 11 46 2 50 -14 Z');
    }else{
      ox=-52;oy=-68;endX=44;endY=-18;
      contour=new Path2D('M-54 -64 C-32 -94 8 -95 44 -70 C58 -60 58 -46 53 -37 C36 -53 19 -60 3 -59 C-12 -52 -27 -31 -50 -23 C-42 -37 -40 -44 -38 -52 C-45 -48 -50 -42 -54 -36 C-59 -44 -58 -54 -54 -64 Z');
    }
    const glaze=ctx.createLinearGradient(ox,oy,endX,endY);
    glaze.addColorStop(0,shade(-14));glaze.addColorStop(.32,shade(16));
    glaze.addColorStop(.58,shade(8));glaze.addColorStop(1,shade(-16));
    ctx.globalAlpha=rear?.95:.78;
    ctx.fillStyle=glaze;ctx.fill(contour);
    ctx.clip(contour);
    ctx.lineCap='round';
    for(let i=0;i<24;i++){
      const a=i/23;
      ctx.lineWidth=i%4===0?1.1:.6;
      ctx.strokeStyle=i%4===0?shade(26,.48):shade(i%3===0?14:-22,.36);
      ctx.beginPath();
      if(key==='gathered_bun'){
        ctx.moveTo(49+a*8,-30);ctx.bezierCurveTo(58+a*58,-36,104-a*10,-102,70+a*30,-80);
      }else if(key==='tied_pony'){
        ctx.moveTo(48+a*10,-6);ctx.bezierCurveTo(94+a*12,10,66+a*48,104,114+a*12,136);
      }else{
        ctx.moveTo(52-a*6,-40);ctx.bezierCurveTo(18+a*5,-96+a*38,-26+a*10,-74+a*14,-60+a*16,-20-a*8);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Fibre detail affects shading, never the skin or the portrait's silhouette.
  function fabricDetail(pattern,x,y) {
    switch(pattern){
      case 'stripes': return (x%13<2?.07:0)-(x%13===2?.03:0);
      case 'check': return (x%21<4?.048:0)+(y%21<4?.048:0)-((x%21>11&&y%21>11)?.033:0);
      case 'floral': {
        const row=Math.floor(y/25),u=(x+(row%2)*12+24)%25-12,v=y%25-11;
        const d=u*u+v*v;
        return d<5?.105:((Math.abs(u)<4&&Math.abs(v)<4&&d>7&&d<20)?.058:0);
      }
      case 'cloud': {
        const u=(x+Math.floor(y/17)*14)%27;
        return Math.abs(y%17-7-Math.sin(u*.27)*3)<.85?.063:0;
      }
      default:return 0;
    }
  }

  // 生成最终合成后的高清立绘 DataURL（带缓存，单次约 3ms）
  function buildCompositeDataURL(char, mood, isAvatar, override) {
    const look = resolveLook(char);
    const tpl = processedTemplates[look.templateId] || loadAtlasTemplate(look.templateId);
    if (!tpl) return null;
    const {styling, style, acc} = getWardrobeRendering(char, look, override);
    const adornedLook = { ...look, acc };

    const cacheKey = [
      char.id || char.name,
      look.templateId,
      look.wardrobeIdx || 0,
      acc, styling.style, styling.outfit, styling.garment, styling.color, styling.hair,
      look.flipX ? 1 : 0,
      mood,
      char.unlockedHidden ? 1 : 0,
      isAvatar ? 'av' : 'full'
    ].join('|');

    if (compositeCache.has(cacheKey)) {
      return compositeCache.get(cacheKey);
    }

    // 1. 准备人物图层（必要时执行服装像素级 HSL 换色）
    const figCan = document.createElement('canvas');
    figCan.width = CW;
    figCan.height = CH;
    const fctx = figCan.getContext('2d');
    const outImg = fctx.createImageData(CW, CH);
    const src = tpl.rgba;
    const dst = outImg.data;
    const separateCut = styling.garment !== 'original';
    const tailored = separateCut || styling.outfit !== 'original';
    const garmentPalette = GARMENT_SWATCHES[separateCut ? styling.garment : styling.outfit];
    const custom = COLOR_SWATCHES[styling.color];
    const baseSwatch = custom || garmentPalette || (style && styling.style !== 'auto' ? style.swatch : null);
    // Style remains visible on any cut or color, while the actual clothing seams stay unchanged.
    const blendTheme={
      summer:{sat:.86,light:.08,texture:'stripes'},
      daily:{sat:.80,light:.013,texture:'check'},
      formal:{sat:1.18,light:-.05,texture:'cloud'}
    }[styling.outfit];
    const swatch=baseSwatch&&blendTheme&&(separateCut||custom)
      ? [baseSwatch[0],Math.min(.68,baseSwatch[1]*blendTheme.sat),baseSwatch[2]+blendTheme.light]
      : baseSwatch;
    const palette = swatch
      ? {h:swatch[0], s:swatch[1], lShift:swatch[2]}
      : ((INTL_PHOTOS[look.templateId] || portraitExtra[look.templateId]) ? null : WARDROBE_PALETTES[look.wardrobeIdx || 0]);
    const keepLongHair = char.gender === 'F' && ![
      'f_auntie_market','f_senior_warm','f_elder_sixty','f_playful_beret','f_cozy_ribbon',
      'f_intl_black_sec','f_intl_jp_kaori','f_intl_kr_soyeon'
    ].includes(look.templateId);
    const fit = tpl.anchors.fit;
    const garmentStartY = Math.max(235, tpl.anchors.collarY - 10);
    const eyeSpan = fit ? fit.eye[2]-fit.eye[0] : tpl.anchors.eyeSpan;
    const faceX = fit ? (fit.eye[0]+fit.eye[2])/2 : tpl.anchors.faceCX;
    const faceTone={silk_band:[194,91,102,.19],jade_pin:[193,116,77,.17],pearl_comb:[234,163,163,.18]}[styling.hair]||style?.cheek;
    const cheekY=tpl.anchors.eyeY+22;
    const cheekX=(tpl.anchors.eyeSpan||60)*.43;

    for (let y = 0; y < CH; y++) {
      const inGarmentZone = palette && y >= garmentStartY;
      // 领口处用 18px 渐变过渡避免硬切边
      const blend = inGarmentZone ? Math.min(1, (y - garmentStartY) / (separateCut ? 11 : 18)) : 0;

      for (let x = 0; x < CW; x++) {
        const idx = (y * CW + x) * 4;
        const a = src[idx + 3];
        if (a === 0) continue;

        let r = src[idx], g = src[idx + 1], b = src[idx + 2];

        const side = Math.abs(x - tpl.anchors.faceCX);
        if(faceTone&&Math.abs(y-cheekY)<13&&Math.abs(side-cheekX)<15&&isSkinPixel(r,g,b)){
          // Very light, feathered cheek tint over existing skin only; never shift any facial anchors.
          const dist=((side-cheekX)/15)**2+((y-cheekY)/13)**2;
          const alpha=Math.max(0,1-dist)**1.4*faceTone[3];
          r=Math.round(r+(faceTone[0]-r)*alpha);
          g=Math.round(g+(faceTone[1]-g)*alpha);
          b=Math.round(b+(faceTone[2]-b)*alpha);
        }
        // Protect the neck and long hair, not every warm-coloured pixel: linen itself can be skin-toned.
        const skinPixel = isSkinPixel(r, g, b);
        const fittedSkin = fit && skinPixel && (
          (y <= fit.neck[5] && Math.abs(x-faceX) < eyeSpan * 1.23) ||
          (y <= fit.neck[6] + eyeSpan * .30 &&
            Math.abs(x-fit.neck[4]) <= (fit.neck[2]-fit.neck[0]) * .57)
        );
        const oldNeckWidth = Math.max(0, 41 - (y - garmentStartY) * .43);
        const oldNeck = !fit && skinPixel && y < garmentStartY + 80 && side < oldNeckWidth;
        if (blend > 0 && !fittedSkin && !oldNeck) {
          const [h0, s0, l0] = rgbToHsl(r, g, b);
          const hairEdge = keepLongHair && y < 423 && side > 34 && side < 138;
          const hairLimit = hairEdge ? (.51 - Math.max(0, y - 306) * .0009) : .18;
          const fabricWeight = hairEdge ? Math.max(0, Math.min(1, (l0 - hairLimit) / .15)) : (l0 < .18 && s0 < .4 ? .12 : 1);
          const recolorWeight = blend * (separateCut ? Math.min(1,fabricWeight*1.14) : fabricWeight);
          if (recolorWeight > .02 && (separateCut || l0 > .065 && l0 < .995)) {
            const at = x - tpl.anchors.faceCX;
            const clothingY = y - garmentStartY;
            const cut = separateCut ? styling.garment : styling.outfit, ad = Math.abs(at);
            let stitch = 0, thread = palette?.h ?? h0, saturation = palette?.s ?? s0;
            const defaultTexture=!separateCut||!blendTheme;
            if (tailored && a > 160) {
              if(cut==='summer'){
                if(defaultTexture)stitch=(x%11<2?.024:0)+(y%17===0?.018:0);
              }else if(cut==='daily'){
                stitch=(defaultTexture&&(x+2*y)%9===0?.025:0)-(ad<5?.05:0);
              }else if(cut==='formal'){
                const trim=Math.abs(ad-(.43*clothingY+9))<2&&clothingY<130;
                const embroidered=defaultTexture&&(x+y)%23<2&&(x-y+600)%23<3;
                stitch=trim?.18:(embroidered?.10:0);
                if(trim||embroidered){thread=42;saturation=.45;}
              }else if(cut==='tshirt'){
                // Cotton body and sleeves have contrasting fabric panels, not jacket seams.
                const neckY=56-25*(at/42)**2;
                const rib=Math.abs(clothingY-neckY)<5.5&&ad<44;
                const raglan=ad>55+.37*clothingY&&clothingY<129;
                const sleeveEnd=ad>78&&Math.abs(clothingY-(104-.38*(ad-78)))<4.5;
                if(raglan){saturation*=.66;stitch=.14;}
                if(sleeveEnd||rib){saturation*=.45;stitch-=.21;}
                const chest=at>27&&at<73&&clothingY>85&&clothingY<115;
                if(chest)stitch-=.035;
                if(chest&&(clothingY<88||ad>70))stitch-=.075;
                stitch+=.014*Math.sin(y*.76);
              }else if(cut==='polo'){
                const collar=clothingY<56&&ad<48&&Math.abs(clothingY-(30+ad*.42))<5;
                const placket=ad<7&&clothingY>42&&clothingY<96;
                if(collar||placket)stitch+=.14;
                if(ad<3&&clothingY>54&&clothingY<90&&clothingY%16<4){thread=42;saturation=.25;stitch=-.22;}
                if(defaultTexture)stitch+=(x+y)%7===0?.02:0;
              }else if(cut==='camisole'){
                const strap=Math.abs(ad-38)<5&&clothingY<72;
                const neckline=clothingY>66&&clothingY<74&&ad<42;
                if(strap||neckline){stitch+=.16;saturation*=.85;}
                else if(clothingY>72&&defaultTexture)stitch+=fabricDetail('floral',x,y)*.7;
              }else if(cut==='tank'){
                const trim=Math.abs(ad-40)<6&&clothingY<76||Math.abs(clothingY-(62-14*(at/40)**2))<4.5&&ad<40;
                if(trim)stitch-=.14;
                stitch+=.016*Math.cos(x*.55);
              }else if(cut==='chiffon'){
                const vneck=Math.abs(ad-(42-clothingY*.45))<4&&clothingY<82;
                if(vneck)stitch+=.18;
                stitch+=.022*Math.sin(at*.18+clothingY*.06);
              }else if(cut==='hoodie'){
                const cord=Math.abs(ad-14)<2.6&&clothingY>46&&clothingY<108;
                const pocket=clothingY>124&&clothingY<158&&ad<54;
                if(cord){thread=40;saturation=.12;stitch=.24;}
                else if(pocket)stitch-=.09;
                if(Math.abs(clothingY-124)<2.5&&ad<54)stitch-=.14;
              }else if(cut==='skirt'){
                // Cream shirt, broad waistband with buckle, and visible contrasting upper pleats.
                const waist=107+.0016*at*at;
                if(clothingY<waist-6){
                  thread=41;saturation=.13;stitch=.22;
                  const scallop=49-(ad*.65)+(ad%17<8?4:0);
                  if(ad<58&&Math.abs(clothingY-scallop)<3.1)stitch-=.18;
                  if(ad<4&&clothingY%19<5)stitch-=.24;
                }else if(clothingY<waist+11){
                  thread=31;saturation=.23;stitch=-.28;
                  if(ad<13&&clothingY>waist-3&&clothingY<waist+8){thread=46;saturation=.57;stitch=.19;}
                }else{
                  stitch+=.108*Math.cos(at/(3.6+(clothingY-waist)*.018))-.08;
                }
              }else if(cut==='suit'){
                // Bright V shirt and wide sharply notched lapels. Broad shape survives small avatars.
                const v=Math.max(0,58-clothingY*.42);
                if(ad<v*.73&&clothingY<139){
                  const tie=ad<7+Math.sin(clothingY*.039)*3&&clothingY>37;
                  thread=tie?7:41;saturation=tie?.57:.10;stitch=tie?-.03:.34;
                  if(tie&&((x+2*y)%14<3))stitch+=.09;
                }else if(clothingY<151&&ad<v+13+Math.min(18,clothingY*.30)){
                  stitch+=.107;
                  if(Math.abs(ad-(v+13+Math.min(18,clothingY*.30)))<2.4||clothingY>61&&clothingY<69&&ad>v+13)stitch=-.20;
                }else{
                  stitch-=.105;
                  if(at>46&&at<75&&clothingY>92&&clothingY<101){thread=40;saturation=.11;stitch+=.27;}
                }
              }else if(cut==='hanfu'){
                // Two wide overlapping lapels, tone-on-tone brocade, and embroidered sash.
                const diagonal=clothingY*.77-72;
                const outer=Math.abs(at-diagonal), inner=Math.abs(at-(68-clothingY*.72));
                if(outer<13&&clothingY<161||inner<10&&clothingY<89){
                  thread=39;saturation=.18;stitch=.26;
                  if((outer<13&&outer>9)||(inner<10&&inner>7)){thread=44;saturation=.48;stitch=.18;}
                }else if(at<diagonal&&clothingY<149){
                  thread+=22;saturation*=.82;stitch=-.12+fabricDetail('cloud',x,y)*.58;
                }else stitch=fabricDetail('cloud',x,y)*.90;
                if(clothingY>125&&clothingY<145&&ad<108){
                  thread=353;saturation=.35;stitch=(clothingY<129||clothingY>141)?.16:-.19;
                }
              }else if(cut==='qipao'){
                // Mandarin band and three knotted frogs with a single sweep to the side.
                const curve=7+.0105*clothingY*clothingY;
                const piping=Math.abs(at-curve)<3.4&&clothingY<101;
                const band=clothingY<44&&clothingY>26&&ad<33;
                const k=(clothingY+2)%22-5;
                const frog=clothingY>36&&clothingY<91&&
                  (Math.abs(k)<2.2&&Math.abs(at-curve)<14||
                  ((Math.abs(at-curve)-11)/3.6)**2+(k/4.3)**2<1);
                if(piping||frog||band&&(clothingY<30||clothingY>40)){
                  thread=45;saturation=.53;stitch=.31;
                }else if(band)stitch=-.16;
                else if(at>curve&&clothingY<107)stitch=-.088;
                else stitch+=fabricDetail('floral',x,y)*1.52;
              }else if(cut==='western'){
                // Wide lace bib, softly contrasted puff sleeves, and a gathered bodice.
                const bib=ad<47&&clothingY<70;
                const edge=Math.abs(ad-47)<3.8&&clothingY<74||
                  Math.abs(clothingY-70-2*Math.sin(x*.42))<5.5&&ad<50;
                const sleeve=ad>71&&clothingY<120;
                if(edge||bib){
                  thread=39;saturation=.14;stitch=edge?.30:.19+fabricDetail('floral',x,y)*.55;
                }else if(sleeve){
                  thread+=15;saturation*=.65;stitch=.15+.076*Math.cos(at*.19);
                }else if(clothingY>115){
                  stitch+=.079*Math.sin(at*.21)-.06;
                }else stitch+=fabricDetail('floral',x,y)*1.06;
                if(Math.abs(clothingY-113)<4.8&&ad<97){thread=42;saturation=.26;stitch=.20;}
              }else if(cut==='knit'){
                if(defaultTexture)stitch+=.067*Math.cos(x*.39);
                const crew=Math.abs(clothingY-(61-.017*at*at))<6&&ad<42;
                if(crew)stitch+=.22;
              }else if(cut==='trench'){
                const v=Math.max(4,55-clothingY*.30);
                if(ad>v&&ad<v+15&&clothingY<145)stitch+=.17;
                const button=(ad-24)**2+((clothingY+12)%36-17)**2<19;
                if(button&&clothingY>82){thread=24;saturation=.29;stitch=-.27;}
                if(Math.abs(clothingY-158)<6&&ad<82)stitch-=.09;
              }
            }
            if((separateCut||custom)&&blendTheme)stitch+=fabricDetail(blendTheme.texture,x,y)*(separateCut?.32:.65);
            // A new cut paints over old seams/buttons instead of just tinting them. Preserve broad
            // silhouette lighting through a low-frequency model and a little source luminance.
            // Low skin/hair areas still retain the source through the garment mask above.
            let clothLight=l0;
            if(separateCut){
              const broad=.505+.055*Math.cos((x-tpl.anchors.faceCX)*.016)
                +.035*Math.sin((y-garmentStartY)*.024+x*.019);
              clothLight=l0*.78+broad*.22;
            }
            const clampedStitch=Math.max(-.16,Math.min(.18,stitch*(separateCut?.62:1)));
            const targetL = Math.max(0.12, Math.min(separateCut?0.89:0.88, clothLight + (palette?.lShift || 0) + clampedStitch));
            const [nr, ng, nb] = hslToRgb(thread, saturation, targetL);
            r = Math.round(r * (1 - recolorWeight) + nr * recolorWeight);
            g = Math.round(g * (1 - recolorWeight) + ng * recolorWeight);
            b = Math.round(b * (1 - recolorWeight) + nb * recolorWeight);
          }
        }

        if (mood === 'divorced') {
          const gray = r * 0.3 + g * 0.59 + b * 0.11;
          r = Math.round(r * 0.74 + gray * 0.26);
          g = Math.round(g * 0.74 + gray * 0.26);
          b = Math.round(b * 0.74 + gray * 0.26);
        }

        dst[idx] = r;
        dst[idx + 1] = g;
        dst[idx + 2] = b;
        dst[idx + 3] = a;
      }
    }
    fctx.putImageData(outImg, 0, 0);

    // 2. 合成背景 + 人物（支持水平镜像）+ 写实配饰 + 情绪光影
    const mainCan = document.createElement('canvas');
    mainCan.width = isAvatar ? 200 : CW;
    mainCan.height = isAvatar ? 200 : CH;
    const mctx = mainCan.getContext('2d');

    if (isAvatar) {
      // 头像框：聚焦人物头肩特写
      const stageCan = document.createElement('canvas');
      stageCan.width = CW;
      stageCan.height = CH;
      const sctx = stageCan.getContext('2d');
      drawStudioBackdrop(sctx, char, mood);
      drawHairSilhouette(sctx,tpl,look,styling.hair,true);
      sctx.save();
      if (look.flipX) {
        sctx.translate(CW, 0);
        sctx.scale(-1, 1);
      }
      sctx.drawImage(figCan, 0, 0);
      sctx.restore();
      drawHairSilhouette(sctx,tpl,look,styling.hair,false);
      drawRealisticAccessories(sctx, adornedLook, tpl.anchors, char);
      drawHairAdornment(sctx, look, tpl.anchors, styling.hair);
      drawMoodAndSealOverlay(sctx, char, mood, tpl.anchors, look, true);

      // Use the same centered square from the normalized 360x480 across presets and templates.
      // To show garment construction rather than face alone, retain the shoulders and upper chest.
      const cropSize = 344;
      const sx = Math.round((CW-cropSize)/2);
      const sy = 34;
      mctx.drawImage(stageCan, sx, sy, cropSize, cropSize, 0, 0, 200, 200);
    } else {
      drawStudioBackdrop(mctx, char, mood);
      drawHairSilhouette(mctx,tpl,look,styling.hair,true);
      mctx.save();
      if (look.flipX) {
        mctx.translate(CW, 0);
        mctx.scale(-1, 1);
      }
      mctx.drawImage(figCan, 0, 0);
      mctx.restore();
      drawHairSilhouette(mctx,tpl,look,styling.hair,false);
      drawRealisticAccessories(mctx, adornedLook, tpl.anchors, char);
      drawHairAdornment(mctx, look, tpl.anchors, styling.hair);
      drawMoodAndSealOverlay(mctx, char, mood, tpl.anchors, look, false);
    }

    const url = mainCan.toDataURL('image/jpeg', 0.9);
    if (compositeCache.size > 260) {
      const firstKey = compositeCache.keys().next().value;
      compositeCache.delete(firstKey);
    }
    compositeCache.set(cacheKey, url);
    return url;
  }

  // 本地旧母版维持预加载。国际照片按需加载，避免没进入国际街的玩家也下载全套。
  const atlasLoads = new Map();
  const missingPhotos = new Set();
  let photoRenderQueued = false;
  let portraitRequestId = 0;
  const pendingPortraits = new Map();
  const LOADING_IMG = 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%20360%20480%22%3E%3Crect%20width=%22360%22%20height=%22480%22%20fill=%22%23eee4d8%22/%3E%3C/svg%3E';

  function rawPortraitSource(key) {
    if (ATLAS[key] && !missingPhotos.has(key)) return LOADING_IMG;
    return TEMPLATE_FILES[key] || fallback[key?.[0]] || fallback.f;
  }

  function refreshPendingPortraits() {
    const active = new Set();
    for (const img of document.querySelectorAll('img[data-portrait-request]')) {
      const requestId = img.dataset.portraitRequest;
      const request = pendingPortraits.get(requestId);
      if (!request) continue;
      const { char, mood, isAvatar, key, styling } = request;
      if (missingPhotos.has(key) || processedTemplates[key]) {
        img.src = buildCompositeDataURL(char, mood, isAvatar, styling) || rawPortraitSource(key);
        delete img.dataset.portraitRequest;
      } else active.add(requestId);
    }
    for (const id of pendingPortraits.keys()) {
      if (!active.has(id)) pendingPortraits.delete(id);
    }
  }

  function loadAtlasTemplate(key) {
    const tile = ATLAS[key];
    if (!tile || missingPhotos.has(key)) return null;
    const group = tile[0];
    let request = atlasLoads.get(group);
    if (!request) {
      const img = new Image();
      request = { img, ready:false, failed:false, pending:new Set() };
      atlasLoads.set(group, request);
      img.decoding = 'async';
      img.onload = () => {
        request.ready = true;
        for (const id of request.pending) loadAtlasTemplate(id);
        request.pending.clear();
        queuePhotoRender();
      };
      img.onerror = () => {
        request.failed = true;
        for (const id of request.pending) missingPhotos.add(id);
        request.pending.clear();
        queuePhotoRender();
      };
      img.src = ATLAS_ROOT + group + (group.startsWith('summer63-') ? '.webp?v=363' : group === 'redraw65-cast' ? '.webp?v=365' : '.webp?v=364');
    }
    if (request.failed) {
      missingPhotos.add(key);
      return null;
    }
    if (!request.ready) {
      request.pending.add(key);
      return null;
    }
    try {
      return (processedTemplates[key] ||= analyzeAndKeyTemplate(request.img, key, tile));
    } catch {
      missingPhotos.add(key);
      return null;
    }
  }

  function queuePhotoRender() {
    if (photoRenderQueued) return;
    photoRenderQueued = true;
    requestAnimationFrame(() => {
      photoRenderQueued = false;
      refreshPendingPortraits();
    });
  }

  isPreloaded = true; // 统一图集均按需加载。

  // 对外统一接口：输出高清写实立绘 <img> 标签（首帧未解码完时先直接展示母版原图，零闪烁零卡通感）
  function renderPortraitSVG(char, options) {
    const opts = options || {};
    const mood = opts.mood || (char.divorcedReturn && !opts.ignoreDivorce ? 'divorced' : 'calm');
    const isAvatar = opts.mode === 'avatar';
    const look = resolveLook(char);
    const composited = buildCompositeDataURL(char, mood, isAvatar, opts.styling);
    const key = look.templateId;
    const src = composited || rawPortraitSource(key);
    let pending = '';
    if (!composited && !missingPhotos.has(key) && ATLAS[key]) {
      const id = String(++portraitRequestId);
      pendingPortraits.set(id, { key, char, mood, isAvatar, styling:opts.styling });
      pending = ` data-portrait-request="${id}"`;
      // Drop records for off-screen output and callers that don't insert the markup.
      queuePhotoRender();
    }

    const effLookScore = (typeof char.lookScore === 'number' && !Number.isNaN(char.lookScore))
      ? char.lookScore
      : ({ 1: 42, 2: 62, 3: 78, 4: 92 }[char.appTier || 2] || 62);
    const glamFilter = effLookScore >= 85
      ? 'filter:contrast(1.04) saturate(1.09) brightness(1.03);box-shadow:inset 0 0 0 2px rgba(242,201,125,0.55);'
      : (effLookScore >= 70 ? 'filter:contrast(1.02) saturate(1.05);' : '');
    const fitStyle = (isAvatar
      ? 'width:100%;height:100%;object-fit:cover;object-position:center 14%;display:block;'
      : 'width:100%;height:100%;object-fit:contain;object-position:center top;display:block;') + glamFilter;

    const alt = opts.decorative ? '' : String(char.name || '人物').replace(/[&"<>]/g, c => ({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'})[c]) + '立绘';
    return `<img class="char-svg ${isAvatar ? 'char-svg-avatar' : 'char-svg-card'}" src="${src}" alt="${alt}" style="${fitStyle}" draggable="false"${pending} />`;
  }

  // 获取立绘头像图像对象（供 2D 街景人物头顶写实微缩头像徽章直接绘制）
  function getAvatarCanvasImage(char) {
    const url = buildCompositeDataURL(char, 'calm', true);
    if (!url) return null;
    if (!avatarImages.has(url)) {
      const im = new Image();
      im.src = url;
      if (avatarImages.size >= 80) avatarImages.delete(avatarImages.keys().next().value);
      avatarImages.set(url, im);
    }
    return avatarImages.get(url);
  }

  // 同步输出 32-bit 高清像素小人配色特征（与写实立绘衣着颜色完全对应）
  function getPixelSpriteSpec(char) {
    const look = resolveLook(char);
    const extra=portraitExtra[look.templateId];
    const photo = INTL_PHOTOS[look.templateId] || (extra?[null,extra.age,extra.hairColor,extra.skin,extra.top,extra.hair]:null);
    const {styling, style, acc} = getWardrobeRendering(char, look);
    const styledTop = COLOR_SWATCHES[styling.color]?.[3] || {
      summer:'#b3d2db',daily:'#788b78',formal:'#6f3e57',tshirt:'#9dbbc4',polo:'#5a86a8',camisole:'#d990a2',
      tank:'#7ba9b5',chiffon:'#e5c4a8',hoodie:'#6b7999',skirt:'#aa6876',suit:'#465571',
      hanfu:'#6fada1',qipao:'#a85958',western:'#9286ac',knit:'#c2a578',trench:'#ab9575'
    }[styling.garment==='original'?styling.outfit:styling.garment]
      || (styling.style !== 'auto' && style?.tint);
    const pal = photo ? null : WARDROBE_PALETTES[look.wardrobeIdx || 0];

    const defaultTemplateOutfit = {
      f_refined_snob: '#ece2d2',
      f_gentle_nurse: '#dfd3c0',
      f_cool_teacher: '#c7a47b',
      f_sweet_baker: '#d99aa5',
      f_sport_youth: '#6b9a8b',
      f_artist_gentle: '#d8b79e',
      f_plain_honest: '#929498',
      f_auntie_market: '#234a6e',
      f_teen_fresh: '#d9a4a8',
      f_career_thirty: '#8d5b6e',
      f_mature_forty: '#2f6a58',
      f_senior_warm: '#364356',
      f_midlife_tea: '#4e7368',
      f_elder_sixty: '#8c2d38',
      m_teen_campus: '#d8ceb9',
      m_rugged_worker: '#5a4636',
      m_honest_tech: '#314c6b',
      m_tough_boss: '#4a3328',
      m_charm_sales: '#2c3444',
      m_bookish_civil: '#d5c7b2',
      m_sunny_founder: '#245852',
      m_steady_thirty: '#2f4b70',
      m_mature_forty: '#2d3f58',
      m_chubby_merchant: '#363c44',
      m_senior_scholar: '#282f3a',
      m_elder_sixty: '#6e5232'
    };

    const isElder = (char.age || 27) >= 60 || ['f_elder_sixty', 'm_elder_sixty'].includes(look.templateId);
    const isSenior = (char.age || 27) >= 52 || ['f_senior_warm', 'm_senior_scholar'].includes(look.templateId);

    return {
      isFemale: char.gender === 'F',
      skin: photo ? photo[3] : (char.gender === 'F' ? '#f8decb' : '#eec7ab'),
      hair: photo ? photo[2] : (isElder ? '#b4b2ae' : (isSenior ? '#6a6866' : (char.gender === 'F' ? '#33221c' : '#221d1b'))),
      longHair: photo ? (photo[5] === 'long' || photo[5] === 'scarf') : ['f_teen_fresh', 'f_refined_snob', 'f_gentle_nurse', 'f_sweet_baker'].includes(look.templateId),
      bunHair: photo ? photo[5] === 'bun' : ['f_cool_teacher', 'f_career_thirty', 'f_senior_warm', 'f_elder_sixty'].includes(look.templateId),
      top: styledTop || (photo ? photo[4] : (pal ? pal.spriteHex : (defaultTemplateOutfit[look.templateId] || '#3a5a78'))),
      inner: char.gender === 'F' ? '#faf5ee' : '#e8edf2',
      bottom: char.gender === 'F' ? '#3f3640' : '#28303b',
      hasGlasses: ['glasses_gold','glasses_black','glasses_round'].includes(acc) || NATIVE_GLASSES_TEMPLATES.has(look.templateId)
    };
  }

  function getTemplatesByGender(gender, char) {
    if (char && Number(char.age) < 18) return char.gender === 'F' ? ['f_teen_fresh','f_campus_bright'] : ['m_teen_campus'];
    if (char && char.isForeign) return getInternationalPool(char);
    const reqPrefix = String(gender || '').toUpperCase() === 'F' ? 'f_' : 'm_';
    return Object.keys(TEMPLATE_FILES).filter(k => k.startsWith(reqPrefix) && !INTL_PHOTOS[k] && !residentFaces[k]);
  }

  function clearCacheForCharacter(charId) {
    if (!charId) {
      compositeCache.clear();
      avatarImages.clear();
      pendingPortraits.clear();
      return;
    }
    const prefix = String(charId) + '|';
    Array.from(compositeCache.keys()).forEach((k) => {
      if (k.startsWith(prefix)) {
        const oldUrl = compositeCache.get(k);
        if (oldUrl) avatarImages.delete(oldUrl);
        compositeCache.delete(k);
      }
    });
    Array.from(pendingPortraits.entries()).forEach(([reqId, req]) => {
      if (req?.char?.id === charId) pendingPortraits.delete(reqId);
    });
  }

  function refreshLookForAttributes(char, opts = {}) {
    if (!char || typeof char !== 'object') return null;
    const isF = String(char.gender || '').toUpperCase() === 'F';
    const reqPrefix = isF ? 'f_' : 'm_';
    const prevLook = char.look ? Object.assign({}, char.look) : {};
    const keepManual = Boolean(prevLook._manualLocked && !opts.ignoreManual);
    if ((keepManual || (char.isForeign && !opts.ignoreManual)) && prevLook.templateId && TEMPLATE_FILES[prevLook.templateId] && prevLook.templateId.startsWith(reqPrefix) &&
      (char.isForeign ? getInternationalPool(char).includes(prevLook.templateId) : !INTL_PHOTOS[prevLook.templateId])) {
      // 保留角色的真人面孔和玩家手选的立绘；职业变动只同步配饰。
      const jobStr = String(char.job || '');
      if (jobStr.includes('医') || jobStr.includes('护士')) prevLook.acc = 'stethoscope';
      else if (prevLook.acc === 'stethoscope') delete prevLook.acc;
      char.look = prevLook;
      clearCacheForCharacter(char.id || char.name);
      return char.look;
    }
    const prevTplId = prevLook.templateId || '';
    delete prevLook._v2Resolved;
    delete prevLook.templateId;
    delete prevLook.acc;
    delete prevLook._manualLocked;
    char.look = prevLook;
    const resolved = resolveLook(char, {
      force: true,
      preferOccupation: opts.preferOccupation !== false,
      preferAttractiveness: Boolean(opts.preferAttractiveness),
      prevTemplateId: prevTplId
    });
    clearCacheForCharacter(char.id || char.name);
    return resolved;
  }

  window.PortraitEngine = {
    clearCache: () => clearCacheForCharacter(),
    clearCacheForCharacter,
    refreshLookForAttributes,
    resolveLook,
    rotateStreetPortrait,
    renderPortraitSVG,
    getAvatarCanvasImage,
    getPixelSpriteSpec,
    getTemplatesByGender,
    getStylingChoices,
    normalizeStyling,
    get ready() { return isPreloaded; }
  };
})();
