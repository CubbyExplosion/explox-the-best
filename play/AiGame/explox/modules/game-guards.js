// Explox: bodyguards and car wheels.
// His ask: "make body guards like your size and run and stay in your car, wheels that move".
// - Bodyguards are now as tall as you (they grow when you grow).
// - They really run after you: legs and arms swing, and they catch up if they fall far behind.
// - When you drive, they ride in your car with you.
// - Car wheels spin when the car moves (forwards and backwards), with a hubcap stripe so you can see it.
(function () {
  "use strict";
  const GUARD_H = 2.05; // natural height of a bodyguard mesh

  // bodyguard mesh with real legs and arms that can swing
  window.buildBodyguardMesh = function (x, z) {
    const g = new THREE.Group();
    function b(parent, w, h, d, color, px, py, pz) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(px, py, pz); m.castShadow = true; parent.add(m); return m; }
    function limb(px, py, pz) { const p = new THREE.Group(); p.position.set(px, py, pz); g.add(p); return p; }
    b(g, 0.55, 0.85, 0.32, 0x1a1a1a, 0, 1.15, 0);   // black suit torso
    b(g, 0.4, 0.4, 0.4, 0xd4a070, 0, 1.85, 0);      // head
    b(g, 0.42, 0.14, 0.1, 0x111111, 0, 1.9, 0.18);  // sunglasses
    const legL = limb(-0.13, 0.9, 0), legR = limb(0.13, 0.9, 0);
    b(legL, 0.23, 0.82, 0.3, 0x0d0d0d, 0, -0.41, 0); b(legR, 0.23, 0.82, 0.3, 0x0d0d0d, 0, -0.41, 0);
    b(legL, 0.25, 0.1, 0.36, 0x050505, 0, -0.86, 0.04); b(legR, 0.25, 0.1, 0.36, 0x050505, 0, -0.86, 0.04); // shoes
    const armL = limb(-0.36, 1.55, 0), armR = limb(0.36, 1.55, 0);
    b(armL, 0.16, 0.6, 0.16, 0x1a1a1a, 0, -0.27, 0); b(armR, 0.16, 0.6, 0.16, 0x1a1a1a, 0, -0.27, 0);
    b(armL, 0.15, 0.13, 0.15, 0xd4a070, 0, -0.62, 0); b(armR, 0.15, 0.13, 0.15, 0xd4a070, 0, -0.62, 0); // hands
    g.userData.legs = [legL, legR]; g.userData.arms = [armL, armR]; g.userData.ph = Math.random() * 6;
    g.position.set(x, 0, z);
    scene.add(g);
    return g;
  };

  // how tall you are right now (world units), measured from your own model
  let playerH = 0, measureT = 0;
  const _box = () => new THREE.Box3();
  function measurePlayer() {
    try {
      const tag = (typeof player !== "undefined" && player) ? player.nametag : null, bb = _box();
      playerGroup.updateMatrixWorld(true);
      playerGroup.children.forEach(c => { if (c !== tag && c.visible) bb.expandByObject(c); });
      const h = bb.max.y - bb.min.y;
      if (isFinite(h) && h > 0.5 && h < 40) playerH = h;
    } catch (e) { }
  }
  window.exguardScale = () => (playerH || GUARD_H) / GUARD_H;

  // seat spots inside a car (local to the car), worked out once from the car's own size
  function seatsFor(car) {
    if (car.userData.exSeats) return car.userData.exSeats;
    const rot = car.rotation.y; car.rotation.y = 0; car.updateMatrixWorld(true);
    const bb = _box().setFromObject(car); car.rotation.y = rot; car.updateMatrixWorld(true);
    const w = bb.max.x - bb.min.x, l = bb.max.z - bb.min.z, h = bb.max.y - bb.min.y;
    const sx = Math.max(0.35, w * 0.22), back = -Math.max(0.6, l * 0.18), y = Math.max(0.2, h * 0.22);
    car.userData.exSeats = [[-sx, y, 0.4], [sx, y, back], [-sx, y, back], [0, y, back * 1.9], [sx, y, back * 1.9], [-sx, y, back * 1.9]];
    return car.userData.exSeats;
  }

  // called every frame from the game loop, right after the normal follow code (game-controls.js)
  const GUARD_BACK = 5.5, GUARD_MIN = 4, GUARD_SPEED = 8 * 1.85; // normal running speed, no upgrades // how far your bodyguards stay from you
  window.exguardsTick = function (dt) {
    measureT -= dt; if (measureT <= 0) { measureT = 1.5; measurePlayer(); }
    const sc = exguardScale(), driving = typeof inCar !== "undefined" && inCar && typeof activeCar !== "undefined" && activeCar && activeCar.group;
    if (typeof bodyguards !== "undefined") bodyguards.forEach((bg, i) => {
      const g = bg.group; if (!g) return;
      const u = g.userData, lx = u.lastX === undefined ? g.position.x : u.lastX, lz = u.lastZ === undefined ? g.position.z : u.lastZ;
      if (driving) {
        const car = activeCar.group, seat = seatsFor(car)[i % 6], cy = car.rotation.y, c = Math.cos(cy), s = Math.sin(cy);
        g.scale.setScalar(sc * 0.8);
        g.position.set(car.position.x + seat[0] * c + seat[2] * s, car.position.y + seat[1], car.position.z - seat[0] * s + seat[2] * c);
        g.rotation.y = cy; g.visible = true;
        if (u.legs) { u.legs[0].rotation.x = u.legs[1].rotation.x = -1.4; u.arms[0].rotation.x = u.arms[1].rotation.x = -0.5; } // sitting
      } else {
        g.scale.setScalar(sc);
        // fell far behind (teleport, interior, just got out of the car): catch up straight away
        if (Math.hypot(g.position.x - playerGroup.position.x, g.position.z - playerGroup.position.z) > 40) {
          g.position.x = playerGroup.position.x - Math.sin(yaw) * GUARD_BACK + (i - 1) * 3.2; g.position.z = playerGroup.position.z - Math.cos(yaw) * GUARD_BACK;
        }
        // His ask: "make them stay a distance away from you". The normal follow code pulls them to
        // 2.2 behind you; ignore that and walk to our own spot further back, never closer than GUARD_MIN.
        else if (u.lastX !== undefined) {
          g.position.x = u.lastX; g.position.z = u.lastZ;
          const n = bodyguards.length, spread = (i - (n - 1) / 2) * 3.2;
          const tx = playerGroup.position.x - Math.sin(yaw) * GUARD_BACK + Math.cos(yaw) * spread;
          const tz = playerGroup.position.z - Math.cos(yaw) * GUARD_BACK - Math.sin(yaw) * spread;
          const k = Math.min(1, dt * 2.5);
          let mx = (tx - g.position.x) * k, mz = (tz - g.position.z) * k; const mv = Math.hypot(mx, mz), cap = GUARD_SPEED * dt;
          if (mv > cap) { mx *= cap / mv; mz *= cap / mv; } // no speed upgrades for guards: they run at normal speed
          g.position.x += mx; g.position.z += mz;
          const dx = g.position.x - playerGroup.position.x, dz = g.position.z - playerGroup.position.z, d = Math.hypot(dx, dz);
          if (d < GUARD_MIN) { const f = d > 0.01 ? GUARD_MIN / d : 0; if (f) { g.position.x = playerGroup.position.x + dx * f; g.position.z = playerGroup.position.z + dz * f; } else { g.position.x = tx; g.position.z = tz; } }
          g.rotation.y = Math.atan2(playerGroup.position.x - g.position.x, playerGroup.position.z - g.position.z) * 0.3 + yaw * 0.7;
        }
        const sp = Math.hypot(g.position.x - lx, g.position.z - lz) / Math.max(dt, 1e-3);
        if (u.legs) {
          u.ph += dt * Math.min(16, 2 + sp * 1.6);
          const amt = Math.min(0.9, sp * 0.09), sw = Math.sin(u.ph) * amt;
          u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw; u.arms[0].rotation.x = -sw * 0.9; u.arms[1].rotation.x = sw * 0.9;
        }
      }
      u.lastX = g.position.x; u.lastZ = g.position.z;
    });
    spinWheels();
  };

  // ----- spinning wheels -----
  function wheelsOf(car) {
    if (car.userData.exWheels) return car.userData.exWheels;
    const list = [];
    car.traverse(o => {
      if (!o.isMesh || !o.geometry || o.geometry.type !== "CylinderGeometry") return;
      const p = o.geometry.parameters || {}, r = p.radiusTop || 0;
      if (r < 0.2 || r > 1.4 || Math.abs(Math.abs(o.rotation.z) - Math.PI / 2) > 0.05) return;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, (p.height || 0.4) + 0.04, r * 0.32), new THREE.MeshLambertMaterial({ color: 0xbfc4cc }));
      o.add(cap); list.push({ m: o, r });
    });
    car.userData.exWheels = list;
    return list;
  }
  function spinWheels() {
    if (typeof activeCar === "undefined" || !activeCar || !activeCar.group) return;
    const car = activeCar.group, u = car.userData;
    const px = u.exLastX === undefined ? car.position.x : u.exLastX, pz = u.exLastZ === undefined ? car.position.z : u.exLastZ;
    const dx = car.position.x - px, dz = car.position.z - pz;
    const fwd = dx * Math.sin(car.rotation.y) + dz * Math.cos(car.rotation.y); // + forwards, - backwards
    u.exLastX = car.position.x; u.exLastZ = car.position.z;
    if (Math.abs(fwd) < 1e-4 || Math.abs(fwd) > 20) return;
    wheelsOf(car).forEach(w => { w.m.rotation.x += fwd / w.r; });
  }
  window.exguardsInternals = { GUARD_MIN, GUARD_BACK, GUARD_SPEED, seatsFor, wheelsOf, spinWheels, measurePlayer, playerHeight: () => playerH };

  // rebuild already-hired guards with the new mesh once the world exists
  (function rebuild() {
    if (typeof scene === "undefined" || !scene || typeof bodyguards === "undefined") return setTimeout(rebuild, 500);
    if (bodyguards.some(b => b.group && !b.group.userData.legs) && typeof buildBodyguards === "function") buildBodyguards();
    setTimeout(rebuild, 3000);
  })();
})();

// ----- bodyguard health + damage (2026-12-09) -----
// His ask: "your bodyguards have 50 HP and lose it easily, and guards do 10 damage".
// - every guard has 50 HP; any enemy close to a guard (killers, robbers, demons, robots, angry NPCs)
//   hits it for 8 every 1.2 seconds, so a guard goes down fast
// - a guard at 0 HP is knocked out (lies down) and gets back up with full HP after 45 seconds
// - a health bar floats over each guard; guards always hit for exactly 10
(function () {
  "use strict";
  const GUARD_HP = 50, GUARD_DMG = 10, ENEMY_HIT = 8, ENEMY_EVERY = 1.2, ENEMY_RANGE = 3.5, KO_TIME = 45;
  function enemiesNear(x, z) {
    let n = 0; const near = (ex, ez) => Math.hypot(ex - x, ez - z) <= ENEMY_RANGE;
    try { killers.forEach(k => { if (k.alive && near(k.x, k.z)) n++; }); } catch (e) { }
    try { rogueRobots.forEach(r => { if (r.alive && near(r.x, r.z)) n++; }); } catch (e) { }
    try { robots.forEach(r => { if (r.alive && near(r.x, r.z)) n++; }); } catch (e) { }
    try { const now = performance.now(); npcs.forEach(p => { if (p.angryUntil > now && !p.isDown && p.group && near(p.group.position.x, p.group.position.z)) n++; }); } catch (e) { }
    return n;
  }
  function bar(bg) {
    const g = bg.group; if (!g) return null;
    if (!g.userData.hpBar || g.userData.hpBar.parent !== g) {
      const b = new THREE.Group(), mk = c => new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.1), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, depthTest: false }));
      const back = mk(0x330000), fill = mk(0x44dd44); fill.position.z = 0.001; fill.renderOrder = 2; back.renderOrder = 1;
      b.add(back); b.add(fill); b.position.y = 2.35; b.userData.fill = fill; g.add(b); g.userData.hpBar = b;
    }
    return g.userData.hpBar;
  }
  function setBar(bg) {
    const b = bar(bg); if (!b) return;
    const f = Math.max(0, bg.hp) / GUARD_HP; b.userData.fill.scale.x = Math.max(0.001, f); b.userData.fill.position.x = -(1 - f) * 0.4;
    b.userData.fill.material.color.setHex(f > 0.5 ? 0x44dd44 : f > 0.25 ? 0xffcc33 : 0xff4444);
    b.visible = bg.hp > 0;
    try { b.quaternion.copy(camera.quaternion); b.quaternion.premultiply(bg.group.quaternion.clone().invert()); } catch (e) { } // face the camera
  }
  function hurtGuard(bg, dmg) {
    if (!(bg.hp > 0)) return false;
    bg.hp = Math.max(0, bg.hp - dmg);
    if (bg.hp <= 0) { bg.koUntil = performance.now() + KO_TIME * 1000; if (typeof showNotif === "function") showNotif("💂 " + bg.name + " got knocked out! Back in " + KO_TIME + " seconds."); }
    setBar(bg); return true;
  }
  window.exguardHurt = hurtGuard;
  const _tick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (typeof bodyguards === "undefined") return _tick(dt);
    const now = performance.now();
    bodyguards.forEach(bg => {
      if (bg.hp == null) bg.hp = GUARD_HP;
      if (bg.hp <= 0 && bg.koUntil && now >= bg.koUntil) { bg.hp = GUARD_HP; bg.koUntil = 0; if (bg.group) bg.group.rotation.z = 0; if (typeof showNotif === "function") showNotif("💂 " + bg.name + " is back up!"); }
      const g = bg.group; if (g && bg.hp <= 0) { g.userData.koX = g.userData.koX ?? g.position.x; g.userData.koZ = g.userData.koZ ?? g.position.z; }
    });
    _tick(dt);
    const driving = typeof inCar !== "undefined" && inCar;
    bodyguards.forEach(bg => {
      const g = bg.group; if (!g) return;
      if (bg.hp <= 0) { // knocked out: lie still where they fell
        if (driving) g.visible = false; else { g.visible = true; g.position.x = g.userData.koX; g.position.z = g.userData.koZ; g.rotation.z = Math.PI / 2; g.position.y = (typeof groundHeightAt === "function" ? groundHeightAt(g.position.x, g.position.z) : 0) + 0.35; }
        g.userData.lastX = g.position.x; g.userData.lastZ = g.position.z;
      } else {
        delete g.userData.koX; delete g.userData.koZ; g.rotation.z = 0;
        if (!driving) { bg._hurtT = (bg._hurtT || 0) + dt; if (bg._hurtT >= ENEMY_EVERY) { bg._hurtT = 0; const n = enemiesNear(g.position.x, g.position.z); if (n) hurtGuard(bg, ENEMY_HIT * n); } }
      }
      setBar(bg);
    });
  };
  // guards hit for exactly 10, and knocked-out guards don't fight
  window.tickBodyguards = function (dt) {
    if (!bodyguards.length) return;
    const target = getCompanionCombatTarget(); if (!target) return;
    bodyguards.forEach(bg => {
      if (bg.hp != null && bg.hp <= 0) return;
      bg._attackTimer = (bg._attackTimer || 0) + dt;
      if (bg._attackTimer < BODYGUARD_ATTACK_INTERVAL) return;
      bg._attackTimer = 0;
      const base = target.type === "robot" ? getRobotDamage() : getWeaponDamage();
      landCompanionHit(target, GUARD_DMG / Math.max(1, base), "💂 " + bg.name);
    });
  };
  window.levelUpBodyguard = function () { if (typeof showNotif === "function") showNotif("Bodyguards don't get upgrades."); };
  window.exguardHp = { GUARD_HP, GUARD_DMG, enemiesNear, hurtGuard };
})();
