// Christmas theme (December 1 to January 6): the whole game looks like Christmas.
//  - blinking Christmas lights across the top of every screen,
//  - red/green login screen with falling snow, "Merry Christmas" banner and red/green accounts,
//  - everybody in the city wears a Santa hat,
//  - the 3D loading screen has Santa hats, snow and a festive box (game-core.js),
//  - a welcome message when you start playing.
// Testing: localStorage.exmas_force = "1" turns it on outside the dates.
(function () {
  "use strict";
  function on() {
    if (typeof window.exIsChristmas === "function") return window.exIsChristmas();
    try { if (localStorage.getItem("exmas_force") === "1") return true; } catch (e) { }
    const d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
  }
  if (!on()) return;

  document.title = "Explox - Merry Christmas";
  const css = document.createElement("style");
  css.textContent =
    "#exmasLights{position:fixed;left:0;right:0;top:0;height:22px;z-index:9997;pointer-events:none;display:flex;justify-content:space-between;overflow:hidden}" +
    "#exmasLights i{position:relative;display:block;width:12px;height:16px;margin-top:5px;border-radius:50% 50% 55% 55%;animation:exmasBlink 1.6s infinite}" +
    "#exmasLights i::before{content:'';position:absolute;left:3px;top:-5px;width:6px;height:6px;background:#2d2d2d;border-radius:2px}" +
    "#exmasLights:before{content:'';position:absolute;left:0;right:0;top:2px;height:2px;background:#1f3d27}" +
    "@keyframes exmasBlink{0%,100%{opacity:1;filter:brightness(1.4)}50%{opacity:.35;filter:brightness(.7)}}" +
    "#loginScreen{background-image:linear-gradient(180deg,rgba(120,10,25,.55),rgba(10,60,30,.55))!important}" +
    "#loginScreen h1{text-shadow:0 0 14px #ff3b3b,0 0 28px #2ecc71!important}" +
    "#loginScreen .accountCard{border:2px solid #c62828!important;box-shadow:0 0 10px rgba(46,204,113,.45)}" +
    "#exmasBanner{margin:6px auto 4px;padding:6px 14px;max-width:340px;border:2px solid #ffd54f;border-radius:12px;background:linear-gradient(90deg,#b71c1c,#1b5e20);color:#fff;font:800 15px system-ui,sans-serif;text-align:center;letter-spacing:1px}" +
    "#exmasSnow{position:fixed;inset:0;width:100%;height:100%;z-index:5;pointer-events:none}" +
    "#serverLoadingOverlay>div:last-of-type{border-color:#e53935!important;box-shadow:0 0 24px rgba(46,204,113,.55)}";
  document.head.appendChild(css);

  // ---- blinking lights across the top ----
  function lights() {
    if (document.getElementById("exmasLights") || !document.body) return;
    const w = document.createElement("div"); w.id = "exmasLights";
    const cols = ["#ff3b3b", "#4aa8ff", "#ffe066", "#66ff8a", "#ff7ad9"], n = Math.ceil(innerWidth / 34);
    for (let i = 0; i < n; i++) { const b = document.createElement("i"); b.style.background = cols[i % cols.length]; b.style.animationDelay = (i % 5) * 0.3 + "s"; b.style.boxShadow = "0 0 8px " + cols[i % cols.length]; w.appendChild(b); }
    document.body.appendChild(w);
  }

  // ---- falling snow over the login screen (and only there, so the game stays smooth) ----
  let snow = null, flakes = [], raf = 0;
  function visible(id) { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== "none"; }
  function snowLoop() {
    raf = 0;
    if (!visible("loginScreen")) { if (snow) snow.style.display = "none"; return; }
    if (!snow) { snow = document.createElement("canvas"); snow.id = "exmasSnow"; document.body.appendChild(snow); flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, v: 0.04 + Math.random() * 0.08, s: Math.random() * 6 })); }
    snow.style.display = "block";
    const W = snow.width = innerWidth, H = snow.height = innerHeight, c = snow.getContext("2d");
    c.clearRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.85)";
    flakes.forEach(f => { f.y += f.v / 60; f.s += 0.02; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); } c.beginPath(); c.arc((f.x + Math.sin(f.s) * 0.01) * W, f.y * H, f.r, 0, 6.28); c.fill(); });
    raf = requestAnimationFrame(snowLoop);
  }
  function banner() {
    const ls = document.getElementById("loginScreen"); if (!ls || document.getElementById("exmasBanner")) return;
    const h = ls.querySelector("h1"); const b = document.createElement("div"); b.id = "exmasBanner"; b.textContent = "MERRY CHRISTMAS!  Find Santa's 25 presents";
    if (h && h.parentNode) h.parentNode.insertBefore(b, h.nextSibling); else ls.insertBefore(b, ls.firstChild);
  }

  // ---- Santa hats on everybody in the city ----
  const redM = () => new THREE.MeshLambertMaterial({ color: 0xd32f2f }), whiteM = () => new THREE.MeshLambertMaterial({ color: 0xfafafa });
  function hatFor(npc) {
    const head = npc.group.children[0]; if (!head || !head.geometry || !head.geometry.parameters) return;
    const hy = head.position.y + (head.geometry.parameters.height || 0.9) / 2;
    const hasTop = npc.group.children.some(c => c !== head && c.position.y > hy - 0.1 && c.position.y < hy + 0.6 && Math.abs(c.position.x) < 0.2 && c.geometry && c.geometry.parameters && c.geometry.parameters.width > 0.6 && c.geometry.parameters.width < 1.6);
    const base = hy + (hasTop ? 0.2 : -0.05), g = new THREE.Group();
    const brim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.1), whiteM()); brim.position.y = 0.1; g.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.85, 8), redM()); cone.position.set(0, 0.62, 0); cone.rotation.z = 0.12; g.add(cone);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), whiteM()); pom.position.set(0.12, 1.08, 0); g.add(pom);
    g.position.y = base; g.name = "xmasHat"; npc.group.add(g); npc._xhat = true;
  }
  function hats() {
    if (typeof npcs === "undefined" || typeof THREE === "undefined") return;
    npcs.forEach(n => { if (n && n.group && !n._xhat) { try { hatFor(n); } catch (e) { n._xhat = true; } } });
  }

  // ---- welcome message ----
  let welcomed = false;
  function welcome() {
    if (welcomed || typeof playerGroup === "undefined" || !playerGroup || typeof showNotif !== "function") return;
    try { if (!document.getElementById("exmasHud") || getComputedStyle(document.getElementById("exmasHud")).display === "none") return; } catch (e) { return; }
    welcomed = true; showNotif("Merry Christmas! Everyone is wearing a Santa hat. Find Santa's 25 hidden presents!");
  }


  // ---- Christmas outfits: red/green clothes, striped scarves, elf hats, reindeer antlers ----
  const SAYS = ["Merry Christmas!", "Ho ho ho!", "Happy holidays!", "Have you found Santa's presents?", "I love the snow!", "Jingle bells!", "I hope I get a gift!", "Santa is by the big tree!", "Season's greetings!", "Cookies for Santa!"];
  function outfit(n, idx) {
    if (n._xout || !n.group) return; n._xout = true;
    const uniform = (window.exSmartNpcs && window.exSmartNpcs.isFighter && window.exSmartNpcs.isFighter(n)) || /Officer|Police|King|President|Guard/.test(n.role || "");
    const kind = idx % 6;                                   // 0-2 normal, 3 elf, 4 reindeer, 5 candy-cane stripes
    const ch = n.group.children, shirtCol = (idx % 2) ? 0xc62828 : 0x2e7d32;
    if (!uniform) [1, 2, 3].forEach(i => { const c = ch[i]; if (c && c.material && c.material.color) c.material.color.setHex(kind === 3 ? 0x2e7d32 : shirtCol); });
    const hat = n.group.getObjectByName("xmasHat");
    if (kind === 3 && hat && !uniform) hat.children.forEach(c => { if (c.geometry && c.geometry.type === "ConeGeometry") c.material.color.setHex(0x1b8f3a); });
    if (kind === 4 && hat && !uniform) {                    // reindeer: take off the hat, add antlers and a red nose
      n.group.remove(hat);
      const br = new THREE.MeshLambertMaterial({ color: 0x8d5a2b }), g = new THREE.Group(), head = ch[0], hy = head.position.y + 0.45;
      [-1, 1].forEach(sd => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), br); a.position.set(sd * 0.32, 0.35, 0); a.rotation.z = -sd * 0.3; g.add(a);
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.09), br); t.position.set(sd * 0.55, 0.55, 0); g.add(t); });
      g.position.y = hy; n.group.add(g);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.12), new THREE.MeshLambertMaterial({ color: 0xff2020 })); nose.position.set(0, head.position.y - 0.05, 0.5); n.group.add(nose);
    }
    // striped scarf for everybody (also the guards, it is cold)
    const head = ch[0], sy = head.position.y - 0.5, sc = new THREE.Group();
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 0.6), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xffffff : 0xd32f2f })); b.position.y = i * 0.07; sc.add(b); }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.1), new THREE.MeshLambertMaterial({ color: 0xd32f2f })); tail.position.set(0.3, -0.3, 0.33); sc.add(tail);
    sc.position.y = sy; n.group.add(sc);
  }
  function outfits() { if (typeof npcs === "undefined") return; npcs.forEach((n, i) => { if (n && n.group && n._xhat) { try { outfit(n, i); } catch (e) { n._xout = true; } } }); }
  let sayAt = 0;
  function chatter() {
    if (typeof npcs === "undefined" || typeof playerGroup === "undefined" || !playerGroup || typeof showSpeechBubble !== "function" || Date.now() < sayAt) return;
    sayAt = Date.now() + 7000 + Math.random() * 9000;
    const near = npcs.filter(n => n && n.group && !n.isDown && n.group.position.distanceTo(playerGroup.position) < 35);
    if (!near.length) return;
    const n = near[Math.floor(Math.random() * near.length)];
    try { showSpeechBubble(n.group, n.name, SAYS[Math.floor(Math.random() * SAYS.length)]); } catch (e) {}
  }

  // ---- your own Santa hat ----
  function playerHat() {
    if (typeof playerGroup === "undefined" || !playerGroup || playerGroup.getObjectByName("xmasHat")) return;
    // the player is a rigged model (bones, no box head), so build the hat by hand and sit it on top of the head
    const g = new THREE.Group(); g.name = "xmasHat";
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 12), whiteM()); g.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 10), redM()); cone.position.set(0.03, 0.34, 0); cone.rotation.z = 0.15; g.add(cone);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), whiteM()); pom.position.set(0.12, 0.66, 0); g.add(pom);
    g.position.y = 2.5; playerGroup.add(g);
  }

  // ---- snow on the roofs of the big buildings ----
  let capped = new WeakSet(), capCount = 0;
  function snowRoofs() {
    if (typeof scene === "undefined" || !scene || typeof THREE === "undefined" || capCount > 350) return;
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
    let added = 0;
    scene.children.forEach(o => {
      if (added > 60 || capped.has(o)) return; capped.add(o);
      const g = o.geometry && o.geometry.parameters; if (!o.isMesh || !g || !g.width || !g.height || !g.depth) return;
      if (o.userData && (o.userData.xmasCap || o.userData.isNPC)) return;
      if (g.height < 6 || g.width < 5 || g.depth < 5 || g.width > 90 || g.depth > 90 || o.rotation.x || o.rotation.z) return;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(g.width + 0.3, 0.45, g.depth + 0.3), m);
      cap.position.set(o.position.x, o.position.y + g.height / 2 + 0.22, o.position.z); cap.rotation.y = o.rotation.y; cap.userData.xmasCap = true;
      capped.add(cap); scene.add(cap); added++; capCount++;
    });
  }

  // ---- candy canes and snowmen around the Christmas tree area ----
  let decor = false;
  function decorate() {
    if (decor || typeof scene === "undefined" || !scene || typeof THREE === "undefined" || !window.exXmas) return;
    decor = true;
    const T = window.exXmas.TREE, g = new THREE.Group(); g.name = "xmasDecor";
    const red = new THREE.MeshLambertMaterial({ color: 0xe53935 }), wh = new THREE.MeshLambertMaterial({ color: 0xffffff }), col = new THREE.MeshLambertMaterial({ color: 0x222222 }), car = new THREE.MeshLambertMaterial({ color: 0xff8a00 });
    function cane(x, z) {
      const c = new THREE.Group();
      for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 8), i % 2 ? wh : red); s.position.y = 0.15 + i * 0.3; c.add(s); }
      for (let i = 0; i < 4; i++) { const a = i * 0.5, s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 8), i % 2 ? wh : red); s.position.set(Math.sin(a) * 0.35, 1.8 + Math.sin(a * 1.2) * 0.1 + i * 0.02, 0); s.rotation.z = -a; c.add(s); }
      c.position.set(x, 0, z); g.add(c);
    }
    function man(x, z) {
      const m = new THREE.Group();
      [[0.8, 0.8], [0.6, 1.8], [0.42, 2.55]].forEach(q => { const b = new THREE.Mesh(new THREE.SphereGeometry(q[0], 10, 8), wh); b.position.y = q[1]; m.add(b); });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.5, 6), car); nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.55, 0.5); m.add(nose);
      [-0.15, 0.15].forEach(e => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), col); eye.position.set(e, 2.7, 0.38); m.add(eye); });
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 10), col); hat.position.y = 3.1; m.add(hat);
      const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 10), col); hb.position.y = 2.86; m.add(hb);
      m.position.set(x, 0, z); m.rotation.y = Math.atan2(T.x - x, T.z - z); g.add(m);
    }
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; cane(T.x + Math.cos(a) * 5.4, T.z + Math.sin(a) * 5.4); }
    man(T.x - 6.5, T.z - 3.5); man(T.x + 2, T.z + 7.5); man(T.x - 3, T.z + 8);
    scene.add(g);
  }

  // ---- Christmas music (jingle bells, soft). Starts on your first click or key, mute button bottom-left ----
  const NOTES = { E: 659.25, G: 783.99, C: 523.25, D: 587.33, F: 698.46, A: 880, B: 987.77 };
  const TUNE = "E E E2 E E E2 E G C D E2 F F F F F E E E E D D E D G2 E E E2 E E E2 E G C D E2 F F F F F E E E G G F D C2".split(" ");
  let actx = null, music = null, muted = false, started = false;
  function playTune() {
    if (muted || !actx) { music = setTimeout(playTune, 1500); return; }
    let t = actx.currentTime + 0.1;
    TUNE.forEach(n => {
      const long = n.length > 1, f = NOTES[n[0]], d = long ? 0.62 : 0.31;
      [f, f * 2].forEach((fr, k) => {
        const o = actx.createOscillator(), gn = actx.createGain(); o.type = k ? "sine" : "triangle"; o.frequency.value = fr;
        gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(k ? 0.012 : 0.04, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.95);
        o.connect(gn); gn.connect(actx.destination); o.start(t); o.stop(t + d);
      });
      t += d;
    });
    music = setTimeout(playTune, (t - actx.currentTime + 6) * 1000);
  }
  function startMusic() {
    if (started) return; started = true;
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); playTune(); } catch (e) {}
    const b = document.createElement("button"); b.id = "exmasMusic"; b.textContent = "Music: on";
    b.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:9999;background:#c62828;color:#fff;border:2px solid #fff;border-radius:8px;padding:5px 10px;font:bold 12px sans-serif;cursor:pointer;opacity:.85";
    b.onclick = (e) => { e.stopPropagation(); muted = !muted; b.textContent = muted ? "Music: off" : "Music: on"; };
    document.body.appendChild(b);
  }
  ["click", "keydown", "touchstart"].forEach(ev => addEventListener(ev, startMusic, { once: true, passive: true }));

  setInterval(() => { playerHat(); snowRoofs(); decorate(); lights(); banner(); if (!raf) raf = requestAnimationFrame(snowLoop); hats(); outfits(); chatter(); welcome(); }, 1000);
  lights();
  window.exChristmasTheme = { on, hats, outfits, chatter, snowRoofs, decorate, playerHat, startMusic };
})();
