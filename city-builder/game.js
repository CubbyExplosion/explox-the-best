(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  let COLS = 40, ROWS = 25, SLOTS = COLS * ROWS; const MAXPOP = 1e11, PER = 50, SAVEK = () => (window.CBACC ? CBACC.key() : "citybuilder-save");

  // ---------- the 700 buildings: 15 kinds x 50 (700 + 50 military) ----------
  const GROUPS = ["Small", "Local", "City", "Grand", "Mega"];
  const CATS = [
    { k: "housing", n: "Homes", col: "#e8a05a", f: 10, need: 0, w: 0, say: "houses", nouns: ["Tent", "Hut", "Cabin", "Cottage", "House", "Townhouse", "Flat", "Condo", "Tower", "Skyscraper"] },
    { k: "food", n: "Food", col: "#9bd94a", f: 12, need: 1, w: 20, say: "feeds", nouns: ["Berry Bush", "Veg Patch", "Farm", "Orchard", "Bakery", "Fish Pond", "Cattle Ranch", "Food Factory", "Greenhouse", "Super Farm"] },
    { k: "water", n: "Water", col: "#4ab4ff", f: 12, need: 1, w: 12, say: "gives water to", nouns: ["Well", "Pump", "Water Tower", "Pipe Station", "Reservoir", "Filter Plant", "Desalter", "Rain Catcher", "Aqueduct", "Water Works"] },
    { k: "power", n: "Power", col: "#ffe14a", f: 14, need: 1, w: 10, say: "powers", nouns: ["Solar Panel", "Wind Turbine", "Water Wheel", "Coal Plant", "Gas Plant", "Hydro Dam", "Wave Power", "Geo Power", "Nuclear Plant", "Fusion Reactor"] },
    { k: "fun", n: "Fun", col: "#ff6fb0", f: 14, need: 0.5, w: 14, say: "entertains", nouns: ["Playground", "Cinema", "Arcade", "Bowling Alley", "Theater", "Gym", "Stadium", "Concert Hall", "Theme Park", "Game Dome"] },
    { k: "health", n: "Health", col: "#ff5a5a", f: 16, need: 0.5, w: 12, say: "heals", nouns: ["Clinic", "Pharmacy", "Dentist", "Hospital", "Health Spa", "Eye Centre", "Surgery", "Medical Lab", "Rescue Base", "Care Campus"] },
    { k: "safety", n: "Safety", col: "#8a9bff", f: 14, need: 0.5, w: 10, say: "protects", nouns: ["Guard Post", "Fire Station", "Police Station", "Alarm Tower", "Rescue Squad", "Watch Tower", "Flood Wall", "Storm Shield", "Coast Guard", "Safety Centre"] },
    { k: "nature", n: "Nature", col: "#3fc46a", f: 10, need: 0.3, w: 8, say: "cleans the air for", nouns: ["Tree", "Flower Bed", "Park", "Pond", "Garden", "Forest", "Lake", "Nature Reserve", "Rainforest", "Eco Dome"] },
    { k: "transport", n: "Travel", col: "#b0b8c8", f: 12, need: 0.4, w: 6, say: "moves", nouns: ["Bike Path", "Bus Stop", "Road", "Bridge", "Tram Line", "Train Station", "Subway", "Airport", "Hover Lane", "Teleport Pad"] },
    { k: "shops", n: "Shops", col: "#ff9a3c", f: 12, need: 0.6, w: 4, say: "sells to", nouns: ["Lemonade Stand", "Kiosk", "Corner Shop", "Market", "Bookshop", "Toy Store", "Supermarket", "Mall", "Department Store", "Trade Hub"] },
    { k: "vacation", n: "Vacation", col: "#2fe0d0", f: 14, need: 0.1, w: 4, say: "welcomes tourists:", nouns: ["Beach Hut", "Campsite", "Hotel", "Swim Park", "Ski Lodge", "Resort", "Cruise Dock", "Island Spa", "Holiday Village", "Sky Resort"] },
    { k: "education", n: "School", col: "#c58aff", f: 16, need: 0.3, w: 0, say: "teaches", nouns: ["Library", "School", "Nursery", "College", "Art School", "Science Lab", "University", "Museum", "Space Academy", "Brain Institute"] },
    { k: "industry", n: "Industry", col: "#8a7a6a", f: 12, need: 0, w: 0, say: "gives jobs to", nouns: ["Workshop", "Sawmill", "Mine", "Brick Works", "Factory", "Steel Mill", "Robot Plant", "Chip Factory", "Rocket Yard", "Forge"] },
    { k: "special", n: "Wonders", col: "#ffd54f", f: 30, need: 0.05, w: 0, say: "inspires", nouns: ["Statue", "Fountain", "Clock Tower", "Town Hall", "Palace", "Monument", "Wonder Tower", "Space Needle", "Moon Gate", "Star Temple"] },
    { k: "military", n: "Military", col: "#6f8f5a", f: 14, need: 0, w: 0, say: "houses", unit: "soldiers", nouns: ["Tent Camp", "Guard Hut", "Barracks", "Training Yard", "Fort", "Garrison", "Army Base", "War Academy", "Fortress", "Command Centre"] }
  ];
  const CI = {}; CATS.forEach((c, i) => CI[c.k] = i);
  const ITEMS = [];
  CATS.forEach((c, ci) => { for (let i = 0; i < PER; i++) { const b = 4 * Math.pow(1.42, i), v = Math.round(b * (ci === 0 ? 4 : c.k === "military" ? 5 : 12)); ITEMS.push({ id: ci * PER + i, ci, i, g: Math.floor(i / 10), name: GROUPS[Math.floor(i / 10)] + " " + c.nouns[i % 10], v, cost: Math.max(25, Math.round(v * c.f * (ci === 0 ? 1 : 0.25))), lvl: Math.min(150, 1 + Math.floor(i * 3) + (i < 4 ? 0 : ci % 3)) }); } });
  // ---------- 150 levels (from the biggest population you reached) ----------
  const LR = Math.pow(1e10, 1 / 149), MAXLV = 150;
  const levelOf = p => p < 10 ? 1 : Math.min(MAXLV, 1 + Math.floor(Math.log(p / 10) / Math.log(LR)));
  const popFor = l => l <= 1 ? 0 : Math.ceil(10 * Math.pow(LR, l - 1));
  // ---------- hand-made icons (no emojis) ----------
  const IC = {
    housing: '<path d="M3 12 12 4l9 8h-3v8h-4v-5h-4v5H6v-8z"/>',
    food: '<path d="M12 7c-4-3-9 0-7 6 1 4 4 7 7 6 3 1 6-2 7-6 2-6-3-9-7-6z"/><path d="M12 7c0-2 1-3 3-4" fill="none" stroke="#2a1a0a" stroke-width="2"/>',
    water: '<path d="M12 3C8 9 5 12 5 15a7 7 0 0 0 14 0c0-3-3-6-7-12z"/>',
    power: '<path d="M13 2 5 14h6l-1 8 9-13h-6z"/>',
    fun: '<path d="m12 2 3 7 7 .6-5.4 4.6 1.7 7.3L12 17.8 5.7 21.5l1.7-7.3L2 9.6 9 9z"/>',
    health: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    safety: '<path d="M12 2 4 5v7c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V5z"/>',
    nature: '<circle cx="12" cy="9" r="7"/><rect x="10.5" y="14" width="3" height="8"/>',
    transport: '<rect x="3" y="6" width="18" height="10" rx="3"/><circle cx="7.5" cy="18" r="2.5"/><circle cx="16.5" cy="18" r="2.5"/>',
    shops: '<path d="M5 8h14l1 13H4z"/><path d="M8 8a4 4 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="2"/>',
    vacation: '<circle cx="12" cy="12" r="5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2l2.8 2.8M17 17l2.8 2.8M4.2 19.8 7 17M17 7l2.8-2.8" stroke="currentColor" stroke-width="2" fill="none"/>',
    education: '<path d="M3 5h8c1 0 1 1 1 1v14c0-1-1-1-1-1H3zM21 5h-8c-1 0-1 1-1 1v14c0-1 1-1 1-1h8z"/>',
    industry: '<path d="M2 21V10l6 4v-4l6 4V6h4v15z"/><rect x="15" y="2" width="3" height="6"/>',
    invent: '<path d="M12 2a7 7 0 0 0-4 12.7V18h8v-3.3A7 7 0 0 0 12 2z"/><rect x="9" y="19" width="6" height="2.5" rx="1"/>',
    tv: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M9 3l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="8" width="11" height="8" rx="1" fill="#1a1030"/>',
    law: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 9h8M8 13h8M8 17h5" stroke="#1a1030" stroke-width="1.6" fill="none"/>',
    military: '<path d="M3 21V11l4-3 4 3V8l4-3 6 4v12z"/><rect x="10" y="14" width="4" height="7" fill="#0d1a24"/><path d="M15 5V1l4 1-4 1" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    army: '<path d="M4 4h6l10 10-3 3L7 7z"/><path d="M5 19l5-5 2 2-5 5z"/><path d="M13 5l6-1 1 6" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    special: '<path d="M3 18 2 7l5 4 5-7 5 7 5-4-1 11z"/><rect x="3" y="19" width="18" height="3"/>'
  };
  const icon = (k, col, sz) => '<svg class="ic" viewBox="0 0 24 24" width="' + (sz || 18) + '" height="' + (sz || 18) + '" fill="' + col + '" style="color:' + col + '">' + (IC[k] || "") + "</svg>";

  // ---------- state ----------
  function initOwn() { const o = new Array(SLOTS).fill(false); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) o[y * COLS + x] = true; return o; }
  let S = fresh(), sup = {}, cov = {}, upkeepBase = 0, dirty = true, calc = {};
  function fresh() { return { money: 700, pop: 0, peak: 0, cols: COLS, rows: ROWS, slots: new Array(SLOTS).fill(-1), own: initOwn(), hol: 0, cool: 0, cat: 0, qty: "1", t: 0, won: false, mil: 0, lv: 0, sol: 0, away: 0, conq: [], tank: 0, heli: 0, cb: 0, war: null, raidT: 200, lp: 0, laws: {}, lawsOn: false, goodT: 0, gov: "", tax: 15, bud: { safety: 100, health: 100, edu: 100 }, term: 0, revT: 0, pen: 0, changing: false, hols: [], reqs: [], biz: [], used: {}, invSeen: {}, invCount: 0, reqId: 0, reqT: 30, bizEver: 0, tvq: [], shows: [], tvT: 45, tvId: 0, tvEver: 0 }; }
  function load() { try { const k = SAVEK(); const j = k ? JSON.parse(localStorage.getItem(k) || "null") : null; if (j && j.slots) { const jc = j.cols || 40, jr = j.rows || 25; if (j.slots.length === jc * jr) { COLS = jc; ROWS = jr; SLOTS = COLS * ROWS; S = Object.assign(fresh(), j); S.cols = COLS; S.rows = ROWS; if (!j.own) { S.own = initOwn(); } for (let i = 0; i < SLOTS; i++) if (S.slots[i] >= 0) S.own[i] = true; } } } catch (e) {} }
  let lastSave = 0; function save() { try { const k = SAVEK(); if (k) localStorage.setItem(k, JSON.stringify(S)); } catch (e) {} }

  // ---------- helpers ----------
  const SUF = ["", "K", "M", "B", "T", "Qa", "Qi"];
  function fmt(n) { if (!isFinite(n) || n < 0) n = 0; let i = 0; while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; } return (i ? n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) : Math.floor(n)) + SUF[i]; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function say(t) { const l = $("log"); l.insertAdjacentHTML("afterbegin", "<div>" + t + "</div>"); while (l.children.length > 40) l.lastChild.remove(); }
  let bt = 0; function banner(t, ms) { const b = $("banner"); b.textContent = t; b.style.display = "block"; clearTimeout(bt); bt = setTimeout(() => b.style.display = "none", ms || 3000); }
  function empties() { let n = 0; for (let i = 0; i < SLOTS; i++) if (S.own[i] && S.slots[i] < 0) n++; return n; }
  function ownedN() { let n = 0; for (let i = 0; i < SLOTS; i++) if (S.own[i]) n++; return n; }
  function used() { return ownedN() - empties(); }
  // ---------- buying land from other people ----------
  const OWN1 = ["Maria", "Omar", "Chen", "Priya", "Jack", "Aisha", "Luca", "Nina", "Tom", "Yara", "Ben", "Sofia", "Kofi", "Ivan", "Mei", "Leo"], OWN2 = ["Lopez", "Hassan", "Wei", "Patel", "Brown", "Khan", "Rossi", "Petrov", "Smith", "Okafor", "Garcia", "Tanaka", "Evans", "Silva"];
  const ownerOf = s => OWN1[(s * 7 + 3) % OWN1.length] + " " + OWN2[(s * 5 + 1) % OWN2.length];
  const landPrice = () => 10000;
  // the land is endless: when you own land near an edge, the world grows 10 squares on that side
  function growWorld() {
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let s = 0; s < SLOTS; s++) if (S.own[s]) { const x = s % COLS, y = Math.floor(s / COLS); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return false; const L = x0 < 5 ? 10 : 0, Rr = x1 >= COLS - 5 ? 10 : 0, T = y0 < 5 ? 10 : 0, B = y1 >= ROWS - 5 ? 10 : 0; if (!(L || Rr || T || B)) return false;
    const nc = COLS + L + Rr, nr = ROWS + T + B, ns = new Array(nc * nr).fill(-1), no = new Array(nc * nr).fill(false);
    for (let s = 0; s < SLOTS; s++) { const x = s % COLS, y = Math.floor(s / COLS), n = (y + T) * nc + (x + L); ns[n] = S.slots[s]; no[n] = !!S.own[s]; }
    COLS = nc; ROWS = nr; SLOTS = nc * nr; S.slots = ns; S.own = no; S.cols = nc; S.rows = nr; sel = -1; if (window.CBView) { CBView.setSel(-1); CBView.setGrid(nc, nr); } dirty = true; return true;
  }
  function adjacent(s) { const x = s % COLS, y = Math.floor(s / COLS); return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].some(p => p[0] >= 0 && p[1] >= 0 && p[0] < COLS && p[1] < ROWS && S.own[p[1] * COLS + p[0]]); }
  function buyPlot(s) { if (s < 0 || S.own[s] || !adjacent(s)) return false; const p = landPrice(); if (S.money < p) return false; S.money -= p; S.own[s] = true; growWorld(); return true; }
  function buyNext(n) {
    let bought = 0, spent = 0;
    while (bought < n) { let cx = 0, cy = 0, cn = 0; for (let s = 0; s < SLOTS; s++) if (S.own[s]) { cx += s % COLS; cy += Math.floor(s / COLS); cn++; } cx /= Math.max(1, cn); cy /= Math.max(1, cn); let best = -1, bd = 1e18; for (let s = 0; s < SLOTS; s++) if (!S.own[s] && adjacent(s)) { const dx = (s % COLS) - cx, dy = Math.floor(s / COLS) - cy, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = s; } } if (best < 0) break; const p = landPrice(); if (S.money < p) break; S.money -= p; S.own[best] = true; bought++; spent += p; growWorld(); }
    if (bought) { say("You bought " + bought + " plot" + (bought > 1 ? "s" : "") + " of land for " + fmt(spent) + "."); dirty = true; save(); } return bought;
  }
  function counts() { const c = new Int32Array(ITEMS.length); S.slots.forEach(s => { if (s >= 0) c[s]++; }); return c; }
  let CNT = counts();
  function recalc() { CNT = counts(); CATS.forEach(c => sup[c.k] = 0); upkeepBase = 0; ITEMS.forEach(it => { const n = CNT[it.id]; if (n) { sup[CATS[it.ci].k] += n * it.v; upkeepBase += n * it.cost * 0.0004; } }); dirty = false; }

  // ---------- laws ----------
  const LAWS = [
    ["lowtax", "Low taxes", 2, "People are happier (+5 happiness) but you earn 10% less.", "tax"],
    ["hightax", "High taxes", 2, "You earn 20% more but people are sadder (-8 happiness).", "tax"],
    ["happyhour", "Happy hour", 2, "+5 happiness everywhere.", ""],
    ["freefood", "Free food for all", 3, "Food goes 25% further.", ""],
    ["clean", "Clean air law", 3, "Factory smoke no longer upsets anyone.", ""],
    ["school", "Free schools", 3, "School buildings make double the money.", ""],
    ["tourism", "Tourism law", 3, "Tourists bring 50% more money.", ""],
    ["growth", "Baby boom", 4, "People move in 50% faster.", ""],
    ["cheap", "Builder discount", 4, "Every building costs 15% less.", ""],
    ["holiday", "Longer holidays", 2, "Holiday is ready again after 60 seconds, not 120.", ""],
    ["pay", "Soldier bonus", 3, "Soldiers cost 30% less.", ""],
    ["army", "Strong army law", 4, "Your army is 25% stronger.", ""],
    ["streets", "Safe streets", 3, "Raiders steal much less.", ""],
    ["peace", "Peace treaty", 8, "No more raids on your city.", ""],
    ["council", "Big council", 6, "You earn law points twice as fast.", ""]
  ];
  const GOVS = {
    democracy: ["Democracy", "People vote for a mayor every 10 minutes and a council votes on every law. Happier people (+3) but you must keep approval high.", 600],
    republic: ["Republic", "An elected leader every 15 minutes and a parliament that votes on laws. +2 happiness.", 900],
    monarchy: ["Monarchy", "A king rules for life. No elections and laws pass at once, but they cost 50% more. +5% income. Angry people can revolt.", 0],
    dictatorship: ["Dictatorship", "One strong leader. Laws are cheap and pass at once, army +25%, but people are less happy (-8) and can revolt.", 0]
  };
  const voting = () => S.gov === "democracy" || S.gov === "republic";
  const lawCost = L => Math.max(1, Math.ceil(L[2] * (S.gov === "monarchy" ? 1.5 : S.gov === "dictatorship" ? 0.7 : 1)));
  function election() {
    const a = calc.appr || 0;
    if (a >= 50) { S.lp += 2; banner("ELECTION: you were re-elected with " + Math.round(a) + "% of the votes! +2 law points.", 5000); say("Election won with " + Math.round(a) + "%. +2 law points."); }
    else { const ks = Object.keys(S.laws); for (let i = 0; i < 2 && ks.length; i++) { const k = ks.splice(Math.floor(Math.random() * ks.length), 1)[0]; delete S.laws[k]; } S.pen = 300; banner("ELECTION LOST (" + Math.round(a) + "%). The new government removed some laws and the city is unsettled for 5 minutes.", 6000); say("You lost the election with " + Math.round(a) + "%. Some laws were cancelled."); }
    save();
  }
  function setGov(k) { if (S.gov) { if (S.lp < 5 || k === S.gov) { S.changing = false; return; } S.lp -= 5; } S.changing = false; S.gov = k; S.term = GOVS[k][2]; S.revT = 0; say("Your city is now a " + GOVS[k][0] + "."); banner("New government: " + GOVS[k][0], 3500); save(); }
  let gbuilt = false;
  function buildGov() {
    const el = $("gov"); gbuilt = true;
    el.innerHTML = '<p id="g-lock" class="note"></p><div id="g-pick"></div><div id="g-main" style="display:none"><p id="g-info" style="margin:0 0 6px"></p><div class="need" style="grid-template-columns:78px 1fr 40px"><span>Approval</span><div class="meter"><i id="g-ap"></i></div><span id="g-apv"></span></div><p class="note" id="g-term" style="margin:4px 0"></p><div id="g-sl"></div><p class="note" id="g-bud"></p><button id="g-chg">Change government (5 law points)</button></div>';
    const pick = $("g-pick"); pick.innerHTML = '<p class="note">Choose how your city is ruled:</p>'; Object.keys(GOVS).forEach(k => { const d = document.createElement("div"); d.className = "row"; d.innerHTML = '<div class="nm">' + icon("law", "#c9a0ff", 18) + "<span>" + GOVS[k][0] + '</span></div><div class="btns"><button class="go">Choose</button></div><div class="note">' + GOVS[k][1] + "</div>"; d.querySelector("button").onclick = () => setGov(k); pick.appendChild(d); pick.dataset.n = 1; });
    const sl = $("g-sl"); [["tax", "Tax rate", 5, 40, 1], ["safety", "Police and army budget", 0, 200, 10], ["health", "Health budget", 0, 200, 10], ["edu", "School budget", 0, 200, 10]].forEach(a => { const d = document.createElement("div"); d.style.margin = "5px 0"; d.innerHTML = '<span class="note">' + a[1] + ': <b id="gs-' + a[0] + '"></b></span><br><input type="range" min="' + a[2] + '" max="' + a[3] + '" step="' + a[4] + '" style="width:100%">'; const inp = d.querySelector("input"); inp.id = "gi-" + a[0]; inp.oninput = () => { if (a[0] === "tax") S.tax = +inp.value; else S.bud[a[0]] = +inp.value; }; sl.appendChild(d); });
  }
  function updateGov() {
    const on = S.lawsOn; $("g-lock").style.display = on ? "none" : "block"; if (!on) { $("g-lock").textContent = "Your city needs to be Good first (see Laws). Then you pick a government."; $("g-pick").style.display = "none"; $("g-main").style.display = "none"; return; }
    const pk = !S.gov || S.changing; $("g-pick").style.display = pk ? "block" : "none"; $("g-main").style.display = S.gov && !S.changing ? "block" : "none"; if (pk) return;
    const a = calc.appr || 0, G = GOVS[S.gov];
    $("g-info").innerHTML = icon("law", "#c9a0ff", 18) + " <b>" + G[0] + "</b>";
    $("g-ap").style.width = a + "%"; $("g-ap").style.background = a < 35 ? "#ff7a6a" : a < 55 ? "#ffd54f" : "#5fd4a0"; $("g-apv").textContent = Math.round(a) + "%";
    $("g-term").textContent = G[2] > 0 ? "Next election in " + Math.max(0, Math.ceil(S.term / 60)) + " min (" + Math.max(0, Math.ceil(S.term)) + "s). You need 50% approval to win." : "No elections. " + (S.revT > 0 ? "People are angry! Revolt in " + Math.ceil(120 - S.revT) + "s." : "Keep approval above " + (S.gov === "monarchy" ? 20 : 30) + "% or they will revolt.");
    $("gs-tax").textContent = S.tax + "%"; $("gs-safety").textContent = S.bud.safety + "%"; $("gs-health").textContent = S.bud.health + "%"; $("gs-edu").textContent = S.bud.edu + "%";
    ["tax", "safety", "health", "edu"].forEach(k => { const i = $("gi-" + k); if (document.activeElement !== i) i.value = k === "tax" ? S.tax : S.bud[k]; });
    $("g-bud").textContent = "Services cost " + fmt(calc.spend || 0) + " per second. Higher tax = more money but less happiness and approval.";
    $("g-chg").disabled = S.lp < 5; $("g-chg").onclick = () => { if (S.lp >= 5) S.changing = true; };
  }
  // ---------- inventions and businesses (1,000,000 business names) ----------
  const BADJ = "Golden|Silver|Happy|Lucky|Blue|Red|Green|Rapid|Mighty|Tiny|Giant|Super|Mega|Royal|Bright|Cosmic|Sunny|Stormy|Wild|Cool|Smart|Swift|Brave|Clever|Jolly|Magic|Mystic|Neon|Turbo|Ultra|Epic|Grand|Fresh|Crisp|Cozy|Funky|Zippy|Bold|Noble|Silent|Rocket|Atomic|Solar|Lunar|Polar|Tropical|Desert|Ocean|Forest|Mountain|River|Crystal|Diamond|Ruby|Emerald|Amber|Ivory|Copper|Iron|Velvet|Rusty|Shiny|Sparkly|Fluffy|Bouncy|Wobbly|Speedy|Lazy|Sleepy|Hungry|Dizzy|Giggly|Grumpy|Friendly|Honest|Daring|Fancy|Plain|Prime|Alpha|Omega|Delta|Nova|Stellar|Comet|Thunder|Breezy|Misty|Frosty|Sizzling|Spicy|Sweet|Salty|Tangy|Zesty|Juicy|Crunchy|Lively|Gentle|Merry".split("|");
  const BNOUN = "Dragon|Tiger|Falcon|Panda|Wolf|Fox|Eagle|Shark|Whale|Dolphin|Lion|Bear|Rabbit|Turtle|Owl|Hawk|Cobra|Raven|Otter|Moose|Bison|Gecko|Koala|Lynx|Puma|Rhino|Hippo|Camel|Llama|Parrot|Toucan|Penguin|Walrus|Badger|Beaver|Cricket|Beetle|Hornet|Mantis|Spider|Anchor|Arrow|Bridge|Castle|Compass|Crown|Engine|Feather|Flame|Fountain|Garden|Harbor|Hammer|Island|Jungle|Key|Ladder|Lantern|Mirror|Needle|Orbit|Pearl|Pilot|Planet|Rainbow|Rocket|Sail|Shield|Spark|Summit|Tower|Trail|Tunnel|Valley|Wave|Wheel|Wing|Zebra|Acorn|Apple|Banana|Berry|Cherry|Coconut|Lemon|Mango|Melon|Olive|Peach|Pepper|Pumpkin|Walnut|Biscuit|Cookie|Muffin|Noodle|Pickle|Waffle|Pretzel|Taco".split("|");
  const BGROUPS = [
    ["food", "Bakery|Cafe|Pizzeria|Burger Bar|Ice Cream Shop|Juice Bar|Candy Store|Noodle House"],
    ["shop", "Toy Shop|Bookstore|Bike Shop|Pet Shop|Flower Shop|Fish Market|Barber Shop|Tailor|Hardware Store|Print Shop|Gift Shop|Music Store|Game Store|Shoe Store|Hat Shop|Craft Store|Puzzle Shop|Sports Store"],
    ["fun", "Cinema|Bowling Alley|Arcade|Gym|Dance Studio|Art Gallery|Photo Studio|Theater Company|Circus|Aquarium"],
    ["travel", "Hotel|Hostel|Beach Rentals|Surf School|Ski Rentals|Tour Company|Travel Agency|Taxi Company|Bus Line|Boat Rentals"],
    ["industry", "Robot Factory|Toy Factory|Furniture Maker|Glass Works|Paper Mill|Soap Works|Chocolate Factory|Juice Works|Bottling Plant|Steel Works|Brick Yard|Bike Factory|Shoe Factory|Sawmill|Pottery Works|Rope Works"],
    ["tech", "Tech Lab|Software Studio|Game Studio|Drone Maker|Solar Company|Battery Works|Space Camp"],
    ["farm", "Farm Supply|Greenhouse Co|Fishing Fleet|Bee Farm|Dairy|Egg Farm|Orchard Co|Vegetable Farm"],
    ["school", "Music School|Tutoring Centre|Language School|Science Club|Driving School|Art School"],
    ["health", "Clinic|Dental Care|Vet Clinic|Health Shop|Spa|Yoga Studio"],
    ["service", "Fire Safety Co|Security Company|Builders|Painters|Plumbers|Electricians|Gardeners|Cleaners|Delivery Service|Radio Station|Newspaper"]
  ];
  const BTYPES = [], BCAT = []; BGROUPS.forEach(g => g[1].split("|").forEach(t => { BTYPES.push(t); BCAT.push(g[0]); }));
  const BNAMES = BADJ.length * BNOUN.length * BTYPES.length;
  const bizName = i => BADJ[Math.floor(i / (BNOUN.length * BTYPES.length)) % BADJ.length] + " " + BNOUN[Math.floor(i / BTYPES.length) % BNOUN.length] + " " + BTYPES[i % BTYPES.length];
  const bizType = i => i % BTYPES.length;
  const IADJ = "Self-cleaning|Flying|Solar-powered|Talking|Folding|Glow-in-the-dark|Floating|Waterproof|Rocket-powered|Magnetic|Singing|Invisible|Super-strong|Pocket-sized|Giant|Robot|Jet|Bouncy|Edible|Smart|Wind-up|Rainbow|Unbreakable|Heated|Cooling|Spinning|Whistling|Stretchy|Mini|Turbo".split("|");
  const ITHING = "umbrella|backpack|shoes|bicycle|skateboard|kite|lamp|clock|bottle|spoon|toaster|blanket|pillow|helmet|glasses|hat|door|window|chair|table|bed|bus|boat|balloon|camera|phone|radio|toy car|robot dog|jetpack|watch|ladder|bucket|garden hose|flashlight|kettle|scooter|treehouse|backyard slide|snow sled".split("|");
  const INVN = IADJ.length * ITHING.length, invName = i => IADJ[i % IADJ.length] + " " + ITHING[Math.floor(i / IADJ.length) % ITHING.length];
  const BEFFECT = { food: "Feeds people: more food.", shop: "Shops: more taxes.", fun: "Fun place: people are happier.", travel: "Travel: more tourists.", industry: "Makes things, but adds smoke.", tech: "Clever tech: double profit.", farm: "Grows food for the city.", school: "Teaches people: more taxes.", health: "Helps people: they are happier.", service: "Helps the city: people are happier." };
  const PFIRST = ["Maria", "Omar", "Chen", "Priya", "Jack", "Aisha", "Luca", "Nina", "Tom", "Yara", "Ben", "Sofia", "Kofi", "Ivan", "Mei", "Leo", "Zoe", "Ravi", "Anna", "Sam"], PLAST = ["Lopez", "Hassan", "Wei", "Patel", "Brown", "Khan", "Rossi", "Petrov", "Smith", "Okafor", "Garcia", "Tanaka", "Evans", "Silva", "Novak", "Kim"];
  const QUAL = [["a risky idea", 0.6, 0.45], ["a good idea", 1, 0.1], ["a great idea", 1.5, 0], ["a brilliant idea", 2, 0]];
  // ---------- TV shows (people ask to make one, you approve) ----------
  const TFORMS = [["Cartoon", "fun"], ["Quiz Show", "fun"], ["Cooking Show", "food"], ["Comedy Hour", "fun"], ["Adventure Series", "fun"], ["Science Show", "learn"], ["Talent Show", "fun"], ["Nature Show", "learn"], ["Mystery Series", "fun"], ["Music Show", "fun"], ["Sports Show", "fun"], ["Kids Club", "learn"], ["City News", "news"], ["Game Show", "fun"]];
  const TQ = [["a so-so show", 0.6, 0.5], ["a fun show", 1, 0.15], ["a great show", 1.6, 0.03], ["a hit show", 2.4, 0]];
  const tvTitle = i => "The " + BADJ[i % BADJ.length] + " " + BNOUN[Math.floor(i / BADJ.length) % BNOUN.length] + " " + TFORMS[Math.floor(i / (BADJ.length * BNOUN.length)) % TFORMS.length][0];
  const TVN = BADJ.length * BNOUN.length * TFORMS.length;
  function tvAgg() { let share = 0, hp = 0; S.shows.forEach(s => { share += s.share; hp += s.hp; }); return { share: Math.min(1.5, share), hp: Math.min(10, hp) }; }
  function tvCost() { return Math.max(100, (calc.gross || 0) * 6); }
  function newTv() {
    const n = Math.floor(Math.random() * TVN), q = Math.random(), qi = q < .2 ? 0 : q < .55 ? 1 : q < .88 ? 2 : 3;
    S.tvq.push({ id: ++S.tvId, n, qi, idea: Math.floor(Math.random() * 1e7), who: PFIRST[Math.floor(Math.random() * PFIRST.length)] + " " + PLAST[Math.floor(Math.random() * PLAST.length)], exp: S.t + 150 });
    say("Someone wants to make a TV show. Look at the TV Shows box!");
  }
  function approveTv(id) {
    const i = S.tvq.findIndex(r => r.id === id); if (i < 0) return; const c = tvCost(); if (S.money < c) { banner("Not enough money for the studio", 1800); return; }
    const r = S.tvq.splice(i, 1)[0], Q = TQ[r.qi], f = TFORMS[Math.floor(r.n / (BADJ.length * BNOUN.length)) % TFORMS.length], flop = Math.random() < Q[2];
    S.money -= c; S.tvEver++; S.shows.push({ n: r.n, idea: r.idea, who: r.who, share: 0.003 * Q[1], hp: (f[1] === "fun" ? 0.35 : 0.2) * Q[1], q: r.qi, end: flop ? S.t + 80 + Math.random() * 160 : 0 }); S.shows = S.shows.slice(-100);
    say(r.who + " started " + tvTitle(r.n) + " on TV. Studio cost " + fmt(c) + "."); banner("New TV show: " + tvTitle(r.n), 3000); save(); buildTv();
  }
  function watchTv(n, q, sh, idea, ttl) {
    if (!window.TVP) return; const f = TFORMS[Math.floor(n / (BADJ.length * BNOUN.length)) % TFORMS.length][0];
    TVP.open({ title: ttl || tvTitle(n), n, idea: idea != null ? idea : sh && sh.idea, form: f, adj: BADJ[n % BADJ.length], noun: BNOUN[Math.floor(n / BADJ.length) % BNOUN.length], q, ep: sh ? (sh.eps || 0) + 1 : 1, city: { name: "your city", pop: fmt(S.pop), money: fmt(S.money) }, onEnd: (e, fun) => { if (sh) { sh.eps = e; S.money += Math.max(5, (calc.gross || 0) * (2 + (fun || 0) * .1)); } } });
  }
  function buildIdeas() {
    const el = $("ideas"); if (!el || !window.IDEAS) return; const I = IDEAS, keys = ["hero", "goal", "place", "obstacle", "twist"], lab = ["Hero", "Goal", "Place", "Problem", "Ending"], st = { v: [0, 0, 0, 0, 0], f: 0 };
    el.innerHTML = '<p class="note">The Idea Machine mixes word lists into <b>' + fmt(I.count) + '</b> different show ideas. It is not a chat robot: it only mixes its own lists. Pick your own, or press Surprise me.</p><div id="id-sel"></div><p class="note" id="id-log" style="color:#eef6ff"></p><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><label class="note">Idea number <input id="id-num" type="number" min="1" max="10000000" style="width:110px;background:#07111a;color:#eef6ff;border:2px solid #3a6a94;border-radius:8px;padding:3px 6px"></label><select id="id-form" style="background:#1d3a54;color:#eef6ff;border:2px solid #3a6a94;border-radius:8px;padding:4px"></select></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button id="id-rnd">Surprise me</button><button id="id-watch" class="go">Watch it</button><button id="id-pitch">Pitch it as a TV show</button></div>';
    const box = $("id-sel"); box.style.cssText = "display:grid;grid-template-columns:70px 1fr;gap:4px 6px;align-items:center;margin-bottom:6px";
    keys.forEach((k, i) => { const l = document.createElement("span"); l.className = "note"; l.textContent = lab[i]; const s = document.createElement("select"); s.id = "id-" + k; s.style.cssText = "background:#1d3a54;color:#eef6ff;border:2px solid #3a6a94;border-radius:8px;padding:3px;min-width:0"; I.lists[k].forEach((w, j) => { const o = document.createElement("option"); o.value = j; o.textContent = I.cap(w); s.appendChild(o); }); s.onchange = () => { st.v[i] = +s.value; sync(); }; box.appendChild(l); box.appendChild(s); });
    const fs = $("id-form"); TFORMS.forEach((f, i) => { const o = document.createElement("option"); o.value = i; o.textContent = f[0]; fs.appendChild(o); }); fs.onchange = () => { st.f = +fs.value; };
    function idx() { return I.toIndex(...st.v); }
    function sync() { $("id-log").textContent = I.logline(I.fromIndex(idx())); $("id-num").value = idx() + 1; }
    function setIdx(n) { const d = I.fromIndex(n); st.v = [d.h, d.g, d.p, d.o, d.t]; keys.forEach((k, i) => { $("id-" + k).value = st.v[i]; }); sync(); }
    $("id-num").onchange = () => setIdx((+$("id-num").value || 1) - 1); $("id-rnd").onclick = () => setIdx(Math.floor(Math.random() * I.count));
    const nOf = () => st.f * (BADJ.length * BNOUN.length) + Math.floor(Math.random() * BADJ.length * BNOUN.length);
    $("id-watch").onclick = () => { const n = nOf(); watchTv(n, 2, null, idx()); };
    $("id-pitch").onclick = () => { if (S.tvq.length >= 6) { banner("Too many TV makers waiting", 1800); return; } S.tvq.push({ id: ++S.tvId, n: nOf(), qi: 2, idea: idx(), who: "You (the mayor)", exp: S.t + 300 }); say("You pitched a new TV show. Say Yes to make it!"); buildTv(); };
    setIdx(Math.floor(Math.random() * I.count));
  }
  function buildSfx() {
    const el = $("sfxl"); if (!el || !window.SFX) return; const L = SFX.list;
    el.innerHTML = '<p class="note"><b>' + L.length + '</b> sound effects, all made in code. Click one to hear it.</p><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px"><input id="sfq" placeholder="Search sounds" style="flex:1;min-width:110px;background:#07111a;color:#eef6ff;border:2px solid #3a6a94;border-radius:8px;padding:4px 8px"><select id="sfc" style="background:#1d3a54;color:#eef6ff;border:2px solid #3a6a94;border-radius:8px;padding:4px"></select><button id="sfr">Random</button></div><div id="sfl" style="display:flex;flex-wrap:wrap;gap:4px;max-height:260px;overflow:auto"></div>';
    const sel = $("sfc"); sel.innerHTML = '<option value="">All kinds</option>' + SFX.cats().map(c => '<option>' + c + '</option>').join("");
    function draw() { const q = $("sfq").value.toLowerCase(), c = sel.value, box = $("sfl"); box.innerHTML = ""; let n = 0; L.forEach(s => { if ((c && s.cat !== c) || (q && s.name.toLowerCase().indexOf(q) < 0)) return; n++; const b = document.createElement("button"); b.textContent = s.name; b.style.cssText = "font-size:12px;padding:3px 7px"; b.onclick = () => SFX.play(s.id); box.appendChild(b); }); if (!n) box.innerHTML = '<p class="note">No sounds match.</p>'; }
    $("sfq").oninput = draw; sel.onchange = draw; $("sfr").onclick = () => SFX.play(Math.floor(Math.random() * L.length)); draw();
  }
  function rejectTv(id) { const i = S.tvq.findIndex(r => r.id === id); if (i < 0) return; const r = S.tvq.splice(i, 1)[0]; say(r.who + " put " + tvTitle(r.n) + " back in the drawer."); buildTv(); }
  function tvStep(dt) {
    S.tvT -= dt; if (S.tvT <= 0) { S.tvT = 45 + Math.random() * 60; if (S.pop >= 50 && S.tvq.length < 4) { newTv(); buildTv(); } }
    const b = S.tvq.length; S.tvq = S.tvq.filter(r => r.exp > S.t); if (S.tvq.length !== b) { say("A TV maker got tired of waiting and left."); buildTv(); }
    const nb = S.shows.length; S.shows = S.shows.filter(s => { if (s.end && S.t > s.end) { say(tvTitle(s.n) + " was cancelled. Nobody watched it."); return false; } return true; }); if (S.shows.length !== nb) buildTv();
  }
  function buildTv() {
    const el = $("tv"); if (!el) return; el.innerHTML = '<p class="note" id="t-info"></p><p style="margin:6px 0 2px"><b>People asking to make a TV show</b></p><div id="t-req" style="display:flex;flex-direction:column;gap:5px"></div><p style="margin:8px 0 2px"><b>On TV now</b></p><div id="t-on" style="display:flex;flex-direction:column;gap:4px;max-height:200px;overflow:auto"></div>';
    const rq = $("t-req"); if (!S.tvq.length) rq.innerHTML = '<p class="note">Nobody is waiting. TV makers come every minute or so once you have 50 people.</p>';
    S.tvq.forEach(r => {
      const row = document.createElement("div"); row.className = "row"; const nm = document.createElement("div"); nm.className = "nm"; nm.innerHTML = icon("tv", "#7ec8ff", 20); const sp = document.createElement("span"); sp.textContent = tvTitle(r.n); nm.appendChild(sp);
      const bt = document.createElement("div"); bt.className = "btns"; const a = document.createElement("button"); a.className = "go"; a.textContent = "Yes"; a.dataset.tvy = r.id; a.onclick = () => approveTv(r.id); const b = document.createElement("button"); b.textContent = "No"; b.onclick = () => rejectTv(r.id); const w = document.createElement("button"); w.textContent = "Preview"; w.onclick = () => watchTv(r.n, r.qi, null, r.idea); bt.appendChild(w); bt.appendChild(a); bt.appendChild(b);
      const ds = document.createElement("div"); ds.className = "note"; ds.textContent = r.who + ' says: "May I make ' + tvTitle(r.n) + "? It will be " + TQ[r.qi][0] + '." ' + (window.IDEAS && r.idea != null ? "The story: " + IDEAS.logline(IDEAS.fromIndex(r.idea)) + " " : ""); const tl = document.createElement("span"); tl.className = "rt"; tl.dataset.exp = r.exp; ds.appendChild(tl);
      row.appendChild(nm); row.appendChild(bt); row.appendChild(ds); rq.appendChild(row);
    });
    const op = $("t-on"); if (!S.shows.length) op.innerHTML = '<p class="note">No shows yet.</p>';
    S.shows.slice().reverse().slice(0, 20).forEach(s => { const row = document.createElement("div"); row.className = "row"; const nm = document.createElement("div"); nm.className = "nm"; nm.innerHTML = icon("tv", "#5fd4a0", 18); const sp = document.createElement("span"); sp.textContent = tvTitle(s.n); nm.appendChild(sp); const ds = document.createElement("div"); ds.className = "note"; ds.textContent = s.who + " - " + TQ[s.q][0] + " - +" + (s.share * 100).toFixed(2) + "% income - " + (s.eps || 0) + " episodes watched" + (s.end ? " (might get cancelled)" : ""); const wb = document.createElement("div"); wb.className = "btns"; const wg = document.createElement("button"); wg.className = "go"; wg.textContent = "Watch"; wg.onclick = () => watchTv(s.n, s.q, s); wb.appendChild(wg); row.appendChild(nm); row.appendChild(wb); row.appendChild(ds); op.appendChild(row); });
  }
  function updateTv() {
    const e = $("t-info"); if (!e) return; const ag = tvAgg(); e.innerHTML = "On TV now: <b>" + S.shows.length + "</b> - Made ever: <b>" + S.tvEver + "</b> - Possible shows: <b>" + fmt(TVN) + "</b><br>Studio costs <b>" + fmt(tvCost()) + "</b> per show. TV adds <b>+" + (ag.share * 100).toFixed(1) + "%</b> income and makes people happier.";
    document.querySelectorAll("#t-req .rt").forEach(s => { s.textContent = " (leaves in " + Math.max(0, Math.ceil(+s.dataset.exp - S.t)) + "s)"; });
  }
  function bizAgg() { let share = 0, hp = 0, pol = 0, farm = 0; const tv = tvAgg(); share += tv.share; hp += tv.hp; S.biz.forEach(b => { share += b.share; const c = BCAT[bizType(b.n)]; if (c === "fun" || c === "health" || c === "service") hp += 0.25; if (c === "industry") pol += 0.8; if (c === "farm" || c === "food") farm += 0.01; }); return { share: Math.min(4, share), hp: Math.min(22, hp), pol: Math.min(12, pol), farm: Math.min(0.25, farm) }; }
  function newRequest() {
    let n, tries = 0; do { n = Math.floor(Math.random() * BNAMES); tries++; } while (S.used[n] && tries < 20);
    const inv = Math.floor(Math.random() * INVN), q = Math.random(), qi = q < .2 ? 0 : q < .6 ? 1 : q < .9 ? 2 : 3;
    S.reqs.push({ id: ++S.reqId, n, inv, qi, who: PFIRST[Math.floor(Math.random() * PFIRST.length)] + " " + PLAST[Math.floor(Math.random() * PLAST.length)], exp: S.t + 150 });
    if (!S.invSeen[inv]) { S.invSeen[inv] = true; S.invCount++; } say("An inventor wants to open a business. Look at the Businesses box!");
  }
  function approve(id) {
    const i = S.reqs.findIndex(r => r.id === id); if (i < 0) return; const r = S.reqs.splice(i, 1)[0], cat = BCAT[bizType(r.n)], Q = QUAL[r.qi]; S.used[r.n] = 1; S.bizEver++;
    const share = 0.004 * Q[1] * (cat === "tech" ? 2 : 1), fail = Math.random() < Q[2], fee = Math.max(50, (calc.gross || 0) * 8);
    S.money += fee; S.biz.push({ n: r.n, inv: r.inv, who: r.who, share, cat, end: fail ? S.t + 60 + Math.random() * 180 : 0 }); S.biz = S.biz.slice(-200);
    say(r.who + " opened " + bizName(r.n) + ". Permit fee " + fmt(fee) + "."); banner("New business: " + bizName(r.n), 3000); save(); buildBiz();
  }
  function reject(id) { const i = S.reqs.findIndex(r => r.id === id); if (i < 0) return; const r = S.reqs.splice(i, 1)[0]; say(r.who + " went home sadly with the " + invName(r.inv) + "."); buildBiz(); }
  function bizStep(dt) {
    S.reqT -= dt; if (S.reqT <= 0) { S.reqT = 40 + Math.random() * 50; if (S.pop >= 30 && S.reqs.length < 5) { newRequest(); buildBiz(); } }
    const before = S.reqs.length; S.reqs = S.reqs.filter(r => r.exp > S.t); if (S.reqs.length !== before) { say("An inventor got tired of waiting and left."); buildBiz(); }
    const nb = S.biz.length; S.biz = S.biz.filter(b => { if (b.end && S.t > b.end) { say(bizName(b.n) + " closed down. Not every idea works."); return false; } return true; }); if (S.biz.length !== nb) buildBiz();
  }
  let bsig = "";
  function buildBiz() {
    const el = $("biz"); if (!el) return; el.innerHTML = '<p class="note" id="b-info"></p><p style="margin:6px 0 2px"><b>People asking to open a business</b></p><div id="b-req" style="display:flex;flex-direction:column;gap:5px"></div><p style="margin:8px 0 2px"><b>Open businesses</b></p><div id="b-open" style="display:flex;flex-direction:column;gap:4px;max-height:230px;overflow:auto"></div>';
    const rq = $("b-req"); if (!S.reqs.length) rq.innerHTML = '<p class="note">Nobody is waiting right now. Inventors come every minute or so once you have 30 people.</p>';
    S.reqs.forEach(r => {
      const row = document.createElement("div"); row.className = "row"; const nm = document.createElement("div"); nm.className = "nm"; nm.innerHTML = icon("invent", "#ffd54f", 20); const sp = document.createElement("span"); sp.textContent = bizName(r.n); nm.appendChild(sp);
      const bt = document.createElement("div"); bt.className = "btns"; const a = document.createElement("button"); a.className = "go"; a.textContent = "Yes"; a.onclick = () => approve(r.id); const b = document.createElement("button"); b.textContent = "No"; b.onclick = () => reject(r.id); bt.appendChild(a); bt.appendChild(b);
      const ds = document.createElement("div"); ds.className = "note"; ds.textContent = r.who + ' says: "I invented a ' + invName(r.inv) + "! It is " + QUAL[r.qi][0] + '. May I open my business, ' + bizName(r.n) + '?" ' + BEFFECT[BCAT[bizType(r.n)]]; const tl = document.createElement("span"); tl.className = "rt"; tl.dataset.exp = r.exp; ds.appendChild(tl);
      row.appendChild(nm); row.appendChild(bt); row.appendChild(ds); rq.appendChild(row);
    });
    const op = $("b-open"); if (!S.biz.length) op.innerHTML = '<p class="note">No businesses yet.</p>';
    S.biz.slice().reverse().slice(0, 25).forEach(b => { const row = document.createElement("div"); row.className = "row"; const nm = document.createElement("div"); nm.className = "nm"; nm.innerHTML = icon("shops", "#ff9a3c", 18); const sp = document.createElement("span"); sp.textContent = bizName(b.n); nm.appendChild(sp); const ds = document.createElement("div"); ds.className = "note"; ds.textContent = b.who + " - " + invName(b.inv) + " - makes +" + (b.share * 100).toFixed(2) + "% of city income" + (b.end ? " (might not last)" : ""); row.appendChild(nm); row.appendChild(document.createElement("div")); row.appendChild(ds); op.appendChild(row); });
  }
  function updateBiz() {
    const e = $("b-info"); if (!e) return; const ag = bizAgg(); e.innerHTML = "Open now: <b>" + S.biz.length + "</b> - Opened ever: <b>" + S.bizEver + "</b> - Business names: <b>" + fmt(BNAMES) + "</b> possible, <b>" + Object.keys(S.used).length + "</b> used - Inventions seen: <b>" + S.invCount + " / " + fmt(INVN) + "</b><br>Businesses add <b>+" + (ag.share * 100).toFixed(1) + "%</b> to your income.";
    document.querySelectorAll("#b-req .rt").forEach(s => { s.textContent = " (leaves in " + Math.max(0, Math.ceil(+s.dataset.exp - S.t)) + "s)"; });
  }
  // ---------- calendar and public holidays ----------
  const MONTH = 50, YEAR = MONTH * 12, HLEN = 20, MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const HTYPES = { party: ["Big party", "Happiness +8, but 15% less money."], rest: ["Day of rest", "Happiness +12, but 40% less money."], tourism: ["Tourism festival", "Tourists bring double money, +3 happiness."], market: ["Market day", "Shops make double money, +2 happiness."], harvest: ["Harvest festival", "Food goes 30% further, +3 happiness."], army: ["Soldier day", "Army 40% stronger, +2 happiness."] };
  const HBONUS = { party: 8, rest: 12, tourism: 3, market: 2, harvest: 3, army: 2 };
  let lastHolKey = "";
  const month = () => Math.floor((S.t % YEAR) / MONTH), year = () => Math.floor(S.t / YEAR) + 1, calKey = () => year() + ":" + month();
  function activeHol() { if (!S.hols || !S.hols.length || S.t % MONTH >= HLEN) return null; const m = month(); return S.hols.find(x => x.m === m) || null; }
  const maxHols = () => 3 + Math.floor(levelOf(S.peak) / 30);
  const holCost = () => Math.round(Math.max(500, (calc.gross || 0) * 30));
  function addHol(n, m, type) {
    n = (n || "").replace(/[<>&"]/g, "").trim().slice(0, 24); if (!n) { say("Give your holiday a name first."); return; } if (S.hols.length >= maxHols()) { say("You can only have " + maxHols() + " holidays for now. Reach a higher level for more."); return; }
    if (S.hols.some(x => x.m === m)) { say("You already have a holiday in " + MN[m] + "."); return; } const c = holCost(); if (S.money < c) { say("A new holiday costs " + fmt(c) + "."); return; }
    S.money -= c; S.hols.push({ n, m, type }); S.hols.sort((a, b) => a.m - b.m); say("New public holiday: " + n + " in " + MN[m] + "."); banner("New public holiday: " + n, 3000); save(); buildHols();
  }
  function delHol(i) { const h = S.hols.splice(i, 1)[0]; if (h) say("Holiday " + h.n + " was cancelled."); save(); buildHols(); }
  function buildHols() {
    const el = $("hols"); el.innerHTML = '<p class="note" id="h-cal"></p><div id="h-list" style="display:flex;flex-direction:column;gap:4px;margin:6px 0"></div><div style="display:flex;flex-direction:column;gap:5px"><input id="h-name" maxlength="24" placeholder="Holiday name, for example Sun Day" style="width:100%"><div style="display:flex;gap:6px"><select id="h-mon" style="flex:1"></select><select id="h-type" style="flex:1"></select></div><p class="note" id="h-desc" style="margin:0"></p><button id="h-add" class="go">Create holiday</button></div>';
    MN.forEach((n, i) => { const o = document.createElement("option"); o.value = i; o.textContent = n; $("h-mon").appendChild(o); });
    Object.keys(HTYPES).forEach(k => { const o = document.createElement("option"); o.value = k; o.textContent = HTYPES[k][0]; $("h-type").appendChild(o); });
    $("h-type").onchange = () => { $("h-desc").textContent = HTYPES[$("h-type").value][1]; }; $("h-desc").textContent = HTYPES.party[1];
    $("h-add").onclick = () => addHol($("h-name").value, +$("h-mon").value, $("h-type").value);
    const lst = $("h-list"); S.hols.forEach((h, i) => { const row = document.createElement("div"); row.className = "row"; const nm = document.createElement("div"); nm.className = "nm"; nm.innerHTML = icon("fun", "#ff6fb0", 18); const sp = document.createElement("span"); sp.textContent = h.n; nm.appendChild(sp); const btn = document.createElement("div"); btn.className = "btns"; const b = document.createElement("button"); b.textContent = "Cancel"; b.onclick = () => delHol(i); btn.appendChild(b); const ds = document.createElement("div"); ds.className = "note"; ds.textContent = MN[h.m] + " - " + HTYPES[h.type][0] + ". " + HTYPES[h.type][1]; row.appendChild(nm); row.appendChild(btn); row.appendChild(ds); lst.appendChild(row); });
    if (!S.hols.length) lst.innerHTML = '<p class="note">No public holidays yet. Make one below!</p>';
  }
  function updateHols() { const e = $("h-cal"); if (!e) return; const ah = activeHol(), n = S.hols.length; e.innerHTML = "Year <b>" + year() + "</b>, <b>" + MN[month()] + "</b>" + (ah ? ' - <b class="good">Today is ' + ah.n + "!</b>" : "") + ". Holidays: " + n + " / " + maxHols() + ". A new one costs <b>" + fmt(holCost()) + "</b>. Each month lasts " + MONTH + " seconds and a holiday lasts " + HLEN + " seconds."; $("h-add").disabled = S.hols.length >= maxHols() || S.money < holCost(); }
  const law = k => !!(S.laws && S.laws[k]);
  const costOf = it => Math.max(1, Math.round(it.cost * (law("cheap") ? 0.85 : 1)));
  const isGood = () => calc.h >= 70 && calc.hunger < 10 && S.pop >= 100;
  function enact(k) {
    const L = LAWS.find(l => l[0] === k), c = L && lawCost(L); if (!L || !S.gov || law(k) || S.lp < c) return;
    if (voting()) { const sup2 = (calc.appr || 0) + (Math.random() * 30 - 15); if (sup2 < 50) { S.lp -= Math.floor(c / 2); say("Parliament voted NO on " + L[1] + " (" + Math.round(sup2) + "% yes). You lost " + Math.floor(c / 2) + " law points."); banner("Parliament voted NO on " + L[1] + ". Make people happier and try again.", 3500); save(); return; } say("Parliament voted YES on " + L[1] + " (" + Math.round(sup2) + "% yes)."); }
    LAWS.forEach(o => { if (o[4] && o[4] === L[4] && law(o[0])) delete S.laws[o[0]]; }); S.lp -= c; S.laws[k] = true; say("New law: " + L[1] + "."); banner("New law: " + L[1], 3000); dirty = true; save(); }
  function repeal(k) { if (law(k)) { delete S.laws[k]; say("Law removed."); save(); } }
  let lrows = [];
  function buildLaws() {
    const el = $("laws"); el.innerHTML = '<p id="l-lock" class="note"></p><div id="l-main"><p id="l-info" style="margin:0 0 6px"></p><div id="l-list" style="display:flex;flex-direction:column;gap:4px;max-height:320px;overflow:auto"></div></div>'; lrows = [];
    LAWS.forEach(L => { const row = document.createElement("div"); row.className = "row"; row.innerHTML = '<div class="nm">' + icon("law", "#c9a0ff", 18) + "<span>" + L[1] + '</span></div><div class="btns"><button class="go">Make law</button><button>Remove</button></div><div class="note">' + L[3] + " <b class=\"lc\"></b></div>"; const bs = row.querySelectorAll("button"); bs[0].onclick = () => enact(L[0]); bs[1].onclick = () => repeal(L[0]); $("l-list").appendChild(row); lrows.push({ L, row, mk: bs[0], rm: bs[1] }); });
  }
  function updateLaws() {
    const on = S.lawsOn; $("l-lock").style.display = on ? "none" : "block"; $("l-main").style.display = on ? "block" : "none";
    if (!on) { $("l-lock").innerHTML = icon("law", "#9bb6cf", 20) + " Laws start when you have a <b>good city</b>: at least 100 people, happiness 70% or more and no hunger. Keep it that way for a minute. Good time so far: " + Math.floor(S.goodT) + "s of 60s."; return; }
    const rt = calc.h >= 90 && calc.hunger < 5 ? "Great" : isGood() ? "Good" : calc.h >= 40 ? "Okay" : "Bad";
    $("l-info").innerHTML = "City rating: <b>" + rt + "</b>" + (rt === "Great" ? " (+5% income)" : "") + " - Law points: <b>" + Math.floor(S.lp) + "</b><br><span class='note'>You get 1 law point every " + (law("council") ? 22 : 45) + " seconds while your city is Good or Great.</span>";
    lrows.forEach(r => { const has = law(r.L[0]); r.row.querySelector(".lc").textContent = "Costs " + lawCost(r.L) + " law points" + (voting() ? " (needs a vote)" : "") + "."; r.mk.disabled = has || !S.gov || S.lp < lawCost(r.L); r.mk.textContent = has ? "Active" : "Make law"; r.rm.style.display = has ? "" : "none"; r.row.style.borderLeft = has ? "4px solid #c9a0ff" : "none"; });
  }
  // ---------- build / sell ----------
  function nFor(it, sell) {
    const q = S.qty; if (sell) { const have = CNT[it.id]; return q === "max" ? have : Math.min(have, +q); }
    const room = empties(), afford = Math.floor(S.money / costOf(it)); return Math.max(0, Math.min(room, afford, q === "max" ? 1e9 : +q));
  }
  function build(id) {
    const it = ITEMS[id]; if (levelOf(S.peak) < it.lvl) return; const n = nFor(it, false); if (n < 1) return;
    let left = n; for (let i = 0; i < SLOTS && left > 0; i++) if (S.own[i] && S.slots[i] < 0) { S.slots[i] = id; left--; }
    S.money -= n * costOf(it); dirty = true; recalc(); save(); drawAll(); updateList();
  }
  function sell(id) {
    const it = ITEMS[id], n = nFor(it, true); if (n < 1) return; let left = n;
    for (let i = SLOTS - 1; i >= 0 && left > 0; i--) if (S.slots[i] === id) { S.slots[i] = -1; left--; }
    S.money += n * it.cost * 0.5; dirty = true; recalc(); save(); drawAll(); updateList();
  }

  // ---------- simulation ----------
  function step(dt) {
    if (dirty) recalc();
    const pe = Math.max(0, S.pop - 8);
    bizStep(dt); tvStep(dt); const ag = bizAgg();
    const ah = activeHol(), at = ah ? ah.type : "";
    if (ah && lastHolKey !== calKey()) { lastHolKey = calKey(); say("Public holiday: " + ah.n + "!"); banner("Happy " + ah.n + "! " + HTYPES[at][1], 4500); } else if (!ah) lastHolKey = "";
    const bud = { safety: S.bud.safety / 100, health: S.bud.health / 100, education: S.bud.edu / 100 };
    CATS.forEach(c => { cov[c.k] = (!c.need || pe <= 0) ? 1 : Math.min(1, sup[c.k] * (c.k === "food" && law("freefood") ? 1.25 : 1) * (c.k === "food" && at === "harvest" ? 1.3 : 1) * (c.k === "food" ? 1 + ag.farm : 1) * (bud[c.k] || 1) / (pe * c.need)); });
    const hunger = 100 * (1 - cov.food);
    // realism: jobs (are there enough workplaces?), traffic jams (not enough roads and transport) and smog (factories + car exhaust, cleaned by nature)
    const jam = clamp(1 - cov.transport, 0, 1), workers = pe * 0.5;
    const jobSup = sup.industry + sup.shops * 0.8 + (sup.health + sup.education + sup.fun + sup.safety + sup.vacation + sup.transport) * 0.3;
    const emp = workers > 0 ? Math.min(1, jobSup / workers) : 1;
    const polLoad = sup.industry * 0.4 + pe * 0.08 * jam, polR = Math.min(1, Math.max(0, polLoad - sup.nature) / Math.max(1, pe * 0.3)), polPen = 20 * polR;
    let h = 0; CATS.forEach(c => { h += c.w * cov[c.k]; });
    h = clamp(h - 14 * (1 - emp) - (law("clean") ? 0 : polPen + ag.pol) + ag.hp + 10 * cov.special + (S.hol > 0 ? 20 : 0) + (law("lowtax") ? 5 : 0) - (law("hightax") ? 8 : 0) + (law("happyhour") ? 5 : 0) + (ah ? HBONUS[at] : 0) - (S.tax - 15) * 0.4 + ({ democracy: 3, republic: 2, dictatorship: -8 }[S.gov] || 0), 0, 100);
    const appr = clamp(h * 0.7 + (100 - hunger) * 0.2 + cov.safety * 10 - (S.tax - 15) * 1.0, 0, 100);
    const tax = S.pop * 0.5 * (h / 100) * (1 + (law("school") ? 1 : 0.5) * cov.education) * (S.tax / 15) * (0.6 + 0.4 * emp);
    const jobs = Math.min(sup.industry, S.pop * 0.5) * 0.8;
    const shops = Math.min(sup.shops, S.pop * 0.6) * 0.4 * (h / 100) * (at === "market" ? 2 : 1);
    const tour = h >= 30 ? Math.min(sup.vacation, Math.max(S.pop, 10) * 0.3) * 2 * (law("tourism") ? 1.5 : 1) * (at === "tourism" ? 2 : 1) : 0;
    let gross = (tax + jobs + shops + tour) * (1 - 0.15 * jam) * (1 + 0.5 * cov.special) * (1 + 0.01 * S.conq.length) * (S.hol > 0 ? 0.5 : 1) * (law("lowtax") ? 0.9 : 1) * (law("hightax") ? 1.2 : 1) * (h >= 90 && hunger < 5 ? 1.05 : 1) * (S.gov === "monarchy" ? 1.05 : 1) * (1 + ag.share) * (S.pen > 0 ? 0.9 : 1) * (S.war && S.war.mil ? 1 - Math.min(.5, S.war.mil / Math.max(1, S.pop) * .8) : 1) * (at === "party" ? 0.85 : at === "rest" ? 0.6 : 1);
    const spend = gross * 0.02 * (S.bud.safety + S.bud.health + S.bud.edu) / 100;
    const net = gross - upkeepBase - spend;
    S.money = Math.max(0, S.money + net * dt);
    const cap = Math.min(MAXPOP, sup.housing);
    if (S.pop < cap && h >= 25 && hunger < 30) S.pop = Math.min(cap, S.pop + (S.pop * 0.02 + 1) * (h / 100) * (law("growth") ? 1.5 : 1) * dt);
    if (S.pop > cap) S.pop = Math.max(cap, S.pop - Math.max(1, (S.pop - cap) * 0.2) * dt);
    if ((hunger >= 50 || h < 15) && S.pop > 0) S.pop = Math.max(0, S.pop - S.pop * 0.01 * dt);
    S.pop = clamp(S.pop, 0, MAXPOP); if (S.pop > S.peak) S.peak = S.pop;
    if (S.hol > 0) S.hol = Math.max(0, S.hol - dt); if (S.cool > 0) S.cool = Math.max(0, S.cool - dt);
    S.t += dt;
    calc = { h, hunger, net, gross, cap, polPen, appr, spend, emp, jam, pol: law("clean") ? polR * 0.4 : polR };
    if (S.pen > 0) S.pen = Math.max(0, S.pen - dt);
    if (S.gov) {
      const G = GOVS[S.gov];
      if (G[2] > 0 && S.pop >= 20) { S.term -= dt; if (S.term <= 0) { S.term = G[2]; election(); } }
      const thr = S.gov === "monarchy" ? 20 : S.gov === "dictatorship" ? 30 : 0;
      if (thr && appr < thr && S.pop >= 20) { S.revT += dt; if (S.revT >= 120) { S.revT = 0; const lm = S.money * 0.3; S.money -= lm; S.pop *= 0.75; banner("REVOLT! Angry people rioted. You lost " + fmt(lm) + " money and a quarter of your people.", 5000); say("The people revolted against your rule."); } } else S.revT = Math.max(0, S.revT - dt);
    }
    if (isGood()) { S.goodT += dt; if (!S.lawsOn && S.goodT >= 60) { S.lawsOn = true; S.lp += 2; banner("Your people love your city! You can now make LAWS. 2 law points to start.", 5000); say("Laws are open. You got 2 law points."); } if (S.lawsOn) S.lp += dt / (law("council") ? 22 : 45); }
    S.sol = Math.min(S.sol, solCap());
    if (S.war) { S.war.t += dt; if (S.war.t >= S.war.dur) resolveWar(); }
    if (S.peak >= WARPOP) { S.raidT -= dt; if (S.raidT <= 0) { S.raidT = 150 + Math.random() * 150; raid(); } }
    const MIL = [100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 5e10]; while (S.mil < MIL.length && S.peak >= MIL[S.mil]) { const m = MIL[S.mil]; S.mil++; say("Your city reached " + fmt(m) + " people!"); banner("Population " + fmt(m) + "!"); }
    if (!S.won && S.pop >= MAXPOP - 1) { S.won = true; banner("100 BILLION PEOPLE! Your city is the biggest ever!", 8000); say("You reached the maximum of 100 billion people!"); }
  }

  // ---------- war: 300 territories, 4 levels ----------
  const TIERS = [
    { n: "Easy", lo: 100, hi: 250, cnt: 90, col: "#5fd4a0", loot: 1 },
    { n: "Medium", lo: 250, hi: 500, cnt: 90, col: "#ffd54f", loot: 2 },
    { n: "Hard", lo: 500, hi: 1000, cnt: 70, col: "#ff9a4a", loot: 4 },
    { n: "Extreme", lo: 1000, hi: 5000, cnt: 50, col: "#ff5a5a", loot: 8 }
  ];
  const TA = "Red|Iron|Storm|Black|Gold|Ash|Frost|Dune|Thorn|Sky|Stone|Ember|Wolf|Shadow|Sun|Bone|Crow|Steel|Night|Dragon|Moss|Salt|Hollow|Silver|Copper".split("|"), TN = "rock|port|vale|fen|mere|gate|holm|mark|wick|reach|helm|cliff|den|moor|spire|hill|haven|gard|fall|rest".split("|");
  const TERR = []; TIERS.forEach((t, ti) => { for (let k = 0; k < t.cnt; k++) { const i = TERR.length, nm = (i * 37 + 11) % 500; TERR.push({ i, tier: ti, k, name: TA[nm % 25] + TN[Math.floor(nm / 25)], n: Math.round(t.lo + (t.hi - t.lo) * k / (t.cnt - 1)), tank: ti === 2 ? 2 : ti === 3 ? 4 : 0, heli: ti === 3 ? 3 : 0, boss: i === 299 ? "WARLORD" : "" }); } });
  const WARPOP = 1000, TANKP = 30, HELIP = 90, TANKC = 6, HELIC = 15;
  const CBH = [null, { cost: 1e6, pow: 1500, n: "Crime Bot" }, { cost: 2e6, pow: 4000, n: "Crime Bot and his team" }];
  const solCap = () => Math.min(S.pop * 0.5, 10 + (sup.military || 0));
  const solCost = () => Math.round((15 + levelOf(S.peak) * 10) * (law("pay") ? 0.7 : 1));
  const armyMult = () => (1 + Math.min(1, (sup.safety || 0) / Math.max(1, S.pop * 0.5))) * (law("army") ? 1.25 : 1) * (S.gov === "dictatorship" ? 1.25 : 1) * (activeHol() && activeHol().type === "army" ? 1.4 : 1);
  const UN = { s: { c: () => solCost(), sz: 1 }, t: { c: () => solCost() * 20, sz: TANKC }, h: { c: () => solCost() * 55, sz: HELIC } };
  const capUsed = () => S.sol + S.away + TANKC * ((S.tank || 0) + (S.war ? S.war.tank || 0 : 0)) + HELIC * ((S.heli || 0) + (S.war ? S.war.heli || 0 : 0));
  const rawPow = () => S.sol + (S.tank || 0) * TANKP + (S.heli || 0) * HELIP;
  function trainN(k) { const u = UN[k], room = Math.max(0, Math.floor((solCap() - capUsed()) / u.sz)), aff = Math.floor(S.money / u.c()), q = (S.tq || "10") === "max" ? 1e12 : +(S.tq || 10); return Math.max(0, Math.min(room, aff, q)); }
  function train(k) { k = k || "s"; const n = trainN(k); if (n < 1) return; S.money -= n * UN[k].c(); if (k === "s") S.sol += n; else if (k === "t") S.tank = (S.tank || 0) + n; else S.heli = (S.heli || 0) + n; save(); }
  const militiaN = () => Math.floor(S.pop * (S.cp == null ? 10 : S.cp) / 100);
  const clampN = (x, a, b) => Math.max(a, Math.min(b, x));
  function battleCfg(w, result) { const t = TERR[w.i]; return { name: t.name, tier: t.tier, win: w.win, dur: w.dur, endYou: w.win ? w.surv : 0, endFoe: w.win ? 0 : clampN(1 - w.pow / w.str, .1, .9), you: { sol: w.sent, tank: w.tank || 0, heli: w.heli || 0, bot: w.cb || 0, mil: w.mil || 0 }, foe: { n: t.n, tank: t.tank, heli: t.heli, boss: t.boss }, getT: () => (S.war ? S.war.t : null), skip: () => { if (S.war) S.war.t = S.war.dur; }, result }; }
  function watch() { if (S.war && window.CBBattle) CBBattle.start(battleCfg(S.war)); }
  function attack(i) {
    const m = militiaN(), t = TERR[i], cb = CBH[S.cb || 0];
    if (S.war || S.conq.indexOf(i) >= 0 || !t) return;
    if (S.sol + (S.tank || 0) + (S.heli || 0) < 1 && m < 1 && !cb) return;
    if (cb && S.money < cb.cost) { say("You need " + fmt(cb.cost) + " to call " + cb.n + "."); return; }
    if (cb) { S.money -= cb.cost; say(cb.n + " answers your call!"); }
    const pow = (rawPow() + m * 0.3 + (cb ? cb.pow : 0)) * armyMult() * (0.8 + Math.random() * 0.4), str = t.n, win = pow >= str;
    S.war = { i, t: 0, dur: 24, sent: S.sol, tank: S.tank || 0, heli: S.heli || 0, cb: S.cb || 0, mil: m, win, pow, str, surv: win ? 1 - Math.min(0.25, 0.2 * str / pow) : 0.3 };
    S.away = S.sol; S.sol = 0; S.tank = 0; S.heli = 0;
    say("Your army marches on " + t.name + " (" + TIERS[t.tier].n + ")" + (m ? " with " + fmt(m) + " citizens fighting too!" : "!")); watch();
  }
  function resolveWar() {
    const w = S.war, t = TERR[w.i], mil = w.mil || 0; if (w.win == null) { w.pow = (w.sent + (w.mil || 0) * 0.3) * armyMult(); w.str = t.n; w.win = w.pow >= w.str; w.surv = w.win ? 0.85 : 0.3; w.tank = w.tank || 0; w.heli = w.heli || 0; }
    S.war = null; S.away = 0; let text;
    if (mil) { const lost = Math.floor(mil * (w.win ? 0.08 : 0.35)); S.pop = Math.max(0, S.pop - lost); say(fmt(lost) + " citizens did not come home from the fight."); }
    if (w.win) { S.sol = Math.floor(w.sent * w.surv); S.tank = Math.floor(w.tank * w.surv); S.heli = Math.floor(w.heli * w.surv); S.conq.push(w.i); const loot = Math.max(100, (calc.gross || 0) * 60 * TIERS[t.tier].loot); S.money += loot; text = "You took " + t.name + " and " + fmt(loot) + " loot. +1% income."; banner("VICTORY! " + text, 4500); say("You conquered " + t.name + "! Loot " + fmt(loot) + "."); if (S.conq.length === TERR.length) { banner("You rule all 300 territories! You win the war!", 7000); } }
    else { S.sol = Math.floor(w.sent * 0.3); S.tank = Math.floor(w.tank * 0.3); S.heli = Math.floor(w.heli * 0.2); text = "Train more soldiers, tanks and helicopters, or call Crime Bot."; banner("DEFEAT at " + t.name + ". " + text, 4500); say("Your army lost the fight at " + t.name + "."); }
    if (window.CBBattle) CBBattle.finish({ win: w.win, text });
  }
  function raid() {
    if (law("peace")) return;
    const pool = []; for (let i = 0; i < TERR.length && pool.length < 4; i++) if (S.conq.indexOf(i) < 0) pool.push(i); if (!pool.length) return;
    const r = pool[Math.floor(Math.random() * pool.length)], nm = TERR[r].name, pow = TERR[r].n * 0.5, def = rawPow() * armyMult() + (sup.safety || 0) * 0.02;
    if (def >= pow) { S.sol = Math.floor(S.sol * 0.97); banner("Raiders from " + nm + " were beaten back!", 3500); say("Your soldiers beat the " + nm + " raiders."); }
    else { const lost = S.money * (law("streets") ? 0.07 : 0.2); S.money -= lost; S.pop *= law("streets") ? 0.99 : 0.97; banner("Raiders from " + nm + " attacked! You lost " + fmt(lost) + " money.", 4500); say(nm + " raiders hit your city and stole " + fmt(lost) + ". Train soldiers or build safety buildings."); }
  }
  let wrows = [], wtier = -1;
  function listTier(ti) {
    wtier = ti; const lst = $("w-list"); lst.innerHTML = ""; wrows = [];
    TERR.filter(t => t.tier === ti).forEach(t => { const row = document.createElement("div"); row.className = "row"; row.innerHTML = '<div class="nm">' + icon("army", TIERS[ti].col, 18) + "<span>" + t.name + '</span></div><div class="btns"><button>Attack</button></div><div class="note"></div>'; const b = row.querySelector("button"); b.onclick = () => attack(t.i); lst.appendChild(row); wrows.push({ t, row, b, info: row.querySelector(".note") }); });
    document.querySelectorAll("#w-tabs button").forEach((x, k) => { x.className = k === ti ? "on" : ""; });
  }
  function buildWar() {
    const el = $("war"); el.innerHTML = '<p id="w-lock" class="note"></p><div id="w-main"><p id="w-info" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 6px"></p><div style="margin-bottom:6px"><label class="note">Citizens who fight: <b id="w-cv"></b> <input id="w-cs" type="range" min="0" max="50" step="1" style="vertical-align:middle;width:150px"></label><div class="note" id="w-cn"></div></div><div id="w-q" style="display:flex;gap:5px;align-items:center;margin-bottom:6px"><span class="note">Train at once:</span></div><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button id="w-train" class="go">Train</button><button id="w-traint" class="go">Tanks</button><button id="w-trainh" class="go">Helicopters</button></div><p class="note" id="w-cost" style="margin:4px 0"></p><div id="w-cb" style="margin:6px 0;padding:6px;border:2px solid #3a6a94;border-radius:9px"><b>Call Crime Bot to help (next attack)</b><div id="w-cbo" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px"></div></div><div class="meter" id="w-barw" style="width:100%;margin:8px 0;display:none"><i id="w-bar" style="background:#ff7a6a"></i></div><p><button id="w-watch" style="display:none" class="go">Watch the battle</button></p><div id="w-tabs" style="display:flex;gap:5px;flex-wrap:wrap;margin:6px 0"></div><div id="w-list" style="display:flex;flex-direction:column;gap:4px;max-height:340px;overflow:auto"></div></div>';
    $("w-cs").value = S.cp == null ? 10 : S.cp; $("w-cs").oninput = () => { S.cp = +$("w-cs").value; }; $("w-train").onclick = () => train("s"); $("w-traint").onclick = () => train("t"); $("w-trainh").onclick = () => train("h"); $("w-watch").onclick = watch;
    (function q() { const b = $("w-q"); b.querySelectorAll("button").forEach(x => x.remove()); ["1", "10", "100", "max"].forEach(v => { const k = document.createElement("button"); k.textContent = v === "max" ? "Max" : "x" + v; k.className = (S.tq || "10") === v ? "on" : ""; k.onclick = () => { S.tq = v; q(); }; b.appendChild(k); }); })();
    [["0", "No help"], ["1", "Crime Bot (" + fmt(CBH[1].cost) + ")"], ["2", "Crime Bot + whole team (" + fmt(CBH[2].cost) + ")"]].forEach(o => { const lb = document.createElement("label"); lb.className = "note"; lb.innerHTML = '<input type="radio" name="cbh" value="' + o[0] + '"' + ((S.cb || 0) === +o[0] ? " checked" : "") + "> " + o[1]; lb.querySelector("input").onchange = () => { S.cb = +o[0]; }; $("w-cbo").appendChild(lb); });
    TIERS.forEach((t, ti) => { const k = document.createElement("button"); k.onclick = () => listTier(ti); k.style.borderColor = t.col; $("w-tabs").appendChild(k); });
    let first = 0; while (first < 3 && TERR.filter(t => t.tier === first).every(t => S.conq.indexOf(t.i) >= 0)) first++; listTier(first);
  }
  function updateWar() {
    const locked = S.peak < WARPOP; $("w-lock").style.display = locked ? "block" : "none"; $("w-main").style.display = locked ? "none" : "block";
    if (locked) { $("w-lock").innerHTML = icon("army", "#9bb6cf", 20) + " War unlocks when your city reaches <b>" + fmt(WARPOP) + " people</b> (level " + levelOf(WARPOP) + "). Right now: " + fmt(S.pop) + ". Grow your city first!"; return; }
    const aw = S.war;
    $("w-info").innerHTML = icon("army", "#ff7a6a", 20) + "<b>Soldiers " + fmt(S.sol) + "</b>" + (S.away ? " (" + fmt(S.away) + " away)" : "") + " <b>Tanks " + fmt(S.tank || 0) + "</b> <b>Helis " + fmt(S.heli || 0) + '</b><span class="note"> Room used ' + fmt(capUsed()) + " of " + fmt(Math.floor(solCap())) + " (build Military buildings for more). Power x" + armyMult().toFixed(2) + ". Territories taken " + S.conq.length + " of " + TERR.length + "</span>";
    $("w-cv").textContent = (S.cp == null ? 10 : S.cp) + "%"; $("w-cn").textContent = fmt(militiaN()) + " people would join. Each is weaker than a soldier (30%) and some will not come home. While they fight, your income drops.";
    const ns = trainN("s"), nt = trainN("t"), nh = trainN("h"); $("w-train").disabled = ns < 1; $("w-train").textContent = "Soldiers " + (ns > 0 ? fmt(ns) : ""); $("w-traint").disabled = nt < 1; $("w-traint").textContent = "Tanks " + (nt > 0 ? fmt(nt) : ""); $("w-trainh").disabled = nh < 1; $("w-trainh").textContent = "Helicopters " + (nh > 0 ? fmt(nh) : "");
    $("w-cost").textContent = "Soldier " + fmt(UN.s.c()) + " (power 1, room 1). Tank " + fmt(UN.t.c()) + " (power " + TANKP + ", room " + TANKC + "). Helicopter " + fmt(UN.h.c()) + " (power " + HELIP + ", room " + HELIC + ").";
    document.querySelectorAll("#w-cbo input").forEach(x => { const c = CBH[+x.value]; x.disabled = !!c && S.money < c.cost; x.checked = (S.cb || 0) === +x.value; });
    $("w-barw").style.display = aw ? "block" : "none"; $("w-watch").style.display = aw ? "inline-block" : "none"; if (aw) $("w-bar").style.width = Math.min(100, aw.t / aw.dur * 100) + "%";
    const cb = CBH[S.cb || 0], pw = (rawPow() + militiaN() * 0.3 + (cb ? cb.pow : 0)) * armyMult();
    document.querySelectorAll("#w-tabs button").forEach((x, ti) => { x.textContent = TIERS[ti].n + " " + TERR.filter(t => t.tier === ti && S.conq.indexOf(t.i) >= 0).length + "/" + TIERS[ti].cnt; });
    wrows.forEach(r => { const t = r.t, done = S.conq.indexOf(t.i) >= 0; r.info.textContent = done ? "Conquered - gives +1% income" : "Enemy: " + fmt(t.n) + " soldiers" + (t.tank ? ", " + t.tank + " tanks" : "") + (t.heli ? ", " + t.heli + " helis" : "") + (t.boss ? ", the " + t.boss + "!" : "") + (pw >= t.n ? " - you look stronger" : ""); r.b.disabled = done || !!S.war || (S.sol + (S.tank || 0) + (S.heli || 0) < 1 && militiaN() < 1 && !cb) || (!!cb && S.money < cb.cost); r.b.textContent = done ? "Won" : "Attack"; r.row.style.opacity = done ? .55 : 1; });
  }
  // ---------- 3D view (see view.js) ----------
  const cv = $("city"); let sel = -1;
  function drawAll() { if (window.CBView) CBView.refresh(); }
  function tipFor(s) { if (s < 0) return ""; const id = S.slots[s]; if (!S.own[s]) return "Land owned by <b>" + ownerOf(s) + "</b>. Price " + fmt(landPrice()) + (adjacent(s) ? "." : ". Buy the plots next to your land first."); if (id < 0) return "Your empty plot."; const it = ITEMS[id], c = CATS[it.ci]; return "<b>" + it.name + "</b> - " + c.say + " " + fmt(it.v) + " " + (c.unit || "people") + ". Cost " + fmt(costOf(it)) + "."; }
  function onHover(s) { if (sel < 0) $("tip").innerHTML = tipFor(s) || "Click a building to look at it. Drag to move the view, scroll to zoom."; }
  function onPick(s) { sel = s === sel ? -1 : s; if (window.CBView) CBView.setSel(sel); const t = $("tip"); t.innerHTML = tipFor(sel) || "Click a building to look at it."; if (sel >= 0 && !S.own[sel] && adjacent(sel)) { t.insertAdjacentHTML("beforeend", ' <button id="buyplot" class="go">Buy this land (' + fmt(landPrice()) + ")</button>"); $("buyplot").onclick = () => { if (buyPlot(sel)) { say("You bought a plot from " + ownerOf(sel) + "."); save(); t.innerHTML = tipFor(sel); updateList(); } else t.textContent = "You do not have enough money."; }; } if (sel >= 0 && S.slots[sel] >= 0) { t.insertAdjacentHTML("beforeend", ' <button id="selsell">Sell this one (get half back)</button>'); $("selsell").onclick = () => { const id = S.slots[sel]; S.money += ITEMS[id].cost * 0.5; S.slots[sel] = -1; dirty = true; recalc(); sel = -1; CBView.setSel(-1); save(); updateList(); t.textContent = "Sold."; }; } }
  function buildLand() {
    const el = $("land"); el.innerHTML = '<span class="note" id="ld-i"></span> <button id="ld1">Buy 1</button><button id="ld10">Buy 10</button><button id="ld100">Buy 100</button>';
    [["ld1", 1], ["ld10", 10], ["ld100", 100]].forEach(a => { $(a[0]).onclick = () => { if (!buyNext(a[1])) say("Not enough money, or no more land next to yours."); updateList(); }; });
  }
  function updateLand() { const o = ownedN(), el = $("ld-i"); if (!el) return; el.innerHTML = "Land: <b>" + fmt(o) + "</b> squares - the land never ends! Each plot costs <b>" + fmt(landPrice()) + "</b>"; ["ld1", "ld10", "ld100"].forEach(k => { $(k).disabled = S.money < landPrice(); }); }
  // ---------- panel ----------
  let rows = [];
  function renderCats() { const box = $("cats"); box.innerHTML = ""; CATS.forEach((c, i) => { const b = document.createElement("button"); b.innerHTML = icon(c.k, c.col, 16) + c.n; b.className = i === S.cat ? "on" : ""; b.onclick = () => { S.cat = i; renderCats(); renderList(); }; box.appendChild(b); }); }
  function renderQty() { const box = $("qty"); box.innerHTML = '<span class="note">How many:</span>'; ["1", "10", "100", "max"].forEach(q => { const b = document.createElement("button"); b.textContent = q === "max" ? "Max" : "x" + q; b.className = S.qty === q ? "on" : ""; b.onclick = () => { S.qty = q; renderQty(); updateList(); }; box.appendChild(b); }); }
  function renderList() {
    const list = $("list"); list.innerHTML = ""; rows = []; const c = CATS[S.cat];
    for (let i = 0; i < PER; i++) {
      const it = ITEMS[S.cat * PER + i], row = document.createElement("div"); row.className = "row";
      row.innerHTML = '<div class="nm">' + icon(c.k, c.col, 20) + '<span>' + it.name + '</span></div><div class="btns"><button class="go">Build</button><button>Sell</button></div><div class="note"></div>';
      const bs = row.querySelectorAll("button"), info = row.querySelector(".note");
      bs[0].onclick = () => build(it.id); bs[1].onclick = () => sell(it.id);
      list.appendChild(row); rows.push({ it, row, b: bs[0], s: bs[1], info });
    }
    updateList();
  }
  function updateList() {
    const c = CATS[S.cat];
    rows.forEach(r => {
      const it = r.it, ok = levelOf(S.peak) >= it.lvl, n = nFor(it, false), have = CNT[it.id];
      r.row.classList.toggle("lock", !ok);
      r.info.textContent = ok ? c.say + " " + fmt(it.v) + " " + (c.unit || "people") + " - cost " + fmt(costOf(it)) + (have ? " - you have " + have : "") : "Unlocks at level " + it.lvl + " (" + fmt(popFor(it.lvl)) + " people)";
      r.b.disabled = !ok || n < 1; r.b.textContent = ok && S.qty !== "1" && n > 0 ? "Build " + fmt(n) : "Build";
      r.s.disabled = nFor(it, true) < 1; r.s.style.display = have ? "" : "none";
    });
  }
  const NEEDS = [["food", "Food"], ["water", "Water"], ["power", "Power"], ["fun", "Fun"], ["health", "Health"], ["safety", "Safety"], ["nature", "Nature"], ["transport", "Travel"], ["shops", "Shops"], ["vacation", "Vacation"], ["education", "School"], ["special", "Wonders"]];
  function buildNeeds() { $("needs").innerHTML = NEEDS.map(n => '<div class="need"><span style="display:flex;gap:4px;align-items:center">' + icon(n[0], CATS[CI[n[0]]].col, 14) + n[1] + '</span><div class="meter"><i id="nd-' + n[0] + '"></i></div><span id="np-' + n[0] + '"></span></div>').join("") + '<h3 style="margin:8px 0 2px;font-size:12px;letter-spacing:1px;color:#9fc4e8">REAL LIFE</h3>' + REAL.map(n => '<div class="need"><span>' + n[1] + '</span><div class="meter"><i id="nr-' + n[0] + '"></i></div><span id="rp-' + n[0] + '"></span></div>').join("") + '<p class="note" id="polnote"></p>'; }
  const REAL = [["emp", "Jobs", false], ["jam", "Traffic jam", true], ["pol", "Smog", true]];
  function updateNeeds() { NEEDS.forEach(n => { const v = Math.round(100 * (cov[n[0]] === undefined ? 1 : cov[n[0]])), e = $("nd-" + n[0]); if (!e) return; e.style.width = v + "%"; e.style.background = v < 40 ? "#ff7a6a" : v < 80 ? "#ffd54f" : "#5fd4a0"; $("np-" + n[0]).textContent = v + "%"; }); REAL.forEach(n => { const raw = calc[n[0]] === undefined ? (n[2] ? 0 : 1) : calc[n[0]], v = Math.round(100 * raw), e = $("nr-" + n[0]); if (!e) return; e.style.width = v + "%"; const bad = n[2] ? v : 100 - v; e.style.background = bad > 60 ? "#ff7a6a" : bad > 25 ? "#ffd54f" : "#5fd4a0"; $("rp-" + n[0]).textContent = v + "%"; });
    $("polnote").textContent = (calc.emp !== undefined && calc.emp < .8 ? "Not enough jobs! Build industry, shops and services. " : "") + (calc.jam > .4 ? "Traffic jams slow your money. Build roads, buses and trains. " : "") + (calc.polPen > 1 ? "Smoke is making people sad. Add nature buildings." : ""); }

  function topbar() {
    const t = $("top");
    if (!t.children.length) {
      t.innerHTML = '<span class="t">CITY BUILDER</span><span class="st">Money<b id="t-m"></b></span><span class="st">Level<b id="t-l"></b><div class="meter" style="width:90px"><i id="t-lb" style="background:#ffd54f"></i></div></span><span class="st">Per second<b id="t-i"></b></span><span class="st">People<b id="t-p"></b></span><span class="st">Happiness<div class="meter"><i id="t-h"></i></div><b id="t-hv" style="font-size:13px"></b></span><span class="st">Hunger<div class="meter"><i id="t-g" style="background:#ff7a6a"></i></div><b id="t-gv" style="font-size:13px"></b></span><span class="st">Squares<b id="t-s"></b></span><span style="flex:1"></span><button id="newg">New city</button>';
      $("newg").onclick = () => { if (confirm("Start a brand new city? Your old one will be deleted.")) { S = fresh(); dirty = true; recalc(); sel = -1; save(); renderCats(); renderList(); drawAll(); } };
    }
    const h = calc.h === undefined ? 0 : calc.h, g = calc.hunger || 0;
    const lv = levelOf(S.peak); $("t-l").textContent = lv + " / " + MAXLV; $("t-lb").style.width = (lv >= MAXLV ? 100 : clamp((S.peak - popFor(lv)) / (popFor(lv + 1) - popFor(lv)) * 100, 0, 100)) + "%";
    if (lv > S.lv) { const nw = ITEMS.filter(it => it.lvl > S.lv && it.lvl <= lv).length; if (S.lv) { banner("LEVEL " + lv + "! " + nw + " new building" + (nw === 1 ? "" : "s") + " unlocked.", 3500); say("Level " + lv + ": " + nw + " new building" + (nw === 1 ? "" : "s") + " unlocked."); } S.lv = lv; updateList(); }
    $("t-m").textContent = fmt(S.money); $("t-i").textContent = ((calc.net || 0) >= 0 ? "+" : "-") + fmt(Math.abs(calc.net || 0)) + "/sec";
    $("t-p").textContent = fmt(S.pop) + " / " + fmt(Math.min(MAXPOP, sup.housing || 0)) + " (max 100B)";
    $("t-h").style.width = h + "%"; $("t-hv").textContent = Math.round(h) + "%"; $("t-g").style.width = g + "%"; $("t-gv").textContent = Math.round(g) + "%";
    $("t-s").textContent = used() + " built, " + fmt(ownedN()) + " owned (endless land)";
  }
  function buildActions() {
    $("actions").innerHTML = '<button id="work" class="go">Collect taxes now</button><button id="hol">Holiday (vacation time)</button>';
    $("work").onclick = () => { const g = Math.max(10, (calc.gross || 0) * 4); S.money += g; say("You collected " + fmt(g) + " in taxes."); };
    $("hol").onclick = () => { if (S.hol > 0 || S.cool > 0 || S.pop < 1) return; S.hol = 30; S.cool = law("holiday") ? 60 : 120; banner("Holiday! Everyone is on vacation. Happiness +20 for 30 seconds, less money.", 4000); say("Holiday started."); };
  }
  function actionsUpdate() { const b = $("hol"); if (!b) return; b.disabled = S.hol > 0 || S.cool > 0 || S.pop < 1; b.textContent = S.hol > 0 ? "On holiday " + Math.ceil(S.hol) + "s" : S.cool > 0 ? "Holiday ready in " + Math.ceil(S.cool) + "s" : "Holiday (vacation time)"; $("hint").textContent = "Real life: people need jobs, traffic jams slow your money and smoke makes the air dirty. Homes make room for people. Food, water and power keep them alive and happy. Fun, health, safety, nature and vacation spots make them happier. Happy people pay more taxes. Reach 100 billion people!"; }

  // ---------- start ----------
  load(); growWorld(); recalc(); buildActions(); renderCats(); renderQty(); renderList(); buildNeeds(); buildWar(); buildGov(); buildLaws(); CBView.init({ cv, COLS, ROWS,  CATS, ITEMS, S: () => S, calc: () => calc, cov: () => cov, hol: () => { const h = activeHol(); return h ? h.n : S.hol > 0 ? "Holiday" : ""; }, onHover, onPick }); buildLand(); buildHols(); buildBiz(); buildTv(); buildIdeas(); buildSfx(); step(0); topbar();
  let last = performance.now(), tick = 0;
  setInterval(() => { const n = performance.now(), dt = Math.min(.25, (n - last) / 1000); last = n; step(dt); tick++; if (tick % 4 === 0) { topbar(); updateNeeds(); actionsUpdate(); updateList(); updateWar(); updateGov(); updateLaws(); updateLand(); updateHols(); updateBiz(); updateTv(); } if (tick % 10 === 0 && sel < 0) drawAll(); if (n - lastSave > 5000) { lastSave = n; save(); } }, 100);
  window.addEventListener("beforeunload", save);
  window.CB = { enact, isGood, train, attack, raid, resolveWar, TERR, TIERS, get S() { return S; }, ITEMS, CATS, step, build, sell, recalc, fmt, get calc() { return calc; }, cov, sup, setSave: save };
})();
