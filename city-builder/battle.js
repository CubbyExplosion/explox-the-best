/* City Builder - the live battle screen. Your side (blue, left) runs at the enemy (red, right).
   Soldiers, tanks, helicopters and Crime Bot's team all fight. Cartoon fighting only: units go "poof" into stars. */
(function () {
  "use strict";
  const W = 960, H = 420, GY = 335;
  let ov, cv, c, cfg = null, units = [], fx = [], open = false, raf = 0, last = 0, T = 0, shake = 0, ended = null, firstFrame = true, say = "", sayT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 2.2);
  const fmt = n => { n = Math.max(0, n); const s = ["", "K", "M", "B", "T"]; let i = 0; while (n >= 1000 && i < 4) { n /= 1000; i++; } return (i ? n.toFixed(n < 10 ? 1 : 0) : Math.round(n)) + s[i]; };
  const TEAM = [
    { n: "CRIME BOT", col: "#3a3f4a", eye: "#ff3030", kind: "beam", big: 1.25 },
    { n: "AMAZING BOT", col: "#3a7be0", eye: "#fff06a", kind: "jump", big: 1 },
    { n: "MAD BOT", col: "#e8742c", eye: "#ff3030", kind: "rocket", big: 1 },
    { n: "TIME BOT", col: "#8a5ad8", eye: "#7ff0ff", kind: "time", big: 1 },
    { n: "CIM", col: "#3fae5a", eye: "#fff06a", kind: "beam", big: .8 }
  ];

  function makeUnits() {
    units = []; fx = [];
    const y = cfg.you, f = cfg.foe, nS = k => (k < 1 ? 0 : clamp(Math.round(Math.cbrt(k) * 2.6), 3, 44));
    const add = (side, type, n, extra) => { for (let i = 0; i < n; i++) units.push(Object.assign({ side, type, rank: Math.random(), ph: rnd(0, 6.28), lane: Math.random(), dep: Math.random(), dl: Math.random() * .12, fireT: rnd(.3, 2), dead: -1, flash: 0, k: i }, extra || {})); };
    add(0, "s", nS(y.sol + (y.mil || 0) * .3)); add(0, "t", y.tank > 0 ? clamp(Math.round(Math.sqrt(y.tank)), 1, 7) : 0); add(0, "h", y.heli > 0 ? clamp(Math.round(Math.sqrt(y.heli)), 1, 6) : 0);
    if (y.bot === 1) add(0, "b", 1, TEAM[0]); if (y.bot === 2) TEAM.forEach(t => add(0, "b", 1, t));
    add(1, "s", nS(f.n)); if (f.tank) add(1, "t", f.tank); if (f.heli) add(1, "h", f.heli);
    if (f.boss) add(1, "b", 1, { n: f.boss, col: "#5a1a1a", eye: "#ffd54f", kind: "beam", big: 1.5 });
    units.sort((a, b) => a.lane - b.lane);
  }
  const alive = (side, t) => { const e = side === 0 ? cfg.endYou : cfg.endFoe, x = clamp((t / cfg.dur - .16) / .84, 0, 1); return 1 - (1 - e) * Math.pow(x, 1.15); };
  const front = t => 470 + (cfg.win ? 1 : -1) * 90 * clamp(t / cfg.dur, 0, 1);

  function pos(u, t) {
    const fr = front(t), spd = u.type === "t" ? .34 : u.type === "b" ? .3 : u.type === "h" ? .26 : .22, p = ease((t / cfg.dur - u.dl) / spd), dir = u.side === 0 ? 1 : -1;
    const depth = (u.type === "h" ? 40 : u.type === "b" ? 150 : u.type === "t" ? 70 : 0) + u.dep * (u.type === "s" ? 120 : 60);
    const tx = u.side === 0 ? fr - 24 - depth : fr + 24 + depth, sx = u.side === 0 ? -30 - u.dep * 120 : W + 30 + u.dep * 120;
    const x = lerp(sx, tx, p) + (p >= 1 ? Math.sin(T * 1.7 + u.ph) * 8 : 0);
    let y = GY + 8 + u.lane * 50;
    if (u.type === "h") y = 95 + u.lane * 70 + Math.sin(T * 2 + u.ph) * 8;
    if (u.type === "b") y = GY + 14 - (u.kind === "jump" ? Math.abs(Math.sin(T * 2.2 + u.ph)) * 40 : 0);
    return { x, y, p, dir, running: p < .98 };
  }

  // ---- drawing ----
  function bg() {
    const tier = cfg.tier, sk = [["#7ec8ff", "#d8f0ff"], ["#e8b46a", "#ffe9b0"], ["#a85a4a", "#f0a070"], ["#3a1020", "#a02a2a"]][tier] || ["#7ec8ff", "#d8f0ff"];
    const g = c.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]); c.fillStyle = g; c.fillRect(0, 0, W, GY + 120);
    c.fillStyle = tier >= 3 ? "#2a0c18" : "rgba(255,255,255,.8)"; for (let i = 0; i < 5; i++) { const cx = (i * 230 + T * 6) % (W + 200) - 100; c.beginPath(); c.ellipse(cx, 60 + i * 14, 60, 16, 0, 0, 7); c.fill(); }
    c.fillStyle = ["#6aa05a", "#b09a5a", "#6a4a40", "#3a1a22"][tier]; c.beginPath(); c.moveTo(0, GY); for (let x = 0; x <= W; x += 40) c.lineTo(x, GY - 40 - 26 * Math.sin(x * .013 + 1)); c.lineTo(W, GY); c.fill();
    c.fillStyle = ["#4f8a42", "#957f44", "#563a32", "#2a1018"][tier]; c.fillRect(0, GY - 6, W, H - GY + 6);
    c.fillStyle = "rgba(0,0,0,.12)"; for (let i = 0; i < 14; i++) c.fillRect((i * 83 + 20) % W, GY + 30 + (i * 37) % 60, 40, 4);
    // your city (left) and enemy fort (right)
    c.fillStyle = "#3a6aa8"; [[8, 60], [40, 90], [72, 50], [100, 75]].forEach(b => c.fillRect(b[0] - 6, GY - b[1], 26, b[1])); c.fillStyle = "#ffe14a"; for (let i = 0; i < 6; i++) c.fillRect(6 + (i % 3) * 14, GY - 80 + Math.floor(i / 3) * 20, 5, 7);
    c.fillStyle = "#7a2a2a"; c.fillRect(W - 120, GY - 90, 120, 90); for (let i = 0; i < 5; i++) c.fillRect(W - 120 + i * 26, GY - 108, 16, 18); c.fillStyle = "#3a1010"; c.fillRect(W - 64, GY - 44, 26, 44);
    c.strokeStyle = "#222"; c.lineWidth = 2; c.beginPath(); c.moveTo(W - 90, GY - 108); c.lineTo(W - 90, GY - 150); c.stroke(); c.fillStyle = "#e8553c"; c.beginPath(); c.moveTo(W - 90, GY - 150); c.lineTo(W - 58, GY - 142); c.lineTo(W - 90, GY - 132); c.fill();
  }
  function soldier(x, y, u, r, dir) {
    const col = u.side === 0 ? "#4a8af0" : "#e8553c", dk = u.side === 0 ? "#2a54a0" : "#9a2a1a", s = 1.5, sw = r ? Math.sin(T * 13 + u.ph) : 0;
    c.save(); c.translate(x, y); c.scale(dir * s, s);
    c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(0, 1, 7, 2, 0, 0, 7); c.fill();
    c.strokeStyle = "#2a2a30"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-1, -8); c.lineTo(-1 + sw * 4, 0); c.moveTo(1, -8); c.lineTo(1 - sw * 4, 0); c.stroke();
    c.fillStyle = col; c.fillRect(-4, -17, 8, 10); c.fillStyle = "#f1c9a5"; c.beginPath(); c.arc(0, -21, 3.6, 0, 7); c.fill(); c.fillStyle = dk; c.beginPath(); c.arc(0, -22, 4, Math.PI, 0); c.fill(); c.fillRect(-4, -22, 8, 1.5);
    c.strokeStyle = "#333"; c.lineWidth = 2; c.beginPath(); c.moveTo(1, -13); c.lineTo(10, -13 + (u.flash > 0 ? -1 : 0)); c.stroke();
    if (u.flash > 0) { c.fillStyle = "#ffe14a"; c.beginPath(); c.arc(12, -13, 3, 0, 7); c.fill(); }
    c.restore();
  }
  function tank(x, y, u, dir) {
    const col = u.side === 0 ? "#4f7a3a" : "#8a3a30", dk = u.side === 0 ? "#2f4a24" : "#5a2018", rec = u.flash > 0 ? -4 : 0;
    c.save(); c.translate(x, y); c.scale(dir * 1.25, 1.25);
    c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(0, 1, 30, 4, 0, 0, 7); c.fill();
    c.fillStyle = "#2a2a2e"; c.beginPath(); if (c.roundRect) c.roundRect(-28, -10, 56, 11, 5); else c.rect(-28, -10, 56, 11); c.fill();
    c.fillStyle = "#555"; for (let i = -22; i <= 22; i += 11) { c.beginPath(); c.arc(i, -4, 4.5, 0, 7); c.fill(); }
    c.fillStyle = col; c.fillRect(-24, -20, 48, 11); c.fillStyle = dk; c.fillRect(-12, -29, 26, 10); c.fillStyle = "#333"; c.fillRect(12 + rec, -26, 30, 4);
    if (u.flash > 0) { c.fillStyle = "#ffb030"; c.beginPath(); c.arc(46, -24, 8, 0, 7); c.fill(); }
    c.restore();
  }
  function heli(x, y, u, dir) {
    const col = u.side === 0 ? "#3a6a9a" : "#8a3030";
    c.save(); c.translate(x, y); c.scale(dir * 1.3, 1.3);
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(0, 240 - y * .2 + 0, 0, 0, 0, 0, 7); c.fill();
    c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(-14, -2); c.lineTo(-36, -8); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(-36, -14); c.lineTo(-36, 2); c.stroke();
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 22, 11, 0, 0, 7); c.fill(); c.fillStyle = "#bfe6ff"; c.beginPath(); c.ellipse(9, -2, 9, 6, 0, 0, 7); c.fill();
    c.strokeStyle = "#222"; c.lineWidth = 3; const rw = 40 * Math.abs(Math.cos(T * 28 + u.ph)) + 8; c.beginPath(); c.moveTo(-rw, -13); c.lineTo(rw, -13); c.moveTo(0, -11); c.lineTo(0, -13); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 13); c.lineTo(14, 13); c.moveTo(-8, 10); c.lineTo(-8, 13); c.moveTo(8, 10); c.lineTo(8, 13); c.stroke();
    if (u.flash > 0) { c.fillStyle = "#ffe14a"; c.beginPath(); c.arc(24, 6, 4, 0, 7); c.fill(); }
    c.restore();
  }
  function bot(x, y, u, dir) {
    const s = 1.5 * (u.big || 1), pulse = u.flash > 0;
    c.save(); c.translate(x, y); c.scale(dir * s, s);
    c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(0, 1, 18, 4, 0, 0, 7); c.fill();
    c.fillStyle = "#222"; c.fillRect(-12, -14, 9, 14); c.fillRect(3, -14, 9, 14);
    c.fillStyle = u.col; c.fillRect(-15, -44, 30, 32); c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(-15, -44, 30, 6);
    c.fillStyle = u.col; c.fillRect(15, -40, 14, 8); c.fillRect(-29, -40, 14, 8); c.fillStyle = "#555"; c.fillRect(25, -42, 14 + (pulse ? 4 : 0), 5);
    c.fillStyle = "#cfd6df"; c.fillRect(-11, -62, 22, 18); c.fillStyle = u.eye; c.fillRect(-8, -56, 16, 5); c.strokeStyle = "#999"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -62); c.lineTo(0, -70); c.stroke(); c.fillStyle = u.eye; c.beginPath(); c.arc(0, -71, 2.5, 0, 7); c.fill();
    if (u.kind === "time") { c.fillStyle = "#fff"; c.beginPath(); c.arc(0, -28, 8, 0, 7); c.fill(); c.strokeStyle = "#333"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -28); c.lineTo(0, -34); c.moveTo(0, -28); c.lineTo(5, -26); c.stroke(); }
    c.restore();
    if (u.n) { c.font = "bold 11px system-ui, sans-serif"; c.textAlign = "center"; const w = c.measureText(u.n).width + 8, ly = y - 72 * s - 6; c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(x - w / 2, ly - 11, w, 15); c.fillStyle = u.side === 0 ? "#fff06a" : "#ff9a8a"; c.fillText(u.n, x, ly); c.textAlign = "left"; }
  }

  // ---- effects ----
  function shot(kind, x0, y0, tx, ty, dur, col, r) { if (fx.length < 260) fx.push({ k: "shot", kind, x0, y0, x1: tx, y1: ty, t: 0, dur, col: col || "#ffe14a", r: r || 0 }); }
  function boom(x, y, r, col) { if (fx.length < 300) fx.push({ k: "boom", x, y, t: 0, dur: .5, r, col: col || "#ffb030" }); if (r > 30) shake = Math.max(shake, .25); }
  function fire(u, p, t) {
    const fr = front(t), tx = (u.side === 0 ? fr + 40 : fr - 40) + rnd(-50, 50), ty = GY + rnd(0, 55), d = p.dir;
    u.flash = .12;
    if (u.type === "s") shot("bullet", p.x + d * 18, p.y - 20, tx, ty - 12, rnd(.12, .22));
    else if (u.type === "t") { shot("shell", p.x + d * 56, p.y - 33, tx, ty, .4, "#fff", 5); setTimeout(() => boom(tx, ty, 26), 400); }
    else if (u.type === "h") { shot("missile", p.x + d * 24, p.y + 6, tx, ty, .5, "#ffd0a0", 4); setTimeout(() => boom(tx, ty, 22), 500); }
    else if (u.type === "b") {
      if (u.kind === "time") { fx.push({ k: "ring", x: p.x, y: p.y - 40, t: 0, dur: .8 }); boom(tx, ty, 34, "#7ff0ff"); }
      else if (u.kind === "rocket") { for (let k = 0; k < 3; k++) { const ox = tx + rnd(-60, 60), oy = GY + rnd(0, 50); shot("missile", p.x + d * 30, p.y - 40, ox, oy, .5 + k * .1, "#ffb060", 4); setTimeout(() => boom(ox, oy, 24), 500 + k * 100); } }
      else if (u.kind === "jump") { boom(tx, ty, 30, "#fff06a"); shot("bullet", p.x + d * 24, p.y - 40, tx, ty, .2, "#fff06a"); }
      else { fx.push({ k: "beam", x0: p.x + d * 36, y0: p.y - 40 * (u.big || 1), x1: tx, y1: ty - 10, t: 0, dur: .22 }); boom(tx, ty, 40 * (u.big > 1 ? 1.3 : 1), "#ff6a5a"); }
    }
  }
  function drawFx(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const e = fx[i]; e.t += dt; if (e.t >= e.dur) { fx.splice(i, 1); continue; } const k = e.t / e.dur;
      if (e.k === "shot") { const x = lerp(e.x0, e.x1, k), y = lerp(e.y0, e.y1, k) - (e.kind === "shell" || e.kind === "missile" ? Math.sin(k * Math.PI) * 22 : 0), x2 = lerp(e.x0, e.x1, Math.max(0, k - .18)), y2 = lerp(e.y0, e.y1, Math.max(0, k - .18)); c.strokeStyle = e.col; c.lineWidth = e.kind === "bullet" ? 2 : 3; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x, y); c.stroke(); if (e.kind === "missile") { c.fillStyle = "rgba(255,160,60,.6)"; c.beginPath(); c.arc(x2, y2, 3, 0, 7); c.fill(); } }
      else if (e.k === "boom") { const r = e.r * (.3 + k * .9); c.globalAlpha = 1 - k; c.fillStyle = e.col; c.beginPath(); c.arc(e.x, e.y - 12, r, 0, 7); c.fill(); c.fillStyle = "#fff6c0"; c.beginPath(); c.arc(e.x, e.y - 12, r * .5, 0, 7); c.fill(); c.globalAlpha = 1; }
      else if (e.k === "beam") { c.globalAlpha = 1 - k; c.strokeStyle = "#ff5a4a"; c.lineWidth = 7; c.beginPath(); c.moveTo(e.x0, e.y0); c.lineTo(e.x1, e.y1); c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(e.x0, e.y0); c.lineTo(e.x1, e.y1); c.stroke(); c.globalAlpha = 1; }
      else if (e.k === "ring") { c.globalAlpha = 1 - k; c.strokeStyle = "#7ff0ff"; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y, 20 + k * 260, 0, 7); c.stroke(); c.globalAlpha = 1; }
      else if (e.k === "poof") { c.globalAlpha = 1 - k; c.fillStyle = "#fff"; c.font = "bold " + (14 + k * 10) + "px system-ui"; c.textAlign = "center"; c.fillText(e.txt, e.x, e.y - k * 36); c.textAlign = "left"; c.globalAlpha = 1; c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.arc(e.x, e.y - 12, 6 + k * 16, 0, 7); c.fill(); }
    }
  }

  // ---- frame ----
  function frame(now) {
    raf = requestAnimationFrame(frame); if (!open || !cfg) return;
    const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; T += dt; shake = Math.max(0, shake - dt);
    let t = cfg.getT ? cfg.getT() : null; if (t == null) t = cfg.dur; t = Math.min(cfg.dur, t);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    if (shake > 0) c.translate(rnd(-4, 4) * shake * 4, rnd(-3, 3) * shake * 4);
    bg();
    const fa = alive(0, t), ea = alive(1, t);
    const list = units.map(u => ({ u, p: pos(u, t) })).sort((a, b) => a.p.y - b.p.y);
    for (const { u, p } of list) {
      const isAlive = u.rank < (u.side === 0 ? fa : ea) || (u.type === "b" && u.side === 0 && cfg.win);
      if (!isAlive && u.dead < 0) { if (firstFrame) u.dead = -2; else { u.dead = T; if (u.type !== "b") fx.push({ k: "poof", x: p.x, y: p.y - 6, t: 0, dur: .7, txt: ["POOF", "OUCH", "BONK"][Math.floor(Math.random() * 3)] }); } }
      if (isAlive) { u.flash = Math.max(0, u.flash - dt); if (p.p > .55 || u.type === "s") { u.fireT -= dt; if (u.fireT <= 0 && p.p > .4) { fire(u, p, t); u.fireT = u.type === "s" ? rnd(.4, 1.2) : u.type === "t" ? rnd(1.5, 2.4) : u.type === "h" ? rnd(1.1, 1.9) : rnd(1.4, 2.4); } } }
      else { if (u.dead === -2 || T - u.dead > .35) continue; c.globalAlpha = 1 - (T - u.dead) / .35; }
      if (u.type === "s") soldier(p.x, p.y, u, p.running, p.dir); else if (u.type === "t") tank(p.x, p.y, u, p.dir); else if (u.type === "h") heli(p.x, p.y, u, p.dir); else bot(p.x, p.y, u, p.dir);
      c.globalAlpha = 1;
    }
    firstFrame = false;
    drawFx(dt);
    // top bars
    const y = cfg.you, f = cfg.foe, bar = (x, w, fr, col, label, right) => { c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(x, 10, w, 40); c.fillStyle = "#222"; c.fillRect(x + 8, 34, w - 16, 10); c.fillStyle = col; c.fillRect(x + 8, 34, (w - 16) * clamp(fr, 0, 1), 10); c.fillStyle = "#fff"; c.font = "bold 13px system-ui, sans-serif"; c.textAlign = right ? "right" : "left"; c.fillText(label, right ? x + w - 8 : x + 8, 28); c.textAlign = "left"; };
    const yl = []; if (y.sol > 0 || y.mil) yl.push(fmt(Math.round((y.sol + (y.mil || 0) * .3) * fa)) + " soldiers"); if (y.tank) yl.push(Math.round(y.tank * fa) + " tanks"); if (y.heli) yl.push(Math.round(y.heli * fa) + " helis"); if (y.bot) yl.push(y.bot === 2 ? "Crime Bot's team" : "Crime Bot");
    bar(10, 330, fa, "#4a8af0", "YOUR ARMY: " + (yl.join(", ") || "nobody"), false);
    bar(W - 340, 330, ea, "#e8553c", cfg.name.toUpperCase() + ": " + fmt(f.n * ea) + " soldiers" + (f.tank ? ", " + f.tank + " tanks" : "") + (f.heli ? ", " + f.heli + " helis" : ""), true);
    c.font = "bold 12px system-ui, sans-serif"; c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(W / 2 - 60, 10, 120, 22); c.fillStyle = "#ffd54f"; c.textAlign = "center"; c.fillText(["EASY", "MEDIUM", "HARD", "EXTREME"][cfg.tier] + " TERRITORY", W / 2, 26); c.textAlign = "left";
    // announcer
    sayT -= dt; if (sayT <= 0) { const msgs = t / cfg.dur < .2 ? ["Charge!", "Run run run!", "Here we go!"] : t / cfg.dur < .6 ? ["Fire!", "Hold the line!", "Keep going!", "Boom!"] : cfg.win ? ["They are running away!", "Almost there!", "We are winning!"] : ["Too many of them!", "Hold on!", "Pull back soon!"]; if (y.tank) msgs.push("Tanks, fire!"); if (y.heli) msgs.push("Helicopters above!"); if (y.bot) msgs.push("Crime Bot is here!"); say = msgs[Math.floor(Math.random() * msgs.length)]; sayT = 1.6; }
    if (!ended) { c.font = "bold 18px system-ui, sans-serif"; const w = c.measureText(say).width + 24; c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(W / 2 - w / 2, H - 46, w, 30); c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText(say, W / 2, H - 25); c.textAlign = "left"; }
    if (ended) { c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(0, H / 2 - 70, W, 140); c.textAlign = "center"; c.font = "bold 54px system-ui, sans-serif"; c.fillStyle = ended.win ? "#5fd4a0" : "#ff7a6a"; c.fillText(ended.win ? "VICTORY!" : "DEFEAT", W / 2, H / 2 + 4); c.font = "bold 18px system-ui, sans-serif"; c.fillStyle = "#fff"; c.fillText(ended.text, W / 2, H / 2 + 40); c.textAlign = "left"; }
    const st = document.getElementById("bt-st"); if (st) st.textContent = ended ? "The battle is over." : "Battle time left: " + Math.max(0, Math.ceil(cfg.dur - t)) + " seconds";
  }

  function build() {
    if (ov) return; ov = document.createElement("div"); ov.id = "bt-ov"; ov.style.cssText = "position:fixed;inset:0;background:#030a10ee;z-index:60;display:none;align-items:center;justify-content:center;padding:10px";
    ov.innerHTML = '<div style="background:#14283a;border:3px solid #ff7a6a;border-radius:16px;padding:12px;max-width:1000px;width:100%"><h2 id="bt-t" style="margin:0 0 6px;font-size:18px;color:#ff9a8a"></h2><canvas id="bt-cv" width="960" height="420" style="width:100%;border-radius:10px;background:#000;display:block"></canvas><p style="display:flex;gap:8px;align-items:center;margin:8px 0 0;flex-wrap:wrap"><span id="bt-st" class="note" style="flex:1"></span><button id="bt-skip">Skip to the end</button><button id="bt-x" class="go">Close</button></p></div>';
    document.body.appendChild(ov); cv = ov.querySelector("#bt-cv"); c = cv.getContext("2d");
    ov.querySelector("#bt-x").onclick = close; ov.querySelector("#bt-skip").onclick = () => { if (cfg && cfg.skip && !ended) cfg.skip(); };
  }
  function close() { open = false; if (ov) ov.style.display = "none"; }
  function start(o) {
    build(); cfg = o; ended = o.result || null; firstFrame = true; makeUnits(); open = true; ov.style.display = "flex"; ov.querySelector("#bt-t").textContent = "BATTLE FOR " + o.name.toUpperCase();
    ov.querySelector("#bt-skip").style.display = ended ? "none" : ""; last = performance.now(); if (!raf) raf = requestAnimationFrame(frame);
  }
  function finish(res) { if (!cfg) return; ended = res; cfg.getT = null; if (ov) ov.querySelector("#bt-skip").style.display = "none"; }
  window.CBBattle = { start, finish, close, get open() { return open; } };
})();
