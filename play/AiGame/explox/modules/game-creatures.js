// game-creatures.js - made-up creatures that live in Explox.
//  friendly: Puffles (fuzzy one-eyed balls that follow you), Zorps (floating green jellies, press E to pet),
//            Snoodles (three-eyed noodle critters that run away)
//  wild:     Grumblors and Lavalords - they chase and hit you; beat them for S.I.P. (they use the normal
//            fight system, so punches, weapons and grenades work). They never come into the Safe Zone.
// Testing: window.exCreatures.list(), .spawnWild("grumblor"|"lavalord")
(function () {
  "use strict";
  const FRIENDS = { puffle: 8, zorp: 5, snoodle: 8 };
  const WILD = { grumblor: { n: 4, hp: 260, dmg: 9, speed: 4.2, sip: 400, name: "Grumblor" }, lavalord: { n: 2, hp: 900, dmg: 16, speed: 3.6, sip: 1200, name: "Lavalord" } };
  const WAKE_WILD = 22, LEASH = 55, RESPAWN_MS = 180000;
  let made = false, friends = [], dens = [], hearts = [], dying = [], ready = false;

  const safeAt = (x, z) => { try { return window.exSafeZone && window.exSafeZone.inZone(x, z); } catch (e) { return false; } };
  function clear(x, z) {
    let best = Infinity;
    try { for (const c of CITY_COLS) { const dx = Math.max(0, Math.abs(x - c.cx) - c.hw), dz = Math.max(0, Math.abs(z - c.cz) - c.hd); best = Math.min(best, Math.hypot(dx, dz)); } } catch (e) { }
    return best;
  }
  const gy = (x, z) => { try { return groundHeightAt(x, z) || 0; } catch (e) { return 0; } };
  const M = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0 });
  const B = (g, w, h, d, c, x, y, z, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, e)); m.position.set(x, y, z); g.add(m); return m; };
  const S = (g, r, c, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), M(c)); m.position.set(x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); g.add(m); return m; };
  // a leg hangs from a joint so it swings like a real leg
  function leg(g, w, h, c, x, y, z, legs, hoof) { const p = new THREE.Group(); p.position.set(x, y, z); B(p, w, h, w, c, 0, -h / 2, 0); if (hoof !== undefined) B(p, w * 1.15, 0.14, w * 1.25, hoof, 0, -h + 0.05, 0.02); g.add(p); legs.push(p); return p; }

  // googly eyes: the whole eye blinks, the pupil wobbles around inside
  function eye(g, x, y, z, r, iris) {
    const grp = new THREE.Group(); grp.position.set(x, y, z); g.add(grp);
    S(grp, r, 0xffffff, 0, 0, 0);
    const pupil = new THREE.Group(); grp.add(pupil);
    S(pupil, r * 0.55, iris || 0x111111, 0, 0, r * 0.62); S(pupil, r * 0.18, 0xffffff, r * 0.18, r * 0.2, r * 1.14);
    return { grp, pupil, r };
  }
  function cone(g, r, h, c, x, y, z, e) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), M(c, e)); m.position.set(x, y, z); g.add(m); return m; }
  // a mouth that can open wide, with a floppy tongue that pops out during a gag
  function mouth(g, w, c, x, y, z) {
    const hole = B(g, w, w * 0.22, 0.07, c, x, y, z);
    const tongue = new THREE.Group(); tongue.position.set(x, y - w * 0.1, z + 0.05); tongue.visible = false; g.add(tongue);
    B(tongue, w * 0.55, w * 1.1, 0.05, 0xff5c8a, 0, -w * 0.55, 0); S(tongue, w * 0.28, 0xff5c8a, 0, -w * 1.1, 0, 1, 0.7, 0.25);
    return { hole, tongue, y };
  }
  function build(type) {
    const g = new THREE.Group(), legs = [], wings = [], eyes = [], brows = [], bobbers = [], neck = [];
    let lips = null, head = null, jaw = null, top = 2;
    if (type === "puffle") {                                      // a fuzzy pink ball with one huge eye and two antennae
      S(g, 0.62, 0xff8ad8, 0, 0.85, 0);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + 0.5) / 26), x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a); if (z < 0.65) S(g, 0.17, 0xffa8e4, x * 0.56, 0.85 + y * 0.56, z * 0.56); }
      eyes.push(eye(g, 0, 1.02, 0.52, 0.29, 0x6a2cff));
      lips = mouth(g, 0.3, 0x7a1b52, 0, 0.62, 0.64);
      [-1, 1].forEach(s => { const a = new THREE.Group(); a.position.set(s * 0.18, 1.35, 0); B(a, 0.05, 0.5, 0.05, 0x7a1b52, s * 0.08, 0.25, 0).rotation.z = -s * 0.32; S(a, 0.13, 0xffee55, s * 0.16, 0.52, 0); g.add(a); bobbers.push(a); });
      [-1, 1].forEach(s => leg(g, 0.14, 0.3, 0x7a1b52, s * 0.22, 0.32, 0, legs, 0x7a1b52));
      top = 3.3;                                                  // room for the jump
    } else if (type === "snoodle") {                              // a long-necked noodle on four tiny legs
      S(g, 0.34, 0xff8c1a, 0, 0.45, -0.1, 1, 0.85, 1.4);
      for (let i = 0; i < 5; i++) neck.push(S(g, 0.17 - i * 0.008, i % 2 ? 0x8e44ad : 0xff8c1a, 0, 0.68 + i * 0.22, 0.3 + i * 0.02));
      head = new THREE.Group(); head.position.set(0, 1.85, 0.42); g.add(head);
      S(head, 0.28, 0xff8c1a, 0, 0, 0);
      [-1, 0, 1].forEach(s => eyes.push(eye(head, s * 0.18, s ? 0.17 : 0.32, 0.16, s ? 0.1 : 0.13, 0x16a085)));
      lips = mouth(head, 0.24, 0x5b2c0b, 0, -0.11, 0.27);
      cone(head, 0.07, 0.3, 0x16d0b0, 0, 0.55, -0.04);
      cone(g, 0.09, 0.5, 0x8e44ad, 0, 0.6, -0.65).rotation.x = -1.2;
      [[-0.18, 0.2], [0.18, 0.2], [-0.18, -0.35], [0.18, -0.35]].forEach(q => leg(g, 0.1, 0.28, 0x8e44ad, q[0], 0.3, q[1], legs));
      top = 2.85;
    } else if (type === "zorp") {                                 // a floating see-through jelly with a crown and dangly arms
      const jelly = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), new THREE.MeshLambertMaterial({ color: 0x9cff3a, emissive: 0x2c4a05, transparent: true, opacity: 0.75 }));
      jelly.position.y = 2.1; jelly.scale.set(1, 0.85, 1); g.add(jelly);
      S(g, 0.28, 0xeaffc2, 0, 2.15, 0);
      eyes.push(eye(g, -0.3, 2.3, 0.74, 0.22, 0x1f4d00), eye(g, 0.3, 2.3, 0.74, 0.16, 0x1f4d00));              // one eye bigger than the other
      lips = mouth(g, 0.36, 0x1f4d00, 0, 1.9, 0.85);
      [-1, 0, 1].forEach(s => { const c = cone(g, 0.1, 0.34, 0xffd54f, s * 0.24, 2.95 + (s ? 0 : 0.08), 0, 0x664400); bobbers.push(c); });
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, t = new THREE.Group(); t.position.set(Math.cos(a) * 0.5, 1.55, Math.sin(a) * 0.5); for (let j = 0; j < 4; j++) S(t, 0.11 - j * 0.018, j % 2 ? 0xc8ff7a : 0x6fcf1f, 0, -j * 0.24, 0); g.add(t); legs.push(t); }
      top = 3.45;
    } else if (type === "grumblor") {                             // a big grumpy purple spiky monster, mostly mouth
      S(g, 1.15, 0x7d3c98, 0, 1.75, 0, 1.1, 1, 1);
      const hole = B(g, 1.4, 0.62, 0.3, 0x2c0b0b, 0, 1.42, 1.03);
      jaw = new THREE.Group(); g.add(jaw);
      for (let i = 0; i < 6; i++) { cone(g, 0.11, 0.26, 0xffffff, -0.57 + i * 0.228, 1.62, 1.2).rotation.x = Math.PI; if (i !== 2) cone(jaw, 0.11, 0.22, 0xffffff, -0.57 + i * 0.228, 1.22, 1.2); }   // one tooth is missing
      const tongue = new THREE.Group(); tongue.position.set(0.12, 1.25, 1.2); tongue.visible = false; jaw.add(tongue);
      B(tongue, 0.45, 0.75, 0.08, 0xff5c8a, 0, -0.36, 0.05); S(tongue, 0.23, 0xff5c8a, 0, -0.74, 0.05, 1, 0.7, 0.3);
      lips = { hole, tongue, y: 1.42, big: true };
      [-1, 1].forEach(s => { eyes.push(eye(g, s * 0.42, 2.32, 0.9, s < 0 ? 0.29 : 0.21, 0xff2a00)); brows.push(B(g, 0.6, 0.13, 0.14, 0x2c0b45, s * 0.42, 2.66, 1.1)); brows[brows.length - 1].userData = { y: 2.66, z: s * 0.45 }; cone(g, 0.22, 0.8, 0xf5cba7, s * 0.72, 2.85, 0).rotation.z = -s * 0.55; });
      for (let i = 0; i < 7; i++) cone(g, 0.18, 0.55, 0x39ff88, 0, 2.95 - Math.abs(i - 2) * 0.2, 0.35 - i * 0.25, 0x0a5a2a);
      [-1, 1].forEach(s => { const a = new THREE.Group(); a.position.set(s * 1.25, 1.9, 0.1); B(a, 0.34, 1.0, 0.34, 0x6c3483, s * 0.08, -0.45, 0); [-1, 0, 1].forEach(c => cone(a, 0.07, 0.28, 0xffffff, s * 0.08 + c * 0.13, -1.08, 0.05).rotation.x = Math.PI); g.add(a); wings.push(a); });
      [-1, 1].forEach(s => leg(g, 0.5, 0.85, 0x6c3483, s * 0.55, 0.88, 0, legs, 0x4a235a));
      top = 3.9;
    } else if (type === "lavalord") {                             // a tall golem made of glowing lava rocks with one eye
      const cry = (r, x, y, z, c, sy) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(r), new THREE.MeshPhongMaterial({ color: c, emissive: c === 0x3b2a26 ? 0x140803 : 0x7a1e00, shininess: 20, flatShading: true })); m.position.set(x, y, z); m.scale.y = sy || 1.3; g.add(m); return m; };
      cry(1.15, 0, 2.7, 0, 0x3b2a26, 1.25); cry(0.7, 0, 4.45, 0.1, 0x3b2a26, 1.1); [-1, 0, 1].forEach(s => cry(0.24, s * 0.45, 2.7 + (s ? -0.35 : 0.25), 0.9, 0xff6a00, 1.3));
      eyes.push(eye(g, 0, 4.55, 0.68, 0.34, 0xff6a00));
      lips = mouth(g, 0.42, 0xffd000, 0, 4.02, 0.72);
      const br = B(g, 0.7, 0.14, 0.14, 0x1a0f0c, 0, 4.98, 0.8); br.userData = { y: 4.98, z: 0 }; brows.push(br);
      [-1, 0, 1].forEach(s => bobbers.push(cry(0.22, s * 0.45, 5.45 - Math.abs(s) * 0.2, 0, 0xff8c00, 2.1)));
      [-1, 1].forEach(s => { cry(0.45, s * 1.15, 3.5, 0, 0xff6a00, 1.2); const a = new THREE.Group(); a.position.set(s * 1.35, 3.35, 0); [0, 1, 2].forEach(j => { const m = cry(0.38 - j * 0.02, 0, 0, 0, j % 2 ? 0xff6a00 : 0x3b2a26, 1.25); g.remove(m); m.position.set(s * j * 0.1, -0.5 - j * 0.65, 0); a.add(m); }); g.add(a); wings.push(a); });
      [-1, 1].forEach(s => leg(g, 0.6, 1.5, 0x3b2a26, s * 0.52, 1.55, 0, legs, 0xff6a00));
      top = 6.1;
    }
    const body = new THREE.Group();                               // squashing, spinning and jumping happen to this, not to the position
    while (g.children.length) body.add(g.children[0]);
    g.add(body);
    g.userData = { body, legs, wings, eyes, brows, bobbers, neck, lips, head, jaw, top, type, seed: Math.random() * 6, happyUntil: 0, sign: null, word: "" };
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  // each one never stops doing its own move: only the Puffle jumps and spins (petting makes moves faster)
  function animate(g, moving, t, type) {
    const u = g.userData, b = u.body, clock = t + u.seed;
    const petted = performance.now() < u.happyUntil, gag = true, hop = (clock * (petted ? 1.7 : 0.75)) % 1.25, k = Math.min(1, hop), arc = Math.sin(k * Math.PI);
    const sw = moving ? Math.sin(t * (type === "snoodle" || type === "puffle" ? 9 : 6)) : 0;
    b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1);
    if (type === "zorp") u.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * (gag ? 14 : 3) + i) * (gag ? 0.8 : 0.35); l.rotation.z = Math.cos(t * (gag ? 11 : 2.4) + i) * (gag ? 0.7 : 0.3); });
    else u.legs.forEach((l, i) => { l.rotation.x = sw * 0.75 * ((i === 0 || i === 3) ? 1 : -1); l.rotation.z = 0; });
    u.wings.forEach((w, i) => { w.rotation.x = sw * 0.6 * (i ? -1 : 1); w.rotation.z = 0; });

    // blinking and googly pupils
    const blink = (clock * 1.3) % 2.9 < 0.14;
    u.eyes.forEach((e, i) => {
      const big = 1 + arc * 0.2;
      e.grp.scale.set(big, blink ? 0.12 : big, big);
      const spin = gag ? 13 : 1.7, far = e.r * (gag ? 0.3 : 0.14);
      e.pupil.position.set(Math.cos(t * spin + i * 2.1) * far, Math.sin(t * spin * 1.3 + i * 2.1) * far, 0);
    });
    u.bobbers.forEach((a, i) => { a.rotation.z = Math.sin(t * (gag || moving ? 14 : 3) + i * 2) * (gag ? 0.55 : 0.18); });

    let open = 0.4 + Math.abs(Math.sin(clock * 2.2)) * 0.8;             // chatting away
    if (gag) open = 2.4 + Math.sin(t * 16) * 0.8;
    u.brows.forEach(r => { r.position.y = r.userData.y + (gag ? 0.12 + Math.abs(Math.sin(t * 10)) * 0.1 : 0); r.rotation.z = gag ? -r.userData.z + Math.sin(t * 9) * 0.15 : r.userData.z; });

    if (type === "puffle") {
      const boing = moving ? Math.sin(t * 18) * 0.18 : Math.sin(t * 3) * 0.05;
      b.scale.set(1 - boing * 0.6, 1 + boing, 1 - boing * 0.6); b.rotation.z = sw * 0.25;
    } else if (type === "snoodle") {
      const amp = gag ? 0.55 : 0.09, fast = gag ? 11 : 2;
      u.neck.forEach((s, i) => { s.position.x = Math.sin(t * fast - (4 - i) * 0.55) * amp * (i + 1) / 6; });
      u.head.position.x = Math.sin(t * fast) * amp; u.head.rotation.z = -Math.sin(t * fast) * (gag ? 0.7 : 0.12);    // wobbly noodle neck
    } else if (type === "zorp") {
      const j = Math.sin(t * (gag ? 18 : 4)) * (gag ? 0.12 : 0.05), puff = gag ? arc * 0.3 : 0;   // blows up like a balloon
      b.scale.set(1 + puff + j, 1 + puff - j, 1 + puff + j); b.position.y = -puff;
      if (gag) b.rotation.z = Math.sin(t * 8) * 0.2;
    } else if (type === "grumblor") {
      if (gag) {                                                                                   // throws a tantrum
        u.wings.forEach((w, i) => { w.rotation.x = -2.5 + Math.sin(t * 24 + i * 3) * 0.7; });
        u.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 24 + i * 3) * 0.6; });
        u.eyes.forEach((e, i) => e.pupil.position.set((i ? -1 : 1) * e.r * 0.35, 0, 0));            // cross-eyed
      }
      const squish = Math.sin(t * (moving ? 12 : 3)) * (moving ? 0.07 : 0.025); b.scale.set(1 - squish, 1 + squish, 1);
    } else if (type === "lavalord") {
      if (gag) {                                                                                   // disco dance
        b.rotation.y = Math.sin(t * 6) * 0.5; b.rotation.z = Math.sin(t * 8) * 0.17;
        u.wings.forEach((w, i) => { const up = Math.sin(t * 8) * (i ? -1 : 1); w.rotation.z = (i ? 1 : -1) * (1.2 + up); });
        u.legs.forEach((l, i) => { l.rotation.z = Math.max(0, Math.sin(t * 8) * (i ? 1 : -1)) * (i ? 0.4 : -0.4); });
      }
    }

    if (type === "puffle") {                                        // only the Puffle jumps and spins
      b.position.y += arc * 1.2; b.rotation.y = k * Math.PI * 4;
      if (hop > 1) { const squat = Math.sin((hop - 1) / 0.25 * Math.PI) * 0.22; b.scale.x *= 1 + squat; b.scale.y *= 1 - squat; b.scale.z *= 1 + squat; }
    }

    const L = u.lips;
    if (L) {
      if (L.big) { const drop = Math.max(0, open - 0.6) * 0.14; u.jaw.position.y = -drop; L.hole.scale.y = 1 + drop / 0.62; L.hole.position.y = L.y - drop / 2; }
      else { L.hole.scale.y = open; L.hole.scale.x = gag ? 0.85 : 1; }
      L.tongue.visible = false;
    }
  }

  function openSpot(rMin, rMax, needSafeOk) {
    for (let i = 0; i < 200; i++) {
      const a = Math.random() * 6.283, d = rMin + Math.random() * (rMax - rMin), x = Math.cos(a) * d, z = 15 + Math.sin(a) * d;
      if (clear(x, z) > 4 && (needSafeOk || !safeAt(x, z))) return { x, z };
    }
    return null;
  }

  // ---------- friendly animals ----------
  function addFriend(type, spot) {
    const g = build(type); g.position.set(spot.x, gy(spot.x, spot.z), spot.z); scene.add(g);
    friends.push({ type, g, x: spot.x, z: spot.z, hx: spot.x, hz: spot.z, tx: spot.x, tz: spot.z, wait: Math.random() * 4, ph: Math.random() * 9, petAt: 0 });
  }
  function move(a, tx, tz, speed, dt) {
    const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
    if (d < 0.5) return false;
    const nx = a.x + dx / d * speed * dt, nz = a.z + dz / d * speed * dt;
    if (clear(nx, nz) < 0.6) { a.tx = a.x; a.tz = a.z; return false; }              // bumped into a wall: pick another way later
    a.x = nx; a.z = nz; a.g.rotation.y = Math.atan2(dx, dz); return true;
  }
  function tickFriend(a, dt, t, p) {
    const d = Math.hypot(p.x - a.x, p.z - a.z);
    if (d > 110) return;                                                              // far away: sleeping
    let moving = false, hop = 0;
    if (a.type === "puffle" && d < 16) {
      if (d > 3.2) moving = move(a, p.x, p.z, 3.6, dt);                                // follow the player
    } else if (a.type === "snoodle" && d < 8) {
      moving = move(a, a.x + (a.x - p.x), a.z + (a.z - p.z), 6, dt);                   // run away
    } else if (!(a.type === "zorp" && d < 5)) {                                    // zorps float still to be petted
      a.wait -= dt;
      if (a.wait <= 0) { a.tx = a.hx + (Math.random() - 0.5) * 24; a.tz = a.hz + (Math.random() - 0.5) * 24; a.wait = 4 + Math.random() * 6; }
      moving = move(a, a.tx, a.tz, a.type === "snoodle" ? 2.6 : a.type === "puffle" ? 1.3 : 1.8, dt);
    }
    if (a.type === "puffle" && moving) hop = Math.abs(Math.sin(t * 9 + a.ph)) * 0.45;
    if (a.type === "zorp") hop = 0.25 + Math.sin(t * 2 + a.ph) * 0.3;                  // zorps float
    a.g.position.set(a.x, gy(a.x, a.z) + hop, a.z);
    animate(a.g, moving, t + a.ph, a.type);
  }
  function nearestZorp() {
    if (typeof playerGroup === "undefined" || !playerGroup) return null;
    const p = playerGroup.position;
    return friends.find(a => a.type === "zorp" && Math.hypot(p.x - a.x, p.z - a.z) < 5) || null;
  }
  function pet() {
    const a = nearestZorp(); if (!a || Date.now() < a.petAt) return;
    a.petAt = Date.now() + 1500; a.g.userData.happyUntil = performance.now() + 2200;
    for (let i = 0; i < 6; i++) {
      const h = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0xff4f81, transparent: true }));
      h.position.set(a.x + (Math.random() - 0.5) * 1.6, gy(a.x, a.z) + 3 + Math.random(), a.z + (Math.random() - 0.5) * 1.6); scene.add(h); hearts.push({ m: h, life: 1.4 });
    }
    try { showNotif("The Zorp loves you! Bloop bloop!"); } catch (e) { }
  }

  // ---------- wild monsters (use the game's own killers[] fights) ----------
  function spawnWild(type, den) {
    const W = WILD[type]; if (!W || typeof killers === "undefined") return null;
    let spot = den;
    if (!spot) { const p = playerGroup.position; spot = { x: p.x + 16, z: p.z + 16 }; }
    const g = build(type); g.position.set(spot.x, gy(spot.x, spot.z), spot.z); scene.add(g);
    const k = { id: "creature" + type + Math.random(), x: spot.x, z: spot.z, hp: W.hp, maxHp: W.hp, mesh: g, alive: true, speed: W.speed, attackTimer: 0, atkInterval: 1.2, revealed: true, creature: type, den: den || null };
    killers.push(k); if (den) den.k = k;
    return k;
  }
  function tickWild(k, dt) {
    const W = WILD[k.creature], p = playerGroup.position, t = performance.now() / 1000;
    const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz) || 1;
    const home = k.den || k, fromHome = Math.hypot(k.x - home.x, k.z - home.z);
    let moving = false, tx = null, tz = null;
    if (!safeAt(p.x, p.z) && d < (k.angry ? 40 : WAKE_WILD) && fromHome < LEASH) {
      if (!k.angry) { k.angry = true; try { showNotif("A " + W.name + " is charging at you!"); sfx.tense(); } catch (e) { } }
      if (d > 3.4) { tx = p.x; tz = p.z; } else {
        k.mesh.rotation.y = Math.atan2(dx, dz);
        k.attackTimer += dt;
        if (k.attackTimer > 1.2) { k.attackTimer = 0; if (!(typeof isEvilImmune === "function" && isEvilImmune())) damagePlayer(W.dmg + Math.floor(Math.random() * 5), "a " + W.name); }
      }
    } else { k.angry = false; if (fromHome > 4) { tx = home.x; tz = home.z; } }
    if (tx !== null) {
      const ex = tx - k.x, ez = tz - k.z, e = Math.hypot(ex, ez) || 1, nx = k.x + ex / e * k.speed * dt, nz = k.z + ez / e * k.speed * dt;
      if (!safeAt(nx, nz)) { k.x = nx; k.z = nz; moving = true; k.mesh.rotation.y = Math.atan2(ex, ez); }
    }
    k.mesh.position.set(k.x, gy(k.x, k.z), k.z);
    animate(k.mesh, moving, t, k.creature);
  }
  function defeat(k) {
    const W = WILD[k.creature];
    k.alive = false; dying.push({ m: k.mesh, life: 1.5 });
    if (k.den) { k.den.k = null; k.den.nextAt = Date.now() + RESPAWN_MS; }
    try { (queueEarning._orig || queueEarning)(W.sip, 0, W.name + " defeated"); } catch (e) { }
    try { sfx.boom(); showNotif("You beat the " + W.name + "! +" + W.sip.toLocaleString() + " S.I.P."); } catch (e) { }
  }

  function make() {
    if (made || typeof scene === "undefined" || !scene || typeof CITY_COLS === "undefined" || typeof playerGroup === "undefined" || !playerGroup) return;
    made = true;
    Object.keys(FRIENDS).forEach(type => {
      let pack = null;
      for (let i = 0; i < FRIENDS[type]; i++) {
        if (i % 4 === 0 || !pack) pack = openSpot(18, 110, true);                        // they live in little groups
        if (!pack) continue;
        const s = { x: pack.x + (Math.random() - 0.5) * 8, z: pack.z + (Math.random() - 0.5) * 8 };
        addFriend(type, clear(s.x, s.z) > 1 ? s : pack);
      }
    });
    Object.keys(WILD).forEach(type => {
      for (let i = 0; i < WILD[type].n; i++) {
        let s = null;
        for (let tries = 0; tries < 40 && !s; tries++) { const q = openSpot(120, 300, false); if (q && dens.every(o => Math.hypot(o.x - q.x, o.z - q.z) > 70)) s = q; }
        if (s) dens.push({ type, x: s.x, z: s.z, k: null, nextAt: 0 });
      }
    });
  }

  function hook() {
    if (ready || typeof tickAmbientKillerCombat !== "function" || typeof defeatKiller !== "function") return;
    ready = true;
    const oT = tickAmbientKillerCombat; tickAmbientKillerCombat = function (k, dt) { if (k.creature) return tickWild(k, dt); return oT.apply(this, arguments); };
    const oD = defeatKiller; defeatKiller = function (k) { if (k && k.creature) return defeat(k); return oD.apply(this, arguments); };
  }

  setInterval(() => {
    hook(); make();
    if (!ready || !made) return;
    const p = playerGroup.position;
    dens.forEach(d => {
      if (d.k && !d.k.alive) d.k = null;
      if (!d.k && Date.now() >= d.nextAt && Math.hypot(d.x - p.x, d.z - p.z) < 130) spawnWild(d.type, d);
    });
    let tip = document.getElementById("petTip");
    const near = nearestZorp();
    if (!tip && near) { tip = document.createElement("button"); tip.id = "petTip"; tip.textContent = "Pet the Zorp (E)"; tip.style.cssText = "position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:9997;background:#3d7a0a;color:#fff;border:2px solid #ffd54f;border-radius:12px;padding:8px 14px;font:800 13px system-ui,sans-serif;cursor:pointer"; tip.onclick = pet; document.body.appendChild(tip); }
    if (tip) tip.style.display = near ? "block" : "none";
  }, 500);
  addEventListener("keydown", e => { if ((e.key === "e" || e.key === "E") && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) pet(); });

  const prev = window.exguardsTick;
  window.exguardsTick = function (dt) {
    try {
      if (made && playerGroup) {
        const t = performance.now() / 1000, p = playerGroup.position;
        for (const a of friends) tickFriend(a, dt, t, p);
        for (let i = dying.length - 1; i >= 0; i--) {                              // beaten monsters spin away like a balloon
          const o = dying[i], u = o.m.userData; o.life -= dt; const left = Math.max(0.01, o.life / 1.5);
          u.body.rotation.y += dt * 22; u.body.scale.setScalar(left); u.body.position.y += dt * 4;
          if (o.life <= 0) { scene.remove(o.m); dying.splice(i, 1); }
        }
        for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.life -= dt; h.m.position.y += dt * 1.2; h.m.rotation.y += dt * 3; h.m.material.opacity = Math.max(0, h.life); if (h.life <= 0) { scene.remove(h.m); hearts.splice(i, 1); } }
      }
    } catch (e) { console.error("creatures", e); }
    return typeof prev === "function" ? prev.apply(this, arguments) : undefined;
  };
  window.exCreatures = { list: () => ({ friends, dens }), spawnWild: (t) => spawnWild(t), build, animate, pet };
})();
