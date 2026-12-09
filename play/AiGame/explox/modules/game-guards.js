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
  const GUARD_BACK = 5.5, GUARD_MIN = 4; // how far your bodyguards stay from you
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
        if (Math.hypot(g.position.x - playerGroup.position.x, g.position.z - playerGroup.position.z) > 25) {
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
          g.position.x += (tx - g.position.x) * k; g.position.z += (tz - g.position.z) * k;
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
  window.exguardsInternals = { GUARD_MIN, GUARD_BACK, seatsFor, wheelsOf, spinWheels, measurePlayer, playerHeight: () => playerH };

  // rebuild already-hired guards with the new mesh once the world exists
  (function rebuild() {
    if (typeof scene === "undefined" || !scene || typeof bodyguards === "undefined") return setTimeout(rebuild, 500);
    if (bodyguards.some(b => b.group && !b.group.userData.legs) && typeof buildBodyguards === "function") buildBodyguards();
    setTimeout(rebuild, 3000);
  })();
})();
