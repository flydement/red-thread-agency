'use strict';
// Phase 2 read-only query & indexing layer.
// Legacy structures remain the sole writers; this module never mutates state,
// hydrates legacy fields, or persists to storage.
(() => {
  const caches = new WeakMap(); // state -> { sig, data, stats }
  const RELATION_TYPES = Object.freeze([
    'marriage', 'marriage_archived', 'dating', 'friend', 'third_party', 'private_companion'
  ]);

  const validId = id => typeof id === 'string' ? id.trim().length > 0 : Number.isSafeInteger(id);
  const trimStr = v => typeof v === 'string' ? v.trim() : '';
  const isMonasticUnavailable = (eng, id) => {
    try {
      return Boolean(window.MonasticLife?.isUnavailable?.(eng, id));
    } catch {
      return false;
    }
  };
  const adultsEnabled = eng => {
    try {
      return Boolean(window.HouseholdRelations?.adults?.(eng));
    } catch {
      return false;
    }
  };
  const isMarriageArchived = (eng, m) => {
    if (!m) return true;
    try {
      return typeof eng?.isMarriageArchived === 'function' ? Boolean(eng.isMarriageArchived(m)) : Boolean(m.archived);
    } catch {
      return Boolean(m.archived);
    }
  };

  function stylingTag(p) {
    const st = p?.portraitStyling || p?.styling;
    if (!st || typeof st !== 'object') return p?.portrait || '';
    return [
      st.outfit || '', st.hair || '', st.style || '', st.accessory || '',
      st.color || '', p?.portrait || '', p?.outfit || ''
    ].join(',');
  }

  function personTag(p) {
    if (!p || !validId(p.id)) return '';
    let contTag = '';
    try {
      const cont = window.HouseholdRelations?.continuations?.(p);
      if (Array.isArray(cont) && cont.length) {
        contTag = cont.map(r => `${r?.id || ''}:${r?.state || ''}:${r?.exposed === true ? '1' : '0'}:${r?.person?.id || ''}`).join(';');
      }
    } catch { /* ignore */ }
    return [
      p.id, p.name || '', trimStr(p.district), p.age ?? '', p.status || '',
      p.gender || '', p.deceased || p.dead ? '1' : '0', stylingTag(p), contTag
    ].join(':');
  }

  function stateSignature(eng) {
    const s = eng?.state;
    if (!s || typeof s !== 'object') return 'empty';
    const parts = [
      s.year ?? '', s.month ?? '', s.dayOfMonth ?? '', s.day ?? '', s.period ?? '',
      s.n2?.actorId || '',
      adultsEnabled(eng) ? 'A1' : 'A0'
    ];
    const members = Array.isArray(s.members) ? s.members : [];
    parts.push('M' + members.length);
    for (let i = 0; i < members.length; i++) parts.push(personTag(members[i]));

    const walkIns = Array.isArray(s.walkIns) ? s.walkIns : [];
    parts.push('W' + walkIns.length);
    for (let i = 0; i < walkIns.length; i++) parts.push(personTag(walkIns[i]));

    const marriages = Array.isArray(s.marriages) ? s.marriages : [];
    parts.push('R' + marriages.length);
    for (let i = 0; i < marriages.length; i++) {
      const m = marriages[i];
      if (!m) { parts.push('null'); continue; }
      const outs = Array.isArray(m.outsideRelations) ? m.outsideRelations : [];
      const kids = Array.isArray(m.children) ? m.children : [];
      parts.push([
        m.id || '', isMarriageArchived(eng, m) ? '1' : '0',
        personTag(m.male), personTag(m.female), 'C' + kids.length, 'O' + outs.length
      ].join('|'));
      for (let j = 0; j < outs.length; j++) {
        const o = outs[j];
        parts.push([
          o?.id || '', o?.state || '', o?.exposed === true ? '1' : '0',
          o?.promoted ? '1' : '0', o?.lead || '', personTag(o?.person)
        ].join('^'));
      }
      for (let j = 0; j < kids.length; j++) {
        parts.push(kids[j]?.id || String(j));
      }
    }

    const dating = Array.isArray(s.dating) ? s.dating : [];
    parts.push('D' + dating.length);
    for (let i = 0; i < dating.length; i++) {
      const d = dating[i];
      parts.push([d?.id || '', personTag(d?.male), personTag(d?.female)].join('|'));
    }

    const friends = Array.isArray(s.friends) ? s.friends : [];
    parts.push('F' + friends.length);
    for (let i = 0; i < friends.length; i++) {
      const f = friends[i];
      parts.push([f?.id || '', personTag(f?.male), personTag(f?.female)].join('|'));
    }

    const pFriends = Array.isArray(s.platonicFriends) ? s.platonicFriends : [];
    parts.push('PF' + pFriends.length);
    for (let i = 0; i < pFriends.length; i++) {
      const r = pFriends[i];
      parts.push(Array.isArray(r?.ids) ? r.ids.join(',') : '');
    }

    const sec = Array.isArray(s.secretFamilyRecords) ? s.secretFamilyRecords : [];
    parts.push('SF' + sec.length);
    for (let i = 0; i < sec.length; i++) {
      const r = sec[i];
      parts.push([r?.id || '', r?.status || '', r?.exposed === true ? '1' : '0', r?.child?.id || '', JSON.stringify([r?.parentIds,r?.careIds])].join('|'));
    }

    const pc = Array.isArray(s.privateCompanionThreads) ? s.privateCompanionThreads : [];
    parts.push('PC' + pc.length);
    for (let i = 0; i < pc.length; i++) {
      const t = pc[i];
      const pids = Array.isArray(t?.participantIds) ? t.participantIds : (Array.isArray(t?.ids) ? t.ids : []);
      parts.push([t?.id || '', pids.join(','), t?.discovered === true ? '1' : '0', t?.status || ''].join('|'));
    }

    const ac = s.anonymousCounts && typeof s.anonymousCounts === 'object' ? Object.entries(s.anonymousCounts) : [];
    parts.push('AC' + ac.length);
    for (let i = 0; i < ac.length; i++) parts.push(ac[i][0] + '=' + ac[i][1]);

    const mon = s.monasticLife?.records;
    if (Array.isArray(mon)) parts.push('MO' + mon.map(r => `${r?.id || ''}:${r?.status || ''}`).join(','));
    else if (s.monastic?.ordained) parts.push('MO' + JSON.stringify(s.monastic.ordained));

    return parts.join('\n');
  }

  function buildIndex(eng) {
    const s = eng?.state || {};
    const byId = new Map();       // id -> [person, ...] (primary first)
    const byIdAll = new Map();    // id -> [person, ...] (includes monastic-unavailable)
    const byDistrict = new Map(); // district -> [id, ...] (primary district)
    const byFamily = new Map();   // familyId -> family entry
    const byRelationType = new Map(RELATION_TYPES.map(t => [t, []]));
    const memberIds = new Set();
    const walkInIds = new Set();

    const addCopy = (map, person) => {
      if (!person || !validId(person.id)) return;
      let list = map.get(person.id);
      if (!list) { list = []; map.set(person.id, list); }
      if (!list.includes(person)) list.push(person);
    };

    const addPerson = (person, allowOrdained) => {
      if (!person || !validId(person.id)) return;
      addCopy(byIdAll, person);
      if (allowOrdained || !isMonasticUnavailable(eng, person.id)) {
        addCopy(byId, person);
      }
    };

    const marriages = Array.isArray(s.marriages) ? s.marriages : [];
    const activeMarriages = [];
    const archivedMarriages = [];
    for (const m of marriages) {
      if (!m) continue;
      if (isMarriageArchived(eng, m)) archivedMarriages.push(m);
      else activeMarriages.push(m);
    }

    // Precedence matches FamilyLife.roster: active marriages -> dating -> members -> outsideRelations -> friends -> walkIns -> continuations
    for (const m of activeMarriages) { addPerson(m.male, false); addPerson(m.female, false); }
    for (const d of (Array.isArray(s.dating) ? s.dating : [])) {
      if (!d) continue;
      addPerson(d.male, false); addPerson(d.female, false);
    }
    for (const p of (Array.isArray(s.members) ? s.members : [])) {
      if (!p) continue;
      if (validId(p.id)) memberIds.add(p.id);
      addPerson(p, false);
    }
    for (const m of activeMarriages) {
      for (const row of (Array.isArray(m.outsideRelations) ? m.outsideRelations : [])) {
        addPerson(row?.person, false);
      }
    }
    for (const f of (Array.isArray(s.friends) ? s.friends : [])) {
      if (!f) continue;
      addPerson(f.male, false); addPerson(f.female, false);
    }
    for (const t of (Array.isArray(s.privateCompanionThreads) ? s.privateCompanionThreads : [])) {
      if (t?.guest && !t.monasticClosed) addPerson(t.guest, false);
    }
    for (const w of (Array.isArray(s.walkIns) ? s.walkIns : [])) {
      if (!w) continue;
      if (validId(w.id)) walkInIds.add(w.id);
      addPerson(w, false);
    }
    try {
      for (const p of (window.MonasticLife?.birthPeople?.(eng) || [])) {
        if (p && validId(p.id)) addCopy(byIdAll, p);
      }
    } catch { /* ignore */ }
    if (window.HouseholdRelations?.continuations) {
      for (const copies of byIdAll.values()) {
        for (const p of copies) {
          const cont = window.HouseholdRelations.continuations(p) || [];
          for (const row of cont) addPerson(row?.person, false);
        }
      }
    }

    // Build district index from canonical primary copy of each person
    for (const [id, copies] of byId.entries()) {
      const primary = copies[0];
      const district = trimStr(primary?.district);
      if (!district) continue;
      let ids = byDistrict.get(district);
      if (!ids) { ids = []; byDistrict.set(district, ids); }
      ids.push(id);
    }

    // Build family & relationship indexes
    const addRel = (type, entry) => byRelationType.get(type).push(entry);

    for (const m of activeMarriages) {
      const memberList = [m.male?.id, m.female?.id].filter(validId);
      const childKeys = (Array.isArray(m.children) ? m.children : [])
        .map((c, i) => c ? String(c.id || `${m.id}:child:${i}`) : null)
        .filter(Boolean);
      const outsideIds = (Array.isArray(m.outsideRelations) ? m.outsideRelations : [])
        .map(r => r?.id).filter(Boolean);
      if (m.id) {
        byFamily.set(m.id, {
          id: m.id, type: 'marriage', archived: false,
          memberIds: memberList, childKeys, outsideRelationIds: outsideIds,
          isSecret: false, exposed: true, record: m
        });
      }
      if (m.id && m.male?.id && m.female?.id) {
        addRel('marriage', {
          id: m.id, type: 'marriage', ids: [m.male.id, m.female.id],
          male: m.male, female: m.female, hidden: false, exposed: true, record: m
        });
      }
      if (adultsEnabled(eng) && Array.isArray(m.outsideRelations)) {
        for (const row of m.outsideRelations) {
          if (!row?.person?.id || row.promoted) continue;
          const ownerRole = row.lead === 'female' ? 'female' : 'male';
          const owner = m[ownerRole];
          if (!owner?.id || Number(owner.age) < 18 || Number(row.person.age) < 18) continue;
          const isHidden = row.state === 'hidden' && row.exposed !== true;
          addRel('third_party', {
            id: row.id || '', type: 'third_party',
            ownerId: owner.id, thirdId: row.person.id,
            ids: [owner.id, row.person.id],
            owner, person: row.person, marriage: m,
            hidden: isHidden, exposed: row.exposed === true || row.state !== 'hidden',
            state: row.state || '', record: row
          });
        }
      }
    }

    for (const m of archivedMarriages) {
      const memberList = [m.male?.id, m.female?.id].filter(validId);
      const childKeys = (Array.isArray(m.children) ? m.children : [])
        .map((c, i) => c ? String(c.id || `${m.id}:child:${i}`) : null)
        .filter(Boolean);
      if (m.id) {
        byFamily.set(m.id, {
          id: m.id, type: 'marriage', archived: true,
          memberIds: memberList, childKeys, outsideRelationIds: [],
          isSecret: false, exposed: true, record: m
        });
      }
      if (m.id && m.male?.id && m.female?.id) {
        addRel('marriage_archived', {
          id: m.id, type: 'marriage_archived', ids: [m.male.id, m.female.id],
          male: m.male, female: m.female, hidden: false, exposed: true, record: m
        });
      }
    }

    for (const d of (Array.isArray(s.dating) ? s.dating : [])) {
      if (!d?.id || !d.male?.id || !d.female?.id) continue;
      addRel('dating', {
        id: d.id, type: 'dating', ids: [d.male.id, d.female.id],
        male: d.male, female: d.female, hidden: false, exposed: true, record: d
      });
    }

    for (const f of (Array.isArray(s.friends) ? s.friends : [])) {
      if (!f?.id || !f.male?.id || !f.female?.id) continue;
      addRel('friend', {
        id: f.id, type: 'friend', source: 'standard', ids: [f.male.id, f.female.id],
        male: f.male, female: f.female, hidden: false, exposed: true, record: f
      });
    }

    if (window.AnonymousVenues?.listedFriends) {
      for (const row of window.AnonymousVenues.listedFriends(eng) || []) {
        if (!row?.ids || row.ids.length !== 2) continue;
        addRel('friend', {
          id: row.id || '', type: 'friend', source: 'anonymous_pending', ids: [...row.ids],
          male: row.male, female: row.female, hidden: false, exposed: true, record: row
        });
      }
    }

    for (const r of (Array.isArray(s.secretFamilyRecords) ? s.secretFamilyRecords : [])) {
      if (!r?.id) continue;
      const isSecret = r.exposed !== true;
      const parentIds = Array.isArray(r.parentIds) ? r.parentIds.filter(validId) : [];
      const careIds = Array.isArray(r.careIds) ? r.careIds.filter(validId) : [];
      byFamily.set('secret:' + r.id, {
        id: r.id, type: 'secret_family', archived: false,
        memberIds: parentIds, careIds,
        childKeys: r.child?.id ? [r.child.id] : [],
        outsideRelationIds: [], isSecret, exposed: !isSecret, record: r
      });
    }

    for (const t of (Array.isArray(s.privateCompanionThreads) ? s.privateCompanionThreads : [])) {
      const pids = Array.isArray(t?.participantIds) ? t.participantIds : (Array.isArray(t?.ids) ? t.ids : []);
      if (!t?.id || pids.length < 2) continue;
      const exposed = t.discovered === true || t.exposed === true;
      addRel('private_companion', {
        id: t.id, type: 'private_companion', ids: [...pids],
        hidden: !exposed, exposed, record: t
      });
    }

    return { byId, byIdAll, byDistrict, byFamily, byRelationType, memberIds, walkInIds };
  }

  function ensure(eng) {
    const target = eng || window.GameEngine;
    const s = target?.state;
    if (!s || typeof s !== 'object') {
      return { data: buildIndex({ state: {} }), hit: false, sig: 'empty', stats: { hits: 0, builds: 1 } };
    }
    const sig = stateSignature(target);
    const cached = caches.get(s);
    if (cached && cached.sig === sig) {
      cached.stats.hits++;
      return cached;
    }
    const stats = cached ? { hits: cached.stats.hits, builds: cached.stats.builds + 1 } : { hits: 0, builds: 1 };
    const entry = { sig, data: buildIndex(target), stats };
    caches.set(s, entry);
    return entry;
  }

  function invalidate(eng) {
    const target = eng || window.GameEngine;
    if (target?.state && typeof target.state === 'object') {
      const cached = caches.get(target.state);
      if (cached) {
        cached.sig = null;
        cached.data = null;
      }
    }
  }

  function rebuild(eng) {
    invalidate(eng);
    return ensure(eng);
  }

  function stats(eng) {
    const target = eng || window.GameEngine;
    const cached = target?.state ? caches.get(target.state) : null;
    if (!cached) return { hits: 0, builds: 0, people: 0, districts: 0, families: 0 };
    return {
      hits: cached.stats.hits,
      builds: cached.stats.builds,
      people: cached.data ? cached.data.byId.size : 0,
      districts: cached.data ? cached.data.byDistrict.size : 0,
      families: cached.data ? cached.data.byFamily.size : 0
    };
  }

  function resolveViewer(eng, opts = {}) {
    if (typeof opts.isMatchmaker === 'boolean') {
      return { viewerId: opts.viewerId ?? null, isMatchmaker: opts.isMatchmaker };
    }
    if (opts.viewerId !== undefined) {
      return { viewerId: opts.viewerId, isMatchmaker: !opts.viewerId };
    }
    const actorId = window.N2?.actor?.()?.id || null;
    const isMatchmaker = !window.N2?.selectedId?.();
    return { viewerId: actorId, isMatchmaker };
  }

  const canSeeHidden = (viewer, ids) =>
    viewer.isMatchmaker || Boolean(viewer.viewerId && ids.includes(viewer.viewerId));

  function getPerson(eng, id, opts = {}) {
    if (!validId(id)) return null;
    const { data } = ensure(eng);
    const map = opts.includeOrdained ? data.byIdAll : data.byId;
    return map.get(id)?.[0] || null;
  }

  // One signature check per request, even if several IDs repeat or are missing.
  function getPeople(eng, ids, opts = {}) {
    const { data } = ensure(eng);
    const map = opts.includeOrdained ? data.byIdAll : data.byId;
    return ids.map(id => validId(id) ? map.get(id)?.[0] || null : null);
  }

  function getPersonCopies(eng, id, opts = {}) {
    if (!validId(id)) return [];
    const { data } = ensure(eng);
    const map = opts.includeOrdained ? data.byIdAll : data.byId;
    return map.get(id) ? [...map.get(id)] : [];
  }

  function listDistricts(eng) {
    const { data } = ensure(eng);
    return Array.from(data.byDistrict.keys());
  }

  function getByDistrict(eng, district) {
    const key = trimStr(district);
    if (!key) return [];
    const { data } = ensure(eng);
    const ids = data.byDistrict.get(key) || [];
    return ids.map(id => data.byId.get(id)?.[0]).filter(Boolean);
  }

  // A public marriage may contain several independently hidden relationships.
  // Project the nested record as well as the top-level identifiers.
  function marriageView(record, viewer) {
    if (!Array.isArray(record?.outsideRelations)) return record;
    const outsideRelations = record.outsideRelations.filter(row => {
      if (!row) return false;
      if (row.state !== 'hidden' || row.exposed === true) return true;
      const owner = record[row.lead === 'female' ? 'female' : 'male'];
      return canSeeHidden(viewer, [owner?.id, row.person?.id]);
    });
    return { ...record, outsideRelations };
  }

  function familyView(fam, viewer) {
    if (fam.type !== 'marriage') return fam;
    const record = marriageView(fam.record, viewer);
    const ids = new Set((record.outsideRelations || []).map(row => row.id));
    return { ...fam, record, outsideRelationIds: fam.outsideRelationIds.filter(id => ids.has(id)) };
  }

  function getFamilies(eng, opts = {}) {
    const { data } = ensure(eng);
    const viewer = resolveViewer(eng, opts);
    const out = [];
    for (const fam of data.byFamily.values()) {
      if (opts.archived === false && fam.archived) continue;
      if (opts.archived === true && !fam.archived) continue;
      if (fam.isSecret && !canSeeHidden(viewer, [...fam.memberIds, ...(fam.careIds || [])])) continue;
      if (opts.personId && !fam.memberIds.includes(opts.personId) && !(fam.careIds || []).includes(opts.personId)) continue;
      out.push(familyView(fam, viewer));
    }
    return out;
  }

  function getFamily(eng, familyId, opts = {}) {
    if (!familyId) return null;
    const { data } = ensure(eng);
    const viewer = resolveViewer(eng, opts);
    const fam = data.byFamily.get(familyId) || data.byFamily.get('secret:' + familyId) || null;
    if (!fam) return null;
    if (fam.isSecret && !canSeeHidden(viewer, [...fam.memberIds, ...(fam.careIds || [])])) return null;
    return familyView(fam, viewer);
  }

  function getRelationsByType(eng, type, opts = {}) {
    const { data } = ensure(eng);
    const rows = data.byRelationType.get(type);
    if (!rows) return [];
    const viewer = resolveViewer(eng, opts);
    return rows.filter(row => {
      if (row.hidden && !canSeeHidden(viewer, row.ids)) return false;
      if (opts.personId && !row.ids.includes(opts.personId)) return false;
      return true;
    }).map(row => {
      if (type === 'marriage' || type === 'marriage_archived')
        return { ...row, record: marriageView(row.record, viewer) };
      if (type === 'third_party') return { ...row, marriage: marriageView(row.marriage, viewer) };
      return row;
    });
  }

  // Matches ui.currentProfileRelationships contract strictly (read-only).
  function getProfileRelationships(eng, id, opts = {}) {
    if (!validId(id)) return [];
    const { data } = ensure(eng);
    const viewer = resolveViewer(eng, opts);
    const found = [];
    const seen = new Set();

    const pushPublic = (type, extraFn) => {
      for (const row of data.byRelationType.get(type)) {
        const role = row.male?.id === id ? 'female' : row.female?.id === id ? 'male' : null;
        const person = role && row[role];
        if (!person?.id || person.id === id || seen.has(person.id)) continue;
        seen.add(person.id);
        const label = type === 'marriage' ? '现任配偶 · 夫妻' : type === 'dating' ?
          (person.gender === 'M' ? '现任男朋友' : person.gender === 'F' ? '现任女朋友' : '现任伴侣') + ' · 交往中' : '朋友';
        const openOpts = row.source === 'anonymous_pending'
          ? (window.GameUI?.resolveLinkedProfile?.(person.id, person.id)?.openOpts || {})
          : { role, ...extraFn(row.id) };
        const resolvedPerson = row.source === 'anonymous_pending'
          ? (window.GameUI?.resolveLinkedProfile?.(person.id, person.id)?.person || person)
          : person;
        found.push({ person: resolvedPerson, label, kind: type, openOpts });
      }
    };

    pushPublic('marriage', marriageId => ({ isMarried: true, marriageId }));
    pushPublic('dating', datingId => ({ isDating: true, datingId }));
    pushPublic('friend', friendId => ({ isFriend: true, friendId }));

    for (const row of data.byRelationType.get('third_party')) {
      if (row.hidden && !canSeeHidden(viewer, row.ids)) continue;
      const tpTag = row.hidden ? '秘密第三者' : '公开第三者';
      if (row.thirdId === id) {
        const existing = found.find(x => x.person?.id === row.ownerId);
        if (existing) { if (!existing.label.includes('第三者')) existing.label += ` · ${tpTag}`; }
        else if (!seen.has(row.ownerId)) {
          seen.add(row.ownerId);
          const famText = [row.marriage.male?.name, row.marriage.female?.name].filter(Boolean).join('／');
          found.push({ person: row.owner, label: `${tpTag}${famText ? '（' + famText + '家）' : ''}`, kind: 'third_party', openOpts: {} });
        }
      } else if (row.ownerId === id) {
        const existing = found.find(x => x.person?.id === row.thirdId);
        if (existing) { if (!existing.label.includes('第三者')) existing.label += ` · 关联${tpTag}`; }
        else if (!seen.has(row.thirdId)) {
          seen.add(row.thirdId);
          found.push({ person: row.person, label: `关联${tpTag}`, kind: 'third_party', openOpts: {} });
        }
      }
    }

    return found;
  }

  function getAnonymousCount(eng, personId, opts = {}) {
    if (!validId(personId)) return null;
    const viewer = resolveViewer(eng, opts);
    if (!viewer.isMatchmaker && viewer.viewerId !== personId) return null;
    const counts = eng?.state?.anonymousCounts;
    if (!counts || typeof counts !== 'object' || !Object.hasOwn(counts, personId)) return 0;
    const val = Number(counts[personId]);
    return Number.isFinite(val) ? val : 0;
  }

  // Return labels and recorded days only. Never resolve a historical identity by name.
  function relationshipTimeline(eng, id, opts = {}) {
    if (!validId(id)) return [];
    const viewer = resolveViewer(eng, opts);
    if (!viewer.isMatchmaker && viewer.viewerId !== id) return [];
    const labels = {friend:'朋友', dating:'交往', marriage:'婚姻', third_party:'第三者关系'};
    const events = [], seen = new Set();
    function add(key, day, type, ended) {
      if (!Number.isSafeInteger(day) || day < 1 || !Object.hasOwn(labels,type)) return;
      const tag = JSON.stringify([type,key,day,ended]);
      if (seen.has(tag)) return;
      seen.add(tag);
      events.push({day,label:labels[type] + (ended ? '结束' : '建立')});
    }
    const s = eng.state;
    for (const edge of Object.values(s.r4Entities?.relations || {})) {
      if (!edge?.id || ![edge.fromId,edge.toId].includes(id)) continue;
      if ((edge.hidden || edge.type==='third_party') && !adultsEnabled(eng)) continue;
      add(edge.id,edge.startedDay,edge.type,false);
      add(edge.id,edge.endedDay,edge.type,true);
    }
    for (const [type,rows] of [['friend',s.friends],['dating',s.dating],['marriage',s.marriages]]) {
      for (const row of rows || []) {
        if (!row?.id || row.hidden || ![row.male?.id,row.female?.id].includes(id)) continue;
        add(row.id,row.startedDay,type,false);
        add(row.id,row.endedDay,type,true);
      }
    }
    for (const row of getRelationshipArchive(eng, viewer)) {
      if (row?.id && [row.ownerId,row.thirdId].includes(id)) add(row.id,row.endedDay,'third_party',true);
    }
    return events.sort((a,b)=>b.day-a.day);
  }

  function getRelationshipArchive(eng, opts = {}) {
    const rows = adultsEnabled(eng) && Array.isArray(eng?.state?.relationshipDeskArchive)
      ? eng.state.relationshipDeskArchive : [];
    const viewer = resolveViewer(eng, opts);
    // Older summaries only have names: never infer private ownership by name.
    return viewer.isMatchmaker ? [...rows]
      : rows.filter(r => r && (r.ownerId === viewer.viewerId || r.thirdId === viewer.viewerId));
  }

  // Parity helper: compare unified index query against legacy ui.currentProfileRelationships
  function compareWithLegacy(eng, ui, opts = {}) {
    const { data } = ensure(eng);
    const mismatches = [];
    for (const id of data.byId.keys()) {
      const legacy = (ui.legacyProfileRelationships(id, opts) || []).map(r => `${r.kind}:${r.person?.id}:${r.label}`);
      const next = getProfileRelationships(eng, id, opts).map(r => `${r.kind}:${r.person?.id}:${r.label}`);
      if (JSON.stringify(legacy) !== JSON.stringify(next)) {
        mismatches.push({ id, legacy, next });
      }
    }
    return mismatches;
  }

  window.R4Index = {
    RELATION_TYPES,
    invalidate,
    rebuild,
    stats,
    getPerson,
    getPeople,
    getPersonCopies,
    listDistricts,
    getByDistrict,
    getFamilies,
    getFamily,
    getRelationsByType,
    getProfileRelationships,
    getAnonymousCount,
    getRelationshipArchive, relationshipTimeline,
    compareWithLegacy
  };
})();
