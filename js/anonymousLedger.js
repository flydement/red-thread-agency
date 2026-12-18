'use strict';

(function () {
  const minimum = 2, maximum = 5, fee = 300, chance = 0.25, duration = 270;
  const active = eng => window.HouseholdRelations.adults(eng);
  const pregnancies = eng => Array.isArray(eng.state.anonymousPregnancies) ? eng.state.anonymousPregnancies : [];
  const activeForMother = (eng, id) => pregnancies(eng).find(r => r?.motherId === id && Number.isSafeInteger(r.dueDay));
  const counts = eng => {
    const v = eng.state.anonymousCounts;
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  };
  const count = (eng, id) => {
    const n = Object.hasOwn(counts(eng), id) ? counts(eng)[id] : 0;
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  };

  function roster(eng) {
    return window.FamilyLife.roster(eng);
  }
  function candidates(eng) {
    const seen = [];
    if (!active(eng)) return seen;
    for (const copies of roster(eng).values()) {
      const person = copies[0];
      if (Number.isFinite(person.age) && person.age >= 18 &&
          copies.every(p => p.anonymousPreference !== false && !p.deceased && !p.dead)) seen.push(person);
    }
    return seen.sort((a,b) => String(a.name).localeCompare(String(b.name),'zh-Hans-CN'));
  }
  function home(eng, id) {
    return (eng.state.marriages || []).find(m => !eng.isMarriageArchived(m) &&
      (m.male?.id === id || m.female?.id === id));
  }
  function possibleMothers(eng, group) {
    if (!group.some(window.FamilyLife.canFatherBirth)) return [];
    return group.filter(p => window.FamilyLife.canStartPregnancy(p) &&
      !window.FamilyLife.pregnancyOccupied(eng,p.id,p));
  }
  function begin(eng, ids, mode, {confirmedWilling = false} = {}) {
    const fail = msg => ({ok:false,msg});
    if (!active(eng)) return fail('请先开启成人关系与家庭剧情。');
    if (mode !== 'safe' && mode !== 'risk') return fail('请选择有效的安排。');
    if (!Array.isArray(ids) || ids.length < minimum || ids.length > maximum || new Set(ids).size !== ids.length)
      return fail('请选择 2–5 位不同的成年角色。');
    const options = new Map(candidates(eng).map(p => [p.id,p]));
    const group = ids.map(id => options.get(id));
    if (group.some(p => !p)) return fail('有角色目前不适合参加或已拒绝，请重新选择。');
    for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++)
      if (window.FamilyLife.related(eng,group[i].id,group[j].id))
        return fail('有直系亲属或同父母的兄弟姐妹，无法登记。');
    if (confirmedWilling !== true) return fail('仅在每位成年人明确自愿后才能登记。');

    const risky = mode === 'risk';
    if (risky && (!Number.isFinite(eng.state.money) || eng.state.money < fee)) return fail('资金不足，没有扣款。');
    const mothers = risky ? possibleMothers(eng,group) : [];
    if (risky && !mothers.length) return fail('当前组合无符合年龄及孕期限制的角色，不收取费用。');

    const nextCounts = Object.create(null);
    Object.assign(nextCounts,counts(eng));
    for (const p of group) nextCounts[p.id] = Math.min(Number.MAX_SAFE_INTEGER,count(eng,p.id) + 1);
    eng.state.anonymousCounts = nextCounts;
    if (risky) {
      eng.state.money -= fee;
      const dueDay = eng.state.day + duration;
      const next = mothers.filter(() => Math.random() < chance).map(p => ({motherId:p.id,dueDay}));
      if (next.length) eng.state.anonymousPregnancies = [...pregnancies(eng),...next];
    }
    eng.saveGame();
    return {ok:true,msg:risky?'已登记 · 已支付 ¥300 游戏经费。若有后续，仅在当事人个人页显示。':'已安全登记，不会新增怀孕。'};
  }

  function settle(eng) {
    if (!pregnancies(eng).some(p => p?.dueDay <= eng.state.day)) return 0;
    const people = roster(eng), kept = [], completed = new Set();
    const s = eng.state;
    for (const pending of pregnancies(eng)) {
      if (!pending?.motherId || !Number.isSafeInteger(pending.dueDay) || completed.has(pending.motherId)) continue;
      const mother = people.get(pending.motherId)?.[0];
      if (pending.dueDay > s.day || !mother) {
        kept.push(pending);
        continue;
      }
      if (mother.deceased || mother.dead) continue;
      completed.add(mother.id);
      const id = 'kid_' + (eng.uid++);
      const dob = window.FamilyLife.calendarAt(eng,pending.dueDay);
      const names = ['小满','豆豆','小禾','安安','柚子','小雨','念念','星星'];
      const child = {id,nickname:names[eng.uid%names.length],gender:Math.random()<.5?'f':'m',
        birthYear:dob.year,birthMonth:dob.month,birthDay:dob.day,age:0,lastAgedYear:s.year,fatherUnknown:true,
        biologicalToHusband:false,householdParentIds:[mother.id],householdParentLabels:[mother.name],
        custodianId:mother.id,custodianName:mother.name,gifted:false};
      (s.childLifeArchive ||= []).push({key:id,child,parents:[{id:mother.id,name:mother.name}],careIds:[],familyId:''});
      const family = home(eng,mother.id);
      if (family) {
        const futureSlots = Math.max(0,window.FamilyLife.reservedChildren(eng,family) - (family.children || []).length - 1);
        window.ChildCustody.attach(eng,family,{limit:Math.max(0,4-futureSlots)});
      }
      s.stats.births = (s.stats.births || 0) + 1;
    }
    eng.state.anonymousPregnancies = kept.filter(p => !completed.has(p.motherId));
    return completed.size;
  }

  function render(ui,pane,tabs) {
    const eng = window.GameEngine, escape = s => ui.escapeAttr(String(s));
    const people = candidates(eng);
    const opts = people.map(p=>`<option value="${escape(p.id)}">${escape(p.name)}${p.gender==='M'?'（男）':p.gender==='F'?'（女）':''}</option>`).join('');
    const pick = i=>`<label style="display:flex;flex-wrap:wrap;min-width:0;align-items:center;gap:.3em">参与者 ${i+1}<select data-anonymous-person aria-label="参与者 ${i+1}" style="min-width:0;max-width:100%"><option value="">${i<minimum?'请选择':'可留空'}</option>${opts}</select></label>`;
    pane.innerHTML = `${tabs}<section class="county-card" aria-label="匿名者台账">
      <strong>匿名者 · 成人私密台账</strong>
      ${!active(eng)?'<p class="item-desc">请在县城来信开启成人关系与家庭剧情。</p>':!people.length?
      '<p class="item-desc">当前没有可选择的成年角色。</p>':`<p class="item-desc">选择 2–5 位成年人。只记录每个人独立的私密次数，不保存与谁一起；不会改变关系、好感或伴侣。</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(12rem,100%),1fr));gap:.55em">${Array.from({length:maximum},(_,i)=>pick(i)).join('')}</div>
      <label style="display:flex;align-items:flex-start;gap:.4em"><input type="checkbox" id="anonymousWilling">确认每位成年角色都明确自愿，没有任何人受到压力。</label>
      <div class="county-choices"><button type="button" class="btn-subtle" data-anonymous-mode="safe" disabled>安全交流 · 免费</button>
      <button type="button" class="btn-subtle" data-anonymous-mode="risk" disabled>付费冒险交流 · ¥${fee}</button></div>
      <p class="item-desc">安全交流不会怀孕。冒险交流中，符合条件的女性各有 ${Math.round(chance*100)}% 概率进入孕期；若有后续，父亲始终为未知。${window.FamilyLife.birthAgeLabel}。</p>`}
      <p class="item-desc" id="anonymousFeedback" role="status"></p></section>`;
    pane.querySelectorAll('[data-msub]').forEach(btn=>btn.addEventListener('click',()=>{ui.manageSubTab=btn.dataset.msub;ui.renderManage();}));
    const willing = pane.querySelector('#anonymousWilling');
    if (!willing) return;
    const picks = [...pane.querySelectorAll('[data-anonymous-person]')];
    const buttons = [...pane.querySelectorAll('[data-anonymous-mode]')];
    const selected = () => picks.map(p=>p.value).filter(Boolean);
    const sync = ()=>{
      const ids = selected();
      buttons.forEach(btn=>{btn.disabled=!willing.checked||ids.length<minimum||new Set(ids).size!==ids.length;});
      picks.forEach(p=>{for(const opt of p.options) opt.disabled=opt.value!==p.value&&ids.includes(opt.value);});
    };
    for (const el of [willing,...picks]) el.addEventListener('change',()=>{
      if(el!==willing) willing.checked=false;
      sync();
    });
    buttons.forEach(btn=>btn.addEventListener('click',()=>{
      const out = begin(eng,selected(),btn.dataset.anonymousMode,{confirmedWilling:willing.checked});
      if(out.ok){willing.checked=false;picks.forEach(el=>{el.value='';});ui.renderAll();}
      const status = document.querySelector('#anonymousFeedback');
      if(status) status.textContent=out.msg;
      if(!out.ok) sync();
    }));
  }

  window.AnonymousLedger = {activeForMother,begin,candidates,countForPerson:count,settle,render};
})();
