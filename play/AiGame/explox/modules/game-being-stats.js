// Every being has XP and a level: city people, robots, killers, human camp people and real
// online players. When you are near one you see a tag over its head with its level, XP and health.
// Loads after game-xp-levels.js.
(function () {
  "use strict";
  const SHOW_R = 30;      // you can see tags this close
  const MAX_TAGS = 25;    // at most this many tags at once (nearest first)

  function XL() { return window.exXPLevels; }
  function levelOf(xp) {
    const xl = XL(); if (!xl) return 0;
    let l = 0; xp = Math.max(0, +xp || 0);
    while (l < 5000 && xp >= xl.xpNeeded(l)) { xp -= xl.xpNeeded(l); l++; }
    return l;
  }
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  // ---------- starting XP ----------
  function startNpcXP(npc) {
    const role = npc.role || "";
    if (role === "King") return 1500;
    if (role === "President") return 800;
    if (role === "Royal Guard") return rnd(150, 400);
    if (/Bodyguard/.test(role)) return rnd(200, 400);
    if (role === "Officer") return rnd(60, 200);
    return Math.random() < 0.25 ? 0 : rnd(5, 100); // some people have never fought at all
  }
  function startRobotXP(r) {
    const base = (XL() && XL().ROBOT_XP[r.type && r.type.id]) || 10;
    return Math.round(base * (1 + Math.random() * 2));
  }
  function startKillerXP(k) {
    if (k.satanBoss) return 2000;
    if (k.killerSupreme) return 1000;
    return rnd(20, 150);
  }
  function ensureXP() {
    try { npcs.forEach(n => { if (n.xp === undefined) n.xp = startNpcXP(n); }); } catch (e) { }
    try { robots.forEach(r => { if (r.xp === undefined) r.xp = startRobotXP(r); }); } catch (e) { }
    try { killers.forEach(k => { if (k.xp === undefined) k.xp = startKillerXP(k); }); } catch (e) { }
    try {
      (window.exHumanCamps ? exHumanCamps.camps : []).forEach(c => c.people.forEach(h => {
        if (h.xp === undefined) h.xp = h.guard ? rnd(150, 300) : rnd(0, 80);
        if (h.hp === undefined) h.hp = h.maxHp = 100;
      }));
    } catch (e) { }
  }

  // ---------- the tag ----------
  function makeTag() {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 72;
    const tex = new THREE.CanvasTexture(cv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(3.6, 1.01, 1);
    sp.renderOrder = 999;
    return { sp, cv, tex, key: "" };
  }
  function drawTag(tag, lvl, xp, hp, maxHp) {
    hp = Math.max(0, Math.round(hp)); maxHp = Math.max(1, Math.round(maxHp));
    const key = lvl + "|" + Math.floor(xp) + "|" + hp + "|" + maxHp;
    if (tag.key === key) return;
    tag.key = key;
    const c = tag.cv.getContext("2d");
    c.clearRect(0, 0, 256, 72);
    c.fillStyle = "rgba(10,14,30,0.78)";
    c.beginPath(); c.roundRect ? c.roundRect(2, 2, 252, 68, 12) : c.rect(2, 2, 252, 68); c.fill();
    c.font = "bold 24px system-ui, sans-serif"; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillStyle = "#ffd54f"; c.fillText("Lv " + lvl, 12, 21);
    c.textAlign = "right"; c.fillStyle = "#d9b3ff"; c.fillText(Math.floor(xp).toLocaleString() + " XP", 244, 21);
    const pct = Math.max(0, Math.min(1, hp / maxHp));
    c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(12, 40, 232, 22);
    c.fillStyle = pct > 0.5 ? "#4caf50" : pct > 0.25 ? "#ffb300" : "#e53935"; c.fillRect(12, 40, 232 * pct, 22);
    c.font = "bold 17px system-ui, sans-serif"; c.textAlign = "center"; c.fillStyle = "#fff";
    c.fillText(hp + " / " + maxHp + " HP", 128, 52);
    tag.tex.needsUpdate = true;
  }
  function tagFor(obj, height) {
    let tag = obj.userData.statTag;
    if (!tag) {
      tag = makeTag();
      if (height === undefined) {
        try { const b = new THREE.Box3().setFromObject(obj); height = Math.max(2.5, b.max.y - obj.position.y) + 0.7; } catch (e) { height = 4; }
      }
      tag.sp.position.y = height;
      obj.add(tag.sp);
      obj.userData.statTag = tag;
    }
    return tag;
  }

  // ---------- gather everyone near you ----------
  function beingsNear(p) {
    const out = [];
    const add = (obj, x, z, lvl, xp, hp, maxHp, height) => {
      if (!obj || !obj.parent) return;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d <= SHOW_R) out.push({ obj, d, lvl, xp, hp, maxHp, height });
      else if (obj.userData.statTag) obj.userData.statTag.sp.visible = false;
    };
    try {
      npcs.forEach(n => {
        if (n.isDown || !n.group) { if (n.group && n.group.userData.statTag) n.group.userData.statTag.sp.visible = false; return; }
        const max = n.combatMaxHp || (n.role === "King" ? 500 : 100);
        const hp = n.combatHp === undefined ? max : n.combatHp;
        add(n.group, n.group.position.x, n.group.position.z, levelOf(n.xp), n.xp || 0, hp, max, n.seated ? 4.1 : 4.6);
      });
    } catch (e) { }
    try { robots.forEach(r => { if (r.alive) add(r.mesh, r.x, r.z, levelOf(r.xp), r.xp || 0, r.hp, r.maxHp || r.hp); }); } catch (e) { }
    try { killers.forEach(k => { if (k.alive && k.revealed !== false && k.mesh && k.mesh.visible !== false) add(k.mesh, k.x, k.z, levelOf(k.xp), k.xp || 0, k.hp, k.maxHp || k.hp || 100, 4.4); }); } catch (e) { }
    try {
      (window.exHumanCamps ? exHumanCamps.camps : []).forEach(c => c.people.forEach(h =>
        add(h.mesh, h.x, h.z, levelOf(h.xp), h.xp || 0, h.hp, h.maxHp, 4.1)));
    } catch (e) { }
    try {
      const stats = window.exRemoteStats || {};
      Object.keys(remotePlayers).forEach(name => {
        const rp = remotePlayers[name], s = stats[name];
        if (!rp || rp.inCar || !s) return;
        const lvl = s.level === "Infinity" ? "MAX" : (+s.level || 0);
        add(rp.mesh, rp.mesh.position.x, rp.mesh.position.z, lvl, +s.xp || 0, +s.hp || 0, +s.maxHp || 100, 5.6);
      });
    } catch (e) { }
    return out;
  }

  let ensureT = 0, drawT = 0;
  function tick(dt) {
    if (typeof scene === "undefined" || typeof playerGroup === "undefined" || !playerGroup) return;
    ensureT += dt; drawT += dt;
    if (ensureT > 1) { ensureT = 0; ensureXP(); }
    if (drawT < 0.2) return;
    drawT = 0;
    const list = beingsNear(playerGroup.position).sort((a, b) => a.d - b.d);
    list.forEach((b, i) => {
      if (i >= MAX_TAGS) { if (b.obj.userData.statTag) b.obj.userData.statTag.sp.visible = false; return; }
      const tag = tagFor(b.obj, b.height);
      tag.sp.visible = true;
      drawTag(tag, b.lvl, b.xp, b.hp, b.maxHp);
    });
  }
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(+dt || 0.016); } catch (e) { console.error("being stats", e); }
  };

  window.exBeingStats = { levelOf, ensureXP, beingsNear, tick, SHOW_R, MAX_TAGS };
})();
