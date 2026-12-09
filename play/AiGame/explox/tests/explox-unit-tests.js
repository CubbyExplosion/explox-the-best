// Explox unit tests for the Dec 2026 features (upgrades, bag weight, bladder off, build mode,
// land, bodyguards, wheels, steering, NPC fights).
// How to run: open Explox, log in with the offline "test" account, start playing, then load this
// file (for example from the browser console:
//   var s=document.createElement('script');s.src='AiGame/explox/tests/explox-unit-tests.js';document.body.appendChild(s);
// ) and call runExploxTests(). It puts everything it changes back the way it was.
window.runExploxTests = async function () {
  const results = [];
  function ok(name, cond, info) { results.push({ name, pass: !!cond, info: info === undefined ? "" : String(info) }); }
  function near(a, b, e) { return Math.abs(a - b) <= (e || 1e-6); }
  // remember state
  const snap = {
    wood: woodCount, scrap: scrapMetal, inv: JSON.parse(JSON.stringify(playerInventory)), up: JSON.parse(JSON.stringify(EXUP)),
    build: JSON.parse(JSON.stringify(EXBUILD)), px: playerGroup.position.x, pz: playerGroup.position.z, yaw: yaw,
    lvl: eliteLevel, hp: playerHealth, addons: activeAddOns.slice(), car: activeCar, inCar: inCar, save: window.saveCurrentUser
  };
  window.saveCurrentUser = function () { }; // never write test junk into the save while testing
  try {
    activeAddOns.length = 0;
    // ---- upgrades ----
    ok("no automatic max HP per level", computePlayerMaxHealth() === 100);
    ok("no automatic damage per level", playerLevelDamageMult() === 1);
    const wc = warCryEndTime, gb0 = gymBuffEndTime; warCryEndTime = 0; gymBuffEndTime = 0;
    EXUP.str = 0; const d0 = applyDamageBuffs(10); EXUP.str = 2; const d2 = applyDamageBuffs(10);
    ok("strength adds 5 damage a point", d0 === Math.round(10 * punchChargeMult) && d2 === Math.round(20 * punchChargeMult), d0 + " -> " + d2);
    EXUP.str = 0; warCryEndTime = wc; gymBuffEndTime = gb0;
    EXUP.spd = 3; ok("speed upgrade gives +5 each", exupSpeedBonus() === 15); EXUP.spd = 0;
    eliteLevel = 4; EXUP.str = 1; EXUP.spd = 1; EXUP.reg = 0; EXUP.bag = 0;
    ok("picks left = level minus picks used", document.getElementById("exupbtn") && (exupUpdate(), /2/.test(document.getElementById("exupbtn").textContent)), document.getElementById("exupbtn").textContent);
    playerMaxHealth = 100; playerHealth = 50; EXUP.reg = 2; tickHealth(1);
    ok("regeneration adds 2 HP a second a point", near(playerHealth, 50 + 1.5 + 4, 1e-6), playerHealth);
    // ---- bag ----
    for (const k in playerInventory) delete playerInventory[k];
    woodCount = 10; scrapMetal = 5; addToInventory("bike_bell", "Bike Bell", "x"); addToInventory("comfy_sofa", "Comfy Sofa", "x");
    ok("bag weight counts wood, scrap and items (sofa = 5)", exupBagWeight() === 10 + 5 + 1 + 5, exupBagWeight());
    EXUP.bag = 2; ok("bigger bag gives +5 max each", exupBagMax() === 110); EXUP.bag = 0;
    woodCount = 99 - 11; ok("bag not full below 100", exupBagFull(1) === false);
    woodCount = 100; ok("bag full at 100", exupBagFull(1) === true);
    ok("too heavy = half speed", (woodCount = 150, exupWeightMult() === 0.5) && (woodCount = 0, exupWeightMult() === 1));
    // ---- bladder ----
    bladder = 30; tickBladder(500); ok("bladder is removed (never drains)", bladder === 100);
    ok("bladder meter is hidden", document.getElementById("bladderHud").style.display === "none");
    // ---- build helpers ----
    const H = exbuildHelpers;
    const f0 = H.footprint("wall_l", 0), f1 = H.footprint("wall_l", 1);
    ok("wall footprint swaps when rotated", near(f0.hw, 4) && near(f0.hd, 0.2) && near(f1.hw, 0.2) && near(f1.hd, 4), JSON.stringify([f0, f1]));
    const sa = H.spotAhead(10, 10, 0, 4); ok("spot ahead faces forward (+z at yaw 0)", sa.x === 10 && sa.z === 14, JSON.stringify(sa));
    // ---- crafting + placing ----
    for (const k in playerInventory) delete playerInventory[k];
    EXBUILD.pieces.length = 0; EXBUILD.land = null; EXBUILD.spawn = false; exbuildInternals.renderAll();
    const I = exbuildInternals, ST = I.store(); Object.keys(ST).forEach(k => ST[k] = 0);
    // his rule: every wall/floor needs 500+ material, 200+ of each material in it
    let rulesOk = true; ["wall_s", "wall_m", "wall_l", "floor"].forEach(t => Object.keys(EXBUILD_MATS).forEach(m => { const c = I.costOf(t, m), v = Object.values(c); if (v.reduce((a, b) => a + b, 0) < 500 || v.some(x => x < 200)) rulesOk = false; }));
    ok("every wall and floor needs 500+ material, 200+ of each", rulesOk);
    ok("5 materials", Object.keys(EXBUILD_MATS).join() === "wood,stone,brick,glass,metal");
    // storage: bag -> storage, scrap becomes metal
    woodCount = 50; scrapMetal = 10; addToInventory("mat_stone", "Stone", "x"); playerInventory.mat_stone.qty = 20;
    ok("put bag materials in storage", I.deposit() === 80 && ST.wood === 50 && ST.stone === 20 && ST.metal === 10 && woodCount === 0 && scrapMetal === 0 && !playerInventory.mat_stone);
    ok("2 stone makes 1 brick", I.convert("brick", 100) === 10 && ST.stone === 0 && ST.brick === 10);
    // mining
    ok("rocks to mine in Whispering Woods", I.ROCKS.length === 40, I.ROCKS.length);
    const rk = I.ROCKS[0], hp0 = rk.hp; I.mineRock(rk);
    ok("mining a rock gives 5 stone", playerInventory.mat_stone && playerInventory.mat_stone.qty === 5 && rk.hp === hp0 - 1);
    rk.hp = rk.maxHp; delete playerInventory.mat_stone; I.renderAll();
    ok("rocks are not built twice", I.ROCKS.length === 40);
    Object.keys(ST).forEach(k => ST[k] = 0); ST.wood = 300; ST.stone = 199;
    ok("cannot craft without enough materials", I.craft("wall_s", "wood") === false && ST.wood === 300);
    ST.stone = 200;
    ok("wood small wall costs 300 wood + 200 stone", I.craft("wall_s", "wood") && ST.wood === 0 && ST.stone === 0 && I.have("wall_s") === 1);
    ST.wood = 100; woodCount = 100; ST.stone = 300;
    ok("bag wood helps pay too", I.craft("floor", "stone") && ST.wood === 0 && woodCount === 0 && ST.stone === 0 && I.have("floor", "stone") === 1);
    const cols0 = CITY_COLS.length, zones0 = CITY_ZONES.length;
    ok("place wall uses it up", exbuildPlaceAt("wall_s", 500, 500, 0) && I.have("wall_s") === 0 && EXBUILD.pieces.length === 1);
    const col = CITY_COLS[CITY_COLS.length - 1];
    ok("placed wall is solid (collider 2 x 0.4)", CITY_COLS.length === cols0 + 1 && near(col.hw, 1) && near(col.hd, 0.2), JSON.stringify(col));
    ok("placed wall can be clicked (zone)", CITY_ZONES.length === zones0 + 1);
    exbuildRotate(EXBUILD.pieces[0]); const col2 = CITY_COLS[CITY_COLS.length - 1];
    ok("rotating turns the collider", EXBUILD.pieces[0].r === 1 && near(col2.hw, 0.2) && near(col2.hd, 1) && CITY_COLS.length === cols0 + 1);
    ok("pick up puts it back in the bag", exbuildPickUp(EXBUILD.pieces[0]) && I.have("wall_s") === 1 && CITY_COLS.length === cols0 && CITY_ZONES.length === zones0);
    // floors are walkable (no collider)
    exbuildPlaceAt("floor", 520, 520, 0, "stone");
    ok("floor has no wall collider", CITY_COLS.length === cols0 && EXBUILD.pieces.length === 1);
    ok("stone floor is stone colour", EXBUILD.pieces[0].m === "stone" && I.live.some(L => L.rec === EXBUILD.pieces[0] && L.mesh.children[0].material.color.getHex() === EXBUILD_MATS.stone.color));
    // trees
    ST.wood = 0; woodCount = 1; I.craft("tree"); exbuildPlaceAt("tree", 540, 540, 0);
    const tz = CITY_ZONES[CITY_ZONES.length - 1]; const w0 = woodCount; tz.action();
    ok("planted tree can be chopped for wood", /Chop Tree/.test(tz.label) && woodCount === w0 + 1, woodCount - w0);
    // ---- land ----
    woodCount = 40; ok("craft land costs 40 wood", I.craft("land") && woodCount === 0 && I.have("land") === 1);
    ok("only one land", I.craft("land") === false);
    exbuildPlaceAt("land", 600, 600, 0);
    ok("land placed and Land item kept", EXBUILD.land && EXBUILD.land.x === 600 && I.have("land") === 1);
    playerGroup.position.set(0, 0, 15);
    ok("fly to your land", exbuildFly() && near(playerGroup.position.x, 600) && near(playerGroup.position.z, 604), playerGroup.position.x + "," + playerGroup.position.z);
    // ---- save round trip ----
    const saved = JSON.parse(JSON.stringify(EXBUILD)); const n = I.live.length;
    exbuildFix(saved);
    ok("build saves and loads", EXBUILD.pieces.length === 2 && EXBUILD.land.x === 600 && I.live.length === n && EXBUILD.pieces[0].m === "stone", I.live.length + " vs " + n);
    EXBUILD.store.brick = 77; exbuildFix(JSON.parse(JSON.stringify(EXBUILD)));
    ok("storage saves and loads", EXBUILD.store.brick === 77);
    // ---- NPC fight ----
    const npc = npcs.find(x => !x.seated && !x.isDown && x.role !== "King" && x.role !== "President");
    if (npc) { const keep = { hp: npc.combatHp, max: npc.combatMaxHp }; delete npc.combatHp; playerGroup.position.set(npc.group.position.x + 1, 0, npc.group.position.z); attackNPC(npc);
      ok("NPCs have 100 HP", npc.combatMaxHp === 100, npc.combatMaxHp); ok("hit NPC gets angry and fights back", npc.angryUntil > 0);
      npc.angryUntil = 0; npc.combatHp = keep.hp; npc.combatMaxHp = keep.max; if (keep.hp === undefined) { delete npc.combatHp; delete npc.combatMaxHp; } }
    // ---- bodyguards ----
    const gm = buildBodyguardMesh(0, 0);
    ok("bodyguards have legs and arms that move", gm.userData.legs && gm.userData.legs.length === 2 && gm.userData.arms.length === 2);
    exguardsInternals.measurePlayer(); const s = exguardScale();
    gm.scale.setScalar(s); const gb = new THREE.Box3().setFromObject(gm), ph = exguardsInternals.playerHeight();
    ok("bodyguards are your size", ph > 1 && near(gb.max.y - gb.min.y, ph, 0.15), (gb.max.y - gb.min.y).toFixed(2) + " vs " + ph.toFixed(2));
    scene.remove(gm);
    // ---- wheels + car seats ----
    const car = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 4), mat(0xff0000)); body.position.y = 0.8; car.add(body);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), mat(0x111111)); wh.rotation.z = Math.PI / 2; wh.position.set(1, 0.5, 1.4); car.add(wh);
    scene.add(car); activeCar = { group: car, def: {} };
    ok("car has seats for bodyguards", exguardsInternals.seatsFor(car).length === 6);
    exguardsInternals.spinWheels(); car.position.z += 1; exguardsInternals.spinWheels();
    ok("wheels spin when the car moves forward", near(wh.rotation.x, 1 / 0.5, 1e-6), wh.rotation.x);
    car.position.z -= 1; exguardsInternals.spinWheels(); ok("wheels spin back when reversing", near(wh.rotation.x, 0, 1e-6), wh.rotation.x);
    ok("wheels get a hubcap so you can see them turn", wh.children.length === 1);
    scene.remove(car);
    // ---- steering ----
    const src = await (await fetch("AiGame/explox/modules/game-controls.js?t=" + Date.now())).text();
    ok("car steering: D turns right, A turns left", /if\(moveState\.d\) carYaw-=CAR_TURN\*dt;/.test(src) && /if\(moveState\.a\) carYaw\+=CAR_TURN\*dt;/.test(src));
    // right vector (game-controls.js walk code) is (-cos yaw, sin yaw); lowering yaw must move forward toward it
    const yv = 0.3, fA = [Math.sin(yv - 0.01), Math.cos(yv - 0.01)], f0v = [Math.sin(yv), Math.cos(yv)], rv = [-Math.cos(yv), Math.sin(yv)];
    ok("lower car yaw really is a right turn", (fA[0] - f0v[0]) * rv[0] + (fA[1] - f0v[1]) * rv[1] > 0);
  } catch (e) {
    ok("tests crashed", false, e && e.stack || e);
  } finally {
    woodCount = snap.wood; scrapMetal = snap.scrap;
    for (const k in playerInventory) delete playerInventory[k]; Object.assign(playerInventory, snap.inv);
    Object.assign(EXUP, snap.up); exbuildFix(snap.build);
    playerGroup.position.x = snap.px; playerGroup.position.z = snap.pz; yaw = snap.yaw; eliteLevel = snap.lvl; playerHealth = snap.hp;
    activeAddOns.length = 0; snap.addons.forEach(a => activeAddOns.push(a)); activeCar = snap.car; inCar = snap.inCar;
    window.saveCurrentUser = snap.save; if (window.exupUpdate) exupUpdate(); if (typeof updateWood === "function") updateWood();
  }
  const fails = results.filter(r => !r.pass);
  console.log("Explox tests: " + (results.length - fails.length) + "/" + results.length + " passed");
  fails.forEach(f => console.log("FAIL: " + f.name + " " + f.info));
  return { passed: results.length - fails.length, total: results.length, fails };
};
