// Explox BUILD MODE.
// His ask: "make trees anywhere and land can be placed where you want and it is an item that can
// be used to fly to land, and can craft walls of different sizes, also a floor, and can rotate
// stuff, or spawn there if wanted".
// - Craft pieces from wood (Build menu, L key or the Build button). B is already the Bag. They go in your bag.
// - Place them in front of you: R rotates, click or Enter places, Esc cancels.
// - Placed pieces: walk up and press E / click to rotate or pick them back up.
// - Trees can be planted anywhere and chopped for wood like the Whispering Woods trees.
// - Land Plot: place your own piece of land anywhere. Keep the Land item: use it to fly to your
//   land from anywhere outside, move the land, or choose to spawn there when you start playing.
// Saved with the account (game-core.js saves window.EXBUILD as exBuild).
(function () {
  "use strict";
  const PIECES = {
    wall_s: { name: "Small Wall", w: 2, h: 3, d: 0.4, wood: 2, color: 0xb98a55, emoji: "🧱" },
    wall_m: { name: "Medium Wall", w: 4, h: 3, d: 0.4, wood: 4, color: 0xa87a48, emoji: "🧱" },
    wall_l: { name: "Big Wall", w: 8, h: 4, d: 0.4, wood: 8, color: 0x96693c, emoji: "🧱" },
    floor: { name: "Floor", w: 4, h: 0.2, d: 4, wood: 3, color: 0xc9a06a, emoji: "🟫" },
    tree: { name: "Tree", w: 1, h: 9, d: 1, wood: 1, color: 0x2d7a2d, emoji: "🌳" },
    land: { name: "Land Plot", w: 24, h: 0.2, d: 24, wood: 40, color: 0x4f9a3c, emoji: "🏝️" }
  };
  const ORDER = ["wall_s", "wall_m", "wall_l", "floor", "tree", "land"];
  const invId = t => "bld_" + t;
  window.EXBUILD_PIECES = PIECES;
  window.EXBUILD = window.EXBUILD || { land: null, spawn: false, pieces: [] };

  // ---------- helpers (pure, unit tested) ----------
  const snap = v => Math.round(v * 2) / 2;
  // collider half-sizes for a piece turned r quarter-turns (0..3)
  function footprint(t, r) { const p = PIECES[t], odd = (r & 1) === 1; return { hw: (odd ? p.d : p.w) / 2, hd: (odd ? p.w : p.d) / 2 }; }
  // a spot `dist` in front of a player at (x,z) facing yaw
  function spotAhead(x, z, yaw, dist) { return { x: snap(x + Math.sin(yaw) * dist), z: snap(z + Math.cos(yaw) * dist) }; }
  function have(t) { try { const it = playerInventory[invId(t)]; return it ? +it.qty || 0 : 0; } catch (e) { return 0; } }
  function take(t) { const k = invId(t), it = playerInventory[k]; if (!it || it.qty < 1) return false; it.qty--; if (it.qty <= 0) delete playerInventory[k]; return true; }
  function give(t) { addToInventory(invId(t), PIECES[t].name, PIECES[t].emoji); }
  const say = m => { if (typeof showNotif === "function") showNotif(m); };
  const save = () => { if (typeof saveCurrentUser === "function" && typeof currentUser !== "undefined" && currentUser) saveCurrentUser(); if (window.exupUpdate) exupUpdate(); };
  function outdoors() {
    const f = ["inHouse", "inMall", "inHotel", "inStore", "inFriendHouse", "inLandHouse", "inCountryHotel", "inAirportLounge", "inPrison", "inArcade", "inArenaBattle", "inMovieFight", "inBankInterior", "inShopInterior", "inSportsPark", "inHospital", "inSchool", "inVisitStore"];
    for (const n of f) { try { if (eval(n)) return false; } catch (e) { } }
    return true;
  }
  window.exbuildHelpers = { footprint, spotAhead, snap, PIECES };

  // ---------- crafting ----------
  function craft(t) {
    const p = PIECES[t]; if (!p) return false;
    if (t === "land" && (have("land") > 0 || EXBUILD.land)) { say("You already have your Land Plot. Use it to fly there or move it."); return false; }
    if ((+woodCount || 0) < p.wood) { say("You need " + p.wood + " wood to craft a " + p.name + ". You have " + Math.floor(woodCount) + "."); return false; }
    woodCount -= p.wood; if (typeof updateWood === "function") updateWood();
    give(t); say("Crafted a " + p.name + "! It is in your bag."); save(); return true;
  }

  // ---------- meshes for placed pieces ----------
  const live = []; // {rec, mesh, col, zone}
  function makeMesh(rec) {
    const p = PIECES[rec.t], g = new THREE.Group(), gy = groundHeightAt(rec.x, rec.z);
    const m = c => new THREE.MeshLambertMaterial({ color: c });
    if (rec.t === "tree") {
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5, 0.7), m(0x5c3a1e)); trunk.position.y = 2.5;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), m(0x2d7a2d)); canopy.position.y = 6.5;
      g.add(trunk); g.add(canopy); g.userData.trunk = trunk; g.userData.canopy = canopy;
    } else if (rec.t === "land") {
      const top = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.25, p.d), m(0x4f9a3c)); top.position.y = 0.02;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.6, 0.18, p.d + 0.6), m(0x7a5a36)); edge.position.y = -0.04;
      g.add(edge); g.add(top);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.3), m(0x6b4423)); post.position.set(-p.w / 2 + 1, 1.5, -p.d / 2 + 1); g.add(post);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.08), m(0xffd54f)); flag.position.set(-p.w / 2 + 1.75, 2.6, -p.d / 2 + 1); g.add(flag);
    } else {
      const b = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), m(p.color)); b.position.y = p.h / 2 + (rec.t === "floor" ? 0.05 : 0);
      b.castShadow = true; b.receiveShadow = true; g.add(b);
      if (rec.t !== "floor") { const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.1, 0.25, p.d + 0.1), m(0x6b4423)); trim.position.y = p.h - 0.12; g.add(trim); }
    }
    g.position.set(rec.x, gy, rec.z); g.rotation.y = (rec.r || 0) * Math.PI / 2; scene.add(g);
    return g;
  }
  function addLive(rec) {
    const L = { rec, mesh: makeMesh(rec), col: null, zone: null };
    if (rec.t === "wall_s" || rec.t === "wall_m" || rec.t === "wall_l" || rec.t === "tree") {
      const f = rec.t === "tree" ? { hw: .5, hd: .5 } : footprint(rec.t, rec.r || 0);
      L.col = addCol(CITY_COLS, rec.x, rec.z, f.hw, f.hd);
    }
    if (rec.t === "tree") {
      const tree = { x: rec.x, z: rec.z, baseY: 2.5, groundY: L.mesh.position.y, hp: 3, maxHp: 3, fallen: false, respawnAt: 0, trunk: L.mesh.userData.trunk, canopy: L.mesh.userData.canopy };
      // chopTree/fellTree move the trunk in world Y; our trunk lives inside a group, so give them a world-space trunk proxy
      tree.trunk = { scale: L.mesh.userData.trunk.scale, position: { set y(v) { L.mesh.userData.trunk.position.y = v - tree.groundY; }, get y() { return L.mesh.userData.trunk.position.y + tree.groundY; } } };
      L.tree = tree;
      L.zone = { x: rec.x, z: rec.z, r: 2.5, label: "🌳 Chop Tree for Wood", action: () => chopTree(tree), exbuild: true };
    } else if (rec.t === "land") {
      L.zone = { x: rec.x - PIECES.land.w / 2 + 1, z: rec.z - PIECES.land.d / 2 + 1, r: 2.5, label: "🏝️ Your Land: open Build menu", action: () => openMenu(), exbuild: true };
    } else {
      L.zone = { x: rec.x, z: rec.z, r: rec.t === "floor" ? 2.2 : 2.6, label: "🔨 " + PIECES[rec.t].name + ": rotate or pick up", action: () => pieceMenu(L), exbuild: true };
    }
    if (L.zone) CITY_ZONES.push(L.zone);
    live.push(L); return L;
  }
  function removeLive(L) {
    if (L.mesh) scene.remove(L.mesh);
    if (L.col) { const i = CITY_COLS.indexOf(L.col); if (i >= 0) CITY_COLS.splice(i, 1); }
    if (L.zone) { const i = CITY_ZONES.indexOf(L.zone); if (i >= 0) CITY_ZONES.splice(i, 1); }
    const i = live.indexOf(L); if (i >= 0) live.splice(i, 1);
  }
  function renderAll() {
    while (live.length) removeLive(live[0]);
    if (typeof scene === "undefined" || !scene) return false;
    if (EXBUILD.land) addLive({ t: "land", x: EXBUILD.land.x, z: EXBUILD.land.z, r: 0 });
    EXBUILD.pieces.forEach(rec => addLive(rec));
    return true;
  }
  window.exbuildFix = function (d) {
    const o = d && typeof d === "object" ? d : {};
    window.EXBUILD = { land: o.land && isFinite(o.land.x) && isFinite(o.land.z) ? { x: +o.land.x, z: +o.land.z } : null, spawn: !!o.spawn, pieces: Array.isArray(o.pieces) ? o.pieces.filter(p => p && PIECES[p.t] && p.t !== "land" && isFinite(p.x) && isFinite(p.z)).map(p => ({ t: p.t, x: +p.x, z: +p.z, r: (+p.r || 0) & 3 })) : [] };
    renderAll();
  };

  // ---------- placing ----------
  let ghost = null, gType = null, gRot = 0;
  function startPlace(t) {
    if (!outdoors()) { say("Go outside to build."); return; }
    if (have(t) < 1) { say("You have no " + PIECES[t].name + ". Craft one first."); return; }
    cancelPlace(); closeMenu();
    gType = t; gRot = 0;
    const p = PIECES[t], m = new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: .45, depthWrite: false });
    ghost = new THREE.Mesh(new THREE.BoxGeometry(t === "tree" ? 4 : p.w, t === "tree" ? 9 : Math.max(.3, p.h), t === "tree" ? 4 : p.d), m);
    scene.add(ghost); hint.style.display = "block"; updateGhost();
  }
  function ghostSpot() { const d = gType === "land" ? 16 : gType === "wall_l" ? 6 : 4.5; return spotAhead(playerGroup.position.x, playerGroup.position.z, yaw, d); }
  function updateGhost() {
    if (!ghost) return;
    const s = ghostSpot(), p = PIECES[gType], h = gType === "tree" ? 9 : Math.max(.3, p.h);
    ghost.position.set(s.x, groundHeightAt(s.x, s.z) + h / 2, s.z); ghost.rotation.y = gRot * Math.PI / 2;
    hint.textContent = "Placing " + p.name + "  |  R = rotate  |  Click or Enter = place  |  Esc = cancel";
  }
  function cancelPlace() { if (ghost) scene.remove(ghost); ghost = null; gType = null; hint.style.display = "none"; }
  function place(spot, rot) {
    const t = gType || placeType; if (!t) return false;
    const s = spot || ghostSpot(), r = (rot === undefined ? gRot : rot) & 3;
    if (t === "land") {
      if (!take("land") && !EXBUILD.land) return false;
      EXBUILD.land = { x: s.x, z: s.z }; give("land"); // the Land item stays in your bag: it is your ticket to fly back
      say("Your land is placed! Use the Land Plot in the Build menu to fly back here any time.");
    } else {
      if (!take(t)) { say("You have no " + PIECES[t].name + " left."); cancelPlace(); return false; }
      EXBUILD.pieces.push({ t, x: s.x, z: s.z, r });
      say(PIECES[t].name + " placed!");
    }
    renderAll(); save();
    if (t === "land" || have(t) < 1) cancelPlace(); else updateGhost();
    return true;
  }
  let placeType = null;
  window.exbuildPlaceAt = function (t, x, z, r) { placeType = t; const ok = place({ x: snap(x), z: snap(z) }, r || 0); placeType = null; return ok; };

  // ---------- placed piece menu: rotate / pick up ----------
  function pieceMenu(L) {
    if (ghost) return;
    menuBox.innerHTML = "<h2>" + PIECES[L.rec.t].name + "</h2><div class='row'><button data-a='rot'>Rotate</button><button data-a='up'>Pick up</button><button data-a='x'>Close</button></div>";
    menuBox.onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; if (a === "rot") rotatePiece(L.rec); else if (a === "up") pickUp(L.rec); closeMenu(); };
    showMenu();
  }
  function rotatePiece(rec) { rec.r = ((rec.r || 0) + 1) & 3; renderAll(); save(); say("Rotated!"); }
  function pickUp(rec) {
    const i = EXBUILD.pieces.indexOf(rec); if (i < 0) return false;
    EXBUILD.pieces.splice(i, 1); give(rec.t); renderAll(); save(); say(PIECES[rec.t].name + " is back in your bag."); return true;
  }
  window.exbuildRotate = rotatePiece; window.exbuildPickUp = pickUp;

  // ---------- land: fly there, move it, spawn there ----------
  function landSpot() { return EXBUILD.land ? { x: EXBUILD.land.x, z: EXBUILD.land.z + 4 } : null; }
  function flyToLand() {
    if (!EXBUILD.land) { say("Place your Land Plot first."); return false; }
    if (have("land") < 1) { say("You need your Land Plot item in your bag to fly there."); return false; }
    if (!outdoors()) { say("Go outside first, then fly to your land."); return false; }
    closeMenu(); cancelPlace();
    const s = landSpot(); playerGroup.position.set(s.x, groundHeightAt(s.x, s.z), s.z);
    if (typeof sfx !== "undefined" && sfx.notify) sfx.notify();
    say("Whoosh! You flew to your land."); return true;
  }
  window.exbuildFly = flyToLand;
  function moveLand() { if (have("land") < 1) { say("You need your Land Plot item."); return; } startPlace("land"); }
  function toggleSpawn() { EXBUILD.spawn = !EXBUILD.spawn; save(); say(EXBUILD.spawn ? "You will start at your land when you play." : "You will start in the city when you play."); renderMenu(); }
  const _start = window.startGame;
  if (typeof _start === "function") window.startGame = function () {
    const r = _start.apply(this, arguments);
    setTimeout(() => { renderAll(); if (EXBUILD.spawn && EXBUILD.land) { const s = landSpot(); playerGroup.position.set(s.x, groundHeightAt(s.x, s.z), s.z); say("Welcome back to your land!"); } }, 600);
    return r;
  };

  // ---------- UI ----------
  const css = document.createElement("style");
  css.textContent = "#exb{position:fixed;inset:0;z-index:99998;display:none;align-items:center;justify-content:center;background:rgba(5,8,20,.7);font-family:system-ui,sans-serif}" +
    "#exb .bx{background:#16233d;border:3px solid #8bd46a;border-radius:16px;padding:16px 18px;max-width:640px;width:94%;max-height:86vh;overflow:auto;color:#fff}" +
    "#exb h2{margin:0 0 6px;color:#8bd46a;letter-spacing:2px;text-align:center}#exb p{margin:4px 0 10px;color:#bcd;text-align:center;font-size:14px}" +
    "#exb .pc{display:flex;align-items:center;gap:8px;padding:7px 8px;border-bottom:1px solid #2a3a5a}#exb .pc b{flex:1}#exb .pc small{color:#bcd}" +
    "#exb button{background:#25406a;color:#fff;border:2px solid #4a7ad0;border-radius:10px;padding:6px 11px;font-weight:700;cursor:pointer}#exb button:hover{border-color:#8bd46a}#exb button:disabled{opacity:.4;cursor:default}" +
    "#exb .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px}" +
    "#exbbtn{position:fixed;left:12px;bottom:156px;z-index:9999;display:none;background:#8bd46a;color:#14203a;border:none;border-radius:20px;padding:8px 14px;font-weight:800;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.4)}" +
    "#exbhint{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:9999;display:none;background:rgba(10,16,34,.85);color:#fff;border:2px solid #66ccff;border-radius:12px;padding:8px 14px;font:700 14px system-ui,sans-serif;pointer-events:none}";
  document.head.appendChild(css);
  const ov = document.createElement("div"); ov.id = "exb"; const menuBox = document.createElement("div"); menuBox.className = "bx"; ov.appendChild(menuBox);
  const btn = document.createElement("button"); btn.id = "exbbtn"; btn.textContent = "Build (L)";
  const hint = document.createElement("div"); hint.id = "exbhint";
  (function mount() { if (!document.body) return setTimeout(mount, 200); document.body.appendChild(ov); document.body.appendChild(btn); document.body.appendChild(hint); })();
  let menuOpen = false;
  function showMenu() { menuOpen = true; ov.style.display = "flex"; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
  function closeMenu() { menuOpen = false; ov.style.display = "none"; }
  function renderMenu() {
    let h = "<h2>BUILD</h2><p>Craft pieces from wood, then place them anywhere outside. You have " + Math.floor(+woodCount || 0) + " wood.</p>";
    ORDER.forEach(t => {
      const p = PIECES[t], n = have(t);
      const size = t === "tree" ? "choppable tree" : t === "land" ? "24 x 24 land, fly to it any time" : p.w + " x " + p.d + (p.h > .3 ? ", " + p.h + " high" : "");
      let b = "<button data-a='craft' data-t='" + t + "'" + (t === "land" && (n || EXBUILD.land) ? " disabled" : "") + ">Craft (" + p.wood + " wood)</button>";
      if (t === "land" && EXBUILD.land) b += "<button data-a='fly'>Fly to my land</button><button data-a='move'>Move land</button><button data-a='spawn'>Start here: " + (EXBUILD.spawn ? "ON" : "OFF") + "</button>";
      else b += "<button data-a='place' data-t='" + t + "'" + (n ? "" : " disabled") + ">Place</button>";
      h += "<div class='pc'><b>" + p.name + " <small>(" + size + ")</small><br><small>In bag: " + n + "</small></b>" + b + "</div>";
    });
    h += "<p>Walk up to something you placed and press E or click it to rotate it or pick it up.</p><div class='row'><button data-a='x'>Close</button></div>";
    menuBox.innerHTML = h;
    menuBox.onclick = e => {
      const a = e.target.dataset && e.target.dataset.a, t = e.target.dataset && e.target.dataset.t; if (!a || e.target.disabled) return;
      if (a === "craft") { craft(t); renderMenu(); } else if (a === "place") startPlace(t); else if (a === "fly") flyToLand(); else if (a === "move") moveLand(); else if (a === "spawn") toggleSpawn(); else if (a === "x") closeMenu();
    };
  }
  function openMenu() { if (ghost) return; renderMenu(); showMenu(); }
  window.exbuildOpen = openMenu;
  btn.addEventListener("click", openMenu);
  setInterval(() => { const inGame = typeof currentUser !== "undefined" && !!currentUser; btn.style.display = inGame ? "block" : "none"; if (ghost) updateGhost(); }, 250);

  // keys and clicks while placing (capture phase, so the game does not also react)
  window.addEventListener("keydown", e => {
    const tag = (e.target && e.target.tagName) || ""; if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (ghost) {
      if (e.code === "KeyR") gRot = (gRot + 1) & 3; else if (e.code === "Enter") place(); else if (e.code === "Escape") cancelPlace(); else return;
      updateGhost(); e.preventDefault(); e.stopPropagation(); return;
    }
    if (menuOpen && e.code === "Escape") { closeMenu(); e.preventDefault(); e.stopPropagation(); return; }
    if (e.code === "KeyL" && !e.repeat && typeof currentUser !== "undefined" && currentUser && !menuOpen) { openMenu(); e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener("mousedown", e => { if (!ghost || e.button !== 0 || e.target === btn) return; place(); e.preventDefault(); e.stopPropagation(); }, true);
  document.addEventListener("click", e => { if (!ghost) return; if (e.target.closest && e.target.closest("#exb")) return; e.preventDefault(); e.stopPropagation(); }, true);

  // for the unit tests
  window.exbuildInternals = { craft, have, take, give, place, renderAll, live, flyToLand, startPlace, cancelPlace, outdoors };
})();
