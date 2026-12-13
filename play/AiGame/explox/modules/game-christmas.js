// Christmas update (December 1 to January 6): a giant lit Christmas tree and Santa next to the
// Safe Zone, 25 presents hidden around the city, and prizes for the ones you find.
//  - Each present gives a few S.I.P. Walk close to pick it up. They are small and HARD to find:
//    no beams of light, just a "cold / cool / warm / HOT" meter. Santa sells a hint for 2,000 S.I.P.
//  - Milestone prizes at 5, 10, 15, 20 presents. Santa gives them out.
//  - Find all 25 for the grand prize: 25,000 S.I.P., 150 Elite Coins, a free Santa Hat and the
//    Candy Cane Blaster (a gun, no level needed).
//  - Santa also has a free daily gift (once each real day).
// Saved with the account as exXmas. Testing: localStorage.exmas_force = "1" turns the event on
// outside the dates.
(function () {
  "use strict";
  const TOTAL = 25, PER_PRESENT = 100, HINT_COST = 2000, HINT_MS = 30000, GUN = "gun_candycane";
  const PRIZES = [
    { n: 5, sip: 1000, elite: 0, label: "5 presents: 1,000 S.I.P." },
    { n: 10, sip: 3000, elite: 0, label: "10 presents: 3,000 S.I.P." },
    { n: 15, sip: 5000, elite: 20, label: "15 presents: 5,000 S.I.P. + 20 Elite Coins" },
    { n: 20, sip: 10000, elite: 0, label: "20 presents: 10,000 S.I.P." },
    { n: 25, sip: 25000, elite: 150, hat: "hat_santa", gun: GUN, label: "ALL 25 presents: 25,000 S.I.P. + 150 Elite Coins + a Santa Hat + the Candy Cane Blaster gun" }
  ];
  const DAILY_SIP = 500;
  const SANTA = { x: 15, z: 33 }, TREE = { x: 6, z: 33 };   // open ground inside the Safe Zone (checked against the city)
  const MINI_TREES = [[28, 15], [27, 22.2], [24.2, 29], [19.8, 34.8], [14, 39.2], [-14, 39.2], [-24.2, 29], [-28, 15], [-27, 7.8], [19.8, -4.8], [24.2, 1], [27, 7.8]];
  const PICK_R = 1.4, SANTA_R = 6;

  // The Candy Cane Blaster: a gun prize. It is added after the weapon levels were worked out, so
  // it has no Robot Level requirement. Hidden from the shops (craftOnly with no recipe).
  try {
    if (typeof WEAPONS !== "undefined" && !WEAPONS.some(w => w.id === GUN)) {
      WEAPONS.push({ id: GUN, name: "\uD83C\uDF84 Candy Cane Blaster", cost: 0, color: 0xd32f2f, craftOnly: true });
      WEAPON_DAMAGE[GUN] = WEAPON_DAMAGE.gun_shotgun || WEAPON_DAMAGE.gun_pistol || 100;
      WEAPON_VISUALS[GUN] = { archetype: "gun", color: 0xd32f2f, accent: 0xffffff, glow: null, scale: 1.1 };
    }
  } catch (e) { console.error("candy cane blaster", e); }


  // ---- LIMITED EDITION Christmas weapons and armor: sold only while the event is on ----
  // They are real WEAPONS/ARMOR entries, so every shop shows them (the shops hide anything marked craftOnly,
  // so when the event is over we mark them craftOnly again: still owned if you bought them, but no longer for sale).
  const XW = [
    { id: "xmas_gingerclub", name: "🍪 LIMITED Gingerbread Club", cost: 3000, dmg: 120, arch: "club", color: 0xb5651d, accent: 0xffffff },
    { id: "xmas_candysword", name: "🍬 LIMITED Candy Cane Sword", cost: 7000, dmg: 250, arch: "longsword", color: 0xe53935, accent: 0xffffff },
    { id: "xmas_snowdagger", name: "❄️ LIMITED Snowflake Dagger", cost: 11000, dmg: 400, arch: "dagger", color: 0xbfefff, accent: 0xffffff },
    { id: "xmas_iciclespear", name: "🧊 LIMITED Icicle Spear", cost: 17000, dmg: 600, arch: "spear", color: 0x8fdcff, accent: 0xffffff },
    { id: "xmas_nuthammer", name: "🔨 LIMITED Nutcracker Hammer", cost: 25000, dmg: 850, arch: "hammer", color: 0xc62828, accent: 0xffd54f },
    { id: "xmas_reindeeraxe", name: "🦌 LIMITED Reindeer Axe", cost: 35000, dmg: 1100, arch: "axe", color: 0x8d5a2b, accent: 0xff2020 },
    { id: "xmas_sackmace", name: "🎅 LIMITED Santa's Sack Mace", cost: 48000, dmg: 1400, arch: "mace", color: 0xd32f2f, accent: 0xffffff },
    { id: "xmas_frostblaster", name: "🔫 LIMITED Frostbite Blaster", cost: 65000, dmg: 1800, arch: "gun", color: 0x7fd8ff, accent: 0xffffff }
  ];
  const XA = [
    { id: "xmas_elfarmor", name: "🧝 LIMITED Elf Armor", cost: 1500, reduction: 0.40, color: 0x2e9b4a },
    { id: "xmas_snowmanarmor", name: "⛄ LIMITED Snowman Armor", cost: 6000, reduction: 0.52, color: 0xf4f8ff },
    { id: "xmas_reindeerarmor", name: "🦌 LIMITED Reindeer Armor", cost: 18000, reduction: 0.62, color: 0x8d5a2b },
    { id: "xmas_santaarmor", name: "🎅 LIMITED Santa Armor", cost: 45000, reduction: 0.72, color: 0xd32f2f },
    { id: "xmas_frozenarmor", name: "🧊 LIMITED Frozen Armor", cost: 90000, reduction: 0.82, color: 0x8fdcff }
  ];
  function xmasOn() { try { if (localStorage.getItem("exmas_force") === "1") return true; } catch (e) { } const d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); }
  try {
    XW.forEach(g => {
      if (!WEAPONS.some(w => w.id === g.id)) {
        WEAPONS.push({ id: g.id, name: g.name, cost: g.cost, color: g.color, xmasLimited: true });
        WEAPON_DAMAGE[g.id] = g.dmg;
        WEAPON_VISUALS[g.id] = { archetype: g.arch, color: g.color, accent: g.accent, glow: g.arch === "gun" ? null : g.accent, scale: g.arch === "gun" ? 1.1 : 1.0 };
      }
    });
    XA.forEach(g => { if (!ARMOR.some(a => a.id === g.id)) ARMOR.push({ id: g.id, name: g.name, cost: g.cost, reduction: g.reduction, color: g.color, xmasLimited: true }); });
    const on = xmasOn();
    WEAPONS.forEach(w => { if (w.xmasLimited) w.craftOnly = true; }); // weapons are real money only
    ARMOR.forEach(a => { if (a.xmasLimited) a.craftOnly = !on; });
  } catch (e) { console.error("christmas gear", e); }

  // ---- nicer looks for the limited gear: bows, candy stripes, sparkles, fur trim, icicles ----
  (function looks() {
    const M = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
    const B = (w, h, d, c, x, y, z, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, e)); m.position.set(x, y, z); return m; };
    const sparkle = (x, y, z, r, c) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(r), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); return m; };
    function bow(g, y) {
      [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 4), M(0xd32f2f)); c.rotation.z = -s * Math.PI / 2; c.position.set(s * 0.1, y, 0.05); g.add(c); });
      g.add(B(0.07, 0.07, 0.07, 0x1b8f3a, 0, y, 0.05)); g.add(B(0.05, 0.2, 0.03, 0x1b8f3a, 0.04, y - 0.12, 0.05));
    }
    const origW = window.buildWeaponVisual || buildWeaponVisual;
    window.buildWeaponVisual = buildWeaponVisual = function (id) {
      const base = origW.apply(this, arguments);
      if (!base || typeof id !== "string" || id.indexOf("xmas_") !== 0) return base;
      const g = new THREE.Group(); g.add(base);
      const gun = id === "xmas_frostblaster";
      bow(g, gun ? 0.05 : -0.28);
      if (id === "xmas_candysword" || id === "xmas_iciclespear") for (let i = 0; i < 5; i++) g.add(B(0.1, 0.07, 0.1, i % 2 ? 0xffffff : 0xd32f2f, 0, -0.1 + i * 0.16, 0.0));
      if (id === "xmas_gingerclub") [[0, .3], [.06, .15], [-.06, .0], [.05, -.1]].forEach(q => g.add(B(0.05, 0.05, 0.05, 0xffffff, q[0], q[1], 0.08)));
      if (id === "xmas_nuthammer") g.add(B(0.2, 0.06, 0.2, 0xffd54f, 0, 0.02, 0, 0x553300));
      if (id === "xmas_reindeeraxe") [-1, 1].forEach(s => { const a = B(0.04, 0.3, 0.04, 0x8d5a2b, s * 0.1, 0.62, 0); a.rotation.z = -s * 0.4; g.add(a); });
      if (id === "xmas_sackmace") g.add(B(0.22, 0.12, 0.22, 0xffffff, 0, 0.02, 0));
      const sc = (id === "xmas_snowdagger" || id === "xmas_iciclespear" || gun) ? 0xbfefff : 0xffe066;
      g.add(sparkle(0.12, gun ? 0.2 : 0.5, 0.06, 0.05, sc)); g.add(sparkle(-0.1, gun ? -0.05 : 0.2, 0.06, 0.04, 0xffffff)); g.add(sparkle(0.02, gun ? 0.1 : 0.72, 0.0, 0.06, sc));
      return g;
    };
    const origA = window.buildArmorVisual || buildArmorVisual;
    window.buildArmorVisual = buildArmorVisual = function (id) {
      const base = origA.apply(this, arguments);
      if (!base || typeof id !== "string" || id.indexOf("xmas_") !== 0) return base;
      // wraps around the whole torso (torso is 0.9 wide, 1.1 tall, centred at y 1.75) so it is really visible
      const def = ARMOR.find(q => q.id === id), col = def ? def.color : 0xd32f2f;
      const g = new THREE.Group(), fur = 0xffffff;
      const trunk = id === "xmas_frozenarmor" ? new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.62), new THREE.MeshLambertMaterial({ color: col, emissive: 0x1c6a99, transparent: true, opacity: 0.9 })) : new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.62), M(col));
      trunk.position.set(0, 1.75, 0); g.add(trunk);
      g.add(B(1.08, 0.16, 0.7, fur, 0, 2.3, 0)); g.add(B(1.08, 0.16, 0.7, fur, 0, 1.22, 0));          // fluffy collar and hem
      [-1, 1].forEach(s => g.add(B(0.4, 0.2, 0.55, id === "xmas_elfarmor" ? 0xd32f2f : fur, s * 0.62, 2.2, 0)));  // shoulder pads
      g.add(B(1.02, 0.14, 0.66, id === "xmas_santaarmor" ? 0x111111 : 0x7a0f1c, 0, 1.5, 0));            // belt
      g.add(B(0.26, 0.2, 0.06, 0xffd54f, 0, 1.5, 0.34, 0x553300));                                      // gold buckle
      if (id === "xmas_santaarmor") g.add(B(0.1, 0.8, 0.06, fur, 0, 1.9, 0.33));                           // white coat stripe
      if (id === "xmas_snowmanarmor") [1.95, 1.75, 1.35].forEach(y => g.add(B(0.14, 0.14, 0.06, 0x111111, 0, y, 0.33)));
      if (id === "xmas_reindeerarmor") { [-1, 1].forEach(s => { const a = B(0.07, 0.5, 0.07, 0x5d3a1a, s * 0.62, 2.55, 0); a.rotation.z = -s * 0.4; g.add(a); }); g.add(B(0.2, 0.2, 0.06, 0xff2020, 0, 1.95, 0.33, 0x550000)); }
      if (id === "xmas_frozenarmor") { [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 5), new THREE.MeshBasicMaterial({ color: 0xcdf1ff })); c.position.set(s * 0.62, 2.55, 0); g.add(c); }); g.add(sparkle(0, 1.95, 0.36, 0.1, 0xffffff)); g.add(sparkle(-0.25, 1.6, 0.36, 0.06, 0xbfefff)); }
      if (id === "xmas_elfarmor") [-1, 1].forEach(s => g.add(B(0.06, 0.3, 0.06, 0xffd54f, s * 0.3, 1.9, 0.33, 0x553300)));
      return g;
    };
  })();

  // ---- real-money Christmas packs (SHOP tab). The server (explox-server) sells them only Dec 1 - Jan 6. ----
  try {
    if (typeof CURRENCY_SHOP_PACKAGES !== "undefined" && xmasOn() && !CURRENCY_SHOP_PACKAGES.some(p => p.id === "xmas_all")) {
      const wIds = XW.map(g => g.id).join(", ");
      CURRENCY_SHOP_PACKAGES.unshift(
        { id: "xmas_all", sip: 25000, elite: 100, label: "🎄 Christmas MEGA Pack (LIMITED)", desc: "All 8 limited Christmas weapons + all 5 limited Christmas armors + 25,000 S.I.P. + 100 Elite. Only sold until Jan 6!", price: "$9.00", vip: true },
        { id: "xmas_weapons", sip: 0, elite: 0, label: "🎅 Christmas Weapon Pack (LIMITED)", desc: "All 8 limited Christmas weapons, from the Gingerbread Club to the Frostbite Blaster.", price: "$6.00" },
        { id: "xmas_armor", sip: 0, elite: 0, label: "⛄ Christmas Armor Set (LIMITED)", desc: "All 5 limited Christmas armors: Elf, Snowman, Reindeer, Santa and Frozen.", price: "$5.00" }
      );
    }
  } catch (e) { console.error("christmas packs", e); }

  window.EXXMAS = window.EXXMAS || { found: [], claimed: {}, daily: "" };
  window.exxmasFix = function (d) {
    const o = d && typeof d === "object" ? d : {};
    window.EXXMAS = { found: Array.isArray(o.found) ? o.found.filter(i => i >= 0 && i < TOTAL) : [], claimed: o.claimed && typeof o.claimed === "object" ? o.claimed : {}, daily: typeof o.daily === "string" ? o.daily : "" };
    refreshPresents();
    hud();
  };

  function active() {
    try { if (localStorage.getItem("exmas_force") === "1") return true; } catch (e) { }
    const d = new Date(), m = d.getMonth(), day = d.getDate();
    return m === 11 || (m === 0 && day <= 6);
  }
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  const P = () => (typeof playerGroup !== "undefined" && playerGroup) ? playerGroup.position : null;
  function outside() {
    try {
      return !inHouse && !inMall && !inStore && !inArcade && !inShopInterior && !inHotel && !inFriendHouse &&
        !inLandHouse && !inBankInterior && !inPrison && !inArenaBattle && !inMovieFight;
    } catch (e) { return true; }
  }
  function notify(t) { try { showNotif(t); } catch (e) { } }

  // ---------- where the presents are: spread over the main city, same places for everybody ----------
  function seeded(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  let spots = null;
  function pickSpots() {
    const pts = [];
    (typeof npcs !== "undefined" ? npcs : []).forEach(n => (n.patrol || []).forEach(p => {
      if (Math.abs(p[0]) < 260 && Math.abs(p[1]) < 260) pts.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
    }));
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);       // same order every time
    const rnd = seeded(2612), order = pts.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const out = [];
    for (const p of order) {
      if (out.length >= TOTAL) break;
      if (Math.hypot(p[0] - SANTA.x, p[1] - SANTA.z) < 30 || Math.hypot(p[0], p[1] - 15) < 25) continue;   // not right next to Santa or the spawn
      if (out.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 55)) out.push(p);
    }
    for (const gap of [22, 14, 8]) {                      // not enough room: relax the spacing step by step
      for (const p of order) { if (out.length >= TOTAL) break; if (!out.includes(p) && Math.hypot(p[0] - SANTA.x, p[1] - SANTA.z) > 20 && out.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > gap)) out.push(p); }
    }
    for (const p of order) { if (out.length >= TOTAL) break; if (!out.includes(p)) out.push(p); }
    return out;
  }

  // ---------- building the scene ----------
  let built = false, root = null, presentMeshes = [], bulbs = [], santaArm = null;
  const mat = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0 });
  const bas = c => new THREE.MeshBasicMaterial({ color: c });
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  function label(text, sub, w, h) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 160; const c = cv.getContext("2d");
    c.fillStyle = "rgba(120,10,20,.9)"; c.fillRect(0, 0, 512, 160); c.strokeStyle = "#fff"; c.lineWidth = 8; c.strokeRect(6, 6, 500, 148);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "bold 66px system-ui,sans-serif"; c.fillText(text, 256, 80);
    c.font = "30px system-ui,sans-serif"; c.fillStyle = "#ffe08a"; c.fillText(sub, 256, 125);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
    return m;
  }
  function makeTree(scale, lights) {
    const t = new THREE.Group();
    const trunk = box(0.7, 1.6, 0.7, mat(0x5b3a1e)); trunk.position.y = 0.8; t.add(trunk);
    [[3.4, 3.2, 2.6], [2.7, 2.8, 4.7], [2.0, 2.4, 6.5], [1.3, 2.0, 8.1]].forEach(([r, h, y], i) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat(i % 2 ? 0x1f7a3a : 0x25883f)); c.position.y = y; t.add(c);
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), bas(0xffe066)); star.position.y = 9.4; t.add(star); t.userData.star = star;
    const cols = [0xff3b3b, 0x4aa8ff, 0xffe066, 0x66ff8a, 0xff7ad9];
    for (let i = 0; i < lights; i++) {
      const y = 2.2 + (i / lights) * 6.2, r = 3.0 * (1 - (y - 2) / 8) + 0.2, a = i * 2.4;
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
      bl.position.set(Math.cos(a) * r, y, Math.sin(a) * r); bl.userData.base = cols[i % cols.length]; bl.userData.ph = i; t.add(bl); bulbs.push(bl);
    }
    t.scale.setScalar(scale);
    return t;
  }
  function giftBox(size, color, ribbon) {
    const g = new THREE.Group();
    const b = box(size, size, size, mat(color)); b.position.y = size / 2; g.add(b);
    const r1 = box(size * 1.04, size * 1.04, size * 0.18, mat(ribbon)); r1.position.y = size / 2; g.add(r1);
    const r2 = box(size * 0.18, size * 1.04, size * 1.04, mat(ribbon)); r2.position.y = size / 2; g.add(r2);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(size * 0.16, size * 0.06, 6, 10), mat(ribbon)); bow.position.y = size * 1.12; bow.rotation.x = Math.PI / 2; g.add(bow);
    return g;
  }
  function makeSanta() {
    const g = new THREE.Group(), red = mat(0xd32f2f), white = mat(0xfafafa), skin = mat(0xf2c19a), blk = mat(0x1c1c1c);
    const leg = (x) => { const l = box(0.3, 0.9, 0.34, red); l.position.set(x, 0.55, 0); g.add(l); const b = box(0.34, 0.25, 0.44, blk); b.position.set(x, 0.12, 0.05); g.add(b); };
    leg(-0.2); leg(0.2);
    const body = box(0.85, 1.05, 0.55, red); body.position.y = 1.5; g.add(body);
    const belt = box(0.9, 0.16, 0.6, blk); belt.position.y = 1.2; g.add(belt);
    const buckle = box(0.2, 0.2, 0.05, mat(0xf6c944)); buckle.position.set(0, 1.2, 0.31); g.add(buckle);
    const trim = box(0.88, 0.1, 0.58, white); trim.position.y = 1.97; g.add(trim);
    const head = box(0.5, 0.5, 0.5, skin); head.position.y = 2.28; g.add(head);
    const beard = box(0.54, 0.4, 0.2, white); beard.position.set(0, 2.1, 0.22); g.add(beard);
    const stache = box(0.4, 0.1, 0.08, white); stache.position.set(0, 2.28, 0.28); g.add(stache);
    [-0.12, 0.12].forEach(x => { const e = box(0.06, 0.06, 0.03, blk); e.position.set(x, 2.38, 0.26); g.add(e); });
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.7, 8), red); hat.position.y = 2.88; g.add(hat);
    const hb = box(0.6, 0.14, 0.6, white); hb.position.y = 2.58; g.add(hb);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), white); pom.position.set(0.05, 3.28, 0); g.add(pom);
    const armL = new THREE.Group(); armL.position.set(-0.55, 1.9, 0); const al = box(0.22, 0.85, 0.26, red); al.position.y = -0.4; armL.add(al); g.add(armL);
    const armR = new THREE.Group(); armR.position.set(0.55, 1.9, 0); const ar = box(0.22, 0.85, 0.26, red); ar.position.y = -0.4; armR.add(ar);
    const hand = box(0.24, 0.2, 0.26, skin); hand.position.y = -0.9; armR.add(hand); g.add(armR); santaArm = armR;
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), mat(0x8b5a2b)); sack.position.set(-1.0, 0.5, -0.1); sack.scale.set(1, 1.1, 1); g.add(sack);
    return g;
  }
  function build() {
    if (built || typeof THREE === "undefined" || typeof scene === "undefined" || !P()) return;
    built = true; root = new THREE.Group(); scene.add(root);
    const tree = makeTree(1.5, 46); tree.position.set(TREE.x, 0, TREE.z); root.add(tree); tree.userData.big = true; root.userData.tree = tree;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, g = giftBox(0.9 + (i % 3) * 0.35, [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0x8e24aa, 0xff7043][i], [0xffffff, 0xffd54f][i % 2]);
      g.position.set(TREE.x + Math.cos(a) * 3.6, 0, TREE.z + Math.sin(a) * 3.6); g.rotation.y = a; root.add(g); }
    const santa = makeSanta(); santa.position.set(SANTA.x, 0, SANTA.z); santa.rotation.y = Math.atan2(TREE.x - SANTA.x, TREE.z - SANTA.z) + 0.5; root.add(santa);
    const sign = label("SANTA", "Find 25 hidden presents!", 3.4, 1.05); sign.position.set(SANTA.x, 4.4, SANTA.z); root.add(sign); root.userData.sign = sign;
    // little decorated trees around the Safe Zone
    MINI_TREES.forEach(q => { const t = makeTree(0.5, 10); t.position.set(q[0], 0, q[1]); root.add(t); });
    spots = pickSpots(); refreshPresents(); hud();
  }
  function refreshPresents() {
    if (!built || !spots) return;
    presentMeshes.forEach(m => root.remove(m.g)); presentMeshes = [];
    const found = window.EXXMAS.found;
    spots.forEach((p, i) => {
      if (found.includes(i)) return;
      const g = new THREE.Group();
      const gift = giftBox(0.55, [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0x8e24aa, 0xff7043][i % 6], [0xffffff, 0xffd54f][i % 2]); g.add(gift);
      g.position.set(p[0] + ((i * 37) % 7 - 3) * 0.8, 0, p[1] + ((i * 53) % 7 - 3) * 0.8); root.add(g); presentMeshes.push({ g, i, gift, x: p[0], z: p[1] });
    });
  }

  // ---------- HUD and Santa panel ----------
  let hudEl = null, panel = null, panelOpen = false, panelClosed = false, hintUntil = 0;
  function hintText(near) {
    try {
      const f = new THREE.Vector3(); camera.getWorldDirection(f); const fx = f.x, fz = f.z, fl = Math.hypot(fx, fz) || 1;
      const p = P(), dx = near.m.x - p.x, dz = near.m.z - p.z, fw = (dx * fx + dz * fz) / fl, rt = (dx * -fz + dz * fx) / fl;
      const a = Math.atan2(rt, fw) * 180 / Math.PI;            // 0 = straight ahead, + = to the right
      const dir = Math.abs(a) < 25 ? "ahead" : Math.abs(a) > 155 ? "behind you" : a > 0 ? (a < 65 ? "ahead right" : a < 115 ? "right" : "behind right") : (a > -65 ? "ahead left" : a > -115 ? "left" : "behind left");
      return dir;
    } catch (e) { return "somewhere close"; }
  }
  const css = document.createElement("style");
  css.textContent = "#exmasHud{position:fixed;left:50%;transform:translateX(-50%);top:46px;z-index:9998;background:rgba(120,10,20,.88);color:#fff;border:2px solid #ffd54f;border-radius:14px;padding:6px 12px;font:700 13px system-ui,sans-serif;pointer-events:none;display:none}" +
    "#exmasPanel{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:9998;width:min(470px,92vw);max-height:70vh;overflow-y:auto;background:linear-gradient(160deg,#7a0f1c,#2c0a10);color:#fff;border:3px solid #ffd54f;border-radius:16px;padding:14px 16px;font-family:system-ui,sans-serif;display:none;text-align:center}" +
    "#exmasPanel h3{margin:0 0 6px;color:#ffe08a}#exmasPanel p{margin:4px 0;font-size:14px}#exmasPanel .bar{height:12px;background:rgba(255,255,255,.18);border-radius:8px;overflow:hidden;margin:8px 0}#exmasPanel .bar i{display:block;height:100%;background:linear-gradient(90deg,#66ff8a,#ffe066)}" +
    "#exmasPanel button{margin:3px;padding:8px 12px;border-radius:10px;border:2px solid #ffd54f;background:#2d7a3c;color:#fff;font-weight:800;cursor:pointer}#exmasPanel button:disabled{opacity:.45;cursor:default;background:#444}" +
    "#exmasPanel .pz{font-size:13px;margin:3px 0;opacity:.95}";
  document.head.appendChild(css);
  function ensureUi() {
    if (hudEl || !document.body) return;
    hudEl = document.createElement("div"); hudEl.id = "exmasHud"; document.body.appendChild(hudEl);
    panel = document.createElement("div"); panel.id = "exmasPanel"; document.body.appendChild(panel);
  }
  function nearest() {
    const p = P(); if (!p || !presentMeshes.length) return null;
    let b = null, bd = 1e9; presentMeshes.forEach(m => { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; b = m; } });
    return { m: b, d: bd };
  }
  function hud() {
    ensureUi(); if (!hudEl) return;
    const on = active() && built && outside();
    hudEl.style.display = on ? "block" : "none";
    if (!on) return;
    const n = window.EXXMAS.found.length, near = nearest();
    let extra = "  |  all found!";
    if (near) {
      const d = near.d;
      extra = "  |  " + (d < 6 ? "HOT!" : d < 15 ? "warm" : d < 35 ? "cool" : "cold");
      if (Date.now() < hintUntil) extra += "  |  hint: " + hintText(near);
    }
    hudEl.textContent = "Presents " + n + " / " + TOTAL + extra;
  }
  function claimable() { const f = window.EXXMAS.found.length; return PRIZES.filter(z => f >= z.n && !window.EXXMAS.claimed[z.n]); }
  function shopHtml() {
    const row = (kind, o, extra, owned, eq) => '<div class="pz" style="display:flex;justify-content:space-between;gap:6px;align-items:center"><span>' + o.name + ' <small>(' + extra + ')</small></span><button data-x' + kind + '="' + o.id + '" ' + (eq ? "disabled" : "") + '>' + (eq ? "Equipped" : owned ? "Equip" : kind === "w" ? "$6.00 pack" : o.cost.toLocaleString() + " S.I.P.") + '</button></div>';
    let h = "";
    XW.forEach(g => { const owned = ownedWeapons.includes(g.id); h += row("w", g, "damage " + g.dmg, owned, typeof playerWeapon !== "undefined" && playerWeapon === g.id); });
    XA.forEach(g => { const owned = ownedArmor.includes(g.id); h += row("a", g, "blocks " + Math.round(g.reduction * 100) + "%", owned, typeof playerArmor !== "undefined" && playerArmor === g.id); });
    return h;
  }
  function buyGear(kind, id) {
    const g = (kind === "w" ? XW : XA).find(q => q.id === id); if (!g) return;
    const owned = kind === "w" ? ownedWeapons.includes(id) : ownedArmor.includes(id);
    // any weapon button buys the whole real-money pack (all 8), handled by the payment server
    if (!owned && kind === "w") { buyCurrencyPackage("xmas_weapons"); return; }
    if (!owned) {
      if (sipDollars < g.cost) { notify("You need " + g.cost.toLocaleString() + " S.I.P. for the " + g.name); return; }
      try { spendSip(g.cost); updateSIP(); } catch (e) { sipDollars -= g.cost; }
      (kind === "w" ? ownedWeapons : ownedArmor).push(id);
      notify("You bought the " + g.name + "! It is only sold until Jan 6.");
    }
    try { kind === "w" ? equipWeapon(id) : equipArmor(id); } catch (e) { }
    save(); renderPanel();
  }
  function closePanel() { panelClosed = true; panelOpen = false; if (panel) panel.style.display = "none"; }
  addEventListener("keydown", e => { if (e.key === "Escape" && panelOpen) closePanel(); });
  function renderPanel() {
    const n = window.EXXMAS.found.length, cl = window.EXXMAS.claimed, dailyOk = window.EXXMAS.daily !== today();
    panel.innerHTML = '<button data-close="1" style="position:sticky;top:0;float:right;background:#b71c1c;margin:0 0 4px 6px;padding:5px 12px">Close (Esc)</button><h3>Santa says: Ho ho ho!</h3><p>You found <b>' + n + ' / ' + TOTAL + '</b> presents. They are small and well hidden! Watch the cold / warm / HOT meter.</p><div class="bar"><i style="width:' + (n / TOTAL * 100) + '%"></i></div>' +
      PRIZES.map(z => '<div class="pz">' + (cl[z.n] ? "&#10004; " : n >= z.n ? "&#127873; " : "") + z.label + '</div>').join("") +
      '<div>' + PRIZES.map(z => '<button data-p="' + z.n + '" ' + (n >= z.n && !cl[z.n] ? "" : "disabled") + '>' + (cl[z.n] ? "Claimed" : "Claim " + z.n) + '</button>').join("") + '</div>' +
      '<div><button data-h="1">Buy a hint (' + HINT_COST + ' S.I.P.): shows which way the nearest present is for 30 s</button></div>' +
      '<h3 style="margin-top:10px">Santa\'s LIMITED shop (only until Jan 6)</h3><p>Weapons: real money, $6.00 gets all 8. Armor: S.I.P.</p>' + shopHtml() +
      '<div><button data-d="1" ' + (dailyOk ? "" : "disabled") + '>' + (dailyOk ? "Open today's gift (" + DAILY_SIP + " S.I.P.)" : "Come back tomorrow for a new gift") + '</button></div>';
    const cb = panel.querySelector("[data-close]"); if (cb) cb.onclick = closePanel;
    panel.querySelectorAll("[data-p]").forEach(b => b.onclick = () => claim(+b.dataset.p));
    panel.querySelectorAll("[data-xw]").forEach(b => b.onclick = () => buyGear("w", b.dataset.xw));
    panel.querySelectorAll("[data-xa]").forEach(b => b.onclick = () => buyGear("a", b.dataset.xa));
    const d = panel.querySelector("[data-d]"); if (d) d.onclick = daily;
    const hb = panel.querySelector("[data-h]"); if (hb) hb.onclick = buyHint;
  }
  function save() { try { if (typeof saveCurrentUser === "function") saveCurrentUser(); } catch (e) { } }
  // Christmas prizes pay the full amount shown (they skip the "money is harder to get" halving
  // from game-harder-money.js, because the prize list promises exact numbers).
  function give(sip, elite) {
    try {
      const q = (typeof queueEarning === "function") ? (queueEarning._orig || queueEarning) : null;
      if (q) q(sip, elite, "Christmas"); else { sipDollars += sip; eliteCoins += elite; }
    } catch (e) { }
  }
  function claim(n) {
    const z = PRIZES.find(x => x.n === n), X = window.EXXMAS;
    if (!z || X.claimed[n] || X.found.length < n) return;
    X.claimed[n] = 1; give(z.sip, z.elite);
    if (z.hat) { try { if (!ownedItems.includes(z.hat)) ownedItems.push(z.hat); } catch (e) { } }
    if (z.gun) { try { if (!ownedWeapons.includes(z.gun)) ownedWeapons.push(z.gun); equipWeapon(z.gun); } catch (e) { } }
    notify(n === TOTAL ? "MERRY CHRISTMAS! Grand prize: " + z.sip.toLocaleString() + " S.I.P., " + z.elite + " Elite Coins, a Santa Hat and the Candy Cane Blaster gun! Wear the hat in Customize." : "Santa's prize: " + z.label.split(": ")[1]);
    save(); renderPanel();
  }
  function buyHint() {
    if (!presentMeshes.length) { notify("You already found every present!"); return; }
    if (sipDollars < HINT_COST) { notify("A hint costs " + HINT_COST + " S.I.P. You do not have enough yet."); return; }
    sipDollars -= HINT_COST; try { updateSIP(); } catch (e) { }
    hintUntil = Date.now() + HINT_MS; notify("Santa whispers a hint. Look at the top of the screen!"); hud();
  }
  function daily() {
    const X = window.EXXMAS; if (X.daily === today()) return;
    X.daily = today(); give(DAILY_SIP, 0); notify("Santa's daily gift: " + DAILY_SIP + " S.I.P. Come back tomorrow!"); save(); renderPanel();
  }
  function collect(m) {
    const X = window.EXXMAS; if (X.found.includes(m.i)) return;
    X.found.push(m.i); root.remove(m.g); presentMeshes = presentMeshes.filter(q => q !== m);
    give(PER_PRESENT, 0);
    const left = TOTAL - X.found.length, nxt = PRIZES.find(z => X.found.length < z.n);
    notify("You found a present! (" + X.found.length + " / " + TOTAL + ")" + (left === 0 ? " That's all of them! Go see Santa for the grand prize!" : nxt && nxt.n - X.found.length <= 1 ? " One more for a prize from Santa!" : ""));
    try { if (sfx && sfx.coin) sfx.coin(); } catch (e) { }
    save(); hud(); if (panelOpen) renderPanel();
  }

  // ---------- per-frame ----------
  let tt = 0;
  function tick(dt) {
    if (!active()) { if (root) root.visible = false; if (hudEl) hudEl.style.display = "none"; if (panel) panel.style.display = "none"; return; }
    if (!built) { build(); if (!built) return; }
    ensureUi(); root.visible = true; tt += dt;
    const p = P(); if (!p) return;
    const out = outside();
    root.visible = out;
    bulbs.forEach(b => { const on = Math.sin(tt * 3 + b.userData.ph * 1.7) > -0.2; b.material.color.setHex(on ? b.userData.base : 0x2a2a2a); });
    const tree = root.userData.tree; if (tree && tree.userData.star) tree.userData.star.rotation.y += dt * 1.2;
    if (santaArm) santaArm.rotation.z = -2.4 + Math.sin(tt * 3) * 0.35;
    if (root.userData.sign) root.userData.sign.lookAt(camera.position);
    presentMeshes.forEach(m => { m.gift.position.y = 0.05 + Math.abs(Math.sin(tt * 2 + m.i)) * 0.12; m.gift.rotation.y += dt * 0.9; });
    if (out) {
      for (const m of presentMeshes.slice()) if (Math.hypot(m.x - p.x, m.z - p.z) < PICK_R) collect(m);
    }
    const inRange = out && Math.hypot(p.x - SANTA.x, p.z - SANTA.z) < SANTA_R;
    if (!inRange) panelClosed = false;                       // walked away: next visit opens the window again
    const nearSanta = inRange && !panelClosed;
    if (nearSanta !== panelOpen) { panelOpen = nearSanta; panel.style.display = nearSanta ? "block" : "none"; if (nearSanta) renderPanel(); }
    if (nearSanta && (claimable().length || window.EXXMAS.daily !== today())) { /* panel buttons are enabled */ }
    if (Math.floor(tt * 2) !== Math.floor((tt - dt) * 2)) hud();
  }
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(dt || 0.016); } catch (e) { console.error("christmas", e); }
  };
  window.exXmas = { TOTAL, PRIZES, active, claim, daily, collect: (i) => { const m = presentMeshes.find(q => q.i === i); if (m) collect(m); }, spots: () => spots, presents: () => presentMeshes, SANTA, TREE, tick };
})();
