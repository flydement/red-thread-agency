(() => {
  'use strict';

  const alias = '涅槃者';
  const validId = v => typeof v === 'string' && v.length > 0 && v.trim() === v;
  function rows(eng) {
    const all = eng?.state?.monasticKinLineage;
    return Array.isArray(all) ? all.filter(r => r && validId(r.oldId) && validId(r.newId) && r.oldId !== r.newId) : [];
  }

  function equivalentIds(entries, id) {
    const found = new Set([id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const {oldId,newId} of entries) {
        if (found.has(oldId) === found.has(newId)) continue;
        found.add(oldId);
        found.add(newId);
        changed = true;
      }
    }
    return [...found];
  }

  // Called by the rebirth transaction before its single save. Neither the child
  // nor any original family/biological/gestational record is reassigned.
  function relabel(eng, oldId, newId) {
    if (!eng?.state || !validId(oldId) || !validId(newId) || oldId === newId)
      return {ok:false,msg:'旧身份与新身份必须是两个不同的人物编号。'};
    const current = rows(eng);
    if (current.some(r => r.oldId === oldId && r.newId === newId)) return {ok:true,changed:false};
    if (current.some(r => r.oldId === oldId || r.newId === newId || r.oldId === newId))
      return {ok:false,msg:'旧身份已归档，或新人物编号已被占用。'};
    eng.state.monasticKinLineage = [...current,{oldId,newId}];
    return {ok:true,changed:true};
  }

  const isDetached = (eng,id) => validId(id) && rows(eng).some(r => r.oldId === id);
  const parentText = (eng,id,ordinaryName) => isDetached(eng,id) ? alias : ordinaryName;
  function parentLabel(eng,id,ordinaryName) {
    if (isDetached(eng,id)) return {id:null,name:alias,clickable:false,detached:true};
    return {id,name:ordinaryName,clickable:validId(id),detached:false};
  }
  function maskParents(eng,parents) {
    return Array.isArray(parents) ? parents.filter(Boolean).map(p => isDetached(eng,p.id)
      ? parentLabel(eng,p.id,p.name)
      : {...p,...parentLabel(eng,p.id,p.name)}) : [];
  }
  const publicChildLinks = (eng,id,links) => isDetached(eng,id) ? [] : links;

  // Existing kinship checks still see completely unmodified biological IDs.
  // When either selected character has reincarnated, also test their old IDs.
  const sameLineage = (eng,a,b) => validId(a) && validId(b) && (a === b || equivalentIds(rows(eng),a).includes(b));

  function guardRelated(eng,a,b,isRelated) {
    if (!validId(a) || !validId(b) || typeof isRelated !== 'function') return false;
    const links = rows(eng);
    if (!links.length) return Boolean(isRelated(a,b));
    const first = equivalentIds(links,a), second = equivalentIds(links,b);
    if (a !== b && second.includes(a)) return true;
    return first.some(x => second.some(y => isRelated(x,y)));
  }

  window.MonasticKin = Object.freeze({relabel,isDetached,parentText,parentLabel,maskParents,publicChildLinks,sameLineage,guardRelated});
})();
