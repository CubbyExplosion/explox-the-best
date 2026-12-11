// Explox: money is harder to get (2026-12-10).
// His ask: "make money harder to get".
// Almost every S.I.P. reward in the game (jobs, chopping/selling, fights, quests, contracts, the obby...)
// goes through queueEarning() (game-customization.js). This cuts all of them to half.
// Not changed: the Watch Ad reward (its button says +5), Elite Coins, and moving your own money
// around (bank, safe, ATM, loans), because that isn't new money.
(function () {
  "use strict";
  const EARN_RATE = 0.5;
  const KEEP = /watching an ad/i;
  function install() {
    if (typeof queueEarning !== "function" || queueEarning._harder) return;
    const orig = queueEarning;
    const wrapped = function (sip, elite, source) {
      sip = +sip || 0;
      if (sip > 0 && !KEEP.test(source || "")) sip = Math.max(1, Math.floor(sip * EARN_RATE));
      return orig.call(this, sip, elite, source);
    };
    wrapped._harder = true; wrapped._orig = orig;
    window.queueEarning = wrapped;
  }
  install();
  setTimeout(install, 0);

  // ---- "make everything more expensive" (2026-12-10): shop prices x2 ----
  // Doubles the S.I.P. price of everything sold from the game's catalogs: weapons, armor, outfits, cars,
  // stores, store furniture, house furniture, computers, gaming gear, restaurant food, black market,
  // building S.I.P. costs and every city shop (toy store, bakery, ...).
  // Not changed: things he set a price for himself (helpers 10,000, land 10,000 per 10 x 10),
  // real-money packages, and sell-back values (so you can't buy low and sell high).
  const PRICE_MULT = 2;
  let priced = false;
  function raisePrices() {
    if (priced) return; priced = true;
    try { if (typeof buildWeaponLevels === "function") buildWeaponLevels(); } catch (e) { } // weapon prices are worked out once; do that first
    const lists = [];
    const add = (get) => { try { const a = get(); if (Array.isArray(a)) lists.push(a); } catch (e) { } };
    add(() => WEAPONS); add(() => ARMOR); add(() => OUTFITS); add(() => CAR_CATALOG); add(() => STORE_CATALOG);
    add(() => FURNITURE_CATALOG); add(() => COMPUTER_CATALOG); add(() => HOUSE_FURNITURE_CATALOG); add(() => SIB_SHOP_ITEMS);
    add(() => RESTAURANT_MENU); add(() => BLACK_MARKET_ITEMS); add(() => BUILD_CATALOG);
    lists.forEach(arr => arr.forEach(it => {
      if (!it || typeof it !== "object") return;
      ["cost", "price", "sip"].forEach(k => { if (typeof it[k] === "number" && it[k] > 0) it[k] = Math.round(it[k] * PRICE_MULT); });
    }));
    try { Object.keys(CATEGORY_PRICE_RANGE).forEach(k => { const r = CATEGORY_PRICE_RANGE[k]; if (Array.isArray(r)) { r[0] = Math.round(r[0] * PRICE_MULT); r[1] = Math.round(r[1] * PRICE_MULT); } }); } catch (e) { }
  }
  raisePrices();

  window.exHarderMoney = { EARN_RATE, PRICE_MULT, install, raisePrices };
})();
