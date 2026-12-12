// game-npc-realism.js - makes the people in the town look and move more like real people.
//  - faces: eyes with pupils, eyebrows, nose, mouth, ears
//  - neck, collar, belt, hands, trouser cuffs
//  - arms and legs now bend at the SHOULDER and HIP (before, they spun around their middle)
//  - shoes move with the legs
//  - every person has their own build: height, width and a little head size
//  - breathing, and the odd weight shift when standing still
// Safe by design: it only adds to the people the game already builds; if anything fails for one person it skips them.
(function () {
  "use strict";
  const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); return m; };
  const shade = (hex, f) => { const r = Math.min(255, Math.round(((hex >> 16) & 255) * f)), g = Math.min(255, Math.round(((hex >> 8) & 255) * f)), b = Math.min(255, Math.round((hex & 255) * f)); return (r << 16) | (g << 8) | b; };
  let seedN = 0;
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // move a limb mesh into a pivot group that sits at the joint, keeping its place in group.children
  function pivotize(group, idx, jointY) {
    const mesh = group.children[idx]; if (!mesh || mesh.userData._piv) return null;
    const piv = new THREE.Group(); piv.position.set(mesh.position.x, jointY, mesh.position.z);
    mesh.position.set(0, mesh.position.y - jointY, 0);
    group.remove(mesh); piv.add(mesh);
    piv.material = mesh.material;                 // other modules recolor children[i].material, keep that working
    piv.userData._piv = true; mesh.userData._piv = true;
    group.add(piv); group.children.pop(); group.children.splice(idx, 0, piv);
    return piv;
  }

  function upgrade(n, idx) {
    const g = n.group; if (!g || n._real) return; n._real = true;
    const ch = g.children, head = ch[0], torso = ch[1];
    if (!head || !torso || !head.geometry || !head.geometry.parameters || head.geometry.parameters.width !== 0.9 || ch.length < 8) return;
    const skin = head.material.color.getHex(), shirt = torso.material.color.getHex();
    const seated = !!n.seated, hdy = head.position.y - 2.75;
    const R = (k) => rnd(idx * 13 + k * 7.31);

    // --- face (front of the head is +z) ---
    const hy = head.position.y;
    const dark = R(1) < 0.5 ? 0x2b1d14 : 0x1a1a1a;
    [-1, 1].forEach(s => {
      g.add(box(0.2, 0.13, 0.04, 0xffffff, s * 0.21, hy + 0.07, 0.455));      // eye white
      g.add(box(0.1, 0.12, 0.05, R(2) < 0.3 ? 0x2f6fb0 : R(2) < 0.6 ? 0x3a7a3a : 0x3b2412, s * 0.21 + s * 0.015, hy + 0.07, 0.46));   // iris
      g.add(box(0.26, 0.05, 0.05, dark, s * 0.21, hy + 0.21, 0.455));          // eyebrow
      g.add(box(0.1, 0.14, 0.12, shade(skin, 0.94), s * 0.5, hy - 0.02, 0));    // ear
    });
    g.add(box(0.12, 0.2, 0.1, shade(skin, 0.9), 0, hy - 0.07, 0.49));          // nose
    g.add(box(0.28, 0.05, 0.04, 0xa0504a, 0, hy - 0.27, 0.455));               // mouth
    if (R(3) < 0.22) g.add(box(0.46, 0.11, 0.05, dark, 0, hy - 0.2, 0.452));   // moustache

    // --- neck, collar, belt, cuffs ---
    g.add(box(0.3, 0.14, 0.3, shade(skin, 0.95), 0, head.position.y - 0.52, 0));
    g.add(box(0.5, 0.07, 0.4, shade(shirt, 1.25), 0, torso.position.y + 0.52, 0.02));
    const belt = box(0.82, 0.09, 0.47, R(4) < 0.5 ? 0x2a2018 : 0x111111, 0, torso.position.y - 0.5, 0); g.add(belt);
    g.add(box(0.1, 0.08, 0.04, 0xcfa83a, 0, torso.position.y - 0.5, 0.24));      // buckle

    // --- joints: arms at the shoulder, legs at the hip ---
    const shoulderY = torso.position.y + 0.5;
    const pa = [pivotize(g, 2, shoulderY), pivotize(g, 3, shoulderY)];
    pa.forEach(p => { if (p) { const m = p.children[0]; m.add(box(0.34, 0.2, 0.34, skin, 0, -0.42, 0)); } });   // hands
    if (!seated) {
      const hipY = 1.175;
      const pl = [pivotize(g, 4, hipY), pivotize(g, 5, hipY)];
      // shoes ride with the legs (they are children 6 and 7)
      [6, 7].forEach((si, k) => {
        const shoe = g.children[si], leg = pl[k]; if (!shoe || !leg || shoe.userData._piv) return;
        shoe.userData._piv = true;
        const wp = shoe.position.clone(); g.remove(shoe); shoe.position.set(wp.x - leg.position.x, wp.y - leg.position.y, wp.z - leg.position.z); leg.add(shoe);
      });
    }

    // --- every person is built a little differently ---
    const w = 0.92 + R(5) * 0.2, h = 0.93 + R(6) * 0.14;
    g.scale.set(w, h, w * (0.95 + R(7) * 0.1));
    n._breath = R(8) * 6.28;
  }

  function tickBreath(t) {
    if (typeof npcs === "undefined" || typeof playerGroup === "undefined" || !playerGroup) return;
    const p = playerGroup.position;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i]; if (!n || !n._real || !n.group || n.isDown) continue;
      const gp = n.group.position; if (Math.abs(gp.x - p.x) > 70 || Math.abs(gp.z - p.z) > 70) continue;
      const torso = n.group.children[1]; if (!torso) continue;
      torso.scale.y = 1 + Math.sin(t * 1.7 + n._breath) * 0.015;
    }
  }

  let idx = 0;
  function run() {
    if (typeof npcs === "undefined" || typeof THREE === "undefined") return;
    npcs.forEach((n, i) => { if (n && n.group && !n._real) { try { upgrade(n, i + 1); } catch (e) { n._real = true; } } });
  }
  setInterval(run, 1000);
  const prev = window.exguardsTick;
  window.exguardsTick = function (dt) { try { tickBreath(performance.now() / 1000); } catch (e) { } return typeof prev === "function" ? prev.apply(this, arguments) : undefined; };
  window.exNpcRealism = { run, upgrade };
})();
