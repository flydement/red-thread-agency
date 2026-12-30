'use strict';
(() => {
  const e = window.GameEngine, ui = window.GameUI;
  const esc = value => ui.escapeAttr(value);
  const metrics = {totalIncome:'收入',totalExpense:'支出',totalDeals:'成单',divorces:'离婚',births:'出生'};
  const button = (label, attr) => `<button type="button" class="btn-subtle" ${attr}>${esc(label)}</button>`;

  const demoCounts = state => {
    const seen = new Map();
    const add = p => { if (p?.id && !seen.has(p.id)) seen.set(p.id, p); };
    for (const p of state?.members || []) add(p);
    for (const rows of [state?.marriages, state?.dating, state?.friends]) {
      for (const row of rows || []) { if (row?.male) add(row.male); if (row?.female) add(row.female); }
    }
    let adultCount = 0, matchableCount = 0;
    for (const p of seen.values()) {
      if (Number.isFinite(p.age) && p.age >= 18) {
        adultCount++;
        if (p.status === 'single' && !p.dead && !p.deceased) matchableCount++;
      }
    }
    return {adultCount, matchableCount};
  };
  function annual(state) {
    const base = state.annualBase || {};
    const report = {year:state.year, partial:base.partial};
    for (const key of Object.keys(metrics)) report[key] = (state.stats[key] || 0) - (base[key] || 0);
    const cur = demoCounts(state);
    report.newAdults = Number.isFinite(base.adultCount) ? Math.max(0, cur.adultCount - base.adultCount) : 0;
    report.newlyMatchable = Number.isFinite(base.matchableCount) ? Math.max(0, cur.matchableCount - base.matchableCount) : 0;
    return report;
  }
  function recordYear(state, summary) {
    if (!Array.isArray(state.annualReports)) state.annualReports = [];
    const cur = demoCounts(state);
    state.annualReports.unshift({...annual(state), rank:summary.rankTitle, prize:summary.prize});
    state.annualBase = {
      ...Object.fromEntries(Object.keys(metrics).map(key => [key,state.stats[key] || 0])),
      adultCount: cur.adultCount,
      matchableCount: cur.matchableCount
    };
  }
  function ledgerRow(state, date) {
    const ledger = state.r453Ledger;
    if (!ledger) return null;
    const income = state.stats.totalIncome - ledger.income;
    const expense = state.stats.totalExpense - ledger.expense;
    if (![income,expense].every(Number.isFinite)) return null;
    return {day:date.day,year:date.year,month:date.month,income,expense,partial:!!ledger.partial};
  }
  function closeLedgerDay(state, date) {
    const row = ledgerRow(state,date);
    if (!row || state.r453Ledger.rows[0]?.day === date.day) return;
    state.r453Ledger = {income:state.stats.totalIncome,expense:state.stats.totalExpense,
      rows:[row,...state.r453Ledger.rows.slice(0,359)]};
  }
  function ledgerMarkup(state) {
    const ledger = state.r453Ledger;
    if (!Array.isArray(ledger?.rows)) return '';
    const months = new Map();
    for (const row of [ledgerRow(state,state),...ledger.rows.slice(0,360)]) {
      if (!row || ![row.day,row.year,row.month,row.income,row.expense].every(Number.isFinite)) continue;
      const key = '第 '+row.year+' 年 '+row.month+' 月';
      if (!months.has(key)) months.set(key,{income:0,expense:0,items:[]});
      const month = months.get(key);
      month.income += row.income;
      month.expense += row.expense;
      month.items.push('<li>第 '+row.day+' 天'+(row.partial?'（部分）':'')+' · 收入 '+row.income.toLocaleString()+' · 支出 '+row.expense.toLocaleString()+'</li>');
    }
    return '<details id="r453Ledger"><summary>经营流水 · 最近 360 个结算日及今日</summary>'+
      '<p>按经营统计增量汇总，包含结算时发放的奖金。旧档从升级时开始，首尾月份可能不完整。</p>'+
      [...months].map(([key,m])=>'<details><summary>'+key+' · 净额 '+(m.income-m.expense).toLocaleString()+'</summary>'+
        '<p>收入 '+m.income.toLocaleString()+' · 支出 '+m.expense.toLocaleString()+'</p><ol>'+m.items.join('')+'</ol></details>').join('')+'</details>';
  }
  function showYears(body) {
    const reports = [annual(e.state), ...(Array.isArray(e.state.annualReports) ? e.state.annualReports.filter(Boolean) : [])];
    const extraMetrics = {...metrics, newAdults:'新增成年', newlyMatchable:'新可相亲'};
    body.innerHTML = (window.M3MonthlyReport?.markup(e.state)||'') + ledgerMarkup(e.state) + '<p>按经营统计与在册人口的年度增量计算，收入含年终奖金。旧档从首次升级时开始统计。</p>' +
      reports.map((row,i) => `<details ${i ? '' : 'open'}><summary>第 ${esc(row.year)} 年 · ${esc(row.rank || '本年迄今')}${row.partial ? '（部分）' : ''}</summary>
      <div class="m3-metrics">${Object.entries(extraMetrics).map(([key,label]) =>
        `<div>${label}<strong>${Number(row[key] || 0).toLocaleString()}</strong></div>`).join('')}</div></details>`).join('');
  }

  // Scope all indexes to the open panel. Gameplay may replace arrays or entire
  // characters on every action. Do not expose undisclosed or anonymous contacts.
  function indexPeople() {
    const s = e.state;
    const people = new Map(), links = new Map();
    const add = p => { if (p?.id && !people.has(p.id)) people.set(p.id,p); };
    for (const p of s.members) add(p);
    const pairs = [['配偶',s.marriages],['交往',s.dating],['朋友',s.friends]];
    for (const [kind,rows] of pairs) for (const row of rows || []) {
      if (!row || row.hidden || row.anonymous || row.source === 'anonymous_pending') continue;
      if (kind === '配偶' && e.isMarriageArchived(row)) continue;
      const {male, female} = row;
      if (!male?.id || !female?.id) continue;
      add(male); add(female);
      for (const [a,b] of [[male,female],[female,male]]) {
        if (!links.has(a.id)) links.set(a.id,[]);
        links.get(a.id).push({kind,id:b.id,name:b.name,date:row.marriedDate || row.startedDate || row.addedDate});
      }
    }
    for (const row of s.platonicFriends || []) {
      if (row?.hidden || row?.anonymous || !Array.isArray(row?.ids) || row.ids.length !== 2) continue;
      const [a,b] = row.ids.map(id => people.get(id));
      if (!a || !b) continue;
      for (const [person,peer] of [[a,b],[b,a]]) {
        if (!links.has(person.id)) links.set(person.id, []);
        const edges = links.get(person.id);
        if (!edges.some(item=>item.id === peer.id && item.kind === '朋友')) {
          edges.push({kind:'朋友',id:peer.id,name:peer.name,date:row.addedDate});
        }
      }
    }
    return {people,links};
  }

  function population(body) {
    const all = [...indexPeople().people.values()];
    const count = group => {
      const map = new Map();
      for (const p of all) {
        const k = group(p) || '未登记';
        map.set(k,(map.get(k)||0)+1);
      }
      return [...map].sort((a,b) => b[1]-a[1]).map(([name,n]) =>
        `<div class="m3-bar"><span>${esc(name)}</span><meter max="${all.length}" value="${n}"></meter><b>${n}</b></div>`).join('');
    };
    const groups = {
      性别:p=>({M:'男',F:'女'})[p.gender],
      年龄:p=>p.age<18?'未满 18 岁':p.age<30?'18–29 岁':p.age<45?'30–44 岁':p.age<60?'45–59 岁':'60 岁以上',
      职业:p=>p.job
    };
    body.innerHTML = `<h3>已登记 ${all.length} 人</h3>
      <p>统计在册会员、朋友、交往对象和在婚家庭中的人物档案，按人物编号去重。出生、成单、离婚见年报。</p>` +
      Object.entries(groups).map(([name,fn],i)=>`<details ${i<2?'open':''}><summary>${name}</summary>${count(fn)}</details>`).join('');
    const area=document.createElement('details'), snapshot=e.state;
    area.innerHTML='<summary>地区</summary>统计中…';
    body.insertBefore(area,body.lastElementChild);
    const job=R4Worker.computeStats(all,{channel:'deskPopulation'});
    job.promise.then(answer=>{
      if(!area.isConnected||snapshot!==e.state||answer.cancelled)return;
      const bars=answer.ok?Object.entries(answer.result.byDistrict)
        .sort((a,b)=>b[1]-a[1]).map(([name,n])=>
          `<div class="m3-bar"><span>${esc(name)}</span><meter max="${all.length}" value="${n}"></meter><b>${n}</b></div>`).join('')
        :count(p=>p.district);
      area.innerHTML='<summary>地区</summary>'+bars;
      area.dataset.ready='true';
    });

  }

  function networkMarkup(id, people, links) {
    // Second-degree paths are limited to public desk records in agency mode.
    if (!window.N2?.selectedId || window.N2.selectedId()) return '';
    const direct = links.get(id) || [];
    const seen = new Set([id,...direct.map(x=>x.id)]);
    const paths = [];
    for (const via of direct) {
      for (const next of links.get(via.id) || []) {
        if (seen.has(next.id) || !people.has(next.id)) continue;
        seen.add(next.id);
        const text = via.kind+' · '+via.name+' → '+next.kind+' · '+next.name;
        paths.push(button(text,'data-person-id="'+esc(next.id)+'"'));
        if (paths.length === 20) break;
      }
      if (paths.length === 20) break;
    }
    return paths.length ? '<details data-r454-network><summary>关系网络 · 间接联系（最多 20 人）</summary>'+
      '<p>沿公开登记的配偶、交往与朋友关系查看，每人显示一条路径。</p><div class="m3-links">'+paths.join('')+'</div></details>' : '';
  }
  function directory(body) {
    const {people,links} = indexPeople();
    const members = new Map(e.state.members.map(p=>[p.id,p]));
    body.innerHTML = '<input type="search" placeholder="姓名、国家、职业、地区、分组" aria-label="查找人物"><label><input type="checkbox"> 仅星标</label><div data-r4-directory-filters></div><div data-list></div><section data-person></section>';
    const search = body.querySelector('input'), star = body.querySelector('[type=checkbox]');
    const list = body.querySelector('[data-list]'), detail = body.querySelector('[data-person]');
    let page = 0, origin = null, current = null;
    const history = [];
    const normalize = text => text.normalize('NFKC').toLowerCase();
    const allPeople = [...people.values()];
    const filterRow=p=>({name:p.name,gender:p.gender,age:p.age,job:p.job,district:p.district,group:p.dossierGroup,
      relation:(links.get(p.id)||[]).some(x=>x.kind==='配偶')?'已婚':(links.get(p.id)||[]).some(x=>x.kind==='交往')?'交往':(links.get(p.id)||[]).some(x=>x.kind==='朋友')?'朋友':'在册'});
    const filters=window.R4PeopleFilters.mount(body.querySelector('[data-r4-directory-filters]'),allPeople.map(filterRow),()=>{page=0;clearDetails();render();});
    let queryEpoch=0;
    function drawMatches(matches) {
      const selected=filters.read();
      matches=matches.filter(p=>window.R4PeopleFilters.matches(filterRow(p),selected));
      page = Math.min(page,Math.max(0,Math.ceil(matches.length/10)-1));
      list.innerHTML = `<p role="status">${matches.length} 人 · 第 ${page+1} / ${Math.max(1,Math.ceil(matches.length/10))} 页</p><div class="m3-chips">` +
        matches.slice(page*10,page*10+10).map(p=>button((p.starred?'★ ':'')+p.name+' · '+p.age+'岁', `data-person-id="${esc(p.id)}"`)).join('')+
        '</div><div class="m3-pager">'+(page?button('上一页','data-step="-1"'):'')+
        (matches.length>(page+1)*10?button('下一页','data-step="1"'):'')+'</div>';
    }
    function syncMatches() {
      const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
      return allPeople.filter(p=>{
        if (star.checked && !p.starred) return false;
        if (!terms.length) return true;
        const country = String(p.nationality||'').trim() || '中国';
        const text = normalize([p.name,country,country!=='中国'?'外籍 外国人':'',p.ethnicityTag||'',p.job,p.district,p.dossierGroup].join(' '));
        return terms.every(word=>text.includes(word));
      });
    }
    function render() {
      const request=++queryEpoch;
      if (window.R4Worker?.searchPeople) {
        const snapshot = e.state;
        const job = window.R4Worker.searchPeople(allPeople, {query:search.value, starOnly:star.checked, channel:'deskDirectory'});
        job.promise.then(answer=>{
          if (!list.isConnected || snapshot !== e.state || request!==queryEpoch || answer.cancelled) return;
          if (answer.ok && Array.isArray(answer.result?.ids)) {
            drawMatches(answer.result.ids.map(id=>people.get(id)).filter(Boolean));
          } else {
            drawMatches(syncMatches());
          }
        });
        return;
      }
      drawMatches(syncMatches());
    }
    function show(id) {
      const p = people.get(id);
      if (!p) return;
      current = id;
      const edges = [...(links.get(id)||[])];
      const timeline = window.R4Index?.relationshipTimeline(e,id) || [];
      const events = [];
      for (const row of edges) if (row.date) events.push([row.date,row.kind+' · '+row.name]);
      for (const ex of p.exes || []) {
        edges.push({kind:ex.label || '前任',id:ex.id,name:ex.name});
        events.push([ex.endedAt || ex.brokeUpAt,'关系结束 · '+ex.name]);
      }
      for (const parent of FamilyLife.parents(e,id)) edges.push({kind:'父母',...parent});
      for (const row of FamilyLife.forParent(e,id)) {
        const c = row.child;
        edges.push({kind:'子女',name:c.name || '未取名',id:c.id});
        if (c.birthYear) events.push([`第${c.birthYear}年 ${c.birthMonth || 1}月${c.birthDay || 1}日`,'子女出生 · '+(c.name||'未取名')]);
      }
      for (const job of p.occupationHistory || []) {
        events.push([job.date,typeof job==='string' ? job : job.job+(job.to?' → '+job.to:'')]);
      }
      const dateKey = text => {
        const m = String(text).match(/(\d+)年\s*(\d+)月(\d+)日/);
        return m ? (+m[1]*12 + +m[2])*31 + +m[3] : Infinity;
      };
      events.sort((a,b)=>dateKey(a[0])-dateKey(b[0]));
      detail.innerHTML = `<h3>${esc(p.name)} · ${esc(p.job)}</h3>
        ${members.has(id)?`<div class="m3-chips"><input maxlength="20" aria-label="会员分组" placeholder="会员分组" value="${esc(p.dossierGroup)}">
        <label><input type="checkbox" ${p.starred?'checked':''}> 星标</label>${button('保存分组和星标','data-group')}</div><p role="status"></p>`:''}
        <h4>人物关系</h4><div class="m3-links">${edges.map(edge=>{
          const label = edge.kind+' · '+edge.name;
          return people.has(edge.id)?button(label,`data-person-id="${esc(edge.id)}"`):`<span>${esc(label)}</span>`;
        }).join('') || '暂无已知关系'}</div>
        ${networkMarkup(id,people,links)}
        ${timeline.length ? `<details data-relation-timeline><summary>关系时间线 · ${timeline.length} 条</summary>
          <ol>${timeline.map(r=>`<li>第 ${r.day} 天 · ${esc(r.label)}</li>`).join('')}</ol></details>` : ''}
        <h4>人生时间线</h4><ol>${events.map(([date,event])=>`<li>${esc(date||'时间未记录')} · ${esc(event)}</li>`).join('') || '暂无履历'}</ol>`;
      const back = document.createElement('button');
      back.type='button';
      back.className='btn-subtle';
      back.dataset.directoryBack='';
      back.textContent=history.length?'返回上一位':'返回搜索结果';
      back.onclick=()=>{
        if (history.length) { show(history.pop()); return; }
        detail.replaceChildren();
        current=null;
        const target=[...list.querySelectorAll('[data-person-id]')].find(b=>b.dataset.personId===origin) || search;
        target.focus();
        target.scrollIntoView({block:'nearest'});
      };
      detail.prepend(back);
      const save = detail.querySelector('[data-group]');
      if (save) save.onclick = () => {
        p.dossierGroup = detail.querySelector('input').value.trim().slice(0,20);
        p.starred = detail.querySelector('[type=checkbox]').checked;
        detail.querySelector('[role=status]').textContent = e.saveGame()?'已保存，可在会员册搜索分组。':'未写入存档，请导出当前进度。';
        render();
        ui.renderAll();
      };
      detail.scrollIntoView({block:'nearest'});
    }
    body.onclick = event => {
      const data = event.target.dataset;
      if (data.step) { page += Number(data.step); clearDetails(); render(); }
      if (data.personId) {
        if (list.contains(event.target)) { history.length=0; origin=data.personId; }
        else if (current && current!==data.personId) {
          history.push(current);
          if (history.length>30) history.shift();
        }
        show(data.personId);
      }
    };
    function clearDetails() {
      detail.replaceChildren();
      history.length=0;
      origin=current=null;
    }
    search.oninput = star.onchange = () => { page=0; clearDetails(); render(); };
    render();
  }

  function tasks(body) {
    const {items} = e.getDailyTodoData();
    const buckets = [[],[],[]];
    for (const item of items) buckets[item.tone==='danger'?0:item.priority<=20?1:2].push(item);
    const savedOpen = (() => { try { return JSON.parse(localStorage.getItem('rta_r4_desk_todo_open') || 'null'); } catch { return null; } })();
    const firstNonEmpty = buckets.findIndex(b=>b.length);
    body.innerHTML = ['紧急','优先','日常'].map((title,i)=>{
      const isOpen = Array.isArray(savedOpen) ? Boolean(savedOpen[i]) : (i===firstNonEmpty);
      return `<details data-todo-bucket="${i}" ${isOpen?'open':''}><summary>${title} · ${buckets[i].length}</summary><div></div></details>`;
    }).join('');
    body.querySelectorAll('details[data-todo-bucket]').forEach(el=>{
      el.addEventListener('toggle',()=>{
        try {
          const states = [...body.querySelectorAll('details[data-todo-bucket]')].map(d=>d.open);
          localStorage.setItem('rta_r4_desk_todo_open', JSON.stringify(states));
        } catch {}
      });
    });
    body.querySelectorAll('details div').forEach((panel,i)=>{
      let count = 0;
      const more = document.createElement('button');
      more.className = 'btn-subtle';
      more.textContent = '再显示 20 项';
      function append() {
        more.remove();
        for (const item of buckets[i].slice(count,count+20)) {
          const row = document.createElement('button');
          row.className = 'btn-subtle';
          row.textContent = item.categoryLabel + ' · ' + item.title + ' · ' + item.reason;
          row.onclick = () => { ui.closeModal(); ui.jumpToTodoTarget(item.targetKind,item.targetId,item.targetRole,item.category); };
          panel.append(row);
        }
        count += 20;
        if (count < buckets[i].length) panel.append(more);
      }
      more.onclick = append;
      append();
    });
    if (e.isSandbox() && window.R4Autonomy?.getLog) {
      const logs = window.R4Autonomy.getLog(e, 20);
      const fold = document.createElement('details');
      fold.id = 'r4AutonomyLog';
      fold.innerHTML = `<summary>今日自主动态（仅沙盒） · ${logs.length}</summary>` +
        (logs.length
          ? `<ul>${logs.map(row=>`<li>第 ${esc(row.day ?? '?')} 天 · ${esc(window.A5NpcLife?.label(row.category)||row.category)} · ${esc(row.summary)}</li>`).join('')}</ul>`
          : '<p class="item-desc">暂无自主动态记录。</p>');
      body.append(fold);
    }
  }

  function saves(body) {
    const state=e.state,slot=e.saveSlot,key=e.currentSaveKey(),payload=JSON.stringify(e.savePayload());
    const size = new Blob([payload]).size;
    const committed = e.saveBaseline.get(key);
    let packed=0,safeRead=true,conflict=false;
    try{packed=M3Storage.packedSize(key);conflict=M3Storage.decode(localStorage.getItem(key))!==(committed??null);}catch{safeRead=false;}
    const storage = committed ? (new Blob([committed]).size/1048576).toFixed(2)+' MB' : '尚未写入';
    const busy=!!(e.fastForwarding||e.deferBatchSave),synced=safeRead&&!conflict&&payload===committed;
    const statusLabel=busy?'正在批量处理，请等待结算':!safeRead?'浏览器存储不可读取':conflict?'本机存档与本页基准不一致':synced?'当前进度已写入本机':committed?'当前进度存在未写入的变化':'当前档尚未写入本机';
    const valid=()=>body.isConnected&&state===e.state&&slot===e.saveSlot&&key===e.currentSaveKey();
    body.innerHTML = `<h3>${e.isSandbox()?'测试档':'正式档'} · 第 ${e.state.day} 天</h3>
      <div class="r4101-save-status" data-r4101-save-state data-state="${synced&&!busy?'ok':'notice'}"><strong>${statusLabel}</strong><small>${conflict?'请先导出当前进度；不会强制覆盖本机存档。':'本机状态实时核验，云同步与本机保存独立。'}</small></div>
      <p>当前进度约 ${(size/1048576).toFixed(2)} MB（JSON），最近写入 ${storage}。${packed ? `本机已压缩至 ${(packed/1048576).toFixed(2)} MB。旧版本无法直接读取，请先导出 JSON。` : ''}${size>3500000?'存档较大，建议立即导出文件。':''}</p>
      <div class="m3-chips">${button('保存当前进度','data-save')}${button('创建恢复点','data-copy')}${button('复制脱敏诊断信息','data-diag')}</div>
      <p role="status"></p><textarea data-diag-text readonly rows="6" aria-label="脱敏诊断信息" style="display:none;width:100%;box-sizing:border-box"></textarea><div data-export></div><h3>本机恢复点</h3>
      <p>每档各保留最近 3 份手动和 3 份自动备份。自动备份在写入时触发，间隔 10 分钟，另在快进、导入、重开和恢复前备份。清除浏览器数据也会删除这些副本。</p>
      <div data-points></div>`;
    body.querySelector('[data-export]').append(M3SaveRecovery.backupTools(()=>e.exportSaveJSON(),'R4').box);
    const refresh = () => {
      const panel = body.querySelector('[data-points]');
      panel.replaceChildren();
      M3Backups.showPoints(panel,e.saveSlot);
    };
    const status = body.querySelector('[role=status]');
    const diagBtn = body.querySelector('[data-diag]');
    if (diagBtn) diagBtn.onclick = async () => {
      const report = window.M3SaveRecovery?.buildDiagnosticReport?.();
      const text = JSON.stringify(report || {}, null, 2);
      try {
        if (!navigator.clipboard?.writeText) throw new Error();
        await navigator.clipboard.writeText(text);
        status.textContent = '已复制脱敏诊断信息（不含姓名、关系明细或正文）。';
      } catch {
        const area = body.querySelector('[data-diag-text]');
        if (area) { area.style.display = 'block'; area.value = text; area.focus(); area.select(); }
        status.textContent = '浏览器未允许自动复制，已选中脱敏诊断信息，可长按复制。';
      }
    };
    body.querySelector('[data-save]').onclick = () => {
      if(!valid())return;
      if(e.fastForwarding||e.deferBatchSave){status.textContent='正在批量处理，尚未实际写入；请等待结算。';return;}
      if (!e.saveGame()) {
        status.textContent = '写入失败，请导出当前进度。';
        return;
      }
      saves(body);
      body.querySelector('[role=status]').textContent = '已保存。';
    };
    body.querySelector('[data-copy]').onclick = async () => {
      if(!valid())return;
      if(e.fastForwarding||e.deferBatchSave){status.textContent='正在批量处理，请等待结算后创建恢复点。';return;}
      const ok = await M3Backups.checkpoint(e,'手动');
      if (!status.isConnected||!valid()) return;
      status.textContent = ok?'已创建恢复点。':'恢复点写入失败，请导出文件。';
      refresh();
    };
    refresh();
  }

  function graphics(body) {
    const {graphics:g,configure} = M3Tools;
    body.innerHTML = `<label>画质 <select aria-label="画质">
      <option value="high">高清 · 60 帧</option><option value="balanced">均衡 · 静止降帧</option>
      <option value="eco">省电 · 最高 30 帧</option></select></label>
      <p>弹窗背景最高 10 帧，切换到后台时暂停场景更新。</p>` +
      Object.entries({lighting:'时段光影',particles:'互动粒子',motion:'地图公交动画'}).map(([id,label])=>
        `<label><input type="checkbox" name="${id}" ${g[id]?'checked':''}> ${label}</label>`).join('')+'<p role="status"></p>';
    const select = body.querySelector('select');
    select.value = g.mode;
    body.onchange = ({target}) => {
      const ok = configure(target===select?{mode:select.value}:{[target.name]:target.checked});
      body.querySelector('[role=status]').textContent = ok?'偏好已保存在本机。':'设置仅在本页生效。';
    };
  }

  // A compact launchpad: stable quick routes, and named sections instead of
  // the horizontally clipped rail. No preferences or game data are written.
  // One definition feeds the workbench, feature finder and direct-route checks.
  // Resolve modules only when opened: several are loaded after this file.
  const person='个人',office='红娘',both='通用';
  const panel=module=>body=>window[module].render(body,ui);
  const pages=[
    ['daily','今日行动','常用',person,body=>window.R4DailyPanel.daily(body,ui),'日程 今日重点 奖励'],
    ['autoplay','全自动人生','常用',person,panel('A5AutoPlay'),'托管 挂机 策略 自由模式'],
    ['wallet','钱包流水','常用',person,body=>window.R4DailyPanel.wallet(body,ui),'收支 账户 余额'],
    ['legacy','传给下一代','成长与职业',person,panel('A5Legacy'),'传承 继承 子女 接班 退休'],
    ['growth','成长档案','成长与职业',person,panel('R4GrowthArchive'),'成就 履历 回顾'],
    ['career','职业生涯','成长与职业',person,panel('R4CareerPath'),'求职 面试 晋升 工作'],
    ['budget','生活预算','钱包与经营',person,panel('R4LivingBudget'),'生活费 开销'],
    ['enterprise','个人产业','钱包与经营',person,panel('R4Enterprise'),'开店 补货 员工'],
    ['housing','房产与生活','县城与生活',person,panel('R4Housing'),'买房 出租 家具 装修'],
    ['trip','出门旅行','县城与生活',person,panel('A5Trip'),'旅游 出游'],
    ['fish','江边垂钓','县城与生活',person,panel('A5Fish'),'钓鱼'],
    ['week','临江周记','县城与生活',person,panel('R4TownWeek'),'七日 挑战'],
    ['project','社区共建','县城与生活',person,panel('R4CommunityProject'),'工程 纪念章'],
    ['population','人口','经营',office,population,'居民 街坊'],
    ['people','人物','经营',office,directory,'分组 搜索 会员'],
    ['tasks','待办','经营',office,tasks,'任务 自主记录'],
    ['annual','经营报告','经营',office,showYears,'经营流水 年报 月报 收入 支出'],
    ['town','县城手账','县城与生活',both,body=>window.R4TownProgress.render(body),'街区 印章 探索'],
    ['fair','每月节会','县城与生活',both,panel('A5Fair'),'节日 集市'],
    ['teahouse','茶馆签谜','县城与生活',both,body=>window.A5TeaHouse.render(body),'猜谜'],
    ['trend','风向口碑','县城与生活',both,body=>window.M3TownEffects.render(body),'声望'],
    ['moments','夜话','感情与夜晚',both,body=>window.M3AdultMoments.render(body),'成人 邂逅 陌生人 小剧场 街头艳遇',c=>c.ageOK],
    ['gather','夜聚','感情与夜晚',person,panel('A5NightGather'),'成人 聚会',c=>c.adult],
    ['free','自由之夜','感情与夜晚',person,panel('A5Free'),'成人 自由模式',c=>c.adult],
    ['freeplay','自由场','感情与夜晚',person,panel('A5FreePlay'),'成人 匿名安全桌 写真 私房写真 相册',c=>c.adult&&window.A5FreePlay.available()],
    ['photo','私房写真','感情与夜晚',person,body=>{window.A5FreePlay.focus('photo');return window.A5FreePlay.render(body,ui);},'成人 写真 私房写真 事后 约拍 相册 拍照',c=>c.adult&&window.A5FreePlay.available()],
    ['club','午夜俱乐部','感情与夜晚',person,panel('A5NightClub'),'成人 俱乐部 经营 主题夜',c=>c.adult&&window.A5NightClub.available()],
    ['nightstreet','夜色一条街','感情与夜晚',person,panel('A5NightStreet'),'成人 商业街 酒窖 水疗 私宴 珠宝 内衣 拍卖',c=>c.adult&&window.A5NightStreet.available()],
    ['dateshow','心动信号','感情与夜晚',person,panel('A5DateShow'),'成人 恋爱节目 约会',c=>c.adult&&window.A5DateShow.available()],
    ['nightmail','深夜信箱','感情与夜晚',person,panel('A5NightMail'),'成人 聊天 配对 陌生人',c=>c.adult&&window.A5NightMail.available()],
    ['elope','五夜私奔','感情与夜晚',person,panel('A5Elope'),'成人 旅行 过夜',c=>c.adult&&window.A5Elope.available()],
    ['escape','密室同困','感情与夜晚',person,panel('A5Escape'),'成人 密室 解谜 密码 双人',c=>c.adult&&window.A5Escape.available()],
    ['villa','别墅周末','感情与夜晚',person,panel('A5Villa'),'成人 聚会 多人 派对',c=>c.adult&&window.A5Villa.available()],
    ['taxi','夜班车','感情与夜晚',person,panel('A5NightTaxi'),'成人 出租车 兼职 赚钱 乘客',c=>c.adult&&window.A5NightTaxi.available()],
    ['radio','午夜电台','感情与夜晚',person,panel('A5Radio'),'成人 电台 嘉宾 听众 话题',c=>c.adult&&window.A5Radio.available()],
    ['portrait','夜色写真','感情与夜晚',person,panel('A5PortraitNight'),'成人 写真 摄影 拍照 相册',c=>c.adult&&window.A5PortraitNight.available()],
    ['film','午夜放映室','感情与夜晚',person,panel('A5Film'),'成人 电影 放映室 朋友 聚会',c=>c.adult&&window.A5Film.available()],
    ['nightbook','夜色图鉴','感情与夜晚',person,panel('A5NightBook'),'成人 收集 图鉴 称号 奖金',c=>c.adult&&window.A5NightBook.available()],
    ['mood','今日心情','感情与夜晚',person,panel('A5Mood'),'伴侣 感情',c=>c.adult&&window.A5Mood.available()],
    ['adultdesk','成人安排台','感情与夜晚',person,body=>window.A5AdultDesk.render(body),'成人 安排台 意愿 收集 成就 约法 场所 事后',c=>c.adult&&window.A5AdultDesk.visible()],
    ['family','家庭协商台','感情与夜晚',office,body=>window.A5AdultDesk.renderOffice(body),'家庭 关系',()=>window.A5AdultDesk.officeVisible()],
    ['health','检查','系统工具',office,body=>window.R4Health.render(body),'诊断 数据'],
    ['graphics','画面','系统工具',both,graphics,'设置 画质 节能'],
    ['saves','存档','系统工具',both,saves,'保存 备份 恢复点 诊断']
  ].map(([id,label,group,role,render,keywords,allowed])=>({id,label,group,role,render,keywords,allowed}));

  function context(){
    const actorId=window.N2?.selectedId()||'',a=actorId&&window.N2.actor();
    const ageOK=!actorId||Boolean(a&&window.A5AdultDesk.ageOk(a));
    return {state:e.state,slot:e.saveSlot,actorId,role:actorId?person:office,
      ageOK,adult:ageOK&&Boolean(window.HouseholdRelations?.adults(e))};
  }
  const current=c=>e.state===c.state&&e.saveSlot===c.slot&&(window.N2?.selectedId()||'')===c.actorId;
  const available=c=>pages.filter(p=>(p.role===both||p.role===c.role)&&(!p.allowed||p.allowed(c)));
  const normalize=v=>v.normalize('NFKC').trim().toLowerCase();
  function matches(page,query){
    const text=normalize([page.label,page.group,page.keywords].join(' '));
    return normalize(query).split(/\s+/).every(word=>text.includes(word));
  }
  function catalog(){
    const c=context();
    return available(c).map(({id,label,group,keywords})=>({id,label,group,keywords}));
  }
  const navButton=(p,tab)=>button(p.label,`data-view-id="${p.id}" aria-pressed="${p===tab}"`);
  function personalNav(tab,tabs) {
    const groups=new Map();
    for(const p of tabs){
      if(p.id==='daily')continue;
      if(!groups.has(p.group))groups.set(p.group,[]);
      groups.get(p.group).push(p);
    }
    const autoOn=Boolean(window.A5AutoPlay?.config?.(e)?.enabled||window.A5AutoPlay?.isIdleRunning?.());
    const freeOn=Boolean(window.A5Free?.config?.(e)?.on);
    const pinIds=['daily','autoplay','wallet','housing','career','free','legacy'];
    const pins=pinIds.map(id=>tabs.find(p=>p.id===id)).filter(Boolean).slice(0,6);
    const pinBtn=p=>{
      const live=(p.id==='autoplay'&&autoOn)?' is-live':(p.id==='free'&&freeOn)?' is-live is-rose':'';
      return `<button type="button" class="r4101-pin${live}" data-r4101-pin="${p.id}" aria-pressed="${p===tab}">${esc(p.label)}</button>`;
    };
    return `<nav class="r4101-launchpad" aria-label="个人功能导航">
      <details class="r4101-catalog"><summary><span class="r4101-current"><small>当前功能</small><strong>${esc(tab.label)}</strong></span><em>换功能</em></summary>
        <label class="r4101-search">查找功能<input type="search" data-r4101-find placeholder="例如：职业、预算、存档"></label>
        ${[...groups].map(([label,items])=>`<section data-r4101-section><h4>${label}</h4><div class="r4101-nav-grid">${items.map(p=>navButton(p,tab)).join('')}</div></section>`).join('')}
        <p data-r4101-no-match role="status" hidden>没有匹配的功能，请换个关键词。</p>
      </details>${tab.id==='daily'?'':navButton(tabs[0],tab)}
      <div class="r4101-quick-pins" aria-label="高频直达">${pins.map(pinBtn).join('')}</div></nav>`;
  }
  function open(id='population') {
    window.A5View?.sync();
    ui.setUtilityMore(false);
    const c=context(),tabs=available(c),tab=tabs.find(p=>p.id===id)||tabs[0];
    ui.openStandardModal({title:c.actorId?'个人工作台':'县城总览',viewKey:'m3Board-'+tab.id,body:`<section id="m3Board" class="r4101-board">
      ${c.actorId?personalNav(tab,tabs):`<nav class="r4101-agency-nav" aria-label="县城功能导航"><div class="r4101-current"><span>当前功能</span><strong>${esc(tab.label)}</strong></div><div class="r4101-nav-grid">${tabs.map(p=>navButton(p,tab)).join('')}</div></nav>`}
      <section data-content></section></section>`});
    const board = document.getElementById('m3Board');
    board.querySelectorAll('[data-view-id],[data-r4101-pin]').forEach(btn=>btn.onclick=()=>{
      if(board.isConnected&&current(c))open(btn.dataset.viewId||btn.dataset.r4101Pin);
    });
    // 快捷钉只占一行，窄屏左右滑动；当前页的那一枚要露出来。
    const pinRow=board.querySelector('.r4101-quick-pins'),pinned=pinRow?.querySelector('[aria-pressed=true]');
    if(pinned)pinRow.scrollLeft+=pinned.getBoundingClientRect().right-pinRow.getBoundingClientRect().right;
    const search=board.querySelector('[data-r4101-find]');
    if(search)search.oninput=()=>{
      let total=0;
      for(const group of board.querySelectorAll('[data-r4101-section]')){
        let visible=0;
        for(const b of group.querySelectorAll('[data-view-id]')){
          const match=matches(tabs.find(p=>p.id===b.dataset.viewId),search.value);
          b.hidden=!match;if(match)visible++;
        }
        group.hidden=!visible;total+=visible;
      }
      board.querySelector('[data-r4101-no-match]').hidden=total>0;
    };
    tab.render(board.querySelector('[data-content]'));
  }
  document.getElementById('m3Desk').onclick = () => open();
  window.M3Desk = {open,recordYear,closeLedgerDay,ledgerMarkup,catalog,matches,context,current};
})();
