// カフェロビー用：箱庭アルバムの「夕暮れのカフェ」を、ホーム画面の背景として描く。
// 描画の分け方（高解像度のマスターとUIを、背景の低解像度化で劣化させない）：
//   1) 店内（3D）… 低解像度の作業画面に描く → 光のにじみ（Bloom）・被写界深度・陰影（AO）・色の仕上げ・
//      ビネット・ドット化をまとめて施して画面へ。
//   2) マスター（2Dの透過コマ）… 店内の奥行きと比べてカウンターより奥の部分だけを、画面本来の解像度で重ねる。
//      店内と同じ色の仕上げ・光源に合わせた色味・輪郭の金色の光（リムライト）・接地の陰を、全コマ共通の値でかける。
//   3) UI … HTML（このファイルは触らない）。
// 見た目の値はすべて settings にまとめ、apply(settings) でいつでも差し替えられる（調整パネル用）。
(function () {
  'use strict';

  function makeKit(scene, UP, gradMap, haloTex) {
    var K = { scene: scene, UP: UP };
    K.toon = function (color, extra) { var o = { color: color, gradientMap: gradMap }; if (extra) for (var k in extra) o[k] = extra[k]; return new THREE.MeshToonMaterial(o); };
    K.glow = function (color, extra) { var o = { color: color }; if (extra) for (var k in extra) o[k] = extra[k]; return new THREE.MeshBasicMaterial(o); };
    K.box = function (w, h, d, mat, x, y, z, parent) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); (parent || scene).add(m); return m; };
    K.rnd = function (a, b) { return a + Math.random() * (b - a); };
    K.mixc = function (a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t); };
    K.grad = function (geo, top, bot, y0, y1, offY, sclY) {
      var p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3);
      var ct = new THREE.Color(top), cb = new THREE.Color(bot), c = new THREE.Color();
      if (y0 === undefined) { geo.computeBoundingBox(); y0 = geo.boundingBox.min.y; y1 = geo.boundingBox.max.y; }
      for (var i = 0; i < n; i++) { var y = (offY || 0) + p.getY(i) * (sclY || 1); var t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); c.copy(cb).lerp(ct, t); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
    };
    K.toonV = function () { return K.toon(0xffffff, { vertexColors: true }); };
    K.halo = function (parent, x, y, z, size, color, op) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: color, opacity: op, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.set(size, size, 1); parent.add(sp); return sp; };
    K.stick = function (a, b, r, mat, parent, r2) { var va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]); var d = new THREE.Vector3().subVectors(vb, va), len = d.length(); var m = new THREE.Mesh(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, len, 8), mat); m.position.copy(va).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); (parent || scene).add(m); return m; };
    K.tex = function (w, h, draw, smooth) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); var t = new THREE.CanvasTexture(cv); if (!smooth) { t.magFilter = t.minFilter = THREE.NearestFilter; } return t; };
    return K;
  }

  // ---------- 共通の小道具 ----------
  function kelvin(k) { // 色温度 → RGB（0..1）。だいたいの近似
    var t = k / 100, r, g, b;
    if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; }
    else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); b = 255; }
    return new THREE.Color(Math.min(255, Math.max(0, r)) / 255, Math.min(255, Math.max(0, g)) / 255, Math.min(255, Math.max(0, b)) / 255);
  }
  // 色温度による全体の色味（6500Kを白として、それより低いと暖色・高いと寒色）
  function tempVec(k) { var c = kelvin(k), w = kelvin(6500); return new THREE.Vector3(c.r / w.r, c.g / w.g, c.b / w.b); }

  var GLSL_COLOR = [
    'vec3 rgb2hsv(vec3 c){ vec4 K = vec4(0.0,-1.0/3.0,2.0/3.0,-1.0); vec4 p = mix(vec4(c.bg,K.wz), vec4(c.gb,K.xy), step(c.b,c.g)); vec4 q = mix(vec4(p.xyw,c.r), vec4(c.r,p.yzx), step(p.x,c.r)); float d = q.x-min(q.w,q.y); float e = 1.0e-10; return vec3(abs(q.z+(q.w-q.y)/(6.0*d+e)), d/(q.x+e), q.x); }',
    'vec3 hsv2rgb(vec3 c){ vec4 K = vec4(1.0,2.0/3.0,1.0/3.0,3.0); vec3 p = abs(fract(c.xxx+K.xyz)*6.0-K.www); return c.z*mix(K.xxx, clamp(p-K.xxx,0.0,1.0), c.y); }',
    // 色の仕上げ：露出 → 色温度 → オレンジ〜黄の帯だけ落ち着かせる（明るい灯りは守る）→ 彩度 → コントラスト → 暗部のもち上げ
    'uniform float gExp; uniform vec3 gTemp; uniform float gOrange; uniform float gYellow; uniform float gSat; uniform float gCon; uniform float gLift;',
    'vec3 grade(vec3 c, float amt){',
    '  vec3 o = c;',
    '  c *= gExp; c *= gTemp;',
    '  vec3 h = rgb2hsv(max(c, 0.0));',
    '  float keep = smoothstep(0.80, 0.97, h.z) * (1.0 - smoothstep(0.30, 0.62, h.y));',   // 白っぽく明るい灯りの芯だけ残す（濃いオレンジの光は落ち着かせる）
    '  float w = 1.0 - smoothstep(0.030, 0.062, abs(h.x - 0.085));',   // 色相 約18°〜42°（オレンジ〜黄土）→ 赤みの深い茶（ウォールナット寄り）
    '  float k = gOrange * w * (1.0 - keep);',
    '  h.y *= 1.0 - 0.46 * k; h.z *= 1.0 - 0.24 * k; h.x = fract(h.x - 0.006 * k);',
    '  float wy = 1.0 - smoothstep(0.018, 0.038, abs(h.x - 0.14));',   // 色相 約44°〜57°（ツタのレモン色。実測）→ オリーブ寄り。棚の縁（約20°〜36°）は対象外
    '  float ky = gYellow * wy * (1.0 - keep);',
    '  h.x += 0.035 * ky; h.y *= 1.0 - 0.30 * ky; h.z *= 1.0 - 0.30 * ky;',
    '  c = hsv2rgb(h);',
    '  float l = dot(c, vec3(0.299,0.587,0.114));',
    '  c = mix(vec3(l), c, gSat);',
    '  c = (c - 0.42) * gCon + 0.42;',
    '  c += gLift * (1.0 - smoothstep(0.0, 0.32, l)) * vec3(0.95, 0.87, 0.78) * 0.5;',
    '  return mix(o, c, amt);',
    '}'
  ].join('\n');

  var FS_HEAD = 'varying vec2 vUv;';
  var VS_FULL = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  // 明るい部分だけ取り出しつつ半分に縮める（Bloom用）／そのまま半分に縮める（ぼかし用）
  var FS_DOWN = [
    'uniform sampler2D tSrc; uniform vec2 srcRes; uniform float thr; uniform float useThr;', FS_HEAD,
    'void main(){ vec2 t = 0.5/srcRes; vec3 c = (texture2D(tSrc,vUv+vec2(-t.x,-t.y)).rgb + texture2D(tSrc,vUv+vec2(t.x,-t.y)).rgb + texture2D(tSrc,vUv+vec2(-t.x,t.y)).rgb + texture2D(tSrc,vUv+vec2(t.x,t.y)).rgb)*0.25;',
    '  if (useThr > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(thr, thr + 0.18, l); }',
    '  gl_FragColor = vec4(c, 1.0); }'
  ].join('\n');
  var FS_BLUR = [
    'uniform sampler2D tSrc; uniform vec2 dir;', FS_HEAD,
    'void main(){ vec3 c = texture2D(tSrc,vUv).rgb*0.227;',
    '  c += (texture2D(tSrc,vUv+dir*1.385).rgb + texture2D(tSrc,vUv-dir*1.385).rgb)*0.316;',
    '  c += (texture2D(tSrc,vUv+dir*3.231).rgb + texture2D(tSrc,vUv-dir*3.231).rgb)*0.070;',
    '  gl_FragColor = vec4(c, 1.0); }'
  ].join('\n');

  // 仕上げ（店内だけ）：被写界深度 → 陰影（AO）→ Bloom → 色の仕上げ → ビネット → ドット化
  var FS_COMP = [
    'uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform sampler2D tBloom; uniform sampler2D tBlur;',
    'uniform vec2 res; uniform vec2 nf; uniform float levels; uniform float dith;',
    'uniform float ao; uniform float aoR; uniform float useDepth;',
    'uniform float bloomOn; uniform float bloomInt;',
    'uniform float dofOn; uniform float dofStr; uniform float focus; uniform float range; uniform float nearMul;',
    'uniform float gradeOn; uniform float vig; uniform float aspect;',
    GLSL_COLOR,
    'float b2(vec2 p){ vec2 q = mod(p, 2.0); return q.x*2.0 + q.y*3.0 - q.x*q.y*4.0; }',
    'float lin(vec2 p){ float d = texture2D(tDepth, (p+0.5)/res).x; float z = d*2.0-1.0; return 2.0*nf.x*nf.y/(nf.y+nf.x - z*(nf.y-nf.x)); }',
    FS_HEAD,
    'void main(){',
    '  vec2 px = floor(vUv*res); vec2 uv = (px+0.5)/res;',
    '  vec3 c = texture2D(tDiffuse, uv).rgb;',
    '  float d0 = useDepth > 0.5 ? lin(px) : focus;',
    '  if (dofOn > 0.5) {',
    '    float coc = d0 > focus ? smoothstep(0.0, range, d0 - focus) : smoothstep(0.0, range*2.5, focus - d0) * nearMul;',
    '    c = mix(c, texture2D(tBlur, uv).rgb, clamp(coc * dofStr, 0.0, 1.0));',
    '  }',
    '  if (ao > 0.0 && useDepth > 0.5) {',
    '    float s = 0.0; vec2 r1 = vec2(aoR, 0.0), r2 = vec2(0.0, aoR);',
    '    s += clamp((d0 - lin(px+r1))/d0*12.0, 0.0, 1.0); s += clamp((d0 - lin(px-r1))/d0*12.0, 0.0, 1.0);',
    '    s += clamp((d0 - lin(px+r2))/d0*12.0, 0.0, 1.0); s += clamp((d0 - lin(px-r2))/d0*12.0, 0.0, 1.0);',
    '    s += 0.6*clamp((d0 - lin(px+r1+r2))/d0*12.0, 0.0, 1.0); s += 0.6*clamp((d0 - lin(px-r1+r2))/d0*12.0, 0.0, 1.0);',
    '    s *= 1.0 - step(nf.y*0.97, d0);',
    '    c *= mix(vec3(1.0), vec3(0.62,0.55,0.58), min(1.0, s*0.42)*ao);',
    '  }',
    '  if (bloomOn > 0.5) c += texture2D(tBloom, uv).rgb * bloomInt;',
    '  if (gradeOn > 0.5) c = grade(c, 1.0);',
    '  vec2 q = (vUv - 0.5) * vec2(aspect, 1.0) / aspect * 1.6;',
    '  c *= 1.0 - vig * smoothstep(0.42, 1.05, length(q));',
    '  if (levels < 254.5) { float bay = (4.0*b2(px) + b2(floor(px*0.5)))/16.0; c = floor(c*levels + 0.5 + (bay - 0.47)*dith)/levels; }',
    '  gl_FragColor = vec4(clamp(c,0.0,1.0), 1.0);',
    '}'
  ].join('\n');

  // マスターの板（画面本来の解像度）。素材は乗算済みアルファ。
  var CHAR_VS = 'varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }';
  var CHAR_FS = [
    'uniform sampler2D map; uniform sampler2D tDepth; uniform vec2 screen; uniform vec2 nf; uniform float useDepth;',
    'uniform float gradeOn; uniform float gradeMix;',
    'uniform vec3 tint; uniform float tintAmt; uniform float topLight; uniform float fill; uniform float aoBottom;',
    'uniform float rimOn; uniform float rimInt; uniform float rimW; uniform vec2 rimDir; uniform vec3 rimCol; uniform vec2 texel;',
    'uniform float vig; uniform float aspect;',
    GLSL_COLOR,
    'varying vec2 vUv; varying float vZ;',
    'void main(){',
    '  vec4 t = texture2D(map, vUv);',
    '  if (t.a < 0.004) discard;',
    '  if (useDepth > 0.5) {',
    '    float d = texture2D(tDepth, gl_FragCoord.xy / screen).x; float z = d*2.0-1.0;',
    '    float sz = 2.0*nf.x*nf.y/(nf.y+nf.x - z*(nf.y-nf.x));',
    '    if (sz < vZ - 0.05) discard;',
    '  }',
    '  vec3 c = t.rgb / max(t.a, 1e-4);',
    // 店内の光に合わせる：光源の色味 → 上からの灯り（上ほど明るく）→ 補助光（顔の暗部をやわらかく持ち上げる）
    '  c *= mix(vec3(1.0), tint, tintAmt);',
    '  c *= 1.0 + topLight * (vUv.y - 0.62);',
    '  float l = dot(c, vec3(0.299,0.587,0.114));',
    '  c += fill * (1.0 - smoothstep(0.05, 0.45, l)) * vec3(1.0, 0.93, 0.86) * 0.35;',
    // カウンターに接するあたりの陰（接地感）
    '  c *= 1.0 - aoBottom * (1.0 - smoothstep(0.035, 0.2, vUv.y));',
    // 店内と同じ色の仕上げ（割合は gradeMix）
    '  if (gradeOn > 0.5) c = grade(c, gradeMix);',
    // リムライト：光の来る向きのすぐ外が透明な画素（＝光源側の輪郭）だけ、金色にほんのり光らせる
    '  if (rimOn > 0.5) {',
    '    float a1 = texture2D(map, vUv + rimDir*texel*rimW).a, a2 = texture2D(map, vUv + rimDir*texel*rimW*0.5).a, a3 = texture2D(map, vUv + rimDir*texel*rimW*1.5).a;',
    '    float edge = t.a * clamp(1.0 - (a1*0.45 + a2*0.35 + a3*0.2), 0.0, 1.0);',
    '    edge *= smoothstep(0.3, 0.62, vUv.y);',   // 髪・肩（上半身の上側）だけ
    '    c += rimCol * rimInt * edge;',
    '  }',
    '  vec2 sp = gl_FragCoord.xy / screen; vec2 q = (sp - 0.5) * vec2(aspect, 1.0) / aspect * 1.6;',
    '  c *= 1.0 - vig * smoothstep(0.42, 1.05, length(q));',
    '  gl_FragColor = vec4(clamp(c,0.0,1.0) * t.a, t.a);',
    '}'
  ].join('\n');

  // マスターの影（奥の棚に落ちる、ぼやけた影）。店内と一緒に描く
  var SHADOW_FS = 'uniform sampler2D map; uniform float str; varying vec2 vUv; void main(){ float a = texture2D(map, vUv).a * str; if (a < 0.003) discard; gl_FragColor = vec4(0.06, 0.03, 0.03, a); }';
  var SHADOW_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';

  // ---------- 既定の見た目（参考画像に寄せた値） ----------
  var DEFAULTS = {   // 2026-12-21：ユーザーが調整パネルで決めた値を初期値に組み込み
    quality: 'high',
    amb: { on: true, int: 0.86, kelvin: 6800, ground: '#571425' },
    key: { on: true, int: 0, kelvin: 6700 },
    lights: [
      { name: 'ペンダント（左）', on: true, int: 1.11, color: '#ffc283', pos: [0.4, 11.1, 7.4], dist: 32.5, decay: 2.6 },
      { name: 'ペンダント（中央）', on: true, int: 2.32, color: '#ffc78a', pos: [-2.4, 12, 5.4], dist: 23, decay: 1.95 },
      { name: 'ペンダント（右）', on: true, int: 2.4, color: '#ffc283', pos: [-4.5, 11.4, 6.1], dist: 24.5, decay: 2 },
      { name: '壁の燭台', on: true, int: 0.84, color: '#ffb470', pos: [-18.6, 13, 1.6], dist: 16, decay: 2 },
      { name: 'ソファ席の灯り', on: true, int: 1.46, color: '#ffbd7c', pos: [20.4, 11.2, 8.6], dist: 20, decay: 2 },
      { name: '入口の光', on: true, int: 1, color: '#e8a4a4', pos: [12, 8.5, 3], dist: 20, decay: 1.5 },
      { name: 'ケースの灯り', on: true, int: 0.44, color: '#ffdcaa', pos: [0.5, 7.4, 8.7], dist: 5, decay: 1.5 },
      { name: '卓上ランプ', on: true, int: 1.72, color: '#ffb868', pos: [20.1, 4.4, 9], dist: 7, decay: 1.5 }
    ],
    shadow: { on: true, str: 0.61, soft: 2.6 },
    ao: { on: true, str: 0.97, radius: 2 },
    bloom: { on: true, int: 0.44, thr: 0.86, radius: 1.4 },
    dof: { on: true, str: 0.77, focus: 0.5, range: 7, near: 0.35 },
    grade: { on: true, exp: 0.96, con: 1.18, sat: 1.16, kelvin: 6300, orange: 0.58, yellow: 0.31, lift: 0.03 },
    vignette: { on: true, str: 0.62 },
    pixel: { on: true, lines: 1080 },
    camera: { fov: 17.2, r: 33.2, phi: 1.552, target: [-0.75, 7.45, 10], near: 8.8 },
    master: { pos: [-4.8, 7.8, 5.1], size: 5.87, grade: 0.71, tintAmt: 0.37, tint: '#ffd9b0', topLight: 0.8, fill: 0.09, aoBottom: 0.7, shadow: 0.42 },
    rim: { on: true, int: 0.73, width: 7.4, color: '#ffcf7a', angle: 9 },
    view: { yaw: -13, pitch: -1.5 }   // 起動時の斜めカメラ（左右・上下の角度°）。保存・設定のコピーに含まれる
  };
  var QUALITY = { // 負荷の高い効果の品質
    high: { shadowMap: 2048, blurPasses: 2, pr: 3 },
    mid: { shadowMap: 1024, blurPasses: 1, pr: 2 },
    low: { shadowMap: 1024, blurPasses: 1, pr: 1.5, noBloom: true, noDof: true, noAo: true }
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(base, over) { // over の値で base を上書き（形の違う古い保存データにも耐える）
    if (!over || typeof over !== 'object') return base;
    for (var k in base) {
      if (!(k in over)) continue;
      if (Array.isArray(base[k])) {
        if (Array.isArray(over[k])) { if (base[k].length && typeof base[k][0] === 'object') { for (var i = 0; i < base[k].length && i < over[k].length; i++) merge(base[k][i], over[k][i]); } else if (over[k].length === base[k].length) base[k] = over[k].slice(); }
      } else if (base[k] && typeof base[k] === 'object') merge(base[k], over[k]);
      else if (typeof over[k] === typeof base[k]) base[k] = over[k];
    }
    return base;
  }

  function init(canvas, opt) {
    opt = opt || {};
    var def = null;
    for (var i = 0; i < HK.defs.length; i++) if (HK.defs[i].id === 'cafe') def = HK.defs[i];
    if (!def) throw new Error('cafe scene missing');
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.autoClear = false;
    var UP = new THREE.Vector3(0, 1, 0);
    var gradMap = new THREE.DataTexture(new Uint8Array([70, 140, 205, 245]), 4, 1, THREE.LuminanceFormat);
    gradMap.minFilter = gradMap.magFilter = THREE.NearestFilter; gradMap.needsUpdate = true;
    var haloTex = (function () { var cv = document.createElement('canvas'); cv.width = cv.height = 64; var g = cv.getContext('2d'); var gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();

    var scene = new THREE.Scene();
    var S = def.build(makeKit(scene, UP, gradMap, haloTex));
    var canDepth = renderer.capabilities.isWebGL2 || !!renderer.extensions.get('WEBGL_depth_texture');

    // ---- 店内の照明をつかむ（モデルはそのまま、値だけ調整する） ----
    var hemi = null, key = null, points = [];
    scene.traverse(function (o) { if (o.isHemisphereLight) hemi = o; else if (o.isDirectionalLight) key = o; else if (o.isPointLight) points.push(o); });
    function nearestPoint(p) { var best = null, bd = 1e9; points.forEach(function (l) { var d = l.position.distanceTo(new THREE.Vector3().fromArray(p)); if (d < bd) { bd = d; best = l; } }); return bd < 1.5 ? best : null; }
    var lampRefs = DEFAULTS.lights.map(function (L) { return nearestPoint(L.pos); });
    var basePow = lampRefs.map(function (l) { return l ? l.intensity : 0; });

    // 影の濃さ：three.js の影の計算に「濃さ」を足す（全素材共通の値を1つ渡す）
    var SH = { value: 1.0 };
    var reSh = /(getShadow|getPointShadow)\(([^()]*)\)/g;
    scene.traverse(function (o) {
      if (!o.isMesh && !o.isPoints) return;
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(function (m) {
        if (!m || m.userData.shPatched || !(m.isMeshToonMaterial || m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial)) return;
        m.userData.shPatched = true;
        m.onBeforeCompile = function (sh) {
          sh.uniforms.uShadowStr = SH;
          sh.fragmentShader = 'uniform float uShadowStr;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(reSh, 'mix(1.0, $1($2), uShadowStr)'));
        };
        m.customProgramCacheKey = function () { return 'cafeSh'; };
        m.needsUpdate = true;
      });
    });

    var camera = new THREE.PerspectiveCamera(30, 16 / 9, 2, 600);

    // ---- 作業画面（低解像度の店内）と、にじみ・ぼかし用の半分の画面 ----
    var rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    if (canDepth) { rt.depthTexture = new THREE.DepthTexture(4, 4); rt.depthTexture.type = THREE.UnsignedIntType; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter; }
    function halfRT() { return new THREE.WebGLRenderTarget(2, 2, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); }
    var rB1 = halfRT(), rB2 = halfRT(), rD1 = halfRT(), rD2 = halfRT();
    var postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    postScene.add(quad);
    function sm(fs, u) { return new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS_FULL, fragmentShader: fs, depthTest: false, depthWrite: false }); }
    var gradeU = { gExp: { value: 1 }, gTemp: { value: new THREE.Vector3(1, 1, 1) }, gOrange: { value: 0 }, gYellow: { value: 0 }, gSat: { value: 1 }, gCon: { value: 1 }, gLift: { value: 0 } };
    var downMat = sm(FS_DOWN, { tSrc: { value: null }, srcRes: { value: new THREE.Vector2() }, thr: { value: 0.7 }, useThr: { value: 1 } });
    var blurMat = sm(FS_BLUR, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } });
    var compU = {
      tDiffuse: { value: rt.texture }, tDepth: { value: canDepth ? rt.depthTexture : null }, tBloom: { value: rB1.texture }, tBlur: { value: rD1.texture },
      res: { value: new THREE.Vector2(4, 4) }, nf: { value: new THREE.Vector2(2, 600) }, levels: { value: 176 }, dith: { value: 0 },
      ao: { value: 0 }, aoR: { value: 2 }, useDepth: { value: canDepth ? 1 : 0 }, bloomOn: { value: 0 }, bloomInt: { value: 0 },
      dofOn: { value: 0 }, dofStr: { value: 0 }, focus: { value: 30 }, range: { value: 7 }, nearMul: { value: 0.3 }, gradeOn: { value: 1 }, vig: { value: 0 }, aspect: { value: 16 / 9 }
    };
    for (var gk in gradeU) compU[gk] = gradeU[gk];
    var compMat = sm(FS_COMP, compU);
    function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(postScene, postCam); }

    // ---- マスターの板 ----
    var charScene = new THREE.Scene();
    var blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat); blank.needsUpdate = true;
    var charU = {
      map: { value: blank }, tDepth: { value: canDepth ? rt.depthTexture : null }, screen: { value: new THREE.Vector2(1, 1) }, nf: { value: new THREE.Vector2(2, 600) }, useDepth: { value: canDepth ? 1 : 0 },
      gradeOn: { value: 1 }, gradeMix: { value: 0.5 }, tint: { value: new THREE.Color(1, 1, 1) }, tintAmt: { value: 0 }, topLight: { value: 0 }, fill: { value: 0 }, aoBottom: { value: 0 },
      rimOn: { value: 1 }, rimInt: { value: 0 }, rimW: { value: 3 }, rimDir: { value: new THREE.Vector2(0, 1) }, rimCol: { value: new THREE.Color(1, 0.8, 0.5) }, texel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
      vig: { value: 0 }, aspect: { value: 16 / 9 }
    };
    for (var gk2 in gradeU) charU[gk2] = gradeU[gk2];
    var charMat = new THREE.ShaderMaterial({
      uniforms: charU, vertexShader: CHAR_VS, fragmentShader: CHAR_FS, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor
    });
    var charMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), charMat);
    charScene.add(charMesh);
    // 奥の棚に落ちるマスターの影（店内と一緒に低解像度で描く）
    var shU = { map: { value: blank }, str: { value: 0 } };
    var shMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: shU, vertexShader: SHADOW_VS, fragmentShader: SHADOW_FS, transparent: true, depthWrite: false }));
    shMesh.renderOrder = 5; scene.add(shMesh);

    // ---- マスターのテクスチャ（画面上の実際の大きさに合わせて高品質に縮める） ----
    var texCache = new Map(), shCache = new Map(), texSize = 0, info = { src: '', tex: '' };
    function stepDown(img, w, noSharpen) {
      var cw = img.naturalWidth || img.width, src = img;
      while (cw / 2 >= w && cw > 2) {
        var h = Math.round(cw / 2), c = document.createElement('canvas'); c.width = c.height = h;
        var g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, h, h); src = c; cw = h;
      }
      var o = document.createElement('canvas'); o.width = o.height = w;
      var go = o.getContext('2d'); go.imageSmoothingEnabled = true; go.imageSmoothingQuality = 'high'; go.drawImage(src, 0, 0, w, w);
      var full = img.naturalWidth || img.width;
      if (!noSharpen && w < full / 3) sharpen(go, w, Math.min(0.45, (full / w - 3) * 0.12));   // 大きく縮めたときだけ、輪郭をほんの少し立てる
      return o;
    }
    function sharpen(g, w, amt) { // ごく弱いアンシャープ（乗算済みの色で計算して、透明な縁ににじみを出さない）
      if (amt <= 0) return;
      var d = g.getImageData(0, 0, w, w), a = d.data, n = w * w, P = new Float32Array(n * 4), i, c;
      for (i = 0; i < n; i++) { var al = a[i * 4 + 3] / 255; P[i * 4] = a[i * 4] * al; P[i * 4 + 1] = a[i * 4 + 1] * al; P[i * 4 + 2] = a[i * 4 + 2] * al; P[i * 4 + 3] = a[i * 4 + 3]; }
      for (var y = 1; y < w - 1; y++) for (var x = 1; x < w - 1; x++) {
        var k = (y * w + x) * 4, out = [0, 0, 0, 0];
        for (c = 0; c < 4; c++) { var blur = (P[k + c] * 4 + P[k + c - 4] + P[k + c + 4] + P[k + c - w * 4] + P[k + c + w * 4]) / 8; out[c] = P[k + c] + (P[k + c] - blur) * amt; }
        var A = Math.max(0, Math.min(255, out[3])); a[k + 3] = A;
        for (c = 0; c < 3; c++) a[k + c] = A > 0 ? Math.max(0, Math.min(255, Math.min(out[c], A) * 255 / A)) : 0;
      }
      g.putImageData(d, 0, 0);
    }
    function texFor(img) {
      var t = texCache.get(img);
      if (t) return t;
      var full = img.naturalWidth || img.width;
      if (!texSize || texSize >= full * 0.95) {
        t = new THREE.Texture(img); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
        info.tex = full + 'px（元素材のまま）';
      } else {
        t = new THREE.Texture(stepDown(img, texSize)); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
        info.tex = texSize + 'px（' + full + 'pxから縮小）';
      }
      t.premultiplyAlpha = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
      info.src = full + '×' + (img.naturalHeight || img.height);
      texCache.set(img, t); return t;
    }
    function shTexFor(img) {
      var t = shCache.get(img);
      if (!t) { t = new THREE.CanvasTexture(stepDown(img, 48, true)); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; shCache.set(img, t); }
      return t;
    }
    var curImg = null;
    function flushTex() { texCache.forEach(function (t) { t.dispose(); }); texCache.clear(); if (curImg) charU.map.value = texFor(curImg); charU.texel.value.set(1 / Math.max(16, texSize || 512), 1 / Math.max(16, texSize || 512)); }

    // ---- カメラ：正面（基準）＋ マスターの立ち位置を軸にした回り込み ----
    var set = clone(DEFAULTS);
    var front = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() }, pivot = new THREE.Vector3();
    var view = { yaw: 0, pitch: 0 };
    var qY = new THREE.Quaternion(), qX = new THREE.Quaternion(), qV = new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0), tmp = new THREE.Vector3();
    function placeFront() {
      var C = set.camera, tg = new THREE.Vector3().fromArray(C.target);
      camera.fov = C.fov; camera.near = C.near; camera.updateProjectionMatrix();
      camera.position.set(tg.x, tg.y + C.r * Math.cos(C.phi), tg.z + C.r * Math.sin(C.phi));
      camera.lookAt(tg); camera.updateMatrixWorld();
      front.pos.copy(camera.position); front.quat.copy(camera.quaternion);
    }
    function applyView() {
      qY.setFromAxisAngle(UP, view.yaw); qX.setFromAxisAngle(AX, view.pitch); qV.multiplyQuaternions(qY, qX);
      tmp.copy(front.pos).sub(pivot).applyQuaternion(qV);
      camera.position.copy(pivot).add(tmp);
      camera.quaternion.multiplyQuaternions(qV, front.quat); camera.updateMatrixWorld();
      charMesh.rotation.set(0, view.yaw, 0);   // 板は縦に立てたまま、左右だけカメラの方を向く
      updateRimDir();
    }
    // マスターの板：店内での立ち位置・大きさ（ワールド座標）から置く。
    // 正面カメラで見た四隅を画面の画素の境目にそろえ、縮めた絵の1画素＝画面の1画素にする（二重のぼけを防ぐ）
    var snapPx = 0;
    function placeChar(W, H) {
      placeFront();
      var M = set.master, s = M.size, c = new THREE.Vector3().fromArray(M.pos);
      var a = new THREE.Vector3(c.x - s / 2, c.y + s / 2, c.z).project(camera), b = new THREE.Vector3(c.x + s / 2, c.y - s / 2, c.z).project(camera);
      var x0 = (a.x + 1) / 2, y0 = (1 - a.y) / 2, sw = (b.x - a.x) / 2;
      if (W && H) { var px = Math.round(x0 * W), py = Math.round(y0 * H); snapPx = Math.max(16, Math.round(sw * W)); x0 = px / W; y0 = py / H; sw = snapPx / W; }
      var sh = sw * W / H;
      var ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), -c.z), A = new THREE.Vector3(), B = new THREE.Vector3();
      function hit(u, v, out) { ray.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera); ray.ray.intersectPlane(pl, out); }
      hit(x0, y0, A); hit(x0 + sw, y0 + sh, B);
      charMesh.scale.set(B.x - A.x, A.y - B.y, 1); charMesh.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, c.z);
      pivot.copy(charMesh.position);
      // 影：奥の棚（z≈3.3）に、少し下へずらして落とす
      shMesh.scale.set(charMesh.scale.x * 1.05, charMesh.scale.y * 1.05, 1); shMesh.position.set(charMesh.position.x + 0.15, charMesh.position.y - 0.55, 3.3);
      applyView();
    }
    // リムライトの向き：一番近いペンダントの方向（画面上）＋調整角
    var rimTmp = new THREE.Vector3(), rimTmp2 = new THREE.Vector3();
    function updateRimDir() {
      var best = null, bd = 1e9;
      set.lights.forEach(function (L, i) { if (!L.on || !lampRefs[i]) return; var d = Math.abs(L.pos[0] - charMesh.position.x) + Math.abs(L.pos[2] - charMesh.position.z) * 0.5; if (d < bd && L.pos[1] > charMesh.position.y) { bd = d; best = L; } });
      var v;
      if (best) {
        rimTmp.fromArray(best.pos).project(camera); rimTmp2.copy(charMesh.position).project(camera);
        v = new THREE.Vector2(rimTmp.x - rimTmp2.x, (rimTmp.y - rimTmp2.y) / camera.aspect);
      } else v = new THREE.Vector2(0, 1);
      if (v.lengthSq() < 1e-6) v.set(0, 1);
      v.normalize().rotateAround(new THREE.Vector2(), (set.rim.angle || 0) * Math.PI / 180);
      charU.rimDir.value.copy(v);
    }
    var corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    function charScreenRect() {
      charMesh.updateMatrixWorld();
      var mnx = 9, mny = 9, mxx = -9, mxy = -9;
      for (var i = 0; i < 4; i++) {
        corners[i].set(i % 2 ? 0.5 : -0.5, i < 2 ? 0.5 : -0.5, 0).applyMatrix4(charMesh.matrixWorld).project(camera);
        var u = (corners[i].x + 1) / 2, v = (1 - corners[i].y) / 2;
        mnx = Math.min(mnx, u); mxx = Math.max(mxx, u); mny = Math.min(mny, v); mxy = Math.max(mxy, v);
      }
      return [mnx, mny, mxx - mnx, mxy - mny];
    }

    // ---- 大きさ ----
    var bufInfo = '', Q = QUALITY.high, lastW = 0, lastH = 0;
    function resize() {
      var r = canvas.getBoundingClientRect();
      var pr = Math.min(window.devicePixelRatio || 1, Q.pr);
      renderer.setPixelRatio(pr);
      renderer.setSize(Math.max(2, r.width), Math.max(2, r.height), false);
      var W = canvas.width, H = canvas.height;
      var s = set.pixel.on ? Math.max(1, Math.round(H / set.pixel.lines)) : 1;
      var rw = Math.max(2, Math.ceil(W / s)), rh = Math.max(2, Math.ceil(H / s));
      rt.setSize(rw, rh); compU.res.value.set(rw, rh);
      var hw = Math.max(2, Math.ceil(rw / 2)), hh = Math.max(2, Math.ceil(rh / 2));
      [rB1, rB2, rD1, rD2].forEach(function (t) { t.setSize(hw, hh); });
      compU.levels.value = set.pixel.on ? 176 : 255;
      charU.screen.value.set(W, H); compU.aspect.value = charU.aspect.value = W / H;
      camera.aspect = W / H;
      placeChar(W, H);
      compU.nf.value.set(camera.near, camera.far); charU.nf.value.set(camera.near, camera.far);
      if (snapPx !== texSize) { texSize = snapPx; flushTex(); }
      bufInfo = W + '×' + H + '（CSS ' + Math.round(r.width) + '×' + Math.round(r.height) + '・DPR ' + (window.devicePixelRatio || 1).toFixed(2) + '・店内 ' + rw + '×' + rh + '）';
      lastW = W; lastH = H;
    }

    // ---- 設定を反映 ----
    var lastShadowMap = 0, lastQuality = '';
    function apply(next) {
      if (next) set = merge(clone(DEFAULTS), next);
      Q = QUALITY[set.quality] || QUALITY.high;
      if (hemi) { hemi.visible = set.amb.on; hemi.color.copy(kelvin(set.amb.kelvin)); hemi.groundColor.set(set.amb.ground); }
      if (key) {
        key.visible = set.key.on; key.color.copy(kelvin(set.key.kelvin));
        key.castShadow = set.shadow.on; key.shadow.radius = set.shadow.soft;
        if (Q.shadowMap !== lastShadowMap) { key.shadow.mapSize.set(Q.shadowMap, Q.shadowMap); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } lastShadowMap = Q.shadowMap; }
      }
      SH.value = set.shadow.on ? set.shadow.str : 0;
      set.lights.forEach(function (L, i) { var l = lampRefs[i]; if (!l) return; l.visible = L.on; l.color.set(L.color); l.position.fromArray(L.pos); l.distance = L.dist; l.decay = L.decay; });
      // 仕上げ
      var G = set.grade;
      gradeU.gExp.value = G.exp; gradeU.gTemp.value.copy(tempVec(G.kelvin)); gradeU.gOrange.value = G.orange; gradeU.gYellow.value = G.yellow; gradeU.gSat.value = G.sat; gradeU.gCon.value = G.con; gradeU.gLift.value = G.lift;
      compU.gradeOn.value = charU.gradeOn.value = G.on ? 1 : 0;
      compU.ao.value = (set.ao.on && !Q.noAo) ? set.ao.str : 0; compU.aoR.value = set.ao.radius;
      compU.bloomOn.value = (set.bloom.on && !Q.noBloom) ? 1 : 0; compU.bloomInt.value = set.bloom.int; downThr = set.bloom.thr;
      compU.dofOn.value = (set.dof.on && !Q.noDof && canDepth) ? 1 : 0; compU.dofStr.value = set.dof.str; compU.range.value = set.dof.range; compU.nearMul.value = set.dof.near;
      compU.vig.value = charU.vig.value = set.vignette.on ? set.vignette.str : 0;
      // マスター
      var M = set.master;
      charU.gradeMix.value = M.grade; charU.tint.value.set(M.tint); charU.tintAmt.value = M.tintAmt; charU.topLight.value = M.topLight; charU.fill.value = M.fill; charU.aoBottom.value = M.aoBottom;
      shU.str.value = M.shadow; shMesh.visible = M.shadow > 0.001;
      charU.rimOn.value = set.rim.on ? 1 : 0; charU.rimInt.value = set.rim.int; charU.rimW.value = set.rim.width; charU.rimCol.value.set(set.rim.color);
      scene.fog = null;
      resize();
    }
    var downThr = 0.7;

    // ---- 描く ----
    var charOn = true, sceneOn = true, focusV = new THREE.Vector3();
    function render() {
      renderer.setRenderTarget(rt); renderer.clear(); if (sceneOn) renderer.render(scene, camera);
      var hw = rB1.width, hh = rB1.height;
      if (sceneOn && compU.bloomOn.value) {
        downMat.uniforms.tSrc.value = rt.texture; downMat.uniforms.srcRes.value.set(rt.width, rt.height); downMat.uniforms.thr.value = downThr; downMat.uniforms.useThr.value = 1; pass(downMat, rB1);
        var rad = set.bloom.radius;
        for (var i = 0; i < Q.blurPasses; i++) {
          blurMat.uniforms.tSrc.value = rB1.texture; blurMat.uniforms.dir.value.set(rad / hw, 0); pass(blurMat, rB2);
          blurMat.uniforms.tSrc.value = rB2.texture; blurMat.uniforms.dir.value.set(0, rad / hh); pass(blurMat, rB1);
          rad *= 1.8;
        }
      }
      if (sceneOn && compU.dofOn.value) {
        downMat.uniforms.tSrc.value = rt.texture; downMat.uniforms.srcRes.value.set(rt.width, rt.height); downMat.uniforms.useThr.value = 0; pass(downMat, rD1);
        blurMat.uniforms.tSrc.value = rD1.texture; blurMat.uniforms.dir.value.set(1 / hw, 0); pass(blurMat, rD2);
        blurMat.uniforms.tSrc.value = rD2.texture; blurMat.uniforms.dir.value.set(0, 1 / hh); pass(blurMat, rD1);
        // ピントはマスターの立ち位置（＋調整）
        focusV.copy(charMesh.position).applyMatrix4(camera.matrixWorldInverse); compU.focus.value = -focusV.z + set.dof.focus;
      }
      renderer.setRenderTarget(null); renderer.clear();
      if (sceneOn) pass(compMat, null);
      charU.useDepth.value = (canDepth && sceneOn) ? 1 : 0;
      if (charOn && charU.map.value !== blank) renderer.render(charScene, camera);
    }

    var clock = new THREE.Clock(), T = 0, last = 0, running = true;
    function tick(now) {
      requestAnimationFrame(tick);
      if (!running) return;
      if (now - last < 1000 / 30 - 2) return;   // 約30fps（スマホの負担を減らす）
      last = now;
      var dt = Math.min(clock.getDelta(), 0.1); T += dt;
      S.update(dt, T, camera);
      // 作品側のゆらぎ（灯りのちらつき）は活かしたまま、強さだけ調整値を掛ける
      set.lights.forEach(function (L, i) { var l = lampRefs[i]; if (!l) return; var flick = (basePow[i] && l.intensity !== lastSet[i]) ? l.intensity / basePow[i] : 1; if (!(flick > 0.5 && flick < 1.6)) flick = 1; l.intensity = lastSet[i] = basePow[i] * L.int * flick; });
      if (hemi) hemi.intensity = set.amb.int; if (key) key.intensity = set.key.int;
      var r = canvas.getBoundingClientRect();
      if (Math.abs(r.width * Math.min(window.devicePixelRatio || 1, Q.pr) - lastW) > 1.5) resize();
      render();
    }
    for (var k = 0; k < 40; k++) S.update(0.05, k * 0.05, camera);
    T = 2;
    // 作品の update() が強さを上書きするので、元の強さは最初の更新の後に測り直す
    basePow = lampRefs.map(function (l) { return l ? l.intensity : 0; });
    var lastSet = basePow.map(function () { return -1; });
    apply(opt.settings || null);
    requestAnimationFrame(tick);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (opt.onLost) opt.onLost(); });

    return {
      resize: resize,
      apply: apply,
      settings: function () { return clone(set); },
      defaults: function () { return clone(DEFAULTS); },
      setFrame: function (img) { curImg = img || null; charU.map.value = img ? texFor(img) : blank; shU.map.value = img ? shTexFor(img) : blank; },
      prewarm: function (imgs) { imgs.forEach(function (im) { texFor(im); shTexFor(im); }); },
      clearTextures: function () { shCache.forEach(function (t) { t.dispose(); }); shCache.clear(); flushTex(); },
      showChar: function (v) { charOn = !!v; },
      showScene: function (v) { sceneOn = !!v; },
      setView: function (yawDeg, pitchDeg) { view.yaw = yawDeg * Math.PI / 180; view.pitch = pitchDeg * Math.PI / 180; applyView(); },
      getView: function () { return { yaw: view.yaw * 180 / Math.PI, pitch: view.pitch * 180 / Math.PI }; },
      charScreenRect: charScreenRect,
      setRunning: function (v) { running = !!v; if (v) clock.getDelta(); },
      info: function () { return { src: info.src, tex: info.tex, buf: bufInfo }; },
      renderNow: render,
      camera: camera, scene: scene, charMesh: charMesh
    };
  }

  window.Cafe3D = { init: init, DEFAULTS: DEFAULTS };
})();
