// Smarter NPCs:
//  - a hurt person (half health or less) runs away from you instead of fighting on
//  - a Suburbs neighbor who sees you trespassing in their yard warns you, then attacks
// Officers, guards, the King and the President still stand and fight.
(function () {
  "use strict";
  const FLEE_HP = 0.5;        // run away at half health or less
  const FLEE_MS = 10000;      // how long they keep running
  const FLEE_SPEED = 6.5;
  const YARD_R = 9;           // how close to someone's house counts as their yard
  const SEE_R = 30;           // the owner notices you from this far away
  const WARN_S = 3;           // seconds to leave after the warning
  const FIGHTERS = ["Officer", "Royal Guard", "King", "President"];

  function isFighter(npc) { return FIGHTERS.includes(npc.role) || /Bodyguard|Guard/.test(npc.role || ""); }
  function P() { return (typeof playerGroup !== "undefined" && playerGroup) ? playerGroup.position : null; }
  function onFootOutside() {
    try {
      return !inHouse && !inMall && !inStore && !inArcade && !inShopInterior && !inCar && !inHotel && !inFriendHouse &&
        !inLandHouse && !inBankInterior && !inPrison && !inArenaBattle && !inMovieFight;
    } catch (e) { return true; }
  }
  function walkAnim(npc, now, ni, amt) {
    const sw = Math.sin(now / 80 + ni) * amt;
    npc.group.children.forEach((c, ci) => { if (ci === 4) c.rotation.x = -sw; if (ci === 5) c.rotation.x = sw; if (ci === 2) c.rotation.x = sw; if (ci === 3) c.rotation.x = -sw; });
  }

  // ---------- hurt people run away ----------
  const origAttack = window.attackNPC;
  window.attackNPC = function (npc) {
    const out = origAttack.apply(this, arguments);
    if (npc && !npc.isDown && !isFighter(npc) && npc.combatHp !== undefined && npc.combatHp > 0 &&
        npc.combatHp <= npc.combatMaxHp * FLEE_HP && npcs.includes(npc)) {
      npc.fleeUntil = performance.now() + FLEE_MS;
      npc.angryUntil = 0;
      npc.seated = false;
      if (!npc._saidRun) { npc._saidRun = true; showNotif(`${npc.name} is hurt and runs away!`); }
    }
    return out;
  };

  const origAngry = window.exupNpcAngry;
  window.exupNpcAngry = function (npc, dt, ni) {
    const now = performance.now();
    if (npc.fleeUntil) {
      const p = P();
      if (npc.isDown || now > npc.fleeUntil || !p) { npc.fleeUntil = 0; npc._saidRun = false; }
      else {
        const g = npc.group.position, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz) || 1;
        if (d < 60) {
          g.x += dx / d * FLEE_SPEED * dt; g.z += dz / d * FLEE_SPEED * dt;
          npc.group.rotation.y = Math.atan2(dx, dz);
          walkAnim(npc, now, ni, 0.6);
        }
        if (npc.tag) npc.tag.lookAt(camera.position);
        return true;
      }
    }
    return origAngry ? origAngry.apply(this, arguments) : false;
  };

  // ---------- trespassing in a neighbor's yard ----------
  let watching = null, warnedAt = 0;
  function isFriend(npc) {
    try { if (friends.includes(npc.name)) return true; } catch (e) { }
    try { if (typeof getSpouse === "function" && getSpouse(npc.name) === playerName) return true; } catch (e) { }
    return false;
  }
  function yardOwnerWatching(p) {
    for (const npc of npcs) {
      if (!npc.home || npc.isDown || isFriend(npc)) continue;
      if (Math.hypot(p.x - npc.home.x, p.z - npc.home.z) > YARD_R) continue;
      if (Math.hypot(p.x - npc.group.position.x, p.z - npc.group.position.z) > SEE_R) continue;
      return npc;
    }
    return null;
  }
  function tick() {
    if (typeof npcs === "undefined") return;
    if (window.exRobotCamps && window.exRobotCamps.paused) return;
    const p = P(); if (!p) return;
    const now = performance.now();
    if (!onFootOutside() || (typeof isPeacefulMode === "function" && isPeacefulMode())) { watching = null; return; }
    const owner = yardOwnerWatching(p);
    if (!owner) { watching = null; return; }
    if (owner.angryUntil > now || owner.fleeUntil > now) return;
    if (watching !== owner) {
      watching = owner; warnedAt = now;
      showNotif(`${owner.name}: "Hey! Get out of my yard!"`);
      owner.group.rotation.y = Math.atan2(p.x - owner.group.position.x, p.z - owner.group.position.z);
      return;
    }
    if (now - warnedAt > WARN_S * 1000) {
      owner.angryUntil = now + 15000; owner.seated = false;
      if (owner.combatHp === undefined) owner.combatHp = owner.combatMaxHp = 100;
      showNotif(`${owner.name} saw you trespassing and is attacking!`);
      watching = null;
    }
  }
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(); } catch (e) { console.error("smart npcs", e); }
  };

  window.exSmartNpcs = { tick, isFighter, FLEE_HP, FLEE_MS, YARD_R, SEE_R, WARN_S };
})();
