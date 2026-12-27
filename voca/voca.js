/* =========================================================
   Talk in VOCA 단어 학습 — thefirstacademy.kr/voca/
   · QR 쪽 보기      ?p={권}-{01~60}  (01 = 책 p.2 … 60 = 책 p.61)
   · 학습 모드        ?m=list | card | quiz | spell
   · 학습 범위        &sc=day  (이 쪽 10단어 / 이 DAY 40단어)
   · 15 DAY × 40단어 · 전 6권 3,600단어 · 158쪽 합본 기준
   ========================================================= */
(function () {
  'use strict';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var app = $('#app');
  var toastEl = $('#toast');

  var LEVELS = { 1: '초등', 2: '중1~중2', 3: '중3~고1', 4: '고2', 5: '고3', 6: '수능 심화' };
  var VCOL = { 1: '#35773A', 2: '#1F5FA8', 3: '#6A3D9A', 4: '#B4531A', 5: '#8E2446', 6: '#1D2B4F' };
  var TABS = ['list', 'card', 'quiz', 'spell'];
  var TAB_LABEL = { list: '단어 목록', card: '암기 카드', quiz: '객관식 퀴즈', spell: '철자 테스트' };
  var VOL_WORDS = 600, VOL_PAGES = 60, TOTAL_PAGES = 360, SUPPORTED = true;

  var SPK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------------- 저장소 (localStorage) ---------------- */
  var LS_KEY = 'talkinvoca.v2';
  function defaults() {
    return { last: null, audio: { accent: 'US', rate: 1 }, vol: 1, known: {}, best: { quiz: {}, spell: {} }, wrong: { quiz: {}, spell: {} } };
  }
  var S;
  try { S = JSON.parse(localStorage.getItem(LS_KEY) || 'null') || defaults(); } catch (e) { S = defaults(); }
  (function normalizeStore() {
    var d = defaults();
    if (!S.last || typeof S.last !== 'object') S.last = null;
    S.audio = Object.assign({}, d.audio, S.audio || {});
    if (['US', 'UK'].indexOf(S.audio.accent) < 0) S.audio.accent = 'US';
    S.audio.rate = Number(S.audio.rate) === 0.8 ? 0.8 : 1;
    if (!(S.vol >= 1 && S.vol <= 6)) S.vol = 1;
    if (!S.known || typeof S.known !== 'object') S.known = {};
    S.best = S.best && typeof S.best === 'object' ? S.best : {};
    S.wrong = S.wrong && typeof S.wrong === 'object' ? S.wrong : {};
    S.best.quiz = S.best.quiz || {}; S.best.spell = S.best.spell || {};
    S.wrong.quiz = S.wrong.quiz || {}; S.wrong.spell = S.wrong.spell || {};
  })();
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------------- 라우팅 ---------------- */
  var route = null;
  var renderToken = 0;

  function parseRoute() {
    var q = new URLSearchParams(location.search);
    var p = q.get('p') || '';
    var m = /^([1-6])-(0[1-9]|[1-5][0-9]|60)$/.exec(p);
    var tab = TABS.indexOf(q.get('m')) >= 0 ? q.get('m') : 'list';
    var scope = q.get('sc') === 'day' ? 'day' : 'page';
    if (m) return { view: 'page', v: +m[1], pc: +m[2], tab: tab, scope: scope, badP: false };
    return { view: 'home', badP: !!p };
  }
  function pageURL(v, pc, opts) {
    opts = opts || {};
    var u = location.pathname + '?p=' + v + '-' + pad2(pc);
    var tab = opts.tab || 'list';
    if (tab !== 'list') u += '&m=' + tab;
    if ((opts.scope || 'page') === 'day') u += '&sc=day';
    return u;
  }
  function replaceURL() {
    if (!route || route.view !== 'page') return;
    try { history.replaceState(null, '', pageURL(route.v, route.pc, { tab: U.tab, scope: U.scope })); } catch (e) {}
  }
  function navPage(v, pc, opts) {
    try { history.pushState(null, '', pageURL(v, pc, opts || { tab: U.tab, scope: U.scope })); } catch (e) {}
    render();
  }
  function navHome() {
    try { history.pushState(null, '', location.pathname); } catch (e) {}
    render();
  }
  window.addEventListener('popstate', function () { render(); });

  /* ---------------- 데이터 ---------------- */
  var volCache = {};
  var V = null, WORDS = null, MAP = null, W = null, DAYW = null;

  function loadVolume(v) {
    if (window.VOCA && window.VOCA[v]) return Promise.resolve(window.VOCA[v]);
    if (volCache[v]) return volCache[v];
    volCache[v] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'data/vol' + v + '.js?v=20261228';
      s.async = true;
      s.onload = function () { (window.VOCA && window.VOCA[v]) ? resolve(window.VOCA[v]) : reject(new Error('no data')); };
      s.onerror = function () { reject(new Error('load failed')); };
      document.head.appendChild(s);
    });
    return volCache[v];
  }
  function mkWord(v, i) {
    var r = window.VOCA[v][i];
    var pi = Math.floor(i / 10);
    return {
      v: v, i: i, g: i + 1, d: Math.floor(i / 40) + 1, n: (i % 40) + 1,
      pc: pad2(pi + 1), page: pi + 2, s: (i % 10) + 1,
      w: r[0], ipa: r[1], ko: r[2], ks: r[3], m: r[4], defn: r[5], ex: r[6], defPos: r[7] || '',
      key: v + '-' + (i + 1)
    };
  }
  function buildVol(v) {
    if (WORDS && WORDS[0] && WORDS[0].v === v) return;
    V = window.VOCA[v];
    WORDS = [];
    for (var i = 0; i < VOL_WORDS; i++) WORDS.push(mkWord(v, i));
    MAP = {};
    WORDS.forEach(function (x) { MAP[x.key] = x; });
  }
  function setPage(v, pc) {
    buildVol(v);
    W = WORDS.slice((pc - 1) * 10, pc * 10);
    var day = Math.floor((pc - 1) / 4) + 1;
    DAYW = WORDS.slice((day - 1) * 40, day * 40);
  }
  function curDay() { return Math.floor((route.pc - 1) / 4) + 1; }
  function scopeWords(scope) { return scope === 'day' ? DAYW : W; }
  function scopeKey(scope) {
    return scope === 'page' ? ('p:' + route.v + ':' + pad2(route.pc)) : ('d:' + route.v + ':' + pad2(curDay()));
  }
  function scopeLabel() {
    return U.scope === 'day' ? ('DAY ' + pad2(curDay()) + ' · 40단어') : ('이 쪽 10단어 · p.' + (route.pc + 1));
  }
  function unknownWords() { return WORDS ? WORDS.filter(function (w) { return S.known[w.key] === 0; }) : []; }

  /* ---------------- 음성 (Web Speech API) ---------------- */
  var VOICE = { us: null, uk: null };
  function pickVoice(all, lang) {
    var l = lang.toLowerCase();
    var list = all.filter(function (v) { return String(v.lang || '').replace('_', '-').toLowerCase().indexOf(l) === 0; });
    if (!list.length) return null;
    var pref = /samantha|google us english|google uk english|aria|jenny|guy|susan|daniel|serena|kate|karen|moira|tessa|microsoft (aria|jenny|guy|zira|david|sonia|ryan|libby)/i;
    for (var i = 0; i < list.length; i++) if (pref.test(list[i].name)) return list[i];
    return list[0];
  }
  function refreshVoices() {
    if (!('speechSynthesis' in window)) return;
    var all = [];
    try { all = speechSynthesis.getVoices() || []; } catch (e) {}
    VOICE.us = pickVoice(all, 'en-US');
    VOICE.uk = pickVoice(all, 'en-GB');
  }
  if ('speechSynthesis' in window) {
    refreshVoices();
    try { speechSynthesis.addEventListener('voiceschanged', refreshVoices); } catch (e) { speechSynthesis.onvoiceschanged = refreshVoices; }
  }
  function speak(text, opts) {
    opts = opts || {};
    if (!('speechSynthesis' in window)) { toast('이 브라우저는 발음 듣기를 지원하지 않습니다.'); return null; }
    try { if (!opts.queue) speechSynthesis.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(text);
    var ac = S.audio.accent === 'UK' ? 'UK' : 'US';
    u.lang = ac === 'UK' ? 'en-GB' : 'en-US';
    var vv = ac === 'UK' ? (VOICE.uk || VOICE.us) : (VOICE.us || VOICE.uk);
    if (vv) u.voice = vv;
    u.rate = Number(S.audio.rate) || 1;
    try { speechSynthesis.speak(u); } catch (e) { return null; }
    return u;
  }
  function speakWord(w) { return speak(w.w); }
  function stopSpeech() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {} }

  var playState = null;
  function stopPlayAll() {
    if (playState) {
      playState.stop = true;
      if (playState.btn) { playState.btn.textContent = '전체 듣기'; playState.btn.setAttribute('aria-pressed', 'false'); }
      playState = null;
    }
    stopSpeech();
  }
  function startPlayAll(words, btn) {
    if (!('speechSynthesis' in window)) { toast('이 브라우저는 발음 듣기를 지원하지 않습니다.'); return; }
    var st = { stop: false, btn: btn };
    playState = st;
    btn.textContent = '멈추기'; btn.setAttribute('aria-pressed', 'true');
    var i = 0;
    function next() {
      if (st.stop || playState !== st) return;
      if (i >= words.length) { stopPlayAll(); return; }
      var w = words[i++];
      var u = speak(w.w, { queue: true });
      if (!u) { stopPlayAll(); return; }
      var done = false, fb;
      var go = function () {
        if (done) return; done = true; clearTimeout(fb);
        if (st.stop || playState !== st) return;
        setTimeout(next, 240);
      };
      u.onend = go; u.onerror = go;
      fb = setTimeout(go, 5000);
    }
    next();
  }

  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2600);
  }

  /* ---------------- 렌더 조각 ---------------- */
  function koHTML(ko, ks) {
    if (ks < 0 || ks >= ko.length) return esc(ko);
    return esc(ko.slice(0, ks)) + '<b>' + esc(ko.charAt(ks)) + '</b>' + esc(ko.slice(ks + 1));
  }
  function phonHTML(w) {
    return '<span class="ipa">' + esc(w.ipa) + '</span><span class="ko">' + koHTML(w.ko, w.ks) + '</span>';
  }
  function meanHTML(w) {
    return w.m.map(function (x) {
      return '<span class="mi"><span class="pos">' + esc(x[0]) + '</span>' + esc(x[1]) + '</span>';
    }).join('');
  }
  function meanOptionHTML(w) {
    return w.m.map(function (x) {
      return '<span class="mi"><span class="pos">' + esc(x[0]) + '</span>' + esc(x[1]) + '</span>';
    }).join('<span class="dot" aria-hidden="true">·</span>');
  }
  function meanText(w) { return w.m.map(function (x) { return x[1]; }).join(' / '); }
  function defHTML(w) {
    var p = w.defPos ? '<span class="defpos">' + esc(w.defPos) + '</span>' : '';
    return p + '<span class="deftext">' + esc(w.defn) + '</span>';
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------------- 홈 ---------------- */
  function renderHome() {
    U.tab = 'list'; U.scope = 'page'; U.pageKey = null;
    U.flash = null; U.quiz = null; U.spell = null; U.unknownOpen = false;
    document.title = 'Talk in VOCA 단어 학습 | 더퍼스트영어수학학원';
    var v = S.vol;

    var resume = '';
    if (S.last && S.last.v >= 1 && S.last.v <= 6 && S.last.pc >= 1 && S.last.pc <= 60) {
      var lv = S.last.v, lpc = S.last.pc;
      var lday = Math.floor((lpc - 1) / 4) + 1, lslot = (lpc - 1) % 4 + 1;
      var lfrom = (lslot - 1) * 10 + 1, lto = lslot * 10, lpg = lpc + 1;
      var ltab = TABS.indexOf(S.last.tab) >= 0 ? S.last.tab : 'list';
      resume = '<a class="resume" href="' + pageURL(lv, lpc, { tab: ltab, scope: 'page' }) + '" data-p="' + lv + '-' + pad2(lpc) + '" data-m="' + ltab + '">' +
        '<span class="resume__body">' +
        '<span class="resume__eyebrow">이어서 학습</span>' +
        '<span class="resume__t">' + lv + '권 ' + LEVELS[lv] + ' · DAY ' + pad2(lday) + ' · ' + lfrom + '–' + lto + '번</span>' +
        '<span class="resume__s">책 p.' + lpg + ' · ' + TAB_LABEL[ltab] + ' · 탭해서 계속</span>' +
        '</span><span class="resume__arrow" aria-hidden="true">→</span></a>';
    }

    var days = '';
    for (var d = 1; d <= 15; d++) {
      var chips = '';
      for (var k = 0; k < 4; k++) {
        var pc = (d - 1) * 4 + k + 1, pg = pc + 1, a = k * 10 + 1, b = k * 10 + 10;
        chips += '<a class="chip" href="' + pageURL(v, pc) + '" data-p="' + v + '-' + pad2(pc) + '" aria-label="DAY ' + pad2(d) + ' 단어 ' + a + '~' + b + '번, 책 ' + pg + '쪽"><b>' + a + '–' + b + '</b><span>p.' + pg + '</span></a>';
      }
      days += '<li class="dayrow"><div class="dayrow__no"><b>DAY ' + pad2(d) + '</b><span>' + ((d - 1) * 40 + 1) + '–' + (d * 40) + '번</span></div><div class="dayrow__chips">' + chips + '</div></li>';
    }

    var vols = '';
    for (var i = 1; i <= 6; i++) {
      vols += '<button type="button" class="vol" data-vol="' + i + '" aria-pressed="' + (i === v) + '" style="--vc:' + VCOL[i] + '"><i aria-hidden="true"></i><b>' + i + '권</b><span>' + LEVELS[i] + '</span></button>';
    }

    app.innerHTML =
      '<section class="hero">' +
        '<p class="eyebrow">THE FIRST · VOCABULARY</p>' +
        '<h1 class="hero__title">Talk in VOCA</h1>' +
        '<p class="hero__lead">하루 40단어 · 50분 완주 · <b>15 DAY × 40단어</b><br>전 6권 600단어씩 — 3,600단어 · 158쪽 합본 기준</p>' +
        resume +
      '</section>' +
      '<section class="sec" aria-labelledby="volh">' +
        '<div class="sec__head"><h2 id="volh">권을 고르세요</h2><span>권당 600단어 · DAY 01~15</span></div>' +
        '<div class="volgrid" role="group" aria-label="권 선택">' + vols + '</div>' +
      '</section>' +
      '<section class="sec" aria-labelledby="dayh">' +
        '<div class="sec__head"><h2 id="dayh">' + v + '권 ' + LEVELS[v] + ' · DAY 선택</h2><span>15 DAY · 책 p.2~61</span></div>' +
        '<ol class="daylist">' + days + '</ol>' +
      '</section>' +
      '<footer class="foot">' +
        '<p><b>더퍼스트영어수학학원</b> · 인천광역시 연수구 컨벤시아대로230번길 54 닥터플러스몰 A동 A222호 · 032-710-0870</p>' +
        '<p><a href="/">학원 홈페이지로 이동 →</a></p>' +
      '</footer>';

    $$('.vol', app).forEach(function (b) {
      b.addEventListener('click', function () {
        var nv = +b.dataset.vol;
        if (nv === S.vol) return;
        S.vol = nv; save();
        var y = window.pageYOffset || 0;
        renderHome();
        window.scrollTo(0, y);
      });
    });

    if (route && route.badP) { route.badP = false; toast('쪽 주소를 찾을 수 없습니다. 권과 DAY를 선택해 주세요.'); }
  }

  /* ---------------- 쪽(페이지) 보기 ---------------- */
  function pagerHTML(v, pc) {
    var g = (v - 1) * VOL_PAGES + (pc - 1);
    var prev = g > 0 ? { v: Math.floor((g - 1) / 60) + 1, pc: ((g - 1) % 60) + 1 } : null;
    var next = g < TOTAL_PAGES - 1 ? { v: Math.floor((g + 1) / 60) + 1, pc: ((g + 1) % 60) + 1 } : null;
    function label(o) {
      var slot = (o.pc - 1) % 4 + 1, from = (slot - 1) * 10 + 1, to = slot * 10, pg = o.pc + 1;
      return (o.v !== v ? o.v + '권 · ' : '') + from + '–' + to + '번 · p.' + pg;
    }
    var a = prev
      ? '<a class="pager__btn" href="' + pageURL(prev.v, prev.pc, { tab: U.tab, scope: U.scope }) + '" data-p="' + prev.v + '-' + pad2(prev.pc) + '" rel="prev"><span class="pager__lab">← 이전 쪽</span><span class="pager__t">' + label(prev) + '</span></a>'
      : '<span class="pager__btn is-off" aria-disabled="true"><span class="pager__lab">← 이전 쪽</span><span class="pager__t">처음 쪽</span></span>';
    var b = next
      ? '<a class="pager__btn pager__btn--next" href="' + pageURL(next.v, next.pc, { tab: U.tab, scope: U.scope }) + '" data-p="' + next.v + '-' + pad2(next.pc) + '" rel="next"><span class="pager__lab">다음 쪽 →</span><span class="pager__t">' + label(next) + '</span></a>'
      : '<span class="pager__btn pager__btn--next is-off" aria-disabled="true"><span class="pager__lab">다음 쪽 →</span><span class="pager__t">마지막 쪽</span></span>';
    return '<nav class="pager" aria-label="쪽 이동"><div class="pager__in">' + a + b + '</div></nav>';
  }

  function renderPage() {
    var v = route.v, pc = route.pc;
    var day = Math.floor((pc - 1) / 4) + 1, slot = (pc - 1) % 4 + 1;
    var from = (slot - 1) * 10 + 1, to = slot * 10, page = pc + 1;
    document.title = 'DAY ' + pad2(day) + ' · 단어 ' + from + '–' + to + '번 (p.' + page + ') · Talk in VOCA ' + v + ' | 더퍼스트영어수학학원';

    var tabs = TABS.map(function (t) {
      return '<button type="button" role="tab" id="tab-' + t + '" data-tab="' + t + '" aria-selected="' + (U.tab === t) + '" aria-controls="panel" tabindex="' + (U.tab === t ? 0 : -1) + '">' + TAB_LABEL[t] + '</button>';
    }).join('');

    app.innerHTML =
      '<div class="pvhead">' +
        '<a class="backbtn" href="./" data-home aria-label="권·DAY 선택으로 돌아가기">' + BACK + '</a>' +
        '<div class="pvtitle">' +
          '<p class="pvtitle__eyebrow">Talk in VOCA ' + v + ' <span>· ' + LEVELS[v] + '</span></p>' +
          '<h1>DAY ' + pad2(day) + ' <span>· 단어 ' + from + '–' + to + '번</span></h1>' +
        '</div>' +
        '<div class="pvpage" aria-label="158쪽 합본 책 쪽번호 ' + page + '쪽"><small>158쪽 합본</small><b>p.' + page + '</b></div>' +
      '</div>' +
      '<div class="tabs" role="tablist" aria-label="학습 모드">' + tabs + '</div>' +
      '<div id="panel" role="tabpanel" aria-labelledby="tab-' + U.tab + '"></div>' +
      pagerHTML(v, pc);

    $$('.tabs [data-tab]', app).forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.dataset.tab); });
      b.addEventListener('keydown', function (e) {
        var idx = TABS.indexOf(U.tab), ni = -1;
        if (e.key === 'ArrowRight') ni = (idx + 1) % TABS.length;
        if (e.key === 'ArrowLeft') ni = (idx - 1 + TABS.length) % TABS.length;
        if (ni >= 0) { e.preventDefault(); switchTab(TABS[ni]); var nb = $('#tab-' + TABS[ni]); if (nb) nb.focus(); }
      });
    });

    renderPanel();
  }

  function switchTab(t) {
    if (TABS.indexOf(t) < 0 || t === U.tab) return;
    stopPlayAll();
    U.tab = t;
    replaceURL();
    renderPage();
    window.scrollTo(0, 0);
  }

  function renderPanel() {
    var panel = $('#panel');
    if (!panel) return;
    if (U.tab === 'list') { panel.innerHTML = tabListHTML(); bindList(); }
    else if (U.tab === 'card') { panel.innerHTML = tabCardHTML(); bindCard(); }
    else if (U.tab === 'quiz') { panel.innerHTML = tabQuizHTML(); bindQuiz(); }
    else { panel.innerHTML = tabSpellHTML(); bindSpell(); }
  }

  function bindScope() {
    $$('.scope [data-scope]', app).forEach(function (b) {
      b.addEventListener('click', function () {
        var sc = b.dataset.scope;
        if (sc === U.scope) return;
        stopPlayAll();
        U.scope = sc; U.flash = null; U.quiz = null; U.spell = null; U.unknownOpen = false;
        replaceURL();
        renderPanel();
      });
    });
  }
  function scopeHTML() {
    return '<div class="scope" role="group" aria-label="학습 범위">' +
      '<button type="button" data-scope="page" aria-pressed="' + (U.scope === 'page') + '">이 쪽 10단어</button>' +
      '<button type="button" data-scope="day" aria-pressed="' + (U.scope === 'day') + '">DAY ' + pad2(curDay()) + ' · 40단어</button>' +
      '</div>';
  }

  /* ---------------- 1) 단어 목록 ---------------- */
  function wordCardHTML(w) {
    var ex = w.ex[0] || ['', ''];
    return '<li class="wc" data-k="' + w.key + '">' +
      '<div class="wc__top">' +
        '<span class="wc__no" aria-label="DAY 안 ' + w.n + '번">' + pad2(w.n) + '</span>' +
        '<div class="wc__head">' +
          '<h3 class="wc__w">' + esc(w.w) + '</h3>' +
          '<p class="wc__phon">' + phonHTML(w) + '</p>' +
        '</div>' +
        '<button type="button" class="spk" data-say="' + w.key + '" aria-label="' + esc(w.w) + ' 발음 듣기">' + SPK + '</button>' +
      '</div>' +
      '<div class="wc__body">' +
        '<p class="wc__mean">' + meanHTML(w) + '</p>' +
        '<p class="wc__def">' + defHTML(w) + '</p>' +
        '<div class="wc__ex"><p class="ex-en">' + esc(ex[0]) + '</p><p class="ex-ko">' + esc(ex[1]) + '</p></div>' +
        '<button type="button" class="peek" data-peek="' + w.key + '">이 단어 뜻 보기</button>' +
      '</div>' +
    '</li>';
  }

  function tabListHTML() {
    var hid = U.hide;
    return '<div class="tools">' +
        '<button type="button" class="tool' + (hid ? ' is-on' : '') + '" id="hideBtn" aria-pressed="' + hid + '">' + (hid ? '뜻 보기' : '뜻 가리기') + '</button>' +
        '<button type="button" class="tool" id="playAll" aria-pressed="false">전체 듣기</button>' +
        '<div class="toolset">' +
          '<div class="seg" role="group" aria-label="발음 억양">' +
            '<button type="button" data-accent="US" aria-pressed="' + (S.audio.accent !== 'UK') + '" aria-label="미국식 발음">US</button>' +
            '<button type="button" data-accent="UK" aria-pressed="' + (S.audio.accent === 'UK') + '" aria-label="영국식 발음">UK</button>' +
          '</div>' +
          '<div class="seg" role="group" aria-label="발음 속도">' +
            '<button type="button" data-rate="0.8" aria-pressed="' + (Number(S.audio.rate) === 0.8) + '" aria-label="느리게 0.8배속">0.8×</button>' +
            '<button type="button" data-rate="1" aria-pressed="' + (Number(S.audio.rate) !== 0.8) + '" aria-label="보통 1배속">1×</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<ol class="wlist' + (hid ? ' is-hide' : '') + '" id="wlist">' + W.map(wordCardHTML).join('') + '</ol>';
  }

  function bindList() {
    var list = $('#wlist'), hideBtn = $('#hideBtn');
    if (hideBtn) {
      hideBtn.addEventListener('click', function () {
        U.hide = !U.hide;
        list.classList.toggle('is-hide', U.hide);
        $$('.wc', list).forEach(function (li) {
          li.classList.remove('is-open');
          var p = $('.peek', li); if (p) p.textContent = '이 단어 뜻 보기';
        });
        hideBtn.classList.toggle('is-on', U.hide);
        hideBtn.setAttribute('aria-pressed', String(U.hide));
        hideBtn.textContent = U.hide ? '뜻 보기' : '뜻 가리기';
      });
    }
    list.addEventListener('click', function (e) {
      var pk = e.target.closest ? e.target.closest('.peek') : null;
      if (!pk) return;
      var li = pk.closest('.wc');
      var open = li.classList.toggle('is-open');
      pk.textContent = open ? '뜻 다시 가리기' : '이 단어 뜻 보기';
    });
    var playBtn = $('#playAll');
    if (playBtn) playBtn.addEventListener('click', function () {
      if (playState) stopPlayAll(); else startPlayAll(W, playBtn);
    });
    $$('.seg [data-accent]', app).forEach(function (b) {
      b.addEventListener('click', function () {
        S.audio.accent = b.dataset.accent; save();
        $$('.seg [data-accent]', app).forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.accent === S.audio.accent)); });
        toast(S.audio.accent === 'UK' ? '영국식 발음(UK)으로 듣습니다.' : '미국식 발음(US)으로 듣습니다.');
      });
    });
    $$('.seg [data-rate]', app).forEach(function (b) {
      b.addEventListener('click', function () {
        S.audio.rate = Number(b.dataset.rate) === 0.8 ? 0.8 : 1; save();
        $$('.seg [data-rate]', app).forEach(function (x) { x.setAttribute('aria-pressed', String(Number(x.dataset.rate) === Number(S.audio.rate))); });
      });
    });
  }

  /* ---------------- 2) 암기 카드 ---------------- */
  function ensureFlash() {
    if (!U.flash || U.flash.scope !== U.scope) initFlash(U.scope);
  }
  function initFlash(scope, keys, round) {
    var list;
    if (keys) list = keys.map(function (k) { return MAP[k]; }).filter(Boolean);
    else list = scopeWords(scope).slice();
    U.flash = { scope: scope, list: list, idx: 0, flipped: false, yes: 0, no: [], done: list.length === 0, round: round || 'main' };
  }
  function tabCardHTML() {
    ensureFlash();
    var F = U.flash;
    var unk = unknownWords();
    var head = scopeHTML() +
      '<div class="fcbar">' +
        '<span class="fcbar__count">' + (F.done ? '완료' : (F.idx + 1) + ' / ' + F.list.length) + '</span>' +
        '<button type="button" class="chipbtn" id="unkBtn" aria-expanded="' + U.unknownOpen + '">몰라요 모음 <b>' + unk.length + '</b></button>' +
      '</div>' +
      (U.unknownOpen ? '' : '<div class="prog"><i style="width:' + (F.done ? 100 : Math.round(F.idx / F.list.length * 100)) + '%"></i></div>');
    if (U.unknownOpen) return head + unknownPanelHTML();
    if (F.done) return head + flashDoneHTML();
    return head + flipCardHTML(F);
  }
  function flipCardHTML(F) {
    var w = F.list[F.idx];
    var ex = w.ex[0] || ['', ''];
    return '<div class="flip' + (F.flipped ? ' is-flip' : '') + '" id="flip" role="button" tabindex="0" aria-pressed="' + F.flipped + '" aria-label="' + (F.flipped ? '뜻 접기' : '탭해서 뜻 보기') + '">' +
      '<span class="flip__no">' + w.v + '권 · DAY ' + pad2(w.d) + ' · ' + pad2(w.n) + '번</span>' +
      '<button type="button" class="spk flip__spk" data-say="' + w.key + '" aria-label="' + esc(w.w) + ' 발음 듣기">' + SPK + '</button>' +
      '<span class="flip__front">' +
        '<span class="flip__w">' + esc(w.w) + '</span>' +
        '<span class="flip__phon">' + phonHTML(w) + '</span>' +
        '<span class="flip__hint">탭해서 뜻 보기</span>' +
      '</span>' +
      '<span class="flip__back">' +
        '<span class="flip__wb">' + esc(w.w) + '</span>' +
        '<span class="flip__phon">' + phonHTML(w) + '</span>' +
        '<span class="flip__mean">' + meanHTML(w) + '</span>' +
        '<span class="flip__def">' + defHTML(w) + '</span>' +
        '<span class="flip__ex"><span class="ex-en">' + esc(ex[0]) + '</span><span class="ex-ko">' + esc(ex[1]) + '</span></span>' +
      '</span>' +
    '</div>' +
    '<div class="fcacts">' +
      '<button type="button" class="fcn" id="fcNo">몰라요</button>' +
      '<button type="button" class="fcy" id="fcYes">알아요</button>' +
    '</div>' +
    '<p class="fctip">카드를 탭하면 뜻이 보입니다. <b>몰라요</b>를 누른 단어는 몰라요 모음에 자동으로 모여요.</p>';
  }
  function flashDoneHTML() {
    var F = U.flash;
    return '<div class="result">' +
      '<p class="result__eyebrow">암기 카드 완료 · ' + (F.round === 'unknown' ? '몰라요 모음' : scopeLabel()) + '</p>' +
      '<p class="result__big">' + F.list.length + '<span>장</span></p>' +
      '<p class="result__sub">알아요 <b>' + F.yes + '</b> · 몰라요 <b>' + F.no.length + '</b></p>' +
      '<div class="result__acts">' +
        (F.no.length ? '<button type="button" class="btn btn--pri" id="fcAgainNo">몰라요만 다시 보기 (' + F.no.length + ')</button>' : '') +
        '<button type="button" class="btn" id="fcRestart">처음부터 다시</button>' +
        '<button type="button" class="btn" id="fcToQuiz">객관식 퀴즈로 →</button>' +
      '</div>' +
    '</div>';
  }
  function unknownPanelHTML() {
    var list = unknownWords();
    var v = route.v;
    var body;
    if (list.length) {
      body = '<ul class="unklist">' + list.map(function (w) {
        return '<li>' +
          '<a href="' + pageURL(w.v, +w.pc, { tab: 'card', scope: 'page' }) + '" data-p="' + w.v + '-' + w.pc + '" data-m="card">' +
            '<span class="unk__meta">DAY ' + pad2(w.d) + ' · ' + pad2(w.n) + '번 · 책 p.' + w.page + '</span>' +
            '<b>' + esc(w.w) + '</b>' +
            '<span class="unk__m">' + meanHTML(w) + '</span>' +
          '</a>' +
          '<button type="button" class="spk spk--sm" data-say="' + w.key + '" aria-label="' + esc(w.w) + ' 발음 듣기">' + SPK + '</button>' +
        '</li>';
      }).join('') + '</ul>' +
      '<div class="result__acts"><button type="button" class="btn btn--pri" id="unkReview">몰라요만 카드로 다시 보기 (' + list.length + ')</button></div>';
    } else {
      body = '<p class="unk__empty">아직 몰라요로 체크한 단어가 없습니다.<br>암기 카드에서 <b>몰라요</b>를 누르면 여기에 자동으로 모입니다.</p>';
    }
    return '<div class="unk">' +
      '<div class="unk__head"><h3>몰라요 모음</h3><button type="button" class="linkbtn" id="unkClose">닫기</button></div>' +
      '<p class="unk__sub">' + v + '권 ' + LEVELS[v] + '에서 모르는 단어 <b>' + list.length + '</b>개</p>' +
      body +
    '</div>';
  }

  function bindCard() {
    bindScope();
    var F = U.flash;
    var unkBtn = $('#unkBtn');
    if (unkBtn) unkBtn.addEventListener('click', function () { U.unknownOpen = !U.unknownOpen; renderPanel(); });
    var unkClose = $('#unkClose');
    if (unkClose) unkClose.addEventListener('click', function () { U.unknownOpen = false; renderPanel(); });
    var unkReview = $('#unkReview');
    if (unkReview) unkReview.addEventListener('click', function () {
      initFlash(U.scope, unknownWords().map(function (w) { return w.key; }), 'unknown');
      U.unknownOpen = false; renderPanel();
    });

    var flip = $('#flip');
    if (flip) {
      var w = F.list[F.idx];
      var doFlip = function () {
        F.flipped = !F.flipped;
        flip.classList.toggle('is-flip', F.flipped);
        flip.setAttribute('aria-pressed', String(F.flipped));
        flip.setAttribute('aria-label', F.flipped ? '뜻 접기' : '탭해서 뜻 보기');
        if (F.flipped) speakWord(w);
      };
      flip.addEventListener('click', doFlip);
      flip.addEventListener('keydown', function (e) {
        if (e.target !== flip) return;
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); doFlip(); }
      });
    }
    var no = $('#fcNo'), yes = $('#fcYes');
    if (no) no.addEventListener('click', function () { markFlash(false); });
    if (yes) yes.addEventListener('click', function () { markFlash(true); });

    var again = $('#fcAgainNo');
    if (again) again.addEventListener('click', function () { initFlash(U.flash.scope, U.flash.no.slice(), 'unknown'); renderPanel(); });
    var restart = $('#fcRestart');
    if (restart) restart.addEventListener('click', function () { initFlash(U.scope); renderPanel(); });
    var toQuiz = $('#fcToQuiz');
    if (toQuiz) toQuiz.addEventListener('click', function () { switchTab('quiz'); });
  }
  function markFlash(yes) {
    var F = U.flash;
    if (!F || F.done) return;
    var w = F.list[F.idx];
    S.known[w.key] = yes ? 1 : 0; save();
    if (yes) F.yes++; else F.no.push(w.key);
    F.idx++; F.flipped = false;
    if (F.idx >= F.list.length) F.done = true;
    renderPanel();
  }

  /* ---------------- 3) 객관식 퀴즈 ---------------- */
  function makeChoices(w) {
    var correct = meanText(w);
    var pos = w.m[0] ? w.m[0][0] : '';
    var pool = V ? WORDS.filter(function (x) { return x.key !== w.key && meanText(x) !== correct; }) : [];
    var same = pool.filter(function (x) { return (x.m[0] ? x.m[0][0] : '') === pos; });
    var used = {}; used[correct] = 1;
    var out = [];
    var src = shuffle(same).concat(shuffle(pool));
    for (var i = 0; i < src.length && out.length < 3; i++) {
      var mt = meanText(src[i]);
      if (used[mt]) continue;
      used[mt] = 1; out.push(src[i]);
    }
    return shuffle([w].concat(out));
  }
  function bestHTML(kind) {
    var b = S.best[kind][scopeKey(U.scope)];
    if (!b || !b.total) return '';
    return '<p class="intro__best">최고 기록 <b>' + b.ok + '/' + b.total + '</b> · ' + Math.round(b.ok / b.total * 100) + '점</p>';
  }
  function tabQuizHTML() {
    var Q = U.quiz;
    var body;
    if (!Q || Q.scope !== U.scope || Q.phase === 'intro') {
      body = '<div class="intro">' +
        '<p class="eyebrow">객관식 퀴즈 · 리콜</p>' +
        '<h2>단어를 보고 알맞은 뜻을 고르세요</h2>' +
        '<p class="intro__meta">' + scopeLabel() + ' · 4지선다 · ' + (U.scope === 'day' ? 40 : 10) + '문항</p>' +
        bestHTML('quiz') +
        '<button type="button" class="btn btn--pri btn--lg" id="qStart">퀴즈 시작</button>' +
      '</div>';
    } else if (Q.phase === 'run') {
      body = quizRunHTML(Q);
    } else {
      body = quizEndHTML(Q);
    }
    return scopeHTML() + body;
  }
  function quizRunHTML(Q) {
    var w = Q.list[Q.idx], ch = Q.choices;
    var answered = !!Q.answered;
    var picked = Q.picked;
    var right = answered && picked >= 0 && ch[picked].key === w.key;
    var opts = ch.map(function (c, i) {
      var cls = 'opt';
      if (answered) {
        if (c.key === w.key) cls += ' o';
        if (picked === i && !right) cls += ' x';
      }
      return '<button type="button" class="' + cls + '" data-i="' + i + '"' + (answered ? ' disabled' : '') + '>' + meanOptionHTML(c) + '</button>';
    }).join('');
    return '<div class="qhead"><span class="qcount">Q ' + (Q.idx + 1) + ' / ' + Q.list.length + '</span><span class="qok">맞힘 ' + Q.ok + '</span></div>' +
      '<div class="prog"><i style="width:' + Math.round(Q.idx / Q.list.length * 100) + '%"></i></div>' +
      '<div class="qcard">' +
        '<p class="qno">' + w.v + '권 · DAY ' + pad2(w.d) + ' · ' + pad2(w.n) + '번</p>' +
        '<h2 class="qword">' + esc(w.w) + '</h2>' +
        '<p class="qphon">' + phonHTML(w) + '</p>' +
        '<button type="button" class="spk spk--lg" data-say="' + w.key + '" aria-label="' + esc(w.w) + ' 발음 듣기">' + SPK + '</button>' +
      '</div>' +
      '<div class="opts" id="opts">' + opts + '</div>' +
      '<p class="qfeed" id="qfeed" role="status">' + (answered ? (Q.feedHTML || '') : '') + '</p>' +
      '<button type="button" class="btn btn--pri" id="qNext"' + (answered ? '' : ' hidden') + '>다음 문제 →</button>';
  }
  function quizEndHTML(Q) {
    var total = Q.list.length, pct = Math.round(Q.ok / total * 100);
    var miss = Q.wrong.length
      ? '<p class="result__sub">틀린 단어 <b>' + Q.wrong.length + '</b>개</p><ol class="misslist">' + Q.wrong.map(function (k) {
          var w = MAP[k];
          return '<li><div><b>' + esc(w.w) + '</b><span>' + meanOptionHTML(w) + '</span></div>' +
            '<button type="button" class="spk spk--sm" data-say="' + w.key + '" aria-label="' + esc(w.w) + ' 발음 듣기">' + SPK + '</button></li>';
        }).join('') + '</ol>'
      : '<p class="result__sub">모두 맞혔습니다!</p>';
    return '<div class="result">' +
      '<p class="result__eyebrow">객관식 퀴즈 결과 · ' + (Q.retry ? '틀린 단어 다시 풀기' : scopeLabel()) + '</p>' +
      '<p class="score"><b>' + Q.ok + '</b><span>/ ' + total + ' · ' + pct + '점</span></p>' +
      miss +
      '<div class="result__acts">' +
        (Q.wrong.length ? '<button type="button" class="btn btn--pri" id="qRetry">틀린 단어 다시 풀기 (' + Q.wrong.length + ')</button>' : '') +
        '<div class="result__btnrow"><button type="button" class="btn" id="qRestart">다시 풀기</button><button type="button" class="btn" id="qToSpell">철자 테스트 →</button></div>' +
      '</div>' +
    '</div>';
  }
  function startQuiz(keys) {
    var list = keys ? keys.map(function (k) { return MAP[k]; }).filter(Boolean) : scopeWords(U.scope).slice();
    var Q = { scope: U.scope, phase: 'run', list: list, idx: 0, ok: 0, wrong: [], answered: false, picked: -1, feedHTML: '', retry: !!keys, choices: null };
    Q.choices = makeChoices(list[0]);
    U.quiz = Q;
    renderPanel();
  }
  function bindQuiz() {
    bindScope();
    var st = $('#qStart'); if (st) st.addEventListener('click', function () { startQuiz(); });
    var Q = U.quiz;
    if (Q && Q.phase === 'run') {
      $$('#opts .opt', app).forEach(function (b) {
        b.addEventListener('click', function () { answerQuiz(+b.dataset.i); });
      });
      var nx = $('#qNext'); if (nx) nx.addEventListener('click', quizNext);
    }
    var rt = $('#qRetry'); if (rt) rt.addEventListener('click', function () { startQuiz(U.quiz.wrong.slice()); });
    var rs = $('#qRestart'); if (rs) rs.addEventListener('click', function () { startQuiz(); });
    var ts = $('#qToSpell'); if (ts) ts.addEventListener('click', function () { switchTab('spell'); });
  }
  function answerQuiz(i) {
    var Q = U.quiz;
    if (!Q || Q.phase !== 'run' || Q.answered) return;
    var w = Q.list[Q.idx], ch = Q.choices;
    if (!ch[i]) return;
    Q.answered = true;
    Q.picked = i;
    var right = ch[i].key === w.key;
    if (right) {
      Q.ok++;
      Q.feedHTML = '<span class="good">정답!</span>';
    } else {
      Q.wrong.push(w.key);
      Q.feedHTML = '<span class="bad">오답</span> · 정답은 <b>' + esc(w.w) + '</b> — ' + meanOptionHTML(w);
    }
    renderPanel();
    if (right) {
      setTimeout(function () { if (U.quiz === Q && Q.answered && U.tab === 'quiz') quizNext(); }, 650);
    } else {
      var nx = $('#qNext');
      if (nx) { try { nx.focus({ preventScroll: true }); nx.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
    }
  }
  function quizNext() {
    var Q = U.quiz;
    if (!Q || Q.phase !== 'run' || !Q.answered) return;
    Q.idx++; Q.answered = false; Q.picked = -1; Q.feedHTML = '';
    if (Q.idx >= Q.list.length) { finishQuiz(); return; }
    Q.choices = makeChoices(Q.list[Q.idx]);
    renderPanel();
    window.scrollTo(0, 0);
  }
  function finishQuiz() {
    var Q = U.quiz;
    Q.phase = 'end';
    var sk = scopeKey(Q.scope);
    if (!Q.retry) {
      var b = S.best.quiz[sk];
      if (!b || Q.ok >= b.ok) S.best.quiz[sk] = { ok: Q.ok, total: Q.list.length, at: Date.now() };
    }
    S.wrong.quiz[sk] = Q.wrong.slice();
    save();
    renderPanel();
  }

  /* ---------------- 4) 철자 테스트 ---------------- */
  function hintText(word, reveal) {
    if (reveal) return word;
    return Array.from(word).map(function (ch, i) {
      if (/[A-Za-z]/.test(ch)) return i === 0 ? ch : '_';
      return ch;
    }).join(' ');
  }
  function normEn(s) {
    return String(s).trim().toLowerCase().replace(/[\u2019`]/g, "'").replace(/\s+/g, ' ');
  }
  function tabSpellHTML() {
    var P = U.spell;
    var body;
    if (!P || P.scope !== U.scope || P.phase === 'intro') {
      body = '<div class="intro">' +
        '<p class="eyebrow">철자 테스트 · 스펠</p>' +
        '<h2>뜻과 첫 글자를 보고 영어 단어를 쓰세요</h2>' +
        '<p class="intro__meta">' + scopeLabel() + ' · ' + (U.scope === 'day' ? 40 : 10) + '문항 · 직접 입력 채점</p>' +
        bestHTML('spell') +
        '<button type="button" class="btn btn--pri btn--lg" id="spStart">철자 테스트 시작</button>' +
      '</div>';
    } else if (P.phase === 'run') {
      body = spellRunHTML(P);
    } else {
      body = spellEndHTML(P);
    }
    return scopeHTML() + body;
  }
  function spellRunHTML(P) {
    var w = P.list[P.idx];
    var answered = !!P.answered;
    return '<div class="qhead"><span class="qcount">Q ' + (P.idx + 1) + ' / ' + P.list.length + '</span><span class="qok">맞힘 ' + P.ok + '</span></div>' +
      '<div class="prog"><i style="width:' + Math.round(P.idx / P.list.length * 100) + '%"></i></div>' +
      '<div class="qcard">' +
        '<p class="qno">' + w.v + '권 · DAY ' + pad2(w.d) + ' · ' + pad2(w.n) + '번</p>' +
        '<p class="qmean">' + meanOptionHTML(w) + '</p>' +
        '<p class="qdef">' + defHTML(w) + '</p>' +
        '<p class="hint' + (answered && P.revealed ? ' is-reveal' : '') + '" id="spHint" aria-label="첫 글자 힌트">' + esc(hintText(w.w, answered && P.revealed)) + '</p>' +
        '<button type="button" class="spk spk--lg" data-say="' + w.key + '" aria-label="' + esc(w.w) + ' 발음 듣기">' + SPK + '</button>' +
      '</div>' +
      '<form id="spForm" class="spform" novalidate>' +
        '<input id="spIn" class="spin" type="text" inputmode="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="영어 철자를 입력하세요" aria-label="영어 철자 입력" enterkeyhint="done"' + (answered ? ' disabled value="' + esc(w.w) + '"' : '') + '>' +
        '<button type="submit" class="btn btn--pri" id="spGo"' + (answered ? ' disabled' : '') + '>확인</button>' +
      '</form>' +
      (answered ? '' : '<button type="button" class="linkbtn" id="spGiveup">모르겠어요 · 정답 보기</button>') +
      '<p class="qfeed" id="sfeed" role="status">' + (answered ? (P.feed || '') : '') + '</p>' +
      '<button type="button" class="btn btn--pri" id="sNext"' + (answered ? '' : ' hidden') + '>다음 문제 →</button>';
  }
  function spellEndHTML(P) {
    var total = P.list.length, pct = Math.round(P.ok / total * 100);
    var miss = P.wrong.length
      ? '<p class="result__sub">틀린 단어 <b>' + P.wrong.length + '</b>개</p><ol class="misslist">' + P.wrong.map(function (k) {
          var w = MAP[k];
          return '<li><div><b>' + esc(w.w) + '</b><span>' + meanOptionHTML(w) + '</span></div>' +
            '<button type="button" class="spk spk--sm" data-say="' + w.key + '" aria-label="' + esc(w.w) + ' 발음 듣기">' + SPK + '</button></li>';
        }).join('') + '</ol>'
      : '<p class="result__sub">모두 맞혔습니다!</p>';
    return '<div class="result">' +
      '<p class="result__eyebrow">철자 테스트 결과 · ' + (P.retry ? '틀린 단어 다시 풀기' : scopeLabel()) + '</p>' +
      '<p class="score"><b>' + P.ok + '</b><span>/ ' + total + ' · ' + pct + '점</span></p>' +
      miss +
      '<div class="result__acts">' +
        (P.wrong.length ? '<button type="button" class="btn btn--pri" id="spRetry">틀린 단어만 다시 풀기 (' + P.wrong.length + ')</button>' : '') +
        '<div class="result__btnrow"><button type="button" class="btn" id="spRestart">다시 풀기</button><button type="button" class="btn" id="spToQuiz">객관식 퀴즈 →</button></div>' +
      '</div>' +
    '</div>';
  }
  function startSpell(keys) {
    var list = keys ? keys.map(function (k) { return MAP[k]; }).filter(Boolean) : scopeWords(U.scope).slice();
    var P = { scope: U.scope, phase: 'run', list: list, idx: 0, ok: 0, wrong: [], answered: false, revealed: false, feed: '', retry: !!keys };
    U.spell = P;
    renderPanel();
    var inp = $('#spIn');
    if (inp) { try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); } }
  }
  function bindSpell() {
    bindScope();
    var st = $('#spStart'); if (st) st.addEventListener('click', function () { startSpell(); });
    var P = U.spell;
    if (P && P.phase === 'run') {
      var form = $('#spForm'), input = $('#spIn'), give = $('#spGiveup'), nx = $('#sNext');
      if (form) form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (P.answered) return;
        var val = input.value.trim();
        if (!val) { input.focus(); return; }
        gradeSpell(val, false);
      });
      if (give) give.addEventListener('click', function () { if (!P.answered) gradeSpell('', true); });
      if (nx) nx.addEventListener('click', nextSpell);
    }
    var rt = $('#spRetry'); if (rt) rt.addEventListener('click', function () { startSpell(U.spell.wrong.slice()); });
    var rs = $('#spRestart'); if (rs) rs.addEventListener('click', function () { startSpell(); });
    var tq = $('#spToQuiz'); if (tq) tq.addEventListener('click', function () { switchTab('quiz'); });
  }
  function gradeSpell(val, giveup) {
    var P = U.spell;
    if (!P || P.phase !== 'run' || P.answered) return;
    var w = P.list[P.idx];
    var ok = !giveup && normEn(val) === normEn(w.w);
    P.answered = true;
    P.revealed = !ok;
    if (ok) {
      P.ok++;
      P.feed = '<span class="good">정답!</span> <b>' + esc(w.w) + '</b>';
    } else {
      P.wrong.push(w.key);
      P.feed = (giveup ? '' : '<span class="bad">틀렸어요.</span> ') + '정답은 <b>' + esc(w.w) + '</b>';
    }
    renderPanel();
    if (ok) {
      setTimeout(function () { if (U.spell === P && P.answered && U.tab === 'spell') nextSpell(); }, 750);
    } else {
      var nx = $('#sNext');
      if (nx) { try { nx.focus({ preventScroll: true }); nx.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
      speakWord(w);
    }
  }
  function nextSpell() {
    var P = U.spell;
    if (!P || P.phase !== 'run' || !P.answered) return;
    P.idx++; P.answered = false; P.revealed = false; P.feed = '';
    if (P.idx >= P.list.length) { finishSpell(); return; }
    renderPanel();
    window.scrollTo(0, 0);
    var inp = $('#spIn');
    if (inp) { try { inp.focus({ preventScroll: true }); } catch (e) {} }
  }
  function finishSpell() {
    var P = U.spell;
    P.phase = 'end';
    var sk = scopeKey(P.scope);
    if (!P.retry) {
      var b = S.best.spell[sk];
      if (!b || P.ok >= b.ok) S.best.spell[sk] = { ok: P.ok, total: P.list.length, at: Date.now() };
    }
    S.wrong.spell[sk] = P.wrong.slice();
    save();
    renderPanel();
  }

  /* ---------------- 전역 클릭 위임 ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    // 발음 버튼 (카드 뒤집기 등 상위 클릭에 전파되지 않도록 캡처 단계에서 처리)
    var sp = t.closest('[data-say]');
    if (sp) {
      e.preventDefault(); e.stopPropagation();
      var w = MAP && MAP[sp.dataset.say];
      if (w) {
        speakWord(w);
        sp.classList.add('is-speaking');
        setTimeout(function () { sp.classList.remove('is-speaking'); }, 800);
      }
      return;
    }
  }, true);

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.button !== undefined && e.button !== 0)) return;

    var a = t.closest('a[data-p]');
    if (a) {
      e.preventDefault();
      var parts = a.dataset.p.split('-');
      var v = +parts[0], pc = +parts[1];
      var m = a.dataset.m;
      if (m && TABS.indexOf(m) >= 0) U.tab = m;
      navPage(v, pc, { tab: U.tab, scope: U.scope });
      return;
    }
    var h = t.closest('a[data-home]');
    if (h) { e.preventDefault(); navHome(); return; }
  });

  /* ---------------- 시작 ---------------- */
  var U = { tab: 'list', scope: 'page', hide: false, flash: null, quiz: null, spell: null, unknownOpen: false, pageKey: null };

  function render() {
    var token = ++renderToken;
    stopPlayAll();
    route = parseRoute();
    if (route.view === 'home') { renderHome(); return; }
    U.tab = route.tab; U.scope = route.scope;
    var pk = route.v + '-' + route.pc;
    if (U.pageKey !== pk) { U.pageKey = pk; U.flash = null; U.quiz = null; U.spell = null; U.unknownOpen = false; }

    if (!(window.VOCA && window.VOCA[route.v])) {
      app.innerHTML = '<p class="noscript" style="text-align:center">단어를 불러오는 중…</p>';
    }
    loadVolume(route.v).then(function () {
      if (token !== renderToken) return;
      setPage(route.v, route.pc);
      S.last = { v: route.v, pc: route.pc, tab: U.tab }; save();
      renderPage();
      window.scrollTo(0, 0);
    }).catch(function () {
      if (token !== renderToken) return;
      app.innerHTML = '<div class="intro"><h2>단어 데이터를 불러오지 못했습니다</h2><p class="intro__meta">인터넷 연결을 확인한 뒤 다시 시도해 주세요.</p><button type="button" class="btn btn--pri" onclick="location.reload()">다시 시도</button></div>';
    });
  }

  render();
})();
