// Robot camps: no more killers, robots stay at their spawners (20 each), spawners sit away from buildings.
// Loads after game-land.js / game-world.js and overrides their globals.
(function () {
  "use strict";
  const PER_SPAWNER = 20;      // robots per spawner
  const CAMP_RADIUS = 18;      // robots stay within about this distance of their spawner
  const ACTIVE_R = 260;        // a camp fills up when you are this close
  const SLEEP_R = 340;         // and empties again (no reward) when you are this far
  const CLEAR = 80;            // spawners must be at least this far from any building
  const SPAWN_EVERY = 0.15;    // seconds between robots appearing in a camp (no lag spikes)

  // ---------- 1. No killers ----------
  const noop = function () { };
  window.spawnKiller = noop;
  window.spawnKillerSupreme = noop;
  window.triggerSpyAmbush = noop;
  function isPlainKiller(k) {
    return k && k.alive && !k.guardKiller && !k.hitTargetName && !k.hitTargetType && !k.robber && !k.demon && !k.satanBoss && !k.campKiller && !k.evilSnowman && !k.creature;
  }
  function clearKillers() {
    try {
      killers.forEach(k => { if (isPlainKiller(k)) { k.alive = false; if (k.mesh) scene.remove(k.mesh); } });
    } catch (e) { }
  }

  // ---------- 2. Robots stay at spawners (no robots running across the city) ----------
  window.spawnRogueRobot = noop;
  function clearRogues() {
    try { rogueRobots.forEach(r => { if (r.alive) { r.alive = false; scene.remove(r.mesh); } }); } catch (e) { }
  }

  // ---------- 3. Spawners far from buildings ----------
  function isBuilding(c) { return c && Math.max(c.hw, c.hd) >= 2 && !c._robot; }
  function clearance(x, z) {
    let best = Infinity;
    try {
      for (const c of CITY_COLS) {
        if (!isBuilding(c)) continue;
        const dx = Math.max(0, Math.abs(x - c.cx) - c.hw), dz = Math.max(0, Math.abs(z - c.cz) - c.hd);
        const d = Math.hypot(dx, dz);
        if (d < best) best = d;
      }
      for (const l of LOC_ZONES) {
        if (/scrapyard/i.test(l.name || "")) continue;
        const d = Math.hypot(x - l.x, z - l.z) - l.r;
        if (d < best) best = d;
      }
      const ds = Math.hypot(x - 0, z - 15) - 35; // player start spot
      if (ds < best) best = ds;
    } catch (e) { }
    return best;
  }
  function findMesh(sp) {
    try {
      return scene.children.find(o => o.isGroup && Math.abs(o.position.x - sp.x) < 0.01 && Math.abs(o.position.z - sp.z) < 0.01 &&
        o.children.some(ch => ch.geometry && ch.geometry.type === "OctahedronGeometry"));
    } catch (e) { return null; }
  }
  function tooCloseToOtherSpawner(x, z, self) {
    return ROBOT_SPAWNERS.some(o => o !== self && o._placed && Math.hypot(o.x - x, o.z - z) < 120);
  }
  function placeSpawner(sp, idx) {
    sp._placed = true;
    sp.maxRobots = PER_SPAWNER;
    if (clearance(sp.x, sp.z) >= CLEAR) return;
    const mesh = findMesh(sp);
    for (let tries = 0; tries < 300; tries++) {
      const reach = 60 + tries * 3;
      const a = Math.random() * Math.PI * 2;
      const x = sp.x + Math.cos(a) * reach, z = sp.z + Math.sin(a) * reach;
      if (Math.abs(x) > 1900 || Math.abs(z) > 1900) continue;
      if (clearance(x, z) < CLEAR || tooCloseToOtherSpawner(x, z, sp)) continue;
      // send this spawner's old robots home so they come back at the new spot
      robots.filter(r => r.alive && r.spawnerIdx === idx).forEach(r => removeRobot(r));
      sp.x = x; sp.z = z;
      if (mesh) mesh.position.set(x, 0, z);
      return;
    }
  }
  function placeAll() {
    if (typeof ROBOT_SPAWNERS === "undefined" || !ROBOT_SPAWNERS.length) return;
    ROBOT_SPAWNERS.forEach((sp, i) => { if (!sp._placed) placeSpawner(sp, i); });
    assignTypeCamps();
  }

  // ---------- 3b. Type camps: one camp for each robot type ----------
  // The camps closest to the city start get one robot type each (only Tank Bots, only Drone Bots...).
  // Their spawner glows in that robot's colour.
  let typeCampsDone = false;
  function assignTypeCamps() {
    if (typeCampsDone || typeof ROBOT_TYPES === "undefined" || ROBOT_SPAWNERS.length < 50) return;
    typeCampsDone = true;
    const order = ROBOT_SPAWNERS.map((sp, i) => ({ sp, i, d: Math.hypot(sp.x - 0, sp.z - 15) })).sort((a, b) => a.d - b.d);
    ROBOT_TYPES.forEach((type, n) => {
      const pick = order[n];
      if (!pick) return;
      pick.sp.onlyType = type.id;
      robots.filter(r => r.alive && r.spawnerIdx === pick.i).forEach(r => removeRobot(r));
      const mesh = findMesh(pick.sp);
      if (mesh) mesh.traverse(o => {
        if (o.isLight) o.color.setHex(type.color);
        else if (o.material && o.material.color && o.geometry && /Octahedron|Cylinder/.test(o.geometry.type) && o.position.y > 1) {
          o.material = o.material.clone(); o.material.color.setHex(type.color);
        }
      });
    });
  }
  function typeCampAt(sp) { return sp && sp.onlyType ? ROBOT_TYPES.find(t => t.id === sp.onlyType) : null; }
  let inTypeCamp = null;
  function checkTypeCampNotice() {
    let here = null;
    ROBOT_SPAWNERS.forEach(sp => { if (sp.onlyType && Math.hypot(px() - sp.x, pz() - sp.z) < 60) here = sp; });
    if (here && here !== inTypeCamp && typeof showNotif === "function") {
      const t = typeCampAt(here);
      showNotif(`${t.name} Camp: 20 ${t.name}s live here.`);
    }
    inTypeCamp = here;
  }
  function typeCampList() {
    return ROBOT_SPAWNERS.filter(sp => sp.onlyType).map(sp => ({ type: sp.onlyType, x: Math.round(sp.x), z: Math.round(sp.z) }));
  }

  // ---------- 4. Camps of 20 robots ----------
  function removeRobot(r) {
    r.alive = false;
    try { scene.remove(r.mesh); } catch (e) { }
    try { const zi = CITY_ZONES.indexOf(r.zone); if (zi > -1) CITY_ZONES.splice(zi, 1); } catch (e) { }
    try { if (r.col) { const ci = CITY_COLS.indexOf(r.col); if (ci > -1) CITY_COLS.splice(ci, 1); } } catch (e) { }
  }
  function px() { return playerGroup.position.x; }
  function pz() { return playerGroup.position.z; }
  function spawnerNear(sp) {
    if (typeof playerGroup === "undefined" || !playerGroup || !playerGroup.position) return false; // world still building
    return Math.hypot(px() - sp.x, pz() - sp.z) < ACTIVE_R;
  }

  window.trySpawnRobot = function (spawnerIdx) {
    if (typeof isPeacefulMode === "function" && isPeacefulMode()) return;
    const sp = ROBOT_SPAWNERS[spawnerIdx];
    if (!sp) return;
    if (!spawnerNear(sp)) return; // far-away camps stay empty until you come close
    const alive = robots.filter(r => r.spawnerIdx === spawnerIdx && r.alive).length;
    if (alive >= PER_SPAWNER) return;
    const type = typeCampAt(sp) || pickRobotType();
    // each robot gets its own spot in the camp and wanders around that spot
    const ha = Math.random() * Math.PI * 2, hr = 4 + Math.random() * (CAMP_RADIUS - 8);
    const homeX = sp.x + Math.cos(ha) * hr, homeZ = sp.z + Math.sin(ha) * hr;
    const x = homeX, z = homeZ;
    const mesh = buildRobotMesh(x, z, type.color, type.shape);
    // no extra lights per robot (lots of lights make the game slow)
    const lights = [];
    mesh.traverse(o => { if (o.isLight) lights.push(o); });
    lights.forEach(l => l.parent && l.parent.remove(l));
    const mult = robotPowerMult();
    mesh.scale.setScalar(robotSizeMult());
    const hp = Math.round(type.hp * mult);
    const robot = { id: ROBOT_ID_SEQ++, x, z, hp, maxHp: hp, type, mesh, spawnerIdx, alive: true, zone: null, col: null,
      homeX, homeZ, wanderX: x, wanderZ: z, speed: (2 + Math.random() * 1.3) * (type.speedMult || 1),
      powerMult: mult, rewardRange: [Math.round(type.reward[0] * mult), Math.round(type.reward[1] * mult)],
      eliteReward: Math.round(((typeof ELITE_COIN_REWARD !== "undefined" && ELITE_COIN_REWARD[type.id]) || 0) * mult) };
    const zone = { x, z, r: 2.8, label: `🤖 Fight ${type.name}`, action: () => fightRobot(robot) };
    robot.zone = zone;
    CITY_ZONES.push(zone);
    robots.push(robot);
  };

  let spawnClock = 0, tidyClock = 0, recheckClock = 0;
  function tick(dt) {
    if (typeof ROBOT_SPAWNERS === "undefined" || typeof playerGroup === "undefined" || !playerGroup) return;
    if (window.exRobotCamps && window.exRobotCamps.paused) return; // tests pause it
    placeAll();
    tidyClock += dt;
    if (tidyClock > 1) {
      tidyClock = 0;
      clearKillers();
      clearRogues();
      checkTypeCampNotice();
      // some buildings load in later, so every few seconds move any spawner that ended up next to one
      recheckClock++;
      if (recheckClock >= 5) { recheckClock = 0; ROBOT_SPAWNERS.forEach((sp, i) => { if (sp._placed && clearance(sp.x, sp.z) < CLEAR) placeSpawner(sp, i); }); }
      // empty camps you walked away from, and drop dead robots from the list
      robots.forEach(r => {
        if (!r.alive || r.spawnerIdx == null) return;
        const sp = ROBOT_SPAWNERS[r.spawnerIdx];
        if (sp && Math.hypot(px() - sp.x, pz() - sp.z) > SLEEP_R) removeRobot(r);
      });
      if (robots.length > 200) robots = robots.filter(r => r.alive);
    }
    spawnClock += dt;
    if (spawnClock < SPAWN_EVERY) return;
    spawnClock = 0;
    // fill one robot into each nearby camp that is not full yet
    ROBOT_SPAWNERS.forEach((sp, i) => { if (spawnerNear(sp)) window.trySpawnRobot(i); });
  }

  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(+dt || 0.016); } catch (e) { console.error("robot camps", e); }
  };

  window.exRobotCamps = { PER_SPAWNER, CAMP_RADIUS, ACTIVE_R, SLEEP_R, CLEAR, clearance, placeAll, tick, isPlainKiller, typeCampList };
})();
