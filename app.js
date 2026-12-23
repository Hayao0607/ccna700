(function () {
  'use strict';
  var D = window.DATA, Q = D.questions;
  var PASS = 0.9, SET = 10;
  var KEY = 'ccnaKore.v1';
  var app = document.getElementById('app');

  // ---------- 保存 ----------
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  // 途中再開はしない。途中の状態（prog）は保存しない
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s, function (k, v) { return k === 'prog' ? undefined : v; })); } catch (e) {} }
  var st = load(); st.tests = st.tests || {}; st.sim = st.sim || {}; st.prog = {};
  // REVIEW_V1 間違えた問題・苦手な問題（テスト・試験・今日の20問・復習で答えたもの）
  // st.wrong[id] = { n: 間違えた回数, s: 続けて正解した回数, x: 1＝最後に間違えたまま, t: 時刻 }
  st.wrong = st.wrong || {}; st.daily = st.daily || {};
  function note(id, ok) {
    var w = st.wrong[id];
    if (!ok) { w = w || { n: 0 }; w.n++; w.s = 0; w.x = 1; w.t = Date.now(); st.wrong[id] = w; }
    else if (w) { w.x = 0; w.s = (w.s || 0) + 1; if (w.n < 2) delete st.wrong[id]; }
  }
  function wrongIds() { return Object.keys(st.wrong).filter(function (k) { return Q[k] && st.wrong[k].x; }).sort(function (a, b) { return st.wrong[a].t - st.wrong[b].t; }); }
  function weakIds() { return Object.keys(st.wrong).filter(function (k) { var w = st.wrong[k]; return Q[k] && !w.x && w.n >= 2 && (w.s || 0) < 2; }).sort(function (a, b) { return st.wrong[b].n - st.wrong[a].n || st.wrong[b].t - st.wrong[a].t; }); }
  function today(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function markDay() { var t = today(); if (st.daily.last !== t) { st.daily.n = streak() + 1; st.daily.last = t; save(st); } }
  function streak() { var y = new Date(); y.setDate(y.getDate() - 1); return st.daily.last === today() || st.daily.last === today(y) ? st.daily.n || 0 : 0; }
  // ---------- 制限時間 ----------
  // pause：画面を離れている間は止める（ブロックのテスト・今日の20問）。止めないときは終わる時刻で数える（試験）
  var TICK = null;
  function stopClock() { if (TICK) { TICK.stop(); TICK = null; } }
  function mmss(t) { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  function clock(el, c, onEnd) {
    stopClock();
    var run = 0, iv = null, done = false;
    function left() { return c.end ? (c.end - Date.now()) / 1000 : c.left - (run ? (Date.now() - run) / 1000 : 0); }
    function show() {
      var l = left(); el.textContent = mmss(l); el.classList.toggle('low', l <= 60);
      if (l <= 0 && !done) { done = true; commit(); stopClock(); onEnd(); }
    }
    function commit() { if (!c.end && run) { c.left = Math.max(0, left()); run = 0; } }
    function start() { if (!c.end) run = Date.now(); iv = setInterval(show, 500); show(); }
    function vis() { if (c.end) return show(); if (document.hidden) { commit(); clearInterval(iv); } else start(); }
    document.addEventListener('visibilitychange', vis);
    start();
    TICK = { stop: function () { commit(); clearInterval(iv); document.removeEventListener('visibilitychange', vis); }, left: function () { commit(); if (!c.end && !done) run = Date.now(); return c.left; } };
    return TICK;
  }
  function tmEl() {
    var bar = document.querySelector('.qbar'), qr = document.getElementById('qr'), t = document.createElement('span');
    t.className = 'tm'; t.id = 'tm'; if (bar) bar.insertBefore(t, qr); return t;
  }
  function setLast(href, label) { st.last = { href: href, label: label }; save(st); }

  // ---------- ブロック索引 ----------
  var BLOCKS = {};
  D.courses.forEach(function (c) {
    c.groups.forEach(function (g) {
      g.blocks.forEach(function (b) { b.course = c; b.group = g; BLOCKS[b.id] = b; });
    });
  });

  // ---------- 小物 ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pct(r) { return Math.round(r * 100); }
  function label(c) { var m = /^([A-Za-z])[\.．]/.exec(c); return m ? m[1] : null; }
  // STRUCT_V1：図表計算の旧ブロック（ck-0 経路表・ck-3 JSON・ck-4 ACL・ck-5 OSPF）の記録を新ブロックへ
  (function () {
    if (st.structV1) return;
    function cp(from, to) { var t = st.tests[from]; if (t && !st.tests[to]) st.tests[to] = { best: t.best, last: t.last, date: t.date, pass: t.pass }; }
    ['ck-0', 'ck-3'].forEach(function (o) { Object.keys(BLOCKS).forEach(function (k) { if (k.indexOf(o + '-') === 0) cp(o, k); }); });
    var a = st.tests['ck-4'], b = st.tests['ck-5'];
    if (a && b && !st.tests['ck-45']) st.tests['ck-45'] = { best: Math.min(a.best, b.best), last: Math.min(a.last || 0, b.last || 0), date: a.date };
    st.structV1 = true; save(st);
  })();
  var GROUPS = {}; D.courses.forEach(function (c) { c.groups.forEach(function (g) { g.course = c; GROUPS[g.id] = g; }); });
  var FT = { c4: [30, 1800], ck: [20, 1800] };
  function hasFT(g) { return g.blocks.length > 1; }
  function ftKey(g) { return 'f-' + g.id; }
  function ftPassed(g) { var t = st.tests[ftKey(g)]; return t && t.best >= PASS; }
  function groupQs(g) { var a = []; g.blocks.forEach(function (b) { a = a.concat(b.q); }); return a.filter(function (k) { return Q[k]; }); }
  function fieldTest(gid) {
    var g = GROUPS[gid]; if (!g) return home();
    var x = FT[g.course.id] || [20, 1800], name = g.name.replace(/^\d+\.\s*/, '');
    runTest(ftKey(g), '分野テスト：' + name, shuffle(groupQs(g)).slice(0, x[0]), '#/c/' + g.course.id, '', null, null, { limit: x[1] });
  }
  function plain(g) { return g.name === '分類' || g.name === '分野'; }
  function allBlocks(c) { var a = []; c.groups.forEach(function (g) { g.blocks.forEach(function (x) { a.push(x); }); }); return a; }
  function passedB(b) { return st.tests[b.id] && st.tests[b.id].best >= PASS; }
  // PLAN_V2 済み＝ブロックのテストに合格、またはその分野の分野テストに合格
  function doneB(b) { var g = BLOCKS[b.id] && BLOCKS[b.id].group; return passedB(b) || !!(g && hasFT(g) && ftPassed(g)); }
  function shortName(b) { return b.course.name + ' ' + (plain(b.group) ? '' : b.group.name.replace(/^\d+\.\s*/, '') + ' ') + b.name; }
  // PASSN_V1 合格回数（記録を始める前の合格は1回と数える）

  // EXAMLOCK_V1 総合試験の受験条件：コース別テスト4つ・SIMのテスト（3問）に各3回合格（9割以上）。
  // パスキー（ハッシュで照合、PKHが空なら鍵なし）で解除。st.unlock に PKH を保存
  var NEED = 3, PKH = '7270318a63cfc4a6822c247657a205750ce319e70a8a2a6c2ee95bc5647bdc29';
  function examReq() {
    var a = D.courses.map(function (c) { var nm = c.id === 'cd' ? 'D&D' : c.name; return { key: 'ex-c-' + c.id, name: 'コース別テスト　' + nm, big: 'コース別テスト　' + nm, href: '#/ex/c/' + c.id }; });
    a.push({ key: 'ex-sim', name: 'SIMのテスト（3問）', big: 'SIMのテスト　3問', href: '#/ex/sim' });
    a.forEach(function (r) { r.n = Math.min(passN(st.tests[r.key]), NEED); });
    return a;
  }
  function reqMet() { return examReq().every(function (r) { return r.n >= NEED; }); }
  function unlocked() { return !!PKH && st.unlock === PKH; }
  function examOpen() { return !PKH || unlocked() || reqMet(); }
  function pkNorm(s) { s = String(s || ''); if (s.normalize) s = s.normalize('NFKC'); return s.trim().toLowerCase(); }
  function passkey() {
    var o = document.createElement('div'); o.className = 'pkw';
    o.innerHTML = '<div class="pks"><h3>パスキー</h3><input type="password" id="pki" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="pke" id="pke"></p><div class="pkb"><button class="btn sub" id="pkn">やめる</button><button class="btn" id="pky">解除する</button></div></div>';
    document.body.appendChild(o);
    var inp = o.querySelector('#pki'); inp.focus();
    function close() { o.remove(); }
    o.onclick = function (e) { if (e.target === o) close(); };
    o.querySelector('#pkn').onclick = close;
    function go() {
      if (sha256('ccna700-final:' + pkNorm(inp.value)) === PKH) { st.unlock = PKH; save(st); close(); route(); }
      else { o.querySelector('#pke').textContent = 'パスキーが違います'; inp.select(); }
    }
    o.querySelector('#pky').onclick = go;
    inp.onkeydown = function (e) { if (e.key === 'Enter') go(); };
  }
  function sha256(s) {
    s = unescape(encodeURIComponent(s));
    function rr(v, n) { return (v >>> n) | (v << (32 - n)); }
    var P = Math.pow, MW = P(2, 32), i, j, out = '', W = [], L = s.length * 8, H = [], K = [], pc = 0, cmp = {};
    for (var cand = 2; pc < 64; cand++) { if (!cmp[cand]) { for (i = 0; i < 313; i += cand) cmp[i] = cand; H[pc] = (P(cand, .5) * MW) | 0; K[pc++] = (P(cand, 1 / 3) * MW) | 0; } }
    s += '\x80'; while (s.length % 64 - 56) s += '\x00';
    for (i = 0; i < s.length; i++) { j = s.charCodeAt(i); W[i >> 2] |= j << ((3 - i) % 4) * 8; }
    W[W.length] = (L / MW) | 0; W[W.length] = L;
    for (j = 0; j < W.length;) {
      var w = W.slice(j, j += 16), oh = H; H = H.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], A = H[0], E = H[4];
        var t1 = H[7] + (rr(E, 6) ^ rr(E, 11) ^ rr(E, 25)) + ((E & H[5]) ^ (~E & H[6])) + K[i] + (w[i] = i < 16 ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(A, 2) ^ rr(A, 13) ^ rr(A, 22)) + ((A & H[1]) ^ (A & H[2]) ^ (H[1] & H[2]));
        H = [(t1 + t2) | 0].concat(H); H[4] = (H[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + oh[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (H[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
    return out;
  }
  function passN(t) { return t ? (t.pass != null ? t.pass : (t.best >= PASS ? 1 : 0)) : 0; }
  function badge(id) {
    var t = st.tests[id]; if (!t) return '';
    return t.best >= PASS ? '<span class="badge ok">合格 ' + pct(t.best) + '%・' + passN(t) + '回</span>' : '<span class="badge">最高 ' + pct(t.best) + '%</span>';
  }

  // ---------- 問題の表示と採点 ----------
  // 問題を描く。mode: 'answer'（解く）または 'show'（正解を見せる）
  function renderQ(q, opts) {
    opts = opts || {};
    var h = '<div class="qhead"><span>' + (opts.head || '') + '</span><span class="qid">' + esc(q.id) + '</span></div>';
    h += '<p class="qtext">' + esc(q.q) + '</p>';
    if (q.fig) h += '<img class="fig" src="' + esc(q.fig) + '" alt="図">';
    if (q.type === 'drag_drop') {
      // 上に答えの枠、下に選択肢カード。show のときはカードを正しい枠に入れて見せる
      var cats = dndCats(q), order = opts.order || q.items.map(function (_, i) { return i; });
      var card = function (i, cls) { return '<button class="dc' + (cls || '') + '" data-i="' + i + '"' + (opts.show ? ' disabled' : '') + '>' + esc(q.items[i].t) + '</button>'; };
      h += '<div class="dd' + (opts.show ? ' shown' : '') + (dndOne(q) ? ' one' : '') + '"><div class="dz">';
      cats.forEach(function (c, k) {
        h += '<div class="slot" data-k="' + k + '"><div class="sh">' + esc(c) + '</div><div class="sl">';
        if (opts.show) q.items.forEach(function (it, i) { if (it.a === c) h += card(i, ' right'); });
        h += '</div></div>';
      });
      h += '</div>';
      var rest = opts.show ? q.items.map(function (_, i) { return i; }).filter(function (i) { return q.items[i].a === NOUSE; }) : order;
      if (!opts.show || rest.length) h += '<div class="pool">' + rest.map(function (i) { return card(i, opts.show ? ' unused' : ''); }).join('') + '</div>';
      h += '</div>';
    } else {
      if (q.multi) h += '<div class="multi">' + q.a.length + 'つ選んでください</div>';
      h += '<div class="choices">' + q.c.map(function (c) {
        var l = label(c), cls = 'ch';
        if (opts.show && q.a.indexOf(l) >= 0) cls += ' right';
        return '<button class="' + cls + '" data-l="' + esc(l) + '"' + (opts.show ? ' disabled' : '') + '>' + esc(c) + '</button>';
      }).join('') + '</div>';
    }
    return h;
  }
  // 答えを集める
  function collect(box, q) {
    if (q.type === 'drag_drop') {
      var cats = dndCats(q), m = {};
      box.querySelectorAll('.dc').forEach(function (c) { var sl = c.closest('.slot'); m[c.dataset.i] = sl ? cats[sl.dataset.k] : ''; });
      return m;
    }
    return Array.prototype.map.call(box.querySelectorAll('.ch.sel'), function (b) { return b.dataset.l; });
  }
  function complete(q, a) {
    if (q.type === 'drag_drop') {
      var n = 0; for (var k in a) if (a[k]) n++;
      return n === q.items.filter(function (it) { return it.a !== NOUSE; }).length;
    }
    return a.length === (q.multi ? q.a.length : 1);
  }
  function judge(q, a) {
    if (q.type === 'drag_drop') return q.items.every(function (it, i) { return (a[i] || NOUSE) === it.a; });
    return a.length === q.a.length && a.every(function (x) { return q.a.indexOf(x) >= 0; });
  }
  // 正誤を画面に出す
  function markQ(box, q, a) {
    if (q.type === 'drag_drop') {
      // 合ったカードはシアン。違ったカードは揺れてから正しい場所へ移り、色を変えて残る
      var dd = box.querySelector('.dd'), cats = dndCats(q), moves = [];
      dd.classList.add('done');
      dd.querySelectorAll('.dc').forEach(function (c) {
        c.disabled = true; c.classList.remove('sel');
        var it = q.items[c.dataset.i];
        if ((a[c.dataset.i] || NOUSE) === it.a) { c.classList.add(it.a === NOUSE ? 'unused' : 'right'); return; }
        c.classList.add('wrong'); moves.push(c);
      });
      if (moves.length) setTimeout(function () {
        moves.forEach(function (c) {
          var it = q.items[c.dataset.i], k = cats.indexOf(it.a);
          (k >= 0 ? dd.querySelector('.slot[data-k="' + k + '"] .sl') : dd.querySelector('.pool')).appendChild(c);
          c.classList.remove('wrong'); c.classList.add('fix');
        });
      }, 650);
    } else {
      box.querySelectorAll('.ch').forEach(function (b) {
        b.disabled = true;
        var l = b.dataset.l;
        if (q.a.indexOf(l) >= 0) b.classList.add('right');
        else if (a.indexOf(l) >= 0) b.classList.add('wrong');
      });
    }
  }
  function answerText(q) {
    if (q.type === 'drag_drop') return q.items.filter(function (it) { return it.a !== NOUSE; }).map(function (it) { return it.a + '：' + it.t; }).join(' ／ ');
    return '正解：' + q.a.join(', ');
  }
  // ---------- D&D ----------
  var NOUSE = '（使わない）';
  function dndCats(q) { return q.cats.filter(function (c) { return c !== NOUSE; }); }
  // 1つの枠に1枚だけ入る問題か
  function dndOne(q) {
    var u = q.items.filter(function (it) { return it.a !== NOUSE; }).map(function (it) { return it.a; });
    return u.length === dndCats(q).length && u.every(function (x, i) { return u.indexOf(x) === i; });
  }
  // 指（マウス）で引っぱって置く。タップで選んで枠をタップしても置ける。枠の中のカードをタップすると下に戻る
  function bindDnd(dd, q, upd) {
    var pool = dd.querySelector('.pool'), one = dndOne(q), sel = null, drag = null;
    var order = Array.prototype.map.call(dd.querySelectorAll('.dc'), function (c) { return c.dataset.i; });
    function toPool(c) {
      c.classList.remove('sel');
      var after = null, pos = order.indexOf(c.dataset.i);
      Array.prototype.some.call(pool.children, function (x) { if (order.indexOf(x.dataset.i) > pos) { after = x; return true; } return false; });
      pool.insertBefore(c, after);
    }
    function put(c, slot) {
      c.classList.remove('sel');
      var sl = slot.querySelector('.sl');
      if (one) Array.prototype.forEach.call(sl.children, function (x) { if (x !== c) toPool(x); });
      sl.appendChild(c); bump(slot);
    }
    function bump(slot) { slot.classList.remove('got'); void slot.offsetWidth; slot.classList.add('got'); }
    function pick(c) { if (sel) sel.classList.remove('sel'); sel = c === sel ? null : c; if (sel) sel.classList.add('sel'); dd.classList.toggle('picking', !!sel); }
    function tapCard(c) {
      var slot = c.closest('.slot');
      // 選んだカードがあるときは、その枠に置く。ないときは枠のカードを下に戻す
      if (slot) { if (sel) { var s2 = sel; pick(s2); put(s2, slot); } else toPool(c); upd(); return; }
      pick(c);
    }
    dd.querySelectorAll('.slot').forEach(function (slot) {
      slot.addEventListener('click', function (e) {
        if (!sel || dd.classList.contains('done') || e.target.closest('.dc')) return;
        var c = sel; pick(c); put(c, slot); upd();
      });
    });
    function target(x, y) {
      var el = document.elementFromPoint(x, y);
      return el ? (el.closest('.slot') || el.closest('.pool')) : null;
    }
    function over(t) { dd.querySelectorAll('.over').forEach(function (x) { if (x !== t) x.classList.remove('over'); }); if (t) t.classList.add('over'); }
    function scrollLoop() {
      if (!drag || !drag.on) return;
      var y = drag.y, h = window.innerHeight, v = 0, top = 70, bot = 90;
      if (y < top) v = -Math.ceil((top - y) / 4); else if (y > h - bot) v = Math.ceil((y - (h - bot)) / 4);
      if (v) { window.scrollBy(0, v); over(target(drag.x, drag.y)); }
      drag.raf = requestAnimationFrame(scrollLoop);
    }
    dd.querySelectorAll('.dc').forEach(function (c) {
      c.addEventListener('pointerdown', function (e) {
        if (dd.classList.contains('done') || (e.pointerType === 'mouse' && e.button !== 0)) return;
        var r = c.getBoundingClientRect();
        drag = { c: c, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, on: false };
        try { c.setPointerCapture(e.pointerId); } catch (er) {}
      });
      c.addEventListener('pointermove', function (e) {
        if (!drag || drag.c !== c || e.pointerId !== drag.id) return;
        drag.x = e.clientX; drag.y = e.clientY;
        if (!drag.on) {
          if (Math.abs(drag.x - drag.sx) + Math.abs(drag.y - drag.sy) < 8) return;
          drag.on = true; if (sel) pick(sel);
          var g = c.cloneNode(true); g.className = 'dc ghost'; g.style.width = drag.w + 'px';
          document.body.appendChild(g); drag.g = g; c.classList.add('lift'); dd.classList.add('dragging');
          drag.raf = requestAnimationFrame(scrollLoop);
        }
        drag.g.style.transform = 'translate(' + (drag.x - drag.dx) + 'px,' + (drag.y - drag.dy) + 'px) rotate(-1.5deg)';
        over(target(drag.x, drag.y));
        e.preventDefault();
      });
      function end(e, cancel) {
        if (!drag || drag.c !== c) return;
        var d = drag; drag = null;
        if (!d.on) { if (!cancel) tapCard(c); return; }
        cancelAnimationFrame(d.raf); d.g.parentNode.removeChild(d.g);
        c.classList.remove('lift'); dd.classList.remove('dragging'); over(null);
        var t = cancel ? null : target(d.x, d.y);
        if (t && t.classList.contains('slot')) put(c, t); else if (t === pool) toPool(c);
        upd();
      }
      c.addEventListener('pointerup', function (e) { end(e, false); });
      c.addEventListener('pointercancel', function (e) { end(e, true); });
      c.addEventListener('click', function (e) { e.preventDefault(); });
    });
  }

  // 1問を解かせる。終わったら done(正誤, 答え) を呼ぶ
  function ask(box, q, head, done, conf) {  // TESTCONFIRM_V1 conf：選んでも進まない
    var order = q.type === 'drag_drop' ? shuffle(q.items.map(function (_, i) { return i; })) : null;
    window.scrollTo(0, 0);
    box.innerHTML = '<div class="card">' + renderQ(q, { head: head, order: order }) + '<div id="fb"></div><div class="btns act" id="actbar"><button class="btn" id="go" disabled>' + (conf ? '次へ' : '答える') + '</button></div></div>';
    var go = box.querySelector('#go');
    if (q.type !== 'drag_drop' && !q.multi && !conf) go.style.display = 'none';
    function upd() { go.disabled = !complete(q, collect(box, q)); }
    box.querySelectorAll('.ch').forEach(function (b) {
      b.onclick = function () {
        if (!q.multi) box.querySelectorAll('.ch').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.toggle('sel'); upd();
        if (!q.multi && !conf && complete(q, collect(box, q))) go.click();
      };
    });
    if (q.type === 'drag_drop') bindDnd(box.querySelector('.dd'), q, upd);
    go.onclick = function () {
      var a = collect(box, q); go.parentNode.removeChild(go);
      done(judge(q, a), a);
    };
  }

  // ---------- 問題画面の上のバー ----------
  var MODES = [['memo', '覚える'], ['practice', '練習'], ['test', 'テスト']];
  // FTNAME_V1 1ブロックだけの分野は、そのブロックのテストを「分野テスト」と呼ぶ
  function soloB(b) { var g = BLOCKS[b.id] && BLOCKS[b.id].group; return !!(g && g.blocks.length === 1); }
  function tName(b) { return soloB(b) ? '分野テスト' : 'テスト'; }
  function modes(b) { return MODES.filter(function (m) { return !(m[0] === 'memo' && b.course.noMemo); }).map(function (m) { return m[0] === 'test' && soloB(b) ? ['test', '分野テスト'] : m; }); }
  function curSet(b) { return (st.set && st.set[b.id]) || 1; }
  function nSets(b) { return Math.ceil(b.q.length / SET); }
  function modeHref(b, m) {
    if (m === 'test') return '#/b/' + b.id + '/test';
    if (m === 'memo' && !b.course.noMemo) return '#/b/' + b.id + '/memo/' + curSet(b);
    return '#/b/' + b.id + '/practice/' + curSet(b);
  }
  // セット番号の並び（練習を終えたセットには✓）
  function setNav(b, mode, n) {
    var h = '<div class="setnav"><span>セット</span>';
    for (var i = 1; i <= nSets(b); i++) h += '<a href="#/b/' + b.id + '/' + mode + '/' + i + '" class="' + (i === n ? 'cur' : '') + (st.pdone && st.pdone[b.id + ':' + i] ? ' done' : '') + '">' + i + '</a>';
    return h + '</div>';
  }
  function pills(b, cur) {
    return '<div class="pills">' + modes(b).map(function (m) {
      return '<a class="pill' + (m[0] === (cur || 'test') ? ' f' : '') + '" href="' + modeHref(b, m[0]) + '">' + m[1] + '</a>';
    }).join('') + '</div>';
  }
  function qbar(close, title, right, menu, extra) {
    document.body.classList.add('q');
    return '<div class="qtop"><div class="qbar"><a class="x" href="' + close + '" aria-label="閉じる">✕</a>' +
      (menu ? '<button class="qt" id="qt">' + esc(title) + ' <span>▾</span></button>' : '<span class="qt">' + esc(title) + '</span>') +
      '<span class="qr" id="qr">' + (right || '') + '</span></div><div class="qpb"><i id="pb" style="width:0"></i></div>' + (extra || '') +
      (menu ? '<div class="qmenu" id="qm" hidden>' + menu + '</div>' : '') + '</div>';
  }
  // 正解は大きな○、不正解は×と揺れ
  function flash(ok, card) {
    if (ok) {
      var f = document.createElement('div'); f.className = 'flash ok'; f.innerHTML = '<span class="ring"></span>';
      document.body.appendChild(f); setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 750);
    }
    if (!ok && card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
    if (navigator.vibrate && !ok) try { navigator.vibrate(120); } catch (e) {}
  }
  function bindMenu() {
    var t = document.getElementById('qt'), m = document.getElementById('qm');
    if (t && m) t.onclick = function () { m.hidden = !m.hidden; };
  }
  function blockMenu(b, cur) {
    var h = '<div class="mg">モード</div>' + pills(b, cur) + '<div class="mg">ブロック</div>';
    b.course.groups.forEach(function (g) {
      if (!plain(g)) h += '<div class="mg2">' + esc(g.name) + '</div>';
      g.blocks.forEach(function (x) {
        h += '<a class="mi' + (x === b ? ' cur' : '') + '" href="' + modeHref(x, cur) + '">' + esc(x.name) + '<span>' + x.q.length + '問' + badge(x.id) + '</span></a>';
      });
    });
    return h;
  }
  function nextBlock(b) { var a = allBlocks(b.course), k = a.indexOf(b); return a[k + 1] || null; }

  // ---------- ホーム ----------
  var SVG = {
    c4: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 12h8M8 15h5"/>',
    cf: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/><path d="M10 12h4"/>',
    cd: '<rect x="3" y="4" width="8" height="6" rx="1.5"/><rect x="13" y="14" width="8" height="6" rx="1.5"/><path d="M7 10v4a3 3 0 0 0 3 3h3"/>',
    ck: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>'
  };
  function icon(id) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (SVG[id] || SVG.c4) + '</svg>'; }
  // 合格したブロックをランプで（スイッチのポート風）
  function lamps(bl, cls) { return '<span class="' + (cls || 'lamps') + '">' + bl.map(function (b) { return '<i class="' + (passedB(b) ? 'u' : '') + '"></i>'; }).join('') + '</span>'; }
  function courseCard(c) {
    var bl = allBlocks(c), p = bl.filter(doneB).length, n = bl.reduce(function (s, b) { return s + b.q.length; }, 0);
    return '<a class="cc cch" href="#/c/' + c.id + '"><span class="ic">' + icon(c.id) + '</span><span class="ct"><b>' + esc(c.name) + '</b><small>' + n + ' Q · ' + bl.length + ' BLK</small></span>' +
      '<span class="cr"><span class="cv">' + p + '<i>/' + bl.length + '</i></span>' + lamps(bl) + '</span><span class="ar">›</span></a>';
  }
  // コースのページ：ブロックを並べ、行から覚える・練習・テストへ
  // 覚える・練習・テストのアイコン
  var MIC = {
    memo: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5v14c-2.5-1.5-5.5-1.5-8 0z"/><path d="M20 5.5C17.5 4 14.5 4 12 5.5v14c2.5-1.5 5.5-1.5 8 0z"/>',
    practice: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
    test: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'
  };
  function mic(m) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + MIC[m] + '</svg>'; }
  function curOf(b) { var m = st.last && /^#\/b\/([^/]+)\/(memo|practice|test)/.exec(st.last.href); return m && m[1] === b.id ? m[2] : null; }
  function modeTiles(b) {
    var cur = curOf(b);
    return '<div class="mt">' + modes(b).map(function (m) {
      return '<a class="mt-' + m[0] + (m[0] === cur ? ' now' : '') + '" href="' + modeHref(b, m[0]) + '">' + mic(m[0]) + '<span>' + m[1] + '</span></a>';
    }).join('') + '</div>';
  }
  function setDots(b) {
    var n = nSets(b), h = '<span class="sd">';
    for (var i = 1; i <= n; i++) h += '<i class="' + (st.pdone && st.pdone[b.id + ':' + i] ? 'u' : '') + '"></i>';
    return h + '</span>';
  }
  // CEXIN_V1 コース別テスト・SIMのテストのカード（合格 n/3）
  function cexCard(key, title, sub, href) {
    var t = st.tests[key], n = passN(t), ok = n >= NEED;
    return '<a class="ftc cex' + (ok ? ' passed' : '') + '" href="' + href + '"><span class="t"><b>' + title + '</b><small>' + sub + '</small></span>' +
      '<span class="bs' + (ok ? ' pass' : '') + '">' + (n > NEED ? '合格 ' + n + '回 ✓' : '合格 ' + n + ' / ' + NEED + (n === NEED ? ' ✓' : '')) + '</span><span class="go">' + mic('test') + '受ける</span></a>';
  }
  function coursePage(cid) {
    var c = D.courses.filter(function (x) { return x.id === cid; })[0]; if (!c) return home();
    var bl = allBlocks(c), p = bl.filter(doneB).length;
    var h = '<div class="pbarhd"><a href="#/books" class="back">‹ 問題集</a></div><h1>' + esc(c.name) + '</h1><p class="lead">合格 <b>' + p + '</b> / ' + bl.length + ' ブロック ' + lamps(bl) + '</p>' + cexCard('ex-c-' + c.id, 'コース別テスト', (EXC[c.id] || [20, 1200])[0] + '問・' + ((EXC[c.id] || [20, 1200])[1] / 60) + '分', '#/ex/c/' + c.id) + '<div class="cc"><div class="ccb">';
    // 分野（ドメイン）は見出しをタップで開け閉め。最初は学習中か、まだ合格していないブロックがある最初の分野だけ開く
    if (!st.open || typeof st.open !== 'object') st.open = {};
    var auto = -1;
    c.groups.forEach(function (g, gi) { if (auto < 0 && g.blocks.some(function (x) { return curOf(x); })) auto = gi; });
    if (auto < 0) c.groups.forEach(function (g, gi) { if (auto < 0 && !g.blocks.every(doneB)) auto = gi; });
    c.groups.forEach(function (g, gi) {
      var gk = c.id + ':' + gi, open = plain(g) || (gk in st.open ? st.open[gk] : gi === auto);
      if (!plain(g)) {
        var mm = /^(\d+)\.\s*(.*)$/.exec(g.name) || [0, '', g.name], nq = g.blocks.reduce(function (s, x) { return s + x.q.length; }, 0);
        h += '<button class="dh tg' + (open ? ' open' : '') + '" data-g="' + gk + '"><span class="dn">' + ('0' + mm[1]).slice(-2) + '</span><span class="dt"><b>' + esc(mm[2]) + '</b><small>' + g.blocks.length + 'ブロック・' + nq + '問</small>' + (hasFT(g) ? '<span class="fs">ブロック合格 ' + g.blocks.filter(passedB).length + '/' + g.blocks.length + ' · 分野テスト ' + (ftPassed(g) ? '合格' : '未') + '</span>' : '') + '</span>' +
          '<span class="dr">' + lamps(g.blocks) + '<i class="chv"></i></span></button>';
      }
      h += '<div class="dg"' + (open ? '' : ' hidden') + '>';
      g.blocks.forEach(function (b) {
        var t = st.tests[b.id], pass = passedB(b), now = !!curOf(b);
        var stt = pass ? '<span class="bs pass">合格 ' + pct(t.best) + '%・' + passN(t) + '回</span>' : now ? '<span class="bs now">学習中</span>' : t ? '<span class="bs">最高 ' + pct(t.best) + '%</span>' : '';
        h += '<div class="br' + (pass ? ' passed' : '') + (now ? ' cur' : '') + '"><div class="brt"><b>' + esc(b.name) + '</b><span class="bq">' + b.q.length + '問</span>' + stt + '</div>' +
          '<div class="bsets"><span>練習済みセット</span>' + setDots(b) + '</div>' + modeTiles(b) + '</div>';
      });
      if (hasFT(g)) {
        var ft = st.tests[ftKey(g)], fx = FT[c.id] || [20, 1800], nq2 = groupQs(g).length;
        h += '<a class="ftc' + (ftPassed(g) ? ' passed' : '') + '" href="#/f/' + g.id + '"><span class="t"><b>分野テスト</b><small>' + nq2 + '問から' + Math.min(fx[0], nq2) + '問 · ' + (fx[1] / 60) + '分 · 9割で合格</small></span>' +
          (ft ? '<span class="bs' + (ftPassed(g) ? ' pass">合格 ' + pct(ft.best) + '%・' + passN(ft) + '回' : '">最高 ' + pct(ft.best) + '%') + '</span>' : '') + '<span class="go">' + mic('test') + 'テスト</span></a>';
      }
      h += '</div>';
    });
    app.innerHTML = h + '</div></div>';
    app.querySelectorAll('.dh.tg').forEach(function (t) {
      t.onclick = function () {
        var g = t.nextElementSibling, o = g.hidden; g.hidden = !o; t.classList.toggle('open', o);
        st.open[t.dataset.g] = o; save(st);
      };
    });
  }
  // 「次はこれ」：大きい字＝モードとセット、小さい字＝コース・分野・ブロック
  // NEXT_V2：上から順に、まだ合格していない最初のブロック。その中で練習を終えていない最初のセット
  function nextUp() {
    var btn = st.last && st.last.href ? '続ける' : 'はじめる', b = null;
    var fg = null;
    D.courses.some(function (c) { return c.groups.some(function (g) {
      var x = g.blocks.filter(function (y) { return !doneB(y); })[0];
      if (x) { b = BLOCKS[x.id]; return true; }
      if (hasFT(g) && !ftPassed(g)) { fg = g; return true; }
    }); });
    if (fg) return { href: '#/f/' + fg.id, big: '分野テスト', small: fg.course.name + '・' + fg.name.replace(/^\d+\.\s*/, ''), btn: btn };
    if (!b) {
      // NEXT_V3：ブロックが済んだらSIM（番号の小さい順）、全部済んだら総合試験
      var sm = D.sims.slice().sort(function (x, y) { return x.no - y.no; }).filter(function (x) { return !st.sim[x.no]; })[0];
      if (sm) {
        var tm = st.last && st.last.href === '#/sim/' + sm.no + '/prac';
        return { href: '#/sim/' + sm.no + '/' + (tm ? 'test' : 'prac'), big: 'SIM ' + (tm ? 'テスト' : '練習') + '　実践問題' + sm.no, small: 'SIM・' + sm.name, btn: btn };
      }
      if (!unlocked()) { var rq = examReq().filter(function (r) { return r.n < NEED; })[0]; if (rq) return { href: rq.href, big: rq.big, small: '試験・合格 ' + rq.n + ' / ' + NEED + '回（総合試験の受験条件）', btn: '始める' }; }
      return { href: '#/ex/all', big: '総合試験', small: 'SIM 5問 → 選択' + nSel() + '問・120分', btn: '始める' };
    }
    var n = 0, sets = nSets(b);
    for (var k = 1; k <= sets; k++) if (!(st.pdone && st.pdone[b.id + ':' + k])) { n = k; break; }
    var mode = !n ? 'test' : (b.course.noMemo || (st.last && st.last.href === '#/b/' + b.id + '/memo/' + n)) ? 'practice' : 'memo';
    var href = mode === 'test' ? '#/b/' + b.id + '/test' : '#/b/' + b.id + '/' + mode + '/' + n;
    var big = { memo: '覚える', practice: '練習', test: tName(b) }[mode] + (n ? '　' + n + 'セット目' : '');
    var small = b.course.name + '・' + (plain(b.group) ? '' : b.group.name.replace(/^\d+\.\s*/, '') + '・') + b.name;
    return { href: href, big: big, small: small, btn: btn };
  }
  function home() {
    var nx = nextUp(), total = 0, passed = 0;
    D.courses.forEach(function (c) { allBlocks(c).forEach(function (b) { total++; if (doneB(b)) passed++; }); });
    var h = '<div class="prompt"><b>koredake#</b> show status<i></i></div>';
    h += ringCard();
    if (planOn()) h += planCard(); else {
    h += '<a href="#" class="edr" id="edl"><span class="ei"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg></span><b>受験日を設定する</b><small>受験日までの今日の分を出します</small><span class="ar">›</span></a>';
    h += '<a class="next today" href="' + esc(nx.href) + '"><small>今日やること' + (streak() ? '<em>連続 ' + streak() + '日</em>' : '') + '</small><b>' + esc(nx.big) + '</b><span class="ns">' + esc(nx.small) + '</span><span class="nb">' + nx.btn + ' ▸</span></a>'; }
    h += reviewCards();
    app.innerHTML = h;
    var el = document.getElementById('edl'); if (el) el.onclick = function (e) { e.preventDefault(); examDate(); };
    var eh = document.getElementById('edh'); if (eh) eh.onclick = function (e) { e.preventDefault(); examDate(); };
  }
  // TABS3_V1 ホームの入口：問題集・SIM・総合試験
  function mini(n, u) { var h = '<span class="lm">'; for (var k = 0; k < n; k++) h += '<i' + (k < u ? ' class="u"' : '') + '></i>'; return h + '</span>'; }
  function entries(passed, total) {
    var np = D.sims.filter(function (x) { return st.sim[x.no]; }).length, ta = st.tests['ex-all'];
    function row(href, ic, name, sub, val, cls) { return '<a class="er' + (cls || '') + '" href="' + href + '"><span class="ic">' + ic + '</span><span class="t"><b>' + name + '</b><small>' + sub + '</small></span><span class="v">' + val + '</span><span class="ar">›</span></a>'; }
    return '<div class="panel ents"><div class="ph"><span class="lbl">STATUS</span><span></span></div>' +
      row('#/books', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5C6.5 4 9.5 4 12 5.5v14c-2.5-1.5-5.5-1.5-8 0z"/><path d="M20 5.5C17.5 4 14.5 4 12 5.5v14c2.5-1.5 5.5-1.5 8 0z"/></svg>', '問題集', '4コース', passed + '<i>/' + total + '</i>' + mini(total, passed)) +
      row('#/sim', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/></svg>', 'SIM', 'CLIで実機操作 · ' + D.sims.length + '問', np + '<i>/' + D.sims.length + '</i>' + mini(D.sims.length, np)) +
      row('#/ex/all', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6v2h4v15H5V6h4z"/><path d="M9 13l2 2 4-4"/></svg>', '総合試験', 'SIM 5 → 選択 ' + nSel() + ' · 120分', (ta ? Math.round(ta.best * 200) : '-') + '<i>/200</i><small>合格 ' + passN(ta) + '回</small>', ' ex') + '</div>';
  }


  // ---------- PLAN_V1 受験日からの計画 ----------
  // st.plan={exam,start}  st.rv[qid]={d:次の日, s:'B'(1回目正解→7日後に1回)|0..4(間違えた→1,3,7,14,30日後)}  st.plog[日]={q0,r0,r}
  var LAD = [1, 3, 7, 14, 30], RVCAP = 60;
  function pd(s) { var x = s.split('-'); return new Date(+x[0], x[1] - 1, +x[2]); }
  function dAdd(s, n) { var d = pd(s); d.setDate(d.getDate() + n); return today(d); }
  function dDiff(a, b) { return Math.round((pd(b) - pd(a)) / 864e5); }
  function planOn() { return !!(st.plan && st.plan.exam && dDiff(today(), st.plan.exam) > 0); }
  function phases() {
    var E = st.plan.exam, T = Math.min(30, Math.max(1, dDiff(st.plan.start, E))), l3 = Math.round(T * 7 / 30), l2 = Math.round(T * 13 / 30);
    return { e1: dAdd(E, -(l2 + l3)), e2: dAdd(E, -l3), E: E };
  }
  function phaseNow() { var P = phases(), t = today(); return t < P.e1 ? 1 : t < P.e2 ? 2 : 3; }
  function openSets() {
    var a = []; st.pdone = st.pdone || {};
    D.courses.forEach(function (c) { allBlocks(c).forEach(function (x) { var b = BLOCKS[x.id]; if (doneB(b)) return; for (var k = 1; k <= nSets(b); k++) if (!st.pdone[b.id + ':' + k]) a.push({ b: b, k: k, n: b.q.slice((k - 1) * SET, k * SET).length }); }); });
    return a;
  }
  function stepsLeft() {
    var n = openSets().length;
    D.courses.forEach(function (c) { allBlocks(c).forEach(function (x) { if (!doneB(x)) n++; }); c.groups.forEach(function (g) { if (hasFT(g) && !ftPassed(g)) n++; }); });
    n += D.sims.filter(function (x) { return !st.sim[x.no]; }).length;
    if (!unlocked()) examReq().forEach(function (r) { n += NEED - r.n; });
    return n;
  }
  // PLAN_V2 1周目の分野のテスト（複数ブロック＝分野テスト、1ブロック＝ブロックのテスト）。1回受けたら済み（不合格は2周目で）
  function p1Tests() {
    var a = [];
    D.courses.forEach(function (c) { c.groups.forEach(function (g) {
      if (hasFT(g)) { if (!st.tests[ftKey(g)]) a.push({ g: g, key: ftKey(g), n: Math.min((FT[c.id] || [20])[0], groupQs(g).length), href: '#/f/' + g.id, big: '分野テスト' }); }
      else { var b = BLOCKS[g.blocks[0].id]; if (!st.tests[b.id]) a.push({ g: g, key: b.id, n: b.q.length, href: '#/b/' + b.id + '/test', big: '分野テスト' }); }
    }); });
    return a;
  }
  function simsLeft() { return D.sims.filter(function (x) { return !st.sim[x.no]; }).length; }
  function simNext() {
    var sm = D.sims.slice().sort(function (x, y) { return x.no - y.no; }).filter(function (x) { return !st.sim[x.no]; })[0]; if (!sm) return null;
    var tm = st.last && st.last.href === '#/sim/' + sm.no + '/prac';
    return { href: '#/sim/' + sm.no + '/' + (tm ? 'test' : 'prac'), big: 'SIM ' + (tm ? 'テスト' : '練習') + '　実践問題' + sm.no, small: 'SIM・' + sm.name };
  }
  function qLeft() { return openSets().reduce(function (s, x) { return s + x.n; }, 0) + p1Tests().reduce(function (s, x) { return s + x.n; }, 0); }
  function plog() {
    st.plog = st.plog || {}; var t = today(), L = st.plog[t];
    if (!L) { L = st.plog[t] = { q0: qLeft(), r0: stepsLeft(), s0: simsLeft(), r: 0 }; Object.keys(st.plog).forEach(function (k) { if (dDiff(k, t) > 40) delete st.plog[k]; }); save(st); }
    return L;
  }
  // 1周目：テストを飛ばして、覚える→練習の次のセット
  function p1Next() {
    var os = openSets(), pt = p1Tests(), s = null, tq = null;
    // 上から分野ごとに：練習の残るセットが先、分野のセットが全部済んだらその分野のテスト
    D.courses.some(function (c) { return c.groups.some(function (g) {
      s = os.filter(function (x) { return x.b.group === g || (x.b.group && x.b.group.id === g.id); })[0] || null; if (s) return true;
      tq = pt.filter(function (x) { return x.g === g; })[0] || null; return !!tq;
    }); });
    if (tq) return { href: tq.href, big: tq.big, small: tq.g.course.name + '・' + (plain(tq.g) ? BLOCKS[tq.g.blocks[0].id].name : tq.g.name.replace(/^\d+\.\s*/, '')) };
    if (!s) return null; var b = s.b, n = s.k;
    var mode = (b.course.noMemo || (st.last && st.last.href === '#/b/' + b.id + '/memo/' + n)) ? 'practice' : 'memo';
    return { href: '#/b/' + b.id + '/' + mode + '/' + n, big: (mode === 'memo' ? '覚える' : '練習') + '　' + n + 'セット目', small: b.course.name + '・' + (plain(b.group) ? '' : b.group.name.replace(/^\d+\.\s*/, '') + '・') + b.name };
  }
  function rvDue() {
    var t = today(), a = Object.keys(st.rv || {}).filter(function (k) { return Q[k] && st.rv[k].d <= t; });
    if (phaseNow() === 3) wrongIds().concat(weakIds()).forEach(function (k) { if (a.indexOf(k) < 0) a.push(k); });
    return a;
  }
  function rvLeft() { return Math.max(0, Math.min(rvDue().length, RVCAP - plog().r)); }
  function rvMark(qid, ok) {
    var r = st.rv[qid], t = today();
    if (r) {
      if (!ok) st.rv[qid] = { d: dAdd(t, 1), s: 0 };
      else if (r.s === 'B' || r.s + 1 >= LAD.length) delete st.rv[qid];
      else st.rv[qid] = { d: dAdd(t, LAD[r.s + 1]), s: r.s + 1 };
    }
    note(qid, ok); plog().r++; save(st);
  }
  // 練習の1回目の答えで復習の日を決める（計画中だけ。間違えた・苦手には数えない）
  function rvTest(qid, ok) {
    if (!planOn()) return; st.rv = st.rv || {};
    if (!ok) st.rv[qid] = { d: dAdd(today(), 1), s: 0 };
  }
  function rvFirst(qid, ok) {
    if (!planOn()) return; st.rv = st.rv || {}; if (st.rv[qid]) return;
    st.rv[qid] = ok ? { d: dAdd(today(), 7), s: 'B' } : { d: dAdd(today(), 1), s: 0 };
  }
  function planToday() {
    var P = phases(), ph = phaseNow(), L = plog(), t = today(), go = null;
    if (ph === 1 && qLeft()) {
      // PLAN_V3 SIM：朝の未合格数÷1周目の残り日数。選択の今日の分が済んだら出す（合格済みは出さない）
      var dl1 = Math.max(1, dDiff(t, P.e1)), q = Math.ceil(L.q0 / dl1), dq = L.q0 - qLeft();
      var sl = simsLeft(); if (L.s0 == null) { L.s0 = sl; save(st); }
      var sq = Math.ceil(L.s0 / dl1), ds = L.s0 - sl, qd = dq >= q, sd = ds >= sq || !sl;
      go = { done: qd && sd, p: (Math.min(1, dq / q) * q + (sq ? Math.min(1, ds / sq) * sq * 10 : 0)) / (q + sq * 10), nx: qd ? (sd ? null : simNext()) : p1Next() };
    } else {
      var R = stepsLeft();
      if (R) { var end = ph === 3 ? P.E : P.e2, qq = Math.ceil(L.r0 / Math.max(1, dDiff(t, end))), ds = L.r0 - R; go = { done: ds >= qq, p: Math.min(1, ds / qq), nx: nextUp() }; }
      else if (ph === 3 && examOpen()) { var ta = st.tests['ex-all'], dn = !!(ta && ta.date === t); go = { done: dn, p: dn ? 1 : 0, nx: { href: '#/ex/all', big: '総合試験', small: 'SIM 5問 → 選択' + nSel() + '問・120分' } }; }
      else go = { done: true, p: 1 };
    }
    var left = rvLeft(), r = L.r;
    return { ph: ph, go: go, rv: { left: left, done: !left, p: r + left ? r / (r + left) : 1 } };
  }
  function planCard() {
    var T = planToday(), t = today(), dl = dDiff(t, st.plan.exam), md = (+t.slice(5, 7)) + '/' + (+t.slice(8));
    var BK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    var RI = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/></svg>';
    function row(ic, cls, name, sub, p, done, href, btn, bc) {
      if (done) return '<div class="rw da"><span class="ic">' + '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' + '</span><span class="t"><b>' + name + '</b></span><span class="ok2">DONE</span></div>';
      return '<a class="rw" href="' + esc(href) + '"><span class="ic' + cls + '">' + ic + '</span><span class="t"><b>' + name + '</b><small>' + esc(sub) + '</small><span class="bar' + cls + '"><i style="width:' + Math.round(p * 100) + '%"></i></span></span><span class="go' + bc + '">' + btn + ' ›</span></a>';
    }
    var g = T.go, h = '<div class="plx"><div class="hd"><small>今日やること · ' + md + ' · ' + ['', '1周目', '2周目', '最後'][T.ph] + '</small><span class="edh" id="edh">受験まで <b>' + dl + '</b> 日</span></div>';
    var allDone = (g.done || !g.nx) && T.rv.done;
    if (!allDone) {
      h += row(BK, '', '進める', g.nx ? g.nx.big.replace(/\u3000/g, ' ') + ' · ' + g.nx.small : '', g.p, g.done || !g.nx, g.nx && g.nx.href, g.p > 0 ? '続ける' : '始める', '');
      h += row(RI, ' c', '復習', 'ランダムな順', T.rv.p, T.rv.done, '#/plan/rv', '始める', ' s');
    } else {
      // PLAN_V4 完了カード：目盛りつきのリングが閉じてチェック。動きはその日に初めて出たときだけ
      markDay(); var L = plog(), an = !L.shown; if (an) { L.shown = 1; save(st); }
      var R = 46, C = (2 * Math.PI * R).toFixed(1), tk = '';
      for (var i = 0; i < 60; i++) { var th = i / 60 * 2 * Math.PI, r1 = i % 5 ? 55 : 53.5; tk += '<line x1="' + (60 + r1 * Math.cos(th)).toFixed(2) + '" y1="' + (60 + r1 * Math.sin(th)).toFixed(2) + '" x2="' + (60 + 57.5 * Math.cos(th)).toFixed(2) + '" y2="' + (60 + 57.5 * Math.sin(th)).toFixed(2) + '"/>'; }
      h = h.replace('<div class="plx">', '<div class="plx fr">');
      h += '<div class="dnA' + (an ? ' an' : '') + '"><svg viewBox="0 0 120 120"><g class="tk">' + tk + '</g><circle cx="60" cy="60" r="' + R + '" class="t"/><circle cx="60" cy="60" r="' + R + '" class="a" style="stroke-dasharray:' + C + ';--c:' + C + '" transform="rotate(-90 60 60)"/><path class="ck" d="M40 61l14 14 27-29"/></svg>' +
        '<b>完了</b>' + (streak() ? '<span class="sk">連続<em>' + streak() + '</em>日</span>' : '') + '</div>';
    }
    return h + '</div>';
  }
  // 復習：期日が来た問題（最後の期間は間違えた・苦手も）をランダムに。1日60問まで。途中でやめても答えた分は残る
  function planRv() {
    if (!planOn()) return location.replace('#/');
    var queue = shuffle(rvDue()).slice(0, rvLeft()), total = queue.length, done = 0, first = {};
    if (!total) return location.replace('#/');
    app.innerHTML = qbar('#/', '復習', '') + '<div id="box"></div>';
    var box = document.getElementById('box');
    function bar() { document.getElementById('pb').style.width = (done / total * 100) + '%'; document.getElementById('qr').textContent = done + '/' + total; }
    function next() {
      bar();
      if (!queue.length) {
        box.innerHTML = '<div class="card"><p class="result ok">今日の復習は終わりです。</p><div class="btns"><a class="btn" href="#/">ホームへ</a></div></div>';
        return;
      }
      var qid = queue.shift(), q = Q[qid];
      ask(box, q, '', function (ok, a) {
        var card = box.querySelector('.card'); markQ(card, q, a); flash(ok, card);
        if (!(qid in first)) { first[qid] = ok; rvMark(qid, ok); }
        if (ok) done++; else queue.splice(Math.min(3, queue.length), 0, qid);
        bar();
        box.querySelector('#actbar').innerHTML = '<button class="btn" id="nx">次へ</button>';
        box.querySelector('#nx').onclick = next;
      });
    }
    next();
  }
  function examDate() {
    var o = document.createElement('div'); o.className = 'pkw';
    var cur = st.plan && st.plan.exam || '';
    o.innerHTML = '<div class="pks"><h3>受験日</h3><p class="pkx">入れると、受験日までに終わるように今日の分を出します（最長30日、1周目・2周目・最後を10:13:7）。いつでも変えられます。</p><input type="date" id="edi" min="' + dAdd(today(), 1) + '" value="' + cur + '"><p class="pke" id="ede"></p><div class="pkb">' + (cur ? '<button class="btn sub" id="edc">消す</button>' : '<button class="btn sub" id="edn">やめる</button>') + '<button class="btn" id="edy">決める</button></div></div>';
    document.body.appendChild(o);
    function close() { o.remove(); }
    o.onclick = function (e) { if (e.target === o) close(); };
    var n = o.querySelector('#edn'); if (n) n.onclick = close;
    var cl = o.querySelector('#edc'); if (cl) cl.onclick = function () { delete st.plan; save(st); close(); route(); };
    o.querySelector('#edy').onclick = function () {
      var v = o.querySelector('#edi').value;
      if (!v || dDiff(today(), v) < 1) { o.querySelector('#ede').textContent = '明日以降の日付を入れてください'; return; }
      if (!st.plan || st.plan.exam !== v) { st.plan = { exam: v, start: today() }; if (st.plog) delete st.plog[today()]; }
      save(st); close(); route();
    };
  }
  // RING_V1 ホームの進捗：全体のリング＋コース・SIMの小リング＋総合試験
  function ringCard() {
    var up = 0, tot = 0, rows = '';
    function mini(u, n) {
      if (!u) return '<svg class="mr" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.5" class="z"/></svg>';
      var L = 2 * Math.PI * 7.5;
      return '<svg class="mr" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.5" class="t"/><circle cx="10" cy="10" r="7.5" class="a" stroke-dasharray="' + (L * u / n).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 10 10)"/></svg>';
    }
    function row(href, name, u, n) { return '<a class="rw" href="' + href + '">' + mini(u, n) + '<b>' + esc(name) + '</b><span class="' + (u ? '' : 'z') + '">' + u + '<i> / ' + n + '</i></span></a>'; }
    D.courses.forEach(function (c) {
      var bs = allBlocks(c), u = bs.filter(doneB).length;
      up += u; tot += bs.length;
      c.groups.forEach(function (g) { if (hasFT(g)) { tot++; if (ftPassed(g)) up++; } });
      rows += row('#/c/' + c.id, c.id === 'cd' ? 'D&D' : c.name, u, bs.length);
    });
    var sp = D.sims.filter(function (x) { return st.sim[x.no]; }).length;
    up += sp; tot += D.sims.length;
    rows += row('#/sim', 'SIM', sp, D.sims.length);
    var ta = st.tests['ex-all'], ep = ta && ta.best >= PASS ? 1 : 0; up += ep; tot++;
    var p = Math.round(up / tot * 100), R = 46, L = 2 * Math.PI * R, ang = (up / tot) * 2 * Math.PI - Math.PI / 2;
    var tk = '';
    for (var i = 0; i < 60; i++) { var t = i / 60 * 2 * Math.PI, r1 = i % 5 ? 55 : 53.5; tk += '<line x1="' + (60 + r1 * Math.cos(t)).toFixed(2) + '" y1="' + (60 + r1 * Math.sin(t)).toFixed(2) + '" x2="' + (60 + 57.5 * Math.cos(t)).toFixed(2) + '" y2="' + (60 + 57.5 * Math.sin(t)).toFixed(2) + '"/>'; }
    var ring = '<svg class="rbig" viewBox="0 0 120 120"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ff0ff"/><stop offset="1" stop-color="#2bc3e6"/></linearGradient></defs>' +
      '<circle cx="60" cy="60" r="59" class="bz"/><g class="tk">' + tk + '</g><circle cx="60" cy="60" r="' + R + '" class="t"/>' +
      (up ? '<circle cx="60" cy="60" r="' + R + '" class="a" stroke-dasharray="' + (L * up / tot).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 60 60)"/><circle cx="' + (60 + R * Math.cos(ang)).toFixed(2) + '" cy="' + (60 + R * Math.sin(ang)).toFixed(2) + '" r="3.2" class="dt"/>' : '') +
      '<circle cx="60" cy="60" r="38" class="in"/></svg><div class="rcen"><small>全体の進捗</small><b>' + p + '<i>%</i></b></div>';
    var h = '<div class="panel rng"><div class="rtop"><a class="rbw" href="#/books">' + ring + '</a><div class="rws">' + rows + '</div></div>';
    var LI = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
    if (typeof examOpen === 'function' && !examOpen()) {
      var rq = examReq(), done = 0, need = rq.length * NEED, met = 0;
      rq.forEach(function (r) { done += r.n; if (r.n >= NEED) met++; });
      h += '<a class="ex lock" href="#/mock"><div class="l1"><b>' + LI + ' 総合試験</b><span>受験条件 <em>' + met + '</em> / ' + rq.length + '</span></div>' +
        '<div class="bar"><i style="width:' + Math.round(done / need * 100) + '%"></i></div>' +
        '<div class="l2"><span>コース別テストとSIMのテストに各' + NEED + '回合格で受けられます</span></div></a>';
    } else {
      var best = ta ? Math.round(ta.best * 200) : 0;
      h += '<a class="ex" href="#/ex/all"><div class="l1"><b>総合試験</b><span>最高 <em>' + (ta ? best : '-') + '</em> 点 / 200点</span></div>' +
        '<div class="bar"><i style="width:' + (best / 2) + '%"></i><u style="left:90%"></u></div>' +
        '<div class="l2"><span>' + (ep ? '合格 ' + passN(ta) + '回' : ta ? '合格まであと <em>' + Math.max(0, 180 - best) + '</em> 点' : 'まだ受けていません') + '</span><span class="fl">⚑ 合格 180点</span></div></a>';
    }
    return h + '</div>';
  }
  // CHASSIS_V1 ホームの進捗：1台のスイッチ（RING_V1で使わなくなった）
  function chassis() {
    function ps(arr, rows) { return '<div class="ps" style="grid-template-rows:repeat(' + (rows || 2) + ',auto)">' + arr.map(function (u) { return '<span class="p' + (u === 2 ? ' g' : u ? ' u' : '') + '"></span>'; }).join('') + '</div>'; }
    var up = 0, tot = 0, h = '', bp = 0, bt = 0;
    D.courses.forEach(function (c) {
      var a = allBlocks(c).map(function (b) { return passedB(b) ? 1 : 0; });
      a.forEach(function (u) { bt++; bp += u; });
      h += '<div class="grp"><div class="ps-w">' + ps(a) + '</div><small>' + esc(SHORT[c.id] || c.name) + '</small></div>';
    });
    var sims = D.sims.slice().sort(function (x, y) { return x.no - y.no; }).map(function (x) { return st.sim[x.no] ? 1 : 0; });
    var sp = sims.filter(Boolean).length;
    var fts = []; D.courses.forEach(function (c) { c.groups.forEach(function (g) { if (hasFT(g)) fts.push(ftPassed(g) ? 2 : 0); }); });
    var fp = fts.filter(Boolean).length, ta = st.tests['ex-all'], ep = ta && ta.best >= PASS ? 1 : 0;
    tot = bt + sims.length + fts.length + 1; up = bp + sp + fp + ep;
    var r = '<div class="panel chs"><div class="hd"><div><small>CCNA READINESS</small><span class="big">' + Math.round(up / tot * 100) + '<i>%</i></span></div><div class="r">合格 <b>' + up + '</b> / ' + tot + '<br>あと <b>' + (tot - up) + '</b></div></div>';
    r += '<div class="chx"><div class="top"><span>CCNA700 · ' + tot + 'P</span><span><i></i>SYST</span></div><div class="bank">' + h + '</div>';
    r += '<div class="row2"><div class="grp">' + ps(sims) + '<small>SIM</small></div><div class="grp sfp">' + ps(fts, 1) + '<small>分野テスト</small></div>' +
      '<div class="exs"><span class="ex' + (ep ? ' on' : '') + '"></span><small>EXAM' + (ta ? ' ' + Math.round(ta.best * 200) : '') + '</small></div></div></div>';
    r += '<div class="lnk"><a href="#/books">問題集<small>' + bp + '/' + bt + '</small></a><a href="#/sim">SIM<small>' + sp + '/' + sims.length + '</small></a><a class="ex" href="#/ex/all">総合試験<small>' + (ta ? Math.round(ta.best * 200) + '/200 · 合格' + passN(ta) + '回' : '未受験') + '</small></a></div></div>';
    return r;
  }
  // 問題集タブ：4コース＋SIM
  function books() {
    var total = 0, passed = 0;
    D.courses.forEach(function (c) { allBlocks(c).forEach(function (b) { total++; if (doneB(b)) passed++; }); });
    var h = '<h1>問題集</h1>';
    h += '<div class="sec">COURSES</div>';
    D.courses.forEach(function (c) { h += courseCard(c); });
    var np = D.sims.filter(function (x) { return st.sim[x.no]; }).length;
    h += '<a class="cc cch" href="#/sim"><span class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/></svg></span><span class="ct"><b>SIM</b><small>' + D.sims.length + ' Q · CLI</small></span><span class="cr"><span class="cv">' + np + '<i>/' + D.sims.length + '</i></span>' + mini(D.sims.length, np).replace('class="lm"', 'class="lamps"') + '</span><span class="ar">›</span></a>';
    app.innerHTML = h;
  }
  var SHORT = { c4: '4択', cf: '読解', cd: 'D&D', ck: '計算' };
  // 古いリンク（ブロック画面）はコースのページへ
  function block(id) {
    var b = BLOCKS[id];
    location.replace(b ? '#/c/' + b.course.id : '#/');
  }

  function memo(id, n) {
    var b = BLOCKS[id]; if (!b) return home();
    if (b.course.noMemo) return practice(id, n);
    var sets = nSets(b); n = Math.min(Math.max(1, n || 1), sets);
    st.set = st.set || {}; st.set[id] = n;
    setLast('#/b/' + id + '/memo/' + n, '覚える：' + shortName(b) + '（' + n + 'セット目）');
    var h = qbar('#/c/' + b.course.id, '覚える：' + shortName(b), n + '/' + sets + 'セット', blockMenu(b, 'memo'), setNav(b, 'memo', n)) + '<div class="memo">';
    b.q.slice((n - 1) * SET, n * SET).forEach(function (qid, k) {
      h += '<div class="card">' + renderQ(Q[qid], { show: true, head: '問' + ((n - 1) * SET + k + 1) }) + '</div>';
    });
    h += '</div><div class="btns act"><a class="btn" href="#/b/' + id + '/practice/' + n + '">このセットを練習</a>' + (n < sets ? '<a class="btn sub" href="#/b/' + id + '/memo/' + (n + 1) + '">次のセット</a>' : '') + '</div>';
    app.innerHTML = h; bindMenu();
    document.getElementById('pb').style.width = (n / sets * 100) + '%';
  }

  // 練習：セット（10問）ごと。間違えた問題は正解するまで出る
  function practice(id, n) {
    var b = BLOCKS[id]; if (!b) return home();
    var sets = nSets(b); n = Math.min(Math.max(1, n || 1), sets);
    st.set = st.set || {}; st.set[id] = n; st.pdone = st.pdone || {};
    var part = b.q.slice((n - 1) * SET, n * SET);
    var pk = 'p:' + id + ':' + n, sv = null;
    var queue = sv ? sv.queue.filter(function (x) { return Q[x]; }) : shuffle(part), done = sv ? sv.done : 0, total = part.length, miss = sv ? sv.miss : 0;
    var seen = {};
    function keep() { st.prog[pk] = { queue: queue, done: done, miss: miss }; save(st); }
    setLast('#/b/' + id + '/practice/' + n, '練習：' + shortName(b) + '（' + n + 'セット目）');
    app.innerHTML = qbar('#/c/' + b.course.id, '練習：' + shortName(b), '', blockMenu(b, 'practice'), setNav(b, 'practice', n)) + (sv ? '<p class="meta resumed">続きから再開しています。<a href="#" id="rs" class="restart">最初からやり直す</a></p>' : '') + '<div id="box"></div>';
    bindMenu();
    var box = document.getElementById('box');
    var rs = document.getElementById('rs'); if (rs) rs.onclick = function (e) { e.preventDefault(); delete st.prog[pk]; save(st); practice(id, n); };
    function next() {
      document.getElementById('pb').style.width = (done / total * 100) + '%';
      document.getElementById('qr').textContent = done + '/' + total;
      if (!queue.length) {
        delete st.prog[pk]; st.pdone[id + ':' + n] = true; save(st);
        var nx = n < sets ? (b.course.noMemo ? '#/b/' + id + '/practice/' + (n + 1) : '#/b/' + id + '/memo/' + (n + 1)) : '#/b/' + id + '/test';
        var nxl = n < sets ? '次のセットへ' : tName(b) + 'へ進む';
        setLast(nx, (n < sets ? (b.course.noMemo ? '練習：' : '覚える：') + shortName(b) + '（' + (n + 1) + 'セット目）' : tName(b) + '：' + shortName(b)));
        box.innerHTML = '<div class="card"><p class="result ok">' + n + 'セット目、全' + total + '問正解できました。</p><p>間違えた回数：' + miss + '回</p><div class="btns"><a class="btn" href="' + nx + '">' + nxl + '</a>' +
          (n < sets ? '<a class="btn sub" href="#/b/' + id + '/test">' + tName(b) + 'へ</a>' : '') + '<a class="btn sub" href="#/c/' + b.course.id + '">コースへ</a></div></div>';
        return;
      }
      var qid = queue.shift(), q = Q[qid];
      ask(box, q, '', function (ok, a) {
        var card = box.querySelector('.card'); markQ(card, q, a); flash(ok, card);
        if (!seen[qid]) { seen[qid] = 1; rvFirst(qid, ok); }
        if (ok) done++; else { miss++; queue.splice(Math.min(3, queue.length), 0, qid); }
        keep();
        document.getElementById('pb').style.width = (done / total * 100) + '%';
        document.getElementById('qr').textContent = done + '/' + total;
        box.querySelector('#actbar').innerHTML = '<button class="btn" id="nx">次へ</button>';
        box.querySelector('#nx').onclick = next;
      });
    }
    next();
  }

  // テスト。close：✕の行き先、menu：上のメニュー、after：採点後の処理（試験用）、nb：合格後に進むブロック
  // opt：{ limit: 秒, pause: 画面を離れたら止めるか, extra: 結果に足すHTMLを返す関数 }
  function runTest(key, title, qids, close, menu, after, nb, opt) {
    opt = opt || {};
    var tk = 't:' + key, sv = null;
    var list = sv ? sv.list : shuffle(qids), i = sv ? sv.i : 0;
    var res = sv ? sv.res.map(function (r) { return { q: Q[r.id], ok: r.ok }; }) : [];
    var ck = opt.limit ? (sv && sv.ck ? sv.ck : (opt.pause ? { left: opt.limit } : { end: Date.now() + opt.limit * 1000 })) : null, tc = null, over = false;
    function keep() { if (tc) tc.left(); st.prog[tk] = { list: list, i: i, res: res.map(function (r) { return { id: r.q.id, ok: r.ok }; }), ck: ck }; save(st); }
    setLast(location.hash, title);
    app.innerHTML = qbar(close, title, '', menu) + (sv ? '<p class="meta resumed">続きから再開しています。<a href="#" id="rs" class="restart">最初からやり直す</a></p>' : '') + '<div id="box"></div>';
    bindMenu();
    var box = document.getElementById('box');
    function next() {
      document.getElementById('pb').style.width = (i / list.length * 100) + '%';
      if (i >= list.length) return finish();
      document.getElementById('qr').textContent = (i + 1) + '/' + list.length;
      var q = Q[list[i]];
      ask(box, q, '', function (ok, a) { if (over) return; res.push({ q: q, ok: ok, a: a }); note(q.id, ok); rvTest(q.id, ok); i++; keep(); next(); }, true);
    }
    if (ck) {
      if (!sv) keep();
      tc = clock(tmEl(), ck, function () { over = true; finish(); });
      if (opt.pause) var kv = setInterval(function () { if (TICK !== tc || over) return clearInterval(kv); keep(); }, 5000);
    }
    var rs = document.getElementById('rs'); if (rs) rs.onclick = function (e) { e.preventDefault(); delete st.prog[tk]; save(st); route(); };
    function finish() {
      delete st.prog[tk]; save(st);
      if (!(after && ck && !opt.pause)) stopClock();
      var rz = app.querySelector('.resumed'); if (rz) rz.parentNode.removeChild(rz);
      document.getElementById('qr').textContent = '結果';
      var na = list.length - res.length;
      for (var k = res.length; k < list.length; k++) res.push({ q: Q[list[k]], ok: false, na: true });
      var right = res.filter(function (r) { return r.ok; }).length, rate = right / res.length, pass = rate >= PASS;
      var up = na ? '<p class="tup">時間切れ（未回答 ' + na + '問）</p>' : '';
      if (after) return after(res, rate, box, up, ck);
      record(key, rate);
      if (pass && nb) setLast(modeHref(nb, 'memo'), (nb.course.noMemo ? '練習：' : '覚える：') + shortName(nb));
      var nw = res.length - right;
      var h = '<div class="card"><div class="score ' + (pass ? 'pass' : 'fail') + '">' + right + ' / ' + res.length + '問（' + pct(rate) + '%）</div><p class="result ' + (pass ? 'ok">合格です' : 'ng">不合格です（合格は9割）') + '</p>' +
        up + (opt.extra ? opt.extra(rate) : '') + '<div class="btns">' + (pass && nb ? '<a class="btn" href="' + modeHref(nb, 'memo') + '">次のブロックへ</a>' : '') +
        (nw ? '<button class="btn' + (pass ? ' sub' : '') + '" id="wr">間違えた問題だけ（' + nw + '問）</button>' : '') + '<button class="btn' + ((pass && nb) || (!pass && nw) ? ' sub' : '') + '" id="again">もう一度</button><a class="btn sub" href="' + close + '">' + (close.indexOf('#/c/') === 0 ? 'コースへ' : '戻る') + '</a></div></div>' + themeTable(res);
      var wrong = res.filter(function (r) { return !r.ok; });
      if (wrong.length) h += '<h2>間違えた問題' + (na ? '・未回答' : '') + '（' + wrong.length + '問）</h2>' + wrongList(res);
      box.innerHTML = h; window.scrollTo(0, 0);
      box.querySelector('#again').onclick = function () { route(); };
      var wb = box.querySelector('#wr'); if (wb) wb.onclick = function () { redo(title, res, close); };
    }
    next();
  }
  // REDO_V1 結果画面の「間違えた問題だけ」：練習と同じ（正解するまで出る）。1回目の答えだけ記録
  function redo(title, res, close) {
    var ids = res.filter(function (r) { return !r.ok; }).map(function (r) { return r.q.id; });
    var queue = shuffle(ids), done = 0, total = ids.length, first = {};
    var bl = close.indexOf('#/c/') === 0 ? 'コースへ' : close === '#/mock' ? '試験一覧へ' : 'ホームへ';
    stopClock();
    app.innerHTML = qbar(close, title + '：間違えた問題', '') + '<div id="box"></div>';
    window.scrollTo(0, 0);
    var box = document.getElementById('box');
    function bar() { document.getElementById('pb').style.width = (done / total * 100) + '%'; document.getElementById('qr').textContent = done + '/' + total; }
    function next() {
      bar();
      if (!queue.length) {
        box.innerHTML = '<div class="card"><p class="result ok">全' + total + '問正解できました。</p><div class="btns"><button class="btn" id="again">テストをもう一度</button><a class="btn sub" href="' + close + '">' + bl + '</a></div></div>';
        box.querySelector('#again').onclick = function () { route(); };
        return;
      }
      var qid = queue.shift(), q = Q[qid];
      ask(box, q, '', function (ok, a) {
        var card = box.querySelector('.card'); markQ(card, q, a); flash(ok, card);
        if (!(qid in first)) { first[qid] = ok; note(qid, ok); }
        if (ok) done++; else queue.splice(Math.min(3, queue.length), 0, qid);
        bar();
        box.querySelector('#actbar').innerHTML = '<button class="btn" id="nx">次へ</button>';
        box.querySelector('#nx').onclick = next;
      });
    }
    next();
  }

  function test(id) {
    var b = BLOCKS[id]; if (!b) return home();
    runTest(id, tName(b) + '：' + shortName(b), b.q, '#/c/' + b.course.id, blockMenu(b, 'test'), null, nextBlock(b));
  }

  function record(key, rate) {
    var t = st.tests[key] || { best: 0 }; t.pass = passN(t) + (rate >= PASS ? 1 : 0); t.last = rate; t.best = Math.max(t.best || 0, rate); t.date = new Date().toISOString().slice(0, 10); st.tests[key] = t; save(st);
  }
  function wrongList(res) {
    return res.filter(function (r) { return !r.ok; }).map(function (r) { return '<div class="card memo">' + renderQ(r.q, { show: true }) + '</div>'; }).join('');
  }
  // テーマごとの正答率（低い順）
  function themeTable(res) {
    var m = {};
    res.forEach(function (r) { var k = r.q.th || 'その他'; m[k] = m[k] || [0, 0]; m[k][1]++; if (r.ok) m[k][0]++; });
    var ks = Object.keys(m).sort(function (a, b) { return m[a][0] / m[a][1] - m[b][0] / m[b][1]; });
    return '<h2>テーマごとの正答率</h2><table class="sim"><tr><th>テーマ</th><th>正解</th><th>正答率</th></tr>' + ks.map(function (k) {
      var r = m[k][0] / m[k][1];
      return '<tr><td>' + esc(k) + '</td><td>' + m[k][0] + ' / ' + m[k][1] + '</td><td class="' + (r >= PASS ? 'pass' : 'fail') + '"><b>' + pct(r) + '%</b></td></tr>';
    }).join('') + '</table>';
  }
  // CCNAVI総合模擬と同じ配分で選択問題を選ぶ
  function pickSelect() {
    var M = D.mock, pool = {}, out = [];
    Object.keys(Q).forEach(function (k) { var q = Q[k], key = q.mk === 'mem' ? 'mem' + q.dom : q.mk; (pool[key] = pool[key] || []).push(k); });
    Object.keys(M.mem).forEach(function (d) { out = out.concat(shuffle(pool['mem' + d] || []).slice(0, M.mem[d])); });
    ['read', 'dnd', 'route', 'acl', 'pc'].forEach(function (k) { out = out.concat(shuffle(pool[k] || []).slice(0, M[k])); });
    return out;
  }
  function pickSims() {
    var out = [];
    Object.keys(D.mock.sim).forEach(function (c) { out = out.concat(shuffle(D.sims.filter(function (s) { return s.mk === c; })).slice(0, D.mock.sim[c])); });
    return out;
  }
  function nSel() { var M = D.mock, n = 0; for (var d in M.mem) n += M.mem[d]; return n + M.read + M.dnd + M.route + M.acl + M.pc; }
  // SIMCLI_V1：試験のSIMはCLIシミュレーターで解いて自動採点（sim/simcli.js）
  function simForm(sims) {
    return '<div class="card"><b>SIM 5問</b><table class="sim"><tr><th>実践問題</th><th>名前</th><th>分野</th></tr>' +
      sims.map(function (s) { return '<tr><td>' + s.no + '</td><td>' + esc(s.name) + '</td><td>' + esc(s.mk) + '</td></tr>'; }).join('') + '</table></div>';
  }
  // SIMの点：5問それぞれの「できた要件の割合」の平均
  function simRate(res) { return res && res.length ? res.reduce(function (a, r) { return a + r.ok / r.total; }, 0) / res.length : 0; }
  function simRows(sims, res) {
    return '<table class="sim"><tr><th>実践問題</th><th>名前</th><th>要件</th></tr>' + sims.map(function (s, i) {
      var r = res && res[i]; return '<tr><td>' + s.no + '</td><td>' + esc(s.name) + '</td><td class="' + (r && r.ok === r.total ? 'pass' : 'fail') + '"><b>' + (r ? r.ok + ' / ' + r.total : '0') + '</b></td></tr>';
    }).join('') + '</table>';
  }
  function exams() {
    var n = nSel(), h = '<h1>試験</h1>';
    function card(key, title, desc, href) {
      return '<div class="card"><h2 style="margin-top:0">' + title + (st.tests[key] ? badge(key) : '') + '</h2><p class="meta">' + desc + '</p><a class="btn" href="' + href + '">始める</a></div>';
    }
    // EXHERO_V1
    var ta = st.tests['ex-all'];
    if (!examOpen()) {
      var LI = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
      h += '<div class="exhero lock"><span class="k">' + LI + ' FINAL EXAM · LOCKED</span><b class="t">総合試験</b><span class="d">次のテストにそれぞれ' + NEED + '回合格すると受けられます</span><div class="req">' +
        examReq().map(function (r) { var ok = r.n >= NEED; return '<a class="r' + (ok ? ' ok' : '') + '" href="' + r.href + '"><span class="m">' + (ok ? '✓' : '') + '</span><b>' + esc(r.name) + '</b><span class="v">' + r.n + '<i> / ' + NEED + '</i></span></a><div class="bar"><i style="width:' + Math.round(r.n / NEED * 100) + '%"></i></div>'; }).join('') +
        '</div></div>';
    } else
    h += '<a class="exhero" href="#/ex/all"><span class="k">FINAL EXAM</span><b class="t">総合試験</b><span class="d">SIM 5問 → 選択' + n + '問 · 120分 · 9割で合格</span><span class="row"><span class="st">最高<b>' + (ta ? Math.round(ta.best * 200) : '-') + '<i> /200</i></b></span><span class="st">合格<b>' + passN(ta) + '<i> 回</i></b></span><span class="go">始める ▸</span></span></a>';
    h += card('ex-sel', '選択問題だけ', '選択' + n + '問', '#/ex/sel');
    if (!examOpen()) return (app.innerHTML = h);
    h += card('ex-sim', 'SIMのテスト', 'SIM 3問・40分', '#/ex/sim');
    // COURSEEX_V1 コース別：各コースの全問題からランダム
    h += '<div class="card"><h2 style="margin-top:0">コース別</h2><div class="grid">';
    D.courses.forEach(function (c) {
      var x = EXC[c.id] || [20, 1200];
      h += '<a class="block" href="#/ex/c/' + c.id + '"><span class="n">' + esc(c.id === 'cd' ? 'D&D' : c.name) + '</span><div class="meta">' + x[0] + '問・' + (x[1] / 60) + '分' + badge('ex-c-' + c.id) + '</div></a>';
    });
    app.innerHTML = h + '</div></div>';
  }
  function exSel() { runTest('ex-sel', '選択問題だけ', pickSelect(), '#/mock', '', null, null, { limit: 3600 }); }
  // [問題数, 制限時間（秒）]
  var EXC = { c4: [30, 1800], cf: [20, 1200], cd: [20, 1200], ck: [20, 1800] };
  function courseQs(c) { var a = []; allBlocks(c).forEach(function (b) { a = a.concat(b.q); }); return a.filter(function (k, i) { return Q[k] && a.indexOf(k) === i; }); }
  function exCourse(cid) {
    var c = D.courses.filter(function (x) { return x.id === cid; })[0]; if (!c) return location.replace('#/mock');
    var x = EXC[c.id] || [20, 1200];
    runTest('ex-c-' + c.id, 'コース別：' + (c.id === 'cd' ? 'D&D' : c.name), shuffle(courseQs(c)).slice(0, x[0]), '#/c/' + c.id, '', null, null, { limit: x[1] });
  }
  // SIMHIDE_V1：始める前に出題の一覧を出さない。閉じて戻っても同じ5問・同じ時計
  function exSim(sims, ck) {
    if (!sims) { sims = shuffle(D.sims.slice()).slice(0, 3); ck = { end: Date.now() + 2400 * 1000 }; }
    app.innerHTML = '<div class="crumb"><a href="#/sim">‹ SIM</a></div><h1>SIMのテスト<span class="tm" id="tm"></span></h1><div class="card"><p>SIM 3問・40分</p></div><div class="btns"><button class="btn" id="mark">SIMを始める</button></div><div id="box"></div>';
    var mk = document.getElementById('mark');
    function fin(res, tu) {
      stopClock(); mk.disabled = true; mk.style.display = 'none';
      var rate = simRate(res); record('ex-sim', rate);
      document.getElementById('box').innerHTML = '<div class="card"><div class="score ' + (rate >= PASS ? 'pass' : 'fail') + '">' + Math.round(rate * 100) + ' / 100点</div>' + (tu ? '<p class="tup">時間切れ</p>' : '') + '<p class="result ' + (rate >= PASS ? 'ok">合格です' : 'ng">不合格です（合格は9割）') + '</p>' + simRows(sims, res) + '<div class="btns"><a class="btn sub" href="#/sim">SIM一覧へ</a></div></div>';
    }
    clock(document.getElementById('tm'), ck, function () { fin(null, true); });
    mk.onclick = function () { stopClock(); SIMCLI.exam(sims, { end: ck.end, onDone: fin, onClose: function () { exSim(sims, ck); } }); };
  }
  // EXAMORDER_V1：SIM 5問 → 選択。120分は通し。SIM中に時間切れなら選択は未回答（0点）で採点
  function exAll() {
    var sims = pickSims(), sel = pickSelect(), ck = null, sres = null, su = '';
    app.innerHTML = '<div class="crumb"><a href="#/mock">‹ 試験</a></div><h1>総合試験</h1><div class="card"><p>SIM 5問 → 選択' + sel.length + '問・120分</p></div><div class="btns"><button class="btn" id="start">SIMを始める</button></div>';
    document.getElementById('start').onclick = function () { ck = { end: Date.now() + 7200 * 1000 }; openSim(); };
    function openSim() {
      stopClock();
      SIMCLI.exam(sims, { end: ck.end, finLabel: '選択問題へ', onDone: function (r, tu) { sres = r; if (tu) { su = '<p class="tup">時間切れ（選択は未回答）</p>'; total(null, 0); } else startSel(); }, onClose: hold });
    }
    // SIMを採点せずに閉じたとき
    function hold() {
      app.innerHTML = '<div class="crumb"><a href="#/mock">‹ 試験</a></div><h1>総合試験<span class="tm" id="tm"></span></h1><div class="card"><p>SIMの途中です（閉じると打った設定は消えます）</p></div><div class="btns"><button class="btn" id="re">SIMに戻る</button></div>';
      document.getElementById('re').onclick = openSim;
      clock(document.getElementById('tm'), ck, function () { su = '<p class="tup">時間切れ（選択は未回答）</p>'; total(null, 0); });
    }
    function startSel() {
      var left = (ck.end - Date.now()) / 1000;
      if (left <= 0) { su = '<p class="tup">時間切れ（選択は未回答）</p>'; return total(null, 0); }
      runTest('ex-all', '総合試験（選択問題）', sel, '#/mock', '', function (res, rate, box, up) { if (up) su = up; total(res, rate, box); }, null, { limit: left });
    }
    function total(res, rate, box) {
      stopClock();
      if (!box) { document.body.classList.remove('q'); app.innerHTML = '<div class="crumb"><a href="#/mock">‹ 試験</a></div><h1>総合試験</h1><div id="box"></div>'; box = document.getElementById('box'); }
      var right = res ? res.filter(function (r) { return r.ok; }).length : 0, nq = res ? res.length : sel.length;
      var simPt = Math.round(simRate(sres) * 100), selPt = Math.round(rate * 100), tot = selPt + simPt, r = tot / 200;
      record('ex-all', r);
      box.innerHTML = '<div class="card"><div class="score ' + (r >= PASS ? 'pass' : 'fail') + '">' + tot + ' / 200点</div>' + su + '<p>SIM ' + simPt + '点 ＋ 選択 ' + selPt + '点（' + right + ' / ' + nq + '問）</p>' + simRows(sims, sres) + '<p class="result ' + (r >= PASS ? 'ok">合格です' : 'ng">不合格です（合格は9割＝180点）') + '</p><div class="btns">' + (res && right < res.length ? '<button class="btn" id="wr">選択の間違えた問題だけ（' + (res.length - right) + '問）</button>' : '') + '<a class="btn sub" href="#/mock">試験一覧へ</a></div></div>' +
        (res ? themeTable(res) + (right < res.length ? '<h2>間違えた問題</h2>' + wrongList(res) : '') : '');
      window.scrollTo(0, 0);
      var wb = box.querySelector('#wr'); if (wb) wb.onclick = function () { redo('総合試験', res, '#/mock'); };
    }
  }

  // ---------- 復習 ----------
  function passedQs() { var a = []; Object.keys(BLOCKS).forEach(function (k) { if (doneB(BLOCKS[k])) a = a.concat(BLOCKS[k].q); }); return a.filter(function (k) { return Q[k]; }); }
  function daily() {
    var pool = passedQs(); if (!pool.length && !st.prog['t:daily']) return location.replace('#/');
    runTest('daily', '今日の20問', shuffle(pool).slice(0, 20), '#/', '', null, null, { extra: function () {
      markDay();
      return '<p class="dstk">連続 <b>' + st.daily.n + '</b> 日</p>';
    } });
  }
  var RV = { wrong: ['間違えた問題', wrongIds], weak: ['苦手な問題', weakIds] };
  function review(kind) {
    var r = RV[kind]; if (!r) return home();
    var ids = r[1](), h = '<div class="pbarhd"><a href="#/" class="back">‹ ホーム</a></div><h1>' + r[0] + '</h1><p class="lead"><b>' + ids.length + '</b> 問</p>';
    if (!ids.length) return (app.innerHTML = h);
    h += '<div class="btns"><a class="btn" href="#/r/' + kind + '/go">もう一度' + (ids.length > 20 ? '（20問）' : '') + '</a></div><div class="memo">';
    ids.forEach(function (k) { h += '<div class="card">' + renderQ(Q[k], { show: true, head: '間違えた回数 ' + st.wrong[k].n }) + '</div>'; });
    app.innerHTML = h + '</div>';
  }
  // もう一度：練習と同じ（正解するまで出る）。20問ずつ
  function drill(kind) {
    var r = RV[kind]; if (!r) return home();
    var pk = 'r:' + kind, sv = null, back = '#/r/' + kind;
    var queue = sv ? sv.queue.filter(function (x) { return Q[x]; }) : shuffle(r[1]().slice(0, 20)), done = sv ? sv.done : 0, total = sv ? sv.total : queue.length, first = sv ? sv.first || {} : {};
    if (!total) return location.replace(back);
    function keep() { st.prog[pk] = { queue: queue, done: done, total: total, first: first }; save(st); }
    app.innerHTML = qbar(back, r[0] + '：もう一度', '') + (sv ? '<p class="meta resumed">続きから再開しています。<a href="#" id="rs" class="restart">最初からやり直す</a></p>' : '') + '<div id="box"></div>';
    var box = document.getElementById('box');
    var rs = document.getElementById('rs'); if (rs) rs.onclick = function (e) { e.preventDefault(); delete st.prog[pk]; save(st); drill(kind); };
    function bar() { document.getElementById('pb').style.width = (done / total * 100) + '%'; document.getElementById('qr').textContent = done + '/' + total; }
    function next() {
      bar();
      if (!queue.length) {
        delete st.prog[pk]; save(st); markDay();
        var left = r[1]().length;
        box.innerHTML = '<div class="card"><p class="result ok">全' + total + '問正解できました。</p><p>' + r[0] + '：残り ' + left + '問</p><div class="btns">' +
          (left ? '<a class="btn" href="' + back + '/go" id="more">続けてもう一度</a>' : '') + '<a class="btn' + (left ? ' sub' : '') + '" href="' + back + '">一覧へ</a><a class="btn sub" href="#/">ホームへ</a></div></div>';
        var m = box.querySelector('#more'); if (m) m.onclick = function (e) { e.preventDefault(); drill(kind); };
        return;
      }
      var qid = queue.shift(), q = Q[qid];
      ask(box, q, '', function (ok, a) {
        var card = box.querySelector('.card'); markQ(card, q, a); flash(ok, card);
        // 1回目の答えだけを記録（間違えて出直した問題は、次に正解しても一覧に残す）
        if (!(qid in first)) { first[qid] = ok; note(qid, ok); }
        if (ok) done++; else queue.splice(Math.min(3, queue.length), 0, qid);
        keep(); bar();
        box.querySelector('#actbar').innerHTML = '<button class="btn" id="nx">次へ</button>';
        box.querySelector('#nx').onclick = next;
      });
    }
    next();
  }
  function reviewCards() {
    var w = wrongIds().length, k = weakIds().length, pool = passedQs().length, dn = st.daily.last === today();
    function card(href, name, n) { return '<a class="panel rvc" href="' + href + '"><small>REVIEW</small><b>' + name + '</b><span class="c">' + n + '<i>問</i></span><em>1回20問まで ›</em></a>'; }
    if (w || k) return '<div class="rv2">' + card('#/r/wrong', '間違えた問題', w) + card('#/r/weak', '苦手な問題', k) + '</div>';
    if (!pool) return '';
    return '<a class="panel rvc wide" href="#/daily"><small>REVIEW</small><b>今日の20問</b><em>合格したブロックからランダム' + (dn ? '・今日は済' : '') + ' ›</em></a>';
  }
  // ---------- MENU_V1 右上のメニュー ----------
  function stats() {
    var h = '<div class="pbarhd"><a href="#/" class="back">‹ ホーム</a></div><h1>成績</h1>';
    function row(name, key) { var t = st.tests[key]; return '<tr><td>' + esc(name) + '</td><td>' + (t ? pct(t.best) + '%' : '-') + '</td><td>' + passN(t) + '回</td></tr>'; }
    h += '<h2>試験</h2><table class="sim"><tr><th>試験</th><th>最高</th><th>合格</th></tr>' + row('総合試験', 'ex-all') + row('選択問題だけ', 'ex-sel') + row('SIMのテスト', 'ex-sim');
    D.courses.forEach(function (c) { h += row('コース別：' + (c.id === 'cd' ? 'D&D' : c.name), 'ex-c-' + c.id); });
    h += '</table>';
    D.courses.forEach(function (c) {
      h += '<h2>' + esc(c.name) + '</h2><table class="sim"><tr><th>ブロック</th><th>最高</th><th>合格</th></tr>';
      c.groups.forEach(function (g) {
        var gn = g.name.replace(/^\d+\.\s*/, '');
        g.blocks.forEach(function (b) { h += row(gn + (g.blocks.length > 1 ? ' ' + b.name : ' 分野テスト'), b.id); });
        if (hasFT(g)) h += row(gn + ' 分野テスト', ftKey(g));
      });
      h += '</table>';
    });
    h += '<h2>SIM</h2><table class="sim"><tr><th>実践問題</th><th>名前</th><th>合格</th></tr>' + D.sims.slice().sort(function (x, y) { return x.no - y.no; }).map(function (x) { return '<tr><td>' + x.no + '</td><td>' + esc(x.name) + '</td><td>' + simN(x.no) + '回</td></tr>'; }).join('') + '</table>';
    app.innerHTML = h;
  }
  function backup() {
    var b = new Blob([localStorage.getItem(KEY) || '{}'], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'CCNA700_記録_' + today() + '.json'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.parentNode.removeChild(a); }, 1000);
  }
  function restore() {
    var f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = function () {
      var r = new FileReader();
      r.onload = function () {
        try { var o = JSON.parse(r.result); if (!o || typeof o !== 'object' || !o.tests) throw 0; } catch (e) { alert('このファイルは読み込めませんでした。'); return; }
        if (!confirm('今の記録をこのファイルの記録で置き換えます。よろしいですか？')) return;
        localStorage.setItem(KEY, r.result); location.hash = '#/'; location.reload();
      };
      r.readAsText(f.files[0]);
    };
    f.click();
  }
  function resetAll() {
    if (!confirm('合格・最高点・間違えた問題など、すべての記録を消します。元に戻せません。よろしいですか？')) return;
    localStorage.removeItem(KEY); location.hash = '#/'; location.reload();
  }
  (function () {
    var top = document.querySelector('.top'); if (!top) return;
    var IC = function (d) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
    top.insertAdjacentHTML('beforeend', '<button class="mnb" id="mnb" aria-label="メニュー">' + IC('<path d="M4 7h16M4 12h16M4 17h16"/>') + '</button>');
    document.body.insertAdjacentHTML('beforeend', '<div class="mnd" id="mnd" hidden><div class="mnu">' +
      '<a href="#/stats" data-m="x">' + IC('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>') + '<span>成績<small>合格回数・最高点の一覧</small></span></a>' +
      '<a href="#" data-m="d">' + IC('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>') + '<span>受験日<small>今日やることを受験日から逆算</small></span></a>' +
      '<a href="#" data-m="b">' + IC('<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>') + '<span>記録のバックアップ<small>ファイルに保存</small></span></a>' +
      '<a href="#" data-m="r">' + IC('<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>') + '<span>記録の復元<small>保存したファイルから戻す</small></span></a><hr>' +
      '<a href="#" data-m="z" class="dg2">' + IC('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>') + '<span>記録のリセット<small>確認してから消します</small></span></a><a href="#" data-m="k" class="pkl" id="pkl">パスキー</a></div></div>');
    var md = document.getElementById('mnd');
    document.getElementById('mnb').onclick = function () { document.getElementById('pkl').hidden = examOpen(); md.hidden = !md.hidden; };
    md.onclick = function (e) {
      var a = e.target.closest('a'); md.hidden = true; if (!a) return;
      var m = a.dataset.m; if (m === 'x') return;
      e.preventDefault(); if (m === 'b') backup(); else if (m === 'r') restore(); else if (m === 'z') resetAll(); else if (m === 'k') passkey(); else if (m === 'd') examDate();
    };
    window.addEventListener('hashchange', function () { md.hidden = true; });
  })();
  function reviewPanel() {
    var pool = passedQs().length, sk = streak(), dn = st.daily.last === today(), w = wrongIds().length, k = weakIds().length;
    function row(href, name, val, off) { return (off ? '<div class="rr off">' : '<a class="rr" href="' + href + '">') + '<span class="rn">' + name + '</span><span class="rv">' + val + '</span>' + (off ? '</div>' : '<span class="ar">›</span></a>'); }
    return '<div class="panel review"><div class="ph"><span class="lbl">REVIEW</span><span>' + (sk ? 'STREAK ' + sk + 'D' : '') + '</span></div>' +
      row('#/daily', '今日の20問', pool ? (dn ? '<i class="ok">済</i> ' : '') + '連続 <b>' + sk + '</b> 日' : '-', !pool && !st.prog['t:daily']) +
      row('#/r/wrong', '間違えた問題', '<b>' + w + '</b> 問', false) +
      row('#/r/weak', '苦手な問題', '<b>' + k + '</b> 問', false) + '</div>';
  }

  // SIM一覧：見出しをタップで並べ替え（最初は実践問題の番号の小さい順）
  var SIMCOL = [['no', '番号'], ['cat', '分野'], ['done', '合格']];
  function simN(no) { return (st.simN && st.simN[no]) || (st.sim[no] ? 1 : 0); }
  function openSim(s, m) {
    setLast('#/sim/' + s.no + '/' + m, 'SIM ' + (m === 'test' ? 'テスト' : '練習') + '：' + s.name);
    SIMCLI.open(s, m, { onResult: function (r) { if (r.pass) { st.simN = st.simN || {}; st.simN[s.no] = simN(s.no) + 1; st.sim[s.no] = true; save(st); } }, onClose: function () { if (location.hash === '#/sim') sim(); else location.replace('#/sim'); } });
  }
  function sim(go) {
    var so = st.simSort || { k: 'no', d: 1 };
    if (!SIMCOL.some(function (c) { return c[0] === so.k; })) so = { k: 'no', d: 1 };
    function val(s, k) { return k === 'done' ? (st.sim[s.no] ? 1 : 0) : k === 'no' ? Number(s.no) : String(s[k] || ''); }
    var list = D.sims.slice().sort(function (x, y) {
      var a = val(x, so.k), b = val(y, so.k), r = typeof a === 'number' ? a - b : a.localeCompare(b, 'ja');
      return (r || Number(x.no) - Number(y.no)) * (r ? so.d : 1);
    });
    var np = D.sims.filter(function (s) { return st.sim[s.no]; }).length;
    var nT = D.sims.length, byNo = D.sims.slice().sort(function (x, y) { return x.no - y.no; });
    var pct = Math.round(np / nT * 100), h;
    h = '<div class="pbarhd"><a href="#/books" class="back">‹ 問題集</a></div>';
    h += cexCard('ex-sim', 'SIMのテスト', '3問・40分', '#/ex/sim');
    {  /* SIMSTAT_V1：スイッチの前面（15ポート、合格でリンクLED点灯） */
      h += '<div class="svc"><div class="svc-l"><small>SIM合格まで</small><b>' + (nT - np) + '</b><span>問</span></div>' +
        '<div class="face"><div class="fh"><span>CCNA700-SIM 15P</span><span class="sys"><i></i>SYST</span></div><div class="pts">' +
        byNo.map(function (s) { var u = st.sim[s.no]; return '<span class="pt' + (u ? ' u' : '') + '"><i class="led"></i><i class="jack"></i><small>' + ('0' + s.no).slice(-2) + '</small></span>'; }).join('') +
        '</div></div><div class="svc-r">PASSED <b>' + pct + '%</b></div></div>';
    }
    h +=
      '<div class="sso"><span>SORT</span>' + SIMCOL.map(function (c) {
        return '<button class="so' + (c[0] === so.k ? ' on' : '') + '" data-k="' + c[0] + '">' + c[1] + '<i>' + (c[0] === so.k ? (so.d > 0 ? '▲' : '▼') : '') + '</i></button>';
      }).join('') + '</div><div class="sims">';
    list.forEach(function (s) {
      var ok = !!st.sim[s.no];
      h += '<div class="br simc' + (ok ? ' passed' : '') + '"><div class="scr"><span class="sno">' + ('0' + s.no).slice(-2) + '</span><span class="snm"><b>' + esc(s.name) + '</b><small>' + esc(s.cat) + '</small></span>' +
        (ok ? '<span class="bs pass">PASS・' + simN(s.no) + '回</span>' : '') + '</div>' +
        '<div class="mt"><a href="#" class="mt-practice" data-no="' + s.no + '" data-m="prac">' + mic('practice') + '練習</a><a href="#" class="mt-test" data-no="' + s.no + '" data-m="test">' + mic('test') + 'テスト</a></div></div>';
    });
    app.innerHTML = h + '</div>';
    // SIMCLI_V1：CLIシミュレーターを開く。テストで9割以上なら済
    app.querySelectorAll('.sims [data-m]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        var s = D.sims.filter(function (x) { return String(x.no) === b.dataset.no; })[0];
        openSim(s, b.dataset.m);
      };
    });
    if (go) { var s0 = D.sims.filter(function (x) { return String(x.no) === go[0]; })[0]; if (s0) openSim(s0, go[1] === 'test' ? 'test' : 'prac'); }
    app.querySelectorAll('button.so').forEach(function (bt) {
      bt.onclick = function () { var k = bt.dataset.k; st.simSort = { k: k, d: so.k === k ? -so.d : 1 }; save(st); sim(); };
    });
  }

  // ---------- ルーター ----------
  var cur = '', curHash = '', ys = {};
  // 表示で失敗したら、真っ白にせず理由を出す
  function route() {
    try { route0(); } catch (e) {
      app.innerHTML = '<div class="card"><p class="result ng">表示できませんでした</p><p class="qid">' + esc(e && e.message || e) + '</p><div class="btns"><a class="btn sub" href="#/">ホームへ</a></div></div>';
      if (window.console) console.error(e);
    }
  }
  function route0() {
    var p = location.hash.replace(/^#\/?/, '').split('/');
    stopClock();
    document.body.classList.remove('q');
    document.querySelectorAll('.flash').forEach(function (f) { f.parentNode.removeChild(f); });
    cur = (p[0] === 'sim' || p[0] === 'books' || p[0] === 'c' || p[0] === 'b' || p[0] === 'f') ? 'books' : (p[0] === 'mock' || p[0] === 'ex') ? 'mock' : 'home';
    document.querySelectorAll('.tabbar a').forEach(function (a) { a.classList.toggle('on', a.dataset.t === cur); });
    if (p[0] === 'books') return books();
    if (p[0] === 'stats') return stats();
    if (p[0] === 'f' && p[1]) return fieldTest(p[1]);
    if (p[0] === 'c') return coursePage(p[1]);
    if (p[0] === 'b' && p[1]) {
      if (p[2] === 'memo') return memo(p[1], parseInt(p[3], 10));
      if (p[2] === 'practice') return practice(p[1], parseInt(p[3], 10));
      if (p[2] === 'test') return test(p[1]);
      return block(p[1]);
    }
    if (p[0] === 'daily') return daily();
    if (p[0] === 'plan') return planRv();
    if (p[0] === 'r') return p[2] === 'go' ? drill(p[1]) : review(p[1]);
    if (p[0] === 'sim') return sim(p[1] ? [p[1], p[2]] : null);
    if (p[0] === 'mock') return exams();
    if (p[0] === 'ex') { if (p[1] === 'all') return examOpen() ? exAll() : location.replace('#/mock'); if (p[1] === 'sel') return exSel(); if (p[1] === 'sim') return exSim(); if (p[1] === 'c') return exCourse(p[2]); if (p[1] === 'dom') return location.replace('#/mock'); }
    home();
  }
  window.addEventListener('hashchange', function () {
    if (cur === 'home' || cur === 'c') ys[curHash] = window.scrollY;
    route(); curHash = location.hash; window.scrollTo(0, ys[curHash] || 0);
  });
  route(); curHash = location.hash;
})();

// 図表の拡大表示（図表の文字を読みやすくする）：図をタップ → 画面いっぱいに表示、もう一度タップで2.5倍、✕か外側で閉じる
(function () {
  var box = null;
  function close() { if (box) { box.remove(); box = null; document.documentElement.classList.remove('fz-open'); } }
  document.addEventListener('click', function (e) {
    var img = e.target.closest && e.target.closest('img.fig');
    if (!img || box) return;
    e.preventDefault();
    box = document.createElement('div');
    box.className = 'figzoom';
    box.innerHTML = '<button class="fz-x" aria-label="閉じる">✕</button><div class="fz-in"><img alt="図"></div><p class="fz-hint">タップで拡大／縮小</p>';
    var big = box.querySelector('.fz-in img');
    big.src = img.getAttribute('src');
    big.addEventListener('click', function (ev) { ev.stopPropagation(); big.classList.toggle('big'); });
    box.addEventListener('click', function (ev) { if (ev.target === box || ev.target.classList.contains('fz-in') || ev.target.classList.contains('fz-x')) close(); });
    document.body.appendChild(box);
    document.documentElement.classList.add('fz-open');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.addEventListener('hashchange', close);
})();
