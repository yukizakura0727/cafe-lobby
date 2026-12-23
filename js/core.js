// 共通の土台：描画、ドット絵化、カメラ操作、アルバム画面
(function () {
  'use strict';
  var HK = window.HK = { defs: [] };
  HK.register = function (def) { HK.defs.push(def); };

  HK.start = function () {
    var canvas = document.getElementById('c');
    var renderer;
    try {
      if (!window.THREE) throw new Error('no three');
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false });
    } catch (e) {
      document.getElementById('err').style.display = 'flex';
      document.body.classList.remove('album');
      return;
    }
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    var camera = new THREE.PerspectiveCamera(34, 1, 0.5, 600);
    var UP = new THREE.Vector3(0, 1, 0);

    var gradMap = new THREE.DataTexture(new Uint8Array([70, 140, 205, 245]), 4, 1, THREE.LuminanceFormat);
    gradMap.minFilter = gradMap.magFilter = THREE.NearestFilter; gradMap.needsUpdate = true;
    var haloTex = (function () {
      var cv = document.createElement('canvas'); cv.width = cv.height = 64;
      var g = cv.getContext('2d');
      var gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(cv);
    })();

    // 各シーンが使う道具箱
    function makeKit(scene) {
      var K = { scene: scene, UP: UP };
      K.toon = function (color, extra) {
        var o = { color: color, gradientMap: gradMap };
        if (extra) for (var k in extra) o[k] = extra[k];
        return new THREE.MeshToonMaterial(o);
      };
      K.glow = function (color, extra) {
        var o = { color: color };
        if (extra) for (var k in extra) o[k] = extra[k];
        return new THREE.MeshBasicMaterial(o);
      };
      K.box = function (w, h, d, mat, x, y, z, parent) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x || 0, y || 0, z || 0);
        (parent || scene).add(m);
        return m;
      };
      K.rnd = function (a, b) { return a + Math.random() * (b - a); };
      K.mixc = function (a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t); };
      K.grad = function (geo, top, bot, y0, y1, offY, sclY) {
        var p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3);
        var ct = new THREE.Color(top), cb = new THREE.Color(bot), c = new THREE.Color();
        if (y0 === undefined) { geo.computeBoundingBox(); y0 = geo.boundingBox.min.y; y1 = geo.boundingBox.max.y; }
        for (var i = 0; i < n; i++) {
          var y = (offY || 0) + p.getY(i) * (sclY || 1);
          var t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
          c.copy(cb).lerp(ct, t);
          col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        return geo;
      };
      K.toonV = function () { return K.toon(0xffffff, { vertexColors: true }); };
      K.halo = function (parent, x, y, z, size, color, op) {
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: color, opacity: op, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        sp.position.set(x, y, z); sp.scale.set(size, size, 1);
        parent.add(sp);
        return sp;
      };
      // 2点をつなぐ棒
      K.stick = function (a, b, r, mat, parent, r2) {
        var va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
        var d = new THREE.Vector3().subVectors(vb, va), len = d.length();
        var m = new THREE.Mesh(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, len, 8), mat);
        m.position.copy(va).addScaledVector(d, 0.5);
        m.quaternion.setFromUnitVectors(UP, d.normalize());
        (parent || scene).add(m);
        return m;
      };
      K.tex = function (w, h, draw, smooth) {
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        draw(cv.getContext('2d'), w, h);
        var t = new THREE.CanvasTexture(cv);
        if (!smooth) { t.magFilter = t.minFilter = THREE.NearestFilter; }
        return t;
      };
      return K;
    }

    // ドット絵に変える仕上げ
    var rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    var canDepth = renderer.capabilities.isWebGL2 || !!renderer.extensions.get('WEBGL_depth_texture');
    if (canDepth) { rt.depthTexture = new THREE.DepthTexture(4, 4); rt.depthTexture.type = THREE.UnsignedIntType; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter; }   // 奥行きは24ビット（16ビットだと近い面どうしがちらつく）
    var postScene = new THREE.Scene();
    var postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var postMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: rt.texture }, tDepth: { value: canDepth ? rt.depthTexture : null }, res: { value: new THREE.Vector2(4, 4) }, levels: { value: 112 }, outline: { value: 0 }, nf: { value: new THREE.Vector2(0.5, 600) }, dith: { value: 0 }, ao: { value: 0 }, outFar: { value: new THREE.Vector2(40, 170) }, outCol: { value: new THREE.Vector3(0.30, 0.20, 0.22) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: [
        'uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec2 res; uniform float levels; uniform float outline; uniform vec2 nf; uniform float dith; uniform float ao; uniform vec2 outFar; uniform vec3 outCol;',
        'float b2(vec2 p){ vec2 q = mod(p, 2.0); return q.x*2.0 + q.y*3.0 - q.x*q.y*4.0; }',
        'float lin(vec2 p){ float d = texture2D(tDepth, (p+0.5)/res).x; float z = d*2.0-1.0; return 2.0*nf.x*nf.y/(nf.y+nf.x - z*(nf.y-nf.x)); }',
        'varying vec2 vUv;',
        'void main(){',
        '  vec2 px = floor(vUv*res);',
        '  vec3 c = texture2D(tDiffuse, (px+0.5)/res).rgb;',
        '  float l = dot(c, vec3(0.3,0.59,0.11));',
        '  c = mix(vec3(l), c, 1.07);',
        '  if (ao > 0.0) {',   // すき間の暗がり：となりの画素が手前にあるほど暗くする（空は除く）
        '    float d0 = lin(px); float s = 0.0;',
        '    s += clamp((d0 - lin(px+vec2(2.0,0.0)))/d0*12.0, 0.0, 1.0); s += clamp((d0 - lin(px-vec2(2.0,0.0)))/d0*12.0, 0.0, 1.0);',
        '    s += clamp((d0 - lin(px+vec2(0.0,2.0)))/d0*12.0, 0.0, 1.0); s += clamp((d0 - lin(px-vec2(0.0,2.0)))/d0*12.0, 0.0, 1.0);',
        '    s *= 1.0 - step(nf.y*0.97, d0);',
        '    c *= mix(vec3(1.0), vec3(0.70,0.64,0.82), min(1.0, s*0.5)*ao);',
        '  }',
        '  if (outline > 0.0) {',
        '    float dc = lin(px);',
        '    float dn = max(max(lin(px+vec2(1.0,0.0)), lin(px-vec2(1.0,0.0))), max(lin(px+vec2(0.0,1.0)), lin(px-vec2(0.0,1.0))));',
        '    float e = smoothstep(0.035, 0.09, (dn-dc)/dc);',
        '    e *= 1.0 - smoothstep(outFar.x, outFar.y, dc);',
        '    c = mix(c, c*outCol, e*outline);',
        '  }',
        '  float bay = (4.0*b2(px) + b2(floor(px*0.5)))/16.0;',
        '  c = floor(c*levels + 0.5 + (bay - 0.47)*dith)/levels;',
        '  gl_FragColor = vec4(clamp(c,0.0,1.0), 1.0);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false
    });
    postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

    var PIX = [
      { name: '大', lines: 180, levels: 88 },
      { name: '中', lines: 260, levels: 112 },
      { name: '小', lines: 360, levels: 144 },
      { name: '極小', lines: 560, levels: 176 },
      { name: 'なめらか', lines: 0, levels: 255 }
    ];
    var pixIdx = 1, cur = null;
    function setSize(w, h) {
      renderer.setSize(w, h, false);
      var P = PIX[pixIdx];
      var s = P.lines ? Math.max(1, Math.round(h / P.lines)) : 1;
      var rw = Math.max(2, Math.ceil(w / s)), rh = Math.max(2, Math.ceil(h / s));
      rt.setSize(rw, rh); HK.rtH = rh;
      postMat.uniforms.res.value.set(rw, rh);
      var vv = cur ? cur.view : {};
      postMat.uniforms.levels.value = vv.levels || P.levels; postMat.uniforms.dith.value = vv.dither || 0; postMat.uniforms.ao.value = canDepth ? (vv.ao || 0) : 0;
      if (vv.outFar) postMat.uniforms.outFar.value.set(vv.outFar[0], vv.outFar[1]); else postMat.uniforms.outFar.value.set(40, 170);
      if (vv.outCol) postMat.uniforms.outCol.value.set(vv.outCol[0], vv.outCol[1], vv.outCol[2]); else postMat.uniforms.outCol.value.set(0.30, 0.20, 0.22);
      postMat.uniforms.outline.value = (canDepth && cur && cur.view.outline) ? cur.view.outline : 0;
      postMat.uniforms.nf.value.set(camera.near, camera.far);
      camera.aspect = w / h;
      var v = cur ? cur.view : {};
      camera.fov = w < h ? (v.fovTall || 48) : (v.fov || 34);
      camera.updateProjectionMatrix();
    }
    function resize() { setSize(window.innerWidth, window.innerHeight); }
    window.addEventListener('resize', resize);
    function draw() {
      renderer.setRenderTarget(rt);
      renderer.render(cur.scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
    }

    // カメラ
    var orb = { theta: 0, phi: 1, r: 40, target: new THREE.Vector3() };
    var autoRot = true, ride = false, idle = 9, swayDir = 1, first = true;
    var camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
    function orbitPos(out) {
      out.set(
        orb.target.x + orb.r * Math.sin(orb.phi) * Math.sin(orb.theta),
        orb.target.y + orb.r * Math.cos(orb.phi),
        orb.target.z + orb.r * Math.sin(orb.phi) * Math.cos(orb.theta));
    }
    function loadView(S) {
      var v = S.view;
      orb.theta = v.theta; orb.phi = v.phi; orb.r = v.r;
      orb.target.set(v.target[0], v.target[1], v.target[2]);
      first = true; swayDir = 1;
    }
    var pointers = {}, pinch = 0;
    function rLimit(r) { var v = cur.view; return Math.min(v.maxR || 70, Math.max(v.minR || 14, r)); }
    canvas.addEventListener('pointerdown', function (e) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      canvas.classList.add('drag');
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = pointers[e.pointerId]; if (!p || !cur) return;
      var ids = Object.keys(pointers);
      if (ids.length === 1) {
        orb.theta -= (e.clientX - p.x) * 0.006;
        orb.phi = Math.min((cur && cur.view.maxPhi) || 1.5, Math.max(0.3, orb.phi - (e.clientY - p.y) * 0.005));
      }
      p.x = e.clientX; p.y = e.clientY;
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) orb.r = rLimit(orb.r * pinch / d);
        pinch = d;
      }
      idle = 0;
    });
    function up(e) { delete pointers[e.pointerId]; pinch = 0; if (!Object.keys(pointers).length) canvas.classList.remove('drag'); }
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault(); if (!cur) return;
      orb.r = rLimit(orb.r * (e.deltaY > 0 ? 1.08 : 0.92));
      idle = 0;
    }, { passive: false });

    // シーンを組み立てる
    // 景色は「開いたときだけ」組み立て、離れたら片づける（全部を同時に持つとスマホでメモリが足りず画面が白くなる）
    function buildScene(def) { var scene = new THREE.Scene(); var S = def.build(makeKit(scene)); S.scene = scene; S.def = def; return S; }
    function disposeScene(S) {
      if (!S || !S.scene) return;
      try {
        S.scene.traverse(function (o) {
          if (o.geometry && o.geometry.dispose) o.geometry.dispose();
          var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
          for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (!m || m._hkGone) continue; m._hkGone = true; for (var k in m) { var v = m[k]; if (v && v.isTexture && v.dispose) v.dispose(); } if (m.dispose) m.dispose(); }
          if (o.isLight && o.shadow && o.shadow.map && o.shadow.map.dispose) { o.shadow.map.dispose(); o.shadow.map = null; }
        });
        if (renderer.renderLists && renderer.renderLists.dispose) renderer.renderLists.dispose();
      } catch (e) {}
      S.scene = null;
    }
    HK._try = function (def) { var S = buildScene(def); for (var i = 0; i < 51; i++) S.update(0.05, i * 0.05, camera); if (S.toggle) { S.toggle(); S.toggleLabel(); for (var j = 0; j < 30; j++) S.update(0.05, 3 + j * 0.05, camera); } disposeScene(S); };
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); var el = document.getElementById('err'); if (el) el.style.display = 'flex'; });
    var busy = false;

    // ボタン
    var bPix = document.getElementById('bPix'), bRot = document.getElementById('bRot'), bRide = document.getElementById('bRide');
    bPix.onclick = function () { pixIdx = (pixIdx + 1) % PIX.length; bPix.textContent = 'ドットの大きさ：' + PIX[pixIdx].name; resize(); };
    bRot.onclick = function () { autoRot = !autoRot; bRot.textContent = '自動で回す：' + (autoRot ? 'ON' : 'OFF'); bRot.classList.toggle('on', autoRot); };
    function setRide(v) { ride = v; bRide.textContent = ride ? '外からながめる' : '汽車に乗る'; bRide.classList.toggle('on', ride); }
    bRide.onclick = function () { setRide(!ride); };
    var bMode = document.getElementById('bMode');
    bMode.onclick = function () { if (cur && cur.toggle) { cur.toggle(); bMode.textContent = cur.toggleLabel(); resize(); } };
    function toggleUI() { document.body.classList.toggle('hidden'); }
    document.getElementById('bHide').onclick = toggleUI;
    document.getElementById('show').onclick = toggleUI;
    window.addEventListener('keydown', function (e) { if (e.key === 'h' || e.key === 'H') toggleUI(); });
    function openDef(def) {
      busy = true; var old = cur; cur = null; disposeScene(old);
      var S; try { S = buildScene(def); } catch (e) { busy = false; if (window.console) console.error(e); return; }
      openScene(S); busy = false;
    }
    function openScene(S) {
      cur = S; setRide(false); loadView(S);
      pixIdx = S.view.pix === undefined ? 1 : S.view.pix; bPix.textContent = 'ドットの大きさ：' + PIX[pixIdx].name;
      bRide.style.display = S.ride ? '' : 'none';
      bMode.style.display = S.toggle ? '' : 'none'; if (S.toggle) bMode.textContent = S.toggleLabel();
      document.getElementById('tName').textContent = S.def.title;
      document.body.style.background = S.view.bg || '#000';
      document.body.classList.remove('album', 'hidden');
      idle = 9; resize();
    }
    document.getElementById('bAlbum').onclick = function () { document.body.classList.add('album'); document.body.style.background = '#07081a'; var old = cur; cur = null; disposeScene(old); };

    // アルバムのサムネイルを作る
    var grid = document.getElementById('grid');
    // カードは先に全部並べ、サムネは1枚ずつ順番に作る（作った絵は端末に覚えておき、次回からは作り直さない）
    var thumbQ = [], imgs = {};
    function tKey(def) { return 'hkThumb2:' + def.id + ':' + String(def.build).length; }
    HK.defs.forEach(function (def) {
      var card = document.createElement('button');
      card.className = 'card';
      var img = document.createElement('img');
      img.alt = def.title; imgs[def.id] = img;
      var saved = null; try { saved = window.localStorage.getItem(tKey(def)); } catch (e) {}
      if (saved) img.src = saved; else thumbQ.push(def);
      var d = document.createElement('div');
      var b = document.createElement('b'); b.textContent = def.title;
      var sp = document.createElement('span'); sp.textContent = def.sub || '';
      d.appendChild(b); d.appendChild(sp);
      card.appendChild(img); card.appendChild(d);
      card.onclick = function () { openDef(def); };
      grid.appendChild(card);
    });
    function makeThumb(def) {
      var S = buildScene(def), url = '';
      cur = S; loadView(S);
      pixIdx = S.view.pix === undefined ? 1 : Math.min(2, S.view.pix);
      setSize(640, 400);
      for (var i = 0; i < 50; i++) S.update(0.05, i * 0.05, camera);
      orbitPos(camera.position); camera.lookAt(orb.target);
      S.update(0.001, 2.5, camera);
      if (S.follow) S.follow(camera);
      draw();
      try { url = canvas.toDataURL('image/jpeg', 0.85); } catch (e) {}
      cur = null; disposeScene(S); pixIdx = 1; resize();
      return url;
    }
    function pump() {
      if (!thumbQ.length) return;
      if (busy || cur || !document.body.classList.contains('album')) { setTimeout(pump, 500); return; }
      var def = thumbQ.shift(), url = '';
      try { url = makeThumb(def); } catch (e) { cur = null; }
      if (url && url.length > 2000) { imgs[def.id].src = url; try { window.localStorage.setItem(tKey(def), url); } catch (e) {} }
      setTimeout(pump, 120);
    }
    setTimeout(pump, 60);
    pixIdx = 1; cur = null; resize();

    // 毎フレーム
    var clock = new THREE.Clock(), T = 0;
    function tick() {
      requestAnimationFrame(tick);
      var dt = Math.min(clock.getDelta(), 0.05);
      if (document.body.classList.contains('album') || !cur) return;
      T += dt; idle += dt;
      cur.update(dt, T, camera);
      if (ride && cur.ride) {
        cur.ride(wantPos, wantLook);
      } else {
        if (autoRot && idle > 1.5) {
          var v = cur.view;
          if (v.sway) {
            orb.theta += dt * 0.04 * swayDir;
            if (orb.theta > v.theta + v.sway) swayDir = -1;
            if (orb.theta < v.theta - v.sway) swayDir = 1;
          } else {
            orb.theta += dt * 0.045;
          }
        }
        orbitPos(wantPos); wantLook.copy(orb.target);
      }
      var kx = first ? 1 : 1 - Math.pow(0.0015, dt);
      first = false;
      camPos.lerp(wantPos, kx); camLook.lerp(wantLook, kx);
      camera.position.copy(camPos); camera.lookAt(camLook);
      if (cur.follow) cur.follow(camera);
      draw();
    }
    tick();
  };
})();

// ---- 軽量化：動かない部品を「同じ素材ごと」に1つの形へまとめ、描く回数を減らす ----
// 失敗したら何も変えずに元のまま表示する。userData.dyn の付いた物とその中身（旗・舟・風車など）は対象外。
HK.mergeStatic = function (scene, skipImages) {
  try {
    if (!scene || !scene.updateMatrixWorld) return 0;
    scene.updateMatrixWorld(true);
    var groups = {}, order = [], imgs = [], list = [], n3 = new THREE.Matrix3(), i, k;
    function imgId(im) { var q = imgs.indexOf(im); if (q < 0) { imgs.push(im); q = imgs.length - 1; } return q; }
    function isDyn(o) { for (var q = o; q; q = q.parent) if (q.userData && q.userData.dyn) return true; return false; }
    scene.traverse(function (o) { list.push(o); });
    for (i = 0; i < list.length; i++) {
      var o = list[i], m = o.material, g = o.geometry;
      if (o.isMesh !== true || !m || m.isMeshToonMaterial !== true || m.transparent || o.visible === false || o.renderOrder) continue;
      if (!g || !g.attributes || !g.attributes.position || !(g.attributes.position.array instanceof Float32Array)) continue;
      if (!g.attributes.normal || !g.attributes.uv || (o.children && o.children.length) || isDyn(o)) continue;
      if (m.emissiveMap || m.alphaMap || m.normalMap) continue;
      var map = m.map;
      if (map && ((skipImages && skipImages.indexOf(map.image) >= 0) || map.rotation)) continue;
      var key = [m.color.getHex(), m.emissive.getHex(), m.vertexColors ? 1 : 0, m.side, m.alphaTest, map ? imgId(map.image) : -1, map ? map.magFilter : 0, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0].join('|');
      if (!groups[key]) { groups[key] = { items: [], mat: m }; order.push(key); }
      groups[key].items.push(o);
    }
    var made = [];
    for (k = 0; k < order.length; k++) {
      var G = groups[order[k]]; if (G.items.length < 2) continue;
      var cnt = 0; for (i = 0; i < G.items.length; i++) { var gg = G.items[i].geometry; cnt += gg.index ? gg.index.count : gg.attributes.position.count; }
      var vc = !!G.mat.vertexColors, pos = new Float32Array(cnt * 3), nor = new Float32Array(cnt * 3), uv = new Float32Array(cnt * 2), col = vc ? new Float32Array(cnt * 3) : null, w = 0;
      for (i = 0; i < G.items.length; i++) {
        var ob = G.items[i], ge = ob.geometry, e = ob.matrixWorld.elements, ne = n3.getNormalMatrix(ob.matrixWorld).elements;
        var Pa = ge.attributes.position.array, Na = ge.attributes.normal.array, Ua = ge.attributes.uv.array, Ca = ge.attributes.color ? ge.attributes.color.array : null, idx = ge.index ? ge.index.array : null;
        var mp = ob.material.map, rx = mp ? mp.repeat.x : 1, ry = mp ? mp.repeat.y : 1, ox = mp ? mp.offset.x : 0, oy = mp ? mp.offset.y : 0, nv = idx ? idx.length : Pa.length / 3;
        for (var q = 0; q < nv; q++, w++) {
          var a = idx ? idx[q] : q, x = Pa[a * 3], y = Pa[a * 3 + 1], z = Pa[a * 3 + 2], nx = Na[a * 3], ny = Na[a * 3 + 1], nz = Na[a * 3 + 2];
          pos[w * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[w * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[w * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          var ax = ne[0] * nx + ne[3] * ny + ne[6] * nz, ay = ne[1] * nx + ne[4] * ny + ne[7] * nz, az = ne[2] * nx + ne[5] * ny + ne[8] * nz, ln = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
          nor[w * 3] = ax / ln; nor[w * 3 + 1] = ay / ln; nor[w * 3 + 2] = az / ln;
          uv[w * 2] = Ua[a * 2] * rx + ox; uv[w * 2 + 1] = Ua[a * 2 + 1] * ry + oy;
          if (vc) { if (Ca) { col[w * 3] = Ca[a * 3]; col[w * 3 + 1] = Ca[a * 3 + 1]; col[w * 3 + 2] = Ca[a * 3 + 2]; } else { col[w * 3] = col[w * 3 + 1] = col[w * 3 + 2] = 1; } }
        }
      }
      var ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ng.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (vc) ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
      var nm = G.mat; if (G.mat.map) { nm = G.mat.clone(); var t = G.mat.map.clone(); t.repeat.set(1, 1); t.offset.set(0, 0); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; nm.map = t; }   // 模様のない素材はそのまま使う（灯りの明るさ調整が効くように）
      var me = new THREE.Mesh(ng, nm); me.castShadow = !!G.items[0].castShadow; me.receiveShadow = !!G.items[0].receiveShadow; me.matrixAutoUpdate = false;
      made.push({ mesh: me, items: G.items });
    }
    var removed = 0;
    for (k = 0; k < made.length; k++) { scene.add(made[k].mesh); for (i = 0; i < made[k].items.length; i++) { var it = made[k].items[i]; if (it.parent) it.parent.remove(it); if (it.geometry.dispose) it.geometry.dispose(); removed++; } }
    // 中身のなくなった入れ物を片づける
    for (var pass = 0; pass < 6; pass++) { var emp = []; scene.traverse(function (o) { if (o !== scene && o.type === 'Group' && o.children.length === 0 && !isDyn(o)) emp.push(o); }); if (!emp.length) break; for (i = 0; i < emp.length; i++) if (emp[i].parent) emp[i].parent.remove(emp[i]); }
    return removed;
  } catch (err) { if (window.console && console.warn) console.warn('mergeStatic: skipped', err); return 0; }
};
