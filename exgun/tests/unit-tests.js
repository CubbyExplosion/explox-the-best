// EXGUN unit tests (no log in needed). Open the page, then in the console:
//   fetch("tests/unit-tests.js").then(r => r.text()).then(t => (0, eval)(t)); runExgunTests();
window.runExgunTests = function () {
  const results = [];
  const ok = (name, cond, info) => results.push({ name, pass: !!cond, info: info === undefined ? "" : String(info) });
  try {
    ok("set up for phone screens", !!document.querySelector('meta[name="viewport"]'));
    ok("finger-sized buttons on touch screens", !!document.getElementById("touch-friendly"));
    ok("touch joystick and FIRE button", !!document.getElementById("joyBase") && !!document.getElementById("fireBtn"));
    ok("there are weapons", WEAPON_CATALOG.length > 10, WEAPON_CATALOG.length);
    ok("weapon ids are all different", new Set(WEAPON_CATALOG.map(w => w.id)).size === WEAPON_CATALOG.length);
    ok("every weapon can be found by its id", WEAPON_CATALOG.every(w => weaponById(w.id) && weaponById(w.id).id === w.id));
    ok("tougher enemies hit harder", enemyDamage(3, 0) > enemyDamage(1, 0));
    ok("later maps hit harder", enemyDamage(2, 5) > enemyDamage(2, 0));
    ok("head shots do the most damage", R_ZONE_MUL.head > R_ZONE_MUL.chest && R_ZONE_MUL.chest > R_ZONE_MUL.arms);
    ok("no sideways scrolling", document.documentElement.scrollWidth <= innerWidth + 1);
  } catch (e) { ok("tests crashed", false, e && e.stack || e); }
  const fails = results.filter(r => !r.pass);
  return { passed: results.length - fails.length, total: results.length, fails };
};
