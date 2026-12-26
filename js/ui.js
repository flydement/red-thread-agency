'use strict';

/* ==========================================================================
   《红线事务所》交互界面与实景舞台控制器 (ui.js)
   连接 2D 像素画布点击人物对话、红线软木牵线板、约会支招小剧场、婚后关怀与经营面板
   ========================================================================== */

(function () {
  let cancelActiveConfirmation;
  const openMarriageActions = new WeakMap();
  const UI = {
    activeTab: 'matchboard',
    dossierFilter: 'all',
    dossierSort: 'default',
    marriageSort: 'default',
    marriageBatchMode: false,
    selectedMarriageIds: [],
    lastAutoDatePairKey: '',
    todoFilter: 'all',
    todoSearch: '',
    todoExpanded: false,
    todoCollapsed: false,
    todoFiltersExpanded: true,
    careerStatsCollapsed: false,
    repFiveCollapsed: false,
    allowFreePair: false,
    matchboardNoExOnly: false,
    manageSubTab: 'todo',
    selectedDateSpot: 'milktea_date',
    world: null,
    activeEncounter: null,
    modalLocked: false,

    loadTodoUiPrefs() {
      try {
        const savedFilter = localStorage.getItem('rta_r4_ui_todo_filter');
        if (savedFilter) this.todoFilter = savedFilter;
        const savedCollapsed = localStorage.getItem('rta_r4_ui_todo_collapsed');
        if (savedCollapsed !== null) this.todoCollapsed = savedCollapsed === '1';
        const savedFilters = localStorage.getItem('rta_r4_ui_todo_filters_expanded');
        if (savedFilters !== null) {
          this.todoFiltersExpanded = savedFilters === '1';
        } else if (typeof window !== 'undefined' && window.innerWidth && window.innerWidth <= 640) {
          this.todoFiltersExpanded = false;
        }
        const savedCareer = localStorage.getItem('rta_r4_ui_career_collapsed');
        if (savedCareer !== null) {
          this.careerStatsCollapsed = savedCareer === '1';
        } else if (typeof window !== 'undefined' && window.innerWidth && window.innerWidth <= 640) {
          this.careerStatsCollapsed = true;
        }
        const savedRep5 = localStorage.getItem('rta_r4_ui_rep5_collapsed');
        if (savedRep5 !== null) {
          this.repFiveCollapsed = savedRep5 === '1';
        } else if (typeof window !== 'undefined' && window.innerWidth && window.innerWidth <= 640) {
          this.repFiveCollapsed = true;
        }
      } catch (e) {}
    },

    saveTodoUiPrefs() {
      try {
        localStorage.setItem('rta_r4_ui_todo_filter', this.todoFilter || 'all');
        localStorage.setItem('rta_r4_ui_todo_collapsed', this.todoCollapsed ? '1' : '0');
        localStorage.setItem('rta_r4_ui_todo_filters_expanded', this.todoFiltersExpanded ? '1' : '0');
        localStorage.setItem('rta_r4_ui_career_collapsed', this.careerStatsCollapsed ? '1' : '0');
        localStorage.setItem('rta_r4_ui_rep5_collapsed', this.repFiveCollapsed ? '1' : '0');
      } catch (e) {}
    },

    escapeAttr(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    },

    personOptionLabel(person) {
      const gender = person.gender === 'M' ? '男' : person.gender === 'F' ? '女' : '性别未登记';
      return `${person.name}（${gender}）`;
    },

    init(world) {
      this.world = world;
      this.loadTodoUiPrefs();
      this.bindDOM();
      this.bindEngineEvents();
      this.renderAll();
    },

    bindDOM() {
      // 推进时段
      const pauseBtn = document.getElementById('pauseOrdersBtn');
      if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
          if(window.N2?.selectedId())return;
          const res = window.GameEngine.togglePausedOrders();
          window.AudioSys.play('click');
          this.toast(res.msg, res.pausedOrders ? 'gold' : 'jade');
          this.renderAll();
        });
      }

      document.getElementById('advancePeriodBtn').addEventListener('click', () => {
        window.AudioSys.play('click');
        this.closeEncounter();
        window.GameEngine.advancePeriod('主动推进时段');
      });

      // 视角切换（当前街景 vs 临江县全景地图）
      document.getElementById('viewSceneBtn').addEventListener('click', () => {
        window.AudioSys.play('click');
        this.switchWorldView('scene');
      });
      document.getElementById('viewMapBtn').addEventListener('click', () => {
        window.AudioSys.play('click');
        this.switchWorldView('county_map');
      });

      // 寻访刷新当前街区新面孔
      document.getElementById('refreshStreetBtn').addEventListener('click', () => {
        const s = window.GameEngine.state;
        window.AudioSys.play('click');
        this.closeEncounter();
        if(window.N2?.selectedId())return window.N2.utility(this,'refresh');
        if (s.currentScene === 'shop') {
          if (s.money < 60) {
            this.toast('发传单经费不足 ¥60', 'warn');
            return;
          }
          s.money -= 60;
          window.GameEngine.spawnDailyWalkIns(false);
          this.toast('在巷口派了红线传单，又有新街坊登门问询了 (-¥60)', 'jade');
        } else {
          const out = window.GameEngine.refreshSceneCandidates(s.currentScene, { fresh: true });
          this.toast(out && out.created === 0 ? '当前沙盒人数已达上限，暂无新面孔可刷新' : '在街巷转了一圈，遇到了几位新面孔', out && out.created === 0 ? 'warn' : 'jade');
        }
        window.GameEngine.saveGame();
        this.world.rebuildEntities();
        this.renderAll();
      });

      // 关闭喝茶/人物交谈弹框（按钮 + 点击外部遮罩）
      document.getElementById('closeEncounterBtn').addEventListener('click', () => {
        window.AudioSys.play('click');
        this.closeEncounter();
      });
      const encBackdrop = document.getElementById('encounterBackdrop');
      if (encBackdrop) {
        encBackdrop.addEventListener('click', () => {
          window.AudioSys.play('click');
          this.closeEncounter();
        });
      }

      // 右侧案头分段标签页切换
      document.querySelectorAll('.desk-tabs .seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          window.AudioSys.play('click');
          if(btn.dataset.tab==='manage')this.manageSubTab='todo';
          this.setTab(btn.dataset.tab);
        });
      });

      // 小屏常用入口固定一排，低频操作在「更多」中；宽屏复用同一组按钮。
      const utilityNav=document.getElementById('utilityNav');
      const moreBtn=document.getElementById('utilityMoreBtn');
      const utilityMedia=window.matchMedia('(max-width: 900px)');
      const closeMore=(restore=false)=>this.setUtilityMore(false,restore);
      moreBtn.addEventListener('click',()=>this.setUtilityMore(moreBtn.getAttribute('aria-expanded')!=='true'));
      document.addEventListener('pointerdown',e=>{
        if(!utilityNav.contains(e.target))closeMore();
      });
      utilityNav.addEventListener('focusout',e=>{
        if(e.relatedTarget&&!utilityNav.contains(e.relatedTarget))closeMore();
      });
      const adaptUtility=()=>closeMore();
      if(utilityMedia.addEventListener)utilityMedia.addEventListener('change',adaptUtility);
      else utilityMedia.addListener(adaptUtility);

      document.getElementById('openHandbookBtn').addEventListener('click', () => {
        closeMore(true);
        window.AudioSys.play('click');
        if(window.N2?.selectedId())return window.N2.utility(this,'book');
        this.openHandbookModal();
      });

      document.getElementById('toggleAudioBtn').addEventListener('click', (e) => {
        const on = window.AudioSys.toggle();
        e.currentTarget.textContent = on ? '音效：开' : '音效：关';
        e.currentTarget.setAttribute('aria-pressed', String(on));
        closeMore(true);
      });

      const agenda=section=>{
        closeMore();
        if(window.N2?.selectedId())return window.N2.utility(this,section||'calendar');
        this.showCountyTab(section);
      };
      document.getElementById('openCountyBtn').addEventListener('click',()=>agenda());
      document.getElementById('openInboxBtn').addEventListener('click',()=>agenda('inbox'));

      document.getElementById('openPersonalSettingsBtn')?.addEventListener('click',()=>{closeMore();window.N2?.settings(this);});
      document.getElementById('openFormalSaveBtn').addEventListener('click',()=>{closeMore();this.openFormalSaveModal();});

      document.getElementById('openDebugBtn').addEventListener('click', () => {
        closeMore();
        window.AudioSys.play('click');
        this.openSandboxModal();
      });

      // 模态框背景关闭（关键抉择弹窗不可误触关闭）
      document.getElementById('modalBackdrop').addEventListener('click', () => {
        if (!this.modalLocked) this.closeModal();
      });

      // ESC 键快速关闭可关闭弹窗或人物对话抽屉
      window.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (this.setUtilityMore(false,true)) { e.preventDefault(); return; }
        const overlay = document.getElementById('modalOverlay');
        if (overlay && !overlay.classList.contains('is-hidden')) {
          if (!this.modalLocked) this.closeModal();
          return;
        }
        const drawer = document.getElementById('encounterDrawer');
        if (drawer && !drawer.classList.contains('is-hidden')) {
          this.closeEncounter();
        }
      });
    },

    setUtilityMore(open, restoreFocus=false) {
      const btn=document.getElementById('utilityMoreBtn');
      const secondary=document.getElementById('utilitySecondary');
      if(!btn||!secondary)return false;
      const wasOpen=btn.getAttribute('aria-expanded')==='true';
      btn.setAttribute('aria-expanded',String(open));
      secondary.dataset.open=String(open);
      if(wasOpen&&!open&&restoreFocus)btn.focus({preventScroll:true});
      return wasOpen;
    },

    bindEngineEvents() {
      const eng = window.GameEngine;

      eng.onChange((type, payload) => {
        const relationEnded=['dating_breakup','marriage_divorced','divorce_return'].includes(type);
        if(relationEnded&&payload)this.queueRelationshipResult(type,payload);
        if(this._batchMatchApplying)return;
        if(!relationEnded&&window.N2?.selectedId()&&window.N2.personalEventUI(this,type,payload))return;
        if (type === 'toast' && payload) {
          this.toast(payload.text, payload.type);
        } else if (type === 'levelup' && payload) {
          window.AudioSys.play('match');
          this.toast(`恭喜晋升 Lv.${payload.level}「${payload.title}」！`, 'gold');
        } else if (type === 'marriage_created' && payload) {
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('match');
          if (this.world && this.world.triggerRipple) this.world.triggerRipple('shop', !payload.isForced);
          this.openWeddingCertificateModal(payload.marriage, payload.totalEarned, payload.isForced);
        } else if (type === 'marriage_event' && payload) {
          this.openMarriageEventModal(payload.marriage, payload.event);
        } else if (type === 'identity_reveal' && payload) {
          this.openHiddenIdentityModal(payload.char, payload.event);
        } else if (type === 'birth_celebration' && payload) {
          this.openBirthCelebrationModal(payload.marriage, payload.child, payload.nthLabel);
        } else if (type === 'secret_eruption' && payload) {
          this.openSecretEruptionModal(payload.marriage, payload.secret, payload.trait);
        } else if (type === 'year_end' && payload) {
          window.AudioSys.play('match');
          this.openYearEndModal(payload);
        } else if (type === 'story_event' && payload) {
          window.AudioSys.play('bell');
          this.openStoryEventModal(payload);
        } else if (type === 'wedding_arrest' && payload) {
          window.AudioSys.play('warn');
          this.openWeddingArrestModal(payload);
        }

        if (this.world) this.world.rebuildEntities();
        this.renderAll();
      });
    },

    switchWorldView(mode, sceneId) {
      this.closeEncounter();
      const isMap = mode === 'county_map';
      document.getElementById('viewSceneBtn').classList.toggle('is-active', !isMap);
      document.getElementById('viewMapBtn').classList.toggle('is-active', isMap);
      if (this.world) {
        this.world.setMode(mode, sceneId || window.GameEngine.state.currentScene);
      }
      this.renderWorldBars();
    },

    focusWorld() {
      if(window.innerWidth<=1100)requestAnimationFrame(()=>document.querySelector('.world-panel')?.scrollIntoView({block:'start'}));
    },

    travelAndEnterScene(sceneId) {
      const res = window.GameEngine.travelToScene(sceneId);
      if (!res.ok) {
        window.AudioSys.play('warn');
        this.toast(res.msg, 'warn');
        return;
      }
      window.AudioSys.play('bell');
      this.switchWorldView('scene', sceneId);
      this.renderAll();
    },

    setTab(tabId) {
      this.activeTab = tabId;
      document.querySelectorAll('.desk-tabs .seg-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.tab === tabId);
      });
      ['matchboard', 'dossiers', 'marriages', 'manage'].forEach((id) => {
        const el = document.getElementById('pane-' + id);
        if (el) el.classList.toggle('is-hidden', id !== tabId);
      });
      this.renderActiveTab();
    },

    // A jump from outside the desk should land on the requested content,
    // after renderActiveTab has restored the previous reading position.
    navigateDesk(tab,section='todo') {
      const context=window.M3Desk.context();
      this.manageSubTab=section;
      this.setTab(tab);
      requestAnimationFrame(()=>{
        if(!window.M3Desk.current(context)||this.activeTab!==tab||this.manageSubTab!==section)return;
        document.getElementById('deskBody').scrollTop=0;
        if(matchMedia('(max-width:1100px)').matches){
          const panel=document.querySelector('.desk-panel');
          const offset=matchMedia('(max-width:640px)').matches?document.getElementById('a5MiniBar')?.offsetHeight||50:0;
          scrollTo({top:Math.max(0,scrollY+panel.getBoundingClientRect().top-offset-6),behavior:'instant'});
        }
        const active=document.getElementById('pane-'+tab);
        active.tabIndex=-1;
        active.focus({preventScroll:true});
      });
    },

    switchTab(tabId) {
      return this.setTab(tabId);
    },

    goToPropShop() {
      this.closeModal();
      this.manageSubTab='overview';
      this.setTab('manage');
      const scrollNow = () => {
        const el = document.getElementById('propShopSection');
        if (el) {
          if (typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          el.classList.remove('section-highlight-pulse');
          void el.offsetWidth;
          el.classList.add('section-highlight-pulse');
        }
      };
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => setTimeout(scrollNow, 30));
      } else {
        scrollNow();
      }
    },

    // ====================== 像素画布点击实体回调 ======================
    handleWorldEntityClick(ent) {
      if (!ent) return;

      // 室内交互家具与路牌
      if (ent.type === 'prop') {
        if (ent.action === 'open_matchboard') {
          this.setTab('matchboard');
          this.toast('已打开墙上的红线牵线板', 'jade');
        } else if (ent.action === 'open_dossiers') {
          this.setTab('dossiers');
          this.toast('已翻开樟木会员档案册', 'jade');
        } else if (ent.action === 'open_marriages') {
          this.setTab('marriages');
          this.toast('已查看婚后跟踪与县城口碑账册', 'jade');
        } else if (ent.action === 'open_map') {
          this.switchWorldView('county_map');
        }
        return;
      }

      if (ent.type === 'staff') {
        this.toast('前台小妹：「掌柜放心出门跑街，店里登门的客人我帮您先奉茶留住！」', 'jade');
        return;
      }

      // 人物实景交谈（上门客 / 街景路人 / 关键关系人 / 在库会员喝茶）
      window.AudioSys.play('tea');
      this.openEncounter(ent);
    },

    openEncounter(ent) {
      this.activeEncounter = ent;
      const drawer = document.getElementById('encounterDrawer');
      const ptBox = document.getElementById('encounterPortrait');
      const nameEl = document.getElementById('encounterName');
      const metaEl = document.getElementById('encounterMeta');
      const speechEl = document.getElementById('encounterSpeech');
      const cluesEl = document.getElementById('encounterClues');
      const actBox = document.getElementById('encounterActions');
      ptBox.onclick=null;
      ptBox.classList.remove('clickable-avatar');
      ptBox.removeAttribute('title');
      window.N2Talk?.paintScene(document.getElementById('encounterScenery'),window.GameEngine.state.currentScene);

      if (drawer.classList.contains('is-hidden')) {
        this._encounterScrollSnap = this.captureScrollState();
      }
      drawer.classList.remove('is-hidden');
      const cfg = window.GAME_CONFIG;
      const s = window.GameEngine.state;

      // 1. 场景关键熟人 NPC（卖鱼陈大姐 / 王阿姨 / 小美 / 周老师等）
      if (ent.type === 'key_npc') {
        const kn = ent.keyNpc;
        const scState = s.scenes[s.currentScene] || { familiarity: 0, npcFavor: 0, favoredToday: false, giftedThisWeek: false };
        ptBox.innerHTML = window.PortraitEngine.renderPortraitSVG(ent.char, { mood: 'calm' });
        nameEl.textContent = kn.name;
        metaEl.textContent = `${kn.role} · 好感 ${scState.npcFavor}/100 · 街区熟悉度 ${scState.familiarity}/100`;
        speechEl.textContent = `「哟，红娘来逛街啦！我这儿每天人来人往，谁家孩子还单着我门儿清！」`;
        cluesEl.textContent = `偏好心意：${kn.giftName}（¥${kn.giftCost}） · 好感≥25可讨要知根知底的单身名单`;

        actBox.innerHTML = `
          <button type="button" class="btn-primary" data-kn-act="clue" ${scState.npcFavor < 25 ? 'disabled' : ''}>${kn.clueAction}${scState.npcFavor < 25 ? ' (需好感≥25)' : ''}</button>
          <button type="button" class="btn-subtle" data-kn-act="favor">搭把手混脸熟 (+10熟悉/+12好感)</button>
          <button type="button" class="btn-subtle" data-kn-act="gift">送${kn.giftName} (-¥${kn.giftCost})</button>
        `;
        actBox.querySelectorAll('[data-kn-act]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const res = window.GameEngine.interactKeyNpc(s.currentScene, btn.dataset.knAct);
            if (!res.ok) {
              window.AudioSys.play('warn');
              this.toast(res.msg, 'warn');
              return;
            }
            window.AudioSys.play('tea');
            speechEl.textContent = res.msg;
            metaEl.textContent = `${kn.role} · 好感 ${scState.npcFavor}/100 · 街区熟悉度 ${scState.familiarity}/100`;
            this.world.spawnHeartBurst(ent.x, ent.y - 10, '+好感');
            this.world.rebuildEntities();
            this.renderAll();
          });
        });
        return;
      }

      const char = ent.char;
      const appObj = cfg.APPEARANCE_TIERS[char.appTier];
      const appLabel = char.gender === 'F' ? appObj.labelF : appObj.labelM;
      const styleObj = cfg.STYLE_TAGS.find(st => st.id === char.styleTag);
      const wealthObj = cfg.WEALTH_TIERS[char.wealthTier];
      ptBox.innerHTML = window.PortraitEngine.renderPortraitSVG(char);
      ptBox.classList.add('clickable-avatar');
      ptBox.title = '点击头像查看完整资料';
      ptBox.onclick = () => this.openCharacterProfileModal(char);

      // 2. 自家门面上门客接待
      if (ent.type === 'walkin') {
        nameEl.textContent = `${char.name}（${char.walkInTypeLabel || '上门问询'}）`;
        metaEl.textContent = `${char.gender === 'F' ? '女' : '男'} · ${char.age}岁 · ${char.job} · ${char.marital} · 外观${appLabel}(${appObj.stars}) · 家境${wealthObj.name}`;
        speechEl.textContent = char.needsParentConfirm
          ? `「红娘你好，我是替我家${char.name}来报名的！孩子条件好就是脸皮薄不爱出门，您先给建个档呗！」`
          : `「您好，听街坊提起这儿牵线实在。我想找个合眼缘的人成个家，您给掌掌眼？」`;
        cluesEl.textContent = `${char.bio}（接纳建档可收登记费 ¥${s.regFee}）`;

        actBox.innerHTML = `
          <button type="button" class="btn-primary" id="encAcceptWalkIn">奉茶建档入册 (+¥${s.regFee})</button>
          <button type="button" class="btn-subtle" id="encDeclineWalkIn">客气婉拒送客 (良心+1)</button>
        `;
        document.getElementById('encAcceptWalkIn').addEventListener('click', () => {
          const res = window.GameEngine.registerMember(char);
          if (!res.ok) return this.toast(res.msg, "red");
          window.AudioSys.play('bell');
          this.world.spawnHeartBurst(ent.x, ent.y - 10, `+¥${res.fee}`);
          // 直接无缝转为已建档会员看茶深聊界面！
          this.openEncounter({ type: 'member_visit', char, x: ent.x, y: ent.y });
          this.renderAll();
        });
        document.getElementById('encDeclineWalkIn').addEventListener('click', () => {
          window.AudioSys.play('click');
          window.GameEngine.politeDeclineWalkIn(char.id);
          this.closeEncounter();
          this.world.rebuildEntities();
          this.renderAll();
        });
        return;
      }

      // 3. 外出街景路人察言观色搭话
      if (ent.type === 'candidate') {
        const sc = cfg.SCENES[s.currentScene];
        if (!char.greeted) {
          nameEl.textContent = `${sc.shortName}偶遇的${char.age < 18 ? '年轻路人' : char.gender === 'F' ? '女士' : '先生'}`;
          metaEl.textContent = `第一眼印象：外观${appLabel}(${appObj.stars}) · 气质偏「${styleObj ? styleObj.name : '随和'}」 · 约${Math.round(char.age / 5) * 5}岁上下`;
          speechEl.textContent = `对方正在${sc.name}驻足，选一种最投其气质的方式自然搭话破冰吧：`;
          cluesEl.textContent = `提示：根据对方穿搭气质（${styleObj ? styleObj.name : '日常'}）挑选契合的破冰方式，成功率大增且能直接摸透主性格！`;

          actBox.innerHTML = (sc.approaches || []).map((ap) => `
            <button type="button" class="btn-subtle" data-ap-id="${ap.id}">
              ${ap.label}${ap.cost ? ' (-¥' + ap.cost + ')' : ''}
            </button>
          `).join('');

          actBox.querySelectorAll('[data-ap-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const res = window.GameEngine.greetSceneCandidate(s.currentScene, char.id, btn.dataset.apId);
              if (!res.ok) {
                window.AudioSys.play('warn');
                this.toast(res.msg, 'warn');
                return;
              }
              if (res.success) {
                window.AudioSys.play('tea');
                this.world.spawnHeartBurst(ent.x, ent.y - 10, '搭话成功!');
                this.openEncounter(ent); // 刷新为聊成后的邀请建档视图
              } else {
                window.AudioSys.play('click');
                speechEl.textContent = res.reply;
              }
              this.world.rebuildEntities();
              this.renderAll();
            });
          });
        } else {
          // 已破冰聊熟：显示真名与职业，可立即登记建档
          nameEl.textContent = `${char.name}（${char.age}岁 · ${char.job}）`;
          metaEl.textContent = `${char.marital || '未婚'} · ${char.edu || '本科'} · 外观${appLabel} · 家境${wealthObj ? wealthObj.name : '普通'}${char.knownMainTrait ? ' · 性格' + (cfg.MAIN_TRAITS[char.mainTrait] || cfg.MAIN_TRAITS.honest).name : ''}`;
          speechEl.textContent = `「${(cfg.MAIN_TRAITS[char.mainTrait] || cfg.MAIN_TRAITS.honest).quote}」`;
          cluesEl.textContent = char.bio;

          actBox.innerHTML = `
            <button type="button" class="btn-primary" id="encInviteReg">当场登记成为会员 (+¥${s.regFee})</button>
            <button type="button" class="btn-subtle" id="encLeaveLater">留张名片改日再聊</button>
          `;
          document.getElementById('encInviteReg').addEventListener('click', () => {
            const res = window.GameEngine.registerMember(char);
            if (!res.ok) return this.toast(res.msg, "red");
            window.AudioSys.play('bell');
            this.world.spawnHeartBurst(ent.x, ent.y - 10, `入册 +¥${res.fee}`);
            this.toast(`${char.name}已正式建档入册！可随时喝茶深聊或送上牵线板`, 'jade');
            this.closeEncounter();
            this.world.rebuildEntities();
            this.renderAll();
          });
          document.getElementById('encLeaveLater').addEventListener('click', () => {
            this.closeEncounter();
          });
        }
        return;
      }

      // 4. 在库会员看茶话心事（挖掘家境细分、脾性、隐藏心事）
      if (ent.type === 'member_visit') {
        const tName = char.knownMainTrait ? (cfg.MAIN_TRAITS[char.mainTrait] || cfg.MAIN_TRAITS.honest).name : '未摸透';
        const hObj = cfg.HIDDEN_TRAITS.find(h => h.id === char.hiddenTrait);
        const hName = char.unlockedHidden && hObj ? `【${hObj.name}】` : '尚未吐露（点击探问心事解锁）';

        nameEl.textContent = `${char.name}（在库会员 · ${char.marital}）`;
        metaEl.textContent = `${char.age}岁 · ${char.job} · 外观${appLabel} · 家境${wealthObj.name}${char.knownWealthSub ? '(' + char.wealthSub + ')' : ''} · 主性格：${tName}`;
        const line = (char.dialogues && char.dialogues.length)
          ? char.dialogues[char.chatCount % char.dialogues.length]
          : (cfg.MAIN_TRAITS[char.mainTrait] || cfg.MAIN_TRAITS.honest).quote;
        speechEl.textContent = char.needsParentConfirm
          ? `「我爸妈非让我来……其实我还没想好到底要找啥样的。」（需先做【本人意愿开导】）`
          : `「${line}」`;
        const la = char.lifeAttrs || {};
        const lifeLine = [la.housing, la.car, la.habit, la.savings].filter(Boolean).join(' · ');
        const canReset = char.isRareOccupation && !char.careerResetDone;
        const rareCfg = canReset ? (cfg.RARE_OCCUPATIONS || []).find(r => r.name === char.rareOccName || r.name === char.job) : null;
        cluesEl.textContent = `意愿 ${char.willingness} · 耐心 ${char.patience} · 信任 ${char.trust} · 心事：${hName}${lifeLine ? ' · 生活：' + lifeLine : ''}${char.relation ? ' · 关系网：' + char.relation : ''}`;

        actBox.innerHTML = `
          <button type="button" class="btn-primary" data-tea-topic="heart">
            ${char.needsParentConfirm ? '单独开导本人意愿 (+28意愿)' : (char.unlockedHidden ? '重温心底隐情' : '沏红枣茶 · 探问没说出口的心事')}
          </button>
          <button type="button" class="btn-subtle" data-tea-topic="background">
            ${char.needsVerify ? '核验真实家底防爆雷' : '问清家底细情'}
          </button>
          <button type="button" class="btn-subtle" data-tea-topic="personality">聊处事摸准主副脾性</button>
          ${canReset ? `<button type="button" class="btn-jade" id="encCareerResetBtn">帮扶转行重启 (-¥${rareCfg ? rareCfg.resetCost : 180})</button>` : ''}
          <button type="button" class="btn-subtle" id="encCheerBtn">桂花糖水安抚 (-¥25 / 耐心+18)</button>
          <button type="button" class="btn-subtle" id="encMakeoverBtn">🎁 道具改造 / 💼 介绍职业</button>
          <button type="button" class="btn-subtle" id="encPinBoardBtn">送上红线牵线板</button>
        `;

        actBox.querySelectorAll('[data-tea-topic]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const res = window.GameEngine.consultMember(char.id, btn.dataset.teaTopic);
            if (res.ok) {
              window.AudioSys.play('tea');
              ptBox.innerHTML = window.PortraitEngine.renderPortraitSVG(res.char);
              const updT = res.char.knownMainTrait ? (cfg.MAIN_TRAITS[res.char.mainTrait] || cfg.MAIN_TRAITS.honest).name : '未摸透';
              metaEl.textContent = `${res.char.age}岁 · ${res.char.job} · 外观${appLabel} · 家境${wealthObj.name}${res.char.knownWealthSub ? '(' + res.char.wealthSub + ')' : ''} · 主性格：${updT}`;
              speechEl.textContent = res.msg;
              const updH = res.char.unlockedHidden && hObj ? `【${hObj.name}】${hObj.desc}` : '尚未吐露';
              cluesEl.textContent = `意愿 ${res.char.willingness} · 耐心 ${res.char.patience} · 信任 ${res.char.trust} · 内里心事：${updH}`;
              this.renderAll();
            }
          });
        });

        const resetBtn = document.getElementById('encCareerResetBtn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            const res = window.GameEngine.careerResetMember(char.id);
            if (!res.ok) {
              window.AudioSys.play('warn');
              this.toast(res.msg, 'warn');
              return;
            }
            window.AudioSys.play('match');
            this.toast(res.msg, 'gold');
            this.openEncounter({ type: 'member_visit', char: res.char, x: ent.x, y: ent.y });
            this.renderAll();
          });
        }

        const cheerBtn = document.getElementById('encCheerBtn');
        if (cheerBtn) {
          cheerBtn.addEventListener('click', () => {
            const res = window.GameEngine.cheerMember(char.id);
            if (!res.ok) {
              window.AudioSys.play('warn');
              this.toast(res.msg, 'warn');
              return;
            }
            window.AudioSys.play('tea');
            this.toast(res.msg, 'jade');
            this.openEncounter({ type: 'member_visit', char: res.char, x: ent.x, y: ent.y });
            this.renderAll();
          });
        }

        const encMkBtn = document.getElementById('encMakeoverBtn');
        if (encMkBtn) {
          encMkBtn.addEventListener('click', () => {
            this.openCharacterProfileModal(char.id);
          });
        }
        document.getElementById('encPinBoardBtn').addEventListener('click', () => {
          window.AudioSys.play('thread');
          if (char.gender === 'M' || window.RelationshipOrientation.sameAllowed(char)) s.selectedMaleId = char.id;
          else s.selectedFemaleId = char.id;
          this.closeEncounter();
          this.setTab('matchboard');
          this.renderAll();
        });
      }
    },

    closeEncounter() {
      const snap = this._encounterScrollSnap;
      this.activeEncounter = null;
      document.getElementById('encounterDrawer').classList.add('is-hidden');
      this._encounterScrollSnap = null;
      if (snap) this.restoreScrollState(snap);
    },

    // ====================== 顶栏与场景栏渲染 ======================
    renderAll() {
      const s = window.GameEngine.state;
      if (!s) return;

      const mode = document.getElementById('rtSaveMode');
      if(mode) mode.hidden=!window.GameEngine.isSandbox();
      const countyButton=document.getElementById('openInboxBtn');
      const count=window.N2?.selectedId()?window.N2.unread():window.CountyChronicle.readInbox(window.GameEngine).length+window.HouseholdRelations.getAlerts(window.GameEngine).length+window.MarriageReconciliation.list(window.GameEngine).length+window.PrivateCompanionLetters.list(window.GameEngine).length;
      if(countyButton){
        const badge=document.getElementById('utilityInboxCount');
        badge.textContent=count>99?'99+':String(count);
        badge.hidden=count===0;
        countyButton.setAttribute('aria-label',(window.N2?.selectedId()?'个人来信':'县城来信')+(count?`，${count} 封待处理`:''));
        countyButton.classList.toggle('county-unread',count>0);
      }

      const shopObj = window.GAME_CONFIG.SHOP_TIERS[s.shopTier - 1];
      const lvObj = window.GAME_CONFIG.MATCHMAKER_LEVELS.find(l => l.level === s.level) || window.GAME_CONFIG.MATCHMAKER_LEVELS[0];
      const repVal = window.GameEngine.getTotalReputation();
      const repTier = window.GameEngine.getReputationTier();
      const fest = window.GameEngine.getCurrentFestival();

      document.getElementById('topShopLevel').textContent = `${shopObj.name} · Lv.${s.level} ${lvObj.title}`;
      document.getElementById('topDateText').textContent = window.GameEngine.getDateString();
      document.getElementById('topFestivalText').textContent = `风向 ${window.M3TownEffects.summary()}${fest?' · '+fest.name+'：'+fest.bonusDesc:''}`;
      document.getElementById('topMoneyText').textContent = `¥${s.money.toLocaleString()}`;
      const pauseBtn = document.getElementById('pauseOrdersBtn');
      if (pauseBtn) {
        pauseBtn.textContent = s.pausedOrders ? '⏸ 暂停接单中' : '营业接单中';
        pauseBtn.classList.toggle('btn-paused-active', Boolean(s.pausedOrders));
      }
      document.getElementById('topRepText').textContent = `${repVal} · ${repTier.name}`;
      document.getElementById('topDealsText').textContent = `${s.stats.totalDeals} 对`;

      document.getElementById('dossierCountText').textContent = `(${s.members.length})`;
      document.getElementById('marriageCountText').textContent = `(${s.marriages.length})`;
      const mdEl = document.getElementById('manageDatingCount');
      if (mdEl) {
        const activeRelCount = (s.friends ? s.friends.length : 0) + (s.dating ? s.dating.length : 0);
        mdEl.textContent = activeRelCount > 0 ? `(${activeRelCount})` : '';
      }

      this.renderWorldBars();
      this.renderActiveTab();
    },

    renderWorldBars() {
      const s = window.GameEngine.state;
      const cfg = window.GAME_CONFIG;
      const strip = document.getElementById('sceneQuickStrip');
      const actor=window.N2?.actor(),town=window.N2Town;
      const left=strip.scrollLeft;

      strip.innerHTML = Object.values(cfg.SCENES).map((sc) => {
        const locked = town?town.locked(sc):s.level < sc.unlockLevel;
        const isCur = this.world?.mode === 'scene' && s.currentScene === sc.id;
        const isGolden = sc.goldenPeriods.includes(s.period) || (sc.weekendHot && (s.day % 7 >= 5));
        const cnt = actor?town.nearby(sc).length:sc.id === 'shop' ? s.walkIns.length : (s.sceneCandidates[sc.id] || []).length;
        const stamp = actor&&town.read(sc.id).stamp;
        return `<button type="button" class="scene-tab ${isCur ? 'is-current' : ''} ${isGolden ? 'is-golden' : ''}"
                  data-goto-scene="${sc.id}" ${locked ? 'disabled' : ''} ${isCur?'aria-current="location"':''}
                  title="${locked ? 'Lv.' + sc.unlockLevel + ' 解锁' : actor?sc.name+' · '+town.host(sc).name+(stamp?' · 已集章':''):sc.desc}">
                  ${town?town.name(sc):sc.shortName}${locked ? ' Lv.' + sc.unlockLevel : stamp?' ✓':cnt>0?' · '+cnt:''}
                </button>`;
      }).join('');
      strip.scrollLeft=left;
      const active=strip.querySelector('.is-current');
      if(active&&strip.scrollWidth>strip.clientWidth){
        const dx=active.getBoundingClientRect().left-strip.getBoundingClientRect().left;
        if(dx<-.5||dx+active.offsetWidth>strip.clientWidth+1)strip.scrollLeft+=dx-(strip.clientWidth-active.offsetWidth)/2;
      }
      const prev=document.getElementById('n2PrevStreet'),next=document.getElementById('n2NextStreet');
      const edges=()=>{
        prev.disabled=strip.scrollLeft<1;
        next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;
      };
      strip.onscroll=edges;
      prev.onclick=()=>strip.scrollLeft-=strip.clientWidth+4;
      next.onclick=()=>strip.scrollLeft+=strip.clientWidth+4;
      if(!this.stripObserver&&window.ResizeObserver){
        this.stripObserver=new ResizeObserver(edges);
        this.stripObserver.observe(strip);
      }
      edges();

      strip.querySelectorAll('[data-goto-scene]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.travelAndEnterScene(btn.dataset.gotoScene);
        });
      });

      const curSc = cfg.SCENES[s.currentScene] || cfg.SCENES.shop;
      const isMap = this.world && this.world.mode === 'county_map';
      document.getElementById('footerSceneName').textContent = isMap ? '临江县全景地图' : curSc.name;
      if (isMap) {
        document.getElementById('footerSceneFam').textContent = '点击任意建筑进入实景小地图';
        document.getElementById('footerSceneDesc').textContent = '金色边框代表当前时段人气最旺的黄金街区，成单或婚变会沿关系网泛起口碑涟漪。';
      } else if (curSc.id === 'shop') {
        document.getElementById('footerSceneFam').textContent = `门面等候 ${s.walkIns.length} 人`;
        document.getElementById('footerSceneDesc').textContent = '点击客人奉茶接待或摸底心事，点击墙上红线木板牵线，或点地图出门寻访。';
      } else {
        const famVal = s.scenes[curSc.id]?.familiarity || 0;
        const famTier = window.GameEngine.getFamiliarityTier(curSc.id);
        document.getElementById('footerSceneFam').textContent = `熟悉度 ${famVal}/100 (${famTier.name})`;
        document.getElementById('footerSceneDesc').textContent = curSc.desc;
      }
      const refBtn = document.getElementById('refreshStreetBtn');
      if (refBtn) {
        refBtn.textContent = curSc.id === 'shop' ? '派传单招新客 (-¥60)' : '寻访新面孔';
      }
      if(actor){
        const row=town.read(curSc.id);
        document.getElementById('footerSceneFam').textContent=isMap?`已收集 ${town.progress().stamps} 枚印章`:
          `熟悉度 ${row.familiarity||0}/100 · ${town.host(curSc).name}${row.stamp?' · 已集章':''}`;
        document.getElementById('footerSceneDesc').textContent=isMap?'点地标前往，金边表示当下热闹，✓ 表示已集章。':
          curSc.id==='shop'?'点红娘聊街坊小事，找客人喝茶，墙上可以翻手账。':'点名牌走近搭话。找当地熟人搭把手，收集街区印章。';
        if(refBtn)refBtn.textContent=isMap?'返回街景':curSc.id==='shop'?'换个茶座':'寻访新面孔';
      }
    },

    renderActiveTab() {
      const snap = this.captureScrollState();
      if (this.activeTab === 'matchboard') this.renderMatchboard();
      else if (this.activeTab === 'dossiers') this.renderDossiers();
      else if (this.activeTab === 'marriages') this.renderMarriagesAndRep();
      else if (this.activeTab === 'manage') this.renderManage();
      this.restoreScrollState(snap);
    },

    // ====================== Tab 1: 红线牵线软木板 ======================
    taskListHeading(title, count, label, level = 'h2') {
      return `<div class="task-list-heading">
        <${level} class="task-list-title">${this.escapeAttr(title)}</${level}>
        <span class="task-list-count" aria-label="${this.escapeAttr(label)}">${this.escapeAttr(String(count))}</span>
      </div>`;
    },

    renderDailyTodoRowsHtml(todoData) {
      const list = todoData.filteredItems || [];
      const limit = this.todoExpanded ? list.length : 4;
      const visible = list.slice(0, limit);
      if (list.length === 0) {
        return `
          <div class="focus-todo-empty task-list-empty">
            <span>当前筛选条件下暂无待办事项</span>
            ${(todoData.category !== 'all' || (this.todoSearch || '').trim()) ? `
              <button type="button" class="btn-subtle btn-xs" data-todo-reset="1">重置筛选</button>
            ` : ''}
          </div>
        `;
      }
      const rowsHtml = visible.map((it) => `
        <div class="focus-todo-row task-list-row tone-${it.tone || 'gold'}">
          <div class="focus-todo-main is-clickable" role="button" tabindex="0"
            data-todo-jump="${this.escapeAttr(it.targetKind || 'member')}"
            data-todo-id="${this.escapeAttr(it.targetId)}"
            data-todo-role="${this.escapeAttr(it.targetRole || '')}"
            data-todo-cat="${this.escapeAttr(it.category || '')}"
            title="点击精准定位到该对象并查看详情">
            <div class="focus-todo-title-line">
              <span class="focus-todo-cat task-list-status tone-${it.tone || 'gold'}">${it.icon} ${it.categoryLabel}</span>
              <span class="focus-todo-name">${this.escapeAttr(it.title)} <span class="todo-jump-arrow">↗</span></span>
            </div>
            <div class="focus-todo-reason">${this.escapeAttr(it.reason)}</div>
          </div>
          <div class="focus-todo-actions task-list-actions">
            <button type="button" class="btn-primary btn-xs task-list-action" data-todo-act="${it.actionType}" data-todo-id="${this.escapeAttr(it.targetId)}" data-todo-role="${this.escapeAttr(it.targetRole || '')}">${it.actionLabel}</button>
            ${it.secondaryActionType ? `
              <button type="button" class="btn-subtle btn-xs task-list-action" data-todo-act="${it.secondaryActionType}" data-todo-id="${this.escapeAttr(it.targetId)}" data-todo-role="${this.escapeAttr(it.targetRole || '')}">${it.secondaryActionLabel}</button>
            ` : ''}
          </div>
        </div>
      `).join('');

      const toggleMore = list.length > 4 ? `
        <div class="focus-todo-footer">
          <button type="button" class="focus-expand-btn task-list-action" data-todo-expand-toggle="1">
            ${this.todoExpanded ? `收起清单（仅看前 4 条）` : `展开全部待办（还有 ${list.length - 4} 条 · 共 ${list.length} 条）`}
          </button>
        </div>
      ` : '';

      return `<div class="focus-todo-list ${this.todoExpanded ? 'is-expanded' : ''}">${rowsHtml}</div>${toggleMore}`;
    },

    renderDailyFocusStrip() {
      const data = window.GameEngine.getDailyTodoData
        ? window.GameEngine.getDailyTodoData({ category: this.todoFilter, query: this.todoSearch })
        : null;
      if (!data || data.totalCount === 0) {
        return `
          <div class="focus-strip task-list-panel is-calm" aria-label="每日经营待办提醒">
            <div class="focus-header">
              ${this.taskListHeading('今日待办', 0, '0 项待办')}
              <span class="focus-calm-text">✨ 当前事务清闲，可专心牵线或出门逛街招新</span>
            </div>
          </div>
        `;
      }
      const unrevealedCount = data.counts.unrevealed || 0;
      const batchCount=window.DailyTodoAll.plan(window.GameEngine,{},data).actions.length;
      const qEsc = this.escapeAttr(this.todoSearch || '');
      const activeCatObj = (data.categories || []).find(c => c.id === data.category);
      const showCollapsedCatPill = !this.todoFiltersExpanded && activeCatObj && activeCatObj.id !== 'all';
      return `
        <div class="focus-strip task-list-panel is-filterable ${this.todoCollapsed ? 'is-collapsed' : ''}" aria-label="每日经营待办筛选面板">
          <div class="focus-header">
            <div class="focus-header-left">
              ${this.taskListHeading('今日待办', data.totalCount, `${data.totalCount} 项待办`)}
              ${showCollapsedCatPill ? `<span class="focus-active-cat-pill">当前：${activeCatObj.icon} ${activeCatObj.label}</span>` : ''}
            </div>
            <div class="focus-header-right">
              <button type="button" class="btn-subtle btn-xs" data-todo-process-batch
                title="列出当前筛选内可自动办理的待办，付费项目会先核对费用" ${data.filteredItems.length?'':'disabled'}>一键处理${batchCount?' · '+batchCount:''}</button>
              ${(data.category === 'unrevealed' && unrevealedCount > 0) ? `
                <button type="button" class="btn-subtle btn-xs" data-todo-reveal-all="1" title="花费 ¥100 一次性摸底全部在册会员">🔍 一键摸底 (-¥100)</button>
              ` : ''}
              <button type="button" class="focus-collapse-btn task-list-action" data-todo-toggle-filters="1" aria-expanded="${this.todoFiltersExpanded ? 'true' : 'false'}">
                ${this.todoFiltersExpanded ? '收起分类 ▴' : '分类筛选 ▾'}
              </button>
              <button type="button" class="focus-collapse-btn task-list-action" data-todo-collapse="1" aria-expanded="${this.todoCollapsed ? 'false' : 'true'}">
                ${this.todoCollapsed ? '展开清单 ▾' : '折叠清单 ▴'}
              </button>
            </div>
          </div>

          ${this.todoFiltersExpanded ? `
            <div class="focus-pill-bar" role="tablist" aria-label="待办分类筛选">
              ${data.categories.map((cat) => {
                const active = data.category === cat.id;
                const isZero = cat.count === 0 && cat.id !== 'all';
                return `
                  <button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}"
                    class="focus-pill tone-${cat.tone || 'gold'} ${active ? 'is-active' : ''} ${isZero ? 'is-zero' : ''}"
                    data-todo-cat="${cat.id}">
                    <span>${cat.icon}</span>
                    <span>${cat.label}</span>
                    <span class="focus-pill-count">${cat.count}</span>
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}

          ${this.todoCollapsed ? '' : `
            <div class="focus-search-row">
              <div class="focus-search-wrap">
                <input type="search" class="focus-search-input" data-todo-search="1"
                  placeholder="速查姓名、职业、区域或关键词…" value="${qEsc}" autocomplete="off" />
                <button type="button" class="focus-search-clear ${qEsc ? '' : 'is-hidden'}" data-todo-clear-search="1" aria-label="清空搜索">×</button>
              </div>
              <span class="focus-match-meta" data-todo-match-meta="1">显示 ${data.filteredItems.length} 条</span>
            </div>
            <div class="focus-todo-body" data-todo-body="1">
              ${this.renderDailyTodoRowsHtml(data)}
            </div>
          `}
        </div>
      `;
    },

    pulseElementHighlight(el) {
      if (!el) return;
      try {
        if (typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } catch (e) {}
      el.classList.remove('jump-highlight-pulse');
      void el.offsetWidth;
      el.classList.add('jump-highlight-pulse');
      setTimeout(() => {
        if (el && el.classList) el.classList.remove('jump-highlight-pulse');
      }, 2200);
    },

    jumpToMember(memberId, opts = {}) {
      const s = window.GameEngine.state;
      const ch = (s.members || []).find(m => m.id === memberId);
      if (!ch) {
        this.toast('未找到该会员档案（可能已成婚或退会）', 'warn');
        return false;
      }
      if (!opts.keepTab) {
        if (this.dossierFilter && this.dossierFilter !== 'all') {
          this.dossierFilter = 'all';
        }
        this.dossierSearch = '';
        this.dossierTarget = memberId;
        this.setTab('dossiers');
        const card = document.querySelector(`[data-dossier-card="${memberId}"]`);
        if (card) {
          setTimeout(() => this.pulseElementHighlight(card), 40);
        }
      }
      if (opts.openProfile) {
        this.openCharacterProfileModal(ch.id);
      }
      return true;
    },

    jumpToMarriage(marriageId, opts = {}) {
      const s = window.GameEngine.state;
      const mar = (s.marriages || []).find(m => m.id === marriageId);
      if (!mar) {
        this.toast('未找到该已婚家庭档案（可能已归档或离异）', 'warn');
        return false;
      }
      if (!opts.keepTab) {
        this.setTab('marriages');
        this.renderMarriagesAndRep();
        const row = document.querySelector(`[data-marriage-row="${marriageId}"]`);
        if (row) {
          setTimeout(() => this.pulseElementHighlight(row), 40);
        }
      }
      if (opts.openSpouseChat) {
        const pending = window.GameEngine.getPendingMarriageSecrets ? window.GameEngine.getPendingMarriageSecrets(mar) : [];
        let role = opts.role;
        if (role !== 'male' && role !== 'female') {
          if (pending.length > 0 && mar.male && pending[0].memberId === mar.male.id) role = 'male';
          else role = 'female';
        }
        const spouse = mar[role] || mar.female || mar.male;
        if (spouse) {
          this.openCharacterProfileModal(spouse, { isMarried: true, marriageId: mar.id, role });
        }
      }
      return true;
    },

    jumpToCommission(commissionId) {
      this.manageSubTab = 'overview';
      this.setTab('manage');
      const list = document.getElementById('commissionList');
      const target = [...(list?.querySelectorAll('[data-commission-card]') || [])]
        .find(card => card.dataset.commissionCard === commissionId) || list;
      if (target) {
        setTimeout(() => this.pulseElementHighlight(target), 40);
      }
      return true;
    },

    jumpToTodoTarget(targetKind, targetId, targetRole = '', category = '') {
      const keepTab = this.activeTab === 'manage' && this.manageSubTab === 'todo';
      if (targetKind === 'marriage') {
        const openChat = category === 'unrevealed_secret';
        // 不开聊天时留在待办页等于没反应，所以直接去家庭卡。
        return this.jumpToMarriage(targetId, { openSpouseChat: openChat, role: targetRole, keepTab: keepTab && openChat });
      }
      if (targetKind === 'commission') {
        return this.jumpToCommission(targetId);
      }
      return this.jumpToMember(targetId, { openProfile: true, keepTab });
    },

    executeTodoAction(act, targetId, targetRole = '') {
      const s = window.GameEngine.state;
      const keepTab = this.activeTab === 'manage' && this.manageSubTab === 'todo';
      if (act === 'cheer') {
        const res = window.GameEngine.cheerMember(targetId);
        if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'tea' : 'warn');
        this.toast(res.msg, res.ok ? 'jade' : 'warn');
        this.renderAll();
        this.jumpToMember(targetId, { openProfile: false, keepTab });
        return;
      }
      if (act === 'tea_verify') {
        const ch = (s.members || []).find(m => m.id === targetId);
        if (!ch) {
          this.toast('未找到该会员档案', 'warn');
          return;
        }
        this.jumpToMember(targetId, { openProfile: false, keepTab });
        if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('tea');
        this.openEncounter({ type: 'member_visit', char: ch, x: 156, y: 120 });
        return;
      }
      if (act === 'profile') {
        this.jumpToMember(targetId, { openProfile: true, keepTab });
        return;
      }
      if (act === 'chat_secret') {
        this.jumpToMarriage(targetId, { openSpouseChat: true, role: targetRole, keepTab });
        return;
      }
      if (act === 'revisit') {
        this.jumpToMarriage(targetId, { openSpouseChat: false, keepTab });
        const res = window.GameEngine.revisitCouple(targetId, 'phone');
        if (!res.ok) {
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
          this.toast(res.msg, 'warn');
          return;
        }
        if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.visitEvent ? 'match' : 'tea');
        this.toast(res.msg, res.visitEvent ? 'gold' : 'jade');
        this.openRevisitModal(res.marriage, res.report, res.visitEvent);
        this.renderAll();
        return;
      }
      if (act === 'baby_gift') {
        const res = window.GameEngine.sendBabyGift(targetId);
        if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
        this.toast(res.msg, res.ok ? 'gold' : 'warn');
        this.renderAll();
        this.jumpToMarriage(targetId, { openSpouseChat: false, keepTab });
        return;
      }
      if (act === 'marriage_tab') {
        this.jumpToMarriage(targetId, { openSpouseChat: false });
        return;
      }
      if (act === 'commission_tab') {
        this.jumpToCommission(targetId);
      }
    },

    bindTodoBodyEvents(stripEl) {
      if (!stripEl) return;
      const bodyEl = stripEl.querySelector('[data-todo-body]');
      if (!bodyEl) return;

      bodyEl.querySelectorAll('[data-todo-jump]').forEach((el) => {
        const doJump = () => {
          this.jumpToTodoTarget(el.dataset.todoJump, el.dataset.todoId, el.dataset.todoRole || '', el.dataset.todoCat || '');
        };
        el.addEventListener('click', doJump);
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            doJump();
          }
        });
      });

      bodyEl.querySelectorAll('[data-todo-act]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.executeTodoAction(btn.dataset.todoAct, btn.dataset.todoId, btn.dataset.todoRole || '');
        });
      });

      const expandBtn = bodyEl.querySelector('[data-todo-expand-toggle]');
      if (expandBtn) {
        expandBtn.addEventListener('click', () => {
          this.todoExpanded = !this.todoExpanded;
          const fresh = window.GameEngine.getDailyTodoData({ category: this.todoFilter, query: this.todoSearch });
          bodyEl.innerHTML = this.renderDailyTodoRowsHtml(fresh);
          this.bindTodoBodyEvents(stripEl);
        });
      }

      const resetBtn = bodyEl.querySelector('[data-todo-reset]');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.todoFilter = 'all';
          this.todoSearch = '';
          this.todoExpanded = false;
          this.saveTodoUiPrefs();
          this.renderAll();
        });
      }
    },

    bindDailyFocusStrip(container) {
      if (!container) return;
      const stripEl = container.querySelector('.focus-strip');
      if (!stripEl) return;

      stripEl.querySelectorAll('button[data-todo-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.todoFilter = btn.dataset.todoCat || 'all';
          this.todoCollapsed = false;
          this.todoExpanded = false;
          this.saveTodoUiPrefs();
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('click');
          this.renderAll();
        });
      });

      const toggleFiltersBtn = stripEl.querySelector('[data-todo-toggle-filters]');
      if (toggleFiltersBtn) {
        toggleFiltersBtn.addEventListener('click', () => {
          this.todoFiltersExpanded = !this.todoFiltersExpanded;
          this.saveTodoUiPrefs();
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('click');
          this.renderAll();
        });
      }

      const collapseBtn = stripEl.querySelector('[data-todo-collapse]');
      if (collapseBtn) {
        collapseBtn.addEventListener('click', () => {
          this.todoCollapsed = !this.todoCollapsed;
          this.saveTodoUiPrefs();
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('click');
          this.renderAll();
        });
      }

      const batchBtn=stripEl.querySelector('[data-todo-process-batch]');
      batchBtn?.addEventListener('click',()=>{
        window.DailyTodoAll.open(this,{category:this.todoFilter,query:this.todoSearch});
      });
      const revealAllBtn = stripEl.querySelector('[data-todo-reveal-all]');
      if (revealAllBtn) {
        revealAllBtn.addEventListener('click', () => {
          const res = window.GameEngine.revealAllMembersInfo(100);
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          this.renderAll();
        });
      }

      const searchInput = stripEl.querySelector('[data-todo-search]');
      const clearBtn = stripEl.querySelector('[data-todo-clear-search]');
      const matchMeta = stripEl.querySelector('[data-todo-match-meta]');
      const bodyEl = stripEl.querySelector('[data-todo-body]');

      const applySearchOnly = () => {
        const fresh = window.GameEngine.getDailyTodoData({ category: this.todoFilter, query: this.todoSearch });
        if (clearBtn) clearBtn.classList.toggle('is-hidden', !(this.todoSearch || '').trim());
        if (matchMeta) matchMeta.textContent = `显示 ${fresh.filteredItems.length} 条`;
        if(batchBtn){
          const n=window.DailyTodoAll.plan(window.GameEngine,{},fresh).actions.length;
          batchBtn.disabled=!fresh.filteredItems.length;batchBtn.textContent='一键处理'+(n?' · '+n:'');
        }
        if (bodyEl) {
          bodyEl.innerHTML = this.renderDailyTodoRowsHtml(fresh);
          this.bindTodoBodyEvents(stripEl);
        }
      };

      if (searchInput) {
        searchInput.addEventListener('input', (e) => {
          this.todoSearch = e.target.value;
          applySearchOnly();
        });
      }

      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          this.todoSearch = '';
          if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
          }
          applySearchOnly();
        });
      }

      this.bindTodoBodyEvents(stripEl);
    },

    profileMatchboardMember(id) {
      const eng=window.GameEngine,s=eng.state;
      const member=(s.members||[]).find(m=>m.id===id);
      if(!member||member.status!=='single'||!(member.age>=18)||member.dead||member.deceased||member.arrested||
        window.MonasticLife?.isUnavailable(eng,id))return null;
      const pairs=[...(s.marriages||[]).filter(m=>m&&!eng.isMarriageArchived(m)),...(s.dating||[]),...(s.friends||[])];
      if(pairs.some(p=>p?.male?.id===id||p?.female?.id===id||(p?.outsideRelations||[]).some(r=>r?.person?.id===id)))return null;
      const owners=[...(s.members||[]),...pairs.flatMap(p=>[p?.male,p?.female,...(p?.outsideRelations||[]).map(r=>r?.person)])];
      const seen=new Set();
      for(let i=0;i<owners.length;i++){
        const person=owners[i];
        if(!person||seen.has(person))continue;
        seen.add(person);
        for(const row of window.HouseholdRelations.continuations(person)){
          if(row?.person?.id===id)return null;
          if(row?.person)owners.push(row.person);
        }
      }
      return member;
    },

    pinProfileToMatchboard(id) {
      const eng=window.GameEngine,s=eng.state,member=this.profileMatchboardMember(id),o=window.RelationshipOrientation;
      if(!member){this.toast('这位人物已不在可牵线的单身名单中。','warn');return false;}
      this.matchboardJumpId=id;
      if(this.matchboardNoExOnly&&member.exes?.length)this.matchboardNoExOnly=false;
      const peers=(s.members||[]).filter(p=>p&&(p.id!==id)&&p.status==='single'&&!eng.romanticPreferenceReason(member,p)&&
        !window.FamilyLife.related(eng,id,p.id)&&o.mutual(member,p)&&(!this.matchboardNoExOnly||!p.exes?.length));
      const suitableRight=member.gender==='F'&&o.of(member)==='hetero';
      const left=suitableRight?peers.find(p=>p.id===s.selectedMaleId)||peers[0]:null;
      if(left){
        s.selectedMaleId=left.id;
        s.selectedFemaleId=id;
      }else{
        s.selectedMaleId=id;
        s.selectedFemaleId=(peers.find(p=>p.id===s.selectedFemaleId)||peers[0])?.id||null;
      }
      this.closeModal();
      if(this.activeEncounter)this.closeEncounter();
      this.setTab('matchboard');
      const goToPin=()=>{
        if(this.activeTab!=='matchboard')return;
        const target=['selectMalePin','selectFemalePin'].map(key=>document.getElementById(key)).find(el=>el?.value===id)||
          document.getElementById('matchboardPinnedWaiting');
        target?.scrollIntoView({block:'nearest'});
        target?.focus({preventScroll:true});
      };
      if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>setTimeout(goToPin,30));else goToPin();
      eng.saveGame();
      return true;
    },

    renderMatchboard() {
      const pane = document.getElementById('pane-matchboard');
      const s = window.GameEngine.state;
      const cfg = window.GAME_CONFIG;

      const pools = window.GameEngine.getMatchboardPools
        ? window.GameEngine.getMatchboardPools(this.allowFreePair,this.matchboardJumpId)
        : { singles: [], leftPool: [], rightPool: [], sideA: null, autoSameSex: false };
      const singles = pools.singles;
      const noExFilter = (arr) => this.matchboardNoExOnly ? arr.filter(m => !(Array.isArray(m.exes) && m.exes.length > 0)) : arr;
      const males = noExFilter(pools.leftPool);
      const females = singles.filter(m => m.gender === 'F');
      if (males.length > 0 && !males.some(m => m.id === s.selectedMaleId)) {
        s.selectedMaleId = males[0].id;
      }
      const left=males.find(p=>p.id===s.selectedMaleId);
      const rightPool=noExFilter(pools.rightCandidatesFor?.(left)||pools.rightPool);
      const autoSameSex=!this.allowFreePair&&left?.orientation==='same_sex';
      if(!rightPool.some(p=>p.id===s.selectedFemaleId)){
        s.selectedFemaleId=rightPool[0]?.id||null;
      }

      if (males.length === 0 || rightPool.length === 0) {
        pane.innerHTML = `
          ${this.renderDailyFocusStrip()}
          ${this.renderWeeklyGoalStrip()}
          <div class="empty-state-box">
            <h2 class="section-heading" style="margin-top:0;">红线牵线木板</h2>
            ${this.matchboardJumpId&&[s.selectedMaleId,s.selectedFemaleId].includes(this.matchboardJumpId)?
              `<p id="matchboardPinnedWaiting" tabindex="-1" role="status">已选中 ${this.escapeAttr(singles.find(p=>p.id===this.matchboardJumpId)?.name||'该会员')}，暂无可选择的搭档。</p>`:''}
            <p class="advice-line">${this.matchboardNoExOnly ? '当前筛选下没有合适的候选，可切换会员或关闭「仅看无前任」。' :
              left?'这位会员暂无取向相容的候选，可切换会员。':`当前在库会员不足，现有女会员 ${females.length} 位。`}</p>
            ${males.length>1?`<label class="family-activity-picker">切换牵线会员 <select id="emptyMatchboardLeft">${males.map(p=>
              `<option value="${this.escapeAttr(p.id)}" ${p.id===s.selectedMaleId?'selected':''}>${this.escapeAttr(this.personOptionLabel(p))}</option>`).join('')}</select></label>`:''}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              ${this.matchboardNoExOnly ? '<button type="button" class="btn-primary" id="btnResetNoExFilter">关闭「仅看无前任」筛选</button>' : ''}
              <button type="button" class="btn-subtle" id="btnToggleFreePair" aria-pressed="${this.allowFreePair}">${this.allowFreePair?'同性强制匹配：开 ✓':'同性强制匹配：关'}</button>
              <button type="button" class="btn-primary" id="btnEmptyGoMap">打开临江县地图逛街</button>
              <button type="button" class="btn-subtle" id="btnEmptyGoDossier">查看在场与档案</button>
            </div>
          </div>
        `;
        this.bindDailyFocusStrip(pane);
        const rstNoEx = document.getElementById('btnResetNoExFilter');
        if (rstNoEx) rstNoEx.addEventListener('click', () => { this.matchboardNoExOnly = false; this.renderMatchboard(); });
        document.getElementById('btnToggleFreePair')?.addEventListener('click',()=>{
          this.allowFreePair=!this.allowFreePair;this.renderMatchboard();document.getElementById('btnToggleFreePair')?.focus();
        });
        document.getElementById('emptyMatchboardLeft')?.addEventListener('change',e=>{
          s.selectedMaleId=e.target.value;this.renderMatchboard();
          (document.getElementById('selectMalePin')||document.getElementById('emptyMatchboardLeft'))?.focus();
        });
        const goMap = document.getElementById('btnEmptyGoMap');
        if (goMap) goMap.addEventListener('click', () => this.switchWorldView('county_map'));
        const goDos = document.getElementById('btnEmptyGoDossier');
        if (goDos) goDos.addEventListener('click', () => this.setTab('dossiers'));
        return;
      }

      const pair = window.GameEngine.evaluatePair(s.selectedMaleId, s.selectedFemaleId);
      const pairKey = `${s.selectedMaleId}|${s.selectedFemaleId}`;
      const recSpot = window.GameEngine.recommendDateSpot ? window.GameEngine.recommendDateSpot(s.selectedMaleId, s.selectedFemaleId) : null;
      if (recSpot && this.lastAutoDatePairKey !== pairKey) {
        this.selectedDateSpot = recSpot.spotId;
        this.lastAutoDatePairKey = pairKey;
      }
      const { male, female, maleView, femaleView, bond, forceTotal } = pair;

      const threadColor = pair.canNormalMarry ? '#d62828' : (forceTotal > 0 ? '#9c5221' : '#b8252a');
      const threadDash = (maleView.total < 40 || femaleView.total < 40) && forceTotal < 100 ? 'stroke-dasharray="6 4"' : '';

      const renderCard = (person, view, isMale) => {
        const list = isMale ? males : rightPool;
        const wName = cfg.WEALTH_TIERS[person.wealthTier].name;
        const tName = person.knownMainTrait ? (cfg.MAIN_TRAITS[person.mainTrait] || cfg.MAIN_TRAITS.honest).name : '性格待摸底';
        const knownNote=person.unlockedHidden?(cfg.HIDDEN_TRAITS||[]).find(h=>h.id===person.hiddenTrait)?.name:null;
        const vClass = view.mood === 'heart' ? 'verdict-heart' : (view.mood === 'hesitate' ? 'verdict-hesitate' : 'verdict-disgust');
        return `
          <div class="polaroid-card">
            <select class="polaroid-select" id="${isMale ? 'selectMalePin' : 'selectFemalePin'}" aria-label="${isMale ? '选择男方会员' : '选择女方会员'}">
              ${list.map(p => `<option value="${p.id}" ${p.id === person.id ? 'selected' : ''}>${p.starred ? '★ ' : ''}${this.escapeAttr(this.personOptionLabel(p))} (${this.escapeAttr(p.age)}岁·${this.escapeAttr(p.job)})</option>`).join('')}
            </select>
            <div class="polaroid-art clickable-avatar" data-profile-id="${person.id}" title="点击头像查看完整资料与使用道具">
              ${window.PortraitEngine.renderPortraitSVG(person, { mood: view.mood, ignoreDivorce: true })}
            </div>
            <div class="polaroid-verdict ${vClass}">
              <span>${person.gender === 'M' ? '男方态度' : '女方态度'}：${view.verdict}</span>
              <span class="polaroid-score">${pair.insightLevel === 'fuzzy' ? '~' : view.total + '分'}</span>
            </div>
            <p class="polaroid-thought">「${view.thought}」</p>
            <div style="font-size:var(--fs-sm);color:var(--text-muted);margin-top:4px;display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;">
              <span><span class="marriage-badge ${(person.marriageCount || 0) === 0 ? 'is-unmarried' : ''}" style="margin-left:0;margin-right:4px;">${window.GameEngine.getMarriageCountShort(person, false)}</span>${person.preferFirstMarriage ? '<span class="marriage-badge" style="margin-left:0;margin-right:4px;background:rgba(196,138,32,0.14);color:#8a5a10;border-color:rgba(196,138,32,0.35);">只找头婚</span>' : ''}${person.preferNoEx ? '<span class="marriage-badge" style="margin-left:0;margin-right:4px;background:rgba(184,37,42,0.11);color:var(--accent-red);border-color:rgba(184,37,42,0.28);">介意有前任</span>' : ''}${person.preferIntl ? '<span class="marriage-badge" style="margin-left:0;margin-right:4px;background:rgba(43,108,176,0.12);color:#2b6cb0;border-color:rgba(43,108,176,0.32);">偏好跨国恋</span>' : ''}${(Array.isArray(person.exes) && person.exes.length > 0) ? `<span class="ex-badge" title="${this.escapeAttr(person.exes.map(x => (x.label || (x.relationType === 'spouse' ? '前配偶' : '前任')) + '：' + x.name + (x.relationType === 'spouse' && x.yearsMarried >= 1 ? '(婚' + x.yearsMarried + '年)' : '')).join('、'))}">${(() => { const sc = person.exes.filter(x => x.relationType === 'spouse').length; const dc = person.exes.length - sc; return [sc ? '前配偶×' + sc : '', dc ? '前任×' + dc : ''].filter(Boolean).join('·') || ('前任×' + person.exes.length); })()}</span>` : ''}家境${wName} · ${tName} · ${person.unlockedHidden ? (knownNote?`<span class="portrait-known-note">已解心事：${this.escapeAttr(knownNote)}</span>`:'心事已解') : '<span class="secret-warn-pill">⚠ 未解锁心事·婚后或埋雷</span>'}</span>
              <button type="button" class="btn-subtle" style="font-size:11px;padding:2px 6px;" data-open-tea="${person.id}">喝茶</button>
            </div>
          </div>
        `;
      };

      pane.innerHTML = `
        ${this.renderWeeklyGoalStrip()}
        <div class="corkboard-stage">
          <div class="cork-pair-grid">
            <svg class="red-thread-svg" viewBox="0 0 200 24" aria-hidden="true">
              <path d="M 30 4 Q 100 25 170 4" fill="none" stroke="${threadColor}" stroke-width="2" ${threadDash} />
              <circle cx="100" cy="14.5" r="3.3" fill="${threadColor}" stroke="#f9e2af" stroke-width="1" />
            </svg>
            ${renderCard(male, maleView, true)}
            ${renderCard(female, femaleView, false)}
          </div>
        </div>

        <div class="match-analysis">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <h2 class="section-heading" style="margin:0;">双向眼缘拆解与牵线安排</h2>
            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
              <button type="button" class="btn-subtle" id="btnToggleNoExOnly" style="font-size:12px;">${this.matchboardNoExOnly ? '仅看无前任 ✓' : '不限前任'}</button>
              <button type="button" class="btn-subtle ${this.allowFreePair ? 'is-active' : ''}" id="btnToggleFreePair" aria-pressed="${this.allowFreePair}" style="font-size:12px;${this.allowFreePair ? 'background:rgba(184,37,42,0.12);border-color:rgba(184,37,42,0.45);color:var(--accent-red);font-weight:600;' : ''}">${this.allowFreePair ? '同性强制匹配：开 ✓' : '同性强制匹配：关'}</button>
              <button type="button" class="btn-subtle" id="btnSuggestMatch">✨ 本周最稳一对</button>
              <button type="button" class="btn-subtle" id="btnCycleTopMatch">🎲 换一组高分速配</button>
            </div>
          </div>
          ${(pair.chemistryTags && pair.chemistryTags.length) ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">${pair.chemistryTags.map(t => `<span style="font-size:11px;padding:2px 8px;border-radius:99px;background:${t.tone === 'warn' ? 'rgba(180,60,50,0.12)' : 'rgba(45,120,90,0.12)'};color:${t.tone === 'warn' ? 'var(--accent-red)' : 'var(--accent-jade)'};">${t.label}</span>`).join('')}</div>` : ''}
          ${(() => {
            const eng = window.GameEngine;
            const banners = [];
            if (eng.getCelebrityMarriageProfile) {
              const cp = eng.getCelebrityMarriageProfile(male, female);
              if (cp && cp.hasCelebrity) {
                banners.push(`<p class="advice-line" style="margin:4px 0 8px;border-left-color:${cp.isStableCircle ? 'var(--accent-jade)' : 'var(--accent-red)'};background:${cp.isStableCircle ? 'rgba(45,120,90,0.08)' : 'rgba(184,37,42,0.08)'};"><strong>${cp.badge}</strong>：${cp.hint}</p>`);
              }
            }
            if (eng.getInternationalMarriageProfile) {
              const ip = eng.getInternationalMarriageProfile(male, female);
              if (ip && (ip.isInternational || ip.hasFaithDiff)) {
                banners.push(`<p class="advice-line" style="margin:4px 0 8px;border-left-color:${ip.sameFaith ? 'var(--accent-jade)' : '#2b6cb0'};background:${ip.sameFaith ? 'rgba(45,120,90,0.08)' : 'rgba(43,108,176,0.09)'};"><strong>${ip.badge}</strong>：${ip.hint}</p>`);
              }
            }
            if (eng.isPoliceJob && eng.isUnderworldJob && ((eng.isPoliceJob(male.job) && eng.isUnderworldJob(female.job)) || (eng.isPoliceJob(female.job) && eng.isUnderworldJob(male.job)))) {
              banners.push(`<p class="advice-line" style="margin:4px 0 8px;border-left-color:#b81d24;background:rgba(184,29,36,0.10);"><strong>🚨 警匪禁忌预警</strong>：一方是警务人员，另一方涉足江湖黑社会！贸然领证结婚将当场触发协查抓捕导致婚礼失败！</p>`);
            }
            const outfitRx = window.M3Clothing?.workshopReaction?.(male.id, 'date') || window.M3Clothing?.workshopReaction?.(female.id, 'date');
            if (outfitRx) {
              banners.push(`<p class="advice-line" style="margin:4px 0 8px;border-left-color:#963b4a;background:rgba(150,59,74,0.08);"><strong>套装联动（${outfitRx.count}/${outfitRx.total}）</strong>：${this.escapeAttr(outfitRx.text)}</p>`);
            }
            return banners.join('');
          })()}
          <p class="advice-line">${pair.gapAdvice}</p>
          ${[[male,female],[female,male]].map(([a,b])=>window.CareerDisclosure.markup(window.GameEngine,
            window.CareerDisclosure.context(window.GameEngine,a.id,b.id,true),this.escapeAttr,
            this.careerMatchFeedback?.actor===a.id&&this.careerMatchFeedback?.peer===b.id?this.careerMatchFeedback.msg:'')).join('')}

          <div class="score-bars-grid">
            ${this.renderBarRow('男方 · 明面/外观', maleView.breakdown.surface + maleView.breakdown.appearance, 60)}
            ${this.renderBarRow('女方 · 明面/外观', femaleView.breakdown.surface + femaleView.breakdown.appearance, 60)}
            ${this.renderBarRow('男方 · 家境/性格', maleView.breakdown.wealth + maleView.breakdown.personality, 40, 'jade')}
            ${this.renderBarRow('女方 · 家境/性格', femaleView.breakdown.wealth + femaleView.breakdown.personality, 40, 'jade')}
          </div>

          ${bond.lastFeedback ? `<p class="advice-line" style="border-left-color:var(--accent-gold)">${bond.lastFeedback}</p>` : ''}

          ${pair.canNormalMarry ? `
            <button type="button" class="btn-jade" id="btnNormalMarry" data-marry-action="normal" style="margin-bottom:10px;">
              两情相悦 · 拍板欢喜领证（收谢媒大红包）
            </button>
          ` : ''}
          ${pair.canForceMarry ? `
            <button type="button" class="btn-primary" id="btnForceMarryTop" data-marry-action="forced" style="width:100%;margin-bottom:10px;background-color:var(--accent-warn);">
              🔥 强扭值已满（${forceTotal}/100）· 立即勉强拍板办酒成婚
            </button>
          ` : ''}

          <div class="match-relation-actions">
            <button type="button" class="btn-subtle" id="btnAddFriendPair" title="在双方的朋友台账保留纯友谊；双方成年后仅不再互相配对">
              🤝 新增双边朋友
            </button>
            ${pair.canStartDating ? `
              <button type="button" class="btn-primary" id="btnStartDating" title="确立男女朋友关系，移入「经营与活动 → 交往」跟踪">
                💕 确定交往（移入交往列表）
              </button>
            ` : ''}
          </div>

          <div class="date-planner-row">
            <select class="date-spot-select" id="dateSpotSelect" aria-label="选择约会地点">
              ${cfg.DATE_SPOTS.map(sp => {
                const freeTea = sp.id === 'milktea_date' && s.alliances.includes('ally_milktea');
                const isRec = recSpot && recSpot.spotId === sp.id;
                return `<option value="${sp.id}" ${sp.id === this.selectedDateSpot ? 'selected' : ''}>
                  ${isRec ? '★推荐 · ' : ''}${sp.name} (${freeTea ? '联盟免费' : '成本¥' + sp.cost} · 收约见费¥50)
                </option>`;
              }).join('')}
            </select>
            <button type="button" class="btn-primary" id="btnStartDate" ${pair.canDate ? '' : 'disabled'}>
              安排约会 (${bond.dates}/3)
            </button>
          </div>
          ${recSpot ? `
            <div class="date-rec-hint">
              <span class="date-rec-badge">✨ 自动匹配推荐场地</span>
              <span>${recSpot.spot.name} · ${this.escapeAttr(recSpot.reason)}</span>
            </div>
          ` : ''}

          <div style="display:flex;gap:8px;margin-bottom:6px;">
            <button type="button" class="btn-subtle" data-tea-btn="${male.id}" style="flex:1">找${male.name}喝茶摸底</button>
            <button type="button" class="btn-subtle" data-tea-btn="${female.id}" style="flex:1">找${female.name}喝茶摸底</button>
          </div>

          <details class="force-drawer" ${forceTotal > 0 ? 'open' : ''}>
            <summary>人情说合与强扭道具（当前强扭值 ${forceTotal}/100 · 强扭易触发日后离婚反噬）</summary>
            ${pair.canForceMarry ? `
              <button type="button" class="btn-primary" id="btnForceMarry" data-marry-action="forced" style="width:100%;margin-top:8px;background-color:var(--accent-warn)">
                强扭值已满 · 勉强拍板办酒成婚（收谢媒费，初始满意度极低）
              </button>
            ` : ''}
            <div class="force-list">
              ${cfg.FORCE_ITEMS.map((it) => {
                const locked = s.level < it.unlockLevel;
                return `
                  <div class="list-item-row">
                    <div class="item-main">
                      <p class="item-title">${it.name}（强扭+${it.forceVal} · ${it.cost === 0 ? '免费' : '¥' + it.cost}）</p>
                      <p class="item-desc">${it.desc}</p>
                    </div>
                    <button type="button" class="btn-subtle" data-force-item="${it.id}" ${locked ? 'disabled' : ''}>
                      ${locked ? 'Lv.' + it.unlockLevel : '施展'}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </details>
        </div>
      `;

      this.bindDailyFocusStrip(pane);
      pane.querySelectorAll('[data-career-choice]').forEach(btn=>btn.addEventListener('click',()=>{
        const {careerActor:actor,careerPeer:peer,careerChoice:choice}=btn.dataset;
        const out=window.CareerDisclosure.set(window.GameEngine,actor,peer,choice);
        this.careerMatchFeedback={actor,peer,msg:out.msg};
        this.renderMatchboard();
        pane.querySelector('[data-career-disclosure][open] summary')?.focus({preventScroll:true});
      }));
      document.getElementById('selectMalePin').addEventListener('change', (e) => {
        window.AudioSys.play('thread');
        s.selectedMaleId = e.target.value;
        this.renderMatchboard();
      });
      document.getElementById('selectFemalePin').addEventListener('change', (e) => {
        window.AudioSys.play('thread');
        s.selectedFemaleId = e.target.value;
        this.renderMatchboard();
      });

      pane.querySelectorAll('[data-profile-id]').forEach((el) => {
        el.addEventListener('click', () => {
          this.openCharacterProfileModal(el.dataset.profileId);
        });
      });

      pane.querySelectorAll('[data-open-tea], [data-tea-btn]').forEach((el) => {
        el.addEventListener('click', () => {
          const cid = el.dataset.openTea || el.dataset.teaBtn;
          const ch = s.members.find(m => m.id === cid);
          if (ch) {
            window.AudioSys.play('tea');
            this.openEncounter({ type: 'member_visit', char: ch, x: 156, y: 120 });
          }
        });
      });

      if (window.R4Worker?.scorePairs && males.length && rightPool.length) {
        const snapshot = s;
        window.R4Worker.scorePairs(males, rightPool, { limit: 10, channel: 'matchboardPairs' }).promise.then(answer => {
          if (answer?.ok && !answer.cancelled && window.GameEngine?.state === snapshot) {
            this.workerTopPairs = answer.result;
          }
        });
      }

      const cycleTopBtn = document.getElementById('btnCycleTopMatch');
      if (cycleTopBtn) {
        cycleTopBtn.addEventListener('click', async () => {
          const res = await window.M3Tools.suggest({
            noExOnly: this.matchboardNoExOnly,
            allowFreePair: this.allowFreePair,
            cycle: true,
            currentPairKey: `${s.selectedMaleId}|${s.selectedFemaleId}`
          });
          if (!res) return;
          if (!res.ok) {
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast(res.msg || '暂无可推荐的配对组合', 'warn');
            return;
          }
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('thread');
          this.toast(res.msg, 'gold');
          this.renderMatchboard();
        });
      }

      const noExBtn = document.getElementById('btnToggleNoExOnly');
      if (noExBtn) {
        noExBtn.addEventListener('click', () => {
          this.matchboardNoExOnly = !this.matchboardNoExOnly;
          this.renderMatchboard();
        });
      }
      const addFrBtn = document.getElementById('btnAddFriendPair');
      if (addFrBtn) {
        addFrBtn.addEventListener('click', () => {
          const res = window.GameEngine.addFriendPair(male.id, female.id);
          if (!res || !res.ok) {
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast((res && res.msg) || '暂无法移入朋友列表', 'warn');
            return;
          }
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('thread');
          this.toast(res.msg, 'jade');
          this.renderAll();
        });
      }
      const startDateRelBtn = document.getElementById('btnStartDating');
      if (startDateRelBtn) {
        startDateRelBtn.addEventListener('click', () => {
          const res = window.GameEngine.startDating(male.id, female.id);
          if (!res || !res.ok) {
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast((res && res.msg) || '暂无法确立交往关系', 'warn');
            return;
          }
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('match');
          this.toast(res.msg, 'gold');
          this.renderAll();
        });
      }
      const fpBtn = document.getElementById('btnToggleFreePair');
      if (fpBtn) {
        fpBtn.addEventListener('click', () => {
          this.allowFreePair = !this.allowFreePair;
          this.renderMatchboard();
          document.getElementById('btnToggleFreePair')?.focus();
        });
      }
      const sugBtn = document.getElementById('btnSuggestMatch');
      if (sugBtn) {
        sugBtn.addEventListener('click', async () => {
          const res = await window.M3Tools.suggest();
          if (!res) return;
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          window.AudioSys.play('thread');
          this.toast(res.saved === false ? '推荐仅在本页生效，未写入存档。' : res.msg, res.saved === false ? 'warn' : 'gold');
          this.renderMatchboard();
        });
      }

      const spotSel = document.getElementById('dateSpotSelect');
      if (spotSel) {
        spotSel.addEventListener('change', (e) => {
          this.selectedDateSpot = e.target.value;
        });
      }

      const btnDate = document.getElementById('btnStartDate');
      if (btnDate) {
        btnDate.addEventListener('click', () => {
          this.openDateTheaterModal(male.id, female.id, this.selectedDateSpot);
        });
      }

      pane.querySelectorAll('[data-marry-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const isForced = btn.dataset.marryAction === 'forced';
          const res = window.GameEngine.finalizeMarriage(male.id, female.id, isForced);
          if (!res || !res.ok) {
            if (res && res.arrested) return;
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast((res && res.msg) || '暂无法办理成婚领证', 'warn');
            return;
          }
        });
      });

      pane.querySelectorAll('[data-force-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.applyForceItem(male.id, female.id, btn.dataset.forceItem);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          window.AudioSys.play(res.backfired ? 'warn' : 'thread');
          this.toast(res.msg, res.backfired ? 'warn' : 'gold');
          this.renderAll();
        });
      });
    },

    renderBarRow(label, val, max, colorCls = '') {
      const pct = Math.max(4, Math.min(100, Math.round((val / max) * 100)));
      const fuzzy = window.GameEngine.state.skills.insight < 22;
      return `
        <div class="score-row">
          <div class="score-row-head">
            <span>${label}</span>
            <strong>${fuzzy ? '约' + Math.round(pct / 10) * 10 + '%' : val + '/' + max}</strong>
          </div>
          <div class="bar-track"><div class="bar-fill ${colorCls}" style="width:${pct}%"></div></div>
        </div>
      `;
    },

    // ====================== Tab 2: 现场人物与在库档案册 ======================
    // ====================== Tab 3: 婚后冷暖跟踪与口碑五维 ======================
    renderRelationshipPerson(person, label, action) {
      const inner=`<span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(person,{mode:'avatar',decorative:true})}</span>
        <span class="relationship-identity"><strong>${this.escapeAttr(person.name)}</strong><span class="item-desc">${this.escapeAttr(label)}</span>
          ${action?.detail?`<small class="relationship-meta">${this.escapeAttr(action.detail)}</small>`:''}</span>`;
      const actionAttrs=action?.fromProfile?`data-profile-outside-link="${this.escapeAttr(action.id)}"`:
        action?`data-office-profile="${this.escapeAttr(action.id)}" data-office-role="${this.escapeAttr(action.role)}"`:'';
      return action?`<button type="button" class="relationship-person relationship-profile-link" ${actionAttrs} aria-label="查看${this.escapeAttr(person.name)}的个人资料">${inner}</button>`:
        `<span class="relationship-person">${inner}</span>`;
    },

    renderOutsidePortraits(m) {
      const h=window.HouseholdRelations;
      return h.getVisible(window.GameEngine,m).map(row=>{
        const label=h.states[row.state],owner=m[row.lead].name;
        return `<button type="button" class="outside-avatar ${row.state==='pressured'?'outside-avatar-warn':''}" data-outside-mid="${this.escapeAttr(m.id)}" data-outside-id="${this.escapeAttr(row.id)}" title="${this.escapeAttr(row.person.name+' · '+owner+' 的第三者 · '+label)}">
          <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(row.person,{mode:'avatar'})}</span>
          <span class="outside-name">${this.escapeAttr(row.person.name)}</span>
          <span class="outside-owner">${this.escapeAttr(owner)}的第三者</span>
          <span class="outside-badge">${row.pendingNewPartner?'原'+(row.state==='open'?'开放':row.state==='pressured'?'受压':'待协商')+' · 新配偶待确认':row.state==='open'?'自愿开放':row.state==='pressured'?'受压维持':'待协商'}</span>
        </button>`;
      }).join('');
    },

    pregnancyDaysLeft(info) {
      return Number.isFinite(Number(info?.remaining))?Math.max(0,Math.ceil(Number(info.remaining))):0;
    },

    renderHouseholdChildren(m,pregnancySnapshot=null) {
      const e=window.GameEngine,h=window.HouseholdRelations;
      const visible=h.adults(e);
      const children=(m.children||[]).map((child,i)=>({child,key:String(child?.id||m.id+':child:'+i)})).filter(x=>x.child);
      const pregnancies=[m.male,m.female].map(p=>({person:p,info:window.FamilyLife.pregnancyInfo(e,p,{includeAnonymous:false})})).filter(r=>r.info);
      const spousePlans=[m.male,m.female].filter(p=>p?.gender==='F')
        .map(person=>({person,plan:window.SpousePregnancy.status(e,m,person.id,{activeOnly:true})})).filter(x=>x.plan?.active);
      const knownMothers=new Set([...pregnancies,...spousePlans].map(x=>x.person?.id));
      const outsidePregnancies=(pregnancySnapshot?.get(m.id)||(pregnancySnapshot?[]:h.pregnanciesInHousehold(e,m)))
        .filter(info=>info?.motherId&&!info.private&&!knownMothers.has(info.motherId)&&knownMothers.add(info.motherId));
      const plan=visible?m.familyChildPlan:null;
      const pending=plan?h.childPlanRemaining(e,m):null;
      const pendingLabel=plan?.kind==='care'?'共同照护计划':plan?.kind==='pressure_birth'?'受压子女计划':'亲生子女计划';
      const showPending=pending!==null&&Boolean(plan)&&(plan.kind==='care'||!outsidePregnancies.length);
      if(!showPending&&!children.length&&!pregnancies.length&&!spousePlans.length&&!outsidePregnancies.length)return '';
      const dueDays=[...pregnancies.map(x=>x.info),...spousePlans.map(x=>x.plan),...outsidePregnancies].map(info=>this.pregnancyDaysLeft(info));
      const nextDue=dueDays.length?Math.min(...dueDays):null;
      return `<details class="outside-child-panel">
        <summary>家庭照护 · ${children.length} 位子女${nextDue!==null?' · 距预产期 '+nextDue+' 天':showPending?' · 有计划进行中':''}</summary>
        ${pregnancies.map(({person,info})=>`<p>${this.escapeAttr(person.name)} · 怀孕中 · 距预产期 ${this.pregnancyDaysLeft(info)} 天 · 父亲：未知</p>`).join('')}
        ${spousePlans.map(({person,plan})=>`<p>${this.escapeAttr(person.name)} · 怀孕中 · ${plan.detached?'原怀孕计划继续':plan.pressured?'夫妻受压计划':'夫妻自愿计划'} · 距预产期 ${this.pregnancyDaysLeft(plan)} 天</p>`).join('')}
        ${outsidePregnancies.map(info=>`<p class="household-pregnancy-line">${this.escapeAttr(info.motherName||'孕期当事人')} · 怀孕中 · 距预产期 ${this.pregnancyDaysLeft(info)} 天</p>`).join('')}
        ${showPending?`<p>进行中的${pendingLabel} · 还需 ${pending} 个月${plan.proposerName?' · 提出方：'+this.escapeAttr(plan.proposerName):''}</p>`:''}
        ${children.length?`<ul class="family-child-list">${children.map(({child,key})=>`<li>
          <button type="button" class="btn-subtle family-child-link" data-household-child="${this.escapeAttr(key)}" data-household-child-mid="${this.escapeAttr(m.id)}">
            <strong>${this.escapeAttr(child.nickname||'未取乳名')}</strong>
            <span>${e.formatChildAge(e.getChildAgeMonths(child))} · ${visible&&child.householdOrigin?this.escapeAttr(child.householdOrigin):'在册子女'}</span>
          </button>
          ${child.fatherUnknown?`<p>母亲：${this.escapeAttr(window.MonasticKin.parentText(e,child.householdParentIds?.[0],child.householdParentLabels?.[0]||'未登记'))} · 父亲：未知</p>`:visible&&child.householdParentLabels?.length?`<p>亲生父母：${child.householdParentLabels.map((n,i)=>this.escapeAttr(window.MonasticKin.parentText(e,child.householdParentIds?.[i],n))).join('、')}</p>`:''}
          ${visible&&child.householdCareStatus?`<p>${this.escapeAttr(child.householdCareStatus)}${child.householdBirthSupport?' · 抚恤金 ¥'+Number(child.householdBirthSupport).toLocaleString():''}</p>`:''}
        </li>`).join('')}</ul>`:''}
        ${children.length?`<button type="button" class="btn-subtle btn-xs" data-family-growth="${this.escapeAttr(m.id)}">查看家庭成长事件</button>`:''}
        <p>子女不占成人头像位置；照护安排不等同于法定监护登记。</p>
      </details>`;
    },

    openChildLife(key,viewerId=null,onBack=null,feedback='') {
      const e=window.GameEngine,life=window.FamilyLife,g=window.FamilyGrowth, row=life.view(e,key,viewerId);
      if(!row){this.toast('这份子女档案目前不可查看。','warn');return;}
      const child=row.child,age=life.age(e,child),status=life.status(e,row);
      const parentageTests=life.parentageTestOptions(e,key,viewerId);
      const secret=Boolean(row.secretRef&&window.SecretFamily.forPerson(e,viewerId).some(r=>r.child?.id===key));
      const education=!status.adult?g.education(e,child):null, adult=status.grown;
      const home=(e.state.marriages||[]).find(m=>m.id===row.familyId&&!e.isMarriageArchived(m));
      const wait=home&&!secret?g.cooldown(e,home):0;
      const rerender=result=>{
        if(result.ok)this.renderAll();
        this.openChildLife(key,viewerId,onBack,result.msg);
      };
      this.openModal(`
        <h2 class="section-heading">${this.escapeAttr(child.nickname||'子女档案')} · ${e.formatChildAge(age)}</h2>
        <p class="item-desc">${secret?'秘密子女 · 独立不会自动曝光。':''}${child.fatherUnknown?'母亲：'+this.escapeAttr(window.MonasticKin.parentText(e,row.parents[0]?.id,row.parents[0]?.name||'未登记'))+' · 父亲：未知':row.parents.length?' 亲生父母：'+row.parents.map(p=>this.escapeAttr(window.MonasticKin.parentText(e,p.id,p.name))).join('、'):''}</p>
        ${child.custodianName?`<p class="item-desc">跟随照护：${this.escapeAttr(window.MonasticKin.parentText(e,child.custodianId,child.custodianName))}（不改变亲生父母）</p>`:''}
        <section class="family-child-controls" aria-label="亲子鉴定">
          <h3>亲子鉴定</h3>
          <label class="family-activity-picker" for="childParentagePerson">比对人物
            <select id="childParentagePerson" ${parentageTests.length?'':'disabled'}>
              <option value="">${parentageTests.length?'请选择':'暂无可比对人物'}</option>
              ${parentageTests.map(x=>`<option value="${this.escapeAttr(x.id)}">${this.escapeAttr(x.name)}</option>`).join('')}
            </select>
          </label>
          <button type="button" id="childParentageTest" class="btn-subtle" disabled>亲子鉴定 · ¥${life.parentageTestFee}</button>
          <p class="item-desc" id="childParentageResult" role="status">只比对已有的亲生记录，不改变登记，也不通知家人。无法判定不扣费。</p>
        </section>
        ${feedback?`<p class="county-plan" id="childLifeFeedback" role="status">${this.escapeAttr(feedback)}</p>`:''}
        ${education?.stage?`<section class="county-plan"><h3>${education.stage.title}</h3>
          <p>${education.done?'已安排':wait?`这个家庭 ${wait} 天后可处理下一件成长事项。`:this.escapeAttr(education.stage.intro)}</p>
          ${education.done?'':education.stage.choices.map(a=>`<button type="button" class="btn-subtle" data-private-education="${a.key}" ${wait||e.state.money<a.fee?'disabled':''}>${a.label} · ${a.fee?'¥'+a.fee:'免费'}</button>`).join('')}
        </section>`:''}
        ${adult?`<p class="county-plan">已独立 · ${this.escapeAttr(life.personFor(e,adult).job)} · ${this.escapeAttr(life.personFor(e,adult).edu)}${adult.registered?'':` · 今天可在${this.escapeAttr(window.GAME_CONFIG.SCENES[life.currentScene(e,adult)]?.name||'街区')}偶遇`}</p>
          <button type="button" class="btn-subtle" id="childLifeProfile">查看成年人物详情</button>`:status.adult?`
          <p class="item-desc">${status.staying?'当前选择留在家里，也可以再决定独立。':'已满 18 岁，可以留在家中，也可以独立。'}</p>
          <button type="button" class="btn-subtle" id="childLifeStay" ${status.staying?'disabled':''}>留在家里</button>
          <button type="button" class="btn-primary" id="childLifeLeave">独立生活</button>`:
          '<p class="item-desc">满 18 岁后，可以选择留在家里或独立。</p>'}
        ${e.canUseSandboxTools()?`<details class="sb-section" id="childLifeAgeTest">
          <summary>沙盒：只改这位子女的年龄</summary>
          <label><input type="checkbox" id="childLifeAgeEnabled" ${child.sandboxAge?'checked':''}> 启用年龄覆盖</label>
          <label>设为几岁（0–18）<input type="number" id="childLifeAgeValue" min="0" max="18" step="1" value="${child.sandboxAge?.years??Math.min(18,Math.floor(age/12))}"></label>
          <button type="button" class="btn-subtle" id="childLifeAgeSave">保存年龄设置</button>
          <p class="item-desc">不改父母年龄。关闭后恢复自然年龄；独立后不能改回未成年。</p>
        </details>`:''}
        <button type="button" class="btn-subtle" id="childLifeBack">${onBack?'返回':'关闭'}</button>`);
      const testSelect=document.getElementById('childParentagePerson');
      const testButton=document.getElementById('childParentageTest');
      const testResult=document.getElementById('childParentageResult');
      const refreshTest=msg=>{
        const item=life.parentageTestOptions(e,key,viewerId).find(x=>x.id===testSelect.value);
        testButton.disabled=!item;
        testButton.textContent=item?.result?'查看已鉴定结果':'亲子鉴定 · ¥'+life.parentageTestFee;
        testResult.textContent=msg||(item?.result?`${item.name}：${item.result==='biological'?'亲生':'非亲生'}（已鉴定）。`:
          '只比对已有的亲生记录，不改变登记，也不通知家人。无法判定不扣费。');
      };
      testSelect.addEventListener('change',()=>refreshTest());
      testButton.addEventListener('click',()=>{
        const out=life.compareParentage(e,key,viewerId,testSelect.value);
        if(out.ok)this.renderAll();
        refreshTest(out.msg);
      });
      document.getElementById('childLifeBack').addEventListener('click',()=>onBack?onBack():this.closeModal());
      document.getElementById('childLifeStay')?.addEventListener('click',()=>rerender(life.choose(e,key,'stay',viewerId)));
      document.getElementById('childLifeLeave')?.addEventListener('click',()=>rerender(life.choose(e,key,'leave',viewerId)));
      document.getElementById('childLifeProfile')?.addEventListener('click',()=>{
        const person=life.personFor(e,adult), linked=this.resolveLinkedProfile(person.id);
        this.openCharacterProfileModal(person,{...linked?.openOpts,privateFamilyViewer:viewerId,profileBackLabel:'返回子女档案',
          onProfileBack:()=>this.openChildLife(key,viewerId,onBack)});
      });
      document.getElementById('childLifeAgeSave')?.addEventListener('click',()=>{
        const input=document.getElementById('childLifeAgeValue');
        const enabled=document.getElementById('childLifeAgeEnabled').checked;
        rerender(life.overrideAge(e,key,viewerId,enabled?(input.value===''?NaN:Number(input.value)):null));
        const panel=document.getElementById('childLifeAgeTest');if(panel)panel.open=true;
      });
      document.querySelectorAll('[data-private-education]').forEach(btn=>btn.addEventListener('click',()=>{
        rerender(g.chooseFromProfile(e,key,viewerId,btn.dataset.privateEducation));
      }));
    },

    openFamilyGrowth(mid,feedback='',back=null) {
      const eng=window.GameEngine,g=window.FamilyGrowth,m=eng.state.marriages.find(x=>x.id===mid);
      const rows=g.list(eng,m), wait=g.cooldown(eng,m);
      this.openModal(`
        <h2 class="section-heading">家庭成长事件</h2>
        <p class="item-desc">同一位孩子的每个阶段只处理一次。同一家庭每 30 天可处理一件，免费方案同样可以成长。</p>
        ${wait?`<p class="item-desc" id="familyGrowthWait">家庭冷却：还需 ${wait} 天。</p>`:''}
        ${feedback?`<p class="county-plan" id="familyGrowthFeedback" tabindex="-1" role="status">${this.escapeAttr(feedback)}</p>`:''}
        ${rows.length?rows.map(({key,child,age,stage,history,done})=>{
          const name=this.escapeAttr(child.nickname||'未取乳名'), scores=child.growthScores||{};
          return `<section class="county-plan family-growth-card">
            <h3>${name} · ${age===0?'新生儿':eng.formatChildAge(age)}</h3>
            <p class="item-desc">身心 ${Number(scores.well??50)} / 100 · 学习 ${Number(scores.learn??50)} / 100</p>
            ${stage?`<p><strong>${stage.title}</strong>${done?' · 已安排':' · '+stage.intro}</p>`:'<p>已成年，可决定是否独立生活。</p>'}
            ${!stage||eng.canUseSandboxTools()?`<button type="button" class="btn-subtle" data-life-child="${this.escapeAttr(key)}">${stage?'子女档案与沙盒年龄':'成年与独立安排'}</button>`:''}
            ${stage&&!done?`<div class="family-growth-actions">${stage.choices.map(a=>{
              const blocked=wait>0||eng.state.money<a.fee;
              return `<button type="button" class="btn-subtle" data-growth-child="${this.escapeAttr(key)}" data-growth-stage="${stage.key}" data-growth-choice="${a.key}" ${blocked?'disabled':''}>
              <strong>${a.label}</strong><span>${a.fee?'¥'+a.fee:'免费'} · 身心 +${a.well} · 学习 +${a.learn} · 家庭满意度 +${a.sat}${!wait&&eng.state.money<a.fee?' · 余额不足':''}</span>
              </button>`;
            }).join('')}</div>`:''}
            ${history.length?`<details><summary>成长记录（${history.length} 项）</summary>${history.map(x=>`<p class="item-desc">${this.escapeAttr(x.date||'')} · ${this.escapeAttr(x.title||'')}：${this.escapeAttr(x.choice||'')}</p>`).join('')}</details>`:''}
          </section>`;
        }).join(''):'<p class="item-desc">当前家庭没有可查看的子女档案。</p>'}
        <div class="county-choices"><button type="button" class="btn-primary" id="familyGrowthClose">${back?'返回个人资料':'返回婚后页面'}</button></div>`);
      document.querySelectorAll('[data-life-child]').forEach(btn=>btn.addEventListener('click',()=>{
        this.openChildLife(btn.dataset.lifeChild,null,()=>this.openFamilyGrowth(mid,'',back));
      }));
      document.getElementById('familyGrowthClose').addEventListener('click',()=>back?back():this.closeModal());
      document.getElementById('familyGrowthFeedback')?.focus({preventScroll:true});
      document.querySelectorAll('[data-growth-choice]').forEach(btn=>btn.addEventListener('click',()=>{
        const r=g.choose(eng,mid,btn.dataset.growthChild,btn.dataset.growthStage,btn.dataset.growthChoice);
        if(r.ok)this.renderAll();
        this.openFamilyGrowth(mid,r.msg,back);
      }));
    },

    renderOpenInvite(m) {
      const h=window.HouseholdRelations,e=window.GameEngine;
      if(!h.adults(e)||!(m.male?.age>=18&&m.female?.age>=18)||e.isMarriageArchived(m))return '';
      return `<div class="outside-invite-row" role="group" aria-label="第三方邀请">
        <button type="button" class="btn-subtle btn-xs outside-invite" data-outside-invite="${this.escapeAttr(m.id)}">公开邀请第三方</button>
        <button type="button" class="btn-subtle btn-xs outside-invite" data-secret-invite="${this.escapeAttr(m.id)}">偷偷邀请第三方</button>
      </div>`;
    },

    renderSingleMarriageActions(m) {
      const anniversary=window.GameEngine.getMarriageAnniversaryInfo?.(m);
      return `
      <div class="marriage-card-actions">
        ${this.renderLedgerCareButton('marriages',m.id)}
        <button type="button" class="btn-subtle" data-marriage-counsel="${this.escapeAttr(m.id)}">🌸 开解忍耐度 (免费)</button>
        ${anniversary?.pendingYear?`<button type="button" class="btn-subtle" data-celebrate-anniv="${this.escapeAttr(m.id)}">🎂 办${anniversary.pendingYear}周年庆 (¥${anniversary.redEnvelope})</button>`:''}
        <button type="button" class="btn-subtle" data-care-id="${m.id}" data-care-act="date_gift">
          纪念日小聚 (-¥${m.forced ? 380 : 200} / +9)
        </button>
        <button type="button" class="btn-subtle" data-care-id="${m.id}" data-care-act="heart_talk">
          真心话调解 (眼力≥26 / +11)
        </button>
        <button type="button" class="btn-subtle" data-care-id="${m.id}" data-care-act="counsel">
          婚姻经营辅导 (-¥300 / +13)
        </button>
        <button type="button" class="btn-primary" style="font-size:12px;padding:4px 10px;" data-revisit-id="${m.id}" data-revisit-mode="phone">
          电话回访 (免费)
        </button>
        <button type="button" class="btn-primary" style="font-size:12px;padding:4px 10px;" data-revisit-id="${m.id}" data-revisit-mode="visit" title="拎果篮上门回访（-¥30，满意度+4），约50%概率触发随机上门偶遇事件（暖心回礼/萌娃互动/隐忧线索）">
          上门回访 (-¥30) <span class="visit-badge-hint">或触发事件</span>
        </button>
        <button type="button" class="btn-subtle btn-salon" data-salon-id="${m.id}" title="举办夫妻默契沙龙，直接提升长期契合度 +4~6 与满意度 +6（每月每户1次）">
          💫 默契沙龙 (-¥80 / 契合+4)
        </button>
        ${(() => {
          const pendSec = window.GameEngine.getPendingMarriageSecrets ? window.GameEngine.getPendingMarriageSecrets(m) : [];
          const targetRole = (pendSec.length > 0 && m.male && pendSec[0].memberId === m.male.id) ? 'male' : 'female';
          if (pendSec.length > 0) {
            return `<button type="button" class="btn-primary btn-secret-chat" data-profile-married="${m.id}:${targetRole}" title="与有心事的一方谈心，彻底化解未解心事并恢复满意度与契合度">💬 谈心解心事 (${pendSec.length})</button>`;
          }
          return `<button type="button" class="btn-subtle" style="font-size:12px;padding:4px 10px;" data-profile-married="${m.id}:female" title="打开伴侣资料并叙旧谈心">💬 婚后谈心</button>`;
        })()}
        <button type="button" class="btn-subtle" style="font-size:12px;padding:4px 10px;" data-slice-theater="${m.id}" title="围观这对夫妻本月的生活小剧场（免费 · 高契合甜蜜升温，低契合可能爆发激烈争吵或婚姻危机）">
          🎭 夫妻小剧场
        </button>
        ${(Array.isArray(m.children) && m.children.some(c => !c.gifted)) ? `
          <button type="button" class="btn-subtle" style="font-size:12px;padding:4px 10px;color:var(--accent-jade);border-color:rgba(45,120,90,0.4);" data-baby-gift="${m.id}">
            🎁 送满月贺礼 (-¥60)
          </button>
        ` : ''}
        <button type="button" class="btn-archive-subtle" data-archive-id="${m.id}">
          归档封存
        </button>
        <button type="button" class="btn-danger-subtle" data-divorce-id="${m.id}">
          劝离婚
        </button>
      </div>
      ${m.lastLedgerCare?`<p class="item-desc">${this.escapeAttr(m.lastLedgerCare)}</p>`:''}`;
    },

    bindSingleMarriageActions(pane) {
      pane.querySelectorAll('[data-marriage-counsel]').forEach(btn=>btn.addEventListener('click',()=>{
        const r=window.GameEngine.batchCounselPatienceMarriages([btn.dataset.marriageCounsel]);
        this.toast(r.msg,r.ok?'jade':'warn');
        this.renderAll();
      }));
      pane.querySelectorAll('[data-ledger-care][data-ledger-kind="marriages"]').forEach(btn=>btn.addEventListener('click',()=>{
        btn.disabled=true;
        const r=window.GameEngine.purchaseLedgerCare('marriages',btn.dataset.ledgerCare);
        this.toast(r.msg,r.ok?'jade':'warn');
        this.renderAll();
      }));
      pane.querySelectorAll('[data-profile-married]').forEach((el) => {
        el.addEventListener('click', () => {
          const [mid, role] = el.dataset.profileMarried.split(':');
          const mar = window.GameEngine.state.marriages.find(x => x.id === mid);
          if (mar && mar[role]) this.openCharacterProfileModal(mar[role], { isMarried: true, marriageId: mar.id, role });
        });
      });

      pane.querySelectorAll('[data-archive-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.openArchiveConfirmModal(btn.dataset.archiveId);
        });
      });

      pane.querySelectorAll('[data-baby-gift]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.sendBabyGift(btn.dataset.babyGift);
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          if (res.ok && window.AudioSys && window.AudioSys.play) window.AudioSys.play('match');
          this.renderAll();
        });
      });

      pane.querySelectorAll('[data-divorce-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.openAdviseDivorceModal(btn.dataset.divorceId);
        });
      });

      pane.querySelectorAll('[data-salon-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.hostCoupleHarmonySalon(btn.dataset.salonId);
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          this.renderAll();
        });
      });

      pane.querySelectorAll('[data-slice-theater]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.triggerMarriedSliceOfLife(btn.dataset.sliceTheater);
          if (!res.ok) {
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          const tier = res.tier || 'warm';
          const isBad = tier === 'crisis' || tier === 'conflict';
          if (window.AudioSys && window.AudioSys.play) {
            window.AudioSys.play(isBad ? 'warn' : (tier === 'mixed' ? 'tea' : 'match'));
          }
          const v = res.vignette;
          const m = res.marriage;
          const fmtD = (n) => (n >= 0 ? `+${n}` : `${n}`);
          const artHtml = (window.EventArt && window.EventArt.renderBanner)
            ? `<div style="margin-bottom:10px;">${window.EventArt.renderBanner(v.artMood || (isBad ? 'affair_crisis' : 'warm_anniversary'), v.title)}</div>`
            : '';
          const titleIcon = tier === 'crisis' ? '⛈️ 婚姻危机小剧场' : (tier === 'conflict' ? '⚡ 夫妻矛盾小剧场' : (tier === 'mixed' ? '🌤️ 婚后小插曲' : '🎭 婚后小剧场'));
          const statColor = isBad ? 'var(--accent-red)' : (tier === 'mixed' ? '#8a5a10' : 'var(--accent-jade)');
          const closeLabel = isBad ? '赶紧去安抚修复' : (tier === 'mixed' ? '记进手账' : '真甜，记进手账');
          this.toast(res.msg, isBad ? 'warn' : (tier === 'mixed' ? 'gold' : 'jade'));
          this.openModal(`
            <h2 class="section-heading">${titleIcon} · ${v.title}</h2>
            ${artHtml}
            <p class="advice-line" style="margin-bottom:10px;${isBad ? 'border-left-color:var(--accent-red);' : ''}">${v.desc}</p>
            <p class="item-desc" style="margin-bottom:${isBad ? '8px' : '14px'};color:${statColor};font-weight:600;">
              ${m.male.name} & ${m.female.name}：满意度 ${fmtD(v.sat)} · 契合度 ${fmtD(v.comp)} · 双方忍耐度 ${fmtD(v.pat)}
            </p>
            ${isBad ? `<p class="item-desc" style="margin:0 0 14px;color:var(--accent-red);">⚠️ 契合度与忍耐度受损，出轨与离婚风险上升，建议尽快安排「婚后谈心 / 默契沙龙 / 婚姻经营辅导」修复！</p>` : ''}
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn-primary" id="btnCloseSliceTheater">${closeLabel}</button>
            </div>
          `);
          const cBtn = document.getElementById('btnCloseSliceTheater');
          if (cBtn) cBtn.addEventListener('click', () => this.closeModal());
          this.renderAll();
        });
      });

      pane.querySelectorAll('[data-celebrate-anniv]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.celebrateAnniversary(btn.dataset.celebrateAnniv);
          if (!res || !res.ok) {
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast((res && res.msg) || '暂无法举办周年庆贺', 'warn');
            return;
          }
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('match');
          this.openAnniversaryModal(res);
          this.renderAll();
        });
      });

      pane.querySelectorAll('[data-revisit-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.revisitCouple(btn.dataset.revisitId, btn.dataset.revisitMode);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          window.AudioSys.play(res.visitEvent ? 'match' : 'tea');
          this.toast(res.msg, res.visitEvent ? 'gold' : 'jade');
          this.openRevisitModal(res.marriage, res.report, res.visitEvent);
          this.renderAll();
        });
      });

      pane.querySelectorAll('[data-care-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.careMarriedCouple(btn.dataset.careId, btn.dataset.careAct);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          window.AudioSys.play('tea');
          this.toast(res.msg, 'jade');
          this.renderAll();
        });
      });
    },

    marriageActionsOpen(key) {
      return openMarriageActions.get(window.GameEngine.state)?.has(key) ? ' open' : '';
    },

    bindMarriageActionFolds(pane) {
      const state=window.GameEngine.state;
      for(const details of pane.querySelectorAll('[data-marriage-action-fold]')){
        details.querySelector('summary').addEventListener('click',()=>{
          if(!openMarriageActions.has(state))openMarriageActions.set(state,new Set());
          const expanded=openMarriageActions.get(state),key=details.dataset.marriageActionFold;
          if(details.open)expanded.delete(key);else expanded.add(key);
        });
      }
    },

    renderHouseholdPrivateCases(m) {
      const h=window.HouseholdRelations,e=window.GameEngine;
      if(!h.adults(e)||e.isMarriageArchived(m))return '';
      const hidden=h.getHidden(e,m), visible=h.getVisible(e,m).length;
      const waiting=h.carryOverCandidates(m);
      if(!hidden.length&&!visible&&!waiting.length)return '';
      const mid=this.escapeAttr(m.id);
      const rows=[...hidden.map(row=>({row,lead:row.lead,waiting:false})),...waiting.map(item=>({...item,waiting:true}))];
      return `<details class="marriage-private-cases" data-marriage-private="${mid}">
        <summary>第三者 · ${hidden.length+visible} 段${hidden.length?`（未曝光 ${hidden.length} 段）`:''}${waiting.length?' · 候补 '+waiting.length+' 段':''}</summary>
        <p class="item-desc">仅事务所可见；查看不会曝光，也不会通知配偶。${visible?'已公开的关系可点家庭头像查看。':''}${waiting.length?'家庭最多 3 段在场关系，候补保留原状态，空出名额后自动补入。':''}</p>
        ${rows.map(({row,lead,waiting})=>`<button type="button" class="relationship-person relationship-profile-link marriage-private-person"
          data-marriage-private-profile="${mid}" data-private-row="${this.escapeAttr(row.id)}">
          <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(row.person,{mode:'avatar',decorative:true})}</span>
          <span class="relationship-identity"><strong>${this.escapeAttr(row.person.name)}</strong>
            <span class="item-desc">${this.escapeAttr(m[lead].name)}的第三者 · ${waiting?'候补保留 · '+this.escapeAttr(h.states[row.state]):'未曝光'}${row.coerced&&row.state==='hidden'?' · 受压':''}</span></span>
        </button>`).join('')}
      </details>`;
    },

    bindOutsideLinks(root) {
      root.querySelectorAll('[data-family-growth]').forEach(btn=>btn.addEventListener('click',()=>this.openFamilyGrowth(btn.dataset.familyGrowth)));
      root.querySelectorAll('[data-household-child]').forEach(btn=>btn.addEventListener('click',()=>{
        const e=window.GameEngine,m=e.state.marriages.find(x=>x.id===btn.dataset.householdChildMid),key=btn.dataset.householdChild;
        const child=window.FamilyLife.view(e,key);
        if(!m||!child)return;
        const viewer=[m.male,m.female].find(p=>p?.id&&(child.parents.some(x=>x.id===p.id)||child.careIds.includes(p.id)));
        // The family panel retains access for its household even if the parents are not both spouses.
        this.openChildLife(key,viewer?.id||null,()=>{
          this.closeModal();
          const current=[...root.querySelectorAll('[data-household-child]')].find(el=>el.dataset.householdChild===key&&el.dataset.householdChildMid===m.id);
          const panel=current?.closest('details');
          if(panel)panel.open=true;
          current?.focus({preventScroll:true});
        });
      }));
      root.querySelectorAll('[data-marriage-private-profile]').forEach(btn=>btn.addEventListener('click',()=>{
        const e=window.GameEngine,h=window.HouseholdRelations,mid=btn.dataset.marriagePrivateProfile,id=btn.dataset.privateRow;
        const m=e.state.marriages.find(x=>x.id===mid);
        const row=h.getHidden(e,m).find(x=>x.id===id)||h.carryOverCandidates(m).find(x=>x.row.id===id)?.row;
        if(!row)return this.toast('这段未曝光关系已不在私下名单中。','warn');
        this.openCharacterProfileModal(row.person,{outsideStyle:{desk:true,rowId:id},profileBackLabel:'返回婚后页面',
          onProfileBack:()=>{
            this.closeModal();
            const detail=[...root.querySelectorAll('[data-marriage-private]')].find(x=>x.dataset.marriagePrivate===mid);
            if(detail){
              detail.open=true;
              ([...detail.querySelectorAll('[data-private-row]')].find(x=>x.dataset.privateRow===id)||detail.querySelector('summary'))?.focus({preventScroll:true});
            }
          }
        });
      }));
      root.querySelectorAll('[data-outside-mid]').forEach(el=>el.addEventListener('click',()=>this.openOutsideCase(el.dataset.outsideMid,el.dataset.outsideId)));
      root.querySelectorAll('[data-outside-invite]').forEach(el=>el.addEventListener('click',()=>this.openOutsideInvite(el.dataset.outsideInvite)));
      root.querySelectorAll('[data-secret-invite]').forEach(el=>el.addEventListener('click',()=>this.openSecretInvite(el.dataset.secretInvite)));
    },

    openSecretInvite(mid,fixedLead=null,auto=false) {
      const eng=window.GameEngine,h=window.HouseholdRelations,m=eng.state.marriages.find(x=>x.id===mid);
      if(!m||!h.adults(eng)||eng.isMarriageArchived(m)||!(m.male?.age>=18&&m.female?.age>=18)){
        this.toast('只可在已开启成年剧情的婚后家庭发起。','warn');return;
      }
      this.openModal(`
        <h2 class="section-heading">偷偷邀请第三方</h2>
        <p class="encounter-speech">由一位配偶向名册中的成年单身会员发出邀请。普通邀请需本人同意，强扭则记为受压关系。配偶事前不知情，曝光后可能离婚并留下经历。</p>
        <div class="outside-options m3102-secret-options">
          <label>邀请方<select id="secretLead" ${fixedLead?'disabled':''}>${['male','female'].map(role=>`<option value="${role}" ${role===fixedLead?'selected':''}>${this.escapeAttr(this.personOptionLabel(m[role]))}</option>`).join('')}</select></label>
          <label>邀请模式<select id="secretMode"><option value="match">匹配引荐 · 较易成功</option><option value="direct">直接邀请 · 高服务费</option><option value="force">强扭 · 受压关系</option></select></label>
          <div class="secret-same-sex-row" id="secretSameSexRow" hidden>
            <label for="secretSameSex"><input id="secretSameSex" type="checkbox" aria-describedby="secretSameSexHelp"> 强扭时可选同性</label>
            <small id="secretSameSexHelp">勾选后会把同性成年单身会员加入候选；不会改变取向或算作同意。</small>
          </div>
          <label>搜姓名或职业<input type="search" id="secretSearch" placeholder="如 李、教师" maxlength="40"></label>
          <label>候选性别<select id="secretGender"><option value="">不限</option><option value="F">女</option><option value="M">男</option></select></label>
          <label style="grid-column:1/-1;">从在册会员中选择<select id="secretCandidate"></select></label>
        </div>
        <p class="item-desc" id="secretCandidateCount" role="status"></p>
        <p class="item-desc" id="m3102SecretDetails" hidden></p>
        <p class="item-desc" id="secretPreview" aria-live="polite"></p>
        <div class="secret-recruit-line">
          <button class="btn-subtle btn-xs" id="secretAutoMatch" type="button">自动匹配</button>
          <button class="btn-subtle btn-xs" id="secretRecruit" type="button" aria-describedby="secretRecruitHint">请社区推荐 3 人</button>
          <small class="item-desc" id="secretRecruitHint"></small>
        </div>
        <div class="county-choices"><button class="btn-primary" id="secretSend" type="button">发出私下邀请</button><button class="btn-subtle" id="secretRoster" type="button" hidden>私下关系与装扮</button><button class="btn-subtle" id="secretClose" type="button">返回</button></div>`);
      const field=id=>document.getElementById(id);
      const lead=field('secretLead'), mode=field('secretMode'),candidate=field('secretCandidate'),send=field('secretSend'),sameSex=field('secretSameSex');
      const forceOptions=()=>({includeSameSex:mode.value==='force'&&sameSex.checked});
      const search=field('secretSearch'),gender=field('secretGender'),recruit=field('secretRecruit');
      let candidates=[],total=0;
      const preview=()=>{
        const c=candidates.find(x=>x.person.id===candidate.value), terms=h.secretModes[mode.value];
        const details=field('m3102SecretDetails');
        details.hidden=!c;
        details.textContent=c?'职业：'+(c.person.job||'未登记')+
          (mode.value==='match'?' · 匹配 '+c.score:mode.value==='force'&&c.person.gender===m[lead.value].gender?' · 同性':''):'';
        send.disabled=!c;
        send.textContent=mode.value==='force'?`强扭 · 支出 ¥${terms.cost}`:'发出私下邀请';
        field('secretPreview').textContent=c?(mode.value==='force'?`支出 ¥${terms.cost} · ${forceOptions().includeSameSex?'含同性候选':'仅异性候选'} · 不改变原取向 · 不视为同意 · 更容易曝光`:
          `成功率 ${Math.round(Math.min(.92,c.base+terms.edge)*100)}% · 成交收入 ¥${terms.fee.toLocaleString()} · 未成交不收费`):total?'没有符合筛选条件的人。':'暂无此模式可邀请的成年单身会员。';
      };
      const refresh=(preferred=null)=>{
        const prev=typeof preferred==='string'?preferred:candidate.value;
        field('secretSameSexRow').hidden=mode.value!=='force';
        sameSex.disabled=mode.value!=='force';
        const available=h.secretCandidates(eng,m,lead.value,mode.value,forceOptions());
        total=available.length;
        const needle=search.value.trim().toLocaleLowerCase();
        candidates=available.filter(({person:p})=>(!gender.value||p.gender===gender.value)&&
          (!needle||[p.name,p.job].some(s=>String(s||'').toLocaleLowerCase().includes(needle))));
        field('secretCandidateCount').textContent=`当前显示 ${candidates.length} 人／共 ${total} 位可选`;
        const reason=h.secretRecruitReason(eng,m,lead.value);
        field('secretAutoMatch').disabled=Boolean(reason)||mode.value==='force';
        recruit.disabled=Boolean(reason);
        field('secretRecruitHint').textContent=reason||'可重复请社区推荐，不消耗谈话机会。';
        const ordered=mode.value==='match'?candidates:[...candidates].sort((a,b)=>a.person.name.localeCompare(b.person.name,'zh'));
        const placeholder=mode.value==='force'?[new Option('请选择要指定的会员','')]:[];
        candidate.replaceChildren(...placeholder,...ordered.map(x=>{
          const p=x.person;
          return new Option(p.name+' · '+(p.gender==='F'?'女':p.gender==='M'?'男':'')+' '+p.age+' 岁',p.id);
        }));
        if(ordered.some(x=>x.person.id===prev))candidate.value=prev;
        field('secretRoster').hidden=!h.privateInvites(eng,mid,lead.value).length;
        preview();
      };
      lead.addEventListener('change',refresh);
      mode.addEventListener('change',refresh);
      sameSex.addEventListener('change',refresh);
      search.addEventListener('input',refresh);
      gender.addEventListener('change',refresh);
      const recommend=()=>{
        if(field('secretAutoMatch').disabled)return;
        const match=candidates.filter(x=>x.person.secretInvitationPreference!==false&&
          !window.FamilyLife.related(eng,x.person.id,m[lead.value==='male'?'female':'male'].id))
          .sort((a,b)=>b.base-a.base||b.score-a.score)[0];
        if(!match){
          candidate.value='';preview();
          field('secretCandidateCount').textContent='没有符合筛选条件、可询问意愿的候选。';
          return;
        }
        candidate.value=match.person.id;preview();
        field('secretCandidateCount').textContent='已推荐 '+match.person.name+'；尚未发出邀请。';
      };
      field('secretAutoMatch').addEventListener('click',recommend);
      recruit.addEventListener('click',()=>{
        const r=h.recruitSecretCandidates(eng,mid,lead.value,mode.value,forceOptions());
        this.toast(r.msg,r.ok?'jade':'warn');
        if(r.ok){
          search.value='';gender.value='';
          this.renderAll();
        }
        refresh(r.ok?r.ids[0]:null);
      });
      candidate.addEventListener('change',preview);
      field('secretClose').addEventListener('click',()=>this.closeModal());
      field('secretRoster').addEventListener('click',()=>this.openSecretRoster(mid,lead.value));
      send.addEventListener('click',()=>{
        const side=lead.value,r=h.inviteSecret(eng,mid,side,candidate.value,mode.value,Math.random,forceOptions());
        this.toast(r.msg,r.ok?'jade':'warn');
        if(r.ok){this.renderAll();this.openSecretRoster(mid,side);}
        else refresh();
      });
      refresh();
      if(auto)recommend();
    },

    openSecretRoster(mid,lead) {
      const eng=window.GameEngine,h=window.HouseholdRelations,rows=h.privateInvites(eng,mid,lead);
      const owner=eng.state.marriages.find(x=>x.id===mid)?.[lead]?.name||'发起方';
      this.openModal(`
        <h2 class="section-heading">私下关系与装扮</h2>
        <p class="item-desc">仅在发起方的私下事务里查看。装扮不会改变关系、匹配分或曝光概率。</p>
        ${rows.map(row=>`<div class="county-plan relationship-roster-row">
          ${this.renderRelationshipPerson(row.person,`${owner}的第三者 · 未曝光${row.coerced?' · 受压':''}`)}
          <button type="button" class="btn-subtle btn-xs" data-private-portrait="${this.escapeAttr(row.id)}">查看资料与更换装扮</button></div>`).join('')}
        <div class="county-choices"><button class="btn-subtle" id="privateRosterMore" type="button">继续邀请</button><button class="btn-primary" id="privateRosterClose" type="button">返回游戏</button></div>`);
      document.getElementById('privateRosterClose').addEventListener('click',()=>this.closeModal());
      document.getElementById('privateRosterMore').addEventListener('click',()=>this.openSecretInvite(mid,lead));
      document.querySelectorAll('[data-private-portrait]').forEach(btn=>btn.addEventListener('click',()=>{
        const outsideStyle={mid,lead,rowId:btn.dataset.privatePortrait};
        const person=h.portraitTarget(eng,outsideStyle);
        if(person)this.openCharacterProfileModal(person,{outsideStyle});
      }));
    },

    openPrivateContinuations(person) {
      const eng=window.GameEngine,h=window.HouseholdRelations;
      if(!h.adults(eng))return;
      const rows=h.continuations(person);
      this.openModal(`
        <h2 class="section-heading">${this.escapeAttr(person.name)} · 私下关系</h2>
        <p class="item-desc">原婚姻结束后保留的关系不占交往对象席位。结束联系不会清除已有经历。</p>
        ${rows.length?rows.map(row=>`<div class="county-plan relationship-roster-row">${this.renderRelationshipPerson(row.person,h.states[row.state]||'原关系仍在')}<div class="relationship-actions"><button type="button" class="btn-subtle btn-xs" data-continuation-profile="${this.escapeAttr(row.id)}">查看资料与更换装扮</button> <button type="button" class="btn-subtle btn-xs" data-close-continuation="${this.escapeAttr(row.id)}">结束联系</button></div></div>`).join(''):'<p>没有保留中的关系。</p>'}
        <button type="button" class="btn-primary" id="closeContinuations">关闭</button>`);
      document.getElementById('closeContinuations').addEventListener('click',()=>this.closeModal());
      document.querySelectorAll('[data-continuation-profile]').forEach(btn=>btn.addEventListener('click',()=>{
        const outsideStyle={ownerId:person.id,rowId:btn.dataset.continuationProfile};
        const target=h.portraitTarget(eng,outsideStyle);
        if(target)this.openCharacterProfileModal(target,{outsideStyle});
      }));
      document.querySelectorAll('[data-close-continuation]').forEach(btn=>btn.addEventListener('click',async()=>{
        if(!await this.confirmDialog({title:'结束联系',message:'曾公开的历史记录会继续保留。',tone:'warn'})||!btn.isConnected)return;
        const r=h.closeContinuation(eng,person,btn.dataset.closeContinuation);
        this.toast(r.msg,r.ok?'jade':'warn');this.renderAll();this.openPrivateContinuations(person);
      }));
    },

    openOutsideInvite(mid) {
      const e=window.GameEngine,h=window.HouseholdRelations,m=e.state.marriages.find(p=>p.id===mid);
      if(!m||!h.adults(e)||e.isMarriageArchived(m)){this.toast('请先开启成年家庭剧情。','warn');return;}
      this.openModal(`
        <h2 class="section-heading">公开邀请 · 开放关系</h2>
        <p class="encounter-speech">直接发出邀请，不需要先进入隐藏关系。夫妻双方与受邀者都愿意，才会在家庭面板增加一位成员；有人拒绝就不加入。</p>
        <div class="outside-options">
          <label>发出邀请的一方<select id="outsideInviteLead"><option value="male">${this.escapeAttr(this.personOptionLabel(m.male))}</option><option value="female">${this.escapeAttr(this.personOptionLabel(m.female))}</option></select></label>
          <label>受邀者性别<select id="outsideInviteGender"><option value="F">女性</option><option value="M">男性</option></select></label>
        </div>
        <fieldset class="family-child-controls" style="min-width:0;">
          <legend>强制邀请对象</legend>
          <label class="family-activity-picker" for="outsideForceSource">选择来源
            <select id="outsideForceSource"><option value="random">随机生成</option><option value="member">指定在册会员</option></select>
          </label>
          <div id="outsideForcePick" hidden>
            <div class="family-child-controls">
              <label class="family-activity-picker" for="outsideForceSearch">按姓名或职业筛选<input type="search" id="outsideForceSearch" maxlength="40" placeholder="如 李、教师"></label>
              <label class="family-activity-picker" for="outsideForceCandidate">选择成年单身会员<select id="outsideForceCandidate"></select></label>
              <p class="item-desc" id="outsideForceCandidateCount" role="status"></p>
            </div>
          </div>
          <p class="item-desc">指定对象只用于「强制邀请」，不会改变取向。普通自愿邀请仍随机寻找。</p>
        </fieldset>
        <p class="item-desc">最多 5 人：夫妻 2 人、第三方最多 3 人。关系安排不变更婚姻登记。</p>
        <p class="item-desc" id="outsideForceHint">强制加入不代表本人或配偶同意，会降低信任并进入受压复盘。</p>
        <p class="item-desc" id="outsideForceFeedback" role="status" tabindex="-1"></p>
        <div class="county-choices"><button class="btn-primary" id="outsideInviteSend" type="button">询问三方意愿并邀请</button><button class="btn-danger-subtle" id="outsideInviteForce" type="button" aria-describedby="outsideForceHint">强制邀请 · ¥${h.secretModes.force.cost}</button><button class="btn-subtle" id="outsideInviteClose" type="button">取消</button></div>`);
      const field=id=>document.getElementById(id);
      const lead=field('outsideInviteLead'),gender=field('outsideInviteGender'),source=field('outsideForceSource');
      const filter=field('outsideForceSearch'),candidate=field('outsideForceCandidate'),forceButton=field('outsideInviteForce');
      const feedback=field('outsideForceFeedback'),pick=field('outsideForcePick');
      const refresh=()=>{
        const named=source.value==='member';
        pick.hidden=!named;
        if(!named){
          forceButton.disabled=false;
          return;
        }
        const previous=candidate.value,needle=filter.value.trim().toLocaleLowerCase();
        const available=h.publicForceCandidates(e,mid,lead.value,gender.value);
        const shown=available.filter(p=>!needle||[p.name,p.job].some(v=>String(v||'').toLocaleLowerCase().includes(needle)))
          .sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'zh'));
        candidate.replaceChildren(new Option('请选择会员',''),...shown.map(p=>new Option(
          `${this.personOptionLabel(p)} · ${p.age} 岁 · ${p.job||'未登记'}${p.gender===m[lead.value].gender?' · 同性':''}`,p.id)));
        if(shown.some(p=>p.id===previous))candidate.value=previous;
        field('outsideForceCandidateCount').textContent=shown.length?`当前显示 ${shown.length} 人／共 ${available.length} 位可选`:
          (available.length?'没有符合筛选条件的人。':'该性别暂无符合条件的成年单身会员。');
        forceButton.disabled=!candidate.value;
      };
      for(const node of [lead,gender,source])node.addEventListener('change',refresh);
      filter.addEventListener('input',refresh);
      candidate.addEventListener('change',()=>{forceButton.disabled=!candidate.value;});
      field('outsideInviteClose').addEventListener('click',()=>this.closeModal());
      const submit=force=>{
        const opts={force};
        if(force&&source.value==='member')opts.personId=candidate.value;
        const r=h.inviteOpen(e,mid,lead.value,gender.value,opts);
        this.toast(r.msg,r.ok?(force?'warn':'jade'):'warn');
        if(r.ok){this.closeModal();this.renderAll();}
        else {refresh();feedback.textContent=r.msg;feedback.focus({preventScroll:true});}
      };
      field('outsideInviteSend').addEventListener('click',()=>submit(false));
      forceButton.addEventListener('click',()=>submit(true));
      refresh();
    },

    renderPressureSupport(support,scope) {
      const h=window.HouseholdRelations,family=scope==='family';
      const title=scope+'SupportChoice',reason=scope+'SupportReason',preview=scope+'SupportPreview';
      const button=family?'familySupportButton':'officePressureSupport';
      return `<section class="${family?'family-child-controls':'relationship-controls'}">
        <h3>受压关系维系</h3>
        <p class="item-desc">${support.hidden?'只影响曝光后的离婚风险，不降低曝光概率。':'只影响复盘时的破裂风险。'}不代表本人同意，效果不叠加。</p>
        <label class="family-activity-picker" for="${title}">选择维系档位
          <select id="${title}" ${support.active?'disabled':''}>${Object.entries(h.pressureSupportTiers).map(([key,tier])=>`<option value="${key}" ${tier===support.activeTier?'selected':''}>${tier.label} · ${tier.days} 天 · ¥${tier.cost.toLocaleString()}</option>`).join('')}</select>
        </label>
        <p class="item-desc" id="${preview}" role="status"></p>
        <p class="item-desc" id="${reason}" role="status"></p>
        <button type="button" class="choice-option family-open-register" id="${button}" aria-describedby="${preview} ${reason}">支付维系费</button>
      </section>`;
    },

    bindPressureSupport(scope,e,m,row,onPaid) {
      const h=window.HouseholdRelations,select=document.getElementById(scope+'SupportChoice');
      if(!select)return;
      const button=document.getElementById(scope==='family'?'familySupportButton':'officePressureSupport');
      const preview=document.getElementById(scope+'SupportPreview'),reason=document.getElementById(scope+'SupportReason');
      const paint=()=>{
        const cfg=h.pressureSupportStatus(e,m,row,select.value);
        select.disabled=!!cfg?.active;
        button.disabled=!cfg||Boolean(cfg.reason);
        button.textContent=cfg?`支付 ¥${cfg.cost.toLocaleString()} 维系费`:'支付维系费';
        reason.textContent=cfg?.reason||'';
        const reduction=cfg&&(cfg.hidden?cfg.hiddenReduction:cfg.publicReduction);
        preview.textContent=cfg?`${cfg.hidden?'曝光后离婚':'复盘破裂'}风险相对降低 ${reduction}%，非保证结果。`:'';
      };
      select.addEventListener('change',paint);
      button.addEventListener('click',()=>{
        const r=h.payPressureSupport(e,m.id,row.id,select.value);
        if(r.ok)onPaid(r.msg);
        else {paint();this.toast(r.msg,'warn');}
      });
      paint();
    },

    openOutsideCase(mid,id,childFeedback='',selectedActivity='outing',navigation={}) {
      const e=window.GameEngine,h=window.HouseholdRelations,m=e.state.marriages.find(p=>p.id===mid);
      const row=h.getVisible(e,m).find(x=>x.id===id);
      if(!row){this.toast('这件家庭事项已结束，或尚未公开。','warn');return;}
      const lead=m[row.lead],partner=m[row.lead==='male'?'female':'male'];
      const proposerId=navigation.fromThird?row.person.id:lead.id;
      const line=row.state==='open'?'三方都同意这一安排，可以继续，也可以撤回同意并结束关系。'
        :row.state==='pressured'?'有人为了住房、经济或家庭压力留下。这不是自愿开放，继续维持会降低信任，并可能走向离婚。'
        :'夫妻知道了这段关系。先分别确认三人的意愿，再决定是否公开、结束这段关系或离婚。';
      const verdict=yes=>yes===true?'明确愿意':yes===false?'不同意':'尚未确认';
      const child=h.childPlanOptions(e,m,row), proposedBirth=h.pressureBirthStatus(e,m,row), support=h.pressureSupportStatus(e,m,row);
      const spouseBadge=(person,role)=>`<span class="outside-avatar" data-outside-spouse="${role}" style="cursor:default">
        <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(person,{mode:'avatar'})}</span>
        <span class="outside-name" title="${this.escapeAttr(person.name)}">${this.escapeAttr(person.name)}</span>
        <span class="outside-owner">${role==='lead'?'夫妻 · 发起方':'夫妻 · 配偶'}</span>
      </span>`;
      const canReview=row.state==='discovered'||row.state==='pressured'&&!row.pendingNewPartner||row.state==='open'&&row.pendingNewPartner;
      const dueReview=row.state==='pressured'&&!row.pendingNewPartner&&Number.isFinite(row.reviewOn)&&e.state.day>=row.reviewOn&&row.reviewAcknowledgedOn!==row.reviewOn;
      const openBlock=canReview?h.openReason(e,m,row):'';
      const openTrial=h.openTrialTerms(e,m,row);
      const paidOpen=h.pressureOpenStatus(e,m,row);
      this.openModal(`
        <h2 class="section-heading">家庭关系协商 · ${h.states[row.state]}</h2>
        <div class="household-strip outside-modal-strip">
          ${spouseBadge(lead,'lead')}
          ${spouseBadge(partner,'partner')}
          ${this.renderOutsidePortraits({ ...m,outsideRelations:[row] })}
        </div>
        <p class="encounter-speech">${row.pendingNewPartner?'这段关系沿用原状态，并不表示新配偶已同意。':line}</p>
        <p class="county-plan"><strong>${this.escapeAttr(row.person.name)}是${this.escapeAttr(lead.name)}的第三者</strong> · ${row.carriedIntoMarriage?'再婚前保留':row.publicInvite?'经公开邀请加入':'发现后才显示'}</p>
        ${row.pendingNewPartner?'<button class="btn-subtle" type="button" id="outsideNewPartner">去台账征询新配偶</button>':''}
        <nav class="county-choices" aria-label="本次协商操作">
          ${dueReview?'<button type="button" class="btn-primary" id="outsideAcknowledgeReview">暂不变更，标记已处理</button>':''}
          ${canReview?'<button type="button" class="btn-subtle" id="outsideJumpOpen">查看三方意愿</button>':''}
          <button type="button" class="btn-subtle" id="outsideJumpDecisions">结束关系／离婚选项</button>
        </nav>
        <ul class="outside-votes">
          <li>${this.escapeAttr(lead.name)}：${verdict(row.consent?.lead)}</li>
          <li>${this.escapeAttr(partner.name)}：${verdict(row.consent?.partner)}</li>
          <li>${this.escapeAttr(row.person.name)}：${verdict(row.consent?.third)}</li>
        </ul>
        <div class="choice-stack">
          ${openTrial.remaining!==null?`<p class="county-plan" id="familyOpenTrialActive">三方自愿试行 · 剩余 ${openTrial.remaining} 天，到期重新确认，不自动续费。</p>`:''}
          ${canReview?`<section class="family-child-controls family-open-controls">
            <h3>确认三方意愿</h3>
            ${openBlock?`<p class="item-desc" id="familyOpenReason">${this.escapeAttr(openBlock)}</p>`:`<p class="item-desc" id="familyOpenReason">三方均已同意，${openTrial.cost?'可确认试行费用。':'可以免费登记。'}</p>`}
            <label class="family-activity-picker">单独征询
              <select id="outsideOpenParty">
                <option value="partner">配偶 · ${this.escapeAttr(partner.name)}</option>
                <option value="lead">发起方 · ${this.escapeAttr(lead.name)}</option>
                <option value="third">第三者 · ${this.escapeAttr(row.person.name)}</option>
              </select>
            </label>
            <button type="button" class="btn-subtle" id="outsideAskOpen">询问这位的意愿</button>
            ${openTrial.cost?`<p class="item-desc" id="familyOpenTrialTerms">本人提出的试行条件：${this.escapeAttr(openTrial.people.map(p=>p.name).join('、'))}各自收取 ¥10,000。仅三方同意并登记后才扣费，试行 30 天。</p>`:''}
            <button type="button" class="choice-option family-open-register" data-outside-act="open" aria-describedby="familyOpenReason${openTrial.cost?' familyOpenTrialTerms':''}">${openTrial.cost?'支付 ¥'+openTrial.cost.toLocaleString()+'，登记自愿试行':'按三方意愿，登记自愿开放'}</button>
            ${childFeedback?`<p class="county-plan" tabindex="-1" role="status" id="outsideChildResult">${this.escapeAttr(childFeedback)}</p>`:''}
            ${row.coerced?`<button type="button" class="btn-subtle" id="outsideVoluntaryDesk">到台账询问第三者本人意愿</button>`:''}
          </section>`:''}
          ${paidOpen?`<section class="family-child-controls">
            <h3>付费受压开放</h3>
            <p class="item-desc">只在发起方和第三者都自愿、配偶明确不同意时可用。记录仍为受压，降低信任，维系 30 天；不会改写配偶意愿。</p>
            ${paidOpen.reason?`<p class="item-desc" id="outsidePaidOpenReason">${this.escapeAttr(paidOpen.reason)}</p>`:''}
            <button type="button" class="choice-option is-danger-choice family-open-register" id="outsidePaidOpen" ${paidOpen.reason?'disabled aria-describedby="outsidePaidOpenReason"':''}>支付 ¥${paidOpen.cost.toLocaleString()} 登记受压开放</button>
          </section>`:''}
          ${h.allowPressure(m,row)?'<button type="button" class="choice-option is-danger-choice" data-outside-act="pressure">在压力下维持同住（不是同意，信任下降）</button>':''}
          ${childFeedback&&!canReview?`<p class="county-plan" tabindex="-1" role="status" id="outsideChildResult">${this.escapeAttr(childFeedback)}</p>`:''}
          ${support?this.renderPressureSupport(support,'family'):''}
          ${proposedBirth?`<section class="family-child-controls">
            <h3>强制生育计划</h3>
            <p class="item-desc">抚恤金记入第三者档案。本项按游戏剧情直接登记，9 个月后结算，不改变关系的同意状态。</p>
            ${proposedBirth.reason?`<p class="item-desc" id="pressureBirthReason">${this.escapeAttr(proposedBirth.reason)}</p>`:''}
            <button type="button" class="choice-option is-danger-choice" id="pressureBirthButton" ${proposedBirth.reason?'disabled aria-describedby="pressureBirthReason"':''}>${proposedBirth.recipientMode?`领取 +¥${proposedBirth.cost.toLocaleString()} 补偿并登记（本人怀孕）`:`支付 ¥${proposedBirth.cost.toLocaleString()} 抚恤金并登记`}</button>
          </section>`:''}
          ${row.state==='open'?`<section class="family-child-controls">
            <h3 id="outsideChildTitle" tabindex="-1">子女计划与共同照护</h3>
            ${child.pair?`<p class="item-desc" id="outsideParentRoles">母亲：${this.escapeAttr(child.pair.mother.name)} · 父亲：${this.escapeAttr(child.pair.father.name)}</p>`:''}
            <p class="item-desc" id="outsidePlanProposer">提出方：${this.escapeAttr(navigation.fromThird?row.person.name:lead.name)}。免费与付费计划分开登记，不改变各自的关系身份。</p>
            ${child.activeBirth?`<p class="county-plan" id="outsideActivePregnancy">${this.escapeAttr(child.activeBirth.motherName||'孕期当事人')} · 怀孕中 · 距预产期 ${this.pregnancyDaysLeft(child.activeBirth)} 天</p>`:''}
            <div class="spouse-pregnancy-actions">
              <button type="button" class="choice-option" data-outside-child="birth" ${child.birthReason?'disabled aria-describedby="outsideChildReason"':''}>登记亲生子女计划（9 个月）</button>
              ${Number.isFinite(child.paidBirthCost)?`<button type="button" class="choice-option is-danger-choice" data-outside-child="paid_birth" ${child.paidBirthReason?'disabled aria-describedby="outsidePaidChildReason"':''}>付费登记受压计划 · ¥${child.paidBirthCost.toLocaleString()}</button>`:''}
            </div>
            ${child.birthReason?`<p class="item-desc" id="outsideChildReason"><strong>免费登记：</strong>${this.escapeAttr(child.birthReason)}</p>`:''}
            ${child.paidBirthReason?`<p class="item-desc" id="outsidePaidChildReason"><strong>付费登记：</strong>${this.escapeAttr(child.paidBirthReason)}</p>`:''}
            ${Number.isFinite(child.paidBirthCost)?'<p class="item-desc">付费登记单独记作受压方案，不改变第三者或配偶的同意状态。</p>':''}
            <button type="button" class="choice-option" data-outside-child="care" ${child.careReason?'disabled aria-describedby="outsideCareReason"':''}>共同照护已有孩子（下月）</button>
            ${child.careReason?`<p class="item-desc" id="outsideCareReason"><strong>共同照护：</strong>${this.escapeAttr(child.careReason)}</p>`:''}
          </section>`:''}
          ${row.state==='open'?`<section class="family-child-controls">
            <h3>三人活动</h3>
            <p class="item-desc">可以重复安排；收费活动每次单独扣款。</p>
            ${row.lastFamilyActivity?`<p class="item-desc">上次：${this.escapeAttr(row.lastFamilyActivity.label)} · ${this.escapeAttr(row.lastFamilyActivity.date)}</p>`:''}
            <label class="family-activity-picker" for="familyActivityChoice">选择活动
              <select id="familyActivityChoice">${Object.entries(h.familyActivities).map(([key,a])=>`<option value="${key}" ${key===selectedActivity?'selected':''}>${a.label}${a.cost?' · ¥'+a.cost:' · 免费'}</option>`).join('')}</select>
            </label>
            <p class="item-desc" id="familyActivityPreview" role="status"></p>
            <p class="item-desc" id="familyActivityReason" role="status"></p>
            <button type="button" class="choice-option" id="familyActivitySend" aria-describedby="familyActivityPreview familyActivityReason">安排这项三人活动</button>
          </section>`:''}
          <h3 id="outsideDecisionTitle" tabindex="-1">结束安排</h3>
          <button type="button" class="choice-option" data-outside-act="end">结束第三方关系，保留夫妻关系</button>
          <button type="button" class="choice-option is-danger-choice" data-outside-act="divorce">尊重分开决定，办理离婚</button>
          <button type="button" class="btn-subtle" id="outsideCaseProfile">查看第三方资料</button>
          <button type="button" class="btn-subtle" id="outsideCaseClose">${navigation.onBack?'返回资料':'先不决定'}</button>
        </div>`);
      const jumpTo=id=>{
        const el=document.getElementById(id);if(!el)return;
        el.scrollIntoView({block:'start'});el.focus({preventScroll:true});
      };
      document.getElementById('outsideJumpOpen')?.addEventListener('click',()=>jumpTo('outsideOpenParty'));
      document.getElementById('outsideJumpDecisions')?.addEventListener('click',()=>jumpTo('outsideDecisionTitle'));
      document.getElementById('outsideAcknowledgeReview')?.addEventListener('click',()=>{
        const out=h.acknowledgeReview(e,mid,id);
        this.toast(out.msg,out.ok?'jade':'warn');
        if(out.ok){this.closeModal();this.renderAll();}
      });
      for(const action of ['outsideNewPartner','outsideVoluntaryDesk'])document.getElementById(action)?.addEventListener('click',()=>this.openRelationshipCase(id));
      document.getElementById('outsideCaseClose').addEventListener('click',()=>navigation.onBack?navigation.onBack():this.closeModal());
      if(navigation.focusPlan&&!childFeedback)document.getElementById('outsideChildTitle')?.focus();
      document.getElementById('outsideCaseProfile').addEventListener('click',()=>this.openCharacterProfileModal(row.person,{outsideStyle:{mid,rowId:row.id}}));
      if(childFeedback){
        const result=document.getElementById('outsideChildResult');
        result?.focus({preventScroll:true});
        if(canReview||navigation.focusOpen||navigation.focusPlanResult)result?.scrollIntoView({block:'nearest'});
      }
      document.getElementById('outsideAskOpen')?.addEventListener('click',()=>{
        const select=document.getElementById('outsideOpenParty'),role=select.value;
        const r=h.reconfirmOpen(e,mid,id,role);
        if(r.ok){
          this.renderAll();this.openOutsideCase(mid,id,r.msg,selectedActivity,navigation);
          const next=document.getElementById('outsideOpenParty');if(next)next.value=role;
        }else this.openOutsideCase(mid,id,r.msg,selectedActivity,navigation);
      });
      document.getElementById('outsidePaidOpen')?.addEventListener('click',()=>{
        const r=h.payPressureOpen(e,mid,id);
        if(r.ok){this.renderAll();this.openOutsideCase(mid,id,r.msg,selectedActivity,navigation);}
        else this.toast(r.msg,'warn');
      });
      this.bindPressureSupport('family',e,m,row,msg=>{
        this.renderAll();this.openOutsideCase(mid,id,msg,selectedActivity,navigation);
      });
      document.getElementById('pressureBirthButton')?.addEventListener('click',()=>{
        const r=h.planPressureBirth(e,mid,id);
        if(r.ok){this.renderAll();this.openOutsideCase(mid,id,r.msg,selectedActivity,navigation);}
        else this.toast(r.msg,'warn');
      });
      document.querySelectorAll('[data-outside-child]').forEach(btn=>btn.addEventListener('click',()=>{
        btn.disabled=true;
        const r=h.planChild(e,mid,id,btn.dataset.outsideChild,{proposerId});
        if(r.ok)this.renderAll();
        this.openOutsideCase(mid,id,r.msg,selectedActivity,{...navigation,focusPlanResult:true});
      }));
      const activitySelect=document.getElementById('familyActivityChoice');
      if(activitySelect){
        const btn=document.getElementById('familyActivitySend');
        const updateActivity=()=>{
          const key=activitySelect.value,a=h.familyActivities[key];
          if(!a)return;
          const reason=h.familyActivityReason(e,m,row,key);
          btn.disabled=Boolean(reason);
          document.getElementById('familyActivityPreview').textContent=`${a.cost?'支出 ¥'+a.cost:'免费'} · 满意度 +${a.satisfaction} · 三人信任各 +${a.trust}（上限 100）`;
          document.getElementById('familyActivityReason').textContent=reason;
        };
        activitySelect.addEventListener('change',updateActivity);
        btn.addEventListener('click',()=>{
          const key=activitySelect.value,r=h.runFamilyActivity(e,mid,id,key);
          this.toast(r.msg,r.ok?'jade':'warn');
          if(r.ok){this.renderAll();this.openOutsideCase(mid,id,'',key,navigation);document.getElementById('familyActivityChoice')?.focus();}
          else updateActivity();
        });
        updateActivity();
      }
      document.querySelectorAll('[data-outside-act]').forEach(btn=>btn.addEventListener('click',()=>{
        if(btn.dataset.outsideAct==='open'){
          const role=document.getElementById('outsideOpenParty')?.value;
          const r=h.registerVoluntaryOpen(e,mid,id);
          if(r.ok)this.renderAll();
          this.openOutsideCase(mid,id,r.msg,selectedActivity,{...navigation,focusOpen:true});
          const next=document.getElementById('outsideOpenParty');if(next&&role)next.value=role;
          return;
        }
        if(btn.dataset.outsideAct==='divorce'&&window.ChildCustody.choices(e,m).length){
          this.openAdviseDivorceModal(mid,{exposedRowId:id,onCancel:()=>this.openOutsideCase(mid,id,childFeedback,selectedActivity,navigation)});
          return;
        }
        const r=h.resolve(e,mid,id,btn.dataset.outsideAct);
        this.toast(r.msg,r.ok?'jade':'warn');
        if(r.ok){this.closeModal();this.renderAll();}
      }));
    },

    renderMarriagesAndRep() {
      const pane = document.getElementById('pane-marriages');
      const s = window.GameEngine.state;
      const pregnancySnapshot=window.HouseholdRelations.pregnancyHouseholdSnapshot(window.GameEngine);
      const r = s.reputation;

      const career = window.GameEngine.getCareerStatsSummary ? window.GameEngine.getCareerStatsSummary() : null;
      const achCatalog = window.GAME_CONFIG.ACHIEVEMENT_CATALOG || [];
      const unlockedSet = new Set((s.achievements || []).map(a => (typeof a === 'string' ? a : a.id)));
      pane.innerHTML = `
        ${career ? `
          <div class="career-stats-card ${this.careerStatsCollapsed ? 'is-collapsed' : ''}">
            <div class="career-stats-head">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">
                <h2 class="section-heading" style="margin:0;">红娘生涯数据总览</h2>
                <span class="career-ach-pill">🏆 成就 ${career.unlockedAchievements}/${career.totalAchievements} (${career.achievementPct}%)</span>
              </div>
              <button type="button" class="focus-collapse-btn" data-toggle-career-stats="1" aria-expanded="${this.careerStatsCollapsed ? 'false' : 'true'}">
                ${this.careerStatsCollapsed ? '展开 ▾' : '收起 ▴'}
              </button>
            </div>
            ${this.careerStatsCollapsed ? `
              <p class="item-desc collapsible-summary-line">累计成单 <strong>${career.totalDeals} 对</strong> · 宝宝 <strong>${career.totalBirths} 个</strong> · 最高连击 <strong>${career.bestStreak}</strong> · 离婚 ${career.divorces} 次</p>
            ` : `
              <div class="bar-track" style="margin:6px 0 10px;">
                <div class="bar-fill gold" style="width:${career.achievementPct}%"></div>
              </div>
              <div class="career-stats-grid">
                <div class="career-stat-cell"><span>累计成单</span><strong>${career.totalDeals} 对</strong></div>
                <div class="career-stat-cell"><span>累计新生宝宝</span><strong>${career.totalBirths} 个</strong></div>
                <div class="career-stat-cell"><span>最高连击成单</span><strong>${career.bestStreak} 连</strong></div>
                <div class="career-stat-cell"><span>已归档家庭</span><strong>${career.archivedCount} 户${career.archivedCount ? ' · 均' + career.archivedAvgSat + '分' : ''}</strong></div>
                <div class="career-stat-cell"><span>离婚/劝离</span><strong>${career.divorces} 次</strong></div>
                <div class="career-stat-cell"><span>退费记录</span><strong>${career.refunds} 次${career.refundAmount ? ' · ¥' + career.refundAmount : ''}</strong></div>
              </div>
              ${achCatalog.length ? `
                <details class="career-ach-details">
                  <summary>查看全部 ${achCatalog.length} 项红娘成就图鉴</summary>
                  <div class="career-ach-list">
                    ${achCatalog.map(a => {
                      const done = unlockedSet.has(a.id);
                      return `<span class="career-ach-tag ${done ? 'is-done' : ''}" title="${a.desc}">${done ? '✓ ' : '○ '}${a.title}</span>`;
                    }).join('')}
                  </div>
                </details>
              ` : ''}
            `}
          </div>
        ` : ''}

        ${(() => {
          const totalRep = window.GameEngine.getTotalReputation();
          const tiers = window.GAME_CONFIG.REPUTATION_TIERS || [];
          const curTier = window.GameEngine.getReputationTier();
          const curIdx = tiers.findIndex(t => t.name === curTier.name);
          const nextTier = (curIdx >= 0 && curIdx < tiers.length - 1) ? tiers[curIdx + 1] : null;
          const pct = nextTier
            ? Math.min(100, Math.max(0, Math.round(((totalRep - curTier.min) / Math.max(1, nextTier.min - curTier.min)) * 100)))
            : 100;
          return `
            <div class="rep-tier-card">
              <div class="rep-tier-top">
                <span>🏅 当前事务所称号：<strong>${curTier.name}</strong>（谢媒费加成 ×${curTier.feeBonus}）</span>
                <span class="rep-tier-next">${nextTier ? `距「${nextTier.name}」还差 <strong>${Math.max(0, nextTier.min - totalRep)}</strong> 分` : '✨ 已登顶临江县最高口碑称号'}</span>
              </div>
              <div class="bar-track" style="margin-top:6px;">
                <div class="bar-fill jade" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        })()}

        <div class="rep-five-card ${this.repFiveCollapsed ? 'is-collapsed' : ''}">
          <div class="rep-five-head">
            <h2 class="section-heading" style="margin:0;">临江县熟人口碑五维（总分 ${window.GameEngine.getTotalReputation()}）</h2>
            <button type="button" class="focus-collapse-btn rep-five-toggle" data-toggle-rep5="1" aria-controls="repFiveDetails" aria-expanded="${this.repFiveCollapsed ? 'false' : 'true'}">
              ${this.repFiveCollapsed ? '展开 ▾' : '收起 ▴'}
            </button>
          </div>
          <div id="repFiveDetails">
          ${this.repFiveCollapsed ? `
            <p class="item-desc collapsible-summary-line">靠谱 <strong>${r.reliable}</strong> · 良心 <strong>${r.conscience}</strong> · 成功 <strong>${r.success}</strong> · 嘴严 <strong>${r.discreet}</strong> · 排面 <strong>${r.prestige}</strong></p>
          ` : `
            <div class="score-bars-grid" style="margin-top:8px;">
              ${this.renderBarRow('靠谱度 (权重30%)', r.reliable, 100, 'jade')}
              ${this.renderBarRow('良心值 (权重25%)', r.conscience, 100, 'jade')}
              ${this.renderBarRow('成功率 (权重20%)', r.success, 100)}
              ${this.renderBarRow('嘴严度 (权重15%)', r.discreet, 100, 'gold')}
              ${this.renderBarRow('县城排面 (权重10%)', r.prestige, 100, 'gold')}
            </div>
          `}
          </div>
        </div>

        ${(() => {
          const activeIdSet = new Set(s.marriages.map(x => x.id));
          this.selectedMarriageIds = (this.selectedMarriageIds || []).filter(id => activeIdSet.has(id));
          if (s.marriages.length === 0) this.marriageBatchMode = false;
          return '';
        })()}
        <div class="marriage-sort-bar">
          <h2 class="section-heading" style="margin:0;">婚后满意度与契合度跟踪墙 (${s.marriages.length} 对在访${(s.archivedStats && s.archivedStats.count > 0) ? ' · 已归档 ' + s.archivedStats.count + ' 户' : ''})</h2>
          <div class="marriage-wall-tools">
            ${s.marriages.length > 0 ? `
              <button type="button" class="btn-subtle btn-batch-toggle ${this.marriageBatchMode?'is-active':''}" id="btnToggleMarriageBatch" aria-expanded="${this.marriageBatchMode}" aria-controls="marriageBatchBar">
                ${this.marriageBatchMode?'收起批量操作':'☑️ 批量操作'}${this.selectedMarriageIds.length > 0 ? ` (${this.selectedMarriageIds.length})` : ''}
              </button>
            ` : ''}
            <button type="button" class="btn-primary btn-maintain-all" id="btnMaintainAllSat" ${s.marriages.length === 0 ? 'disabled' : ''} title="花费 ¥2,000 为全部在访已婚新人统一维护满意度 +9（最高 100）">
              💝 一键维护满意度 (-¥2,000 · 全体+9)
            </button>
            ${s.marriages.length > 1 ? `
              <select id="marriageSortSelect" class="polaroid-select" style="width:auto;margin:0;font-size:12px;padding:3px 8px;" aria-label="已婚家庭排序">
                <option value="default" ${this.marriageSort === 'default' ? 'selected' : ''}>默认排序</option>
                <option value="compat_asc" ${this.marriageSort === 'compat_asc' ? 'selected' : ''}>低契合优先</option>
                <option value="sat_asc" ${this.marriageSort === 'sat_asc' ? 'selected' : ''}>满意度最低</option>
                <option value="newest" ${this.marriageSort === 'newest' ? 'selected' : ''}>最新成婚</option>
                <option value="kids_desc" ${this.marriageSort === 'kids_desc' ? 'selected' : ''}>孩子最多</option>
              </select>
            ` : ''}
          </div>
        </div>
        ${(s.marriages.length > 0 && this.marriageBatchMode) ? (() => {
          const selCount = this.selectedMarriageIds.length;
          return `
            <div class="marriage-batch-bar" id="marriageBatchBar">
              <div class="marriage-batch-left">
                <span class="marriage-batch-count">已选 <strong>${selCount}</strong> / ${s.marriages.length} 对</span>
                <button type="button" class="btn-subtle btn-batch-mini" id="btnBatchSelectAll">全选当前</button>
                <button type="button" class="btn-subtle btn-batch-mini" id="btnBatchInvert">反选</button>
                <button type="button" class="btn-subtle btn-batch-mini" id="btnBatchClear" ${selCount === 0 ? 'disabled' : ''}>清空选择</button>
              </div>
              ${(() => {
                const selList = s.marriages.filter(x => this.selectedMarriageIds.includes(x.id));
                const anniCost = selList.reduce((sum, x) => sum + (x.forced ? 380 : 200), 0);
                const babyElig = selList.filter(x => Array.isArray(x.children) && x.children.some(c => !c.gifted)).length;
                const secElig = selList.filter(x => window.GameEngine.getPendingMarriageSecrets && window.GameEngine.getPendingMarriageSecrets(x).length > 0).length;
                return `
                  <div class="marriage-batch-actions">
                    <button type="button" class="btn-subtle btn-batch-act" id="btnBatchAnniversary" ${selCount === 0 ? 'disabled' : ''} title="为所选夫妻统一安排纪念日小聚（满意度+9、契合+2、双方忍耐+5）">
                      🎉 批量纪念日 (-¥${anniCost.toLocaleString()})
                    </button>
                    <button type="button" class="btn-subtle btn-batch-act" id="btnBatchHeartTalk" ${selCount === 0 ? 'disabled' : ''} title="需红娘眼力≥26，免费为所选未调解家庭主持真心话（满意度+11、契合+3、忍耐+8）">
                      💬 批量真心话 (免费)
                    </button>
                    <button type="button" class="btn-subtle btn-batch-act" id="btnBatchCounselPatience" ${selCount === 0 ? 'disabled' : ''} title="免费为所选伴侣开解婚姻忍耐度（各+14）">
                      🌸 批量开解忍耐度 (免费)
                    </button>
                    <button type="button" class="btn-subtle btn-batch-act" id="btnBatchResolveSecrets" ${secElig === 0 ? 'disabled' : ''} title="免费批量倾听并化解所选家庭的未解心事">
                      🔓 批量解心事 (${secElig})
                    </button>
                    <button type="button" class="btn-subtle btn-batch-act" id="btnBatchBabyGift" ${babyElig === 0 ? 'disabled' : ''} title="为所选有新生宝宝的家庭送上满月贺礼（-¥60/户）">
                      🎁 批量送满月礼 (${babyElig > 0 ? '-¥' + (babyElig * 60) : '0'})
                    </button>
                    <button type="button" class="btn-subtle btn-batch-act" id="btnBatchPhoneRevisit" ${selCount === 0 ? 'disabled' : ''}>
                      📞 批量电话回访 (免费)
                    </button>
                    <button type="button" class="btn-primary btn-batch-act" id="btnBatchVisitRevisit" ${selCount === 0 ? 'disabled' : ''}>
                      🧺 批量上门回访 (-¥${(selCount * 30).toLocaleString()})
                    </button>
                    <button type="button" class="btn-subtle btn-salon btn-batch-act" id="btnBatchSalon" ${selCount === 0 ? 'disabled' : ''}>
                      💫 批量默契沙龙 (-¥${(selCount * 80).toLocaleString()})
                    </button>
                    <button type="button" class="btn-archive-subtle btn-batch-act" id="btnBatchArchive" ${selCount === 0 ? 'disabled' : ''}>
                      📦 批量归档 (${selCount})
                    </button>
                  </div>
                `;
              })()}
              <div class="marriage-batch-footer"><button type="button" class="btn-subtle" id="btnCloseMarriageBatch">收起批量操作</button></div>
            </div>
          `;
        })() : ''}
        ${(s.archivedStats && s.archivedStats.count > 0) ? `
          <div class="archived-summary-bar">
            <span><strong>📦 已归档统计：</strong>共封存 <strong>${s.archivedStats.count}</strong> 户家庭 · 历史平均满意度 <strong>${Math.round(s.archivedStats.totalSatisfactionSum / s.archivedStats.count)}/100</strong>${s.archivedStats.warmedCount ? ' · 成功捂热 ' + s.archivedStats.warmedCount + ' 户' : ''}${s.archivedStats.sameSexCount ? ' · 同性良缘 ' + s.archivedStats.sameSexCount + ' 户' : ''}${s.archivedStats.totalChildren ? ' · 累计育有 ' + s.archivedStats.totalChildren + ' 孩' : ''}</span>
            <span style="font-size:11px;color:var(--text-muted);">已归档家庭满意度永久锁定（不会随时间降低），仅保留累计统计</span>
          </div>
        ` : ''}
        ${s.marriages.length === 0 ? `
          <p class="advice-line">暂未有在访已婚夫妻。成单后夫妻会进入此处按月结算满意度；若是动用道具「勉强成婚」的夫妻，记得常安排小聚与真心话调解把日子捂热，否则满意度归零会双双离婚找上门退赔1.5倍谢媒费！</p>
        ` : (() => {
          const sortedM = s.marriages.slice();
          if (this.marriageSort === 'compat_asc') {
            sortedM.sort((a, b) => (window.GameEngine.getMarriageRiskProfile(a).compatibility) - (window.GameEngine.getMarriageRiskProfile(b).compatibility));
          } else if (this.marriageSort === 'sat_asc') {
            sortedM.sort((a, b) => (a.satisfaction || 0) - (b.satisfaction || 0));
          } else if (this.marriageSort === 'newest') {
            sortedM.sort((a, b) => (a.monthsMarried || 0) - (b.monthsMarried || 0));
          } else if (this.marriageSort === 'kids_desc') {
            sortedM.sort((a, b) => ((b.children && b.children.length) || 0) - ((a.children && a.children.length) || 0));
          }
          return sortedM;
        })().map((m) => {
          const isSelected = (this.selectedMarriageIds || []).includes(m.id);
          const others=window.HouseholdRelations.getVisible(window.GameEngine,m);
          const statusLabel=others.some(row=>row.state==='pressured')?'受压维持 · 关系有分歧'
            : others.some(row=>row.state==='discovered')?'关系曝光 · 待协商'
            : others.some(row=>row.state==='open')?'公开开放关系'
            : m.forced ? `勉强凑对（捂热进度 ${m.warmCount}/3，需满65转真感情）`
            : (m.warmedSuccess ? '已捂热为真感情' : '两情相悦稳定婚姻');
          const mBadge = window.GameEngine.getMarriageCountShort(m.male, true);
          const fBadge = window.GameEngine.getMarriageCountShort(m.female, true);
          return `
            <div class="marriage-card-row ${isSelected ? 'is-selected' : ''}" data-marriage-row="${m.id}">
              <div class="marriage-card-head">
                <div class="marriage-card-left">
                  <label class="marriage-check-wrap" title="勾选以进行批量归档、批量回访或默契沙龙">
                    <input type="checkbox" class="marriage-batch-cb" data-marriage-check="${m.id}" ${isSelected ? 'checked' : ''} aria-label="勾选 ${m.male.name} 与 ${m.female.name}">
                  </label>
                  <div class="household-strip">
                  ${(() => {
                    const spPat = window.GameEngine.ensureMarriagePatience ? window.GameEngine.ensureMarriagePatience(m) : { male: 75, female: 75 };
                    const stM = window.GameEngine.getSpousePatienceStatus
                      ? window.GameEngine.getSpousePatienceStatus(spPat.male, m.spouseGrievance && m.spouseGrievance.male)
                      : { value: 75, tier: 'calm', icon: '😊', label: '安心包容', pulse: false, reason: '' };
                    const stF = window.GameEngine.getSpousePatienceStatus
                      ? window.GameEngine.getSpousePatienceStatus(spPat.female, m.spouseGrievance && m.spouseGrievance.female)
                      : { value: 75, tier: 'calm', icon: '😊', label: '安心包容', pulse: false, reason: '' };
                    return `
                      <div class="married-avatar-wrap" data-profile-married="${m.id}:male" title="${this.escapeAttr(`${m.male.name} · 婚姻忍耐度 ${stM.value}/100（${stM.label}）· ${stM.reason} · 点击谈心开解`)}">
                        <span class="spouse-patience-badge is-${stM.tier} ${stM.pulse ? 'is-pulse' : ''}" aria-label="${m.male.name}忍耐度${stM.value}">${stM.icon}</span>
                        <div class="avatar-thumb clickable-avatar" style="width:46px;height:46px;">${window.PortraitEngine.renderPortraitSVG(m.male, { mode: 'avatar', mood: m.forced ? 'forced' : 'heart' })}</div>
                        <span class="spouse-patience-value" data-spouse-patience="male" aria-label="${this.escapeAttr(m.male.name)}的婚姻忍耐度">${stM.value}/100</span>
                      </div>
                      <div class="married-avatar-wrap" data-profile-married="${m.id}:female" title="${this.escapeAttr(`${m.female.name} · 婚姻忍耐度 ${stF.value}/100（${stF.label}）· ${stF.reason} · 点击谈心开解`)}">
                        <span class="spouse-patience-badge is-${stF.tier} ${stF.pulse ? 'is-pulse' : ''}" aria-label="${m.female.name}忍耐度${stF.value}">${stF.icon}</span>
                        <div class="avatar-thumb clickable-avatar" style="width:46px;height:46px;">${window.PortraitEngine.renderPortraitSVG(m.female, { mode: 'avatar', mood: m.forced ? 'forced' : 'heart' })}</div>
                        <span class="spouse-patience-value" data-spouse-patience="female" aria-label="${this.escapeAttr(m.female.name)}的婚姻忍耐度">${stF.value}/100</span>
                      </div>
                    `;
                  })()}
                    ${this.renderOutsidePortraits(m)}
                  </div>
                  <div class="marriage-card-info">
                    <p class="item-title marriage-title-line">
                      <button type="button" class="clickable-spouse-name" data-profile-married="${m.id}:male" title="点击与 ${m.male.name} 谈心/解心事">${m.male.name}</button>
                      <span style="margin:0 2px;color:var(--text-muted);">&amp;</span>
                      <button type="button" class="clickable-spouse-name" data-profile-married="${m.id}:female" title="点击与 ${m.female.name} 谈心/解心事">${m.female.name}</button>
                      <span class="marriage-badge">${mBadge} × ${fBadge}</span>${(m.male.isForeign || m.female.isForeign) ? ` <span class="marriage-badge" style="background:rgba(43,108,176,0.14);color:#2b6cb0;">🌍 跨国婚姻</span>` : ''}
                    </p>
                    <p class="item-desc">${statusLabel} · 已婚 ${m.monthsMarried} 个月${(() => {
                      const ai = window.GameEngine.getMarriageAnniversaryInfo ? window.GameEngine.getMarriageAnniversaryInfo(m) : null;
                      if (!ai || (!ai.badgeText && !ai.pendingYear)) return '';
                      return ai.badgeText ? ` <span class="anniv-badge">${ai.badgeText}</span>` : '';
                    })()}</p>
                    ${this.renderOpenInvite(m)}
                    ${this.renderHouseholdPrivateCases(m)}
                    ${this.renderHouseholdChildren(m,pregnancySnapshot)}
                    ${(() => {
                      const pendSec = window.GameEngine.getPendingMarriageSecrets ? window.GameEngine.getPendingMarriageSecrets(m) : [];
                      const firstRole = pendSec.length > 0 && m.male && pendSec[0].memberId === m.male.id ? 'male' : 'female';
                      return `<p class="item-desc" style="margin-top:2px;"><span class="child-pill">👶 ${window.GameEngine.getCoupleChildrenText(m)}</span>${pendSec.length > 0 ? ` <button type="button" class="secret-warn-pill is-clickable" data-profile-married="${m.id}:${firstRole}" title="点击立即打开谈心弹窗化解未解心事">⚠ 暗藏未解心事 (${pendSec.length}) · 点此谈心</button>` : ''}</p>`;
                    })()}
                  </div>
                </div>
                <div class="marriage-metrics-col">
                  <strong style="color:${m.satisfaction <= 30 ? 'var(--accent-red)' : 'var(--accent-jade)'}">
                    满意度 ${m.satisfaction}/100
                  </strong>
                  ${(() => {
                    const risk = window.GameEngine.getMarriageRiskProfile ? window.GameEngine.getMarriageRiskProfile(m) : { compatibility: 60, tier: 'mid', label: '磨合中', riskHint: '' };
                    const mis = window.GameEngine.getCoupleMismatchProfile ? window.GameEngine.getCoupleMismatchProfile(m) : { score: 0, level: 'none', reasons: [] };
                    const misHtml = mis.score > 0
                      ? `<span class="mismatch-pill is-${mis.level}" title="${this.escapeAttr('属性不匹配：' + mis.reasons.join('、') + '（定期扣减契合度与满意度并增加吵架，可通过学历进修/道具/谈心改善）')}">⚠️ ${mis.level === 'severe' ? '严重不匹配·频发吵架' : '不匹配·易吵架'}</span>`
                      : '';
                    return `<span class="compat-pill is-${risk.tier}" title="${this.escapeAttr(risk.riskHint)}">契合度 ${risk.compatibility} · ${risk.label}</span>${misHtml}`;
                  })()}
                </div>
              </div>
              <div class="bar-track" style="margin-bottom:8px;">
                <div class="bar-fill ${m.satisfaction > 55 ? 'jade' : (m.satisfaction > 28 ? 'gold' : '')}" style="width:${m.satisfaction}%"></div>
              </div>
              <details class="marriage-action-fold" data-marriage-action-fold="wall:${this.escapeAttr(m.id)}"${this.marriageActionsOpen('wall:'+m.id)}>
                <summary>婚后操作</summary>
                ${this.renderSingleMarriageActions(m)}
              </details>
            </div>
          `;
        }).join('')}
      `;

      const toggleCareerBtn = pane.querySelector('[data-toggle-career-stats]');
      if (toggleCareerBtn) {
        toggleCareerBtn.addEventListener('click', () => {
          this.careerStatsCollapsed = !this.careerStatsCollapsed;
          this.saveTodoUiPrefs();
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('click');
          this.renderMarriagesAndRep();
        });
      }
      const toggleRep5Btn = pane.querySelector('[data-toggle-rep5]');
      if (toggleRep5Btn) {
        toggleRep5Btn.addEventListener('click', () => {
          this.repFiveCollapsed = !this.repFiveCollapsed;
          this.saveTodoUiPrefs();
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('click');
          this.renderMarriagesAndRep();
          pane.querySelector('[data-toggle-rep5]')?.focus({preventScroll:true});
        });
      }

      this.bindMarriageActionFolds(pane);
      this.bindOutsideLinks(pane);
      this.bindSingleMarriageActions(pane);

      const maintainBtn = document.getElementById('btnMaintainAllSat');
      if (maintainBtn) {
        maintainBtn.addEventListener('click', () => {
          const res = window.GameEngine.maintainAllMarriagesSatisfaction(2000, 9);
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          this.renderAll();
        });
      }

      const mSortSel = document.getElementById('marriageSortSelect');
      if (mSortSel) {
        mSortSel.addEventListener('change', (e) => {
          this.marriageSort = e.target.value;
          this.renderMarriagesAndRep();
        });
      }

      const batchToggleBtn=pane.querySelector('#btnToggleMarriageBatch');
      const setBatchOpen=(open)=>{
        this.marriageBatchMode=open;
        this.renderMarriagesAndRep();
        pane.querySelector('#btnToggleMarriageBatch')?.focus();
      };
      batchToggleBtn?.addEventListener('click',()=>setBatchOpen(!this.marriageBatchMode));
      pane.querySelector('#btnCloseMarriageBatch')?.addEventListener('click',()=>setBatchOpen(false));

      pane.querySelectorAll('[data-marriage-check]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const mid = cb.dataset.marriageCheck;
          const set = new Set(this.selectedMarriageIds || []);
          if (cb.checked) {
            set.add(mid);
            this.marriageBatchMode = true;
          } else {
            set.delete(mid);
          }
          this.selectedMarriageIds = Array.from(set);
          this.renderMarriagesAndRep();
        });
      });

      const batchSelAll = document.getElementById('btnBatchSelectAll');
      if (batchSelAll) {
        batchSelAll.addEventListener('click', () => {
          this.selectedMarriageIds = s.marriages.map(x => x.id);
          this.marriageBatchMode = true;
          this.renderMarriagesAndRep();
        });
      }

      const batchInvert = document.getElementById('btnBatchInvert');
      if (batchInvert) {
        batchInvert.addEventListener('click', () => {
          const cur = new Set(this.selectedMarriageIds || []);
          this.selectedMarriageIds = s.marriages.filter(x => !cur.has(x.id)).map(x => x.id);
          this.marriageBatchMode = true;
          this.renderMarriagesAndRep();
        });
      }

      const batchClear = document.getElementById('btnBatchClear');
      if (batchClear) {
        batchClear.addEventListener('click', () => {
          this.selectedMarriageIds = [];
          this.renderMarriagesAndRep();
        });
      }

      const bindSimpleBatch = (id, fn, sound = 'match', tone = 'gold') => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('click', () => {
          const res = fn();
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? sound : 'warn');
          this.toast(res.msg, res.ok ? tone : 'warn');
          if (res.ok) this.selectedMarriageIds = [];
          this.renderAll();
        });
      };
      bindSimpleBatch('btnBatchAnniversary', () => window.GameEngine.batchAnniversaryMarriages(this.selectedMarriageIds), 'match', 'gold');
      bindSimpleBatch('btnBatchHeartTalk', () => window.GameEngine.batchHeartTalkMarriages(this.selectedMarriageIds), 'tea', 'jade');
      bindSimpleBatch('btnBatchCounselPatience', () => window.GameEngine.batchCounselPatienceMarriages(this.selectedMarriageIds), 'tea', 'jade');
      bindSimpleBatch('btnBatchResolveSecrets', () => window.GameEngine.batchResolveSecretsMarriages(this.selectedMarriageIds), 'match', 'gold');
      bindSimpleBatch('btnBatchBabyGift', () => window.GameEngine.batchSendBabyGiftMarriages(this.selectedMarriageIds), 'match', 'gold');

      const batchPhoneBtn = document.getElementById('btnBatchPhoneRevisit');
      if (batchPhoneBtn) {
        batchPhoneBtn.addEventListener('click', () => {
          const res = window.GameEngine.batchRevisitMarriages(this.selectedMarriageIds, 'phone');
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'tea' : 'warn');
          this.toast(res.msg, res.ok ? 'jade' : 'warn');
          if (res.ok) this.selectedMarriageIds = [];
          this.renderAll();
        });
      }

      const batchVisitBtn = document.getElementById('btnBatchVisitRevisit');
      if (batchVisitBtn) {
        batchVisitBtn.addEventListener('click', () => {
          const res = window.GameEngine.batchRevisitMarriages(this.selectedMarriageIds, 'visit');
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          if (res.ok) this.selectedMarriageIds = [];
          this.renderAll();
        });
      }

      const batchSalonBtn = document.getElementById('btnBatchSalon');
      if (batchSalonBtn) {
        batchSalonBtn.addEventListener('click', () => {
          const res = window.GameEngine.batchHostHarmonySalon(this.selectedMarriageIds);
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          if (res.ok) this.selectedMarriageIds = [];
          this.renderAll();
        });
      }

      const batchArchiveBtn = document.getElementById('btnBatchArchive');
      if (batchArchiveBtn) {
        batchArchiveBtn.addEventListener('click', () => {
          this.openBatchArchiveConfirmModal(this.selectedMarriageIds);
        });
      }

    },

    openRevisitModal(marriage, report, visitEvent = null) {
      const m = marriage;
      const dimKeys = ['finances', 'dining', 'intimacy', 'rhythm'];
      const adviceLabels = {
        finances: '支招：共同记账与零花分配',
        dining: '支招：周末备菜与轮流下厨',
        intimacy: report.isAdult ? '支招：错峰留独处时光多温存' : '支招：多留真诚沟通与陪伴时间',
        rhythm: '支招：协调作息与固定散步夜'
      };
      const revMood = (visitEvent && visitEvent.artMood) ? visitEvent.artMood : ((Array.isArray(m.children) && m.children.length > 0) ? 'birth_joy' : 'warm_anniversary');
      const revArt = window.EventArt ? window.EventArt.renderBanner(revMood) : '';
      const html = `
        ${revArt}
        <div class="modal-header">
          <div>
            <h3>婚后多维回访 · ${m.male.name} & ${m.female.name}</h3>
            <p class="item-desc">${m.male.age}岁(${m.male.job}) × ${m.female.age}岁(${m.female.job}) · 综合四维均分 <strong>${report.overall}/100</strong></p>
            ${(() => {
              const risk = window.GameEngine.getMarriageRiskProfile ? window.GameEngine.getMarriageRiskProfile(m) : { compatibility: 60, tier: 'mid', label: '磨合中', riskHint: '' };
              return `
                <div class="revisit-compat-bar">
                  <span class="revisit-sat-chip">满意度 <strong>${m.satisfaction}/100</strong></span>
                  <span class="compat-pill is-${risk.tier}" title="${this.escapeAttr(risk.riskHint)}">契合度 ${risk.compatibility}/100 · ${risk.label}</span>
                  <span class="revisit-risk-hint">${this.escapeAttr(risk.riskHint)}</span>
                </div>
              `;
            })()}
          </div>
          <button type="button" class="btn-subtle" id="btnCloseModal">关闭</button>
        </div>
        ${visitEvent ? `
          <div class="visit-event-card ${visitEvent.kind === 'marriage_event' ? 'is-actionable' : 'is-bonus'}">
            <div class="visit-event-title">✨ ${this.escapeAttr(visitEvent.title)}</div>
            <p class="visit-event-desc">${this.escapeAttr(visitEvent.desc)}</p>
            ${visitEvent.kind === 'instant' && visitEvent.effectText ? `
              <div class="visit-event-effect">${this.escapeAttr(visitEvent.effectText)}</div>
            ` : ''}
            ${visitEvent.kind === 'marriage_event' && visitEvent.event ? `
              <button type="button" class="btn-primary btn-xs" id="btnHandleVisitEvent">立即处理上门偶遇事件</button>
            ` : ''}
          </div>
        ` : ''}
        <div style="display:flex;flex-direction:column;gap:10px;margin:12px 0;">
          ${dimKeys.map((k) => {
            const val = report.dims[k];
            const isWeak = report.weakestKey === k;
            return `
              <div style="padding:8px 10px;border:1px solid ${isWeak ? 'var(--accent-red)' : 'var(--border-ink)'};border-radius:8px;background:${isWeak ? 'rgba(180,60,50,0.06)' : 'rgba(250,245,235,0.65)'};">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                  <strong>${report.labels[k]}${isWeak ? ' · <span style="color:var(--accent-red);">当前短板</span>' : ''}</strong>
                  <span>${val}/100</span>
                </div>
                <div class="bar-track" style="margin-bottom:5px;">
                  <div class="bar-fill ${val >= 70 ? 'jade' : (val >= 45 ? 'gold' : '')}" style="width:${val}%"></div>
                </div>
                <p class="item-desc" style="margin:0 0 6px 0;">“${report.feedback[k]}”</p>
                <button type="button" class="btn-subtle" data-advice-dim="${k}" style="font-size:12px;padding:4px 10px;">
                  ${adviceLabels[k]}${isWeak ? '（+14 / 满意度+9）' : '（+9 / 满意度+5）'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="revisit-salon-box">
          <span>💫 <strong>深度提升契合度：</strong>单靠短期哄开心难治本，安排一次「夫妻默契沙龙」可稳步提升长期契合度 (+4~6) 并降低出轨/离婚隐患。</span>
          <button type="button" class="btn-primary btn-xs" id="btnRevisitSalon">夫妻默契沙龙 (-¥80)</button>
        </div>
      `;
      this.openModal(html);
      const body = document.getElementById('modalSheet');
      if (body) {
        const closeBtn = body.querySelector('#btnCloseModal');
        if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());
        const visitEvBtn = body.querySelector('#btnHandleVisitEvent');
        if (visitEvBtn && visitEvent && visitEvent.event) {
          visitEvBtn.addEventListener('click', () => {
            this.closeModal();
            if (typeof this.openMarriageEventModal === 'function') {
              this.openMarriageEventModal(m, visitEvent.event);
            }
          });
        }
        const salonBtn = body.querySelector('#btnRevisitSalon');
        if (salonBtn) {
          salonBtn.addEventListener('click', () => {
            const res = window.GameEngine.hostCoupleHarmonySalon(m.id);
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
            this.toast(res.msg, !res.ok ? 'warn' : (res.negative ? 'warn' : 'gold'));
            if (res.ok) {
              this.closeModal();
              this.renderAll();
            }
          });
        }
        body.querySelectorAll('[data-advice-dim]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const res = window.GameEngine.applyRevisitAdvice(m.id, btn.dataset.adviceDim);
            if (!res.ok) {
              this.toast(res.msg, 'warn');
              return;
            }
            window.AudioSys.play('coin');
            this.toast(res.msg, 'gold');
            this.closeModal();
            this.renderAll();
          });
        });
      }
    },

    // ====================== Tab 4: 事务所经营、专场活动、扩建与招聘 ======================
    showCountyTab(section) {
      this.manageSubTab=section==='inbox'?'inbox':'county';
      this.setTab('manage');
      if(section)requestAnimationFrame(()=>{
        const el=document.getElementById('county-'+section);
        if(el) el.scrollIntoView({block:'start',behavior:'auto'});
      });
    },

    renderCountyDesk(pane, tabs, inboxOnly=false) {
      const eng=window.GameEngine,s=eng.state,c=window.CountyChronicle,b=c.data(s);
      const all=c.readInbox(eng);
      const familyAlerts=window.HouseholdRelations.getAlerts(eng);
      const exposurePending=window.MarriageReconciliation.list(eng).length;
      const group=this.countyFilter||'all';
      const privateLetters=window.PrivateCompanionLetters.list(eng);
      const matches=(entry,key)=>key==='all'||(key==='town'&&!entry.mature)||(entry.mature&&c.topicOf(entry.ev)===key);
      const events=all.filter(e=>matches(e,group)).sort((a,b)=>a.row.day-b.row.day);
      const cooldown=Math.max(0,b.lastAgenda+7-s.day);
      const cash=n=>`${n>=0?'+':'−'}¥${Math.abs(n).toLocaleString()}`;
      const result=b.programLog[0];
      const active=c.collabView(eng),last=b.collabLog[0];
      const draft=this.countyDraft||(this.countyDraft={price:'regular',promo:'board',backup:false});
      const taskName={familiarity:'活动街区熟悉度增量',international:'期间外籍客人正式建档',letters:'期间完成街坊来信'};
      const reports=b.programLog.filter(r=>r?.runId && !r.followup && r.day+3>=s.day);
      const agenda=`
        <div class="county-quicknav" aria-label="周历快捷入口">
          <button type="button" class="btn-subtle btn-xs" data-county-jump="agenda">安排活动</button>
          <button type="button" class="btn-subtle btn-xs" data-county-jump="collab">街坊联办${active?' · 进行中':''}</button>
        </div>
        <section class="county-panel" id="county-agenda">
          <div class="county-title"><h2 class="section-heading">社区周历</h2><span class="county-tag">${b.program?'明日有活动':cooldown?`下次可约：${cooldown} 天后`:'本周可预约'}</span></div>
          <ol class="county-week-grid" aria-label="未来七天">
            ${c.calendar(eng).map(day=>`<li ${day.today?'aria-current="date" class="county-week-today"':''}><strong>${day.today?'今天':day.weekday} · 第 ${day.day} 天</strong>
              ${day.cards.length?day.cards.map(x=>`<span class="county-day-mark" data-kind="${x.type}">${this.escapeAttr(x.label)}</span>`).join(''):'<span class="county-day-empty">暂无安排</span>'}</li>`).join('')}
          </ol>
          <p class="item-desc">友好价容易坐满，精品票客流少但单价高。先看看回本人数，再决定要不要加宣传或雨备。</p>
          ${c.volunteerCredits(eng)?`<p class="county-plan" id="countyVolunteerCredits">志愿小队 · 剩余 ${c.volunteerCredits(eng)} 场助阵（其他周历活动预计到场 +2）</p>`:''}
          <div class="county-draft">
            <label>票价 <select id="countyPrice">${Object.entries(c.pricing).map(([id,x])=>`<option value="${id}" ${draft.price===id?'selected':''}>${x.name}</option>`).join('')}</select></label>
            <label>宣传 <select id="countyPromo">${Object.entries(c.outreach).map(([id,x])=>`<option value="${id}" ${draft.promo===id?'selected':''}>${x.name}${x.cost?' · +¥'+x.cost:''}</option>`).join('')}</select></label>
            <label class="county-opt"><input type="checkbox" id="countyBackup" ${draft.backup?'checked':''}>户外雨备 +¥${c.BACKUP_FEE}</label>
          </div>
          ${b.program?`<div class="county-plan"><strong>${c.programs.find(p=>p.id===b.program.id)?.name||'待办活动'}</strong> · 第 ${b.program.day} 天 · 已付 ¥${b.program.prepaid} · ${c.pricing[b.program.price]?.name||'标准票价'}${b.program.backup?' · 已订雨备':''}${b.program.volunteer?' · 志愿小队助阵':''} <button type="button" class="btn-subtle btn-xs" id="countyCancel">取消（退六成）</button></div>`:''}
          ${result?`<p class="county-result">上场：${result.name} · 到场 ${result.count} 人 · 净收支 ${cash(result.net)}${result.sheltered?' · 已启用雨备':''}${result.volunteer?' · 志愿小队助阵':''}</p>`:''}
          <div class="county-grid">${c.programs.map(p=>`<article class="county-card" data-county-venue="${p.id}"><div><strong>${p.icon} ${p.name}</strong><span class="county-tag">${p.perk}</span></div><p>${p.desc}</p><p data-county-quote></p><p data-county-rain></p><button type="button" class="btn-subtle btn-xs" data-county-program="${p.id}">预约</button></article>`).join('')}</div>
          ${reports.length?`<details class="county-history" open><summary>活动复盘 · 三天内可选一次</summary>${reports.map(r=>`<div class="county-plan"><strong>${this.escapeAttr(r.name)}</strong> · 到场 ${r.count} 人
           ${c.followupsFor(r).map(t=>`<button type="button" title="${t.desc}" class="btn-subtle btn-xs" data-county-followup="${this.escapeAttr(r.runId)}" data-task="${t.id}" ${(t.cost>s.money||(t.id==='callback'&&(s.pausedOrders||r.count<4)))?'disabled':''}>${t.name}${t.cost?' · ¥'+t.cost:''}</button>`).join('')}</div>`).join('')}</details>`:''}
        </section>
        <section class="county-panel" id="county-collab">
          <div class="county-title"><h2 class="section-heading">街坊联办</h2><span class="county-tag">${active?'接单中':'一次只能接一项'}</span></div>
          <p class="item-desc">联办要同时达成到场人数和合作目标；保证金是筹备成本，没完成或退出不退。</p>
          ${active?`<div class="county-card"><strong>${active.def.name}</strong><p>截至第 ${active.active.due} 天 · 符合项目的最佳到场 ${active.active.best}/${active.def.headcount}</p>
             <p>${taskName[active.def.task]} ${active.progress}/${active.target}${active.def.task==='familiarity'&&active.target===0?'（熟悉度已经满了）':''}</p>
             <button type="button" class="btn-primary btn-xs" id="countyCollabClaim" ${active.ready?'':'disabled'}>领取合作款 ¥${active.def.reward}</button>
             <button type="button" class="btn-subtle btn-xs" id="countyCollabDrop">退出项目</button></div>`:
             `<div class="county-grid">${c.collaborations.map(item=>{
               const disabled=s.level<window.GAME_CONFIG.SCENES[item.scene].unlockLevel?'场地未解锁':s.day<(b.collabCooldowns[item.id]||0)?'合作方档期未开放':s.money<item.deposit?'筹备金不足':'';
               return `<article class="county-card"><strong>${item.name}</strong><p>${item.text}</p><p>到场至少 ${item.headcount} 人 · ${item.term} 天 · 达标结款 ¥${item.reward}</p><button type="button" class="btn-subtle btn-xs" data-county-collab="${item.id}" ${disabled?'disabled':''}>${disabled||('接项目 · ¥'+item.deposit)}</button></article>`;
             }).join('')}</div>`}
          ${last?`<p class="county-result">上次联办：${this.escapeAttr(last.title)} · ${this.escapeAttr(last.result)} · ${cash(last.net)}（不含独立活动账）</p>`:''}
        </section>`;
      const inboxCount=all.length+familyAlerts.length+privateLetters.length+exposurePending;
      const inboxCountFor=id=>id==='all'?inboxCount:
        all.filter(e=>matches(e,id)).length+(id==='family'?familyAlerts.length+exposurePending:0);
      const inbox=`<section class="county-panel task-list-panel" id="county-inbox">
          ${this.taskListHeading('县城来信', inboxCount, `${inboxCount} 封待处理`)}
          <p class="item-desc">来信不会打断经营。旧信优先排在前面，过期前随时可以处理。</p>
          <div class="county-quicknav">
            ${([['all','全部'],['town','街坊'],...(b.adults?Object.entries(c.adultTopics):[])]).map(([id,label])=>`<button type="button" class="btn-subtle btn-xs ${group===id?'is-active':''}" data-county-filter="${id}" aria-pressed="${group===id}">${label} <span class="task-list-status">${inboxCountFor(id)}</span></button>`).join('')}
            ${b.adults?`<button type="button" class="btn-subtle btn-xs ${group==='private-companion'?'is-active':''}" data-county-filter="private-companion" aria-pressed="${group==='private-companion'}">私密沟通 <span class="task-list-status">${privateLetters.length}</span></button>`:''}
            <button type="button" class="btn-subtle btn-xs" id="countyPractice">去沙盒试剧情</button>
          </div>
          <label class="county-opt"><input type="checkbox" id="countyAdult" ${b.adults?'checked':''}>开启成人关系与家庭剧情（只涉及成年伴侣，可随时关闭）</label>
          ${exposurePending&&(group==='all'||group==='family')?window.MarriageReconciliation.markup(eng,this.escapeAttr):''}
          ${familyAlerts.length&&(group==='all'||group==='family')?`<div class="county-grid outside-alerts">${familyAlerts.map(({marriage,row})=>`<article class="county-card county-private task-list-row"><strong>家庭协商 · ${row.state==='discovered'?'关系已曝光':'需要回顾压力下的安排'}</strong><p>${this.escapeAttr(marriage.male.name+' 与 '+marriage.female.name)}有一件待协商的家庭事项。</p><button type="button" class="btn-subtle btn-xs" data-outside-mid="${this.escapeAttr(marriage.id)}" data-outside-id="${this.escapeAttr(row.id)}">查看三方意愿</button></article>`).join('')}</div>`:''}
          ${b.adults&&(group==='all'||group==='private-companion')?this.renderPrivateCompanionMail(eng):''}
          <div class="county-grid">${events.length?events.map(({row,ev,pair,mature})=>`<article class="county-card task-list-row ${mature?'county-private':''}">
            <div><strong>${ev.title}</strong><span class="task-list-status ${s.day-row.day>=5?'tone-danger':''}">${mature?'18+ '+c.adultTopics[c.topicOf(ev)]:'街坊来信'} · ${s.day-row.day>=5?'今日到期':(mature&&5-(s.day-row.day)<=2?'即将过期 · ':'')+'剩 '+(5-(s.day-row.day))+' 天'}</span></div>
            ${pair?`<p><b>${this.escapeAttr(pair.male.name)} 与 ${this.escapeAttr(pair.female.name)}</b> · ${row.married?'已婚':'交往中'}</p>`:''}<p>${ev.desc}</p>
            <div class="county-choices task-list-actions">${ev.choices.map((option,i)=>`<button type="button" class="btn-subtle btn-xs task-list-action" data-county-choice="${row.id}" data-idx="${i}" ${option.cost>s.money?'disabled':''}>${option.label}${option.cost?' · ¥'+option.cost:''}</button>`).join('')}
            <button type="button" class="btn-subtle btn-xs task-list-action" data-county-choice="${row.id}" data-idx="-1">跳过</button></div></article>`).join(''):group==='private-companion'?(privateLetters.length?'':'<p class="item-desc task-list-empty">暂无待处理的私密沟通邀请。</p>'):'<p class="item-desc task-list-empty">这个分类暂无待处理来信。</p>'}</div>
          ${b.history.some(h=>h&&(!h.adult||b.adults))?`<details class="county-history"><summary>最近处理记录</summary>${b.history.filter(h=>h&&(!h.adult||b.adults)).slice(0,6).map(h=>`<p>第 ${h.day} 天 · <strong>${this.escapeAttr(h.title)}</strong>：${this.escapeAttr(h.note)}</p>`).join('')}</details>`:''}
          ${b.lifeLog.length?`<details class="county-history"><summary>家庭变故记录</summary>${b.lifeLog.slice(0,6).map(h=>`<p>第 ${h.day} 天 · <strong>${this.escapeAttr(h.title)}</strong>：${this.escapeAttr(h.text)}</p>`).join('')}</details>`:''}
        </section>`;
      pane.innerHTML=`${tabs}${inboxOnly?inbox:agenda}`;
      if(inboxOnly)this.bindPrivateCompanionMail(pane,eng);
      this.bindOutsideLinks(pane);
      const run=fn=>{const r=fn();this.toast(r.msg,r.ok?'jade':'warn');if(r.ok)this.renderAll();};
      pane.querySelectorAll('[data-msub]').forEach(btn=>btn.addEventListener('click',()=>{this.manageSubTab=btn.dataset.msub;this.renderManage();}));
      pane.querySelectorAll('[data-county-jump]').forEach(btn=>btn.addEventListener('click',()=>document.getElementById('county-'+btn.dataset.countyJump)?.scrollIntoView({block:'start'})));
      const picks=pane.querySelector('#countyPrice'), promo=pane.querySelector('#countyPromo'),backup=pane.querySelector('#countyBackup');
      const paint=()=>{
        Object.assign(draft,{price:picks.value,promo:promo.value,backup:backup.checked});
        for(const p of c.programs){
          const card=pane.querySelector(`[data-county-venue="${p.id}"]`);
          const f=c.forecast(eng,p,draft,false), rain=p.outdoor?c.forecast(eng,p,draft,true):null;
          card.querySelector('[data-county-quote]').textContent=`单人 ¥${f.ticket} · ${f.low}–${f.high} 人 · 回本需 ${f.breakEven} 人${f.volunteer?" · 志愿助阵":""}`;
          card.querySelector('[data-county-rain]').textContent=rain?`雨雪天 ${rain.low}–${rain.high} 人${rain.sheltered?'（转室内，最多 8 人）':''}`:'室内活动，天气不减员';
          const btn=card.querySelector('[data-county-program]');
          const reason=s.level<window.GAME_CONFIG.SCENES[p.scene].unlockLevel?'场地未解锁':(b.program||cooldown?'本周已排期':(s.money<f.fee?'经费不足':''));
          btn.disabled=Boolean(reason);btn.textContent=reason||`预约 · ¥${f.fee}`;
        }
      };
      if(!inboxOnly){[picks,promo,backup].forEach(el=>el.addEventListener('change',paint));paint();}
      pane.querySelectorAll('[data-county-program]').forEach(btn=>btn.addEventListener('click',()=>run(()=>c.plan(eng,btn.dataset.countyProgram,draft))));
      pane.querySelectorAll('[data-county-followup]').forEach(btn=>btn.addEventListener('click',()=>run(()=>c.followup(eng,btn.dataset.countyFollowup,btn.dataset.task))));
      pane.querySelectorAll('[data-marriage-exposure]').forEach(btn=>btn.addEventListener('click',async()=>{
        const m=window.MarriageReconciliation.list(eng).find(x=>x.id===btn.dataset.marriageExposure);
        if(!m)return;
        const method=btn.dataset.marriageExposureChoice, c=window.MarriageReconciliation.choices[method];
        if(method==='divorce'){
          const ok=await this.confirmDialog({title:'离婚确认',message:'确定结束这段婚姻？',confirmLabel:'确定离婚',cancelLabel:'取消',tone:'warn'});
          if(!ok)return;
        }
        run(()=>window.MarriageReconciliation.resolve(eng,m.id,method));
      }));
      pane.querySelectorAll('[data-county-choice]').forEach(btn=>btn.addEventListener('click',()=>run(()=>{
        const out=c.resolve(eng,btn.dataset.countyChoice,Number(btn.dataset.idx));
        if(out?.ok)window.A5AdultDesk?.noteLetter?.();
        return out;
      })));
      pane.querySelectorAll('[data-county-filter]').forEach(btn=>btn.addEventListener('click',()=>{this.countyFilter=btn.dataset.countyFilter;this.renderManage();pane.querySelector(`[data-county-filter="${this.countyFilter}"]`)?.focus();}));
      pane.querySelectorAll('[data-county-collab]').forEach(btn=>btn.addEventListener('click',()=>run(()=>c.collabStart(eng,btn.dataset.countyCollab))));
      pane.querySelector('#countyCollabClaim')?.addEventListener('click',()=>run(()=>c.finishCollab(eng,'claim')));
      pane.querySelector('#countyCollabDrop')?.addEventListener('click',async()=>{if(await this.confirmDialog({title:'退出联办',message:'退出后本次筹备金不退，确定退出？',tone:'warn'})&&pane.isConnected)run(()=>c.finishCollab(eng,'abandon'));});
      pane.querySelector('#countyCancel')?.addEventListener('click',()=>run(()=>c.cancel(eng)));
      pane.querySelector('#countyPractice')?.addEventListener('click',()=>this.openSandboxModal({storyFocus:true}));
      pane.querySelector('#countyAdult')?.addEventListener('change',e=>{c.setAdults(eng,e.currentTarget.checked);this.countyFilter='all';this.renderAll();pane.querySelector('#countyAdult').focus();});
    },

    renderLedgerCareButton(kind, id) {
      const offer = window.GameEngine.ledgerCareOffer(kind, id);
      if (!offer.label) return '';
      return `<span style="display:inline-flex;flex-direction:column;max-width:100%;">
        <button type="button" class="btn-subtle" data-ledger-care="${this.escapeAttr(id)}" data-ledger-kind="${kind}"
          ${offer.ok ? '' : 'disabled'} title="${this.escapeAttr(offer.reason || offer.describe)}">${offer.label} · ¥${offer.fee}</button>
        <small class="item-desc">${this.escapeAttr(offer.reason || offer.describe)}</small>
      </span>`;
    },

    renderManage() {
      const pane = document.getElementById('pane-manage');
      const s = window.GameEngine.state;
      const cfg = window.GAME_CONFIG;
      const curShop = cfg.SHOP_TIERS[s.shopTier - 1];
      const nextShop = cfg.SHOP_TIERS[s.shopTier];

      const coms = s.commissions || [];
      const curW = window.GameEngine.getCurrentWeather();
      const decors = cfg.SHOP_DECOR_UPGRADES || [];
      const ownedDecors = s.decorUpgrades || [];
      if(this.manageSubTab==='friends')window.AnonymousVenues.reconcileFriends(window.GameEngine);
      const friendsList = Array.isArray(s.friends) ? s.friends : [];
      const platonicFriends = this.manageSubTab==='friends'?window.AnonymousVenues.listedFriends(window.GameEngine):[];
      const datingList = Array.isArray(s.dating) ? s.dating : [];
      const marriagesList = Array.isArray(s.marriages) ? s.marriages : [];
      const subTab = this.manageSubTab || 'todo';
      const countyCount = window.CountyChronicle.readInbox(window.GameEngine).length+window.PrivateCompanionLetters.list(window.GameEngine).length;
      const outsideCount = window.HouseholdRelations.adults(window.GameEngine)?window.HouseholdRelations.deskCases(window.GameEngine).length:null;
      const neighborService=window.NeighborAffairs;
      const neighborData=subTab==='neighbors'?neighborService?.snapshot(window.GameEngine):null;
      const neighborCount=neighborService?.count?.(window.GameEngine)??null;
      const manageTab=(id,label)=>`<button type="button" class="seg-btn ${subTab===id?'is-active':''}" data-msub="${id}"${subTab===id?' aria-current="page"':''}>${label}</button>`;
      const tabCount=(count,label)=>count==null?'':` <span class="relationship-tab-count" aria-label="${count} ${label}">${count}</span>`;
      const subTabBarHtml = `
        <nav class="manage-subtabs manage-nav" aria-label="经营与关系管理">
          <div class="segmented-control manage-nav-core" role="group" aria-label="经营与档案">
            ${manageTab('todo','经营待办')}
            ${manageTab('overview','经营工具')}
            ${manageTab('county','社区周历')}
            ${manageTab('inbox','县城来信'+(countyCount?' '+(countyCount>99?'99+':countyCount):''))}
            ${manageTab('friends','朋友 ('+(friendsList.length+(s.platonicFriends?.length||0))+')')}
            ${manageTab('dating','交往 ('+datingList.length+')')}
            ${manageTab('married','结婚 ('+marriagesList.length+')')}
            ${manageTab('outside','第三者'+tabCount(outsideCount,'段在册'))}
          </div>
          <div class="segmented-control manage-nav-ledgers" role="group" aria-label="关系台账">
            ${neighborService?manageTab('neighbors','友邻'+tabCount(neighborCount,'段友邻记录')):''}
            ${manageTab('private-companion','私密伴侣'+tabCount(window.PrivateCompanion.count(window.GameEngine),'段私密伴侣记录'))}
            ${manageTab('monastic','出家'+tabCount(window.MonasticLife.count(window.GameEngine),'条出家档案'))}
            ${manageTab('anonymous','匿名者')}
          </div>
        </nav>
      `;

      if (subTab === 'todo') {
        pane.innerHTML = `${subTabBarHtml}<div id="manageTodoPage">${this.renderDailyFocusStrip()}</div>`;
        this.bindDailyFocusStrip(pane);
        pane.querySelectorAll('[data-msub]').forEach(btn=>btn.addEventListener('click',()=>{
          this.manageSubTab=btn.dataset.msub;
          this.renderManage();
        }));
        return;
      }
      if (subTab === 'neighbors'&&neighborData&&this.renderNeighborAffairs) { this.renderNeighborAffairs(pane,subTabBarHtml,neighborData);return; }
      if (subTab === 'monastic') { this.renderMonasticLedger(pane,subTabBarHtml);return; }
      if (subTab === 'private-companion') { this.renderPrivateCompanionDesk(pane,subTabBarHtml);return; }
      if (subTab === 'anonymous') { window.AnonymousLedger.render(this,pane,subTabBarHtml);return; }
      if (subTab === 'outside') { this.renderRelationshipDesk(pane,subTabBarHtml);return; }
      if (subTab === 'county'||subTab === 'inbox') { this.renderCountyDesk(pane,subTabBarHtml,subTab==='inbox');return; }
      const bindLedgerCare = () => {
        pane.querySelectorAll('[data-ledger-care]').forEach(button => button.addEventListener('click', () => {
          button.disabled = true;
          const res = window.GameEngine.purchaseLedgerCare(button.dataset.ledgerKind, button.dataset.ledgerCare);
          this.toast(res.msg, res.ok ? 'jade' : 'warn');
          this.renderAll();
        }));
      };
      if (subTab === 'friends') {
        const rows=[...friendsList,...platonicFriends];
        const byId=new Map(rows.map(fr=>[fr.id,fr]));
        const engine=window.GameEngine;
        const act=(id,mode)=>byId.get(id)?.pendingFriend?window.AnonymousVenues.pendingFriendAction(engine,id,mode):
          mode==='remove'?engine.returnFriendToRoster(id):engine.chatFriendPair(id,mode);
        pane.innerHTML = `
          ${subTabBarHtml}
          <h2 class="section-heading" style="margin-top:4px;">🤝 朋友列表 (${friendsList.length+platonicFriends.length} 对)</h2>
          ${rows.length ? window.LedgerBatch.markup() : ''}
          ${!rows.length ? `
            <div class="empty-state-box">
              <p class="item-desc" style="margin:0 0 8px;">暂无朋友列表记录。可在「红线牵线板」登记双边朋友，自此不再将这一对安排相亲。</p>
              <button type="button" class="btn-subtle" id="btnSubGoMatch">去红线牵线板</button>
            </div>
          ` : rows.map((fr) => {
            const isMinor = (fr.male.age || 0) < 18 || (fr.female.age || 0) < 18;
            const familiarity=fr.familiarity ?? 0;
            const reason=fr.pendingFriend?'这段旧友谊须先转为普通朋友':engine.friendProgressionReason(fr);
            const reasons=fr.pendingFriend?fr.reasons:[reason].filter(Boolean);
            const canToDating=!reason&&familiarity>=50;
            const canToMarry=!reason&&familiarity>=72;
            return `
              <div class="dating-card friend-ledger-card" data-friend-card="${this.escapeAttr(fr.id)}" ${fr.pendingFriend?'data-platonic-friend':''}>
                <div class="dating-card-head">
                  <div class="dating-avatars">
                    <div class="avatar-thumb clickable-avatar" data-friend-profile="${fr.id}" data-role="male" title="点击查看 ${this.escapeAttr(fr.male.name)} 资料">${window.PortraitEngine.renderPortraitSVG(fr.male, { mode: 'avatar' })}</div>
                    <span class="dating-link-icon">🤝</span>
                    <div class="avatar-thumb clickable-avatar" data-friend-profile="${fr.id}" data-role="female" title="点击查看 ${this.escapeAttr(fr.female.name)} 资料">${window.PortraitEngine.renderPortraitSVG(fr.female, { mode: 'avatar' })}</div>
                  </div>
                  <div class="item-main">
                    <p class="item-title">${this.escapeAttr(fr.male.name)} (${fr.male.age}岁·${this.escapeAttr(fr.male.job||'职业未登记')}) & ${this.escapeAttr(fr.female.name)} (${fr.female.age}岁·${this.escapeAttr(fr.female.job||'职业未登记')})</p>
                    <p class="item-desc">相识 ${fr.weeksKnown || 0} 周${fr.addedDate?'（始于 '+this.escapeAttr(fr.addedDate)+'）':''} · ${isMinor ? '纯友谊联络阶段' : '友情升温中'}</p>
                  </div>
                </div>
                <div class="score-bars-grid" style="margin:8px 0;">
                  ${this.renderBarRow('友情 / 熟悉度', fr.familiarity ?? 50, 100, 'jade')}
                  ${this.renderBarRow('契合度', fr.compatibility ?? 55, 100, 'gold')}
                </div>
                ${fr.lastNote ? `<p class="item-desc" style="margin:0 0 8px;">${this.escapeAttr(fr.lastNote)}</p>` : ''}
                <div class="dating-actions">
                  <button type="button" class="btn-subtle" data-friend-chat="${fr.id}">💬 闲聊联络</button>
                  ${this.renderLedgerCareButton('friends', fr.id)}
                  <button type="button" class="btn-danger-subtle" data-friend-cold="${fr.id}">😑 敷衍冷落 / 话不投机</button>
                  <button type="button" class="btn-subtle" data-friend-return="${fr.id}">↩️ ${fr.pendingFriend||fr.independentFriend129?'结束联络':'退回名册'}</button>
                  <button type="button" class="btn-primary" data-friend-to-dating="${fr.id}" ${canToDating?'':'disabled'}>💕 推进交往</button>
                  <button type="button" class="btn-jade" data-friend-to-marry="${fr.id}" ${canToMarry?'':'disabled'}>💍 直接结婚</button>
                </div>
                ${canToDating&&canToMarry?'':`<div class="friend-progression-reasons item-desc">
                  ${reasons.length?`<p>限制：${this.escapeAttr(reasons.join('；'))}</p>`:''}
                  <p>熟悉度：交往需 ≥ 50，直接结婚需 ≥ 72（当前 ${familiarity}）。</p>
                </div>`}
              </div>
            `;
          }).join('')}
        `;
        window.LedgerBatch.bind(this, pane, 'friends');
        bindLedgerCare();
        this.bindDailyFocusStrip(pane);
        pane.querySelectorAll('[data-msub]').forEach((b) => {
          b.addEventListener('click', () => { this.manageSubTab = b.dataset.msub; this.renderManage(); });
        });
        const goMatch = document.getElementById('btnSubGoMatch');
        if (goMatch) goMatch.addEventListener('click', () => this.setTab('matchboard'));
        pane.querySelectorAll('[data-friend-profile]').forEach((el) => {
          el.addEventListener('click', () => {
            const fr = byId.get(el.dataset.friendProfile);
            const role = el.dataset.role;
            if(!fr?.[role])return;
            if(fr.pendingFriend||fr.independentFriend129){
              const id=fr[role].id,t=this.resolveLinkedProfile(id,id);
              if(t)this.openCharacterProfileModal(t.person,{...t.openOpts,privateFamilyViewer:id});
            }else this.openCharacterProfileModal(fr[role], { isFriend: true, friendId: fr.id, role });
          });
        });
        pane.querySelectorAll('[data-friend-chat]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = act(b.dataset.friendChat, 'warm');
            this.toast(res.msg, res.ok ? 'jade' : 'warn');
            this.renderAll();
          });
        });
        pane.querySelectorAll('[data-friend-cold]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = act(b.dataset.friendCold, 'cold');
            this.toast(res.msg, 'warn');
            this.renderAll();
          });
        });
        pane.querySelectorAll('[data-friend-to-dating]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = window.GameEngine.promoteFriendToDating(b.dataset.friendToDating);
            this.toast(res.msg, res.ok ? 'gold' : 'warn');
            if (res.ok) this.manageSubTab = 'dating';
            this.renderAll();
          });
        });
        pane.querySelectorAll('[data-friend-to-marry]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = window.GameEngine.promoteFriendToMarriage(b.dataset.friendToMarry);
            this.toast(res.msg, res.ok ? 'gold' : 'warn');
            if (res.ok) this.manageSubTab = 'married';
            this.renderAll();
          });
        });
        pane.querySelectorAll('[data-friend-return]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = act(b.dataset.friendReturn, 'remove');
            this.toast(res.msg, res.ok ? 'jade' : 'warn');
            this.renderAll();
          });
        });
        return;
      }

      if (subTab === 'dating') {
        pane.innerHTML = `
          ${subTabBarHtml}
          <h2 class="section-heading" style="margin-top:4px;">💕 交往中情侣 (${datingList.length} 对 · 仅限 18+ · 比已婚更易触发分手)</h2>
          ${datingList.length ? window.LedgerBatch.markup() : ''}
          ${datingList.length === 0 ? `
            <div class="empty-state-box">
              <p class="item-desc" style="margin:0 0 8px;">当前暂无交往中的情侣。在「红线牵线板」或「朋友」列表推进后，男女朋友将在此跟踪，不再占用牵线板。</p>
              <button type="button" class="btn-subtle" id="btnSubGoMatch">去红线牵线板</button>
            </div>
          ` : datingList.map((d) => {
            const risk = window.GameEngine.getDatingBreakupRisk(d);
            return `
              <div class="dating-card" data-dating-card="${d.id}">
                <div class="dating-card-head">
                  <div class="dating-avatars">
                    <div class="avatar-thumb clickable-avatar" data-dating-profile="${d.id}" data-role="male" title="点击查看 ${d.male.name} 资料">${window.PortraitEngine.renderPortraitSVG(d.male, { mode: 'avatar' })}</div>
                    <span class="dating-link-icon">💕</span>
                    <div class="avatar-thumb clickable-avatar" data-dating-profile="${d.id}" data-role="female" title="点击查看 ${d.female.name} 资料">${window.PortraitEngine.renderPortraitSVG(d.female, { mode: 'avatar' })}</div>
                  </div>
                  <div class="item-main">
                    <p class="item-title">${d.male.name} (${d.male.age}岁·${d.male.job}) & ${d.female.name} (${d.female.age}岁·${d.female.job})</p>
                    <p class="item-desc">已交往 ${d.weeksDating || 0} 周（约会 ${d.dates || 0} 次） · <span class="dating-risk-pill is-${risk.prob >= 0.3 ? 'high' : (risk.prob >= 0.18 ? 'mid' : 'low')}">${risk.label} (周分手率 ${risk.pct}%)</span></p>
                  </div>
                </div>
                <div class="score-bars-grid" style="margin:8px 0;">
                  ${this.renderBarRow('恋爱感情度', d.affection || 60, 100)}
                  ${this.renderBarRow('契合度', d.compatibility || 60, 100, 'jade')}
                </div>
                ${d.lastEventNote ? `<p class="item-desc" style="margin:0 0 8px;">${this.escapeAttr(d.lastEventNote)}</p>` : ''}
                <div class="dating-actions">
                  <button type="button" class="btn-subtle" data-dating-chat="${d.id}">💬 谈心</button>
                  ${this.renderLedgerCareButton('dating', d.id)}
                  <button type="button" class="btn-danger-subtle" data-dating-cold="${d.id}">😒 敷衍冷战 / 说重话</button>
                  <button type="button" class="btn-subtle" data-dating-date="${d.id}">☕ 约会升温 (-¥60)</button>
                  <button type="button" class="btn-jade" data-dating-marry="${d.id}" ${risk.canMarry ? '' : 'disabled'} title="需感情度 ≥ 72（或约会 ≥ 2 次且感情度 ≥ 65）">💍 领证结婚${risk.canMarry ? '' : ' (感情度不足)'}</button>
                  <button type="button" class="btn-danger-subtle" data-dating-breakup="${d.id}">💔 劝分</button>
                </div>
              </div>
            `;
          }).join('')}
        `;
        window.LedgerBatch.bind(this, pane, 'dating');
        bindLedgerCare();
        this.bindDailyFocusStrip(pane);
        pane.querySelectorAll('[data-msub]').forEach((b) => {
          b.addEventListener('click', () => { this.manageSubTab = b.dataset.msub; this.renderManage(); });
        });
        const goMatch = document.getElementById('btnSubGoMatch');
        if (goMatch) goMatch.addEventListener('click', () => this.setTab('matchboard'));
        pane.querySelectorAll('[data-dating-profile]').forEach((el) => {
          el.addEventListener('click', () => {
            const d = datingList.find(x => x.id === el.dataset.datingProfile);
            const role = el.dataset.role;
            if (d && d[role]) this.openCharacterProfileModal(d[role], { isDating: true, datingId: d.id, role });
          });
        });
        pane.querySelectorAll('[data-dating-chat]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = window.GameEngine.chatDatingCouple(b.dataset.datingChat, 'warm');
            this.toast(res.msg, res.ok ? 'jade' : 'warn');
            this.renderAll();
          });
        });
        pane.querySelectorAll('[data-dating-cold]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = window.GameEngine.chatDatingCouple(b.dataset.datingCold, 'cold');
            this.toast(res.msg, 'warn');
            this.renderAll();
          });
        });
        pane.querySelectorAll('[data-dating-date]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = window.GameEngine.dateDatingCouple(b.dataset.datingDate);
            this.toast(res.msg, res.ok ? 'gold' : 'warn');
            this.renderAll();
          });
        });
        pane.querySelectorAll('[data-dating-marry]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = window.GameEngine.promoteDatingToMarriage(b.dataset.datingMarry);
            this.toast(res.msg, res.ok ? 'gold' : 'warn');
            if (res.ok) this.manageSubTab = 'married';
            this.renderAll();
          });
        });
        pane.querySelectorAll('[data-dating-breakup]').forEach((b) => {
          b.addEventListener('click', () => {
            const res = window.GameEngine.breakupDating(b.dataset.datingBreakup, '经红娘劝分，好聚好散', true);
            this.toast(res.msg, 'warn');
            this.renderAll();
          });
        });
        return;
      }

      if (subTab === 'married') {
        const pregnancySnapshot=window.HouseholdRelations.pregnancyHouseholdSnapshot(window.GameEngine);
        pane.innerHTML = `
          ${subTabBarHtml}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:4px 0 10px;">
            <h2 class="section-heading" style="margin:0;">💍 已婚家庭一览 (${marriagesList.length} 对在访)</h2>
            <button type="button" class="btn-subtle" id="btnJumpToMarriagesTab" style="font-size:12px;">打开完整「婚后与口碑」墙 ↗</button>
          </div>
          ${marriagesList.length === 0 ? `
            <div class="empty-state-box">
              <p class="item-desc" style="margin:0;">暂无已婚家庭。从「牵线板」或「交往」列表领证结婚后将显示在此处。</p>
            </div>
          ` : marriagesList.map((m) => `
            <div class="dating-card">
              <div class="dating-card-head">
                <div class="dating-avatars household-strip">
                  <div class="avatar-thumb clickable-avatar" data-mar-profile="${m.id}" data-role="male">${window.PortraitEngine.renderPortraitSVG(m.male, { mode: 'avatar', ignoreDivorce: true })}</div>
                  <span class="dating-link-icon">💍</span>
                  <div class="avatar-thumb clickable-avatar" data-mar-profile="${m.id}" data-role="female">${window.PortraitEngine.renderPortraitSVG(m.female, { mode: 'avatar', ignoreDivorce: true })}</div>
                  ${this.renderOutsidePortraits(m)}
                </div>
                <div class="item-main">
                  <p class="item-title">${m.male.name} & ${m.female.name}${m.forced ? '（强扭）' : ''}</p>
                  <p class="item-desc">结婚 ${m.monthsMarried || 0} 个月 · 满意度 <strong>${m.satisfaction}/100</strong> · 契合度 <strong>${m.compatibility || 60}</strong>${(m.children && m.children.length) ? ' · 👶 ' + m.children.length + ' 娃' : ''}</p>
                  <details class="marriage-action-fold" data-marriage-action-fold="ledger:${this.escapeAttr(m.id)}"${this.marriageActionsOpen('ledger:'+m.id)}>
                    <summary>婚后操作</summary>
                    ${this.renderSingleMarriageActions(m)}
                  </details>
                  ${this.renderOpenInvite(m)}
                    ${this.renderHouseholdPrivateCases(m)}
                  ${this.renderHouseholdChildren(m,pregnancySnapshot)}
                </div>
              </div>
            </div>
          `).join('')}
        `;
        this.bindSingleMarriageActions(pane);
        this.bindDailyFocusStrip(pane);
        this.bindOutsideLinks(pane);
        this.bindMarriageActionFolds(pane);
        pane.querySelectorAll('[data-msub]').forEach((b) => {
          b.addEventListener('click', () => { this.manageSubTab = b.dataset.msub; this.renderManage(); });
        });
        const jmp = document.getElementById('btnJumpToMarriagesTab');
        if (jmp) jmp.addEventListener('click', () => this.setTab('marriages'));
        pane.querySelectorAll('[data-mar-profile]').forEach((el) => {
          el.addEventListener('click', () => {
            const mar = marriagesList.find(x => x.id === el.dataset.marProfile);
            const role = el.dataset.role;
            if (mar && mar[role]) this.openCharacterProfileModal(mar[role], { isMarried: true, marriageId: mar.id, role });
          });
        });
        return;
      }

      pane.innerHTML = `
        ${subTabBarHtml}
        ${window.NeighborContracts?.render(window.GameEngine) || ''}
        <div class="list-item-row" style="margin-bottom:12px;background:rgba(248,240,224,0.85);">
          <div class="item-main">
            <p class="item-title">${curW.icon} 今日天气：${curW.name}</p>
            <p class="item-desc">${s.headline || curW.desc}</p>
          </div>
        </div>
        ${(s.eventLog && s.eventLog.length > 0) ? `
          <div class="event-log-card">
            <h2 class="section-heading" style="margin:0 0 8px;">📜 红娘风波日志（最近 ${Math.min(6, s.eventLog.length)} 条）</h2>
            <div class="event-log-list">
              ${s.eventLog.slice(0, 6).map(ev => `
                <div class="event-log-row cat-${ev.category || 'general'}">
                  <span class="event-log-tag">${ev.tag}</span>
                  <span class="event-log-text">${ev.text}</span>
                  <span class="event-log-date">${ev.date}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <h2 class="section-heading">门面软装升级 (${ownedDecors.length}/${decors.length})</h2>
        ${ownedDecors.length > 0 ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">${decors.filter(d => ownedDecors.includes(d.id)).map(d => `<span style="font-size:11px;padding:3px 8px;border-radius:99px;background:rgba(190,56,48,0.10);color:var(--accent-red);border:1px solid rgba(190,56,48,0.28);">✓ ${d.name}</span>`).join('')}</div>` : ''}
        <div style="margin-bottom:16px;">
          ${decors.map((dc) => {
            const has = ownedDecors.includes(dc.id);
            const locked = !has && s.stats.totalDeals < dc.reqDeals;
            return `
              <div class="list-item-row">
                <div class="item-main">
                  <p class="item-title">${dc.name}（¥${dc.cost}）</p>
                  <p class="item-desc">${dc.desc}${dc.reqDeals > 0 ? ` · 需成单≥${dc.reqDeals}对` : ''}</p>
                </div>
                <button type="button" class="btn-primary" data-buy-decor="${dc.id}" ${has || locked ? 'disabled' : ''}>
                  ${has ? '已添置' : (locked ? '未解锁' : '购置')}
                </button>
              </div>
            `;
          }).join('')}
        </div>

        <section class="task-list-panel task-commissions" id="commissionList" aria-label="本周县城急单委托">
          ${this.taskListHeading('本周急单委托', coms.length, `${coms.length} 项委托`)}
          <div class="task-list-entries">
            ${coms.length === 0 ? `<p class="item-desc task-list-empty">当前急单已全部结清，下周将刷新新的县城委托。</p>` : coms.map((cm) => `
              <article class="task-list-row" data-commission-card="${this.escapeAttr(String(cm.id))}">
                <div class="task-list-row-head">
                  <strong>${this.escapeAttr(cm.title)}</strong>
                  <span class="task-list-status ${cm.daysLeft <= 2 ? 'tone-danger' : ''}">剩 ${cm.daysLeft} 天</span>
                </div>
                <p class="item-desc">${this.escapeAttr(cm.desc)} · 赏金 +¥${Number(cm.rewardMoney || 0).toLocaleString('zh-CN')}</p>
              </article>
            `).join('')}
          </div>
        </section>

        <h2 class="section-heading">举办县城专场联谊活动</h2>
        <div style="margin-bottom:16px;">
          ${cfg.ACTIVITIES.map((act) => {
            const cd = s.activityCooldowns[act.id] || 0;
            const locked = s.level < act.reqLevel;
            const cost = s.staff.includes('planner') ? Math.round(act.cost * 0.75) : act.cost;
            return `
              <div class="list-item-row">
                <div class="item-main">
                  <p class="item-title">${act.name}（¥${cost}）</p>
                  <p class="item-desc">${act.desc}</p>
                </div>
                <button type="button" class="btn-primary" data-host-act="${act.id}" ${locked || cd > 0 ? 'disabled' : ''}>
                  ${locked ? 'Lv.' + act.reqLevel : (cd > 0 ? '冷却' + cd + '天' : '申办')}
                </button>
              </div>
            `;
          }).join('')}
        </div>

        <h2 class="section-heading">门面扩建与收费定价</h2>
        <div class="list-item-row">
          <div class="item-main">
            <p class="item-title">当前：${curShop.name}（月租 ¥${curShop.rent}）</p>
            <p class="item-desc">${nextShop ? `下一级「${nextShop.name}」：${nextShop.desc}（需 Lv.${nextShop.reqLevel} · 口碑≥${nextShop.reqRep}）` : '已达全县最高规格总馆'}</p>
          </div>
          ${nextShop ? `<button type="button" class="btn-primary" id="btnUpgradeShop">扩建 ¥${nextShop.upgradeCost}</button>` : ''}
        </div>

        <div class="list-item-row" style="margin-bottom:16px;">
          <div class="item-main">
            <p class="item-title">新客建档登记费：¥${s.regFee} / 人</p>
            <p class="item-desc">红娘 Lv.2 后可调节（¥99 亲民引流 / ¥199 街坊标准 / ¥299 精品门槛）</p>
          </div>
          <select id="regFeeSelect" class="polaroid-select" style="width:auto;margin:0;">
            <option value="99" ${s.regFee === 99 ? 'selected' : ''}>¥99 亲民档</option>
            <option value="199" ${s.regFee === 199 ? 'selected' : ''} ${s.level < 2 ? 'disabled' : ''}>¥199 标准档</option>
            <option value="299" ${s.regFee === 299 ? 'selected' : ''} ${s.level < 2 ? 'disabled' : ''}>¥299 高端档</option>
          </select>
        </div>

        ${(() => {
          const cf = window.GameEngine.getMonthlyCashflowSummary();
          return `
            <div class="${s.pausedOrders ? 'paused-banner' : 'archived-summary-bar'}" style="margin-bottom:14px;">
              <div>
                <strong>${s.pausedOrders ? '⏸ 暂停接单中 · 专注服务现有会员' : '🟢 营业接单中 · 正常接待上门与活动新客'}</strong>
                <div style="font-size:12px;margin-top:3px;">
                  月固定支出：房租 ¥${cf.rent} + 助手月薪 ¥${cf.staffWages}（${cf.staffCount}人）= <strong>¥${cf.totalMonthlyFixed}/月</strong> · 累计退费 ${cf.refunds} 笔（¥${cf.refundAmount}）
                </div>
              </div>
              <button type="button" class="btn-subtle" id="btnTogglePauseManage">${s.pausedOrders ? '恢复营业接单' : '暂停接单'}</button>
            </div>
          `;
        })()}

        <h2 class="section-heading" id="propShopSection">红娘道具铺（购入后点击任意会员头像即可使用${window.GameEngine.hasStaff('stylist_chen') ? ' · 妆造顾问85折生效中' : ''}）</h2>
        <div style="margin-bottom:18px;">
          ${[...new Set((cfg.SHOP_PROPS||[]).map(p=>p.category||'其他'))].map((category,i)=>{
            const products=(cfg.SHOP_PROPS||[]).filter(p=>(p.category||'其他')===category)
              .sort((a,b)=>window.GameEngine.getPropCost(a)-window.GameEngine.getPropCost(b));
            return `<section class="m376-catalog-section" aria-labelledby="prop-category-${i}">
              <h3 id="prop-category-${i}">${this.escapeAttr(category)} <small>${products.length} 件</small></h3>${products.map(p=>{
            const owned = (s.inventory && s.inventory[p.id]) || 0;
            const finalCost = window.GameEngine.getPropCost(p);
            return `
              <div class="list-item-row">
                <div class="item-main">
                  <p class="item-title">${p.icon} ${p.name} ${owned > 0 ? `<span class="marriage-badge is-unmarried">持有 ${owned} 件</span>` : ''}</p>
                  <p class="item-desc">${p.desc}</p>
                </div>
                <button type="button" class="btn-subtle" data-buy-prop="${p.id}" ${s.money < finalCost ? 'disabled' : ''}>
                  购买 ¥${finalCost}${finalCost < p.cost ? ' (85折)' : ''}
                </button>
              </div>
            `;
           }).join('')}</section>`;
          }).join('')}
        </div>

        <h2 class="section-heading">红娘四维本领进修（每月限1次 · ¥500）</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:18px;">
          <button type="button" class="btn-subtle" data-train="affinity">亲和力 ${s.skills.affinity} (+6)</button>
          <button type="button" class="btn-subtle" data-train="insight">看人眼力 ${s.skills.insight} (+6)</button>
          <button type="button" class="btn-subtle" data-train="eloquence">说媒口才 ${s.skills.eloquence} (+6)</button>
          <button type="button" class="btn-subtle" data-train="planning">活动策划 ${s.skills.planning} (+6)</button>
        </div>

        <h2 class="section-heading">团队助手招聘与异业联盟（在岗 ${s.staff.length}/${cfg.STAFF_ROLES.length} 位）</h2>
        ${s.staff.length > 0 ? `<p class="item-desc" style="margin:-4px 0 10px;">当前团队协同：${s.staff.map(sid => { const r = cfg.STAFF_ROLES.find(x => x.id === sid); return r ? (r.specialty || r.name) : sid; }).join(' · ')}</p>` : ''}
        <div>
          ${cfg.STAFF_ROLES.map((st) => {
            const hired = s.staff.includes(st.id);
            return `
              <div class="list-item-row">
                <div class="item-main">
                  <p class="item-title">${st.name} ${st.specialty ? `<span class="marriage-badge is-unmarried">${st.specialty}</span>` : ''}（月薪 ¥${st.salary}）</p>
                  <p class="item-desc">${st.desc}</p>
                </div>
                ${hired ? `
                  <button type="button" class="btn-subtle" style="color:var(--accent-red);" data-fire="${st.id}">解雇离岗</button>
                ` : `
                  <button type="button" class="btn-subtle" data-hire="${st.id}" ${s.shopTier < st.reqShop ? 'disabled' : ''}>
                    ${s.shopTier < st.reqShop ? '需Lv.' + st.reqShop + '门面' : '聘请 ¥' + st.hireCost}
                  </button>
                `}
              </div>
            `;
          }).join('')}
          ${cfg.ALLIANCES.map((al) => {
            const signed = s.alliances.includes(al.id);
            return `
              <div class="list-item-row">
                <div class="item-main">
                  <p class="item-title">${al.name}（异业联盟）</p>
                  <p class="item-desc">${al.desc}</p>
                </div>
                <button type="button" class="btn-subtle" data-ally="${al.id}" ${signed || s.level < al.reqLevel ? 'disabled' : ''}>
                  ${signed ? '已签约' : (s.level < al.reqLevel ? '需Lv.' + al.reqLevel + '红娘' : '签约 ¥' + al.cost)}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;

      const pauseM = document.getElementById('btnTogglePauseManage');
      if (pauseM) {
        pauseM.addEventListener('click', () => {
          const res = window.GameEngine.togglePausedOrders();
          this.toast(res.msg, res.pausedOrders ? 'gold' : 'jade');
          this.renderAll();
        });
      }

      pane.querySelectorAll('[data-fire]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = window.GameEngine.fireStaff(b.dataset.fire);
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          this.renderAll();
        });
      });

      pane.querySelectorAll('[data-buy-prop]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = window.GameEngine.buyShopProp(b.dataset.buyProp);
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          if (res.ok && window.AudioSys && window.AudioSys.play) window.AudioSys.play('coin');
          this.renderAll();
        });
      });

      window.NeighborContracts?.bind(this,pane);
      this.bindDailyFocusStrip(pane);
      pane.querySelectorAll('[data-msub]').forEach((b) => {
        b.addEventListener('click', () => {
          this.manageSubTab = b.dataset.msub;
          this.renderManage();
        });
      });
      pane.querySelectorAll('[data-buy-decor]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = window.GameEngine.buyDecorUpgrade(b.dataset.buyDecor);
          this.showToast(res.msg, res.ok ? 'gold' : 'warn');
          if (res.ok && window.SoundFX && window.SoundFX.coin) window.SoundFX.coin();
          this.renderManage();
        });
      });

      pane.querySelectorAll('[data-host-act]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = window.GameEngine.hostActivity(b.dataset.hostAct);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          window.AudioSys.play('match');
          this.toast(res.msg, 'gold');
          this.renderAll();
        });
      });

      const upBtn = document.getElementById('btnUpgradeShop');
      if (upBtn) {
        upBtn.addEventListener('click', () => {
          const res = window.GameEngine.upgradeShop();
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          window.AudioSys.play('match');
          this.switchWorldView('scene', 'shop');
          this.toast(`恭喜乔迁「${res.tier.name}」！快看看焕然一新的像素门面！`, 'gold');
          this.renderAll();
        });
      }

      document.getElementById('regFeeSelect').addEventListener('change', (e) => {
        const res = window.GameEngine.setRegFee(e.target.value);
        if (!res.ok) this.toast(res.msg, 'warn');
        else this.toast(`建档登记费已调整为 ¥${res.fee}`, 'jade');
        this.renderManage();
      });

      pane.querySelectorAll('[data-train]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = window.GameEngine.trainSkill(b.dataset.train);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
          } else {
            window.AudioSys.play('tea');
            this.toast(res.msg, 'jade');
            this.renderAll();
          }
        });
      });

      pane.querySelectorAll('[data-hire]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = window.GameEngine.hireStaff(b.dataset.hire);
          if (!res.ok) this.toast(res.msg, 'warn');
          else {
            window.AudioSys.play('bell');
            this.toast(`已聘请「${res.role.name}」！`, 'jade');
            this.world.rebuildEntities();
            this.renderAll();
          }
        });
      });

      pane.querySelectorAll('[data-ally]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = window.GameEngine.signAlliance(b.dataset.ally);
          if (!res.ok) this.toast(res.msg, 'warn');
          else {
            window.AudioSys.play('match');
            this.toast(`已与「${res.alliance.name}」达成合作！`, 'gold');
            this.renderAll();
          }
        });
      });
    },

    // ====================== 模态框：约会小剧场 / 婚书 / 婚后风波 / 离婚归来 / 手账 ======================
    captureScrollState() {
      const deskBody = document.getElementById('deskBody');
      const docEl = document.documentElement;
      const winY = (typeof window.scrollY === 'number' && !Number.isNaN(window.scrollY))
        ? window.scrollY
        : ((docEl && typeof docEl.scrollTop === 'number') ? docEl.scrollTop : 0);
      return {
        winY,
        deskTop: (deskBody && typeof deskBody.scrollTop === 'number') ? deskBody.scrollTop : 0
      };
    },

    restoreScrollState(snap) {
      if (!snap) return;
      const apply = () => {
        const deskBody = document.getElementById('deskBody');
        if (deskBody && typeof snap.deskTop === 'number') {
          deskBody.scrollTop = snap.deskTop;
        }
        if (typeof snap.winY === 'number' && typeof window.scrollTo === 'function') {
          try {
            window.scrollTo({ top: snap.winY, left: 0, behavior: 'instant' });
          } catch (e) {
            window.scrollTo(0, snap.winY);
          }
        }
      };
      apply();
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(apply);
      }
    },

    setPrivateDailyModalScope(next=null) {
      const prior=this._privateDailyModalScope;
      if(prior&&(prior.ownerId!==next?.ownerId||prior.pair!==next?.pair))
        window.PrivatePartnerDaily?.clearRelief(prior.pair);
      this._privateDailyModalScope=next;
    },

    openModal(html, themeCls = '', opts = {}) {
      cancelActiveConfirmation?.();
      const overlay = document.getElementById('modalOverlay');
      const sheet = document.getElementById('modalSheet');
      const wasHidden = overlay.classList.contains('is-hidden');
      const priorKey = wasHidden ? '' : this._modalViewKey;
      const scrollRegion=()=>sheet.querySelector('[data-r4-scroll-region]')||sheet;
      const priorTop = scrollRegion().scrollTop;
      const foldKeys = () => {
        const entries = new Map();
        for (const details of sheet.querySelectorAll('details[id]')) {
          if (entries.has(details.id)) entries.set(details.id, null);
          else entries.set(details.id, details);
        }
        return entries;
      };
      const openFolds = priorKey && priorTop > 0
        ? [...foldKeys()].filter(([,details])=>details?.open).map(([id])=>id) : [];
      this.setPrivateDailyModalScope(opts.privateDailyScope);
      if (wasHidden) {
        this._modalScrollSnap = this.captureScrollState();
      }
      this.modalLocked = Boolean(opts.locked);
      sheet.className = 'modal-sheet ' + themeCls;
      sheet.innerHTML = html;
      if (!this.modalLocked && !opts.hideClose) {
        const isCloseLike = (btn, allowBack = false) => {
          const txt = (btn.textContent || '').trim();
          const aria = btn.getAttribute('aria-label') || '';
          if (txt === '关闭' || txt === '合上' || txt === '×' || txt === '✕' || btn.hasAttribute('data-modal-close') || aria.includes('关闭') || aria.includes('合上')) return true;
          return allowBack && (txt === '返回' || /^返回/.test(txt) || aria.includes('返回'));
        };
        const hasClose = [...sheet.querySelectorAll('button')].some(btn => isCloseLike(btn, false)) ||
          [...sheet.querySelectorAll('header button, .m390-club-head button, .modal-head button, .county-head button')].some(btn => isCloseLike(btn, true));
        if (!hasClose) {
          const bar = document.createElement('div');
          bar.className = 'm321810-modal-close-bar';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn-subtle m321810-modal-close';
          btn.setAttribute('data-m321810-close', '');
          btn.setAttribute('aria-label', '关闭');
          btn.textContent = '关闭';
          btn.addEventListener('click', () => this.closeModal());
          bar.append(btn);
          sheet.prepend(bar);
        }
      }
      overlay.classList.remove('is-hidden');
      const root = sheet.firstElementChild;
      const heading = sheet.querySelector('h1,h2')?.textContent.trim();
      const identity = opts.viewKey || [root?.id,heading].filter(Boolean).join('|');
      const actorId = window.GameEngine?.state?.n2?.actorId || '';
      const viewKey = identity ? JSON.stringify([actorId,themeCls,identity]) : '';
      const generation = this._modalViewGeneration = (this._modalViewGeneration || 0) + 1;
      this._modalViewKey = viewKey;
      if (viewKey && priorKey === viewKey && !opts.resetScroll) {
        if (openFolds.length) {
          const nextFolds = foldKeys();
          for (const id of openFolds) {
            const details = nextFolds.get(id);
            if (details) details.open = true;
          }
        }
        scrollRegion().scrollTop = priorTop;
        // A few legacy same-view renderers set scrollTop to zero after binding.
        // Preserve explicit positive anchors and never restore over a different view.
        if (priorTop > 0) queueMicrotask(() => {
          if (this._modalViewGeneration === generation && !overlay.classList.contains('is-hidden') && scrollRegion().scrollTop === 0) {
            scrollRegion().scrollTop = priorTop;
          }
        });
      } else {
        scrollRegion().scrollTop = 0;
      }
      if (!wasHidden && this._modalScrollSnap) {
        this.restoreScrollState(this._modalScrollSnap);
      }
    },

    closeModal() {
      cancelActiveConfirmation?.();
      this.setPrivateDailyModalScope();
      const snap = this._modalScrollSnap;
      this.modalLocked = false;
      document.getElementById('modalOverlay').classList.add('is-hidden');
      this._modalScrollSnap = null;
      this._modalViewKey = '';
      if (snap) this.restoreScrollState(snap);
      if(this.pendingDateReport) requestAnimationFrame(()=>{
        const overlay=document.getElementById('modalOverlay');
        if(!overlay.classList.contains('is-hidden')||!this.pendingDateReport)return;
        const report=this.pendingDateReport;
        this.pendingDateReport=null;
        report();
      });
      this.scheduleRelationshipResult();
    },

    openStandardModal({ title = '', closeLabel = '关闭', body = '', footer = '', onClose = null, themeCls = '', locked = false, viewKey = '' } = {}) {
      const safeTitle = this.escapeAttr(title);
      const safeClose = this.escapeAttr(closeLabel);
      const headerBtn = locked ? '' : `<button type="button" class="btn-subtle" data-standard-modal-close data-modal-close aria-label="${safeClose}">${safeClose}</button>`;
      this.openModal(`<section class="r4-standard-modal" role="dialog" aria-modal="true" aria-labelledby="r4StandardTitle"><header class="r4-standard-head"><h2 id="r4StandardTitle" class="section-heading">${safeTitle}</h2>${headerBtn}</header><div class="r4-standard-modal-body" data-r4-scroll-region>${body}</div>${footer?'<footer class="r4-standard-footer">'+footer+'</footer>':''}</section>`, (themeCls+' r4-standard-sheet').trim(), { locked, hideClose: true, viewKey });
      const btn = document.querySelector('#modalSheet [data-standard-modal-close]');
      if (btn) btn.addEventListener('click', () => { if (typeof onClose === 'function') onClose(); else this.closeModal(); });
      return document.getElementById('modalSheet');
    },

    confirmDialog({ title = '确认操作', message = '', confirmLabel = '确认', cancelLabel = '取消', tone = '', host = null, groups = [], dismissOnly = false } = {}) {
      return new Promise(resolve => {
        if (typeof document?.createElement !== 'function') {
          resolve(false);
          return;
        }
        cancelActiveConfirmation?.();
        if (host && !host.isConnected) { resolve(false); return; }
        const e=window.GameEngine,scope={state:e?.state,slot:e?.saveSlot,day:e?.state?.day,period:e?.state?.period,actor:window.N2?.selectedId?.(),generation:this._modalViewGeneration};
        const fresh=()=>scope.state===e?.state&&scope.slot===e?.saveSlot&&scope.day===e?.state?.day&&scope.period===e?.state?.period&&scope.actor===window.N2?.selectedId?.()&&scope.generation===this._modalViewGeneration&&(!host||host.isConnected);
        const d = document.createElement('dialog');
        d.id = 'r4ConfirmDialog';
        d.className = 'r4-confirm-dialog'+(tone==='warn'?' r4-confirm-warning':'');
        d.setAttribute('aria-labelledby', 'r4ConfirmTitle');
        d.setAttribute('aria-describedby', 'r4ConfirmMessage');
        if (typeof d.showModal !== 'function') {
          resolve(false);
          return;
        }
        const escape = value => this.escapeAttr(String(value??''));
        const safeTitle = escape(title),safeMsg = escape(message).replace(/\n/g, '<br>');
        const safeCancel = escape(cancelLabel),safeOk = escape(confirmLabel);
        const sections = (Array.isArray(groups)?groups:[]).map((group,i)=>{
          const rows=Array.isArray(group?.rows)?group.rows:[];
          // Risk totals remain visible even while the details are collapsed.
          const zeros=rows.filter(r=>r?.after===0).length;
          return `<details class="r4-confirm-group" ${i===0?'open':''}><summary><strong>${escape(group?.title)}</strong><span class="r4-confirm-group-meta">${rows.length} 项${zeros?' · '+zeros+' 项将归零':''}</span></summary><div class="r4-confirm-rows">${rows.map(r=>`<div class="r4-confirm-row"><span>${escape(r?.label)}</span><span class="r4-confirm-values"><span>${escape(r?.before)}</span><span aria-hidden="true">→</span><strong class="${r?.after===0?'r4-confirm-critical':''}">${escape(r?.after)}</strong></span></div>`).join('')}</div></details>`;
        }).join('');
        d.innerHTML = `<header class="r4-confirm-head"><span class="r4-confirm-mark" aria-hidden="true">${tone==='warn'?'!':'◇'}</span><div><div class="r4-confirm-kicker">${tone==='warn'?'风险提示':'操作确认'}</div><h3 id="r4ConfirmTitle">${safeTitle}</h3></div></header>`+
          `<div class="r4-confirm-body"><p id="r4ConfirmMessage">${safeMsg}</p>${sections}</div>`+
          `<footer class="r4-confirm-actions${dismissOnly?' r4-confirm-single':''}"><button type="button" class="btn-subtle" data-r4-cancel autofocus>${safeCancel}</button>${dismissOnly?'':`<button type="button" class="btn-primary" data-r4-ok>${safeOk}</button>`}</footer>`;
        (host || document.body).append(d);
        let settled = false;
        const observer = new MutationObserver(() => {
          if (!d.isConnected||!fresh()) done(false);
        });
        const done = ok => {
          if (settled) return;
          settled = true;
          observer.disconnect();
          cancelActiveConfirmation = null;
          try { d.close(); } catch {}
          d.remove();
          resolve(ok);
        };
        cancelActiveConfirmation = () => done(false);
        d.querySelector('[data-r4-cancel]').onclick = () => done(false);
        const okButton=d.querySelector('[data-r4-ok]');
        if(okButton)okButton.onclick = () => done(d.isConnected && d.open && fresh());
        d.addEventListener('cancel', ev => { ev.preventDefault(); done(false); });
        d.addEventListener('close', () => done(false));
        observer.observe(document.body, {childList:true, subtree:true});
        try { d.showModal(); } catch { done(false); }
      });
    },

    wardrobeFields(ch) {
      const portrait=window.PortraitEngine;
      const currentStyling = portrait.normalizeStyling(ch);
      const stylingOptions = portrait.getStylingChoices(ch);
      const renderWardrobeInput = (key, label) => `
        <label class="portrait-clothes-field">
          <span>${label}</span>
          <select data-portrait-style="${key}">
            ${stylingOptions[key].map(([id, name]) => `<option value="${id}"${currentStyling[key] === id ? ' selected' : ''}>${name}</option>`).join('')}
          </select>
        </label>`;
      return `<div class="portrait-clothes-grid">
              ${renderWardrobeInput('style', '气质')}
              ${renderWardrobeInput('outfit', '色调')}
              ${renderWardrobeInput('accessory', '配饰')}
              ${renderWardrobeInput('garment', '面料')}
              ${renderWardrobeInput('hair', '妆发与发色')}
              ${renderWardrobeInput('color', '配色')}
            </div>
            <div class="portrait-clothes-actions">
              <button id="btnSavePortraitStyle" type="button" class="btn-primary btn-xs">保存装扮</button>
              <button id="btnResetPortraitStyle" type="button" class="btn-subtle btn-xs">还原默认</button>
              <span id="portraitClosetStatus" role="status"></span>
            </div>`;
    },

    bindWardrobe(ch,modalTargetOpts,isMarried,opts={}) {
      const portrait=window.PortraitEngine;
      const closet = document.getElementById('portraitCloset');
      if (closet) {
        const selects = [...closet.querySelectorAll('[data-portrait-style]')];
        const status = closet.querySelector('#portraitClosetStatus');
        const preview = closet.closest('#modalSheet')?.querySelector('.profile-modal-portrait')
          || document.querySelector('#modalSheet .profile-modal-portrait');
        const fee = Math.max(0, Number(opts.fee) || 0);
        const saveBtn = closet.querySelector('#btnSavePortraitStyle');
        const resetBtn = closet.querySelector('#btnResetPortraitStyle');
        if (saveBtn && fee > 0) saveBtn.textContent = `付费保存装扮 · ¥${fee}`;
        const read = () => Object.fromEntries(selects.map(el => [el.dataset.portraitStyle, el.value]));
        const repaint = styling => {
          if (!preview) return;
          portrait.clearCacheForCharacter(ch.id);
          preview.innerHTML = portrait.renderPortraitSVG(ch, { mood: 'calm', ignoreDivorce: isMarried, styling });
        };
        const apply = (styling, isReset = false, source) => {
          if(!closet.isConnected)return;
          if (fee > 0 && !isReset) {
            if (!window.N2?.pay?.(fee,ch.id,source?{source}:undefined)) {
              status.textContent = `余额不足 ¥${fee}，未保存。`;
              return;
            }
          }
          const result = window.GameEngine.setPortraitStyling(ch.id, styling, modalTargetOpts);
          if (!result.ok) { status.textContent = result.msg; return; }
          ch.portraitStyling = { ...result.styling };
          for (const el of selects) el.value = result.styling[el.dataset.portraitStyle];
          repaint(result.styling);
          const encounter = this.activeEncounter;
          if (encounter?.char?.id === ch.id) {
            encounter.char.portraitStyling = { ...result.styling };
            const encEl = document.getElementById('encounterPortrait');
            if (encEl) encEl.innerHTML = portrait.renderPortraitSVG(encounter.char);
          }
          this.world?.rebuildEntities();
          this.renderAll();
          status.textContent = fee > 0 && !isReset ? `已支付 ¥${fee} 并保存装扮` : '已保存';
          opts.onSaved?.(result.styling);
          return {ok:true};
        };
        for (const el of selects) el.addEventListener('change', () => {
          repaint(read());
          status.textContent = fee > 0 ? `预览中（保存需 ¥${fee}）` : '预览中，尚未保存';
        });
        saveBtn?.addEventListener('click',event=>{
          const styling=read();
          if(fee&&opts.confirmPurchase)opts.confirmPurchase(event.currentTarget,source=>apply(styling,false,source));
          else apply(styling,false);
        });
        resetBtn?.addEventListener('click', () => apply({}, true));
      }
    },

    renderProfilePersonalDetails(ch,{open=false}={}) {
      const life=ch.lifeAttrs||{},hObj=(window.GAME_CONFIG.HIDDEN_TRAITS||[]).find(h=>h.id===ch.hiddenTrait);
      const activityGroups=window.ProfileActivityStats?.forPerson(window.GameEngine,ch.id)||[];
      const activityStats=`<details id="profileActivityStats" class="profile-info-fold profile-fold">
            <summary id="profileActivityTitle">次数统计</summary>
            <p class="item-desc">按人物及可归属的关系统计。私密往来可能在游戏事件中被伴侣发现；打开本页不会触发发现。</p>
            ${activityGroups.length?`<div class="profile-activity-groups">${activityGroups.map(group=>`
              <section class="profile-activity-group" data-profile-activity-group="${this.escapeAttr(group.id)}">
                <h4>${this.escapeAttr(group.label)}</h4>
                <dl>${group.items.map(item=>`<div data-profile-activity-stat="${this.escapeAttr(item.id)}">
                  <dt>${this.escapeAttr(item.label)}${item.qualifier&&item.qualifier!=='至少'?` <small>（${this.escapeAttr(item.qualifier)}）</small>`:''}</dt>
                  <dd>${item.qualifier==='至少'?'至少 ':''}${Number(item.count).toLocaleString('zh-CN')}${this.escapeAttr(item.unit||' 次')}</dd>
                </div>`).join('')}</dl>
              </section>`).join('')}</div>`:'<p class="item-desc">暂无可统计的个人记录。</p>'}
          </details>`;
      return `${activityStats}<details id="profilePersonalDetails" class="profile-info-fold profile-fold" ${open?'open':''}>
          <summary>个人情况</summary>
          <div class="profile-attr-grid">
            <div class="profile-attr-card"><strong>住房情况</strong>${this.escapeAttr(life.housing || '未登记')}</div>
            <div class="profile-attr-card"><strong>出行代步</strong>${this.escapeAttr(life.car || '未登记')}</div>
            <div class="profile-attr-card"><strong>家庭氛围</strong>${this.escapeAttr(life.family || '未登记')}</div>
            <div class="profile-attr-card"><strong>生活习惯</strong>${this.escapeAttr(life.habit || '未登记')}</div>
            <div class="profile-attr-card"><strong>存款底气</strong>${this.escapeAttr(life.savings || '未登记')}</div>
            <div class="profile-attr-card"><strong>隐藏心事</strong>${this.escapeAttr(ch.unlockedHidden && hObj ? hObj.name + '（' + (hObj.desc || '已摸清') + '）' : '尚未解锁（请喝茶深聊）')}</div>
          </div>

          <div class="score-bars-grid" style="margin-bottom:14px;">
            ${this.renderBarRow('相亲意愿', ch.willingness || 0, 100, 'jade')}
            ${this.renderBarRow('当前耐心', ch.patience || 0, 100, 'gold')}
            ${this.renderBarRow('对红娘信任', ch.trust || 0, 100, 'jade')}
          </div>

          ${window.M393PerformanceStats?.personalMarkup(window.GameEngine,ch.id)||''}
          ${ch.source ? `<p class="item-desc" style="margin-bottom:12px;">来源备注：${this.escapeAttr(ch.source)}</p>` : ''}
        </details>`;
    },

    currentProfileRelationships(id, viewer = {}) {
      return window.R4Index
        ? window.R4Index.getProfileRelationships(window.GameEngine, id, viewer)
        : this.legacyProfileRelationships(id, viewer);
    },

    legacyProfileRelationships(id,{viewerId=null,isMatchmaker=false}={}) {
      const eng=window.GameEngine,s=eng.state,found=[],seen=new Set();
      const canSeeHidden=(ownerId,thirdId)=>isMatchmaker||viewerId===ownerId||viewerId===thirdId;
      const add=(records,kind,extra)=>{
        for(const rec of records||[]){
          if(!rec||!rec.id||(kind==='marriage'&&eng.isMarriageArchived(rec)))continue;
          const role=rec.male?.id===id?'female':rec.female?.id===id?'male':null;
          const person=role&&rec[role];
          if(!person?.id||person.id===id||seen.has(person.id))continue;
          seen.add(person.id);
          const label=kind==='marriage'?'现任配偶 · 夫妻':kind==='dating'?
            (person.gender==='M'?'现任男朋友':person.gender==='F'?'现任女朋友':'现任伴侣')+' · 交往中':'朋友';
          found.push({person,label,kind,openOpts:{role,...extra(rec.id)}});
        }
      };
      add(s.marriages,'marriage',marriageId=>({isMarried:true,marriageId}));
      add(s.dating,'dating',datingId=>({isDating:true,datingId}));
      add(s.friends,'friend',friendId=>({isFriend:true,friendId}));
      for(const row of window.AnonymousVenues.listedFriends(eng)){
        if(!row.ids.includes(id))continue;
        const peer=row.people.find(p=>p.id!==id);
        if(!peer||seen.has(peer.id))continue;
        const t=this.resolveLinkedProfile(peer.id,peer.id);
        found.push({person:t?.person||peer,label:'朋友',kind:'friend',openOpts:t?.openOpts||{}});
        seen.add(peer.id);
      }
      if(window.HouseholdRelations?.adults?.(eng)){
        const isAdult=p=>p&&Number(p.age)>=18;
        for(const m of (s.marriages||[])){
          if(!m||eng.isMarriageArchived(m)||!Array.isArray(m.outsideRelations))continue;
          for(const row of m.outsideRelations){
            if(!row?.person?.id||row.promoted)continue;
            const owner=m[row.lead==='female'?'female':'male'];
            if(!owner?.id||!isAdult(owner)||!isAdult(row.person))continue;
            const isHidden=row.state==='hidden'&&row.exposed!==true;
            if(isHidden&&!canSeeHidden(owner.id,row.person.id))continue;
            const tpTag=isHidden?'秘密第三者':'公开第三者';
            if(row.person.id===id){
              const existing=found.find(x=>x.person?.id===owner.id);
              if(existing){if(!existing.label.includes('第三者'))existing.label+=` · ${tpTag}`;}
              else if(!seen.has(owner.id)){
                seen.add(owner.id);
                const famText=[m.male?.name,m.female?.name].filter(Boolean).join('／');
                found.push({person:owner,label:`${tpTag}${famText?'（'+famText+'家）':''}`,kind:'third_party',openOpts:{}});
              }
            }else if(owner.id===id){
              const existing=found.find(x=>x.person?.id===row.person.id);
              if(existing){if(!existing.label.includes('第三者'))existing.label+=` · 关联${tpTag}`;}
              else if(!seen.has(row.person.id)){
                seen.add(row.person.id);
                found.push({person:row.person,label:`关联${tpTag}`,kind:'third_party',openOpts:{}});
              }
            }
          }
        }
      }
      return found;
    },

    resolveLinkedProfile(id,privateViewer=null) {
      const eng=window.GameEngine;
      const t=eng.findCharacterTarget(id);
      if(!t?.char||t.char.id!==id){
        const c=window.HouseholdRelations.deskCases(eng).find(row=>row.row.person.id===id&&
          (row.row.state!=='hidden'||[row.owner.id,row.row.person.id].includes(privateViewer)));
        return c?{person:c.row.person,openOpts:{outsideStyle:{desk:true,rowId:c.id}}}:null;
      }
      const openOpts=t.isMarried?{isMarried:true,marriageId:t.marriage.id,role:t.role}:
        t.isDating?{isDating:true,datingId:t.dating.id,role:t.role}:
        t.isFriend?{isFriend:true,friendId:t.friend.id,role:t.role}:{};
      return {person:t.char,openOpts};
    },

    openCharacterProfileModal(charOrId, opts = {}) {
      const s = window.GameEngine.state;
      const cfg = window.GAME_CONFIG;
      let ch = typeof charOrId === 'string'
        ? (s.members.find(m => m.id === charOrId) || (s.walkIns || []).find(w => w.id === charOrId))
        : charOrId;
      if (!ch||window.MonasticLife?.isUnavailable(window.GameEngine,ch.id)) {
        this.toast('未找到该人物资料', 'warn');
        return;
      }
      const currentRelationships=this.currentProfileRelationships(ch.id,{viewerId:window.N2?.actor?.()?.id||null,isMatchmaker:!window.N2?.selectedId?.()});

      const childInfo=window.FamilyGrowth.profileChildren(window.GameEngine,ch);
      const secretChildren=window.SecretFamily.forPerson(window.GameEngine,ch.id);
      const parentLinks=window.MonasticKin.maskParents(window.GameEngine,window.FamilyLife.parents(window.GameEngine,ch.id,opts.privateFamilyViewer));
      const wards=window.ChildCustody.forCaregiver(window.GameEngine,ch.id);
      const wardKeys=new Set(wards.map(row=>row.key));
      const parentageRecords=window.FamilyLife.forParent(window.GameEngine,ch.id);
      const listedChildren=parentageRecords.filter(row=>!wardKeys.has(row.key));
      const pregnancy=window.FamilyLife.pregnancyInfo(window.GameEngine,ch,{includeAnonymous:window.HouseholdRelations.adults(window.GameEngine)});
      const isRegisteredMember = s.members.some(m => m.id === ch.id);
      const isMarried = Boolean(opts.isMarried);
      const isDating = Boolean(opts.isDating);
      const isFriend = Boolean(opts.isFriend);
      let marriedRec = null;
      let marriedRole = opts.role || null;
      let datingRec = isDating && opts.datingId ? (s.dating || []).find(x => x.id === opts.datingId) : null;
      let friendRec = isFriend && opts.friendId ? (s.friends || []).find(x => x.id === opts.friendId) : null;
      if (isMarried) {
        marriedRec = (opts.marriageId ? (s.marriages || []).find(x => x.id === opts.marriageId) : null)
          || (s.marriages || []).find(x => (x.male && x.male.id === ch.id) || (x.female && x.female.id === ch.id))
          || null;
        if (marriedRec && !marriedRole) {
          marriedRole = (marriedRec.male && marriedRec.male.id === ch.id) ? 'male' : 'female';
        }
      }
      const spousePregnancy=window.SpousePregnancy.status(window.GameEngine,marriedRec,ch.id);
      const husbandKnowledge=window.FamilyLife.husbandKnowledge(window.GameEngine,marriedRec,ch.id);
      const parentageHusband=[marriedRec?.male,marriedRec?.female].find(p=>p?.gender==='M');
      const parentageAsWife=Boolean(ch.gender==='F'&&parentageHusband?.id);
      const wifeDisclosures=parentageAsWife?window.FamilyLife.husbandKnowledge(window.GameEngine,marriedRec,parentageHusband.id):[];
      const parentageRisk=window.FamilyLife.parentageRisk(window.GameEngine,marriedRec);
      const formatParentageRisk=chance=>`${Math.round(chance*1000)/10}%`;

      const householdPregnancy=ch.gender==='F'&&!pregnancy&&!spousePregnancy?.active?
        (window.HouseholdRelations.pregnanciesForPerson?.(window.GameEngine,ch.id)||[]).find(info=>info.motherId===ch.id):null;
      const privateHistory=window.PrivateHistory;
      const showPrivateHistory=window.CountyChronicle.data(s).adults&&privateHistory.adult(ch);
      const pressureTool=window.TodayPressure;
      const disclosureTool=window.RelationshipDisclosure;
      const disclosureOptions=showPrivateHistory?disclosureTool.list(window.GameEngine,ch.id):{options:[],received:[]};

      const pressureEligible=pressureTool.available(window.GameEngine,ch)&&!(marriedRec&&window.GameEngine.isMarriageArchived(marriedRec));
      const pressureActive=pressureEligible&&pressureTool.active(window.GameEngine,ch);

      const dailyPartner=showPrivateHistory?window.PrivatePartnerDaily.view(window.GameEngine,ch.id):null;
      const spouseIntimacy=marriedRec?window.SpouseIntimacy?.view(window.GameEngine,marriedRec.id,ch.id):null;
      const renderIntimacy=()=>{
        if(!spouseIntimacy)return '';
        const v=spouseIntimacy, e=x=>this.escapeAttr(String(x??''));
        const own=v.decisions.find(d=>d.person.id===ch.id);
        const states={auto:'按好感度与契合度判断',yes:'明确同意',no:'明确不同意'};
        const labels={safe:'不会触发怀孕',risk:'另获双方生育确认且符合条件时，有 '+v.riskPercent+'% 概率开始孕期',special:'增进好感更多，不触发怀孕'};
        const modes=Object.entries(window.SpouseIntimacy.modes);
        return `<details id="profileSpouseIntimacy" class="profile-info-fold spouse-intimacy profile-fold" ${opts.keepSpouseIntimacy?'open':''}>
          <summary>夫妻恩爱 · ${v.pairCount} 次</summary>
          <p class="item-desc">本段婚姻好感度 ${v.affection}/100 · 满意度 ${v.satisfaction}/100 · 契合度 ${v.compatibility}/100</p>
          <p class="item-desc">双方愿意且满意度连续 3 天高于 80，自动记一次安全恩爱。手动不限次数。契合度低于 80 时，每次满意度下降。</p>
          <ul class="spouse-intimacy-choices">${v.decisions.map(d=>`<li><strong>${e(d.person.name)}</strong>：${e(states[d.preference])} · ${d.ready?'本次愿意':'本次不愿意'}</li>`).join('')}</ul>
          <label for="profileSpouseIntimacyPreference">以 ${e(ch.name)} 的身份设置本人意愿</label>
          <select id="profileSpouseIntimacyPreference">${Object.entries(states).map(([value,label])=>`<option value="${value}" ${own.preference===value?'selected':''}>${label}</option>`).join('')}</select>
          ${own.blocked?'<p class="item-desc">本人私密档案已有明确拒绝，不能从这里覆盖。</p>':''}
          <p class="item-desc">要修改对方的意愿，可点对方头像，进入对方自己的资料。</p>
          <div class="spouse-intimacy-actions"><button type="button" class="btn-danger-subtle" id="profileSpouseIntimacyConflict">
            <strong>以「夫妻义务」为由施压</strong><small>即使关系良好也会引发争吵。满意度 −12、好感度 −8，有 30% 离婚风险；不改变意愿，也不计恩爱次数。</small>
          </button></div>
          <p class="item-desc" id="profileSpouseIntimacyFeedback" role="status">${e(opts.spouseIntimacyFeedback||v.reason||(v.canAct?'双方目前都愿意，可选择一项。':'有一方目前不愿意，不会进行恩爱。'))}</p>
          ${v.canAct?`<fieldset class="spouse-intimacy-risk"><legend>只用于冒险恩爱的生育确认（选填）</legend>
            ${v.decisions.map(d=>`<label><input type="checkbox" data-intimacy-pregnancy="${e(d.person.id)}"> ${e(d.person.name)}同意生育风险</label>`).join('')}</fieldset>`:''}
          ${v.canAct?window.M386ExperienceDetails?.activityMarkup(window.GameEngine,v.decisions.map(d=>d.person))||'':''}
          <div data-m398-spouse-consent hidden>
            ${v.decisions.map(d=>`<label class="county-opt"><input type="checkbox"> ${e(d.person.name)} 同意本次选择</label>`).join('')}
          </div>
          <div class="spouse-intimacy-actions">${modes.map(([key,m])=>`<button type="button" class="btn-subtle" data-spouse-intimacy="${key}" ${v.canAct?'':'disabled'}><strong>${m.label}</strong><small>${labels[key]}</small></button>`).join('')}
</div>
        </details>`;
      };

      const canAskAnonymous=showPrivateHistory&&window.FamilyLife.canStartPregnancy(ch);
      const paidAnonymousEnabled=canAskAnonymous&&window.AnonymousLedger.paidConsentEnabled(window.GameEngine);
      const ownAnonymousAlready=window.AnonymousLedger.preference(ch)===true;
      const askAnonymousHtml=canAskAnonymous?`<section class="county-plan" aria-label="询问匿名怀孕意愿">
        <strong>匿名怀孕意愿：<span id="profileAnonymousReply">${window.AnonymousLedger.replyText(window.AnonymousLedger.preference(ch))}</span></strong>
        <div class="${paidAnonymousEnabled?'anonymous-inquiry-actions':'county-choices'}">
          <button type="button" class="btn-subtle" id="profileAskAnonymousPregnancy">询问怀孕意愿</button>
          ${paidAnonymousEnabled?`<button type="button" class="btn-subtle" id="profileConfirmAnonymousPregnancy" ${ownAnonymousAlready?'disabled':''}>本人同意 · ¥${window.AnonymousLedger.rateFee(ch.id,window.AnonymousLedger.askFee).toLocaleString('zh-CN')}</button>`:''}
        </div>
        <p class="item-desc" id="profileAskAnonymousReply" role="status">${paidAnonymousEnabled?'你正在以当前人物身份操作，可直接记录本人的决定，无需先询问。只记录意愿，不会开始孕期。':'询问免费且不限次。付费同意按钮目前关闭，可在沙盒开启。'}</p>
      </section>`:'';
      const privateAgreements = window.CountyChronicle.data(s).adults
        ? Object.entries((marriedRec||datingRec)?.countyRelationship?.agreements||{}) : [];
      const marriedPartner = marriedRec ? (marriedRole === 'male' ? marriedRec.female : marriedRec.male) : null;
      const marriedPartnerRole = marriedRole === 'male' ? 'female' : 'male';
      const selfPendingSecrets = (isMarried && marriedRec && window.GameEngine.getPendingMarriageSecrets)
        ? window.GameEngine.getPendingMarriageSecrets(marriedRec, ch.id)
        : [];
      const partnerPendingSecrets = (isMarried && marriedRec && marriedPartner && window.GameEngine.getPendingMarriageSecrets)
        ? window.GameEngine.getPendingMarriageSecrets(marriedRec, marriedPartner.id)
        : [];
      const allResolvedSecrets = (isMarried && marriedRec && Array.isArray(marriedRec.resolvedSecrets))
        ? marriedRec.resolvedSecrets.filter(x => x.memberId === ch.id)
        : [];
      const appObj = cfg.APPEARANCE_TIERS[ch.appTier] || { labelF: '清秀', labelM: '端正' };
      const wObj = cfg.WEALTH_TIERS[ch.wealthTier] || { name: '小康' };
      const tObj = cfg.MAIN_TRAITS[ch.mainTrait] || cfg.MAIN_TRAITS.honest;
      const hObj = (cfg.HIDDEN_TRAITS || []).find(h => h.id === ch.hiddenTrait);
      const mLabel = window.GameEngine.formatMarriageCount(ch, isMarried);
      const inv = s.inventory || {};
      const ownedProps = (cfg.SHOP_PROPS || []).filter(p => (inv[p.id] || 0) > 0);
      const tags = [];
      if (ch.preferFirstMarriage) tags.push('只找头婚');
      if (ch.preferNoEx) tags.push('介意有前任');
      if(window.GameEngine.favorsInternationalMarriage(ch))tags.push('🌍 最爱跨国婚姻');
      else if (ch.preferIntl) tags.push('🌍 偏好跨国恋');
      if(window.GameEngine.lovesForeigners?.(ch))tags.push('💘 爱上外国人');
      if (ch.isOverseasEdu) tags.push(`🎓 海归留学（${ch.overseasEduRegion || '海外'}）`);
      if (ch.orientation === 'same_sex'||ch.orientation==='bisexual') tags.push(window.RelationshipOrientation.labels[ch.orientation]+'取向');
      if(window.HouseholdRelations.adults(window.GameEngine)&&window.HouseholdRelations.secretHistory(ch).some(x=>x.source==='neighbor'&&x.kind==='unfaithful'))tags.push('背叛者');
      if(pregnancy||spousePregnancy?.active||householdPregnancy)tags.push('怀孕中');
      if (ch.isForeign) {
        tags.push(`🌍 ${ch.nationality || '国际友人'} · ${ch.ethnicityTag || '外籍'}`);
      }
      if (ch.faith && (ch.isForeign || ch.faith !== '无宗教信仰')) {
        tags.push(`🕊️ ${ch.faith}`);
      }
      if (window.GameEngine.isCelebrityJob && window.GameEngine.isCelebrityJob(ch.job)) {
        const cTags = Array.isArray(ch.celebTags) && ch.celebTags.length ? ch.celebTags : ((cfg.CELEBRITY_TAGS) || ['🌟 流量光环', '📸 狗仔关注', '✨ 聚光灯体质']);
        cTags.forEach(t => tags.push(t));
      }
      if (ch.isRareOccupation) tags.push(ch.careerResetDone ? '已体面转行' : '特殊经历');
      if (ch.divorcedReturn) tags.push('离异再寻缘');
      (ch.charmTags || []).forEach(t => tags.push(t));

      const portrait = window.PortraitEngine;
      const canStyleOutside=Boolean(opts.outsideStyle&&window.HouseholdRelations.portraitTarget(window.GameEngine,opts.outsideStyle)?.id===ch.id);
      const selfPlanCase=canStyleOutside?window.HouseholdRelations.profileOutsideCases(window.GameEngine,ch.id)
        .find(c=>c.id===opts.outsideStyle.rowId&&c.row.person.id===ch.id&&c.family&&c.row.state==='open'&&!c.row.pendingNewPartner):null;
      const canEditProfile = isRegisteredMember || Boolean(marriedRec || datingRec || friendRec) || canStyleOutside;
      const personalityChoices=Object.entries(cfg.MAIN_TRAITS||{}).filter(([,trait])=>!trait.adultOnly||ch.age>=18);

      this.openModal(`
        <div class="profile-modal-head">
          <div class="profile-modal-portrait">
            ${window.PortraitEngine.renderPortraitSVG(ch, { mood: 'calm', ignoreDivorce: isMarried })}
          </div>
          <div>
            <h2 class="section-heading" tabindex="-1" style="margin:0 0 6px;">
              ${this.escapeAttr(ch.name)} · ${ch.gender === 'F' ? '女' : '男'} · ${ch.age}岁
              <span class="marriage-badge ${(ch.marriageCount || 0) === 0 && !isMarried ? 'is-unmarried' : ''}">${mLabel}</span>
            </h2>
            <p class="item-desc" id="profileActingIdentity">当前操作身份：${this.escapeAttr(ch.name)}</p>
            <p class="item-desc" style="margin:0 0 6px;">
              职业：<strong>${ch.job}</strong>${window.GameEngine.isSandbox()&&Number.isSafeInteger(ch.r4TrainingDays)?' · 进修 '+ch.r4TrainingDays+' 次':''}${ch.edu ? ' · ' + ch.edu : ''}${ch.district ? ' · 片区：' + ch.district : ''}
            </p>
            ${ch.unlockedHidden&&hObj?.name?`<p class="portrait-known-note item-desc" data-profile-known-note>已解心事：${this.escapeAttr(hObj.name)}</p>`:''}
            ${opts.lastJobReaction ? `
              <div style="margin:4px 0 8px;padding:6px 10px;border-radius:8px;font-size:12px;line-height:1.45;background:${opts.lastJobReaction.tier === 'crisis' ? 'rgba(184,37,42,0.10)' : (opts.lastJobReaction.tier === 'anxious' ? 'rgba(196,138,32,0.14)' : 'rgba(45,120,90,0.11)')};border:1px solid ${opts.lastJobReaction.tier === 'crisis' ? 'rgba(184,37,42,0.3)' : (opts.lastJobReaction.tier === 'anxious' ? 'rgba(196,138,32,0.35)' : 'rgba(45,120,90,0.28)')};color:var(--text-ink);" data-partner-job-reaction="1">
                <strong>💬 伴侣反应：</strong>${this.escapeAttr(opts.lastJobReaction.summary)}
              </div>
            ` : ''}
            ${(Array.isArray(ch.occupationHistory) && ch.occupationHistory.length > 0) ? `
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 6px;font-size:11px;color:var(--text-muted);" data-occ-history="1">
                <span>🕘 历史职业：</span>
                ${ch.occupationHistory.map(h => {
                  const jName = typeof h === 'string' ? h : (h && h.job ? h.job : '');
                  const tip = (h && typeof h === 'object') ? [h.date, h.reason].filter(Boolean).join(' · ') : '';
                  return `<span style="padding:1px 6px;border-radius:99px;background:rgba(120,90,60,0.11);color:var(--text-main);" title="${this.escapeAttr(tip)}">${jName}</span><span style="opacity:0.6;">→</span>`;
                }).join('')}
                <span style="padding:1px 6px;border-radius:99px;background:rgba(45,120,90,0.12);color:var(--accent-jade);font-weight:600;">${ch.job}（现职）</span>
              </div>
            ` : ''}
            ${(Array.isArray(ch.educationHistory) && ch.educationHistory.length > 0) ? `
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 6px;font-size:11px;color:var(--text-muted);" data-edu-history="1">
                <span>🎓 学历轨迹：</span>
                ${ch.educationHistory.map(h => {
                  const eName = typeof h === 'string' ? h : (h && h.edu ? h.edu : '');
                  const tip = (h && typeof h === 'object') ? [h.date, h.reason].filter(Boolean).join(' · ') : '';
                  return `<span style="padding:1px 6px;border-radius:99px;background:rgba(60,90,140,0.10);color:var(--text-main);" title="${this.escapeAttr(tip)}">${eName}</span><span style="opacity:0.6;">→</span>`;
                }).join('')}
                <span style="padding:1px 6px;border-radius:99px;background:rgba(45,120,90,0.12);color:var(--accent-jade);font-weight:600;">${ch.edu || '高中'}（现学历）</span>
              </div>
            ` : ''}
            <p class="item-desc" style="margin:0 0 6px;">
              外观：${ch.gender === 'F' ? appObj.labelF : appObj.labelM} · 家境：${wObj.name}${ch.knownWealthSub && ch.wealthSub ? '（' + ch.wealthSub + '）' : ''} · 性格：${ch.knownMainTrait && tObj ? tObj.name : '待摸底'}
            </p>
            ${ch.hiddenIdentity ? `<div style="margin-top:6px;"><span class="identity-badge">🔍 隐藏身份：${ch.hiddenIdentity.badge}</span></div>` : ''}
            ${(Array.isArray(ch.exes) && ch.exes.length > 0) ? `
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:4px 0 6px;font-size:11px;color:var(--text-muted);" data-ex-history="1">
                <span>💔 前配偶与前任记录：</span>
                ${ch.exes.map(ex => {
                  const lbl = ex.label || (ex.relationType === 'spouse' ? '前配偶' : '前任');
                  const dur = (ex.relationType === 'spouse' && typeof ex.yearsMarried === 'number' && ex.yearsMarried >= 1) ? `（婚${ex.yearsMarried}年）` : (ex.relationType === 'spouse' ? '（不满1年）' : '');
                  const tip = [ex.endedAt || ex.brokeUpAt, ex.reason].filter(Boolean).join(' · ');
                  return `<span class="ex-badge" style="${ex.relationType === 'spouse' ? 'background:rgba(160,36,44,0.14);border-color:rgba(160,36,44,0.34);' : ''}" title="${this.escapeAttr(tip)}">${lbl}：${this.escapeAttr(ex.name)}${dur}</span>`;
                }).join('')}
              </div>
            ` : ''}
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:6px;">
              ${canEditProfile?`<button type="button" class="btn-subtle" id="profileJumpAttributes" aria-controls="profileAttributeEditor">修改属性</button>`:''}
              ${tags.map(t => `<span style="font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(45,120,90,0.11);color:var(--accent-jade);">${t}</span>`).join('')}
              <button type="button" class="btn-subtle" id="btnProfileToggleNoEx" style="font-size:11px;padding:2px 8px;">${ch.preferNoEx ? '🚫 介意有前任：已开' : '○ 介意有前任：未开'}</button>
              ${!ch.isForeign ? `<button type="button" class="btn-subtle" id="btnProfileTogglePreferIntl" style="font-size:11px;padding:2px 8px;">${ch.preferIntl ? '🌍 偏好跨国恋：已开' : '○ 偏好跨国恋：未开'}</button>` : ''}
            </div>
          </div>
        </div>

        ${opts.fromAnonymous?askAnonymousHtml:''}
        ${(()=>{const eng=window.GameEngine,entries=eng.getUnspokenSecretEntries?.(ch)||[],set=new Set(entries.map(x=>x.text)),presets=eng.getUnspokenSecretPresets?.(ch)||[],catalog=(eng.getUnspokenSecretEffectCatalog?.()||[]).filter(ef=>!ef.gender&&!ef.presetOnly);return `<details id="profileUnspokenSecrets" class="profile-fold n2-secret-fold" ${opts.keepUnspokenSecrets?'open':''}>
          <summary>🔒 不能说的秘密 · 全局私有属性（${entries.length}）</summary>
          <p class="item-desc">红娘模式可直接增删并实时全局同步；个人模式下仅该人物自己可见（其他街坊不可见）。</p>
          ${entries.length?`<div class="n2-secret-chips">${entries.map((entry,i)=>`<span class="n2-secret-chip" title="${this.escapeAttr(entry.desc)}"><span class="n2-secret-chip-main"><strong>${this.escapeAttr(entry.text)}</strong><em class="n2-secret-eff">${this.escapeAttr(entry.label)}</em><button type="button" class="n2-secret-del" data-profile-secret-del="${i}" aria-label="移除${this.escapeAttr(entry.text)}" title="移除">×</button></span><small class="n2-secret-eff-desc">${this.escapeAttr(entry.desc)}</small></span>`).join('')}</div>`:'<p class="item-desc n2-secret-empty">该人物暂未记录不能说的秘密。</p>'}
          <div class="n2-secret-section">
            <h3>快速点选添加 / 取消</h3>
            <div class="n2-secret-presets">${presets.map((item,i)=>{const eff=eng.normalizeUnspokenSecretEntry?.(item,ch);return `<button type="button" class="n2-secret-preset${set.has(item)?' is-active':''}" data-profile-secret-preset="${i}" aria-pressed="${set.has(item)}" title="${this.escapeAttr(eff?.desc||'')}"><span>${set.has(item)?'✓ ':'+ '}${this.escapeAttr(item)}</span>${eff?.label?`<small class="n2-secret-preset-eff">${this.escapeAttr(eff.label)}</small>`:''}</button>`;}).join('')}</div>
          </div>
          <form id="profileSecretCustomForm" class="n2-secret-section">
            <label class="n2-label" for="profileSecretCustomInput">自定义私有属性（最多 30 字）
              <div class="n2-secret-input-row">
                <input type="text" id="profileSecretCustomInput" maxlength="30" placeholder="例如：迷恋韩国欧巴、偏爱已婚富豪…" autocomplete="off">
                <button type="submit" class="btn-primary">添加</button>
              </div>
            </label>
            <label class="n2-label" for="profileSecretEffectSelect">生效效果方向（持久保存）
              <select id="profileSecretEffectSelect" class="n2-secret-select">
                <option value="auto">自动按关键词识别（未命中则启用通用私密加成）</option>
                ${catalog.map(ef=>`<option value="${this.escapeAttr(ef.id)}">${this.escapeAttr(ef.label)} · ${this.escapeAttr(ef.desc)}</option>`).join('')}
              </select>
            </label>
          </form>
          ${opts.secretFeedback?`<p class="n2-feedback" role="status">${this.escapeAttr(opts.secretFeedback)}</p>`:''}
        </details>`;})()}
        ${showPrivateHistory&&(pressureEligible||disclosureOptions.partner||disclosureOptions.received.length)?`<details id="profileDisclosure" class="profile-fold" ${opts.keepDisclosure?'open':''}>
          <summary>伴侣往来 · 本人介意程度与坦白</summary>
          <label for="profileConcernSelect">以 ${this.escapeAttr(ch.name)} 的身份设置本人反应</label>
          <select id="profileConcernSelect" class="profile-career-select">${Object.entries(disclosureTool.levels).map(([key,label])=>
            `<option value="${key}" ${disclosureTool.mode(ch)===key?'selected':''}>${label}</option>`).join('')}</select>
          <button type="button" class="btn-subtle" id="profileConcernSave">保存本人反应</button>
          <p class="item-desc">自动沿用原规则；毫不介意时不扣关系数值，可自愿共同照护；精神洁癖在被动发现时会离婚或分手。</p>
          <h3>主动坦白</h3>
          <p class="item-desc">有可告知的关系记录就能坦白，不要求已怀孕或有子女。</p>
          ${disclosureOptions.options.length?`<label for="profileDisclosureCase">选择本人要坦白的记录
            <select id="profileDisclosureCase">${disclosureOptions.options.map((item,i)=>`<option value="${i}">${this.escapeAttr(item.label)}${item.subjectName?' · '+this.escapeAttr(item.subjectName):''} · 记录 ${i+1}</option>`).join('')}</select></label>
            <p class="item-desc">只向对应伴侣坦白。恳求和付费可提高原谅概率；若有相关孕期或子女，才会一并告知。</p>
            <div class="county-choices">${Object.entries(disclosureTool.methods).map(([key,m])=>`<button type="button" class="btn-subtle" data-profile-disclose="${key}">${m.label}${m.fee?' · ¥'+m.fee.toLocaleString():''}</button>`).join('')}</div>`:
            `<p class="item-desc">${disclosureOptions.partner?'暂无未告知的记录。匿名经历、友邻、私密伴侣、未公开第三者关系、卖身经历及人体盛宴经历可在这里坦白。':'需有当前配偶或交往对象才能主动坦白。'}</p>`}
          <p id="profileDisclosureFeedback" class="item-desc" role="status">${this.escapeAttr(opts.disclosureFeedback||'')}</p>
          ${disclosureOptions.received.length?`<h3>伴侣的私下告知</h3>${disclosureOptions.received.slice(-8).reverse().map(report=>`<section class="county-plan">
            <strong>${disclosureTool.labels[report.kind]}${report.subjectName?' · '+this.escapeAttr(report.subjectName):''} · 第 ${this.escapeAttr(report.day)} 天</strong>
            ${report.kind==='private'&&Number.isSafeInteger(report.privateCount139)?`<p class="item-desc">私密沟通：${report.privateCount139.toLocaleString('zh-CN')} 次</p>`:''}
            ${disclosureTool.linkedFacts(window.GameEngine,report).map(f=>f.child?
              `<p class="item-desc">关联子女：${this.escapeAttr(f.child.nickname||'子女')}${report.kind==='anonymous'?' · 生父未知':''}
              ${disclosureTool.mode(ch)==='easy'&&window.GameEngine.getChildAgeMonths(f.child)<216&&disclosureOptions.actor?
                `<button type="button" class="btn-subtle btn-xs" data-disclosure-care="${this.escapeAttr(f.child.id)}" ${f.record?.careIds?.includes(ch.id)?'disabled':''}>${f.record?.careIds?.includes(ch.id)?'已共同照护':'愿意共同照护'}</button>`:''}</p>`:
              `<p class="item-desc">关联孕期${Number.isFinite(f.dueDay)?' · 距预产期 '+Math.max(0,f.dueDay-s.day)+' 天':
                Number.isFinite(f.remainingMonths)?' · 距预产期约 '+f.remainingMonths+' 个月':''}${report.kind==='anonymous'?' · 生父未知':''}</p>`).join('')}
            </section>`).join('')}`:''}
        </details>`:''}
        ${pressureEligible&&showPrivateHistory?`<details id="profileOpenWill" class="profile-fold">
          <summary>三方开放 · 本人意愿</summary>
          <label for="profileOpenWillSelect">以 ${this.escapeAttr(ch.name)} 的身份设置本人意愿</label>
          <select id="profileOpenWillSelect" class="profile-career-select">${Object.entries(window.HouseholdRelations.openModes).map(([key,label])=>
            `<option value="${key}" ${window.HouseholdRelations.openMode(ch)===key?'selected':''}>${this.escapeAttr(label)}</option>`).join('')}</select>
          <button type="button" class="btn-subtle" id="profileOpenWillSave">保存本人意愿</button>
          <p id="profileOpenWillFeedback" class="item-desc" role="status">仅记录本人的选择。试行条款需三方同意后在家庭协商确认，不会自动付款。</p>
        </details>`:''}
        ${pressureEligible?`<section class="county-plan" id="profileTodayPressure" aria-label="今日抗压">
          <button type="button" class="btn-subtle" id="profileBuyTodayPressure" ${pressureActive||!ch.countyHouseholdPressure?'disabled':''}>今日抗压 · ¥500</button>
          <p class="item-desc" id="profileTodayPressureStatus" role="status">${this.escapeAttr(opts.pressureFeedback||(pressureActive?
            (pressureTool.sandbox(window.GameEngine)?'全城今日无压力已开启。':'本人今日抗压已生效。'):
            (ch.countyHouseholdPressure?'仅本人当天解除外部压力限制，不替任何人同意。':'目前没有外部压力，不用付费。')))}</p>
        </section>`:''}
        ${showPrivateHistory?`<details class="sb-section profile-fold" id="profilePrivateHistory" ${opts.keepDailyProfile?'open':''}>
          <summary><span>私密档案</span><span class="profile-fold-meta" id="profilePrivateStatus">${privateHistory.label(ch)}</span></summary>
          <p class="item-desc">只记人物自述或实际发生的剧情；恋爱、结婚和第三者身份不会自动改变状态。</p>
          ${!opts.fromAnonymous?askAnonymousHtml:''}
          <p class="item-desc" id="profileAnonymousCount">匿名者 · 一夜情次数：${window.AnonymousLedger.countForPerson(window.GameEngine,ch.id)}</p>
          ${ch.gender==='F'?`<label>匿名怀孕意愿 <select id="profileAnonymousPregnancyVote">
            <option value="ask" ${window.AnonymousLedger.preference(ch)===null?'selected':''}>尚未答复</option>
            <option value="yes" ${window.AnonymousLedger.preference(ch)===true?'selected':''}>本人同意</option>
            <option value="no" ${window.AnonymousLedger.preference(ch)===false?'selected':''}>本人不同意</option>
          </select></label><button type="button" class="btn-subtle" id="profileAnonymousVoteSave">记录本人答复</button>
          <p class="item-desc" id="profileAnonymousVoteFeedback" role="status"></p>`:''}
          ${(()=>{const locked=privateHistory.isLocked?privateHistory.isLocked(ch,window.GameEngine):Boolean(ch.intimacyConfirmed);const stVal=privateHistory.status(ch,window.GameEngine);return `<p class="item-desc n2-sex-exp-line">性经历：<strong>${this.escapeAttr(privateHistory.label(ch,window.GameEngine))}</strong></p>
          <label>性经历自述 <select id="profilePrivateHistorySelect" ${locked?'disabled':''}>
            <option value="unknown" ${stVal==='unknown'?'selected':''}>未登记</option>
            <option value="none" ${stVal==='none'?'selected':''}>没有性经历</option>
            <option value="experienced" ${stVal==='experienced'?'selected':''}>${locked?'有性经历（已固定）':'有性经历'}</option>
          </select></label>${locked?'<p class="item-desc">性经历已固定为「有」，不可再变更。</p>':''}`;})()}
          <label class="county-opt"><input type="checkbox" id="profilePrivatePreference" ${ch.preferNoIntimacyExperience?'checked':''}> ${privateHistory.preferenceLabel(ch)}</label>
          <button type="button" class="btn-subtle" id="profilePrivateSave">保存私密档案</button>
          ${dailyPartner?`<section class="county-plan" id="profileDailyPartner">
            <strong>现任伴侣沟通 · ${this.escapeAttr(dailyPartner.partner.name)}</strong>
            <p class="item-desc">每日谈心仍有一次关系加成；之后可分别确认多次亲密互动，按精力结算。不计入私密伴侣台账。${dailyPartner.married?'夫妻双方确认并完成亲密登记后，恩爱次数 +1。':''}</p>
            ${dailyPartner.done?`<p id="profileDailyDone">今日已沟通。${this.escapeAttr(dailyPartner.lastText)}</p>`:`
              <label class="county-opt"><input type="checkbox" id="profileDailyConfirm">双方都愿意进行今天的对话</label>
              <div class="county-choices">${Object.entries(window.PrivatePartnerDaily.topics).map(([key,t])=>
                `<button class="btn-subtle" type="button" data-profile-daily-topic="${key}" disabled>${this.escapeAttr(t.label)}</button>`).join('')}</div>`}
            ${dailyPartner.done?`<div class="county-choices">
              ${dailyPartner.reason?`<p class="item-desc">${this.escapeAttr(dailyPartner.reason)}</p>`:`
                <p class="item-desc">如双方自愿，可另行登记亲密经历。沟通或送礼都不等于同意。两人分别点击自己的头像确认后才登记。</p>
                ${dailyPartner.reliefIds.length?'<p class="item-desc">外部压力只能由该人物选择处理，游戏币仅在双方分别同意并登记成功后扣除；不会替另一方同意，也不会改变关系状态。</p>':''}
                ${[dailyPartner.member,dailyPartner.partner].map(p=>{
                  const decided=dailyPartner.confirmedIds.includes(p.id);
                  const relief=dailyPartner.reliefIds.includes(p.id);
                  const label=decided?'撤回本人确认':relief?`处理本人外部压力并确认 · ¥${dailyPartner.reliefCost.toLocaleString('zh-CN')}`:'确认本人自愿';
                  return `<button class="btn-subtle relationship-person" type="button" data-profile-daily-person="${this.escapeAttr(p.id)}"
                    data-profile-daily-willing="${decided?'no':'yes'}" data-profile-daily-relief="${relief?'yes':'no'}">
                    <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true})}</span>
                    <span>${this.escapeAttr(p.name)} · ${label}</span>
                  </button>`;
                }).join('')}`}
            </div>`:''}
            ${dailyPartner.completedCount?`<p class="item-desc">今日已从这里完成 ${dailyPartner.completedCount} 次亲密互动；每次都需重新确认。</p>`:''}
            <p class="item-desc" id="profileDailyFeedback" role="status">${this.escapeAttr(opts.dailyFeedback||'')}</p>
          </section>`:''}
          ${(marriedRec||datingRec)?'<button type="button" class="btn-subtle" id="profilePrivateInvite">查看旧版伴侣私密剧情</button>':''}
          <p class="item-desc" id="profilePrivateFeedback" role="status"></p>
        </details>`:''}
        <section class="profile-children-summary" aria-label="子女资料">
          <button type="button" class="btn-subtle btn-xs" id="profileOpenParentage" aria-controls="profileParentageRegister">亲子登记</button>
          <strong id="profileChildCount">子女：${childInfo.atLeast?'至少 ':''}${childInfo.count} 位</strong>
          ${childInfo.care?`<span id="profileChildCareCount">另共同照护 ${childInfo.care} 位</span>`:''}
          ${childInfo.atLeast?'<span class="item-desc">旧档案只有「有子女」，未登记确切人数。</span>':''}
          ${listedChildren.length||wards.length?`<button type="button" class="btn-subtle btn-xs" id="profileChildQuick" aria-controls="${listedChildren.length?'profileChildList':'profileCustody'}">查看子女</button>` :''}
          ${marriedRec?.children?.length&&!window.GameEngine.isMarriageArchived(marriedRec)?'<button type="button" class="btn-subtle btn-xs" id="profileFamilyGrowth">家庭成长</button>':''}
          ${selfPlanCase?'<button type="button" class="btn-subtle" id="profileOwnChildPlan">提出自愿子女计划</button>':''}
        </section>

        ${secretChildren.length?`<details class="profile-info-fold county-plan profile-fold" id="profileSecretChildren">
          <summary>秘密子女 · ${secretChildren.filter(r=>r.status==='born').length} 位${secretChildren.some(r=>r.status==='pending')?' · 有计划进行中':''}</summary>
          <p class="item-desc">只列本人有亲生归属的私密记录，不计入普通子女数。</p>
          ${secretChildren.map(r=>r.status==='pending'?`<p>秘密计划 · 还需 ${window.SecretFamily.remaining(window.GameEngine,r)} 个月</p>`:
            `<button type="button" class="btn-subtle btn-xs" data-profile-child-life="${this.escapeAttr(r.child.id)}">${this.escapeAttr(r.child.nickname||'子女')} · ${window.GameEngine.formatChildAge(window.FamilyLife.age(window.GameEngine,r.child))}</button>`).join('')}
        </details>`:''}
        ${pregnancy?`<p class="county-plan" id="profilePregnancy">怀孕中${pregnancy.anonymous?' · 匿名记录':''} · 距预产期 ${pregnancy.remaining} 天（第 ${pregnancy.year} 年 ${pregnancy.month} 月 ${pregnancy.day} 日） · 父亲：${pregnancy.anonymous?'未知':this.escapeAttr(pregnancy.father?.name||'未知（旧档未登记）')}</p>`:''}
        ${householdPregnancy?`<p class="county-plan" id="profileHouseholdPregnancy">怀孕中 · 距预产期 ${this.pregnancyDaysLeft(householdPregnancy)} 天${householdPregnancy.fatherName?' · 生父：'+this.escapeAttr(window.MonasticKin.parentText(window.GameEngine,householdPregnancy.fatherId,householdPregnancy.fatherName)):''}${householdPregnancy.private?' · 私密记录':''}</p>`:''}
        ${spousePregnancy?`<details class="profile-info-fold county-plan spouse-pregnancy-fold profile-fold" id="profileSpousePregnancy" ${opts.keepSpousePregnancy||opts.spousePregnancyFeedback?'open':''}>
          <summary>
            <span>夫妻怀孕计划</span>
            <span class="spouse-pregnancy-state profile-fold-meta">${spousePregnancy.active?`怀孕中 · 距预产期 ${spousePregnancy.remaining} 天`:spousePregnancy.reason&&spousePregnancy.paidReason?'暂不可登记':'未登记'}</span>
          </summary>
          <div class="family-child-controls spouse-pregnancy-panel">
            ${spousePregnancy.active?`
              <p class="item-desc" id="profileSpousePregnancyDue">怀孕中 · ${spousePregnancy.pressured?'受压计划 · ':''}${spousePregnancy.detached?(spousePregnancy.detachedReason==='divorce'?'离婚后继续 · ':'原计划继续 · '):''}距预产期 ${spousePregnancy.remaining} 天（第 ${spousePregnancy.due.year} 年 ${spousePregnancy.due.month} 月 ${spousePregnancy.due.day} 日）</p>
              <p class="item-desc">亲生父母：${this.escapeAttr(spousePregnancy.mother?.name||'未登记')}、${this.escapeAttr(spousePregnancy.father?.name||'未登记')}</p>
              <p class="item-desc">已登记，不能撤销或重复登记。</p>`: `
              <p class="item-desc">免费计划须双方同意。付费登记受压计划，不改写意愿。两种计划登记后都锁定预产期，在 270 天后结算；不能撤销，离婚不改变预产期。</p>
              ${spousePregnancy.reason?`<p class="item-desc" id="profileSpousePregnancyReason">${this.escapeAttr(spousePregnancy.reason)}</p>`:spousePregnancy.willingnessHint?`<p class="item-desc">${this.escapeAttr(spousePregnancy.willingnessHint)}</p>`:''}
              <div class="spouse-pregnancy-actions">
                <button type="button" class="choice-option" data-spouse-pregnancy-act="free" ${spousePregnancy.reason?'disabled aria-describedby="profileSpousePregnancyReason"':''}>免费征询并登记</button>
                <button type="button" class="choice-option" data-spouse-pregnancy-act="paid" ${spousePregnancy.paidReason?'disabled aria-describedby="profileSpousePregnancyFunds"':''}>付费登记受压计划 · ¥${spousePregnancy.fee.toLocaleString()}</button>
              </div>
              ${spousePregnancy.paidReason?`<p class="item-desc" id="profileSpousePregnancyFunds">${this.escapeAttr(spousePregnancy.paidReason)}</p>`:''}`}
            ${opts.spousePregnancyFeedback?`<p id="profileSpousePregnancyFeedback" class="item-desc" role="status" tabindex="-1">${this.escapeAttr(opts.spousePregnancyFeedback)}</p>`:''}
          </div>
        </details>`:''}
        ${listedChildren.length?`<details class="profile-info-fold county-plan profile-fold" id="profileChildList"><summary>子女档案 · ${listedChildren.length} 位</summary>
          ${listedChildren.map(r=>`<button type="button" class="btn-subtle btn-xs" data-profile-child-life="${this.escapeAttr(r.key)}">${this.escapeAttr(r.child.nickname||'子女')} · ${window.FamilyLife.byKey(window.GameEngine,r.key)?'已独立':window.GameEngine.formatChildAge(window.FamilyLife.age(window.GameEngine,r.child))}</button>`).join('')}
        </details>`:''}
        ${wards.length?`<details class="profile-info-fold county-plan profile-fold" id="profileCustody"><summary>跟随照护 · ${wards.length} 位</summary>
          ${wards.map(({key,child})=>`<button type="button" class="btn-subtle btn-xs" data-profile-child-life="${this.escapeAttr(key)}">${this.escapeAttr(child.nickname||'子女')} · ${window.GameEngine.formatChildAge(window.FamilyLife.age(window.GameEngine,child))}</button>`).join('')}
        </details>`:''}
        <details id="profileParentageRegister" class="profile-fold">
          <summary>亲子登记</summary>
          ${pregnancy?`<p class="item-desc">孕期 · 生父：${pregnancy.anonymous?'未知（匿名）':this.escapeAttr(pregnancy.father?.name||'旧档未登记')}</p>`:''}
          ${spousePregnancy?.active?`<p class="item-desc">夫妻孕期 · 生父：${this.escapeAttr(spousePregnancy.father?.name||'旧档未登记')}</p>`:''}
          ${householdPregnancy?`<p class="item-desc">孕期 · 生父：${this.escapeAttr(window.MonasticKin.parentText(window.GameEngine,householdPregnancy.fatherId,householdPregnancy.fatherName||'旧档未登记'))}</p>`:''}
          ${parentageRecords.map(({key,child,parents})=>`<p class="item-desc"><strong>${this.escapeAttr(child.nickname||'子女')}</strong> · ${parents.length?parents.map(p=>this.escapeAttr(window.MonasticKin.parentText(window.GameEngine,p.id,p.name))).join('、'):'亲生父母未登记'}${child.fatherUnknown?' · 生父：未知':''} <button class="btn-subtle btn-xs" type="button" data-profile-child-life="${this.escapeAttr(key)}">查看档案</button></p>`).join('')}
          ${!pregnancy&&!spousePregnancy?.active&&!householdPregnancy&&!parentageRecords.length?'<p class="item-desc">目前没有可显示的孕期或已出生子女记录。</p>':''}
          ${wifeDisclosures.length?'<button type="button" class="btn-subtle" data-profile-parentage-jump="profileWifeDisclosure">去主动告知</button>':husbandKnowledge.length?'<button type="button" class="btn-subtle" data-profile-parentage-jump="profileHusbandKnowledge">查看丈夫知情状态</button>':'<p class="item-desc">「主动告知」与「丈夫知情」只在婚内已有生父明确、且不是现任丈夫的子女时出现。匿名或无记录的旧档不能据此判断非亲生。</p>'}
        </details>
        ${wifeDisclosures.length?`<details id="profileWifeDisclosure" class="profile-fold" ${opts.keepWifeDisclosure?'open':''}>
          <summary>亲子事实 · 主动告知</summary>
          <p class="item-desc">只处理有明确记录的子女。告知不会改写亲生父母。</p>
          <div class="county-choices">${wifeDisclosures.map(({child,known})=>`<button class="btn-subtle" type="button" data-wife-disclose="${this.escapeAttr(child.id)}" ${known?'disabled':''}>${this.escapeAttr(child.nickname||'子女')} · ${known?'已告知':'主动告知丈夫'}</button>`).join('')}</div>
          <p class="item-desc">${parentageRisk.active?`距告知风险期结束 ${parentageRisk.remaining} 天。月结额外离婚概率 ${formatParentageRisk(parentageRisk.chance)}，随满意度变化。`:'当前没有告知引起的额外离婚风险。'}</p>
          <button type="button" class="btn-subtle" id="profileParentageApology" ${!parentageRisk.active||parentageRisk.attempted?'disabled':''}>${parentageRisk.attempted?(parentageRisk.forgiven?'对方已原谅':'本次已请求'):'请求原谅 · ¥10,000'}</button>
          <p class="item-desc" id="profileWifeDisclosureFeedback" role="status">${this.escapeAttr(opts.parentageFeedback||'请求不保证对方接受，每次告知风波最多一次。')}</p>
        </details>`:''}
        ${husbandKnowledge.length?`<details id="profileHusbandKnowledge" class="profile-fold">
          <summary>非亲生子女 · 知情状态</summary>
          <p class="item-desc">仅列生父已核实、且不为当前丈夫的子女。调整知情状态，不修改亲生父母。</p>
          ${husbandKnowledge.map(({child,known})=>`<label class="county-opt">
            <span>${this.escapeAttr(child.nickname||'子女')} · 丈夫是否知情</span>
            <select data-husband-knowledge="${this.escapeAttr(child.id)}"><option value="no" ${known?'':'selected'}>未告知</option><option value="yes" ${known?'selected':''}>已告知</option></select>
          </label>`).join('')}
          <p class="item-desc" id="profileHusbandKnowledgeFeedback" role="status"></p>
          ${parentageRisk.active?`<p class="item-desc">告知后 ${parentageRisk.remaining} 天内，月结额外离婚概率 ${formatParentageRisk(parentageRisk.chance)}。</p>`:''}
        </details>`:''}
        ${parentLinks.length?`<section class="county-plan" id="profileParentLinks"><h3>亲生父母</h3>
          ${parentLinks.map(parent=>parent.clickable&&this.resolveLinkedProfile(parent.id,opts.privateFamilyViewer)?
            `<button type="button" class="btn-subtle btn-xs" data-profile-parent="${this.escapeAttr(parent.id)}">${this.escapeAttr(parent.name)}</button>`:
            `<span class="county-tag">${this.escapeAttr(parent.name)}</span>`).join(' ')}
          ${window.FamilyLife.record(window.GameEngine,ch.id)?.fatherUnknown?'<span class="county-tag">父亲：未知</span>':''}
        </section>`:''}
        <section id="profileCurrentRelationships" class="profile-current-relations" aria-labelledby="profileCurrentTitle">
          <h3 id="profileCurrentTitle">当前关系${currentRelationships.length?' · '+currentRelationships.length+' 人':''}</h3>
          ${currentRelationships.length?`<ul>${currentRelationships.map(({person,label,kind})=>`<li>
            <button type="button" class="relationship-person relationship-profile-link" data-current-profile="${this.escapeAttr(person.id)}"
              data-current-kind="${kind}" aria-label="查看${this.escapeAttr(person.name)}的个人资料">
              <span class="avatar-thumb">${portrait.renderPortraitSVG(person,{mode:'avatar',decorative:true})}</span>
              <span class="relationship-identity"><strong>${this.escapeAttr(person.name)}</strong><span class="item-desc">${label}</span></span>
            </button></li>`).join('')}</ul>`:'<p class="item-desc">暂无配偶、交往对象或已登记的朋友。</p>'}
        </section>

        ${window.CareerDisclosure.markup(window.GameEngine,window.CareerDisclosure.profileContext(window.GameEngine,ch.id),this.escapeAttr,opts.careerFeedback)}
        ${window.N2&&!window.N2.selectedId()&&window.RelationshipOrientation.editable(window.GameEngine,ch.id,opts)?`<details id="n2RedStats" class="profile-fold county-plan" ${opts.n2RedFeedback?'open':''}>
          <summary>人物属性 · 魅力与性感</summary>
          <p>魅力 <strong data-n2-red-charm>${window.N2.profile(ch.id).charm}</strong>/100 · 性感 <strong data-n2-red-appeal>${window.N2.profile(ch.id).appeal}</strong>/100${ch.age>=18?` · 风骚 <strong data-n2-red-flirt>${window.N2.profile(ch.id).flirt}</strong>/100 · 精力 ${window.N2.energyMarkup(ch.id)}`:''}</p>
          <p class="item-desc">与角色个人模式同步，只读。提升属性需由角色本人去华润商场购买道具。</p>
          <button class="btn-subtle" type="button" id="n2RedGoShop">以此人物前往华润商场</button>
        </details>`:''}


        ${canEditProfile&&window.RelationshipOrientation.editable(window.GameEngine,ch.id,opts)?`<details class="profile-fold county-plan" id="profileBackground">
          <summary>个人偏好 · 人种与地区</summary>
          ${window.RelationshipBackground.markup(this,ch)}
          <button type="button" class="btn-subtle" id="profileBackgroundSave">保存偏好</button>
          <p class="item-desc" id="profileBackgroundFeedback" role="status"></p>
        </details>`:''}

        ${canEditProfile&&window.RelationshipOrientation.editable(window.GameEngine,ch.id,opts)?`<details class="profile-fold county-plan" id="profileOrientation" ${opts.keepOrientation?'open':''}>
          <summary>个人意愿 · 取向</summary>
          <label for="profileOrientationSelect">以 ${this.escapeAttr(ch.name)} 的身份选择</label>
          <select class="profile-career-select" id="profileOrientationSelect">${Object.entries(window.RelationshipOrientation.labels).map(([id,label])=>
            `<option value="${id}" ${window.RelationshipOrientation.of(ch)===id?'selected':''}>${label}</option>`).join('')}</select>
          <button type="button" class="btn-subtle" id="profileOrientationSave">保存本人意愿</button>
          <p class="item-desc">双性可匹配同性或异性。改动只用于后续匹配，不替对方同意，也不改变现有关系。</p>
          <p class="item-desc" id="profileOrientationFeedback" role="status">${this.escapeAttr(opts.orientationFeedback||'')}</p>
        </details>`:''}

        ${canEditProfile ? `
          <details class="portrait-clothes profile-fold" id="portraitCloset">
            <summary><span>立绘衣橱</span><span class="profile-fold-meta">六项装扮独立预览，不改角色属性</span></summary>
            ${this.wardrobeFields(ch)}
          </details>
        ` : ''}

        ${privateAgreements.length?`<details class="county-history county-plan profile-fold">
          <summary>两人的私下约定</summary>
          ${privateAgreements.map(([key,x])=>`<p><strong>${this.escapeAttr(window.CountyChronicle.adultTopics[key]||'关系约定')}</strong>：${this.escapeAttr(x?.note||'')}（第 ${Number(x?.day)||1} 天）</p>`).join('')}
        </details>`:''}

        ${this.renderProfilePersonalDetails(ch,{open:opts.keepPersonalDetails})}
        ${window.CountyChronicle.data(s).adults && ch.familyCarePlan ? `<p class="county-plan">家庭照护：${this.escapeAttr(ch.familyCarePlan)}</p>` : ''}
        ${window.HouseholdRelations.adults(window.GameEngine)?(() => {
          const h=window.HouseholdRelations,history=h.secretHistory(ch);
          const support=[ch.pressureBirthSupport?('生育抚恤金 ¥'+Number(ch.pressureBirthSupport).toLocaleString()):'',ch.pressureSupportReceived?('关系维系费 ¥'+Number(ch.pressureSupportReceived).toLocaleString()):''].filter(Boolean);
          const supportLine=support.length?`<p class="item-desc" id="profileSupportRecord">私人款项：${support.join(' · ')}</p>`:'';
          const active=h.profileOutsideCases(window.GameEngine,ch.id);
          return `${supportLine}${active.length?`<section class="county-plan profile-outside-relations" id="profileOutsideRelations">
            <h3>当前第三者关系 · ${active.length} 段${active.some(c=>c.row.state==='hidden')?'（未曝光 '+active.filter(c=>c.row.state==='hidden').length+' 段）':''}</h3>
            <ul>${active.map(c=>{
              const third=c.row.person.id===ch.id;
              const other=third?c.owner:c.row.person;
              const state=c.row.state==='hidden'?(c.row.wasCoerced?'本人自愿 · 未曝光':'未曝光'):h.deskStatus(c);
              return `<li>
                ${this.renderRelationshipPerson(other,`${c.owner.name}的第三者`,{id:c.id,fromProfile:true})}
                <span class="county-tag" data-profile-outside-status>${this.escapeAttr(state)}</span>
                ${c.row.coerced&&c.row.state==='hidden'?'<span class="item-desc">受压 · 非自愿</span>':''}
                ${!c.family?'<span class="item-desc">离婚后保留</span>':''}
                ${c.row.state==='hidden'?`<button type="button" class="btn-subtle btn-xs" data-profile-secret-family="${this.escapeAttr(c.id)}">秘密子女计划</button>`:''}
              </li>`;
            }).join('')}</ul>
            <p class="item-desc">仅供事务所查阅。未曝光不计入关系经历，也不会影响相亲评价。</p>
          </section>`:''}
          ${history.length?`<details open class="outside-child-panel profile-fold" id="profileRelationshipHistory">
            <summary>关系经历 · ${[...new Set(history.map(entry=>entry.source==='neighbor'?'背叛者':entry.kind==='third'?'第三者':'不忠者'))].join('、')}</summary>
            ${history.map(entry=>{
              const name=this.escapeAttr(entry.otherName||'未登记');
              const linked=entry.otherId&&entry.otherId!==ch.id&&this.resolveLinkedProfile(entry.otherId);
              const who=linked?`<button type="button" class="btn-subtle btn-xs" data-profile-history-link="${this.escapeAttr(entry.otherId)}" aria-label="查看${name}的个人资料">${name}</button>`:`<strong>${name}</strong>`;
              return `<p>${entry.source==='neighbor'?'友邻婚外关系曝光 · 背叛者':entry.kind==='third'?(entry.coerced?'曾在压力下卷入第三方关系':'曾作为第三者'):'曾不忠'} · 当事人：${who} · 曝光：${this.escapeAttr(entry.date||('第 '+entry.day+' 天'))}</p>`;
            }).join('')}
            <p class="item-desc">与前任列表分开记录，不能删除。</p>
          </details>`:''}
          ${isMarried&&marriedRec&&!window.GameEngine.isMarriageArchived(marriedRec)&&marriedRec.male?.age>=18&&marriedRec.female?.age>=18?`<button type="button" class="btn-subtle btn-xs" id="profileSecretInvite">偷偷邀请第三方</button>`:''}
          ${h.continuations(ch).length?`<button type="button" class="btn-subtle btn-xs" id="profilePrivateContinuations">查看保留的私下关系</button>`:''}`;
        })():''}

        ${isMarried && marriedRec ? (() => {
          const risk = window.GameEngine.getMarriageRiskProfile ? window.GameEngine.getMarriageRiskProfile(marriedRec) : { compatibility: 60, label: '磨合中' };
          const rKey = marriedRole === 'male' ? 'male' : 'female';
          const spPat = window.GameEngine.ensureMarriagePatience ? window.GameEngine.ensureMarriagePatience(marriedRec) : { male: 75, female: 75 };
          const patVal = spPat[rKey];
          const patSt = window.GameEngine.getSpousePatienceStatus
            ? window.GameEngine.getSpousePatienceStatus(patVal, marriedRec.spouseGrievance && marriedRec.spouseGrievance[rKey])
            : { value: patVal, tier: 'calm', icon: '😊', label: '安心包容', reason: '' };
          return `
            ${window.CountyChronicle.data(s).adults && marriedRec.countyRelationship ? `<div class="county-plan">
              <strong>家庭后续安排</strong>
              <p>${this.escapeAttr(marriedRec.countyRelationship.status||'')}${marriedRec.countyRelationship.carePlan?' · '+this.escapeAttr(marriedRec.countyRelationship.carePlan):''}</p>
            </div>`:''}
            ${renderIntimacy()}
            <div class="profile-spouse-patience" aria-label="夫妻忍耐度">
              <strong>夫妻忍耐度</strong>
              ${['male','female'].map(role=>`<span>${this.escapeAttr(marriedRec[role].name)} <b data-profile-spouse-patience="${role}">${window.GameEngine.getSpousePatienceStatus(spPat[role]).value}/100</b></span>`).join('')}
            </div>
            <details id="profileMarriedChat" class="married-chat-box profile-info-fold profile-fold" ${opts.keepMarriedChat?'open':''}>
              <summary><span>婚后谈心</span><span class="profile-fold-meta">情绪开解与心事疏导</span></summary>
              <div class="married-chat-head">
                <span class="item-desc" style="margin:0;">伴侣：${marriedPartner ? marriedPartner.name : '配偶'} · 满意度 <strong>${marriedRec.satisfaction}/100</strong> · 契合度 <strong>${risk.compatibility}</strong>（${risk.label}）</span>
              </div>
              <div class="spouse-patience-panel is-${patSt.tier}">
                <div class="spouse-patience-top">
                  <span>${patSt.icon} <strong>${ch.name} 对这段婚姻的忍耐度：${patVal}/100</strong> <span class="patience-tier-tag is-${patSt.tier}">${patSt.label}</span></span>
                </div>
                <div class="bar-track" style="margin:5px 0 6px;">
                  <div class="bar-fill ${patVal >= 75 ? 'jade' : (patVal >= 45 ? 'gold' : '')}" style="width:${patVal}%"></div>
                </div>
                <p class="item-desc" style="margin:0 0 8px;">当前心声：${this.escapeAttr(patSt.reason)}</p>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-subtle" data-counsel-married="listen">
                    💬 倾听委屈·耐心开解 (免费 · 忍耐+14)
                  </button>
                  <button type="button" class="btn-primary" data-counsel-married="treat">
                    🍵 安排减压约会 / 请吃喜欢的 (-¥40 · 忍耐+28)
                  </button>
                  <button type="button" class="btn-danger-subtle" data-counsel-married="harsh">
                    😒 敷衍冷淡 / 说重话 (免费 · 满意-6 / 契合-4 / 忍耐-10)
                  </button>
                </div>
              </div>
              ${selfPendingSecrets.length > 0 ? `
                <div class="married-secret-list">
                  ${selfPendingSecrets.map((sec) => {
                    const secObj = (cfg.HIDDEN_TRAITS || []).find(h => h.id === sec.traitId) || { name: '隐瞒多年的心事', desc: '婚前未曾坦诚的旧心结' };
                    return `
                      <div class="married-secret-item">
                        <div class="married-secret-title">🔒 待解心事：<strong>${secObj.name}</strong></div>
                        <div class="item-desc" style="margin:2px 0 8px;">${secObj.desc || '婚前尚未敞开心扉的心结，趁早谈心疏导可避免婚后爆发。'}</div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                          <button type="button" class="btn-subtle" data-resolve-msecret="free_chat">💬 倾听谈心·化解心事 (免费 · 满意+4 / 契合+3)</button>
                          <button type="button" class="btn-primary" data-resolve-msecret="tea_chat">🍵 请喝茶深聊·彻底解心结 (-¥30 · 满意+9 / 契合+6)</button>
                          <button type="button" class="btn-danger-subtle" data-resolve-msecret="harsh_dismiss">😒 偏心指责·敷衍压下 (免费 · 满意-7 / 契合-4 / 忍耐-10)</button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `
                <p class="item-desc" style="margin:4px 0 8px;">
                  ${allResolvedSecrets.length > 0
                    ? `✓ ${ch.name}的心事已全部化解（${allResolvedSecrets.map(x => x.traitName).join('、')}），现在可以随时叙旧聊天维系感情。`
                    : `${ch.name}目前没有未解心事，可以找 TA 聊聊天听听婚后近况。`}
                </p>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-primary" id="btnMarriedWarmChat">
                    💬 婚后叙旧谈心 (免费 · 满意+3 / 契合+1)
                  </button>
                  ${partnerPendingSecrets.length > 0 && marriedPartner ? `
                    <button type="button" class="btn-subtle btn-secret-switch" id="btnSwitchPartnerChat">
                      🔒 伴侣「${marriedPartner.name}」有 ${partnerPendingSecrets.length} 桩未解心事 → 去找 TA 谈心
                    </button>
                  ` : ''}
                </div>
              `}
              ${selfPendingSecrets.length > 0 && partnerPendingSecrets.length > 0 && marriedPartner ? `
                <div style="margin-top:8px;">
                  <button type="button" class="btn-subtle btn-xs" id="btnSwitchPartnerChat">另：${marriedPartner.name}也有 ${partnerPendingSecrets.length} 桩未解心事 → 切换谈心</button>
                </div>
              ` : ''}
            </details>
          `;
        })() : ''}

        ${isRegisteredMember && !isMarried && !ch.unlockedHidden ? `
          <div class="married-chat-box" style="margin-bottom:12px;">
            <div class="married-chat-head">
              <strong>🔓 未解心事疏导</strong>
              <span class="item-desc" style="margin:0;">尚未摸清 ${ch.name} 的隐藏心事，现在即可耐心倾听解开。</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
              <button type="button" class="btn-primary" id="btnProfileUnlockSecret">💬 耐心倾听·解开心事 (免费 · 信任+6 / 耐心+5)</button>
            </div>
          </div>
        ` : ''}

        ${canEditProfile ? (() => {
          const allProps = cfg.SHOP_PROPS || [];
          const rawCareers = (window.GameEngine.getAllSwitchableCareers ? window.GameEngine.getAllSwitchableCareers() : (cfg.CAREER_REFERRAL_LIST || []));
          const careerList = rawCareers.filter(c => c.job !== ch.job && (ch.age || 0) >= (c.minAge || 18));
          const careerGroups = ['推荐体面职业', '特殊经历与待业', '全城百业与特色职业'];
          const traitEntries = personalityChoices;
          const ajieDisc = window.GameEngine.hasStaff && window.GameEngine.hasStaff('outreach_ajie');
          return `
            <details id="profileAttributeEditor" tabindex="-1" class="profile-attribute-editor profile-fold">
              <summary>修改属性</summary>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <p class="item-title" style="margin:0;">${canStyleOutside?'修改属性 · 性格、外观、家境与生活':'🎁 道具改造（外观 / 属性 / 家境 / 生活 · 直接扣费使用）'}</p>
                <span class="item-desc" style="margin:0;">当前现金：<strong>¥${(s.money || 0).toLocaleString()}</strong> · 有库存优先扣库存</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                <label for="profileTargetTrait" class="item-desc" style="margin:0;">🧠 性格私教目标：</label>
                <select id="profileTargetTrait" style="font-size:12px;padding:3px 8px;border-radius:6px;border:1px solid rgba(0,0,0,0.18);background:#fff;">
                  <option value="">请选择新性格（不会自动更换）</option>
                  ${traitEntries.map(([tk, tv]) => `<option value="${tk}" ${tk === ch.mainTrait ? 'disabled' : ''}>${tv.name}${tk === ch.mainTrait ? '（当前）' : ''}</option>`).join('')}
                </select>
              </div>
              <div class="profile-prop-grid">
                ${allProps.map(p => {
                  const cnt = inv[p.id] || 0;
                  const price = window.GameEngine.getPropCost ? window.GameEngine.getPropCost(p) : p.cost;
                  const canAfford = cnt > 0 || (s.money || 0) >= price;
                  return `
                    <button type="button" class="btn-subtle" data-use-prop="${p.id}" title="${this.escapeAttr(p.desc)}" ${canAfford ? '' : 'disabled'} style="text-align:left;padding:6px 8px;line-height:1.35;">
                      <div style="font-weight:600;font-size:12px;">${p.icon} ${p.name}</div>
                      <div style="font-size:11px;opacity:0.82;">${p.category ? '[' + p.category + '] ' : ''}${cnt > 0 ? '使用 (库存 ' + cnt + ')' : '直购使用 -¥' + price}</div>
                    </button>
                  `;
                }).join('')}
              </div>
              <div style="padding-top:10px;border-top:1px dashed rgba(184,37,42,0.2);">
                <p class="item-title" style="margin:0 0 6px;">💼 为 ${ch.name} 介绍新职业（当前：${ch.job}${ajieDisc ? ' · 阿姐人脉85折' : ''}）</p>
                ${careerList.length > 0 ? `
                  <div class="profile-career-row">
                    <select id="profileCareerSelect" class="profile-career-select">
                      ${careerList.some(c => c.job === ch.job) ? '' : `<optgroup label="当前职业"><option value="${this.escapeAttr(ch.job)}" selected>${ch.job}（当前）</option></optgroup>`}
                      ${careerGroups.map(gName => {
                        const items = careerList.filter(c => (c.group || '推荐体面职业') === gName);
                        if (!items.length) return '';
                        return `<optgroup label="${gName}">${items.map(c => {
                          const f = c.fee === 0 ? 0 : (ajieDisc ? Math.round(c.fee * 0.85) : c.fee);
                          const fLabel = f === 0 ? '免费' : ('-¥' + f);
                          const idChk = window.GameEngine.isJobAllowedForCharacter ? window.GameEngine.isJobAllowedForCharacter(ch, c.job) : { ok: true };
                          const idTag = idChk.ok ? '' : ({foreign_only:'（限外籍）',female_only:'（限成年女性）',adult_only:'（限成年人）'}[idChk.reason]||'（限本地）');
                          const isCur = c.job === ch.job;
                          return `<option value="${this.escapeAttr(c.job)}" ${isCur ? 'selected' : ''} ${(!isCur && !idChk.ok) ? 'disabled' : ''}>${c.job}${isCur ? '（当前）' : idTag} (${fLabel}) · ${c.desc}</option>`;
                        }).join('')}</optgroup>`;
                      }).join('')}
                    </select>
                    <button type="button" class="btn-primary" id="btnProfileReferJob" style="white-space:nowrap;">💼 切换职业</button>
                  </div>
                ` : `<p class="item-desc" style="margin:0;">当前年龄段暂无其他可介绍的转行岗位。</p>`}
              </div>
              <div style="padding-top:10px;margin-top:10px;border-top:1px dashed rgba(184,37,42,0.2);">
                <p class="item-title" style="margin:0 0 6px;">🎓 付费更改 / 进修学历（当前：${ch.edu || '高中'}）</p>
                <div class="profile-career-row">
                  <select id="profileEduSelect" class="profile-career-select">
                    ${(cfg.EDUCATION_TIERS || []).map(t => {
                      const curEdu = ch.edu || '高中';
                      const isCur = t.edu === curEdu;
                      const c = window.GameEngine.getEducationChangeCost ? window.GameEngine.getEducationChangeCost(ch, t.edu) : t.baseCost;
                      return `<option value="${this.escapeAttr(t.edu)}" ${isCur ? 'selected' : ''}>${t.edu}${isCur ? '（当前）' : ' (-¥' + c + ')'} · ${t.desc}</option>`;
                    }).join('')}
                  </select>
                  <button type="button" class="btn-primary" id="btnProfileChangeEdu" style="white-space:nowrap;">🎓 付费更改学历</button>
                </div>
              </div>
            </details>
          `;
        })() : ''}

        <div class="profile-footer-actions" style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
          ${isRegisteredMember && !isMarried ? `
            <button type="button" class="btn-star ${ch.starred ? 'is-starred' : ''}" id="btnProfileStar">${ch.starred ? '★ 已星标' : '☆ 星标跟进'}</button>
            <button type="button" class="btn-subtle" id="btnProfileTea">找TA喝茶深聊</button>
            <button type="button" class="btn-subtle" id="btnProfileCheer">暖心安抚</button>
            <button type="button" class="btn-danger-subtle" id="btnProfileRefund">退费退会</button>
          ` : ''}
          ${showPrivateHistory&&disclosureOptions.partner?'<button type="button" class="btn-subtle" id="btnProfileDiscloseJump">主动坦白</button>':''}
          ${!canStyleOutside&&this.profileMatchboardMember(ch.id)?'<button type="button" class="btn-jade" id="btnProfilePinMatchboard">上牵线板</button>':''}
          ${opts.onProfileBack?'<button type="button" class="btn-subtle" id="btnExitProfile">关闭资料卡</button>':''}
          <button type="button" class="btn-primary" id="btnCloseProfile">${opts.onProfileBack?(opts.profileBackLabel||'返回第三者台账'):'关闭资料卡'}</button>
        </div>
      `, '', {privateDailyScope:dailyPartner?{ownerId:ch.id,pair:dailyPartner.pair}:null});

      document.getElementById('btnProfileDiscloseJump')?.addEventListener('click',()=>{
        const section=document.getElementById('profileDisclosure');
        if(!section)return;
        section.open=true; section.scrollIntoView({block:'start'});
        (section.querySelector('#profileDisclosureCase')||section.querySelector('summary'))?.focus({preventScroll:true});
      });
      document.getElementById('btnProfilePinMatchboard')?.addEventListener('click',()=>this.pinProfileToMatchboard(ch.id));
      const closeBtn = document.getElementById('btnCloseProfile');
      if (closeBtn) closeBtn.addEventListener('click', () => opts.onProfileBack ? opts.onProfileBack() : this.closeModal());
      document.getElementById('btnExitProfile')?.addEventListener('click',()=>this.closeModal());
      if(opts.onProfileBack)document.querySelector('.profile-modal-head h2')?.focus({preventScroll:true});
      const bindLinkedProfiles=(attr,resolve)=>{
        const selector=`#modalSheet [${attr}]`;
        document.querySelectorAll(selector).forEach(btn=>btn.addEventListener('click',()=>{
          const id=btn.getAttribute(attr),target=resolve(id);
          if(!target){this.toast('这段关系或人物档案已更新。','warn');return;}
          this.openCharacterProfileModal(target.person,{...target.openOpts,profileBackLabel:'返回 '+this.escapeAttr(ch.name)+' 的资料',
            onProfileBack:()=>{
              this.openCharacterProfileModal(ch,opts);
              [...document.querySelectorAll(selector)].find(el=>el.getAttribute(attr)===id)?.focus();
            }
          });
        }));
      };
      bindLinkedProfiles('data-current-profile',id=>this.currentProfileRelationships(ch.id).find(r=>r.person.id===id));
      bindLinkedProfiles('data-profile-outside-link',id=>{
        const eng=window.GameEngine,h=window.HouseholdRelations;
        const c=h.profileOutsideCases(eng,ch.id).find(row=>row.id===id);
        if(!c)return null;
        if(c.row.person.id!==ch.id)return {person:c.row.person,openOpts:{outsideStyle:{desk:true,rowId:id}}};
        return this.resolveLinkedProfile(c.owner.id);
      });
      bindLinkedProfiles('data-profile-history-link',id=>this.resolveLinkedProfile(id));
      bindLinkedProfiles('data-profile-parent',id=>this.resolveLinkedProfile(id,opts.privateFamilyViewer));
      const openParentageFold=id=>{
        const fold=document.getElementById(id);if(!fold)return;
        fold.open=true;fold.querySelector('summary')?.focus({preventScroll:true});
        fold.scrollIntoView({block:'start'});
      };
      document.getElementById('profileOpenParentage')?.addEventListener('click',()=>openParentageFold('profileParentageRegister'));
      document.querySelectorAll('[data-profile-parentage-jump]').forEach(btn=>btn.addEventListener('click',()=>openParentageFold(btn.dataset.profileParentageJump)));
      document.querySelectorAll('[data-profile-child-life]').forEach(btn=>btn.addEventListener('click',()=>{
        const id=btn.dataset.profileChildLife;
        this.openChildLife(id,ch.id,()=>this.openCharacterProfileModal(ch,opts));
      }));

      document.querySelectorAll('[data-profile-secret-family]').forEach(btn=>btn.addEventListener('click',()=>{
        const id=btn.dataset.profileSecretFamily;
        if(!window.HouseholdRelations.profileOutsideCases(window.GameEngine,ch.id).some(c=>c.id===id&&c.row.state==='hidden'))return;
        this.openRelationshipCase(id);
        document.getElementById('officePrivateChildren')?.scrollIntoView({block:'nearest'});
      }));

      document.getElementById('profileChildQuick')?.addEventListener('click',event=>{
        const panel=document.getElementById(event.currentTarget.getAttribute('aria-controls'));
        if(panel){panel.open=true;panel.querySelector('summary')?.focus();}
      });
      document.getElementById('profileFamilyGrowth')?.addEventListener('click',()=>this.openFamilyGrowth(marriedRec.id,'',()=>{
        this.openCharacterProfileModal(ch,opts);
        document.getElementById('profileFamilyGrowth')?.focus();
      }));
      document.querySelectorAll('[data-spouse-pregnancy-act]').forEach(button=>button.addEventListener('click',()=>{
        const e=window.GameEngine,service=window.SpousePregnancy,act=button.dataset.spousePregnancyAct;
        const result=service.start(e,marriedRec?.id,ch.id,{paid:act==='paid'});
        if(result.ok)this.renderAll();
        this.openCharacterProfileModal(ch,{...opts,keepSpousePregnancy:true,spousePregnancyFeedback:result.msg});
        document.getElementById('profileSpousePregnancyFeedback')?.focus();
      }));
      document.getElementById('profileOwnChildPlan')?.addEventListener('click',()=>{
        this.openOutsideCase(selfPlanCase.family.id,selfPlanCase.id,'','outing',{fromThird:true,focusPlan:true,onBack:()=>{
          this.openCharacterProfileModal(ch,opts);
          document.getElementById('profileOwnChildPlan')?.focus();
        }});
      });
      const jumpAttributes=()=>{
        const editor=document.getElementById('profileAttributeEditor');
        if(editor){editor.open=true;editor.focus();}
      };
      document.getElementById('profileJumpAttributes')?.addEventListener('click',jumpAttributes);
      if(opts.keepAttributeEditor)jumpAttributes();
      document.getElementById('profileSecretInvite')?.addEventListener('click',()=>this.openSecretInvite(marriedRec.id,marriedRole));
      document.getElementById('profilePrivateContinuations')?.addEventListener('click',()=>this.openPrivateContinuations(ch));

      if (isMarried && marriedRec) {
        document.querySelectorAll('[data-counsel-married]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mode = btn.dataset.counselMarried;
            const res = window.GameEngine.counselMarriedSpouse(marriedRec.id, marriedRole, mode);
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
            this.toast(res.msg, res.ok ? 'gold' : 'warn');
            this.renderAll();
            if (res.ok) {
              reopenProfile();
            }
          });
        });

        document.querySelectorAll('[data-resolve-msecret]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mode = btn.dataset.resolveMsecret;
            const res = window.GameEngine.resolveMarriedSecret(marriedRec.id, ch.id, mode);
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'match' : 'warn');
            this.toast(res.msg, res.ok ? 'gold' : 'warn');
            this.renderAll();
            if (res.ok) {
              reopenProfile();
            }
          });
        });

        const warmChatBtn = document.getElementById('btnMarriedWarmChat');
        if (warmChatBtn) {
          warmChatBtn.addEventListener('click', () => {
            const res = window.GameEngine.chatWithMarriedSpouse(marriedRec.id, marriedRole);
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'tea' : 'warn');
            this.toast(res.msg, res.ok ? 'jade' : 'warn');
            this.renderAll();
            if (res.ok) {
              reopenProfile();
            }
          });
        }

        const switchPartnerBtn = document.getElementById('btnSwitchPartnerChat');
        if (switchPartnerBtn && marriedPartner) {
          switchPartnerBtn.addEventListener('click', () => {
            this.openCharacterProfileModal(marriedPartner, { isMarried: true, marriageId: marriedRec.id, role: marriedPartnerRole, keepMarriedChat:true });
          });
        }
      }

      const unlockSecretBtn = document.getElementById('btnProfileUnlockSecret');
      if (unlockSecretBtn) {
        unlockSecretBtn.addEventListener('click', () => {
          const res = window.GameEngine.resolveUnmarriedSecretChat(ch.id);
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(res.ok ? 'tea' : 'warn');
          this.toast(res.msg, res.ok ? 'jade' : 'warn');
          this.renderAll();
          if (res.ok) reopenProfile();
        });
      }

      const goShop = document.getElementById('btnGoPropShop');
      if (goShop) {
        goShop.addEventListener('click', () => {
          this.goToPropShop();
        });
      }

      const starBtn = document.getElementById('btnProfileStar');
      if (starBtn) {
        starBtn.addEventListener('click', () => {
          const res = window.GameEngine.toggleStarMember(ch.id);
          if (res.ok) {
            this.toast(res.starred ? `★ 已将「${res.name}」设为星标重点跟进` : `已取消「${res.name}」星标`, 'gold');
            this.renderAll();
            this.openCharacterProfileModal(ch.id);
          }
        });
      }

      const modalTargetOpts = canStyleOutside
        ? {outsideStyle:opts.outsideStyle,allowDirectBuy:true}
        : isMarried && marriedRec
        ? { isMarried: true, marriageId: marriedRec.id, role: marriedRole, allowDirectBuy: true }
        : (isDating && datingRec
          ? { isMarried: false, isDating: true, datingId: datingRec.id, role: marriedRole, allowDirectBuy: true }
          : (isFriend && friendRec
            ? { isMarried: false, isFriend: true, friendId: friendRec.id, role: marriedRole, allowDirectBuy: true }
            : { isMarried: false, allowDirectBuy: true }));

      const reopenProfile = (extraOpts = {}) => {
        extraOpts={onProfileBack:opts.onProfileBack,profileBackLabel:opts.profileBackLabel,privateFamilyViewer:opts.privateFamilyViewer,fromAnonymous:opts.fromAnonymous,
          keepMarriedChat:document.getElementById('profileMarriedChat')?.open,
          keepSpouseIntimacy:document.getElementById('profileSpouseIntimacy')?.open,
          keepSpousePregnancy:document.getElementById('profileSpousePregnancy')?.open,
          keepPersonalDetails:document.getElementById('profilePersonalDetails')?.open,...extraOpts};
        if(canStyleOutside){
          this.openCharacterProfileModal(ch,{outsideStyle:opts.outsideStyle,...extraOpts});
        } else if (isMarried && marriedRec) {
          this.openCharacterProfileModal(ch, Object.assign({ isMarried: true, marriageId: marriedRec.id, role: marriedRole }, extraOpts));
        } else if (isDating && datingRec) {
          this.openCharacterProfileModal(ch, Object.assign({ isDating: true, datingId: datingRec.id, role: marriedRole }, extraOpts));
        } else if (isFriend && friendRec) {
          this.openCharacterProfileModal(ch, Object.assign({ isFriend: true, friendId: friendRec.id, role: marriedRole }, extraOpts));
        } else {
          this.openCharacterProfileModal(ch.id, extraOpts);
        }
      };

      const disclose=(choice,id)=>{
        const out=window.FamilyLife.parentageDisclosureAction(window.GameEngine,marriedRec.id,ch.id,choice,id);
        if(out.ok){this.renderAll();reopenProfile({parentageFeedback:out.msg,keepWifeDisclosure:true});}
        else document.getElementById('profileWifeDisclosureFeedback').textContent=out.msg;
      };
      document.querySelectorAll('[data-wife-disclose]').forEach(btn=>btn.addEventListener('click',()=>disclose('tell',btn.dataset.wifeDisclose)));
      document.getElementById('profileParentageApology')?.addEventListener('click',()=>disclose('apology'));
      document.querySelectorAll('[data-husband-knowledge]').forEach(select=>select.addEventListener('change',()=>{
        const out=window.FamilyLife.setHusbandKnowledge(window.GameEngine,marriedRec.id,ch.id,select.dataset.husbandKnowledge,select.value==='yes');
        document.getElementById('profileHusbandKnowledgeFeedback').textContent=out.msg;
        if(!out.ok)select.value=select.value==='yes'?'no':'yes';
      }));
      const disclosureFeedback=out=>{
        if(out.ok){
          this.renderAll();
          if(out.separated)this.openCharacterProfileModal(ch.id,{keepDisclosure:true,disclosureFeedback:out.msg});
          else reopenProfile({keepDisclosure:true,disclosureFeedback:out.msg});
        }else document.getElementById('profileDisclosureFeedback').textContent=out.msg;
      };
      document.querySelectorAll('#modalSheet [data-career-choice]').forEach(btn=>btn.addEventListener('click',()=>{
        const {careerActor:actor,careerPeer:peer,careerChoice:choice}=btn.dataset;
        if(actor!==ch.id)return;
        const out=window.CareerDisclosure.set(window.GameEngine,actor,peer,choice);
        if(out.ok){
          this.renderAll();
          if(out.separated){
            const person=window.GameEngine.findCharacterTarget(ch.id)?.char;
            if(person)this.openCharacterProfileModal(person,{careerFeedback:out.msg});else this.closeModal();
            this.toast(out.msg,'warn');
          }else reopenProfile({careerFeedback:out.msg});
        }else btn.closest('[data-career-disclosure]').querySelector('[role=status]').textContent=out.msg;
      }));
      document.getElementById('n2RedGoShop')?.addEventListener('click',()=>{
        const n=window.N2;
        if(!n||n.selectedId()||!n.people().some(p=>p.id===ch.id))return;
        n.select(this,ch.id);
        if(n.actor()?.id===ch.id)window.N2Street.shop(this);
      });
      document.getElementById('profileBackgroundSave')?.addEventListener('click',()=>{
        const details=document.getElementById('profileBackground'),eng=window.GameEngine;
        const target=window.RelationshipOrientation.editable(eng,ch.id,modalTargetOpts);
        const result=window.RelationshipBackground.set(eng,target?.char,details.querySelector('[data-background-pref]').value);
        details.querySelector('[role=status]').textContent=result.msg;
        if(result.ok)this.renderAll();
      });
      document.getElementById('profileOrientationSave')?.addEventListener('click',()=>{
        const value=document.getElementById('profileOrientationSelect').value;
        const result=window.RelationshipOrientation.set(window.GameEngine,ch.id,modalTargetOpts,value);
        if(result.ok){this.renderAll();reopenProfile({keepOrientation:true,orientationFeedback:result.msg});}
        else document.getElementById('profileOrientationFeedback').textContent=result.msg;
      });
      document.getElementById('profileConcernSave')?.addEventListener('click',()=>{
        const value=document.getElementById('profileConcernSelect').value;
        disclosureFeedback(disclosureTool.setMode(window.GameEngine,ch.id,value,modalTargetOpts));
      });
      document.querySelectorAll('[data-profile-disclose]').forEach(btn=>btn.addEventListener('click',()=>{
        const n=Number(document.getElementById('profileDisclosureCase').value),item=disclosureOptions.options[n];
        if(item)disclosureFeedback(disclosureTool.disclose(window.GameEngine,ch.id,item.kind,item.incident,btn.dataset.profileDisclose));
      }));
      document.querySelectorAll('[data-disclosure-care]').forEach(btn=>btn.addEventListener('click',()=>
        disclosureFeedback(disclosureTool.offerCare(window.GameEngine,ch.id,btn.dataset.disclosureCare))));
      document.getElementById('profileOpenWillSave')?.addEventListener('click',()=>{
        const select=document.getElementById('profileOpenWillSelect');
        const out=window.HouseholdRelations.setOpenMode(window.GameEngine,ch.id,select.value,modalTargetOpts);
        if(out.ok)this.renderAll();
        document.getElementById('profileOpenWillFeedback').textContent=out.msg;
      });
      document.getElementById('profileBuyTodayPressure')?.addEventListener('click',()=>{
        const out=pressureTool.pay(window.GameEngine,ch.id,modalTargetOpts);
        if(out.ok){
          this.renderAll();
          reopenProfile({pressureFeedback:out.msg,keepDailyProfile:document.getElementById('profilePrivateHistory')?.open});
        }else document.getElementById('profileTodayPressureStatus').textContent=out.msg;
      });

      this.bindWardrobe(ch,modalTargetOpts,isMarried);

      const toggleIntlBtn = document.getElementById('btnProfileTogglePreferIntl');
      if (toggleIntlBtn) {
        toggleIntlBtn.addEventListener('click', () => {
          const res = window.GameEngine.togglePreferIntl(ch.id, modalTargetOpts);
          if (res && res.ok) {
            this.toast(res.msg, 'jade');
            this.renderAll();
            reopenProfile();
          }
        });
      }

      const profileSecretEntries = window.GameEngine.getUnspokenSecretEntries?.(ch) || [];
      const profileSecretPresets = window.GameEngine.getUnspokenSecretPresets?.(ch) || [];
      const profileSecretSet = new Set(profileSecretEntries.map(x => x.text));
      document.querySelectorAll('[data-profile-secret-del]').forEach(btn => btn.addEventListener('click', () => {
        const entry = profileSecretEntries[Number(btn.dataset.profileSecretDel)];
        if (!entry) return;
        const res = window.GameEngine.removeUnspokenSecret(ch.id, entry.text);
        if (res?.ok) { this.renderAll(); reopenProfile({ keepUnspokenSecrets: true, secretFeedback: res.msg }); }
      }));
      document.querySelectorAll('[data-profile-secret-preset]').forEach(btn => btn.addEventListener('click', () => {
        const item = profileSecretPresets[Number(btn.dataset.profileSecretPreset)];
        if (!item) return;
        const res = profileSecretSet.has(item)
          ? window.GameEngine.removeUnspokenSecret(ch.id, item)
          : window.GameEngine.addUnspokenSecret(ch.id, item, 'auto');
        if (res?.ok) { this.renderAll(); reopenProfile({ keepUnspokenSecrets: true, secretFeedback: res.msg }); }
      }));
      document.getElementById('profileSecretCustomForm')?.addEventListener('submit', ev => {
        ev.preventDefault();
        const inp = document.getElementById('profileSecretCustomInput');
        const eff = document.getElementById('profileSecretEffectSelect')?.value || 'auto';
        const res = window.GameEngine.addUnspokenSecret(ch.id, inp?.value, eff);
        if (res?.ok) { this.renderAll(); reopenProfile({ keepUnspokenSecrets: true, secretFeedback: res.msg }); }
        else reopenProfile({ keepUnspokenSecrets: true, secretFeedback: res?.msg || '添加失败' });
      });

      const confirmAnonymous=document.getElementById('profileConfirmAnonymousPregnancy');
      const showAnonymousReply=out=>{
        const ledger=window.AnonymousLedger;
        document.getElementById('profileAskAnonymousReply').textContent=out.msg;
        if(!out.ok)return;
        if(confirmAnonymous)confirmAnonymous.disabled=!out.preview&&out.answer===true;
        document.getElementById('profileAnonymousReply').textContent=out.preview?'愿意 · 待记录':ledger.replyText(out.answer);
        const select=document.getElementById('profileAnonymousPregnancyVote');
        if(select&&!out.preview)select.value=out.answer?'yes':'no';
        if(out.changed)this.renderAll();
      };
      document.getElementById('profileAskAnonymousPregnancy')?.addEventListener('click',()=>
        showAnonymousReply(window.AnonymousLedger.askPregnancy(window.GameEngine,ch.id)));
      confirmAnonymous?.addEventListener('click',()=>
        showAnonymousReply(window.AnonymousLedger.recordOwnPregnancyConsent(window.GameEngine,ch.id)));
      document.getElementById('profileAnonymousVoteSave')?.addEventListener('click',()=>{
        const v=document.getElementById('profileAnonymousPregnancyVote').value;
        const ok=window.AnonymousLedger.setPreference(window.GameEngine,ch.id,v==='ask'?null:v==='yes');
        if(ok){
          const reply=document.getElementById('profileAnonymousReply');
          if(reply)reply.textContent=window.AnonymousLedger.replyText(window.AnonymousLedger.preference(ch));
          if(confirmAnonymous)confirmAnonymous.disabled=v==='yes';
          if(opts.fromAnonymous&&this.activeTab==='manage'&&this.manageSubTab==='anonymous')this.renderManage();
        }
        document.getElementById('profileAnonymousVoteFeedback').textContent=ok?'已记录本人答复，仅用于匿名者台账。':'当前无法记录该人物的答复。';
      });
      document.getElementById('profilePrivateSave')?.addEventListener('click',()=>{
        const res=privateHistory.update(window.GameEngine,ch.id,modalTargetOpts,{
          status:document.getElementById('profilePrivateHistorySelect').value,
          prefer:document.getElementById('profilePrivatePreference').checked
        });
        if(res.ok){
          document.getElementById('profilePrivateStatus').textContent=privateHistory.label(ch);
          this.renderAll();
        }
        document.getElementById('profilePrivateFeedback').textContent=res.msg;
      });

      const intimacyBox=document.getElementById('profileSpouseIntimacy');
      if(intimacyBox){
        const engine=window.GameEngine,game=window.SpouseIntimacy;
        const finish=out=>{
          if(!out.ok){intimacyBox.querySelector('[role=status]').textContent=out.msg;return;}
          this.renderAll();
          if(out.divorced){
            this.toast(out.msg,'warn');
            this.openCharacterProfileModal(ch.id,{keepPersonalDetails:true});
          }else reopenProfile({spouseIntimacyFeedback:out.msg,keepSpouseIntimacy:true});
        };
        intimacyBox.querySelector('select')?.addEventListener('change',ev=>finish(game.prefer(engine,marriedRec.id,ch.id,ev.target.value)));
        const pair=[marriedRec.male,marriedRec.female],confirm=intimacyBox.querySelector('[data-m398-spouse-consent]');
        window.M386ExperienceDetails?.bindActivity(intimacyBox,()=>{
          confirm.hidden=!window.M386ExperienceDetails.activitySelection(intimacyBox).length;
          for(const box of confirm.querySelectorAll('input'))box.checked=false;
        });
        intimacyBox.querySelectorAll('[data-spouse-intimacy]').forEach(btn=>btn.addEventListener('click',()=>{
          const ids=[...intimacyBox.querySelectorAll('[data-intimacy-pregnancy]:checked')].map(el=>el.dataset.intimacyPregnancy);
          if(confirm&&!confirm.hidden&&confirm.querySelector('input:not(:checked)')){
            intimacyBox.querySelector('[role=status]').textContent='请双方分别确认本次分类。';return;
          }
          finish(window.M386ExperienceDetails.withActivity(engine,pair,intimacyBox,()=>
            game.act(engine,marriedRec.id,ch.id,btn.dataset.spouseIntimacy,{pregnancyIds:ids})));
        }));
        intimacyBox.querySelector('#profileSpouseIntimacyConflict')?.addEventListener('click',()=>finish(game.conflict(engine,marriedRec.id,ch.id)));
      }
      const dailyConsent=document.getElementById('profileDailyConfirm');
      const dailyTopics=[...document.querySelectorAll('[data-profile-daily-topic]')];
      const showDaily=out=>{
        if(out.ok){
          this.renderAll();
          reopenProfile({dailyFeedback:out.msg,keepDailyProfile:true});
        }else{
          const feedback=document.getElementById('profileDailyFeedback');
          if(feedback)feedback.textContent=out.msg;
        }
      };
      dailyConsent?.addEventListener('change',()=>dailyTopics.forEach(btn=>{btn.disabled=!dailyConsent.checked;}));
      dailyTopics.forEach(btn=>btn.addEventListener('click',()=>showDaily(window.PrivatePartnerDaily.talk(window.GameEngine,ch.id,btn.dataset.profileDailyTopic,{confirmed:dailyConsent.checked}))));
      document.querySelectorAll('[data-profile-daily-person]').forEach(btn=>btn.addEventListener('click',()=>
        showDaily(window.PrivatePartnerDaily.decide(window.GameEngine,ch.id,btn.dataset.profileDailyPerson,btn.dataset.profileDailyWilling==='yes',{selfRelief:btn.dataset.profileDailyRelief==='yes'}))));
      document.getElementById('profilePrivateInvite')?.addEventListener('click',()=>{
        const res=window.CountyChronicle.invitePrivateStory(window.GameEngine,(marriedRec||datingRec).id,Boolean(marriedRec));
        if(res.ok){this.closeModal();this.countyFilter='intimacy';this.showCountyTab('inbox');}
        else document.getElementById('profilePrivateFeedback').textContent=res.msg;
      });

      const toggleNoExBtn = document.getElementById('btnProfileToggleNoEx');
      if (toggleNoExBtn) {
        toggleNoExBtn.addEventListener('click', () => {
          const res = window.GameEngine.togglePreferNoEx(ch.id, modalTargetOpts);
          if (res && res.ok) {
            this.toast(res.msg, 'jade');
            this.renderAll();
            reopenProfile();
          }
        });
      }

      const changeEduBtn = document.getElementById('btnProfileChangeEdu');
      if (changeEduBtn) {
        changeEduBtn.addEventListener('click', () => {
          const sel = document.getElementById('profileEduSelect');
          if (!sel || !sel.value) return;
          if (sel.value === (ch.edu || '高中')) {
            this.toast(`当前学历已是「${ch.edu || '高中'}」，请选择其他学历`, 'warn');
            return;
          }
          const res = window.GameEngine.changeCharacterEducation(ch.id, sel.value, modalTargetOpts);
          if (!res.ok) {
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('match');
          this.toast(res.msg, 'gold');
          this.renderAll();
          reopenProfile({ lastJobReaction: res.partnerReaction || null,keepAttributeEditor:document.getElementById('profileAttributeEditor')?.open });
        });
      }

      const teaBtn = document.getElementById('btnProfileTea');
      if (teaBtn) {
        teaBtn.addEventListener('click', () => {
          this.closeModal();
          window.AudioSys.play('tea');
          this.openEncounter({ type: 'member_visit', char: ch, x: 156, y: 120 });
        });
      }

      const refundBtn = document.getElementById('btnProfileRefund');
      if (refundBtn) {
        refundBtn.addEventListener('click', () => {
          this.openRefundModal(ch.id);
        });
      }

      const cheerBtn = document.getElementById('btnProfileCheer');
      if (cheerBtn) {
        cheerBtn.addEventListener('click', () => {
          const res = window.GameEngine.cheerMember(ch.id);
          this.toast(res.msg, res.ok ? 'jade' : 'warn');
          this.renderAll();
          if (res.ok) reopenProfile();
        });
      }

      // modalTargetOpts 已在上方统一构造（兼容单身/朋友/交往/已婚）

      document.querySelectorAll('[data-use-prop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const traitSel = document.getElementById('profileTargetTrait');
          const targetTrait = traitSel && traitSel.value ? traitSel.value : null;
          const res = window.GameEngine.useShopProp(ch.id, btn.dataset.useProp, Object.assign({}, modalTargetOpts, {targetTrait}));
          if (!res.ok) {
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          const reactionTier = res.partnerReaction ? res.partnerReaction.tier : '';
          const isNeg = reactionTier === 'crisis' || reactionTier === 'anxious';
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play(isNeg ? 'warn' : 'match');
          this.toast(res.msg, isNeg ? 'warn' : 'gold');
          this.renderAll();
          reopenProfile({ lastJobReaction: res.partnerReaction || null,keepAttributeEditor:document.getElementById('profileAttributeEditor')?.open });
        });
      });

      const referJobBtn = document.getElementById('btnProfileReferJob');
      if (referJobBtn) {
        referJobBtn.addEventListener('click', () => {
          const sel = document.getElementById('profileCareerSelect');
          if (!sel || !sel.value) return;
          if (sel.value === ch.job) {
            this.toast(`当前已是「${ch.job}」，请选择其他职业`, 'warn');
            return;
          }
          const res = window.GameEngine.referCharacterJob(ch.id, sel.value, modalTargetOpts);
          if (!res.ok) {
            if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          if (window.AudioSys && window.AudioSys.play) window.AudioSys.play('match');
          this.toast(res.msg, 'gold');
          this.renderAll();
          reopenProfile({keepAttributeEditor:document.getElementById('profileAttributeEditor')?.open});
        });
      }
    },

    openRefundModal(charId) {
      const s = window.GameEngine.state;
      const ch = s.members.find(m => m.id === charId);
      if (!ch) return;
      const baseFee = (typeof ch.paidRegFee === 'number' && ch.paidRegFee > 0) ? ch.paidRegFee : (s.regFee || 99);
      const partialFee = Math.round(baseFee * 0.6);
      const mLabel = window.GameEngine.formatMarriageCount(ch, false);

      this.openModal(`
        <h2 class="section-heading">💸 会员退费退会办理</h2>
        <p class="advice-line" style="margin-bottom:10px;">
          会员：<strong>${ch.name}</strong>（${ch.age}岁 · ${ch.job} · <span class="marriage-badge ${(ch.marriageCount || 0) === 0 ? 'is-unmarried' : ''}">${mLabel}</span>）<br>
          建档登记费：<strong>¥${baseFee}</strong> · 当前店内现金：<strong>¥${s.money.toLocaleString()}</strong>
        </p>
        <p class="item-desc" style="margin-bottom:14px;">退费后该会员将从在库名单移除并清理牵线记录，请选择退费方案：</p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
          <button type="button" class="btn-primary" id="btnRefundFull">
            全额体面退费（退 ¥${baseFee} · 良心+3、靠谱+2）
          </button>
          <button type="button" class="btn-subtle" id="btnRefundPartial">
            协商折算退费 60%（退 ¥${partialFee} · 靠谱-1）
          </button>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn-subtle" id="btnCancelRefund">暂不退费</button>
        </div>
      `);

      document.getElementById('btnCancelRefund').addEventListener('click', () => this.closeModal());
      document.getElementById('btnRefundFull').addEventListener('click', () => {
        const res = window.GameEngine.refundMember(charId, 'full');
        if (!res.ok) {
          window.AudioSys.play('warn');
          this.toast(res.msg, 'warn');
          return;
        }
        this.closeModal();
        window.AudioSys.play('tea');
        this.toast(res.msg, 'jade');
        this.renderAll();
      });
      document.getElementById('btnRefundPartial').addEventListener('click', () => {
        const res = window.GameEngine.refundMember(charId, 'partial');
        if (!res.ok) {
          window.AudioSys.play('warn');
          this.toast(res.msg, 'warn');
          return;
        }
        this.closeModal();
        window.AudioSys.play('click');
        this.toast(res.msg, 'gold');
        this.renderAll();
      });
    },

    openArchiveConfirmModal(marriageId) {
      const m = window.GameEngine.state.marriages.find(x => x.id === marriageId);
      if (!m) return;
      if(window.GameEngine.marriageArchiveBlockedByPregnancy(m)){
        this.toast('该家庭仍有进行中的孕期，暂不能归档。','warn');return;
      }
      this.openModal(`
        <h2 class="section-heading">📦 确认归档封存该家庭？</h2>
        <p class="advice-line" style="margin-bottom:14px;">
          归档 <strong>${m.male.name} & ${m.female.name}</strong>（当前满意度 ${m.satisfaction}/100）后，该家庭将从回访墙移除并封存，<strong>之后无法再查看详情、回访或操作</strong>，仅在页面顶部保留累计统计数据。
        </p>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="btn-subtle" id="btnCancelArchive">再想想</button>
          <button type="button" class="btn-primary" id="btnConfirmArchive">确认归档</button>
        </div>
      `);
      document.getElementById('btnCancelArchive').addEventListener('click', () => this.closeModal());
      document.getElementById('btnConfirmArchive').addEventListener('click', () => {
        const res = window.GameEngine.archiveMarriage(marriageId);
        this.selectedMarriageIds = (this.selectedMarriageIds || []).filter(id => id !== marriageId);
        this.closeModal();
        this.toast(res.msg, res.ok ? 'jade' : 'warn');
        this.renderAll();
      });
    },

    openBatchArchiveConfirmModal(marriageIds) {
      const eng=window.GameEngine,{ready:targets,skippedPregnancies}=eng.marriageArchivePlan(marriageIds);
      const skipped=skippedPregnancies.length;
      if (!targets.length) {
        this.toast(skipped?`已跳过 ${skipped} 户有孕期的家庭，未归档任何家庭。`:'请先勾选至少一对在访家庭','warn');
        return;
      }
      const preview = targets.slice(0, 6).map(m => `${m.male.name} & ${m.female.name}（满意度 ${m.satisfaction}）`).join('、')
        + (targets.length > 6 ? ` 等共 ${targets.length} 户` : '');
      this.openModal(`
        <h2 class="section-heading">📦 确认批量归档封存 ${targets.length} 户家庭？</h2>
        <p class="advice-line" style="margin-bottom:10px;">
          即将封存以下 <strong>${targets.length}</strong> 户家庭：${preview}。
        </p>
        ${skipped?`<p class="county-plan" id="batchArchivePregnancySkip">默认跳过有孕期的 ${skipped} 户（含第三者孕期）。</p>`:''}
        <p class="item-desc" style="margin-bottom:14px;color:var(--text-muted);">
          批量归档后，所选家庭将从回访墙移除并计入顶部「已归档统计」，<strong>封存操作不可撤销</strong>；未勾选的家庭不受任何影响。
        </p>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="btn-subtle" id="btnCancelBatchArchive">再想想</button>
          <button type="button" class="btn-primary" id="btnConfirmBatchArchive">确认批量归档 (${targets.length})</button>
        </div>
      `);
      document.getElementById('btnCancelBatchArchive').addEventListener('click', () => this.closeModal());
      document.getElementById('btnConfirmBatchArchive').addEventListener('click', () => {
        // Pass the original selection so execution can report skipped cases, rechecking each one.
        const stillAllowed=new Set(targets.map(x=>x.id));
        const newlyKnown=eng.marriageArchivePlan(marriageIds);
        const toCheck=[...stillAllowed,...newlyKnown.skippedPregnancies.map(m=>m.id)];
        const res=eng.batchArchiveMarriages(toCheck);
        if(skipped&&res.skippedCount<skipped)res.msg+=`另有孕期状态变化的家庭未纳入本次归档。`;
        if (res.ok) {
          this.selectedMarriageIds = [];
          this.marriageBatchMode = false;
        }
        this.closeModal();
        this.toast(res.msg, res.ok ? 'jade' : 'warn');
        this.renderAll();
      });
    },

    renderDivorceCustody(m) {
      const e=window.GameEngine,rows=window.ChildCustody.choices(e,m);
      if(!rows.length)return '';
      return `<section class="family-child-controls county-plan" id="divorceCustody">
        <h3>离婚后跟谁生活</h3>
        <p class="item-desc">每位未独立的未成年子女都可分别安排。再婚时随指定照护方进入新家庭，亲生父母记录不变。</p>
        ${rows.map(({key,child,defaultId})=>`<label class="family-activity-picker">
          <span>${this.escapeAttr(child.nickname||'子女')} · ${e.formatChildAge(e.getChildAgeMonths(child))}</span>
          <select data-custody-key="${this.escapeAttr(key)}">${[m.male,m.female].map(p=>`
            <option value="${this.escapeAttr(p.id)}" ${p.id===defaultId?'selected':''}>跟随 ${this.escapeAttr(p.name)}</option>
          `).join('')}</select>
        </label>`).join('')}
      </section>`;
    },

    readDivorceCustody() {
      return Object.fromEntries([...document.querySelectorAll('#divorceCustody [data-custody-key]')].map(el=>[el.dataset.custodyKey,el.value]));
    },

    openAdviseDivorceModal(marriageId,{exposedRowId,onCancel,onConfirm}={}) {
      const m = window.GameEngine.state.marriages.find(x => x.id === marriageId);
      if (!m) return;
      const impactHint = m.satisfaction < 45
        ? '该家庭目前满意度偏低（<45），体面劝离及时止损会获得街坊理解（良心+2、靠谱+1）。'
        : (m.satisfaction >= 65
          ? '注意：该家庭目前满意度较高（≥65），贸然劝离会引发街坊非议（良心-4、靠谱-3）。'
          : '该家庭处于磨合期，协议离婚会产生轻微口碑波动（良心-1）。');
      this.openModal(`
        <h2 class="section-heading">💔 确认劝离这对夫妻？</h2>
        <p class="advice-line" style="margin-bottom:10px;">
          劝离 <strong>${m.male.name} & ${m.female.name}</strong>（当前满意度 ${m.satisfaction}/100）后，两人将解除婚姻关系并<strong>双双重新回到单身会员库</strong>，婚史次数各自累加（可重新在牵线板配对）。
        </p>
        <p class="item-desc" style="margin-bottom:14px;color:var(--accent-red);">${impactHint}</p>
        ${this.renderDivorceCustody(m)}
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="btn-subtle" id="btnCancelDivorce">取消</button>
          <button type="button" class="btn-primary" style="background:var(--accent-red);" id="btnConfirmDivorce">确认劝离</button>
        </div>
      `, '', {locked:Boolean(onConfirm)});
      document.getElementById('btnCancelDivorce').addEventListener('click', () => onCancel?onCancel():this.closeModal());
      document.getElementById('btnConfirmDivorce').addEventListener('click', () => {
        const custody=this.readDivorceCustody();
        const r=onConfirm?onConfirm(custody):window.GameEngine.adviseDivorce(marriageId,{exposedRowId,custody});
        if(!r.ok){this.toast(r.msg||'无法执行离婚，请重新确认。','warn');return;}
        this.closeModal();window.AudioSys.play('warn');
        this.toast(r.msg||r.divorceMsg||r.note, 'gold');
        this.renderAll();
      });
    },

    openDateTheaterModal(maleId, femaleId, spotId) {
      const prep = window.GameEngine.prepareDateTheater(maleId, femaleId, spotId);
      if (!prep.ok) {
        window.AudioSys.play('warn');
        this.toast(prep.msg, 'warn');
        return;
      }

      window.AudioSys.play('tea');
      const { male, female, spot, vignette } = prep;

      this.openModal(`
        <h2 class="section-heading">约会支招小剧场 · ${spot.name}</h2>
        <p class="item-desc">${spot.desc}（确认后收约见费 ¥${prep.serviceFee}，场地花费 ¥${prep.actualCost}；走完小剧场计入经营目标）</p>

        <div class="theater-portraits">
          <div class="theater-card">${window.PortraitEngine.renderPortraitSVG(male, { mood: 'calm' })}</div>
          <div class="theater-center-note">
            <p class="item-title" style="margin-bottom:6px;">突发场面：${vignette.title}</p>
            <p class="encounter-speech">${vignette.prompt}</p>
          </div>
          <div class="theater-card">${window.PortraitEngine.renderPortraitSVG(female, { mood: 'calm' })}</div>
        </div>

        <p class="item-title">红娘现场/微信支招（选一项决定本次约会走向）：</p>
        <div class="choice-stack" id="dateChoiceStack">
          ${vignette.choices.map((c, idx) => `
            <button type="button" class="choice-option" data-cidx="${idx}" ${prep.actualCost+(c.cost||0)>window.GameEngine.state.money+prep.serviceFee?'disabled':''}>
              ${c.label}${c.cost ? '（事务所贴补 ¥' + c.cost + '）' : ''}
            </button>
          `).join('')}
        </div>
        <button type="button" class="btn-subtle" id="cancelDateTheater">取消，不收费</button>
      `, '', { locked: true });
      document.getElementById('cancelDateTheater').addEventListener('click',()=>this.closeModal());
      let submitted=false;

      document.querySelectorAll('#dateChoiceStack [data-cidx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if(submitted)return;
          const stack=btn.closest('#dateChoiceStack');
          submitted=true;
          const res = window.GameEngine.commitDateTheater(male.id, female.id, spot.id, vignette.id, Number(btn.dataset.cidx));
          if(!res.ok){submitted=false;this.toast(res.msg,'warn');return;}
          const show=()=>{
          window.AudioSys.play(res.bonusGain >= 7 ? 'match' : 'tea');
          const pAfter = res.updatedPair;
          this.openModal(`
            <h2 class="section-heading">${res.tierLabel}</h2>
            <div class="theater-portraits">
              <div class="theater-card">${window.PortraitEngine.renderPortraitSVG(pAfter.male, { mood: pAfter.maleView.mood })}</div>
              <div class="theater-center-note">
                <p class="encounter-speech">${res.journalNote}</p>
                ${res.dateEvent ? `
                  <div class="visit-event-card is-bonus" style="margin-top:8px;text-align:left;">
                    ${window.EventArt ? window.EventArt.renderBanner(res.dateEvent.artMood || 'warm_anniversary') : ''}
                    <div class="visit-event-title" style="margin-top:6px;">🎭 约会随机插曲 · ${this.escapeAttr(res.dateEvent.title)}</div>
                    <p class="visit-event-desc">${this.escapeAttr(res.dateEvent.desc)}</p>
                    ${res.dateEvent.effectText ? `<div class="visit-event-effect">${this.escapeAttr(res.dateEvent.effectText)}</div>` : ''}
                  </div>
                ` : ''}
                <p class="item-desc" style="margin-top:8px;">
                  当前接受度：${pAfter.male.name} ${pAfter.maleView.total}分 / ${pAfter.female.name} ${pAfter.femaleView.total}分
                </p>
              </div>
              <div class="theater-card">${window.PortraitEngine.renderPortraitSVG(pAfter.female, { mood: pAfter.femaleView.mood })}</div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
              <button type="button" class="btn-primary" id="closeDateResultBtn">记入红娘手账</button>
            </div>
          `);
          document.getElementById('closeDateResultBtn').addEventListener('click', () => {
            this.closeModal();
            this.renderAll();
          });
          };
          if(stack?.isConnected)show();
          else this.pendingDateReport=show;
        });
      });
    },

    openWeddingCertificateModal(marriage, totalEarned, isForced) {
      const mood = isForced ? 'forced' : 'heart';
      this.openModal(`
        <h2 class="section-heading" style="color:var(--accent-red);font-size:1.35rem;">
          ${isForced ? '勉强成婚手记 · 强扭红绳' : '临江良缘喜报 · 佳偶天成'}
        </h2>
        <p class="item-desc">证婚日期：${marriage.marriedDate} · 入账谢媒红包与返佣共 <strong>+¥${totalEarned.toLocaleString()}</strong></p>

        <div class="theater-portraits">
          <div class="theater-card">${window.PortraitEngine.renderPortraitSVG(marriage.male, { mood, ignoreDivorce: true })}</div>
          <div class="theater-center-note" style="text-align:center;">
            <div style="font-family:var(--font-serif);font-size:2.2rem;color:var(--accent-red);font-weight:900;">
              ${isForced ? '勉 强' : '囍'}
            </div>
            <p class="item-title">${marriage.male.name} & ${marriage.female.name}</p>
            <p class="item-desc">初始婚姻满意度：${marriage.satisfaction}/100</p>
          </div>
          <div class="theater-card">${window.PortraitEngine.renderPortraitSVG(marriage.female, { mood, ignoreDivorce: true })}</div>
        </div>

        <p class="advice-line">
          ${isForced
            ? '红娘手账：「这单靠外力硬凑成了，两人拍结婚照时笑得都有些勉强。接下来几个月可得在【婚后与口碑】里多帮他们捂热感情，否则一旦闹崩离婚，口碑和谢媒费都要遭反噬……」'
            : '红娘手账：「看着他们眉眼带笑发喜糖的样子，老街街坊都跟着沾了喜气，口碑涟漪正在县城传开！」'}
        </p>

        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn-primary" id="btnCertDone">收下喜糖与红包</button>
        </div>
      `, 'certificate-theme');

      document.getElementById('btnCertDone').addEventListener('click', () => this.closeModal());
    },

    getEventBody(ev) {
      if (!ev || typeof ev !== 'object') return '事件详情加载中，请根据当下情况做出选择。';
      const txt = ev.desc || ev.prompt || ev.body || ev.text || ev.content || ev.summary || '';
      return String(txt).trim() || (ev.title ? `关于「${ev.title}」，当事人正等着红娘拿个主意。` : '请根据当下情况做出选择。');
    },

    renderEventCategoryBadge(ev) {
      const cats = (window.GAME_CONFIG && window.GAME_CONFIG.EVENT_CATEGORIES) || {};
      const meta = ev && ev.category ? cats[ev.category] : null;
      if (!meta) return '';
      return `<span class="event-cat-pill" style="background:${meta.color};">${meta.icon} ${meta.label}</span>`;
    },

    formatDeltaPills(deltas) {
      if (!deltas || typeof deltas !== 'object') return [];
      const pills = [];
      const pushNum = (label, val, unit = '') => {
        if (!val) return;
        const sign = val > 0 ? '+' : '';
        pills.push({ text: `${label} ${sign}${unit}${val}`, pos: val > 0 });
      };
      if (deltas.sat) pushNum('满意', deltas.sat);
      if (deltas.comp) pushNum('契合', deltas.comp);
      if (deltas.pat) pushNum('忍耐', deltas.pat);
      if (deltas.money) {
        pills.push({ text: `现金 ${deltas.money > 0 ? '+¥' + deltas.money : '-¥' + Math.abs(deltas.money)}`, pos: deltas.money > 0 });
      }
      const repNames = { reliable: '靠谱', conscience: '良心', prestige: '排面', discreet: '嘴严', success: '成单口碑' };
      if (deltas.rep && typeof deltas.rep === 'object') {
        Object.entries(deltas.rep).forEach(([k, v]) => pushNum(repNames[k] || k, v));
      }
      const skNames = { affinity: '亲和', insight: '眼力', eloquence: '口才', planning: '筹划' };
      if (deltas.skill && typeof deltas.skill === 'object') {
        Object.entries(deltas.skill).forEach(([k, v]) => pushNum(skNames[k] || k, v));
      }
      return pills;
    },

    renderWeeklyGoalStrip() {
      if (!window.GameEngine || !window.GameEngine.getWeeklyGoalsSummary) return '';
      const sum = window.GameEngine.getWeeklyGoalsSummary();
      if (!sum || !Array.isArray(sum.items)) return '';
      return `
        <section class="weekly-goal-strip task-list-panel" aria-label="每周经营目标">
          <div class="weekly-goal-head">
            ${this.taskListHeading(`第 ${sum.week} 周经营目标`, `${sum.doneCount}/${sum.totalCount}`, `已完成 ${sum.doneCount} 项，共 ${sum.totalCount} 项`)}
            ${sum.matchStreak > 0
              ? `<span class="streak-badge">🔥 黄金红娘连胜 ×${sum.matchStreak}</span>`
              : `<span class="weekly-goal-sub">无强扭连胜可获额外喜钱加成</span>`}
          </div>
          <div class="weekly-goal-list">
            ${sum.items.map(g => `
              <div class="goal-pill task-list-row ${g.done ? 'is-done' : ''}" data-weekly-goal="${g.id}" title="达成奖励：${g.rewardText}">
                <span class="goal-pill-name">${g.done ? '✓ ' : ''}${g.label}</span>
                <span class="goal-pill-prog task-list-status ${g.done?'tone-jade':''}">${g.progress}/${g.target}</span>
              </div>
            `).join('')}
          </div>
        </section>
      `;
    },

    openMarriageEventModal(marriage, event) {
      if (!marriage || !event) return;
      window.AudioSys.play('bell');
      const artHtml = window.EventArt ? window.EventArt.renderBanner(event) : '';
      const catBadge = this.renderEventCategoryBadge(event);
      const cats = (window.GAME_CONFIG && window.GAME_CONFIG.EVENT_CATEGORIES) || {};
      const catMeta = event.category ? cats[event.category] : null;
      const headerLabel = event.isAffairCrisis
        ? (event.isTwist ? '暖心反转来电' : '紧急情感风波')
        : (event.requireChildren ? '育儿喜事来电' : (catMeta ? `${catMeta.label}来电` : '婚后回访来电'));
      const bodyText = this.getEventBody(event);
      const choices = Array.isArray(event.choices) && event.choices.length > 0
        ? event.choices
        : [{ label: '记下情况，安抚小两口继续好好过日子', cost: 0, satDelta: 2, note: '情绪安抚下来，家里恢复了平静。' }];
      this.openModal(`
        ${artHtml}
        <div class="event-title-row">
          ${catBadge}
          <h2 class="section-heading" style="margin:0;">${headerLabel} · ${event.title || '婚后突发事件'}</h2>
        </div>
        <p class="item-desc">${marriage.male.name} 与 ${marriage.female.name}（当前满意度 ${marriage.satisfaction}/100）</p>
        <p class="encounter-speech" style="margin:12px 0;">${bodyText}</p>
        <div class="choice-stack" id="marEvChoices">
          ${choices.map((c, idx) => `
            <button type="button" class="choice-option ${c.triggerDivorce ? 'is-danger-choice' : ''}" data-midx="${idx}">
              ${c.label}${c.cost && !String(c.label).includes('¥') ? '（花费 ¥' + c.cost + '）' : ''}
            </button>
          `).join('')}
        </div>
      `, '', { locked: true });

      document.querySelectorAll('#marEvChoices [data-midx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx=Number(btn.dataset.midx);
          if(choices[idx]?.triggerDivorce&&window.ChildCustody.choices(window.GameEngine,marriage).length){
            this.openAdviseDivorceModal(marriage.id,{onCancel:()=>this.openMarriageEventModal(marriage,event),
              onConfirm:custody=>window.GameEngine.resolveMarriageEvent(marriage.id,event.id,idx,{custody})});
            return;
          }
          const res = window.GameEngine.resolveMarriageEvent(marriage.id, event.id, idx);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg || '账面资金不足', 'warn');
            return;
          }
          this.closeModal();
          if (res.divorced) {
            this.toast(`${res.note}（双方已重新归入会员档案册）`, 'warn');
          } else {
            this.toastWithDeltas(`${res.note}（当前满意度 ${res.satisfaction}）`, res.deltas, 'jade');
          }
          this.renderAll();
        });
      });
    },

    openHiddenIdentityModal(char, event) {
      if (!char || !event) return;
      window.AudioSys.play('bell');
      const artHtml = window.EventArt ? window.EventArt.renderBanner('hidden_identity', `隐藏身份 · ${event.badge}`) : '';
      this.openModal(`
        ${artHtml}
        <h2 class="section-heading">${event.title}</h2>
        <p class="item-desc">当事人：<strong>${char.name}</strong>（${char.age}岁 · ${char.job}）</p>
        <p class="encounter-speech" style="margin:12px 0;">${this.getEventBody(event)}</p>
        <div class="choice-stack" id="hidIdChoices">
          ${event.choices.map((c, idx) => `
            <button type="button" class="choice-option" data-hidx="${idx}">${c.label}</button>
          `).join('')}
        </div>
      `, '', { locked: true });

      document.querySelectorAll('#hidIdChoices [data-hidx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.resolveHiddenIdentity(char.id, event.id, Number(btn.dataset.hidx));
          this.closeModal();
          if (res.ok) {
            window.AudioSys.play('match');
            this.toast(`🔍 【${res.badge}】${res.note}`, 'gold');
          }
          this.renderAll();
        });
      });
    },

    openBirthCelebrationModal(marriage, child, nthLabel) {
      if (!marriage || !child) return;
      window.AudioSys.play('match');
      const artHtml = window.EventArt ? window.EventArt.renderBanner('birth_joy', `添丁之喜 · ${nthLabel}「${child.nickname}」`) : '';
      this.openModal(`
        ${artHtml}
        <h2 class="section-heading">🎉 添丁之喜 · ${marriage.male.name} & ${marriage.female.name}</h2>
        <p class="encounter-speech" style="margin:10px 0;">喜讯传遍临江老街！${marriage.male.name} 与 ${marriage.female.name} 平安迎来${nthLabel}${child.gender === 'm' ? '大胖小子' : '贴心小棉袄'}，乳名<strong>「${child.nickname}」</strong>，目前家里共有 ${marriage.children.length} 个宝宝！</p>
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px;">
          <button type="button" class="btn-subtle" id="btnBirthGiftNow">🎁 当场送满月贺礼 (-¥60)</button>
          <button type="button" class="btn-primary" id="btnBirthClose">收下喜糖</button>
        </div>
      `);
      const giftBtn = document.getElementById('btnBirthGiftNow');
      if (giftBtn) {
        giftBtn.addEventListener('click', () => {
          const res = window.GameEngine.sendBabyGift(marriage.id);
          this.toast(res.msg, res.ok ? 'gold' : 'warn');
          this.closeModal();
          this.renderAll();
        });
      }
      const closeBtn = document.getElementById('btnBirthClose');
      if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());
    },

    openSecretEruptionModal(marriage, secret, trait) {
      if (!marriage || !secret) return;
      window.AudioSys.play('warn');
      const tName = trait ? trait.name : '婚前隐瞒心事';
      const tDesc = trait ? (trait.desc || '') : '';
      const artHtml = window.EventArt ? window.EventArt.renderBanner('hidden_identity', `婚后心事爆雷 · ${tName}`) : '';
      this.openModal(`
        ${artHtml}
        <h2 class="section-heading" style="color:var(--accent-red);">⚠ 婚后心事爆雷 · ${tName}</h2>
        <p class="item-desc">${marriage.male.name} 与 ${marriage.female.name}（当前满意度 ${marriage.satisfaction}/100）</p>
        <p class="encounter-speech" style="margin:12px 0;">婚前未能看茶解锁的<strong>${secret.name}</strong>隐藏心事<strong>「${tName}」</strong>（${tDesc}）在婚后柴米油盐里彻底暴露！另一方深感被蒙在鼓里，夫妻感情亮起红灯，甚至动了离婚念头。</p>
        <div class="choice-stack" id="secEruptChoices">
          <button type="button" class="choice-option" data-sidx="0">坦诚约谈 · 陪小两口共担风波（花费 ¥80，保住婚姻微损满意度）</button>
          <button type="button" class="choice-option" data-sidx="1">暂时掩盖 · 劝双方先忍一忍（免费，但满意度 -18 且暗留裂痕）</button>
          <button type="button" class="choice-option is-danger-choice" data-sidx="2">心结难解 · 协助双方体面分开（劝离婚，双方重回会员册）</button>
        </div>
      `, '', { locked: true });

      document.querySelectorAll('#secEruptChoices [data-sidx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx=Number(btn.dataset.sidx);
          if(idx===2&&window.ChildCustody.choices(window.GameEngine,marriage).length){
            this.openAdviseDivorceModal(marriage.id,{onCancel:()=>this.openSecretEruptionModal(marriage,secret,trait),
              onConfirm:custody=>window.GameEngine.resolveSecretEruption(marriage.id,secret.memberId,idx,{custody})});
            return;
          }
          const res = window.GameEngine.resolveSecretEruption(marriage.id, secret.memberId, idx);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg || '账面资金不足', 'warn');
            return;
          }
          this.closeModal();
          this.toast(res.note, res.divorced ? 'warn' : 'jade');
          this.renderAll();
        });
      });
    },

    queueRelationshipResult(type, data) {
      const pair = type === 'dating_breakup' ? data.dating : data.marriage;
      const people = [pair?.male, pair?.female];
      if (people.some(p=>!p?.id)) return;
      const actor = window.N2?.selectedId() || '';
      if (actor && !people.some(p=>p.id===actor)) return;
      const state = window.GameEngine.state;
      const queue = this._relationshipResults ||= [];
      if (queue.some(item=>item.state===state&&item.actor===actor&&item.type===type&&item.data===data)) return;
      queue.push({type,data,actor,state,names:people.map(p=>p.name||'未具名')});
      this.scheduleRelationshipResult();
    },

    scheduleRelationshipResult() {
      if (this._relationshipResultFrame || !this._relationshipResults?.length) return;
      // Caller may still close or re-render its confirmation panel after a successful engine action.
      this._relationshipResultFrame = requestAnimationFrame(()=>{
        this._relationshipResultFrame = 0;
        const actor = window.N2?.selectedId() || '';
        this._relationshipResults = this._relationshipResults.filter(item=>item.state===window.GameEngine.state&&item.actor===actor);
        const overlay = document.getElementById('modalOverlay');
        if (!overlay?.classList.contains('is-hidden') && (this.modalLocked||
          document.querySelector('#relationshipEndResult,#btnDivorceAck,#closeDateResultBtn'))) return;
        const item = this._relationshipResults.shift();
        if (!item) return;
        if (item.type==='divorce_return'&&!actor) {
          window.AudioSys?.play?.('warn');
          this.world?.triggerRipple?.('shop',false);
          this.openDivorceReturnModal(item.data.marriage,item.data.refund,item.data.dating);
          return;
        }
        this.openRelationshipResult(item);
      });
    },

    openRelationshipResult({type,data,names,actor}) {
      const breakup=type==='dating_breakup';
      const title=breakup?'已分手':'已离婚', relation=breakup?'交往':'婚姻';
      const [a,b]=names.map(name=>this.escapeAttr(name));
      const reason=breakup&&!actor&&data.reason?'<p class="item-desc">分手原因：'+this.escapeAttr(data.reason)+'</p>':'';
      this.openModal(`<section id="relationshipEndResult" aria-labelledby="relationshipEndTitle">
        <h2 class="section-heading" id="relationshipEndTitle">${title}</h2>
        <p class="encounter-speech">${a} 与 ${b} 已结束${relation}关系。</p>
        <p class="item-desc">双方档案已记入${breakup?'前任记录':'前配偶记录'}。</p>${reason}
        <button type="button" class="btn-primary" id="relationshipEndAck">知道了</button>
      </section>`, '', {viewKey:'relationship-result',resetScroll:true});
      const ack=document.getElementById('relationshipEndAck');
      ack.addEventListener('click',()=>this.closeModal());
      ack.focus({preventScroll:true});
    },

    openDivorceReturnModal(marriage, refund, dating=null) {
      const home=marriage.suddenReturn,custody=this.renderDivorceCustody(marriage);
      this.openModal(`
        <h2 class="section-heading" style="color:var(--accent-warn);">${home?'已离婚 · 跨国返乡':'已离婚 · 退费与照护'}</h2>
        <p class="encounter-speech">
          ${home?`${this.escapeAttr(home.name)}因家事需赶回${this.escapeAttr(home.country)}长住，两人最终选择离婚，返乡者仍可接受异地介绍。`:`${this.escapeAttr(marriage.male.name)} 与 ${this.escapeAttr(marriage.female.name)} 已办妥离婚，双方档案已记入前配偶记录。`}事务所退还并赔付 1.5 倍谢媒金 <strong>-¥${refund.toLocaleString()}</strong>，全县街坊议论纷纷（靠谱-25，良心-30）。
        </p>
        <div class="theater-portraits">
          <div class="theater-card">${window.PortraitEngine.renderPortraitSVG(marriage.male, { mood: 'divorced' })}</div>
          <div class="theater-center-note">
            <p class="item-desc">${dating?'原婚姻已结束，第一位符合条件的第三方与发起者转为交往；其他未承接的关系仍保留。':'两人以「离异」身份重新登记。'}</p>
          </div>
          <div class="theater-card">${window.PortraitEngine.renderPortraitSVG(marriage.female, { mood: 'divorced' })}</div>
        </div>
        ${custody}
        ${custody?'<p class="item-desc">已按默认照护人登记；如有调整，可在关闭前保存。</p>':''}
        <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
          ${custody?'<button type="button" class="btn-primary" id="btnSaveReturnedCustody">保存照护安排</button>':''}
          <button type="button" class="btn-primary" id="btnDivorceAck">知道了</button>
        </div>
      `);
      document.getElementById('btnSaveReturnedCustody')?.addEventListener('click',()=>{
        const e=window.GameEngine,c=window.ChildCustody,selection=this.readDivorceCustody();
        const valid=c.validate(e,marriage,selection);
        if(!valid.ok){this.toast(valid.msg,'warn');return;}
        c.recordSplit(e,marriage,selection);
        if (!e.saveGame()) {
          this.toast('照护安排未写入存档，请重试或导出当前进度。','warn');
          return;
        }
        this.closeModal();this.renderAll();this.toast('已保存子女照护安排。','jade');
      });
      document.getElementById('btnDivorceAck').addEventListener('click', () => this.closeModal());
    },

    openYearEndModal(summary) {
      this.openModal(`
        <h2 class="section-heading" style="color:var(--accent-red);">第 ${summary.year} 年度 · 临江县红线榜揭晓</h2>
        <p class="encounter-speech">
          年度荣誉称号：<strong>${summary.rankTitle}</strong>（奖励扶持金 +¥${summary.prize}）
        </p>
        ${summary.endingDesc ? `<p class="advice-line" style="margin:10px 0;">${summary.endingDesc}</p>` : ''}
        <p class="item-desc" style="margin:12px 0;">
          累计促成姻缘：${summary.deals} 对（强扭 ${summary.forcedDeals || 0} 对 · 捂热 ${summary.warmedUpCount || 0} 对） · 累计离异：${summary.divorces} 对 · 当前总口碑：${summary.reputation} 分
        </p>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn-primary" id="btnYearAck">开启新一年红线事业</button>
        </div>
      `, 'certificate-theme');
      document.getElementById('btnYearAck').addEventListener('click', () => this.closeModal());
    },

    openAnniversaryModal(res) {
      if (!res) return;
      const artHtml = window.EventArt ? window.EventArt.renderBanner('festival_warm', `结婚${res.years}周年 · ${res.milestone}`) : '';
      const pills = this.formatDeltaPills(res.deltas);
      this.openModal(`
        ${artHtml}
        <div class="event-title-row">
          <span class="event-cat-pill" style="background:#c4312b;">🎂 ${res.milestone}</span>
          <h2 class="section-heading" style="color:var(--accent-red);margin:0;">${res.title}</h2>
        </div>
        <p class="encounter-speech" style="margin:12px 0;">${res.desc}</p>
        ${pills.length ? `
          <div class="toast-deltas" style="margin:0 0 12px;">
            ${pills.map(p => `<span class="delta-pill ${p.pos ? 'is-pos' : 'is-neg'}">${p.text}</span>`).join('')}
          </div>
        ` : ''}
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn-primary" id="btnAnnivAck">笑纳 ¥${res.redEnvelope.toLocaleString()} 周年感谢红包</button>
        </div>
      `, 'certificate-theme');
      const btn = document.getElementById('btnAnnivAck');
      if (btn) btn.addEventListener('click', () => {
        this.closeModal();
        this.toastWithDeltas(`🎂 收到 ${res.marriage.male.name} & ${res.marriage.female.name} 的${res.milestone}感谢红包 +¥${res.redEnvelope}！`, res.deltas, 'gold');
      });
    },

    openWeddingArrestModal(payload) {
      if (!payload) return;
      const { police, suspect, title, desc, deltas } = payload;
      const artHtml = window.EventArt ? window.EventArt.renderBanner('wedding_arrest', '喜堂亮铐 · 当场抓捕') : '';
      const pills = this.formatDeltaPills(deltas);
      this.openModal(`
        ${artHtml}
        <div class="event-title-row">
          <span class="event-cat-pill" style="background:#b81d24;">🚨 突发执法</span>
          <h2 class="section-heading" style="color:var(--accent-red);margin:0;">${title || '🚨 喜堂亮铐 · 当场抓捕'}</h2>
        </div>
        <p class="item-desc">当事双方：<strong>${police.name}</strong>（${police.job}） × <strong>${suspect.name}</strong>（${suspect.job}）</p>
        <p class="encounter-speech" style="margin:12px 0;border-left-color:var(--accent-red);">${desc}</p>
        ${pills.length ? `
          <div class="toast-deltas" style="margin:0 0 12px;">
            ${pills.map(p => `<span class="delta-pill ${p.pos ? 'is-pos' : 'is-neg'}">${p.text}</span>`).join('')}
          </div>
        ` : ''}
        <p class="item-desc" style="margin-bottom:14px;color:var(--accent-red);font-weight:600;">
          结果：本次婚姻失败（未计入已婚墙）；${suspect.name} 已被警方带走收押，${police.name} 已安全回到候选名单。
        </p>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn-primary" id="btnArrestAck">抹汗记下教训（今后严查背景）</button>
        </div>
      `, '', { locked: true });
      const ackBtn = document.getElementById('btnArrestAck');
      if (ackBtn) {
        ackBtn.addEventListener('click', () => {
          this.closeModal();
          this.renderAll();
        });
      }
    },

    openStoryEventModal(ev) {
      if (!ev) return;
      const artHtml = window.EventArt ? window.EventArt.renderBanner(ev) : '';
      const catBadge = this.renderEventCategoryBadge(ev);
      const bodyText = this.getEventBody(ev);
      const choices = Array.isArray(ev.choices) && ev.choices.length > 0
        ? ev.choices
        : [{ label: '笑着记下这件临江趣事', cost: 0, note: '老街的人情味又浓了几分。' }];
      this.openModal(`
        ${artHtml}
        <div class="event-title-row">
          ${catBadge}
          <h2 class="section-heading" style="color:var(--accent-red);margin:0;">县城风物 · ${ev.title || '临江随机奇遇'}</h2>
        </div>
        <p class="encounter-speech" style="margin:12px 0;">${bodyText}</p>
        <div class="choice-stack" id="storyEvChoices">
          ${choices.map((c, idx) => `
            <button type="button" class="choice-option" data-sidx="${idx}">
              ${c.label}
            </button>
          `).join('')}
        </div>
      `, 'certificate-theme', { locked: true });

      document.querySelectorAll('#storyEvChoices [data-sidx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = window.GameEngine.resolveStoryEvent(ev.id, Number(btn.dataset.sidx));
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg || '无法选择该选项', 'warn');
            return;
          }
          window.AudioSys.play('tea');
          this.closeModal();
          this.toastWithDeltas(res.note, res.deltas, 'gold');
          this.renderAll();
        });
      });
    },

    openHandbookModal() {
      const s = window.GameEngine.state;
      this.openModal(`
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h2 class="section-heading" style="margin:0;">红娘手账与成就印鉴</h2>
          <button type="button" class="btn-close-lite" id="closeHbBtn">关闭</button>
        </div>
        <p class="item-desc" style="margin-bottom:12px;">
          总成单 ${s.stats.totalDeals} 对（其中强扭 ${s.stats.forcedDeals} 对 · 捂热成功 ${s.stats.warmedUpCount} 对 · 离婚 ${s.stats.divorces} 对）
        </p>
        ${s.achievements.length > 0 ? `
          <div style="margin-bottom:14px;padding:10px;background:var(--surface-tint);border-radius:8px;">
            <p class="item-title">已解锁成就 (${s.achievements.length})</p>
            ${s.achievements.map(a => `<p class="item-desc">★ <strong>${a.title}</strong>：${a.desc}</p>`).join('')}
          </div>
        ` : ''}
        <div style="max-height:320px;overflow-y:auto;">
          ${s.handbook.map(h => `
            <div class="list-item-row">
              <div class="item-main">
                <p class="item-title">${h.tag} · <span style="font-weight:400;color:var(--text-muted);font-size:var(--fs-sm)">${h.date}</span></p>
                <p class="item-desc">${h.text}</p>
              </div>
            </div>
          `).join('')}
        </div>
      `);
      document.getElementById('closeHbBtn').addEventListener('click', () => this.closeModal());
    },

    handleSlotSwitch(result) {
      if (!result.ok) {this.toast(result.msg,'warn');return;}
      this.pendingDateReport=null;
      this.closeModal();
      this.closeEncounter();
      this.manageSubTab='todo';
      this.switchWorldView('scene',window.GameEngine.state.currentScene);
      this.setTab('matchboard');
      this.renderAll();
      this.toast(result.msg,'jade');
    },

    openSandboxModal({storyFocus=false}={}) {
      const engine=window.GameEngine;
      if(!engine.isSandbox()){
        const startKind=engine.sandboxSaveInfo().exists?'resume':(window.N2?.selectedId()?'copy':'fresh');
        const result=engine.enterSandbox(startKind);
        this.handleSlotSwitch(result);
        if(!result.ok)return;
      }
      const county=window.CountyChronicle;
      const n2Actor=window.N2?.actor?.()||null;
      const countyState=county.data(engine.state);
      const households=window.HouseholdRelations.fixtures(engine);
      const hs=this.sandboxHouseholdDraft ||= {id:'',lead:'male',gender:'F',mode:'all'};
      if(!households.some(m=>m.id===hs.id))hs.id=households[0]?.id||'';
      const onTest=households.find(m=>m.id===hs.id);
      const testFamily=onTest&&engine.state.marriages.find(m=>m.id===onTest.id);
      const info=engine.sandboxSaveInfo();
      const sb = Object.assign(window.GameEngine.getDefaultSandboxSpawn(), window.GameEngine.state.sandboxSpawn || {});
      const jobs = window.GameEngine.getAllJobOptions();
      const curW = window.GameEngine.getCurrentWeather();
      const cleanup=window.AnonymousSandboxCleanup.inspect(engine);
      this.openModal(`
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
          <h2 class="section-heading" style="margin:0;">沙盒工具箱与存档管理</h2>
          <button type="button" class="btn-close-lite" id="closeSbBtn">关闭</button>
        </div>
        <p class="item-desc" id="rtaSandboxSaveNotice">正在使用独立测试档。沙盒操作、存档和快照不会写入正式档。</p>
        <div class="sb-grid county-sandbox-tools">
          <button type="button" class="btn-primary" id="rtaPracticeExit">返回正式进度</button>
          <button type="button" class="btn-subtle" id="rtaPracticeCheckpoint">存测试快照</button>
          <button type="button" class="btn-subtle" id="rtaPracticeRestore" ${info.checkpoint?'':'disabled'}>恢复快照</button>
          <button type="button" class="btn-subtle" id="sbTransferTestSave">导出／导入测试档</button>
          <button type="button" class="btn-subtle" id="rtaPracticeAll">满配经营</button>
        </div>
        ${n2Actor?`<details class="sb-section" id="n2SandboxSection" open>
          <summary>🧪 个人模式沙盒工具（当前身份：${this.escapeAttr(n2Actor.name)}）</summary>
          <p class="item-desc">当前个人钱包 ¥${window.N2.profile(n2Actor.id).personalBalance.toLocaleString()} · 魅力 ${window.N2.profile(n2Actor.id).charm} · 性感 ${window.N2.profile(n2Actor.id).appeal}${n2Actor.age>=18?` · 风骚 ${window.N2.profile(n2Actor.id).flirt}`:''} · 社交 ${window.N2.profile(n2Actor.id).socialSkill} · 生活 ${window.N2.profile(n2Actor.id).lifeSkill} · ${window.N2.protected(n2Actor.id)?'生育保护生效中':'无生育保护'}</p>
          <div class="sb-grid">
            <button type="button" class="btn-subtle" id="n2SbAdd10k">个人钱包 +¥10,000</button>
            <button type="button" class="btn-subtle" id="n2SbAdd100k">个人钱包 +¥100,000</button>
            <button type="button" class="btn-primary" id="n2SbRestoreStatus">一键恢复全部状态</button>
            <button type="button" class="btn-subtle" id="n2SbMaxStats">本人五维拉满 (100)</button>
            <button type="button" class="btn-jade" id="n2SbRestoreVitals">本人普通状态恢复</button>
            <button type="button" class="btn-subtle" id="n2SbMaxRapport">全员熟悉度拉满 (100)</button>
            <button type="button" class="btn-jade" id="n2SbNeighborhoods">街区熟悉度与盖章</button>
            <button type="button" class="btn-subtle" id="n2SbToggleProtect">${window.N2.protected(n2Actor.id)?'解除生育保护':'开启生育保护 (1年)'}</button>
            <button type="button" class="btn-subtle" id="n2SbSettlePreg">立即结算本人孕期</button>
            <button type="button" class="btn-subtle" id="n2SbSwitchActor">切换人物 / 回红娘</button>
          </div>
          <p class="item-desc">普通状态恢复：仅当前测试角色，健康、整洁、精力恢复至上限。归零或需专项治疗的状态沿用原治疗流程。</p>
        </details>`:''}
        <details class="sb-section" id="practiceStorySection" open>
          <summary>🎬 指定事件与成年关系剧本</summary>
          <label class="county-opt"><input type="checkbox" id="rtaPracticeAdult" ${countyState.adults?'checked':''}>开启成人关系与家庭剧情</label>
          <div class="sb-grid">
            <button type="button" class="btn-subtle" id="rtaPracticeCouple">生成成年交往剧本</button>
            <button type="button" class="btn-subtle" id="rtaPracticeFamily">生成成年家庭剧本（已有孩子）</button>
            <button type="button" class="btn-subtle" id="rtaPracticeIntl">生成跨国夫妻</button>
            <button type="button" class="btn-subtle" id="rtaPracticeSenior">生成长者夫妻</button>
            <button type="button" class="btn-subtle" id="rtaPracticeReturn">触发返乡离婚</button>
            <button type="button" class="btn-subtle" id="rtaPracticeWidow">触发长者离世</button>
          </div>
          <div class="county-plan">
            <strong>匿名者：自愿成人测试</strong>
            <p class="item-desc">新增两位有沙盒标记的成年测试角色，自动选中并打开匿名者台账。测试角色写入当前存档；不会改其他人的意愿、扣款或直接登记孕期。</p>
            <button type="button" class="btn-subtle" id="rtaPracticeAnonymous" ${countyState.adults?'':'disabled'}>生成自愿测试角色</button>
            <label class="county-opt"><input type="checkbox" id="rtaPracticeAnonymousPaidConsent"
              ${window.AnonymousLedger.paidConsentEnabled(engine)?'checked':''} ${countyState.adults?'':'disabled'}>
              启用付费同意按钮（¥10,000 游戏币）</label>
            <p class="item-desc" id="rtaPracticeAnonymousPaidStatus" role="status">${window.AnonymousLedger.paidConsentEnabled(engine)?'已开启，可在当前人物资料记录本人的决定。':'默认关闭，不影响免费询问。'}</p>
            ${window.AnonymousLedger.sandboxPicker(this,engine)}
            <details class="sb-section" id="anonymousCleanupSection">
              <summary>清理旧匿名沙盒人物（可删除 ${cleanup.removable.length} 位）</summary>
              <p class="item-desc">只删除带匿名沙盒标记且没有关联记录的人物。家庭、子女、孕期和已有关系记录会保留；建议先存测试快照。</p>
              ${cleanup.removable.length?`<p class="item-desc">将删除：${cleanup.removable.map(p=>this.escapeAttr(p.name)).join('、')}</p>`:'<p class="item-desc">暂无可以删除的测试人物。</p>'}
              ${cleanup.protected.length?`<p class="item-desc">保留 ${cleanup.protected.length} 位关联人物：</p>
                <ul class="item-desc">${cleanup.protected.map(p=>`<li>${this.escapeAttr(p.name)}：${this.escapeAttr(p.reason||'仍有关联记录')}</li>`).join('')}</ul>`:''}
              <button type="button" class="btn-danger-subtle" id="anonymousCleanupConfirm" ${cleanup.removable.length?'':'disabled'}>确认删除 ${cleanup.removable.length} 位</button>
            </details>
            ${countyState.adults?'':'<p class="item-desc">请先勾选上方「开启成人关系与家庭剧情」。</p>'}
          </div>
          <div class="county-test-event"><label for="rtaPracticeEvent">指定来信</label><select id="rtaPracticeEvent">
            <optgroup label="县城来信">${county.town.map(ev=>`<option value="${ev.id}">${ev.title}</option>`).join('')}</optgroup>
            ${countyState.adults?`<optgroup label="成年剧情">${county.adult.map(ev=>`<option value="${ev.id}">${ev.title}</option>`).join('')}</optgroup>`:''}
          </select><button type="button" class="btn-primary btn-xs" id="rtaPracticeTrigger">触发并查看</button></div>
        </details>

        <details class="sb-section" id="sbPressureSection" open>
          <summary>压力规则测试</summary>
          <button type="button" class="btn-subtle" id="sbTodayNoPressure" aria-pressed="${window.TodayPressure.todaySandbox(engine)}">${window.TodayPressure.todaySandbox(engine)?'关闭今日无压力':'开启今日无压力'}</button>
          <button type="button" class="btn-subtle" id="sbUnlimitedTest" aria-pressed="${window.TodayPressure.unlimited(engine)}">${window.TodayPressure.unlimited(engine)?'关闭无压／无限经费模式':'开启无压／无限经费模式'}</button>
          <p class="item-desc">无限经费模式跨日有效。开关可随测试档导出，临时测试经费不会覆盖原余额。</p>
          <p class="item-desc">免费、全城生效；同一天刷新仍有效，进入下一个游戏日即失效。不会改变明确拒绝、年龄、亲缘关系或现有关系性质。</p>
        </details>
        ${(() => {
          const sch = window.R4Scheduler;
          if (!sch) return '';
          const cfg = sch.getConfig(engine);
          const labels = [['social','社交'],['romanceFamily','感情与家庭'],['career','职业'],['relocation','迁居'],['daily','日常活动'],['work','每天上班'],['invite','互相邀约，也会约你'],['marry','交往自主结婚'],['loving','夫妻恩爱'],['children','婚后怀孕生子（一家最多 2 个）']];
          const todayRows = sch.getDailySummary(engine, { day: engine.state.day });
          const yesterday = sch.getDailySummary(engine, { day: engine.state.day-1 });
          return `<details class="sb-section"><summary>沙盒分区存储（试用）</summary>
            <p role="status">${this.escapeAttr(R4PracticeStore.status())}</p>
            <button type="button" class="btn-subtle" id="r4StorageToggle">${R4PracticeStore.enabled()?'校验并退回本机存档':'启用 IndexedDB 增量存储'}</button>
          </details><details class="sb-section" id="r4AutonomySection" open>
            <summary>人物自主行为</summary>
            <label class="county-opt"><input type="checkbox" id="r4AutonomyEnabled" ${cfg.enabled ? 'checked' : ''}>开启人物自主行为（仅当前测试档生效，默认关闭）</label>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0;" class="item-desc">
              ${labels.map(([k, label]) => `<label style="cursor:pointer;"><input type="checkbox" data-r4-autonomy-cat="${k}" ${cfg.categories[k] ? 'checked' : ''} ${cfg.enabled ? '' : 'disabled'}> ${label}</label>`).join('')}
            </div>
            <label>自主活动日
              <select id="r455Frequency" ${cfg.enabled?'':'disabled'}>
                ${[1,3,7].map(n=>`<option value="${n}" ${cfg.intervalDays===n?'selected':''}>${n===1?'每天':'每 '+n+' 天'}</option>`).join('')}
              </select>
            </label>
            <p class="item-desc">从开启或修改当天起计算。活动日内仍按各分项的时段安排，不补做跳过的日期。</p>
            <p class="item-desc" id="r4AutonomyStatus" role="status">${cfg.enabled ? '已开启：仅作用于沙盒 NPC，不接管玩家角色或红娘业务，与成人开关独立。' : '已关闭：不产生新自主决策，原有被动剧情与定时结算照常运行。'}</p>
            <div class="item-desc" id="r4AutonomyDailySummary">${todayRows.length
              ? `<strong>今日自主摘要（按当前身份可见范围）：</strong><ul>${todayRows.map(r => `<li>${this.escapeAttr(r.summary)}</li>`).join('')}</ul>`
              : '今日暂无可见自主记录。'}</div>
            <p class="item-desc">勾选分项后生效。早间休息、每七日进修，午间朋友联络、每月初迁居，晚间伴侣沟通，每项每次最多一组。</p>
            <p class="item-desc">自主结婚：下午约会升温，感情够了就自行登记，不收谢媒费。夫妻恩爱：晚间最多三对，须开启成人剧情且双方愿意。生育：早间最多两户，双方愿意才怀孕，270 天后出生，满 2 个孩子就不再自主生育。</p>
            <p class="item-desc">每天上班：早间最多三人，有个人钱包的会收到工钱。邀约：午间一对朋友相约；你以个人身份游玩时，熟人也会来信约你，要你答复才算数。同一类活动每人每天只发生一次。</p>
            <button type="button" class="btn-subtle" id="a5NpcLifeOpen">查看街坊动态（最近 7 天）</button>
            ${yesterday.length?'<details><summary>昨日摘要</summary><ul>'+yesterday.map(r=>'<li>'+this.escapeAttr(r.summary)+'</li>').join('')+'</ul></details>':''}
          </details>`;
        })()}
        <details class="sb-section" id="practiceOutsideSection" open>
          <summary>第三方关系实验台</summary>
          <p class="item-desc">先开启上面的成人剧情。公开邀请会直接显示；隐藏关系须曝光后才出现在家庭面板。每户最多 3 位第三方。</p>
          <div class="outside-options">
            <label>测试家庭<select id="outsideTestMarriage" ${households.length?'':'disabled'}>${households.length?households.map(m=>`<option value="${this.escapeAttr(m.id)}" ${hs.id===m.id?'selected':''}>${this.escapeAttr(m.names)} · ${m.slots}/3</option>`).join(''):'<option>暂无已婚家庭</option>'}</select></label>
            <label>关联一方<select id="outsideTestLead"><option value="male" ${hs.lead==='male'?'selected':''}>${this.escapeAttr(testFamily?.male ? this.personOptionLabel(testFamily.male) : '第一位伴侣')}</option><option value="female" ${hs.lead==='female'?'selected':''}>${this.escapeAttr(testFamily?.female ? this.personOptionLabel(testFamily.female) : '第二位伴侣')}</option></select></label>
            <label>第三方性别<select id="outsideTestGender"><option value="F" ${hs.gender==='F'?'selected':''}>女性</option><option value="M" ${hs.gender==='M'?'selected':''}>男性</option></select></label>
            <label>意愿剧本<select id="outsideTestMode"><option value="all" ${hs.mode==='all'?'selected':''}>三方都愿意</option><option value="partner_no" ${hs.mode==='partner_no'?'selected':''}>伴侣拒绝</option><option value="third_no" ${hs.mode==='third_no'?'selected':''}>第三方拒绝</option></select></label>
          </div>
          ${onTest?`<p class="item-desc">测试数据：${onTest.slots}/3 位第三方 · ${onTest.hidden} 段尚未公开（只有实验台可见）。</p>`:''}
          <div class="sb-grid">
            <button class="btn-subtle" type="button" id="outsideTestCreate">新建测试家庭</button>
            <button class="btn-subtle" type="button" id="outsideTestHidden" ${onTest&&countyState.adults?'':'disabled'}>加入隐藏关系</button>
            <button class="btn-subtle" type="button" id="outsideTestInvite" ${onTest&&countyState.adults?'':'disabled'}>公开邀请</button>
            <button class="btn-subtle" type="button" id="outsideTestReveal" ${onTest?.hidden&&countyState.adults?'':'disabled'}>曝光一段隐藏关系</button>
            <button class="btn-subtle" type="button" id="outsideTestReview" ${onTest&&countyState.adults?'':'disabled'}>模拟压力持续</button>
            <button class="btn-subtle" type="button" id="outsideTestSplit" ${onTest&&countyState.adults?'':'disabled'}>演练压力下离婚</button>
            <button class="btn-subtle" type="button" id="outsideTestChild" ${onTest&&countyState.adults?'':'disabled'}>立即完成照护计划</button>
            <button class="btn-subtle" type="button" id="outsideTestGo">查看家庭面板</button>
          </div>
        </details>

        <details class="sb-section" open>
          <summary>💰 资金、口碑与店面快捷操作</summary>
          <div class="sb-grid">
            <button type="button" class="btn-subtle" id="sbAdd2k">+¥2,000</button>
            <button type="button" class="btn-subtle" id="sbAddMoney">+¥10,000</button>
            <button type="button" class="btn-subtle" id="sbAdd1m">+¥100万</button>
            <button type="button" class="btn-subtle" id="sbFullRep">补满五维口碑</button>
            <button type="button" class="btn-subtle" id="sbBoostSkill">四维本领 +25</button>
            <button type="button" class="btn-subtle" id="sbUnlockDecor">解锁全部 12 装饰</button>
            <button type="button" class="btn-subtle" id="sbHireAllStaff">雇齐全部 9 助手</button>
            <button type="button" class="btn-subtle" id="sbStockProps">补齐 8 道具各 3 个</button>
            <button type="button" class="btn-subtle" id="sbCycleWeather">切换天气 (${curW.icon}${curW.name})</button>
          </div>
        </details>

        <details class="sb-section" open>
          <summary>👥 客源与成员批量工具</summary>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px;align-items:center;font-size:12px;">
            <label>性别：
              <select id="sbSpawnGender" style="padding:3px 6px;border-radius:6px;border:1px solid var(--border-warm);background:#fff;font-size:12px;">
                <option value="" ${!this._sbSpawnGender?'selected':''}>随机</option>
                <option value="F" ${this._sbSpawnGender==='F'?'selected':''}>仅女性</option>
                <option value="M" ${this._sbSpawnGender==='M'?'selected':''}>仅男性</option>
              </select>
            </label>
            <label>国家：
              <select id="sbSpawnCountry" style="padding:3px 6px;border-radius:6px;border:1px solid var(--border-warm);background:#fff;font-size:12px;">
                ${['','中国','日本','韩国','美国','英国','法国','德国','俄罗斯','意大利','泰国','新加坡','印度'].map(c=>`<option value="${c}" ${(this._sbSpawnCountry||'')===c?'selected':''}>${c||'随机'}</option>`).join('')}
              </select>
            </label>
            <label>学科：
              <select id="sbSpawnSubject" style="padding:3px 6px;border-radius:6px;border:1px solid var(--border-warm);background:#fff;font-size:12px;">
                <option value="">默认</option>
                ${(window.N2Growth?.subjects||['社会学']).map(s=>`<option value="${this.escapeAttr(s)}" ${(this._sbSpawnSubject||'')===s?'selected':''}>${this.escapeAttr(s)}</option>`).join('')}
              </select>
            </label>
            <button type="button" class="btn-subtle" id="sbSpawnFemale1">👩 新增女性 (1位)</button>
            <button type="button" class="btn-subtle" id="sbSpawnMale1">👨 新增男性 (1位)</button>
          </div>
          <div class="sb-grid">
            <button type="button" class="btn-primary" id="sbSpawnBatch5">按规则生成 5 位</button>
            <button type="button" class="btn-subtle" id="sbInstantMarry">一键撮合 1 对已婚</button>
            <button type="button" class="btn-subtle" id="sbMaxMembers">全员满状态(100)</button>
            <button type="button" class="btn-subtle" id="sbFreeRevealAll">免费全员摸底</button>
            <button type="button" class="btn-subtle" id="sbSpawnPolice">👮 刷警察 (1位)</button>
            <button type="button" class="btn-subtle" id="sbSpawnMob">🕶️ 刷黑社会 (1位)</button>
            <button type="button" class="btn-subtle" id="sbSpawnCeleb">🌟 刷明星 (1位)</button>
            <button type="button" class="btn-subtle" id="sbSpawnCircle">🎬 刷圈内稳配 (1位)</button>
            <button type="button" class="btn-subtle" id="sbBoostLook">✨ 全员颜值 +20</button>
            <button type="button" class="btn-subtle" id="sbClearExes">🧹 清空全员前任</button>
            <button type="button" class="btn-subtle" id="sbResolveSecrets">🕊️ 化解全员心事</button>
            <button type="button" class="btn-subtle" id="sbMaxMarriages">💖 已婚全属性拉满</button>
            <button type="button" class="btn-subtle" id="sbSpawnIntl1">🌍 刷国际友人 (1位)</button>
            <button type="button" class="btn-subtle" id="sbSpawnIntlPair">👫 刷国际友人 (男女各1)</button>
            <button type="button" class="btn-subtle" id="sbQuickIntlMarry">💍 一键结成跨国婚姻 (1对)</button>
            <button type="button" class="btn-subtle" id="sbAdvanceMarYear">🎂 快进婚龄 +1 年</button>
            <button type="button" class="btn-subtle" id="sbClearArrested">🧹 清空抓捕档案</button>
            <button type="button" class="btn-subtle" id="sbUnlockAllAch">🏆 一键解锁全成就</button>
            <button type="button" class="btn-subtle" id="sbAllSunny">☀️ 全街景切至晴天</button>
            <button type="button" class="btn-subtle" id="sbRestoreAll">✨ 一键补满全员状态</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center;font-size:12px;">
            <label>国际定向：
              <select id="sbIntlEth" style="padding:3px 6px;border-radius:6px;border:1px solid var(--border-warm);background:#fff;font-size:12px;">
                <option value="">背景随机</option>
                <option value="白人">白人</option>
                <option value="黑人">黑人</option>
                <option value="东亚">东亚（日/韩）</option>
                <option value="东南亚">东南亚</option>
                <option value="南亚">印度人</option>
              </select>
            </label>
            <label>
              <select id="sbIntlFaith" style="padding:3px 6px;border-radius:6px;border:1px solid var(--border-warm);background:#fff;font-size:12px;">
                <option value="">信仰随机</option>
                ${window.GAME_CONFIG.FAITH_OPTIONS.map(f=>`<option value="${this.escapeAttr(f)}">${this.escapeAttr(f)}</option>`).join('')}
              </select>
            </label>
          </div>
        </details>

        <details class="sb-section" open>
          <summary>🎨 彩绘事件 & 剧情直达触发器</summary>
          ${(() => {
            const mars = window.GameEngine.state.marriages || [];
            return `
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0 8px;">
                <label for="sbTargetMarriage" class="item-desc" style="margin:0;font-weight:600;">目标已婚家庭：</label>
                <select id="sbTargetMarriage" style="flex:1;min-width:190px;padding:4px 8px;border:1px solid var(--border-ink);border-radius:6px;font-size:12px;">
                  <option value="random">🎲 随机一对（添丁自动排除同性/已满4娃）</option>
                  ${mars.map(m => {
                    const kids = (m.children || []).length;
                    const sameSex = m.male && m.female && m.male.gender === m.female.gender;
                    return `<option value="${m.id}">${m.male.name} & ${m.female.name} (${kids}娃${sameSex ? '·同性' : (kids >= 4 ? '·已满' : '')})</option>`;
                  }).join('')}
                </select>
              </div>
            `;
          })()}
          <div class="sb-grid">
            <button type="button" class="btn-danger-subtle" id="sbTrigAffair">触发出轨风波</button>
            <button type="button" class="btn-subtle" id="sbTrigTwist">触发误会反转</button>
            <button type="button" class="btn-subtle" id="sbTrigBirth">给已婚家庭添 1 宝</button>
            <button type="button" class="btn-subtle" id="sbTrigIdentity">触发隐藏身份反转</button>
            <button type="button" class="btn-danger-subtle" id="sbTrigSecret">触发未解心事爆雷</button>
            <button type="button" class="btn-subtle" id="sbTrigDailyMar">触发日常婚后事件</button>
            <button type="button" class="btn-subtle" id="sbTrigRelapse">触发旧业重操风波</button>
            <button type="button" class="btn-primary" id="sbTrigRandomAny">🎲 随机事件（全类型）</button>
            <button type="button" class="btn-subtle" id="sbTrigFinance">💰 财务理财风波</button>
            <button type="button" class="btn-subtle" id="sbTrigFamily">👨‍👩‍👧 双方父母代际</button>
            <button type="button" class="btn-subtle" id="sbTrigSocial">💬 社交同事八卦</button>
            <button type="button" class="btn-subtle" id="sbTrigFestival">🏮 岁时节日奇遇</button>
            <button type="button" class="btn-subtle" id="sbTrigAgency">📺 红娘馆行业突发</button>
            <button type="button" class="btn-subtle" id="sbTrigCelebrity">🌟 明星风云事件</button>
            <button type="button" class="btn-danger-subtle" id="sbTrigArrest">🚨 触发婚礼抓捕事件</button>
            <button type="button" class="btn-subtle" id="sbTrigLowCompat">⚡ 触发低契合小剧场</button>
            <button type="button" class="btn-subtle" id="sbTrigIntlCulture">🌍 触发国际文化/信仰冲突</button>
          </div>
        </details>

        <details class="sb-section">
          <summary>⏩ 时间快进</summary>
          <div class="sb-grid">
            <button type="button" class="btn-subtle" id="sbFast7">快进 7 天</button>
            <button type="button" class="btn-subtle" id="sbFastMonth">快进 30 天</button>
            <button type="button" class="btn-subtle" id="sbFast90">快进 90 天</button>
            <button type="button" class="btn-subtle" id="sbAdvanceYear">跳过 1 年</button>
          </div>
          <p class="item-desc">7／30／90 天快进会走完所选天数并正常结算，不弹出剧情选择。「跳过 1 年」直接推进 360 天、同步角色年龄并结算到期子女计划。</p>
          <div class="sb-grid">
            <label for="sbReduceAgeYears">全城减龄年数（1–20） <input id="sbReduceAgeYears" type="number" min="1" max="20" step="1" value="5"></label>
            <button type="button" class="btn-subtle" id="sbReduceCityAge">全城减龄</button>
          </div>
        </details>

        <details class="sb-section">
          <summary>🎛️ 沙盒客源自定义规则</summary>
          <div style="margin-top:8px;">
            <label style="display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:8px;cursor:pointer;">
              <input type="checkbox" id="sbEnabled" ${sb.enabled ? 'checked' : ''} />
              开启自定义客源生成（关闭时按男女比例自动平衡）
            </label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
              <label class="item-desc">最小年龄 (16-70)
                <input type="number" id="sbMinAge" min="16" max="70" value="${sb.minAge}" style="width:100%;padding:4px 6px;border:1px solid var(--border-ink);border-radius:6px;" />
              </label>
              <label class="item-desc">最大年龄 (16-70)
                <input type="number" id="sbMaxAge" min="16" max="70" value="${sb.maxAge}" style="width:100%;padding:4px 6px;border:1px solid var(--border-ink);border-radius:6px;" />
              </label>
            </div>
            <div style="margin-bottom:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;">
                <span class="item-desc">女性出现概率：<strong id="sbFemaleVal">${sb.femalePct}%</strong></span>
                <span style="display:flex;gap:4px;">
                  <button type="button" class="btn-subtle" data-sb-fp="100" style="font-size:11px;padding:2px 6px;">全女</button>
                  <button type="button" class="btn-subtle" data-sb-fp="80" style="font-size:11px;padding:2px 6px;">80%女</button>
                  <button type="button" class="btn-subtle" data-sb-fp="50" style="font-size:11px;padding:2px 6px;">50/50</button>
                  <button type="button" class="btn-subtle" data-sb-fp="0" style="font-size:11px;padding:2px 6px;">全男</button>
                </span>
              </div>
              <input type="range" id="sbFemalePct" min="0" max="100" value="${sb.femalePct}" style="width:100%;" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
              <label class="item-desc">指定职业
                <select id="sbJob" style="width:100%;padding:4px 6px;border:1px solid var(--border-ink);border-radius:6px;">
                  <option value="">随机不限</option>
                  ${jobs.map(j => `<option value="${j}" ${sb.preferredJob === j ? 'selected' : ''}>${j}</option>`).join('')}
                </select>
              </label>
              <label class="item-desc">罕见职业概率
                <select id="sbRareMult" style="width:100%;padding:4px 6px;border:1px solid var(--border-ink);border-radius:6px;">
                  <option value="1" ${Number(sb.rareJobMult) === 1 ? 'selected' : ''}>默认 (低概率)</option>
                  <option value="3" ${Number(sb.rareJobMult) === 3 ? 'selected' : ''}>3× 提高</option>
                  <option value="10" ${Number(sb.rareJobMult) === 10 ? 'selected' : ''}>10× 高频</option>
                  <option value="99" ${Number(sb.rareJobMult) >= 99 ? 'selected' : ''}>必出罕见 (≥18岁)</option>
                </select>
              </label>
            </div>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:8px;" class="item-desc">
              <label style="cursor:pointer;"><input type="checkbox" id="sbPreg" ${sb.preferPregnant ? 'checked' : ''} /> 优先未婚先孕准妈妈 (18-38女)</label>
              <label style="cursor:pointer;"><input type="checkbox" id="sbCharm" ${sb.preferCharm ? 'checked' : ''} /> 优先有钱/保养好/显年轻</label>
              <label style="cursor:pointer;"><input type="checkbox" id="sbSameSex" ${sb.preferSameSex ? 'checked' : ''} /> 优先同性取向</label>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn-primary" id="sbSaveSpawn" style="font-size:12px;padding:5px 10px;">保存规则</button>
              <button type="button" class="btn-subtle" id="sbSpawnNow" style="font-size:12px;padding:5px 10px;">生成 1 位会员</button>
              <button type="button" class="btn-subtle" id="sbResetSpawn" style="font-size:12px;padding:5px 10px;">恢复默认</button>
            </div>
          </div>
        </details>

        ${this.renderSaveControls()}
      `);

      const eng = window.GameEngine;
      const runAndRefresh = (res, keepOpen = true) => {
        if (!res) return;
        this.toast(res.msg, res.ok ? 'gold' : 'warn');
        this.renderAll();
        if (keepOpen && res.ok && document.getElementById('sbAdd2k')) {
          // keep sandbox open for rapid testing
        }
      };

      const h=window.HouseholdRelations;
      const testField=name=>document.getElementById('outsideTest'+name);
      const readHousehold=()=>({id:testField('Marriage').value,lead:testField('Lead').value,gender:testField('Gender').value,mode:testField('Mode').value});
      const keepHousehold=(r,reopen=true)=>{
        this.sandboxHouseholdDraft=readHousehold();
        this.toast(r.msg,r.ok?'jade':'warn');
        if(r.ok&&reopen){
          this.openSandboxModal();
          requestAnimationFrame(()=>document.getElementById('practiceOutsideSection')?.scrollIntoView({block:'start'}));
        }
      };
      testField('Marriage').addEventListener('change',()=>keepHousehold({ok:true,msg:'测试家庭已切换。'}));
      testField('Create').addEventListener('click',()=>{
        const result=county.sandboxStory(eng,'family');
        keepHousehold(result,false);
        if(result.ok){
          this.sandboxHouseholdDraft.id=eng.state.marriages[0].id;this.openSandboxModal();
          requestAnimationFrame(()=>document.getElementById('practiceOutsideSection')?.scrollIntoView({block:'start'}));
        }
      });
      testField('Hidden').addEventListener('click',()=>{const x=readHousehold();keepHousehold(h.sandboxAdd(eng,x.id,x.lead,x.gender,x.mode));});
      testField('Invite').addEventListener('click',()=>{const x=readHousehold();keepHousehold(h.inviteOpen(eng,x.id,x.lead,x.gender,{fixture:x.mode}));});
      testField('Reveal').addEventListener('click',()=>keepHousehold(h.sandboxReveal(eng,readHousehold().id)));
      testField('Review').addEventListener('click',()=>keepHousehold(h.sandboxReview(eng,readHousehold().id)));
      testField('Split').addEventListener('click',()=>keepHousehold(h.sandboxReview(eng,readHousehold().id,true)));
      testField('Child').addEventListener('click',()=>keepHousehold(h.sandboxFinishChild(eng,readHousehold().id)));
      testField('Go').addEventListener('click',()=>{this.sandboxHouseholdDraft=readHousehold();this.closeModal();this.setTab('marriages');});
      document.getElementById('rtaPracticeExit')?.addEventListener('click',()=>this.handleSlotSwitch(eng.exitSandbox()));
      document.getElementById('rtaPracticeCheckpoint').addEventListener('click',()=>{
        runAndRefresh(eng.sandboxCheckpoint());this.openSandboxModal();
      });
      document.getElementById('rtaPracticeRestore').addEventListener('click',async ()=>{
        if(await this.confirmDialog({title:'恢复测试快照',message:'用测试快照替换当前测试进度？正式档不受影响。',tone:'warn'}) && await window.M3Backups.protect(eng,'恢复前')) this.handleSlotSwitch(eng.sandboxCheckpoint(true));
      });
      document.getElementById('rtaPracticeAll').addEventListener('click',()=>{
        const s=eng.state,cfg=window.GAME_CONFIG;
        s.money=Math.max(s.money,1000000);
        s.level=cfg.MATCHMAKER_LEVELS.at(-1).level;
        s.shopTier=cfg.SHOP_TIERS.length;
        Object.keys(s.skills).forEach(k=>{s.skills[k]=100;});
        Object.keys(s.reputation).forEach(k=>{s.reputation[k]=100;});
        runAndRefresh(eng.saveSandboxChanges({ok:true,msg:'资金、店面、等级、技能和口碑已拉满。'}));
      });
      if(n2Actor){
        const n2Refresh=(msg)=>{window.N2.save();this.renderAll();this.toast(msg,'jade');this.openSandboxModal();};
        const sandboxState=eng.state;
        document.getElementById('n2SbRestoreVitals')?.addEventListener('click',ev=>{
          if(!ev.currentTarget.isConnected||eng.state!==sandboxState||!eng.isSandbox()||window.N2.selectedId()!==n2Actor.id)return;
          ev.currentTarget.disabled=true;
          const res=window.R4DailyPanel.restorePracticeVitals(n2Actor.id);
          this.renderAll();this.toast(res.msg,res.ok?'jade':'warn');this.openSandboxModal();
        });
        document.getElementById('n2SbNeighborhoods')?.addEventListener('click',()=>window.N2Town.sandboxNeighborhoods(this,()=>this.openSandboxModal()));
        document.getElementById('n2SbAdd10k')?.addEventListener('click',()=>{
          if(window.N2.credit(10000,n2Actor.id,{source:'personal',ledger:'test75'}))n2Refresh('个人钱包已注入 +¥10,000。');
          else this.toast('个人钱包已达上限。','warn');
        });
        document.getElementById('n2SbAdd100k')?.addEventListener('click',()=>{
          if(window.N2.credit(100000,n2Actor.id,{source:'personal',ledger:'test75'}))n2Refresh('个人钱包已注入 +¥100,000。');
          else this.toast('个人钱包已达上限。','warn');
        });
        document.getElementById('n2SbRestoreStatus')?.addEventListener('click',()=>{
          if(!eng.isSandbox()){this.toast('一键恢复只在沙盒里可用。','warn');return;}
          const prof=window.N2.profile(n2Actor.id);
          window.M3174ProfileHealth?.restoreFull?.(prof);
          window.N2.setEnergy(n2Actor.id,window.N2.energyCap(n2Actor.id));
          prof.charm=100;prof.appeal=100;prof.socialSkill=100;prof.lifeSkill=100;
          if(n2Actor.age>=18)prof.flirt=100;
          for(const copy of window.FamilyLife.roster(eng).get(n2Actor.id)||[n2Actor]){
            copy.charm=100;copy.appeal=100;copy.patience=100;
            if(copy.age>=18)copy.flirt=100;
          }
          n2Refresh(`${n2Actor.name} 的精力、健康、整洁、五维和特殊状态已全部恢复。怀孕和生育保护未改。`);
        });
        document.getElementById('n2SbMaxStats')?.addEventListener('click',()=>{
          const prof=window.N2.profile(n2Actor.id);
          prof.charm=100;prof.appeal=100;prof.socialSkill=100;prof.lifeSkill=100;
          if(n2Actor.age>=18)prof.flirt=100;
          for(const copy of window.FamilyLife.roster(eng).get(n2Actor.id)||[n2Actor]){
            copy.charm=100;copy.appeal=100;copy.patience=100;
            if(copy.age>=18)copy.flirt=100;
          }
          n2Refresh(`${n2Actor.name} 的魅力、性感${n2Actor.age>=18?'、风骚':''}、社交、生活与耐心已全部拉满。`);
        });
        document.getElementById('n2SbMaxRapport')?.addEventListener('click',()=>{
          let count=0;
          for(const p of window.N2.people()){
            if(p.id===n2Actor.id)continue;
            window.N2.recognize(p);
            window.N2.gainRapport(p.id,100);
            count++;
          }
          n2Refresh(`已与全城 ${count} 位成年人物熟悉度拉满 (100/100)。`);
        });
        document.getElementById('n2SbToggleProtect')?.addEventListener('click',()=>{
          const prof=window.N2.profile(n2Actor.id);
          if(window.N2.infertile(n2Actor.id)){n2Refresh('本人是「天生绝育」，要恢复生育请先移除这条私有属性。');return;}
          if(window.N2.protected(n2Actor.id)){
            prof.sterile=false;prof.contraceptionUntil=0;
            n2Refresh('已解除本人生育保护。');
          }else{
            prof.contraceptionUntil=eng.state.day+365;
            n2Refresh('已为本人开启 365 天生育保护。');
          }
        });
        document.getElementById('n2SbSettlePreg')?.addEventListener('click',()=>{
          let settled=false;
          const ownMar=(eng.state.marriages||[]).find(m=>!eng.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(n2Actor.id));
          if(ownMar?.spousePregnancyPlan){
            ownMar.spousePregnancyPlan.dueDay=eng.state.day;
            if(typeof window.SpousePregnancy?.tick==='function')window.SpousePregnancy.tick(eng);
            settled=true;
          }
          for(const copy of window.FamilyLife.roster(eng).get(n2Actor.id)||[n2Actor]){
            if(copy.isUnmarriedPregnant){
              copy.pregnancyDueDay=eng.state.day;
              settled=true;
            }
          }
          if(settled){
            eng.fastForwardDays?.(1);
            n2Refresh('已触发本人/配偶孕期结算。');
          }else{
            this.toast('当前本人及配偶暂无进行中的孕期。','warn');
          }
        });
        document.getElementById('n2SbSwitchActor')?.addEventListener('click',()=>window.N2.chooser?.(this));
      }
      const goToAnonymous=ids=>{
        this.anonymousSandboxSelection=ids;
        this.closeModal();
        this.manageSubTab='anonymous';
        this.setTab('manage');
      };
      window.AnonymousLedger.bindSandboxPicker(document,eng,goToAnonymous);
      document.getElementById('anonymousCleanupConfirm').addEventListener('click',()=>{
        const out=window.AnonymousSandboxCleanup.remove(eng,{expectedIds:cleanup.removable.map(p=>p.id)});
        this.toast(out.msg,out.ok?'jade':'warn');
        if(out.ok&&Array.isArray(this.anonymousSandboxSelection)){
          const removed=new Set(out.removedIds||[]);
          this.anonymousSandboxSelection=this.anonymousSandboxSelection.filter(id=>!removed.has(id));
        }
        this.renderAll();
        this.openSandboxModal();
        const panel=document.getElementById('anonymousCleanupSection');
        if(panel){panel.open=true;panel.querySelector('summary')?.focus();panel.scrollIntoView({block:'nearest'});}
      });
      document.getElementById('rtaPracticeAnonymousPaidConsent').addEventListener('change',e=>{
        const enable=e.currentTarget.checked;
        const updated=window.AnonymousLedger.setPaidConsent(eng,enable);
        if(!updated)e.currentTarget.checked=window.AnonymousLedger.paidConsentEnabled(eng);
        document.getElementById('rtaPracticeAnonymousPaidStatus').textContent=updated?
          (enable?'已开启，可在当前人物资料记录本人的决定。':'已关闭，免费询问不受影响。'):'请先开启成人关系与家庭剧情。';
      });
      document.getElementById('rtaPracticeAnonymous').addEventListener('click',()=>{
        const result=window.AnonymousLedger.sandboxPair(eng);
        if(!result.ok){this.toast(result.msg,'warn');return;}
        goToAnonymous(result.ids);
        this.toast(result.msg,'jade');
      });
      document.getElementById('rtaPracticeAdult').addEventListener('change',e=>{county.setAdults(eng,e.currentTarget.checked);this.openSandboxModal({storyFocus:true});});
      for(const [id,type] of [['rtaPracticeCouple','couple'],['rtaPracticeFamily','family'],['rtaPracticeIntl','international'],['rtaPracticeSenior','senior']]){
        document.getElementById(id).addEventListener('click',()=>{
          const result=county.sandboxStory(eng,type);
          runAndRefresh(result);
          if(result.ok && type!=='couple'){
            this.sandboxHouseholdDraft.id=eng.state.marriages[0]?.id||'';
            this.openSandboxModal({storyFocus:true});
          }
        });
      }
      for(const [id,kind] of [['rtaPracticeReturn','return'],['rtaPracticeWidow','widow']]){
        document.getElementById(id).addEventListener('click',()=>{
          const result=county.sandboxLife(eng,kind);
          this.toast(result.msg,result.ok?'jade':'warn');
          if(result.ok && kind==='widow'){this.closeModal();this.showCountyTab('inbox');}
        });
      }
      document.getElementById('rtaPracticeTrigger').addEventListener('click',()=>{
        const result=county.sandboxEvent(eng,document.getElementById('rtaPracticeEvent').value);
        if(result.ok){this.closeModal();this.showCountyTab('inbox');}
        this.toast(result.msg,result.ok?'jade':'warn');
      });
      if(storyFocus)requestAnimationFrame(()=>document.getElementById('practiceStorySection')?.scrollIntoView({block:'start'}));
      document.getElementById('closeSbBtn').addEventListener('click', () => this.closeModal());
      const fpSlider = document.getElementById('sbFemalePct');
      const fpVal = document.getElementById('sbFemaleVal');
      const readSbForm = () => ({
        enabled: document.getElementById('sbEnabled').checked,
        minAge: parseInt(document.getElementById('sbMinAge').value, 10) || 16,
        maxAge: parseInt(document.getElementById('sbMaxAge').value, 10) || 70,
        femalePct: parseInt(fpSlider.value, 10) || 0,
        preferredJob: document.getElementById('sbJob').value,
        rareJobMult: parseInt(document.getElementById('sbRareMult').value, 10) || 1,
        preferPregnant: document.getElementById('sbPreg').checked,
        preferCharm: document.getElementById('sbCharm').checked,
        preferSameSex: document.getElementById('sbSameSex').checked
      });
      fpSlider.addEventListener('input', () => { fpVal.textContent = fpSlider.value + '%'; });
      document.querySelectorAll('[data-sb-fp]').forEach((b) => {
        b.addEventListener('click', () => {
          fpSlider.value = b.dataset.sbFp;
          fpVal.textContent = b.dataset.sbFp + '%';
        });
      });

      document.getElementById('sbTodayNoPressure')?.addEventListener('click',ev=>{
        const out=window.TodayPressure.toggleSandbox(eng);
        const button=ev.currentTarget,active=window.TodayPressure.todaySandbox(eng);
        button.setAttribute('aria-pressed',String(active));
        button.textContent=active?'关闭今日无压力':'开启今日无压力';
        runAndRefresh(out);
      });
      document.getElementById('sbUnlimitedTest')?.addEventListener('click',ev=>{
        const out=window.TodayPressure.toggleUnlimited(eng);
        const button=ev.currentTarget,active=window.TodayPressure.unlimited(eng);
        button.setAttribute('aria-pressed',String(active));
        button.textContent=active?'关闭无压／无限经费模式':'开启无压／无限经费模式';
        runAndRefresh(out);
      });
      document.getElementById('sbAdd2k').addEventListener('click', () => runAndRefresh(eng.sandboxAddCash(2000)));
      document.getElementById('sbAddMoney').addEventListener('click', () => runAndRefresh(eng.sandboxAddCash(10000)));
      document.getElementById('sbAdd1m').addEventListener('click', () => runAndRefresh(eng.sandboxAddCash(1000000)));
      document.getElementById('sbFullRep').addEventListener('click', () => runAndRefresh(eng.sandboxFillReputation()));
      document.getElementById('sbBoostSkill').addEventListener('click', () => {
        const sk = eng.state.skills;
        sk.affinity = Math.min(100, sk.affinity + 25);
        sk.insight = Math.min(100, sk.insight + 25);
        sk.eloquence = Math.min(100, sk.eloquence + 25);
        sk.planning = Math.min(100, sk.planning + 25);
        eng.changeReputation({ reliable: 15, prestige: 15 }, '沙盒提升声望与眼力');
        runAndRefresh(eng.saveSandboxChanges({ok:true,msg:'四维本领与眼力均已 +25！'}));
      });
      document.getElementById('sbUnlockDecor').addEventListener('click', () => runAndRefresh(eng.sandboxUnlockAllDecor()));
      document.getElementById('sbHireAllStaff').addEventListener('click', () => runAndRefresh(eng.sandboxHireAllStaff()));
      document.getElementById('sbStockProps').addEventListener('click', () => runAndRefresh(eng.sandboxStockAllProps(3)));
      document.getElementById('sbCycleWeather').addEventListener('click', () => {
        const res = eng.sandboxCycleWeather();
        this.toast(res.msg, res.ok ? 'jade' : 'warn');
        this.renderAll();
        if (res.ok) this.openSandboxModal();
      });

      const getSpawnOpts = (override = {}) => {
        const g = (document.getElementById('sbSpawnGender')?.value) || '';
        const country = (document.getElementById('sbSpawnCountry')?.value) || '';
        const subject = (document.getElementById('sbSpawnSubject')?.value) || '';
        this._sbSpawnGender = g;
        this._sbSpawnCountry = country;
        this._sbSpawnSubject = subject;
        return Object.assign({ gender: g, country, subject }, override);
      };
      document.getElementById('sbSpawnGender')?.addEventListener('change', () => getSpawnOpts());
      document.getElementById('sbSpawnCountry')?.addEventListener('change', () => getSpawnOpts());
      document.getElementById('sbSpawnSubject')?.addEventListener('change', () => getSpawnOpts());
      document.getElementById('sbSpawnFemale1')?.addEventListener('click', () => {
        eng.updateSandboxSpawn(Object.assign(readSbForm(), { enabled: true }));
        runAndRefresh(eng.sandboxSpawnBatch(1, getSpawnOpts({ gender: 'F' })));
      });
      document.getElementById('sbSpawnMale1')?.addEventListener('click', () => {
        eng.updateSandboxSpawn(Object.assign(readSbForm(), { enabled: true }));
        runAndRefresh(eng.sandboxSpawnBatch(1, getSpawnOpts({ gender: 'M' })));
      });
      document.getElementById('sbSpawnBatch5').addEventListener('click', () => {
        eng.updateSandboxSpawn(Object.assign(readSbForm(), { enabled: true }));
        runAndRefresh(eng.sandboxSpawnBatch(5, getSpawnOpts()));
      });
      document.getElementById('sbInstantMarry').addEventListener('click', () => runAndRefresh(eng.sandboxInstantMarry()));
      document.getElementById('sbMaxMembers').addEventListener('click', () => runAndRefresh(eng.sandboxMaxAllMembers()));
      document.getElementById('sbFreeRevealAll').addEventListener('click', () => runAndRefresh(eng.sandboxFreeRevealAll()));
      document.getElementById('sbSpawnPolice').addEventListener('click', () => runAndRefresh(eng.sandboxSpawnRole('police', getSpawnOpts())));
      document.getElementById('sbSpawnMob').addEventListener('click', () => runAndRefresh(eng.sandboxSpawnRole('underworld', getSpawnOpts())));
      document.getElementById('sbSpawnCeleb').addEventListener('click', () => runAndRefresh(eng.sandboxSpawnRole('celebrity', getSpawnOpts())));
      document.getElementById('sbSpawnCircle').addEventListener('click', () => runAndRefresh(eng.sandboxSpawnRole('circle', getSpawnOpts())));
      document.getElementById('sbAdvanceYear').addEventListener('click', () => runAndRefresh(eng.sandboxAdvanceOneYear()));
      document.getElementById('sbReduceCityAge').addEventListener('click',()=>runAndRefresh(eng.sandboxReduceCityAge(document.getElementById('sbReduceAgeYears').value)));
      document.getElementById('sbBoostLook').addEventListener('click', () => runAndRefresh(eng.sandboxBoostAllLook(20)));
      const getIntlFilter = () => ({
        gender: getSpawnOpts().gender,
        ethnicityTag: (document.getElementById('sbIntlEth') && document.getElementById('sbIntlEth').value) || '',
        faith: (document.getElementById('sbIntlFaith') && document.getElementById('sbIntlFaith').value) || ''
      });
      document.getElementById('sbSpawnIntl1').addEventListener('click', () => runAndRefresh(eng.sandboxSpawnInternational(Object.assign({ count: 1 }, getIntlFilter()))));
      document.getElementById('sbSpawnIntlPair').addEventListener('click', () => runAndRefresh(eng.sandboxSpawnInternational(Object.assign({ count: 2, bothGenders: true }, getIntlFilter()))));
      document.getElementById('sbQuickIntlMarry').addEventListener('click', () => runAndRefresh(eng.sandboxQuickIntlMarriage()));
      document.getElementById('sbAdvanceMarYear').addEventListener('click', () => runAndRefresh(eng.sandboxAdvanceMarriageYears(1)));
      document.getElementById('sbClearArrested').addEventListener('click', () => runAndRefresh(eng.sandboxClearArrestedList()));
      document.getElementById('sbUnlockAllAch').addEventListener('click', () => runAndRefresh(eng.sandboxUnlockAllAchievements()));
      document.getElementById('sbAllSunny').addEventListener('click', () => runAndRefresh(eng.sandboxSetAllSunny()));
      document.getElementById('sbRestoreAll').addEventListener('click', () => runAndRefresh(eng.sandboxRestoreAllMembers()));
      document.getElementById('sbClearExes').addEventListener('click', () => runAndRefresh(eng.sandboxClearAllExes()));
      document.getElementById('sbResolveSecrets').addEventListener('click', () => runAndRefresh(eng.sandboxResolveAllSecrets()));
      document.getElementById('sbMaxMarriages').addEventListener('click', () => runAndRefresh(eng.sandboxMaxAllMarriages()));

      const bindTrigger = (id, kind) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.addEventListener('click', () => {
          const selEl = document.getElementById('sbTargetMarriage');
          const targetId = selEl ? selEl.value : 'random';
          const res = eng.sandboxTriggerEvent(kind, targetId);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          this.toast(res.msg, 'gold');
          this.renderAll();
        });
      };
      bindTrigger('sbTrigAffair', 'affair');
      bindTrigger('sbTrigTwist', 'twist');
      bindTrigger('sbTrigBirth', 'birth');
      bindTrigger('sbTrigIdentity', 'identity');
      bindTrigger('sbTrigSecret', 'secret');
      bindTrigger('sbTrigDailyMar', 'daily_marriage');
      bindTrigger('sbTrigRelapse', 'relapse');
      bindTrigger('sbTrigRandomAny', 'random_any');
      bindTrigger('sbTrigFinance', 'finance');
      bindTrigger('sbTrigFamily', 'family');
      bindTrigger('sbTrigSocial', 'social');
      bindTrigger('sbTrigFestival', 'festival');
      bindTrigger('sbTrigAgency', 'agency');
      bindTrigger('sbTrigCelebrity', 'celebrity');
      bindTrigger('sbTrigArrest', 'wedding_arrest');
      bindTrigger('sbTrigLowCompat', 'low_compat_theater');
      bindTrigger('sbTrigIntlCulture', 'intl_culture');

      for (const [id, days] of [['sbFast7',7], ['sbFastMonth',30], ['sbFast90',90]]) {
        document.getElementById(id).onclick = () => window.M3Tools.advance(days);
      }

      document.getElementById('sbSaveSpawn').addEventListener('click', () => {
        const saved = eng.updateSandboxSpawn(readSbForm());
        this.toast(saved.enabled ? `已启用沙盒客源规则：${saved.minAge}-${saved.maxAge}岁，女性${saved.femalePct}%` : '已关闭自定义规则，恢复男女平衡', 'jade');
      });
      document.getElementById('sbSpawnNow').addEventListener('click', () => {
        eng.updateSandboxSpawn(Object.assign(readSbForm(), { enabled: true }));
        document.getElementById('sbEnabled').checked = true;
        const ch = eng.spawnOneSandboxMember();
        this.toast(`已生成：${ch.name}（${ch.gender === 'F' ? '女' : '男'} · ${ch.age}岁 · ${ch.job}）`, 'gold');
        this.renderAll();
      });
      document.getElementById('sbResetSpawn').addEventListener('click', () => {
        eng.resetSandboxSpawn();
        this.openSandboxModal();
        this.toast('已恢复默认客源规则', 'jade');
      });

      document.getElementById('r4StorageToggle')?.addEventListener('click',async ev=>{
        const button=ev.currentTarget;
        button.disabled=true;
        await R4PracticeStore.toggle(eng);
        if (button.isConnected && eng.isSandbox()) this.openSandboxModal();
      });
      const updateAutonomy=change=>{
        const previous=eng.state.r4Autonomy;
        eng.state.r4Autonomy=window.R4Scheduler.getConfig(eng);
        const out=change(!previous);
        const saved=out?.ok&&eng.saveGame();
        if(!saved){
          if(previous)eng.state.r4Autonomy=previous;
          else delete eng.state.r4Autonomy;
          this.toast(out?.msg||'开关未保存，已恢复原设置。','warn');
        }
        this.openSandboxModal();
        return saved;
      };
      document.getElementById('r4AutonomyEnabled')?.addEventListener('change', ev => {
        const enabled=ev.currentTarget.checked;
        const saved=updateAutonomy(first=>{
          const out=R4Scheduler.setEnabled(eng,enabled);
          if(first&&out.ok&&enabled)R4Scheduler.setCategory(eng,'daily',true);
          return out;
        });
        if(saved)this.toast(enabled?'已开启沙盒人物自主行为':'已关闭沙盒人物自主行为并取消未提交任务','jade');
      });
      document.getElementById('a5NpcLifeOpen')?.addEventListener('click',()=>window.A5NpcLife.open(this,{back:()=>this.openSandboxModal()}));
      document.getElementById('r455Frequency')?.addEventListener('change', ev =>
        updateAutonomy(()=>R4Scheduler.setIntervalDays(eng,Number(ev.currentTarget.value))));
      document.querySelectorAll('[data-r4-autonomy-cat]').forEach(el => {
        el.addEventListener('change',()=>updateAutonomy(()=>
          R4Scheduler.setCategory(eng,el.dataset.r4AutonomyCat,el.checked)));
      });

      this.bindSaveControls(eng);
      document.getElementById('sbTransferTestSave')?.addEventListener('click',()=>{
        const panel=document.getElementById('sbSaveControls');
        panel.open=true;
        panel.querySelector('summary')?.focus({preventScroll:true});
        panel.scrollIntoView({block:'start'});
      });
    },

    renderSaveControls(){
      return `
        <details class="sb-section" id="sbSaveControls">
          <summary>💾 存档导出、导入与重开</summary>
          <div class="sb-grid" style="margin-bottom:8px;">
            <button type="button" class="btn-subtle" id="sbExportSave">下载存档 JSON</button>
            <button type="button" class="btn-subtle" id="r4Pack">下载压缩档</button>
            <button type="button" class="btn-subtle" id="sbPickSaveFile">从文件导入</button>
            <button type="button" class="btn-danger-subtle" id="sbResetNew">清空存档重开</button>
          </div>
          <input type="file" id="sbSaveFile" accept=".json,.m3z,application/json" hidden>
          <details class="sb-section">
            <summary>粘贴旧存档文字</summary>
            <textarea id="sbJsonBox" aria-label="要导入的旧存档文字" rows="4" placeholder="只用于粘贴要恢复的旧存档内容" style="width:100%;padding:8px;border:1px solid var(--border-ink);border-radius:8px;font-family:monospace;font-size:12px;"></textarea>
            <button type="button" class="btn-subtle" id="sbImportSave">导入已粘贴的存档</button>
          </details>
        </details>
      `;
    },

    openFormalSaveModal(){
      const eng=window.GameEngine;
      if(eng.isSandbox()){
        this.openModal(`<h2 class="section-heading">当前在测试沙盒</h2>
          <p><a class="btn-subtle" href="${window.M3SaveRecovery.recoveryLink()}" target="_blank" rel="noopener">查找本机存档</a></p>
          <p class="item-desc">要管理正式存档，请先返回正式进度。测试档会保留。</p>
          <button type="button" class="btn-primary" id="formalSaveExitPractice">返回正式档并管理存档</button>`);
        document.getElementById('formalSaveExitPractice').addEventListener('click',()=>{
          const out=eng.exitSandbox();this.handleSlotSwitch(out);if(out.ok)this.openFormalSaveModal();
        });
        return;
      }
      this.openModal(`<h2 class="section-heading">正式存档</h2>
        <p class="item-desc">R4 与 M3、N2 和测试沙盒分别存档。复制后各自保存，不会同步更新。</p>
        <a class="btn-subtle" href="${window.M3SaveRecovery.recoveryLink()}" target="_blank" rel="noopener">查找本机存档</a>
        <button type="button" class="btn-subtle" id="r4CopyM3">复制本机 M3 正式档</button>
        ${eng.copyN2FormalSave()?'<button type="button" class="btn-subtle" id="m3CopyN2">复制此浏览器的 N2 正式存档</button>':''}
        ${this.renderSaveControls()}
        ${eng.previousFormalCheckpoint()?'<button type="button" class="btn-subtle" id="restorePreviousFormalCheckpoint">恢复之前保存的正式档快照</button>':''}
        <button type="button" class="btn-subtle" id="formalSaveClose">关闭</button>`);
      this.bindSaveControls(eng);
      document.getElementById('formalSaveClose').addEventListener('click',()=>this.closeModal());
      document.getElementById('r4CopyM3').onclick = async event => {
        const button = event.currentTarget,info=eng.inspectM3FormalSave(),state=eng.state,slot=eng.saveSlot;
        if(!info.ok){this.toast(info.msg,'warn');return;}
        if (!await this.confirmDialog({title:'复制 M3 正式档',message:'原档第 '+info.day+' 天，在册 '+info.people+' 人。替换当前 R4 正式进度？M3 和沙盒档保持不变。',confirmLabel:'确认复制',tone:'warn'})) return;
        if(!button.isConnected||state!==eng.state||slot!==eng.saveSlot)return;
        button.disabled = true;
        try {
          if (await window.M3Backups.protect(eng,'复制前') && button.isConnected && state===eng.state && slot===eng.saveSlot &&
              !document.getElementById('modalOverlay').classList.contains('is-hidden')) {
            this.handleSlotSwitch(eng.copyM3FormalSave({expectedSource:info.source}));
          }
        } finally { button.disabled = false; }
      };
      document.getElementById('m3CopyN2')?.addEventListener('click',async ()=>{
        if(await this.confirmDialog({title:'复制 N2 正式档',message:'替换当前 R4 正式进度？N2 原档和 R4 测试档不会改动。',tone:'warn'}) && await window.M3Backups.protect(eng,'复制前'))
          this.handleSlotSwitch(eng.copyN2FormalSave({confirmed:true}));
      });
      document.getElementById('restorePreviousFormalCheckpoint')?.addEventListener('click',async ()=>{
        if(await this.confirmDialog({title:'恢复正式档',message:'用旧快照替换正式档？测试档不受影响。',tone:'warn'}) && await window.M3Backups.protect(eng,'恢复前')) this.handleSlotSwitch(eng.previousFormalCheckpoint(true));
      });
    },

    bindSaveControls(eng){
      const practice=eng.isSandbox();
      const exportButton=document.getElementById('sbExportSave');
      const backup=window.M3SaveRecovery.backupTools(()=>eng.exportSaveJSON(),practice?'R4-测试档':'R4-正式档');
      exportButton.closest('.sb-grid').after(backup.box);
      const pack=document.getElementById('r4Pack');
      const download=async compressed=>{
        const state=eng.state, slot=eng.saveSlot;
        pack.disabled=exportButton.disabled=true;
        try{
          const payload=eng.savePayload(),channel='saveDownload';
          const job=compressed?R4Worker.compressSave(payload,{channel})
            :R4Worker.exportJson(payload,{pretty:true,channel});
          const out=await job.promise;
          if(out.cancelled || !exportButton.isConnected || slot!==eng.saveSlot || eng.state!==state)return;
          if(!out.ok)throw Error('export');
          if(!compressed)return backup.prepare(true,out.result.raw);
          const link=document.createElement('a');
          link.href=URL.createObjectURL(new Blob([out.result.packed],{type:'application/octet-stream'}));
          link.download='红线事务所-R4-'+(practice?'测试档':'正式档')+'.m3z';
          link.click();
          setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        }catch{
          if(exportButton.isConnected)this.toast('后台导出失败，可点击「准备备份」另存 JSON。','warn');
        }finally{pack.disabled=exportButton.disabled=false;}
      };
      exportButton.addEventListener('click',()=>download(false));
      pack.addEventListener('click',()=>download(true));
      const applyImportedSave=async raw=>{
        if(!await this.confirmDialog({title:'导入存档',message:practice?'导入会替换测试档，继续？':'导入会替换正式档，继续？',tone:'warn'}))return;
        if (!await window.M3Backups.protect(eng,'导入前')) return;
        const res=eng.importSaveJSON(raw,'file');
        this.toast(res.msg,res.ok?'jade':'warn');
        if(res.ok){this.closeEncounter();this.closeModal();this.renderAll();}
      };
      const saveFile=document.getElementById('sbSaveFile');
      document.getElementById('sbPickSaveFile').addEventListener('click',()=>saveFile.click());
      saveFile.addEventListener('change',async()=>{
        const file=saveFile.files?.[0],slot=eng.saveSlot;
        saveFile.value='';
        if(!file)return;
        let raw;
        try{raw=await file.text();}
        catch{this.toast('读取存档文件失败，当前存档没有改动。','warn');return;}
        if(saveFile.isConnected&&slot===eng.saveSlot)applyImportedSave(raw);
      });
      document.getElementById('sbImportSave').addEventListener('click',()=>{
        applyImportedSave(document.getElementById('sbJsonBox')?.value||'');
      });
      document.getElementById('sbResetNew').addEventListener('click', async () => {
        if(!await this.confirmDialog({title:'重开存档',message:practice?'只清空测试档，正式档不变。继续？':'确定清空当前正式进度并重开？建议先导出存档。',tone:'warn'}))return;
        if (!await window.M3Backups.protect(eng,'重开前')) return;
        eng.newGame();
        this.closeEncounter();
        this.switchWorldView('scene', 'shop');
        this.closeModal();
        this.renderAll();
        this.toast('已切换到新开局；若页面提示没有保存，请先导出本页进度。', 'jade');
      });
    },

    toastWithDeltas(text, deltas = null, type = '') {
      const stack = document.getElementById('toastStack');
      if (!stack) return;
      const pills = this.formatDeltaPills(deltas);
      if (!pills.length) {
        this.toast(text, type);
        return;
      }
      const el = document.createElement('div');
      el.className = 'toast-msg ' + (type || '');
      const mainLine = document.createElement('div');
      mainLine.textContent = text;
      el.appendChild(mainLine);
      const pillRow = document.createElement('div');
      pillRow.className = 'toast-deltas';
      pills.forEach((p) => {
        const span = document.createElement('span');
        span.className = 'delta-pill ' + (p.pos ? 'is-pos' : 'is-neg');
        span.textContent = p.text;
        pillRow.appendChild(span);
      });
      el.appendChild(pillRow);
      stack.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 220ms ease';
        setTimeout(() => el.remove(), 240);
      }, 4600);
    },

    toast(text, type = '') {
      const stack = document.getElementById('toastStack');
      if (!stack) return;
      const el = document.createElement('div');
      el.className = 'toast-msg ' + (type || '');
      el.textContent = text;
      stack.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 220ms ease';
        setTimeout(() => el.remove(), 240);
      }, 3400);
    }
  };

  window.GameUI = UI;
})();
