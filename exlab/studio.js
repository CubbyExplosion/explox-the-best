// Exlab studio: type-your-own blocks, draw your own character + backdrop, make a playable web page
(function () {
  const A = window.EXAPI, B = window.EXB, $ = id => document.getElementById(id), esc = A.esc;

  // ---------- 1. type your own words / steps ----------
  const scriptCard = $("script").parentNode, det = scriptCard.querySelector("details");
  const own = document.createElement("div");
  own.style.cssText = "margin-top:8px;padding:8px;border:2px dashed #3a4090;border-radius:10px";
  own.innerHTML = '<b class="note" style="color:#ffd34e">⌨ Type your own</b>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center">' +
    '<select id="o-kind"><option value="say">Say (speech bubble)</option><option value="msg">Big message</option><option value="move">Move steps</option></select>' +
    '<input id="o-text" placeholder="What should it say?" style="flex:1;min-width:150px" maxlength="120">' +
    '<select id="o-dir" style="display:none"><option>left</option><option>right</option><option>up</option><option>down</option></select>' +
    '<input id="o-num" type="number" min="1" value="2" style="width:70px" title="seconds">' +
    '<span class="note" id="o-unit">sec</span><button class="go" id="o-add">Add</button></div>';
  scriptCard.insertBefore(own, det);
  const sync = () => { const k = $("o-kind").value, mv = k === "move"; $("o-text").style.display = mv ? "none" : ""; $("o-dir").style.display = mv ? "" : "none"; $("o-unit").textContent = mv ? "steps" : "sec"; $("o-num").value = mv ? 50 : 2; $("o-num").title = mv ? "steps" : "seconds"; };
  $("o-kind").onchange = sync;
  $("o-add").onclick = () => {
    const k = $("o-kind").value, n = Math.max(1, +$("o-num").value || 1), s = A.cur();
    let it;
    if (k === "move") it = { cu: "move", dir: $("o-dir").value, steps: n };
    else { const t = $("o-text").value.trim(); if (!t) return A.toast("Type what you want it to say first."); it = { cu: k, text: t, secs: n }; }
    const at = A.selRow >= 0 ? A.selRow + 1 : s.blocks.length; s.blocks.splice(at, 0, it); A.selRow = at; A.drawScript(); A.persist(); if (k !== "move") $("o-text").value = "";
  };

  // ---------- 2. art studio ----------
  const sec = document.createElement("section"); sec.className = "card"; sec.style.cssText = "margin:0 10px 10px";
  sec.innerHTML = '<h2>🎨 DRAW YOUR OWN</h2>' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start">' +
    '<div><div style="display:flex;gap:6px;margin-bottom:6px"><button id="a-char" class="on">Character</button><button id="a-bg">Backdrop</button></div>' +
    '<canvas id="art" style="width:360px;max-width:100%;border:3px solid #3a4090;border-radius:10px;touch-action:none;cursor:crosshair;background:#fff"></canvas></div>' +
    '<div style="flex:1;min-width:220px"><div id="a-sw" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px"></div>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="color" id="a-col" value="#e53935" style="width:50px;height:34px;padding:0">' +
    '<label class="note">Brush <input type="range" id="a-size" min="1" max="30" value="6"></label><button id="a-eraser">Eraser</button><button id="a-clear">Clear</button><button id="a-fill">Fill all</button></div>' +
    '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button class="go" id="a-use">Use as character for the selected sprite</button><button id="a-usebg" class="go" style="display:none">Use as backdrop</button><button id="a-rm">Remove my drawing</button></div>' +
    '<p class="note" id="a-msg">Draw with the mouse or finger. Your picture is saved in this game.</p></div></div>';
  document.querySelector("main").after(sec);
  const cv = $("art"), x = cv.getContext("2d"), store = { char: document.createElement("canvas"), bg: document.createElement("canvas") };
  store.char.width = store.char.height = 96; store.bg.width = 480; store.bg.height = 360;
  let mode = "char", col = "#e53935", eraser = false;
  const bx = store.bg.getContext("2d"); bx.fillStyle = "#87ceeb"; bx.fillRect(0, 0, 480, 360);
  function show() { cv.width = store[mode].width; cv.height = store[mode].height; cv.style.aspectRatio = cv.width + "/" + cv.height; cv.style.background = mode === "char" ? "repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/20px 20px" : "#fff"; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(store[mode], 0, 0); $("a-use").style.display = mode === "char" ? "" : "none"; $("a-usebg").style.display = mode === "bg" ? "" : "none"; $("a-char").classList.toggle("on", mode === "char"); $("a-bg").classList.toggle("on", mode === "bg"); }
  const keep = () => { const c = store[mode].getContext("2d"); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(cv, 0, 0); };
  $("a-char").onclick = () => { keep(); mode = "char"; show(); }; $("a-bg").onclick = () => { keep(); mode = "bg"; show(); };
  $("a-sw").innerHTML = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e24aa", "#ec407a", "#6d4c41", "#111111", "#ffffff", "#9e9e9e", "#87ceeb", "#2e7d32", "#ffcc99"].map(c => `<button data-c="${c}" style="width:28px;height:28px;padding:0;background:${c}"></button>`).join("");
  $("a-sw").querySelectorAll("button").forEach(b => b.onclick = () => { col = b.dataset.c; $("a-col").value = col; eraser = false; });
  $("a-col").oninput = () => { col = $("a-col").value; eraser = false; }; $("a-eraser").onclick = () => { eraser = true; };
  $("a-clear").onclick = () => { x.clearRect(0, 0, cv.width, cv.height); };
  $("a-fill").onclick = () => { x.globalCompositeOperation = "source-over"; x.fillStyle = col; x.fillRect(0, 0, cv.width, cv.height); };
  let down = false, last = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height]; };
  const stroke = (p, q) => { const k = cv.width / 360 * (mode === "char" ? 1 : 1); x.lineCap = x.lineJoin = "round"; x.lineWidth = +$("a-size").value * (mode === "char" ? .5 : 1) * k; x.globalCompositeOperation = eraser ? "destination-out" : "source-over"; x.strokeStyle = x.fillStyle = col; x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(p[0], p[1]); x.stroke(); x.globalCompositeOperation = "source-over"; };
  cv.onpointerdown = e => { down = true; cv.setPointerCapture(e.pointerId); last = pos(e); stroke(last, [last[0] + .01, last[1]]); };
  cv.onpointermove = e => { if (!down) return; const p = pos(e); stroke(p, last); last = p; };
  cv.onpointerup = cv.onpointercancel = () => { down = false; keep(); };
  $("a-use").onclick = () => { keep(); const s = A.cur(); s.img = store.char.toDataURL("image/png"); A.drawAll(); A.persist(); $("a-msg").textContent = "Done! \"" + s.name + "\" now uses your drawing."; };
  $("a-usebg").onclick = () => { keep(); A.P.bgImg = store.bg.toDataURL("image/png"); A.persist(); $("a-msg").textContent = "Done! Your backdrop is in the game. Press Play."; window.EXE.redraw(); };
  $("a-rm").onclick = () => { if (mode === "char") { A.cur().img = null; A.drawAll(); } else { delete A.P.bgImg; } A.persist(); window.EXE.redraw(); $("a-msg").textContent = "Removed."; };
  show();

  // ---------- 3. make it a web page ----------
  const hb = document.createElement("button"); hb.textContent = "🌍 Publish"; hb.className = "go"; hb.id = "bpub"; $("bexp").after(hb);
  const player = (name, proj, blocksJs, engineJs) => {
    const safe = s => s.replace(/<\/script/gi, "<\\/script");
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(name) + '</title><style>body{margin:0;background:#0c0e24;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:10px}canvas{width:100%;max-width:640px;aspect-ratio:4/3;background:#000;border-radius:12px;touch-action:none}button{font:inherit;font-weight:800;background:#1f8a46;color:#fff;border:2px solid #3ddc6a;border-radius:10px;padding:8px 18px;cursor:pointer}small{color:#a8b0e0}</style></head><body><h1 style="margin:0">' + esc(name) + '</h1><canvas id="stage" width="480" height="360" tabindex="0"></canvas><button id="go">▶ Play</button><small>Arrow keys, letters and space. Made with Exlab.</small>' +
      '<script>' + safe(blocksJs) + '<\/script><script>' + safe(engineJs) + '<\/script><script>' +
      'var PROJ=' + JSON.stringify(proj).replace(/</g, "\\u003c") + ';var E=window.EXE,game=null,raf=0;' +
      'function play(){cancelAnimationFrame(raf);game=new E.Game(document.getElementById("stage"),JSON.parse(JSON.stringify(PROJ)),{});document.getElementById("go").textContent="▶ Restart";document.getElementById("stage").focus();var last=0,acc=0;function loop(ts){if(!game)return;acc+=Math.min(100,ts-last);last=ts;while(acc>=16.67){game.step();acc-=16.67}game.draw();raf=requestAnimationFrame(loop)}raf=requestAnimationFrame(function(ts){last=ts;loop(ts)})}' +
      'var KN={ArrowUp:"up arrow",ArrowDown:"down arrow",ArrowLeft:"left arrow",ArrowRight:"right arrow"," ":"space",Enter:"enter",Shift:"shift"};function kn(e){return KN[e.key]||(e.key.length===1?e.key.toLowerCase():null)}' +
      'addEventListener("keydown",function(e){if(!game)return;var k=kn(e);if(k){game.key(k,true);if(k.indexOf("arrow")>-1||k==="space")e.preventDefault()}});addEventListener("keyup",function(e){if(!game)return;var k=kn(e);if(k)game.key(k,false)});' +
      'function sp(e){var r=document.getElementById("stage").getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*480-240,y:180-(e.clientY-r.top)/r.height*360}}' +
      'var st=document.getElementById("stage");st.addEventListener("pointermove",function(e){if(game)game.mouse=sp(e)});st.addEventListener("pointerdown",function(e){if(game){var p=sp(e);game.mouse=p;game.click(p.x,p.y)}});' +
      'E.redraw=function(){if(!game){var g=new E.Game(st,JSON.parse(JSON.stringify(PROJ)),{});g.runners=[];g.draw()}};E.redraw();document.getElementById("go").onclick=play;' +
      '<\/script></body></html>';
  };
  hb.onclick = async () => {
    const P = A.P, name = (P.name || "My Game").trim();
    // keep personal things out of anything public
    const texts = [name].concat(P.sprites.map(s => s.name), P.sprites.flatMap(s => s.blocks.filter(b => b.text).map(b => b.text))).join(" ");
    if (/@|https?:\/\/|www\.|\d{7,}/i.test(texts)) return A.toast("Stop! Your game has an email, a web address or a long number in it. Take that out before publishing - never put personal details in a public game.");
    try {
      const [bj, ej] = await Promise.all([fetch("blocks.js").then(r => r.text()), fetch("engine.js").then(r => r.text())]);
      const html = player(name, P, bj, ej), a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([html], { type: "text/html" })); a.download = name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() + ".html"; a.click();
      A.toast("Your game page was saved as " + a.download + ". It plays by itself - open it to test. To put it on the internet for the whole world, ask a parent to upload it with you (like on your other sites). Keep your real name, school and photos out of it.");
    } catch (e) { A.toast("Could not make the page here. Open Exlab from the server (not as a file) and try again."); }
  };
})();
