// ===== 月間カレンダーの部屋 =====
// 部屋を開いたときに初めて読み込まれる。中身の元：data/month.json
// 今週の目標の締切は data/today.json（今日やることの部屋）から自動で「やること」として並ぶ。
// この端末で足した・直した・消した予定は「差分」だけをブラウザ内に保存する。
(function () {
  'use strict';
  var STORE = 'cafeLobby.month.v1', TODAY_STORE = 'cafeLobby.today.v1';
  var WD = ['日', '月', '火', '水', '木', '金', '土'];
  var CATS = {
    table: { n: '卓予定', bg: '#eab0ad', soft: '#f4d3cf', ink: '#6e1d28' },
    private: { n: '私用', bg: '#b9cc96', soft: '#dde6c6', ink: '#3e5222' },
    work: { n: '仕事', bg: '#b3bdd2', soft: '#d9dfea', ink: '#33405c' },
    todo: { n: 'やること', bg: '#ecc983', soft: '#f6e2b6', ink: '#6a4510' }
  };
  var seed = null, goalsSeed = [], todaySeed = { days: {} }, diff = null, root = null, stage = null, hooks = {};
  var mode = 'month', vy = 0, vm = 0, sel = '';

  // ---------- 日付 ----------
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function today() { return ymd(new Date()); }
  function wd(s) { return parse(s).getDay(); }
  function jp(s) { var d = parse(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WD[d.getDay()] + '）'; }
  function wcls(s) { var w = wd(s); return w === 0 ? 'sun' : w === 6 ? 'sat' : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }

  // ---------- 保存（差分だけ） ----------
  function load() { try { diff = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (_) { diff = {}; } diff.added = diff.added || []; diff.edits = diff.edits || {}; diff.removed = diff.removed || {}; }
  var saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(STORE, JSON.stringify(diff)); } catch (_) {} }, 500); }

  // ---------- 予定を集める ----------
  function goalEvents() {
    var g = {}; try { g = (JSON.parse(localStorage.getItem(TODAY_STORE)) || {}).goals || {}; } catch (_) {}
    return goalsSeed.map(function (x) {
      var p = g[x.id] && typeof g[x.id].progress === 'number' ? g[x.id].progress : x.progress;
      return { id: 'goal:' + x.id, date: x.end, start: '', end: '', title: '〆 ' + x.name, sub: '今週の目標・いま ' + p + '%', cat: 'todo', goal: true };
    });
  }
  // ---------- できたこと（今日やることの記録から自動で集める。自分で書く必要はない） ----------
  var doneCache = null;
  function doneData() {
    if (doneCache) return doneCache;
    var t = {}; try { t = JSON.parse(localStorage.getItem(TODAY_STORE)) || {}; } catch (_) {}
    var st = t.state || {}, ed = t.edits || {}, rm = t.removed || {}, ad = t.added || {}, gd = t.goals || {};
    var tasks = [], byDay = {};
    var days = Object.keys(todaySeed.days).concat(Object.keys(ad)).filter(function (d, i, a) { return a.indexOf(d) === i; });
    days.forEach(function (day) {
      (todaySeed.days[day] || []).concat(ad[day] || []).forEach(function (x) {
        if (rm[x.id] || !(st[x.id] && st[x.id].done)) return;
        var o = Object.assign({}, x, ed[x.id] || {}, st[x.id]);
        var date = o.doneDate || day;
        var item = { date: date, time: o.doneAt || '', text: o.text, goal: o.goal || '', who: o.who || '' };
        tasks.push(item); (byDay[date] = byDay[date] || { tasks: [], goals: [] }).tasks.push(item);
      });
    });
    var goalsDone = goalsSeed.filter(function (g) { return gd[g.id] && gd[g.id].progress >= 100; }).map(function (g) {
      var date = gd[g.id].doneDate || (gd[g.id].base && gd[g.id].base.date) || g.end;
      var item = { date: date, name: g.name, id: g.id };
      (byDay[date] = byDay[date] || { tasks: [], goals: [] }).goals.push(item);
      return item;
    });
    tasks.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.time < b.time ? 1 : -1); });
    return (doneCache = { tasks: tasks, goals: goalsDone, byDay: byDay });
  }
  var cache = null;
  function all() {
    if (cache) return cache;
    var list = seed.events.concat(diff.added).filter(function (e) { return !diff.removed[e.id]; })
      .map(function (e) { return Object.assign({}, e, diff.edits[e.id] || {}); }).concat(goalEvents());
    list.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start || '00:00') < (b.start || '00:00') ? -1 : 1; });
    return (cache = list);
  }
  function on(date) { return all().filter(function (e) { return e.date === date; }); }
  function timeOf(e) { return e.start ? e.start + (e.end ? ' – ' + e.end : '') : '終日'; }

  // ---------- 小さな絵 ----------
  var D20 = '<svg viewBox="0 0 40 40" class="d20"><path d="M20 2 37 11v18L20 38 3 29V11Z"/><path d="M20 2 9 25h22Z M3 11l6 14M37 11l-6 14M9 25l11 13 11-13M3 29l6-4M37 29l-6-4"/><text x="20" y="21" text-anchor="middle">20</text></svg>';
  var CAL = '<svg viewBox="0 0 24 24" class="cal"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 16.5h2M11 16.5h2"/></svg>';
  var FLAG = '<svg viewBox="0 0 24 24" class="cal"><path d="M6 21V4M6 4h10l-2 4 2 4H6"/></svg>';
  var STAR = '<svg viewBox="0 0 24 24" class="star"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
  var MEDAL = '<svg viewBox="0 0 40 40" class="medal"><path d="M13 2h6l-3 12H10zM27 2h-6l3 12h6z" class="rb"/><circle cx="20" cy="25" r="12"/><circle cx="20" cy="25" r="8.5" class="in"/><path d="M20 19.5l1.7 3.5 3.8.5-2.8 2.7.7 3.8L20 28.2 16.6 30l.7-3.8-2.8-2.7 3.8-.5z" class="st"/></svg>';
  function icon(e) { return e.cat === 'table' ? D20 : e.goal ? FLAG : CAL; }
  function laurel(flip) { return '<svg viewBox="0 0 60 40" class="laurel"' + (flip ? ' style="transform:scaleX(-1)"' : '') + '><path d="M56 36C40 34 22 26 10 8" fill="none"/><ellipse cx="16" cy="12" rx="7" ry="3" transform="rotate(-50 16 12)"/><ellipse cx="25" cy="21" rx="7" ry="3" transform="rotate(-35 25 21)"/><ellipse cx="36" cy="28" rx="7" ry="3" transform="rotate(-20 36 28)"/><ellipse cx="22" cy="9" rx="6" ry="2.6" transform="rotate(-100 22 9)"/><ellipse cx="32" cy="17" rx="6" ry="2.6" transform="rotate(-85 32 17)"/><ellipse cx="43" cy="24" rx="6" ry="2.6" transform="rotate(-70 43 24)"/></svg>'; }

  // ---------- 見た目 ----------
  var CSS = `
  #rmMonth{position:absolute;inset:0;z-index:12;font-family:var(--jp);color:#4a2914;opacity:0;pointer-events:none;transform:translateY(calc(var(--p)*10));transition:opacity .22s ease-out,transform .26s cubic-bezier(.2,.8,.3,1)}
  #rmMonth.show{opacity:1;pointer-events:auto;transform:none}
  #rmMonth .shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,#1a0c0880 0%,#120806d0 70%,#0c0504ee 100%)}
  #rmMonth .a{position:absolute;left:calc(var(--p)*var(--x));top:calc(var(--p)*var(--y));width:calc(var(--p)*var(--w));height:calc(var(--p)*var(--h))}
  #rmMonth .pill{border:calc(var(--p)*2) solid #c79a55;border-radius:calc(var(--p)*30);background:#2a160dcc;display:flex;align-items:center;justify-content:center;font-size:calc(var(--p)*24);color:#f2deb8;transition:background .15s,transform .12s}
  #rmMonth .pill:hover{background:#3a2014}
  #rmMonth .pill:active{transform:scale(.96)}
  /* 手帳 */
  #rmMonth .cover{background:#5a1c1e;border-radius:calc(var(--p)*22);box-shadow:0 calc(var(--p)*16) calc(var(--p)*40) #000d,inset 0 0 0 calc(var(--p)*3) #7a2c2a,inset 0 0 calc(var(--p)*30) #2a0a0a}
  #rmMonth .cover::after{content:"";position:absolute;inset:calc(var(--p)*12);border:calc(var(--p)*2) dashed #c79a5577;border-radius:calc(var(--p)*14)}
  #rmMonth .page{background:#f4e9d2;border-radius:calc(var(--p)*8);box-shadow:inset 0 0 calc(var(--p)*40) #c9a97a55}
  #rmMonth .page::before{content:"";position:absolute;inset:calc(var(--p)*14);border:1px solid #c9a97a;border-radius:calc(var(--p)*4);pointer-events:none}
  #rmMonth .pageL{box-shadow:inset 0 0 calc(var(--p)*40) #c9a97a55,calc(var(--p)*-4) calc(var(--p)*3) 0 #e6d6b6,calc(var(--p)*-8) calc(var(--p)*6) 0 #d9c6a0,calc(var(--p)*-12) calc(var(--p)*9) 0 #c9b48a}
  #rmMonth .ring{border:calc(var(--p)*5) solid #d4a24e;border-radius:calc(var(--p)*16);box-shadow:0 calc(var(--p)*3) calc(var(--p)*4) #0008,inset 0 calc(var(--p)*2) 0 #ffe3a066}
  #rmMonth .orn{position:absolute;color:#b58e5e;font-size:calc(var(--p)*26);line-height:1}
  /* 左ページ */
  #rmMonth .ttl{display:flex;align-items:center;gap:calc(var(--p)*18)}
  #rmMonth .ttl img{width:calc(var(--p)*66);height:calc(var(--p)*66);object-fit:contain}
  #rmMonth .ttl b{font-size:calc(var(--p)*44);font-weight:900;letter-spacing:.06em;color:#3a1e0c}
  #rmMonth .uline{border-top:1px solid #8a6a4a}
  #rmMonth .uline::after{content:"◆";position:absolute;right:calc(var(--p)*-8);top:calc(var(--p)*-12);font-size:calc(var(--p)*14);color:#8a6a4a}
  #rmMonth .tabs{display:flex;border:calc(var(--p)*2) solid #b58e5e;border-radius:calc(var(--p)*14);overflow:hidden;background:#efe0c2;box-shadow:0 calc(var(--p)*2) calc(var(--p)*4) #0002}
  #rmMonth .tabs button{flex:1;font-size:calc(var(--p)*23);white-space:nowrap;font-weight:700;color:#4a2914;border-left:1px solid #c9a97a;transition:background .15s,color .15s}
  #rmMonth .tabs button:first-child{border-left:0}
  #rmMonth .tabs button[aria-pressed=true]{background:#7a1e2c;color:#f6e5c3;box-shadow:inset 0 0 0 calc(var(--p)*2) #d8a75a}
  #rmMonth .navb{border:calc(var(--p)*2) solid #b58e5e;border-radius:calc(var(--p)*10);background:#f8efdb;display:grid;place-items:center;font-size:calc(var(--p)*26);color:#4a2914;transition:transform .12s,background .15s}
  #rmMonth .navb:hover{background:#fff6e4}
  #rmMonth .navb:active{transform:scale(.92)}
  #rmMonth .ym{border:calc(var(--p)*2) solid #b58e5e;border-radius:calc(var(--p)*16);background:#f8efdb;display:grid;place-items:center;font-size:calc(var(--p)*34);font-weight:700;letter-spacing:.04em}
  #rmMonth .tdy{font-size:calc(var(--p)*20)}
  #rmMonth .legend{display:flex;align-items:center;gap:calc(var(--p)*16);font-size:calc(var(--p)*18);border-left:1px solid #c9a97a;padding-left:calc(var(--p)*16)}
  #rmMonth .legend span{display:flex;align-items:center;gap:calc(var(--p)*6);white-space:nowrap}
  #rmMonth .legend i{width:calc(var(--p)*26);height:calc(var(--p)*16);border-radius:calc(var(--p)*4)}
  #rmMonth .grid{display:grid;grid-template-columns:repeat(7,1fr);border:1px solid #b58e5e;background:#f8efdb}
  #rmMonth .gh{display:grid;place-items:center;font-size:calc(var(--p)*24);font-weight:700;border-right:1px solid #c9a97a;border-bottom:1px solid #b58e5e;background:#efe0c2}
  #rmMonth .gh.sun{background:#f1cfc8;color:#a3303c}#rmMonth .gh.sat{background:#d3dbea;color:#33508a}
  #rmMonth .cell{position:relative;border-right:1px solid #d9c3a0;border-bottom:1px solid #d9c3a0;padding:calc(var(--p)*6) calc(var(--p)*6) 0;text-align:left;display:flex;flex-direction:column;gap:calc(var(--p)*4);overflow:hidden;transition:background .15s}
  #rmMonth .cell:hover{background:#fff7e6}
  #rmMonth .cell .n{font-size:calc(var(--p)*26);font-weight:700;line-height:1;padding-left:calc(var(--p)*16);color:#3a1e0c}
  #rmMonth .cell.sun .n{color:#a3303c}#rmMonth .cell.sat .n{color:#33508a}
  #rmMonth .cell.out .n{opacity:.32}
  #rmMonth .cell.now{background:#f9e2a2;box-shadow:inset 0 0 0 calc(var(--p)*3) #d8a24a}
  #rmMonth .cell.sel{box-shadow:inset 0 0 0 calc(var(--p)*3) #7a1e2c}
  #rmMonth .cell.now.sel{box-shadow:inset 0 0 0 calc(var(--p)*3) #d8a24a,inset 0 0 0 calc(var(--p)*6) #7a1e2c}
  #rmMonth .chipE{display:block;font-size:calc(var(--p)*16);line-height:1.5;border-radius:calc(var(--p)*5);padding:0 calc(var(--p)*6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;font-weight:500}
  #rmMonth .more{font-size:calc(var(--p)*14);color:#8a6a4a;text-align:center}
  #rmMonth .stamp{position:absolute;right:calc(var(--p)*6);top:calc(var(--p)*5);display:flex;align-items:center;gap:calc(var(--p)*2);font-size:calc(var(--p)*14);font-weight:700;color:#8a5a14;animation:rmPop .4s cubic-bezier(.2,1.4,.4,1) both}
  #rmMonth .stamp .star{width:calc(var(--p)*22);height:calc(var(--p)*22)}
  #rmMonth .stamp .medal{width:calc(var(--p)*30);height:calc(var(--p)*30)}
  #rmMonth .star{fill:#e6a63c;stroke:#8a5a14;stroke-width:1.2;stroke-linejoin:round}
  #rmMonth .medal circle{fill:#e6b04a;stroke:#8a5a14;stroke-width:1.4}#rmMonth .medal .in{fill:#f6d58e;stroke-width:1}#rmMonth .medal .st{fill:#b07a2a}#rmMonth .medal .rb{fill:#7a1e2c}
  @keyframes rmPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
  @media (prefers-reduced-motion:reduce){#rmMonth .stamp{animation:none}}
  /* できた */
  #rmMonth .doneV{height:100%;display:grid;grid-template-rows:calc(var(--p)*118) 1fr;gap:calc(var(--p)*14)}
  #rmMonth .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--p)*14)}
  #rmMonth .stat{border:calc(var(--p)*2) solid #c79a55;border-radius:calc(var(--p)*12);background:#f8efdb;display:grid;grid-template-columns:calc(var(--p)*58) 1fr;align-items:center;gap:calc(var(--p)*12);padding:0 calc(var(--p)*18);box-shadow:inset 0 0 0 calc(var(--p)*4) #f8efdb,inset 0 0 0 calc(var(--p)*5) #e3cfa6}
  #rmMonth .stat .star{width:calc(var(--p)*52);height:calc(var(--p)*52)}
  #rmMonth .stat .medal{width:calc(var(--p)*58);height:calc(var(--p)*58)}
  #rmMonth .stat .cal{width:calc(var(--p)*46);height:calc(var(--p)*46);stroke:#7a1e2c}
  #rmMonth .stat p{margin:0;font-size:calc(var(--p)*17);color:#6b4a2a;line-height:1.3}
  #rmMonth .stat b{display:block;font-size:calc(var(--p)*44);color:#7a1e2c;line-height:1.05;font-weight:900}
  #rmMonth .stat b small{font-size:calc(var(--p)*20);font-weight:700;margin-left:calc(var(--p)*4)}
  #rmMonth .stat b.sm{font-size:calc(var(--p)*28)}
  #rmMonth .dcols{display:grid;grid-template-columns:calc(var(--p)*300) 1fr;gap:calc(var(--p)*14);min-height:0}
  #rmMonth .dbox2{border:1px solid #b58e5e;background:#f8efdb;border-radius:calc(var(--p)*6);display:flex;flex-direction:column;min-height:0}
  #rmMonth .dbox2 h4{margin:0;padding:calc(var(--p)*10) calc(var(--p)*16);font-size:calc(var(--p)*20);color:#7a1e2c;border-bottom:1px solid #d9c3a0;display:flex;align-items:center;gap:calc(var(--p)*8)}
  #rmMonth .dbox2 h4 .star,#rmMonth .dbox2 h4 .medal{width:calc(var(--p)*24);height:calc(var(--p)*24)}
  #rmMonth .dsc{flex:1;overflow-y:auto;padding:calc(var(--p)*10) calc(var(--p)*14);scrollbar-width:thin;scrollbar-color:#c9a97a transparent}
  #rmMonth .trophy{display:grid;grid-template-columns:calc(var(--p)*46) 1fr;align-items:center;gap:calc(var(--p)*10);background:linear-gradient(#fff6dd,#f6e2b6);border:calc(var(--p)*2) solid #d8a24a;border-radius:calc(var(--p)*10);padding:calc(var(--p)*10) calc(var(--p)*12);margin-bottom:calc(var(--p)*10);text-align:left;width:100%}
  #rmMonth .trophy .medal{width:calc(var(--p)*44);height:calc(var(--p)*44)}
  #rmMonth .trophy p{margin:0;font-size:calc(var(--p)*19);font-weight:700;line-height:1.35}
  #rmMonth .trophy p small{display:block;font-size:calc(var(--p)*15);font-weight:500;color:#8a5a14}
  #rmMonth .dday{margin-bottom:calc(var(--p)*10)}
  #rmMonth .dday>button{display:flex;align-items:baseline;gap:calc(var(--p)*10);font-size:calc(var(--p)*19);font-weight:700;color:#4a2914;padding:calc(var(--p)*4) 0;border-bottom:1px dashed #d9c3a0;width:100%;text-align:left}
  #rmMonth .dday>button.sun{color:#a3303c}#rmMonth .dday>button.sat{color:#33508a}
  #rmMonth .dday>button i{font-style:normal;font-size:calc(var(--p)*15);font-weight:500;color:#8a6a4a}
  #rmMonth .ditem{display:grid;grid-template-columns:calc(var(--p)*26) 1fr auto;align-items:center;gap:calc(var(--p)*8);padding:calc(var(--p)*6) calc(var(--p)*4);font-size:calc(var(--p)*19)}
  #rmMonth .ditem .star{width:calc(var(--p)*20);height:calc(var(--p)*20)}
  #rmMonth .ditem span{line-height:1.4}
  #rmMonth .ditem small{display:inline-block;vertical-align:middle;max-width:calc(var(--p)*180);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:calc(var(--p)*14);background:#e6d3ae;color:#5a3820;border-radius:calc(var(--p)*8);padding:0 calc(var(--p)*6);margin-left:calc(var(--p)*6)}
  #rmMonth .ditem em{font-style:normal;font-size:calc(var(--p)*15);color:#8a6a4a}
  #rmMonth .dempty{padding:calc(var(--p)*30) calc(var(--p)*10);text-align:center;color:#8a6a4a;font-size:calc(var(--p)*18);line-height:1.8}
  #rmMonth .ev.donev{background:#eef2dc;color:#3e5222;box-shadow:none;border:1px dashed #a9bb84;grid-template-columns:calc(var(--p)*46) 1fr auto}
  #rmMonth .ev.donev .star{width:calc(var(--p)*30);height:calc(var(--p)*30);justify-self:center}
  #rmMonth .ev.donev .medal{width:calc(var(--p)*36);height:calc(var(--p)*36);justify-self:center}
  #rmMonth .ev.donev em{font-style:normal;font-size:calc(var(--p)*16);opacity:.8}
  #rmMonth .ev.donev{padding:calc(var(--p)*8) calc(var(--p)*14)}
  #rmMonth .ev.donev p{font-size:calc(var(--p)*19);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  /* 週 */
  #rmMonth .week{display:grid;grid-template-columns:repeat(7,1fr);border:1px solid #b58e5e;background:#f8efdb}
  #rmMonth .wcol{border-right:1px solid #d9c3a0;display:flex;flex-direction:column;min-height:0;text-align:left}
  #rmMonth .wcol .gh{height:calc(var(--p)*60);display:flex;flex-direction:column;justify-content:center;gap:0;line-height:1.1}
  #rmMonth .wcol .gh small{font-size:calc(var(--p)*16);font-weight:500}
  #rmMonth .wcol.now .gh{background:#f9e2a2;color:#3a1e0c}
  #rmMonth .wcol.sel{box-shadow:inset 0 0 0 calc(var(--p)*3) #7a1e2c}
  #rmMonth .wl{flex:1;overflow-y:auto;padding:calc(var(--p)*8) calc(var(--p)*6);display:flex;flex-direction:column;gap:calc(var(--p)*8)}
  #rmMonth .wev{border-radius:calc(var(--p)*6);padding:calc(var(--p)*6) calc(var(--p)*8);font-size:calc(var(--p)*16);line-height:1.4;text-align:left}
  #rmMonth .wev b{display:block;font-size:calc(var(--p)*14);font-weight:500;opacity:.8}
  /* 一覧 */
  #rmMonth .listV{border:1px solid #b58e5e;background:#f8efdb;overflow-y:auto;padding:calc(var(--p)*6) calc(var(--p)*20)}
  #rmMonth .lrow{display:grid;grid-template-columns:calc(var(--p)*190) calc(var(--p)*170) 1fr calc(var(--p)*110);align-items:center;gap:calc(var(--p)*14);width:100%;text-align:left;padding:calc(var(--p)*12) 0;border-bottom:1px solid #d9c3a0;font-size:calc(var(--p)*21)}
  #rmMonth .lrow .d{font-weight:700}#rmMonth .lrow .d.sun{color:#a3303c}#rmMonth .lrow .d.sat{color:#33508a}
  #rmMonth .lrow .t{color:#6b4a2a;font-size:calc(var(--p)*19)}
  #rmMonth .lrow p{margin:0;font-weight:700}#rmMonth .lrow p small{display:block;font-weight:500;font-size:calc(var(--p)*16);color:#7a5a3a}
  #rmMonth .lrow .c{justify-self:end;font-size:calc(var(--p)*16);border-radius:calc(var(--p)*6);padding:calc(var(--p)*2) calc(var(--p)*10)}
  #rmMonth .lempty{padding:calc(var(--p)*60) 0;text-align:center;color:#8a6a4a;font-size:calc(var(--p)*22);line-height:1.8}
  /* 右ページ */
  #rmMonth .rdate{display:flex;align-items:center;justify-content:center;gap:calc(var(--p)*16);font-size:calc(var(--p)*48);font-weight:900;letter-spacing:.04em;color:#3a1e0c}
  #rmMonth .laurel{width:calc(var(--p)*50);height:calc(var(--p)*34);fill:#8a7a3a;stroke:#8a7a3a;stroke-width:1.6}
  #rmMonth .rib{display:flex;align-items:center}
  #rmMonth .rib b{flex:none;background:#7a1e2c;color:#f6e5c3;font-size:calc(var(--p)*22);padding:calc(var(--p)*4) calc(var(--p)*28);border-radius:calc(var(--p)*16) calc(var(--p)*4) calc(var(--p)*4) calc(var(--p)*16);box-shadow:inset 0 0 0 calc(var(--p)*1.5) #d8a75a,0 calc(var(--p)*2) calc(var(--p)*3) #0004;letter-spacing:.06em}
  #rmMonth .rib i{flex:1;height:1px;background:#7a1e2c;position:relative}
  #rmMonth .rib i::after{content:"◆";position:absolute;right:calc(var(--p)*-4);top:calc(var(--p)*-9);font-size:calc(var(--p)*12);font-style:normal;color:#7a1e2c}
  #rmMonth .rib{text-align:left;cursor:pointer;transition:top .38s cubic-bezier(.2,.8,.3,1)}
  #rmMonth .rib:hover b{filter:brightness(1.12)}
  #rmMonth .rib em{flex:none;font-style:normal;color:#7a1e2c;font-size:calc(var(--p)*18);margin-left:calc(var(--p)*10);transition:transform .3s}
  #rmMonth .rib[aria-expanded=true] em{transform:rotate(180deg)}
  #rmMonth #rmDay,#rmMonth #rmUp{transition:top .38s cubic-bezier(.2,.8,.3,1),height .38s cubic-bezier(.2,.8,.3,1),opacity .25s ease-out}
  #rmMonth .rl.closed{opacity:0;pointer-events:none}
  #rmMonth .rl,#rmMonth .listV,#rmMonth .wl{scrollbar-width:thin;scrollbar-color:#c9a97a transparent}
  #rmMonth .rl{overflow-y:auto;display:flex;flex-direction:column;gap:calc(var(--p)*10);padding:calc(var(--p)*4) calc(var(--p)*2)}
  #rmMonth .ev{display:grid;grid-template-columns:calc(var(--p)*46) calc(var(--p)*150) 1fr;align-items:center;gap:calc(var(--p)*12);border-radius:calc(var(--p)*8);padding:calc(var(--p)*12) calc(var(--p)*16);text-align:left;width:100%;transition:filter .15s,transform .12s;box-shadow:0 calc(var(--p)*1) calc(var(--p)*2) #0002}
  #rmMonth .ev:hover{filter:brightness(1.03)}
  #rmMonth .ev:active{transform:scale(.99)}
  #rmMonth .ev .tm{font-size:calc(var(--p)*20);border-right:1px solid #8a6a4a66;padding-right:calc(var(--p)*10);white-space:nowrap}
  #rmMonth .ev p{margin:0;font-size:calc(var(--p)*21);font-weight:700;line-height:1.35}
  #rmMonth .ev p small{display:block;font-size:calc(var(--p)*16);font-weight:500;opacity:.85}
  #rmMonth .up{background:#f8efdb;border:1px solid #d9c3a0;grid-template-columns:calc(var(--p)*40) calc(var(--p)*124) 1fr;padding:calc(var(--p)*8) calc(var(--p)*12);gap:calc(var(--p)*10)}
  #rmMonth .up p{font-size:calc(var(--p)*19)}
  #rmMonth .ev p small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #rmMonth .up .d20{width:calc(var(--p)*36);height:calc(var(--p)*36)}
  #rmMonth .up .tm{display:grid;line-height:1.35;font-size:calc(var(--p)*17)}
  #rmMonth .up .tm .sun{color:#a3303c}#rmMonth .up .tm .sat{color:#33508a}
  #rmMonth .d20{width:calc(var(--p)*42);height:calc(var(--p)*42);fill:none;stroke:#7a1e2c;stroke-width:1.6;stroke-linejoin:round}
  #rmMonth .d20 text{fill:#7a1e2c;stroke:none;font-size:8px;font-family:var(--en);font-weight:700}
  #rmMonth .cal{width:calc(var(--p)*36);height:calc(var(--p)*36);fill:none;stroke:#4a2914;stroke-width:1.7}
  #rmMonth .rempty{padding:calc(var(--p)*18) 0;text-align:center;color:#8a6a4a;font-size:calc(var(--p)*19);line-height:1.7}
  #rmMonth .addb{border-radius:calc(var(--p)*14);background:#7a1e2c;color:#f6e5c3;font-size:calc(var(--p)*32);font-weight:700;letter-spacing:.08em;display:flex;align-items:center;justify-content:center;gap:calc(var(--p)*18);box-shadow:inset 0 0 0 calc(var(--p)*3) #d8a75a,inset 0 0 0 calc(var(--p)*7) #7a1e2c,inset 0 0 0 calc(var(--p)*8) #d8a75a88,0 calc(var(--p)*6) calc(var(--p)*12) #0006;transition:transform .12s,background .15s}
  #rmMonth .addb:hover{background:#8a2534}
  #rmMonth .addb:active{transform:scale(.97)}
  #rmMonth .addb .laurel{fill:#d8a75a;stroke:#d8a75a;width:calc(var(--p)*40)}
  /* 入力の小窓 */
  #rmMonth .dlg{position:absolute;inset:0;z-index:5;background:#0c0504b8;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .18s}
  #rmMonth .dlg.show{opacity:1;pointer-events:auto}
  #rmMonth .dbox{width:calc(var(--p)*780);background:#f4e8cf;color:#4a2914;border-radius:calc(var(--p)*16);padding:calc(var(--p)*30) calc(var(--p)*40);box-shadow:0 calc(var(--p)*20) calc(var(--p)*40) #000c,inset 0 0 0 calc(var(--p)*3) #c79a55;display:grid;gap:calc(var(--p)*14);font-size:calc(var(--p)*22);transform:scale(.97);transition:transform .2s cubic-bezier(.2,.8,.3,1)}
  #rmMonth .dlg.show .dbox{transform:none}
  #rmMonth .dbox h3{margin:0;font-size:calc(var(--p)*30);color:#7a1e2c}
  #rmMonth .dbox label{display:grid;gap:calc(var(--p)*6);color:#6b4a2a;font-size:calc(var(--p)*19)}
  #rmMonth .dbox input{font:inherit;font-size:calc(var(--p)*24);color:#3a1e0c;background:#fffaf0;border:calc(var(--p)*2) solid #c9a97a;border-radius:calc(var(--p)*8);padding:calc(var(--p)*8) calc(var(--p)*12);user-select:text;-webkit-user-select:text}
  #rmMonth .dbox .two{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:calc(var(--p)*14);align-items:end}
  #rmMonth .dbox .allday{display:flex;align-items:center;gap:calc(var(--p)*10);font-size:calc(var(--p)*20);color:#4a2914}
  #rmMonth .dbox .allday input{width:calc(var(--p)*26);height:calc(var(--p)*26);accent-color:#7a1e2c}
  #rmMonth .seg{display:flex;gap:calc(var(--p)*10)}
  #rmMonth .seg button{flex:1;height:calc(var(--p)*48);border-radius:calc(var(--p)*10);border:calc(var(--p)*2) solid #c9a97a;font-weight:700;color:#6b4a2a;display:flex;align-items:center;justify-content:center;gap:calc(var(--p)*8)}
  #rmMonth .seg button i{width:calc(var(--p)*18);height:calc(var(--p)*18);border-radius:calc(var(--p)*4)}
  #rmMonth .seg button[aria-pressed=true]{border-color:#7a1e2c;background:#fff6e4;box-shadow:inset 0 0 0 calc(var(--p)*2) #7a1e2c;color:#3a1e0c}
  #rmMonth .dbtn{display:flex;gap:calc(var(--p)*14);justify-content:flex-end;margin-top:calc(var(--p)*6)}
  #rmMonth .dbtn button{height:calc(var(--p)*54);padding:0 calc(var(--p)*30);border-radius:calc(var(--p)*10);font-weight:700;border:calc(var(--p)*2) solid #c9a97a;color:#6b4a2a}
  #rmMonth .dbtn .ok{background:#7a1e2c;color:#f6e5c3;border-color:#7a1e2c}
  #rmMonth .dbtn .del{margin-right:auto;color:#a3303c;border-color:#d9a0a0}
  #rmMonth .err{margin:0;color:#a3303c;font-size:calc(var(--p)*18);min-height:1em}
  #rmMonth .hint{margin:0;font-size:calc(var(--p)*18);color:#8a6a4a;line-height:1.6}
  `;

  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('section'); root.id = 'rmMonth'; root.setAttribute('aria-label', '月間カレンダー');
    var rings = [178, 250, 340, 420, 598, 686, 768].map(function (y) { return '<div class="a ring" style="--x:1020;--y:' + y + ';--w:68;--h:30"></div>'; }).join('');
    root.innerHTML = '<div class="shade"></div>' +
      '<div class="a cover" style="--x:104;--y:74;--w:1524;--h:800"></div>' +
      '<div class="a page pageL" style="--x:150;--y:94;--w:890;--h:756"><span class="orn" style="left:calc(var(--p)*26);top:calc(var(--p)*22)">❦</span><span class="orn" style="right:calc(var(--p)*26);top:calc(var(--p)*22);transform:scaleX(-1)">❦</span><span class="orn" style="left:calc(var(--p)*26);bottom:calc(var(--p)*20);transform:scaleY(-1)">❦</span><span class="orn" style="right:calc(var(--p)*26);bottom:calc(var(--p)*20);transform:scale(-1)">❦</span></div>' +
      '<div class="a page" style="--x:1068;--y:94;--w:530;--h:756"><span class="orn" style="left:calc(var(--p)*26);top:calc(var(--p)*22)">❦</span><span class="orn" style="right:calc(var(--p)*26);top:calc(var(--p)*22);transform:scaleX(-1)">❦</span></div>' +
      rings +
      '<button class="a pill" data-act="home" style="--x:14;--y:12;--w:190;--h:54">‹ ホームへ</button>' +
      '<button class="a pill" data-act="refresh" style="--x:1440;--y:12;--w:180;--h:54;font-size:calc(var(--p)*21)">↻ 更新</button>' +
      // 左ページ
      '<div class="a ttl" style="--x:212;--y:118;--w:440;--h:70"><img src="img/icon/calendar.webp" alt=""><b>月間カレンダー</b></div>' +
      '<div class="a uline" style="--x:282;--y:190;--w:360;--h:1"></div>' +
      '<div class="a tabs" style="--x:644;--y:126;--w:364;--h:54"><button data-mode="month">月</button><button data-mode="week">週</button><button data-mode="list">一覧</button><button data-mode="done">できた</button></div>' +
      '<button class="a navb" data-act="prev" aria-label="前へ" style="--x:204;--y:206;--w:46;--h:48">‹</button>' +
      '<div class="a ym" id="rmYm" style="--x:262;--y:202;--w:240;--h:56"></div>' +
      '<button class="a navb" data-act="next" aria-label="次へ" style="--x:514;--y:206;--w:46;--h:48">›</button>' +
      '<button class="a navb tdy" data-act="now" style="--x:586;--y:208;--w:70;--h:44">今日</button>' +
      '<div class="a legend" style="--x:676;--y:212;--w:340;--h:34">' + Object.keys(CATS).map(function (k) { return '<span><i style="background:' + CATS[k].bg + '"></i>' + CATS[k].n + '</span>'; }).join('') + '</div>' +
      '<div class="a" id="rmMain" style="--x:192;--y:272;--w:816;--h:530"></div>' +
      // 右ページ
      '<div class="a rdate" style="--x:1090;--y:116;--w:486;--h:64">' + laurel(false) + '<span id="rmSel"></span>' + laurel(true) + '</div>' +
      '<button class="a rib" id="rmRib1" data-focus="day" aria-expanded="false" style="--x:1100;--y:196;--w:470;--h:38"><b id="rmDayTtl">今日の予定</b><i></i><em aria-hidden="true">▾</em></button>' +
      '<div class="a rl" id="rmDay" style="--x:1100;--y:246;--w:470;--h:150"></div>' +
      '<button class="a rib" id="rmRib2" data-focus="up" aria-expanded="false" style="--x:1100;--y:404;--w:470;--h:38"><b>今後の卓</b><i></i><em aria-hidden="true">▾</em></button>' +
      '<div class="a rl" id="rmUp" style="--x:1100;--y:454;--w:470;--h:232"></div>' +
      '<button class="a addb" data-act="add" style="--x:1146;--y:706;--w:384;--h:70">' + laurel(false) + '＋ 予定を追加' + laurel(true) + '</button>' +
      '<div class="dlg" id="rmDlg" role="dialog" aria-modal="true"><div class="dbox" id="rmBox"></div></div>';
    stage.appendChild(root);
    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('show')) { if ($('rmDlg').classList.contains('show')) closeDlg(); else close(); } });
  }

  // ---------- 描く ----------
  function chip(e) { var c = CATS[e.cat] || CATS.private; return '<span class="chipE" style="background:' + c.bg + ';color:' + c.ink + '">' + esc(e.title) + '</span>'; }
  function weekStart(s) { return addDays(s, -wd(s)); }
  function renderMain() {
    var real = today(), box = $('rmMain');
    if (mode === 'month') {
      $('rmYm').textContent = vy + '年' + (vm + 1) + '月';
      var first = ymd(new Date(vy, vm, 1)), start = weekStart(first), last = new Date(vy, vm + 1, 0).getDate();
      var weeks = Math.ceil((wd(first) + last) / 7), rowH = (530 - 40) / weeks;
      var html = '<div class="grid" style="height:100%;grid-template-rows:calc(var(--p)*40) repeat(' + weeks + ',calc(var(--p)*' + rowH + '))">' +
        WD.map(function (w, i) { return '<div class="gh ' + (i === 0 ? 'sun' : i === 6 ? 'sat' : '') + '">' + w + '</div>'; }).join('');
      var maxChips = rowH > 90 ? 2 : 1;
      for (var k = 0; k < weeks * 7; k++) {
        var s = addDays(start, k), d = parse(s), evs = on(s), out = d.getMonth() !== vm;
        var dd = out ? null : doneData().byDay[s], nDone = dd ? dd.tasks.length : 0, nGoal = dd ? dd.goals.length : 0;
        var stamp = nGoal ? '<span class="stamp" title="目標を仕上げた日">' + MEDAL + '</span>' : nDone ? '<span class="stamp" title="できたこと ' + nDone + '件">' + STAR + (nDone > 1 ? nDone : '') + '</span>' : '';
        html += '<button class="cell ' + wcls(s) + (out ? ' out' : '') + (s === real ? ' now' : '') + (s === sel ? ' sel' : '') + '" data-day="' + s + '" aria-label="' + jp(s) + (evs.length ? ' 予定' + evs.length + '件' : '') + (nDone ? ' できたこと' + nDone + '件' : '') + (nGoal ? ' 目標を仕上げた日' : '') + '"><span class="n">' + d.getDate() + '</span>' + stamp +
          (out ? '' : evs.slice(0, maxChips).map(chip).join('') + (evs.length > maxChips ? '<span class="more">ほか' + (evs.length - maxChips) + '件</span>' : '')) + '</button>';
      }
      box.innerHTML = html + '</div>';
    } else if (mode === 'week') {
      var ws = weekStart(sel), we = addDays(ws, 6);
      $('rmYm').textContent = (parse(ws).getMonth() + 1) + '/' + parse(ws).getDate() + '〜' + (parse(we).getMonth() + 1) + '/' + parse(we).getDate();
      box.innerHTML = '<div class="week" style="height:100%">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) {
        var s = addDays(ws, i), evs = on(s);
        return '<div class="wcol' + (s === real ? ' now' : '') + (s === sel ? ' sel' : '') + '"><button class="gh ' + wcls(s) + '" data-day="' + s + '">' + WD[i] + '<small>' + (parse(s).getMonth() + 1) + '/' + parse(s).getDate() + '</small></button><div class="wl">' +
          evs.map(function (e) { var c = CATS[e.cat] || CATS.private; return '<button class="wev" data-ev="' + esc(e.id) + '" style="background:' + c.soft + ';color:' + c.ink + ';box-shadow:inset calc(var(--p)*4) 0 0 ' + c.bg + '"><b>' + esc(timeOf(e)) + '</b>' + esc(e.title) + '</button>'; }).join('') +
          '</div></div>';
      }).join('') + '</div>';
    } else if (mode === 'done') {
      $('rmYm').textContent = vy + '年' + (vm + 1) + '月';
      box.innerHTML = doneView();
    } else {
      $('rmYm').textContent = vy + '年' + (vm + 1) + '月';
      var pre = vy + '-' + String(vm + 1).padStart(2, '0') + '-', evs2 = all().filter(function (e) { return e.date.indexOf(pre) === 0; });
      box.innerHTML = '<div class="listV" style="height:100%">' + (evs2.length ? evs2.map(function (e) { var c = CATS[e.cat] || CATS.private; return '<button class="lrow" data-ev="' + esc(e.id) + '"><span class="d ' + wcls(e.date) + '">' + jp(e.date) + '</span><span class="t">' + esc(timeOf(e)) + '</span><p>' + esc(e.title) + (e.sub ? '<small>' + esc(e.sub) + '</small>' : '') + '</p><span class="c" style="background:' + c.bg + ';color:' + c.ink + '">' + c.n + '</span></button>'; }).join('')
        : '<div class="lempty">この月の予定はまだありません。<br>右下の「予定を追加」から書けます。</div>') + '</div>';
    }
    root.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
  }
  function doneView() {
    var pre = vy + '-' + String(vm + 1).padStart(2, '0') + '-', D = doneData();
    var tasks = D.tasks.filter(function (t) { return t.date.indexOf(pre) === 0; }), goals = D.goals.filter(function (g) { return g.date.indexOf(pre) === 0; });
    var count = {}, best = null; tasks.forEach(function (t) { count[t.date] = (count[t.date] || 0) + 1; if (!best || count[t.date] > count[best] || (count[t.date] === count[best] && t.date > best)) best = t.date; });
    var groups = {}, order = []; tasks.forEach(function (t) { if (!groups[t.date]) { groups[t.date] = []; order.push(t.date); } groups[t.date].push(t); });
    var gname = {}; goalsSeed.forEach(function (g) { gname[g.id] = g.name; });
    return '<div class="doneV">' +
      '<div class="stats">' +
        '<div class="stat">' + STAR + '<p>今月できたこと<b>' + tasks.length + '<small>件</small></b></p></div>' +
        '<div class="stat">' + MEDAL + '<p>仕上げた目標<b>' + goals.length + '<small>こ</small></b></p></div>' +
        '<div class="stat">' + CAL.replace('class="cal"', 'class="cal"') + '<p>いちばん進んだ日<b class="sm">' + (best ? (parse(best).getMonth() + 1) + '/' + parse(best).getDate() + '<small>' + count[best] + '件</small>' : '—') + '</b></p></div>' +
      '</div>' +
      '<div class="dcols">' +
        '<div class="dbox2"><h4>' + MEDAL + '仕上げた目標</h4><div class="dsc">' + (goals.length ? goals.map(function (g) { return '<button class="trophy" data-jump="' + g.date + '">' + MEDAL + '<p>' + esc(g.name) + '<small>' + jp(g.date) + ' に100%</small></p></button>'; }).join('')
          : '<div class="dempty">目標を100%にすると、<br>ここにメダルが並びます</div>') + '</div></div>' +
        '<div class="dbox2"><h4>' + STAR + 'できたこと</h4><div class="dsc">' + (order.length ? order.map(function (d) {
          return '<div class="dday"><button class="' + wcls(d) + '" data-jump="' + d + '">' + jp(d) + '<i>' + groups[d].length + '件</i></button>' + groups[d].map(function (t) {
            return '<div class="ditem">' + STAR + '<span>' + esc(t.text) + (t.goal && gname[t.goal] ? '<small>' + esc(gname[t.goal].slice(0, 12)) + '</small>' : '') + '</span><em>' + esc(t.time) + '</em></div>';
          }).join('') + '</div>';
        }).join('') : '<div class="dempty">まだ記録がありません。<br>「今日やること」でチェックを付けると、<br>ここに自動でたまっていきます。</div>') + '</div></div>' +
      '</div></div>';
  }
  function renderSide() {
    var real = today();
    $('rmSel').textContent = jp(sel);
    $('rmDayTtl').textContent = sel === real ? '今日の予定' : 'この日の予定';
    var evs = on(sel), dd = doneData().byDay[sel];
    var doneRows = dd ? dd.goals.map(function (g) { return '<button class="ev donev" data-mode="done">' + MEDAL + '<p>' + esc(g.name) + '<small>目標を仕上げました</small></p><em></em></button>'; }).join('') +
      dd.tasks.map(function (t) { return '<button class="ev donev" data-mode="done">' + STAR + '<p>' + esc(t.text) + '<small>できたこと</small></p><em>' + esc(t.time) + '</em></button>'; }).join('') : '';
    $('rmDay').innerHTML = (evs.length ? evs.map(function (e) { var c = CATS[e.cat] || CATS.private; return '<button class="ev" data-ev="' + esc(e.id) + '" style="background:' + c.soft + ';color:' + c.ink + '">' + icon(e) + '<span class="tm">' + esc(timeOf(e)) + '</span><p>' + esc(e.title) + (e.sub ? '<small>' + esc(e.sub) + '</small>' : '') + '</p></button>'; }).join('')
      : (doneRows ? '' : '<div class="rempty">予定はありません。<br>ゆっくりできる日です。</div>')) + doneRows;
    var up = all().filter(function (e) { return e.cat === 'table' && e.date >= real; }).slice(0, focus === 'up' ? 12 : 3);
    $('rmUp').innerHTML = up.length ? up.map(function (e) { return '<button class="ev up" data-jump="' + e.date + '">' + D20 + '<span class="tm"><span class="' + wcls(e.date) + '">' + jp(e.date).replace('月', '月') + '</span><span>' + esc(timeOf(e)) + '</span></span><p>' + esc(e.title) + (e.sub ? '<small>' + esc(e.sub) + '</small>' : '') + '</p></button>'; }).join('')
      : '<div class="rempty">これからの卓はまだありません</div>';
  }
  // 右ページの2つの欄：見出しを押すと、その欄が大きく開き、もう一方は小さく寄る（もう一度押すと元に戻る）
  var focus = '';
  var LAY = {
    '': { r1: 196, d: [246, 150], r2: 404, u: [454, 232] },
    day: { r1: 196, d: [246, 390], r2: 650, u: [700, 0] },
    up: { r1: 196, d: [246, 0], r2: 246, u: [296, 390] }
  };
  function layout() {
    var L = LAY[focus], set = function (id, y, h) { var el = $(id); el.style.setProperty('--y', y); if (h != null) el.style.setProperty('--h', h); };
    set('rmRib1', L.r1); set('rmDay', L.d[0], L.d[1]); set('rmRib2', L.r2); set('rmUp', L.u[0], L.u[1]);
    $('rmDay').classList.toggle('closed', L.d[1] === 0); $('rmUp').classList.toggle('closed', L.u[1] === 0);
    $('rmRib1').setAttribute('aria-expanded', String(focus === 'day')); $('rmRib2').setAttribute('aria-expanded', String(focus === 'up'));
  }
  function render() { renderMain(); renderSide(); layout(); }

  // ---------- 操作 ----------
  function select(s) { sel = s; var d = parse(s); vy = d.getFullYear(); vm = d.getMonth(); render(); }
  function find(id) { return all().filter(function (e) { return e.id === id; })[0]; }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b || !root.contains(b)) { if (e.target.id === 'rmDlg') closeDlg(); return; }
    var a = b.dataset.act;
    if (a === 'home') return close();
    if (a === 'refresh') return doRefresh(b);
    if (b.dataset.mode) { mode = b.dataset.mode; return render(); }
    if (b.dataset.focus) { focus = focus === b.dataset.focus ? '' : b.dataset.focus; renderSide(); return layout(); }
    if (a === 'prev' || a === 'next') {
      var dir = a === 'prev' ? -1 : 1;
      if (mode === 'week') return select(addDays(sel, dir * 7));
      var d = new Date(vy, vm + dir, 1); vy = d.getFullYear(); vm = d.getMonth();
      if (parse(sel).getMonth() !== vm || parse(sel).getFullYear() !== vy) sel = ymd(new Date(vy, vm, Math.min(parse(sel).getDate(), new Date(vy, vm + 1, 0).getDate())));
      return render();
    }
    if (a === 'now') return select(today());
    if (b.dataset.day) { if (b.dataset.day === sel && mode === 'month') return evDlg(null); return select(b.dataset.day); }
    if (b.dataset.jump) { mode = 'month'; return select(b.dataset.jump); }
    if (b.dataset.ev) return evDlg(find(b.dataset.ev));
    if (a === 'add') return evDlg(null);
    if (b.dataset.cat) { b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
    if (a === 'cancel') return closeDlg();
    if (a === 'save') return saveEv();
    if (a === 'del') return delEv();
    if (a === 'openToday') { closeDlg(); close(); if (hooks.openRoom) hooks.openRoom('today'); return; }
  }
  function onChange(e) { if (e.target.id === 'evAll') { var off = e.target.checked; $('evS').disabled = off; $('evE').disabled = off; } }

  var editing = null;
  function evDlg(ev) {
    editing = ev;
    if (ev && ev.goal) {
      $('rmBox').innerHTML = '<h3>' + esc(ev.title) + '</h3><p class="hint">「今日やること」の今週の目標の締切です（' + esc(ev.sub) + '）。進み具合や締切は、今日やることの部屋で変えられます。</p>' +
        '<div class="dbtn"><button data-act="cancel">閉じる</button><button data-act="openToday" class="ok">今日やることを開く</button></div>';
      return openDlg();
    }
    var v = ev || { date: sel, start: '', end: '', title: '', sub: '', cat: 'private' }, all1 = !v.start;
    $('rmBox').innerHTML = '<h3>' + (ev ? '予定を直す' : '予定を追加') + '</h3>' +
      '<label>予定の名前<input type="text" id="evT" maxlength="40" value="' + esc(v.title) + '" placeholder="例：TRPG：霧の街／美容院"></label>' +
      '<label>ひとこと（空でもOK）<input type="text" id="evSub" maxlength="40" value="' + esc(v.sub) + '" placeholder="例：クトゥルフ神話TRPG"></label>' +
      '<label>種類<div class="seg">' + Object.keys(CATS).map(function (k) { return '<button type="button" data-cat="' + k + '" aria-pressed="' + (k === v.cat) + '"><i style="background:' + CATS[k].bg + '"></i>' + CATS[k].n + '</button>'; }).join('') + '</div></label>' +
      '<div class="two"><label>日付<input type="date" id="evD" value="' + esc(v.date) + '"></label><label>はじまり<input type="time" id="evS" value="' + esc(v.start) + '"' + (all1 ? ' disabled' : '') + '></label><label>おわり<input type="time" id="evE" value="' + esc(v.end) + '"' + (all1 ? ' disabled' : '') + '></label></div>' +
      '<label class="allday"><input type="checkbox" id="evAll"' + (all1 ? ' checked' : '') + '>時間を決めない（終日）</label>' +
      '<p class="err" id="evErr" aria-live="polite"></p>' +
      '<div class="dbtn">' + (ev ? '<button data-act="del" class="del">消す</button>' : '') + '<button data-act="cancel">やめる</button><button data-act="save" class="ok">' + (ev ? '直す' : '追加する') + '</button></div>';
    openDlg(); setTimeout(function () { $('evT').focus(); }, 60);
  }
  function saveEv() {
    var t = $('evT').value.trim(), d = $('evD').value, allDay = $('evAll').checked, s = allDay ? '' : $('evS').value, en = allDay ? '' : $('evE').value;
    if (!t) { $('evErr').textContent = '予定の名前を入れてください'; $('evT').focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { $('evErr').textContent = '日付を選んでください'; $('evD').focus(); return; }
    if (!allDay && !s) { $('evErr').textContent = 'はじまりの時間を入れるか、「終日」にしてください'; $('evS').focus(); return; }
    if (s && en && en < s) { $('evErr').textContent = 'おわりの時間が、はじまりより前になっています'; $('evE').focus(); return; }
    var cb = root.querySelector('[data-cat][aria-pressed=true]');
    var v = { date: d, start: s, end: en, title: t, sub: $('evSub').value.trim(), cat: cb ? cb.dataset.cat : 'private' };
    if (editing) { var ad = diff.added.filter(function (x) { return x.id === editing.id; })[0]; if (ad) Object.assign(ad, v); else diff.edits[editing.id] = v; }
    else diff.added.push(Object.assign({ id: 'u' + Date.now().toString(36) }, v));
    cache = null; save(); closeDlg(); select(d);
  }
  function delEv() {
    var id = editing.id, i = diff.added.findIndex(function (x) { return x.id === id; });
    if (i >= 0) diff.added.splice(i, 1);
    diff.removed[id] = 1; // 消した印を残す（別の端末と合体したときに生き返らないように）
    delete diff.edits[id]; cache = null; save(); closeDlg(); render();
  }
  function openDlg() { $('rmDlg').classList.add('show'); }
  function closeDlg() { $('rmDlg').classList.remove('show'); }

  // 「更新」：別の端末の変更を受け取り、元の中身も読み直して描き直す
  function doRefresh(b) {
    if (!window.CafeSync) return;
    b.disabled = true; b.textContent = '更新中…';
    var keep = sel, keepMode = mode;
    CafeSync.refresh().then(function () { seed = null; return open(hooks); }).then(function () { mode = keepMode; select(keep); b.textContent = '✓ 更新しました'; },
      function (e) { b.textContent = '更新できませんでした'; b.title = e.message; }).then(function () { setTimeout(function () { b.disabled = false; b.textContent = '↻ 更新'; }, 1800); });
  }
  // ---------- 開く・閉じる ----------
  function open(opts) {
    hooks = opts || {}; stage = document.getElementById('stage');
    var getJ = function (p) { return window.CafeSync ? CafeSync.fetchJSON(p) : fetch(p).then(function (r) { return r.json(); }); };
    var ready = seed ? Promise.resolve() : Promise.all([
      getJ('data/month.json'),
      getJ('data/today.json').catch(function () { return { goals: [] }; })
    ]).then(function (r) { seed = r[0]; todaySeed = r[1]; todaySeed.days = todaySeed.days || {}; goalsSeed = r[1].goals || []; });
    return ready.then(function () {
      load(); if (!root) build();
      cache = null; doneCache = null; mode = 'month'; focus = ''; select(today());
      stage.classList.add('room-open');
      requestAnimationFrame(function () { root.classList.add('show'); root.querySelector('[data-act=home]').focus({ preventScroll: true }); });
    });
  }
  function close() { closeDlg(); root.classList.remove('show'); stage.classList.remove('room-open'); }

  window.RoomMonth = { open: open, close: close };
})();
