/* CCNA700 SIM（CLIシミュレーター）見本
   コマンドの文法・機器の状態・show の出力・採点の判定は sim/engine.js と sim/data_NN.js（12_SIM の完成版の写し）をそのまま使う。
   このファイルは画面と操作だけ。 */
(function () {
  'use strict';
  /* 画面は Shadow DOM の中に作る（問題集の style.css と混ざらない） */
  var host = null, R = null, app = null;
  var S = null;        /* 今開いている問題の状態 */
  var M = null;        /* 開き方：{kind:'single'|'exam', probs:[], cur, opts, res} */
  var BASE = (function () { var sc = document.currentScript; return sc ? sc.src.replace(/[^\/]*$/, '') : 'sim/'; })();

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function promptOf(d) { return (d.state.hostname || d.name) + d.mode; }
  function push(d, t, cls) { d.lines.push({ t: t, cls: cls || '' }); }

  function mount() {
    if (host) return;
    host = document.createElement('div'); host.id = 'simcli-host';
    host.style.cssText = 'position:fixed;left:0;top:0;right:0;height:var(--vh,100dvh);z-index:2000';
    document.body.appendChild(host);
    R = host.attachShadow({ mode: 'open' });
    R.innerHTML = '<link rel="stylesheet" href="' + BASE + 'simcli.css"><div id="app"></div>';
    app = R.getElementById('app');
    document.documentElement.style.overflow = 'hidden';
    fit();
  }
  function close() {
    stopTimer();
    if (host) { host.remove(); host = null; R = null; app = null; }
    document.documentElement.style.overflow = '';
    var cb = M && M.opts && M.opts.onClose; M = null; S = null;
    if (cb) cb();
  }
  /* 問題を使う（12_SIM の data.js：useProblem で SIM・VALS が切り替わる。値はいつも原題＝組1） */
  function use(item) { G.pno = item.pno; useProblem(item.pno); useValSet(0); }
  function newProb(item, mode) {
    use(item);
    var P = { item: item, mode: mode, devs: {}, prog: {}, open: {}, input: '', tab: 'task', sheet: false, result: null };
    SIM.devices.forEach(function (n) { P.devs[n] = newDevice(n); });
    P.dev = SIM.devices[0];
    return P;
  }
  function activate(i) { M.cur = i; S = M.probs[i]; use(S.item); render(); }
  /* 1問：練習（prac）／テスト（test）。opts.onResult({ok,total,pass}) はテストの採点のたび */
  function open(item, mode, opts) {
    mount(); M = { kind: 'single', opts: opts || {} };
    M.probs = [newProb(item, mode)]; activate(0);
  }
  /* 試験：items を続けて解き、まとめて採点。opts.end（終了時刻）、opts.onDone([{no,ok,total}]) */
  function exam(items, opts) {
    mount(); M = { kind: 'exam', opts: opts || {}, res: null };
    M.probs = items.map(function (it) { return newProb(it, 'test'); });
    activate(0); startTimer();
  }
  var TM = null;
  function stopTimer() { if (TM) { clearInterval(TM); TM = null; } }
  function startTimer() {
    stopTimer(); if (!M.opts.end) return;
    TM = setInterval(function () {
      var el = R && R.getElementById('tm'), l = Math.ceil((M.opts.end - Date.now()) / 1000);
      if (el) { el.textContent = Math.floor(Math.max(0, l) / 60) + ':' + ('0' + Math.max(0, l) % 60).slice(-2); el.classList.toggle('low', l <= 60); }
      if (l <= 0 && !M.res) { M.timeup = true; gradeAll(); }
    }, 500);
  }

  /* ---------- コマンドの実行（実機の返し方に寄せる） ---------- */
  function out(d, p) {
    var id = p.rule.id;
    if (id === 'show-vlan') push(d, showVlanText(d), 'out');
    else if (id === 'save') push(d, (p.rule.toks[0].f === 'copy' ? 'Destination filename [startup-config]? \n' : '') + 'Building configuration...\n[OK]', 'out');
    else if (id === 'show-ip-brief') push(d, showIpBriefText(d), 'out');
    else if (id === 'show-ipv6-brief') push(d, showIpv6BriefText(d), 'out');
    else if (id === 'show-ip-vlan') push(d, showIpVlanText(d, p.vals['番号']), 'out');
    else if (id === 'show-run') push(d, showRunText(d), 'out');
    else if (id === 'ping' || id === 'ping6') { var tg = p.vals.IP || p.vals.IPv6; push(d, pingText(tg, d.state.pinged[tg]), 'out'); }
    else if (id === 'traceroute') push(d, traceText(p.vals.IP || p.vals.IPv6), 'out');
    else if (id === 'rsa') push(d, 'The name for the keys will be: ' + d.name + '\n% The key modulus size is ' + p.vals['番号'] + ' bits\n[OK]', 'out');
    else if (id === 'ospf-clear') push(d, 'Reset ALL OSPF processes? [no]:', 'out');
  }
  function caret(d, line, pos) {
    var words = line.trim().split(/\s+/), off = promptOf(d).length;
    for (var i = 0; i < pos && i < words.length; i++) off += words[i].length + 1;
    return new Array(off + 1).join(' ') + '^';
  }
  /* 省略が短すぎる語（s → switchport / show …）は Ambiguous */
  function ambiguous(d, p) {
    if (p.reason !== 'word') return false;
    var ws = p.words.slice(0, (p.pos || 0) + 1), w = (ws[ws.length - 1] || '').toLowerCase();
    var hit = cands(d.mode, ws).filter(function (c) { return !c.val && c.c.toLowerCase().indexOf(w) === 0; });
    if (hit.some(function (c) { return c.c.toLowerCase() === w; })) return false;
    return hit.length > 1 || (hit.length === 1 && w.length < 3); /* 実機は同じ頭文字のコマンドがもっと多い */
  }
  function run(d, line) {
    var p = parseDev(d, line);
    /* 設定モードからの do（do show run / do wr など） */
    if (!p.ok && /^do\s+/i.test(line) && d.mode !== '>' && d.mode !== '#') {
      var q = parseLine(line.replace(/^do\s+/i, ''), '#');
      if (q.ok && /^(show-|save$|ping|traceroute)/.test(q.rule.id)) { var m = d.mode; applyLine(d, q); d.mode = m; out(d, q); return; }
    }
    if (p.ok) { applyLine(d, p); d.typed.push({ line: line }); out(d, p); return; }
    if (p.reason === 'short' && p.rule.at.indexOf(d.mode) >= 0) { push(d, '% Incomplete command.', 'err'); return; }
    if (ambiguous(d, p)) { push(d, '% Ambiguous command:  "' + line.trim() + '"', 'err'); return; }
    if (p.reason === 'place') { push(d, caret(d, line, 0), 'err'); push(d, "% Invalid input detected at '^' marker.", 'err'); return; }
    if (d.mode === '>' && (p.pos || 0) === 0) { push(d, 'Translating "' + line.trim().split(/\s+/)[0] + '"...domain server (255.255.255.255)\n% Unknown command or computer name, or unable to find computer address', 'err'); return; }
    push(d, caret(d, line, p.reason === 'short' ? 0 : (p.pos || 0)), 'err'); push(d, "% Invalid input detected at '^' marker.", 'err');
  }
  /* ---------- 練習：次に打つコマンド（手順の順に、今の機器の状態から決める） ---------- */
  function same(a, b) { var p = parseAny(a), q = parseAny(b); return p.ok && q.ok && p.rule.id === q.rule.id && JSON.stringify(p.vals) === JSON.stringify(q.vals); }
  function stateNow() { var St = { _topo: {} }; SIM.devices.forEach(function (n) { St[n] = S.devs[n].state; }); return St; }
  function savedOk(d) { return !!d.saved && JSON.stringify(d.saved) === JSON.stringify(d.state); }
  function steps() { var out = []; SIM.tasks.forEach(function (t, ti) { t.steps.forEach(function (st, si) { if (!st.kind) out.push({ ti: ti, key: ti + '-' + si, s: st }); }); }); return out; }
  function next() {
    var St = stateNow(), list = steps();
    for (var i = 0; i < list.length; i++) {
      var x = list[i]; if (x.s.check(St)) continue;
      var d = S.devs[x.s.dev], k = S.prog[x.key] || 0;
      if (k >= x.s.lines.length) k = S.prog[x.key] = 0;
      var L = x.s.lines[k], line, step = false;
      if (parseLine(L, d.mode).ok) { line = fmtLine(L); step = true; }
      else if (parseLine(L, '#').ok) line = d.mode === '>' ? 'enable' : 'end';
      else line = d.mode === '>' ? 'enable' : d.mode === '#' ? 'configure terminal' : 'end';
      return { ti: x.ti, key: x.key, text: x.s.text, dev: x.s.dev, line: line, step: step };
    }
    var need = []; SIM.tasks.forEach(function (t) { Object.keys(t.answer).forEach(function (n) { if (need.indexOf(n) < 0) need.push(n); }); });
    for (var j = 0; j < need.length; j++) {
      var dv = S.devs[need[j]]; if (savedOk(dv)) continue;
      return { ti: -1, text: '設定を保存します', dev: need[j], line: dv.mode === '>' ? 'enable' : dv.mode === '#' ? 'copy running-config startup-config' : 'end' };
    }
    return null;
  }
  function advance(d, line) {
    var n = S.guide; if (!n || !n.step || n.dev !== d.name) return;
    if (same(line, n.line)) S.prog[n.key] = (S.prog[n.key] || 0) + 1;
  }
  /* PRACSTOP_V1：練習で、模範解答の最後の状態と違う設定になる行は機器に入れない。
     省略形・順番違い・show・保存・モードの移動は通す。打ち間違い（Invalid など）は実機と同じ表示 */
  var SKIP = { curVlan: 1, curIf: 1, curAcl: 1, curPool: 1, shown: 1, shownVlan: 1, shownVlanIf: 1, pinged: 1, traced: 1, ospfAsk: 1, ospfCleared: 1 };
  function target(n) {
    S.target = S.target || {};
    if (S.target[n]) return S.target[n];
    var ans = {}; ans[n] = [];
    SIM.tasks.forEach(function (t) { (t.answer[n] || []).forEach(function (l) { ans[n].push(l); }); });
    var dd = newDevice(n);
    if (ans[n].length) answerLines(ans, n).forEach(function (l) { run(dd, l); });
    return (S.target[n] = dd.state);
  }
  function fits(b, a, t, top) {
    if (JSON.stringify(a) === JSON.stringify(b)) return true;
    if (Array.isArray(a)) {
      var tl = Array.isArray(t) ? t.map(function (x) { return JSON.stringify(x); }) : [], bl = Array.isArray(b) ? b.map(function (x) { return JSON.stringify(x); }) : [];
      return a.every(function (x) { var k = JSON.stringify(x); return bl.indexOf(k) >= 0 || tl.indexOf(k) >= 0; });
    }
    if (b === undefined || b === null) { if (t === undefined || t === null) return false; if (a && typeof a === 'object' && t && typeof t === 'object') return true; return JSON.stringify(a) === JSON.stringify(t) || typeof a === typeof t && (a === '' || a === false); }
    if (a && typeof a === 'object' && b && typeof b === 'object') {
      var ks = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { ks[k] = 1; });
      return Object.keys(ks).every(function (k) { if (top && SKIP[k]) return true; return fits(b[k], a[k], t && typeof t === 'object' ? t[k] : undefined, false); });
    }
    return JSON.stringify(a) === JSON.stringify(t);
  }
  function wrongLine(d, line) {
    var c = JSON.parse(JSON.stringify(d)); run(c, line);
    return !fits(d.state, c.state, target(d.name), true);
  }
  function stopLine() {
    var c = app.querySelector('.cli'), g = R.getElementById('gd');
    [c, g].forEach(function (el) { if (!el) return; el.classList.remove('ng'); void el.offsetWidth; el.classList.add('ng'); });
    if (g && !g.querySelector('.miss')) g.insertAdjacentHTML('beforeend', '<p class="miss">お手本と違うコマンドです。もう一度打ってください</p>');
    if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
  }
  function commit() {
    var d = S.devs[S.dev], line = S.input;
    if (S.mode === 'prac' && line.trim() && wrongLine(d, line)) { stopLine(); return; }
    var cl = app.querySelector('.cli'); if (cl) cl.classList.remove('ng');
    S.input = '';
    d.lines.push({ t: promptOf(d) + line, cls: 'cmd' });
    if (line.trim()) { d.hist.push(line); if (S.mode === 'prac') { S.guide = next(); advance(d, line); } run(d, line); }
    else d.state.ospfAsk = false;
    d.histIdx = d.hist.length;
    drawTerm(); inputEl().value = '';
    if (S.mode === 'prac') drawGuide();
  }
  /* ---------- 補完と ? ---------- */
  function cands(mode, words) {
    var pos = words.length - 1, seen = {}, res = [];
    GRAMMAR.forEach(function (r) {
      if (r.at.indexOf(mode) < 0 || r.toks.length <= pos) return;
      for (var j = 0; j < pos; j++) if (!tokOk(r.toks[j], words[j])) return;
      var t = r.toks[pos], list = t.k === 'w' ? [[t.f, true]] : (t.opts ? t.opts.map(function (o) { return [o, !t.nosp]; }) : [['<' + t.n + '>', true, 1]]);
      list.forEach(function (x) { if (!seen[x[0]]) { seen[x[0]] = 1; res.push({ c: x[0], sp: x[1], val: x[2] }); } });
    });
    if (pos === 0 && mode !== '>' && mode !== '#') res.push({ c: 'do', sp: true });
    return res;
  }
  function tab() {
    var d = S.devs[S.dev], v = inputEl().value, words = v.split(/\s+/), last = words[words.length - 1];
    if (!last) return;
    var m = cands(d.mode, words).filter(function (c) { return !c.val && c.c.toLowerCase().indexOf(last.toLowerCase()) === 0; });
    if (m.length === 1) { words[words.length - 1] = m[0].c; v = words.join(' ') + (m[0].sp ? ' ' : ''); setInput(v); }
  }
  function help() {
    var d = S.devs[S.dev], v = inputEl().value, trailing = /\s$/.test(v) || v === '';
    var words = v.trim() ? v.trim().split(/\s+/) : [];
    var list = trailing ? cands(d.mode, words.concat([''])) : cands(d.mode, words).filter(function (c) { return c.c.toLowerCase().indexOf(words[words.length - 1].toLowerCase()) === 0; });
    d.lines.push({ t: promptOf(d) + v + '?', cls: 'cmd' });
    push(d, list.length ? list.map(function (c) { return '  ' + c.c; }).join('\n') : '% Unrecognized command', list.length ? 'out' : 'err');
    drawTerm();
  }
  function hist(dir) {
    var d = S.devs[S.dev]; if (!d.hist.length) return;
    d.histIdx = Math.max(0, Math.min(d.hist.length, d.histIdx + dir));
    setInput(d.histIdx < d.hist.length ? d.hist[d.histIdx] : '');
  }
  function move(n) { var el = inputEl(), a = Math.max(0, Math.min(el.value.length, (n < 0 ? el.selectionStart : el.selectionEnd) + n)); el.focus(); el.setSelectionRange(a, a); }
  function inputEl() { return R.getElementById('cin'); }
  function setInput(v) { var el = inputEl(); el.value = v; S.input = v; el.focus(); try { el.setSelectionRange(v.length, v.length); } catch (e) {} }
  function insert(t) { var el = inputEl(), a = el.selectionStart, b = el.selectionEnd, v = el.value; el.value = v.slice(0, a) + t + v.slice(b); S.input = el.value; el.focus(); el.setSelectionRange(a + t.length, a + t.length); }

  /* ---------- 採点（保存した設定で。本番と同じく、保存していない機器は何もしていない扱い） ---------- */
  function gradeP() {
    var St = { _topo: {} }, unsaved = [];
    SIM.devices.forEach(function (n) { var d = S.devs[n]; St[n] = d.saved ? d.saved : newDevice(n).state; if (!d.saved && d.typed.length) unsaved.push(n); });
    var total = 0, ok = 0, tasks = SIM.tasks.map(function (t, ti) {
      var reqs = t.steps.filter(function (s) { return !s.kind; }).map(function (s) { var r = !!s.check(St); total++; if (r) ok++; return { text: s.text, ok: r }; });
      return { no: ti + 1, text: t.text, reqs: reqs, ok: reqs.every(function (r) { return r.ok; }), answer: t.answer };
    });
    S.result = { ok: ok, total: total, pass: ok >= Math.ceil(total * 0.9), tasks: tasks, unsaved: unsaved };
    S.tab = 'result';
  }
  function grade() {
    if (M.kind === 'exam') return gradeAll();
    gradeP(); render();
    if (S.mode === 'test' && M.opts.onResult) M.opts.onResult({ ok: S.result.ok, total: S.result.total, pass: S.result.pass });
  }
  function gradeAll() {
    stopTimer();
    var cur = M.cur;
    M.probs.forEach(function (P, i) { S = P; use(P.item); gradeP(); });
    M.res = M.probs.map(function (P) { return { no: P.item.no, name: P.item.name, ok: P.result.ok, total: P.result.total }; });
    S = M.probs[cur]; use(S.item); M.view = 'sum'; render();
  }
  /* 模範解答：enable から保存まで（12_SIM の wrapAns と同じ包み方） */
  function answerLines(ans, dev) {
    var out = ['enable'], mode = '#';
    ans[dev].forEach(function (l) {
      var p = parseLine(l, mode);
      if (!p.ok && parseLine(l, '#').ok) { if (mode !== '#') { out.push('end'); mode = '#'; } p = parseLine(l, '#'); }
      else if (!p.ok && parseLine(l, '(config)#').ok) { if (mode === '#') { out.push('configure terminal'); mode = '(config)#'; } p = parseLine(l, '(config)#'); }
      else if (!p.ok) p = parseAny(l);
      out.push(l); if (p.ok) mode = p.rule.after === null ? mode : p.rule.after;
    });
    if (mode !== '#') out.push('end');
    out.push('copy running-config startup-config');
    return out.map(fmtLine);
  }

  /* ---------- 画面 ---------- */
  /* WIDE_V1：広い画面は2列（左：タスク／構成図／結果、右：CLI） */
  var WQ = window.matchMedia ? window.matchMedia('(min-width: 1000px)') : { matches: false };
  function wide() { return WQ.matches; }
  if (WQ.addEventListener) WQ.addEventListener('change', function () { if (app && S) render(); });
  function render() {
    if (!app) return;
    var ci0 = R.getElementById('cin'); if (ci0) S.input = ci0.value;
    var W = wide(); if (W && S.tab === 'cli') S.tab = 'task';
    if (M.kind === 'exam' && M.res && M.view === 'sum') return renderSum();
    var tabs = W ? [['task', 'タスク'], ['topo', '構成図']] : [['task', 'タスク'], ['topo', '構成図'], ['cli', 'CLI']];
    if (S.result) tabs.push(['result', '結果']);
    var ex = M.kind === 'exam', head;
    if (ex) head = '<div class="tt exn"><b>SIM</b>' + M.probs.map(function (P, i) { return '<button data-p="' + i + '" class="' + (i === M.cur ? 'on' : '') + (M.res ? (P.result.pass ? ' okp' : ' ngp') : '') + '">' + (i + 1) + '</button>'; }).join('') + '</div>' +
      (M.res ? '<button class="gr" id="sum">結果</button>' : '<span class="tm" id="tm"></span><button class="gr" id="grade">採点</button>');
    else head = '<div class="tt tt2"><small><b>SIM ' + ('0' + S.item.no).slice(-2) + '</b><em class="md ' + S.mode + '">' + (S.mode === 'prac' ? '練習' : 'テスト') + '</em></small><span>' + esc(S.item.name) + '</span></div><button class="gr" id="grade">採点</button>';
    var h = '<div class="sc' + (W ? ' wide' : '') + '"><header class="hd"><a class="x" href="#" id="back" aria-label="閉じる"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 2l10 10M12 2L2 12"/></svg></a>' + head + '</header>' +
      (W ? '<div class="wd"><div class="wl">' : '') + '<nav class="seg">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</nav>' +
      '<main class="pane">' + (S.tab === 'task' ? taskHtml() : S.tab === 'topo' ? topoHtml() : S.tab === 'result' ? resultHtml() : cliHtml()) + '</main>' +
      (W ? '</div><div class="pane wr">' + cliHtml() + '</div></div>' : '') + '</div>';
    app.innerHTML = h;
    R.getElementById('back').onclick = function (e) { e.preventDefault(); if (M.kind === 'exam' && M.res) return done(); close(); };
    var gb = R.getElementById('grade'); if (gb) gb.onclick = function () { if (M.kind === 'exam' && !confirmBox()) return; grade(); };
    var sb = R.getElementById('sum'); if (sb) sb.onclick = function () { M.view = 'sum'; render(); };
    app.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { S.input = (R.getElementById('cin') || {}).value || S.input; activate(+b.dataset.p); }; });
    app.querySelectorAll('.seg button').forEach(function (b) { b.onclick = function () { S.tab = b.dataset.t; render(); }; });
    if (S.tab === 'cli' || W) bindCli();
    if (S.tab === 'topo') bindTopo();
    if (S.tab === 'task' || S.tab === 'result') app.querySelectorAll('[data-open]').forEach(function (b) { b.onclick = function () { var k = b.dataset.open; S.open[k] = !S.open[k]; render(); }; });
    app.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { S.dev = b.dataset.go; if (!wide()) S.tab = 'cli'; render(); }; });
    var again = R.getElementById('again'); if (again) again.onclick = function () { M.probs = [newProb(S.item, S.mode)]; activate(0); };
    var tt = R.getElementById('totest'); if (tt) tt.onclick = function () { M.probs = [newProb(S.item, 'test')]; activate(0); };
  }
  function taskHtml() {
    var h = '<p class="guide">' + esc(SIM.guide) + '</p>';
    SIM.tasks.forEach(function (t, i) {
      var St = stateNow();
      h += '<section class="task"><h3><span>TASK</span>' + ('0' + (i + 1)).slice(-2) + '</h3><p>' + esc(t.text) + '</p>' +
        (S.mode === 'prac' ? '<ul class="reqs st">' + t.steps.filter(function (x) { return !x.kind; }).map(function (x) { return '<li class="' + (x.check(St) ? 'ok' : 'todo') + '">' + esc(x.text) + '</li>'; }).join('') + '</ul>' +
        '<button class="peek" data-open="t' + i + '">' + (S.open['t' + i] ? '模範解答を閉じる' : '模範解答を見る') + '</button>' +
        (S.open['t' + i] ? ansHtml(t.answer) : '') : '') + '</section>';
    });
    h += '<button class="go" data-go="' + S.dev + '">CLIへ</button>';
    return h;
  }
  function ansHtml(ans) {
    return '<div class="ans">' + Object.keys(ans).map(function (dv) {
      return '<div class="ad">' + esc(dv) + '</div><pre>' + answerLines(ans, dv).map(esc).join('\n') + '</pre>';
    }).join('') + '</div>';
  }
  /* 構成図：画像の上に文字を重ねる（12_SIM と同じ座標・同じ描き方） */
  function chW(c) { if (c === ' ') return 7; if (c === '"') return 9; if (c === '/') return 7; if (/[0-9]/.test(c)) return 14; if (/[A-Z]/.test(c)) return 17; return 13; }
  function strW(t) { var w = 0; for (var i = 0; i < t.length; i++) w += chW(t[i]); return w; }
  function lineSvg(toks, cx, y, anchor, bounds) {
    var total = 0; toks.forEach(function (k) { total += strW(k.t); });
    var x = anchor === 'mid' ? cx - total / 2 : (anchor === 'end' ? cx - total : cx), h = '';
    if (bounds) { if (bounds.max !== undefined && x + total > bounds.max) x = bounds.max - total; if (bounds.min !== undefined && x < bounds.min) x = bounds.min; }
    h += '<rect class="halo" x="' + (x - 2) + '" y="' + (y - 22) + '" width="' + (total + 4) + '" height="30"/>';
    toks.forEach(function (k) { var lead = k.t.length - k.t.replace(/^ +/, '').length; h += '<text x="' + (x + lead * 7) + '" y="' + y + '">' + esc(k.t.trim()) + '</text>'; x += strW(k.t); });
    return h;
  }
  function topoHtml() {
    var T = SIM.topo, h = '<svg viewBox="0 0 ' + T.w + ' ' + T.h + '" preserveAspectRatio="none" class="ov">';
    Object.keys(T.ports || {}).forEach(function (k) {
      var p = T.ports[k], t = k.split(' ')[1], w = strW(t) + 16;
      h += '<rect class="tag" x="' + (p.x - w / 2) + '" y="' + (p.y - 16) + '" width="' + w + '" height="32" rx="6"/><text x="' + (p.x - w / 2 + 8) + '" y="' + (p.y + 9) + '">' + esc(t) + '</text>';
    });
    (T.labels || []).forEach(function (lb) {
      var cx, y, bounds, anchor = lb.anchor || 'mid';
      if (lb.at) { cx = lb.at.x; y = lb.at.y; } else { var L = T.links[lb.link]; cx = L.label.x; y = L.label.y; bounds = L.label.bounds; anchor = lb.anchor || L.label.anchor || 'mid'; }
      var body = ''; lb.lines.forEach(function (toks, i) { body += lineSvg(toks, cx, y + i * 35, anchor, bounds); });
      h += lb.rot ? '<g transform="rotate(' + lb.rot + ',' + cx + ',' + y + ')">' + body + '</g>' : body;
    });
    h += '</svg>';
    var hot = SIM.devices.filter(function (n) { return SIM.hot && SIM.hot[n]; }).map(function (n) { var r = SIM.hot[n]; return '<button class="hot' + (n === S.dev ? ' on' : '') + '" data-go="' + esc(n) + '" style="left:' + r.l + '%;top:' + r.t + '%;width:' + r.w + '%;height:' + r.h + '%" aria-label="' + esc(n) + '"></button>'; }).join('');
    var tall = T.h > T.w ? ' style="max-width:' + Math.round(560 * T.w / T.h) + 'px;margin:0 auto"' : '';
    return '<div class="topo"' + tall + '><img src="sim/' + TOPO_IMG + '" alt="">' + h + hot + '</div><p class="hint">機器をタップするとその機器のCLIへ</p>';
  }
  function bindTopo() {}
  function cliHtml() {
    var h = '<div class="cli"><div class="devs">' + SIM.devices.map(function (n) {
      var d = S.devs[n], st = d.saved ? (JSON.stringify(d.saved) === JSON.stringify(d.state) ? 'sv' : 'dirty') : (d.typed.length ? 'dirty' : '');
      return '<button data-dev="' + esc(n) + '" class="' + (n === S.dev ? 'on ' : '') + st + '"><i></i>' + esc(n) + '</button>';
    }).join('') + '<button class="tk' + (S.sheet ? ' on' : '') + '" id="sheetBtn">タスク</button></div>';
    /* TASKPANE_V1：タスクは CLI に重ねず、上に差し込む。1つずつ ‹ › で送る */
    if (S.sheet) { var ti = S.ti || 0, nT = SIM.tasks.length;
      h += '<div class="tsk"><div class="tkh"><b>TASK ' + (ti + 1) + '<s> / ' + nT + '</s></b><button data-tk="-1"' + (ti ? '' : ' disabled') + '>‹</button><button data-tk="1"' + (ti < nT - 1 ? '' : ' disabled') + '>›</button><button class="tkx" id="tkx">閉じる</button></div><p>' + esc(SIM.tasks[ti].text) + '</p></div>'; }
    if (S.mode === 'prac') h += '<div class="gd" id="gd"></div>';
    h += '<div class="term" id="term"></div>' +
      '<div class="inl"><span class="pr" id="pr"></span><input id="cin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" inputmode="text"></div>' +
      '<div class="keys">' + [['tab', 'Tab'], ['help', '?'], ['left', '←'], ['right', '→'], ['up', '↑'], ['down', '↓'], ['enter', '⏎']] /* KEYS_V2 */.map(function (k) {
        return '<button data-k="' + k[0] + '" data-v="' + esc(k[1]) + '"' + (k[1] === ' ' ? ' class="sp"' : '') + '>' + (k[1] === ' ' ? 'space' : esc(k[1])) + '</button>';
      }).join('') + '</div></div>';
    return h;
  }
  function drawTerm() {
    var d = S.devs[S.dev], t = R.getElementById('term'); if (!t) return;
    t.innerHTML = d.lines.map(function (l) { return '<div class="ln ' + l.cls + '">' + esc(l.t) + '</div>'; }).join('');
    t.scrollTop = t.scrollHeight;
    R.getElementById('pr').textContent = promptOf(d);
    app.querySelectorAll('.devs [data-dev]').forEach(function (b) {
      var x = S.devs[b.dataset.dev]; b.classList.toggle('sv', !!x.saved && JSON.stringify(x.saved) === JSON.stringify(x.state));
      b.classList.toggle('dirty', !!x.typed.length && !(x.saved && JSON.stringify(x.saved) === JSON.stringify(x.state)));
    });
  }
  function bindCli() {
    var el = inputEl();
    el.value = S.input;
    el.addEventListener('input', function () {
      var v = el.value;
      if (v.indexOf('?') >= 0) { el.value = v.replace(/\?/g, ''); S.input = el.value; help(); return; }
      S.input = v;
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); commit(); }
      else if (e.key === 'Tab') { e.preventDefault(); tab(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); hist(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); hist(1); }
      else if (e.key === 'z' && e.ctrlKey) { e.preventDefault(); S.input = 'end'; commit(); }
    });
    app.querySelectorAll('.keys button').forEach(function (b) {
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); }); /* キーボードを閉じない */
      b.onclick = function () {
        var k = b.dataset.k;
        if (k === 'tab') tab(); else if (k === 'help') help(); else if (k === 'left' || k === 'right') move(k === 'left' ? -1 : 1); else if (k === 'up') hist(-1); else if (k === 'down') hist(1);
        else if (k === 'enter') { S.input = inputEl().value; commit(); } else insert(b.dataset.v);
        inputEl().focus();
      };
    });
    app.querySelectorAll('.devs [data-dev]').forEach(function (b) { b.onclick = function () { S.dev = b.dataset.dev; S.input = inputEl().value; render(); }; });
    R.getElementById('sheetBtn').onclick = function () { S.sheet = !S.sheet; S.input = inputEl().value; render(); };
    app.querySelectorAll('[data-tk]').forEach(function (b) { b.onclick = function () { S.ti = Math.max(0, Math.min(SIM.tasks.length - 1, (S.ti || 0) + Number(b.dataset.tk))); S.input = inputEl().value; render(); }; });
    var tkx = R.getElementById('tkx'); if (tkx) tkx.onclick = function () { S.sheet = false; S.input = inputEl().value; render(); };
    R.getElementById('term').onclick = function () { inputEl().focus(); };
    drawTerm(); if (S.mode === 'prac') drawGuide();
  }
  function drawGuide() {
    var g = R.getElementById('gd'); if (!g) return; var n = next();
    if (!n) { g.innerHTML = '<p class="done">すべての手順が終わりました。右上の「採点」へ</p>'; return; }
    var other = n.dev !== S.dev;
    g.innerHTML = '<div class="g1"><span class="lb">やること</span><p><b>' + (n.ti >= 0 ? 'TASK ' + (n.ti + 1) : 'SAVE') + '</b>' + esc(n.text) + '</p></div>' +
      '<div class="g2"><span class="lb">お手本</span>' + (other ? '<button class="sw" data-dev2="' + esc(n.dev) + '">' + esc(n.dev) + ' に切り替える</button>' : '<code><i>' + esc(promptOf(S.devs[S.dev])) + '</i>' + esc(n.line) + '</code>') + '</div>';
    var b = g.querySelector('[data-dev2]'); if (b) b.onclick = function () { S.dev = b.dataset.dev2; S.input = inputEl().value; render(); };
  }
  function resultHtml() {
    var r = S.result, h = '<div class="score ' + (r.pass ? 'pass' : 'fail') + '"><small>RESULT</small><div><b>' + r.ok + '</b><span>/ ' + r.total + '</span><em>' + (r.pass ? 'PASS' : 'FAIL') + '</em></div>' +
      '<p class="rl">' + r.tasks.map(function (t) { return t.reqs.map(function (q) { return '<i class="' + (q.ok ? 'u' : '') + '"></i>'; }).join(''); }).join('<s></s>') + '</p><p class="pl9">合格ライン ' + Math.ceil(r.total * 0.9) + ' / ' + r.total + '</p></div>';
    if (r.unsaved.length) h += '<p class="warn">保存していない機器：' + esc(r.unsaved.join('、')) + '（保存しないと設定していない扱い）</p>';
    r.tasks.forEach(function (t, i) {
      h += '<section class="task ' + (t.ok ? 'ok' : 'ng') + '"><h3><span>TASK</span>' + ('0' + t.no).slice(-2) + '<i>' + (t.ok ? 'OK' : 'NG') + '</i></h3><p>' + esc(t.text) + '</p><ul class="reqs">' +
        t.reqs.map(function (q) { return '<li class="' + (q.ok ? 'ok' : 'ng') + '">' + esc(q.text) + '</li>'; }).join('') + '</ul>' +
        '<button class="peek" data-open="r' + i + '">' + (S.open['r' + i] ? '模範解答を閉じる' : '模範解答を見る') + '</button>' + (S.open['r' + i] ? ansHtml(t.answer) : '') + '</section>';
    });
    if (M.kind === 'single') h += '<button class="go" id="again">もう一度（' + (S.mode === 'prac' ? '練習' : 'テスト') + '）</button>' + (S.mode === 'prac' ? '<button class="go" id="totest">テストへ</button>' : '');
    return h;
  }
  /* 試験：採点する前の確認（まだ何も打っていない SIM があれば知らせる） */
  function confirmBox() {
    var blank = M.probs.filter(function (P) { return !Object.keys(P.devs).some(function (n) { return P.devs[n].typed.length; }); }).length;
    return window.confirm(blank ? 'まだ手を付けていないSIMが ' + blank + ' 問あります。採点しますか？' : '5問まとめて採点します。よろしいですか？');
  }
  function renderSum() {
    var ok = 0, tot = 0, h = '<div class="sc"><header class="hd"><div class="tt"><b>SIM</b><span>試験の結果</span></div></header><main class="pane">';
    var rate = M.res.reduce(function (a, r) { return a + r.ok / r.total; }, 0) / M.res.length;
    h += '<div class="score ' + (rate >= 0.9 ? 'pass' : 'fail') + '"><small>SIM SCORE</small><div><b>' + Math.round(rate * 100) + '</b><span>/ 100</span><em>' + (rate >= 0.9 ? 'PASS' : 'FAIL') + '</em></div></div>';
    if (M.timeup) h += '<p class="warn">時間切れ</p>';
    M.res.forEach(function (r, i) {
      h += '<button class="row" data-r="' + i + '"><b>' + (i + 1) + '</b><span>' + esc(r.name) + '<small>実践問題 ' + r.no + '</small></span><em class="' + (r.ok === r.total ? 'okc' : 'ngc') + '">' + r.ok + ' / ' + r.total + '</em></button>';
    });
    h += '<button class="go" id="fin">' + esc(M.opts.finLabel || '試験の結果へ') + '</button></main></div>';
    app.innerHTML = h;
    app.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { M.view = 'p'; M.probs[+b.dataset.r].tab = 'result'; activate(+b.dataset.r); }; });
    R.getElementById('fin').onclick = done;
  }
  function done() { var cb = M.opts.onDone, res = M.res, tu = M.timeup; M.opts.onClose = null; close(); if (cb) cb(res, tu); }
  /* キーボードが出たら画面の高さを合わせる（入力欄を隠さない） */
  function fit() {
    var h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--vh', h + 'px');
    if (host) { window.scrollTo(0, 0); var t = R.getElementById('term'); if (t) t.scrollTop = t.scrollHeight; }
  }
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  window.SIMCLI = { open: open, exam: exam, close: close };
})();
