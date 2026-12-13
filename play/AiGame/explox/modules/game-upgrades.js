// Explox: level-up upgrade menu + NPCs that fight you.
// His ask: "make explox npcs have each 100 hp and can attack u and u can attack back.
// each level u can choose from these upgrades in a menu: 1 strength 5 more dmg,
// (later: every item has a weight, the bag holds 100, upgrade +5)
// 2 speed +5 more speed, 3 regeneration more health regeneration. remove the stronger stuff"
// So: no more automatic +HP/+damage per Robot Level. Each level gives one upgrade point instead.
(function () {
  "use strict";
  // saved with the account (game-core.js saves window.EXUP as exUp)
  window.EXUP = window.EXUP || { str: 0, spd: 0, reg: 0, bag: 0 };
  const used = () => EXUP.str + EXUP.spd + EXUP.reg + EXUP.bag;
  const pending = () => Math.max(0, (typeof eliteLevel === "number" && isFinite(eliteLevel) ? Math.min(eliteLevel, 100000) : 0) - used());
  window.exupFix = function (d) { const o = d && typeof d === "object" ? d : {}; window.EXUP = { str: +o.str || 0, spd: +o.spd || 0, reg: +o.reg || 0, bag: +o.bag || 0 }; exupUpdate(); };
  window.exupSpeedBonus = () => EXUP.spd * 5;

  // ----- the bag: everything you carry has a weight. Max 100, +5 per "Bigger Bag" upgrade -----
  const HEAVY = /(^|\s)(bed|sofa|chair|desk|bookshelf|dresser|table|tank|chest|ottoman|nightstand)(\s|$)|mountain bike|floor lamp|campfire/i;
  const itemWeight = it => (it && HEAVY.test(it.name || "")) ? 5 : 1;
  window.exupBagMax = () => 100 + EXUP.bag * 5;
  window.exupBagWeight = function () {
    let w = (+woodCount || 0) + (+scrapMetal || 0);
    let parts = null;
    try { parts = new Set(MATERIALS.map(m => m.id)); } catch (e) {}
    // crafting materials weigh nothing: a vehicle needs more than a thousand of them
    try { for (const k in playerInventory) { if (parts && parts.has(k)) continue; const it = playerInventory[k]; w += itemWeight(it) * (+it.qty || 1); } } catch (e) {}
    return isFinite(w) ? w : 1e9;
  };
  // true (and a message) when adding `add` more weight would go over the max
  window.exupBagFull = function (add) {
    if (exupBagWeight() + (add || 1) <= exupBagMax()) return false;
    if (typeof showNotif === "function") showNotif("Your bag is full! " + Math.round(exupBagWeight()) + " / " + exupBagMax() + " weight. Use or sell some things, or pick the Bigger Bag upgrade.");
    return true;
  };
  // too heavy = you walk at half speed
  window.exupWeightMult = () => exupBagWeight() > exupBagMax() ? 0.5 : 1;
  // buying checks the bag first, so you never pay for something that does not fit
  const _buy = window.buyItem;
  if (typeof _buy === "function") window.buyItem = function (name, cost) {
    const w = HEAVY.test(name || "") ? 5 : 1;
    if (exupBagWeight() + w > exupBagMax()) { exupBagFull(w); return; }
    return _buy(name, cost);
  };

  // ----- remove the automatic "you get stronger every level" -----
  window.computePlayerMaxHealth = function () { return 100; };
  window.playerLevelDamageMult = function () { return 1; };

  // strength: +5 damage per point (added before the other buffs)
  window.applyDamageBuffs = function (base) {
    let dmg = base + EXUP.str * 5;
    if (activeAddOns.includes('berserker')) dmg *= 1.5;
    if (warCryEndTime) { if (clock.getElapsedTime() < warCryEndTime) dmg *= 2; else warCryEndTime = 0; }
    if (gymBuffEndTime) { if (clock.getElapsedTime() < gymBuffEndTime) dmg *= 1.15; else gymBuffEndTime = 0; }
    if (activeAddOns.includes('luckycrits') && Math.random() < 0.2) dmg *= 2;
    dmg *= punchChargeMult;
    return Math.round(dmg);
  };
  // regeneration: base 1.5 HP a second, +2 HP a second per point
  window.tickHealth = function (dt) {
    if (playerHealth > 0 && playerHealth < playerMaxHealth) {
      const regenMult = activeAddOns.includes('fastheal') ? 3 : 1;
      playerHealth = Math.min(playerMaxHealth, playerHealth + dt * (1.5 * regenMult + EXUP.reg * 2));
      updateHealthBar();
    }
  };

  // ----- NPCs fight back: once you hit one it chases you and keeps attacking -----
  window.exupNpcAngry = function (npc, dt, ni) {
    if (!npc.angryUntil) return false;
    const now = performance.now();
    if (npc.isDown || now > npc.angryUntil || playerHealth <= 0) { npc.angryUntil = 0; return false; }
    const g = npc.group.position, p = playerGroup.position, dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz);
    if (d > 40) { npc.angryUntil = 0; return false; }
    npc.group.rotation.y = Math.atan2(dx, dz);
    if (d > 1.6) {
      const sp = 5.2 * dt; g.x += dx / d * sp; g.z += dz / d * sp;
      const sw = Math.sin(now / 90 + ni) * 0.45;
      npc.group.children.forEach((c, ci) => { if (ci === 4) c.rotation.x = -sw; if (ci === 5) c.rotation.x = sw; if (ci === 2) c.rotation.x = sw; if (ci === 3) c.rotation.x = -sw; });
    } else if (now - (npc.lastPunch || 0) > 1300) {
      npc.lastPunch = now;
      const arm = npc.group.children[2]; if (arm) arm.rotation.x = -1.4;
      damagePlayer(5 + Math.floor(Math.random() * 6), npc.name);
    }
    if (npc.tag) npc.tag.lookAt(camera.position);
    return true;
  };

  // ----- the upgrade menu -----
  const css = document.createElement("style");
  css.textContent = "#exup{position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;background:rgba(5,8,20,.72);font-family:system-ui,sans-serif}" +
    "#exup .bx{background:#14203a;border:3px solid #ffd54f;border-radius:16px;padding:18px 20px;max-width:560px;width:92%;color:#fff;text-align:center}" +
    "#exup h2{margin:0 0 4px;color:#ffd54f;letter-spacing:2px}#exup p{margin:4px 0 12px;color:#bcd}" +
    "#exup .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}" +
    "#exup button.up{flex:1;min-width:140px;background:#1f3560;color:#fff;border:2px solid #4a7ad0;border-radius:12px;padding:12px 8px;font-size:16px;font-weight:700;cursor:pointer}" +
    "#exup button.up:hover{border-color:#ffd54f;background:#284777}#exup button.up small{display:block;font-weight:400;color:#bcd;font-size:13px;margin-top:4px}" +
    "#exup .cl{margin-top:12px;background:none;border:1px solid #567;color:#bcd;border-radius:8px;padding:6px 14px;cursor:pointer}" +
    "#exupbag{position:fixed;left:12px;bottom:84px;z-index:9999;background:rgba(10,16,34,.8);color:#fff;border:1px solid #4a7ad0;border-radius:14px;padding:5px 11px;font:700 13px system-ui,sans-serif;pointer-events:none}#exupbag.full{border-color:#ff6a5a;color:#ffb3a8}" +
    "#exupbtn{position:fixed;left:12px;bottom:120px;z-index:9999;display:none;background:#ffd54f;color:#14203a;border:none;border-radius:20px;padding:8px 14px;font-weight:800;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.4)}";
  document.head.appendChild(css);
  const ov = document.createElement("div"); ov.id = "exup";
  ov.innerHTML = '<div class="bx"><h2>LEVEL UP!</h2><p id="exup-t"></p><div class="row">' +
    '<button class="up" data-k="str">1. Strength<small>+5 damage on every hit</small><small id="exup-str"></small></button>' +
    '<button class="up" data-k="spd">2. Speed<small>+5 running speed</small><small id="exup-spd"></small></button>' +
    '<button class="up" data-k="reg">3. Regeneration<small>+2 health back every second</small><small id="exup-reg"></small></button>' +
    '<button class="up" data-k="bag">4. Bigger Bag<small>+5 max weight</small><small id="exup-bag"></small></button>' +
    '</div><button class="cl" id="exup-x">Later</button></div>';
  const btn = document.createElement("button"); btn.id = "exupbtn";
  const bagEl = document.createElement("div"); bagEl.id = "exupbag";
  function mount() { if (!document.body) return setTimeout(mount, 200); document.body.appendChild(ov); document.body.appendChild(btn); document.body.appendChild(bagEl); exupUpdate(); }
  let open = false;
  mount();
  function exupUpdate() {
    const n = pending();
    btn.style.display = n > 0 && !open ? "block" : "none"; btn.textContent = "Upgrades to pick: " + n;
    const bw = Math.round(exupBagWeight()), bm = exupBagMax(); bagEl.textContent = "Bag: " + bw + " / " + bm + (bw > bm ? " (too heavy, slow!)" : ""); bagEl.className = bw >= bm ? "full" : ""; const inGame = typeof currentUser !== "undefined" && !!currentUser; bagEl.style.display = inGame ? "block" : "none"; if (!inGame) btn.style.display = "none";
    const t = document.getElementById("exup-t"); if (!t) return;
    t.textContent = "Pick an upgrade. You have " + n + " to pick.";
    document.getElementById("exup-str").textContent = "Now: +" + EXUP.str * 5 + " damage";
    document.getElementById("exup-spd").textContent = "Now: +" + EXUP.spd * 5 + " speed";
    document.getElementById("exup-reg").textContent = "Now: +" + EXUP.reg * 2 + " HP a second";
    document.getElementById("exup-bag").textContent = "Now: " + exupBagMax() + " max";
    if (open && n <= 0) closeMenu();
  }
  window.exupUpdate = exupUpdate;
  function openMenu() { if (pending() <= 0) return; open = true; ov.style.display = "flex"; exupUpdate(); }
  function closeMenu() { open = false; ov.style.display = "none"; exupUpdate(); }
  window.exupOpen = openMenu;
  function pick(k) {
    if (pending() <= 0 || !(k in EXUP)) return;
    EXUP[k]++;
    if (typeof showNotif === "function") showNotif(k === "str" ? "Strength up! +" + EXUP.str * 5 + " damage" : k === "spd" ? "Speed up! +" + EXUP.spd * 5 + " speed" : k === "bag" ? "Bigger bag! You can carry " + exupBagMax() + " weight" : "Regeneration up! +" + EXUP.reg * 2 + " HP a second");
    if (typeof saveCurrentUser === "function") saveCurrentUser();
    exupUpdate();
  }
  ov.addEventListener("click", e => { const b = e.target.closest("button.up"); if (b) pick(b.dataset.k); else if (e.target.id === "exup-x" || e.target === ov) closeMenu(); });
  btn.addEventListener("click", openMenu);
  window.addEventListener("keydown", e => { if (!open) return; if (e.key === "1") pick("str"); else if (e.key === "2") pick("spd"); else if (e.key === "3") pick("reg"); else if (e.key === "4") pick("bag"); else if (e.key === "Escape") closeMenu(); else return; e.preventDefault(); e.stopPropagation(); }, true);
  setInterval(exupUpdate, 1000);

  // his ask: "remove bladder too" - the bladder meter no longer drains and is hidden
  window.tickBladder = function () { try { bladder = 100; } catch (e) {} };
  window.updateBladderHud = function () { const h = document.getElementById("bladderHud"); if (h) h.style.display = "none"; };
})();
