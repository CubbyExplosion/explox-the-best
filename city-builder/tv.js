// TV player for City Builder: plays a made-up animated episode of a show (family friendly).
(function () {
  const W = 640, H = 360, EPLEN = 48;
  let ov, cv, c, raf = 0, ac = null, muted = false, S = null;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = str => { let h = 7; for (let i = 0; i < str.length; i++) h = h * 31 + str.charCodeAt(i) | 0; return Math.abs(h); };
  // ---------- sound ----------
  function au() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return ac; }
  function tone(f, d, type, v, slide) { if (muted) return; const a = au(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type || "square"; o.frequency.value = f; if (slide) o.frequency.linearRampToValueAtTime(f * slide, a.currentTime + d); g.gain.value = v || .05; g.gain.exponentialRampToValueAtTime(.0005, a.currentTime + d); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d); }
  function noise(d, v) { if (muted) return; const a = au(); if (!a) return; const b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length); const s = a.createBufferSource(), g = a.createGain(); g.gain.value = v || .06; s.buffer = b; s.connect(g); g.connect(a.destination); s.start(); }
  const LIB = (names) => { if (muted || !window.SFX) return false; SFX.setMuted(false); SFX.play(names[Math.floor(Math.random() * names.length)]); return true; };
  function laughSnd() { if (LIB(["Big laugh", "Giggle", "Belly laugh", "Silly laugh", "Crowd laugh", "Baby giggle"])) return; for (let i = 0; i < 5; i++) setTimeout(() => tone(380 - i * 25 + Math.random() * 30, .13, "sawtooth", .035), i * 140); noise(.9, .04); }
  const sfx = { blip: () => tone(260 + Math.random() * 220, .06, "square", .025), ding: () => { if (LIB(["Bell ding", "Success chime", "Gem pickup"])) return; tone(880, .25, "sine", .08); setTimeout(() => tone(1320, .35, "sine", .08), 120); }, boing: () => { if (LIB(["Boing", "Small boing", "Spring", "Bonk"])) return; tone(200, .35, "sine", .09, 2.6); }, boom: () => { if (LIB(["Small bang", "Medium blast", "Firework pop"])) return; noise(.6, .12); tone(90, .5, "sine", .12, .4); }, clap: () => { if (LIB(["Applause", "Big applause", "Crowd cheer"])) return; noise(1.2, .07); } };
  // ---------- drawing helpers ----------
  function grad(a, b, y0, y1) { const g = c.createLinearGradient(0, y0 || 0, 0, y1 || H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, y0 || 0, W, (y1 || H) - (y0 || 0)); }
  function circ(x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  function ell(x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
  function rect(x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function txt(s, x, y, size, col, al) { c.font = "800 " + size + "px system-ui,sans-serif"; c.textAlign = al || "center"; c.fillStyle = col; c.fillText(s, x, y); }
  function star(x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
  // a cute creature; col = hue, kind picks ears
  function actor(x, y, s, hue, o) {
    o = o || {}; const t = S.T, kind = o.kind == null ? 0 : o.kind, col = "hsl(" + hue + ",65%,56%)", dk = "hsl(" + hue + ",60%,38%)", lt = "hsl(" + hue + ",70%,82%)";
    c.save(); c.translate(x, y); c.scale(s * (o.flip ? -1 : 1), s);
    const wk = o.walk ? Math.sin(t * 11) : 0;
    rect(-13 + wk * 4, 24, 9, 16, dk); rect(4 - wk * 4, 24, 9, 16, dk);
    ell(-8 + wk * 4, 41, 9, 4, "#222"); ell(8 - wk * 4, 41, 9, 4, "#222");
    ell(0, 6, 22, 26, col); ell(0, 12, 14, 17, lt);
    const ar = o.wave ? Math.sin(t * 12) * .8 : wk * .5; c.strokeStyle = dk; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-30, 10 + ar * 10); c.moveTo(20, 0); c.lineTo(30, o.wave ? -14 + ar * 6 : 10 - ar * 10); c.stroke();
    if (kind === 0) { c.fillStyle = dk; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 8, -34); c.lineTo(sx * 18, -54); c.lineTo(sx * 22, -30); c.fill(); } }
    else if (kind === 1) { circ(-17, -34, 9, dk); circ(17, -34, 9, dk); circ(-17, -34, 5, lt); circ(17, -34, 5, lt); }
    else { ell(-9, -50, 6, 18, dk); ell(9, -50, 6, 18, dk); }
    ell(0, -20, 25, 22, col);
    const blink = (t % 3.2) < .12;
    for (const sx of [-1, 1]) { if (blink) rect(sx * 9 - 5, -23, 10, 2, "#222"); else { circ(sx * 9, -23, 6.5, "#fff"); circ(sx * 9 + (o.look || 0) * 2, -22, 3.2, "#111"); } }
    if (o.talk) ell(0, -8, 7, 3 + Math.abs(Math.sin(t * 14)) * 5, "#5a1020"); else { c.strokeStyle = "#5a1020"; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -11, 7, .1, 3); c.stroke(); }
    circ(-16, -13, 4, "rgba(255,120,120,.5)"); circ(16, -13, 4, "rgba(255,120,120,.5)");
    if (o.hat === "chef") { rect(-17, -52, 34, 12, "#fff"); circ(-10, -56, 11, "#fff"); circ(0, -62, 12, "#fff"); circ(10, -56, 11, "#fff"); }
    if (o.hat === "tie") { c.fillStyle = "#c33"; c.beginPath(); c.moveTo(-4, 10); c.lineTo(4, 10); c.lineTo(6, 28); c.lineTo(0, 34); c.lineTo(-6, 28); c.fill(); }
    if (o.hat === "cap") { c.fillStyle = "#e33"; c.beginPath(); c.arc(0, -36, 22, Math.PI, 0); c.fill(); rect(0, -38, 30, 5, "#e33"); }
    if (o.hat === "mic") { rect(30, 2, 4, 14, "#444"); circ(32, 0, 6, "#999"); }
    c.restore();
  }
  function crowd(amp) { const r = rng(5); for (let i = 0; i < 17; i++) { const x = 20 + i * 38 + r() * 10, b = Math.abs(Math.sin(S.T * (3 + r() * 2) + i)) * amp; circ(x, H - 8 - b, 14, "hsl(" + (i * 41 % 360) + ",35%,20%)"); rect(x - 15, H - 8 - b, 30, 20, "hsl(" + (i * 41 % 360) + ",35%,16%)"); if (S.laugh > S.T) { c.strokeStyle = "#fff8"; c.lineWidth = 2; c.beginPath(); c.arc(x, H - 8 - b - 2, 6, .1, 3); c.stroke(); } } }
  // ---------- scenes ----------
  const SCENES = {
    toon(t, act) {
      if (act === 0) { grad("#7ad0ff", "#d8f4ff"); circ(540, 60, 34, "#ffe27a"); ell(150, 300, 260, 100, "#5fc86a"); ell(500, 320, 260, 110, "#4fb85a"); }
      else if (act === 1) { grad("#10163a", "#3b3a7a"); circ(110, 70, 30, "#f6f1c8"); for (let i = 0; i < 30; i++) circ((i * 83) % W, (i * 47) % 160, 1.4, "#fff"); ell(320, 340, 400, 90, "#2c3a5c"); }
      else { grad("#ffb6d8", "#ffe9a8"); for (let i = 0; i < 5; i++) { rect(60 + i * 130, 200, 50, 90, ["#ff7aa8", "#ffd35c", "#7ad0ff", "#8be28b", "#c59bff"][i]); circ(85 + i * 130, 200, 30, "#fff"); } ell(320, 350, 400, 80, "#ffd0a0"); }
      const cx = ((W + 60) - (t * 90) % (W + 120)), cy = 292 - Math.abs(Math.sin(t * 5)) * 12; drawProp(S.prop, cx, cy, t);
      const a = (t * 1.2) % 2 < 1, ax = 140 + Math.sin(t * .9) * 110 + (a ? 0 : 0); actor(ax, 288 - Math.abs(Math.sin(t * 5)) * 22, 1.5, S.h1, { kind: S.k1, hat: S.hat1, talk: S.who === 0, walk: 1, look: 1, flip: cx < ax });
      actor(ax + 120 + Math.sin(t * 1.4) * 60, 292 - Math.abs(Math.sin(t * 5 + 1)) * 18, 1.2, S.h2, { kind: S.k2, hat: S.hat2, talk: S.who === 1, walk: 1, look: -1, flip: true });
      if (Math.sin(t * .8) > .985) sfx.boing();
    },
    quiz(t, act) {
      grad("#2a1a5e", "#5a2a9e"); for (let i = 0; i < 6; i++) { c.fillStyle = "rgba(255,255,255," + (.05 + .04 * Math.sin(t * 2 + i)) + ")"; c.beginPath(); c.moveTo(60 + i * 105, 0); c.lineTo(20 + i * 105, 260); c.lineTo(100 + i * 105, 260); c.fill(); }
      rect(120, 14, 400, 92, "#0c0c28"); rect(126, 20, 388, 80, "#142a7a"); const ln = S.line; if (ln) wrap(ln.shown, 320, 50, 22, "#fff", 370);
      for (let i = 0; i < 3; i++) { const px = 90 + i * 130, lit = Math.sin(t * 3 + i * 2) > .7; rect(px - 36, 250, 72, 70, S.cols[i]); circ(px, 246, 10, lit ? "#ffd54f" : "#665"); actor(px, 232, .9, (S.h1 + i * 70) % 360, { kind: i % 3, look: 1, wave: lit }); txt(String(Math.floor(t * (i + 1) * 3 + act * 20) % 100), px, 304, 18, "#fff"); }
      actor(520, 250, 1.5, S.h2, { kind: S.k2, hat: "tie", talk: S.who === 0 }); rect(450, 292, 150, 50, "#6a3ac0");
    },
    cook(t, act) {
      rect(0, 0, W, H, "#f4e8d0"); for (let y = 0; y < 220; y += 36) for (let x = 0; x < W; x += 36) { c.strokeStyle = "#dccfae"; c.strokeRect(x, y, 36, 36); } rect(0, 250, W, 110, "#9a6a3a"); rect(0, 246, W, 8, "#c89a5a");
      const px = 400, py = 232; ell(px, py + 6, 62, 14, "#222"); rect(px - 56, py - 50, 112, 56, "#555"); ell(px, py - 50, 56, 12, "#ff9a3c"); const boil = act * .5 + .5;
      for (let i = 0; i < 12; i++) { const bx = px - 40 + (i * 37 % 80), by = py - 50 - ((t * 40 * boil + i * 23) % 50); circ(bx, by, 4 + i % 4, "rgba(255," + (160 + i * 6) + ",90,.8)"); }
      for (let i = 0; i < 5; i++) { const sy = py - 70 - ((t * 25 + i * 20) % 90); circ(px - 20 + i * 12 + Math.sin(t + i) * 8, sy, 10 + (py - 70 - sy) / 8, "rgba(255,255,255," + (.5 - (py - 70 - sy) / 220) + ")"); }
      for (let k = 0; k < 3; k++) { const u = ((t * .5 + k * .33) % 1), ix = 120 + (px - 120) * u, iy = 200 - Math.sin(u * Math.PI) * 130; circ(ix, iy, 11, S.cols[k]); }
      if (act === 2 && (t % 12) > 8.5) { for (let i = 0; i < 40; i++) { const an = i * 2.4, rr = ((t % 12) - 8.5) * 90 * (.4 + i % 5 / 5); circ(px + Math.cos(an) * rr, py - 60 + Math.sin(an) * rr - 20, 7, "hsl(" + i * 37 % 360 + ",80%,60%)"); } if ((t % 12) < 8.55) sfx.boom(); }
      actor(200, 270, 1.6, S.h1, { kind: S.k1, hat: "chef", talk: S.who === 0, look: 1, wave: (t % 5) < 1 }); actor(540, 280, 1.3, S.h2, { kind: S.k2, hat: "chef", talk: S.who === 1, look: -1, flip: 1 });
    },
    stage(t, act) {
      grad("#26103a", "#4a1a5a"); rect(0, 270, W, 90, "#7a4a22"); const sp = (x, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 90 + Math.sin(t * 1.5 + x) * 60, 280); c.lineTo(x + 90 + Math.sin(t * 1.5 + x) * 60, 280); c.fill(); }; sp(160, "rgba(255,220,120,.18)"); sp(320, "rgba(255,120,200,.18)"); sp(480, "rgba(120,200,255,.18)");
      rect(0, 0, 70, 280, "#a01828"); rect(W - 70, 0, 70, 280, "#a01828"); for (let i = 0; i < 4; i++) { rect(i * 18, 0, 5, 280, "#7a0e1c"); rect(W - 70 + i * 18, 0, 5, 280, "#7a0e1c"); }
      const f = S.form; const mus = f === "Music Show" || f === "Talent Show";
      if (mus) { for (let i = 0; i < 8; i++) { const nx = 250 + i * 18 + Math.sin(t * 2 + i) * 18, ny = 240 - ((t * 60 + i * 40) % 220); txt(["♪", "♫"][i % 2], nx, ny, 26, "hsl(" + (i * 45 + t * 60) % 360 + ",90%,70%)"); } }
      actor(320, 250 - (mus ? Math.abs(Math.sin(t * 6)) * 24 : 0), 2, S.h1, { kind: S.k1, hat: mus ? 0 : "mic", talk: S.who === 0, wave: mus, look: 0 });
      if (f === "Talent Show" && act === 2) for (let i = 0; i < 3; i++) { const sx = 130 + i * 190; rect(sx - 24, 40, 48, 54, "#fff"); txt(String([8, 9, 10][i]), sx, 82, 36, "#2a8a3a"); }
      if (act === 1 && !mus) for (let i = 0; i < 6; i++) txt("HA", 120 + i * 80 + Math.sin(t * 4 + i) * 6, 100 + Math.sin(t * 3 + i * 2) * 10, 24, "rgba(255,255,255,.12)");
      if (mus) for (let i = 0; i < 12; i++) circ(30 + i * 54, 14 + (i % 2) * 8, 5, "hsl(" + (i * 60 + t * 120) % 360 + ",90%,60%)");
    },
    sci(t, act) {
      if (S.form === "Nature Show") { grad("#7ad0ff", "#ffe9a8", 0, 240); circ(540, 70, 38, "#ffd54f"); rect(0, 230, W, 130, "#c9b25c"); ell(150, 160, 70, 22, "#2f7a3a"); rect(144, 160, 12, 70, "#6a4a22"); for (let i = 0; i < 3; i++) actor(((t * (22 + i * 9) + i * 220) % (W + 100)) - 40, 290 + i * 8, .7 + i * .15, (S.h1 + i * 50) % 360, { kind: i % 3, walk: 1, look: 1 }); actor(90, 300, 1.6, S.h2, { kind: S.k2, hat: "cap", talk: S.who === 0, look: 1 }); return; }
      rect(0, 0, W, H, "#d8e4ee"); rect(0, 250, W, 110, "#8a98a8"); for (let i = 0; i < 4; i++) { const fx = 330 + i * 60; rect(fx - 12, 190, 24, 60, "rgba(160,200,230,.6)"); ell(fx, 190, 12, 4, "#bcd"); rect(fx - 10, 250 - 6 - (22 + 14 * Math.sin(t * 2 + i)), 20, 22 + 14 * Math.sin(t * 2 + i), "hsl(" + (i * 80 + t * 30) % 360 + ",80%,55%)"); for (let b = 0; b < 3; b++) circ(fx + Math.sin(t * 3 + b + i) * 5, 240 - ((t * 30 + b * 15 + i * 9) % 60), 3, "#fff8"); }
      ell(520, 250, 70, 10, "#6a4a22"); c.fillStyle = "#6a4a22"; c.beginPath(); c.moveTo(450, 250); c.lineTo(500, 190); c.lineTo(540, 190); c.lineTo(590, 250); c.fill();
      if (act === 2) for (let i = 0; i < 24; i++) { const u = (t * .8 + i * .07) % 1; circ(520 + Math.sin(i * 7) * u * 90, 190 - Math.sin(u * Math.PI) * 120 + u * 90, 5, ["#ff5a1a", "#ffb01a", "#ffd54f"][i % 3]); }
      actor(150, 280, 1.7, S.h1, { kind: S.k1, hat: "tie", talk: S.who === 0, look: 1, wave: (t % 6) < 1 }); actor(260, 292, 1.2, S.h2, { kind: S.k2, talk: S.who === 1, look: 1 });
    },
    sport(t, act) {
      grad("#7ad0ff", "#d8f4ff", 0, 150); rect(0, 150, W, 210, "#3aa04a"); for (let i = 0; i < 8; i++) rect(i * 80, 150, 40, 210, "rgba(255,255,255,.06)"); c.strokeStyle = "#fffc"; c.lineWidth = 3; c.strokeRect(60, 190, 520, 150); c.beginPath(); c.moveTo(320, 190); c.lineTo(320, 340); c.stroke();
      rect(20, 230, 14, 70, "#fff"); rect(W - 34, 230, 14, 70, "#fff"); const u = (Math.sin(t * 1.4) + 1) / 2, bx = 110 + u * 420, by = 300 - Math.abs(Math.sin(t * 5)) * 60;
      rect(210, 20, 220, 50, "#111"); txt(Math.floor(t / 4 + act * 3) % 10 + "  -  " + Math.floor(t / 5 + act * 2 + 1) % 10, 320, 56, 34, "#ffd54f"); ell(bx, 330, 12, 4, "rgba(0,0,0,.3)"); circ(bx, by, 12, "#fff"); circ(bx - 3, by - 3, 4, "#222");
      actor(110 + u * 330 - 30, 300, 1.4, S.h1, { kind: S.k1, walk: 1, look: 1, talk: S.who === 0 }); actor(560 - u * 330, 300, 1.4, S.h2, { kind: S.k2, walk: 1, look: -1, flip: 1, talk: S.who === 1 });
    },
    news(t, act) {
      grad("#12306a", "#1b5a9a"); for (let i = 0; i < 12; i++) rect(20 + i * 52, 200 - (i * 37 % 90) - 20, 36, 120 + (i * 37 % 90), "hsl(210,45%," + (22 + i % 4 * 5) + "%)"); circ(560, 60, 34, "#ffd54f"); txt("LIVE", 80, 40, 22, "#ff5a5a");
      rect(120, 270, 400, 60, "#e8e8f4"); actor(320, 262, 1.7, S.h1, { kind: S.k1, hat: "tie", talk: S.who === 0, look: 0 }); rect(0, 330, W, 30, "#c01818");
      const ci = S.city, items = ["Today in " + ci.name + ": " + ci.pop + " people live here!", "Money in the city bank: " + ci.money, "Mayor says: more parks please!", "Pigeon spotted wearing a tiny hat", "Local cat refuses to leave the cardboard box", "Everyone loved the last TV show!"], s = items.join("    *    ");
      c.font = "800 18px system-ui,sans-serif"; c.textAlign = "left"; c.fillStyle = "#fff"; c.fillText(s + "    *    " + s, W - ((t * 90) % (c.measureText(s + "    *    ").width)), 351);
    }
  };
  function wrap(s, x, y, size, col, mw) { c.font = "800 " + size + "px system-ui,sans-serif"; c.textAlign = "center"; c.fillStyle = col; const w = s.split(" "); let l = "", ys = []; w.forEach(wd => { if (c.measureText(l + wd).width > mw) { ys.push(l); l = ""; } l += wd + " "; }); ys.push(l); ys.forEach((q, i) => c.fillText(q.trim(), x, y + i * (size + 3))); }
  // ---------- scripts ----------
  const SCRIPTS = {
    toon: [["I have a plan to catch the runaway cupcake!", "Is it a good plan?"], ["Don't worry. I am very brave!", "Then why are your knees dancing?"], ["Look out for the banana peel!", "What banana peel? Whoooa!"], ["Hold my hat. This could get silly.", "It is already silly!"], ["I think the cupcake is winning.", "It has sprinkles. That is cheating!"], ["We did it! Mostly by accident!", "Best accident ever!"], ["Who put a giant jelly bean there?", "It put itself there. Probably."]],
    quiz: [["How many legs does a spider have?", "Eight! Ding ding!"], ["What do you get if you mix blue and yellow?", "Green! Correct!"], ["Which planet is called the Red Planet?", "Mars! You got it!"], ["What is the biggest animal in the sea?", "The blue whale! Wow!"], ["How many days are in a week?", "Seven! Easy peasy!"], ["What do bees make?", "Honey! Sweet answer!"], ["Which animal says moo?", "A cow! Nobody is fooled."]],
    cook: [["Today we make a mountain of pancakes!", "Mountain? I only see a hill."], ["Add a pinch of sugar. A big pinch.", "That is a whole bag, chef!"], ["Stir it gently. Gently!", "I am stirring gently. The pot is not."], ["Now we flip it very high!", "It is stuck on the ceiling now."], ["Taste it! Mmm, needs more sprinkles.", "Everything needs more sprinkles."], ["Watch out, it is about to bubble over!", "It is bubbling over! Run!"]],
    stage: [["Why did the cookie go to the doctor?", "Because it felt crummy!"], ["What do you call a sleeping dinosaur?", "A dino-snore!"], ["Why did the banana go to the party?", "Because it wanted to split!"], ["What is a robot's favourite snack?", "Computer chips!"], ["Why can't a bike stand up alone?", "It is two tired!"], ["What did the ocean say to the beach?", "Nothing, it just waved!"], ["Why was the teddy bear full?", "It was already stuffed!"]],
    sci: [["Today we make a super volcano!", "Is it safe? It looks angry."], ["Mix the red one with the blue one.", "It turned purple and giggled."], ["Everything has a reason, even bubbles!", "Even that one that just burped?"], ["Science rule number one: have fun!", "Rule number two: wear goggles!"], ["The mixture is rising, rising...", "Stand back everyone!"], ["It worked! Nobody panic!", "I am not panicking. I am cheering!"]],
    sport: [["And here comes the big kick!", "It is flying over the trees!"], ["What a save by the goalie!", "He caught it with his hat!"], ["Three seconds left on the clock!", "Everyone is holding their breath!"], ["That ball has a mind of its own!", "It just waved at the crowd!"], ["Goal! What a shot!", "The crowd goes wild!"], ["The coach is doing a happy dance!", "Best dance of the season!"]],
    news: [["Good evening! Here is the big news.", "The big news is a very big cupcake."], ["A kitten climbed the tallest tree.", "The tree is very proud."], ["The weather is sunny with a chance of confetti.", "Bring a tiny umbrella just in case."], ["A local pigeon learned to dance.", "It does the wiggle. Amazing!"], ["Our city is growing fast!", "Everyone loves living here!"], ["That is all for tonight. Goodnight!", "Goodnight and be kind to pigeons!"]]
  };
  const GROUP = { "Cartoon": "toon", "Adventure Series": "toon", "Mystery Series": "toon", "Kids Club": "toon", "Quiz Show": "quiz", "Game Show": "quiz", "Cooking Show": "cook", "Comedy Hour": "stage", "Talent Show": "stage", "Music Show": "stage", "Science Show": "sci", "Nature Show": "sci", "Sports Show": "sport", "City News": "news" };
  const TALENT = [["Our first act is a juggling snail!", "He needs a few more minutes."], ["Now, a singing potato!", "It hit a high note. Ouch, my ears!"], ["Please welcome a dancing sock!", "Ten out of ten from the judges!"]];
  const MUSIC = [["One, two, three, four. Hit it!", "That beat makes me dance!"], ["This next song is about sandwiches.", "It is my favourite song!"], ["Everybody clap along!", "Clap clap clap! Louder!"]];
  // lots of word lists so every episode has new things to say and new things to look at
  const FOOD = ["cupcake", "pizza slice", "banana", "pancake", "jelly bean", "cookie", "watermelon", "sandwich", "donut", "meatball", "ice cream", "pretzel", "taco", "waffle", "carrot", "pie", "popcorn", "muffin"];
  const THING = ["hat", "left sock", "magic key", "rubber duck", "kite", "teddy bear", "trumpet", "treasure map", "tiny umbrella", "robot toy", "spaceship", "bicycle", "golden spoon", "flying carpet", "bouncy ball", "paintbrush"];
  const PLACE = ["moon", "swimming pool", "haunted-ish attic", "candy shop", "jungle", "castle", "school bus", "bakery", "treehouse", "volcano", "train station", "farm", "beach", "snowy hill", "circus tent", "cloud city"];
  const ANIM = ["goat", "penguin", "dinosaur", "hamster", "octopus", "pigeon", "llama", "squirrel", "turtle", "giraffe", "dragon", "snail", "kangaroo", "frog"];
  const TEMPL = {
    toon: [["Oh no! I lost my {thing} near the {place}!", "Did you look inside the {food}?"], ["Today we must find the {thing}!", "A {anim} just ran off with it!"], ["Why is there a giant {food} blocking the road?", "Maybe it is a very slow {anim}."], ["I just saw a {anim} wearing my {thing}!", "It looks better on the {anim}, honestly."], ["Let us go to the {place} and look around!", "I packed a {food} for the trip."], ["The {anim} says the {thing} is at the {place}.", "Since when can a {anim} talk?"], ["I will be super brave at the {place}!", "Then why are you hiding behind the {food}?"], ["Quick, grab the {thing} before the {anim} does!", "Too late! The {anim} is already running away!"]],
    quiz: [["Round {n}! Which is bigger, a {anim} or a {food}?", "The {anim}! Unless the {food} is really big!"], ["Question {n}: what colour is a ripe banana?", "Yellow! Ding ding ding!"], ["How many wheels does a bicycle have?", "Two! You are on fire!"], ["What do you put on top of a {food}?", "Sprinkles! Obviously!"], ["What shape is a pizza usually?", "A circle! Great answer!"], ["Is the {place} in space or on Earth?", "I would say the {place} is on Earth!"], ["How many fingers on one hand?", "Five! You are a genius!"], ["Which one can swim, a fish or a bike?", "A fish! Nobody trusts the bike."]],
    cook: [["Today we make the world's biggest {food}!", "I only brought one egg, chef."], ["First, add a {food} to the pot.", "Can the pot take a whole {food}?"], ["A secret ingredient: one {thing}!", "You cannot cook a {thing}, chef!"], ["Stir faster! The {anim} is hungry!", "That {anim} just ate my spoon!"], ["It smells like a {food} in here!", "No, that smells like a burnt {thing}."], ["Add a pinch of sprinkles. Okay, a whole bag.", "Chef, the pot is singing now."]],
    stage: [["Why did the {anim} cross the {place}?", "To get to the {food} on the other side!"], ["What do you call a {anim} with a {thing}?", "A very fancy {anim}!"], ["My pet {anim} ate my {thing}!", "Did it say thank you? Rude {anim}."], ["I tried to bake a {food} on the {place}.", "How did it go? Well, it floated away!"], ["Why is the {food} so good at maths?", "Because it always adds up!"], ["Knock knock! Who is there? A {anim}!", "A {anim} who? A {anim} who wants {food}!"]],
    sci: [["Today we test if a {food} can float!", "It floated. It also giggled."], ["Let me show you what a {anim} eats!", "It is eating the {thing}. Oh dear."], ["If I mix this with a {food}, it grows!", "It grew a tiny hat. Science is weird."], ["Why does the {anim} glow in the dark?", "Because it ate a glow stick for lunch!"], ["The volcano needs one more {food}.", "Is that really science, doctor?"], ["Watch the {thing} spin faster and faster!", "It is a {thing}-tornado! Duck!"]],
    sport: [["The {anim} kicks the ball high over the {place}!", "He catches it with a {thing}!"], ["Look at that {anim} run around the {food}!", "Nobody can catch a {anim} on a roll!"], ["The coach brought a {food} for good luck!", "Lucky {food} for the win!"], ["The score is tied and the crowd is nervous!", "Someone threw a {food} on the field!"], ["And the {anim} scores from the corner!", "That is the best goal I have ever seen!"], ["Time-out! The ball got stuck in a {thing}!", "Pull it out gently, please!"]],
    news: [["Breaking news! A giant {food} was seen near the {place}.", "Experts say it is just a very big {food}."], ["A {anim} has found a {thing} in the {place}.", "It plans to keep it forever."], ["The weather will be sunny with a chance of {food}.", "Bring a spoon, just in case."], ["Our reporter is at the {place} right now.", "He says there are no {anim}s here. Yes there are!"], ["Today a {anim} won the pie-eating contest.", "It ate nine {food}s. Amazing!"], ["Everyone in the city is cheering today!", "And a {anim} is leading the parade!"]]
  };
  const TITLEG = ["The Big {food} Chase", "Mystery of the {thing}", "Trouble at the {place}", "The {anim} Who Loved {food}", "Where Is My {thing}?", "A Day at the {place}", "Super {food} Surprise", "The Great {anim} Race", "The Lost {thing}", "Adventure on the {place}", "Invasion of the {anim}s", "The Magic {thing}"];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function fill(r, s, map) { return s.replace(/\{(\w+)\}/g, (m, k) => map[k] || m); }
  function makeEpisode(info, ep) {
    const r = rng(info.n * 131 + ep * 7919 + 3 + (Math.random() * 1e6 | 0)), g = GROUP[info.form] || "toon"; let pool = SCRIPTS[g].slice().concat(TEMPL[g] || []);
    if (info.form === "Talent Show") pool = TALENT.concat(TEMPL.stage); if (info.form === "Music Show") pool = MUSIC.concat(TEMPL.stage);
    const map = { food: pick(r, FOOD), thing: pick(r, THING), place: pick(r, PLACE), anim: pick(r, ANIM), n: 1 + Math.floor(r() * 9) };
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const picks = pool.slice(0, 3); let lines = [], j0 = r() * 1.2; picks.forEach((p, i) => { const mp = Object.assign({}, map, { food: pick(r, FOOD), anim: pick(r, ANIM) }); lines.push({ t: 3.4 + j0 + i * 14.2, text: fill(r, p[0], mp), who: 0 }); lines.push({ t: 3.4 + j0 + i * 14.2 + 6.6, text: fill(r, p[1], mp), who: 1, joke: g !== "quiz" || r() < .3 }); });
    // every episode comes from one of 10,000,000 ideas made by the Idea Machine
    const d = window.IDEAS ? IDEAS.fromIndex((info.idea == null ? hash(String(info.n)) : info.idea) + (ep - 1) * 7919 + Math.floor(r() * 5000000)) : null; let st = null;
    if (d && (g === "toon" || g === "cook" || g === "sci" || g === "sport")) { st = IDEAS.story(d, r); lines = st.lines.map((l, i) => Object.assign({ t: 3.4 + j0 + Math.floor(i / 2) * 14.2 + (i % 2) * 6.6 }, l)); }
    const outdoor = g === "toon" || g === "sport" || info.form === "Nature Show", exPool = outdoor ? [0, 1, 2, 4, 5, 6, 7] : [0, 3, 5, 6, 7, 8], ex = [pick(r, exPool)]; if (r() < .5) ex.push(pick(r, exPool));
    const hats = [0, "cap", "tie", "chef"], hu = Math.floor(r() * 360);
    const heroHue = d ? hash(IDEAS.words(d).hero) % 360 : null;
    return { g, lines, choices: st ? st.choices : null, choice: null, log: d ? IDEAS.logline(d) : "", idea: d ? d.idx : 0, h1: heroHue == null ? Math.floor(r() * 360) : heroHue, h2: (Math.floor(r() * 360)), k1: Math.floor(r() * 3), k2: Math.floor(r() * 3), r, ph: r() * 40, rot: pick(r, [0, 0, 50, 120, 190, 250, 310]), ex, cam: Math.floor(r() * 4), prop: Math.floor(r() * 5), cols: [0, 1, 2].map(() => "hsl(" + Math.floor(r() * 360) + ",75%,58%)"), hat1: pick(r, hats), hat2: pick(r, hats), hu, title: fill(r, pick(r, TITLEG), map).replace(/\b[a-z]/g, m => m.toUpperCase()), spd: .8 + r() * .5 };
  }
  function drawProp(k, x, y, t) { if (k === 0) { circ(x, y, 13, "#ff7aa8"); rect(x - 13, y, 26, 14, "#c97b4a"); circ(x, y - 12, 5, "#ff3b6a"); } else if (k === 1) { circ(x, y, 13, "#fff"); circ(x - 3, y - 3, 4, "#333"); circ(x + 5, y + 4, 3, "#333"); } else if (k === 2) { c.fillStyle = "#ffcc4a"; c.beginPath(); c.moveTo(x - 16, y - 12); c.lineTo(x + 16, y - 12); c.lineTo(x, y + 14); c.fill(); circ(x - 4, y - 5, 3, "#d33"); circ(x + 5, y - 6, 3, "#d33"); } else if (k === 3) { circ(x, y - 18, 15, "hsl(" + (t * 40) % 360 + ",80%,60%)"); c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x, y + 12); c.stroke(); } else star(x, y, 15, "#ffd54f"); }
  function extras(T, E) {
    const exl = E.ex.concat(E.choice != null && S.T > 31 ? [E.choice ? 6 : 3] : []);
    exl.forEach((k, q) => {
      if (k === 1) { c.strokeStyle = "rgba(170,210,255,.65)"; c.lineWidth = 2; for (let i = 0; i < 60; i++) { const x = (i * 97 + T * 30) % W, y = (i * 53 + T * 420) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y + 14); c.stroke(); } }
      else if (k === 2) { for (let i = 0; i < 50; i++) circ((i * 79 + Math.sin(T + i) * 20) % W, (i * 41 + T * 50) % H, 2.5 + i % 3, "rgba(255,255,255,.85)"); }
      else if (k === 3) { for (let i = 0; i < 34; i++) { c.fillStyle = "hsl(" + i * 37 % 360 + ",85%,62%)"; c.fillRect((i * 83 + T * 20 * (i % 3)) % W, (i * 47 + T * 80) % H, 6, 4); } }
      else if (k === 4) { for (let i = 0; i < 14; i++) circ(80 + (i * 131 + Math.sin(T * .7 + i) * 60) % 500, 150 + (i * 37) % 150 + Math.sin(T + i) * 12, 3, "rgba(255,255,120," + (.4 + .5 * Math.abs(Math.sin(T * 2 + i))) + ")"); }
      else if (k === 5) { for (let i = 0; i < 16; i++) { c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2; c.beginPath(); c.arc((i * 71 + Math.sin(T + i) * 14) % W, H - ((T * 40 + i * 37) % H), 6 + i % 4 * 3, 0, 7); c.stroke(); } }
      else if (k === 6) { for (let i = 0; i < 8; i++) star((i * 113 + T * 25) % W, 60 + (i * 47) % 160 + Math.sin(T * 2 + i) * 14, 9, "hsl(" + i * 50 % 360 + ",90%,65%)"); }
      else if (k === 7) { for (let i = 0; i < 6; i++) { const x = (i * 131 + 40) % W, y = H - ((T * 30 + i * 70) % (H + 60)); circ(x, y, 14, "hsl(" + (i * 60 + 10) % 360 + ",80%,60%)"); c.strokeStyle = "#fff9"; c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x, y + 40); c.stroke(); } }
      else if (k === 8) { for (let i = 0; i < 10; i++) { const x = (i * 73 + 30) % W, y = 20 + (i * 29) % 80; c.fillStyle = "rgba(255,255,200," + (.12 + .1 * Math.sin(T * 3 + i)) + ")"; c.beginPath(); c.arc(x, y, 18, 0, 7); c.fill(); } }
    });
    for (let i = 0; i < E.cam; i++) { const sp = 40 + i * 16, x = ((T * sp + i * 210 + E.ph * 9) % (W + 160)) - 80; actor(x, 316 + i * 4, .55 + i * .08, (E.h1 + 70 * (i + 1)) % 360, { kind: i % 3, walk: 1, look: 1 }); }
  }
  // ---------- player ----------
  let info, ep, E, last = 0, lastBlip = 0, laughs = [], endHit = false, PT = [], chEl = null;
  function burst(x, y, n, stars) { for (let i = 0; i < n; i++) PT.push({ x, y, vx: rnd(-160, 160), vy: rnd(-260, -40), l: rnd(.8, 1.6), r: rnd(3, 7), c: "hsl(" + Math.floor(Math.random() * 360) + ",90%,62%)", s: stars || Math.random() < .3 }); }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function react(k) { if (!S) return; if (k === "laugh") { S.laugh = S.T + 2; laugh(); S.fun += 2; } else if (k === "clap") { LIB(["Applause", "Big applause", "Hand clap"]); burst(W / 2, 260, 24); S.fun += 2; } else if (k === "confetti") { LIB(["Firework pop", "Party hooray", "Magic sparkle"]); for (let i = 0; i < 4; i++) burst(rnd(80, W - 80), rnd(80, 220), 16); S.fun += 3; } else { LIB(["Boing", "Bonk", "Squeak", "Honk", "Pop", "Spring", "Slide up"]); burst(rnd(100, W - 100), 250, 14, true); S.fun += 1; } }
  function pickChoice(c0) { if (E.choice != null) return; E.choice = c0; S.fun += 4; LIB(["Menu select", "Success chime"]); burst(W / 2, 200, 30); }
  function start() { PT = []; S = { fun: 0, T: 0, laugh: 0, who: -1, line: null, form: info.form, city: info.city, h1: E.h1, h2: E.h2, k1: E.k1, k2: E.k2, hat1: E.hat1, hat2: E.hat2, prop: E.prop, cols: E.cols }; laughs = []; endHit = false; last = performance.now(); $t("tvep").textContent = "Episode " + ep; E.lines.forEach(l => { l.done = false; l.sd = false; if (l.fn) l.text = null; }); E.choice = null; if (E.choices) { $t("tvc0").textContent = E.choices[0]; $t("tvc1").textContent = E.choices[1]; } }
  const $t = id => document.getElementById(id);
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.05, (now - last) / 1000)) * (window.TVP.speed || 1); last = now; S.T += dt; const T = S.T;
    if (E.choices && E.choice == null && T >= 31) pickChoice(Math.random() < .5 ? 0 : 1);
    const showCh = E.choices && E.choice == null && T > 21.5 && T < 31; if (chEl) chEl.style.display = showCh ? "flex" : "none";
    S.who = -1; S.line = null; E.lines.forEach(l => { const k = T - l.t; if (k >= 0 && l.text == null && l.fn) l.text = l.fn(E.choice); if (k >= 0 && k < 6.2 && l.text != null) { if (l.sfx && !l.sd) { l.sd = 1; LIB(l.sfx); } const n = Math.min(l.text.length, Math.floor(k * 26)); S.who = n < l.text.length ? l.who : -1; S.line = { shown: l.text.slice(0, n), l }; if (n < l.text.length && now - lastBlip > 70) { lastBlip = now; sfx.blip(); } if (n >= l.text.length && l.joke && !l.done) { l.done = true; S.laugh = T + 2; laugh(); } if (!l.q && l.who === 1 && info.form !== "Talent Show" && (E.g === "quiz") && n >= l.text.length && !l.dg) { l.dg = 1; sfx.ding(); } } });
    const act = Math.min(2, Math.floor(T / 16)); c.save(); const zoom = 1 + .04 * Math.sin(T * .3); c.translate(W / 2, H / 2); c.scale(zoom, zoom); c.translate(-W / 2, -H / 2);
    c.filter = E.rot ? "hue-rotate(" + E.rot + "deg)" : "none"; SCENES[E.g]((T - act * 16) * E.spd + E.ph, act); c.filter = "none"; extras(T, E); c.restore();
    if (E.g !== "news") crowd(S.laugh > T ? 14 : 4);
    if (T < 3.4) { const u = T < 2.6 ? 1 : 1 - (T - 2.6) / .8; c.globalAlpha = Math.max(0, u) * .85; rect(0, 0, W, H, "#0a0a22"); c.globalAlpha = Math.max(0, u); txt("Episode " + ep, W / 2, 150, 22, "#9bd4ff"); wrap(E.title, W / 2, 195, 36, "#ffd54f", W - 80); if (E.log) wrap(E.log, W / 2, 262, 14, "#cfe8ff", W - 100); c.globalAlpha = 1; }
    laughs = laughs.filter(l => l.t > T); laughs.forEach(l => { const u = 1 - (l.t - T) / 1.4; c.globalAlpha = 1 - u; txt(l.s, l.x, l.y - u * 60, 30 + 8 * u, "#ffd54f"); c.globalAlpha = 1; });
    if (S.line && S.line.shown) { rect(30, H - 112, W - 60, 56, "rgba(0,0,0,.7)"); wrap(S.line.shown, W / 2, H - 90, 19, "#fff", W - 90); }
    circ(30, 24, 7, T % 1 < .6 ? "#ff3b3b" : "#a22"); txt("LIVE", 44, 30, 15, "#fff", "left"); rect(W - 210, 12, 198, 26, "rgba(0,0,0,.55)"); txt(info.title, W - 111, 31, 14, "#fff");
    for (let i = 0; i < 5; i++) star(30 + i * 20, 52, 8, i <= info.q + 0 ? "#ffd54f" : "#555");
    PT = PT.filter(p => p.l > 0); PT.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.l -= dt; c.globalAlpha = Math.min(1, p.l * 2); if (p.s) star(p.x, p.y, p.r, p.c); else circ(p.x, p.y, p.r, p.c); c.globalAlpha = 1; });
    if (showCh) txt("What should they do? Pick below!", W / 2, 100, 24 + 2 * Math.sin(T * 6), "#ffd54f");
    const am = T - act * 16; if (act > 0 && am < 2) { c.globalAlpha = Math.min(1, 2 - am); txt(act === 1 ? "ACT 2: TROUBLE!" : "ACT 3: THE BIG FINISH!", W / 2, 90, 30, "#7ee8ff"); c.globalAlpha = 1; }
    txt("Fun: " + S.fun, W - 24, 62, 16, "#ffd54f", "right");
    if (T > EPLEN - 5) { const u = Math.min(1, (T - (EPLEN - 5)) / 2); c.fillStyle = "rgba(10,10,30," + u * .85 + ")"; c.fillRect(0, 0, W, H); if (u > .5) { txt("THE END", W / 2, 150, 54, "#ffd54f"); txt(info.title, W / 2, 195, 24, "#fff"); txt("Fun score: " + S.fun, W / 2, 240, 24, "#7ee8ff"); txt("Thanks for watching!", W / 2, 270, 18, "#bcd"); if (!endHit) { endHit = true; sfx.clap(); } for (let i = 0; i < 30; i++) circ((i * 97 + T * 60) % W, (i * 53 + T * 120) % H, 4, "hsl(" + i * 31 % 360 + ",90%,65%)"); } }
    if (T > EPLEN) { if (info.onEnd && !E.reported) { E.reported = 1; info.onEnd(ep, S.fun); } }
  }
  function laugh() { laughSnd(); for (let i = 0; i < 3; i++) laughs.push({ t: S.T + 1.4, s: ["HA HA", "HEE HEE", "HO HO"][i], x: 160 + i * 160 + Math.random() * 40, y: 250 + Math.random() * 30 }); }
  function nextEp() { ep++; E = makeEpisode(info, ep); E.reported = 0; start(); }
  function build() {
    ov = document.createElement("div"); ov.id = "tvov"; ov.style.cssText = "position:fixed;inset:0;z-index:50;background:rgba(5,8,18,.92);display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px";
    ov.innerHTML = '<div id="tvttl" style="font:800 22px system-ui;color:#ffd54f"></div><div style="padding:14px;background:#2a2a38;border:4px solid #555;border-radius:26px;box-shadow:0 0 40px #000"><canvas id="tvcv" width="' + W + '" height="' + H + '" style="width:min(88vw,960px);aspect-ratio:16/9;border-radius:14px;display:block;background:#000"></canvas></div><div id="tvch" style="display:none;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center"><b style="color:#ffd54f">What should they do?</b><button id="tvc0" class="go"></button><button id="tvc1" class="go"></button></div><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center"><button id="tvl">Laugh</button><button id="tvcl">Clap</button><button id="tvcf">Confetti!</button><button id="tvb">Bonk!</button><span style="color:#9bb6cf;font-size:13px">(you can also click the TV)</span></div><div style="display:flex;gap:8px;align-items:center"><span id="tvep" style="color:#9bb6cf"></span><button id="tvn" class="go">Next episode</button><button id="tvr">Replay</button><button id="tvm">Sound: on</button><button id="tvx">Close (Esc)</button></div>';
    document.body.appendChild(ov); cv = $t("tvcv"); c = cv.getContext("2d");
    chEl = $t("tvch"); $t("tvc0").onclick = () => pickChoice(0); $t("tvc1").onclick = () => pickChoice(1); $t("tvl").onclick = () => react("laugh"); $t("tvcl").onclick = () => react("clap"); $t("tvcf").onclick = () => react("confetti"); $t("tvb").onclick = () => react("bonk");
    cv.addEventListener("click", e => { const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; burst(x, y, 14, true); LIB(["Pop", "Boing", "Bonk", "Squeak", "Honk", "Magic sparkle", "Bubble pop", "Spring", "Hand clap"]); if (S) { S.fun += 1; if (Math.random() < .35) { S.laugh = S.T + 1.5; laugh(); } } });
    $t("tvx").onclick = close; $t("tvn").onclick = () => { nextEp(); }; $t("tvr").onclick = () => { E.reported = 1; start(); }; $t("tvm").onclick = () => { muted = !muted; $t("tvm").textContent = "Sound: " + (muted ? "off" : "on"); };
    addEventListener("keydown", e => { if (ov && ov.style.display === "flex" && e.key === "Escape") close(); });
  }
  function open(i) { if (!ov) build(); info = i; ep = i.ep || 1; au(); if (ac && ac.state === "suspended") ac.resume(); E = makeEpisode(info, ep); E.reported = 0; $t("tvttl").textContent = info.title; ov.style.display = "flex"; start(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  function close() { cancelAnimationFrame(raf); if (ov) ov.style.display = "none"; }
  function seek(t) { if (!S) return; S.T = t; E.lines.forEach(l => { if (l.fn && t >= l.t && l.text == null) l.text = l.fn(E.choice); }); if (E.choices && E.choice == null && t > 31) pickChoice(0); last = performance.now(); }
  window.TVP = { open, close, seek };
})();
