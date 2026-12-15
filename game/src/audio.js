'use strict';
/* WebAudio-synthesized sound effects. No audio files, no network. */
window.TwinAudio = (function () {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, delay, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock: ensure,
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    click() { tone(660, 0.07, 'triangle', 0.06); },
    find(combo) {
      const base = 620 + Math.min(combo || 0, 6) * 70;
      tone(base, 0.16, 'sine', 0.14);
      tone(base * 1.335, 0.2, 'sine', 0.12, 0.07);
      tone(base * 2, 0.26, 'triangle', 0.08, 0.14);
    },
    wrong() { tone(190, 0.22, 'sawtooth', 0.05, 0, 120); },
    hint() { tone(880, 0.3, 'sine', 0.07, 0, 1320); },
    win() {
      [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) {
        tone(f, 0.34, 'triangle', 0.12, i * 0.13);
      });
    },
    tick() { tone(980, 0.05, 'square', 0.025); }
  };
})();
