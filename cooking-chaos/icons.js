// Hand-drawn icons for Cooking Chaos (small SVG pictures made from shapes - no emojis)
(function () {
  const K = "#2b1a10", W = 1.3; // outline colour + width
  const o = (c, extra) => `fill="${c}" stroke="${K}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"${extra || ""}`;
  const circ = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" ${o(c)}/>`, ell = (x, y, rx, ry, c, rot) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${o(c)}${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ""}/>`;
  const pth = (d, c) => `<path d="${d}" ${o(c)}/>`, rect = (x, y, w, h, c, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 2}" ${o(c)}/>`, line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c || K}" stroke-width="${w || W}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const leaf = (x, y, c, rot) => `<path d="M0 0 Q6 -4 12 0 Q6 4 0 0Z" ${o(c)} transform="translate(${x} ${y}) rotate(${rot || 0})"/>`;

  // ----- ingredient shapes: shape name, main colour, second colour -----
  const SH = {
    flour: ["sack", "#f3ead7", "#c9b27c"], sugar: ["sack", "#ffffff", "#e57373"], rice: ["sack", "#fffaf0", "#8d6e63"], beans: ["sack", "#a1472f", "#6d3a2a"], nuts: ["nut", "#c68a4a", "#8d5a2a"],
    tomato: ["round", "#e53935", "#43a047"], apple: ["round", "#7cb342", "#6d4c41"], onion: ["round", "#d9a6d8", "#8bc34a"], garlic: ["round", "#f5f0e1", "#c9b27c"], potato: ["round", "#c9a066", "#8d6e63"], carrot: ["cone", "#fb8c00", "#43a047"],
    cheese: ["wedge", "#ffd54f", "#f9a825"], basil: ["leaf", "#43a047", "#2e7d32"], lettuce: ["leaf", "#9ccc65", "#7cb342"], peas: ["pod", "#66bb6a", "#2e7d32"],
    pasta: ["swirl", "#ffe082", "#f9a825"], noodles: ["swirl", "#ffd180", "#e65100"], meat: ["steak", "#c2453a", "#f1c4b8"], pork: ["steak", "#e57373", "#ffcdd2"], lamb: ["steak", "#a1382e", "#f1c4b8"],
    chicken: ["drum", "#d9822b", "#f5ecd7"], egg: ["egg", "#fffdf5", "#ffb300"], milk: ["cup", "#ffffff", "#e3f2fd"], cream: ["cup", "#fff8e1", "#ffe0b2"], yogurt: ["cup", "#fce4ec", "#f8bbd0"],
    butter: ["block", "#ffe57a", "#f9d548"], tofu: ["block", "#fafafa", "#cfd8dc"], bread: ["loaf", "#d9a05b", "#a8742f"], chocolate: ["bar", "#6d4c41", "#4e342e"],
    fish: ["fish", "#90a4ae", "#546e7a"], salmon: ["fish", "#ff8a65", "#e64a19"], shrimp: ["shrimp", "#ff8a65", "#e64a19"], lobster: ["lobster", "#d32f2f", "#8e0000"], caviar: ["dots", "#212121", "#616161"],
    soy: ["bottle", "#3e2723", "#b71c1c"], wine: ["bottle", "#7b1fa2", "#ffd54f"], honey: ["jar", "#ffb300", "#fff3c4"], vanilla: ["flower", "#fff3c4", "#8d6e63"], saffron: ["flower", "#ffb300", "#d32f2f"],
    chili: ["chili", "#e53935", "#43a047"], pepper: ["round", "#ff7043", "#43a047"], curry: ["sack", "#ffa000", "#bf360c"], mushroom: ["mush", "#d7b894", "#f5ecd7"], truffle: ["round", "#4e342e", "#8d6e63"],
    avocado: ["avo", "#558b2f", "#aed581"], lemon: ["lemon", "#fdd835", "#f9a825"], mango: ["mango", "#ffb300", "#ef6c00"], coconut: ["round", "#8d6e63", "#ffffff"], corn: ["corn", "#ffd54f", "#7cb342"],
    tortilla: ["flat", "#f2d9a6", "#d9a05b"], seaweed: ["sheet", "#1b3a2a", "#2e7d32"], ginger: ["root", "#d9b36a", "#a8742f"]
  };
  const SHAPES = {
    sack: (a, b) => pth("M9 10 Q16 6 23 10 L25 27 Q16 30 7 27Z", a) + line("M10 10 Q16 14 22 10", K) + rect(11, 7, 10, 4, b, 2) + circ(16, 21, 3.5, b),
    nut: (a, b) => ell(12, 18, 6, 8, a, -20) + ell(21, 16, 6, 8, b, 20) + line("M10 14 Q12 18 11 22", K) + line("M22 12 Q20 16 21 20", K),
    round: (a, b) => circ(16, 18, 11, a) + pth("M16 8 Q16 5 18 4", b) + leaf(15, 8, b, -25) + dot(12, 14, 2, "rgba(255,255,255,.55)"),
    cone: (a, b) => pth("M10 8 L22 8 L16 29Z", a) + line("M12 13 H18 M14 19 H19", K) + leaf(16, 8, b, -70) + leaf(16, 8, b, -110),
    wedge: (a, b) => pth("M3 22 L16 8 L29 22 L29 26 L3 26Z", a) + line("M3 22 H29", K) + circ(11, 24, 1.4, b) + circ(19, 24, 1.8, b) + circ(16, 15, 1.8, b) + circ(23, 23, 1.2, b),
    leaf: (a, b) => pth("M5 24 Q4 8 20 5 Q28 5 27 14 Q24 27 8 27Z", a) + line("M7 25 Q16 17 24 8", b, 1.6) + line("M13 19 L14 13 M18 15 L22 15", b, 1.2),
    pod: (a, b) => pth("M5 20 Q16 6 27 12 Q26 24 6 24Z", a) + circ(11, 18, 2.6, b) + circ(17, 16, 2.6, b) + circ(22, 15, 2.4, b),
    swirl: (a, b) => circ(16, 18, 11, a) + line("M7 18 Q12 11 16 18 T25 18", b, 2) + line("M9 22 Q13 16 17 23 T24 21", b, 2) + line("M10 14 Q14 10 18 13", b, 2),
    steak: (a, b) => pth("M6 14 Q8 6 17 7 Q27 7 27 17 Q26 27 16 26 Q6 25 6 14Z", a) + pth("M12 13 Q15 10 19 12 Q21 16 17 18 Q12 18 12 13Z", b) + circ(15.5, 14, 1.2, K),
    drum: (a, b) => ell(13, 14, 9, 8, a, 20) + line("M20 19 L27 26", K, 3) + circ(27, 27, 2.4, b) + circ(24.5, 29, 2, b) + dot(10, 12, 2, "rgba(255,255,255,.4)"),
    egg: (a, b) => pth("M16 4 Q25 6 25 19 Q25 28 16 28 Q7 28 7 19 Q7 6 16 4Z", a) + dot(12, 12, 2, "rgba(255,200,100,.5)"),
    cup: (a, b) => pth("M8 8 L24 8 L22 28 L10 28Z", "#e3eef7") + pth("M9 14 L23 14 L22 28 L10 28Z", a) + line("M9 14 H23", K) + dot(13, 20, 1.6, b),
    block: (a, b) => pth("M5 12 L21 12 L27 8 L11 8Z", b) + rect(5, 12, 16, 14, a, 1) + pth("M21 12 L27 8 L27 22 L21 26Z", b) + line("M8 17 H18", K, 1),
    loaf: (a, b) => pth("M4 22 Q4 10 16 10 Q28 10 28 22 Q28 26 24 26 H8 Q4 26 4 22Z", a) + line("M10 12 L13 18 M16 11 L19 18 M22 12 L24 19", b, 1.6),
    bar: (a, b) => rect(6, 5, 20, 23, a, 2) + line("M6 12.5 H26 M6 20 H26 M13 5 V28 M20 5 V28", b, 1.2) + pth("M6 5 H14 L6 12Z", "rgba(255,255,255,.25)"),
    fish: (a, b) => pth("M3 16 Q12 5 22 16 Q12 27 3 16Z", a) + pth("M21 16 L30 8 L30 24Z", b) + circ(9, 14, 1.8, "#fff") + dot(9, 14, .8, K) + line("M14 12 Q16 16 14 20", K, 1),
    shrimp: (a, b) => pth("M24 6 Q30 14 20 22 Q12 28 6 22 Q10 22 14 18 Q22 12 20 6Z", a) + line("M15 20 Q20 18 21 13", b, 1.4) + line("M24 6 L29 3 M23 8 L29 8", K, 1.2) + dot(22, 8, 1.2, K),
    lobster: (a, b) => ell(16, 20, 5, 8, a) + pth("M7 12 Q4 6 10 6 Q12 9 11 12Z", a) + pth("M25 12 Q28 6 22 6 Q20 9 21 12Z", a) + line("M12 16 L6 20 M20 16 L26 20 M12 22 L7 26 M20 22 L25 26", K, 1.4) + line("M14 12 L12 6 M18 12 L20 6", K, 1) + line("M13 22 H19 M13 26 H19", b, 1.2),
    dots: (a, b) => circ(10, 20, 4, a) + circ(19, 21, 4, a) + circ(15, 12, 4, a) + circ(23, 13, 3.5, a) + dot(9, 19, 1, b) + dot(18, 20, 1, b) + dot(14, 11, 1, b),
    bottle: (a, b) => pth("M13 4 H19 V10 Q23 13 23 18 V27 Q23 29 21 29 H11 Q9 29 9 27 V18 Q9 13 13 10Z", a) + rect(13, 4, 6, 3, b, 1) + rect(10, 18, 12, 6, b, 1) + dot(12, 15, 1.4, "rgba(255,255,255,.45)"),
    jar: (a, b) => rect(7, 8, 18, 20, a, 4) + rect(8, 4, 16, 5, "#8d6e63", 2) + rect(10, 15, 12, 8, b, 2) + dot(12, 12, 1.4, "rgba(255,255,255,.5)"),
    flower: (a, b) => circ(16, 9, 5, a) + circ(23, 16, 5, a) + circ(16, 23, 5, a) + circ(9, 16, 5, a) + circ(16, 16, 3.4, b),
    chili: (a, b) => pth("M7 10 Q15 4 22 12 Q28 20 26 28 Q18 26 12 20 Q6 14 7 10Z", a) + pth("M7 10 Q4 6 8 4 Q11 6 10 8Z", b) + dot(15, 11, 1.6, "rgba(255,255,255,.5)"),
    mush: (a, b) => pth("M4 16 Q4 5 16 5 Q28 5 28 16Z", a) + rect(12, 16, 8, 11, b, 3) + dot(10, 11, 1.8, b) + dot(17, 9, 1.6, b) + dot(22, 12, 1.8, b),
    avo: (a, b) => pth("M16 3 Q22 3 24 12 Q29 18 25 25 Q16 31 8 25 Q4 18 9 12 Q10 3 16 3Z", a) + ell(16, 19, 5.5, 6.5, b) + circ(16, 20, 3.2, "#8d5a2a"),
    lemon: (a, b) => pth("M3 16 Q8 6 16 7 Q24 7 29 16 Q24 26 16 25 Q8 26 3 16Z", a) + line("M8 16 Q16 11 24 16", b, 1.2) + dot(11, 12, 1.6, "rgba(255,255,255,.55)"),
    mango: (a, b) => pth("M10 6 Q22 2 27 14 Q28 27 16 28 Q5 26 5 16 Q5 9 10 6Z", a) + pth("M10 6 Q14 1 20 4 Q14 6 10 6Z", "#43a047") + dot(11, 14, 2, "rgba(255,255,255,.5)") + line("M20 14 Q23 20 18 24", b, 1.2),
    corn: (a, b) => ell(16, 16, 6, 12, a) + line("M12 8 V24 M16 5 V27 M20 8 V24 M10 12 H22 M10 17 H22 M11 22 H21", "#c49a00", 1) + pth("M16 14 Q6 16 8 28 Q16 22 16 14Z", b) + pth("M16 14 Q26 16 24 28 Q16 22 16 14Z", b),
    flat: (a, b) => circ(16, 16, 12, a) + dot(10, 13, 1.8, b) + dot(20, 11, 1.8, b) + dot(14, 21, 1.8, b) + dot(22, 20, 1.8, b) + dot(17, 15, 1.4, b),
    sheet: (a, b) => rect(5, 6, 22, 20, a, 3) + line("M8 11 H24 M8 16 H24 M8 21 H24", b, 1),
    root: (a, b) => pth("M5 18 Q8 12 13 14 Q15 8 21 10 Q22 15 27 14 Q27 22 20 23 Q17 28 12 24 Q6 26 5 18Z", a) + line("M10 18 H12 M16 15 H19 M20 19 H23", b, 1.4)
  };
  const ING_KEYS = Object.keys(SH);

  // ----- cuisines -----
  const CU = {
    italian: () => pth("M3 8 Q16 2 29 8 L16 29Z", "#ffcc66") + pth("M5 9 Q16 4 27 9 L16 26Z", "#ffd54f") + circ(13, 12, 2.6, "#c62828") + circ(19, 12, 2.6, "#c62828") + circ(16, 18, 2.6, "#c62828") + dot(11, 15, 1, "#43a047"),
    mexican: () => pth("M3 22 Q3 7 16 7 Q29 7 29 22Z", "#f2c46d") + pth("M6 22 Q6 12 16 12 Q26 12 26 22Z", "#7cb342") + circ(12, 15, 2, "#e53935") + circ(18, 14, 2, "#e53935") + circ(22, 18, 1.8, "#fff59d") + line("M3 22 H29", K),
    japanese: () => ell(16, 22, 12, 5, "#fff", 0) + pth("M5 18 Q16 6 27 18 Q27 24 16 24 Q5 24 5 18Z", "#ff8a65") + line("M10 14 Q12 20 11 23 M16 11 Q18 18 17 24 M22 14 Q23 19 22 23", "#ffe0d6", 1.4) + rect(13, 19, 6, 7, "#1b3a2a", 2),
    american: () => pth("M4 13 Q4 4 16 4 Q28 4 28 13Z", "#e0a050") + rect(3, 14, 26, 3, "#7cb342", 1.5) + rect(3, 17, 26, 4, "#6d4c41", 2) + pth("M3 21 H29 L26 24 L21 21Z", "#ffd54f") + pth("M4 24 H28 Q28 29 24 29 H8 Q4 29 4 24Z", "#e0a050") + dot(10, 8, 1, "#fff") + dot(16, 7, 1, "#fff") + dot(22, 8, 1, "#fff"),
    indian: () => pth("M3 15 H29 Q28 27 16 27 Q4 27 3 15Z", "#8e3b1f") + ell(16, 15, 13, 3.5, "#e65100") + line("M10 9 Q8 6 11 4 M16 9 Q14 6 17 3 M22 9 Q20 6 23 4", "#b0b0b0", 1.5) + dot(12, 15, 1.5, "#ffcc80") + dot(19, 15, 1.5, "#ffcc80"),
    chinese: () => pth("M6 12 H26 L23 28 H9Z", "#e53935") + pth("M6 12 Q16 4 26 12Z", "#fff") + line("M11 6 L16 12 L21 6", K, 1.4) + line("M13 17 H19 M13 22 H19", "#fff", 1.4) + line("M9 8 L16 3 L23 8", K, 1.2),
    french: () => pth("M3 20 Q5 8 14 7 Q18 7 17 13 Q22 10 26 12 Q31 16 28 22 Q22 27 14 24 Q6 26 3 20Z", "#e0a050") + line("M9 12 Q11 18 10 23 M15 12 Q17 18 16 23 M21 14 Q22 19 21 24", "#a8742f", 1.4),
    bakery: () => pth("M6 17 H26 L23 28 H9Z", "#f06292") + line("M10 17 L12 28 M14 17 V28 M18 17 V28 M22 17 L20 28", "#ad1457", 1.1) + pth("M5 17 Q4 8 10 8 Q10 3 16 4 Q22 3 22 8 Q28 8 27 17Z", "#fff1f5") + circ(16, 3.2, 2.2, "#e53935")
  };

  // ----- roles, activities, UI -----
  const UI = {
    chef: () => pth("M9 26 V16 Q4 14 6 9 Q9 5 13 8 Q16 3 19 8 Q23 5 26 9 Q28 14 23 16 V26Z", "#fff") + line("M9 21 H23", K, 1.2) + rect(9, 21, 14, 5, "#fff", 1),
    waiter: () => pth("M4 22 Q4 10 16 10 Q28 10 28 22Z", "#cfd8dc") + circ(16, 8, 2.2, "#90a4ae") + rect(2, 22, 28, 3.5, "#90a4ae", 1.5) + line("M9 15 Q11 12 14 12", "#fff", 1.4),
    cashier: () => rect(4, 14, 24, 13, "#78909c", 2) + rect(8, 6, 16, 8, "#b2dfdb", 1.5) + line("M10 10 H22", K, 1.2) + dot(10, 20, 1.6, "#fff") + dot(16, 20, 1.6, "#fff") + dot(22, 20, 1.6, "#fff") + dot(10, 24, 1.6, "#fff") + dot(16, 24, 1.6, "#fff"),
    cleaner: () => line("M24 3 L13 20", "#8d6e63", 2.4) + pth("M8 20 L18 17 L22 28 L6 28Z", "#ffca28") + line("M9 24 L11 28 M13 23 L14 28 M17 23 L18 28", K, 1),
    manager: () => rect(6, 4, 20, 25, "#fff8e1", 2) + rect(11, 2, 10, 5, "#90a4ae", 2) + line("M10 12 H22 M10 17 H22 M10 22 H18", K, 1.3) + line("M19 24 L21 26 L25 21", "#43a047", 2),
    coin: () => circ(16, 16, 12, "#ffca28") + circ(16, 16, 8.5, "#ffe082") + line("M16 10 V22 M13 13 Q13 11 16 11 Q19 11 19 14 Q19 16 16 16 Q13 16 13 19 Q13 21 16 21 Q19 21 19 19", "#a8742f", 1.6),
    star: () => pth("M16 3 L19.5 12 L29 12.5 L21.5 18.5 L24 28 L16 22.5 L8 28 L10.5 18.5 L3 12.5 L12.5 12Z", "#ffca28"),
    cal: () => rect(4, 6, 24, 22, "#fff", 3) + rect(4, 6, 24, 7, "#e53935", 3) + line("M10 3 V8 M22 3 V8", K, 2) + dot(11, 18, 1.6, K) + dot(16, 18, 1.6, K) + dot(21, 18, 1.6, K) + dot(11, 23, 1.6, K) + dot(16, 23, 1.6, K),
    rep: () => pth("M16 28 Q3 18 4 10 Q5 4 11 5 Q14 6 16 9 Q18 6 21 5 Q27 4 28 10 Q29 18 16 28Z", "#ec407a") + dot(10, 10, 2, "rgba(255,255,255,.6)"),
    bolt: () => pth("M18 2 L6 18 H14 L12 30 L26 12 H17Z", "#ffee58"),
    smile: () => circ(16, 16, 12, "#ffd54f") + dot(11.5, 13, 1.8, K) + dot(20.5, 13, 1.8, K) + line("M9.5 19 Q16 26 22.5 19", K, 1.8),
    pan: () => circ(13, 17, 10, "#607d8b") + circ(13, 17, 7, "#37474f") + line("M22 14 L30 9", "#8d6e63", 3) + dot(10, 15, 1.4, "#ffcc80") + dot(15, 19, 1.4, "#ffcc80"),
    cart: () => line("M2 5 H7 L10 20 H24 L27 10 H8", K, 1.6) + pth("M8 10 H27 L24 20 H10Z", "#8bc34a") + circ(12, 25, 2.6, "#455a64") + circ(22, 25, 2.6, "#455a64"),
    menu: () => rect(5, 3, 22, 26, "#fff8e1", 2) + line("M9 9 H23 M9 14 H23 M9 19 H23 M9 24 H17", K, 1.4) + dot(8, 9, .01, K),
    people: () => circ(11, 11, 4.5, "#ffcc99") + pth("M3 27 Q3 17 11 17 Q19 17 19 27Z", "#42a5f5") + circ(22, 12, 4, "#e0a880") + pth("M17 27 Q17 19 22 19 Q29 19 29 27Z", "#ef5350"),
    home: () => pth("M3 16 L16 4 L29 16 H26 V27 H6 V16Z", "#ffcc80") + pth("M2 16 L16 3 L30 16 L28 17 L16 6 L4 17Z", "#c62828") + rect(13, 19, 6, 8, "#8d6e63", 1) + rect(8, 17, 4, 4, "#90caf9", 1) + rect(21, 17, 4, 4, "#90caf9", 1),
    up: () => pth("M16 3 L28 17 H20 V28 H12 V17 H4Z", "#66bb6a"),
    flame: () => pth("M16 2 Q18 9 24 14 Q28 20 24 25 Q20 30 16 30 Q8 30 7 22 Q7 17 11 13 Q12 18 15 18 Q13 10 16 2Z", "#ff7043") + pth("M16 16 Q22 20 20 25 Q18 28 15 27 Q11 25 12 21 Q14 21 16 16Z", "#ffd54f"),
    moon: () => pth("M22 4 Q10 6 10 17 Q10 28 22 28 Q13 25 13 16 Q13 8 22 4Z", "#ffe082") + dot(24, 9, 1.4, "#fff59d") + dot(27, 16, 1, "#fff59d"),
    lock: () => rect(6, 14, 20, 15, "#ffb300", 3) + line("M10 14 V10 Q10 4 16 4 Q22 4 22 10 V14", K, 2.2) + circ(16, 21, 2.2, K),
    check: () => line("M5 17 L13 25 L27 7", "#2e7d32", 4),
    chair: () => rect(9, 3, 14, 13, "#a1722f", 2) + rect(7, 16, 18, 5, "#c68a4a", 2) + line("M9 21 V29 M23 21 V29", K, 2.4),
    knife: () => pth("M4 22 L20 4 Q27 8 25 16 L12 26Z", "#cfd8dc") + rect(20, 18, 10, 5, "#8d6e63", 2) + line("M9 20 L18 10", "#fff", 1),
    frame: () => rect(3, 4, 26, 24, "#a1722f", 2) + rect(7, 8, 18, 16, "#90caf9", 1) + pth("M7 24 L14 15 L19 21 L22 18 L25 24Z", "#66bb6a") + circ(21, 12, 2.4, "#ffee58"),
    chart: () => rect(4, 4, 24, 24, "#fff", 2) + rect(8, 18, 4, 8, "#66bb6a", 1) + rect(14, 12, 4, 14, "#42a5f5", 1) + rect(20, 7, 4, 19, "#ffa726", 1),
    paper: () => pth("M7 3 H25 V29 L21 26 L16 29 L11 26 L7 29Z", "#fff") + line("M11 9 H21 M11 14 H21 M11 19 H17", K, 1.3),
    meal: () => pth("M3 15 H29 Q28 27 16 27 Q4 27 3 15Z", "#eceff1") + ell(16, 15, 13, 3, "#ffa726") + line("M8 10 Q6 7 9 5 M16 10 Q14 7 17 4 M23 10 Q21 7 24 5", "#b0b0b0", 1.4),
    game: () => pth("M6 12 H26 Q30 12 30 18 Q30 25 26 25 Q23 25 22 22 H10 Q9 25 6 25 Q2 25 2 18 Q2 12 6 12Z", "#7e57c2") + line("M8 16 V22 M5 19 H11", "#fff", 1.8) + circ(22, 17, 1.7, "#ffee58") + circ(25, 20, 1.7, "#ef5350"),
    friends: () => circ(10, 11, 4.5, "#ffcc99") + pth("M2 27 Q2 17 10 17 Q18 17 18 27Z", "#ef5350") + circ(22, 13, 4, "#e0a880") + pth("M16 27 Q16 19 22 19 Q30 19 30 27Z", "#ffb300") + pth("M13 5 Q16 1 19 5 Q22 9 16 12 Q10 9 13 5Z", "#ec407a"),
    study: () => pth("M3 8 Q10 5 16 9 Q22 5 29 8 V25 Q22 22 16 26 Q10 22 3 25Z", "#fff8e1") + line("M16 9 V26", K, 1.4) + line("M6 12 Q10 11 13 13 M6 16 Q10 15 13 17 M19 13 Q22 11 26 12 M19 17 Q22 15 26 16", K, 1),
    sleep: () => pth("M22 4 Q10 6 10 17 Q10 28 22 28 Q13 25 13 16 Q13 8 22 4Z", "#ffe082") + line("M20 4 H27 L20 11 H27", "#5c6bc0", 1.8),
    seat: () => rect(9, 3, 14, 13, "#a1722f", 2) + rect(7, 16, 18, 5, "#c68a4a", 2) + line("M9 21 V29 M23 21 V29", K, 2.4)
  };

  const SKIN = ["#ffdbb0", "#f1c27d", "#e0a070", "#c68642", "#8d5524", "#ffe0c8"], HAIR = ["#2b1a10", "#6d4c41", "#d9a441", "#e53935", "#9e9e9e", "#212121", "#ff8a65"], SHIRT = ["#42a5f5", "#ef5350", "#66bb6a", "#ffa726", "#ab47bc", "#26c6da", "#ec407a", "#8d6e63"];
  function face(seed) {
    seed = Math.abs(Math.floor(seed || 0)); const r = (n, m) => Math.floor(seed / m) % n, sk = SKIN[r(6, 1)], hr = HAIR[r(7, 6)], sh = SHIRT[r(8, 42)], st = r(4, 336);
    let hair = "";
    if (st === 0) hair = pth("M8 14 Q8 4 16 4 Q24 4 24 14 Q20 9 16 9 Q12 9 8 14Z", hr);
    else if (st === 1) hair = pth("M7 18 Q5 4 16 4 Q27 4 25 18 Q24 9 16 9 Q8 9 7 18Z", hr) + rect(6, 12, 3, 9, hr, 1.5) + rect(23, 12, 3, 9, hr, 1.5);
    else if (st === 2) hair = circ(16, 4.5, 4, hr) + pth("M8 14 Q9 7 16 7 Q23 7 24 14 Q20 10 16 10 Q12 10 8 14Z", hr);
    else hair = pth("M8 13 Q10 6 16 6 Q22 6 24 13 Q20 11 16 11 Q12 11 8 13Z", hr);
    return pth("M3 31 Q3 22 16 22 Q29 22 29 31Z", sh) + circ(16, 14, 8, sk) + hair + dot(13, 15, 1.2, K) + dot(19, 15, 1.2, K) + line("M13 19 Q16 22 19 19", K, 1.2);
  }

  window.IC = function (name, arg) {
    let g;
    if (name === "cust") g = face(arg);
    else if (SH[name]) g = SHAPES[SH[name][0]](SH[name][1], SH[name][2]);
    else if (CU[name]) g = CU[name]();
    else if (UI[name]) g = UI[name]();
    else g = circ(16, 16, 10, "#bbb");
    return `<svg class="ic" viewBox="0 0 32 32" aria-hidden="true">${g}</svg>`;
  };
  window.IC.all = () => ING_KEYS.concat(Object.keys(CU), Object.keys(UI));
})();
