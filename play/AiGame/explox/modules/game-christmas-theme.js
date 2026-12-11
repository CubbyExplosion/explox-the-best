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

  setInterval(() => { lights(); banner(); if (!raf) raf = requestAnimationFrame(snowLoop); hats(); welcome(); }, 1000);
  lights();
  window.exChristmasTheme = { on, hats };
})();
