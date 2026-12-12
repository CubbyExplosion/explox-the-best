// game-evil-snowman.js - the Evil Snowman (Christmas boss).
// Uses the game's own killers[] fight system, so punches, weapons and grenades already hurt him.
// He chases you, throws hard snowballs from a distance and smacks you up close.
// Huge ICE CUBE spawners stand around the world (Christmas event, Dec 1 - Jan 6). Each one makes a snowman
// every ~100 s while you are near. They throw snowballs. Beat one for 1,500 S.I.P. + 15 Elite. Testing: window.exEvilSnowman.spawn()
(function () {
  "use strict";
  const HP = 600, SPEED = 4.6, RESPAWN_S = 240, CUBE_S = 100, MAX_ALIVE = 3, WAKE = 140, REWARD_SIP = 1500, REWARD_ELITE = 15;
  const LINES = ["Winter is MINE!", "I will freeze Christmas!", "Come closer... it is cold!", "No presents for you!", "Hahaha! Brrr!", "Melt?! NEVER!"];
  let nextAt = 0, snowballs = [], lastLine = 0, ready = false;
  const active = () => { try { return window.exXmas && window.exXmas.active(); } catch (e) { return false; } };
  const safeAt = (x, z) => { try { return window.exSafeZone && window.exSafeZone.inZone(x, z); } catch (e) { return false; } };
  const mat = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
  const box = (w, h, d, c, x, y, z, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, e)); m.position.set(x, y, z); return m; };

  function buildMesh(x, z) {
    const g = new THREE.Group();
    [[1.5, 1.5], [1.1, 3.2], [0.8, 4.65]].forEach(q => { const b = new THREE.Mesh(new THREE.SphereGeometry(q[0], 14, 10), mat(0xf4f8ff)); b.position.y = q[1]; g.add(b); });
    // angry glowing red eyes and slanted black eyebrows
    [-1, 1].forEach(s => {
      g.add(box(0.26, 0.26, 0.2, 0xff1010, s * 0.34, 4.78, 0.7, 0xff0000));
      const br = box(0.5, 0.11, 0.12, 0x111111, s * 0.34, 5.02, 0.72); br.rotation.z = s * 0.5; g.add(br);
    });
    // sharp carrot nose and a jagged mouth
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 6), mat(0xff7a00)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 4.55, 1.1); g.add(nose);
    for (let i = 0; i < 6; i++) g.add(box(0.1, 0.2 + (i % 2) * 0.12, 0.1, 0x111111, -0.45 + i * 0.18, 4.2 - (i % 2) * 0.05, 0.72));
    // black top hat with a crack, red scarf, coal buttons
    g.add(box(1.5, 0.1, 1.5, 0x111111, 0, 5.4, 0)); g.add(box(0.95, 0.9, 0.95, 0x111111, 0, 5.9, 0)); g.add(box(0.97, 0.12, 0.97, 0x8b0000, 0, 5.52, 0));
    g.add(box(1.7, 0.28, 1.5, 0xb71c1c, 0, 3.75, 0));
    [3.5, 3.0, 2.5].forEach(y => g.add(box(0.2, 0.2, 0.1, 0x111111, 0, y, 1.05)));
    // stick arms with claw fingers, raised
    [-1, 1].forEach(s => {
      const a = box(2.4, 0.14, 0.14, 0x5d3a1a, s * 1.9, 3.5, 0); a.rotation.z = s * 0.5; g.add(a);
      for (let i = -1; i <= 1; i++) { const f = box(0.7, 0.08, 0.08, 0x5d3a1a, s * 3.1, 4.05 + i * 0.22, 0); f.rotation.z = s * (0.5 + i * 0.4); g.add(f); }
    });
    g.scale.setScalar(1.15); g.position.set(x, 0, z); g.visible = true; scene.add(g);
    return g;
  }

  function spawn(cube) {
    if (typeof killers === "undefined" || typeof playerGroup === "undefined" || !playerGroup || typeof scene === "undefined") return null;
    if (!cube && killers.some(k => k.alive && k.evilSnowman)) return null;
    let x, z, tries = 0;
    if (cube) { const a = Math.random() * 6.283; x = cube.x + Math.cos(a) * 9; z = cube.z + Math.sin(a) * 9; }
    else do { const a = Math.random() * 6.283, d = 38 + Math.random() * 12; x = playerGroup.position.x + Math.cos(a) * d; z = playerGroup.position.z + Math.sin(a) * d; } while (safeAt(x, z) && ++tries < 12);
    const mesh = buildMesh(x, z);
    const k = { id: "evilSnowman" + Date.now(), x, z, hp: HP, maxHp: HP, mesh, alive: true, speed: SPEED, attackTimer: 0, atkInterval: 1.0, revealed: true, evilSnowman: true, throwT: 2, cube: cube || null };
    if (cube) cube.kid = k;
    killers.push(k);
    try { showNotif("An EVIL SNOWMAN climbs out of the ice cube! He has " + HP + " HP."); sfx.tense(); } catch (e) {}
    return k;
  }

  function throwBall(k, p) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    m.position.set(k.x, 4.3, k.z); scene.add(m);
    snowballs.push({ m, t: 0, from: { x: k.x, z: k.z }, to: { x: p.x, z: p.z }, dur: 0.75 });
  }
  function moveBalls(dt) {
    for (let i = snowballs.length - 1; i >= 0; i--) {
      const b = snowballs[i]; b.t += dt; const f = Math.min(1, b.t / b.dur);
      b.m.position.set(b.from.x + (b.to.x - b.from.x) * f, 4.3 - 3.2 * f + Math.sin(f * 3.14) * 1.5, b.from.z + (b.to.z - b.from.z) * f);
      if (f >= 1) {
        scene.remove(b.m); snowballs.splice(i, 1);
        const p = playerGroup.position;
        if (Math.hypot(p.x - b.to.x, p.z - b.to.z) < 2.6 && !safeAt(p.x, p.z) && !(typeof isEvilImmune === "function" && isEvilImmune())) { try { damagePlayer(8 + Math.floor(Math.random() * 6), "the Evil Snowman's snowball"); } catch (e) {} }
      }
    }
  }

  function tickSnowman(k, dt) {
    const p = playerGroup.position, dx = p.x - k.x, dz = p.z - k.z, dist = Math.hypot(dx, dz) || 1;
    k.mesh.rotation.y = Math.atan2(dx, dz);
    k.mesh.position.y = Math.abs(Math.sin(performance.now() / 260)) * 0.25;           // angry bounce
    if (safeAt(p.x, p.z)) return;                                                       // cannot reach you in the Safe Zone
    if (k.cube && dist > 75) {                                                          // too far: wander back to his ice cube
      const hx = k.cube.x - k.x, hz = k.cube.z - k.z, hd = Math.hypot(hx, hz);
      if (hd > 8) { k.x += hx / hd * k.speed * 0.6 * dt; k.z += hz / hd * k.speed * 0.6 * dt; k.mesh.position.x = k.x; k.mesh.position.z = k.z; k.mesh.rotation.y = Math.atan2(hx, hz); }
      return;
    }
    if (dist < 3.2) {
      k.attackTimer += dt;
      if (k.attackTimer > 1.0) { k.attackTimer = 0; if (!(typeof isEvilImmune === "function" && isEvilImmune())) damagePlayer(12 + Math.floor(Math.random() * 8), "the Evil Snowman"); }
    } else {
      if (dist > 9) { k.throwT -= dt; if (k.throwT <= 0 && dist < 32) { k.throwT = 2.2; throwBall(k, p); } }
      if (dist > 2.6) { k.x += dx / dist * k.speed * dt; k.z += dz / dist * k.speed * dt; k.mesh.position.x = k.x; k.mesh.position.z = k.z; }
    }
    if (Date.now() - lastLine > 9000 && dist < 40) { lastLine = Date.now(); try { showSpeechBubble(k.mesh, "Evil Snowman", LINES[Math.floor(Math.random() * LINES.length)]); } catch (e) {} }
  }

  function defeat(k) {
    k.alive = false; scene.remove(k.mesh);
    // melted puddle with a hat and a carrot left behind
    const g = new THREE.Group(); g.position.set(k.x, 0.02, k.z);
    const pd = new THREE.Mesh(new THREE.CircleGeometry(2.2, 16), new THREE.MeshBasicMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.8 })); pd.rotation.x = -Math.PI / 2; g.add(pd);
    g.add(box(0.9, 0.5, 0.9, 0x111111, 0.3, 0.3, 0)); const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.6, 6), mat(0xff7a00)); c.rotation.z = Math.PI / 2; c.position.set(-0.7, 0.1, 0.5); g.add(c);
    scene.add(g); setTimeout(() => scene.remove(g), 90000);
    try { (queueEarning._orig || queueEarning)(REWARD_SIP, REWARD_ELITE, "Evil Snowman defeated"); } catch (e) {}
    try { sfx.boom(); showNotif("The Evil Snowman MELTED! +" + REWARD_SIP.toLocaleString() + " S.I.P. and +" + REWARD_ELITE + " Elite. He will be back later..."); } catch (e) {}
    if (k.cube) { k.cube.kid = null; k.cube.nextAt = Date.now() + CUBE_S * 1000; }
    nextAt = Date.now() + RESPAWN_S * 1000;
  }


  // ---------- huge ice cube spawners ----------
  let cubes = null;
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; }
  function clear(x, z) {
    let best = Infinity;
    try { for (const c of CITY_COLS) { const dx = Math.max(0, Math.abs(x - c.cx) - c.hw), dz = Math.max(0, Math.abs(z - c.cz) - c.hd); best = Math.min(best, Math.hypot(dx, dz)); } } catch (e) {}
    try { for (const l of LOC_ZONES) best = Math.min(best, Math.hypot(x - l.x, z - l.z) - l.r); } catch (e) {}
    return best;
  }
  function buildCube(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const ice = new THREE.MeshPhongMaterial({ color: 0x9fe0ff, emissive: 0x1c6a99, transparent: true, opacity: 0.72, shininess: 90 });
    const big = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), ice); big.position.y = 5; g.add(big);
    const core = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), new THREE.MeshLambertMaterial({ color: 0x3a8fd0, emissive: 0x0b3a66 })); core.position.y = 5; g.add(core);
    const frost = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.7, 10.6), new THREE.MeshLambertMaterial({ color: 0xffffff })); frost.position.y = 10.3; g.add(frost);
    const base = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.5, 11.5), new THREE.MeshLambertMaterial({ color: 0xdff4ff })); base.position.y = 0.25; g.add(base);
    const im = new THREE.MeshPhongMaterial({ color: 0xcdf1ff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 14; i++) { const t = i / 14 * 4, side = Math.floor(t), u = (t - side) * 10.4 - 5.2, len = 1.6 + (i % 3) * 0.9;
      const ic = new THREE.Mesh(new THREE.ConeGeometry(0.28, len, 5), im); ic.rotation.x = Math.PI;
      const px = side === 0 ? u : side === 1 ? 5.3 : side === 2 ? -u : -5.3, pz = side === 0 ? 5.3 : side === 1 ? u : side === 2 ? -5.3 : -u;
      ic.position.set(px, 9.9 - len / 2, pz); g.add(ic); }
    // angry glowing eyes inside the ice so it is clearly the Evil Snowman's cube
    [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.3), new THREE.MeshBasicMaterial({ color: 0xff1010 })); e.position.set(s * 1.6, 6.2, 5.05); g.add(e);
      const br = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 0.3), new THREE.MeshBasicMaterial({ color: 0x111111 })); br.position.set(s * 1.6, 7.1, 5.05); br.rotation.z = s * 0.5; g.add(br); });
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96; const c = cv.getContext("2d");
    c.fillStyle = "rgba(10,40,80,.85)"; c.fillRect(0, 0, 512, 96); c.fillStyle = "#fff"; c.font = "bold 40px Arial"; c.textAlign = "center"; c.fillText("EVIL SNOWMAN ICE CUBE", 256, 60);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, side: THREE.DoubleSide })); tag.position.y = 13; g.add(tag);
    scene.add(g);
    try { CITY_COLS.push({ cx: x, cz: z, hw: 5.5, hd: 5.5, _icecube: true }); } catch (e) {}
    return g;
  }
  function makeCubes() {
    if (cubes || typeof scene === "undefined" || typeof THREE === "undefined" || typeof CITY_COLS === "undefined" || !scene) return;
    cubes = []; const R = rnd(2612); let tries = 0;
    while (cubes.length < 8 && tries++ < 4000) {
      const a = R() * 6.283, d = 110 + R() * 190, x = Math.cos(a) * d, z = 15 + Math.sin(a) * d;
      if (clear(x, z) < 22 || safeAt(x, z) || cubes.some(q => Math.hypot(q.x - x, q.z - z) < 110)) continue;
      cubes.push({ x, z, mesh: buildCube(x, z), kid: null, nextAt: 0 });
    }
  }

  function hook() {
    if (ready || typeof tickAmbientKillerCombat !== "function" || typeof defeatKiller !== "function") return;
    ready = true;
    const oT = tickAmbientKillerCombat; tickAmbientKillerCombat = function (k, dt) { if (k.evilSnowman) { tickSnowman(k, dt); moveBalls(dt); return; } return oT.apply(this, arguments); };
    const oD = defeatKiller; defeatKiller = function (k) { if (k && k.evilSnowman) return defeat(k); return oD.apply(this, arguments); };
  }
  // keep the snowballs flying even when the snowman is gone / indoors
  setInterval(() => {
    hook();
    if (!ready || typeof playerGroup === "undefined" || !playerGroup) return;
    if (snowballs.length && !(typeof killers !== "undefined" && killers.some(k => k.alive && k.evilSnowman))) { snowballs.forEach(b => scene.remove(b.m)); snowballs = []; }
    if (!active()) { if (cubes) cubes.forEach(c => { c.mesh.visible = false; }); return; }
    makeCubes();
    const inGame = !!document.getElementById("exmasHud") && getComputedStyle(document.getElementById("exmasHud")).display !== "none";
    if (!cubes || !inGame || (typeof isPeacefulMode === "function" && isPeacefulMode())) return;
    cubes.forEach(c => c.mesh.visible = true);
    const alive = killers.filter(k => k.alive && k.evilSnowman).length, p = playerGroup.position;
    cubes.forEach(c => {
      if (c.kid && !c.kid.alive) c.kid = null;
      if (alive < MAX_ALIVE && !c.kid && Date.now() >= (c.nextAt || 0) && Math.hypot(c.x - p.x, c.z - p.z) < WAKE) { spawn(c); c.nextAt = Date.now() + CUBE_S * 1000; }
    });
  }, 1000);
  window.exEvilSnowman = { spawn, HP, tick: tickSnowman, cubes: () => cubes };
})();
