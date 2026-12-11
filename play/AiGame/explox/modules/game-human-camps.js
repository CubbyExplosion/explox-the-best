// Human camps: friendly bases out in the open that you can visit if you want.
// People live there, two guards with guns protect it from robots and killers,
// and you can rest at the campfire to heal. Loads after game-killer-camps.js.
(function () {
  "use strict";
  const CAMPS = 3;             // how many human camps
  const VILLAGERS = 4;         // people with no weapons
  const GUARDS = 2;            // people with guns
  const VILLAGER_WANDER = 12;  // villagers stay inside the camp
  const GUARD_WANDER = 25;     // guards walk around just outside it
  const GUARD_SHOT_R = 30;     // guards shoot robots and killers this close to them
  const GUARD_DMG = 20;
  const SAFE_R = 16;           // the camp yard
  const REST_COOLDOWN = 30;    // seconds between rests at the campfire
  const ACTIVE_R = 300, SLEEP_R = 380;

  const camps = [];            // {x,z,group,people:[],zone,lastRest,inside}
  let placed = false;

  function P() { return (typeof playerGroup !== "undefined" && playerGroup && playerGroup.position) ? playerGroup.position : null; }
  function dist(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
  function box(g, w, h, d, color, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z); g.add(m); return m;
  }

  // ---------- placing the camps ----------
  function goodSpot(x, z, ignore) {
    const RC = window.exRobotCamps;
    if (Math.abs(x) > 1900 || Math.abs(z) > 1900) return false;
    if (RC.clearance(x, z) < 60) return false;
    if (ROBOT_SPAWNERS.some(s => dist(s.x, s.z, x, z) < 90)) return false;
    const KC = window.exKillerCamps;
    if (KC && KC.camps.some(c => dist(c.x, c.z, x, z) < 200)) return false;
    if (camps.some(c => c !== ignore && dist(c.x, c.z, x, z) < 250)) return false;
    return true;
  }
  function placeCamps() {
    if (placed || !window.exRobotCamps || typeof ROBOT_SPAWNERS === "undefined" || ROBOT_SPAWNERS.length < 50) return;
    if (!ROBOT_SPAWNERS.every(s => s._placed)) return;
    const KC = window.exKillerCamps;
    if (KC && KC.camps.length === 0) return; // wait for the killer bases so we stay away from them
    placed = true;
    // start close to where you spawn and spiral outwards
    for (let t = 0; t < 4000 && camps.length < CAMPS; t++) {
      const a = Math.random() * Math.PI * 2, reach = 120 + t * 0.4;
      const x = Math.cos(a) * reach, z = 15 + Math.sin(a) * reach;
      if (!goodSpot(x, z)) continue;
      const camp = { x, z, people: [], lastRest: -1e9, inside: false };
      buildCamp(camp);
      camps.push(camp);
    }
  }
  function moveIfCrowded(c) {
    const RC = window.exRobotCamps; if (!RC || RC.clearance(c.x, c.z) >= 60) return;
    for (let t = 0; t < 300; t++) {
      const a = Math.random() * Math.PI * 2, reach = 60 + t * 3;
      const x = c.x + Math.cos(a) * reach, z = c.z + Math.sin(a) * reach;
      if (!goodSpot(x, z, c)) continue;
      sleepPeople(c);
      c.x = x; c.z = z; c.group.position.set(x, 0, z);
      c.zone.x = x; c.zone.z = z + 3;
      return;
    }
  }

  function buildCamp(camp) {
    const g = new THREE.Group(); g.position.set(camp.x, 0, camp.z);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshLambertMaterial({ color: 0x5b8f3a }));
    grass.rotation.x = -Math.PI / 2; grass.position.y = 0.03; g.add(grass);
    // wooden fence with posts, gap at the front
    const wood = 0x8b5a2b;
    box(g, 30, 0.25, 0.15, wood, 0, 0.9, -15); box(g, 30, 0.25, 0.15, wood, 0, 0.45, -15);
    box(g, 0.15, 0.25, 30, wood, -15, 0.9, 0); box(g, 0.15, 0.25, 30, wood, -15, 0.45, 0);
    box(g, 0.15, 0.25, 30, wood, 15, 0.9, 0); box(g, 0.15, 0.25, 30, wood, 15, 0.45, 0);
    box(g, 11, 0.25, 0.15, wood, -9.5, 0.9, 15); box(g, 11, 0.25, 0.15, wood, -9.5, 0.45, 15);
    box(g, 11, 0.25, 0.15, wood, 9.5, 0.9, 15); box(g, 11, 0.25, 0.15, wood, 9.5, 0.45, 15);
    for (let i = -15; i <= 15; i += 5) {
      box(g, 0.25, 1.3, 0.25, 0x6b4423, i, 0.65, -15);
      box(g, 0.25, 1.3, 0.25, 0x6b4423, -15, 0.65, i);
      box(g, 0.25, 1.3, 0.25, 0x6b4423, 15, 0.65, i);
      if (Math.abs(i) >= 5) box(g, 0.25, 1.3, 0.25, 0x6b4423, i, 0.65, 15);
    }
    // tents
    [[-8, -8, 0x3d7ab8], [0, -10, 0xc9a227], [8, -8, 0xb84a3d], [-9, 4, 0x4a9b5e]].forEach(([tx, tz, col]) => {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3, 4), new THREE.MeshLambertMaterial({ color: col }));
      tent.position.set(tx, 1.5, tz); tent.rotation.y = Math.PI / 4; g.add(tent);
      box(g, 0.9, 1.3, 0.05, 0x222222, tx, 0.65, tz + 1.86);
    });
    // campfire: ring of stones, logs, glowing fire
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      box(g, 0.4, 0.3, 0.4, 0x777777, Math.cos(a) * 1.1, 0.15, 3 + Math.sin(a) * 1.1);
    }
    box(g, 1.4, 0.2, 0.25, 0x5a3a1a, 0, 0.2, 3).rotation.y = 0.6;
    box(g, 1.4, 0.2, 0.25, 0x5a3a1a, 0, 0.25, 3).rotation.y = -0.6;
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 6), new THREE.MeshBasicMaterial({ color: 0xff8a1e }));
    fire.position.set(0, 0.75, 3); g.add(fire);
    const fire2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    fire2.position.set(0, 0.65, 3); g.add(fire2);
    camp.fire = fire; camp.fire2 = fire2;
    // logs to sit on
    box(g, 2, 0.4, 0.5, 0x6b4423, 0, 0.2, 5.4);
    box(g, 0.5, 0.4, 2, 0x6b4423, -2.6, 0.2, 3);
    box(g, 0.5, 0.4, 2, 0x6b4423, 2.6, 0.2, 3);
    // food table and water barrel
    box(g, 3, 0.15, 1.4, 0x9b6b3b, 8, 1, 3); box(g, 0.15, 1, 0.15, 0x6b4423, 6.7, 0.5, 2.5); box(g, 0.15, 1, 0.15, 0x6b4423, 9.3, 0.5, 3.5);
    box(g, 0.5, 0.3, 0.5, 0xd94c3a, 7.3, 1.2, 3); box(g, 0.4, 0.3, 0.4, 0xe8c547, 8.4, 1.2, 3.2);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.3, 10), new THREE.MeshLambertMaterial({ color: 0x3d6a8f }));
    barrel.position.set(10.5, 0.65, 6); g.add(barrel);
    // flag pole with a blue flag so you can spot it from far away
    box(g, 0.15, 7, 0.15, 0xdddddd, 12, 3.5, 12);
    box(g, 1.8, 1.1, 0.06, 0x2a7fd4, 12.95, 6.3, 12);
    box(g, 0.5, 0.5, 0.07, 0xffffff, 12.95, 6.3, 12);
    scene.add(g);
    camp.group = g;
    camp.zone = { x: camp.x, z: camp.z + 3, r: 3.2, label: "Rest at the campfire", action: () => rest(camp) };
    CITY_ZONES.push(camp.zone);
  }

  function rest(camp) {
    const now = performance.now() / 1000;
    if (now - camp.lastRest < REST_COOLDOWN) {
      showNotif(`You just rested. You can rest again in ${Math.ceil(REST_COOLDOWN - (now - camp.lastRest))} seconds.`);
      return;
    }
    camp.lastRest = now;
    try { playerHealth = playerMaxHealth; updateHealthBar(); } catch (e) { }
    showNotif("You rest by the fire with the camp people. Health fully restored!");
    try { saveCurrentUser(); } catch (e) { }
  }

  // ---------- people ----------
  const SHIRTS = [0xd94c3a, 0x3d7ab8, 0x4a9b5e, 0xc9a227, 0x8a4fb8, 0xe07b39, 0x2f9c9c];
  const SKINS = [0xf1c7a0, 0xe0b090, 0xc68a5a, 0x9a6440, 0x6e4528];
  const HAIR = [0x2a1a10, 0x5a3a1a, 0xc9a227, 0x111111, 0x8b4513];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function buildPerson(x, z, guard) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const shirt = guard ? 0x4b5d3a : pick(SHIRTS), pants = guard ? 0x3a4530 : 0x2f3b55, skin = pick(SKINS);
    box(g, 0.9, 1.1, 0.5, shirt, 0, 1.75, 0);
    box(g, 0.9, 0.9, 0.9, skin, 0, 2.75, 0);
    box(g, 0.95, 0.25, 0.95, guard ? 0x3a4530 : pick(HAIR), 0, 3.25, 0);
    box(g, 0.12, 0.12, 0.05, 0x111111, -0.2, 2.8, 0.46); box(g, 0.12, 0.12, 0.05, 0x111111, 0.2, 2.8, 0.46);
    box(g, 0.3, 0.9, 0.3, shirt, -0.62, 1.75, 0); box(g, 0.3, 0.9, 0.3, shirt, 0.62, 1.75, 0);
    const legL = box(g, 0.36, 0.9, 0.36, pants, -0.22, 0.75, 0), legR = box(g, 0.36, 0.9, 0.36, pants, 0.22, 0.75, 0);
    if (guard) {
      box(g, 0.14, 0.2, 0.8, 0x222222, 0.62, 1.4, 0.4);
      box(g, 0.07, 0.07, 0.45, 0x111111, 0.62, 1.45, 0.95);
    }
    scene.add(g);
    return { g, legL, legR };
  }
  function spawnPeople(camp) {
    for (let i = 0; i < VILLAGERS + GUARDS; i++) {
      const guard = i >= VILLAGERS;
      const a = Math.random() * Math.PI * 2, r = guard ? 14 + Math.random() * 6 : Math.random() * 9;
      const x = camp.x + Math.cos(a) * r, z = camp.z + Math.sin(a) * r;
      const m = buildPerson(x, z, guard);
      camp.people.push({ guard, x, z, mesh: m.g, legL: m.legL, legR: m.legR, tx: x, tz: z, pause: Math.random() * 3,
        speed: guard ? 2.2 : 1.4 + Math.random() * 0.5, timer: Math.random(), step: 0 });
    }
  }
  function sleepPeople(camp) {
    camp.people.forEach(h => { try { scene.remove(h.mesh); } catch (e) { } });
    camp.people.length = 0;
  }

  function nearestEnemy(h) {
    let best = null, bd = GUARD_SHOT_R;
    try { robots.forEach(r => { if (!r.alive) return; const d = dist(r.x, r.z, h.x, h.z); if (d < bd) { bd = d; best = r; } }); } catch (e) { }
    try { killers.forEach(k => { if (!k.alive || !k.revealed || k.guardKiller || k.satanBoss) return; const d = dist(k.x, k.z, h.x, h.z); if (d < bd) { bd = d; best = k; } }); } catch (e) { }
    return best;
  }
  function enemyDown(e) {
    // guards keep the camp safe; you only earn rewards for what you beat yourself
    e.alive = false;
    try { scene.remove(e.mesh); } catch (er) { }
    if (e.campKiller) {
      const slot = e.camp && e.camp.slots.find(s => s.killer === e);
      if (slot) slot.deadAt = performance.now() / 1000;
      return;
    }
    try { const zi = CITY_ZONES.indexOf(e.zone); if (zi > -1) CITY_ZONES.splice(zi, 1); } catch (er) { }
    try { if (e.col) { const ci = CITY_COLS.indexOf(e.col); if (ci > -1) CITY_COLS.splice(ci, 1); } } catch (er) { }
    if (e.spawnerIdx != null) setTimeout(() => { try { trySpawnRobot(e.spawnerIdx); } catch (er) { } }, 7000);
  }

  function tickPerson(camp, h, dt) {
    h.timer += dt;
    if (h.guard) {
      const e = nearestEnemy(h);
      if (e) {
        h.mesh.rotation.y = Math.atan2(e.x - h.x, e.z - h.z);
        if (h.timer > 1.2) {
          h.timer = 0;
          try { if (typeof fireWarShot === "function") fireWarShot(h.x, 1.45, h.z, e.x, e.z); } catch (er) { }
          e.hp -= GUARD_DMG;
          if (e.hp <= 0) { h.xp = (h.xp || 0) + (e.xp > 0 ? e.xp : 15); enemyDown(e); } // guards earn the XP of what they beat
        }
        return;
      }
    }
    if (h.pause > 0) { h.pause -= dt; h.legL.rotation.x = h.legR.rotation.x = 0; return; }
    const dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz);
    if (d < 0.4) {
      const a = Math.random() * Math.PI * 2;
      const r = h.guard ? 14 + Math.random() * (GUARD_WANDER - 14) : Math.random() * VILLAGER_WANDER;
      h.tx = camp.x + Math.cos(a) * r; h.tz = camp.z + Math.sin(a) * r;
      h.pause = 1 + Math.random() * (h.guard ? 3 : 6);
      return;
    }
    const s = Math.min(d, h.speed * dt);
    h.x += dx / d * s; h.z += dz / d * s;
    h.mesh.position.set(h.x, 0, h.z);
    h.mesh.rotation.y = Math.atan2(dx, dz);
    h.step += dt * h.speed * 3;
    h.legL.rotation.x = Math.sin(h.step) * 0.5; h.legR.rotation.x = -Math.sin(h.step) * 0.5;
  }

  // ---------- every frame ----------
  let recheck = 0;
  function tick(dt) {
    if (typeof scene === "undefined") return;
    if (window.exRobotCamps && window.exRobotCamps.paused) return; // tests pause it
    placeCamps();
    const p = P(); if (!p) return;
    recheck += dt;
    if (recheck > 5) { recheck = 0; camps.forEach(moveIfCrowded); }
    const t = performance.now() / 1000;
    camps.forEach(c => {
      const d = dist(p.x, p.z, c.x, c.z);
      if (d > SLEEP_R) { if (c.people.length) sleepPeople(c); return; }
      if (d < ACTIVE_R && !c.people.length) spawnPeople(c);
      c.people.forEach(h => tickPerson(c, h, dt));
      const s = 1 + Math.sin(t * 9 + c.x) * 0.12;
      c.fire.scale.set(s, 1 + Math.sin(t * 7) * 0.18, s); c.fire2.scale.set(1, s, 1);
      const inside = d < SAFE_R;
      if (inside && !c.inside) showNotif("Human Camp: you are safe here. Rest at the campfire to heal.");
      c.inside = inside;
    });
  }
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(+dt || 0.016); } catch (e) { console.error("human camps", e); }
  };

  window.exHumanCamps = { camps, tick, placeCamps, rest, nearestEnemy, CAMPS, VILLAGERS, GUARDS, GUARD_SHOT_R, SAFE_R, REST_COOLDOWN };
})();
