// Blocking: hold Z (or the shield button on a phone) to put up your guard.
// - a normal block stops 75% of a hit
// - a perfect block (you raised the guard less than 0.35 s before the hit) stops all of it
// - blocking uses up your Guard bar; if it runs out your guard breaks for 3 seconds
// - the Guard bar fills back up when you are not blocking
// - while blocking you walk at half speed and can't attack
// Starving and sickness can't be blocked.
(function () {
  "use strict";
  const BLOCK_CUT = 0.75, PERFECT_S = 0.35, GUARD_MAX = 100, GUARD_REGEN = 20, BREAK_S = 3, SLOW = 0.5;
  const UNBLOCKABLE = /starv|sickness/i;
  const st = { held: false, since: 0, guard: GUARD_MAX, brokenUntil: 0 };
  let shield = null, hud = null, hudFill = null, hudText = null, lastNoAttack = 0;

  const now = () => performance.now() / 1000;
  const say = m => { if (typeof showNotif === "function") showNotif(m); };
  function typing() { const ae = document.activeElement; return !!(ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA")); }
  function canBlock() {
    try { if (inCar || playerSeated) return false; } catch (e) { }
    try { if (playerHealth <= 0) return false; } catch (e) { }
    return true;
  }
  function blocking() { return st.held && st.guard > 0 && canBlock() && now() >= st.brokenUntil; }

  function startBlock() {
    if (st.held) return;
    st.held = true; st.since = now();
    if (now() < st.brokenUntil) say("Your guard is broken. Wait a moment.");
  }
  function stopBlock() { st.held = false; }

  // ---------- the hit itself ----------
  // returns how much damage gets through (pure, unit tested)
  function blockedAmount(amount, heldFor, guard) {
    if (heldFor <= PERFECT_S) return { through: 0, used: Math.round(amount * 0.25), perfect: true };
    const stopped = Math.round(amount * BLOCK_CUT);
    if (stopped >= guard) return { through: amount - guard, used: guard, perfect: false, broke: true };
    return { through: amount - stopped, used: stopped, perfect: false };
  }

  function wrap(name, fn) {
    const orig = window[name];
    if (typeof orig !== "function") return;
    window[name] = function () { return fn.call(this, orig, arguments); };
  }

  wrap("damagePlayer", function (orig, args) {
    const amount = +args[0] || 0, label = args[1] || "";
    if (window.exSafeZone && exSafeZone.playerSafe()) return orig.apply(this, args);
    if (!blocking() || amount <= 0 || !label || UNBLOCKABLE.test(label)) return orig.apply(this, args);
    try { if (playerHealth <= 0 || (typeof isPlayerInMenu === "function" && isPlayerInMenu())) return orig.apply(this, args); } catch (e) { }
    const r = blockedAmount(amount, now() - st.since, st.guard);
    st.guard = Math.max(0, st.guard - r.used);
    try { if (sfx && sfx.hit) sfx.hit(); } catch (e) { }
    flashShield(r.perfect);
    if (r.broke || st.guard <= 0) {
      st.guard = 0; st.brokenUntil = now() + BREAK_S;
      say("Your guard broke! You can't block for " + BREAK_S + " seconds.");
    }
    if (r.through <= 0) { say(r.perfect ? "Perfect block! No damage." : "Blocked!"); return; }
    if (!r.broke) say("Blocked " + (amount - r.through) + " damage.");
    const a = Array.prototype.slice.call(args); a[0] = r.through;
    return orig.apply(this, a);
  });

  // ---------- you can't attack while your shield is up ----------
  function noAttack() {
    const t = now();
    if (t - lastNoAttack > 1.5) { lastNoAttack = t; say("Let go of block to attack."); }
  }
  ["tryFightKey", "tryFireGun", "throwCombatGrenade", "attackNPC", "fightRobot", "fightKiller", "fightKillerSupreme"].forEach(n =>
    wrap(n, function (orig, args) {
      if (blocking()) { noAttack(); return; }
      return orig.apply(this, args);
    }));

  // ---------- walk slower while blocking ----------
  const prevWeight = window.exupWeightMult;
  window.exupWeightMult = function () {
    const base = typeof prevWeight === "function" ? prevWeight() : 1;
    return blocking() ? base * SLOW : base;
  };

  // ---------- controls ----------
  window.addEventListener("keydown", e => { if (e.code === "KeyZ" && !e.repeat && !typing()) startBlock(); });
  window.addEventListener("keyup", e => { if (e.code === "KeyZ") stopBlock(); });
  window.addEventListener("blur", stopBlock);
  function addPhoneButton() {
    const mc = document.getElementById("mobileControls");
    if (!mc || document.getElementById("mobileBlockBtn")) return;
    const b = document.createElement("div");
    b.id = "mobileBlockBtn"; b.textContent = "BLOCK";
    b.style.cssText = "position:fixed;right:170px;bottom:104px;width:58px;height:58px;border-radius:50%;background:rgba(0,0,0,0.5);" +
      "border:2px solid rgba(110,180,255,0.8);color:#fff;font-weight:bold;font-size:11px;display:flex;align-items:center;justify-content:center;" +
      "z-index:15;touch-action:none;user-select:none;-webkit-user-select:none;pointer-events:auto;box-shadow:0 2px 8px rgba(0,0,0,0.4);";
    let held = false;
    b.addEventListener("pointerdown", e => { e.preventDefault(); held = true; startBlock(); b.style.background = "rgba(60,130,230,0.65)"; });
    const up = () => { if (held) { held = false; stopBlock(); b.style.background = "rgba(0,0,0,0.5)"; } };
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    mc.appendChild(b);
  }

  // ---------- the shield you see ----------
  // It pops open, its rings spin, it pulses, it kicks back and ripples when something hits it, shatters
  // if your guard breaks, and your arms come up to hold it.
  let raise = 0, kick = 0, wasBroken = false, fx = [];
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
  function buildShield() {
    if (shield || typeof scene === "undefined" || typeof THREE === "undefined") return;
    shield = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.85, 6), glow(0x1673ff, 0.4));
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.9, 6), glow(0x0a4fd6, 0.95));
    const arcs = new THREE.Group(), inner = new THREE.Group();
    for (let n = 0; n < 4; n++) arcs.add(new THREE.Mesh(new THREE.RingGeometry(0.98, 1.08, 12, 1, n * Math.PI / 2, 0.9), glow(0x00b7ff, 0.95)));
    for (let n = 0; n < 3; n++) inner.add(new THREE.Mesh(new THREE.RingGeometry(0.4, 0.48, 12, 1, n * Math.PI * 2 / 3, 1.3), glow(0x0a63ff, 0.85)));
    shield.add(face, rim, arcs, inner);
    shield.userData = { face, rim, arcs, inner };
    shield.visible = false;
    scene.add(shield);
  }
  function ripple(color) {
    if (!shield) return;
    const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 6), glow(color, 0.95));
    m.position.copy(shield.position); m.rotation.copy(shield.rotation); scene.add(m);
    fx.push({ m, life: 0.35, max: 0.35, grow: 4 });
  }
  function sparks(color, count, size) {
    if (!shield) return;
    for (let n = 0; n < count; n++) {
      const m = new THREE.Mesh(new THREE.TetrahedronGeometry(size), glow(color, 1));
      m.position.copy(shield.position);
      fx.push({ m, life: 0.55, max: 0.55, v: new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 5 - 1, (Math.random() - 0.5) * 7) });
      scene.add(m);
    }
  }
  let flashUntil = 0, flashPerfect = false;
  function flashShield(perfect) {
    flashUntil = now() + 0.18; flashPerfect = perfect; kick = 1;
    ripple(perfect ? 0xffb300 : 0x00b7ff); sparks(perfect ? 0xffb300 : 0x1673ff, perfect ? 16 : 8, 0.09);
  }
  function tickFx(dt) {
    for (let n = fx.length - 1; n >= 0; n--) {
      const o = fx[n]; o.life -= dt;
      const left = Math.max(0, o.life / o.max);
      o.m.material.opacity = left;
      if (o.grow) o.m.scale.setScalar(1 + (1 - left) * o.grow * 0.4);
      else { o.v.y -= 14 * dt; o.m.position.addScaledVector(o.v, dt); o.m.rotation.x += dt * 12; o.m.rotation.y += dt * 9; }
      if (o.life <= 0) { scene.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); fx.splice(n, 1); }
    }
  }
  function animateShield(on, t, dt) {
    if (!shield) return;
    const before = raise;
    raise = on ? Math.min(1, raise + dt / 0.18) : Math.max(0, raise - dt / 0.12);
    kick = Math.max(0, kick - dt * 6);
    if (on && before === 0) ripple(0x1673ff);                                   // whoosh as it opens
    shield.visible = raise > 0;
    if (typeof playerGroup !== "undefined" && playerGroup && raise > 0) {
      const y = typeof yaw === "number" ? yaw : 0, p = playerGroup.position, u = shield.userData;
      const dist = 0.9 - kick * 0.35, shake = Math.sin(t * 90) * kick * 0.08;    // a hit shoves it back and shakes it
      shield.position.set(p.x + Math.sin(y) * dist + shake, p.y + 1.5 + shake, p.z + Math.cos(y) * dist);
      shield.rotation.set(0, y, 0);
      const c = raise - 1, pop = 1 + 2.7 * c * c * c + 1.7 * c * c;              // overshoots a little, then settles
      shield.scale.setScalar(Math.max(0.01, pop) * (1 + Math.sin(t * 6) * 0.035));
      u.arcs.rotation.z = t * 2.2; u.inner.rotation.z = -t * 3.5;
      const f = u.face.material;
      if (t < flashUntil) { f.color.setHex(flashPerfect ? 0xffe066 : 0xffffff); f.opacity = 0.7; }
      else { f.color.setHex(st.guard < 30 ? 0xffb020 : 0x1673ff); f.opacity = 0.36 + Math.sin(t * 6) * 0.09; }
    }
    poseArms(before);
  }
  // runs after the walk/punch poses each frame, so the guard stance wins while the shield is up
  function poseArms(before) {
    if (typeof player === "undefined" || !player) return;
    const l = player.leftShoulderBone, r = player.rightShoulderBone;
    if (!l || !r) return;
    if (raise > 0) {
      const mix = (a, b) => a + (b - a) * raise, jolt = kick * 0.35;
      l.rotation.x = mix(l.rotation.x, -1.45 + jolt); r.rotation.x = mix(r.rotation.x, -1.45 + jolt);
      l.rotation.z = 0.55 * raise; r.rotation.z = -0.55 * raise;                  // forearms cross in front
    } else if (before > 0) { l.rotation.z = 0; r.rotation.z = 0; l.rotation.x = 0; r.rotation.x = 0; }
  }

  function buildHud() {
    if (hud) return;
    hud = document.createElement("div");
    hud.id = "blockHud";
    hud.style.cssText = "position:fixed;left:50%;bottom:118px;transform:translateX(-50%);width:180px;padding:4px 8px;border-radius:8px;" +
      "background:rgba(0,0,0,0.55);color:#fff;font:bold 12px system-ui,sans-serif;text-align:center;z-index:14;pointer-events:none;display:none;";
    hudText = document.createElement("div"); hudText.textContent = "BLOCKING";
    const bar = document.createElement("div");
    bar.style.cssText = "height:7px;margin-top:3px;border-radius:4px;background:rgba(255,255,255,0.2);overflow:hidden;";
    hudFill = document.createElement("div");
    hudFill.style.cssText = "height:100%;width:100%;background:#4da3ff;";
    bar.appendChild(hudFill); hud.appendChild(hudText); hud.appendChild(bar);
    document.body.appendChild(hud);
  }

  // ---------- every frame ----------
  function tick(dt) {
    dt = Math.min(0.1, +dt || 0);
    buildShield(); buildHud(); addPhoneButton();
    const on = blocking(), t = now();
    if (!on && t >= st.brokenUntil) st.guard = Math.min(GUARD_MAX, st.guard + GUARD_REGEN * dt);
    animateShield(on, t, dt); tickFx(dt);
    const isBroken = t < st.brokenUntil;
    if (isBroken && !wasBroken) sparks(0xff5a6e, 26, 0.16);                       // the shield shatters
    wasBroken = isBroken;
    if (hud) {
      const broken = t < st.brokenUntil;
      const show = on || broken || st.guard < GUARD_MAX - 0.5;
      hud.style.display = show ? "block" : "none";
      if (show) {
        hudText.textContent = broken ? "GUARD BROKEN" : on ? "BLOCKING" : "GUARD";
        hudFill.style.width = Math.round(st.guard / GUARD_MAX * 100) + "%";
        hudFill.style.background = broken ? "#e94560" : st.guard < 30 ? "#ffb020" : "#4da3ff";
      }
    }
  }
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try { tick(dt); } catch (e) { console.error("block", e); }
  };

  window.exBlock = { st, blocking, blockedAmount, startBlock, stopBlock, tick, BLOCK_CUT, PERFECT_S, GUARD_MAX, BREAK_S, SLOW };
})();
