'use strict';
// Store only a weak reference to the last rendered save, so a slot change
// cannot keep a large previous game alive through a dormant tab.
const m3DossierPages = new WeakMap();
const r4DossierFilters = new WeakMap();
Object.assign(window.GameUI, {
    renderDossiers() {
      const pane = document.getElementById('pane-dossiers');
      const s = window.GameEngine.state;
      const cfg = window.GAME_CONFIG;

      // 当前像素场景里可直接呼叫交谈的人物快捷栏（兼顾无障碍与快速操作）
      const sceneEnts = (this.world?.entities || []).filter(e => ['walkin', 'candidate', 'key_npc'].includes(e.type));

      if(this.dossierTarget)r4DossierFilters.delete(s);
      const advanced=r4DossierFilters.get(s)||{};
      const publicIds=rows=>new Set((rows||[]).filter(r=>r&&!r.hidden&&!r.anonymous&&!r.archived&&!r.ended).flatMap(r=>[r.male?.id,r.female?.id]).filter(Boolean));
      const married=publicIds((s.marriages||[]).filter(r=>!GameEngine.isMarriageArchived(r))),dating=publicIds(s.dating),friends=publicIds(s.friends);
      const filterRow=m=>({name:m.name,gender:m.gender,age:m.age,job:m.job,district:m.district,group:m.dossierGroup,relation:married.has(m.id)?'已婚':dating.has(m.id)?'交往':friends.has(m.id)?'朋友':'在册'});
      const filtered = s.members.filter((m) => {
        if(!window.R4PeopleFilters.matches(filterRow(m),advanced))return false;
        if (this.dossierFilter === 'starred') return Boolean(m.starred);
        if (this.dossierFilter === 'M') return m.gender === 'M';
        if (this.dossierFilter === 'F') return m.gender === 'F';
        if (this.dossierFilter === 'rare') return Boolean(m.isRareOccupation);
        if (this.dossierFilter === 'senior') return m.age >= 50;
        if (this.dossierFilter === 'pregnant') return Boolean(m.isUnmarriedPregnant);
        if (this.dossierFilter === 'same_sex') return window.RelationshipOrientation.sameAllowed(m);
        if (this.dossierFilter === 'no_ex') return !(Array.isArray(m.exes) && m.exes.length > 0);
        if (this.dossierFilter === 'prefer_no_ex') return Boolean(m.preferNoEx);
        if (this.dossierFilter === 'prefer_intl') return Boolean(m.preferIntl);
        if (this.dossierFilter === 'has_ex') return Array.isArray(m.exes) && m.exes.length > 0;
        return true;
      });

      const starFirst = (cmp) => (a, b) => {
        const sDiff = (b.starred ? 1 : 0) - (a.starred ? 1 : 0);
        return sDiff !== 0 ? sDiff : cmp(a, b);
      };
      if (this.dossierSort === 'age_asc') filtered.sort(starFirst((a, b) => a.age - b.age));
      else if (this.dossierSort === 'age_desc') filtered.sort(starFirst((a, b) => b.age - a.age));
      else if (this.dossierSort === 'patience_asc') filtered.sort(starFirst((a, b) => (a.patience || 0) - (b.patience || 0)));
      else if (this.dossierSort === 'charm_desc') filtered.sort(starFirst((a, b) => ((b.charmTags || []).length * 10 + (b.appTier || 0)) - ((a.charmTags || []).length * 10 + (a.appTier || 0))));
      else if (this.dossierSort === 'trust_desc') filtered.sort(starFirst((a, b) => (b.trust || 0) - (a.trust || 0)));
      else filtered.sort(starFirst(() => 0));

      const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase();
      const terms = normalize(this.dossierSearch).trim().split(/\s+/).filter(Boolean);
      const matches = terms.length ? filtered.filter(m => {
        const text = normalize([m.name, m.job, m.district, m.dossierGroup].join(' '));
        return terms.every(word => text.includes(word));
      }) : filtered;
      const size = 20, pages = Math.max(1, Math.ceil(matches.length / size));
      const key = JSON.stringify([this.dossierFilter, this.dossierSort, this.dossierSearch || '',advanced]);
      const last = m3DossierPages.get(s);
      let current = last?.key === key ? last.page : 0;
      if (this.dossierTarget) {
        const target = matches.findIndex(m => m.id === this.dossierTarget);
        current = Math.max(0, Math.floor(target / size));
        this.dossierTarget = null;
      }
      const page = Math.min(current, pages - 1);
      m3DossierPages.set(s,{key,page});
      const rows = matches.slice(page * size, (page + 1) * size);
      const pager = pages < 2 ? '' : `<div class="m3-pager">
        <button class="btn-subtle" data-dossier-page="-1" ${page ? '' : 'disabled'}>上一页</button>
        <span>${page + 1} / ${pages}</span>
        <button class="btn-subtle" data-dossier-page="1" ${page + 1 < pages ? '' : 'disabled'}>下一页</button>
      </div>`;

      const engine=window.GameEngine,slot=engine.saveSlot;
      const plan=!s.n2?.actorId&&engine.streetRegistrationPlan();
      pane.innerHTML = `
        ${s.pausedOrders ? `
          <div class="paused-banner">
            <span>⏸ <strong>当前暂停接单中</strong> · 自动上门新客已暂停，专心服务现有会员</span>
            <button type="button" class="btn-subtle" id="btnResumeFromDossier" style="font-size:12px;">恢复接单</button>
          </div>
        ` : ''}
        ${plan?`<section class="county-plan" aria-label="全街区入会">
          <button type="button" class="btn-primary" id="registerAllStreet" ${plan.people.length?'':'disabled'}>一键加入会员 · 全街区</button>
          <p class="item-desc" id="streetRegistrationInfo" role="status">${plan.people.length?
            `共 ${plan.districts} 个街区 · 可登记 ${plan.people.length} 人 · 预计收入 ¥${plan.fee.toLocaleString('zh-CN')}。含未搭话的路人。`:
            '暂无可登记的街区人物，可推进时段后再看。'}</p>
        </section>`:''}
        <h2 class="section-heading">当前街景在场人物（点击可直接走过去交谈）</h2>
        ${sceneEnts.length === 0 ? `<p class="item-desc" style="margin-bottom:14px;">当前场景暂无未接待路人，可推进时段或去其他街区逛逛。</p>` : `
          <div class="scene-entities-grid">
            ${sceneEnts.map((e) => `
              <div class="scene-entity-card" data-scene-entity="${e.id}">
                <div class="scene-entity-top">
                  <div class="avatar-thumb clickable-avatar" data-profile-entity="${e.id}" title="点击头像查看资料">${window.PortraitEngine.renderPortraitSVG(e.char, { mode: 'avatar' })}</div>
                  <div class="item-main">
                    <p class="item-title">${e.name}</p>
                    <p class="item-desc">${e.badge || '点击走近搭话'}</p>
                  </div>
                </div>
                <button type="button" class="btn-subtle scene-entity-btn" data-walk-talk="${e.id}">走近交谈</button>
              </div>
            `).join('')}
          </div>
        `}

        <div class="filter-bar filter-bar-sticky">
          <h2 class="section-heading" style="margin:0;">已建档会员册 (${s.members.length})</h2>
          <div class="segmented-control filter-chips-wrap">
            <button type="button" class="seg-btn ${this.dossierFilter === 'all' ? 'is-active' : ''}" data-df="all">全部</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'starred' ? 'is-active' : ''}" data-df="starred">★星标</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'M' ? 'is-active' : ''}" data-df="M">男客</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'F' ? 'is-active' : ''}" data-df="F">女客</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'rare' ? 'is-active' : ''}" data-df="rare">罕见</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'senior' ? 'is-active' : ''}" data-df="senior">银发</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'pregnant' ? 'is-active' : ''}" data-df="pregnant">准妈妈</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'same_sex' ? 'is-active' : ''}" data-df="same_sex">可同性匹配</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'no_ex' ? 'is-active' : ''}" data-df="no_ex">无前任</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'prefer_no_ex' ? 'is-active' : ''}" data-df="prefer_no_ex">介意前任</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'prefer_intl' ? 'is-active' : ''}" data-df="prefer_intl">偏好跨国恋</button>
            <button type="button" class="seg-btn ${this.dossierFilter === 'has_ex' ? 'is-active' : ''}" data-df="has_ex">有前任</button>
          </div>
          <select id="dossierSortSelect" class="polaroid-select" style="width:auto;margin:0;font-size:12px;padding:3px 6px;" aria-label="会员排序">
            <option value="default" ${this.dossierSort === 'default' ? 'selected' : ''}>默认排序</option>
            <option value="age_asc" ${this.dossierSort === 'age_asc' ? 'selected' : ''}>年龄升序</option>
            <option value="age_desc" ${this.dossierSort === 'age_desc' ? 'selected' : ''}>年龄降序</option>
            <option value="patience_asc" ${this.dossierSort === 'patience_asc' ? 'selected' : ''}>耐心最低</option>
            <option value="charm_desc" ${this.dossierSort === 'charm_desc' ? 'selected' : ''}>魅力优先</option>
            <option value="trust_desc" ${this.dossierSort === 'trust_desc' ? 'selected' : ''}>信任最高</option>
          </select>
          ${(() => {
            const unrev = window.GameEngine.countUnrevealedMembers ? window.GameEngine.countUnrevealedMembers() : 0;
            return `<button type="button" class="btn-subtle" id="btnRevealAllMembers" style="font-size:12px;padding:4px 10px;" ${unrev === 0 ? 'disabled' : ''} title="花费 ¥100 一次性解锁全部在册会员的性格、家底细分与隐藏心事">${unrev > 0 ? '🔍 一键摸底全员 (-¥100 · 待摸底 ' + unrev + '人)' : '✓ 全员信息已摸底'}</button>`;
          })()}
        </div>

        <div class="dossier-search-bar" role="search" aria-label="搜索建档会员">
          <label for="dossierMemberSearch">搜索建档会员</label>
          <div class="dossier-search-controls">
            <input type="search" id="dossierMemberSearch" value="${this.escapeAttr(this.dossierSearch||'')}" placeholder="姓名、职业、地区或分组" maxlength="80" autocomplete="off" />
            <button type="button" class="btn-subtle" id="dossierClearSearch">清除</button>
          </div>
          <details ${Object.values(advanced).some(Boolean)?'open':''}><summary>高级筛选</summary><div data-r4-dossier-filters></div></details>
          <p id="dossierSearchStatus" class="item-desc" role="status"></p>
        </div>
        <p class="empty-state-box is-hidden" id="dossierSearchEmpty">没有符合搜索的会员。可修改关键词或切换筛选。</p>
        <div>
          ${pager}
          ${filtered.length === 0 ? `
            <div class="empty-state-box">
              <p class="item-desc" style="margin:0 0 8px;">当前筛选条件下暂无会员。</p>
              <button type="button" class="btn-subtle" id="btnResetDossierFilter">查看全部会员</button>
            </div>
          ` : rows.map((m) => {
            const appObj = cfg.APPEARANCE_TIERS[m.appTier] || cfg.APPEARANCE_TIERS[2];
            const wObj = cfg.WEALTH_TIERS[m.wealthTier] || cfg.WEALTH_TIERS[2];
            const tName = m.knownMainTrait ? (cfg.MAIN_TRAITS[m.mainTrait] || cfg.MAIN_TRAITS.honest).name : '性格待摸底';
            const hObj = cfg.HIDDEN_TRAITS.find(h => h.id === m.hiddenTrait);
            return `
              <div class="dossier-row" data-dossier-card="${m.id}">
                <div class="avatar-thumb clickable-avatar" data-profile-id="${m.id}" title="点击头像查看资料与使用道具">${window.PortraitEngine.renderPortraitSVG(m, { mode: 'avatar' })}</div>
                <div class="item-main">
                  <p class="item-title">
                    ${m.name} · ${m.gender === 'F' ? '女' : '男'} · ${m.age}岁
                    <span class="marriage-badge ${(m.marriageCount || 0) === 0 ? 'is-unmarried' : ''}">${window.GameEngine.formatMarriageCount(m, false)}</span>
                    ${m.hiddenIdentity ? ` <span class="identity-badge" title="${m.hiddenIdentity.summary || ''}">🔍 ${m.hiddenIdentity.badge}</span>` : ''}${m.divorcedReturn ? ' · 离婚归来' : ''}${m.needsVerify ? ' · 待核验' : ''}${m.needsParentConfirm ? ' · 父母代报' : ''}
                  </p>
                  <p class="item-desc">
                    ${m.job}${(Array.isArray(m.occupationHistory) && m.occupationHistory.length > 0) ? ' <span style="opacity:0.78;font-size:11px;" title="历史职业：' + this.escapeAttr(m.occupationHistory.map(h => typeof h === 'string' ? h : h.job).join(' → ')) + '">（曾任：' + m.occupationHistory.map(h => typeof h === 'string' ? h : h.job).slice(-2).join('→') + '）</span>' : ''} · 外观${m.gender === 'F' ? appObj.labelF : appObj.labelM} · 家境${wObj.name}${m.knownWealthSub ? '(' + m.wealthSub + ')' : ''} · ${tName}
                  </p>
                  <p class="item-desc">
                    意愿 ${m.willingness} / 耐心 ${m.patience} · ${m.preferFirstMarriage ? '只找头婚 · ' : ''}${m.preferNoEx ? '介意有前任 · ' : ''}${m.preferIntl ? '偏好跨国恋 · ' : ''}${(Array.isArray(m.exes) && m.exes.length > 0) ? `<span class="ex-badge" title="${this.escapeAttr(m.exes.map(x => (x.label || (x.relationType === 'spouse' ? '前配偶' : '前任')) + '：' + x.name + (x.relationType === 'spouse' && x.yearsMarried >= 1 ? '(婚' + x.yearsMarried + '年)' : '')).join('、'))}">${(() => { const sc = m.exes.filter(x => x.relationType === 'spouse').length; const dc = m.exes.length - sc; return [sc ? '前配偶×' + sc : '', dc ? '前任×' + dc : ''].filter(Boolean).join('·') || ('前任×' + m.exes.length); })()}</span> · ` : ''}${m.orientation === 'bisexual' ? '双性取向 · ' : m.orientation === 'same_sex' ? '同性取向 · ' : ''}${m.isUnmarriedPregnant ? '未婚先孕准妈妈 · ' : ''}${(m.charmTags && m.charmTags.length) ? m.charmTags.join('/') + ' · ' : ''}${m.isRareOccupation ? (m.careerResetDone ? '已帮扶转行 · ' : '罕见经历 · ') : ''}${m.lifeAttrs ? m.lifeAttrs.housing + ' · ' + m.lifeAttrs.habit + ' · ' : ''}${m.unlockedHidden && hObj ? '心事：' + hObj.name : (m.needsParentConfirm ? '待确认本人意愿' : '隐藏心事未解锁')}
                  </p>
                </div>
                <div class="dossier-actions">
                  <button type="button" class="btn-star ${m.starred ? 'is-starred' : ''}" data-star-id="${m.id}" title="${m.starred ? '取消星标重点跟进' : '标记星标重点跟进'}" aria-label="星标重点跟进">${m.starred ? '★' : '☆'}</button>
                  <button type="button" class="btn-subtle" data-dossier-tea="${m.id}">看茶深聊</button>
                  <button type="button" class="btn-primary" data-dossier-pin="${m.id}">上牵线板</button>
                  <button type="button" class="btn-danger-subtle" data-refund-id="${m.id}">退费退会</button>
                </div>
              </div>
            `;
          }).join('')}
          ${pager}
        </div>
      `;

      pane.querySelector('#registerAllStreet')?.addEventListener('click',event=>{
        const button=event.currentTarget;
        if(!button.isConnected||button.disabled||engine.state!==s||engine.saveSlot!==slot||s.n2?.actorId)return;
        button.disabled=true;
        const result=engine.registerAllStreetMembers(plan);
        this.world?.rebuildEntities();
        this.renderAll();
        this.toast(result.code==='storage'?'存档写入失败，整批入会已撤回，请重试。':result.msg,result.ok?'jade':'warn');
      });

      pane.querySelectorAll('[data-profile-id]').forEach((el) => {
        el.addEventListener('click', () => {
          this.openCharacterProfileModal(el.dataset.profileId);
        });
      });

      const search=pane.querySelector('#dossierMemberSearch'),clear=pane.querySelector('#dossierClearSearch');
      const searchStatus=pane.querySelector('#dossierSearchStatus'),noSearchResult=pane.querySelector('#dossierSearchEmpty');
      const filterRoot=pane.querySelector('[data-r4-dossier-filters]');
      const filterControl=window.R4PeopleFilters.mount(filterRoot,s.members.map(filterRow),()=>{
        r4DossierFilters.set(s,filterControl.read());
        this.renderDossiers();
        const details=pane.querySelector('[data-r4-dossier-filters]')?.closest('details');
        if(details)details.open=true;
      },{initial:advanced});
      searchStatus.textContent = `显示 ${matches.length} 位／当前筛选 ${filtered.length} 位`;
      clear.disabled = !search.value;
      noSearchResult.classList.toggle('is-hidden', !filtered.length || matches.length > 0);
      const updateSearch = () => {
        if (!search.isConnected || search.value === (this.dossierSearch || '')) return;
        this.dossierSearch = search.value;
        const cursor = search.selectionStart;
        this.renderDossiers();
        const input = pane.querySelector('#dossierMemberSearch');
        input.focus({preventScroll:true});
        input.setSelectionRange(cursor, cursor);
      };
      search.addEventListener('input', e => { if (!e.isComposing) updateSearch(); });
      search.addEventListener('compositionend', updateSearch);
      clear.onclick = () => { search.value = ''; updateSearch(); };
      pane.querySelectorAll('[data-dossier-page]').forEach(button => {
        button.onclick = () => {
          m3DossierPages.set(s,{key,page:page + Number(button.dataset.dossierPage)});
          this.renderDossiers();
          pane.querySelector('.dossier-search-bar').scrollIntoView({block:'center'});
        };
      });

      pane.querySelectorAll('[data-profile-entity]').forEach((el) => {
        el.addEventListener('click', () => {
          const ent = (this.world?.entities || []).find(e => e.id === el.dataset.profileEntity);
          if (ent && ent.char) this.openCharacterProfileModal(ent.char);
        });
      });

      const resumeD = document.getElementById('btnResumeFromDossier');
      if (resumeD) {
        resumeD.addEventListener('click', () => {
          const res = window.GameEngine.togglePausedOrders(false);
          this.toast(res.msg, 'jade');
          this.renderAll();
        });
      }

      const revealAllBtn = document.getElementById('btnRevealAllMembers');
      if (revealAllBtn) {
        revealAllBtn.addEventListener('click', () => {
          const res = window.GameEngine.revealAllMembersInfo(100);
          if (!res.ok) {
            window.AudioSys.play('warn');
            this.toast(res.msg, 'warn');
            return;
          }
          window.AudioSys.play('match');
          this.toast(res.msg, 'gold');
          this.renderAll();
        });
      }

      const sortSel = document.getElementById('dossierSortSelect');
      if (sortSel) {
        sortSel.addEventListener('change', (e) => {
          this.dossierSort = e.target.value;
          this.renderDossiers();
        });
      }

      pane.querySelectorAll('[data-star-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = window.GameEngine.toggleStarMember(b.dataset.starId);
          if (res.ok) {
            this.toast(res.starred ? `★ 已将「${res.name}」设为星标重点跟进` : `已取消「${res.name}」星标`, 'gold');
            this.renderAll();
          } else this.toast(res.msg,'warn');
        });
      });

      const resetDf = document.getElementById('btnResetDossierFilter');
      if (resetDf) {
        resetDf.addEventListener('click', () => {
          this.dossierFilter = 'all';
          this.dossierSearch = '';
          r4DossierFilters.delete(s);
          this.renderDossiers();
        });
      }

      pane.querySelectorAll('[data-refund-id]').forEach((b) => {
        b.addEventListener('click', () => {
          this.openRefundModal(b.dataset.refundId);
        });
      });

      pane.querySelectorAll('[data-df]').forEach((b) => {
        b.addEventListener('click', () => {
          this.dossierFilter = b.dataset.df;
          this.renderDossiers();
        });
      });

      pane.querySelectorAll('[data-walk-talk]').forEach((b) => {
        b.addEventListener('click', () => {
          const ent = (this.world?.entities || []).find(e => e.id === b.dataset.walkTalk);
          if (ent && this.world) {
            this.switchWorldView('scene');
            this.world.player.tx = ent.standX || ent.x;
            this.world.player.ty = ent.standY || ent.y + 8;
            this.world.player.pendingTarget = ent;
          }
        });
      });

      pane.querySelectorAll('[data-dossier-tea]').forEach((b) => {
        b.addEventListener('click', () => {
          const ch = s.members.find(m => m.id === b.dataset.dossierTea);
          if (ch) {
            window.AudioSys.play('tea');
            this.openEncounter({ type: 'member_visit', char: ch, x: 156, y: 120 });
          }
        });
      });

      pane.querySelectorAll('[data-dossier-pin]').forEach((b) => {
        b.addEventListener('click', () => {
          const ch = s.members.find(m => m.id === b.dataset.dossierPin);
          if (ch) {
            window.AudioSys.play('thread');
            if (window.RelationshipOrientation.sameAllowed(ch) || ch.gender === 'M') {
              s.selectedMaleId = ch.id;
              if (ch.orientation === 'same_sex') {
                const sameCands = s.members.filter(x => x.status === 'single' && x.id !== ch.id && x.gender === ch.gender);
                sameCands.sort((a, b) => Number(window.RelationshipOrientation.accepts(b,ch)) - Number(window.RelationshipOrientation.accepts(a,ch)));
                if (sameCands.length > 0) s.selectedFemaleId = sameCands[0].id;
              }
            } else {
              s.selectedFemaleId = ch.id;
            }
            this.setTab('matchboard');
          }
        });
      });
    },
});
