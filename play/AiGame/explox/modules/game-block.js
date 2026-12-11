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
  function buildShield() {
    if (shield || typeof scene === "undefined" || typeof THREE === "undefined") return;
    shield = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.85, 32),
      new THREE.MeshBasicMaterial({ color: 0x4da3ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.9, 32),
      new THREE.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    shield.add(face); shield.add(rim);
    shield.userData.face = face;
    shield.visible = false;
    scene.add(shield);
  }
  let flashUntil = 0, flashPerfect = false;
  function flashShield(perfect) { flashUntil = now() + 0.18; flashPerfect = perfect; }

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
    if (shield) {
      shield.visible = on;
      if (on && typeof playerGroup !== "undefined" && playerGroup) {
        const y = typeof yaw === "number" ? yaw : 0, p = playerGroup.position;
        shield.position.set(p.x + Math.sin(y) * 0.9, p.y + 1.5, p.z + Math.cos(y) * 0.9);
        shield.rotation.set(0, y, 0);
        const f = shield.userData.face.material;
        if (t < flashUntil) { f.color.setHex(flashPerfect ? 0xffe066 : 0xffffff); f.opacity = 0.7; }
        else { f.color.setHex(0x4da3ff); f.opacity = 0.35; }
      }
    }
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
