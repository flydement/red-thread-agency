'use strict';
(() => {
  const key = 'r4.graphics.v1';
  const defaults = {mode:'balanced', lighting:true, particles:true, motion:true};
  let graphics = {...defaults};
  try { Object.assign(graphics, JSON.parse(localStorage.getItem(key))); } catch {}
  function configure(changes) {
    Object.assign(graphics, changes);
    try { localStorage.setItem(key, JSON.stringify(graphics)); return true; }
    catch { return false; }
  }

  // The dialog makes the board inert between slices. No engine flags or
  // listeners stay overridden while waiting for a frame or a user's decision.
  async function advance(days) {
    const e = window.GameEngine, ui = window.GameUI, state = e.state;
    if (!e.canUseSandboxTools() || document.getElementById('m3Progress')) return;
    const start = state.day, target = Math.min(90, Math.max(1, Math.round(days)));
    const dialog = document.createElement('dialog');
    dialog.id = 'm3Progress';
    dialog.innerHTML = `<h2>沙盒快进</h2><progress max="${target}" value="0"></progress>
      <p role="status"></p><label><input type="checkbox"> 遇到跨年、出生或离婚时暂停</label>
      <div class="m3-pager"><button class="btn-primary">暂停</button>
      <button class="btn-subtle">结束并保存</button></div>`;
    const [pause, stop] = dialog.querySelectorAll('button');
    const status = dialog.querySelector('p'), meter = dialog.querySelector('progress');
    let paused = false, stopped = false, resume;
    function toggle() {
      paused = !paused;
      pause.textContent = paused ? '继续' : '暂停';
      if (paused) window.R4Scheduler?.cancelPendingTasks?.('fast_forward_pause');
      else resume?.();
    }
    pause.onclick = toggle;
    stop.onclick = () => {
      stopped = true;
      window.R4Scheduler?.cancelPendingTasks?.('fast_forward_stop');
      resume?.();
    };
    dialog.oncancel = event => { event.preventDefault(); stop.click(); };
    ui.closeModal();
    document.body.append(dialog);
    dialog.showModal();
    let result;
    const milestones = () => [state.year,state.stats.births,state.stats.divorces].join('/');
    try {
      if (!await window.M3Backups.protect(e, '快进前')) {
        result = {ok:false,msg:'已取消快进。'};
        return;
      }
      let checkpoint = 0,advanced=0,handoff=false;
      while (state.day - start < target && !stopped) {
        const done = state.day - start;
        meter.value = done;
        status.textContent = `已推进 ${done} / ${target} 天 · ${e.getDateString?.() || '第 '+state.day+' 天'}`;
        if (e.state !== state || !e.canUseSandboxTools()) throw Error('slot changed');
        if (paused || done - checkpoint >= 15) {
          if (!e.saveGame()) { result = {ok:false,msg:'快进暂停，写入失败。请先导出当前进度。'}; break; }
          checkpoint = done;
        }
        if (paused) await new Promise(resolve => { resume = resolve; });
        await new Promise(resolve => setTimeout(resolve, 16));
        if (stopped || paused) continue;
        if (state !== e.state || !e.canUseSandboxTools()) throw Error('slot changed');
        const before = milestones();
        const batch=e.runFastPeriods(3);advanced+=batch.advanced;
        if(batch.handoff){handoff=true;break;}
        if (state.day === start + done) throw Error('day unchanged');
        if (dialog.querySelector('input').checked && before !== milestones()) toggle();
      }
      if (state !== e.state) throw Error('slot changed');
      if (!result) result = e.finishFastForward(start,advanced,handoff);
    } catch (err) {
      console.error(err);
      result = {ok:false,msg:'快进中断，请检查当前进度和最近的恢复点。'};
    } finally {
      dialog.close();
      dialog.remove();
      ui.renderAll();
      ui.toast(result.msg, result.ok ? 'jade' : 'warn');
    }
  }
  async function suggest(options,filters={}) {
    const e = window.GameEngine, state = e.state;
    const {saveSlot}=e,{day,period,selectedMaleId,selectedFemaleId}=state;
    const fresh=()=>e.state===state&&e.saveSlot===saveSlot&&!state.n2?.actorId&&
      day===state.day&&period===state.period&&state.selectedMaleId===selectedMaleId&&state.selectedFemaleId===selectedFemaleId;
    if(!fresh())return null;
    const scan = options ? e.scanTopPairs(options) : e.scanBestMatch(true,filters);
    let step = scan.next();
    if (step.done) return step.value;
    const dialog = document.createElement('dialog');
    dialog.id = 'm3Progress';
    dialog.innerHTML = '<h2>智能推荐</h2><progress></progress><p role="status"></p><button class="btn-subtle">取消</button>';
    const meter = dialog.querySelector('progress');
    meter.max = step.value.total;
    dialog.querySelector('button').onclick = () => dialog.close();
    document.body.append(dialog);
    dialog.showModal();
    try {
      while (!step.done) {
        if (step.value.upperBound) {
          dialog.querySelector('p').textContent = `已遍历 ${step.value.checked} 组候选`;
        } else {
          meter.value = step.value.checked;
          dialog.querySelector('p').textContent = `已检查 ${meter.value} / ${meter.max} 组`;
        }
        if(step.value.scores?.length){
          const job=window.R4Worker.rankPreferences(step.value.scores);
          const answer=await job.promise;
          if(!dialog.open || !fresh() || answer.cancelled)return null;
          step=scan.next(answer.ok?answer.result:undefined);
          continue;
        }
        await new Promise(resolve => setTimeout(resolve, 0));
        if (!dialog.open || !fresh()) return null;
        const end = performance.now()+12;
        do { step = scan.next(); } while (!step.done && !step.value.scores?.length && performance.now()<end);
      }
      return step.value;
    } finally {
      scan.return();
      dialog.remove();
    }
  }

  window.M3Tools = {graphics, configure, advance, suggest};
})();
