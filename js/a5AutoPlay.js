'use strict';
// A5.108 全自动人生托管：自动工作与晋升、自动学习与结业、自动恋爱、自动结婚、自动生子、自动离婚、自动状态兜底与挂机推进。
// 默认关闭，玩家开启后才生效；所有动作均调用原有正式引擎接口，严格遵守成年/亲缘/取向/存档回滚规则。
(() => {
  const E = () => window.GameEngine;
  const N = () => window.N2;
  const LOG_MAX = 40;
  const DEFAULT = Object.freeze({
    enabled: false,
    work: true,
    study: true,
    romance: true,
    marry: true,
    children: true,
    divorce: true,
    care: true,
    housing: true,
    social: true,
    tasks: true,
    free: false,
    reserveCash: 500,
    maxChildren: 2,
    divorceThreshold: 25
  });

  const num = (v, min, max, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : fb;
  };

  const presets={
    保守:{reserveCash:3000,study:false,housing:false,romance:false,marry:false,children:false,divorce:false},
    均衡:{reserveCash:1000,study:true,housing:true,romance:true,marry:false,children:false,divorce:false},
    积极:{reserveCash:500,study:true,housing:true,romance:true,marry:true,children:true,divorce:true}
  };
  const planKey=e=>'p:'+e.state.n2?.actorId;
  function storePlan(e,next){
    const s=e.state;
    s.autoPlans??={};
    s.autoPlans[planKey(e)]=next;
    delete s.a5AutoPlay;
  }
  function config(e = E()) {
    const raw=e?.state?.autoPlans?.[planKey(e)]||e?.state?.a5AutoPlay||{};
    return {
      strategy:Object.hasOwn(presets,raw.strategy)?raw.strategy:'自定义',
      pauseMajor:raw.pauseMajor===true,
      net:Number.isSafeInteger(raw.net)?raw.net:0,
      reports:Array.isArray(raw.reports)?raw.reports.filter(r=>r&&Array.isArray(r.lines)).slice(0,30):[],
      enabled: raw.enabled === true,
      work: raw.work !== false,
      study: raw.study !== false,
      romance: raw.romance !== false,
      marry: raw.marry !== false,
      children: raw.children !== false,
      divorce: raw.divorce !== false,
      care: raw.care !== false,
      housing: raw.housing !== false,
      social: raw.social !== false,
      tasks: raw.tasks !== false,
      free: raw.free === true,
      reserveCash: num(raw.reserveCash, 0, 1000000, DEFAULT.reserveCash),
      maxChildren: num(raw.maxChildren, 1, 4, DEFAULT.maxChildren),
      divorceThreshold: num(raw.divorceThreshold, 0, 60, DEFAULT.divorceThreshold),
      lastDay: Number.isSafeInteger(raw.lastDay) ? raw.lastDay : 0,
      log: (Array.isArray(raw.log) ? raw.log : []).filter(x => x && typeof x.text === 'string').slice(0, LOG_MAX)
    };
  }

  function setup(patch = {}, e = E()) {
    if (!e?.state) return { ok: false, msg: '存档尚未就绪。' };
    const cur = config(e);
    const next = {
      ...cur,
      ...patch,
      reserveCash: num(patch.reserveCash ?? cur.reserveCash, 0, 1000000, DEFAULT.reserveCash),
      maxChildren: num(patch.maxChildren ?? cur.maxChildren, 1, 4, DEFAULT.maxChildren),
      divorceThreshold: num(patch.divorceThreshold ?? cur.divorceThreshold, 0, 60, DEFAULT.divorceThreshold)
    };
    const link = Object.hasOwn(patch,'free') ? next.free :
      Object.hasOwn(patch,'enabled') && next.free ? next.enabled : null;
    if (link!==null && e.isSandbox?.() && link!==freeActive(e)) {
      const result=window.A5Free.setup({on:link},()=>storePlan(e,next));
      if(!result.ok)return result;
    } else {
      const saved=window.M3VenueInvites.saveAction(e,()=>{
        storePlan(e,next);
        return {ok:true};
      },'保存失败，托管设置未写入。');
      if(!saved.ok)return saved;
    }
    return { ok: true, config: next, msg: next.enabled ? '全自动托管设置已保存并开启。' : '全自动托管设置已保存。' };
  }

  function enableAll(on = true, e = E()) {
    const cur = config(e);
    return setup({
      enabled: on,
      work: true,
      study: true,
      romance: true,
      marry: true,
      children: true,
      divorce: true,
      care: true,
      housing: true,
      social: true,
      tasks: true,
      free: on && cur.free
    }, e);
  }

  function currentMarriage(e, id) {
    return (e.state.marriages || []).find(m => m && !e.isMarriageArchived(m) && [m.male?.id, m.female?.id].includes(id)) || null;
  }

  function currentDating(e, id) {
    return (e.state.dating || []).find(d => d && [d.male?.id, d.female?.id].includes(id)) || null;
  }

  function findRomanticTarget(e, a) {
    const s = e.state;
    const eligible = p => {
      if (!p || !p.id || p.id === a.id || p.status !== 'single') return false;
      if (!(Number.isFinite(p.age) && p.age >= 18)) return false;
      if (window.PrivateHistory?.grown && !window.PrivateHistory.grown(p)) return false;
      if (!N()?.playable?.(p)) return false;
      if (p.dead || p.deceased || p.arrested || p.needsParentConfirm || p.n2RelationshipPreference === false) return false;
      if (window.FamilyLife?.related?.(e, a.id, p.id)) return false;
      if (e.romanticPreferenceReason?.(a, p)) return false;
      if (e.isWeddingConflict?.(a, p)) return false;
      if (window.A5Trip?.away?.(p.id)) return false;
      return true;
    };
    // Stable single pass: acquaintances first, then highest rapport, then
    // original roster order. Do not hold the index while changing relations.
    return N().withDirectory(()=>{
      let best=null,bestRank=-1;
      for(const p of s.members||[]){
        if(!eligible(p))continue;
        const rank=(N().known(p.id)?101:0)+N().rapport(p.id);
        if(rank>bestRank){best=p;bestRank=rank;}
      }
      return best;
    });
  }

  function runToday(e = E(), { force = false } = {}) {
    if (!e?.state) return { ok: false, actions: [], msg: '存档未就绪。' };
    const cfg = config(e);
    if (!force && !cfg.enabled) return { ok: false, actions: [], msg: '全自动托管未开启。' };
    const a = N()?.actor?.();
    if (!a || a.id !== N().selectedId() || !N().playable(a)) {
      return { ok: false, actions: [], msg: '请先选择一位可用的个人主角。' };
    }
    if (window.A5Trip?.away?.(a.id)) {
      return { ok: true, actions: [], msg: '主角正在外地旅行，返程后继续自动托管。' };
    }
    const s = e.state, day = s.day;
    if (cfg.lastDay === day) return { ok: true, actions: [], msg: '今日已执行过自动托管。' };

    const p = N().profile(a.id);
    const initialCash=p.personalBalance;
    const actions = [];
    const note = (kind, text) => actions.push({ day, kind, text });

    // 1. 状态与精力兜底（避免过劳或健康偏低卡死后续流程）
    if (cfg.care) {
      const curE = N().getEnergy(a.id);
      if (curE >= 0 && curE <= 25) {
        const nextE = Math.min(100, curE + 40);
        N().setEnergy(a.id, nextE);
        note('care', `精力偏低，自动回家休整（精力 ${curE}→${nextE}）。`);
      }
      const health = window.M3174ProfileHealth, hs = health.read(e,a.id);
      if (!N().isNearDeath(a.id) && (hs.overallCleanliness < 40 || hs.overall < 50)) {
        const length=actions.length;
        const care=window.M3VenueInvites.saveProfile(e,p,()=>{
        if (hs.overallCleanliness < 40 && !health.freeBathUsed(e,a.id)) {
          health.cleanUp(p,{freeDay:day});
          note('care','自动使用今日免费冲洗。');
        }
        if (hs.overall > 0 && hs.overall < 50 && p.personalBalance >= cfg.reserveCash + 100 &&
            N().pay(100,a.id,{source:'personal',ledger:'wellness'})) {
          p.health174={...p.health174,overall:hs.overall+20};
          note('care','全身调理，个人健康度 +20，支出 ¥100。');
        }
          return {ok:true};
        },'护理未保存。');
        if(!care.ok) actions.length=length;
      }
    }

    // 2. 自动工作、职业晋升与出租房打理
    if (cfg.work && a.age >= 18) {
      // 空置出租房自动挂牌
      if (window.A5Rental?.trade && Array.isArray(p.rental75) && p.rental75.some(h => h && !h.start)) {
        const rm = window.A5Rental.trade(p, day, 'listAll', '');
        if (rm) note('work', rm);
      }
      const cp = window.R4CareerPath;
      if (cp) {
        let cr = cp.read(p);
        // 若尚未加入职业生涯，自动通过「其他职业」保留当前职业加入并面试录用
        if (!cr.active && a.job && a.job !== '无业游民') {
          if (!cr.pending) cp.apply('other_career');
          cr = cp.read(p);
          if (cr.pending && !cr.pending.passed && cr.lastInterview !== day) {
            const ans = cp.paths[cr.pending.path]?.interview?.[2] ?? 0;
            cp.interview(ans);
          }
          cr = cp.read(p);
          if (cr.pending?.passed) {
            const acc = cp.accept();
            if (acc.ok) note('work', acc.msg);
          }
        }
        cr = cp.read(p);
        if (cr.active) {
          const snap = window.N2Work?.snapshot?.();
          if (!snap?.done) {
            const tasks = cp.paths[cr.active.path]?.tasks || [];
            const task = tasks[(day - 1) % Math.max(1, tasks.length)];
            const ans = task ? task[2] : 0;
            const sh = cp.shift(ans);
            if (sh.ok) note('work', `自动完成岗位执勤（${cr.active.job || a.job}），已领今日工资。`);
          }
          const prm = cp.promote();
          if (prm.ok) note('work', `自动申请晋升：${prm.msg}`);
        }
      }
      // 若尚未领当日工资（如未在职业生涯中），走常规 N2Work.work()
      if (window.N2Work?.snapshot && !window.N2Work.snapshot()?.done) {
        const wr = window.N2Work.work();
        if (wr?.ok) note('work', `自动上班（${a.job || '自由职业'}），已领取当日工钱。`);
      }
    }

    // 3. 自动学习（到期结业 + 预算充足自动续报下一档学历）
    if (cfg.study && window.N2Growth) {
      const g = window.N2Growth;
      if (p.educationProgram && day >= p.educationProgram.due) {
        const fin = g.finish();
        if (fin?.ok) note('study', `自动学习结业：${fin.msg}`);
      }
      if (!p.educationProgram) {
        const subj = p.studySubject || a.studySubject || g.defaultSubject || '社会学';
        const opts = g.options('education', subj);
        if (opts.length) {
          const next = opts[0];
          const avail = (p.personalBalance || 0) - cfg.reserveCash;
          if (avail >= next.price) {
            const en = g.apply('education', next.id, { source: 'personal', subject: subj });
            if (en?.ok) note('study', `自动报名进修「${subj} · ${next.label}」（¥${next.price}）。`);
          }
        }
      }
    }

    // 4. 自动离婚（已婚且满意度过低或强扭婚姻）
    let marriage = currentMarriage(e, a.id);
    if (cfg.divorce && marriage && a.age >= 18) {
      const sat = Number.isFinite(marriage.satisfaction) ? marriage.satisfaction : 60;
      if (marriage.forced || sat <= cfg.divorceThreshold) {
        const spouse = marriage.male.id === a.id ? marriage.female : marriage.male;
        const div = e.adviseDivorce?.(marriage.id);
        if (div?.ok) {
          note('divorce', `因婚姻满意度过低（${sat}），已自动办理与${spouse.name}的离婚手续。`);
          marriage = null;
        }
      }
    }

    // 5. 自动生子（已婚且满足生育条件、未达目标子女数）
    if (cfg.children && marriage && !marriage.forced && !marriage.pendingConfirmation && a.age >= 18) {
      const wife = [marriage.male, marriage.female].find(x => x?.gender === 'F');
      const husband = wife === marriage.male ? marriage.female : marriage.male;
      const reserved = window.FamilyLife?.reservedChildren?.(e, marriage) ?? (marriage.children?.length || 0);
      if (wife && husband && wife.age >= 18 && husband.age >= 18 && reserved < cfg.maxChildren) {
        const st = window.SpousePregnancy?.status?.(e, marriage, wife.id);
        if (st && !st.reason && !st.active) {
          const birth = window.SpousePregnancy.start(e, marriage.id, wife.id, {});
          if (birth?.ok) note('children', `与${husband.id === a.id ? wife.name : husband.name}自动备孕成功，预计 270 天后迎来新生命。`);
        }
      }
    }

    // 6. 自动恋爱 & 自动结婚（未婚状态下，走主角真实交友→交往→领证流程）
    if (!marriage && a.age >= 18 && (!window.PrivateHistory?.grown || window.PrivateHistory.grown(a))) {
      let dating = currentDating(e, a.id);
      if (!dating && cfg.romance) {
        let friend = (e.state.friends || []).find(f => {
          const other = f?.male?.id === a.id ? f.female : f?.female?.id === a.id ? f.male : null;
          return other && !other.dead && !other.deceased && other.age >= 18 &&
            !e.romanticPreferenceReason?.(a, other) &&
            !window.FamilyLife?.related?.(e, a.id, other.id);
        });
        if (!friend) {
          const target = findRomanticTarget(e, a);
          if (target) {
            N().gainRapport(target.id, 15, { affection: false });
            const added = e.addPersonalFriend?.(target.id);
            if (added?.ok) {
              friend = (e.state.friends || []).find(f =>
                (f?.male?.id === a.id && f?.female?.id === target.id) ||
                (f?.female?.id === a.id && f?.male?.id === target.id)
              );
              note('romance', `自动认识${target.name}并互加好友，开始增进了解。`);
            } else {
              note('romance', `自动与${target.name}聊天增进了解。`);
            }
          }
        }
        if (friend) {
          const other = friend.male.id === a.id ? friend.female : friend.male;
          const fam = Number(friend.familiarity) || 0;
          if (fam < 50) {
            N().gainRapport(other.id, 18, { affection: false });
            friend.familiarity = Math.min(100, fam + 18);
            friend.lastChatDay = day;
            note('romance', `自动与好友${other.name}深入聊天（熟悉度 ${fam}→${friend.familiarity}）。`);
          } else {
            const pro = e.promoteFriendToDating?.(friend.id, { personalActorId: a.id });
            if (pro?.ok) {
              dating = currentDating(e, a.id);
              note('romance', `与${other.name}感情升温，自动确立正式恋爱关系！`);
            }
          }
        }
      } else if (dating) {
        const partner = dating.male.id === a.id ? dating.female : dating.male;
        const risk = e.getDatingBreakupRisk?.(dating);
        if (cfg.marry && risk?.canMarry && !e.isWeddingConflict?.(dating.male, dating.female) &&
            !e.romanticPreferenceReason?.(dating.male, dating.female) &&
            !window.FamilyLife?.related?.(e, dating.male.id, dating.female.id)) {
          const mar = e.promoteDatingToMarriage?.(dating.id, { personalActorId: a.id });
          if (mar?.ok) {
            note('marry', `与${partner.name}感情成熟，自动登记结婚！`);
          }
        } else if (cfg.romance && (Number(dating.affection) || 0) < 100) {
          const before = Number(dating.affection) || 50;
          dating.affection = Math.min(100, before + 10);
          dating.dates = (Number(dating.dates) || 0) + 1;
          dating.lastDateDay = day;
          note('romance', `自动与恋人${partner.name}约会（感情度 ${before}→${dating.affection}）。`);
        }
      }
    }

    // 7. 自动置业与家具添置（钱包高于保底留存 + 价格时自动添置一件未满级家具）
    const home=window.R4Housing;
    if (cfg.housing && home.active(p)) {
      const levels=home.read(p).upgrades;
      const item=Object.entries(home.furniture).filter(([id])=>levels[id]<3)
        .map(([id,f])=>({id,cost:f.price*(levels[id]+1),name:f.name||f.label}))
        .sort((a,b)=>a.cost-b.cost)[0];
      if(item && p.personalBalance>=cfg.reserveCash+item.cost && home.action(a.id,'upgrade',item.id).ok)
        note('housing','添置家具「'+item.name+'」支出 ¥'+item.cost+'。');
    }

    // 8. 自动社交与维系好友（每天随机挑一位已认识熟人寒暄升温）
    if (cfg.social) {
      const peers=N().withDirectory(()=>N().people().filter(p=>
        p.id!==a.id&&N().known(p.id)&&N().rapport(p.id)<100));
      if (peers.length) {
        const pick = peers[day % peers.length];
        N().gainRapport(pick.id, 8, { affection: false });
        note('social', `自动与熟人${pick.name}寒暄叙旧（熟悉度 +8）。`);
      }
    }

    // 9. 自动日常任务补贴领取
    if (cfg.tasks && p.personalTodo?.day===day && !p.personalTodo.claimed) {
      const claim=N().claimPersonalTodo();
      if(claim.ok)note('tasks',claim.msg);
    }

    const updatedLog = [...actions.slice().reverse(), ...cfg.log].slice(0, LOG_MAX);
    const reasons={work:'已上班或没有可执行岗位',study:'正在进修、条件或余额不足',care:'无需普通护理或需专项治疗',housing:'无有效住所、已满级或余额不足',tasks:'待办未完成或已领取',social:'没有可提升的熟人',romance:'没有合适对象或关系未达标',marry:'尚未满足登记条件',divorce:'没有符合条件的婚姻',children:'尚未满足备孕条件'};
    const lines=actions.map(x=>x.text);
    for(const [k,why] of Object.entries(reasons))if(cfg[k]&&!actions.some(x=>x.kind===k))lines.push('跳过 · '+why);
    const delta=p.personalBalance-initialCash;
    const major=cfg.pauseMajor&&actions.some(x=>['marry','divorce','children'].includes(x.kind));
    storePlan(e,{...cfg,lastDay:day,log:updatedLog,net:cfg.net+delta,reports:[{day,delta,lines},...cfg.reports].slice(0,30)});
    if(major){e._autoPauseDay=day;stopIdle();}
    e._a5AutoPlayDayActions = { day, actions };
    if (!e.fastForwarding && !e.deferBatchSave && e.saveGame()===false)
      return {ok:false,actions,msg:'本页托管进度保存失败，请先导出存档。'};
    return { ok: true, actions, msg: actions.length ? `今日托管完成 ${actions.length} 项：${actions[0].text}` : '今日暂无可执行的托管事项。' };
  }

  function autoPlayDays(days=7,e=E()){
    const batch=advanceDays(days,e);
    let next=batch.next();
    while(!next.done)next=batch.next();
    return next.value;
  }
  async function playWithProgress(days,e){
    const dialog=document.createElement('dialog'),status=document.createElement('p'),stop=document.createElement('button');
    stop.type='button';stop.className='btn-subtle';stop.textContent='本日结束后停止';
    status.setAttribute('role','status');status.textContent='准备推进…';
    dialog.append(status,stop);document.body.append(dialog);
    let cancelled=false;
    stop.onclick=()=>{cancelled=true;stop.disabled=true;};
    dialog.oncancel=event=>{event.preventDefault();stop.click();};
    const batch=advanceDays(days,e);
    try{
      dialog.showModal();
      let next=batch.next();
      while(!next.done){
        status.textContent='已推进 '+next.value+' / '+days+' 天';
        await new Promise(resolve=>setTimeout(resolve,16));
        next=batch.next(cancelled);
      }
      return next.value;
    }catch(error){
      console.error(error);
      return {ok:false,msg:'推进异常中止，请检查本页存档。'};
    }finally{batch.return();dialog.remove();}
  }
  function* advanceDays(days,e) {
    if (!e?.state) return { ok: false, msg: '存档未就绪。' };
    const n = Math.max(1, Math.min(365, Math.floor(Number(days) || 7)));
    if(e.fastForwarding||!N().actor())return {ok:false,msg:'请先选定主角并等待本次推进结束。'};
    const current=e.state;let id=N().selectedId();const lead=id;
    const was = config(e);
    if (!was.enabled) {
      const saved=setup({enabled:true},e);
      if(!saved.ok)return saved;
    }
    const begun=performance.now();
    const prevFast = e.fastForwarding;
    e.fastForwarding = true;
    let doneDays = 0, totalActions = 0, handoff = false;
    const counts = { work: 0, study: 0, romance: 0, marry: 0, children: 0, divorce: 0, care: 0, housing:0, tasks:0, social:0 };
    const tally = list => {
      for (const act of list || []) {
        totalActions++;
        if (counts[act.kind] !== undefined) counts[act.kind]++;
      }
    };
    const startDay = e.state.day;
    e._autoPauseDay=null;
    try {
      // 先跑今天还没执行的托管
      const todayRes = runToday(e, { force: true });
      tally(todayRes.actions);
      const targetDay = startDay + n;
      let guard = n * 4 + 10;
      while (!e._autoPauseDay && e.state.day < targetDay && guard-- > 0) {
        const prevDay = e.state.day;
        e._a5AutoPlayDayActions = null;
        const step = e.advancePeriod('全自动托管');
        if (step?.handoff) { handoff = true; break; }
        if(window.A5Legacy?.follows(e,id))id=N().selectedId();
        if (e.state.day > prevDay) {
          doneDays++;
          if (e._a5AutoPlayDayActions && e._a5AutoPlayDayActions.day === e.state.day) {
            tally(e._a5AutoPlayDayActions.actions);
          } else {
            const r = runToday(e);
            tally(r.actions);
          }
          if(e.state.day<targetDay&&!e._autoPauseDay){
            const cancelled=yield doneDays;
            if(e.state!==current||N().selectedId()!==id)return {ok:false,msg:'存档或角色已切换，已停止。'};
            if(cancelled)break;
          }
        }
      }
    } finally {
      e.fastForwarding = prevFast;
    }
    const saved=e.saveGame()!==false;
    measure(e,performance.now()-begun,doneDays+' 天');
    if(!saved)return {ok:false,days:doneDays,totalActions,counts,msg:'本页推进 '+doneDays+' 天，保存失败。请先导出进度，不要刷新。'};
    const parts = [
      counts.work ? `工作/晋升 ${counts.work}` : '',
      counts.study ? `学习/结业 ${counts.study}` : '',
      counts.romance ? `恋爱 ${counts.romance}` : '',
      counts.marry ? `结婚 ${counts.marry}` : '',
      counts.children ? `备孕 ${counts.children}` : '',
      counts.divorce ? `离婚 ${counts.divorce}` : ''
    ].filter(Boolean);
    const msg = `全自动推进 ${doneDays} 天（共执行 ${totalActions} 项${parts.length ? '：' + parts.join(' · ') : ''}）` + (handoff ? ' · 主角已到龄结束扮演，已自动暂停。' : '。') + (N().selectedId()!==lead&&N().actor()?'家业已传给'+N().actor().name+'，由 TA 接着玩。':'');
    return { ok: true, days: doneDays, totalActions, counts, handoff, msg:msg+(e._autoPauseDay?'婚育或离婚事件，已暂停。':'') };
  }

  const timings=new WeakMap();
  function measure(e,ms,unit){
    const t=timings.get(e.state)||{runs:0,peak:0};
    t.runs++;t.peak=Math.max(t.peak,ms);
    t.text='最近 '+unit+' 用时 '+Math.round(ms)+' ms · 本页 '+t.runs+' 次 · 最慢 '+Math.round(t.peak)+' ms';
    timings.set(e.state,t);
  }
  const SPEEDS = [
    { label: '1x', ms: 1200 },
    { label: '2x', ms: 600 },
    { label: '4x', ms: 300 }
  ];
  let idleTimer = null, speedIdx = 0, activeRefresh = null, floatEl = null;
  function freeActive(e = E()) {
    if (!e?.state || !e.isSandbox?.()) return false;
    const f = window.A5Free?.config?.(e);
    const a = N()?.actor?.();
    return Boolean(f?.on && a && f.who === a.id);
  }
  function isIdleRunning() { return idleTimer !== null; }
  function currentSpeed() { return SPEEDS[speedIdx] || SPEEDS[0]; }
  function stopIdle() {
    if (idleTimer !== null) { clearInterval(idleTimer); idleTimer = null; }
    syncFloat();
  }
  function startIdle(ui = window.GameUI, refresh) {
    if (idleTimer !== null) { clearInterval(idleTimer); idleTimer = null; }
    if (typeof refresh === 'function') activeRefresh = refresh;
    const e = E();
    if (!e?.state || !N()?.actor?.()) { syncFloat(); return; }
    if (!config(e).enabled && !freeActive(e)) {
      const saved=setup({enabled:true},e);
      if(!saved.ok){ui.toast?.(saved.msg,'warn');return false;}
    }
    const session=e.state,slot=e.saveSlot;
    let lastRender=0,actorId=N().selectedId();
    idleTimer = setInterval(() => {
      if(E().state!==session||E().saveSlot!==slot||N().selectedId()!==actorId){stopIdle();return;}
      const eng = E();
      const autoOn = Boolean(eng?.state && config(eng).enabled);
      const freeOn = freeActive(eng);
      if (!eng?.state || (!autoOn && !freeOn) || !N()?.actor?.()) {
        stopIdle();
        activeRefresh?.();
        return;
      }
      const started=performance.now(),prior=eng.deferBatchSave;
      if(prior||eng.fastForwarding)return;
      const refreshNow=started-lastRender>=900||!lastRender;
      const step=ui.withWorldRefresh(()=>eng.commitPeriod(autoOn?'全自动挂机':'自由模式挂机'),refreshNow);
      if(!step.ok){
        stopIdle();
        ui.toast('挂机已停止。'+step.msg,'warn');
        return;
      }
      measure(eng,performance.now()-started,'1 时段');
      if(eng.state===session&&window.A5Legacy?.follows(eng,actorId)){
        actorId=N().selectedId();ui.renderAll();
        if(eng._autoPauseDay===eng.state.day){eng._autoPauseDay=null;stopIdle();ui.toast('家业已交接，挂机按设置暂停。','info');}
      }
      if (step?.handoff) {
        stopIdle();
        ui?.toast?.('主角已到龄结束扮演，挂机已自动停止。', 'info');
      }
      if(!isIdleRunning()||refreshNow){
        if(!refreshNow&&!step.handoff)ui.renderAll();
        lastRender=performance.now();activeRefresh?.();
      }
      syncFloat();
    }, currentSpeed().ms);
    syncFloat();
  }
  function cycleSpeed(ui = window.GameUI) {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    if (isIdleRunning()) startIdle(ui, activeRefresh);
    else syncFloat();
    return currentSpeed();
  }

  const FLOAT_POS_KEY = 'a5.autoFloatPos';
  function applyFloatPos(el, x, y, save = false) {
    if (!el || el.hidden) return;
    const r = el.getBoundingClientRect();
    const w = r.width || el.offsetWidth || 260;
    const h = r.height || el.offsetHeight || 48;
    const pad = 6;
    const maxX = Math.max(pad, window.innerWidth - w - pad);
    const maxY = Math.max(pad, window.innerHeight - h - pad);
    const cx = Math.round(Math.min(maxX, Math.max(pad, x)));
    const cy = Math.round(Math.min(maxY, Math.max(pad, y)));
    el.style.left = cx + 'px';
    el.style.top = cy + 'px';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    el.style.transform = 'none';
    el.dataset.dragged = '1';
    if (save) {
      try { localStorage.setItem(FLOAT_POS_KEY, JSON.stringify({ x: cx, y: cy })); } catch {}
    }
  }
  function restoreFloatPos(el) {
    if (!el || el.hidden) return;
    try {
      const raw = JSON.parse(localStorage.getItem(FLOAT_POS_KEY) || 'null');
      if (raw && Number.isFinite(raw.x) && Number.isFinite(raw.y)) {
        applyFloatPos(el, raw.x, raw.y, false);
      }
    } catch {}
  }

  function ensureFloat() {
    if (floatEl && floatEl.isConnected) return floatEl;
    if (typeof document === 'undefined' || !document.body) return null;
    floatEl = document.getElementById('a5AutoPlayFloat');
    if (!floatEl) {
      floatEl = document.createElement('aside');
      floatEl.id = 'a5AutoPlayFloat';
      floatEl.className = 'a5-auto-float';
      floatEl.setAttribute('role', 'region');
      floatEl.setAttribute('aria-label', '自动运行悬浮控制');
      floatEl.hidden = true;
      floatEl.innerHTML = `<span class="a5-auto-grip" aria-hidden="true" title="按住拖动位置">⋮⋮</span>
        <span class="a5-auto-dot" aria-hidden="true"></span>
        <div class="a5-auto-meta" title="按住拖动位置"><strong data-auto-float-state></strong><small data-auto-float-sub></small></div>
        <div class="a5-auto-btns">
          <button type="button" class="btn-jade" data-auto-float-toggle></button>
          <button type="button" class="btn-subtle" data-auto-float-speed title="切换挂机速度"></button>
          <button type="button" class="btn-subtle" data-auto-float-open title="打开自动设置">设置</button>
          <button type="button" class="btn-subtle a5-auto-exit" data-auto-float-exit aria-label="关闭自动运行" title="关闭自动运行">✕</button>
        </div>`;
      document.body.appendChild(floatEl);

      // 鼠标/触控拖动支持（避开按钮点击；监听 window 防止快速拖动脱手）
      let drag = null;
      floatEl.addEventListener('pointerdown', ev => {
        if (ev.target.closest('button')) return;
        const r = floatEl.getBoundingClientRect();
        drag = { id: ev.pointerId, startX: ev.clientX, startY: ev.clientY, origX: r.left, origY: r.top, moved: false };
      });
      window.addEventListener('pointermove', ev => {
        if (!drag || ev.pointerId !== drag.id) return;
        const dx = ev.clientX - drag.startX, dy = ev.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        if (!drag.moved) {
          drag.moved = true;
          floatEl.classList.add('is-dragging');
        }
        applyFloatPos(floatEl, drag.origX + dx, drag.origY + dy, false);
      });
      const finishDrag = ev => {
        if (!drag || ev.pointerId !== drag.id) return;
        const wasMoved = drag.moved;
        drag = null;
        floatEl.classList.remove('is-dragging');
        if (wasMoved) {
          const r = floatEl.getBoundingClientRect();
          applyFloatPos(floatEl, r.left, r.top, true);
        }
      };
      window.addEventListener('pointerup', finishDrag);
      window.addEventListener('pointercancel', finishDrag);
      window.addEventListener('resize', () => {
        if (floatEl && !floatEl.hidden && floatEl.dataset.dragged === '1') {
          const r = floatEl.getBoundingClientRect();
          applyFloatPos(floatEl, r.left, r.top, false);
        }
      });

      floatEl.querySelector('[data-auto-float-toggle]').addEventListener('click', () => {
        const ui = window.GameUI, e = E();
        const label = e?.state && config(e).enabled ? (freeActive(e) ? '全自动+自由模式' : '全自动人生') : '自由模式';
        if (isIdleRunning()) {
          stopIdle();
          ui?.toast?.(`${label}已暂停，点击悬浮框「继续」可随时恢复。`, 'info');
        } else {
          startIdle(ui, activeRefresh);
          ui?.toast?.(`${label}已继续（${currentSpeed().label} 速度）。`, 'jade');
        }
        activeRefresh?.();
      });
      floatEl.querySelector('[data-auto-float-speed]').addEventListener('click', () => {
        const sp = cycleSpeed(window.GameUI);
        window.GameUI?.toast?.(`挂机速度已切换为 ${sp.label}`, 'info');
      });
      floatEl.querySelector('[data-auto-float-open]').addEventListener('click', () => {
        const e = E();
        window.M3Desk?.open?.(freeActive(e) && !(e?.state && config(e).enabled) ? 'free' : 'autoplay');
      });
      floatEl.querySelector('[data-auto-float-exit]').addEventListener('click', () => {
        const e = E(), ui = window.GameUI;
        const hadAuto = Boolean(e?.state && config(e).enabled);
        const hadFree = freeActive(e);
        stopIdle();
        const result=setup({enabled:false,free:false},e);
        if(!result.ok){ui.toast?.(result.msg,'warn');return;}
        syncFloat();
        ui?.renderAll?.();
        activeRefresh?.();
        ui?.toast?.(hadAuto && hadFree ? '已关闭全自动人生与自由模式。' : hadFree ? '已关闭自由模式。' : '已关闭全自动人生托管。', 'info');
      });
    }
    return floatEl;
  }

  function syncFloat() {
    const el = ensureFloat();
    if (!el) return;
    const e = E(), a = N()?.actor?.();
    const c = e?.state ? config(e) : DEFAULT;
    const freeOn = freeActive(e);
    const running = isIdleRunning();
    const show = Boolean(a && (c.enabled || freeOn || running));
    const wasHidden = el.hidden;
    el.hidden = !show;
    if (!show) return;
    el.classList.toggle('is-running', running);
    el.classList.toggle('is-paused', !running);
    const stateEl = el.querySelector('[data-auto-float-state]');
    const subEl = el.querySelector('[data-auto-float-sub]');
    const toggleBtn = el.querySelector('[data-auto-float-toggle]');
    const speedBtn = el.querySelector('[data-auto-float-speed]');
    const modeName = c.enabled && freeOn ? '全自动+自由' : freeOn ? '自由模式' : '全自动';
    if (stateEl) stateEl.textContent = running ? `${modeName}中` : `${modeName}暂停`;
    if (subEl) subEl.textContent = `第${e.state.day}天 · ${a.name}`;
    const PAUSE_SVG = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1"/><rect x="7" y="1.5" width="3" height="9" rx="1"/></svg>';
    const PLAY_SVG = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.8l7.5 4.2L3 10.2z"/></svg>';
    if (toggleBtn) {
      toggleBtn.innerHTML = running ? `${PAUSE_SVG}<span>暂停</span>` : `${PLAY_SVG}<span>继续</span>`;
      toggleBtn.className = running ? 'btn-danger-subtle' : 'btn-jade';
    }
    if (speedBtn) speedBtn.textContent = currentSpeed().label;
    if (wasHidden || el.dataset.dragged === '1') restoreFloatPos(el);
  }

  function hookRenderSync() {
    const ui = window.GameUI;
    if (ui && typeof ui.renderAll === 'function' && !ui.renderAll._a5AutoFloatWrapped) {
      const orig = ui.renderAll.bind(ui);
      const wrapped = function (...args) {
        const out = orig(...args);
        syncFloat();
        return out;
      };
      wrapped._a5AutoFloatWrapped = true;
      ui.renderAll = wrapped;
    }
    syncFloat();
  }
  hookRenderSync();
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookRenderSync);
    window.addEventListener('load', syncFloat);
  }

  function summary(e = E()) {
    const c = config(e);
    if (!c.enabled) return '未开启';
    return isIdleRunning() ? '挂机运行中' : '已开启 · 跨日自动执行';
  }

  function render(body, ui, note = '') {
    const e = E(), a = N()?.actor?.();
    const esc = x => ui.escapeAttr(String(x ?? ''));
    if (!a) {
      body.innerHTML = '<section class="r486-career"><h3>全自动人生托管</h3><p class="item-desc">请先选择一位个人主角，再开启全自动托管。</p></section>';
      return;
    }
    const c = config(e), running = isIdleRunning();
    const canFree = Boolean(e.isSandbox?.() && window.A5Free?.available?.());
    const toggles = [
      ['work', '工作与晋升', '自动执勤、晋升与空置房挂牌'],
      ['study', '学历进修', '到期自动结业并续报学科'],
      ['romance', '恋爱升温', '认识单身、聊天与约会'],
      ['marry', '自动结婚', '感情达标后自动登记'],
      ['children', '备孕生子', '已婚达标自动备孕'],
      ['divorce', '自动离婚', '低满意度或强扭婚姻离异'],
      ['care', '状态兜底', '精力/健康/整洁偏低休整'],
      ['housing', '置业家具', '余额充裕自动添置家具'],
      ['social', '日常社交', '与熟人寒暄维系熟悉度'],
      ['tasks', '任务补贴', '自动领取每日生活补贴'],
      ...(canFree ? [['free', '自由模式', '顺带开启自由之夜自动进行']] : [])
    ];
    const onCount = toggles.filter(([k]) => (k === 'free' ? (c.free || freeActive(e)) : c[k])).length;
    const fmtS = n => (n < 0 ? '-¥' : n > 0 ? '+¥' : '¥') + Math.abs(Number(n) || 0).toLocaleString('zh-CN');
    const PAUSE_SVG = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1"/><rect x="7" y="1.5" width="3" height="9" rx="1"/></svg>';
    const PLAY_SVG = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.8l7.5 4.2L3 10.2z"/></svg>';
    const stratDesc = { 保守: '留 ¥3,000，暂停进修、家具和恋爱', 均衡: '留 ¥1,000，稳步工作学习与恋爱', 积极: '留 ¥500，全开婚育与离婚', 自定义: '按下方分项开关与护栏参数运行' };
    body.innerHTML = `<section class="r486-career a5-auto-dash" id="a5AutoPlayPanel">
      <div class="a5-free-state ${c.enabled ? 'is-on' : ''}">
        <div>
          <strong>${c.enabled ? (running ? `全自动挂机中 · ${currentSpeed().label}` : '全自动已开启（已暂停）') : `全自动人生托管 · ${esc(a.name)}`}</strong>
          <small>${esc(a.name)} · 累计净变动 <b class="${c.net >= 0 ? 'a5-pos' : 'a5-neg'}">${fmtS(c.net)}</b> · <span data-performance>${esc(timings.get(e.state)?.text || '开启后弹出可拖动悬浮框')}</span></small>
        </div>
        <div class="a5-free-state-actions">
          <button type="button" class="${running ? 'btn-danger-subtle' : 'btn-jade'}" data-auto-idle>${running ? `${PAUSE_SVG}<span>暂停</span>` : `${PLAY_SVG}<span>${c.enabled ? '继续' : '挂机'}</span>`}</button>
          <button type="button" class="${c.enabled ? 'btn-subtle' : 'btn-primary'}" data-auto-master>${c.enabled ? '关闭' : '开启'}</button>
        </div>
      </div>
      ${note ? `<p class="a5-auto-note" role="status" data-auto-msg>${esc(note)}</p>` : '<p class="a5-auto-note" role="status" data-auto-msg hidden></p>'}
      <div class="r486-row a5-auto-card">
        <div class="a5-auto-head">
          <strong>个人策略</strong>
          <select data-plan aria-label="个人策略" class="a5-auto-select">${[...Object.keys(presets), '自定义'].map(k => `<option ${k === c.strategy ? 'selected' : ''}>${k}</option>`).join('')}</select>
        </div>
        <div class="a5-auto-pills" role="group" aria-label="策略预设">
          ${Object.keys(presets).map(k => `<button type="button" data-plan-pick="${esc(k)}" aria-pressed="${k === c.strategy}">${esc(k)}</button>`).join('')}
        </div>
        <p class="item-desc" style="margin:6px 0">${esc(stratDesc[c.strategy] || stratDesc['自定义'])}</p>
        <label class="county-opt" style="min-height:40px;padding:7px 10px"><input type="checkbox" data-auto-opt="pauseMajor" ${c.pauseMajor ? 'checked' : ''}><span>结婚、备孕、离婚或家业交接后自动暂停推进</span></label>
      </div>
      <div class="r486-row a5-auto-card">
        <strong>快捷快进</strong>
        <div class="a5-auto-fast">
          <button type="button" class="btn-subtle" data-auto-today>今日</button>
          <button type="button" class="btn-subtle" data-auto-days="7">7 天</button>
          <button type="button" class="btn-subtle" data-auto-days="30">30 天</button>
          <button type="button" class="btn-subtle" data-auto-days="90">90 天</button>
          <button type="button" class="btn-subtle" data-auto-days="360">1 年</button>
        </div>
      </div>
      <div class="r486-row a5-auto-card">
        <div class="a5-auto-head">
          <strong>分项开关（${onCount}/${toggles.length}）</strong>
          <div class="a5-auto-head-btns">
            <button type="button" class="btn-subtle" data-auto-all="1">全选</button>
            <button type="button" class="btn-subtle" data-auto-all="0">清空</button>
          </div>
        </div>
        <div class="a5-auto-toggles">
          ${toggles.map(([k, title, desc]) => {
            const checked = k === 'free' ? (c.free || freeActive(e)) : c[k];
            return `<label class="county-opt"><input type="checkbox" data-auto-opt="${k}" ${checked ? 'checked' : ''}><span><strong>${esc(title)}</strong><small>${esc(desc)}</small></span></label>`;
          }).join('')}
        </div>
      </div>
      <div class="r486-row a5-auto-card">
        <strong>安全护栏参数</strong>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-top:6px">
          <label class="n2-label">钱包保底留存 (¥)<input type="number" min="0" max="1000000" step="100" data-auto-num="reserveCash" value="${c.reserveCash}"></label>
          <label class="n2-label">目标子女上限 (人)<input type="number" min="1" max="4" step="1" data-auto-num="maxChildren" value="${c.maxChildren}"></label>
          <label class="n2-label">离婚满意度阈值<input type="number" min="0" max="60" step="5" data-auto-num="divorceThreshold" value="${c.divorceThreshold}"></label>
        </div>
      </div>
      <details class="a5-free-fold">
        <summary><strong>经营日报（最近 ${c.reports.length} 天）</strong><span class="${c.net >= 0 ? 'a5-pos' : 'a5-neg'}">净变动 ${fmtS(c.net)}</span></summary>
        <div>${c.reports.length ? c.reports.map(r => `<details class="a5-auto-rep"><summary><span>第 ${esc(String(r.day))} 天</span><b class="${r.delta >= 0 ? 'a5-pos' : 'a5-neg'}">${esc(fmtS(r.delta))}</b></summary>${r.lines.map(x => '<p>' + esc(String(x)) + '</p>').join('')}</details>`).join('') : '<p class="item-desc">暂无日报，推进一天后生成。</p>'}</div>
      </details>
      <details class="a5-free-fold" open>
        <summary><strong>自动运行日志</strong><span>${c.log.length} 条</span></summary>
        <div>${c.log.length ? '<ul class="a5-free-log">' + c.log.slice(0, 15).map(r => `<li><small>第 ${r.day} 天</small>${esc(r.text)}</li>`).join('') + '</ul>' : '<p class="item-desc">暂无自动托管记录，开启后或点击上方快进按钮即可自动运行。</p>'}</div>
      </details>
    </section>`;

    const opened=e.state,slot=e.saveSlot;
    const valid = () => body.isConnected && E().state === opened && E().saveSlot===slot && N().selectedId()===a.id;
    const redraw = (msg = '') => { if (valid()) render(body, ui, msg); syncFloat(); };
    activeRefresh = () => { if (valid()) render(body, ui); };

    body.querySelector('[data-plan]').onchange=event=>{
      if(!valid())return;
      const strategy=event.target.value;
      redraw(setup({strategy,...presets[strategy]},e).msg);
    };
    for (const btn of body.querySelectorAll('[data-plan-pick]')) {
      btn.addEventListener('click', () => {
        if (!valid()) return;
        const strategy = btn.dataset.planPick;
        redraw(setup({ strategy, ...presets[strategy] }, e).msg);
      });
    }
    body.querySelector('[data-auto-master]')?.addEventListener('click', () => {
      if (!valid()) return;
      if (c.enabled) {
        const r = setup({ enabled: false }, e);
        if (r.ok&&!freeActive(e)) stopIdle();
        syncFloat();
        ui.toast?.(r.msg, r.ok ? 'info' : 'warn');
        ui.renderAll?.();
        redraw(r.msg);
      } else {
        const r = setup({ enabled: true }, e);
        if (r.ok) {
          startIdle(ui, () => { if (valid()) render(body, ui); });
          r.msg = `${freeActive(e) ? '全自动人生 + 自由模式' : '全自动人生'}已开启并开始挂机（${currentSpeed().label}），可在悬浮框随时暂停/继续或调速。`;
        }
        syncFloat();
        ui.toast?.(r.msg, r.ok ? 'jade' : 'warn');
        ui.renderAll?.();
        redraw(r.msg);
      }
    });
    body.querySelector('[data-auto-idle]')?.addEventListener('click', () => {
      if (!valid()) return;
      if (isIdleRunning()) {
        stopIdle();
        redraw('已暂停实时挂机。');
      } else {
        if(c.free&&!freeActive(e)){
          const r=setup({enabled:true},e);
          if(!r.ok)return redraw(r.msg);
        }
        if(startIdle(ui, () => { if (valid()) render(body, ui); })===false)return;
        ui.closeModal?.();
        ui.toast?.(`已开始实时挂机（${currentSpeed().label}），可通过悬浮框随时暂停或继续。`, 'jade');
      }
    });
    body.querySelector('[data-auto-today]')?.addEventListener('click', () => {
      if (!valid()) return;
      const r = runToday(e, { force: true });
      syncFloat();
      ui.toast?.(r.msg, r.ok ? 'jade' : 'warn');
      ui.renderAll?.();
      redraw(r.msg);
    });
    for (const btn of body.querySelectorAll('[data-auto-days]')) {
      btn.addEventListener('click', async () => {
        if (!valid() || btn.disabled) return;
        stopIdle();
        const batchBtns = [...body.querySelectorAll('[data-auto-days],[data-auto-today]')];
        for (const b of batchBtns) b.disabled = true;
        let r;
        try {
          r = await playWithProgress(Number(btn.dataset.autoDays), e);
        } finally {
          for (const b of batchBtns) if (b.isConnected) b.disabled = false;
        }
        if (!r) return;
        ui.world?.rebuildEntities();
        syncFloat();
        ui.toast?.(r.msg, r.ok ? 'jade' : 'warn');
        ui.renderAll?.();
        redraw(r.msg);
      });
    }
    for (const btn of body.querySelectorAll('[data-auto-all]')) {
      btn.addEventListener('click', () => {
        if (!valid()) return;
        const val = btn.dataset.autoAll === '1';
        const patch = Object.fromEntries(toggles.map(([k]) => [k, val]));
        const saved=setup(patch,e);
        if(!saved.ok)return redraw(saved.msg);
        redraw(val ? '已全选所有分项开关。' : '已清空所有分项开关。');
      });
    }
    for (const box of body.querySelectorAll('[data-auto-opt]')) {
      box.addEventListener('change', () => {
        if (!valid()) return;
        const k = box.dataset.autoOpt;
        const r = setup({ [k]: box.checked, strategy:'自定义' }, e);
        const msg = r.msg;
        ui.renderAll?.();
        redraw(msg);
      });
    }
    for (const inp of body.querySelectorAll('[data-auto-num]')) {
      inp.addEventListener('change', () => {
        if (!valid()) return;
        const r = setup({ strategy:'自定义', [inp.dataset.autoNum]: Number(inp.value) }, e);
        redraw(r.msg);
      });
    }
    syncFloat();
  }

  window.A5AutoPlay = Object.freeze({
    DEFAULT, config, setup, enableAll, runToday, autoPlayDays,
    startIdle, stopIdle, isIdleRunning, cycleSpeed, syncFloat, summary, render
  });
})();
