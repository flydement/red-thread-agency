'use strict';

/* ==========================================================================
   《红线事务所》高清 32-Bit HD-2D 像素世界与实景交互引擎 V2 (pixelWorld.js)
   - 场景层：融合 1280x720 Nano-Banana 高清 HD-2D 实景图 (teachers/industrial/station)
     与 640x360 逐砖逐瓦烘焙 HD-2D 实景图 (shop/market/park/milktea/mahjong/county_map)
   - 角色层：1:5.5 写实人体比例精细 32-bit 阴影像素小人 + 头顶写实立绘微缩圆章名牌
   - 动态光影：晨光金辉、午后暖阳、夜晚万家灯火与灯笼点光源光晕
   ========================================================================== */

(function () {
  const LW = 640;
  const LH = 360;

  class PixelWorld {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};

      // 640x360 精细 HD-2D 离屏合成画布
      this.buf = document.createElement('canvas');
      this.buf.width = LW;
      this.buf.height = LH;
      this.bctx = this.buf.getContext('2d');
      this.bctx.imageSmoothingEnabled = false;

      this.mode = 'scene'; // 'scene' | 'county_map'
      this.sceneId = 'shop';
      this.tick = 0;
      this.lastTime = 0;

      // 主角红娘掌柜状态（640x360 坐标系）
      this.player = {
        x: 316,
        y: 268,
        tx: 316,
        ty: 268,
        dir: 1,
        walking: false,
        walkFrame: 0,
        pendingTarget: null
      };

      this.keys = {};
      this.hoverEntity = null;
      this.mouse = { px: -1, py: -1 };
      this.entities = [];
      this.mapNodes = [];
      this.particles = [];
      this.ripples = [];

      this.bindEvents();
      this.resize();
      if(window.ResizeObserver){
        this.resizeObserver=new ResizeObserver(()=>this.resize());
        this.resizeObserver.observe(canvas);
      }
      window.addEventListener('resize', () => this.resize());
      requestAnimationFrame((ts) => this.loop(ts));
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(640, Math.floor(rect.width * dpr));
      const h = Math.max(360, Math.floor(rect.height * dpr));
      this.compactLabels=rect.width<580;
      this.pixelRatio=w/Math.max(1,rect.width);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    toLogicalCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const px = ((clientX - rect.left) / Math.max(1, rect.width)) * LW;
      const py = ((clientY - rect.top) / Math.max(1, rect.height)) * LH;
      return { px, py };
    }

    bindEvents() {
      this.canvas.addEventListener('mousemove', (e) => {
        this.mouse = this.toLogicalCoords(e.clientX, e.clientY);
        this.updateHover();
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.mouse = { px: -1, py: -1 };
        this.hoverEntity = null;
        this.canvas.style.cursor = 'default';
      });

      this.canvas.addEventListener('click', (e) => {
        if (this.view3d?.dragged()) return;
        const pt = this.toLogicalCoords(e.clientX, e.clientY);
        this.handleClick(pt.px, pt.py);
      });

      window.addEventListener('keydown', (e) => {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
        if (document.querySelector('dialog[open]')) return;
        if (document.querySelector('.modal-overlay:not(.is-hidden), .encounter-drawer:not(.is-hidden)')) return;
        const k = e.key.toLowerCase();
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
          if (k.startsWith('arrow')) e.preventDefault();
          this.keys[k] = true;
          this.player.pendingTarget = null;
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.key.toLowerCase()] = false;
      });

      window.addEventListener('blur', () => {
        this.keys = {};
      });
    }

    setMode(mode, sceneId) {
      this.mode = mode;
      if (sceneId) this.sceneId = sceneId;
      if (mode === 'scene') window.SceneArt.loadPhoto(this.sceneId);
      this.hoverEntity = null;
      this.player.x = 316;
      this.player.y = 274;
      this.player.tx = 316;
      this.player.ty = 274;
      this.player.pendingTarget = null;
      this.rebuildEntities();
    }

    triggerRipple(sceneId, isPositive) {
      const cfg = window.GAME_CONFIG.SCENES[sceneId || 'shop'] || window.GAME_CONFIG.SCENES.shop;
      const x = Math.round((cfg.mapPos.x / 100) * LW);
      const y = Math.round((cfg.mapPos.y / 100) * LH);
      this.ripples.push({ x, y, r: 8, maxR: 185, positive: isPositive !== false, alpha: 1 });
    }

    // 名牌锚点：3D 时由镜头算出，画面外返回 null。
    place(ent) {
      return this.view3d?.active ? this.view3d.place(ent) : { x: ent.liveX ?? ent.x, y: ent.y };
    }

    spawnHeartBurst(px, py, text) {
      if (this.view3d?.active) ({ x: px, y: py } = this.view3d.spot(px, py));
      for (let i = 0; i < 7; i++) {
        this.particles.push({
          x: px + (Math.random() * 24 - 12),
          y: py - 18,
          vx: (Math.random() - 0.5) * 0.7,
          vy: -0.6 - Math.random() * 0.5,
          life: 48,
          color: '#e03e4e',
          text: i === 0 ? text : null
        });
      }
    }

    rebuildEntities() {
      const state = window.GameEngine ? window.GameEngine.state : null;
      if (!state) return;
      const n2=window.N2, town=window.N2Town, actor=n2?.actor();
      this.n2ActorSprite=actor?window.PortraitEngine.getPixelSpriteSpec(actor):null;
      this.playerLabel=actor?actor.name+'（我）':n2?.selectedId()?'人物暂不可用':'红娘掌柜（我）';
      this.hoverEntity=null;

      if (this.mode === 'county_map') {
        this.mapNodes = Object.values(window.GAME_CONFIG.SCENES).map((sc) => {
          const x = Math.round((sc.mapPos.x / 100) * LW);
          const y = Math.round((sc.mapPos.y / 100) * LH);
          const locked = town?town.locked(sc):state.level < sc.unlockLevel;
          const isGolden = sc.goldenPeriods.includes(state.period) || (sc.weekendHot && state.day % 7 >= 5);
          const count = actor?town.nearby(sc).length:sc.id === 'shop' ? state.walkIns.length : (state.sceneCandidates[sc.id] || []).length;
          return {
            type: 'map_node',
            id: sc.id,
            name: town?town.name(sc):sc.shortName,
            fullName: sc.name,
            x,
            y,
            w: 84,
            h: 58,
            locked,
            unlockLevel: sc.unlockLevel,
            isGolden,
            count,
            stamped:actor&&Boolean(town.read(sc.id).stamp),
            fam: actor?town.read(sc.id).familiarity||0:state.scenes[sc.id]?.familiarity || 0
          };
        });
        return;
      }

      const ents = [];
      const sid = this.sceneId;

      if (sid === 'shop') {
        ents.push({
          type: 'prop', id: 'prop_board', action: 'open_matchboard',
          name: actor?'我的临江手账':'红线牵线板', hint: actor?'看看走过的地方':'点击配对男女会员',
          x: 320, y: 98, w: 126, h: 66, standX: 320, standY: 188
        });
        ents.push({
          type: 'prop', id: 'prop_cabinet', action: 'open_dossiers',
          name: actor?'我的联络簿':'樟木档案柜', hint: actor?'找街坊聊聊':`已建档 ${state.members.length} 人`,
          x: 96, y: 126, w: 78, h: 80, standX: 112, standY: 196
        });
        ents.push({
          type: 'prop', id: 'prop_ledger', action: 'open_marriages',
          name: actor?'拜访亲友':'回访电话与喜账', hint: actor?'看看街坊家庭':`跟踪夫妻 ${state.marriages.length} 对`,
          x: 532, y: 138, w: 94, h: 58, standX: 506, standY: 204
        });
        ents.push({
          type: 'prop', id: 'prop_cat', action: 'pet_cat',
          name: '招财胖橘「红豆」', hint: '摸摸沾喜气',
          x: 440, y: 286, w: 36, h: 26, standX: 408, standY: 290
        });
        ents.push({
          type: 'prop', id: 'prop_door', action: 'open_map',
          name: '出门逛临江县', hint: '打开县城全景地图',
          x: 320, y: 344, w: 102, h: 28, standX: 320, standY: 322
        });

        if (state.staff.includes('receptionist')) {
          const staffFake = { id: 'npc_xiaomei', portraitRole:'staff_rec', name: '前台小妹', gender: 'F', age: 24 };
          ents.push({
            type: 'staff', id: 'staff_rec', action: 'talk_staff',
            char: staffFake,
            name: '前台小妹', badge: '自动奉茶留客中',
            x: 504, y: 194, w: 38, h: 58, standX: 468, standY: 214,
            sprite: window.PortraitEngine.getPixelSpriteSpec(staffFake)
          });
        }

        const shopSlots = [
          { x: 108, y: 215 },
          { x: 242, y: 213 },
          { x: 95, y: 317 },
          { x: 227, y: 316 }
        ];
        (actor?town.nearby():state.walkIns).forEach((char, idx) => {
          const pos = shopSlots[idx % shopSlots.length];
          ents.push({
            type: 'walkin',
            id: char.id,
            char,
            name: char.name,
            badge: actor?'来访的街坊':char.walkInTypeLabel || '登门问姻缘',
            bubble: '问询',
            x: pos.x,
            y: pos.y,
            baseX: pos.x,
            phase: idx * 1.7,
            w: 40,
            h: 62,
            standX: pos.x + 34,
            standY: pos.y + 10,
            sprite: window.PortraitEngine.getPixelSpriteSpec(char)
          });
        });

        const teaGuests = actor?town.guests():state.members.filter(m => m.status === 'single').slice(0, 2);
        const teaSlots = [{ x: actor?400:392, y: actor?316:236 }, { x: 537, y: 292 }];
        teaGuests.forEach((char, idx) => {
          const pos = teaSlots[idx % teaSlots.length];
          ents.push({
            type: 'member_visit',
            id: char.id,
            char,
            name: char.name,
            badge: actor?(n2.known(char.id)?'坐下叙旧':'打个招呼'):!char.unlockedHidden ? '可看茶话心事' : '在库会员',
            bubble: actor?'闲聊':!char.unlockedHidden ? '品茶' : '会员',
            x: pos.x,
            y: pos.y,
            baseX: pos.x,
            phase: idx * 2.1 + 0.6,
            w: 40,
            h: 62,
            standX: pos.x - 34,
            standY: pos.y + 10,
            sprite: window.PortraitEngine.getPixelSpriteSpec(char)
          });
        });
      } else {
        // 外出街景：左下角街口地图牌 + 关键关系人 + 街区单身路人
        ents.push({
          type: 'prop', id: 'prop_return_map', action: 'open_map',
          name: '临江街口路牌', hint: '打开全景地图切换街区',
          x: 58, y: 332, w: 88, h: 36, standX: 92, standY: 320
        });

        const keySpots = {
          market:     { x: 146, y: 204 },
          park:       { x: 186, y: 214 },
          milktea:    { x: 158, y: 202 },
          teachers:   { x: 178, y: 232 },
          industrial: { x: 154, y: 236 },
          station:    { x: 142, y: 228 },
          mahjong:    { x: 152, y: 206 },
          teahouse:   { x: 156, y: 214 },
          nightmarket:{ x: 150, y: 220 },
          nightclub:  { x: 154, y: 218 },
          ktv:             { x: 154, y: 218 },
          police_compound: { x: 148, y: 212 },
          dock_billiards:  { x: 156, y: 216 },
          intl_district:   { x: 152, y: 212 },
          film_studio:     { x: 154, y: 214 }
        };

        const sc = window.GAME_CONFIG.SCENES[sid];
        if (sc && sc.keyNpc) {
          const kn = sc.keyNpc;
          const knApp = kn.appearance || {};
          const knChar = {
            id: kn.id, name: kn.name,
            gender: knApp.gender || 'F',
            age: knApp.age || 32,
            appTier: knApp.appTier || 2,
            look: {}
          };
          const kp = keySpots[sid] || { x: 154, y: 212 };
          ents.push({
            type: 'key_npc',
            id: kn.id,
            keyNpc: kn,
            char: knChar,
            name: kn.name,
            badge: actor?'街坊 · '+kn.role:'街区熟人线人',
            bubble: '熟人',
            x: kp.x,
            y: kp.y,
            baseX: kp.x,
            phase: 0,
            w: 42,
            h: 64,
            standX: kp.x + 36,
            standY: kp.y + 12,
            sprite: window.PortraitEngine.getPixelSpriteSpec(knChar)
          });
        }

        const cands = actor?town.nearby(sc):state.sceneCandidates[sid] || [];
        const spots = [
          { x: 288, y: 232 },
          { x: 416, y: 218 },
          { x: 528, y: 256 },
          { x: 356, y: 294 },
          { x: 228, y: 292 }
        ];
        cands.forEach((char, idx) => {
          const pos = spots[idx % spots.length];
          const fam = actor?town.read(sid).familiarity||0:state.scenes[sid]?.familiarity || 0;
          const met=actor?n2.known(char.id):char.greeted;
          const styleObj = window.GAME_CONFIG.STYLE_TAGS.find(s => s.id === char.styleTag);
          const roughTag = fam >= 25
            ? `${char.age}岁 · ${actor?town.job(char,actor):char.job}`
            : `${char.gender === 'F' ? '女' : '男'} · ${styleObj ? styleObj.name : '街坊'}气质`;
          ents.push({
            type: 'candidate',
            id: char.id,
            char,
            name: met?char.name:actor?(styleObj?.name||'路过的')+'街坊':`${sc.shortName}${char.gender === 'F' ? '姑娘' : '青年'}`,
            badge: roughTag,
            bubble: met?(actor?'叙旧':'可建档'):'搭话',
            x: pos.x,
            y: pos.y,
            baseX: pos.x,
            wander: 18,
            phase: idx * 1.9 + 0.5,
            w: 40,
            h: 62,
            standX: pos.x - 34,
            standY: pos.y + 10,
            sprite: window.PortraitEngine.getPixelSpriteSpec(char)
          });
        });
      }

      if(actor&&sid==='shop'){
        const char=n2.matchmaker();
        ents.push({type:'n2_npc',id:char.id,char,name:char.name,badge:'事务所店主',x:373,y:201,w:38,h:58,
          standX:407,standY:224,sprite:n2.redSprite()});
      }
      this.entities = actor?ents.filter(e=>e.char?.id!==actor.id):ents;
      if (this.player && this.player.pendingTarget) {
        this.player.pendingTarget=this.entities.find(e=>e.id===this.player.pendingTarget.id)||null;
      }
    }

    updateHover() {
      const { px, py } = this.mouse;
      if (px < 0 || py < 0) {
        this.hoverEntity = null;
        return;
      }
      let hit = null;
      if (this.view3d?.active) {
        hit = this.mode === 'county_map' ? null : [...this.entities].sort((a, b) => b.y - a.y)
          .find(({ tagBounds: b }) => b && px >= b.left && px <= b.right && py >= b.top && py <= b.bottom);
        hit ||= this.view3d.pick(px, py);
      } else if (this.mode === 'county_map') {
        for (const n of this.mapNodes) {
          if (Math.abs(px - n.x) <= 49 && py>=n.y-29 && py<=n.y+45) {
            hit = n;
            break;
          }
        }
      } else {
        const sorted = [...this.entities].sort((a, b) => b.y - a.y);
        const tag=sorted.find(({tagBounds:b})=>b&&px>=b.left&&px<=b.right&&py>=b.top&&py<=b.bottom);
        if(tag)hit=tag;
        else for (const ent of sorted) {
          const ex = ent.liveX !== undefined ? ent.liveX : ent.x;
          const ey = ent.y;
          if (Math.abs(px - ex) <= ent.w * 0.62 && py >= ey - ent.h && py <= ey + 12) {
            hit = ent;
            break;
          }
        }
      }
      this.hoverEntity = hit;
      this.canvas.style.cursor = hit ? 'pointer' : (this.mode === 'scene' ? 'crosshair' : 'default');
    }

    handleClick(px, py) {
      // A tap need not be preceded by a mousemove.
      this.mouse={px,py};
      this.updateHover();
      if (this.mode === 'county_map') {
        if (this.hoverEntity && this.cb.onSelectMapScene) {
          window.AudioSys.play('click');
          this.cb.onSelectMapScene(this.hoverEntity.id);
        }
        return;
      }

      if (this.hoverEntity) {
        const target = this.hoverEntity;
        window.AudioSys.play('click');
        const destX = Math.max(44, Math.min(LW - 44, target.standX || target.x));
        const destY = Math.max(176, Math.min(LH - 22, target.standY || target.y + 14));
        const dist = Math.hypot(this.player.x - destX, this.player.y - destY);
        if (dist < 32) {
          this.triggerEntityInteraction(target);
        } else {
          this.player.tx = destX;
          this.player.ty = destY;
          this.player.pendingTarget = target;
        }
        return;
      }

      const ground = this.view3d?.active ? this.view3d.floor(px, py) : { x: px, y: py };
      if (!ground) return;
      const walkY = Math.max(176, Math.min(LH - 20, ground.y));
      const walkX = Math.max(36, Math.min(LW - 36, ground.x));
      this.player.tx = walkX;
      this.player.ty = walkY;
      this.player.pendingTarget = null;
      this.particles.push({ x: this.view3d?.active ? px : walkX, y: this.view3d?.active ? py : walkY, vx: 0, vy: -0.25, life: 20, color: '#f5d076' });
    }

    triggerEntityInteraction(ent) {
      if (!ent) return;
      this.player.dir = (ent.liveX || ent.x) >= this.player.x ? 1 : -1;
      if (ent.action === 'pet_cat') {
        window.AudioSys.play('meow');
        this.spawnHeartBurst(ent.x, ent.y - 18, '喵~ 喜气盈门!');
        if (this.cb.onPetCat) this.cb.onPetCat();
        return;
      }
      if (this.cb.onInteractEntity) {
        this.cb.onInteractEntity(ent);
      }
    }

    update(dt) {
      this.tick += dt;

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += dt * 76;
        rp.alpha = Math.max(0, 1 - rp.r / rp.maxR);
        if (rp.r >= rp.maxR) this.ripples.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      if (this.mode !== 'scene') return;

      for (const ent of this.entities) {
        if (ent.wander) {
          const prev = ent.liveX ?? ent.baseX;
          ent.liveX = ent.baseX + Math.sin(this.tick * 0.85 + ent.phase) * ent.wander;
          ent.moving = Math.abs(ent.liveX - prev) > 0.04;
        } else {
          ent.liveX = ent.x;
          ent.moving = false;
        }
      }

      let kx = 0, ky = 0;
      if (this.keys['a'] || this.keys['arrowleft']) kx -= 1;
      if (this.keys['d'] || this.keys['arrowright']) kx += 1;
      if (this.keys['w'] || this.keys['arrowup']) ky -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) ky += 1;

      if ((kx || ky) && this.view3d?.active) [kx, ky] = this.view3d.steer(kx, ky);

      const speed = 152 * dt;
      if (kx !== 0 || ky !== 0) {
        this.player.x = Math.max(36, Math.min(LW - 36, this.player.x + kx * speed));
        this.player.y = Math.max(176, Math.min(LH - 20, this.player.y + ky * speed));
        this.player.tx = this.player.x;
        this.player.ty = this.player.y;
        if (kx !== 0) this.player.dir = kx > 0 ? 1 : -1;
        this.player.walking = true;
        this.player.walkFrame += dt * 9;
      } else {
        const dx = this.player.tx - this.player.x;
        const dy = this.player.ty - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3.2) {
          const step = Math.min(dist, speed * 1.25);
          this.player.x += (dx / dist) * step;
          this.player.y += (dy / dist) * step;
          if (Math.abs(dx) > 0.8) this.player.dir = dx > 0 ? 1 : -1;
          this.player.walking = true;
          this.player.walkFrame += dt * 10;
        } else {
          this.player.walking = false;
          if (this.player.pendingTarget) {
            const t = this.player.pendingTarget;
            this.player.pendingTarget = null;
            this.triggerEntityInteraction(t);
          }
        }
      }
    }

    // ====================== 1:5.5 写实人体比例精细 32-Bit 像素角色精灵 ======================
    drawHD2DHumanSprite(x, y, spec, isWalking, frame, isHover, isPlayer) {
      const ctx = this.bctx;
      const ix = Math.round(x);
      const iy = Math.round(y);
      const walkPhase = isWalking ? Math.sin(frame * 1.4) : 0;
      const bob = isWalking ? Math.round(Math.abs(walkPhase) * -2) : (Math.sin(this.tick * 2.2 + x) > 0.3 ? -1 : 0);
      const legL = Math.round(walkPhase * 3);
      const legR = -legL;

      const shade = (hex, d) => {
        const c = (hex || '#334455').replace('#', '');
        const n = parseInt(c, 16) || 0x334455;
        const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + d));
        const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + d));
        const b = Math.max(0, Math.min(255, (n & 255) + d));
        return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
      };

      // 1. 地面柔和环境遮蔽投影与悬停金圈
      ctx.fillStyle = 'rgba(18, 12, 10, 0.34)';
      ctx.beginPath();
      ctx.ellipse(ix, iy, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isHover || isPlayer) {
        ctx.strokeStyle = isHover ? '#ffd166' : 'rgba(235, 82, 82, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(ix, iy, 13, 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const skin = spec.skin || '#f4d4be';
      const skinDark = shade(skin, -22);
      const hair = spec.hair || '#261e1b';
      const hairLight = shade(hair, 26);
      const top = spec.top || '#c82829';
      const topDark = shade(top, -24);
      const topLight = shade(top, 18);
      const bottom = spec.bottom || '#2c333d';

      // 2. 鞋履与修长双腿 (y-16 .. y)
      ctx.fillStyle = '#211c1a';
      ctx.fillRect(ix - 6, iy - 3 + Math.min(0, legL), 5, 3);
      ctx.fillRect(ix + 1, iy - 3 + Math.min(0, legR), 5, 3);

      if (spec.isFemale) {
        // 修身长裤或及膝半裙
        ctx.fillStyle = bottom;
        ctx.fillRect(ix - 6, iy - 17 + bob, 12, 9);
        ctx.fillStyle = shade(bottom, -18);
        ctx.fillRect(ix - 1, iy - 16 + bob, 2, 8);
        ctx.fillStyle = skinDark;
        ctx.fillRect(ix - 5, iy - 8 + Math.min(0, legL), 4, 5);
        ctx.fillRect(ix + 1, iy - 8 + Math.min(0, legR), 4, 5);
      } else {
        ctx.fillStyle = bottom;
        ctx.fillRect(ix - 6, iy - 17 + Math.min(0, legL), 5, 14);
        ctx.fillStyle = shade(bottom, -16);
        ctx.fillRect(ix + 1, iy - 17 + Math.min(0, legR), 5, 14);
      }

      // 3. 外套/上衣躯干与立体衣襟 (y-33 .. y-16)
      const torsoY = iy - 33 + bob;
      const torsoW = spec.isFemale ? 14 : 16;
      const tx0 = ix - torsoW / 2;

      // 后层长发披肩
      if (spec.longHair) {
        ctx.fillStyle = shade(hair, -14);
        ctx.fillRect(ix - 8, iy - 43 + bob, 16, 17);
      }

      // 衣身主色与左右明暗体积
      ctx.fillStyle = top;
      ctx.fillRect(tx0, torsoY, torsoW, 17);
      ctx.fillStyle = topLight;
      ctx.fillRect(tx0, torsoY, 4, 16);
      ctx.fillStyle = topDark;
      ctx.fillRect(tx0 + torsoW - 4, torsoY, 4, 16);

      // 内搭衬衫领与V字衣襟
      ctx.fillStyle = spec.inner || '#f7f3eb';
      ctx.fillRect(ix - 2, torsoY, 4, 11);
      ctx.fillStyle = topDark;
      ctx.fillRect(ix - 3, torsoY + 1, 1, 10);
      ctx.fillRect(ix + 2, torsoY + 1, 1, 10);

      // 自然摆动双臂与手部
      ctx.fillStyle = topDark;
      ctx.fillRect(tx0 - 3, torsoY + 1 - Math.round(legL * 0.4), 3, 12);
      ctx.fillStyle = top;
      ctx.fillRect(tx0 + torsoW, torsoY + 1 - Math.round(legR * 0.4), 3, 12);
      ctx.fillStyle = skin;
      ctx.fillRect(tx0 - 3, torsoY + 13 - Math.round(legL * 0.4), 3, 3);
      ctx.fillRect(tx0 + torsoW, torsoY + 13 - Math.round(legR * 0.4), 3, 3);

      // 主角红娘手持烫金红线手账册
      if (isPlayer && !this.n2ActorSprite) {
        ctx.fillStyle = '#9e191d';
        ctx.fillRect(tx0 + torsoW + 1, torsoY + 8, 5, 7);
        ctx.fillStyle = '#f2c968';
        ctx.fillRect(tx0 + torsoW + 2, torsoY + 9, 3, 5);
      }

      // 4. 脖颈与写实比例头部 (y-48 .. y-33)
      ctx.fillStyle = skinDark;
      ctx.fillRect(ix - 2, torsoY - 3, 4, 4);

      const headY = torsoY - 15;
      // 面部轮廓与柔和下颌
      ctx.fillStyle = skin;
      ctx.fillRect(ix - 6, headY + 2, 12, 11);
      ctx.fillRect(ix - 5, headY + 13, 10, 1);
      ctx.fillStyle = skinDark;
      ctx.fillRect(ix + 4, headY + 3, 2, 9);

      // 发顶、发丝高光与鬓角/发髻
      ctx.fillStyle = hair;
      ctx.fillRect(ix - 7, headY - 1, 14, 5);
      ctx.fillRect(ix - 7, headY + 2, 2, 6);
      ctx.fillRect(ix + 5, headY + 2, 2, 6);
      ctx.fillStyle = hairLight;
      ctx.fillRect(ix - 4, headY, 7, 2);

      if (spec.bunHair) {
        ctx.fillStyle = hair;
        ctx.fillRect(ix - 3, headY - 4, 6, 3);
        if (isPlayer) {
          ctx.fillStyle = '#e03e4e';
          ctx.fillRect(ix + 2, headY - 3, 2, 2);
        }
      }

      // 自然眉眼与镜框细节
      ctx.fillStyle = '#241a18';
      ctx.fillRect(ix - 4, headY + 7, 2, 2);
      ctx.fillRect(ix + 2, headY + 7, 2, 2);
      ctx.fillStyle = '#c97b6e';
      ctx.fillRect(ix - 1, headY + 11, 2, 1);

      if (spec.hasGlasses) {
        ctx.fillStyle = '#c9a24d';
        ctx.fillRect(ix - 5, headY + 6, 4, 1);
        ctx.fillRect(ix + 1, headY + 6, 4, 1);
      }
    }

    // ====================== 全景县城地图绘制 ======================
    drawCountyMap(state) {
      const baked = window.SceneArt.getBakedScene('county_map');
      if (baked) {
        this.bctx.drawImage(baked, 0, 0, LW, LH);
      }

      // 穿梭的临江县绿皮公交车
      const busX = Math.floor(((window.M3Tools.graphics.motion ? this.tick : 4) * 38) % (LW + 60)) - 30;
      this.bctx.fillStyle = 'rgba(0,0,0,0.28)';
      this.bctx.fillRect(busX + 2, 260, 32, 4);
      this.bctx.fillStyle = '#28664b';
      this.bctx.fillRect(busX, 246, 32, 15);
      this.bctx.fillStyle = '#e4efe9';
      this.bctx.fillRect(busX + 3, 249, 26, 5);
      this.bctx.fillStyle = '#d9b252';
      this.bctx.fillRect(busX, 255, 32, 2);

      // 8大场景精致微缩地标建筑
      for (const node of this.mapNodes) {
        const isHover = this.hoverEntity && this.hoverEntity.id === node.id;
        const bx = node.x - 26;
        const by = node.y - 20;

        this.bctx.fillStyle = 'rgba(12, 10, 8, 0.34)';
        this.bctx.fillRect(bx - 2, by + 32, 56, 7);

        if (isHover) {
          this.bctx.strokeStyle = '#ffd166';
          this.bctx.lineWidth = 2.5;
          this.bctx.strokeRect(bx - 4, by - 4, 60, 42);
        }

        this.bctx.globalAlpha=node.locked?.64:1;
        this.bctx.drawImage(window.SceneArt.landmark(node.id,state.period===2),node.x-38,node.y-27);
        this.bctx.globalAlpha=1;
      }

      this.applyTimeOfDayLighting(state, true);
    }

    // ====================== 8大可走动实景小地图绘制 ======================
    drawSceneInterior(state) {
      const sid = this.sceneId;
      const photo = window.SceneArt.getPhoto(sid);

      if (photo) {
        this.bctx.imageSmoothingEnabled = true;
        this.bctx.drawImage(photo, 0, 0, LW, LH);
        this.bctx.imageSmoothingEnabled = false;
      } else {
        const baked = window.SceneArt.getBakedScene(sid, state.shopTier || 1);
        if (baked) {
          this.bctx.drawImage(baked, 0, 0, LW, LH);
        }
      }

      // 外出街景左下角精致木质指路牌
      if (sid !== 'shop') {
        this.bctx.fillStyle = 'rgba(0,0,0,0.3)';
        this.bctx.fillRect(46, 338, 24, 5);
        this.bctx.fillStyle = '#4f3222';
        this.bctx.fillRect(55, 310, 6, 30);
        this.bctx.fillStyle = '#a91d22';
        this.bctx.fillRect(36, 302, 46, 15);
        this.bctx.strokeStyle = '#f2c968';
        this.bctx.lineWidth = 1.2;
        this.bctx.strokeRect(38, 304, 42, 11);
      }

      // 深度排序绘制所有在场人物与红娘主角
      const drawList = [];
      for (const ent of this.entities) {
        if (ent.sprite) {
          drawList.push({
            y: ent.y,
            fn: () => {
              const isHov = this.hoverEntity && this.hoverEntity.id === ent.id;
              this.drawHD2DHumanSprite(
                ent.liveX || ent.x,
                ent.y,
                ent.sprite,
                Boolean(ent.moving),
                this.tick * 3.2 + (ent.phase || 0),
                isHov,
                false
              );
            }
          });
        }
      }

      drawList.push({
        y: this.player.y,
        fn: () => {
          this.drawHD2DHumanSprite(
            this.player.x,
            this.player.y,
            this.n2ActorSprite || { isFemale: true, skin: '#fde4d2', hair: '#261a17', bunHair: true, top: '#c82829', inner: '#fff7ee', bottom: '#2b2329' },
            this.player.walking,
            this.player.walkFrame,
            false,
            true
          );
        }
      });

      drawList.sort((a, b) => a.y - b.y).forEach(item => item.fn());

      if (window.M3Tools.graphics.particles) for (const p of this.particles) {
        this.bctx.fillStyle = p.color;
        this.bctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 3);
      }

      this.applyTimeOfDayLighting(state, false);
    }

    // 晨光 / 午后 / 夜晚灯火动态光影滤镜
    applyTimeOfDayLighting(state, isMap) {
      if (!window.M3Tools.graphics.lighting) return;
      const ctx = this.bctx;
      if (state.period === 0) {
        // 清晨柔和金粉晨曦
        ctx.fillStyle = 'rgba(255, 236, 200, 0.07)';
        ctx.fillRect(0, 0, LW, LH);
      } else if (state.period === 2 && (isMap || this.sceneId !== 'shop')) {
        // 夜晚靛蓝暮色 + 街灯暖光池
        ctx.fillStyle = 'rgba(18, 26, 52, 0.28)';
        ctx.fillRect(0, 0, LW, LH);
        const lights = isMap ? [[296, 186, 90], [160, 118, 70], [420, 240, 80]] : [[150, 180, 120], [480, 190, 130]];
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        lights.forEach(([lx, ly, lr]) => {
          const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
          g.addColorStop(0, 'rgba(255, 204, 112, 0.28)');
          g.addColorStop(1, 'rgba(255, 204, 112, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
        });
        ctx.restore();
      }
    }

    // ====================== 高清写实微缩头像徽章与悬浮名牌层 ======================
    drawCrispOverlays(state) {
      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const sx = cw / LW;
      const sy = ch / LH;
      const compact=this.compactLabels;
      const fontPx = Math.max(Math.min(Math.round(23*sx),Math.round((compact?10.5:12)*this.pixelRatio)), Math.round(cw / 68));

      ctx.save();
      ctx.textBaseline = 'middle';

      if (this.mode === 'county_map') {
        ctx.textAlign = 'center';
        for (const rp of this.ripples) {
          ctx.beginPath();
          ctx.arc(rp.x * sx, rp.y * sy, rp.r * sx, 0, Math.PI * 2);
          ctx.strokeStyle = rp.positive
            ? `rgba(214, 40, 40, ${rp.alpha.toFixed(2)})`
            : `rgba(55, 60, 70, ${rp.alpha.toFixed(2)})`;
          ctx.lineWidth = Math.max(2, 2.8 * sx);
          ctx.stroke();
        }

        for (const n of this.mapNodes) {
          const at = this.place(n);
          if (!at) continue;
          const cx = at.x * sx;
          const cy = (at.y + 26) * sy;
          const isHov = this.hoverEntity && this.hoverEntity.id === n.id;

          ctx.font = `600 ${fontPx}px "Noto Sans SC", sans-serif`;
          const label = compact?n.name:n.name+(n.locked?' Lv.'+n.unlockLevel:n.stamped?' ✓':n.count?' · '+n.count:'');
          const tw = Math.min(98*sx,ctx.measureText(label).width+14*sx);
          const th = fontPx + 10*sx;

          ctx.fillStyle = isHov||state.currentScene===n.id?'#b8252a':n.stamped?'#1a6056':n.locked?'#504d49':'rgba(26,19,17,0.93)';
          ctx.beginPath();
          ctx.roundRect(cx - tw / 2, cy - th / 2, tw, th, 7);
          ctx.fill();

          if (n.isGolden && !n.locked) {
            ctx.strokeStyle = '#f2c45a';
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          ctx.fillStyle = '#faf6ef';
          ctx.fillText(label, cx, cy + 0.5,tw-9*sx);
          if(compact&&(n.stamped||n.locked)){
            const tx=cx+23*sx,ty=cy-35*sy;
            ctx.fillStyle=n.locked?'#4a413b':'#136558';
            ctx.beginPath();ctx.arc(tx,ty,13*sx,0,Math.PI*2);ctx.fill();
            ctx.fillStyle='#fff3ba';
            ctx.fillText(n.locked?'L'+n.unlockLevel:'✓',tx,ty,21*sx);
          }
        }
      } else {
        for (const ent of this.entities) {
          const at = this.place(ent);
          if (!at) { ent.tagBounds = null; continue; }
          const ex = at.x * sx;
          const ey = (at.y - (ent.sprite ? 54 : 26)) * sy;
          const isHov = this.hoverEntity && this.hoverEntity.id === ent.id;

          if (ent.sprite) {
            // 带写实立绘微缩圆章的精致人物名牌
            ctx.font = `600 ${Math.round(fontPx * 0.94)}px "Noto Sans SC", sans-serif`;
            const avSize = Math.round(fontPx * (compact?1.22:1.55));
            const textStr = ent.name;
            const textW = Math.min(ctx.measureText(textStr).width,(compact?68:82)*sx);
            const pillW = avSize + textW + (compact?13:18)*sx;
            const pillH = avSize + 6*sx;
            const leftX = Math.max(1,Math.min(cw-pillW-1,ex-pillW/2));
            const topY = ey - pillH;
            ent.tagBounds={left:leftX/sx,right:(leftX+pillW)/sx,top:topY/sy,bottom:ey/sy};

            ctx.fillStyle = isHov ? '#c82829' : (ent.type === 'key_npc' ? 'rgba(136, 28, 30, 0.92)' : 'rgba(26, 19, 17, 0.86)');
            ctx.beginPath();
            ctx.roundRect(leftX, topY, pillW, pillH, pillH / 2);
            ctx.fill();
            ctx.strokeStyle = isHov ? '#ffd980' : 'rgba(232, 212, 184, 0.45)';
            ctx.lineWidth = 1.3;
            ctx.stroke();

            // 圆形写实微缩头像裁切绘制
            const avImg = ent.char ? window.PortraitEngine.getAvatarCanvasImage(ent.char) : null;
            const acx = leftX + 3*sx + avSize / 2;
            const acy = topY + pillH / 2;
            ctx.save();
            ctx.beginPath();
            ctx.arc(acx, acy, avSize / 2, 0, Math.PI * 2);
            ctx.clip();
            if (avImg && avImg.complete && avImg.naturalWidth > 0) {
              ctx.drawImage(avImg, acx - avSize / 2, acy - avSize / 2, avSize, avSize);
            } else {
              ctx.fillStyle = '#e8dfd1';
              ctx.fillRect(acx - avSize / 2, acy - avSize / 2, avSize, avSize);
            }
            ctx.restore();

            ctx.textAlign = 'left';
            ctx.fillStyle = '#faf6ef';
            ctx.fillText(textStr, leftX + avSize + (compact?6:9)*sx, acy + 0.5,textW);

            if (isHov && ent.badge) {
              ctx.textAlign = 'center';
              const subW = ctx.measureText(ent.badge).width + 16;
              ctx.fillStyle = '#faf6ef';
              ctx.beginPath();
              ctx.roundRect(ex - subW / 2, topY - fontPx - 11, subW, fontPx + 7, 5);
              ctx.fill();
              ctx.fillStyle = '#221916';
              ctx.fillText(ent.badge, ex, topY - (fontPx + 7) / 2 - 3.5);
            }
          } else if (isHov || ent.id === 'prop_board' || ent.id === 'prop_return_map') {
            ctx.textAlign = 'center';
            const showAlways = !isHov && (ent.id === 'prop_board' || ent.id === 'prop_return_map');
            const label = isHov ? `${ent.name} · ${ent.hint}` : ent.name;
            ctx.font = `600 ${Math.round(fontPx * (showAlways ? 0.86 : 0.92))}px "Noto Sans SC", sans-serif`;
            const tw = Math.min(cw-2,ctx.measureText(label).width + 16);
            const tx = Math.max(tw/2,Math.min(cw-tw/2,ex));
            const th = fontPx + 7;
            ctx.fillStyle = isHov ? '#c82829' : 'rgba(26, 19, 17, 0.76)';
            ctx.beginPath();
            ctx.roundRect(tx - tw / 2, ey - th, tw, th, 6);
            ctx.fill();
            ctx.fillStyle = '#faf6ef';
            ctx.fillText(label, tx, ey - th / 2 + 0.5,tw-10);
          }
        }

        ctx.textAlign = 'center';
        const me = this.place(this.player) || { x: -LW, y: -LH };
        const px = me.x * sx;
        const py = (me.y + 11) * sy;
        ctx.font = `600 ${fontPx}px "Noto Sans SC", sans-serif`;
        const labelWidth=Math.min(115*sx,ctx.measureText(this.playerLabel).width+14);
        const labelX=Math.max(labelWidth/2,Math.min(cw-labelWidth/2,px));
        ctx.fillStyle = this.n2ActorSprite?'#155449':'#962725';
        if (me.y > 0) {
        ctx.beginPath();ctx.roundRect(labelX-labelWidth/2,py-fontPx/2-3,labelWidth,fontPx+6,5);ctx.fill();
        ctx.fillStyle = '#fff8de';
        ctx.fillText(this.playerLabel, labelX, py,labelWidth-8);
        }

        if (window.M3Tools.graphics.particles) for (const p of this.particles) {
          if (this.view3d?.active) {
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x * sx, p.y * sy, 3 * sx, 3 * sy);
          }
          if (p.text) {
            ctx.font = `700 ${fontPx}px "Noto Sans SC", sans-serif`;
            ctx.fillStyle = '#ffe380';
            ctx.fillText(p.text, p.x * sx, p.y * sy);
          }
        }
      }

      ctx.restore();
    }

    loop(ts) {
      const dt = Math.min(0.05, (ts - (this.lastTime || ts)) / 1000);
      this.lastTime = ts;

      const state = window.GameEngine ? window.GameEngine.state : null;
      if (state && !document.hidden && !document.getElementById('m3Progress')) {
        this.update(dt);
        // Keep simulation and input at full speed behind the translucent dialog.
        const overlay = document.getElementById('modalOverlay');
        const covered = overlay && !overlay.classList.contains('is-hidden');
        const {mode} = window.M3Tools.graphics;
        if (this.player.walking || this.hoverEntity || covered || !this.activeAt) this.activeAt = ts;
        const idle = ts - this.activeAt > 3000;
        const fps = covered ? 10 : mode === 'eco' ? (idle ? 12 : 30)
          : mode === 'balanced' && idle ? 24 : 60;
        if (this.lastFPS !== fps || ts - this.lastDraw >= 1000 / fps - 0.1) {
          this.lastFPS = fps;
          this.lastDraw = ts;
          this.drawFrame(state);
        }
      }

      requestAnimationFrame((nextTs) => this.loop(nextTs));
    }

    drawFrame(state) {
      if (this.view3d?.draw(state)) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawCrispOverlays(state);
        return;
      }
      this.bctx.clearRect(0, 0, LW, LH);
      if (this.mode === 'county_map') {
        this.drawCountyMap(state);
      } else {
        this.drawSceneInterior(state);
      }

      this.ctx.imageSmoothingEnabled = false;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.drawImage(this.buf, 0, 0, this.canvas.width, this.canvas.height);
      this.drawCrispOverlays(state);
    }
  }

  window.PixelWorld = PixelWorld;
})();
