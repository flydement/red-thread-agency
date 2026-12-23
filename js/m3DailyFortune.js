'use strict';
// 红线锦囊 · 每日签运、轻挑战与公开速配灵感 (M3.222)
// Purely deterministic per-day hash (never consumes legacy Math.random stream).
// Uses R4Tx.runBatch for rollback-safe reward settlement; exposes zero private/adult data.
(() => {
  const FORTUNES = Object.freeze([
    { id: 'f01', code: '第一签', tier: '上上签', tone: 'top', title: '红线逢春', verse: '东风先拂老街槐，千里良缘一线开。', tip: '宜主动梳理名册，多留意同街区单身。', district: '老街巷', money: 800, energy: 8 },
    { id: 'f02', code: '第二签', tier: '上上签', tone: 'top', title: '喜鹊登枝', verse: '晨光未落鹊先鸣，案上红笺自有名。', tip: '宜安排一次轻松约会，顺水推舟更容易。', district: '河滨公园', money: 700, energy: 8 },
    { id: 'f03', code: '第三签', tier: '上签', tone: 'good', title: '双鱼戏水', verse: '浅水清波映并肩，一言合拍胜千言。', tip: '性格契合比排场更重要，先聊日常最稳。', district: '东门菜市', money: 500, energy: 6 },
    { id: 'f04', code: '第四签', tier: '上签', tone: 'good', title: '桂香盈袖', verse: '青石巷口暮色温，笑谈半日意先亲。', tip: '宜做一回牵线复盘，稳住已有关系。', district: '老街巷', money: 500, energy: 6 },
    { id: 'f05', code: '第五签', tier: '上签', tone: 'good', title: '金梭织锦', verse: '细数经纬莫急躁，锦缎成时满堂春。', tip: '给犹豫的双方多一点时间，耐心有回报。', district: '城西工业园', money: 450, energy: 6 },
    { id: 'f06', code: '第六签', tier: '上签', tone: 'good', title: '明灯照巷', verse: '街灯一盏暖归人，小本生财岁岁新。', tip: '留意待办事项，及时处理可少走弯路。', district: '商业街', money: 450, energy: 5 },
    { id: 'f07', code: '第七签', tier: '中吉', tone: 'mid', title: '青梅煮茶', verse: '半盏清茶慢品香，细水长流见真章。', tip: '不求一蹴而就，先把朋友关系铺垫好。', district: '茶楼', money: 350, energy: 5 },
    { id: 'f08', code: '第八签', tier: '中吉', tone: 'mid', title: '柳暗花明', verse: '转角忽闻笑语声，莫辞小步访新邻。', tip: '多去不同街区走走，或许能遇见新面孔。', district: '河滨公园', money: 350, energy: 5 },
    { id: 'f09', code: '第九签', tier: '中吉', tone: 'mid', title: '和风细雨', verse: '润物无声情渐笃，小事用心最动人。', tip: '账本保持宽裕，关键时刻才不慌。', district: '商业街', money: 300, energy: 4 },
    { id: 'f10', code: '第十签', tier: '中吉', tone: 'mid', title: '并蒂微开', verse: '花苞初绽需温护，莫催春风自有时。', tip: '尊重彼此意愿，强扭不如两情相悦。', district: '东门菜市', money: 300, energy: 4 },
    { id: 'f11', code: '第十一签', tier: '平吉', tone: 'calm', title: '守拙安常', verse: '平安二字值千金，静待佳音入小门。', tip: '今日适合整理档案与分组，打好基础。', district: '事务所', money: 250, energy: 4 },
    { id: 'f12', code: '第十二签', tier: '平吉', tone: 'calm', title: '松烟墨暖', verse: '案头清净心自宽，明日红丝更好牵。', tip: '早些收工歇息，蓄力迎接明天的新委托。', district: '事务所', money: 200, energy: 3 }
  ]);

  const GOAL_DEFS = Object.freeze([
    { id: 'draw_fortune', title: '今日求签', reward: 200, descAgency: '摇出一支今日红线签。', descPersonal: '摇出一支今日个人签。' },
    { id: 'roster_care', title: '人缘常在', reward: 300, descAgency: '在册成年单身不少于 2 位。', descPersonal: '当前精力保持在 30 点以上。' },
    { id: 'treasury_safe', title: '账本稳健', reward: 300, descAgency: '事务所经费不少于 ¥3,000。', descPersonal: '个人钱包余额不少于 ¥1,000。' }
  ]);

  const E = () => window.GameEngine;
  const N = () => window.N2;
  const esc = v => window.GameUI?.escapeAttr ? window.GameUI.escapeAttr(v) : String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function hashSeed(parts) {
    let h = 2166136261;
    const text = JSON.stringify(parts);
    for (let i = 0; i < text.length; i++) {
      h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    }
    return h >>> 0;
  }

  function fortuneForDay(day, year = 1, scope = 'agency') {
    const idx = hashSeed(['m3DailyFortune', day, year, scope]) % FORTUNES.length;
    return FORTUNES[idx];
  }

  function actorScope(eng) {
    return window.N2?.selectedId?.() || 'agency';
  }

  function ensureStore(eng) {
    const s = eng.state;
    const scope = actorScope(eng);
    const key = scope === 'agency' ? 'agency' : 'p:' + scope;
    if (!s.m3DailyFortune || typeof s.m3DailyFortune !== 'object') {
      s.m3DailyFortune = {};
    }
    const slot = s.m3DailyFortune[key];
    if (!slot || slot.day !== s.day) {
      const history = Array.isArray(slot?.history) ? slot.history.slice(0, 7) : [];
      s.m3DailyFortune[key] = { day: s.day, drawn: false, fortuneId: null, claimed: [], history };
    }
    return { bucket: s.m3DailyFortune[key], key, isPersonal: scope !== 'agency', actorId: scope !== 'agency' ? scope : null };
  }

  function getToday(eng = E()) {
    if (!eng?.state) return null;
    const { bucket, isPersonal, actorId } = ensureStore(eng);
    const fortune = bucket.drawn
      ? (FORTUNES.find(f => f.id === bucket.fortuneId) || fortuneForDay(eng.state.day, eng.state.year, actorId || 'agency'))
      : null;
    return { day: eng.state.day, drawn: Boolean(bucket.drawn), fortune, claimed: [...(bucket.claimed || [])], history: [...(bucket.history || [])], isPersonal, actorId };
  }

  function saveAction(eng, apply, lockKey) {
    const runSave = () => (typeof eng.saveGame === 'function' ? eng.saveGame() !== false : true);
    if (window.R4Tx?.runBatch) {
      const targets = [[eng.state, ['m3DailyFortune', 'money', 'stats']]];
      const aid = actorScope(eng);
      if (aid !== 'agency' && N()?.profile) {
        targets.push([N().profile(aid), ['personalBalance', 'energy', 'staminaReserve347']]);
      }
      return window.R4Tx.runBatch('daily_fortune', {
        lockKey,
        snapshotTargets: targets,
        apply,
        save: runSave,
        failMsg: '存档未成功，奖励未发放。'
      });
    }
    const res = apply();
    if (!res.ok) return res;
    if (!runSave()) return { ok: false, msg: '存档未成功，奖励未发放。' };
    return res;
  }

  function drawToday(eng = E()) {
    if (!eng?.state) return { ok: false, msg: '存档尚未就绪。' };
    const { bucket, key, isPersonal, actorId } = ensureStore(eng);
    if (bucket.drawn) return { ok: false, msg: '今天已经抽过签了，明天再来吧。' };
    const fortune = fortuneForDay(eng.state.day, eng.state.year, actorId || 'agency');
    const prevStats = eng.state.stats ? { ...eng.state.stats } : null;
    const prevHistory = Array.isArray(bucket.history) ? [...bucket.history] : [];
    const out = saveAction(eng, () => {
      let note = '';
      if (isPersonal && actorId && N()) {
        const half = Math.round(fortune.money / 2);
        const cap = N().energyCap?.(actorId) ?? 100;
        const curE = N().getEnergy?.(actorId) ?? 0;
        const gainE = Math.max(0, Math.min(fortune.energy, cap - curE));
        if (half > 0) N().credit?.(half, actorId, { source: 'personal' });
        if (gainE > 0) N().setEnergy?.(actorId, curE + gainE);
        note = `个人钱包 +¥${half}` + (gainE > 0 ? `，精力 +${gainE}` : '（精力已满）');
      } else {
        eng.state.money = (Number(eng.state.money) || 0) + fortune.money;
        if (eng.state.stats) eng.state.stats = { ...eng.state.stats, totalIncome: (Number(eng.state.stats.totalIncome) || 0) + fortune.money };
        note = `事务所经费 +¥${fortune.money}`;
      }
      eng.state.m3DailyFortune = {
        ...eng.state.m3DailyFortune,
        [key]: {
          ...bucket,
          drawn: true,
          fortuneId: fortune.id,
          history: [{ day: eng.state.day, code: fortune.code, tier: fortune.tier, title: fortune.title }, ...prevHistory].slice(0, 7)
        }
      };
      return { ok: true, fortune, msg: `抽得${fortune.code}「${fortune.title}」（${fortune.tier}）· ${note}。` };
    }, `daily_fortune:draw:${key}:${eng.state.day}`);
    if (!out.ok && prevStats && eng.state.stats) eng.state.stats = prevStats;
    return out;
  }

  function evaluateGoals(eng = E()) {
    const s = eng.state;
    const { bucket, isPersonal, actorId } = ensureStore(eng);
    const eligibleSingles = (s.members || []).filter(m => m && Number.isFinite(m.age) && m.age >= 18 && m.status === 'single' && !m.dead && !m.deceased && !m.arrested).length;
    const curEnergy = isPersonal && actorId && N()?.getEnergy ? N().getEnergy(actorId) : 0;
    const curBalance = isPersonal && actorId && N()?.balance ? N().balance(actorId, 'personal') : (Number(s.money) || 0);
    return GOAL_DEFS.map(def => {
      let progress = 0, target = 1, done = false;
      if (def.id === 'draw_fortune') {
        progress = bucket.drawn ? 1 : 0;
        done = bucket.drawn;
      } else if (def.id === 'roster_care') {
        target = isPersonal ? 30 : 2;
        progress = isPersonal ? Math.min(target, curEnergy) : Math.min(target, eligibleSingles);
        done = isPersonal ? curEnergy >= 30 : eligibleSingles >= 2;
      } else if (def.id === 'treasury_safe') {
        target = isPersonal ? 1000 : 3000;
        progress = Math.min(target, Math.max(0, Math.round(curBalance)));
        done = curBalance >= target;
      }
      return {
        ...def,
        desc: isPersonal ? def.descPersonal : def.descAgency,
        progress,
        target,
        done,
        claimed: Array.isArray(bucket.claimed) && bucket.claimed.includes(def.id)
      };
    });
  }

  function claimGoal(goalId, eng = E()) {
    if (!eng?.state) return { ok: false, msg: '存档尚未就绪。' };
    const { bucket, key, isPersonal, actorId } = ensureStore(eng);
    const goal = evaluateGoals(eng).find(g => g.id === goalId);
    if (!goal) return { ok: false, msg: '未找到该小目标。' };
    if (goal.claimed) return { ok: false, msg: '这项奖励今天已经领取过了。' };
    if (!goal.done) return { ok: false, msg: '尚未达成条件。' };
    const prevClaimed = Array.isArray(bucket.claimed) ? [...bucket.claimed] : [];
    const prevStats = eng.state.stats ? { ...eng.state.stats } : null;
    const out = saveAction(eng, () => {
      if (isPersonal && actorId && N()) {
        N().credit?.(goal.reward, actorId, { source: 'personal' });
      } else {
        eng.state.money = (Number(eng.state.money) || 0) + goal.reward;
        if (eng.state.stats) eng.state.stats = { ...eng.state.stats, totalIncome: (Number(eng.state.stats.totalIncome) || 0) + goal.reward };
      }
      eng.state.m3DailyFortune = {
        ...eng.state.m3DailyFortune,
        [key]: { ...bucket, claimed: [...prevClaimed, goalId] }
      };
      return { ok: true, msg: `已领取「${goal.title}」奖励 +¥${goal.reward}。` };
    }, `daily_fortune:goal:${key}:${eng.state.day}:${goalId}`);
    if (!out.ok && prevStats && eng.state.stats) eng.state.stats = prevStats;
    return out;
  }

  function claimAllGoals(eng = E()) {
    if (!eng?.state) return { ok: false, count: 0, total: 0, msg: '存档尚未就绪。' };
    const ready = evaluateGoals(eng).filter(g => g.done && !g.claimed);
    if (!ready.length) return { ok: false, count: 0, total: 0, msg: '暂无可领取的小目标奖励。' };
    let count = 0, total = 0;
    for (const g of ready) {
      const res = claimGoal(g.id, eng);
      if (!res.ok) {
        return count > 0
          ? { ok: true, count, total, msg: `已领取 ${count} 项共 +¥${total}（其余未完成：${res.msg}）` }
          : { ok: false, count: 0, total: 0, msg: res.msg };
      }
      count++;
      total += g.reward;
    }
    return { ok: true, count, total, msg: `一键领取 ${count} 项小目标奖励，共 +¥${total}。` };
  }

  // Strictly read-only, adult-only, single-only, public-attribute-only spotlight pairs.
  function findSpotlightPairs(eng = E(), maxCount = 3) {
    const s = eng?.state;
    if (!s || actorScope(eng) !== 'agency') return [];
    const blockedUnderage = eng.matchboardUnderageFriendIds ? eng.matchboardUnderageFriendIds() : new Set();
    const ok = p => p && p.id && Number.isFinite(p.age) && p.age >= 18 && p.status === 'single' &&
      !p.dead && !p.deceased && !p.arrested && !blockedUnderage.has(p.id) &&
      !window.MonasticLife?.isUnavailable?.(eng, p.id);
    const males = (s.members || []).filter(p => ok(p) && p.gender === 'M');
    const females = (s.members || []).filter(p => ok(p) && p.gender === 'F');
    if (!males.length || !females.length) return [];
    const startM = hashSeed(['spotlightM', s.day, s.year]) % males.length;
    const startF = hashSeed(['spotlightF', s.day, s.year]) % females.length;
    const candidates = [];
    for (let i = 0; i < Math.min(8, males.length); i++) {
      const m = males[(startM + i) % males.length];
      for (let j = 0; j < Math.min(8, females.length); j++) {
        const f = females[(startF + j) % females.length];
        if (window.RelationshipOrientation?.mutual && !window.RelationshipOrientation.mutual(m, f)) continue;
        const ageGap = Math.abs(m.age - f.age);
        const sameDistrict = m.district && f.district && m.district === f.district ? 10 : 0;
        const score = Math.max(0, Math.min(100, Math.round(92 - ageGap * 2.5 + sameDistrict)));
        candidates.push({ male: m, female: f, score, sameDistrict: Boolean(sameDistrict) });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    const picked = [];
    const usedM = new Set(), usedF = new Set();
    for (const pair of candidates) {
      if (usedM.has(pair.male.id) || usedF.has(pair.female.id)) continue;
      usedM.add(pair.male.id); usedF.add(pair.female.id);
      picked.push(pair);
      if (picked.length >= maxCount) break;
    }
    if (picked.length < maxCount) {
      const seen = new Set(picked.map(p => p.male.id + '|' + p.female.id));
      for (const pair of candidates) {
        const k = pair.male.id + '|' + pair.female.id;
        if (seen.has(k)) continue;
        seen.add(k);
        picked.push(pair);
        if (picked.length >= maxCount) break;
      }
    }
    return picked;
  }
  function findSpotlightPair(eng = E()) {
    return findSpotlightPairs(eng, 1)[0] || null;
  }

  let spotlightIdx = 0;

  function render(body, statusMsg = '') {
    const eng = E(), ui = window.GameUI;
    if (!body || !eng?.state) return;
    const today = getToday(eng);
    const goals = evaluateGoals(eng);
    const spotlights = today.isPersonal ? [] : findSpotlightPairs(eng, 3);
    const safeIdx = spotlights.length ? (spotlightIdx % spotlights.length) : 0;
    const spotlight = spotlights[safeIdx] || null;
    const f = today.fortune;

    const trend = window.M3229MarketTrend?.today?.(eng);
    const trendChip = trend ? `<span class="m3df-chip m3df-chip--trend">风向：${esc(trend.tag)}</span>` : '';

    const slipHtml = f ? `
      <article class="m3df-card m3df-slip" id="m3dfSlip">
        <div class="m3df-head">
          <h3>${esc(f.code)} · ${esc(f.title)}</h3>
          <span class="m3df-seal m3df-seal--${esc(f.tone)}">${esc(f.tier)}</span>
        </div>
        <p class="m3df-verse">${esc(f.verse)}</p>
        <p class="item-desc" style="margin:0">${esc(f.tip)}</p>
        <div class="m3df-meta">
          <span class="m3df-chip">吉地：${esc(f.district)}</span>
          ${trendChip}
          <span class="m3df-chip m3df-chip--gain">${today.isPersonal ? `已领 +¥${Math.round(f.money / 2)} · 精力` : `已领 +¥${f.money}`}</span>
        </div>
      </article>` : `
      <article class="m3df-card m3df-slip" id="m3dfSlip">
        <div class="m3df-head">
          <h3>今日红线签</h3>
          <span class="m3df-seal m3df-seal--top">每日免费</span>
        </div>
        <p class="item-desc" style="margin:0">第 ${esc(eng.state.day)} 天尚未求签。摇一支今日签运，领取小份吉礼与出行提示。</p>
        ${trend ? `<div class="m3df-meta">${trendChip}<span class="m3df-chip">${esc(trend.title)}</span></div>` : ''}
        <button type="button" class="btn-primary m3df-draw-btn" id="m3dfDrawBtn">摇签求吉</button>
      </article>`;

    const readyGoals = goals.filter(g => g.done && !g.claimed);
    const goalsHtml = `
      <section class="m3df-card" aria-label="今日小目标">
        <div class="m3df-head">
          <h3>今日小目标</h3>
          <div class="m3df-meta" style="align-items:center">
            <span class="m3df-chip">${goals.filter(g => g.claimed).length} / ${goals.length} 已领</span>
            ${readyGoals.length >= 2 ? `<button type="button" class="btn-jade" id="m3dfClaimAll" style="min-height:30px;padding:2px 10px;font-size:0.78rem">一键领取 (${readyGoals.length})</button>` : ''}
          </div>
        </div>
        <ul class="m3df-goals">
          ${goals.map(g => {
            const pct = g.target > 0 ? Math.max(0, Math.min(100, Math.round((g.progress / g.target) * 100))) : 0;
            return `
            <li class="m3df-goal ${g.claimed ? 'm3df-goal--claimed' : g.done ? 'm3df-goal--ready' : ''}">
              <div class="m3df-goal-copy">
                <strong>${esc(g.title)} · +¥${g.reward}</strong>
                <small>${esc(g.desc)}（${g.progress}/${g.target}）</small>
                <div class="m3df-goal-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
                  <span class="m3df-goal-fill" style="width:${pct}%"></span>
                </div>
              </div>
              <button type="button" class="${g.claimed ? 'btn-subtle' : g.done ? 'btn-jade' : 'btn-subtle'}" data-m3df-claim="${esc(g.id)}" ${g.claimed || !g.done ? 'disabled' : ''}>
                ${g.claimed ? '已领取' : g.done ? '领取' : '未达成'}
              </button>
            </li>`;
          }).join('')}
        </ul>
      </section>`;

    const spotlightHtml = spotlight ? `
      <section class="m3df-card" aria-label="今日速配灵感">
        <div class="m3df-head">
          <h3>今日速配灵感${spotlights.length >= 2 ? ` · ${safeIdx + 1}/${spotlights.length}` : ''}</h3>
          <span class="m3df-chip m3df-chip--gain">公开参考 · ${spotlight.score} 分</span>
        </div>
        <div class="m3df-spotlight-pair">
          <div>
            <div class="m3df-spotlight-names">${esc(spotlight.male.name)} × ${esc(spotlight.female.name)}</div>
            <small class="item-desc">${esc(spotlight.male.age)}岁·${esc(spotlight.male.job || '居民')} / ${esc(spotlight.female.age)}岁·${esc(spotlight.female.job || '居民')}${spotlight.sameDistrict ? ' · 同街区' : ''}</small>
          </div>
          <div class="m3df-meta">
            ${spotlights.length >= 2 ? '<button type="button" class="btn-subtle" id="m3dfNextSpotlight">换一对</button>' : ''}
            <button type="button" class="btn-subtle" id="m3dfSendMatchboard">放到牵线板</button>
          </div>
        </div>
      </section>` : '';

    const historyHtml = today.history.length ? `
      <details class="m3df-card">
        <summary style="cursor:pointer;font-weight:700">近 7 日签录 · ${today.history.length} 条</summary>
        <ol class="m3df-history">
          ${today.history.map(h => `<li>第 ${esc(h.day)} 天 · ${esc(h.code)}「${esc(h.title)}」（${esc(h.tier)}）</li>`).join('')}
        </ol>
      </details>` : '';

    const riddlesToday = window.M3TeaRiddles?.getToday?.(eng);
    const riddleLeft = riddlesToday ? Math.max(0, 3 - riddlesToday.answeredCount) : 0;
    const riddleShortcutHtml = riddlesToday ? `
      <section class="m3df-card m3df-riddle-card" aria-label="茶馆灯谜入口">
        <div class="m3df-head">
          <div class="m3df-riddle-title">
            <h3>茶馆灯谜 · 今日 ${riddlesToday.correctCount} / 3</h3>
            <small class="item-desc m3df-riddle-sub">${riddleLeft > 0 ? `还剩 ${riddleLeft} 题待猜 · 全中另享头彩 +¥240` : (riddlesToday.correctCount === 3 ? '已收获今日全中头彩！' : '今日已作答，明日换新题。')}</small>
          </div>
          <button type="button" class="${riddleLeft > 0 ? 'btn-jade' : 'btn-subtle'}" id="m3dfOpenRiddles">${riddleLeft > 0 ? '去猜灯谜' : '查看谜底'}</button>
        </div>
      </section>` : '';

    body.innerHTML = `<div class="m3df-wrap">
      <p class="m3df-status" id="m3dfStatus" role="status">${esc(statusMsg)}</p>
      ${slipHtml}
      ${goalsHtml}
      ${riddleShortcutHtml}
      ${spotlightHtml}
      ${historyHtml}
    </div>`;

    body.querySelector('#m3dfOpenRiddles')?.addEventListener('click', () => window.M3Desk?.open?.('riddles'));

    body.querySelector('#m3dfDrawBtn')?.addEventListener('click', () => {
      const res = drawToday(eng);
      if (res.ok) ui?.renderAll?.();
      render(body, res.msg);
    });
    body.querySelector('#m3dfClaimAll')?.addEventListener('click', () => {
      const res = claimAllGoals(eng);
      if (res.ok) ui?.renderAll?.();
      render(body, res.msg);
    });
    body.querySelectorAll('[data-m3df-claim]').forEach(btn => btn.addEventListener('click', () => {
      const res = claimGoal(btn.dataset.m3dfClaim, eng);
      if (res.ok) ui?.renderAll?.();
      render(body, res.msg);
    }));
    body.querySelector('#m3dfNextSpotlight')?.addEventListener('click', () => {
      if (spotlights.length < 2) return;
      spotlightIdx = (safeIdx + 1) % spotlights.length;
      render(body);
    });
    body.querySelector('#m3dfSendMatchboard')?.addEventListener('click', () => {
      if (!spotlight) return;
      eng.state.selectedMaleId = spotlight.male.id;
      eng.state.selectedFemaleId = spotlight.female.id;
      ui?.closeModal?.();
      ui?.setTab?.('matchboard');
    });
  }

  function open() {
    window.M3Desk?.open?.('fortune');
  }

  window.M3DailyFortune = Object.freeze({ render, drawToday, claimGoal, claimAllGoals, getToday, fortuneForDay, evaluateGoals, findSpotlightPair, findSpotlightPairs, open });
})();
