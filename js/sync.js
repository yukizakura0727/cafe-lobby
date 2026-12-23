// ===== 合鍵での同期（PCとスマホで中身をそろえる） =====
// 中身の置き場：GitHubの非公開リポジトリ yukizakura0727/cafe-lobby-data
//   data/today.json, data/month.json … 部屋の元の中身（月曜にClaudeが書き換える）
//   data/state.json                   … 各端末で変えた「差分」（チェック・進み具合・追加した予定・棚の設定）
// 合鍵（GitHubのトークン）は、その端末のブラウザの中だけに保存する。画面にもチャットにも出さない。
// 送る：変えた直後（1.5秒後）に送る。送る前に必ず置き場の最新と合体させるので、相手の変更は消えない。
// 受け取る：アプリを開いたときと、部屋の「更新」ボタンを押したとき（ウェブサイトの更新と同じ感覚）。
(function () {
  'use strict';
  var REPO = 'yukizakura0727/cafe-lobby-data';
  var API = 'https://api.github.com/repos/' + REPO + '/contents/';
  var KEY_TOKEN = 'cafeLobby.sync.token', KEY_META = 'cafeLobby.sync.meta', KEY_PREF = 'cafeLobby.pref.v1';
  var STORES = ['cafeLobby.today.v1', 'cafeLobby.month.v1', 'cafeLobby.shelf.v1'];
  var H = { toast: function () {}, onPulled: function () {} }, quiet = false, pushT = 0, busy = false, root = null;
  var status = { state: 'off', at: '' }; // off / ok / work / err

  // ---------- 小物 ----------
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { return null; } }
  function token() { return ls(KEY_TOKEN) || ''; }
  function meta() { try { return JSON.parse(ls(KEY_META)) || {}; } catch (_) { return {}; } }
  function setMeta(m) { quiet = true; ls(KEY_META, JSON.stringify(m)); quiet = false; }
  function pref() { try { return Object.assign({ autoFull: true }, JSON.parse(ls(KEY_PREF)) || {}); } catch (_) { return { autoFull: true }; } }
  function setPref(p) { ls(KEY_PREF, JSON.stringify(p)); }
  function b64enc(str) { var bytes = new TextEncoder().encode(str), bin = ''; for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); }
  function b64dec(b64) { var bin = atob(b64.replace(/\s/g, '')), bytes = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new TextDecoder().decode(bytes); }
  function hm() { var d = new Date(); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function setStatus(s, msg) { status = { state: s, at: hm(), msg: msg || '' }; drawStatus(); }

  // ---------- GitHubとのやりとり ----------
  function req(path, opt) {
    opt = opt || {};
    return fetch(API + path + (opt.method ? '' : '?t=' + Date.now()), {
      method: opt.method || 'GET', cache: 'no-store',
      headers: { 'Authorization': 'Bearer ' + token(), 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: opt.body ? JSON.stringify(opt.body) : undefined
    });
  }
  function getFile(path) {
    return req(path).then(function (r) {
      if (r.status === 404) return null;
      if (r.status === 401 || r.status === 403) throw new Error('合鍵が使えません（期限切れか、権限が足りません）');
      if (!r.ok) throw new Error('読み込みに失敗しました（' + r.status + '）');
      return r.json().then(function (j) { return { json: JSON.parse(b64dec(j.content)), sha: j.sha }; });
    });
  }
  function putFile(path, obj, sha, msg) {
    return req(path, { method: 'PUT', body: { message: msg, content: b64enc(JSON.stringify(obj, null, 1)), sha: sha || undefined } }).then(function (r) {
      if (r.status === 409 || r.status === 422) { var e = new Error('conflict'); e.conflict = true; throw e; }
      if (r.status === 401 || r.status === 403) throw new Error('合鍵が使えません（期限切れか、書き込みの権限がありません）');
      if (!r.ok) throw new Error('保存に失敗しました（' + r.status + '）');
      return r.json().then(function (j) { return j.content.sha; });
    });
  }

  // 合鍵の確認：置き場が見えるか（読み）と、書き込みの許可があるか
  function check() {
    return fetch('https://api.github.com/repos/' + REPO, { cache: 'no-store', headers: { 'Authorization': 'Bearer ' + token(), 'Accept': 'application/vnd.github+json' } }).then(function (r) {
      if (r.status === 401) throw new Error('合鍵が使えません。貼り間違いか、合鍵の期限が切れているか、GitHubで削除されています');
      if (r.status === 404 || r.status === 403) throw new Error('この合鍵には cafe-lobby-data が許可されていません（作るときの「Only select repositories」で cafe-lobby-data を選んでください）');
      if (!r.ok) throw new Error('GitHubにつながりませんでした（' + r.status + '）。電波を確かめて、もう一度押してください');
      return r.json();
    }).then(function (j) {
      if (j.permissions && j.permissions.push === false) throw new Error('この合鍵は読むだけで、書き込みの許可がありません（Contents を「Read and write」にしてください）');
    }, function (e) { if (e instanceof TypeError) throw new Error('GitHubにつながりませんでした。電波を確かめて、もう一度押してください'); throw e; });
  }

  // 部屋の元の中身：合鍵があれば非公開の置き場から、なければサイトの見本から
  function fetchJSON(path) {
    var local = function () { return fetch(path).then(function (r) { return r.json(); }); };
    if (!token()) return local();
    return getFile(path).then(function (f) { return f ? f.json : local(); }).catch(local);
  }

  // ---------- 差分の同期 ----------
  function collect() { var s = {}; STORES.forEach(function (k) { var v = ls(k); if (v) { try { s[k] = JSON.parse(v); } catch (_) {} } }); return s; }
  function pull() {
    if (!token() || busy) return Promise.resolve(false);
    busy = true; setStatus('work');
    return getFile('data/state.json').then(function (f) {
      busy = false;
      var m = meta();
      if (!f) { setStatus('ok'); if (m.dirty) return push().then(function () { return false; }); return false; }
      var remoteAt = f.json.updatedAt || 0;
      if (m.dirty) { busy = false; return push().then(function () { return true; }); }
      if (remoteAt > (m.syncedAt || 0) || !m.syncedAt) {
        quiet = true; Object.keys(f.json.stores || {}).forEach(function (k) { if (STORES.indexOf(k) >= 0) ls(k, JSON.stringify(f.json.stores[k])); }); quiet = false;
        setMeta({ sha: f.sha, syncedAt: remoteAt, changedAt: remoteAt, dirty: false });
        setStatus('ok'); H.onPulled(); return true;
      }
      m.sha = f.sha; setMeta(m); setStatus('ok'); return false;
    }).catch(function (e) { busy = false; setStatus('err', e.message); return false; });
  }
  // 合体：置き場の中身を土台にして、この端末の中身を上から重ねる（同じ所を両方で変えたら、この端末の方を残す）
  function merge(base, mine) {
    if (Array.isArray(base) && Array.isArray(mine)) {
      if (!mine.every(function (x) { return x && typeof x === 'object' && 'id' in x; })) return mine;
      var out = mine.slice(), ids = {}; mine.forEach(function (x) { ids[x.id] = 1; });
      base.forEach(function (x) { if (x && x.id != null && !ids[x.id]) out.push(x); });
      return out;
    }
    if (base && mine && typeof base === 'object' && typeof mine === 'object' && !Array.isArray(base) && !Array.isArray(mine)) {
      var o = Object.assign({}, base); Object.keys(mine).forEach(function (k) { o[k] = k in base ? merge(base[k], mine[k]) : mine[k]; }); return o;
    }
    return mine === undefined ? base : mine;
  }
  function mergeStores(remote, local) {
    var out = {}; STORES.forEach(function (k) {
      if (k === 'cafeLobby.shelf.v1') { out[k] = local[k] || remote[k]; return; } // 棚の並びは端末の物をそのまま使う
      if (remote[k] && local[k]) out[k] = merge(remote[k], local[k]); else out[k] = local[k] || remote[k];
      if (out[k] === undefined) delete out[k];
    }); return out;
  }
  function push() {
    if (!token()) return Promise.resolve();
    if (busy) { schedulePush(1500); return Promise.resolve(); }
    busy = true; setStatus('work', '送っています…');
    var device = navigator.userAgent.indexOf('Mobile') >= 0 ? 'スマホ' : 'PC';
    var once = function (tries) {
      return getFile('data/state.json').then(function (f) {
        var m = meta(), local = collect(), stores = local, pulledNew = false;
        if (f && (f.json.updatedAt || 0) > (m.syncedAt || 0)) {          // 相手の端末が先に変えていた → 合体
          stores = mergeStores(f.json.stores || {}, local); pulledNew = true;
          quiet = true; Object.keys(stores).forEach(function (k) { ls(k, JSON.stringify(stores[k])); }); quiet = false;
        }
        var now = Date.now(), body = { updatedAt: now, device: device, stores: stores };
        return putFile('data/state.json', body, f && f.sha, '端末の変更を保存（' + device + '）').then(function (sha) {
          setMeta({ sha: sha, syncedAt: now, changedAt: now, dirty: false });
          if (pulledNew) H.onPulled();
        });
      }).catch(function (e) { if (e.conflict && tries > 0) return once(tries - 1); throw e; });
    };
    return once(2).then(function () { busy = false; setStatus('ok'); }, function (e) { busy = false; setStatus('err', e.message); });
  }
  // 「更新」ボタン：この端末に送っていない変更があれば合体して送り、なければ最新を受け取る
  function refresh() {
    if (!token()) return Promise.reject(new Error('この端末にはまだ合鍵が入っていません（右上の鍵マークから）'));
    clearTimeout(pushT);
    var p = meta().dirty ? push() : pull();
    return p.then(function () { if (status.state === 'err') throw new Error(status.msg || 'うまくいきませんでした'); });
  }
  function schedulePush(ms) { clearTimeout(pushT); pushT = setTimeout(push, ms == null ? 1500 : ms); }
  // 部屋や棚がブラウザに保存したら、それを合図に同期の予約をする（部屋のプログラムには手を入れない）
  var orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    orig.apply(this, arguments);
    if (!quiet && this === window.localStorage && STORES.indexOf(k) >= 0 && token()) {
      var m = meta(); m.dirty = true; m.changedAt = Date.now(); setMeta(m); schedulePush();
    }
  };
  document.addEventListener('visibilitychange', function () {
    if (!token()) return;
    if (document.visibilityState === 'hidden' && meta().dirty) { clearTimeout(pushT); push(); }
  });

  // ---------- 設定の小窓 ----------
  var CSS = `
  #syncSet{position:absolute;inset:0;z-index:14;background:#0c0504c8;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .2s;font-family:var(--jp)}
  #syncSet.show{opacity:1;pointer-events:auto}
  #syncSet .sb{width:calc(var(--p)*1000);background:#2a1a10;border:calc(var(--p)*2) solid #c79a55;border-radius:calc(var(--p)*18);color:#f2deb8;font-size:calc(var(--p)*21);box-shadow:0 calc(var(--p)*20) calc(var(--p)*50) #000c;padding:calc(var(--p)*26) calc(var(--p)*36);display:grid;gap:calc(var(--p)*16);transform:scale(.97);transition:transform .22s cubic-bezier(.2,.8,.3,1)}
  #syncSet.show .sb{transform:none}
  #syncSet header{display:flex;align-items:baseline;gap:calc(var(--p)*16)}
  #syncSet header b{font-size:calc(var(--p)*32);color:#f0cf8a}
  #syncSet header span{flex:1;color:#bfa47c;font-size:calc(var(--p)*18)}
  #syncSet button{border:calc(var(--p)*2) solid #c79a55;border-radius:calc(var(--p)*10);padding:calc(var(--p)*8) calc(var(--p)*22);color:#f2deb8;transition:background .15s,transform .12s}
  #syncSet button:active{transform:scale(.96)}
  #syncSet button.ok{background:#7a1e2c;border-color:#d8a75a;font-weight:700}
  #syncSet .card{background:#3a2416;border-radius:calc(var(--p)*12);padding:calc(var(--p)*18) calc(var(--p)*22);display:grid;gap:calc(var(--p)*12)}
  #syncSet h4{margin:0;font-size:calc(var(--p)*22);color:#e9c98d}
  #syncSet .row{display:flex;gap:calc(var(--p)*12);align-items:center;flex-wrap:wrap}
  #syncSet input[type=password]{flex:1;font:inherit;font-size:calc(var(--p)*20);color:#3a1e0c;background:#fffaf0;border:calc(var(--p)*2) solid #c9a97a;border-radius:calc(var(--p)*8);padding:calc(var(--p)*8) calc(var(--p)*12);user-select:text;-webkit-user-select:text}
  #syncSet .st{display:flex;align-items:center;gap:calc(var(--p)*10);font-size:calc(var(--p)*20)}
  #syncSet .st i{width:calc(var(--p)*16);height:calc(var(--p)*16);border-radius:50%;background:#777}
  #syncSet .st i.ok{background:#8fc46a}#syncSet .st i.work{background:#e6c07a;animation:syncBlink 1s infinite}#syncSet .st i.err{background:#e2604f}
  @keyframes syncBlink{50%{opacity:.3}}
  #syncSet p{margin:0;color:#c9ab7c;font-size:calc(var(--p)*17);line-height:1.6}
  #syncSet .qr{display:grid;grid-template-columns:calc(var(--p)*230) 1fr auto;gap:calc(var(--p)*18);align-items:center;background:#f4e8cf;border-radius:calc(var(--p)*10);padding:calc(var(--p)*14)}
  #syncSet .qr[hidden]{display:none}
  #syncSet .qr p{color:#4a2914}
  #syncSet .qr button{color:#4a2914;border-color:#b58e5e}
  #syncSet #syQrImg{width:calc(var(--p)*230);height:calc(var(--p)*230);background:#fff;padding:calc(var(--p)*10);box-sizing:border-box}
  #syncSet #syQrImg img,#syncSet #syQrImg canvas{width:100%!important;height:100%!important;image-rendering:pixelated}
  #syncSet label.tg{display:flex;align-items:center;gap:calc(var(--p)*12);cursor:pointer}
  #syncSet label.tg input{width:calc(var(--p)*26);height:calc(var(--p)*26);accent-color:#7a1e2c}
  `;
  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('section'); root.id = 'syncSet'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '同期と画面の設定');
    root.innerHTML = '<div class="sb"><header><b>同期と画面の設定</b><span>PCとスマホで中身をそろえる合鍵と、起動時の画面</span><button data-sy="close">閉じる</button></header>' +
      '<div class="card"><h4>合鍵（同期）</h4><div class="st" aria-live="polite"><i id="syDot"></i><span id="syMsg"></span></div>' +
      '<div class="row"><input type="password" id="syTok" autocomplete="off" spellcheck="false" placeholder="GitHubで作った合鍵（github_pat_…）を貼り付け"><button class="ok" data-sy="save">この合鍵を使う</button></div>' +
      '<div class="row"><button data-sy="now">今すぐ同期（送る・受け取る）</button><button data-sy="qr" id="syQrBtn">スマホに渡す（QRコード）</button><button data-sy="forget">この端末の合鍵を消す</button></div>' +
      '<div class="qr" id="syQr" hidden><div id="syQrImg"></div><p>スマホのカメラでこのQRコードを読み取ると、合鍵の文字が出てきます。それを「コピー」して、スマホのカフェロビーの合鍵の欄に貼ってください。読み取ったら「隠す」を押してください。</p><button data-sy="qrhide">隠す</button></div>' +
      '<p>合鍵はこの端末のブラウザの中だけに保存されます。画面には表示されません。端末ごとに別の合鍵を作っておくと、なくしたときにその端末の分だけ止められて安心です。</p></div>' +
      '<div class="card"><h4>起動時の画面</h4><label class="tg"><input type="checkbox" id="syAuto">スマホ・タブレットでは、最初にタップしたとき全画面＋横向きにする</label>' +
      '<p>ブラウザの決まりで、開いた瞬間には全画面にできません。ホーム画面に追加して開いた場合は、最初から全画面になります。</p></div></div>';
    $('stage').appendChild(root);
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) { if (e.target === root) close(); return; }
      var a = b.dataset.sy;
      if (a === 'close') close();
      if (a === 'save') {
        // コピーのときに紛れ込みやすい空白・改行・見えない文字を取り除く（スマホのメッセージアプリ経由など）
        var t = $('syTok').value.replace(/[\s\u200B-\u200D\u2060\uFEFF]/g, '');
        if (!t) { setStatus('err', '合鍵の欄が空です。コピーした合鍵を貼り付けてください'); return; }
        if (!/^(github_pat_|ghp_)/.test(t)) { setStatus('err', '貼った文字が合鍵ではないようです（github_pat_ で始まるはずです）。コピーし直してみてください'); return; }
        if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(t)) { setStatus('err', '合鍵の途中に余計な文字が入っているか、途中で切れているようです。コピーし直してみてください'); return; }
        var prev = token(); ls(KEY_TOKEN, t); setStatus('work', '合鍵を確かめています…');
        // まず読めるか → 書けるか、を確かめる。だめなら理由を出して、前の状態に戻す
        check().then(function () {
          $('syTok').value = ''; setMeta({}); $('syQrBtn').hidden = false;
          return pull().then(function (got) { if (!got) { var m = meta(); m.dirty = true; m.changedAt = Date.now(); setMeta(m); clearTimeout(pushT); push(); } });
        }).catch(function (e) { if (prev) ls(KEY_TOKEN, prev); else ls(KEY_TOKEN, null); setStatus('err', e.message); });
      }
      if (a === 'now') { if (!token()) return setStatus('off'); refresh().then(function () { H.onPulled(); }).catch(function () {}); }
      if (a === 'qr') { if (!token()) return setStatus('err', '先にこの端末に合鍵を入れてください'); showQR(); }
      if (a === 'qrhide') { $('syQr').hidden = true; $('syQrImg').innerHTML = ''; }
      if (a === 'forget') { if (!confirm('この端末の合鍵を消しますか？（中身は消えません）')) return; ls(KEY_TOKEN, null); setMeta({}); setStatus('off'); }
    });
    $('syAuto').addEventListener('change', function (e) { var p = pref(); p.autoFull = e.target.checked; setPref(p); });
  }
  function $(id) { return document.getElementById(id); }
  // QRコードの部品は、押したときに初めて読み込む（合鍵の文字は画面に出さず、QRの絵にだけする）
  function showQR() {
    var draw = function () { $('syQrImg').innerHTML = ''; new window.QRCode($('syQrImg'), { text: token(), width: 512, height: 512, correctLevel: window.QRCode.CorrectLevel.M }); $('syQr').hidden = false; };
    if (window.QRCode) return draw();
    var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    sc.onload = draw; sc.onerror = function () { setStatus('err', 'QRコードの部品を読み込めませんでした。電波を確かめてください'); };
    document.head.appendChild(sc);
  }
  function drawStatus() {
    if (!root) return;
    var t = token(), s = status.state;
    $('syDot').className = t ? s : '';
    $('syMsg').textContent = !t ? 'まだ合鍵が入っていません（この端末だけに保存しています）'
      : s === 'work' ? (status.msg || '同期しています…') : s === 'err' ? (status.msg || 'うまくいきませんでした') : '同期できています（' + status.at + '）';
  }
  function open() { if (!root) build(); $('syAuto').checked = pref().autoFull; $('syQr').hidden = true; $('syQrImg').innerHTML = ''; $('syQrBtn').hidden = !token(); drawStatus(); root.classList.add('show'); }
  function close() { root.classList.remove('show'); $('syQr').hidden = true; $('syQrImg').innerHTML = ''; }

  // ---------- 最初のタップで全画面＋横向き ----------
  function autoFullOnce() {
    var handler = function () {
      document.removeEventListener('pointerdown', handler, true);
      if (!pref().autoFull) return;
      if (!matchMedia('(pointer:coarse)').matches) return;            // PCでは勝手に全画面にしない
      if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) return;
      var d = document, el = d.documentElement, req2 = el.requestFullscreen || el.webkitRequestFullscreen;
      if (d.fullscreenElement || !req2) return;
      Promise.resolve(req2.call(el, { navigationUI: 'hide' })).then(function () {
        if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape');
      }).catch(function () {});
    };
    document.addEventListener('pointerdown', handler, true);
  }

  function init(h) { H = Object.assign(H, h || {}); autoFullOnce(); if (token()) pull(); }
  window.CafeSync = { init: init, open: open, fetchJSON: fetchJSON, pull: pull, refresh: refresh, hasKey: function () { return !!token(); } };
})();
