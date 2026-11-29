// EXLAB block library: exactly 10,000 real, working blocks, built from families (each family = many versions of one idea).
// Every block is { id, cat, t (text shown), op (what it does), a (settings) }. engine.js knows how to run every op.
(function () {
  const COLORS = [["red", "#e53935"], ["orange", "#fb8c00"], ["yellow", "#fdd835"], ["lime", "#9ccc3c"], ["green", "#2e9e4a"], ["mint", "#4de0a8"], ["teal", "#1aa6a6"], ["cyan", "#26d0f0"], ["sky", "#4aa8ff"], ["blue", "#2a5adf"], ["navy", "#1a2a7a"], ["purple", "#8a4ad8"], ["violet", "#b06af0"], ["pink", "#ff5fb0"], ["hot pink", "#ff2a8a"], ["maroon", "#8a1a2a"], ["brown", "#8a5a2a"], ["tan", "#d8b080"], ["white", "#ffffff"], ["silver", "#c0c4cc"], ["gray", "#808690"], ["charcoal", "#383c46"], ["black", "#14141a"], ["gold", "#f0b800"]];
  const SHAPES = ["circle", "square", "triangle", "star", "heart", "diamond", "hexagon", "plus", "arrow", "bolt", "moon", "cloud", "rocket", "ship", "house", "tree", "flower", "car", "ufo", "gem"];
  const KINDS = ["robot", "alien", "cat", "dog", "bear", "bunny", "monster", "ghost", "knight", "wizard", "ninja", "pirate", "astronaut", "dragon", "fish", "bird", "frog", "penguin", "owl", "dino"];
  const PALS = [["red", "#e53935", "#ffcdd2"], ["orange", "#fb8c00", "#ffe0b2"], ["yellow", "#fdd835", "#fff9c4"], ["lime", "#9ccc3c", "#e6f5c0"], ["green", "#2e9e4a", "#c8f0d0"], ["mint", "#4de0a8", "#d0fbe9"], ["teal", "#1aa6a6", "#c0f0f0"], ["sky", "#4aa8ff", "#d6ecff"], ["blue", "#2a5adf", "#c8d8ff"], ["navy", "#1a2a7a", "#b8c0f0"], ["purple", "#8a4ad8", "#e2d0fa"], ["pink", "#ff5fb0", "#ffd6ec"], ["maroon", "#8a1a2a", "#f0b8c0"], ["brown", "#8a5a2a", "#ecd6bc"], ["gold", "#f0b800", "#fff0b0"], ["silver", "#9aa0aa", "#eceef2"], ["black", "#2a2a34", "#c8c8d4"], ["white", "#f4f4f8", "#9aa0b0"], ["coral", "#ff7a5a", "#ffddd0"], ["lavender", "#a89af0", "#e8e4ff"], ["peach", "#ffaa80", "#ffe6d6"], ["aqua", "#30d0e0", "#d0f8fc"], ["rose", "#e0508a", "#fad0e2"], ["olive", "#8a9a2a", "#e6ecb8"], ["ice", "#a8d8f0", "#f0f8ff"]];
  const CHARS = []; KINDS.forEach((k, ki) => PALS.forEach((p, pi) => CHARS.push({ name: p[0] + " " + k, kind: ki, pal: pi })));
  const KEYS = ["up arrow", "down arrow", "left arrow", "right arrow", "space", "enter", "shift"].concat("abcdefghijklmnopqrstuvwxyz0123456789".split(""));
  const PLACES = ["at the top", "at the bottom", "at the left", "at the right", "in the middle", "at a random spot", "at the top-left", "at the top-right", "at the bottom-left", "at the bottom-right", "at the top (random x)", "at the left (random y)", "at the right (random y)", "at my spot", "above me", "below me", "in front of me", "behind me", "in a circle around me", "in a line across"];
  const DIRS = [["up", 0, 1], ["down", 0, -1], ["left", -1, 0], ["right", 1, 0], ["up-right", .7071, .7071], ["up-left", -.7071, .7071], ["down-right", .7071, -.7071], ["down-left", -.7071, -.7071]];
  const MSGS = []; ["go", "boom", "win", "lose", "boss", "level", "reset", "fire", "jump", "hit", "bonus", "alarm", "start", "next", "bye", "party", "magic", "storm", "gift", "trap"].forEach(a => ["", " 2", " 3"].forEach(b => MSGS.push(a + b)));
  const VARS = "abcdefghijklmnopqrstuvwxyz".split("").map(c => "var " + c);
  const BLOCKS = [], INDEX = {}, CATS = ["Events", "Motion", "Looks", "Characters", "Say", "Control", "Conditions", "Variables", "Game", "Physics", "Spawn", "Sound", "Effects", "Smart"];
  function add(cat, t, op, a, extra) { const id = BLOCKS.length, b = Object.assign({ id, cat, t, op, a: a || [] }, extra || {}); BLOCKS.push(b); INDEX[op + "|" + JSON.stringify(a || [])] = id; }
  const rng = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };

  // ---- Events (hats start a script)
  add("Events", "when game starts", "hat", ["start"], { hat: 1 }); add("Events", "when I am clicked", "hat", ["click"], { hat: 1 }); add("Events", "when I start as a clone", "hat", ["clone"], { hat: 1 });
  KEYS.forEach(k => add("Events", "when " + k + " pressed", "hat", ["key", k], { hat: 1 }));
  rng(1, 30).forEach(n => add("Events", "when I touch Sprite " + n, "hat", ["touch", n], { hat: 1 }));
  add("Events", "when I touch the edge", "hat", ["edge"], { hat: 1 });
  [.25, .5, 1, 2, 3, 4, 5, 8, 10, 15, 20, 30].forEach(s => add("Events", "every " + s + " seconds", "hat", ["every", s], { hat: 1 }));
  [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000].forEach(n => add("Events", "when score reaches " + n, "hat", ["score", n], { hat: 1 }));
  MSGS.forEach(m => add("Events", "when I get message " + m, "hat", ["msg", m], { hat: 1 }));
  MSGS.forEach(m => add("Events", "send message " + m, "send", [m]));

  // ---- Motion
  [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400].forEach(n => DIRS.forEach(d => add("Motion", "move " + d[0] + " " + n, "mv", [d[1], d[2], n])));
  rng(1, 36).map(n => n * 5).forEach(n => { add("Motion", "turn left " + n + " degrees", "turn", [-n]); add("Motion", "turn right " + n + " degrees", "turn", [n]); });
  rng(0, 71).map(n => n * 5).forEach(n => add("Motion", "point in direction " + n, "point", [n]));
  for (let x = -240; x <= 240; x += 20) for (let y = -180; y <= 180; y += 20) add("Motion", "go to x " + x + " y " + y, "goto", [x, y]);
  for (let x = -240; x <= 240; x += 40) for (let y = -180; y <= 180; y += 40) [1, 2].forEach(s => add("Motion", "glide to x " + x + " y " + y + " in " + s + " sec", "glide", [x, y, s]));
  add("Motion", "bounce off the edge", "bounceedge", []); add("Motion", "stay on the screen", "stay", []); add("Motion", "go to a random spot", "goto", ["rand"]); add("Motion", "move to the middle", "goto", [0, 0]);
  [1, 2, 3, 5, 8, 10, 15, 20].forEach(n => { add("Motion", "move forward " + n, "fwd", [n]); add("Motion", "move back " + n, "fwd", [-n]); });

  // ---- Looks
  [10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100, 110, 120, 130, 140, 150, 175, 200, 250, 300, 400, 500].forEach(n => add("Looks", "set size to " + n + "%", "size", [n]));
  [-50, -30, -20, -10, -5, -2, 2, 5, 10, 15, 20, 30, 50, 75, 100].forEach(n => add("Looks", "change size by " + n, "csize", [n]));
  COLORS.forEach(c => add("Looks", "set color to " + c[0], "color", [c[1]]));
  SHAPES.forEach(s => add("Looks", "become a " + s, "shape", [s]));
  COLORS.forEach(c => SHAPES.forEach(s => add("Looks", "become a " + c[0] + " " + s, "shapecolor", [c[1], s])));
  add("Looks", "show", "show", []); add("Looks", "hide", "hide", []);
  [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].forEach(n => add("Looks", "set ghost to " + n + "%", "ghost", [n]));
  COLORS.forEach(c => COLORS.forEach(d => { if (c !== d) add("Looks", "background " + c[0] + " to " + d[0], "bg", [c[1], d[1]]); }));
  COLORS.forEach(c => add("Looks", "background all " + c[0], "bg", [c[1], c[1]]));
  add("Looks", "flip left and right", "flip", []);

  // ---- Characters (500)
  CHARS.forEach((c, i) => add("Characters", "become " + c.name, "char", [i]));

  // ---- Say (speech bubbles)
  const A = ["Hi", "Hello", "Hey", "Wow", "Yay", "Oh no", "Look out", "Go go go", "Nice", "Cool"], Z = ["!", "!!", "...", " friend!", " player!", " team!", " Let's go!", " I did it!", " Watch me!", " Ready?"];
  A.forEach(a => Z.forEach(z => { [1, 2, 3].forEach(s => { add("Say", "say \"" + a + z + "\" for " + s + " sec", "say", [a + z, s]); add("Say", "think \"" + a + z + "\" for " + s + " sec", "say", [a + z, s, 1]); }); }));
  add("Say", "stop talking", "say", ["", 0]);

  // ---- Control
  [.1, .2, .25, .3, .4, .5, .6, .75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20, 30].forEach(s => add("Control", "wait " + s + " sec", "wait", [s]));
  rng(1, 100).forEach(n => add("Control", "repeat " + n + " times", "repeat", [n], { begin: 1 }));
  add("Control", "forever", "forever", [], { begin: 1 }); add("Control", "end", "end", [], { end: 1 }); add("Control", "else", "else", []);
  add("Control", "stop everything", "stopall", []); add("Control", "stop this script", "stopthis", []); add("Control", "delete this clone", "deleteme", []);

  // ---- Conditions (if / wait until / repeat until)
  const CONDS = [["I touch the edge", ["edge"]], ["I touch anything", ["any"]]];
  rng(1, 30).forEach(n => CONDS.push(["I touch Sprite " + n, ["touch", n]]));
  KEYS.forEach(k => CONDS.push(["key " + k + " is down", ["key", k]]));
  [10, 25, 50, 75, 90].forEach(p => CONDS.push(["a " + p + "% chance", ["chance", p]]));
  [">", "<", "="].forEach(o => [0, 1, 2, 3, 4, 5, 10, 20, 50, 100].forEach(n => { CONDS.push(["score " + o + " " + n, ["score", o, n]]); CONDS.push(["lives " + o + " " + n, ["lives", o, n]]); CONDS.push(["my x " + o + " " + n * 2, ["x", o, n * 2]]); CONDS.push(["my y " + o + " " + n * 2, ["y", o, n * 2]]); }));
  ["a", "b", "c", "d", "e", "f", "g", "h"].forEach(v => [">", "<", "="].forEach(o => [0, 1, 5, 10].forEach(n => CONDS.push(["var " + v + " " + o + " " + n, ["var", "var " + v, o, n]]))));
  CONDS.forEach(c => { add("Conditions", "if " + c[0], "if", [c[1]], { begin: 1 }); add("Conditions", "wait until " + c[0], "waituntil", [c[1]]); add("Conditions", "repeat until " + c[0], "until", [c[1]], { begin: 1 }); });

  // ---- Variables
  VARS.forEach(v => [0, 1, 2, 3, 5, 10, 20, 50, 100, 500].forEach(n => add("Variables", "set " + v + " to " + n, "set", [v, n])));
  VARS.forEach(v => [-10, -5, -2, -1, 1, 2, 3, 5, 10, 25].forEach(n => add("Variables", "change " + v + " by " + n, "change", [v, n])));
  VARS.forEach(v => [5, 10, 100, 360].forEach(n => add("Variables", "set " + v + " to a random number up to " + n, "setrand", [v, n])));

  // ---- Game
  [1, 2, 3, 4, 5, 8, 10, 15, 20, 25, 30, 40, 50, 75, 100, 200, 500, 1000].forEach(n => { add("Game", "add " + n + " to score", "score", [n]); add("Game", "take " + n + " from score", "score", [-n]); add("Game", "set score to " + n, "setscore", [n]); });
  rng(1, 20).forEach(n => { add("Game", "set lives to " + n, "setlives", [n]); add("Game", "gain " + n + " lives", "lives", [n]); });
  add("Game", "lose a life", "lives", [-1]); add("Game", "you win!", "win", []); add("Game", "game over", "gameover", []); add("Game", "reset score", "setscore", [0]);
  ["Go!", "Level up!", "Be careful!", "Find the stars!", "Dodge them!", "Great job!", "Boss time!", "Hurry!", "Almost there!", "Bonus round!", "Get ready!", "Well done!", "Try again!", "Collect them all!", "Stay alive!"].forEach(m => [2, 3, 5].forEach(s => add("Game", "show message \"" + m + "\" for " + s + " sec", "msg", [m, s])));

  // ---- Physics
  [0, .1, .2, .3, .4, .5, .6, .8, 1, 1.5, 2].forEach(g => add("Physics", "set gravity to " + g, "grav", [g]));
  [0, .2, .4, .5, .6, .7, .8, .9].forEach(b => add("Physics", "set bounciness to " + b, "bounce", [b]));
  [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20].forEach(p => add("Physics", "jump with power " + p, "jump", [p]));
  rng(-12, 12).forEach(n => { add("Physics", "set speed x to " + n, "vx", [n]); add("Physics", "set speed y to " + n, "vy", [n]); add("Physics", "push x by " + n, "pushx", [n]); add("Physics", "push y by " + n, "pushy", [n]); });
  [0, .02, .05, .1, .2].forEach(f => add("Physics", "set friction to " + f, "fric", [f])); add("Physics", "floor is solid", "floor", [1]); add("Physics", "floor is not solid", "floor", [0]); add("Physics", "stop moving", "stopmove", []);

  // ---- Sound
  const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  for (let o = 1; o <= 7; o++) NOTES.forEach((n, i) => { const f = 440 * Math.pow(2, ((o + 1) * 12 + i - 69) / 12); [.1, .25, .5, 1].forEach(d => add("Sound", "play note " + n + o + " for " + d + " sec", "note", [Math.round(f * 100) / 100, d])); });
  ["beep", "boop", "zap", "boom", "pop", "coin", "jump", "laser", "alarm", "win", "lose", "whoosh"].forEach(s => add("Sound", "play sound " + s, "sfx", [s]));

  // ---- Effects
  COLORS.forEach(c => [5, 10, 20, 40, 80].forEach(n => add("Effects", "burst of " + n + " " + c[0] + " sparkles", "burst", [c[1], n])));
  [2, 4, 6, 8, 12, 16, 24].forEach(n => add("Effects", "shake the screen " + n, "shake", [n]));
  [2, 4, 6, 8, 12].forEach(n => add("Effects", "spin around " + n + " times", "spin", [n]));
  [1, 2, 3, 4, 5].forEach(n => add("Effects", "pulse " + n + " times", "pulse", [n]));

  // ---- Smart (behaviour blocks)
  rng(1, 30).forEach(n => [.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10].forEach(s => { add("Smart", "chase Sprite " + n + " at speed " + s, "chase", [n, s]); add("Smart", "run away from Sprite " + n + " at speed " + s, "flee", [n, s]); add("Smart", "point at Sprite " + n, "pointat", [n]); }));
  [.5, 1, 2, 3, 4, 5].forEach(s => add("Smart", "wander around at speed " + s, "wander", [s]));
  [.5, 1, 2, 3, 4, 5, 6, 8].forEach(s => { add("Smart", "fall down at speed " + s, "fall", [s]); add("Smart", "fly up at speed " + s, "fall", [-s]); });
  add("Smart", "stop being smart", "ai", [0]);
  [.5, 1, 2, 3, 4].forEach(s => add("Smart", "follow the mouse at speed " + s, "mouse", [s]));

  // ---- Spawn (clones). Spawned clones run "when I start as a clone".
  const SPN = [];
  [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50].forEach(n => PLACES.forEach(p => COLORS.forEach(c => SPN.push([n, p, c]))));
  SPN.forEach(s => add("Spawn", "make " + s[0] + " " + s[2][0] + " clone" + (s[0] > 1 ? "s" : "") + " " + s[1], "spawn", [s[0], PLACES.indexOf(s[1]), s[2][1]]));

  // exactly 10,000: spawn blocks are the flexible family
  const TARGET = 10000; if (BLOCKS.length < TARGET) console.warn("EXLAB: only " + BLOCKS.length + " blocks");
  while (BLOCKS.length > TARGET) { const l = BLOCKS.pop(); delete INDEX[l.op + "|" + JSON.stringify(l.a)]; } // spawn is the last family, so ids stay the same
  window.EXB = { BLOCKS, INDEX, CATS, COLORS, SHAPES, CHARS, KINDS, PALS, KEYS, PLACES, find: (op, ...a) => { const k = op + "|" + JSON.stringify(a); if (!(k in INDEX)) throw new Error("no block " + k); return INDEX[k]; } };
})();
