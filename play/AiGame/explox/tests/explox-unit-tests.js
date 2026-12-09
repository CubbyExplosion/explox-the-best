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
    wood: woodCount, scrap: scrapMetal, sip: sipDollars, bank: bankBalance, inv: JSON.parse(JSON.stringify(playerInventory)), up: JSON.parse(JSON.stringify(EXUP)),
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
    const f0 = H.footprint("wall", 0, 4), f1 = H.footprint("wall", 1, 4);
    ok("wall footprint swaps when rotated", near(f0.hw, 4) && near(f0.hd, 0.2) && near(f1.hw, 0.2) && near(f1.hd, 4), JSON.stringify([f0, f1]));
    const sa = H.spotAhead(10, 10, 0, 4); ok("spot ahead faces forward (+z at yaw 0)", sa.x === 10 && sa.z === 14, JSON.stringify(sa));
    let sz = true; for (let k = 1; k <= 10; k++) { if (H.dims("wall", k).w !== 2 * k || H.dims("floor", k).w !== 2 * k) sz = false; }
    ok("10 sizes for walls and floors (2 to 20 wide)", sz && H.dims("wall", 10).h > H.dims("wall", 1).h);
    // ---- crafting + placing ----
    for (const k in playerInventory) delete playerInventory[k];
    EXBUILD.pieces.length = 0; EXBUILD.land = null; EXBUILD.spawn = false; exbuildInternals.renderAll();
    const I = exbuildInternals, ST = I.store(); Object.keys(ST).forEach(k => ST[k] = 0);
    let rulesOk = true; ["wall", "floor"].forEach(t => Object.keys(EXBUILD_MATS).forEach(m => { for (let k = 1; k <= 10; k++) { const v = Object.values(I.costOf(t, m, k)); if (v.reduce((a, b) => a + b, 0) < 500 || v.some(x => x < 200)) rulesOk = false; } }));
    ok("every wall and floor (all sizes) needs 500+ material, 200+ of each", rulesOk);
    ok("5 materials", Object.keys(EXBUILD_MATS).join() === "wood,stone,brick,glass,metal");
    ok("no crafting trees or land", I.craft("tree") === false && I.craft("land") === false);
    woodCount = 50; scrapMetal = 10; addToInventory("mat_stone", "Stone", "x"); playerInventory.mat_stone.qty = 20;
    ok("put bag materials in storage", I.deposit(true) === 80 && ST.wood === 50 && ST.stone === 20 && ST.metal === 10 && woodCount === 0 && scrapMetal === 0 && !playerInventory.mat_stone);
    ok("2 stone makes 1 brick", I.convert("brick", 100) === 10 && ST.stone === 0 && ST.brick === 10);
    // ---- max weight is a hard limit ----
    Object.keys(ST).forEach(k => ST[k] = 0); woodCount = exupBagMax() + 30; I.enforceBag();
    ok("you can never carry more than your max weight", exupBagWeight() <= exupBagMax() && ST.wood === 30, exupBagWeight() + " / " + exupBagMax());
    woodCount = 0; ST.wood = 0;
    ok("rocks to mine in Whispering Woods", I.ROCKS.length === 40, I.ROCKS.length);
    const rk = I.ROCKS[0], hp0 = rk.hp; I.mineRock(rk);
    ok("mining a rock gives 5 stone", playerInventory.mat_stone && playerInventory.mat_stone.qty === 5 && rk.hp === hp0 - 1);
    rk.hp = rk.maxHp; delete playerInventory.mat_stone; I.renderAll();
    ok("rocks are not built twice", I.ROCKS.length === 40);
    ST.wood = 300; ST.stone = 199;
    ok("cannot craft without enough materials", I.craft("wall", "wood", 1) === false && ST.wood === 300);
    ST.stone = 200;
    ok("wood wall size 1 costs 300 wood + 200 stone", I.craft("wall", "wood", 1) && ST.wood === 0 && ST.stone === 0 && I.have("wall", "wood", 1) === 1);
    ST.wood = 150; woodCount = 50; ST.stone = 300;
    ok("bag wood helps pay too", I.craft("floor", "stone", 1) && ST.wood === 0 && woodCount === 0 && ST.stone === 0 && I.have("floor", "stone", 1) === 1);
    const cols0 = CITY_COLS.length, zones0 = CITY_ZONES.length;
    ok("place wall uses it up", exbuildPlaceAt("wall", 500, 500, 0, "wood", 1, 0xe53935) && I.have("wall", "wood", 1) === 0 && EXBUILD.pieces.length === 1);
    const col = CITY_COLS[CITY_COLS.length - 1], W = EXBUILD.pieces[0];
    ok("placed wall is solid (collider 2 x 0.4)", CITY_COLS.length === cols0 + 1 && near(col.hw, 1) && near(col.hd, 0.2), JSON.stringify(col));
    ok("wall is the colour you chose", I.live.some(Lv => Lv.rec === W && Lv.mesh.userData.body.material.color.getHex() === 0xe53935));
    exbuildPaint(W, 0x1e88e5); ok("you can repaint a wall", I.live.some(Lv => Lv.rec === W && Lv.mesh.userData.body.material.color.getHex() === 0x1e88e5));
    exbuildRotate(W); const col2 = CITY_COLS[CITY_COLS.length - 1];
    ok("rotating turns the collider", W.r === 1 && near(col2.hw, 0.2) && near(col2.hd, 1) && CITY_COLS.length === cols0 + 1);
    // ---- breaking + fixing ----
    const mh = W.hp; exbuildHitWall(W, 30);
    ok("hitting a wall damages it", W.hp === mh - 30);
    exbuildHitWall(W, 9999);
    ok("a wall can break (no longer solid)", W.hp === 0 && CITY_COLS.length === cols0 && /Fix/.test(CITY_ZONES[CITY_ZONES.length - 1].label));
    const fc = I.fixCost(W); ST.wood = 0;
    ok("cannot fix without materials", exbuildFixPiece(W) === false && W.hp === 0);
    ST.wood = fc.wood;
    ok("fixing a broken wall makes it solid again", exbuildFixPiece(W) && W.hp === mh && ST.wood === 0 && CITY_COLS.length === cols0 + 1);
    playerGroup.position.set(500, 0, 498); yaw = 0; W.r = 0; exbuildRotate(W); exbuildRotate(W); exbuildRotate(W); exbuildRotate(W);
    ok("F finds the wall in front of you", I.wallAhead() === W);
    ok("pick up puts it back in the bag", exbuildPickUp(W) && I.have("wall", "wood", 1) === 1 && CITY_COLS.length === cols0 && CITY_ZONES.length === zones0);
    exbuildPlaceAt("floor", 520, 520, 0, "stone", 1);
    ok("floor has no wall collider", CITY_COLS.length === cols0 && EXBUILD.pieces.length === 1);
    ok("stone floor is stone colour", EXBUILD.pieces[0].m === "stone" && I.live.some(Lv => Lv.rec === EXBUILD.pieces[0] && Lv.mesh.userData.body.material.color.getHex() === EXBUILD_MATS.stone.color));
    // ---- land from the Everything Stand ----
    ok("land sizes 10 to 500 in steps of 10", H.LAND_SIZES.length === 50 && H.LAND_SIZES[0] === 10 && H.LAND_SIZES[49] === 500);
    ok("10 x 10 land costs 10,000", H.landPrice(10) === 10000 && H.landPrice(20) > 10000);
    ok("Everything Stand is next to your house", Math.hypot(I.STAND.x - HOUSE_DOOR.x, I.STAND.z - HOUSE_DOOR.z) < 20 && CITY_ZONES.some(z => /Everything Stand/.test(z.label)));
    const tabs = I.standTabs(), tabIds = tabs.map(t => t.id);
    ok("stand sells everything (land, weapons, armor, cars, food, shop items...)", ["land", "weapons", "armor", "outfits", "cars", "food", "shops"].every(t => tabIds.includes(t)) && tabs.every(t => t.rows().length > 0), tabs.map(t => t.id + ":" + t.rows().length).join());
    const sip0 = sipDollars; sipDollars = 5000;
    ok("cannot buy land without enough S.I.P.", I.buyLand(10) === false && !EXBUILD.land);
    sipDollars = 30000;
    ok("buy 10 x 10 land", I.buyLand(10) && sipDollars === 20000 && EXBUILD.land.size === 10 && I.have("land") === 1 && !EXBUILD.land.placed);
    exbuildPlaceAt("land", 600, 600, 0);
    ok("place your land", EXBUILD.land.placed && EXBUILD.land.x === 600);
    sipDollars = 100000; I.buyLand(20);
    ok("buying a bigger size grows your land and keeps its place", EXBUILD.land.size === 20 && EXBUILD.land.x === 600 && I.have("land") === 1);
    sipDollars = sip0;
    playerGroup.position.set(0, 0, 15);
    ok("fly to your land", exbuildFly() && near(playerGroup.position.x, 600) && near(playerGroup.position.z, 608), playerGroup.position.x + "," + playerGroup.position.z);
    // ---- save round trip + old saves ----
    const saved = JSON.parse(JSON.stringify(EXBUILD)); const n = I.live.length;
    exbuildFix(saved);
    ok("build saves and loads", EXBUILD.pieces.length === 1 && EXBUILD.land.size === 20 && I.live.length === n && EXBUILD.pieces[0].m === "stone", I.live.length + " vs " + n);
    EXBUILD.store.brick = 77; exbuildFix(JSON.parse(JSON.stringify(EXBUILD)));
    ok("storage saves and loads", EXBUILD.store.brick === 77);
    exbuildFix({ pieces: [{ t: "wall_l", x: 1, z: 1, r: 0 }], land: { x: 5, z: 5 } });
    ok("old saves still load (old big wall = size 4)", EXBUILD.pieces[0].t === "wall" && EXBUILD.pieces[0].k === 4 && EXBUILD.land.size === 24);
    // ---- NPC fight ----
    const npc = npcs.find(x => !x.seated && !x.isDown && x.role !== "King" && x.role !== "President");
    if (npc) { const keep = { hp: npc.combatHp, max: npc.combatMaxHp }; delete npc.combatHp; playerGroup.position.set(npc.group.position.x + 1, 0, npc.group.position.z); attackNPC(npc);
      ok("NPCs have 100 HP", npc.combatMaxHp === 100, npc.combatMaxHp); ok("hit NPC gets angry and fights back", npc.angryUntil > 0);
      npc.angryUntil = 0; npc.combatHp = keep.hp; npc.combatMaxHp = keep.max; if (keep.hp === undefined) { delete npc.combatHp; delete npc.combatMaxHp; } }
    // ---- bodyguards are gone, helpers replace them ----
    ok("bodyguards are removed", bodyguards.length === 0);
    const HX = exhelpersInternals, hx_hs0 = window.exhelpers.slice(), hx_sip0 = sipDollars, hx_bank0 = bankBalance, hx_wood0 = woodCount, hx_ow0 = ownedWeapons.slice(), hx_trees0 = WOOD_TREES.slice();
    window.exhelpers = []; window.confirm = () => true; const hx_k = killers.splice(0), hx_r = rogueRobots.splice(0), hx_b = robots.splice(0); // real enemies out of the way for these tests
    sipDollars = 5000; ok("can't buy a helper without 10,000 S.I.P.", exhelperBuy() === false && exhelpers.length === 0);
    sipDollars = 25000; ok("buying a helper works", exhelperBuy() === true && exhelpers.length === 1);
    ok("a helper costs 10,000 S.I.P.", sipDollars === 15000 && HX.COST === 10000, sipDollars);
    ok("helpers start in Protect mode with 50 HP", exhelpers[0].mode === "protect" && exhelpers[0].hp === 50);
    sipDollars = 100000; for (let q = 0; q < 6; q++) exhelperBuy(); ok("you can have at most 5 helpers", exhelpers.length === HX.MAX && HX.MAX === 5);
    const hx_h1 = exhelpers[0], hx_h2 = exhelpers[1];
    exhelperMode(hx_h1.id, "hunt"); ok("a helper's job can be changed", hx_h1.mode === "hunt"); exhelperMode(hx_h1.id, "bogus"); ok("a bad job is refused", hx_h1.mode === "hunt");
    ok("a weapon you don't own is refused", exhelperWeapon(hx_h1.id, "sword") === false || ownedWeapons.includes("sword"));
    if (!ownedWeapons.includes("sword")) ownedWeapons.push("sword");
    ok("you can give a helper a weapon you own", exhelperWeapon(hx_h1.id, "sword") === true && hx_h1.weapon === "sword");
    ok("helper damage is its weapon's damage", HX.dmgFor(hx_h1, "killer") === WEAPON_DAMAGE.sword && HX.dmgFor(hx_h2, "killer") === WEAPON_DAMAGE.none);
    // hitting an enemy
    const hx_fk = { alive: true, revealed: true, hp: 100, maxHp: 100, x: 9999, z: 9999 };
    HX.hitEnemy(hx_h1, { type: "killer", ref: hx_fk }); ok("a helper hurts an enemy with its weapon", hx_fk.hp === 100 - WEAPON_DAMAGE.sword, hx_fk.hp);
    ok("hired hit-men are not attacked by helpers", (() => { const hm = { alive: true, revealed: true, hitTargetType: "robot", x: 1, z: 1 }; killers.push(hm); const r = HX.enemies().every(e => e.ref !== hm); killers.splice(killers.indexOf(hm), 1); return r; })());
    // chopping wood
    const hx_mk = () => ({ x: 5000, z: 5000, hp: 3, maxHp: 3, fallen: false, baseY: 2.5, groundY: 0, trunk: { scale: { y: 1 }, position: { y: 0 } }, canopy: { visible: true } });
    const hx_tr = hx_mk(); woodCount = 0; ok("a helper chop gives 1 wood", HX.chop(hx_h1, hx_tr) === true && woodCount === 1 && hx_tr.hp === 2);
    HX.chop(hx_h1, hx_tr); HX.chop(hx_h1, hx_tr); ok("the chop that fells a tree gives 3 wood, same as you", woodCount === 5 && hx_tr.fallen === true, woodCount);
    ok("a fallen tree can't be chopped", HX.chop(hx_h1, hx_tr) === false);
    // wood mode walks to a tree and chops it
    const hx_tw = hx_mk(); WOOD_TREES.length = 0; WOOD_TREES.push(hx_tw); hx_tw.x = playerGroup.position.x + 20; hx_tw.z = playerGroup.position.z + 20;
    exhelperMode(hx_h2.id, "wood"); exguardsTick(1 / 60); const hx_hg = hx_h2.group; ok("helpers get a body in the world", !!hx_hg && hx_hg.userData.legs.length === 2);
    hx_hg.position.set(hx_tw.x - 6, 0, hx_tw.z); woodCount = 0;
    for (let q = 0; q < 60 * 8 && woodCount < 3; q++) exguardsTick(1 / 30);
    ok("a Wood helper walks to a tree and chops it", woodCount >= 3 && hx_tw.hp <= 0, woodCount + " wood, tree hp " + hx_tw.hp);
    WOOD_TREES.length = 0; hx_trees0.forEach(t => WOOD_TREES.push(t));
    // protect: follows you and hits an enemy that comes near you
    const hx_h3 = exhelpers[2]; exhelperMode(hx_h3.id, "protect"); exguardsTick(1 / 60); hx_h3.group.position.set(playerGroup.position.x - 3, 0, playerGroup.position.z);
    const hx_fe = { alive: true, revealed: true, hp: 200, maxHp: 200, x: playerGroup.position.x + 4, z: playerGroup.position.z }; killers.push(hx_fe);
    for (let q = 0; q < 60 * 4; q++) { hx_fe.x = playerGroup.position.x + 4; hx_fe.z = playerGroup.position.z; exguardsTick(1 / 30); }
    killers.splice(killers.indexOf(hx_fe), 1); ok("a Protect helper fights an enemy near you", hx_fe.hp < 200, hx_fe.hp);
    // hunting: goes after an enemy far from you
    const hx_h4 = exhelpers[3]; hx_h4.hp = 50; hx_h4.koUntil = 0; exhelperMode(hx_h4.id, "hunt"); exguardsTick(1 / 60); hx_h4.group.position.set(playerGroup.position.x - 3, 0, playerGroup.position.z);
    const hx_fe2 = { alive: true, revealed: true, hp: 200, maxHp: 200, x: playerGroup.position.x + 40, z: playerGroup.position.z }; killers.push(hx_fe2);
    for (let q = 0; q < 60 * 8 && hx_fe2.hp >= 200; q++) exguardsTick(1 / 30);
    killers.splice(killers.indexOf(hx_fe2), 1); ok("a Hunt helper runs to an enemy and fights it", hx_fe2.hp < 200, hx_fe2.hp + " h4 dx=" + (hx_h4.group.position.x - playerGroup.position.x).toFixed(1) + " hp=" + hx_h4.hp + " mode=" + hx_h4.mode + " vis=" + hx_h4.group.visible);
    // getting hurt
    hx_h3.hp = 50; HX.hurt(hx_h3, 8); ok("enemies hurt helpers", hx_h3.hp === 42); HX.hurt(hx_h3, 500); ok("a helper at 0 HP is knocked out", hx_h3.hp === 0 && hx_h3.koUntil > performance.now());
    ok("a knocked out helper can't be hurt more", HX.hurt(hx_h3, 5) === false);
    ok("helper panel builds", (() => { const box = document.createElement("div"); exhelpersRenderPanel(box); return box.textContent.includes("Helpers") && box.querySelectorAll("select").length === exhelpers.length; })());
    exhelperDismiss(hx_h2.id); ok("you can send a helper away", exhelpers.length === 4 && !exhelpers.includes(hx_h2));
    exhelpers.forEach(h => { if (h.group) scene.remove(h.group); });
    window.exhelpers = hx_hs0; sipDollars = hx_sip0; bankBalance = hx_bank0; updateSIP(); woodCount = hx_wood0; updateWood(); ownedWeapons.length = 0; hx_ow0.forEach(x => ownedWeapons.push(x)); delete window.confirm; killers.length = 0; hx_k.forEach(x => killers.push(x)); rogueRobots.length = 0; hx_r.forEach(x => rogueRobots.push(x)); robots.length = 0; hx_b.forEach(x => robots.push(x));
    // ---- wheels + car seats ----
    const car = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 4), mat(0xff0000)); body.position.y = 0.8; car.add(body);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), mat(0x111111)); wh.rotation.z = Math.PI / 2; wh.position.set(1, 0.5, 1.4); car.add(wh);
    scene.add(car); activeCar = { group: car, def: {} };
    ok("car has seats for passengers", exguardsInternals.seatsFor(car).length === 6);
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
    woodCount = snap.wood; scrapMetal = snap.scrap; sipDollars = snap.sip; bankBalance = snap.bank; try { updateSIP(); } catch (e) { }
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
