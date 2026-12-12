// game-evil-snowman.js - the Evil Snowman (Christmas boss).
// Uses the game's own killers[] fight system, so punches, weapons and grenades already hurt him.
// He chases you, throws hard snowballs from a distance and smacks you up close.
// Appears about every 4 minutes during the Christmas event (Dec 1 - Jan 6), never in the Safe Zone.
// Beat him for 3,000 S.I.P. + 30 Elite. Testing: window.exEvilSnowman.spawn()
(function () {
  "use strict";
  const HP = 600, SPEED = 4.6, RESPAWN_S = 240, FIRST_S = 75, REWARD_SIP = 3000, REWARD_ELITE = 30;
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

  function spawn() {
    if (typeof killers === "undefined" || typeof playerGroup === "undefined" || !playerGroup || typeof scene === "undefined") return null;
    if (killers.some(k => k.alive && k.evilSnowman)) return null;
    let x, z, tries = 0;
    do { const a = Math.random() * 6.283, d = 38 + Math.random() * 12; x = playerGroup.position.x + Math.cos(a) * d; z = playerGroup.position.z + Math.sin(a) * d; } while (safeAt(x, z) && ++tries < 12);
    const mesh = buildMesh(x, z);
    const k = { id: "evilSnowman" + Date.now(), x, z, hp: HP, maxHp: HP, mesh, alive: true, speed: SPEED, attackTimer: 0, atkInterval: 1.0, revealed: true, evilSnowman: true, throwT: 2 };
    killers.push(k);
    try { showNotif("An EVIL SNOWMAN is attacking! Fight him (he has " + HP + " HP)!"); sfx.tense(); } catch (e) {}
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
    nextAt = Date.now() + RESPAWN_S * 1000;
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
    if (!active()) return;
    if (!nextAt) nextAt = Date.now() + FIRST_S * 1000;
    if (Date.now() >= nextAt) {
      const inGame = !!document.getElementById("exmasHud") && getComputedStyle(document.getElementById("exmasHud")).display !== "none";
      if (inGame && !safeAt(playerGroup.position.x, playerGroup.position.z) && !(typeof isPeacefulMode === "function" && isPeacefulMode())) { spawn(); nextAt = Date.now() + RESPAWN_S * 1000; }
    }
  }, 1000);
  window.exEvilSnowman = { spawn, HP, tick: tickSnowman };
})();
