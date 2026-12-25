'use strict';
// Independent of the live slot and cloud sync. Never replace a live save automatically.
(() => {
  const recent = new Map(), lastDay = new Map();
  const conflictCopies = new Map();
  let connection, lastTime = 0;
  function database() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open('red-thread-r4-recovery', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('points', {keyPath:'id'});
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(Error('blocked'));
        request.onsuccess = () => resolve(request.result);
      }).catch(error => { connection = null; throw error; });
    }
    return connection;
  }

  async function transaction(mode, run) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('points', mode);
      const request = run(tx.objectStore('points'));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error);
    });
  }

  const range = slot => IDBKeyRange.bound(slot + '/', slot + '/\uffff');
  async function list(slot) {
    const rows = await transaction('readonly', store => store.getAll(range(slot)));
    return rows.sort((a,b) => b.time - a.time);
  }

  async function checkpoint(e, reason, raw = null) {
    try {
      const slot = e.saveSlot, time = Math.max(Date.now(), lastTime + 1);
      lastTime = time;
      if (!e.validSaveCore(e.state)) return false;
      const data = raw ?? JSON.stringify(e.savePayload());
      const manual = reason === '手动';
      const conflict = reason === '冲突前';
      const prefix = slot + (manual ? '/manual' : conflict ? '/conflict' : '/auto');
      const day = conflict ? JSON.parse(data).day : e.state.day;
      const nonce = crypto.getRandomValues(new Uint32Array(2)).join('-');
      const point = {id:prefix + '/' + time + '-' + nonce, slot, time, reason, day, data};
      await transaction('readwrite', store => {
        store.put(point);
        const keys = store.getAllKeys(range(prefix));
        keys.onsuccess = () => {
          for (const id of keys.result.slice(0, -3)) store.delete(id);
        };
      });
      if (!manual && !conflict) {recent.set(slot, time);lastDay.set(slot, day);}
      return true;
    } catch { return false; }
  }

  // Only snapshot committed data. A quota error cannot invalidate the live save.
  const pending = new Set();
  window.addEventListener('m349-save-state', event => {
    const e = window.GameEngine, slot = e.saveSlot;
    if (!event.detail?.ok || event.detail.unchanged || pending.has(slot)) return;
    const days=e.state.day-lastDay.get(slot);
    if (!(days>=7||days<0) && Date.now() - (recent.get(slot)||0) < 600000) return;
    const data = e.saveBaseline.get(e.currentSaveKey());
    if (!data) return;
    pending.add(slot);
    checkpoint(e, '自动', data).finally(() => pending.delete(slot));
  });

  // Never capture tentative changes from a failed transaction.
  async function protectConflict(e) {
    const slot = e.saveSlot, data = e.saveBaseline.get(e.currentSaveKey());
    if (!data || conflictCopies.get(slot) === data) return;
    conflictCopies.set(slot, data);
    if (!await checkpoint(e, '冲突前', data) && conflictCopies.get(slot) === data) {
      conflictCopies.delete(slot);
    }
  }

  function unchanged(e, slot, baseline) {
    try {
      return e.saveSlot === slot && baseline === e.saveBaseline.get(e.currentSaveKey()) &&
        window.M3Storage.matches(localStorage.getItem(e.currentSaveKey()), baseline ?? null);
    } catch { return false; }
  }

  async function protect(e, reason) {
    const state = e.state, slot = e.saveSlot, baseline = e.saveBaseline.get(e.currentSaveKey());
    const panel = document.querySelector('#modalSheet > :first-child');
    const ok = await checkpoint(e, reason);
    const fresh=()=> (!panel||panel.isConnected)&&state===e.state&&slot===e.saveSlot&&unchanged(e,slot,baseline);
    if(!fresh())return false;
    if(ok)return true;
    const accepted=await window.GameUI?.confirmDialog?.({title:'恢复点未写入',message:'本机恢复点写入失败。建议取消并先导出存档。仍继续吗？',tone:'warn'});
    return Boolean(accepted&&fresh());
  }

  async function showPoints(root, slot, recovery = false) {
    const e = window.GameEngine;
    const label = slot === 'practice' ? '测试档' : '正式档';
    const box = document.createElement('section');
    root.append(box);
    box.textContent = '正在查询本机恢复点…';
    try {
      const rows = await list(slot);
      box.textContent = rows.length ? '' : label + '暂无恢复点';
      for (const point of rows) {
        const row = document.createElement('div');
        row.className = 'county-plan';
        const title = document.createElement('strong');
        title.textContent = label + ' · ' + point.reason + ' · 第' + point.day + '天 · ' + new Date(point.time).toLocaleString();
        row.append(title, window.M3SaveRecovery.backupTools(() => point.data, label).box);
        if (!recovery) {
          const button = document.createElement('button');
          button.className = 'btn-subtle';
          button.textContent = '恢复此进度';
          button.onclick = async () => {
            if(e.saveSlot!==slot||!await window.GameUI?.confirmDialog?.({title:'恢复进度',message:'将替换当前'+label+'。继续恢复吗？',tone:'warn'})||!button.isConnected||e.saveSlot!==slot)return;
            button.disabled = true;
            try {
              const parsed = JSON.parse(point.data);
              if (parsed.saveMode !== slot || !e.validSaveCore(parsed)) throw Error('invalid');
              const baseline = e.saveBaseline.get(e.currentSaveKey()), state = e.state;
              if (!await checkpoint(e,'恢复前') || state !== e.state ||
                  !unchanged(e, slot, baseline) || !button.isConnected) {
                window.GameUI.toast('未能保护当前进度，已取消恢复。','warn');
                return;
              }
              const result = e.importSaveJSON(point.data);
              if (result.ok) location.reload();
              else window.GameUI.toast(result.msg,'warn');
            } catch { window.GameUI.toast('恢复点不可读，未导入。','warn'); }
            finally { button.disabled = false; }
          };
          row.append(button);
        }
        box.append(row);
      }
    } catch { box.textContent = '此浏览器无法读取本机恢复点，请使用文件备份。'; }
  }
  window.M3Backups = {protectConflict, checkpoint, list, protect, showPoints};
})();
