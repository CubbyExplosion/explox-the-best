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
    ok("stand sells everything except vehicles (they are crafted)", ["land", "weapons", "armor", "outfits", "food", "shops"].every(t => tabIds.includes(t)) && !tabIds.includes("cars") && tabs.every(t => t.rows().length > 0), tabs.map(t => t.id + ":" + t.rows().length).join());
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
    if (window.exRobotCamps) exRobotCamps.paused = true;
    const hx_fe = { alive: true, revealed: true, hp: 200, maxHp: 200, x: playerGroup.position.x + 4, z: playerGroup.position.z }; killers.push(hx_fe);
    for (let q = 0; q < 60 * 4; q++) { hx_fe.x = playerGroup.position.x + 4; hx_fe.z = playerGroup.position.z; exguardsTick(1 / 30); }
    killers.splice(killers.indexOf(hx_fe), 1); ok("a Protect helper fights an enemy near you", hx_fe.hp < 200, hx_fe.hp);
    // hunting: goes after an enemy far from you
    const hx_h4 = exhelpers[3]; hx_h4.hp = 50; hx_h4.koUntil = 0; exhelperMode(hx_h4.id, "hunt"); exguardsTick(1 / 60); hx_h4.group.position.set(playerGroup.position.x - 3, 0, playerGroup.position.z);
    const hx_fe2 = { alive: true, revealed: true, hp: 200, maxHp: 200, x: playerGroup.position.x + 40, z: playerGroup.position.z }; killers.push(hx_fe2);
    for (let q = 0; q < 60 * 8 && hx_fe2.hp >= 200; q++) exguardsTick(1 / 30);
    killers.splice(killers.indexOf(hx_fe2), 1); ok("a Hunt helper runs to an enemy and fights it", hx_fe2.hp < 200, hx_fe2.hp + " h4 dx=" + (hx_h4.group.position.x - playerGroup.position.x).toFixed(1) + " hp=" + hx_h4.hp + " mode=" + hx_h4.mode + " vis=" + hx_h4.group.visible);
    // realistic movement
    const hx_h5 = exhelpers[4]; hx_h5.hp = 50; hx_h5.koUntil = 0; exhelperMode(hx_h5.id, "protect"); exguardsTick(1 / 60);
    const g5 = hx_h5.group; g5.position.set(playerGroup.position.x - 25, 0, playerGroup.position.z); g5.userData.vx = g5.userData.vz = 0;
    let x0 = g5.position.x; exguardsTick(1 / 30); const firstStep = Math.abs(g5.position.x - x0);
    for (let q = 0; q < 20; q++) exguardsTick(1 / 30); x0 = g5.position.x; exguardsTick(1 / 30); const laterStep = Math.abs(g5.position.x - x0);
    ok("helpers speed up smoothly instead of jumping to full speed", firstStep > 0 && firstStep < laterStep * 0.5, firstStep.toFixed(3) + " then " + laterStep.toFixed(3));
    ok("helpers lean forward when they run", g5.rotation.x > 0.05, g5.rotation.x.toFixed(3));
    const ga = exhelpers[0].group, gb2 = exhelpers[2].group; exhelpers[0].hp = exhelpers[2].hp = 50; exhelpers[0].koUntil = exhelpers[2].koUntil = 0;
    ga.position.set(playerGroup.position.x + 30, 0, playerGroup.position.z + 30); gb2.position.set(playerGroup.position.x + 30.1, 0, playerGroup.position.z + 30);
    exguardsTick(1 / 60); ok("helpers don't stand inside each other", Math.hypot(ga.position.x - gb2.position.x, ga.position.z - gb2.position.z) > 0.5, Math.hypot(ga.position.x - gb2.position.x, ga.position.z - gb2.position.z).toFixed(2));
    // getting hurt
    hx_h3.hp = 50; HX.hurt(hx_h3, 8); ok("enemies hurt helpers", hx_h3.hp === 42); HX.hurt(hx_h3, 500); ok("a helper at 0 HP is knocked out", hx_h3.hp === 0 && hx_h3.koUntil > performance.now());
    ok("a knocked out helper can't be hurt more", HX.hurt(hx_h3, 5) === false);
    ok("helper panel builds", (() => { const box = document.createElement("div"); exhelpersRenderPanel(box); return box.textContent.includes("Helpers") && box.querySelectorAll("select").length === exhelpers.length; })());
    exhelperDismiss(hx_h2.id); ok("you can send a helper away", exhelpers.length === 4 && !exhelpers.includes(hx_h2));
    exhelpers.forEach(h => { if (h.group) scene.remove(h.group); });
    if (window.exRobotCamps) exRobotCamps.paused = false;
    window.exhelpers = hx_hs0; sipDollars = hx_sip0; bankBalance = hx_bank0; updateSIP(); woodCount = hx_wood0; updateWood(); ownedWeapons.length = 0; hx_ow0.forEach(x => ownedWeapons.push(x)); delete window.confirm; killers.length = 0; hx_k.forEach(x => killers.push(x)); rogueRobots.length = 0; hx_r.forEach(x => rogueRobots.push(x)); robots.length = 0; hx_b.forEach(x => robots.push(x));
    // ---- harder money ----
    { const s0 = sipDollars; queueEarning(100, 0, "a test job"); ok("rewards pay half as much now", sipDollars - s0 === 50, sipDollars - s0);
      const s1 = sipDollars; queueEarning(5, 0, "watching an ad"); ok("the Watch Ad reward is still +5", sipDollars - s1 === 5, sipDollars - s1);
      const s2 = sipDollars; queueEarning(1, 0, "a test job"); ok("tiny rewards still give at least 1", sipDollars - s2 === 1, sipDollars - s2);
      sipDollars = s0; updateSIP(); }
    ok("shop prices are doubled", exHarderMoney.PRICE_MULT === 2 && WEAPONS.find(w => w.id === "bat").cost === 2 * Math.max(5, Math.round(WEAPON_DAMAGE.bat * 17 / 5) * 5) && CAR_CATALOG[0].price === 4000 && RESTAURANT_MENU[0].price === 30, WEAPONS.find(w => w.id === "bat").cost + " " + CAR_CATALOG[0].price + " " + RESTAURANT_MENU[0].price);
    ok("sell-back values are not doubled", HOUSE_FURNITURE_CATALOG[0].sellValue === 80 && HOUSE_FURNITURE_CATALOG[0].price === 160);
    ok("city shop prices are doubled", CATEGORY_PRICE_RANGE.toy_store[0] === 20 && CATEGORY_PRICE_RANGE.toy_store[1] === 80);
    if (window.exRobotCamps) {
      const RC = exRobotCamps;
      ok("killers no longer spawn", (() => { const n = killers.length; spawnKiller(); spawnKillerSupreme(); return killers.length === n; })());
      ok("rogue robots no longer chase you across the city", (() => { const n = rogueRobots.length; spawnRogueRobot(); return rogueRobots.length === n; })());
      ok("every spawner holds 20 robots", ROBOT_SPAWNERS.length > 0 && ROBOT_SPAWNERS.every(s => s.maxRobots === 20));
      ok("spawners are far from buildings", ROBOT_SPAWNERS.every(s => RC.clearance(s.x, s.z) >= RC.CLEAR));
      ok("one camp for each robot type", (() => { const l = RC.typeCampList(); return l.length === ROBOT_TYPES.length && ROBOT_TYPES.every(t => l.some(c => c.type === t.id)); })());
      ok("a type camp only spawns its own robot type", (() => {
        const i = ROBOT_SPAWNERS.findIndex(s => s.onlyType === "tank"); const s = ROBOT_SPAWNERS[i];
        const p0 = [playerGroup.position.x, playerGroup.position.z]; playerGroup.position.x = s.x + 20; playerGroup.position.z = s.z;
        for (let k = 0; k < 5; k++) trySpawnRobot(i);
        const mine = robots.filter(r => r.alive && r.spawnerIdx === i); const good = mine.length >= 5 && mine.every(r => r.type.id === "tank");
        playerGroup.position.x = p0[0]; playerGroup.position.z = p0[1]; return good; })());
      ok("a camp killer and Satan are not removed", !RC.isPlainKiller({ alive: true, campKiller: true }) && !RC.isPlainKiller({ alive: true, satanBoss: true }));
    }
    if (window.exKillerCamps) {
      const KC = exKillerCamps;
      ok("there are 5 killer bases", KC.camps.length === 5);
      ok("killer bases are away from buildings", KC.camps.every(c => exRobotCamps.clearance(c.x, c.z) >= 60));
      ok("camp killers carry guns, shoot you within 10 m and stay within 50 m of base", KC.ATTACK_R === 10 && KC.WANDER_R === 50 && KC.GUN_DROP === 0.95 && KC.OTHER_DROP === 0.10);
      const kc_p0 = [playerGroup.position.x, playerGroup.position.z], kc_hp0 = (typeof playerHealth !== "undefined") ? playerHealth : null;
      const kc_ow = ownedWeapons.slice(), kc_pw = playerWeapon, kc_el = (typeof eliteCoins !== "undefined") ? eliteCoins : null, kc_kd = killerDefeats, kc_tk = totalKills, kc_xp = window.exXP || 0, kc_lv = eliteLevel;
      const kc_c = KC.camps[0];
      playerGroup.position.x = kc_c.x; playerGroup.position.z = kc_c.z + 200;
      KC.tick(0.016);
      const kc_mine = killers.filter(k => k.alive && k.campKiller && k.camp === kc_c);
      ok("a base fills with 6 killers when you come near", kc_mine.length === 6);
      ok("a camp killer is visible and has a gun", kc_mine.length > 0 && kc_mine[0].mesh.visible && kc_mine[0].revealed);
      ok("camp killers stay near their base", (() => { for (let i = 0; i < 300; i++) KC.tick(0.1); return killers.filter(k => k.alive && k.campKiller).every(k => Math.hypot(k.x - k.camp.x, k.z - k.camp.z) <= 50.01); })());
      ok("a camp killer shoots a robot near it", (() => {
        const k = killers.find(k => k.alive && k.campKiller); if (!k) return false;
        const fake = { alive: true, x: k.x + 8, z: k.z, hp: 15, mesh: new THREE.Group(), zone: null, spawnerIdx: null };
        robots.push(fake); for (let i = 0; i < 40 && fake.alive; i++) KC.tick(0.1);
        robots.splice(robots.indexOf(fake), 1); return !fake.alive; })());
      ok("a camp killer shoots you within 10 m", (() => {
        const k = killers.find(k => k.alive && k.campKiller); if (!k) return false;
        let hit = 0; const od = window.damagePlayer; window.damagePlayer = () => { hit++; };
        playerGroup.position.x = k.x + 5; playerGroup.position.z = k.z;
        for (let i = 0; i < 30; i++) { playerGroup.position.x = k.x + 5; playerGroup.position.z = k.z; KC.tick(0.1); }
        window.damagePlayer = od; return hit > 0; })());
      ok("defeating a camp killer can drop a gun you can pick up", (() => {
        const n = KC.drops.length; const k = killers.find(k => k.alive && k.campKiller); if (!k) return false;
        const r0 = Math.random; Math.random = () => 0.01; try { defeatKiller(k); } finally { Math.random = r0; }
        const d = KC.drops.slice(n).find(dr => /^gun_/.test(dr.weaponId)); if (!d) return false;
        const id = d.weaponId; const i = ownedWeapons.indexOf(id); if (i > -1) ownedWeapons.splice(i, 1);
        KC.drops.slice(n).forEach(dr => KC.pickUp(dr)); return ownedWeapons.includes(id); })());
      killers.filter(k => k.campKiller).forEach(k => { k.alive = false; scene.remove(k.mesh); });
      KC.camps.forEach(c => c.slots.forEach(s => { s.killer = null; s.deadAt = -1e9; }));
      KC.drops.slice().forEach(dr => { try { scene.remove(dr.group); const zi = CITY_ZONES.indexOf(dr.zone); if (zi > -1) CITY_ZONES.splice(zi, 1); } catch (e) { } });
      KC.drops.length = 0;
      ownedWeapons.length = 0; kc_ow.forEach(x => ownedWeapons.push(x)); playerWeapon = kc_pw; try { updateWeaponMesh(); } catch (e) { }
      if (kc_el !== null) { eliteCoins = kc_el; try { updateElite(); } catch (e) { } }
      killerDefeats = kc_kd; totalKills = kc_tk; exXP = kc_xp; eliteLevel = kc_lv; try { saveCurrentUser(); } catch (e) { }
      playerGroup.position.x = kc_p0[0]; playerGroup.position.z = kc_p0[1];
    }
    if (window.exRobotCamps) {
      const RC = exRobotCamps;
      ok("a hired hit-man is not removed", !RC.isPlainKiller({ alive: true, hitTargetType: "robot" }) && RC.isPlainKiller({ alive: true }));
    }
    // ---- human camps ----
    if (window.exHumanCamps) {
      const HC = exHumanCamps;
      HC.placeCamps();
      ok("there are 3 human camps", HC.camps.length === HC.CAMPS, HC.camps.length);
      ok("human camps are away from buildings", HC.camps.every(c => exRobotCamps.clearance(c.x, c.z) >= 60));
      ok("human camps are away from killer bases", HC.camps.every(c => !window.exKillerCamps || exKillerCamps.camps.every(k => Math.hypot(k.x - c.x, k.z - c.z) >= 200)));
      ok("every human camp has a campfire to rest at", HC.camps.every(c => CITY_ZONES.includes(c.zone) && /campfire/i.test(c.zone.label)));
      const c0 = HC.camps[0];
      if (c0) {
        const pp = playerGroup.position.clone(), hp = playerHealth;
        playerGroup.position.set(c0.x, 0, c0.z + 8);
        HC.tick(0.016);
        ok("people live in the camp when you come near", c0.people.length === HC.VILLAGERS + HC.GUARDS, c0.people.length);
        ok("two of them are guards", c0.people.filter(h => h.guard).length === HC.GUARDS);
        for (let i = 0; i < 300; i++) HC.tick(0.05);
        ok("villagers stay inside the camp", c0.people.filter(h => !h.guard).every(h => Math.hypot(h.x - c0.x, h.z - c0.z) <= 13));
        const g = c0.people.find(h => h.guard);
        const fake = { alive: true, x: g.x + 5, z: g.z, hp: 15, mesh: new THREE.Group(), zone: null, col: null };
        robots.push(fake);
        g.timer = 5; HC.tick(0.016);
        ok("a guard shoots a robot that comes near", !fake.alive);
        const fi = robots.indexOf(fake); if (fi > -1) robots.splice(fi, 1);
        playerHealth = 10; c0.lastRest = -1e9; HC.rest(c0);
        ok("resting at the campfire heals you fully", playerHealth === playerMaxHealth);
        playerHealth = 10; HC.rest(c0);
        ok("you have to wait before resting again", playerHealth === 10);
        playerHealth = hp; updateHealthBar(); c0.lastRest = -1e9;
        playerGroup.position.copy(pp);
      }
    }
    // ---- XP levels ----
    if (window.exXPLevels) {
      const XL = exXPLevels;
      const want = [50, 100, 150, 200, 250, 300, 350, 400, 500, 600, 700, 900, 1100, 1300, 1500, 1700, 1900, 2100, 2300, 2500];
      ok("XP needed per level matches the list", want.every((v, i) => XL.xpNeeded(i) === v), want.map((v, i) => XL.xpNeeded(i)).join(","));
      const sv = { lvl: eliteLevel, xp: exXP, el: eliteCoins, hp: playerHealth, mh: playerMaxHealth, open: window.exupOpen, notif: window.showNotif };
      window.exupOpen = () => {};
      eliteLevel = 0; exXP = 0;
      XL.addXP(49);
      ok("49 XP is not enough for a level", eliteLevel === 0 && exXP === 49);
      XL.addXP(1);
      ok("50 XP levels you up from 0 to 1", eliteLevel === 1 && exXP === 0);
      XL.addXP(100 + 150 + 30);
      ok("extra XP carries over through several levels", eliteLevel === 3 && exXP === 30, eliteLevel + "/" + exXP);
      eliteCoins = 1e9; levelUpElite(); levelUpEliteMax();
      ok("Elite Coins no longer buy levels", eliteLevel === 3 && eliteCoins === 1e9);
      ok("there is an XP bar", !!document.getElementById("xpBarFill"));
      const fakeR = { alive: true, type: ROBOT_TYPES.find(t => t.id === "tank"), x: 9999, z: 9999, mesh: new THREE.Group(), zone: {}, col: null, rewardRange: [1, 1], eliteReward: 0 };
      const sip0 = sipDollars, rk0 = lifetimeRobotKills;
      exXP = 0; eliteLevel = 3;
      try { defeatRobot(fakeR); } catch (e) { }
      ok("beating a tank gives 25 XP", exXP === 25, exXP);
      exXP = 0; eliteLevel = 3;
      try { defeatNPC({ role: "Royal Guard", name: "Test Guard", group: new THREE.Group() }); } catch (e) { }
      ok("beating a person with no XP gives 15 XP", exXP === 15, exXP);
      exXP = 0;
      const rich = { role: "Royal Guard", name: "Test Guard 2", group: new THREE.Group(), xp: 80 };
      try { defeatNPC(rich); } catch (e) { }
      ok("beating a person gives you their XP", exXP === 80 && rich.xp === 0, exXP);
      ok("a killer with no XP gives 15, one with 60 XP gives 60", XL.xpFrom({}) === 15 && XL.xpFrom({ xp: 60 }) === 60);
      sipDollars = sip0; updateSIP();
      sipDollars = sip0; lifetimeRobotKills = rk0; updateSIP();
      eliteLevel = sv.lvl; exXP = sv.xp; eliteCoins = sv.el; updateElite();
      playerMaxHealth = sv.mh; playerHealth = sv.hp; updateHealthBar();
      window.exupOpen = sv.open; XL.updateXPBar();
    }
    // ---- smart NPCs ----
    if (window.exSmartNpcs) {
      const SN = exSmartNpcs;
      const civ = npcs.find(n => !SN.isFighter(n) && !n.isDown && n.job);
      if (civ) {
        const pp = playerGroup.position.clone(), hp = playerHealth, wl = typeof wantedLevel !== "undefined" ? wantedLevel : 0;
        const dp = window.damagePlayer; window.damagePlayer = () => {};
        const gp = civ.group.position.clone();
        playerGroup.position.set(gp.x + 1, 0, gp.z);
        civ.combatHp = 55; civ.combatMaxHp = 100;
        const gw = window.getWeaponDamage; window.getWeaponDamage = () => 10;
        attackNPC(civ);
        ok("a hurt person runs away instead of fighting", civ.fleeUntil > performance.now() && !civ.angryUntil);
        const d0 = Math.hypot(civ.group.position.x - playerGroup.position.x, civ.group.position.z - playerGroup.position.z);
        for (let i = 0; i < 20; i++) exupNpcAngry(civ, 0.1, 0);
        const d1 = Math.hypot(civ.group.position.x - playerGroup.position.x, civ.group.position.z - playerGroup.position.z);
        ok("they run away from you", d1 > d0 + 8, d0.toFixed(1) + " -> " + d1.toFixed(1));
        civ.fleeUntil = 0; civ.combatHp = undefined; civ._saidRun = false; civ.group.position.copy(gp);
        ok("officers still fight", SN.isFighter({ role: "Officer" }) && !SN.isFighter({ role: "Baker" }));
        if (window.exXPLevels) {
          window.damagePlayer = dp; const hp2 = playerHealth, x0 = civ.xp || 0;
          const pip = window.isPlayerInMenu; window.isPlayerInMenu = () => false;
          const sp2 = playerGroup.position.clone(); playerGroup.position.set(5000, 0, 5000);
          playerHealth = 50; damagePlayer(5, civ.name);
          playerGroup.position.copy(sp2);
          ok("a person earns XP when they hit you", (civ.xp || 0) === x0 + exXPLevels.NPC_HIT_XP, civ.xp);
          civ.xp = x0; playerHealth = hp2; window.isPlayerInMenu = pip; window.damagePlayer = () => {};
        }
        // trespassing
        const owner = npcs.find(n => n.home && !n.isDown && !friends.includes(n.name));
        if (owner) {
          const og = owner.group.position.clone();
          owner.angryUntil = 0; owner.fleeUntil = 0;
          playerGroup.position.set(owner.home.x, 0, owner.home.z);
          owner.group.position.set(owner.home.x + 5, 0, owner.home.z);
          SN.tick();
          ok("the owner warns you first", !owner.angryUntil);
          const realNow = performance.now; const t0 = realNow.call(performance);
          performance.now = () => t0 + 4000;
          try { SN.tick(); } finally { performance.now = realNow; }
          ok("then attacks if you stay in their yard", owner.angryUntil > t0);
          owner.angryUntil = 0; owner.combatHp = undefined; owner.group.position.copy(og);
          if (typeof wantedLevel !== "undefined") wantedLevel = wl;
        }
        window.getWeaponDamage = gw; window.damagePlayer = dp;
        playerGroup.position.copy(pp); playerHealth = hp; updateHealthBar();
      }
    }
    // ---- every being has XP, a level and a tag ----
    if (window.exBeingStats) {
      const BS = exBeingStats;
      ok("level from XP: 0 XP = Lv 0, 50 = Lv 1, 300 = Lv 3", BS.levelOf(0) === 0 && BS.levelOf(50) === 1 && BS.levelOf(300) === 3 && BS.levelOf(299) === 2);
      BS.ensureXP();
      ok("every person has XP", npcs.every(n => typeof n.xp === "number"));
      ok("every robot has XP", robots.every(r => typeof r.xp === "number"));
      ok("every killer has XP", killers.every(k => typeof k.xp === "number"));
      const n0 = npcs.find(n => !n.isDown && n.group && n.group.parent);
      if (n0) {
        const pp = playerGroup.position.clone();
        playerGroup.position.set(n0.group.position.x + 3, 0, n0.group.position.z);
        BS.tick(1);
        const tag = n0.group.userData.statTag;
        ok("a person near you shows a level / XP / health tag", !!tag && tag.sp.visible && tag.key.split("|").length === 4, tag && tag.key);
        playerGroup.position.set(n0.group.position.x + 500, 0, n0.group.position.z);
        BS.tick(1);
        ok("the tag hides when you walk away", !tag || !tag.sp.visible);
        playerGroup.position.copy(pp); BS.tick(1);
      }
      window.exRemoteStats = window.exRemoteStats || {};
      const fakeMesh = new THREE.Group(); scene.add(fakeMesh); fakeMesh.position.copy(playerGroup.position);
      remotePlayers["__testPlayer"] = { mesh: fakeMesh, inCar: false };
      exRemoteStats["__testPlayer"] = { hp: 70, maxHp: 100, xp: 120, level: 2 };
      BS.tick(1);
      ok("real players show their level, XP and health too", fakeMesh.userData.statTag && fakeMesh.userData.statTag.key === "2|120|70|100", fakeMesh.userData.statTag && fakeMesh.userData.statTag.key);
      delete remotePlayers["__testPlayer"]; delete exRemoteStats["__testPlayer"]; scene.remove(fakeMesh);
    }
    // ---- safe zone ----
    if (window.exSafeZone) {
      const Z = exSafeZone, pp = playerGroup.position.clone(), hp = playerHealth;
      const pim = window.isPlayerInMenu; window.isPlayerInMenu = () => false;
      playerGroup.position.set(Z.SZ.x + 5, 0, Z.SZ.z);
      ok("the start area is a safe zone", Z.playerSafe());
      playerHealth = 50; damagePlayer(20, "Test");
      ok("nobody can hurt you in the safe zone", playerHealth === 50, playerHealth);
      const civ = npcs.find(n => !n.isDown && n.group);
      const hp0 = civ && civ.combatHp;
      if (civ) { attackNPC(civ); ok("you can't fight in the safe zone", civ.combatHp === hp0); }
      const fr = { alive: true, x: Z.SZ.x + 3, z: Z.SZ.z, mesh: new THREE.Group(), zone: null };
      robots.push(fr); Z.tick();
      ok("robots get pushed out of the safe zone", Math.hypot(fr.x - Z.SZ.x, fr.z - Z.SZ.z) > Z.SZ.r);
      robots.splice(robots.indexOf(fr), 1);
      playerGroup.position.set(Z.SZ.x + 200, 0, Z.SZ.z);
      ok("outside the zone you are not safe", !Z.playerSafe());
      playerHealth = 50; damagePlayer(20, "Test");
      ok("outside the zone you can get hurt", playerHealth < 50, playerHealth);
      window.isPlayerInMenu = pim; playerHealth = hp; updateHealthBar(); playerGroup.position.copy(pp); Z.tick();
    }
    // ---- blocking ----
    if (window.exBlock) {
      const B = exBlock, pp = playerGroup.position.clone(), hp = playerHealth, pim = window.isPlayerInMenu, ic = inCar, ps = playerSeated;
      window.isPlayerInMenu = () => false; inCar = false; playerSeated = false;
      playerGroup.position.set(5000, 0, 5000);
      const r1 = B.blockedAmount(40, 1, 100);
      ok("a normal block stops 75% of a hit", r1.through === 10 && r1.used === 30, JSON.stringify(r1));
      ok("a perfect block stops all of it", B.blockedAmount(40, 0.1, 100).through === 0);
      const r3 = B.blockedAmount(40, 1, 10);
      ok("a weak guard breaks and lets more through", r3.broke && r3.through === 30, JSON.stringify(r3));
      B.stopBlock(); B.st.guard = B.GUARD_MAX; B.st.brokenUntil = 0;
      playerHealth = 100; damagePlayer(40, "Test"); const lost0 = 100 - playerHealth;
      B.startBlock(); B.st.since = performance.now() / 1000 - 1;
      ok("holding block means you are blocking", B.blocking());
      playerHealth = 100; damagePlayer(40, "Test"); const lost1 = 100 - playerHealth;
      ok("blocking takes much less damage", lost1 < lost0 && lost1 <= Math.ceil(lost0 / 4) + 1, lost0 + " vs " + lost1);
      ok("blocking uses up the guard bar", B.st.guard === B.GUARD_MAX - 30, B.st.guard);
      playerHealth = 100; damagePlayer(10, "starving");
      ok("starving can't be blocked", playerHealth < 100, playerHealth);
      const w0 = B.SLOW; ok("you walk slower while blocking", exupWeightMult() <= w0 + 1e-9, exupWeightMult());
      let swung = false; const tsw = window.triggerSwing, tcs = window.tryCombatSwing;
      window.triggerSwing = () => { swung = true; }; window.tryCombatSwing = () => { swung = true; return true; };
      tryFightKey(); ok("you can't attack while blocking", !swung);
      B.stopBlock(); tryFightKey(); ok("you can attack again after letting go", swung);
      window.triggerSwing = tsw; window.tryCombatSwing = tcs;
      B.startBlock(); B.st.since = 0; B.st.guard = 5; playerHealth = 100; damagePlayer(40, "Test");
      ok("guard breaks when it runs out", B.st.brokenUntil > performance.now() / 1000 && !B.blocking());
      B.stopBlock(); B.st.guard = B.GUARD_MAX; B.st.brokenUntil = 0; B.tick(0.016);
      ok("phones get a BLOCK button", !!document.getElementById("mobileBlockBtn"));
      window.isPlayerInMenu = pim; inCar = ic; playerSeated = ps; playerHealth = hp; updateHealthBar(); playerGroup.position.copy(pp);
    }
    // ---- no growing up ----
    { const pt = playTimeSeconds; playTimeSeconds = 0; tickGrowth(0.016);
      ok("no growing up: you are always full size", playerGroup.scale.x === 1, playerGroup.scale.x);
      ok("no growing up: the size label is gone", document.getElementById("growthHud").style.display === "none");
      playTimeSeconds = pt; }
    // ---- touch screen ----
    if (window.exTouch) {
      const T = exTouch, ic = inCar; inCar = false; T.update();
      ok("phones get a FIGHT button", !!T.fightBtn && T.fightBtn.style.display === "flex", T.fightBtn && T.fightBtn.style.display);
      let hit = false; const tfk = window.tryFightKey; window.tryFightKey = () => { hit = true; };
      T.fightBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
      ok("the FIGHT button fights", hit); window.tryFightKey = tfk;
      const X = exbuildInternals, pp = playerGroup.position.clone();
      playerGroup.position.set(4000, 0, 4000);
      X.give("wall", "wood", 1); X.startPlace("wall", "wood", 1);
      window.dispatchEvent(new TouchEvent("touchstart", { bubbles: true })); T.update();
      ok("build mode shows ROTATE / PLACE / CANCEL on touch", T.placing() && T.bar.style.display === "flex", T.bar.style.display);
      ok("the FIGHT button hides while placing", T.fightBtn.style.display === "none");
      const before = X.have("wall", "wood", 1);
      renderer.domElement.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }));
      ok("dragging a finger to look around doesn't place the wall", T.placing() && X.have("wall", "wood", 1) === before);
      document.getElementById("mobileBuildRotate").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
      ok("ROTATE keeps placing", T.placing());
      document.getElementById("mobileBuildCancel").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
      T.update(); ok("CANCEL stops placing", !T.placing() && T.bar.style.display === "none");
      const tc = document.querySelector("#mobileControls > div:not(#joyBase)");
      const small = [...document.querySelectorAll("#mobileControls > div")].filter(d => d.id !== "joyBase" && d.id !== "mobileFightBtn" && d.id !== "mobileBlockBtn").length;
      ok("phone controls exist", !!tc && small >= 6, small);
      playerGroup.position.copy(pp); inCar = ic;
    }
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
