'use strict';
// Inspect the supplied snapshot directly. Game accessors may hydrate legacy fields.
(() => {
  const labels = {
    structure:'核心列表格式异常', calendar:'日期或时段越界', finance:'账目数值异常',
    identity:'在册会员编号缺失或重复', age:'在册会员年龄异常',
    reference:'牵线板选择已失效', pair:'公开关系的双方资料不完整或指向同一人'
  };
  const validId = id => typeof id === 'string' ? !!id.trim() : Number.isSafeInteger(id);
  function inspect(state) {
    const findings = new Map();
    const flag = code => findings.set(code, (findings.get(code) || 0) + 1);
    const list = key => {
      if (Array.isArray(state?.[key])) return state[key];
      flag('structure');
      return [];
    };
    for (const [key,min,max] of [['year',1,Infinity],['month',1,12],['dayOfMonth',1,30],
      ['day',1,Infinity],['period',0,2]]) {
      const value = state?.[key];
      if (!Number.isSafeInteger(value) || value < min || value > max) flag('calendar');
    }
    for (const value of [state?.money,state?.stats?.totalIncome,state?.stats?.totalExpense]) {
      if (!Number.isFinite(value)) flag('finance');
    }
    const members = new Set();
    for (const person of list('members')) {
      if (!validId(person?.id) || members.has(person.id)) flag('identity');
      else members.add(person.id);
      if (!Number.isFinite(person?.age) || person.age < 0) flag('age');
    }
    for (const id of [state?.selectedMaleId,state?.selectedFemaleId]) {
      if (id != null && !members.has(id)) flag('reference');
    }
    // Snapshots in different ledgers are legitimate. Never enumerate private links.
    for (const key of ['friends','dating','marriages']) {
      for (const row of list(key)) {
        if (row?.archived) continue;
        const a = row?.male?.id, b = row?.female?.id;
        if (!validId(a) || !validId(b) || a === b) flag('pair');
      }
    }
    return Array.from(findings, ([code,count]) => ({code,count}));
  }

  function render(body) {
    const rows = inspect(window.GameEngine.state);
    body.innerHTML = `<h3>存档健康检查</h3>
      <p>只读检查当前页面的日期、账目、会员编号与年龄、牵线板引用和公开关系。不会保存、修复或删除数据。</p>
      <div role="status">${rows.length ? '<strong>建议复核</strong><ul>' +
        rows.map(({code,count})=>`<li>${labels[code]} · ${count} 项</li>`).join('') +
        '</ul><p>请先导出备份，再核对相关台账。不要直接清除浏览器数据。</p>' :
        '本次检查范围内未发现异常。'}</div>
      <p>历史快照、多重关系和匿名记录不会被当作重复会员处理。</p>`;
  }
  window.R4Health = {inspect,render};
})();
