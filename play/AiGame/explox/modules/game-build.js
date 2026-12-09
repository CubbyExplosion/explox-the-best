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
// - Materials (2026-12-09): walls/floors come in wood, stone, brick, glass and metal and each needs
//   500+ material (200+ of each kind). Materials live in the Build Storage (no weight limit):
//   chop trees (wood), mine rocks in Whispering Woods (stone), collect scrap (metal), 2 stone = 1 brick/glass.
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
  const SHAPES = ["wall_s", "wall_m", "wall_l", "floor"]; // these come in every material
  // His rule (2026-12-09): "a few materials", every wall or floor needs at least 500 material in
  // total, and every material in a recipe at least 200. Small wall and floor = 500, medium x1.5, big x2.
  const MATS = {
    wood: { name: "Wood", color: 0xb98a55, trim: 0x6b4423, main: "wood", second: "stone" },
    stone: { name: "Stone", color: 0x9a9a9a, trim: 0x6e6e6e, main: "stone", second: "wood" },
    brick: { name: "Brick", color: 0xb5452f, trim: 0xd8d0c0, main: "brick", second: "stone" },
    glass: { name: "Glass", color: 0x9fd8ff, trim: 0xcfd6dd, main: "glass", second: "metal", glass: true },
    metal: { name: "Metal", color: 0x8a95a5, trim: 0x4a5260, main: "metal", second: "wood" }
  };
  const MAT_ORDER = ["wood", "stone", "brick", "glass", "metal"];
  const SIZE_MULT = { wall_s: 1, floor: 1, wall_m: 1.5, wall_l: 2 };
  function costOf(t, m) {
    const M = MATS[m || "wood"], k = SIZE_MULT[t] || 1, c = {};
    c[M.main] = Math.round(300 * k); c[M.second] = (c[M.second] || 0) + Math.round(200 * k);
    return c;
  }
  const isShape = t => SHAPES.indexOf(t) >= 0;
  const invId = (t, m) => (!m || m === "wood" || !isShape(t)) ? "bld_" + t : "bld_" + t + "_" + m;
  const itemName = (t, m) => (m && m !== "wood" && isShape(t) ? MATS[m].name + " " : "") + PIECES[t].name;
  window.EXBUILD_PIECES = PIECES; window.EXBUILD_MATS = MATS;
  window.EXBUILD = window.EXBUILD || { land: null, spawn: false, pieces: [], store: {} };
  const store = () => { if (!EXBUILD.store || typeof EXBUILD.store !== "object") EXBUILD.store = {}; MAT_ORDER.forEach(k => { EXBUILD.store[k] = Math.max(0, +EXBUILD.store[k] || 0); }); return EXBUILD.store; };

  // ---------- helpers (pure, unit tested) ----------
  const snap = v => Math.round(v * 2) / 2;
  // collider half-sizes for a piece turned r quarter-turns (0..3)
  function footprint(t, r) { const p = PIECES[t], odd = (r & 1) === 1; return { hw: (odd ? p.d : p.w) / 2, hd: (odd ? p.w : p.d) / 2 }; }
  // a spot `dist` in front of a player at (x,z) facing yaw
  function spotAhead(x, z, yaw, dist) { return { x: snap(x + Math.sin(yaw) * dist), z: snap(z + Math.cos(yaw) * dist) }; }
  function have(t, m) { try { const it = playerInventory[invId(t, m)]; return it ? +it.qty || 0 : 0; } catch (e) { return 0; } }
  function take(t, m) { const k = invId(t, m), it = playerInventory[k]; if (!it || it.qty < 1) return false; it.qty--; if (it.qty <= 0) delete playerInventory[k]; return true; }
  function give(t, m) { addToInventory(invId(t, m), itemName(t, m), PIECES[t].emoji); }
  const say = m => { if (typeof showNotif === "function") showNotif(m); };
  const save = () => { if (typeof saveCurrentUser === "function" && typeof currentUser !== "undefined" && currentUser) saveCurrentUser(); if (window.exupUpdate) exupUpdate(); };
  function outdoors() {
    const f = ["inHouse", "inMall", "inHotel", "inStore", "inFriendHouse", "inLandHouse", "inCountryHotel", "inAirportLounge", "inPrison", "inArcade", "inArenaBattle", "inMovieFight", "inBankInterior", "inShopInterior", "inSportsPark", "inHospital", "inSchool", "inVisitStore"];
    for (const n of f) { try { if (eval(n)) return false; } catch (e) { } }
    return true;
  }
  window.exbuildHelpers = { footprint, spotAhead, snap, PIECES, MATS, costOf };

  // ---------- crafting ----------
  const woodAll = () => store().wood + (+woodCount || 0);
  function payWood(n) { // storage first, then the wood in your bag
    const st = store(), a = Math.min(st.wood, n); st.wood -= a; n -= a;
    if (n > 0) { woodCount -= n; if (typeof updateWood === "function") updateWood(); }
  }
  function craft(t, m) {
    const p = PIECES[t]; if (!p) return false;
    if (isShape(t)) {
      m = MATS[m] ? m : "wood";
      const c = costOf(t, m), st = store();
      const lack = Object.keys(c).filter(k => (k === "wood" ? woodAll() : st[k]) < c[k]);
      if (lack.length) { say("A " + itemName(t, m) + " needs " + costText(c) + ". Put materials in your Build Storage first."); return false; }
      Object.keys(c).forEach(k => { if (k === "wood") payWood(c[k]); else st[k] -= c[k]; });
      give(t, m); say("Crafted a " + itemName(t, m) + "! It is in your bag."); save(); return true;
    }
    if (t === "land" && (have("land") > 0 || EXBUILD.land)) { say("You already have your Land Plot. Use it to fly there or move it."); return false; }
    if (woodAll() < p.wood) { say("You need " + p.wood + " wood to craft a " + p.name + ". You have " + Math.floor(woodAll()) + "."); return false; }
    payWood(p.wood);
    give(t); say("Crafted a " + p.name + "! It is in your bag."); save(); return true;
  }
  const costText = c => Object.keys(c).map(k => c[k] + " " + MATS[k].name.toLowerCase()).join(" + ");

  // ---------- Build Storage (no weight limit) + materials ----------
  // Your bag only holds 100, so materials go into storage: fill your bag, then "Put in storage".
  function stoneInBag() { try { const it = playerInventory.mat_stone; return it ? +it.qty || 0 : 0; } catch (e) { return 0; } }
  function deposit() {
    const st = store(), w = Math.floor(+woodCount || 0), sc = Math.floor(+scrapMetal || 0), sn = stoneInBag();
    st.wood += w; woodCount -= w; st.metal += sc; scrapMetal -= sc; st.stone += sn; delete playerInventory.mat_stone;
    if (typeof updateWood === "function") updateWood(); try { if (typeof updateScrapMetal === "function") updateScrapMetal(); } catch (e) { }
    say(w + sn + sc ? "Stored " + w + " wood, " + sn + " stone and " + sc + " metal (from scrap)." : "Nothing to store. Chop trees, mine rocks or collect scrap."); save();
    return w + sn + sc;
  }
  // 2 stone -> 1 brick or 1 glass, in storage
  function convert(to, n) {
    const st = store(); n = Math.min(n, Math.floor(st.stone / 2)); if (n < 1) { say("You need at least 2 stone in storage."); return 0; }
    st.stone -= n * 2; st[to] += n; say("Made " + n + " " + MATS[to].name.toLowerCase() + "!"); save(); return n;
  }

  // ---------- rocks to mine for stone (between the Whispering Woods trees) ----------
  const ROCKS = [];
  function buildRocks() {
    if (ROCKS.length || typeof scene === "undefined" || !scene || typeof WOODS_CENTER === "undefined") return;
    const mm = c => new THREE.MeshLambertMaterial({ color: c });
    for (let i = 0; i < 10 && ROCKS.length < 40; i++) for (let j = 0; j < 10 && ROCKS.length < 40; j++) {
      if ((i + j) % 2) continue;
      const dx = (i - 5) * 10 + 5, dz = (j - 5) * 10 + 5;
      if (Math.hypot(dx, dz - 14) < 9 || Math.hypot(dx - 25, dz) < 9) continue; // keep clear of the crafting table and dummy
      const x = WOODS_CENTER.x + dx, z = WOODS_CENTER.z + dz, gy = groundHeightAt(x, z), g = new THREE.Group();
      const a = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 0), mm(0x8d8d8d)); a.position.y = 0.7; a.scale.set(1.2, 0.8, 1);
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), mm(0x7a7a7a)); b.position.set(0.9, 0.45, 0.4);
      g.add(a); g.add(b); g.position.set(x, gy, z); scene.add(g);
      const rock = { x, z, g, hp: 5, maxHp: 5 };
      addCol(CITY_COLS, x, z, 1.1, 0.9);
      CITY_ZONES.push({ x, z, r: 2.8, label: "🪨 Mine Rock for Stone", action: () => mineRock(rock), exbuild: true });
      ROCKS.push(rock);
    }
  }
  function mineRock(rock) {
    if (rock.hp <= 0) { say("This rock is used up. It comes back soon."); return false; }
    if (window.exupBagFull && exupBagFull(5)) return false;
    if (typeof triggerSwing === "function") triggerSwing(); try { sfx.chop(); } catch (e) { }
    rock.hp--; addToInventory("mat_stone", "Stone", "🪨"); playerInventory.mat_stone.qty += 4; // +5 stone a hit
    say("+5 stone (" + stoneInBag() + " in your bag)" + (rock.hp ? "" : " - rock used up!"));
    if (rock.hp <= 0) { rock.g.visible = false; setTimeout(() => { rock.hp = rock.maxHp; rock.g.visible = true; }, 60000); }
    if (window.exupUpdate) exupUpdate(); return true;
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
      const M = MATS[rec.m] || MATS.wood, bm = m(M.color);
      if (M.glass) { bm.transparent = true; bm.opacity = 0.45; }
      const b = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), bm); b.position.y = p.h / 2 + (rec.t === "floor" ? 0.05 : 0);
      b.castShadow = !M.glass; b.receiveShadow = true; g.add(b);
      if (rec.t !== "floor") { const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.1, 0.25, p.d + 0.1), m(M.trim)); trim.position.y = p.h - 0.12; g.add(trim); }
      if (rec.m === "brick" && rec.t !== "floor") for (let k = 1; k < Math.floor(p.h / 0.5); k++) { const line = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.02, 0.05, p.d + 0.02), m(0xd8d0c0)); line.position.y = k * 0.5; g.add(line); }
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
      L.zone = { x: rec.x, z: rec.z, r: rec.t === "floor" ? 2.2 : 2.6, label: "🔨 " + itemName(rec.t, rec.m) + ": rotate or pick up", action: () => pieceMenu(L), exbuild: true };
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
    buildRocks();
    if (EXBUILD.land) addLive({ t: "land", x: EXBUILD.land.x, z: EXBUILD.land.z, r: 0 });
    EXBUILD.pieces.forEach(rec => addLive(rec));
    return true;
  }
  window.exbuildFix = function (d) {
    const o = d && typeof d === "object" ? d : {};
    window.EXBUILD = { land: o.land && isFinite(o.land.x) && isFinite(o.land.z) ? { x: +o.land.x, z: +o.land.z } : null, spawn: !!o.spawn, pieces: Array.isArray(o.pieces) ? o.pieces.filter(p => p && PIECES[p.t] && p.t !== "land" && isFinite(p.x) && isFinite(p.z)).map(p => ({ t: p.t, m: MATS[p.m] ? p.m : "wood", x: +p.x, z: +p.z, r: (+p.r || 0) & 3 })) : [], store: {} };
    if (o.store && typeof o.store === "object") MAT_ORDER.forEach(k => { EXBUILD.store[k] = Math.max(0, +o.store[k] || 0); }); store();
    renderAll();
  };

  // ---------- placing ----------
  let ghost = null, gType = null, gRot = 0, gMat = "wood";
  function startPlace(t, mt) {
    if (!outdoors()) { say("Go outside to build."); return; }
    if (have(t, mt) < 1) { say("You have no " + itemName(t, mt) + ". Craft one first."); return; }
    cancelPlace(); closeMenu();
    gType = t; gRot = 0; gMat = MATS[mt] ? mt : "wood";
    const p = PIECES[t], m = new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: .45, depthWrite: false });
    ghost = new THREE.Mesh(new THREE.BoxGeometry(t === "tree" ? 4 : p.w, t === "tree" ? 9 : Math.max(.3, p.h), t === "tree" ? 4 : p.d), m);
    scene.add(ghost); hint.style.display = "block"; updateGhost();
  }
  function ghostSpot() { const d = gType === "land" ? 16 : gType === "wall_l" ? 6 : 4.5; return spotAhead(playerGroup.position.x, playerGroup.position.z, yaw, d); }
  function updateGhost() {
    if (!ghost) return;
    const s = ghostSpot(), p = PIECES[gType], h = gType === "tree" ? 9 : Math.max(.3, p.h);
    ghost.position.set(s.x, groundHeightAt(s.x, s.z) + h / 2, s.z); ghost.rotation.y = gRot * Math.PI / 2;
    hint.textContent = "Placing " + itemName(gType, gMat) + "  |  R = rotate  |  Click or Enter = place  |  Esc = cancel";
  }
  function cancelPlace() { if (ghost) scene.remove(ghost); ghost = null; gType = null; hint.style.display = "none"; }
  function place(spot, rot) {
    const t = gType || placeType, mt = gType ? gMat : placeMat; if (!t) return false;
    const s = spot || ghostSpot(), r = (rot === undefined ? gRot : rot) & 3;
    if (t === "land") {
      if (!take("land") && !EXBUILD.land) return false;
      EXBUILD.land = { x: s.x, z: s.z }; give("land"); // the Land item stays in your bag: it is your ticket to fly back
      say("Your land is placed! Use the Land Plot in the Build menu to fly back here any time.");
    } else {
      if (!take(t, mt)) { say("You have no " + itemName(t, mt) + " left."); cancelPlace(); return false; }
      EXBUILD.pieces.push({ t, m: isShape(t) ? (MATS[mt] ? mt : "wood") : "wood", x: s.x, z: s.z, r });
      say(itemName(t, mt) + " placed!");
    }
    renderAll(); save();
    if (t === "land" || have(t, mt) < 1) cancelPlace(); else updateGhost();
    return true;
  }
  let placeType = null, placeMat = "wood";
  window.exbuildPlaceAt = function (t, x, z, r, mt) { placeType = t; placeMat = mt || "wood"; const ok = place({ x: snap(x), z: snap(z) }, r || 0); placeType = null; placeMat = "wood"; return ok; };

  // ---------- placed piece menu: rotate / pick up ----------
  function pieceMenu(L) {
    if (ghost) return;
    menuBox.innerHTML = "<h2>" + itemName(L.rec.t, L.rec.m) + "</h2><div class='row'><button data-a='rot'>Rotate</button><button data-a='up'>Pick up</button><button data-a='x'>Close</button></div>";
    menuBox.onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; if (a === "rot") rotatePiece(L.rec); else if (a === "up") pickUp(L.rec); closeMenu(); };
    showMenu();
  }
  function rotatePiece(rec) { rec.r = ((rec.r || 0) + 1) & 3; renderAll(); save(); say("Rotated!"); }
  function pickUp(rec) {
    const i = EXBUILD.pieces.indexOf(rec); if (i < 0) return false;
    EXBUILD.pieces.splice(i, 1); give(rec.t, rec.m); renderAll(); save(); say(itemName(rec.t, rec.m) + " is back in your bag."); return true;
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
  let menuMat = "wood";
  function renderMenu() {
    const st = store();
    let h = "<h2>BUILD</h2><p>Walls and floors need lots of materials. Fill your bag, then put it all in your Build Storage (no weight limit).</p>";
    h += "<div class='pc'><b>Build Storage<br><small>" + MAT_ORDER.map(k => MATS[k].name + ": " + Math.floor(st[k])).join(" | ") + "</small><br><small>In your bag: " + Math.floor(+woodCount || 0) + " wood, " + stoneInBag() + " stone, " + Math.floor(+scrapMetal || 0) + " scrap (= metal)</small></b><button data-a='dep'>Put in storage</button></div>";
    h += "<div class='pc'><b>Make materials<br><small>2 stone = 1 brick or 1 glass. Mine rocks in Whispering Woods for stone.</small></b><button data-a='conv' data-to='brick' data-n='10'>10 brick</button><button data-a='conv' data-to='brick' data-n='100'>100 brick</button><button data-a='conv' data-to='glass' data-n='10'>10 glass</button><button data-a='conv' data-to='glass' data-n='100'>100 glass</button></div>";
    h += "<div class='row'>" + MAT_ORDER.map(k => "<button data-a='mat' data-m='" + k + "'" + (k === menuMat ? " style='border-color:#8bd46a;background:#2f5a3a'" : "") + ">" + MATS[k].name + "</button>").join("") + "</div>";
    ORDER.forEach(t => {
      const p = PIECES[t], shape = isShape(t), mt = shape ? menuMat : "wood", n = have(t, mt);
      const size = t === "tree" ? "choppable tree" : t === "land" ? "24 x 24 land, fly to it any time" : p.w + " x " + p.d + (p.h > .3 ? ", " + p.h + " high" : "");
      const cost = shape ? costText(costOf(t, mt)) : p.wood + " wood";
      let b = "<button data-a='craft' data-t='" + t + "'" + (t === "land" && (n || EXBUILD.land) ? " disabled" : "") + ">Craft</button>";
      if (t === "land" && EXBUILD.land) b += "<button data-a='fly'>Fly to my land</button><button data-a='move'>Move land</button><button data-a='spawn'>Start here: " + (EXBUILD.spawn ? "ON" : "OFF") + "</button>";
      else b += "<button data-a='place' data-t='" + t + "'" + (n ? "" : " disabled") + ">Place</button>";
      h += "<div class='pc'><b>" + itemName(t, mt) + " <small>(" + size + ")</small><br><small>Needs: " + cost + " | In bag: " + n + "</small></b>" + b + "</div>";
    });
    h += "<p>Walk up to something you placed and press E or click it to rotate it or pick it up.</p><div class='row'><button data-a='x'>Close</button></div>";
    menuBox.innerHTML = h;
    menuBox.onclick = e => {
      const ds = e.target.dataset || {}, a = ds.a, t = ds.t; if (!a || e.target.disabled) return;
      const mt = isShape(t) ? menuMat : "wood";
      if (a === "craft") { craft(t, mt); renderMenu(); } else if (a === "place") startPlace(t, mt); else if (a === "fly") flyToLand(); else if (a === "move") moveLand(); else if (a === "spawn") toggleSpawn();
      else if (a === "mat") { menuMat = ds.m; renderMenu(); } else if (a === "dep") { deposit(); renderMenu(); } else if (a === "conv") { convert(ds.to, +ds.n); renderMenu(); } else if (a === "x") closeMenu();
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
  window.exbuildInternals = { craft, have, take, give, place, renderAll, live, flyToLand, startPlace, cancelPlace, outdoors, deposit, convert, store, mineRock, ROCKS, buildRocks, costOf };
})();
