// シーン：夕暮れのカフェ（店内を正面から。実寸に近い形で、1単位＝約20cm）
// 奥の壁いっぱいの棚（3つの区画・中央はアーチ）、真鍮のエスプレッソマシン、ケーキのガラスケースがのる長いカウンター、
// 右に両開きのガラス扉と格子窓、窓辺のソファ席。灯りは真鍮のつりランプ。
HK.register({
  id: 'cafe', title: '夕暮れのカフェ', sub: '真鍮のランプと壁いっぱいの棚、ケーキの並ぶカウンター、窓辺のソファ席（実寸寄り）',
  build: function (K) {
    'use strict';
    var scene = K.scene, rnd = K.rnd, mixc = K.mixc, grad = K.grad, tex = K.tex;
    var P = HK.manorParts(K), G = P.G, M = P.M, box = P.box, cyl = P.cyl, sph = P.sph, stick = P.stick, pl = P.pl, flat = P.flat, rep = P.rep, PI = Math.PI;
    scene.background = new THREE.Color(0x1a100e);

    // ---- 塗り：段の細かいトゥーン（実寸寄りなので、ふだんより段を増やしてなめらかに）----
    var g8 = (function () { var cv = document.createElement('canvas'); cv.width = 8; cv.height = 1; var c = cv.getContext('2d'); [58, 88, 120, 152, 184, 212, 236, 252].forEach(function (v, i) { c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.fillRect(i, 0, 1, 1); }); var t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; return t; })();
    function toon(c, ex) { var o = { gradientMap: g8 }; if (ex) for (var k in ex) o[k] = ex[k]; return K.toon(c, o); }
    var TM = {}; function tm(c) { return TM[c] || (TM[c] = toon(c)); }
    function basic(o) { return new THREE.MeshBasicMaterial(o); }

    // ---- 模様 ----
    function grain(vert) { return tex(64, 64, function (c) { c.fillStyle = '#e4dcd4'; c.fillRect(0, 0, 64, 64); for (var i = 0; i < 46; i++) { var a = Math.random(); c.fillStyle = a < 0.5 ? 'rgba(70,36,20,' + (0.10 + Math.random() * 0.2) + ')' : 'rgba(255,240,220,' + (0.12 + Math.random() * 0.2) + ')'; var p = (Math.random() * 64) | 0, q = (Math.random() * 64) | 0, L = 14 + ((Math.random() * 44) | 0); if (vert) { c.fillRect(p, q, 1, L); c.fillRect(p, q - 64, 1, L); } else { c.fillRect(q, p, L, 1); c.fillRect(q - 64, p, L, 1); } } }); }
    var woodH = grain(false), woodV = grain(true);
    var boardT = tex(64, 64, function (c) { c.fillStyle = '#e0d6cc'; c.fillRect(0, 0, 64, 64); for (var b = 0; b < 4; b++) { var v = rnd(-14, 10); c.fillStyle = 'rgb(' + ((224 + v) | 0) + ',' + ((214 + v) | 0) + ',' + ((204 + v) | 0) + ')'; c.fillRect(b * 16 + 1, 0, 15, 64); c.fillStyle = 'rgba(40,18,10,0.7)'; c.fillRect(b * 16, 0, 1, 64); c.fillStyle = 'rgba(255,240,220,0.35)'; c.fillRect(b * 16 + 1, 0, 1, 64); for (var i = 0; i < 7; i++) { c.fillStyle = 'rgba(70,36,20,0.16)'; c.fillRect(b * 16 + 2 + ((Math.random() * 13) | 0), (Math.random() * 64) | 0, 1, 10 + ((Math.random() * 30) | 0)); } } });
    var paperT = tex(32, 32, function (c) { c.fillStyle = '#e6dcd6'; c.fillRect(0, 0, 32, 32); c.fillStyle = 'rgba(120,70,60,0.22)'; for (var y = 0; y < 2; y++) for (var x = 0; x < 2; x++) { var cx = x * 16 + (y ? 8 : 0), cy = y * 16 + 4; c.fillRect(cx % 32, cy, 1, 7); c.fillRect((cx + 31) % 32, cy + 2, 3, 1); c.fillRect((cx + 30) % 32, cy + 5, 5, 1); } c.fillStyle = 'rgba(255,230,200,0.2)'; for (var i = 0; i < 32; i += 8) c.fillRect(i, 0, 1, 32); });
    function wood(c, rx, ry, v) { return toon(c, { map: rep(v ? woodV : woodH, rx || 1, ry || 1) }); }
    var W0 = 0x2c1711, W1 = 0x573222, W2 = 0x42251a, W3 = 0x70452c, W4 = 0x8a5a32;
    var GOLDT = toon(0x94703a);

    // ---- 映りこみの素材（真鍮・鋼・磁器・硝子）----
    function hx(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
    function mcapTex(q) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 128; var c = cv.getContext('2d');
      var g = c.createLinearGradient(0, 0, 0, 128); [[0, q[0]], [0.07, q[1]], [0.4, q[2]], [0.57, q[3]], [0.63, q[4]], [0.72, q[5]], [0.86, q[6]], [1, q[5]]].forEach(function (e) { g.addColorStop(e[0], hx(e[1])); }); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
      [[0.2, 0.09, 255, 0.3], [0.36, 0.05, 0, 0.18], [0.66, 0.1, 0, 0.22], [0.82, 0.05, 255, 0.34]].forEach(function (b) { var x0 = (b[0] - b[1]) * 128, x1 = (b[0] + b[1]) * 128, gg = c.createLinearGradient(x0, 0, x1, 0), col = b[2] + ',' + b[2] + ',' + b[2]; gg.addColorStop(0, 'rgba(' + col + ',0)'); gg.addColorStop(0.5, 'rgba(' + col + ',' + b[3] + ')'); gg.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = gg; c.fillRect(x0, 0, x1 - x0, 128); });
      var r = c.createRadialGradient(40, 28, 0, 40, 28, 20); r.addColorStop(0, 'rgba(255,255,255,0.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(cv);
    }
    function mc(q, ex) { var o = { color: 0xffffff, matcap: mcapTex(q) }; if (ex) for (var k in ex) o[k] = ex[k]; return new THREE.MeshMatcapMaterial(o); }
    var glassCap = mcapTex([0xffffff, 0xe8e8e8, 0xa8a8a8, 0x484848, 0x303030, 0x888888, 0xf0f0f0]);

    // ---- まとめ描き（同じ素材の細かい部品を1つにまとめて軽くする）----
    var CUR = new THREE.Matrix4(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), batches = [];
    function origin(x, y, z, ry, s) { _e.set(0, ry || 0, 0); _q.setFromEuler(_e); s = s || 1; CUR.compose(_p.set(x || 0, y || 0, z || 0), _q, _s.set(s, s, s)); }
    function Batch(mat, cast) { this.mat = mat; this.it = []; this.cast = cast !== false; batches.push(this); }
    function put(b, geo, x, y, z, o) { o = o || {}; _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e); var s = o.s || 1; _m.compose(_p.set(x, y, z), _q, _s.set((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s)); b.it.push({ g: geo, m: new THREE.Matrix4().multiplyMatrices(CUR, _m), c: o.c }); }
    var unitCyl = {}; function bstick(b, A, B, r, seg) { seg = seg || 6; var g = unitCyl[seg] || (unitCyl[seg] = new THREE.CylinderGeometry(1, 1, 1, seg)); _d.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); var len = _d.length(); _q.setFromUnitVectors(UP, _d.normalize()); _m.compose(_p.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2), _q, _s.set(r, len, r)); b.it.push({ g: g, m: new THREE.Matrix4().multiplyMatrices(CUR, _m) }); }
    function buildBatches() {
      var v = new THREE.Vector3(), nm = new THREE.Matrix3(), cc = new THREE.Color();
      batches.forEach(function (b) {
        if (!b.it.length) return; var n = 0, i;
        b.it.forEach(function (t) { t.g2 = t.g.index ? (t.g.__ni || (t.g.__ni = t.g.toNonIndexed())) : t.g; n += t.g2.attributes.position.count; });
        var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = b.mat.vertexColors ? new Float32Array(n * 3) : null, w = 0;
        b.it.forEach(function (t) {
          var Pa = t.g2.attributes.position, Na = t.g2.attributes.normal, Ua = t.g2.attributes.uv; nm.getNormalMatrix(t.m); if (col) cc.set(t.c === undefined ? 0xffffff : t.c);
          for (i = 0; i < Pa.count; i++, w++) { v.fromBufferAttribute(Pa, i).applyMatrix4(t.m); pos[w * 3] = v.x; pos[w * 3 + 1] = v.y; pos[w * 3 + 2] = v.z; v.fromBufferAttribute(Na, i).applyMatrix3(nm).normalize(); nor[w * 3] = v.x; nor[w * 3 + 1] = v.y; nor[w * 3 + 2] = v.z; if (Ua) { uv[w * 2] = Ua.getX(i); uv[w * 2 + 1] = Ua.getY(i); } if (col) { col[w * 3] = cc.r; col[w * 3 + 1] = cc.g; col[w * 3 + 2] = cc.b; } }
        });
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        var me = new THREE.Mesh(g, b.mat); me.castShadow = b.cast && !b.mat.transparent; me.userData.dyn = true; scene.add(me); b.mesh = me; b.it = null;
      });
    }
    var BR = new Batch(mc([0xfff6d0, 0xf6cc68, 0xcc9030, 0x5e3818, 0x40242c, 0xb07828, 0xf4b858])), BRD = new Batch(mc([0xc8b0a0, 0x7a5a48, 0x4a3024, 0x1c100c, 0x140a0c, 0x3a241c, 0x8a5a38])), STL = new Batch(mc([0xffffff, 0xe8e4dc, 0xa8a098, 0x4a4440, 0x342c30, 0x8a8078, 0xf0d8b8])), POR = new Batch(mc([0xffffff, 0xfff6e6, 0xf2e2c8, 0xc8ac92, 0xb09484, 0xe2ccb0, 0xffe8c8]));
    var GL = new Batch(new THREE.MeshMatcapMaterial({ matcap: glassCap, color: 0xfff2dc, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }), false);
    var BOT = {}; function botB(c) { return BOT[c] || (BOT[c] = new Batch(new THREE.MeshMatcapMaterial({ matcap: glassCap, color: c }))); }
    // 形づくりの小道具
    function CG(rt, rb, h, seg) { return new THREE.CylinderGeometry(rt, rb, h, seg || 12); }
    function BG(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
    function SG(r, a, b) { return new THREE.SphereGeometry(r, a || 10, b || 8); }
    function TG(R, r, arc, ts) { return new THREE.TorusGeometry(R, r, 6, ts || 18, arc || PI * 2); }
    function LG(pts, seg) { return new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 14); }

    // ---- 葉っぱ（つた・細葉）----
    var ivyT = tex(32, 32, function (c) { c.clearRect(0, 0, 32, 32); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(16, 31); c.lineTo(10, 24); c.lineTo(1, 22); c.lineTo(6, 14); c.lineTo(3, 6); c.lineTo(11, 9); c.lineTo(16, 0); c.lineTo(21, 9); c.lineTo(29, 6); c.lineTo(26, 14); c.lineTo(31, 22); c.lineTo(22, 24); c.closePath(); c.fill(); c.strokeStyle = 'rgba(40,60,20,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(16, 30); c.lineTo(16, 3); c.moveTo(16, 22); c.lineTo(4, 20); c.moveTo(16, 22); c.lineTo(28, 20); c.moveTo(16, 16); c.lineTo(6, 8); c.moveTo(16, 16); c.lineTo(26, 8); c.stroke(); });
    var lanceT = tex(16, 32, function (c) { c.clearRect(0, 0, 16, 32); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(8, 32); c.quadraticCurveTo(-3, 16, 8, 0); c.quadraticCurveTo(19, 16, 8, 32); c.fill(); c.fillStyle = 'rgba(30,50,20,0.4)'; c.fillRect(7, 2, 1, 30); c.fillStyle = 'rgba(255,255,220,0.25)'; for (var i = 5; i < 28; i += 4) { c.fillRect(3, i, 4, 1); c.fillRect(9, i + 2, 4, 1); } });
    var IVY = new Batch(toon(0xffffff, { map: ivyT, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true }), false), LAN = new Batch(toon(0xffffff, { map: lanceT, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true }), false);
    var leafG = new THREE.PlaneGeometry(1, 1), IVC = [0x5e7034, 0x74883c, 0x4a5c2c, 0x8c9a40, 0x3e5028, 0x687a36];
    function ivyLeaf(x, y, z, s, k) { put(IVY, leafG, x, y, z, { rx: rnd(-0.5, 0.4), ry: rnd(-0.8, 0.8), rz: rnd(-1.2, 1.2) + PI, s: s * 0.82, c: IVC[k % 6] }); }
    function strand(x, y, z, len, sway, k) { var px = x, py = y, pz = z, n = Math.round(len / 0.42), a = rnd(0, 6); for (var i = 0; i < n; i++) { var nx = x + Math.sin(a + i * 0.5) * sway * (i / n), ny = y - (i + 1) * 0.42, nz = z + Math.cos(a + i * 0.7) * 0.12; stick([px, py, pz], [nx, ny, nz], 0.035, tm(0x5a5a30)).userData.noShadow = true; ivyLeaf(nx + rnd(-0.3, 0.3), ny + rnd(-0.1, 0.2), nz + rnd(0.05, 0.3), rnd(0.7, 1.05) * (1 - i / n * 0.35), k + i); if (i % 2 === 0) ivyLeaf(nx + rnd(-0.5, 0.5), ny + rnd(-0.2, 0.2), nz + rnd(0, 0.3), rnd(0.55, 0.85), k + i + 3); px = nx; py = ny; pz = nz; } }

    // ---- 寸法の基準 ----
    var X0 = -21, X1 = 26, ZF = 27, HH = 19, BC = 5.7, CT = 5.4, SY = [8.2, 10.3, 12.4, 14.3];
    var halos = [], flick = [];
    function glowAt(par, x, y, z, s, c, op) { var h = K.halo(par || scene, x, y, z, s, c, op); halos.push({ sp: h, op: op, ph: rnd(0, 6) }); return h; }

    // =============== 光 ===============
    var hemi = new THREE.HemisphereLight(0xffcfa0, 0x5a3038, 0.36); scene.add(hemi);
    var key = new THREE.DirectionalLight(0xffd2a4, 0.36); key.position.set(4, 46, 30); key.target.position.set(2, 0, 6);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -30; key.shadow.camera.right = 30; key.shadow.camera.top = 26; key.shadow.camera.bottom = -22; key.shadow.camera.near = 6; key.shadow.camera.far = 90; key.shadow.bias = -0.001; key.shadow.normalBias = 0.05;
    scene.add(key); scene.add(key.target);
    var LAMPX = [-11.6, -5.0, 1.8], lampL = [];
    LAMPX.forEach(function (x) { lampL.push(P.light(x, 12.0, 5.6, 0xffb060, 0.62, 22)); });
    var sofaL = P.light(20.4, 11.2, 8.6, 0xffb468, 0.5, 18), sconceL = P.light(-18.6, 13.0, 1.6, 0xffa850, 0.42, 13), doorL = P.light(12, 8.5, 3.0, 0xff9a80, 0.5, 20);

    // =============== 床（板張り。つやの映りこみは絵に焼きこむ）===============
    var floorT = tex(1024, 588, function (c, w, h) {
      function X(x) { return (x - X0) / (X1 - X0) * w; } function Z(z) { return z / ZF * h; }
      var rowH = h / 46; c.fillStyle = '#2a1410'; c.fillRect(0, 0, w, h);
      for (var r = 0; r < 46; r++) { var x = -rnd(0, 120); while (x < w) { var L = rnd(110, 250), v = rnd(-16, 16), t = rnd(-6, 6); c.fillStyle = 'rgb(' + ((124 + v + t) | 0) + ',' + ((70 + v * 0.7) | 0) + ',' + ((46 + v * 0.5) | 0) + ')'; c.fillRect(x + 1, r * rowH + 1, L - 1, rowH - 1); c.fillStyle = 'rgba(255,214,170,0.10)'; c.fillRect(x + 1, r * rowH + 1, L - 1, 1); for (var i = 0; i < 5; i++) { c.fillStyle = 'rgba(50,22,12,0.16)'; c.fillRect(x + rnd(0, L - 40), r * rowH + 2 + ((Math.random() * (rowH - 3)) | 0), rnd(20, 70), 1); } x += L; } }
      function pool(x, z, rx, rz, col) { c.save(); c.translate(X(x), Z(z)); c.scale(rx / (X1 - X0) * w, rz / ZF * h); var g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
      // カウンターの映りこみ（手前の床が暗く沈む）と、ランプのつや
      var g1 = c.createLinearGradient(0, Z(10.2), 0, Z(14)); g1.addColorStop(0, 'rgba(24,10,8,0.62)'); g1.addColorStop(1, 'rgba(24,10,8,0)'); c.fillStyle = g1; c.fillRect(X(-19), Z(10.2), X(5) - X(-19), Z(14) - Z(10.2));
      [-11.6, -5.0, 1.8].forEach(function (x) { pool(x, 13.6, 2.4, 5.5, 'rgba(255,186,110,0.30)'); pool(x, 12.2, 0.7, 2.6, 'rgba(255,226,170,0.34)'); });
      pool(20, 9, 7, 6, 'rgba(255,170,100,0.22)'); pool(12, 5, 8, 7, 'rgba(255,150,120,0.20)');
      var g2 = c.createLinearGradient(0, Z(18), 0, h); g2.addColorStop(0, 'rgba(20,8,8,0)'); g2.addColorStop(1, 'rgba(20,8,8,0.5)'); c.fillStyle = g2; c.fillRect(0, Z(18), w, h - Z(18));
    }, true);
    flat(X1 - X0, ZF, toon(0xffffff, { map: floorT }), (X0 + X1) / 2, 0, ZF / 2); flat(X1 - X0 + 30, 16, toon(0x3a1c14, { map: rep(woodH, 6, 12) }), (X0 + X1) / 2, -0.02, ZF + 8);
    // 扉と窓からさす夕日（床の上の光。夜は消える）
    var sunT = tex(448, 224, function (c, w, h) {
      c.clearRect(0, 0, w, h); function fx(x) { return (x + 2) * 16; } function fz(z) { return z * 16; }
      function pane(x0, x1, y0, y1, a) { var k = 0.62, q = 0.86; c.fillStyle = 'rgba(255,' + (168 + (a * 40 | 0)) + ',' + (110 + (a * 30 | 0)) + ',' + (0.5 + a * 0.2) + ')'; c.beginPath(); c.moveTo(fx(x0 - k * y0), fz(q * y0)); c.lineTo(fx(x1 - k * y0), fz(q * y0)); c.lineTo(fx(x1 - k * y1), fz(q * y1)); c.lineTo(fx(x0 - k * y1), fz(q * y1)); c.fill(); }
      [[8.5, 9.8], [9.95, 11.25], [11.75, 13.05], [13.2, 14.5]].forEach(function (p, i) { [[3.9, 6.4], [6.6, 9.1], [9.3, 11.6]].forEach(function (r, j) { pane(p[0], p[1], r[0], r[1], ((i + j) % 3) / 3); }); });
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) pane(16.5 + i * 2.75, 19.0 + i * 2.75, 3.6 + j * 2.9, 6.3 + j * 2.9, ((i + j) % 2) / 2);
      for (var k2 = 0; k2 < 60; k2++) { c.clearRect(rnd(0, w), rnd(0, h), rnd(6, 26), rnd(3, 10)); }   // 木の葉の影
    }, true);
    var sunM = basic({ map: sunT, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }), sunF = flat(28, 14, sunM, 12, 0.04, 7); sunF.userData.dyn = true; sunF.userData.noShadow = true;

    // =============== 壁・天井 ===============
    (function () {
      var wallM = toon(0x4e302a, { map: rep(paperT, 10, 4) }), boardM = toon(W2, { map: rep(boardT, 7, 1) });
      // 奥の壁（左は腰板＋壁紙、棚の裏は板張り）
      box(28.4, HH, 1, boardM, X0 + 14.2, HH / 2, -0.5); pl(6.2, 12.4, toon(0x553430, { map: rep(paperT, 3, 5) }), -18.2, 12.7, 0.03);
      // 右：扉と窓のまわりの枠
      [[7.4, 7.8], [15.2, 16.0], [24.8, 26]].forEach(function (p) { box(p[1] - p[0], HH, 1, wood(W2, 1, 6, true), (p[0] + p[1]) / 2, HH / 2, -0.5); });
      box(18.6, 2.2, 1, wood(W2, 6, 1), 16.7, 17.9, -0.5); box(8.8, 3.2, 1, wood(W2, 3, 1), 20.4, 1.6, -0.5);
      box(18.8, 0.3, 1.3, wood(W3, 6, 1), 16.7, 16.75, -0.45); box(18.8, 0.14, 1.36, GOLDT, 16.7, 16.5, -0.45);
      // 左右の壁
      var lw = pl(ZF, HH, wallM, X0, HH / 2, ZF / 2, null, PI / 2), rw = pl(ZF, HH, toon(0x4e302a, { map: rep(paperT, 10, 4) }), X1, HH / 2, ZF / 2, null, -PI / 2);
      // 腰板（左の壁・奥の左・右の壁）
      function wains(x, z, ry, len) { var g = G(null, x, 0, z, ry); box(len, 6.2, 0.2, toon(W2, { map: rep(boardT, len / 3.2, 1) }), 0, 3.1, 0.1, g); box(len, 0.34, 0.4, wood(W3, len / 4, 1), 0, 6.3, 0.2, g); box(len, 0.1, 0.44, GOLDT, 0, 6.05, 0.2, g); box(len, 0.7, 0.34, wood(W1, len / 4, 1), 0, 0.35, 0.17, g); for (var i = 0; i < Math.round(len / 4.4); i++) { var px = -len / 2 + (i + 0.5) * (len / Math.round(len / 4.4)); panel(g, px, 3.3, 3.4, 3.6, 0.22, true); } }
      wains(X0 + 0.02, ZF / 2, PI / 2, ZF); wains(-18.2, 0.02, 0, 5.6); wains(X1 - 0.02, ZF / 2, -PI / 2, ZF); wains(20.4, 0.02, 0, 8.8);
      // 天井と梁
      var ce = pl(X1 - X0, ZF, toon(0x3c221a, { map: rep(boardT, 8, 1) }), (X0 + X1) / 2, HH, ZF / 2); ce.rotation.x = PI / 2;
      [4.4, 13, 21.6].forEach(function (z) { box(X1 - X0, 0.9, 1.0, wood(W0, 10, 1), (X0 + X1) / 2, HH - 0.45, z); });
      box(X1 - X0, 0.8, 0.5, wood(W1, 10, 1), (X0 + X1) / 2, HH - 0.4, 0.25); box(X1 - X0, 0.12, 0.56, GOLDT, (X0 + X1) / 2, HH - 0.86, 0.25);
    })();
    // 鏡板：枠・沈んだ板・金の細線・まん中の菱
    function panel(par, x, y, w, h, z, plain) {
      box(w, h, 0.1, wood(W0, 1, 1), x, y, z, par);
      [[0, h / 2 - 0.12, w, 0.24], [0, -h / 2 + 0.12, w, 0.24], [-w / 2 + 0.12, 0, 0.24, h], [w / 2 - 0.12, 0, 0.24, h]].forEach(function (f) { box(f[2], f[3], 0.2, wood(W3, 1, 1), x + f[0], y + f[1], z + 0.06, par); });
      var iw = w - 1.1, ih = h - 1.1; [[0, ih / 2, iw, 0.04], [0, -ih / 2, iw, 0.04], [-iw / 2, 0, 0.04, ih], [iw / 2, 0, 0.04, ih]].forEach(function (f) { box(f[2], f[3], 0.05, GOLDT, x + f[0], y + f[1], z + 0.09, par); });
      if (!plain) { var d = box(0.26, 0.26, 0.06, GOLDT, x, y, z + 0.1, par); d.rotation.z = PI / 4; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var e = box(0.12, 0.12, 0.06, GOLDT, x + q[0] * iw / 2, y + q[1] * ih / 2, z + 0.1, par); e.rotation.z = PI / 4; }); }
    }

    // =============== 窓の外（夕焼けの街・木・手すり）===============
    var skyM;
    (function () {
      var skyT = tex(512, 300, function (c, w, h) {
        var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8e6ea8'); g.addColorStop(0.4, '#e09aa4'); g.addColorStop(0.75, '#ffc48e'); g.addColorStop(1, '#f0a078'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,' + (190 + i * 3) + ',200,0.22)'; c.beginPath(); c.ellipse(rnd(0, w), rnd(10, 130), rnd(40, 110), rnd(4, 10), 0, 0, 7); c.fill(); }
        // 向かいの建物
        [[20, 110, 150, '#d8a498', '#7a5670'], [180, 84, 170, '#e2b29c', '#84607a'], [360, 120, 160, '#cf9a94', '#74506c']].forEach(function (b) {
          c.fillStyle = b[4]; c.fillRect(b[0] - 6, b[1] - 16, b[2] + 12, 18); c.fillStyle = b[3]; c.fillRect(b[0], b[1], b[2], h - b[1]);
          c.fillStyle = 'rgba(120,70,90,0.35)'; c.fillRect(b[0], b[1] + 46, b[2], 3); c.fillRect(b[0], b[1] + 100, b[2], 3);
          for (var r = 0; r < 3; r++) for (var q = 0; q < 5; q++) { var wx = b[0] + 12 + q * (b[2] - 24) / 4.6, wy = b[1] + 12 + r * 54; c.fillStyle = (q + r * 2) % 4 === 0 ? '#ffe0a0' : '#8a6078'; c.fillRect(wx, wy + 6, 13, 24); c.beginPath(); c.arc(wx + 6.5, wy + 6, 6.5, PI, 0); c.fill(); c.fillStyle = 'rgba(255,236,220,0.5)'; c.fillRect(wx - 2, wy + 30, 17, 2); }
        });
        var hz = c.createLinearGradient(0, 60, 0, h); hz.addColorStop(0, 'rgba(255,190,160,0.12)'); hz.addColorStop(1, 'rgba(255,190,150,0.42)'); c.fillStyle = hz; c.fillRect(0, 60, w, h);
        for (var k = 0; k < 900; k++) { var fx = rnd(0, w), fy = h - Math.pow(Math.random(), 1.7) * 170; c.fillStyle = ['#5a6a38', '#74863e', '#44542e', '#93a04a', '#c2b85a'][k % 5]; c.beginPath(); c.arc(fx, fy, rnd(1.5, 4.5), 0, 7); c.fill(); }
      }, true);
      skyM = basic({ map: skyT }); var bk = pl(56, 21, skyM, 15, 8.4, -17); bk.userData.dyn = true;
      flat(40, 17, tm(0x9a7872), 16, -0.04, -8.5);
      // 石の手すり
      box(22, 0.36, 0.7, tm(0xe2c4b4), 17, 3.3, -5); box(22, 0.3, 0.7, tm(0xd0b0a4), 17, 0.4, -5);
      var bal = LG([[0.12, 0], [0.2, 0.3], [0.12, 0.8], [0.26, 1.5], [0.12, 2.2], [0.18, 2.55]], 8), balM = tm(0xe8ccba); for (var x = 6.6; x < 28; x += 0.95) M(bal, balM, x, 0.55, -5);
      // 植えこみと花
      var BUSHM = toon(0xffffff, { vertexColors: true }); for (var i = 0; i < 44; i++) { var bx = 6.5 + i * 0.48 + rnd(-0.3, 0.3), r = rnd(0.55, 0.95), b = M(grad(new THREE.SphereGeometry(r, 8, 6), [0x6e8238, 0x5a7032, 0x86923e][i % 3], 0x2c3a24), BUSHM, bx, 1.6 + rnd(0, 2.6) * (i % 3 ? 0.6 : 1), -2.4 + rnd(-1.0, 0.5)); b.scale.y = 0.85; for (var f = 0; f < 3; f++) sph(rnd(0.1, 0.16), tm(i % 5 === 1 ? 0xb83a40 : 0xfff0e0), bx + rnd(-r, r) * 0.8, b.position.y + rnd(0.1, r * 0.8), b.position.z + r * rnd(0.6, 0.95), null, 5); }
      // 木の枝葉（窓の上から下がる）
      for (var k = 0; k < 150; k++) { var lx = rnd(6, 27), ly = 17.5 - Math.pow(Math.random(), 1.5) * 7.5, lz = rnd(-4.2, -1.2); put(LAN, leafG, lx, ly, lz, { rx: rnd(-0.6, 0.6), ry: rnd(-1, 1), rz: rnd(0, 6.28), sx: 0.8, sy: 1.5, s: rnd(0.8, 1.3), c: [0x66783a, 0x84923e, 0x4c5c2c, 0xa8a84c, 0xc0b458][k % 5] }); }
      for (var q = 0; q < 5; q++) stick([rnd(6, 26), 19.5, -3], [rnd(6, 26), rnd(11, 15), -2.6], 0.09, tm(0x4a3428)).userData.noShadow = true;
      // 外のつり灯籠
      origin(13.7, 10.4, -2.3); bstick(BRD, [0, 0.9, 0], [0, 8, 0], 0.03); put(BRD, CG(0.08, 0.5, 0.5, 6), 0, 0.75, 0); put(BRD, CG(0.5, 0.38, 0.12, 6), 0, -0.56, 0); for (var a = 0; a < 6; a++) bstick(BRD, [Math.sin(a * PI / 3) * 0.42, -0.5, Math.cos(a * PI / 3) * 0.42], [Math.sin(a * PI / 3) * 0.42, 0.5, Math.cos(a * PI / 3) * 0.42], 0.03); origin();
      M(CG(0.36, 0.36, 1.0, 6), basic({ color: 0xffc468 }), 13.7, 10.4, -2.3); glowAt(null, 13.7, 10.4, -2.0, 4.5, 0xffa040, 0.45);
    })();

    // =============== 両開きのガラス扉・格子窓・明かり取り ===============
    var GLASSM = basic({ color: 0xffd8b8, transparent: true, opacity: 0.1, depthWrite: false });
    (function () {
      var FR = wood(W2, 1, 4, true), FRL = wood(W3, 1, 4, true);
      // 扇形の明かり取り（アーチの組子）
      function fan(cx, y0, w, h) {
        box(w, 0.3, 0.5, wood(W2, 3, 1), cx, y0 + 0.15, -0.35); box(w, 0.3, 0.5, wood(W2, 3, 1), cx, y0 + h - 0.15, -0.35); pl(w, h, GLASSM, cx, y0 + h / 2, -0.42).userData.noShadow = true;
        var n = Math.round(w / 2.7); for (var i = 0; i < n; i++) { var ax = cx - w / 2 + (i + 0.5) * w / n, R = w / n / 2 - 0.1; origin(ax, y0 + 0.3, -0.35); put(BRD, TG(R, 0.07, PI, 14), 0, 0, 0, { sy: (h - 0.7) / R }); put(BRD, TG(R * 0.55, 0.055, PI, 12), 0, 0, 0, { sy: (h - 0.7) / R * 0.62 }); for (var k = 1; k < 4; k++) { var a = k * PI / 4; bstick(BRD, [Math.cos(a) * R * 0.55, Math.sin(a) * (h - 0.7) * 0.62 * 0.55 / 0.55, 0], [Math.cos(a) * R, Math.sin(a) * (h - 0.7), 0], 0.05); } origin(); if (i) box(0.2, h, 0.4, FR, cx - w / 2 + i * w / n, y0 + h / 2, -0.35); }
      }
      // 扉1枚
      function leaf(x0, x1, hinge) {
        var cx = (x0 + x1) / 2, w = x1 - x0, z = -0.3;
        box(0.5, 12.4, 0.36, FR, x0 + 0.25, 6.2, z); box(0.5, 12.4, 0.36, FR, x1 - 0.25, 6.2, z); box(w, 0.5, 0.36, FR, cx, 12.15, z); box(w, 0.5, 0.36, FR, cx, 3.75, z); box(w, 0.6, 0.36, FR, cx, 0.3, z);
        box(w - 1, 3.0, 0.24, wood(W1, 1, 1), cx, 2.1, z); panel(null, cx, 2.1, w - 1.3, 2.5, z + 0.14, true);
        pl(w - 1, 8.0, GLASSM, cx, 8.0, z).userData.noShadow = true;
        box(0.16, 8.0, 0.26, FRL, cx, 7.9, z); [6.5, 9.2].forEach(function (y) { box(w - 1, 0.16, 0.26, FRL, cx, y, z); });
        [cx - (w - 1) / 4, cx + (w - 1) / 4].forEach(function (ax) { origin(ax, 11.3, z); put(BRD, TG((w - 1) / 4 - 0.08, 0.06, PI, 12), 0, 0, 0, { sy: 0.7 }); origin(); });
        // 真鍮の長い取っ手
        var hx2 = hinge > 0 ? x0 + 0.25 : x1 - 0.25; origin(hx2, 0, z + 0.36); bstick(BR, [0, 5.0, 0.12], [0, 8.2, 0.12], 0.07, 8); [5.3, 7.9].forEach(function (y) { bstick(BR, [0, y, -0.16], [0, y, 0.12], 0.05); put(BR, SG(0.1, 8, 6), 0, y, 0.12); }); put(BR, BG(0.3, 0.7, 0.05), 0, 4.4, -0.14); origin();
        // 金の縁どり
      }
      leaf(7.9, 11.5, -1); leaf(11.5, 15.1, 1); box(7.6, 0.4, 0.6, FR, 11.5, 12.6, -0.3); box(0.12, 12.4, 0.42, wood(W0, 1, 1), 11.5, 6.2, -0.3);
      fan(11.5, 12.8, 7.4, 3.6);
      // 格子窓
      var wx0 = 16.0, wx1 = 24.8, wz = -0.35; box(8.8, 0.36, 1.5, wood(W3, 3, 1), 20.4, 3.3, 0.1); box(8.8, 0.1, 1.56, GOLDT, 20.4, 3.1, 0.1);
      pl(8.8, 9.2, GLASSM, 20.4, 8.0, wz - 0.05).userData.noShadow = true;
      [18.93, 21.87].forEach(function (x) { box(0.22, 9.2, 0.4, FR, x, 8.0, wz); }); [6.4, 9.3].forEach(function (y) { box(8.8, 0.2, 0.4, FR, 20.4, y, wz); }); box(8.8, 0.36, 0.5, FR, 20.4, 12.6, wz);
      for (var i = 0; i < 3; i++) { [17.47 + i * 2.93].forEach(function (x) { box(0.1, 9.2, 0.22, FRL, x, 8.0, wz); origin(x, 11.2, wz); put(BRD, TG(1.3, 0.06, PI, 14), 0, 0, 0, { sy: 0.9 }); origin(); }); }
      fan(20.4, 12.8, 8.8, 3.6);
    })();

    // =============== カーテン（右）===============
    (function () {
      function drape(x0, x1, z, tieY, tieX) {
        var N = 26, Hn = 16, geo = new THREE.PlaneGeometry(1, 1, N, Hn), p = geo.attributes.position;
        for (var i = 0; i < p.count; i++) { var u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, y = v * 17.4 + 0.2, k = Math.exp(-Math.pow((y - tieY) / 3.2, 2)), xx = x0 + (x1 - x0) * u, wv = Math.sin(u * 15.5) * 0.34 * (1 - k * 0.6); xx = xx + (tieX - xx) * k * 0.72; p.setXYZ(i, xx, y, z + wv); }
        geo.computeVertexNormals(); grad(geo, 0x9a3446, 0x4a1626); return M(geo, toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
      }
      drape(22.2, 26.4, 1.3, 7.2, 25.6); drape(24.6, 26.2, 1.9, 30, 26);
      origin(0, 0, 0); put(BR, TG(0.62, 0.09, PI * 2, 16), 25.2, 7.2, 1.35, { rx: PI / 2, sz: 0.6 }); bstick(BR, [25.3, 7.2, 1.9], [25.5, 5.6, 2.0], 0.04); put(BR, CG(0.12, 0.2, 0.36, 8), 25.52, 5.45, 2.0); bstick(BR, [15.6, 17.6, 1.5], [26, 17.6, 1.5], 0.11, 8); put(BR, SG(0.24, 10, 8), 15.6, 17.6, 1.5);
      M(CG(0.2, 0.05, 0.7, 8), tm(0x8a2a3a), 25.52, 4.95, 2.0);
    })();

    // =============== 棚の小物をつくる関数 ===============
    var BOTK = [LG([[0.02, 0], [0.26, 0.02], [0.27, 0.9], [0.2, 1.1], [0.09, 1.22], [0.085, 1.5], [0.11, 1.52], [0.11, 1.6], [0.02, 1.62]], 10), LG([[0.02, 0], [0.2, 0.02], [0.21, 0.95], [0.1, 1.2], [0.07, 1.3], [0.07, 1.7], [0.09, 1.72], [0.09, 1.8], [0.02, 1.82]], 10), LG([[0.02, 0], [0.22, 0.02], [0.36, 0.3], [0.34, 0.55], [0.14, 0.8], [0.09, 0.9], [0.09, 1.25], [0.13, 1.3], [0.02, 1.32]], 12), LG([[0.02, 0], [0.3, 0.02], [0.31, 0.62], [0.2, 0.8], [0.1, 0.88], [0.1, 1.1], [0.12, 1.12], [0.12, 1.2], [0.02, 1.22]], 10), LG([[0.02, 0], [0.3, 0.02], [0.3, 0.95], [0.12, 1.08], [0.1, 1.3], [0.13, 1.32], [0.13, 1.4], [0.02, 1.42]], 4)];
    var BOTH = [1.6, 1.8, 1.3, 1.2, 1.4], BOTC = [0xe8963a, 0x9a3028, 0xb8d0e8, 0x4a7a54, 0xf0dcb0, 0x7a4420, 0xd86a30, 0x5a6ab0];
    function bottle(x, y, z, k, c) {
      origin(x, y, z, k === 4 ? PI / 4 : rnd(0, 6)); put(botB(BOTC[c % 8]), BOTK[k], 0, 0, 0); origin(x, y, z);
      if (k === 2) put(GL, SG(0.14, 8, 6), 0, 1.42, 0); else put(BR, CG(0.1, 0.1, 0.14, 8), 0, BOTH[k] - 0.02, 0);
      origin(); var lh = k === 2 ? 0.3 : 0.42, ly = k === 2 ? 0.32 : 0.48, lr = [0.275, 0.215, 0.36, 0.315, 0.22][k];
      box(k === 4 ? 0.34 : 0.26, lh, 0.03, tm((c + k) % 3 ? 0xf2e2c0 : 0x2a2420), x, y + ly, z + lr); var d = box(0.1, 0.1, 0.035, GOLDT, x, y + ly, z + lr + 0.005); d.rotation.z = PI / 4;
    }
    var cupG = LG([[0.02, 0.02], [0.14, 0], [0.17, 0.04], [0.27, 0.22], [0.3, 0.36], [0.28, 0.36], [0.25, 0.22], [0.14, 0.06], [0.02, 0.05]], 14), saucerG = LG([[0.02, 0], [0.2, 0], [0.42, 0.07], [0.42, 0.09], [0.2, 0.035], [0.02, 0.03]], 16), rimG = TG(0.29, 0.016, PI * 2, 16), hdlG = TG(0.11, 0.028, PI * 1.3, 10);
    function cup(x, y, z, ry, n) { origin(x, y, z, ry); put(POR, saucerG, 0, 0, 0); for (var i = 0; i < (n || 1); i++) { var yy = 0.05 + i * 0.2; put(POR, cupG, 0, yy, 0); put(BR, rimG, 0, yy + 0.36, 0, { rx: PI / 2 }); put(POR, hdlG, 0.3, yy + 0.2, 0, { rz: -PI * 0.65 }); if (i === 0) put(BR, TG(0.415, 0.014, PI * 2, 18), 0, 0.085, 0, { rx: PI / 2 }); } origin(); }
    var wineG = LG([[0.2, 0], [0.2, 0.02], [0.03, 0.06], [0.03, 0.5], [0.12, 0.6], [0.24, 0.8], [0.25, 0.95], [0.22, 1.1]], 12), tumG = LG([[0.02, 0], [0.16, 0], [0.19, 0.46]], 10), coupeG = LG([[0.18, 0], [0.18, 0.02], [0.03, 0.05], [0.03, 0.42], [0.2, 0.55], [0.3, 0.66]], 12);
    function wine(x, y, z) { put(GL, wineG, x, y, z); } function tumbler(x, y, z) { put(GL, tumG, x, y, z); } function coupe(x, y, z) { put(GL, coupeG, x, y, z); }
    var BEAN = toon(0x4a2618, { map: tex(16, 16, function (c) { c.fillStyle = '#b89888'; c.fillRect(0, 0, 16, 16); for (var i = 0; i < 40; i++) { c.fillStyle = i % 3 ? '#fff0e0' : '#5a4038'; c.fillRect((Math.random() * 16) | 0, (Math.random() * 16) | 0, 2, 1); } }) });
    function jar(x, y, z, r, h, fill, frac, steel) { put(GL, CG(r, r, h, 12), x, y + h / 2, z); if (fill) M(CG(r * 0.9, r * 0.9, h * frac, 10), fill, x, y + h * frac / 2 + 0.02, z); put(steel ? STL : BR, CG(r * 0.9, r * 1.04, 0.14, 12), x, y + h + 0.07, z); put(steel ? STL : BR, SG(0.07, 8, 6), x, y + h + 0.2, z); }
    var shakerG = LG([[0.02, 0], [0.2, 0], [0.24, 0.7], [0.2, 0.8], [0.15, 1.0], [0.1, 1.08], [0.02, 1.1]], 12);
    var LEATH = [0x7a2a2a, 0x3e5a3a, 0x6a4a2a, 0x34305a, 0x8a5a30, 0x5a2434];
    function books(x, y, z, n, k) { for (var i = 0; i < n; i++) { var w = rnd(0.24, 0.4), h = rnd(1.25, 1.75), c = LEATH[(i + k) % 6]; box(w, h, 1.1, tm(c), x + w / 2, y + h / 2, z); box(w + 0.01, 0.06, 1.11, GOLDT, x + w / 2, y + h * 0.8, z); box(w + 0.01, 0.06, 1.11, GOLDT, x + w / 2, y + h * 0.2, z); x += w + 0.03; } return x; }
    function rowOf(x0, x1, y, z, n, fn) { for (var i = 0; i < n; i++) fn(x0 + (i + 0.5) * (x1 - x0) / n, y, z + ((i % 2) - 0.5) * 0.14, i); }

    // =============== 奥の棚（バックバー）===============
    (function () {
      var PX = [-15.1, -8.6, -1.2, 5.5], BAY = [[-14.75, -8.95], [-8.25, -1.55], [-0.85, 5.15]];
      box(21.4, 11.6, 0.2, wood(W0, 4, 3, true), -4.8, 11.4, 0.1);
      // 下の台（奥のカウンター）
      box(21.6, BC - 0.3, 3.2, wood(W1, 5, 1), -4.8, (BC - 0.3) / 2, 1.6); box(22.0, 0.3, 3.5, wood(W4, 6, 1), -4.8, BC - 0.15, 1.7); box(22.04, 0.08, 3.54, GOLDT, -4.8, BC - 0.36, 1.7);
      for (var i = 0; i < 5; i++) panel(null, -13.4 + i * 4.3, 2.6, 3.8, 3.6, 3.22, true);
      // 柱
      PX.forEach(function (x) { box(0.7, 11.0, 2.3, wood(W1, 1, 4, true), x, BC + 5.5, 1.15); box(0.94, 0.4, 2.5, wood(W3, 1, 1), x, BC + 0.2, 1.2); box(0.94, 0.5, 2.5, wood(W3, 1, 1), x, 16.15, 1.2); box(0.1, 9.2, 0.04, GOLDT, x, 11.2, 2.32); var d = box(0.26, 0.26, 0.05, GOLDT, x, 15.6, 2.33); d.rotation.z = PI / 4; });
      // 棚板
      BAY.forEach(function (b, bi) { SY.forEach(function (y, si) { if (bi === 0 && si === 0) return; box(b[1] - b[0] + 0.3, 0.22, 1.9, wood(W3, 2, 1), (b[0] + b[1]) / 2, y - 0.11, 1.15); box(b[1] - b[0] + 0.3, 0.06, 0.04, GOLDT, (b[0] + b[1]) / 2, y - 0.11, 2.12); }); });
      // 上の横木と冠
      box(21.6, 0.9, 2.5, wood(W1, 6, 1), -4.8, 16.85, 1.25); box(22.0, 0.3, 2.9, wood(W3, 6, 1), -4.8, 17.45, 1.45); box(22.3, 0.3, 3.2, wood(W1, 6, 1), -4.8, 17.75, 1.6); box(22.04, 0.08, 2.94, GOLDT, -4.8, 17.27, 1.45);
      for (var k = 0; k < 22; k++) box(0.34, 0.3, 0.3, wood(W3, 1, 1), -15 + k * 0.97, 16.55, 2.45);
      // 中央のアーチ
      var s = new THREE.Shape(); s.moveTo(-3.4, 0); s.lineTo(-3.05, 0); s.absellipse(0, 0, 3.05, 1.15, PI, 0, true); s.lineTo(3.4, 0); s.lineTo(3.4, 1.5); s.lineTo(-3.4, 1.5); s.lineTo(-3.4, 0);
      M(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 20 }), wood(W1, 0.3, 0.3), -4.9, 14.95, 1.75);
      origin(-4.9, 14.95, 2.28); put(BR, TG(3.05, 0.05, PI, 30), 0, 0, 0, { sy: 1.15 / 3.05 }); put(BR, SG(0.16, 8, 6), 0, 1.32, 0); origin();
      [-14.6, -9.1, -0.7, 5.0].forEach(function (x, i) { var c = new THREE.Shape(); c.moveTo(0, 0); c.lineTo(0.9, 0); c.quadraticCurveTo(0.1, -0.1, 0, -0.9); c.lineTo(0, 0); var m = M(new THREE.ExtrudeGeometry(c, { depth: 0.3, bevelEnabled: false, curveSegments: 6 }), wood(W3, 1, 1), x, 16.4, 1.85); if (i % 2) { m.scale.x = -1; } });

      // ---- 棚の中身 ----
      var L = BAY[0], C = BAY[1], R = BAY[2], z = 1.2;
      // 左：カップと小瓶／カップ／革の本
      rowOf(L[0] + 2.6, L[0] + 5.2, SY[1], z, 3, function (x, y, zz, i) { cup(x, y, zz, rnd(-0.6, 0.6), 1); }); rowOf(L[0] + 5.3, L[1] - 0.2, SY[1], z, 2, function (x, y, zz, i) { bottle(x, y, zz, 3, 2 + i * 2); });
      rowOf(L[0] + 2.4, L[0] + 4.8, SY[2], z, 3, function (x, y, zz, i) { cup(x, y, zz, rnd(-0.6, 0.6), i === 1 ? 2 : 1); }); rowOf(L[0] + 4.9, L[1] - 0.1, SY[2], z, 3, function (x, y, zz, i) { if (i === 1) tumbler(x, y, zz); else bottle(x, y, zz, i ? 2 : 0, 2); });
      var bx = books(L[0] + 2.0, SY[3], 1.0, 5, 0); box(1.3, 0.3, 1.0, tm(LEATH[2]), bx + 0.8, SY[3] + 0.15, 1.1); box(1.2, 0.26, 0.95, tm(LEATH[1]), bx + 0.8, SY[3] + 0.43, 1.1); box(1.25, 0.24, 0.9, tm(LEATH[0]), bx + 0.75, SY[3] + 0.68, 1.1); books(bx + 1.7, SY[3], 1.0, 3, 3);
      // 中央：豆のびん／グラス／カップ／グラスとボトル／アーチの下のボトル
      rowOf(C[0] + 0.2, C[0] + 4.2, BC, z + 0.5, 5, function (x, y, zz) { jar(x, y, zz, 0.36, 0.78, BEAN, 0.8, true); }); rowOf(C[0] + 4.4, C[1] - 0.1, BC, z + 0.5, 3, function (x, y, zz, i) { jar(x, y, zz, 0.2, 0.62 - (i % 2) * 0.12, null, 0, false); });
      rowOf(C[0] + 0.3, C[0] + 2.9, SY[0], z, 4, function (x, y, zz) { wine(x, y, zz); }); rowOf(C[0] + 3.3, C[0] + 4.5, SY[0], z, 2, function (x, y, zz) { tumbler(x, y, zz); }); rowOf(C[0] + 4.9, C[1] - 0.1, SY[0], z, 3, function (x, y, zz, i) { bottle(x, y, zz, [3, 0, 2][i], [4, 0, 2][i]); });
      rowOf(C[0] + 1.6, C[0] + 5.6, SY[1], z, 4, function (x, y, zz, i) { cup(x, y, zz, rnd(-0.6, 0.6), i % 2 ? 2 : 1); }); rowOf(C[0] + 5.7, C[1], SY[1], z, 3, function (x, y, zz) { tumbler(x, y, zz); }); bottle(C[0] + 0.6, SY[1], z, 1, 2);
      rowOf(C[0] + 0.2, C[0] + 3.0, SY[2], z, 4, function (x, y, zz, i) { bottle(x, y, zz, [0, 2, 4, 3][i], [0, 1, 2, 0][i]); }); cup(C[0] + 3.6, SY[2], z, 0.3, 1); rowOf(C[0] + 4.3, C[1] - 0.1, SY[2], z, 4, function (x, y, zz) { coupe(x, y + 0.0, zz); });
      rowOf(C[0] + 0.5, C[1] - 0.5, SY[3], z, 8, function (x, y, zz, i) { bottle(x, y, zz, [3, 0, 2, 4, 0, 3, 2, 4][i], [2, 7, 2, 0, 6, 5, 2, 4][i]); });
      // 右：びん・鋼の器／ボトル／ボトル／ボトルと鉢植え
      rowOf(R[0] + 0.2, R[0] + 2.6, SY[0], z, 3, function (x, y, zz) { jar(x, y, zz, 0.34, 0.74, BEAN, 0.78, true); }); rowOf(R[0] + 2.9, R[1] - 0.3, SY[0], z, 4, function (x, y, zz, i) { if (i === 1) put(GL, CG(0.2, 0.2, 0.9, 10), x, y + 0.45, zz); else put(STL, shakerG, x, y, zz, { s: 0.9 + (i % 2) * 0.15 }); });
      rowOf(R[0] + 0.1, R[1] - 0.2, SY[1], z, 8, function (x, y, zz, i) { if (i === 0) jar(x, y, zz, 0.26, 0.6, tm(0xc88a48), 0.7, false); else bottle(x, y, zz, [0, 4, 0, 2, 1, 3, 0, 4][i], [0, 0, 1, 5, 2, 4, 6, 0][i]); });
      rowOf(R[0] + 0.1, R[1] - 0.2, SY[2], z, 8, function (x, y, zz, i) { if (i === 7) jar(x, y, zz, 0.24, 0.5, null, 0, false); else bottle(x, y, zz, [3, 1, 0, 4, 2, 0, 3][i], [3, 1, 0, 6, 2, 5, 4][i]); });
      rowOf(R[0] + 0.3, R[0] + 2.3, SY[3], z, 3, function (x, y, zz, i) { bottle(x, y, zz, [0, 3, 2][i], [2, 0, 2][i]); }); [[R[0] + 2.9, 0x3e5a3a], [R[0] + 3.5, 0x7a4a2a]].forEach(function (t) { box(0.5, 1.0, 0.7, tm(t[1]), t[0], SY[3] + 0.5, 1.1); box(0.52, 0.08, 0.72, GOLDT, t[0], SY[3] + 0.8, 1.1); });
      // 右上の鉢植えと、左上から下がるつた
      origin(R[1] - 0.9, SY[3], 1.2); put(BRD, LG([[0.3, 0], [0.42, 0.1], [0.5, 0.7], [0.56, 0.74], [0.5, 0.78], [0.02, 0.76]], 12), 0, 0, 0); origin();
      for (var p = 0; p < 34; p++) ivyLeaf(R[1] - 0.9 + rnd(-1.0, 1.0), SY[3] + 0.9 + rnd(-0.2, 1.3), 1.2 + rnd(-0.3, 0.7), rnd(0.7, 1.05), p);
      [[R[1] - 0.2, 4.2], [R[1] + 0.35, 5.6], [R[1] + 0.1, 2.6], [R[1] - 1.5, 1.8]].forEach(function (s2, i) { strand(s2[0], SY[3] + 0.8, 2.25, s2[1], 0.5, i); });
      for (var q = 0; q < 70; q++) ivyLeaf(rnd(-15.6, -8.4), 17.0 + rnd(-0.5, 1.2), 2.4 + rnd(-0.4, 0.9), rnd(0.8, 1.2), q);
      [[-15.4, 8.6], [-14.7, 6.4], [-14.0, 9.0], [-13.2, 5.2], [-12.4, 7.2], [-11.5, 3.6], [-10.6, 4.6], [-9.6, 2.8], [-8.8, 3.6], [-15.0, 4.0], [-13.6, 7.8], [-12.0, 2.4]].forEach(function (s3, i) { strand(s3[0], 17.2, 2.45 + (i % 3) * 0.15, s3[1], 0.9, i * 2); });
      for (var q2 = 0; q2 < 26; q2++) ivyLeaf(rnd(2.6, 6.2), 17.1 + rnd(-0.4, 1.0), 2.5 + rnd(-0.3, 0.8), rnd(0.8, 1.15), q2 + 2);
    })();

    // =============== エスプレッソマシン（奥の台の上・左）===============
    var steam = [], gaugeHand;
    (function () {
      var x = -11.6, y = BC, z = 1.7; origin(x, y, z);
      [[-1.65, 0.75], [1.65, 0.75], [-1.65, -0.75], [1.65, -0.75]].forEach(function (f) { put(BR, CG(0.14, 0.1, 0.24, 8), f[0], 0.12, f[1]); });
      put(BRD, BG(3.9, 0.22, 2.0), 0, 0.33, 0); put(STL, BG(3.3, 0.05, 0.8), 0, 0.46, 0.5); for (var i = 0; i < 9; i++) put(BRD, BG(0.04, 0.06, 0.8), -1.5 + i * 0.375, 0.47, 0.5);
      put(BR, BG(3.7, 2.3, 0.9), 0, 1.6, -0.45); put(BR, BG(3.7, 1.25, 1.9), 0, 2.4, 0); put(BR, BG(3.95, 0.14, 2.1), 0, 3.08, 0); put(BR, BG(3.95, 0.1, 2.1), 0, 1.76, 0);
      // 緑のほうろうの前板と金の枠
      box(3.3, 0.86, 0.06, tm(0x46542e), x, y + 2.42, z + 0.97); [[0, 0.46, 3.4, 0.07], [0, -0.46, 3.4, 0.07], [-1.68, 0, 0.07, 0.9], [1.68, 0, 0.07, 0.9]].forEach(function (f) { put(BR, BG(f[2], f[3], 0.08), f[0], 2.42 + f[1], 0.98); });
      // 圧力計（まん中）
      put(BR, CG(0.46, 0.5, 0.22, 16), 0, 2.42, 1.06, { rx: PI / 2 }); var face = M(new THREE.CircleGeometry(0.38, 16), basic({ map: tex(32, 32, function (c) { c.fillStyle = '#f6ead0'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#3a2a20'; for (var k = 0; k < 12; k++) { var a = k / 12 * PI * 2; c.fillRect(15.5 + Math.sin(a) * 12, 15.5 - Math.cos(a) * 12, 1.4, 1.4); } c.fillStyle = '#b04030'; c.fillRect(22, 6, 5, 3); }) }), x, y + 2.42, z + 1.18); face.userData.noShadow = true;
      gaugeHand = G(null, x, y + 2.42, z + 1.19); gaugeHand.userData.dyn = true; box(0.04, 0.3, 0.01, basic({ color: 0x201410 }), 0, 0.13, 0, gaugeHand).userData.noShadow = true;
      // つまみ・スイッチ
      [-1.3, -0.85, 0.85, 1.3].forEach(function (dx, i) { put(BR, CG(0.13, 0.15, 0.08, 10), dx, 2.42, 1.02, { rx: PI / 2 }); put(i % 2 ? BRD : BR, SG(0.1, 8, 6), dx, 2.42, 1.1); });
      // 抽出口2つとホルダー
      [-0.95, 0.95].forEach(function (dx) { put(BR, CG(0.34, 0.3, 0.36, 12), dx, 1.56, 0.62); put(STL, CG(0.3, 0.26, 0.2, 12), dx, 1.28, 0.62); bstick(BRD, [dx, 1.26, 0.86], [dx, 1.12, 1.75], 0.075, 8); put(BR, CG(0.09, 0.09, 0.1, 8), dx, 1.16, 1.3, { rx: 1.4 }); bstick(STL, [dx - 0.1, 1.18, 0.62], [dx - 0.1, 1.0, 0.66], 0.035); bstick(STL, [dx + 0.1, 1.18, 0.62], [dx + 0.1, 1.0, 0.66], 0.035); });
      // 蒸気の管（左右）
      [-1.82, 1.82].forEach(function (dx) { bstick(STL, [dx, 2.1, 0.7], [dx * 1.05, 1.5, 0.95], 0.045); bstick(STL, [dx * 1.05, 1.5, 0.95], [dx * 1.08, 0.75, 1.05], 0.04); put(BRD, SG(0.12, 8, 6), dx, 2.15, 0.7); });
      // 上：丸い釜と飾り、カップ受けの柵
      put(BR, LG([[0.95, 0], [0.98, 0.12], [0.86, 0.42], [0.6, 0.68], [0.3, 0.82], [0.08, 0.88], [0.06, 1.0], [0.14, 1.08], [0.02, 1.18]], 16), 0.2, 3.15, -0.2);
      put(BR, CG(0.36, 0.36, 0.14, 14), 0.2, 3.55, 0.55, { rx: PI / 2 }); var fc2 = M(new THREE.CircleGeometry(0.3, 14), basic({ color: 0xf6ead0 }), x + 0.2, y + 3.55, z + 0.63); fc2.userData.noShadow = true; box(0.03, 0.2, 0.01, basic({ color: 0x201410 }), x + 0.2, y + 3.63, z + 0.64).userData.noShadow = true; box(0.14, 0.03, 0.01, basic({ color: 0x201410 }), x + 0.26, y + 3.55, z + 0.64).userData.noShadow = true;
      put(BR, TG(0.62, 0.075, PI, 14), -1.2, 3.15, -0.3); put(BR, CG(0.16, 0.16, 0.08, 10), -1.82, 3.3, -0.3, { rz: PI / 2 }); put(BR, SG(0.12, 8, 6), -0.58, 3.2, -0.3);
      [[-1.9, 0.95], [1.9, 0.95], [-1.9, -0.95], [1.9, -0.95]].forEach(function (c) { bstick(BR, [c[0], 3.1, c[1]], [c[0], 3.45, c[1]], 0.035); put(BR, SG(0.06, 6, 5), c[0], 3.47, c[1]); }); bstick(BR, [-1.9, 3.42, 0.95], [1.9, 3.42, 0.95], 0.025); bstick(BR, [1.9, 3.42, 0.95], [1.9, 3.42, -0.95], 0.025); bstick(BR, [-1.9, 3.42, 0.95], [-1.9, 3.42, -0.95], 0.025);
      origin(); cup(x + 1.35, y + 3.15, z + 0.35, 0.4, 1); cup(x - 1.3, y + 3.15, z + 0.5, -0.5, 2);
      for (var s = 0; s < 5; s++) { var sp = K.halo(scene, x + 1.9, y + 1.0, z + 1.0, 0.7, 0xfff0e0, 0.0); sp.material.blending = THREE.NormalBlending; steam.push({ sp: sp, ph: s / 5, x: x + 1.95, y: y + 0.9, z: z + 1.05 }); }
      // コーヒーミル（マシンの右）
      var gx = -7.9; origin(gx, y, z + 0.3);
      put(BR, LG([[0.62, 0], [0.66, 0.08], [0.5, 0.22], [0.44, 0.3]], 14), 0, 0, 0); put(BR, CG(0.46, 0.46, 0.1, 14), 0, 1.5, 0); put(BR, CG(0.5, 0.46, 0.1, 14), 0, 0.34, 0);
      origin(); M(CG(0.44, 0.44, 1.1, 14), tm(0x6a2c22), gx, y + 0.92, z + 0.3); var gd = box(0.3, 0.3, 0.05, GOLDT, gx, y + 0.95, z + 0.75); gd.rotation.z = PI / 4; origin(gx, y, z + 0.3);
      put(GL, LG([[0.3, 1.55], [0.56, 1.8], [0.58, 2.7], [0.5, 2.78]], 14), 0, 0, 0); put(BR, LG([[0.56, 0], [0.5, 0.1], [0.2, 0.22], [0.08, 0.26], [0.1, 0.36], [0.02, 0.4]], 14), 0, 2.76, 0);
      put(BR, BG(0.5, 0.2, 0.3), 0, 0.5, 0.5); bstick(BR, [0.46, 1.3, 0], [0.95, 1.5, 0.2], 0.04); put(BRD, SG(0.1, 8, 6), 0.97, 1.52, 0.2); origin();
      M(LG([[0.26, 1.58], [0.5, 1.82], [0.52, 2.4], [0.02, 2.46]], 12), BEAN, gx, y, z + 0.3);
    })();

    // =============== 手前の長いカウンター ===============
    var CX0 = -18.6, CX1 = 3.2, CZ0 = 7.0, CZ1 = 10.2, CZM = 8.6;
    (function () {
      var len = CX1 - CX0, cx = (CX0 + CX1) / 2;
      box(len, 4.5, 3.0, wood(W1, 6, 1), cx, 2.75, CZM); box(len + 0.2, 0.5, 3.3, wood(W2, 6, 1), cx, 0.25, CZM);
      M(new THREE.CylinderGeometry(1.5, 1.5, 4.5, 20, 1, false, -PI / 2 + PI / 2, PI), wood(W1, 2, 1, true), CX1, 2.75, CZM); M(new THREE.CylinderGeometry(1.65, 1.65, 0.5, 20, 1, false, 0, PI), wood(W2, 2, 1), CX1, 0.25, CZM);
      // 天板（つやは焼きこみ）と真鍮の縁
      var topT = tex(512, 80, function (c, w, h) { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a3c26'); g.addColorStop(0.5, '#9a6038'); g.addColorStop(1, '#c88848'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (var i = 0; i < 60; i++) { c.fillStyle = 'rgba(60,26,12,0.2)'; c.fillRect(rnd(0, w), rnd(0, h), rnd(30, 120), 1); } [-11.6, -5.0, 1.8].forEach(function (x) { var px = (x - (CX0 - 0.4)) / (len + 2.4) * w, r = c.createRadialGradient(px, h * 0.55, 0, px, h * 0.55, 70); r.addColorStop(0, 'rgba(255,226,160,0.75)'); r.addColorStop(0.4, 'rgba(255,190,110,0.3)'); r.addColorStop(1, 'rgba(255,190,110,0)'); c.save(); c.translate(0, h * 0.55); c.scale(1, 0.42); c.translate(0, -h * 0.55); c.fillStyle = r; c.fillRect(px - 70, -80, 140, 260); c.restore(); }); c.fillStyle = 'rgba(255,226,170,0.5)'; c.fillRect(0, h - 3, w, 3); }, true);
      var slab = new THREE.Shape(); slab.moveTo(CX0 - 0.4, -1.95); slab.lineTo(CX1, -1.95); slab.absarc(CX1, 0, 1.95, -PI / 2, PI / 2, false); slab.lineTo(CX0 - 0.4, 1.95); slab.lineTo(CX0 - 0.4, -1.95);
      var sg = new THREE.ExtrudeGeometry(slab, { depth: 0.4, bevelEnabled: false, curveSegments: 18 }); sg.rotateX(PI / 2); M(sg, wood(W3, 0.15, 0.15), 0, CT, CZM);
      var tp = new THREE.ShapeGeometry(slab, 18), uvA = tp.attributes.uv, pA = tp.attributes.position; for (var i = 0; i < uvA.count; i++) uvA.setXY(i, (pA.getX(i) - (CX0 - 0.4)) / (len + 2.4), 1 - (pA.getY(i) + 1.95) / 3.9); tp.rotateX(PI / 2); var tpm = M(tp, basic({ map: topT, side: THREE.BackSide }), 0, CT + 0.01, CZM); tpm.userData.noShadow = true;
      origin(0, CT - 0.42, CZM); bstick(BR, [CX0 - 0.4, 0, 1.97], [CX1, 0, 1.97], 0.06); for (var a = 0; a < 12; a++) { var a0 = -PI / 2 + a * PI / 12, a1 = a0 + PI / 12; bstick(BR, [CX1 + Math.cos(a0) * 1.97, 0, -Math.sin(a0) * 1.97], [CX1 + Math.cos(a1) * 1.97, 0, -Math.sin(a1) * 1.97], 0.06); } origin();
      // 正面：付け柱と鏡板
      var PILX = [-18.25, -12.85, -7.45, -2.05, 2.85];
      PILX.forEach(function (x) { box(0.7, 4.4, 0.24, wood(W2, 1, 2, true), x, 2.75, CZ1 - 0.02 + 0.12); box(0.9, 0.4, 0.34, wood(W3, 1, 1), x, 0.72, CZ1 + 0.15); box(0.9, 0.36, 0.34, wood(W3, 1, 1), x, 4.78, CZ1 + 0.15); var d = box(0.22, 0.22, 0.05, GOLDT, x, 3.6, CZ1 + 0.25); d.rotation.z = PI / 4; box(0.06, 2.2, 0.04, GOLDT, x, 2.2, CZ1 + 0.24); });
      for (var p = 0; p < 4; p++) panel(null, (PILX[p] + PILX[p + 1]) / 2, 2.75, PILX[p + 1] - PILX[p] - 1.3, 3.3, CZ1 + 0.06);
      box(len, 0.1, 0.06, GOLDT, cx, 4.98, CZ1 + 0.04); box(len, 0.08, 0.06, GOLDT, cx, 0.54, CZ1 + 0.16);
      // 丸い端の金の帯
      origin(CX1, 0, CZM); [0.54, 4.98].forEach(function (y) { for (var a2 = 0; a2 < 10; a2++) { var b0 = -PI / 2 + a2 * PI / 10, b1 = b0 + PI / 10; bstick(BR, [Math.cos(b0) * 1.53, y, -Math.sin(b0) * 1.53], [Math.cos(b1) * 1.53, y, -Math.sin(b1) * 1.53], 0.04); } }); origin();
    })();

    // =============== カウンターの上：花・砂糖びん・ガラスケース・ケーキドーム ===============
    var caseL;
    (function () {
      var y = CT;
      // ---- 花びん（ゆり・ばら・赤い実）----
      var vx = -16.7, vz = 8.5; origin(vx, y, vz); put(GL, LG([[0.02, 0], [0.34, 0.02], [0.4, 0.2], [0.5, 0.8], [0.44, 1.2], [0.36, 1.45], [0.46, 1.7]], 12), 0, 0, 0); origin(); M(CG(0.4, 0.33, 0.9, 10), toon(0x8ab0b8, { transparent: true, opacity: 0.45 }), vx, y + 0.5, vz).userData.noShadow = true;
      var petal = new THREE.SphereGeometry(1, 8, 6), PETM = toon(0xffffff, { vertexColors: true });
      function lily(x, yy, z, ax, az, s) { var g = G(null, x, yy, z); g.rotation.set(ax, 0, az); for (var i = 0; i < 6; i++) { var pg = G(g, 0, 0, 0, i * PI / 3); var m = M(grad(petal.clone(), 0xfffaf0, 0xe8d8b8), PETM, 0, 0.3 * s, 0.26 * s, pg); m.scale.set(0.13 * s, 0.42 * s, 0.05 * s); m.rotation.x = 0.75; } for (var k = 0; k < 3; k++) { stick([0, 0, 0], [Math.sin(k * 2.1) * 0.12 * s, 0.42 * s, Math.cos(k * 2.1) * 0.12 * s], 0.012, tm(0xc8d080), g).userData.noShadow = true; sph(0.035 * s, tm(0xd87a30), Math.sin(k * 2.1) * 0.12 * s, 0.44 * s, Math.cos(k * 2.1) * 0.12 * s, g, 5); } }
      function rose(x, yy, z, s, c) { var m = M(grad(SG(0.3 * s, 10, 8), c, mixc(c, 0x8a5a40, 0.4).getHex()), PETM, x, yy, z); m.scale.y = 0.85; for (var i = 0; i < 4; i++) { var q = M(grad(SG(0.22 * s, 8, 6), c, mixc(c, 0x8a5a40, 0.3).getHex()), PETM, x + Math.sin(i * 1.6) * 0.11 * s, yy + 0.06 * s, z + Math.cos(i * 1.6) * 0.11 * s); q.scale.set(1, 0.8, 0.6); q.rotation.y = i * 1.6; } }
      [[-0.9, 2.6, 0.2, -0.3, 0.5, 1.3], [-0.2, 3.3, 0.0, -0.2, 0.1, 1.4], [0.5, 2.9, 0.3, 0.5, -0.4, 1.25], [-1.2, 3.6, -0.1, -0.5, 0.7, 1.1], [0.1, 3.9, -0.2, 0.1, -0.1, 1.0]].forEach(function (f) { stick([vx, y + 0.3, vz], [vx + f[0], y + f[1], vz + f[2]], 0.03, tm(0x5a7438)); lily(vx + f[0], y + f[1], vz + f[2], f[3] + 0.5, f[4], f[5]); });
      [[0.75, 2.2, 0.5, 0xfff0d8], [0.1, 2.3, 0.75, 0xffe4c4], [-0.5, 2.1, 0.7, 0xfff6e8]].forEach(function (r) { stick([vx, y + 0.3, vz], [vx + r[0], y + r[1] - 0.2, vz + r[2]], 0.03, tm(0x5a7438)); rose(vx + r[0], y + r[1], vz + r[2], 1.2, r[3]); });
      [[1.3, 3.0, 0.2], [1.6, 2.4, 0.4], [-1.5, 2.6, 0.5]].forEach(function (b) { stick([vx, y + 0.4, vz], [vx + b[0], y + b[1], vz + b[2]], 0.022, tm(0x5a3a28)).userData.noShadow = true; for (var i = 0; i < 9; i++) sph(0.075, tm(0xb82a34), vx + b[0] * (0.55 + i * 0.05) + rnd(-0.12, 0.12), y + 0.4 + (b[1] - 0.4) * (0.55 + i * 0.05) + rnd(-0.12, 0.12), vz + b[2] + rnd(-0.1, 0.12), null, 5); });
      for (var l = 0; l < 22; l++) put(LAN, leafG, vx + rnd(-1.3, 1.3), y + rnd(1.5, 3.2), vz + rnd(-0.3, 0.6), { rx: rnd(-0.6, 0.6), ry: rnd(-1, 1), rz: rnd(-1.2, 1.2), sx: 0.42, sy: 1.1, s: rnd(0.8, 1.2), c: [0x6a8040, 0x8a9a48, 0x52683a][l % 3] });
      // ---- 砂糖のびん・クッキーのびん・真鍮の茶筒 ----
      origin(-14.5, y, 8.7); put(GL, LG([[0.02, 0], [0.6, 0.02], [0.72, 0.3], [0.72, 1.0], [0.56, 1.25], [0.4, 1.3]], 14), 0, 0, 0); put(GL, LG([[0.42, 1.3], [0.36, 1.42], [0.1, 1.5], [0.12, 1.62], [0.02, 1.7]], 12), 0, 0, 0); origin();
      for (var s = 0; s < 22; s++) { var sb = box(0.2, 0.2, 0.2, tm(0xfff6ea), -14.5 + rnd(-0.42, 0.42), y + 0.14 + (s % 4) * 0.21, 8.7 + rnd(-0.42, 0.42)); sb.rotation.y = rnd(0, 1.5); }
      origin(-13.15, y, 8.9); put(GL, CG(0.42, 0.42, 1.0, 12), 0, 0.5, 0); put(BR, CG(0.38, 0.45, 0.14, 12), 0, 1.07, 0); put(BR, SG(0.08, 8, 6), 0, 1.2, 0); origin(); for (var c = 0; c < 7; c++) M(CG(0.3, 0.3, 0.09, 10), tm(c % 2 ? 0xc88a48 : 0x8a5a30), -13.15 + rnd(-0.06, 0.06), y + 0.07 + c * 0.1, 8.9 + rnd(-0.06, 0.06));
      origin(-12.25, y, 8.6); put(BR, LG([[0.02, 0], [0.26, 0], [0.28, 0.5], [0.2, 0.6], [0.06, 0.64], [0.08, 0.72], [0.02, 0.76]], 12), 0, 0, 0); origin();
      // ---- ガラスケース（丸い前面）----
      var kx = 0.5, kz = 8.5, kw = 2.2; origin(kx, y, kz);
      put(BR, BG(kw * 2 + 0.2, 0.22, 2.5), 0, 0.11, 0); put(BR, BG(kw * 2 + 0.3, 0.08, 2.6), 0, 0.04, 0);
      var prof = [[-1.15, 0.22], [-1.15, 2.4], [-0.15, 2.4]]; for (var a = 1; a <= 8; a++) { var t = a / 8 * PI / 2; prof.push([-0.15 + Math.sin(t) * 1.3, 1.1 + Math.cos(t) * 1.3]); } prof.push([1.15, 0.22]);
      var rib = []; for (var i = 1; i < prof.length - 1; i++) { var A = prof[i], B = prof[i + 1]; rib.push(-kw, A[1], A[0], kw, A[1], A[0], kw, B[1], B[0], -kw, A[1], A[0], kw, B[1], B[0], -kw, B[1], B[0]); }
      var rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rib), 3)); rg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(rib.length / 3 * 2), 2)); rg.computeVertexNormals(); put(GL, rg, 0, 0, 0);
      var ss = new THREE.Shape(); ss.moveTo(prof[0][0], prof[0][1]); for (var j = 1; j < prof.length; j++) ss.lineTo(prof[j][0], prof[j][1]); var sgeo = new THREE.ShapeGeometry(ss); sgeo.rotateY(-PI / 2); [-kw, kw].forEach(function (sx) { put(GL, sgeo, sx, 0, 0); for (var q = 0; q < prof.length - 1; q++) bstick(BR, [sx, prof[q][1], prof[q][0]], [sx, prof[q + 1][1], prof[q + 1][0]], 0.05); });
      bstick(BR, [-kw, 2.4, -1.15], [kw, 2.4, -1.15], 0.05); bstick(BR, [-kw, 2.4, -0.15], [kw, 2.4, -0.15], 0.04); bstick(BR, [-kw, 0.25, 1.15], [kw, 0.25, 1.15], 0.05); put(BR, BG(kw * 2, 0.05, 1.9), 0, 1.3, -0.2); bstick(BR, [-kw, 1.3, 0.76], [kw, 1.3, 0.76], 0.035);
      origin();
      var hl = pl(0.5, 1.5, basic({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false }), kx - 1.2, y + 1.5, kz + 1.12); hl.rotation.x = -0.5; hl.rotation.z = 0.25; hl.userData.noShadow = true;
      caseL = P.light(kx, y + 2.0, kz + 0.2, 0xffd8a0, 0.5, 4.5);
      // ケーキ（上の段）
      function cake(x, yy, z, kind) {
        M(CG(0.36, 0.36, 0.02, 12), tm(0xfff8ee), x, yy + 0.01, z);
        if (kind === 0) { M(CG(0.28, 0.3, 0.36, 12), tm(0x4a2a1c), x, yy + 0.2, z); M(CG(0.29, 0.29, 0.05, 12), tm(0x2e1810), x, yy + 0.4, z); for (var i = 0; i < 5; i++) sph(0.06, tm(0xfff4e4), x + Math.sin(i * 1.26) * 0.2, yy + 0.45, z + Math.cos(i * 1.26) * 0.2, null, 5); sph(0.09, tm(0xc8242c), x, yy + 0.5, z, null, 6); }
        else if (kind === 1) { M(CG(0.28, 0.28, 0.14, 12), tm(0xf2d8a0), x, yy + 0.09, z); M(CG(0.29, 0.29, 0.07, 12), tm(0xfff8f0), x, yy + 0.2, z); M(CG(0.28, 0.28, 0.12, 12), tm(0xf2d8a0), x, yy + 0.29, z); M(CG(0.3, 0.3, 0.07, 12), tm(0xfffaf2), x, yy + 0.38, z); for (var k = 0; k < 3; k++) { var s2 = M(new THREE.ConeGeometry(0.075, 0.15, 6), tm(0xd82c34), x + Math.sin(k * 2.1) * 0.14, yy + 0.49, z + Math.cos(k * 2.1) * 0.14); s2.rotation.x = PI; } sph(0.06, tm(0xfffaf2), x, yy + 0.46, z, null, 5); }
        else if (kind === 2) { M(CG(0.3, 0.26, 0.3, 12), tm(0xf6c8c8), x, yy + 0.17, z); M(CG(0.31, 0.31, 0.04, 12), tm(0xffe8e8), x, yy + 0.33, z); for (var q = 0; q < 6; q++) sph(0.05, tm(0xfff4f0), x + Math.sin(q * 1.05) * 0.24, yy + 0.37, z + Math.cos(q * 1.05) * 0.24, null, 5); sph(0.085, tm(0xb8202c), x + 0.05, yy + 0.42, z, null, 6); put(LAN, leafG, x - 0.06, yy + 0.42, z + 0.04, { rx: -1.2, s: 0.16, c: 0x5a8a3a }); }
        else { M(CG(0.3, 0.3, 0.3, 3), tm(0xf2d8a0), x, yy + 0.17, z); M(CG(0.31, 0.31, 0.06, 3), tm(0xfffaf2), x, yy + 0.35, z); M(CG(0.3, 0.3, 0.05, 3), tm(0xc8403c), x, yy + 0.17, z); sph(0.08, tm(0xd82c34), x, yy + 0.44, z, null, 6); }
      }
      [[-1.55, 0], [-0.55, 1], [0.45, 2], [1.4, 3]].forEach(function (c2) { cake(kx + c2[0], y + 1.33, kz - 0.15, c2[1]); });
      // クロワッサンと丸パン（下の段）
      M(BG(1.9, 0.03, 1.5), tm(0xfff4e4), kx - 1.05, y + 0.24, kz + 0.05); M(BG(1.7, 0.03, 1.5), tm(0xfff4e4), kx + 1.15, y + 0.24, kz + 0.05);
      var CRM = toon(0xffffff, { vertexColors: true });
      function croissant(x, yy, z, ry) { var g = G(null, x, yy, z, ry); for (var i = -3; i <= 3; i++) { var a = i * 0.36, r = 0.2 * (1 - Math.abs(i) * 0.2) + 0.04, m = M(grad(SG(r, 8, 6), 0xf6c468, 0xb86a28), CRM, Math.sin(a) * 0.5, r * 0.8, Math.cos(a) * 0.5 - 0.5, g); m.scale.set(1.25, 0.85, 1); m.rotation.y = a; } }
      croissant(kx - 1.55, y + 0.26, kz + 0.35, 0.3); croissant(kx - 0.7, y + 0.26, kz + 0.3, -0.2); croissant(kx - 1.15, y + 0.26, kz - 0.35, 0.1); croissant(kx - 1.1, y + 0.52, kz + 0.25, 0.5);
      for (var b = 0; b < 5; b++) { var bx2 = kx + 0.6 + (b % 3) * 0.55, bz2 = kz - 0.25 + ((b / 3) | 0) * 0.55, bm = M(grad(new THREE.SphereGeometry(0.24, 10, 5, 0, PI * 2, 0, PI / 2), 0xf8e0b0, 0xd09a50), CRM, bx2, y + 0.26, bz2); bm.scale.y = 0.75; for (var d = 0; d < 4; d++) sph(0.03, tm(0xfffaf0), bx2 + rnd(-0.1, 0.1), y + 0.43, bz2 + rnd(-0.1, 0.1), null, 4); }
      // ---- ケーキドーム（丸い端）----
      var dx = 3.75, dz = 8.6; origin(dx, y, dz); put(BR, LG([[0.02, 0], [0.5, 0], [0.52, 0.06], [0.2, 0.16], [0.1, 0.3], [0.1, 0.9], [0.18, 1.02], [0.85, 1.1], [0.88, 1.16], [0.02, 1.16]], 16), 0, 0, 0);
      put(GL, LG([[0.8, 1.17], [0.8, 1.7], [0.74, 2.0], [0.56, 2.26], [0.3, 2.42], [0.06, 2.46]], 16), 0, 0, 0); put(GL, SG(0.1, 8, 6), 0, 2.55, 0); origin();
      M(CG(0.5, 0.5, 0.26, 14), tm(0xf8e2b0), dx, y + 1.3, dz); M(CG(0.51, 0.51, 0.07, 14), tm(0xfffaf2), dx, y + 1.46, dz); for (var r2 = 0; r2 < 6; r2++) { var st = M(new THREE.ConeGeometry(0.08, 0.16, 6), tm(0xd82c34), dx + Math.sin(r2 * 1.05) * 0.32, y + 1.58, dz + Math.cos(r2 * 1.05) * 0.32); st.rotation.x = PI; } sph(0.1, tm(0xfffaf2), dx, y + 1.56, dz, null, 6);
    })();

    // =============== つりランプ（カウンターの上に3つ）===============
    var shadeT = tex(32, 64, function (c, w, h) { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e08a34'); g.addColorStop(0.35, '#ffcf80'); g.addColorStop(0.75, '#fff0bc'); g.addColorStop(1, '#ffd890'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(170,86,24,0.6)'; c.lineWidth = 1.4; for (var y = -32; y < 96; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(32, y + 32); c.moveTo(32, y); c.lineTo(0, y + 32); c.stroke(); } }, true);
    var lampM = basic({ map: rep(shadeT, 9, 1), side: THREE.DoubleSide }), lamps = [];
    (function () {
      var shade = LG([[0.3, 1.5], [0.4, 1.38], [0.6, 1.12], [0.95, 0.66], [1.22, 0.28], [1.34, 0]], 22);
      LAMPX.forEach(function (x, i) {
        var y = 11.6, z = 5.6; var m = M(shade, lampM, x, y, z); m.userData.noShadow = true; m.userData.dyn = true; lamps.push(m);
        origin(x, y, z); put(BR, LG([[0.02, 2.2], [0.1, 2.16], [0.12, 1.9], [0.3, 1.74], [0.34, 1.5], [0.28, 1.46]], 12), 0, 0, 0); put(BR, TG(1.34, 0.05, PI * 2, 24), 0, 0, 0, { rx: PI / 2 }); put(BR, TG(0.62, 0.03, PI * 2, 18), 0, 1.1, 0, { rx: PI / 2 });
        for (var k = 0; k < 12; k++) put(BR, TG(0.09, 0.022, PI * 2, 8), 0, 2.3 + k * 0.42, 0, { ry: k % 2 ? PI / 2 : 0, sy: 1.5 }); put(BR, LG([[0.5, 0], [0.44, 0.14], [0.14, 0.24], [0.02, 0.26]], 12), 0, HH - 11.6 - 0.27, 0, { rx: 0 }); origin();
        var bulb = M(SG(0.3, 10, 8), basic({ color: 0xfff6d8 }), x, y + 0.5, z); bulb.userData.noShadow = true;
        glowAt(null, x, y + 0.5, z + 0.6, 7.5, 0xffa040, 0.5); glowAt(null, x, y + 0.3, z + 0.7, 3.2, 0xffe0a0, 0.5);
      });
    })();

    // =============== 壁の灯り・額（左）===============
    (function () {
      var x = -19.0, y = 13.2, z = 0.2; origin(x, y, z);
      put(BR, LG([[0.02, 0], [0.34, 0.02], [0.3, 0.1], [0.02, 0.14]], 10), 0, -1.3, 0.1, { rx: PI / 2, sy: 1 }); bstick(BR, [0, -1.3, 0.14], [0, -1.5, 0.8], 0.05); bstick(BR, [0, -1.5, 0.8], [0, -0.95, 1.0], 0.05); put(BR, TG(0.26, 0.04, PI, 10), 0, 1.1, 0.74, { ry: PI / 2 }); bstick(BR, [0, 1.1, 0.14], [0, 1.1, 0.5], 0.04);
      put(BR, CG(0.44, 0.34, 0.14, 6), 0, -0.86, 1.0); put(BR, LG([[0.5, 0], [0.44, 0.1], [0.16, 0.4], [0.06, 0.46], [0.08, 0.56], [0.02, 0.62]], 6), 0, 0.62, 1.0); for (var a = 0; a < 6; a++) bstick(BR, [Math.sin(a * PI / 3) * 0.44, -0.8, 1.0 + Math.cos(a * PI / 3) * 0.44], [Math.sin(a * PI / 3) * 0.48, 0.62, 1.0 + Math.cos(a * PI / 3) * 0.48], 0.035); put(BR, SG(0.08, 6, 5), 0, -0.98, 1.0); origin();
      var gl = M(CG(0.43, 0.39, 1.4, 6), basic({ color: 0xffc468 }), x, y - 0.1, z + 1.0); gl.userData.noShadow = true; glowAt(null, x, y - 0.1, z + 1.5, 6.5, 0xffa040, 0.5); glowAt(null, x, y - 0.1, z + 1.5, 2.4, 0xffe0a0, 0.5);
      // 額：植物画
      var fx = -18.9, fy = 9.9; var art = tex(48, 64, function (c) { c.fillStyle = '#f0e2c8'; c.fillRect(0, 0, 48, 64); c.strokeStyle = '#8a6a48'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(24, 58); c.quadraticCurveTo(22, 36, 24, 12); c.stroke(); for (var i = 0; i < 6; i++) { var y = 50 - i * 7, s = (i % 2 ? 1 : -1); c.fillStyle = i % 3 ? '#a85a4a' : '#8a7a4a'; c.beginPath(); c.ellipse(24 + s * 6, y, 6, 2.6, s * 0.6, 0, 7); c.fill(); } c.fillStyle = '#c8503c'; c.beginPath(); c.arc(24, 11, 3.5, 0, 7); c.fill(); c.fillStyle = '#e8a060'; c.fillRect(23, 10, 2, 2); });
      pl(2.6, 3.5, basic({ map: art, color: 0xe8d8c0 }), fx, fy, 0.3).userData.noShadow = true; box(3.6, 4.5, 0.12, tm(0xe6d6b8), fx, fy, 0.14);
      origin(fx, fy, 0.3); put(BR, BG(4.0, 0.3, 0.3), 0, 2.3, 0); put(BR, BG(4.0, 0.3, 0.3), 0, -2.3, 0); put(BR, BG(0.3, 4.9, 0.3), -1.85, 0, 0); put(BR, BG(0.3, 4.9, 0.3), 1.85, 0, 0); origin();
    })();

    // =============== 腰かけ（カウンターの前）===============
    function stool(x, z, c1, c2, h) {
      var st = h || 3.9; origin(x, 0, z);
      put(BR, LG([[0.02, 0], [0.5, 0.0], [0.5, 0.1], [0.3, 0.22], [0.18, 0.5], [0.16, st - 1.6], [0.24, st - 1.45], [0.16, st - 1.3], [0.16, st - 0.9], [0.4, st - 0.7], [1.0, st - 0.62], [1.02, st - 0.5], [0.02, st - 0.5]], 16), 0, 0.5, 0);
      put(BR, TG(0.95, 0.05, PI * 2, 22), 0, 1.75, 0, { rx: PI / 2 }); for (var i = 0; i < 4; i++) { var a = i * PI / 2 + PI / 4, s = Math.sin(a), c = Math.cos(a); bstick(BR, [s * 0.18, 1.75, c * 0.18], [s * 0.95, 1.75, c * 0.95], 0.035); bstick(BR, [s * 0.3, 0.9, c * 0.3], [s * 0.75, 0.6, c * 0.75], 0.07, 8); bstick(BR, [s * 0.75, 0.6, c * 0.75], [s * 1.1, 0.16, c * 1.1], 0.06, 8); bstick(BR, [s * 1.1, 0.16, c * 1.1], [s * 1.25, 0.2, c * 1.25], 0.05, 8); put(BR, SG(0.11, 8, 6), s * 1.28, 0.12, c * 1.28); }
      for (var k = 0; k < 20; k++) put(BR, SG(0.045, 6, 5), Math.sin(k * PI / 10) * 1.14, st - 0.02, Math.cos(k * PI / 10) * 1.14);
      origin(); var cu = M(grad(LG([[0.02, 0], [1.1, 0], [1.2, 0.18], [1.2, 0.5], [1.05, 0.72], [0.6, 0.86], [0.02, 0.9]], 20), c1, c2), toon(0xffffff, { vertexColors: true }), x, st - 0.05, z); sph(0.06, tm(c2), x, st + 0.83, z, null, 6);
    }
    stool(-12.3, 12.3, 0x6c7640, 0x3a4226);

    // =============== 窓辺のソファ席（右）===============
    var candle;
    (function () {
      var GRN = toon(0xffffff, { vertexColors: true }), g1 = 0x66703c, g2 = 0x343c20;
      function gb(w, h, d, x, y, z, a, b) { return M(grad(BG(w, h, d), a || g1, b || g2), GRN, x, y, z); }
      // ソファ：土台・座面・ボタン留めの背・丸いひじ掛け
      var sx0 = 17.0, sx1 = 26.0, sz = 3.3; gb(sx1 - sx0, 1.2, 3.6, (sx0 + sx1) / 2, 1.4, sz, 0x4c5630, 0x2a3018);
      [[19.4, 4.3], [23.85, 4.3]].forEach(function (c) { var m = M(grad(new THREE.SphereGeometry(1, 14, 8), 0x7a8448, 0x424a26), GRN, c[0], 2.35, sz + 0.25); m.scale.set(c[1] / 2, 0.5, 1.55); });
      var back = M(grad(new THREE.CylinderGeometry(0.7, 0.7, sx1 - sx0, 12, 1), g1, g2), GRN, (sx0 + sx1) / 2, 4.6, 1.75); back.rotation.z = PI / 2; gb(sx1 - sx0, 2.6, 0.9, (sx0 + sx1) / 2, 3.3, 1.75, g1, g2);
      for (var r = 0; r < 2; r++) for (var c = 0; c < 9; c++) { var bx = sx0 + 0.9 + c * 1.0 + (r ? 0.5 : 0), by = 3.3 + r * 0.95; sph(0.07, tm(0x2a3018), bx, by, 2.24, null, 5); [[-0.5, 0.48], [0.5, 0.48]].forEach(function (d) { stick([bx, by, 2.22], [bx + d[0], by + d[1], 2.22], 0.025, tm(0x3a4224)).userData.noShadow = true; }); }
      var arm = M(grad(new THREE.CylinderGeometry(0.75, 0.75, 3.7, 12), g1, g2), GRN, sx0 + 0.55, 3.5, sz + 0.05); arm.rotation.x = PI / 2; gb(1.1, 2.0, 3.6, sx0 + 0.55, 2.5, sz); var rs = M(new THREE.CircleGeometry(0.62, 12), tm(0x3e4626), sx0 + 0.55, 3.5, sz + 1.91); rs.userData.noShadow = true; sph(0.09, tm(0xd8a040), sx0 + 0.55, 3.5, sz + 1.93, null, 6);
      for (var n = 0; n < 9; n++) sph(0.05, tm(0xd8a040), sx0 + 1.3 + n * 1.0, 0.95, sz + 1.82, null, 5);
      [[sx0 + 0.4, 4.8], [sx0 + 0.4, 1.8], [21.5, 4.8], [25.6, 4.8]].forEach(function (l) { M(LG([[0.12, 0], [0.2, 0.2], [0.14, 0.5], [0.26, 0.8]], 8), tm(W2), l[0], 0, l[1]); });
      // クッション
      var emb = tex(32, 32, function (c) { c.fillStyle = '#f0e4cc'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#b06a50'; for (var i = 0; i < 8; i++) { var a = i * PI / 4; c.fillRect(15 + Math.cos(a) * 7, 15 + Math.sin(a) * 7, 3, 3); c.fillRect(15 + Math.cos(a) * 3.5, 15 + Math.sin(a) * 3.5, 2, 2); } c.fillStyle = '#c89a48'; c.fillRect(14, 14, 4, 4); c.strokeStyle = '#c8a878'; c.strokeRect(2.5, 2.5, 27, 27); });
      function pillow(x, y, z, s, mat, rz, ry) { var m = M(new THREE.SphereGeometry(1, 12, 8), mat, x, y, z); m.scale.set(s, s, s * 0.36); m.rotation.set(-0.25, ry || 0, rz || 0); return m; }
      pillow(18.9, 3.65, 2.75, 1.15, toon(0xffffff, { map: emb }), 0.08, 0.1); pillow(20.5, 3.55, 2.7, 1.0, tm(0x7a2a38), -0.12, -0.15); pillow(24.9, 3.6, 2.75, 1.05, toon(0xffffff, { map: emb }), 0.1, -0.1);
      // 丸テーブル
      var tx = 19.6, tz = 8.8, th = 3.5; origin(tx, 0, tz);
      put(BR, LG([[0.02, 0.3], [0.5, 0.3], [0.36, 0.5], [0.2, 0.9], [0.16, 1.5], [0.26, 1.7], [0.16, 1.9], [0.14, th - 0.7], [0.3, th - 0.4], [1.0, th - 0.3], [1.0, th - 0.22], [0.02, th - 0.22]], 16), 0, 0, 0);
      for (var i = 0; i < 3; i++) { var a = i * PI * 2 / 3 + 0.5, s = Math.sin(a), c2 = Math.cos(a); bstick(BR, [s * 0.3, 0.75, c2 * 0.3], [s * 1.0, 0.45, c2 * 1.0], 0.09, 8); bstick(BR, [s * 1.0, 0.45, c2 * 1.0], [s * 1.5, 0.12, c2 * 1.5], 0.075, 8); put(BR, SG(0.12, 8, 6), s * 1.55, 0.1, c2 * 1.55); }
      put(BR, TG(2.08, 0.07, PI * 2, 30), 0, th - 0.1, 0, { rx: PI / 2 }); origin();
      M(CG(2.05, 2.0, 0.22, 30), wood(W3, 1, 1), tx, th - 0.1, tz);
      var ttT = tex(64, 64, function (c) { var g = c.createRadialGradient(40, 26, 2, 32, 32, 34); g.addColorStop(0, '#ffdc9a'); g.addColorStop(0.35, '#c88a4c'); g.addColorStop(1, '#7a4a2c'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, true); var tt = M(new THREE.CircleGeometry(2.0, 30), basic({ map: ttT }), tx, th + 0.02, tz); tt.rotation.x = -PI / 2; tt.userData.noShadow = true;
      // ろうそくのグラスと、赤い実の一輪ざし
      origin(tx + 0.5, th, tz + 0.2); put(BR, CG(0.3, 0.34, 0.08, 12), 0, 0.04, 0); put(GL, LG([[0.26, 0.08], [0.34, 0.3], [0.34, 0.6], [0.28, 0.76]], 12), 0, 0, 0); origin();
      candle = M(CG(0.26, 0.26, 0.56, 12), basic({ color: 0xffc060 }), tx + 0.5, th + 0.4, tz + 0.2); candle.userData.noShadow = true; candle.userData.dyn = true; glowAt(null, tx + 0.5, th + 0.5, tz + 0.5, 3.6, 0xffa040, 0.55); P.light(tx + 0.5, th + 0.9, tz + 0.2, 0xffb060, 0.4, 7);
      origin(tx - 0.7, th, tz - 0.3); put(GL, LG([[0.02, 0], [0.2, 0.02], [0.24, 0.3], [0.12, 0.6], [0.1, 0.9], [0.15, 1.0]], 10), 0, 0, 0); origin();
      [[-0.3, 1.9, 0.1], [0.25, 2.2, -0.1], [0.5, 1.7, 0.2], [-0.5, 1.5, -0.2]].forEach(function (b) { stick([tx - 0.7, th + 0.2, tz - 0.3], [tx - 0.7 + b[0], th + b[1], tz - 0.3 + b[2]], 0.02, tm(0x5a3a28)).userData.noShadow = true; for (var i = 0; i < 7; i++) sph(0.07, tm(0xb82a34), tx - 0.7 + b[0] * (0.6 + i * 0.06) + rnd(-0.1, 0.1), th + 0.2 + (b[1] - 0.2) * (0.6 + i * 0.06) + rnd(-0.08, 0.08), tz - 0.3 + b[2] + rnd(-0.1, 0.1), null, 5); });
      // 丸い敷物
      var rr = tex(96, 96, function (c) { c.clearRect(0, 0, 96, 96); [[47, '#c8b098'], [44, '#7a3040'], [40, '#e0ccb0'], [37, '#a85a5a'], [28, '#e6d6bc'], [24, '#8a3a48'], [12, '#e0ccb0']].forEach(function (r) { c.fillStyle = r[1]; c.beginPath(); c.arc(48, 48, r[0], 0, 7); c.fill(); }); c.fillStyle = '#7a3040'; for (var i = 0; i < 16; i++) { var a = i * PI / 8; c.fillRect(47 + Math.cos(a) * 32, 47 + Math.sin(a) * 32, 3, 3); c.fillRect(47.5 + Math.cos(a + 0.2) * 18, 47.5 + Math.sin(a + 0.2) * 18, 2, 2); } });
      var rg = M(new THREE.CircleGeometry(4.4, 32), toon(0xffffff, { map: rr, alphaTest: 0.5 }), tx - 0.2, 0.03, tz + 0.3); rg.rotation.x = -PI / 2; rg.userData.flat = true;
      // 布ばりの丸い腰かけ（えんじ・緑）
      function pouf(x, z, c1, c2) { M(grad(LG([[0.02, 0], [1.3, 0], [1.42, 0.25], [1.42, 0.7], [1.2, 0.98], [0.02, 1.06]], 20), c1, c2), GRN, x, 1.15, z); M(CG(1.36, 1.3, 0.34, 20), wood(W2, 2, 1), x, 0.98, z); origin(x, 0, z); for (var k = 0; k < 22; k++) put(BR, SG(0.05, 6, 5), Math.sin(k * PI / 11) * 1.4, 1.2, Math.cos(k * PI / 11) * 1.4); for (var i = 0; i < 4; i++) { var a = i * PI / 2 + PI / 4; put(BR, LG([[0.07, 0], [0.12, 0.08], [0.08, 0.3], [0.16, 0.6], [0.12, 0.82]], 8), Math.sin(a) * 1.0, 0, Math.cos(a) * 1.0); } origin(); }
      pouf(16.2, 10.6, 0x8a3040, 0x48141e); pouf(25.4, 11.4, 0x6c7640, 0x3a4226);
      // つりランプ（ステンドグラス風のかさ）
      var stT = tex(64, 32, function (c, w, h) { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e89a40'); g.addColorStop(0.6, '#ffe0a0'); g.addColorStop(1, '#ffc468'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(90,50,20,0.75)'; for (var x = 0; x < w; x += 8) c.fillRect(x, 0, 1, h); c.fillRect(0, h - 7, w, 1); c.fillRect(0, 9, w, 1); c.fillStyle = 'rgba(255,150,70,0.5)'; for (var k = 0; k < 8; k++) if (k % 2) c.fillRect(k * 8 + 1, h - 6, 7, 6); }, true);
      var lx = 20.4, ly = 11.4, lz = 8.6, sm = M(LG([[0.5, 1.0], [1.2, 0.62], [2.15, 0.12], [2.12, -0.2]], 16), basic({ map: rep(stT, 2, 1), side: THREE.DoubleSide }), lx, ly, lz); sm.userData.noShadow = true; sm.userData.dyn = true; lamps.push(sm);
      origin(lx, ly, lz); put(BR, LG([[0.02, 1.5], [0.14, 1.44], [0.2, 1.2], [0.52, 1.02], [0.5, 0.96]], 12), 0, 0, 0); put(BR, TG(2.13, 0.045, PI * 2, 16), 0, -0.2, 0, { rx: PI / 2 }); bstick(BR, [0, 1.4, 0], [0, HH - ly, 0], 0.045); put(BR, CG(0.14, 0.4, 0.2, 10), 0, HH - ly - 0.1, 0); origin();
      M(SG(0.3, 10, 8), basic({ color: 0xfff6d8 }), lx, ly + 0.3, lz).userData.noShadow = true; glowAt(null, lx, ly + 0.2, lz + 0.8, 8, 0xffa040, 0.45); glowAt(null, lx, ly + 0.1, lz + 0.9, 3, 0xffe0a0, 0.45);
    })();

    // =============== 大きなじゅうたん（手前）===============
    (function () {
      var t = tex(512, 192, function (c, w, h) {
        c.fillStyle = '#d8c4a4'; c.fillRect(0, 0, w, h); c.fillStyle = '#6a2030'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#dcc8a8'; c.fillRect(20, 20, w - 40, h - 40); c.fillStyle = '#7a2a3a'; c.fillRect(26, 26, w - 52, h - 52);
        function motif(x, y, s, a, b) { c.fillStyle = a; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.7, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.7, y); c.fill(); c.fillStyle = b; c.fillRect(x - s * 0.22, y - s * 0.22, s * 0.44, s * 0.44); c.fillRect(x - 1, y - s * 1.5, 2, s * 0.4); c.fillRect(x - 1, y + s * 1.1, 2, s * 0.4); c.fillRect(x - s * 1.3, y - 1, s * 0.4, 2); c.fillRect(x + s * 0.9, y - 1, s * 0.4, 2); }
        for (var x = 14; x < w; x += 16) { motif(x, 14, 3.4, '#d8c4a4', '#a85a5a'); motif(x, h - 14, 3.4, '#d8c4a4', '#a85a5a'); } for (var y = 30; y < h - 20; y += 16) { motif(14, y, 3.4, '#d8c4a4', '#a85a5a'); motif(w - 14, y, 3.4, '#d8c4a4', '#a85a5a'); }
        for (var gy = 46; gy < h - 30; gy += 25) for (var gx = 52 + ((gy / 25 | 0) % 2) * 18; gx < w - 40; gx += 36) motif(gx, gy, 7, '#a04a56', '#e0ccb0');
        c.fillStyle = '#e2d0b2'; c.beginPath(); c.ellipse(w / 2, h / 2, 76, 46, 0, 0, 7); c.fill(); c.fillStyle = '#7a2a3a'; c.beginPath(); c.ellipse(w / 2, h / 2, 68, 40, 0, 0, 7); c.fill(); c.fillStyle = '#c89a8a'; c.beginPath(); c.ellipse(w / 2, h / 2, 46, 26, 0, 0, 7); c.fill(); c.fillStyle = '#6a2030'; c.beginPath(); c.ellipse(w / 2, h / 2, 30, 16, 0, 0, 7); c.fill();
        for (var i = 0; i < 12; i++) { var a = i * PI / 6; motif(w / 2 + Math.cos(a) * 57, h / 2 + Math.sin(a) * 33, 4, '#e2d0b2', '#a85a5a'); } motif(w / 2, h / 2, 9, '#e2d0b2', '#a04a56');
        [[70, 50], [w - 70, 50], [70, h - 50], [w - 70, h - 50]].forEach(function (q) { c.fillStyle = '#dcc8a8'; c.beginPath(); c.arc(q[0], q[1], 16, 0, 7); c.fill(); c.fillStyle = '#7a2a3a'; c.beginPath(); c.arc(q[0], q[1], 12, 0, 7); c.fill(); motif(q[0], q[1], 6, '#e2d0b2', '#a85a5a'); });
      });
      var rug = flat(27, 10.2, toon(0xe6d6cc, { map: t }), 1.5, 0.03, 19.6);
      for (var f = 0; f < 52; f++) { [-12.2, 15.2].forEach(function (x) { box(0.5, 0.03, 0.07, tm(0xd8c4a4), x + (x < 0 ? -0.2 : 0.2), 0.035, 14.7 + f * 0.19); }); }
    })();

    // =============== 手前の観葉植物（画面の両すみ）===============
    var bigPlants = [];
    (function () {
      var bl = new THREE.PlaneGeometry(1, 1, 1, 5), p = bl.attributes.position; for (var i = 0; i < p.count; i++) { var v = p.getY(i) + 0.5; p.setZ(i, -v * v * 0.35); p.setY(i, v); } bl.computeVertexNormals();
      var LM = toon(0xffffff, { map: lanceT, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true });
      function plant(x, z, n, s, hgt) {
        M(LG([[0.02, 0], [0.9, 0], [1.2, 0.3], [1.5, 2.0], [1.62, 2.1], [1.5, 2.2], [0.02, 2.15]], 14), tm(0x5a3a30), x, 0, z); origin(x, 0, z); put(BR, TG(1.56, 0.06, PI * 2, 18), 0, 1.9, 0, { rx: PI / 2 }); origin();
        var g = G(null, x, 2.1, z); g.userData.dyn = true;
        for (var i = 0; i < n; i++) { var a = i / n * PI * 2 + rnd(-0.2, 0.2), tilt = rnd(0.25, 1.0), len = rnd(3.2, 5.2) * s, st = rnd(0.5, hgt), sg = G(g, 0, 0, 0, a); stick([0, 0, 0], [0, st, 0.3], 0.06, tm(0x4a5a30), sg).userData.noShadow = true; var lf = new THREE.Mesh(grad(bl.clone(), [0x5e7038, 0x7a8a40, 0x46582c][i % 3], 0x26341c, 0, 1), LM); lf.scale.set(len * 0.42, len, len); lf.position.set(0, st, 0.3); lf.rotation.x = tilt; sg.add(lf); }
        bigPlants.push({ g: g, ph: rnd(0, 6) });
      }
      plant(-6.4, 41.5, 20, 1.5, 8.0); plant(13.2, 41.5, 18, 1.25, 5.6); plant(-19.4, 3.2, 9, 0.5, 2.2);
    })();

    // ---- ただよう光のつぶ ----
    var motes, MN = 46;
    (function () { var pos = new Float32Array(MN * 3); for (var i = 0; i < MN; i++) { pos[i * 3] = rnd(-18, 24); pos[i * 3 + 1] = rnd(1, 15); pos[i * 3 + 2] = rnd(3, 20); } var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffd8a0, size: 1, sizeAttenuation: false, transparent: true, opacity: 0.5, depthWrite: false })); scene.add(motes); })();

    // ---- まとめと影 ----
    buildBatches();
    scene.traverse(function (o) {
      if (!o.isMesh || !o.material || !o.material.isMeshToonMaterial || o.userData.noShadow) return;
      if (o.material.transparent || o.material.alphaTest > 0) return;
      o.receiveShadow = true; o.castShadow = !o.userData.flat;
    });
    HK.mergeStatic(scene);

    // ---- 夕方と夜の切り替え ----
    var night = false, mix = 0, shown = -1, cA = new THREE.Color(0xffffff), cB = new THREE.Color(0x34406e);
    function applyMode(t) {
      skyM.color.copy(cA).lerp(cB, t); sunM.opacity = 0.42 * (1 - t); doorL.intensity = 0.5 * (1 - t) + 0.14 * t; doorL.color.setHex(t > 0.5 ? 0x7088d0 : 0xff9a80);
      hemi.intensity = 0.36 - 0.08 * t; key.intensity = 0.36 - 0.08 * t; scene.background.setHex(t > 0.5 ? 0x100c14 : 0x1a100e);
    }
    function update(dt, T) {
      var tgt = night ? 1 : 0; if (mix !== tgt) { mix += (tgt > mix ? 1 : -1) * dt / 1.4; mix = Math.max(0, Math.min(1, mix)); } if (mix !== shown) { shown = mix; applyMode(mix * mix * (3 - 2 * mix)); }
      var fl = 1 + Math.sin(T * 9.1) * 0.02 + Math.sin(T * 5.3) * 0.02, boost = 1 + mix * 0.25;
      for (var i = 0; i < lampL.length; i++) lampL[i].intensity = 0.62 * fl * boost; sofaL.intensity = 0.5 * fl * boost; sconceL.intensity = 0.42 * (1 + Math.sin(T * 7.7) * 0.05) * boost;
      for (var h = 0; h < halos.length; h++) halos[h].sp.material.opacity = halos[h].op * (0.9 + Math.sin(T * 2.3 + halos[h].ph) * 0.08) * (1 + mix * 0.2);
      candle.scale.y = 1 + Math.sin(T * 11) * 0.03;
      gaugeHand.rotation.z = -0.9 + Math.sin(T * 0.7) * 0.25 + Math.sin(T * 6) * 0.02;
      for (var s = 0; s < steam.length; s++) { var k = steam[s], u = (T * 0.22 + k.ph) % 1; k.sp.position.set(k.x + Math.sin(u * 5 + k.ph * 6) * 0.2, k.y + u * 2.6, k.z); k.sp.scale.setScalar(0.5 + u * 1.3); k.sp.material.opacity = 0.2 * Math.sin(u * PI); }
      for (var b = 0; b < bigPlants.length; b++) bigPlants[b].g.rotation.z = Math.sin(T * 0.6 + bigPlants[b].ph) * 0.015;
      var pp = motes.geometry.attributes.position; for (var m = 0; m < MN; m++) { var y = pp.getY(m) + dt * 0.1; if (y > 15.5) y = 1; pp.setY(m, y); pp.setX(m, pp.getX(m) + Math.sin(T * 0.3 + m) * dt * 0.08); } pp.needsUpdate = true;
    }
    return {
      update: update,
      toggle: function () { night = !night; return night; },
      toggleLabel: function () { return night ? '夕方にする' : '夜にする'; },
      view: { theta: 0.0, phi: 1.485, r: 52, target: [2.6, 7.6, 6], fov: 30, fovTall: 52, minR: 8, maxR: 90, maxPhi: 1.55, sway: 0.16, pix: 3, bg: '#1a100e', ao: 0.45 }
    };
  }
});
