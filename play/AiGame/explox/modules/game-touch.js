// Touch screen extras: things that used to need a keyboard.
// - FIGHT button (the F key) while you are on foot
// - when placing a wall/floor in Build mode: ROTATE, PLACE and CANCEL buttons, and a finger
//   that drags to look around no longer places the piece by accident
(function () {
  "use strict";
  let lastTouch = -1e9;
  const placing = () => { const h = document.getElementById("exbhint"); return !!(h && h.style.display === "block"); };
  const isTouch = () => document.documentElement.classList.contains("touch") || lastTouch > 0;
  window.addEventListener("touchstart", () => { lastTouch = performance.now(); }, { capture: true, passive: true });
  // a tap makes the browser send a fake mouse click afterwards; while placing, only the PLACE button should place
  window.addEventListener("mousedown", e => {
    if (placing() && performance.now() - lastTouch < 1000) { e.stopImmediatePropagation(); }
  }, true);

  const BTN = "position:fixed;border-radius:50%;background:rgba(0,0,0,0.5);border:2px solid rgba(255,255,255,0.55);color:#fff;font-weight:bold;" +
    "display:none;align-items:center;justify-content:center;z-index:15;touch-action:none;user-select:none;-webkit-user-select:none;" +
    "pointer-events:auto;box-shadow:0 2px 8px rgba(0,0,0,0.4);font-family:system-ui,sans-serif;";
  function tapButton(id, text, css, fn) {
    const b = document.createElement("div");
    b.id = id; b.textContent = text; b.style.cssText = BTN + css;
    b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); b.style.transform = "scale(0.94)"; try { fn(); } catch (err) { console.error(err); } });
    const up = () => { b.style.transform = ""; };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
    return b;
  }
  const key = code => (document.body || window).dispatchEvent(new KeyboardEvent("keydown", { code, key: code, bubbles: true, cancelable: true }));

  let fightBtn = null, bar = null;
  function mount() {
    const mc = document.getElementById("mobileControls");
    if (!mc || !document.body) return false;
    fightBtn = tapButton("mobileFightBtn", "FIGHT", "right:168px;bottom:180px;width:58px;height:58px;font-size:11px;border-color:rgba(255,170,60,0.85);",
      () => { if (typeof tryFightKey === "function") tryFightKey(); });
    mc.appendChild(fightBtn);
    bar = document.createElement("div");
    bar.id = "mobileBuildBar";
    bar.style.cssText = "position:fixed;left:50%;top:118px;transform:translateX(-50%);display:none;gap:10px;z-index:10000;";
    const pill = "position:static;display:flex;border-radius:22px;width:auto;height:44px;padding:0 16px;font-size:14px;";
    bar.appendChild(tapButton("mobileBuildRotate", "ROTATE", pill, () => key("KeyR")));
    bar.appendChild(tapButton("mobileBuildPlace", "PLACE", pill + "background:rgba(60,150,70,0.85);", () => key("Enter")));
    bar.appendChild(tapButton("mobileBuildCancel", "CANCEL", pill + "background:rgba(180,50,60,0.8);", () => key("Escape")));
    document.body.appendChild(bar);
    return true;
  }
  function update() {
    if (!fightBtn && !mount()) return;
    let onFoot = true;
    try { onFoot = !inCar && !playerSeated && typeof currentUser !== "undefined" && !!currentUser; } catch (e) { }
    fightBtn.style.display = onFoot && !placing() ? "flex" : "none";
    bar.style.display = placing() && isTouch() ? "flex" : "none";
  }
  setInterval(update, 200);

  // on phones the Build button and the Bag label sat on top of the joystick
  const css = document.createElement("style");
  css.textContent = "html.touch #exbbtn{top:150px;bottom:auto;left:12px;padding:6px 12px}" +
    "html.touch #exupbag{bottom:16px;left:165px}";
  document.head.appendChild(css);

  window.exTouch = { update, placing, isTouch, get fightBtn() { return fightBtn; }, get bar() { return bar; } };
})();
