'use strict';
(() => {
  const e = window.GameEngine, ui = window.GameUI;
  const esc = value => ui.escapeAttr(value);
  const labels = {population:'人口', people:'人物', tasks:'待办', fortune:'锦囊', riddles:'灯谜', moments:'夜话', annual:'年报', health:'检查', town:'县城手账', saves:'存档', graphics:'画面'};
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
      const incTxt = (row.income > 0 ? '+¥' : '¥') + row.income.toLocaleString();
      const expTxt = (row.expense > 0 ? '−¥' : '¥') + row.expense.toLocaleString();
      month.items.push('<li>第 '+row.day+' 天'+(row.partial?'（部分）':'')+' · <span class="m3243-gain">收入 '+incTxt+'</span> · <span class="m3243-cost">支出 '+expTxt+'</span></li>');
    }
    return '<details id="r453Ledger"><summary>经营流水 · 最近 360 个结算日及今日</summary>'+
      '<p>按经营统计增量汇总，包含结算时发放的奖金。旧档从升级时开始，首尾月份可能不完整。</p>'+
      [...months].map(([key,m])=>{
        const net = m.income - m.expense;
        const netCls = net < 0 ? 'm3243-cost' : 'm3243-gain';
        const netTxt = (net > 0 ? '+¥' : net < 0 ? '−¥' : '¥') + Math.abs(net).toLocaleString();
        return '<details><summary>'+key+' · <span class="'+netCls+'">净额 '+netTxt+'</span></summary>'+
          '<p><span class="m3243-gain">收入 '+(m.income>0?'+¥':'¥')+m.income.toLocaleString()+'</span> · <span class="m3243-cost">支出 '+(m.expense>0?'−¥':'¥')+m.expense.toLocaleString()+'</span></p><ol>'+m.items.join('')+'</ol></details>';
      }).join('')+'</details>';
  }
  function showYears(body) {
    const reports = [annual(e.state), ...(Array.isArray(e.state.annualReports) ? e.state.annualReports.filter(Boolean) : [])];
    const extraMetrics = {...metrics, net:'净额', newAdults:'新增成年', newlyMatchable:'新可相亲'};
    const metricCls = (key, val) => {
      if (key === 'totalIncome') return 'm3-metric-card m3-metric--gain';
      if (key === 'totalExpense') return 'm3-metric-card m3-metric--cost';
      if (key === 'net') return 'm3-metric-card ' + (val < 0 ? 'm3-metric--cost' : 'm3-metric--gain');
      if (key === 'divorces' && val > 0) return 'm3-metric-card m3-metric--warn';
      return 'm3-metric-card';
    };
    const fmtMetric = (key, val) => {
      const n = Number(val || 0);
      if (key === 'totalIncome') return (n > 0 ? '+¥' : '¥') + n.toLocaleString();
      if (key === 'totalExpense') return (n > 0 ? '−¥' : '¥') + n.toLocaleString();
      if (key === 'net') return (n > 0 ? '+¥' : n < 0 ? '−¥' : '¥') + Math.abs(n).toLocaleString();
      return n.toLocaleString();
    };
    body.innerHTML = (window.M3MonthlyReport?.markup(e.state) || '') + ledgerMarkup(e.state) + '<p>按经营统计与在册人口的年度增量计算，收入含年终奖金。旧档从首次升级时开始统计。</p>' +
      reports.map((row,i) => {
        const net = Number(row.totalIncome || 0) - Number(row.totalExpense || 0);
        const enriched = {...row, net};
        return `<details ${i ? '' : 'open'}><summary>第 ${esc(row.year)} 年 · ${esc(row.rank || '本年迄今')}${row.partial ? '（部分）' : ''}</summary>
        <div class="m3-metrics">${Object.entries(extraMetrics).map(([key,label]) =>
          `<div class="${metricCls(key, enriched[key])}">${label}<strong>${fmtMetric(key, enriched[key])}</strong></div>`).join('')}</div></details>`;
      }).join('');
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
    const {people, links} = indexPeople();
    const all = [...people.values()];
    const count = group => {
      const map = new Map();
      for (const p of all) {
        const k = group(p) || '未登记';
        map.set(k,(map.get(k)||0)+1);
      }
      return [...map].sort((a,b) => b[1]-a[1]).map(([name,n]) =>
        `<div class="m3-bar"><span>${esc(name)}</span><meter max="${all.length}" value="${n}"></meter><b>${n}</b></div>`).join('');
    };
    const adultN = all.filter(p => Number.isFinite(p.age) && p.age >= 18).length;
    const singleN = all.filter(p => p.status === 'single' && !p.dead && !p.deceased).length;
    const marriedN = all.filter(p => (links.get(p.id) || []).some(x => x.kind === '配偶')).length;
    const groups = {
      性别:p=>({M:'男',F:'女'})[p.gender],
      年龄:p=>p.age<18?'未满 18 岁':p.age<30?'18–29 岁':p.age<45?'30–44 岁':p.age<60?'45–59 岁':'60 岁以上',
      职业:p=>p.job
    };
    body.innerHTML = `<div class="m3-metrics m3-pop-kpi">
        <div class="m3-metric-card">已登记<strong>${all.length}</strong></div>
        <div class="m3-metric-card">成年<strong>${adultN}</strong></div>
        <div class="m3-metric-card m3-metric--gain">单身<strong>${singleN}</strong></div>
        <div class="m3-metric-card">已婚<strong>${marriedN}</strong></div>
      </div>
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
    body.innerHTML = '<input type="search" placeholder="姓名、职业、地区、分组" aria-label="查找人物"><label><input type="checkbox"> 仅星标</label><div data-r4-directory-filters></div><div data-list></div><section data-person></section>';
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
      const hasQuery = Boolean(search.value.trim() || star.checked);
      const clearBtn = hasQuery ? button('清空关键词/星标','data-dir-clear') : '';
      if (!matches.length) {
        list.innerHTML = `<p role="status">0 人</p><div class="m3-empty"><p class="item-desc">未找到匹配人物，可调整筛选条件或清空关键词重试。</p>${clearBtn}</div>`;
        list.querySelector('[data-dir-clear]')?.addEventListener('click',()=>{search.value='';star.checked=false;page=0;clearDetails();render();search.focus();});
        return;
      }
      list.innerHTML = `<div class="m3-chips"><p role="status" style="margin:0">${matches.length} 人 · 第 ${page+1} / ${Math.max(1,Math.ceil(matches.length/10))} 页</p>${clearBtn}</div><div class="m3-chips">` +
        matches.slice(page*10,page*10+10).map(p=>button((p.starred?'★ ':'')+p.name+' · '+p.age+'岁', `data-person-id="${esc(p.id)}"`)).join('')+
        '</div><div class="m3-pager">'+(page?button('上一页','data-step="-1"'):'')+
        (matches.length>(page+1)*10?button('下一页','data-step="1"'):'')+'</div>';
      list.querySelector('[data-dir-clear]')?.addEventListener('click',()=>{search.value='';star.checked=false;page=0;clearDetails();render();search.focus();});
    }
    function syncMatches() {
      const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
      return allPeople.filter(p=>{
        if (star.checked && !p.starred) return false;
        if (!terms.length) return true;
        const text = normalize([p.name,p.job,p.district,p.dossierGroup].join(' '));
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
    const savedOpen = (() => { try { return JSON.parse(localStorage.getItem('rta_m3_desk_todo_open') || 'null'); } catch { return null; } })();
    const firstNonEmpty = buckets.findIndex(b=>b.length);
    const summaryStrip = `<div class="m3-metrics m3-pop-kpi">
      <div class="m3-metric-card ${buckets[0].length?'m3-metric--cost':''}">紧急<strong>${buckets[0].length}</strong></div>
      <div class="m3-metric-card ${buckets[1].length?'m3-metric--warn':''}">优先<strong>${buckets[1].length}</strong></div>
      <div class="m3-metric-card ${buckets[2].length?'m3-metric--gain':''}">日常<strong>${buckets[2].length}</strong></div>
    </div>`;
    body.innerHTML = summaryStrip + ['紧急','优先','日常'].map((title,i)=>{
      const isOpen = Array.isArray(savedOpen) ? Boolean(savedOpen[i]) : (i===firstNonEmpty);
      return `<details data-todo-bucket="${i}" ${isOpen?'open':''}><summary>${title} · ${buckets[i].length}</summary><div></div></details>`;
    }).join('');
    body.querySelectorAll('details[data-todo-bucket]').forEach(el=>{
      el.addEventListener('toggle',()=>{
        try {
          const states = [...body.querySelectorAll('details[data-todo-bucket]')].map(d=>d.open);
          localStorage.setItem('rta_m3_desk_todo_open', JSON.stringify(states));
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
          ? `<ul>${logs.map(row=>`<li>第 ${esc(row.day ?? '?')} 天 · ${esc(row.category)} · ${esc(row.summary)}</li>`).join('')}</ul>`
          : '<p class="item-desc">暂无自主动态记录。</p>');
      body.append(fold);
    }
  }

  function saves(body) {
    const size = new Blob([JSON.stringify(e.savePayload())]).size;
    const committed = e.saveBaseline.get(e.currentSaveKey());
    const packed = M3Storage.packedSize(e.currentSaveKey());
    const storage = committed ? (new Blob([committed]).size/1048576).toFixed(2)+' MB' : '尚未写入';
    const sizeMb = (size / 1048576).toFixed(2);
    const largeWarn = size > 3500000;
    const packedCard = packed ? `<div class="m3-metric-card m3-metric--gain">本机压缩<strong>${(packed/1048576).toFixed(2)} MB</strong></div>` : '';
    body.innerHTML = `<h3>${e.isSandbox()?'测试档':'正式档'} · 第 ${e.state.day} 天</h3>
      <div class="m3-metrics m3-pop-kpi">
        <div class="m3-metric-card ${largeWarn?'m3-metric--warn':''}">JSON 大小<strong>${sizeMb} MB</strong></div>
        <div class="m3-metric-card">最近写入<strong>${storage}</strong></div>
        ${packedCard}
        <div class="m3-metric-card">游戏天数<strong>第 ${e.state.day} 天</strong></div>
      </div>
      ${packed?`<p class="item-desc">本机已压缩至 ${(packed/1048576).toFixed(2)} MB。旧版本无法直接读取，请先导出 JSON。</p>`:''}
      ${largeWarn?'<p class="item-desc m3243-cost">存档较大，建议立即导出 JSON 文件备份。</p>':''}
      <div class="m3-chips">${button('保存当前进度','data-save')}${button('创建恢复点','data-copy')}${button('复制脱敏诊断信息','data-diag')}</div>
      <p role="status"></p><textarea data-diag-text readonly rows="6" aria-label="脱敏诊断信息" style="display:none;width:100%;box-sizing:border-box"></textarea><div data-export></div><h3>本机恢复点</h3>
      <p>每档各保留最近 3 份手动和 3 份自动备份。自动备份在写入时触发，间隔 10 分钟，另在快进、导入、重开和恢复前备份。清除浏览器数据也会删除这些副本。</p>
      <div data-points></div>`;
    body.querySelector('[data-export]').append(M3SaveRecovery.backupTools(()=>e.exportSaveJSON(),'M3').box);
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
      if (!e.saveGame()) {
        status.textContent = '写入失败，请导出当前进度。';
        return;
      }
      saves(body);
      body.querySelector('[role=status]').textContent = '已保存。';
    };
    body.querySelector('[data-copy]').onclick = async () => {
      const ok = await M3Backups.checkpoint(e,'手动');
      if (!status.isConnected) return;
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

  function open(tab='population') {
    ui.setUtilityMore(false);
    const personal = window.N2?.selectedId();
    const tabs = Object.keys(labels).filter(id=>!personal || ['fortune','riddles','moments','town','graphics','saves'].includes(id));
    if (!tabs.includes(tab)) tab=tabs[0];
    const tabBadge = id => {
      if (id === 'fortune' && window.M3DailyFortune?.getToday) {
        const ft = window.M3DailyFortune.getToday(e);
        const ready = (window.M3DailyFortune.evaluateGoals?.(e) || []).filter(g => g.done && !g.claimed).length;
        const count = (ft && !ft.drawn ? 1 : 0) + ready;
        return count > 0 ? `<span class="m3236-tab-badge" aria-label="待办 ${count}">${count}</span>` : '';
      }
      if (id === 'riddles' && window.M3TeaRiddles?.getToday) {
        const rt = window.M3TeaRiddles.getToday(e);
        const left = rt ? Math.max(0, 3 - rt.answeredCount) : 0;
        return left > 0 ? `<span class="m3236-tab-badge" aria-label="待猜 ${left}">${left}</span>` : '';
      }
      return '';
    };
    const tabBtn = id => `<button type="button" class="btn-subtle" data-view-id="${id}" aria-pressed="${id===tab}">${esc(labels[id])}${tabBadge(id)}</button>`;
    ui.openStandardModal({title:'县城总览',viewKey:'m3Board-'+tab,body:`<section id="m3Board">
      <div class="m3-chips m3236-desk-tabs" tabindex="-1">${tabs.map(tabBtn).join('')}</div>
      <section data-content></section></section>`});
    const board = document.getElementById('m3Board');
    // 窄屏标签横向滑动，打开时把当前标签带进视野。
    const strip = board.querySelector('.m3236-desk-tabs'), active = strip.querySelector('[aria-pressed=true]');
    if (active) strip.scrollLeft = active.offsetLeft - strip.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
    board.querySelectorAll('[data-view-id]').forEach(btn=>btn.onclick=()=>open(btn.dataset.viewId));
    ({population,people:directory,tasks,fortune:window.M3DailyFortune.render,riddles:window.M3TeaRiddles.render,moments:window.M3AdultMoments.render,annual:showYears,health:window.R4Health.render,town:window.R4TownProgress.render,saves,graphics})[tab](board.querySelector('[data-content]'));
  }
  document.getElementById('m3Desk').onclick = () => open();
  window.M3Desk = {open,recordYear,closeLedgerDay,ledgerMarkup};
})();
