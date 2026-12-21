(() => {
  'use strict';
  const statuses = new Set(['pending','accepted','declined']);
  const permissions = new WeakMap();
  const fail = msg => ({ok:false,msg});
  const idValid = id => typeof id === 'string' && id.trim() === id && id.length > 0;
  const rows = eng => Array.isArray(eng?.state?.privateCompanionLetters) ? eng.state.privateCompanionLetters : [];
  const isLetter = row => row && /^companion_letter_[1-9]\d*$/.test(row.id) &&
    idValid(row.senderId) && idValid(row.recipientId) && row.senderId !== row.recipientId && statuses.has(row.status);
  const day = eng => Number.isFinite(eng.state.day) ? eng.state.day : 1;

  function list(eng,{status='pending',personId}={}) {
    if (status !== 'all' && !statuses.has(status)) return [];
    return rows(eng).filter(row => isLetter(row) &&
      (status === 'all' || row.status === status) &&
      (personId === undefined || row.senderId === personId || row.recipientId === personId))
      .slice().reverse().map(row => ({...row}));
  }

  function offer(eng,senderId,recipientId) {
    if (!eng?.state || !idValid(senderId) || !idValid(recipientId) || senderId === recipientId)
      return fail('请选择两位不同的成年人物。');
    const core = window.PrivateCompanion;
    if (typeof core?.snapshot !== 'function') return fail('私密伴侣功能暂不可用。');
    const snapshot = core.snapshot(eng,senderId);
    if (!snapshot?.people?.some(person => person.id === recipientId)) return fail('该人物当前不能接收私密伴侣邀请。');
    // Closed conversations remain in the ledger but do not block a new invitation.
    if (snapshot.threads?.some(thread => !thread?.ended && thread?.status !== 'ended' && Array.isArray(thread?.participantIds) &&
      thread.participantIds.includes(senderId) && thread.participantIds.includes(recipientId)))
      return fail('这两位已建立私密伴侣关系，请前往专属台账。');
    const eligibility = core.eligibility?.(eng,senderId,recipientId);
    if (eligibility && !eligibility.ok) return fail(eligibility.msg || eligibility.reason || '两人的关系尚未达到私密沟通条件。');
    if (list(eng).some(row => (row.senderId === senderId && row.recipientId === recipientId) ||
      (row.senderId === recipientId && row.recipientId === senderId)))
      return fail('这两位已有待处理的私密伴侣邀请。');
    const ids = new Set(rows(eng).map(row => row?.id));
    let serial = 1;
    while (ids.has('companion_letter_'+serial)) serial++;
    const letter = {id:'companion_letter_'+serial,senderId,recipientId,status:'pending',createdDay:day(eng)};
    if (!Array.isArray(eng.state.privateCompanionLetters)) eng.state.privateCompanionLetters = [];
    eng.state.privateCompanionLetters.push(letter);
    eng.saveGame?.();
    return {ok:true,msg:'邀请已放入县城来信；收件人接受前不会建立私密伴侣关系。',letter:{...letter}};
  }

  function pending(eng,id,recipientId) {
    if (!idValid(id) || !idValid(recipientId)) return null;
    const matches = rows(eng).filter(row => row?.id === id);
    if (matches.length !== 1) return null;
    const row = matches[0];
    return isLetter(row) && row.recipientId === recipientId && row.status === 'pending' ? row : null;
  }

  // A persisted letter alone cannot authorize creating a thread. Only the call
  // initiated by this service can consume the exact matching in-memory grant.
  function authorizes(eng,letterId,senderId,recipientId) {
    if (!eng || typeof eng !== 'object') return false;
    const grant = permissions.get(eng);
    if (!grant || grant.id !== letterId || grant.senderId !== senderId || grant.recipientId !== recipientId) return false;
    permissions.delete(eng);
    return true;
  }

  function accept(eng,letterId,recipientId) {
    const row = pending(eng,letterId,recipientId);
    if (!row) return fail('没有这封待收件人确认的邀请。');
    const core = window.PrivateCompanion;
    if (typeof core?.start !== 'function') return fail('私密伴侣功能暂不可用。');
    if (permissions.has(eng)) return fail('另一封邀请正在处理。');
    row.status = 'accepted';
    row.resolvedDay = day(eng);
    permissions.set(eng,row);
    let result;
    try {
      result = core.start(eng,row.senderId,row.recipientId,{source:'letter',letterId:row.id});
    } catch (err) {
      row.status = 'pending';
      delete row.resolvedDay;
      throw err;
    } finally {
      permissions.delete(eng);
    }
    if (!result?.ok) {
      row.status = 'pending';
      delete row.resolvedDay;
      return result || fail('暂未能建立私密伴侣关系。');
    }
    return {...result,letter:{...row}};
  }

  function decline(eng,letterId,recipientId) {
    const row = pending(eng,letterId,recipientId);
    if (!row) return fail('没有这封待收件人确认的邀请。');
    row.status = 'declined';
    row.resolvedDay = day(eng);
    eng.saveGame?.();
    return {ok:true,msg:'已谢绝邀请，没有建立私密伴侣关系。',letter:{...row}};
  }

  window.PrivateCompanionLetters = Object.freeze({list,offer,accept,decline,authorizes});
})();
