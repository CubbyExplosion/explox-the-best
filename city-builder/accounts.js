/* City Builder accounts: a username + 4-digit PIN, kept in THIS browser (no email, no real name).
   Each account can hold 2 cities for free. Extra city storage comes in packs of 1, 5, 10 or 50.
   Real payments need a server + Stripe (a parent sets that up with him). Until CB_PAY_URL is set, the
   buy buttons only work in TEST mode (localhost, or open the page with ?test=1) and say so clearly. */
(function () {
  "use strict";
  const FREE = 2, PACKS = [[1, 0.99], [5, 3.99], [10, 6.99], [50, 24.99]], AK = "cb-accounts", SK = "cb-session";
  window.CB_PAY_URL = window.CB_PAY_URL || ""; // later: the server's checkout address
  const TEST = /[?&]test=1/.test(location.search) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const hash = s => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return String(h); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = id => document.getElementById(id);
  let A = jget(AK, {}), sess = jget(SK, null), switching = false;
  if (sess && !A[sess.u]) sess = null;
  const me = () => (sess && A[sess.u]) || null;
  const cap = a => FREE + (a.extra || 0);
  const ckey = (u, id) => "citybuilder-save-" + u + "-" + id;
  window.CBACC = { FREE, PACKS, key() { return !switching && me() ? ckey(sess.u, sess.c) : null; }, get user() { return sess && sess.u; }, capacity() { return me() ? cap(me()) : 0; } };

  function sheet(html) {
    let o = $("acc-ov");
    if (!o) { o = document.createElement("div"); o.id = "acc-ov"; o.style.cssText = "position:fixed;inset:0;background:#06101acc;z-index:50;display:flex;align-items:center;justify-content:center;padding:14px"; document.body.appendChild(o); }
    o.innerHTML = '<div style="background:#14283a;border:3px solid #5fd4a0;border-radius:16px;padding:18px;max-width:480px;width:100%;max-height:92vh;overflow:auto">' + html + "</div>";
  }

  function loginScreen(msg) {
    sheet('<h2 style="font-size:20px">CITY BUILDER ACCOUNT</h2><p class="note">Pick a made-up username (not your real name) and a 4-digit PIN. No email needed. Do not use a PIN you use anywhere else. Your cities are saved on this device.</p>' +
      '<input id="a-u" placeholder="username" maxlength="16" style="width:100%;margin:4px 0;padding:8px;border-radius:8px"><input id="a-p" placeholder="4-digit PIN" inputmode="numeric" maxlength="4" type="password" style="width:100%;margin:4px 0;padding:8px;border-radius:8px">' +
      '<p id="a-m" class="bad">' + (msg || "") + '</p><button id="a-in" class="go">Log in</button> <button id="a-new">Make a new account</button>');
    const get = () => ({ u: $("a-u").value.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""), p: $("a-p").value });
    const say = t => { $("a-m").textContent = t; };
    $("a-in").onclick = () => { const { u, p } = get(); if (!A[u] || A[u].pin !== hash(u + p)) return say("That username or PIN is not right."); enter(u); };
    $("a-new").onclick = () => {
      const { u, p } = get();
      if (u.length < 3) return say("Username: at least 3 letters or numbers.");
      if (!/^\d{4}$/.test(p)) return say("The PIN must be exactly 4 numbers.");
      if (A[u]) return say("That username is taken on this device.");
      const first = Object.keys(A).length === 0;
      A[u] = { pin: hash(u + p), extra: 0, cities: [{ id: 1, name: "My first city" }], nextId: 2 };
      try { const old = localStorage.getItem("citybuilder-save"); if (old && first) localStorage.setItem(ckey(u, 1), old); } catch (e) {}
      jset(AK, A); enter(u);
    };
  }
  function leave() { try { if (window.CB) CB.setSave(); } catch (e) {} switching = true; }
  function enter(u) { switching = true; sess = { u, c: A[u].cities[0].id }; jset(SK, sess); location.reload(); }
  function openCity(id) { leave(); sess.c = id; jset(SK, sess); location.reload(); }
  function logout() { leave(); try { localStorage.removeItem(SK); } catch (e) {} location.reload(); }
  function addCity() { const a = me(); if (a.cities.length >= cap(a)) return; const id = a.nextId++; a.cities.push({ id, name: "City " + id }); jset(AK, A); openCity(id); }
  function delCity(id) {
    const a = me(); if (a.cities.length < 2) return; if (!confirm("Delete this city for good?")) return;
    a.cities = a.cities.filter(c => c.id !== id); try { localStorage.removeItem(ckey(sess.u, id)); } catch (e) {}
    jset(AK, A); if (sess.c === id) openCity(a.cities[0].id); else render();
  }
  function renameCity(id) { const a = me(), c = a.cities.find(x => x.id === id), n = prompt("City name:", c.name); if (n && n.trim()) { c.name = n.trim().slice(0, 24); jset(AK, A); render(); } }

  function buy(n) {
    const a = me(); if (!a) return;
    if (window.CB_PAY_URL) { location.href = window.CB_PAY_URL + "?pack=" + n + "&user=" + encodeURIComponent(sess.u); return; }
    if (TEST) { if (confirm("TEST MODE: add " + n + " city slot(s) without paying? (This only works while testing.)")) { a.extra = (a.extra || 0) + n; jset(AK, A); render(); } return; }
    alert("Buying storage is not switched on yet. A parent sets up the payments with you first.");
  }
  function render() {
    const el = $("acct"); if (!el) return; const a = me();
    if (!a) { el.innerHTML = '<button id="x-li" class="go">Log in</button>'; $("x-li").onclick = () => loginScreen(); return; }
    const c = cap(a), used = a.cities.length;
    el.innerHTML = "<p>Account: <b>" + esc(sess.u) + '</b> <button id="x-out">Log out</button></p><p>Cities saved: <b>' + used + " / " + c + "</b> (" + FREE + " free" + (a.extra ? ", +" + a.extra + " bought" : "") + ')</p><div id="x-list"></div><p><button id="x-add" class="go"' + (used >= c ? " disabled" : "") + ">New city</button></p>" +
      '<p class="note">More storage:</p><div style="display:flex;gap:6px;flex-wrap:wrap">' + PACKS.map(p => '<button data-n="' + p[0] + '">+' + p[0] + (p[0] > 1 ? " slots" : " slot") + "<br><b>$" + p[1].toFixed(2) + "</b></button>").join("") + "</div>" +
      '<p class="note">' + (window.CB_PAY_URL ? "" : TEST ? "TEST MODE: buying is free and only for testing." : "Buying is not switched on yet.") + "</p>";
    $("x-list").innerHTML = a.cities.map(ct => '<div class="row"><span class="nm">' + (ct.id === sess.c ? "&#9654; " : "") + esc(ct.name) + '</span><span><button data-o="' + ct.id + '"' + (ct.id === sess.c ? " disabled" : "") + '>Open</button> <button data-r="' + ct.id + '">Rename</button>' + (used > 1 ? ' <button data-d="' + ct.id + '">Delete</button>' : "") + "</span></div>").join("");
    $("x-out").onclick = logout; $("x-add").onclick = addCity;
    el.querySelectorAll("[data-o]").forEach(b => { b.onclick = () => openCity(+b.dataset.o); });
    el.querySelectorAll("[data-r]").forEach(b => { b.onclick = () => renameCity(+b.dataset.r); });
    el.querySelectorAll("[data-d]").forEach(b => { b.onclick = () => delCity(+b.dataset.d); });
    el.querySelectorAll("[data-n]").forEach(b => { b.onclick = () => buy(+b.dataset.n); });
  }
  function start() { render(); if (!me()) loginScreen(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
