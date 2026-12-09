// Explox BUILD MODE (Build menu: L key or the green Build button; B is the Bag).
// What he asked for, step by step:
// - walls and floors you craft and place anywhere outside; R rotates, click/Enter places, Esc cancels
// - 5 materials (wood, stone, brick, glass, metal); every wall/floor needs 500+ material in total and
//   200+ of each kind in it. Materials live in the Build Storage (no weight limit, the bag max is 100)
// - 10 sizes for walls and floors, and you choose the colour (or keep the material's own colour)
// - walls can be broken: press F next to a wall to hit it with your weapon; broken walls can be fixed
// - no craftable trees or land any more: land is bought at the Everything Stand next to your house
//   (10 x 10 up to 500 x 500, in steps of 10; 10 x 10 costs 10,000 S.I.P., bigger land costs more by area)
// - the Land Deed in your bag flies you to your land; you can move the land or start the game there
// Saved with the account (game-core.js saves window.EXBUILD as exBuild).
(function () {
  "use strict";
  const MATS = {
    wood: { name: "Wood", color: 0xb98a55, trim: 0x6b4423, main: "wood", second: "stone", strength: 1 },
    stone: { name: "Stone", color: 0x9a9a9a, trim: 0x6e6e6e, main: "stone", second: "wood", strength: 2 },
    brick: { name: "Brick", color: 0xb5452f, trim: 0xd8d0c0, main: "brick", second: "stone", strength: 2.5 },
    glass: { name: "Glass", color: 0x9fd8ff, trim: 0xcfd6dd, main: "glass", second: "metal", strength: 0.6, glass: true },
    metal: { name: "Metal", color: 0x8a95a5, trim: 0x4a5260, main: "metal", second: "wood", strength: 3 }
  };
  const MAT_ORDER = ["wood", "stone", "brick", "glass", "metal"];
  const COLORS = [null, 0xffffff, 0x222222, 0xe53935, 0xff9800, 0xffd54f, 0x43a047, 0x1e88e5, 0x8e24aa, 0xec407a, 0x795548, 0x00bcd4];
  const SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const LAND_SIZES = []; for (let n = 10; n <= 500; n += 10) LAND_SIZES.push(n);
  const landPrice = n => Math.round(10000 * (n / 10) * (n / 10)); // 10 x 10 = 10,000; price grows with the area

  // ---------- sizes, costs, ids (pure, unit tested) ----------
  function dims(t, k) {
    k = Math.max(1, Math.min(10, k | 0 || 1));
    if (t === "wall") return { w: 2 * k, h: Math.round((3 + (k - 1) * 0.3) * 10) / 10, d: 0.4 };
    if (t === "floor") return { w: 2 * k, h: 0.2, d: 2 * k };
    if (t === "tree") return { w: 1, h: 9, d: 1 };
    return { w: 1, h: 1, d: 1 };
  }
  function costOf(t, m, k) {
    const M = MATS[m] || MATS.wood, mult = 1 + ((k || 1) - 1) * 0.25, c = {};
    c[M.main] = Math.round(300 * mult); c[M.second] = (c[M.second] || 0) + Math.round(200 * mult);
    return c;
  }
  const maxHp = rec => Math.round(100 * (rec.k || 1) * (MATS[rec.m] || MATS.wood).strength);
  const snap = v => Math.round(v * 2) / 2;
  function footprint(t, r, k) { const p = dims(t, k), odd = (r & 1) === 1; return { hw: (odd ? p.d : p.w) / 2, hd: (odd ? p.w : p.d) / 2 }; }
  function spotAhead(x, z, yaw, dist) { return { x: snap(x + Math.sin(yaw) * dist), z: snap(z + Math.cos(yaw) * dist) }; }
  const invId = (t, m, k) => t === "land" ? "bld_land" : "bld_" + t + "_" + (k || 1) + "_" + (m || "wood");
  const pieceName = t => t === "wall" ? "Wall" : t === "floor" ? "Floor" : t === "tree" ? "Tree" : "Land Deed";
  const itemName = (t, m, k) => t === "land" ? "Land Deed" : t === "tree" ? "Tree" : (MATS[m] || MATS.wood).name + " " + pieceName(t) + " (size " + (k || 1) + ")";
  window.EXBUILD_MATS = MATS;
  window.exbuildHelpers = { footprint, spotAhead, snap, MATS, costOf, dims, landPrice, LAND_SIZES, maxHp };

  window.EXBUILD = window.EXBUILD || { land: null, spawn: false, pieces: [], store: {} };
  const store = () => { if (!EXBUILD.store || typeof EXBUILD.store !== "object") EXBUILD.store = {}; MAT_ORDER.forEach(k => { EXBUILD.store[k] = Math.max(0, +EXBUILD.store[k] || 0); }); return EXBUILD.store; };

  function have(t, m, k) { try { const it = playerInventory[invId(t, m, k)]; return it ? +it.qty || 0 : 0; } catch (e) { return 0; } }
  function take(t, m, k) { const id = invId(t, m, k), it = playerInventory[id]; if (!it || it.qty < 1) return false; it.qty--; if (it.qty <= 0) delete playerInventory[id]; return true; }
  function give(t, m, k) { addToInventory(invId(t, m, k), itemName(t, m, k), t === "land" ? "📜" : t === "floor" ? "🟫" : "🧱"); return have(t, m, k) > 0; }
  const roomFor = n => !window.exupBagWeight || exupBagWeight() + n <= exupBagMax();
  const say = m => { if (typeof showNotif === "function") showNotif(m); };
  const save = () => { if (typeof saveCurrentUser === "function" && typeof currentUser !== "undefined" && currentUser) saveCurrentUser(); if (window.exupUpdate) exupUpdate(); };
  function outdoors() {
    const f = ["inHouse", "inMall", "inHotel", "inStore", "inFriendHouse", "inLandHouse", "inCountryHotel", "inAirportLounge", "inPrison", "inArcade", "inArenaBattle", "inMovieFight", "inBankInterior", "inShopInterior", "inSportsPark", "inHospital", "inSchool", "inVisitStore"];
    for (const n of f) { try { if (eval(n)) return false; } catch (e) { } }
    return true;
  }

  // ---------- crafting from the Build Storage ----------
  const woodAll = () => store().wood + (+woodCount || 0);
  function payWood(n) { const st = store(), a = Math.min(st.wood, n); st.wood -= a; n -= a; if (n > 0) { woodCount -= n; if (typeof updateWood === "function") updateWood(); } }
  const costText = c => Object.keys(c).map(k => c[k] + " " + MATS[k].name.toLowerCase()).join(" + ");
  function canPay(c) { const st = store(); return Object.keys(c).every(k => (k === "wood" ? woodAll() : st[k]) >= c[k]); }
  function pay(c) { const st = store(); Object.keys(c).forEach(k => { if (k === "wood") payWood(c[k]); else st[k] -= c[k]; }); }
  function craft(t, m, k) {
    if (t !== "wall" && t !== "floor") { say("You can only craft walls and floors. Land is bought at the Everything Stand by your house."); return false; }
    m = MATS[m] ? m : "wood"; k = Math.max(1, Math.min(10, k | 0 || 1));
    const c = costOf(t, m, k);
    if (!canPay(c)) { say("A " + itemName(t, m, k) + " needs " + costText(c) + ". Put materials in your Build Storage first."); return false; }
    if (!roomFor(1)) { say("Your bag is full. Make room first."); return false; }
    pay(c); give(t, m, k); say("Crafted a " + itemName(t, m, k) + "! It is in your bag."); save(); return true;
  }

  // ---------- Build Storage + materials ----------
  function stoneInBag() { try { const it = playerInventory.mat_stone; return it ? +it.qty || 0 : 0; } catch (e) { return 0; } }
  function deposit(quiet) {
    const st = store(), w = Math.floor(+woodCount || 0), sc = Math.floor(+scrapMetal || 0), sn = stoneInBag();
    st.wood += w; woodCount -= w; st.metal += sc; scrapMetal -= sc; st.stone += sn; delete playerInventory.mat_stone;
    if (typeof updateWood === "function") updateWood(); try { if (typeof updateScrapMetal === "function") updateScrapMetal(); } catch (e) { }
    if (!quiet) say(w + sn + sc ? "Stored " + w + " wood, " + sn + " stone and " + sc + " metal (from scrap)." : "Nothing to store. Chop trees, mine rocks or collect scrap.");
    save(); return w + sn + sc;
  }
  function convert(to, n) {
    const st = store(); n = Math.min(n, Math.floor(st.stone / 2)); if (n < 1) { say("You need at least 2 stone in storage."); return 0; }
    st.stone -= n * 2; st[to] += n; say("Made " + n + " " + MATS[to].name.toLowerCase() + "!"); save(); return n;
  }
  // Hard bag limit (his rule: "your max weight doesn't allow you to carry more than it"). Anything
  // over the max that still arrives in the bag (gifts, quest rewards...) goes straight to storage.
  function enforceBag() {
    if (!window.exupBagWeight || typeof currentUser === "undefined" || !currentUser) return 0;
    let over = Math.ceil(exupBagWeight() - exupBagMax()); if (over <= 0) return 0;
    const st = store(); let moved = 0;
    const mv = (get, set, key) => { if (over <= 0) return; const have0 = Math.floor(get()), n = Math.min(have0, over); if (n > 0) { set(have0 - n); st[key] += n; over -= n; moved += n; } };
    mv(() => +woodCount || 0, v => { woodCount = v; }, "wood");
    mv(() => stoneInBag(), v => { if (v > 0) playerInventory.mat_stone.qty = v; else delete playerInventory.mat_stone; }, "stone");
    mv(() => +scrapMetal || 0, v => { scrapMetal = v; }, "metal");
    if (moved) { if (typeof updateWood === "function") updateWood(); try { updateScrapMetal(); } catch (e) { } say("Your bag is full! " + moved + " extra material went to your Build Storage."); save(); }
    return moved;
  }
  setInterval(enforceBag, 700);

  // ---------- rocks to mine for stone (between the Whispering Woods trees) ----------
  const ROCKS = [];
  function buildRocks() {
    if (ROCKS.length || typeof scene === "undefined" || !scene || typeof WOODS_CENTER === "undefined") return;
    const mm = c => new THREE.MeshLambertMaterial({ color: c });
    for (let i = 0; i < 10 && ROCKS.length < 40; i++) for (let j = 0; j < 10 && ROCKS.length < 40; j++) {
      if ((i + j) % 2) continue;
      const dx = (i - 5) * 10 + 5, dz = (j - 5) * 10 + 5;
      if (Math.hypot(dx, dz - 14) < 9 || Math.hypot(dx - 25, dz) < 9) continue;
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
    rock.hp--; addToInventory("mat_stone", "Stone", "🪨"); playerInventory.mat_stone.qty += 4;
    say("+5 stone (" + stoneInBag() + " in your bag)" + (rock.hp ? "" : " - rock used up!"));
    if (rock.hp <= 0) { rock.g.visible = false; setTimeout(() => { rock.hp = rock.maxHp; rock.g.visible = true; }, 60000); }
    if (window.exupUpdate) exupUpdate(); return true;
  }

  // ---------- placed pieces ----------
  const live = [];
  const mat = (c, extra) => Object.assign(new THREE.MeshLambertMaterial({ color: c }), extra || {});
  function pieceColor(rec) { const M = MATS[rec.m] || MATS.wood; return rec.c != null ? rec.c : M.color; }
  function makeMesh(rec) {
    const g = new THREE.Group(), gy = groundHeightAt(rec.x, rec.z);
    if (rec.t === "tree") {
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5, 0.7), mat(0x5c3a1e)); trunk.position.y = 2.5;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), mat(0x2d7a2d)); canopy.position.y = 6.5;
      g.add(trunk); g.add(canopy); g.userData.trunk = trunk; g.userData.canopy = canopy;
    } else if (rec.t === "land") {
      const n = rec.size || 24;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(n + 0.6, 0.18, n + 0.6), mat(0x7a5a36)); edge.position.y = -0.04; g.add(edge);
      const top = new THREE.Mesh(new THREE.BoxGeometry(n, 0.25, n), mat(0x4f9a3c)); top.position.y = 0.02; g.add(top);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.3), mat(0x6b4423)); post.position.set(-n / 2 + 1, 1.5, -n / 2 + 1); g.add(post);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.08), mat(0xffd54f)); flag.position.set(-n / 2 + 1.75, 2.6, -n / 2 + 1); g.add(flag);
    } else {
      const p = dims(rec.t, rec.k), M = MATS[rec.m] || MATS.wood, hp = rec.hp == null ? maxHp(rec) : rec.hp, mh = maxHp(rec);
      if (rec.t === "wall" && hp <= 0) { // broken: a pile of rubble
        for (let q = 0; q < Math.min(8, 2 + rec.k); q++) { const s = 0.4 + (q % 3) * 0.2, c = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.6, s), mat(pieceColor(rec))); c.position.set((q / Math.max(1, 1 + rec.k) - 0.5) * p.w * 0.9, s * 0.3, ((q * 37) % 7) / 10 - 0.3); c.rotation.y = q; g.add(c); }
      } else {
        const col = new THREE.Color(pieceColor(rec)); if (rec.t === "wall" && hp < mh) col.multiplyScalar(0.55 + 0.45 * hp / mh); // damaged walls look darker
        const bm = mat(col.getHex()); if (M.glass) { bm.transparent = true; bm.opacity = 0.45; }
        const b = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), bm); b.position.y = p.h / 2 + (rec.t === "floor" ? 0.05 : 0);
        b.castShadow = !M.glass; b.receiveShadow = true; g.add(b); g.userData.body = b;
        if (rec.t === "wall") {
          const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.1, 0.25, p.d + 0.1), mat(M.trim)); trim.position.y = p.h - 0.12; g.add(trim);
          if (rec.m === "brick") for (let q = 1; q < Math.floor(p.h / 0.5); q++) { const line = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.02, 0.05, p.d + 0.02), mat(0xd8d0c0)); line.position.y = q * 0.5; g.add(line); }
          if (hp < mh * 0.6) for (let q = 0; q < 3; q++) { const cr = new THREE.Mesh(new THREE.BoxGeometry(0.08, p.h * 0.4, p.d + 0.04), mat(0x222222)); cr.position.set((q - 1) * p.w * 0.3, p.h * (0.3 + q * 0.15), 0); cr.rotation.z = 0.5 - q * 0.4; g.add(cr); } // cracks
        }
      }
    }
    g.position.set(rec.x, gy, rec.z); g.rotation.y = (rec.r || 0) * Math.PI / 2; scene.add(g);
    return g;
  }
  function addLive(rec) {
    const L = { rec, mesh: makeMesh(rec), col: null, zone: null };
    const broken = rec.t === "wall" && rec.hp != null && rec.hp <= 0;
    if ((rec.t === "wall" && !broken) || rec.t === "tree") {
      const f = rec.t === "tree" ? { hw: .5, hd: .5 } : footprint("wall", rec.r || 0, rec.k);
      L.col = addCol(CITY_COLS, rec.x, rec.z, f.hw, f.hd);
    }
    if (rec.t === "tree") {
      const tree = { x: rec.x, z: rec.z, baseY: 2.5, groundY: L.mesh.position.y, hp: 3, maxHp: 3, fallen: false, respawnAt: 0, canopy: L.mesh.userData.canopy };
      tree.trunk = { scale: L.mesh.userData.trunk.scale, position: { set y(v) { L.mesh.userData.trunk.position.y = v - tree.groundY; }, get y() { return L.mesh.userData.trunk.position.y + tree.groundY; } } };
      L.zone = { x: rec.x, z: rec.z, r: 2.5, label: "🌳 Chop Tree for Wood", action: () => chopTree(tree), exbuild: true };
    } else if (rec.t === "land") {
      const n = rec.size || 24;
      L.zone = { x: rec.x - n / 2 + 1, z: rec.z - n / 2 + 1, r: 2.5, label: "🏝️ Your Land: open Build menu", action: () => openMenu(), exbuild: true };
    } else {
      const p = dims(rec.t, rec.k);
      L.zone = { x: rec.x, z: rec.z, r: Math.min(4, 1.6 + p.w / 4), label: broken ? "🔧 Fix " + itemName(rec.t, rec.m, rec.k) : "🔨 " + itemName(rec.t, rec.m, rec.k) + ": rotate, paint, pick up", action: () => pieceMenu(L), exbuild: true };
    }
    CITY_ZONES.push(L.zone);
    live.push(L); return L;
  }
  function removeLive(L) {
    if (L.mesh) scene.remove(L.mesh);
    if (L.col) { const i = CITY_COLS.indexOf(L.col); if (i >= 0) CITY_COLS.splice(i, 1); }
    if (L.zone) { const i = CITY_ZONES.indexOf(L.zone); if (i >= 0) CITY_ZONES.splice(i, 1); }
    const i = live.indexOf(L); if (i >= 0) live.splice(i, 1);
  }
  function refresh(rec) { const L = live.find(x => x.rec === rec); if (L) removeLive(L); if (EXBUILD.pieces.indexOf(rec) >= 0) addLive(rec); }
  function renderAll() {
    while (live.length) removeLive(live[0]);
    if (typeof scene === "undefined" || !scene) return false;
    buildRocks(); buildStand();
    if (EXBUILD.land && EXBUILD.land.placed) addLive({ t: "land", x: EXBUILD.land.x, z: EXBUILD.land.z, size: EXBUILD.land.size, r: 0 });
    EXBUILD.pieces.forEach(rec => addLive(rec));
    return true;
  }
  // old saves used wall_s / wall_m / wall_l / floor and a 24 x 24 land
  const OLD = { wall_s: ["wall", 1], wall_m: ["wall", 2], wall_l: ["wall", 4], floor: ["floor", 2] };
  function migrateInventory() {
    try {
      Object.keys(playerInventory).forEach(id => {
        const mm = /^bld_(wall_s|wall_m|wall_l|floor)(?:_(stone|brick|glass|metal))?$/.exec(id); if (!mm) return;
        const o = OLD[mm[1]], q = +playerInventory[id].qty || 0; delete playerInventory[id];
        for (let i = 0; i < q; i++) give(o[0], mm[2] || "wood", o[1]);
      });
      if (playerInventory.bld_tree) { const q = +playerInventory.bld_tree.qty || 0; delete playerInventory.bld_tree; woodCount += q; } // no trees any more: you get the wood back
    } catch (e) { }
  }
  window.exbuildFix = function (d) {
    const o = d && typeof d === "object" ? d : {};
    let land = null;
    if (o.land && isFinite(o.land.size || 24)) land = { size: Math.max(10, Math.min(500, +o.land.size || 24)), placed: o.land.placed !== false && isFinite(o.land.x) && isFinite(o.land.z), x: +o.land.x || 0, z: +o.land.z || 0 };
    const pieces = (Array.isArray(o.pieces) ? o.pieces : []).map(p => {
      if (!p || !isFinite(p.x) || !isFinite(p.z)) return null;
      let t = p.t, k = +p.k || 1; if (OLD[t]) { k = OLD[t][1]; t = OLD[t][0]; }
      if (t !== "wall" && t !== "floor" && t !== "tree") return null;
      const rec = { t, k: Math.max(1, Math.min(10, k)), m: MATS[p.m] ? p.m : "wood", c: p.c == null ? null : (+p.c | 0), x: +p.x, z: +p.z, r: (+p.r || 0) & 3 };
      if (t === "wall") rec.hp = p.hp == null ? maxHp(rec) : Math.max(0, Math.min(maxHp(rec), +p.hp));
      return rec;
    }).filter(Boolean);
    window.EXBUILD = { land, spawn: !!o.spawn, pieces, store: {} };
    if (o.store && typeof o.store === "object") MAT_ORDER.forEach(k => { EXBUILD.store[k] = Math.max(0, +o.store[k] || 0); });
    store(); migrateInventory(); renderAll();
  };

  // ---------- placing ----------
  let ghost = null, gType = null, gRot = 0, gMat = "wood", gK = 1, gColor = null;
  function startPlace(t, m, k) {
    if (!outdoors()) { say("Go outside to build."); return; }
    if (t === "land") { if (!EXBUILD.land) { say("Buy land at the Everything Stand by your house first."); return; } }
    else if (have(t, m, k) < 1) { say("You have no " + itemName(t, m, k) + ". Craft one first."); return; }
    cancelPlace(); closeMenu();
    gType = t; gRot = 0; gMat = MATS[m] ? m : "wood"; gK = k || 1;
    const p = t === "land" ? { w: EXBUILD.land.size, h: 0.3, d: EXBUILD.land.size } : dims(t, gK);
    const gm = new THREE.MeshBasicMaterial({ color: t === "land" ? 0x66ff99 : (gColor != null ? gColor : 0x66ccff), transparent: true, opacity: .45, depthWrite: false });
    ghost = new THREE.Mesh(new THREE.BoxGeometry(p.w, Math.max(.3, p.h), p.d), gm);
    scene.add(ghost); hint.style.display = "block"; updateGhost();
  }
  function ghostSpot() { const d = gType === "land" ? EXBUILD.land.size / 2 + 3 : 2.5 + dims(gType, gK).w / 2; return spotAhead(playerGroup.position.x, playerGroup.position.z, yaw, d); }
  function updateGhost() {
    if (!ghost) return;
    const s = ghostSpot(), h = gType === "land" ? .3 : Math.max(.3, dims(gType, gK).h);
    ghost.position.set(s.x, groundHeightAt(s.x, s.z) + h / 2, s.z); ghost.rotation.y = gRot * Math.PI / 2;
    hint.textContent = "Placing " + (gType === "land" ? "your " + EXBUILD.land.size + " x " + EXBUILD.land.size + " land" : itemName(gType, gMat, gK)) + "  |  R = rotate  |  Click or Enter = place  |  Esc = cancel";
  }
  function cancelPlace() { if (ghost) scene.remove(ghost); ghost = null; gType = null; hint.style.display = "none"; }
  let placeArgs = null;
  function place(spot, rot) {
    const a = gType ? { t: gType, m: gMat, k: gK, c: gColor } : placeArgs; if (!a || !a.t) return false;
    const s = spot || ghostSpot(), r = (rot === undefined ? gRot : rot) & 3;
    if (a.t === "land") {
      if (!EXBUILD.land) return false;
      EXBUILD.land.x = s.x; EXBUILD.land.z = s.z; EXBUILD.land.placed = true;
      say("Your land is placed! Use your Land Deed (Build menu) to fly back here any time.");
    } else {
      if (!take(a.t, a.m, a.k)) { say("You have no " + itemName(a.t, a.m, a.k) + " left."); cancelPlace(); return false; }
      const rec = { t: a.t, k: a.k, m: a.m, c: a.c == null ? null : a.c, x: s.x, z: s.z, r };
      if (a.t === "wall") rec.hp = maxHp(rec);
      EXBUILD.pieces.push(rec);
      say(itemName(a.t, a.m, a.k) + " placed!");
    }
    renderAll(); save();
    if (gType && (a.t === "land" || have(a.t, a.m, a.k) < 1)) cancelPlace(); else updateGhost();
    return true;
  }
  window.exbuildPlaceAt = function (t, x, z, r, m, k, c) { placeArgs = { t, m: m || "wood", k: k || 1, c: c == null ? null : c }; const ok = place({ x: snap(x), z: snap(z) }, r || 0); placeArgs = null; return ok; };

  // ---------- placed piece menu: rotate / paint / fix / pick up ----------
  function fixCost(rec) { const M = MATS[rec.m] || MATS.wood, lost = 1 - (rec.hp || 0) / maxHp(rec), c = {}; c[M.main] = Math.max(10, Math.round(costOf("wall", rec.m, rec.k)[M.main] * 0.3 * lost)); return c; }
  function fixPiece(rec) {
    if (rec.t !== "wall" || rec.hp >= maxHp(rec)) { say("This wall is not damaged."); return false; }
    const c = fixCost(rec); if (!canPay(c)) { say("Fixing needs " + costText(c) + " in your Build Storage."); return false; }
    pay(c); rec.hp = maxHp(rec); refresh(rec); save(); say("Fixed! Good as new."); return true;
  }
  function paintPiece(rec, c) { rec.c = c; refresh(rec); save(); return true; }
  function pieceMenu(L) {
    if (ghost) return;
    const rec = L.rec, dmg = rec.t === "wall" && rec.hp < maxHp(rec);
    let h = "<h2>" + itemName(rec.t, rec.m, rec.k) + "</h2>";
    if (rec.t === "wall") h += "<p>Health: " + Math.max(0, Math.round(rec.hp)) + " / " + maxHp(rec) + (rec.hp <= 0 ? " (broken)" : "") + "</p>";
    h += "<div class='row'>" + (dmg ? "<button data-a='fix'>Fix (" + costText(fixCost(rec)) + ")</button>" : "") + (rec.hp > 0 || rec.t === "floor" ? "<button data-a='rot'>Rotate</button>" : "") + "<button data-a='up'>Pick up</button><button data-a='x'>Close</button></div>";
    h += "<p>Paint:</p><div class='row'>" + COLORS.map((c, i) => "<button class='sw' data-a='paint' data-i='" + i + "' title='" + (c == null ? "Material colour" : "") + "' style='background:" + (c == null ? "linear-gradient(135deg,#b98a55,#9a9a9a,#b5452f)" : "#" + c.toString(16).padStart(6, "0")) + "'></button>").join("") + "</div>";
    menuBox.innerHTML = h;
    menuBox.onclick = e => {
      const ds = e.target.dataset || {}, a = ds.a; if (!a) return;
      if (a === "rot") rotatePiece(rec); else if (a === "up") pickUp(rec); else if (a === "fix") fixPiece(rec); else if (a === "paint") { paintPiece(rec, COLORS[+ds.i]); return; }
      closeMenu();
    };
    showMenu();
  }
  function rotatePiece(rec) { rec.r = ((rec.r || 0) + 1) & 3; refresh(rec); save(); say("Rotated!"); }
  function pickUp(rec) {
    const i = EXBUILD.pieces.indexOf(rec); if (i < 0) return false;
    if (rec.t === "tree") { EXBUILD.pieces.splice(i, 1); renderAll(); save(); return true; }
    if (!roomFor(1)) { say("Your bag is full. Make room first."); return false; }
    if (rec.t === "wall" && rec.hp <= 0) { EXBUILD.pieces.splice(i, 1); renderAll(); save(); say("You cleared away the rubble."); return true; } // broken walls are just rubble
    EXBUILD.pieces.splice(i, 1); give(rec.t, rec.m, rec.k); renderAll(); save(); say(itemName(rec.t, rec.m, rec.k) + " is back in your bag."); return true;
  }
  window.exbuildRotate = rotatePiece; window.exbuildPickUp = pickUp; window.exbuildFixPiece = fixPiece; window.exbuildPaint = paintPiece;

  // ---------- breaking walls: press F next to a wall ----------
  function wallAhead() {
    const px = playerGroup.position.x + Math.sin(yaw) * 1.2, pz = playerGroup.position.z + Math.cos(yaw) * 1.2;
    let best = null, bd = 1e9;
    live.forEach(L => {
      const r = L.rec; if (r.t !== "wall" || r.hp <= 0) return;
      const f = footprint("wall", r.r || 0, r.k), dx = Math.max(0, Math.abs(px - r.x) - f.hw), dz = Math.max(0, Math.abs(pz - r.z) - f.hd), d = Math.hypot(dx, dz);
      if (d < 1.6 && d < bd) { bd = d; best = r; }
    });
    return best;
  }
  function hitWall(rec, dmg) {
    rec.hp = Math.max(0, rec.hp - dmg);
    if (typeof showTargetHealthBar === "function") showTargetHealthBar(rec.hp, maxHp(rec));
    if (rec.hp <= 0) say("💥 The " + itemName(rec.t, rec.m, rec.k) + " broke! Walk up to it to fix it.");
    refresh(rec); save(); return rec.hp;
  }
  window.exbuildHitWall = hitWall;
  const _fight = window.tryFightKey;
  if (typeof _fight === "function") window.tryFightKey = function () {
    try { if (playerSeated || inCar || chargingPunch) return; } catch (e) { }
    if (tryCombatSwing()) return;
    const w = wallAhead();
    if (w) { triggerSwing(); try { sfx.hit(); } catch (e) { } hitWall(w, getWeaponDamage()); return; }
    triggerSwing();
  };

  // ---------- land: fly, move, start there ----------
  function landSpot() { const L = EXBUILD.land; return L && L.placed ? { x: L.x, z: L.z + Math.min(L.size / 2 - 2, 8) } : null; }
  function flyToLand() {
    if (!EXBUILD.land || !EXBUILD.land.placed) { say(EXBUILD.land ? "Place your land first (Build menu)." : "Buy land at the Everything Stand by your house first."); return false; }
    if (have("land") < 1) { say("You need your Land Deed in your bag to fly there."); return false; }
    if (!outdoors()) { say("Go outside first, then fly to your land."); return false; }
    closeMenu(); cancelPlace();
    const s = landSpot(); playerGroup.position.set(s.x, groundHeightAt(s.x, s.z), s.z);
    try { sfx.notify(); } catch (e) { }
    say("Whoosh! You flew to your land."); return true;
  }
  window.exbuildFly = flyToLand;
  function toggleSpawn() { EXBUILD.spawn = !EXBUILD.spawn; save(); say(EXBUILD.spawn ? "You will start at your land when you play." : "You will start in the city when you play."); renderMenu(); }
  const _start = window.startGame;
  if (typeof _start === "function") window.startGame = function () {
    const r = _start.apply(this, arguments);
    setTimeout(() => { renderAll(); if (EXBUILD.spawn && landSpot()) { const s = landSpot(); playerGroup.position.set(s.x, groundHeightAt(s.x, s.z), s.z); say("Welcome back to your land!"); } }, 600);
    return r;
  };

  // ---------- land for sale (at the stand) ----------
  function buyLand(n) {
    n = +n; if (LAND_SIZES.indexOf(n) < 0) return false;
    const price = landPrice(n);
    if (EXBUILD.land && EXBUILD.land.size === n) { say("You already own a " + n + " x " + n + " land."); return false; }
    if ((+sipDollars || 0) < price) { say("You need " + price.toLocaleString() + " S.I.P. for " + n + " x " + n + " land."); return false; }
    if (!have("land") && !roomFor(1)) { say("Your bag is full. Make room for the Land Deed first."); return false; }
    spendSip(price); if (typeof updateSIP === "function") updateSIP();
    const old = EXBUILD.land;
    EXBUILD.land = { size: n, placed: !!(old && old.placed), x: old ? old.x : 0, z: old ? old.z : 0 };
    if (!have("land")) give("land");
    renderAll(); save();
    say("You bought " + n + " x " + n + " land! " + (EXBUILD.land.placed ? "Your land got bigger." : "Open the Build menu (L) and press Place my land."));
    return true;
  }
  window.exbuildBuyLand = buyLand;

  // ---------- the Everything Stand, next to your house ----------
  let standBuilt = false;
  const STAND = { x: (typeof HOUSE_DOOR !== "undefined" ? HOUSE_DOOR.x : -30) + 15, z: (typeof HOUSE_DOOR !== "undefined" ? HOUSE_DOOR.z : -103) + 4 };
  function buildStand() {
    if (standBuilt || typeof scene === "undefined" || !scene) return; standBuilt = true;
    const g = new THREE.Group(), gy = groundHeightAt(STAND.x, STAND.z);
    const add = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    add(3.4, 1.1, 1.2, 0x8b5a2b, 0, 0.55, 0); add(3.6, 0.12, 1.4, 0x5c3a1e, 0, 1.15, 0);
    [-1.6, 1.6].forEach(x => add(0.15, 2.6, 0.15, 0x5c3a1e, x, 1.3, -0.5));
    for (let i = 0; i < 6; i++) add(0.62, 0.12, 1.6, i % 2 ? 0xffffff : 0xe53935, -1.55 + i * 0.62, 2.65, -0.1);
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const x2 = cv.getContext("2d");
    x2.fillStyle = "#ffd54f"; x2.fillRect(0, 0, 256, 64); x2.fillStyle = "#14203a"; x2.font = "bold 30px sans-serif"; x2.textAlign = "center"; x2.fillText("EVERYTHING STAND", 128, 43);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide })); sign.position.set(0, 3.2, 0.62); g.add(sign);
    g.position.set(STAND.x, gy, STAND.z); scene.add(g);
    addCol(CITY_COLS, STAND.x, STAND.z, 1.8, 0.7);
    CITY_ZONES.push({ x: STAND.x, z: STAND.z + 2.2, r: 2.6, label: "🛒 Everything Stand: buy anything", action: () => openStand(), exbuild: true });
  }
  // every shop's catalogue in one place; buying uses each shop's own buy code (same prices and rules)
  function standTabs() {
    const T = [];
    T.push({ id: "land", name: "Land", rows: () => LAND_SIZES.map(n => ({ name: n + " x " + n + " land", price: landPrice(n), buy: () => buyLand(n), owned: EXBUILD.land && EXBUILD.land.size === n })) });
    const safe = (fn) => { try { return fn(); } catch (e) { return []; } };
    const noReal = d => !d.premiumOnly && !d.craftOnly && !Object.keys(d).some(k => /usd|real|stripe|premium/i.test(k));
    T.push({ id: "weapons", name: "Weapons", rows: () => safe(() => WEAPONS.map((w, i) => ({ w, i })).filter(o => noReal(o.w) && o.w.cost > 0).map(o => ({ name: o.w.name, price: o.w.cost, buy: () => buyWeapon(o.i), owned: ownedWeapons.includes(o.w.id) }))) });
    T.push({ id: "armor", name: "Armor", rows: () => safe(() => ARMOR.map((a, i) => ({ a, i })).filter(o => noReal(o.a) && o.a.cost > 0).map(o => ({ name: o.a.name, price: o.a.cost, buy: () => buyArmor(o.i), owned: ownedArmor.includes(o.a.id) }))) });
    T.push({ id: "outfits", name: "Outfits", rows: () => safe(() => OUTFITS.map((o, i) => ({ name: o.name, price: o.cost, buy: () => buyOutfit(i) }))) });
    T.push({ id: "cars", name: "Cars", rows: () => safe(() => CAR_CATALOG.map((c, i) => ({ c, i })).filter(o => noReal(o.c) && o.c.price > 0).map(o => ({ name: o.c.name, price: o.c.price, extra: o.c.priceElite ? " + " + o.c.priceElite.toLocaleString() + " Elite" : "", buy: () => buyCarItem(o.i), owned: ownedCars.includes(o.c.id) }))) });
    T.push({ id: "food", name: "Food", rows: () => safe(() => RESTAURANT_MENU.map((f, i) => ({ name: f.name, price: f.price, buy: () => buyRestaurantFood(i) }))) });
    T.push({ id: "computers", name: "Computers", rows: () => safe(() => COMPUTER_CATALOG.map((c, i) => ({ name: c.name, price: c.price, buy: () => buyComputer(i), owned: ownedComputers.includes(c.id) }))) });
    T.push({ id: "furniture", name: "Store furniture", rows: () => safe(() => FURNITURE_CATALOG.map((c, i) => ({ name: c.name, price: c.price, buy: () => buyFurniture(i), owned: ownedFurniture.includes(c.id) }))) });
    T.push({ id: "shops", name: "Shop items", rows: () => safe(() => { const r = []; SHOP_CATEGORIES.forEach(cat => cat.items.forEach(it => r.push({ name: it + " (" + cat.category + ")", price: priceForItem(cat, it), buy: () => buyItem(it, priceForItem(cat, it)) }))); return r; }) });
    return T;
  }
  let standTab = "land", standQ = "";
  function openStand() { if (ghost) return; renderStand(); showMenu(); }
  window.exbuildOpenStand = openStand;
  function renderStand() {
    const tabs = standTabs(), tab = tabs.find(t => t.id === standTab) || tabs[0];
    const q = standQ.trim().toLowerCase();
    let rows = tab.rows(); if (q) rows = rows.filter(r => r.name.toLowerCase().indexOf(q) >= 0);
    let h = "<h2>EVERYTHING STAND</h2><p>Buy anything in the game right here. You have " + Math.floor(+sipDollars || 0).toLocaleString() + " S.I.P.</p>";
    h += "<div class='row'>" + tabs.map(t => "<button data-a='tab' data-t='" + t.id + "'" + (t.id === tab.id ? " style='border-color:#8bd46a;background:#2f5a3a'" : "") + ">" + t.name + "</button>").join("") + "</div>";
    h += "<div class='row'><input id='exb-q' placeholder='Search...' value='" + standQ.replace(/'/g, "") + "' style='flex:1;min-width:160px;padding:6px 10px;border-radius:8px;border:2px solid #4a7ad0;background:#0e1830;color:#fff'></div>";
    if (tab.id === "land") h += "<p>Land sizes go from 10 x 10 to 500 x 500 in steps of 10. 10 x 10 costs 10,000. Buying a new size changes the size of your land.</p>";
    h += rows.slice(0, 150).map((r, i) => "<div class='pc'><b>" + r.name + "<br><small>" + r.price.toLocaleString() + " S.I.P." + (r.extra || "") + "</small></b>" + (r.owned ? "<small>You own this</small>" : "<button data-a='buy' data-i='" + i + "'>Buy</button>") + "</div>").join("") || "<p>Nothing found.</p>";
    if (rows.length > 150) h += "<p>Showing 150 of " + rows.length + ". Search to find more.</p>";
    h += "<div class='row'><button data-a='x'>Close</button></div>";
    menuBox.innerHTML = h;
    const qi = document.getElementById("exb-q"); if (qi) { qi.oninput = () => { standQ = qi.value; renderStand(); const n = document.getElementById("exb-q"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }; qi.onkeydown = e => e.stopPropagation(); }
    menuBox.onclick = e => {
      const ds = e.target.dataset || {}, a = ds.a; if (!a) return;
      if (a === "tab") { standTab = ds.t; standQ = ""; renderStand(); }
      else if (a === "buy") { const r = rows.slice(0, 150)[+ds.i]; if (r) { if (!(r.price <= 0) && (+sipDollars || 0) < r.price) say("You need " + r.price.toLocaleString() + " S.I.P."); else r.buy(); } menuOpen = true; ov.style.display = "flex"; try { closeShop(); } catch (er) { } renderStand(); }
      else if (a === "x") closeMenu();
    };
  }

  // ---------- UI ----------
  const css = document.createElement("style");
  css.textContent = "#exb{position:fixed;inset:0;z-index:99998;display:none;align-items:center;justify-content:center;background:rgba(5,8,20,.7);font-family:system-ui,sans-serif}" +
    "#exb .bx{background:#16233d;border:3px solid #8bd46a;border-radius:16px;padding:16px 18px;max-width:680px;width:94%;max-height:86vh;overflow:auto;color:#fff}" +
    "#exb h2{margin:0 0 6px;color:#8bd46a;letter-spacing:2px;text-align:center}#exb p{margin:4px 0 10px;color:#bcd;text-align:center;font-size:14px}" +
    "#exb .pc{display:flex;align-items:center;gap:8px;padding:7px 8px;border-bottom:1px solid #2a3a5a;flex-wrap:wrap}#exb .pc b{flex:1;min-width:180px}#exb .pc small{color:#bcd}" +
    "#exb button{background:#25406a;color:#fff;border:2px solid #4a7ad0;border-radius:10px;padding:6px 11px;font-weight:700;cursor:pointer}#exb button:hover{border-color:#8bd46a}#exb button:disabled{opacity:.4;cursor:default}" +
    "#exb button.sw{width:28px;height:28px;padding:0;border-radius:50%}#exb button.sw.on{border-color:#fff;box-shadow:0 0 0 2px #8bd46a}" +
    "#exb .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:8px}" +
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
  let menuMat = "wood", menuK = 1;
  function renderMenu() {
    const st = store(), L = EXBUILD.land;
    let h = "<h2>BUILD</h2><p>Walls and floors need lots of materials. Fill your bag, then put it in your Build Storage (no weight limit).</p>";
    h += "<div class='pc'><b>Build Storage<br><small>" + MAT_ORDER.map(k => MATS[k].name + ": " + Math.floor(st[k])).join(" | ") + "</small><br><small>In your bag: " + Math.floor(+woodCount || 0) + " wood, " + stoneInBag() + " stone, " + Math.floor(+scrapMetal || 0) + " scrap (= metal)</small></b><button data-a='dep'>Put in storage</button></div>";
    h += "<div class='pc'><b>Make materials<br><small>2 stone = 1 brick or 1 glass. Mine rocks in Whispering Woods for stone.</small></b><button data-a='conv' data-to='brick' data-n='10'>10 brick</button><button data-a='conv' data-to='brick' data-n='100'>100 brick</button><button data-a='conv' data-to='glass' data-n='10'>10 glass</button><button data-a='conv' data-to='glass' data-n='100'>100 glass</button></div>";
    h += "<div class='pc'><b>Your land<br><small>" + (L ? L.size + " x " + L.size + (L.placed ? "" : " (not placed yet)") : "No land yet. Buy land at the Everything Stand next to your house.") + "</small></b>" +
      (L ? (L.placed ? "<button data-a='fly'>Fly to my land</button><button data-a='move'>Move land</button><button data-a='spawn'>Start here: " + (EXBUILD.spawn ? "ON" : "OFF") + "</button>" : "<button data-a='move'>Place my land</button>") : "") + "</div>";
    h += "<p>Material</p><div class='row'>" + MAT_ORDER.map(k => "<button data-a='mat' data-m='" + k + "'" + (k === menuMat ? " style='border-color:#8bd46a;background:#2f5a3a'" : "") + ">" + MATS[k].name + "</button>").join("") + "</div>";
    h += "<p>Size</p><div class='row'>" + SIZES.map(k => "<button data-a='size' data-k='" + k + "'" + (k === menuK ? " style='border-color:#8bd46a;background:#2f5a3a'" : "") + ">" + k + "</button>").join("") + "</div>";
    h += "<p>Colour (for walls and floors you place)</p><div class='row'>" + COLORS.map((c, i) => "<button class='sw" + (c === gColor ? " on" : "") + "' data-a='col' data-i='" + i + "' style='background:" + (c == null ? "linear-gradient(135deg,#b98a55,#9a9a9a,#b5452f)" : "#" + c.toString(16).padStart(6, "0")) + "'></button>").join("") + "</div>";
    ["wall", "floor"].forEach(t => {
      const d = dims(t, menuK), n = have(t, menuMat, menuK);
      const size = d.w + " x " + d.d + (t === "wall" ? ", " + d.h + " high, " + maxHp({ k: menuK, m: menuMat }) + " health" : "");
      h += "<div class='pc'><b>" + itemName(t, menuMat, menuK) + " <small>(" + size + ")</small><br><small>Needs: " + costText(costOf(t, menuMat, menuK)) + " | In bag: " + n + "</small></b><button data-a='craft' data-t='" + t + "'>Craft</button><button data-a='place' data-t='" + t + "'" + (n ? "" : " disabled") + ">Place</button></div>";
    });
    h += "<p>Walk up to something you placed and press E or click it to rotate, paint, fix or pick it up. Press F next to a wall to hit it.</p><div class='row'><button data-a='x'>Close</button></div>";
    menuBox.innerHTML = h;
    menuBox.onclick = e => {
      const ds = e.target.dataset || {}, a = ds.a, t = ds.t; if (!a || e.target.disabled) return;
      if (a === "craft") { craft(t, menuMat, menuK); renderMenu(); } else if (a === "place") startPlace(t, menuMat, menuK); else if (a === "fly") flyToLand(); else if (a === "move") startPlace("land"); else if (a === "spawn") toggleSpawn();
      else if (a === "mat") { menuMat = ds.m; renderMenu(); } else if (a === "size") { menuK = +ds.k; renderMenu(); } else if (a === "col") { gColor = COLORS[+ds.i]; renderMenu(); }
      else if (a === "dep") { deposit(); renderMenu(); } else if (a === "conv") { convert(ds.to, +ds.n); renderMenu(); } else if (a === "x") closeMenu();
    };
  }
  function openMenu() { if (ghost) return; renderMenu(); showMenu(); }
  window.exbuildOpen = openMenu;
  btn.addEventListener("click", openMenu);
  setInterval(() => { const inGame = typeof currentUser !== "undefined" && !!currentUser; btn.style.display = inGame ? "block" : "none"; if (ghost) updateGhost(); }, 250);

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

  window.exbuildInternals = { craft, have, take, give, place, renderAll, live, flyToLand, startPlace, cancelPlace, outdoors, deposit, convert, store, mineRock, ROCKS, buildRocks, costOf, enforceBag, buyLand, wallAhead, standTabs, STAND, fixCost };
})();
