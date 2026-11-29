// EXLAB engine: draws sprites + 500 characters and runs the block scripts (a tiny game engine).
(function () {
  const B = window.EXB, W = 480, H = 360, HALF_W = W / 2, HALF_H = H / 2;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------------- drawing ----------------
  function path(x, s, r) { // vector shapes, drawn around (0,0), radius r
    x.beginPath();
    switch (s) {
      case "circle": x.arc(0, 0, r, 0, 7); break;
      case "square": x.rect(-r * .85, -r * .85, r * 1.7, r * 1.7); break;
      case "triangle": x.moveTo(0, -r); x.lineTo(r, r * .8); x.lineTo(-r, r * .8); x.closePath(); break;
      case "star": for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; i ? x.lineTo(Math.cos(a) * q, Math.sin(a) * q) : x.moveTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); break;
      case "heart": x.moveTo(0, r * .9); x.bezierCurveTo(-r * 1.3, r * .1, -r * .8, -r * .9, 0, -r * .35); x.bezierCurveTo(r * .8, -r * .9, r * 1.3, r * .1, 0, r * .9); break;
      case "diamond": x.moveTo(0, -r); x.lineTo(r * .7, 0); x.lineTo(0, r); x.lineTo(-r * .7, 0); x.closePath(); break;
      case "hexagon": for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; i ? x.lineTo(Math.cos(a) * r, Math.sin(a) * r) : x.moveTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); break;
      case "plus": x.rect(-r * .3, -r, r * .6, r * 2); x.rect(-r, -r * .3, r * 2, r * .6); break;
      case "arrow": x.moveTo(0, -r); x.lineTo(r * .9, 0); x.lineTo(r * .35, 0); x.lineTo(r * .35, r); x.lineTo(-r * .35, r); x.lineTo(-r * .35, 0); x.lineTo(-r * .9, 0); x.closePath(); break;
      case "bolt": x.moveTo(r * .3, -r); x.lineTo(-r * .6, r * .1); x.lineTo(-r * .05, r * .1); x.lineTo(-r * .3, r); x.lineTo(r * .6, -r * .15); x.lineTo(r * .05, -r * .15); x.closePath(); break;
      case "moon": x.arc(0, 0, r, .5, Math.PI * 2 - .5); x.arc(r * .4, 0, r * .8, Math.PI * 2 - 1.2, 1.2, true); x.closePath(); break;
      case "cloud": x.arc(-r * .4, r * .1, r * .45, 0, 7); x.arc(r * .1, -r * .25, r * .55, 0, 7); x.arc(r * .5, r * .15, r * .45, 0, 7); x.rect(-r * .4, r * .1, r * .9, r * .5); break;
      case "rocket": x.moveTo(0, -r); x.quadraticCurveTo(r * .6, -r * .4, r * .4, r * .5); x.lineTo(r * .8, r * .9); x.lineTo(r * .25, r * .6); x.lineTo(-r * .25, r * .6); x.lineTo(-r * .8, r * .9); x.lineTo(-r * .4, r * .5); x.quadraticCurveTo(-r * .6, -r * .4, 0, -r); break;
      case "ship": x.moveTo(-r, r * .1); x.lineTo(r, r * .1); x.lineTo(r * .6, r * .7); x.lineTo(-r * .6, r * .7); x.closePath(); x.moveTo(0, r * .1); x.lineTo(0, -r); x.lineTo(r * .7, r * .1); break;
      case "house": x.rect(-r * .7, -r * .1, r * 1.4, r * .9); x.moveTo(-r * .9, -r * .1); x.lineTo(0, -r); x.lineTo(r * .9, -r * .1); x.closePath(); break;
      case "tree": x.rect(-r * .15, r * .3, r * .3, r * .6); x.moveTo(0, -r); x.lineTo(r * .7, r * .4); x.lineTo(-r * .7, r * .4); x.closePath(); break;
      case "flower": for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.moveTo(Math.cos(a) * r * .5 + r * .35, Math.sin(a) * r * .5); x.arc(Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .35, 0, 7); } break;
      case "car": x.rect(-r, -r * .1, r * 2, r * .6); x.moveTo(-r * .6, -r * .1); x.lineTo(-r * .3, -r * .6); x.lineTo(r * .4, -r * .6); x.lineTo(r * .7, -r * .1); x.closePath(); break;
      case "ufo": x.ellipse(0, r * .15, r, r * .35, 0, 0, 7); x.moveTo(-r * .4, r * .05); x.arc(0, r * .05, r * .4, Math.PI, 0); break;
      case "gem": x.moveTo(-r * .6, -r * .5); x.lineTo(r * .6, -r * .5); x.lineTo(r, 0); x.lineTo(0, r); x.lineTo(-r, 0); x.closePath(); break;
      default: x.arc(0, 0, r, 0, 7);
    }
  }
  function drawShape(x, s, r, color) { path(x, s, r); x.fillStyle = color; x.fill(); x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = Math.max(1, r * .08); x.stroke(); if (s === "car") { [-.5, .5].forEach(o => { x.beginPath(); x.arc(o * r, r * .5, r * .22, 0, 7); x.fillStyle = "#222"; x.fill(); }); } if (s === "ufo") { x.beginPath(); x.arc(0, -r * .02, r * .38, Math.PI, 0); x.fillStyle = "rgba(180,230,255,.8)"; x.fill(); } }
  // 500 characters = 20 kinds x 25 colours, all drawn with vector shapes (no pictures needed)
  function drawChar(x, ci, r) {
    const c = B.CHARS[ci] || B.CHARS[0], p = B.PALS[c.pal], main = p[1], light = p[2], k = B.KINDS[c.kind], dark = "rgba(0,0,0,.4)";
    const ln = () => { x.strokeStyle = "#14141a"; x.lineWidth = Math.max(1, r * .07); x.stroke(); };
    const fill = col => { x.fillStyle = col; x.fill(); ln(); };
    const circ = (cx, cy, rr, col) => { x.beginPath(); x.arc(cx, cy, rr, 0, 7); fill(col); };
    const rect = (cx, cy, w, h, col) => { x.beginPath(); x.rect(cx - w / 2, cy - h / 2, w, h); fill(col); };
    const tri = (a, b, c2, d, e, f, col) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.lineTo(e, f); x.closePath(); fill(col); };
    const eyes = (dy, sp, er) => { [-1, 1].forEach(d => { circ(d * sp, dy, er, "#fff"); circ(d * sp, dy, er * .5, "#14141a"); }); };
    // body
    if (["robot", "knight", "astronaut", "ninja"].includes(k)) rect(0, r * .2, r * 1.2, r * 1.2, main); else if (k === "ghost") { x.beginPath(); x.arc(0, -r * .05, r * .65, Math.PI, 0); x.lineTo(r * .65, r * .8); for (let i = 0; i < 4; i++) x.lineTo(r * .65 - (i + 1) * r * .325, i % 2 ? r * .8 : r * .55); x.closePath(); fill(light); } else if (k === "fish") { x.beginPath(); x.ellipse(0, 0, r * .8, r * .5, 0, 0, 7); fill(main); tri(r * .7, 0, r * 1.1, -r * .45, r * 1.1, r * .45, light); } else circ(0, r * .15, r * .7, main);
    // kind extras
    if (k === "robot") { rect(0, -r * .6, r * .9, r * .6, light); x.beginPath(); x.moveTo(0, -r * .9); x.lineTo(0, -r * 1.1); ln(); circ(0, -r * 1.12, r * .1, "#e53935"); eyes(-r * .6, r * .22, r * .13); rect(0, r * .35, r * .6, r * .12, "#14141a"); }
    else if (k === "alien") { circ(0, -r * .45, r * .55, main); tri(-r * .3, -r * .9, -r * .55, -r * 1.25, -r * .05, -r * .95, main); tri(r * .3, -r * .9, r * .55, -r * 1.25, r * .05, -r * .95, main); eyes(-r * .45, r * .25, r * .17); }
    else if (["cat", "dog", "bear", "bunny"].includes(k)) { circ(0, -r * .3, r * .5, main); if (k === "cat") { tri(-r * .5, -r * .5, -r * .25, -r * .95, -r * .05, -r * .65, main); tri(r * .5, -r * .5, r * .25, -r * .95, r * .05, -r * .65, main); } else if (k === "dog") { circ(-r * .55, -r * .35, r * .22, light); circ(r * .55, -r * .35, r * .22, light); } else if (k === "bear") { circ(-r * .42, -r * .75, r * .2, main); circ(r * .42, -r * .75, r * .2, main); } else { rect(-r * .22, -r * 1.0, r * .2, r * .6, light); rect(r * .22, -r * 1.0, r * .2, r * .6, light); } eyes(-r * .35, r * .22, r * .11); circ(0, -r * .15, r * .1, "#14141a"); }
    else if (k === "monster") { eyes(-r * .1, r * .22, r * .17); tri(-r * .45, -r * .35, -r * .3, -r * .85, -r * .15, -r * .4, light); tri(r * .45, -r * .35, r * .3, -r * .85, r * .15, -r * .4, light); rect(0, r * .35, r * .6, r * .16, "#fff"); }
    else if (k === "ghost") { eyes(-r * .1, r * .25, r * .14); circ(0, r * .25, r * .12, "#14141a"); }
    else if (k === "knight") { rect(0, -r * .55, r * .8, r * .7, light); rect(0, -r * .55, r * .7, r * .1, "#14141a"); tri(0, -r * 1.15, -r * .12, -r * .9, r * .12, -r * .9, "#e53935"); }
    else if (k === "wizard") { circ(0, -r * .35, r * .45, "#ffd9b0"); tri(-r * .6, -r * .6, 0, -r * 1.5, r * .6, -r * .6, main); eyes(-r * .3, r * .18, r * .09); x.beginPath(); x.moveTo(-r * .3, r * .1); x.lineTo(0, r * .7); x.lineTo(r * .3, r * .1); fill(light); }
    else if (k === "ninja") { circ(0, -r * .5, r * .45, "#222"); rect(0, -r * .5, r * .7, r * .2, "#ffd9b0"); eyes(-r * .5, r * .17, r * .07); rect(0, -r * .1, r * 1.1, r * .12, "#e53935"); }
    else if (k === "pirate") { circ(0, -r * .35, r * .5, "#ffd9b0"); tri(-r * .65, -r * .6, 0, -r * 1.1, r * .65, -r * .6, "#14141a"); circ(r * .18, -r * .35, r * .12, "#14141a"); circ(-r * .18, -r * .35, r * .08, "#14141a"); rect(0, r * .2, r * 1.0, r * .12, "#fff"); }
    else if (k === "astronaut") { circ(0, -r * .45, r * .6, light); circ(0, -r * .45, r * .42, "#1a2a5a"); circ(-r * .12, -r * .55, r * .1, "rgba(255,255,255,.7)"); }
    else if (k === "dragon") { tri(-r * .5, -r * .3, -r * 1.0, -r * .8, -r * .1, -r * .1, light); tri(r * .5, -r * .3, r * 1.0, -r * .8, r * .1, -r * .1, light); eyes(-r * .1, r * .25, r * .13); tri(-r * .15, -r * .55, 0, -r * .95, r * .15, -r * .55, "#e53935"); circ(0, r * .35, r * .15, light); }
    else if (k === "fish") { circ(-r * .45, -r * .08, r * .12, "#fff"); circ(-r * .45, -r * .08, r * .06, "#14141a"); rect(0, 0, r * .12, r * .6, light); }
    else if (k === "bird") { tri(-r * .1, -r * .15, -r * .55, -r * .05, -r * .1, r * .1, "#ffb300"); eyes(-r * .3, r * .22, r * .11); tri(-r * .6, r * .2, -r * 1.0, -r * .1, -r * .6, -r * .1, light); }
    else if (k === "frog") { circ(-r * .35, -r * .65, r * .24, main); circ(r * .35, -r * .65, r * .24, main); circ(-r * .35, -r * .68, r * .12, "#fff"); circ(r * .35, -r * .68, r * .12, "#fff"); circ(-r * .35, -r * .68, r * .06, "#14141a"); circ(r * .35, -r * .68, r * .06, "#14141a"); rect(0, r * .15, r * .8, r * .1, "#14141a"); }
    else if (k === "penguin") { x.beginPath(); x.ellipse(0, r * .2, r * .45, r * .55, 0, 0, 7); fill(light); eyes(-r * .35, r * .2, r * .1); tri(-r * .12, -r * .15, r * .12, -r * .15, 0, r * .05, "#ffb300"); }
    else if (k === "owl") { circ(-r * .28, -r * .3, r * .28, "#fff"); circ(r * .28, -r * .3, r * .28, "#fff"); circ(-r * .28, -r * .3, r * .13, "#14141a"); circ(r * .28, -r * .3, r * .13, "#14141a"); tri(-r * .1, -r * .1, r * .1, -r * .1, 0, r * .1, "#ffb300"); tri(-r * .6, -r * .75, -r * .35, -r * .5, -r * .65, -r * .4, main); tri(r * .6, -r * .75, r * .35, -r * .5, r * .65, -r * .4, main); }
    else if (k === "dino") { for (let i = -2; i <= 2; i++) tri(i * r * .25 - r * .1, -r * .5, i * r * .25, -r * .9 + Math.abs(i) * r * .1, i * r * .25 + r * .1, -r * .5, light); eyes(-r * .1, r * .25, r * .12); rect(0, r * .35, r * .5, r * .1, "#14141a"); }
  }
  window.EXE = { drawShape, drawChar, W, H, custom, getImg };

  // ---------------- the game runner ----------------
  // blocks you type yourself: {cu:"say"|"msg"|"move", text, secs, dir, steps}
  const DIRS = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };
  function custom(it) {
    const n = v => Math.max(0, Math.min(100000, +v || 0));
    if (it.cu === "say") return { op: "say", a: [String(it.text || "").slice(0, 120), n(it.secs), 0], t: 'say "' + String(it.text || "").slice(0, 120) + '" for ' + n(it.secs) + " sec", cat: "Say" };
    if (it.cu === "msg") return { op: "msg", a: [String(it.text || "").slice(0, 60), n(it.secs) || 2], t: 'big message "' + String(it.text || "").slice(0, 60) + '" for ' + (n(it.secs) || 2) + " sec", cat: "Say" };
    if (it.cu === "move") { const d = DIRS[it.dir] || DIRS.right; return { op: "mv", a: [d[0], d[1], n(it.steps)], t: "move " + (DIRS[it.dir] ? it.dir : "right") + " " + n(it.steps) + " steps", cat: "Motion" }; }
    return null;
  }
  const imgs = {};
  function getImg(u) { let i = imgs[u]; if (!i) { i = imgs[u] = new Image(); i.onload = () => { if (window.EXE && window.EXE.redraw) window.EXE.redraw(); }; i.src = u; } return i; }
  function compile(list) { // flat list of {id} -> scripts (split at hats), nested with begin/end
    const scripts = []; let cur = null;
    list.forEach(it => { const b = it.cu ? custom(it) : B.BLOCKS[it.id]; if (!b) return; if (b.hat) { cur = { hat: b, nodes: [] }; scripts.push(cur); cur.stack = [cur.nodes]; } else if (cur) { const top = cur.stack[cur.stack.length - 1]; if (b.end) { if (cur.stack.length > 1) cur.stack.pop(); } else if (b.op === "else") { top.push({ b }); } else { const n = { b }; if (b.begin) { n.body = []; top.push(n); cur.stack.push(n.body); } else top.push(n); } } });
    return scripts;
  }
  function Game(canvas, project, hooks) {
    const x = canvas.getContext("2d"), G = this; G.hooks = hooks || {};
    G.score = 0; G.lives = 3; G.vars = {}; G.t = 0; G.over = null; G.keys = {}; G.mouse = { x: 0, y: 0 }; G.bg = ["#14204a", "#3a5aa8"]; G.parts = []; G.shake = 0; G.msg = null; G.running = true; G.sprites = []; G.runners = []; G.hatTimers = []; G.touching = {}; G.fired = {};
    let audio = null; const unlock = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {} }; G.unlock = unlock; unlock();
    const tone = (f, d, type, vol) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type || "square"; o.frequency.value = f; g.gain.value = vol; o.connect(g); g.connect(audio.destination); o.start(); g.gain.setValueAtTime(vol, audio.currentTime); g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + d); o.stop(audio.currentTime + d + .05); };
    const beep = (f, d, type, vol) => { try { unlock(); vol = vol || .12; tone(f, d, type, vol); if (f < 260) { tone(f * 4, d, "triangle", vol * .8); tone(f * 8, d, "sine", vol * .5); } } catch (e) {} }; // very low notes get higher overtones so small speakers can play them
    const SFX = { beep: [660, .15, "square"], boop: [330, .2, "triangle"], zap: [900, .12, "sawtooth"], boom: [90, .4, "sawtooth"], pop: [500, .08, "sine"], coin: [1200, .2, "square"], jump: [420, .2, "triangle"], laser: [1400, .15, "sawtooth"], alarm: [800, .5, "square"], win: [880, .6, "triangle"], lose: [200, .6, "sawtooth"], whoosh: [250, .3, "sine"] };
    const mk = (d, isClone) => ({ def: d, name: d.name, n: d.n, x: d.x, y: d.y, dir: d.dir || 90, size: d.size || 100, color: d.color, shape: d.shape, ch: d.ch, img: d.img || null, vx: 0, vy: 0, grav: 0, bounce: 0, fric: 0, floor: 0, visible: d.visible !== false, ghost: 0, say: "", sayT: 0, think: 0, flip: 1, ai: null, clone: !!isClone, dead: false, spin: 0, pulse: 0, ground: false, scripts: compile(d.blocks || []), ox: d.x, oy: d.y });
    G.bgImg = project.bgImg || null;
    project.sprites.forEach(d => G.sprites.push(mk(d)));
    const radius = s => 20 * s.size / 100;
    const touching = (a, b) => a !== b && a.visible && b.visible && !a.dead && !b.dead && Math.hypot(a.x - b.x, a.y - b.y) < (radius(a) + radius(b)) * .9;
    const byN = n => G.sprites.find(s => s.n === n && !s.dead);
    function cond(s, c) {
      const k = c[0];
      if (k === "edge") return Math.abs(s.x) > HALF_W - radius(s) || Math.abs(s.y) > HALF_H - radius(s);
      if (k === "any") return G.sprites.some(o => touching(s, o));
      if (k === "touch") return G.sprites.some(o => o.n === c[1] && touching(s, o));
      if (k === "key") return !!G.keys[c[1]];
      if (k === "chance") return Math.random() * 100 < c[1];
      const cmp = (v, o, n) => o === ">" ? v > n : o === "<" ? v < n : v === n;
      if (k === "score") return cmp(G.score, c[1], c[2]); if (k === "lives") return cmp(G.lives, c[1], c[2]); if (k === "x") return cmp(s.x, c[1], c[2]); if (k === "y") return cmp(s.y, c[1], c[2]);
      if (k === "var") return cmp(G.vars[c[1]] || 0, c[2], c[3]);
      return false;
    }
    function spawnAt(s, place, color) {
      const c = mk(Object.assign({}, s.def, { blocks: s.def.blocks }), true); c.color = color || s.color; c.shape = s.shape; c.ch = s.ch; c.img = s.img; c.size = s.size; c.n = s.n; c.name = s.name; c.dir = s.dir; c.ai = null; c.visible = true; c.grav = s.grav; c.floor = s.floor;
      const r = rnd, d = s.dir * Math.PI / 180, f = [Math.sin(d), Math.cos(d)];
      const P = [[0, HALF_H - 20], [0, -HALF_H + 20], [-HALF_W + 20, 0], [HALF_W - 20, 0], [0, 0], [r(-200, 200), r(-150, 150)], [-HALF_W + 30, HALF_H - 30], [HALF_W - 30, HALF_H - 30], [-HALF_W + 30, -HALF_H + 30], [HALF_W - 30, -HALF_H + 30], [r(-HALF_W + 20, HALF_W - 20), HALF_H - 20], [-HALF_W + 20, r(-HALF_H + 20, HALF_H - 20)], [HALF_W - 20, r(-HALF_H + 20, HALF_H - 20)], [s.x, s.y], [s.x, s.y + 40], [s.x, s.y - 40], [s.x + f[0] * 40, s.y + f[1] * 40], [s.x - f[0] * 40, s.y - f[1] * 40], null, null][place];
      if (place === 18) { const a = r(0, 6.28); c.x = s.x + Math.cos(a) * 70; c.y = s.y + Math.sin(a) * 70; } else if (place === 19) { c.x = r(-HALF_W + 30, HALF_W - 30); c.y = s.y; } else { c.x = P[0]; c.y = P[1]; }
      c.scripts = compile(s.def.blocks || []); c.scripts = c.scripts.filter(sc => !["start", "every", "score"].includes(sc.hat.a[0])); G.sprites.push(c); G.sprites.length > 400 && G.sprites.splice(0, 1);
      c.scripts.filter(sc => sc.hat.a[0] === "clone").forEach(sc => G.start(c, sc));
    }
    function* exec(s, nodes) {
      for (const nd of nodes) {
        if (s.dead || G.over) return; const b = nd.b, a = b.a;
        switch (b.op) {
          case "mv": s.x += a[0] * a[2]; s.y += a[1] * a[2]; break;
          case "fwd": { const d = s.dir * Math.PI / 180; s.x += Math.sin(d) * a[0]; s.y += Math.cos(d) * a[0]; break; }
          case "turn": s.dir = (s.dir + a[0] + 360) % 360; break; case "point": s.dir = a[0]; break;
          case "pointat": { const o = byN(a[0]); if (o) s.dir = (Math.atan2(o.x - s.x, o.y - s.y) * 180 / Math.PI + 360) % 360; break; }
          case "goto": if (a[0] === "rand") { s.x = rnd(-HALF_W + 20, HALF_W - 20); s.y = rnd(-HALF_H + 20, HALF_H - 20); } else { s.x = a[0]; s.y = a[1]; } break;
          case "glide": { const x0 = s.x, y0 = s.y, fr = Math.max(1, Math.round(a[2] * 60)); for (let i = 1; i <= fr; i++) { s.x = x0 + (a[0] - x0) * i / fr; s.y = y0 + (a[1] - y0) * i / fr; yield 1; if (s.dead || G.over) return; } break; }
          case "bounceedge": if (Math.abs(s.x) > HALF_W - radius(s)) { s.vx = -s.vx; s.dir = (360 - s.dir) % 360; s.x = clamp(s.x, -HALF_W + radius(s), HALF_W - radius(s)); } if (Math.abs(s.y) > HALF_H - radius(s)) { s.vy = -s.vy; s.dir = (180 - s.dir + 360) % 360; s.y = clamp(s.y, -HALF_H + radius(s), HALF_H - radius(s)); } break;
          case "stay": s.x = clamp(s.x, -HALF_W + radius(s), HALF_W - radius(s)); s.y = clamp(s.y, -HALF_H + radius(s), HALF_H - radius(s)); break;
          case "size": s.size = a[0]; break; case "csize": s.size = clamp(s.size + a[0], 5, 800); break;
          case "color": s.color = a[0]; s.ch = -1; break; case "shape": s.shape = a[0]; s.ch = -1; break; case "shapecolor": s.color = a[0]; s.shape = a[1]; s.ch = -1; break;
          case "char": s.ch = a[0]; break; case "show": s.visible = true; break; case "hide": s.visible = false; break; case "ghost": s.ghost = a[0]; break; case "flip": s.flip = -s.flip; break;
          case "bg": G.bg = [a[0], a[1]]; G.bgImg = null; break;
          case "say": s.say = a[0]; s.think = a[2] || 0; if (a[1] > 0) { s.sayT = G.t + a[1]; yield Math.round(a[1] * 60); if (s.sayT <= G.t + 1) s.say = ""; } break;
          case "wait": yield Math.max(1, Math.round(a[0] * 60)); break;
          case "repeat": for (let i = 0; i < a[0]; i++) { yield* exec(s, nd.body); yield 1; if (s.dead || G.over) return; } break;
          case "forever": for (;;) { yield* exec(s, nd.body); yield 1; if (s.dead || G.over) return; }
          case "if": if (cond(s, a[0])) yield* exec(s, nd.body); break;
          case "waituntil": while (!cond(s, a[0])) { yield 1; if (s.dead || G.over) return; } break;
          case "until": while (!cond(s, a[0])) { yield* exec(s, nd.body); yield 1; if (s.dead || G.over) return; } break;
          case "stopall": G.stopAll(); return; case "stopthis": return; case "deleteme": s.dead = true; return;
          case "send": G.broadcast(a[0]); break;
          case "set": G.vars[a[0]] = a[1]; break; case "change": G.vars[a[0]] = (G.vars[a[0]] || 0) + a[1]; break; case "setrand": G.vars[a[0]] = Math.floor(rnd(0, a[1] + 1)); break;
          case "score": G.score += a[0]; G.checkScore(); break; case "setscore": G.score = a[0]; G.checkScore(); break; case "setlives": G.lives = a[0]; break;
          case "lives": G.lives += a[0]; if (G.lives <= 0) G.finish("GAME OVER"); break; case "win": G.finish("YOU WIN!", 1); break; case "gameover": G.finish("GAME OVER"); break;
          case "msg": G.msg = { t: a[0], until: G.t + a[1] * 60 }; break;
          case "grav": s.grav = a[0]; break; case "bounce": s.bounce = a[0]; break; case "fric": s.fric = a[0]; break; case "floor": s.floor = a[0]; break;
          case "jump": if (s.ground || !s.floor) s.vy = a[0]; break; case "vx": s.vx = a[0]; break; case "vy": s.vy = a[0]; break; case "pushx": s.vx += a[0]; break; case "pushy": s.vy += a[0]; break; case "stopmove": s.vx = 0; s.vy = 0; s.ai = null; break;
          case "note": beep(a[0], a[1], "triangle", .08); yield 1; break; case "sfx": { const q = SFX[a[0]]; beep(q[0], q[1], q[2]); break; }
          case "burst": for (let i = 0; i < a[1]; i++) G.parts.push({ x: s.x, y: s.y, vx: rnd(-4, 4), vy: rnd(-4, 4), l: rnd(25, 60), c: a[0] }); break;
          case "shake": G.shake = a[0]; break; case "spin": s.spin = a[0] * 360; break; case "pulse": s.pulse = a[0] * 60; break;
          case "chase": s.ai = { k: "chase", n: a[0], sp: a[1] }; break; case "flee": s.ai = { k: "flee", n: a[0], sp: a[1] }; break; case "wander": s.ai = { k: "wander", sp: a[0], t: 0, d: rnd(0, 360) }; break; case "mouse": s.ai = { k: "mouse", sp: a[0] }; break; case "fall": s.ai = { k: "fall", sp: a[0] }; break; case "ai": s.ai = null; break;
          case "spawn": for (let i = 0; i < a[0]; i++) spawnAt(s, a[1], a[2]); break;
        }
      }
    }
    G.start = (s, sc) => { G.runners.push({ s, sc, g: exec(s, sc.nodes), wait: 0 }); };
    G.stopAll = () => { G.runners = []; };
    G.broadcast = m => G.sprites.forEach(s => s.scripts.forEach(sc => { if (sc.hat.a[0] === "msg" && sc.hat.a[1] === m) G.start(s, sc); }));
    G.checkScore = () => G.sprites.forEach(s => s.scripts.forEach(sc => { if (sc.hat.a[0] === "score" && G.score >= sc.hat.a[1] && !G.fired[s.n + "s" + sc.hat.a[1]]) { G.fired[s.n + "s" + sc.hat.a[1]] = 1; G.start(s, sc); } }));
    G.finish = (t, win) => { if (G.over) return; G.over = { t, win }; beep(win ? 880 : 150, .6, win ? "triangle" : "sawtooth"); if (G.hooks.over) G.hooks.over(t, win); };
    G.key = (k, down) => { if (down) G.unlock(); if (down && !G.keys[k]) G.sprites.forEach(s => s.scripts.forEach(sc => { if (sc.hat.a[0] === "key" && sc.hat.a[1] === k) G.start(s, sc); })); G.keys[k] = down; };
    G.click = (px, py) => { for (let i = G.sprites.length - 1; i >= 0; i--) { const s = G.sprites[i]; if (s.visible && !s.dead && Math.hypot(s.x - px, s.y - py) < radius(s) + 4) { s.scripts.forEach(sc => { if (sc.hat.a[0] === "click") G.start(s, sc); }); break; } } };
    // game start
    G.sprites.slice().forEach(s => s.scripts.forEach(sc => { if (sc.hat.a[0] === "start") G.start(s, sc); }));
    G.step = function () {
      G.t++;
      if (G.t % 4 === 0) Object.keys(G.keys).forEach(k => { if (G.keys[k]) G.sprites.forEach(sp => sp.scripts.forEach(sc => { if (sc.hat.a[0] === "key" && sc.hat.a[1] === k && !G.runners.some(r => r.sc === sc && r.s === sp)) G.start(sp, sc); })); }); // holding a key keeps repeating
      G.runners = G.runners.filter(r => { if (r.s.dead) return false; if (G.over) return false; if (r.wait > 0) { r.wait--; return true; } let n; try { n = r.g.next(); } catch (e) { console.warn(e); return false; } if (n.done) return false; r.wait = Math.max(0, (n.value || 1) - 1); return true; });
      G.sprites.forEach(s => {
        if (s.dead) return; if (s.say && s.sayT && G.t > s.sayT) s.say = "";
        if (s.ai) { const ai = s.ai, t = ai.n ? byN(ai.n) : null; if (ai.k === "chase" && t) { const d = Math.hypot(t.x - s.x, t.y - s.y) || 1; s.x += (t.x - s.x) / d * ai.sp; s.y += (t.y - s.y) / d * ai.sp; } else if (ai.k === "flee" && t) { const d = Math.hypot(t.x - s.x, t.y - s.y) || 1; s.x -= (t.x - s.x) / d * ai.sp; s.y -= (t.y - s.y) / d * ai.sp; s.x = clamp(s.x, -HALF_W + 10, HALF_W - 10); s.y = clamp(s.y, -HALF_H + 10, HALF_H - 10); } else if (ai.k === "wander") { ai.t--; if (ai.t <= 0) { ai.t = rnd(20, 70); ai.d = rnd(0, 360); } s.x += Math.sin(ai.d * Math.PI / 180) * ai.sp; s.y += Math.cos(ai.d * Math.PI / 180) * ai.sp; if (Math.abs(s.x) > HALF_W - 10) ai.d = 360 - ai.d; if (Math.abs(s.y) > HALF_H - 10) ai.d = 180 - ai.d; } else if (ai.k === "mouse") { const d = Math.hypot(G.mouse.x - s.x, G.mouse.y - s.y); if (d > ai.sp) { s.x += (G.mouse.x - s.x) / d * ai.sp; s.y += (G.mouse.y - s.y) / d * ai.sp; } } else if (ai.k === "fall") { s.y -= ai.sp; } }
        if (s.grav || s.vx || s.vy) { s.vy -= s.grav; s.x += s.vx; s.y += s.vy; if (s.fric) s.vx *= 1 - s.fric; s.ground = false; const fl = -HALF_H + radius(s); if (s.floor && s.y <= fl) { s.y = fl; if (s.bounce > 0 && Math.abs(s.vy) > 1.5) s.vy = -s.vy * s.bounce; else s.vy = 0; s.ground = true; } }
        if (s.clone && (Math.abs(s.x) > HALF_W + 120 || Math.abs(s.y) > HALF_H + 120)) s.dead = true;
        if (s.spin > 0) { s.dir = (s.dir + 12) % 360; s.spin -= 12; } if (s.pulse > 0) s.pulse--;
        if (!s.clone) s.scripts.forEach(sc => { const h = sc.hat.a; if (h[0] === "every") { if (G.t % Math.max(1, Math.round(h[1] * 60)) === 0) G.start(s, sc); } });
        s.scripts.forEach(sc => { const h = sc.hat.a; if (h[0] === "touch") { const k = s.n + ":" + (s.clone ? "c" + G.sprites.indexOf(s) : "o") + ":" + h[1], on = G.sprites.some(o => o.n === h[1] && touching(s, o)); if (on && !G.touching[k]) G.start(s, sc); G.touching[k] = on; } else if (h[0] === "edge") { const k = s.n + "e" + G.sprites.indexOf(s), on = Math.abs(s.x) > HALF_W - radius(s) || Math.abs(s.y) > HALF_H - radius(s); if (on && !G.touching[k]) G.start(s, sc); G.touching[k] = on; } });
      });
      G.sprites = G.sprites.filter(s => !s.dead);
      G.parts = G.parts.filter(p => (p.l--, p.x += p.vx, p.y += p.vy, p.l > 0));
      if (G.shake > 0) G.shake *= .9;
    };
    G.draw = function () {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, G.bg[0]); g.addColorStop(1, G.bg[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (G.bgImg) { const bi = getImg(G.bgImg); if (bi.complete && bi.naturalWidth) x.drawImage(bi, 0, 0, W, H); }
      x.save(); if (G.shake > .5) x.translate(rnd(-G.shake, G.shake), rnd(-G.shake, G.shake));
      G.parts.forEach(p => { x.globalAlpha = clamp(p.l / 30, 0, 1); x.fillStyle = p.c; x.fillRect(HALF_W + p.x - 2, HALF_H - p.y - 2, 4, 4); }); x.globalAlpha = 1;
      G.sprites.forEach(s => { if (!s.visible) return; x.save(); x.translate(HALF_W + s.x, HALF_H - s.y); x.globalAlpha = 1 - s.ghost / 100; const sc = s.size / 100 * (1 + (s.pulse > 0 ? .25 * Math.sin(s.pulse / 3) : 0)); x.scale(sc * s.flip, sc); if (s.img) { const si = getImg(s.img); if (si.complete && si.naturalWidth) x.drawImage(si, -22, -22, 44, 44); } else if (s.ch >= 0) drawChar(x, s.ch, 22); else { x.rotate((s.dir - 90) * Math.PI / 180 * (["circle", "square"].includes(s.shape) ? 0 : 1)); drawShape(x, s.shape, 20, s.color); } x.restore(); if (s.say) { x.save(); x.font = "bold 13px system-ui"; const w = x.measureText(s.say).width + 14, bx = clamp(HALF_W + s.x - w / 2, 2, W - w - 2), by = HALF_H - s.y - radius(s) - 34; x.fillStyle = "#fff"; x.strokeStyle = "#222"; x.lineWidth = 2; x.beginPath(); x.roundRect ? x.roundRect(bx, by, w, 22, 10) : x.rect(bx, by, w, 22); x.fill(); x.stroke(); x.fillStyle = "#111"; x.fillText(s.say, bx + 7, by + 16); x.restore(); } });
      x.restore();
      x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(0, 0, W, 24); x.fillStyle = "#fff"; x.font = "bold 14px system-ui"; x.fillText("Score " + G.score + "    Lives " + G.lives + (Object.keys(G.vars).length ? "    " + Object.keys(G.vars).slice(0, 3).map(k => k + "=" + G.vars[k]).join("  ") : ""), 8, 17);
      if (G.msg && G.t < G.msg.until) { x.fillStyle = "rgba(0,0,0,.6)"; x.fillRect(0, HALF_H - 24, W, 48); x.fillStyle = "#ffd34e"; x.font = "bold 24px system-ui"; x.textAlign = "center"; x.fillText(G.msg.t, HALF_W, HALF_H + 8); x.textAlign = "left"; }
      if (G.over) { x.fillStyle = "rgba(0,0,0,.65)"; x.fillRect(0, 0, W, H); x.fillStyle = G.over.win ? "#7dff9a" : "#ff7a7a"; x.font = "bold 44px system-ui"; x.textAlign = "center"; x.fillText(G.over.t, HALF_W, HALF_H + 10); x.textAlign = "left"; }
    };
  }
  window.EXE.Game = Game;
})();
