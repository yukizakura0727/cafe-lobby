// 星読みの館：家具・建具の部品集
HK.manorParts = function (K) {
  'use strict';
  var scene = K.scene, toon = K.toon, glow = K.glow, rnd = K.rnd, mixc = K.mixc, grad = K.grad, tex = K.tex;
  var halos = [], softs = [], lights = [], winHalos = [];
  function halo(par, x, y, z, size, c, op) { var sp = K.halo(par || scene, x, y, z, size, c, op); halos.push({ sp: sp, op: op }); return sp; }
  var P = {};
  var VG = P.VG = K.toonV();
  var WD = P.WD = toon(0x3c2838), WM = P.WM = toon(0x6a4438), WL = P.WL = toon(0x93684a), BR = P.BR = toon(0xc8963c), CR = P.CR = toon(0xcfc3ae), IR = P.IR = toon(0x2e2a3c), ST = P.ST = toon(0x8a8496);
  function G(par, x, y, z, ry) { var g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (ry) g.rotation.y = ry; (par || scene).add(g); return g; }
  function M(geo, mat, x, y, z, par) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (par || scene).add(m); return m; }
  function box(w, h, d, mat, x, y, z, par) { return M(new THREE.BoxGeometry(w, h, d), mat, x, y, z, par); }
  function gbox(w, h, d, top, bot, x, y, z, par) { var m = box(w, h, d, VG, x, y, z, par); grad(m.geometry, top, bot); return m; }
  function cyl(rt, rb, h, mat, x, y, z, par, seg) { return M(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat, x, y, z, par); }
  function gcyl(rt, rb, h, top, bot, x, y, z, par, seg) { return M(grad(new THREE.CylinderGeometry(rt, rb, h, seg || 12), top, bot), VG, x, y, z, par); }
  function sph(r, mat, x, y, z, par, d) { return M(new THREE.SphereGeometry(r, d || 10, Math.max(4, (d || 10) - 2)), mat, x, y, z, par); }
  function gsph(r, top, bot, x, y, z, par) { return M(grad(new THREE.SphereGeometry(r, 12, 10), top, bot), VG, x, y, z, par); }
  function stick(a, b, r, mat, par, r2) { return K.stick(a, b, r, mat, par, r2); }
  function pl(w, h, mat, x, y, z, par, ry) { var m = M(new THREE.PlaneGeometry(w, h), mat, x, y, z, par); if (ry) m.rotation.y = ry; m.userData.noShadow = true; return m; }
  function flat(w, d, mat, x, y, z, par) { var m = M(new THREE.PlaneGeometry(w, d), mat, x, y, z, par); m.rotation.x = -Math.PI / 2; m.userData.flat = true; return m; }
  function rep(t, x, y) { var c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y || 1); return c; }
  function soft(c) { var e = mixc(c, 0x000000, 0.62), m = toon(c, { emissive: e }); softs.push({ m: m, e: e.clone() }); return m; }   // ほんのり光る色（まぶしくしない）
  function hx(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  P.G = G; P.M = M; P.box = box; P.gbox = gbox; P.cyl = cyl; P.gcyl = gcyl; P.sph = sph; P.gsph = gsph; P.stick = stick; P.pl = pl; P.flat = flat; P.rep = rep; P.soft = soft;
  var anim = P.anim = [];
  P.halos = halos; P.softs = softs; P.lights = lights; P.winHalos = winHalos;

  // ---------------- 模様 ----------------
  var T = P.T = {};
  T.parquet = tex(32, 32, function (c) {
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { var v = rnd(-12, 12), a = (x + y) % 2; c.fillStyle = 'rgb(' + ((150 + v) | 0) + ',' + ((104 + v) | 0) + ',' + ((82 + v) | 0) + ')'; c.fillRect(x * 8, y * 8, 8, 8); c.fillStyle = 'rgba(40,20,40,0.5)'; for (var i = 0; i < 8; i += 4) { if (a) c.fillRect(x * 8 + i, y * 8, 1, 8); else c.fillRect(x * 8, y * 8 + i, 8, 1); } }
  });
  T.marble = tex(32, 32, function (c) {
    for (var y = 0; y < 2; y++) for (var x = 0; x < 2; x++) { c.fillStyle = (x + y) % 2 ? '#a8a2b4' : '#8a86a2'; c.fillRect(x * 16, y * 16, 16, 16); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x * 16 + 2, y * 16 + 3, 9, 1); c.fillRect(x * 16 + 6, y * 16 + 10, 7, 1); }
    c.fillStyle = '#c8963c'; [[0, 0], [16, 0], [0, 16], [16, 16], [32, 32], [32, 0], [0, 32], [16, 32], [32, 16]].forEach(function (p) { c.fillRect(p[0] - 1, p[1] - 1, 3, 3); });
    c.fillStyle = 'rgba(50,40,80,0.45)'; c.fillRect(0, 0, 32, 1); c.fillRect(0, 16, 32, 1); c.fillRect(0, 0, 1, 32); c.fillRect(16, 0, 1, 32);
  });
  T.plaza = tex(32, 32, function (c) {
    c.fillStyle = '#4e5a84'; c.fillRect(0, 0, 32, 32);
    for (var y = 0; y < 2; y++) for (var x = 0; x < 2; x++) { var v = rnd(-8, 8); c.fillStyle = 'rgb(' + ((86 + v) | 0) + ',' + ((98 + v) | 0) + ',' + ((140 + v) | 0) + ')'; c.fillRect(x * 16 + 1, y * 16 + 1, 15, 15); c.fillStyle = 'rgba(190,200,240,0.4)'; c.fillRect(x * 16 + 7, y * 16 + 8, 3, 1); c.fillRect(x * 16 + 8, y * 16 + 7, 1, 3); }
  });
  T.path = tex(32, 32, function (c) { c.fillStyle = '#6a6478'; c.fillRect(0, 0, 32, 32); for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { var v = rnd(-10, 10); c.fillStyle = 'rgb(' + ((168 + v) | 0) + ',' + ((158 + v) | 0) + ',' + ((150 + v) | 0) + ')'; c.fillRect(x * 8 + (y % 2 ? 4 : 0) + 1, y * 8 + 1, 7, 7); } });
  function paper(base, line, dot) {
    return tex(32, 32, function (c) {
      c.fillStyle = base; c.fillRect(0, 0, 32, 32); c.fillStyle = line; for (var x = 0; x < 32; x += 8) c.fillRect(x, 0, 1, 32);
      c.fillStyle = dot; [[4, 6], [20, 6], [12, 22], [28, 22]].forEach(function (p) { c.fillRect(p[0] - 1, p[1], 3, 1); c.fillRect(p[0], p[1] - 1, 1, 3); });
    });
  }
  T.wpLav = paper('#7e78b4', '#8a84c0', '#d8b060'); T.wpTeal = paper('#3f7a84', '#4a868e', '#d8b060'); T.wpRose = paper('#a8708c', '#b47c96', '#f0d8a0'); T.wpNavy = paper('#3c4682', '#46508c', '#d8b060'); T.wpPlum = paper('#6a4a7c', '#765686', '#d8b060');
  T.books = tex(96, 16, function (c) {
    c.fillStyle = '#1c1228'; c.fillRect(0, 0, 96, 16);
    var col = ['#8a3050', '#2a7a78', '#c8963c', '#3a44a0', '#3a7050', '#c06a84', '#cfc3ae', '#6a4090', '#b85a38', '#2a80b0', '#5a3a30'];
    var x = 0; while (x < 96) { var w = 2 + ((Math.random() * 3) | 0), h = 10 + ((Math.random() * 5) | 0); if (Math.random() < 0.06) { x += 3; continue; } c.fillStyle = col[(Math.random() * col.length) | 0]; c.fillRect(x, 16 - h, w, h); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x, 16 - h, 1, h); if (w > 2) { c.fillStyle = '#e0b860'; c.fillRect(x + 1, 16 - h + 2, w - 2, 1); } x += w; }
  });
  T.sky = tex(128, 128, function (g, w, h) {
    var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#080c30'); gr.addColorStop(0.55, '#183a78'); gr.addColorStop(1, '#2a6a88'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    [[30, 40, 46, 'rgba(140,80,220,0.28)'], [92, 70, 40, 'rgba(40,180,180,0.24)'], [64, 100, 50, 'rgba(60,110,240,0.22)']].forEach(function (b) { var r = g.createRadialGradient(b[0], b[1], 1, b[0], b[1], b[2]); r.addColorStop(0, b[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
    var sc = ['#ffffff', '#ffe9a8', '#bfe0ff', '#ffc4e6']; for (var i = 0; i < 150; i++) { g.fillStyle = sc[i % 4]; g.globalAlpha = rnd(0.4, 0.95); g.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1); } g.globalAlpha = 1;
  }, true);
  T.skyDay = tex(128, 128, function (g, w, h) {
    var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4f8ed0'); gr.addColorStop(0.6, '#8cc0e4'); gr.addColorStop(1, '#cfe6ee'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    [[26, 34, 15], [44, 40, 19], [62, 36, 13], [92, 78, 17], [108, 84, 12], [16, 96, 14], [34, 102, 18], [78, 20, 10]].forEach(function (c) {
      g.fillStyle = 'rgba(200,220,236,0.9)'; g.beginPath(); g.arc(c[0], c[1] + 3, c[2], 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(c[0], c[1], c[2] * 0.9, 0, 7); g.fill();
    });
  }, true);
  var SKY = P.SKY = new THREE.MeshBasicMaterial({ map: T.sky, color: 0xd0d0e8 });
  var SKYD = P.SKYD = new THREE.MeshBasicMaterial({ map: T.skyDay, color: 0xdcdcdc });
  P.paper = paper;
  T.honey = tex(32, 32, function (c) { for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { var v = rnd(-12, 12), a = (x + y) % 2; c.fillStyle = 'rgb(' + ((204 + v) | 0) + ',' + ((158 + v) | 0) + ',' + ((104 + v) | 0) + ')'; c.fillRect(x * 8, y * 8, 8, 8); c.fillStyle = 'rgba(110,60,30,0.4)'; for (var i = 0; i < 8; i += 4) { if (a) c.fillRect(x * 8 + i, y * 8, 1, 8); else c.fillRect(x * 8, y * 8 + i, 8, 1); } } });
  T.tile = tex(32, 32, function (c) { for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { var v = rnd(-8, 8); c.fillStyle = (x + y) % 2 ? 'rgb(' + ((236 + v) | 0) + ',' + ((206 + v) | 0) + ',' + ((132 + v) | 0) + ')' : 'rgb(' + ((232 + v) | 0) + ',' + ((224 + v) | 0) + ',' + ((204 + v) | 0) + ')'; c.fillRect(x * 8, y * 8, 8, 8); } c.fillStyle = 'rgba(140,110,80,0.3)'; for (var i = 0; i < 32; i += 8) { c.fillRect(i, 0, 1, 32); c.fillRect(0, i, 32, 1); } });
  T.grass = tex(32, 32, function (c) { c.fillStyle = '#6ea862'; c.fillRect(0, 0, 32, 32); for (var i = 0; i < 60; i++) { c.fillStyle = i % 3 ? '#7cb86c' : '#5c9858'; c.fillRect((Math.random() * 32) | 0, (Math.random() * 32) | 0, 1, 2); } for (var k = 0; k < 4; k++) { c.fillStyle = ['#f0e8d8', '#f0c860', '#e89ab0', '#f0e8d8'][k]; c.fillRect((Math.random() * 30) | 0, (Math.random() * 30) | 0, 1, 1); } });
  T.deck = tex(32, 32, function (c) { for (var x = 0; x < 8; x++) { var v = rnd(-12, 12); c.fillStyle = 'rgb(' + ((176 + v) | 0) + ',' + ((128 + v) | 0) + ',' + ((92 + v) | 0) + ')'; c.fillRect(x * 4, 0, 4, 32); c.fillStyle = 'rgba(70,40,30,0.45)'; c.fillRect(x * 4, 0, 1, 32); c.fillRect(x * 4, (Math.random() * 30) | 0, 4, 1); } });
  T.mosaic = tex(32, 32, function (c) { var col = ['#e8b84a', '#4aa8c0', '#e87a5a', '#f2ead8', '#6ab878', '#5a78d0']; for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) { c.fillStyle = col[(x * 3 + y * 5 + ((x * y) % 3)) % 6]; c.fillRect(x * 4, y * 4, 4, 4); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x * 4, y * 4, 4, 1); c.fillRect(x * 4, y * 4, 1, 4); } });
  T.stained = tex(32, 32, function (c) {
    c.translate(16, 16); var col = ['#c85a78', '#4a8ad0', '#d8a848', '#4aa890', '#8a68c8', '#d87a48'];
    for (var i = 0; i < 12; i++) { c.fillStyle = col[i % 6]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 15, i * Math.PI / 6, (i + 1) * Math.PI / 6); c.fill(); }
    c.fillStyle = '#e0c070'; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); c.strokeStyle = '#2a2038'; c.lineWidth = 1; for (var k = 0; k < 12; k++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(k * Math.PI / 6) * 15, Math.sin(k * Math.PI / 6) * 15); c.stroke(); } c.beginPath(); c.arc(0, 0, 10, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 5, 0, 7); c.stroke();
  });
  T.rail = tex(64, 32, function (c) {
    c.clearRect(0, 0, 64, 32); c.fillStyle = '#3c2838'; c.fillRect(0, 0, 64, 3); c.fillRect(0, 29, 64, 3); c.fillStyle = '#c8963c'; c.fillRect(0, 1, 64, 1);
    for (var x = 0; x < 64; x += 16) { c.fillStyle = '#3c2838'; c.fillRect(x, 0, 3, 32); c.strokeStyle = '#3c2838'; c.lineWidth = 1; c.beginPath(); c.arc(x + 9.5, 10, 4, 0, 7); c.stroke(); c.beginPath(); c.arc(x + 9.5, 22, 4, 0, 7); c.stroke(); c.fillStyle = '#c8963c'; c.fillRect(x + 8, 14, 3, 4); c.fillStyle = '#3c2838'; c.fillRect(x + 9, 3, 1, 26); }
  });
  T.railG = tex(64, 32, function (c) {
    c.clearRect(0, 0, 64, 32); c.fillStyle = '#a87c34'; c.fillRect(0, 2, 64, 3); c.fillRect(0, 28, 64, 3);
    for (var x = 0; x < 64; x += 8) { c.fillStyle = '#a87c34'; c.fillRect(x + 3, 0, 2, 32); c.fillStyle = '#e0b860'; c.fillRect(x + 3, 0, 2, 2); c.strokeStyle = '#8a6428'; c.beginPath(); c.arc(x + 8, 16, 3.5, 0, 7); c.stroke(); }
  });
  T.water = tex(32, 32, function (c) { c.fillStyle = '#2f8a98'; c.fillRect(0, 0, 32, 32); for (var i = 0; i < 26; i++) { c.fillStyle = i % 3 ? 'rgba(150,230,230,0.5)' : 'rgba(30,90,130,0.5)'; c.fillRect((Math.random() * 28) | 0, (Math.random() * 32) | 0, 3 + ((Math.random() * 4) | 0), 1); } });
  T.water.wrapS = T.water.wrapT = THREE.RepeatWrapping;
  T.clock = tex(32, 32, function (c) { c.clearRect(0, 0, 32, 32); c.translate(16, 16); c.fillStyle = '#c8963c'; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill(); c.fillStyle = '#e8dcc4'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.fillStyle = '#3c2838'; for (var i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.fillRect(-0.5, -12, 1, 3); c.restore(); } c.fillRect(-0.5, -9, 1, 9); c.fillRect(0, -0.5, 6, 1); });
  T.chart = tex(64, 48, function (g, w, h) {
    g.fillStyle = '#18224e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,170,255,0.5)'; g.beginPath(); g.arc(32, 24, 20, 0, 7); g.stroke(); g.beginPath(); g.arc(32, 24, 11, 0, 7); g.stroke(); g.beginPath(); g.moveTo(8, 24); g.lineTo(56, 24); g.moveTo(32, 2); g.lineTo(32, 46); g.stroke();
    var pts = [[14, 12], [22, 17], [27, 10], [36, 15], [44, 9], [48, 20], [41, 30], [30, 34], [20, 30]]; g.strokeStyle = '#d8a848'; g.beginPath(); pts.forEach(function (p, i) { if (i === 0 || i === 5) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }); g.stroke(); g.fillStyle = '#fff3c0'; pts.forEach(function (p) { g.fillRect(p[0] - 1, p[1] - 1, 2, 2); });
  });
  T.paint = tex(32, 24, function (c) { var g = c.createLinearGradient(0, 0, 0, 24); g.addColorStop(0, '#28306a'); g.addColorStop(0.6, '#8a6a9a'); g.addColorStop(1, '#d89a70'); c.fillStyle = g; c.fillRect(0, 0, 32, 24); c.fillStyle = '#2a3a5a'; c.beginPath(); c.moveTo(0, 24); c.lineTo(8, 12); c.lineTo(15, 20); c.lineTo(22, 9); c.lineTo(32, 24); c.fill(); c.fillStyle = '#f0e0b0'; c.beginPath(); c.arc(24, 6, 2.5, 0, 7); c.fill(); });
  function rugTex(a, b, cc, d, round) {
    return tex(48, 48, function (c) {
      c.fillStyle = a; c.fillRect(0, 0, 48, 48); c.fillStyle = d; c.fillRect(2, 2, 44, 44); c.fillStyle = b; c.fillRect(3, 3, 42, 42); c.fillStyle = a; c.fillRect(6, 6, 36, 36);
      c.strokeStyle = d; c.lineWidth = 1; c.beginPath(); c.arc(24, 24, 11, 0, 7); c.stroke(); c.beginPath(); c.arc(24, 24, 15, 0, 7); c.stroke();
      c.fillStyle = cc; for (var i = 0; i < 8; i++) { c.save(); c.translate(24, 24); c.rotate(i * Math.PI / 4); c.fillRect(-1, -10, 2, 6); c.restore(); } c.fillStyle = d; c.beginPath(); c.arc(24, 24, 3, 0, 7); c.fill();
      [[10, 10], [38, 10], [10, 38], [38, 38]].forEach(function (p) { c.fillStyle = d; c.fillRect(p[0] - 1, p[1], 3, 1); c.fillRect(p[0], p[1] - 1, 1, 3); });
    });
  }
  P.rug = function (par, x, y, z, w, d, pal, round, rz) {
    var t = rugTex(pal[0], pal[1], pal[2], pal[3]);
    var m = M(round ? new THREE.CircleGeometry(w / 2, 28) : new THREE.PlaneGeometry(w, d), toon(0xffffff, { map: t }), x, y + 0.04, z, par); m.rotation.x = -Math.PI / 2; if (rz) m.rotation.z = rz; m.userData.flat = true; return m;
  };

  // ---------------- 建具 ----------------
  // 壁（手前向き +z、中心x=0、下端y=0）
  P.wall = function (par, x, y, z, ry, len, h, wp, tint, light) {
    var g = G(par, x, y, z, ry);
    var m = box(len, h, 0.4, toon(0xffffff, { map: rep(wp, len / 3, h / 3), vertexColors: true }), 0, h / 2, 0, g); grad(m.geometry, tint || 0xe8e4f4, light ? 0xcabec4 : 0x7a72a0);
    var LA = Array.isArray(light) ? light : [0xa0bca8, 0x668878, 0xb0cab8];
    gbox(len, 1.25, 0.12, light ? LA[0] : 0x5a3c48, light ? LA[1] : 0x34222e, 0, 0.63, 0.24, g); box(len, 0.12, 0.2, light ? CR : WM, 0, 1.3, 0.26, g); box(len, 0.18, 0.18, light ? WL : WD, 0, 0.09, 0.3, g);
    var pm = toon(light ? LA[2] : 0x4a3040); for (var px = -len / 2 + 0.75; px < len / 2; px += 1.5) box(1.1, 0.75, 0.04, pm, px, 0.68, 0.31, g);
    box(len, 0.3, 0.3, CR, 0, h - 0.15, 0.22, g); box(len, 0.08, 0.36, BR, 0, h - 0.34, 0.22, g);
    box(len + 0.2, 0.3, 0.7, light ? WL : WD, 0, h + 0.15, 0, g);
    g.userData.h = h; return g;
  };
  // 窓（wall グループに付ける）
  P.win = function (w, x, y, ww, hh, curtain, day) {
    var g = G(w, x, y, 0.22), SK = day ? SKYD : SKY, FR = day ? CR : WD;
    box(ww + 0.3, hh + 0.2, 0.1, FR, 0, hh / 2, 0, g);
    pl(ww, hh, SK, 0, hh / 2, 0.06, g); var a = M(new THREE.CircleGeometry(ww / 2, 14, 0, Math.PI), SK, 0, hh, 0.06, g); a.userData.noShadow = true;
    var af = M(new THREE.TorusGeometry(ww / 2 + 0.06, 0.09, 5, 14, Math.PI), FR, 0, hh, 0.05, g);
    box(0.07, hh + ww / 2, 0.08, FR, 0, (hh + ww / 2) / 2, 0.08, g); for (var yy = hh / 3; yy <= hh + 0.01; yy += hh / 3) box(ww, 0.07, 0.08, FR, 0, yy, 0.08, g);
    box(ww + 0.5, 0.14, 0.3, WM, 0, -0.05, 0.12, g);
    if (curtain) { [-1, 1].forEach(function (s) { gbox(0.5, hh + ww / 2 + 0.3, 0.14, mixc(curtain, 0xffffff, 0.12), mixc(curtain, 0x1a0f40, 0.5), s * (ww / 2 + 0.2), (hh + ww / 2) / 2, 0.18, g); sph(0.1, BR, s * (ww / 2 + 0.05), hh * 0.45, 0.28, g, 6); }); box(ww + 1.1, 0.12, 0.12, BR, 0, hh + ww / 2 + 0.25, 0.2, g); }
    if (day) halo(g, 0, hh * 0.6, 0.5, ww * 2.0, 0xfff0c8, 0.07); else winHalos.push(halo(g, 0, hh * 0.6, 0.5, ww * 2.2, 0x4f7ce0, 0.13));
    return g;
  };
  P.frame = function (w, x, y, ww, hh, t) { var g = G(w, x, y, 0.22); box(ww + 0.25, hh + 0.25, 0.1, BR, 0, 0, 0, g); pl(ww, hh, toon(0xffffff, { map: t }), 0, 0, 0.06, g); return g; };
  // とがりアーチの列（中心x=0、下端y=0）
  P.arcade = function (par, x, y, z, ry, n, bw, h, top, bot, pw) {
    var g = G(par, x, y, z, ry), W = n * bw, s = new THREE.Shape(); pw = pw || 0.45;
    var sp = h * 0.52, ap = h - 0.75;
    s.moveTo(0, 0);
    for (var i = 0; i < n; i++) { var xl = i * bw + pw, xr = (i + 1) * bw - pw, cx = (xl + xr) / 2; s.lineTo(xl, 0); s.lineTo(xl, sp); s.quadraticCurveTo(xl, ap - 0.4, cx, ap); s.quadraticCurveTo(xr, ap - 0.4, xr, sp); s.lineTo(xr, 0); }
    s.lineTo(W, 0); s.lineTo(W, h); s.lineTo(0, h); s.lineTo(0, 0);
    var geo = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 10 }); geo.translate(-W / 2, 0, -0.25); grad(geo, top, bot, 0, h);
    M(geo, VG, 0, 0, 0, g);
    box(W + 0.3, 0.22, 0.75, BR, 0, h + 0.05, 0, g); box(W + 0.2, 0.2, 0.65, CR, 0, h - 0.18, 0, g);
    for (var k = 0; k <= n; k++) { var px = -W / 2 + k * bw; box(pw * 2 + 0.3, 0.3, 0.8, CR, px, 0.15, 0, g); box(pw * 2 + 0.25, 0.2, 0.75, BR, px, sp, 0, g); if (k < n) { sph(0.16, BR, px + bw / 2, ap + 0.3, 0.3, g, 6); sph(0.16, BR, px + bw / 2, ap + 0.3, -0.3, g, 6); } }
    return g;
  };
  P.rail = function (par, x0, z0, x1, z1, y, h, gold) {
    var dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz); if (len < 0.3) return;
    var m = pl(len, h, toon(0xffffff, { map: rep(gold ? T.railG : T.rail, Math.max(1, Math.round(len / (h * 2))), 1), alphaTest: 0.5, side: THREE.DoubleSide }), (x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, par); m.rotation.y = -Math.atan2(dz, dx);
    var n = Math.max(1, Math.round(len / 3.2));
    for (var i = 0; i <= n; i++) { var px = x0 + dx * i / n, pz = z0 + dz * i / n; box(0.22, h + 0.25, 0.22, gold ? BR : WD, px, y + (h + 0.25) / 2, pz, par); sph(0.15, gold ? soft(0xe0b860) : BR, px, y + h + 0.36, pz, par, 6); }
  };
  P.stairs = function (par, x, y, z, ry, w, n, rise, run, carpet) {
    var g = G(par, x, y, z, ry);
    for (var i = 0; i < n; i++) { gbox(w, rise * (i + 1), run, 0xa88c78, 0x5a4658, 0, rise * (i + 1) / 2, -run * (i + 0.5), g); box(w + 0.08, 0.07, run + 0.06, CR, 0, rise * (i + 1), -run * (i + 0.5), g); if (carpet) box(w * 0.55, 0.03, run + 0.07, toon(carpet), 0, rise * (i + 1) + 0.05, -run * (i + 0.5), g); }
    [-1, 1].forEach(function (s) {
      var xx = s * (w / 2 + 0.12);
      box(0.22, 1.15, 0.22, WD, xx, 0.58, 0.05, g); sph(0.15, BR, xx, 1.25, 0.05, g, 6); box(0.22, 1.15, 0.22, WD, xx, rise * n + 0.58, -run * n, g); sph(0.15, BR, xx, rise * n + 1.25, -run * n, g, 6);
      stick([xx, 1.0, 0.05], [xx, rise * n + 1.0, -run * n], 0.06, WD, g); stick([xx, 0.45, 0.05], [xx, rise * n + 0.45, -run * n], 0.04, WM, g);
    });
    return g;
  };
  P.podium = function (x0, x1, z0, z1, h) {
    var w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    gbox(w, h, d, 0xa08874, 0x54425a, cx, h / 2, cz); box(w + 0.3, 0.18, d + 0.3, CR, cx, h - 0.09, cz); box(w + 0.36, 0.06, d + 0.36, BR, cx, h - 0.24, cz); box(w + 0.2, 0.25, d + 0.2, toon(0x6a5668), cx, 0.125, cz);
  };
  P.column = function (par, x, y, z, h) { gcyl(0.2, 0.25, h, 0xd8ccb8, 0x9a8a98, x, y + h / 2, z, par); box(0.7, 0.25, 0.7, CR, x, y + 0.12, z, par); box(0.65, 0.2, 0.65, BR, x, y + h - 0.1, z, par); };

  // 上の階の床板
  P.slab = function (x0, x1, z0, z1, y, map, light) {
    var w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    gbox(w, 0.45, d, light ? 0xd8c8a8 : 0x80563e, light ? 0x9a8878 : 0x3c2838, cx, y - 0.23, cz); box(w + 0.16, 0.12, d + 0.16, light ? CR : WM, cx, y - 0.06, cz); box(w + 0.2, 0.06, d + 0.2, BR, cx, y - 0.4, cz);
    flat(w - 0.1, d - 0.1, toon(0xffffff, { map: rep(map, w / 3, d / 3) }), cx, y + 0.02, cz);
  };
  P.bucket = function (par, x, y, z, c, s) {
    s = s || 1; gcyl(0.24 * s, 0.19 * s, 0.42 * s, 0xb8c4d0, 0x6a7890, x, y + 0.21 * s, z, par, 8);
    for (var i = 0; i < 6; i++) { var a = i * 1.05, r = (i % 2 ? 0.16 : 0.07) * s, h = (0.75 + (i % 3) * 0.12) * s; stick([x + Math.cos(a) * r * 0.5, y + 0.4 * s, z + Math.sin(a) * r * 0.5], [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], 0.012, toon(0x3a8858), par).userData.noShadow = true; sph(0.085 * s, toon(i % 3 === 2 ? mixc(c, 0xffffff, 0.45) : c), x + Math.cos(a) * r, y + h + 0.03, z + Math.sin(a) * r, par, 5); }
  };
  P.cabinet = function (par, x, y, z, ry, w, h, d, c1, c2, topc) {
    var g = G(par, x, y, z, ry); gbox(w, h, d, c1, c2, 0, h / 2, 0, g); box(w + 0.12, 0.1, d + 0.12, toon(topc), 0, h + 0.05, 0.02, g); box(w, 0.14, d - 0.1, toon(mixc(c2, 0x000000, 0.25)), 0, 0.07, -0.02, g);
    var n = Math.max(1, Math.round(w / 0.9)); for (var i = 0; i < n; i++) { var dx = -w / 2 + (i + 0.5) * w / n; box(w / n - 0.12, h - 0.42, 0.04, toon(mixc(c1, 0xffffff, 0.18)), dx, h / 2 - 0.04, d / 2 + 0.01, g); sph(0.045, BR, dx + w / n * 0.3, h * 0.62, d / 2 + 0.05, g, 5); }
    return g;
  };

  // ---------------- 灯り（控えめ）----------------
  P.light = function (x, y, z, c, p, d) { var l = new THREE.PointLight(c, p, d); l.position.set(x, y, z); scene.add(l); lights.push({ l: l, p: p }); return l; };
  P.lantern = function (par, x, y, z, hang) {
    if (hang) stick([x, y + hang, z], [x, y + 0.28, z], 0.02, IR, par);
    cyl(0.14, 0.18, 0.32, soft(0xf0b050), x, y, z, par, 6); M(new THREE.ConeGeometry(0.24, 0.18, 6), IR, x, y + 0.25, z, par); cyl(0.2, 0.15, 0.06, IR, x, y - 0.19, z, par, 6);
    halo(par, x, y, z, 1.7, 0xf09040, 0.24);
  };
  P.sconce = function (w, x, y) { box(0.12, 0.3, 0.1, BR, x, y, 0.28, w); cyl(0.1, 0.13, 0.26, soft(0xf0b050), x, y + 0.2, 0.42, w, 6); halo(w, x, y + 0.2, 0.5, 1.5, 0xf09040, 0.2); };
  P.floorLamp = function (par, x, y, z, c) { cyl(0.3, 0.35, 0.08, BR, x, y + 0.04, z, par, 8); stick([x, y + 0.08, z], [x, y + 2.7, z], 0.045, BR, par); M(grad(new THREE.CylinderGeometry(0.26, 0.5, 0.58, 10, 1, true), mixc(c || 0xe8b058, 0xffffff, 0.1), mixc(c || 0xe8b058, 0x602010, 0.45)), toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a2410 }), x, y + 2.85, z, par); halo(par, x, y + 2.8, z, 2.6, 0xf09040, 0.22); };
  P.chandelier = function (par, x, y, z, r, n, drop) {
    var g = G(par, x, y, z); stick([0, drop, 0], [0, 0.2, 0], 0.03, BR, g); sph(0.2, toon(0xb8a8e8, { emissive: 0x2a2050 }), 0, 0, 0, g, 8); var t = M(new THREE.TorusGeometry(r, 0.045, 5, 20), BR, 0, 0.1, 0, g); t.rotation.x = Math.PI / 2;
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, cx = Math.cos(a) * r, cz = Math.sin(a) * r; stick([0, 0.25, 0], [cx, 0.1, cz], 0.02, BR, g); cyl(0.045, 0.045, 0.22, CR, cx, 0.25, cz, g, 6); sph(0.06, soft(0xffd070), cx, 0.41, cz, g, 6); M(new THREE.ConeGeometry(0.06, 0.2, 5), toon(0xb8a8e8), cx, -0.08, cz, g).rotation.x = Math.PI; }
    halo(g, 0, 0.3, 0, r * 3.4, 0xf0a850, 0.2); return g;
  };

  // ---------------- 家具 ----------------
  P.shelf = function (par, x, y, z, ry, w, h, rows) {
    var g = G(par, x, y, z, ry); gbox(w, h, 0.6, 0x5a3c48, 0x2e1e2c, 0, h / 2, 0, g); box(w + 0.2, 0.2, 0.75, WM, 0, h + 0.1, 0.02, g); box(w + 0.1, 0.22, 0.7, WD, 0, 0.11, 0.02, g);
    var rh = (h - 0.4) / rows;
    for (var r = 0; r < rows; r++) { var y0 = 0.25 + r * rh; pl(w - 0.3, rh * 0.78, toon(0xffffff, { map: rep(T.books, Math.max(1, Math.round(w / 3.4)), 1) }), 0, y0 + rh * 0.39, 0.31, g); box(w - 0.1, 0.08, 0.66, WL, 0, y0 - 0.02, 0.03, g); }
    [-1, 1].forEach(function (s) { box(0.14, h, 0.66, WD, s * (w / 2 - 0.07), h / 2, 0.03, g); });
    return g;
  };
  P.sofa = function (par, x, y, z, ry, w, c) {
    var g = G(par, x, y, z, ry), t = mixc(c, 0xffffff, 0.1), b = mixc(c, 0x1a0f48, 0.5);
    gbox(w, 0.5, 1.25, t, b, 0, 0.55, 0, g); gbox(w, 1.15, 0.34, t, b, 0, 1.15, -0.58, g); gbox(w - 0.2, 0.2, 0.3, t, b, 0, 1.78, -0.58, g);
    [-1, 1].forEach(function (s) { gbox(0.34, 0.85, 1.25, t, b, s * (w / 2 + 0.1), 0.75, 0, g); cyl(0.19, 0.19, 1.25, toon(c), s * (w / 2 + 0.1), 1.2, 0, g, 8).rotation.x = Math.PI / 2; [-0.5, 0.5].forEach(function (zz) { cyl(0.07, 0.05, 0.3, BR, s * (w / 2 + 0.05), 0.15, zz, g, 6); }); });
    for (var i = 0; i < Math.round(w / 1.1); i++) sph(0.05, BR, -w / 2 + 0.55 + i * 1.1, 1.3, -0.4, g, 5);
    return g;
  };
  P.cushion = function (par, x, y, z, c, r) { var m = gbox(0.55, 0.5, 0.18, mixc(c, 0xffffff, 0.15), mixc(c, 0x301050, 0.4), x, y, z, par); m.rotation.set(-0.3, r || 0, 0.15); return m; };
  P.tableR = function (par, x, y, z, r, h, c) { gcyl(r, r, 0.1, c || 0xa87a54, 0x6a4438, x, y + h, z, par, 16); cyl(r + 0.03, r + 0.03, 0.04, WD, x, y + h - 0.06, z, par, 16); gcyl(0.14, 0.2, h - 0.1, 0x6a4438, 0x3c2838, x, y + h / 2, z, par); cyl(r * 0.45, r * 0.5, 0.08, WD, x, y + 0.04, z, par); };
  P.tableQ = function (par, x, y, z, ry, w, d, h) { var g = G(par, x, y, z, ry); gbox(w, 0.12, d, 0xa87a54, 0x7a543e, 0, h, 0, g); box(w - 0.2, 0.2, d - 0.2, WD, 0, h - 0.15, 0, g); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { box(0.14, h - 0.06, 0.14, WD, p[0] * (w / 2 - 0.15), (h - 0.06) / 2, p[1] * (d / 2 - 0.15), g); }); return g; };
  P.chair = function (par, x, y, z, ry, c) { var g = G(par, x, y, z, ry); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { box(0.09, 0.6, 0.09, WD, p[0] * 0.26, 0.3, p[1] * 0.26, g); }); box(0.66, 0.08, 0.66, WM, 0, 0.62, 0, g); gbox(0.56, 0.1, 0.56, mixc(c, 0xffffff, 0.1), mixc(c, 0x201040, 0.45), 0, 0.7, 0, g); box(0.09, 0.95, 0.09, WD, -0.28, 1.1, -0.29, g); box(0.09, 0.95, 0.09, WD, 0.28, 1.1, -0.29, g); gbox(0.5, 0.6, 0.08, mixc(c, 0xffffff, 0.1), mixc(c, 0x201040, 0.45), 0, 1.22, -0.29, g); box(0.66, 0.1, 0.1, WM, 0, 1.6, -0.29, g); return g; };
  P.desk = function (par, x, y, z, ry, w) { var g = G(par, x, y, z, ry); gbox(w, 0.13, 1.4, 0xa87a54, 0x7a543e, 0, 1.45, 0, g); [-1, 1].forEach(function (s) { gbox(0.9, 1.38, 1.2, 0x5a3c48, 0x2e1e2c, s * (w / 2 - 0.5), 0.69, 0, g); [0.4, 0.85, 1.25].forEach(function (yy) { box(0.3, 0.05, 0.05, BR, s * (w / 2 - 0.5), yy, 0.62, g); }); }); return g; };
  P.books = function (par, x, y, z, n) { var col = [0x8a3050, 0x2a7a78, 0xc8963c, 0x3a44a0, 0x6a4090, 0xcfc3ae]; for (var i = 0; i < n; i++) { var m = box(0.6 - i * 0.04, 0.11, 0.42, toon(col[(i * 2 + n) % 6]), x, y + 0.06 + i * 0.115, z, par); m.rotation.y = i * 0.4 - 0.3; } };
  P.globe = function (par, x, y, z, s) { var g = G(par, x, y, z); cyl(0.07 * s, 0.24 * s, 0.35 * s, BR, 0, 0.17 * s, 0, g, 8); var b = gsph(0.4 * s, 0x58c8c0, 0x2a4aa8, 0, 0.75 * s, 0, g); b.rotation.z = 0.4; var r = M(new THREE.TorusGeometry(0.48 * s, 0.03 * s, 4, 18), BR, 0, 0.75 * s, 0, g); r.rotation.set(0.4, 0.3, 0); anim.push(function (dt) { b.rotation.y += dt * 0.3; }); return g; };
  P.fern = function (par, x, y, z, s, n) {
    var g = G(par, x, y, z); g.scale.setScalar(s); gcyl(0.38, 0.28, 0.6, 0xb86848, 0x6a3044, 0, 0.3, 0, g);
    for (var i = 0; i < (n || 8); i++) { var a = i / (n || 8) * Math.PI * 2 + rnd(-0.2, 0.2), tilt = rnd(0.25, 0.7), len = rnd(0.9, 1.5); var pv = G(g, 0, 0.55, 0, a); var lf = M(grad(new THREE.IcosahedronGeometry(0.5, 1), 0x78c880, 0x1a5c58), VG, 0, len * 0.42 * Math.cos(tilt), len * 0.42 * Math.sin(tilt), pv); lf.scale.set(0.3, len, 0.09); lf.rotation.x = tilt; }
    return g;
  };
  P.tree = function (par, x, y, z, s, fc, pot) {
    var g = G(par, x, y, z); g.scale.setScalar(s); if (pot) { gcyl(0.6, 0.45, 0.7, 0xcfc3ae, 0x8a7a8a, 0, 0.35, 0, g); cyl(0.64, 0.64, 0.08, BR, 0, 0.7, 0, g); }
    stick([0, 0.4, 0], [0.05, 2.4, 0], 0.11, WM, g, 0.07);
    [[0, 3.0, 0, 0.95], [0.6, 2.6, 0.2, 0.7], [-0.6, 2.7, -0.1, 0.72], [0.1, 2.5, -0.6, 0.66], [-0.1, 2.55, 0.6, 0.66], [0.2, 3.6, 0.1, 0.6]].forEach(function (l, i) { gsph(l[3], 0x80cc78, 0x1e6058, l[0], l[1], l[2], g); if (fc) for (var k = 0; k < 3; k++) sph(0.09, soft(fc), l[0] + rnd(-1, 1) * l[3] * 0.7, l[1] + rnd(0.2, 0.9) * l[3], l[2] + rnd(0.3, 0.9) * l[3], g, 5); });
    return g;
  };
  P.bed = function (par, x, y, z, ry, w, len, hh, c) {
    var g = G(par, x, y, z, ry); gbox(w, 0.5, len, 0x6a4438, 0x3c2838, 0, 0.3, 0, g); box(w + 0.1, 0.12, len + 0.1, WD, 0, 0.08, 0, g);
    gbox(w - 0.15, 0.3, len - 0.2, 0xe8dcd0, 0xb8a4b4, 0, 0.7, 0, g); gbox(w - 0.1, 0.22, len * 0.62, mixc(c, 0xffffff, 0.12), mixc(c, 0x1a1050, 0.5), 0, 0.9, len * 0.17, g); box(w - 0.1, 0.06, 0.3, toon(0xd8b060), 0, 1.02, -len * 0.12, g);
    for (var i = 0; i < 3; i++) gbox((w - 0.5) / 3, 0.22, 0.6, 0xf0e8e0, 0xc0aabc, -(w - 0.5) / 3 + i * (w - 0.5) / 3, 0.95, -len / 2 + 0.5, g).rotation.x = -0.25;
    gbox(w + 0.2, hh, 0.2, 0x7a4c40, 0x3c2838, 0, hh / 2, -len / 2, g); var ar = cyl(w / 2 + 0.1, w / 2 + 0.1, 0.16, WM, 0, hh, -len / 2, g, 20); ar.rotation.x = Math.PI / 2; ar.scale.z = 0.45;
    box(w + 0.2, 0.8, 0.16, WM, 0, 0.5, len / 2, g);
    return g;
  };
  P.canopy = function (g, w, len, h, c) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { box(0.16, h, 0.16, WD, p[0] * (w / 2 + 0.05), h / 2, p[1] * (len / 2), g); sph(0.14, BR, p[0] * (w / 2 + 0.05), h + 0.12, p[1] * (len / 2), g, 6); gbox(0.34, h - 0.5, 0.34, mixc(c, 0xffffff, 0.2), mixc(c, 0x201050, 0.5), p[0] * (w / 2 + 0.05), (h - 0.5) / 2 + 0.4, p[1] * (len / 2) - p[1] * 0.02, g); });
    [-1, 1].forEach(function (s) { box(0.12, 0.12, len, WD, s * (w / 2 + 0.05), h, 0, g); gbox(0.08, 0.45, len, mixc(c, 0xffffff, 0.2), mixc(c, 0x201050, 0.4), s * (w / 2 + 0.05), h - 0.28, 0, g); box(w + 0.1, 0.12, 0.12, WD, 0, h, s * len / 2, g); gbox(w, 0.45, 0.08, mixc(c, 0xffffff, 0.2), mixc(c, 0x201050, 0.4), 0, h - 0.28, s * len / 2, g); });
  };
  P.wardrobe = function (par, x, y, z, ry, w, h) { var g = G(par, x, y, z, ry); gbox(w, h, 0.9, 0x7a4c40, 0x3c2838, 0, h / 2, 0, g); box(w + 0.2, 0.22, 1.05, WM, 0, h + 0.11, 0, g); box(w + 0.15, 0.2, 1.0, WD, 0, 0.1, 0, g); [-1, 1].forEach(function (s) { box(w / 2 - 0.2, h - 0.7, 0.05, toon(0x8a5c4a), s * w / 4, h / 2, 0.46, g); sph(0.06, BR, s * 0.1, h / 2, 0.52, g, 5); }); var ar = cyl(w / 2, w / 2, 0.86, WM, 0, h + 0.2, 0, g, 18); ar.rotation.x = Math.PI / 2; ar.scale.z = 0.3; return g; };
  P.vanity = function (par, x, y, z, ry) {
    var g = G(par, x, y, z, ry); gbox(1.9, 0.12, 0.8, 0xd8ccb8, 0xa898a8, 0, 1.2, 0, g); [-0.7, 0.7].forEach(function (s) { gbox(0.45, 1.15, 0.7, 0xcfc3ae, 0x8a7a90, s, 0.58, 0, g); sph(0.05, BR, s, 0.8, 0.37, g, 5); sph(0.05, BR, s, 0.4, 0.37, g, 5); });
    var mr = cyl(0.6, 0.6, 0.06, toon(0x9ab8d8, { emissive: 0x1a2a48 }), 0, 2.2, -0.3, g, 20); mr.rotation.x = Math.PI / 2; mr.scale.set(1, 1, 1.3); var fr = M(new THREE.TorusGeometry(0.62, 0.07, 5, 20), BR, 0, 2.2, -0.28, g); fr.scale.y = 1.3;
    [[-0.6, 0x9a78d8], [-0.35, 0xd87a98], [0.5, 0x58b8c0]].forEach(function (b) { cyl(0.07, 0.09, 0.22, soft(b[1]), b[0], 1.37, 0.1, g, 6); sph(0.05, BR, b[0], 1.52, 0.1, g, 5); });
    gcyl(0.32, 0.34, 0.16, 0xd87a98, 0x7a3058, 0, 0.72, 0.95, g); cyl(0.06, 0.2, 0.64, BR, 0, 0.32, 0.95, g, 8); return g;
  };
  P.fireplace = function (par, x, y, z, ry) {
    var g = G(par, x, y, z, ry); gbox(3.4, 2.6, 0.9, 0xbcb0a4, 0x6e6078, 0, 1.3, 0.1, g); box(2.0, 1.5, 0.5, toon(0x18101c), 0, 0.75, 0.42, g); gbox(3.9, 0.22, 1.2, 0xcfc3ae, 0x9a8a98, 0, 2.7, 0.15, g); box(3.6, 0.1, 1.1, BR, 0, 2.54, 0.15, g); gbox(4.0, 0.2, 1.5, 0x7a7088, 0x4a4460, 0, 0.1, 0.4, g);
    [-1.25, 1.25].forEach(function (s) { gcyl(0.2, 0.24, 2.3, 0xd8ccb8, 0x9a8a98, s, 1.3, 0.6, g); });
    stick([-0.6, 0.3, 0.5], [0.6, 0.34, 0.5], 0.1, WM, g); stick([-0.5, 0.42, 0.42], [0.55, 0.36, 0.6], 0.09, WD, g);
    var fl = []; [[-0.3, 0.5, 0xe8703a], [0.05, 0.7, 0xf0a848], [0.35, 0.45, 0xe8703a]].forEach(function (f) { var c = M(new THREE.ConeGeometry(0.2, f[1], 5), soft(f[2]), f[0], 0.45 + f[1] / 2, 0.5, g); fl.push(c); });
    halo(g, 0, 0.8, 0.9, 3.4, 0xf08038, 0.24);
    anim.push(function (dt, T) { for (var i = 0; i < 3; i++) fl[i].scale.set(1, 0.85 + Math.sin(T * 7 + i * 2) * 0.16, 1); });
    box(0.9, 0.5, 0.06, BR, -0.9, 0.35, 1.05, g); cyl(0.14, 0.14, 0.3, soft(0x58b8c0), -1.2, 2.96, 0.2, g, 8); cyl(0.1, 0.13, 0.4, soft(0xd87a98), 1.25, 3.0, 0.2, g, 8); pl(0.9, 0.9, toon(0xffffff, { map: T.clock, alphaTest: 0.5 }), 0, 3.3, 0.3, g);
    return g;
  };
  P.clock = function (par, x, y, z, ry) {
    var g = G(par, x, y, z, ry); gbox(0.9, 3.4, 0.6, 0x7a4c40, 0x3c2838, 0, 1.7, 0, g); box(1.05, 0.25, 0.7, WM, 0, 3.5, 0, g); box(1.0, 0.3, 0.68, WD, 0, 0.15, 0, g); pl(0.7, 0.7, toon(0xffffff, { map: T.clock, alphaTest: 0.5 }), 0, 2.85, 0.32, g); box(0.5, 1.5, 0.04, toon(0x1c1228), 0, 1.4, 0.31, g);
    var pv = G(g, 0, 2.1, 0.34); stick([0, 0, 0], [0, -1.1, 0], 0.02, BR, pv); sph(0.13, BR, 0, -1.15, 0, pv, 8); anim.push(function (dt, T) { pv.rotation.z = Math.sin(T * 2.2) * 0.22; });
    var ar = M(new THREE.ConeGeometry(0.5, 0.5, 4), WM, 0, 3.85, 0, g); ar.rotation.y = Math.PI / 4; return g;
  };
  P.harp = function (par, x, y, z, ry) {
    var g = G(par, x, y, z, ry); gbox(0.9, 0.2, 0.5, 0x7a4c40, 0x3c2838, 0, 0.1, 0, g);
    stick([-0.38, 0.2, 0], [-0.38, 3.0, 0], 0.07, BR, g); stick([-0.38, 3.0, 0], [0.1, 3.25, 0], 0.07, BR, g); stick([0.1, 3.25, 0], [0.75, 2.5, 0], 0.07, BR, g); stick([0.75, 2.5, 0], [0.35, 0.2, 0], 0.1, WL, g, 0.06); sph(0.12, BR, -0.38, 3.08, 0, g, 6);
    for (var i = 0; i < 9; i++) { var t = i / 8; stick([-0.3 + t * 0.6, 0.25, 0], [-0.25 + t * 0.92, 3.1 - t * 0.62, 0], 0.008, CR, g).userData.noShadow = true; }
    return g;
  };
  P.fountain = function (par, x, y, z) {
    var g = G(par, x, y, z); gcyl(2.0, 2.15, 0.55, 0xbcb0a4, 0x6e6078, 0, 0.28, 0, g, 16); cyl(2.08, 2.08, 0.08, CR, 0, 0.56, 0, g, 16);
    var wt = rep(T.water, 2, 2), wm = toon(0xffffff, { map: wt, emissive: 0x0a2a30 }); var w1 = M(new THREE.CircleGeometry(1.85, 20), wm, 0, 0.5, 0, g); w1.rotation.x = -Math.PI / 2; w1.userData.flat = true;
    gcyl(0.22, 0.34, 1.5, 0xcfc3ae, 0x8a7a90, 0, 1.2, 0, g); gcyl(0.95, 0.3, 0.3, 0xcfc3ae, 0x8a7a90, 0, 2.0, 0, g, 14); var w2 = M(new THREE.CircleGeometry(0.85, 14), wm, 0, 2.13, 0, g); w2.rotation.x = -Math.PI / 2; w2.userData.flat = true;
    gcyl(0.1, 0.16, 0.6, 0xcfc3ae, 0x8a7a90, 0, 2.45, 0, g); sph(0.2, BR, 0, 2.85, 0, g, 8);
    var jm = new THREE.MeshBasicMaterial({ color: 0x9adce0, transparent: true, opacity: 0.55, depthWrite: false });
    for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; var pv = G(g, 0, 2.1, 0, a); var j = M(new THREE.TorusGeometry(0.55, 0.03, 4, 10, Math.PI), jm, 0.95, -0.4, 0, pv); j.scale.y = 2.6; j.userData.noShadow = true; }
    anim.push(function (dt) { wt.offset.x += dt * 0.05; wt.offset.y += dt * 0.08; });
    return g;
  };
  P.flowerBed = function (par, x, y, z, ry, len, d) {
    var g = G(par, x, y, z, ry); gbox(len, 0.45, d, 0xbcb0a4, 0x6e6078, 0, 0.22, 0, g); box(len + 0.1, 0.08, d + 0.1, CR, 0, 0.46, 0, g);
    var FC = [0xd87a98, 0xe0b058, 0x9a78d8, 0xe8e0f0, 0xe08a58, 0x68a8e0];
    for (var i = 0; i < Math.round(len / 0.5); i++) { var xx = -len / 2 + 0.3 + i * 0.5; var b = gsph(rnd(0.26, 0.36), 0x80cc78, 0x1e6058, xx, 0.62, rnd(-0.1, 0.1) * d, g); b.scale.y = 0.8; var c = FC[(i * 5 + Math.round(len)) % 6]; for (var k = 0; k < 2; k++) { var fx = xx + rnd(-0.15, 0.15), fz = rnd(-0.25, 0.25) * d, fy = 0.9 + rnd(0, 0.45); stick([fx, 0.6, fz], [fx, fy, fz], 0.015, toon(0x2e7850), g).userData.noShadow = true; sph(0.085, soft(c), fx, fy, fz, g, 5); } }
    return g;
  };
  P.hedge = function (par, x, y, z, w, h, d) { gbox(w, h, d, 0x70b870, 0x1e5a50, x, y + h / 2, z, par); for (var i = 0; i < Math.round(Math.max(w, d) / 0.7); i++) { var t = i / Math.max(1, Math.round(Math.max(w, d) / 0.7) - 1) - 0.5; var b = gsph(0.36, 0x86cc7c, 0x2a6a58, x + (w > d ? t * (w - 0.5) : 0), y + h, z + (w > d ? 0 : t * (d - 0.5)), par); b.scale.y = 0.6; } };
  P.lampPost = function (par, x, y, z) { cyl(0.22, 0.3, 0.3, IR, x, y + 0.15, z, par, 8); stick([x, y + 0.3, z], [x, y + 3.4, z], 0.07, IR, par); stick([x, y + 3.4, z], [x + 0.55, y + 3.75, z], 0.04, IR, par); cyl(0.17, 0.22, 0.4, soft(0xf0b050), x + 0.55, y + 3.35, z, par, 6); M(new THREE.ConeGeometry(0.3, 0.22, 6), IR, x + 0.55, y + 3.66, z, par); halo(par, x + 0.55, y + 3.35, z, 2.4, 0xf09040, 0.24); };
  P.bench = function (par, x, y, z, ry) { var g = G(par, x, y, z, ry); for (var i = 0; i < 3; i++) box(2.0, 0.07, 0.2, WL, 0, 0.6, -0.24 + i * 0.24, g); [0.95, 1.2].forEach(function (yy) { box(2.0, 0.16, 0.06, WL, 0, yy, -0.4, g); }); [-0.85, 0.85].forEach(function (s) { box(0.1, 0.6, 0.7, IR, s, 0.3, 0, g); box(0.1, 0.8, 0.08, IR, s, 1.0, -0.4, g); }); return g; };
  P.telescope = function (par, x, y, z, ry, s) {
    var g = G(par, x, y, z, ry); g.scale.setScalar(s || 1); var top = [0, 2.35, 0.1];
    [[0.95, 0, 0.75], [-1.0, 0, 0.6], [0.05, 0, -1.0]].forEach(function (f) { stick(f, top, 0.07, WM, g, 0.05); }); sph(0.17, BR, 0, 2.35, 0.1, g, 8);
    stick([0.55, 1.75, 0.95], [-0.5, 3.3, -0.95], 0.2, toon(0x2c3474), g, 0.24); stick([0.62, 1.65, 1.08], [0.52, 1.8, 0.9], 0.14, BR, g); stick([-0.44, 3.2, -0.84], [-0.54, 3.36, -1.02], 0.27, BR, g); return g;
  };
  P.orrery = function (par, x, y, z, s) {
    var g = G(par, x, y, z); g.scale.setScalar(s || 1); sph(0.26, soft(0xf0b050), 0, 0, 0, g, 10); halo(g, 0, 0, 0, 1.8, 0xf09040, 0.22);
    [[0.7, 0.12, 0xe07068, 1.1], [1.1, 0.16, 0x58c8c0, 0.75], [1.5, 0.14, 0x9a78d8, 0.5], [1.95, 0.22, 0x68a8e0, 0.35]].forEach(function (p, i) { var pv = G(g, 0, 0, 0, i * 1.7); stick([0, 0, 0], [p[0], 0, 0], 0.012, BR, pv); var b = M(grad(new THREE.IcosahedronGeometry(p[1], 1), mixc(p[2], 0xffffff, 0.2), mixc(p[2], 0x2a1a80, 0.5)), VG, p[0], 0, 0, pv); if (i === 3) { var rg = M(new THREE.TorusGeometry(0.36, 0.03, 4, 14), BR, p[0], 0, 0, pv); rg.rotation.x = 1.2; } anim.push(function (dt) { pv.rotation.y += dt * p[3] * 0.5; }); });
    return g;
  };
  return P;
};
