// Cooking Chaos - Restaurant Life. Levels 1-200. Everything is saved in this browser.
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const money = n => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const MAXLV = 200, SHIFT = 75, KEY = "cookingchaos-save";

  // ---------- data ----------
  const ING = { flour: ["flour", "Flour", 1], tomato: ["tomato", "Tomato", 1], cheese: ["cheese", "Cheese", 2], basil: ["basil", "Basil", 1], pasta: ["pasta", "Pasta", 2], meat: ["meat", "Meat", 4], egg: ["egg", "Eggs", 1], milk: ["milk", "Milk", 1], sugar: ["sugar", "Sugar", 1], butter: ["butter", "Butter", 2], rice: ["rice", "Rice", 1], fish: ["fish", "Fish", 4], seaweed: ["seaweed", "Seaweed", 1], soy: ["soy", "Soy sauce", 1], chicken: ["chicken", "Chicken", 3], beans: ["beans", "Beans", 1], tortilla: ["tortilla", "Tortillas", 1], avocado: ["avocado", "Avocado", 2], chili: ["chili", "Chili", 1], corn: ["corn", "Corn", 1], potato: ["potato", "Potatoes", 1], bread: ["bread", "Bread", 1], lettuce: ["lettuce", "Lettuce", 1], onion: ["onion", "Onion", 1], garlic: ["garlic", "Garlic", 1], curry: ["curry", "Curry spice", 2], lamb: ["lamb", "Lamb", 5], noodles: ["noodles", "Noodles", 2], pork: ["pork", "Pork", 3], shrimp: ["shrimp", "Shrimp", 5], mushroom: ["mushroom", "Mushrooms", 2], truffle: ["truffle", "Truffle", 8], chocolate: ["chocolate", "Chocolate", 3], cream: ["cream", "Cream", 2], apple: ["apple", "Apples", 1], vanilla: ["vanilla", "Vanilla", 3], wine: ["wine", "Cooking wine", 4], lobster: ["lobster", "Lobster", 9], salmon: ["salmon", "Salmon", 5], tofu: ["tofu", "Tofu", 2], ginger: ["ginger", "Ginger", 1], coconut: ["coconut", "Coconut", 2], mango: ["mango", "Mango", 2], lemon: ["lemon", "Lemon", 1], honey: ["honey", "Honey", 2], nuts: ["nuts", "Nuts", 2], saffron: ["saffron", "Saffron", 9], caviar: ["caviar", "Caviar", 10], yogurt: ["yogurt", "Yogurt", 2], peas: ["peas", "Peas", 1], carrot: ["carrot", "Carrots", 1], pepper: ["pepper", "Peppers", 1] };
  const CUIS = {
    italian: ["Italian", "italian", "Margherita Pizza|flour,tomato,cheese;Spaghetti|pasta,tomato,basil;Garlic Bread|bread,garlic,butter;Lasagna|pasta,meat,cheese,tomato;Mushroom Risotto|rice,mushroom,cheese,butter;Chicken Parmesan|chicken,cheese,tomato,flour;Tiramisu|cream,egg,sugar,chocolate;Seafood Linguine|pasta,shrimp,garlic,wine;Truffle Pasta|pasta,truffle,butter,cheese;Osso Buco|meat,wine,carrot,onion;Lobster Ravioli|flour,lobster,cream,egg;Golden Saffron Risotto|rice,saffron,wine,butter"],
    mexican: ["Mexican", "mexican", "Tacos|tortilla,meat,onion;Nachos|corn,cheese,beans;Quesadilla|tortilla,cheese,chicken;Guacamole Bowl|avocado,lemon,onion,chili;Burrito|tortilla,rice,beans,meat;Enchiladas|tortilla,chicken,cheese,chili;Fish Tacos|tortilla,fish,lettuce,lemon;Churros|flour,sugar,chocolate,egg;Pozole|corn,pork,chili,onion;Shrimp Fajitas|shrimp,pepper,onion,tortilla;Mole Poblano|chicken,chocolate,chili,nuts;Lobster Tacos|tortilla,lobster,avocado,butter"],
    japanese: ["Japanese", "japanese", "Onigiri|rice,seaweed;Miso Soup|tofu,seaweed,soy;Veggie Roll|rice,seaweed,carrot;Ramen|noodles,pork,egg,soy;Chicken Teriyaki|chicken,soy,ginger,rice;Tempura|shrimp,flour,egg;Salmon Sushi|rice,salmon,seaweed,soy;Katsu Curry|pork,curry,rice,flour;Mochi|rice,sugar,honey;Wagyu Steak|meat,soy,garlic,wine;Sashimi Platter|salmon,fish,ginger,soy;Lobster Omakase|lobster,caviar,rice,seaweed"],
    american: ["American", "american", "French Fries|potato,butter;Hot Dog|bread,pork,onion;Cheeseburger|bread,meat,cheese,lettuce;Fried Chicken|chicken,flour,egg,butter;Mac and Cheese|pasta,cheese,milk,butter;Pancakes|flour,egg,milk,butter;BBQ Ribs|pork,sugar,garlic,onion;Milkshake|milk,cream,sugar,chocolate;Apple Pie|apple,flour,butter,sugar;Steak Dinner|meat,potato,butter,garlic;Lobster Roll|lobster,bread,butter,lemon;Golden Truffle Burger|meat,cheese,truffle,bread"],
    indian: ["Indian", "indian", "Samosa|potato,peas,flour;Naan|flour,butter,yogurt;Dal|beans,onion,curry;Butter Chicken|chicken,butter,tomato,curry;Veg Curry|potato,carrot,peas,curry;Biryani|rice,chicken,curry,yogurt;Paneer Masala|cheese,tomato,curry,cream;Lamb Rogan Josh|lamb,tomato,curry,onion;Mango Lassi|mango,yogurt,sugar;Prawn Masala|shrimp,curry,coconut,tomato;Tandoori Feast|chicken,lamb,yogurt,curry;Royal Saffron Biryani|rice,lamb,saffron,nuts"],
    chinese: ["Chinese", "chinese", "Fried Rice|rice,egg,peas;Egg Roll|flour,lettuce,pork;Wonton Soup|flour,pork,ginger;Chow Mein|noodles,chicken,carrot;Sweet and Sour Pork|pork,pepper,sugar,tomato;Kung Pao Chicken|chicken,nuts,chili,soy;Dumplings|flour,pork,ginger,soy;Mapo Tofu|tofu,chili,pork,garlic;Peking Duck|chicken,honey,soy,flour;Dim Sum Tower|shrimp,flour,pork,mushroom;Imperial Noodles|noodles,lobster,ginger,soy;Golden Banquet|lobster,caviar,saffron,honey"],
    french: ["French", "french", "Baguette|flour,butter;Onion Soup|onion,cheese,bread,butter;Crepes|flour,egg,milk,sugar;Quiche|egg,cream,cheese,flour;Ratatouille|mushroom,pepper,onion,garlic;Croissant|flour,butter,milk,sugar;Coq au Vin|chicken,wine,mushroom,onion;Beef Bourguignon|meat,wine,carrot,onion;Creme Brulee|cream,egg,sugar,vanilla;Salmon en Croute|salmon,flour,butter,lemon;Truffle Toast|truffle,butter,wine,bread;Caviar Tasting|caviar,cream,bread,lemon"],
    bakery: ["Sweet Bakery", "bakery", "Cookie|flour,sugar,butter;Muffin|flour,egg,milk,sugar;Donut|flour,sugar,milk;Cupcake|flour,sugar,cream,vanilla;Brownie|chocolate,flour,egg,butter;Cheesecake|cheese,cream,sugar,egg;Apple Tart|apple,flour,butter,honey;Ice Cream Sundae|cream,chocolate,nuts,sugar;Macarons|nuts,sugar,egg,cream;Wedding Cake|flour,cream,sugar,vanilla,egg;Chocolate Fountain|chocolate,cream,vanilla,honey;Golden Dessert Tower|chocolate,honey,nuts,saffron"]
  };
  const MODS = ["Spicy", "Cheesy", "Crispy", "Golden", "Smoky", "Garden", "Sweet", "Zesty", "Creamy", "Herby", "Grilled", "Baked", "Stuffed", "Double", "Giant", "Mini", "Royal", "Grand", "Deluxe", "Chef's", "Secret", "Family", "Festival", "Midnight", "Sunrise", "Lucky", "Rainbow", "Champion", "Legend", "Imperial", "Mighty", "Dream", "Ultimate", "Cosmic"];
  const DISHES = {}, BYCU = {}, POOL = {}; // every cuisine has 400 dishes: 2 new ones at every level from 1 to 200
  Object.keys(CUIS).forEach(cu => {
    const base = CUIS[cu][2].split(";").map(s => { const [n, il] = s.split("|"); return { n, ings: il.split(",") }; }), pool = [...new Set(base.flatMap(b => b.ings))]; POOL[cu] = pool; BYCU[cu] = [];
    for (let k = 0; k < 400; k++) {
      const t = Math.floor(k / 12), b = k % 12, bs = base[b], ings = bs.ings.slice(); const lvl = 1 + Math.floor(k / 2);
      if (t > 0) { for (let n = 0; n < (t > 10 ? 2 : 1); n++) { const x = pool[(t * 5 + b * 3 + n * 7) % pool.length]; if (!ings.includes(x)) ings.push(x); } }
      const cost = ings.reduce((s, q) => s + ING[q][2], 0), d = { id: cu + k, cu, name: t > 0 ? MODS[(t - 1) % MODS.length] + " " + bs.n + (t > MODS.length ? " II" : "") : bs.n, lvl, ings, price: Math.round(cost * 2.6 * (1 + lvl / 45) + 3) };
      DISHES[d.id] = d; BYCU[cu].push(d);
    }
  });
  const dishesOf = cu => BYCU[cu];
  const ROLES = { chef: ["chef", "chef", "Cooks orders by itself - faster each level"], waiter: ["waiter", "waiter", "Customers wait longer and tip more"], cashier: ["cashier", "cashier", "Everything sells for more"], cleaner: ["cleaner", "cleaner", "Happy customers raise your reputation"], manager: ["manager", "manager", "More XP from every customer"] };
  const NAMES = ["Alex", "Sam", "Jo", "Max", "Kai", "Lee", "Robin", "Taylor", "Jamie", "Riley", "Charlie", "Morgan", "Sky", "Dani", "Nico", "Ari", "Bo", "Rue", "Finn", "Zoe", "Ivy", "Leo", "Mia", "Noah", "Eli", "Uma"];
  const HOMES = [["Sofa bed", 0, 0], ["Small studio", 800, 25], ["Apartment", 5000, 60], ["Townhouse", 25000, 150], ["Big house", 100000, 400], ["Villa", 500000, 1200], ["Mansion", 2500000, 4000], ["Castle", 20000000, 15000]];
  const CARS = [["Walking", 0], ["Bike", 150], ["Scooter", 1200], ["Car", 12000], ["Sports car", 120000], ["Helicopter", 2000000]];
  const ACTS = [
    ["sleep", "Sleep", "Rest well: lots of energy", s => 0, s => { s.energy = Math.min(100, s.energy + 40 + home(s) * 8); s.mood = Math.min(100, s.mood + 5); }],
    ["meal", "Eat a good meal", "+10 energy, +10 mood", s => 10 + s.level, s => { s.energy = Math.min(100, s.energy + 10); s.mood = Math.min(100, s.mood + 10); }],
    ["game", "Game night", "+22 mood", s => 20 + s.level * 2, s => { s.mood = Math.min(100, s.mood + 22); }],
    ["friends", "Visit friends", "+25 mood, -5 energy", s => 30 + s.level * 3, s => { s.mood = Math.min(100, s.mood + 25); s.energy = Math.max(0, s.energy - 5); }],
    ["study", "Study cooking", "Bonus XP, -15 energy", s => 0, s => { s.energy = Math.max(0, s.energy - 15); addXp(s, Math.round(needXp(s.level) / 20)); }]
  ];
  const home = s => s.home, needXp = n => Math.round(50 * (5 + 0.3 * n)); // about 50 customers (10+ minutes of cooking) per level

  // ---------- state ----------
  let S = null, shift = null, tab = "service", toastT = 0;
  function fresh(name, cu) { const s = { name, cu, cash: 400, level: 1, xp: 0, rep: 50, day: 1, ings: {}, mult: {}, menu: [], staff: [], seats: 4, kitchen: 0, decor: 0, home: 0, car: 0, energy: 100, mood: 70, phase: "prep", slots: 3, cands: [], last: null, bills: null, tot: { served: 0, earned: 0 }, uid: 1 };
    POOL[cu].forEach(k => s.ings[k] = 0); dishesOf(cu).slice(0, 2).forEach(d => { d.ings.forEach(k => s.ings[k] += 8); }); s.menu = [cu + 0, cu + 1]; newDay(s); return s; }
  function newDay(s) { Object.keys(s.ings).forEach(k => s.mult[k] = rnd(.8, 1.25)); s.cands = []; for (let i = 0; i < 3; i++) { const lv = 1 + Math.floor(Math.random() * (1 + s.level / 12)); s.cands.push({ id: "c" + s.day + "_" + i, role: pick(Object.keys(ROLES)), name: pick(NAMES), lvl: lv }); } }
  const save = () => { try { if (S) localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const maxMenu = s => Math.min(40, 3 + Math.floor(s.level / 5)), maxStaff = s => Math.min(25, 2 + Math.floor(s.level / 8));
  const ingCost = (s, k) => Math.max(1, Math.ceil(ING[k][2] * (s.mult[k] || 1) * (1 + s.level / 80)));
  const eff = (s, role) => s.staff.filter(x => x.role === role).reduce((t, x) => t + x.lvl, 0);
  const salary = x => 10 + x.lvl * 6, hireCost = (s, x) => 100 + x.lvl * 150 + s.level * 20, trainCost = x => Math.round(150 * Math.pow(x.lvl, 1.5));

  function addXp(s, n) { if (s.level >= MAXLV) return; s.xp += n; let up = 0; while (s.level < MAXLV && s.xp >= needXp(s.level)) { s.xp -= needXp(s.level); s.level++; up++; s.cash += s.level * 25; } if (up) { const nd = dishesOf(s.cu).filter(d => d.lvl <= s.level && d.lvl > s.level - up); toast("LEVEL " + s.level + "! Bonus " + money(up * s.level * 25) + (nd.length ? " - new dish: " + nd.map(d => d.name).join(", ") : "")); if (s.level >= MAXLV) s.xp = 0; } }
  function toast(t) { const e = $("toast"); e.textContent = t; e.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(() => e.style.display = "none", 3500); }

  // ---------- shift ----------
  function startShift() {
    if (!S.menu.length) return toast("Pick at least one dish on the Menu tab first.");
    S.phase = "shift"; const stn = [{ who: "you", c: null, p: 0, d: 1 }]; S.staff.filter(x => x.role === "chef").forEach(x => stn.push({ who: x.name, lvl: x.lvl, c: null, p: 0, d: 1 }));
    shift = { t: 0, spawn: 1, id: 1, cs: [], stn, earned: 0, served: 0, lost: 0, tips: 0 }; tab = "service"; save(); render();
  }
  const energyMul = () => 0.5 + 0.6 * (S.energy / 100);
  const moodMul = () => 0.8 + 0.5 * (S.mood / 100);
  function interval() { return Math.max(1.1, 5.5 - S.level * 0.02 - S.rep / 60 - S.decor * 0.04); }
  function canCook(d) { return d.ings.every(k => (S.ings[k] || 0) >= 1); }
  function startCook(st, c) {
    const d = DISHES[c.dish]; if (!canCook(d)) { const miss = d.ings.find(k => !(S.ings[k] > 0)); return "Out of " + ING[miss][1] + "! Buy more in the Shop."; }
    d.ings.forEach(k => S.ings[k]--); c.state = "cook"; st.c = c; st.p = 0; const kb = 1 + 0.1 * S.kitchen;
    st.d = st.who === "you" ? 2.6 / kb / energyMul() : 4.5 / kb / (1 + 0.15 * st.lvl); return null;
  }
  function serve(c, q) {
    q = q === undefined ? 1 : q; const d = DISHES[c.dish], ratio = Math.max(0, c.pat / c.max);
    if (q <= 0) { shift.lost++; S.rep = Math.max(0, S.rep - 2); c.state = "done"; c.doneAt = shift.t; return; }
    const price = d.price * (0.4 + 0.6 * q) * (1 + 0.015 * eff(S, "cashier")), tip = d.price * 0.2 * ratio * q * moodMul() * (1 + 0.02 * eff(S, "waiter")) * (1 + 0.04 * S.decor), gain = price + tip;
    S.cash += gain; shift.earned += gain; shift.tips += tip; shift.served++; S.tot.served++; S.tot.earned += gain;
    S.rep = Math.min(100, S.rep + (0.3 + 0.05 * eff(S, "cleaner") + ratio * 0.3) * (0.4 + 0.6 * q));
    addXp(S, (5 + d.lvl * 0.2 + S.level * 0.1) * (0.4 + 0.6 * q) * (1 + 0.03 * eff(S, "manager"))); c.state = "done"; c.doneAt = shift.t;
  }
  const chefQ = st => clamp(0.55 + 0.02 * st.lvl + rnd(0, 0.2), 0.3, 1);
  function step(dt) {
    if (!S || S.phase !== "shift" || !shift || ck) return; shift.t += dt;
    shift.spawn -= dt; if (shift.spawn <= 0) { shift.spawn = interval() * rnd(.7, 1.3); if (shift.cs.filter(c => c.state === "wait" || c.state === "cook").length < S.seats && S.menu.length) { const mx = (60 + 2 * eff(S, "waiter")) * (0.8 + S.rep / 250); shift.cs.push({ id: shift.id++, em: Math.floor(Math.random() * 100000), dish: pick(S.menu), pat: mx, max: mx, state: "wait" }); } }
    shift.stn.forEach(st => {
      if (st.c) { st.p += dt; if (st.p >= st.d) { serve(st.c, chefQ(st)); st.c = null; } }
      else if (st.who !== "you") { const c = shift.cs.find(x => x.state === "wait"); if (c) startCook(st, c); }
    });
    shift.cs.forEach(c => { if (c.state === "wait") { c.pat -= dt; if (c.pat <= 0) { c.state = "left"; shift.lost++; S.rep = Math.max(0, S.rep - 1.5); } } });
    shift.cs = shift.cs.filter(c => c.state === "wait" || c.state === "cook" || (c.state === "done" && shift.t - c.doneAt < 1.2));
  }
  function endShift() {
    shift.cs.forEach(c => { if (c.state === "wait") { shift.lost++; } });
    const wages = S.staff.reduce((t, x) => t + salary(x), 0), rent = HOMES[S.home][2]; let unpaid = 0, due = wages + rent;
    if (S.cash >= due) S.cash -= due; else { unpaid = due - S.cash; S.cash = 0; S.rep = Math.max(0, S.rep - 10); S.mood = Math.max(0, S.mood - 10); }
    S.energy = Math.max(0, S.energy - (30 - S.car * 3)); S.mood = Math.max(0, S.mood - 3);
    S.last = { served: shift.served, lost: shift.lost, earned: shift.earned, tips: shift.tips }; S.bills = { wages, rent, unpaid }; S.slots = 3; S.phase = "evening"; shift = null; save(); render();
  }
  function nextDay() { S.day++; S.phase = "prep"; newDay(S); S.mood = Math.max(0, S.mood - 1); save(); render(); }

  // ---------- cook by hand: grab ingredients, cook (don't burn it!), put the toppings on, serve ----------
  let ck = null;
  const zoneQ = (h, c) => h >= 100 ? 0 : h < c.lo - 18 ? 0.4 : h < c.lo - 6 ? 0.65 : h < c.lo ? 0.85 : h <= c.hi ? 1 : h <= c.hi + 8 ? 0.8 : h <= c.hi + 18 ? 0.5 : 0.25;
  const zoneName = q => q >= 1 ? "PERFECT!" : q >= 0.8 ? "Nice!" : q >= 0.6 ? "Okay" : q > 0 ? "Not good..." : "BURNT!";
  function openCook(c) {
    const d = DISHES[c.dish]; if (!canCook(d)) { const miss = d.ings.find(k => !(S.ings[k] > 0)); return toast("Out of " + ING[miss][1] + "! Buy more in the Shop."); }
    const st = shift.stn[0]; if (st.c || ck) return; c.state = "cook"; st.c = c; st.p = 0; st.d = 1e9;
    const nc = Math.ceil(d.ings.length / 2), w = clamp(17 - 9 * d.lvl / 200 + Math.min(10, S.kitchen * 0.5), 6, 27);
    ck = { c, d, step: 1, got: [], main: d.ings.slice(0, nc), top: d.ings.slice(nc), heat: 0, going: false, q: 0, placed: [], hold: null, burnt: false, lo: 52, hi: 52 + w, dur: 6 * (0.75 + 0.25 * S.energy / 100) }; renderCook();
  }
  function closeCook(back) { const st = shift.stn[0]; if (back && ck) ck.c.state = "wait"; st.c = null; ck = null; renderCook(); }
  function renderCook() {
    let el = $("cookui"); if (!el) { el = document.createElement("div"); el.id = "cookui"; document.body.appendChild(el); } if (!ck) { el.style.display = "none"; el.innerHTML = ""; return; }
    el.style.display = "flex"; const d = ck.d, n = ck.top.length ? 3 : 2; let h = `<div class="card ckcard"><h2>${esc(d.name)} <span class="note">- ${money(d.price)}</span></h2>`;
    if (ck.step === 1) h += `<p><b>Step 1 of ${n}: Grab the ingredients.</b> Click each one to take it from your pantry.</p><div class="ckrow">${d.ings.map(k => `<button class="ckb ${ck.got.includes(k) ? "got" : ""}" data-grab="${k}" ${ck.got.includes(k) ? "disabled" : ""}>${IC(k)}<span>${esc(ING[k][1])}</span><span class="note">${S.ings[k]} in pantry</span></button>`).join("")}</div><p><button id="ckcancel">Put them back (cancel)</button></p>`;
    else if (ck.step === 2 && ck.burnt) h += `<p class="bad"><b>BURNT!</b> You left it on the heat too long. The ingredients are wasted.</p><div class="panwrap"><div class="smoke"></div><div class="smoke s2"></div><div class="smoke s3"></div>${panSvg()}<div class="food" style="filter:brightness(.2)">${ck.main.map(k => IC(k)).join("")}</div></div><p><button class="go" id="cktrash">Throw it away and try again</button></p>`;
    else if (ck.step === 2) h += `<p><b>Step 2 of ${n}: Cook it.</b> Press <b>Put on the stove</b>, then take it off while the marker is in the <span class="good">green</span> zone. If it reaches the end it BURNS!</p><div class="heat" style="background:linear-gradient(90deg,#6ab7ff 0 ${ck.lo - 18}%,#9ed0ff ${ck.lo - 18}% ${ck.lo - 6}%,#ffe082 ${ck.lo - 6}% ${ck.lo}%,#66e08a ${ck.lo}% ${ck.hi}%,#ffb74d ${ck.hi}% ${ck.hi + 8}%,#c66a2a ${ck.hi + 8}% ${ck.hi + 18}%,#6a3a1a ${ck.hi + 18}% 100%)"><div class="mk" id="ckmk" style="left:${ck.heat}%"></div></div><div class="panwrap" id="ckpan"><div class="smoke" style="display:none"></div>${panSvg()}<div class="food" id="ckfood">${ck.main.map(k => IC(k)).join("")}</div></div><p>${ck.going ? '<button class="hot" id="ckoff">Take it off the heat!</button>' : '<button class="go" id="ckon">Put on the stove</button>'}</p>`;
    else { const done = ck.placed.length >= ck.top.length; h += `<p><b>Step 3 of ${n}: ${ck.top.length ? "Put it on the plate!" : "Serve it!"}</b> ${ck.top.length ? "Click a topping, then click the plate to put it on." : ""} Cooking: <b>${zoneName(ck.q)}</b></p><div id="plate"><div class="pi" style="left:50%;top:50%;width:90px;height:90px;filter:brightness(${1 - Math.max(0, ck.heatDone - 60) / 120})">${ck.main.map(k => IC(k)).join("")}</div>${ck.placed.map(q => `<div class="pi" style="left:${q.x}%;top:${q.y}%">${IC(q.k)}</div>`).join("")}</div><div class="ckrow">${ck.top.filter(k => !ck.placed.some(q => q.k === k)).map(k => `<button class="ckb ${ck.hold === k ? "got sel" : ""}" data-hold="${k}">${IC(k)}<span>${esc(ING[k][1])}</span></button>`).join("")}</div><p><button class="go" id="ckserve" ${done ? "" : "disabled"}>Serve it!</button></p>`; }
    el.innerHTML = h + "</div>";
    el.querySelectorAll("[data-grab]").forEach(b => b.onclick = () => { const k = b.dataset.grab; if (S.ings[k] < 1 || ck.got.includes(k)) return; S.ings[k]--; ck.got.push(k); if (ck.got.length === ck.d.ings.length) ck.step = 2; renderCook(); });
    if ($("ckcancel")) $("ckcancel").onclick = () => { ck.got.forEach(k => S.ings[k]++); closeCook(true); };
    if ($("ckon")) $("ckon").onclick = () => { ck.going = true; renderCook(); };
    if ($("ckoff")) $("ckoff").onclick = () => { ck.going = false; ck.q = zoneQ(ck.heat, ck); ck.heatDone = ck.heat; ck.step = 3; renderCook(); };
    if ($("cktrash")) $("cktrash").onclick = () => { toast("Burnt! The ingredients were wasted."); closeCook(true); };
    el.querySelectorAll("[data-hold]").forEach(b => b.onclick = () => { ck.hold = b.dataset.hold; renderCook(); });
    const pl = $("plate"); if (pl) pl.onclick = e => { if (!ck.hold) return toast("Click a topping first."); const r = pl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100; if (Math.hypot(x - 50, y - 50) > 42) return toast("Put it ON the plate!"); ck.placed.push({ k: ck.hold, x, y }); ck.hold = null; renderCook(); };
    if ($("ckserve")) $("ckserve").onclick = () => { const q = ck.q, c = ck.c; toast(zoneName(q) + (q >= 1 ? " Perfect dish!" : "")); serve(c, q); closeCook(false); };
  }
  const panSvg = () => '<svg viewBox="0 0 220 110" class="panimg"><ellipse cx="90" cy="68" rx="82" ry="36" fill="#37474f" stroke="#0b0f24" stroke-width="3"/><ellipse cx="90" cy="62" rx="68" ry="28" fill="#263238"/><rect x="166" y="60" width="50" height="12" rx="6" fill="#8d6e63" stroke="#0b0f24" stroke-width="3"/></svg>';
  function cookTick() {
    if (!ck || ck.step !== 2 || !ck.going) return; ck.heat += 0.05 / ck.dur * 100; const mk = $("ckmk"), f = $("ckfood"), p = $("ckpan");
    if (ck.heat >= 100) { ck.going = false; ck.burnt = true; ck.q = 0; renderCook(); return; }
    if (mk) mk.style.left = ck.heat + "%"; if (f) f.style.filter = "brightness(" + (1 - Math.max(0, ck.heat - 40) / 110) + ")"; if (p) { p.classList.add("hot"); const sm = p.querySelector(".smoke"); if (sm) sm.style.display = ck.heat > 80 ? "block" : "none"; }
  }
  setInterval(cookTick, 50);

  // ---------- actions ----------
  const A = {
    start: () => startShift(),
    cook(id) { if (!shift || ck) return; const c = shift.cs.find(x => x.id === +id && x.state === "wait"); if (c) openCook(c); },
    close() { if (shift && !ck) endShift(); },
    buy(k, n) { const cost = ingCost(S, k) * n; if (S.cash < cost) return toast("Not enough money."); S.cash -= cost; S.ings[k] += n; save(); render(); },
    menu(id) { const i = S.menu.indexOf(id); if (i >= 0) { if (S.menu.length > 1) S.menu.splice(i, 1); } else if (S.menu.length < maxMenu(S)) S.menu.push(id); else toast("Menu is full (" + maxMenu(S) + " dishes at level " + S.level + "). Level up for more."); save(); render(); },
    hire(id) { const x = S.cands.find(c => c.id === id), cost = hireCost(S, x); if (S.staff.length >= maxStaff(S)) return toast("Your restaurant only fits " + maxStaff(S) + " staff right now. Level up!"); if (S.cash < cost) return toast("Not enough money to hire."); S.cash -= cost; S.staff.push({ id: S.uid++, role: x.role, name: x.name, lvl: x.lvl }); S.cands = S.cands.filter(c => c !== x); save(); render(); },
    train(id) { const x = S.staff.find(s => s.id === +id), cost = trainCost(x); if (x.lvl >= 50) return; if (S.cash < cost) return toast("Not enough money."); S.cash -= cost; x.lvl++; save(); render(); },
    fire(id) { S.staff = S.staff.filter(s => s.id !== +id); save(); render(); },
    up(k) { const c = upCost(k); if (c === null) return; if (S.cash < c) return toast("Not enough money."); S.cash -= c; S[k] += (k === "seats" ? 1 : 1); save(); render(); },
    home(i) { i = +i; if (i <= S.home) return; if (S.cash < HOMES[i][1]) return toast("Not enough money."); S.cash -= HOMES[i][1]; S.home = i; S.mood = Math.min(100, S.mood + 15); save(); render(); },
    car(i) { i = +i; if (i <= S.car) return; if (S.cash < CARS[i][1]) return toast("Not enough money."); S.cash -= CARS[i][1]; S.car = i; save(); render(); },
    act(i) { const a = ACTS[+i], c = a[3](S); if (S.slots < 1) return toast("No time left tonight."); if (S.cash < c) return toast("Not enough money."); S.cash -= c; S.slots--; a[4](S); save(); render(); },
    next: () => nextDay(),
    mpage(p) { mpage = Math.max(0, +p); render(); },
    tab(t) { tab = t; render(); },
    begin() { const n = ($("nm").value || "").trim().slice(0, 24) || "My Restaurant"; if (!sel) return toast("Pick a cuisine first!"); S = fresh(n, sel); save(); render(); },
    pickc(c) { sel = c; render(); },
    reset() { if (confirm("Start a brand new restaurant? Your old one will be deleted.")) { S = null; sel = null; try { localStorage.removeItem(KEY); } catch (e) {} render(); } }
  };
  let sel = null;
  const upCost = k => k === "seats" ? (S.seats >= 30 ? null : Math.round(250 * Math.pow(1.35, S.seats - 4))) : k === "kitchen" ? (S.kitchen >= 40 ? null : Math.round(150 * Math.pow(1.4, S.kitchen))) : (S.decor >= 25 ? null : Math.round(200 * Math.pow(1.4, S.decor)));

  // ---------- drawing ----------
  document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f) f(b.dataset.x, b.dataset.y ? +b.dataset.y : undefined); });
  const btn = (a, x, y, label, cls, dis) => `<button class="${cls || ""}" data-a="${a}" ${x !== undefined ? `data-x="${esc(x)}"` : ""} ${y !== undefined ? `data-y="${y}"` : ""} ${dis ? "disabled" : ""}>${label}</button>`;
  const bar = (v, max, col) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%;${col ? "background:" + col : ""}"></i></div>`;

  function topbar() {
    if (!S) { $("top").innerHTML = '<b class="n">' + IC("pan") + ' Cooking Chaos</b>'; $("tabs").innerHTML = ""; return; }
    const nx = S.level >= MAXLV ? 1 : needXp(S.level);
    $("top").innerHTML = `<b class="n">${IC(S.cu)} ${esc(S.name)}</b><span class="stat">${IC("coin")} <b id="t-cash">${money(S.cash)}</b></span><span class="stat">${IC("star")} Level <b>${S.level}</b>/${MAXLV}<div id="xpwrap">${bar(S.level >= MAXLV ? 1 : S.xp, nx, "")}</div></span><span class="stat">${IC("cal")} Day <b>${S.day}</b></span><span class="stat">${IC("rep")} Reputation <b>${Math.round(S.rep)}</b></span><span class="stat">${IC("bolt")} <b>${Math.round(S.energy)}</b> ${IC("smile")} <b>${Math.round(S.mood)}</b></span>`;
    const T = [["service", "" + IC("pan") + " Restaurant"], ["shop", "" + IC("cart") + " Shop"], ["menu", "" + IC("menu") + " Menu"], ["staff", "" + IC("people") + " Staff"], ["life", "" + IC("home") + " Life"], ["up", "" + IC("up") + " Upgrades"]];
    $("tabs").innerHTML = T.map(t => `<button class="${tab === t[0] ? "on" : ""}" data-a="tab" data-x="${t[0]}">${t[1]}</button>`).join("") + `<span style="flex:1"></span><button data-a="reset" style="opacity:.6">New game</button>`;
  }
  function startScreen() {
    $("main").innerHTML = `<div class="card"><h2>START YOUR RESTAURANT</h2><p>Name it, pick a cuisine, buy ingredients, cook for customers, level up to 200, hire a team and live your life!</p><p><input id="nm" placeholder="Restaurant name" maxlength="24" value="Chaos Kitchen"></p><div class="cuis">${Object.keys(CUIS).map(c => `<button class="${sel === c ? "hot" : ""}" data-a="pickc" data-x="${c}"><div style="font-size:34px">${IC(c)}</div>${CUIS[c][0]}</button>`).join("")}</div><p>${btn("begin", undefined, undefined, "Open the doors! (start with " + money(400) + ")", "go", !sel)}</p><p class="note">Don't put your real name or school in the restaurant name - pick something made up.</p></div>`;
  }
  function service() {
    const m = $("main");
    if (S.phase === "shift") {
      if (!$("custs")) m.innerHTML = `<div class="card"><h2>${IC("flame")} SERVICE - no time limit!</h2><p>${btn("close", undefined, undefined, "Close the restaurant for tonight", "hot")}</p><div class="cooks" id="stn"></div><p class="note">Click <b>Cook</b> on a customer, then grab the ingredients, cook them without burning, and put them on the plate. Your chefs cook by themselves. Today: <b id="earn"></b></p><div class="grid" id="custs"></div></div>`;
      shiftTick(); return;
    }
    if (S.phase === "prep") {
      const miss = S.menu.filter(id => !canCook(DISHES[id])).map(id => DISHES[id].name);
      m.innerHTML = `<div class="card"><h2>DAY ${S.day} - GET READY</h2>${S.last ? `<p class="note">Yesterday: served <b class="good">${S.last.served}</b> customers (${money(S.last.earned)} incl. ${money(S.last.tips)} tips), lost ${S.last.lost}.</p>` : ""}<p>Menu: <b>${S.menu.map(id => DISHES[id].name).join(", ") || "(empty)"}</b></p>${miss.length ? `<p class="bad">Missing ingredients for: ${miss.join(", ")} - visit the Shop ${IC("cart")}</p>` : '<p class="good">Everything on the menu is in stock.</p>'}<p>Energy ${IC("bolt")} ${Math.round(S.energy)} ${energyNote()}</p><p>${btn("start", undefined, undefined, "▶ Open for business (no time limit)", "go")}</p></div>`; return;
    }
    const b = S.bills, L = S.last;
    m.innerHTML = `<div class="card"><h2>${IC("moon")} EVENING - DAY ${S.day}</h2><p>Served <b class="good">${L.served}</b> customers, earned <b>${money(L.earned)}</b> (${money(L.tips)} tips). Lost ${L.lost} customers.</p><p>Paid wages ${money(b.wages)} and rent ${money(b.rent)}.${b.unpaid ? ` <span class="bad">Couldn't pay ${money(b.unpaid)}! Reputation and mood dropped.</span>` : ""}</p><h2>WHAT DO YOU DO TONIGHT? (${S.slots} left)</h2><div class="grid">${ACTS.map((a, i) => { const c = a[3](S); return `<div class="item"><b>${IC(a[0])} ${a[1]}</b><span class="note">${a[2]}</span>${btn("act", i, undefined, c ? "Do it - " + money(c) : "Do it - free", "", S.slots < 1 || S.cash < c)}</div>`; }).join("")}</div><p>${btn("next", undefined, undefined, "Go to sleep → Day " + (S.day + 1), "go")}</p></div>`;
  }
  const energyNote = () => S.energy < 30 ? '<span class="bad">(tired - you cook slowly! sleep tonight)</span>' : S.energy < 60 ? "(a bit tired)" : '<span class="good">(full of energy)</span>';
  function shiftTick() {
    if (!shift || !$("custs")) return; $("earn").textContent = money(shift.earned) + "  (served " + shift.served + ", lost " + shift.lost + ")";
    $("stn").innerHTML = shift.stn.map(s => `<div class="stn">${s.who === "you" ? "" + IC("chef") + " You" : "" + IC("chef") + " " + esc(s.who)}: ${s.c ? esc(DISHES[s.c.dish].name) + (s.who === "you" ? ' <span class="note">(by hand)</span>' : bar(s.p, s.d, "#ffb74d")) : '<span class="note">free</span>'}</div>`).join("");
    const box = $("custs"), seen = {};
    shift.cs.forEach(c => { seen[c.id] = 1; let e = document.getElementById("c" + c.id); const d = DISHES[c.dish];
      if (!e) { e = document.createElement("div"); e.id = "c" + c.id; e.innerHTML = `<div class="em">${IC("cust", c.em)}</div><b>${esc(d.name)}</b><span class="note">${money(d.price)}</span><div class="bar" style="width:100%"><i></i></div><button data-a="cook" data-x="${c.id}">${IC("flame")} Cook</button>`; box.appendChild(e); }
      e.className = "cust " + (c.state === "cook" ? "cooking" : c.state === "done" ? "served" : ""); const i = e.querySelector("i"); i.style.width = Math.max(0, c.pat / c.max * 100) + "%"; i.style.background = c.pat / c.max > .5 ? "var(--good)" : c.pat / c.max > .25 ? "var(--acc)" : "var(--bad)";
      const b = e.querySelector("button"); b.style.visibility = c.state === "wait" ? "visible" : "hidden"; });
    [...box.children].forEach(e => { if (!seen[e.id.slice(1)]) e.remove(); });
  }
  function shop() {
    const ks = Object.keys(S.ings); $("main").innerHTML = `<div class="card"><h2>${IC("cart")} INGREDIENT SHOP</h2><p class="note">Prices change every day. Each dish uses 1 of each ingredient it needs.</p><div class="grid">${ks.map(k => { const c = ingCost(S, k), n = S.ings[k]; return `<div class="item"><b>${IC(k)} ${ING[k][1]}</b><span>You have <b class="${n < 3 ? "bad" : ""}">${n}</b> · ${money(c)} each ${S.mult[k] < .95 ? '<span class="good">(cheap today!)</span>' : S.mult[k] > 1.12 ? '<span class="bad">(pricey)</span>' : ""}</span><span>${btn("buy", k, 5, "+5 " + money(c * 5), "", S.cash < c * 5).replace('data-y="5"', 'data-y="5"')} ${btn("buy", k, 20, "+20 " + money(c * 20), "", S.cash < c * 20)}</span></div>`; }).join("")}</div></div>`;
  }
  let mpage = 0;
  function menuTab() {
    const un = dishesOf(S.cu).filter(d => d.lvl <= S.level).reverse(), per = 24, pages = Math.max(1, Math.ceil(un.length / per)); mpage = Math.min(mpage, pages - 1);
    const nxt = dishesOf(S.cu).filter(d => d.lvl === S.level + 1);
    $("main").innerHTML = `<div class="card"><h2>MENU - ${CUIS[S.cu][0]} (${S.menu.length}/${maxMenu(S)} dishes on the menu)</h2><p class="note">You unlock 2 new dishes every level (${un.length} unlocked so far). Fancy dishes sell for a lot more! ${nxt.length && S.level < MAXLV ? "Next level unlocks: " + nxt.map(d => esc(d.name)).join(" and ") + "." : ""}</p><p>${btn("mpage", mpage - 1, undefined, "Newer", "", mpage < 1)} Page ${mpage + 1} of ${pages} ${btn("mpage", mpage + 1, undefined, "Older", "", mpage >= pages - 1)}</p><div class="grid">${un.slice(mpage * per, mpage * per + per).map(d => { const on = S.menu.includes(d.id); return `<div class="item"><b>${esc(d.name)}</b><span class="note">${d.ings.map(k => IC(k)).join("")} · ${money(d.price)} · Lv ${d.lvl}</span>${btn("menu", d.id, undefined, on ? "On the menu (tap to remove)" : "Add to menu", on ? "go" : "")}</div>`; }).join("")}</div></div>`;
  }
  function staffTab() {
    $("main").innerHTML = `<div class="card"><h2>${IC("people")} YOUR TEAM (${S.staff.length}/${maxStaff(S)})</h2><p class="note">Wages are paid every evening. Higher level = better but costs more.</p><div class="grid">${S.staff.map(x => `<div class="item"><b>${IC(x.role)} ${esc(x.name)} - ${ROLES[x.role][1]} Lv ${x.lvl}</b><span class="note">${ROLES[x.role][2]}. Wage ${money(salary(x))}/day</span><span>${btn("train", x.id, undefined, x.lvl >= 50 ? "Max level" : "Train " + money(trainCost(x)), "", x.lvl >= 50 || S.cash < trainCost(x))} ${btn("fire", x.id, undefined, "Let go")}</span></div>`).join("") || '<p class="note">Nobody yet. Hire someone below!</p>'}</div></div><div class="card"><h2>${IC("paper")} LOOKING FOR WORK TODAY</h2><div class="grid">${S.cands.map(x => `<div class="item"><b>${IC(x.role)} ${esc(x.name)} - ${ROLES[x.role][1]} Lv ${x.lvl}</b><span class="note">${ROLES[x.role][2]}. Wage ${money(salary(x))}/day</span>${btn("hire", x.id, undefined, "Hire - " + money(hireCost(S, x)), "go", S.cash < hireCost(S, x))}</div>`).join("") || '<p class="note">Everyone got hired. New people tomorrow.</p>'}</div></div>`;
  }
  function lifeTab() {
    $("main").innerHTML = `<div class="card"><h2>${IC("home")} YOUR LIFE</h2><p>Energy ${IC("bolt")} ${Math.round(S.energy)}/100 ${bar(S.energy, 100)}</p><p>Mood ${IC("smile")} ${Math.round(S.mood)}/100 ${bar(S.mood, 100, "#ffd54f")}</p><p class="note">Low energy = you cook slowly. Good mood = bigger tips. Sleep and fun things are in the Evening panel after every shift. A nicer home gives better sleep; a faster ride to work saves energy.</p></div>
    <div class="card"><h2>HOME (now: ${HOMES[S.home][0]})</h2><div class="grid">${HOMES.map((h, i) => `<div class="item ${i <= S.home ? "" : ""}"><b>${i === S.home ? "" + IC("check") + " " : ""}${h[0]}</b><span class="note">Rent ${money(h[2])}/day · sleep +${40 + i * 8} energy</span>${i > S.home ? btn("home", i, undefined, "Move in - " + money(h[1]), "", S.cash < h[1]) : ""}</div>`).join("")}</div></div>
    <div class="card"><h2>WAY TO WORK (now: ${CARS[S.car][0]})</h2><div class="grid">${CARS.map((c, i) => `<div class="item"><b>${i === S.car ? "" + IC("check") + " " : ""}${c[0]}</b><span class="note">Uses ${30 - i * 3} energy per day</span>${i > S.car ? btn("car", i, undefined, "Get it - " + money(c[1]), "", S.cash < c[1]) : ""}</div>`).join("")}</div></div>`;
  }
  function upTab() {
    const U = [["seats", "" + IC("chair") + " More seats", "Seats: " + S.seats + "/30 - more customers at once"], ["kitchen", "" + IC("knife") + " Better kitchen", "Kitchen Lv " + S.kitchen + "/40 - everybody cooks faster"], ["decor", "" + IC("frame") + " Decorations", "Decor Lv " + S.decor + "/25 - bigger tips and more customers"]];
    $("main").innerHTML = `<div class="card"><h2>${IC("up")} UPGRADE THE RESTAURANT</h2><div class="grid">${U.map(u => { const c = upCost(u[0]); return `<div class="item"><b>${u[1]}</b><span class="note">${u[2]}</span>${c === null ? "<b>MAX</b>" : btn("up", u[0], undefined, "Buy - " + money(c), "go", S.cash < c)}</div>`; }).join("")}</div></div><div class="card"><h2>${IC("chart")} STATS</h2><p>Customers served: <b>${S.tot.served.toLocaleString()}</b> · Total earned: <b>${money(S.tot.earned)}</b></p></div>`;
  }
  function render() {
    topbar(); if (!S) return startScreen();
    if (tab === "service") service(); else if (tab === "shop") shop(); else if (tab === "menu") menuTab(); else if (tab === "staff") staffTab(); else if (tab === "life") lifeTab(); else upTab();
  }
  let lastT = performance.now(), sv = 0, cashT = 0;
  setInterval(() => { const n = performance.now(), dt = Math.min(0.5, (n - lastT) / 1000); lastT = n; if (S && S.phase === "shift") { step(dt); if (tab === "service" && shift) { shiftTick(); const ce = $("t-cash"); if (ce) ce.textContent = money(S.cash); } else if (tab === "service" && !shift) render(); } sv += dt; if (sv > 8) { sv = 0; save(); } }, 100);
  addEventListener("pagehide", save);
  try { const t = JSON.parse(localStorage.getItem(KEY) || "null"); if (t && t.cu && CUIS[t.cu]) { S = t; if (S.phase === "shift") { S.phase = "prep"; } } } catch (e) {}
  render();
  window.CC = { get ck() { return ck; }, cookTick, get S() { return S; }, get shift() { return shift; }, step, A, render, startShift, DISHES, needXp, addXp: n => addXp(S, n) };
})();
