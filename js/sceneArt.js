'use strict';

/* ==========================================================================
   《红线事务所》32-Bit HD-2D 高清像素街景与全景地图烘焙引擎 (sceneArt.js)
   - 与 assets/scenes/{teachers,industrial,station}.jpg (1280x720) 风格完全统一
   - 在 640x360 精细像素网格上逐砖逐瓦烘焙：石板裂纹苔藓、樟木地板纹理、青瓦屋檐、
     多层次榕树树冠与斑驳树影、斜射体积光、鱼摊水波、红伞相亲角、百花骑楼与茶室麻将桌
   ========================================================================== */

(function () {
  const SW = 640;
  const SH = 360;
  const bakedCache = new Map();

  // 确定性伪随机数，保证每块青石板与树叶纹理固定不闪烁
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shadeHex(hex, delta) {
    const c = hex.replace('#', '');
    const n = parseInt(c, 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + delta));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + delta));
    const b = Math.max(0, Math.min(255, (n & 255) + delta));
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  // 1. 精细青石板/庭院方砖铺地（带砖缝高光、风化暗斑与青苔）
  function drawStoneCourtyard(ctx, x0, y0, w, h, tw, th, baseColors, mossRate, seed) {
    const rng = mulberry32(seed || 101);
    ctx.fillStyle = '#5e564c';
    ctx.fillRect(x0, y0, w, h);

    const rows = Math.ceil(h / th);
    for (let r = 0; r < rows; r++) {
      const py = y0 + r * th;
      const offset = (r % 2) * Math.floor(tw / 2);
      const cols = Math.ceil((w + tw) / tw);
      for (let c = -1; c < cols; c++) {
        const px = x0 + c * tw + offset;
        const dx = Math.max(x0, px);
        const dw = Math.min(x0 + w, px + tw - 1) - dx;
        const dh = Math.min(y0 + h, py + th - 1) - py;
        if (dw <= 1 || dh <= 1) continue;

        const base = baseColors[Math.floor(rng() * baseColors.length)];
        const jitter = Math.floor((rng() - 0.5) * 14);
        ctx.fillStyle = shadeHex(base, jitter);
        ctx.fillRect(dx, py, dw, dh);

        // 左上受光倒角高光 & 右下暗部
        ctx.fillStyle = shadeHex(base, jitter + 14);
        ctx.fillRect(dx, py, dw, 1);
        ctx.fillRect(dx, py, 1, dh);
        ctx.fillStyle = shadeHex(base, jitter - 16);
        ctx.fillRect(dx, py + dh - 1, dw, 1);

        // 随机石面肌理噪点与细裂纹
        if (rng() < 0.35 && dw > 8) {
          ctx.fillStyle = shadeHex(base, jitter - 10);
          const cx = dx + 3 + Math.floor(rng() * (dw - 6));
          const cy = py + 3 + Math.floor(rng() * Math.max(1, dh - 5));
          ctx.fillRect(cx, cy, 3, 1);
          ctx.fillRect(cx + 2, cy + 1, 2, 1);
        }

        // 石缝小青苔
        if (rng() < mossRate) {
          ctx.fillStyle = rng() < 0.5 ? '#5c7d47' : '#739454';
          ctx.fillRect(dx + Math.floor(rng() * Math.max(1, dw - 3)), py + dh - 1, 3, 2);
        }
      }
    }
  }

  // 2. 精细樟木企口地板（逐条木纹、木节与清漆光泽）
  function drawWoodFloor(ctx, x0, y0, w, h, baseHex, seed) {
    const rng = mulberry32(seed || 202);
    const ph = 11;
    const pw = 54;
    for (let y = y0, row = 0; y < y0 + h; y += ph, row++) {
      const off = (row % 3) * 18;
      for (let x = x0 - off; x < x0 + w; x += pw) {
        const dx = Math.max(x0, x);
        const dw = Math.min(x0 + w, x + pw - 1) - dx;
        const dh = Math.min(y0 + h, y + ph - 1) - y;
        if (dw <= 0 || dh <= 0) continue;

        const tone = Math.floor((rng() - 0.5) * 16);
        ctx.fillStyle = shadeHex(baseHex, tone);
        ctx.fillRect(dx, y, dw, dh);
        ctx.fillStyle = shadeHex(baseHex, tone + 12);
        ctx.fillRect(dx, y, dw, 1);
        ctx.fillStyle = shadeHex(baseHex, tone - 22);
        ctx.fillRect(dx, y + dh, dw, 1);
        if (x + pw - 1 < x0 + w) ctx.fillRect(x + pw - 1, y, 1, dh);

        // 木纹细丝
        ctx.fillStyle = shadeHex(baseHex, tone - 9);
        ctx.fillRect(dx + 4, y + 4, Math.max(2, dw - 10), 1);
        if (rng() < 0.25 && dw > 16) {
          ctx.fillRect(dx + 10, y + 7, Math.max(2, dw - 22), 1);
        }
      }
    }
  }

  // 3. 复古红砖/青砖墙面（错缝砌筑 + 灰缝 + 旧墙斑驳）
  function drawBrickFacade(ctx, x0, y0, w, h, baseHex, seed) {
    const rng = mulberry32(seed || 303);
    ctx.fillStyle = shadeHex(baseHex, -26);
    ctx.fillRect(x0, y0, w, h);
    const bh = 6, bw = 13;
    for (let y = y0, r = 0; y < y0 + h; y += bh, r++) {
      const off = (r % 2) * 6;
      for (let x = x0 - off; x < x0 + w; x += bw) {
        const dx = Math.max(x0, x);
        const dw = Math.min(x0 + w, x + bw - 1) - dx;
        const dh = Math.min(y0 + h, y + bh - 1) - y;
        if (dw <= 1 || dh <= 1) continue;
        const j = Math.floor((rng() - 0.5) * 22);
        ctx.fillStyle = shadeHex(baseHex, j);
        ctx.fillRect(dx, y, dw, dh);
        ctx.fillStyle = shadeHex(baseHex, j + 12);
        ctx.fillRect(dx, y, dw, 1);
      }
    }
  }

  // 4. 中式小青瓦/琉璃瓦屋檐（带瓦垄立体阴影）
  function drawTiledRoof(ctx, x0, y0, w, h, baseHex) {
    ctx.fillStyle = shadeHex(baseHex, -25);
    ctx.fillRect(x0, y0, w, h);
    for (let x = x0; x < x0 + w; x += 7) {
      ctx.fillStyle = baseHex;
      ctx.fillRect(x, y0, 5, h - 2);
      ctx.fillStyle = shadeHex(baseHex, 18);
      ctx.fillRect(x + 1, y0, 2, h - 3);
      ctx.fillStyle = shadeHex(baseHex, -32);
      ctx.fillRect(x + 5, y0, 2, h);
      // 檐口滴水瓦当
      ctx.fillStyle = shadeHex(baseHex, 24);
      ctx.fillRect(x + 1, y0 + h - 3, 4, 2);
    }
    // 屋檐投射到墙面的阴影
    ctx.fillStyle = 'rgba(20, 14, 12, 0.32)';
    ctx.fillRect(x0 + 2, y0 + h, w - 2, 6);
  }

  // 5. 条纹遮阳布篷
  function drawStripedAwning(ctx, x0, y0, w, h, c1, c2) {
    const sw = 10;
    for (let x = x0, i = 0; x < x0 + w; x += sw, i++) {
      const dw = Math.min(sw, x0 + w - x);
      const col = i % 2 === 0 ? c1 : c2;
      ctx.fillStyle = col;
      ctx.fillRect(x, y0, dw, h - 3);
      ctx.fillStyle = shadeHex(col, 18);
      ctx.fillRect(x, y0, dw, 4);
      ctx.fillStyle = shadeHex(col, -18);
      ctx.fillRect(x + 1, y0 + h - 3, Math.max(1, dw - 2), 3);
    }
    ctx.fillStyle = 'rgba(18, 14, 12, 0.26)';
    ctx.fillRect(x0 + 3, y0 + h, w - 3, 8);
  }

  // 6. 多层次南方大榕树/桂花树（含树干根须、5层受光树冠、地面斑驳投影）
  function drawSouthernTree(ctx, cx, baseY, scale, withRibbons, withOsmanthus, seed) {
    const rng = mulberry32(seed || 404);
    const s = scale || 1;

    // 地面斑驳树影
    ctx.fillStyle = 'rgba(26, 22, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 12 * s, baseY + 4, 48 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 14; i++) {
      const sx = cx - 36 * s + rng() * 88 * s;
      const sy = baseY - 6 * s + rng() * 22 * s;
      ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(8 * s), Math.round(4 * s));
    }

    // 树干与气根
    ctx.fillStyle = '#4e3628';
    ctx.fillRect(Math.round(cx - 8 * s), Math.round(baseY - 46 * s), Math.round(16 * s), Math.round(46 * s));
    ctx.fillStyle = '#694a37';
    ctx.fillRect(Math.round(cx - 6 * s), Math.round(baseY - 44 * s), Math.round(6 * s), Math.round(44 * s));
    ctx.fillStyle = '#3b271c';
    ctx.fillRect(Math.round(cx - 12 * s), Math.round(baseY - 8 * s), Math.round(24 * s), Math.round(8 * s));

    if (withRibbons) {
      // 古榕树气根与祈福红丝带
      [-22, -13, 14, 24].forEach((dx, idx) => {
        ctx.fillStyle = '#573d2e';
        ctx.fillRect(Math.round(cx + dx * s), Math.round(baseY - 44 * s), 2, Math.round(26 * s));
        ctx.fillStyle = '#d62828';
        ctx.fillRect(Math.round(cx + (dx + 3) * s), Math.round(baseY - 42 * s), 3, Math.round((14 + (idx % 2) * 5) * s));
        ctx.fillStyle = '#f5c85c';
        ctx.fillRect(Math.round(cx + (dx + 3) * s), Math.round(baseY - 42 * s), 3, 2);
      });
    }

    // 5层体积树冠团簇
    const blobs = [
      [-28, -54, 26], [26, -52, 25], [0, -68, 32], [-18, -68, 24], [18, -66, 24],
      [-34, -44, 18], [34, -44, 18], [0, -50, 28]
    ];
    const leafShades = ['#1f402e', '#2e5c3e', '#457a4c', '#689e5b', '#93bf6e'];

    leafShades.forEach((col, layerIdx) => {
      ctx.fillStyle = col;
      const shrink = layerIdx * 3.5;
      const offX = -layerIdx * 1.6;
      const offY = -layerIdx * 1.8;
      blobs.forEach(([bx, by, br]) => {
        const r = Math.max(4, (br - shrink) * s);
        ctx.beginPath();
        ctx.arc(cx + (bx + offX) * s, baseY + (by + offY) * s, r, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    // 金桂花簇点缀
    if (withOsmanthus) {
      for (let i = 0; i < 36; i++) {
        const ang = rng() * Math.PI * 2;
        const dist = rng() * 38 * s;
        const fx = Math.round(cx + Math.cos(ang) * dist);
        const fy = Math.round(baseY - 58 * s + Math.sin(ang) * dist * 0.65);
        ctx.fillStyle = i % 2 === 0 ? '#f4c542' : '#ffd966';
        ctx.fillRect(fx, fy, 3, 2);
      }
    }
  }

  // 7. 喜庆宫灯与暖光晕
  function drawSilkLantern(ctx, cx, cy, glowAlpha) {
    if (glowAlpha > 0) {
      const g = ctx.createRadialGradient(cx, cy + 7, 2, cx, cy + 7, 34);
      g.addColorStop(0, `rgba(255, 206, 108, ${glowAlpha})`);
      g.addColorStop(1, 'rgba(255, 206, 108, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 35, cy - 28, 70, 70);
    }
    ctx.fillStyle = '#3d281e';
    ctx.fillRect(cx, cy - 8, 2, 8);
    ctx.fillStyle = '#c82829';
    ctx.beginPath();
    ctx.ellipse(cx + 1, cy + 7, 9, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f25c54';
    ctx.fillRect(cx - 3, cy + 3, 7, 8);
    ctx.fillStyle = '#ffdf85';
    ctx.fillRect(cx - 1, cy + 4, 4, 6);
    ctx.fillStyle = '#d9a74a';
    ctx.fillRect(cx - 4, cy - 1, 10, 2);
    ctx.fillRect(cx - 4, cy + 14, 10, 2);
    ctx.fillStyle = '#c82829';
    ctx.fillRect(cx, cy + 16, 2, 6);
  }

  // ====================== 场景1：红线事务所室内 (shop) ======================
  function bakeShopInterior(shopTier) {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');

    // 墙面：上半暖宣暗纹墙面 + 顶梁椽木 + 下半樟木护墙裙板
    ctx.fillStyle = shopTier >= 2 ? '#eadbc5' : '#e2d1b8';
    ctx.fillRect(0, 0, SW, 148);
    for (let wy = 18; wy < 106; wy += 14) {
      ctx.fillStyle = 'rgba(130, 96, 66, 0.06)';
      ctx.fillRect(0, wy, SW, 1);
    }
    for (let wx = 20; wx < SW; wx += 40) {
      ctx.fillStyle = 'rgba(130, 96, 66, 0.05)';
      ctx.fillRect(wx, 14, 2, 92);
    }
    const wg = ctx.createLinearGradient(0, 0, 0, 148);
    wg.addColorStop(0, 'rgba(56, 34, 20, 0.22)');
    wg.addColorStop(1, 'rgba(56, 34, 20, 0.03)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, SW, 148);

    // 顶角木梁与雕花椽头
    ctx.fillStyle = '#472b1d';
    ctx.fillRect(0, 0, SW, 16);
    for (let rx = 16; rx < SW; rx += 48) {
      ctx.fillStyle = '#633d2a';
      ctx.fillRect(rx, 4, 14, 12);
      ctx.fillStyle = '#d4a650';
      ctx.fillRect(rx + 4, 8, 6, 3);
    }

    // 墙面锦旗与喜联装饰（增添老街婚介所真实烟火气）
    [[232, 42], [396, 42]].forEach(([cx, cy]) => {
      ctx.fillStyle = '#b32025';
      ctx.fillRect(cx, cy, 12, 58);
      ctx.fillStyle = '#e6b85c';
      ctx.fillRect(cx, cy, 12, 3);
      ctx.fillRect(cx, cy + 55, 12, 3);
      for (let ty = cy + 9; ty < cy + 50; ty += 9) {
        ctx.fillStyle = '#f5d98e';
        ctx.fillRect(cx + 4, ty, 4, 5);
      }
    });
    // 右墙谢媒红锦旗 + 窗边青瓷绿植盆栽
    ctx.fillStyle = '#a91d22';
    ctx.beginPath();
    ctx.moveTo(506, 32); ctx.lineTo(542, 32); ctx.lineTo(542, 68); ctx.lineTo(524, 78); ctx.lineTo(506, 68);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f0c45d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#6b4430';
    ctx.fillRect(0, 106, SW, 42);
    for (let x = 0; x < SW; x += 16) {
      ctx.fillStyle = '#573625';
      ctx.fillRect(x, 108, 2, 38);
      ctx.fillStyle = '#7c513a';
      ctx.fillRect(x + 2, 108, 1, 38);
    }
    ctx.fillStyle = '#3d2519';
    ctx.fillRect(0, 146, SW, 5);

    // 樟木企口地板
    drawWoodFloor(ctx, 0, 151, SW, SH - 151, shopTier >= 2 ? '#b88556' : '#a8784c', 881);
    // 墙根环境遮蔽阴影
    const fg = ctx.createLinearGradient(0, 151, 0, 168);
    fg.addColorStop(0, 'rgba(28, 16, 10, 0.36)');
    fg.addColorStop(1, 'rgba(28, 16, 10, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 151, SW, 18);

    // 迎客织锦红地毯（带金色回纹边）
    ctx.fillStyle = '#7a1619';
    ctx.fillRect(266, 182, 108, 178);
    ctx.fillStyle = '#b32025';
    ctx.fillRect(270, 184, 100, 176);
    ctx.strokeStyle = '#dfae52';
    ctx.lineWidth = 2;
    ctx.strokeRect(275, 188, 90, 168);

    // 两扇木格花窗（透出街巷翠色与午后光束）
    [168, 416].forEach((wx) => {
      ctx.fillStyle = '#4a2e1f';
      ctx.fillRect(wx, 30, 56, 66);
      ctx.fillStyle = '#a8d5ba';
      ctx.fillRect(wx + 4, 34, 48, 58);
      ctx.fillStyle = '#6ca177';
      ctx.fillRect(wx + 4, 64, 48, 28);
      // 窗棂花格
      ctx.fillStyle = '#5c3926';
      ctx.fillRect(wx + 27, 34, 3, 58);
      ctx.fillRect(wx + 4, 52, 48, 3);
      ctx.fillRect(wx + 4, 72, 48, 3);
    });

    // 核心物件1：正中墙面「红线牵线软木板」与牌匾
    if (shopTier >= 2) {
      ctx.fillStyle = '#291914';
      ctx.fillRect(268, 14, 104, 20);
      ctx.strokeStyle = '#e0b254';
      ctx.lineWidth = 2;
      ctx.strokeRect(270, 16, 100, 16);
    }
    ctx.fillStyle = '#4c2e1d';
    ctx.fillRect(252, 38, 136, 76);
    ctx.fillStyle = '#c48b52';
    ctx.fillRect(258, 44, 124, 64);
    // 软木板上的拍立得小相片与交织红绳
    const pins = [[268, 52, '#e8c2b0'], [296, 56, '#b5cde0'], [326, 50, '#ebd4b7'], [352, 55, '#d6b8c4'], [282, 80, '#c8d9c5'], [338, 80, '#e3c8b8']];
    pins.forEach(([px, py, col]) => {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(px + 1, py + 2, 18, 22);
      ctx.fillStyle = '#fffaf2';
      ctx.fillRect(px, py, 18, 22);
      ctx.fillStyle = col;
      ctx.fillRect(px + 2, py + 2, 14, 14);
      ctx.fillStyle = '#c82829';
      ctx.fillRect(px + 8, py - 1, 3, 3);
    });
    ctx.strokeStyle = '#d62828';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(277, 52);
    ctx.quadraticCurveTo(310, 72, 335, 51);
    ctx.moveTo(305, 56);
    ctx.quadraticCurveTo(330, 82, 361, 56);
    ctx.moveTo(291, 80);
    ctx.quadraticCurveTo(320, 96, 347, 81);
    ctx.stroke();

    // 核心物件2：左侧樟木九斗会员档案柜 + 青瓷梅花瓶
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(58, 152, 82, 10);
    ctx.fillStyle = '#4a2c1b';
    ctx.fillRect(56, 54, 80, 102);
    ctx.fillStyle = '#6e432b';
    ctx.fillRect(60, 58, 72, 94);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const dx = 63 + c * 23;
        const dy = 62 + r * 29;
        ctx.fillStyle = '#593521';
        ctx.fillRect(dx, dy, 20, 24);
        ctx.fillStyle = '#fff7e8';
        ctx.fillRect(dx + 5, dy + 4, 10, 6);
        ctx.fillStyle = '#e0b65a';
        ctx.fillRect(dx + 8, dy + 14, 4, 3);
      }
    }
    // 柜顶青瓷花瓶与红梅枝
    ctx.fillStyle = '#7bb0a6';
    ctx.fillRect(88, 38, 12, 16);
    ctx.fillStyle = '#4a2f24';
    ctx.fillRect(93, 24, 2, 14);
    ctx.fillRect(95, 28, 8, 2);
    ctx.fillStyle = '#d93848';
    ctx.fillRect(91, 22, 4, 4);
    ctx.fillRect(101, 26, 4, 4);

    // 核心物件3：右侧回访红座机与喜账柜台
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(486, 154, 102, 12);
    ctx.fillStyle = '#543320';
    ctx.fillRect(484, 108, 98, 52);
    ctx.fillStyle = '#784a31';
    ctx.fillRect(482, 102, 102, 10);
    // 复古红色拨盘电话与喜账册
    ctx.fillStyle = '#c82829';
    ctx.fillRect(498, 90, 20, 13);
    ctx.fillRect(495, 87, 26, 5);
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(504, 94, 8, 6);
    ctx.fillStyle = '#b8252a';
    ctx.fillRect(536, 93, 26, 10);
    ctx.fillStyle = '#f7efe0';
    ctx.fillRect(538, 95, 22, 6);

    // 接待八仙茶桌与青瓷茶具
    const drawTeaTable = (tx, ty) => {
      ctx.fillStyle = 'rgba(20,12,8,0.28)';
      ctx.fillRect(tx - 4, ty + 34, 76, 12);
      ctx.fillStyle = '#4f2e1d';
      ctx.fillRect(tx + 2, ty + 18, 8, 24);
      ctx.fillRect(tx + 58, ty + 18, 8, 24);
      ctx.fillStyle = '#7c4c32';
      ctx.fillRect(tx, ty, 68, 26);
      ctx.fillStyle = '#945d3f';
      ctx.fillRect(tx + 3, ty + 2, 62, 20);
      // 茶席竹垫与茶壶茶盏
      ctx.fillStyle = '#365e53';
      ctx.fillRect(tx + 14, ty + 6, 40, 12);
      ctx.fillStyle = '#d8ebe6';
      ctx.fillRect(tx + 28, ty + 6, 10, 9);
      ctx.fillRect(tx + 18, ty + 10, 6, 5);
      ctx.fillRect(tx + 44, ty + 10, 6, 5);
      // 左右雕花木凳
      ctx.fillStyle = '#663d27';
      ctx.fillRect(tx - 18, ty + 8, 14, 16);
      ctx.fillRect(tx + 72, ty + 8, 14, 16);
    };

    drawTeaTable(164, 220);
    if (shopTier >= 2) {
      drawTeaTable(408, 220);
    }

    // 招财胖橘猫「红豆」趴在蒲团上
    ctx.fillStyle = '#c9a679';
    ctx.beginPath();
    ctx.ellipse(440, 286, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e38832';
    ctx.beginPath();
    ctx.ellipse(440, 283, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a249';
    ctx.fillRect(427, 275, 11, 9);
    ctx.fillStyle = '#c96f1e';
    ctx.fillRect(427, 272, 3, 3);
    ctx.fillRect(435, 272, 3, 3);

    // 喜庆宫灯与窗前斜射暖阳光束
    drawSilkLantern(ctx, 36, 36, 0.34);
    drawSilkLantern(ctx, 602, 36, 0.34);

    ctx.save();
    ctx.fillStyle = 'rgba(255, 232, 178, 0.11)';
    ctx.beginPath();
    ctx.moveTo(172, 92); ctx.lineTo(222, 92); ctx.lineTo(282, 260); ctx.lineTo(212, 260);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(420, 92); ctx.lineTo(470, 92); ctx.lineTo(530, 260); ctx.lineTo(460, 260);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    return can;
  }

  // ====================== 场景2：东门菜市场 (market) ======================
  function bakeMarketScene() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');

    // 老街骑楼砖墙与青瓦屋顶背景
    ctx.fillStyle = '#f2dbb8';
    ctx.fillRect(0, 0, SW, 165);
    drawBrickFacade(ctx, 0, 22, 286, 138, '#c28b68', 501);
    drawBrickFacade(ctx, 304, 18, 336, 142, '#cca382', 502);
    drawTiledRoof(ctx, 0, 0, 292, 26, '#4d565e');
    drawTiledRoof(ctx, 300, 0, 340, 22, '#574c46');

    // 二楼老木窗与晾晒绿植
    [54, 142, 222, 366, 458, 548].forEach((wx) => {
      ctx.fillStyle = '#473327';
      ctx.fillRect(wx, 38, 34, 40);
      ctx.fillStyle = '#738e9c';
      ctx.fillRect(wx + 3, 41, 28, 34);
      ctx.fillStyle = '#473327';
      ctx.fillRect(wx + 16, 41, 2, 34);
      ctx.fillRect(wx + 3, 57, 28, 2);
    });

    // 湿润青石板街面 + 水洼倒影
    drawStoneCourtyard(ctx, 0, 160, SW, SH - 160, 26, 16, ['#8c8982', '#807d77', '#969188', '#787671'], 0.16, 505);
    ctx.fillStyle = 'rgba(135, 178, 204, 0.34)';
    ctx.beginPath();
    ctx.ellipse(134, 256, 36, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(422, 296, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 左侧：陈大姐蓝白遮阳篷活鱼水产摊
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(36, 176, 208, 12);
    ctx.fillStyle = '#425463';
    ctx.fillRect(40, 114, 198, 68);
    // 瓷砖活鱼水池
    ctx.fillStyle = '#d9e6ed';
    ctx.fillRect(48, 120, 126, 34);
    ctx.fillStyle = '#479bb8';
    ctx.fillRect(52, 124, 118, 26);
    ctx.fillStyle = '#89d2e8';
    ctx.fillRect(60, 129, 32, 3);
    ctx.fillRect(114, 138, 28, 2);
    // 池中银鱼与红塑料鱼盆、案板
    ctx.fillStyle = '#eef6fa';
    ctx.fillRect(74, 134, 12, 4);
    ctx.fillRect(126, 131, 14, 4);
    ctx.fillStyle = '#c83a32';
    ctx.beginPath();
    ctx.ellipse(202, 138, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6db6cc';
    ctx.beginPath();
    ctx.ellipse(202, 138, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawStripedAwning(ctx, 32, 86, 214, 28, '#266794', '#e8eef2');

    // 右侧：红白遮阳篷鲜蔬果与腊味摊
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(326, 176, 238, 12);
    ctx.fillStyle = '#6e4930';
    ctx.fillRect(330, 116, 228, 66);
    // 竹编菜筐（青菜、西红柿、赣南脐橙、紫茄）
    const baskets = [
      [342, 122, '#438a46', '#6dbf67'],
      [394, 122, '#c9382e', '#f05e54'],
      [446, 122, '#d97a24', '#f7a23b'],
      [498, 122, '#579646', '#86c468']
    ];
    baskets.forEach(([bx, by, cDark, cLight]) => {
      ctx.fillStyle = '#b58952';
      ctx.fillRect(bx, by, 44, 30);
      ctx.fillStyle = cDark;
      ctx.fillRect(bx + 3, by + 3, 38, 22);
      for (let k = 0; k < 9; k++) {
        ctx.fillStyle = cLight;
        ctx.fillRect(bx + 6 + (k % 3) * 11, by + 5 + Math.floor(k / 3) * 6, 7, 5);
      }
    });
    drawStripedAwning(ctx, 322, 86, 244, 28, '#b8382c', '#f5ede0');

    // 街角老树
    drawSouthernTree(ctx, 606, 178, 0.95, false, true, 509);
    return can;
  }

  // ====================== 场景3：江滨公园广场 · 相亲角 (park) ======================
  function bakeParkScene() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');

    // 远山晴空与碧绿临江水面
    const sg = ctx.createLinearGradient(0, 0, 0, 92);
    sg.addColorStop(0, '#9ecfe0');
    sg.addColorStop(1, '#e6dec8');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, SW, 92);

    // 远岸青山剪影
    ctx.fillStyle = '#6f948c';
    ctx.beginPath();
    ctx.moveTo(0, 82);
    ctx.quadraticCurveTo(95, 42, 210, 74);
    ctx.quadraticCurveTo(340, 36, 470, 72);
    ctx.quadraticCurveTo(560, 46, SW, 68);
    ctx.lineTo(SW, 88);
    ctx.lineTo(0, 88);
    ctx.fill();

    // 临江碧水与波光
    const rg = ctx.createLinearGradient(0, 78, 0, 140);
    rg.addColorStop(0, '#3a8899');
    rg.addColorStop(1, '#2c6f80');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 78, SW, 62);
    ctx.fillStyle = 'rgba(220, 246, 250, 0.45)';
    for (let i = 0; i < 28; i++) {
      ctx.fillRect((i * 47) % SW, 86 + (i * 13) % 44, 16, 2);
    }

    // 汉白玉雕花江滨石栏杆
    ctx.fillStyle = '#d8d0c3';
    ctx.fillRect(0, 134, SW, 16);
    ctx.fillStyle = '#bfb5a6';
    ctx.fillRect(0, 147, SW, 4);
    for (let x = 12; x < SW; x += 28) {
      ctx.fillStyle = '#ebe5da';
      ctx.fillRect(x, 126, 8, 22);
      ctx.fillStyle = '#4c6b6b';
      ctx.fillRect(x + 11, 138, 14, 7);
    }

    // 公园暖砂岩石板广场与草坪花坛
    drawStoneCourtyard(ctx, 0, 151, SW, SH - 151, 30, 18, ['#cfc2ad', '#c4b69f', '#d9ccb8', '#baa992'], 0.22, 606);
    ctx.fillStyle = '#4d7d4e';
    ctx.fillRect(0, 151, 186, 28);
    ctx.fillStyle = '#b5a895';
    ctx.fillRect(0, 177, 188, 5);

    // 周末红伞相亲角（3顶八角红遮阳伞 + 姻缘资料卡挂绳）
    [264, 392, 520].forEach((ux) => {
      ctx.fillStyle = 'rgba(20,16,12,0.22)';
      ctx.beginPath();
      ctx.ellipse(ux, 194, 42, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#593b28';
      ctx.fillRect(ux - 2, 130, 4, 64);

      // 伞盖
      ctx.fillStyle = '#a61c20';
      ctx.beginPath();
      ctx.moveTo(ux - 48, 134);
      ctx.lineTo(ux, 108);
      ctx.lineTo(ux + 48, 134);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d12c32';
      ctx.beginPath();
      ctx.moveTo(ux - 32, 134);
      ctx.lineTo(ux, 108);
      ctx.lineTo(ux + 12, 134);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2c968';
      ctx.fillRect(ux - 48, 133, 96, 3);
    });

    // 伞间拉起的红绳与一排相亲资料小牌
    ctx.strokeStyle = '#b8252a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(230, 150);
    ctx.quadraticCurveTo(328, 160, 392, 150);
    ctx.quadraticCurveTo(456, 160, 556, 150);
    ctx.stroke();

    for (let cx = 238, k = 0; cx < 550; cx += 22, k++) {
      ctx.fillStyle = k % 2 === 0 ? '#fff9f0' : '#ffe3e8';
      ctx.fillRect(cx, 153 + (k % 3), 13, 17);
      ctx.fillStyle = '#d62828';
      ctx.fillRect(cx + 3, 156 + (k % 3), 7, 2);
      ctx.fillStyle = '#8c7f73';
      ctx.fillRect(cx + 2, 161 + (k % 3), 9, 1);
      ctx.fillRect(cx + 2, 164 + (k % 3), 7, 1);
    }

    // 左侧百年古榕树与红祈福带
    drawSouthernTree(ctx, 102, 184, 1.38, true, false, 609);
    return can;
  }

  // ====================== 场景4：百花奶茶小吃街 (milktea) ======================
  function bakeMilkteaScene() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');

    // 南洋风情骑楼步行街立面
    ctx.fillStyle = '#f5e8d5';
    ctx.fillRect(0, 0, 314, 166);
    ctx.fillStyle = '#f2dcd4';
    ctx.fillRect(326, 0, 314, 166);
    ctx.fillStyle = '#382c28';
    ctx.fillRect(314, 0, 12, 166);

    drawTiledRoof(ctx, 0, 0, 316, 18, '#285948');
    drawTiledRoof(ctx, 324, 0, 316, 18, '#9e4256');

    // 二楼拱券花窗
    [48, 134, 220, 376, 468, 556].forEach((wx) => {
      ctx.fillStyle = '#574238';
      ctx.fillRect(wx, 28, 38, 38);
      ctx.fillStyle = '#ffe59e';
      ctx.fillRect(wx + 3, 31, 32, 32);
      ctx.fillStyle = '#4f7a5a';
      ctx.fillRect(wx - 2, 63, 42, 6);
    });

    // 步行街石砖地面
    drawStoneCourtyard(ctx, 0, 166, SW, SH - 166, 28, 16, ['#b8ada1', '#ada195', '#c4b8ab', '#a19589'], 0.05, 707);

    // 左铺：「百花冰室」复古墨绿木作门头与吧台
    ctx.fillStyle = '#1f4f3f';
    ctx.fillRect(22, 74, 274, 94);
    ctx.fillStyle = '#d9b15f';
    ctx.strokeStyle = '#d9b15f';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 78, 266, 86);
    // 门头招牌匾额
    ctx.fillStyle = '#16382c';
    ctx.fillRect(88, 70, 140, 22);
    ctx.strokeRect(90, 72, 136, 18);
    // 吧台内暖光、菜单黑板与摇茶器皿
    ctx.fillStyle = '#fff2d6';
    ctx.fillRect(38, 96, 242, 42);
    ctx.fillStyle = '#2d3832';
    ctx.fillRect(50, 100, 72, 26);
    ctx.fillStyle = '#5c3b28';
    ctx.fillRect(34, 136, 250, 32);
    ctx.fillStyle = '#d9e3e0';
    ctx.fillRect(156, 120, 14, 16);
    ctx.fillRect(178, 122, 12, 14);

    // 右铺：甜点烘焙橱窗与两张露天遮阳伞情侣圆桌
    ctx.fillStyle = '#8c3b4d';
    ctx.fillRect(344, 82, 268, 86);
    ctx.fillStyle = '#fff5eb';
    ctx.fillRect(358, 100, 150, 48);
    drawStripedAwning(ctx, 340, 76, 276, 22, '#c94a68', '#fff7f2');

    [412, 536].forEach((tx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(tx, 218, 28, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8dfd1';
      ctx.beginPath();
      ctx.ellipse(tx, 204, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#47362e';
      ctx.fillRect(tx - 2, 166, 4, 42);
      ctx.fillStyle = '#d96854';
      ctx.beginPath();
      ctx.moveTo(tx - 32, 170);
      ctx.lineTo(tx, 150);
      ctx.lineTo(tx + 32, 170);
      ctx.closePath();
      ctx.fill();
      // 桌上的两杯杨枝甘露奶茶
      ctx.fillStyle = '#f5c056';
      ctx.fillRect(tx - 9, 197, 5, 7);
      ctx.fillStyle = '#f291a3';
      ctx.fillRect(tx + 4, 197, 5, 7);
    });

    // 街顶暖色串灯与红灯笼
    ctx.strokeStyle = '#3d302a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.quadraticCurveTo(320, 82, SW, 52);
    ctx.stroke();
    for (let lx = 36; lx < SW; lx += 44) {
      const ly = Math.round(56 + Math.sin((lx / SW) * Math.PI) * 18);
      ctx.fillStyle = '#ffe28a';
      ctx.beginPath();
      ctx.arc(lx, ly + 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    drawSilkLantern(ctx, 318, 44, 0.3);
    return can;
  }

  // ====================== 场景5：老街棋牌茶室 (mahjong) ======================
  function bakeMahjongScene() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');

    // 古雅木构茶厅：后方敞开雕花木格门透出翠竹天井
    ctx.fillStyle = '#d9cbb4';
    ctx.fillRect(0, 0, SW, 152);
    ctx.fillStyle = '#472d1e';
    ctx.fillRect(0, 0, SW, 16);
    ctx.fillRect(0, 144, SW, 8);

    // 翠竹天井推拉折门
    ctx.fillStyle = '#42291b';
    ctx.fillRect(196, 22, 252, 124);
    ctx.fillStyle = '#b9d6be';
    ctx.fillRect(204, 28, 236, 114);
    // 天井翠竹
    [228, 256, 312, 384, 412].forEach((bx) => {
      ctx.fillStyle = '#3c7349';
      ctx.fillRect(bx, 30, 4, 110);
      ctx.fillStyle = '#5c9963';
      ctx.fillRect(bx - 6, 46, 14, 5);
      ctx.fillRect(bx - 4, 78, 15, 5);
    });
    for (let mx = 204; mx <= 440; mx += 59) {
      ctx.fillStyle = '#4a2e1f';
      ctx.fillRect(mx, 28, 4, 114);
    }

    drawWoodFloor(ctx, 0, 152, SW, SH - 152, '#996b45', 901);

    // 左侧：老钱茶柜与普洱博古架
    ctx.fillStyle = '#3d2417';
    ctx.fillRect(36, 38, 124, 108);
    for (let sy = 58; sy <= 118; sy += 30) {
      ctx.fillStyle = '#5e3925';
      ctx.fillRect(42, sy, 112, 4);
      ctx.fillStyle = '#b88b4a';
      ctx.beginPath();
      ctx.arc(64, sy - 9, 8, 0, Math.PI * 2);
      ctx.arc(96, sy - 9, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8c3c2d';
      ctx.fillRect(124, sy - 14, 14, 12);
    }
    ctx.fillStyle = '#593622';
    ctx.fillRect(44, 134, 128, 46);
    ctx.fillStyle = '#75482f';
    ctx.fillRect(42, 128, 132, 9);

    // 两桌绿绒四方麻将桌与牌墙、竹椅
    [274, 466].forEach((tx) => {
      const ty = 206;
      ctx.fillStyle = 'rgba(18,10,6,0.32)';
      ctx.fillRect(tx - 44, ty + 38, 88, 14);
      // 四把竹木靠背椅
      ctx.fillStyle = '#7c5536';
      ctx.fillRect(tx - 16, ty - 18, 32, 14);
      ctx.fillRect(tx - 16, ty + 42, 32, 12);
      ctx.fillRect(tx - 54, ty + 6, 14, 28);
      ctx.fillRect(tx + 40, ty + 6, 14, 28);
      // 麻将木桌框与翠绿桌面
      ctx.fillStyle = '#54321f';
      ctx.fillRect(tx - 38, ty - 4, 76, 48);
      ctx.fillStyle = '#1f6b4a';
      ctx.fillRect(tx - 33, ty + 1, 66, 38);
      // 四方微缩麻将牌墙与盖碗茶
      ctx.fillStyle = '#f5f2e6';
      ctx.fillRect(tx - 20, ty + 7, 40, 4);
      ctx.fillRect(tx - 20, ty + 29, 40, 4);
      ctx.fillRect(tx - 24, ty + 10, 4, 20);
      ctx.fillRect(tx + 20, ty + 10, 4, 20);
      ctx.fillStyle = '#d9ebe5';
      ctx.fillRect(tx - 31, ty + 3, 5, 5);
      ctx.fillRect(tx + 26, ty + 31, 5, 5);
    });

    drawSilkLantern(ctx, 178, 34, 0.36);
    drawSilkLantern(ctx, 466, 34, 0.36);
    return can;
  }

  // ====================== 场景6：临江县全景 HD-2D 像素地图 (county_map) ======================
  function bakeCountyMap() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');
    const rng = mulberry32(1207);

    // 层次分明的江南县城绿野底色
    ctx.fillStyle = '#6c965c';
    ctx.fillRect(0, 0, SW, SH);
    for (let i = 0; i < 420; i++) {
      const gx = Math.floor(rng() * SW);
      const gy = Math.floor(rng() * SH);
      ctx.fillStyle = i % 2 === 0 ? '#618a52' : '#7ba668';
      ctx.fillRect(gx, gy, 8, 5);
    }

    // 蜿蜒穿城的碧绿临江河道与河岸石堤
    for (let x = 0; x < SW; x += 3) {
      const ry = Math.round(162 + Math.sin(x * 0.013) * 24);
      ctx.fillStyle = '#cfc3ae';
      ctx.fillRect(x, ry - 4, 4, 52);
      ctx.fillStyle = '#2f758c';
      ctx.fillRect(x, ry, 4, 44);
      ctx.fillStyle = '#4794ab';
      ctx.fillRect(x, ry + 5, 4, 12);
    }

    // 县城青石板街巷路网与三孔跨江石拱桥
    const drawRoad = (rx, ry, rw, rh) => {
      ctx.fillStyle = '#877d70';
      ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
      drawStoneCourtyard(ctx, rx, ry, rw, rh, 14, 10, ['#b8aea0', '#aba092', '#c4b9aa'], 0.05, rx + ry);
    };
    drawRoad(32, 98, SW - 64, 22);
    drawRoad(32, 248, SW - 64, 22);
    drawRoad(144, 56, 22, 244);
    drawRoad(284, 34, 24, 286);
    drawRoad(468, 54, 22, 236);

    // 跨江古石拱桥
    ctx.fillStyle = '#dfd6c7';
    ctx.fillRect(278, 166, 36, 54);
    ctx.fillStyle = '#9c8f7e';
    ctx.fillRect(278, 166, 4, 54);
    ctx.fillRect(310, 166, 4, 54);

    // 街区民居小瓦房群落衬托县城烟火密度
    const houseClusters = [
      [84, 72], [202, 74], [356, 72], [546, 76],
      [82, 222], [244, 224], [422, 222], [544, 224]
    ];
    houseClusters.forEach(([hx, hy]) => {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(hx + 2, hy + 18, 28, 5);
      ctx.fillStyle = '#ebdDC7';
      ctx.fillRect(hx, hy + 6, 26, 14);
      drawTiledRoof(ctx, hx - 2, hy, 30, 8, '#545c63');
    });

    // 县城古树群落
    [[42, 46], [198, 42], [344, 38], [588, 46], [62, 152], [584, 154], [72, 314], [318, 318], [574, 316]].forEach(([tx, ty], i) => {
      drawSouthernTree(ctx, tx, ty, 0.52, false, i % 2 === 0, 1300 + i);
    });

    return can;
  }


  // 古榕青砖茶馆（青砖黛瓦、竹影摇曳、暖红灯笼、盖碗茶香）
  function bakeTeahouseScene() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');
    const rng = mulberry32(4301);

    // 温暖午后青灰天空
    const sky = ctx.createLinearGradient(0, 0, 0, 120);
    sky.addColorStop(0, '#a8bebe');
    sky.addColorStop(1, '#e8dcc8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SW, 120);

    // 青石板庭院地面
    drawStoneCourtyard(ctx, 0, 120, SW, SH - 120, 26, 16, ['#9c9487', '#8f877b', '#aaa294'], 0.08, 4302);

    // 左侧青砖影壁与月亮门
    ctx.fillStyle = '#5c6166';
    ctx.fillRect(28, 86, 124, 118);
    ctx.fillStyle = '#6c7278';
    ctx.fillRect(34, 92, 112, 106);
    ctx.fillStyle = '#2d3b32';
    ctx.beginPath();
    ctx.arc(90, 148, 36, 0, Math.PI * 2);
    ctx.fill();
    drawTiledRoof(ctx, 20, 72, 140, 22, '#3d454c');

    // 主体茶馆青砖飞檐楼
    ctx.fillStyle = '#d9cbb5';
    ctx.fillRect(184, 74, 300, 126);
    // 雕花木格窗
    for (let wx = 202; wx < 462; wx += 44) {
      ctx.fillStyle = '#5b3b24';
      ctx.fillRect(wx, 102, 34, 52);
      ctx.fillStyle = '#f2cf94';
      ctx.fillRect(wx + 4, 106, 26, 44);
      ctx.fillStyle = '#6e472c';
      ctx.fillRect(wx + 16, 106, 2, 44);
      ctx.fillRect(wx + 4, 126, 26, 2);
    }
    // 牌匾「古榕茶社」
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(288, 68, 92, 26);
    ctx.strokeStyle = '#d4a64e';
    ctx.lineWidth = 2;
    ctx.strokeRect(290, 70, 88, 22);
    ctx.fillStyle = '#f5d68a';
    ctx.font = 'bold 13px serif';
    ctx.textAlign = 'center';
    ctx.fillText('古榕茶社', 334, 86);
    ctx.textAlign = 'left';

    drawTiledRoof(ctx, 166, 44, 336, 30, '#363f47');

    // 屋檐红灯笼
    [200, 264, 404, 468].forEach((lx) => {
      ctx.fillStyle = '#2d1c12';
      ctx.fillRect(lx, 74, 2, 10);
      ctx.fillStyle = 'rgba(255, 110, 60, 0.28)';
      ctx.beginPath();
      ctx.arc(lx + 1, 94, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c93c2b';
      ctx.fillRect(lx - 7, 84, 16, 20);
      ctx.fillStyle = '#e8b954';
      ctx.fillRect(lx - 6, 84, 14, 3);
      ctx.fillRect(lx - 6, 101, 14, 3);
    });

    // 竹林与古榕树荫
    for (let bx = 505; bx < SW - 20; bx += 18) {
      ctx.fillStyle = '#486b42';
      ctx.fillRect(bx, 58 + (bx % 7), 4, 142);
      ctx.fillStyle = '#628d54';
      ctx.fillRect(bx + 1, 62 + (bx % 5), 2, 128);
      for (let ly = 72; ly < 130; ly += 22) {
        ctx.fillStyle = rng() > 0.5 ? '#5b8a4e' : '#74a363';
        ctx.fillRect(bx - 10, ly, 16, 5);
      }
    }
    drawSouthernTree(ctx, 64, 240, 0.85, false, true, 4305);
    drawSouthernTree(ctx, 578, 250, 0.78, false, false, 4309);

    // 庭院竹椅茶桌（4组）
    [[168, 246], [296, 252], [428, 244], [240, 304]].forEach(([tx, ty]) => {
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      ctx.fillRect(tx + 2, ty + 20, 44, 10);
      ctx.fillStyle = '#734b2e';
      ctx.fillRect(tx, ty, 44, 18);
      ctx.fillStyle = '#8f603c';
      ctx.fillRect(tx + 2, ty + 2, 40, 12);
      // 白色盖碗茶盏
      ctx.fillStyle = '#f2f0ea';
      ctx.fillRect(tx + 10, ty + 4, 6, 5);
      ctx.fillRect(tx + 26, ty + 6, 6, 5);
      // 竹凳
      ctx.fillStyle = '#a37b48';
      ctx.fillRect(tx - 10, ty + 6, 8, 9);
      ctx.fillRect(tx + 46, ty + 6, 8, 9);
    });

    return can;
  }

  // 滨江烟火夜市（暮色江面、暖橙炭火、彩灯招牌、市井烧烤摊）
  function bakeNightmarketScene() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');
    const rng = mulberry32(5101);

    // 深蓝靛紫暮色天空
    const sky = ctx.createLinearGradient(0, 0, 0, 118);
    sky.addColorStop(0, '#1d243b');
    sky.addColorStop(0.65, '#333b5c');
    sky.addColorStop(1, '#5c4b6e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SW, 118);

    // 远处江面与灯火倒影
    ctx.fillStyle = '#1e3a52';
    ctx.fillRect(0, 92, SW, 44);
    for (let i = 0; i < 42; i++) {
      const rx = Math.floor(rng() * SW);
      const ry = 96 + Math.floor(rng() * 34);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,190,90,0.55)' : (i % 3 === 1 ? 'rgba(255,96,110,0.45)' : 'rgba(90,220,235,0.45)');
      ctx.fillRect(rx, ry, 10 + Math.floor(rng() * 14), 3);
    }

    // 石栏江堤
    ctx.fillStyle = '#4e4b52';
    ctx.fillRect(0, 130, SW, 12);
    ctx.fillStyle = '#6c6870';
    for (let px = 0; px < SW; px += 32) {
      ctx.fillRect(px, 124, 6, 18);
    }

    // 夜市柏油石砖步行街
    drawStoneCourtyard(ctx, 0, 142, SW, SH - 142, 24, 16, ['#3a3742', '#322f39', '#423f4b'], 0.08, 5109);

    // 摊位篷布与霓虹灯牌
    const stalls = [
      { x: 42,  y: 148, w: 120, color: '#c44536', sign: '老马烧烤', glow: '#ff9642' },
      { x: 186, y: 148, w: 112, color: '#2b6b78', sign: '冰粉糖水', glow: '#6de3f0' },
      { x: 326, y: 148, w: 126, color: '#9c4e28', sign: '铁板鱿鱼', glow: '#ffd166' },
      { x: 482, y: 148, w: 116, color: '#7a3560', sign: '手工馄饨', glow: '#ff85b3' }
    ];
    stalls.forEach((st) => {
      // 柔和暖光晕
      ctx.fillStyle = 'rgba(255, 165, 70, 0.14)';
      ctx.fillRect(st.x - 10, st.y + 42, st.w + 20, 74);
      // 棚架与柜台
      ctx.fillStyle = '#292229';
      ctx.fillRect(st.x, st.y + 18, st.w, 60);
      ctx.fillStyle = st.color;
      ctx.fillRect(st.x - 6, st.y, st.w + 12, 22);
      // 条纹篷布
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let sx = st.x; sx < st.x + st.w; sx += 18) {
        ctx.fillRect(sx, st.y, 8, 22);
      }
      // 发光招牌
      ctx.fillStyle = '#1f1821';
      ctx.fillRect(st.x + 14, st.y - 18, st.w - 28, 18);
      ctx.strokeStyle = st.glow;
      ctx.lineWidth = 2;
      ctx.strokeRect(st.x + 14, st.y - 18, st.w - 28, 18);
      ctx.fillStyle = st.glow;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.sign, st.x + st.w / 2, st.y - 5);
      ctx.textAlign = 'left';
      // 摊前炭火/玻璃柜高光
      ctx.fillStyle = st.glow;
      ctx.fillRect(st.x + 12, st.y + 52, st.w - 24, 6);
    });

    // 悬挂串联暖光小灯泡
    ctx.strokeStyle = '#1b161d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.quadraticCurveTo(SW / 2, 162, SW, 126);
    ctx.stroke();
    for (let bx = 24; bx < SW; bx += 38) {
      const t = bx / SW;
      const by = Math.round((1 - t) * (1 - t) * 128 + 2 * (1 - t) * t * 162 + t * t * 126);
      ctx.fillStyle = 'rgba(255, 225, 130, 0.35)';
      ctx.beginPath();
      ctx.arc(bx, by + 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(bx - 2, by, 4, 4);
    }

    // 夜市折叠方桌与红蓝塑料凳
    [[118, 266], [268, 274], [418, 262], [534, 286]].forEach(([tx, ty]) => {
      ctx.fillStyle = '#241f28';
      ctx.fillRect(tx + 2, ty + 18, 42, 8);
      ctx.fillStyle = '#b5493a';
      ctx.fillRect(tx, ty, 42, 16);
      ctx.fillStyle = '#cf6352';
      ctx.fillRect(tx + 2, ty + 2, 38, 10);
      // 蓝塑料凳
      ctx.fillStyle = '#2f65a8';
      ctx.fillRect(tx - 10, ty + 6, 8, 8);
      ctx.fillRect(tx + 44, ty + 6, 8, 8);
    });

    return can;
  }


  // 霓虹夜店·幻彩吧（深紫夜幕、品红青蓝霓虹、吧台与DJ台剪影）
  function bakeNightclubScene() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');
    const rng = mulberry32(6101);

    const bg = ctx.createLinearGradient(0, 0, 0, SH);
    bg.addColorStop(0, '#120d26');
    bg.addColorStop(0.55, '#21133a');
    bg.addColorStop(1, '#161124');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SW, SH);

    // 霓虹射灯光束
    const beams = [
      { x: 140, color: 'rgba(255, 65, 165, 0.16)' },
      { x: 320, color: 'rgba(70, 225, 255, 0.14)' },
      { x: 500, color: 'rgba(180, 90, 255, 0.15)' }
    ];
    beams.forEach((b) => {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(b.x, 20);
      ctx.lineTo(b.x - 90, 260);
      ctx.lineTo(b.x + 90, 260);
      ctx.closePath();
      ctx.fill();
    });

    // 发光招牌「幻彩吧」
    ctx.fillStyle = '#180f2e';
    ctx.fillRect(236, 36, 168, 42);
    ctx.strokeStyle = '#ff4eb8';
    ctx.lineWidth = 3;
    ctx.strokeRect(240, 40, 160, 34);
    ctx.fillStyle = '#ff9ee0';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('幻彩吧 · NIGHT', 320, 63);
    ctx.textAlign = 'left';

    // DJ 台剪影与音响墙
    ctx.fillStyle = '#1b1629';
    ctx.fillRect(218, 130, 204, 62);
    ctx.strokeStyle = '#4be5ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(222, 134, 196, 54);
    // 音柱灯点
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ff5ab9' : '#4be5ff';
      ctx.fillRect(236 + i * 14, 146 + (i % 3) * 8, 8, 12);
    }

    // 吧台与瓶架
    ctx.fillStyle = '#2d1c3d';
    ctx.fillRect(36, 186, 170, 56);
    ctx.fillStyle = '#ff9f43';
    ctx.fillRect(42, 182, 158, 6);
    for (let bx = 48; bx < 188; bx += 14) {
      ctx.fillStyle = rng() > 0.5 ? '#5be7ff' : '#ff6b9d';
      ctx.fillRect(bx, 164, 7, 16);
    }

    // 地面反光舞池格纹
    for (let y = 248; y < SH; y += 22) {
      for (let x = 0; x < SW; x += 28) {
        const lit = rng() > 0.72;
        ctx.fillStyle = lit ? (rng() > 0.5 ? 'rgba(255,80,170,0.22)' : 'rgba(70,220,255,0.20)') : 'rgba(255,255,255,0.03)';
        ctx.fillRect(x + 1, y + 1, 26, 20);
      }
    }

    // 右侧皮质卡座
    [[448, 206], [468, 266]].forEach(([bx, by]) => {
      ctx.fillStyle = '#5c1f44';
      ctx.fillRect(bx, by, 134, 34);
      ctx.fillStyle = '#802d5e';
      ctx.fillRect(bx + 6, by + 4, 122, 18);
      ctx.fillStyle = '#22172e';
      ctx.fillRect(bx + 18, by + 22, 98, 14);
    });

    return can;
  }

  // 午夜歌厅·金碧 KTV（暖金绯红灯管、复古卡座、霓虹招牌）
  function bakeKtvScene() {
    const can = document.createElement('canvas');
    can.width = SW;
    can.height = SH;
    const ctx = can.getContext('2d');
    const rng = mulberry32(6201);

    const bg = ctx.createLinearGradient(0, 0, 0, SH);
    bg.addColorStop(0, '#1e1018');
    bg.addColorStop(0.55, '#331624');
    bg.addColorStop(1, '#1c1218');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SW, SH);

    // 墙面暖金与青色灯管
    [76, 152, 488, 564].forEach((lx, i) => {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 200, 90, 0.22)' : 'rgba(80, 230, 220, 0.18)';
      ctx.fillRect(lx - 10, 48, 24, 190);
      ctx.fillStyle = i % 2 === 0 ? '#ffd166' : '#64dfdf';
      ctx.fillRect(lx, 48, 4, 190);
    });

    // 发光招牌「金碧 KTV」
    ctx.fillStyle = '#2a0f18';
    ctx.fillRect(226, 38, 188, 44);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.strokeRect(230, 42, 180, 36);
    ctx.fillStyle = '#ffe599';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('金碧 KTV 歌厅', 320, 66);
    ctx.textAlign = 'left';

    // 包厢门与毛玻璃窗
    [192, 290, 388].forEach((dx, idx) => {
      ctx.fillStyle = '#47212e';
      ctx.fillRect(dx, 118, 72, 114);
      ctx.fillStyle = idx === 1 ? '#ff9f43' : '#e05780';
      ctx.fillRect(dx + 14, 134, 44, 34);
      ctx.fillStyle = '#1f1016';
      ctx.fillRect(dx + 22, 182, 28, 10);
    });

    // 地毯与碎金反光
    ctx.fillStyle = '#3b1523';
    ctx.fillRect(0, 234, SW, SH - 234);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,215,110,0.22)' : 'rgba(255,100,145,0.20)';
      ctx.fillRect(Math.floor(rng() * SW), 240 + Math.floor(rng() * 110), 6, 4);
    }

    // 前台与沙发休息区
    ctx.fillStyle = '#5c2838';
    ctx.fillRect(42, 260, 140, 48);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(42, 256, 140, 6);

    ctx.fillStyle = '#6e233b';
    ctx.fillRect(436, 264, 152, 42);
    ctx.fillStyle = '#8c314f';
    ctx.fillRect(442, 268, 140, 22);

    return can;
  }


  // ====================== 场景：警察局家属院 (police_compound) ======================
  function bakePoliceCompoundScene() {
    const can = document.createElement('canvas');
    can.width = SW; can.height = SH;
    const ctx = can.getContext('2d');
    const rng = mulberry32(99110);

    // 暖阳浅蓝晴空与远处屋脊
    const sky = ctx.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, '#7eb2db');
    sky.addColorStop(0.65, '#c7e0f0');
    sky.addColorStop(1, '#f4e6cf');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SW, 130);

    // 院内青石板与暖灰水泥地
    drawStoneCourtyard(ctx, 0, 142, SW, SH - 142, 26, 18, ['#c8c0b4', '#bfb7ab', '#d1c9bd'], 0.14, 99111);

    // 红砖家属楼立面（左侧与后排）
    ctx.fillStyle = '#9d4c3e';
    ctx.fillRect(24, 34, 240, 122);
    ctx.fillStyle = '#843c30';
    for (let y = 40; y < 152; y += 8) ctx.fillRect(24, y, 240, 1);
    // 蓝灰楼顶女儿墙
    ctx.fillStyle = '#334d6e';
    ctx.fillRect(18, 26, 252, 10);
    // 规整窗户与阳台晾晒藏蓝衬衫
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 44 + col * 52;
        const wy = 48 + row * 48;
        ctx.fillStyle = '#e7edf2';
        ctx.fillRect(wx, wy, 32, 26);
        ctx.fillStyle = '#4e6f94';
        ctx.fillRect(wx + 3, wy + 3, 12, 20);
        ctx.fillRect(wx + 17, wy + 3, 12, 20);
        // 阳台栏杆
        ctx.fillStyle = '#d4c9bc';
        ctx.fillRect(wx - 4, wy + 26, 40, 6);
        if ((row + col) % 2 === 0) {
          // 晾晒藏蓝制服衬衫
          ctx.fillStyle = '#24416b';
          ctx.fillRect(wx + 8, wy + 18, 12, 12);
          ctx.fillStyle = '#dce8f5';
          ctx.fillRect(wx + 22, wy + 20, 8, 10);
        }
      }
    }

    // 院门红砖门柱与蓝白门牌「警察局家属院」
    ctx.fillStyle = '#8e3d32';
    ctx.fillRect(284, 58, 22, 102);
    ctx.fillRect(426, 58, 22, 102);
    ctx.fillStyle = '#d9cfc1';
    ctx.fillRect(280, 52, 30, 8);
    ctx.fillRect(422, 52, 30, 8);
    // 门牌横额
    ctx.fillStyle = '#1e4475';
    ctx.fillRect(306, 62, 120, 22);
    ctx.fillStyle = '#f2f6fb';
    ctx.fillRect(309, 65, 114, 16);
    ctx.fillStyle = '#1e4475';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('警察局家属院', 330, 77);
    // 铁艺大门
    ctx.fillStyle = '#2f3d4d';
    for (let x = 310; x < 424; x += 9) ctx.fillRect(x, 86, 2, 70);
    ctx.fillRect(306, 106, 120, 3);
    ctx.fillRect(306, 138, 120, 3);

    // 执勤光荣公告栏（右侧红框玻璃橱窗）
    ctx.fillStyle = '#294870';
    ctx.fillRect(468, 74, 140, 82);
    ctx.fillStyle = '#c8342b';
    ctx.fillRect(468, 74, 140, 14);
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(475, 92, 126, 56);
    // 公告纸与红星
    ctx.fillStyle = '#e8dfd0';
    ctx.fillRect(482, 98, 34, 42);
    ctx.fillRect(522, 98, 34, 42);
    ctx.fillRect(562, 98, 32, 42);
    ctx.fillStyle = '#c8342b';
    ctx.fillRect(490, 103, 18, 4);
    ctx.fillRect(530, 103, 18, 4);
    ctx.fillStyle = '#4c5e75';
    ctx.fillRect(476, 156, 8, 22);
    ctx.fillRect(592, 156, 8, 22);

    // 院内半场篮球场（右下暖红塑胶与白线）
    ctx.fillStyle = '#a95545';
    ctx.fillRect(334, 212, 266, 118);
    ctx.strokeStyle = '#f5efe4';
    ctx.lineWidth = 2;
    ctx.strokeRect(342, 220, 250, 102);
    ctx.beginPath();
    ctx.arc(467, 271, 24, 0, Math.PI * 2);
    ctx.stroke();
    // 篮球架
    ctx.fillStyle = '#334863';
    ctx.fillRect(580, 190, 6, 82);
    ctx.fillStyle = '#f7f9fc';
    ctx.fillRect(564, 192, 22, 18);
    ctx.strokeStyle = '#d4442f';
    ctx.strokeRect(569, 198, 12, 9);

    // 左侧石桌茶座（老赵政委常坐处）
    ctx.fillStyle = '#d2c8ba';
    ctx.fillRect(108, 254, 62, 14);
    ctx.fillStyle = '#9c9286';
    ctx.fillRect(130, 268, 18, 22);
    ctx.fillStyle = '#bdb3a4';
    ctx.fillRect(82, 268, 20, 16);
    ctx.fillRect(178, 268, 20, 16);

    // 老梧桐树干与茂密暖绿树冠
    ctx.fillStyle = '#634935';
    ctx.fillRect(52, 118, 22, 112);
    const canopyColors = ['#3b6b3e', '#4c8049', '#619953', '#7bb061'];
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = canopyColors[i % canopyColors.length];
      const cx = 24 + Math.floor(rng() * 145);
      const cy = 22 + Math.floor(rng() * 102);
      ctx.beginPath();
      ctx.arc(cx, cy, 14 + Math.floor(rng() * 14), 0, Math.PI * 2);
      ctx.fill();
    }
    // 斑驳树影
    ctx.fillStyle = 'rgba(26, 46, 30, 0.16)';
    ctx.beginPath();
    ctx.ellipse(112, 236, 92, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // 斜射暖阳光束
    const sun = ctx.createLinearGradient(0, 0, 280, 260);
    sun.addColorStop(0, 'rgba(255, 244, 210, 0.22)');
    sun.addColorStop(1, 'rgba(255, 244, 210, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, SW, SH);

    return can;
  }


  // ====================== 场景：老码头台球巷 (dock_billiards) ======================
  function bakeDockBilliardsScene() {
    const can = document.createElement('canvas');
    can.width = SW; can.height = SH;
    const ctx = can.getContext('2d');
    const rng = mulberry32(77331);

    // 暮蓝夜色与微光江雾
    const sky = ctx.createLinearGradient(0, 0, 0, 140);
    sky.addColorStop(0, '#131b2e');
    sky.addColorStop(0.65, '#222d47');
    sky.addColorStop(1, '#3a3245');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SW, 145);

    // 青灰潮湿码头石板巷
    drawStoneCourtyard(ctx, 0, 145, SW, SH - 145, 28, 18, ['#3c404d', '#464a58', '#343844'], 0.08, 77332);

    // 老红砖台球厅门面
    ctx.fillStyle = '#5c2f2d';
    ctx.fillRect(36, 44, 336, 128);
    ctx.fillStyle = '#472221';
    for (let y = 50; y < 170; y += 8) ctx.fillRect(36, y, 336, 1);

    // 怀旧霓虹招牌「老码头台球」
    ctx.fillStyle = '#1b1d2b';
    ctx.fillRect(92, 54, 220, 34);
    ctx.strokeStyle = '#ff6b4a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(94, 56, 216, 30);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('★ 老码头台球厅 ★', 128, 77);

    // 透出绿毡台球桌的暖光橱窗
    ctx.fillStyle = '#243a32';
    ctx.fillRect(58, 100, 138, 60);
    ctx.fillStyle = '#1e8a5c';
    ctx.fillRect(72, 126, 110, 24);
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(102, 134, 4, 4);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(138, 132, 4, 4);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(146, 137, 4, 4);

    // 敞开卷帘门与灯笼
    ctx.fillStyle = '#2b2429';
    ctx.fillRect(228, 98, 92, 74);
    ctx.fillStyle = '#f4a261';
    ctx.fillRect(256, 102, 36, 6);

    // 右侧深夜功夫茶摊与折叠桌
    ctx.fillStyle = '#33292a';
    ctx.fillRect(420, 96, 178, 78);
    ctx.fillStyle = '#b83227';
    ctx.fillRect(416, 84, 186, 14);
    ctx.fillStyle = '#ffe5a8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('老港深夜功夫茶', 462, 95);
    // 霓虹暖光倒影
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,140,80,0.16)' : 'rgba(60,210,160,0.14)';
      ctx.fillRect(40 + Math.floor(rng() * 540), 185 + Math.floor(rng() * 145), 14, 4);
    }

    // 街头功夫茶木桌
    ctx.fillStyle = '#6e452f';
    ctx.fillRect(444, 232, 118, 42);
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(472, 244, 14, 10);
    ctx.fillRect(508, 248, 10, 8);

    return can;
  }

  // ====================== 场景：国际文化街 (intl_district) ======================
  function bakeIntlDistrictScene() {
    const can = document.createElement('canvas');
    can.width = SW; can.height = SH;
    const ctx = can.getContext('2d');
    const w = SW, h = SH;

    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    sky.addColorStop(0, '#b5daf2');
    sky.addColorStop(1, '#f7edde');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.58);

    const grd = ctx.createLinearGradient(0, h * 0.54, 0, h);
    grd.addColorStop(0, '#d9cdbb');
    grd.addColorStop(1, '#b8a892');
    ctx.fillStyle = grd;
    ctx.fillRect(0, h * 0.54, w, h * 0.46);

    // 外文书店与烘焙坊
    ctx.fillStyle = '#ead9c4';
    ctx.fillRect(w * 0.05, h * 0.22, w * 0.34, h * 0.36);
    ctx.fillStyle = '#335c81';
    ctx.fillRect(w * 0.05, h * 0.22, w * 0.34, h * 0.07);

    // 国际咖啡露台
    ctx.fillStyle = '#e8cbb6';
    ctx.fillRect(w * 0.44, h * 0.19, w * 0.50, h * 0.39);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#b83b3b' : '#f7f2e8';
      ctx.fillRect(w * 0.45 + i * (w * 0.06), h * 0.35, w * 0.06, h * 0.06);
    }

    // 温暖橱窗
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(w * 0.09, h * 0.35, w * 0.11, h * 0.16);
    ctx.fillRect(w * 0.23, h * 0.35, w * 0.11, h * 0.16);
    ctx.fillRect(w * 0.50, h * 0.43, w * 0.14, h * 0.13);
    ctx.fillRect(w * 0.70, h * 0.43, w * 0.16, h * 0.13);

    // 双语招牌
    ctx.fillStyle = '#1f364d';
    ctx.fillRect(w * 0.09, h * 0.25, w * 0.26, h * 0.065);
    ctx.fillStyle = '#f8e6c2';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('BOOKS · 外文书店', w * 0.11, h * 0.295);

    ctx.fillStyle = '#5c2a24';
    ctx.fillRect(w * 0.53, h * 0.24, w * 0.32, h * 0.07);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText('CAFÉ & BAKERY · 国际咖啡', w * 0.55, h * 0.288);

    // 球形街灯
    [0.16, 0.42, 0.78].forEach((rx) => {
      ctx.strokeStyle = '#2d333b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * rx, h * 0.64);
      ctx.lineTo(w * rx, h * 0.34);
      ctx.stroke();
      ctx.fillStyle = '#fff8df';
      ctx.beginPath();
      ctx.arc(w * rx, h * 0.33, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    return can;
  }

  // ====================== 场景：星光影视片场街 (film_studio) ======================
  function bakeFilmStudioScene() {
    const can = document.createElement('canvas');
    can.width = SW; can.height = SH;
    const ctx = can.getContext('2d');
    const rng = mulberry32(88441);

    // 黄金日落电影感晴空
    const sky = ctx.createLinearGradient(0, 0, 0, 145);
    sky.addColorStop(0, '#3a2c54');
    sky.addColorStop(0.55, '#a85b6a');
    sky.addColorStop(1, '#f4ba78');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SW, 148);

    // 暖金星光大道石砖地面
    drawStoneCourtyard(ctx, 0, 146, SW, SH - 146, 28, 18, ['#cfc0aa', '#c6b59d', '#d8cab4'], 0.04, 88442);

    // 复古星光影城大门与发光灯牌
    ctx.fillStyle = '#5c2630';
    ctx.fillRect(48, 36, 260, 130);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(42, 30, 272, 10);
    // 霓虹跑马灯牌「星光影城」
    ctx.fillStyle = '#24182b';
    ctx.fillRect(78, 48, 200, 38);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.strokeRect(80, 50, 196, 34);
    ctx.fillStyle = '#ffe999';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('★ 星光影视片场 ★', 102, 74);

    // 场记板黑白斜纹拱门装饰
    for (let x = 78; x < 276; x += 20) {
      ctx.fillStyle = ((x / 20) % 2 === 0) ? '#f7f4ec' : '#1d1d24';
      ctx.fillRect(x, 92, 14, 10);
    }
    // 红毯入口
    ctx.fillStyle = '#b8252a';
    ctx.fillRect(136, 152, 84, 148);
    ctx.fillStyle = '#f2c97d';
    ctx.fillRect(134, 152, 3, 148);
    ctx.fillRect(219, 152, 3, 148);

    // 右侧片场咖啡车与导演遮阳棚
    ctx.fillStyle = '#f3ebd8';
    ctx.fillRect(378, 104, 168, 72);
    ctx.fillStyle = '#2b4c5e';
    ctx.fillRect(378, 104, 168, 18);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('片场手冲咖啡车 CAFE', 406, 117);
    ctx.fillStyle = '#333b48';
    ctx.fillRect(404, 174, 24, 14);
    ctx.fillRect(496, 174, 24, 14);
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(402, 130, 120, 26);

    // 聚光灯柱光晕
    const spot = ctx.createRadialGradient(178, 210, 14, 178, 210, 140);
    spot.addColorStop(0, 'rgba(255, 232, 156, 0.28)');
    spot.addColorStop(1, 'rgba(255, 232, 156, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, SW, SH);

    // 地面金星嵌片
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = 'rgba(245, 206, 105, 0.55)';
      ctx.fillRect(260 + Math.floor(rng() * 320), 210 + Math.floor(rng() * 115), 8, 8);
    }

    return can;
  }

  function getBakedScene(sceneId, shopTier) {
    const key = sceneId === 'shop' ? `shop_${shopTier || 1}` : sceneId;
    if (bakedCache.has(key)) return bakedCache.get(key);

    let canvas = null;
    if (sceneId === 'shop') canvas = bakeShopInterior(shopTier || 1);
    else if (sceneId === 'market') canvas = bakeMarketScene();
    else if (sceneId === 'park') canvas = bakeParkScene();
    else if (sceneId === 'milktea') canvas = bakeMilkteaScene();
    else if (sceneId === 'mahjong') canvas = bakeMahjongScene();
    else if (sceneId === 'teahouse') canvas = bakeTeahouseScene();
    else if (sceneId === 'nightmarket') canvas = bakeNightmarketScene();
    else if (sceneId === 'nightclub') canvas = bakeNightclubScene();
    else if (sceneId === 'ktv') canvas = bakeKtvScene();
    else if (sceneId === 'morning_alley') canvas = bakeMarketScene();
    else if (sceneId === 'creative_park') canvas = bakeMilkteaScene();
    else if (sceneId === 'river_jog') canvas = bakeParkScene();
    else if (sceneId === 'old_town_lane') canvas = bakeTeahouseScene();
    else if (sceneId === 'office_plaza') canvas = bakeMilkteaScene();
    else if (sceneId === 'bistro_alley') canvas = bakeNightclubScene();
    else if (sceneId === 'police_compound') canvas = bakePoliceCompoundScene();
    else if (sceneId === 'dock_billiards') canvas = bakeDockBilliardsScene();
    else if (sceneId === 'film_studio') canvas = bakeFilmStudioScene();
    else if (sceneId === 'intl_district') canvas = bakeIntlDistrictScene();
    else if (sceneId === 'county_map') canvas = bakeCountyMap();

    if (canvas) bakedCache.set(key, canvas);
    return canvas;
  }

  window.SceneArt = {
    SW,
    SH,
    getBakedScene,
    drawTiledRoof
  };
})();
