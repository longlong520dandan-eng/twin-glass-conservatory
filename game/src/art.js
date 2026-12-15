'use strict';
/*
 * All artwork for The Twin Glass Conservatory, drawn procedurally with
 * Canvas 2D. drawScene(ctx, index, variant) paints one 600x540 panel:
 * variant 0 is the original picture, variant 1 is its near-identical
 * twin. The two differ only at the points listed in scenes.js.
 * Decorative scatter uses a seeded generator so both panels match.
 */
window.TwinArt = (function () {
  const W = 600, H = 540;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function grad(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }
  function circ(c, x, y, r, fill) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function ell(c, x, y, rx, ry, fill, rot) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function rr(c, x, y, w, h, r, fill) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function line(c, x0, y0, x1, y1, stroke, w) {
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
    c.strokeStyle = stroke; c.lineWidth = w || 2; c.lineCap = 'round'; c.stroke();
  }
  function poly(c, pts, fill) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function glow(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,220,150,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  function leaf(c, x, y, len, ang, color) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0);
    c.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0);
    c.fillStyle = color; c.fill();
    line(c, 2, 0, len - 3, 0, 'rgba(0,0,0,0.18)', 1.4);
    c.restore();
  }
  function flower(c, x, y, r, petal, center) {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      ell(c, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.55, r * 0.34, petal, a);
    }
    circ(c, x, y, r * 0.42, center);
  }
  function plant(c, x, y, s, pot, seed) {
    const r = rng(seed);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 1.9;
      leaf(c, x, y - 18 * s, (34 + r() * 30) * s, a, i % 2 ? '#2e7d4f' : '#3f9e63');
    }
    poly(c, [[x - 20 * s, y - 20 * s], [x + 20 * s, y - 20 * s], [x + 14 * s, y + 14 * s], [x - 14 * s, y + 14 * s]], pot);
    rr(c, x - 23 * s, y - 27 * s, 46 * s, 10 * s, 3 * s, pot);
    flower(c, x - 14 * s, y - 52 * s, 7 * s, '#f2a7c3', '#ffd166');
    flower(c, x + 16 * s, y - 64 * s, 6 * s, '#c3a6f2', '#fff3b0');
  }
  function cat(c, x, y, s, fur) {
    ell(c, x, y, 26 * s, 15 * s, fur);                       // body
    circ(c, x + 24 * s, y - 12 * s, 13 * s, fur);            // head
    poly(c, [[x + 14 * s, y - 22 * s], [x + 18 * s, y - 34 * s], [x + 24 * s, y - 23 * s]], fur);
    poly(c, [[x + 27 * s, y - 24 * s], [x + 34 * s, y - 33 * s], [x + 36 * s, y - 20 * s]], fur);
    c.beginPath();                                          // tail
    c.moveTo(x - 24 * s, y + 2 * s);
    c.quadraticCurveTo(x - 44 * s, y - 4 * s, x - 40 * s, y - 24 * s);
    c.strokeStyle = fur; c.lineWidth = 7 * s; c.lineCap = 'round'; c.stroke();
    circ(c, x + 28 * s, y - 14 * s, 2 * s, '#223');         // eye
    line(c, x + 34 * s, y - 8 * s, x + 44 * s, y - 10 * s, 'rgba(40,40,40,.5)', 1.2);
    line(c, x + 34 * s, y - 6 * s, x + 44 * s, y - 4 * s, 'rgba(40,40,40,.5)', 1.2);
    ell(c, x - 8 * s, y + 13 * s, 12 * s, 5 * s, fur);      // paws
    ell(c, x + 16 * s, y + 13 * s, 12 * s, 5 * s, fur);
  }
  function clockFace(c, x, y, r, hourAng, minAng) {
    circ(c, x, y, r + 5, '#7a4a21');
    circ(c, x, y, r, '#fdf6e3');
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      line(c, x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6),
              x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), '#5b4326', 2);
    }
    line(c, x, y, x + Math.cos(hourAng) * r * 0.55, y + Math.sin(hourAng) * r * 0.55, '#33302a', 4);
    line(c, x, y, x + Math.cos(minAng) * r * 0.82, y + Math.sin(minAng) * r * 0.82, '#33302a', 3);
    circ(c, x, y, 3.5, '#b23a48');
  }
  function hangingLamp(c, x, y, lit) {
    line(c, x, 0, x, y - 16, 'rgba(60,50,30,.65)', 2);
    poly(c, [[x - 20, y + 4], [x + 20, y + 4], [x + 9, y - 18], [x - 9, y - 18]], '#31572c');
    if (lit) { glow(c, x, y + 12, 52, 'rgba(255,214,130,.55)'); circ(c, x, y + 10, 9, '#ffe9a8'); }
    else circ(c, x, y + 10, 9, '#8d99ae');
  }
  function butterfly(c, x, y, wing) {
    ell(c, x - 14, y - 8, 15, 10, wing, -0.6);
    ell(c, x + 14, y - 8, 15, 10, wing, 0.6);
    ell(c, x - 11, y + 9, 11, 8, wing, 0.5);
    ell(c, x + 11, y + 9, 11, 8, wing, -0.5);
    circ(c, x - 15, y - 9, 3.4, '#fff8e7'); circ(c, x + 15, y - 9, 3.4, '#fff8e7');
    ell(c, x, y, 4, 14, '#3a2e2a');
    line(c, x, y - 13, x - 9, y - 24, '#3a2e2a', 1.6);
    line(c, x, y - 13, x + 9, y - 24, '#3a2e2a', 1.6);
  }
  function bird(c, x, y, body) {
    ell(c, x, y, 15, 10, body, -0.25);
    circ(c, x + 13, y - 8, 8, body);
    poly(c, [[x + 20, y - 9], [x + 30, y - 6], [x + 20, y - 3]], '#f4a261');
    poly(c, [[x - 13, y - 2], [x - 28, y - 10], [x - 24, y + 4]], body);
    ell(c, x - 1, y - 2, 9, 5.5, 'rgba(255,255,255,.45)', -0.4);
    circ(c, x + 15, y - 10, 1.8, '#1d3557');
    line(c, x + 2, y + 9, x + 2, y + 16, '#6b4f2a', 2);
    line(c, x + 9, y + 9, x + 9, y + 16, '#6b4f2a', 2);
  }
  function teapot(c, x, y, s, body) {
    ell(c, x, y, 24 * s, 17 * s, body);
    poly(c, [[x - 22 * s, y - 4 * s], [x - 38 * s, y - 14 * s], [x - 34 * s, y + 2 * s]], body);
    c.beginPath(); c.arc(x + 26 * s, y - 2 * s, 11 * s, -1.2, 1.2);
    c.strokeStyle = body; c.lineWidth = 5 * s; c.stroke();
    ell(c, x, y - 16 * s, 11 * s, 5 * s, body);
    circ(c, x, y - 21 * s, 4 * s, '#ffd166');
    flower(c, x - 4 * s, y + 1 * s, 6 * s, '#ffffff', '#ffd166');
  }
  function steam(c, x, y) {
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.lineCap = 'round';
    [-8, 4].forEach(dx => {
      c.beginPath(); c.moveTo(x + dx, y);
      c.bezierCurveTo(x + dx - 7, y - 14, x + dx + 7, y - 24, x + dx, y - 40);
      c.stroke();
    });
  }

  /* ---------------- Scene 1: The Glass Conservatory ---------------- */
  function conservatory(c, v) {
    c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#bfe8dd'], [0.55, '#e8f3d8'], [1, '#f7ead2']]);
    c.fillRect(0, 0, W, H);
    // distant garden through the glass
    const r = rng(11);
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = 210 + r() * 90, s = 26 + r() * 46;
      circ(c, x, y, s, i % 2 ? 'rgba(94,158,110,.5)' : 'rgba(64,130,92,.45)');
    }
    circ(c, 84, 70, 30, '#fff3b0'); glow(c, 84, 70, 90, 'rgba(255,240,170,.6)');
    // glass dome ribs
    c.strokeStyle = 'rgba(38,90,86,.55)'; c.lineWidth = 4;
    for (let i = -2; i <= 4; i++) {
      c.beginPath(); c.moveTo(300 + i * 130, 330);
      c.quadraticCurveTo(300 + i * 95, 40, 300 + i * 34, -30); c.stroke();
    }
    [58, 128, 205].forEach(y => {
      c.beginPath(); c.moveTo(0, y + 26);
      c.quadraticCurveTo(300, y - 34, 600, y + 26);
      c.strokeStyle = 'rgba(38,90,86,.4)'; c.lineWidth = 3; c.stroke();
    });
    // arched windows
    [70, 300, 500].forEach((x, i) => {
      c.beginPath();
      c.moveTo(x - 52, 330); c.lineTo(x - 52, 190);
      c.arc(x, 190, 52, Math.PI, 0); c.lineTo(x + 52, 330); c.closePath();
      c.fillStyle = 'rgba(214,242,235,.55)'; c.fill();
      c.strokeStyle = '#2f6f68'; c.lineWidth = 5; c.stroke();
      line(c, x, 140, x, 330, 'rgba(47,111,104,.7)', 3);
      line(c, x - 52, 238, x + 52, 238, 'rgba(47,111,104,.7)', 3);
      if (i === 2) rr(c, x - 58, 326, 116, 10, 4, '#8a5a33'); // sill
    });
    // floor tiles
    c.fillStyle = grad(c, 0, 330, 0, H, [[0, '#d9c39a'], [1, '#b98d5f']]);
    c.fillRect(0, 330, W, H - 330);
    c.strokeStyle = 'rgba(122,84,50,.45)'; c.lineWidth = 2;
    for (let i = 0; i <= 8; i++) line(c, i * 75, 330, i * 75 - 60 + i * 15, H, 'rgba(122,84,50,.45)', 2);
    [366, 408, 458, 512].forEach(y => line(c, 0, y, W, y, 'rgba(122,84,50,.45)', 2));
    // rug (difference: stripe colour)
    ell(c, 300, 508, 168, 30, '#7f4f6d');
    ell(c, 300, 508, 140, 23, v ? '#2a9d8f' : '#e76f51');
    ell(c, 300, 508, 104, 16, '#f4e3c1');
    flower(c, 238, 508, 8, '#e76f51', '#ffd166'); flower(c, 362, 508, 8, '#2a9d8f', '#ffd166');
    // fountain (difference: spray)
    ell(c, 300, 420, 86, 20, '#5e8c8a'); ell(c, 300, 412, 86, 20, '#8fc1bd');
    ell(c, 300, 410, 72, 15, '#bfe9f2');
    rr(c, 290, 348, 20, 58, 6, '#6fa8a4');
    ell(c, 300, 350, 38, 11, '#8fc1bd'); ell(c, 300, 347, 30, 8, '#bfe9f2');
    circ(c, 300, 330, 9, '#6fa8a4');
    if (!v) {
      c.strokeStyle = 'rgba(120,200,235,.9)'; c.lineWidth = 3.4; c.lineCap = 'round';
      [-52, -30, 0, 30, 52].forEach(dx => {
        c.beginPath(); c.moveTo(300, 326);
        c.quadraticCurveTo(300 + dx * 0.7, 282, 300 + dx * 1.35, 402); c.stroke();
      });
      const rr2 = rng(7);
      for (let i = 0; i < 22; i++) circ(c, 238 + rr2() * 124, 300 + rr2() * 104, 2.2, 'rgba(190,235,250,.95)');
    } else {
      line(c, 300, 338, 300, 402, 'rgba(120,200,235,.55)', 3);
    }
    // tall bloom (difference: colour) + companions
    line(c, 252, 428, 252, 312, '#2e7d4f', 5);
    leaf(c, 252, 392, 34, -0.5, '#3f9e63'); leaf(c, 252, 368, 30, Math.PI + 0.5, '#2e7d4f');
    flower(c, 252, 290, 24, v ? '#ef7aa8' : '#f6c945', '#8a5a2b');
    line(c, 216, 428, 216, 352, '#2e7d4f', 4); flower(c, 216, 340, 14, '#c3a6f2', '#fff3b0');
    line(c, 348, 430, 348, 360, '#2e7d4f', 4); flower(c, 348, 348, 13, '#f2a7c3', '#ffd166');
    // tea table (difference: teapot)
    ell(c, 182, 430, 58, 12, '#8a5a33'); rr(c, 176, 430, 12, 44, 4, '#6f4525');
    ell(c, 182, 478, 34, 8, '#6f4525');
    rr(c, 128, 414, 108, 8, 4, '#f7ead2');
    if (!v) teapot(c, 182, 400, 1, '#2a9d8f');
    [[140, 412], [222, 412]].forEach(p => {
      rr(c, p[0] - 10, p[1] - 8, 20, 13, 3, '#ffffff');
      ell(c, p[0], p[1] - 8, 10, 3.4, '#c98a4b');
    });
    // bench + cat (difference: cat)
    rr(c, 330, 438, 150, 14, 5, '#8a5a33');
    rr(c, 330, 398, 150, 12, 5, '#a06a3c'); rr(c, 330, 418, 150, 10, 5, '#a06a3c');
    [338, 462].forEach(x => rr(c, x, 452, 12, 34, 4, '#6f4525'));
    rr(c, 424, 420, 44, 20, 7, '#e76f51'); // cushion
    if (!v) cat(c, 368, 432, 1, '#e08a3c');
    // plants and pots (difference: pot colour at 92,468)
    plant(c, 92, 468, 1.25, v ? '#4361ee' : '#c1443c', 21);
    plant(c, 520, 472, 1.15, '#2a9d8f', 33);
    plant(c, 44, 402, 0.9, '#7f4f6d', 44);
    plant(c, 562, 398, 0.85, '#e9c46a', 55);
    plant(c, 150, 500, 0.8, '#31572c', 66);
    plant(c, 462, 502, 0.8, '#9d4edd', 77);
    // hanging lamps (difference: left lamp dark) + string lights
    hangingLamp(c, 148, 118, !v);
    hangingLamp(c, 300, 84, true);
    hangingLamp(c, 452, 118, true);
    const r3 = rng(99);
    c.strokeStyle = 'rgba(90,70,40,.5)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(20, 150); c.quadraticCurveTo(300, 216, 580, 150); c.stroke();
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, x = 20 + 560 * t, y = 150 + Math.sin(t * Math.PI) * 34;
      circ(c, x, y + 6, 4.6, ['#ffd166', '#ef7aa8', '#8ecae6'][i % 3]);
      if (r3() > 0.4) glow(c, x, y + 6, 16, 'rgba(255,220,150,.35)');
    }
    // clock (difference: time) and bird (difference: presence)
    clockFace(c, 516, 108, 27, v ? 2.4 : -1.15, v ? -0.5 : 0.9);
    if (!v) bird(c, 502, 306, '#4a90d9');
    bird(c, 70, 306, '#e76f51');
    // butterfly (difference: wing colour) + a small friend
    butterfly(c, 432, 148, v ? '#9d4edd' : '#f4842c');
    butterfly(c, 196, 196, '#4cc9f0');
    // watering can + books by the bench
    rr(c, 492, 452, 40, 30, 6, '#2a9d8f');
    poly(c, [[492, 462], [468, 446], [474, 438], [496, 452]], '#2a9d8f');
    c.beginPath(); c.arc(512, 450, 15, Math.PI, 0); c.strokeStyle = '#2a9d8f'; c.lineWidth = 5; c.stroke();
    rr(c, 286, 462, 34, 10, 2, '#b23a48'); rr(c, 290, 452, 30, 10, 2, '#4361ee');
  }

  /* ---------------- Scene 2: Harbour at Dusk ---------------- */
  function harbor(c, v) {
    c.fillStyle = grad(c, 0, 0, 0, 340, [[0, '#2b2d5c'], [0.45, '#7b4b94'], [0.78, '#e76f51'], [1, '#f4a261']]);
    c.fillRect(0, 0, W, 340);
    const r = rng(202);
    for (let i = 0; i < 60; i++) circ(c, r() * W, r() * 150, 1.4, 'rgba(255,255,255,.75)');
    // moon (difference: full vs crescent)
    glow(c, 540, 84, 62, 'rgba(255,244,200,.4)');
    circ(c, 540, 84, 24, '#fdf0c0');
    if (v) circ(c, 553, 76, 21, '#3a3568');
    else { circ(c, 532, 78, 4, '#ecd9a0'); circ(c, 548, 92, 3, '#ecd9a0'); }
    // low sun + clouds
    glow(c, 300, 322, 130, 'rgba(255,170,90,.65)');
    circ(c, 300, 326, 34, '#ffd9a0');
    [[120, 84, 1], [330, 60, 1.3], [452, 150, 0.9], [210, 140, 0.8]].forEach(cl => {
      ell(c, cl[0], cl[1], 52 * cl[2], 15 * cl[2], 'rgba(70,52,105,.75)');
      ell(c, cl[0] + 30 * cl[2], cl[1] + 8 * cl[2], 38 * cl[2], 12 * cl[2], 'rgba(96,64,120,.7)');
      ell(c, cl[0] - 34 * cl[2], cl[1] + 9 * cl[2], 34 * cl[2], 11 * cl[2], 'rgba(60,44,96,.7)');
    });
    // gulls (difference: one missing at 452,96)
    function gull(x, y, s) {
      c.strokeStyle = '#f8f4ec'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 16 * s, y);
      c.quadraticCurveTo(x - 6 * s, y - 10 * s, x, y);
      c.quadraticCurveTo(x + 6 * s, y - 10 * s, x + 16 * s, y); c.stroke();
    }
    gull(180, 108, 1); gull(238, 78, 0.8); gull(388, 128, 0.9);
    if (!v) gull(452, 96, 1.1);
    // distant headland + cottages (difference: lit window)
    poly(c, [[420, 340], [470, 262], [600, 252], [600, 340]], '#3d3468');
    [[492, 288], [520, 300], [552, 284]].forEach((h, i) => {
      rr(c, h[0] - 20, h[1] - 8, 40, 34, 2, ['#6d597a', '#7f6a8a', '#5f4f73'][i]);
      poly(c, [[h[0] - 24, h[1] - 8], [h[0], h[1] - 30], [h[0] + 24, h[1] - 8]], '#372f52');
      const lit = !(v && i === 1);
      rr(c, h[0] - 7, h[1] + 2, 14, 14, 2, lit ? '#ffd166' : '#2c2747');
      line(c, h[0], h[1] + 2, h[0], h[1] + 16, '#372f52', 2);
      if (lit) glow(c, h[0], h[1] + 9, 26, 'rgba(255,205,110,.45)');
    });
    // sea
    c.fillStyle = grad(c, 0, 330, 0, 470, [[0, '#e88a5a'], [0.25, '#7b5a8f'], [1, '#2e3a67']]);
    c.fillRect(0, 330, W, 140);
    const r2 = rng(303);
    for (let i = 0; i < 90; i++) {
      const x = r2() * W, y = 338 + r2() * 124, w = 12 + r2() * 34;
      const near = Math.abs(x - 300) < 70;
      line(c, x, y, x + w, y, near ? 'rgba(255,205,130,.8)' : 'rgba(200,205,255,.4)', 2.4);
    }
    // lighthouse (difference: band colour)
    poly(c, [[28, 356], [70, 318], [128, 322], [158, 356]], '#3a3358');
    poly(c, [[66, 322], [76, 196], [116, 196], [126, 322]], '#f4f1e8');
    const band = v ? '#2a9d8f' : '#d64550';
    poly(c, [[71, 286], [121, 286], [119, 258], [73, 258]], band);
    poly(c, [[75, 228], [117, 228], [116, 204], [76, 204]], band);
    rr(c, 88, 296, 16, 26, 7, '#372f52');
    rr(c, 70, 182, 52, 16, 3, '#372f52');
    rr(c, 80, 156, 32, 28, 3, '#ffd166'); glow(c, 96, 170, 58, 'rgba(255,220,140,.55)');
    poly(c, [[74, 156], [96, 132], [118, 156]], '#372f52');
    poly(c, [[112, 164], [268, 206], [268, 238], [112, 182]], 'rgba(255,230,160,.20)');
    // harbour flag (difference: colour)
    line(c, 196, 322, 196, 182, '#e8e2d4', 4);
    poly(c, [[196, 186], [240, 198], [196, 216]], v ? '#2a9d8f' : '#e63946');
    circ(c, 196, 180, 5, '#ffd166');
    // big sailboat (difference: sail emblem)
    poly(c, [[238, 392], [366, 392], [340, 420], [262, 420]], '#8a4b2f');
    rr(c, 238, 384, 128, 10, 4, '#a85f3a');
    line(c, 300, 388, 300, 222, '#5b3a24', 5);
    poly(c, [[306, 232], [306, 380], [362, 380]], '#fdf6e3');
    poly(c, [[294, 240], [294, 380], [244, 380]], '#f7ead2');
    if (!v) { circ(c, 322, 298, 17, '#f4842c'); circ(c, 322, 298, 10, '#ffd166'); }
    else {
      c.strokeStyle = '#2a7fbf'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(310, 306);
      c.quadraticCurveTo(320, 288, 330, 306); c.quadraticCurveTo(338, 320, 346, 308); c.stroke();
      c.beginPath(); c.moveTo(310, 324);
      c.quadraticCurveTo(322, 308, 334, 324); c.stroke();
    }
    poly(c, [[300, 222], [330, 230], [300, 240]], '#e63946');
    ell(c, 302, 428, 74, 7, 'rgba(255,205,150,.4)');
    // small boats
    [[452, 378, '#2a9d8f'], [158, 404, '#4361ee']].forEach(b => {
      poly(c, [[b[0] - 42, b[1]], [b[0] + 42, b[1]], [b[0] + 28, b[1] + 20], [b[0] - 28, b[1] + 20]], b[2]);
      line(c, b[0], b[1], b[0], b[1] - 58, '#5b3a24', 4);
      poly(c, [[b[0] + 4, b[1] - 54], [b[0] + 4, b[1] - 6], [b[0] + 34, b[1] - 6]], '#fdf6e3');
      ell(c, b[0], b[1] + 26, 44, 5, 'rgba(200,205,255,.35)');
    });
    // buoys
    [[96, 436], [540, 430]].forEach(p => {
      poly(c, [[p[0] - 12, p[1]], [p[0] + 12, p[1]], [p[0] + 6, p[1] - 22], [p[0] - 6, p[1] - 22]], '#e63946');
      rr(c, p[0] - 10, p[1] - 12, 20, 6, 2, '#ffffff');
      ell(c, p[0], p[1] + 4, 20, 4, 'rgba(200,205,255,.4)');
    });
    // dock foreground
    c.fillStyle = grad(c, 0, 462, 0, H, [[0, '#6f4a2f'], [1, '#4c3018']]);
    c.fillRect(0, 462, W, H - 462);
    c.strokeStyle = 'rgba(30,18,8,.6)'; c.lineWidth = 3;
    for (let x = 0; x <= W; x += 60) line(c, x, 462, x - 14, H, 'rgba(30,18,8,.6)', 3);
    line(c, 0, 492, W, 492, 'rgba(30,18,8,.5)', 2);
    // crates (difference: one missing)
    function crate(x, y, s) {
      rr(c, x, y, 52 * s, 42 * s, 3, '#a8743f');
      c.strokeStyle = '#6f4a24'; c.lineWidth = 3;
      c.strokeRect(x + 3, y + 3, 52 * s - 6, 42 * s - 6);
      line(c, x, y, x + 52 * s, y + 42 * s, '#6f4a24', 2.4);
      line(c, x + 52 * s, y, x, y + 42 * s, '#6f4a24', 2.4);
    }
    crate(84, 452, 1); crate(140, 452, 1);
    if (!v) crate(112, 412, 1);
    circ(c, 104, 446, 9, '#f4842c'); circ(c, 126, 444, 9, '#f6c945'); circ(c, 160, 446, 9, '#e63946');
    // barrels
    [[216, 478], [252, 484]].forEach(p => {
      ell(c, p[0], p[1] - 26, 20, 7, '#8a5a33');
      rr(c, p[0] - 20, p[1] - 26, 40, 44, 8, '#7a4a28');
      line(c, p[0] - 20, p[1] - 12, p[0] + 20, p[1] - 12, '#4c3018', 4);
      line(c, p[0] - 20, p[1] + 6, p[0] + 20, p[1] + 6, '#4c3018', 4);
    });
    // fish sign (difference: colour)
    line(c, 330, 500, 330, 428, '#5b3a24', 5);
    rr(c, 292, 424, 78, 52, 6, '#fdf6e3');
    c.strokeStyle = '#8a5a33'; c.lineWidth = 3; c.strokeRect(296, 428, 70, 44);
    const fish = v ? '#9d4edd' : '#2a9d8f';
    ell(c, 326, 450, 22, 11, fish);
    poly(c, [[346, 450], [362, 438], [362, 462]], fish);
    circ(c, 314, 446, 2.6, '#ffffff');
    // dock lantern (difference: lit vs out)
    line(c, 408, 502, 408, 408, '#2c2747', 6);
    poly(c, [[390, 408], [426, 408], [408, 388]], '#2c2747');
    rr(c, 394, 408, 28, 34, 4, v ? '#5a5570' : '#ffd166');
    if (!v) glow(c, 408, 425, 56, 'rgba(255,214,130,.55)');
    line(c, 408, 408, 408, 442, '#2c2747', 2.4);
    // rope coil (difference: presence)
    if (!v) {
      [24, 17, 10].forEach(rrad => {
        c.beginPath(); c.ellipse(470, 492, rrad + 12, rrad * 0.62, 0, 0, Math.PI * 2);
        c.strokeStyle = '#c9a86a'; c.lineWidth = 6; c.stroke();
      });
    }
    // net + anchor
    c.strokeStyle = 'rgba(220,220,200,.55)'; c.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      line(c, 516 + i * 14, 470, 530 + i * 14, 524, 'rgba(220,220,200,.55)', 1.6);
      line(c, 530 + i * 14, 470, 516 + i * 14, 524, 'rgba(220,220,200,.55)', 1.6);
    }
    circ(c, 56, 500, 7, '#9aa5b1');
    line(c, 56, 492, 56, 528, '#9aa5b1', 5);
    c.beginPath(); c.arc(56, 512, 18, 0.25, Math.PI - 0.25);
    c.strokeStyle = '#9aa5b1'; c.lineWidth = 5; c.stroke();
  }

  /* ---------------- Scene 3: The Observatory Library ---------------- */
  function observatory(c, v) {
    c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#3b2d4f'], [0.6, '#4a3358'], [1, '#33243f']]);
    c.fillRect(0, 0, W, H);
    // wall panels
    c.strokeStyle = 'rgba(255,215,170,.14)'; c.lineWidth = 2;
    for (let x = 30; x < W; x += 96) c.strokeRect(x, 24, 80, 400);
    // arched star window (difference: extra star)
    c.beginPath();
    c.moveTo(402, 268); c.lineTo(402, 118); c.arc(470, 118, 68, Math.PI, 0);
    c.lineTo(538, 268); c.closePath();
    c.fillStyle = grad(c, 0, 40, 0, 268, [[0, '#141b3d'], [1, '#2b3a6b']]); c.fill();
    c.save(); c.clip();
    const r = rng(404);
    for (let i = 0; i < 70; i++) circ(c, 404 + r() * 132, 46 + r() * 216, 1.5, 'rgba(255,255,255,.85)');
    circ(c, 506, 84, 15, '#fdf0c0'); circ(c, 514, 78, 13, '#1c2450');
    const stars = [[430, 150], [452, 118], [470, 120], [492, 146], [508, 182], [486, 206]];
    c.strokeStyle = 'rgba(255,240,190,.75)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(stars[0][0], stars[0][1]);
    stars.forEach(s => c.lineTo(s[0], s[1])); c.stroke();
    stars.forEach((s, i) => {
      if (i === 2 && v) { circ(c, s[0], s[1], 7, '#ffd166'); glow(c, s[0], s[1], 26, 'rgba(255,220,140,.7)'); }
      else circ(c, s[0], s[1], 3.6, '#fff3b0');
    });
    poly(c, [[402, 268], [448, 224], [492, 252], [538, 220], [538, 268]], '#10162e');
    c.restore();
    c.beginPath();
    c.moveTo(402, 268); c.lineTo(402, 118); c.arc(470, 118, 68, Math.PI, 0);
    c.lineTo(538, 268); c.closePath();
    c.strokeStyle = '#c9a86a'; c.lineWidth = 6; c.stroke();
    line(c, 470, 52, 470, 268, 'rgba(201,168,106,.8)', 3.4);
    line(c, 402, 182, 538, 182, 'rgba(201,168,106,.8)', 3.4);
    rr(c, 394, 266, 152, 12, 4, '#8a5a33');
    // owl on the sill (difference: presence)
    if (!v) {
      ell(c, 540, 250, 15, 19, '#8a5a33');
      circ(c, 534, 236, 7.5, '#f7ead2'); circ(c, 546, 236, 7.5, '#f7ead2');
      circ(c, 534, 236, 3, '#2b2118'); circ(c, 546, 236, 3, '#2b2118');
      poly(c, [[537, 242], [543, 242], [540, 247]], '#f4842c');
      poly(c, [[527, 224], [531, 214], [536, 223]], '#8a5a33');
      poly(c, [[544, 223], [550, 214], [553, 224]], '#8a5a33');
      ell(c, 540, 256, 8, 10, '#e8d3ae');
    }
    // bookcases
    function bookcase(x, y, w, h, seed, special) {
      rr(c, x - 6, y - 8, w + 12, h + 14, 5, '#5b3a24');
      rr(c, x, y, w, h, 3, '#3e2817');
      const r2 = rng(seed);
      const rows = 4, rowH = h / rows;
      const palette = ['#b23a48', '#2a9d8f', '#4361ee', '#e9c46a', '#9d4edd', '#e76f51', '#4cc9f0', '#7f4f6d'];
      let specialDone = false;
      for (let row = 0; row < rows; row++) {
        let bx = x + 8;
        const by = y + row * rowH;
        while (bx < x + w - 16) {
          const bw = 11 + r2() * 9, bh = rowH - 16 - r2() * 8;
          let col = palette[Math.floor(r2() * palette.length)];
          if (special && row === 1 && !specialDone && bx >= 100) {
            col = v ? '#e9c46a' : '#d90429'; bx = 108; specialDone = true;
          }
          rr(c, bx, by + rowH - 8 - bh, bw, bh, 2, col);
          line(c, bx + 2, by + rowH - 16 - bh + 8, bx + bw - 2, by + rowH - 16 - bh + 8, 'rgba(255,240,200,.65)', 2);
          bx += bw + 2.5;
        }
        rr(c, x + 2, by + rowH - 8, w - 4, 7, 2, '#6f4525');
      }
    }
    bookcase(34, 66, 176, 300, 505, true);    // difference book near 120,182
    rr(c, 108, 150, 19, 58, 2, v ? '#e9c46a' : '#d90429');
    line(c, 111, 160, 124, 160, 'rgba(255,240,200,.8)', 2.4);
    line(c, 111, 196, 124, 196, 'rgba(255,240,200,.8)', 2.4);
    bookcase(262, 66, 118, 300, 606, false);
    // ladder (difference: position)
    const lx = v ? 376 : 338;
    c.save(); c.translate(lx, 366); c.rotate(v ? -0.16 : -0.05);
    line(c, -16, 0, -16, -252, '#a8743f', 7); line(c, 16, 0, 16, -252, '#a8743f', 7);
    for (let i = 0; i < 7; i++) line(c, -16, -28 - i * 34, 16, -28 - i * 34, '#c98a4b', 6);
    c.restore();
    // clock (difference: time)
    clockFace(c, 300, 108, 26, v ? 0.6 : -2.2, v ? -1.4 : 1.9);
    // framed star chart
    rr(c, 222, 150, 34, 44, 3, '#c9a86a'); rr(c, 226, 154, 26, 36, 2, '#1c2450');
    const r3 = rng(707);
    for (let i = 0; i < 12; i++) circ(c, 229 + r3() * 20, 157 + r3() * 30, 1.4, '#fff3b0');
    circ(c, 239, 172, 6, '#e9c46a');
    // floor + rug
    c.fillStyle = grad(c, 0, 430, 0, H, [[0, '#5b3a24'], [1, '#3e2817']]);
    c.fillRect(0, 430, W, H - 430);
    c.strokeStyle = 'rgba(20,12,6,.55)'; c.lineWidth = 2.4;
    for (let x = 0; x <= W; x += 54) line(c, x, 430, x - 20, H, 'rgba(20,12,6,.55)', 2.4);
    ell(c, 300, 502, 196, 30, '#6d2e46'); ell(c, 300, 502, 168, 23, '#8a3b57');
    ell(c, 300, 502, 132, 16, '#c9a86a');
    flower(c, 300, 502, 9, '#e76f51', '#ffd166');
    // armchair (difference: cushion colour)
    rr(c, 96, 392, 108, 86, 18, '#5e548e');
    rr(c, 84, 430, 34, 58, 14, '#4a4178'); rr(c, 182, 430, 34, 58, 14, '#4a4178');
    rr(c, 112, 428, 76, 44, 12, v ? '#e76f51' : '#2a9d8f');
    rr(c, 124, 396, 52, 38, 10, '#7b6fb0');
    flower(c, 150, 414, 8, '#ffd166', '#e76f51');
    [104, 188].forEach(x => rr(c, x, 486, 12, 22, 4, '#3e2817'));
    // globe (difference: continent)
    line(c, 250, 452, 250, 404, '#8a5a33', 7);
    ell(c, 250, 458, 36, 9, '#6f4525');
    circ(c, 250, 360, 42, '#2a7fbf');
    c.save(); c.beginPath(); c.arc(250, 360, 42, 0, Math.PI * 2); c.clip();
    if (!v) {
      ell(c, 232, 344, 20, 14, '#57a773', 0.5); ell(c, 262, 380, 16, 20, '#57a773', -0.4);
      ell(c, 276, 338, 12, 9, '#8fce6e', 0.3);
    } else {
      ell(c, 268, 346, 21, 15, '#e9c46a', -0.5); ell(c, 230, 382, 15, 19, '#e9c46a', 0.4);
      ell(c, 222, 340, 11, 8, '#f4a261', -0.3);
    }
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.6;
    [-24, 0, 24].forEach(dy => { c.beginPath(); c.ellipse(250, 360 + dy, 42, 12, 0, 0, Math.PI); c.stroke(); });
    c.restore();
    c.beginPath(); c.ellipse(250, 360, 48, 42, 0.42, 0, Math.PI * 2);
    c.strokeStyle = '#c9a86a'; c.lineWidth = 4; c.stroke();
    // scroll table (difference: scroll count)
    ell(c, 220, 506, 52, 10, '#6f4525'); rr(c, 214, 490, 12, 18, 4, '#5b3a24');
    rr(c, 172, 482, 96, 10, 4, '#8a5a33');
    function scroll(x, y) {
      rr(c, x - 26, y - 8, 52, 15, 7, '#f7ead2');
      ell(c, x - 26, y, 5, 7.5, '#e8d3ae'); ell(c, x + 26, y, 5, 7.5, '#e8d3ae');
      line(c, x - 6, y - 8, x - 6, y + 7, '#b23a48', 4);
    }
    scroll(206, 474); scroll(238, 490);
    if (!v) scroll(200, 492);
    // telescope (difference: tilt)
    const ang = v ? -0.18 : -0.62;
    line(c, 420, 392, 392, 472, '#8a5a33', 7);
    line(c, 420, 392, 448, 472, '#8a5a33', 7);
    line(c, 420, 392, 420, 474, '#6f4525', 6);
    c.save(); c.translate(420, 372); c.rotate(ang);
    rr(c, -78, -15, 150, 30, 13, '#b07d3c');
    rr(c, 38, -18, 40, 36, 10, '#8a5a2b');
    rr(c, -96, -9, 24, 18, 7, '#6f4525');
    [ -46, 2, 44 ].forEach(x => rr(c, x, -17, 9, 34, 3, '#e9c46a'));
    circ(c, 78, 0, 13, '#bfe9f2');
    c.restore();
    circ(c, 420, 392, 10, '#c9a86a');
    // desk with candles (difference: flame) + books + ink
    rr(c, 472, 452, 112, 14, 4, '#6f4525');
    [482, 560].forEach(x => rr(c, x, 466, 12, 44, 4, '#5b3a24'));
    rr(c, 484, 430, 44, 12, 3, '#4361ee'); rr(c, 488, 418, 38, 12, 3, '#b23a48');
    circ(c, 556, 442, 9, '#2b2118'); ell(c, 556, 436, 9, 4, '#4361ee');
    [[512, 452], [532, 452]].forEach((p, i) => {
      rr(c, p[0] - 7, p[1] - 34 - i * 8, 14, 34 + i * 8, 4, '#fdf6e3');
      ell(c, p[0], p[1] + 2, 15, 5, '#c9a86a');
    });
    if (!v) {
      glow(c, 520, 408, 52, 'rgba(255,205,110,.6)');
      ell(c, 512, 408, 5.5, 11, '#ffb703'); ell(c, 532, 400, 5.5, 11, '#ffb703');
      ell(c, 512, 411, 2.6, 6, '#fff3b0'); ell(c, 532, 403, 2.6, 6, '#fff3b0');
    } else {
      line(c, 512, 418, 512, 410, '#555', 2); line(c, 532, 410, 532, 402, '#555', 2);
    }
    // hanging lamp + plant + cat-free corner stool
    hangingLamp(c, 150, 44, true);
    plant(c, 560, 502, 0.85, '#7f4f6d', 808);
    rr(c, 44, 478, 46, 12, 5, '#8a5a33');
    [50, 76].forEach(x => rr(c, x, 490, 9, 24, 3, '#6f4525'));
    flower(c, 67, 466, 10, '#ef7aa8', '#ffd166');
  }

  /* ---------------- Scene 4: Night Market Garden ---------------- */
  function market(c, v) {
    c.fillStyle = grad(c, 0, 0, 0, 420, [[0, '#191d42'], [0.6, '#2c2a5e'], [1, '#4a3568']]);
    c.fillRect(0, 0, W, 420);
    const r = rng(909);
    for (let i = 0; i < 80; i++) circ(c, r() * W, r() * 190, 1.5, 'rgba(255,255,255,.8)');
    circ(c, 556, 52, 20, '#fdf0c0'); circ(c, 565, 46, 17, '#22204e');
    // rooftops silhouette
    poly(c, [[0, 210], [70, 168], [150, 210], [230, 176], [330, 214], [420, 172], [510, 210], [600, 180], [600, 300], [0, 300]], '#232050');
    [[60, 226], [180, 238], [300, 230], [430, 240], [540, 228]].forEach(p => {
      rr(c, p[0], p[1], 16, 20, 2, '#ffd166'); glow(c, p[0] + 8, p[1] + 10, 24, 'rgba(255,205,110,.35)');
    });
    // string lanterns (difference: lantern colour + garland flower)
    function lanternString(y0, sag, seed) {
      c.strokeStyle = 'rgba(240,230,200,.55)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-6, y0); c.quadraticCurveTo(300, y0 + sag * 2, 606, y0); c.stroke();
      const r2 = rng(seed);
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, x = -6 + 612 * t;
        const y = y0 + Math.sin(t * Math.PI) * sag;
        const cols = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f4842c'];
        let col = cols[i % cols.length];
        if (y0 === 96 && i === 2) col = v ? '#06d6a0' : '#ef476f';      // at ~110,130
        line(c, x, y, x, y + 10, 'rgba(240,230,200,.7)', 2);
        ell(c, x, y + 26, 15, 17, col);
        ell(c, x, y + 26, 8, 17, 'rgba(255,255,255,.22)');
        glow(c, x, y + 26, 34, 'rgba(255,214,150,.28)');
        rr(c, x - 7, y + 8, 14, 5, 2, '#8a5a33');
        line(c, x, y + 43, x, y + 54, '#ffd166', 2.4);
        if (r2() > 0.5) flower(c, x + 26, y + 16, 6, '#f2a7c3', '#ffd166');
      }
    }
    lanternString(96, 30, 111);
    lanternString(150, 24, 222);
    // garland flower at 300,96 (difference: colour) on a leafy arch
    c.strokeStyle = '#2e7d4f'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(196, 150); c.quadraticCurveTo(300, 62, 404, 150); c.stroke();
    const r3 = rng(333);
    for (let i = 0; i < 16; i++) {
      const t = i / 15, x = 196 + 208 * t, y = 150 - Math.sin(t * Math.PI) * 72;
      leaf(c, x, y, 20, r3() * Math.PI * 2, i % 2 ? '#3f9e63' : '#2e7d4f');
    }
    flower(c, 300, 96, 17, v ? '#4cc9f0' : '#ef476f', '#ffd166');
    flower(c, 238, 112, 11, '#ffd166', '#e76f51');
    flower(c, 362, 112, 11, '#c3a6f2', '#fff3b0');
    // ground cobbles
    c.fillStyle = grad(c, 0, 416, 0, H, [[0, '#4a3b63'], [1, '#2e2444']]);
    c.fillRect(0, 416, W, H - 416);
    const r4 = rng(444);
    for (let i = 0; i < 46; i++) {
      ell(c, r4() * W, 428 + r4() * 104, 22 + r4() * 20, 8 + r4() * 6, 'rgba(255,235,200,.10)');
    }
    // stalls
    function stall(x, awnA, awnB) {
      rr(c, x, 300, 150, 128, 6, '#5b3a4a');
      rr(c, x + 8, 356, 134, 14, 4, '#8a5a33');
      [x + 6, x + 132].forEach(px => rr(c, px, 238, 12, 190, 5, '#6f4525'));
      for (let i = 0; i < 6; i++) {
        poly(c, [[x - 12 + i * 29, 252], [x + 17 + i * 29, 252], [x + 10 + i * 29, 212], [x - 5 + i * 29, 212]],
             i % 2 ? awnB : awnA);
      }
      for (let i = 0; i < 6; i++) ell(c, x + 2 + i * 29, 254, 15, 8, i % 2 ? awnB : awnA);
    }
    stall(18, '#4361ee', '#fdf6e3');
    stall(226, v ? '#2a9d8f' : '#e63946', '#fdf6e3');   // difference awning ~300,208
    stall(434, '#9d4edd', '#ffd166');
    // left stall: teapot + steam (difference: steam), cups, jars
    rr(c, 30, 330, 126, 10, 4, '#a8743f');
    teapot(c, 90, 316, 1.05, '#e76f51');
    if (!v) steam(c, 62, 292);
    [[128, 326], [148, 326]].forEach(p => {
      rr(c, p[0] - 9, p[1] - 7, 18, 12, 3, '#ffffff'); ell(c, p[0], p[1] - 7, 9, 3, '#7a4a28');
    });
    [44, 64, 124].forEach((x, i) => {
      rr(c, x, 372, 18, 26, 5, ['#ef476f', '#ffd166', '#06d6a0'][i]);
      rr(c, x + 2, 366, 14, 8, 3, '#8a5a33');
    });
    // centre stall goods: bread, cheese, flowers
    [258, 292, 326].forEach(x => { ell(c, x, 342, 17, 11, '#e0a458'); line(c, x - 8, 336, x + 8, 336, '#b97e35', 2.4); });
    poly(c, [[344, 356], [372, 356], [372, 330]], '#ffd166');
    circ(c, 362, 346, 4, '#e9b949'); circ(c, 354, 352, 3, '#e9b949');
    flower(c, 246, 322, 10, '#ef7aa8', '#ffd166'); flower(c, 360, 318, 10, '#4cc9f0', '#fff3b0');
    // right stall sign (difference: star vs moon)
    rr(c, 428, 148, 86, 62, 8, '#fdf6e3');
    c.strokeStyle = '#8a5a33'; c.lineWidth = 4; c.strokeRect(432, 152, 78, 54);
    if (!v) {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 11 : 24;
        const px = 470 + Math.cos(a) * rad, py = 180 + Math.sin(a) * rad;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.fillStyle = '#f4a261'; c.fill();
    } else {
      circ(c, 470, 180, 22, '#4361ee'); circ(c, 481, 172, 18, '#fdf6e3');
      circ(c, 452, 164, 3.4, '#ffd166'); circ(c, 492, 196, 3, '#ffd166');
    }
    // right stall goods: fabrics
    ['#ef476f', '#06d6a0', '#ffd166', '#4cc9f0'].forEach((col, i) => {
      rr(c, 452 + i * 30, 316, 26, 40, 5, col);
      line(c, 452 + i * 30, 330, 478 + i * 30, 330, 'rgba(255,255,255,.5)', 3);
    });
    // fruit crate (difference: oranges vs green apples)
    rr(c, 104, 404, 94, 46, 5, '#a8743f');
    c.strokeStyle = '#6f4a24'; c.lineWidth = 3; c.strokeRect(108, 408, 86, 38);
    const fruit = v ? '#8fce6e' : '#f4842c';
    [[126, 398], [150, 392], [174, 398], [138, 410], [162, 410]].forEach(p => {
      circ(c, p[0], p[1], 13, fruit);
      leaf(c, p[0], p[1] - 12, 12, -0.7, '#2e7d4f');
      circ(c, p[0] - 4, p[1] - 4, 3.4, 'rgba(255,255,255,.55)');
    });
    // jam jars (difference: count)
    rr(c, 196, 448, 84, 10, 4, '#8a5a33');
    const jars = v ? 3 : 4;
    for (let i = 0; i < jars; i++) {
      const x = 208 + i * 22;
      rr(c, x - 9, 420, 18, 28, 5, ['#d90429', '#f4842c', '#9d4edd', '#ef476f'][i]);
      rr(c, x - 10, 413, 20, 9, 3, '#ffd166');
      circ(c, x, 434, 5, 'rgba(255,255,255,.75)');
    }
    // umbrella (difference: open vs closed)
    line(c, 450, 478, 450, 392, '#e8e2d4', 5);
    if (!v) {
      c.beginPath(); c.moveTo(392, 402);
      c.quadraticCurveTo(450, 338, 508, 402);
      c.quadraticCurveTo(480, 386, 450, 402);
      c.quadraticCurveTo(420, 386, 392, 402);
      c.closePath(); c.fillStyle = '#e63946'; c.fill();
      poly(c, [[450, 352], [508, 402], [480, 390], [450, 402]], '#fdf6e3');
      poly(c, [[450, 352], [392, 402], [420, 390], [450, 402]], '#fdf6e3');
      circ(c, 450, 348, 5, '#ffd166');
    } else {
      poly(c, [[450, 356], [466, 440], [450, 452], [434, 440]], '#e63946');
      poly(c, [[450, 356], [458, 440], [450, 452]], '#fdf6e3');
      line(c, 434, 424, 466, 424, '#8a5a33', 5);
    }
    // balloons (difference: one missing)
    function balloon(x, y, col) {
      ell(c, x, y, 17, 21, col);
      ell(c, x - 6, y - 7, 5, 8, 'rgba(255,255,255,.5)', -0.4);
      poly(c, [[x - 4, y + 20], [x + 4, y + 20], [x, y + 27]], col);
      c.strokeStyle = 'rgba(240,230,200,.8)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(x, y + 27);
      c.quadraticCurveTo(x + 8, y + 52, x - 4, y + 78); c.stroke();
    }
    balloon(566, 330, '#4cc9f0');
    balloon(544, 356, '#ffd166');
    if (!v) balloon(530, 300, '#ef476f');
    // shoppers (identical silhouettes with hats)
    function shopper(x, y, coat, hat) {
      circ(c, x, y - 52, 13, '#f2c09a');
      ell(c, x, y - 62, 20, 6, hat); rr(c, x - 11, y - 76, 22, 15, 6, hat);
      poly(c, [[x - 17, y + 34], [x - 12, y - 38], [x + 12, y - 38], [x + 17, y + 34]], coat);
      rr(c, x + 14, y - 18, 20, 26, 5, '#e9c46a');
      line(c, x + 12, y - 30, x + 24, y - 16, coat, 8);
    }
    shopper(206, 470, '#2a9d8f', '#e76f51');
    shopper(404, 478, '#7b2cbf', '#ffd166');
    // cat (difference: presence) + plants + crates
    if (!v) cat(c, 332, 462, 0.95, '#4a4e69');
    plant(c, 52, 496, 0.9, '#e63946', 1212);
    plant(c, 556, 500, 0.85, '#2a9d8f', 1313);
    rr(c, 300, 486, 52, 38, 4, '#a8743f');
    c.strokeStyle = '#6f4a24'; c.lineWidth = 3; c.strokeRect(304, 490, 44, 30);
    circ(c, 316, 482, 10, '#ef476f'); circ(c, 338, 480, 10, '#ffd166');
  }

  const painters = [conservatory, harbor, observatory, market];
  return {
    width: W, height: H,
    drawScene: function (ctx, index, variant) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      painters[index](ctx, variant);
      ctx.restore();
    }
  };
})();
