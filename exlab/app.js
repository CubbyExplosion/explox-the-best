// EXLAB editor: pick blocks, build scripts per sprite, press Play. Everything stays in this browser.
(function () {
  const B = window.EXB, E = window.EXE, $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const SK = "exlab-projects", PAGE = 120;
  let P = blank(), sel = 0, selRow = -1, cat = "All", query = "", shown = PAGE, game = null, raf = 0;
  function blank() { return { name: "My Game", sprites: [newSprite(1)] }; }
  function newSprite(n) { const c = B.COLORS[(n * 5) % B.COLORS.length]; return { n, name: "Sprite " + n, x: 0, y: 0, dir: 90, size: 100, shape: B.SHAPES[(n - 1) % B.SHAPES.length], color: c[1], ch: -1, blocks: [] }; }
  const cur = () => P.sprites[sel];
  function toast(t) { $("pnote").textContent = t; }

  // ---- palette
  function matches() { const q = query.trim().toLowerCase(); return B.BLOCKS.filter(b => (cat === "All" || b.cat === cat) && (!q || b.t.toLowerCase().includes(q) || b.cat.toLowerCase().includes(q))); }
  function drawPalette() {
    const m = matches(), list = m.slice(0, shown);
    $("plist").innerHTML = list.map(b => `<button class="pb c-${b.cat} ${b.hat ? "hat" : ""}" data-b="${b.id}">${esc(b.t)}</button>`).join("") + (m.length > shown ? `<button id="more">Show more (${(m.length - shown).toLocaleString()} left)</button>` : "");
    $("pnote").textContent = m.length.toLocaleString() + " blocks here";
    $("plist").querySelectorAll("[data-b]").forEach(b => b.onclick = () => addBlock(+b.dataset.b));
    const mo = $("more"); if (mo) mo.onclick = () => { shown += PAGE; drawPalette(); };
  }
  function drawCats() { const all = ["All"].concat(B.CATS); $("cats").innerHTML = all.map(c => `<button class="${c === cat ? "on" : ""}" data-c="${c}">${c}${c === "All" ? "" : " " + B.BLOCKS.filter(b => b.cat === c).length.toLocaleString()}</button>`).join(""); $("cats").querySelectorAll("button").forEach(b => b.onclick = () => { cat = b.dataset.c; shown = PAGE; drawCats(); drawPalette(); }); }
  function addBlock(id) {
    const s = cur(), b = B.BLOCKS[id], at = selRow >= 0 ? selRow + 1 : s.blocks.length;
    s.blocks.splice(at, 0, { id }); if (b.begin) { s.blocks.splice(at + 1, 0, { id: B.find("end") }); } selRow = at; drawScript(); persist();
  }

  const blk = it => it.cu ? E.custom(it) : B.BLOCKS[it.id];
  // ---- script
  function drawScript() {
    const s = cur(); $("sname").textContent = s.name.toUpperCase(); let ind = 0;
    $("script").innerHTML = s.blocks.length ? s.blocks.map((it, i) => { const b = blk(it); if (b.hat) ind = 0; if (b.end) ind = Math.max(0, ind - 1); const pad = ind * 20; if (b.begin) ind++;
      return `<div class="row" style="margin-left:${pad}px"><div class="blk c-${b.cat} ${b.hat ? "hat" : ""} ${i === selRow ? "sel" : ""}" data-r="${i}">${esc(b.t)}</div><button class="tiny" data-u="${i}">▲</button><button class="tiny" data-d="${i}">▼</button><button class="tiny" data-x="${i}">✕</button></div>`; }).join("") : '<p class="note">No blocks yet. Click a yellow "when game starts" block on the left to begin!</p>';
    const sc = $("script");
    sc.querySelectorAll("[data-r]").forEach(e => e.onclick = () => { selRow = +e.dataset.r; drawScript(); });
    sc.querySelectorAll("[data-x]").forEach(e => e.onclick = () => { const i = +e.dataset.x, bl = blk(s.blocks[i]); s.blocks.splice(i, 1); if (bl.begin) { let d = 1; for (let j = i; j < s.blocks.length; j++) { const q = blk(s.blocks[j]); if (q.begin) d++; if (q.end && --d === 0) { s.blocks.splice(j, 1); break; } } } selRow = Math.min(selRow, s.blocks.length - 1); drawScript(); persist(); });
    sc.querySelectorAll("[data-u]").forEach(e => e.onclick = () => { const i = +e.dataset.u; if (i > 0) { [s.blocks[i - 1], s.blocks[i]] = [s.blocks[i], s.blocks[i - 1]]; selRow = i - 1; drawScript(); persist(); } });
    sc.querySelectorAll("[data-d]").forEach(e => e.onclick = () => { const i = +e.dataset.d; if (i < s.blocks.length - 1) { [s.blocks[i + 1], s.blocks[i]] = [s.blocks[i], s.blocks[i + 1]]; selRow = i + 1; drawScript(); persist(); } });
  }

  // ---- sprites
  function thumb(s) { const c = document.createElement("canvas"); c.width = c.height = 48; const x = c.getContext("2d"); x.translate(24, 24); if (s.img) { const im = E.getImg(s.img); if (im.complete) x.drawImage(im, -15, -15, 30, 30); } else if (s.ch >= 0) E.drawChar(x, s.ch, 15); else E.drawShape(x, s.shape, 15, s.color); return c; }
  function drawSprites() {
    $("sprites").innerHTML = ""; P.sprites.forEach((s, i) => { const d = document.createElement("div"); d.className = "sp " + (i === sel ? "on" : ""); d.appendChild(thumb(s)); d.appendChild(document.createTextNode(s.name)); d.onclick = () => { sel = i; selRow = -1; drawAll(); }; $("sprites").appendChild(d); });
    const s = cur(); $("p-name").value = s.name; $("p-shape").value = s.shape; $("p-color").value = s.color; $("p-char").value = s.ch; $("p-x").value = s.x; $("p-y").value = s.y; $("p-size").value = s.size;
  }
  function initProps() {
    $("p-shape").innerHTML = B.SHAPES.map(s => `<option>${s}</option>`).join(""); $("p-color").innerHTML = B.COLORS.map(c => `<option value="${c[1]}">${c[0]}</option>`).join("");
    $("p-char").innerHTML = '<option value="-1">(none - use the shape)</option>' + B.KINDS.map((k, ki) => `<optgroup label="${k}">${B.CHARS.map((c, i) => c.kind === ki ? `<option value="${i}">${c.name}</option>` : "").join("")}</optgroup>`).join("");
    const set = (id, k, num) => $(id).onchange = () => { const v = $(id).value; cur()[k] = num ? (+v || 0) : v; if (k === "ch") cur().ch = +v; if (k === "shape" || k === "color" || k === "ch") cur().img = null; drawSprites(); drawScript(); persist(); };
    set("p-name", "name"); set("p-shape", "shape"); set("p-color", "color"); set("p-char", "ch", 1); set("p-x", "x", 1); set("p-y", "y", 1); set("p-size", "size", 1);
    $("p-shape").addEventListener("change", () => { cur().ch = -1; drawSprites(); }); $("p-color").addEventListener("change", () => { cur().ch = -1; drawSprites(); });
  }
  $("addsp").onclick = () => { if (P.sprites.length >= 30) return toast("Up to 30 sprites."); const n = Math.max(...P.sprites.map(s => s.n)) + 1; P.sprites.push(newSprite(n)); sel = P.sprites.length - 1; selRow = -1; drawAll(); persist(); };
  $("delsp").onclick = () => { if (P.sprites.length < 2) return toast("You need at least one sprite."); P.sprites.splice(sel, 1); sel = 0; selRow = -1; drawAll(); persist(); };
  function drawAll() { drawSprites(); drawScript(); }

  // ---- touch screens: buttons for the keys this game uses
  const TOUCH = (window.matchMedia && matchMedia("(pointer: coarse)").matches) || /[?&]touch=1/.test(location.search);
  const keysIn = proj => [...new Set([...JSON.stringify(proj).matchAll(/\["key","([^"]+)"\]/g)].map(m => m[1]))];
  const PADNAME = { "up arrow": "\u25B2", "down arrow": "\u25BC", "left arrow": "\u25C0", "right arrow": "\u25B6" };
  function removePad() { const o = $("keypad"); if (o) o.remove(); }
  function buildPad(proj) {
    removePad(); if (!TOUCH) return; const list = keysIn(proj); if (!list.length) return;
    const bar = document.createElement("div"); bar.id = "keypad"; bar.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0;touch-action:none;user-select:none";
    list.forEach(k => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.textContent = PADNAME[k] || (k.length === 1 ? k.toUpperCase() : k); b.style.cssText = "min-width:56px;min-height:56px;font-size:18px;touch-action:none";
      b.addEventListener("pointerdown", e => { e.preventDefault(); if (game) game.key(k, true); });
      const up = () => { if (game) game.key(k, false); }; b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
      bar.appendChild(b);
    });
    $("stage").insertAdjacentElement("afterend", bar);
  }

  // ---- play
  function stop() { cancelAnimationFrame(raf); game = null; $("play").textContent = "▶ Play"; removePad(); preview(); }
  function preview() { if (game) return; const g = new E.Game($("stage"), JSON.parse(JSON.stringify(P)), {}); g.runners = []; g.draw(); }
  function play() {
    stop(); const clone = JSON.parse(JSON.stringify(P)); game = new E.Game($("stage"), clone, {}); $("play").textContent = "▶ Restart"; $("stage").focus(); buildPad(clone);
    let last = 0, acc = 0; const loop = ts => { if (!game) return; acc += Math.min(100, ts - last); last = ts; while (acc >= 16.67) { game.step(); acc -= 16.67; } game.draw(); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(ts => { last = ts; loop(ts); });
  }
  $("play").onclick = play; $("stopb").onclick = stop;
  const KN = { ArrowUp: "up arrow", ArrowDown: "down arrow", ArrowLeft: "left arrow", ArrowRight: "right arrow", " ": "space", Enter: "enter", Shift: "shift" };
  const kname = e => KN[e.key] || (e.key.length === 1 ? e.key.toLowerCase() : null);
  addEventListener("keydown", e => { if (!game || /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || "")) return; const k = kname(e); if (k) { game.key(k, true); if (k.includes("arrow") || k === "space") e.preventDefault(); } });
  addEventListener("keyup", e => { if (!game) return; const k = kname(e); if (k) game.key(k, false); });
  const stagePos = e => { const r = $("stage").getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 480 - 240, y: 180 - (e.clientY - r.top) / r.height * 360 }; };
  $("stage").addEventListener("pointermove", e => { if (game) game.mouse = stagePos(e); });
  $("stage").style.touchAction = "none";
  $("stage").addEventListener("pointerdown", e => { if (game) { const p = stagePos(e); game.mouse = p; game.click(p.x, p.y); } });

  // ---- save / load / examples (all inside this browser)
  const store = () => { try { return JSON.parse(localStorage.getItem(SK) || "{}"); } catch (e) { return {}; } };
  function persist() { try { localStorage.setItem("exlab-current", JSON.stringify(P)); } catch (e) {} }
  function fillLoad() { const st = store(); $("bload").innerHTML = '<option value="">Load a game...</option>' + Object.keys(st).map(k => `<option>${esc(k)}</option>`).join(""); }
  function setProject(p) { P = p; $("pname").value = p.name || "My Game"; sel = 0; selRow = -1; stop(); drawAll(); persist(); }
  $("bnew").onclick = () => setProject(blank());
  $("bsave").onclick = () => { P.name = $("pname").value.trim() || "My Game"; const st = store(); st[P.name] = P; try { localStorage.setItem(SK, JSON.stringify(st)); toast("Saved \"" + P.name + "\"!"); } catch (e) { toast("Could not save."); } fillLoad(); };
  $("bload").onchange = () => { const k = $("bload").value; if (!k) return; const st = store(); if (st[k]) setProject(JSON.parse(JSON.stringify(st[k]))); $("bload").value = ""; };
  $("bexp").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(P)], { type: "application/json" })); a.download = (P.name || "game").replace(/[^a-z0-9]+/gi, "-") + ".exlab.json"; a.click(); };
  $("bimp").onchange = () => { const f = $("bimp").files[0]; if (!f) return; f.text().then(t => { try { const p = JSON.parse(t); if (p && Array.isArray(p.sprites) && p.sprites.every(s => Array.isArray(s.blocks))) setProject(p); else toast("That file is not an Exlab game."); } catch (e) { toast("That file is not an Exlab game."); } }); };
  const F = B.find, I = id => ({ id });
  const EX = {
    stars: () => ({ name: "Catch the stars", sprites: [
      { n: 1, name: "Player", x: 0, y: -140, dir: 90, size: 120, shape: "rocket", color: "#4aa8ff", ch: -1, blocks: [F("hat", "start"), F("setlives", 3), F("msg", "Find the stars!", 3), F("hat", "key", "left arrow"), F("mv", -1, 0, 10), F("stay"), F("hat", "key", "right arrow"), F("mv", 1, 0, 10), F("stay"), F("hat", "score", 200), F("win")].map(I) },
      { n: 2, name: "Star", x: 0, y: 150, dir: 90, size: 80, shape: "star", color: "#fdd835", ch: -1, blocks: [F("hat", "start"), F("hide"), F("hat", "every", 1), F("spawn", 1, 10, "#fdd835"), F("hat", "clone"), F("fall", 2), F("forever"), F("if", ["touch", 1]), F("score", 10), F("sfx", "coin"), F("burst", "#fdd835", 10), F("deleteme"), F("end"), F("end")].map(I) }] }),
    dodge: () => ({ name: "Dodge the rocks", sprites: [
      { n: 1, name: "Hero", x: 0, y: -140, dir: 90, size: 110, shape: "circle", color: "#4de0a8", ch: B.CHARS.findIndex(c => c.name === "mint astronaut"), blocks: [F("hat", "start"), F("setlives", 3), F("setscore", 0), F("msg", "Dodge them!", 3), F("hat", "key", "left arrow"), F("mv", -1, 0, 12), F("stay"), F("hat", "key", "right arrow"), F("mv", 1, 0, 12), F("stay"), F("hat", "every", 1), F("score", 1), F("hat", "score", 30), F("win")].map(I) },
      { n: 2, name: "Rock", x: 0, y: 150, dir: 90, size: 90, shape: "hexagon", color: "#808690", ch: -1, blocks: [F("hat", "start"), F("hide"), F("hat", "every", .5), F("spawn", 1, 10, "#808690"), F("hat", "clone"), F("fall", 4), F("forever"), F("if", ["touch", 1]), F("lives", -1), F("sfx", "boom"), F("shake", 8), F("deleteme"), F("end"), F("end")].map(I) }] })
  };
  $("bex").onchange = () => { const k = $("bex").value; if (k && EX[k]) setProject(EX[k]()); $("bex").value = ""; };

  // ---- write it in words: matches each typed line to the closest block (runs here, no AI)
  const SYN = { go: "move", walk: "move", run: "move", step: "move", slide: "move", travel: "move", fly: "move", hit: "pressed", push: "pressed", pressing: "pressed", press: "pressed", seconds: "sec", second: "sec", secs: "sec", s: "sec", sound: "play", sing: "play", beep: "play", then: "", and: "", please: "", the: "", a: "", i: "", my: "", me: "", to: "", key: "", button: "", touches: "touch", touching: "touch", touched: "touch", collides: "touch", bump: "touch", bumps: "touch", points: "score", point: "score", win: "win", wins: "win", lose: "lose", dies: "lose", forever: "forever", always: "forever", repeat: "repeat", loop: "repeat", hide: "hide", vanish: "hide", show: "show", appear: "show", say: "say", tell: "say", speak: "say", big: "bigger", grow: "bigger", small: "smaller", shrink: "smaller", spin: "turn", rotate: "turn", twirl: "turn", jump: "jump", hop: "jump", leap: "jump", shoot: "spawn", throw: "spawn", create: "make", build: "make", add: "make", spawn: "make", clone: "clone", clones: "clone", copies: "clone", copy: "clone" };
  const pre = l => { l = l.trim().toLowerCase().replace(/\s+/g, " ");
    let m = l.match(/^(?:when|if|once)?\s*(?:i |you |the player )?(?:press|hit|push|tap|click)(?:es)?(?: the)? (.+?)(?: key| button)?$/); if (m) l = "when " + m[1] + " pressed";
    m = l.match(/^(?:play|sound|sing|beep)(?: the)?(?: note)? ([a-g][#b]?\d)$/); if (m) l = "play note " + m[1] + " for 0.5 sec";
    m = l.match(/^(?:play|sound|sing)(?: the)?(?: note)? ([a-g][#b]?\d) for ([\d.]+)$/); if (m) l = "play note " + m[1] + " for " + m[2] + " sec";
    return l; };
  const stem = w => (SYN[w] !== undefined ? SYN[w] : w);
  const norm = t => pre(t).replace(/[^a-z0-9.\-# ]+/g, " ").split(/\s+/).map(stem).filter(Boolean);
  let toks = null;
  function bestBlock(line) {
    if (!toks) toks = B.BLOCKS.map(b => norm(b.t));
    const q = norm(line); if (!q.length) return null; const qs = new Set(q), key = q.join(" ");
    let best = -1, bs = 0;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]; if (t.join(" ") === key) return i;
      let hit = 0; for (const w of t) if (qs.has(w)) hit++;
      const s = hit / (t.length + q.length - hit); if (s > bs) { bs = s; best = i; }
    }
    return bs >= 0.5 ? best : null;
  }
  const RSAY = /^(?:say|tell|speak|think)\s+["“]?(.+?)["”]?(?:\s+for\s+([\d.]+)\s*(?:sec|secs|seconds?|s))?$/i, RMSG = /^(?:big message|show message|message|announce|title)\s+["“]?(.+?)["”]?(?:\s+for\s+([\d.]+)\s*(?:sec|secs|seconds?|s))?$/i, RMOV = /^(?:move|go|walk|run|step)\s+(left|right|up|down)\s+(\d+)(?:\s*steps?)?$/i;
  function customLine(l) { let m;
    if ((m = l.match(RMOV))) return { cu: "move", dir: m[1].toLowerCase(), steps: +m[2] };
    if ((m = l.match(RMSG))) return { cu: "msg", text: m[1], secs: +(m[2] || 2) };
    if ((m = l.match(RSAY))) return { cu: "say", text: m[1], secs: +(m[2] || 2) };
    return null; }
  const RSPLIT = /\s+(?=(?:when |every |lose a life|gain \d|add \d+ to|take \d+ from|move (?:left|right|up|down) |play note|forever|repeat \d|you win|game over))/gi;
  $("wbuild").onclick = () => {
    const s = cur(), lines = $("words").value.split(/\n/).flatMap(x => x.split(RSPLIT)).map(x => x.trim()).filter(Boolean), bad = []; let n = 0, open = 0;
    lines.forEach(l => {
      const cu = customLine(l); if (cu) { s.blocks.push(cu); n++; return; }
      const id = bestBlock(l); if (id === null) { bad.push(l); return; }
      const b = B.BLOCKS[id];
      if (b.op === "end") { if (open > 0) open--; else return; } else if (b.begin) open++;
      s.blocks.push({ id }); n++;
    });
    for (; open > 0; open--) s.blocks.push({ id: B.find("end") });
    selRow = -1; drawScript(); persist();
    $("wmsg").textContent = "Added " + n + " block" + (n === 1 ? "" : "s") + "." + (bad.length ? " I did not understand: " + bad.map(x => '"' + x + '"').join(", ") + ". Try the words from the block list (use the search box to find them)." : "");
    if (!bad.length) $("words").value = "";
  };
  const NL = String.fromCharCode(10);
  const sug = () => { const lines = $("words").value.split(NL), q = lines[lines.length - 1].trim().toLowerCase(); const box = $("wsug"); if (q.length < 2) { box.innerHTML = ""; return; }
    const ws = q.split(/\s+/), out = []; for (const b of B.BLOCKS) { const t = b.t.toLowerCase(); if (ws.every(w => t.includes(w))) { out.push(b); if (out.length >= 8) break; } }
    box.innerHTML = out.map(b => '<button class="pb c-' + b.cat + '" data-t="' + esc(b.t) + '">' + esc(b.t) + '</button>').join("");
    box.querySelectorAll("button").forEach(x => x.onclick = () => { const l = $("words").value.split(NL); l[l.length - 1] = x.dataset.t; $("words").value = l.join(NL) + NL; box.innerHTML = ""; $("words").focus(); }); };
  $("words").oninput = sug;
  $("wclear").onclick = () => { $("words").value = ""; $("wmsg").textContent = ""; };
  // allow tests/tools to read the project
  E.redraw = () => { if (!game) { preview(); drawSprites(); } };
  window.EXAPI = { get P() { return P; }, cur, drawAll, drawSprites, drawScript, persist, play, toast, esc, get selRow() { return selRow; }, set selRow(v) { selRow = v; } };
  window.EXLAB = { keysIn, get project() { return P; }, play, stop, B, E, get game() { return game; } };

  // ---- start
  $("search").oninput = () => { query = $("search").value; shown = PAGE; drawPalette(); };
  $("count").textContent = B.BLOCKS.length.toLocaleString();
  initProps(); drawCats(); drawPalette(); fillLoad();
  try { const c = JSON.parse(localStorage.getItem("exlab-current") || "null"); if (c && Array.isArray(c.sprites) && c.sprites.length) P = c; } catch (e) {}
  $("pname").value = P.name; drawAll(); preview();
})();
