'use strict';
// Phase 9 domain separation facades (agency, personal, family, district, render, ui).
// Keeps window.GameEngine and window.GameUI intact as backward-compatible entry points.
// Provides scoped event binding (zero listener accumulation across repeated switches)
// and per-slot UI filter persistence across page reloads.
(() => {
  const FILTER_KEY_PREFIX = 'm3_ui_filters_v1:';
  const scopes = new Map(); // scopeName -> Array<{ target, type, handler, options }>

  const eng = e => e || window.GameEngine;
  const ui = u => u || window.GameUI;

  const agency = {
    getMoney(e) { return eng(e)?.state?.money ?? 0; },
    getStats(e) { return eng(e)?.state?.stats || {}; },
    getMembers(e) { return Array.isArray(eng(e)?.state?.members) ? eng(e).state.members : []; },
    getSelectedPair(e) {
      const s = eng(e)?.state;
      return { maleId: s?.selectedMaleId ?? null, femaleId: s?.selectedFemaleId ?? null };
    },
    recommendPairs(males, females, opts) {
      return window.R4Worker?.scorePairs(males, females, opts);
    },
    upsertMember(e, person, opts) { return window.R4Entities?.upsertMember(eng(e), person, opts); },
    addDating(e, idA, idB, metrics, opts) { return window.R4Entities?.addDating(eng(e), idA, idB, metrics, opts); },
    healthReport(e) { return window.R4Health?.inspect(eng(e)?.state) || []; }
  };

  const personal = {
    actorId() { return window.N2?.actor?.()?.id || null; },
    isPersonalMode() { return Boolean(window.N2?.selectedId?.()); },
    selectActor(u, id) { return window.N2?.select?.(ui(u), id || ''); },
    anonymousCount(e, personId, opts) { return window.R4Index?.getAnonymousCount(eng(e), personId, opts); },
    autonomyConfig(e) { return window.R4Scheduler?.getConfig(eng(e)); },
    dailySummary(e, opts) { return window.R4Scheduler?.getDailySummary(eng(e), opts) || []; }
  };

  const family = {
    getFamilies(e, opts) { return window.R4Index?.getFamilies(eng(e), opts) || []; },
    getRelations(e, type, opts) { return window.R4Index?.getRelationsByType(eng(e), type, opts) || []; },
    profileRelationships(e, id, opts) { return window.R4Index?.getProfileRelationships(eng(e), id, opts) || []; },
    createMarriage(e, idA, idB, opts) { return window.R4Entities?.createMarriage(eng(e), idA, idB, opts); },
    addChild(e, marriageId, childData, opts) { return window.R4Entities?.addChildToFamily(eng(e), marriageId, childData, opts); },
    addSpecialRelation(e, marriageId, leadRole, thirdId, opts) {
      return window.R4Entities?.addSpecialRelation(eng(e), marriageId, leadRole, thirdId, opts);
    },
    endRelation(e, relId, opts) { return window.R4Entities?.endRelation(eng(e), relId, opts); },
    archive(e, opts) { return window.R4Index?.getRelationshipArchive(eng(e), opts) || []; }
  };

  const district = {
    listDistricts(e) { return window.R4Index?.listDistricts(eng(e)) || []; },
    residents(e, name) { return window.R4Index?.getByDistrict(eng(e), name) || []; },
    currentScene(e) { return eng(e)?.state?.currentScene || 'shop'; },
    stats(e) {
      const members = agency.getMembers(e);
      return window.R4Worker?.computeStats(members);
    }
  };

  const render = {
    invalidatePortraitCache() {
      window.PortraitEngine?.clearCache?.();
    },
    portraitSupported() {
      return Boolean(window.PortraitEngine);
    }
  };

  function filterStorageKey(slot) {
    return FILTER_KEY_PREFIX + (slot === 'practice' ? 'practice' : 'normal');
  }

  function disposeScope(name) {
    const list = scopes.get(name);
    if (!list) return 0;
    let removed = 0;
    for (const item of list) {
      try {
        item.target?.removeEventListener?.(item.type, item.handler, item.options);
        removed++;
      } catch { /* ignore */ }
    }
    scopes.delete(name);
    return removed;
  }

  function bindScoped(scopeName, target, type, handler, options) {
    if (!target || typeof target.addEventListener !== 'function' || typeof handler !== 'function') {
      return false;
    }
    let list = scopes.get(scopeName);
    if (!list) {
      list = [];
      scopes.set(scopeName, list);
    }
    target.addEventListener(type, handler, options);
    list.push({ target, type, handler, options });
    return true;
  }

  function mountScope(scopeName, setupFn) {
    disposeScope(scopeName);
    const on = (target, type, handler, options) => bindScoped(scopeName, target, type, handler, options);
    if (typeof setupFn === 'function') setupFn(on);
    return () => disposeScope(scopeName);
  }

  function scopeListenerCount(scopeName) {
    if (scopeName !== undefined) return (scopes.get(scopeName) || []).length;
    let total = 0;
    for (const list of scopes.values()) total += list.length;
    return total;
  }

  function saveFilters(slot, filters) {
    try {
      sessionStorage.setItem(filterStorageKey(slot), JSON.stringify(filters || {}));
      return true;
    } catch {
      return false;
    }
  }

  function loadFilters(slot) {
    try {
      const raw = sessionStorage.getItem(filterStorageKey(slot));
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch {
      return {};
    }
  }

  function clearFilters(slot) {
    try {
      sessionStorage.removeItem(filterStorageKey(slot));
      return true;
    } catch {
      return false;
    }
  }

  const uiFacade = {
    mountScope,
    bindScoped,
    disposeScope,
    scopeListenerCount,
    saveFilters,
    loadFilters,
    clearFilters,
    hasLegacyCompat() {
      return Boolean(window.GameEngine && window.GameUI);
    }
  };

  window.R4Domains = {
    agency,
    personal,
    family,
    district,
    render,
    ui: uiFacade
  };
})();
