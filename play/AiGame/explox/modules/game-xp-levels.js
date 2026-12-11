// XP levels: you level up by earning XP from fights and quests, not by spending Elite Coins.
// XP needed per level: 50, 100, 150 ... 400, 500, 600, 700, 900, 1100 ... 2100, then +200 each level.
// Loads after game-human-camps.js.
(function () {
  "use strict";
  const XP_STEPS = [50, 100, 150, 200, 250, 300, 350, 400, 500, 600, 700, 900, 1100, 1300, 1500, 1700, 1900, 2100];
  const AFTER_STEP = 200; // after 2100 each level needs 200 more than the one before
  const ROBOT_XP = { scout: 10, drone: 10, guard: 15, spider: 15, tank: 25, elite: 40 };
  const XP = { rogue: 20, quest: 40, boss: 150 };

  if (typeof window.exXP !== "number") window.exXP = 0;

  // XP to go from `level` to `level + 1` (Robot Level starts at 0)
  function xpNeeded(level) {
    if (!isFinite(level) || level < 0) return Infinity;
    if (level < XP_STEPS.length) return XP_STEPS[level];
    return XP_STEPS[XP_STEPS.length - 1] + (level - XP_STEPS.length + 1) * AFTER_STEP;
  }

  function addXP(n, why) {
    n = Math.round(+n || 0); if (n <= 0) return 0;
    if (typeof eliteLevel === "undefined" || !isFinite(eliteLevel)) return 0;
    window.exXP += n;
    let gained = 0;
    while (window.exXP >= xpNeeded(eliteLevel + gained)) { window.exXP -= xpNeeded(eliteLevel + gained); gained++; }
    if (gained) {
      eliteLevel += gained;
      try { applyPlayerMaxHealthChange(); } catch (e) { }
      try { updateElite(); } catch (e) { }
      showNotif(`LEVEL UP! You are now Level ${eliteLevel}. Pick an upgrade: Strength, Speed or Regeneration.`);
      try { if (window.exupOpen) exupOpen(); } catch (e) { }
      try { sfx.buy(); } catch (e) { }
      try { renderQuestsPanel(); } catch (e) { }
    }
    lastLevel = eliteLevel; lastXP = window.exXP;
    updateXPBar(why ? `+${n} XP (${why})` : `+${n} XP`);
    try { saveCurrentUser(); } catch (e) { }
    return gained;
  }

  // ---------- XP bar under the health bar ----------
  let bar, fill, text, flashT = 0;
  function mountBar() {
    const hud = document.getElementById("healthHud");
    if (!hud) return setTimeout(mountBar, 300);
    if (document.getElementById("xpBarBg")) return;
    const wrap = document.createElement("div");
    wrap.style.cssText = "margin-top:5px";
    wrap.innerHTML = '<div id="xpBarBg" style="height:7px;background:rgba(255,255,255,.15);border-radius:4px;overflow:hidden">' +
      '<div id="xpBarFill" style="height:100%;width:0;background:linear-gradient(90deg,#7a2aff,#cc66ff);transition:width .3s"></div></div>' +
      '<div id="xpText" style="font-size:11px;color:#d9b3ff;margin-top:2px"></div>';
    hud.appendChild(wrap);
    bar = wrap; fill = document.getElementById("xpBarFill"); text = document.getElementById("xpText");
    updateXPBar();
  }
  function updateXPBar(flash) {
    if (!fill || typeof eliteLevel === "undefined") return;
    const need = xpNeeded(eliteLevel);
    fill.style.width = Math.max(0, Math.min(100, window.exXP / need * 100)) + "%";
    const base = `Level ${eliteLevel} - ${Math.floor(window.exXP)}/${need} XP`;
    if (flash) {
      text.textContent = `${base}   ${flash}`;
      clearTimeout(flashT); flashT = setTimeout(() => { flashT = 0; updateXPBar(); }, 2000);
    } else if (!flashT) text.textContent = base;
  }
  mountBar();

  // ---------- where XP comes from ----------
  function wrap(name, fn) {
    const orig = window[name];
    if (typeof orig !== "function") return;
    window[name] = function () { return fn.call(this, orig, arguments); };
  }
  wrap("defeatRobot", function (orig, args) {
    const r = args[0], was = r && r.alive;
    const out = orig.apply(this, args);
    if (was && r.alive === false) addXP(r.xp > 0 ? Math.round(r.xp) : (ROBOT_XP[r.type && r.type.id] || 10), r.type ? r.type.name : "Robot");
    return out;
  });
  wrap("defeatRogueRobot", function (orig, args) {
    const r = args[0], was = r && r.alive;
    const out = orig.apply(this, args);
    if (was && r.alive === false) addXP(XP.rogue, "Rogue robot");
    return out;
  });
  wrap("defeatKiller", function (orig, args) {
    const k = args[0], was = k && k.alive, got = xpFrom(k);
    const out = orig.apply(this, args);
    if (was && k.alive === false) addXP(got, "Killer");
    return out;
  });
  // beating a person or killer gives you THEIR XP (they earn it by fighting); no XP = 15
  const NO_XP_REWARD = 15;
  function xpFrom(o) { return o && o.xp > 0 ? Math.round(o.xp) : NO_XP_REWARD; }
  wrap("defeatNPC", function (orig, args) {
    const npc = args[0], got = xpFrom(npc);
    const out = orig.apply(this, args);
    addXP(got, npc && npc.name ? npc.name : "Fight");
    if (npc) npc.xp = 0; // they lose their XP when they get beaten
    return out;
  });
  wrap("claimQuest", function (orig, args) {
    const before = typeof totalQuestsCompleted !== "undefined" ? totalQuestsCompleted : 0;
    const out = orig.apply(this, args);
    if (typeof totalQuestsCompleted !== "undefined" && totalQuestsCompleted > before) addXP(XP.quest, "Quest");
    return out;
  });
  wrap("awardBossDefeat", function (orig, args) {
    const out = orig.apply(this, args);
    addXP(XP.boss, "Boss");
    return out;
  });

  // people earn XP by fighting: +5 XP each time they hit you, +50 if they knock you out
  const NPC_HIT_XP = 5, NPC_KO_XP = 50;
  wrap("damagePlayer", function (orig, args) {
    const before = typeof playerHealth !== "undefined" ? playerHealth : 0;
    const out = orig.apply(this, args);
    try {
      const label = args[1];
      if (label && typeof npcs !== "undefined" && playerHealth < before) {
        const npc = npcs.find(n => n.name === label);
        if (npc) npc.xp = (npc.xp || 0) + NPC_HIT_XP + (playerHealth <= 0 ? NPC_KO_XP : 0);
      }
    } catch (e) { }
    return out;
  });

  // ---------- Elite Coins no longer buy levels ----------
  const NO_ELITE = "Levels now come from XP. Beat robots and killers and finish quests to earn XP.";
  window.levelUpElite = function () { showNotif(NO_ELITE); };
  window.levelUpEliteMax = function () { showNotif(NO_ELITE); };
  wrap("renderQuestsPanel", function (orig, args) {
    const out = orig.apply(this, args);
    const line = document.getElementById("questsLevelLine");
    if (line) {
      const need = xpNeeded(eliteLevel);
      line.innerHTML = `Level <b>${eliteLevel}</b><br>XP: ${Math.floor(window.exXP).toLocaleString()} / ${need.toLocaleString()}` +
        `<br><span style="color:#aaa;font-size:10px">${(need - Math.floor(window.exXP)).toLocaleString()} XP to Level ${eliteLevel + 1}</span>`;
    }
    ["questsLevelUpBtn", "questsUpgradeMaxBtn"].forEach(id => { const b = document.getElementById(id); if (b) b.style.display = "none"; });
    return out;
  });

  // keep the bar right when an account loads or the level changes some other way
  let lastLevel = null, lastXP = null;
  const prevTick = window.exguardsTick;
  window.exguardsTick = function (dt) {
    if (prevTick) { try { prevTick.apply(this, arguments); } catch (e) { console.error(e); } }
    try {
      if (typeof eliteLevel !== "undefined" && (eliteLevel !== lastLevel || window.exXP !== lastXP)) {
        lastLevel = eliteLevel; lastXP = window.exXP; updateXPBar();
      }
    } catch (e) { console.error("xp levels", e); }
  };

  window.exXPLevels = { xpNeeded, addXP, updateXPBar, xpFrom, XP_STEPS, ROBOT_XP, XP, NO_XP_REWARD, NPC_HIT_XP, NPC_KO_XP };
})();
