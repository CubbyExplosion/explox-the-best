// game-vehicle-craft.js - vehicles can only be crafted, out of materials.
//  - the cheapest vehicle needs 10 different materials, the best one needs 56
//  - at least 20 of every material (more for the better vehicles)
//  - materials don't weigh anything in your bag (game-upgrades.js), or nobody could ever carry them
//  - every material can be found: Mystery Crates at the Dump hold the ones nothing else gives
(function () {
  "use strict";
  const KINDS = [10, 14, 18, 24, 32, 44, 56];   // one step for each vehicle, cheapest first
  const MIN_EACH = 20;

  window.vehicleCraftCost = function (def) {
    const order = CAR_CATALOG.slice().sort((a, b) => a.price - b.price);
    const tier = Math.max(0, order.findIndex(c => c.id === def.id));
    const rng = craftRng(craftHash("vehicle:" + def.id)), pool = MATERIALS.slice(), mats = {};
    const kinds = KINDS[Math.min(tier, KINDS.length - 1)];
    while (Object.keys(mats).length < kinds && pool.length) {
      const m = pool.splice(Math.floor(rng() * pool.length), 1)[0];
      mats[m.id] = MIN_EACH + Math.floor(rng() * (tier * 2 + 1));
    }
    return { wood: 0, scrap: 0, mats, elite: def.priceElite || 0 };
  };

  // the list in the Car Shop: short line first, tap it to see every material and how many you have
  window.vehicleRecipeHtml = function (def) {
    const cost = vehicleCraftCost(def), rows = Object.entries(cost.mats);
    let ready = 0;
    const list = rows.map(([id, need]) => {
      const m = MATERIALS.find(x => x.id === id), have = playerInventory[id] ? playerInventory[id].qty : 0;
      if (have >= need) ready++;
      return '<div style="color:' + (have >= need ? "#7CFC00" : "#bbb") + '">' + m.emoji + " " + m.name + ": " + Math.min(have, need) + " / " + need + "</div>";
    }).join("");
    return '<details style="margin:4px 0;font-size:11px;color:#8ac9ff;"><summary style="cursor:pointer;">Needs ' + rows.length + " materials" +
      (cost.elite ? " + " + cost.elite + " Elite" : "") + " (" + ready + " ready)</summary>" +
      '<div style="max-height:150px;overflow:auto;text-align:left;">' + list + "</div></details>";
  };

  // materials that no junk or robot gave you go into Mystery Crates that show up at the Dump
  function addCrates() {
    if (typeof DUMP_ITEMS === "undefined" || typeof MATERIALS === "undefined" || DUMP_ITEMS.some(i => /^mystery_crate/.test(i.id))) return;
    const found = new Set();
    DUMP_ITEMS.forEach(i => i.yields.forEach(y => found.add(y)));
    const missing = MATERIALS.filter(m => !found.has(m.id)).map(m => m.id);
    for (let n = 0; n * 6 < missing.length; n++) {
      DUMP_ITEMS.push({ id: "mystery_crate_" + (n + 1), name: "Mystery Crate " + (n + 1), emoji: "📦", yields: missing.slice(n * 6, n * 6 + 6) });
    }
  }
  addCrates();
})();
