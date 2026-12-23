// ===== 今日やることの部屋 =====
// 部屋を開いたときに初めて読み込まれる（ホームの重さは変わらない）。
// 中身の元：data/today.json（Claudeが月曜に書き換えるのはこのファイルだけ）
// この端末で変えたこと（チェック・進み具合・追加や修正）は「差分」だけをブラウザ内に保存する。
(function () {
  'use strict';
  var STORE = 'cafeLobby.today.v1';
  var DOC_URL = 'https://claude.ai/artifact/WzXGTSZxxYJdoi39Et7XHR';
  var WD = ['日', '月', '火', '水', '木', '金', '土'];
  var seed = null, diff = null, viewDate = '', filter = 'all', root = null, stage = null, onCloseCb = null;

  // ---------- 日付 ----------
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function today() { return ymd(new Date()); }
  function isRest(s) { var w = parse(s).getDay(); return w === 0 || w === 6 || (seed.week.rest || []).indexOf(s) >= 0; }
  function workLeft(from, end) { var n = 0; for (var s = from; s <= end; s = addDays(s, 1)) if (!isRest(s)) n++; return n; }
  function jpDate(s) { var d = parse(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WD[d.getDay()] + '）'; }
  function md(s) { var d = parse(s); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function hm() { var d = new Date(); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }

  // ---------- 保存（差分だけ） ----------
  function load() { try { diff = JSON.parse(localStorage.getItem(STORE)) || null; } catch (_) { diff = null; } diff = diff || {}; ['goals', 'state', 'edits', 'added', 'removed'].forEach(function (k) { diff[k] = diff[k] || {}; }); }
  var saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(STORE, JSON.stringify(diff)); } catch (_) {} }, 600); }

  // ---------- 中身を組み立てる（元の中身＋差分） ----------
  function tasksOf(date) {
    var base = (seed.days[date] || []).concat(diff.added[date] || []);
    return base.filter(function (t) { return !diff.removed[t.id]; }).map(function (t) {
      var o = Object.assign({}, t, diff.edits[t.id] || {}, diff.state[t.id] || {});
      return o;
    });
  }
  function goals() {
    return seed.goals.map(function (g) {
      var d = diff.goals[g.id] || {}, o = Object.assign({}, g);
      if (typeof d.progress === 'number') o.progress = d.progress;
      // その日の始まりの進み具合を覚えておき、今日の目安を出す
      var real = today();
      if (!d.base || d.base.date !== real) { d.base = { date: real, value: o.progress }; diff.goals[g.id] = d; save(); }
      var base = viewDate === real ? d.base.value : o.progress;
      var left = workLeft(viewDate > real ? viewDate : real, g.end);
      o.need = o.progress >= 100 ? 0 : left > 0 ? Math.ceil((100 - base) / left) : Math.max(0, 100 - base);
      o.doneToday = viewDate === real ? Math.max(0, o.progress - base) : 0;
      o.left = left;
      return o;
    });
  }

  // ---------- 見た目 ----------
  var CSS = `
  #rmToday{position:absolute;inset:0;z-index:12;font-family:var(--jp);color:#f6e5c3;opacity:0;pointer-events:none;transform:translateY(calc(var(--p)*10));transition:opacity .22s ease-out,transform .26s cubic-bezier(.2,.8,.3,1)}
  #rmToday.show{opacity:1;pointer-events:auto;transform:none}
  #rmToday .shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,#1a0c08a8 0%,#120806e0 70%,#0c0504f2 100%)}
  .room-open #nav,.room-open #util,.room-open #dev{opacity:0!important;pointer-events:none!important}
  #rmToday .a{position:absolute;left:calc(var(--p)*var(--x));top:calc(var(--p)*var(--y));width:calc(var(--p)*var(--w));height:calc(var(--p)*var(--h))}
  #rmToday .pill{border:calc(var(--p)*2) solid #c79a55;border-radius:calc(var(--p)*30);background:#2a160dcc;display:flex;align-items:center;justify-content:center;gap:calc(var(--p)*10);font-size:calc(var(--p)*24);color:#f2deb8;transition:background .15s,transform .12s}
  #rmToday .pill:hover{background:#3a2014}
  #rmToday .pill:active{transform:scale(.96)}
  #rmToday .ttl{text-align:center}
  #rmToday .ttl b{display:block;font-size:calc(var(--p)*56);font-weight:700;letter-spacing:.08em;color:#f8e8c8;text-shadow:0 2px 6px #000a;line-height:1.15}
  #rmToday .ttl i{display:flex;align-items:center;justify-content:center;gap:calc(var(--p)*14);font-style:normal;font-family:var(--en);font-size:calc(var(--p)*26);color:#d8a75a}
  #rmToday .ttl i::before,#rmToday .ttl i::after{content:"";width:calc(var(--p)*80);height:1px;background:#d8a75a}
  #rmToday .vline{background:#c79a5599}
  #rmToday .date{display:flex;align-items:center;gap:calc(var(--p)*12);font-size:calc(var(--p)*34)}
  #rmToday .date svg{width:calc(var(--p)*34);height:calc(var(--p)*34);stroke:#e6c07a;fill:none;stroke-width:1.8}
  #rmToday .date button{font-size:calc(var(--p)*30);color:#d8a75a;padding:0 calc(var(--p)*8);transition:transform .12s}
  #rmToday .date button:active{transform:scale(.85)}
  #rmToday .date .now{font-size:calc(var(--p)*18);border:1px solid #c79a55;border-radius:calc(var(--p)*14);padding:calc(var(--p)*2) calc(var(--p)*12);color:#e6c07a}
  /* クリップボード */
  #rmToday .board{background:#4a2616;border-radius:calc(var(--p)*16);box-shadow:0 calc(var(--p)*12) calc(var(--p)*30) #000c,inset 0 0 0 calc(var(--p)*3) #6b3a22;padding:calc(var(--p)*20)}
  #rmToday .paper{position:relative;height:100%;background:#f4e8cf;border-radius:calc(var(--p)*6);box-shadow:inset 0 0 calc(var(--p)*30) #c9a97a66;color:#4a2914;padding:calc(var(--p)*78) calc(var(--p)*34) calc(var(--p)*28);display:flex;flex-direction:column}
  #rmToday .paper::before{content:"";position:absolute;inset:calc(var(--p)*12);border:1px solid #b58e5e;border-radius:calc(var(--p)*4);pointer-events:none}
  #rmToday .orn{position:absolute;font-size:calc(var(--p)*30);color:#b58e5e;line-height:1}
  #rmToday .clip{position:absolute;left:50%;top:calc(var(--p)*-40);transform:translateX(-50%);width:calc(var(--p)*230);height:calc(var(--p)*92)}
  #rmToday .clip::before{content:"";position:absolute;left:calc(var(--p)*30);right:calc(var(--p)*30);bottom:0;height:calc(var(--p)*46);border-radius:calc(var(--p)*10) calc(var(--p)*10) calc(var(--p)*4) calc(var(--p)*4);background:linear-gradient(#f0c873,#b07a2a 60%,#8a5a1c);box-shadow:0 calc(var(--p)*4) calc(var(--p)*8) #0008}
  #rmToday .clip::after{content:"";position:absolute;left:50%;top:0;transform:translateX(-50%);width:calc(var(--p)*84);height:calc(var(--p)*64);border-radius:50% 50% calc(var(--p)*8) calc(var(--p)*8);background:radial-gradient(circle at 50% 38%,#4a2616 0 calc(var(--p)*13),transparent calc(var(--p)*14)),linear-gradient(#f0c873,#a8742a)}
  #rmToday .thead{display:grid;grid-template-columns:calc(var(--p)*54) calc(var(--p)*78) 1fr;font-size:calc(var(--p)*20);color:#7a5a3a;padding-bottom:calc(var(--p)*10);border-bottom:1px solid #c9a97a}
  #rmToday .thead span:last-child{text-align:center}
  #rmToday .list{flex:1;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#c9a97a transparent}
  #rmToday .row{display:grid;grid-template-columns:calc(var(--p)*54) calc(var(--p)*78) 1fr auto;align-items:center;min-height:calc(var(--p)*80);border-bottom:1px solid #d9c3a0;gap:0 calc(var(--p)*4);transition:opacity .2s}
  #rmToday .row.done{opacity:.55}
  #rmToday .row.done .tx{text-decoration:line-through;text-decoration-color:#7a1e2c88}
  #rmToday .ck{width:calc(var(--p)*34);height:calc(var(--p)*34);border:calc(var(--p)*2.5) solid #6b4a2a;border-radius:calc(var(--p)*5);background:#fffaf0;display:grid;place-items:center;transition:background .15s,transform .12s}
  #rmToday .ck:active{transform:scale(.88)}
  #rmToday .ck svg{width:72%;height:72%;stroke:#f6e5c3;stroke-width:3.2;fill:none;opacity:0;transition:opacity .15s}
  #rmToday .on .ck,#rmToday .ck.on{background:#6b4a2a}
  #rmToday .on .ck svg,#rmToday .ck.on svg{opacity:1}
  #rmToday .bd{width:calc(var(--p)*62);height:calc(var(--p)*40);border-radius:calc(var(--p)*8);display:grid;place-items:center;font-size:calc(var(--p)*22);font-weight:700;color:#f6e5c3;box-shadow:inset 0 0 0 calc(var(--p)*2) #ffffff33}
  #rmToday .p高{background:#7a1e2c}#rmToday .p中{background:#a8743c}#rmToday .p低{background:#4f6b34}
  #rmToday .tx{text-align:left;font-size:calc(var(--p)*25);font-weight:700;line-height:1.35;padding:calc(var(--p)*8) 0}
  #rmToday .tx small{display:inline-block;margin-left:calc(var(--p)*8);font-size:calc(var(--p)*15);font-weight:500;background:#e6d3ae;color:#5a3820;border-radius:calc(var(--p)*10);padding:0 calc(var(--p)*8);vertical-align:middle}
  #rmToday .tm{display:flex;align-items:center;gap:calc(var(--p)*6);font-size:calc(var(--p)*19);color:#5a3820;white-space:nowrap;padding-left:calc(var(--p)*8)}
  #rmToday .tm svg,#rmToday .cl svg{width:calc(var(--p)*20);height:calc(var(--p)*20);stroke:currentColor;fill:none;stroke-width:2}
  #rmToday .empty{padding:calc(var(--p)*40) 0;text-align:center;color:#8a6a4a;font-size:calc(var(--p)*22);line-height:1.8}
  #rmToday .add{margin-top:calc(var(--p)*18);height:calc(var(--p)*64);border-radius:calc(var(--p)*12);background:#7a1e2c;color:#f6e5c3;font-size:calc(var(--p)*28);font-weight:700;letter-spacing:.06em;box-shadow:inset 0 0 0 calc(var(--p)*2) #d8a75a,0 calc(var(--p)*4) calc(var(--p)*8) #0005;transition:transform .12s,background .15s}
  #rmToday .add:hover{background:#8a2534}
  #rmToday .add:active{transform:scale(.97)}
  /* 右側 */
  #rmToday .prog{border:calc(var(--p)*2) solid #c79a55;border-radius:calc(var(--p)*10);background:#2a160dd9;display:flex;align-items:center;gap:calc(var(--p)*26);padding:0 calc(var(--p)*40)}
  #rmToday .prog b{font-size:calc(var(--p)*44);font-weight:700;white-space:nowrap}
  #rmToday .prog b span{font-size:calc(var(--p)*26)}
  #rmToday .bar{flex:1;height:calc(var(--p)*24);border:calc(var(--p)*2) solid #c79a55;border-radius:calc(var(--p)*14);background:#1a0c08;overflow:hidden}
  #rmToday .bar i{display:block;height:100%;width:0;background:linear-gradient(#ffd98a,#e6a63c);border-radius:inherit;transition:width .4s cubic-bezier(.2,.8,.3,1)}
  #rmToday .chips{display:flex;gap:calc(var(--p)*30);justify-content:center}
  #rmToday .chip{width:calc(var(--p)*152);height:calc(var(--p)*46);border-radius:calc(var(--p)*24);border:calc(var(--p)*2) solid #c79a55;background:#2a160dcc;font-size:calc(var(--p)*23);color:#f2deb8;transition:background .15s,color .15s}
  #rmToday .chip[aria-pressed=true]{background:#f4e8cf;color:#4a2914;box-shadow:0 0 0 calc(var(--p)*3) #d8a75a55}
  #rmToday .card{border-radius:calc(var(--p)*12);border:calc(var(--p)*2.5) solid #c79a55;box-shadow:0 calc(var(--p)*8) calc(var(--p)*20) #000a;padding:calc(var(--p)*26) calc(var(--p)*24) calc(var(--p)*16);display:flex;flex-direction:column}
  #rmToday .card.red{background:#6e1d28}#rmToday .card.grn{background:#4c5528}
  #rmToday .card::before{content:"";position:absolute;left:50%;top:calc(var(--p)*-14);transform:translateX(-50%);width:calc(var(--p)*64);height:calc(var(--p)*22);border-radius:calc(var(--p)*6);background:linear-gradient(#f0c873,#a8742a);box-shadow:0 calc(var(--p)*2) calc(var(--p)*4) #0008}
  #rmToday .ch{text-align:center;padding-bottom:calc(var(--p)*12);border-bottom:1px solid #d8a75a88}
  #rmToday .ch b{display:block;font-size:calc(var(--p)*34);letter-spacing:.12em}
  #rmToday .ch i{font-style:normal;font-family:var(--en);font-size:calc(var(--p)*20);color:#e6c07a}
  #rmToday .cl{flex:1;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#d8a75a55 transparent}
  #rmToday .gl{width:100%;text-align:left;padding:calc(var(--p)*12) calc(var(--p)*4);border-bottom:1px solid #d8a75a44;display:grid;gap:calc(var(--p)*6);transition:background .15s}
  #rmToday .gl:hover{background:#ffffff0d}
  #rmToday .gl .gn{font-size:calc(var(--p)*20);line-height:1.4;font-weight:700}
  #rmToday .gl .star{display:inline-block;background:#e6a63c;color:#3a1a08;border-radius:calc(var(--p)*10);font-size:calc(var(--p)*15);padding:0 calc(var(--p)*8);margin-right:calc(var(--p)*6);vertical-align:middle}
  #rmToday .gl .gb{height:calc(var(--p)*10);border-radius:calc(var(--p)*6);background:#2a0c10;overflow:hidden;position:relative}
  #rmToday .gl .gb i{position:absolute;left:0;top:0;bottom:0;background:#e6c07a;border-radius:inherit;transition:width .4s}
  #rmToday .gl .gb u{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(45deg,#ffd98a66 0 calc(var(--p)*4),transparent 0 calc(var(--p)*8));text-decoration:none}
  #rmToday .gl .gm{display:flex;justify-content:space-between;font-size:calc(var(--p)*16);color:#f0d6a8}
  #rmToday .dn{display:grid;grid-template-columns:calc(var(--p)*44) 1fr;align-items:center;padding:calc(var(--p)*12) 0;border-bottom:1px solid #d8a75a44}
  #rmToday .dn .ck{background:#f4e8cf;border-color:#f4e8cf}
  #rmToday .dn .ck svg{stroke:#4c5528;opacity:1}
  #rmToday .dn p{margin:0;font-size:calc(var(--p)*20);line-height:1.4}
  #rmToday .dn span{display:flex;align-items:center;gap:calc(var(--p)*6);font-size:calc(var(--p)*16);color:#e6dcae}
  #rmToday .cempty{padding:calc(var(--p)*30) 0;text-align:center;color:#e6dcaecc;font-size:calc(var(--p)*18);line-height:1.7}
  /* マスターのひとこと */
  #rmToday .say{display:flex;align-items:center;gap:calc(var(--p)*18);background:#f4e8cf;color:#4a2914;border-radius:calc(var(--p)*16);padding:0 calc(var(--p)*30);box-shadow:0 calc(var(--p)*6) calc(var(--p)*16) #0009,inset 0 0 0 calc(var(--p)*2) #c79a55;font-size:calc(var(--p)*22);line-height:1.5;font-weight:500}
  #rmToday .say::before{content:"";position:absolute;left:calc(var(--p)*-16);top:50%;transform:translateY(-50%);border:calc(var(--p)*12) solid transparent;border-right:calc(var(--p)*18) solid #f4e8cf;border-left:0}
  #rmToday .say b{color:#7a1e2c}
  #rmToday .say .who{flex:none;font-family:var(--en);font-size:calc(var(--p)*18);color:#9a6a3a;border-right:1px solid #c9a97a;padding-right:calc(var(--p)*16)}
  /* 入力の小窓 */
  #rmToday .dlg{position:absolute;inset:0;z-index:5;background:#0c0504b8;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .18s}
  #rmToday .dlg.show{opacity:1;pointer-events:auto}
  #rmToday .dbox{width:calc(var(--p)*760);background:#f4e8cf;color:#4a2914;border-radius:calc(var(--p)*16);padding:calc(var(--p)*30) calc(var(--p)*40);box-shadow:0 calc(var(--p)*20) calc(var(--p)*40) #000c,inset 0 0 0 calc(var(--p)*3) #c79a55;display:grid;gap:calc(var(--p)*16);font-size:calc(var(--p)*22);transform:scale(.97);transition:transform .2s cubic-bezier(.2,.8,.3,1)}
  #rmToday .dlg.show .dbox{transform:none}
  #rmToday .dbox h3{margin:0;font-size:calc(var(--p)*30);color:#7a1e2c}
  #rmToday .dbox label{display:grid;gap:calc(var(--p)*6);color:#6b4a2a;font-size:calc(var(--p)*19)}
  #rmToday .dbox input[type=text],#rmToday .dbox select{font:inherit;font-size:calc(var(--p)*24);color:#3a1e0c;background:#fffaf0;border:calc(var(--p)*2) solid #c9a97a;border-radius:calc(var(--p)*8);padding:calc(var(--p)*8) calc(var(--p)*12);user-select:text;-webkit-user-select:text}
  #rmToday .dbox input[type=range]{accent-color:#7a1e2c;height:calc(var(--p)*30)}
  #rmToday .seg{display:flex;gap:calc(var(--p)*12)}
  #rmToday .seg button{flex:1;height:calc(var(--p)*48);border-radius:calc(var(--p)*10);border:calc(var(--p)*2) solid #c9a97a;font-weight:700;color:#6b4a2a}
  #rmToday .seg button[aria-pressed=true]{color:#f6e5c3;border-color:transparent}
  #rmToday .seg button[aria-pressed=true][data-v=高]{background:#7a1e2c}#rmToday .seg button[aria-pressed=true][data-v=中]{background:#a8743c}#rmToday .seg button[aria-pressed=true][data-v=低]{background:#4f6b34}
  #rmToday .dbtn{display:flex;gap:calc(var(--p)*14);justify-content:flex-end;margin-top:calc(var(--p)*6)}
  #rmToday .dbtn button{height:calc(var(--p)*54);padding:0 calc(var(--p)*30);border-radius:calc(var(--p)*10);font-weight:700;border:calc(var(--p)*2) solid #c9a97a;color:#6b4a2a}
  #rmToday .dbtn .ok{background:#7a1e2c;color:#f6e5c3;border-color:#7a1e2c}
  #rmToday .dbtn .del{margin-right:auto;color:#a3303c;border-color:#d9a0a0}
  #rmToday .pv{font-size:calc(var(--p)*44);font-weight:700;color:#7a1e2c;text-align:center}
  #rmToday .hint{font-size:calc(var(--p)*17);color:#8a6a4a;line-height:1.6;margin:0}
  `;

  var ICO = {
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M12 14h2M16 14h0"/></svg>'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('section'); root.id = 'rmToday'; root.setAttribute('aria-label', '今日やること');
    root.innerHTML =
      '<div class="shade"></div>' +
      '<button class="a pill" data-act="home" style="--x:24;--y:20;--w:200;--h:56">‹ ホームへ</button>' +
      '<div class="a ttl" style="--x:500;--y:18;--w:410;--h:110"><b>今日やること</b><i>Today</i></div>' +
      '<div class="a vline" style="--x:930;--y:40;--w:1.5;--h:70"></div>' +
      '<div class="a date" style="--x:960;--y:46;--w:520;--h:56">' + ICO.cal + '<button data-act="prev" aria-label="前の日">‹</button><span id="rtDate"></span><button data-act="next" aria-label="次の日">›</button><button class="now" data-act="now" hidden>今日へ</button></div>' +
      '<button class="a pill" data-act="doc" style="--x:1468;--y:20;--w:180;--h:56;font-size:calc(var(--p)*20)">元のDocを開く</button>' +
      '<button class="a pill" data-act="refresh" id="rtRef" style="--x:1468;--y:84;--w:180;--h:48;font-size:calc(var(--p)*20)">↻ 更新</button>' +
      '<div class="a board" style="--x:150;--y:138;--w:660;--h:780"><div class="paper">' +
        '<div class="clip"></div><span class="orn" style="right:calc(var(--p)*22);top:calc(var(--p)*20)">❦</span><span class="orn" style="left:calc(var(--p)*22);bottom:calc(var(--p)*18);transform:scaleX(-1)">❦</span>' +
        '<div class="thead"><span></span><span>優先度</span><span>タスク</span></div>' +
        '<div class="list" id="rtList"></div>' +
        '<button class="add" data-act="add">＋ タスクを追加</button>' +
      '</div></div>' +
      '<div class="a prog" style="--x:850;--y:150;--w:720;--h:80"><b id="rtCount"></b><div class="bar"><i id="rtBar"></i></div></div>' +
      '<div class="a chips" style="--x:850;--y:256;--w:720;--h:46"><button class="chip" data-f="all">すべて</button><button class="chip" data-f="todo">未完了</button><button class="chip" data-f="done">完了</button></div>' +
      '<div class="a card red" style="--x:850;--y:330;--w:352;--h:392"><div class="ch"><b>今週の目標</b><i>This Week</i></div><div class="cl" id="rtGoals"></div></div>' +
      '<div class="a card grn" style="--x:1218;--y:330;--w:352;--h:392"><div class="ch"><b>完了</b><i>Completed</i></div><div class="cl" id="rtDone"></div></div>' +
      '<div class="a say" style="--x:866;--y:752;--w:704;--h:110"><span class="who">Master</span><span id="rtSay"></span></div>' +
      '<div class="dlg" id="rtDlg" role="dialog" aria-modal="true"><div class="dbox" id="rtBox"></div></div>';
    stage.appendChild(root);
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('show')) { if ($('rtDlg').classList.contains('show')) closeDlg(); else close(); } });
  }
  function $(id) { return document.getElementById(id); }

  // ---------- 描く ----------
  function render() {
    var real = today(), list = tasksOf(viewDate), gs = goals();
    $('rtDate').textContent = jpDate(viewDate);
    root.querySelector('[data-act=now]').hidden = viewDate === real;
    var done = list.filter(function (t) { return t.done; });
    $('rtCount').innerHTML = done.length + '<span> / </span>' + list.length + '<span> 完了</span>';
    $('rtBar').style.width = (list.length ? done.length / list.length * 100 : 0) + '%';
    root.querySelectorAll('[data-f]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === filter)); });
    var order = { '高': 0, '中': 1, '低': 2 };
    var shown = list.filter(function (t) { return filter === 'all' || (filter === 'done' ? t.done : !t.done); })
      .sort(function (a, b) { return (!!a.done - !!b.done) || (order[a.pri] - order[b.pri]); });
    $('rtList').innerHTML = shown.length ? shown.map(function (t) {
      return '<div class="row' + (t.done ? ' done on' : '') + '"><button class="ck" data-ck="' + t.id + '" aria-label="' + esc(t.text) + (t.done ? ' 完了を取り消す' : ' 完了にする') + '">' + ICO.check + '</button>' +
        '<span class="bd p' + esc(t.pri) + '">' + esc(t.pri) + '</span>' +
        '<button class="tx" data-ed="' + t.id + '">' + esc(t.text) + (t.who === 'claude' ? '<small>Claudeにお任せ</small>' : '') + '</button>' +
        (t.time ? '<span class="tm">' + ICO.clock + esc(t.time) + '</span>' : '<span></span>') + '</div>';
    }).join('') : '<div class="empty">' + (list.length ? 'ここに当てはまるものはありません' : (isRest(viewDate) ? '今日はお休みの日です。<br>やりたくなったら「タスクを追加」から。' : 'まだ予定がありません。<br>「タスクを追加」から書けます。')) + '</div>';

    var star = null;
    gs.forEach(function (g) { var rest = g.need - g.doneToday; if (g.progress < 100 && g.left > 0 && rest > 0 && (!star || rest > star.need - star.doneToday)) star = g; });
    $('rtGoals').innerHTML = gs.map(function (g) {
      var meta = g.progress >= 100 ? '仕上がり！' : g.left > 0 ? '今日の目安 ' + g.need + '%' + (g.doneToday ? '（今日 +' + g.doneToday + '%）' : '') : '期限を過ぎました';
      return '<button class="gl" data-gl="' + g.id + '"><span class="gn">' + (star === g ? '<span class="star">★ 今日の主役</span>' : '') + esc(g.name) + '</span>' +
        '<span class="gb"><i style="width:' + g.progress + '%"></i><u style="left:' + g.progress + '%;width:' + Math.min(g.need - g.doneToday > 0 ? g.need - g.doneToday : 0, 100 - g.progress) + '%"></u></span>' +
        '<span class="gm"><span>' + g.progress + '%（〜' + md(g.end) + '）</span><span>' + meta + '</span></span></button>';
    }).join('');

    $('rtDone').innerHTML = done.length ? done.map(function (t) {
      return '<div class="dn"><button class="ck on" data-ck="' + t.id + '" aria-label="' + esc(t.text) + ' 完了を取り消す">' + ICO.check + '</button><div><p>' + esc(t.text) + '</p>' + (t.doneAt ? '<span>' + ICO.clock + esc(t.doneAt) + '</span>' : '') + '</div></div>';
    }).join('') : '<div class="cempty">終わったものが<br>ここに並びます</div>';

    var say;
    if (viewDate !== real) say = jpDate(viewDate) + 'の予定です。チェックやメモはこの日の分として残ります。';
    else if (isRest(real)) say = '今日はお休みの日ですね。のんびりしていってください。';
    else if (star) say = '今日は<b>「' + esc(star.name) + '」</b>を<b>' + Math.max(0, star.need - star.doneToday) + '%</b>くらい進めると、' + md(star.end) + 'に間に合いますよ。';
    else if (list.length && done.length === list.length) say = '今日の分はぜんぶ片付きましたね。お疲れさまです。';
    else say = '今週の目標は順調です。気の向くものからどうぞ。';
    $('rtSay').innerHTML = say;
  }

  // ---------- 操作 ----------
  function findTask(id) { return tasksOf(viewDate).filter(function (t) { return t.id === id; })[0]; }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b || !root.contains(b)) { if (e.target.id === 'rtDlg') closeDlg(); return; }
    var a = b.dataset.act;
    if (a === 'home') return close();
    if (a === 'refresh') return doRefresh(b);
    if (a === 'doc') { var l = document.createElement('a'); l.href = DOC_URL; l.target = '_blank'; l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove(); return; }
    if (a === 'prev' || a === 'next') { viewDate = addDays(viewDate, a === 'prev' ? -1 : 1); return render(); }
    if (a === 'now') { viewDate = today(); return render(); }
    if (a === 'add') return taskDlg(null);
    if (b.dataset.f) { filter = b.dataset.f; return render(); }
    if (b.dataset.ck) { var t = findTask(b.dataset.ck); if (!t) return; diff.state[t.id] = t.done ? { done: false } : { done: true, doneAt: hm(), doneDate: today() }; save(); return render(); }
    if (b.dataset.ed) return taskDlg(findTask(b.dataset.ed));
    if (b.dataset.gl) return goalDlg(b.dataset.gl);
    if (b.dataset.pri) { b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
    if (a === 'cancel') return closeDlg();
    if (a === 'saveTask') return saveTask();
    if (a === 'delTask') return delTask();
    if (a === 'saveGoal') return saveGoal();
  }
  function onInput(e) { if (e.target.id === 'gpR') $('gpV').textContent = e.target.value + '%'; }

  var editing = null;
  function taskDlg(t) {
    editing = t;
    var gs = seed.goals, pri = t ? t.pri : '中';
    $('rtBox').innerHTML = '<h3>' + (t ? 'タスクを直す' : 'タスクを追加') + '</h3>' +
      '<label>やること<input type="text" id="tdText" maxlength="60" value="' + esc(t ? t.text : '') + '" placeholder="例：資料の校正"></label>' +
      '<label>優先度<div class="seg">' + ['高', '中', '低'].map(function (p) { return '<button type="button" data-pri="1" data-v="' + p + '" aria-pressed="' + (p === pri) + '">' + p + '</button>'; }).join('') + '</div></label>' +
      '<label>時間（空でもOK）<input type="text" id="tdTime" maxlength="16" value="' + esc(t ? t.time : '') + '" placeholder="例：17:00まで／帰宅後"></label>' +
      '<label>つながる今週の目標<select id="tdGoal"><option value="">なし</option>' + gs.map(function (g) { return '<option value="' + g.id + '"' + (t && t.goal === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select></label>' +
      '<div class="dbtn">' + (t ? '<button data-act="delTask" class="del">消す</button>' : '') + '<button data-act="cancel">やめる</button><button data-act="saveTask" class="ok">' + (t ? '直す' : '追加する') + '</button></div>';
    openDlg(); setTimeout(function () { $('tdText').focus(); }, 60);
  }
  function saveTask() {
    var text = $('tdText').value.trim(); if (!text) { $('tdText').focus(); $('tdText').placeholder = 'やることを書いてください'; return; }
    var pb = root.querySelector('[data-pri][aria-pressed=true]');
    var v = { text: text, pri: pb ? pb.dataset.v : '中', time: $('tdTime').value.trim(), goal: $('tdGoal').value || undefined };
    if (editing) {
      var added = (diff.added[viewDate] || []).filter(function (x) { return x.id === editing.id; })[0];
      if (added) Object.assign(added, v); else diff.edits[editing.id] = v;
    } else {
      (diff.added[viewDate] = diff.added[viewDate] || []).push(Object.assign({ id: 'u' + Date.now().toString(36) }, v));
    }
    save(); closeDlg(); render();
  }
  function delTask() {
    var id = editing.id, arr = diff.added[viewDate] || [], i = arr.findIndex(function (x) { return x.id === id; });
    if (i >= 0) arr.splice(i, 1);
    diff.removed[id] = 1; // 消した印を残す（別の端末と合体したときに生き返らないように）
    delete diff.edits[id];
    save(); closeDlg(); render();
  }
  var goalEditing = null;
  function goalDlg(id) {
    var g = goals().filter(function (x) { return x.id === id; })[0]; goalEditing = g;
    $('rtBox').innerHTML = '<h3>進み具合を入れる</h3><p style="margin:0;font-weight:700">' + esc(g.name) + '</p>' +
      '<div class="pv" id="gpV">' + g.progress + '%</div>' +
      '<input type="range" id="gpR" min="0" max="100" step="5" value="' + g.progress + '" aria-label="進み具合">' +
      '<p class="hint">期限は ' + jpDate(g.end) + '。土日と休みの日は数えずに、残りの日数で割って「今日の目安」を出します。</p>' +
      '<div class="dbtn"><button data-act="cancel">やめる</button><button data-act="saveGoal" class="ok">これにする</button></div>';
    openDlg();
  }
  function saveGoal() { var d = diff.goals[goalEditing.id] = diff.goals[goalEditing.id] || {}; d.progress = +$('gpR').value;
    // 100%になった日を覚えておく（月間カレンダーの「できた」で使う）
    if (d.progress >= 100) { if (!d.doneDate) d.doneDate = today(); } else delete d.doneDate; save(); closeDlg(); render(); }
  function openDlg() { $('rtDlg').classList.add('show'); }
  function closeDlg() { $('rtDlg').classList.remove('show'); }

  // 「更新」：別の端末の変更を受け取り、元の中身も読み直して描き直す
  function doRefresh(b) {
    if (!window.CafeSync) return;
    b.disabled = true; b.textContent = '更新中…';
    CafeSync.refresh().then(function () { seed = null; return open({ onClose: onCloseCb }); }).then(function () { b.textContent = '✓ 更新しました'; },
      function (e) { b.textContent = '更新できませんでした'; b.title = e.message; }).then(function () { setTimeout(function () { b.disabled = false; b.textContent = '↻ 更新'; }, 1800); });
  }
  // ---------- 開く・閉じる ----------
  function open(opts) {
    opts = opts || {};
    stage = document.getElementById('stage'); onCloseCb = opts.onClose || null;
    var getJ = function (p) { return window.CafeSync ? CafeSync.fetchJSON(p) : fetch(p).then(function (r) { return r.json(); }); };
    var ready = seed ? Promise.resolve() : getJ('data/today.json').then(function (j) { seed = j; });
    return ready.then(function () {
      load(); if (!root) build();
      viewDate = today(); filter = 'all'; render();
      stage.classList.add('room-open');
      requestAnimationFrame(function () { root.classList.add('show'); root.querySelector('[data-act=home]').focus({ preventScroll: true }); });
    });
  }
  function close() { closeDlg(); root.classList.remove('show'); stage.classList.remove('room-open'); if (onCloseCb) onCloseCb(); }

  window.RoomToday = { open: open, close: close };
})();
