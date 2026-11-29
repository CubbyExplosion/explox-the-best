// Moon Base Builder - land a rocket, build a base, grow a colony, defend it from meteors.
(function () {
  const $ = id => document.getElementById(id), cv = $("scene"), X = cv.getContext("2d");
  const W = 960, H = 540, GY = 340, N = 12, CX = i => 90 + i * 70, SAVE = "moonbase-save";
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), money = n => Math.floor(n).toLocaleString();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const MODS = {
    solar: { n: "Solar panel", c: 60, use: 0, w: "s", d: "Makes power in the daytime." },
    battery: { n: "Battery", c: 80, use: 0, w: "b", d: "Stores power for the night." },
    oxy: { n: "Oxygen maker", c: 90, use: 4, w: "b", d: "Makes air for colonists." },
    farm: { n: "Moon farm", c: 100, use: 3, w: "b", d: "Grows food." },
    hab: { n: "Habitat", c: 120, use: 2, w: "b", d: "Homes for 4 colonists." },
    mine: { n: "Ore mine", c: 150, use: 5, w: "u", d: "Digs ore that sells for credits. Underground only." },
    lab: { n: "Science lab", c: 200, use: 6, w: "b", d: "Makes research points." },
    turret: { n: "Laser turret", c: 140, use: 2, w: "s", d: "Shoots meteors." },
    dome: { n: "Shield dome", c: 300, use: 5, w: "s", tech: "shield", d: "Blocks meteors for 2 slots on each side." },
    rail: { n: "Rail gun", c: 450, use: 6, w: "s", tech: "rail", d: "Long range, very strong shots." },
    fusion: { n: "Fusion reactor", c: 500, use: 0, w: "b", tech: "fusion", d: "Huge power, day and night." },
    investor: { n: "Investor", c: 250, use: 2, w: "b", d: "Earns 1-2 credits a second. Upgrade it up to level 10 for cool powers!" },
    gshield: { n: "Planet shield", c: 3000, use: 15, w: "s", tech: "pshield", d: "A giant shield over the WHOLE base. It blocks every asteroid and raider and has 10,000 health that slowly recharges. One per base." },
    barracks: { n: "Barracks", c: 300, use: 3, w: "b", d: "Train colonists into soldiers. Holds 10 soldiers (more at higher levels)." },
    pad: { n: "Trade pad", c: 400, use: 3, w: "s", tech: "trade", d: "Trade rockets bring in credits." }
  };
  const TECH = { pshield: [250, "Planet shield (10,000 HP)"], shield: [20, "Shield dome"], solar2: [40, "Better solar panels (+50% power)"], rail: [60, "Rail gun"], armor: [80, "Tough walls (+60% health)"], laser2: [90, "Stronger lasers (x2 damage)"], fusion: [100, "Fusion reactor"], trade: [150, "Trade pad"], rifles: [60, "Laser rifles (+30% army)"], armor2: [120, "Power armor (+30% army)"], drones: [200, "Battle drones (+40% army)"] };
  const GOAL = 30;

  let G = null, L = null, keys = {}, hover = null, banT = 0, logs = [], stars = [], craters = [], sv = 0, shown = 0;
  for (let i = 0; i < 90; i++) stars.push([Math.random() * W, Math.random() * GY, Math.random() * 1.6 + .4, Math.random() * 6]);
  for (let i = 0; i < 26; i++) craters.push([Math.random() * W, GY + 5 + Math.random() * 20, 8 + Math.random() * 26, 2 + Math.random() * 4]);

  // ---------- drawing the little pictures ----------
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function box(c, x, y, w, h, col, r) { c.fillStyle = col; rr(c, x, y, w, h, r === undefined ? 3 : r); c.fill(); c.stroke(); }
  function poly(c, pts, col) { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); }
  function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); }
  function drawMod(c, k, cx, by, s, ang, t, lv) {
    c.save(); c.translate(cx, by); c.scale(s, s); c.lineWidth = 2; c.strokeStyle = "#0b0f24"; c.lineJoin = "round"; c.lineCap = "round";
    if (k === "solar") { box(c, -3, -22, 6, 22, "#7c8299", 1); c.save(); c.translate(0, -24); c.rotate(-.25); box(c, -29, -9, 58, 16, "#2a56c6", 2); c.strokeStyle = "#a8c8ff"; c.lineWidth = 1; c.beginPath(); for (let i = -19; i < 29; i += 12) { c.moveTo(i, -9); c.lineTo(i, 7); } c.moveTo(-29, -1); c.lineTo(29, -1); c.stroke(); c.restore(); }
    else if (k === "battery") { box(c, -20, -34, 40, 34, "#4a5568"); box(c, -12, -41, 8, 7, "#aab", 1); box(c, 4, -41, 8, 7, "#aab", 1); poly(c, [[2, -30], [-8, -15], [-1, -15], [-4, -4], [8, -20], [1, -20]], "#ffd54f"); }
    else if (k === "oxy") { box(c, -16, -46, 32, 46, "#d4e6ef", 8); box(c, -16, -30, 32, 10, "#4aa8ff", 0); dot(c, 6, -38, 2.5, "#fff"); dot(c, -4, -10, 2, "#fff"); box(c, 16, -10, 12, 6, "#889", 2); }
    else if (k === "farm") { c.fillStyle = "rgba(150,230,255,.45)"; c.beginPath(); c.arc(0, -8, 30, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); for (let i = -18; i <= 18; i += 12) { c.strokeStyle = "#2e7d32"; c.beginPath(); c.moveTo(i, -8); c.lineTo(i, -22 - Math.abs(i) / 4); c.stroke(); dot(c, i, -24 - Math.abs(i) / 4, 4, "#66bb6a"); } c.strokeStyle = "#0b0f24"; box(c, -32, -8, 64, 8, "#6b4a2a", 2); }
    else if (k === "hab") { c.fillStyle = "#e6e9f2"; c.beginPath(); c.arc(0, -4, 30, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); box(c, -30, -6, 60, 6, "#9aa3c0", 2); box(c, -9, -26, 18, 11, "#58b9ff", 3); box(c, -5, -14, 10, 14, "#6b5d8a", 2); c.beginPath(); c.moveTo(18, -30); c.lineTo(22, -46); c.stroke(); dot(c, 22, -47, 2.2, "#ff5252"); }
    else if (k === "mine") { poly(c, [[-18, 0], [-6, -44], [6, -44], [18, 0]], "#8a6a3a"); c.beginPath(); c.moveTo(-12, -18); c.lineTo(12, -18); c.moveTo(-8, -32); c.lineTo(8, -32); c.stroke(); box(c, -4, -56, 8, 14, "#aab", 1); dot(c, 0, -30, 5, "#ccd"); const sp = t ? Math.sin(t * 8) * 2 : 0; box(c, -22 + sp, -8, 12, 8, "#555", 2); box(c, 10 - sp, -8, 12, 8, "#555", 2); }
    else if (k === "lab") { box(c, -26, -34, 52, 34, "#b8c4ff"); box(c, -18, -26, 12, 10, "#58b9ff", 2); poly(c, [[6, -14], [10, -28], [14, -28], [18, -14], [16, -8], [8, -8]], "#7cf08a"); c.beginPath(); c.arc(0, -34, 12, Math.PI, 0); c.stroke(); dot(c, 0, -46, 2, "#ff5252"); }
    else if (k === "turret") { box(c, -16, -12, 32, 12, "#556"); dot(c, 0, -16, 11, "#8892b0"); c.save(); c.translate(0, -16); c.rotate(ang === undefined ? -1.2 : ang); box(c, 0, -3.5, 30, 7, "#d0d6f0", 2); box(c, 27, -4, 5, 8, "#ff5252", 1); c.restore(); }
    else if (k === "rail") { box(c, -20, -12, 40, 12, "#556"); dot(c, 0, -16, 9, "#6b7aa8"); c.save(); c.translate(0, -16); c.rotate(ang === undefined ? -1.1 : ang); box(c, 0, -4, 46, 8, "#c8d0ee", 2); c.strokeStyle = "#4aa8ff"; for (let i = 8; i < 44; i += 9) { c.beginPath(); c.moveTo(i, -6); c.lineTo(i, 6); c.stroke(); } c.restore(); }
    else if (k === "dome") { c.fillStyle = "rgba(120,200,255,.35)"; c.beginPath(); c.arc(0, 0, 36, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = "#9be0ff"; c.beginPath(); c.arc(0, 0, 26, Math.PI * 1.1, Math.PI * 1.7); c.stroke(); c.strokeStyle = "#0b0f24"; box(c, -8, -10, 16, 10, "#7c8299", 2); }
    else if (k === "fusion") { box(c, -22, -6, 44, 6, "#445", 2); c.fillStyle = "#445"; c.beginPath(); c.arc(0, -28, 22, 0, 7); c.fill(); c.stroke(); const gr = c.createRadialGradient(0, -28, 2, 0, -28, 15); gr.addColorStop(0, "#fff7c0"); gr.addColorStop(1, "#ff7a2a"); c.fillStyle = gr; c.beginPath(); c.arc(0, -28, 14, 0, 7); c.fill(); c.stroke(); }
    else if (k === "investor") { lv = lv || 1; const tt = t || 0, h = 34 + Math.min(lv, 10) * 3; box(c, -22, -h, 44, h, lv >= 10 ? "#e8b923" : "#5b6b99", 3);
      for (let y = -h + 8; y < -14; y += 10) for (const x of [-14, -4, 6]) { const lit = lv < 2 || Math.sin(tt * 3 + x * 2 + y) > -.2; c.fillStyle = lit ? "#ffe082" : "#2a3358"; c.fillRect(x, y, 8, 6); }
      if (lv >= 3) poly(c, [[-27, -h], [0, -h - 13], [27, -h]], "#f4c430"); else box(c, -25, -h - 4, 50, 5, "#3a4570", 2);
      box(c, -5, -13, 10, 13, "#2a2f4a", 1); dot(c, 0, -h - (lv >= 3 ? 22 : 11), 7, "#ffca28"); c.beginPath(); c.moveTo(0, -h - (lv >= 3 ? 26 : 15)); c.lineTo(0, -h - (lv >= 3 ? 18 : 7)); c.stroke();
      if (lv >= 6) { c.save(); c.globalAlpha = .55 + .25 * Math.sin(tt * 3); c.strokeStyle = "#6ad4ff"; c.lineWidth = 2; c.beginPath(); c.arc(36, -h / 2, 9, 0, 7); c.stroke(); c.beginPath(); c.moveTo(36, -h / 2 - 5); c.lineTo(36, -h / 2 + 5); c.stroke(); c.restore(); }
      if (lv >= 8) dot(c, Math.cos(tt * 2) * 38, -h - 12 + Math.sin(tt * 2) * 7, 3.2, "#9be0ff"); }
    else if (k === "gshield") { box(c, -22, -10, 44, 10, "#445", 3); box(c, -7, -50, 14, 42, "#6b7aa8", 3); box(c, -14, -56, 28, 8, "#8ea0d8", 3); const gg = c.createRadialGradient(0, -68, 2, 0, -68, 13); gg.addColorStop(0, "#ffffff"); gg.addColorStop(1, "#38b6ff"); c.fillStyle = gg; c.beginPath(); c.arc(0, -68, 12 + Math.sin((t || 0) * 4) * 1.5, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#9be0ff"; c.beginPath(); c.arc(0, -68, 18, 0, 7); c.stroke(); }
    else if (k === "barracks") { box(c, -28, -26, 56, 26, "#6a7a58", 2); box(c, -28, -32, 56, 7, "#4a5a3a", 2); box(c, -6, -16, 12, 16, "#2a2f2a", 1); c.beginPath(); c.moveTo(18, -32); c.lineTo(18, -52); c.stroke(); poly(c, [[18, -52], [32, -47], [18, -42]], "#e53935"); dot(c, -18, -18, 2.4, "#ffe082"); dot(c, 18, -14, 2.4, "#ffe082"); }
    else if (k === "pad") { box(c, -32, -6, 64, 6, "#8a92ab", 2); box(c, -5, -34, 10, 28, "#f0f0f5", 3); poly(c, [[-5, -34], [0, -46], [5, -34]], "#e53935"); poly(c, [[-5, -12], [-12, -4], [-5, -6]], "#e53935"); poly(c, [[5, -12], [12, -4], [5, -6]], "#e53935"); dot(c, -26, -3, 1.6, "#ffd54f"); dot(c, 26, -3, 1.6, "#ffd54f"); }
    c.restore();
  }
  function icon(name, size) {
    const e = document.createElement("canvas"); e.width = e.height = 32; if (size) { e.style.width = e.style.height = size + "px"; } const c = e.getContext("2d"); c.lineWidth = 1.6; c.strokeStyle = "#0b0f24"; c.lineJoin = "round";
    if (name === "cr") { dot(c, 16, 16, 12, "#ffca28"); dot(c, 16, 16, 8, "#ffe082"); c.beginPath(); c.moveTo(16, 10); c.lineTo(16, 22); c.stroke(); }
    else if (name === "pw") poly(c, [[19, 2], [7, 18], [14, 18], [12, 30], [25, 13], [18, 13]], "#ffee58");
    else if (name === "air") { dot(c, 16, 16, 12, "#6ad4ff"); dot(c, 11, 11, 3, "#fff"); dot(c, 21, 20, 2, "#fff"); }
    else if (name === "food") { dot(c, 16, 18, 11, "#66bb6a"); c.beginPath(); c.moveTo(16, 8); c.lineTo(20, 2); c.stroke(); dot(c, 12, 14, 2.5, "rgba(255,255,255,.5)"); }
    else if (name === "col") { dot(c, 16, 10, 7, "#ffcc99"); poly(c, [[4, 30], [4, 22], [10, 18], [22, 18], [28, 22], [28, 30]], "#ef7a2a"); }
    else if (name === "pl") poly(c, [[16, 2], [20, 12], [30, 12.5], [22, 19], [25, 29], [16, 23], [7, 29], [10, 19], [2, 12.5], [12, 12]], "#ffd54f");
    else if (name === "res") poly(c, [[12, 3], [20, 3], [20, 12], [28, 28], [4, 28], [12, 12]], "#7cf08a");
    return e;
  }

  // ---------- state ----------
  function fresh() {
    const b = { cr: 700, pw: 40, air: 160, food: 160, col: 2, rs: 0, techs: {}, s: new Array(N).fill(null), u: new Array(N).fill(null), t: 0, next: 70, wave: 0, spawn: [], mets: [], parts: [], beams: [], sel: null, people: [], grow: 0, day: 0, won: false, lost: false, sc: 0, dead: 0, pl: 1, px: 0, sol: 0, tq: 0, tt: 0, conq: {}, war: null, away: 0, ninv: 420, rk: [0, 0, 0, 0, 0, 0], pb: {}, view: "moon", raids: [], nraid: 180 };
    b.s[5] = mk("hab"); b.s[6] = mk("solar"); b.s[4] = mk("oxy"); b.s[7] = mk("farm"); return b;
  }
  const mk = k => ({ k, hp: 100, max: 100, cd: 0, ang: -1.2 });
  const PMAX = 30, xpNeed = pl => Math.round(60 * Math.pow(pl, 1.5));
  const PPERKS = [[3, "Engineer: all buildings have 10% more health"], [5, "Smart shopper: everything you build costs 10% less"], [7, "Scientist: 50% more research points"], [10, "Commander: meteors do 25% less damage"], [15, "Tycoon: 20% more of ALL credits"], [20, "Legend: turrets do 30% more damage"], [25, "Hero: new colonists move in twice as fast"], [30, "MOON PRESIDENT: 1,000 bonus credits every minute"]];
  const lvm = m => 1 + 0.25 * ((m.lv || 1) - 1);
  function sumLv(b, k) { return slots(b).filter(o => o.m.k === k).reduce((t, o) => t + lvm(o.m) * bb(o.base, k), 0); }
  function modMax(b, m) { return Math.round((m.k === "gshield" ? 10000 : 100) * (b.techs.armor ? 1.6 : 1) * (1 + 0.2 * ((m.lv || 1) - 1)) * (b.pl >= 3 ? 1.1 : 1)); }
  function fixMax(b, m) { const nm = modMax(b, m); if (nm !== m.max) { m.hp = Math.min(nm, m.hp + Math.max(0, nm - m.max)); m.max = nm; } }
  const buildCost = (b, row, k) => Math.round((row === "u" ? 1.2 : 1) * MODS[k].c * (b.pl >= 5 ? 0.9 : 1));
  function addXp(b, n) { if (b.pl >= PMAX) return; b.px += n; while (b.pl < PMAX && b.px >= xpNeed(b.pl)) { b.px -= xpNeed(b.pl); b.pl++; const g = b.pl * 150; b.cr += g; const pk = PPERKS.find(q => q[0] === b.pl); say("YOU REACHED LEVEL " + b.pl + "! Bonus " + money(g) + " credits." + (pk ? " New power: " + pk[1] : "")); banner("Level " + b.pl + (pk ? " - " + pk[1] : " - bonus " + money(g) + " credits"), 3500); slots(b).forEach(o => fixMax(b, o.m)); } }
  function slots(b) { const out = [], add = (base, A) => { for (let i = 0; i < N; i++) { if (A.s[i]) out.push({ m: A.s[i], i, row: "s", base }); if (A.u[i]) out.push({ m: A.u[i], i, row: "u", base }); } }; add("moon", b); Object.keys(b.pb || {}).forEach(k => add(k, b.pb[k])); return out; }
  const V = b => (!b.view || b.view === "moon" || !b.pb[b.view]) ? b : b.pb[b.view];
  const DEFENSE = [];
  const PBONUS = [["solar", 2, "Super sunny - solar panels here make double power"], ["oxy", 2, "Thick air - oxygen makers here make double"], ["mine", 2, "Rich ore - mines here earn double"], ["mine", 3, "Asteroid belt - mines here earn triple"], ["fusion", 2.5, "Gas power - fusion reactors here make 2.5x"], ["lab", 2, "Ring dust - labs here make double research"], ["farm", 2.5, "Rich soil - farms here make 2.5x food"], ["investor", 2, "Storm bank - investors here earn double"], ["lab", 3, "Dark science - labs here make triple research"], ["*", 1.5, "Alien tech - EVERYTHING here works 1.5x better"]];
  const bb = (base, k) => { if (base === "moon") return 1; const e = PBONUS[+base]; return e && (e[0] === k || e[0] === "*") ? e[1] : 1; };
  const count = (b, k) => slots(b).filter(o => o.m.k === k).length;
  function say(t) { logs.unshift(t); logs.length = Math.min(logs.length, 30); $("log").innerHTML = logs.map(esc).join("<br>"); }
  function banner(t, ms) { const e = $("banner"); e.textContent = t; e.style.display = "block"; clearTimeout(banT); banT = setTimeout(() => e.style.display = "none", ms || 3000); }
  const save = () => { try { if (G) { const c = Object.assign({}, G, { mets: [], parts: [], beams: [], people: [], spawn: [], raids: [] }); localStorage.setItem(SAVE, JSON.stringify(c)); } } catch (e) {} };

  // ---------- landing mini game ----------
  function startLanding() { G = null; L = { x: rnd(260, 700), y: 40, vx: 0, vy: 0, fuel: 100, st: "fly", t: 0 }; $("hint").textContent = "Land the rocket on the glowing pad! Hold Space or Up to fire the engine, Left and Right to steer. Touch down gently (slowly) to start your base."; $("ctl").style.display = "flex"; sideRender(); }
  function stepLand(dt) {
    if (L.st === "crash") { L.t += dt; if (L.t > 2) startLanding(); return; } if (L.st === "land") { L.t += dt; if (L.t > 1.6) beginBase(); return; }
    L.vy += 42 * dt; const th = (keys.up) && L.fuel > 0; if (th) { L.vy -= 120 * dt; L.fuel -= 13 * dt; }
    if (keys.left && L.fuel > 0) { L.vx -= 70 * dt; L.fuel -= 3 * dt; } if (keys.right && L.fuel > 0) { L.vx += 70 * dt; L.fuel -= 3 * dt; } L.th = th; L.fuel = Math.max(0, L.fuel);
    L.x += L.vx * dt; L.y += L.vy * dt; if (L.x < 20 || L.x > W - 20) { L.x = clamp(L.x, 20, W - 20); L.vx = 0; }
    if (L.y + 26 >= GY) { const onPad = Math.abs(L.x - 480) < 70; if (L.vy < 48 && Math.abs(L.vx) < 34 && onPad) { L.st = "land"; L.t = 0; L.y = GY - 26; banner("Touchdown! Your moon base starts here.", 2500); } else { L.st = "crash"; L.t = 0; banner(onPad ? "Too fast! The rocket crashed. Try again." : "You missed the pad! Try again.", 2500); } }
  }
  function beginBase() { warSig = ""; G = fresh(); basesRender(); L = null; $("ctl").style.display = "none"; $("hint").textContent = "Click an empty spot on the moon surface (or underground) to build. Grow to " + GOAL + " colonists to build Moon City! Meteors are coming - build laser turrets."; say("Your rocket landed. Welcome to the Moon!"); G.sel = nextEmpty(G, "s"); save(); buildLists(); sideRender(); }

  // ---------- base simulation ----------
  const day = b => { const p = b.t % 90; return p < 60 ? 1 : 0; };
  function power(b) {
    let P = 0, C = 0, cap = 50;
    slots(b).forEach(o => { const k = o.m.k, d = MODS[k]; if (k === "solar") P += 10 * (b.techs.solar2 ? 1.5 : 1) * day(b) * lvm(o.m) * bb(o.base, "solar"); if (k === "fusion") P += 45 * lvm(o.m) * bb(o.base, "fusion"); if (k === "battery") cap += 100 * lvm(o.m); C += d.use; });
    return { P, C, cap };
  }
  function step(dt) {
    if (L) return stepLand(dt); if (!G) return; const b = G; b.t += dt;
    const pw = power(b); b.pw = clamp(b.pw + (pw.P - pw.C) * dt, 0, pw.cap); const eff = pw.C <= 0 ? 1 : (pw.P >= pw.C || b.pw > 0.5) ? 1 : clamp(pw.P / pw.C, 0, 1); b.eff = eff; b.pinfo = pw;
    const oxy = sumLv(b, "oxy"), farm = sumLv(b, "farm"), mine = sumLv(b, "mine"), lab = sumLv(b, "lab"), pad = sumLv(b, "pad"), hab = slots(b).filter(o => o.m.k === "hab").reduce((t, o) => t + 4 + ((o.m.lv || 1) - 1), 0);
    b.air = clamp(b.air + (oxy * 8 * eff - b.col * 0.5) * dt, 0, 500); b.food = clamp(b.food + (farm * 7 * eff - b.col * 0.4) * dt, 0, 500);
    let inc = 0, rsx = 0, mxl = 0;
    slots(b).forEach(o => { if (o.m.k !== "investor") return; const m = o.m, lv = m.lv || 1; mxl = Math.max(mxl, lv); m.tk = (m.tk || 0) - dt; if (m.tk <= 0 || m.cur === undefined) { m.cur = rnd(1 + .25 * (lv - 1), 2 + .5 * (lv - 1)); m.tk = 1; } inc += m.cur * eff * bb(o.base, "investor"); if (lv >= 9) rsx += eff;
      if (lv >= 5) { m.luck = (m.luck === undefined ? 30 : m.luck) - dt; if (m.luck <= 0) { m.luck = 30; const g = Math.round(15 * lv); b.cr += g; say("Lucky day! Your Investor made a bonus of " + money(g) + " credits!"); boom(b, CX(o.i), o.row === "s" ? GY - 40 : 440, 14, "#ffd54f"); } }
      if (lv >= 8) { m.drone = (m.drone === undefined ? 45 : m.drone) - dt; if (m.drone <= 0) { m.drone = 45; const g = Math.round(40 * lv); b.cr += g; say("The Investor drone brought back " + money(g) + " credits!"); boom(b, CX(o.i), o.row === "s" ? GY - 60 : 430, 12, "#9be0ff"); } } });
    slots(b).forEach(o => { if (o.m.k === "gshield") { o.m.hp = Math.min(o.m.max, o.m.hp + 5 * lvm(o.m) * eff * dt); if (o.m.fl > 0) o.m.fl -= dt; } });
    if (mxl >= 7) slots(b).forEach(o => { o.m.hp = Math.min(o.m.max, o.m.hp + 0.6 * dt); });
    const ips = (mine * 10 * eff * (mxl >= 4 ? 1.1 : 1) + b.col * 1.2 + pad * 20 * eff + 1.5 + inc + conqInc(b)) * (mxl >= 10 ? 1.25 : 1) * (b.pl >= 15 ? 1.2 : 1); b.ips = b.ips === undefined ? ips : b.ips * 0.95 + ips * 0.05; b.cr += ips * dt; b.rs += (lab * 1 * eff + rsx) * (b.pl >= 7 ? 1.5 : 1) * dt; b.hous = hab + 2; addXp(b, 0.6 * dt);
    if (b.pl >= 30) { b.pp = (b.pp === undefined ? 60 : b.pp) - dt; if (b.pp <= 0) { b.pp = 60; b.cr += 1000; say("Moon President bonus: 1,000 credits!"); } }
    if ((b.air <= 0 || b.food <= 0) && b.col > 0) { b.dead += dt; if (b.dead > 6) { b.dead = 0; b.col--; say(b.air <= 0 ? "A colonist ran out of air!" : "A colonist ran out of food!"); } } else b.dead = 0;
    if (b.col < Math.min(50, b.hous) && b.air > 20 && b.food > 20 && b.col > 0) { b.grow += dt; if (b.grow > (b.pl >= 25 ? 4.5 : 9)) { b.grow = 0; b.col++; addXp(b, 15); say("A new colonist moved in. Colony: " + b.col); } }
    if (b.col >= GOAL && !b.won) { b.won = true; banner("MOON CITY! You grew a colony of " + GOAL + "! Keep going - it never ends.", 5000); say("MOON CITY reached!"); }
    if (b.col <= 0 && !b.lost && b.t > 5) { b.lost = true; banner("The colony was lost. Press New game to try again.", 6000); }
    warStep(b, dt);
    // waves
    if (b.t >= b.next) { const n = 1 + Math.floor(b.t / 160) + (Math.random() < .3 ? 1 : 0); b.wave++; addXp(b, 25); for (let i = 0; i < n; i++) b.spawn.push(b.t + i * 0.9); b.next = b.t + Math.max(28, 75 - b.t / 40); say("Meteor shower " + b.wave + " incoming: " + n + " rocks!"); banner("Meteor shower! " + n + " rocks incoming", 1800); }
    b.spawn = b.spawn.filter(ts => { if (b.t >= ts) { b.mets.push({ x: CX(Math.floor(Math.random() * N)) + rnd(-25, 25), y: -20, vx: rnd(-18, 18), vy: rnd(55, 90), hp: 18 * (1 + b.t / 700), r: rnd(7, 12) }); return false; } return true; });
    // turrets
    slots(b).forEach(o => { const m = o.m; if (o.row !== "s" || (m.k !== "turret" && m.k !== "rail")) return; m.cd -= dt; const rail = m.k === "rail", tx = CX(o.i), ty = GY - 18, range = (rail ? 380 : 250) * (1 + 0.08 * ((m.lv || 1) - 1));
      let best = null, bd = 1e9; (o.base === "moon" ? b.mets : b.raids.filter(r => r.base === o.base && r.sp <= 0)).forEach(t => { const d = Math.hypot(t.x - tx, t.y - ty); if (d < range && d < bd) { bd = d; best = t; } });
      if (best) { m.ang = Math.atan2(best.y - ty, best.x - tx); if (m.cd <= 0 && eff > 0.15) { m.cd = (rail ? 1.1 : 0.65) / (1 + 0.1 * ((m.lv || 1) - 1)); best.hp -= (rail ? 70 : 22 * (b.techs.laser2 ? 2 : 1)) * lvm(m) * (b.pl >= 20 ? 1.3 : 1) * Math.max(.6, eff); b.beams.push({ x1: tx + Math.cos(m.ang) * 30, y1: ty + Math.sin(m.ang) * 30, x2: best.x, y2: best.y, l: .12, base: o.base, c: rail ? "#7cc4ff" : "#ff6a6a" }); } } });
    // meteors
    b.mets.forEach(t => { t.x += t.vx * dt; t.y += t.vy * dt; if (t.hp <= 0) { t.dead = true; b.cr += 15; addXp(b, 8); boom(b, t.x, t.y, 10, "#ffd54f"); b.sc++; } else { const gs = slots(b).find(o => o.m.k === "gshield" && o.base === "moon" && o.m.hp > 0); if (gs && t.y < GY && Math.pow((t.x - 480) / 450, 2) + Math.pow((t.y - GY) / 150, 2) <= 1) { t.dead = true; gs.m.hp -= (22 + b.t / 80) * (b.pl >= 10 ? 0.75 : 1); gs.m.fl = .25; boom(b, t.x, t.y, 12, "#9be0ff"); } else if (t.y >= GY - 4) { t.dead = true; hit(b, t); } } });
    b.raids.forEach(r => { if (r.sp > 0) { r.sp -= dt; return; } r.x += r.vx * dt; r.y += r.vy * dt; if (r.hp <= 0) { r.dead = true; b.cr += 10; addXp(b, 6); boom(b, r.x, r.y, 10, "#ffd54f", r.base); } else { const gs = slots(b).find(o => o.m.k === "gshield" && o.base === r.base && o.m.hp > 0); if (gs && r.y < GY && Math.pow((r.x - 480) / 450, 2) + Math.pow((r.y - GY) / 150, 2) <= 1) { r.dead = true; gs.m.hp -= (30 + b.t / 60) * (b.pl >= 10 ? 0.75 : 1); gs.m.fl = .25; boom(b, r.x, r.y, 12, "#9be0ff", r.base); } else if (r.y >= GY - 4) { r.dead = true; landRaid(b, r); } } });
    b.raids = b.raids.filter(r => !r.dead);
    b.mets = b.mets.filter(t => !t.dead); b.beams.forEach(q => q.l -= dt); b.beams = b.beams.filter(q => q.l > 0); b.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.l -= dt; }); b.parts = b.parts.filter(p => p.l > 0);
    // people walk
    while (b.people.length < Math.min(b.col, 60)) b.people.push({ x: rnd(60, 900), d: Math.random() < .5 ? -1 : 1, c: ["#ef7a2a", "#42a5f5", "#ab47bc", "#66bb6a", "#ec407a"][Math.floor(Math.random() * 5)] }); while (b.people.length > b.col) b.people.pop();
    b.people.forEach(p => { p.x += p.d * 14 * dt; if (p.x < 50 || p.x > 910 || Math.random() < .004) p.d *= -1; });
    fixSol(b);
    sv += dt; if (sv > 8) { sv = 0; save(); }
  }
  // ---------- army and war ----------
  const PLANETS = [["Mercury Miners", 12, 800, 20, 40, "#b0a090"], ["Venus Pirates", 28, 2000, 40, 80, "#e0b060"], ["Mars Rebels", 50, 4500, 60, 150, "#c4553a"], ["Ceres Outlaws", 80, 8000, 80, 250, "#8a8a8a"], ["Jupiter Giants", 120, 15000, 120, 400, "#d8a070"], ["Saturn Ring Clan", 170, 26000, 160, 650, "#e8d090"], ["Titan Frost Empire", 240, 45000, 220, 1000, "#80c8d8"], ["Neptune Storm Fleet", 340, 80000, 300, 1600, "#4a6ae0"], ["Pluto Shadow Lords", 480, 140000, 400, 2500, "#6a5a8a"], ["Alien Home World", 650, 300000, 600, 5000, "#7ae070"]];
  const RANKS = ["Recruit", "Soldier", "Veteran", "Elite", "Captain", "General"], RM = [1, 1.4, 2, 3, 4.5, 7];
  const sumRk = b => b.rk.reduce((t, n) => t + n, 0);
  const homeRk = b => b.rk.map((n, r) => Math.max(0, n - (b.war && b.war.rk ? b.war.rk[r] : 0)));
  const homePow = b => homeRk(b).reduce((t, n, r) => t + n * RM[r], 0);
  function killLowest(b, d) { for (let r = 0; r < 6 && d > 0; r++) { const t = Math.min(b.rk[r], d); b.rk[r] -= t; d -= t; } }
  function fixSol(b) { const tot = sumRk(b); if (tot > b.col) killLowest(b, tot - b.col); b.sol = sumRk(b); }
  function promoteAfter(b, p) { let n = 0; for (let r = 4; r >= 0; r--) { const m = Math.round(b.rk[r] * p); b.rk[r] -= m; b.rk[r + 1] += m; n += m; } return n; }
  const barLv = b => Math.max(0, ...slots(b).filter(o => o.m.k === "barracks").map(o => o.m.lv || 1));
  function promote(r) { const b = G; if (!b || b.war) return; const c = 150 * (r + 1); if (r >= 5 || homeRk(b)[r] < 1) return; if (barLv(b) < r + 1) return say("Upgrade a Barracks to level " + (r + 1) + " first."); if (b.cr < c) return say("Not enough credits."); b.cr -= c; b.rk[r]--; b.rk[r + 1]++; say("A " + RANKS[r] + " was promoted to " + RANKS[r + 1] + "!"); warRender(); }
  function rankHtml(b, bars) { const hr = homeRk(b), bl = barLv(b); return `<div class="list" style="max-height:190px;margin:4px 0">${RANKS.map((n, r) => `<div class="it"><div class="tx"><b>${n}</b> x ${b.rk[r]}<br><span class="note">Power x${RM[r]} each${r < 5 ? " · Promote " + money(150 * (r + 1)) + (bl < r + 1 ? " (needs Barracks level " + (r + 1) + ")" : "") : ""}</span></div>${r < 5 ? `<button data-pr="${r}" ${!bars || b.war || hr[r] < 1 || b.cr < 150 * (r + 1) || bl < r + 1 ? "disabled" : ""}>Promote 1</button>` : ""}</div>`).join("")}</div><p class="note">Soldiers who live through battles can also rank up by themselves.</p>`; }
  function newBase() { const nb = { s: new Array(N).fill(null), u: new Array(N).fill(null) }; nb.s[5] = mk("hab"); return nb; }
  function basesRender() { const e = $("bases"), b = G; if (!e) return; const ids = b ? Object.keys(b.pb) : []; if (!b || !ids.length) { e.innerHTML = ""; return; } e.innerHTML = ['<button data-base="moon" class="' + (b.view === "moon" ? "go" : "") + '">Moon base</button>'].concat(ids.map(i => `<button data-base="${i}" class="${b.view === i ? "go" : ""}">${esc(PLANETS[i][0].split(" ")[0])} base</button>`)).join(""); e.querySelectorAll("[data-base]").forEach(x => x.onclick = () => switchBase(x.dataset.base)); }
  function switchBase(id) { const b = G; if (!b) return; b.view = id === "moon" ? "moon" : String(id); b.sel = nextEmpty(b, "s"); basesRender(); sideRender(); $("hint").textContent = id === "moon" ? "Home base on the Moon. Meteors fall here, and enemy raiders attack your other bases too." : "You rule " + PLANETS[+id][0] + "! Bonus here: " + PBONUS[+id][2] + ". Enemy raiders attack here too, so build turrets!"; }
  const ENEMIES = ["Space pirates", "Rebel raiders", "Asteroid bandits", "A rogue fleet", "Moon thieves"];
  const conqInc = b => Object.keys(b.conq || {}).reduce((t, i) => t + PLANETS[i][2] / 1200, 0);
  function armyMult(b) { let m = 1 + (b.techs.rifles ? .3 : 0) + (b.techs.armor2 ? .3 : 0) + (b.techs.drones ? .4 : 0); const bl = slots(b).filter(o => o.m.k === "barracks"); if (bl.length) m *= bl.reduce((t, o) => t + lvm(o.m), 0) / bl.length * (1 + .1 * (bl.length - 1)); if (b.pl >= 12) m *= 1.15; return m; }
  const homeSol = b => Math.max(0, b.sol - (b.away || 0));
  function train(n) { const b = G; if (!b) return; const bars = sumLv(b, "barracks"); if (!bars) return say("Build a Barracks first."); const room = Math.floor(bars * 10) - b.sol - b.tq, civ = b.col - b.sol - b.tq - 2; n = Math.min(n, room, civ, Math.floor(b.cr / 60)); if (n < 1) return say(room < 1 ? "Your barracks are full. Build more barracks or upgrade them." : civ < 1 ? "You need more colonists first (2 stay as workers)." : "Not enough credits (60 each)."); b.cr -= 60 * n; b.tq += n; say("Training " + n + " soldier" + (n > 1 ? "s" : "") + "..."); warRender(); }
  function attack(i, frac) { const b = G; if (!b || b.war || b.conq[i]) return; const send = Math.floor(homeSol(b) * frac); if (send < 1) return say("You need soldiers first! Train some in the war room."); const p = PLANETS[i]; const hr = homeRk(b); b.war = { i, n: send, t: 0, dur: 14, rk: hr, A: hr.reduce((t, n, r) => t + n * RM[r], 0) * armyMult(b) * rnd(.9, 1.1), D: p[1] * rnd(.9, 1.1) }; b.away = send; say("Your " + send + " soldiers fly off to attack " + p[0] + "!"); warRender(); }
  function warStep(b, dt) {
    const ids = Object.keys(b.pb); b.nraid -= dt;
    if (ids.length && b.nraid <= 0) { b.nraid = rnd(150, 240); const id = ids[Math.floor(Math.random() * ids.length)], n = Math.min(12, 2 + Math.floor(b.t / 250)), nm = PLANETS[+id][0].split(" ")[0]; for (let k = 0; k < n; k++) b.raids.push({ base: id, x: CX(Math.floor(Math.random() * N)) + rnd(-20, 20), y: -20, vx: rnd(-10, 10), vy: rnd(55, 85), hp: 24 * (1 + b.t / 600), sp: 1 + k * 1.1 }); say("RAID! Enemy ships are attacking your " + nm + " base!"); banner("Enemy raid on " + nm + "! Watch it - build turrets there!", 4000); switchBase(id); }
    const bl = sumLv(b, "barracks"); if (b.tq > 0 && bl > 0) { b.tt -= dt; if (b.tt <= 0) { b.tt = 4 / bl; b.tq--; b.rk[0]++; b.sol++; addXp(b, 5); } }
    if (b.war) { b.war.t += dt; if (b.war.t >= b.war.dur) { const w = b.war, p = PLANETS[w.i], win = w.A > w.D, cf = win ? clamp(w.D / w.A * 0.7, 0.05, 0.7) : clamp(0.6 + (1 - w.A / w.D) * 0.4, 0.6, 1), dead = Math.round(w.n * cf); killLowest(b, dead); b.sol = sumRk(b); b.col = Math.max(2, b.col - dead); b.away = 0; b.war = null; const pr = promoteAfter(b, win ? 0.35 : 0.1);
        if (win) { b.conq[w.i] = 1; if (!b.pb[w.i]) { b.pb[w.i] = newBase(); b.nraid = Math.min(b.nraid, 50); } basesRender(); b.cr += p[2]; b.rs += p[3]; addXp(b, p[4]); say("VICTORY! You conquered " + p[0] + "! Loot: " + money(p[2]) + " credits. " + dead + " soldiers were lost, " + pr + " were promoted. You now RULE it - open its base with the buttons above the map!"); banner("You conquered " + p[0] + "! You rule it now - you got a new base!", 4500); } else { say("DEFEAT at " + p[0] + ". " + dead + " soldiers were lost. Train more and try again."); banner("Your army lost against " + p[0], 3500); } warRender(); } }
    b.ninv -= dt; if (b.ninv <= 0 && b.t > 420) { b.ninv = rnd(200, 320); const S = (8 + b.t / 16) * rnd(.8, 1.2), def = homePow(b) * armyMult(b) + sumLv(b, "turret") * 8 + sumLv(b, "rail") * 20 + (slots(b).some(o => o.m.k === "gshield" && o.base === "moon" && o.m.hp > 0) ? 30 : 0), who = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
      if (def >= S) { const g = Math.round(S * 4); b.cr += g; addXp(b, S / 2); say(who + " attacked your base, but your defenders won! Loot: " + money(g) + " credits."); banner(who + " attacked - you won!", 3000); } else { const lost = Math.min(3000, Math.round(b.cr * 0.1)), d = Math.min(3, Math.max(0, b.col - b.sol - 2)); b.cr -= lost; b.col -= d; const tg = b.s.filter(Boolean); if (tg.length) { const m = tg[Math.floor(Math.random() * tg.length)]; m.hp = Math.max(1, m.hp - 60); } say(who + " attacked and won! You lost " + money(lost) + " credits" + (d ? " and " + d + " colonists" : "") + ". Train more soldiers!"); banner(who + " attacked your base! Train more soldiers", 3500); } warRender(); }
  }
  let warSig = "";
  function warRender(force) {
    const b = G, w = $("war"); if (!w) return; if (!b) { w.innerHTML = '<p class="note">Land first.</p>'; return; }
    const bars = slots(b).filter(o => o.m.k === "barracks").length, cap = Math.floor(sumLv(b, "barracks") * 10), mult = armyMult(b), sig = [b.sol, b.tq, b.away, !!b.war, Object.keys(b.conq).join(), b.cr >= 60, bars, cap, b.col, Math.round(mult * 100), b.rk.join("."), Math.floor(b.cr / 100), b.view].join("|");
    if (!force && sig === warSig) return; warSig = sig;
    let h = `<p><b>Soldiers: ${b.sol}</b>${b.tq ? " (" + b.tq + " in training)" : ""} · Colonists ${b.col}/50<br>Army power: <b>${Math.round(homePow(b) * mult)}</b>${b.away ? " (+" + b.away + " away at war)" : ""}</p>`;
    h += bars ? `<p class="note">Barracks hold ${cap} soldiers. Training costs 60 credits each.</p><p><button id="tr1">Train 1</button> <button id="tr5">Train 5</button> <button id="tr10">Train 10</button></p>` : `<p class="note bad">Build a <b>Barracks</b> first to train your colonists as soldiers.</p>`;
    h += rankHtml(b, bars);
    if (b.war) h += `<p><b>Battle at ${esc(PLANETS[b.war.i][0])}!</b></p><div style="height:10px;background:#04060f;border-radius:6px;overflow:hidden"><div id="wbar" style="height:100%;width:0;background:#ff6a6a"></div></div>`;
    h += '<div class="list" style="max-height:300px;margin-top:6px">' + PLANETS.map((p, i) => { const done = b.conq[i]; return `<div class="it"><div class="tx"><b>${esc(p[0])}</b>${done ? ' <span class="good">Conquered</span>' : ""}<br><span class="note">Enemy power ${p[1]} · Loot ${money(p[2])} + ${p[3]} research${done ? " · pays you " + (p[2] / 1200).toFixed(1) + "/sec" : ""}</span></div>${done ? "" : `<button data-atk="${i}" data-f="1" ${b.war || homeSol(b) < 1 ? "disabled" : ""}>Attack</button>`}</div>`; }).join("") + "</div>";
    w.innerHTML = h; [["tr1", 1], ["tr5", 5], ["tr10", 10]].forEach(([id, n]) => { const e = $(id); if (e) e.onclick = () => train(n); }); w.querySelectorAll("[data-pr]").forEach(e => e.onclick = () => promote(+e.dataset.pr)); w.querySelectorAll("[data-atk]").forEach(e => e.onclick = () => attack(+e.dataset.atk, 1));
  }
  function landRaid(b, r) {
    const A = b.pb[r.base]; if (!A) return; const n = b.raids.filter(q => q.base === r.base && !q.dead).length + 1, pow = homePow(b) * armyMult(b), name = PLANETS[+r.base][0].split(" ")[0];
    if (Math.random() < Math.min(.7, pow / (30 * n))) { boom(b, r.x, GY - 10, 12, "#ff6a6a", r.base); return; }
    const col = clamp(Math.round((r.x - 90) / 70), 0, N - 1), dmg = (30 + b.t / 60) * (b.pl >= 10 ? 0.75 : 1); boom(b, r.x, GY - 4, 14, "#ff9a3a", r.base);
    let dome = null; for (let i = Math.max(0, col - 2); i <= Math.min(N - 1, col + 2); i++) { const m = A.s[i]; if (m && m.k === "dome" && m.hp > 0) { dome = m; break; } }
    if (dome) { dome.hp -= dmg; if (dome.hp <= 0) { A.s[A.s.indexOf(dome)] = null; say("A shield dome on " + name + " was destroyed!"); } return; }
    const m = A.s[col]; if (m) { m.hp -= dmg; if (m.hp <= 0) { say("Raiders destroyed your " + MODS[m.k].n + " on " + name + "!"); A.s[col] = null; boom(b, CX(col), GY - 20, 18, "#ff9a3a", r.base); } } else { b.cr = Math.max(0, b.cr - 80); }
  }
  function boom(b, x, y, n, col, base) { for (let i = 0; i < n; i++) b.parts.push({ x, y, vx: rnd(-90, 90), vy: rnd(-120, 10), l: rnd(.3, .8), c: col, base: base || "moon" }); }
  function hit(b, t) {
    const col = clamp(Math.round((t.x - 90) / 70), 0, N - 1), dmg = (22 + b.t / 80) * (b.pl >= 10 ? 0.75 : 1); boom(b, t.x, GY - 4, 14, "#c9b79c");
    let dome = null; for (let i = Math.max(0, col - 2); i <= Math.min(N - 1, col + 2); i++) { const m = b.s[i]; if (m && m.k === "dome" && m.hp > 0) { dome = m; break; } }
    if (dome) { dome.hp -= dmg; boom(b, t.x, GY - 30, 8, "#9be0ff"); if (dome.hp <= 0) { const di = b.s.indexOf(dome); b.s[di] = null; say("A shield dome was destroyed!"); } return; }
    const m = b.s[col]; if (m) { m.hp -= dmg; if (m.hp <= 0) { say("Your " + MODS[m.k].n + " was destroyed by a meteor!"); b.s[col] = null; boom(b, CX(col), GY - 20, 20, "#ff9a3a"); } }
  }

  // ---------- actions ----------
  function nextEmpty(b, row) { for (let i = 0; i < N; i++) if (!V(b)[row][i]) return { row, i }; return null; }
  function build(row, i, k) {
    const b = G, d = MODS[k]; if (!b || V(b)[row][i]) return; if (d.tech && !b.techs[d.tech]) return say("Research " + TECH[d.tech][1] + " first."); if (d.w === "s" && row !== "s") return say(d.n + " only goes on the surface."); if (d.w === "u" && row !== "u") return say(d.n + " only goes underground.");
    if (V(b) !== b && DEFENSE.includes(k)) return say("The Planet shield only works on the Moon base."); if (k === "gshield" && slots(b).some(o => o.m.k === "gshield" && o.base === (b.view || "moon"))) return say("This base already has a Planet shield - upgrade it instead! (Each base can have its own.)"); const cost = buildCost(b, row, k); if (b.cr < cost) return say("Not enough credits."); b.cr -= cost; const m = mk(k); m.max = m.hp = modMax(b, m); V(b)[row][i] = m; addXp(b, cost / 8); say("Built a " + d.n + "."); b.sel = nextEmpty(b, row) || { row, i }; save(); sideRender();
  }
  const PERKS = [[2, "Stock ticker lights flash on the building"], [3, "Golden roof"], [4, "+10% credits from every ore mine"], [5, "Lucky day: a bonus every 30 seconds"], [6, "Glowing hologram sign"], [7, "Auto-repair: heals all your buildings slowly"], [8, "Investor drone: a big bonus every 45 seconds"], [9, "Also makes 1 research point a second"], [10, "MOON BANK: +25% on ALL your credits"]];
  const upCost = m => Math.round(MODS[m.k].c * 0.8 * Math.pow(m.lv || 1, 1.5));
  function modPanel(s, m, row, i) {
    const b = G, lv = m.lv || 1, c = upCost(m), d = MODS[m.k], gun = m.k === "turret" || m.k === "rail";
    let h = `<h2>${esc(d.n.toUpperCase())} LEVEL ${lv}/10</h2><p class="note">Works ${Math.round((lvm(m) - 1) * 100)}% better than level 1 and has ${(lv - 1) * 20}% more health.${gun ? " Shoots faster and reaches further too." : ""}</p>`;
    if (m.k === "investor") h += `<p>Earns <b>${(1 + .25 * (lv - 1)).toFixed(2)} to ${(2 + .5 * (lv - 1)).toFixed(2)}</b> credits a second.</p><div class="list" style="max-height:170px">${PERKS.map(q => `<div class="it"><div class="tx"><b class="${lv >= q[0] ? "good" : ""}">Level ${q[0]}</b><br><span class="note">${esc(q[1])}</span></div><span class="note">${lv >= q[0] ? "Unlocked" : "Locked"}</span></div>`).join("")}</div>`;
    h += lv >= 10 ? "<p class='good'><b>Top level!</b></p>" : `<p><button class="go" id="bup" ${b.cr < c || b.pl < lv ? "disabled" : ""}>Upgrade to level ${lv + 1} - ${money(c)}</button></p>${b.pl < lv ? `<p class="note bad">You need to be player level ${lv} first. Earn XP by building, shooting meteors and growing your colony.</p>` : ""}`;
    s.insertAdjacentHTML("beforeend", h); if ($("bup")) $("bup").onclick = () => upMod(row, i);
  }
  function upMod(row, i) { const b = G, m = V(b)[row][i]; if (!m) return; const lv = m.lv || 1; if (lv >= 10) return; if (b.pl < lv) return say("Level yourself up first! You need player level " + lv + "."); const c = upCost(m); if (b.cr < c) return say("Not enough credits to upgrade."); b.cr -= c; m.lv = lv + 1; fixMax(b, m); m.hp = m.max; const pk = m.k === "investor" ? PERKS.find(q => q[0] === m.lv) : null; say(MODS[m.k].n + " is now level " + m.lv + "!" + (pk ? " New: " + pk[1] : "")); banner(MODS[m.k].n + " level " + m.lv + (pk ? ": " + pk[1] : ""), 2500); addXp(b, c / 10); save(); sideRender(); }
  function invBtn() { const bi = $("bup"); if (bi && G && G.sel) { const m = V(G)[G.sel.row][G.sel.i]; if (m) bi.disabled = G.cr < upCost(m) || G.pl < (m.lv || 1); } }
  function repair(row, i) { const b = G, m = V(b)[row][i]; if (!m) return; const c = Math.ceil((1 - m.hp / m.max) * MODS[m.k].c * 0.5); if (b.cr < c) return say("Not enough credits to repair."); b.cr -= c; m.hp = m.max; say("Repaired the " + MODS[m.k].n + "."); sideRender(); }
  function demolish(row, i) { const b = G, m = V(b)[row][i]; if (!m) return; b.cr += Math.round(MODS[m.k].c * 0.5); V(b)[row][i] = null; say("Removed the " + MODS[m.k].n + ", got half back."); b.sel = null; save(); sideRender(); }
  function research(k) { const b = G; if (!b || b.techs[k]) return; const c = TECH[k][0]; if (b.rs < c) return say("Not enough research points. Build science labs!"); b.rs -= c; b.techs[k] = 1; say("Research finished: " + TECH[k][1] + "!"); banner("Researched " + TECH[k][1], 2000); if (k === "armor") slots(b).forEach(o => fixMax(b, o.m)); save(); buildLists(); sideRender(); }

  // ---------- panels ----------
  function topbar() {
    if (!$("top").children.length) { $("top").innerHTML = '<b class="t">MOON BASE BUILDER</b>'; ["cr", "ips", "pw", "air", "food", "col", "res", "pl"].forEach(k => { const s = document.createElement("span"); s.className = "res"; s.title = { ips: "Total income per second", cr: "Credits", pw: "Power", air: "Air", food: "Food", col: "Colonists", res: "Research", pl: "Your level" }[k]; if (k === "ips") s.insertAdjacentHTML("beforeend", "<span>Income</span>"); else s.appendChild(icon(k)); s.insertAdjacentHTML("beforeend", '<b id="r-' + k + '">0</b>'); $("top").appendChild(s); }); $("top").insertAdjacentHTML("beforeend", '<span class="res" id="r-day"></span><span style="flex:1"></span><button id="newg">New game</button>'); $("newg").onclick = () => { if (confirm("Start a brand new moon base? Your old one will be deleted.")) { try { localStorage.removeItem(SAVE); } catch (e) {} startLanding(); } }; }
    const b = G; const set = (k, v) => { const e = $("r-" + k); if (e && e.textContent !== v) e.textContent = v; };
    set("cr", b ? money(b.cr) : "-"); set("ips", b && b.ips !== undefined ? "+" + (b.ips < 100 ? b.ips.toFixed(1) : money(b.ips)) + "/sec" : "-"); set("pw", b ? money(b.pw) + (b.pinfo ? " (" + (b.pinfo.P - b.pinfo.C >= 0 ? "+" : "") + Math.round(b.pinfo.P - b.pinfo.C) + ")" : "") : "-"); set("air", b ? money(b.air) : "-"); set("food", b ? money(b.food) : "-"); set("col", b ? b.col + "/" + (b.hous || 0) : "-"); set("res", b ? money(b.rs) : "-"); set("pl", b ? "Lv " + b.pl : "-");
    const de = $("r-day"); if (de) de.textContent = b ? (day(b) ? "Daytime" : "Night - solar is off") : "";
  }
  function buildLists() {
    const b = G; $("res").innerHTML = b ? '<p class="note">Build a Science lab to earn research points, then spend them here.</p>' + Object.keys(TECH).map(k => `<div class="it"><div class="tx"><b>${esc(TECH[k][1])}</b><br><span class="note">${b.techs[k] ? "Done" : TECH[k][0] + " research points"}</span></div><button data-r="${k}" ${b.techs[k] ? "disabled" : ""}>${b.techs[k] ? "Done" : "Research"}</button></div>`).join("") : '<p class="note">Land the rocket first (or press Skip landing). Research opens after that.</p>';
    $("res").querySelectorAll("[data-r]").forEach(e => e.onclick = () => research(e.dataset.r));
  }
  function sideRender() {
    const s = $("side"), b = G; if (!b) { s.innerHTML = "<h2>STEP 1: LAND THE ROCKET</h2><p class='note'>You can only build after you land. Hold <b>Space</b> (or Up) to fire the engine and use <b>Left</b>/<b>Right</b> to steer. Go slowly over the glowing pad.</p><p class='note'>Fuel: <b id='fuel'>100</b>%</p><p><button class='go' id='skipl'>Skip landing - start building now</button></p>"; $("skipl").onclick = () => beginBase(); return; }
    if (!b.sel) { const nd = b.pl >= PMAX ? 1 : xpNeed(b.pl); s.innerHTML = `<h2>YOU - LEVEL ${b.pl}${b.pl >= PMAX ? " (MAX)" : ""}</h2><div style="height:12px;background:#04060f;border-radius:6px;overflow:hidden;border:1px solid #3a4a9a"><div style="height:100%;width:${b.pl >= PMAX ? 100 : Math.min(100, b.px / nd * 100)}%;background:#6ad4ff"></div></div><p class="note">${b.pl >= PMAX ? "You are the Moon President!" : Math.floor(b.px) + " / " + nd + " XP - earn XP by building, upgrading, shooting meteors and growing your colony."} Your level lets you upgrade buildings to higher levels.</p><div class="list" style="max-height:150px">${PPERKS.map(q => `<div class="it"><div class="tx"><b class="${b.pl >= q[0] ? "good" : ""}">Level ${q[0]}</b><br><span class="note">${esc(q[1])}</span></div><span class="note">${b.pl >= q[0] ? "Unlocked" : "Locked"}</span></div>`).join("")}</div><p class="note">Colony ${b.col}/${GOAL} for Moon City. Click a building to upgrade it, or an empty spot to build.</p>`; return; }
    const { row, i } = b.sel, m = V(b)[row][i], where = row === "s" ? "Surface" : "Underground";
    if (m) { const d = MODS[m.k], rc = Math.ceil((1 - m.hp / m.max) * d.c * 0.5); s.innerHTML = `<h2>${esc(d.n.toUpperCase())}</h2><p class="note">${esc(d.d)}</p><p>Health ${Math.ceil(m.hp)}/${m.max} · Power use ${d.use}</p><p><button id="brep" ${m.hp >= m.max || b.cr < rc ? "disabled" : ""}>Repair ${money(rc)}</button> <button id="bdem">Remove (half back)</button></p>`; $("brep").onclick = () => repair(row, i); $("bdem").onclick = () => demolish(row, i); modPanel(s, m, row, i); return; }
    s.innerHTML = `<h2>BUILD - ${where} spot ${i + 1}</h2><div class="list" id="blist"></div>`;
    Object.keys(MODS).filter(k => { const w = MODS[k].w; return (w === "b" || w === row) && !(G.view !== "moon" && DEFENSE.includes(k)); }).forEach(k => { const d = MODS[k], cost = buildCost(b, row, k), lock = d.tech && !b.techs[d.tech], el = document.createElement("div"); el.className = "it"; const cvs = document.createElement("canvas"); cvs.width = 88; cvs.height = 76; el.appendChild(cvs); drawMod(cvs.getContext("2d"), k, 44, 70, k === "dome" ? .85 : 1, -.9, 0);
      el.insertAdjacentHTML("beforeend", `<div class="tx"><b>${esc(d.n)}</b><br><span class="note">${lock ? "Needs research: " + esc(TECH[d.tech][1]) : esc(d.d)}</span></div>`); const bt = document.createElement("button"); bt.textContent = money(cost); bt.disabled = lock || b.cr < cost; bt.onclick = () => build(row, i, k); el.appendChild(bt); $("blist").appendChild(el); });
  }

  // ---------- render ----------
  function render() {
    if (!G && !L) return; const t = performance.now() / 1000, b = G, night = b ? (1 - day(b)) : 0;
    const gr = X.createLinearGradient(0, 0, 0, GY); gr.addColorStop(0, "#02030c"); gr.addColorStop(1, night ? "#101a40" : "#1c2a66"); X.fillStyle = gr; X.fillRect(0, 0, W, H);
    stars.forEach(s => { X.globalAlpha = .5 + .5 * Math.sin(t * 2 + s[3]); X.fillStyle = "#fff"; X.fillRect(s[0], s[1], s[2], s[2]); }); X.globalAlpha = 1;
    X.fillStyle = "#3a7ad8"; X.beginPath(); X.arc(820, 80, 36, 0, 7); X.fill(); X.fillStyle = "#4caf50"; X.beginPath(); X.ellipse(808, 74, 14, 9, .4, 0, 7); X.ellipse(832, 92, 9, 6, -.3, 0, 7); X.fill(); X.fillStyle = "rgba(255,255,255,.35)"; X.beginPath(); X.ellipse(826, 66, 14, 4, .2, 0, 7); X.fill();
    // ground
    const pv = (b && b.view !== "moon" && b.pb[b.view]) ? PLANETS[+b.view][5] : null, mv = !pv; X.fillStyle = pv || "#a9a49a"; X.fillRect(0, GY, W, 22); X.fillStyle = pv || "#8d887f"; X.fillRect(0, GY + 22, W, H - GY - 22); if (pv) { X.fillStyle = "rgba(0,0,0,.28)"; X.fillRect(0, GY + 22, W, H - GY - 22); X.fillStyle = "rgba(0,0,0,.5)"; X.fillRect(0, GY + 40, W, H - GY - 40); } else { X.fillStyle = "#5a564f"; X.fillRect(0, GY + 40, W, H - GY - 40); }
    craters.forEach(c => { X.fillStyle = "#8a857c"; X.beginPath(); X.ellipse(c[0], c[1], c[2], c[3], 0, 0, 7); X.fill(); });
    X.strokeStyle = "#0b0f24"; X.lineWidth = 2; X.beginPath(); X.moveTo(0, GY); X.lineTo(W, GY); X.stroke();
    if (L) return renderLand(t);
    for (let i = 0; i < N; i++) {
      [["s", GY], ["u", 470]].forEach(([row, by]) => { const m = V(b)[row][i], hv = hover && hover.row === row && hover.i === i, sl = b.sel && b.sel.row === row && b.sel.i === i;
        if (row === "u") { X.fillStyle = "#3b3a44"; rr(X, CX(i) - 32, 388, 64, 82, 6); X.fill(); X.strokeStyle = "#0b0f24"; X.lineWidth = 2; X.stroke(); }
        if (!m) { X.strokeStyle = sl ? "#6ad4ff" : hv ? "#fff" : "rgba(255,255,255,.28)"; X.lineWidth = sl ? 3 : 2; X.setLineDash([5, 5]); if (row === "s") { rr(X, CX(i) - 30, GY - 60, 60, 60, 6); X.stroke(); } else { rr(X, CX(i) - 30, 392, 60, 74, 6); X.stroke(); } X.setLineDash([]); return; }
        if (m.k === "dome") { drawMod(X, "dome", CX(i), GY, 1.6); } else drawMod(X, m.k, CX(i), by, 1, m.ang, t, m.lv); if (sl || hv) { X.strokeStyle = sl ? "#6ad4ff" : "#fff"; X.lineWidth = 3; rr(X, CX(i) - 34, by - 62, 68, 64, 6); X.stroke(); }
        if (m.hp < m.max) { X.fillStyle = "#000"; X.fillRect(CX(i) - 24, by + 6 - (row === "u" ? 6 : 0) - (row === "s" ? 0 : 0), 48, 5); X.fillStyle = m.hp / m.max > .5 ? "#5cf08a" : m.hp / m.max > .25 ? "#ffd54f" : "#ff6f6a"; X.fillRect(CX(i) - 24, by + 6 - (row === "u" ? 6 : 0), 48 * m.hp / m.max, 5); } });
    }
    // underground label
    X.fillStyle = "rgba(255,255,255,.35)"; X.font = "12px system-ui"; X.fillText("UNDERGROUND (safe from meteors)", 10, 380); if (pv) { X.fillStyle = "#fff"; X.font = "bold 14px system-ui"; X.fillText(PLANETS[+b.view][0].toUpperCase() + " BASE - " + PBONUS[+b.view][2], 14, 24); }
    const gs = slots(b).find(o => o.m.k === "gshield" && o.base === (b.view || "moon") && o.m.hp > 0);
    if (gs) { const f = gs.m.hp / gs.m.max, fl = gs.m.fl > 0 ? 0.3 : 0; X.save(); X.beginPath(); X.ellipse(480, GY, 450, 150, 0, Math.PI, 0); X.closePath(); X.fillStyle = "rgba(100,200,255," + (0.06 + 0.07 * f + fl) + ")"; X.fill(); X.strokeStyle = "rgba(150,235,255," + (0.35 + 0.45 * f + fl) + ")"; X.lineWidth = 3; X.stroke(); X.fillStyle = "#cfefff"; X.font = "bold 12px system-ui"; X.fillText("PLANET SHIELD " + Math.round(gs.m.hp).toLocaleString() + " / " + gs.m.max.toLocaleString(), 372, GY - 156); X.restore(); }
    const nsol = Math.round(b.people.length * (homeSol(b) / Math.max(1, b.col)));
    const rl = []; homeRk(b).forEach((n, r) => { for (let q = 0; q < n; q++) rl.unshift(r); });
    (mv ? b.people : []).forEach((p, k) => { const sd = k < nsol, RC = ["#d32f2f", "#ef6c00", "#fbc02d", "#7cb342", "#42a5f5", "#ab47bc"]; X.fillStyle = sd ? RC[rl[Math.floor(k * rl.length / Math.max(1, nsol))] || 0] : p.c; X.beginPath(); X.arc(p.x, GY - 8, 3.2, 0, 7); X.fill(); X.fillRect(p.x - 2.5, GY - 5, 5, 6); if (sd) { X.strokeStyle = "#222"; X.lineWidth = 1.5; X.beginPath(); X.moveTo(p.x, GY - 3); X.lineTo(p.x + p.d * 7, GY - 7); X.stroke(); } });
    if (b.war && mv) { const pw = PLANETS[b.war.i], f = b.war.t / b.war.dur; X.save(); X.fillStyle = pw[5]; X.strokeStyle = "#0b0f24"; X.lineWidth = 2; X.beginPath(); X.arc(690, 70, 24, 0, 7); X.fill(); X.stroke(); X.fillStyle = "#fff"; X.font = "bold 12px system-ui"; X.fillText(pw[0], 690 - X.measureText(pw[0]).width / 2, 112);
      for (let k = 0; k < 6; k++) { const q = clamp(f * 1.4 - k * .05, 0, 1), x = 480 + 210 * q + Math.sin(k) * 8, y = (GY - 20) + (70 - (GY - 20)) * q; X.fillStyle = "#e0e6ff"; X.beginPath(); X.moveTo(x, y - 5); X.lineTo(x + 4, y + 4); X.lineTo(x - 4, y + 4); X.closePath(); X.fill(); X.stroke(); }
      if (f > .35) for (let k = 0; k < 5; k++) { X.strokeStyle = k % 2 ? "#ff6a6a" : "#6ad4ff"; X.lineWidth = 2; X.beginPath(); X.moveTo(640 + Math.random() * 30, 55 + Math.random() * 30); X.lineTo(690 + Math.random() * 30 - 15, 70 + Math.random() * 30 - 15); X.stroke(); } X.restore(); }
    (mv ? b.mets : []).forEach(m => { const g2 = X.createLinearGradient(m.x - m.vx * .4, m.y - m.vy * .4, m.x, m.y); g2.addColorStop(0, "rgba(255,140,50,0)"); g2.addColorStop(1, "rgba(255,160,60,.9)"); X.strokeStyle = g2; X.lineWidth = m.r * 1.2; X.beginPath(); X.moveTo(m.x - m.vx * .4, m.y - m.vy * .4); X.lineTo(m.x, m.y); X.stroke(); X.fillStyle = "#7a6a5a"; X.strokeStyle = "#0b0f24"; X.lineWidth = 2; X.beginPath(); X.arc(m.x, m.y, m.r, 0, 7); X.fill(); X.stroke(); });
    b.raids.filter(r => r.base === b.view && r.sp <= 0).forEach(r => { X.save(); X.translate(r.x, r.y); X.strokeStyle = "#0b0f24"; X.lineWidth = 2; X.fillStyle = "rgba(255,120,60,.55)"; X.beginPath(); X.moveTo(-5, -4); X.lineTo(5, -4); X.lineTo(0, -22); X.closePath(); X.fill(); X.fillStyle = "#8a2a3a"; X.beginPath(); X.ellipse(0, 0, 13, 6, 0, 0, 7); X.fill(); X.stroke(); X.fillStyle = "#ff8a80"; X.beginPath(); X.arc(0, -3, 5, Math.PI, 0); X.fill(); X.stroke(); X.restore(); });
    if (b.raids.some(r => r.base === b.view)) { X.fillStyle = Math.floor(t * 4) % 2 ? "#ff6a6a" : "#ffd54f"; X.font = "bold 18px system-ui"; X.fillText("ENEMY RAID!", 14, 50); }
    b.beams.filter(q => (q.base || "moon") === b.view).forEach(q => { X.strokeStyle = q.c; X.lineWidth = 3; X.beginPath(); X.moveTo(q.x1, q.y1); X.lineTo(q.x2, q.y2); X.stroke(); });
    b.parts.filter(p => (p.base || "moon") === b.view).forEach(p => { X.globalAlpha = clamp(p.l * 2, 0, 1); X.fillStyle = p.c; X.fillRect(p.x - 2, p.y - 2, 4, 4); }); X.globalAlpha = 1;
    if (night) { X.fillStyle = "rgba(5,10,40,.35)"; X.fillRect(0, 0, W, GY); }
  }
  function renderLand(t) {
    X.fillStyle = "rgba(106,212,255,.35)"; X.fillRect(410, GY - 4, 140, 6); X.fillStyle = "#6ad4ff"; X.fillRect(410, GY - 4, 140, 3); X.fillStyle = "#fff"; X.font = "13px system-ui"; X.fillText("LANDING PAD", 430, GY + 20);
    const r = L; X.save(); X.translate(r.x, r.y); X.lineWidth = 2; X.strokeStyle = "#0b0f24";
    if (r.st === "crash") { for (let i = 0; i < 12; i++) { X.fillStyle = i % 2 ? "#ff9a3a" : "#ffd54f"; X.beginPath(); X.arc(Math.cos(i) * (r.t * 40 + 10), 26 + Math.sin(i * 2) * (r.t * 22), 6, 0, 7); X.fill(); } X.restore(); return; }
    if (r.th && r.st === "fly") { X.fillStyle = "#ffb74d"; X.beginPath(); X.moveTo(-6, 22); X.lineTo(6, 22); X.lineTo(0, 40 + Math.random() * 12); X.closePath(); X.fill(); }
    poly(X, [[-12, 14], [-22, 28], [-12, 24]], "#e53935"); poly(X, [[12, 14], [22, 28], [12, 24]], "#e53935"); box(X, -10, -22, 20, 46, "#f0f0f5", 8); poly(X, [[-10, -16], [0, -34], [10, -16]], "#e53935"); dot(X, 0, -4, 5, "#58b9ff"); X.restore();
    X.fillStyle = "#04060f"; X.fillRect(10, 10, 170, 56); X.fillStyle = "#fff"; X.font = "13px system-ui"; X.fillText("Fuel " + Math.round(r.fuel) + "%", 18, 28); X.fillText("Falling speed " + Math.round(r.vy), 18, 44); X.fillStyle = r.vy < 48 ? "#5cf08a" : "#ff6f6a"; X.fillText(r.vy < 48 ? "Speed OK" : "Too fast!", 18, 60);
    const f = $("fuel"); if (f) f.textContent = Math.round(r.fuel);
  }

  // ---------- input ----------
  const KM = { ArrowUp: "up", " ": "up", w: "up", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
  addEventListener("keydown", e => { const k = KM[e.key]; if (k && L) { keys[k] = true; e.preventDefault(); } }); addEventListener("keyup", e => { const k = KM[e.key]; if (k) keys[k] = false; });
  [["bl", "left"], ["bt", "up"], ["br", "right"]].forEach(([id, k]) => { const e = $(id); e.onpointerdown = ev => { keys[k] = true; e.setPointerCapture(ev.pointerId); }; e.onpointerup = e.onpointercancel = () => { keys[k] = false; }; });
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  function slotAt(px, py) { for (let i = 0; i < N; i++) { if (Math.abs(px - CX(i)) < 34) { if (py > GY - 66 && py < GY + 6) return { row: "s", i }; if (py > 388 && py < 472) return { row: "u", i }; } } return null; }
  cv.addEventListener("pointermove", e => { const p = pos(e); hover = G ? slotAt(p[0], p[1]) : null; });
  cv.addEventListener("pointerdown", e => { if (!G) return; const p = pos(e), s = slotAt(p[0], p[1]); G.sel = s; sideRender(); });

  // ---------- loop ----------
  let last = performance.now(); setInterval(() => { const n = performance.now(), dt = Math.min(.1, (n - last) / 1000); last = n; step(dt); }, 33);
  (function frame() { render(); shown++; if (shown % 8 === 0) { topbar(); invBtn(); if (G && G.sel) { const m = V(G)[G.sel.row][G.sel.i]; const cur = $("brep"); if (m && cur) { const need = m.hp < m.max && G.cr >= Math.ceil((1 - m.hp / m.max) * MODS[m.k].c * .5); if (cur.disabled === need) sideRender(); } else if (!m && !$("blist")) sideRender(); } } if (G && shown % 8 === 0) { warRender(); const wb = $("wbar"); if (wb && G.war) wb.style.width = Math.min(100, G.war.t / G.war.dur * 100) + "%"; }
    if (shown % 40 === 0 && G) { buildLists(); if (!G.sel) sideRender(); } requestAnimationFrame(frame); })();
  addEventListener("pagehide", save);
  try { const s = JSON.parse(localStorage.getItem(SAVE) || "null"); if (s && s.s && s.u) { G = Object.assign(fresh(), s); G.mets = []; G.parts = []; G.beams = []; G.people = []; G.spawn = []; G.war = null; G.away = 0; G.raids = []; G.view = "moon"; if (sumRk(G) === 0 && G.sol > 0) G.rk[0] = G.sol; G.pl = G.pl || 1; G.px = G.px || 0; G.next = G.t + 40; if (!G.sel) G.sel = nextEmpty(G, "s"); $("hint").textContent = "Welcome back! Click a spot to build. Meteors are coming."; } } catch (e) {}
  topbar(); if (G) { buildLists(); sideRender(); basesRender(); } else startLanding();
  window.MB = { train, attack, warRender, PLANETS, get G() { return G; }, get L() { return L; }, step, build, research, MODS, TECH, startLanding, beginBase, keys };
})();
