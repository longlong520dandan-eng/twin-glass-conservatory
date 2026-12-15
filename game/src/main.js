'use strict';
/*
 * The Twin Glass Conservatory — a spot-the-difference game.
 * Two near-identical pictures sit side by side; click (or move the
 * keyboard crosshair and press Enter) on either picture to mark a
 * difference. Markers ring both pictures. Four hand-drawn scenes,
 * hints, a magnifier, combos, timers and unlockable progression.
 * Everything runs locally from static files; nothing is fetched.
 */
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = 1280, H = 720;
  const PANEL_W = 600, PANEL_H = 540;
  const PANELS = [{ x: 24, y: 112 }, { x: 656, y: 112 }];
  const SCENES = window.TwinScenes;
  const audio = window.TwinAudio;

  // Deterministic seed (?seed=1234) shuffles hint order and sparkles.
  const params = new URLSearchParams(window.location.search);
  let seed = parseInt(params.get('seed') || '20261215', 10);
  if (!isFinite(seed)) seed = 20261215;
  function rand() {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const state = {
    phase: 'playing',          // playing | paused | complete | final | menu
    help: false,
    scene: 0,
    unlocked: 1,
    found: [],                 // per-scene arrays of booleans
    results: [],               // per-scene {score,time,mistakes,stars}
    score: 0, sceneScore: 0,
    mistakes: 0, hintsLeft: 3, hintsUsed: 0,
    combo: 0, lastFindAt: 0,
    elapsed: 0, penalty: 0, lastTick: performance.now(),
    mouse: { x: -100, y: -100, panel: -1, px: 0, py: 0 },
    cross: { x: 300, y: 270, active: false },
    magnifier: false,
    hint: null,                // {index, until}
    wrongMark: null,           // {x, y, panel, until}
    shakeUntil: 0,
    particles: [],
    toast: null,               // {text, until}
    hintOrder: []
  };
  SCENES.forEach(s => state.found.push(s.diffs.map(() => false)));

  try {
    const saved = JSON.parse(window.localStorage.getItem('twin-conservatory') || 'null');
    if (saved && saved.unlocked) state.unlocked = Math.min(4, Math.max(1, saved.unlocked));
  } catch (e) { /* storage unavailable: play without saving */ }
  function save() {
    try { window.localStorage.setItem('twin-conservatory', JSON.stringify({ unlocked: state.unlocked })); }
    catch (e) { /* ignore */ }
  }

  // Offscreen renders of the two pictures (markers are drawn live).
  const panelCanvas = [document.createElement('canvas'), document.createElement('canvas')];
  panelCanvas.forEach(cv => { cv.width = PANEL_W; cv.height = PANEL_H; });
  function renderPanels() {
    for (let i = 0; i < 2; i++) {
      const c = panelCanvas[i].getContext('2d');
      c.clearRect(0, 0, PANEL_W, PANEL_H);
      window.TwinArt.drawScene(c, state.scene, i);
    }
  }

  function remaining() {
    return state.found[state.scene].filter(f => !f).length;
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  function toast(text, ms) {
    state.toast = { text: text, until: performance.now() + (ms || 2200) };
  }

  function startScene(index, keepScore) {
    state.scene = index;
    state.found[index] = SCENES[index].diffs.map(() => false);
    state.mistakes = 0;
    state.hintsLeft = 3; state.hintsUsed = 0;
    state.combo = 0; state.lastFindAt = 0;
    state.elapsed = 0; state.penalty = 0;
    state.hint = null; state.wrongMark = null; state.particles = [];
    state.cross = { x: 300, y: 270, active: false };
    if (!keepScore) { state.score = 0; state.results = []; }
    else {
      delete state.results[index];
      state.score = state.results.reduce((sum, r) => sum + (r ? r.score : 0), 0);
    }
    state.sceneScore = 0;
    state.hintOrder = SCENES[index].diffs.map((_, i) => i);
    for (let i = state.hintOrder.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = state.hintOrder[i]; state.hintOrder[i] = state.hintOrder[j]; state.hintOrder[j] = t;
    }
    state.phase = 'playing';
    state.help = false;
    renderPanels();
  }

  function burst(x, y, panel) {
    const origin = PANELS[panel];
    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2, sp = 40 + rand() * 130;
      state.particles.push({
        x: origin.x + x, y: origin.y + y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
        life: 0.75 + rand() * 0.4, t: 0,
        color: ['#ffd166', '#8ecae6', '#ef7aa8', '#b7e4c7'][i % 4]
      });
    }
  }

  function completeScene() {
    const par = SCENES[state.scene].timePar;
    const total = state.elapsed + state.penalty;
    const timeBonus = Math.max(0, Math.round((par - total) * 2));
    state.sceneScore += 250 + timeBonus;
    state.score += state.sceneScore;
    const stars = state.mistakes === 0 && state.hintsUsed === 0 ? 3
      : (state.mistakes <= 3 ? 2 : 1);
    state.results[state.scene] = {
      score: state.sceneScore, time: total, mistakes: state.mistakes, stars: stars
    };
    if (state.scene + 1 < SCENES.length) {
      state.unlocked = Math.max(state.unlocked, state.scene + 2);
      save();
    }
    state.phase = state.scene === SCENES.length - 1 ? 'final' : 'complete';
    audio.win();
  }

  // Core marking logic, shared by mouse, keyboard and the debug hook.
  function markAt(px, py, panel) {
    if (state.phase !== 'playing' || state.help) return false;
    const diffs = SCENES[state.scene].diffs;
    let best = -1, bestDist = 1e9;
    diffs.forEach((d, i) => {
      if (state.found[state.scene][i]) return;
      const dist = Math.hypot(px - d[0], py - d[1]);
      if (dist <= d[2] + 14 && dist < bestDist) { best = i; bestDist = dist; }
    });
    const now = performance.now();
    if (best >= 0) {
      state.found[state.scene][best] = true;
      state.combo = (now - state.lastFindAt < 7000) ? state.combo + 1 : 1;
      state.lastFindAt = now;
      const gain = 100 + (state.combo - 1) * 25;
      state.sceneScore += gain;
      burst(diffs[best][0], diffs[best][1], panel);
      audio.find(state.combo);
      toast('Found: ' + diffs[best][3] + '  +' + gain +
        (state.combo > 1 ? '  (combo x' + state.combo + ')' : ''));
      if (state.hint && state.hint.index === best) state.hint = null;
      if (remaining() === 0) completeScene();
      return true;
    }
    state.mistakes++;
    state.combo = 0;
    state.penalty += 5;
    state.wrongMark = { x: px, y: py, panel: panel, until: now + 650 };
    state.shakeUntil = now + 320;
    audio.wrong();
    toast('Not a difference — +5s penalty');
    return false;
  }

  function useHint() {
    if (state.phase !== 'playing' || state.help) return;
    if (state.hintsLeft <= 0) { toast('No hints left in this scene'); return; }
    const idx = state.hintOrder.find(i => !state.found[state.scene][i]);
    if (idx === undefined) return;
    state.hintsLeft--; state.hintsUsed++;
    state.sceneScore = Math.max(0, state.sceneScore - 50);
    state.hint = { index: idx, until: performance.now() + 2600 };
    audio.hint();
    toast('Hint: look inside the pulsing ring  (-50)');
  }

  /* ---------------- drawing helpers ---------------- */
  function rr(x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function text(str, x, y, size, color, align, weight) {
    ctx.font = (weight || 600) + ' ' + size + 'px Georgia, "Times New Roman", serif';
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  const buttons = [];
  function button(id, x, y, w, h, label, active) {
    buttons.push({ id: id, x: x, y: y, w: w, h: h });
    const hover = state.mouse.x >= x && state.mouse.x <= x + w &&
                  state.mouse.y >= y && state.mouse.y <= y + h;
    rr(x, y, w, h, 9, active ? '#e9c46a' : (hover ? '#2c5f5a' : '#1d4542'));
    ctx.strokeStyle = 'rgba(255,240,200,.45)'; ctx.lineWidth = 1.4;
    rr(x, y, w, h, 9, null); ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 1, 16, active ? '#173a37' : '#f7ead2', 'center', 700);
  }

  function drawHeader(now) {
    text('The Twin Glass Conservatory', 24, 30, 25, '#f7ead2', 'left', 700);
    text(SCENES[state.scene].name + ' — ' + SCENES[state.scene].subtitle,
         24, 60, 16, '#a8dadc', 'left', 500);
    // Big remaining counter, centre stage.
    const rem = remaining(), total = SCENES[state.scene].diffs.length;
    rr(478, 12, 324, 58, 16, rem === 0 ? '#2a9d8f' : '#f4e3c1');
    ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 3; rr(478, 12, 324, 58, 16, null); ctx.stroke();
    text(rem === 0 ? 'ALL FOUND!' : rem + ' REMAINING', 640, 42, 36, '#173a37', 'center', 800);
    // found pips
    for (let i = 0; i < total; i++) {
      ctx.beginPath(); ctx.arc(640 - (total - 1) * 13 + i * 26, 86, 8, 0, Math.PI * 2);
      ctx.fillStyle = state.found[state.scene][i] ? '#ffd166' : 'rgba(247,234,210,.25)';
      ctx.fill();
      if (state.found[state.scene][i]) {
        ctx.strokeStyle = '#173a37'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(640 - (total - 1) * 13 + i * 26 - 4, 86);
        ctx.lineTo(640 - (total - 1) * 13 + i * 26 - 1, 90);
        ctx.lineTo(640 - (total - 1) * 13 + i * 26 + 5, 81); ctx.stroke();
      }
    }
    const totalTime = state.elapsed + state.penalty;
    text('Score ' + (state.score + (state.phase === 'playing' || state.phase === 'paused' ? state.sceneScore : 0)),
         1256, 28, 24, '#ffd166', 'right', 800);
    text('Time ' + fmtTime(totalTime) + '   Mistakes ' + state.mistakes +
         '   Hints ' + state.hintsLeft,
         1256, 58, 16, '#a8dadc', 'right', 500);
    if (state.combo > 1 && now - state.lastFindAt < 7000) {
      text('COMBO x' + state.combo, 1256, 86, 17, '#ef7aa8', 'right', 800);
    }
  }

  function drawPanels(now) {
    const shake = now < state.shakeUntil
      ? Math.sin(now / 18) * 5 * (state.shakeUntil - now) / 320 : 0;
    for (let p = 0; p < 2; p++) {
      const o = PANELS[p];
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
      rr(o.x - 5 + shake, o.y - 5, PANEL_W + 10, PANEL_H + 10, 14, '#f7ead2');
      ctx.restore();
      ctx.save();
      ctx.beginPath(); rr(o.x + shake, o.y, PANEL_W, PANEL_H, 10, null); ctx.clip();
      ctx.drawImage(panelCanvas[p], o.x + shake, o.y);
      // markers on found differences, on BOTH pictures
      SCENES[state.scene].diffs.forEach((d, i) => {
        if (!state.found[state.scene][i]) return;
        const x = o.x + shake + d[0], y = o.y + d[1];
        const pulse = 1 + Math.sin(now / 420 + i) * 0.045;
        ctx.beginPath(); ctx.arc(x, y, d[2] * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 7; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, d[2] * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4; ctx.stroke();
        ctx.beginPath(); ctx.arc(x + d[2] * 0.72, y - d[2] * 0.72, 13, 0, Math.PI * 2);
        ctx.fillStyle = '#2a9d8f'; ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x + d[2] * 0.72 - 6, y - d[2] * 0.72);
        ctx.lineTo(x + d[2] * 0.72 - 1.5, y - d[2] * 0.72 + 5);
        ctx.lineTo(x + d[2] * 0.72 + 7, y - d[2] * 0.72 - 5);
        ctx.stroke();
      });
      // hint pulse
      if (state.hint && now < state.hint.until) {
        const d = SCENES[state.scene].diffs[state.hint.index];
        const t = (now % 900) / 900;
        [0, 0.5].forEach(off => {
          const tt = (t + off) % 1;
          ctx.beginPath();
          ctx.arc(o.x + shake + d[0], o.y + d[1], 26 + tt * 78, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,209,102,' + (0.95 * (1 - tt)) + ')';
          ctx.lineWidth = 5; ctx.stroke();
        });
        ctx.beginPath(); ctx.arc(o.x + shake + d[0], o.y + d[1], 30, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.stroke();
        ctx.setLineDash([]);
      }
      // wrong-click cross
      if (state.wrongMark && state.wrongMark.panel === p && now < state.wrongMark.until) {
        const x = o.x + shake + state.wrongMark.x, y = o.y + state.wrongMark.y;
        ctx.strokeStyle = '#e63946'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 15, y - 15); ctx.lineTo(x + 15, y + 15);
        ctx.moveTo(x + 15, y - 15); ctx.lineTo(x - 15, y + 15);
        ctx.stroke();
      }
      // keyboard crosshair, mirrored on both pictures
      if (state.cross.active && state.phase === 'playing') {
        const x = o.x + shake + state.cross.x, y = o.y + state.cross.y;
        ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#173a37'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke();
        [[-30, 0, -12, 0], [12, 0, 30, 0], [0, -30, 0, -12], [0, 12, 0, 30]].forEach(l => {
          ctx.beginPath(); ctx.moveTo(x + l[0], y + l[1]); ctx.lineTo(x + l[2], y + l[3]); ctx.stroke();
        });
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#e63946'; ctx.fill();
      }
      ctx.restore();
      // panel label
      rr(o.x + 12, o.y + 12, 118, 30, 8, 'rgba(13,43,46,.78)');
      text(p === 0 ? 'ORIGINAL' : 'THE TWIN', o.x + 71, o.y + 28, 15, '#f7ead2', 'center', 800);
    }
    // magnifier loupe following the mouse
    if (state.magnifier && state.mouse.panel >= 0 && state.phase === 'playing') {
      const p = state.mouse.panel, o = PANELS[p];
      const mx = state.mouse.x, my = state.mouse.y, R = 98, zoom = 2.2;
      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#f7ead2'; ctx.fillRect(mx - R, my - R, R * 2, R * 2);
      ctx.drawImage(panelCanvas[p],
        state.mouse.px - R / zoom, state.mouse.py - R / zoom,
        (R * 2) / zoom, (R * 2) / zoom,
        mx - R, my - R, R * 2, R * 2);
      SCENES[state.scene].diffs.forEach((d, i) => {
        if (!state.found[state.scene][i]) return;
        ctx.beginPath();
        ctx.arc(mx + (d[0] - state.mouse.px) * zoom, my + (d[1] - state.mouse.py) * zoom,
                d[2] * zoom, 0, Math.PI * 2);
        ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4; ctx.stroke();
      });
      ctx.restore();
      ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2);
      ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.arc(mx, my, R + 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(23,58,55,.8)'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx + R * 0.72, my + R * 0.72);
      ctx.lineTo(mx + R * 0.72 + 34, my + R * 0.72 + 34);
      ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.stroke();
      text('2.2x', mx, my - R - 14, 15, '#ffd166', 'center', 800);
    }
    // particles
    state.particles.forEach(pt => {
      ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = pt.color; ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawFooter(now) {
    // scene tabs
    SCENES.forEach((s, i) => {
      const x = 24 + i * 52;
      const locked = i >= state.unlocked;
      buttons.push({ id: 'scene' + i, x: x, y: 668, w: 44, h: 38 });
      rr(x, 668, 44, 38, 9, i === state.scene ? '#e9c46a' : (locked ? '#122e30' : '#1d4542'));
      ctx.strokeStyle = 'rgba(255,240,200,.4)'; ctx.lineWidth = 1.3;
      rr(x, 668, 44, 38, 9, null); ctx.stroke();
      text(locked ? '🔒' : String(i + 1), x + 22, 688, 17,
           i === state.scene ? '#173a37' : '#f7ead2', 'center', 800);
    });
    button('hint', 252, 668, 128, 38, 'Hint (H) · ' + state.hintsLeft, false);
    button('mag', 392, 668, 168, 38, 'Magnifier (M)', state.magnifier);
    button('pause', 572, 668, 128, 38, state.phase === 'paused' ? 'Resume (P)' : 'Pause (P)', state.phase === 'paused');
    button('restart', 712, 668, 140, 38, 'Restart (R)', false);
    button('menu', 864, 668, 140, 38, 'Scenes', state.phase === 'menu');
    button('help', 1016, 668, 104, 38, 'Help (?)', state.help);
    button('mute', 1132, 668, 124, 38, audio.muted ? 'Unmute' : 'Mute', audio.muted);
    if (state.toast && now < state.toast.until) {
      ctx.font = '700 19px Georgia, serif';
      const w = ctx.measureText(state.toast.text).width + 44;
      rr(640 - w / 2, 616, w, 40, 12, 'rgba(13,43,46,.92)');
      ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 2;
      rr(640 - w / 2, 616, w, 40, 12, null); ctx.stroke();
      text(state.toast.text, 640, 637, 19, '#f7ead2', 'center', 700);
    }
  }

  function overlayCard(w, h) {
    ctx.fillStyle = 'rgba(6,24,27,.72)'; ctx.fillRect(0, 0, W, H);
    const x = 640 - w / 2, y = 360 - h / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 30;
    rr(x, y, w, h, 20, '#123a3f');
    ctx.restore();
    ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 3;
    rr(x, y, w, h, 20, null); ctx.stroke();
    return { x: x, y: y };
  }
  function stars(cx, y, n, size) {
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * (size * 2.4);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5;
        const rad = k % 2 ? size * 0.45 : size;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = i < n ? '#ffd166' : 'rgba(247,234,210,.22)';
      ctx.fill();
    }
  }

  function drawOverlays(now) {
    if (state.help) {
      const c = overlayCard(760, 520);
      text('How to play', 640, c.y + 48, 36, '#f7ead2', 'center', 800);
      const lines = [
        'Two pictures, ten differences. Click either picture to mark one —',
        'a red ring appears on both. A wrong click costs +5 seconds.',
        '',
        'Mouse ............ click a difference on either picture',
        'Arrow keys ....... move the crosshair (Shift = faster)',
        'Enter / Space .... mark at the crosshair',
        'H ................ hint: a pulsing ring (3 per scene, -50 pts)',
        'M ................ magnifier loupe follows the mouse',
        'P ................ pause        R .... restart scene',
        '1 - 4 ............ jump to an unlocked scene',
        '? ................ this help    Esc .. close / scene select',
        '',
        'Find differences quickly to build a combo: each chained find',
        'is worth 25 points more. Finish all four scenes for the',
        'full conservatory tour.'
      ];
      lines.forEach((l, i) => text(l, 640, c.y + 104 + i * 27, 19, '#d8ecec', 'center', 500));
      button('closeHelp', 560, c.y + 452, 160, 44, 'Close', false);
      return;
    }
    if (state.phase === 'paused') {
      const c = overlayCard(440, 300);
      text('Paused', 640, c.y + 66, 42, '#f7ead2', 'center', 800);
      text(SCENES[state.scene].name + ' · ' + remaining() + ' remaining',
           640, c.y + 116, 19, '#a8dadc', 'center', 500);
      button('resume', 520, c.y + 152, 240, 48, 'Resume (P)', false);
      button('restart', 520, c.y + 214, 240, 48, 'Restart scene (R)', false);
      return;
    }
    if (state.phase === 'menu') {
      const c = overlayCard(1080, 560);
      text('The Twin Glass Conservatory', 640, c.y + 52, 40, '#f7ead2', 'center', 800);
      text('Four pictures, each with a near-identical twin. Find all ten differences in every scene.',
           640, c.y + 92, 18, '#a8dadc', 'center', 500);
      SCENES.forEach((s, i) => {
        const x = c.x + 36 + i * 258, y = c.y + 126;
        const locked = i >= state.unlocked;
        buttons.push({ id: 'scene' + i, x: x, y: y, w: 240, h: 300 });
        rr(x, y, 240, 300, 14, locked ? '#0d2b2e' : '#1d4542');
        ctx.strokeStyle = i === state.scene ? '#ffd166' : 'rgba(255,240,200,.35)';
        ctx.lineWidth = i === state.scene ? 3.4 : 1.6;
        rr(x, y, 240, 300, 14, null); ctx.stroke();
        if (!state.thumbs) {
          state.thumbs = SCENES.map((_, j) => {
            const cv = document.createElement('canvas');
            cv.width = PANEL_W; cv.height = PANEL_H;
            window.TwinArt.drawScene(cv.getContext('2d'), j, 0);
            return cv;
          });
        }
        const thumb = state.thumbs[i];
        ctx.save();
        ctx.beginPath(); rr(x + 10, y + 10, 220, 198, 9, null); ctx.clip();
        ctx.drawImage(thumb, x + 10, y + 10, 220, 198);
        if (locked) { ctx.fillStyle = 'rgba(6,24,27,.62)'; ctx.fillRect(x + 10, y + 10, 220, 198); }
        ctx.restore();
        if (locked) text('🔒', x + 120, y + 108, 44, '#f7ead2', 'center', 700);
        text((i + 1) + '. ' + s.name, x + 120, y + 234, 17, '#f7ead2', 'center', 700);
        text(s.subtitle, x + 120, y + 260, 14, '#a8dadc', 'center', 500);
        if (state.results[i]) stars(x + 120, y + 284, state.results[i].stars, 11);
        else text(locked ? 'Finish the previous scene' : '10 differences', x + 120, y + 284, 14, '#e9c46a', 'center', 600);
      });
      text('Click a scene, or press 1-4.   H hint · M magnifier · P pause · R restart · ? help',
           640, c.y + 472, 17, '#d8ecec', 'center', 500);
      button('closeMenu', 560, c.y + 494, 160, 44, 'Back', false);
      return;
    }
    if (state.phase === 'complete' || state.phase === 'final') {
      const final = state.phase === 'final';
      const c = overlayCard(final ? 760 : 620, final ? 560 : 440);
      text(final ? 'The Full Tour Complete!' : 'Scene Complete!',
           640, c.y + 56, 40, '#f7ead2', 'center', 800);
      if (!final) {
        const res = state.results[state.scene];
        stars(640, c.y + 118, res.stars, 26);
        text(SCENES[state.scene].name, 640, c.y + 168, 24, '#ffd166', 'center', 700);
        text('Time ' + fmtTime(res.time) + '    Mistakes ' + res.mistakes +
             '    Scene score ' + res.score,
             640, c.y + 208, 20, '#d8ecec', 'center', 600);
        text('Total score ' + state.score + ' — next: ' + SCENES[state.scene + 1].name,
             640, c.y + 244, 19, '#a8dadc', 'center', 500);
        button('next', 470, c.y + 282, 340, 54, 'Next scene (Enter)', false);
        button('menu', 470, c.y + 350, 340, 48, 'Scene select', false);
      } else {
        text('Every twin in the conservatory, unmasked.', 640, c.y + 104, 20, '#a8dadc', 'center', 500);
        let totalStars = 0;
        SCENES.forEach((s, i) => {
          const res = state.results[i] || { score: 0, time: 0, mistakes: 0, stars: 0 };
          totalStars += res.stars;
          const y = c.y + 152 + i * 62;
          text((i + 1) + '. ' + s.name, c.x + 70, y, 20, '#f7ead2', 'left', 700);
          text(fmtTime(res.time) + ' · ' + res.mistakes + ' mistakes · ' + res.score + ' pts',
               c.x + 70, y + 27, 16, '#a8dadc', 'left', 500);
          stars(c.x + 640, y + 8, res.stars, 15);
        });
        text('TOTAL  ' + state.score + ' points   ·   ' + totalStars + ' / 12 stars',
             640, c.y + 428, 27, '#ffd166', 'center', 800);
        button('again', 470, c.y + 462, 340, 54, 'Play again (Enter)', false);
      }
    }
  }

  function draw(now) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#123a3f'); g.addColorStop(1, '#08191c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // faint leaf silhouettes in the frame corners
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#57a773';
    [[-30, 700, 0.7], [1310, 690, 2.2], [-24, 26, -0.5], [1306, 18, 2.9]].forEach(l => {
      ctx.save(); ctx.translate(l[0], l[1]); ctx.rotate(l[2]);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(70, -34, 150, 0);
      ctx.quadraticCurveTo(70, 34, 0, 0); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
    buttons.length = 0;
    drawHeader(now);
    drawPanels(now);
    drawFooter(now);
    drawOverlays(now);
  }

  /* ---------------- input ---------------- */
  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * W,
      y: (e.clientY - rect.top) / rect.height * H
    };
  }
  function panelAt(x, y) {
    for (let p = 0; p < 2; p++) {
      const o = PANELS[p];
      if (x >= o.x && x <= o.x + PANEL_W && y >= o.y && y <= o.y + PANEL_H) {
        return { panel: p, px: x - o.x, py: y - o.y };
      }
    }
    return null;
  }
  function pressButton(id) {
    audio.unlock(); audio.click();
    if (id === 'hint') useHint();
    else if (id === 'mag') { state.magnifier = !state.magnifier; toast(state.magnifier ? 'Magnifier on — move the mouse over a picture' : 'Magnifier off'); }
    else if (id === 'pause' || id === 'resume') togglePause();
    else if (id === 'restart') startScene(state.scene, state.results.length > 0);
    else if (id === 'menu') { state.beforeMenu = state.phase; state.phase = 'menu'; }
    else if (id === 'closeMenu') state.phase = state.beforeMenu || 'playing';
    else if (id === 'help') state.help = true;
    else if (id === 'closeHelp') state.help = false;
    else if (id === 'mute') toast(audio.toggleMute() ? 'Sound off' : 'Sound on');
    else if (id === 'next') startScene(state.scene + 1, true);
    else if (id === 'again') { state.results = []; startScene(0, false); }
    else if (id.indexOf('scene') === 0) {
      const i = parseInt(id.slice(5), 10);
      if (i < state.unlocked) startScene(i, state.results.length > 0);
      else toast('Locked — finish the previous scene first');
    }
  }
  function togglePause() {
    if (state.phase === 'playing') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'playing';
  }

  canvas.addEventListener('mousemove', e => {
    const p = toGame(e);
    state.mouse.x = p.x; state.mouse.y = p.y;
    const hit = panelAt(p.x, p.y);
    if (hit) { state.mouse.panel = hit.panel; state.mouse.px = hit.px; state.mouse.py = hit.py; }
    else state.mouse.panel = -1;
  });
  canvas.addEventListener('mousedown', e => {
    audio.unlock();
    const p = toGame(e);
    // topmost button first (overlays push theirs last)
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        pressButton(b.id);
        return;
      }
    }
    const hit = panelAt(p.x, p.y);
    if (hit) {
      state.cross.active = false;
      markAt(hit.px, hit.py, hit.panel);
    }
  });

  window.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(k) >= 0) e.preventDefault();
    audio.unlock();
    if (state.help) {
      if (k === 'Escape' || k === '?' || k === 'Enter') state.help = false;
      return;
    }
    if (k === '?') { state.help = true; return; }
    if (k === 'Escape') {
      if (state.phase === 'menu') state.phase = state.beforeMenu || 'playing';
      else if (state.phase === 'playing' || state.phase === 'paused') {
        state.beforeMenu = state.phase; state.phase = 'menu';
      }
      return;
    }
    if (k >= '1' && k <= '4') {
      const i = parseInt(k, 10) - 1;
      if (i < state.unlocked) startScene(i, state.results.length > 0);
      else toast('Locked — finish the previous scene first');
      return;
    }
    const lower = k.toLowerCase();
    if (lower === 'h') { useHint(); return; }
    if (lower === 'm') { pressButton('mag'); return; }
    if (lower === 'p') { togglePause(); return; }
    if (lower === 'r') { startScene(state.scene, state.results.length > 0); return; }
    if (k === 'Enter' || k === ' ') {
      if (state.phase === 'complete') { startScene(state.scene + 1, true); return; }
      if (state.phase === 'final') { state.results = []; startScene(0, false); return; }
      if (state.phase === 'playing' && state.cross.active) {
        markAt(state.cross.x, state.cross.y, 0);
      }
      return;
    }
    const step = e.shiftKey ? 42 : 14;
    let moved = true;
    if (k === 'ArrowLeft') state.cross.x -= step;
    else if (k === 'ArrowRight') state.cross.x += step;
    else if (k === 'ArrowUp') state.cross.y -= step;
    else if (k === 'ArrowDown') state.cross.y += step;
    else moved = false;
    if (moved && state.phase === 'playing') {
      state.cross.active = true;
      state.cross.x = Math.max(8, Math.min(PANEL_W - 8, state.cross.x));
      state.cross.y = Math.max(8, Math.min(PANEL_H - 8, state.cross.y));
    }
  });

  /* ---------------- main loop ---------------- */
  function frame(now) {
    const dt = Math.min(0.1, (now - state.lastTick) / 1000);
    state.lastTick = now;
    if (state.phase === 'playing' && !state.help) state.elapsed += dt;
    state.particles = state.particles.filter(pt => {
      pt.t += dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt;
      return pt.t < pt.life;
    });
    draw(now);
    window.requestAnimationFrame(frame);
  }

  startScene(0, false);
  window.requestAnimationFrame(frame);

  // Small hook so automated screenshot/self-test scripts can drive the
  // real game logic and read real state.
  window.__twin = {
    state: state,
    panels: PANELS,
    diffs: function () { return SCENES[state.scene].diffs; },
    remaining: remaining,
    markAt: markAt,
    startScene: startScene,
    useHint: useHint,
    debugMark: function (n) {
      let marked = 0;
      SCENES[state.scene].diffs.forEach((d, i) => {
        if (marked < n && !state.found[state.scene][i]) {
          if (markAt(d[0], d[1], marked % 2)) marked++;
        }
      });
      return marked;
    }
  };
})();
