'use strict';

/* ==========================================================================
   《红线事务所》核心模拟经营与双向匹配引擎 (engine.js)
   涵盖：时间/节令推进、上门与街景人物生成、看茶深聊解锁心事、双向独立打分、
         约会支招小剧场、强制道具与强扭婚姻、婚后捂热与离婚归来、口碑五维与存档
   ========================================================================== */

(function () {
  const SAVE_KEY = 'red_thread_agency_a5_save_v1';
  const PRACTICE_SAVE_KEY = 'red_thread_agency_a5_practice_v1';
  const PRACTICE_CHECKPOINT_KEY = 'red_thread_agency_a5_practice_checkpoint_v1';
  const DIRECT_CHECKPOINT_KEY = 'red_thread_agency_a5_direct_checkpoint_v1';
  const PRACTICE_SESSION_KEY = 'red_thread_agency_a5_active_slot';

  // New random street visitors: 16–17, 18–35, 36–45, 46–70 (sum 100).
  const streetAgeWeights = {
    market:[1,74,21,4], park:[2,80,15,3], milktea:[5,89,5,1],
    teachers:[1,74,20,5], industrial:[0,77,20,3], station:[1,81,15,3],
    mahjong:[0,63,25,12], teahouse:[1,68,24,7], nightmarket:[2,85,11,2],
    nightclub:[0,93,6,1], ktv:[0,89,10,1], morning_alley:[1,74,19,6],
    creative_park:[3,86,9,2], river_jog:[3,84,11,2], old_town_lane:[2,72,20,6],
    office_plaza:[0,79,18,3], bistro_alley:[0,84,14,2], police_compound:[0,73,22,5],
    dock_billiards:[0,83,14,3], intl_district:[0,81,16,3], film_studio:[0,87,11,2]
  };
  function streetEncounterAge(sceneId, adultOnly) {
    const [teen,young,mid] = Object.hasOwn(streetAgeWeights,sceneId)?streetAgeWeights[sceneId]:[2,80,15,3];
    let roll=Math.random()*100;
    if(!adultOnly&&roll<teen)return randInt(16,17);
    roll-=teen+young;
    if(roll<0)return randInt(18,35);
    return roll<mid?randInt(36,45):randInt(46,70);
  }

  function getNextSaveUid(save) {
    let next = Number.isSafeInteger(save.nextUid) && save.nextUid >= 100 ? save.nextUid : 100;
    const bumpId = value => {
      if (typeof value !== 'string') return;
      for (const id of value.split('|')) {
        const match = /^(?:char|hb|m_sb|kid|mar|fr|date|tmp|evl|outside|preg|neighbor|background_parent|n2out)_(\d+)$/.exec(id);
        if (!match) continue;
        const n = Number(match[1]);
        if (Number.isSafeInteger(n) && n < Number.MAX_SAFE_INTEGER) next = Math.max(next, n + 1);
      }
    };
    const pending = [save];
    while (pending.length) {
      const entry = pending.pop();
      for (const [key, value] of Object.entries(entry)) {
        bumpId(key);
        if (value && typeof value === 'object') pending.push(value);
        else bumpId(value);
      }
    }
    return next;
  }

  const contestedCareer=job=>window.GAME_CONFIG.RARE_OCCUPATIONS?.find(item=>item.controversial&&item.name===job);
  const canHoldContestedCareer=(person,career)=>Number.isFinite(person?.age)&&person.age>=career.minAge&&career.genders.includes(person.gender);
  function normalizeContestedCareer(person){
    const career=contestedCareer(person?.job);
    if(!career)return;
    if(!canHoldContestedCareer(person,career)){
      person.job=Number.isFinite(person.age)&&person.age<18?'在读学生':'自由职业';
      if(person.rareOccName===career.name){person.isRareOccupation=false;person.rareOccName=null;}
    }else{
      person.isRareOccupation=true;
      person.rareOccName=career.name;
    }
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function weightedTier(mapObj) {
    const entries = Object.entries(mapObj);
    const total = entries.reduce((s, [, v]) => s + (v.weight || 10), 0);
    let r = Math.random() * total;
    for (const [k, v] of entries) {
      r -= (v.weight || 10);
      if (r <= 0) return Number(k);
    }
    return Number(entries[0][0]);
  }

  class MatchmakingEngine {
    constructor() {
      this.state = null;
      this.listeners = [];
      this.uid = 100;
      this.saveSlot = 'normal';
      this.formalBackup = null;
      this.saveBaseline = new Map();
      try {
        if (sessionStorage.getItem(PRACTICE_SESSION_KEY) === 'practice' && localStorage.getItem(PRACTICE_SAVE_KEY)) this.saveSlot = 'practice';
      } catch {}
      if (window.PortraitEngine && window.PortraitEngine.clearCache) window.PortraitEngine.clearCache();
    }

    onChange(fn) {
      this.listeners.push(fn);
    }

    emit(eventType, payload) {
      for (const fn of this.listeners) {
        fn(eventType, payload);
      }
    }

    isSandbox() { return this.saveSlot === 'practice'; }

    canUseSandboxTools() { return this.isSandbox(); }

    sandboxCheckpointKey() { return PRACTICE_CHECKPOINT_KEY; }

    previousFormalCheckpoint(restore=false) {
      if(this.isSandbox())return restore?{ok:false,msg:'请先返回正式游戏进度。'}:false;
      try {
        const raw=localStorage.getItem(DIRECT_CHECKPOINT_KEY);
        if(!restore)return Boolean(raw);
        return raw?this.importSaveJSON(raw):{ok:false,msg:'没有旧的正式档快照。'};
      }catch{return restore?{ok:false,msg:'无法读取旧的正式档快照。'}:false;}
    }

    currentSaveKey() { return this.isSandbox()?PRACTICE_SAVE_KEY:SAVE_KEY; }

    inspectM3FormalSave() {
      const key='red_thread_agency_m3_save_v1';
      try {
        const source=localStorage.getItem(key);
        if(source===null)return {ok:false,msg:'此浏览器没有 M3 正式档，可从 M3 导出 JSON 后导入。'};
        const preflight=window.R4Save.preflight(source,{engine:this});
        if(!preflight.ok||preflight.slot!=='normal')return {ok:false,msg:preflight.ok?'原档不是正式档，未复制。':preflight.msg};
        const decoded=window.R4Save.decode(source);
        if(!decoded.ok)return {ok:false,msg:'原档无法读取。'};
        return {ok:true,source,day:decoded.parsed.day,people:decoded.parsed.members.length};
      }catch{return {ok:false,msg:'浏览器无法读取 M3 正式档，未修改任何存档。'};}
    }

    copyM3FormalSave({expectedSource}={}) {
      if (this.isSandbox()) return {ok:false,msg:'请先返回 A5 正式档。'};
      const info=this.inspectM3FormalSave();
      if(!info.ok)return info;
      if(expectedSource!==undefined&&info.source!==expectedSource)return {ok:false,msg:'M3 原档在确认期间已变化，请重新核对，未复制。'};
      try{
        const result=this.importSaveJSON(info.source);
        return result.ok?{ok:true,msg:'已复制 M3 正式档到 A5，原档未改动。'}:result;
      }catch{return {ok:false,msg:'无法复制 M3 正式档，未修改原档。'};}
    }

    copyN2FormalSave({confirmed=false}={}) {
      if(this.isSandbox()) return confirmed?{ok:false,msg:'请先返回 A5 正式进度。'}:false;
      let raw;
      try { raw=localStorage.getItem('red_thread_agency_n2_save_v1'); }
      catch { return confirmed?{ok:false,msg:'浏览器无法读取 N2 存档，R4 进度未改动。'}:false; }
      if(!confirmed) return Boolean(raw);
      if(!raw) return {ok:false,msg:'此浏览器没有 N2 正式存档。'};
      const out=this.importSaveJSON(raw);
      return out.ok?{ok:true,msg:'已复制到 A5。N2 和 A5 测试沙盒均未改动。'}:out;
    }

    selectSaveSlot(slot) {
      this.saveSlot=slot;
      try { sessionStorage.setItem(PRACTICE_SESSION_KEY,slot); } catch {}
    }

    sandboxSaveInfo() {
      try {
        return {exists:Boolean(localStorage.getItem(PRACTICE_SAVE_KEY)), checkpoint:Boolean(localStorage.getItem(this.sandboxCheckpointKey()))};
      } catch { return {exists:false,checkpoint:false}; }
    }

    enterSandbox(kind) {
      if(this.isSandbox() || !['copy','fresh','resume'].includes(kind))return {ok:false,msg:'当前不能进入此沙盒模式'};
      const prev=this.state, uid=this.uid;
      const snapshot=JSON.stringify(this.savePayload());
      try {
        const stored=window.M3Storage.read(PRACTICE_SAVE_KEY);
        this.saveBaseline.set(PRACTICE_SAVE_KEY,stored);
        if(kind==='resume'&&!stored)return {ok:false,msg:'还没有沙盒存档。'};
        window.R4Scheduler?.cancelPendingTasks?.('enter_sandbox');
        this.formalBackup=snapshot;
        this.selectSaveSlot('practice');
        if(kind==='fresh') {
          // 暂停旧视图接收新开局的事件；启动成功后再刷新。
          const listeners=this.listeners;
          this.listeners=[];
          try { this.newGame(); } finally { this.listeners=listeners; }
        }else if(!this.loadOrNew({raw:kind==='copy'?snapshot:window.R4PracticeStore.read(stored),allowNew:false}).loaded) {
          throw Error('practice restore');
        }
        if(kind!=='resume' && this.state){
          delete this.state.r4Autonomy;
          delete this.state.r4AutonomySummary;
        }
        this.writeLiveSave(JSON.stringify(this.savePayload()));
        window.R4Index?.invalidate?.(this);
        return {ok:true,msg:'已进入独立沙盒。'};
      } catch {
        this.state=prev;this.uid=uid;this.selectSaveSlot('normal');
        window.R4Index?.invalidate?.(this);
        return {ok:false,msg:'打开沙盒失败，正式存档未改动。'};
      }
    }

    exitSandbox() {
      if(!this.isSandbox()) return {ok:false,msg:'当前已在正式档。'};
      try {
        if(!this.saveGame())return {ok:false,msg:'测试档未能写入。请先导出本页进度，再返回正式档。'};
        window.R4Scheduler?.onExitSandbox?.();
        const normal=window.M3Storage.read(SAVE_KEY);
        const source=normal!==null?normal:this.formalBackup;
        this.selectSaveSlot('normal');
        const loaded=Boolean(source)&&this.loadOrNew({raw:source,allowNew:false}).loaded;
        if(!loaded){this.selectSaveSlot('practice');return {ok:false,msg:'暂时无法读取正式档，仍保留在沙盒。'};}
        this.saveBaseline.set(SAVE_KEY,normal);
        this.formalBackup=null;
        window.R4Index?.invalidate?.(this);
        return {ok:true,msg:'已返回正式进度。'};
      } catch {this.selectSaveSlot('practice');return {ok:false,msg:'读取正式档失败，沙盒未关闭。'};}
    }

    sandboxCheckpoint(restore=false) {
      if(!this.canUseSandboxTools())return {ok:false,msg:'请先打开沙盒工具。'};
      try {
        if(restore){
          const raw=window.M3Storage.read(this.sandboxCheckpointKey());
          return raw ? this.importSaveJSON(raw) : {ok:false,msg:'你还没有保存测试快照。'};
        }
        window.M3Storage.write(this.sandboxCheckpointKey(),JSON.stringify(this.savePayload()));
        return {ok:true,msg:'已保存一份独立测试快照。'};
      }catch{return {ok:false,msg:'浏览器无法读写快照。'};}
    }

    // 初始化全新开局（3月1日 上午，资金¥30,000，口碑245分，3位初始会员+首批街景人物）
    newGame() {
      const cfg = window.GAME_CONFIG;
      this.uid = 100;

      const scenesState = {};
      Object.keys(cfg.SCENES).forEach((sid) => {
        scenesState[sid] = {
          familiarity: sid === 'shop' ? 100 : (sid === 'market' || sid === 'park' ? 12 : 5),
          npcFavor: 15,
          giftedThisWeek: false,
          favoredToday: false
        };
      });

      this.state = {
        version: cfg.VERSION,
        weeklyDateCreditSchema: 1,
        year: 1,
        month: 3,
        dayOfMonth: 1,
        day: 1,         // 累计天数
        period: 0,      // 0上午 1下午 2晚上
        money: 30000,
        regFee: 99,
        shopTier: 1,
        level: 1,
        skills: {
          affinity: 32,   // 亲和力：搭话、安抚
          insight: 28,    // 眼力：评分预估精度、识破与看穿心事
          eloquence: 28,  // 口才：说合、约会打圆场、强制加成
          planning: 15    // 策划：专场活动效果
        },
        reputation: {
          reliable: 20,   // 靠谱度 0.3
          success: 15,    // 成功率 0.2
          conscience: 40, // 良心   0.25
          discreet: 30,   // 嘴严   0.15
          prestige: 10    // 排面   0.1
        },
        currentScene: 'shop',
        scenes: scenesState,
        members: [],
        walkIns: [],
        sceneCandidates: {},
        pairBonds: {},      // key: "maleId|femaleId" -> { dates:0, positiveDates:0, bonusA:0, forceVal:0, usedItems:[], lastFeedback:'' }
        selectedMaleId: null,
        selectedFemaleId: null,
        friends: [],
        dating: [],
        marriages: [],
        staff: [],
        alliances: [],
        activityCooldowns: {},
        sweetTongueUsedDay: -1,
        trainedThisMonth: false,
        r453Ledger: {income:0,expense:0,rows:[]},
        annualBase: {totalIncome:0, totalExpense:0, totalDeals:0, divorces:0, births:0},
        stats: {
          totalDeals: 0,
          forcedDeals: 0,
          divorces: 0,
          warmedUpCount: 0,
          totalIncome: 0,
          totalExpense: 0,
          revisitCount: 0,
          matchStreak: 0,
          bestStreak: 0,
          affairsResolved: 0,
          identitiesRevealed: 0,
          secretCrises: 0,
          intelSweeps: 0,
          refunds: 0,
          fullRefunds: 0,
          refundAmount: 0,
          births: 0,
          datingStarted: 0,
          breakups: 0
        },
        handbook: [],
        achievements: [],
        usedHandcraftedIds: [],
        seenStoryEvents: [],
        commissions: [],
        completedCommissions: 0,
        weather: 'sunny',
        decorUpgrades: [],
        pausedOrders: false,
        eventLog: [],
        inventory: {},
        archivedStats: {
          count: 0,
          totalSatisfactionSum: 0,
          warmedCount: 0,
          sameSexCount: 0,
          totalChildren: 0
        },
        headline: '老街春风拂面，古榕茶馆与滨江夜市今年热闹开张，欢迎来问姻缘！',
        sandboxSpawn: {
          enabled: false,
          minAge: 16,
          maxAge: 70,
          femalePct: 80,
          preferredJob: '',
          rareJobMult: 1,
          preferPregnant: false,
          preferCharm: false,
          preferSameSex: false
        }
      };

      window.M3MonthlyReport?.ensure(this.state);
      // 载入3张亲戚介绍的初始会员卡（2女1男：林晓薇、周建军、苏晴）
      cfg.HANDCRAFTED_CHARACTERS.filter(c => c.starter).forEach((tpl) => {
        const ch = this.instantiateCharacter(tpl, true);
        ch.knownMainTrait = true; // 亲戚介绍已知基本脾性
        this.state.members.push(ch);
        this.state.usedHandcraftedIds.push(tpl.id);
      });

      this.state.selectedMaleId = 'c_zhoujianjun';
      this.state.selectedFemaleId = 'c_linxiaowei';

      // 生成首日上门客与各场景候选人
      this.refreshAllSceneCandidates();
      this.spawnDailyWalkIns(true);
      this.refreshCommissions();
      this.rollWeather();
      this.checkCareerAchievements();
      this.refreshHeadline();

      window.R4Scheduler?.cancelPendingTasks?.('new_game');
      window.R4Index?.invalidate?.(this);
      this.addHandbook('开业大吉', '3月1日清晨，老街巷口的「红线事务所」正式揭牌！三张亲戚托付的档案摆上了案头，门口已有街坊探头张望。');
      this.saveGame();
      this.emit('init', this.state);
      return this.state;
    }

    // Read-only validation shared by boot and the recovery listing.
    validSaveCore(parsed) {
      const cfg = window.GAME_CONFIG;
      if (window.R4Save) {
        const ver = window.R4Save.detectVersion(parsed);
        if (Number.isNaN(ver) || window.R4Save.isFutureVersion(ver)) return false;
      }
      return Boolean(parsed && Array.isArray(parsed.members) && parsed.reputation &&
            typeof parsed.reputation === 'object' && !Array.isArray(parsed.reputation) &&
            ['year', 'month', 'dayOfMonth', 'day', 'money'].every(key => Number.isFinite(parsed[key])) &&
            Number.isInteger(parsed.shopTier) && Boolean(cfg.SHOP_TIERS[parsed.shopTier - 1]) &&
            Number.isInteger(parsed.period) && Boolean(cfg.PERIODS[parsed.period]));
    }

    loadOrNew({ raw: incoming, allowNew = true } = {}) {
      const previousState=this.state, previousUid=this.uid;
      const live=incoming===undefined, key=this.currentSaveKey();
      let readOK=false, raw;
      try {
        raw=live?localStorage.getItem(key):incoming;
        readOK=true;
        if (live) raw=window.M3Storage.decode(raw);
        if (raw) {
          const parsed = JSON.parse(live && this.isSandbox() ? window.R4PracticeStore.read(raw) : raw);
          const cfg = window.GAME_CONFIG;
          if (this.validSaveCore(parsed)) {
            parsed.currentScene = Object.hasOwn(cfg.SCENES, parsed.currentScene) ? parsed.currentScene : 'shop';
            parsed.sceneCandidates = parsed.sceneCandidates || {};
            parsed.staff = parsed.staff || [];
            parsed.alliances = parsed.alliances || [];
            parsed.reputation = Object.assign({ reliable: 20, success: 15, conscience: 40, discreet: 30, prestige: 10 }, parsed.reputation);

            if (!parsed.scenes) {
              parsed.scenes = {};
              Object.keys(window.GAME_CONFIG.SCENES).forEach((sid) => {
                parsed.scenes[sid] = {
                  familiarity: sid === 'shop' ? 100 : 10,
                  npcFavor: 15,
                  giftedThisWeek: false,
                  favoredToday: false
                };
              });
            }
            // 自动迁移旧版存档人物立绘配置至 V2 写实立绘母版
            const migrateList = (arr) => (arr || []).forEach((ch) => {
              normalizeContestedCareer(ch);
              if (ch && ch.look && !ch.look._v2Resolved) {
                delete ch.look.templateId;
                if (!window.GAME_CONFIG.MAIN_TRAITS[ch.mainTrait]) {
                  ch.mainTrait = ch.mainTrait === 'sunny' ? 'gentle' : 'honest';
                }
                if (ch.styleTag && !window.GAME_CONFIG.STYLE_TAGS.some(st => st.id === ch.styleTag)) {
                  ch.styleTag = 'neighbor';
                }
                if (ch.hiddenTrait && ch.hiddenTrait !== 'none' && !window.GAME_CONFIG.HIDDEN_TRAITS.some(h => h.id === ch.hiddenTrait)) {
                  ch.hiddenTrait = 'secretly_insecure';
                }
                ch.starred = Boolean(ch.starred);
                if (ch.hiddenIdentity === undefined) ch.hiddenIdentity = null;
                window.PortraitEngine.resolveLook(ch);
              }
            });
            migrateList(parsed.members);
            migrateList(parsed.walkIns);
            Object.values(parsed.sceneCandidates || {}).forEach(migrateList);
            (parsed.marriages || []).forEach((m) => {
              if (m.male) migrateList([m.male]);
              if (m.female) migrateList([m.female]);
              if(Array.isArray(m.outsideRelations))m.outsideRelations.forEach(row=>normalizeContestedCareer(row?.person));
            });
            for(const rows of [parsed.dating,parsed.friends,parsed.crushes]){
              if(Array.isArray(rows))rows.forEach(row=>[row?.male,row?.female].forEach(normalizeContestedCareer));
            }
            // 兼容补齐旧存档缺失字段与历史ID迁移
            parsed.skills = Object.assign({ affinity: 32, insight: 28, eloquence: 28, planning: 15 }, parsed.skills || {});
            parsed.stats = Object.assign({ totalDeals: 0, forcedDeals: 0, divorces: 0, warmedUpCount: 0, totalIncome: 0, totalExpense: 0 }, parsed.stats || {});
            parsed.activityCooldowns = parsed.activityCooldowns || {};
            parsed.achievements = parsed.achievements || [];
            parsed.handbook = parsed.handbook || [];
            parsed.usedHandcraftedIds = (parsed.usedHandcraftedIds || []).map(id => id === 'c_qianf贵' ? 'c_liufugui' : id);
            parsed.seenStoryEvents = parsed.seenStoryEvents || [];
            parsed.commissions = parsed.commissions || [];
            parsed.completedCommissions = parsed.completedCommissions || 0;
            parsed.weather = parsed.weather || 'sunny';
            parsed.decorUpgrades = parsed.decorUpgrades || [];
            parsed.inventory = parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : {};
            parsed.archivedStats = Object.assign({
              count: 0, totalSatisfactionSum: 0, warmedCount: 0, sameSexCount: 0, totalChildren: 0
            }, parsed.archivedStats || {});
            parsed.headline = parsed.headline || '红线事务所日常营业中，街坊常来常往。';
            parsed.sandboxSpawn = Object.assign({
              enabled: false, minAge: 16, maxAge: 70, femalePct: 80,
              preferredJob: '', rareJobMult: 1, preferPregnant: false, preferCharm: false, preferSameSex: false
            }, parsed.sandboxSpawn || {});
            Object.keys(window.GAME_CONFIG.SCENES).forEach((sid) => {
              if (!parsed.scenes[sid]) {
                parsed.scenes[sid] = { familiarity: 5, npcFavor: 15, giftedThisWeek: false, favoredToday: false };
              }
            });
            parsed.pairBonds = parsed.pairBonds || {};
            parsed.regFee = parsed.regFee || 99;
            parsed.walkIns = parsed.walkIns || [];
            if (!Array.isArray(parsed.friends)) {
              parsed.friends = Array.isArray(parsed.crushes) ? parsed.crushes : [];
            }
            delete parsed.crushes;
            parsed.dating = Array.isArray(parsed.dating) ? parsed.dating : [];
            parsed.marriages = parsed.marriages || [];
            parsed.stats.revisitCount = parsed.stats.revisitCount || 0;
            parsed.stats.matchStreak = parsed.stats.matchStreak || 0;
            parsed.stats.bestStreak = Math.max(parsed.stats.bestStreak || 0, parsed.stats.matchStreak || 0);
            parsed.stats.affairsResolved = parsed.stats.affairsResolved || 0;
            parsed.stats.identitiesRevealed = parsed.stats.identitiesRevealed || 0;
            parsed.stats.secretCrises = parsed.stats.secretCrises || 0;
            parsed.stats.intelSweeps = parsed.stats.intelSweeps || 0;
            parsed.eventLog = Array.isArray(parsed.eventLog) ? parsed.eventLog : [];
            if (Array.isArray(parsed.members)) {
              parsed.members.forEach((m) => { if (m) m.starred = Boolean(m.starred); });
            }
            parsed.stats.refunds = parsed.stats.refunds || 0;
            parsed.stats.fullRefunds = parsed.stats.fullRefunds || 0;
            parsed.stats.refundAmount = parsed.stats.refundAmount || 0;
            parsed.stats.births = parsed.stats.births || 0;
            parsed.stats.datingStarted = parsed.stats.datingStarted || 0;
            parsed.stats.breakups = parsed.stats.breakups || 0;
            parsed.pausedOrders = Boolean(parsed.pausedOrders);
            parsed.marriages.forEach((m) => {
              window.HouseholdRelations.normalizeMarriage(m);
              if(!this.isMarriageArchived(m))window.HouseholdRelations.attachContinuations(m);
              if (!m.revisitHistory) m.revisitHistory = [];
              if (!m.revisitBoosts) m.revisitBoosts = {};
              if (m.lastRevisit === undefined) m.lastRevisit = null;
              if (!Array.isArray(m.children)) m.children = [];
              if (!Array.isArray(m.unrevealedSecrets)) m.unrevealedSecrets = [];
              if (typeof m.compatibility !== 'number' || Number.isNaN(m.compatibility)) {
                m.compatibility = this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
              }
              this.ensureMarriagePatience(m);
              if (m.male && typeof m.male.marriageCount !== 'number') {
                m.male.marriageCount = (m.male.divorcedReturn || m.male.marital === '离异' || m.male.marital === '丧偶') ? 2 : 1;
              }
              if (m.female && typeof m.female.marriageCount !== 'number') {
                m.female.marriageCount = (m.female.divorcedReturn || m.female.marital === '离异' || m.female.marital === '丧偶') ? 2 : 1;
              }
            });
            parsed.members.forEach((m) => {
              if (!m) return;
              if (m.id === 'c_qianf贵') m.id = 'c_liufugui';
              if (!Array.isArray(m.charmTags)) m.charmTags = [];
              if (m.isUnmarriedPregnant === undefined) m.isUnmarriedPregnant = false;
              if (!m.orientation) m.orientation = 'hetero';
              if (typeof m.marriageCount !== 'number') {
                m.marriageCount = (m.divorcedReturn || m.marital === '离异' || m.marital === '丧偶') ? 1 : 0;
              }
              if (m.preferFirstMarriage === undefined) m.preferFirstMarriage = false;
              if (m.preferNoEx === undefined) m.preferNoEx = false;
              if (m.preferIntl === undefined) m.preferIntl = false;
              if (!m.marital) m.marital = '未婚';
              if (!m.district) m.district = m.isForeign ? '国际文化街' : '老街片区';
              if (typeof m.willingness !== 'number' || Number.isNaN(m.willingness)) m.willingness = 72;
              if (typeof m.patience !== 'number' || Number.isNaN(m.patience)) m.patience = 75;
              if (typeof m.trust !== 'number' || Number.isNaN(m.trust)) m.trust = 72;
              const _eduFix = { bachelor: '本科', master: '硕士', doctor: '博士' };
              if (_eduFix[m.edu]) m.edu = _eduFix[m.edu];
              if (!m.isForeign && this.isForeignOnlyJob(m.job)) m.job = '英语教师';
              if (m.isForeign && this.isLocalOnlyJob(m.job)) m.job = '国际贸易顾问';
              if (!Array.isArray(m.exes)) m.exes = [];
              else m.exes = m.exes.map(ex => this.normalizeExEntry(ex));
              if (typeof m.paidRegFee !== 'number') m.paidRegFee = parsed.regFee || 99;
            });
            parsed.marriages.forEach((m) => {
              [m.male, m.female].forEach((sp) => {
                if (!sp) return;
                if (sp.preferNoEx === undefined) sp.preferNoEx = false;
                if (!Array.isArray(sp.exes)) sp.exes = [];
              });
            });
            const initAgedYear = (ch) => {
              if (ch && (typeof ch.lastAgedYear !== 'number' || Number.isNaN(ch.lastAgedYear))) {
                ch.lastAgedYear = parsed.year || 1;
              }
            };
            (parsed.members || []).forEach(initAgedYear);
            (parsed.walkIns || []).forEach(initAgedYear);
            Object.values(parsed.sceneCandidates || {}).forEach(arr => Array.isArray(arr) && arr.forEach(initAgedYear));
            (parsed.marriages || []).forEach((m) => {
              if (!m) return;
              initAgedYear(m.male);
              initAgedYear(m.female);
              (m.children || []).forEach((child) => {
                if (!child) return;
                if (typeof child.age !== 'number' || Number.isNaN(child.age)) {
                  const mo = Math.max(0, ((parsed.year || 1) - (child.birthYear || parsed.year || 1)) * 12 + ((parsed.month || 1) - (child.birthMonth || parsed.month || 1)));
                  child.age = Math.floor(mo / 12);
                }
                if (typeof child.lastAgedYear !== 'number' || Number.isNaN(child.lastAgedYear)) {
                  child.lastAgedYear = parsed.year || 1;
                }
              });
            });
            parsed.friends.forEach((fr) => {
              if (!fr) return;
              initAgedYear(fr.male);
              initAgedYear(fr.female);
              if (typeof fr.familiarity !== 'number' || Number.isNaN(fr.familiarity)) fr.familiarity = 50;
              if (typeof fr.compatibility !== 'number' || Number.isNaN(fr.compatibility)) {
                fr.compatibility = this.computeInitialCompatibility(fr.male, fr.female, null, false);
              }
              if (typeof fr.weeksKnown !== 'number') fr.weeksKnown = 0;
              [fr.male, fr.female].forEach((sp) => {
                if (!sp) return;
                if (sp.preferNoEx === undefined) sp.preferNoEx = false;
                if (!Array.isArray(sp.exes)) sp.exes = [];
              });
            });
            parsed.dating.forEach((d) => {
              if (!d) return;
              if (typeof d.affection !== 'number' || Number.isNaN(d.affection)) d.affection = 60;
              if (typeof d.compatibility !== 'number' || Number.isNaN(d.compatibility)) {
                d.compatibility = this.computeInitialCompatibility(d.male, d.female, null, false);
              }
              if (typeof d.weeksDating !== 'number') d.weeksDating = 0;
              if (typeof d.daysDating !== 'number') d.daysDating = d.weeksDating * 7;
              [d.male, d.female].forEach((sp) => {
                if (!sp) return;
                if (typeof sp.lastAgedYear !== 'number' || Number.isNaN(sp.lastAgedYear)) sp.lastAgedYear = parsed.year || 1;
              });
              if (!Array.isArray(d.unrevealedSecrets)) d.unrevealedSecrets = [];
              [d.male, d.female].forEach((sp) => {
                if (!sp) return;
                if (sp.preferNoEx === undefined) sp.preferNoEx = false;
                if (!Array.isArray(sp.exes)) sp.exes = [];
              });
            });
            const nextUid = getNextSaveUid(parsed);
            if (!parsed.annualBase) {
              parsed.annualBase = {...parsed.stats, partial: true};
            }
            if (!Array.isArray(parsed.r453Ledger?.rows)) {
              parsed.r453Ledger = {income:parsed.stats.totalIncome,expense:parsed.stats.totalExpense,rows:[],partial:true};
            }
            window.M3MonthlyReport?.ensure(parsed, true);
            this.state = parsed;
            this.uid = nextUid;
            this.restoreLegacyFriendApplications129();
            window.HouseholdRelations.migrateLegacyBirths(this);
            window.FamilyLife.hydratePregnancies(this);
            window.N2Growth?.migrateLegacySubjects?.(this);
            for(const m of parsed.marriages)window.ChildCustody.attach(this,m);
            window.FamilyLife.syncScenes(this);
            this.backfillWeeklyDates();
            if(this.isSandbox()&&parsed.saveMode==='practice')window.TodayPressure?.hydrate(this);
            else {
              delete parsed.sandboxPressureMode;
              delete parsed.r4Autonomy;
              delete parsed.r4AutonomySummary;
            }
            if(live)this.saveBaseline.set(key,raw);
            window.M3Strangers?.unite?.(this);
            window.PrivateCompanion?.reconcileMarriages(this);
            window.R4Scheduler?.cancelPendingTasks?.('load_save');
            window.R4Index?.invalidate?.(this);
            return { loaded: true, state: this.state };
          }
        }
      } catch (err) {
        if(allowNew)console.warn('存档无法读取，原档未写入:', err);
      }
      this.state=previousState;
      this.uid=previousUid;
      // Only a successful read of an absent key can trigger an automatic new game.
      if (allowNew&&live&&readOK&&raw===null) {
        this.saveBaseline.set(key,null);
        return {loaded:false,state:this.newGame()};
      }
      return {loaded:false,state:this.state,error:readOK?'unreadable':'storage'};
    }

    writeLiveSave(value) {
      const key=this.currentSaveKey(), before=localStorage.getItem(key);
      const stored=window.M3Storage.decode(before);
      const expected=this.saveBaseline.has(key)?this.saveBaseline.get(key):null;
      if(stored!==expected){
        const error=new Error('存档已在其他页面更新，本页未覆盖。请先导出本页进度，再打开最新存档。');
        error.saveConflict=true;throw error;
      }
      if (stored === value) {
        window.dispatchEvent(new CustomEvent('m349-save-state',{detail:{ok:true,unchanged:true}}));
        return;
      }
      window.M3Storage.write(key,value,before);
      this.saveBaseline.set(key,value);
      if (this.isSandbox()) window.R4PracticeStore?.enqueue(value);
      window.dispatchEvent(new CustomEvent('m349-save-state',{detail:{ok:true}}));
    }

    saveGame(options) {
      let journal,growth,budget,townWeek;
      try {
        if(!this.state)return false;
        // During a day batch gameplay helpers may ask to save too. Defer the
        // actual write (and its sync signal) until the whole batch ends.
        if(this.fastForwarding||this.deferBatchSave)return true;
        budget=window.R4LivingBudget?.stage(this);
        journal=window.R4DailyPanel?.stage(this,budget?.charges);
        townWeek=window.R4TownWeek?.stage(this);
        growth=window.R4GrowthArchive?.stage(this);
        this.writeLiveSave(JSON.stringify(this.savePayload()));
        journal?.commit();
        growth?.commit();
        townWeek?.commit();
        budget?.commit();
        return true;
      } catch(e) {
        growth?.rollback();
        townWeek?.rollback();
        journal?.rollback();
        budget?.rollback();
        if(options?.throwOnError)throw e;
        window.dispatchEvent(new CustomEvent('m349-save-state',{detail:{ok:false,reason:e?.saveConflict?'conflict':'storage'}}));
        return false;
      }
    }

    // ====================== 口碑与等级计算 ======================
    getTotalReputation() {
      const r = this.state.reputation;
      const score = (r.reliable * 0.3 + r.success * 0.2 + r.conscience * 0.25 + r.discreet * 0.15 + r.prestige * 0.1) * 10;
      return clamp(Math.round(score), 0, 1000);
    }

    getReputationTier() {
      const total = this.getTotalReputation();
      const tiers = window.GAME_CONFIG.REPUTATION_TIERS;
      let cur = tiers[0];
      for (const t of tiers) {
        if (total >= t.min) cur = t;
      }
      return cur;
    }

    changeReputation(deltas, reason) {
      const r = this.state.reputation;
      const parts = [];
      Object.entries(deltas).forEach(([k, v]) => {
        if (!v || r[k] === undefined) return;
        r[k] = clamp(Math.round(r[k] + v), 0, 100);
        const labelMap = { reliable: '靠谱', success: '成功率', conscience: '良心', discreet: '嘴严', prestige: '排面' };
        parts.push(`${labelMap[k]}${v > 0 ? '+' + v : v}`);
      });
      this.checkLevelUp();
      if (parts.length && reason) {
        this.emit('toast', { type: 'rep', text: `${reason}（${parts.join('，')} · 总口碑 ${this.getTotalReputation()}）` });
      }
    }

    checkLevelUp() {
      const levels = window.GAME_CONFIG.MATCHMAKER_LEVELS;
      const totalRep = this.getTotalReputation();
      const deals = this.state.stats.totalDeals;
      let newLv = this.state.level;
      for (const lv of levels) {
        if (deals >= lv.reqDeals && totalRep >= lv.reqRep && lv.level > newLv) {
          newLv = lv.level;
        }
      }
      if (newLv > this.state.level) {
        this.state.level = newLv;
        const lvObj = levels.find(l => l.level === newLv);
        this.addHandbook('金匾晋升', `红娘晋升为 Lv.${newLv}「${lvObj.title}」！${lvObj.unlockText}。`);
        this.emit('levelup', lvObj);
      }
    }

    getDateString() {
      const s = this.state;
      const wd = window.GAME_CONFIG.WEEKDAYS[(s.day - 1) % 7];
      const pName = window.GAME_CONFIG.PERIODS[s.period].name;
      return `第${s.year}年 ${s.month}月${s.dayOfMonth}日 ${wd} · ${pName}`;
    }

    getCurrentFestival() {
      return window.GAME_CONFIG.FESTIVALS[this.state.month] || null;
    }

    addHandbook(tag, text) {
      this.state.handbook.unshift({
        id: 'hb_' + (this.uid++),
        date: this.getDateString(),
        tag,
        text
      });
      if (this.state.handbook.length > 80) this.state.handbook.pop();
    }

    unlockAchievement(id, title, desc) {
      if (this.state.achievements.some(a => a.id === id)) return;
      this.state.achievements.push({ id, title, desc, date: this.getDateString() });
      this.emit('toast', { type: 'gold', text: `解锁成就：「${title}」` });
    }

    // ====================== 人物生成与实例化 ======================
    instantiateCharacter(tpl, isRegistered = false) {
      const ch = JSON.parse(JSON.stringify(tpl));
      ch.id = ch.id || ('char_' + (this.uid++));
      ch.status = isRegistered ? 'single' : 'candidate';
      ch.knownWealthSub = Boolean(ch.knownWealthSub);
      ch.knownMainTrait = Boolean(ch.knownMainTrait);
      ch.knownSubTraits = Boolean(ch.knownSubTraits);
      ch.unlockedHidden = Boolean(ch.unlockedHidden);
      ch.chatCount = ch.chatCount || 0;
      ch.greetBonus = ch.greetBonus || 0;
      ch.greeted = Boolean(isRegistered);
      ch.divorcedReturn = Boolean(ch.divorcedReturn);
      ch.marriageCount = typeof ch.marriageCount === 'number'
        ? ch.marriageCount
        : ((ch.divorcedReturn || ch.marital === '离异' || ch.marital === '丧偶') ? 1 : 0);
      ch.divorcedBefore = Boolean(ch.divorcedBefore || ch.divorcedReturn || (ch.marriageCount >= 1 && ch.marital === '离异'));
      ch.preferFirstMarriage = Boolean(ch.preferFirstMarriage);
      ch.preferNoEx = Boolean(ch.preferNoEx);
      ch.preferIntl = Boolean(ch.preferIntl);
      ch.exes = Array.isArray(ch.exes) ? ch.exes : [];
      // v23 安全兜底：防止任何手写/旧存档角色出现 undefined/NaN
      const _cfg = window.GAME_CONFIG || {};
      const _eduMap = { bachelor: '本科', master: '硕士', doctor: '博士', high_school: '高中', college: '大专' };
      if (!ch.edu) ch.edu = ch.isForeign ? '本科' : '高中';
      else if (_eduMap[ch.edu]) ch.edu = _eduMap[ch.edu];
      const _overseasEdus = ['海归本科', '海外硕士', '海外博士'];
      const _regions = _cfg.OVERSEAS_EDU_REGIONS || ['英国', '美国', '日本', '法国', '澳大利亚', '新加坡'];
      ch.isOverseasEdu = Boolean(ch.isOverseasEdu || _overseasEdus.includes(ch.edu));
      ch.charmTags = Array.isArray(ch.charmTags) ? ch.charmTags : [];
      ch.subTraits = Array.isArray(ch.subTraits) ? ch.subTraits : [];
      if (ch.isOverseasEdu) {
        if (!ch.overseasEduRegion) ch.overseasEduRegion = _regions[Math.abs((ch.name || '').charCodeAt(0) || 0) % _regions.length];
        if (!ch.charmTags.includes('海归留学')) ch.charmTags.push('海归留学');
      }
      if (!ch.marital) ch.marital = '未婚';
      if (!ch.district) ch.district = ch.isForeign ? '国际文化街' : '老街片区';
      if (!ch.job) ch.job = ch.isForeign ? '国际贸易顾问' : '自由职业';
      if (!ch.isForeign && this.isForeignOnlyJob(ch.job)) ch.job = '英语教师';
      if (ch.isForeign && this.isLocalOnlyJob(ch.job)) ch.job = '国际贸易顾问';
      normalizeContestedCareer(ch);
      if (!ch.name) ch.name = ch.isForeign ? '国际友人' : '匿名嘉宾';
      if (typeof ch.appTier !== 'number' || Number.isNaN(ch.appTier) || ch.appTier < 1) ch.appTier = 2;
      if (typeof ch.wealthTier !== 'number' || Number.isNaN(ch.wealthTier) || ch.wealthTier < 1) ch.wealthTier = 2;
      if (typeof ch.willingness !== 'number' || Number.isNaN(ch.willingness)) ch.willingness = 72;
      if (typeof ch.patience !== 'number' || Number.isNaN(ch.patience)) ch.patience = 75;
      if (typeof ch.trust !== 'number' || Number.isNaN(ch.trust)) ch.trust = 72;
      if (_cfg.MAIN_TRAITS && !_cfg.MAIN_TRAITS[ch.mainTrait]) ch.mainTrait = 'honest';
      if (Array.isArray(_cfg.STYLE_TAGS) && _cfg.STYLE_TAGS.length && !_cfg.STYLE_TAGS.some(st => st.id === ch.styleTag)) ch.styleTag = 'refined';
      if (Array.isArray(_cfg.HIDDEN_TRAITS) && ch.hiddenTrait && ch.hiddenTrait !== 'none' && !_cfg.HIDDEN_TRAITS.some(h => h.id === ch.hiddenTrait)) ch.hiddenTrait = 'none';
      if (ch.isForeign) {
        if (!ch.nationality) ch.nationality = '国际友人';
        if (!ch.ethnicityTag) ch.ethnicityTag = '未登记';
        if (!ch.faith) ch.faith = '无宗教信仰';
      } else {
        if (!ch.nationality) ch.nationality = '本地';
        if (!ch.ethnicityTag) ch.ethnicityTag = '本地';
        if (!ch.faith) ch.faith = '无宗教信仰';
      }
      ch.needsParentConfirm = Boolean(ch.needsParentConfirm);
      ch.needsVerify = Boolean(ch.needsVerify);
      ch.isFake = Boolean(ch.isFake);
      ch.isRareOccupation = Boolean(ch.isRareOccupation);
      ch.isUnmarriedPregnant = Boolean(ch.isUnmarriedPregnant && ch.gender === 'F' && ch.age >= 18);
      window.FamilyLife.normalizePregnancy(ch,this.state?.day||1);
      ch.orientation = window.RelationshipOrientation.normalize(ch.orientation);
      ch.charmTags = Array.isArray(ch.charmTags) ? ch.charmTags : [];
      if (ch.charmTags.length === 0) {
        if (ch.wealthTier === 3) ch.charmTags.push('有钱');
        if (ch.appTier >= 3 && ch.age >= 32) ch.charmTags.push('保养好');
      }
      ch.useYoungPortrait = Boolean(ch.useYoungPortrait || (ch.gender === 'F' && ch.age >= 40 && (ch.charmTags.includes('保养好') || ch.charmTags.includes('显年轻'))));
      ch.careerResetDone = Boolean(ch.careerResetDone);
      ch.lastAgedYear = (typeof ch.lastAgedYear === 'number' && !Number.isNaN(ch.lastAgedYear))
        ? ch.lastAgedYear
        : (this.state && typeof this.state.year === 'number' ? this.state.year : 1);
      if (!ch.lifeAttrs) {
        const pools = window.GAME_CONFIG.LIFE_ATTR_POOLS || {};
        ch.lifeAttrs = {
          housing: ch.wealthTier === 3 ? '县城全款房' : (ch.age <= 20 ? '父母同住自建房' : pick(pools.housing || ['租房过渡'])),
          car: ch.wealthTier === 3 ? '有代步轿车' : (ch.age <= 20 ? '有电动车通勤' : pick(pools.car || ['暂无车'])),
          family: pick(pools.family || ['父母开明健在']),
          habit: ch.age <= 20 ? pick(['不抽烟不喝酒', '爱做饭收拾', '喜欢养猫狗', '早睡晨练']) : pick(pools.habit || ['不抽烟不喝酒']),
          savings: ch.wealthTier === 3 ? '攒有首付' : (ch.wealthTier === 1 ? '手里紧巴' : pick(pools.savings || ['略有存款']))
        };
      }
      window.PortraitEngine.resolveLook(ch);
      return ch;
    }

    memberFemaleChance() {
      let women=0,men=0;
      for(const p of this.state?.members||[]){
        if(p?.status!=='single')continue;
        if(p.gender==='F')women++;
        else if(p.gender==='M')men++;
      }
      return women===men?0.5:clamp(0.5-(women/(women+men)-0.5)*1.15,0.15,0.85);
    }

    generateRandomCharacter(sceneId, opts = {}) {
      const cfg = window.GAME_CONFIG;
      const isNightlife = ['nightclub','ktv','dock_billiards'].includes(sceneId);
      const isAdultScene = isNightlife || Boolean(cfg.SCENES[sceneId]?.adultOnly);
      // 优先从手写角色池抽取对应场景尚未登场的特色NPC
      if (!opts.forceRandom && !opts.forceInternational) {
        const hand = cfg.HANDCRAFTED_CHARACTERS.find(
          c => !c.starter && (!isAdultScene || c.age >= 18) && (!opts.gender || c.gender === opts.gender) && !this.state.usedHandcraftedIds.includes(c.id) && (!sceneId || c.scenePool === sceneId)
        );
        if (hand) {
          this.state.usedHandcraftedIds.push(hand.id);
          return this.instantiateCharacter(hand, false);
        }
      }

      const sb = (!opts.youngAdult && !opts.populationNewcomer && !opts.bathGuest && this.state && this.state.sandboxSpawn && this.state.sandboxSpawn.enabled) ? this.state.sandboxSpawn : null;
      const localCareer = cfg.SCENES[sceneId]?.localStreetCareer;
      const isLocalCareer = Boolean(localCareer && opts.streetEncounter && !opts.skipLocalStreetCareer && !opts.forceInternational &&
        !opts.highQuality && !opts.youngAdult && !opts.populationNewcomer && !opts.senior && !sb &&
        (!opts.gender || opts.gender === localCareer.gender) && Math.random() < localCareer.chance);
      // 按 20~35 岁为主体加权生成（沙盒开启时优先遵循自定义范围）
      let age;
      if (isLocalCareer) {
        age = randInt(localCareer.minAge, localCareer.maxAge);
      } else if (opts.bathGuest) {
        age = opts.bathGuest === 'older' ? randInt(45, 68) : randInt(18, 44);
      } else if (opts.populationNewcomer) {
        age = Math.random()<.75?randInt(20,35):randInt(36,45);
      } else if (opts.youngAdult) {
        age = 18;
      } else if (sb) {
        let lo = clamp(parseInt(sb.minAge, 10) || 16, 16, 70);
        let hi = clamp(parseInt(sb.maxAge, 10) || 70, 16, 70);
        if (lo > hi) { const t = lo; lo = hi; hi = t; }
        age = randInt(lo, hi);
      } else if (opts.senior) {
        age = Math.random() < 0.30 ? randInt(59, 70) : randInt(48, 58);
      } else if (opts.streetEncounter) {
        // Street encounters only; custom sandbox ranges and explicitly themed roles keep priority.
        age = streetEncounterAge(sceneId,isAdultScene);
      } else if (sceneId === 'mahjong' && Math.random() < 0.14) {
        age = Math.random() < 0.25 ? randInt(59, 70) : randInt(38, 58);
      } else if (sceneId === 'milktea' && Math.random() < 0.45) {
        age = Math.random() < 0.15 ? randInt(16, 20) : randInt(20, 30);
      } else {
        const brackets = cfg.AGE_BRACKETS;
        const totalW = brackets.reduce((s, b) => s + b.weight, 0);
        let r = Math.random() * totalW;
        let chosen = brackets[1];
        for (const b of brackets) {
          r -= b.weight;
          if (r <= 0) { chosen = b; break; }
        }
        age = randInt(chosen.min, chosen.max);
      }

      let gender = isLocalCareer ? localCareer.gender : opts.gender;
      if (!gender) {
        if (sb) {
          const fp = clamp(Number(sb.femalePct), 0, 100);
          gender = (Math.random() * 100 < fp) ? 'F' : 'M';
        } else {
          // 未开启沙盒自定义概率时：按当前单身会员库男女比例自动平衡（女多出男多，男多出女多）
          let femaleProb = opts.draw?.femaleChance ?? this.memberFemaleChance();
          if (sceneId === 'intl_district') femaleProb = clamp(femaleProb + 0.12, 0.15, 0.85);
          gender = Math.random() < femaleProb ? 'F' : 'M';
        }
      }
      // 成年专属/夜场街景仅限成年人（18+），严禁生成未成年角色
      if (isAdultScene && age < 18) {
        age = randInt(18, 28);
      }
      // 女性硬上限：严禁大于 58 岁
      if (gender === 'F' && age > 58) {
        const safeLo = sb ? Math.min(clamp(parseInt(sb.minAge, 10) || 50, 16, 58), 58) : 50;
        age = randInt(safeLo, 58);
      }

      const existingNames = opts.draw?.names ?? new Set([
        ...this.state.members.map(m => m.name),
        ...this.state.walkIns.map(w => w.name),
        ...Object.values(this.state.sceneCandidates || {}).flat().map(c => c.name)
      ]);
      let name = pick(cfg.SURNAMES) + pick(gender === 'F' ? cfg.NAMES_F : cfg.NAMES_M);
      for (let attempt = 0; attempt < 12 && existingNames.has(name); attempt++) {
        name = pick(cfg.SURNAMES) + pick(gender === 'F' ? cfg.NAMES_F : cfg.NAMES_M);
      }

      // 按年龄单调递增分配既往结婚次数（16~22岁100%未婚，年纪越大结过婚及多婚概率越高）
      let marriageCount = 0;
      const rMar = Math.random();
      if (age <= 22) {
        marriageCount = 0;
      } else if (age <= 28) {
        marriageCount = rMar < 0.92 ? 0 : 1;
      } else if (age <= 35) {
        marriageCount = rMar < 0.75 ? 0 : (rMar < 0.98 ? 1 : 2);
      } else if (age <= 45) {
        marriageCount = rMar < 0.48 ? 0 : (rMar < 0.90 ? 1 : (rMar < 0.99 ? 2 : 3));
      } else if (age <= 55) {
        marriageCount = rMar < 0.28 ? 0 : (rMar < 0.76 ? 1 : (rMar < 0.95 ? 2 : 3));
      } else {
        marriageCount = rMar < 0.15 ? 0 : (rMar < 0.60 ? 1 : (rMar < 0.90 ? 2 : 3));
      }
      const marital = marriageCount === 0
        ? '未婚'
        : (age >= 55 && Math.random() < 0.45 ? '丧偶' : '离异');
      const hasKids = age > 20 && marital !== '未婚' && Math.random() < 0.55;
      const isUnmarriedPregnant = window.FamilyLife.canStartPregnancy({gender,age}) && (sb && sb.preferPregnant ? true : (marital === '未婚' && !opts.highQuality && Math.random() < 0.065));
      const orientation = (sb && sb.preferSameSex) ? 'same_sex' : (Math.random() < 0.018 ? 'same_sex' : 'hetero');

      const appTier = opts.highQuality ? randInt(2, 4) : weightedTier(cfg.APPEARANCE_TIERS);
      let wealthTier = opts.highQuality ? randInt(2, 3) : weightedTier(cfg.WEALTH_TIERS);
      const wealthSub = pick(cfg.WEALTH_TIERS[wealthTier].subTags);
      const charmTags = [];
      if (sb && sb.preferCharm) {
        charmTags.push('有钱', '保养好', '显年轻');
      } else {
        if (wealthTier === 3) charmTags.push('有钱');
        if (appTier >= 3 && (wealthTier >= 2 ? Math.random() < 0.65 : Math.random() < 0.30)) charmTags.push('保养好');
        if (charmTags.includes('保养好') ? Math.random() < 0.60 : (appTier >= 3 && Math.random() < 0.28)) charmTags.push('显年轻');
      }
      const useYoungPortrait = (gender === 'F' && age >= 40 && (charmTags.includes('保养好') || charmTags.includes('显年轻')));

      const baseTraits = ['snob', 'honest', 'gentle', 'fiery', 'ambitious', 'lazy', 'romantic', 'pragmatic', 'stingy', 'generous', 'narcissist', 'independent', 'insecure', 'mama'];
      let mainTrait = pick(baseTraits);
      // 校验避免极端矛盾组合（如拮据+自恋势利过多）
      if (wealthTier === 1 && mainTrait === 'snob' && Math.random() < 0.7) mainTrait = 'ambitious';

      const subPool = [...cfg.SUB_TRAITS];
      const sub1 = subPool.splice(Math.floor(Math.random() * subPool.length), 1)[0];
      const sub2 = subPool[Math.floor(Math.random() * subPool.length)];

      let hiddenList = cfg.HIDDEN_TRAITS.map(h => h.id);
      if (wealthTier === 3) hiddenList = hiddenList.filter(id => id !== 'secret_savings');
      const hiddenTrait = pick(hiddenList);

      const styleTag = pick(cfg.STYLE_TAGS).id;
      const streetJobs=age<=20?cfg.JOBS_YOUTH:(age>=60?cfg.JOBS_SENIOR:(cfg.JOBS_BY_SCENE[sceneId||'park']||cfg.JOBS_BY_SCENE.park));
      let job=(opts.scheduleStreet&&!sb?window.R4TownSchedule?.pickJob(this,sceneId,age,streetJobs):null)??pick(streetJobs);
      let rareOcc = null;
      const rareList = cfg.RARE_OCCUPATIONS || [];
      if (isLocalCareer) {
        job = localCareer.job;
      } else if (sb && sb.preferredJob) {
        const matchRare = rareList.find(ro => ro.name === sb.preferredJob);
        if (matchRare) {
          if (matchRare.genders.includes(gender) && age >= matchRare.minAge && age <= matchRare.maxAge) {
            rareOcc = matchRare;
            job = matchRare.name;
          }
        } else {
          job = sb.preferredJob;
        }
      } else if (sb && Number(sb.rareJobMult) >= 99 && age >= 18) {
        const elig = rareList.filter(ro => ro.genders.includes(gender) && age >= ro.minAge && age <= ro.maxAge &&
          (!ro.scenes||ro.scenes.includes(sceneId)));
        if (elig.length > 0) {
          rareOcc = pick(elig);
          job = rareOcc.name;
        }
      } else if (!opts.highQuality && !opts.senior && age >= 18) {
        const mult = sb ? clamp(Number(sb.rareJobMult) || 1, 1, 20) : 1;
        const rollRare = Math.random();
        let accProb = 0;
        for (const ro of rareList) {
          if (ro.genders.includes(gender) && age >= ro.minAge && age <= ro.maxAge) {
            let p = ro.chance;
            if (ro.scenes) {
              if(!ro.scenes.includes(sceneId))p=0;
            } else if (ro.name === '黑社会') {
              p = sceneId === 'dock_billiards' ? 0.06 : ((isNightlife || sceneId === 'bistro_alley') ? 0.015 : 0);
            } else if (ro.name === '明星') {
              p = sceneId === 'film_studio' ? 0.15 : (sceneId === 'police_compound' ? 0 : 0.008);
            } else if (sceneId === 'police_compound' || sceneId === 'intl_district') {
              p = 0;
            } else if (isNightlife) {
              if (ro.name === '无业游民') p = (sceneId === 'ktv' ? 0.14 : 0.12);
              else if (ro.name === '失足妇女') p = (sceneId === 'nightclub' ? 0.10 : 0.09);
            }
            accProb += p * mult;
            if (rollRare < accProb) {
              rareOcc = ro;
              break;
            }
          }
        }
      }
      if (rareOcc) job = rareOcc.name;
      // These occupations affect some opinions, not the person's means or character.
      const legacyRare=rareOcc&&!rareOcc.controversial?rareOcc:null;
      if (job === '明星') {
        wealthTier = 4;
      }

      const edu = age <= 18
        ? pick(['初中', '高中', '中专'])
        : (sceneId === 'teachers' && age >= 22 && !rareOcc ? pick(['本科', '硕士']) : pick(['高中', '大专', '本科']));
      const district = (cfg.SCENES[sceneId || 'park'] || cfg.SCENES.park).district;

      // 可选「只要未结过婚 / 只找头婚」偏好：男女皆可出现，贴合人设而非人人都带
      let preferFirstMarriage = false;
      if (age >= 18) {
        if (marriageCount === 0) {
          let pFirst = age <= 35 ? 0.16 : 0.06;
          if (['snob', 'narcissist', 'mama', 'insecure'].includes(mainTrait)) pFirst += 0.24;
          else if (['pragmatic', 'ambitious'].includes(mainTrait)) pFirst += 0.08;
          else if (['gentle', 'honest', 'generous', 'independent'].includes(mainTrait)) pFirst -= 0.13;
          if (wealthTier === 3 || edu === '本科' || edu === '硕士') pFirst += 0.08;
          preferFirstMarriage = Math.random() < clamp(pFirst, 0.02, 0.52);
        } else if (['snob', 'narcissist'].includes(mainTrait) && wealthTier === 3) {
          preferFirstMarriage = Math.random() < 0.04;
        }
      }

      // 可选「介意有前任」偏好（成年人按性格低中概率生成）
      let preferNoEx = false;
      if (age >= 18) {
        let pNoEx = age <= 32 ? 0.16 : 0.09;
        if (['snob', 'narcissist', 'mama', 'insecure'].includes(mainTrait)) pNoEx += 0.16;
        else if (['gentle', 'honest', 'generous', 'independent'].includes(mainTrait)) pNoEx -= 0.09;
        preferNoEx = Math.random() < clamp(pNoEx, 0.03, 0.38);
      }

      const tpl = {
        id: 'char_' + (this.uid++),
        name,
        gender,
        age,
        job,
        ...(isLocalCareer ? {look:{templateId:localCareer.template, wardrobeIdx:0, acc:'none', flipX:false, _v2Resolved:true}} : {}),
        edu,
        district,
        marital,
        marriageCount,
        divorcedBefore: marriageCount >= 1 && marital === '离异',
        preferFirstMarriage,
        preferNoEx,
        exes: [],
        hasKids,
        isUnmarriedPregnant,
        pregnancyDueDay:isUnmarriedPregnant?(this.state.day||1)+randInt(90,240):undefined,
        // Premarital story pregnancies carry a fixed biological parent from creation.
        premaritalFather:isUnmarriedPregnant?{id:'background_parent_'+(this.uid++),name:pick(cfg.SURNAMES)+pick(cfg.NAMES_M)}:undefined,
        charmTags,
        useYoungPortrait,
        orientation,
        appTier,
        styleTag,
        wealthTier: legacyRare ? legacyRare.wealthTier : wealthTier,
        celebTags: job === '明星' ? [...((cfg.CELEBRITY_TAGS) || ['🌟 流量光环', '📸 狗仔关注', '✨ 聚光灯体质'])] : undefined,
        wealthSub: legacyRare ? legacyRare.wealthSub : wealthSub,
        mainTrait,
        subTraits: [sub1, sub2],
        hiddenTrait: legacyRare ? pick(['secretly_insecure', 'fear_lonely']) : hiddenTrait,
        willingness: legacyRare ? randInt(44, 68) : randInt(52, 84),
        patience: randInt(65, 86),
        trust: legacyRare ? randInt(28, 48) : randInt(35, 65),
        isRareOccupation: Boolean(rareOcc),
        rareOccName: rareOcc ? rareOcc.name : null,
        source: age <= 17 ? '家人代存青春交友卡（仅同龄结交）' : (sceneId ? `${cfg.SCENES[sceneId]?.shortName || '街景'}偶遇` : '自己上门'),
        bio: isLocalCareer ? '在外地工地做建筑活，常从南门交通口搭车往返。' : rareOcc
          ? rareOcc.desc
          : `${district}的${job}，平时说话${(cfg.MAIN_TRAITS[mainTrait] || cfg.MAIN_TRAITS.honest).desc.slice(0, 6)}。`
      };

      // v20 国际文化街与跨国友人生成（严格 >=18 且女性 <=58）
      const shouldSpawnIntl = !isLocalCareer && Boolean(
        opts.forceInternational ||
        (sceneId === 'intl_district' && Math.random() < 0.72) ||
        (sceneId !== 'police_compound' && sceneId !== 'campus' && sceneId !== 'intl_district' && age >= 18 && Math.random() < 0.015)
      );
      if (shouldSpawnIntl && Array.isArray(cfg.INTL_ORIGINS) && cfg.INTL_ORIGINS.length > 0) {
        let origins = cfg.INTL_ORIGINS;
        if (opts.ethnicityTag && ['白人', '黑人', '东亚', '东南亚', '南亚'].includes(opts.ethnicityTag)) {
          const filtered = origins.filter(o => o.ethnicityTag === opts.ethnicityTag);
          if (filtered.length) origins = filtered;
        }
        const orig = pick(origins);
        const faithPool = (cfg.FAITH_OPTIONS || ['基督教', '穆斯林', '无宗教信仰']);
        const chosenFaith = (opts.faith && faithPool.includes(opts.faith))
          ? opts.faith
          : (window.M390Culture?.roll(true) || pick(orig.defaultFaiths && orig.defaultFaiths.length ? orig.defaultFaiths : faithPool));
        const intlName = pick(gender === 'F' ? orig.namesF : orig.namesM);
        const intlJobs = (cfg.JOBS_BY_SCENE.intl_district || ['大学英语外教', '建筑设计师', '国际贸易顾问', '国际诊所医师', '独立摄影师']).filter(j => !this.isLocalOnlyJob(j));
        tpl.name = intlName;
        tpl.age = Math.max(18, gender === 'F' ? Math.min(58, tpl.age || 28) : (tpl.age || 28));
        tpl.job = pick(intlJobs);
        tpl.isForeign = true;
        tpl.nationality = orig.nationality;
        tpl.ethnicityTag = orig.ethnicityTag;
        tpl.faith = chosenFaith;
        tpl.isRareOccupation = false;
        tpl.rareOccName = null;
        tpl.wealthTier = Math.max(2, Math.min(3, tpl.wealthTier || 2));
        tpl.source = sceneId === 'intl_district' ? '国际文化街偶遇' : '跨国交流结识';
        tpl.bio = `来自${orig.nationality}的${tpl.job}（${orig.ethnicityTag} · ${chosenFaith}），在临江工作生活，期待真诚平等、互相尊重文化与信仰的伴侣。`;
      } else {
        tpl.isForeign = false;
        tpl.nationality = '本地';
        tpl.ethnicityTag = '本地';
        tpl.faith = cfg.FAITH_OPTIONS?.includes(opts.faith)?opts.faith:(window.M390Culture?.roll(false)||'无宗教信仰');
        if (this.isForeignOnlyJob(tpl.job)) {
          tpl.job = '英语教师';
        }
        if ((tpl.age || 0) >= 18) {
          tpl.preferIntl = Math.random() < 0.14;
        }
        if ((tpl.age || 0) >= 22 && (tpl.wealthTier || 2) >= 3 && Math.random() < 0.10) {
          const _regs = cfg.OVERSEAS_EDU_REGIONS || ['英国', '美国', '日本', '法国', '澳大利亚', '新加坡'];
          tpl.isOverseasEdu = true;
          tpl.overseasEduRegion = pick(_regs);
          tpl.edu = Math.random() < 0.55 ? '海外硕士' : '海归本科';
        }
      }

      return this.instantiateCharacter(tpl, false);
    }

    // 每日刷新上门客（第4.2节）
    spawnDailyWalkIns(isFirstDay = false) {
      if (!isFirstDay && this.state.pausedOrders) {
        this.state.walkIns = [];
        this.emit('toast', { type: 'gold', text: '当前店铺「暂停接单」中，今日未接待新上门客，可专心服务现有会员。' });
        return;
      }
      const repTier = this.getReputationTier();
      const fest = this.getCurrentFestival();
      const maxCap = (window.GAME_CONFIG.SHOP_TIERS[this.state.shopTier - 1]?.maxWalkIn || 2) + (fest?.walkInBonus || 0);
      const trendGuests = window.M3TownEffects?.walkIn(this) || 0;
      const count = isFirstDay ? 2 : clamp(1 + repTier.walkInBonus + (Math.random() < 0.45 ? 1 : 0) + trendGuests, 1, maxCap + Math.max(0, trendGuests));

      const walkIns = [];
      const quota=window.A5Residents?.room(this)??Infinity;
      const places = isFirstDay ? count : Math.min(count, quota);
      for (let i = 0; i < places; i++) {
        const sceneSeed = pick(['market', 'park', 'milktea', 'teachers']);
        const ch = this.generateRandomCharacter(sceneSeed, { forceRandom: !isFirstDay && Math.random() < 0.65 });
        const roll = Math.random();
        if (this.getTotalReputation() >= 300 && roll < 0.25) {
          ch.walkInType = 'referral';
          ch.walkInTypeLabel = '老客转介绍';
          ch.source = '街坊口碑转介绍';
          ch.willingness = randInt(82, 95);
          ch.trust = 82;
          ch.knownMainTrait = true;
          ch.unlockedHidden = true;
        } else if (roll < 0.55) {
          ch.walkInType = 'self';
          ch.walkInTypeLabel = '登门问姻缘';
          ch.source = '自己登门建档';
          ch.willingness = randInt(72, 88);
          ch.trust = 70;
          ch.knownWealthSub = true;
        } else if (roll < 0.82) {
          ch.walkInType = 'parent';
          ch.walkInTypeLabel = '父母代报名';
          ch.source = '爸妈替孩子报名';
          ch.willingness = randInt(28, 44);
          ch.trust = 48;
          ch.needsParentConfirm = true;
        } else {
          ch.walkInType = 'ad';
          ch.walkInTypeLabel = '传单慕名来';
          ch.source = '宣传慕名上门';
          ch.willingness = randInt(58, 76);
          ch.trust = 55;
          ch.needsVerify = true;
          ch.isFake = Math.random() < 0.28;
        }
        walkIns.push(ch);
      }
      const referrer = isFirstDay ? null : window.M3TownEffects?.referrer(this);
      const invited = referrer && walkIns.at(-1);
      if (invited) {
        Object.assign(invited, { walkInType: 'referral', walkInTypeLabel: '招牌引荐', source: `${referrer.name}引荐上门`,
          willingness: Math.max(82, invited.willingness || 0), trust: Math.max(82, invited.trust || 0),
          knownMainTrait: true, needsParentConfirm: false, needsVerify: false, isFake: false });
      }
      // At the limit, reuse any still-present visitors rather than minting new IDs.
      // If the limit was lowered below the current population, daily visitors leave
      // through their ordinary expiration; registered residents are never removed.
      if(!isFirstDay&&Number.isFinite(quota)&&walkIns.length<count&&
         window.A5Residents.census().total<=window.A5Residents.config(this).cap){
        walkIns.push(...window.A5Residents.stay(this,this.state.walkIns||[],walkIns).slice(0,count-walkIns.length));
      }
      this.state.walkIns = walkIns;
    }

    refreshSceneCandidates(sceneId, opts = {}) {
      if (sceneId === 'shop') return { created: 0, total: 0 };
      const sc = window.GAME_CONFIG.SCENES[sceneId];
      if (!sc) return { created: 0, total: 0 };
      const fresh = Boolean(opts?.fresh);
      const periodAdvance = Boolean(opts?.periodAdvance);
      const isWeekend=window.R4TownSchedule?.enabled(this,sceneId)?window.R4TownSchedule.weekend(this):this.state.day%7>=5;
      const isGolden = sc.goldenPeriods.includes(this.state.period) || (sc.weekendHot && isWeekend);
      const count = (isGolden ? 4 : 3) + (window.A5Fair?.crowd(sceneId,this) || 0);
      const previous=this.state.sceneCandidates[sceneId]||[];
      const recentLooks=new Set(previous.map(p=>p.look?.templateId).filter(Boolean));
      const list=fresh ? [] : (window.R4TownSchedule?.retain(this,sceneId,previous,count,{knownOnly:periodAdvance})||[]);
      const room=window.A5Residents?.room(this)??Infinity;
      let create = 0;
      if (fresh || (periodAdvance && room > 0)) {
        // 手动「寻访新面孔」立刻全部换新；时段推进时陌生人仅保留 1 时段，自动刷新离开并释放名额（不突破沙盒上限）
        const reclaim = Number.isFinite(room) ? window.A5Residents.stay(this, previous, list).length : 0;
        const budget = Number.isFinite(room) ? room + reclaim : Infinity;
        create = Math.min(Math.max(0, count - list.length), budget);
      } else {
        // Reuse existing candidates first whenever a cap is configured. The quota
        // is additional unique people, not the number of occupied scene slots.
        if(Number.isFinite(room))list.push(...window.A5Residents.stay(this,previous,list).slice(0,Math.max(0,count-list.length)));
        create=Math.min(Math.max(0,count-list.length),room);
      }
      const shown=new Set(list.map(p=>p.look?.templateId).filter(Boolean));
      for (let i = 0; i < create; i++) {
        const char=this.generateRandomCharacter(sceneId, { streetEncounter:true,scheduleStreet:true,draw:opts.draw,
          skipLocalStreetCareer:shown.has(sc.localStreetCareer?.template) });
        window.PortraitEngine?.rotateStreetPortrait?.(char,recentLooks,shown);
        list.push(char);
      }
      window.FamilyLife.afterSceneRefresh(this,sceneId,list,previous);
      this.state.sceneCandidates[sceneId] = list;
      window.R4TownSchedule?.markRefreshed(this,sceneId);
      return { created: create, total: list.length };
    }

    refreshAllSceneCandidates() {
      // Reuse one census per synchronous street refresh. Names can occur in
      // several pools, so remove only the outgoing street's occurrences.
      const s=this.state,names=new Map();
      const update=(rows,delta)=>{
        for(const p of rows||[]){
          const count=(names.get(p.name)||0)+delta;
          if(count>0)names.set(p.name,count);
          else names.delete(p.name);
        }
      };
      update(s.members,1);
      update(s.walkIns,1);
      for(const rows of Object.values(s.sceneCandidates))update(rows,1);
      const opts={...arguments[0],draw:{names,femaleChance:this.memberFemaleChance()}};
      for(const sid of Object.keys(window.GAME_CONFIG.SCENES)){
        if(sid==='shop')continue;
        const previous=s.sceneCandidates[sid];
        this.refreshSceneCandidates(sid,opts);
        update(previous,-1);
        update(s.sceneCandidates[sid],1);
      }
    }

    // ====================== 场景移动与时段推进 ======================
    travelToScene(sceneId) {
      if(window.N2?.selectedId()&&window.N2Town)return window.N2Town.travel(sceneId);
      const sc = window.GAME_CONFIG.SCENES[sceneId];
      if (!sc) return { ok: false, msg: '未知场景' };
      if (this.state.level < sc.unlockLevel) {
        return { ok: false, msg: `需红娘升至 Lv.${sc.unlockLevel} 解锁「${sc.name}」` };
      }
      if (this.state.currentScene === sceneId) {
        return { ok: true, same: true };
      }

      // 回自家门面不扣时段；从门面外出到街景增加场景熟悉度并刷新偶遇
      if (sceneId !== 'shop') {
        const famObj = this.state.scenes[sceneId];
        const festBonus = this.getCurrentFestival()?.familiarityBonus || 0;
        famObj.familiarity = clamp(famObj.familiarity + 6 + festBonus, 0, 100);
        if (!this.state.sceneCandidates[sceneId] || this.state.sceneCandidates[sceneId].length === 0) {
          this.refreshSceneCandidates(sceneId);
        }
      }

      window.M3169IndustryStage?.clear(this,sceneId);
      this.state.currentScene = sceneId;
      window.FamilyLife.syncScenes(this);
      if (sceneId && sceneId !== 'shop') {
        this.state.visitedScenes = Array.isArray(this.state.visitedScenes) ? this.state.visitedScenes : [];
        if (!this.state.visitedScenes.includes(sceneId)) {
          this.state.visitedScenes.push(sceneId);
          if (this.state.visitedScenes.length >= 8) {
            this.unlockAchievement('street_explorer', '临江活地图', '走遍 8 个及以上不同县城街景踩点寻缘，哪里单身多门儿清');
          }
        }
      }
      this.saveGame();
      this.emit('scene_changed', sceneId);
      return { ok: true, scene: sc };
    }

    // Direct advance and live idle share a single durability boundary. Multi-day
    // simulation and actions that already own a transaction use advancePeriod.
    commitPeriod(reason) {
      if(this.fastForwarding||this.deferBatchSave)return {ok:false,msg:'正在结算，请稍后再推进。'};
      const lastPause=this._autoPauseDay,lastActions=this._a5AutoPlayDayActions;
      const result=window.R4Tx.run('order',{engine:this,action:'advancePeriod',stageProgress:true},()=>{
        try{
          const step=this.advancePeriod(reason);
          return {ok:true,advanced:true,...step};
        }catch(error){
          console.error('时段结算失败',error);
          return {ok:false,code:'period',msg:'本时段结算失败，已退回推进前。'};
        }
      });
      if(result.ok)return result.value;
      this._autoPauseDay=lastPause;
      this._a5AutoPlayDayActions=lastActions;
      return {...result,msg:result.code==='storage'?'本时段未能保存，已退回推进前。':result.msg};
    }

    seekVisitors() {
      const s=this.state,atShop=s.currentScene==='shop';
      if(s.n2?.actorId||this.fastForwarding||this.deferBatchSave)return {ok:false,msg:'当前不能更换访客。'};
      if(atShop&&s.pausedOrders)return {ok:false,msg:'门店暂停接单中，恢复营业后再招新客。'};
      if(atShop&&s.money<60)return {ok:false,msg:'发传单经费不足 ¥60。'};
      if(atShop&&window.A5Residents?.room(this)<=0)return {ok:false,msg:'人口已满，保留原有访客，不收传单费。'};
      return this.commitGameplay('charge','seekVisitors',()=>{
        if(!atShop){
          const out=this.refreshSceneCandidates(s.currentScene,{fresh:true});
          return {ok:true,msg:out.created?'新遇到 '+out.created+' 位街坊。':'暂无新面孔，原有街坊仍可接待。'};
        }
        this.spawnDailyWalkIns(false);
        s.money-=60;
        s.stats.totalExpense+=60;
        return {ok:true,msg:'已换一批上门客，传单支出 ¥60。'};
      });
    }

    // 推进一个时段（上午 -> 下午 -> 晚上 -> 次日上午）
    advancePeriod(reasonText) {
      const s = this.state;
      window.A5Legacy?.due(this);
      const handoff=window.A5Residents?.naturalCycle?.(this,{handoffOnly:true})?.handoff;
      if(handoff){
        if(!this.fastForwarding)this.saveGame();
        this.emit('time_advanced',{reason:'主角已交接'});
        return {advanced:false,handoff:true};
      }
      const officeAway=(s.n2?.actorId?s.n2.officeScene||'shop':s.currentScene)!=='shop';

      // 若没有前台且红娘不在店里，店里苦等的上门客可能跑单1位
      if (officeAway && s.walkIns.length > 0 && !s.staff.includes('receptionist') && s.period === 2) {
        const missed = s.walkIns.pop();
        this.changeReputation({ reliable: -1 }, `${missed.name}在店门外没等到人离开了`);
      } else if (s.staff.includes('receptionist') && s.walkIns.length > 0 && officeAway) {
        // 前台小妹自动帮忙登记1位普通上门客
        const idx = s.walkIns.findIndex(w => w.walkInType === 'self' || w.walkInType === 'referral');
        if (idx >= 0) {
          const guest = s.walkIns.splice(idx, 1)[0];
          this.registerMember(guest, true);
        }
      }

      if (this.isSandbox() && window.R4Scheduler?.getConfig?.(this)?.enabled) {
        window.R4Scheduler.runTick(this, {
          handlers: {period: () => window.R4Autonomy.plan(this)}
        });
      }

      window.A5Free?.tick(this);

      s.period++;

      if (s.period > 2) {
        s.period = 0;
        this.settleNewDay();
      } else {
        // 陌生人保留 1 时段，推进下一时段自动刷新走
        this.refreshAllSceneCandidates({ periodAdvance: true });
      }

      window.CountyChronicle.evening(this);
      window.R4Index?.invalidate?.(this);
      if (!this.fastForwarding) this.saveGame();
      this.emit('time_advanced', { reason: reasonText || '时段推进' });
    }

    // These timers store remaining days rather than absolute deadlines.
    // A year jump ages them without replaying 360 days of gameplay.
    advanceRelativeTimers(days = 1) {
      if (!Number.isSafeInteger(days) || days < 1) return;
      const s = this.state;
      for (const [id, current] of Object.entries(s.activityCooldowns || {})) {
        const remaining = Number(current);
        if (Number.isFinite(remaining) && remaining > 0) {
          s.activityCooldowns[id] = Math.max(0, remaining - days);
        }
      }
      if (!Array.isArray(s.commissions)) return;
      for (let i = s.commissions.length - 1; i >= 0; i--) {
        const row = s.commissions[i], remaining = Number(row?.daysLeft);
        if (!row || !Number.isFinite(remaining)) continue;
        row.daysLeft = Math.max(0, remaining - days);
        if (row.daysLeft > 0) continue;
        s.commissions.splice(i, 1);
        this.emit('toast', { type: 'warn', text: `急单已过期：「${row.title}」` });
      }
    }

    settleNewDay() {
      const s = this.state;
      window.M3LifePlan?.bankCompleted(this);
      window.R4Enterprise?.autoDay(this);
      const closing = {day:s.day,year:s.year,month:s.month};
      s.day++;
      window.N2?.dailyEnergyRecover?.(s.day);
      window.M3174ProfileHealth?.recoverDay(s);
      window.R4Housing?.recoverDay(this);
      window.A5Trip?.settle(this);
      s.dayOfMonth++;
      window.FamilyLife.syncScenes(this);

      Object.values(s.scenes).forEach(sc => { sc.favoredToday = false; });

      this.advanceRelativeTimers();

      // 每周结算（每7天）
      if (s.day % 7 === 0) {
        this.settleWeekly();
      }

      // 每月结算（每30天）
      const newMonth=s.dayOfMonth>30;
      if (newMonth) {
        s.dayOfMonth = 1;
        s.month++;
        if (s.month > 12) {
          s.month = 1;
          this.settleYearEnd();
          s.year++;
          this.ageAllCharactersForNewYear(s.year);
        }
      }
      window.M3Desk?.closeLedgerDay?.(s,closing);
      if(newMonth&&window.M3MonthlyReport?.close(s,closing))
        this.emit('toast',{type:'info',text:`${closing.month}月经营报告已生成，可在「县城总览 → 经营报告」查看。`});
      window.HouseholdRelations.settleOpenTrials?.(this);
      window.FamilyLife.settlePregnancies(this);
      window.SpousePregnancy.settle(this);
      window.HouseholdRelations.settleBirths(this);
      window.SecretFamily.settleNeighbors(this);
      window.AnonymousLedger.settle(this);
      window.A5Residents?.naturalCycle?.(this);
      window.A5AutoPlay?.runToday?.(this);
      if(newMonth)this.settleMonthly();
      if(window.M3123Harmony)window.M3123Harmony.daily(this);
      else window.SpouseIntimacy?.settle(this);

      this.rollWeather();
      this.refreshHeadline();
      // A capped sandbox allocates the day's limited new slots to walk-ins
      // first, so street refreshes cannot starve the regular shop flow.
      if(Number.isFinite(window.A5Residents?.room(this)??Infinity)){
        this.spawnDailyWalkIns(false);
        this.refreshAllSceneCandidates({ periodAdvance: true });
      }else{
        this.refreshAllSceneCandidates({ periodAdvance: true });
        this.spawnDailyWalkIns(false);
      }
      window.CountyChronicle.settle(this);
      // 放在当天所有结算之后，免得刚恢复又被例行衰减扣掉。
      window.A5Residents?.dawn(this);
      window.N2Desk?.trackContacts?.(this);
      window.A5Ninja?.dawn(this);
      if(!this.fastForwarding)this.checkStoryEvents();
    }

    checkStoryEvents() {
      const s = this.state;
      // Wait for the shopkeeper to make the choice before consuming a one-off story.
      if(s.n2?.actorId)return;
      const list = window.GAME_CONFIG.STORY_EVENTS || [];
      const rep = this.getTotalReputation();
      for (const ev of list) {
        if (s.seenStoryEvents.includes(ev.id)) continue;
        const tr = ev.trigger || {};
        if (tr.minDay && s.day < tr.minDay) continue;
        if (tr.month && s.month !== tr.month) continue;
        if (tr.minRep && rep < tr.minRep) continue;
        if (tr.minDeals && s.stats.totalDeals < tr.minDeals) continue;
        if (tr.minDivorces && s.stats.divorces < tr.minDivorces) continue;
        s.seenStoryEvents.push(ev.id);
        this.emit('story_event', ev);
        break; // 同一天最多弹一条县城故事事件
      }
    }

    getEventText(ev) {
      if (!ev || typeof ev !== 'object') return '';
      const raw = ev.desc || ev.prompt || ev.body || ev.text || ev.content || ev.summary || '';
      return String(raw).trim();
    }

    resolveStoryEvent(eventId, choiceIdx) {
      const ev = (window.GAME_CONFIG.STORY_EVENTS || []).find(e => e.id === eventId);
      if (!ev) return { ok: false, msg: '事件已结束' };
      const ch = ev.choices[choiceIdx] || ev.choices[0];
      if (ch.cost && this.state.money < ch.cost) {
        return { ok: false, msg: `账面资金不足 ¥${ch.cost}，请先换一个应对方式` };
      }
      let netMoney = 0;
      if (ch.cost) {
        this.state.money -= ch.cost;
        this.state.stats.totalExpense += ch.cost;
        netMoney -= ch.cost;
      }
      if (ch.money) {
        this.state.money += ch.money;
        this.state.stats.totalIncome += ch.money;
        netMoney += ch.money;
      }
      if (ch.rep) this.changeReputation(ch.rep, ev.title);
      if (ch.skill) {
        Object.entries(ch.skill).forEach(([k, v]) => {
          this.state.skills[k] = clamp((this.state.skills[k] || 20) + v, 1, 100);
        });
      }
      const catMeta = (window.GAME_CONFIG.EVENT_CATEGORIES || {})[ev.category];
      const tag = catMeta ? catMeta.label : '县城奇闻';
      this.addEventLog(tag, `${ev.title}：${ch.note}`, ev.category || 'general');
      this.addHandbook(tag, `${ev.title}：${ch.note}`);
      this.recordWeeklyProgress('goal_events', 1);
      this.saveGame();
      return {
        ok: true,
        note: ch.note,
        deltas: {
          money: netMoney,
          rep: ch.rep || null,
          skill: ch.skill || null
        }
      };
    }

    // 供沙盒快进使用：批量推进天数，仅在结束时触发一次重绘与存档
    fastForwardDays(days = 30) {
      if(!this.canUseSandboxTools()) return {ok:false,msg:'请先打开沙盒工具再快进。'};
      if(this.fastForwarding)return {ok:false,msg:'时间快进正在进行，请稍后。'};
      const start = this.state.day;
      const steps = clamp(Math.round(Number(days)||1),1,90)*3;
      const result=this.runFastPeriods(steps);
      return this.finishFastForward(start,result.advanced,result.handoff);
    }

    runFastPeriods(steps) {
      if (!this.canUseSandboxTools() || this.fastForwarding) throw Error('无法快进');
      const listeners = this.listeners;
      this.listeners = [];
      this.fastForwarding = true;
      const originalActor=this.state.n2?.actorId;
      let advanced=0,handoff=false;
      try {
        for (let i = 0; i < steps; i++){
          const step=this.advancePeriod('沙盒快进');if(step?.advanced!==false)advanced++;
          if(originalActor&&this.state.n2?.actorId!==originalActor&&this.state.a5Departed?.[originalActor]?.cause==='natural'){
            handoff=true;break;
          }
        }
      } finally {
        this.listeners = listeners;
        this.fastForwarding = false;
      }
      return {advanced,handoff};
    }

    finishFastForward(start, advanced, handoff=false) {
      const saved=this.saveGame();
      this.emit('time_advanced',{reason:'沙盒快进',saved});
      const daysAdvanced=this.state.day-start;
      if(!saved)return {ok:false,saved:false,advancedDays:daysAdvanced,
        msg:`本页已推进 ${daysAdvanced} 天，但未能保存。请先导出本页进度，不要刷新或关闭。`};
      return {ok:true,saved:true,advancedDays:daysAdvanced,advancedPeriods:advanced,handoff,
        msg:`已推进 ${daysAdvanced} 天（${advanced} 个时段）。${handoff?'主角达到 100 岁，已暂停快进，请重新选择人物。':'快进期间不弹出剧情选择。'}`};
    }

    settleWeekly() {
      const s = this.state;
      this.ensureWeeklyGoals(); // 第 7 天仍是本周，周目标按自然周编号切换。
      Object.values(s.scenes).forEach(sc => { sc.giftedThisWeek = false; });
      if ((s.commissions || []).length < 2) this.refreshCommissions();

      const hasJr = s.staff.includes('jr_matchmaker');
      // 在库单身会员耐心微降（助理红娘可安抚抵消）
      for (let i = s.members.length - 1; i >= 0; i--) {
        const m = s.members[i];
        if (m.status !== 'single') continue;
        m.patience = clamp(m.patience + (hasJr ? 1 : -2), 0, 100);
        if(m.patience<=0&&(window.N2?.selectedId()===m.id||
          Array.isArray(s.n2?.favorites)&&s.n2.favorites.includes(m.id))){
          // Acting and bookmarked characters are not silently removed by normal membership churn.
          m.patience=1;continue;
        }
        if (m.patience <= 0) {
          s.members.splice(i, 1);
          this.changeReputation({ reliable: -3 }, `${m.name}久等无果退会了`);
          this.addHandbook('会员退会', `${m.name}觉得等太久没着落，叹着气收回了资料。`);
        }
      }

      // 朋友列表每周自然积累相识周数与微幅熟悉度（纯友谊，不触发恋爱/分手）
      if (Array.isArray(s.friends) && s.friends.length > 0) {
        s.friends.forEach((fr) => {
          if (!fr || !fr.male || !fr.female) return;
          fr.weeksKnown = (fr.weeksKnown || 0) + 1;
          if ((fr.compatibility || 60) >= 65) {
            fr.familiarity = clamp((fr.familiarity ?? 50) + 1, 10, 100);
          }
        });
      }

      // 交往中情侣每周结算：比已婚更容易因磨合、学历差距或心事触发分手
      if (Array.isArray(s.dating) && s.dating.length > 0) {
        for (let i = s.dating.length - 1; i >= 0; i--) {
          const d = s.dating[i];
          if (!d || !d.male || !d.female) continue;
          d.weeksDating = (d.weeksDating || 0) + 1;
          d.daysDating = (d.daysDating || 0) + 7;
          const eduC = this.getEducationCompatibility(d.male.edu, d.female.edu);
          let affDelta = d.compatibility >= 72 ? 2 : (d.compatibility < 50 ? -4 : -1);
          if (eduC.gap >= 3) affDelta -= 2;
          else if (eduC.gap === 0) affDelta += 1;
          const unrev = Array.isArray(d.unrevealedSecrets) ? d.unrevealedSecrets.filter(x => !x.resolved).length : 0;
          if (unrev > 0) affDelta -= unrev;
          d.affection = clamp((d.affection || 60) + affDelta, 0, 100);
          const risk = this.getDatingBreakupRisk(d);
          if (d.affection <= 0 || Math.random() < risk.prob) {
            const reasons = [];
            if (eduC.gap >= 2) reasons.push('学历与生活观念差距渐显，聊不到一块儿');
            if (d.compatibility < 55) reasons.push('日常相处磨合摩擦频发，彼此觉得不合适');
            if ((d.male.preferNoEx && (d.female.exes || []).length > 0) || (d.female.preferNoEx && (d.male.exes || []).length > 0)) {
              reasons.push('始终介意对方的过往情史，心生芥蒂');
            }
            if (unrev > 0) reasons.push('一方藏着未说出口的心事，相处渐生猜忌');
            if (reasons.length === 0) reasons.push('恋爱新鲜感退去后发现性格节奏不合，和平分手');
            const pickedReason = pick(reasons);
            this.breakupDating(d.id, pickedReason, false);
          } else if (affDelta >= 2) {
            d.lastEventNote = '这周相处甜甜蜜蜜，感情稳步升温。';
          } else if (affDelta <= -3) {
            d.lastEventNote = '这周拌了几句嘴，感情有所降温，建议尽快谈心或约会。';
          }
        }
      }

      // 属性不匹配夫妻每周额外吵架判定（最多触发 2 对避免刷屏）
      if (Array.isArray(s.marriages) && s.marriages.length > 0) {
        let weeklyQuarrels = 0;
        for (let i = 0; i < s.marriages.length && weeklyQuarrels < 2; i++) {
          const m = s.marriages[i];
          if (this.isMarriageArchived(m)||window.MarriageReconciliation?.pending(this,m)) continue;
          const mis = this.getCoupleMismatchProfile(m);
          if (mis.score > 0 && Math.random() < mis.extraQuarrelChance) {
            const q = this.triggerMismatchQuarrel(m, mis);
            if (q) {
              weeklyQuarrels++;
              if (mis.level === 'severe' || mis.level === 'moderate') {
                this.emit('toast', { type: 'warn', text: `⚡ ${m.male.name} & ${m.female.name} 因属性不匹配爆发「${q.title}」（契合${q.compDrop} / 满意${q.satDrop}）` });
              }
            }
          }
        }
      }

      window.AnonymousLedger.settleExposure(this);
      window.PrivateCompanion.weekly(this);
      window.NeighborAffairs.weekly(this);
      window.HouseholdRelations.weekly(this);

      // 婚后夫妻每周概率触发生活事件（育儿 / 婚外情流言风波 / 恩爱日常；已归档家庭跳过）
      const activeMarriagesForEv = (s.marriages || []).filter(m => !this.isMarriageArchived(m)&&!window.MarriageReconciliation?.pending(this,m));
      if (!this.fastForwarding && activeMarriagesForEv.length > 0 && Math.random() < 0.54) {
        const targetM = pick(activeMarriagesForEv);
        const hasKids = Array.isArray(targetM.children) && targetM.children.length > 0;
        const allEvs = window.GAME_CONFIG.MARRIAGE_EVENTS || [];
        const kidEvs = allEvs.filter(e => e.requireChildren && !e.requireUnreformedOldTrade);
        const affairEvs = allEvs.filter(e => e.isAffairCrisis && !e.requireUnreformedOldTrade);
        const twistEvs = affairEvs.filter(e => e.isTwist);
        const isSeniorCouple = Math.max(targetM.male?.age || 0, targetM.female?.age || 0) >= 45;
        const intlProfForEv = this.getInternationalMarriageProfile ? this.getInternationalMarriageProfile(targetM.male, targetM.female) : { isInternational: false };
        const intlEvs = allEvs.filter(e => e.requireInternational);
        const generalEvs = allEvs.filter(e => !e.requireChildren && !e.isAffairCrisis && !e.requireUnreformedOldTrade && !e.requireInternational && (!e.requireSenior || isSeniorCouple));
        const risk = this.getMarriageRiskProfile(targetM);
        const affairRisk = risk.affairRisk;
        const realAffairEvs = affairEvs.filter(e => !e.isTwist);
        const relapseEv = allEvs.find(e => e.requireUnreformedOldTrade);
        const unreformedSpouse = this.getUnreformedOldTradeSpouse(targetM);
        let ev = null;
        const roll = Math.random();
        const relapseProb = unreformedSpouse ? ((risk.compatibility < 55 || (targetM.satisfaction || 60) < 65) ? 0.58 : 0.36) : 0;
        const occMarEvs = this.getOccupationEventsForPeople([targetM.male, targetM.female])
          .map(o => o.marriageEvent).filter(Boolean);
        if (intlProfForEv && intlProfForEv.isInternational && intlEvs.length > 0 && Math.random() < 0.48) {
          ev = pick(intlEvs);
        } else if (unreformedSpouse && relapseEv && Math.random() < relapseProb) {
          ev = relapseEv;
        } else if (affairEvs.length > 0 && roll < affairRisk) {
          if (twistEvs.length > 0 && Math.random() < risk.twistRatio) {
            ev = pick(twistEvs);
          } else {
            ev = pick(realAffairEvs.length ? realAffairEvs : affairEvs);
          }
        } else if (hasKids && kidEvs.length > 0 && roll < affairRisk + 0.45) {
          ev = pick(kidEvs);
        } else if (occMarEvs.length > 0 && Math.random() < 0.42) {
          ev = pick(occMarEvs);
        } else {
          ev = pick(generalEvs.length ? generalEvs : allEvs);
        }
        if (ev) this.emit('marriage_event', { marriage: targetM, event: ev });
      }
    }

    settleMonthly() {
      const s = this.state;
      window.A5Residents?.naturalCycle?.(this);
      s.trainedThisMonth = false;
      window.SecretFamily.settle(this);

      // 1. 支付房租与员工月薪
      const tierObj = window.GAME_CONFIG.SHOP_TIERS[s.shopTier - 1];
      let bill = tierObj.rent;
      s.staff.forEach((sid) => {
        const role = window.GAME_CONFIG.STAFF_ROLES.find(r => r.id === sid);
        if (role) bill += role.salary;
      });
      s.money -= bill;
      s.stats.totalExpense += bill;
      if (s.money < -2000) {
        this.emit('toast', { type: 'warn', text: `资金告急（当前 ¥${s.money}）！建议尽快推进成单或削减开销，否则口碑会受影响。` });
      }

      // 2. 口碑排面自然微落（金店联盟可抵消）
      const goldBonus = s.alliances.includes('ally_gold') ? 2 : 0;
      this.changeReputation({ prestige: -2 + goldBonus }, `月初账单结算 -¥${bill}`);

      // 3. 婚后夫妻月度满意度结算与离婚归来判定（已归档家庭永久锁定满意度，不参与扣减）
      for (let i = s.marriages.length - 1; i >= 0; i--) {
        const m = s.marriages[i];
        if (this.isMarriageArchived(m)) continue;
        m.monthsMarried = (m.monthsMarried || 0) + 1;
        if (window.CountyChronicle.monthlyLife(this,m,Math.random,{skipDeath:window.A5Residents?.naturalEnabled?.(this)===true,protectId:this.isSandbox()?s.n2?.actorId:null,protectFavorites:this.isSandbox()?[...new Set([...(s.n2?.favorites||[]),...(window.A5Residents?.protectedIds?.(this)||[])])]:[]})?.ok) continue;
        if (window.MarriageReconciliation?.pending(this,m)) continue;
        if (!this.isMarriageArchived(m)) {
          const yNow = Math.floor(m.monthsMarried / 12);
          if (yNow >= 1 && yNow > (m.lastCelebratedAnniversary || 0) && m.pendingAnniversary !== yNow) {
            m.pendingAnniversary = yNow;
            const msName = this.getAnniversaryMilestoneName(yNow);
            this.addEventLog('周年提醒', `${m.male.name} 与 ${m.female.name} 迎来结婚 ${yNow} 周年（${msName}），可前往已婚墙共庆并收感谢红包！`, 'festival');
          }
        }

        let delta = m.forced ? -6 : -2;
        if (Math.abs(m.male.appTier - m.female.appTier) >= 2) delta -= 3;
        const effMW = m.male.wealthTier + (m.male.unlockedHidden && m.male.hiddenTrait === 'secret_savings' ? 1 : 0);
        const effFW = m.female.wealthTier + (m.female.unlockedHidden && m.female.hiddenTrait === 'secret_savings' ? 1 : 0);
        if (Math.abs(Math.min(3, effMW) - Math.min(3, effFW)) >= 1) delta -= 2;
        if (m.traitHarmony >= 16) delta += 3;
        else if (m.traitHarmony <= 8) delta -= 3;

        const risk = this.getMarriageRiskProfile(m);
        const mis = this.getCoupleMismatchProfile(m);
        const celebProf = this.getCelebrityMarriageProfile(m.male, m.female);
        let celebCompatDelta = 0;
        let celebSatDelta = 0;
        let celebPatDelta = 0;
        if (celebProf && celebProf.hasCelebrity) {
          if (celebProf.isStableCircle) {
            celebCompatDelta = 2;
            celebSatDelta = 4;
            celebPatDelta = 4;
          } else {
            celebCompatDelta = -8;
            celebSatDelta = -14;
            celebPatDelta = -16;
          }
        }
        m.compatibility = clamp(risk.compatibility + mis.monthlyCompatDelta + celebCompatDelta, 0, 100);
        delta += risk.monthlySatBonus + mis.monthlySatDelta + celebSatDelta;

        m.satisfaction = clamp(m.satisfaction + delta, 0, 100);
        m.lastDelta = delta;

        // 双方独立婚姻忍耐度月度微调
        this.ensureMarriagePatience(m);
        ['male', 'female'].forEach((rKey) => {
          const otherKey = rKey === 'male' ? 'female' : 'male';
          const sp = m[rKey];
          const partner = m[otherKey];
          let pDelta = m.forced ? -5 : (m.compatibility >= 75 ? 2 : (m.compatibility < 45 ? -5 : -1));
          if (m.satisfaction < 45) pDelta -= 4;
          else if (m.satisfaction >= 80) pDelta += 2;
          const partnerHasSecret = partner && Array.isArray(m.unrevealedSecrets) && m.unrevealedSecrets.some(x => !x.erupted && !x.resolved && x.memberId === partner.id);
          if (partnerHasSecret) pDelta -= 3;
          const highStressJobs = ['急诊护士', '外卖骑手', '直播带货主播', '小学班主任', '律师'];
          if (partner && highStressJobs.includes(partner.job)) pDelta -= 2;
          m.spousePatience[rKey] = clamp(m.spousePatience[rKey] + pDelta + (mis ? mis.monthlyPatDelta : 0) + celebPatDelta, 0, 100);
          if (m.spousePatience[rKey] < 45) {
            m.spouseGrievance[rKey] = partnerHasSecret
              ? '隐约觉得对方藏着心事，心里憋着委屈'
              : (partner && highStressJobs.includes(partner.job)
                ? `对方当${partner.job}太忙顾不上家，盼着多陪陪自己`
                : '觉得近期沟通变少，对这段婚姻有点累了');
          } else if (m.spousePatience[rKey] >= 75) {
            m.spouseGrievance[rKey] = '对这段婚姻安心包容';
          }
        });

        // 检查强扭婚姻“捂热转真感情”
        if (m.forced && m.warmCount >= 3 && m.satisfaction >= 65) {
          m.forced = false;
          m.warmedSuccess = true;
          m.compatibility = clamp((m.compatibility || 50) + 5, 5, 100);
          s.stats.warmedUpCount++;
          this.changeReputation({ conscience: 6, reliable: 3 }, `${m.male.name}与${m.female.name}把日子过热乎了`);
          this.addHandbook('捂热良缘', `当初勉强凑对的${m.male.name}与${m.female.name}历经磨合真心相待，街坊都夸红娘有后福！`);
          this.unlockAchievement('warm_melon', '把强扭的瓜捂甜了', '通过婚后关怀将一对勉强成婚的夫妻捂热为真感情');
        }

        const baseDivorce=(m.monthsMarried||0)>=2?risk.monthlyDivorceChance:0;
        const freePact=window.A5Pact?.free(this,m);
        const parentageDivorceChance=freePact?0:window.FamilyLife.parentageRisk?.(this,m)?.chance||0;
        const tpCount=(Array.isArray(m.outsideRelations)?m.outsideRelations:[]).reduce((acc,r)=>acc+Math.max(0,Math.floor(Number(r?.interactionCount)||0)),0);
        const thirdPartyDivorceChance=freePact?0:window.N2Relations?.thirdPartyDivorceBonus?window.N2Relations.thirdPartyDivorceBonus(tpCount):0;
        const totalDivorceChance=Math.min(0.95,baseDivorce+parentageDivorceChance+thirdPartyDivorceChance);
        const divorceRoll=(m.satisfaction>0&&totalDivorceChance>0)?Math.random():1;
        const lowCompatDivorce=divorceRoll<baseDivorce;
        const parentageDivorce=!lowCompatDivorce&&divorceRoll<baseDivorce+parentageDivorceChance;
        const thirdPartyDivorce=!lowCompatDivorce&&!parentageDivorce&&divorceRoll<totalDivorceChance;

        if (m.satisfaction <= 0 || lowCompatDivorce || parentageDivorce || thirdPartyDivorce) {
          if (lowCompatDivorce) {
            this.addEventLog('低契合婚变', `${m.male.name} 与 ${m.female.name} 因长期契合度偏低（${m.compatibility}/100）难以磨合，主动提出离婚`, 'affair');
            this.addHandbook('低契合婚变', `${m.male.name}与${m.female.name}虽偶有缓和，但长期契合度仅 ${m.compatibility}/100，最终还是因三观与生活步调难合找上门闹离婚。`);
          }else if(parentageDivorce){
            this.addEventLog('告知后婚变','一户夫妻在亲子事实告知后关系破裂，既有亲子登记与照护记录保持不变。','crisis');
          }else if(thirdPartyDivorce){
            const tpPct=Math.round(thirdPartyDivorceChance*100);
            this.addEventLog('第三者频密婚变', `${m.male.name} 与 ${m.female.name} 因第三者互动过于频繁（累计 ${tpCount} 次，离婚风险加成 +${tpPct}%）导致婚姻破裂离婚`, 'affair');
            this.addHandbook('第三者频密婚变', `${m.male.name}与${m.female.name}的婚姻在频繁的第三者往来（共 ${tpCount} 次）中彻底失衡，最终走向离婚。`);
          }
          s.marriages.splice(i, 1);
          this.handleDivorceReturn(m,parentageDivorce?{skipSecretPromotion:true,reason:'亲子告知后婚变'}:thirdPartyDivorce?{reason:`第三者互动频繁（${tpCount}次）导致婚变`,reportReason:'第三者往来'}:{reportReason:lowCompatDivorce?'长期契合度低':'满意度耗尽'});
        } else {
          if (m.satisfaction <= 26 && !m.warned) {
            m.warned = true;
            this.emit('toast', { type: 'warn', text: `婚变预警：${m.male.name}与${m.female.name}近期冷战频发，快去婚后面板调解！` });
          }
          const familyChild=window.HouseholdRelations.finishChildPlan(this,m);
          if(!familyChild?.ok && !window.HouseholdRelations.hasChildPlan(m))this.tryCoupleBirth(m);
          this.tryEruptMarriageSecret(m);
        }
      }
      window.N2Work?.monthly();
    }

    settleYearEnd() {
      const s = this.state;
      const rep = this.getTotalReputation();
      const conscience = s.reputation.conscience;
      const genuineDeals = Math.max(0, s.stats.totalDeals - s.stats.forcedDeals);
      let rankTitle = '老街勤勉红娘';
      let endingDesc = '守着巷口小灯熬过一年烟火，街坊都认得你这位热心掌柜。';
      let prize = 1000;
      if (rep >= 750 && s.stats.divorces === 0 && conscience >= 60) {
        rankTitle = '十里红线传奇';
        endingDesc = '零翻车、高良心，临江县上下提亲都先问你一句——真正的小城月老！';
        prize = 5000;
      } else if (rep >= 580 && conscience >= 65) {
        rankTitle = '市井暖心良媒';
        endingDesc = '宁可慢也不硬凑，靠一盏热茶读懂人心，街坊口碑稳如磐石。';
        prize = 3500;
      } else if (s.stats.forcedDeals >= Math.max(2, genuineDeals)) {
        rankTitle = '精明红线商贾';
        endingDesc = '成单数据亮眼、红包鼓囊，但老街茶摊偶尔也有关于强扭瓜的议论。';
        prize = 2200;
      } else if (rep >= 450) {
        rankTitle = '临江十佳口碑红娘';
        endingDesc = '在县城打响了名号，越来越多靠谱青年主动推开红线事务所的木门。';
        prize = 3000;
      }
      const summary = {
        year: s.year,
        deals: s.stats.totalDeals,
        forcedDeals: s.stats.forcedDeals,
        warmedUpCount: s.stats.warmedUpCount,
        divorces: s.stats.divorces,
        reputation: rep,
        rankTitle,
        endingDesc,
        prize
      };
      s.money += summary.prize;
      s.stats.totalIncome += summary.prize;
      this.addHandbook('年度红线榜', `第${s.year}年临江红线榜揭晓：获评「${summary.rankTitle}」，奖金 ¥${summary.prize}。`);
      window.M3Desk?.recordYear(s, summary);
      this.emit('year_end', summary);
    }

    // 跨年全城人物同步增长 1 岁（单身会员 / 街景路人 / 上门客 / 朋友 / 交往情侣 / 已婚夫妻 / 子女，防重复累加）
    ageAllCharactersForNewYear(newYear) {
      const s = this.state;
      const targetYear = typeof newYear === 'number' ? newYear : (s.year || 1);
      const agedIds = new Set();
      const turnedAdultIds = new Set();
      const turnedAdultNames = [];
      const seenObjs = new Set();

      const ageOne = (ch) => {
        if (!ch || typeof ch !== 'object') return;
        if (seenObjs.has(ch)) return;
        seenObjs.add(ch);
        window.HouseholdRelations.continuations(ch).forEach(row=>ageOne(row.person));
        if (typeof ch.age !== 'number' || Number.isNaN(ch.age)) return;
        const prevAgedYear = (typeof ch.lastAgedYear === 'number' && !Number.isNaN(ch.lastAgedYear))
          ? ch.lastAgedYear
          : (targetYear - 1);
        if (prevAgedYear >= targetYear) return;

        const prevAge = ch.age;
        ch.age = prevAge + 1;
        ch.lastAgedYear = targetYear;
        if ([21, 30, 40, 50, 60].includes(ch.age)) {
          this.syncCharacterPortrait(ch, { preferOccupation: false });
        }
        const uidKey = ch.id || `${ch.name || 'anon'}_${ch.gender || ''}`;
        agedIds.add(uidKey);
        if (prevAge < 18 && ch.age >= 18 && !turnedAdultIds.has(uidKey)) {
          turnedAdultIds.add(uidKey);
          if (ch.name) turnedAdultNames.push(ch.name);
        }
      };

      (s.members || []).forEach(ageOne);
      (s.privateCompanionThreads || []).forEach(t => ageOne(t?.guest));
      (s.walkIns || []).forEach(ageOne);
      Object.values(s.sceneCandidates || {}).forEach((arr) => {
        if (Array.isArray(arr)) arr.forEach(ageOne);
      });
      (s.friends || []).forEach((fr) => {
        if (!fr) return;
        ageOne(fr.male);
        ageOne(fr.female);
      });
      (s.dating || []).forEach((d) => {
        if (!d) return;
        ageOne(d.male);
        ageOne(d.female);
      });

      let kidsAged = 0;
      (s.marriages || []).forEach((m) => {
        if (!m) return;
        // Archived marriages are historical snapshots, not a live population.
        if(!this.isMarriageArchived(m)){
          ageOne(m.male);
          ageOne(m.female);
          window.HouseholdRelations.characters(m).forEach(ageOne);
        }
        if (Array.isArray(m.children)) {
          m.children.forEach((child) => {
            if (!child || typeof child !== 'object') return;
            const prevChildAged = (typeof child.lastAgedYear === 'number' && !Number.isNaN(child.lastAgedYear))
              ? child.lastAgedYear
              : (targetYear - 1);
            if (prevChildAged < targetYear) {
              if (typeof child.age === 'number' && !Number.isNaN(child.age)) {
                child.age += 1;
              } else {
                child.age = Math.floor(this.getChildAgeMonths(child) / 12);
              }
              child.lastAgedYear = targetYear;
              kidsAged++;
            }
          });
        }
      });

      const totalAged = agedIds.size;
      if (totalAged > 0 || kidsAged > 0) {
        let adultHint = '';
        if (turnedAdultNames.length > 0) {
          const preview = turnedAdultNames.slice(0, 3).join('、') + (turnedAdultNames.length > 3 ? `等${turnedAdultNames.length}人` : '');
          adultHint = `，其中 ${preview} 年满18岁，解锁成人交往与婚恋功能！`;
        }
        const kidHint = kidsAged > 0 ? `（另有 ${kidsAged} 位宝宝成长 1 岁）` : '';
        const msg = `岁末跨年：全城 ${totalAged} 位会员与伴侣增长 1 岁${kidHint}${adultHint}`;
        this.addEventLog('跨年长岁', msg, 'general');
        this.addHandbook('跨年长岁', `第${targetYear}年新春到来，${msg}`);
        this.emit('toast', { type: turnedAdultNames.length > 0 ? 'gold' : 'info', text: `🎂 ${msg}` });
      }
      return { year: targetYear, totalAged, kidsAged, turnedAdultNames };
    }

    // 离婚归来完整后果（第7.4节）
    handleDivorceReturn(marriage,{skipSecretPromotion=false,reason,reportReason=reason}={}) {
      const s = this.state;
      window.M3MonthlyReport?.noteDivorce(s,reportReason||'关系破裂');
      const secret=skipSecretPromotion?null:window.HouseholdRelations.prepareSecretSplit(this,marriage);
      window.SpousePregnancy.detachOnDivorce(this,marriage);
      window.HouseholdRelations.endMarriage(this,marriage);
      window.ChildCustody.recordSplit(this,marriage);
      s.stats.divorces++;
      const refund = Math.round((Number(marriage.feeCollected) || 0) * 1.5);
      s.money -= refund;
      s.stats.totalExpense += refund;

      this.changeReputation({ reliable: -25, conscience: -30 }, `${marriage.male.name}与${marriage.female.name}离婚找上门退费`);

      const shiftMap={snob:'realistic',honest:'guarded',gentle:'independent',romantic:'pragmatic',narcissist:'insecure'};

      // 重置两人关系记录并留下离婚戒备修正，避免离婚归来后无痕复婚
      const oldBondKey = this.getPairKey(marriage.male.id, marriage.female.id);
      this.state.pairBonds[oldBondKey] = {
        dates: 0,
        positiveDates: 0,
        bonusA: -12,
        forceVal: 0,
        usedItems: [],
        lastFeedback: '两人曾有过一段破裂婚姻，彼此心里留着戒备。'
      };

      const yearsMarHdr = Math.floor((marriage.monthsMarried || 0) / 12);
      const returned=[];
      const hdrPairs = [
        [marriage.male, marriage.female],
        [marriage.female, marriage.male]
      ];
      hdrPairs.forEach(([person, otherSpouse]) => {
        const ch = JSON.parse(JSON.stringify(person));
        ch.status = 'single';
        ch.marital = '离异';
        ch.divorcedReturn = true;
        ch.marriageCount = Math.max(1, typeof person.marriageCount === 'number' ? person.marriageCount : 1);
        this.recordExPartner(ch, otherSpouse, reason || marriage.anonymousBreakReason || (marriage.suddenReturn ? '突然返乡，长期异地后离婚' : '婚后感情破裂离婚'), { relationType: 'spouse', yearsMarried: yearsMarHdr, divorced:true });
        if(!secret && shiftMap[ch.mainTrait])ch.mainTrait=shiftMap[ch.mainTrait];
        if (ch.wealthTier > 1 && Math.random() < 0.5) ch.wealthTier -= 1;
        ch.willingness = clamp(ch.willingness - 15, 25, 85);
        ch.patience = clamp(ch.patience - 15, 35, 85);
        ch.trust = clamp(ch.trust - 25, 15, 80);
        if(!secret){ch.hiddenTrait='fear_lonely';ch.unlockedHidden=false;}
        ch.knownMainTrait = true;
        ch.source = marriage.suddenReturn?.id===ch.id ? '返乡后接受异地介绍' : '离婚归来二次建档';
        if(marriage.countyRelationship?.carePlan)ch.familyCarePlan=marriage.countyRelationship.carePlan;
        s.members=s.members.filter(member=>member && member.id!==ch.id);
        s.members.unshift(ch);
        returned.push(ch);
      });
      const dating=secret?window.HouseholdRelations.finishSecretSplit(this,secret,returned):null;

      this.addHandbook(
        '离婚反噬',
        `${marriage.male.name}与${marriage.female.name}感情破裂领了离婚证，双双回到事务所退走1.5倍谢媒赔付 ¥${refund}。`
      );
      this.emit('divorce_return', { marriage, refund, dating });
    }

    // ====================== 街景搭话、关键人互动与喝茶深聊 ======================
    getFamiliarityTier(sceneId) {
      const val = this.state.scenes[sceneId]?.familiarity || 0;
      let cur = window.GAME_CONFIG.FAMILIARITY_TIERS[0];
      for (const t of window.GAME_CONFIG.FAMILIARITY_TIERS) {
        if (val >= t.min) cur = t;
      }
      return cur;
    }

    // 在场景中选方式搭话路人（第4.4节）
    greetSceneCandidate(sceneId, charId, approachId) {
      if(this.state.n2?.actorId)return {ok:false,msg:'个人请从当前街景和对方搭话。'};
      const list = this.state.sceneCandidates[sceneId] || [];
      const char = list.find(c => c.id === charId);
      if (!char) return { ok: false, msg: '对方已经走远了' };

      const sc = window.GAME_CONFIG.SCENES[sceneId];
      const app = (sc.approaches || []).find(a => a.id === approachId) || { rateBonus: 12, bonusStyle: [], cost: 0 };

      if (app.cost && this.state.money < app.cost) {
        return { ok: false, msg: '手头零钱不够请客破冰' };
      }
      if (app.cost) {
        this.state.money -= app.cost;
        this.state.stats.totalExpense += app.cost;
      }

      const famTier = this.getFamiliarityTier(sceneId);
      const styleHit = (app.bonusStyle || []).includes(char.styleTag) ? 16 : 0;
      const rate = clamp(
        38 + famTier.bonus + Math.round(this.state.skills.affinity / 4) + (app.rateBonus || 10) + styleHit + (char.greetBonus || 0),
        20,
        96
      );

      const roll = Math.random() * 100;
      if (this.state.scenes[sceneId]) {
        this.state.scenes[sceneId].familiarity = clamp(this.state.scenes[sceneId].familiarity + 3, 0, 100);
      }

      if (roll <= rate) {
        char.greeted = true;
        if (styleHit > 0) char.knownMainTrait = true;
        char.trust = clamp(char.trust + 10 + (styleHit ? 8 : 0), 0, 100);
        this.saveGame();
        return {
          ok: true,
          success: true,
          rate,
          styleHit: styleHit > 0,
          char,
          reply: styleHit > 0
            ? `这招正投脾气！${char.name}笑着打开了话匣子：「${(window.GAME_CONFIG.MAIN_TRAITS[char.mainTrait] || window.GAME_CONFIG.MAIN_TRAITS.honest).quote}」`
            : `${char.name}停下脚步聊了几句：「原来你是老街红线事务所的呀，我也正寻思这事呢。」`
        };
      } else {
        char.greetBonus = Math.min(30, (char.greetBonus || 0) + 15);
        this.saveGame();
        return {
          ok: true,
          success: false,
          rate,
          char,
          reply: '对方摆摆手笑说：「嗨，我这会儿忙着赶路呢，下回熟了再聊哈！」（下次搭话成功率 +15%）'
        };
      }
    }

    // 接纳成为正式建档会员
    // Run after eligibility checks. Automatic/batch actions keep their outer save boundary.
    commitGameplay(domain, action, change, grouped = false) {
      if (grouped || this.deferBatchSave || this.fastForwarding || !window.R4Tx) return change();
      const result = window.R4Tx.run(domain, { engine: this, action }, change);
      return result.ok ? result.value : result;
    }

    streetRegistrationPlan() {
      const s=this.state, people=[], seen=new Set(), occupied=new Set(s.members.map(p=>p.id));
      for(const pair of [...s.dating,...s.marriages.filter(m=>!this.isMarriageArchived(m))]){
        occupied.add(pair.male?.id);
        occupied.add(pair.female?.id);
      }
      let districts=0;
      for(const [scene,list] of Object.entries(s.sceneCandidates)){
        if(scene==='shop'||!Object.hasOwn(window.GAME_CONFIG.SCENES,scene)||!Array.isArray(list))continue;
        const start=people.length;
        for(const p of list){
          if(!p?.id||seen.has(p.id)||occupied.has(p.id)||p.arrested||
             window.MonasticLife?.isUnavailable(this,p.id))continue;
          seen.add(p.id);
          people.push(p);
        }
        if(people.length>start)districts++;
      }
      return {people,districts,fee:people.length*s.regFee};
    }

    registerAllStreetMembers(preview) {
      if(this.state.n2?.actorId)return {ok:false,msg:'请切换到红娘模式后登记。'};
      if(this.fastForwarding||this.deferBatchSave||!window.R4Tx)return {ok:false,msg:'请稍后再登记。'};
      const {people,districts,fee}=this.streetRegistrationPlan();
      if(!people.length)return {ok:false,msg:'当前各街区没有可登记的新人物。'};
      if(preview&&(preview.fee!==fee||preview.people.length!==people.length||
          people.some((p,i)=>p!==preview.people[i])))return {ok:false,msg:'街区名单或登记费已更新，请核对后再点击。'};
      // Nested registrations share one snapshot, durable write and event queue.
      return this.commitGameplay('charge','registerAllStreetMembers',()=>{
        let income=0;
        for(const person of people){
          const result=this.registerMember(person);
          if(!result.ok)return result;
          income+=result.fee;
        }
        return {ok:true,count:people.length,fee:income,
          msg:`已从 ${districts} 个街区新增 ${people.length} 位会员，登记费收入 ¥${income.toLocaleString('zh-CN')}。`};
      });
    }

    registerMember(char, byStaff = false) {
      if (!char?.id) return {ok:false,fee:0,msg:'没有可登记的嘉宾。'};
      const existing=this.state.members.find(m=>m?.id===char.id);
      if (existing) return {ok:true,fee:0,char:existing,msg:'这位嘉宾已经登记，不重复收费。'};
      if(window.A5Residents?.admit(this,char.id)===false)return {ok:false,fee:0,msg:window.A5Residents.FULL};
      return this.commitGameplay('charge', 'registerMember', () => {
        // 从上门列表或街景候选列表移除
        this.state.walkIns = this.state.walkIns.filter(c => c.id !== char.id);
        Object.keys(this.state.sceneCandidates).forEach((sid) => {
          this.state.sceneCandidates[sid] = this.state.sceneCandidates[sid].filter(c => c.id !== char.id);
        });

        window.FamilyLife.markRegistered(this,char.id);
        char.status = 'single';
        char.greeted = true;
        const fee = this.state.regFee;
        char.paidRegFee = fee;
        window.M3TownEffects?.note(this,'registers');
        if (this.hasStaff('front_sweet')) {
          char.patience = clamp((char.patience || 65) + 8, 0, 100);
          char.trust = clamp((char.trust || 50) + 5, 0, 100);
        }
        if (this.hasStaff('archivist_zhao')) {
          char.knownMainTrait = true;
        }
        this.state.money += fee;
        this.state.stats.totalIncome += fee;
        this.state.members.unshift(char);
        window.CountyChronicle.recordRegistration(this,char);

        // 若某一侧牵线槽为空，自动贴心填入
        if (char.gender === 'M' && !this.state.selectedMaleId) this.state.selectedMaleId = char.id;
        if (char.gender === 'F' && !this.state.selectedFemaleId) this.state.selectedFemaleId = char.id;

        if (this.state.members.length >= 10) {
          this.unlockAchievement('grand_roster', '桃李满巷档案册', '在库单身会员人数达到 10 位以上');
        }
        this.addHandbook('新客建档', `${byStaff ? '前台小妹替' : ''}${char.name}（${char.age}岁·${char.job}）登记入册，收登记费 ¥${fee}。`);
        this.saveGame();
        this.emit('member_added', char);
        return { ok: true, fee, char };
      }, byStaff);
    }

    politeDeclineWalkIn(charId) {
      const idx = this.state.walkIns.findIndex(c => c.id === charId);
      if (idx >= 0) {
        const ch = this.state.walkIns.splice(idx, 1)[0];
        this.changeReputation({ conscience: 1 }, `客气送别了${ch.name}`);
        this.saveGame();
        this.emit('walkin_removed', charId);
      }
    }

    // 关键关系人互动：送礼 / 帮忙攒熟悉度 / 讨要优质单身线索（第8.2节）
    interactKeyNpc(sceneId, mode) {
      if(this.state.n2?.actorId)return {ok:false,msg:'请用本人的街坊来往。'};
      const sc = window.GAME_CONFIG.SCENES[sceneId];
      const scState = this.state.scenes[sceneId];
      if (!sc || !sc.keyNpc || !scState) return { ok: false, msg: '无关键熟人' };
      const kn = sc.keyNpc;

      if (mode === 'gift') {
        if (this.state.money < kn.giftCost) return { ok: false, msg: `零钱不足 ¥${kn.giftCost}` };
        this.state.money -= kn.giftCost;
        this.state.stats.totalExpense += kn.giftCost;
        scState.npcFavor = clamp(scState.npcFavor + 14, 0, 100);
        scState.familiarity = clamp(scState.familiarity + 6, 0, 100);
        this.saveGame();
        return { ok: true, msg: `${kn.name}笑得合不拢嘴：「带啥${kn.giftName}呀太客气了！有好苗子我准第一个留给你！」（好感+14）` };
      }

      if (mode === 'favor') {
        scState.npcFavor = clamp(scState.npcFavor + 12, 0, 100);
        scState.familiarity = clamp(scState.familiarity + 10, 0, 100);
        this.state.skills.affinity = clamp(this.state.skills.affinity + 1, 1, 100);
        this.saveGame();
        return { ok: true, msg: `你热心搭了把手，${kn.name}直竖大拇指，街坊们也对红线事务所更眼熟了！（熟悉度+10，好感+12）` };
      }

      if (mode === 'clue') {
        if (scState.npcFavor < 25) {
          return { ok: false, msg: `与${kn.name}好感度还不够（需 ≥25，当前 ${scState.npcFavor}），先送份小礼或帮个忙混熟吧！` };
        }
        if (window.A5Residents?.room(this) <= 0) return { ok: false, msg: window.A5Residents.FULL };
        const highQ = scState.npcFavor >= 55;
        const prospect = this.generateRandomCharacter(sceneId, { highQuality: highQ });
        prospect.greeted = true;
        prospect.knownMainTrait = true;
        prospect.knownWealthSub = true;
        if (highQ) prospect.unlockedHidden = true;
        prospect.trust = 76;
        prospect.willingness = randInt(75, 92);
        prospect.source = `${kn.name}私藏推荐`;
        this.state.sceneCandidates[sceneId] = [prospect, ...(this.state.sceneCandidates[sceneId] || []).slice(0, 3)];
        scState.npcFavor = clamp(scState.npcFavor - 8, 20, 100);
        this.saveGame();
        this.emit('candidates_updated', sceneId);
        return {
          ok: true,
          prospect,
          msg: `${kn.name}压低声音翻出小本本：「${prospect.name}，${prospect.age}岁做${prospect.job}的，知根知底，我刚帮你叫到跟前了，快聊聊！」`
        };
      }
      return { ok: false, msg: '未知互动' };
    }

    // 会员看茶深聊 / 核验 / 本人意愿沟通（解锁家底细分、副性格、隐藏心事）
    consultMember(charId, topic, {batch=false} = {}) {
      if(this.state.n2?.actorId)return {ok:false,msg:'会员核验仅限红娘办理。'};
      const char = this.state.members.find(m => m.id === charId);
      if (!char) return { ok: false, msg: '未找到该会员档案' };

      char.chatCount = (char.chatCount || 0) + 1;
      window.M3TownEffects?.note(this,'chats');
      let msg = '';

      if (topic === 'background') {
        char.knownWealthSub = true;
        char.trust = clamp(char.trust + 8, 0, 100);
        if (char.needsVerify) {
          char.needsVerify = false;
          if (char.isFake) {
            char.wealthTier = Math.max(1, char.wealthTier - 1);
            char.wealthSub = '核验后实为普通按揭';
            this.changeReputation({ reliable: 3, conscience: 2 }, `提前识破并修正了${char.name}的虚报家底`);
            msg = `经过细致核实，发现${char.name}此前把家底夸大了一档！已及时修正档案（${char.wealthSub}），避免了一场日后爆雷！`;
          } else {
            msg = `仔细核验了${char.name}的单位与家境：实打实的「${char.wealthSub}」，资料完全靠谱！`;
          }
        } else {
          msg = `一盏热茶下肚，${char.name}聊起了家里实情：属于「${char.wealthSub}」，对红娘的信任也加深了。`;
        }
      } else if (topic === 'personality') {
        char.knownMainTrait = true;
        char.knownSubTraits = true;
        char.patience = clamp(char.patience + 8, 0, 100);
        const tObj = window.GAME_CONFIG.MAIN_TRAITS[char.mainTrait] || window.GAME_CONFIG.MAIN_TRAITS.honest;
        msg = `聊起处事脾性，你摸准了${char.name}主性格偏「${tObj.name}」，还带着「${char.subTraits.join(' · ')}」的小特点。`;
      } else if (topic === 'heart') {
        if (char.needsParentConfirm) {
          char.needsParentConfirm = false;
          char.willingness = clamp(char.willingness + 28, 55, 95);
          char.trust = clamp(char.trust + 14, 0, 100);
          msg = `把${char.name}本人单独请到茶桌前推心置腹聊开后，TA终于不再抵触父母代报，点头愿意认真见见合适的人！（意愿大幅提升至 ${char.willingness}）`;
        } else {
          char.unlockedHidden = true;
          char.knownMainTrait = true;
          char.trust = clamp(char.trust + 12, 0, 100);
          this.state.skills.insight = clamp(this.state.skills.insight + 1, 1, 100);
          const hObj = window.GAME_CONFIG.HIDDEN_TRAITS.find(h => h.id === char.hiddenTrait) || window.GAME_CONFIG.HIDDEN_TRAITS[0];
          if (char.hiddenTrait === 'passive_marry') {
            char.willingness = clamp(char.willingness + 22, 58, 90);
          }
          msg = `茶香袅袅间，${char.name}终于卸下防备吐露了没对外人说的心事：【${hObj.name}】${hObj.desc}！（红娘眼力+1）`;
          this.addHandbook('看穿心事', `读懂了${char.name}藏在心底的「${hObj.name}」。`);
        }
      }

      this.saveGame();
      this.emit('member_updated', char);
      if (!batch && !char.hiddenIdentity && (char.chatCount || 0) >= 2) {
        this.tryTriggerHiddenIdentity(char.id, false);
      }
      return { ok: true, msg, char };
    }

    // 帮扶罕见职业会员转行重启新生活（无业游民 / 失足妇女）
    careerResetMember(charId) {
      const char = this.state.members.find(m => m.id === charId);
      if (!char) return { ok: false, msg: '未找到该会员档案' };
      if (!char.isRareOccupation || char.careerResetDone) {
        return { ok: false, msg: '该会员目前无需安排转行帮扶' };
      }
      const cfg = window.GAME_CONFIG;
      const rareObj = (cfg.RARE_OCCUPATIONS || []).find(r => r.name === char.job || (!r.controversial&&r.name === char.rareOccName));
      const cost = rareObj ? rareObj.resetCost : 180;
      if (this.state.money < cost) {
        return { ok: false, msg: `帮扶转行置办经费不足 ¥${cost}` };
      }
      this.state.money -= cost;
      this.state.stats.totalExpense += cost;
      const oldJob = char.job;
      const newJob = pick((rareObj && rareObj.resetJobPool) || ['快递员', '烘焙师', '药店店员', '社区网格员']);
      this.recordOccupationHistory(char, oldJob, newJob, '帮扶转行');
      char.job = newJob;
      char.careerResetDone = true;
      char.wealthSub = '已转行稳定就业';
      char.willingness = clamp(char.willingness + 20, 60, 95);
      char.trust = clamp(char.trust + 25, 65, 100);
      char.patience = clamp(char.patience + 12, 60, 100);
      char.unlockedHidden = true;
      if (char.lifeAttrs) char.lifeAttrs.savings = '略有存款';
      this.changeReputation({ conscience: 5, reliable: 3 }, `帮${char.name}牵线转行成为${newJob}`);
      this.addHandbook('帮扶重启', rareObj?.controversial?`按${char.name}的意愿从「${oldJob}」转做「${newJob}」，保留职业履历。`:
        `替曾经的「${oldJob}」${char.name}联系了份正当工作（${newJob}），TA红着眼眶说总算能抬头重新开始了！`);
      this.unlockAchievement('new_leaf', '帮人重启新生活', '为身处困境的罕见职业会员牵线转行，开启安稳新篇');
      this.checkCommissions('career_reset', { char });
      this.saveGame();
      this.emit('member_updated', char);
      return { ok: true, char, oldJob, newJob, cost, msg: `已帮${char.name}从「${oldJob}」顺利转行到「${newJob}」（-¥${cost}），良心口碑+5，TA对你的信任大幅提升！` };
    }

    // ====================== 急单委托、智能推荐、糖水安抚与存档导入导出 ======================
    refreshCommissions() {
      const s = this.state;
      const pool = window.GAME_CONFIG.COMMISSION_TEMPLATES || [];
      if (!pool.length) return;
      s.commissions = s.commissions || [];
      const activeIds = new Set(s.commissions.map(c => c.id));
      const candidates = pool.filter(t => !activeIds.has(t.id));
      while (s.commissions.length < 2 && candidates.length > 0) {
        const idx = Math.floor(Math.random() * candidates.length);
        const tpl = candidates.splice(idx, 1)[0];
        s.commissions.push({
          id: tpl.id,
          title: tpl.title,
          desc: tpl.desc,
          rewardMoney: tpl.rewardMoney,
          rewardRep: tpl.rewardRep,
          daysLeft: tpl.daysLimit,
          rule: tpl.rule
        });
      }
    }

    checkCommissions(eventType, ctx = {}) {
      const s = this.state;
      if (!s.commissions || !s.commissions.length) return;
      for (let i = s.commissions.length - 1; i >= 0; i--) {
        const cm = s.commissions[i];
        let matched = false;
        if (eventType === 'career_reset' && cm.rule === 'career_reset') {
          matched = true;
        } else if (eventType === 'marriage' && ctx.male && ctx.female) {
          const { male, female, isForced } = ctx;
          if (cm.rule === 'same_district' && male.district && male.district === female.district) matched = true;
          else if (cm.rule === 'med_or_edu' && ((male.job || '').match(/医|护|药|师|教|图书/) && (female.job || '').match(/医|护|药|师|教|图书/))) matched = true;
          else if (cm.rule === 'senior_50' && male.age >= 50 && female.age >= 50) matched = true;
          else if (cm.rule === 'normal_marriage' && !isForced) matched = true;
        }
        if (matched) {
          s.commissions.splice(i, 1);
          s.completedCommissions = (s.completedCommissions || 0) + 1;
          const finalReward = this.hasStaff('promoter_wang') ? Math.round(cm.rewardMoney * 1.15) : cm.rewardMoney;
          s.money += finalReward;
          s.stats.totalIncome += finalReward;
          this.changeReputation(cm.rewardRep, `急单达成「${cm.title}」赏金 +¥${finalReward}`);
          this.addHandbook('急单告捷', `圆满完成委托「${cm.title}」，收获额外赏金 ¥${finalReward}${this.hasStaff('promoter_wang') ? '（含王大鹏口碑推广+15%）' : ''}！`);
          if (s.completedCommissions >= 2) {
            this.unlockAchievement('commission_pro', '金牌急单王', '累计圆满完成 2 笔县城急单委托');
          }
        }
      }
    }

    // Build once per scan. Never persist indexes across mutations or slot changes.
    friendIndex() {
      const links = new Map();
      function link(a,b) {
        if (!a || !b || a === b) return;
        if (!links.has(a)) links.set(a,new Set());
        if (!links.has(b)) links.set(b,new Set());
        links.get(a).add(b);
        links.get(b).add(a);
      }
      for (const row of this.state.friends || []) link(row?.male?.id,row?.female?.id);
      for (const row of this.state.platonicFriends || []) {
        if (Array.isArray(row?.ids) && row.ids.length === 2) link(...row.ids);
      }
      return links;
    }

    suggestBestMatch() {
      const scan = this.scanBestMatch();
      let step;
      do { step = scan.next(); } while (!step.done);
      return step.value;
    }

    *scanBestMatch(background=false,{noExOnly=false}={}) {
      const batch=[];
      const blocked = this.matchboardUnderageFriendIds(), friends = this.friendIndex();
      const eligible = this.state.members.filter(m => m.status === 'single' &&
        this.matchRecommendationEligible(m,noExOnly) && !blocked.has(m.id));
      const orientation = window.RelationshipOrientation;
      const males = eligible.filter(p => p.gender === 'M' && orientation.acceptsGender(p,'F'));
      const females = eligible.filter(p => p.gender === 'F');
      const same = eligible.filter(p => orientation.sameAllowed(p));
      const total = males.length * females.length + same.length * (same.length - 1) / 2;
      let checked = 0, candidates = 0, best = null, bestScore = -Infinity;
      const score = (a,b) => {
        if (friends.get(a.id)?.has(b.id)) return;
        candidates++;
        const ev = this.evaluatePairPeople(a,b,{preview:true});
        if (!ev || ev.restrictedPair || ev.preferenceReason) return;
        if(background){ batch.push(ev); return; }
        const low = Math.min(ev.maleView.total, ev.femaleView.total);
        const avg = (ev.maleView.total + ev.femaleView.total) / 2;
        const combined = avg * 0.55 + low * 0.45;
        if (combined > bestScore) {
          bestScore = combined;
          best = ev;
        }
      };
      function* progress(){
        const scores=batch.map(ev=>[ev.maleView.total,ev.femaleView.total]);
        const ranked=yield {checked,total,scores};
        if(scores.length){
          const {score,index}=ranked||window.R4Worker.bestPreference(scores);
          if(index>=0 && score>bestScore){ bestScore=score; best=batch[index]; }
        }
        batch.length=0;
      }
      for (const m of males) for (const f of females) {
        if (orientation.mutual(m,f)) score(m,f);
        if (++checked % 128 === 0) yield* progress();
      }
      for (let i = 0; i < same.length; i++) {
        for (let j = i+1; j < same.length; j++) {
          if (same[i].gender === same[j].gender) score(same[i],same[j]);
          if (++checked % 128 === 0) yield* progress();
        }
      }
      if(batch.length)yield* progress();
      if (!candidates) return {ok:false,msg:'需至少两位可配对的单身会员才能智能推荐'};
      if (!best) return { ok: false, msg: '暂未找到可匹配搭档' };
      best.bond = this.getOrInitBond(best.male.id,best.female.id);
      this.state.selectedMaleId = best.male.id;
      this.state.selectedFemaleId = best.female.id;
      const saved = this.saveGame();
      return {
        ok: true,
        saved,
        pair: best,
        combined: Math.round(bestScore),
        msg: `已推荐当前最登对搭档：${best.male.name}（${best.maleView.total}分）× ${best.female.name}（${best.femaleView.total}分）`
      };
    }

    restoreLegacyFriendApplications129() {
      if(this.state.legacyFriendApplications129)return;
      // Older releases physically moved registered singles into the friend ledger.
      const s=this.state,roster=window.FamilyLife.roster(this);
      const members=new Set((s.members||[]).map(p=>p?.id)),held=new Set();
      const starters=new Set((window.GAME_CONFIG.HANDCRAFTED_CHARACTERS||[]).filter(p=>p.starter).map(p=>p.id));
      for(const pair of [...(s.dating||[]),...(s.marriages||[])])
        for(const p of [pair?.male,pair?.female,...(pair?.outsideRelations||[]).map(r=>r?.person)])if(p?.id)held.add(p.id);
      for(const fr of s.friends||[])if(!fr?.independentFriend129){
        for(const p of [fr?.male,fr?.female]){
          const registered=p?.greeted===true&&(Number.isFinite(p.paidRegFee)||starters.has(p.id));
          if(!registered||!p?.id||members.has(p.id)||held.has(p.id)||!roster.has(p.id)||p.status!=='friend'||
             p.dead||p.deceased||p.arrested||!Number.isFinite(p.age)||p.age<16)continue;
          s.members.push({...JSON.parse(JSON.stringify(p)),status:'single'});members.add(p.id);
        }
      }
      s.legacyFriendApplications129=true;
    }

    matchboardUnderageFriendIds() {
      const roster=window.FamilyLife.roster(this),result=new Set();
      const pairs=[...(this.state.friends||[]).map(r=>[r?.male?.id,r?.female?.id]),
        ...(this.state.platonicFriends||[]).map(r=>r?.ids)];
      for(const ids of pairs){
        if(!Array.isArray(ids)||ids.length!==2||!ids[0]||!ids[1]||ids[0]===ids[1])continue;
        const people=ids.map(id=>roster.get(id)?.[0]);
        if(people.every(Boolean)&&people.some(p=>Number.isFinite(p.age)&&p.age<18)){
          for(const p of people)if(Number.isFinite(p.age)&&p.age<18)result.add(p.id);
        }
      }
      return result;
    }

    matchboardFriendRestriction(a,b,blocked=this.matchboardUnderageFriendIds()) {
      if(blocked.has(a)||blocked.has(b))return '未成年人暂不进入红娘相亲名单。';
      if(this.isFriendPair(a,b))return '双方已是朋友，请从朋友台账推进，不再安排相亲。';
      return '';
    }

    matchRecommendationEligible(person,noExOnly=false) {
      return person?.status==='single'&&Number.isFinite(person.age)&&person.age>=18&&
        !person.needsParentConfirm&&!person.dead&&!person.deceased&&!person.arrested&&
        !(noExOnly&&Array.isArray(person.exes)&&person.exes.length);
    }

    getMatchboardPools(allowFreePair = false, pinnedId = null, syncSelection = true) {
      const s = this.state, orientation=window.RelationshipOrientation, blocked=this.matchboardUnderageFriendIds();
      const singles = (s.members || [])
        .filter(m => m.status === 'single'&&Number.isFinite(m.age)&&m.age>=16&&!blocked.has(m.id))
        .slice()
        .sort((a, b) => (b.starred ? 1 : 0) - (a.starred ? 1 : 0));

      const leftPool = allowFreePair
        ? singles
        : singles.filter(m => m.gender === 'M' || orientation.sameAllowed(m) ||
          m.id===pinnedId&&m.id===s.selectedMaleId);
      const sideA=leftPool.find(m=>m.id===s.selectedMaleId)||leftPool[0]||null;
      const autoSameSex=Boolean(!allowFreePair&&sideA&&orientation.of(sideA)==='same_sex');
      const friends=this.friendIndex();
      const allows=(left,other)=>left&&other&&left.id!==other.id&&!blocked.has(left.id)&&
        !friends.get(left.id)?.has(other.id)&&(allowFreePair||orientation.mutual(left,other));
      const rightCandidatesFor=left=>left?singles.filter(other=>allows(left,other)):[];
      const rightPool=rightCandidatesFor(sideA);
      if(syncSelection){
        s.selectedMaleId=sideA?.id??null;
        if(!rightPool.some(p=>p.id===s.selectedFemaleId))s.selectedFemaleId=rightPool[0]?.id??null;
      }
      return {singles,leftPool,rightPool,sideA,autoSameSex,rightCandidatesFor,allows};
    }

    recommendDateSpot(maleId, femaleId) {
      const cfg = window.GAME_CONFIG;
      const spots = cfg.DATE_SPOTS || [];
      if (!spots.length) return null;
      const male = (this.state.members || []).find(m => m.id === maleId);
      const female = (this.state.members || []).find(m => m.id === femaleId);
      if (!male || !female) return { spot: spots[0], spotId: spots[0].id, reason: '默认推荐' };

      const minAge = Math.min(male.age || 25, female.age || 25);
      const maxAge = Math.max(male.age || 25, female.age || 25);
      const avgWealth = ((male.wealthTier || 2) + (female.wealthTier || 2)) / 2;
      const curW = this.getCurrentWeather ? this.getCurrentWeather() : { id: 'sunny', name: '晴朗微风' };
      const indoorIds = new Set(['teahouse_date', 'cafe_corner', 'cinema_date', 'bookstore_date', 'milktea_date', 'banquet_room', 'pottery_studio']);
      const outdoorIds = new Set(['park_walk', 'night_market', 'ancient_bookfair', 'riverside_cycling', 'street_stalls', 'hilltop_lookout', 'charity_bazaar']);
      const adultOnlyIds = new Set(['nightclub', 'ktv', 'night_market', 'street_stalls']);

      let best = null;
      let bestScore = -9999;
      let bestReason = '综合契合度最高';

      for (const sp of spots) {
        if (minAge < 18 && (sp.adultOnly || adultOnlyIds.has(sp.id))) continue;
        let score = (sp.baseBonus || 0) * 1.4;
        const reasons = [];

        const actualCost = (sp.id === 'milktea_date' && (this.state.alliances || []).includes('ally_milktea')) ? 0 : sp.cost;
        if (actualCost > (this.state.money || 0) + 50) {
          score -= 40;
        } else if (actualCost === 0) {
          score += 2;
        }

        let traitHits = 0;
        if (Array.isArray(sp.prefTraits)) {
          if (sp.prefTraits.includes(male.mainTrait)) traitHits += 1;
          if (sp.prefTraits.includes(female.mainTrait)) traitHits += 1;
        }
        if (traitHits === 2) { score += 13; reasons.push('双人性格高度契合'); }
        else if (traitHits === 1) { score += 6; reasons.push('贴合一方性格偏好'); }

        if (minAge < 18) {
          if (['bookstore_date', 'milktea_date', 'park_walk', 'ancient_bookfair', 'riverside_cycling', 'pottery_studio', 'charity_bazaar'].includes(sp.id)) {
            score += 9;
            reasons.push('青春清新安全');
          }
          if (sp.id === 'banquet_room') score -= 12;
        } else if (maxAge >= 45) {
          if (sp.id === 'teahouse_date' || sp.id === 'park_walk') {
            score += 7;
            reasons.push('长辈雅致舒心');
          }
        } else if (maxAge <= 28) {
          if (['milktea_date', 'cinema_date', 'cafe_corner', 'bookstore_date', 'pottery_studio', 'hilltop_lookout', 'riverside_cycling'].includes(sp.id)) {
            score += 4;
            reasons.push('适合年轻破冰');
          }
        }

        if (avgWealth >= 3 && (sp.id === 'banquet_room' || sp.id === 'cafe_corner')) {
          score += 5;
          reasons.push('契合体面预算');
        } else if (avgWealth <= 1.5 && actualCost <= 55) {
          score += 4;
          reasons.push('实惠无负担');
        }

        if (['rainy', 'snowy', 'hot'].includes(curW.id)) {
          if (indoorIds.has(sp.id)) { score += 4; reasons.push(`适宜${curW.name}`); }
          if (outdoorIds.has(sp.id)) score -= 5;
        } else if (['sunny', 'breezy'].includes(curW.id) && outdoorIds.has(sp.id)) {
          score += 3;
          reasons.push(`契合${curW.name}`);
        }

        if (sp.id === 'milktea_date' && (this.state.alliances || []).includes('ally_milktea')) {
          score += 4;
          reasons.push('联盟免场地费');
        }
        if (sp.id === 'cafe_corner' && (this.state.alliances || []).includes('ally_cafe')) {
          score += 4;
          reasons.push('联盟约会加成');
        }

        if (score > bestScore) {
          bestScore = score;
          best = sp;
          bestReason = reasons.slice(0, 2).join(' · ') || '综合契合度最高';
        }
      }

      if (!best) best = spots[0];
      return { spot: best, spotId: best.id, reason: bestReason, score: Math.round(bestScore) };
    }

    getOccupationEventsForPeople(people) {
      const list = (window.GAME_CONFIG.OCCUPATION_EVENTS || []);
      const jobs = (Array.isArray(people) ? people : []).map(p => (p && p.job) ? String(p.job) : '').filter(Boolean);
      if (!jobs.length || !list.length) return [];
      return list.filter(ev => Array.isArray(ev.matchJobs) && ev.matchJobs.some(mj => jobs.some(j => j === mj || j.includes(mj))));
    }

    rollDateRandomEvent(pair, spot, force = false) {
      if (!pair || !spot) return null;
      if (!force && Math.random() >= 0.60) return null;
      const male = pair.male;
      const female = pair.female;
      const minAge = Math.min(male.age || 25, female.age || 25);
      const curW = this.getCurrentWeather ? this.getCurrentWeather() : { id: 'sunny' };

      const pool = [];
      // 0. 职业专属约会事件（匹配双方职业时优先加入）
      const occMatches = this.getOccupationEventsForPeople([male, female]);
      occMatches.forEach((o) => {
        if (o && o.dateEvent) {
          pool.push(Object.assign({}, o.dateEvent, { isOccupationEvent: true }));
        }
      });

      // 0.5 新增 6 大场景专属事件
      if (spot.id === 'ancient_bookfair') {
        pool.push({
          id: 'de_ancient_bookfair', artMood: 'warm_anniversary', title: '古镇书市 · 同时伸手挑中同一本绝版画册',
          desc: '旧书摊前两人竟同时拿起同一本老版散文集，相视一笑把书买下约定轮流看完写批注！',
          bonusA: 6, willDelta: 5, patDelta: 4, cashDelta: 0
        });
      } else if (spot.id === 'riverside_cycling') {
        pool.push({
          id: 'de_riverside_cycling', artMood: 'warm_anniversary', title: '滨江骑行 · 逆风挡风并肩冲刺',
          desc: '江风渐起，一方主动骑在前面破风、还不忘递过冰镇矿泉水，运动后的爽朗笑容好感度拉满！',
          bonusA: 5, willDelta: 5, patDelta: 4, cashDelta: 0
        });
      } else if (spot.id === 'pottery_studio') {
        pool.push({
          id: 'de_pottery_studio', artMood: 'warm_anniversary', title: '手作陶艺 · 拉坯歪成抽象杯笑作一团',
          desc: '转盘一加速陶泥飞溅到鼻尖，两人互相帮擦陶泥笑得直不起腰，约好烧好后拿回来当情侣杯！',
          bonusA: 7, willDelta: 6, patDelta: 4, cashDelta: 0
        });
      } else if (spot.id === 'street_stalls' && minAge >= 18) {
        pool.push({
          id: 'de_street_stalls', artMood: 'warm_anniversary', title: '市井大排档 · 剥好一碗小龙虾推到对面',
          desc: '烟火气里卸下拘谨，一方默默剥满一碟小龙虾推到对方面前，细心举动直接把气氛推向高潮！',
          bonusA: 6, willDelta: 5, patDelta: 3, cashDelta: 0
        });
      } else if (spot.id === 'hilltop_lookout') {
        pool.push({
          id: 'de_hilltop_lookout', artMood: 'warm_anniversary', title: '山顶日落 · 万家灯火亮起时的心动瞬间',
          desc: '橘色晚霞慢慢沉进江面，山顶微风吹动发梢，两人并肩聊起对未来的向往，默契悄悄生根！',
          bonusA: 7, willDelta: 6, patDelta: 4, cashDelta: 0
        });
      } else if (spot.id === 'charity_bazaar') {
        pool.push({
          id: 'de_charity_bazaar', artMood: 'warm_anniversary', title: '公益集市 · 一起认捐手工义卖小玩偶',
          desc: '两人合买了一对社区手工作坊义卖布偶，善良踏实的同频价值观让彼此眼里都多了光！',
          bonusA: 6, willDelta: 5, patDelta: 4, cashDelta: 0
        });
      }
      // 1. 咖啡馆/茶社/冰室事件
      if (['cafe_corner', 'teahouse_date', 'milktea_date'].includes(spot.id)) {
        if (curW.id === 'rainy' || force) {
          pool.push({
            id: 'de_rain_umbrella', artMood: 'warm_anniversary', title: '突发小雨 · 屋檐共撑一把伞',
            desc: '刚走出茶座就飘起细雨，两人合撑一把伞顺路送对方去公交站，肩头轻碰气氛瞬间升温！',
            bonusA: 5, willDelta: 4, patDelta: 3, cashDelta: 0
          });
        }
        pool.push({
          id: 'de_tea_spill', artMood: 'affair_twist', title: '小插曲 · 店员端茶差点打翻',
          desc: '店员端茶时脚下一滑，一方下意识伸手护住对方衣袖，化解小惊慌后两人相视一笑。',
          bonusA: 4, willDelta: 3, patDelta: 2, cashDelta: 20, cashNote: '店家致歉免单补贴 +¥20'
        });
        pool.push({
          id: 'de_nosy_auntie', artMood: 'affair_crisis', title: '偶遇熟人 · 巷口爱打听的远房亲戚',
          desc: '邻桌正好坐着爱打听的熟人，好在两人默契打圆场化解尴尬，事后反倒多了共同吐槽的话题。',
          bonusA: 2, willDelta: 2, patDelta: -2, cashDelta: 0
        });
      }

      // 2. 影城/公园/旧书店事件
      if (['cinema_date', 'park_walk', 'bookstore_date'].includes(spot.id)) {
        pool.push({
          id: 'de_stray_cat', artMood: 'warm_anniversary', title: '偶遇暖心 · 一起投喂橘猫',
          desc: '转角遇到一只蹭裤脚的小橘猫，两人蹲在一起分火腿肠喂猫，温柔一面展露无遗！',
          bonusA: 5, willDelta: 5, patDelta: 4, cashDelta: 0
        });
        pool.push({
          id: 'de_ticket_improv', artMood: 'affair_twist', title: '临时改道 · 热门场次售罄后的散步',
          desc: '原本想看的场次刚好售罄，两人临时改去旁边买糖炒栗子边走边聊，反倒比干坐着更自在！',
          bonusA: 4, willDelta: 3, patDelta: 2, cashDelta: 30, cashNote: '退回余票费用 +¥30'
        });
      }

      // 3. 夜市/包厢饭局（18+ 专属微醺/热闹互动）
      if (['night_market', 'banquet_room'].includes(spot.id) && minAge >= 18) {
        pool.push({
          id: 'de_night_song', artMood: 'warm_anniversary', title: '夜市驻唱 · 恰巧点中同一首老歌',
          desc: '驻唱吉他手刚好唱起两人都爱听的怀旧老歌，晚风里跟着轻哼几句，距离一下拉近了！',
          bonusA: 6, willDelta: 5, patDelta: 3, cashDelta: 0
        });
        pool.push({
          id: 'de_loud_table', artMood: 'affair_crisis', title: '邻桌喧闹 · 考验临场风度',
          desc: '隔壁桌划拳声震天响，一方体贴提议换到安静角落，稳重风度赢得了对方暗自加分。',
          bonusA: 3, willDelta: 3, patDelta: 0, cashDelta: 0
        });
      }

      // 4. 隐藏心事线索意外流露
      const unrevSpouse = [male, female].find(p => p && p.hiddenTrait && p.hiddenTrait !== 'none' && !p.unlockedHidden);
      if (unrevSpouse) {
        const hObj = (window.GAME_CONFIG.HIDDEN_TRAITS || []).find(h => h.id === unrevSpouse.hiddenTrait);
        pool.push({
          id: 'de_secret_clue', artMood: 'hidden_identity', title: `真情流露 · 意外听见${unrevSpouse.name}的心事`,
          desc: `聊到投机处，${unrevSpouse.name}卸下防备吐露了藏在心底的「${hObj ? hObj.name : '真实顾虑'}」，坦诚换来了难得的信任！`,
          bonusA: 4, willDelta: 4, patDelta: 3, cashDelta: 0, revealTargetId: unrevSpouse.id
        });
      }

      if (!pool.length) {
        pool.push({
          id: 'de_common_hobby', artMood: 'warm_anniversary', title: '意外同频 · 聊起共同爱好停不下来',
          desc: '两人聊着聊着发现连喜欢的早餐口味和小众老电影都一样，气氛热络得忘了看表！',
          bonusA: 4, willDelta: 4, patDelta: 3, cashDelta: 0
        });
      }

      const ev = pick(pool);
      pair.bond.bonusA = clamp((pair.bond.bonusA || 0) + (ev.bonusA || 0), -20, 36);
      male.willingness = clamp((male.willingness || 50) + (ev.willDelta || 0), 0, 100);
      female.willingness = clamp((female.willingness || 50) + (ev.willDelta || 0), 0, 100);
      if (ev.patDelta) {
        male.patience = clamp((male.patience || 50) + ev.patDelta, 0, 100);
        female.patience = clamp((female.patience || 50) + ev.patDelta, 0, 100);
      }
      if (ev.cashDelta) {
        this.state.money += ev.cashDelta;
        if (ev.cashDelta > 0) this.state.stats.totalIncome += ev.cashDelta;
      }
      if (ev.revealTargetId) {
        const t = [male, female].find(p => p.id === ev.revealTargetId);
        if (t) t.unlockedHidden = true;
      }
      const effects = [];
      if (ev.bonusA) effects.push(`好感修正 ${ev.bonusA > 0 ? '+' : ''}${ev.bonusA}`);
      if (ev.willDelta) effects.push(`双方意愿 +${ev.willDelta}`);
      if (ev.cashNote) effects.push(ev.cashNote);
      if (ev.revealTargetId) effects.push('解锁隐藏心事');
      const effectText = effects.join(' · ');

      this.addEventLog('约会插曲', `${male.name} & ${female.name} 在${spot.name}触发「${ev.title}」（${effectText}）`, 'general');
      return { ...ev, effectText };
    }

    cheerMember(charId) {
      const char = this.state.members.find(m => m.id === charId);
      if (!char) return { ok: false, msg: '未找到该会员档案' };
      const cost = this.hasDecor('tea_set') ? 12 : 25;
      if (this.state.money < cost) return { ok: false, msg: `零钱不足 ¥${cost}，买不起桂花糖水` };
      this.state.money -= cost;
      this.state.stats.totalExpense += cost;
      const pGain = this.hasDecor('brass_clock') ? 24 : 18;
      char.patience = clamp(char.patience + pGain, 0, 100);
      char.willingness = clamp(char.willingness + 8, 0, 100);
      char.trust = clamp(char.trust + 6, 0, 100);
      this.unlockAchievement('peacemaker', '一碗糖水暖人心', '用县城桂花糖水耐心安抚会员情绪，留住了好缘分');
      this.saveGame();
      this.emit('member_updated', char);
      return { ok: true, char, msg: `请${char.name}喝了碗热桂花糖水（-¥${cost}），TA的心情舒展了不少（耐心+18，意愿+8，信任+6）！` };
    }

    getDefaultSandboxSpawn() {
      return {
        enabled: false, minAge: 16, maxAge: 70, femalePct: 80,
        preferredJob: '', rareJobMult: 1, preferPregnant: false, preferCharm: false, preferSameSex: false
      };
    }

    getAllJobOptions() {
      const cfg = window.GAME_CONFIG;
      const set = new Set([
        ...(cfg.JOBS_YOUTH || []),
        ...(cfg.JOBS_SENIOR || []),
        ...Object.values(cfg.JOBS_BY_SCENE || {}).flat(),
        ...(cfg.RARE_OCCUPATIONS || []).map(r => r.name)
      ]);
      return [...set];
    }

    updateSandboxSpawn(patch = {}) {
      const cur = Object.assign(this.getDefaultSandboxSpawn(), this.state.sandboxSpawn || {}, patch);
      cur.enabled = Boolean(cur.enabled);
      let lo = clamp(parseInt(cur.minAge, 10) || 16, 16, 70);
      let hi = clamp(parseInt(cur.maxAge, 10) || 70, 16, 70);
      if (lo > hi) { const t = lo; lo = hi; hi = t; }
      cur.minAge = lo;
      cur.maxAge = hi;
      cur.femalePct = clamp(Number.isFinite(Number(cur.femalePct)) ? Number(cur.femalePct) : 80, 0, 100);
      cur.preferredJob = String(cur.preferredJob || '').trim();
      cur.rareJobMult = Number(cur.rareJobMult) || 1;
      cur.preferPregnant = Boolean(cur.preferPregnant);
      cur.preferCharm = Boolean(cur.preferCharm);
      cur.preferSameSex = Boolean(cur.preferSameSex);
      this.state.sandboxSpawn = cur;
      this.saveGame();
      return cur;
    }

    resetSandboxSpawn() {
      this.state.sandboxSpawn = this.getDefaultSandboxSpawn();
      this.saveGame();
      return this.state.sandboxSpawn;
    }

    saveSandboxChanges(result) {
      if (this.saveGame()) return result;
      return { ok: false, msg: '改动仅在当前页面生效，未写入测试档。请先导出进度，避免重复操作。' };
    }

    sandboxAddCash(amount = 2000) {
      this.state.money += amount;
      return this.saveSandboxChanges({ ok: true, money: this.state.money, msg: `已注入沙盒资金 +¥${amount.toLocaleString()}` });
    }

    sandboxFillReputation() {
      const r = this.state.reputation;
      r.reliable = 100; r.conscience = 100; r.success = 100; r.discreet = 100; r.prestige = 100;
      return this.saveSandboxChanges({ ok: true, msg: '已将五维口碑全部补满至 100！' });
    }

    sandboxUnlockAllDecor() {
      const all = (window.GAME_CONFIG.SHOP_DECOR_UPGRADES || []).map(d => d.id);
      this.state.decorUpgrades = all;
      return this.saveSandboxChanges({ ok: true, count: all.length, msg: `已解锁全部 ${all.length} 项门面装饰！` });
    }

    sandboxHireAllStaff() {
      const all = (window.GAME_CONFIG.STAFF_ROLES || []).map(r => r.id);
      this.state.staff = all;
      if (all.length >= 4) {
        this.unlockAchievement('dream_team', '红线梦之队', '同时聘用 4 位及以上专业助手协同经营红线事务所');
      }
      return this.saveSandboxChanges({ ok: true, count: all.length, msg: `已雇齐全部 ${all.length} 位助手！` });
    }

    sandboxStockAllProps(qty = 3) {
      this.state.propInventory = this.state.propInventory || {};
      const props = window.GAME_CONFIG.SHOP_PROPS || [];
      props.forEach((p) => {
        this.state.propInventory[p.id] = Math.max(qty, this.state.propInventory[p.id] || 0);
      });
      return this.saveSandboxChanges({ ok: true, count: props.length, msg: `已补齐全部 ${props.length} 款道具（每款至少 ${qty} 个）！` });
    }

    sandboxSpawnBatch(count = 5, opts = {}) {
      const gender = opts?.gender === 'F' || opts?.gender === 'M' ? opts.gender : '';
      const country = String(opts?.country || '').trim();
      const subject = String(opts?.subject || '').trim();
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push(this.spawnOneSandboxMember({ gender, country, subject }));
      }
      const tags = [country, subject, gender === 'F' ? '女性' : gender === 'M' ? '男性' : ''].filter(Boolean).join('·');
      return this.saveSandboxChanges({ ok: true, count: list.length, members: list, msg: `已按沙盒规则批量生成 ${list.length} 位${tags ? tags + ' ' : ''}会员！` });
    }

    sandboxMaxAllMembers() {
      const members = this.state.members || [];
      members.forEach((m) => {
        m.patience = 100;
        m.trust = 100;
        m.willingness = 100;
      });
      return this.saveSandboxChanges({ ok: true, count: members.length, msg: `已将 ${members.length} 位在册会员的耐心/信任/意愿全部补满至 100！` });
    }

    sandboxFreeRevealAll() {
      const members = this.state.members || [];
      let count = 0;
      members.forEach((m) => {
        if (!m.knownMainTrait || !m.knownWealthSub || !m.unlockedHidden || m.needsVerify) count++;
        m.knownMainTrait = true;
        m.knownWealthSub = true;
        m.unlockedHidden = true;
        m.needsVerify = false;
      });
      return this.saveSandboxChanges({ ok: true, count, msg: `沙盒免费全员摸底完成（共解锁 ${count} 位未摸底会员）！` });
    }

    sandboxInstantMarry() {
      const singles = (this.state.members || []).filter(m => m.status === 'single');
      let male = singles.find(m => m.gender === 'M');
      let female = singles.find(m => m.gender === 'F');
      if (!male) {
        male = this.generateRandomCharacter(null, { gender: 'M', forceRandom: true });
        male.gender = 'M';
        male.status = 'single';
        this.state.members.push(male);
      }
      if (!female) {
        female = this.generateRandomCharacter(null, { gender: 'F', forceRandom: true });
        female.gender = 'F';
        female.status = 'single';
        this.state.members.push(female);
      }
      const crossPreference=this.crossMarriagePreferenceReason(male,female);
      if(crossPreference)return {ok:false,msg:crossPreference};
      if(window.FamilyLife.related(this,male.id,female.id))return {ok:false,msg:'这组不能安排交往或婚配。'};
      const marriage = {
        id: 'm_sb_' + (this.uid++),
        male,
        female,
        forced: false,
        warmCount: 0,
        warmedSuccess: false,
        satisfaction: 76,
        compatibility: this.computeInitialCompatibility(male, female, null, false),
        lastDelta: 0,
        traitHarmony: 14,
        feeCollected: 500,
        monthsMarried: 2,
        marriedDate: this.getDateString(),
        children: [],
        unrevealedSecrets: [male, female]
          .filter(p => p && p.hiddenTrait && p.hiddenTrait !== 'none' && !p.unlockedHidden)
          .map(p => ({ memberId: p.id, name: p.name, traitId: p.hiddenTrait, erupted: false }))
      };
      window.HouseholdRelations.attachContinuations(marriage);
      this.state.marriages.unshift(marriage);
      window.PrivateCompanion?.closeOnMarriage(this,marriage);
      window.FamilyLife.attachPremaritalChildren(this,marriage);
      window.ChildCustody.attach(this,marriage);
      this.state.members = this.state.members.filter(m => m.id !== male.id && m.id !== female.id);
      this.state.stats.totalDeals = (this.state.stats.totalDeals || 0) + 1;
      this.addEventLog('沙盒撮合', `快速撮合 ${male.name} 与 ${female.name} 结成家庭`, 'general');
      this.applyNewMarriageDistrict(marriage);
      window.M3123Harmony?.start(this,marriage);
      this.saveGame();
      return { ok: true, marriage, msg: `已快速撮合 ${male.name} & ${female.name} 成为已婚家庭！` };
    }

    sandboxCycleWeather() {
      const raw = window.GAME_CONFIG.WEATHER_TYPES || {};
      const keys = Array.isArray(raw) ? raw.map(w => w.id) : Object.keys(raw);
      if (!keys.length) return { ok: false, msg: '暂无天气配置' };
      const curIdx = keys.indexOf(this.state.weather);
      const nextKey = keys[(curIdx + 1) % keys.length];
      const next = Array.isArray(raw) ? raw.find(w => w.id === nextKey) : raw[nextKey];
      this.state.weather = nextKey;
      this.refreshHeadline();
      this.saveGame();
      return { ok: true, weather: next, msg: `已切换天气为：${next.icon} ${next.name}` };
    }

    sandboxTriggerEvent(kind, targetMarriageId = 'random') {
      const s = this.state;
      const allEvs = window.GAME_CONFIG.MARRIAGE_EVENTS || [];
      if (kind === 'identity') {
        const unrev = (s.members || []).filter(m => !m.hiddenIdentity);
        const target = unrev.length ? pick(unrev) : ((s.members || []).length ? pick(s.members) : null);
        if (!target) return { ok: false, msg: '当前没有在册会员，请先生成会员' };
        const pool = window.GAME_CONFIG.HIDDEN_IDENTITY_EVENTS || [];
        if (!pool.length) return { ok: false, msg: '暂无隐藏身份事件' };
        const ev = pick(pool);
        this.emit('identity_reveal', { char: target, event: ev });
        return { ok: true, kind, event: ev, msg: `已触发隐藏身份反转：${target.name} · ${ev.badge}` };
      }

      if (kind === 'intl_culture') {
        const intlPool = allEvs.filter(e => e.requireInternational || e.category === 'intl_culture');
        if (!intlPool.length) return { ok: false, msg: '暂无国际文化/信仰事件配置' };
        const intlMarriages = (s.marriages || []).filter(m => !this.isMarriageArchived(m) && (m.male?.isForeign || m.female?.isForeign || (m.male?.faith && m.female?.faith && m.male.faith !== m.female.faith)));
        if (!intlMarriages.length) {
          return { ok: false, msg: '当前暂无已婚跨国夫妻，请先点上方「一键结成跨国婚姻」后再触发文化冲突事件！' };
        }
        const target = (targetMarriageId && targetMarriageId !== 'random')
          ? (intlMarriages.find(m => m.id === targetMarriageId) || pick(intlMarriages))
          : pick(intlMarriages);
        const getRegionKey = (c) => {
          if (!c || !c.isForeign) return null;
          const nat = String(c.nationality || '');
          const eth = String(c.ethnicityTag || '');
          if (nat === '日本') return 'japan';
          if (nat === '韩国') return 'korea';
          if (eth === '东南亚' || ['马来西亚', '新加坡', '泰国', '越南'].includes(nat)) return 'sea';
          if (eth === '黑人') return 'black';
          return 'white';
        };
        const regions = [getRegionKey(target.male), getRegionKey(target.female)].filter(Boolean);
        const regMatches = intlPool.filter(e => !Array.isArray(e.targetRegions) || e.targetRegions.includes('any') || e.targetRegions.some(r => regions.includes(r)));
        const ev = pick(regMatches.length ? regMatches : intlPool);
        this.emit('marriage_event', { marriage: target, event: ev });
        return { ok: true, kind, marriage: target, event: ev, msg: `🌍 已为跨国夫妻 ${target.male.name} & ${target.female.name} 触发文化/信仰事件：${ev.title}` };
      }
      if (kind === 'wedding_arrest') {
        const polPool = (s.members || []).filter(m => this.isPoliceJob(m.job) && (m.age || 18) >= 18);
        const mobPool = (s.members || []).filter(m => this.isUnderworldJob(m.job) && (m.age || 18) >= 18);
        let police = polPool.length ? pick(polPool) : this.sandboxSpawnRole('police').char;
        let suspect = mobPool.length ? pick(mobPool) : this.sandboxSpawnRole('underworld').char;
        const arrestRes = this.triggerWeddingArrestIfConflict(police, suspect, { source: 'sandbox' });
        return arrestRes ? { ok: true, kind, arrested: true, msg: arrestRes.msg } : { ok: false, msg: '触发婚礼抓捕失败' };
      }
      if (kind === 'story' || kind === 'agency') {
        const allStories = window.GAME_CONFIG.STORY_EVENTS || [];
        const pool = kind === 'agency' ? allStories.filter(e => e.category === 'agency') : allStories;
        if (!pool.length) return { ok: false, msg: '暂无可触发的县城/行业事件' };
        const ev = pick(pool);
        this.emit('story_event', ev);
        return { ok: true, kind, event: ev, msg: `已触发随机事件：${ev.title}` };
      }
      if (kind === 'random_any') {
        const allStories = window.GAME_CONFIG.STORY_EVENTS || [];
        const hasMar = Array.isArray(s.marriages) && s.marriages.length > 0;
        if (!hasMar || (allStories.length > 0 && Math.random() < 0.35)) {
          if (!allStories.length) return { ok: false, msg: '暂无可触发的随机事件' };
          const ev = pick(allStories);
          this.emit('story_event', ev);
          return { ok: true, kind: 'story', event: ev, msg: `已触发随机事件：${ev.title}` };
        }
        const c = (targetMarriageId && targetMarriageId !== 'random')
          ? (s.marriages.find(m => m.id === targetMarriageId) || pick(s.marriages))
          : pick(s.marriages);
        const isIntlC = Boolean(c && (c.male?.isForeign || c.female?.isForeign));
        const pool = allEvs.filter(e => !e.requireUnreformedOldTrade && (!e.requireInternational || isIntlC));
        const ev = pick(pool.length ? pool : allEvs);
        this.emit('marriage_event', { marriage: c, event: ev });
        return { ok: true, kind: 'daily_marriage', marriage: c, event: ev, msg: `已为 ${c.male.name} & ${c.female.name} 触发随机事件：${ev.title}` };
      }

      if (!s.marriages || s.marriages.length === 0) {
        return { ok: false, msg: '请先有一对已婚家庭（或点上方一键撮合）' };
      }
      const explicitCouple = (targetMarriageId && targetMarriageId !== 'random')
        ? s.marriages.find(m => m.id === targetMarriageId)
        : null;
      const couple = explicitCouple || pick(s.marriages);

      if (kind === 'relapse') {
        const relapseEv = allEvs.find(e => e.requireUnreformedOldTrade);
        const eligibleRelapse = (s.marriages || []).filter(m => this.getUnreformedOldTradeSpouse(m));
        const targetCouple = (explicitCouple && this.getUnreformedOldTradeSpouse(explicitCouple))
          ? explicitCouple
          : (eligibleRelapse.length ? pick(eligibleRelapse) : null);
        if (!targetCouple || !relapseEv) {
          return { ok: false, msg: '当前在访已婚家庭中暂无未转正的「失足妇女」（≥18岁），可先生成并撮合成婚再测试' };
        }
        this.emit('marriage_event', { marriage: targetCouple, event: relapseEv });
        return { ok: true, kind, marriage: targetCouple, event: relapseEv, msg: `已为 ${targetCouple.male.name} & ${targetCouple.female.name} 触发婚后旧业复返事件：${relapseEv.title}` };
      }
      if (kind === 'affair') {
        const pool = allEvs.filter(e => e.isAffairCrisis && !e.isTwist && !e.requireUnreformedOldTrade);
        const ev = pick(pool);
        this.emit('marriage_event', { marriage: couple, event: ev });
        return { ok: true, kind, marriage: couple, event: ev, msg: `已为 ${couple.male.name} & ${couple.female.name} 触发情感风波：${ev.title}` };
      }
      if (kind === 'twist') {
        const pool = allEvs.filter(e => e.isTwist);
        const ev = pool.length ? pick(pool) : pick(allEvs);
        this.emit('marriage_event', { marriage: couple, event: ev });
        return { ok: true, kind, marriage: couple, event: ev, msg: `已为 ${couple.male.name} & ${couple.female.name} 触发误会澄清反转：${ev.title}` };
      }
      if (kind === 'birth') {
        const motherOccupied=m=>[m?.male,m?.female].some(p=>p?.gender==='F'&&(p.isUnmarriedPregnant||window.FamilyLife.pregnancyOccupied(this,p.id,p)));
        const agesAllow=m=>{
          const adults=[m?.male,m?.female];
          return adults.some(window.FamilyLife.canStartPregnancy)&&adults.some(window.FamilyLife.canFatherBirth);
        };
        const isBirthEligible = (m) => {
          if (!m || !m.male || !m.female) return false;
          if (motherOccupied(m)||!agesAllow(m)||window.FamilyLife.reservedChildren(this,m)>=4) return false;
          const cnt = Array.isArray(m.children) ? m.children.length : 0;
          return cnt < 4;
        };
        let targetCouple = null;
        if (explicitCouple) {
          if(motherOccupied(explicitCouple))return {ok:false,msg:'已有怀孕计划，请等待预产期。'};
          if (explicitCouple.male && explicitCouple.female && explicitCouple.male.gender === explicitCouple.female.gender) {
            return { ok: false, msg: `${explicitCouple.male.name} & ${explicitCouple.female.name} 为同性伴侣，暂不适用自然生育添丁` };
          }
          if(!agesAllow(explicitCouple))return {ok:false,msg:`游戏内生育年龄条件：${window.FamilyLife.birthAgeLabel}。`};
          if (window.FamilyLife.reservedChildren(this,explicitCouple) >= 4) {
            return { ok: false, msg: `${explicitCouple.male.name} & ${explicitCouple.female.name} 已有 4 个宝宝（已达上限）` };
          }
          targetCouple = explicitCouple;
        } else {
          const eligible = s.marriages.filter(isBirthEligible);
          if (eligible.length === 0) {
            return { ok: false, msg: '当前在访已婚家庭均已满 4 娃或不符合生育条件，暂无可添丁家庭' };
          }
          targetCouple = pick(eligible);
        }
        targetCouple.children = Array.isArray(targetCouple.children) ? targetCouple.children : [];
        const nickPool = ['汤圆', '安安', '乐乐', '团团', '糯米', '康康', '果果', '星辰', '晴晴', '沐沐', '豆包', '暖暖'];
        const used = new Set(targetCouple.children.map(c => c.nickname));
        const avail = nickPool.filter(n => !used.has(n));
        const parents=[targetCouple.male,targetCouple.female].sort((a,b)=>Number(b.gender==='F')-Number(a.gender==='F'));
        const child = {
          id: 'kid_' + (this.uid++),
          householdParentIds:parents.map(p=>p.id),
          householdParentLabels:parents.map(p=>p.name),
          gender: Math.random() < 0.5 ? 'm' : 'f',
          nickname: pick(avail.length ? avail : nickPool),
          birthYear: s.year,
          birthMonth: s.month,
          birthDay: s.dayOfMonth || 1,
          age: 0,
          lastAgedYear: s.year,
          gifted: false
        };
        window.FamilyGrowth.syncHousehold(targetCouple);
        targetCouple.children.push(child);
        window.FamilyGrowth.syncHousehold(targetCouple);
        s.stats.births = (s.stats.births || 0) + 1;
        const nth = targetCouple.children.length;
        const nthLabel = nth === 1 ? '头胎' : (nth === 2 ? '二胎' : (nth === 3 ? '三胎' : '四胎'));
        this.addEventLog('添丁之喜', `${targetCouple.male.name} 与 ${targetCouple.female.name} 喜得${nthLabel}「${child.nickname}」`, 'birth');
        this.saveGame();
        this.emit('birth_celebration', { marriage: targetCouple, child, nthLabel });
        return { ok: true, kind, marriage: targetCouple, marriageId: targetCouple.id, child, msg: `已为 ${targetCouple.male.name} & ${targetCouple.female.name} 添丁「${child.nickname}」（第 ${nth} 胎）！` };
      }
      if (kind === 'secret') {
        couple.unrevealedSecrets = Array.isArray(couple.unrevealedSecrets) ? couple.unrevealedSecrets : [];
        if (this.getPendingMarriageSecrets(couple).length === 0) {
          couple.unrevealedSecrets.push({
            memberId: couple.male.id,
            name: couple.male.name,
            traitId: (couple.male.hiddenTrait && couple.male.hiddenTrait !== 'none') ? couple.male.hiddenTrait : 'ex_linger',
            erupted: false
          });
        }
        const res = this.tryEruptMarriageSecret(couple, true);
        this.saveGame();
        return res ? { ok: true, kind, marriage: couple, msg: `已为 ${couple.male.name} & ${couple.female.name} 触发婚后心事爆雷：${res.secret.name}` } : { ok: false, msg: '触发失败' };
      }
      if (kind === 'daily_marriage') {
        const pool = allEvs.filter(e => !e.isAffairCrisis && !e.requireUnreformedOldTrade);
        const ev = pick(pool);
        this.emit('marriage_event', { marriage: couple, event: ev });
        return { ok: true, kind, marriage: couple, event: ev, msg: `已为 ${couple.male.name} & ${couple.female.name} 触发日常婚后事件：${ev.title}` };
      }
      if (['finance', 'family', 'social', 'festival'].includes(kind)) {
        const marPool = allEvs.filter(e => e.category === kind);
        const stPool = (window.GAME_CONFIG.STORY_EVENTS || []).filter(e => e.category === kind);
        if (marPool.length > 0 && (stPool.length === 0 || Math.random() < 0.72)) {
          const ev = pick(marPool);
          this.emit('marriage_event', { marriage: couple, event: ev });
          return { ok: true, kind, marriage: couple, event: ev, msg: `已为 ${couple.male.name} & ${couple.female.name} 触发新类型事件：${ev.title}` };
        }
        if (stPool.length > 0) {
          const ev = pick(stPool);
          this.emit('story_event', ev);
          return { ok: true, kind, event: ev, msg: `已触发县城风物事件：${ev.title}` };
        }
      }
      if (kind === 'low_compat_theater') {
        const prevCompat = couple.compatibility;
        couple.compatibility = Math.min(couple.compatibility || 40, 32);
        const res = this.triggerMarriedSliceOfLife(couple.id);
        couple.compatibility = prevCompat;
        if (res && res.ok) {
          this.emit('toast', { type: 'warn', text: `⚡ 低契合小剧场：${res.vignette.title} — ${res.vignette.desc}` });
          return { ok: true, kind, marriage: couple, vignette: res.vignette, msg: `已触发低契合夫妻小剧场：${res.vignette.title}` };
        }
        return { ok: false, msg: (res && res.msg) || '触发低契合小剧场失败' };
      }
      return { ok: false, msg: '未知事件类型' };
    }

    applySandboxOverrides(ch, opts = {}) {
      const country = String(opts?.country || '').trim();
      const subject = String(opts?.subject || '').trim();
      if (country) {
        ch.nationality = country;
        ch.isForeign = country !== '中国' && country !== '本地';
        if (!ch.isForeign) ch.ethnicityTag = '本地';
      }
      if (subject) {
        ch.studySubject = subject;
        if (!ch.edu || ['小学', '初中', '高中', '中专'].includes(ch.edu)) ch.edu = '本科';
      }
      return ch;
    }

    spawnOneSandboxMember(opts = {}) {
      const gender = opts?.gender === 'F' || opts?.gender === 'M' ? opts.gender : '';
      const country = String(opts?.country || '').trim();
      const forceIntl = Boolean(country && country !== '中国' && country !== '本地');
      const ch = this.generateRandomCharacter(forceIntl ? 'intl_district' : 'park', {
        forceRandom: true,
        ...(forceIntl ? { forceInternational: true } : {}),
        ...(gender ? { gender } : {})
      });
      this.applySandboxOverrides(ch, opts);
      ch.status = 'single';
      ch.greeted = true;
      ch.knownMainTrait = true;
      this.state.members.unshift(ch);
      this.saveGame();
      this.emit('update', this.state);
      return ch;
    }

    sandboxSpawnRole(roleKey, opts = {}) {
      const cfg = window.GAME_CONFIG;
      let sceneId = 'park';
      let jobPool = ['公务员科员'];
      let isCeleb = false;
      if (roleKey === 'police') {
        sceneId = 'police_compound';
        jobPool = cfg.POLICE_JOBS || ['刑警', '社区民警', '交警', '法医', '警务辅警', '警校教官'];
      } else if (roleKey === 'underworld') {
        sceneId = 'dock_billiards';
        jobPool = cfg.UNDERWORLD_JOBS || ['黑社会', '社团大哥', '道上混混', '江湖大佬'];
      } else if (roleKey === 'celebrity') {
        sceneId = 'film_studio';
        jobPool = ['明星'];
        isCeleb = true;
      } else if (roleKey === 'circle') {
        sceneId = 'film_studio';
        jobPool = ['金牌经纪人', '导演', '制片人', '投资人', '律师', '私家医生', '顶奢造型师'];
      }
      const gender = opts?.gender === 'F' || opts?.gender === 'M' ? opts.gender : '';
      const ch = this.generateRandomCharacter(sceneId, { forceRandom: true, ...(gender ? { gender } : {}) });
      this.applySandboxOverrides(ch, opts);
      ch.age = Math.max(18, ch.age || 25);
      ch.job = pick(jobPool);
      ch.status = 'single';
      ch.greeted = true;
      ch.knownMainTrait = true;
      if (isCeleb) {
        ch.wealthTier = 4;
        ch.appTier = 4;
        ch.lookScore = 92;
        ch.wealthSub = '顶流片酬·全县收入断层第一';
        ch.celebTags = [...(cfg.CELEBRITY_TAGS || ['🌟 流量光环', '📸 狗仔关注', '✨ 聚光灯体质'])];
      }
      this.syncCharacterPortrait(ch, { ignoreManual: true, preferOccupation: true, preferAttractiveness: isCeleb });
      this.state.members.unshift(ch);
      this.saveGame();
      this.emit('update', this.state);
      return { ok: true, char: ch, msg: `已定向生成：${ch.name}（${ch.gender === 'F' ? '女' : '男'} · ${ch.age}岁 · ${ch.job}）` };
    }

    sandboxAdvanceOneYear() {
      if(!this.canUseSandboxTools())return {ok:false,msg:'请先打开沙盒工具再跳跃时间。'};
      const s = this.state;
      const old = this.deferBatchSave;
      let aged;
      this.deferBatchSave = true;
      try {
        window.M3Desk?.closeLedgerDay?.(s,s);
        s.year = (s.year || 1) + 1;
        const daysSkipped = 360;
        s.day = (s.day || 1) + daysSkipped;
        this.advanceRelativeTimers(daysSkipped);
        aged = this.ageAllCharactersForNewYear(s.year).totalAged;
        (s.marriages || []).forEach((m) => {
          if (!m || this.isMarriageArchived(m)) return;
          m.monthsMarried = (m.monthsMarried || 0) + 12;
          const yNow = Math.floor(m.monthsMarried / 12);
          if (yNow >= 1 && yNow > (m.lastCelebratedAnniversary || 0)) {
            m.pendingAnniversary = yNow;
          }
        });
        window.HouseholdRelations.settleOpenTrials?.(this);
        window.FamilyLife.settlePregnancies(this);
        window.SpousePregnancy.settle(this);
        window.HouseholdRelations.settleBirths(this);
        window.SecretFamily.settleNeighbors(this);
        window.SecretFamily.settle(this);
        window.AnonymousLedger.settle(this);
        for(const m of s.marriages||[])if(!this.isMarriageArchived(m))window.HouseholdRelations.finishChildPlan(this,m);
        window.A5Residents?.naturalCycle?.(this,{months:12});
        window.FamilyLife.syncScenes(this);
        this.addEventLog('沙盒跨年', `全城时间快进 1 年至第 ${s.year} 年，全员自然增长 1 岁`, 'general');
      } finally {
        this.deferBatchSave = old;
      }
      const saved = this.saveGame();
      this.emit('update', this.state);
      return { ok: saved, saved, year: s.year, aged, msg: saved
        ? `⏩ 已跨年至第 ${s.year} 年！全城人物均已 +1 岁并同步立绘状态`
        : `本页已跨年至第 ${s.year} 年，但存档未写入。请先导出本页进度，不要刷新或关闭。` };
    }

    sandboxReduceCityAge(years) {
      if(!this.canUseSandboxTools())return {ok:false,msg:'请先打开沙盒工具。'};
      const delta=Number(years);
      if(!Number.isInteger(delta)||delta<1||delta>20)return {ok:false,msg:'请输入 1 至 20 的整数。'};
      const s=this.state,byId=new Map(),seen=new Set();
      const add=person=>{
        if(!person||seen.has(person))return;
        seen.add(person);
        if(person.id&&Number.isFinite(person.age)&&person.age>=16){
          if(!byId.has(person.id))byId.set(person.id,[]);
          byId.get(person.id).push(person);
        }
        window.HouseholdRelations.continuations(person).forEach(row=>add(row.person));
      };
      [...s.members,...s.walkIns,...Object.values(s.sceneCandidates||{}).flat(),...window.FamilyLife.getPeople(this)].forEach(add);
      for(const pair of [...s.friends,...s.dating,...s.marriages.filter(m=>!this.isMarriageArchived(m))]){
        add(pair.male);add(pair.female);
        window.HouseholdRelations.characters(pair).forEach(add);
      }
      let changed=0;
      for(const [id,people] of byId){
        const before=people[0].age;
        const next=Math.max(before>=18?18:16,before-delta);
        if(next===before)continue;
        for(const person of people){
          person.age=next;
          this.syncCharacterPortrait(person,{preferOccupation:false});
        }
        window.FamilyLife.reduceAgeOffset(this,id,before-next);
        changed++;
      }
      this.saveGame();
      this.emit('update',s);
      return {ok:true,msg:`已为 ${changed} 位在场人物减龄（最多 ${delta} 岁）；成年人物最低 18 岁，亲属关系及子女成长时间不变。`};
    }

    sandboxBoostAllLook(delta = 20) {
      const s = this.state;
      let count = 0;
      const boostOne = (ch) => {
        if (!ch) return;
        const baseScore = typeof ch.lookScore === 'number'
          ? ch.lookScore
          : ({ 1: 42, 2: 62, 3: 78, 4: 92 }[ch.appTier || 2] || 62);
        const nextScore = clamp(baseScore + delta, 10, 100);
        ch.lookScore = nextScore;
        ch.appTier = nextScore >= 85 ? 4 : (nextScore >= 70 ? 3 : (nextScore >= 55 ? 2 : 1));
        this.syncCharacterPortrait(ch, { ignoreManual: true, preferAttractiveness: true, preferOccupation: false });
        count++;
      };
      (s.members || []).forEach(boostOne);
      (s.marriages || []).forEach(m => { boostOne(m.male); boostOne(m.female); });
      (s.dating || []).forEach(d => { boostOne(d.male); boostOne(d.female); });
      (s.friends || []).forEach(f => { boostOne(f.a); boostOne(f.b); });
      this.saveGame();
      this.emit('update', this.state);
      return { ok: true, count, msg: `✨ 已为全城 ${count} 位角色颜值 +${delta}，立绘穿搭已自动升级焕新！` };
    }

    sandboxClearAllExes() {
      const s = this.state;
      let count = 0;
      const clr = (ch) => {
        if (!ch) return;
        if (Array.isArray(ch.exes) && ch.exes.length > 0) count++;
        ch.exes = [];
      };
      (s.members || []).forEach(clr);
      (s.marriages || []).forEach(m => { clr(m.male); clr(m.female); });
      (s.dating || []).forEach(d => { clr(d.male); clr(d.female); });
      (s.friends || []).forEach(f => { clr(f.a); clr(f.b); });
      this.saveGame();
      this.emit('update', this.state);
      return { ok: true, count, msg: `🧹 已清空全员前任记录（共清理 ${count} 位角色的历史前任）` };
    }

    sandboxResolveAllSecrets() {
      const s = this.state;
      let count = 0;
      (s.marriages || []).forEach((m) => {
        if (Array.isArray(m.unrevealedSecrets)) {
          m.unrevealedSecrets.forEach((sec) => {
            if (!sec.resolved) { sec.resolved = true; count++; }
          });
        }
        m.spouseGrievance = { male: '对这段婚姻安心包容', female: '对这段婚姻安心包容' };
      });
      (s.dating || []).forEach((d) => {
        if (Array.isArray(d.unrevealedSecrets)) {
          d.unrevealedSecrets.forEach((sec) => {
            if (!sec.resolved) { sec.resolved = true; count++; }
          });
        }
      });
      this.saveGame();
      this.emit('update', this.state);
      return { ok: true, count, msg: `🕊️ 已一键化解全员 ${count} 条未解心事并清空全部委屈！` };
    }

    sandboxMaxAllMarriages() {
      const s = this.state;
      const list = s.marriages || [];
      list.forEach((m) => {
        m.satisfaction = 100;
        m.compatibility = 100;
        m.spousePatience = { male: 100, female: 100 };
        m.spouseGrievance = { male: '恩爱如初', female: '恩爱如初' };
      });
      this.saveGame();
      this.emit('update', this.state);
      return { ok: true, count: list.length, msg: `💖 已将全部 ${list.length} 对已婚家庭满意度、契合度与忍耐度拉满至 100！` };
    }

    savePayload() {
      const payload={...(this.state||{}),nextUid:this.uid,saveMode:this.saveSlot,
        saveSchemaVersion:window.R4Save?.SCHEMA_VERSION??2};
      if(this.state)payload.money=window.TodayPressure?.savedMoney(this)??this.state.money;
      if(!this.isSandbox())delete payload.sandboxPressureMode;
      window.R4Scheduler?.stripForFormalSave?.(payload);
      return payload;
    }

    exportSaveJSON() {
      return JSON.stringify(this.savePayload(), null, 2);
    }

    importSaveJSON(rawJson, source='json') {
      return window.R4Save.importSave(this,rawJson,{source});
    }

    applyCheckedSave(rawJson) {
      const previousState = this.state;
      const previousUid = this.uid;
      const restored = this.loadOrNew({raw:rawJson,allowNew:false});
      if (!restored.loaded) {
        return { ok: false, msg: '存档格式不正确或内容不完整，当前进度未改动。' };
      }
      try {
        // Match the regular save path: indentation belongs in downloaded
        // backups, not the browser's quota-limited live slot.
        this.writeLiveSave(JSON.stringify(this.savePayload()));
      } catch (err) {
        this.state = previousState;
        this.uid = previousUid;
        window.R4Index?.invalidate?.(this);
        return { ok: false, msg:err?.saveConflict?err.message:'浏览器无法写入存档，当前进度未改动。' };
      }
      window.R4Scheduler?.cancelPendingTasks?.('import_save');
      window.R4Index?.invalidate?.(this);
      if (window.PortraitEngine && window.PortraitEngine.clearCache) window.PortraitEngine.clearCache();
      this.emit('init', this.state);
      return { ok: true, msg: '存档导入成功，已恢复进度！' };
    }

    // ====================== 核心：双向独立接受度判定引擎（第6.1节） ======================
    rollWeather() {
      const m = this.state.month;
      let pool = ['sunny', 'sunny', 'breezy', 'rainy'];
      if (m >= 6 && m <= 8) pool = ['hot', 'hot', 'sunny', 'rainy'];
      else if (m >= 9 && m <= 11) pool = ['breezy', 'breezy', 'sunny', 'rainy'];
      else if (m === 12 || m <= 2) pool = ['snowy', 'snowy', 'sunny', 'breezy'];
      else if (m >= 3 && m <= 5) pool = ['rainy', 'rainy', 'sunny', 'breezy'];
      this.state.weather = pick(pool);
      return this.state.weather;
    }

    getCurrentWeather() {
      const cfg = window.GAME_CONFIG.WEATHER_TYPES || {};
      return cfg[this.state.weather] || cfg.sunny || { id: 'sunny', name: '晴朗微风', icon: '☀️', walkInBonus: 0, outdoorBonus: 0, indoorBonus: 0, desc: '' };
    }

    buyDecorUpgrade(decorId) {
      const cfg = window.GAME_CONFIG.SHOP_DECOR_UPGRADES || [];
      const up = cfg.find(d => d.id === decorId);
      if (!up) return { ok: false, msg: '未知软装项目' };
      this.state.decorUpgrades = this.state.decorUpgrades || [];
      if (this.state.decorUpgrades.includes(decorId)) return { ok: false, msg: '该软装已购置' };
      if (this.state.stats.totalDeals < up.reqDeals) {
        return { ok: false, msg: `需累计成单 ≥${up.reqDeals} 对才可解锁` };
      }
      if (this.state.money < up.cost) {
        return { ok: false, msg: `资金不足（需 ¥${up.cost}）` };
      }
      return this.commitGameplay('charge', 'buyDecorUpgrade', () => {
        this.state.money -= up.cost;
        this.state.stats.totalExpense += up.cost;
        this.state.decorUpgrades.push(decorId);
        if (decorId === 'photo_wall') {
          this.changeReputation({ prestige: 4 }, '布置了喜报红线荣誉墙');
        } else if (decorId === 'tea_set') {
          this.state.members.forEach((m) => { m.trust = clamp((m.trust || 50) + 5, 0, 100); });
        } else if (decorId === 'lucky_knot') {
          this.state.money += 200;
          this.state.stats.totalIncome += 200;
        } else if (decorId === 'wood_screen') {
          this.state.members.forEach((m) => { m.trust = clamp((m.trust || 50) + 4, 0, 100); });
          this.changeReputation({ discreet: 4 }, '立起红木雕花屏风保护隐私');
        } else if (decorId === 'orchid_pot') {
          this.state.members.forEach((m) => { m.patience = clamp((m.patience || 60) + 5, 0, 100); });
        } else if (decorId === 'lacquer_table') {
          this.changeReputation({ reliable: 4 }, '换上红漆八仙迎宾桌');
        } else if (decorId === 'cross_stitch') {
          this.changeReputation({ conscience: 5 }, '挂起锦绣百喜十字绣');
          this.state.marriages.forEach((m) => { m.satisfaction = clamp((m.satisfaction || 60) + 3, 0, 100); });
        }
        this.addHandbook('门面焕新', `购置了「${up.name}」：${up.desc}`);
        if (this.state.decorUpgrades.length >= 2) {
          this.unlockAchievement('decor_mogul', '雅致掌柜', '购置 2 项以上门面软装升级，氛围感拉满');
        }
        if (this.state.decorUpgrades.length >= 6) {
          this.unlockAchievement('decor_master', '十里红妆掌柜', '累计购置 6 项以上门面软装，老街最雅致的红线总铺');
        }
        this.saveGame();
        this.emit('update', this.state);
        return { ok: true, msg: `成功添置「${up.name}」！` };
      });
    }

    hasDecor(decorId) {
      return Boolean((this.state.decorUpgrades || []).includes(decorId));
    }

    refreshHeadline() {
      const w = this.getCurrentWeather();
      const s = this.state;
      const deals = s.stats.totalDeals || 0;
      const births = s.stats.births || 0;
      const staffCount = (s.staff || []).length;
      const decorCount = (s.decorUpgrades || []).length;
      const lines = [
        `【临江小报】今日${w.name}${w.icon}，${w.desc}`,
        `【街坊热议】古榕青砖茶馆周末加开评书专场，不少爱清静的单身青年结伴听书。`,
        `【夜市风情】滨江夜市桂花冰粉与烧烤摊人气爆棚，年轻人下班相约吹风破冰。`,
        `【红线口碑】本县「红线事务所」已累计促成 ${deals} 对佳偶，老街坊直夸靠谱！`,
        `【温馨提示】细雨天多去室内茶社与书店约会，晴朗日子更宜江滨绿道散步。`
      ];
      if (births > 0) {
        lines.push(`【喜报连连】红线事务所牵成的家庭已陆续迎来 ${births} 个可爱宝宝，满月红蛋与抓周喜酒不断！`);
      }
      if (decorCount >= 2) {
        lines.push(`【巷口新景】红线事务所新添置了 ${decorCount} 项雅致软装，过路街坊都爱进来喝杯热茶坐坐。`);
      }
      if (staffCount >= 2) {
        lines.push(`【团队风采】红线事务所如今有 ${staffCount} 位专业助手齐心搭把手，从迎客到婚后回访井井有条！`);
      }
      if (s.pausedOrders) {
        lines.push(`【店门告示】红线事务所今日挂出「暂停接单·专心服务老会员」木牌，老客直夸实在不敷衍。`);
      }
      this.state.headline = pick(lines);
      return this.state.headline;
    }

    evaluateOneSide(viewer, target, pairBond) {
      const cfg = window.GAME_CONFIG;
      const vTrait = cfg.MAIN_TRAITS[viewer.mainTrait] || cfg.MAIN_TRAITS.honest;

      // 1. 明面契合分 (0-40)
      let surface = 0;
      const ageDiff = Math.abs(viewer.age - target.age);
      if (ageDiff <= 5 || (viewer.age >= 48 && target.age >= 48 && ageDiff <= 10)) surface += 10;
      else if (ageDiff <= 9) surface += 7;
      else if (ageDiff <= 14) surface += 3;

      // 婚史与子女接受度
      if (target.marital === '未婚' || viewer.marital !== '未婚') {
        surface += target.hasKids && viewer.marital === '未婚' ? 5 : 10;
      } else {
        surface += ['gentle', 'honest', 'pragmatic', 'realistic'].includes(viewer.mainTrait) ? 8 : 4;
      }

      // 职业学历契合度
      const eduRank = { '小学': 0, '初中': 1, '高中': 2, '中专': 2, '大专': 3, '本科': 4, '硕士': 5, '博士': 6, '院士': 7 };
      const eduDiff = Math.abs((eduRank[viewer.edu] || 3) - (eduRank[target.edu] || 3));
      surface += eduDiff === 0 ? 10 : (eduDiff === 1 ? 8 : 5);

      // 片区与志向（想往大城走 vs 恋家 / 同片区生活圈）
      if (viewer.unlockedHidden && viewer.hiddenTrait === 'leave_county') {
        surface += (['ambitious', 'independent'].includes(target.mainTrait) || target.hiddenTrait === 'leave_county') ? 10 : 4;
      } else if (viewer.district && viewer.district === target.district) {
        surface += 10;
      } else {
        surface += 8;
      }
      surface = clamp(surface, 0, 40);

      // 2. 外观吸引分 (0-20)
      const vStyle = cfg.STYLE_TAGS.find(s => s.id === viewer.styleTag);
      let styleDelta = 0;
      if (vStyle) {
        if (vStyle.match.includes(target.styleTag)) styleDelta = 2;
        else if (vStyle.clash.includes(target.styleTag)) styleDelta = -2;
      }
      const appearance = clamp(Math.round(10 + (target.appTier - vTrait.appReq) * 6 + styleDelta), 0, 20);

      // 3. 家境门槛分 (0-15) — 计入隐藏心事修正！
      let effWealthReq = vTrait.wealthReq;
      if (viewer.unlockedHidden && viewer.hiddenTrait === 'secretly_insecure') {
        effWealthReq = Math.max(1, effWealthReq - 1);
      }
      let effTargetWealth = target.wealthTier;
      if (target.unlockedHidden && target.hiddenTrait === 'secret_savings') {
        effTargetWealth = Math.min(3, effTargetWealth + 1);
      }
      const wealthGap = Math.max(0, effWealthReq - effTargetWealth);
      const wealth = clamp(15 - wealthGap * 8, 0, 15);

      // 4. 性格相性分 (0-25)
      const k1 = `${viewer.mainTrait}:${target.mainTrait}`;
      const k2 = `${target.mainTrait}:${viewer.mainTrait}`;
      let rawAff = cfg.TRAIT_AFFINITY[k1] ?? cfg.TRAIT_AFFINITY[k2] ?? 2;

      const vSub = Array.isArray(viewer.subTraits) ? viewer.subTraits : [];
      const tSub = Array.isArray(target.subTraits) ? target.subTraits : [];
      if (vSub.includes('随和') || tSub.includes('随和')) rawAff += 5;
      if (vSub.includes('幽默') && target.mainTrait === 'fiery') rawAff += 8;
      if (vSub.includes('洁癖') && target.mainTrait === 'lazy') rawAff -= 12;
      if (vSub.includes('专一') && tSub.includes('潇洒')) rawAff -= 12;
      if (viewer.unlockedHidden && viewer.hiddenTrait === 'admire_strong' && target.mainTrait === 'ambitious') rawAff += 12;
      if (viewer.unlockedHidden && viewer.hiddenTrait === 'fear_lonely' && target.mainTrait === 'gentle') rawAff += 12;

      const personality = clamp(Math.round(12.5 + rawAff * 0.55), 0, 25);

      // 5. 状态与约会积累修正
      let statusMod = 0;
      if (viewer.willingness >= 75) statusMod += 3;
      if (viewer.willingness < 40) statusMod -= 5;
      if (this.getCurrentFestival()?.dateBonus) statusMod += 3;
      const dateBonus = pairBond ? (pairBond.bonusA || 0) : 0;
      statusMod += window.RelationshipBackground?.bonus(viewer,target)||0;

      // 6. 抗拒项（直接扣分与内心OS原因）
      let penalty = 0;
      const reasons = [];

      if (viewer.mainTrait === 'snob' && effTargetWealth === 1) {
        penalty += 20;
        reasons.push('嫌对方家底太薄拿不出手');
      }
      if (['insecure', 'honest'].includes(viewer.mainTrait) && target.mainTrait === 'snob' && !target.unlockedHidden) {
        penalty += 18;
        reasons.push('怕对方眼光太高瞧不上自己');
      }
      if ((viewer.mainTrait === 'fiery' && target.mainTrait === 'insecure') || (viewer.mainTrait === 'insecure' && target.mainTrait === 'fiery')) {
        penalty += 15;
        reasons.push('急脾气遇上闷葫芦，处着犯怵');
      }
      if (viewer.mainTrait === 'narcissist' && target.appTier === 1) {
        penalty += 16;
        reasons.push('颜控实在过不了外貌这一关');
      }
      if ((viewer.mainTrait === 'mama' && target.mainTrait === 'independent') || (viewer.mainTrait === 'independent' && target.mainTrait === 'mama')) {
        penalty += 15;
        reasons.push('一个凡事听妈说，一个最烦长辈掺和');
      }
      if ((viewer.mainTrait === 'stingy' && target.mainTrait === 'generous') || (viewer.mainTrait === 'generous' && target.mainTrait === 'stingy')) {
        penalty += 10;
        reasons.push('花钱观念南辕北辙');
      }
      if (viewer.needsParentConfirm) {
        penalty += 14;
        reasons.push('本人还没松口确认相亲意愿（需先喝茶沟通本人）');
      }
      if ((viewer.age < 18 || target.age < 18) && Math.abs(viewer.age - target.age) > 2) {
        penalty += 45;
        reasons.push('未成年青春交友仅适合同龄伙伴，年龄跨度不合适');
      } else if ((viewer.age <= 20 || target.age <= 20) && Math.abs(viewer.age - target.age) > 4) {
        penalty += 25;
        reasons.push('年纪还轻，更适合找年龄相近的同龄人慢慢了解');
      }

      // 写实生活属性与职业兼容度加成/摩擦
      const vLife = viewer.lifeAttrs || {};
      const tLife = target.lifeAttrs || {};
      if (vLife.habit === '不抽烟不喝酒' && tLife.habit === '轻微烟瘾') {
        penalty += 8;
        reasons.push('不太能接受对方抽烟的习惯');
      } else if (vLife.habit === '喜欢养猫狗' && tLife.habit === '喜欢养猫狗') {
        statusMod += 5;
      } else if (vLife.habit === '早睡晨练' && tLife.habit === '熬夜倒班') {
        penalty += 5;
      }
      if (vLife.housing === '县城全款房' && tLife.housing === '县城全款房') {
        statusMod += 4;
      } else if (viewer.mainTrait === 'snob' && tLife.housing === '租房过渡') {
        penalty += 6;
      }
      // 同行/互补职业加分（医护、教育、技工、餐饮等）
      const medPair = (viewer.job || '').match(/医|护|药/) && (target.job || '').match(/医|护|药/);
      const eduPair = (viewer.job || '').match(/师|教|图书/) && (target.job || '').match(/师|教|图书/);
      if (medPair || eduPair) statusMod += 5;
      const synRules = window.GAME_CONFIG.OCCUPATION_SYNERGY || [];
      for (const rule of synRules) {
        const vj = viewer.job || '';
        const tj = target.job || '';
        const vh = (viewer.lifeAttrs && viewer.lifeAttrs.habit) || '';
        const th = (target.lifeAttrs && target.lifeAttrs.habit) || '';
        const matchAB = rule.groupA.some(k => vj.includes(k)) && rule.groupB.some(k => tj.includes(k) || th.includes(k));
        const matchBA = rule.groupA.some(k => tj.includes(k)) && rule.groupB.some(k => vj.includes(k) || vh.includes(k));
        if (matchAB || matchBA) {
          if (rule.bonus > 0) statusMod += rule.bonus;
          else { penalty += Math.abs(rule.bonus); reasons.push(`彼此存在${rule.label}，需要多点迁就`); }
          break;
        }
      }
      if (this.hasDecor('air_con')) statusMod += 4;
      if (this.hasDecor('vinyl_player')) statusMod += 2;

      // 罕见职业（无业游民 / 失足妇女）社会压力与善意破冰加成
      if(window.CareerDisclosure?.disputed(target.job)){
        const careerRecord=window.CareerDisclosure.known(this,target,viewer);
        const loss=window.CareerDisclosure.matchImpact(this,viewer,target);
        if(loss){penalty+=loss;reasons.push('对此人的职业信息有所顾虑');}
        else if(!careerRecord&&window.RelationshipDisclosure?.mode(viewer)!=='easy'&&['snob','narcissist','mama'].includes(viewer.mainTrait)){
          penalty+=12;
          reasons.push('对方比较看重职业名声，暂时有所顾虑');
        }
      } else if (target.isRareOccupation && !target.careerResetDone) {
        if (['snob', 'narcissist', 'mama'].includes(viewer.mainTrait)) {
          penalty += 18;
          reasons.push('对对方过往经历或无固定职业心存顾虑');
        } else if (['gentle', 'honest', 'realistic'].includes(viewer.mainTrait) && target.unlockedHidden) {
          statusMod += 8;
        }
      } else if (target.careerResetDone && ['gentle', 'honest', 'realistic', 'pragmatic'].includes(viewer.mainTrait)) {
        statusMod += 6;
      }
      // 「保养好 / 显年轻 / 有钱」属性对眼缘与现实择偶的影响
      const tTags = Array.isArray(target.charmTags) ? target.charmTags : [];
      if (tTags.includes('保养好')) statusMod += 5;
      if (tTags.includes('显年轻')) statusMod += 4;
      if (this.hasStaff('stylist_chen') && (tTags.includes('保养好') || tTags.includes('显年轻'))) statusMod += 3;
      if (target.lifeAttrs) {
        if (target.lifeAttrs.habit === '爱做饭收拾') statusMod += 4;
        else if (target.lifeAttrs.habit === '早睡晨练' || target.lifeAttrs.habit === '不抽烟不喝酒') statusMod += 3;
        else if (target.lifeAttrs.habit === '喜欢养猫狗') statusMod += 3;
      }
      if (target.propAffinityBonus) statusMod += Math.min(12, target.propAffinityBonus);
      if (tTags.includes('有钱')) {
        if (['snob', 'ambitious', 'pragmatic', 'realistic'].includes(viewer.mainTrait)) statusMod += 6;
        else if (viewer.mainTrait === 'insecure' && viewer.wealthTier === 1) {
          penalty += 4;
          reasons.push('觉得对方条件太好有点压力');
        }
      }
      // 同性取向匹配：双向尊重与共鸣
      const sameGender = viewer.gender === target.gender;
      const ownFit=window.RelationshipOrientation.accepts(viewer,target);
      const theirFit=window.RelationshipOrientation.accepts(target,viewer);
      if (sameGender) {
        if (ownFit && theirFit) {
          statusMod += 14;
        } else if (!ownFit) {
          penalty += 45;
          reasons.push('情感取向不同，更适合作为普通朋友相处');
        }
      } else if (!ownFit) {
        penalty += 38;
        reasons.push('情感取向不同，委婉表示不太合适');
      }
      // 「只要未结过婚 / 只找头婚」偏好判定
      if (viewer.preferFirstMarriage) {
        const tMarCount = typeof target.marriageCount === 'number'
          ? target.marriageCount
          : ((target.divorcedReturn || target.marital === '离异' || target.marital === '丧偶') ? 1 : 0);
        if (tMarCount >= 2) {
          penalty += 30;
          reasons.push('本人只找未结过婚的对象，非常介意对方有多段婚史');
        } else if (tMarCount === 1) {
          penalty += 22;
          reasons.push('本人偏好只找头婚未婚对象，对离异婚史心存顾虑');
        } else {
          statusMod += 4;
        }
      }
      // 「介意有前任」偏好判定
      if (viewer.preferIntl && target && target.isForeign) {
        statusMod += 5;
        reasons.push('偏好跨国恋（+5）');
      }
      const secretMod = this.evaluateUnspokenSecretBonus ? this.evaluateUnspokenSecretBonus(viewer, target, 'match') : null;
      if (secretMod && secretMod.score > 0) {
        statusMod += secretMod.score;
      }
      if ((viewer.isOverseasEdu && target && (target.isForeign || target.preferIntl)) ||
          (target && target.isOverseasEdu && (viewer.isForeign || viewer.preferIntl))) {
        statusMod += 4;
        reasons.push('海归留学·国际同频（+4）');
      }
      if (viewer.preferNoEx) {
        const tExCount = Array.isArray(target.exes) ? target.exes.length : 0;
        if (tExCount >= 2) {
          penalty += 26;
          reasons.push('本人非常介意有前任，对方有多段分手情史');
        } else if (tExCount === 1) {
          penalty += 18;
          reasons.push('本人介意有前任，对对方有过前任心存芥蒂');
        } else {
          statusMod += 3;
        }
      }
      // 未婚先孕准妈妈属性：注重包容度与现实责任感
      if (target.isUnmarriedPregnant) {
        if (['snob', 'narcissist', 'mama'].includes(viewer.mainTrait)) {
          penalty += 16;
          reasons.push('对未婚先孕的现实顾虑较深');
        } else if (['gentle', 'honest', 'pragmatic', 'realistic'].includes(viewer.mainTrait) && target.unlockedHidden) {
          statusMod += 7;
        }
      }

      const privatePreference=window.PrivateHistory.concern(this,viewer,target);
      if(privatePreference){penalty+=privatePreference;reasons.push('两人的私密经历与择偶偏好并不匹配');}
      const historyConcern=window.HouseholdRelations.historyConcern(viewer,target);
      if(historyConcern){penalty+=historyConcern.penalty;reasons.unshift(historyConcern.reason);}
      const artImpression=window.M3ArtGallery?.firstImpression(this,viewer,target,pairBond)||0;
      if(artImpression){penalty+=artImpression;reasons.push('对对方公开的人体写生模特经历略有顾虑');}
      const total = clamp(surface + appearance + wealth + personality + statusMod + dateBonus - penalty, 5, 100);
      const mood = total >= 70 ? 'heart' : (total >= 40 ? 'hesitate' : 'disgust');
      const verdict = total >= 70 ? '心动接受' : (total >= 40 ? '尚在犹豫' : '明确抗拒');

      // 生成“TA眼中的对方”鲜活内心独白
      let thought = '';
      if (reasons.length > 0) {
        thought = reasons[0];
      } else if (wealth <= 7) {
        thought = '人看着还行，就是家境条件离我预期差了一截……';
      } else if (appearance >= 16 && total >= 70) {
        thought = '第一眼就挺合眼缘，聊起来也投脾气！';
      } else if (personality >= 18) {
        thought = '性子特别合得来，在一块儿心里踏实舒坦。';
      } else if (total >= 70) {
        thought = '各方面条件都挺登对，愿意认真往下处！';
      } else {
        thought = '条件中规中矩，还得约出来见见看有没有火花。';
      }

      return {
        total,
        mood,
        verdict,
        thought,
        breakdown: { surface, appearance, wealth, personality, statusMod, dateBonus, penalty, ...(artImpression?{artImpression}:{}) },
        rawAff
      };
    }

    getPairKey(maleId, femaleId) {
      return `${maleId}|${femaleId}`;
    }

    getOrInitBond(maleId, femaleId) {
      const key = this.getPairKey(maleId, femaleId);
      if (!this.state.pairBonds[key]) {
        this.state.pairBonds[key] = {
          dates: 0,
          positiveDates: 0,
          bonusA: 0,
          forceVal: 0,
          usedItems: [],
          lastFeedback: ''
        };
      }
      return this.state.pairBonds[key];
    }

    favorsInternationalMarriage(person) {
      return person?.gender==='F'&&Number.isFinite(person.age)&&person.age>=18&&
        (person.favorsCrossBorderMarriage===true||(Array.isArray(person.exes)&&person.exes.some(ex=>ex?.relationType==='spouse'&&ex.endedByDivorce===true&&ex.wasForeign===true)));
    }

    crossMarriageAffinity(person,other) {
      return this.favorsInternationalMarriage(person)&&other?.isForeign===true;
    }

    crossMarriagePreferenceReason(a,b) {
      if(!a||!b)return '';
      const person=[a,b].find((p,i)=>this.favorsInternationalMarriage(p)&&[b,a][i].isForeign!==true);
      return person?`${person.name}有「最爱跨国婚姻」偏好，只考虑外籍伴侣。`:'';
    }

    romanticPreferenceReason(a,b) {
      const orientation=window.RelationshipOrientation;
      if(a&&b&&orientation.hasConflict(a,b))
        return '双方的个人取向未匹配，不能推进恋爱或结婚。';
      return this.crossMarriagePreferenceReason(a,b);
    }

    evaluatePair(maleId, femaleId) {
      const male = this.state.members.find(m => m.id === maleId);
      const female = this.state.members.find(m => m.id === femaleId);
      return this.evaluatePairPeople(male,female);
    }

    evaluatePairPeople(male,female,{preview=false}={}) {
      if (!male || !female) return null;

      const bond = preview
        ? (this.state.pairBonds[this.getPairKey(male.id,female.id)]||{dates:0,bonusA:0,forceVal:0})
        : this.getOrInitBond(male.id, female.id);
      const maleView = this.evaluateOneSide(male, female, bond);
      const femaleView = this.evaluateOneSide(female, male, bond);

      const forceTotal = bond.forceVal > 0 ? bond.forceVal + Math.floor(this.state.skills.eloquence / 10) : 0;
      const isMinorPair = (male.age || 0) < 18 || (female.age || 0) < 18;
      const restrictedPair=window.FamilyLife.related(this,male.id,female.id);
      const preferenceReason=this.romanticPreferenceReason(male,female);
      const canNormalMarry = !restrictedPair && !preferenceReason && !isMinorPair && maleView.total >= 70 && femaleView.total >= 70 && (bond.dates >= 1 || (maleView.total >= 76 && femaleView.total >= 76));
      const canForceMarry = !restrictedPair && !preferenceReason && !isMinorPair && !canNormalMarry && forceTotal >= 100;
      const canStartDating = !restrictedPair && !preferenceReason && !isMinorPair && !male.needsParentConfirm && !female.needsParentConfirm && maleView.total >= 50 && femaleView.total >= 50;
      const canAddFriend = Boolean(male && female && male.id !== female.id);
      const canDate = !restrictedPair && !preferenceReason && bond.dates < 3 &&
        maleView.total >= 36 && femaleView.total >= 36 &&
        (maleView.total >= 45 || femaleView.total >= 45) &&
        !male.needsParentConfirm && !female.needsParentConfirm;

      // 红娘缺口诊断建议
      let gapAdvice = '';
      if(restrictedPair){
        gapAdvice='这组可登记朋友，但不能安排交往或婚配。';
      }else if(preferenceReason){
        gapAdvice=preferenceReason+'可以继续做朋友。';
      }else if (male.needsParentConfirm || female.needsParentConfirm) {
        gapAdvice = '一方是父母代报，请先在档案里找本人喝茶确认意愿';
      } else if ((!male.unlockedHidden || !female.unlockedHidden) && (maleView.total < 70 || femaleView.total < 70)) {
        gapAdvice = '双方还有未摸清的隐藏心事，先请喝茶深聊或许有转机';
      } else if (canNormalMarry) {
        gapAdvice = '双向心动达标！可立即拍板定亲领证，收谢媒大红包！';
      } else if (canDate) {
        gapAdvice = `已约会 ${bond.dates}/3 次，挑个投其所好的地点约会升温吧`;
      } else {
        gapAdvice = '常规眼缘差距较大，建议换更登对的人选（或谨慎动用说合道具）';
      }

      return {
        male,
        female,
        bond,
        maleView,
        femaleView,
        forceTotal,
        restrictedPair,
        preferenceReason,
        canDate,
        canAddFriend,
        canStartDating,
        canNormalMarry,
        canForceMarry,
        gapAdvice,
        chemistryTags: preview?[]:(() => {
          const pills = [];
          if(window.HouseholdRelations.historyConcern(male,female)||window.HouseholdRelations.historyConcern(female,male)){
            pills.push({label:'介意对方的关系经历',tone:'warn'});
          }
          const mMar = male.marriageCount || 0;
          const fMar = female.marriageCount || 0;
          if ((male.preferFirstMarriage && fMar >= 1) || (female.preferFirstMarriage && mMar >= 1)) {
            pills.push({ label: '对方介意婚史', tone: 'warn' });
          } else if ((male.preferFirstMarriage && fMar === 0) || (female.preferFirstMarriage && mMar === 0)) {
            pills.push({ label: '符合只找头婚', tone: 'good' });
          }
          const mExCnt = Array.isArray(male.exes) ? male.exes.length : 0;
          const fExCnt = Array.isArray(female.exes) ? female.exes.length : 0;
          if ((male.preferIntl && female.isForeign) || (female.preferIntl && male.isForeign)) {
            pills.push({ label: '🌍 偏好跨国恋 (+5)', tone: 'good' });
          }
          if (!window.N2?.selectedId?.() && this.evaluateUnspokenSecretBonus) {
            const sm1 = this.evaluateUnspokenSecretBonus(male, female, 'match');
            const sm2 = this.evaluateUnspokenSecretBonus(female, male, 'match');
            const totalSec = sm1.score + sm2.score;
            const labels = [...new Set([...sm1.labels, ...sm2.labels])];
            if (totalSec > 0 && labels.length) {
              pills.push({ label: `🔒 ${labels.slice(0, 2).join('·')} (+${totalSec})`, tone: 'good' });
            }
          }
          if ((male.isOverseasEdu && (female.isForeign || female.preferIntl)) || (female.isOverseasEdu && (male.isForeign || male.preferIntl))) {
            pills.push({ label: '🎓 海归留学·国际同频 (+4)', tone: 'good' });
          }
          if (male.gender && female.gender && male.gender === female.gender) {
            if (window.RelationshipOrientation.mutual(male,female)) {
              pills.push({ label: '🌈 同性·优先', tone: 'good' });
            } else {
              pills.push({ label: '取向不合 · 后期易离', tone: 'warn' });
            }
          }
          if ((male.preferNoEx && fExCnt > 0) || (female.preferNoEx && mExCnt > 0)) {
            pills.push({ label: '介意有前任', tone: 'warn' });
          } else if ((male.preferNoEx && fExCnt === 0) || (female.preferNoEx && mExCnt === 0)) {
            pills.push({ label: '无前任·符合心意', tone: 'good' });
          }
          const eduC = this.getEducationCompatibility(male.edu, female.edu);
          if (eduC.gap === 0 || eduC.gap >= 2) {
            pills.push({ label: `🎓 ${eduC.label} (${eduC.delta > 0 ? '+' : ''}${eduC.delta})`, tone: eduC.tone });
          }
          if (male.district && male.district === female.district) pills.push({ label: '同片区近缘', tone: 'good' });
          if (Math.abs(male.age - female.age) <= 4) pills.push({ label: '年龄登对', tone: 'good' });
          if (male.gender === female.gender && window.RelationshipOrientation.mutual(male,female)) {
            pills.push({ label: '同性心意相通', tone: 'good' });
          } else if (!window.RelationshipOrientation.mutual(male,female)) {
            pills.push({ label: '情感取向不合', tone: 'warn' });
          }
          if ((male.charmTags || []).length || (female.charmTags || []).length) pills.push({ label: '魅力/家底加分', tone: 'good' });
          if (male.lifeAttrs && female.lifeAttrs && ((male.lifeAttrs.habit === '早睡晨练' && female.lifeAttrs.habit === '熬夜倒班') || (female.lifeAttrs.habit === '早睡晨练' && male.lifeAttrs.habit === '熬夜倒班'))) {
            pills.push({ label: '作息节奏差异', tone: 'warn' });
          }
          return pills.slice(0, 4);
        })(),
        insightLevel: this.state.skills.insight >= 55 ? 'exact' : (this.state.skills.insight >= 25 ? 'clear' : 'fuzzy')
      };
    }

    // ====================== 约会小剧场系统（第6.3节） ======================
    getDateEligibility(maleId, femaleId, spotId) {
      const officeBlock=this.matchboardFriendRestriction(maleId,femaleId);if(officeBlock)return {ok:false,msg:officeBlock};
      if (maleId === femaleId) return {ok:false,msg:'请选两位不同的会员。'};
      const pair = this.evaluatePair(maleId, femaleId);
      if (!pair || pair.male.status !== 'single' || pair.female.status !== 'single') return {ok:false,msg:'请先选两位仍在名册中的待牵线会员。'};
      if (pair.bond.dates >= 3) return {ok:false,msg:'这对已经正式约见满3次，请决定成单或换人。'};
      if (pair.male.needsParentConfirm || pair.female.needsParentConfirm) return {ok:false,msg:'请先喝茶确认本人意愿，再安排约见。'};
      if(pair.preferenceReason)return {ok:false,msg:pair.preferenceReason};
      if (!pair.canDate) return {ok:false,msg:'双方意愿还不够，先喝茶聊一聊或换一对。'};
      const cfg=window.GAME_CONFIG;
      const spot=spotId ? cfg.DATE_SPOTS.find(p=>p.id===spotId) : cfg.DATE_SPOTS[0];
      if (!spot) return {ok:false,msg:'该约会场地不存在。'};
      const actualCost=(spot.id==='milktea_date' && this.state.alliances.includes('ally_milktea')) ? 0 : spot.cost;
      const serviceFee=50;
      if (this.state.money + serviceFee < actualCost) return {ok:false,msg:`资金不足安排「${spot.name}」。`};
      return {ok:true,pair,spot,actualCost,serviceFee};
    }

    prepareDateTheater(maleId, femaleId, spotId) {
      const eligible=this.getDateEligibility(maleId,femaleId,spotId);
      if (!eligible.ok) return eligible;
      const {pair,spot,actualCost,serviceFee}=eligible;

      // 匹配最贴合两人性格的小剧场插曲
      const vigs = window.GAME_CONFIG.DATE_VIGNETTES;
      let vig = vigs.find(v => v.triggerTrait && (pair.male.mainTrait === v.triggerTrait || pair.female.mainTrait === v.triggerTrait));
      if (!vig || Math.random() < 0.35) {
        vig = pick(vigs);
      }

      return {
        ok: true,
        male: pair.male,
        female: pair.female,
        spot,
        actualCost,
        serviceFee,
        vignette: vig
      };
    }

    commitDateTheater(maleId, femaleId, spotId, vignetteId, choiceIdx, opts = {}) {
      const eligible=this.getDateEligibility(maleId,femaleId,spotId);
      if(!eligible.ok)return eligible;
      const {pair,spot,actualCost,serviceFee}=eligible;
      const vig=window.GAME_CONFIG.DATE_VIGNETTES.find(v=>v.id===vignetteId);
      const choice=vig?.choices[choiceIdx];
      if(!choice)return {ok:false,msg:'这个约会选项已失效。'};
      const netCost=actualCost+(choice.cost||0)-serviceFee;
      if(netCost>0&&this.state.money<netCost)return {ok:false,msg:`该方案还需实付 ¥${netCost}，余额不足，换一个支招方式吧。`};
      this.state.money -= netCost;
      if (netCost > 0) this.state.stats.totalExpense += netCost;
      else this.state.stats.totalIncome += Math.abs(netCost);

      // 计算约会综合表现 Δ
      const avgA = (pair.maleView.total + pair.femaleView.total) / 2;
      let prefBonus = spot.baseBonus;
      if (spot.prefTraits.includes(pair.male.mainTrait)) prefBonus += 4;
      if (spot.prefTraits.includes(pair.female.mainTrait)) prefBonus += 4;
      if (spot.id === 'cafe_corner' && this.state.alliances.includes('ally_cafe')) prefBonus += 3;
      if (this.state.staff.includes('jr_matchmaker')) prefBonus += 3;

      let skillBonus = 0;
      if (choice.skill && this.state.skills[choice.skill]) {
        skillBonus = Math.round(this.state.skills[choice.skill] / 12);
      }

      const choiceDelta = choice.delta !== undefined ? choice.delta : (choice.bonusA || 0);
      const town=window.M3TownEffects?.date(this,pair.male,pair.female,spot.id)||{value:0,note:''};
      const delta = Math.round((avgA - 48) * 0.55 + prefBonus + choiceDelta + skillBonus + town.value + randInt(-4, 6));

      pair.bond.dates += 1;
      pair.male.knownMainTrait = true;
      pair.female.knownMainTrait = true;

      let tierLabel = '';
      let bonusGain = 0;
      if (delta >= 22) {
        tierLabel = '火花四溅 · 大成功';
        bonusGain = 11;
        pair.bond.positiveDates += 1;
        pair.male.willingness = clamp(pair.male.willingness + 7, 0, 100);
        pair.female.willingness = clamp(pair.female.willingness + 7, 0, 100);
        this.state.skills.affinity = clamp(this.state.skills.affinity + 1, 1, 100);
      } else if (delta >= 8) {
        tierLabel = '相谈甚欢 · 小成功';
        bonusGain = 7;
        pair.bond.positiveDates += 1;
        pair.male.willingness = clamp(pair.male.willingness + 4, 0, 100);
        pair.female.willingness = clamp(pair.female.willingness + 4, 0, 100);
      } else if (delta >= -5) {
        tierLabel = '客客气气 · 略显平淡';
        bonusGain = 1;
        pair.male.willingness = clamp(pair.male.willingness - 2, 0, 100);
        pair.female.willingness = clamp(pair.female.willingness - 2, 0, 100);
      } else {
        tierLabel = '话不投机 · 约会翻车';
        bonusGain = -7;
        pair.male.patience = clamp(pair.male.patience - 8, 0, 100);
        pair.female.patience = clamp(pair.female.patience - 8, 0, 100);
      }

      pair.bond.bonusA = clamp((pair.bond.bonusA || 0) + bonusGain, -20, 32);
      const dateEvent = this.rollDateRandomEvent(pair, spot, Boolean(opts.forceDateEvent));
      const journalNote = `【第${pair.bond.dates}次约见 · ${spot.name}】${choice.note} 结果：${tierLabel}${town.note}（双方好感修正 ${bonusGain >= 0 ? '+' + bonusGain : bonusGain}）${dateEvent ? ' · 约会插曲：' + dateEvent.title : ''}。`;
      pair.bond.lastFeedback = journalNote;
      this.addHandbook('约会手账', `${pair.male.name} & ${pair.female.name}在${spot.name}：${tierLabel}${dateEvent ? '（' + dateEvent.title + '）' : ''}。`);

      this.recordWeeklyProgress('goal_dates');
      const updatedPair=this.evaluatePair(maleId, femaleId);
      this.advancePeriod('跟进约会');
      return {
        ok: true,
        tierLabel,
        bonusGain,
        journalNote,
        dateEvent,
        updatedPair
      };
    }

    // ====================== 说合道具与成婚结算（第6.4 & 第7节） ======================
    applyForceItem(maleId, femaleId, itemId) {
      const officeBlock=this.matchboardFriendRestriction(maleId,femaleId);if(officeBlock)return {ok:false,msg:officeBlock};
      const pair = this.evaluatePair(maleId, femaleId);
      if (!pair) return { ok: false, msg: '请先选定双方会员' };
      if(pair.restrictedPair||pair.preferenceReason)return {ok:false,msg:pair.preferenceReason||'这组不能安排交往或婚配。'};
      if ((pair.male.age || 0) < 18 || (pair.female.age || 0) < 18) {
        return { ok: false, msg: '16~17 岁仅支持同龄青春交友建档，不可动用强扭成婚道具' };
      }
      const item = window.GAME_CONFIG.FORCE_ITEMS.find(i => i.id === itemId);
      if (!item) return { ok: false, msg: '未找到该道具' };
      if (this.state.level < item.unlockLevel) {
        return { ok: false, msg: `需红娘 Lv.${item.unlockLevel} 解锁「${item.name}」` };
      }
      if (this.state.money < item.cost) {
        return { ok: false, msg: `资金不足 ¥${item.cost}` };
      }

      if (item.cost > 0) {
        this.state.money -= item.cost;
        this.state.stats.totalExpense += item.cost;
      }

      // 判定是否被精明会员识破
      const backfire = Math.random() < item.riskRate;
      if (backfire) {
        pair.male.trust = clamp(pair.male.trust - 22, 0, 100);
        pair.female.trust = clamp(pair.female.trust - 22, 0, 100);
        this.changeReputation(item.repPenalty || { conscience: -8 }, `「${item.name}」说合套路被看穿了`);
        this.saveGame();
        return {
          ok: true,
          backfired: true,
          msg: `糟糕！对方看出了「${item.name}」的套路，脸色一沉：「红娘你可别忽悠我们！」（双方信任下降，口碑受损）`
        };
      }

      pair.bond.forceVal += item.forceVal;
      pair.bond.usedItems.push(item.name);
      // 温和口才还能顺便加一点常规印象分
      if (item.id === 'sweet_tongue') {
        pair.bond.bonusA = clamp((pair.bond.bonusA || 0) + 6, -20, 32);
      } else {
        pair.male.willingness = clamp(pair.male.willingness - 5, 10, 100);
        pair.female.willingness = clamp(pair.female.willingness - 5, 10, 100);
        if (item.repPenalty) this.changeReputation(item.repPenalty, `动用了「${item.name}」硬劝`);
      }

      this.saveGame();
      const refreshed = this.evaluatePair(maleId, femaleId);
      return {
        ok: true,
        backfired: false,
        pair: refreshed,
        msg: `施展「${item.name}」成功！当前强扭说合值达 ${refreshed.forceTotal}/100${refreshed.canForceMarry ? '，已可拍板勉强成婚（注意婚后反噬风险）！' : '。'}`
      };
    }

    // 拍板领证成单（支持两情相悦正常成婚 & 强扭勉强成婚）
    finalizeMarriage(maleId, femaleId, isForced = false, {batch=false} = {}) {
      const officeBlock=this.matchboardFriendRestriction(maleId,femaleId);if(officeBlock)return {ok:false,msg:officeBlock};
      const pair = this.evaluatePair(maleId, femaleId);
      if (!pair) return { ok: false, msg: '配对不存在' };
      if(pair.restrictedPair||pair.preferenceReason)return {ok:false,msg:pair.preferenceReason||'这组不能安排交往或婚配。'};
      if ((pair.male.age || 0) < 18 || (pair.female.age || 0) < 18) {
        return { ok: false, msg: '16~17 岁仅支持同龄青春交友建档，暂不可办理领证成婚' };
      }
      if(batch&&this.isWeddingConflict(pair.male,pair.female))
        return {ok:false,msg:'职业冲突会导致婚礼失败，已跳过，双方仍在名册。'};
      const arrestHit = this.triggerWeddingArrestIfConflict(pair.male, pair.female, { source: 'finalizeMarriage' });
      if (arrestHit) return arrestHit;
      if (!isForced && !pair.canNormalMarry) {
        return { ok: false, msg: '双方接受度尚未双双达到70（或还未约见确认），暂无法正常领证' };
      }
      if (isForced && pair.forceTotal < 100) {
        return { ok: false, msg: `说合强制值尚未满 100（当前 ${pair.forceTotal}/100）` };
      }

      return this.commitGameplay('marriage', 'finalizeMarriage', () => {
        const { male, female, maleView, femaleView, forceTotal } = pair;
        const cfg = window.GAME_CONFIG;

        // 计算谢媒费 + 异业联盟返佣
        const mBase = (cfg.WEALTH_TIERS[male.wealthTier] || cfg.WEALTH_TIERS[2]).baseFee;
        const fBase = (cfg.WEALTH_TIERS[female.wealthTier] || cfg.WEALTH_TIERS[2]).baseFee;
        const repTier = this.getReputationTier();
        const festMult = this.getCurrentFestival()?.feeMult || 1.0;
        const redPacketMult = (0.95 + Math.random() * 0.4) * repTier.feeBonus * festMult * (window.M3TownEffects?.fee(this,male,female) || 1);
        let fee = Math.round(((mBase + fBase) / 2) * redPacketMult);

        let rebate = 0;
        this.state.alliances.forEach((aid) => {
          const al = cfg.ALLIANCES.find(a => a.id === aid);
          if (al) rebate += al.rebate;
        });

        let totalEarned = fee + rebate;
        this.state.money += totalEarned;
        this.state.stats.totalIncome += totalEarned;
        this.state.stats.totalDeals += 1;
        if (isForced) this.state.stats.forcedDeals += 1;

        // 初始婚姻满意度（第7.3节）
        const avgA = (maleView.total + femaleView.total) / 2;
        const photoBonus = this.state.alliances.includes('ally_photo') ? 6 : 0;
        const initSat = isForced
          ? clamp(Math.round(16 + (forceTotal - 100) * 0.3), 10, 28)
          : clamp(Math.round(58 + (avgA - 70) * 0.9 + photoBonus), 50, 94);

        const harmony = Math.round((maleView.breakdown.personality + femaleView.breakdown.personality) / 2);

        male.marriageCount = (typeof male.marriageCount === 'number' ? male.marriageCount : 0) + 1;
        female.marriageCount = (typeof female.marriageCount === 'number' ? female.marriageCount : 0) + 1;

        const marriageRecord = {
          id: 'mar_' + (this.uid++),
          male: JSON.parse(JSON.stringify(male)),
          female: JSON.parse(JSON.stringify(female)),
          forced: isForced,
          warmCount: 0,
          warmedSuccess: false,
          satisfaction: initSat,
          compatibility: this.computeInitialCompatibility(male, female, pair, isForced),
          startedLowCompat: this.computeInitialCompatibility(male, female, pair, isForced) < 45,
          lastDelta: 0,
          traitHarmony: harmony,
          feeCollected: fee,
          monthsMarried: 0,
          marriedDate: this.getDateString(),
          children: [],
          unrevealedSecrets: [male, female]
            .filter(p => p && p.hiddenTrait && p.hiddenTrait !== 'none' && !p.unlockedHidden)
            .map(p => ({ memberId: p.id, name: p.name, traitId: p.hiddenTrait, erupted: false }))
        };

        this.ensureMarriagePatience(marriageRecord);
        window.HouseholdRelations.attachContinuations(marriageRecord);
        this.state.marriages.unshift(marriageRecord);
        window.PrivateCompanion?.closeOnMarriage(this,marriageRecord);
        window.FamilyLife.attachPremaritalChildren(this,marriageRecord);
        window.ChildCustody.attach(this,marriageRecord);
        if (male.gender === female.gender) {
          this.unlockAchievement('match_bridge_rainbow', '彩虹红娘', '以尊重与专业促成同性伴侣喜结良缘');
        }

        // 从在库单身名单移除并重选下一对
        this.state.members = this.state.members.filter(m => m.id !== male.id && m.id !== female.id);
        Object.keys(this.state.pairBonds).forEach((k) => {
          if (k.startsWith(male.id + '|') || k.endsWith('|' + male.id) || k.startsWith(female.id + '|') || k.endsWith('|' + female.id)) {
            delete this.state.pairBonds[k];
          }
        });
        const nextM = this.state.members.find(m => m.gender === 'M');
        const nextF = this.state.members.find(m => m.gender === 'F');
        this.state.selectedMaleId = nextM ? nextM.id : null;
        this.state.selectedFemaleId = nextF ? nextF.id : null;

        // 口碑扩散与熟人涟漪（第8.3节）
        if (isForced) {
          this.changeReputation({ success: 3, conscience: -6 }, `${male.name}与${female.name}勉强办了喜酒`);
          this.addHandbook('强扭成单', `${male.name}与${female.name}在百般说合下勉强领证（收谢媒费 ¥${fee}）。这单，我心里不太踏实……`);
        } else {
          this.changeReputation({ reliable: 4, success: 5, conscience: 3, prestige: 2 }, `${male.name}与${female.name}欢喜结良缘`);
          this.addHandbook('喜结良缘', `${male.name}与${female.name}两情相悦喜领红本！收谢媒红包 ¥${fee}${rebate ? ' + 联盟返佣 ¥' + rebate : ''}。`);
          this.state.skills.eloquence = clamp(this.state.skills.eloquence + 1, 1, 100);
          this.state.skills.insight = clamp(this.state.skills.insight + 1, 1, 100);

          // 口碑涟漪概率直接吸引一位亲友转介绍登门！
          if (Math.random() < 0.65 && !(window.A5Residents?.room(this) <= 0)) {
            const refGuest = this.generateRandomCharacter(pick(['park', 'teachers', 'milktea']), { highQuality: true });
            refGuest.walkInType = 'referral';
            refGuest.walkInTypeLabel = '喜酒亲友转介绍';
            refGuest.source = `${male.name}婚礼亲友转介绍`;
            refGuest.willingness = 88;
            refGuest.trust = 84;
            refGuest.knownMainTrait = true;
            this.state.walkIns.unshift(refGuest);
          }
        }

        if (male.age >= 50 && female.age >= 50) {
          this.unlockAchievement('silver_love', '桑榆晚晴第一对', '成功促成一对银发长者搭伴安度晚年');
        }
        if (this.state.stats.totalDeals === 1) {
          this.unlockAchievement('first_deal', '开张第一挂鞭炮', '促成红线事务所开业以来的第一桩姻缘');
        }

        this.recordWeeklyProgress('goal_match', 1);
        if (!isForced) {
          this.state.stats.matchStreak = (this.state.stats.matchStreak || 0) + 1;
          this.state.stats.bestStreak = Math.max(this.state.stats.bestStreak || 0, this.state.stats.matchStreak);
          this.checkCareerAchievements();
          if (this.state.stats.matchStreak >= 2) {
            const streakBonus = this.state.stats.matchStreak * 200 + (this.hasStaff('promoter_wang') ? 120 : 0);
            this.state.money += streakBonus;
            this.state.stats.totalIncome += streakBonus;
            totalEarned += streakBonus;
            this.changeReputation({ prestige: 2 }, `红娘 ${this.state.stats.matchStreak} 连击喜事（额外喜钱 +¥${streakBonus}）`);
          }
          if (male.gender === female.gender && window.RelationshipOrientation.mutual(male,female)) {
            this.changeReputation({ conscience: 5, discreet: 5 }, '尊重真爱，为同性伴侣牵成暖心良缘');
            this.unlockAchievement('rainbow_thread', '彩线良缘', '以善意与保密促成一对同性伴侣的真挚归宿');
          }
        } else {
          this.state.stats.matchStreak = 0;
        }
        if (!isForced && (male.isUnmarriedPregnant || female.isUnmarriedPregnant)) {
          this.changeReputation({ conscience: 6, reliable: 3 }, '真心护航未婚先孕准妈妈收获温暖归宿');
        }
        this.checkCommissions('marriage', { male, female, isForced });
        this.applyNewMarriageDistrict(marriageRecord);
        window.M3123Harmony?.start(this,marriageRecord);
        this.saveGame();
        this.emit('marriage_created', { marriage: marriageRecord, totalEarned, isForced });
        return { ok: true, marriage: marriageRecord, totalEarned };
      }, batch);
    }

    // ====================== 婚后跟踪关怀与事件处理 ======================
    applyNewMarriageDistrict(marriage) {
      const left=marriage?.male,right=marriage?.female;
      if(!left?.id||!right?.id||left.id===right.id)return;
      // The legacy male/female keys are display slots; same-sex pairs use the left slot.
      const anchor=left.gender!==right.gender&&right.gender==='M'?right:left;
      const district=typeof anchor.district==='string'?anchor.district.trim():'';
      if(!district)return;
      const roster=window.FamilyLife.roster(this);
      for(const person of [left,right]){
        for(const copy of new Set([person,...(roster.get(person.id)||[])]))copy.district=district;
      }
    }

    computeInitialCompatibility(male, female, pairEval = null, isForced = false) {
      if (!male || !female) return 55;
      let baseAvg = 58;
      let persAvg = 12;
      try {
        if (pairEval && pairEval.maleView && pairEval.femaleView) {
          baseAvg = (pairEval.maleView.total + pairEval.femaleView.total) / 2;
          persAvg = ((pairEval.maleView.breakdown?.personality || 12) + (pairEval.femaleView.breakdown?.personality || 12)) / 2;
        } else if (typeof this.evaluateOneSide === 'function') {
          const mv = this.evaluateOneSide(male, female);
          const fv = this.evaluateOneSide(female, male);
          baseAvg = (mv.total + fv.total) / 2;
          persAvg = ((mv.breakdown?.personality || 12) + (fv.breakdown?.personality || 12)) / 2;
        }
      } catch (e) {}

      let score = baseAvg;
      if (persAvg >= 18) score += 6;
      else if (persAvg <= 8) score -= 10;

      // 生活习惯、居住与街区契合
      if (male.lifeAttrs && female.lifeAttrs) {
        if (male.lifeAttrs.habit && male.lifeAttrs.habit === female.lifeAttrs.habit) score += 5;
        if (male.lifeAttrs.housing && male.lifeAttrs.housing === female.lifeAttrs.housing) score += 3;
      }
      if (male.district && female.district && male.district === female.district) score += 3;

      // 共同标签 / 职业协同
      const mTags = new Set(Array.isArray(male.charmTags) ? male.charmTags : []);
      const fTags = new Set(Array.isArray(female.charmTags) ? female.charmTags : []);
      if (Array.from(fTags).some(t => mTags.has(t))) score += 4;
      const jobGroups = [/医|护|药/, /师|教|图书/, /厨|餐|茶|饮/, /农|果|花/, /商|店|摊|售/];
      if (male.job && female.job && jobGroups.some(rx => rx.test(male.job) && rx.test(female.job))) {
        score += 4;
      }

      // 取向与年龄跨度
      const compatibleOrientation=window.RelationshipOrientation.mutual(male,female);
      if (male.gender===female.gender&&compatibleOrientation) score += 6;
      else if (male.gender!==female.gender&&!compatibleOrientation) score -= 18;
      const ageGap = Math.abs((male.age || 28) - (female.age || 28));
      if (ageGap <= 5) score += 4;
      else if (ageGap >= 14) score -= 8;

      // 学历契合度（学历相近有共同话题，差距过大易生观念分歧）
      const eduComp = this.getEducationCompatibility(male.edu, female.edu);
      score += eduComp.delta;

      // 介意有前任冲突扣减契合度
      const mExLen = Array.isArray(male.exes) ? male.exes.length : 0;
      const fExLen = Array.isArray(female.exes) ? female.exes.length : 0;
      if ((male.preferNoEx && fExLen > 0) || (female.preferNoEx && mExLen > 0)) {
        score -= 8;
      }

      // 特殊/待业职业（失足妇女 / 无业游民）对契合度的现实摩擦
      const mJob = male.job || '';
      const fJob = female.job || '';
      if (mJob === '失足妇女') score -= 10;
      else if (mJob === '无业游民') score -= 5;
      if (fJob === '失足妇女') score -= 10;
      else if (fJob === '无业游民') score -= 5;

      // 「五十度灰」过往显著降低单身相亲契合度
      const getFifty = p => {
        if (!p || !p.id) return 0;
        const prof = this.state?.n2?.profiles?.['p:' + p.id];
        return Math.max(0, Math.floor(Number(prof?.fiftyShadesCount) || 0), Math.floor(Number(p.fiftyShadesCount) || 0));
      };
      if (male.status === 'single' && getFifty(male) > 0) score -= 22;
      if (female.status === 'single' && getFifty(female) > 0) score -= 22;

      // 婚前未解心事扣减长期契合度
      const unrevCount = [male, female].filter(p => p && p.hiddenTrait && p.hiddenTrait !== 'none' && !p.unlockedHidden).length;
      score -= unrevCount * 4;

      if (isForced) {
        score = Math.min(62, score - 14);
      }
      return clamp(Math.round(score), 12, 98);
    }

    ensureMarriagePatience(m) {
      if (!m) return { male: 75, female: 75 };
      const sat = typeof m.satisfaction === 'number' ? m.satisfaction : 65;
      const comp = typeof m.compatibility === 'number' ? m.compatibility : 60;
      const base = clamp(Math.round(sat * 0.55 + comp * 0.45 + (m.forced ? -10 : 6)), 20, 96);
      if (!m.spousePatience || typeof m.spousePatience !== 'object') {
        const pendM = Array.isArray(m.unrevealedSecrets) && m.male && m.unrevealedSecrets.some(s => !s.erupted && !s.resolved && s.memberId !== m.male.id);
        const pendF = Array.isArray(m.unrevealedSecrets) && m.female && m.unrevealedSecrets.some(s => !s.erupted && !s.resolved && s.memberId !== m.female.id);
        m.spousePatience = {
          male: clamp(base + (pendM ? -8 : 2), 12, 98),
          female: clamp(base + (pendF ? -8 : -1), 12, 98)
        };
      } else {
        if (typeof m.spousePatience.male !== 'number' || Number.isNaN(m.spousePatience.male)) m.spousePatience.male = base;
        if (typeof m.spousePatience.female !== 'number' || Number.isNaN(m.spousePatience.female)) m.spousePatience.female = base;
        m.spousePatience.male = clamp(Math.round(m.spousePatience.male), 0, 100);
        m.spousePatience.female = clamp(Math.round(m.spousePatience.female), 0, 100);
      }
      if (!m.spouseGrievance || typeof m.spouseGrievance !== 'object') {
        m.spouseGrievance = {
          male: m.spousePatience.male >= 75 ? '对这段婚姻安心包容' : '盼着平时多些交流与体谅',
          female: m.spousePatience.female >= 75 ? '对这段婚姻安心包容' : '盼着平时多些陪伴与倾听'
        };
      }
      return m.spousePatience;
    }

    getSpousePatience(m, role = 'female') {
      const sp = this.ensureMarriagePatience(m);
      return role === 'male' ? sp.male : sp.female;
    }

    getSpousePatienceStatus(val, reason = '') {
      const v = clamp(Math.round(typeof val === 'number' ? val : 70), 0, 100);
      if (v >= 75) {
        return { value: v, tier: 'calm', icon: '😊', label: '安心包容', tone: 'jade', pulse: false, reason: reason || '情绪平稳，对这段婚姻安心包容' };
      }
      if (v >= 50) {
        return { value: v, tier: 'tired', icon: '😮‍💨', label: '略感疲惫', tone: 'gold', pulse: false, reason: reason || '日常琐事小有疲惫，适时聊两句能舒心' };
      }
      if (v >= 25) {
        return { value: v, tier: 'weary', icon: '😣', label: '委屈忍耐', tone: 'warn', pulse: false, reason: reason || '心里攒着委屈，亟需红娘单独谈心开解' };
      }
      return { value: v, tier: 'limit', icon: '💢', label: '快到极限', tone: 'danger', pulse: true, reason: reason || '忍耐度逼近底线，再不开解容易引发婚变！' };
    }

    counselMarriedSpouse(marriageId, role = 'female', mode = 'listen') {
      const m = (this.state.marriages || []).find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该已婚家庭记录' };
      if (this.isMarriageArchived(m)) return { ok: false, msg: '该家庭已归档封存，满意度已永久锁定' };
      const rKey = role === 'male' ? 'male' : 'female';
      const spouse = m[rKey];
      if (!spouse) return { ok: false, msg: '未找到对应伴侣档案' };
      this.ensureMarriagePatience(m);

      const ymKey = `${this.state.year}-${this.state.month}`;
      if (mode === 'harsh') {
        const beforePat = m.spousePatience[rKey];
        const patDrop = -10;
        const satDrop = -6;
        const compDrop = -4;
        m.spousePatience[rKey] = clamp(beforePat + patDrop, 0, 100);
        m.satisfaction = clamp((m.satisfaction || 60) + satDrop, 0, 100);
        const curComp = typeof m.compatibility === 'number'
          ? m.compatibility
          : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
        m.compatibility = clamp(curComp + compDrop, 0, 100);
        m.spouseGrievance[rKey] = '觉得被敷衍冷落，心更凉了';
        m[`lastCounsel_${rKey}`] = ymKey;
        this.changeReputation({ conscience: -2 }, `对${spouse.name}的婚后倾诉敷衍冷淡`);
        this.addEventLog(
          '谈心失和',
          `与 ${spouse.name}（${m.male.name} & ${m.female.name}）谈心时敷衍说重话，忍耐度 ${beforePat} → ${m.spousePatience[rKey]}（${patDrop}），满意 ${satDrop} / 契合 ${compDrop}`,
          'crisis'
        );
        this.saveGame();
        return {
          ok: true,
          negative: true,
          patience: m.spousePatience[rKey],
          satisfaction: m.satisfaction,
          compatibility: m.compatibility,
          msg: `你语气冷淡敷衍了${spouse.name}的委屈，对方沉默转身（满意${satDrop} / 契合${compDrop} / 忍耐${patDrop}）`
        };
      }
      const isTreat = mode === 'treat';
      const cdKey = isTreat ? `lastTreat_${rKey}` : `lastCounsel_${rKey}`;

      const cost = isTreat ? 40 : 0;
      if (cost > 0 && this.state.money < cost) {
        return { ok: false, msg: `资金不足 ¥${cost}，可先选择免费倾听委屈开解` };
      }
      if (cost > 0) {
        this.state.money -= cost;
        this.state.stats.totalExpense += cost;
      }

      m[cdKey] = ymKey;
      const beforePat = m.spousePatience[rKey];
      const patGain = isTreat ? 28 : 14;
      const satGain = isTreat ? 6 : 3;
      const compGain = isTreat ? 4 : 2;
      m.spousePatience[rKey] = clamp(beforePat + patGain, 0, 100);
      m.satisfaction = clamp((m.satisfaction || 60) + satGain, 0, 100);
      const curComp = typeof m.compatibility === 'number'
        ? m.compatibility
        : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
      m.compatibility = clamp(curComp + compGain, 5, 100);
      m.spouseGrievance[rKey] = m.spousePatience[rKey] >= 75
        ? '经红娘暖心开解后豁然开朗，对婚姻重拾包容'
        : '委屈说出来舒坦了不少，愿意再多给彼此一点耐心';

      if (isTreat) {
        this.changeReputation({ conscience: 2, reliable: 1 }, `为${spouse.name}安排婚后减压开解`);
      } else {
        this.changeReputation({ conscience: 1 }, `倾听并开解${spouse.name}的婚后委屈`);
      }
      this.state.stats.patienceCounsels = (this.state.stats.patienceCounsels || 0) + 1;
      if (this.state.stats.patienceCounsels >= 3) {
        this.unlockAchievement('patience_healer', '情绪摆渡人', '通过婚后谈心开解累计安抚 3 次伴侣忍耐度，守住细水长流的温柔');
      }
      this.addEventLog(
        isTreat ? '婚姻减压' : '婚姻开解',
        `${isTreat ? '花费 ¥40 为' : '免费倾听并开解'} ${spouse.name}（${m.male.name} & ${m.female.name}），TA的婚姻忍耐度 ${beforePat} → ${m.spousePatience[rKey]}（+${patGain}）`,
        'general'
      );
      if(isTreat)this.recordMarriageDateGoal(m);
      this.saveGame();
      return {
        ok: true,
        marriage: m,
        role: rKey,
        patience: m.spousePatience[rKey],
        patGain,
        satGain,
        compGain,
        cost,
        msg: isTreat
          ? `安排了减压小聚（-¥40），${spouse.name}的婚姻忍耐度 +${patGain}（当前 ${m.spousePatience[rKey]}/100），满意度 +${satGain}、契合度 +${compGain}！`
          : `耐心倾听并开解了${spouse.name}的委屈，TA的婚姻忍耐度 +${patGain}（当前 ${m.spousePatience[rKey]}/100），满意度 +${satGain}、契合度 +${compGain}！`
      };
    }

    getMarriageRiskProfile(m) {
      if (!m) {
        return { compatibility: 60, tier: 'mid', label: '磨合中', affairRisk: 0.16, twistRatio: 0.38, monthlyDivorceChance: 0, monthlySatBonus: 0, minPatience: 75, riskHint: '常规风险' };
      }
      const sp = this.ensureMarriagePatience(m);
      const minPatience = Math.min(sp.male, sp.female);
      const patAffairAdd = minPatience < 25 ? 0.14 : (minPatience < 45 ? 0.06 : 0);
      const patDivorceAdd = minPatience < 25 ? 0.12 : (minPatience < 40 ? 0.04 : 0);
      const comp = (typeof m.compatibility === 'number' && !Number.isNaN(m.compatibility))
        ? clamp(Math.round(m.compatibility), 0, 100)
        : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
      const sat = typeof m.satisfaction === 'number' ? m.satisfaction : 60;
      const forced = Boolean(m.forced);

      if (comp < 45) {
        const affairRisk = Math.min(0.68, 0.42 + (sat <= 52 ? 0.08 : 0) + (forced ? 0.06 : 0) + patAffairAdd);
        const monthlyDivorceChance = Math.min(0.42, (sat < 70 ? 0.18 : 0.09) + (comp < 30 ? 0.08 : 0) + patDivorceAdd);
        return {
          compatibility: comp,
          tier: 'low',
          label: '低契合 · 隐患',
          affairRisk,
          twistRatio: 0.12,
          monthlyDivorceChance,
          monthlySatBonus: -3,
          riskHint: '出轨与主动闹离婚风险显著偏高，单靠送礼难治本'
        };
      }
      if (comp >= 75) {
        const affairRisk = Math.min(0.24, 0.04 + (sat <= 45 ? 0.02 : 0) + (forced ? 0.02 : 0) + patAffairAdd);
        return {
          compatibility: comp,
          tier: 'high',
          label: '高契合',
          affairRisk,
          twistRatio: 0.85,
          monthlyDivorceChance: patDivorceAdd,
          monthlySatBonus: 2,
          riskHint: '感情根基稳固，极少出轨或闹离，流言多为暖心误会'
        };
      }
      const affairRisk = clamp(0.16 + (sat <= 52 ? 0.10 : (sat >= 75 ? -0.04 : 0)) + (forced ? 0.08 : 0) + patAffairAdd, 0.08, 0.48);
      const monthlyDivorceChance = (sat <= 30 ? 0.03 : 0) + patDivorceAdd;
      return {
        compatibility: comp,
        tier: 'mid',
        label: '磨合中',
        affairRisk,
        twistRatio: 0.38,
        monthlyDivorceChance,
        monthlySatBonus: 0,
        riskHint: '处于常规磨合期，定期回访支招可稳步提升契合度'
      };
    }

    careMarriedCouple(marriageId, actionType) {
      const m = this.state.marriages.find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该夫妻档案' };

      if (this.isMarriageArchived(m)) return {ok:false,msg:'该家庭已归档，不能再调整。'};

      if (actionType === 'date_gift') {
        const cost = m.forced ? 380 : 200;
        if (this.state.money < cost) return { ok: false, msg: `资金不足 ¥${cost}` };
        this.state.money -= cost;
        this.state.stats.totalExpense += cost;
        m.satisfaction = clamp(m.satisfaction + 9, 0, 100);
        if (m.forced) {
          m.warmCount += 1;
          this.checkWarmUpInstant(m);
        }
        this.recordMarriageDateGoal(m);
        this.saveGame();
        return { ok: true, msg: `替${m.male.name}与${m.female.name}安排了纪念日小聚晚餐，两人重温温情（满意度 +9）！` };
      }

      if (actionType === 'heart_talk') {
        if (this.state.skills.insight < 26) return { ok: false, msg: '红娘眼力需 ≥26 才能主持深度真心话调解' };
        const ymKey = `${this.state.year}-${this.state.month}`;
        m.talkedThisMonth = ymKey;
        const talkBoost = 11 + (this.hasStaff('mediator_li') ? 4 : 0);
        m.satisfaction = clamp(m.satisfaction + talkBoost, 0, 100);
        if (m.forced) m.warmCount += 1;
        this.checkWarmUpInstant(m);
        this.saveGame();
        return { ok: true, msg: `你把小两口请回茶桌把心结摊开聊透，两人眼眶微红握手言和（满意度 +11）！` };
      }

      if (actionType === 'counsel') {
        const cost = 300;
        if (this.state.money < cost) return { ok: false, msg: '资金不足 ¥300' };
        if ((m.counselCount || 0) >= 2) return { ok: false, msg: '同一对夫妻最多接受 2 次婚姻辅导' };
        this.state.money -= cost;
        this.state.stats.totalExpense += cost;
        m.counselCount = (m.counselCount || 0) + 1;
        m.satisfaction = clamp(m.satisfaction + 13, 0, 100);
        if (m.forced) m.warmCount += 1;
        this.checkWarmUpInstant(m);
        this.saveGame();
        return { ok: true, msg: `完成系统婚姻家务与沟通辅导，小家庭关系稳固度大幅回升（满意度 +13）！` };
      }

      return { ok: false, msg: '未知关怀操作' };
    }

    // 婚后多维满意度回访模型（结合真实属性、住房、作息、职业与年纪）
    computeMarriageDimensions(m) {
      const a = m.male || {};
      const b = m.female || {};
      const la = a.lifeAttrs || {};
      const lb = b.lifeAttrs || {};
      const boosts = m.revisitBoosts || {};
      const avgAge = ((a.age || 30) + (b.age || 30)) / 2;
      const hasPregnant = Boolean(a.isUnmarriedPregnant || b.isUnmarriedPregnant);
      const allCharm = [...(a.charmTags || []), ...(b.charmTags || [])];
      const hasRichTag = allCharm.includes('有钱');
      const hasYouthTag = allCharm.includes('保养好') || allCharm.includes('显年轻');
      const isAdult = (a.age || 25) >= 18 && (b.age || 25) >= 18;
      const satBase = Math.round((m.satisfaction || 60) * 0.35);

      // 1. 经济方面
      let finances = 40 + satBase * 0.55;
      const wSum = (a.wealthTier || 2) + (b.wealthTier || 2);
      const wGap = Math.abs((a.wealthTier || 2) - (b.wealthTier || 2));
      finances += (wSum - 3) * 6;
      if (wGap >= 2) finances -= 12;
      if (la.housing === '县城全款房' || lb.housing === '县城全款房') finances += 10;
      else if (la.housing === '按揭商品房' || lb.housing === '按揭商品房') finances -= 5;
      else if (la.housing === '租房过渡' && lb.housing === '租房过渡') finances -= 10;
      if ([la.savings, lb.savings].includes('攒有首付')) finances += 8;
      if ([la.savings, lb.savings].includes('无债月光') || [la.savings, lb.savings].includes('手里紧巴')) finances -= 9;
      if ([la.savings, lb.savings].includes('背有房贷')) finances -= 6;
      if (avgAge >= 28 && avgAge <= 46) finances -= 5; // 育儿与赡养开支压力期
      else if (avgAge >= 58) finances += 7; // 退休养老金相对稳当
      if (hasRichTag) finances += 8; // 经济底子厚实
      const children = Array.isArray(m.children) ? m.children : [];
      const childCount = children.length;
      const hasInfant = children.some(c => this.getChildAgeMonths(c) < 12);
      if (hasPregnant) finances -= 8; // 产检与育儿准备开支
      if (childCount > 0) finances -= Math.min(14, childCount * (hasRichTag ? 2 : 4)); // 育儿开支（有钱可缓释）
      finances += (boosts.finances || 0);
      finances = clamp(Math.round(finances), 15, 100);

      // 2. 餐饮方面
      let dining = 45 + satBase * 0.5;
      const cookBonus = [la.habit, lb.habit].filter(h => h === '爱做饭收拾').length * 11;
      const foodJob = ((a.job || '') + (b.job || '')).match(/烘焙|厨|早餐|熟食|面馆|烧烤|茶/);
      dining += cookBonus + (foodJob ? 10 : 0);
      const shiftMismatch = ([la.habit, lb.habit].includes('早睡晨练') && [la.habit, lb.habit].includes('熬夜倒班'));
      if (shiftMismatch) dining -= 11;
      if (avgAge >= 55) dining += 6; // 年长夫妻更规律爱热汤热饭
      if (finances < 45) dining -= 5;
      if (hasPregnant) dining += (cookBonus > 0 ? 6 : -5); // 孕期营养照料
      dining += (boosts.dining || 0);
      dining = clamp(Math.round(dining), 15, 100);

      // 3. 性生活与亲密（18+夫妻写实、克制、重在体力节奏/私密空间/作息/情绪）
      let intimacy = 42 + satBase * 0.55;
      if (m.forced) intimacy -= 22;
      else if (m.warmedSuccess) intimacy += 8;
      if (avgAge >= 20 && avgAge <= 38) intimacy += 10;
      else if (avgAge >= 39 && avgAge <= 52) intimacy += 2;
      else if (avgAge >= 53) intimacy -= 4; // 偏温和温存与相互体贴
      if (la.housing === '父母同住自建房' || lb.housing === '父母同住自建房') intimacy -= 10;
      else if (la.housing === '县城全款房' || lb.housing === '县城全款房' || la.housing === '按揭商品房' || lb.housing === '按揭商品房') intimacy += 6;
      const nightWork = ((a.job || '') + (b.job || '')).match(/夜市|货车|大巴|倒班|外卖/) || [la.habit, lb.habit].includes('熬夜倒班');
      if (nightWork) intimacy -= 9;
      if ([la.habit, lb.habit].includes('轻微烟瘾')) intimacy -= 6;
      if (finances < 45) intimacy -= 8;
      if (hasYouthTag) intimacy += 5; // 保养得当精力状态佳
      if (hasPregnant) intimacy -= 6; // 孕期偏重休养与温和陪伴
      if (hasInfant) intimacy -= 4; // 照看周岁内幼宝略显忙碌
      intimacy += (boosts.intimacy || 0);
      intimacy = clamp(Math.round(intimacy), 15, 100);

      // 4. 作息与陪伴
      let rhythm = 44 + satBase * 0.55;
      if (shiftMismatch) rhythm -= 12;
      if (la.habit === '喜欢养猫狗' && lb.habit === '喜欢养猫狗') rhythm += 10;
      const ageGap = Math.abs((a.age || 30) - (b.age || 30));
      if (ageGap <= 4) rhythm += 6;
      else if (ageGap >= 12) rhythm -= 9;
      if ([a,b].some(person=>person.isRareOccupation&&!person.careerResetDone&&!contestedCareer(person.job))) rhythm -= 7;
      if ((m.monthsMarried || 0) >= 6) rhythm += 6;
      if (hasPregnant) rhythm += 5; // 共同迎接新生命更顾家
      if (childCount > 0) rhythm += Math.min(12, childCount * 4); // 孩子带来温暖家庭烟火气
      rhythm += (boosts.rhythm || 0);
      rhythm = clamp(Math.round(rhythm), 15, 100);

      const dims = { finances, dining, intimacy, rhythm };
      const labels = {
        finances: '经济与账本',
        dining: '三餐与餐饮',
        intimacy: isAdult ? '性生活与亲密' : '陪伴与默契',
        rhythm: '作息与陪伴'
      };

      const feedback = {
        finances: finances >= 75
          ? (avgAge >= 58 ? '退休金与积蓄都稳当，手头宽裕不愁花销。' : '小两口收入搭得稳，账本清楚，攒钱有盼头。')
          : (finances >= 50
            ? '平常买菜日用够花，就是房贷或人情往来偶尔得精打细算。'
            : '手头确实有点紧，消费观和花钱节奏得坐下来好好商量。'),
        dining: dining >= 75
          ? '饭桌上天天有热乎菜，口味合得来，烟火气特别足。'
          : (dining >= 50
            ? '工作日凑合吃点，周末偶尔换着花样做顿拿手菜。'
            : '作息错开凑不到一块儿吃饭，常靠外卖或剩饭打发，容易起小摩擦。'),
        intimacy: !isAdult
          ? '年纪尚轻，彼此重在尊重与日常真诚陪伴。'
          : (intimacy >= 75
            ? (avgAge >= 55 ? '虽不如年轻时折腾，但牵手唠嗑、相互温存体贴，格外踏实。' : '关起门来有自己的小空间，体力与情绪都合拍，亲密感满满。')
            : (intimacy >= 50
              ? (avgAge >= 55 ? '身子骨偶有疲乏，多些拥抱与体谅便觉得心安。' : '工作忙起来偶有提不起劲的时候，但只要留点独处时光就能升温。')
              : (m.forced
                ? '毕竟当初有些勉强，心里还没完全敞开，亲密感明显偏弱。'
                : (la.housing === '父母同住自建房' || lb.housing === '父母同住自建房'
                  ? '和长辈住得近私密性不够，加上作息累，亲密生活容易敷衍冷淡。'
                  : '熬夜跑班、压力大加上烟味或小矛盾，晚上各刷各的手机少了温存。')))),
        rhythm: rhythm >= 75
          ? '一个早起一个晚歇都能彼此体谅，日常陪伴舒心自然。'
          : (rhythm >= 50
            ? '大部分时候挺合拍，偶尔因生活小习惯互相嘟囔两句。'
            : '作息节奏或年龄代沟拉大了距离，需要刻意留出共同话题。')
      };

      const order = Object.entries(dims).sort((x, y) => x[1] - y[1]);
      const weakestKey = order[0][0];
      const overall = Math.round((finances + dining + intimacy + rhythm) / 4);

      return { overall, weakestKey, dims, labels, feedback, isAdult };
    }

    // ====================== 婚史次数格式化、道具铺、回访归档与劝离婚 ======================
    formatMarriageCount(char, isCurrentlyMarried = false) {
      if (!char) return '未婚';
      const cn = ['零', '头', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
      const rawCount = typeof char.marriageCount === 'number'
        ? char.marriageCount
        : ((char.divorcedReturn || char.marital === '离异' || char.marital === '丧偶') ? 1 : 0);
      if (isCurrentlyMarried) {
        const n = Math.max(1, rawCount);
        return (cn[n] || n) + '婚';
      }
      if (rawCount <= 0) return '未婚';
      const nextN = rawCount + 1;
      return (cn[nextN] || nextN) + '婚待配';
    }

    getMarriageCountShort(char, isCurrentlyMarried = false) {
      if (!char) return '未婚';
      const cn = ['零', '头', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
      const rawCount = typeof char.marriageCount === 'number'
        ? char.marriageCount
        : ((char.divorcedReturn || char.marital === '离异' || char.marital === '丧偶') ? 1 : 0);
      if (isCurrentlyMarried) {
        const n = Math.max(1, rawCount);
        return (cn[n] || n) + '婚';
      }
      if (rawCount <= 0) return '未婚';
      const nextN = rawCount + 1;
      return (cn[nextN] || nextN) + '婚';
    }

    getPropCost(prop) {
      if (!prop) return 0;
      return this.hasStaff('stylist_chen') ? Math.round(prop.cost * 0.85) : prop.cost;
    }

    buyShopProp(propId) {
      const prop = (window.GAME_CONFIG.SHOP_PROPS || []).find(p => p.id === propId);
      if (!prop) return { ok: false, msg: '未找到该道具' };
      const finalCost = this.getPropCost(prop);
      if (this.state.money < finalCost) return { ok: false, msg: `资金不足，需要 ¥${finalCost}` };
      return this.commitGameplay('charge', 'buyShopProp', () => {
        this.state.money -= finalCost;
        this.state.stats.totalExpense += finalCost;
        this.state.inventory = this.state.inventory || {};
        this.state.inventory[propId] = (this.state.inventory[propId] || 0) + 1;
        this.saveGame();
        this.emit('prop_bought', { prop, count: this.state.inventory[propId] });
        return { ok: true, msg: `购入「${prop.name}」×1（当前持有 ${this.state.inventory[propId]} 件）`, prop, count: this.state.inventory[propId] };
      });
    }

    recordOccupationHistory(ch, oldJob, newJob, reason = '') {
      if (!ch || !oldJob || oldJob === newJob) return;
      if (!Array.isArray(ch.occupationHistory)) ch.occupationHistory = [];
      const last = ch.occupationHistory[ch.occupationHistory.length - 1];
      const lastJob = last ? (typeof last === 'string' ? last : last.job) : null;
      if (lastJob !== oldJob) {
        ch.occupationHistory.push({
          job: oldJob,
          to: newJob || '',
          date: this.getDateString ? this.getDateString() : '',
          reason: reason || '职业变更'
        });
        if (ch.occupationHistory.length > 10) {
          ch.occupationHistory = ch.occupationHistory.slice(-10);
        }
      }
    }

    computePartnerJobReaction(marriage, role, ch, oldJob, newJob) {
      if (!marriage || !ch || !newJob) return null;
      const selfKey = role === 'male' ? 'male' : 'female';
      const otherKey = selfKey === 'male' ? 'female' : 'male';
      const partner = marriage[otherKey];
      if (!partner) return null;

      const isSameSex = Boolean(marriage.male && marriage.female && marriage.male.gender === marriage.female.gender);
      const partnerTitle = isSameSex
        ? '伴侣'
        : (partner.gender === 'M' ? '丈夫' : '妻子');

      const wasSpecial = (oldJob === '失足妇女' || oldJob === '无业游民');
      let tier = 'steady';
      let patDelta = 5;
      let selfPatDelta = 4;
      let satDelta = 4;
      let compatDelta = 2;
      let grievance = '';
      let line = '';

      if (this.isUnderworldJob(newJob)) {
        tier = 'crisis';
        patDelta = -20;
        selfPatDelta = -12;
        satDelta = -15;
        compatDelta = -12;
        grievance = '极度担忧伴侣涉足江湖是非，整日提心吊胆';
        line = `${partnerTitle}${partner.name}听闻后脸色大变，急得眼眶发红：「你怎么能去混江湖？！这日子每天提心吊胆怎么过！」`;
      } else if (this.isPoliceJob(newJob)) {
        tier = 'prestigious';
        patDelta = 12;
        selfPatDelta = 8;
        satDelta = 9;
        compatDelta = 5;
        grievance = '';
        line = `${partnerTitle}${partner.name}由衷自豪地笑道：「穿上这身警服太有安全感了，家里街坊都夸你有担当！」`;
      } else if (this.isCelebrityJob(newJob)) {
        const isCircle = this.isCelebrityCompatJob(partner.job);
        tier = isCircle ? 'prestigious' : 'anxious';
        patDelta = isCircle ? 10 : -8;
        selfPatDelta = isCircle ? 8 : -2;
        satDelta = isCircle ? 8 : -6;
        compatDelta = isCircle ? 6 : -8;
        grievance = isCircle ? '' : '担心成名后狗仔跟拍与圈层差距拉开';
        line = isCircle
          ? `${partnerTitle}${partner.name}眼前一亮：「咱俩正好圈内强强联手，资源互助一起冲顶流！」`
          : `${partnerTitle}${partner.name}既惊喜又忐忑：「你成了大明星收入翻倍，可我只是普通人，怕以后聚少离多……」`;
      } else if (newJob === '失足妇女') {
        tier = 'crisis';
        patDelta = -18;
        selfPatDelta = -10;
        satDelta = -14;
        compatDelta = -10;
        grievance = '难以接受伴侣重入风尘';
        line = `${partnerTitle}${partner.name}听闻后脸色骤沉，沉默良久：「你怎么能走这条路……我们以后怎么面对街坊？」`;
      } else if (newJob === '无业游民') {
        tier = 'anxious';
        patDelta = -8;
        selfPatDelta = -4;
        satDelta = -6;
        compatDelta = -5;
        grievance = '担心家里生计与未来';
        line = `${partnerTitle}${partner.name}叹了口气：「闲着不是办法，家里开销不小，咱还是得慢慢找个踏实事做。」`;
      } else if (/公务员|医生|主治医师|律师|老师|教师|教授|科研|药师|国企|护士长|科员/.test(newJob)) {
        tier = 'prestigious';
        patDelta = 11;
        selfPatDelta = 8;
        satDelta = 8;
        compatDelta = 4;
        grievance = '';
        line = `${partnerTitle}${partner.name}欣喜地握住你的手：「${newJob}体面又稳定，咱家以后日子踏实多了，我打心底里替你骄傲！」`;
      } else if (/外卖|夜宵|夜店|DJ|KTV|调酒|直播|装修|工头|包工头|货车|代驾|大巴|烧烤|台球/.test(newJob)) {
        tier = 'stressful';
        patDelta = -1;
        selfPatDelta = -2;
        satDelta = 0;
        compatDelta = 0;
        grievance = '担心伴侣作息颠倒太辛苦';
        line = `${partnerTitle}${partner.name}有些心疼地叮嘱：「${newJob}跑夜班、赶进度太熬人了，赚钱归赚钱，千万注意身子和安全。」`;
      } else {
        tier = 'steady';
        patDelta = 6;
        selfPatDelta = 5;
        satDelta = 4;
        compatDelta = 2;
        grievance = '';
        line = `${partnerTitle}${partner.name}笑着点头鼓励：「${newJob}踏实又长久，只要你干得舒心，我一定全力支持你！」`;
      }

      // 若是从失足妇女/无业游民转回正经职业，额外给予「重新开始」的宽慰加成
      let reformBonus = false;
      if (wasSpecial && newJob !== '失足妇女' && newJob !== '无业游民') {
        reformBonus = true;
        patDelta += (oldJob === '失足妇女' ? 6 : 4);
        selfPatDelta += 5;
        satDelta += (oldJob === '失足妇女' ? 5 : 3);
        compatDelta += (oldJob === '失足妇女' ? 10 : 5);
        grievance = '';
        line += `（见你彻底告别「${oldJob}」重新开始，${partnerTitle}${partner.name}眼眶微红，如释重负）`;
      }

      const sp = this.ensureMarriagePatience ? this.ensureMarriagePatience(marriage) : null;
      if (sp) {
        sp[otherKey] = clamp((sp[otherKey] || 70) + patDelta, 0, 100);
        sp[selfKey] = clamp((sp[selfKey] || 70) + selfPatDelta, 0, 100);
      }
      if (!this.isMarriageArchived(marriage)) {
        marriage.satisfaction = clamp((marriage.satisfaction || 60) + satDelta, 0, 100);
        const curComp = (typeof marriage.compatibility === 'number' && !Number.isNaN(marriage.compatibility))
          ? marriage.compatibility
          : this.computeInitialCompatibility(marriage.male, marriage.female, null, Boolean(marriage.forced));
        marriage.compatibility = clamp(curComp + compatDelta, 0, 100);
      }
      if (!marriage.spouseGrievance) marriage.spouseGrievance = { male: '', female: '' };
      if (grievance) {
        marriage.spouseGrievance[otherKey] = grievance;
      } else if (patDelta > 0) {
        marriage.spouseGrievance[otherKey] = '';
        if (reformBonus) marriage.spouseGrievance[selfKey] = '';
      }

      const deltaParts = [
        `${partnerTitle}忍耐${patDelta >= 0 ? '+' : ''}${patDelta}`,
        `满意${satDelta >= 0 ? '+' : ''}${satDelta}`,
        compatDelta !== 0 ? `契合${compatDelta >= 0 ? '+' : ''}${compatDelta}` : ''
      ].filter(Boolean).join(' / ');

      const summary = `${line}（${deltaParts}）`;
      if (this.addEventLog) {
        const logCat = tier === 'crisis' ? 'affair' : (tier === 'prestigious' || reformBonus ? 'twist' : 'general');
        this.addEventLog('伴侣反应', `${ch.name}更换职业为「${newJob}」→ ${summary}`, logCat);
      }

      return {
        tier,
        partnerName: partner.name,
        partnerTitle,
        patDelta,
        selfPatDelta,
        satDelta,
        compatDelta,
        grievance,
        reformBonus,
        summary,
        line
      };
    }

    syncCharacterPortrait(ch, opts = {}) {
      if (!ch || !window.PortraitEngine) return null;
      const look = typeof window.PortraitEngine.refreshLookForAttributes === 'function'
        ? window.PortraitEngine.refreshLookForAttributes(ch, opts)
        : window.PortraitEngine.resolveLook(ch, { force: true });
      if (!look || !ch.id) return look;
      const syncOne = (other) => {
        if (!other || other === ch || other.id !== ch.id) return;
        other.look = Object.assign({}, look);
      };
      const s = this.state;
      if (s) {
        (s.members || []).forEach(syncOne);
        (s.walkIns || []).forEach(syncOne);
        (s.friends || []).forEach(fr => { if (fr) { syncOne(fr.male); syncOne(fr.female); } });
        (s.dating || []).forEach(d => { if (d) { syncOne(d.male); syncOne(d.female); } });
        (s.marriages || []).forEach(m => { if (m) { syncOne(m.male); syncOne(m.female); } });
      }
      return look;
    }

    findCharacterTarget(charId, opts = {}) {
      if(window.MonasticLife?.isUnavailable(this,charId))return null;
      if(opts?.outsideStyle){
        const person=window.HouseholdRelations?.portraitTarget(this,opts.outsideStyle);
        return person?.id===charId?{char:person,isOutside:true,isMarried:false,isFriend:false,isDating:false}:null;
      }
      const s = this.state;
      if (opts && opts.marriageId) {
        const m = (s.marriages || []).find(x => x.id === opts.marriageId);
        if (m) {
          if (opts.role === 'male' && m.male) return { char: m.male, isMarried: true, marriage: m, role: 'male' };
          if (opts.role === 'female' && m.female) return { char: m.female, isMarried: true, marriage: m, role: 'female' };
          if (m.male && m.male.id === charId) return { char: m.male, isMarried: true, marriage: m, role: 'male' };
          if (m.female && m.female.id === charId) return { char: m.female, isMarried: true, marriage: m, role: 'female' };
        }
      }
      if (opts && opts.friendId) {
        const fr = (s.friends || []).find(x => x.id === opts.friendId);
        if (fr) {
          if (opts.role === 'male' && fr.male) return { char: fr.male, isMarried: false, marriage: null, isFriend: true, friend: fr, isDating: false, dating: null, role: 'male' };
          if (opts.role === 'female' && fr.female) return { char: fr.female, isMarried: false, marriage: null, isFriend: true, friend: fr, isDating: false, dating: null, role: 'female' };
          if (fr.male && fr.male.id === charId) return { char: fr.male, isMarried: false, marriage: null, isFriend: true, friend: fr, isDating: false, dating: null, role: 'male' };
          if (fr.female && fr.female.id === charId) return { char: fr.female, isMarried: false, marriage: null, isFriend: true, friend: fr, isDating: false, dating: null, role: 'female' };
        }
      }
      if (opts && opts.datingId) {
        const d = (s.dating || []).find(x => x.id === opts.datingId);
        if (d) {
          if (opts.role === 'male' && d.male) return { char: d.male, isMarried: false, marriage: null, isFriend: false, friend: null, isDating: true, dating: d, role: 'male' };
          if (opts.role === 'female' && d.female) return { char: d.female, isMarried: false, marriage: null, isFriend: false, friend: null, isDating: true, dating: d, role: 'female' };
          if (d.male && d.male.id === charId) return { char: d.male, isMarried: false, marriage: null, isFriend: false, friend: null, isDating: true, dating: d, role: 'male' };
          if (d.female && d.female.id === charId) return { char: d.female, isMarried: false, marriage: null, isFriend: false, friend: null, isDating: true, dating: d, role: 'female' };
        }
      }
      if (!opts || (!opts.isMarried && !opts.isDating && !opts.isFriend)) {
        const mem = (s.members || []).find(m => m.id === charId);
        if (mem) return { char: mem, isMarried: false, marriage: null, isFriend: false, friend: null, isDating: false, dating: null, role: null };
      }
      for (const d of (s.dating || [])) {
        if (d.male && d.male.id === charId) return { char: d.male, isMarried: false, marriage: null, isFriend: false, friend: null, isDating: true, dating: d, role: 'male' };
        if (d.female && d.female.id === charId) return { char: d.female, isMarried: false, marriage: null, isFriend: false, friend: null, isDating: true, dating: d, role: 'female' };
      }
      for (const m of (s.marriages || [])) {
        if (m.male && m.male.id === charId) return { char: m.male, isMarried: true, marriage: m, isFriend: false, friend: null, isDating: false, dating: null, role: 'male' };
        if (m.female && m.female.id === charId) return { char: m.female, isMarried: true, marriage: m, isFriend: false, friend: null, isDating: false, dating: null, role: 'female' };
      }
      if(!opts?.isMarried&&!opts?.isDating){
        const fr=(s.friends||[]).find(fr=>[fr?.male?.id,fr?.female?.id].includes(charId));
        if(fr){const role=fr.male?.id===charId?'male':'female';return {char:fr[role],isMarried:false,marriage:null,isFriend:true,friend:fr,isDating:false,dating:null,role};}
      }
      return null;
    }

    setPortraitStyling(charId, styling, opts = {}) {
      const personal=Boolean(this.state.n2?.actorId);
      const target=personal?{char:window.N2?.actor()}:this.findCharacterTarget(charId,opts);
      if(personal&&target?.char?.id!==charId)return {ok:false,msg:'只能给本人换装。'};
      if (!target || !target.char) return {ok:false, msg:'请先为这位嘉宾建档。'};
      const next = window.PortraitEngine.normalizeStyling(target.char, styling);
      const s = this.state;
      const all = [
        ...(s.members || []),
        ...(s.walkIns || []),
        ...Object.values(s.sceneCandidates || {}).flat(),
        ...(window.FamilyLife?.roster?.(this)?.get?.(charId) || [])
      ];
      for (const item of [...(s.friends || []), ...(s.dating || []), ...(s.marriages || [])]) {
        if (item) all.push(item.male, item.female);
      }
      for (const ch of new Set([target.char, ...all])) {
        if (ch && ch.id === charId) ch.portraitStyling = { ...next };
      }
      window.PortraitEngine.clearCacheForCharacter(charId);
      this.saveGame();
      return {ok:true, styling:next};
    }

    useShopProp(charId, propId, opts = {}) {
      const cfg = window.GAME_CONFIG;
      const prop = (cfg.SHOP_PROPS || []).find(p => p.id === propId);
      if (!prop) return { ok: false, msg: '未找到该道具' };

      const target=this.findCharacterTarget(charId,opts);
      if (!target || !target.char) return { ok: false, msg: '未找到该人物档案' };
      const ch = target.char;
      if(propId==='prop_trait_coach'){
        const offered=Object.hasOwn(cfg.MAIN_TRAITS,opts.targetTrait)?cfg.MAIN_TRAITS[opts.targetTrait]:null;
        if(!offered||opts.targetTrait===ch.mainTrait||(offered.adultOnly&&!(ch.age>=18))){
          return {ok:false,msg:'请先手动选择一个可用且不同的性格目标，未消耗道具或现金。'};
        }
      }
      const isMarried = target.isMarried;
      const marriage = target.marriage;
      const isDating = Boolean(target.isDating);
      const dating = target.dating || null;
      const role = target.role;

      this.state.inventory = this.state.inventory || {};
      const owned = this.state.inventory[propId] || 0;
      const allowDirectBuy = opts.allowDirectBuy !== false;
      let paidCost = 0;
      let usedInventory = false;

      if (owned > 0) {
        usedInventory = true;
      } else if (allowDirectBuy) {
        const finalCost = this.getPropCost(prop);
        if (this.state.money < finalCost) {
          return { ok: false, msg: `现金不足，直接购买并使用「${prop.name}」需要 ¥${finalCost}` };
        }
        paidCost = finalCost;
      } else {
        return { ok: false, msg: `背包中暂无「${prop.name}」，请先到红娘道具铺购买` };
      }

      ch.charmTags = Array.isArray(ch.charmTags) ? ch.charmTags : [];
      ch.lifeAttrs = ch.lifeAttrs || { housing: '租房过渡', car: '暂无车', family: '父母开明健在', habit: '不抽烟不喝酒', savings: '略有存款' };
      let effectDesc = '';
      let needPortraitRefresh = false;

      const applyMarriedBoost = (satDelta, selfPatDelta, partnerPatDelta, compatDelta = 0, clearGrievance = false) => {
        if (!isMarried || !marriage) return;
        const sp = this.ensureMarriagePatience ? this.ensureMarriagePatience(marriage) : null;
        if (satDelta) marriage.satisfaction = clamp((marriage.satisfaction || 60) + satDelta, 0, 100);
        if (compatDelta && !this.isMarriageArchived(marriage)) {
          const curComp = (typeof marriage.compatibility === 'number' && !Number.isNaN(marriage.compatibility))
            ? marriage.compatibility
            : this.computeInitialCompatibility(marriage.male, marriage.female, null, Boolean(marriage.forced));
          marriage.compatibility = clamp(curComp + compatDelta, 0, 100);
        }
        if (sp) {
          const selfKey = role === 'male' ? 'male' : 'female';
          const otherKey = selfKey === 'male' ? 'female' : 'male';
          if (selfPatDelta) sp[selfKey] = clamp((sp[selfKey] || 70) + selfPatDelta, 0, 100);
          if (partnerPatDelta) sp[otherKey] = clamp((sp[otherKey] || 70) + partnerPatDelta, 0, 100);
          if (clearGrievance && marriage.spouseGrievance) {
            marriage.spouseGrievance[selfKey] = '';
            if (partnerPatDelta >= 12) marriage.spouseGrievance[otherKey] = '';
          }
        }
      };

      if (propId === 'prop_skincare') {
        if (!ch.charmTags.includes('保养好')) ch.charmTags.push('保养好');
        ch.appTier = clamp((ch.appTier || 2) + (ch.appTier < 4 ? 1 : 0), 1, 4);
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 3, 0, 12);
        applyMarriedBoost(4, 6, 8, 1, false);
        effectDesc = `获得「保养好」标签，外观提升至 ${ch.appTier} 星${isMarried ? '，婚后满意度+4、伴侣欣喜' : '，气色与眼缘明显提升'}！`;
      } else if (propId === 'prop_youth_style') {
        if (!ch.charmTags.includes('显年轻')) ch.charmTags.push('显年轻');
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 3, 0, 12);
        applyMarriedBoost(4, 6, 8, 1, false);
        if (ch.gender === 'F' && ch.age >= 40) {
          ch.useYoungPortrait = true;
          needPortraitRefresh = true;
          effectDesc = `获得「显年轻」标签，并解锁冻龄年轻立绘焕新${isMarried ? '，伴侣眼前一亮' : ''}！`;
        } else {
          effectDesc = `获得「显年轻」标签，穿搭气质焕然一新${isMarried ? '，婚后满意度+4' : ''}！`;
        }
      } else if (propId === 'prop_portrait_makeover') {
        const allTpls = (window.PortraitEngine && window.PortraitEngine.getTemplatesByGender)
          ? window.PortraitEngine.getTemplatesByGender(ch.gender, ch)
          : [];
        const age = ch.age || 28;
        let pool = allTpls.filter((tpl) => {
          if (ch.gender === 'F') {
            if (age < 38 && (tpl === 'f_elder_sixty' || tpl === 'f_senior_warm' || tpl === 'f_auntie_market')) return false;
            if (age >= 42 && !ch.useYoungPortrait && tpl === 'f_teen_fresh') return false;
          } else {
            if (age < 38 && (tpl === 'm_elder_sixty' || tpl === 'm_senior_scholar')) return false;
            if (age >= 42 && tpl === 'm_teen_campus') return false;
          }
          return true;
        });
        if (!pool.length) pool = allTpls;
        const curTpl = ch.look && ch.look.templateId;
        const diffPool = pool.filter(t => t !== curTpl);
        const pickPool = diffPool.length ? diffPool : pool;
        if (pickPool.length) {
          const nextTpl = pickPool[Math.floor(Math.random() * pickPool.length)];
          ch.look = Object.assign({}, ch.look || {}, { templateId: nextTpl, _v2Resolved: true, _manualLocked: true });
          if (window.PortraitEngine && window.PortraitEngine.clearCache) window.PortraitEngine.clearCache();
        }
        ch.appTier = clamp((ch.appTier || 2) + (ch.appTier < 4 ? 1 : 0), 1, 4);
        if (!ch.charmTags.includes('会打扮')) ch.charmTags.push('会打扮');
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 3, 0, 12);
        applyMarriedBoost(5, 8, 10, 2, false);
        effectDesc = `形象造型焕然一新（已更换新立绘、外观 ${ch.appTier} 星）${isMarried ? '，婚后满意度+5、伴侣忍耐度+10' : '，回头率大增'}！`;
      } else if (propId === 'prop_finance') {
        if (!ch.charmTags.includes('有钱')) ch.charmTags.push('有钱');
        if ((ch.wealthTier || 1) < 3) ch.wealthTier = (ch.wealthTier || 1) + 1;
        ch.knownWealthSub = true;
        const wTierObj = cfg.WEALTH_TIERS[ch.wealthTier];
        if (wTierObj && Array.isArray(wTierObj.subTags) && wTierObj.subTags.length) {
          ch.wealthSub = wTierObj.subTags[Math.floor(Math.random() * wTierObj.subTags.length)];
        }
        ch.lifeAttrs.savings = ch.wealthTier >= 3 ? '全款存款丰厚' : '攒有首付余粮';
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 3, 0, 12);
        applyMarriedBoost(6, 10, 10, 2, false);
        effectDesc = `家境财务规划升级为「${wTierObj ? wTierObj.name : '殷实'}」，存款底气大增${isMarried ? '，婚后满意度+6' : ''}！`;
      } else if (propId === 'prop_wealth_boost') {
        if ((ch.wealthTier || 1) < 3) ch.wealthTier = (ch.wealthTier || 1) + 1;
        ch.knownWealthSub = true;
        const wTierObj = cfg.WEALTH_TIERS[ch.wealthTier];
        if (wTierObj && Array.isArray(wTierObj.subTags) && wTierObj.subTags.length) {
          ch.wealthSub = wTierObj.subTags[Math.floor(Math.random() * wTierObj.subTags.length)];
        }
        ch.lifeAttrs.housing = ch.wealthTier >= 3 ? '全款县城电梯房' : '县城按揭新房';
        ch.lifeAttrs.car = ch.wealthTier >= 3 ? '合资中级轿车' : '家用代步轿车';
        ch.lifeAttrs.savings = ch.wealthTier >= 3 ? '家底殷实无贷款' : '手有余粮存款足';
        if (!ch.charmTags.includes('有房有车')) ch.charmTags.push('有房有车');
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 4, 0, 12);
        applyMarriedBoost(8, 12, 12, 3, true);
        effectDesc = `置业跃升成功！家境达「${wTierObj ? wTierObj.name : '优渥'}」，住房/代步/存款全面升级${isMarried ? '，婚后满意度+8、双方忍耐度+12' : ''}！`;
      } else if (propId === 'prop_trait_coach') {
        const nextTrait = opts.targetTrait;
        const oldName = (cfg.MAIN_TRAITS[ch.mainTrait] && cfg.MAIN_TRAITS[ch.mainTrait].name) || ch.mainTrait || '原有性格';
        const newName = (cfg.MAIN_TRAITS[nextTrait] && cfg.MAIN_TRAITS[nextTrait].name) || nextTrait;
        ch.mainTrait = nextTrait;
        ch.knownMainTrait = true;
        ch.patience = clamp((ch.patience || 60) + 12, 0, 100);
        ch.trust = clamp((ch.trust || 50) + 10, 0, 100);
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 3, 0, 12);
        applyMarriedBoost(6, 12, 12, 4, true);
        effectDesc = `已按你选择调整性格：「${oldName}」→「${newName}」，耐心+12、信任+10${isMarried ? '，婚后满意度+6、契合度+4' : ''}！`;
      } else if (propId === 'prop_cooking') {
        ch.lifeAttrs.habit = '爱做饭收拾';
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 2, 0, 12);
        applyMarriedBoost(5, 6, 10, 2, false);
        effectDesc = `生活习惯升级为「爱做饭收拾」${isMarried ? '，婚后烟火气与伴侣满意度+5' : '，家常眼缘与婚后餐饮评分大涨'}！`;
      } else if (propId === 'prop_comm') {
        ch.patience = clamp((ch.patience || 60) + 20, 0, 100);
        ch.trust = clamp((ch.trust || 50) + 15, 0, 100);
        ch.willingness = clamp((ch.willingness || 60) + 12, 0, 100);
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 2, 0, 12);
        applyMarriedBoost(5, 16, 10, 2, true);
        effectDesc = isMarried
          ? '婚后沟通技巧提升：自身忍耐度+16、伴侣忍耐度+10、满意度+5！'
          : '耐心 +20、信任 +15、相亲意愿 +12，沟通顺畅度大幅提升！';
      } else if (propId === 'prop_couple_spa') {
        ch.patience = clamp((ch.patience || 60) + 22, 0, 100);
        ch.willingness = clamp((ch.willingness || 60) + 15, 0, 100);
        ch.trust = clamp((ch.trust || 50) + 12, 0, 100);
        applyMarriedBoost(8, 18, 18, 3, true);
        effectDesc = isMarried
          ? '双人温泉舒心减压：夫妻双方忍耐度各+18、满意度+8，积攒委屈一扫而空！'
          : '彻底放松减压：耐心 +22、相亲意愿 +15、信任 +12！';
      } else if (propId === 'prop_tea_habit') {
        ch.lifeAttrs.habit = ch.age >= 40 ? '早睡晨练' : '不抽烟不喝酒';
        ch.patience = clamp((ch.patience || 60) + 8, 0, 100);
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 2, 0, 12);
        applyMarriedBoost(4, 10, 8, 1, false);
        effectDesc = `作息调理为「${ch.lifeAttrs.habit}」${isMarried ? '，夫妻生活节奏更合拍（满意度+4）' : '，有效化解生活节奏摩擦'}！`;
      } else if (propId === 'prop_career_ref') {
        const career=contestedCareer(ch.job);
        if (ch.job === '无业游民' || ch.job === '失足妇女' || career) {
          const oldPropJob = ch.job;
          const nextPropJob = career?pick(career.resetJobPool):ch.gender === 'F' ? '花店花艺师' : '社区物业电工';
          this.recordOccupationHistory(ch, oldPropJob, nextPropJob, '推荐信转行');
          ch.job = nextPropJob;
          ch.careerResetDone = true;
          ch.trust = clamp((ch.trust || 50) + 25, 0, 100);
          ch.willingness = clamp((ch.willingness || 60) + 18, 0, 100);
          ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 4, 0, 12);
          needPortraitRefresh = true;
          const ajieBonus = this.hasStaff('outreach_ajie');
          if (ajieBonus) ch.willingness = clamp((ch.willingness || 60) + 10, 0, 100);
          this.changeReputation({ conscience: 5 + (ajieBonus ? 3 : 0), reliable: 3 + (ajieBonus ? 2 : 0) }, target.isOutside?'完成一笔私人转行推荐':`用体面转行推荐信帮扶${ch.name}开启新生活`);
          const propReaction = isMarried && marriage ? this.computePartnerJobReaction(marriage, role, ch, oldPropJob, nextPropJob) : null;
          effectDesc = `${career?('按本人意愿协助转行为「'+ch.job+'」，保留职业履历，口碑提升'):('成功帮扶转行为「'+ch.job+'」并彻底告别旧行，口碑大涨')}${propReaction ? '｜' + propReaction.summary : '，信任+25、意愿+18'}！`;
        } else {
          ch.trust = clamp((ch.trust || 50) + 12, 0, 100);
          ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 3, 0, 12);
          applyMarriedBoost(4, 8, 6, 1, false);
          effectDesc = `职业履历润色加分${isMarried ? '，家庭收入信心提升（满意度+4）' : '，信任+12、相亲眼缘提升'}！`;
        }
      } else if (propId === 'prop_pet_pass') {
        ch.lifeAttrs.habit = '喜欢养猫狗';
        ch.patience = clamp((ch.patience || 60) + 10, 0, 100);
        ch.trust = clamp((ch.trust || 50) + 10, 0, 100);
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 2, 0, 12);
        applyMarriedBoost(5, 10, 10, 2, false);
        effectDesc = `增添「喜欢养猫狗」同好标签${isMarried ? '，婚后情绪价值拉满（满意度+5）' : '，情绪价值与耐心信任双双提升'}！`;
      }

      if (propId !== 'prop_makeover' && (needPortraitRefresh || ['prop_finance', 'prop_wealth_boost', 'prop_youth_spa', 'prop_skincare', 'prop_fashion', 'prop_career'].includes(propId))) {
        this.syncCharacterPortrait(ch, { preferOccupation: propId === 'prop_career' });
      }

      if (usedInventory) {
        this.state.inventory[propId] -= 1;
        if (this.state.inventory[propId] <= 0) delete this.state.inventory[propId];
      } else if (paidCost > 0) {
        this.state.money -= paidCost;
        this.state.stats.totalExpense += paidCost;
      }

      const costTag = usedInventory ? '消耗库存×1' : `直购扣费 -¥${paidCost}`;
      if(target.isOutside)this.addHandbook('私人档案服务',`完成一笔私人档案服务（${costTag}）。`);
      else this.addHandbook('道具改造', `对${isMarried ? '已婚' : '会员'}「${ch.name}」使用「${prop.name}」（${costTag}）：${effectDesc}`);
      this.saveGame();
      this.emit('prop_used', { char: ch, prop, effectDesc, paidCost, usedInventory, isMarried });
      return {
        ok: true,
        msg: `对 ${ch.name} 使用「${prop.name}」（${costTag}）：${effectDesc}`,
        char: ch,
        paidCost,
        usedInventory
      };
    }

    getAllSwitchableCareers() {
      const cfg = window.GAME_CONFIG;
      const byJob = new Map();
      const adultJobs = new Set(['失足妇女', '无业游民', '夜店调酒师', 'DJ打碟师', 'KTV前台', '驻唱歌手', '台球助教', '代驾司机', '夜市烧烤摊主', '夜宵跑腿', '刑警', '社区民警', '交警', '法医', '警务辅警', '警校教官', '黑社会', '社团大哥', '道上混混', '江湖大佬', '明星', '金牌经纪人', '导演', '制片人', '投资人', '私家医生', '顶奢造型师']);

      // 1. 推荐体面职业（来自 CAREER_REFERRAL_LIST）
      (cfg.CAREER_REFERRAL_LIST || []).forEach((item) => {
        byJob.set(item.job, {
          job: item.job,
          fee: item.fee,
          minAge: item.minAge || 18,
          wealthBoost: Boolean(item.wealthBoost),
          group: '推荐体面职业',
          desc: item.desc || '正规体面职业'
        });
      });

      // 2. 特殊经历与待业（显式置于独立分组，确保无业游民与失足妇女均可自由切换）
      byJob.set('无业游民', {
        job: '无业游民',
        fee: 0,
        minAge: 18,
        wealthBoost: false,
        group: '特殊经历与待业',
        desc: '暂别职场待业休整（免费切换，需年满18岁）'
      });
      byJob.set('失足妇女', {
        job: '失足妇女',
        fee: 80,
        minAge: 18,
        wealthBoost: false,
        group: '特殊经历与待业',
        desc: '特殊夜场谋生经历（需年满18岁，可触发专属事件，日后可再转正）'
      });

      for(const career of (cfg.RARE_OCCUPATIONS||[]).filter(row=>row.controversial)){
        byJob.set(career.name,{job:career.name,fee:160,minAge:career.minAge,wealthBoost:false,group:'特殊经历与待业',
          desc:'争议职业 · '+(career.genders.length===1?'限成年女性':'需年满18岁')+' · 可转行'});
      }

      // 3. 补齐游戏内所有街景、手写角色与罕见职业
      const extraJobs = new Set();
      Object.values(cfg.JOBS_BY_SCENE || {}).forEach((arr) => (arr || []).forEach(j => extraJobs.add(j)));
      (cfg.RARE_OCCUPATIONS || []).forEach((r) => { if (r && r.name) extraJobs.add(r.name); });
      (cfg.HANDCRAFTED_CHARACTERS || []).forEach((c) => { if (c && c.job) extraJobs.add(c.job); });

      Array.from(extraJobs).sort().forEach((jobName) => {
        if (!jobName || byJob.has(jobName)) return;
        const isAdult = adultJobs.has(jobName) || /夜店|KTV|调酒|DJ|台球|退休/.test(jobName);
        byJob.set(jobName, {
          job: jobName,
          fee: isAdult ? 160 : 180,
          minAge: isAdult ? 18 : 18,
          wealthBoost: /老板|高管|医师|医生|律师|工程师|公务员|主管|少东家|包租公/.test(jobName),
          group: '全城百业与特色职业',
          desc: isAdult ? '县城特色/夜场相关岗位（需年满18岁）' : '临江县城真实在岗职业'
        });
      });

      return Array.from(byJob.values());
    }

    isForeignOnlyJob(job) {
      return /(外教|英语外教|国际外教|外籍教师)/.test(String(job || ''));
    }

    isLocalOnlyJob(job) {
      return /(公务员|科员|刑警|社区民警|交警|警务辅警|警校教官|派出所|法医|民警|警察)/.test(String(job || ''));
    }

    isJobAllowedForCharacter(ch, job) {
      const career=contestedCareer(job);
      if(career&&!canHoldContestedCareer(ch,career)){
        if(!Number.isFinite(ch?.age)||ch.age<career.minAge)return {ok:false,reason:'adult_only',msg:'该职业需年满18岁'};
        return {ok:false,reason:'female_only',msg:'该职业限成年女性'};
      }
      const isFgn = Boolean(ch && ch.isForeign);
      if (!isFgn && this.isForeignOnlyJob(job)) {
        return { ok: false, reason: 'foreign_only', msg: '该职业仅限外籍人士担任' };
      }
      if (isFgn && this.isLocalOnlyJob(job)) {
        return { ok: false, reason: 'local_only', msg: '该公职/警务岗位需本地国籍' };
      }
      return { ok: true };
    }

    referCharacterJob(charId, newJob, opts = {}) {
      const cfg = window.GAME_CONFIG;
      const catalog = this.getAllSwitchableCareers();
      const item = catalog.find(x => x.job === newJob);
      if (!item) return { ok: false, msg: '未找到该可切换职业' };

      const target = this.findCharacterTarget(charId, opts);
      if (!target || !target.char) return { ok: false, msg: '未找到该人物档案' };
      const ch = target.char;
      const isMarried = target.isMarried;
      const marriage = target.marriage;
      const isDating = Boolean(target.isDating);
      const dating = target.dating || null;
      const role = target.role;

      if (ch.job === item.job) {
        return { ok: false, msg: `${ch.name} 目前已经从事「${item.job}」啦` };
      }
      const identityCheck = this.isJobAllowedForCharacter(ch, item.job);
      if (!identityCheck.ok) {
        return { ok: false, msg: `${ch.name} 无法切换为「${item.job}」：${identityCheck.msg}` };
      }
      if ((ch.age || 0) < (item.minAge || 18)) {
        return { ok: false, msg: `「${item.job}」要求年满 ${item.minAge || 18} 岁，${ch.name} 当前 ${ch.age} 岁暂不符合` };
      }
      const fee = item.fee === 0 ? 0 : (this.hasStaff('outreach_ajie') ? Math.round(item.fee * 0.85) : item.fee);
      if (this.state.money < fee) {
        return { ok: false, msg: `现金不足，为 ${ch.name} 切换「${item.job}」需要费用 ¥${fee}` };
      }

      const oldJob = ch.job || '自由职业';
      const targetCareer=contestedCareer(item.job),oldCareer=contestedCareer(oldJob);
      const isTargetSpecial = (item.job === '失足妇女' || item.job === '无业游民' || Boolean(targetCareer));
      const wasReformed = (oldJob === '失足妇女' || oldJob === '无业游民' || Boolean(oldCareer)) && !isTargetSpecial;

      if (fee > 0) {
        this.state.money -= fee;
        this.state.stats.totalExpense += fee;
      }

      const reason = wasReformed
        ? (oldCareer?'本人转行':'转行转正')
        : (item.job === '无业游民' ? '暂离职场待业' : (item.job === '失足妇女' ? '误入特殊行当' : '红娘介绍'));
      this.recordOccupationHistory(ch, oldJob, item.job, reason);
      ch.job = item.job;

      let wealthMsg = '';
      if(targetCareer){
        ch.isRareOccupation=true;
        ch.rareOccName=targetCareer.name;
        ch.careerResetDone=false;
        ch.hasReformed=false;
      } else if (item.job === '失足妇女') {
        ch.isRareOccupation = true;
        ch.rareOccName = '失足妇女';
        ch.careerResetDone = false;
        ch.hasReformed = false;
      } else if (item.job === '无业游民') {
        ch.isRareOccupation = true;
        ch.rareOccName = '无业游民';
        ch.careerResetDone = false;
        ch.wealthSub = '待业过渡中';
      } else {
        ch.trust = clamp((ch.trust || 50) + (wasReformed ? 22 : 12), 0, 100);
        ch.patience = clamp((ch.patience || 60) + 10, 0, 100);
        ch.willingness = clamp((ch.willingness || 60) + (wasReformed ? 18 : 10), 0, 100);
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + 2, 0, 12);
        if (item.wealthBoost && (ch.wealthTier || 1) < 2) {
          ch.wealthTier = 2;
          ch.knownWealthSub = true;
          const w2 = cfg.WEALTH_TIERS[2];
          if (w2 && w2.subTags && w2.subTags.length) ch.wealthSub = w2.subTags[0];
          wealthMsg = '，家境顺势升至「殷实」';
        }
        if (wasReformed) {
          ch.careerResetDone = true;
          ch.hasReformed = true;
          ch.wealthSub = '已转行稳定就业';
          this.changeReputation({ conscience: 4, reliable: 2 }, target.isOutside?'完成一笔私人转行服务':`介绍${ch.name}从「${oldJob}」体面转行「${item.job}」`);
        }
      }

      if (this.isCelebrityJob(item.job)) {
        ch.wealthTier = 4;
        ch.knownWealthSub = true;
        ch.wealthSub = '顶流片酬与商业代言';
        ch.celebTags = (cfg.CELEBRITY_TAGS || ['🌟 流量光环', '📸 狗仔关注', '✨ 聚光灯体质']).slice();
        wealthMsg = '，身价跃升至「顶流豪门」';
      }
      this.syncCharacterPortrait(ch, { preferOccupation: true });

            let partnerReaction = null;
      if (isMarried && marriage) {
        partnerReaction = this.computePartnerJobReaction(marriage, role, ch, oldJob, item.job);
      } else if (isDating && dating) {
        const otherKey = role === 'male' ? 'female' : 'male';
        const partner = dating[otherKey];
        const wasSpecial = (oldJob === '失足妇女' || oldJob === '无业游民');
        let compatDelta = 2;
        let affDelta = 4;
        let tier = 'steady';
        let line = partner ? `${partner.name}听闻后点头鼓励：「${item.job}挺不错的，一起加油！」` : '';
        if (item.job === '失足妇女') {
          tier = 'crisis';
          compatDelta = -10;
          affDelta = -12;
          line = partner ? `${partner.name}听闻后十分震惊，陷入长久沉默：「你怎么会去干这个……我们的关系真的还能继续吗？」` : '';
        } else if (item.job === '无业游民') {
          tier = 'anxious';
          compatDelta = -5;
          affDelta = -5;
          line = partner ? `${partner.name}有些担忧地劝道：「一直待业不是长久之计，还是尽快找份踏实工作吧。」` : '';
        } else if (wasSpecial) {
          compatDelta = (oldJob === '失足妇女' ? 10 : 5) + 2;
          affDelta = oldJob === '失足妇女' ? 8 : 5;
          line = partner ? `${partner.name}松了一口气，欣慰道：「太好了，告别「${oldJob}」重新开始，我全力支持你！」` : '';
        }
        const curComp = (typeof dating.compatibility === 'number' && !Number.isNaN(dating.compatibility))
          ? dating.compatibility
          : this.computeInitialCompatibility(dating.male, dating.female, null, false);
        dating.compatibility = clamp(curComp + compatDelta, 0, 100);
        dating.affection = clamp((dating.affection || 60) + affDelta, 5, 100);
        const deltaText = `好感${affDelta >= 0 ? '+' : ''}${affDelta} / 契合${compatDelta >= 0 ? '+' : ''}${compatDelta}`;
        const summary = `${line}（${deltaText}）`;
        dating.lastEventNote = summary;
        partnerReaction = { tier, partnerName: partner ? partner.name : '', compatDelta, affDelta, summary };
      }

      const feeText = fee > 0 ? `扣费 -¥${fee}` : '免费';
      const extraDesc = partnerReaction
        ? `｜伴侣反应：${partnerReaction.summary}`
        : (isTargetSpecial
          ? '（已记录历史职业）'
          : `（信任+${wasReformed ? 22 : 12}、意愿+${wasReformed ? 18 : 10}）`);
      const msg = `已为 ${ch.name} 切换职业「${oldJob} → ${item.job}」（${feeText}）${wealthMsg}${wasReformed&&!oldCareer ? '，已彻底告别旧行！' : '！'}${extraDesc}`;
      this.addHandbook('职业切换', target.isOutside?`完成一笔私人职业服务（${feeText}）。`:msg);
      this.saveGame();
      this.emit('job_referred', { char: ch, oldJob, newJob: item.job, fee, isMarried, partnerReaction });
      return { ok: true, msg, char: ch, oldJob, newJob: item.job, fee, partnerReaction };
    }

    getEducationRank(edu) {
      const tiers = (window.GAME_CONFIG && window.GAME_CONFIG.EDUCATION_TIERS) || [];
      const found = tiers.find(t => t.edu === edu);
      if (found) return found.rank;
      const fallback = { '小学': 0, '初中': 1, '高中': 2, '中专': 2, '大专': 3, '本科': 4, '硕士': 5, '博士': 6, '院士': 7 };
      return typeof fallback[edu] === 'number' ? fallback[edu] : 2;
    }

    getEducationCompatibility(eduA, eduB) {
      const rA = this.getEducationRank(eduA);
      const rB = this.getEducationRank(eduB);
      const gap = Math.abs(rA - rB);
      if (gap === 0) return { gap, delta: 6, label: '学历相近·共同话题多', tone: 'good' };
      if (gap === 1) return { gap, delta: 2, label: '学历相仿·交流顺畅', tone: 'good' };
      if (gap === 2) return { gap, delta: -4, label: '学历有差·偶有分歧', tone: 'warn' };
      return { gap, delta: -9, label: '学历差距大·观念易分歧', tone: 'warn' };
    }

    getEducationChangeCost(ch, targetEdu) {
      const tiers = window.GAME_CONFIG.EDUCATION_TIERS || [];
      const curObj = tiers.find(t => t.edu === (ch && ch.edu)) || { rank: 2 };
      const tgtObj = tiers.find(t => t.edu === targetEdu);
      if (!tgtObj) return 0;
      if (tgtObj.rank > curObj.rank) return tgtObj.baseCost;
      return 60; // 平级/调整建档工本费
    }

    changeCharacterEducation(charId, newEdu, opts = {}) {
      const tiers = window.GAME_CONFIG.EDUCATION_TIERS || [];
      const tgtObj = tiers.find(t => t.edu === newEdu);
      if (!tgtObj) return { ok: false, msg: '未找到该学历档位' };

      const target = this.findCharacterTarget(charId, opts);
      if (!target || !target.char) return { ok: false, msg: '未找到该人物档案' };
      const ch = target.char;
      const isMarried = target.isMarried;
      const marriage = target.marriage;
      const role = target.role;

      const oldEdu = ch.edu || '高中';
      if (oldEdu === newEdu) {
        return { ok: false, msg: `${ch.name} 当前已经是「${newEdu}」学历啦` };
      }

      const curObj = tiers.find(t => t.edu === oldEdu) || { rank: 2 };
      const cost = this.getEducationChangeCost(ch, newEdu);
      if (this.state.money < cost) {
        return { ok: false, msg: `现金不足，为 ${ch.name} 办理「${newEdu}」学历进修/变更需要 ¥${cost}` };
      }

      this.state.money -= cost;
      this.state.stats.totalExpense += cost;

      if (!Array.isArray(ch.educationHistory)) ch.educationHistory = [];
      const last = ch.educationHistory[ch.educationHistory.length - 1];
      const lastEdu = last ? (typeof last === 'string' ? last : last.edu) : null;
      const isUpgrade = tgtObj.rank > curObj.rank;
      if (lastEdu !== oldEdu) {
        ch.educationHistory.push({
          edu: oldEdu,
          to: newEdu,
          date: this.getDateString ? this.getDateString() : '',
          reason: isUpgrade ? '学历进修提升' : '学历资料变更'
        });
        if (ch.educationHistory.length > 10) ch.educationHistory = ch.educationHistory.slice(-10);
      }

      ch.edu = newEdu;
      if (['海归本科', '海外硕士', '海外博士'].includes(newEdu)) {
        const _regs = (window.GAME_CONFIG && window.GAME_CONFIG.OVERSEAS_EDU_REGIONS) || ['英国', '美国', '日本', '法国', '澳大利亚', '新加坡'];
        ch.isOverseasEdu = true;
        if (!ch.overseasEduRegion) ch.overseasEduRegion = pick(_regs);
        if (!Array.isArray(ch.charmTags)) ch.charmTags = [];
        if (!ch.charmTags.includes('海归留学')) ch.charmTags.push('海归留学');
      }
      if (isUpgrade) {
        const gain = tgtObj.rank >= 5 ? 14 : (tgtObj.rank >= 4 ? 10 : 7);
        ch.trust = clamp((ch.trust || 50) + gain, 0, 100);
        ch.willingness = clamp((ch.willingness || 60) + Math.round(gain * 0.8), 0, 100);
        ch.patience = clamp((ch.patience || 60) + 6, 0, 100);
        ch.propAffinityBonus = clamp((ch.propAffinityBonus || 0) + (tgtObj.rank >= 4 ? 2 : 1), 0, 12);
        if (tgtObj.rank >= 4) {
          this.changeReputation({ prestige: tgtObj.rank >= 5 ? 2 : 1 }, target.isOutside?'完成一笔私人进修服务':`协助${ch.name}完成「${newEdu}」学历深造`);
        }
      }

      let partnerReaction = null;
      if (isMarried && marriage) {
        const selfKey = role === 'male' ? 'male' : 'female';
        const otherKey = selfKey === 'male' ? 'female' : 'male';
        const partner = marriage[otherKey];
        if (partner) {
          const isSameSex = Boolean(marriage.male && marriage.female && marriage.male.gender === marriage.female.gender);
          const partnerTitle = isSameSex ? '伴侣' : (partner.gender === 'M' ? '丈夫' : '妻子');
          let patDelta = 0, selfPatDelta = 0, satDelta = 0, compatDelta = 0, tier = 'steady', line = '';
          if (isUpgrade && tgtObj.rank >= 4) {
            tier = 'prestigious';
            patDelta = tgtObj.rank >= 5 ? 10 : 8;
            selfPatDelta = 6;
            satDelta = tgtObj.rank >= 5 ? 8 : 6;
            compatDelta = 3;
            line = `${partnerTitle}${partner.name}满脸骄傲地拍拍你：「拿下${newEdu}文凭太不容易了，咱家以后更有底气和奔头！」`;
          } else if (isUpgrade) {
            tier = 'steady';
            patDelta = 4;
            selfPatDelta = 4;
            satDelta = 3;
            compatDelta = 1;
            line = `${partnerTitle}${partner.name}笑着鼓励：「肯花心思提升到${newEdu}，这份上进心真让人佩服！」`;
          } else {
            tier = 'steady';
            patDelta = 1;
            selfPatDelta = 0;
            satDelta = 1;
            compatDelta = 0;
            line = `${partnerTitle}${partner.name}温和回应：「学历高低都是身外物，咱两口子踏实把日子过好最重要。」`;
          }
          const sp = this.ensureMarriagePatience ? this.ensureMarriagePatience(marriage) : null;
          if (sp) {
            sp[otherKey] = clamp((sp[otherKey] || 70) + patDelta, 0, 100);
            sp[selfKey] = clamp((sp[selfKey] || 70) + selfPatDelta, 0, 100);
          }
          const oldEduComp = this.getEducationCompatibility(oldEdu, partner.edu);
          const newEduComp = this.getEducationCompatibility(newEdu, partner.edu);
          const eduCompDelta = newEduComp.delta - oldEduComp.delta;
          const totalCompDelta = compatDelta + eduCompDelta;
          const curComp = (typeof marriage.compatibility === 'number' && !Number.isNaN(marriage.compatibility))
            ? marriage.compatibility
            : this.computeInitialCompatibility(marriage.male, marriage.female, null, Boolean(marriage.forced));
          marriage.compatibility = clamp(curComp + totalCompDelta, 5, 100);
          marriage.satisfaction = clamp((marriage.satisfaction || 60) + satDelta, 0, 100);
          marriage.compatibilityBonus = clamp((marriage.compatibilityBonus || 0) + compatDelta, -20, 25);
          if (isUpgrade && marriage.spouseGrievance) marriage.spouseGrievance[otherKey] = '';
          const compSign = totalCompDelta >= 0 ? '+' : '';
          const deltaText = `${partnerTitle}忍耐+${patDelta} / 满意+${satDelta}${totalCompDelta !== 0 ? ' / 契合' + compSign + totalCompDelta : ''}`;
          const summary = `${line}（${deltaText}）`;
          if (this.addEventLog) {
            this.addEventLog('学历进修', `${ch.name}学历变更「${oldEdu} → ${newEdu}」→ ${summary}`, isUpgrade ? 'twist' : 'general');
          }
          partnerReaction = { tier, partnerName: partner.name, partnerTitle, patDelta, satDelta, compatDelta: totalCompDelta, eduCompDelta, summary, line };
        }
      }

      if (target.isDating && target.dating) {
        const d = target.dating;
        const otherKey = (role === 'male') ? 'female' : 'male';
        const partner = d[otherKey];
        if (partner) {
          const oldEduComp = this.getEducationCompatibility(oldEdu, partner.edu);
          const newEduComp = this.getEducationCompatibility(newEdu, partner.edu);
          const eduCompDelta = newEduComp.delta - oldEduComp.delta;
          d.compatibility = clamp((typeof d.compatibility === 'number' ? d.compatibility : 60) + eduCompDelta + (isUpgrade ? 2 : 0), 5, 100);
          d.affection = clamp((d.affection || 60) + (isUpgrade ? 5 : 0) + Math.round(eduCompDelta * 0.5), 5, 100);
          d.lastEventNote = `${ch.name}完成了学历${isUpgrade ? '进修' : '变更'}（${oldEdu}→${newEdu}），契合度${eduCompDelta >= 0 ? '+' : ''}${eduCompDelta}。`;
        }
      } else if (target.isFriend && target.friend) {
        const fr = target.friend;
        const otherKey = (role === 'male') ? 'female' : 'male';
        const partner = fr[otherKey];
        if (partner) {
          const oldEduComp = this.getEducationCompatibility(oldEdu, partner.edu);
          const newEduComp = this.getEducationCompatibility(newEdu, partner.edu);
          const eduCompDelta = newEduComp.delta - oldEduComp.delta;
          fr.compatibility = clamp((typeof fr.compatibility === 'number' ? fr.compatibility : 60) + eduCompDelta, 5, 100);
        }
      }

      const msg = `已为 ${ch.name} 变更学历「${oldEdu} → ${newEdu}」（扣费 -¥${cost}）${partnerReaction ? '｜伴侣反应：' + partnerReaction.summary : (isUpgrade ? '，信任与相亲竞争力提升！' : '！')}`;
      this.addHandbook('学历进修', target.isOutside?`完成一笔私人进修服务（扣费 -¥${cost}）。`:msg);
      this.saveGame();
      this.emit('education_changed', { char: ch, oldEdu, newEdu, cost, isMarried, partnerReaction });
      return { ok: true, msg, char: ch, oldEdu, newEdu, cost, partnerReaction };
    }

    isMarriageArchived(m) {
      return Boolean(m && m.archived);
    }

    marriageArchiveBlockedByPregnancy(m,publicBirths=null) {
      if(!m?.id)return false;
      if(m.spousePregnancyPlan?.motherId||
        ['birth','paid_birth','pressure_birth'].includes(m.familyChildPlan?.kind))return true;
      const relations=Array.isArray(m.outsideRelations)?m.outsideRelations:[];
      const rowIds=new Set(relations.map(r=>r?.id).filter(Boolean));
      const hidden=(this.state.secretFamilyRecords||[]).some(r=>r?.status==='pending'&&
        (r.familyId===m.id||rowIds.has(r.rowId)));
      if(hidden)return true;
      if((publicBirths?publicBirths.get(m.id):window.HouseholdRelations.pregnanciesInHousehold(this,m))?.length)return true;
      return [m.male,m.female,...relations.map(r=>r?.person)].some(p=>p?.id&&
        (p.isUnmarriedPregnant||window.FamilyLife.pregnancyOccupied(this,p.id,p)));
    }

    marriageArchivePlan(ids){
      const wanted=new Set(Array.isArray(ids)?ids:[]);
      const valid=(this.state.marriages||[]).filter(m=>m?.id&&wanted.has(m.id)&&!this.isMarriageArchived(m));
      const snapshot=window.HouseholdRelations.pregnancyHouseholdSnapshot(this);
      const ready=[],skippedPregnancies=[];
      for(const m of valid)(this.marriageArchiveBlockedByPregnancy(m,snapshot)?skippedPregnancies:ready).push(m);
      return {ready,skippedPregnancies};
    }

    archiveMarriage(marriageId) {
      const idx = this.state.marriages.findIndex(m => m.id === marriageId);
      if (idx === -1) return { ok: false, msg: '未找到该已婚家庭记录' };
      const m = this.state.marriages[idx];
      if(this.isMarriageArchived(m))return {ok:false,msg:'该家庭已经归档。'};
      if(this.marriageArchiveBlockedByPregnancy(m))return {ok:false,msg:'该家庭仍有进行中的孕期，暂不能归档。'};
      this.state.archivedStats = Object.assign({
        count: 0, totalSatisfactionSum: 0, warmedCount: 0, sameSexCount: 0
      }, this.state.archivedStats || {});

      this.state.archivedStats.count += 1;
      this.state.archivedStats.totalSatisfactionSum += (m.satisfaction || 0);
      if (m.warmedSuccess) this.state.archivedStats.warmedCount += 1;
      if (m.male && m.female && m.male.gender === m.female.gender) this.state.archivedStats.sameSexCount += 1;
      this.state.archivedStats.totalChildren = (this.state.archivedStats.totalChildren || 0) + (Array.isArray(m.children) ? m.children.length : 0);

      window.FamilyGrowth.syncHousehold(m);
      window.SpousePregnancy.detachOnDivorce(this,m,'archived');
      m.archived = true;
      m.archivedSatisfaction = m.satisfaction || 0;
      this.state.marriages.splice(idx, 1);
      this.addHandbook('家庭归档', `${m.male.name}与${m.female.name}的婚后档案已正式封存归档（封存时满意度 ${m.satisfaction}/100），后续仅保留累计统计。`);
      this.saveGame();
      this.emit('marriage_archived', { archivedStats: this.state.archivedStats });
      return {
        ok: true,
        msg: `已将 ${m.male.name} & ${m.female.name} 归档封存，后续仅保留统计数据`,
        archivedStats: this.state.archivedStats
      };
    }

    // ====================== 朋友列表（含16-17岁纯友谊）、交往（18+）与前任系统 ======================
    getExLabel(partner) {
      if (!partner) return '前任';
      if (partner.gender === 'M') return '前男友';
      if (partner.gender === 'F') return '前女友';
      return '前任';
    }

    getExSpouseLabel(partner) {
      if (!partner) return '前配偶';
      if (partner.gender === 'M') return '前夫';
      if (partner.gender === 'F') return '前妻';
      return '前配偶';
    }

    normalizeExEntry(ex) {
      if (!ex || typeof ex !== 'object') return ex;
      const relationType = ex.relationType === 'spouse' ? 'spouse' : 'dating';
      let label = ex.label;
      if (!label) {
        if (relationType === 'spouse') {
          label = ex.gender === 'M' ? '前夫' : (ex.gender === 'F' ? '前妻' : '前配偶');
        } else {
          label = ex.gender === 'M' ? '前男友' : (ex.gender === 'F' ? '前女友' : '前任');
        }
      }
      return Object.assign({}, ex, {
        relationType,
        label,
        endedAt: ex.endedAt || ex.brokeUpAt || '',
        brokeUpAt: ex.brokeUpAt || ex.endedAt || ''
      });
    }

    recordExPartner(ch, partner, reason = '和平分手', opts = {}) {
      if (!ch || !partner) return;
      if (!Array.isArray(ch.exes)) ch.exes = [];
      const dateStr = this.getDateString ? this.getDateString() : '';
      const relationType = (opts && opts.relationType === 'spouse') ? 'spouse' : 'dating';
      const isSameSex = Boolean(ch.gender && partner.gender && ch.gender === partner.gender);
      const label = relationType === 'spouse'
        ? (isSameSex ? '前配偶' : this.getExSpouseLabel(partner))
        : (isSameSex ? '前任' : this.getExLabel(partner));
      const yearsMarried = relationType === 'spouse'
        ? (typeof opts.yearsMarried === 'number' && !Number.isNaN(opts.yearsMarried) ? Math.max(0, Math.floor(opts.yearsMarried)) : 0)
        : undefined;
      const existingIdx = ch.exes.findIndex(x => x && x.id === partner.id && (x.relationType || 'dating') === relationType && (x.endedAt || x.brokeUpAt) === dateStr);
      const entry = {
        id: partner.id,
        name: partner.name,
        gender: partner.gender || '',
        relationType,
        label,
        endedAt: dateStr,
        brokeUpAt: dateStr,
        reason
      };
      if (yearsMarried !== undefined) entry.yearsMarried = yearsMarried;
      if(relationType==='spouse'&&opts.divorced===true){
        entry.endedByDivorce=true;entry.wasForeign=partner.isForeign===true;
        if(entry.wasForeign&&ch.gender==='F'&&ch.age>=18)ch.favorsCrossBorderMarriage=true;
      }
      if (existingIdx !== -1) {
        ch.exes[existingIdx] = entry;
      } else {
        ch.exes.push(entry);
      }
      if (ch.exes.length > 16) ch.exes = ch.exes.slice(-16);
    }

    togglePreferNoEx(charId, opts = {}) {
      const target = this.findCharacterTarget(charId, opts);
      if (!target || !target.char) return { ok: false, msg: '未找到该人物档案' };
      const ch = target.char;
      ch.preferNoEx = !Boolean(ch.preferNoEx);
      this.saveGame();
      return {
        ok: true,
        preferNoEx: ch.preferNoEx,
        msg: ch.preferNoEx ? `已为 ${ch.name} 开启「介意有前任」偏好` : `已取消 ${ch.name} 的「介意有前任」偏好`
      };
    }

    togglePreferIntl(charId, opts = {}) {
      const target = this.findCharacterTarget(charId, opts);
      if (!target || !target.char) return { ok: false, msg: '未找到该人物档案' };
      const ch = target.char;
      ch.preferIntl = !Boolean(ch.preferIntl);
      this.saveGame();
      return {
        ok: true,
        preferIntl: ch.preferIntl,
        msg: ch.preferIntl ? `已为 ${ch.name} 开启「偏好跨国恋」` : `已取消 ${ch.name} 的「偏好跨国恋」`
      };
    }

    getUnspokenSecretPresets(person) {
      return [
        ...(person?.age>=18?person.gender==='M'?['我是阳痿']:person.gender==='F'?['石女一个']:[]:[]),
        '爱上外国人',
        '偏好与黑人交流',
        '偏爱大黑屌',
        '天选小姐之人',
        '超强精力者',
        '超强忍者','快速学习',
        '交流王者',
        ...(person?.age>=18?['嘴强王者','极限魅魔','肛门爱好','蔬菜爱好者','我爱汗臭味','天生绝育']:[]),
        '精打细算',
        '街坊能手',
        '偏爱现任伴侣的私密时光',
        '喜欢两人独处',
        '偏好多人成伴',
        ...(person?.age>=18?['性开放者']:[]),
        '喜欢有钱人',
        '喜欢多人匿名交流',
        '喜欢韩国人',
        '喜爱特殊夫妻恩爱',
        '偏好欧美外籍人士',
        '喜欢年下 / 姐弟恋',
        '偏爱年上成熟伴侣',
        '喜欢偷偷保持多段暧昧',
        '偏好熟人圈内的隐秘关系',
        '容易被强势支配型吸引',
        '向往匿名无负担的短暂邂逅',
        '更看重外表与身材胜过性格',
        '私下喜欢扮演不同身份约会',
        '对已婚或有伴侣的人更有兴趣',
        '喜欢在陌生城市彻底放飞自我'
      ];
    }

    getUnspokenSecretEffectCatalog() {
      return [
        { id: 'male_intimacy_difficulty', label: '暂停夫妻自动亲密', gender: 'M', re: /^我是阳痿$/,
          desc: '仅限成年男性角色的游戏设定。暂停夫妻自动亲密与和谐回升；双方仍可自愿安排手动亲密。' },
        { id: 'female_intimacy_difficulty', label: '暂停夫妻自动亲密', gender: 'F', re: /^石女一个$/,
          desc: '仅限成年女性角色的游戏设定。暂停夫妻自动亲密与和谐回升；双方仍可自愿安排手动亲密。' },
        { id: 'foreign', label: '外籍全面加成', desc: '对外籍对象交流+4、心动+12、第三者/秘密关系概率+18%', re: /外国人|外籍|跨国|洋人|老外/ },
        { id: 'thrifty_outings', label: '普通出行费八折', desc: '用个人钱包发起茶馆小聚或书店读书会时，场地费八折。发邀约时锁价，双方到场才扣费。不影响共用钱包、酒店和加急约会。', re: /^精打细算$/ },
        { id: 'neighborhood_pro', label: '街坊兼职完工薪酬 +20%', desc: '新接的街坊兼职完工薪酬增加 20%，接单时锁价。仍须完成规定工时，薪酬只发到自己的钱包。', re: /^街坊能手$/ },
        { id: 'conversation_king', label: '话题熟悉度 · 快速接约', desc: '普通对话不限次数，重复话题也能继续增加熟悉度，最高 100。仅主动开启快捷接约的熟人会即时接受普通活动；酒店、亲密与私密预约仍须各自确认。', re: /^交流王者$/ },
        { id: 'oral_master', label: '口交经验 ×2 · 满意度加成', adultOnly: true, presetOnly: true, re: /^嘴强王者$/,
          desc: '启用后，实际完成该分类获得双倍经验；对方满意度额外 +8 分，混合分类按占比计算。旧记录不补算，不改变实际次数或同意规则。' },
        { id: 'anal_preference', label: '肛类快感 · 满意度加成 · 登台资格', adultOnly: true, presetOnly: true, re: /^肛门爱好$/,
          desc: '完成肛交或相关已确认分类时，本人快感 +18 分、对方满意度 +10 分（混合分类按占比）。可申请剧场登台，仍须开启本人登台并逐人确认。' },
        { id: 'vegetable_enthusiast', label: '菜市口表演资格', adultOnly: true, presetOnly: true, re: /^蔬菜爱好者$/,
          desc: '成年角色可在东门菜市场的「菜市口奇观」申请登台，不限职业。仍须开启本人登台、逐人确认；不改变夜店、后门的资格或节目费用。' },
        { id: 'sweat_preference', label: '农民工对象快感与满意度加成 · 工业区剧场资格', adultOnly: true, presetOnly: true, re: /^我爱汗臭味$/,
          desc: '与成年农民工实际完成自愿亲密互动时，本人快感 +18，给对方的满意度评分 +8；不改变意愿。可进入工业区「农民工福利」剧场。' },
        { id: 'extreme_charm', label: '主动坦白 · 原谅概率 95%', adultOnly: true, presetOnly: true, re: /^极限魅魔$/,
          desc: '亲自向当前伴侣主动坦白时，原谅概率提高到 95%；本来就不介意的伴侣仍会原谅。只影响本次坦白，不适用于被动曝光。' },
        { id: 'stamina_reserve', label: '额外精力 +500', desc: '额外精力上限 +500，优先消耗，不叠加。休息、用餐与诊所可恢复；不会解除精力耗尽或濒死。', re: /^超强精力者$/ },
        { id: 'born_infertile', label: '任何行为均不怀孕', adultOnly: true, presetOnly: true, re: /^天生绝育$/,
          desc: '参加五十度灰、人体盛宴或任何亲密行为都不会怀孕，也不会让对方怀孕。参加五十度灰时不检查怀孕、绝育和避孕条件；人体盛宴照常拿酬金。已经登记的孕期不受影响。' },
        { id: 'fast_study', label: '一天完成学习', presetOnly: true, re: /^快速学习$/,
          desc: '新报名的学历和培训一天完成，数值奖励十倍，保留各项上限。费用和实际次数不变。' },
        { id: 'ninja_recovery', label: '过夜全部恢复', presetOnly: true, re: /^超强忍者$/,
          desc: '无论当天是什么状态、什么数值，第二天精力（含耗尽和濒死）、健康度、整洁度全部回满，休息和过夜还会恢复身体值损耗，特殊状态清空，当天掉下去的魅力、性感、风骚等能力值也会补回。不影响怀孕、金钱、关系和经历次数。' },
        { id: 'chosen_worker', label: '成人职业专长', desc: '现职为失足妇女时，成人活动费用与精力减半、专属收入翻倍、风骚额外 +100；自然风险降至 1%，不改特殊剧情。', re: /^天选小姐之人$/ },
        { id: 'black_intimacy', label: '私密亲密偏好', desc: '与符合偏好的黑人成年角色自愿亲密，精力消耗减半；作为其有效第三者期间，额外风骚 +5，不叠加。不会改变同意或交流概率。', re: /^偏爱大黑屌$/ },
        { id: 'partner_intimacy', label: '现任伴侣减耗', desc: '与现任成年伴侣单独自愿亲密时，精力消耗减半。', re: /^偏爱现任伴侣的私密时光$/ },
        { id: 'quiet_intimacy', label: '两人独处减耗', desc: '与一位成年同伴自愿亲密时，精力消耗减少 25%。', re: /^喜欢两人独处$/ },
        { id: 'group_intimacy', label: '多人成伴减耗', desc: '与至少两位成年同伴自愿亲密时，精力消耗减少 25%。', re: /^偏好多人成伴$/ },
        { id: 'open_intimacy', label: '多人关系减耗', adultOnly: true, re: /^性开放者$/,
          desc: '与至少两位成年同伴自愿发生关系时，精力、整洁度与健康度消耗减半。' },
        { id: 'black', label: '偏好黑人', desc: '对黑人对象交流+4、心动+10、秘密关系概率+14%', re: /黑人|非裔|非洲/ },
        { id: 'korea', label: '偏好韩国人', desc: '对韩国对象交流+4、心动+10、秘密关系概率+14%', re: /韩国|韩籍|欧巴|首尔/ },
        { id: 'western', label: '偏好欧美', desc: '对欧美/白人对象交流+4、心动+10、秘密关系概率+14%', re: /欧美|白人|欧洲|美国|英国|法国/ },
        { id: 'wealth', label: '偏爱有钱人', desc: '对富裕/豪门对象交流+3、心动+10、秘密关系概率+12%', re: /有钱|富豪|豪门|资产|阔佬|富裕|多金|金主/ },
        { id: 'multi_anon', label: '多人/匿名加成', desc: '匿名与私密交流+4、第三者自愿开放与秘密关系概率+15%', re: /多人|匿名|邂逅|无负担|陌生人/ },
        { id: 'special_couple', label: '特殊夫妻恩爱', desc: '恋人/夫妻互动与约会+4、心动+8、私密交流+3', re: /夫妻|恩爱|特殊|情趣|花样|亲密/ },
        { id: 'younger', label: '偏好年下', desc: '对年小≥3岁对象交流+3、心动+9、秘密关系概率+10%', re: /年下|姐弟|年轻|弟弟|妹妹|小奶狗|小狼狗/ },
        { id: 'older', label: '偏好年上', desc: '对年长≥4岁对象交流+3、心动+9、秘密关系概率+10%', re: /年上|成熟|大叔|姐姐|御姐|稳重/ },
        { id: 'flirt_multi', label: '多段暧昧倾向', desc: '聊天与私密互动+3、第三者与隐秘邀约接受率+12%', re: /暧昧|多段|偷偷|隐秘|偷情/ },
        { id: 'acquaintance', label: '熟人圈隐秘', desc: '友邻与熟人私密交流+4、友邻婚外关系概率+15%', re: /熟人|邻居|同事|圈内|身边|友邻/ },
        { id: 'dominant', label: '偏爱强势型', desc: '对强势/高家境对象心动+10、交流+3、秘密关系概率+10%', re: /强势|支配|霸道|控制|霸总|高冷/ },
        { id: 'looks', label: '外貌身材优先', desc: '对高颜值对象心动+12、交流+3、秘密关系概率+10%', re: /外表|颜值|身材|好看|漂亮|性感|长腿/ },
        { id: 'roleplay', label: '身份扮演约会', desc: '聊天、约会与私密/匿名交流全面+3、心动+5', re: /扮演|身份|角色|伪装|新鲜感|变装/ },
        { id: 'married_target', label: '偏爱已婚对象', desc: '做第三者/小三与友邻婚外接受率+18%、私密交流+4', re: /已婚|有伴侣|人夫|人妻|小三|第三者|插足/ },
        { id: 'travel_free', label: '异地放飞倾向', desc: '陌生结识、匿名交流与约会升温+4、秘密关系概率+10%', re: /陌生|异地|旅行|放飞|出差|酒店/ },
        { id: 'custom_spark', label: '私密情愫加成', desc: '通用私密偏好：交流与秘密互动+2、心动+4、秘密关系概率+6%', re: null }
      ];
    }

    inferUnspokenSecretEffect(text, explicitEffect = '') {
      const catalog = this.getUnspokenSecretEffectCatalog();
      const str = String(text || '');
      const reserved = catalog.find(e => (e.gender||e.presetOnly) && e.re.test(str));
      if (reserved) return reserved.id;
      if (explicitEffect && explicitEffect !== 'auto' && catalog.some(e => e.id === explicitEffect && !e.gender && !e.presetOnly)) {
        return explicitEffect;
      }
      const hit = catalog.find(e => e.re && e.re.test(str));
      return hit ? hit.id : 'custom_spark';
    }

    normalizeUnspokenSecretEntry(item, person) {
      const text = typeof item === 'string' ? item.trim() : String(item?.text || '').trim();
      if (!text) return null;
      const effect = this.inferUnspokenSecretEffect(text, typeof item === 'object' ? item?.effect : '');
      const meta = this.getUnspokenSecretEffectCatalog().find(e => e.id === effect) || this.getUnspokenSecretEffectCatalog().slice(-1)[0];
      if ((meta.gender||meta.adultOnly) && person!==undefined && !(person?.age>=18 && (!meta.gender||person?.gender===meta.gender) &&
        !person.dead && !person.deceased && !person.arrested &&
        !['dead','deceased','arrested','archived','ordained'].includes(person.status))) return null;
      return { text, effect: meta.id, label: meta.label, desc: meta.desc };
    }

    getUnspokenSecretEntries(personOrId, roster = window.FamilyLife?.roster?.(this)) {
      const id = typeof personOrId === 'string' ? personOrId : personOrId?.id;
      if (!id) return [];
      const copies = roster?.get?.(id) || [];
      const person = copies[0] || (typeof personOrId==='object'?personOrId:null) || this.findCharacterTarget(id)?.char || null;
      const byText = new Map();
      const pushAll = arr => {
        if (!Array.isArray(arr)) return;
        for (const item of arr) {
          const norm = this.normalizeUnspokenSecretEntry(item, person);
          if (norm && !byText.has(norm.text)) byText.set(norm.text, norm);
        }
      };
      if (personOrId && typeof personOrId === 'object') pushAll(personOrId.unspokenSecrets);
      for (const c of copies) pushAll(c?.unspokenSecrets);
      pushAll(this.state?.n2?.profiles?.['p:' + id]?.unspokenSecrets);
      return [...byText.values()];
    }

    getUnspokenSecrets(personOrId) {
      return this.getUnspokenSecretEntries(personOrId).map(e => e.text);
    }

    hasUnspokenSecret(personOrId, label) {
      if (!personOrId || !label) return false;
      return this.getUnspokenSecrets(personOrId).includes(label);
    }

    lovesForeigners(personOrId) {
      return this.getUnspokenSecretEntries(personOrId).some(e => e.effect === 'foreign');
    }

    evaluateUnspokenSecretBonus(viewer, target, context = 'general') {
      const res = { score: 0, chat: 0, chance: 0, labels: [] };
      if (!viewer || !target || viewer.id === target.id) return res;
      const entries = this.getUnspokenSecretEntries(viewer);
      if (!entries.length) return res;
      const targetMarried = Boolean((this.state?.marriages || []).some(m => !this.isMarriageArchived(m) && (m.male?.id === target.id || m.female?.id === target.id)));
      const targetPartnered = targetMarried || Boolean((this.state?.dating || []).some(d => d.male?.id === target.id || d.female?.id === target.id));
      const ageDiff = (Number(target.age) || 0) - (Number(viewer.age) || 0);
      const add = (entry, score, chat, chance) => {
        res.score += score;
        res.chat += chat;
        res.chance += chance;
        if (!res.labels.includes(entry.text)) res.labels.push(entry.text);
      };
      for (const entry of entries) {
        switch (entry.effect) {
          case 'foreign':
            if (target.isForeign === true) add(entry, 12, 4, 0.18);
            break;
          case 'thrifty_outings':
          case 'neighborhood_pro':
          case 'conversation_king': // Not a general acceptance modifier.
          case 'oral_master':
          case 'anal_preference':
          case 'vegetable_enthusiast':
          case 'sweat_preference':
          case 'extreme_charm':
          case 'stamina_reserve':
          case 'chosen_worker':
          case 'partner_intimacy':
          case 'quiet_intimacy':
          case 'group_intimacy':
          case 'open_intimacy':
          case 'male_intimacy_difficulty':
          case 'female_intimacy_difficulty':
          case 'black_intimacy': // Applies to expense and derived stats, never acceptance or chat odds.
            break;
          case 'black':
            if (target.ethnicityTag === '黑人') add(entry, 10, 4, 0.14);
            break;
          case 'korea':
            if (target.nationality === '韩国') add(entry, 10, 4, 0.14);
            break;
          case 'western':
            if (target.ethnicityTag === '白人' || ['美国', '英国', '法国', '德国', '加拿大', '澳大利亚', '意大利', '俄罗斯'].includes(target.nationality)) add(entry, 10, 4, 0.14);
            break;
          case 'wealth':
            if ((Number(target.wealthTier) || 1) >= 3) add(entry, 10, 3, 0.12);
            break;
          case 'multi_anon':
            add(entry, 5, 4, 0.15);
            break;
          case 'special_couple':
            add(entry, 8, 4, 0.10);
            break;
          case 'younger':
            if (ageDiff <= -3) add(entry, 9, 3, 0.10);
            break;
          case 'older':
            if (ageDiff >= 4) add(entry, 9, 3, 0.10);
            break;
          case 'flirt_multi':
            add(entry, 6, 3, 0.12);
            break;
          case 'acquaintance':
            add(entry, 5, 4, 0.15);
            break;
          case 'dominant':
            if (['snob', 'narcissist', 'ambitious', 'stubborn'].includes(target.mainTrait) || (Number(target.wealthTier) || 1) >= 3) add(entry, 10, 3, 0.10);
            break;
          case 'looks':
            if ((Number(target.appTier) || 1) >= 3) add(entry, 12, 3, 0.10);
            break;
          case 'roleplay':
            add(entry, 5, 3, 0.08);
            break;
          case 'married_target':
            if (targetPartnered || context === 'third' || context === 'neighbor') add(entry, 10, 4, 0.18);
            break;
          case 'travel_free':
            add(entry, 5, 4, 0.10);
            break;
          default:
            add(entry, 4, 2, 0.06);
            break;
        }
      }
      res.score = Math.min(24, res.score);
      res.chat = Math.min(10, res.chat);
      res.chance = Math.min(0.32, Number(res.chance.toFixed(3)));
      return res;
    }

    syncUnspokenSecrets(charId, nextList) {
      const copies = window.FamilyLife?.roster?.(this)?.get?.(charId) || [];
      const person = copies[0] || this.findCharacterTarget(charId)?.char || null;
      const byText = new Map();
      for (const item of (Array.isArray(nextList) ? nextList : [])) {
        const norm = this.normalizeUnspokenSecretEntry(item, person);
        if (norm && !byText.has(norm.text)) byText.set(norm.text, { text: norm.text, effect: norm.effect });
      }
      const clean = [...byText.values()];
      for (const c of copies) c.unspokenSecrets = clean.map(x => ({ ...x }));
      if (!this.state.n2 || typeof this.state.n2 !== 'object') this.state.n2 = {};
      if (!this.state.n2.profiles || typeof this.state.n2.profiles !== 'object') this.state.n2.profiles = {};
      const key = 'p:' + charId;
      if (!this.state.n2.profiles[key] || typeof this.state.n2.profiles[key] !== 'object') this.state.n2.profiles[key] = {};
      this.state.n2.profiles[key].unspokenSecrets = clean.map(x => ({ ...x }));
      window.A5Ninja?.learn(this,charId);
      this.saveGame();
      return clean;
    }

    addUnspokenSecret(charId, raw, explicitEffect = 'auto') {
      if (!charId) return { ok: false, msg: '未找到人物档案。' };
      const text = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      if (!text) return { ok: false, msg: '请输入要添加的私有属性内容。' };
      const cur = this.getUnspokenSecretEntries(charId);
      if (cur.some(x => x.text === text)) return { ok: false, msg: '该私有属性已在列表中。' };
      const target = window.FamilyLife?.roster?.(this)?.get?.(charId)?.[0] || this.findCharacterTarget(charId)?.char || null;
      if (this.getUnspokenSecretEffectCatalog().some(e => (e.gender||e.presetOnly) && e.id===explicitEffect && !e.re.test(text)))
        return { ok: false, msg: '这项私有属性须使用对应的预设文字。' };
      const norm = this.normalizeUnspokenSecretEntry({ text, effect: explicitEffect }, target);
      if (!norm) return { ok: false, msg: ['嘴强王者','极限魅魔','肛门爱好','蔬菜爱好者','我爱汗臭味','性开放者','天生绝育'].includes(text)?'这项私有属性仅适用于成年角色。':'这项私有属性仅适用于对应性别的成年角色。' };
      this.syncUnspokenSecrets(charId, [...cur, norm]);
      return { ok: true, msg: `已记下「${text}」· 生效效果：${norm.label}（${norm.desc}）` };
    }

    removeUnspokenSecret(charId, raw) {
      if (!charId) return { ok: false, msg: '未找到人物档案。' };
      const cur = this.getUnspokenSecretEntries(charId);
      const next = cur.filter(x => x.text !== raw);
      if (next.length === cur.length) return { ok: false, msg: '未找到该条记录。' };
      this.syncUnspokenSecrets(charId, next);
      return { ok: true, msg: `已移除「${raw}」。` };
    }

    friendFormalConflict(...ids) {
      const involved=r=>ids.some(id=>r?.male?.id===id||r?.female?.id===id);
      return (this.state.dating||[]).some(involved)||
        (this.state.marriages||[]).some(m=>m&&!this.isMarriageArchived(m)&&involved(m));
    }

    findOrdinaryFriend(a,b) {
      if(!a||!b||a===b)return null;
      return (this.state.friends||[]).find(r=>[r?.male?.id,r?.female?.id].includes(a)&&[r?.male?.id,r?.female?.id].includes(b))||null;
    }

    isFriendPair(a,b) {
      if(!a||!b||a===b)return false;
      return Boolean(this.findOrdinaryFriend(a,b)||(this.state.platonicFriends||[])
        .some(r=>Array.isArray(r?.ids)&&r.ids.length===2&&a!==b&&r.ids.includes(a)&&r.ids.includes(b)));
    }

    addPersonalFriend(peerId) {
      const actor=window.N2?.actor();
      if(!actor||actor.id!==this.state.n2?.actorId)return {ok:false,msg:'请先选择当前个人身份。'};
      return this.addFriendPair(actor.id,peerId,{source:'personal',familiarity:window.N2.rapport(peerId)});
    }

    // Independent bilateral friendship, never relocates a registered person or changes family status.
    addFriendPair(leftId,rightId,initialFriendship=null) {
      const fail=msg=>({ok:false,msg});
      if(!leftId||!rightId||leftId===rightId)return fail('请选择两位不同的人物。');
      if(this.isFriendPair(leftId,rightId))return fail('两人已经是朋友。');
      const source=initialFriendship?.source||'matchmaker',actor=window.N2?.actor();
      if(source==='personal'&&(actor?.id!==leftId||actor?.id!==this.state.n2?.actorId))
        return fail('当前身份不能替其他人物添加朋友。');
      const roster=window.FamilyLife.roster(this);
      const nearby=source==='personal'?(window.N2Town?.nearby()||[]):[];
      const copies=[leftId,rightId].map(id=>roster.get(id) || nearby.filter(x=>x.id===id));
      const blocked=['dead','deceased','arrested','archived','ordained'];
      const live=x=>x?.id&&x.age>=16&&!x.dead&&!x.deceased&&!x.arrested&&!blocked.includes(x.status);
      const [male,female]=copies.map(rows=>rows[0]);
      if(!live(male)||!live(female)||copies.some(rows=>rows.some(x=>!live(x))))return fail('有一方当前无法添加朋友。');
      if((male.age<18||female.age<18)&&source!=='matchmaker')
        return fail('未成年人只可通过红娘登记纯友谊。');
      if(source==='anonymous'&&copies.some(rows=>rows.some(x=>x.anonymousFriendPreference===false)))return fail('有一方暂不愿登记朋友关系。');
      return this.commitGameplay('relation', 'addFriendPair', () => {
        const bond=this.state.pairBonds?.[this.getPairKey(leftId,rightId)];
        const left=JSON.parse(JSON.stringify(male)),right=JSON.parse(JSON.stringify(female));
        if(!roster.has(leftId))left.status='friend';
        if(!roster.has(rightId))right.status='friend';
        const friend={
          id:'fr_'+(this.uid++),male:left,female:right,independentFriend129:true,
          familiarity:Number.isFinite(initialFriendship?.familiarity)?clamp(initialFriendship.familiarity,0,100):0,
          compatibility:Number.isFinite(initialFriendship?.compatibility)?clamp(initialFriendship.compatibility,0,100):this.computeInitialCompatibility(male,female,null,false),
          dates:bond?.dates||0,weeksKnown:0,addedDate:typeof initialFriendship?.addedDate==='string'?initialFriendship.addedDate:this.getDateString(),
          lastChatDay:-1,lastNote:typeof initialFriendship?.lastNote==='string'?initialFriendship.lastNote:'双方已加入彼此的朋友台账。'
        };
        (this.state.friends ||= []).unshift(friend);
        const msg=`${male.name} 与 ${female.name} 已成为朋友，双方的朋友台账均已更新。`;
        this.addEventLog('朋友',msg,'general');
        this.saveGame();this.emit('friend_added',{friend});
        return {ok:true,friend,msg};
      });
    }

    ledgerCareOffer(kind, id) {
      const plans = {
        friends: { label: '茶馆联络', fee: 30, fields: [['familiarity', 50, 16, '熟悉度'], ['compatibility', 55, 4, '契合度']], note: 'lastNote' },
        dating: { label: '主题谈心', fee: 100, fields: [['affection', 60, 14, '感情度'], ['compatibility', 60, 6, '契合度']], note: 'lastEventNote' },
        marriages: { label: '家庭沟通辅导', fee: 160, fields: [['satisfaction', 60, 10, '满意度'], ['compatibility', 60, 4, '契合度']], note: 'lastLedgerCare' },
      };
      const plan = Object.hasOwn(plans, kind) ? plans[kind] : null;
      const pair = plan && ((this.state[kind] || []).find(row => row?.id === id) ||
        (kind==='friends'&&String(id).startsWith('pending-friend:')?window.AnonymousVenues?.listedFriends(this).find(r=>r.id===id):null));
      if (!pair?.male || !pair?.female) return { ok: false, reason: '未找到这段关系。' };
      const changes = plan.fields.map(([key, fallback, boost, label]) => {
        const current = clamp(Number.isFinite(pair[key]) ? pair[key] : fallback, 0, 100);
        return { key, next: Math.min(100, current + boost), label, gain: Math.min(boost, 100 - current) };
      });
      const describe = changes.map(change => `${change.label} +${change.gain}`).join('、');
      let reason = '';
      if (kind === 'marriages' && this.isMarriageArchived(pair)) reason = '该家庭已归档。';
      else if (kind !== 'friends' && (!(pair.male.age >= 18 && pair.female.age >= 18) ||
        window.FamilyLife.related(this, pair.male.id, pair.female.id))) reason = '这段关系不符合安排条件。';
      else if (!changes.some(change => change.gain > 0)) reason = '两项指标均已达上限，无需付费。';
      else if (this.state.money < plan.fee) reason = `现金不足 ¥${plan.fee}。`;
      return { ok: !reason, reason, pair, ...plan, changes, describe };
    }

    purchaseLedgerCare(kind, id) {
      const offer = this.ledgerCareOffer(kind, id);
      if (!offer.ok) return { ok: false, msg: offer.reason };
      const { pair, changes, fee, label, describe, note } = offer;
      this.state.money -= fee;
      this.state.stats.totalExpense = (this.state.stats.totalExpense || 0) + fee;
      for (const change of changes) pair[change.key] = change.next;
      const msg = `已支付 ¥${fee} 安排${label}，${describe}。`;
      pair[note] = msg;
      if(pair.pendingFriend)window.AnonymousVenues.pendingFriendUpdate(this,id,pair);
      this.addEventLog(label, `${pair.male.name} 与 ${pair.female.name}：${msg}`, 'general');
      this.saveGame();
      return { ok: true, msg };
    }

    chatFriendPair(friendId, tone = 'warm') {
      const fr = (this.state.friends || []).find(x => x.id === friendId);
      if (!fr) return { ok: false, msg: '未找到该朋友记录' };
      if (tone === 'cold') {
        const famDrop = randInt(15, 22);
        const compDrop = randInt(2, 4);
        fr.familiarity = clamp((fr.familiarity ?? 50) - famDrop, 0, 100);
        fr.compatibility = clamp((fr.compatibility ?? 55) - compDrop, 0, 100);
        fr.lastNote = `聊得敷衍冷淡、话不投机，友情熟悉度 -${famDrop}、契合度 -${compDrop}。`;
        this.addEventLog('朋友疏远', `${fr.male.name} 与 ${fr.female.name} 因敷衍冷落话不投机，熟悉度 -${famDrop}（当前 ${fr.familiarity}）`, 'general');
        if (fr.familiarity <= 0) {
          const names = `${fr.male.name} 与 ${fr.female.name}`;
          const ret = this.returnFriendToRoster(friendId, '因疏远冷淡不再往来');
          return {
            ok: true,
            negative: true,
            separated: true,
            members: ret.members || [],
            msg: `因疏远冷淡，${names} 不再往来。 `+ret.msg
          };
        }
        this.saveGame();
        return {
          ok: true,
          negative: true,
          separated: false,
          friend: fr,
          msg: `敷衍冷落让气氛变僵：${fr.male.name} 与 ${fr.female.name} 熟悉度 -${famDrop}（当前 ${fr.familiarity}）。`
        };
      }
      fr.lastChatDay = this.state.day;
      const famGain = randInt(8, 12)+(window.RelationshipBackground?.pair(fr.male,fr.female)||0);
      const compGain = randInt(1, 3)+(window.RelationshipBackground?.pair(fr.male,fr.female)?1:0);
      fr.familiarity = clamp((fr.familiarity ?? 50) + famGain, 0, 100);
      fr.compatibility = clamp((fr.compatibility ?? 55) + compGain, 0, 100);
      fr.lastNote = `日常闲聊联络，友情熟悉度 +${famGain}、契合度 +${compGain}。`;
      this.saveGame();
      return { ok: true, friend: fr, msg: `联络成功！${fr.male.name} 与 ${fr.female.name} 熟悉度 +${famGain}（当前 ${fr.familiarity}）。` };
    }

    // 退回名册（不记录前任）
    returnFriendToRoster(friendId) {
      const idx = (this.state.friends || []).findIndex(x => x.id === friendId);
      if (idx === -1) return { ok: false, msg: '未找到该朋友记录' };
      const fr = this.state.friends[idx];
      this.state.friends.splice(idx, 1);
      if(fr.independentFriend129){
        const msg='已结束这段朋友联络，双方其他关系不变。';
        this.addEventLog('朋友',msg,'general');this.saveGame();
        return {ok:true,members:[],msg};
      }

      const chA = JSON.parse(JSON.stringify(fr.male));
      const chB = JSON.parse(JSON.stringify(fr.female));
      const remaining=window.FamilyLife.roster(this),returned=[];
      [chA, chB].forEach((ch) => {
        if(remaining.has(ch.id))return;
        ch.status = 'single';
        ch.knownMainTrait = true;
        window.PortraitEngine.resolveLook(ch);
        this.state.members.unshift(ch);
        returned.push(ch);
      });

      const release=returned.length?' '+returned.map(ch=>ch.name).join('、')+' 回到名册。':'';
      const msg=`已解除 ${chA.name} 与 ${chB.name} 的这段友谊，其他关系不变，不产生前任记录。`+release;
      this.addEventLog('朋友',msg,'general');
      this.saveGame();
      return {ok:true,members:returned,msg};
    }

    friendProgressionReason(fr) {
      if(!fr?.male?.id||!fr.female?.id)return '未找到当前朋友关系。';
      const roster=window.FamilyLife.roster(this);
      const [a,b]=[fr.male,fr.female].map(p=>roster.get(p.id)?.[0]);
      if(!a||!b||[a,b].some(p=>p.dead||p.deceased||p.arrested||['dead','deceased','arrested','archived','ordained'].includes(p.status)))return '有一方当前无法推进关系。';
      if(![a,b].every(p=>p.age>=18&&!p.needsParentConfirm))return '双方须年满 18 岁并确认本人登记意愿。';
      if([a,b].some(p=>p.n2RelationshipPreference===false))return '有一方暂不愿推进关系。';
      const ids=[a.id,b.id];
      if(this.friendFormalConflict(...ids))return '有一方已有正式交往或婚姻。';
      if(window.FamilyLife.related(this,...ids))return '双方存在亲缘限制，不能推进关系。';
      return this.romanticPreferenceReason(a,b);
    }

    // 从朋友推进至交往（严格限制双方 >= 18 岁）
    promoteFriendToDating(friendId, {personalActorId=null}={}) {
      const idx = (this.state.friends || []).findIndex(x => x.id === friendId);
      if (idx === -1) return { ok: false, msg: '未找到该朋友记录' };
      const fr = this.state.friends[idx];
      const roster=window.FamilyLife.roster(this);
      const [male,female]=[fr.male,fr.female].map(p=>roster.get(p.id)?.[0]||p);
      const personal=Boolean(personalActorId&&window.N2?.actor()?.id===personalActorId&&[male.id,female.id].includes(personalActorId));
      if((personalActorId||this.state.n2?.actorId)&&!personal)return {ok:false,msg:'当前角色不能推进这段关系。'};
      const reason=this.friendProgressionReason(fr);if(reason)return {ok:false,msg:reason};
      if ((fr.familiarity || 0) < 50) {
        return { ok: false, msg: `双方熟悉度需达到 50 分以上才可确立交往（当前 ${fr.familiarity || 0}）` };
      }

      return this.commitGameplay('relation', 'promoteFriendToDating', () => {
        this.state.friends.splice(idx, 1);
        if (!Array.isArray(this.state.dating)) this.state.dating = [];
        const maleCopy = JSON.parse(JSON.stringify(male));
        const femaleCopy = JSON.parse(JSON.stringify(female));
        maleCopy.status = 'dating';
        femaleCopy.status = 'dating';

        const datingRecord = {
          id: 'date_' + (this.uid++),
          male: maleCopy,
          female: femaleCopy,
          affection: clamp(Math.round((fr.familiarity || 55) + 4), 50, 95),
          compatibility: clamp(fr.compatibility || this.computeInitialCompatibility(maleCopy, femaleCopy, null, false), 5, 100),
          dates: fr.dates || 0,
          daysDating: 0,
          weeksDating: 0,
          startedDate: this.getDateString(),
          lastChatDay: -1,
          lastDateDay: -1,
          lastEventNote: '由朋友自然升温确立男女朋友关系！',
          unrevealedSecrets: [maleCopy, femaleCopy]
            .filter(p => p && p.hiddenTrait && p.hiddenTrait !== 'none' && !p.unlockedHidden)
            .map(p => ({ memberId: p.id, name: p.name, traitId: p.hiddenTrait, resolved: false }))
        };

        this.state.members=this.state.members.filter(p=>p.id!==male.id&&p.id!==female.id);
        this.state.dating.unshift(datingRecord);
        this.state.stats.datingStarted = (this.state.stats.datingStarted || 0) + 1;
        this.addEventLog('交往', `${male.name}与${female.name}从朋友推进为男女朋友，移入交往列表。`, 'general');
        this.addHandbook('友达以上', `${male.name}与${female.name}由朋友正式确立交往关系！`);
        if(!personal)this.recordWeeklyProgress('goal_match');
        this.saveGame();
        this.emit('dating_started', { dating: datingRecord });
        return {
          ok: true,
          dating: datingRecord,
          msg: `${male.name} 与 ${female.name} 已从「朋友」推进至「交往」列表！`
        };
      });
    }

    // 从朋友直接结婚（严格限制双方 >= 18 岁）
    promoteFriendToMarriage(friendId,{personalActorId=null}={}) {
      const idx = (this.state.friends || []).findIndex(x => x.id === friendId);
      if (idx === -1) return { ok: false, msg: '未找到该朋友记录' };
      const fr = this.state.friends[idx];
      const roster=window.FamilyLife.roster(this);
      const [male,female]=[fr.male,fr.female].map(p=>roster.get(p.id)?.[0]||p);
      const personal=Boolean(personalActorId&&window.N2?.actor()?.id===personalActorId&&[male.id,female.id].includes(personalActorId));
      if((personalActorId||this.state.n2?.actorId)&&!personal)return {ok:false,msg:'当前角色不能办理这段关系的登记。'};
      const reason=this.friendProgressionReason(fr);if(reason)return {ok:false,msg:reason};
      if(this.isWeddingConflict(male,female))return {ok:false,msg:'双方当前存在婚礼冲突。'};
      if ((fr.familiarity || 0) < 72) {
        return { ok: false, msg: `熟悉度需达到 72 分以上才可直接领证结婚（当前 ${fr.familiarity || 0}）` };
      }

      // 复用交往转结婚逻辑：先移除朋友记录，再生成婚姻记录
      return this.commitGameplay('marriage', 'promoteFriendToMarriage', () => {
        this.state.friends.splice(idx, 1);
        const tempDating = {
          id: 'tmp_' + (this.uid++),
          male:JSON.parse(JSON.stringify(male)),
          female:JSON.parse(JSON.stringify(female)),
          affection: fr.familiarity,
          compatibility: fr.compatibility,
          dates: Math.max(2, fr.dates || 0)
        };
        if (!Array.isArray(this.state.dating)) this.state.dating = [];
        this.state.dating.unshift(tempDating);
        const result=this.promoteDatingToMarriage(tempDating.id,{personalActorId});
        if(result.ok){
          const retained=this.state.members.filter(p=>p.id!==male.id&&p.id!==female.id);
          if(retained.length!==this.state.members.length){this.state.members=retained;this.saveGame();}
        }else{
          this.state.dating=this.state.dating.filter(d=>d.id!==tempDating.id);
          this.state.friends.splice(idx,0,fr);
        }
        return result;
      });
    }

    getDatingBreakupRisk(d) {
      if (!d || !d.male || !d.female) return { prob: 0.12, pct: 12, label: '磨合中', canMarry: false };
      let prob = 0.12;
      const compat = typeof d.compatibility === 'number' ? d.compatibility : 60;
      const aff = typeof d.affection === 'number' ? d.affection : 60;
      if (compat < 50) prob += 0.16;
      else if (compat < 65) prob += 0.08;
      else if (compat >= 80) prob -= 0.04;
      if (aff < 45) prob += 0.18;
      else if (aff < 60) prob += 0.08;
      else if (aff >= 80) prob -= 0.04;
      const eduC = this.getEducationCompatibility(d.male.edu, d.female.edu);
      if (eduC.gap >= 3) prob += 0.08;
      else if (eduC.gap === 2) prob += 0.04;
      const unrev = Array.isArray(d.unrevealedSecrets) ? d.unrevealedSecrets.filter(x => !x.resolved).length : 0;
      prob += unrev * 0.05;
      if ((d.male.preferNoEx && (d.female.exes || []).length > 0) || (d.female.preferNoEx && (d.male.exes || []).length > 0)) {
        prob += 0.08;
      }
      prob = clamp(Number(prob.toFixed(2)), 0.04, 0.58);
      const isMinor = (d.male.age || 0) < 18 || (d.female.age || 0) < 18;
      const canMarry = !window.FamilyLife.related(this,d.male?.id,d.female?.id) && !this.romanticPreferenceReason(d.male,d.female) && !isMinor && (aff >= 72 || (aff >= 65 && (d.dates || 0) >= 2));
      const label = prob >= 0.30 ? '极易分手' : (prob >= 0.18 ? '磨合脆弱' : '感情稳定');
      return { prob, pct: Math.round(prob * 100), label, canMarry };
    }

    startDating(maleId, femaleId) {
      const officeBlock=this.matchboardFriendRestriction(maleId,femaleId);if(officeBlock)return {ok:false,msg:officeBlock};
      const pair = this.evaluatePair(maleId, femaleId);
      if (!pair) return { ok: false, msg: '配对不存在' };
      if(pair.restrictedPair||pair.preferenceReason)return {ok:false,msg:pair.preferenceReason||'这组不能安排交往或婚配。'};
      const { male, female, maleView, femaleView, bond } = pair;
      if ((male.age || 0) < 18 || (female.age || 0) < 18) {
        return { ok: false, msg: '16~17 岁仅支持加入「朋友」列表纯友谊联络，满 18 岁后方可确立交往' };
      }
      if (male.needsParentConfirm || female.needsParentConfirm) {
        return { ok: false, msg: '一方为父母代报，请先找本人喝茶确认意愿后再确立交往' };
      }
      if (!pair.canStartDating) {
        return { ok: false, msg: `双方接受度需均达到 50 分以上才可确立交往（当前 ${maleView.total} / ${femaleView.total}）` };
      }

      return this.commitGameplay('match', 'startDating', () => {
        if (!Array.isArray(this.state.dating)) this.state.dating = [];
        const initAff = clamp(Math.round((maleView.total + femaleView.total) / 2), 45, 92);
        const initCompat = this.computeInitialCompatibility(male, female, pair, false);
        const maleCopy = JSON.parse(JSON.stringify(male));
        const femaleCopy = JSON.parse(JSON.stringify(female));
        maleCopy.status = 'dating';
        femaleCopy.status = 'dating';

        const datingRecord = {
          id: 'date_' + (this.uid++),
          male: maleCopy,
          female: femaleCopy,
          affection: initAff,
          compatibility: initCompat,
          dates: bond ? (bond.dates || 0) : 0,
          daysDating: 0,
          weeksDating: 0,
          startedDate: this.getDateString(),
          lastChatDay: -1,
          lastDateDay: -1,
          lastEventNote: '刚刚确立男女朋友关系，已从牵线板移入「经营与活动 → 交往」跟踪。',
          unrevealedSecrets: [maleCopy, femaleCopy]
            .filter(p => p && p.hiddenTrait && p.hiddenTrait !== 'none' && !p.unlockedHidden)
            .map(p => ({ memberId: p.id, name: p.name, traitId: p.hiddenTrait, resolved: false }))
        };

        this.state.dating.unshift(datingRecord);
        this.state.stats.datingStarted = (this.state.stats.datingStarted || 0) + 1;

        this.state.members = this.state.members.filter(m => m.id !== male.id && m.id !== female.id);
        Object.keys(this.state.pairBonds).forEach((k) => {
          if (k.startsWith(male.id + '|') || k.endsWith('|' + male.id) || k.startsWith(female.id + '|') || k.endsWith('|' + female.id)) {
            delete this.state.pairBonds[k];
          }
        });
        const nextM = this.state.members.find(m => m.gender === 'M');
        const nextF = this.state.members.find(m => m.gender === 'F');
        this.state.selectedMaleId = nextM ? nextM.id : null;
        this.state.selectedFemaleId = nextF ? nextF.id : null;

        this.addEventLog('交往', `${male.name}与${female.name}确立男女朋友关系，移入交往列表跟踪。`, 'general');
        this.addHandbook('确立交往', `${male.name}与${female.name}牵手开始交往（初始感情度 ${initAff} · 契合度 ${initCompat}），已腾出牵线板位置。`);
        this.recordWeeklyProgress('goal_match', 1);
        this.saveGame();
        this.emit('dating_started', { dating: datingRecord });
        return {
          ok: true,
          dating: datingRecord,
          msg: `${male.name} 与 ${female.name} 已确立交往关系！已移入「经营与活动 → 交往」，不再占用牵线列表。`
        };
      });
    }

    chatDatingCouple(datingId, tone = 'warm') {
      const d = (this.state.dating || []).find(x => x.id === datingId);
      if (!d) return { ok: false, msg: '未找到该交往记录' };
      if(window.FamilyLife.related(this,d.male?.id,d.female?.id))return {ok:false,msg:'这组不能安排交往或婚配。'};
      if (tone === 'cold') {
        const affDrop = randInt(16, 24);
        const compDrop = randInt(4, 6);
        d.affection = clamp((d.affection || 60) - affDrop, 0, 100);
        d.compatibility = clamp((d.compatibility || 60) - compDrop, 0, 100);
        d.lastEventNote = `敷衍冷战说重话，感情度 -${affDrop}、契合度 -${compDrop}。`;
        this.addEventLog('交往冷战', `${d.male.name} 与 ${d.female.name} 谈心时敷衍说重话，感情度 -${affDrop}（当前 ${d.affection}）、契合度 -${compDrop}`, 'crisis');
        if (d.affection <= 0) {
          const names = `${d.male.name} 与 ${d.female.name}`;
          const br = this.breakupDating(datingId, '感情归零，冷战分手', false);
          return {
            ok: true,
            negative: true,
            separated: true,
            members: br.members || [],
            msg: `感情归零，${names} 分手并自动回到候选列表（已互记前任）`
          };
        }
        this.saveGame();
        return {
          ok: true,
          negative: true,
          separated: false,
          dating: d,
          msg: `敷衍冷战伤了感情：${d.male.name} 与 ${d.female.name} 感情度 -${affDrop}（当前 ${d.affection}）、契合度 -${compDrop}。`
        };
      }
      d.lastChatDay = this.state.day;
      const affGain = randInt(6, 10)+(window.RelationshipBackground?.pair(d.male,d.female)||0);
      const compGain = randInt(2, 4)+(window.RelationshipBackground?.pair(d.male,d.female)?1:0);
      d.affection = clamp((d.affection || 60) + affGain, 0, 100);
      d.compatibility = clamp((d.compatibility || 60) + compGain, 0, 100);
      d.lastEventNote = `日常谈心增进理解，感情度 +${affGain}、契合度 +${compGain}。`;
      this.saveGame();
      return { ok: true, dating: d, msg: `谈心成功！感情度 +${affGain}（当前 ${d.affection}）、契合度 +${compGain}。` };
    }

    dateDatingCouple(datingId,{personalPayerId=null,spotId=''}={}) {
      if(this.state.n2?.actorId&&!personalPayerId)return {ok:false,msg:'请用本人的身份提出约会。'};
      const d = (this.state.dating || []).find(x => x.id === datingId);
      if (!d) return { ok: false, msg: '未找到该交往记录' };
      if(window.FamilyLife.related(this,d.male?.id,d.female?.id))return {ok:false,msg:'这组不能安排交往或婚配。'};
      if (!(d.male?.age >= 18 && d.female?.age >= 18)) return {ok:false,msg:'双方未满 18 岁，不能安排交往约会。'};
      const personal=personalPayerId&&window.N2?.actor()?.id===personalPayerId&&[d.male.id,d.female.id].includes(personalPayerId);
      if(personalPayerId&&!personal)return {ok:false,msg:'当前身份不能发起这次约会。'};
      if(personal&&[d.male,d.female].some(p=>!window.N2.playable(p)||p.n2RelationshipPreference===false||
        p.n2TalkPreference===false||p.n2OutingPreference===false))return {ok:false,msg:'有一方现在不方便约会。'};
      const spot=personal&&spotId?window.GAME_CONFIG.DATE_SPOTS.find(p=>p.id===spotId):null;
      if(spotId&&!spot)return {ok:false,msg:'请重新选择有效的约会地点。'};
      const cost=spot?.cost??60;
      if (personal?!window.N2.pay(cost,personalPayerId):this.state.money < cost) {
        return { ok: false, msg: `现金不足，安排交往约会升温需要 ¥${cost}` };
      }
      if(!personal){this.state.money -= cost;this.state.stats.totalExpense += cost;}
      d.lastDateDay = this.state.day;
      d.dates = (d.dates || 0) + 1;
      const bonus=spot?Math.floor(spot.baseBonus/2)+[d.male,d.female].filter(p=>spot.prefTraits.includes(p.mainTrait)).length:0;
      const town=window.M3TownEffects?.date(this,d.male,d.female,spot?.id)||{value:0,note:''};
      const affGain = Math.min(100-(d.affection||60),randInt(12,16)+bonus+town.value+(window.RelationshipBackground?.pair(d.male,d.female)||0));
      const compGain = randInt(4, 6)+(window.RelationshipBackground?.pair(d.male,d.female)?1:0);
      d.affection = clamp((d.affection || 60) + affGain, 5, 100);
      d.compatibility = clamp((d.compatibility || 60) + compGain, 5, 100);
      d.lastEventNote = `安排浪漫约会升温（第 ${d.dates} 次），感情度 +${affGain}、契合度 +${compGain}。`;
      if(!personal)this.recordWeeklyProgress('goal_dates');
      this.saveGame();
      return { ok: true, dating: d, msg: `${spot?.name||'约会升温成功'}（${cost?'−¥'+cost:'免费'}）！感情度 +${affGain}${town.note}（当前 ${d.affection}）、契合度 +${compGain}。` };
    }

    promoteDatingToMarriage(datingId, {personalActorId=null,autonomous=false}={}) {
      const idx = (this.state.dating || []).findIndex(x => x.id === datingId);
      if (idx === -1) return { ok: false, msg: '未找到该交往记录' };
      const d = this.state.dating[idx];
      const { male, female } = d;
      // An autonomous sandbox couple registers by itself: no agency fee, no reputation, like a personal registration.
      const personal=Boolean(autonomous&&this.isSandbox()||personalActorId&&window.N2?.actor()?.id===personalActorId&&[male.id,female.id].includes(personalActorId));
      if((personalActorId||this.state.n2?.actorId)&&!personal)return {ok:false,msg:'当前角色不能办理这段关系的登记。'};
      const crossPreference=this.romanticPreferenceReason(male,female);
      if(crossPreference)return {ok:false,msg:crossPreference};
      if(window.FamilyLife.related(this,male.id,female.id))return {ok:false,msg:'这组不能安排交往或婚配。'};
      if ((male.age || 0) < 18 || (female.age || 0) < 18) {
        return { ok: false, msg: '双方满 18 岁后方可办理领证成婚' };
      }
      const arrestHit = this.triggerWeddingArrestIfConflict(male, female, { source: 'dating', datingId });
      if (arrestHit) return arrestHit;
      const risk = this.getDatingBreakupRisk(d);
      if (!risk.canMarry) {
        return { ok: false, msg: `感情火候尚欠：需感情度 ≥ 72（或约会 ≥ 2 次且感情度 ≥ 65）方可领证结婚（当前感情度 ${d.affection} · 约会 ${d.dates || 0} 次）` };
      }

      return this.commitGameplay('marriage', 'promoteDatingToMarriage', () => {
        this.state.dating.splice(idx, 1);
        const cfg = window.GAME_CONFIG;
        const mBase = (cfg.WEALTH_TIERS[male.wealthTier] || cfg.WEALTH_TIERS[2]).baseFee;
        const fBase = (cfg.WEALTH_TIERS[female.wealthTier] || cfg.WEALTH_TIERS[2]).baseFee;
        const repTier = this.getReputationTier();
        const festMult = this.getCurrentFestival()?.feeMult || 1.0;
        const redPacketMult = (0.98 + Math.random() * 0.4) * repTier.feeBonus * festMult * (window.M3TownEffects?.fee(this,male,female) || 1);
        const fee = personal ? 0 : Math.round(((mBase + fBase) / 2) * redPacketMult);

        let rebate = 0;
        if(!personal)this.state.alliances.forEach((aid) => {
          const al = cfg.ALLIANCES.find(a => a.id === aid);
          if (al) rebate += al.rebate;
        });

        const totalEarned = fee + rebate;
        if(!personal){
          this.state.money += totalEarned;
          this.state.stats.totalIncome += totalEarned;
          this.state.stats.totalDeals += 1;
        }

        const photoBonus = !personal && this.state.alliances.includes('ally_photo') ? 6 : 0;
        const initSat = clamp(Math.round(62 + (d.affection - 65) * 0.7 + photoBonus), 55, 96);
        male.marriageCount = (typeof male.marriageCount === 'number' ? male.marriageCount : 0) + 1;
        female.marriageCount = (typeof female.marriageCount === 'number' ? female.marriageCount : 0) + 1;
        male.status = 'married';
        female.status = 'married';

        const marriageRecord = {
          id: 'mar_' + (this.uid++),
          male: JSON.parse(JSON.stringify(male)),
          female: JSON.parse(JSON.stringify(female)),
          forced: false,
          warmCount: 0,
          warmedSuccess: false,
          satisfaction: initSat,
          compatibility: clamp(d.compatibility || this.computeInitialCompatibility(male, female, null, false), 5, 100),
          startedLowCompat: (d.compatibility || 60) < 45,
          lastDelta: 0,
          traitHarmony: 14,
          feeCollected: fee,
          monthsMarried: 0,
          ...(d.a5Together?{a5Together:JSON.parse(JSON.stringify(d.a5Together))}:{}),
          marriedDate: this.getDateString(),
          children: [],
          unrevealedSecrets: [male, female]
            .filter(p => p && p.hiddenTrait && p.hiddenTrait !== 'none' && !p.unlockedHidden)
            .map(p => ({ memberId: p.id, name: p.name, traitId: p.hiddenTrait, erupted: false }))
        };

        this.ensureMarriagePatience(marriageRecord);
        window.HouseholdRelations.attachContinuations(marriageRecord);
        this.state.marriages.unshift(marriageRecord);
        window.PrivateCompanion?.closeOnMarriage(this,marriageRecord);
        window.FamilyLife.attachPremaritalChildren(this,marriageRecord);
        window.ChildCustody.attach(this,marriageRecord);
        if(personal){
          this.addEventLog('喜结良缘', `${male.name}与${female.name}自行登记结婚。`, 'general');
        }else{
          this.changeReputation({ reliable: 4, success: 5, conscience: 4, prestige: 2 }, `${male.name}与${female.name}修成正果领证结婚`);
          this.addEventLog('喜结良缘', `${male.name}与${female.name}正式领证结婚！收谢媒红包 ¥${fee}${rebate ? ' + 返佣 ¥' + rebate : ''}。`, 'general');
          this.addHandbook('喜结良缘', `${male.name}与${female.name}正式领证成婚！收谢媒红包 ¥${fee}${rebate ? ' + 联盟返佣 ¥' + rebate : ''}。`);
          this.checkCommissions('marriage', { male, female, isForced: false });
          this.recordWeeklyProgress('goal_match');
        }
        this.applyNewMarriageDistrict(marriageRecord);
        window.M3123Harmony?.start(this,marriageRecord);
        this.saveGame();
        if(autonomous)this.emit('toast',{type:'gold',text:`${male.name}与${female.name}自行登记结婚。`});
        else this.emit('marriage_created', { marriage: marriageRecord, totalEarned, isForced: false });
        return {
          ok: true,
          marriage: marriageRecord,
          totalEarned,
          msg: `恭喜！${male.name} 与 ${female.name} 已修成正果领证结婚（收谢媒费 ¥${totalEarned}），移入「结婚」列表！`
        };
      });
    }

    breakupDating(datingId, reason = '性格磨合不来，和平分手', isManual = false) {
      const idx = (this.state.dating || []).findIndex(x => x.id === datingId);
      if (idx === -1) return { ok: false, msg: '未找到该交往记录' };
      const d = this.state.dating[idx];
      this.state.dating.splice(idx, 1);
      this.state.stats.breakups = (this.state.stats.breakups || 0) + 1;

      const oldBondKey = this.getPairKey(d.male.id, d.female.id);
      this.state.pairBonds[oldBondKey] = {
        dates: 0,
        positiveDates: 0,
        bonusA: -8,
        forceVal: 0,
        usedItems: [],
        lastFeedback: `两人曾交往后因「${reason}」分手，短期内难以复合。`
      };

      const chA = JSON.parse(JSON.stringify(d.male));
      const chB = JSON.parse(JSON.stringify(d.female));
      this.recordExPartner(chA, chB, reason);
      this.recordExPartner(chB, chA, reason);

      [chA, chB].forEach((ch) => {
        ch.status = 'single';
        ch.knownMainTrait = true;
        ch.patience = clamp((ch.patience || 65) - 4, 35, 95);
        ch.willingness = clamp((ch.willingness || 65) - 3, 35, 95);
        ch.source = '分手重返会员库';
        window.PortraitEngine.resolveLook(ch);
        this.state.members.unshift(ch);
      });

      this.state.headline = `【街坊消息】正在交往的${chA.name}与${chB.name}因「${reason}」和平分手，双方已回到会员档案列表。`;
      this.addEventLog('分手', `${chA.name}与${chB.name}结束交往（${reason}），双方互记前任并回到会员列表。`, 'crisis');
      this.addHandbook(isManual ? '交往劝分' : '交往分手', `${chA.name}与${chB.name}因「${reason}」分手，各自记录了前任并回到单身会员库。`);
      if (!isManual) {
        this.emit('toast', { type: 'warn', text: `💔 ${chA.name} 与 ${chB.name} 交往分手（${reason}），双方已回到会员列表并记录前任` });
      }
      this.saveGame();
      this.emit('dating_breakup', { spouses: [chA, chB], dating: d, reason, isManual });
      return {
        ok: true,
        spouses: [chA, chB],
        msg: `${chA.name} 与 ${chB.name} 已分手并各自回到会员列表，双方个人资料已记录前任。`
      };
    }

    adviseDivorce(marriageId, {exposedRowId,custody,promotion,persist=true} = {}) {
      const idx = this.state.marriages.findIndex(m => m.id === marriageId);
      if (idx === -1) return { ok: false, msg: '未找到该已婚家庭记录' };
      const m = this.state.marriages[idx];
      const valid=window.ChildCustody.validate(this,m,custody);
      if(!valid.ok)return valid;
      const secret=window.HouseholdRelations.prepareSecretSplit(this,m,exposedRowId,promotion);
      if(promotion&&!secret?.promotion)return {ok:false,msg:'转正对象已变化，未办理离婚。'};
      return this.commitGameplay('divorce', 'adviseDivorce', () => {
        window.SpousePregnancy.detachOnDivorce(this,m);
        window.HouseholdRelations.endMarriage(this,m);
        window.ChildCustody.recordSplit(this,m,custody);
        this.state.marriages.splice(idx, 1);
        this.state.stats.divorces = (this.state.stats.divorces || 0) + 1;
        window.M3MonthlyReport?.noteDivorce(this.state,'协议离婚');

        let repMsg = '';
        if (m.satisfaction < 45) {
          this.changeReputation({ conscience: 2, reliable: 1 }, `体面劝离长期不和的${m.male.name}与${m.female.name}，及时止损`);
          repMsg = '双方本就过得煎熬，好聚好散反倒赢得街坊认可（良心+2、靠谱+1）';
        } else if (m.satisfaction >= 65) {
          const medSoft = this.hasStaff('mediator_li') ? 2 : 0;
          this.changeReputation({ conscience: -4 + medSoft, reliable: -3 + (medSoft ? 1 : 0) }, `劝离感情尚可的${m.male.name}与${m.female.name}引发街坊议论`);
          repMsg = '街坊议论原本日子过得还行却被劝离（良心-4、靠谱-3）';
        } else {
          this.changeReputation({ conscience: -1 }, `协助${m.male.name}与${m.female.name}协议离婚重新开始`);
          repMsg = '双方和平办妥手续（良心-1）';
        }

        const oldBondKey = this.getPairKey(m.male.id, m.female.id);
        this.state.pairBonds[oldBondKey] = {
          dates: 0,
          positiveDates: 0,
          bonusA: -10,
          forceVal: 0,
          usedItems: [],
          lastFeedback: '两人曾体面协议离婚，彼此心里留着几分谨慎。'
        };

        const yearsMarAdv = Math.floor((m.monthsMarried || 0) / 12);
        const returned = [];
        [[m.male, m.female], [m.female, m.male]].forEach(([person, otherSpouse]) => {
          const ch = JSON.parse(JSON.stringify(person));
          ch.status = 'single';
          ch.marital = '离异';
          ch.divorcedReturn = true;
          ch.marriageCount = Math.max(1, typeof person.marriageCount === 'number' ? person.marriageCount : 1);
          this.recordExPartner(ch, otherSpouse, '协议离婚', { relationType: 'spouse', yearsMarried: yearsMarAdv, divorced:true });
          ch.patience = clamp((person.patience || 60) + 5, 45, 92);
          ch.trust = clamp((person.trust || 55) + 4, 40, 90);
          ch.willingness = clamp((person.willingness || 60), 40, 88);
          ch.knownMainTrait = true;
          if(m.countyRelationship?.carePlan)ch.familyCarePlan=m.countyRelationship.carePlan;
          ch.source = '劝离重返会员库';
          window.PortraitEngine.resolveLook(ch);
          this.state.members.unshift(ch);
          returned.push(ch);
        });

        if(secret){
          const dating=window.HouseholdRelations.finishSecretSplit(this,secret,returned);
          const msg=dating?(secret.promotion?`${m.male.name}与${m.female.name}离异；${dating.male.name}和${dating.female.name}正式交往。`:
            `${m.male.name}与${m.female.name}离异；最早的一位仍同意交往的第三方与发起者成为正式交往对象。`):
            `${m.male.name}与${m.female.name}离异，没有符合转为交往条件的第三方。`;
          this.state.headline='【街坊消息】'+msg;
          this.addEventLog(secret.promotion?'离婚后确立交往':'私下关系曝光',msg,'crisis');
          this.addHandbook(secret.promotion?'转入正式交往':'关系曝光后离婚',msg);
          if(persist){
            this.saveGame();
            this.emit('marriage_divorced',{spouses:returned,marriage:m});
          }
          return {ok:true,msg,spouses:returned,dating,privateSplit:true};
        }

        this.state.headline = `【街坊消息】${m.male.name}与${m.female.name}和平协议离婚，双方已重新在红线事务所登记寻觅新缘分。`;
        this.addHandbook('体面劝离', `${m.male.name}（${this.formatMarriageCount(returned[0])}）与${m.female.name}（${this.formatMarriageCount(returned[1])}）协议离婚，双双回到会员库重新出发。${repMsg}`);
        if(persist){
          this.saveGame();
          this.emit('marriage_divorced', { spouses: returned, marriage: m });
        }
        return {
          ok: true,
          msg: `${m.male.name} 与 ${m.female.name} 已协议离婚并重新回到会员库！${repMsg}`,
          spouses: returned
        };
      }, !persist);
    }

    // ====================== 婚后生子（支持多胎） ======================
    getChildAgeMonths(child) {
      if (!child) return 0;
      const y = this.state.year || 1;
      const mo = this.state.month || 1;
      const extra=child.sandboxAge;
      const current=y*12+mo;
      const actual=Number.isFinite(child.birthYear)?(y-child.birthYear)*12+(mo-(child.birthMonth||mo)):Math.max(0,Number(child.age)||0)*12;
      const adjusted=extra&&Number.isFinite(extra.month)&&Number.isInteger(extra.years)&&extra.years>=0&&extra.years<=18?
        extra.years*12+Math.max(0,current-extra.month):actual;
      return Math.max(child.familyLifeDecision==='leave'?216:0,adjusted);
    }

    formatChildAge(months) {
      const m = Number.isFinite(Number(months)) ? Math.floor(Number(months)) : 0;
      if (m <= 0) return '新生儿';
      if (m < 12) return `${m}个月`;
      return `${Math.floor(m / 12)}岁`;
    }

    getCoupleChildrenText(m) {
      const list = (m && Array.isArray(m.children)) ? m.children.filter(Boolean) : [];
      if (list.length === 0) return '暂无子女';
      const hasBoy = list.some(c => c.gender === 'm');
      const hasGirl = list.some(c => c.gender === 'f');
      const milestoneTag = (c) => {
        const mo = this.getChildAgeMonths(c);
        if (mo === 1 || mo === 2) return '·满月喜期';
        if (mo >= 11 && mo <= 13) return '·周岁抓周';
        return '';
      };
      if (list.length === 1) {
        const c = list[0];
        return `1 孩（${c.nickname} · ${c.gender === 'm' ? '男宝' : '女宝'} · ${this.formatChildAge(this.getChildAgeMonths(c))}${milestoneTag(c)}）`;
      }
      if (list.length === 2 && hasBoy && hasGirl) {
        return `儿女双全（${list.map(c => `${c.nickname}${milestoneTag(c)}`).join('、')}）`;
      }
      return `${list.length} 孩之家（${list.map(c => `${c.nickname}${milestoneTag(c)}`).join('、')}）`;
    }

    tryCoupleBirth(m) {
      if (!m || !m.male || !m.female) return null;
      if (m.male.gender === m.female.gender) return null;
      const wife = m.female.gender === 'F' ? m.female : m.male;
      const husband = wife === m.female ? m.male : m.female;
      if(!window.FamilyLife.canStartPregnancy(wife)||!window.FamilyLife.canFatherBirth(husband))return null;

      m.children = Array.isArray(m.children) ? m.children : [];
      // With sandbox autonomy looking after births, a home stops at two children.
      const auto=this.isSandbox()&&window.R4Scheduler?.getConfig(this),limit=auto&&auto.enabled&&auto.categories.children?2:4;
      if (m.children.length >= limit) return null;

      // A pregnancy registered before marriage follows its own due date.
      if(window.FamilyLife.pregnancyOccupied(this,wife.id,wife)||wife.isUnmarriedPregnant||window.FamilyLife.reservedChildren(this,m)>=limit)return null;

      // 多胎冷却：距上一胎至少 13 个月
      if (m.children.some(child=>this.getChildAgeMonths(child)<13))return null;
      if ((m.monthsMarried || 0) < 9) return null;
      let p = wife.age <= 35 ? 0.14 : (wife.age <= 40 ? 0.07 : 0.03);
      if ((m.satisfaction || 60) >= 70) p += 0.05;
      else if ((m.satisfaction || 60) < 45) p *= 0.25;
      p *= Math.max(0.25, 1 - 0.18 * m.children.length);
      const shouldBirth = Math.random() < p;

      if (!shouldBirth) return null;

      const nickPool = ['汤圆', '安安', '乐乐', '团团', '糯米', '康康', '果果', '星辰', '晴晴', '沐沐', '豆包', '暖暖'];
      const used = new Set(m.children.map(c => c.nickname));
      const avail = nickPool.filter(n => !used.has(n));
      const nickname = pick(avail.length ? avail : nickPool);
      const child = {
        id: 'kid_' + (this.uid++),
        gender: Math.random() < 0.5 ? 'm' : 'f',
        nickname,
        birthYear: this.state.year,
        birthMonth: this.state.month,
        birthDay: this.state.dayOfMonth || 1,
        age: 0,
        lastAgedYear: this.state.year,
        fromPreMarriage: false,
        householdParentIds:[wife.id,husband.id],
        householdParentLabels:[wife.name,husband.name],
        gifted: false
      };
      window.FamilyGrowth.syncHousehold(m);
      m.children.push(child);
      window.FamilyGrowth.syncHousehold(m);

      this.state.stats.births = (this.state.stats.births || 0) + 1;
      const nth = m.children.length;
      const nthLabel = nth === 1 ? '头胎' : (nth === 2 ? '二胎' : (nth === 3 ? '三胎' : '四胎'));
      const gLabel = child.gender === 'm' ? '大胖小子' : '贴心小棉袄';
      this.changeReputation({ conscience: 1, reliable: 1 }, `${m.male.name}与${m.female.name}喜得${nthLabel}「${nickname}」`);
      this.state.headline = `【添丁之喜】${m.male.name}与${m.female.name}喜迎${nthLabel}${gLabel}，乳名「${nickname}」，街坊纷纷道喜！`;
      this.addHandbook('添丁之喜', `${m.male.name}与${m.female.name}迎来第 ${nth} 个宝宝「${nickname}」（${child.gender === 'm' ? '男宝' : '女宝'}），全家喜气洋洋！`);
      this.addEventLog('添丁之喜', `${m.male.name} 与 ${m.female.name} 喜得${nthLabel}「${nickname}」（${child.gender === 'm' ? '男宝' : '女宝'}）`, 'birth');
      this.emit('toast', { type: 'gold', text: `添丁之喜！${m.male.name} & ${m.female.name} 喜得${nthLabel}「${nickname}」（${child.gender === 'm' ? '男宝' : '女宝'}）！` });
      this.emit('birth_celebration', { marriage: m, child, nthLabel });

      const hasBoy = m.children.some(c => c.gender === 'm');
      const hasGirl = m.children.some(c => c.gender === 'f');
      if (m.children.length >= 2 && hasBoy && hasGirl) {
        this.unlockAchievement('both_boy_girl', '儿女双全', '见证一对促成的夫妻喜获一儿一女凑成「好」字');
      }
      if (m.children.length >= 3) {
        this.unlockAchievement('big_family', '人丁兴旺', '见证一对促成的夫妻育有 3 个及以上宝宝，满堂欢声笑语');
      }
      return child;
    }

    sendBabyGift(marriageId) {
      const m = this.state.marriages.find(x => x.id === marriageId);
      if (!m || !Array.isArray(m.children) || m.children.length === 0) {
        return { ok: false, msg: '该家庭暂无可祝贺的新生宝宝' };
      }
      const ungifted = m.children.find(c => !c.gifted);
      if (!ungifted) return { ok: false, msg: '已为该家庭所有宝宝送过满月贺礼啦' };
      const cost = 60;
      if (this.state.money < cost) return { ok: false, msg: `资金不足 ¥${cost}` };
      this.state.money -= cost;
      this.state.stats.totalExpense += cost;
      ungifted.gifted = true;
      m.satisfaction = clamp((m.satisfaction || 60) + 6, 0, 100);
      this.changeReputation({ conscience: 2, reliable: 1 }, `给${m.male.name}家宝宝「${ungifted.nickname}」送满月贺礼`);
      this.addHandbook('满月贺喜', `提着红鸡蛋与小银锁给 ${m.male.name} & ${m.female.name} 的宝宝「${ungifted.nickname}」送去满月贺礼（-¥60），夫妻俩感动不已！`);
      this.saveGame();
      return { ok: true, msg: `已为宝宝「${ungifted.nickname}」送上满月贺礼（-¥60，满意度+6、良心+2）！` };
    }

    getUnreformedOldTradeSpouse(m) {
      if (!m || !m.male || !m.female) return null;
      if ((m.male.age || 0) < 18 || (m.female.age || 0) < 18) return null;
      const spouses = [m.female, m.male];
      return spouses.find(sp =>
        sp && (sp.age || 0) >= 18 && !sp.careerResetDone && (sp.job === '失足妇女' || sp.rareOccName === '失足妇女')
      ) || null;
    }

    rollHomeVisitEvent(m, force = false) {
      if (!m) return null;
      if (!force && Math.random() >= 0.52) return null;
      const risk = this.getMarriageRiskProfile(m);
      const hasPendingSecret = this.getPendingMarriageSecrets(m).length > 0;
      const hasKids = Array.isArray(m.children) && m.children.length > 0;
      const sat = m.satisfaction || 60;
      const allEvs = window.GAME_CONFIG.MARRIAGE_EVENTS || [];
      const affairEvs = allEvs.filter(e => e.isAffairCrisis && !e.requireUnreformedOldTrade);
      const isSenior = Math.max(m.male?.age || 0, m.female?.age || 0) >= 45;
      const generalEvs = allEvs.filter(e => !e.requireChildren && !e.isAffairCrisis && !e.requireUnreformedOldTrade && (!e.requireSenior || isSenior));
      const coupleName = `${m.male?.name || '男方'} & ${m.female?.name || '女方'}`;

      const unreformedSpouse = this.getUnreformedOldTradeSpouse(m);
      const relapseEv = allEvs.find(e => e.requireUnreformedOldTrade);
      if (unreformedSpouse && relapseEv && (force || Math.random() < 0.62)) {
        this.addEventLog('上门偶遇', `上门回访 ${coupleName} 时得知 ${unreformedSpouse.name} 尚未转正、旧圈子往来引发家庭风波`, 'affair');
        return {
          kind: 'marriage_event',
          artMood: relapseEv.artMood || 'affair_crisis',
          title: `上门偶遇风波 · ${relapseEv.title}`,
          desc: `进门寒暄几句便察觉夫妻俩气压很低：${this.getEventText(relapseEv)}`,
          event: relapseEv
        };
      }

      if ((risk.compatibility < 45 || hasPendingSecret) && affairEvs.length > 0 && (force || Math.random() < 0.72)) {
        const realAffairs = affairEvs.filter(e => !e.isTwist);
        const ev = pick(realAffairs.length ? realAffairs : affairEvs);
        this.addEventLog('上门偶遇', `上门回访 ${coupleName} 时意外撞见「${ev.title}」，需及时居中调解`, 'affair');
        return {
          kind: 'marriage_event',
          artMood: ev.artMood || 'affair_crisis',
          title: `上门偶遇风波 · ${ev.title}`,
          desc: `刚进门就察觉屋里气氛不对：${this.getEventText(ev)}`,
          event: ev
        };
      }

      if (hasKids && (force || Math.random() < 0.45)) {
        const kidScenarios = [
          { title: '上门偶遇 · 宝宝递大白兔奶糖', desc: '小家伙摇摇晃晃扑过来往你手里塞了两颗奶糖，小两口在一旁笑得眼睛都眯成缝。', compDelta: 2, satDelta: 4, cash: 0 },
          { title: '上门偶遇 · 客厅抓周小趣事', desc: '正好赶上家里给宝宝逗乐抓周，小家伙一把抓起红线香囊不撒手，满屋子都是欢笑声！', compDelta: 3, satDelta: 5, cash: 30 },
          { title: '上门偶遇 · 联手哄娃显默契', desc: '宝宝正哭闹着要抱，你顺手搭把手递温水，小两口配合得行云流水，直说多亏红娘当年牵好线。', compDelta: 2, satDelta: 4, cash: 0 }
        ];
        const sc = pick(kidScenarios);
        m.compatibility = clamp((m.compatibility || 60) + sc.compDelta, 5, 100);
        m.satisfaction = clamp((m.satisfaction || 60) + sc.satDelta, 0, 100);
        if (sc.cash > 0) {
          this.state.money += sc.cash;
          this.state.stats.totalIncome += sc.cash;
        }
        this.addEventLog('上门趣事', `上门回访 ${coupleName} 遇上「${sc.title}」，契合度 +${sc.compDelta}、满意度 +${sc.satDelta}`, 'birth');
        return {
          kind: 'instant',
          artMood: 'baby_milestone',
          title: sc.title,
          desc: sc.desc,
          effectText: `契合度 +${sc.compDelta} · 满意度 +${sc.satDelta}${sc.cash ? ' · 喜糖红包 +¥' + sc.cash : ''}`
        };
      }

      if (sat >= 70 && (force || Math.random() < 0.60)) {
        const bonusCash = 40 + Math.floor(Math.random() * 41);
        const warmScenarios = [
          { title: '上门惊喜 · 热情留饭塞回礼', desc: `小两口非要留你吃刚出锅的红烧肉，临走还硬往你袋里塞了土特产和谢媒小红包（+¥${bonusCash}）！`, cash: bonusCash, compDelta: 2, rep: { reliable: 2, prestige: 1 } },
          { title: '上门惊喜 · 挂在客厅的手写锦旗', desc: `刚进门就看见墙上挂着「良缘天成·谢临江红娘」小锦旗，邻里串门都在夸你靠谱，还回赠了鲜果礼金 +¥${bonusCash}！`, cash: bonusCash, compDelta: 2, rep: { prestige: 3, conscience: 1 } }
        ];
        const sc = pick(warmScenarios);
        this.state.money += sc.cash;
        this.state.stats.totalIncome += sc.cash;
        m.compatibility = clamp((m.compatibility || 60) + sc.compDelta, 5, 100);
        this.changeReputation(sc.rep, `上门回访 ${coupleName} 获赠暖心回礼`);
        this.addEventLog('上门回礼', `上门回访 ${coupleName} 收获「${sc.title}」（+¥${sc.cash}，契合度 +${sc.compDelta}）`, 'general');
        return {
          kind: 'instant',
          artMood: 'warm_anniversary',
          title: sc.title,
          desc: sc.desc,
          effectText: `回礼 +¥${sc.cash} · 契合度 +${sc.compDelta} · 口碑提升`
        };
      }

      const occMarEvs = this.getOccupationEventsForPeople([m.male, m.female])
        .map(o => o.marriageEvent).filter(Boolean);
      if (occMarEvs.length > 0 && (force || Math.random() < 0.45)) {
        const ev = pick(occMarEvs);
        this.addEventLog('职业偶遇', `上门回访 ${coupleName} 遇上职业专属日常「${ev.title}」`, 'general');
        return {
          kind: 'marriage_event',
          artMood: ev.artMood || 'warm_anniversary',
          title: `上门偶遇 · ${ev.title}`,
          desc: this.getEventText(ev),
          event: ev
        };
      }

      if (generalEvs.length > 0) {
        const ev = pick(generalEvs);
        this.addEventLog('上门偶遇', `上门回访 ${coupleName} 时正好碰上「${ev.title}」`, 'general');
        return {
          kind: 'marriage_event',
          artMood: ev.artMood || 'warm_anniversary',
          title: `上门偶遇 · ${ev.title}`,
          desc: this.getEventText(ev),
          event: ev
        };
      }
      return null;
    }

    revisitCouple(marriageId, mode = 'phone', opts = {}) {
      const m = this.state.marriages.find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该夫妻档案' };
      if(this.isMarriageArchived(m))return {ok:false,msg:'该家庭已归档，无需继续回访。'};
      const ymKey = `${this.state.year}-${this.state.month}`;
      if (m.lastRevisit === ymKey) {
        return { ok: false, msg: '本月已回访过这对夫妻啦，下个月再来关心他们吧' };
      }
      const isVisit = mode === 'visit';
      const cost = isVisit ? 30 : 0;
      if (cost > 0 && this.state.money < cost) {
        return { ok: false, msg: `资金不足 ¥${cost}，买不起回访果篮` };
      }
      if (cost > 0) {
        this.state.money -= cost;
        this.state.stats.totalExpense += cost;
      }
      m.lastRevisit = ymKey;
      if (isVisit) {
        m.satisfaction = clamp(m.satisfaction + 4, 0, 100);
        if (m.forced) m.warmCount += 1;
      }
      const report = this.computeMarriageDimensions(m);
      m.revisitHistory = m.revisitHistory || [];
      m.revisitHistory.push({
        date: this.getDateString(),
        mode: isVisit ? '上门回访' : '电话回访',
        overall: report.overall,
        weakestKey: report.weakestKey,
        dims: report.dims
      });
      if (m.revisitHistory.length > 12) m.revisitHistory.shift();

      this.state.stats.revisitCount = (this.state.stats.revisitCount || 0) + 1;
      if (this.state.stats.revisitCount >= 3) {
        this.unlockAchievement('gold_revisit', '金牌回访顾问', '累计完成 3 次婚后多维回访，真正把售后做到街坊心坎里');
      }
      const visitEvent = isVisit ? this.rollHomeVisitEvent(m, Boolean(opts.forceVisitEvent)) : null;
      this.recordWeeklyProgress('goal_events', 1);
      this.saveGame();
      return {
        ok: true,
        marriage: m,
        mode: isVisit ? 'visit' : 'phone',
        report,
        visitEvent,
        msg: isVisit
          ? `拎着鲜果篮上门回访了${m.male.name}与${m.female.name}（-¥30，满意度+4）${visitEvent ? '，还触发了上门随机事件！' : '，听到了不少掏心话！'}`
          : `电话回访了${m.male.name}与${m.female.name}，记录下最新的婚后四维满意度！`
      };
    }

    applyRevisitAdvice(marriageId, dimKey) {
      const m = this.state.marriages.find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该夫妻档案' };
      const before = this.computeMarriageDimensions(m);
      const isWeakest = before.weakestKey === dimKey;
      m.revisitBoosts = m.revisitBoosts || {};
      const addVal = (isWeakest ? 14 : 9) + (this.hasStaff('mediator_li') ? 4 : 0);
      m.revisitBoosts[dimKey] = clamp((m.revisitBoosts[dimKey] || 0) + addVal, 0, 40);
      const satGain = isWeakest ? 9 : 5;
      const compGain = isWeakest ? 4 : 2;
      m.satisfaction = clamp(m.satisfaction + satGain, 0, 100);
      m.compatibility = clamp((typeof m.compatibility === 'number' ? m.compatibility : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced))) + compGain, 5, 100);
      if (m.forced) {
        m.warmCount += 1;
        this.checkWarmUpInstant(m);
      }
      const adviceNames = {
        finances: '共同记账理财与月度零花分配',
        dining: '周末备菜与轮流下厨计划',
        intimacy: '错峰留出二人独处时光与健康作息提醒',
        rhythm: '协调作息与每周固定散步聊天夜'
      };
      this.changeReputation({ reliable: 2, conscience: 2 }, `回访调解「${before.labels[dimKey]}」见效`);
      this.saveGame();
      const after = this.computeMarriageDimensions(m);
      return {
        ok: true,
        after,
        isWeakest,
        msg: `给出了「${adviceNames[dimKey] || '贴心建议'}」，${before.labels[dimKey]} +${addVal}，满意度 +${satGain}，契合度 +${compGain}${isWeakest ? '（精准直击短板！）' : ''}！`
      };
    }

    hostCoupleHarmonySalon(marriageId) {
      const m = this.state.marriages.find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该夫妻档案' };
      const cost = 80;
      if (this.state.money < cost) {
        return { ok: false, msg: `资金不足 ¥${cost}，暂无法举办夫妻默契沙龙` };
      }
      const ymKey = `${this.state.year}-${this.state.month}`;
      if (m.lastSalon === ymKey) {
        return { ok: false, msg: '本月已为这对伴侣办过默契沙龙啦，下月再来巩固感情吧' };
      }
      const beforeComp = typeof m.compatibility === 'number'
        ? m.compatibility
        : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
      if (beforeComp < 45) m.startedLowCompat = true;

      this.state.money -= cost;
      this.state.stats.totalExpense += cost;
      m.lastSalon = ymKey;
      const compGain = this.hasStaff('mediator_li') ? 6 : 4;
      const satGain = 6;
      m.compatibility = clamp(beforeComp + compGain, 5, 100);
      m.satisfaction = clamp((m.satisfaction || 60) + satGain, 0, 100);
      if (m.forced) {
        m.warmCount = (m.warmCount || 0) + 1;
        this.checkWarmUpInstant(m);
      }
      this.changeReputation({ conscience: 2, reliable: 2 }, `举办夫妻默契沙龙，提升${m.male.name}与${m.female.name}长期契合度`);
      this.addEventLog('默契沙龙', `为 ${m.male.name} & ${m.female.name} 安排夫妻默契沙龙，契合度 ${beforeComp} → ${m.compatibility}（+${compGain}）`, 'general');
      if ((m.startedLowCompat && m.compatibility >= 75) || (this.state.stats.affairsResolved || 0) >= 3) {
        this.unlockAchievement('golden_escort', '金婚护航师', '通过默契沙龙与回访，将低契合婚姻提升至 75 分以上或累计化解 3 次婚后危机');
      }
      this.saveGame();
      return {
        ok: true,
        marriage: m,
        compatibility: m.compatibility,
        compGain,
        satGain,
        msg: `「夫妻默契沙龙」圆满完成（-¥${cost}）！契合度 +${compGain}（当前 ${m.compatibility}/100），满意度 +${satGain}！`
      };
    }

    maintainAllMarriagesSatisfaction(cost = 2000, delta = 9) {
      const list = Array.isArray(this.state.marriages) ? this.state.marriages : [];
      if (list.length === 0) {
        return { ok: false, count: 0, msg: '当前暂无在访已婚家庭，无需维护满意度' };
      }
      if (this.state.money < cost) {
        return { ok: false, count: 0, msg: `资金不足，一键维护全体满意度需 ¥${cost.toLocaleString()}` };
      }
      this.state.money -= cost;
      this.state.stats.totalExpense += cost;
      list.forEach((m) => {
        m.satisfaction = clamp((m.satisfaction || 0) + delta, 0, 100);
        if (m.forced) {
          m.warmCount = (m.warmCount || 0) + 1;
          this.checkWarmUpInstant(m);
        }
      });
      this.changeReputation({ reliable: 2, conscience: 2 }, `集体维护 ${list.length} 对新人婚后满意度`);
      this.addEventLog('集体维护', `花费 ¥${cost.toLocaleString()} 举办全体新人答谢关怀，${list.length} 对在访新人满意度全部 +${delta}`, 'general');
      this.addHandbook('集体关怀', `花费 ¥${cost.toLocaleString()} 为 ${list.length} 对在访新人统一寄送节日礼盒与贴心问候，满意度集体 +${delta}！`);
      this.saveGame();
      return {
        ok: true,
        count: list.length,
        cost,
        delta,
        msg: `已花费 ¥${cost.toLocaleString()} 为 ${list.length} 对新人集体维护满意度 +${delta}！`
      };
    }

    batchArchiveMarriages(marriageIds) {
      const {ready:targets,skippedPregnancies}=this.marriageArchivePlan(marriageIds);
      const skippedCount=skippedPregnancies.length;
      const skippedIds=skippedPregnancies.map(m=>m.id);
      if (targets.length === 0) {
        return {ok:false,count:0,skippedCount,skippedIds,msg:skippedCount?
          `已跳过 ${skippedCount} 户有孕期的家庭，未归档任何家庭。`:'未选中有效的在访已婚家庭'};
      }
      this.state.archivedStats = Object.assign({
        count: 0, totalSatisfactionSum: 0, warmedCount: 0, sameSexCount: 0, totalChildren: 0
      }, this.state.archivedStats || {});

      const archivedIds = [];
      const names = [];
      targets.forEach((m) => {
        this.state.archivedStats.count += 1;
        this.state.archivedStats.totalSatisfactionSum += (m.satisfaction || 0);
        if (m.warmedSuccess) this.state.archivedStats.warmedCount += 1;
        if (m.male && m.female && m.male.gender === m.female.gender) this.state.archivedStats.sameSexCount += 1;
        this.state.archivedStats.totalChildren = (this.state.archivedStats.totalChildren || 0) + (Array.isArray(m.children) ? m.children.length : 0);
        window.FamilyGrowth.syncHousehold(m);
        m.archived = true;
        m.archivedSatisfaction = m.satisfaction || 0;
        archivedIds.push(m.id);
        names.push(`${m.male.name}&${m.female.name}`);
      });

      const removeSet = new Set(archivedIds);
      this.state.marriages = this.state.marriages.filter(m => !removeSet.has(m.id));

      const previewNames = names.slice(0, 3).join('、') + (names.length > 3 ? ` 等 ${names.length} 户` : '');
      this.addHandbook('批量归档', `已批量封存归档 ${targets.length} 户家庭（${previewNames}），累计统计已同步更新。`);
      this.addEventLog('批量归档', `批量封存归档 ${targets.length} 户已婚家庭（${previewNames}）`, 'general');
      this.saveGame();
      this.emit('marriage_archived', { archivedStats: this.state.archivedStats, count: targets.length, archivedIds });
      return {
        ok: true,
        count: targets.length,
        archivedIds,
        skippedCount,skippedIds,
        archivedStats: this.state.archivedStats,
        msg: `已归档 ${targets.length} 户家庭。${skippedCount?`已跳过 ${skippedCount} 户有孕期的家庭，仍保留在回访墙。`:''}`
      };
    }

    batchRevisitMarriages(marriageIds, mode = 'visit') {
      const idSet = new Set(Array.isArray(marriageIds) ? marriageIds : []);
      const selected = (this.state.marriages || []).filter(m => m && idSet.has(m.id) && !this.isMarriageArchived(m));
      if (selected.length === 0) {
        return { ok: false, count: 0, msg: '未选中有效的在访已婚家庭' };
      }
      const ymKey = `${this.state.year}-${this.state.month}`;
      const eligible = selected.filter(m => m.lastRevisit !== ymKey);
      const skippedCount = selected.length - eligible.length;
      if (eligible.length === 0) {
        return { ok: false, count: 0, skippedCount, msg: '所选家庭本月均已回访过啦，下个月再来吧' };
      }
      const isVisit = mode === 'visit';
      const unitCost = isVisit ? 30 : 0;
      const totalCost = unitCost * eligible.length;
      if (totalCost > 0 && this.state.money < totalCost) {
        return {
          ok: false,
          count: 0,
          skippedCount,
          needed: totalCost,
          msg: `资金不足，批量上门回访 ${eligible.length} 户需 ¥${totalCost.toLocaleString()}`
        };
      }
      if (totalCost > 0) {
        this.state.money -= totalCost;
        this.state.stats.totalExpense += totalCost;
      }
      eligible.forEach((m) => {
        m.lastRevisit = ymKey;
        if (isVisit) {
          m.satisfaction = clamp((m.satisfaction || 0) + 4, 0, 100);
          if (m.forced) {
            m.warmCount = (m.warmCount || 0) + 1;
            this.checkWarmUpInstant(m);
          }
        }
        const report = this.computeMarriageDimensions(m);
        m.revisitHistory = m.revisitHistory || [];
        m.revisitHistory.push({
          date: this.getDateString(),
          mode: isVisit ? '批量上门回访' : '批量电话回访',
          overall: report.overall,
          weakestKey: report.weakestKey,
          dims: report.dims
        });
        if (m.revisitHistory.length > 12) m.revisitHistory.shift();
      });
      this.state.stats.revisitCount = (this.state.stats.revisitCount || 0) + eligible.length;
      if (this.state.stats.revisitCount >= 3) {
        this.unlockAchievement('gold_revisit', '金牌回访顾问', '累计完成 3 次婚后多维回访，真正把售后做到街坊心坎里');
      }
      const skipNote = skippedCount > 0 ? `（跳过本月已回访的 ${skippedCount} 户）` : '';
      this.addEventLog(
        isVisit ? '批量上门回访' : '批量电话回访',
        isVisit
          ? `花费 ¥${totalCost.toLocaleString()} 批量上门回访 ${eligible.length} 户新人（满意度各+4）${skipNote}`
          : `批量电话回访 ${eligible.length} 户新人，记录最新婚后动态${skipNote}`,
        'general'
      );
      this.recordWeeklyProgress('goal_events',eligible.length);
      this.saveGame();
      return {
        ok: true,
        count: eligible.length,
        skippedCount,
        cost: totalCost,
        mode: isVisit ? 'visit' : 'phone',
        msg: isVisit
          ? `已花费 ¥${totalCost.toLocaleString()} 批量上门回访 ${eligible.length} 户（满意度各 +4）${skipNote}`
          : `已完成 ${eligible.length} 户批量电话回访${skipNote}`
      };
    }

    batchHostHarmonySalon(marriageIds) {
      const idSet = new Set(Array.isArray(marriageIds) ? marriageIds : []);
      const selected = (this.state.marriages || []).filter(m => idSet.has(m.id));
      if (selected.length === 0) {
        return { ok: false, count: 0, msg: '未选中有效的在访已婚家庭' };
      }
      const ymKey = `${this.state.year}-${this.state.month}`;
      const eligible = selected.filter(m => m.lastSalon !== ymKey);
      const skippedCount = selected.length - eligible.length;
      if (eligible.length === 0) {
        return { ok: false, count: 0, skippedCount, msg: '所选家庭本月均已参加过默契沙龙啦' };
      }
      const unitCost = 80;
      const totalCost = unitCost * eligible.length;
      if (this.state.money < totalCost) {
        return {
          ok: false,
          count: 0,
          skippedCount,
          needed: totalCost,
          msg: `资金不足，批量举办 ${eligible.length} 户默契沙龙需 ¥${totalCost.toLocaleString()}`
        };
      }
      this.state.money -= totalCost;
      this.state.stats.totalExpense += totalCost;
      const compGain = this.hasStaff('mediator_li') ? 6 : 4;
      const satGain = 6;
      let hitGolden = false;
      eligible.forEach((m) => {
        const beforeComp = typeof m.compatibility === 'number'
          ? m.compatibility
          : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
        if (beforeComp < 45) m.startedLowCompat = true;
        m.lastSalon = ymKey;
        m.compatibility = clamp(beforeComp + compGain, 5, 100);
        m.satisfaction = clamp((m.satisfaction || 60) + satGain, 0, 100);
        if (m.forced) {
          m.warmCount = (m.warmCount || 0) + 1;
          this.checkWarmUpInstant(m);
        }
        if (m.startedLowCompat && m.compatibility >= 75) hitGolden = true;
      });
      const repBonus = Math.min(6, eligible.length * 2);
      this.changeReputation({ conscience: repBonus, reliable: repBonus }, `批量举办 ${eligible.length} 户夫妻默契沙龙`);
      const skipNote = skippedCount > 0 ? `（跳过本月已参加的 ${skippedCount} 户）` : '';
      this.addEventLog('批量默契沙龙', `花费 ¥${totalCost.toLocaleString()} 为 ${eligible.length} 户新人举办夫妻默契沙龙，契合度各 +${compGain}、满意度各 +${satGain}${skipNote}`, 'general');
      if (hitGolden || (this.state.stats.affairsResolved || 0) >= 3) {
        this.unlockAchievement('golden_escort', '金婚护航师', '通过默契沙龙与回访，将低契合婚姻提升至 75 分以上或累计化解 3 次婚后危机');
      }
      this.saveGame();
      return {
        ok: true,
        count: eligible.length,
        skippedCount,
        cost: totalCost,
        compGain,
        satGain,
        msg: `已花费 ¥${totalCost.toLocaleString()} 为 ${eligible.length} 户举办默契沙龙（契合度 +${compGain}、满意度 +${satGain}）${skipNote}`
      };
    }

    batchAnniversaryMarriages(marriageIds) {
      const idSet = new Set(Array.isArray(marriageIds) ? marriageIds : []);
      const selected = (this.state.marriages || []).filter(m => m && idSet.has(m.id) && !this.isMarriageArchived(m));
      if (selected.length === 0) {
        return { ok: false, count: 0, skippedCount: 0, msg: '未选中有效的在访已婚家庭' };
      }
      const totalCost = selected.reduce((sum, m) => sum + (m.forced ? 380 : 200), 0);
      if (this.state.money < totalCost) {
        return { ok: false, count: 0, skippedCount: 0, needed: totalCost, msg: `资金不足，批量纪念日小聚 ${selected.length} 户需 ¥${totalCost.toLocaleString()}` };
      }
      this.state.money -= totalCost;
      this.state.stats.totalExpense += totalCost;
      selected.forEach((m) => {
        m.satisfaction = clamp((m.satisfaction || 0) + 9, 0, 100);
        const curComp = typeof m.compatibility === 'number'
          ? m.compatibility
          : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
        m.compatibility = clamp(curComp + 2, 5, 100);
        this.ensureMarriagePatience(m);
        m.spousePatience.male = clamp(m.spousePatience.male + 5, 0, 100);
        m.spousePatience.female = clamp(m.spousePatience.female + 5, 0, 100);
        if (m.forced) {
          m.warmCount = (m.warmCount || 0) + 1;
          this.checkWarmUpInstant(m);
        }
        this.recordMarriageDateGoal(m);
      });
      if (selected.length >= 2) this.unlockAchievement('batch_master', '红线大管家', '熟练运用婚后批量关怀一次高效照料多户家庭');
      this.addEventLog('批量纪念日', `花费 ¥${totalCost.toLocaleString()} 为 ${selected.length} 户新人安排纪念日小聚（满意+9、契合+2、双方忍耐+5）`, 'general');
      this.saveGame();
      return {
        ok: true,
        count: selected.length,
        skippedCount: 0,
        cost: totalCost,
        msg: `已花费 ¥${totalCost.toLocaleString()} 为 ${selected.length} 对新人安排纪念日小聚（满意度+9、契合度+2、忍耐+5）！`
      };
    }

    batchHeartTalkMarriages(marriageIds) {
      const idSet = new Set(Array.isArray(marriageIds) ? marriageIds : []);
      const selected = (this.state.marriages || []).filter(m => idSet.has(m.id));
      if (selected.length === 0) {
        return { ok: false, count: 0, skippedCount: 0, msg: '未选中有效的在访已婚家庭' };
      }
      if ((this.state.skills && this.state.skills.insight || 0) < 26) {
        return { ok: false, count: 0, skippedCount: 0, msg: '红娘眼力需 ≥26 才能主持批量真心话调解' };
      }
      const ymKey = `${this.state.year}-${this.state.month}`;
      const eligible = selected.filter(m => !this.isMarriageArchived(m));
      const skippedCount = selected.length - eligible.length;
      if (eligible.length === 0) {
        return { ok: false, count: 0, skippedCount, msg: '所选家庭已归档，无法再调解' };
      }
      const talkBoost = 11 + (this.hasStaff('mediator_li') ? 4 : 0);
      eligible.forEach((m) => {
        m.talkedThisMonth = ymKey;
        m.satisfaction = clamp((m.satisfaction || 0) + talkBoost, 0, 100);
        const curComp = typeof m.compatibility === 'number'
          ? m.compatibility
          : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
        m.compatibility = clamp(curComp + 3, 5, 100);
        this.ensureMarriagePatience(m);
        m.spousePatience.male = clamp(m.spousePatience.male + 8, 0, 100);
        m.spousePatience.female = clamp(m.spousePatience.female + 8, 0, 100);
        if (m.forced) {
          m.warmCount = (m.warmCount || 0) + 1;
          this.checkWarmUpInstant(m);
        }
      });
      const skipNote = skippedCount > 0 ? `，跳过 ${skippedCount} 对` : '';
      this.addEventLog('批量真心话', `主持 ${eligible.length} 户真心话调解（满意+${talkBoost}、契合+3、双方忍耐+8${skipNote}）`, 'general');
      this.saveGame();
      return {
        ok: true,
        count: eligible.length,
        skippedCount,
        cost: 0,
        msg: `已完成 ${eligible.length} 对批量真心话调解（满意+${talkBoost}、契合+3、忍耐+8）${skipNote}`
      };
    }

    batchCounselPatienceMarriages(marriageIds) {
      const idSet = new Set(Array.isArray(marriageIds) ? marriageIds : []);
      const selected = (this.state.marriages || []).filter(m => idSet.has(m.id));
      if (selected.length === 0) {
        return { ok: false, count: 0, skippedCount: 0, msg: '未选中有效的在访已婚家庭' };
      }
      const ymKey = `${this.state.year}-${this.state.month}`;
      let counseledCouples = 0;
      let counseledSpouses = 0;
      let skippedCount = 0;
      selected.forEach((m) => {
        this.ensureMarriagePatience(m);
        let touched = false;
        ['male', 'female'].forEach((rKey) => {
          const cdKey = `lastCounsel_${rKey}`;
          if (!this.isMarriageArchived(m) && m.spousePatience[rKey] < 95) {
            m[cdKey] = ymKey;
            m.spousePatience[rKey] = clamp(m.spousePatience[rKey] + 14, 0, 100);
            m.spouseGrievance[rKey] = m.spousePatience[rKey] >= 75
              ? '经红娘暖心开解后豁然开朗，对婚姻重拾包容'
              : '委屈说出来舒坦了不少，愿意再多给彼此一点耐心';
            counseledSpouses += 1;
            touched = true;
          }
        });
        if (touched) {
          counseledCouples += 1;
          m.satisfaction = clamp((m.satisfaction || 60) + 3, 0, 100);
          const curComp = typeof m.compatibility === 'number'
            ? m.compatibility
            : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
          m.compatibility = clamp(curComp + 2, 5, 100);
        } else {
          skippedCount += 1;
        }
      });
      if (counseledCouples === 0) {
        return { ok: false, count: 0, skippedCount, msg: '所选家庭已归档或忍耐度已充足' };
      }
      this.changeReputation({ conscience: Math.min(4, counseledCouples) }, `批量开解 ${counseledCouples} 对伴侣婚姻忍耐度`);
      const skipNote = skippedCount > 0 ? `，跳过 ${skippedCount} 对` : '';
      this.addEventLog('批量开解忍耐', `免费开解 ${counseledCouples} 对家庭共 ${counseledSpouses} 位伴侣（忍耐各+14）${skipNote}`, 'general');
      this.saveGame();
      return {
        ok: true,
        count: counseledCouples,
        spousesCount: counseledSpouses,
        skippedCount,
        cost: 0,
        msg: `已免费开解 ${counseledCouples} 对（共 ${counseledSpouses} 位伴侣忍耐+14）${skipNote}`
      };
    }

    batchResolveSecretsMarriages(marriageIds) {
      const idSet = new Set(Array.isArray(marriageIds) ? marriageIds : []);
      const selected = (this.state.marriages || []).filter(m => idSet.has(m.id));
      if (selected.length === 0) {
        return { ok: false, count: 0, skippedCount: 0, msg: '未选中有效的在访已婚家庭' };
      }
      let resolvedCouples = 0;
      let resolvedSecrets = 0;
      let skippedCount = 0;
      selected.forEach((m) => {
        const pend = this.getPendingMarriageSecrets(m);
        if (pend.length === 0) {
          skippedCount += 1;
          return;
        }
        pend.slice().forEach((sec) => {
          const r = this.resolveMarriedSecret(m.id, sec.memberId, 'free_chat');
          if (r.ok) resolvedSecrets += 1;
        });
        resolvedCouples += 1;
      });
      if (resolvedCouples === 0) {
        return { ok: false, count: 0, skippedCount, msg: '所选家庭均无未解心事需要处理' };
      }
      const skipNote = skippedCount > 0 ? `，跳过 ${skippedCount} 对` : '';
      return {
        ok: true,
        count: resolvedCouples,
        resolvedSecrets,
        skippedCount,
        cost: 0,
        msg: `已批量倾听化解 ${resolvedCouples} 对家庭的 ${resolvedSecrets} 桩未解心事${skipNote}`
      };
    }

    batchSendBabyGiftMarriages(marriageIds) {
      const idSet = new Set(Array.isArray(marriageIds) ? marriageIds : []);
      const selected = (this.state.marriages || []).filter(m => idSet.has(m.id));
      if (selected.length === 0) {
        return { ok: false, count: 0, skippedCount: 0, msg: '未选中有效的在访已婚家庭' };
      }
      const eligible = selected.filter(m => Array.isArray(m.children) && m.children.some(c => !c.gifted));
      const skippedCount = selected.length - eligible.length;
      if (eligible.length === 0) {
        return { ok: false, count: 0, skippedCount, msg: '所选家庭均暂无待送满月贺礼的新生宝宝' };
      }
      const totalCost = eligible.length * 60;
      if (this.state.money < totalCost) {
        return { ok: false, count: 0, skippedCount, needed: totalCost, msg: `资金不足，批量送满月贺礼 ${eligible.length} 户需 ¥${totalCost.toLocaleString()}` };
      }
      let giftedCount = 0;
      eligible.forEach((m) => {
        const res = this.sendBabyGift(m.id);
        if (res.ok) giftedCount += 1;
      });
      const skipNote = skippedCount > 0 ? `，跳过 ${skippedCount} 对` : '';
      return {
        ok: true,
        count: giftedCount,
        skippedCount,
        cost: giftedCount * 60,
        msg: `已花费 ¥${(giftedCount * 60).toLocaleString()} 为 ${giftedCount} 对家庭送上满月贺礼（满意度各+6）${skipNote}`
      };
    }

    checkWarmUpInstant(m) {
      if (m.forced && m.warmCount >= 3 && m.satisfaction >= 65) {
        m.forced = false;
        m.warmedSuccess = true;
        m.compatibility = clamp((m.compatibility || 50) + 5, 5, 100);
        this.state.stats.warmedUpCount++;
        this.changeReputation({ conscience: 6, reliable: 3 }, `${m.male.name}与${m.female.name}彻底捂热成了真感情`);
        this.unlockAchievement('warm_melon', '把强扭的瓜捂甜了', '通过婚后关怀将一对勉强成婚的夫妻捂热为真感情');
      }
    }

    getPendingMarriageSecrets(m, memberId = null) {
      if (!m || !Array.isArray(m.unrevealedSecrets)) return [];
      return m.unrevealedSecrets.filter(x => x && !x.erupted && !x.resolved && (!memberId || x.memberId === memberId));
    }

    resolveMarriedSecret(marriageId, memberId = null, mode = 'free_chat') {
      const m = (this.state.marriages || []).find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该已婚家庭记录' };
      const pendingAll = this.getPendingMarriageSecrets(m);
      if (pendingAll.length === 0) {
        return { ok: false, msg: '这对夫妻目前没有未解心事啦' };
      }
      const sec = (memberId ? pendingAll.find(x => x.memberId === memberId) : null) || pendingAll[0];
      if (this.isMarriageArchived(m)) return { ok: false, msg: '该家庭已归档封存，满意度已永久锁定' };
      if (mode === 'harsh_dismiss') {
        this.ensureMarriagePatience(m);
        const spouse = (m.male && m.male.id === sec.memberId) ? m.male : m.female;
        const rKey = (m.male && m.male.id === sec.memberId) ? 'male' : 'female';
        const hObj = (window.GAME_CONFIG.HIDDEN_TRAITS || []).find(h => h.id === sec.traitId)
          || { name: '隐瞒多年的心事', desc: '婚前未曾坦诚的旧心结' };
        const satDrop = -7;
        const compDrop = -4;
        const patDrop = -10;
        m.satisfaction = clamp((m.satisfaction || 60) + satDrop, 0, 100);
        const curComp = typeof m.compatibility === 'number'
          ? m.compatibility
          : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
        m.compatibility = clamp(curComp + compDrop, 0, 100);
        m.spousePatience[rKey] = clamp(m.spousePatience[rKey] + patDrop, 0, 100);
        m.spouseGrievance[rKey] = `心事「${hObj.name}」不仅没解开，还觉得被偏心指责`;
        const sName = spouse ? spouse.name : (sec.memberName || '对方');
        this.changeReputation({ conscience: -2 }, `处理${sName}心事「${hObj.name}」时偏心指责`);
        this.addEventLog(
          '心事激化',
          `与 ${sName}（${m.male.name} & ${m.female.name}）谈「${hObj.name}」时敷衍指责，心结未解反生裂痕（满意${satDrop} / 契合${compDrop} / 忍耐${patDrop}）`,
          'crisis'
        );
        this.saveGame();
        return {
          ok: true,
          negative: true,
          satisfaction: m.satisfaction,
          compatibility: m.compatibility,
          patience: m.spousePatience[rKey],
          msg: `你嫌${sName}「小题大做」并敷衍指责，心事「${hObj.name}」依然僵着（满意${satDrop} / 契合${compDrop} / 忍耐${patDrop}）`
        };
      }
      const isTea = mode === 'tea_chat';
      const cost = isTea ? 30 : 0;
      if (cost > 0 && this.state.money < cost) {
        return { ok: false, msg: `资金不足 ¥${cost}，可先选择免费倾听谈心化解` };
      }
      if (cost > 0) {
        this.state.money -= cost;
        this.state.stats.totalExpense += cost;
      }
      sec.resolved = true;
      sec.erupted = true;
      sec.resolvedAt = this.getDateString();
      m.resolvedSecrets = Array.isArray(m.resolvedSecrets) ? m.resolvedSecrets : [];
      const spouse = (m.male && m.male.id === sec.memberId) ? m.male : m.female;
      if (spouse) spouse.unlockedHidden = true;
      const hObj = (window.GAME_CONFIG.HIDDEN_TRAITS || []).find(h => h.id === sec.traitId)
        || { name: '隐瞒多年的心事', desc: '婚前未曾坦诚的旧心结' };
      m.resolvedSecrets.push({
        memberId: sec.memberId,
        memberName: spouse ? spouse.name : (sec.memberName || '一方'),
        traitId: sec.traitId,
        traitName: hObj.name,
        resolvedAt: sec.resolvedAt
      });

      const satGain = isTea ? 9 : 4;
      const compGain = isTea ? 6 : 3;
      const curComp = typeof m.compatibility === 'number'
        ? m.compatibility
        : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
      m.satisfaction = clamp((m.satisfaction || 60) + satGain, 0, 100);
      m.compatibility = clamp(curComp + compGain, 5, 100);
      if (isTea && m.forced) {
        m.warmCount = (m.warmCount || 0) + 1;
        this.checkWarmUpInstant(m);
      }
      const repDelta = isTea ? { conscience: 2, reliable: 2 } : { conscience: 1, reliable: 1 };
      const sName = spouse ? spouse.name : (sec.memberName || '对方');
      this.changeReputation(repDelta, `与${sName}谈心化解婚后未解心事「${hObj.name}」`);
      this.addEventLog(
        '化解心事',
        `与 ${sName}（${m.male.name} & ${m.female.name}）${isTea ? '喝茶深聊' : '倾听谈心'}，解开了「${hObj.name}」心结（满意度 +${satGain}、契合度 +${compGain}）`,
        'general'
      );
      this.addHandbook(
        '化解心事',
        `找已婚的${sName}单独谈心，把一直憋在心里的「${hObj.name}」说开了，小两口卸下包袱（满意度 +${satGain}、契合度 +${compGain}）！`
      );
      this.saveGame();
      return {
        ok: true,
        marriage: m,
        spouse,
        traitName: hObj.name,
        satGain,
        compGain,
        cost,
        remainingCount: this.getPendingMarriageSecrets(m).length,
        msg: `与${sName}谈心成功！已化解「${hObj.name}」（满意度 +${satGain}、契合度 +${compGain}${cost ? '，-¥' + cost : ''}）`
      };
    }

    chatWithMarriedSpouse(marriageId, role = 'female') {
      const m = (this.state.marriages || []).find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该已婚家庭记录' };
      if (this.isMarriageArchived(m)) return {ok:false,msg:'该家庭已归档，不能再调整。'};
      const spouse = role === 'male' ? m.male : m.female;
      const partner = role === 'male' ? m.female : m.male;
      if (!spouse) return { ok: false, msg: '未找到对应伴侣档案' };
      const ymKey = `${this.state.year}-${this.state.month}`;
      spouse.lastMarriedChat = ymKey;
      const satGain = 3;
      const compGain = 1;
      const curComp = typeof m.compatibility === 'number'
        ? m.compatibility
        : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
      m.satisfaction = clamp((m.satisfaction || 60) + satGain, 0, 100);
      m.compatibility = clamp(curComp + compGain, 5, 100);
      const hasKids = Array.isArray(m.children) && m.children.length > 0;
      const quote = m.satisfaction >= 75
        ? (hasKids
          ? `${spouse.name}笑着说起近来和${partner.name}一起带娃的趣事，直夸当年红线牵得稳。`
          : `${spouse.name}眉眼弯弯地分享和${partner.name}的日常点滴，家里气氛暖融融的。`)
        : `${spouse.name}向你倒了些柴米油盐的小牢骚，听你宽慰几句后心情舒畅了不少。`;
      this.addEventLog('婚后谈心', `${quote}（满意度 +${satGain}、契合度 +${compGain}）`, 'general');
      this.saveGame();
      return {
        ok: true,
        marriage: m,
        spouse,
        quote,
        satGain,
        compGain,
        msg: `${quote}（满意度 +${satGain}、契合度 +${compGain}）`
      };
    }

    getCoupleMismatchProfile(couple) {
      if (!couple || !couple.male || !couple.female) {
        return { score: 0, level: 'none', reasons: [], extraQuarrelChance: 0, monthlyCompatDelta: 0, monthlySatDelta: 0, monthlyPatDelta: 0 };
      }
      const male = couple.male;
      const female = couple.female;
      let score = 0;
      const reasons = [];
      let isForcedSameSexMismatch = false;

      // 0. 同性强制配对且至少一方非同性取向（纯 same_sex + same_sex 毫无惩罚）
      if (male.gender && female.gender && male.gender === female.gender &&
          !window.RelationshipOrientation.existingMutual(couple)) {
        isForcedSameSexMismatch = true;
        score += 5;
        reasons.push('取向不合 · 后期易离');
      }

      // 1. 学历差距
      const eduC = this.getEducationCompatibility ? this.getEducationCompatibility(male.edu, female.edu) : { gap: 0 };
      if (eduC.gap >= 3) {
        score += 3;
        reasons.push(`学历差距悬殊（${male.edu || '高中'} vs ${female.edu || '高中'}）`);
      } else if (eduC.gap === 2) {
        score += 1.5;
        reasons.push(`学历存在差距（${male.edu || '高中'} vs ${female.edu || '高中'}）`);
      }

      // 2. 性格/特质相冲
      let harmony = typeof couple.traitHarmony === 'number' && !Number.isNaN(couple.traitHarmony) ? couple.traitHarmony : 14;
      const tm = window.GAME_CONFIG && window.GAME_CONFIG.TRAIT_MATRIX;
      if (tm && male.mainTrait && female.mainTrait && tm[male.mainTrait] && typeof tm[male.mainTrait][female.mainTrait] === 'number') {
        const a2b = tm[male.mainTrait][female.mainTrait];
        const b2a = (tm[female.mainTrait] && typeof tm[female.mainTrait][male.mainTrait] === 'number') ? tm[female.mainTrait][male.mainTrait] : a2b;
        harmony = Math.round((a2b + b2a) / 2);
      }
      if (harmony <= 8) {
        score += 2.5;
        reasons.push('性格脾气相冲');
      } else if (harmony <= 10) {
        score += 1;
        reasons.push('性格磨合吃力');
      }

      // 3. 家境差距悬殊
      const wGap = Math.abs((male.wealthTier || 2) - (female.wealthTier || 2));
      if (wGap >= 2) {
        score += 2.5;
        reasons.push('家境与消费观差距悬殊');
      }

      // 4. 前任介意冲突
      const mExLen = Array.isArray(male.exes) ? male.exes.length : 0;
      const fExLen = Array.isArray(female.exes) ? female.exes.length : 0;
      if ((male.preferNoEx && fExLen > 0) || (female.preferNoEx && mExLen > 0)) {
        score += 2.5;
        reasons.push('介意对方过往前任');
      }

      // 5. 婚史介意冲突
      const isMarriedRec = Boolean(couple.marriedDate || typeof couple.monthsMarried === 'number');
      const mPrior = isMarriedRec
        ? ((male.marriageCount || 0) >= 2 || Boolean(male.divorcedBefore || male.divorcedReturn))
        : ((male.marriageCount || 0) >= 1 || Boolean(male.divorcedBefore || male.divorcedReturn));
      const fPrior = isMarriedRec
        ? ((female.marriageCount || 0) >= 2 || Boolean(female.divorcedBefore || female.divorcedReturn))
        : ((female.marriageCount || 0) >= 1 || Boolean(female.divorcedBefore || female.divorcedReturn));
      if ((male.preferFirstMarriage && fPrior) || (female.preferFirstMarriage && mPrior)) {
        score += 2.5;
        reasons.push('介意对方过往婚史');
      }

      // 6. 情感取向不合
      if (!window.RelationshipOrientation.existingMutual(couple)) {
        score += 3.5;
        reasons.push('情感取向不合');
      }

      // 7. 特殊/待业职业冲突（失足妇女 / 无业游民）
      const mJob = male.job || '';
      const fJob = female.job || '';
      const careerConcern=[male,female].some((worker,i)=>{
        const partner=[female,male][i], career=window.CareerDisclosure;
        return career?.disputed(worker.job)&&career.known(this,worker,partner)?.state!=='hidden'&&
          window.RelationshipDisclosure?.mode(partner)!=='easy'&&
          (worker.job==='失足妇女'||['snob','narcissist','mama'].includes(partner.mainTrait));
      });
      if (careerConcern) {
        score += 3;
        reasons.push('伴侣对职业有顾虑');
      } else if (mJob === '无业游民' || fJob === '无业游民') {
        score += 1.5;
        reasons.push('伴侣长期无业游民');
      }

      score = Number(score.toFixed(1));
      // v20 跨国文化与信仰磨合
      const intlP = this.getInternationalMarriageProfile ? this.getInternationalMarriageProfile(male, female) : null;
      if (intlP && intlP.isInternational) {
        if (intlP.hasFaithDiff) {
          score += 2.2;
          reasons.push(`信仰与生活习俗差异（${intlP.faith1} vs ${intlP.faith2}）`);
        } else {
          score += 0.8;
          reasons.push(`跨国文化磨合（${male.nationality || '本地'} × ${female.nationality || '本地'}）`);
        }
      }

      let level = score >= 5 ? 'severe' : (score >= 3 ? 'moderate' : (score > 0 ? 'mild' : 'none'));
      let extraQuarrelChance = level === 'severe' ? 0.34 : (level === 'moderate' ? 0.22 : (level === 'mild' ? 0.11 : 0));
      let monthlyCompatDelta = level === 'severe' ? -4 : (level === 'moderate' ? -2 : (level === 'mild' ? -1 : 0));
      let monthlySatDelta = level === 'severe' ? -5 : (level === 'moderate' ? -2 : (level === 'mild' ? -1 : 0));
      let monthlyPatDelta = level === 'severe' ? -4 : (level === 'moderate' ? -2 : 0);

      if (isForcedSameSexMismatch) {
        extraQuarrelChance = Math.min(0.65, extraQuarrelChance + 0.30);
        monthlyCompatDelta -= 7;
        monthlySatDelta -= 8;
        monthlyPatDelta -= 7;
        level = 'severe';
      }
      return { score, level, reasons, isForcedSameSexMismatch, extraQuarrelChance, monthlyCompatDelta, monthlySatDelta, monthlyPatDelta };
    }

    triggerMismatchQuarrel(marriage, mismatch = null) {
      if (!marriage || this.isMarriageArchived(marriage) || !marriage.male || !marriage.female) return null;
      const mis = mismatch || this.getCoupleMismatchProfile(marriage);
      if (!mis || mis.score <= 0) return null;

      this.ensureMarriagePatience(marriage);
      const primary = mis.reasons[0] || '生活观念不合';
      let title = '观念不合爆发争吵';
      let reasonText = `因「${primary}」拌嘴争执，双方心里都憋着火`;
      if (primary.includes('学历')) {
        title = '学历观念分歧引发争执';
        reasonText = `聊起未来规划与见识时因「${primary}」各执一词，越吵越僵`;
      } else if (primary.includes('家境')) {
        title = '消费观与家境差距起冲突';
        reasonText = `因日常开销与消费观念落差大爆发激烈争吵，互相指责不体谅`;
      } else if (primary.includes('前任')) {
        title = '介意前任翻起旧账';
        reasonText = `吵架时忍不住翻起对方过往前任的旧账，气氛骤冷`;
      } else if (primary.includes('婚史')) {
        title = '过往婚史心结引发冷战';
        reasonText = `因介意对方过往婚史再生芥蒂，彼此冷言冷语互不理睬`;
      } else if (primary.includes('性格')) {
        title = '性格相冲摔门冷战';
        reasonText = `两人脾气本来就针尖对麦芒，为一点家务琐事摔门冷战`;
      } else if (primary.includes('取向')) {
        title = '情感疏离各过各的';
        reasonText = `情感取向本就不合，日常相处日渐疏离冷淡`;
      }

      const compDrop = mis.level === 'severe' ? -4 : (mis.level === 'moderate' ? -3 : -2);
      const satDrop = mis.level === 'severe' ? -7 : (mis.level === 'moderate' ? -5 : -3);
      const patDrop = mis.level === 'severe' ? -7 : (mis.level === 'moderate' ? -5 : -3);

      const curComp = (typeof marriage.compatibility === 'number' && !Number.isNaN(marriage.compatibility)) ? marriage.compatibility : 60;
      marriage.compatibility = clamp(curComp + compDrop, 0, 100);
      marriage.satisfaction = clamp((marriage.satisfaction || 60) + satDrop, 0, 100);
      marriage.spousePatience.male = clamp(marriage.spousePatience.male + patDrop, 0, 100);
      marriage.spousePatience.female = clamp(marriage.spousePatience.female + patDrop, 0, 100);
      if (!marriage.spouseGrievance) marriage.spouseGrievance = { male: '', female: '' };
      marriage.spouseGrievance.male = reasonText;
      marriage.spouseGrievance.female = reasonText;

      const coupleName = `${marriage.male.name} & ${marriage.female.name}`;
      this.addEventLog('夫妻吵架', `${coupleName} 因属性不匹配触发「${title}」（契合${compDrop}、满意${satDrop}、忍耐${patDrop}）`, 'crisis');
      this.emit('mismatch_quarrel', { marriage, mismatch: mis, title, reasonText, compDrop, satDrop, patDrop });
      return { title, reasonText, compDrop, satDrop, patDrop, mismatch: mis };
    }

    triggerMarriedSliceOfLife(marriageId) {
      const m = (this.state.marriages || []).find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该已婚家庭记录' };
      if (this.isMarriageArchived(m)) return { ok: false, msg: '该家庭已归档封存，满意度已永久锁定' };
      const ymKey = `${this.state.year}-${this.state.month}`;
      if (m.lastSliceTheater === ymKey) {
        return { ok: false, msg: '本月已看过这对夫妻的小剧场啦，下个月再来围观新日常吧' };
      }
      m.lastSliceTheater = ymKey;
      this.ensureMarriagePatience(m);
      const curComp = (typeof m.compatibility === 'number' && !Number.isNaN(m.compatibility))
        ? m.compatibility
        : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
      const minPat = Math.min(m.spousePatience.male, m.spousePatience.female);
      const coupleName = `${m.male.name} & ${m.female.name}`;

      let tier = 'warm';
      if (curComp < 25 || (curComp < 30 && minPat < 30)) tier = 'crisis';
      else if (curComp < 45 || (curComp < 52 && minPat < 35)) tier = 'conflict';
      else if (curComp < 70) tier = 'mixed';

      const pools = {
        warm: [
          { artMood: 'warm_anniversary', title: '深夜抢最后一只汤圆', desc: `${m.male.name}和${m.female.name}在厨房为了锅里最后一只黑芝麻汤圆猜拳三局两胜，赢家笑嘻嘻一口咬半个递给对方。`, sat: 4, comp: 2, pat: 5 },
          { artMood: 'warm_anniversary', title: '阳台种出第一茬小葱', desc: `两人在阳台用奶茶杯插土种小葱，居然长出郁郁葱葱一小簇，晚饭专门下了两碗阳春面撒上自家葱花庆祝！`, sat: 4, comp: 2, pat: 4 },
          { artMood: 'affair_twist', title: '互相偷买同款保暖拖鞋', desc: `降温那天两人下班同时拎着一模一样的毛绒棉拖推门进屋，拆开快递对视三秒笑得直拍大腿！`, sat: 5, comp: 2, pat: 5 },
          { artMood: 'warm_anniversary', title: '周末老街拼单买糖炒栗子', desc: `牵手逛完老街顺手买了袋热乎糖炒栗子，一个负责剥壳一个负责往嘴里喂，甜丝丝逛了一整条街。`, sat: 4, comp: 2, pat: 4 },
          { artMood: 'baby_milestone', title: '翻出当年相亲时的红线档案', desc: `大扫除翻出当年在红线事务所签的配对小卡片，两人互相打趣「当初谁先脸红的」，笑声溢满客厅。`, sat: 5, comp: 3, pat: 6 },
          { artMood: 'warm_anniversary', title: '一起抢到心仪演唱会门票', desc: `两人守着手机倒计时刷票，居然同时抢到连座前排门票，激动得在客厅击掌转圈，连夜开始挑情侣穿搭！`, sat: 6, comp: 3, pat: 6 },
          { artMood: 'birth_joy', title: '伴侣升职加薪发红包分一半', desc: `下班推门就递上一封鼓鼓的喜气红包，笑称「军功章有你一半，今晚去老街吃顿好的庆祝」！`, sat: 6, comp: 3, pat: 6 },
          { artMood: 'warm_anniversary', title: '周末老家寄来满箱土特产', desc: `拆开爸妈寄来的腊肉、笋干和土鸡蛋，两人一边分装送邻居一边盘算周末煲锅暖胃老鸭汤。`, sat: 4, comp: 2, pat: 5 },
          { artMood: 'warm_anniversary', title: '偶然翻出初遇那场电影票根', desc: `整理旧外套口袋翻出已经微微泛黄的初遇电影票根，两人靠在沙发上把当年的紧张模样笑了个遍。`, sat: 5, comp: 3, pat: 5 },
          { artMood: 'warm_anniversary', title: '偷偷学会做对方爱吃的菜', desc: `照着视频练了半周，晚饭突然端出对方念叨很久的家乡招牌菜，虽然卖相略糙却暖到心坎里。`, sat: 5, comp: 3, pat: 6 },
          { artMood: 'baby_milestone', title: '联手帮邻居找回走失小狗获赠锦旗', desc: `晚饭后散步撞见邻居家走失的小泰迪，两人分工联系物管又一路护送回家，热心肠赢得满楼称赞！`, sat: 5, comp: 2, pat: 5 }
        ],
        mixed: [
          { artMood: 'affair_twist', title: '为晚饭口味斗嘴半小时', desc: `${m.male.name}想吃清淡汤面，${m.female.name}偏要点重辣干锅，两人你一言我一语拌了半小时嘴，最后各退一步点了鸳鸯锅。`, sat: 2, comp: 1, pat: 2 },
          { artMood: 'affair_twist', title: '忘倒垃圾拌嘴后各自买奶茶赔罪', desc: `因为垃圾桶满了谁也没顺手提下去，两人早上各自闷着气出门，傍晚却不约而同拎着对方爱喝的奶茶回了家。`, sat: 1, comp: 0, pat: 1 },
          { artMood: 'affair_twist', title: '周末宅家还是出门意见不合', desc: `难得双休日，一方想窝在沙发补觉，一方想出门逛街拍照，聊着聊着谁也没说服谁，气氛略微发闷。`, sat: -2, comp: -1, pat: -2, grievance: '生活节奏总差半拍，为点小事容易拧巴' },
          { artMood: 'affair_twist', title: '忘记纪念日闹了小别扭', desc: `一方忙忘了结婚小纪念日被数落了几句，赶忙下楼买了束鲜花补救，虽说勉强哄好，心里仍留了点小疙瘩。`, sat: -1, comp: 1, pat: -1 },
          { artMood: 'affair_twist', title: '菜场砍价默契满分但菜炒咸了', desc: `在菜市场一唱一和省了十块钱得意洋洋，结果回家一顿操作盐放重了，两人一边灌白开水一边互甩锅大笑。`, sat: 2, comp: 1, pat: 2 },
          { artMood: 'affair_twist', title: '给双方父母买礼物意外撞款', desc: `各自偷偷给老人挑了同款按摩仪，拆箱瞬间面面相觑哭笑不得，好在心意撞到一块儿也算默契。`, sat: 1, comp: 1, pat: 1 },
          { artMood: 'affair_twist', title: '养猫后争论谁是「真铲屎官」', desc: `家里新来的橘猫只蹭喂罐头的那位，另一半吃醋念叨「我天天铲屎倒成透明人了」，拌嘴里透着烟火气。`, sat: 1, comp: 0, pat: 1 },
          { artMood: 'affair_twist', title: '选窗帘颜色拉锯两小时', desc: `一个坚持奶油白显亮堂，一个偏好灰蓝色耐脏，在店里比划了俩小时谁也不肯让，最后各自憋了点小情绪。`, sat: -2, comp: -1, pat: -2, grievance: '审美和生活小事总要拉锯半天，有点心累' }
        ],
        conflict: [
          { artMood: 'affair_crisis', title: '翻旧账摔门冷战', desc: `原本只是讨论周末去哪家吃饭，${m.male.name}和${m.female.name}越说越冲，把半年前的陈芝麻烂谷子全翻了出来，最后摔门进屋谁也不理谁。`, sat: -7, comp: -5, pat: -8, grievance: '一言不合就翻旧账摔门冷战，憋了一肚子委屈' },
          { artMood: 'affair_crisis', title: '为房贷与家务分工激烈争吵', desc: `月初对账时两人围绕房贷开销、彩礼人情和家务分配爆发激烈争执，互相埋怨对方付出太少，客厅气氛降到冰点。`, sat: -8, comp: -5, pat: -9, grievance: '为房贷开销与家务分工激烈争吵，互不相让' },
          { artMood: 'affair_crisis', title: '亲戚聚会当众拆台', desc: `家族聚餐饭桌上，一方当着众亲戚的面数落另一方的职业和收入，场面尴尬至极，回家路上全程死寂。`, sat: -9, comp: -6, pat: -10, grievance: '在亲戚聚会上被当众拆台，觉得对方丝毫不顾及自己颜面' },
          { artMood: 'affair_crisis', title: '借口加班躲在车里不愿回家', desc: `下班后一方宁愿把车停在小区楼下独自刷手机发呆，也不愿推开家门面对无休止的抱怨，被撞见后两人又大吵一架。`, sat: -6, comp: -4, pat: -6, grievance: '彼此开始逃避回家沟通，觉得日子过得窒息' },
          { artMood: 'affair_crisis', title: '彻底忘记结婚周年纪念日引发冷战', desc: `忙到深夜才回家还完全不记得今天是结婚周年日，连一句解释都显得敷衍，委屈攒了一整晚直接演变成冷战。`, sat: -7, comp: -4, pat: -8, grievance: '连重要纪念日都被彻底忘在脑后，觉得自己不被重视' },
          { artMood: 'affair_crisis', title: '亲戚开口借大钱导致意见撕裂', desc: `一方亲戚突然开口借一大笔周转钱，一个觉得抹不开面子必须帮，一个担心影响小家生计坚决反对，两人吵到半夜。`, sat: -8, comp: -5, pat: -9, grievance: '亲戚借钱一事两人立场完全撕裂，谁也说服不了谁' },
          { artMood: 'affair_crisis', title: '家电连环坏掉账单压力炸裂', desc: `洗衣机刚漏水、空调又罢工，维修报价接连不断，原本就紧巴的预算彻底失衡，互相埋怨对方当初贪便宜或乱花钱。`, sat: -7, comp: -5, pat: -7, grievance: '接连不断的账单压力让家里火药味十足' }
        ],
        crisis: [
          { artMood: 'affair_crisis', title: '分房冷战整整一周', desc: `${m.male.name}和${m.female.name}已经分房睡了整整七天，进出家门形同陌路，微信对话停留在互相指责的那天，谁也不肯先低头。`, sat: -12, comp: -8, pat: -12, grievance: '分房冷战整整一周，家里像冰窖一样让人绝望' },
          { artMood: 'affair_crisis', title: '提及前任与当年委屈引发信任崩盘', desc: `深夜争执失控，气头上脱口而出「当初就不该听红娘的话结婚」，连带着过往前任和当年委屈全盘抖出，信任裂痕骤然扩大。`, sat: -14, comp: -9, pat: -14, grievance: '吵架时翻出过往旧情与当年委屈，对这段婚姻彻底寒心' },
          { artMood: 'affair_crisis', title: '深夜收拾行李暂搬亲戚家', desc: `积压已久的矛盾彻底爆发，一方连夜收拾了换洗衣物拎着行李箱搬回亲戚家住，走前放话「这日子实在过不下去了，先分开冷静」。`, sat: -15, comp: -10, pat: -16, grievance: '矛盾激化到收拾行李分居，婚姻已站在破裂边缘' },
          { artMood: 'affair_crisis', title: '草拟离婚协议书压在茶几上', desc: `客厅茶几上静静压着一份刚打印出来的离婚协议草案，两人彻夜未眠各自红着眼眶沉默相对，感情与耐心双双跌入谷底。`, sat: -11, comp: -7, pat: -11, grievance: '茶几上压着草拟的离婚协议，随时可能彻底散伙' },
          { artMood: 'affair_crisis', title: '深夜手机弹消息引发激烈盘问', desc: `凌晨手机屏幕突然接连亮起，原本就缺乏安全感的一方当场追问聊天记录，双方从误会升级为互相指责缺乏信任。`, sat: -13, comp: -8, pat: -14, grievance: '深夜消息引发严重猜忌盘问，彼此信任大受打击' },
          { artMood: 'affair_crisis', title: '双方父母生活习惯冲突彻底引爆', desc: `老人来小住几天，育儿、饮食和作息观念处处相撞，夫妻俩不但没打圆场反而各自护短，把积怨彻底引爆。`, sat: -12, comp: -8, pat: -13, grievance: '两家生活习惯冲突无人调和，觉得自己在家里孤立无援' },
          { artMood: 'affair_crisis', title: '气头上互删微信冷战三天', desc: `一场激烈争执后两人一气之下互相拉黑了联系方式，家里连买菜通知都靠贴便利贴，感情降至冰点。`, sat: -13, comp: -9, pat: -15, grievance: '连基本沟通渠道都被拉黑切断，心寒至极' }
        ]
      };

      const v = Object.assign({ tier }, pick(pools[tier] || pools.warm));
      m.satisfaction = clamp((m.satisfaction || 60) + v.sat, 0, 100);
      m.compatibility = clamp(curComp + v.comp, 0, 100);
      m.spousePatience.male = clamp(m.spousePatience.male + v.pat, 0, 100);
      m.spousePatience.female = clamp(m.spousePatience.female + v.pat, 0, 100);
      if (v.grievance && (tier === 'crisis' || tier === 'conflict' || tier === 'mixed')) {
        if (!m.spouseGrievance) m.spouseGrievance = { male: '', female: '' };
        m.spouseGrievance.male = v.grievance;
        m.spouseGrievance.female = v.grievance;
      }
      const risk = this.getMarriageRiskProfile ? this.getMarriageRiskProfile(m) : null;
      const fmtD = (n) => (n >= 0 ? `+${n}` : `${n}`);
      const deltaStr = `满意${fmtD(v.sat)}、契合${fmtD(v.comp)}、双方忍耐${fmtD(v.pat)}`;
      const logCat = (tier === 'crisis' || tier === 'conflict') ? 'crisis' : (tier === 'mixed' ? 'twist' : 'general');
      const logPrefix = tier === 'crisis' ? '爆发严重危机' : (tier === 'conflict' ? '爆发激烈矛盾' : (tier === 'mixed' ? '发生磕绊小插曲' : '触发甜蜜日常'));
      this.addEventLog('夫妻小剧场', `${coupleName} ${logPrefix}「${v.title}」（${deltaStr}）`, logCat);
      this.saveGame();
      return {
        ok: true,
        tier,
        marriage: m,
        vignette: v,
        risk,
        msg: `「${v.title}」：满意度 ${fmtD(v.sat)}、契合度 ${fmtD(v.comp)}、双方忍耐 ${fmtD(v.pat)}`
      };
    }

    resolveUnmarriedSecretChat(memberId) {
      const ch = (this.state.members || []).find(m => m.id === memberId);
      if (!ch) return { ok: false, msg: '未找到该会员档案' };
      if (ch.unlockedHidden) {
        return { ok: false, msg: `${ch.name}的心事已经摸清啦` };
      }
      ch.unlockedHidden = true;
      ch.trust = clamp((ch.trust || 50) + 6, 0, 100);
      ch.patience = clamp((ch.patience || 50) + 5, 0, 100);
      const hObj = (window.GAME_CONFIG.HIDDEN_TRAITS || []).find(h => h.id === ch.hiddenTrait)
        || { name: '隐藏心事', desc: '已敞开心扉' };
      this.changeReputation({ conscience: 1 }, `耐心倾听${ch.name}敞开心扉`);
      this.addEventLog('谈心解惑', `与${ch.name}耐心谈心，摸清了TA的隐藏心事「${hObj.name}」（信任 +6、耐心 +5）`, 'general');
      this.saveGame();
      return {
        ok: true,
        char: ch,
        traitName: hObj.name,
        msg: `耐心倾听后，${ch.name}敞开心扉说出了「${hObj.name}」（信任 +6、耐心 +5）！`
      };
    }

    tryEruptMarriageSecret(m, force = false) {
      if (!m || !Array.isArray(m.unrevealedSecrets)) return null;
      const pending = m.unrevealedSecrets.filter(x => !x.erupted && !x.resolved);
      if (pending.length === 0) return null;
      if (!force && (m.monthsMarried || 0) < 2) return null;
      const prob = Math.min(0.45, 0.16 * pending.length + (m.forced ? 0.12 : 0));
      if (!force && Math.random() > prob) return null;

      const sec = pending[0];
      sec.erupted = true;
      const eruptDrop = m.forced ? 14 : 11;
      m.compatibility = clamp((typeof m.compatibility === 'number' ? m.compatibility : 55) - eruptDrop, 5, 100);
      const spouse = (m.male && m.male.id === sec.memberId) ? m.male : m.female;
      if (spouse) spouse.unlockedHidden = true;
      const hObj = (window.GAME_CONFIG.HIDDEN_TRAITS || []).find(h => h.id === sec.traitId) || { name: '隐瞒多年的心事', desc: '婚前未曾坦诚的旧心结' };

      this.state.stats.secretCrises = (this.state.stats.secretCrises || 0) + 1;
      this.addEventLog('心事爆雷', `${m.male.name} 与 ${m.female.name} 婚前未解的心事「${sec.name}·${hObj.name}」在婚后爆发！`, 'affair');
      this.emit('secret_eruption', { marriage: m, secret: sec, trait: hObj });
      return { marriage: m, secret: sec, trait: hObj };
    }

    resolveSecretEruption(marriageId, memberId, choiceIdx = 0, {custody} = {}) {
      const m = this.state.marriages.find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该婚姻记录' };
      if (this.isMarriageArchived(m)) return { ok: false, msg: '该家庭已归档封存，满意度已永久锁定' };
      const sec = (m.unrevealedSecrets || []).find(x => x.memberId === memberId) || (m.unrevealedSecrets || [])[0];
      const hObj = sec ? ((window.GAME_CONFIG.HIDDEN_TRAITS || []).find(h => h.id === sec.traitId) || { name: '隐瞒心事' }) : { name: '隐瞒心事' };

      if (choiceIdx === 0) {
        if (this.state.money < 80) return { ok: false, msg: '账面资金不足 ¥80，无法安排深度约谈' };
        this.state.money -= 80;
        this.state.stats.totalExpense += 80;
        m.satisfaction = clamp((m.satisfaction || 60) - 6, 0, 100);
        m.compatibility = clamp((typeof m.compatibility === 'number' ? m.compatibility : 55) + 4, 5, 100);
        if (m.forced) {
          m.warmCount = (m.warmCount || 0) + 1;
          this.checkWarmUpInstant(m);
        }
        this.changeReputation({ conscience: 3, reliable: 2 }, `坦诚化解${m.male.name}与${m.female.name}婚前隐瞒的「${hObj.name}」风波`);
        this.addHandbook('心事化解', `婚前未解锁的「${hObj.name}」婚后爆发，你安排坦诚约谈陪小两口共担风波，总算保住了婚姻。`);
        this.saveGame();
        return { ok: true, divorced: false, satisfaction: m.satisfaction, note: `经过坦诚约谈，小两口决定共同面对「${hObj.name}」，满意度微降但守住了家！` };
      }
      if (choiceIdx === 1) {
        m.satisfaction = clamp((m.satisfaction || 60) - 18, 0, 100);
        m.compatibility = clamp((typeof m.compatibility === 'number' ? m.compatibility : 55) - 4, 5, 100);
        this.changeReputation({ discreet: 1, conscience: -2 }, `暂缓压下${m.male.name}与${m.female.name}的「${hObj.name}」心结`);
        this.addHandbook('心事暗涌', `你选择先帮小两口压下「${hObj.name}」的争执，但婚后信任明显受损（满意度 -18）。`);
        this.saveGame();
        return { ok: true, divorced: false, satisfaction: m.satisfaction, note: `暂时压下了争吵，但隐瞒多年的心结已造成裂痕（满意度 -18）。` };
      }
      // choiceIdx === 2: 体面分开 -> 走 adviseDivorce
      const valid=window.ChildCustody.validate(this,m,custody);
      if(!valid.ok)return valid;
      this.addEventLog('心结离婚', `${m.male.name} 与 ${m.female.name} 因婚前未解心事「${hObj.name}」体面分开`, 'affair');
      this.addHandbook('心结离婚', `婚前未解的「${hObj.name}」成了难以逾越的坎，你协助两人体面分开重回会员册。`);
      const divRes = this.adviseDivorce(marriageId,{custody});
      if(!divRes.ok)return divRes;
      return { ok: true, divorced: true, satisfaction: 0, note: `心结难解，两人选择体面分开并已重新归入会员档案册。`, divorceMsg: divRes.msg || '' };
    }

    resolveMarriageEvent(marriageId, eventId, choiceIdx, {custody} = {}) {
      const m = this.state.marriages.find(x => x.id === marriageId);
      const occMarAll = (window.GAME_CONFIG.OCCUPATION_EVENTS || []).map(o => o.marriageEvent).filter(Boolean);
      const ev = (window.GAME_CONFIG.MARRIAGE_EVENTS || []).find(e => e.id === eventId)
        || occMarAll.find(e => e.id === eventId);
      if (!m || !ev || this.isMarriageArchived(m)) return { ok: false };
      const ch = ev.choices[choiceIdx] || ev.choices[0];
      if(ch.triggerDivorce&&ev.isAffairCrisis&&window.A5Pact?.free(this,m))return {ok:false,msg:'两人约定了各玩各的，不能拿婚外情当离婚理由，请选别的处理方式。'};
      if(ch.triggerDivorce){
        const valid=window.ChildCustody.validate(this,m,custody);
        if(!valid.ok)return valid;
      }
      if (ch.cost && this.state.money < ch.cost) {
        return { ok: false, msg: `账面资金不足 ¥${ch.cost}，请选择其他应对方式` };
      }
      let netMoney = 0;
      if (ch.cost) {
        this.state.money -= ch.cost;
        this.state.stats.totalExpense += ch.cost;
        netMoney -= ch.cost;
      }
      if (ch.money) {
        this.state.money += ch.money;
        this.state.stats.totalIncome += ch.money;
        netMoney += ch.money;
      }
      const repDelta = {};
      if (ch.conscienceDelta) repDelta.conscience = ch.conscienceDelta;
      if (ch.discreetDelta) repDelta.discreet = ch.discreetDelta;
      if (ch.reliableDelta) repDelta.reliable = ch.reliableDelta;
      if (ch.prestigeDelta) repDelta.prestige = ch.prestigeDelta;
      if (Object.keys(repDelta).length > 0) {
        this.changeReputation(repDelta, `${m.male.name}与${m.female.name}「${ev.title}」处理`);
      }

      if (ch.triggerDivorce) {
        if (ev.isAffairCrisis) {
          this.state.stats.affairsResolved = (this.state.stats.affairsResolved || 0) + 1;
          if (this.state.stats.affairsResolved >= 2) {
            this.unlockAchievement('crisis_defuser', '危机拆弹手', '累计成功调解或化解 2 起及以上婚外情/出轨流言风波');
          }
        }
        this.addEventLog('婚变劝离', `${m.male.name} 与 ${m.female.name} 因「${ev.title}」体面协议分开，重回会员册`, 'affair');
        this.addHandbook('婚后风波', `${m.male.name}与${m.female.name}因「${ev.title}」体面分开：${ch.note}`);
        const divRes = this.adviseDivorce(marriageId,{custody});
        if(!divRes.ok)return divRes;
        return { ok: true, divorced: true, note: ch.note, satisfaction: 0, divorceMsg: divRes.msg || '' };
      }

      const satDelta = ch.satDelta !== undefined ? ch.satDelta : (ch.sat || 0);
      m.satisfaction = clamp(m.satisfaction + satDelta, 0, 100);
      const curComp = typeof m.compatibility === 'number' ? m.compatibility : this.computeInitialCompatibility(m.male, m.female, null, Boolean(m.forced));
      let actualCompDelta = 0;
      if (typeof ch.compDelta === 'number') {
        actualCompDelta = ch.compDelta;
        m.compatibility = clamp(curComp + ch.compDelta, 5, 100);
      } else if (ev.isTwist && satDelta >= 0) {
        actualCompDelta = 3;
        m.compatibility = clamp(curComp + 3, 5, 100);
      } else if (satDelta >= 6) {
        actualCompDelta = 2;
        m.compatibility = clamp(curComp + 2, 5, 100);
      } else if (satDelta <= -10) {
        actualCompDelta = -4;
        m.compatibility = clamp(curComp - 4, 5, 100);
      }
      let reformedJob = null;
      if (ch.reformOldTrade) {
        const sp = this.getUnreformedOldTradeSpouse(m);
        if (sp) {
          const rareObj = (window.GAME_CONFIG.RARE_OCCUPATIONS || []).find(r => r.name === '失足妇女');
          const pool = (rareObj && Array.isArray(rareObj.resetJobPool) && rareObj.resetJobPool.length)
            ? rareObj.resetJobPool
            : ['茶艺师', '餐饮店长', '烘焙店员', '社区电商运营', '花艺学徒'];
          reformedJob = pick(pool);
          this.recordOccupationHistory(sp, sp.job || '失足妇女', reformedJob, '婚后资助转正');
          sp.job = reformedJob;
          sp.careerResetDone = true;
          sp.wealthSub = '已转行稳定就业';
          this.unlockAchievement('new_leaf', '帮人重启新生活', '为身处困境的罕见职业会员牵线转行，开启安稳新篇');
          this.addEventLog('转行重启', `资助 ${sp.name} 正式转行「${reformedJob}」，彻底消除旧业复返隐患`, 'general');
        }
      }
      if (typeof ch.patienceDelta === 'number') {
        this.ensureMarriagePatience(m);
        m.spousePatience.male = clamp(m.spousePatience.male + ch.patienceDelta, 0, 100);
        m.spousePatience.female = clamp(m.spousePatience.female + ch.patienceDelta, 0, 100);
      }
      if (ch.warmUp && m.forced) {
        m.warmCount += 1;
        this.checkWarmUpInstant(m);
      }
      if (ev.isAffairCrisis) {
        this.state.stats.affairsResolved = (this.state.stats.affairsResolved || 0) + 1;
        this.addEventLog(ev.isTwist ? '暖心反转' : '风波调解', `${m.male.name} 与 ${m.female.name}「${ev.title}」：${ch.note}`, ev.isTwist ? 'twist' : 'affair');
        if (this.state.stats.affairsResolved >= 2) {
          this.unlockAchievement('crisis_defuser', '危机拆弹手', '累计成功调解或化解 2 起及以上婚外情/出轨流言风波');
        }
      } else if (ev.requireChildren) {
        this.addEventLog('育儿日常', `${m.male.name} 与 ${m.female.name}「${ev.title}」：${ch.note}`, 'birth');
      } else if (ev.category) {
        const catMeta = (window.GAME_CONFIG.EVENT_CATEGORIES || {})[ev.category];
        this.addEventLog(catMeta ? catMeta.label : '婚后日常', `${m.male.name} 与 ${m.female.name}「${ev.title}」：${ch.note}`, ev.category);
      }
      this.addHandbook('婚后回访', `${m.male.name}与${m.female.name}遇到「${ev.title}」：${ch.note}`);
      this.recordWeeklyProgress('goal_events', 1);
      this.saveGame();
      return {
        ok: true,
        note: ch.note,
        satisfaction: m.satisfaction,
        deltas: {
          sat: satDelta,
          comp: actualCompDelta,
          pat: typeof ch.patienceDelta === 'number' ? ch.patienceDelta : 0,
          money: netMoney,
          rep: Object.keys(repDelta).length > 0 ? repDelta : null
        }
      };
    }

    // ====================== v19: 本周经营小目标 & 一键推荐最稳一对 ======================
    ensureWeeklyGoals(forceReset = false) {
      const s = this.state;
      if (!s) return [];
      const curWeek = Math.floor(((s.day || 1) - 1) / 7) + 1;
      if (!forceReset && s.weeklyGoals && s.weeklyGoals.week === curWeek && Array.isArray(s.weeklyGoals.items) && s.weeklyGoals.items.length > 0) {
        return s.weeklyGoals.items;
      }
      s.weeklyGoals = {
        week: curWeek,
        items: [
          { id: 'goal_dates', label: '安排约会互动', target: 2, progress: 0, done: false, rewardMoney: 120, rewardSkill: { affinity: 2 }, rewardText: '+¥120 · 亲和+2' },
          { id: 'goal_events', label: '处理事件/回访', target: 2, progress: 0, done: false, rewardMoney: 100, rewardRep: { reliable: 3 }, rewardText: '+¥100 · 靠谱+3' },
          { id: 'goal_match', label: '促成交往或成婚', target: 1, progress: 0, done: false, rewardMoney: 260, rewardRep: { prestige: 4 }, rewardText: '+¥260 · 声望+4' }
        ]
      };
      return s.weeklyGoals.items;
    }

    recordMarriageDateGoal(marriage) {
      if(!marriage || marriage.weeklyDateCountedDay===this.state.day)return;
      marriage.weeklyDateCountedDay=this.state.day;
      this.recordWeeklyProgress('goal_dates');
    }

    backfillWeeklyDates() {
      const s=this.state;
      if(s.weeklyDateCreditSchema===1)return;
      s.weeklyDateCreditSchema=1;
      const firstDay=Math.floor((s.day-1)/7)*7+1;
      const dateIndex=(year,month,day)=>year*360+(month-1)*30+day;
      const today=dateIndex(s.year,s.month,s.dayOfMonth);
      const recorded=new Set();
      for(const entry of s.handbook||[]){
        if(entry?.tag!=='约会手账')continue;
        const match=/^第(\d+)年 (\d+)月(\d+)日/.exec(entry.date||'');
        if(!match)continue;
        const absoluteDay=s.day-(today-dateIndex(+match[1],+match[2],+match[3]));
        if(absoluteDay>=firstDay&&absoluteDay<=s.day)recorded.add(entry.id||`${entry.date}|${entry.text}`);
      }
      const recentDating=(s.dating||[]).filter(d=>Number.isFinite(d?.lastDateDay)&&d.lastDateDay>=firstDay&&d.lastDateDay<=s.day).length;
      const oldProgress=this.ensureWeeklyGoals().find(g=>g.id==='goal_dates')?.progress||0;
      const additional=recorded.size+recentDating-oldProgress;
      if(additional>0)this.recordWeeklyProgress('goal_dates',additional,{silent:true});
    }

    recordWeeklyProgress(goalId, amount = 1, {silent=false}={}) {
      if(!silent)window.NeighborContracts?.credit(this,goalId,amount);
      const activity={goal_dates:'dates',goal_match:'matches',goal_events:'events'}[goalId];
      if(activity)window.M3TownEffects?.note(this,activity,amount);
      const items = this.ensureWeeklyGoals(false);
      const item = items.find(g => g.id === goalId);
      if (!item || item.done) return null;
      item.progress = Math.min(item.target, (item.progress || 0) + amount);
      if (item.progress >= item.target) {
        item.done = true;
        if (item.rewardMoney) {
          this.state.money += item.rewardMoney;
          this.state.stats.totalIncome = (this.state.stats.totalIncome || 0) + item.rewardMoney;
        }
        if (item.rewardRep) {
          this.changeReputation(item.rewardRep, `本周经营目标「${item.label}」达成`);
        }
        if (item.rewardSkill) {
          Object.entries(item.rewardSkill).forEach(([k, v]) => {
            this.state.skills[k] = clamp((this.state.skills[k] || 20) + v, 1, 100);
          });
        }
        this.addEventLog('本周目标', `达成「${item.label}」，获赠激励 ${item.rewardText}`, 'general');
        if(!silent)this.emit('toast', { type: 'gold', text: `🎯 本周目标「${item.label}」达成！奖励 ${item.rewardText}` });
        return item;
      }
      return null;
    }

    getWeeklyGoalsSummary() {
      const items = this.ensureWeeklyGoals(false);
      const doneCount = items.filter(g => g.done).length;
      const stats = this.state.stats || {};
      return {
        week: (this.state.weeklyGoals && this.state.weeklyGoals.week) || 1,
        items,
        doneCount,
        totalCount: items.length,
        matchStreak: stats.matchStreak || 0,
        bestStreak: stats.bestStreak || 0
      };
    }

    recommendBestPair(opts = {}) {
      const scan = this.scanTopPairs(opts);
      let step;
      do { step = scan.next(); } while (!step.done);
      return step.value;
    }

    // A fixed side previews alternatives without changing pins, bonds or the save.
    // The right-hand search probes each left candidate only once.
    *scanTopPairs(opts = {}) {
      const {fixedSide,allowFreePair=false,noExOnly=false,pinnedId=null}=opts;
      const pools=this.getMatchboardPools(allowFreePair,pinnedId,false);
      const eligible=p=>this.matchRecommendationEligible(p,noExOnly);
      const left=pools.leftPool.filter(p=>eligible(p)&&(fixedSide!=='left'||p.id===this.state.selectedMaleId));
      const right=pools.singles.filter(p=>eligible(p)&&(fixedSide!=='right'||p.id===this.state.selectedFemaleId));
      const topList=[],visited=new Set();
      const total=left.length*right.length;
      let checked=0;
      for(const a of left){
        for(const b of right){
          if(++checked%128===0)yield {checked,total};
          if((!fixedSide&&visited.has(b.id))||!pools.allows(a,b))continue;
          if(fixedSide&&a.id===this.state.selectedMaleId&&b.id===this.state.selectedFemaleId)continue;
          const ev = this.evaluatePairPeople(a, b, {preview:true});
          if (!ev || ev.restrictedPair || ev.preferenceReason || !ev.maleView || !ev.femaleView) continue;
          const minAcc = Math.min(ev.maleView.total, ev.femaleView.total);
          const avgAcc = (ev.maleView.total + ev.femaleView.total) / 2;
          const compat = this.computeInitialCompatibility ? this.computeInitialCompatibility(a, b, null, false) : 60;
          const score = minAcc * 0.55 + avgAcc * 0.25 + compat * 0.35 + (ev.canNormalMarry ? 18 : 0) + (ev.canStartDating ? 8 : 0);
          if (topList.length === 5 && score <= topList[4].score) continue;
          topList.push({
            maleId: a.id,
            femaleId: b.id,
            male: a,
            female: b,
            maleTotal: Math.round(ev.maleView.total),
            femaleTotal: Math.round(ev.femaleView.total),
            compat: Math.round(compat),
            canNormalMarry: Boolean(ev.canNormalMarry),
            canStartDating:ev.canStartDating,canDate:ev.canDate,
            insightLevel:ev.insightLevel,score
          });
          topList.sort((x,y) => y.score - x.score);
          if (topList.length > 5) topList.pop();
        }
        visited.add(a.id);
      }
      if(fixedSide)return {ok:true,choices:topList};
      if (!topList.length) {
        return { ok: false, msg: '当前暂无符合成年条件的待配对组合' };
      }
      let chosen = topList[0];
      if (opts.cycle && opts.currentPairKey && topList.length > 1) {
        const idx = topList.findIndex(p => `${p.maleId}|${p.femaleId}` === opts.currentPairKey);
        chosen = topList[(idx + 1) % topList.length];
      }
      this.state.selectedMaleId = chosen.maleId;
      this.state.selectedFemaleId = chosen.femaleId;
      this.getOrInitBond(chosen.maleId,chosen.femaleId);
      const tag = chosen.canNormalMarry ? '可直接领证！' : (chosen.compat >= 72 ? '契合极佳' : '潜力组合');
      return {
        ok: true,
        pair: chosen,
        topCount: topList.length,
        msg: `✨ 已选中${opts.cycle ? '高分速配' : '本周最稳一对'}：${chosen.male.name} × ${chosen.female.name}（接受度 ${chosen.maleTotal}/${chosen.femaleTotal} · 预估契合 ${chosen.compat} · ${tag}）`
      };
    }

    selectMatchPreview(row,options) {
      const s=this.state,invalid={ok:false,msg:'会员或筛选条件有变化，请重新推荐。'};
      if(s.n2?.actorId||this.fastForwarding||this.deferBatchSave)return invalid;
      const {male:a,female:b}=row,pools=this.getMatchboardPools(options.allowFreePair,options.pinnedId,false);
      if(!pools.leftPool.includes(a)||!pools.singles.includes(b)||!pools.allows(a,b)||
          (options.fixedSide==='left'?s.selectedMaleId!==a.id:s.selectedFemaleId!==b.id)||
          ![a,b].every(p=>this.matchRecommendationEligible(p,options.noExOnly)))return invalid;
      const ev=this.evaluatePairPeople(a,b,{preview:true});
      if(ev.restrictedPair||ev.preferenceReason)return invalid;
      return this.commitGameplay('match','selectMatchPreview',()=>{
        s.selectedMaleId=a.id;
        s.selectedFemaleId=b.id;
        this.getOrInitBond(a.id,b.id);
        return {ok:true,msg:'已放上牵线板，尚未安排约会。'};
      });
    }

    // ====================== v19: 结婚周年纪念标志与阶梯感谢红包 ======================
    isPoliceJob(job) {
      const list = (window.GAME_CONFIG && window.GAME_CONFIG.POLICE_JOBS) || ['刑警', '社区民警', '交警', '法医', '警务辅警', '警校教官'];
      return Boolean(job && list.includes(job));
    }

    isUnderworldJob(job) {
      const list = (window.GAME_CONFIG && window.GAME_CONFIG.UNDERWORLD_JOBS) || ['黑社会', '社团大哥', '道上混混', '江湖大佬'];
      return Boolean(job && list.includes(job));
    }

    isCelebrityJob(job) {
      const list = (window.GAME_CONFIG && window.GAME_CONFIG.CELEBRITY_JOBS) || ['明星'];
      return Boolean(job && list.includes(job));
    }

    isCelebrityCompatJob(job) {
      const list = (window.GAME_CONFIG && window.GAME_CONFIG.CELEBRITY_COMPAT_JOBS) || ['明星', '金牌经纪人', '导演', '制片人', '律师', '投资人', '私家医生', '顶奢造型师', '独立摄影师', '直播带货主播'];
      return Boolean(job && list.includes(job));
    }

    getCelebrityMarriageProfile(c1, c2) {
      if (!c1 || !c2) return { hasCelebrity: false, isStableCircle: false, badge: '', hint: '' };
      const c1Celeb = this.isCelebrityJob(c1.job);
      const c2Celeb = this.isCelebrityJob(c2.job);
      if (!c1Celeb && !c2Celeb) {
        return { hasCelebrity: false, isStableCircle: false, badge: '', hint: '' };
      }
      const other = c1Celeb ? c2 : c1;
      const isStableCircle = (c1Celeb && c2Celeb) || this.isCelebrityCompatJob(other.job);
      if (isStableCircle) {
        return {
          hasCelebrity: true,
          isStableCircle: true,
          badge: '🌟 圈内强强稳配',
          hint: `双方同属演艺/高端资源圈（${c1.job} × ${c2.job}），能共同应对舆论与行程，婚后契合+12且婚姻极稳！`
        };
      }
      return {
        hasCelebrity: true,
        isStableCircle: false,
        badge: '📸 聚光灯闪离预警',
        hint: `明星（${c1Celeb ? c1.name : c2.name}）与普通职业（${other.job}）婚后极易受狗仔曝光、作息错位与圈层落差冲击，满意度将迅速下滑并触发闪离！建议搭配经纪人/导演/制片人/律师/投资人/私家医生/造型师/明星等圈内稳配职业。`
      };
    }

    isWeddingConflict(a,b) {
      return Boolean(a&&b&&((this.isPoliceJob(a.job)&&this.isUnderworldJob(b.job))||
        (this.isPoliceJob(b.job)&&this.isUnderworldJob(a.job))));
    }

    triggerWeddingArrestIfConflict(c1, c2, opts = {}) {
      if (!c1 || !c2) return null;
      const p1 = this.isPoliceJob(c1.job);
      const u1 = this.isUnderworldJob(c1.job);
      const p2 = this.isPoliceJob(c2.job);
      const u2 = this.isUnderworldJob(c2.job);
      if (!((p1 && u2) || (p2 && u1))) return null;

      const police = p1 ? c1 : c2;
      const suspect = u1 ? c1 : c2;
      const s = this.state;

      // Remove suspect from members / dating / sceneCandidates; keep police in members
      s.members = (s.members || []).filter(m => m.id !== suspect.id);
      if (!s.members.some(m => m.id === police.id)) {
        police.status = 'member';
        s.members.push(police);
      } else {
        police.status = 'member';
      }
      if (opts.datingId) {
        s.dating = (s.dating || []).filter(d => d.id !== opts.datingId);
      } else {
        s.dating = (s.dating || []).filter(d => !(d.male && d.female && ((d.male.id === c1.id && d.female.id === c2.id) || (d.male.id === c2.id && d.female.id === c1.id))));
      }
      Object.keys(s.sceneCandidates || {}).forEach((scId) => {
        s.sceneCandidates[scId] = (s.sceneCandidates[scId] || []).filter(c => c.id !== suspect.id);
      });
      if (s.selectedMaleId === suspect.id) s.selectedMaleId = null;
      if (s.selectedFemaleId === suspect.id) s.selectedFemaleId = null;

      if (!Array.isArray(s.arrestedList)) s.arrestedList = [];
      s.arrestedList.unshift({
        id: suspect.id,
        name: suspect.name,
        job: suspect.job,
        age: suspect.age,
        arrestedBy: police.name,
        policeJob: police.job,
        day: s.day
      });

      const repDelta = -3;
      this.changeReputation({ reliable: repDelta }, `喜堂抓捕乌龙：${police.name}当场带走${suspect.name}`);
      if (!Array.isArray(s.achievements)) s.achievements = [];
      const unlockedAch = !s.achievements.includes('红线变铁铐');
      if (unlockedAch) s.achievements.push('红线变铁铐');

      const title = '🚨 喜堂亮铐 · 当场抓捕';
      const desc = `民政局红地毯刚铺好，${police.name}（${police.job}）核对户籍档案时眼神一凛——眼前的相亲对象「${suspect.name}（${suspect.job}）」竟是协查通报上的重点人员！${police.name}果断亮明证件当场控制局面，原本的喜堂瞬间变成抓捕现场，本场婚姻宣告失败！${unlockedAch ? '（解锁隐藏成就「红线变铁铐」）' : ''}`;
      const deltas = { reliable: repDelta };
      this.addEventLog('喜堂抓捕', `${police.name}（${police.job}）与 ${suspect.name}（${suspect.job}）领证现场触发抓捕，婚姻失败。`, 'crisis');
      this.addHandbook('喜堂亮铐', desc);
      this.saveGame();
      const payload = {
        ok: false,
        arrested: true,
        marriageFailed: true,
        police,
        suspect,
        title,
        desc,
        deltas,
        unlockedAch,
        msg: `🚨 婚姻失败！${police.name}在领证现场将${suspect.name}当场抓捕归案！`
      };
      this.emit('wedding_arrest', payload);
      return payload;
    }

    getInternationalMarriageProfile(c1, c2) {
      if (!c1 || !c2) return { isInternational: false, hasFaithDiff: false, sameFaith: false, compatDelta: 0, badge: '', hint: '', faith1: '无宗教信仰', faith2: '无宗教信仰' };
      const f1 = c1.faith || '无宗教信仰';
      const f2 = c2.faith || '无宗教信仰';
      const isInternational = Boolean(c1.isForeign || c2.isForeign);
      const hasFaithDiff = f1 !== f2;
      const sameFaith = !hasFaithDiff;
      if (!isInternational && !hasFaithDiff) {
        return { isInternational: false, hasFaithDiff: false, sameFaith: true, compatDelta: 0, badge: '', hint: '', faith1: f1, faith2: f2 };
      }
      if (sameFaith) {
        return {
          isInternational,
          hasFaithDiff: false,
          sameFaith: true,
          compatDelta: 4,
          faith1: f1,
          faith2: f2,
          badge: '🌍 跨国缘分 · 信仰同频',
          hint: `虽有跨国文化背景差异（${c1.nationality || '本地'} × ${c2.nationality || '本地'}），但双方信仰一致（${f1}），契合度额外 +4！`
        };
      }
      return {
        isInternational: true,
        hasFaithDiff: true,
        sameFaith: false,
        compatDelta: -5,
        faith1: f1,
        faith2: f2,
        badge: '🌍 跨国婚姻 · 文化与信仰磨合',
        hint: `双方存在文化与信仰差异（${f1} vs ${f2}），初期契合度 -5；婚后将触发饮食、节日、育儿与家庭观念磨合事件，互相尊重可升温，冷漠强迫则易致离婚。`
      };
    }

    sandboxSpawnInternational(opts = {}) {
      const count = Math.max(1, Math.min(4, Number(opts.count) || 1));
      const spawned = [];
      for (let i = 0; i < count; i++) {
        let g = opts.gender;
        if (opts.bothGenders) g = (i % 2 === 0) ? 'F' : 'M';
        const ch = this.generateRandomCharacter('intl_district', {
          forceRandom: true,
          forceInternational: true,
          gender: g,
          ethnicityTag: opts.ethnicityTag || '',
          faith: opts.faith || ''
        });
        ch.age = Math.max(18, ch.gender === 'F' ? Math.min(58, ch.age || 28) : (ch.age || 28));
        ch.status = 'single';
        ch.greeted = true;
        ch.knownMainTrait = true;
        window.PortraitEngine.resolveLook(ch, { force: true });
        this.state.members.unshift(ch);
        spawned.push(ch);
      }
      this.saveGame();
      this.emit('update', this.state);
      const summary = spawned.map(c => `${c.name}(${c.nationality}·${c.ethnicityTag}·${c.faith})`).join('、');
      return { ok: true, chars: spawned, char: spawned[0], msg: `🌍 已刷出国际友人：${summary}` };
    }

    sandboxQuickIntlMarriage() {
      const s = this.state;
      const singles = (s.members || []).filter(m => m.status === 'single' && (m.age || 0) >= 18);
      let foreign = singles.find(m => m.isForeign);
      if (!foreign) {
        foreign = this.sandboxSpawnInternational({ count: 1 }).char;
      }
      const needGender = foreign.gender === 'F' ? 'M' : 'F';
      let local = singles.find(m => !m.isForeign && m.gender === needGender && !this.isPoliceJob(m.job) && !this.isUnderworldJob(m.job));
      if (!local) {
        local = this.generateRandomCharacter('park', { forceRandom: true, gender: needGender });
        local.age = Math.max(22, local.gender === 'F' ? Math.min(55, local.age || 28) : (local.age || 28));
        local.isForeign = false;
        local.nationality = '本地';
        local.ethnicityTag = '本地';
        local.faith = '无宗教信仰';
        local.status = 'single';
        local.greeted = true;
        local.knownMainTrait = true;
        s.members.unshift(local);
      }
      const male = foreign.gender === 'M' ? foreign : local;
      const female = foreign.gender === 'F' ? foreign : local;
      const pairKey = `${male.id}|${female.id}`;
      s.pairBonds[pairKey] = Object.assign(s.pairBonds[pairKey] || {}, { dates: 3, positiveDates: 3, bonusA: 45, forceVal: 100 });
      const res = this.finalizeMarriage(male.id, female.id, true);
      if (res && res.ok) {
        return { ok: true, marriage: res.marriage, msg: `💍 已一键结成跨国婚姻：${male.name}（${male.nationality || '本地'}·${male.faith || '无宗教信仰'}）× ${female.name}（${female.nationality || '本地'}·${female.faith || '无宗教信仰'}）！` };
      }
      return res || { ok: false, msg: '跨国婚姻撮合失败' };
    }

    sandboxAdvanceMarriageYears(years = 1) {
      const s = this.state;
      const active = (s.marriages || []).filter(m => !this.isMarriageArchived(m));
      if (!active.length) return { ok: false, msg: '当前没有活跃已婚家庭，请先撮合一对夫妻' };
      const addM = Math.max(1, Number(years) || 1) * 12;
      active.forEach((m) => {
        m.monthsMarried = (m.monthsMarried || 0) + addM;
        const yNow = Math.floor(m.monthsMarried / 12);
        if (yNow >= 1 && yNow > (m.lastCelebratedAnniversary || 0)) {
          m.pendingAnniversary = yNow;
        }
      });
      this.saveGame();
      this.emit('update', s);
      return { ok: true, count: active.length, msg: `🎂 已为 ${active.length} 对已婚家庭快进婚龄 +${years} 年，可立即在已婚墙领取周年纪念红包！` };
    }

    sandboxClearArrestedList() {
      const prev = (this.state.arrestedList || []).length;
      this.state.arrestedList = [];
      this.saveGame();
      this.emit('update', this.state);
      return { ok: true, cleared: prev, msg: prev > 0 ? `🧹 已清空 ${prev} 条喜堂抓捕档案，可重新测试警匪婚礼！` : '抓捕档案当前已为空' };
    }

    sandboxUnlockAllAchievements() {
      const s = this.state;
      const cfg = window.GAME_CONFIG;
      if (!Array.isArray(s.achievements)) s.achievements = [];
      const baseList = [
        'first_deal', 'ten_deals', 'master_matchmaker', 'warm_heart', 'new_leaf',
        '红线变铁铐', 'intl_bridge', 'golden_wedding'
      ];
      (cfg.ACHIEVEMENTS || []).forEach(a => { if (a && a.id) baseList.push(a.id); });
      let added = 0;
      baseList.forEach((id) => {
        if (!s.achievements.includes(id)) {
          s.achievements.push(id);
          added++;
        }
      });
      this.saveGame();
      this.emit('update', s);
      return { ok: true, added, total: s.achievements.length, msg: `🏆 已一键解锁全部成就（本次新增 ${added} 项，累计 ${s.achievements.length} 项）！` };
    }

    sandboxSetAllSunny() {
      this.state.weather = 'sunny';
      if (this.refreshHeadline) this.refreshHeadline();
      this.saveGame();
      this.emit('update', this.state);
      return { ok: true, weather: 'sunny', msg: '☀️ 全城街景已切换至晴空万里！' };
    }

    sandboxRestoreAllMembers() {
      const list = (this.state.members || []);
      if (!list.length) return { ok: false, msg: '当前在册会员库为空，请先刷出会员' };
      list.forEach((m) => {
        m.patience = 100;
        m.trust = 100;
        m.willingness = 100;
        m.knownMainTrait = true;
        m.knownHiddenTrait = true;
      });
      this.saveGame();
      this.emit('update', this.state);
      return { ok: true, count: list.length, msg: `✨ 已补满全部 ${list.length} 位在册会员的耐心、信任与相亲意愿（全100）！` };
    }

    getAnniversaryMilestoneName(years) {
      const y = Math.floor(Number(years) || 0);
      const map = {
        1: '纸婚', 2: '棉婚', 3: '皮婚', 4: '丝婚', 5: '木婚',
        6: '铁婚', 7: '铜婚', 8: '陶婚', 9: '柳婚', 10: '锡婚',
        15: '水晶婚', 20: '瓷婚', 25: '银婚', 30: '珍珠婚', 50: '金婚'
      };
      return map[y] || `${y}周年`;
    }

    computeAnniversaryRedEnvelope(m, yearsInput = null) {
      const years = Math.max(1, Math.floor(Number(yearsInput != null ? yearsInput : Math.floor((Number(m && m.monthsMarried) || 0) / 12)) || 1));
      let base = 100 + years * 90;
      if (years >= 5) base += 130;
      if (years >= 10) base += 420;
      if (years >= 15) base += 600;
      if (years >= 20) base += 800;
      if (years >= 25) base += 1100;
      if (years >= 30) base += 1200;
      if (years >= 50) base += 4500;
      const wA = (m && m.male && m.male.wealthTier) || 2;
      const wB = (m && m.female && m.female.wealthTier) || 2;
      const wAvg = (wA + wB) / 2;
      const mult = wAvg >= 3.5 ? 1.5 : (wAvg >= 2.5 ? 1.2 : 1.0);
      return Math.round((base * mult) / 10) * 10;
    }

    getMarriageAnniversaryInfo(m) {
      if (!m) return { yearsMarried: 0, milestoneName: '', badgeText: '', pendingYear: 0, redEnvelope: 0 };
      const months = Math.max(0, Number(m.monthsMarried) || 0);
      const yearsMarried = Math.floor(months / 12);
      const milestoneName = yearsMarried >= 1 ? this.getAnniversaryMilestoneName(yearsMarried) : '';
      const isArch = this.isMarriageArchived ? this.isMarriageArchived(m) : false;
      const pendingYear = (!isArch && Number(m.pendingAnniversary) > 0) ? Math.floor(Number(m.pendingAnniversary)) : 0;
      const targetYear = pendingYear || Math.max(1, yearsMarried);
      const redEnvelope = yearsMarried >= 1 || pendingYear >= 1 ? this.computeAnniversaryRedEnvelope(m, targetYear) : 0;
      return {
        yearsMarried,
        milestoneName,
        badgeText: yearsMarried >= 1 ? `🎉 结婚${yearsMarried}周年 · ${milestoneName}` : '',
        pendingYear,
        redEnvelope
      };
    }

    celebrateAnniversary(marriageId) {
      const m = (this.state.marriages || []).find(x => x.id === marriageId);
      if (!m) return { ok: false, msg: '未找到该夫妻档案' };
      if (this.isMarriageArchived(m)) return { ok: false, msg: '该夫妻已封存，无需再办周年庆贺' };
      const info = this.getMarriageAnniversaryInfo(m);
      const years = info.pendingYear || info.yearsMarried;
      if (years < 1) return { ok: false, msg: '结婚满 1 年后才可举办周年纪念哦' };
      if (years <= (m.lastCelebratedAnniversary || 0) && !info.pendingYear) {
        return { ok: false, msg: `第 ${years} 周年已经庆贺过啦，等明年满周年再来吧！` };
      }

      const milestone = this.getAnniversaryMilestoneName(years);
      const redEnvelope = this.computeAnniversaryRedEnvelope(m, years);
      this.state.money += redEnvelope;
      this.state.stats.totalIncome = (this.state.stats.totalIncome || 0) + redEnvelope;

      const satDelta = 8;
      const compDelta = 4;
      const patDelta = 10;
      m.satisfaction = clamp((m.satisfaction || 60) + satDelta, 0, 100);
      m.compatibility = clamp((m.compatibility || 60) + compDelta, 5, 100);
      this.ensureMarriagePatience(m);
      m.spousePatience.male = clamp(m.spousePatience.male + patDelta, 0, 100);
      m.spousePatience.female = clamp(m.spousePatience.female + patDelta, 0, 100);

      const repDelta = {
        reliable: 2 + (years >= 5 ? 2 : 0),
        prestige: 2 + (years >= 10 ? 4 : 0),
        conscience: 2
      };
      this.changeReputation(repDelta, `${m.male.name}与${m.female.name}结婚${years}周年「${milestone}」庆贺`);
      m.lastCelebratedAnniversary = years;
      m.pendingAnniversary = 0;

      if (years >= 5) {
        this.unlockAchievement('long_love_5', '五年木婚见证人', '见证一对亲手撮合的夫妻携手走过 5 周年木婚！');
      }
      if (years >= 10) {
        this.unlockAchievement('long_love_10', '十年锡婚金招牌', '见证一对夫妻恩爱满 10 周年锡婚，收获丰厚感谢大红包！');
      }

      const title = `🎂 结婚 ${years} 周年 · ${milestone}庆典`;
      const desc = `时光荏苒，当年你亲手牵线的<strong>${m.male.name}</strong>与<strong>${m.female.name}</strong>已经携手走过整整 <strong>${years} 年（${milestone}）</strong>！夫妻俩特地拎着喜糖与一封厚实的感恩大红包登门致谢：「多亏当年红娘慧眼牵线，这 <strong>¥${redEnvelope.toLocaleString()}</strong> 谢媒周年红包请一定收下！」`;
      this.addEventLog('周年庆贺', `${m.male.name} 与 ${m.female.name} 共庆结婚 ${years} 周年（${milestone}），回赠红娘感谢红包 +¥${redEnvelope}`, 'festival');
      this.addHandbook('周年喜报', `${m.male.name}与${m.female.name}喜迎结婚${years}周年「${milestone}」，送来感恩红包 +¥${redEnvelope}！`);
      this.recordWeeklyProgress('goal_events', 1);
      this.saveGame();
      return {
        ok: true,
        marriage: m,
        years,
        milestone,
        redEnvelope,
        title,
        desc,
        deltas: { sat: satDelta, comp: compDelta, pat: patDelta, money: redEnvelope, rep: repDelta }
      };
    }

    // ====================== 事务所经营、扩建、招聘、专场活动 ======================
    upgradeShop() {
      const nextTier = window.GAME_CONFIG.SHOP_TIERS[this.state.shopTier];
      if (!nextTier) return { ok: false, msg: '已是最高等级临江红线总馆' };
      if (this.state.level < nextTier.reqLevel) return { ok: false, msg: `需红娘等级 Lv.${nextTier.reqLevel}` };
      if (this.getTotalReputation() < nextTier.reqRep) return { ok: false, msg: `需总口碑达到 ${nextTier.reqRep}` };
      if (this.state.money < nextTier.upgradeCost) return { ok: false, msg: `扩建资金不足 ¥${nextTier.upgradeCost}` };

      this.state.money -= nextTier.upgradeCost;
      this.state.stats.totalExpense += nextTier.upgradeCost;
      this.state.shopTier = nextTier.level;
      this.changeReputation({ prestige: 8, reliable: 4 }, `事务所乔迁升级为「${nextTier.name}」`);
      this.addHandbook('门面扩建', `鞭炮齐鸣！红线事务所正式升级为「${nextTier.name}」，室内焕然一新！`);
      this.saveGame();
      this.emit('shop_upgraded', nextTier);
      return { ok: true, tier: nextTier };
    }

    hireStaff(roleId) {
      if (this.state.staff.includes(roleId)) return { ok: false, msg: '该岗位已在职' };
      const role = window.GAME_CONFIG.STAFF_ROLES.find(r => r.id === roleId);
      if (!role) return { ok: false, msg: '岗位不存在' };
      if (this.state.shopTier < role.reqShop) return { ok: false, msg: `需先扩建至第 ${role.reqShop} 级门面` };
      if (this.state.money < role.hireCost) return { ok: false, msg: `安家签约费不足 ¥${role.hireCost}` };

      this.state.money -= role.hireCost;
      this.state.stats.totalExpense += role.hireCost;
      this.state.staff.push(roleId);
      if (this.state.staff.length >= 4) {
        this.unlockAchievement('dream_team', '红线梦之队', '同时聘用 4 位及以上专业助手协同经营红线事务所');
      }
      this.addHandbook('招兵买马', `聘请了「${role.name}」加入红线事务所团队！`);
      this.saveGame();
      this.emit('staff_hired', role);
      return { ok: true, role };
    }

    hasStaff(roleId) {
      return Boolean(this.state && Array.isArray(this.state.staff) && this.state.staff.includes(roleId));
    }

    fireStaff(roleId) {
      const idx = this.state.staff.indexOf(roleId);
      if (idx === -1) return { ok: false, msg: '该助手当前未在职' };
      const role = window.GAME_CONFIG.STAFF_ROLES.find(r => r.id === roleId);
      this.state.staff.splice(idx, 1);
      this.addHandbook('团队调整', `与「${role ? role.name : roleId}」结算完当期合作，已体面离岗。`);
      this.saveGame();
      this.emit('staff_fired', role || { id: roleId });
      return { ok: true, role, msg: `已解雇「${role ? role.name : roleId}」，次月起不再扣发其月薪` };
    }

    togglePausedOrders(forceVal) {
      if(this.state.n2?.actorId)return {ok:false,msg:'只有红娘能调整营业状态。'};
      const next = typeof forceVal === 'boolean' ? forceVal : !this.state.pausedOrders;
      return this.commitGameplay('order','togglePausedOrders',()=>{
        this.state.pausedOrders = next;
        if (next) {
          this.state.headline = '【门店公告】红线事务所暂挂「暂停接单」牌，这段时间专心服务好在库老会员！';
        } else {
          this.state.headline = '【门店公告】红线事务所恢复正常营业接单，欢迎临江县单身街坊登门问姻缘！';
        }
        this.saveGame();
        this.emit('paused_orders_changed', { pausedOrders: next });
        return {
          ok: true,
          pausedOrders: next,
          msg: next ? '已开启「暂停接单」：暂停自动上门新客与招新活动，专心服务现有会员' : '已恢复「营业接单中」：新客上门与招新活动恢复正常'
        };
      });
    }

    refundMember(charId, mode = 'full') {
      const idx = this.state.members.findIndex(m => m.id === charId);
      if (idx === -1) return { ok: false, msg: '未找到该在库单身会员' };
      const ch = this.state.members[idx];
      const baseFee = (typeof ch.paidRegFee === 'number' && ch.paidRegFee > 0) ? ch.paidRegFee : (this.state.regFee || 99);
      const isFull = mode === 'full';
      const refundAmt = isFull ? baseFee : Math.round(baseFee * 0.6);

      if (this.state.money < refundAmt) {
        return { ok: false, msg: `店内现金不足（需退 ¥${refundAmt}，当前余额 ¥${this.state.money}），暂无法办理退费` };
      }

      this.state.money -= refundAmt;
      this.state.stats.totalExpense += refundAmt;
      this.state.stats.refunds = (this.state.stats.refunds || 0) + 1;
      if (isFull) this.state.stats.fullRefunds = (this.state.stats.fullRefunds || 0) + 1;
      this.state.stats.refundAmount = (this.state.stats.refundAmount || 0) + refundAmt;

      this.state.members.splice(idx, 1);

      // 清理牵线选中槽位与 pairBonds，防止残留悬空引用
      Object.keys(this.state.pairBonds || {}).forEach((k) => {
        if (k.startsWith(ch.id + '|') || k.endsWith('|' + ch.id)) delete this.state.pairBonds[k];
      });
      if (this.state.selectedMaleId === ch.id) {
        const nextM = this.state.members.find(m => m.status === 'single' && m.gender === 'M');
        this.state.selectedMaleId = nextM ? nextM.id : null;
      }
      if (this.state.selectedFemaleId === ch.id) {
        const nextF = this.state.members.find(m => m.status === 'single' && m.gender === 'F');
        this.state.selectedFemaleId = nextF ? nextF.id : null;
      }

      if (isFull) {
        this.changeReputation({ conscience: 3, reliable: 2 }, `全额体面退还${ch.name}建档费 ¥${refundAmt}`);
        this.addHandbook('体面退费', `为 ${ch.name} 办理了全额退费退会（退 ¥${refundAmt}），对方连声道谢夸店里敞亮（良心+3、靠谱+2）。`);
        if (this.state.stats.fullRefunds >= 2) {
          this.unlockAchievement('fair_refund', '体面退费良商', '累计完成 2 次及以上全额体面退费，赢得临江县街坊好口碑');
        }
      } else {
        this.changeReputation({ reliable: -1 }, `与${ch.name}协商折算退费 ¥${refundAmt}`);
        this.addHandbook('协商退费', `与 ${ch.name} 协商扣除建档工本后折算退费 60%（退 ¥${refundAmt}），和平退会（靠谱-1）。`);
      }

      this.saveGame();
      this.emit('member_refunded', { char: ch, mode, refundAmt });
      return {
        ok: true,
        mode,
        refundAmt,
        charName: ch.name,
        msg: isFull
          ? `已为 ${ch.name} 全额体面退费 ¥${refundAmt}（良心+3、靠谱+2）`
          : `已为 ${ch.name} 协商折算退费 ¥${refundAmt}（60%，靠谱-1）`
      };
    }

    getMonthlyCashflowSummary() {
      const s = this.state;
      const tierObj = window.GAME_CONFIG.SHOP_TIERS[(s.shopTier || 1) - 1] || { rent: 800 };
      let staffWages = 0;
      (s.staff || []).forEach((sid) => {
        const role = window.GAME_CONFIG.STAFF_ROLES.find(r => r.id === sid);
        if (role) staffWages += role.salary;
      });
      return {
        rent: tierObj.rent,
        staffWages,
        staffCount: (s.staff || []).length,
        totalMonthlyFixed: tierObj.rent + staffWages,
        totalIncome: s.stats.totalIncome || 0,
        totalExpense: s.stats.totalExpense || 0,
        refunds: s.stats.refunds || 0,
        refundAmount: s.stats.refundAmount || 0
      };
    }

    signAlliance(allyId) {
      if (this.state.alliances.includes(allyId)) return { ok: false, msg: '已达成联盟合作' };
      const al = window.GAME_CONFIG.ALLIANCES.find(a => a.id === allyId);
      if (!al) return { ok: false, msg: '未知商户' };
      if (this.state.level < al.reqLevel) return { ok: false, msg: `需红娘等级 Lv.${al.reqLevel}` };
      if (this.state.money < al.cost) return { ok: false, msg: `合作签约金不足 ¥${al.cost}` };

      this.state.money -= al.cost;
      this.state.stats.totalExpense += al.cost;
      this.state.alliances.push(allyId);
      this.changeReputation({ prestige: 5 }, `与「${al.name}」结成异业红线联盟`);
      this.addHandbook('异业结盟', `与「${al.name}」正式挂牌合作：${al.desc}。`);
      this.saveGame();
      return { ok: true, alliance: al };
    }

    addEventLog(tag, text, category = 'general') {
      if (!Array.isArray(this.state.eventLog)) this.state.eventLog = [];
      const s = this.state;
      this.state.eventLog.unshift({
        id: 'evl_' + (this.uid++),
        date: `第${s.year}年${s.month}月${s.dayOfMonth || s.day || 1}日`,
        tag,
        text,
        category
      });
      if (this.state.eventLog.length > 40) {
        this.state.eventLog.length = 40;
      }
    }

    tryTriggerHiddenIdentity(charId, force = false) {
      const ch = this.state.members.find(m => m.id === charId);
      if (!ch || ch.hiddenIdentity) return null;
      const pool = window.GAME_CONFIG.HIDDEN_IDENTITY_EVENTS || [];
      if (pool.length === 0) return null;
      if (!force && Math.random() > 0.24) return null;
      // Pick context-fitting identity event
      let candidates = pool;
      if (ch.isRareOccupation) {
        const nl = pool.find(e => e.id === 'id_nightlife_reformed');
        if (nl) candidates = [nl, ...pool];
      }
      const ev = pick(candidates);
      this.emit('identity_reveal', { char: ch, event: ev });
      return { char: ch, event: ev };
    }

    resolveHiddenIdentity(charId, eventId, choiceIdx = 0) {
      const ch = this.state.members.find(m => m.id === charId);
      const ev = (window.GAME_CONFIG.HIDDEN_IDENTITY_EVENTS || []).find(e => e.id === eventId);
      if (!ch || !ev) return { ok: false, msg: '事件不存在' };
      const choice = ev.choices[choiceIdx] || ev.choices[0];

      ch.hiddenIdentity = {
        id: ev.id,
        badge: ev.badge,
        title: ev.title,
        summary: choice.note
      };
      if (choice.wealthBoost) {
        ch.wealthTier = clamp((ch.wealthTier || 1) + choice.wealthBoost, 0, 4);
      }
      if (choice.trustDelta) {
        ch.trust = clamp((ch.trust || 50) + choice.trustDelta, 0, 100);
      }
      if (choice.patienceDelta) {
        ch.patience = clamp((ch.patience || 60) + choice.patienceDelta, 0, 100);
      }
      if (choice.charmTag) {
        ch.charmTags = Array.isArray(ch.charmTags) ? ch.charmTags : [];
        if (!ch.charmTags.includes(choice.charmTag)) ch.charmTags.push(choice.charmTag);
      }

      const repDelta = {};
      if (choice.conscienceDelta) repDelta.conscience = choice.conscienceDelta;
      if (choice.discreetDelta) repDelta.discreet = choice.discreetDelta;
      if (choice.reliableDelta) repDelta.reliable = choice.reliableDelta;
      if (choice.prestigeDelta) repDelta.prestige = choice.prestigeDelta;
      if (Object.keys(repDelta).length > 0) {
        this.changeReputation(repDelta, `妥善处理${ch.name}「${ev.badge}」隐藏身份`);
      }

      this.state.stats.identitiesRevealed = (this.state.stats.identitiesRevealed || 0) + 1;
      this.addEventLog('身份反转', `${ch.name} 揭晓隐藏身份【${ev.badge}】：${choice.note}`, 'identity');
      this.addHandbook('隐藏身份', `${ch.name} 吐露了「${ev.badge}」的隐藏过往：${choice.note}`);
      if (this.state.stats.identitiesRevealed >= 2) {
        this.unlockAchievement('truth_keeper', '真相守门人', '累计见证并妥善处理 2 起及以上会员隐藏身份反转事件');
      }
      this.saveGame();
      return { ok: true, char: ch, note: choice.note, badge: ev.badge };
    }

    countUnrevealedMembers() {
      return (this.state.members || []).filter(m => !m.knownMainTrait || !m.knownWealthSub || !m.unlockedHidden || m.needsVerify).length;
    }

    revealAllMembersInfo(cost = 100) {
      const targets = (this.state.members || []).filter(m => !m.knownMainTrait || !m.knownWealthSub || !m.unlockedHidden || m.needsVerify);
      if (targets.length === 0) {
        return { ok: false, count: 0, msg: '当前在册会员信息已全部摸底，无需重复付费' };
      }
      if (this.state.money < cost) {
        return { ok: false, count: 0, msg: `资金不足，一键摸底需 ¥${cost}` };
      }
      this.state.money -= cost;
      this.state.stats.totalExpense += cost;
      targets.forEach((m) => {
        m.knownMainTrait = true;
        m.knownWealthSub = true;
        m.unlockedHidden = true;
        m.needsVerify = false;
      });
      this.state.stats.intelSweeps = (this.state.stats.intelSweeps || 0) + 1;
      this.addEventLog('全员摸底', `花费 ¥${cost} 完成全员背景摸底，新解锁 ${targets.length} 位会员的性格、家底与隐藏心事`, 'identity');
      this.addHandbook('全员摸底', `花费 ¥${cost} 托县城熟人网完成全员摸底，新摸清 ${targets.length} 位在册会员的全部心事与底细！`);
      this.checkCareerAchievements();
      this.saveGame();
      this.emit('members_revealed', { count: targets.length, cost });
      return {
        ok: true,
        count: targets.length,
        cost,
        msg: `已花费 ¥${cost} 完成全员摸底，新解锁 ${targets.length} 位会员的性格、家底与隐藏心事！`
      };
    }

    toggleStarMember(charId) {
      const ch = this.state.members.find(m => m.id === charId);
      if (!ch) return { ok: false, msg: '未找到该会员' };
      ch.starred = !ch.starred;
      if (!this.saveGame()) {
        ch.starred = !ch.starred;
        return {ok:false,msg:'星标未能保存，已撤销改动。'};
      }
      this.emit('member_starred', { id: charId, starred: ch.starred });
      return { ok: true, starred: ch.starred, name: ch.name };
    }

    getDailyFocusItems() {
      const s = this.state;
      const items = [];
      const lowPatience = (s.members || []).filter(m => (m.patience || 0) <= 38);
      if (lowPatience.length > 0) {
        items.push({
          id: 'low_patience',
          tone: 'warn',
          icon: '⏳',
          label: `低耐心待安抚 ${lowPatience.length}人`,
          tab: 'dossiers',
          filter: 'all',
          sort: 'patience_asc'
        });
      }
      const babyGiftDue = (s.marriages || []).filter(m => Array.isArray(m.children) && m.children.some(c => !c.gifted));
      if (babyGiftDue.length > 0) {
        items.push({
          id: 'baby_gift',
          tone: 'jade',
          icon: '🍼',
          label: `新添宝宝待送礼 ${babyGiftDue.length}户`,
          tab: 'marriages'
        });
      }
      const needsRevisit = (s.marriages || []).filter(m => (m.satisfaction || 0) <= 45 || (m.forced && !m.warmedSuccess));
      if (needsRevisit.length > 0) {
        items.push({
          id: 'needs_revisit',
          tone: 'danger',
          icon: '📞',
          label: `待回访关怀 ${needsRevisit.length}户`,
          tab: 'marriages'
        });
      }
      const coms = (s.commissions || []).filter(c => (c.daysLeft || 0) > 0);
      if (coms.length > 0) {
        const minDays = Math.min(...coms.map(c => c.daysLeft));
        items.push({
          id: 'urgent_commission',
          tone: minDays <= 2 ? 'danger' : 'gold',
          icon: '📌',
          label: `本周急单 ${coms.length}笔（剩${minDays}天）`,
          tab: 'manage'
        });
      }
      const pregnantCare = (s.members || []).filter(m => Boolean(m.isUnmarriedPregnant));
      if (pregnantCare.length > 0) {
        items.push({
          id: 'pregnant_care',
          tone: 'gold',
          icon: '🤍',
          label: `准妈妈重点关照 ${pregnantCare.length}人`,
          tab: 'dossiers',
          filter: 'pregnant'
        });
      }
      const starred = (s.members || []).filter(m => Boolean(m.starred));
      if (starred.length > 0) {
        items.push({
          id: 'starred_vip',
          tone: 'gold',
          icon: '★',
          label: `星标重点跟进 ${starred.length}人`,
          tab: 'dossiers',
          filter: 'starred'
        });
      }
      return items;
    }

    dailyTodoBatchTargets(data) {
      const eligible=new Set((this.state.marriages||[]).filter(m=>m&&!this.isMarriageArchived(m)&&
        !window.MarriageReconciliation?.pending(this,m)).map(m=>m.id));
      return [...new Map((data?.filteredItems||[]).filter(item=>item.actionType==='revisit'&&eligible.has(item.targetId))
        .map(item=>[item.targetId,item])).values()];
    }

    processDailyTodoBatch(opts={}) {
      const data=this.getDailyTodoData(opts),targets=this.dailyTodoBatchTargets(data);
      const handled=new Set(),failure=[];
      for(const item of targets){
        const result=this.revisitCouple(item.targetId,'phone');
        if(result.ok)handled.add(item.targetId);
        else failure.push(result.msg);
      }
      const remaining=data.filteredItems.filter(item=>item.actionType!=='revisit'||!handled.has(item.targetId)).length;
      return {done:handled.size,failed:failure.length,remaining};
    }

    // The board and the full task list share their membership rules. The board
    // only needs counts and never creates old saves' missing patience fields.
    agencyQueues({readOnly=false}={}) {
      const s=this.state,ymKey=s.year+'-'+s.month;
      const members=Array.isArray(s.members)?s.members:[];
      const marriages=Array.isArray(s.marriages)?s.marriages:[];
      const orders=Array.isArray(s.commissions)?s.commissions:[];
      const couples=[];
      for(const pair of marriages){
        if(!pair?.male||!pair?.female)continue;
        const sp=this.ensureMarriagePatience(readOnly?
          {...pair,spousePatience:pair.spousePatience&&{...pair.spousePatience}}:pair);
        for(const role of ['male','female']){
          if(sp[role]<40)couples.push({pair,role,value:sp[role]});
        }
      }
      return {
        couples,
        patience:members.filter(m=>(m.patience||0)<=38),
        inquiries:members.filter(m=>!m.knownMainTrait||!m.knownWealthSub||!m.unlockedHidden||m.needsVerify),
        visits:marriages.filter(m=>m&&m.lastRevisit!==ymKey),
        orders:orders.filter(c=>c&&c.daysLeft>0)
      };
    }

    agencyToday() {
      const {couples,patience,inquiries,visits,orders}=this.agencyQueues({readOnly:true});
      const attention=couples.length+patience.length;
      const choices=[
        {id:'low_patience',label:'待安抚',count:attention,
          urgent:patience.some(p=>Math.round(p.patience||0)<=20)||couples.some(row=>row.value<25)},
        {id:'urgent_commission',label:'急单',count:orders.length,urgent:orders.some(c=>c.daysLeft<=2)},
        {id:'revisit',label:'待回访',count:visits.length,
          urgent:visits.some(m=>Math.round(m.satisfaction||0)<=45||m.forced&&!m.warmedSuccess)},
        {id:'unrevealed',label:'待摸底',count:inquiries.length}
      ];
      return {choices,next:choices.find(c=>c.urgent)||choices.find(c=>c.count)||null};
    }

    getDailyTodoData(opts = {}) {
      const s = this.state;
      const category = opts.category || 'all';
      const rawQuery = (opts.query || '').trim().toLowerCase();
      const ymKey = `${s.year}-${s.month}`;
      const members = Array.isArray(s.members) ? s.members : [];
      const marriages = Array.isArray(s.marriages) ? s.marriages : [];
      const queues=this.agencyQueues();

      const items = [];

      // 1. 待安抚（低耐心会员）
      queues.patience
        .sort((a, b) => (a.patience || 0) - (b.patience || 0))
        .forEach((m) => {
          const pat = Math.round(m.patience || 0);
          const urgent = pat <= 20;
          items.push({
            uid: `low_patience:${m.id}`,
            category: 'low_patience',
            categoryLabel: '待安抚',
            tone: urgent ? 'danger' : 'warn',
            icon: '⏳',
            title: `${m.name}（${m.age}岁·${m.job || '会员'}）`,
            reason: urgent ? `耐心仅 ${pat} · 急需安抚` : `耐心 ${pat} · 情绪偏焦躁`,
            targetKind: 'member',
            targetTab: 'dossiers',
            actionType: 'cheer',
            actionLabel: '去安抚',
            secondaryActionType: 'profile',
            secondaryActionLabel: '看资料',
            targetId: m.id,
            priority: urgent ? 10 : 20,
            searchText: `${m.name} ${m.job || ''} ${m.district || ''} 待安抚 低耐心 耐心${pat}`.toLowerCase()
          });
        });

      // 1.5 已婚伴侣婚姻忍耐度告急（<40，点此直接打开婚后谈心开解）
      for(const {pair:m,role:rKey,value:val} of queues.couples){
        const person = m[rKey];
        const st = this.getSpousePatienceStatus(val, m.spouseGrievance && m.spouseGrievance[rKey]);
        items.push({
          uid: `married_patience:${m.id}:${rKey}`,
          category: 'low_patience',
          categoryLabel: '待安抚',
          tone: val < 25 ? 'danger' : 'warn',
          icon: st.icon,
          title: `${person.name}（已婚·${m.male.name}&${m.female.name}）`,
          reason: `婚姻忍耐度仅 ${val}/100 · ${st.label}`,
          targetKind: 'marriage',
          targetTab: 'marriages',
          targetRole: rKey,
          actionType: 'chat_secret',
          actionLabel: '去开解',
          secondaryActionType: 'marriage_tab',
          secondaryActionLabel: '定位家庭',
          targetId: m.id,
          priority: val < 25 ? 9 : 19,
          searchText: `${person.name} ${m.male.name} ${m.female.name} 忍耐度 委屈 开解 待安抚 婚后`.toLowerCase()
        });
      }

      // 2. 待摸底（未解锁心事/性格/家底或待核验）
      queues.inquiries
        .forEach((m) => {
          const tags = [];
          if (m.needsVerify) tags.push('待核验');
          if (!m.unlockedHidden) tags.push('心事未解');
          if (!m.knownMainTrait) tags.push('性格待摸');
          if (!m.knownWealthSub) tags.push('家底待核');
          items.push({
            uid: `unrevealed:${m.id}`,
            category: 'unrevealed',
            categoryLabel: '待摸底',
            tone: m.needsVerify ? 'warn' : 'indigo',
            icon: '🔍',
            title: `${m.name}（${m.age}岁·${m.job || '会员'}）`,
            reason: tags.slice(0, 2).join(' · ') || '背景待摸底',
            targetKind: 'member',
            targetTab: 'dossiers',
            actionType: 'tea_verify',
            actionLabel: '摸底',
            secondaryActionType: 'profile',
            secondaryActionLabel: '看资料',
            targetId: m.id,
            priority: m.needsVerify ? 24 : 45,
            searchText: `${m.name} ${m.job || ''} ${m.district || ''} 待摸底 摸底 ${tags.join(' ')}`.toLowerCase()
          });
        });

      // 3. 准妈妈重点关照
      members
        .filter(m => Boolean(m.isUnmarriedPregnant))
        .forEach((m) => {
          items.push({
            uid: `pregnant:${m.id}`,
            category: 'pregnant',
            categoryLabel: '准妈妈',
            tone: 'gold',
            icon: '🤍',
            title: `${m.name}（${m.age}岁·${m.job || '会员'}）`,
            reason: `准妈妈重点关照 · 距预产期 ${window.FamilyLife.pregnancyInfo(this,m)?.remaining??0} 天`,
            targetKind: 'member',
            targetTab: 'dossiers',
            actionType: 'profile',
            actionLabel: '看资料',
            secondaryActionType: 'cheer',
            secondaryActionLabel: '去安抚',
            targetId: m.id,
            priority: 26,
            searchText: `${m.name} ${m.job || ''} ${m.district || ''} 准妈妈 未婚先孕 重点关照`.toLowerCase()
          });
        });

      // 4. 星标重点跟进
      members
        .filter(m => Boolean(m.starred))
        .forEach((m) => {
          items.push({
            uid: `starred:${m.id}`,
            category: 'starred',
            categoryLabel: '星标',
            tone: 'gold',
            icon: '★',
            title: `${m.name}（${m.age}岁·${m.job || '会员'}）`,
            reason: `星标重点 · 意愿 ${Math.round(m.willingness || 0)} / 耐心 ${Math.round(m.patience || 0)}`,
            targetKind: 'member',
            targetTab: 'dossiers',
            actionType: 'profile',
            actionLabel: '看资料',
            secondaryActionType: 'tea_verify',
            secondaryActionLabel: '深聊',
            targetId: m.id,
            priority: 38,
            searchText: `${m.name} ${m.job || ''} ${m.district || ''} 星标 重点跟进`.toLowerCase()
          });
        });

      // 5. 待回访（本月未回访家庭）
      queues.visits
        .sort((a, b) => (a.satisfaction || 0) - (b.satisfaction || 0))
        .forEach((m) => {
          const sat = Math.round(m.satisfaction || 0);
          const coupleName = `${m.male?.name || '男方'} & ${m.female?.name || '女方'}`;
          const urgent = sat <= 45 || (m.forced && !m.warmedSuccess);
          items.push({
            uid: `revisit:${m.id}`,
            category: 'revisit',
            categoryLabel: '待回访',
            tone: urgent ? 'danger' : 'jade',
            icon: '📞',
            title: coupleName,
            reason: urgent ? `本月未回访 · 满意度 ${sat}（需关怀）` : `本月未回访 · 满意度 ${sat}`,
            targetKind: 'marriage',
            targetTab: 'marriages',
            actionType: 'revisit',
            actionLabel: '去回访',
            secondaryActionType: 'marriage_tab',
            secondaryActionLabel: '看家庭',
            targetId: m.id,
            priority: urgent ? 14 : 34,
            searchText: `${coupleName} 待回访 回访 满意度${sat} 婚后`.toLowerCase()
          });
        });

      // 6. 待送礼（新添宝宝未送满月礼）
      marriages
        .filter(m => m && Array.isArray(m.children) && m.children.some(c => !c.gifted))
        .forEach((m) => {
          const dueCount = m.children.filter(c => !c.gifted).length;
          const coupleName = `${m.male?.name || '男方'} & ${m.female?.name || '女方'}`;
          items.push({
            uid: `baby_gift:${m.id}`,
            category: 'baby_gift',
            categoryLabel: '待送礼',
            tone: 'jade',
            icon: '🍼',
            title: coupleName,
            reason: `新添 ${dueCount} 位宝宝待送满月礼`,
            targetKind: 'marriage',
            targetTab: 'marriages',
            actionType: 'baby_gift',
            actionLabel: '送满月礼',
            secondaryActionType: 'marriage_tab',
            secondaryActionLabel: '看家庭',
            targetId: m.id,
            priority: 18,
            searchText: `${coupleName} 待送礼 满月礼 宝宝 生子 添丁`.toLowerCase()
          });
        });

      // 7. 未解心事（已婚暗藏未解心事家庭）
      marriages
        .filter(m => m && this.getPendingMarriageSecrets(m).length > 0)
        .forEach((m) => {
          const pendingList = this.getPendingMarriageSecrets(m);
          const firstSec = pendingList[0];
          const targetRole = (m.male && firstSec && m.male.id === firstSec.memberId) ? 'male' : 'female';
          const spouseName = targetRole === 'male' ? (m.male?.name || '男方') : (m.female?.name || '女方');
          const coupleName = `${m.male?.name || '男方'} & ${m.female?.name || '女方'}`;
          items.push({
            uid: `unrevealed_secret:${m.id}`,
            category: 'unrevealed_secret',
            categoryLabel: '未解心事',
            tone: 'warn',
            icon: '🔒',
            title: coupleName,
            reason: `${spouseName}等暗藏 ${pendingList.length} 桩未解心事 · 点此谈心化解`,
            targetKind: 'marriage',
            targetTab: 'marriages',
            targetRole,
            actionType: 'chat_secret',
            actionLabel: '去谈心解心事',
            secondaryActionType: 'marriage_tab',
            secondaryActionLabel: '定位家庭',
            targetId: m.id,
            priority: 22,
            searchText: `${coupleName} ${spouseName} 未解心事 暗藏心事 埋雷 婚后 谈心`.toLowerCase()
          });
        });

      // 7.5 低契合隐患家庭（契合度 < 45）
      marriages
        .filter(m => m && this.getMarriageRiskProfile(m).compatibility < 45)
        .slice()
        .sort((a, b) => (a.compatibility || 0) - (b.compatibility || 0))
        .forEach((m) => {
          const risk = this.getMarriageRiskProfile(m);
          const coupleName = `${m.male?.name || '男方'} & ${m.female?.name || '女方'}`;
          items.push({
            uid: `low_compat:${m.id}`,
            category: 'low_compat',
            categoryLabel: '低契合',
            tone: 'danger',
            icon: '💔',
            title: coupleName,
            reason: `契合度仅 ${risk.compatibility}/100 · 出轨/离婚风险偏高`,
            targetKind: 'marriage',
            targetTab: 'marriages',
            actionType: m.lastRevisit !== ymKey ? 'revisit' : 'marriage_tab',
            actionLabel: m.lastRevisit !== ymKey ? '去回访' : '去调解',
            secondaryActionType: m.lastRevisit !== ymKey ? 'marriage_tab' : null,
            secondaryActionLabel: m.lastRevisit !== ymKey ? '看家庭' : '',
            targetId: m.id,
            priority: 15,
            searchText: `${coupleName} 低契合 契合度${risk.compatibility} 出轨 离婚 隐患`.toLowerCase()
          });
        });

      // 8. 急单（本周委托）
      queues.orders
        .sort((a, b) => (a.daysLeft || 0) - (b.daysLeft || 0))
        .forEach((c) => {
          const urgent = (c.daysLeft || 0) <= 2;
          items.push({
            uid: `urgent_commission:${c.id}`,
            category: 'urgent_commission',
            categoryLabel: '急单',
            tone: urgent ? 'danger' : 'gold',
            icon: '📌',
            title: c.title || '本周急单委托',
            reason: `剩 ${c.daysLeft} 天 · 赏金 ¥${c.rewardMoney || 0}`,
            targetKind: 'commission',
            targetTab: 'manage',
            actionType: 'commission_tab',
            actionLabel: '看急单',
            targetId: c.id,
            priority: urgent ? 12 : 30,
            searchText: `${c.title || ''} ${c.desc || ''} 急单 委托 赏金`.toLowerCase()
          });
        });

      items.sort((a, b) => a.priority - b.priority);

      const counts = {
        all: items.length,
        low_patience: 0,
        unrevealed: 0,
        pregnant: 0,
        starred: 0,
        revisit: 0,
        baby_gift: 0,
        unrevealed_secret: 0,
        low_compat: 0,
        urgent_commission: 0
      };
      items.forEach((it) => {
        if (counts[it.category] !== undefined) counts[it.category] += 1;
      });

      const categories = [
        { id: 'all', label: '全部', icon: '📋', count: counts.all, tone: 'gold' },
        { id: 'low_patience', label: '待安抚', icon: '⏳', count: counts.low_patience, tone: 'warn' },
        { id: 'unrevealed', label: '待摸底', icon: '🔍', count: counts.unrevealed, tone: 'indigo' },
        { id: 'pregnant', label: '准妈妈', icon: '🤍', count: counts.pregnant, tone: 'gold' },
        { id: 'starred', label: '星标', icon: '★', count: counts.starred, tone: 'gold' },
        { id: 'revisit', label: '待回访', icon: '📞', count: counts.revisit, tone: 'danger' },
        { id: 'baby_gift', label: '待送礼', icon: '🍼', count: counts.baby_gift, tone: 'jade' },
        { id: 'unrevealed_secret', label: '未解心事', icon: '🔒', count: counts.unrevealed_secret, tone: 'warn' },
        { id: 'low_compat', label: '低契合', icon: '💔', count: counts.low_compat, tone: 'danger' },
        { id: 'urgent_commission', label: '急单', icon: '📌', count: counts.urgent_commission, tone: 'danger' }
      ];

      const validCategory = categories.some(c => c.id === category) ? category : 'all';
      const filteredItems = items.filter((it) => {
        if (validCategory !== 'all' && it.category !== validCategory) return false;
        if (rawQuery && !it.searchText.includes(rawQuery)) return false;
        return true;
      });

      return {
        category: validCategory,
        query: opts.query || '',
        totalCount: items.length,
        counts,
        categories,
        items,
        filteredItems
      };
    }

    getCareerStatsSummary() {
      const s = this.state;
      const arch = s.archivedStats || { count: 0, totalSatisfactionSum: 0, totalChildren: 0 };
      const activeChildren = (s.marriages || []).reduce((acc, m) => acc + ((m.children && m.children.length) || 0), 0);
      const totalBirths = Math.max(s.stats.births || 0, activeChildren + (arch.totalChildren || 0));
      const catalog = window.GAME_CONFIG.ACHIEVEMENT_CATALOG || [];
      const unlockedIds = new Set((s.achievements || []).map(a => (typeof a === 'string' ? a : a.id)));
      const totalAchievements = Math.max(catalog.length, unlockedIds.size);
      const unlockedCount = unlockedIds.size;
      return {
        totalDeals: s.stats.totalDeals || 0,
        activeMarriages: (s.marriages || []).length,
        archivedCount: arch.count || 0,
        archivedAvgSat: arch.count > 0 ? Math.round((arch.totalSatisfactionSum || 0) / arch.count) : 0,
        divorces: s.stats.divorces || 0,
        refunds: s.stats.refunds || 0,
        fullRefunds: s.stats.fullRefunds || 0,
        refundAmount: s.stats.refundAmount || 0,
        totalBirths,
        bestStreak: Math.max(s.stats.bestStreak || 0, s.stats.matchStreak || 0),
        unlockedAchievements: unlockedCount,
        totalAchievements,
        achievementPct: totalAchievements > 0 ? Math.round((unlockedCount / totalAchievements) * 100) : 0
      };
    }

    checkCareerAchievements() {
      const s = this.state;
      const unlockedHiddenCount = (s.members || []).filter(m => m.unlockedHidden).length
        + (s.marriages || []).reduce((acc, m) => acc + (m.male?.unlockedHidden ? 1 : 0) + (m.female?.unlockedHidden ? 1 : 0), 0);
      const handcraftedMet = (s.members || []).filter(m => String(m.id || '').startsWith('c_')).length
        + (s.marriages || []).reduce((acc, m) => acc + (String(m.male?.id || '').startsWith('c_') ? 1 : 0) + (String(m.female?.id || '').startsWith('c_') ? 1 : 0), 0);
      if (unlockedHiddenCount >= 6 || handcraftedMet >= 6) {
        this.unlockAchievement('county_knowitall', '百事通掌柜', '累计摸清 6 位及以上会员的深层秘密或熟人档案');
      }
      if ((s.stats.totalDeals || 0) >= 10 || this.getTotalReputation() >= 420) {
        this.unlockAchievement('hall_of_fame', '县城红娘名人堂', '累计促成 10 对佳偶或县城总口碑达到 420');
      }
    }

    hostActivity(actId) {
      if (this.state.pausedOrders) {
        return { ok: false, paused: true, msg: '当前店铺处于「暂停接单」状态，请先点击恢复接单后再办招新活动' };
      }
      const act = window.GAME_CONFIG.ACTIVITIES.find(a => a.id === actId);
      if (!act) return { ok: false, msg: '活动不存在' };
      if (this.state.level < act.reqLevel) return { ok: false, msg: `需红娘等级 Lv.${act.reqLevel}` };
      const cd = this.state.activityCooldowns[actId] || 0;
      if (cd > 0) return { ok: false, msg: `活动筹备冷却中（还需 ${cd} 天）` };

      if (window.A5Residents?.room(this) <= 0) return { ok: false, msg: window.A5Residents.FULL };

      const hasPlanner = this.state.staff.includes('planner');
      const finalCost = hasPlanner ? Math.round(act.cost * 0.75) : act.cost;
      if (this.state.money < finalCost) return { ok: false, msg: `经费不足 ¥${finalCost}` };

      this.state.money -= finalCost;
      this.state.stats.totalExpense += finalCost;
      this.state.activityCooldowns[actId] = act.cooldownDays;

      const count = Math.min(randInt(act.newCount[0], act.newCount[1]) + (hasPlanner ? 1 : 0), window.A5Residents?.room(this) ?? Infinity);
      const addedNames = [];
      for (let i = 0; i < count; i++) {
        const sceneSeed = act.seniorFocus ? 'mahjong' : (act.highQuality ? 'teachers' : pick(['milktea', 'park', 'station']));
        const ch = this.generateRandomCharacter(sceneSeed, {
          highQuality: Boolean(act.highQuality),
          senior: Boolean(act.seniorFocus),
          forceRandom: false
        });
        ch.source = `「${act.name}」现场报名`;
        ch.knownMainTrait = true;
        ch.willingness = randInt(72, 90);
        ch.status = 'single';
        ch.greeted = true;
        const feeMult = typeof act.regFeeMult === 'number' ? act.regFeeMult : 1;
        const fee = Math.round(this.state.regFee * feeMult);
        if (fee > 0) {
          this.state.money += fee;
          this.state.stats.totalIncome += fee;
        }
        this.state.members.unshift(ch);
        if (ch.gender === 'M' && !this.state.selectedMaleId) this.state.selectedMaleId = ch.id;
        if (ch.gender === 'F' && !this.state.selectedFemaleId) this.state.selectedFemaleId = ch.id;
        addedNames.push(ch.name);
      }
      this.addHandbook('专场引流', `举办「${act.name}」，现场新签下 ${count} 位会员（${addedNames.join('、')}）。`);

      if (act.repGain) this.changeReputation(act.repGain, `圆满举办「${act.name}」`);
      this.state.skills.planning = clamp(this.state.skills.planning + 3, 1, 100);
      this.advancePeriod(`举办${act.name}`);
      return {
        ok: true,
        count,
        addedNames,
        msg: `「${act.name}」热闹收官！现场新签下 ${count} 位会员（${addedNames.join('、')}），全县排面与口碑齐涨！`
      };
    }

    trainSkill(skillKey) {
      if (this.state.trainedThisMonth) return { ok: false, msg: '本月已进修过一次，下月再学吧' };
      if (this.state.money < 500) return { ok: false, msg: '进修学费不足 ¥500' };
      this.state.money -= 500;
      this.state.stats.totalExpense += 500;
      this.state.trainedThisMonth = true;
      this.state.skills[skillKey] = clamp((this.state.skills[skillKey] || 20) + 6, 1, 100);
      this.saveGame();
      const map = { affinity: '亲和力', insight: '看人眼力', eloquence: '说媒口才', planning: '活动策划' };
      return { ok: true, msg: `进修完成！红娘「${map[skillKey]}」提升 +6（当前 ${this.state.skills[skillKey]}）` };
    }

    setRegFee(newFee) {
      if (this.state.level < 2 && newFee > 99) {
        return { ok: false, msg: '红娘升至 Lv.2「街坊巧媒人」后可上调会员登记费' };
      }
      this.state.regFee = clamp(Number(newFee) || 99, 99, 299);
      this.saveGame();
      return { ok: true, fee: this.state.regFee };
    }
  }

  window.GameEngine = new MatchmakingEngine();
})();
