'use strict';

/* ==========================================================================
   《红线事务所》县城温暖民谣与交互音效合成器 (audio.js)
   基于 WebAudio 纯本地合成：门铃、斟茶、翻档案、系红绳、心动和弦、盖章与五声小调
   ========================================================================== */

(function () {
  const AUDIO_PREF_KEY = 'red_thread_m3_audio_enabled';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.bgmTimer = null;
      this.stepIdx = 0;

      // 读取上次偏好（浏览器仍需首次用户手势后才能真正发声）
      try {
        this.preferred = localStorage.getItem(AUDIO_PREF_KEY) === '1';
      } catch (e) {
        this.preferred = false;
      }
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          try {
            this.ctx = new AudioCtx();
          } catch (e) {
            this.ctx = null;
          }
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      try {
        localStorage.setItem(AUDIO_PREF_KEY, this.enabled ? '1' : '0');
      } catch (e) {
        // 忽略存储异常
      }
      if (this.enabled) {
        this.init();
        this.play('bell');
        this.startBGM();
      } else {
        this.stopBGM();
      }
      return this.enabled;
    }

    tone(freq, dur, type = 'triangle', vol = 0.08, delay = 0) {
      if (!this.enabled) return;
      if (!this.ctx) this.init();
      if (!this.ctx || this.ctx.state === 'closed') return;
      if (this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    play(name) {
      if (!this.enabled) return;
      switch (name) {
        case 'bell': // 门铃叮咚
          this.tone(784, 0.22, 'sine', 0.09, 0);
          this.tone(1046.5, 0.35, 'sine', 0.08, 0.11);
          break;
        case 'click':
          this.tone(520, 0.06, 'triangle', 0.05, 0);
          break;
        case 'step':
          this.tone(180, 0.04, 'sine', 0.03, 0);
          break;
        case 'tea': // 斟茶与对话展开
          this.tone(440, 0.12, 'sine', 0.06, 0);
          this.tone(554.37, 0.16, 'sine', 0.06, 0.08);
          this.tone(659.25, 0.22, 'sine', 0.05, 0.16);
          break;
        case 'thread': // 系上红线
          this.tone(587.33, 0.18, 'triangle', 0.07, 0);
          this.tone(880, 0.32, 'sine', 0.08, 0.09);
          break;
        case 'match': // 成单喜庆五声琶音
          [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.tone(f, 0.32, 'triangle', 0.08, i * 0.07);
          });
          break;
        case 'warn': // 嫌弃/拒绝/离婚低音
          this.tone(246.94, 0.2, 'sawtooth', 0.045, 0);
          this.tone(196.0, 0.32, 'sawtooth', 0.045, 0.14);
          break;
        case 'meow': // 店猫轻叫
          this.tone(680, 0.12, 'sine', 0.06, 0);
          this.tone(860, 0.18, 'sine', 0.05, 0.08);
          break;
        default:
          break;
      }
    }

    startBGM() {
      this.stopBGM();
      if (!this.enabled) return;
      // 轻柔的江南五声木吉他拨弦小调
      const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 329.63, 440.00, 523.25, 440.00];
      this.bgmTimer = setInterval(() => {
        if (!this.enabled || document.hidden) return;
        const f = notes[this.stepIdx % notes.length];
        this.stepIdx++;
        this.tone(f, 0.75, 'sine', 0.022, 0);
        if (this.stepIdx % 4 === 1) {
          this.tone(f * 0.5, 1.1, 'triangle', 0.016, 0.02);
        }
      }, 680);
    }

    stopBGM() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  window.AudioSys = new SoundEngine();
})();
