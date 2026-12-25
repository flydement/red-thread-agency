'use strict';
// Phase 6 unified person and relationship write layer.
// Uses stable person IDs as references, commits via R4Tx (atomic rollback +
// post-commit events), preserves historical snapshots, privacy/knowledge scope,
// relationship intervals, independent metrics, children lineage & custody, and
// allows multiple distinct relationships to coexist and end independently.
(() => {
  const validId = id => typeof id === 'string' ? id.trim().length > 0 : Number.isSafeInteger(id);
  const clone = v => JSON.parse(JSON.stringify(v));

  function resolvePair(eng, state, idA, idB) {
    const ids = [idA, idB];
    const pair = window.R4Index?.getPeople?.(eng, ids) ||
      ids.map(id => window.R4Index?.getPerson(eng, id));
    return ids.map((id, i) => pair[i] || state.members?.find(m => m?.id === id));
  }

  function ensureEntityStore(state) {
    if (!state.r4Entities || typeof state.r4Entities !== 'object') {
      state.r4Entities = {
        persons: {},     // id -> canonical current profile summary
        relations: {},   // relId -> normalized edge with stable IDs, interval, privacy, snapshot, metrics
        version: 1
      };
    }
    return state.r4Entities;
  }

  function nextRelId(eng, prefix) {
    const uid = Number.isSafeInteger(eng?.uid) ? eng.uid++ : Date.now();
    return `${prefix}_${uid}`;
  }

  function snapshotPerson(p) {
    if (!p || !validId(p.id)) return null;
    return {
      id: p.id,
      name: p.name || '',
      gender: p.gender || '',
      age: Number.isFinite(p.age) ? p.age : null,
      district: typeof p.district === 'string' ? p.district : '',
      portrait: p.portrait || ''
    };
  }

  function recordEdge(state, edge) {
    const store = ensureEntityStore(state);
    const origin = edge.origin || 'agency'; // 'agency' | 'personal' | 'autonomy'
    store.relations[edge.id] = {
      id: edge.id,
      type: edge.type,
      fromId: edge.fromId,
      toId: edge.toId,
      direction: edge.direction || 'bidirectional', // 'directed' | 'bidirectional'
      origin,
      eligibleForMatchFee: edge.eligibleForMatchFee !== undefined ? Boolean(edge.eligibleForMatchFee) : (origin === 'agency'),
      startedDay: edge.startedDay ?? state.day ?? 1,
      endedDay: edge.endedDay ?? null,
      active: edge.active !== false,
      hidden: Boolean(edge.hidden),
      exposed: Boolean(edge.exposed),
      knownToIds: Array.isArray(edge.knownToIds) ? [...new Set(edge.knownToIds)] : [],
      metrics: edge.metrics ? clone(edge.metrics) : {},
      snapshot: edge.snapshot ? clone(edge.snapshot) : {}
    };
    return store.relations[edge.id];
  }

  function orderPairCopies(a, b) {
    return (a?.gender === 'F' && b?.gender === 'M')
      ? [clone(b), clone(a)]
      : [clone(a), clone(b)];
  }

  function syncActiveLiveCopies(state, id, patch) {
    const apply = target => {
      if (target && target.id === id) Object.assign(target, patch, { id });
    };
    for (const w of (state.walkIns || [])) apply(w);
    for (const d of (state.dating || [])) { apply(d?.male); apply(d?.female); }
    for (const f of (state.friends || [])) { apply(f?.male); apply(f?.female); }
    for (const t of (state.privateCompanionThreads || [])) apply(t?.guest);
    for (const m of (state.marriages || [])) {
      if (!m || m.archived) continue; // Never mutate archived marriage historical snapshots
      apply(m.male);
      apply(m.female);
      for (const r of (m.outsideRelations || [])) apply(r?.person);
    }
  }

  function upsertMember(eng, person, opts = {}) {
    if (!person || !validId(person.id)) {
      return { ok: false, msg: '人物缺少有效编号，拒绝写入。' };
    }
    if(window.A5Residents?.admit(eng,person.id)===false)return {ok:false,msg:window.A5Residents.FULL};
    return window.R4Tx.run('relation', { engine: eng, action: 'r4_upsert_member', ...opts }, ctx => {
      const s = ctx.state;
      if (!Array.isArray(s.members)) s.members = [];
      const existingIdx = s.members.findIndex(m => m?.id === person.id);
      if (existingIdx >= 0) {
        s.members[existingIdx] = { ...s.members[existingIdx], ...person, id: person.id };
      } else {
        s.members.push({ ...person });
      }
      if (opts.syncActiveCopies !== false) {
        syncActiveLiveCopies(s, person.id, person);
      }
      const store = ensureEntityStore(s);
      store.persons[person.id] = snapshotPerson(s.members.find(m => m.id === person.id));
      ctx.emit('update', s);
      return { id: person.id, created: existingIdx < 0 };
    });
  }

  function addFriend(eng, idA, idB, metrics = {}, opts = {}) {
    if (!validId(idA) || !validId(idB) || idA === idB) {
      return { ok: false, msg: '朋友双方编号无效或指向同一人。' };
    }
    return window.R4Tx.runRelation({ engine: eng, action: 'r4_add_friend', ...opts }, ctx => {
      const s = ctx.state;
      const [a,b] = resolvePair(eng, s, idA, idB);
      if (!a || !b) return { ok: false, msg: '未找到朋友双方档案。' };
      if (!Array.isArray(s.friends)) s.friends = [];
      const id = opts.relId || nextRelId(eng, 'fr');
      const [maleCopy, femaleCopy] = orderPairCopies(a, b);
      const origin = opts.origin || 'agency';
      const rec = {
        id, male: maleCopy, female: femaleCopy,
        origin,
        startedDay: s.day ?? 1,
        ...clone(metrics)
      };
      s.friends.push(rec);
      recordEdge(s, {
        id, type: 'friend', fromId: idA, toId: idB, direction: 'bidirectional', origin,
        startedDay: rec.startedDay, active: true, hidden: false, exposed: true,
        metrics, snapshot: { a: snapshotPerson(a), b: snapshotPerson(b) }
      });
      ctx.emit('update', s);
      return { id, fromId: idA, toId: idB, origin };
    });
  }

  function addDating(eng, idA, idB, metrics = {}, opts = {}) {
    if (!validId(idA) || !validId(idB) || idA === idB) {
      return { ok: false, msg: '交往双方编号无效或指向同一人。' };
    }
    return window.R4Tx.runMatch({ engine: eng, action: 'r4_add_dating', ...opts }, ctx => {
      const s = ctx.state;
      const [a,b] = resolvePair(eng, s, idA, idB);
      if (!a || !b) return { ok: false, msg: '未找到交往双方档案。' };
      if (!Array.isArray(s.dating)) s.dating = [];
      const id = opts.relId || nextRelId(eng, 'dt');
      const [maleCopy, femaleCopy] = orderPairCopies(a, b);
      const origin = opts.origin || 'agency';
      const rec = {
        id, male: maleCopy, female: femaleCopy,
        origin,
        startedDay: s.day ?? 1,
        ...clone(metrics)
      };
      s.dating.push(rec);
      recordEdge(s, {
        id, type: 'dating', fromId: idA, toId: idB, direction: 'bidirectional', origin,
        startedDay: rec.startedDay, active: true, hidden: false, exposed: true,
        metrics, snapshot: { a: snapshotPerson(a), b: snapshotPerson(b) }
      });
      ctx.emit('update', s);
      return { id, fromId: idA, toId: idB, origin };
    });
  }

  function createMarriage(eng, idA, idB, { children = [], metrics = {}, ...opts } = {}) {
    if (!validId(idA) || !validId(idB) || idA === idB) {
      return { ok: false, msg: '婚姻双方编号无效或指向同一人。' };
    }
    return window.R4Tx.runMarriage({ engine: eng, action: 'r4_create_marriage', ...opts }, ctx => {
      const s = ctx.state;
      const [a,b] = resolvePair(eng, s, idA, idB);
      if (!a || !b) return { ok: false, msg: '未找到婚姻双方档案。' };
      if (!Array.isArray(s.marriages)) s.marriages = [];
      const id = opts.relId || nextRelId(eng, 'mr');
      const [maleCopy, femaleCopy] = orderPairCopies(a, b);
      const origin = opts.origin || 'agency';
      const rec = {
        id, male: maleCopy, female: femaleCopy,
        origin,
        eligibleForMatchFee: origin === 'agency',
        children: clone(children),
        outsideRelations: [],
        startedDay: s.day ?? 1,
        archived: false,
        ...clone(metrics)
      };
      s.marriages.push(rec);
      recordEdge(s, {
        id, type: 'marriage', fromId: idA, toId: idB, direction: 'bidirectional', origin,
        startedDay: rec.startedDay, active: true, hidden: false, exposed: true,
        metrics, snapshot: { a: snapshotPerson(a), b: snapshotPerson(b) }
      });
      ctx.emit('update', s);
      return { id, fromId: idA, toId: idB, origin, eligibleForMatchFee: rec.eligibleForMatchFee };
    });
  }

  function addChildToFamily(eng, marriageId, childData, { parentIds = [], careIds = [], biologicalToHusband = true, ...opts } = {}) {
    if (!marriageId || !childData || !validId(childData.id)) {
      return { ok: false, msg: '家庭编号或子女编号无效。' };
    }
    return window.R4Tx.runBirth({ engine: eng, action: 'r4_add_child', ...opts }, ctx => {
      const s = ctx.state;
      const m = (s.marriages || []).find(x => x?.id === marriageId);
      if (!m) return { ok: false, msg: '未找到目标家庭。' };
      if (!Array.isArray(m.children)) m.children = [];
      const child = {
        ...clone(childData),
        householdParentIds: parentIds.length ? [...new Set(parentIds)] : [m.male?.id, m.female?.id].filter(validId),
        householdCareIds: [...new Set(careIds)],
        biologicalToHusband
      };
      m.children.push(child);
      ctx.emit('update', s);
      return { marriageId, childId: child.id };
    });
  }

  function addSpecialRelation(eng, marriageId, leadRole, thirdId, { hidden = true, metrics = {}, knownToIds = [], ...opts } = {}) {
    if (!marriageId || !validId(thirdId) || (leadRole !== 'male' && leadRole !== 'female')) {
      return { ok: false, msg: '特殊关系参数不完整。' };
    }
    return window.R4Tx.runRelation({ engine: eng, action: 'r4_add_special', ...opts }, ctx => {
      const s = ctx.state;
      const m = (s.marriages || []).find(x => x?.id === marriageId && !x.archived);
      if (!m) return { ok: false, msg: '未找到活跃家庭。' };
      const owner = m[leadRole];
      const third = window.R4Index?.getPerson(eng, thirdId) || (s.members || []).find(p => p?.id === thirdId);
      if (!owner?.id || !third?.id || owner.id === third.id) {
        return { ok: false, msg: '当事人档案不完整或指向同一人。' };
      }
      if (!Array.isArray(m.outsideRelations)) m.outsideRelations = [];
      const id = opts.relId || nextRelId(eng, 'out');
      const row = {
        id, lead: leadRole,
        state: hidden ? 'hidden' : 'public',
        exposed: !hidden,
        person: clone(third),
        startedDay: s.day ?? 1,
        endedDay: null,
        ...clone(metrics)
      };
      m.outsideRelations.push(row);
      const viewers = [...new Set([owner.id, third.id, ...knownToIds])];
      recordEdge(s, {
        id, type: 'third_party', fromId: owner.id, toId: third.id, direction: 'directed',
        startedDay: row.startedDay, active: true, hidden, exposed: !hidden,
        knownToIds: viewers, metrics,
        snapshot: { owner: snapshotPerson(owner), third: snapshotPerson(third), marriageId }
      });
      ctx.emit('update', s);
      return { id, ownerId: owner.id, thirdId: third.id, marriageId };
    });
  }

  // End a single relationship by ID without touching any other coexisting relationship.
  // Historical snapshot and interval (startedDay -> endedDay) are preserved.
  function endRelation(eng, relId, { reason = 'ended', ...opts } = {}) {
    if (!relId) return { ok: false, msg: '缺少关系编号。' };
    return window.R4Tx.run(
      opts.domain || 'relation',
      { engine: eng, action: 'r4_end_relation', ...opts },
      ctx => {
        const s = ctx.state;
        const endDay = s.day ?? 1;
        let found = false;

        // Marriages: archive in place (preserve children, snapshots, history)
        const m = (s.marriages || []).find(x => x?.id === relId && !x.archived);
        if (m) {
          m.archived = true;
          m.endedDay = endDay;
          m.endReason = reason;
          found = true;
        }
        // Outside / third-party relations inside active marriages
        if (!found) {
          for (const fam of (s.marriages || [])) {
            if (!Array.isArray(fam?.outsideRelations)) continue;
            const idx = fam.outsideRelations.findIndex(r => r?.id === relId);
            if (idx >= 0) {
              const removed = fam.outsideRelations.splice(idx, 1)[0];
              if (!Array.isArray(s.relationshipDeskArchive)) s.relationshipDeskArchive = [];
              const owner = fam[removed.lead === 'female' ? 'female' : 'male'];
              s.relationshipDeskArchive.push({
                id: removed.id,
                ownerId: owner?.id || '',
                thirdId: removed.person?.id || '',
                owner: owner?.name || '',
                third: removed.person?.name || '',
                reason,
                endedDay: endDay
              });
              found = true;
              break;
            }
          }
        }
        // Dating
        if (!found && Array.isArray(s.dating)) {
          const idx = s.dating.findIndex(d => d?.id === relId);
          if (idx >= 0) { s.dating.splice(idx, 1); found = true; }
        }
        // Friends
        if (!found && Array.isArray(s.friends)) {
          const idx = s.friends.findIndex(f => f?.id === relId);
          if (idx >= 0) { s.friends.splice(idx, 1); found = true; }
        }

        const store = ensureEntityStore(s);
        if (store.relations[relId]) {
          store.relations[relId].active = false;
          store.relations[relId].endedDay = endDay;
          store.relations[relId].endReason = reason;
          found = true;
        }

        if (!found) return { ok: false, msg: '未找到指定关系记录。' };
        ctx.emit('update', s);
        return { id: relId, endedDay: endDay, reason };
      }
    );
  }

  // Build read-only summary comparing entity counts, relationship types, directions,
  // privacy flags, and children lineage against legacy state.
  function summarize(eng) {
    const s = eng?.state || {};
    const members = Array.isArray(s.members) ? s.members : [];
    const friends = Array.isArray(s.friends) ? s.friends : [];
    const dating = Array.isArray(s.dating) ? s.dating : [];
    const marriages = Array.isArray(s.marriages) ? s.marriages : [];
    const activeMarriages = marriages.filter(m => m && !m.archived);
    const archivedMarriages = marriages.filter(m => m && m.archived);
    const outsideActive = activeMarriages.reduce((sum, m) => sum + (Array.isArray(m.outsideRelations) ? m.outsideRelations.length : 0), 0);
    const children = marriages.reduce((sum, m) => sum + (Array.isArray(m?.children) ? m.children.length : 0), 0);
    const edges = Object.values(s.r4Entities?.relations || {});
    return {
      members: members.length,
      friends: friends.length,
      dating: dating.length,
      activeMarriages: activeMarriages.length,
      archivedMarriages: archivedMarriages.length,
      outsideActive,
      children,
      normalizedEdges: edges.length,
      activeNormalizedEdges: edges.filter(e => e.active).length,
      endedNormalizedEdges: edges.filter(e => !e.active).length
    };
  }

  window.R4Entities = {
    upsertMember,
    addFriend,
    addDating,
    createMarriage,
    addChildToFamily,
    addSpecialRelation,
    endRelation,
    summarize
  };
})();
