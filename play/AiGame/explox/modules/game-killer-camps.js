// Killer camps: killers live in small bases out in the open, carry guns, shoot you when you come
// within 10 m, wander up to 50 m from their base, shoot robots from a distance, and drop weapons.
// Loads after game-robot-camps.js.
(function () {
  "use strict";
  const CAMPS = 5;             // how many killer bases
  const PER_CAMP = 6;          // killers living in each base
  const KILLER_HP = 100;
  const ATTACK_R = 10;         // they shoot you when you are this close
  const WANDER_R = 50;         // they never go further than this from their base
  const ROBOT_SHOT_R = 25;     // they shoot robots this far away
  const ROBOT_SHOT_DMG = 15;
  const ACTIVE_R = 300, SLEEP_R = 380;
  const RESPAWN_S = 60;
  const GUN_DROP = 0.95;       // chance a defeated killer drops its gun
  const OTHER_DROP = 0.10;     // extra chance it also drops another weapon
  const ELITE_REWARD = 100;
  const DROP_LIFETIME = 120;   // seconds a dropped weapon stays on the ground

  const camps = [];            // {x,z,slots:[{killer, deadAt}], built}
  const drops = [];            // {group, zone, weaponId, until}
  let placed = false, recheck = 0;
  // some buildings load in later; if one appears next to a base, move the base somewhere open
  function moveIfCrowded(c) {
    const RC = window.exRobotCamps; if (!RC || RC.clearance(c.x, c.z) >= 60) return;
    for (let t = 0; t < 200; t++) {
      const a = Math.random() * Math.PI * 2, reach = 60 + t * 3;
      const x = c.x + Math.cos(a) * reach, z = c.z + Math.sin(a) * reach;
      if (Math.abs(x) > 1900 || Math.abs(z) > 1900) continue;
      if (RC.clearance(x, z) < 60 || ROBOT_SPAWNERS.some(s => dist(s.x, s.z, x, z) < 75) || camps.some(o => o !== c && dist(o.x, o.z, x, z) < 250)) continue;
      c.slots.forEach(s => { if (s.killer && s.killer.alive) sleepKiller(s.killer); s.killer = null; s.deadAt = -1e9; });
      c.x = x; c.z = z; if (c.group) c.group.position.set(x, 0, z);
      return;
    }
  }

  function P() { return (typeof playerGroup !== "undefined" && playerGroup && playerGroup.position) ? playerGroup.position : null; }
  function dist(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
  function peaceful() { return typeof isPeacefulMode === "function" && isPeacefulMode(); }
  function onFootOutside() {
    try {
      return !inHouse && !inMall && !inStore && !inArcade && !inShopInterior && !inCar && !inHotel && !inFriendHouse &&
        !inLandHouse && !inBankInterior && !inPrison && !inArenaBattle && !inMovieFight;
    } catch (e) { return true; }
  }

  // ---------- placing the bases ----------
  function placeCamps() {
    if (placed || typeof ROBOT_SPAWNERS === "undefined" || ROBOT_SPAWNERS.length < 50 || !window.exRobotCamps) return;
    if (!ROBOT_SPAWNERS.every(s => s._placed)) return;
    if (!ROBOT_SPAWNERS.some(s => s.onlyType)) return; // wait until the robot type camps are picked
    placed = true;
    const RC = window.exRobotCamps;
    const order = ROBOT_SPAWNERS.filter(s => !s.onlyType).map(s => ({ s, d: dist(s.x, s.z, 0, 15) })).sort((a, b) => a.d - b.d);
    for (const o of order) {
      if (camps.length >= CAMPS) break;
      // put the base a short walk from a robot camp so the killers have robots to shoot at
      for (let t = 0; t < 24; t++) {
        const a = (t / 24) * Math.PI * 2 + Math.random() * 0.2;
        const x = o.s.x + Math.cos(a) * 85, z = o.s.z + Math.sin(a) * 85;
        if (RC.clearance(x, z) < 60) continue;
        if (ROBOT_SPAWNERS.some(s => dist(s.x, s.z, x, z) < 75)) continue;
        if (camps.some(c => dist(c.x, c.z, x, z) < 250)) continue;
        const camp = { x, z, slots: [] };
        for (let i = 0; i < PER_CAMP; i++) camp.slots.push({ killer: null, deadAt: -1e9 });
        buildBase(camp);
        camps.push(camp);
        break;
      }
    }
  }

  function box(g, w, h, d, color, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z); g.add(m); return m;
  }
  function buildBase(camp) {
    const g = new THREE.Group(); g.position.set(camp.x, 0, camp.z);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshLambertMaterial({ color: 0x4a3b2c }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = 0.03; g.add(ground);
    const wall = 0x3a3a3a;
    box(g, 20, 1.3, 0.4, wall, 0, 0.65, -10);                 // back wall
    box(g, 0.4, 1.3, 20, wall, -10, 0.65, 0);                  // left wall
    box(g, 0.4, 1.3, 20, wall, 10, 0.65, 0);                   // right wall
    box(g, 7, 1.3, 0.4, wall, -6.5, 0.65, 10);                 // front wall, gap in the middle
    box(g, 7, 1.3, 0.4, wall, 6.5, 0.65, 10);
    box(g, 5, 3, 4, 0x2b2b30, -4, 1.5, -6);                    // hut
    box(g, 5.6, 0.4, 4.6, 0x111111, -4, 3.2, -6);              // hut roof
    box(g, 1.2, 2, 0.1, 0x1a1a1a, -4, 1, -3.95);               // hut door
    box(g, 1.2, 1.2, 1.2, 0x6b4a2b, 5, 0.6, -6);               // crates
    box(g, 1, 1, 1, 0x6b4a2b, 6.3, 0.5, -5);
    box(g, 0.15, 5, 0.15, 0x777777, 7, 2.5, 7);                // flag pole + red flag
    box(g, 1.6, 1, 0.06, 0xaa1111, 7.85, 4.4, 7);
    scene.add(g);
    camp.group = g;
  }

  // ---------- killers ----------
  function giveGun(mesh) {
    mesh.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      const c = o.material.color.getHex();
      if ((c === 0xc0c0c0 || c === 0x3a2a1a) && Math.abs(o.position.x - 0.65) < 0.01) o.visible = false; // hide the dagger
    });
    const dark = 0x222222;
    box(mesh, 0.16, 0.22, 0.75, dark, 0.65, 1.35, 0.45);         // gun body
    box(mesh, 0.08, 0.08, 0.45, 0x111111, 0.65, 1.4, 0.98);      // barrel
    box(mesh, 0.12, 0.3, 0.14, dark, 0.65, 1.15, 0.25);          // grip
  }
  function spawnKiller(camp, slot) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 7;
    const x = camp.x + Math.cos(a) * r, z = camp.z + Math.sin(a) * r;
    const mesh = buildKillerMesh(x, z);
    mesh.visible = true;
    giveGun(mesh);
    const k = { id: "campKiller" + (ROBOT_ID_SEQ++), x, z, hp: KILLER_HP, maxHp: KILLER_HP, mesh, alive: true, revealed: true,
      campKiller: true, camp, speed: 2 + Math.random() * 0.8, attackTimer: Math.random(), atkInterval: 1.6 + Math.random() * 0.6,
      wanderX: x, wanderZ: z, pause: Math.random() * 3 };
    killers.push(k);
    slot.killer = k;
  }
  function sleepKiller(k) {
    k.alive = false;
    try { scene.remove(k.mesh); } catch (e) { }
  }

  function shotLine(x1, z1, x2, z2) {
    try { if (typeof fireWarShot === "function") fireWarShot(x1, 1.4, z1, x2, z2); } catch (e) { }
  }
  function face(k, tx, tz) { k.mesh.rotation.y = Math.atan2(tx - k.x, tz - k.z); }

  function nearestRobot(k) {
    let best = null, bd = ROBOT_SHOT_R;
    try { robots.forEach(r => { if (!r.alive) return; const d = dist(r.x, r.z, k.x, k.z); if (d < bd) { bd = d; best = r; } }); } catch (e) { }
    return best;
  }
  function robotDown(r) {
    // killers destroying a robot: it just breaks apart, you get nothing for it
    r.alive = false;
    try { scene.remove(r.mesh); } catch (e) { }
    try { const zi = CITY_ZONES.indexOf(r.zone); if (zi > -1) CITY_ZONES.splice(zi, 1); } catch (e) { }
    try { if (r.col) { const ci = CITY_COLS.indexOf(r.col); if (ci > -1) CITY_COLS.splice(ci, 1); } } catch (e) { }
    if (r.spawnerIdx != null) setTimeout(() => { try { trySpawnRobot(r.spawnerIdx); } catch (e) { } }, 7000);
  }

  function tickKiller(k, dt, p) {
    const toPlayer = p ? dist(p.x, p.z, k.x, k.z) : Infinity;
    k.attackTimer += dt;
    if (toPlayer <= ATTACK_R && onFootOutside()) {
      face(k, p.x, p.z);
      if (k.attackTimer >= k.atkInterval) {
        k.attackTimer = 0;
        shotLine(k.x, k.z, p.x, p.z);
        try { if (typeof sfx !== "undefined" && sfx.hit) sfx.hit(); } catch (e) { }
        const immune = typeof isEvilImmune === "function" && isEvilImmune();
        if (!immune) { damagePlayer(4 + Math.floor(Math.random() * 4), "Camp Killer"); k.xp = (k.xp || 0) + 5; } // killers earn XP by fighting
      }
      return;
    }
    const r = nearestRobot(k);
    if (r) {
      face(k, r.x, r.z);
      if (k.attackTimer >= k.atkInterval) {
        k.attackTimer = 0;
        shotLine(k.x, k.z, r.x, r.z);
        r.hp -= ROBOT_SHOT_DMG;
        if (r.hp <= 0) {
          robotDown(r);
          const RX = window.exXPLevels ? exXPLevels.ROBOT_XP : {};
          k.xp = (k.xp || 0) + (r.xp > 0 ? r.xp : (RX[r.type && r.type.id] || 10)); // a killer that destroys a robot gets its XP
        }
      }
      return;
    }
    // wander around the base, never more than WANDER_R away
    if (k.pause > 0) { k.pause -= dt; return; }
    const dx = k.wanderX - k.x, dz = k.wanderZ - k.z, d = Math.hypot(dx, dz);
    if (d < 0.5) {
      const a = Math.random() * Math.PI * 2, rr = Math.random() * WANDER_R;
      k.wanderX = k.camp.x + Math.cos(a) * rr; k.wanderZ = k.camp.z + Math.sin(a) * rr;
      k.pause = 1 + Math.random() * 4;
      return;
    }
    const step = Math.min(d, k.speed * dt);
    k.x += dx / d * step; k.z += dz / d * step;
    // knockback can push them; keep them on their leash
    const fromBase = dist(k.x, k.z, k.camp.x, k.camp.z);
    if (fromBase > WANDER_R) { k.x = k.camp.x + (k.x - k.camp.x) / fromBase * WANDER_R; k.z = k.camp.z + (k.z - k.camp.z) / fromBase * WANDER_R; }
    k.mesh.position.set(k.x, 0, k.z);
    face(k, k.wanderX, k.wanderZ);
  }

  // ---------- weapon drops ----------
  function pickGun() {
    const list = [["gun_pistol", 40], ["gun_shotgun", 25], ["gun_rifle", 20], ["gun_sniper", 10], ["gun_minigun", 5]]
      .filter(([id]) => WEAPONS.some(w => w.id === id));
    if (!list.length) return null;
    let roll = Math.random() * list.reduce((s, x) => s + x[1], 0);
    for (const [id, w] of list) { roll -= w; if (roll <= 0) return id; }
    return list[0][0];
  }
  function pickOther() {
    const list = WEAPONS.filter(w => !/^gun_/.test(w.id) && !w.blackMarketOnly && !w.craftOnly && !w.robotShopOnly && w.cost > 0);
    return list.length ? list[Math.floor(Math.random() * list.length)].id : null;
  }
  function weaponName(id) { const w = WEAPONS.find(w => w.id === id); return w ? w.name : id; }
  function dropWeapon(id, x, z) {
    if (!id) return;
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffcc33 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; g.add(ring);
    const item = new THREE.Group(); item.position.y = 0.8; g.add(item);
    box(item, 0.18, 0.25, 0.8, /^gun_/.test(id) ? 0x222222 : 0x999999, 0, 0, 0);
    box(item, 0.1, 0.35, 0.15, 0x333333, 0, -0.25, -0.2);
    scene.add(g);
    const drop = { group: g, item, weaponId: id, until: (performance.now() / 1000) + DROP_LIFETIME, zone: null };
    drop.zone = { x, z, r: 2.2, label: `Pick up ${weaponName(id)}`, action: () => pickUp(drop) };
    CITY_ZONES.push(drop.zone);
    drops.push(drop);
  }
  function removeDrop(drop) {
    try { scene.remove(drop.group); } catch (e) { }
    const zi = CITY_ZONES.indexOf(drop.zone); if (zi > -1) CITY_ZONES.splice(zi, 1);
    const di = drops.indexOf(drop); if (di > -1) drops.splice(di, 1);
  }
  function pickUp(drop) {
    const id = drop.weaponId, name = weaponName(id);
    removeDrop(drop);
    if (ownedWeapons.includes(id)) { showNotif(`You already have the ${name}.`); return; }
    ownedWeapons.push(id);
    let equipped = false;
    try { equipped = equipWeapon(id); } catch (e) { }
    if (equipped) showNotif(`Picked up the ${name}! It's yours now.`);
    else showNotif(`Picked up the ${name}! It's yours, but you need a higher Robot Level to use it.`);
    try { saveCurrentUser(); } catch (e) { }
  }

  // ---------- defeating a camp killer ----------
  const origDefeat = window.defeatKiller;
  window.defeatKiller = function (killer) {
    if (!killer || !killer.campKiller) return origDefeat.apply(this, arguments);
    if (!killer.alive) return;
    killer.alive = false;
    try { scene.remove(killer.mesh); } catch (e) { }
    try { buildKillerCorpse(killer.x, killer.z); } catch (e) { }
    try { killerDefeats++; totalKills++; checkWrathTrigger(); checkDivineJudgment(); } catch (e) { }
    queueEarning(0, ELITE_REWARD, "Camp Killer");
    try { sfx.boom(); } catch (e) { }
    const slot = killer.camp && killer.camp.slots.find(s => s.killer === killer);
    if (slot) slot.deadAt = performance.now() / 1000;
    let msg = `Defeated a camp killer! +${ELITE_REWARD} Elite`;
    if (Math.random() < GUN_DROP) { dropWeapon(pickGun(), killer.x + 0.8, killer.z); msg += " - it dropped its gun"; }
    if (Math.random() < OTHER_DROP) { dropWeapon(pickOther(), killer.x - 0.8, killer.z); msg += " and another weapon"; }
    showNotif(msg + ".");
  };

  // The old killer code would treat camp killers like the old sneaky killers, so hide them from it.
  const origTickKillers = window.tickKillers;
  window.tickKillers = function () {
    const mine = killers.filter(k => k.campKiller);
    if (!mine.length) return origTickKillers.apply(this, arguments);
    for (let i = killers.length - 1; i >= 0; i--) if (killers[i].campKiller) killers.splice(i, 1);
    try { return origTickKillers.apply(this, arguments); }
    finally { mine.forEach(k => killers.push(k)); }
  };

  // ---------- every frame ----------
  function tick(dt) {
    if (typeof killers === "undefined" || typeof scene === "undefined") return;
    if (window.exRobotCamps && window.exRobotCamps.paused) return; // tests pause it
    placeCamps();
    const p = P(); if (!p) return;
    const now = performance.now() / 1000;
    recheck += dt;
    if (recheck > 5) { recheck = 0; camps.forEach(moveIfCrowded); }
    camps.forEach(c => {
      const d = dist(p.x, p.z, c.x, c.z);
      c.slots.forEach(slot => {
        const k = slot.killer;
        if (k && k.alive) {
          if (d > SLEEP_R) { sleepKiller(k); slot.killer = null; slot.deadAt = -1e9; return; } // comes back when you return
          tickKiller(k, dt, p);
        } else if (d < ACTIVE_R && !peaceful() && now - slot.deadAt > RESPAWN_S) {
          spawnKiller(c, slot);
        }
      });
    });
    for (let i = killers.length - 1; i >= 0; i--) if (killers[i].campKiller && !killers[i].alive) killers.splice(i, 1);
    drops.slice().forEach(dr => {
      dr.item.rotation.y += dt * 2;
      if (now > dr.until) removeDrop(dr);
    });
  }
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(+dt || 0.016); } catch (e) { console.error("killer camps", e); }
  };

  window.exKillerCamps = { camps, drops, tick, placeCamps, dropWeapon, pickUp, pickGun, pickOther,
    PER_CAMP, ATTACK_R, WANDER_R, ROBOT_SHOT_R, GUN_DROP, OTHER_DROP, KILLER_HP };
})();
