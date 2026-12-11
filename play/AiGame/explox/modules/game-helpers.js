// Explox: HELPERS (2026-12-09). They replace the bodyguards.
// His ask: "remove body guards and make helpers you can buy one for 10000 sip and can add weapons,
// they can hunt and kill someone, get wood and protect you".
// - Buy a helper for 10,000 S.I.P. (up to 5).
// - Each helper has a job you can change any time: Protect (stays near you and fights what attacks you),
//   Hunt (goes looking for enemies and kills them) or Wood (chops trees in Whispering Woods for you).
// - You can give a helper any weapon you own; its damage is that weapon's damage.
// - Helpers have 50 HP. Enemies hurt them. At 0 HP they are knocked out for 45 seconds.
// - Old bodyguards are gone; anyone who had some gets their Elite Coins back (400 each).
(function () {
  "use strict";
  const COST = 10000, MAX = 5, HP = 50, KO_TIME = 45;
  const ENEMY_HIT = 8, ENEMY_EVERY = 1.2, ENEMY_RANGE = 3.5;
  const SPEED = 12, BACK = 4, HIT_RANGE = 2.8, HIT_EVERY = 1.0, CHOP_EVERY = 1.4;
  const NAMES = ["Pip", "Dot", "Bolt", "Sparky", "Nix", "Rusty", "Tink", "Clank"];
  const MODES = { protect: "Protect", hunt: "Hunt", wood: "Get wood" };

  window.exhelpers = window.exhelpers || [];
  const list = () => window.exhelpers;

  // ---------- body ----------
  function buildHelperMesh(x, z) {
    const g = new THREE.Group();
    function b(parent, w, h, d, color, px, py, pz) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(px, py, pz); m.castShadow = true; parent.add(m); return m; }
    function limb(px, py, pz) { const p = new THREE.Group(); p.position.set(px, py, pz); g.add(p); return p; }
    b(g, 0.55, 0.85, 0.32, 0xe08a2e, 0, 1.15, 0);   // orange work vest
    b(g, 0.4, 0.4, 0.4, 0xe0b080, 0, 1.85, 0);      // head
    b(g, 0.44, 0.14, 0.42, 0xf2c230, 0, 2.08, 0);   // yellow hard hat
    const legL = limb(-0.13, 0.9, 0), legR = limb(0.13, 0.9, 0);
    b(legL, 0.23, 0.82, 0.3, 0x2a4a7a, 0, -0.41, 0); b(legR, 0.23, 0.82, 0.3, 0x2a4a7a, 0, -0.41, 0);
    b(legL, 0.25, 0.1, 0.36, 0x3a2a1a, 0, -0.86, 0.04); b(legR, 0.25, 0.1, 0.36, 0x3a2a1a, 0, -0.86, 0.04);
    const armL = limb(-0.36, 1.55, 0), armR = limb(0.36, 1.55, 0);
    b(armL, 0.16, 0.6, 0.16, 0xe08a2e, 0, -0.27, 0); b(armR, 0.16, 0.6, 0.16, 0xe08a2e, 0, -0.27, 0);
    b(armL, 0.15, 0.13, 0.15, 0xe0b080, 0, -0.62, 0); b(armR, 0.15, 0.13, 0.15, 0xe0b080, 0, -0.62, 0);
    g.userData.legs = [legL, legR]; g.userData.arms = [armL, armR]; g.userData.ph = Math.random() * 6;
    g.position.set(x, 0, z);
    scene.add(g);
    return g;
  }
  window.buildHelperMesh = buildHelperMesh;

  function showWeapon(h) {
    const g = h.group; if (!g) return;
    const arm = g.userData.arms[1];
    if (g.userData.wMesh) { arm.remove(g.userData.wMesh); g.userData.wMesh = null; }
    if (!h.weapon || h.weapon === "none") return;
    const dmg = WEAPON_DAMAGE[h.weapon] || 10, len = Math.min(1.6, 0.7 + dmg / 200);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, len, 0.08), mat(dmg > 150 ? 0x66ddff : dmg > 60 ? 0xcccccc : 0x8a5a2a));
    m.position.set(0, -0.62 + len * 0.3, 0.2); arm.add(m); g.userData.wMesh = m;
  }

  function bar(h) {
    const g = h.group; if (!g) return null;
    if (!g.userData.hpBar || g.userData.hpBar.parent !== g) {
      const b = new THREE.Group(), mk = c => new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.1), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, depthTest: false }));
      const back = mk(0x330000), fill = mk(0x44dd44); fill.position.z = 0.001; fill.renderOrder = 2; back.renderOrder = 1;
      b.add(back); b.add(fill); b.position.y = 2.45; b.userData.fill = fill; g.add(b); g.userData.hpBar = b;
    }
    return g.userData.hpBar;
  }
  function setBar(h) {
    const b = bar(h); if (!b) return;
    const f = Math.max(0, h.hp) / HP; b.userData.fill.scale.x = Math.max(0.001, f); b.userData.fill.position.x = -(1 - f) * 0.4;
    b.userData.fill.material.color.setHex(f > 0.5 ? 0x44dd44 : f > 0.25 ? 0xffcc33 : 0xff4444);
    b.visible = h.hp > 0 && h.group.visible;
    try { b.quaternion.copy(camera.quaternion); b.quaternion.premultiply(h.group.quaternion.clone().invert()); } catch (e) { }
  }

  // ---------- world helpers ----------
  const indoors = () => { try { return !!(inHouse || inMall || inArcade || inStore || (typeof inShopInterior !== "undefined" && inShopInterior)); } catch (e) { return false; } };
  const driving = () => { try { return !!inCar; } catch (e) { return false; } };
  const groundAt = (x, z) => { try { return typeof groundHeightAt === "function" ? groundHeightAt(x, z) : 0; } catch (e) { return 0; } };

  // everything a helper may fight: killers, robbers, demons and rogue robots. Killers you hired are on your side.
  function enemies() {
    const out = [];
    try { killers.forEach(k => { if (k.alive && k.revealed && !k.hitTargetType && !k.hitTargetName) out.push({ type: "killer", ref: k, x: k.x, z: k.z }); }); } catch (e) { }
    try { rogueRobots.forEach(r => { if (r.alive) out.push({ type: "robot", ref: r, x: r.x, z: r.z }); }); } catch (e) { }
    return out;
  }
  function nearest(arr, x, z, maxD) {
    let best = null, bd = maxD;
    arr.forEach(e => { const d = Math.hypot(e.x - x, e.z - z); if (d < bd) { bd = d; best = e; } });
    return best;
  }
  function enemiesNear(x, z) {
    let n = 0; const near = (ex, ez) => Math.hypot(ex - x, ez - z) <= ENEMY_RANGE;
    try { killers.forEach(k => { if (k.alive && !k.hitTargetType && !k.hitTargetName && near(k.x, k.z)) n++; }); } catch (e) { }
    try { rogueRobots.forEach(r => { if (r.alive && near(r.x, r.z)) n++; }); } catch (e) { }
    try { robots.forEach(r => { if (r.alive && near(r.x, r.z)) n++; }); } catch (e) { }
    return n;
  }
  function nearestTree(x, z) {
    let best = null, bd = Infinity;
    try { WOOD_TREES.forEach(t => { if (t.fallen) return; const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } }); } catch (e) { }
    return best;
  }
  const bagFull = () => { try { return typeof exupBagWeight === "function" && exupBagWeight() + 1 > exupBagMax(); } catch (e) { return false; } };

  // damage a helper does with its weapon
  function dmgFor(h, type) {
    const w = h.weapon || "none";
    if (type === "robot" && typeof ROBOT_BONUS_DAMAGE !== "undefined" && ROBOT_BONUS_DAMAGE[w] !== undefined) return ROBOT_BONUS_DAMAGE[w];
    return WEAPON_DAMAGE[w] !== undefined ? WEAPON_DAMAGE[w] : WEAPON_DAMAGE.none;
  }
  function hitEnemy(h, t) {
    const d = dmgFor(h, t.type), label = h.name;
    if (t.type === "killer") {
      const k = t.ref; if (!k.alive) return;
      k.hp -= d; try { sfx.clang(); } catch (e) { }
      if (k.hp > 0) { try { showTargetHealthBar(k.hp, k.maxHp); } catch (e) { } return; }
      showNotif(label + " lands the final hit!");
      if (k.robber) defeatRobber(k); else if (k.demon) defeatDemon(k); else defeatKiller(k);
    } else if (t.type === "robot") {
      const r = t.ref; if (!r.alive) return;
      r.hp -= d; try { sfx.clang(); } catch (e) { }
      if (r.hp > 0) { try { showTargetHealthBar(r.hp, r.maxHp); } catch (e) { } return; }
      showNotif(label + " lands the final hit!");
      defeatRogueRobot(r);
    }
  }
  // one chop at a tree: +1 wood, and +2 more when it falls (same as you chopping it)
  function chop(h, tree) {
    if (!tree || tree.fallen || bagFull()) return false;
    tree.hp--; woodCount += 1;
    try { sfx.chop(); } catch (e) { }
    if (tree.hp <= 0) { woodCount += 2; try { fellTree(tree, false); } catch (e) { tree.fallen = true; } }
    try { updateWood(); } catch (e) { }
    return true;
  }

  function hurt(h, dmg) {
    if (!(h.hp > 0)) return false;
    h.hp = Math.max(0, h.hp - dmg);
    if (h.group) h.group.userData.flinch = 0.25;
    if (h.hp <= 0) { h.koUntil = performance.now() + KO_TIME * 1000; showNotif(h.name + " was knocked out! Back in " + KO_TIME + " seconds."); }
    return true;
  }

  // ---------- movement ----------
  // His ask: "make more realistic movements". Helpers now speed up and slow down smoothly, turn
  // gradually, walk for short trips and run for long ones, lean forward and bob when running,
  // wind up before a swing, flinch when hit, and don't walk through each other.
  const WALK = 4, ACCEL = 20, TURN = 8, SWING_T = 0.45;
  function turnTo(g, ang, dt) { const d = ((ang - g.rotation.y) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; g.rotation.y += d * Math.min(1, dt * TURN); }
  function move(g, u, nx, nz, want, dt) {
    u.vx = u.vx || 0; u.vz = u.vz || 0;
    const dvx = nx * want - u.vx, dvz = nz * want - u.vz, dv = Math.hypot(dvx, dvz);
    const k = dv > 1e-6 ? Math.min(1, ACCEL * dt / dv) : 0;
    u.vx += dvx * k; u.vz += dvz * k;
    g.position.x += u.vx * dt; g.position.z += u.vz * dt;
    const sp = Math.hypot(u.vx, u.vz);
    if (sp > 0.4) turnTo(g, Math.atan2(u.vx, u.vz), dt);
    return sp;
  }
  // walk or run toward a spot and slow down to stop at `stop` distance from it
  function steer(g, u, tx, tz, dt, stop) {
    const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
    let want = 0;
    if (d > stop) want = Math.min(d > 10 ? SPEED : WALK + (d / 10) * (SPEED - WALK), (d - stop) * 3 + 0.5);
    return move(g, u, d > 1e-3 ? dx / d : 0, d > 1e-3 ? dz / d : 0, want, dt);
  }
  const brake = (g, u, dt) => move(g, u, 0, 0, 0, dt);
  function behindPlayer(i, n) {
    const spread = (i - (n - 1) / 2) * 2.4;
    return [playerGroup.position.x - Math.sin(yaw) * BACK + Math.cos(yaw) * spread, playerGroup.position.z - Math.cos(yaw) * BACK - Math.sin(yaw) * spread];
  }
  const lerp = (a, b, t) => a + (b - a) * Math.min(1, t);

  function animate(g, u, sp, dt) {
    const run = Math.min(1, sp / SPEED);
    if (sp > 0.3) u.ph += dt * (3 + sp * 0.75); // steps get faster as they go faster
    const amt = Math.min(1.0, sp * 0.085), sw = Math.sin(u.ph) * amt;
    u.legs[0].rotation.x = lerp(u.legs[0].rotation.x, sw, dt * 12);
    u.legs[1].rotation.x = lerp(u.legs[1].rotation.x, -sw, dt * 12);
    const idle = sp < 0.3 ? Math.sin(performance.now() / 700 + u.ph) * 0.05 : 0; // breathing when standing still
    u.arms[0].rotation.x = lerp(u.arms[0].rotation.x, -sw * 0.9, dt * 12);
    u.arms[0].rotation.z = lerp(u.arms[0].rotation.z, -0.06 - idle, dt * 6);
    u.swing = Math.max(0, (u.swing || 0) - dt);
    if (u.swing > 0) { // wind up over the head, then strike down
      const p = 1 - u.swing / SWING_T;
      u.arms[1].rotation.x = p < 0.4 ? lerp(0, -2.8, p / 0.4) : lerp(-2.8, 0.4, (p - 0.4) / 0.6);
    } else u.arms[1].rotation.x = lerp(u.arms[1].rotation.x, sw * 0.9, dt * 12);
    u.arms[1].rotation.z = lerp(u.arms[1].rotation.z, 0.06 + idle, dt * 6);
    u.flinch = Math.max(0, (u.flinch || 0) - dt);
    const strike = u.swing > 0 ? Math.sin((1 - u.swing / SWING_T) * Math.PI) * 0.15 : 0;
    const lean = run * 0.2 + strike - u.flinch * 1.2; // lean into a run, rock back when hit
    g.rotation.x = lerp(g.rotation.x, lean, dt * 8);
    u.bob = Math.abs(Math.sin(u.ph)) * Math.min(0.12, sp * 0.012);
  }

  function tickOne(h, i, dt, now, enemyArr) {
    const g = h.group; if (!g) return;
    const u = g.userData, n = list().length;
    if (g.rotation.order !== "YXZ") g.rotation.order = "YXZ";
    if (h.hp <= 0 && h.koUntil && now >= h.koUntil) { h.hp = HP; h.koUntil = 0; g.rotation.z = 0; showNotif(h.name + " is back up!"); }
    if (h.hp <= 0) { // knocked out: lie where they fell
      u.koX = u.koX ?? g.position.x; u.koZ = u.koZ ?? g.position.z; u.vx = u.vz = 0;
      g.visible = !driving() && !indoors(); g.position.x = u.koX; g.position.z = u.koZ; g.rotation.x = 0; g.rotation.z = Math.PI / 2; g.position.y = groundAt(u.koX, u.koZ) + 0.35;
      setBar(h); return;
    }
    delete u.koX; delete u.koZ; g.rotation.z = 0;
    if (driving() || indoors()) { g.visible = false; u.away = true; setBar(h); return; }
    g.visible = true;
    const sc = typeof exguardScale === "function" ? exguardScale() : 1; g.scale.setScalar(sc);
    const px = playerGroup.position.x, pz = playerGroup.position.z;
    const far = Math.hypot(g.position.x - px, g.position.z - pz);
    if (u.away || (h.mode !== "wood" && far > (h.mode === "hunt" ? 160 : 45)) || far > 600) {
      const [bx, bz] = behindPlayer(i, n); g.position.x = bx; g.position.z = bz; u.away = false; u.vx = u.vz = 0;
    }
    let sp = 0;
    const follow = () => {
      const [bx, bz] = behindPlayer(i, n);
      if (Math.hypot(bx - g.position.x, bz - g.position.z) > 1.2 || Math.hypot(u.vx || 0, u.vz || 0) > 0.5) sp = steer(g, u, bx, bz, dt, 0.8);
      else { sp = brake(g, u, dt); turnTo(g, yaw, dt * 0.5); }
    };
    if (h.mode === "wood") {
      const tree = nearestTree(g.position.x, g.position.z);
      if (tree && !bagFull()) {
        const d = Math.hypot(tree.x - g.position.x, tree.z - g.position.z);
        if (d > 1.8) sp = steer(g, u, tree.x, tree.z, dt, 1.5);
        else { sp = brake(g, u, dt); turnTo(g, Math.atan2(tree.x - g.position.x, tree.z - g.position.z), dt); h._t = (h._t || 0) + dt; if (h._t >= CHOP_EVERY) { h._t = 0; chop(h, tree); u.swing = SWING_T; } }
      } else {
        if (bagFull() && now - (h._fullMsg || 0) > 30000) { h._fullMsg = now; showNotif(h.name + ": your bag is full, I can't carry more wood."); }
        follow();
      }
    } else {
      const target = h.mode === "hunt" ? nearest(enemyArr, g.position.x, g.position.z, 90) : nearest(enemyArr, px, pz, 14);
      if (target) {
        const d = Math.hypot(target.x - g.position.x, target.z - g.position.z);
        if (d > HIT_RANGE) sp = steer(g, u, target.x, target.z, dt, HIT_RANGE - 0.4);
        else { sp = brake(g, u, dt); turnTo(g, Math.atan2(target.x - g.position.x, target.z - g.position.z), dt); h._t = (h._t || 0) + dt; if (h._t >= HIT_EVERY) { h._t = 0; hitEnemy(h, target); u.swing = SWING_T; } }
      } else follow();
    }
    animate(g, u, sp, dt);
    g.position.y = groundAt(g.position.x, g.position.z) + (u.bob || 0);
    // enemies hurt helpers
    h._hurtT = (h._hurtT || 0) + dt;
    if (h._hurtT >= ENEMY_EVERY) { h._hurtT = 0; const k = enemiesNear(g.position.x, g.position.z); if (k) hurt(h, ENEMY_HIT * k); }
    setBar(h);
  }

  // helpers don't walk through each other or through you
  function separate() {
    const arr = list().filter(h => h.group && h.group.visible && h.hp > 0);
    const push = (a, bx, bz, min, share) => { const dx = a.position.x - bx, dz = a.position.z - bz, d = Math.hypot(dx, dz); if (d < min && d > 1e-4) { const f = (min - d) * share / d; a.position.x += dx * f; a.position.z += dz * f; } };
    for (let a = 0; a < arr.length; a++) {
      for (let b = a + 1; b < arr.length; b++) { const A = arr[a].group, B = arr[b].group, ax = A.position.x, az = A.position.z; push(A, B.position.x, B.position.z, 1.3, 0.5); push(B, ax, az, 1.3, 0.5); }
      push(arr[a].group, playerGroup.position.x, playerGroup.position.z, 1.2, 1);
    }
  }

  let sold = false;
  function tick(dt) {
    if (typeof scene === "undefined" || !scene || typeof playerGroup === "undefined" || !playerGroup) return;
    const arr = list();
    arr.forEach(h => { if (h.hp == null) h.hp = HP; if (!h.mode) h.mode = "protect"; if (!h.weapon) h.weapon = "none"; if (!h.group) { h.group = buildHelperMesh(playerGroup.position.x - 2, playerGroup.position.z + 2); h.group.userData.away = true; showWeapon(h); } });
    const now = performance.now(), en = enemies();
    arr.forEach((h, i) => tickOne(h, i, dt, now, en));
    separate();
  }
  const _t = window.exguardsTick;
  window.exguardsTick = function (dt) { if (_t) _t(dt); try { tick(dt); } catch (e) { if (!window._exhelpersErr) { window._exhelpersErr = 1; console.warn("helpers", e); } } };

  // ---------- buying, jobs, weapons ----------
  function save() { try { saveCurrentUser(); } catch (e) { } }
  function redraw() { try { renderAddOnsPanel(); } catch (e) { } }
  function find(id) { return list().find(h => h.id === id); }
  window.exhelperBuy = function () {
    if (list().length >= MAX) { showNotif("You already have the most helpers you can have (" + MAX + ")."); return false; }
    if (sipDollars < COST) { try { sfx.nope(); } catch (e) { } showNotif("You need " + COST.toLocaleString() + " S.I.P. to buy a helper."); return false; }
    spendSip(COST); try { updateSIP(); } catch (e) { }
    const used = list().map(h => h.name), name = NAMES.find(x => !used.includes(x)) || ("Helper " + (list().length + 1));
    list().push({ id: "hp" + Date.now() + "_" + Math.floor(Math.random() * 10000), name, weapon: "none", mode: "protect", hp: HP, koUntil: 0, group: null });
    try { sfx.buy(); } catch (e) { }
    showNotif("You bought a helper: " + name + "! Pick its job and give it a weapon.");
    save(); redraw(); return true;
  };
  window.exhelperMode = function (id, mode) { const h = find(id); if (!h || !MODES[mode]) return false; h.mode = mode; h._t = 0; showNotif(h.name + " will now: " + MODES[mode]); save(); redraw(); return true; };
  window.exhelperWeapon = function (id, wid) {
    const h = find(id); if (!h) return false;
    if (wid !== "none" && !(typeof ownedWeapons !== "undefined" && ownedWeapons.includes(wid))) { showNotif("You can only give a helper a weapon you own."); return false; }
    h.weapon = wid; showWeapon(h);
    const w = typeof WEAPONS !== "undefined" ? WEAPONS.find(x => x.id === wid) : null;
    showNotif(h.name + (wid === "none" ? " has no weapon." : " now has " + (w ? w.name : wid) + ".")); save(); redraw(); return true;
  };
  window.exhelperDismiss = function (id) {
    const h = find(id); if (!h) return false;
    if (typeof confirm === "function" && !confirm("Send " + h.name + " away for good? You will not get the 10,000 S.I.P. back.")) return false;
    try { if (h.group) scene.remove(h.group); } catch (e) { }
    list().splice(list().indexOf(h), 1); save(); redraw(); return true;
  };

  // the panel in the add-ons shop (called from game-shops.js)
  window.exhelpersRenderPanel = function (items) {
    const head = document.createElement("div");
    head.style.cssText = "color:#ff9944;font-size:11px;font-weight:bold;letter-spacing:1px;margin-top:14px;";
    head.textContent = "HELPERS"; items.appendChild(head);
    const intro = document.createElement("div"); intro.className = "shopItem";
    intro.innerHTML = '<div class="siName">Helpers</div><div style="color:#aaa;font-size:11px;margin:4px 0;">Buy a helper for ' + COST.toLocaleString() + ' S.I.P. (up to ' + MAX + '). Each one can protect you, hunt enemies, or chop wood. Give them any weapon you own. Each has ' + HP + ' HP.</div>';
    items.appendChild(intro);
    list().forEach(h => {
      const d = document.createElement("div"); d.className = "shopItem";
      const hp = h.hp == null ? HP : Math.max(0, Math.round(h.hp));
      const owned = (typeof ownedWeapons !== "undefined" ? ownedWeapons : []).map(id => (typeof WEAPONS !== "undefined" ? WEAPONS.find(w => w.id === id) : null)).filter(Boolean);
      const opts = '<option value="none">Bare hands</option>' + owned.map(w => '<option value="' + w.id + '"' + (w.id === h.weapon ? " selected" : "") + ">" + w.name + "</option>").join("");
      const jobs = Object.keys(MODES).map(m => '<button class="shopBtn" style="' + (m === h.mode ? "outline:2px solid #ffcc33;" : "") + '" onclick="exhelperMode(\'' + h.id + "','" + m + '\')">' + MODES[m] + "</button>").join(" ");
      d.innerHTML = '<div class="siName">' + h.name + '</div><div class="siCost">' + (hp > 0 ? "HP " + hp + " / " + HP : "Knocked out, getting back up soon") + " | Job: " + MODES[h.mode] + " | Damage " + dmgFor(h, "killer") + "</div>" +
        '<div style="margin:6px 0;">' + jobs + "</div>" +
        '<div style="margin:6px 0;color:#ccc;font-size:11px;">Weapon: <select onchange="exhelperWeapon(\'' + h.id + "',this.value)\">" + opts + '</select> <button class="shopBtn" onclick="exhelperDismiss(\'' + h.id + '\')">Send away</button></div>';
      items.appendChild(d);
    });
    if (list().length < MAX) {
      const buy = document.createElement("div"); buy.className = "shopItem";
      buy.innerHTML = '<div class="siName">Buy a Helper</div><div class="siCost">' + COST.toLocaleString() + ' S.I.P.</div><button class="shopBtn" onclick="exhelperBuy()" ' + (sipDollars < COST ? "disabled" : "") + ">Buy (" + list().length + "/" + MAX + ")</button>";
      items.appendChild(buy);
    }
  };

  // ---------- old bodyguards: remove them and give the Elite Coins back ----------
  (function retire() {
    if (typeof scene === "undefined" || !scene || typeof bodyguards === "undefined") return setTimeout(retire, 500);
    const n = (window.exOldBodyguards | 0) + bodyguards.length;
    bodyguards.forEach(b => { try { if (b.group) scene.remove(b.group); } catch (e) { } });
    bodyguards.length = 0;
    if (n > 0 && !sold) { sold = true; window.exOldBodyguards = 0; eliteCoins += 400 * n; try { updateElite(); } catch (e) { } showNotif("Bodyguards are gone. You got " + (400 * n).toLocaleString() + " Elite Coins back. Try Helpers!"); save(); }
    setTimeout(retire, 3000);
  })();

  window.exhelpersInternals = { COST, MAX, HP, KO_TIME, enemies, nearest, nearestTree, dmgFor, hitEnemy, chop, hurt, tick, tickOne, find, bagFull };
})();
