// City Builder - 3D city view (own isometric 3D renderer, no libraries)
(function () {
  "use strict";
  let COLS = 40, ROWS = 25; const BLK = 5, GAP = 0.7, TW = 64, TH = 32;
  const wx = g => g + Math.floor(g / BLK) * GAP + GAP;
  let WW = 0, WH = 0; const XC = [], YC = [];
  function calcGrid(c, r) { COLS = c; ROWS = r; WW = COLS + (COLS / BLK) * GAP + GAP; WH = ROWS + (ROWS / BLK) * GAP + GAP; XC.length = 0; YC.length = 0; for (let k = 0; k <= COLS / BLK; k++) XC.push(k * (BLK + GAP) + GAP / 2); for (let k = 0; k <= ROWS / BLK; k++) YC.push(k * (BLK + GAP) + GAP / 2); }
  calcGrid(40, 25);
  function setGrid(c, r) { calcGrid(c, r); PEOPLE.length = 0; CARS.length = 0; needFit = true; }
  let A, cv, c, W = 600, H = 400, dpr = 1, rot = 0, zoom = 0.3, ox = 0, oy = 0, panX = 0, panY = 0, sel = -1, hov = -1, fitZ = 0.3, needFit = true, L = 1, night = 0, T = 0, hits = [];
  const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0); };
  const rgbCache = {}; function rgb(h) { let v = rgbCache[h]; if (!v) { const n = parseInt(h.slice(1), 16); v = rgbCache[h] = [n >> 16, (n >> 8) & 255, n & 255]; } return v; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let TINT = [1, 1, 1];
  function lit(h, f) { const v = rgb(h), k = f * L; return "rgb(" + clamp(Math.round(v[0] * k * TINT[0]), 0, 255) + "," + clamp(Math.round(v[1] * k * TINT[1]), 0, 255) + "," + clamp(Math.round(v[2] * k * TINT[2]), 0, 255) + ")"; }
  function mix(a, b, t) { const p = rgb(a), q = rgb(b); const h = n => ("0" + Math.round(n).toString(16)).slice(-2); return "#" + h(p[0] + (q[0] - p[0]) * t) + h(p[1] + (q[1] - p[1]) * t) + h(p[2] + (q[2] - p[2]) * t); }
  const R = (x, y) => { const dx = x - WW / 2, dy = y - WH / 2; return rot === 0 ? [dx, dy] : rot === 1 ? [-dy, dx] : rot === 2 ? [-dx, -dy] : [dy, -dx]; };
  const P = (rx, ry, z) => [(rx - ry) * TW / 2 * zoom + ox, (rx + ry) * TH / 2 * zoom + oy - z * zoom];
  function poly(pts, fill, stroke) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); } }
  const q4 = (a, b, cc, d, z0, z1) => [P(a[0], a[1], z0), P(b[0], b[1], z0), P(cc[0], cc[1], z1), P(d[0], d[1], z1)];

  // ----- 3D pieces (all in rotated coordinates) -----
  function windows(rx0, ry0, rx1, ry1, z0, z1, col) {
    if (zoom < 0.33 || z1 - z0 < 16) return; const fl = Math.max(1, Math.floor((z1 - z0 - 6) / 11));
    for (let side = 0; side < 2; side++) {
      const n = Math.max(1, Math.round((side ? rx1 - rx0 : ry1 - ry0) * 3.2));
      for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) {
        const u0 = (k + 0.22) / n, u1 = (k + 0.78) / n, v0 = z0 + 5 + f * 11, v1 = v0 + 6.5, on = night > 0.35 && ((k * 7 + f * 13 + side * 5) % 5 !== 0);
        let pts; if (side === 0) { const y0 = ry0 + (ry1 - ry0) * u0, y1 = ry0 + (ry1 - ry0) * u1; pts = [P(rx1, y0, v0), P(rx1, y1, v0), P(rx1, y1, v1), P(rx1, y0, v1)]; } else { const x0 = rx0 + (rx1 - rx0) * u0, x1 = rx0 + (rx1 - rx0) * u1; pts = [P(x0, ry1, v0), P(x1, ry1, v0), P(x1, ry1, v1), P(x0, ry1, v1)]; }
        poly(pts, on ? "#ffe9a0" : lit(col || "#9fc4e8", side ? 0.8 : 0.95));
      }
    }
  }
  function box(rx0, ry0, rx1, ry1, z0, z1, col, win) {
    poly([P(rx1, ry0, z0), P(rx1, ry1, z0), P(rx1, ry1, z1), P(rx1, ry0, z1)], lit(col, 0.86));
    poly([P(rx0, ry1, z0), P(rx1, ry1, z0), P(rx1, ry1, z1), P(rx0, ry1, z1)], lit(col, 0.68));
    poly([P(rx0, ry0, z1), P(rx1, ry0, z1), P(rx1, ry1, z1), P(rx0, ry1, z1)], lit(col, 1.12));
    if (win) windows(rx0, ry0, rx1, ry1, z0, z1, win === true ? null : win);
  }
  function ell(cx, cy, rxs, rys, fill) { c.beginPath(); c.ellipse(cx, cy, Math.max(.5, rxs), Math.max(.5, rys), 0, 0, 7); c.fillStyle = fill; c.fill(); }
  function cyl(cx, cy, r, z0, z1, col) {
    const a = P(cx, cy, z0), b = P(cx, cy, z1), rs = r * TW * 0.7071 * zoom, ys = r * TH * 0.7071 * zoom;
    c.beginPath(); c.moveTo(a[0] - rs, a[1]); c.lineTo(b[0] - rs, b[1]); c.lineTo(b[0] + rs, b[1]); c.lineTo(a[0] + rs, a[1]); c.ellipse(a[0], a[1], rs, ys, 0, 0, Math.PI); c.closePath();
    const g = c.createLinearGradient(a[0] - rs, 0, a[0] + rs, 0); g.addColorStop(0, lit(col, 0.7)); g.addColorStop(.45, lit(col, 1.05)); g.addColorStop(1, lit(col, 0.62)); c.fillStyle = g; c.fill();
    ell(b[0], b[1], rs, ys, lit(col, 1.12));
  }
  function cone(cx, cy, r, z0, z1, col, col2) {
    const a = P(cx, cy, z0), b = P(cx, cy, z1), rs = r * TW * 0.7071 * zoom, ys = r * TH * 0.7071 * zoom;
    c.beginPath(); c.moveTo(a[0] - rs, a[1]); c.lineTo(b[0], b[1]); c.lineTo(a[0] + rs, a[1]); c.ellipse(a[0], a[1], rs, ys, 0, 0, Math.PI); c.closePath(); c.fillStyle = lit(col, 0.9); c.fill();
    if (col2) { c.beginPath(); c.moveTo(a[0] + rs * .2, a[1] + ys * .98); c.lineTo(b[0], b[1]); c.lineTo(a[0] + rs * .75, a[1] + ys * .66); c.closePath(); c.fillStyle = lit(col2, 0.9); c.fill(); c.beginPath(); c.moveTo(a[0] - rs * .75, a[1] + ys * .66); c.lineTo(b[0], b[1]); c.lineTo(a[0] - rs * .2, a[1] + ys * .98); c.closePath(); c.fill(); }
  }
  function dome(cx, cy, r, z0, hgt, col, alpha) {
    const a = P(cx, cy, z0), rs = r * TW * 0.7071 * zoom, ys = r * TH * 0.7071 * zoom; c.globalAlpha = alpha || 1;
    c.beginPath(); c.ellipse(a[0], a[1], rs, hgt * zoom, 0, Math.PI, Math.PI * 2); c.ellipse(a[0], a[1], rs, ys, 0, 0, Math.PI); c.closePath();
    const g = c.createRadialGradient(a[0] - rs * .3, a[1] - hgt * zoom * .6, 1, a[0], a[1], rs); g.addColorStop(0, lit(col, 1.3)); g.addColorStop(1, lit(col, 0.7)); c.fillStyle = g; c.fill(); c.globalAlpha = 1;
  }
  function pyr(rx0, ry0, rx1, ry1, z, hgt, col) {
    const ap = P((rx0 + rx1) / 2, (ry0 + ry1) / 2, z + hgt), l = P(rx0, ry1, z), f = P(rx1, ry1, z), r = P(rx1, ry0, z), b = P(rx0, ry0, z);
    poly([l, f, ap], lit(col, 0.7)); poly([f, r, ap], lit(col, 0.95)); poly([b, r, ap], lit(col, 1.1), null);
  }
  function tree(cx, cy, s, col) {
    const a = P(cx, cy, 0), b = P(cx, cy, 9 * s), rr = 6 * s * zoom + 1; c.strokeStyle = lit("#6b4a2a", 0.9); c.lineWidth = Math.max(1, 1.8 * s * zoom); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    ell(a[0] + rr * .2, a[1], rr * .9, rr * .4, "rgba(0,0,0,.22)"); const m = P(cx, cy, 13 * s); const g = c.createRadialGradient(m[0] - rr * .3, m[1] - rr * .3, 1, m[0], m[1], rr * 1.2); g.addColorStop(0, lit(col || "#58b04a", 1.25)); g.addColorStop(1, lit(col || "#58b04a", 0.65)); c.beginPath(); c.arc(m[0], m[1], rr * 1.15, 0, 7); c.fillStyle = g; c.fill();
  }
  function palm(cx, cy, s) { const a = P(cx, cy, 0), b = P(cx + .02, cy, 16 * s); c.strokeStyle = lit("#8a6a3a", 1); c.lineWidth = Math.max(1, 1.6 * s * zoom); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + 3 * zoom, (a[1] + b[1]) / 2, b[0], b[1]); c.stroke(); c.strokeStyle = lit("#3fa04a", 1); c.lineWidth = Math.max(1, 2 * s * zoom); for (let i = 0; i < 5; i++) { const an = i * 1.26 + 0.3; c.beginPath(); c.moveTo(b[0], b[1]); c.quadraticCurveTo(b[0] + Math.cos(an) * 6 * s * zoom, b[1] - 4 * s * zoom, b[0] + Math.cos(an) * 10 * s * zoom, b[1] + 3 * s * zoom + Math.sin(an) * 2); c.stroke(); } }
  function smoke(cx, cy, z, n) { const a = P(cx, cy, z); for (let i = 0; i < 3; i++) { const ph = ((T * .35 + i / 3 + n * .13) % 1); ell(a[0] + ph * 10 * zoom, a[1] - ph * 30 * zoom, (3 + ph * 5) * zoom, (3 + ph * 5) * zoom, "rgba(210,210,215," + (0.5 - ph * 0.5) * (L > .6 ? 1 : .6) + ")"); } }
  function ground(rx0, ry0, rx1, ry1, col, z) { poly([P(rx0, ry0, z || 0), P(rx1, ry0, z || 0), P(rx1, ry1, z || 0), P(rx0, ry1, z || 0)], lit(col, 1)); }
  function shadow(rx0, ry0, rx1, ry1, h) { const o = Math.min(0.5, h / 120); poly([P(rx1, ry0, 0), P(rx1 + o * 1.2, ry0 + o * .3, 0), P(rx1 + o * 1.2, ry1 + o * .3, 0), P(rx1, ry1, 0), P(rx0, ry1, 0), P(rx0, ry1 + o * 1.2, 0), P(rx1, ry1 + o * 1.2, 0)], "rgba(0,0,0," + (0.2 * L).toFixed(2) + ")"); }
  function glow(cx, cy, z, r, col) { if (night < .3) return; const a = P(cx, cy, z), g = c.createRadialGradient(a[0], a[1], 1, a[0], a[1], r * zoom); g.addColorStop(0, col); g.addColorStop(1, "rgba(255,255,255,0)"); c.globalAlpha = Math.min(1, night * 1.3); c.fillStyle = g; c.beginPath(); c.arc(a[0], a[1], r * zoom, 0, 7); c.fill(); c.globalAlpha = 1; }

  // ----- one building -----
  const WALLS = ["#e8d5b5", "#d9a78a", "#c7d0d9", "#e6c78a", "#b8c9a3", "#cfa6c9"], ROOFS = ["#a83a2a", "#7a4a2a", "#3a5a8a", "#6a3a5a"];
  function building(it, s, gx, gy) {
    s = it.id * 31 + 5; const sd = hash(it.id * 7919 + 13), rr = n => ((hash(sd + n * 101) >>> 3) % 1000) / 1000, catk = A.CATS[it.ci].k, tv = catk === "nature" ? .25 : 1;
    TINT = [1 + (rr(1) - .5) * .5 * tv, 1 + (rr(2) - .5) * .5 * tv, 1 + (rr(3) - .5) * .5 * tv];
    const ax = .82 + rr(4) * .18, ay = .82 + rr(5) * .18;
    const cat = A.CATS[it.ci].k, i = it.i, j = i % 10, f = 0.56 + 0.36 * i / 49, m = (1 - f) / 2, x0 = wx(gx) + m + f * (1 - ax) / 2, y0 = wy(gy) + m + f * (1 - ay) / 2, a = R(x0, y0), b = R(x0 + f * ax, y0 + f * ay);
    const rx0 = Math.min(a[0], b[0]), rx1 = Math.max(a[0], b[0]), ry0 = Math.min(a[1], b[1]), ry1 = Math.max(a[1], b[1]), cx = (rx0 + rx1) / 2, cy = (ry0 + ry1) / 2, col = A.CATS[it.ci].col, wall = mix(col, "#aab0b8", 0.5);
    ground(rx0 - m, ry0 - m, rx1 + m, ry1 + m, "#7e8189", 0.2);
    let hh = 20;
    switch (cat) {
      case "housing": { hh = 11 + i * 3.3; const wc = WALLS[(hash(s)) % 6]; shadow(rx0, ry0, rx1, ry1, hh); if (i < 26) { box(rx0, ry0, rx1, ry1, 0, hh, wc, true); pyr(rx0 - .03, ry0 - .03, rx1 + .03, ry1 + .03, hh, 9 + i * .7, ROOFS[hash(s + 7) % 4]); } else { box(rx0, ry0, rx1, ry1, 0, hh, mix(wc, "#8a98aa", 0.5), "#9fc4e8"); box(rx0 + .06, ry0 + .06, rx1 - .06, ry1 - .06, hh, hh + 3, "#6a7280"); c.strokeStyle = lit("#bbb", 1); c.lineWidth = 1.2; const p0 = P(cx, cy, hh + 3), p1 = P(cx, cy, hh + 18); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); if (night > .3) glow(cx, cy, hh + 18, 18, "rgba(255,80,80,.8)"); } if (zoom > .4) { const d = [P(cx - .09, ry1, 0), P(cx + .09, ry1, 0), P(cx + .09, ry1, 8), P(cx - .09, ry1, 8)]; poly(d, lit("#4a3220", .9)); } break; }
      case "food": { hh = 9 + i * 1.3; shadow(rx0, ry0, rx1, ry1, hh); if (j < 3) { ground(rx0, ry0, rx1, ry1, "#6a8a3a", 0.6); for (let k = 0; k < 4; k++) { const yy = ry0 + (ry1 - ry0) * (k + .5) / 4; poly([P(rx0 + .05, yy - .04, 1), P(rx1 - .05, yy - .04, 1), P(rx1 - .05, yy + .04, 1), P(rx0 + .05, yy + .04, 1)], lit(k % 2 ? "#4aa13a" : "#d9b33a", 1)); } if (j > 0) { box(rx0 + .1, ry0 + .1, rx0 + .1 + (rx1 - rx0) * .4, ry0 + .1 + (ry1 - ry0) * .4, 0, 10 + j * 4, "#b5452f"); } } else { box(rx0, ry0, rx1, ry1, 0, hh, "#e0cfa0", true); pyr(rx0 - .02, ry0 - .02, rx1 + .02, ry1 + .02, hh, 8, "#b5452f"); if (j >= 6) cyl(rx1 + .02, ry0 + .1, .13, 0, hh + 8, "#cfd3d8"); } break; }
      case "water": { hh = 16 + i * 1.9; shadow(rx0, ry0, rx1, ry1, hh); const r = (rx1 - rx0) * .36; c.strokeStyle = lit("#555", 1); c.lineWidth = Math.max(1, 1.5 * zoom); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(d => { const p0 = P(cx + d[0] * r * .8, cy + d[1] * r * .8, 0), p1 = P(cx + d[0] * r * .8, cy + d[1] * r * .8, hh * .55); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }); cyl(cx, cy, r, hh * .5, hh, "#4a9ad8"); dome(cx, cy, r, hh, 8 + j, "#6ab4ee"); if (zoom > .5) { const p = P(cx + r, cy, hh * .78); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(p[0] - 4 * zoom, p[1] - 3 * zoom, 8 * zoom, 6 * zoom); } break; }
      case "power": { hh = 14 + i * 1.9; shadow(rx0, ry0, rx1, ry1, hh); if (j === 0) { for (let k = 0; k < 3; k++) { const yy = ry0 + (ry1 - ry0) * (k + .15) / 3; poly([P(rx0 + .06, yy, 5), P(rx1 - .06, yy, 5), P(rx1 - .06, yy + (ry1 - ry0) * .28, 11), P(rx0 + .06, yy + (ry1 - ry0) * .28, 11)], lit("#2a4f9a", 1.1), "rgba(180,210,255,.5)"); } } else if (j === 1) { const hub = P(cx, cy, hh + 20); cyl(cx, cy, .05, 0, hh + 20, "#eef2f6"); c.strokeStyle = lit("#f4f6fa", 1); c.lineWidth = Math.max(1.5, 2.4 * zoom); for (let k = 0; k < 3; k++) { const an = T * 2.2 + k * 2.094; c.beginPath(); c.moveTo(hub[0], hub[1]); c.lineTo(hub[0] + Math.cos(an) * (16 + i) * zoom, hub[1] + Math.sin(an) * (16 + i) * zoom); c.stroke(); } } else if (j === 2) { box(rx0, ry0, rx1, ry1, 0, 12, "#8a6a4a"); const p = P(rx1, cy, 12); ell(p[0], p[1], 8 * zoom, 8 * zoom, lit("#4a9ad8", 1)); } else if (j === 9) { box(rx0, ry0, rx1, ry1, 0, hh * .5, "#6a7a8a", "#9fe0ff"); dome(cx, cy, .22, hh * .5, 14, "#6ad4ff"); glow(cx, cy, hh * .5 + 6, 40, "rgba(106,212,255,.8)"); } else if (j === 8) { cyl(cx - (rx1 - rx0) * .22, cy, (rx1 - rx0) * .26, 0, hh + 6, "#c8ccd2"); cyl(cx + (rx1 - rx0) * .22, cy + .05, (rx1 - rx0) * .22, 0, hh, "#b8bcc4"); smoke(cx - (rx1 - rx0) * .22, cy, hh + 6, s); } else { box(rx0, ry0, rx1, ry1, 0, hh * .6, "#7a828e", true); cyl(cx - .1, cy, .09, hh * .6, hh + 6, "#555a64"); cyl(cx + .1, cy, .09, hh * .6, hh + 2, "#555a64"); smoke(cx - .1, cy, hh + 6, s); } break; }
      case "fun": { hh = 16 + i * 2; shadow(rx0, ry0, rx1, ry1, hh); if (j === 8) { cyl(cx, cy, .06, 0, 14 + i, "#bbb"); const hub = P(cx, cy, 14 + i), R2 = (16 + i * .9) * zoom; c.strokeStyle = lit("#ff6fb0", 1); c.lineWidth = Math.max(1.2, 2 * zoom); c.beginPath(); c.arc(hub[0], hub[1], R2, 0, 7); c.stroke(); for (let k = 0; k < 8; k++) { const an = T * .6 + k * .785; c.beginPath(); c.moveTo(hub[0], hub[1]); c.lineTo(hub[0] + Math.cos(an) * R2, hub[1] + Math.sin(an) * R2); c.stroke(); ell(hub[0] + Math.cos(an) * R2, hub[1] + Math.sin(an) * R2 + 3 * zoom, 3 * zoom + 1, 3 * zoom + 1, lit(["#ffd54f", "#4ab4ff", "#9bd94a", "#ff5a5a"][k % 4], 1)); } } else { const r = (rx1 - rx0) * .4; cyl(cx, cy, r, 0, hh * .55, j % 2 ? "#ff6fb0" : "#e8e0d0"); cone(cx, cy, r + .05, hh * .55, hh * 1.05, "#ffffff", j % 2 ? "#ff6fb0" : "#e8553c"); const fp = P(cx, cy, hh * 1.05), fe = P(cx, cy, hh * 1.05 + 10); c.strokeStyle = "#333"; c.lineWidth = 1; c.beginPath(); c.moveTo(fp[0], fp[1]); c.lineTo(fe[0], fe[1]); c.stroke(); poly([fe, [fe[0] + 7 * zoom, fe[1] + 2 * zoom], [fe[0], fe[1] + 4 * zoom]], "#ffd54f"); glow(cx, cy, hh * .4, 34, "rgba(255,110,180,.6)"); } break; }
      case "health": { hh = 12 + i * 2.4; shadow(rx0, ry0, rx1, ry1, hh); box(rx0, ry0, rx1, ry1, 0, hh, "#eef2f4", true); box(rx0 + .05, ry0 + .05, rx1 - .05, ry1 - .05, hh, hh + 2, "#cfd6da"); const u = (rx0 + rx1) / 2, p = (zz, d) => P(u + d, ry1, zz); if (zoom > .3) { const z = Math.max(8, hh * .55), t = Math.max(3.5, hh * .15); poly([p(z - t, -.04), p(z - t, .04), p(z + t, .04), p(z + t, -.04)], "#e03a3a"); poly([p(z - t * .4, -.11), p(z - t * .4, .11), p(z + t * .4, .11), p(z + t * .4, -.11)], "#e03a3a"); } break; }
      case "safety": { hh = 12 + i * 2.2; shadow(rx0, ry0, rx1, ry1, hh); box(rx0, ry0, rx1, ry1, 0, hh, "#3a5a9a", true); const fl = Math.floor(T * 3) % 2; box(cx - .12, cy - .05, cx + .12, cy + .05, hh, hh + 3, "#222"); ell(P(cx - .08, cy, hh + 4)[0], P(cx - .08, cy, hh + 4)[1], 3 * zoom + 1, 2 * zoom + 1, fl ? "#ff3a3a" : "#5a1a1a"); ell(P(cx + .08, cy, hh + 4)[0], P(cx + .08, cy, hh + 4)[1], 3 * zoom + 1, 2 * zoom + 1, fl ? "#3a3aff" : "#1a1a5a"); if (j >= 8) dome(cx, cy, (rx1 - rx0) * .6, hh, hh * .8, "#8ab4ff", .28); break; }
      case "nature": { shadow(rx0, ry0, rx1, ry1, 6); ground(rx0, ry0, rx1, ry1, "#3f8a3a", .5); if (j === 3 || j === 6 || j === 8) { c.save(); const p = P(cx, cy, .6); ell(p[0], p[1], (rx1 - rx0) * 0.32 * TW * zoom, (rx1 - rx0) * 0.32 * TH * zoom, lit("#4a9ad8", 1.05)); c.restore(); } const n = Math.min(14, 2 + Math.floor(i / 4)); for (let k = 0; k < n; k++) { const h2 = hash(s * 31 + k), px = rx0 + .08 + ((h2 % 100) / 100) * (rx1 - rx0 - .16), py = ry0 + .08 + (((h2 >> 8) % 100) / 100) * (ry1 - ry0 - .16); tree(px, py, .8 + ((h2 >> 16) % 5) / 10 + i / 120, ["#58b04a", "#3f9a4a", "#6cc05a", "#d98a3a"][(h2 >> 4) % 4]); } break; }
      case "transport": { hh = 3; ground(rx0, ry0, rx1, ry1, "#4a4d55", 1); for (let k = 1; k < 4; k++) { const xx = rx0 + (rx1 - rx0) * k / 4; poly([P(xx - .015, ry0 + .05, 1.2), P(xx + .015, ry0 + .05, 1.2), P(xx + .015, ry1 - .05, 1.2), P(xx - .015, ry1 - .05, 1.2)], lit("#e8e8e8", 1)); } if (j >= 5) { hh = 16 + i * .8; box(rx0 + .05, ry0 + .05, rx1 - .05, ry1 - .05, 0, hh, "#b4bcc8", true); box(rx0 - .02, ry0 - .02, rx1 + .02, ry1 + .02, hh, hh + 2.5, "#3a4a6a"); } else { const car = P(rx0 + ((T * .3 + s) % 1) * (rx1 - rx0), cy, 3); ell(car[0], car[1], 4 * zoom + 1, 2.4 * zoom + 1, lit(["#e8553c", "#4a8af0", "#f2c230"][s % 3], 1)); } break; }
      case "shops": { hh = 10 + i * 1.7; shadow(rx0, ry0, rx1, ry1, hh); box(rx0, ry0, rx1, ry1, 0, hh, mix("#ffb060", "#f4e8d0", .45), true); const aw = (u0, u1) => [P(rx0 + (rx1 - rx0) * u0, ry1, hh * .5), P(rx0 + (rx1 - rx0) * u1, ry1, hh * .5), P(rx0 + (rx1 - rx0) * u1, ry1 + .09, hh * .4), P(rx0 + (rx1 - rx0) * u0, ry1 + .09, hh * .4)]; for (let k = 0; k < 6; k++) poly(aw(k / 6, (k + 1) / 6), lit(k % 2 ? "#ffffff" : "#e8553c", .95)); box(cx - .12, cy - .03, cx + .12, cy + .03, hh, hh + 5, "#ffd54f"); break; }
      case "vacation": { hh = 10 + i * 2; shadow(rx0, ry0, rx1, ry1, hh); ground(rx0, ry0, rx1, ry1, "#e8d9a0", .5); const pw = (rx1 - rx0); poly([P(rx0 + pw * .55, ry0 + pw * .1, 1), P(rx1 - .04, ry0 + pw * .1, 1), P(rx1 - .04, ry0 + pw * .55, 1), P(rx0 + pw * .55, ry0 + pw * .55, 1)], lit("#4ac8ee", 1.1)); if (j === 0) { box(rx0 + .06, cy, cx + .02, ry1 - .06, 0, 12, "#e8c07a"); pyr(rx0 + .04, cy - .02, cx + .04, ry1 - .04, 12, 8, "#b5452f"); } else { box(rx0 + .04, cy - .1, cx + .08, ry1 - .04, 0, hh, "#f4f0e8", true); box(rx0 + .02, cy - .12, cx + .1, ry1 - .02, hh, hh + 2, "#2fbfc0"); } palm(rx0 + .1, ry0 + .12, .9); palm(rx1 - .1, ry1 - .12, 1); break; }
      case "education": { hh = 12 + i * 2.2; shadow(rx0, ry0, rx1, ry1, hh); box(rx0, ry0, rx1, ry1, 0, hh, "#b5654a", true); box(rx0 - .02, ry0 - .02, rx1 + .02, ry1 + .02, hh, hh + 2.5, "#e8dcc8"); for (let k = 0; k < 3; k++) cyl(rx0 + (rx1 - rx0) * (k + .5) / 3, ry1 + .06, .035, 0, hh * .8, "#f0ece0"); const fp = P(cx, cy, hh + 2.5), fe = P(cx, cy, hh + 20); c.strokeStyle = "#ddd"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(fp[0], fp[1]); c.lineTo(fe[0], fe[1]); c.stroke(); poly([fe, [fe[0] + 8 * zoom, fe[1] + 2.5 * zoom], [fe[0], fe[1] + 5 * zoom]], "#3a8af0"); break; }
      case "military": { hh = 8 + i * 1.1; shadow(rx0, ry0, rx1, ry1, hh); ground(rx0, ry0, rx1, ry1, "#6a6a52", .5); const k0 = .08; box(rx0 + k0, ry0 + k0, rx1 - k0, ry1 - k0, 0, hh, mix("#6f8f5a", "#4a5a3a", .35), true); box(rx0 + k0 - .02, ry0 + k0 - .02, rx1 - k0 + .02, ry1 - k0 + .02, hh, hh + 2, "#3f4a32"); const tw = 1 + Math.floor(i / 17); for (let k = 0; k < tw; k++) { const tx = rx0 + (rx1 - rx0) * (k + .5) / tw; box(tx - .07, ry0 + .02, tx + .07, ry0 + .16, hh + 2, hh + 11 + (i % 10), "#556644"); } const fx = rx1 - .1, fy = ry1 - .1, fb = P(fx, fy, hh + 2), ft = P(fx, fy, hh + 22); c.strokeStyle = lit("#ddd", 1); c.lineWidth = Math.max(1, 1.2 * zoom); c.beginPath(); c.moveTo(fb[0], fb[1]); c.lineTo(ft[0], ft[1]); c.stroke(); const wv = Math.sin(T * 4) * 1.5 * zoom; c.fillStyle = "#c0392b"; c.fillRect(ft[0], ft[1], 9 * zoom, 5 * zoom + wv); for (let k = 0; k < 6; k++) { const sx = rx0 + (rx1 - rx0) * (k + .5) / 6; box(sx - .04, ry1 + .0, sx + .04, ry1 + .08, 0, 3, "#b9a37a"); } break; }
      case "industry": { hh = 12 + i * 1.6; shadow(rx0, ry0, rx1, ry1, hh); box(rx0, ry0, rx1, ry1, 0, hh, "#6a6e78", true); const n = 1 + Math.floor(i / 17); for (let k = 0; k < n; k++) { const px = rx0 + (rx1 - rx0) * (k + .5) / n; cyl(px, cy - .05, .07, hh, hh + 14, "#8a4a3a"); smoke(px, cy - .05, hh + 14, s + k); } break; }
      default: { hh = 18 + i * 3; shadow(rx0, ry0, rx1, ry1, hh); const tiers = 3; for (let k = 0; k < tiers; k++) { const sh = k * (rx1 - rx0) * .17; box(rx0 + sh, ry0 + sh, rx1 - sh, ry1 - sh, k * hh / tiers, (k + 1) * hh / tiers, "#e8c24a", zoom > .5 ? "#fff0a0" : false); } cone(cx, cy, (rx1 - rx0) * .12, hh, hh + 14 + i * .6, "#ffd54f"); glow(cx, cy, hh + 8, 36, "rgba(255,213,79,.75)"); break; }
    }
    if (hh >= 9 && cat !== "nature" && cat !== "transport" && zoom > 0.2) {
      const ACC = ["#e8553c", "#f2c230", "#3c9be8", "#3cb371", "#a46bd8", "#ffffff", "#2fbfc4", "#ec7fb2"], acc = ACC[(sd >>> 5) % 8], pick3 = [(sd >>> 9) % 8, (sd >>> 12) % 8, (sd >>> 15) % 8];
      const has = k => pick3.indexOf(k) >= 0, W2 = rx1 - rx0, D2 = ry1 - ry0;
      if (has(0)) { const ax2 = rx0 + W2 * (.2 + rr(6) * .6), ay2 = ry0 + D2 * (.2 + rr(7) * .6); cyl(ax2, ay2, .012, hh, hh + 12 + rr(8) * 10, "#999"); const tp = P(ax2, ay2, hh + 12 + rr(8) * 10); ell(tp[0], tp[1], 1.6 * zoom + .6, 1.6 * zoom + .6, night > .3 ? "#ff4040" : "#cc3030"); }
      if (has(1)) { const tx = rx0 + W2 * .7, ty = ry0 + D2 * .3; cyl(tx, ty, .09, hh, hh + 8, mix("#8a6a4a", acc, .15)); }
      if (has(2)) { const z0 = hh * (.35 + rr(9) * .3); poly([P(rx1, ry0, z0), P(rx1, ry1, z0), P(rx1, ry1, z0 + 3.2), P(rx1, ry0, z0 + 3.2)], lit(acc, .9)); poly([P(rx0, ry1, z0), P(rx1, ry1, z0), P(rx1, ry1, z0 + 3.2), P(rx0, ry1, z0 + 3.2)], lit(acc, .7)); }
      if (has(3)) { for (let k = 0; k < 2; k++) { const ux = rx0 + W2 * (.15 + k * .4), uy = ry0 + D2 * (.55 - k * .2); box(ux, uy, ux + W2 * .18, uy + D2 * .18, hh, hh + 3, "#b8bec6"); } }
      if (has(4)) { const aw = W2 * .3, ad = D2 * .45; box(rx1, ry0 + D2 * .25, rx1 + aw, ry0 + D2 * .25 + ad, 0, hh * .4, mix(wall, acc, .25), zoom > .35); }
      if (has(5)) { const dx = rx0 + W2 * .3, dy = ry0 + D2 * .7, d0 = P(dx, dy, hh + 2), r0 = 5 * zoom + 1; ell(d0[0], d0[1] - 3 * zoom, r0, r0 * .8, lit("#e8ecf0", 1)); c.strokeStyle = lit("#888", 1); c.lineWidth = Math.max(1, zoom); c.beginPath(); c.moveTo(d0[0], d0[1]); c.lineTo(d0[0], d0[1] - 3 * zoom); c.stroke(); }
      if (has(6)) { const px = rx0 + W2 * .8, py = ry0 + D2 * .75; box(px, py, px + W2 * .1, py + D2 * .1, hh, hh + 7, "#7a6a60"); }
      if (has(7)) { const bx = rx0 + W2 * .12, by = ry1 - .02, b0 = P(bx, by, hh), b1 = P(bx, by, hh + 15); c.strokeStyle = lit("#ddd", 1); c.lineWidth = Math.max(1, zoom); c.beginPath(); c.moveTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.stroke(); c.fillStyle = lit(acc, 1); c.fillRect(b1[0], b1[1], 7 * zoom + 1, 4 * zoom + 1); }
    }
    TINT = [1, 1, 1];
    return hh;
  }
  const wy = wx;
  function forSale(rx0, ry0, rx1, ry1, s) {
    ground(rx0, ry0, rx1, ry1, "#7c6a48", .2); const hsh = hash(s * 17 + 3);
    if (hsh % 100 < 30) tree((rx0 + rx1) / 2 + .15, (ry0 + ry1) / 2 - .1, .7, "#7a9a4a");
    if (zoom < .28) return;
    c.strokeStyle = lit("#c8c0a8", 1); c.lineWidth = Math.max(1, 1.4 * zoom);
    const pts = [[rx0 + .04, ry0 + .04], [rx1 - .04, ry0 + .04], [rx1 - .04, ry1 - .04], [rx0 + .04, ry1 - .04]];
    c.beginPath(); pts.forEach((p, i) => { const a = P(p[0], p[1], 5); i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]); }); c.closePath(); c.stroke();
    c.beginPath(); pts.forEach((p, i) => { const a = P(p[0], p[1], 2); i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]); }); c.closePath(); c.stroke();
    pts.forEach(p => { const a = P(p[0], p[1], 0), b = P(p[0], p[1], 7); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
    const cx = (rx0 + rx1) / 2, cy = (ry0 + ry1) / 2, a = P(cx, cy, 0), b = P(cx, cy, 16); c.strokeStyle = lit("#6b4a2a", 1); c.lineWidth = Math.max(1.2, 2 * zoom); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    const w = 11 * zoom + 2; c.fillStyle = lit("#f4f0e8", 1); c.fillRect(b[0] - w, b[1] - 8 * zoom - 2, w * 2, 8 * zoom + 2); c.fillStyle = "#d33"; c.fillRect(b[0] - w, b[1] - 8 * zoom - 2, w * 2, 2 + 2 * zoom);
  }

  // ----- people and cars walk along the roads -----
  const PEOPLE = [], CARS = [], SKIN = ["#f1c9a5", "#e0a97c", "#c68642", "#8d5524", "#ffdbb4"], SHIRT = ["#4a8af0", "#e8553c", "#3cb371", "#f2c230", "#a46bd8", "#2fbfc4", "#ec7fb2", "#eeeeee"], HAIR = ["#2b1b10", "#5a3a1e", "#c9a227", "#111111", "#8a3a1a", "#bbbbbb"], CARC = ["#e8553c", "#4a8af0", "#f2c230", "#eeeeee", "#3cb371", "#222222", "#a46bd8"];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function nextNode(o) { const opts = []; if (o.i > 0) opts.push([o.i - 1, o.j]); if (o.i < XC.length - 1) opts.push([o.i + 1, o.j]); if (o.j > 0) opts.push([o.i, o.j - 1]); if (o.j < YC.length - 1) opts.push([o.i, o.j + 1]); let ch = opts.filter(p => !(p[0] === o.pi && p[1] === o.pj)); if (!ch.length) ch = opts; const n = pick(ch); o.pi = o.i; o.pj = o.j; o.ni = n[0]; o.nj = n[1]; o.t = 0; }
  function mk(speed) { const o = { i: Math.floor(Math.random() * XC.length), j: Math.floor(Math.random() * YC.length), t: 0, sp: speed * (0.8 + Math.random() * 0.4), side: Math.random() < .5 ? 1 : -1, ph: Math.random() * 6, pi: -1, pj: -1 }; nextNode(o); return o; }
  function pos(o, off) { const x0 = XC[o.i], y0 = YC[o.j], x1 = XC[o.ni], y1 = YC[o.nj], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1; o.dx = dx / len; o.dy = dy / len; return [x0 + dx * o.t + (-o.dy) * off * o.side, y0 + dy * o.t + o.dx * off * o.side]; }
  function move(o, dt) { o.t += o.sp * dt / ((o.ni !== o.i) ? (BLK + GAP) : (BLK + GAP)); o.ph += dt * o.sp * 3.2; if (o.t >= 1) { o.i = o.ni; o.j = o.nj; nextNode(o); } }
  function say(p) {
    const cal = A.calc(), cv2 = A.cov(), S = A.S();
    if (p.sol) return pick(["For the city!", "On guard!", "All is quiet.", "Ready to march!"]);
    if (cal.hunger > 20) return pick(["I am hungry!", "We need food!", "My tummy hurts."]);
    if (cv2.water < .6) return "We need water!"; if (cv2.power < .6) return "The lights went out!";
    if (cal.h < 40) return pick(["I am unhappy.", "This city is boring.", "I want to leave."]);
    if (S.hol > 0) return pick(["Holiday time!", "Off to the beach!", "Vacation!"]);
    if (A.hol() && Math.random() < .6) return "Happy " + A.hol() + "!";
    if (S.gov && cal.appr > 70) return pick(["I love our " + (S.gov === "monarchy" ? "king" : S.gov === "dictatorship" ? "leader" : "mayor") + "!", "Nice city!", "Great place to live!"]);
    return pick(["Going to work.", "Nice day.", "Off to the shop.", "Hello!", "Taking a walk.", "Meeting a friend."]);
  }
  function drawPerson(p, sc) {
    const q = pos(p, 0.2), a = P(...R(q[0], q[1]), 0), x = a[0], y = a[1], s = sc, sw = Math.sin(p.ph) * 2.4 * s, thin = A.calc().hunger > 30;
    ell(x + 1, y, 4 * s, 1.6 * s, "rgba(0,0,0," + (.28 * L).toFixed(2) + ")");
    c.lineCap = "round"; c.strokeStyle = lit("#2a2a3a", 1); c.lineWidth = Math.max(1, 2 * s); c.beginPath(); c.moveTo(x - 1.2 * s, y - 7 * s); c.lineTo(x - 1.2 * s + sw, y); c.moveTo(x + 1.2 * s, y - 7 * s); c.lineTo(x + 1.2 * s - sw, y); c.stroke();
    c.fillStyle = lit(p.sol ? "#c0392b" : p.shirt, 1); const tw = (thin ? 3.4 : 5.4) * s; c.fillRect(x - tw / 2, y - 15 * s, tw, 8.5 * s);
    c.strokeStyle = lit(p.skin, 1); c.lineWidth = Math.max(1, 1.6 * s); c.beginPath(); c.moveTo(x - tw / 2, y - 13.5 * s); c.lineTo(x - tw / 2 - 1.6 * s, y - 8.5 * s + sw * .5); c.moveTo(x + tw / 2, y - 13.5 * s); c.lineTo(x + tw / 2 + 1.6 * s, y - 8.5 * s - sw * .5); c.stroke();
    c.fillStyle = lit(p.skin, 1); c.beginPath(); c.arc(x, y - 18 * s, 3.2 * s, 0, 7); c.fill();
    if (p.sol) { c.fillStyle = lit("#555a62", 1); c.beginPath(); c.arc(x, y - 18.6 * s, 3.4 * s, Math.PI, 0); c.fill(); c.strokeStyle = lit("#ccc", 1); c.lineWidth = Math.max(1, 1.1 * s); c.beginPath(); c.moveTo(x + 5 * s, y - 8 * s); c.lineTo(x + 5 * s, y - 26 * s); c.stroke(); } else { c.fillStyle = lit(p.hair, 1); c.beginPath(); c.arc(x, y - 18.8 * s, 3.3 * s, Math.PI, 0); c.fill(); }
  }
  function drawCar(o) {
    const q = pos(o, 0.14), horiz = Math.abs(o.dx) > .5, rx = R(q[0], q[1]); const w = horiz ? .62 : .3, d = horiz ? .3 : .62; const a = R(q[0] - w / 2, q[1] - d / 2), b = R(q[0] + w / 2, q[1] + d / 2);
    const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
    const jm = A.calc().jam || 0, s0 = P(rx[0], rx[1], 0); ell(s0[0] + 2, s0[1] + 1, 9 * zoom + 1, 4 * zoom + .6, "rgba(0,0,0," + (.28 * L).toFixed(2) + ")");
    box(x0, y0, x1, y1, 2, 7, o.col); box(x0 + (x1 - x0) * .22, y0 + (y1 - y0) * .22, x1 - (x1 - x0) * .22, y1 - (y1 - y0) * .22, 7, 11, mix(o.col, "#9fc4e8", .45));
    const fw = R(q[0] + o.dx * .3, q[1] + o.dy * .3), bk = R(q[0] - o.dx * .3, q[1] - o.dy * .3), fp = P(fw[0], fw[1], 5), bp = P(bk[0], bk[1], 5);
    ell(fp[0], fp[1], 1.3 * zoom + .5, 1.1 * zoom + .4, night > .3 ? "#fff6c8" : "#e8e8e0"); ell(bp[0], bp[1], 1.4 * zoom + .5, 1.1 * zoom + .4, jm > .3 ? "#ff2a2a" : "#a02020");
    if (night > .3) { glow(fw[0], fw[1], 4, 20, "rgba(255,240,170,.8)"); if (jm > .3) glow(bk[0], bk[1], 4, 12, "rgba(255,40,40,.7)"); }
  }

  // ----- ground, roads, sky -----
  function sky() {
    const sun = Math.sin(((A.S().t % 360) / 360) * Math.PI * 2 - 1.2) * .5 + .5; night = clamp(1 - sun * 1.6, 0, 1); L = 0.5 + 0.5 * clamp(sun * 1.4, 0, 1);
    const g = c.createLinearGradient(0, 0, 0, H), top = mix("#07102a", "#5aa9ff", 1 - night), bot = mix("#1b2a50", "#cfe9ff", 1 - night); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (night > .2) { c.fillStyle = "rgba(255,255,255," + night * .8 + ")"; for (let k = 0; k < 60; k++) { const h = hash(k * 977); c.fillRect((h % 1000) / 1000 * W, ((h >> 10) % 1000) / 1000 * H * .5, 1.5, 1.5); } }
    const sx = W * (.15 + .7 * (((A.S().t % 360) / 360) % 1)), sy = H * .2; ell(sx, sy, 22, 22, night > .5 ? "rgba(235,240,255,.9)" : "rgba(255,244,190,.9)");
    c.fillStyle = "rgba(255,255,255," + (0.55 - night * .35) + ")"; for (let k = 0; k < 7; k++) { const cxp = ((k * 211 + T * (4 + k)) % (W + 300)) - 150, cyp = 30 + (k * 53) % (H * .4); ell(cxp, cyp, 60 + k * 6, 14 + k, c.fillStyle); ell(cxp + 30, cyp - 8, 38, 12, c.fillStyle); ell(cxp - 34, cyp - 4, 34, 11, c.fillStyle); }
  }
  function island() {
    const ex = rot % 2 ? WH / 2 : WW / 2, ey = rot % 2 ? WW / 2 : WH / 2, th = 34;
    poly([P(ex, -ey, 0), P(ex, ey, 0), P(ex, ey, -th), P(ex, -ey, -th)], lit("#6a4a30", .8)); poly([P(-ex, ey, 0), P(ex, ey, 0), P(ex, ey, -th), P(-ex, ey, -th)], lit("#5a3e28", .75));
    poly([P(ex, ey, -th), P(ex - 2, ey + 1, -th - 14), P(-ex + 2, ey + 1, -th - 8), P(-ex, ey, -th)], lit("#4a3220", .7));
    poly([P(-ex, -ey, 0), P(ex, -ey, 0), P(ex, ey, 0), P(-ex, ey, 0)], lit("#4a8f3e", 1));
  }
  function roads() {
    const road = "#3b3e46", walk = "#9ea3ad";
    for (let k = 0; k < YC.length; k++) { const y = YC[k]; quad(0, y - GAP / 2, WW, y + GAP / 2, walk, .3); quad(0, y - GAP * .36, WW, y + GAP * .36, road, .4); }
    for (let k = 0; k < XC.length; k++) { const x = XC[k]; quad(x - GAP / 2, 0, x + GAP / 2, WH, walk, .3); quad(x - GAP * .36, 0, x + GAP * .36, WH, road, .4); }
    for (let k = 0; k < YC.length; k++) for (let i = 0; i < XC.length - 1; i++) { const x0 = XC[i] + GAP, x1 = XC[i + 1] - GAP; for (let d = 0; d < 4; d++) { const a = x0 + (x1 - x0) * (d + .15) / 4, b = x0 + (x1 - x0) * (d + .6) / 4; quad(a, YC[k] - .02, b, YC[k] + .02, "#e8d36a", .5); } }
    for (let k = 0; k < XC.length; k++) for (let j = 0; j < YC.length - 1; j++) { const y0 = YC[j] + GAP, y1 = YC[j + 1] - GAP; for (let d = 0; d < 4; d++) { const a = y0 + (y1 - y0) * (d + .15) / 4, b = y0 + (y1 - y0) * (d + .6) / 4; quad(XC[k] - .02, a, XC[k] + .02, b, "#e8d36a", .5); } }
  }
  // zebra crossings and street lamps at every junction
  function junctions() {
    if (zoom < .3) return;
    for (let i = 0; i < XC.length; i++) for (let j = 0; j < YC.length; j++) {
      const x = XC[i], y = YC[j], a = R(x, y), s = P(a[0], a[1], 0); if (s[0] < -70 || s[0] > W + 70 || s[1] < -70 || s[1] > H + 110) continue;
      for (let k = 0; k < 4; k++) { const o = -.17 + k * .115; quad(x + .28, y + o, x + .44, y + o + .05, "#ececec", .55); quad(x - .44, y + o, x - .28, y + o + .05, "#ececec", .55); quad(x + o, y + .28, x + o + .05, y + .44, "#ececec", .55); quad(x + o, y - .44, x + o + .05, y - .28, "#ececec", .55); }
      const lr = R(x + .36, y + .36), b = P(lr[0], lr[1], 0), t = P(lr[0], lr[1], 17);
      c.strokeStyle = lit("#4a4e58", 1); c.lineWidth = Math.max(1, 1.5 * zoom); c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(t[0], t[1]); c.stroke(); ell(t[0], t[1], 2 * zoom + .8, 1.5 * zoom + .6, night > .3 ? "#fff3b0" : lit("#d8d8d0", 1)); glow(lr[0], lr[1], 17, 34, "rgba(255,225,150,.55)");
    }
  }
  function quad(x0, y0, x1, y1, col, z) { const a = R(x0, y0), b = R(x1, y1); ground(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), col, z); }

  // ----- frame -----
  let talkT = 0, lastT = 0, last = 0, bubbles = [];
  function ownBox() { const S = A.S(); let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let s = 0; s < ROWS * COLS; s++) if (S.own[s]) { const x = s % COLS, y = Math.floor(s / COLS); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < 0 ? [0, 0, 5, 5] : [x0, y0, x1 + 1, y1 + 1]; }
  function recenter() { if (mode === "all") { panX = 0; panY = 0; return; } const b = ownBox(), cxw = (wx(b[0]) + wx(b[2] - 1) + 1) / 2, cyw = (wy(b[1]) + wy(b[3] - 1) + 1) / 2, r = R(cxw, cyw); panX = -(r[0] - r[1]) * TW / 2 * zoom; panY = H * .5 - (r[0] + r[1]) * TH / 2 * zoom - H * .52 - 40 * zoom; }
  let mode = "own";
  function fitView() { const z1 = W / ((WW + WH) * TW / 2) * .96, z2 = H / ((WW + WH) * TH / 2 + 220) * .96; fitZ = Math.min(z1, z2); if (mode === "all") zoom = fitZ; else { const b = ownBox(), span = Math.max(b[2] - b[0], b[3] - b[1]) + 6; zoom = clamp(Math.min(W, H * 1.9) / (span * TW * .72), fitZ, 1.4); } recenter(); needFit = false; }
  function frame(now) {
    requestAnimationFrame(frame); if (now - last < 32) return; const dt = Math.min(.1, (now - last) / 1000); last = now; T += dt;
    const w = cv.clientWidth, h = cv.clientHeight; if (w < 10 || h < 10) return; dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); needFit = true; }
    W = w; H = h; c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); if (needFit) fitView();
    ox = W / 2 + panX; oy = H * .52 + panY + (WW + WH) * TH / 4 * zoom * 0 + 40 * zoom;
    const S = A.S(); sky(); island(); roads(); junctions(); hits = [];
    // population of walkers and cars (more cars and slower when there are traffic jams)
    const cal0 = A.calc(), jam = cal0.jam || 0, pol = cal0.pol || 0;
    const want = S.pop < 1 ? 0 : Math.min(300, Math.max(1, Math.round(Math.pow(S.pop, 0.34) * 3))), wantCars = S.pop < 16 ? 0 : Math.min(110, Math.round(want / 3.5 * (1 + jam * .8)));
    while (PEOPLE.length < want) PEOPLE.push(Object.assign(mk(.7), { skin: pick(SKIN), shirt: pick(SHIRT), hair: pick(HAIR), say: "", sayT: 0, sol: false })); while (PEOPLE.length > want) PEOPLE.pop();
    while (CARS.length < wantCars) CARS.push(Object.assign(mk(2.2), { col: pick(CARC) })); while (CARS.length > wantCars) CARS.pop();
    const solFrac = S.pop > 0 ? clamp(S.sol / Math.max(1, S.pop), 0, 1) : 0, nSol = Math.round(PEOPLE.length * Math.min(.5, solFrac * 5)); PEOPLE.forEach((p, i) => { p.sol = i < nSol; });
    PEOPLE.forEach(p => move(p, dt)); CARS.forEach(o => move(o, dt * (1 - .65 * jam)));
    talkT -= dt; if (talkT <= 0 && PEOPLE.length) { talkT = 2 + Math.random() * 2; const p = pick(PEOPLE); if (!p.sayT) { p.say = say(p); p.sayT = 3.4; } }
    // collect drawables
    const list = [];
    for (let s = 0; s < ROWS * COLS; s++) { const gx = s % COLS, gy = Math.floor(s / COLS), a = R(wx(gx) + .5, wy(gy) + .5), sx = ox + (a[0] - a[1]) * TW / 2 * zoom, sy = oy + (a[0] + a[1]) * TH / 2 * zoom; if (sx < -140 * zoom - 80 || sx > W + 140 * zoom + 80 || sy < -320 * zoom - 80 || sy > H + 140 * zoom + 80) continue; list.push({ d: a[0] + a[1], k: 0, s, gx, gy }); }
    PEOPLE.forEach(p => { const q = pos(p, .2), a = R(q[0], q[1]); list.push({ d: a[0] + a[1] + .12, k: 1, o: p }); });
    CARS.forEach(o => { const q = pos(o, .14), a = R(q[0], q[1]); list.push({ d: a[0] + a[1] + .1, k: 2, o }); });
    list.sort((p, q) => p.d - q.d);
    const sc = Math.max(zoom * 1.15, .42); bubbles = [];
    for (const e of list) {
      if (e.k === 1) { drawPerson(e.o, sc); if (e.o.sayT > 0) { e.o.sayT -= dt; const q = pos(e.o, .2), a = P(...R(q[0], q[1]), 0); bubbles.push({ x: a[0], y: a[1] - 28 * sc, t: e.o.say }); } continue; }
      if (e.k === 2) { drawCar(e.o); continue; }
      const id = S.slots[e.s], a = R(wx(e.gx), wy(e.gy)), b = R(wx(e.gx) + 1, wy(e.gy) + 1), rx0 = Math.min(a[0], b[0]), rx1 = Math.max(a[0], b[0]), ry0 = Math.min(a[1], b[1]), ry1 = Math.max(a[1], b[1]);
      let hgt = 0;
      if (id < 0 && !S.own[e.s]) forSale(rx0, ry0, rx1, ry1, e.s);
      else if (id < 0) { const hsh = hash(e.s * 13 + 5); ground(rx0, ry0, rx1, ry1, (e.gx + e.gy) % 2 ? "#4d9a40" : "#478f3b", .2); if (hsh % 100 < 38) tree((rx0 + rx1) / 2 + ((hsh >> 8) % 40 - 20) / 100, (ry0 + ry1) / 2 + ((hsh >> 14) % 40 - 20) / 100, .7 + (hsh >> 20) % 4 / 10, ["#58b04a", "#3f9a4a"][hsh % 2]); else if (hsh % 100 < 55) { const p = P((rx0 + rx1) / 2 + .15, (ry0 + ry1) / 2 - .1, 2); ell(p[0], p[1], 5 * zoom + 1, 3 * zoom + 1, lit("#3a8a30", 1)); } }
      else hgt = building(A.ITEMS[id], e.s, e.gx, e.gy);
      if (e.s === sel || e.s === hov) { poly([P(rx0, ry0, .5), P(rx1, ry0, .5), P(rx1, ry1, .5), P(rx0, ry1, .5)], null, e.s === sel ? "#ffffff" : "rgba(255,255,255,.6)"); c.lineWidth = e.s === sel ? 3 : 2; poly([P(rx0, ry0, .5), P(rx1, ry0, .5), P(rx1, ry1, .5), P(rx0, ry1, .5)], null, e.s === sel ? "#ffffff" : "rgba(255,255,255,.6)"); }
      const pa = P(rx0, ry1, 0), pb = P(rx1, ry0, 0), top = P((rx0 + rx1) / 2, (ry0 + ry1) / 2, hgt + 24 + (id >= 0 ? 8 : 0)), bot = P(rx1, ry1, 0), tp = P(rx0, ry0, 0);
      hits.push({ s: e.s, x0: pa[0], x1: pb[0], y0: Math.min(top[1], tp[1]), y1: bot[1], cx: (pa[0] + pb[0]) / 2, occ: id >= 0 });
    }
    // smog: brown haze that grows with pollution
    if (pol > .04) { const sg = c.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, "rgba(120,98,60," + (pol * .5).toFixed(2) + ")"); sg.addColorStop(1, "rgba(150,128,86," + (pol * .2).toFixed(2) + ")"); c.fillStyle = sg; c.fillRect(0, 0, W, H); }
    // rain now and then
    const rain = clamp((Math.sin(S.t / 83 + 1) - .7) * 3.3, 0, 1);
    if (rain > .02) { c.fillStyle = "rgba(50,65,95," + (rain * .2).toFixed(2) + ")"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(205,225,255,.45)"; c.lineWidth = 1; c.beginPath(); const nr = Math.round(150 * rain); for (let k = 0; k < nr; k++) { const h2 = hash(k * 131 + 7), rx = (h2 % 1000) / 1000 * (W + 40) - 20, ry = ((((h2 >> 10) % 1000) / 1000 * H) + T * (520 + k % 5 * 60)) % H; c.moveTo(rx, ry); c.lineTo(rx - 5, ry + 14); } c.stroke(); }
    // night light overlay
    if (night > .05) { c.fillStyle = "rgba(10,16,50," + (night * .28).toFixed(2) + ")"; c.fillRect(0, 0, W, H); }
    // confetti and sign on holidays
    const hn = A.hol(); if (hn) { for (let k = 0; k < 90; k++) { const h2 = hash(k * 7919), fx = (h2 % 1000) / 1000 * W + Math.sin(T * 2 + k) * 14, fy = (((h2 >> 10) % 1000) / 1000 * H + T * (40 + k % 30)) % H; c.fillStyle = ["#ff5a5a", "#ffd54f", "#4ab4ff", "#5fd4a0", "#ff6fb0", "#c58aff"][k % 6]; c.save(); c.translate(fx, fy); c.rotate(T * 3 + k); c.fillRect(-3, -2, 6, 4); c.restore(); } c.font = "bold 20px system-ui, sans-serif"; const tx = "Happy " + hn + "!", tw = c.measureText(tx).width + 28; c.fillStyle = "rgba(20,10,40,.7)"; c.beginPath(); if (c.roundRect) c.roundRect(W / 2 - tw / 2, 10, tw, 34, 12); else c.rect(W / 2 - tw / 2, 10, tw, 34); c.fill(); c.fillStyle = "#ffd54f"; c.fillText(tx, W / 2 - tw / 2 + 14, 34); }
    // speech bubbles
    c.font = "bold 12px system-ui, sans-serif"; bubbles.slice(0, 40).forEach(b => { const w2 = c.measureText(b.t).width + 12, bx = clamp(b.x - w2 / 2, 3, W - w2 - 3), by = b.y - 18; c.fillStyle = "rgba(255,255,255,.96)"; c.beginPath(); if (c.roundRect) c.roundRect(bx, by, w2, 18, 7); else c.rect(bx, by, w2, 18); c.fill(); c.beginPath(); c.moveTo(b.x - 4, by + 18); c.lineTo(b.x, by + 24); c.lineTo(b.x + 4, by + 18); c.fill(); c.fillStyle = "#14202e"; c.fillText(b.t, bx + 6, by + 13); });
  }
  function pickAt(mx, my) { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (mx >= h.x0 - 2 && mx <= h.x1 + 2 && my >= h.y0 && my <= h.y1) { if (h.occ) return h.s; const dx = Math.abs(mx - h.cx) / ((h.x1 - h.x0) / 2), dy = Math.abs(my - (h.y1 - (h.y1 - h.y0 - 32 * zoom) * 0 - (h.x1 - h.x0) / 4)) / ((h.x1 - h.x0) / 4); if (dx + dy <= 1.15) return h.s; } } return -1; }

  // ----- controls -----
  function init(api) {
    A = api; if (api.COLS) setGrid(api.COLS, api.ROWS); cv = api.cv; cv.style.touchAction = "none"; requestAnimationFrame(frame);
    let drag = null, moved = 0;
    cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, px: panX, py: panY }; moved = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy)); if (moved > 5) { panX = drag.px + dx; panY = drag.py + dy; } } else { const s = pickAt(e.clientX - r.left, e.clientY - r.top); if (s !== hov) { hov = s; A.onHover(s); } } });
    cv.addEventListener("pointerup", e => { const r = cv.getBoundingClientRect(); if (drag && moved <= 5) { A.onPick(pickAt(e.clientX - r.left, e.clientY - r.top)); } drag = null; });
    // two fingers: pinch to zoom
    const fingers = new Map(); let pinch = 0;
    const span = () => { const p = [...fingers.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
    cv.addEventListener("pointerdown", e => { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { pinch = span(); drag = null; } });
    cv.addEventListener("pointermove", e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2 && pinch > 0) { drag = null; const d = span(), p = [...fingers.values()]; zoomBy(d / pinch, { clientX: (p[0].x + p[1].x) / 2, clientY: (p[0].y + p[1].y) / 2 }); pinch = d; } });
    const lift = e => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = 0; };
    cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
    cv.addEventListener("wheel", e => { e.preventDefault(); const f = e.deltaY < 0 ? 1.12 : 1 / 1.12; zoomBy(f, e); }, { passive: false });
    document.addEventListener("keydown", e => { if (e.target && e.target.tagName === "INPUT") return; if (e.key === "q" || e.key === "Q") rotate(-1); if (e.key === "e" || e.key === "E") rotate(1); if (e.key === "+" || e.key === "=") zoomBy(1.2); if (e.key === "-") zoomBy(1 / 1.2); });
    const bind = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; }; bind("vL", () => rotate(-1)); bind("vR", () => rotate(1)); bind("vZi", () => zoomBy(1.25)); bind("vZo", () => zoomBy(1 / 1.25)); bind("vF", () => { mode = mode === "all" ? "own" : "all"; const b = document.getElementById("vF"); if (b) b.textContent = mode === "all" ? "Fit my land" : "Fit all"; needFit = true; });
  }
  function rotate(d) { rot = (rot + d + 4) % 4; recenter(); }
  function zoomBy(f, e) { const z = clamp(zoom * f, fitZ * .7, 3); { const r = cv.getBoundingClientRect(), mx = (e ? e.clientX - r.left : W / 2) - ox, my = (e ? e.clientY - r.top : H / 2) - oy, k = z / zoom; panX -= mx * (k - 1); panY -= my * (k - 1); } zoom = z; }
  window.CBView = { init, setGrid, refresh() {}, setSel(s) { sel = s; }, rotate, get zoom() { return zoom; } };
})();
