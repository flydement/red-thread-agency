(function () {
  'use strict';

  const MOOD_META = {
    affair_crisis: {
      caption: '深夜灯影 · 情感风波',
      badgeColor: '#b8252a',
      bgTone: '#1b2234'
    },
    affair_twist: {
      caption: '暖灯揭秘 · 虚惊一场',
      badgeColor: '#b56e12',
      bgTone: '#3c2519'
    },
    birth_joy: {
      caption: '晨光添丁 · 喜气盈门',
      badgeColor: '#c43b2b',
      bgTone: '#5a211b'
    },
    baby_milestone: {
      caption: '满月抓周 · 欢声笑语',
      badgeColor: '#b83227',
      bgTone: '#4f1e18'
    },
    hidden_identity: {
      caption: '半掩旧事 · 身份反转',
      badgeColor: '#6d3b8e',
      bgTone: '#261c33'
    },
    warm_anniversary: {
      caption: '临江烟火 · 岁月静好',
      badgeColor: '#2d785a',
      bgTone: '#1d3238'
    },
    finance_wave: {
      caption: '账本风波 · 理财抉择',
      badgeColor: '#a66314',
      bgTone: '#382515'
    },
    family_table: {
      caption: '家常饭桌 · 代际磨合',
      badgeColor: '#8d4b2d',
      bgTone: '#332018'
    },
    social_gossip: {
      caption: '茶摊人情 · 社交风波',
      badgeColor: '#3f5f8a',
      bgTone: '#1c283b'
    },
    festival_warm: {
      caption: '岁时佳节 · 临江奇遇',
      badgeColor: '#c4312b',
      bgTone: '#4b1a1a'
    },
    agency_spot: {
      caption: '红线招牌 · 行业突发',
      badgeColor: '#7a3b7d',
      bgTone: '#2a1a33'
    },
    wedding_arrest: {
      caption: '喜堂亮铐 · 当场抓捕',
      badgeColor: '#b81d24',
      bgTone: '#19223a'
    },
    intl_culture: { bg1: '#f2f7fa', bg2: '#dfeaf4', accent: '#2b6cb0', sub: '#c48a3a', icon: '🌍' },
    celebrity_spot: {
      caption: '聚光灯下 · 明星风云',
      badgeColor: '#c98816',
      bgTone: '#2c1e38'
    }
  };

  function resolveMood(eventOrKey) {
    if (typeof eventOrKey === 'string' && MOOD_META[eventOrKey]) return eventOrKey;
    const ev = eventOrKey || {};
    if (ev.artMood && MOOD_META[ev.artMood]) return ev.artMood;
    if (ev.category === 'finance') return 'finance_wave';
    if (ev.category === 'family') return 'family_table';
    if (ev.category === 'social') return 'social_gossip';
    if (ev.category === 'festival') return 'festival_warm';
    if (ev.category === 'agency') return 'agency_spot';
    if (ev.category === 'celebrity' || ev.requireCelebrity) return 'celebrity_spot';
    if (ev.isTwist) return 'affair_twist';
    if (ev.isAffairCrisis) return 'affair_crisis';
    if (ev.id === 'baby_full_moon_banquet' || ev.id === 'baby_first_words') return 'baby_milestone';
    if (ev.requireChildren) return 'birth_joy';
    if (ev.badge || String(ev.id || '').startsWith('id_')) return 'hidden_identity';
    return 'warm_anniversary';
  }

  function renderSVG(mood) {
    const uid = 'ea_' + mood + '_' + Math.floor(Math.random() * 10000);
    const grainDef = `
      <filter id="${uid}_grain" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="noise"/>
        <feColorMatrix type="saturate" values="0" in="noise" result="mono"/>
        <feComponentTransfer in="mono" result="soft">
          <feFuncA type="linear" slope="0.06"/>
        </feComponentTransfer>
        <feBlend in="SourceGraphic" in2="soft" mode="multiply"/>
      </filter>
    `;

    if (mood === 'wedding_arrest') {
      return `
        <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="喜堂亮铐当场抓捕彩绘插画">
          <defs>
            ${grainDef}
            <linearGradient id="${uid}_bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#1a2442"/>
              <stop offset="50%" stop-color="#3a1c2e"/>
              <stop offset="100%" stop-color="#6b1b22"/>
            </linearGradient>
            <radialGradient id="${uid}_blue" cx="0.22" cy="0.24" r="0.45">
              <stop offset="0%" stop-color="#4da3ff" stop-opacity="0.72"/>
              <stop offset="100%" stop-color="#1a2442" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="${uid}_red" cx="0.78" cy="0.24" r="0.45">
              <stop offset="0%" stop-color="#ff4d5a" stop-opacity="0.72"/>
              <stop offset="100%" stop-color="#6b1b22" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <g filter="url(#${uid}_grain)">
            <rect width="480" height="220" fill="url(#${uid}_bg)"/>
            <rect width="480" height="220" fill="url(#${uid}_blue)"/>
            <rect width="480" height="220" fill="url(#${uid}_red)"/>
            <!-- 红双喜喜字底纹 -->
            <rect x="190" y="26" width="100" height="96" rx="8" fill="#a81d24" fill-opacity="0.82" stroke="#f5d076" stroke-width="2.5"/>
            <text x="240" y="92" text-anchor="middle" font-size="52" font-weight="bold" fill="#fde3a7">囍</text>
            <!-- 喜宴红桌 -->
            <rect x="0" y="148" width="480" height="72" fill="#5e161d"/>
            <line x1="0" y1="148" x2="480" y2="148" stroke="#f2c97d" stroke-width="2.2"/>
            <!-- 亮银手铐剪影 -->
            <g stroke="#e4eef8" stroke-width="5.5" fill="none" stroke-linecap="round">
              <circle cx="196" cy="176" r="22"/>
              <circle cx="284" cy="176" r="22"/>
              <line x1="218" y1="176" x2="262" y2="176" stroke-dasharray="6 5"/>
            </g>
            <!-- 散落的红喜糖与警徽微光 -->
            <circle cx="118" cy="174" r="7" fill="#e64545" stroke="#fde3a7" stroke-width="1.5"/>
            <circle cx="366" cy="182" r="7" fill="#e64545" stroke="#fde3a7" stroke-width="1.5"/>
            <polygon points="94,54 102,44 110,54 106,66 98,66" fill="#ffd166" stroke="#fff4cc" stroke-width="1.2"/>
            <polygon points="370,54 378,44 386,54 382,66 374,66" fill="#ffd166" stroke="#fff4cc" stroke-width="1.2"/>
          </g>
        </svg>
      `;
    }

    if (mood === 'affair_crisis') {
      return `
        <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="深夜风波彩绘插画">
          <defs>
            ${grainDef}
            <linearGradient id="${uid}_bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#171d2f"/>
              <stop offset="55%" stop-color="#252c44"/>
              <stop offset="100%" stop-color="#3a2936"/>
            </linearGradient>
            <radialGradient id="${uid}_lamp" cx="0.72" cy="0.32" r="0.52">
              <stop offset="0%" stop-color="#ffd58a" stop-opacity="0.82"/>
              <stop offset="45%" stop-color="#e3924b" stop-opacity="0.32"/>
              <stop offset="100%" stop-color="#171d2f" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="${uid}_desk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#4e362c"/>
              <stop offset="100%" stop-color="#2c1d18"/>
            </linearGradient>
          </defs>
          <g filter="url(#${uid}_grain)">
            <rect width="480" height="220" fill="url(#${uid}_bg)"/>
            <!-- 雨夜窗格 -->
            <rect x="34" y="22" width="150" height="114" rx="4" fill="#101829" stroke="#535f7d" stroke-width="4"/>
            <line x1="109" y1="22" x2="109" y2="136" stroke="#535f7d" stroke-width="3"/>
            <line x1="34" y1="79" x2="184" y2="79" stroke="#535f7d" stroke-width="3"/>
            <!-- 细雨斜线与远方县城微光 -->
            <g stroke="#8fb4e8" stroke-opacity="0.35" stroke-width="1.3">
              <line x1="56" y1="30" x2="48" y2="54"/><line x1="82" y1="36" x2="72" y2="66"/>
              <line x1="130" y1="28" x2="122" y2="56"/><line x1="162" y1="44" x2="152" y2="74"/>
              <line x1="66" y1="88" x2="58" y2="122"/><line x1="146" y1="90" x2="138" y2="124"/>
            </g>
            <circle cx="74" cy="116" r="14" fill="#f7c873" fill-opacity="0.16"/>
            <circle cx="152" cy="112" r="10" fill="#e67e66" fill-opacity="0.16"/>
            <!-- 暖暗台灯与光晕 -->
            <rect width="480" height="220" fill="url(#${uid}_lamp)"/>
            <path d="M320 42 L386 42 L402 82 L304 82 Z" fill="#e8b86d" stroke="#8a5a2c" stroke-width="2"/>
            <rect x="349" y="82" width="8" height="62" fill="#6b4b38"/>
            <ellipse cx="353" cy="146" rx="28" ry="7" fill="#523728"/>
            <!-- 木桌 -->
            <rect x="0" y="146" width="480" height="74" fill="url(#${uid}_desk)"/>
            <line x1="0" y1="146" x2="480" y2="146" stroke="#825f4b" stroke-width="2"/>
            <!-- 屏幕微亮手机 -->
            <g transform="translate(214,160) rotate(-8)">
              <rect x="0" y="0" width="56" height="32" rx="5" fill="#1e2433" stroke="#7d8da8" stroke-width="1.5"/>
              <rect x="4" y="4" width="48" height="24" rx="3" fill="#9fd6ff" fill-opacity="0.72"/>
              <line x1="9" y1="12" x2="36" y2="12" stroke="#1b3a5c" stroke-width="2" stroke-linecap="round"/>
              <line x1="9" y1="19" x2="44" y2="19" stroke="#1b3a5c" stroke-width="2" stroke-linecap="round"/>
            </g>
            <!-- 两张电影票根 -->
            <g transform="translate(292,166) rotate(9)">
              <rect x="0" y="0" width="46" height="22" rx="2" fill="#f5e3c2" stroke="#b88c58" stroke-width="1"/>
              <line x1="12" y1="6" x2="38" y2="6" stroke="#b8252a" stroke-width="1.6"/>
              <line x1="12" y1="13" x2="32" y2="13" stroke="#8c6d4e" stroke-width="1.2"/>
            </g>
            <g transform="translate(306,178) rotate(-4)">
              <rect x="0" y="0" width="46" height="22" rx="2" fill="#f9ecd3" stroke="#b88c58" stroke-width="1"/>
              <line x1="10" y1="7" x2="36" y2="7" stroke="#b8252a" stroke-width="1.6"/>
              <line x1="10" y1="14" x2="28" y2="14" stroke="#8c6d4e" stroke-width="1.2"/>
            </g>
            <!-- 微凉青瓷茶杯与轻烟 -->
            <path d="M120 158 L154 158 L149 186 Q137 192 125 186 Z" fill="#cfdcd7" stroke="#6c807a" stroke-width="1.5"/>
            <ellipse cx="137" cy="158" rx="17" ry="4" fill="#8b6b43"/>
            <path d="M133 148 Q126 134 136 122 Q144 112 135 102" fill="none" stroke="#dce4f2" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }

    if (mood === 'affair_twist' || mood === 'finance_wave' || mood === 'family_table') {
      return `
        <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="暖灯惊喜反转彩绘插画">
          <defs>
            ${grainDef}
            <linearGradient id="${uid}_bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#3c2319"/>
              <stop offset="55%" stop-color="#6b3e26"/>
              <stop offset="100%" stop-color="#9e6234"/>
            </linearGradient>
            <radialGradient id="${uid}_glow" cx="0.5" cy="0.45" r="0.55">
              <stop offset="0%" stop-color="#ffe8a8" stop-opacity="0.78"/>
              <stop offset="55%" stop-color="#f2a950" stop-opacity="0.25"/>
              <stop offset="100%" stop-color="#3c2319" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <g filter="url(#${uid}_grain)">
            <rect width="480" height="220" fill="url(#${uid}_bg)"/>
            <rect width="480" height="220" fill="url(#${uid}_glow)"/>
            <!-- 桌面 -->
            <rect x="0" y="144" width="480" height="76" fill="#593522"/>
            <line x1="0" y1="144" x2="480" y2="144" stroke="#b9834e" stroke-width="2"/>
            <!-- 红丝带礼盒 -->
            <rect x="172" y="96" width="112" height="72" rx="6" fill="#f7e7cb" stroke="#b58148" stroke-width="2"/>
            <rect x="166" y="84" width="124" height="20" rx="5" fill="#fbf0da" stroke="#b58148" stroke-width="2"/>
            <rect x="220" y="84" width="16" height="84" fill="#c83232"/>
            <rect x="172" y="124" width="112" height="14" fill="#c83232"/>
            <path d="M228 84 C206 58, 188 78, 224 84 C246 58, 266 78, 232 84" fill="#d93f3f" stroke="#8f1e1e" stroke-width="1.5"/>
            <!-- 手写信封 -->
            <g transform="translate(310,136) rotate(-7)">
              <rect x="0" y="0" width="84" height="52" rx="4" fill="#fff6e6" stroke="#c2955e" stroke-width="1.6"/>
              <path d="M2 4 L42 30 L82 4" fill="none" stroke="#c2955e" stroke-width="1.5"/>
              <circle cx="42" cy="28" r="6" fill="#c83232"/>
            </g>
            <!-- 飘散桂花与微光 -->
            <g fill="#ffe699" fill-opacity="0.85">
              <circle cx="96" cy="54" r="3.5"/><circle cx="122" cy="82" r="2.5"/><circle cx="364" cy="56" r="4"/>
              <circle cx="394" cy="90" r="2.8"/><circle cx="144" cy="40" r="2.2"/><circle cx="328" cy="42" r="2.6"/>
            </g>
          </g>
        </svg>
      `;
    }

    if (mood === 'festival_warm') {
      const lantern = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><path d="M0 -30 V-18" stroke="#f3c969" stroke-width="2"/><rect x="-9" y="-20" width="18" height="5" rx="2" fill="#e0a83c"/><ellipse cx="0" cy="2" rx="22" ry="18" fill="#e23b2e" stroke="#8f1a14" stroke-width="1.5"/><path d="M-9 -14 Q-15 2 -9 18 M0 -16 V20 M9 -14 Q15 2 9 18" fill="none" stroke="#ffb27a" stroke-width="1.2"/><rect x="-9" y="19" width="18" height="5" rx="2" fill="#e0a83c"/><path d="M-4 24 V38 M0 24 V42 M4 24 V38" stroke="#f3c969" stroke-width="1.6"/></g>`;
      return `
        <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="古街节庆灯会彩绘插画">
          <defs>
            ${grainDef}
            <linearGradient id="${uid}_bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#33204d"/><stop offset="60%" stop-color="#a2433f"/><stop offset="100%" stop-color="#e79a57"/>
            </linearGradient>
          </defs>
          <g filter="url(#${uid}_grain)">
            <rect width="480" height="220" fill="url(#${uid}_bg)"/>
            <circle cx="398" cy="44" r="20" fill="#fff0c4" fill-opacity="0.92"/>
            <!-- 两侧古街屋檐 -->
            <path d="M0 96 L22 104 L112 104 L142 90 L132 116 L0 116 Z M480 96 L458 104 L368 104 L338 90 L348 116 L480 116 Z" fill="#2c1a22"/>
            <path d="M0 116 H122 V190 H0 Z M358 116 H480 V190 H358 Z" fill="#5b2c28"/>
            <path d="M16 130 H50 V162 H16 Z M66 130 H100 V162 H66 Z M380 130 H414 V162 H380 Z M430 130 H464 V162 H430 Z" fill="#ffd27a" stroke="#3a1c1a" stroke-width="3"/>
            <path d="M0 190 H480 V220 H0 Z" fill="#4a2a2a"/>
            <!-- 姻缘树与红绸 -->
            <path d="M232 192 Q238 150 230 120 L250 120 Q244 152 252 192 Z" fill="#5a3520"/>
            <path d="M176 112 Q170 78 206 74 Q220 48 250 60 Q288 52 294 82 Q318 98 296 120 Q240 138 176 112 Z" fill="#3f6b45"/>
            <path d="M196 112 V142 M214 118 V152 M266 118 V150 M284 112 V140" stroke="#e8402f" stroke-width="5" stroke-linecap="round"/>
            <!-- 灯绳与灯笼 -->
            <path d="M0 22 Q120 58 240 26 Q360 58 480 22" fill="none" stroke="#f3c969" stroke-width="2"/>
            ${lantern(70, 68, 0.9)}${lantern(150, 74, 0.7)}${lantern(330, 74, 0.7)}${lantern(424, 92, 0.6)}
            <!-- 糖画摊 -->
            <path d="M306 164 H346 V192 H306 Z" fill="#b8763a" stroke="#6b3d1a" stroke-width="2"/>
            <path d="M298 154 H354 L346 166 H306 Z" fill="#f2e2bd" stroke="#6b3d1a" stroke-width="1.5"/>
          </g>
        </svg>
      `;
    }

    if (mood === 'celebrity_spot') {
      return `
        <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="聚光灯舞台彩绘插画">
          <defs>
            ${grainDef}
            <linearGradient id="${uid}_bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#1d1630"/><stop offset="100%" stop-color="#4c2a55"/>
            </linearGradient>
          </defs>
          <g filter="url(#${uid}_grain)">
            <rect width="480" height="220" fill="url(#${uid}_bg)"/>
            <path d="M92 0 L176 178 H304 L132 0 Z M388 0 L304 178 H176 L348 0 Z" fill="#ffe7a8" fill-opacity="0.26"/>
            <ellipse cx="240" cy="180" rx="112" ry="17" fill="#ffe7a8" fill-opacity="0.5"/>
            <!-- 红幕 -->
            <path d="M0 0 H76 Q58 100 84 200 H0 Z M480 0 H404 Q422 100 396 200 H480 Z" fill="#a3202a"/>
            <path d="M22 0 Q12 100 26 200 M50 0 Q38 100 56 200 M458 0 Q468 100 454 200 M430 0 Q442 100 424 200" fill="none" stroke="#6d1219" stroke-width="4"/>
            <!-- 立式话筒 -->
            <path d="M240 104 V176 M216 180 H264" stroke="#d9d3e2" stroke-width="5" stroke-linecap="round"/>
            <rect x="227" y="62" width="26" height="44" rx="13" fill="#cfc7dc" stroke="#5e5570" stroke-width="2.5"/>
            <path d="M228 76 H252 M228 84 H252 M228 92 H252" stroke="#5e5570" stroke-width="2"/>
            <!-- 星星与镜头闪光 -->
            <path d="M240 14 L246 30 L263 30 L249 40 L254 56 L240 46 L226 56 L231 40 L217 30 L234 30 Z" fill="#ffd25e"/>
            <g fill="#fff6d2"><circle cx="150" cy="58" r="3"/><circle cx="330" cy="58" r="3"/><circle cx="172" cy="112" r="2.5"/><circle cx="310" cy="112" r="2.5"/></g>
            <path d="M0 200 H480 V220 H0 Z" fill="#241a33"/>
            <path d="M118 220 V204 H154 V220 Z M326 220 V204 H362 V220 Z" fill="#0f0b17"/>
            <circle cx="136" cy="211" r="5" fill="#fff"/><circle cx="344" cy="211" r="5" fill="#fff"/>
          </g>
        </svg>
      `;
    }

    if (mood === 'birth_joy') {
      return `
        <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="添丁之喜彩绘插画">
          <defs>
            ${grainDef}
            <linearGradient id="${uid}_bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f7d3a8"/>
              <stop offset="50%" stop-color="#f2a988"/>
              <stop offset="100%" stop-color="#c95b48"/>
            </linearGradient>
            <radialGradient id="${uid}_sun" cx="0.24" cy="0.22" r="0.52">
              <stop offset="0%" stop-color="#fff8dc" stop-opacity="0.92"/>
              <stop offset="60%" stop-color="#ffd599" stop-opacity="0.32"/>
              <stop offset="100%" stop-color="#f2a988" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <g filter="url(#${uid}_grain)">
            <rect width="480" height="220" fill="url(#${uid}_bg)"/>
            <rect width="480" height="220" fill="url(#${uid}_sun)"/>
            <!-- 柔和祥云 -->
            <path d="M40 58 Q62 42 86 56 Q104 44 126 58 Q112 72 82 70 Q56 72 40 58 Z" fill="#fff6e8" fill-opacity="0.55"/>
            <path d="M350 48 Q372 34 396 46 Q418 36 438 50 Q422 64 392 62 Q364 64 350 48 Z" fill="#fff6e8" fill-opacity="0.5"/>
            <!-- 竹编小摇篮与暖红喜被 -->
            <path d="M138 148 Q240 206 342 148" fill="none" stroke="#7d4a2a" stroke-width="7" stroke-linecap="round"/>
            <path d="M150 116 L330 116 L312 162 Q240 184 168 162 Z" fill="#d99d5b" stroke="#855029" stroke-width="2.5"/>
            <path d="M168 118 Q240 88 312 118 L302 152 Q240 172 178 152 Z" fill="#d94436" stroke="#962219" stroke-width="2"/>
            <!-- 宝宝甜睡小脸与金线帽檐 -->
            <circle cx="240" cy="112" r="24" fill="#ffe2c8" stroke="#c48c6a" stroke-width="1.5"/>
            <path d="M216 108 Q240 84 264 108" fill="#e6b045" stroke="#a67218" stroke-width="1.5"/>
            <path d="M230 114 Q234 118 238 114" fill="none" stroke="#6e4532" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M244 114 Q248 118 252 114" fill="none" stroke="#6e4532" stroke-width="1.8" stroke-linecap="round"/>
            <circle cx="226" cy="120" r="3.5" fill="#f08c84" fill-opacity="0.55"/>
            <circle cx="254" cy="120" r="3.5" fill="#f08c84" fill-opacity="0.55"/>
            <path d="M236 123 Q240 127 244 123" fill="none" stroke="#a8483c" stroke-width="1.6" stroke-linecap="round"/>
            <!-- 一篮红鸡蛋 -->
            <g transform="translate(362,138)">
              <ellipse cx="26" cy="24" rx="12" ry="15" fill="#c82829" stroke="#7d1515" stroke-width="1.2"/>
              <ellipse cx="44" cy="22" rx="12" ry="15" fill="#d9382e" stroke="#7d1515" stroke-width="1.2"/>
              <ellipse cx="35" cy="16" rx="11" ry="14" fill="#e64a35" stroke="#7d1515" stroke-width="1.2"/>
              <path d="M8 28 L64 28 L56 48 L16 48 Z" fill="#b87e42" stroke="#73481e" stroke-width="1.8"/>
            </g>
            <!-- 金星喜气点缀 -->
            <g fill="#fff5cc">
              <circle cx="116" cy="96" r="3"/><circle cx="356" cy="86" r="3.5"/><circle cx="288" cy="64" r="2.5"/>
            </g>
          </g>
        </svg>
      `;
    }

    if (mood === 'baby_milestone') {
      return `
        <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="满月抓周彩绘插画">
          <defs>
            ${grainDef}
            <linearGradient id="${uid}_bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#8c1d18"/>
              <stop offset="55%" stop-color="#b82921"/>
              <stop offset="100%" stop-color="#d94f30"/>
            </linearGradient>
          </defs>
          <g filter="url(#${uid}_grain)">
            <rect width="480" height="220" fill="url(#${uid}_bg)"/>
            <!-- 描金喜绸边框 -->
            <rect x="14" y="14" width="452" height="192" rx="10" fill="none" stroke="#f5d076" stroke-width="2.5" stroke-dasharray="8 4"/>
            <!-- 抓周红锦圆台 -->
            <ellipse cx="240" cy="154" rx="176" ry="44" fill="#f7e7c4" stroke="#d9a54c" stroke-width="3"/>
            <!-- 小拨浪鼓 -->
            <g transform="translate(118,108) rotate(-18)">
              <rect x="16" y="34" width="7" height="44" rx="3" fill="#8f5428"/>
              <circle cx="20" cy="20" r="20" fill="#f2c45a" stroke="#a6681c" stroke-width="2.5"/>
              <circle cx="20" cy="20" r="12" fill="#d9362b"/>
              <line x1="0" y1="20" x2="-10" y2="30" stroke="#7d4a22" stroke-width="1.5"/>
              <circle cx="-10" cy="30" r="4" fill="#c82829"/>
              <line x1="40" y1="20" x2="50" y2="30" stroke="#7d4a22" stroke-width="1.5"/>
              <circle cx="50" cy="30" r="4" fill="#c82829"/>
            </g>
            <!-- 木算盘 -->
            <g transform="translate(194,118)">
              <rect x="0" y="0" width="92" height="52" rx="4" fill="#6e3f21" stroke="#3d200e" stroke-width="2.5"/>
              <rect x="6" y="6" width="80" height="40" fill="#f5e6c8"/>
              <line x1="6" y1="20" x2="86" y2="20" stroke="#6e3f21" stroke-width="3"/>
              <g fill="#b86b2b">
                <circle cx="22" cy="13" r="4.5"/><circle cx="42" cy="13" r="4.5"/><circle cx="62" cy="13" r="4.5"/>
                <circle cx="22" cy="30" r="4.5"/><circle cx="22" cy="39" r="4.5"/>
                <circle cx="42" cy="30" r="4.5"/><circle cx="62" cy="39" r="4.5"/>
              </g>
            </g>
            <!-- 毛笔与书卷 -->
            <g transform="translate(310,112) rotate(12)">
              <rect x="0" y="24" width="74" height="9" rx="4" fill="#c79554" stroke="#754c1e" stroke-width="1.5"/>
              <path d="M74 24 Q92 28.5 74 33 Z" fill="#2b2422"/>
            </g>
            <!-- 顶部双喜灯笼 -->
            <circle cx="88" cy="52" r="18" fill="#f2b84b" stroke="#8c1d18" stroke-width="2"/>
            <circle cx="392" cy="52" r="18" fill="#f2b84b" stroke="#8c1d18" stroke-width="2"/>
          </g>
        </svg>
      `;
    }

    if (mood === 'hidden_identity' || mood === 'agency_spot' || mood === 'social_gossip') {
      return `
        <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="隐藏身份反转彩绘插画">
          <defs>
            ${grainDef}
            <linearGradient id="${uid}_bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#221933"/>
              <stop offset="55%" stop-color="#3c2a54"/>
              <stop offset="100%" stop-color="#5c3b5c"/>
            </linearGradient>
            <linearGradient id="${uid}_beam" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#ffe79e" stop-opacity="0.72"/>
              <stop offset="100%" stop-color="#ffe79e" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <g filter="url(#${uid}_grain)">
            <rect width="480" height="220" fill="url(#${uid}_bg)"/>
            <!-- 半掩木门透出的金色光线 -->
            <polygon points="154,18 228,18 358,220 120,220" fill="url(#${uid}_beam)"/>
            <rect x="52" y="18" width="104" height="202" fill="#3a261e" stroke="#6e4b3a" stroke-width="3"/>
            <circle cx="140" cy="122" r="5" fill="#e6b85c"/>
            <!-- 房产红本与奖状/老相册剪影 -->
            <g transform="translate(232,96) rotate(-6)">
              <rect x="0" y="0" width="68" height="90" rx="5" fill="#a82428" stroke="#f0c869" stroke-width="2"/>
              <circle cx="34" cy="34" r="12" fill="none" stroke="#f0c869" stroke-width="2"/>
              <line x1="16" y1="62" x2="52" y2="62" stroke="#f0c869" stroke-width="2"/>
              <line x1="22" y1="72" x2="46" y2="72" stroke="#f0c869" stroke-width="1.5"/>
            </g>
            <g transform="translate(316,112) rotate(8)">
              <rect x="0" y="0" width="88" height="64" rx="4" fill="#f7ebd2" stroke="#b8925a" stroke-width="2"/>
              <rect x="10" y="10" width="32" height="36" fill="#7a6855" fill-opacity="0.45"/>
              <line x1="48" y1="18" x2="78" y2="18" stroke="#8c6d4e" stroke-width="2"/>
              <line x1="48" y1="28" x2="74" y2="28" stroke="#8c6d4e" stroke-width="1.6"/>
              <line x1="48" y1="38" x2="70" y2="38" stroke="#8c6d4e" stroke-width="1.6"/>
            </g>
            <!-- 星光点缀 -->
            <g fill="#ffe89c">
              <circle cx="204" cy="56" r="3"/><circle cx="288" cy="48" r="2.5"/><circle cx="404" cy="64" r="3.2"/>
            </g>
          </g>
        </svg>
      `;
    }

    // warm_anniversary (default)
    return `
      <svg viewBox="0 0 480 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="临江恩爱日常彩绘插画">
        <defs>
          ${grainDef}
          <linearGradient id="${uid}_bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#223548"/>
            <stop offset="55%" stop-color="#5a5368"/>
            <stop offset="100%" stop-color="#d68b67"/>
          </linearGradient>
        </defs>
        <g filter="url(#${uid}_grain)">
          <rect width="480" height="220" fill="url(#${uid}_bg)"/>
          <!-- 远山与江面晚霞倒影 -->
          <path d="M0 132 Q95 96 196 124 Q310 92 480 128 L480 150 L0 150 Z" fill="#3a4559" fill-opacity="0.72"/>
          <rect x="0" y="148" width="480" height="72" fill="#2c4454"/>
          <g stroke="#f7be7c" stroke-opacity="0.45" stroke-width="2.5" stroke-linecap="round">
            <line x1="88" y1="166" x2="156" y2="166"/><line x1="210" y1="176" x2="296" y2="176"/>
            <line x1="330" y1="164" x2="404" y2="164"/><line x1="140" y1="192" x2="220" y2="192"/>
          </g>
          <!-- 两盏临江红灯笼 -->
          <line x1="112" y1="0" x2="112" y2="38" stroke="#f5d076" stroke-width="2"/>
          <ellipse cx="112" cy="58" rx="22" ry="26" fill="#d4362c" stroke="#f5d076" stroke-width="2"/>
          <line x1="368" y1="0" x2="368" y2="32" stroke="#f5d076" stroke-width="2"/>
          <ellipse cx="368" cy="52" rx="20" ry="24" fill="#d4362c" stroke="#f5d076" stroke-width="2"/>
          <!-- 两碗热气桂花糖水 -->
          <g transform="translate(158,154)">
            <path d="M0 16 L66 16 Q58 46 33 46 Q8 46 0 16 Z" fill="#f5ede0" stroke="#7d644d" stroke-width="2"/>
            <ellipse cx="33" cy="16" rx="33" ry="6" fill="#e6b05c"/>
            <path d="M24 6 Q18 -6 28 -16" fill="none" stroke="#fff2d6" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round"/>
          </g>
          <g transform="translate(256,154)">
            <path d="M0 16 L66 16 Q58 46 33 46 Q8 46 0 16 Z" fill="#f5ede0" stroke="#7d644d" stroke-width="2"/>
            <ellipse cx="33" cy="16" rx="33" ry="6" fill="#e6b05c"/>
            <path d="M38 6 Q44 -6 34 -16" fill="none" stroke="#fff2d6" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round"/>
          </g>
        </g>
      </svg>
    `;
  }

  function renderBanner(eventOrKey, customCaption = '') {
    const mood = resolveMood(eventOrKey);
    const meta = MOOD_META[mood] || MOOD_META.warm_anniversary;
    const cap = (typeof customCaption === 'string' && customCaption)
      ? customCaption
      : ((customCaption && typeof customCaption === 'object' && customCaption.title) ? customCaption.title : meta.caption);
    return `
      <div class="event-art-frame mood-${mood}">
        <div class="event-art-canvas">${renderSVG(mood)}</div>
        <span class="event-art-badge" style="background:${meta.badgeColor};">${cap}</span>
      </div>
    `;
  }

  window.EventArt = {
    resolveMood,
    renderBanner,
    renderEventArt: renderBanner
  };
})();
