// Safe Zone: a green circle around where you start. Inside it nobody can hurt you and nobody
// can fight. Angry people calm down, and robots and killers can't come in.
(function () {
  "use strict";
  const SZ = { x: 0, z: 15, r: 35 };
  let built = false, inside = false;

  function P() { return (typeof playerGroup !== "undefined" && playerGroup) ? playerGroup.position : null; }
  function outdoors() {
    try { return !inHouse && !inMall && !inStore && !inArcade && !inShopInterior && !inHotel && !inFriendHouse && !inLandHouse && !inBankInterior && !inPrison; }
    catch (e) { return true; }
  }
  function inZone(x, z) { return Math.hypot(x - SZ.x, z - SZ.z) < SZ.r; }
  function playerSafe() { const p = P(); return !!p && outdoors() && inZone(p.x, p.z); }

  function build() {
    if (built || typeof scene === "undefined" || typeof THREE === "undefined") return;
    built = true;
    const g = new THREE.Group(); g.position.set(SZ.x, 0, SZ.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(SZ.r - 0.8, SZ.r, 96),
      new THREE.MeshBasicMaterial({ color: 0x33dd66, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    const fillDisk = new THREE.Mesh(new THREE.CircleGeometry(SZ.r - 0.8, 96),
      new THREE.MeshBasicMaterial({ color: 0x33dd66, transparent: true, opacity: 0.08, depthWrite: false }));
    fillDisk.rotation.x = -Math.PI / 2; fillDisk.position.y = 0.05; g.add(fillDisk);
    // glowing posts around the edge so you can see it from far away
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.2, 8), new THREE.MeshBasicMaterial({ color: 0x66ff99 }));
      post.position.set(Math.cos(a) * SZ.r, 1.1, Math.sin(a) * SZ.r); g.add(post);
    }
    // a sign
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 160;
    const c = cv.getContext("2d");
    c.fillStyle = "#1b7a3a"; c.fillRect(0, 0, 512, 160);
    c.strokeStyle = "#fff"; c.lineWidth = 8; c.strokeRect(8, 8, 496, 144);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "bold 64px system-ui, sans-serif"; c.fillText("SAFE ZONE", 256, 82);
    c.font = "26px system-ui, sans-serif"; c.fillText("No fighting. Nobody can hurt you here.", 256, 128);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
    sign.position.set(0, 4.2, -SZ.r + 1); g.add(sign);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.3, 0.2), new THREE.MeshLambertMaterial({ color: 0x888888 }));
    pole.position.set(0, 1.65, -SZ.r + 1); g.add(pole);
    scene.add(g);
    SZ.group = g;
  }

  // ---------- nobody can hurt you inside ----------
  function wrap(name, fn) {
    const orig = window[name];
    if (typeof orig !== "function") return;
    window[name] = function () { return fn.call(this, orig, arguments); };
  }
  wrap("damagePlayer", function (orig, args) {
    if (playerSafe()) return;
    return orig.apply(this, args);
  });

  // ---------- and you can't fight inside ----------
  let lastMsg = 0;
  function noFight() {
    const now = performance.now();
    if (now - lastMsg > 1500) { lastMsg = now; showNotif("No fighting in the Safe Zone."); }
  }
  ["attackNPC", "fightRobot", "fightKiller", "fightKillerSupreme", "tryFireGun"].forEach(n =>
    wrap(n, function (orig, args) {
      if (playerSafe()) { noFight(); return; }
      return orig.apply(this, args);
    }));

  // ---------- every frame ----------
  function pushOut(o, setPos) {
    const dx = o.x - SZ.x, dz = o.z - SZ.z, d = Math.hypot(dx, dz) || 1;
    if (d >= SZ.r + 1) return;
    const k = (SZ.r + 1) / d;
    setPos(SZ.x + dx * k, SZ.z + dz * k);
  }
  function tick() {
    build();
    const p = P(); if (!p) return;
    const safe = playerSafe();
    if (safe !== inside) {
      inside = safe;
      showNotif(safe ? "You entered the Safe Zone. Nobody can hurt you here." : "You left the Safe Zone. Be careful!");
    }
    if (safe) {
      // anyone who was angry at you calms down
      try { npcs.forEach(n => { if (n.angryUntil) n.angryUntil = 0; }); } catch (e) { }
    }
    // robots and killers are not allowed in
    try { robots.forEach(r => { if (r.alive) pushOut(r, (x, z) => { r.x = x; r.z = z; r.mesh.position.set(x, 0, z); if (r.zone) { r.zone.x = x; r.zone.z = z; } }); }); } catch (e) { }
    try {
      killers.forEach(k => {
        if (!k.alive || k.satanBoss) return;
        pushOut(k, (x, z) => { k.x = x; k.z = z; if (k.mesh) k.mesh.position.set(x, 0, z); });
      });
    } catch (e) { }
  }
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(); } catch (e) { console.error("safe zone", e); }
  };

  window.exSafeZone = { SZ, inZone, playerSafe, tick };
})();
