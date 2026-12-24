// ===== 吊り棚（ページ切り替え・アイコンの追加と編集） =====
// 棚に並ぶもの（名前・アイコン・開き方）はこのファイルの DEFAULT_ITEMS が初期値。
// アプリ内の「設定」で変えた内容は、この端末のブラウザに保存する（cafeLobby.shelf.v1）。
(function () {
  'use strict';
  var STORE = 'cafeLobby.shelf.v1';
  var A = 'https://claude.ai/artifact/';
  var PER = 6; // 1ページの数（上段3・下段3）
  var COLX = [1118, 1319, 1516];
  var ROWS = [{ y: 400, h: 167, ib: 105, ph: 56 }, { y: 610, h: 178, ib: 103, ph: 58 }];

  // 使えるアイコン（素材を足したらここに1行足す）
  var ICONS = [
    { k: 'artifacts', n: 'アーティファクト' }, { k: 'creations', n: '制作物' }, { k: 'investigators', n: '探索者' },
    { k: 'journal', n: '日記帳' }, { k: 'pc_apps', n: 'PCアプリ' }, { k: 'purchases', n: '購入品' },
    { k: 'calendar', n: 'カレンダー' }, { k: 'today', n: '今日やること' }
  ];
  // 「よく使うアーティファクト」の候補（設定で選ぶとリンクが入る）
  var PRESETS = [
    ['アーティファクト目次', '4e93GNgoMHFMBimLyUaNCg'], ['つくったもの棚', 'SgVdvUVC1zhs84TLDymLYs'], ['つくったもの喫茶', 'CUgPmCLkKKMyyCQ8hZ3smQ'],
    ['探索者ファイル v5 シネマ', 'VWfmtzNuEs8RkzubkgixjM'], ['わたしの手帳 v4', 'XyKv7YE6xFxjPNtA5oeP1L'], ['PCアプリ帳', 'J4JLQ8ZGjGWdXH4b3yRGPY'],
    ['やりたい事リスト（Doc）', 'WzXGTSZxxYJdoi39Et7XHR'], ['ドット絵の箱庭アルバム', 'N4ZiMUeBJ3CEtCP8r2LGGL'], ['ゲーム企画ノート', 'PLi6MbU5bJb43XDpRNbMoD'],
    ['アモアス会議メモ', 'P86frFd7fxjRq7Mm2ErJS8'], ['MMD手ブレカメラメーカー', 'XdXjzUvkcjKE7mksguLAXS'], ['連弾アレンジ工房', 'DGHtYhEfPD2GSeroBZaRgN'],
    ['入れたもの台帳', '8B2GCM2mpafxS46fSTjgP8'], ['ウェブデザインテンプレート図鑑', 'JrvBfcvJ35FZd9YAsYKN3v']
  ];
  var ROOMS = [['today', '今日やること'], ['month', '月間カレンダー']];

  var DEFAULT_ITEMS = [
    { id: 'artifacts', jp: 'アーティファクト', en: 'Artifacts', icon: 'artifacts', link: { type: 'url', url: A + '4e93GNgoMHFMBimLyUaNCg' } },
    { id: 'creations', jp: '制作物', en: 'Creations', icon: 'creations', link: { type: 'pick', pick: [
      { url: A + 'SgVdvUVC1zhs84TLDymLYs', name: 'つくったもの棚', when: '11月29日', what: '最初に作ったまとめ一覧。アーティファクトとツールをカテゴリ分け' },
      { url: A + 'CUgPmCLkKKMyyCQ8hZ3smQ', name: 'つくったもの喫茶', when: '12月3日', what: '「棚」をカフェ風のホームページに作り直した版（パステル絵本デザイン）' },
      { url: A + 'YJEgeWGwWU3NoX2KFUsh7g', name: 'つくったもの喫茶 見取り図', when: '12月9日', what: '「喫茶」の画面の設計図' }] } },
    { id: 'investigators', jp: '探索者', en: 'Investigators', icon: 'investigators', link: { type: 'url', url: A + 'VWfmtzNuEs8RkzubkgixjM' } },
    { id: 'journal', jp: '日記帳', en: 'Journal', icon: 'journal', link: { type: 'url', url: A + 'XyKv7YE6xFxjPNtA5oeP1L' } },
    { id: 'pc_apps', jp: 'PCアプリ', en: 'PC Apps', icon: 'pc_apps', link: { type: 'url', url: A + 'J4JLQ8ZGjGWdXH4b3yRGPY' } },
    { id: 'purchases', jp: '購入品', en: 'Purchases', icon: 'purchases', link: { type: 'soon' } },
    { id: 'table', jp: '卓カレンダー', en: 'Table Calendar', icon: 'calendar', link: { type: 'url', url: 'https://yukizakura0727.github.io/takucal/' } }
  ];

  var items = [], page = 0, busy = false, H = null, root = null;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() { try { var s = JSON.parse(localStorage.getItem(STORE)); if (Array.isArray(s) && s.length) { s.forEach(function (t) { var d = DEFAULT_ITEMS.filter(function (x) { return x.id === t.id; })[0]; if (d && t.link && t.link.type === 'soon' && d.link.type !== 'soon') t.link = clone(d.link); }); return s; } } catch (_) {} return clone(DEFAULT_ITEMS); }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(items)); } catch (_) { H.toast('このブラウザでは保存できませんでした'); } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function pages() { return Math.max(1, Math.ceil((items.length + 1) / PER)); } // +1 は「追加」の札
  // 札の幅に収まる文字の大きさ（日本語1字＝1、英数字＝0.62として数える）
  function fit(s, room, max, min) { var len = [].reduce.call(s, function (a, c) { return a + (/[ -~]/.test(c) ? .62 : 1); }, 0) || 1; return Math.max(min, Math.min(max, Math.floor(room / len * 10) / 10)); }

  // ---------- 棚を描く ----------
  function tileHTML(t, slot) {
    var r = ROWS[slot < 3 ? 0 : 1], c = COLX[slot % 3];
    var pos = 'style="--x:' + (c - 86) + ';--y:' + r.y + ';--w:172;--h:' + r.h + ';--ib:' + r.ib + ';--ph:' + r.ph + ';--fs:' + (t ? fit(t.jp, 112, 24, 13) : 20) + ';--fe:' + (t ? fit(t.en, 150, 14, 10) : 14) + ';--i:' + slot + '"';
    if (!t) return '<button class="at tile addt" data-shelf="add" ' + pos + '><i>＋</i><span>追加<small>Add</small></span></button>';
    return '<button class="at tile" data-link="' + esc(t.id) + '" ' + pos + '><img src="img/icon/' + esc(t.icon) + '.webp" alt="" draggable="false"><span>' + esc(t.jp) + '<small>' + esc(t.en) + '</small></span></button>';
  }
  function render() {
    var start = page * PER, html = '';
    for (var s = 0; s < PER; s++) { var i = start + s; if (i < items.length) html += tileHTML(items[i], s); else if (i === items.length) html += tileHTML(null, s); }
    $('tiles').innerHTML = html;
    var n = pages();
    $('shelfPager').hidden = n < 2;
    $('shelfDots').innerHTML = Array.from({ length: n }, function (_, k) { return '<i class="' + (k === page ? 'on' : '') + '"></i>'; }).join('');
    $('shelfPager').setAttribute('aria-label', '棚のページ ' + (page + 1) + ' / ' + n);
  }
  // 矢印：今の札が流れて出ていき、次の札が反対側から入ってくる（棚の板とチェーンは動かさない）
  function go(dir) {
    var n = pages(); if (busy || n < 2) return;
    busy = true;
    var out = $('tiles').querySelectorAll('.tile');
    out.forEach(function (el) { el.style.setProperty('--dx', -dir * 40); el.classList.add('tout'); });
    setTimeout(function () {
      page = (page + dir + n) % n; render();
      var inn = $('tiles').querySelectorAll('.tile');
      inn.forEach(function (el) { el.style.setProperty('--dx', dir * 40); el.classList.add('tin'); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { inn.forEach(function (el) { el.classList.remove('tin'); }); }); });
      setTimeout(function () { busy = false; }, 420);
    }, 230);
  }

  // ---------- 開き方を返す（index.html のクリック処理が使う） ----------
  function link(id) {
    var t = items.filter(function (x) { return x.id === id; })[0]; if (!t) return null;
    var L = t.link || { type: 'soon' };
    if (L.type === 'url') return { url: L.url, name: t.jp };
    if (L.type === 'room') return { room: L.room, name: t.jp };
    if (L.type === 'pick') return { pick: L.pick, name: t.jp };
    return { soon: true, name: t.jp, note: L.note };
  }

  // ---------- 設定（棚の編集） ----------
  var sel = -1, draft = null;
  function buildSettings() {
    root = document.createElement('section'); root.id = 'shelfSet'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '棚の設定');
    root.innerHTML = '<div class="ssBox"><header><b>棚の設定</b><span>アイコンの追加・並べ替え・開くものの設定</span><button class="ssX" data-ss="sync">同期と画面の設定</button><button class="ssX" data-ss="close">閉じる</button></header>' +
      '<div class="ssBody"><div class="ssList" id="ssList"></div><div class="ssEdit" id="ssEdit"></div></div></div>';
    $('stage').appendChild(root);
    root.addEventListener('click', onSet);
    root.addEventListener('input', onSetInput);
  }
  function openSettings() { if (!root) buildSettings(); sel = Math.min(Math.max(sel, 0), items.length - 1); pickItem(sel); root.classList.add('show'); }
  function closeSettings() { root.classList.remove('show'); }
  function listHTML() {
    return items.map(function (t, i) {
      var L = t.link || {}, how = L.type === 'url' ? 'アーティファクト' : L.type === 'room' ? 'カフェの部屋' : L.type === 'pick' ? '選ぶ画面' : '準備中';
      return (i % PER === 0 ? '<p class="ssPg">' + (i / PER + 1) + 'ページ目</p>' : '') +
        '<button class="ssRow' + (i === sel ? ' on' : '') + '" data-ssi="' + i + '"><img src="img/icon/' + esc(t.icon) + '.webp" alt=""><b>' + esc(t.jp) + '</b><i>' + how + '</i></button>';
    }).join('') + '<button class="ssAdd" data-ss="new">＋ アイコンを追加</button><button class="ssReset" data-ss="reset">はじめの状態に戻す</button>';
  }
  function pickItem(i) { sel = i; draft = i >= 0 ? clone(items[i]) : { id: 'u' + Date.now().toString(36), jp: '', en: '', icon: 'artifacts', link: { type: 'url', url: '' } }; drawSet(); }
  function drawSet() {
    $('ssList').innerHTML = listHTML();
    var d = draft, L = d.link || { type: 'soon' }, isNew = sel < 0;
    var types = [['url', 'アーティファクトを開く'], ['room', 'カフェの中の部屋'], ['soon', '準備中']];
    if (L.type === 'pick') types.unshift(['pick', '選ぶ画面（いまのまま）']);
    $('ssEdit').innerHTML = '<h3>' + (isNew ? '新しいアイコン' : '「' + esc(d.jp) + '」を直す') + '</h3>' +
      '<div class="ssPrev">' + '<div class="ssTile"><img src="img/icon/' + esc(d.icon) + '.webp" alt=""><span style="font-size:calc(var(--p)*' + fit(d.jp || '名前', 112, 24, 13) + ')">' + esc(d.jp || '名前') + '<small>' + esc(d.en) + '</small></span></div>' +
      '<div class="ssF"><label>名前<input type="text" id="ssJp" maxlength="10" value="' + esc(d.jp) + '" placeholder="例：アモアス"></label>' +
      '<label>下の小さい英字（空でもOK）<input type="text" id="ssEn" maxlength="18" value="' + esc(d.en) + '" placeholder="例：Among Us"></label></div></div>' +
      '<p class="ssL">アイコン</p><div class="ssIcons">' + ICONS.map(function (ic) { return '<button data-ic="' + ic.k + '" aria-pressed="' + (ic.k === d.icon) + '" title="' + ic.n + '"><img src="img/icon/' + ic.k + '.webp" alt="' + ic.n + '"></button>'; }).join('') + '</div>' +
      '<p class="ssL">押したときに開くもの</p><div class="ssSeg">' + types.map(function (t) { return '<button data-lt="' + t[0] + '" aria-pressed="' + (t[0] === L.type) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      (L.type === 'url' ? '<div class="ssF2"><select id="ssPre"><option value="">よく使うアーティファクトから選ぶ…</option>' + PRESETS.map(function (p) { return '<option value="' + A + p[1] + '"' + (L.url === A + p[1] ? ' selected' : '') + '>' + esc(p[0]) + '</option>'; }).join('') + '</select>' +
        '<label>リンク（アーティファクトの「リンクをコピー」で取れるもの）<input type="text" id="ssUrl" value="' + esc(L.url || '') + '" placeholder="https://claude.ai/artifact/…"></label><p class="ssErr" id="ssErr" aria-live="polite"></p></div>' : '') +
      (L.type === 'room' ? '<div class="ssF2"><select id="ssRoom">' + ROOMS.map(function (r) { return '<option value="' + r[0] + '"' + (L.room === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></div>' : '') +
      (L.type === 'pick' ? '<p class="ssNote">候補から選ぶ画面です（' + L.pick.map(function (p) { return esc(p.name); }).join('・') + '）。中身の変更はClaudeに頼んでください。</p>' : '') +
      (L.type === 'soon' ? '<p class="ssNote">押すと「準備中です」と出ます。' + (L.note ? esc(L.note) : '') + '</p>' : '') +
      '<div class="ssBtns">' + (isNew ? '' : '<button data-ss="up" aria-label="前へ">↑ 前へ</button><button data-ss="down" aria-label="後ろへ">↓ 後ろへ</button><button data-ss="del" class="del">消す</button>') +
      '<button data-ss="save" class="ok">' + (isNew ? '棚に追加する' : 'これで保存') + '</button></div>';
  }
  function onSetInput(e) {
    var id = e.target.id;
    if (id === 'ssJp' || id === 'ssEn') { draft[id === 'ssJp' ? 'jp' : 'en'] = e.target.value; var sp = root.querySelector('.ssTile span'); sp.style.fontSize = 'calc(var(--p)*' + fit(draft.jp || '名前', 112, 24, 13) + ')'; sp.innerHTML = esc(draft.jp || '名前') + '<small>' + esc(draft.en) + '</small>'; }
    if (id === 'ssUrl') { draft.link.url = e.target.value.trim(); $('ssErr').textContent = ''; }
    if (id === 'ssPre' && e.target.value) { draft.link.url = e.target.value; $('ssUrl').value = e.target.value; var o = e.target.selectedOptions[0]; if (!draft.jp) { draft.jp = o.textContent.replace(/（Doc）$/, '').slice(0, 10); $('ssJp').value = draft.jp; onSetInput({ target: $('ssJp') }); } }
    if (id === 'ssRoom') draft.link.room = e.target.value;
  }
  function onSet(e) {
    var b = e.target.closest('button'); if (!b) { if (e.target === root) closeSettings(); return; }
    if (b.dataset.ssi) return pickItem(+b.dataset.ssi);
    if (b.dataset.ic) { draft.icon = b.dataset.ic; return drawSet(); }
    if (b.dataset.lt) { var t = b.dataset.lt, old = draft.link || {}; draft.link = t === 'url' ? { type: 'url', url: old.url || '' } : t === 'room' ? { type: 'room', room: old.room || 'today' } : t === 'pick' ? old : { type: 'soon', note: old.note }; if (t === 'pick' && old.type !== 'pick') draft.link = clone(items[sel].link); return drawSet(); }
    var a = b.dataset.ss;
    if (a === 'close') return closeSettings();
    if (a === 'sync') { if (window.CafeSync) CafeSync.open(); return; }
    if (a === 'new') { sel = -1; return pickItem(-1); }
    if (a === 'save') {
      draft.jp = (draft.jp || '').trim(); draft.en = (draft.en || '').trim();
      if (!draft.jp) { $('ssJp').focus(); $('ssJp').placeholder = '名前を入れてください'; return; }
      if (draft.link.type === 'url' && !/^https:\/\/\S+$/.test(draft.link.url || '')) { $('ssErr').textContent = 'https:// で始まるリンクを入れてください'; $('ssUrl').focus(); return; }
      if (sel < 0) { items.push(draft); sel = items.length - 1; } else items[sel] = draft;
      save(); render(); pickItem(sel); H.toast('棚を保存しました'); return;
    }
    if (a === 'del') { if (!confirm('「' + items[sel].jp + '」を棚から消しますか？')) return; items.splice(sel, 1); save(); page = Math.min(page, pages() - 1); render(); pickItem(Math.min(sel, items.length - 1)); return; }
    if (a === 'up' || a === 'down') { var j = sel + (a === 'up' ? -1 : 1); if (j < 0 || j >= items.length) return; var x = items[sel]; items[sel] = items[j]; items[j] = x; sel = j; save(); render(); return drawSet(); }
    if (a === 'reset') { if (!confirm('棚をはじめの状態に戻しますか？（足したアイコンは消えます）')) return; items = clone(DEFAULT_ITEMS); save(); page = 0; render(); pickItem(0); return; }
  }

  var CSS = `
  .tile{transition:opacity .2s ease-out,transform .26s cubic-bezier(.2,.8,.3,1);transition-delay:calc(var(--i,0)*28ms)}
  .tile.tout{opacity:0;transform:translateX(calc(var(--p)*var(--dx)));transition:opacity .16s ease-in,transform .2s cubic-bezier(.5,0,.9,.4);transition-delay:calc(var(--i,0)*18ms)}
  .tile.tin{opacity:0;transform:translateX(calc(var(--p)*var(--dx)));transition:none}
  .tile span{font-size:calc(var(--p)*var(--fs,24))}
  .tile small{font-size:calc(var(--p)*var(--fe,14));max-width:100%;overflow:hidden;text-overflow:ellipsis}
  .tile.addt i{position:absolute;left:calc(var(--p)*36);right:calc(var(--p)*36);top:calc(var(--p)*14);height:calc(var(--p)*80);border:calc(var(--p)*3) dashed #e4c78fb0;border-radius:calc(var(--p)*16);display:grid;place-items:center;font-style:normal;font-size:calc(var(--p)*44);color:#f3e1bd;background:#2a160d66;transition:background .15s}
  .tile.addt:hover i{background:#2a160daa}
  #shelfPager{position:absolute;left:calc(var(--p)*1196);top:calc(var(--p)*806);width:calc(var(--p)*240);height:calc(var(--p)*50);display:flex;align-items:center;justify-content:space-between;pointer-events:auto}
  #shelfPager[hidden]{display:none}
  #shelfPager button{width:calc(var(--p)*50);height:calc(var(--p)*50);border-radius:50%;background:radial-gradient(circle at 40% 35%,#f6d58e,#b07a2a 70%,#7a4e18);box-shadow:0 calc(var(--p)*3) calc(var(--p)*6) #0009,inset 0 0 0 calc(var(--p)*2) #ffe7b066;display:grid;place-items:center;color:#3a1e0c;font-size:calc(var(--p)*28);font-weight:900;transition:transform .12s,filter .15s}
  #shelfPager button:hover{filter:brightness(1.08)}
  #shelfPager button:active{transform:scale(.9)}
  #shelfDots{display:flex;gap:calc(var(--p)*10)}
  #shelfDots i{width:calc(var(--p)*12);height:calc(var(--p)*12);border-radius:50%;background:#f3e1bd55;box-shadow:0 1px 2px #0008;transition:background .2s,transform .2s}
  #shelfDots i.on{background:#f6d58e;transform:scale(1.25)}
  #shelfSet{position:absolute;inset:0;z-index:13;background:#0c0504c8;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .2s;font-family:var(--jp)}
  #shelfSet.show{opacity:1;pointer-events:auto}
  #shelfSet .ssBox{width:calc(var(--p)*1380);height:calc(var(--p)*820);background:#2a1a10;border:calc(var(--p)*2) solid #c79a55;border-radius:calc(var(--p)*18);display:flex;flex-direction:column;color:#f2deb8;font-size:calc(var(--p)*21);box-shadow:0 calc(var(--p)*20) calc(var(--p)*50) #000c;transform:scale(.97);transition:transform .22s cubic-bezier(.2,.8,.3,1)}
  #shelfSet.show .ssBox{transform:none}
  #shelfSet header{display:flex;align-items:baseline;gap:calc(var(--p)*18);padding:calc(var(--p)*22) calc(var(--p)*30);border-bottom:1px solid #6b4a2a}
  #shelfSet header b{font-size:calc(var(--p)*32);color:#f0cf8a}
  #shelfSet header span{flex:1;color:#bfa47c;font-size:calc(var(--p)*18)}
  #shelfSet .ssX{border:1px solid #c79a55;border-radius:calc(var(--p)*20);padding:calc(var(--p)*6) calc(var(--p)*22)}
  #shelfSet .ssBody{flex:1;display:grid;grid-template-columns:calc(var(--p)*430) 1fr;min-height:0}
  #shelfSet .ssList{overflow-y:auto;padding:calc(var(--p)*16) calc(var(--p)*20);border-right:1px solid #4d331d;display:flex;flex-direction:column;gap:calc(var(--p)*8)}
  #shelfSet .ssPg{margin:calc(var(--p)*8) 0 0;color:#e9c98d;font-size:calc(var(--p)*17)}
  #shelfSet .ssRow{display:grid;grid-template-columns:calc(var(--p)*56) 1fr auto;align-items:center;gap:calc(var(--p)*12);padding:calc(var(--p)*8) calc(var(--p)*12);border-radius:calc(var(--p)*10);background:#3a2416;text-align:left;transition:background .15s}
  #shelfSet .ssRow.on{background:#f4e8cf;color:#4a2914}
  #shelfSet .ssRow img{width:100%;height:calc(var(--p)*44);object-fit:contain}
  #shelfSet .ssRow i{font-style:normal;font-size:calc(var(--p)*15);color:#c9ab7c}
  #shelfSet .ssRow.on i{color:#8a6a4a}
  #shelfSet .ssAdd{margin-top:calc(var(--p)*10);height:calc(var(--p)*54);border-radius:calc(var(--p)*10);border:calc(var(--p)*2) dashed #c79a55;color:#f0cf8a}
  #shelfSet .ssReset{margin-top:auto;padding-top:calc(var(--p)*14);color:#a98c64;font-size:calc(var(--p)*16)}
  #shelfSet .ssEdit{overflow-y:auto;padding:calc(var(--p)*18) calc(var(--p)*34) 0;display:flex;flex-direction:column;gap:calc(var(--p)*10)}
  #shelfSet h3{margin:0;font-size:calc(var(--p)*26);color:#f0cf8a}
  #shelfSet .ssPrev{display:flex;gap:calc(var(--p)*30);align-items:flex-start}
  #shelfSet .ssTile{position:relative;flex:none;width:calc(var(--p)*172);height:calc(var(--p)*167)}
  #shelfSet .ssTile img{position:absolute;left:calc(var(--p)*11);width:calc(var(--p)*150);top:0;height:calc(var(--p)*105);object-fit:contain;object-position:50% 100%}
  #shelfSet .ssTile span{position:absolute;left:0;right:0;bottom:0;height:calc(var(--p)*56);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#3e2111;font-weight:700;line-height:1.05;white-space:nowrap;background:#f4e3c3;border-radius:calc(var(--p)*12);box-shadow:inset 0 0 0 calc(var(--p)*2) #c79a55}
  #shelfSet .ssTile small{font-family:var(--en);font-size:calc(var(--p)*14);color:#5a3820}
  #shelfSet .ssF{flex:1;display:grid;gap:calc(var(--p)*12)}
  #shelfSet label{display:grid;gap:calc(var(--p)*6);color:#d9c19a;font-size:calc(var(--p)*18)}
  #shelfSet input[type=text],#shelfSet select{font:inherit;font-size:calc(var(--p)*22);color:#3a1e0c;background:#fffaf0;border:calc(var(--p)*2) solid #c9a97a;border-radius:calc(var(--p)*8);padding:calc(var(--p)*8) calc(var(--p)*12);user-select:text;-webkit-user-select:text}
  #shelfSet .ssL{margin:calc(var(--p)*6) 0 0;color:#e9c98d;font-size:calc(var(--p)*18)}
  #shelfSet .ssIcons{display:flex;flex-wrap:wrap;gap:calc(var(--p)*10)}
  #shelfSet .ssIcons button{width:calc(var(--p)*84);height:calc(var(--p)*68);border-radius:calc(var(--p)*10);background:#3a2416;border:calc(var(--p)*2) solid transparent;padding:calc(var(--p)*6);transition:border-color .15s,background .15s}
  #shelfSet .ssIcons button[aria-pressed=true]{border-color:#f0cf8a;background:#5a3a22}
  #shelfSet .ssIcons img{width:100%;height:100%;object-fit:contain}
  #shelfSet .ssSeg{display:flex;flex-wrap:wrap;gap:calc(var(--p)*10)}
  #shelfSet .ssSeg button{padding:calc(var(--p)*10) calc(var(--p)*20);border-radius:calc(var(--p)*24);border:calc(var(--p)*2) solid #c79a55;color:#f2deb8}
  #shelfSet .ssSeg button[aria-pressed=true]{background:#f4e8cf;color:#4a2914}
  #shelfSet .ssF2{display:grid;gap:calc(var(--p)*10)}
  #shelfSet .ssNote{margin:0;color:#bfa47c;font-size:calc(var(--p)*18);line-height:1.6}
  #shelfSet .ssErr{margin:0;color:#ff9a8a;font-size:calc(var(--p)*17);min-height:1em}
  #shelfSet .ssBtns{display:flex;gap:calc(var(--p)*12);margin-top:auto;padding:calc(var(--p)*12) 0 calc(var(--p)*4);position:sticky;bottom:0;background:#2a1a10;box-shadow:0 calc(var(--p)*-10) calc(var(--p)*12) #2a1a10}
  #shelfSet .ssBtns button{height:calc(var(--p)*54);padding:0 calc(var(--p)*24);border-radius:calc(var(--p)*10);border:calc(var(--p)*2) solid #6b4a2a;color:#e9d4ae}
  #shelfSet .ssBtns .del{color:#ffb0a8;border-color:#7a3a34}
  #shelfSet .ssBtns .ok{margin-left:auto;background:#7a1e2c;border-color:#d8a75a;color:#f6e5c3;font-weight:700}
  `;

  function init(h) {
    H = h;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    items = load();
    var pager = document.createElement('div'); pager.id = 'shelfPager';
    pager.innerHTML = '<button data-shelf="prev" aria-label="前の棚">‹</button><div id="shelfDots"></div><button data-shelf="next" aria-label="次の棚">›</button>';
    $('rack').appendChild(pager);
    $('rack').addEventListener('click', function (e) {
      var b = e.target.closest('[data-shelf]'); if (!b) return;
      var a = b.dataset.shelf;
      if (a === 'prev') go(-1); else if (a === 'next') go(1); else if (a === 'add') { openSettings(); pickItem(-1); }
    });
    render();
  }
  function reload() { items = load(); page = Math.min(page, pages() - 1); render(); }
  window.Shelf = { init: init, link: link, openSettings: openSettings, reload: reload };
})();
