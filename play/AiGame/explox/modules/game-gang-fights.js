// Gang fights (his ask: "make people attack each other and mostly real people, usually 3 v 1").
// Every so often a small gang forms out of nearby city people:
//  - most of the time (70%) they gang up on YOU (the real player),
//  - otherwise they gang up on another person and beat them until they fall over.
// Usually 3 attackers, sometimes 2 or 4. Officers, guards, the King, the President, your
// friends and your partner never join a gang. Nothing happens in the Safe Zone, indoors,
// in a car, or in peaceful mode.
(function () {
  "use strict";
  const EVERY_MIN = 25, EVERY_MAX = 45;   // seconds between gangs
  const NEAR = 45;                        // gang members are picked within this distance of you
  const VS_PLAYER = 0.7;                  // 70% of gangs go after the real player
  const BRAWL_MS = 30000, DOWN_MS = 12000;
  let nextAt = 0;
  const brawls = [];                      // { victim, gang:[...], until }

  const P = () => (typeof playerGroup !== "undefined" && playerGroup) ? playerGroup.position : null;
  const R = (a, b) => a + Math.random() * (b - a);
  function onFootOutside() {
    try {
      return !inHouse && !inMall && !inStore && !inArcade && !inShopInterior && !inCar && !inHotel && !inFriendHouse &&
        !inLandHouse && !inBankInterior && !inPrison && !inArenaBattle && !inMovieFight;
    } catch (e) { return true; }
  }
  function peaceful() { try { return typeof isPeacefulMode === "function" && isPeacefulMode(); } catch (e) { return false; } }
  function safeAt(x, z) { try { return window.exSafeZone && window.exSafeZone.inZone(x, z); } catch (e) { return false; } }
  function isFriendOrPartner(npc) {
    try { if (friends.includes(npc.name)) return true; } catch (e) { }
    try { if (typeof getSpouse === "function" && getSpouse(npc.name) === playerName) return true; } catch (e) { }
    return false;
  }
  function isFighter(npc) { try { return window.exSmartNpcs ? exSmartNpcs.isFighter(npc) : /Officer|Guard|King|President/.test(npc.role || ""); } catch (e) { return false; } }
  function busy(npc, now) { return npc.isDown || npc._gangDown || npc._gang || npc.seated || npc.angryUntil > now || npc.fleeUntil > now; }
  function free(now, p) {
    return npcs.filter(n => n.group && !busy(n, now) && !isFighter(n) && !isFriendOrPartner(n) &&
      Math.hypot(n.group.position.x - p.x, n.group.position.z - p.z) < NEAR &&
      !safeAt(n.group.position.x, n.group.position.z));
  }
  function gangSize() { const r = Math.random(); return r < 0.7 ? 3 : r < 0.85 ? 2 : 4; }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function walkAnim(npc, now, ni, amt) {
    const sw = Math.sin(now / 85 + ni) * amt;
    npc.group.children.forEach((c, ci) => { if (ci === 4) c.rotation.x = -sw; if (ci === 5) c.rotation.x = sw; if (ci === 2) c.rotation.x = sw; if (ci === 3) c.rotation.x = -sw; });
  }

  function startGang(now, p) {
    const pool = shuffle(free(now, p));
    const n = gangSize();
    if (Math.random() < VS_PLAYER) {
      if (pool.length < n || safeAt(p.x, p.z)) return false;
      const gang = pool.slice(0, n);
      gang.forEach(g => {
        g.angryUntil = now + 25000; g.seated = false;
        if (g.combatHp === undefined) g.combatHp = g.combatMaxHp = 100;
      });
      showNotif(`${n} people are ganging up on you! (${gang.map(g => g.name).join(", ")}) Fight or run!`);
      return true;
    }
    if (pool.length < n + 1) return false;
    const victim = pool[0], gang = pool.slice(1, n + 1);
    if (victim.combatHp === undefined) victim.combatHp = victim.combatMaxHp = 100;
    const b = { victim, gang, until: now + BRAWL_MS };
    victim._gang = b; gang.forEach(g => { g._gang = b; g.seated = false; });
    brawls.push(b);
    showNotif(`A fight! ${n} people are attacking ${victim.name}!`);
    return true;
  }

  function endBrawl(b) {
    b.gang.forEach(g => { g._gang = null; });
    if (b.victim._gang === b) b.victim._gang = null;
    const i = brawls.indexOf(b); if (i > -1) brawls.splice(i, 1);
  }

  // per-person movement for anyone in a brawl (called from the NPC loop through exupNpcAngry)
  function brawlMove(npc, dt, ni) {
    const now = performance.now();
    if (npc._gangDown) {
      if (now > npc._gangDown) { npc._gangDown = 0; npc.group.rotation.z = 0; npc.group.position.y = 0; npc.combatHp = npc.combatMaxHp; }
      if (npc.tag) npc.tag.lookAt(camera.position);
      return true;
    }
    const b = npc._gang; if (!b) return false;
    const p = P(), v = b.victim;
    if (now > b.until || !p || Math.hypot(v.group.position.x - p.x, v.group.position.z - p.z) > 90 || npc.isDown || v.isDown || !npcs.includes(v)) { endBrawl(b); return false; }
    if (npc === v) {
      // the victim backs away slowly and sometimes swings back
      const g = b.gang[Math.floor(now / 2000) % b.gang.length], gp = g.group.position, vp = v.group.position;
      const dx = vp.x - gp.x, dz = vp.z - gp.z, d = Math.hypot(dx, dz) || 1;
      v.group.rotation.y = Math.atan2(-dx, -dz);
      if (d < 4) { vp.x += dx / d * 2.2 * dt; vp.z += dz / d * 2.2 * dt; walkAnim(v, now, ni, 0.35); }
      if (d < 1.8 && now - (v._lastSwing || 0) > 1800) {
        v._lastSwing = now; const arm = v.group.children[2]; if (arm) arm.rotation.x = -1.4;
        g.combatHp = (g.combatHp === undefined ? 100 : g.combatHp) - (4 + Math.random() * 5);
      }
    } else {
      // an attacker runs at the victim, each from their own side, and punches
      const k = b.gang.indexOf(npc), ang = (k / b.gang.length) * Math.PI * 2;
      const vp = v.group.position, tx = vp.x + Math.sin(ang) * 1.3, tz = vp.z + Math.cos(ang) * 1.3;
      const g = npc.group.position, dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
      npc.group.rotation.y = Math.atan2(vp.x - g.x, vp.z - g.z);
      if (d > 0.4) { const sp = Math.min(d, 5 * dt); g.x += dx / d * sp; g.z += dz / d * sp; walkAnim(npc, now, ni, 0.45); }
      else if (now - (npc.lastPunch || 0) > 1200 + k * 150) {
        npc.lastPunch = now; const arm = npc.group.children[2]; if (arm) arm.rotation.x = -1.4;
        v.combatHp -= 6 + Math.random() * 7;
        if (v.combatHp <= 0) {
          v._gangDown = now + DOWN_MS; v.group.rotation.z = Math.PI / 2; v.group.position.y = 0.3;
          showNotif(`${v.name} got knocked down by the gang!`);
          endBrawl(b);
        }
      }
    }
    if (npc.tag) npc.tag.lookAt(camera.position);
    return true;
  }

  const prevAngry = window.exupNpcAngry;
  window.exupNpcAngry = function (npc, dt, ni) {
    try { if (brawlMove(npc, dt, ni)) return true; } catch (e) { console.error("gang fights", e); }
    return prevAngry ? prevAngry.apply(this, arguments) : false;
  };

  function tick() {
    if (typeof npcs === "undefined") return;
    if (window.exRobotCamps && window.exRobotCamps.paused) return;
    const p = P(); if (!p) return;
    const now = performance.now();
    if (!nextAt) nextAt = now + R(EVERY_MIN, EVERY_MAX) * 1000;
    if (peaceful()) { brawls.slice().forEach(endBrawl); return; }
    if (now < nextAt) return;
    if (!onFootOutside() || brawls.length >= 2 || (typeof playerHealth !== "undefined" && playerHealth <= 0)) { nextAt = now + 5000; return; }
    nextAt = now + R(EVERY_MIN, EVERY_MAX) * 1000;
    if (!startGang(now, p)) nextAt = now + 8000;   // not enough people around: try again soon
  }
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(); } catch (e) { console.error("gang fights", e); }
  };

  window.exGangFights = { tick, startGang: () => startGang(performance.now(), P()), brawls, VS_PLAYER, endAll: () => brawls.slice().forEach(endBrawl) };
})();
