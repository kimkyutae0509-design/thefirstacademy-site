/* =========================================================
   THE FIRST 통합 학습관 — learn.js
   학생 5단계 마스터리 루프(영상→단어→워크북→테스트→오답노트)
   + 원장님 콘솔(대시보드·출제·학부모 리포트·학생/반 관리/백업)
   바닐라 JS · 외부 라이브러리 0 · alert/confirm/prompt 0
   ========================================================= */
(function () {
  'use strict';

  var CAT = window.LEARN_CATALOG;
  var H = CAT.helpers;
  var DB_KEY = 'thefirst_learn_db_v1';
  var THEME_KEY = 'thefirst_learn_theme';
  var SESS_KEY = 'thefirst_learn_session';

  /* ---------------------------------------------------------
     유틸
  --------------------------------------------------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayISO() { return isoDate(new Date()); }
  function parseISO(s) { return new Date(s + 'T00:00:00'); }
  function addDaysISO(s, n) { var d = parseISO(s); d.setDate(d.getDate() + n); return isoDate(d); }
  var WEEK_KO = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtDate(s, withDow) {
    if (!s) return '-';
    var d = parseISO(s);
    var out = (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    if (withDow) out += ' (' + WEEK_KO[d.getDay()] + ')';
    return out;
  }
  function fmtDateTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    return (d.getMonth() + 1) + '.' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function dayDiff(fromISO, toISOstr) {
    return Math.round((parseISO(toISOstr) - parseISO(fromISO)) / 86400000);
  }
  function normEn(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u2019\u2018`]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[.!?]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function normKo(s) { return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase(); }
  function includesAny(text, list) {
    var t = String(text || '').toLowerCase();
    for (var i = 0; i < list.length; i++) if (t.indexOf(String(list[i]).toLowerCase()) >= 0) return true;
    return false;
  }
  function uid(pre) { return pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function splitWords(s) { return normEn(s).split(' ').filter(Boolean); }

  /* ---------------------------------------------------------
     상태
  --------------------------------------------------------- */
  var db = null;
  var session = { role: null, studentId: null };
  var ui = {
    loginTab: 'student',
    studentTab: 'home',
    teacherTab: 'dashboard',
    activeAssignmentId: null,
    wbTab: 'reading',
    wbFor: null,
    cardsFor: null,
    cards: { vol: 1, day: 1, idx: 0, flipped: false, showList: false },
    quiz: null,
    quizTimerId: null,
    wrongQuiz: null,
    reveal: {},
    videoSeen: {},
    notesFilter: null,
    as: { series: 'reading', vol: 1, day: 1, book: 'B1', unit: 1, selected: {}, due: null, cutoff: null, note: '' },
    reportStudentId: null,
    previewAssign: null,
    lastStudent: null
  };
  var modalConfirmFn = null;
  var toastTimer = null;
  var ttsToken = 0;
  var tts = { voices: [] };

  /* ---------------------------------------------------------
     시드 데이터
  --------------------------------------------------------- */
  function seedDb() {
    var today = todayISO();
    var classes = [
      { id: 'c1', name: '초등 IOTA' },
      { id: 'c2', name: '초등 BETA' },
      { id: 'c3', name: '예비중1 토요일반' },
      { id: 'c4', name: '중등 GW-6' },
      { id: 'c5', name: '고등 내신' }
    ];
    var students = [
      { id: 's1', name: '김서연', grade: '초6', cls: '초등 IOTA', pin: '1234', parent: '김서연 학부모', levelVol: 1, joinedAt: addDaysISO(today, -42) },
      { id: 's2', name: '박지훈', grade: '초5', cls: '초등 BETA', pin: '1234', parent: '박지훈 학부모', levelVol: 1, joinedAt: addDaysISO(today, -35) },
      { id: 's3', name: '이하은', grade: '초6', cls: '예비중1 토요일반', pin: '1234', parent: '이하은 학부모', levelVol: 2, joinedAt: addDaysISO(today, -28) },
      { id: 's4', name: '윤정혁', grade: '중2', cls: '중등 GW-6', pin: '1234', parent: '윤정혁 학부모', levelVol: 3, joinedAt: addDaysISO(today, -50) },
      { id: 's5', name: '최민재', grade: '중3', cls: '중등 GW-6', pin: '1234', parent: '최민재 학부모', levelVol: 3, joinedAt: addDaysISO(today, -61) },
      { id: 's6', name: '정우진', grade: '고1', cls: '고등 내신', pin: '1234', parent: '정우진 학부모', levelVol: 5, joinedAt: addDaysISO(today, -47) }
    ];

    var assignments = [];
    var seq = 0;
    function A(studentId, unitKey, dueOffset, extra) {
      seq++;
      var a = {
        id: 'a' + seq, studentId: studentId, series: unitKey.split(':')[0], unitKey: unitKey,
        title: H.unitTitle(unitKey), due: addDaysISO(today, dueOffset), cutoff: 60,
        note: (extra && extra.note) || '', createdAt: Date.now() - (12 - seq) * 3600000
      };
      assignments.push(a);
      return a;
    }

    var a1 = A('s1', 'reading:u01', 1);
    var a2 = A('s2', 'reading:u01', 1);
    var a3 = A('s3', 'reading:u01', 0);
    var a4 = A('s1', 'voca:1:1', 2);
    var a5 = A('s2', 'voca:1:1', 2);
    var a6 = A('s3', 'voca:2:1', 2);
    var a7 = A('s4', 'voca:3:1', 2);
    var a8 = A('s5', 'voca:3:1', 2);
    var a9 = A('s4', 'writing:b1u01', 2);
    var a10 = A('s5', 'writing:b1u01', 1);
    var a11 = A('s6', 'listening:u01', 2);
    var a12 = A('s6', 'voca:5:1', 1);
    var a13 = A('s5', 'idioms:p1', 3);
    var a14 = A('s4', 'listening:u01', 1);
    var a15 = A('s3', 'writing:b1u01', 3);
    var a16 = A('s6', 'grammar:HIGH:01', 3);
    var a17 = A('s1', 'listening:u01', 2);

    function sub(a, o) {
      o = o || {};
      var p = {
        id: a.studentId + '__' + a.id, studentId: a.studentId, assignmentId: a.id,
        video: !!o.video, cards: {}, workbook: !!o.workbook, quiz: null,
        retestLocked: !!o.lock, notesCleared: false, updatedAt: Date.now() - 3600000
      };
      if (o.cards) {
        for (var i = 0; i < o.cards.n; i++) p.cards[o.cards.key + ':' + i] = (i % 4 === 0) ? 'unsure' : 'know';
      }
      if (o.score != null) p.quiz = { score: o.score, passed: o.score >= a.cutoff, attempts: 1, at: Date.now() - 5400000 };
      db.submissions.push(p);
      return p;
    }

    var dbRef = {
      meta: { version: 1, updatedAt: Date.now() },
      classes: classes, students: students, assignments: assignments,
      submissions: [], wrongNotes: [], streakLogs: [],
      drafts: {}, videoWatch: {}, settings: { teacherPin: '0870', cutoff: 60 }
    };

    // 임시로 db에 연결해 sub()가 push할 수 있게
    var prev = db; db = dbRef;

    sub(a1, { video: true, cards: { key: 'v1:d1', n: 40 }, workbook: true, score: 100 });
    sub(a2, { video: true, cards: { key: 'v1:d1', n: 24 }, workbook: false });
    sub(a3, { video: true, cards: { key: 'v1:d1', n: 40 }, workbook: true, score: 40, lock: true });
    sub(a4, { video: true, cards: { key: 'v1:d1', n: 40 }, workbook: true, score: 90 });
    sub(a5, { video: true, cards: { key: 'v1:d1', n: 40 }, workbook: true, score: 80 });
    sub(a7, { video: true, cards: { key: 'v3:d1', n: 40 }, workbook: true, score: 70 });
    sub(a8, { video: true, cards: { key: 'v3:d1', n: 40 }, workbook: true, score: 90 });
    sub(a9, { video: true, cards: { key: 'v3:d1', n: 22 } });
    sub(a10, { video: true, cards: { key: 'v3:d1', n: 40 }, workbook: true, score: 85 });
    sub(a11, { video: true, cards: { key: 'v5:d1', n: 8 }, workbook: true, score: 80 });
    sub(a12, { video: true, cards: { key: 'v5:d1', n: 40 }, workbook: true, score: 50, lock: true });
    sub(a13, { video: true, cards: { key: 'v3:d1', n: 40 }, workbook: true, score: 100 });
    sub(a16, { video: true, cards: { key: 'v5:d1', n: 4 } });

    function note(studentId, assignmentId, prompt, options, answer, chosen, explain) {
      var a = assignments.filter(function (x) { return x.id === assignmentId; })[0];
      dbRef.wrongNotes.push({
        id: uid('w'), studentId: studentId, assignmentId: assignmentId, unitTitle: a.title,
        qType: 'choice', prompt: prompt, options: options, answer: answer, chosen: chosen,
        explain: explain, createdAt: Date.now() - 5400000, mastered: false
      });
    }
    note('s3', a3.id, '“instead”의 알맞은 뜻은?', ['대신에', '조각', '이웃', '도착하다'], '대신에', '조각', 'instead = 대신에. Instead, she breaks it into tiny pieces.');
    note('s3', a3.id, '“neighbor”의 알맞은 뜻은?', ['먹이를 주다', '이웃', '걱정하다', '가져오다'], '이웃', '먹이를 주다', 'neighbor = 이웃. a friendly neighbor.');
    note('s3', a3.id, '“arrive”의 알맞은 뜻은?', ['도착하다', '마른', '조각', '대신에'], '도착하다', '마른', 'arrive = 도착하다. arrived at the pond.');
    note('s6', a12.id, '“brutal”의 알맞은 뜻은?', ['잔인한, 혹독한', '담화, 논의', '장벽, 장애물', '공식, 처방'], '잔인한, 혹독한', '담화, 논의', 'brutal = 잔인한, 혹독한 — extremely cruel or harsh.');
    note('s6', a12.id, '“reveal”의 알맞은 뜻은?', ['드러내다, 밝히다', '추정하다', '감옥', '맡다'], '드러내다, 밝히다', '추정하다', 'reveal = 드러내다, 밝히다 — to show or tell something that was hidden.');

    // 연속 학습 로그 (오늘 포함 최근 N일)
    var plans = [['s1', 12, 46], ['s2', 5, 34], ['s3', 2, 28], ['s4', 7, 40], ['s5', 15, 52], ['s6', 9, 38]];
    plans.forEach(function (pl) {
      for (var i = 0; i < pl[1]; i++) {
        var d = addDaysISO(today, -i);
        dbRef.streakLogs.push({ id: pl[0] + '__' + d, studentId: pl[0], date: d, xp: pl[2] + (i % 3) * 4 });
      }
    });

    db = prev;
    return dbRef;
  }

  /* ---------------------------------------------------------
     저장 · 동기화
  --------------------------------------------------------- */
  var syncTimer = null, syncing = false;

  function cloudSnapshot() {
    return {
      classes: db.classes, students: db.students, assignments: db.assignments,
      submissions: db.submissions, wrong_notes: db.wrongNotes, streak_logs: db.streakLogs
    };
  }
  function scheduleCloudSync() {
    if (!window.LearnSync || !window.LearnSync.isCloud()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      if (syncing) { scheduleCloudSync(); return; }
      syncing = true;
      window.LearnSync.pushAll(cloudSnapshot()).then(function () { syncing = false; })
        .catch(function (e) { syncing = false; console.warn('cloud sync failed', e); });
    }, 1200);
  }
  function saveDb(silent) {
    db.meta = db.meta || { version: 1 };
    db.meta.updatedAt = Date.now();
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { if (!silent) toast('저장 공간이 부족해 저장하지 못했습니다.', true); }
    scheduleCloudSync();
  }
  function loadDb() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.students && d.assignments && d.submissions) return normalizeDb(d);
      }
    } catch (e) { console.warn('db load failed', e); }
    var seeded = seedDb();
    try { localStorage.setItem(DB_KEY, JSON.stringify(seeded)); } catch (e) {}
    return seeded;
  }
  function normalizeDb(d) {
    d.classes = d.classes || [];
    d.students = d.students || [];
    d.assignments = d.assignments || [];
    d.submissions = d.submissions || [];
    d.wrongNotes = d.wrongNotes || [];
    d.streakLogs = d.streakLogs || [];
    d.drafts = d.drafts || {};
    d.videoWatch = d.videoWatch || {};
    d.settings = d.settings || {};
    if (!d.settings.teacherPin) d.settings.teacherPin = '0870';
    if (!d.settings.cutoff) d.settings.cutoff = 60;
    d.classes = d.classes.map(function (c) { return typeof c === 'string' ? { id: uid('c'), name: c } : c; });
    return d;
  }
  function resetDemo() {
    db = seedDb();
    saveDb(true);
    ui.activeAssignmentId = null;
    ui.quiz = null; ui.wrongQuiz = null; ui.notesFilter = null;
    ui.as.selected = {}; ui.as.due = null; ui.as.cutoff = null;
    toast('데모 데이터를 처음 상태로 되돌렸습니다.');
    render();
  }

  /* ---------------------------------------------------------
     조회 헬퍼
  --------------------------------------------------------- */
  function getStudent(id) { return db.students.filter(function (s) { return s.id === id; })[0] || null; }
  function currentStudent() { return session.role === 'student' ? getStudent(session.studentId) : null; }
  function getAssignment(id) { return db.assignments.filter(function (a) { return a.id === id; })[0] || null; }
  function studentAssignments(sid) { return db.assignments.filter(function (a) { return a.studentId === sid; }); }
  function activeAssignments(sid) { return db.assignments.filter(function (a) { return a.studentId === sid && !a.supersededBy; }); }
  function getSub(sid, aid, create) {
    var id = sid + '__' + aid;
    var sub = db.submissions.filter(function (x) { return x.id === id; })[0] || null;
    if (!sub && create) {
      sub = { id: id, studentId: sid, assignmentId: aid, video: false, cards: {}, workbook: false, quiz: null, retestLocked: false, notesCleared: false, updatedAt: Date.now() };
      db.submissions.push(sub);
    }
    return sub;
  }
  function cardsDone(p) { return !!(p && p.cards && Object.keys(p.cards).length >= 20); }
  function subPct(p) {
    if (!p) return 0;
    var n = 0;
    if (p.video) n++;
    if (cardsDone(p)) n++;
    if (p.workbook) n++;
    if (p.quiz && p.quiz.passed) n++;
    return Math.round(n / 4 * 100);
  }
  function statusOf(a) {
    if (a.supersededBy) return 'reassigned';
    var p = getSub(a.studentId, a.id, false);
    if (!p) return 'todo';
    if (p.retestLocked) return 'retest';
    if (p.video && cardsDone(p) && p.workbook && p.quiz && p.quiz.passed) return 'done';
    if (p.video || Object.keys(p.cards || {}).length || p.workbook || p.quiz) return 'ing';
    return 'todo';
  }
  var STATUS_KO = { done: '완료', ing: '진행 중', todo: '미시작', retest: '재시험 대기', reassigned: '재출제됨' };
  function unmasteredCount(sid, aid) {
    return db.wrongNotes.filter(function (n) {
      return n.studentId === sid && !n.mastered && (!aid || n.assignmentId === aid);
    }).length;
  }
  function stepStates(a) {
    var p = getSub(a.studentId, a.id, false) || {};
    var q = p.quiz;
    var un = unmasteredCount(a.studentId, a.id);
    return [
      { key: 'video', label: '1지문 1영상', short: '영상', ok: !!p.video, bad: false },
      { key: 'cards', label: '단어 카드', short: '단어', ok: cardsDone(p), bad: false },
      { key: 'workbook', label: '문장별 워크북', short: '워크북', ok: !!p.workbook, bad: false },
      { key: 'quiz', label: '실전 테스트', short: '테스트', ok: !!(q && q.passed), bad: !!p.retestLocked },
      { key: 'notes', label: '오답 노트', short: '오답', ok: !!(q && q.passed && un === 0), bad: !!p.retestLocked }
    ];
  }
  function nextStepOf(a) {
    var p = getSub(a.studentId, a.id, false);
    if (p && p.retestLocked) return 'notes';
    var st = stepStates(a);
    for (var i = 0; i < 4; i++) if (!st[i].ok) return st[i].key;
    if (st[4].bad) return 'notes';
    return 'video';
  }
  function logRow(sid, date) {
    return db.streakLogs.filter(function (l) { return l.studentId === sid && l.date === date; })[0] || null;
  }
  function addXp(sid, amount) {
    var d = todayISO();
    var row = logRow(sid, d);
    if (!row) { row = { id: sid + '__' + d, studentId: sid, date: d, xp: 0 }; db.streakLogs.push(row); }
    row.xp += amount;
  }
  function calcStreak(sid) {
    var dates = {};
    db.streakLogs.forEach(function (l) { if (l.studentId === sid) dates[l.date] = true; });
    if (!Object.keys(dates).length) return 0;
    var cur = todayISO(), streak = 0;
    if (!dates[cur]) cur = addDaysISO(cur, -1);
    while (dates[cur]) { streak++; cur = addDaysISO(cur, -1); }
    return streak;
  }
  function calcXp(sid) {
    return db.streakLogs.reduce(function (sum, l) { return sum + (l.studentId === sid ? (l.xp || 0) : 0); }, 0);
  }
  function weekPct(sid) {
    var list = activeAssignments(sid);
    if (!list.length) return 0;
    var total = list.length * 4, done = 0;
    list.forEach(function (a) {
      var p = getSub(sid, a.id, false); if (!p) return;
      if (p.video) done++;
      if (cardsDone(p)) done++;
      if (p.workbook) done++;
      if (p.quiz && p.quiz.passed) done++;
    });
    return Math.min(100, Math.round(done / total * 100));
  }
  function dueInfo(a) {
    var st = statusOf(a);
    if (st === 'done') return { cls: 'due--done', text: '완료' };
    var d = dayDiff(todayISO(), a.due);
    if (d < 0) return { cls: 'due--over', text: '마감 지남 (D+' + (-d) + ')' };
    if (d === 0) return { cls: 'due--soon', text: '오늘 마감' };
    if (d === 1) return { cls: 'due--soon', text: '내일 마감' };
    return { cls: 'due--ok', text: 'D-' + d };
  }
  function cardSource(a) {
    if (!a) return { vol: 1, day: 1 };
    var p = String(a.unitKey).split(':');
    if (p[0] === 'voca') return { vol: +p[1], day: +p[2] };
    var s = getStudent(a.studentId);
    return { vol: s ? (s.levelVol || 1) : 1, day: 1 };
  }
  function getDraft(sid) {
    if (!db.drafts[sid]) db.drafts[sid] = { reading: {}, writing: {}, listening: {} };
    var d = db.drafts[sid];
    d.reading = d.reading || {}; d.writing = d.writing || {}; d.listening = d.listening || {};
    return d;
  }
  var draftTimer = null;
  function saveDraftSoon() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(function () { saveDb(true); }, 400);
  }

  /* ---------------------------------------------------------
     TTS · 클립보드 · 모달 · 토스트
  --------------------------------------------------------- */
  function refreshVoices() {
    try {
      if ('speechSynthesis' in window) tts.voices = window.speechSynthesis.getVoices() || [];
    } catch (e) { tts.voices = []; }
  }
  function voicesFor(prefix) {
    return tts.voices.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(prefix) === 0; });
  }
  function speechOk() {
    if ('speechSynthesis' in window) return true;
    toast('이 브라우저에서는 음성 재생을 지원하지 않습니다.', true);
    return false;
  }
  function speak(text, o) {
    o = o || {};
    if (!speechOk()) return;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(String(text));
    u.lang = o.lang || 'en-US';
    var vs = voicesFor(u.lang.slice(0, 2).toLowerCase());
    if (vs.length) u.voice = vs[(o.voiceIndex || 0) % vs.length];
    u.rate = o.rate || 1;
    if (o.pitch) u.pitch = o.pitch;
    if (o.onend) u.onend = o.onend;
    window.speechSynthesis.speak(u);
  }
  function stopSpeech() {
    ttsToken++;
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function speakDialog(lines, rate, onDone) {
    if (!speechOk()) return;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    var i = 0, token = ++ttsToken;
    var vs = voicesFor('en');
    function next() {
      if (token !== ttsToken) return;
      if (i >= lines.length) { if (onDone) onDone(); return; }
      var ln = lines[i++];
      var u = new SpeechSynthesisUtterance(ln.text || ln);
      u.lang = 'en-US';
      u.rate = rate || 1;
      if (vs.length) {
        if (ln.who === 'Jun' && vs.length > 1) { u.voice = vs[1]; u.pitch = 0.92; }
        else { u.voice = vs[0]; u.pitch = 1.02; }
      }
      u.onend = function () { setTimeout(next, 200); };
      u.onerror = function () { setTimeout(next, 100); };
      window.speechSynthesis.speak(u);
    }
    next();
  }

  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? (okMsg || '복사되었습니다.') : '복사에 실패했습니다. 직접 선택해 복사해 주세요.', !ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사되었습니다.'); }, fallback);
    } else fallback();
  }

  function toast(msg, bad) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast' + (bad ? ' is-bad' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2800);
  }
  function openModal(title, bodyHtml, footHtml, onConfirm) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHtml;
    $('#modalFoot').innerHTML = footHtml || '<button type="button" class="btn btn--ghost" data-act="modal-close">닫기</button>';
    modalConfirmFn = onConfirm || null;
    $('#modalRoot').hidden = false;
  }
  function closeModal() { $('#modalRoot').hidden = true; modalConfirmFn = null; }
  function confirmModal(title, msg, okLabel, danger, onConfirm) {
    openModal(title, '<p style="font-size:14px;line-height:1.75;color:var(--ink-soft)">' + msg + '</p>',
      '<button type="button" class="btn btn--ghost" data-act="modal-close">취소</button>' +
      '<button type="button" class="btn ' + (danger ? 'btn--danger' : 'btn--orange') + '" data-act="modal-confirm">' + esc(okLabel || '확인') + '</button>',
      onConfirm);
  }

  /* ---------------------------------------------------------
     VOCA 데이터 로더 (../voca/data/volN.js)
  --------------------------------------------------------- */
  var vocaPromises = {};
  function ensureVoca(vol) {
    if (window.VOCA && window.VOCA[vol]) return Promise.resolve(window.VOCA[vol]);
    if (vocaPromises[vol]) return vocaPromises[vol];
    vocaPromises[vol] = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = '../voca/data/vol' + vol + '.js';
      sc.async = true;
      sc.onload = function () {
        if (window.VOCA && window.VOCA[vol]) resolve(window.VOCA[vol]);
        else { delete vocaPromises[vol]; reject(new Error('no data')); }
      };
      sc.onerror = function () { delete vocaPromises[vol]; reject(new Error('load fail')); };
      document.head.appendChild(sc);
    });
    return vocaPromises[vol];
  }
  function vocaWords(vol, day) {
    if (!(window.VOCA && window.VOCA[vol])) return null;
    var start = (day - 1) * 40;
    return window.VOCA[vol].slice(start, start + 40);
  }
  function meaningText(e) {
    return e[4].map(function (m) { return m[1]; }).join(' / ');
  }
  function firstMeaning(e) { return e[4][0][1]; }

  /* ---------------------------------------------------------
     렌더 진입점
  --------------------------------------------------------- */
  function applyTheme() {
    var t = null;
    try { t = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    var b = $('#btnTheme');
    if (b) b.textContent = t === 'dark' ? '라이트' : '다크';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#121110' : '#141414');
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark';
    try { localStorage.setItem(THEME_KEY, cur ? 'light' : 'dark'); } catch (e) {}
    applyTheme();
  }

  function render() {
    stopQuizTimer();
    if (!session.role) { showLogin(); return; }
    if (session.role === 'student' && !currentStudent()) { session = { role: null }; saveSession(); showLogin(); return; }
    showApp();
  }
  function showLogin() {
    $('#topbar').hidden = true;
    $('#screenApp').hidden = true;
    $('#screenLogin').hidden = false;
    renderLogin();
  }
  function showApp() {
    $('#screenLogin').hidden = true;
    $('#topbar').hidden = false;
    $('#screenApp').hidden = false;
    renderTopbar();
    if (session.role === 'student') renderStudentApp();
    else renderTeacherApp();
  }
  function switchLoginTab(tab) {
    ui.loginTab = tab;
    $('#tabStu').classList.toggle('is-on', tab === 'student');
    $('#tabTea').classList.toggle('is-on', tab === 'teacher');
    $('#tabStu').setAttribute('aria-selected', tab === 'student' ? 'true' : 'false');
    $('#tabTea').setAttribute('aria-selected', tab === 'teacher' ? 'true' : 'false');
    $('#loginStuPane').hidden = tab !== 'student';
    $('#loginTeaPane').hidden = tab !== 'teacher';
    ($('#loginErr')).hidden = true;
    ($('#loginTerr')).hidden = true;
  }
  function renderLogin() {
    var box = $('#loginStudents');
    if (box) {
      box.innerHTML = db.students.map(function (s) {
        return '<button type="button" class="pick" data-act="pick-student" data-id="' + s.id + '"><b>' + esc(s.name) + '</b><span>' + esc(s.cls) + ' · ' + esc(s.grade) + '</span></button>';
      }).join('') || '<p class="muted">등록된 재원생이 없습니다.</p>';
    }
    var dl = $('#loginNames');
    if (dl) dl.innerHTML = db.students.map(function (s) { return '<option value="' + esc(s.name) + '"></option>'; }).join('');
    switchLoginTab(ui.loginTab);
  }

  /* ---------------------------------------------------------
     상단 바 · 세션
  --------------------------------------------------------- */
  function renderTopbar() {
    var who = $('#whoChip'), role = $('#btnRole'), pick = $('#previewPick'), sel = $('#previewStudent');
    if (session.role === 'student') {
      var s = currentStudent();
      who.textContent = s.name + ' · ' + s.cls;
      role.textContent = '원장님 화면';
      role.className = 'tbtn tbtn--accent';
      pick.hidden = true;
    } else {
      who.textContent = '원장님 콘솔';
      role.textContent = '학생 화면 보기';
      role.className = 'tbtn tbtn--accent';
      pick.hidden = false;
      sel.innerHTML = db.students.map(function (s) {
        return '<option value="' + s.id + '">' + esc(s.name) + ' · ' + esc(s.cls) + '</option>';
      }).join('');
      if (ui.lastStudent && getStudent(ui.lastStudent)) sel.value = ui.lastStudent;
    }
  }

  function loginStudent(id) {
    var s = getStudent(id);
    if (!s) { setLoginErr('등록된 재원생을 찾을 수 없습니다.'); return; }
    session = { role: 'student', studentId: s.id };
    saveSession();
    ui.studentTab = 'home';
    ui.activeAssignmentId = null;
    ui.quiz = null; ui.wrongQuiz = null;
    render();
    window.scrollTo(0, 0);
    toast(s.name + ' 학생, 환영합니다.');
  }
  function loginTeacher(pin) {
    if (String(pin) !== String(db.settings.teacherPin)) { setLoginErr('관리 PIN이 올바르지 않습니다.', true); return; }
    session = { role: 'teacher' };
    saveSession();
    ui.teacherTab = 'dashboard';
    render();
    window.scrollTo(0, 0);
    toast('원장님 콘솔에 입장했습니다.');
  }
  function setLoginErr(msg, teacher) {
    var el = teacher ? $('#loginTerr') : $('#loginErr');
    if (!el) return;
    el.textContent = msg; el.hidden = false;
  }
  function logout() {
    stopSpeech();
    session = { role: null, studentId: null };
    saveSession();
    ui.quiz = null; ui.wrongQuiz = null; ui.activeAssignmentId = null;
    ui.loginTab = 'student';
    render();
    window.scrollTo(0, 0);
  }
  function roleSwitch() {
    stopSpeech();
    if (session.role === 'student') {
      ui.lastStudent = session.studentId;
      session = { role: 'teacher' };
      saveSession();
      render();
    } else {
      var sel = $('#previewStudent');
      var sid = (sel && sel.value) || ui.lastStudent || (db.students[0] && db.students[0].id);
      if (!sid) { toast('미리보기 할 학생이 없습니다.', true); return; }
      ui.lastStudent = sid;
      session = { role: 'student', studentId: sid };
      saveSession();
      ui.studentTab = 'home';
      ui.activeAssignmentId = null;
      ui.quiz = null; ui.wrongQuiz = null;
      render();
    }
    window.scrollTo(0, 0);
  }
  function viewStudent(sid) {
    if (!getStudent(sid)) return;
    ui.lastStudent = sid;
    session = { role: 'student', studentId: sid };
    saveSession();
    ui.studentTab = 'home';
    ui.activeAssignmentId = null;
    ui.quiz = null; ui.wrongQuiz = null;
    render();
    window.scrollTo(0, 0);
  }

  /* ---------------------------------------------------------
     학생 앱
  --------------------------------------------------------- */
  var STU_TABS = [
    { id: 'home', label: '홈', num: '' },
    { id: 'video', label: '1지문 1영상', num: '1' },
    { id: 'cards', label: '단어 카드', num: '2' },
    { id: 'workbook', label: '워크북', num: '3' },
    { id: 'quiz', label: '실전 테스트', num: '4' },
    { id: 'notes', label: '오답 노트', num: '5' }
  ];
  var TEA_TABS = [
    { id: 'dashboard', label: '대시보드' },
    { id: 'assign', label: '숙제 출제' },
    { id: 'reports', label: '학부모 리포트' },
    { id: 'manage', label: '학생·반 관리' }
  ];

  function renderStudentApp() {
    var s = currentStudent();
    var notesN = unmasteredCount(s.id);
    $('#subnav').hidden = false;
    $('#subnav').innerHTML = STU_TABS.map(function (t) {
      var label = (t.num ? '<b>' + t.num + '</b>' : '') + esc(t.label) + (t.id === 'notes' && notesN ? ' (' + notesN + ')' : '');
      return '<button type="button" class="snbtn' + (ui.studentTab === t.id ? ' is-on' : '') + '" data-act="snav" data-tab="' + t.id + '">' + label + '</button>';
    }).join('');
    renderStudentMain();
  }

  function pickActiveAssignment() {
    var s = currentStudent(); if (!s) return null;
    var list = activeAssignments(s.id);
    if (!list.length) return null;
    if (ui.activeAssignmentId) {
      var found = list.filter(function (x) { return x.id === ui.activeAssignmentId; })[0];
      if (found) return found;
    }
    var order = { retest: 0, ing: 1, todo: 2, done: 3 };
    list.sort(function (x, y) {
      var sx = order[statusOf(x)], sy = order[statusOf(y)];
      if (sx !== sy) return sx - sy;
      return x.due < y.due ? -1 : x.due > y.due ? 1 : 0;
    });
    ui.activeAssignmentId = list[0].id;
    return list[0];
  }

  var vocaLoadFailed = {};
  function renderStudentMain() {
    var s = currentStudent(); if (!s) return;
    var el = $('#screenApp');
    if (ui.studentTab === 'home') {
      el.innerHTML = htmlHome(s);
      afterRender();
      return;
    }
    var a = pickActiveAssignment();
    if (!a) {
      el.innerHTML = '<div class="empty">아직 출제된 숙제가 없습니다.<br>선생님이 숙제를 출제하면 이곳에 바로 나타납니다.</div>';
      return;
    }
    var p = getSub(s.id, a.id, true);
    var body = '';
    if (ui.studentTab === 'video') body = htmlVideo(a, p);
    else if (ui.studentTab === 'cards') body = htmlCards(a, p);
    else if (ui.studentTab === 'workbook') body = htmlWorkbook(a, p);
    else if (ui.studentTab === 'quiz') body = htmlQuiz(a, p);
    else if (ui.studentTab === 'notes') body = htmlNotes(a, p);
    el.innerHTML = htmlAssignmentBar(a, p) + body;
    afterRender();
  }
  function afterRender() {
    if (session.role !== 'student') return;
    var s = currentStudent(); if (!s) return;
    if (ui.studentTab === 'cards') {
      var need = ui.cards.vol;
      if (!vocaWords(need, ui.cards.day) && !vocaLoadFailed[need]) {
        ensureVoca(need).then(function () {
          if (session.role === 'student' && ui.studentTab === 'cards') rerenderKeepScroll();
        }).catch(function () {
          vocaLoadFailed[need] = true;
          if (session.role === 'student' && ui.studentTab === 'cards') rerenderKeepScroll();
        });
      }
    }
    if (ui.studentTab === 'quiz') {
      var a = pickActiveAssignment(); if (!a) return;
      var src = cardSource(a);
      if (!vocaWords(src.vol, src.day) && !vocaLoadFailed[src.vol]) {
        ensureVoca(src.vol).then(function () {
          if (session.role === 'student' && ui.studentTab === 'quiz') rerenderKeepScroll();
        }).catch(function () {
          vocaLoadFailed[src.vol] = true;
          if (session.role === 'student' && ui.studentTab === 'quiz') rerenderKeepScroll();
        });
      }
      startQuizTimerUi();
    }
  }
  function rerenderKeepScroll() {
    var y = window.scrollY;
    renderStudentMain();
    window.scrollTo(0, y);
  }

  /* ---------- 학생 홈 ---------- */
  function ringSvg(pct) {
    var C = 2 * Math.PI * 44;
    var dash = Math.round(C * pct / 100) + ' ' + Math.round(C);
    return '<div class="ring"><svg viewBox="0 0 112 112" aria-hidden="true">' +
      '<circle class="ring__bg" cx="56" cy="56" r="44"></circle>' +
      '<circle class="ring__fg" cx="56" cy="56" r="44" stroke-dasharray="' + dash + '"></circle></svg>' +
      '<div class="ring__pct">' + pct + '<small>%</small></div></div>';
  }
  function hwCardHtml(a) {
    var st = statusOf(a), p = getSub(a.studentId, a.id, false);
    var d = dueInfo(a);
    var steps = stepStates(a);
    var next = nextStepOf(a);
    var labels = { video: '1지문 1영상 보기', cards: '단어 카드 시작', workbook: '워크북 열기', quiz: '실전 테스트 응시', notes: '재시험 준비' };
    var nextLabel = st === 'done' ? '복습하기' : (labels[next] || '학습하기');
    return '<article class="hw-card' + (st === 'done' ? ' is-done' : '') + '">' +
      '<div class="hw-top"><span class="ser-tag" data-ser="' + a.series + '">' + esc(CAT.SERIES[a.series].code) + '</span><span class="due ' + d.cls + '">' + esc(d.text) + '</span></div>' +
      '<h3 class="hw-title">' + esc(a.title) + '</h3>' +
      '<p class="hw-meta">마감 ' + fmtDate(a.due, true) + ' · 합격 기준 ' + a.cutoff + '점' + (p && p.quiz && p.quiz.score != null ? ' · 내 점수 ' + p.quiz.score + '점' : '') + '</p>' +
      '<div class="stepdots">' + steps.map(function (x) { return '<span class="sdot ' + (x.bad ? 'bad' : x.ok ? 'ok' : '') + '">' + x.short + '</span>'; }).join('') + '</div>' +
      '<div class="hw-foot"><span class="hw-progress">진행률 ' + subPct(p) + '%</span>' +
      '<button type="button" class="btn ' + (st === 'done' ? 'btn--ghost' : 'btn--ink') + ' btn--sm" data-act="open-assign" data-id="' + a.id + '" data-step="' + next + '">' + nextLabel + '</button></div>' +
      '</article>';
  }
  function htmlHome(s) {
    var list = activeAssignments(s.id);
    var total = list.length;
    var done = list.filter(function (a) { return statusOf(a) === 'done'; }).length;
    var streak = calcStreak(s.id), xp = calcXp(s.id), lv = Math.floor(xp / 100) + 1, xpIn = xp % 100;
    var wp = weekPct(s.id);
    var retest = list.filter(function (a) { return statusOf(a) === 'retest'; });
    var pending = list.filter(function (a) { return statusOf(a) !== 'done'; }).sort(function (x, y) { return x.due < y.due ? -1 : x.due > y.due ? 1 : 0; });
    var completed = list.filter(function (a) { return statusOf(a) === 'done'; });
    var now = new Date();
    var dateLine = now.getFullYear() + '년 ' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + WEEK_KO[now.getDay()] + '요일';
    var h = '';
    h += '<section class="hero-card">' +
      '<div class="hero-main">' +
      '<p class="hero-date">' + dateLine + '</p>' +
      '<h1 class="hero-title">' + esc(s.name) + ' 학생, 오늘의 학습</h1>' +
      '<p class="hero-sub">' + esc(s.cls) + ' · ' + esc(s.grade) + ' · 5단계 마스터리 루프로 오늘의 숙제를 완주해요.</p>' +
      '<div class="hero-stats">' +
      '<div class="hstat"><span>연속 학습</span><b>' + streak + '<i>일</i></b></div>' +
      '<div class="hstat"><span>XP</span><b>' + xp + '<i>Lv.' + lv + '</i></b></div>' +
      '<div class="hstat"><span>완료 숙제</span><b>' + done + '<i>/ ' + total + '</i></b></div>' +
      '</div>' +
      '<div class="xpbar"><i style="width:' + xpIn + '%"></i></div>' +
      '</div>' +
      '<div class="hero-ring">' + ringSvg(wp) + '<span>이번 주 완료율</span></div>' +
      '</section>';

    if (retest.length) {
      h += '<div class="sec-h"><h2>재시험 대기</h2><span>합격 기준 60점 미만 — 오답 노트에서 잠금을 풀 수 있어요</span></div>';
      h += retest.map(function (a) {
        var p = getSub(a.studentId, a.id, false);
        return '<button type="button" class="retest-card" data-act="open-assign" data-id="' + a.id + '" data-step="notes">' +
          '<span class="badge badge--bad" style="align-self:flex-start">재시험 필요</span>' +
          '<b>' + esc(a.title) + '</b>' +
          '<p>본 테스트 ' + (p && p.quiz ? p.quiz.score : 0) + '점 · 합격 기준 ' + a.cutoff + '점 — 오답만 다시 풀고 잠금을 풀면 재응시할 수 있습니다.</p>' +
          '<span class="retest-go">오답 노트로 이동 →</span></button>';
      }).join('');
    }

    h += '<div class="sec-h"><h2>오늘의 숙제</h2><span>' + pending.length + '건 진행 필요</span></div>';
    if (pending.length) {
      h += '<div class="hw-list">' + pending.map(hwCardHtml).join('') + '</div>';
    } else {
      h += '<div class="empty">오늘 남은 숙제가 없습니다. 완료한 과제를 복습해 보세요.</div>';
    }
    if (completed.length) {
      h += '<div class="sec-h"><h2>완료한 숙제</h2><span>' + completed.length + '건</span></div>';
      h += '<div class="hw-list">' + completed.map(hwCardHtml).join('') + '</div>';
    }
    return h;
  }

  /* ---------- 과제 바 (5단계 스텝바) ---------- */
  function htmlAssignmentBar(a, p) {
    var steps = stepStates(a);
    var keys = ['video', 'cards', 'workbook', 'quiz', 'notes'];
    var nums = ['1', '2', '3', '4', '5'];
    var stepLabels = ['1지문 1영상', '단어 카드', '문장별 워크북', '실전 테스트', '오답 노트'];
    var cur = ui.studentTab;
    return '<div class="abar">' +
      '<div class="abar__top">' +
      '<button type="button" class="abar-back" data-act="snav" data-tab="home">← 숙제 목록</button>' +
      '<div class="abar__mid"><span class="ser-tag" data-ser="' + a.series + '">' + esc(CAT.SERIES[a.series].code) + '</span><b>' + esc(a.title) + '</b>' +
      '<span class="abar-meta">마감 ' + fmtDate(a.due, true) + ' · 합격 기준 ' + a.cutoff + '점</span></div>' +
      '</div>' +
      '<div class="stepbar" role="tablist" aria-label="5단계 학습">' + keys.map(function (k, i) {
        var st = steps[i];
        var cls = 'sbtn' + (cur === k ? ' is-on' : '') + (!st.ok && !st.bad ? '' : st.bad ? ' bad' : ' ok');
        return '<button type="button" class="' + cls + '" role="tab" aria-selected="' + (cur === k) + '" data-act="goto-step" data-step="' + k + '"><b>' + nums[i] + '</b>' + stepLabels[i] + '</button>';
      }).join('') + '</div>' +
      '</div>';
  }

  /* ---------- STEP 1 · 1지문 1영상 ---------- */
  function getSeenMap(a) {
    if (!ui.videoSeen[a.id]) ui.videoSeen[a.id] = {};
    return ui.videoSeen[a.id];
  }
  function fmtVidDur(sec) {
    sec = Math.round(sec || 0);
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  /* Talk in Grammar BOOK 1 실제 영상 시청 기록 — 학생별 { '01': timestamp } */
  function videoWatchMap() {
    var s = currentStudent();
    var sid = s ? s.id : '_preview';
    if (!db.videoWatch) db.videoWatch = {};
    if (!db.videoWatch[sid]) db.videoWatch[sid] = {};
    return db.videoWatch[sid];
  }
  function vlist() { return CAT.B1_VIDEOS || H.b1Videos(); }
  function myVideoNo(a) {
    var p = String(a.unitKey).split(':');
    if (p[0] === 'grammar' && p[1] === 'B1') return p[2];
    if (p[0] === 'writing' && p[1] === 'b1u01') return '01';
    return '';
  }
  function vidUnitFor(a) {
    if (ui.videoUnit && ui.videoUnit[a.id] != null) return ui.videoUnit[a.id];
    var mine = myVideoNo(a);
    return mine ? +mine : null;
  }
  function glistHtml(curUnit) {
    var watch = videoWatchMap();
    return vlist().map(function (v) {
      var on = v.unit === curUnit, seen = !!watch[v.no];
      return '<button type="button" class="gitem' + (on ? ' is-on' : '') + (seen ? ' is-seen' : '') + '" data-act="gvid-pick" data-u="' + v.unit + '" title="UNIT ' + v.no + ' ' + esc(v.title) + ' · ' + fmtVidDur(v.sec) + '"' + (on ? ' aria-current="true"' : '') + '>' +
        '<span class="gitem-no">' + v.no + '</span><span class="gitem-t">' + esc(v.title) + '</span>' +
        '<span class="gitem-badge" aria-label="' + (seen ? '시청 완료' : '미시청') + '">' + (seen ? '✓' : '') + '</span></button>';
    }).join('');
  }
  function summaryNotesHtml(sb) {
    var h = '<div class="vnotes"><div class="vnotes-h"><h3>핵심 3줄 정리</h3><span>영상보다 한 걸음 더 — 장면별 브리핑을 소리로 다시 들으며 정리하세요</span></div><ol>';
    sb.chapters.forEach(function (c, i) {
      h += '<li><span class="vn-no">' + (i + 1) + '</span><div class="vn-body">' +
        '<div class="vn-top"><span class="vn-tag">' + esc(c.label) + '</span><span class="vn-time">' + esc(c.t) + '</span>' +
        '<button type="button" class="linkbtn vn-tts" data-act="tts-chapter" data-i="' + i + '">브리핑 듣기</button></div>' +
        '<b class="vn-title">' + esc(c.title) + '</b>' +
        '<p class="vn-text">' + esc(c.text) + '</p>' +
        (c.en ? '<p class="vn-en">“' + esc(c.en) + '”</p>' : '') +
        '</div></li>';
    });
    h += '</ol></div>';
    return h;
  }
  function htmlVideo(a, p) {
    var sb = H.storyboard(a.unitKey);
    var seen = getSeenMap(a);
    var vi = H.videoInfo(a.unitKey);
    var unit = vi ? vidUnitFor(a) : null;
    if (vi && (!unit || !H.b1Video(unit))) unit = vi.unit;
    var h = '';

    /* ---- 실제 영상이 연결된 단원 (Talk in Grammar B1 20유닛 + Writing B1 U01 참고 영상) ---- */
    if (vi && unit) {
      var v = H.b1Video(unit);
      var watch = videoWatchMap();
      var watched = !!watch[v.no];
      var mine = v.no === myVideoNo(a);
      var mineNo = myVideoNo(a);
      var seenTotal = vlist().filter(function (x) { return !!watch[x.no]; }).length;
      if (!Object.keys(seen).length) seen[0] = true;
      h += '<div class="video-layout">';
      h += '<div class="vstage">' +
        '<div class="vstage-top"><span class="stage-tag">' + (vi.ref && mine ? '참고 영상 · ' : '') + 'Talk in Grammar BOOK 1 · UNIT ' + v.no + '</span>' +
        '<span class="vstage-chip' + (watched ? ' is-on' : '') + '">' + (watched ? '✓ 시청 완료' : '영상 강의') + '</span></div>' +
        '<div class="vplayer"><video id="b1Video" controls playsinline preload="metadata" poster="' + esc(v.poster) + '" src="' + esc(v.src) + '" data-unit="' + v.no + '"' + (mine ? ' data-mine="1"' : '') + '></video></div>' +
        '<div class="vplayer-meta"><div class="vplayer-t"><b>UNIT ' + v.no + ' · ' + esc(v.title) + '</b><span>' + esc(v.sub) + ' · ' + fmtVidDur(v.sec) + '</span></div>' +
        (!mine
          ? '<button type="button" class="btn btn--sm" data-act="gvid-watch" data-u="' + v.no + '">시청 완료 표시</button>'
          : (p.video
            ? '<button type="button" class="btn btn--orange btn--sm" data-act="goto-step" data-step="cards">다음 : 단어 카드 →</button>'
            : '<button type="button" class="btn btn--orange btn--sm" data-act="video-complete">시청 완료 처리</button>')) +
        '</div>' +
        (!mine
          ? '<p class="vstage-alt">지금은 숙제 단원(UNIT ' + esc(mineNo) + ')이 아닌 <b>UNIT ' + v.no + ' · ' + esc(v.title) + '</b> 영상을 보는 중입니다. 숙제 완료 처리는 내 단원 영상에서 해 주세요. <button type="button" class="linkbtn" data-act="gvid-pick" data-u="' + (+mineNo) + '">UNIT ' + esc(mineNo) + '로 돌아가기</button></p>'
          : '') +
        '</div>';
      h += '<div class="video-side">' +
        '<h3>토킨그래머 BOOK 1 · 20강 전체 보기 <span class="glist-count">시청 ' + seenTotal + ' / ' + vlist().length + '</span></h3>' +
        '<div class="glist" role="group" aria-label="토킨그래머 BOOK 1 20강 목록">' + glistHtml(v.unit) + '</div>' +
        '<div class="note-box"><b>학습 TIP</b><p>영상을 끝까지 보면 자동으로 <b>시청 완료</b>로 표시됩니다. 오른쪽이 아닌 아래 <b>핵심 3줄 정리</b>에서 장면별 브리핑을 소리로 다시 들으며 복습하세요.</p></div>' +
        '</div></div>';
      h += summaryNotesHtml(sb);
      h += '<div class="keytake"><h3>BOARD POINT</h3><ul>' + sb.board.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
        '<blockquote>“' + esc(sb.oneLine) + '”<small>' + esc(sb.oneLineKo || '') + '</small></blockquote>' +
        '<p class="signature">' + esc(sb.signature) + '</p></div>';
      h += '<div class="complete-row"><p>' + (p.video ? '완료됨 — 1지문 1영상 단계를 마쳤습니다.' : (mine ? 'UNIT ' + v.no + ' 영상을 끝까지 보면 자동으로 완료 처리됩니다. (하단 <b>시청 완료 처리</b> 버튼으로도 가능)' : '숙제 단원은 UNIT ' + esc(mineNo) + '입니다.')) + '</p></div>';
      return h;
    }

    /* ---- 준비 중인 단원: 3장면 스토리보드 + 음성 브리핑 ---- */
    if (!Object.keys(seen).length) seen[0] = true;
    if (!ui.videoCurrent) ui.videoCurrent = {};
    var cur = ui.videoCurrent[a.id] != null ? ui.videoCurrent[a.id] : 0;
    if (cur < 0 || cur >= sb.chapters.length) cur = 0;
    seen[cur] = true;
    var ch = sb.chapters[cur];
    var seenCount = Object.keys(seen).length;
    h = '<div class="video-layout">';
    h += '<div class="stage">' +
      '<div class="stage-top"><span class="stage-tag">' + esc(sb.kicker) + '</span><span class="stage-time">' + esc(ch.t) + '</span></div>' +
      '<div class="stage-body">' +
      '<p class="stage-label">' + esc(ch.label) + '</p>' +
      '<h2 class="stage-title">' + esc(ch.title) + '</h2>' +
      '<p class="stage-text">' + esc(ch.text) + '</p>' +
      (ch.en ? '<p class="stage-en">“' + esc(ch.en) + '”</p>' : '') +
      '</div>' +
      '<div class="stage-controls">' +
      '<button type="button" class="btn btn--orange btn--sm" data-act="tts-chapter" data-i="' + cur + '">브리핑 듣기</button>' +
      (cur > 0 ? '<button type="button" class="btn btn--sm" data-act="video-chapter" data-i="' + (cur - 1) + '">이전 장면</button>' : '') +
      (cur < sb.chapters.length - 1 ? '<button type="button" class="btn btn--sm" data-act="video-chapter" data-i="' + (cur + 1) + '">다음 장면 →</button>' : '<button type="button" class="btn btn--sm" data-act="video-chapter" data-i="0">처음부터 다시</button>') +
      '</div>' +
      '<div class="stage-bars">' + sb.chapters.map(function (_, i) { return '<i class="' + (seen[i] ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '</div>';
    h += '<div class="video-side">' +
      '<h3>장면 목록 · ' + sb.chapters.length + ' SCENES</h3>' +
      '<div class="chapters">' + sb.chapters.map(function (c, i) {
        return '<button type="button" class="ch-item' + (i === cur ? ' is-on' : '') + (seen[i] ? ' seen' : '') + '" data-act="video-chapter" data-i="' + i + '">' +
          '<span class="ch-no">' + (i + 1) + '</span><span class="ch-t"><b>' + esc(c.label) + '</b><span>' + esc(c.t) + '</span></span></button>';
      }).join('') + '</div>' +
      '<div class="note-box"><b>제작 안내</b><p>이 단원의 실제 촬영 영상(고디 원장님 목소리·캐릭터 MP4)은 편집 중입니다. 지금은 완성된 장면 스토리보드와 음성 브리핑으로 학습하며, 영상이 준비되면 이 화면에서 바로 재생됩니다.</p></div>' +
      '</div>';
    h += '</div>';
    h += '<div class="keytake"><h3>BOARD POINT</h3><ul>' + sb.board.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
      '<blockquote>“' + esc(sb.oneLine) + '”<small>' + esc(sb.oneLineKo || '') + '</small></blockquote>' +
      '<p class="signature">' + esc(sb.signature) + '</p></div>';
    h += '<div class="complete-row"><p>' + (p.video ? '완료됨 — 1지문 1영상 단계를 마쳤습니다.' : '장면 확인 ' + seenCount + ' / ' + sb.chapters.length + (seenCount >= sb.chapters.length ? ' — 완료 처리할 수 있어요.' : ' — 모든 장면을 확인하면 완료할 수 있어요.')) + '</p>' +
      (p.video
        ? '<button type="button" class="btn btn--orange btn--sm" data-act="goto-step" data-step="cards">다음 : 단어 카드 →</button>'
        : '<button type="button" class="btn btn--orange btn--sm" data-act="video-complete"' + (seenCount >= sb.chapters.length ? '' : ' disabled') + '>브리핑 완료 처리</button>') +
      '</div>';
    return h;
  }

  /* ---------- STEP 2 · 단어 플래시카드 ---------- */
  function htmlCards(a, p) {
    var src = cardSource(a);
    if (ui.cardsFor !== a.id) {
      ui.cardsFor = a.id;
      ui.cards.vol = src.vol; ui.cards.day = src.day;
      ui.cards.flipped = false; ui.cards.showList = false;
      ui.cards.idx = 0;
    }
    var vol = ui.cards.vol, day = ui.cards.day;
    var words = vocaWords(vol, day);
    var selHtml = '<div class="cards-top"><div class="cards-select">' +
      '<label>권 <select id="cardsVol" data-sel="cardsVol" aria-label="권 선택">' + [1, 2, 3, 4, 5, 6].map(function (v) { return '<option value="' + v + '"' + (v === vol ? ' selected' : '') + '>' + v + '권 · ' + CAT.VOCA_VOLS[v] + '</option>'; }).join('') + '</select></label>' +
      '<label>DAY <select id="cardsDay" data-sel="cardsDay" aria-label="DAY 선택">' + (function () { var o = ''; for (var d = 1; d <= 15; d++) o += '<option value="' + d + '"' + (d === day ? ' selected' : '') + '>DAY ' + pad2(d) + '</option>'; return o; })() + '</select></label>' +
      '</div></div>';
    if (!words) {
      if (vocaLoadFailed[vol]) {
        return selHtml + '<div class="empty">단어 데이터를 불러오지 못했습니다.<br><button type="button" class="btn btn--ghost btn--sm" style="margin-top:10px" data-act="cards-retry">다시 불러오기</button></div>';
      }
      return selHtml + '<div class="empty">Talk in VOCA ' + vol + '권 데이터를 불러오는 중…</div>';
    }
    var prefix = 'v' + vol + ':d' + day + ':';
    var counts = { know: 0, unsure: 0, again: 0 };
    var marked = 0;
    for (var i = 0; i < 40; i++) {
      var b = p.cards[prefix + i];
      if (b) { marked++; if (counts[b] != null) counts[b]++; }
    }
    var idx = Math.max(0, Math.min(39, ui.cards.idx));
    ui.cards.idx = idx;
    var e = words[idx];
    var key = prefix + idx;
    var mark = p.cards[key] || null;
    var markKo = { know: '알아요', unsure: '헷갈려요', again: '다시 볼래요' };
    var isVoca = a.unitKey.indexOf('voca:') === 0;
    var h = selHtml;
    h += '<div class="cards-count">' + (isVoca ? '' : '연계 단어 · ' + esc(a.title) + ' 기준 ') + '<b>' + vol + '권 DAY ' + pad2(day) + '</b> · 확인 <b>' + marked + '/40</b> · 알아요 ' + counts.know + ' · 헷갈려요 ' + counts.unsure + ' · 다시 볼래요 ' + counts.again + '</div>';
    h += '<div class="flashcard' + (ui.cards.flipped ? ' flipped' : '') + '" data-act="card-flip" role="button" tabindex="0" aria-label="카드를 눌러 ' + (ui.cards.flipped ? '앞면' : '뒷면') + ' 보기">';
    if (mark) h += '<span class="fc-mark ' + mark + '">' + markKo[mark] + '</span>';
    if (!ui.cards.flipped) {
      h += '<span class="fc-no">' + vol + '권 · DAY ' + pad2(day) + ' · ' + pad2(idx + 1) + ' / 40</span>' +
        '<div class="fc-face fc-front">' +
        '<div class="fc-word">' + esc(e[0]) + '</div>' +
        '<div class="fc-ipa">' + esc(e[1]) + ' <button type="button" class="card-speak" data-act="card-speak" data-word="' + esc(e[0]) + '">발음 듣기</button></div>' +
        '<div class="fc-hint">카드를 눌러 영영풀이·뜻 보기</div>' +
        '</div>';
    } else {
      h += '<span class="fc-no">' + vol + '권 · DAY ' + pad2(day) + ' · ' + pad2(idx + 1) + ' / 40</span>' +
        '<div class="fc-face fc-back">' +
        '<div class="fc-wordline">' + esc(e[0]) + '<span class="ipa">' + esc(e[1]) + '</span><button type="button" class="card-speak" data-act="card-speak" data-word="' + esc(e[0]) + '">발음 듣기</button></div>' +
        '<div class="fc-def"><span class="pos">' + esc(e[7] || '') + '</span>' + esc(e[5] || '') + '</div>' +
        '<ul class="fc-means">' + e[4].map(function (m) { return '<li><b>' + esc(m[0]) + '</b>' + esc(m[1]) + '</li>'; }).join('') + '</ul>' +
        (e[6] && e[6][0] ? '<p class="fc-ex">' + esc(e[6][0][0]) + '<span>' + esc(e[6][0][1]) + '</span></p>' : '') +
        '</div>';
    }
    h += '</div>';
    h += '<div class="cards-actions">' +
      '<button type="button" class="bucket b-again" data-act="card-bucket" data-b="again">다시 볼래요</button>' +
      '<button type="button" class="bucket b-unsure" data-act="card-bucket" data-b="unsure">헷갈려요</button>' +
      '<button type="button" class="bucket b-know" data-act="card-bucket" data-b="know">알아요</button>' +
      '</div>';
    h += '<div class="cards-nav">' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="card-nav" data-dir="-1"' + (idx === 0 ? ' disabled' : '') + '>← 이전</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="card-nav" data-dir="1"' + (idx === 39 ? ' disabled' : '') + '>다음 →</button></div>';
    h += '<p class="cards-legend">40단어 중 <b>20개 이상</b>을 골라 담으면 단어 카드 단계가 완료됩니다. · 골라 담은 단어는 실전 테스트와 오답 노트가 다시 물어봅니다.</p>';
    h += '<details class="wordlist"' + (ui.cards.showList ? ' open' : '') + ' data-act-details="cardsList"><summary>DAY ' + pad2(day) + ' 단어 40개 목록 보기</summary><ol>' +
      words.map(function (w, i) {
        var b2 = p.cards[prefix + i];
        return '<li><span class="wl-no">' + pad2(i + 1) + '</span><span class="wl-w">' + esc(w[0]) + ' <span class="pos">' + esc(w[7] || '') + '</span></span><span class="wl-m">' + esc(meaningText(w)) + '</span><span class="wl-b ' + (b2 || '') + '">' + (b2 ? markKo[b2] : '—') + '</span></li>';
      }).join('') + '</ol></details>';
    return h;
  }

  /* ---------------------------------------------------------
     STEP 3 · 문장별 워크북
  --------------------------------------------------------- */
  function wbTabFor(a) {
    if (ui.wbFor !== a.id) {
      ui.wbFor = a.id;
      ui.wbTab = ({ reading: 'reading', writing: 'writing', listening: 'listening' })[a.series] || 'reading';
      ui.reveal = {};
      ui.listenMasked = false;
    }
    return ui.wbTab;
  }
  function setDraftValue(sec, field, value) {
    var s = currentStudent(); if (!s) return;
    var d = getDraft(s.id);
    if (sec === 'reading') d.reading[field] = value;
    else if (sec === 'writing') { d.writing.texts = d.writing.texts || {}; d.writing.texts[field] = value; }
    else if (sec === 'listening') d.listening[field] = value;
    saveDraftSoon();
  }

  function unitCoreCard(a) {
    var h = '';
    if (a.series === 'grammar') {
      var parts = String(a.unitKey).split(':');
      var u = H.grammarUnit(parts[1], parts[2]);
      var kp = CAT.GRAMMAR_POINTS[a.unitKey];
      h += '<details class="card" style="margin-bottom:14px"><summary class="card__h" style="cursor:pointer">단원 핵심 · ' + esc(u ? u.title : a.title) + ' <span class="muted" style="font-weight:500;font-size:12.5px">(' + esc(u ? u.sub : '') + ')</span></summary>';
      if (kp) {
        h += '<p class="card__s" style="margin:8px 0">' + esc(kp.formula) + '</p>';
        h += '<div class="table-scroll" style="border-radius:12px"><table class="tbl" style="min-width:520px"><thead><tr>' + kp.table.head.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          kp.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
        h += '<ul style="margin-top:10px;display:flex;flex-direction:column;gap:4px">' + kp.notes.map(function (n) { return '<li style="font-size:13.5px;color:var(--ink-soft);padding-left:14px;position:relative"><span style="position:absolute;left:0;color:var(--orange)">·</span>' + esc(n) + '</li>'; }).join('') + '</ul>';
        h += '<ul style="margin-top:8px;display:flex;flex-direction:column;gap:3px">' + kp.examples.map(function (ex) { return '<li style="font-size:13.5px"><span style="font-family:var(--latin);font-size:16.5px">' + esc(ex[0]) + '</span> — ' + esc(ex[1]) + '</li>'; }).join('') + '</ul>';
      } else {
        h += '<p class="card__s" style="margin-top:8px">Talk in Grammar ' + esc(parts[1]) + ' UNIT ' + esc(parts[2]) + ' — ' + esc(u ? u.sub : '') + '. 이 단원의 핵심 정리는 교재 해당 유닛의 KEY POINT를 펼쳐 보세요. 아래 워크북·실전 테스트로 복습할 수 있습니다.</p>';
      }
      h += '</details>';
      return h;
    }
    if (a.series === 'idioms') {
      var I = CAT.IDIOMS.p1;
      h += '<details class="card" style="margin-bottom:14px"><summary class="card__h" style="cursor:pointer">단원 핵심 · Talk in Idioms 100 ' + esc(I.part) + ' ' + esc(I.partKo) + ' (' + esc(I.range) + ')</summary>' +
        '<div style="display:flex;flex-direction:column;gap:0;margin-top:8px">' + I.items.map(function (it) {
          return '<div style="padding:9px 0;border-bottom:1px solid var(--line)">' +
            '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><span class="fc-no">' + pad2(it.no) + '</span><span style="font-family:var(--latin);font-size:18px;font-weight:700">' + esc(it.en) + '</span><span style="font-size:13px;color:var(--ink-mute)">' + esc(it.korPhon) + '</span><button type="button" class="card-speak" data-act="idiom-speak" data-text="' + esc(it.en) + '">듣기</button></div>' +
            '<div style="font-size:13.5px;font-weight:700;margin-top:2px">' + esc(it.ko) + '</div>' +
            '<div style="font-size:12.5px;color:var(--ink-mute);line-height:1.6">' + esc(it.ex) + ' — ' + esc(it.exKo) + '</div></div>';
        }).join('') + '</div></details>';
      return h;
    }
    return h;
  }

  function htmlWorkbook(a, p) {
    var tab = wbTabFor(a);
    var d = getDraft(a.studentId);
    var tabs = [['reading', '독해 · Reading U01'], ['writing', '쓰기 · Writing B1 U01'], ['listening', '듣기 · Listening U01']];
    var h = unitCoreCard(a);
    h += '<div class="wb-tabs" role="tablist" aria-label="워크북 종류">' + tabs.map(function (t) {
      return '<button type="button" class="wbtab' + (tab === t[0] ? ' is-on' : '') + '" role="tab" aria-selected="' + (tab === t[0]) + '" data-act="wb-tab" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>';
    }).join('') + '</div>';
    if (tab === 'reading') h += wbReading(d, a, p);
    else if (tab === 'writing') h += wbWriting(d, a, p);
    else h += wbListening(d, a, p);
    return h;
  }

  /* ---------- 독해 워크북 · Tiny Pieces ---------- */
  function wbReading(d, a, p) {
    var R = CAT.READING.u01;
    var st = d.reading;
    var g = st.grade;
    var h = '<div class="wb-head"><span class="wb-kicker">Talk in Reading · ' + esc(R.grade) + ' · ' + esc(R.unit) + '</span><h2>' + esc(R.title) + '</h2><p>' + esc(R.sub) + '</p>' +
      '<p class="wb-tip"><b>해석 TIP</b>' + esc(R.tip.join(' → ')) + '</p></div>';
    h += '<p class="card__s" style="margin:-6px 0 14px">본문 문장을 읽고, 바로 아래 줄에 우리말 해석을 쓰세요. · ' + esc(R.meta) + '</p>';
    R.paragraphs.forEach(function (pg) {
      h += '<div class="passage"><h3 class="pg-label">' + esc(pg.id) + ' · ' + esc(pg.label) + '</h3>';
      pg.sents.forEach(function (s) {
        var revealed = !!ui.reveal['r:' + s.id];
        h += '<div class="psent"><span class="psent-id">' + esc(s.id) + '</span>' +
          '<p class="psent-en">' + esc(s.text) + '</p>' +
          '<textarea class="trans" data-draft="reading" data-field="tr:' + s.id + '" rows="2" placeholder="우리말 해석을 써 보세요" aria-label="' + s.id + ' 해석" spellcheck="false">' + esc(st['tr:' + s.id] || '') + '</textarea>' +
          '<div class="psent-row"><button type="button" class="linkbtn" data-act="reveal-model" data-id="' + s.id + '">' + (revealed ? '모범 해석 숨기기' : '모범 해석 보기') + '</button>' +
          '<span class="model' + (revealed ? '' : ' is-hidden') + '">' + esc(s.ko) + '</span></div></div>';
      });
      h += '</div>';
    });

    h += '<div class="check-sec"><h3>내용파악 문제</h3>';
    h += '<div><h4>01 T / F 내용 확인 <span>맞으면 T, 틀리면 F · 근거 문장 번호(예: A-2)</span></h4>';
    R.tf.forEach(function (q, i) {
      var sel = st['tf:' + i] || '';
      var fb = '';
      if (g) {
        var ok = sel === (q.a ? 'T' : 'F');
        fb = '<p class="fb ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '정답' : '오답') + ' · 정답 ' + (q.a ? 'T' : 'F') + ' · 근거 ' + esc(q.ev) + ' — ' + esc(q.ex) + '</p>';
      }
      h += '<div class="q-row"><p class="q-text"><span class="qn">' + (i + 1) + '.</span>' + esc(q.q) + '</p>' +
        '<div class="tf-row"><span class="tfbtns">' +
        '<button type="button" class="tfb' + (sel === 'T' ? ' is-on' : '') + '" data-act="tf-set" data-i="' + i + '" data-v="T" aria-pressed="' + (sel === 'T') + '">T</button>' +
        '<button type="button" class="tfb' + (sel === 'F' ? ' is-on' : '') + '" data-act="tf-set" data-i="' + i + '" data-v="F" aria-pressed="' + (sel === 'F') + '">F</button></span>' +
        '<input type="text" class="ev-input" data-draft="reading" data-field="ev:' + i + '" placeholder="근거 문장 (예: B-3)" value="' + esc(st['ev:' + i] || '') + '" aria-label="근거 문장">' +
        '</div>' + fb + '</div>';
    });
    h += '</div>';

    h += '<div><h4>02 핵심 내용 확인 <span>WHO · WHEN · WHAT · WHY — 한국어 또는 간단한 영어로</span></h4>';
    R.wh.forEach(function (q, i) {
      var val = st['wh:' + i] || '';
      var fb = '';
      if (g) {
        var ok2 = includesAny(val, q.accept);
        fb = '<p class="fb ' + (ok2 ? 'ok' : 'bad') + '">' + (ok2 ? '정답' : '오답') + ' · 모범 답안: ' + esc(q.model) + '</p>';
      }
      h += '<div class="q-row wh-row"><p class="q-text"><span class="wh-tag">' + esc(q.tag) + '</span>' + esc(q.q) + '<span class="wh-ko">' + esc(q.ko) + '</span></p>' +
        '<input type="text" class="ev-input" data-draft="reading" data-field="wh:' + i + '" value="' + esc(val) + '" placeholder="답을 입력하세요" aria-label="' + esc(q.tag) + ' 답">' + fb + '</div>';
    });
    h += '</div>';

    h += '<div><h4>03 세부 사건 순서 <span>일어난 순서대로 1~5 번호를 고르세요</span></h4>';
    R.order.forEach(function (q, i) {
      var sel = st['ord:' + i] || '';
      var opts = '<option value="">–</option>';
      for (var n = 1; n <= 5; n++) opts += '<option value="' + n + '"' + (String(n) === String(sel) ? ' selected' : '') + '>' + n + '</option>';
      var fb2 = '';
      if (g) {
        var ok3 = String(sel) === String(q.n);
        fb2 = '<p class="fb ' + (ok3 ? 'ok' : 'bad') + '">' + (ok3 ? '정답' : '오답') + ' · 정답 ' + q.n + '번</p>';
      }
      h += '<div class="q-row ord-row"><span class="q-text">' + esc(q.t) + '</span><select class="ord-sel" data-draft="reading" data-field="ord:' + i + '" aria-label="순서">' + opts + '</select>' + fb2 + '</div>';
    });
    h += '</div>';

    h += '<div><h4>04 빈칸 요약 확인 <span>Word Bank의 단어를 골라 빈칸을 채우세요 (한 번씩)</span></h4>';
    h += '<div class="summary-box"><div class="bank">' + R.summary.bank.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</div><p>';
    R.summary.parts.forEach(function (part, i) {
      h += esc(part);
      if (i < R.summary.answers.length) {
        var v = st['bl:' + i] || '';
        var cls = '';
        if (g) cls = normEn(v) === normEn(R.summary.answers[i]) ? ' ok' : ' bad';
        h += '<input type="text" class="blank-input' + cls + '" data-draft="reading" data-field="bl:' + i + '" value="' + esc(v) + '" aria-label="빈칸 ' + (i + 1) + '" autocomplete="off" spellcheck="false">';
      }
    });
    h += '</p></div>';
    if (g) h += '<p class="fb ok" style="margin-top:8px">정답 · ① bread　② tiny　③ neighbor</p>';
    h += '<div class="grade-bar">';
    if (g) h += '<p>맞힌 개수 <span class="score-chip ' + (g.total >= 12 ? 'ok' : 'bad') + '" style="margin-left:8px">' + g.total + '<small>/ 16</small></span></p>';
    else h += '<p>모든 문항에 답한 뒤 채점하세요. (총 16점)</p>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn--orange btn--sm" data-act="grade-reading">' + (g ? '다시 채점' : '채점하기') + '</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="goto-step" data-step="quiz">실전 테스트로 →</button>' +
      '</div></div>';
    h += '</div>';

    // 해석·구문 정리
    h += '<details class="card" style="margin-top:18px"><summary class="card__h" style="cursor:pointer">직독직해 끊어 읽기 · 핵심 구문 · 핵심 어휘 8</summary>' +
      '<div style="margin-top:10px;display:flex;flex-direction:column;gap:8px">' + R.paragraphs.map(function (pg) {
        return pg.sents.map(function (s) { return '<p style="font-family:var(--latin);font-size:16.5px;line-height:1.6"><span class="fc-no" style="margin-right:8px">' + esc(s.id) + '</span>' + esc(s.chunk) + '</p>'; }).join('');
      }).join('') + '</div>' +
      '<h4 style="font-size:14px;margin:14px 0 6px">핵심 구문 · 어법 포인트</h4>' + R.grammarPoints.map(function (gp) {
        return '<div style="padding:8px 0;border-top:1px solid var(--line)"><b style="font-size:13px;color:var(--orange-deep)">' + esc(gp.tag) + ' ' + esc(gp.name) + '</b><p style="font-family:var(--latin);font-size:16.5px">' + esc(gp.sent) + '</p><p style="font-size:12.5px;color:var(--ink-mute)">' + esc(gp.note) + '</p></div>';
      }).join('') +
      '<h4 style="font-size:14px;margin:14px 0 6px">핵심 어휘 8 — Talk in VOCA 자동 환류</h4>' + R.words.map(function (w) {
        return '<p style="font-size:13.5px"><b style="font-family:var(--latin);font-size:16px">' + esc(w.w) + '</b> <span style="color:var(--orange-deep);font-weight:700;font-size:12px">' + esc(w.pos) + '</span> ' + esc(w.ko) + ' — <span style="font-family:var(--latin);font-size:15px;color:var(--ink-soft)">' + esc(w.ex) + '</span></p>';
      }).join('') + '</details>';
    return h;
  }

  /* ---------- 쓰기 워크북 · be동사 ---------- */
  function wbWriting(d, a, p) {
    var W = CAT.WRITING.b1u01;
    var st = d.writing;
    st.blocks = st.blocks || {}; st.texts = st.texts || {}; st.checks = st.checks || {}; st.checked = st.checked || {}; st.ok = st.ok || {};
    var g = st.grade;
    var h = '<div class="wb-head"><span class="wb-kicker">Talk in Writing · ' + esc(W.book) + ' · ' + esc(W.unit) + '</span><h2>' + esc(W.title) + '</h2><p>' + esc(W.sub) + '</p></div>';

    // Part A
    h += '<div class="w-part"><h3><b>A</b>어순 블록 배열</h3><p class="w-rule">블록을 바르게 배열해 한 문장으로 쓰세요. (대문자·마침표 주의) · 4문항</p>';
    W.A.forEach(function (item, i) {
      var key = 'A:' + i;
      var order = st.blocks[key] || [];
      var used = {};
      order.forEach(function (di) { used[di] = true; });
      var ansHtml = order.map(function (di, pos) {
        return '<button type="button" class="blk-slot" data-act="blk-remove" data-i="' + i + '" data-pos="' + pos + '" aria-label="' + esc(item.show[di]) + ' 빼기">' + esc(item.show[di]) + '</button>';
      }).join('');
      var blocksHtml = item.show.map(function (w, di) {
        return '<button type="button" class="blk' + (used[di] ? ' is-used' : '') + '" data-act="blk-add" data-i="' + i + '" data-di="' + di + '">' + esc(w) + '</button>';
      }).join('');
      var fb = '';
      if (st.checked[key]) fb = st.ok[key]
        ? '<p class="fb ok">정답! ' + esc(item.accept[0]) + '.</p>'
        : '<p class="fb bad">아직 어순이 맞지 않아요. 모범 답안: ' + esc(item.accept[0]) + '.</p>';
      h += '<div class="w-item"><p class="w-ko"><span class="qn">' + (i + 1) + '</span>' + esc(item.ko) + '</p>' +
        '<div class="blocks">' + blocksHtml + '</div>' +
        '<div class="blk-answer" aria-label="내 답안">' + ansHtml + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn--ghost btn--sm" data-act="blk-clear" data-i="' + i + '"' + (order.length ? '' : ' disabled') + '>다시 배열</button>' +
        '<button type="button" class="btn btn--orange btn--sm" data-act="w-check" data-part="A" data-i="' + i + '"' + (order.length ? '' : ' disabled') + '>확인</button></div>' + fb + '</div>';
    });
    h += '</div>';

    // Part B
    h += '<div class="w-part"><h3><b>B</b>조건부 영작</h3><p class="w-rule">괄호 안 조건에 맞게 우리말을 영어로 쓰세요. · 4문항</p>';
    W.B.forEach(function (item, i) {
      var key = 'B:' + i;
      var fb = '';
      if (st.checked[key]) fb = st.ok[key]
        ? '<p class="fb ok">정답! ' + esc(item.model) + '</p>'
        : '<p class="fb bad">다시 확인해 보세요 · 모범 답안: ' + esc(item.model) + ' (' + esc(item.note) + ')</p>';
      h += '<div class="w-item"><p class="w-ko"><span class="qn">' + (i + 1) + '</span>' + esc(item.ko) + '<span class="w-cond">' + esc(item.cond) + '</span></p>' +
        '<input type="text" class="w-input" data-draft="writing" data-field="' + key + '" value="' + esc(st.texts[key] || '') + '" placeholder="영어 문장으로 쓰세요" spellcheck="false" autocomplete="off" aria-label="' + esc(item.ko) + '">' +
        '<div><button type="button" class="btn btn--orange btn--sm" data-act="w-check" data-part="B" data-i="' + i + '">확인</button></div>' + fb + '</div>';
    });
    h += '</div>';

    // Part C
    h += '<div class="w-part"><h3><b>C</b>틀린 문장 고쳐쓰기</h3><p class="w-rule">틀린 부분을 바르게 고쳐 문장 전체를 다시 쓰세요. · 4문항</p>';
    W.C.forEach(function (item, i) {
      var key = 'C:' + i;
      var fb = '';
      if (st.checked[key]) fb = st.ok[key]
        ? '<p class="fb ok">정답! ' + esc(item.model) + '</p>'
        : '<p class="fb bad">다시 확인해 보세요 · 모범 답안: ' + esc(item.model) + ' (' + esc(item.why) + ')</p>';
      h += '<div class="w-item"><p class="w-ko"><span class="qn">' + (i + 1) + '</span>틀린 문장 <span class="w-given">× ' + esc(item.wrong) + '</span></p>' +
        '<input type="text" class="w-input" data-draft="writing" data-field="' + key + '" value="' + esc(st.texts[key] || '') + '" placeholder="고친 문장을 전체 다시 쓰세요" spellcheck="false" autocomplete="off" aria-label="' + (i + 1) + '번 고친 문장">' +
        '<div><button type="button" class="btn btn--orange btn--sm" data-act="w-check" data-part="C" data-i="' + i + '">확인</button></div>' + fb + '</div>';
    });
    h += '</div>';

    // Part D
    h += '<div class="w-part"><h3><b>D</b>내 이야기 3문장 미니 글쓰기</h3><p class="w-rule">배운 be동사로 나를 소개하는 3문장을 써 보세요. · 3문장 · 출력</p>';
    W.D.prompts.forEach(function (pr, i) {
      var key = 'D:' + i;
      h += '<div class="w-item"><p class="w-ko"><span class="qn">' + (i + 1) + '</span>' + esc(pr) + '</p>' +
        '<textarea class="w-input" data-draft="writing" data-field="' + key + '" rows="2" placeholder="' + esc(pr) + '" spellcheck="false">' + esc(st.texts[key] || '') + '</textarea></div>';
    });
    h += '<div class="w-item"><p class="w-ko">조건 체크 — 모두 지켰으면 눌러 주세요</p><div class="w-checks">' + W.D.checks.map(function (c, i) {
      var on = !!st.checks['D:' + i];
      return '<button type="button" class="w-check' + (on ? ' is-on' : '') + '" data-act="w-toggle-check" data-i="' + i + '" aria-pressed="' + on + '"><i>' + (on ? '✓' : '') + '</i>' + esc(c) + '</button>';
    }).join('') + '</div>' +
      '<details><summary class="linkbtn">모범 예시 보기</summary><div class="w-sample" style="margin-top:6px">' + W.D.samples.map(function (s) { return esc(s); }).join('\n\n') + '</div></details></div>';
    h += '</div>';

    // 채점
    h += '<div class="grade-bar">';
    if (g) h += '<p>워크북 점수 <span class="score-chip ' + (g.total >= 60 ? 'ok' : 'bad') + '" style="margin-left:8px">' + g.total + '<small>/ 80</small></span> <span class="muted" style="font-weight:600;font-size:12.5px">A ' + g.A + ' · B ' + g.B + ' · C ' + g.C + ' · D ' + g.D + '</span></p>';
    else h += '<p>A·B·C 각 20점 + D 20점 = 80점 만점 · 모두 확인한 뒤 채점하세요.</p>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn--orange btn--sm" data-act="grade-writing">' + (g ? '다시 채점' : '채점하기') + '</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="goto-step" data-step="quiz">실전 테스트로 →</button></div></div>';
    return h;
  }

  /* ---------- 듣기 워크북 · The Lost Lunchbox ---------- */
  function diffHtml(user, target) {
    var u = splitWords(user), t = splitWords(target);
    var matched = 0;
    var out = t.map(function (w, i) {
      if (u[i] === w) { matched++; return '<span class="w">' + esc(w) + '</span>'; }
      return '<span class="miss">' + esc(w) + '</span>';
    });
    for (var i = t.length; i < u.length; i++) out.push('<span class="extra">' + esc(u[i]) + '</span>');
    return { html: out.join(''), matched: matched, total: t.length, ok: matched === t.length && u.length === t.length };
  }
  function wbListening(d, a, p) {
    var L = CAT.LISTENING.u01;
    var st = d.listening;
    var rate = ui.listenRate || 1;
    var g = st.grade;
    var h = '<div class="wb-head"><span class="wb-kicker">Talk in Listening · ' + esc(L.grade) + ' · ' + esc(L.unit) + '</span><h2>' + esc(L.title) + '</h2><p>' + esc(L.sub) + '</p></div>';
    h += '<div class="l-audio-bar">' +
      '<button type="button" class="btn btn--ink btn--sm" data-act="listen-play-all">대화 전체 듣기</button>' +
      '<div class="l-speed" role="group" aria-label="재생 속도">' + [0.8, 1, 1.2].map(function (r) {
        return '<button type="button" class="' + (Math.abs(r - rate) < 0.01 ? 'is-on' : '') + '" data-act="listen-speed" data-rate="' + r + '">' + r.toFixed(1) + 'x</button>';
      }).join('') + '</div>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="listen-mask">' + (ui.listenMasked ? '대본 보기' : '대본 가리기') + '</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="listen-stop">정지</button>' +
      '</div>';
    h += '<div class="l-script' + (ui.listenMasked ? ' is-masked' : '') + '">' + L.script.map(function (ln) {
      return '<div class="l-line" data-who="' + ln.who + '"><span class="l-who">' + esc(ln.who.toUpperCase()) + '</span><p class="l-text">' + esc(ln.text) + '</p><p class="l-ko">' + esc(ln.ko) + '</p></div>';
    }).join('') + '</div>';

    function mcBlock(title, stepNo, rule, qs, setId, gr) {
      var b = '<div class="l-step"><h3><b>' + stepNo + '</b>' + title + '</h3><p class="l-rule">' + rule + '</p>';
      qs.forEach(function (q, qi) {
        var sel = st['set' + setId + ':' + qi];
        var graded = !!gr;
        var ok = graded && String(sel) === String(q.ans);
        b += '<div class="l-q"><p class="q-text"><span class="qn">' + (qi + 1) + '.</span>' + esc(q.q) + '</p><div class="l-opts">' + q.options.map(function (op, oi) {
          var cls = 'l-opt';
          if (String(sel) === String(oi)) cls += ' is-on';
          if (graded) { if (oi === q.ans) cls += ' ok'; else if (String(sel) === String(oi) && oi !== q.ans) cls += ' bad'; }
          return '<button type="button" class="' + cls + '" data-act="listen-opt" data-set="' + setId + '" data-q="' + qi + '" data-i="' + oi + '" aria-pressed="' + (String(sel) === String(oi)) + '"><span class="opt-n">' + (oi + 1) + '</span>' + esc(op) + '</button>';
        }).join('') + '</div>' + (graded ? '<p class="fb ' + (ok ? 'ok' : 'bad') + '" style="margin-top:6px">' + (ok ? '정답' : '오답') + ' · ' + esc(q.ex) + '</p>' : '') + '</div>';
      });
      b += '</div>';
      return b;
    }
    h += mcBlock('귀 트기 — 키워드·상황 캐치', '01', '1회 듣고 누가 / 어디서 / 무엇을 고르세요.', L.step1, 1, st.g1);
    h += mcBlock('실전 문제 — 유형별 3문항', '02', '대화를 다시 듣고 알맞은 답을 고르세요.', L.step2, 2, st.g2);

    // Step 3 dictation
    h += '<div class="l-step"><h3><b>03</b>핵심 빈칸 받아쓰기 <span class="muted" style="font-size:12px;font-weight:500">Dictation · 듣고 그대로 입력</span></h3><p class="l-rule">위 재생 속도를 고른 뒤 문장마다 듣기 버튼을 누르고, 들리는 문장을 그대로 입력하세요.</p>';
    L.dictation.forEach(function (item, i) {
      var res = (st.dr || {})[i];
      var val = st['dict:' + i] || '';
      var dres = '';
      if (res) {
        var df = diffHtml(val, item.text);
        dres = '<div class="diff" aria-label="채점 결과">' + df.html + '</div>' +
          '<p class="fb ' + (df.ok ? 'ok' : 'bad') + '">' + (df.ok ? '완벽해요! 단어 ' + df.total + '/' + df.total + ' 일치' : '다시 들어 보세요 · 단어 ' + df.matched + '/' + df.total + ' 일치 · 모범 문장: ' + esc(item.text)) + '</p>';
      }
      h += '<div class="dict-item"><div class="dict-head"><span class="dict-no">' + pad2(i + 1) + '</span><span class="dict-ko">' + esc(item.ko) + '</span>' +
        '<button type="button" class="btn btn--ink btn--sm" data-act="dict-play" data-i="' + i + '">듣기 (' + rate.toFixed(1) + 'x)</button>' +
        '<button type="button" class="btn btn--orange btn--sm" data-act="dict-check" data-i="' + i + '">확인</button></div>' +
        '<input type="text" class="dict-input" data-draft="listening" data-field="dict:' + i + '" value="' + esc(val) + '" placeholder="들리는 문장을 그대로 입력" spellcheck="false" autocomplete="off" aria-label="받아쓰기 ' + (i + 1) + '">' +
        '<p class="dict-tip">' + esc(item.tip) + '</p>' + dres + '</div>';
    });
    h += '</div>';

    // Step 4 shadowing
    h += '<div class="l-step"><h3><b>04</b>쉐도잉 · 말하기 연결 <span class="muted" style="font-size:12px;font-weight:500">배속으로 듣고 따라 말한 뒤 체크</span></h3><p class="l-rule">한 문장씩 듣고 그대로 따라 말해 보세요. 따라 말한 문장은 체크하면 완료됩니다.</p>';
    L.script.forEach(function (ln, i) {
      var on = !!(st.sh && st.sh['S:' + i]);
      h += '<div class="shadow-row"><span class="l-who">' + esc(ln.who.toUpperCase()) + '</span><span class="l-text">' + esc(ln.text) + '</span>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-act="shadow-play" data-i="' + i + '">듣기</button>' +
        '<button type="button" class="shadow-chk' + (on ? ' is-on' : '') + '" data-act="shadow-toggle" data-i="' + i + '" aria-pressed="' + on + '">' + (on ? '따라 말함 ✓' : '따라 말함') + '</button></div>';
    });
    h += '</div>';

    h += '<div class="grade-bar">';
    if (g) h += '<p>맞힌 개수 <span class="score-chip ' + (g.total >= 6 ? 'ok' : 'bad') + '" style="margin-left:8px">' + g.total + '<small>/ 9</small></span> <span class="muted" style="font-weight:600;font-size:12.5px">귀 트기 ' + g.q1 + '/3 · 실전 ' + g.q2 + '/3 · 받아쓰기 ' + g.dict + '/3</span></p>';
    else h += '<p>01~03을 푼 뒤 채점하세요. (총 9점)</p>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn--orange btn--sm" data-act="grade-listening">' + (g ? '다시 채점' : '채점하기') + '</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="goto-step" data-step="quiz">실전 테스트로 →</button></div></div>';
    return h;
  }

  /* ---------------------------------------------------------
     STEP 4 · 실전 테스트
  --------------------------------------------------------- */
  function buildQuiz(a, words, src) {
    var pool = shuffle(words.map(function (_, i) { return i; })).slice(0, 10);
    var dayMeanings = [];
    words.forEach(function (w) { var m = firstMeaning(w); if (dayMeanings.indexOf(m) < 0) dayMeanings.push(m); });
    var qs = [];
    pool.forEach(function (wi, n) {
      var e = words[wi];
      var word = e[0];
      if (n < 6) {
        var correct = firstMeaning(e);
        var distract = shuffle(dayMeanings.filter(function (m) { return m !== correct; })).slice(0, 3);
        while (distract.length < 3) distract.push('—');
        var options = shuffle([correct].concat(distract));
        qs.push({
          type: 'choice', word: word, pos: e[7] || '', enDef: e[5] || '',
          prompt: '“' + word + '”의 알맞은 뜻은?',
          meaningShort: meaningText(e),
          options: options, ans: options.indexOf(correct),
          explain: word + ' ' + (e[1] || '') + ' — ' + meaningText(e) + '. ' + (e[5] || '')
        });
      } else {
        qs.push({
          type: 'spell', word: word, pos: e[7] || '', enDef: e[5] || '',
          prompt: '“' + meaningText(e) + '”에 해당하는 영어 단어는?',
          meaningShort: name_with_pos(e),
          answer: word,
          hint: word.length + ' letters · starts with “' + word[0] + '”',
          explain: word + ' ' + (e[1] || '') + ' — ' + (e[5] || '') + ' (' + meaningText(e) + ')'
        });
      }
    });
    return qs;
  }
  function name_with_pos(e) { return e[4].map(function (m) { return m[0] + ' ' + m[1]; }).join(' / '); }

  function quizFor(a) {
    if (ui.quiz && ui.quiz.for === a.id) return ui.quiz;
    var src = cardSource(a);
    var words = vocaWords(src.vol, src.day);
    if (!words) return null;
    ui.quiz = {
      for: a.id, src: src, questions: buildQuiz(a, words, src),
      answers: {}, submitted: false, timed: false, remaining: 180, result: null
    };
    return ui.quiz;
  }
  function quizRestart() {
    var s = currentStudent(); var a = pickActiveAssignment(); if (!a) return;
    var p = getSub(s.id, a.id, true);
    if (p.retestLocked) { toast('재시험 잠금 상태입니다. 오답 노트에서 오답만 다시 풀어 잠금을 먼저 풀어 주세요.', true); return; }
    ui.quiz = null;
    stopQuizTimer();
    rerenderKeepScroll();
  }
  function stopQuizTimer() {
    if (ui.quizTimerId) { clearInterval(ui.quizTimerId); ui.quizTimerId = null; }
  }
  function paintTimer(el, sec) {
    sec = Math.max(0, sec);
    el.textContent = Math.floor(sec / 60) + ':' + pad2(sec % 60);
    el.className = 'timer-chip' + (sec <= 30 ? ' is-hot' : '');
  }
  function startQuizTimerUi() {
    var q = ui.quiz;
    if (!q || q.submitted || !q.timed) { stopQuizTimer(); return; }
    var el = $('#quizTimer');
    if (el) paintTimer(el, q.remaining);
    if (ui.quizTimerId && ui.quizTimerFor === q) return;
    stopQuizTimer();
    ui.quizTimerFor = q;
    ui.quizTimerId = setInterval(function () {
      if (!ui.quiz || ui.quiz !== q || q.submitted) { stopQuizTimer(); return; }
      q.remaining--;
      var e2 = $('#quizTimer');
      if (e2) paintTimer(e2, q.remaining);
      if (q.remaining <= 0) { stopQuizTimer(); toast('시간 종료 — 자동 채점합니다.'); submitQuiz(); }
    }, 1000);
  }
  function quizTimerToggle() {
    if (!ui.quiz || ui.quiz.submitted) return;
    ui.quiz.timed = !ui.quiz.timed;
    ui.quiz.remaining = 180;
    if (!ui.quiz.timed) stopQuizTimer();
    rerenderKeepScroll();
    toast(ui.quiz.timed ? '타이머 3분을 시작했습니다.' : '타이머를 껐습니다.');
  }

  function lockBanner(a, p) {
    var un = unmasteredCount(a.studentId, a.id);
    return '<div class="lockbanner"><p>재시험 대기 — 직전 점수 ' + (p.quiz ? p.quiz.score : 0) + '점 (합격 기준 ' + a.cutoff + '점).<br>오답 노트에서 오답 ' + un + '개를 다시 풀어 ' + a.cutoff + '% 이상 맞히면 잠금이 풀립니다.</p>' +
      '<button type="button" class="btn btn--danger btn--sm" data-act="goto-step" data-step="notes">오답만 다시 풀기 →</button></div>';
  }

  function htmlQuiz(a, p) {
    var src = cardSource(a);
    var head = '<div class="quiz-head"><div><span class="ser-tag" data-ser="' + a.series + '">' + esc(CAT.SERIES[a.series].code) + '</span>' +
      '<h2>실전 테스트 · ' + esc(a.title) + '</h2></div>' +
      '<div class="quiz-meta">합격 기준 <b>' + a.cutoff + '점</b> · 문항 <b>10</b>개 · 범위 <b>' + src.vol + '권 DAY ' + pad2(src.day) + '</b>' +
      (p.quiz ? '<br>직전 점수 <b>' + p.quiz.score + '점</b> · 응시 ' + (p.quiz.attempts || 1) + '회' + (p.quiz.passed ? ' · 합격' : ' · 재시험 대기') : '') + '</div></div>';
    if (!vocaWords(src.vol, src.day)) {
      if (vocaLoadFailed[src.vol]) return head + '<div class="empty">문제 데이터를 불러오지 못했습니다.<br><button type="button" class="btn btn--ghost btn--sm" style="margin-top:10px" data-act="quiz-retry">다시 불러오기</button></div>';
      return head + '<div class="empty">Talk in VOCA ' + src.vol + '권 문제 데이터를 불러오는 중…</div>';
    }
    var q = quizFor(a);
    if (!q) return head + '<div class="empty">테스트를 준비하지 못했습니다.</div>';
    var h = head;
    if (p.retestLocked) h += lockBanner(a, p);
    if (q.submitted) return h + quizResultHtml(a, p, q);

    var answered = 0;
    Object.keys(q.answers).forEach(function (k) { var v = q.answers[k]; if (v !== '' && v != null) answered++; });
    h += '<div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<div><p class="card__h">10문항 · 뜻 고르기 6 + 철자 쓰기 4 · 1문항 10점</p><p class="card__s">‘채점하기’를 누르면 즉시 채점됩니다. 합격 기준 미만이면 재시험 잠금과 오답 노트 자동 수집.</p></div>' +
      '<button type="button" class="btn ' + (q.timed ? 'btn--danger' : 'btn--ghost') + ' btn--sm" data-act="quiz-timer-toggle">' + (q.timed ? '타이머 끄기' : '타이머 3분 켜기') + '</button></div>';
    h += '<div class="quiz-list">';
    q.questions.forEach(function (qu, i) {
      var ans = q.answers[i];
      h += '<div class="qcard" data-qcard="' + i + '"><div class="qcard__top"><span class="qcard__no">Q' + pad2(i + 1) + '</span><span class="qcard__type">' + (qu.type === 'choice' ? '뜻 고르기' : '철자 쓰기') + '</span></div>';
      if (qu.type === 'choice') {
        h += '<p class="qcard__prompt"><span class="big">' + esc(qu.word) + '</span>' + (qu.pos ? '<span class="pos">' + esc(qu.pos) + '</span>' : '') + '</p>' +
          '<div class="qopts">' + qu.options.map(function (op, oi) {
            return '<button type="button" class="qopt' + (ans === oi ? ' is-on' : '') + '" data-act="quiz-opt" data-q="' + i + '" data-i="' + oi + '" aria-pressed="' + (ans === oi) + '"><span class="opt-n">' + (oi + 1) + '</span>' + esc(op) + '</button>';
          }).join('') + '</div>';
      } else {
        h += '<p class="qcard__prompt"><span class="big" style="font-family:var(--sans);font-size:19px;font-weight:800">' + esc(name_with_pos_plain(qu.prompt)) + '</span></p>' +
          '<p class="qcard__sub">“' + esc(qu.enDef) + '” · ' + esc(qu.hint) + '</p>' +
          '<div class="spell-wrap"><input type="text" class="spell-input" data-spell="' + i + '" value="' + esc(typeof ans === 'string' ? ans : '') + '" placeholder="영어 단어 입력" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Q' + (i + 1) + ' 답"></div>';
      }
      h += '</div>';
    });
    h += '</div>';
    h += '<div class="quiz-bar"><p>작성 ' + answered + ' / 10</p><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
      (q.timed ? '<span id="quizTimer" class="timer-chip">3:00</span>' : '') +
      '<button type="button" class="btn btn--orange" data-act="quiz-submit">채점하기</button></div></div>';
    return h;
  }
  function name_with_pos_plain(prompt) {
    // prompt 예: “방문하다, 방문 / 이름을 짓다”에 해당하는 영어 단어는? → 따옴표 안만 표시
    var m = String(prompt).match(/^“(.+)”에 해당하는/);
    return m ? m[1] : prompt;
  }

  function quizResultHtml(a, p, q) {
    var r = q.result, cutoff = a.cutoff;
    var h = '<div class="result">';
    h += '<div class="result__top"><div class="result__score' + (r.passed ? '' : ' bad') + '"><b>' + r.score + '</b><span>/ 100점</span></div>' +
      '<div class="result__head"><h3>' + (r.passed ? '합격 — 기준 ' + cutoff + '점을 넘었습니다' : '재시험 대기 — 기준 ' + cutoff + '점 미만') + '</h3>' +
      '<p>' + (r.passed
        ? '정답 ' + r.correct + ' / 10. 틀린 문제는 오답 노트에 자동으로 정리됩니다.'
        : '정답 ' + r.correct + ' / 10. 틀린 문제 ' + r.wrongs.length + '개가 오답 노트에 자동 수집되었습니다. 오답만 다시 풀어 ' + cutoff + '% 이상 맞히면 이 테스트의 잠금이 풀립니다.') + '</p></div></div>';
    h += '<div class="result__acts">';
    if (!r.passed) {
      h += '<button type="button" class="btn btn--orange" data-act="goto-step" data-step="notes">오답 노트로 이동</button>';
    } else {
      if (unmasteredCount(a.studentId, a.id)) h += '<button type="button" class="btn btn--orange" data-act="goto-step" data-step="notes">오답 노트 확인 →</button>';
      h += '<button type="button" class="btn btn--ink" data-act="quiz-restart">다시 응시</button>';
      h += '<button type="button" class="btn btn--ghost" data-act="snav" data-tab="home">숙제 목록으로</button>';
    }
    h += '</div>';
    q.questions.forEach(function (qu, i) {
      var ans = q.answers[i];
      var ok = r.wrongs.every(function (w) { return w.i !== i; });
      var correctTxt = qu.type === 'choice' ? qu.options[qu.ans] : qu.answer;
      var mineTxt = qu.type === 'choice' ? (typeof ans === 'number' ? qu.options[ans] : '—') : (ans || '—');
      h += '<div class="review-item"><p><span class="qcard__no">Q' + pad2(i + 1) + '</span> ' + (qu.type === 'choice' ? '“' + esc(qu.word) + '”의 뜻' : '“' + esc(name_with_pos_plain(qu.prompt)) + '” 쓰기') + '</p>' +
        '<div class="ans">' + (ok ? '<span class="ok">정답 · ' + esc(correctTxt) + '</span>' : '<span class="bad">내 답 · ' + esc(mineTxt) + '</span><span class="ok">정답 · ' + esc(correctTxt) + '</span>') + '</div>' +
        '<p class="ex">' + esc(qu.explain) + '</p></div>';
    });
    h += '</div>';
    return h;
  }

  var quizSubmitting = false;
  function submitQuiz() {
    if (quizSubmitting) return;
    var s = currentStudent(); var a = pickActiveAssignment(); if (!s || !a) return;
    var q = ui.quiz; if (!q || q.for !== a.id || q.submitted) return;
    quizSubmitting = true;
    try {
      var p = getSub(s.id, a.id, true);
      var correct = 0, wrongs = [];
      q.questions.forEach(function (qu, i) {
        var ans = q.answers[i];
        var ok;
        if (qu.type === 'choice') ok = ans === qu.ans;
        else ok = normEn(ans || '') === normEn(qu.answer);
        if (ok) correct++; else wrongs.push({ qu: qu, i: i, chosen: ans });
      });
      var score = correct * 10;
      var passed = score >= a.cutoff;
      q.submitted = true;
      q.result = { score: score, passed: passed, correct: correct, wrongs: wrongs };
      stopQuizTimer();
      p.quiz = { score: score, passed: passed, attempts: ((p.quiz && p.quiz.attempts) || 0) + 1, at: Date.now() };
      p.updatedAt = Date.now();
      if (passed) {
        p.retestLocked = false;
        addXp(s.id, 20 + Math.round(score / 5));
      } else {
        p.retestLocked = true;
        addXp(s.id, 5);
      }
      wrongs.forEach(function (w) {
        var prompt = w.qu.prompt;
        var exists = db.wrongNotes.some(function (n) {
          return n.studentId === s.id && n.assignmentId === a.id && !n.mastered && n.prompt === prompt;
        });
        if (exists) return;
        db.wrongNotes.push({
          id: uid('w'), studentId: s.id, assignmentId: a.id, unitTitle: a.title,
          qType: w.qu.type === 'choice' ? 'choice' : 'spell',
          prompt: prompt,
          options: w.qu.type === 'choice' ? w.qu.options : null,
          answer: w.qu.type === 'choice' ? w.qu.options[w.qu.ans] : w.qu.answer,
          chosen: w.qu.type === 'choice' ? (typeof w.chosen === 'number' ? w.qu.options[w.chosen] : '—') : (w.chosen || '—'),
          explain: w.qu.explain,
          createdAt: Date.now(), mastered: false
        });
      });
      saveDb();
      rerenderKeepScroll();
      toast(passed ? '통과! ' + score + '점 — 합격 기준 ' + a.cutoff + '점' : '재시험 대기 — ' + score + '점 (기준 ' + a.cutoff + '점 미만)', !passed);
    } finally {
      quizSubmitting = false;
    }
  }

  /* ---------------------------------------------------------
     STEP 5 · 오답 노트 & 리마스터
  --------------------------------------------------------- */
  function noteCardHtml(n) {
    return '<article class="note-card"><div class="note-top"><span class="badge ' + (n.mastered ? 'badge--ok' : 'badge--bad') + '">' + (n.mastered ? '마스터' : '틀린 답') + '</span>' +
      '<span class="note-unit">' + esc(n.unitTitle) + '</span><time>' + fmtDateTime(n.createdAt) + '</time></div>' +
      '<p class="note-q">' + esc(n.prompt) + '</p>' +
      '<div class="note-ans"><span class="ans-bad">내 답 · ' + esc(n.chosen || '—') + '</span><span class="ans-ok">정답 · ' + esc(n.answer) + '</span></div>' +
      '<p class="note-ex">' + esc(n.explain || '') + '</p>' +
      (n.mastered ? '' : '<div><button type="button" class="linkbtn" data-act="notes-master" data-id="' + n.id + '">이미 알고 있어요 · 직접 마스터 처리</button></div>') + '</article>';
  }

  function htmlNotes(a, p) {
    var s = currentStudent();
    var all = db.wrongNotes.filter(function (n) { return n.studentId === s.id; });
    var un = all.filter(function (n) { return !n.mastered; });
    var scope = ui.notesFilter;
    if (scope && scope !== 'all' && !activeAssignments(s.id).some(function (x) { return x.id === scope; })) scope = null;
    var list = un.filter(function (n) { return !scope || scope === 'all' || n.assignmentId === scope; });
    var mastered = all.filter(function (n) { return n.mastered; });
    var cutoff = a.cutoff;
    var h = '<div class="notes-head"><div><h2>오답 노트 · 리마스터</h2><p>틀린 문제만 모아 다시 풀고, ' + cutoff + '% 이상 맞히면 mastered 처리와 재시험 잠금 해제까지 한 번에 끝납니다.</p></div>' +
      '<button type="button" class="btn btn--orange" data-act="notes-requiz-start" data-aid="' + (scope && scope !== 'all' ? scope : '') + '"' + (list.length ? '' : ' disabled') + '>오답만 다시 풀기 (' + list.length + ')</button></div>';
    if (p.retestLocked) h += lockBanner(a, p);
    if (ui.wrongQuiz) h += wrongQuizHtml();

    var scoped = activeAssignments(s.id).filter(function (x) { return un.some(function (n) { return n.assignmentId === x.id; }); });
    if (scoped.length > 1) {
      h += '<div class="tchip-row" style="margin-bottom:12px">' +
        '<button type="button" class="tchip' + (!scope || scope === 'all' ? ' is-on' : '') + '" data-act="notes-filter" data-aid="">전체 (' + un.length + ')</button>' +
        scoped.map(function (x) {
          var c = un.filter(function (n) { return n.assignmentId === x.id; }).length;
          return '<button type="button" class="tchip' + (scope === x.id ? ' is-on' : '') + '" data-act="notes-filter" data-aid="' + x.id + '">' + esc(x.title) + ' (' + c + ')</button>';
        }).join('') + '</div>';
    }

    if (!list.length) {
      h += '<div class="empty">' + (un.length ? '이 숙제에는 아직 오답이 없습니다.' : '오답이 없습니다. 실전 테스트에서 틀린 문제가 자동으로 이곳에 모입니다.') + '</div>';
    } else {
      h += list.map(noteCardHtml).join('');
    }
    if (mastered.length) {
      h += '<details class="card" style="margin-top:14px"><summary class="card__h" style="cursor:pointer">마스터한 오답 ' + mastered.length + '개</summary><div style="margin-top:10px">' + mastered.map(noteCardHtml).join('') + '</div></details>';
    }
    return h;
  }

  function startWrongQuiz(aid, keep) {
    var s = currentStudent(); if (!s) return;
    var un = db.wrongNotes.filter(function (n) { return n.studentId === s.id && !n.mastered && (!aid || n.assignmentId === aid); });
    if (!un.length) { toast('다시 풀 오답이 없습니다.'); return; }
    var a = aid ? getAssignment(aid) : null;
    ui.wrongQuiz = {
      aid: aid || null,
      cutoff: a ? a.cutoff : db.settings.cutoff,
      items: un.slice(0, 10),
      idx: 0, answers: {}, state: {}, result: null
    };
    rerenderKeepScroll();
  }
  function wrongQuizHtml() {
    var wq = ui.wrongQuiz; if (!wq) return '';
    var h = '<div class="rq-wrap">';
    if (wq.result) {
      var r = wq.result;
      var okPass = r.pct >= wq.cutoff;
      h += '<div class="rq-prog"><span>오답 재학습 결과</span><span>' + r.correct + ' / ' + wq.items.length + ' · ' + r.pct + '%</span></div>' +
        '<h3 style="font-family:var(--serif);font-size:22px;font-weight:900;letter-spacing:-.02em">' + (okPass ? '재시험 잠금 해제 — 실전 테스트에 다시 도전하세요!' : '아직 잠금이 풀리지 않았습니다') + '</h3>' +
        '<p class="card__s">' + (okPass ? '기준 ' + wq.cutoff + '% 이상 — 맞힌 오답은 mastered 처리하고 재시험 잠금을 풀었습니다.' : '기준 ' + wq.cutoff + '%에 미달했습니다. 오답 노트를 한 번 더 보고 다시 도전해 주세요.') + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (okPass ? '<button type="button" class="btn btn--orange" data-act="goto-step" data-step="quiz">실전 테스트 다시 응시</button>' : '<button type="button" class="btn btn--orange" data-act="notes-requiz-again">오답만 다시 풀기</button>') +
        '<button type="button" class="btn btn--ghost" data-act="notes-requiz-close">오답 노트로</button></div>';
      h += '</div>';
      return h;
    }
    var it = wq.items[wq.idx];
    var curAns = wq.answers[wq.idx];
    h += '<div class="rq-prog"><span>오답만 다시 풀기 · ' + (wq.idx + 1) + ' / ' + wq.items.length + '</span><span>기준 ' + wq.cutoff + '%</span></div>' +
      '<div class="rq-bars">' + wq.items.map(function (_, i) {
        var c = i === wq.idx ? 'cur' : (wq.state[i] === 'ok' ? 'ok' : wq.state[i] === 'bad' ? 'bad' : '');
        return '<i class="' + c + '"></i>';
      }).join('') + '</div>' +
      '<p class="note-ex">' + esc(it.unitTitle) + ' · 내가 틀렸던 문제</p>' +
      '<p class="note-q">' + esc(it.prompt) + '</p>';
    if (it.qType === 'choice') {
      h += '<div class="l-opts">' + it.options.map(function (op, oi) {
        return '<button type="button" class="l-opt' + (curAns === oi ? ' is-on' : '') + '" data-act="rq-opt" data-i="' + oi + '" aria-pressed="' + (curAns === oi) + '"><span class="opt-n">' + (oi + 1) + '</span>' + esc(op) + '</button>';
      }).join('') + '</div>';
    } else {
      h += '<div class="spell-wrap"><input type="text" class="spell-input" id="rqSpell" data-rqspell="1" value="' + esc(typeof curAns === 'string' ? curAns : '') + '" placeholder="영어 단어를 입력하세요" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="답 입력"></div>';
    }
    h += '<div><button type="button" class="btn btn--orange" data-act="rq-submit"' + (curAns == null || curAns === '' ? ' disabled' : '') + '>확인</button></div>';
    h += '</div>';
    return h;
  }
  function rqSubmit() {
    var wq = ui.wrongQuiz; if (!wq || wq.result) return;
    var it = wq.items[wq.idx];
    var ans = wq.answers[wq.idx];
    if (ans == null || ans === '') { toast('답을 먼저 선택하거나 입력해 주세요.', true); return; }
    var ok;
    if (it.qType === 'choice') ok = (it.options[ans] === it.answer);
    else ok = normEn(ans) === normEn(it.answer);
    wq.state[wq.idx] = ok ? 'ok' : 'bad';
    if (wq.idx + 1 < wq.items.length) {
      wq.idx++;
      rerenderKeepScroll();
      return;
    }
    // finish
    var s = currentStudent();
    var correct = Object.keys(wq.state).filter(function (k) { return wq.state[k] === 'ok'; }).length;
    var pct = Math.round(correct / wq.items.length * 100);
    wq.result = { correct: correct, pct: pct };
    if (pct >= wq.cutoff) {
      wq.items.forEach(function (item, i) {
        if (wq.state[i] === 'ok') {
          var n = db.wrongNotes.filter(function (x) { return x.id === item.id; })[0];
          if (n) n.mastered = true;
        }
      });
      // 해당 오답이 속한 숙제의 재시험 잠금 해제
      var aids = {};
      wq.items.forEach(function (item) { aids[item.assignmentId] = true; });
      Object.keys(aids).forEach(function (aid) {
        var asg = getAssignment(aid);
        if (!asg) return;
        var p = getSub(s.id, aid, false);
        if (p && p.retestLocked && pct >= asg.cutoff) {
          p.retestLocked = false;
          p.notesCleared = true;
          p.updatedAt = Date.now();
        }
      });
      addXp(s.id, 25);
      saveDb();
      rerenderKeepScroll();
      toast('오답 재학습 ' + pct + '% — mastered 처리와 재시험 잠금 해제 완료!');
    } else {
      saveDb();
      rerenderKeepScroll();
      toast('오답 재학습 ' + pct + '% — 기준 ' + wq.cutoff + '%에 미달했습니다.', true);
    }
  }

  /* ---------------------------------------------------------
     워크북 채점 · 액션 함수
  --------------------------------------------------------- */
  function gradeReading() {
    var s = currentStudent(); if (!s) return;
    var d = getDraft(s.id); var st = d.reading; var R = CAT.READING.u01;
    var tf = 0, wh = 0, ord = 0, sum = 0;
    R.tf.forEach(function (q, i) { if (st['tf:' + i] === (q.a ? 'T' : 'F')) tf++; });
    R.wh.forEach(function (q, i) { if (includesAny(st['wh:' + i], q.accept)) wh++; });
    R.order.forEach(function (q, i) { if (String(st['ord:' + i]) === String(q.n)) ord++; });
    R.summary.answers.forEach(function (ans, i) { if (normEn(st['bl:' + i]) === normEn(ans)) sum++; });
    st.grade = { tf: tf, wh: wh, ord: ord, sum: sum, total: tf + wh + ord + sum, at: Date.now() };
    var a = pickActiveAssignment(); if (a) {
      var p = getSub(s.id, a.id, true);
      if (!p.workbook) { p.workbook = true; addXp(s.id, 15); }
    }
    saveDb(); rerenderKeepScroll();
    toast('독해 워크북 채점 완료 · ' + st.grade.total + ' / 16');
  }
  function wCheck(part, i) {
    var s = currentStudent(); if (!s) return;
    var d = getDraft(s.id); var st = d.writing; var W = CAT.WRITING.b1u01;
    st.checked = st.checked || {}; st.ok = st.ok || {};
    var key = part + ':' + i;
    var ok = false;
    if (part === 'A') {
      var item = W.A[i];
      var order = (st.blocks || {})[key] || [];
      var sentence = order.map(function (di) { return item.show[di]; }).join(' ');
      ok = item.accept.some(function (acc) { return normEn(sentence) === normEn(acc); });
    } else {
      var it = W[part][i];
      var txt = (st.texts || {})[key] || '';
      ok = it.accept.some(function (acc) { return normEn(txt) === normEn(acc); });
    }
    st.checked[key] = true; st.ok[key] = ok;
    saveDb(); rerenderKeepScroll();
    toast(ok ? '정답!' : '아직 정답이 아니에요 — 피드백을 확인해 보세요.', !ok);
  }
  function gradeWriting() {
    var s = currentStudent(); if (!s) return;
    var d = getDraft(s.id); var st = d.writing; var W = CAT.WRITING.b1u01;
    st.blocks = st.blocks || {}; st.texts = st.texts || {}; st.checks = st.checks || {}; st.checked = st.checked || {}; st.ok = st.ok || {};
    var A = 0, B = 0, C = 0;
    W.A.forEach(function (item, i) {
      var key = 'A:' + i;
      var order = st.blocks[key] || [];
      var sentence = order.map(function (di) { return item.show[di]; }).join(' ');
      var ok = item.accept.some(function (acc) { return normEn(sentence) === normEn(acc); });
      st.checked[key] = true; st.ok[key] = ok; if (ok) A += 5;
    });
    W.B.forEach(function (item, i) {
      var key = 'B:' + i;
      var ok = item.accept.some(function (acc) { return normEn(st.texts[key] || '') === normEn(acc); });
      st.checked[key] = true; st.ok[key] = ok; if (ok) B += 5;
    });
    W.C.forEach(function (item, i) {
      var key = 'C:' + i;
      var ok = item.accept.some(function (acc) { return normEn(st.texts[key] || '') === normEn(acc); });
      st.checked[key] = true; st.ok[key] = ok; if (ok) C += 5;
    });
    var Dscore = 0;
    for (var i = 0; i < 3; i++) {
      var t = st.texts['D:' + i] || '';
      if (t.trim() && /\b(am|is|are)\b|'m\b|'s\b|'re\b/i.test(t)) Dscore += 5;
    }
    var checks = 0;
    for (var j = 0; j < 5; j++) if (st.checks['D:' + j]) checks++;
    Dscore += checks;
    st.grade = { A: A, B: B, C: C, D: Dscore, total: A + B + C + Dscore, at: Date.now() };
    var a = pickActiveAssignment(); if (a) {
      var p = getSub(s.id, a.id, true);
      if (!p.workbook) { p.workbook = true; addXp(s.id, 15); }
    }
    saveDb(); rerenderKeepScroll();
    toast('쓰기 워크북 채점 완료 · ' + st.grade.total + ' / 80');
  }
  function dictCheck(i) {
    var s = currentStudent(); if (!s) return;
    var d = getDraft(s.id); var st = d.listening; var L = CAT.LISTENING.u01;
    var df = diffHtml(st['dict:' + i] || '', L.dictation[i].text);
    st.dr = st.dr || {}; st.dr[i] = { ok: df.ok, matched: df.matched, total: df.total };
    saveDb(); rerenderKeepScroll();
    toast(df.ok ? '완벽해요! 단어 ' + df.total + ' / ' + df.total + ' 일치' : '단어 ' + df.matched + ' / ' + df.total + ' 일치 — 다시 들어 보세요.', !df.ok);
  }
  function gradeListening() {
    var s = currentStudent(); if (!s) return;
    var d = getDraft(s.id); var st = d.listening; var L = CAT.LISTENING.u01;
    var q1 = 0, q2 = 0, dn = 0;
    L.step1.forEach(function (q, i) { if (String(st['set1:' + i]) === String(q.ans)) q1++; });
    L.step2.forEach(function (q, i) { if (String(st['set2:' + i]) === String(q.ans)) q2++; });
    st.g1 = true; st.g2 = true; st.dr = st.dr || {};
    L.dictation.forEach(function (item, i) {
      var df = diffHtml(st['dict:' + i] || '', item.text);
      st.dr[i] = { ok: df.ok, matched: df.matched, total: df.total };
      if (df.ok) dn++;
    });
    st.grade = { q1: q1, q2: q2, dict: dn, total: q1 + q2 + dn, at: Date.now() };
    var a = pickActiveAssignment(); if (a) {
      var p = getSub(s.id, a.id, true);
      if (!p.workbook) { p.workbook = true; addXp(s.id, 15); }
    }
    saveDb(); rerenderKeepScroll();
    toast('듣기 워크북 채점 완료 · ' + st.grade.total + ' / 9');
  }
  /* ---------------------------------------------------------
     원장님 콘솔
  --------------------------------------------------------- */
  function allActiveAssignments() { return db.assignments.filter(function (a) { return !a.supersededBy; }); }
  function unique(arr) { var o = {}; arr.forEach(function (x) { o[x] = true; }); return Object.keys(o); }
  function studentsWith(st) { return unique(allActiveAssignments().filter(function (a) { return statusOf(a) === st; }).map(function (a) { return a.studentId; })).length; }
  function kpi(label, num, unit, sub, bad) {
    return '<div class="kpi' + (bad ? ' kpi--bad' : '') + '"><span class="kpi__l">' + esc(label) + '</span><span class="kpi__n">' + num + '<small>' + esc(unit) + '</small></span><span class="kpi__s">' + esc(sub) + '</span></div>';
  }

  function renderTeacherApp() {
    $('#subnav').hidden = false;
    $('#subnav').innerHTML = TEA_TABS.map(function (t) {
      return '<button type="button" class="snbtn' + (ui.teacherTab === t.id ? ' is-on' : '') + '" data-act="tnav" data-tab="' + t.id + '">' + esc(t.label) + '</button>';
    }).join('');
    renderTeacherMain();
  }
  function renderTeacherMain() {
    var el = $('#screenApp');
    if (ui.teacherTab === 'dashboard') el.innerHTML = htmlDashboard();
    else if (ui.teacherTab === 'assign') el.innerHTML = htmlAssign();
    else if (ui.teacherTab === 'reports') el.innerHTML = htmlReports();
    else el.innerHTML = htmlManage();
  }
  function rerenderTeacherKeepScroll() {
    var y = window.scrollY;
    renderTeacherMain();
    window.scrollTo(0, y);
  }

  function heatmapHtml() {
    var series = ['voca', 'grammar', 'reading', 'writing', 'listening', 'idioms'];
    var clsOrder = db.classes.map(function (c) { return c.name; });
    var sorted = db.students.slice().sort(function (a, b) {
      var d = clsOrder.indexOf(a.cls) - clsOrder.indexOf(b.cls);
      if (d !== 0) return d;
      return String(a.name).localeCompare(String(b.name), 'ko');
    });
    var rows = sorted.map(function (s) {
      var list = activeAssignments(s.id);
      var cells = series.map(function (sr) {
        var items = list.filter(function (a) { return a.series === sr; });
        if (!items.length) return '<td><span class="hc na" aria-label="배정 없음">–</span></td>';
        var sum = 0, n = 0, hasRetest = false;
        items.forEach(function (a) { sum += subPct(getSub(s.id, a.id, false)); n++; if (statusOf(a) === 'retest') hasRetest = true; });
        var v = Math.round(sum / n);
        var cls = v >= 100 ? 'h4' : v >= 60 ? 'h3' : v >= 35 ? 'h2' : v > 0 ? 'h1' : 'h0';
        return '<td><button type="button" class="hc ' + cls + '" data-act="view-student" data-id="' + s.id + '" title="' + esc(s.name + ' · ' + sr + ' ' + v + '%' + (hasRetest ? ' · 재시험 대기' : '')) + '">' + v + '</button>' + (hasRetest ? ' <span class="badge badge--bad">!</span>' : '') + '</td>';
      }).join('');
      var avg = list.length ? Math.round(list.reduce(function (t, a) { return t + subPct(getSub(s.id, a.id, false)); }, 0) / list.length) : 0;
      return '<tr><td><span class="name">' + esc(s.name) + '</span><span class="sub">' + esc(s.cls) + ' · ' + esc(s.grade) + '</span></td>' + cells +
        '<td><b style="font-family:var(--latin);font-size:18px">' + avg + '%</b></td><td>' + calcStreak(s.id) + '일</td></tr>';
    }).join('');
    return '<div class="table-scroll"><table class="tbl heatmap"><thead><tr><th>학생</th><th>VOCA</th><th>Grammar</th><th>Reading</th><th>Writing</th><th>Listening</th><th>Idioms</th><th>전체</th><th>연속</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="heat-legend"><span><i style="background:var(--paper-2)"></i>0%</span><span><i style="background:var(--orange-soft)"></i>1~34%</span><span><i style="background:rgba(243,112,33,.32)"></i>35~59%</span><span><i style="background:rgba(243,112,33,.62)"></i>60~99%</span><span><i style="background:var(--ok)"></i>100%</span><span>! = 재시험 대기</span><span>셀을 누르면 학생 화면으로 이동</span></div>';
  }

  function reassignGroupsHtml(list) {
    var pending = list.filter(function (a) { var st = statusOf(a); return st === 'todo' || st === 'ing' || st === 'retest'; });
    if (!pending.length) return '<div class="empty">재출제가 필요한 학생이 없습니다. 모든 숙제가 완료되었습니다.</div>';
    var groups = {};
    pending.forEach(function (a) {
      var key = a.series + '|' + a.unitKey;
      if (!groups[key]) groups[key] = { key: key, title: a.title, items: [] };
      groups[key].items.push(a);
    });
    return Object.keys(groups).map(function (k) {
      var g = groups[k];
      var names = g.items.map(function (a) {
        var s = getStudent(a.studentId);
        return s ? s.name + '(' + STATUS_KO[statusOf(a)] + ')' : '';
      }).join(', ');
      return '<div class="group-card"><div><b>' + esc(g.title) + '</b><span>대상 ' + g.items.length + '명 — ' + esc(names) + '</span></div>' +
        '<button type="button" class="btn btn--ink btn--sm" data-act="reassign-group" data-key="' + esc(k) + '">미제출·재시험만 재출제</button></div>';
    }).join('');
  }

  function htmlDashboard() {
    var list = allActiveAssignments();
    var total = list.length;
    var done = list.filter(function (a) { return statusOf(a) === 'done'; }).length;
    var ing = list.filter(function (a) { return statusOf(a) === 'ing'; }).length;
    var todo = list.filter(function (a) { return statusOf(a) === 'todo'; }).length;
    var retest = list.filter(function (a) { return statusOf(a) === 'retest'; });
    var pct = total ? Math.round(done / total * 100) : 0;
    var h = '<div class="console-head"><div><h1>원장님 대시보드</h1><p>' + fmtDate(todayISO(), true) + ' 기준 · 전체 숙제 ' + total + '건 · 재원생 ' + db.students.length + '명 · ' + db.classes.length + '개 반</p></div>' +
      '<div class="acts"><button type="button" class="btn btn--ghost btn--sm" data-act="print-summary">요약 인쇄</button><button type="button" class="btn btn--ink btn--sm" data-act="tnav" data-tab="assign">숙제 출제 →</button></div></div>';
    h += '<div class="kpis">' +
      kpi('전체 재원생', db.students.length, '명', db.classes.length + '개 반') +
      kpi('오늘 기준 완료율', pct, '%', done + ' / ' + total + '건 완료') +
      kpi('진행 중', ing, '건', studentsWith('ing') + '명') +
      kpi('미시작', todo, '건', studentsWith('todo') + '명') +
      kpi('재시험 경보', retest.length, '건', unique(retest.map(function (a) { return a.studentId; })).length + '명 · 60점 미만', true) +
      '</div>';

    if (retest.length) {
      h += '<div class="sec-h"><h2>재시험 경보</h2><span>60점 미만 — 원클릭 재출제로 다시 배정할 수 있습니다</span></div>';
      h += retest.map(function (a) {
        var s = getStudent(a.studentId); var p = getSub(a.studentId, a.id, false);
        return '<div class="group-card"><div><b>' + esc(s ? s.name : '?') + ' <span class="muted" style="font-weight:500">· ' + esc(s ? s.cls : '') + ' — ' + esc(a.title) + '</span></b>' +
          '<span>직전 점수 ' + (p && p.quiz ? p.quiz.score : 0) + '점 · 기준 ' + a.cutoff + '점 · 오답 ' + unmasteredCount(a.studentId, a.id) + '개 미해결 · 마감 ' + fmtDate(a.due, true) + '</span></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn--ghost btn--sm" data-act="view-student" data-id="' + (s ? s.id : '') + '">학생 화면</button>' +
          '<button type="button" class="btn btn--danger btn--sm" data-act="reassign-one" data-id="' + a.id + '">재출제</button></div></div>';
      }).join('');
    }

    h += '<div class="sec-h"><h2>반별 · 학생별 진도 히트맵</h2><span>시리즈별 평균 진행률(%)</span></div>';
    h += heatmapHtml();

    h += '<div class="sec-h"><h2>숙제별 현황</h2><span>' + total + '건 · 마감 임박 순</span></div>';
    h += '<div class="table-scroll"><table class="tbl"><thead><tr><th>학생 · 반</th><th>과제</th><th>마감</th><th>5단계</th><th>점수</th><th>상태</th><th>관리</th></tr></thead><tbody>' +
      list.slice().sort(function (x, y) { return x.due < y.due ? -1 : x.due > y.due ? 1 : 0; }).map(function (a) {
        var s = getStudent(a.studentId); var st = statusOf(a); var p = getSub(a.studentId, a.id, false); var steps = stepStates(a);
        var badge = st === 'done' ? 'badge--ok' : st === 'retest' ? 'badge--bad' : st === 'ing' ? 'badge--ing' : 'badge--todo';
        return '<tr><td><span class="name">' + esc(s ? s.name : '?') + '</span><span class="sub">' + esc(s ? s.cls : '') + '</span></td>' +
          '<td><span class="ser-tag" data-ser="' + a.series + '">' + esc(CAT.SERIES[a.series].short) + '</span> ' + esc(a.title) + '</td>' +
          '<td>' + fmtDate(a.due, true) + '</td>' +
          '<td><div class="stepdots" style="min-width:170px">' + steps.map(function (x) { return '<span class="sdot ' + (x.bad ? 'bad' : x.ok ? 'ok' : '') + '">' + x.short + '</span>'; }).join('') + '</div></td>' +
          '<td>' + (p && p.quiz ? p.quiz.score + '점' : '—') + '</td>' +
          '<td><span class="badge ' + badge + '">' + STATUS_KO[st] + '</span></td>' +
          '<td><div style="display:flex;gap:5px;flex-wrap:wrap">' + (st === 'todo' || st === 'ing' || st === 'retest' ? '<button type="button" class="btn btn--ghost btn--sm" data-act="reassign-one" data-id="' + a.id + '">재출제</button>' : '') +
          '<button type="button" class="btn btn--ghost btn--sm" data-act="view-student" data-id="' + (s ? s.id : '') + '">학생 화면</button></div></td></tr>';
      }).join('') + '</tbody></table></div>';

    h += '<div class="sec-h"><h2>미제출 · 재시험 원클릭 재출제</h2><span>같은 단위과제를 아직 끝내지 못한 학생만 묶어서 다시 배정합니다</span></div>';
    h += reassignGroupsHtml(list);
    return h;
  }

  function reassignOne(aid) {
    var a = getAssignment(aid); if (!a || a.supersededBy) return;
    var na = {
      id: uid('a'), studentId: a.studentId, series: a.series, unitKey: a.unitKey, title: a.title,
      due: addDaysISO(todayISO(), 2), cutoff: a.cutoff, note: '재출제', createdAt: Date.now()
    };
    a.supersededBy = na.id;
    db.assignments.push(na);
    saveDb(); renderTeacherMain();
    var s = getStudent(a.studentId);
    toast((s ? s.name : '') + ' 학생에게 재출제 — 마감 ' + fmtDate(na.due, true));
  }
  function reassignGroup(key) {
    var parts = String(key).split('|');
    var list = allActiveAssignments().filter(function (a) {
      var st = statusOf(a);
      return a.series === parts[0] && a.unitKey === parts[1] && (st === 'todo' || st === 'ing' || st === 'retest');
    });
    if (!list.length) { toast('재출제 대상이 없습니다.'); return; }
    list.forEach(function (a) {
      var na = {
        id: uid('a'), studentId: a.studentId, series: a.series, unitKey: a.unitKey, title: a.title,
        due: addDaysISO(todayISO(), 2), cutoff: a.cutoff, note: '재출제', createdAt: Date.now()
      };
      a.supersededBy = na.id;
      db.assignments.push(na);
    });
    saveDb(); renderTeacherMain();
    toast(list.length + '명에게 재출제했습니다 — ' + list[0].title + ' · 마감 ' + fmtDate(addDaysISO(todayISO(), 2), true));
  }

  /* ---------- 숙제 출제 ---------- */
  function buildUnitKey(a) {
    if (a.series === 'voca') return 'voca:' + (+a.vol) + ':' + (+a.day);
    if (a.series === 'grammar') return 'grammar:' + a.book + ':' + pad2(+a.unit);
    if (a.series === 'reading') return 'reading:u01';
    if (a.series === 'writing') return 'writing:b1u01';
    if (a.series === 'listening') return 'listening:u01';
    return 'idioms:p1';
  }
  function asUnitPickerHtml() {
    var a = ui.as;
    if (a.series === 'voca') {
      return '<div class="form-row"><label class="field"><span class="field__l">권</span><select data-as="vol">' +
        [1, 2, 3, 4, 5, 6].map(function (v) { return '<option value="' + v + '"' + (v === +a.vol ? ' selected' : '') + '>' + v + '권 · ' + CAT.VOCA_VOLS[v] + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span class="field__l">DAY</span><select data-as="day">' +
        (function () { var o = ''; for (var d = 1; d <= 15; d++) o += '<option value="' + d + '"' + (d === +a.day ? ' selected' : '') + '>DAY ' + pad2(d) + ' (40단어)</option>'; return o; })() + '</select></label></div>';
    }
    if (a.series === 'grammar') {
      var book = CAT.GRAMMAR_BOOKS[a.book] || CAT.GRAMMAR_BOOKS.B1;
      return '<div class="form-row"><label class="field"><span class="field__l">교재</span><select data-as="book">' +
        ['B1', 'B2', 'B3', 'HIGH'].map(function (b) { return '<option value="' + b + '"' + (b === a.book ? ' selected' : '') + '>' + b + ' · ' + CAT.GRAMMAR_BOOKS[b].label + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span class="field__l">UNIT</span><select data-as="unit">' +
        book.units.map(function (u) { return '<option value="' + u[0] + '"' + (+u[0] === +a.unit ? ' selected' : '') + '>UNIT ' + pad2(u[0]) + ' · ' + esc(u[1]) + '</option>'; }).join('') + '</select></label></div>';
    }
    var only = { reading: 'U01 · Tiny Pieces (초5~초6)', writing: 'B1 U01 · be동사', listening: 'U01 · The Lost Lunchbox (초5~중1)', idioms: 'PART 01 · 시작과 결정 (01~10)' };
    return '<div class="card" style="background:var(--paper-2);padding:12px 14px"><b style="font-size:14px">' + esc(only[a.series] || '') + '</b><p class="card__s" style="margin-top:2px">' + esc(CAT.SERIES[a.series].desc) + '</p></div>';
  }
  function htmlAssign() {
    var a = ui.as;
    if (!a.due) a.due = addDaysISO(todayISO(), 2);
    if (!a.cutoff) a.cutoff = db.settings.cutoff;
    var n = Object.keys(a.selected).filter(function (id) { return a.selected[id] && getStudent(id); }).length;
    var unitKey = buildUnitKey(a);
    var title = H.unitTitle(unitKey);
    var h = '<div class="console-head"><div><h1>숙제 출제</h1><p>Talk in 6대 시리즈 단위과제를 반 전체 또는 선택한 학생에게 배정합니다. 5단계 루프가 학생 홈에 바로 띄워집니다.</p></div></div>';
    h += '<div class="assign-grid">';
    h += '<div class="card">';
    h += '<h3 class="card__h">1. 시리즈 선택</h3><div class="series-pick">' + ['voca', 'grammar', 'reading', 'writing', 'listening', 'idioms'].map(function (sr) {
      var S = CAT.SERIES[sr];
      return '<button type="button" class="spick' + (a.series === sr ? ' is-on' : '') + '" data-act="as-series" data-s="' + sr + '"><b>' + esc(S.short) + '</b><span>' + esc(S.label) + '</span></button>';
    }).join('') + '</div>';
    h += '<h3 class="card__h" style="margin-top:16px">2. 단위 선택</h3>' + asUnitPickerHtml();
    h += '<p class="card__s" style="margin-top:10px">선택한 과제: <b style="color:var(--ink)">' + esc(title) + '</b></p>';
    h += '<h3 class="card__h" style="margin-top:16px">3. 대상 선택 <span class="muted" style="font-weight:500;font-size:12.5px">· 선택 ' + n + '명</span></h3>';
    h += '<div class="target-grid"><div class="tchip-row">' + db.classes.map(function (c) {
      var members = db.students.filter(function (s) { return s.cls === c.name; }).map(function (s) { return s.id; });
      if (!members.length) return '';
      var allOn = members.every(function (id) { return a.selected[id]; });
      return '<button type="button" class="tchip' + (allOn ? ' is-on' : '') + '" data-act="as-class" data-cls="' + esc(c.name) + '">' + esc(c.name) + ' (' + members.length + ')</button>';
    }).join('') + '</div>';
    h += '<div class="stu-checks">' + db.students.map(function (s) {
      var on = !!a.selected[s.id];
      return '<button type="button" class="stu-check' + (on ? ' is-on' : '') + '" data-act="as-student" data-id="' + s.id + '" aria-pressed="' + on + '"><b>' + esc(s.name) + '</b><span>' + esc(s.cls) + ' · ' + esc(s.grade) + '</span></button>';
    }).join('') + '</div></div>';
    h += '<div class="form-row" style="margin-top:14px">' +
      '<label class="field"><span class="field__l">마감일</span><input type="date" id="asDue" data-as="due" value="' + esc(a.due) + '"></label>' +
      '<label class="field"><span class="field__l">합격 기준 점수 (기본 ' + db.settings.cutoff + ')</span><input type="number" id="asCutoff" data-as="cutoff" min="10" max="100" step="5" value="' + esc(a.cutoff) + '"></label></div>';
    h += '<label class="field"><span class="field__l">메모 (선택)</span><input type="text" id="asNote" data-as="note" value="' + esc(a.note || '') + '" maxlength="60" placeholder="예: 방학 특강 과제 — 목요일까지"></label>';
    h += '<button type="button" class="btn btn--orange btn--full" data-act="as-submit"' + (n ? '' : ' disabled') + '>선택한 ' + n + '명에게 숙제 출제</button>';
    h += '</div>';
    h += '<div>';
    h += '<div class="card"><h3 class="card__h">시리즈별 배정 현황</h3>' + ['voca', 'grammar', 'reading', 'writing', 'listening', 'idioms'].map(function (sr) {
      var c = allActiveAssignments().filter(function (x) { return x.series === sr; }).length;
      return '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line);font-size:13.5px"><span class="ser-tag" data-ser="' + sr + '">' + esc(CAT.SERIES[sr].code) + '</span><b style="font-family:var(--latin);font-size:17px">' + c + '건</b></div>';
    }).join('') + '</div>';
    h += '<div class="sec-h"><h2>미제출 · 재시험 재출제</h2></div>' + reassignGroupsHtml(allActiveAssignments());
    h += '</div></div>';
    return h;
  }
  function asSubmit() {
    var ids = Object.keys(ui.as.selected).filter(function (id) { return ui.as.selected[id] && getStudent(id); });
    if (!ids.length) { toast('대상 학생을 선택해 주세요.', true); return; }
    var unitKey = buildUnitKey(ui.as);
    var due = ui.as.due || addDaysISO(todayISO(), 2);
    if (due < todayISO()) { toast('마감일은 오늘 이후로 정해 주세요.', true); return; }
    var cutoff = parseInt(ui.as.cutoff, 10); if (!(cutoff >= 10 && cutoff <= 100)) cutoff = db.settings.cutoff;
    var title = H.unitTitle(unitKey);
    var note = String(ui.as.note || '').trim();
    ids.forEach(function (sid) {
      db.assignments.push({
        id: uid('a'), studentId: sid, series: unitKey.split(':')[0], unitKey: unitKey, title: title,
        due: due, cutoff: cutoff, note: note, createdAt: Date.now()
      });
    });
    ui.as.selected = {}; ui.as.note = '';
    saveDb();
    renderTeacherMain();
    toast(ids.length + '명에게 숙제를 출제했습니다 — ' + title);
  }

  /* ---------- 학부모 리포트 ---------- */
  function stepStateShort(a, p) {
    var out = [];
    if (!p || !p.video) out.push('영상');
    if (!cardsDone(p)) out.push('단어');
    if (!p || !p.workbook) out.push('워크북');
    if (!p || !p.quiz || !p.quiz.passed) out.push('테스트');
    return out.length ? out.join('·') + ' 남음' : '거의 완료';
  }
  function teacherComment(s, list, retest, ing, todo) {
    if (!list.length) return s.name + ' 학생은 아직 배정된 숙제가 없습니다. 다음 수업 후 단원에 맞는 숙제를 출제하겠습니다.';
    if (retest.length) {
      var r = retest[0]; var p = getSub(s.id, r.id, false);
      return s.name + ' 학생은 ' + r.title + ' 테스트에서 ' + (p && p.quiz ? p.quiz.score : 0) + '점으로 합격 기준(' + r.cutoff + '점)에 미달했습니다. 틀린 문항을 오답 노트에 정리해 두었으니, 오답만 다시 풀어 잠금을 풀고 재시험에 도전할 수 있도록 격려 부탁드립니다.';
    }
    if (!todo.length && !ing.length) return '이번 주 숙제를 모두 완료했습니다. 5단계 루프를 꾸준히 완주하는 흐름이 가장 큰 실력입니다. 칭찬과 함께 계속 이어 갈 수 있도록 지도하겠습니다.';
    if (ing.length) return ing[0].title + '을(A를) 진행 중입니다. 남은 단계까지 마무리하면 이번 주 과제가 완성됩니다. 학습관에서 이어서 완주할 수 있도록 응원 부탁드립니다.';
    return '새 숙제가 출제되었습니다. 마감일 전에 5단계(1지문 1영상 → 단어 카드 → 워크북 → 실전 테스트 → 오답 노트)를 완주할 수 있도록 격려 부탁드립니다.';
  }
  function buildReport(s) {
    var list = activeAssignments(s.id).slice().sort(function (a, b) {
      var da = statusOf(a) === 'done' ? 1 : 0, db2 = statusOf(b) === 'done' ? 1 : 0;
      if (da !== db2) return da - db2;
      return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
    });
    var done = list.filter(function (a) { return statusOf(a) === 'done'; }).length;
    var retest = list.filter(function (a) { return statusOf(a) === 'retest'; });
    var ing = list.filter(function (a) { return statusOf(a) === 'ing'; });
    var todo = list.filter(function (a) { return statusOf(a) === 'todo'; });
    var streak = calcStreak(s.id), xp = calcXp(s.id), lv = Math.floor(xp / 100) + 1;
    var un = unmasteredCount(s.id);
    var lines = [];
    lines.push('[더퍼스트영어수학학원 학습 리포트]');
    lines.push(s.name + ' 학생 · ' + s.cls + ' (' + s.grade + ') · ' + fmtDate(todayISO(), true) + ' 기준');
    lines.push('');
    lines.push('안녕하세요, 학부모님. ' + s.name + ' 학생의 통합 학습관 학습 현황을 안내드립니다.');
    lines.push('');
    lines.push('■ 숙제 현황 (' + done + ' / ' + list.length + ' 완료)');
    if (!list.length) lines.push('- 출제된 숙제가 없습니다.');
    list.forEach(function (a) {
      var st = statusOf(a), p = getSub(s.id, a.id, false);
      var stateTxt = st === 'done' ? '완료' : st === 'retest' ? '재시험 대기' : st === 'ing' ? '진행 중 (' + stepStateShort(a, p) + ')' : '미시작';
      var scoreTxt = p && p.quiz ? ' · 테스트 ' + p.quiz.score + '점' : '';
      lines.push('- ' + a.title + ': ' + stateTxt + scoreTxt + ' · 마감 ' + fmtDate(a.due));
    });
    lines.push('');
    lines.push('■ 이번 주 요약');
    lines.push('- 완료 ' + done + ' · 진행 중 ' + ing.length + ' · 미시작 ' + todo.length + ' · 재시험 대기 ' + retest.length);
    lines.push('- 연속 학습 ' + streak + '일 · 누적 XP ' + xp + ' (Lv.' + lv + ')');
    lines.push('- 오답 노트 미해결 ' + un + '개' + (un ? ' — 오답만 다시 풀어 mastered 처리할 수 있습니다.' : ''));
    lines.push('');
    lines.push('■ 선생님 한마디');
    lines.push(teacherComment(s, list, retest, ing, todo));
    if (retest.length) {
      lines.push('');
      lines.push('※ 재시험 안내: 테스트 ' + retest[0].cutoff + '점 미만 문항은 오답 노트에서 다시 풀어 기준 이상 맞히면 잠금이 풀리고 재응시할 수 있습니다.');
    }
    lines.push('');
    lines.push('궁금하신 점은 학원(032-710-0870)으로 편하게 연락 주세요.');
    lines.push('더퍼스트영어수학학원 · 교육은 사람이다!');
    return lines.join('\n');
  }
  function htmlReports() {
    var h = '<div class="console-head"><div><h1>학부모 카톡 리포트</h1><p>학생별 리포트를 자동 생성해 한 명씩 복사합니다. 학생별 개별 카드로, 문구가 서로 섞이지 않습니다.</p></div></div>';
    h += '<div class="report-grid">' + db.students.map(function (s) {
      var list = activeAssignments(s.id);
      var done = list.filter(function (a) { return statusOf(a) === 'done'; }).length;
      var retest = list.filter(function (a) { return statusOf(a) === 'retest'; }).length;
      var un = unmasteredCount(s.id);
      return '<div class="report-card"><div class="report-card__top"><b>' + esc(s.name) + '</b><span>' + esc(s.cls) + ' · ' + esc(s.grade) + '</span></div>' +
        '<p class="report-card__sum">완료 ' + done + '/' + list.length + ' · 재시험 대기 ' + retest + ' · 연속 학습 ' + calcStreak(s.id) + '일 · 오답 노트 ' + un + '개</p>' +
        '<div class="report-card__acts"><button type="button" class="btn btn--orange btn--sm" data-act="report-copy" data-id="' + s.id + '">카톡 문구 복사</button>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-act="report-preview" data-id="' + s.id + '">미리보기</button></div></div>';
    }).join('') + '</div>';
    return h;
  }

  /* ---------- 학생·반 관리 · 백업 ---------- */
  function htmlManage() {
    var mode = (window.LearnSync && window.LearnSync.isCloud()) ? '클라우드(Supabase) 동기화' : '로컬 모드 (이 기기 브라우저 저장소)';
    var h = '<div class="console-head"><div><h1>학생 · 반 관리</h1><p>재원생 정보, 반, PIN, 백업 · 인쇄까지 한 화면에서 관리합니다.</p></div>' +
      '<div class="acts"><button type="button" class="btn btn--ghost btn--sm" data-act="export-json">JSON 백업</button><button type="button" class="btn btn--ghost btn--sm" data-act="import-json">JSON 복원</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="export-csv">CSV 진도</button><button type="button" class="btn btn--ink btn--sm" data-act="print-summary">요약 인쇄</button></div></div>';
    h += '<input type="file" id="importFile" accept="application/json,.json" hidden>';
    h += '<div class="table-scroll" style="margin-bottom:14px"><table class="tbl" style="min-width:760px"><thead><tr><th>이름</th><th>반</th><th>학년</th><th>PIN</th><th>어휘 레벨</th><th>완료/전체</th><th>관리</th></tr></thead><tbody>' +
      db.students.map(function (s) {
        var list = activeAssignments(s.id);
        var done = list.filter(function (a) { return statusOf(a) === 'done'; }).length;
        return '<tr><td><span class="name">' + esc(s.name) + '</span></td><td>' + esc(s.cls) + '</td><td>' + esc(s.grade) + '</td><td>••••</td><td>' + s.levelVol + '권 · ' + esc(CAT.VOCA_VOLS[s.levelVol] || '') + '</td>' +
          '<td>' + done + ' / ' + list.length + '</td>' +
          '<td><div style="display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="btn btn--ghost btn--sm" data-act="stu-edit" data-id="' + s.id + '">수정</button>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-act="view-student" data-id="' + s.id + '">화면</button>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-act="stu-del" data-id="' + s.id + '">삭제</button></div></td></tr>';
      }).join('') + '</tbody></table></div>';

    h += '<div class="settings-grid">';
    h += '<div class="set-card"><h3>재원생 추가</h3>' +
      '<div class="form-row"><label class="field"><span class="field__l">이름</span><input type="text" id="nsName" maxlength="20" autocomplete="off"></label>' +
      '<label class="field"><span class="field__l">학년</span><input type="text" id="nsGrade" maxlength="10" placeholder="예: 중2"></label></div>' +
      '<div class="form-row"><label class="field"><span class="field__l">반</span><select id="nsCls">' + db.classes.map(function (c) { return '<option value="' + esc(c.name) + '">' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span class="field__l">PIN (4자리)</span><input type="text" id="nsPin" inputmode="numeric" maxlength="4" value="1234"></label></div>' +
      '<div class="form-row"><label class="field"><span class="field__l">어휘 레벨</span><select id="nsVol">' + [1, 2, 3, 4, 5, 6].map(function (v) { return '<option value="' + v + '">' + v + '권 · ' + CAT.VOCA_VOLS[v] + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span class="field__l">학부모 호칭 (선택)</span><input type="text" id="nsParent" maxlength="30" placeholder="예: 김서연 학부모"></label></div>' +
      '<button type="button" class="btn btn--ink btn--sm" data-act="stu-add">재원생 추가</button></div>';

    h += '<div class="set-card"><h3>반 목록</h3><div class="cls-chips" style="margin:4px 0 8px">' + db.classes.map(function (c) {
      return '<span class="cls-chip">' + esc(c.name) + '<button type="button" data-act="class-del" data-name="' + esc(c.name) + '" aria-label="' + esc(c.name) + ' 삭제">×</button></span>';
    }).join('') + '</div>' +
      '<div class="row"><input type="text" id="newClass" maxlength="20" placeholder="새 반 이름 (예: 예비중2 화요일반)"><button type="button" class="btn btn--ghost btn--sm" data-act="class-add">반 추가</button></div>' +
      '<h3 style="margin-top:10px">관리자 PIN · 기본 합격 기준</h3>' +
      '<div class="row"><input type="password" id="newPin" inputmode="numeric" maxlength="4" placeholder="새 관리 PIN 4자리"><input type="password" id="newPin2" inputmode="numeric" maxlength="4" placeholder="한 번 더 입력"><button type="button" class="btn btn--ghost btn--sm" data-act="pin-save">PIN 변경</button></div>' +
      '<div class="row"><input type="number" id="setCutoff" min="10" max="100" step="5" value="' + db.settings.cutoff + '"><button type="button" class="btn btn--ghost btn--sm" data-act="cutoff-save">기본 합격 기준 저장</button></div>' +
      '<p>기본 합격 기준은 새로 출제하는 숙제에 적용됩니다. 기존 숙제는 출제 당시 기준을 유지합니다.</p></div>';

    h += '<div class="set-card"><h3>데이터 백업 · 내보내기</h3>' +
      '<p>· JSON 백업 — 학생·숙제·제출·오답·스트리크 전체를 파일 하나로 저장합니다. 다른 기기에서 JSON 복원으로 그대로 불러올 수 있습니다.</p>' +
      '<p>· CSV 진도 — 엑셀에서 바로 열리는 학생별 숙제 현황 표.</p>' +
      '<p>· 요약 인쇄 — 인쇄용 학습 현황 요약 (A4).</p>' +
      '<div class="row"><button type="button" class="btn btn--ghost btn--sm" data-act="export-json">JSON 백업</button><button type="button" class="btn btn--ghost btn--sm" data-act="import-json">JSON 복원</button><button type="button" class="btn btn--ghost btn--sm" data-act="export-csv">CSV 진도</button><button type="button" class="btn btn--ghost btn--sm" data-act="print-summary">요약 인쇄</button></div>' +
      '<button type="button" class="btn btn--danger btn--sm" data-act="reset-demo" style="align-self:flex-start">데모 데이터 초기화</button></div>';

    h += '<div class="set-card"><h3>동기화 상태</h3><p>현재: <b style="color:var(--ink)">' + esc(mode) + '</b></p>' +
      '<p>여러 기기에서 실시간으로 이어서 학습하려면 Supabase 프로젝트를 만들고 <code>learn/supabase-schema.sql</code>을 SQL Editor에서 실행한 뒤, <code>learn/supabase-config.js</code>에 프로젝트 URL과 anon key를 넣어 주세요. 키가 비어 있으면 네트워크 호출 없이 이 기기 로컬 모드로 안전하게 동작합니다.</p>' +
      '<p>교사 PIN은 <b>' + esc(db.settings.teacherPin) + '</b>으로 설정되어 있습니다.</p></div>';
    h += '</div>';
    return h;
  }

  function downloadFile(name, content, mime) {
    try {
      var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 600);
    } catch (e) { toast('내보내기에 실패했습니다.', true); }
  }
  function exportJson() {
    var copy = {};
    Object.keys(db).forEach(function (k) { copy[k] = db[k]; });
    copy.meta = { version: 1, app: 'thefirst-learn', exportedAt: new Date().toISOString() };
    downloadFile('thefirst-learn-backup-' + todayISO().replace(/-/g, '') + '.json', JSON.stringify(copy, null, 2), 'application/json;charset=utf-8');
    toast('JSON 백업 파일을 내려받았습니다.');
  }
  function exportCsv() {
    var rows = [['학생', '반', '과제', '시리즈', '마감', '상태', '테스트점수', '합격기준', '연속학습일', 'XP']];
    allActiveAssignments().forEach(function (a) {
      var s = getStudent(a.studentId); var p = getSub(a.studentId, a.id, false);
      rows.push([s ? s.name : '', s ? s.cls : '', a.title, CAT.SERIES[a.series].code, a.due, STATUS_KO[statusOf(a)], p && p.quiz ? p.quiz.score : '', a.cutoff, calcStreak(a.studentId), calcXp(a.studentId)]);
    });
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    downloadFile('thefirst-learn-progress-' + todayISO().replace(/-/g, '') + '.csv', csv, 'text/csv;charset=utf-8');
    toast('CSV 진도 파일을 내려받았습니다.');
  }
  function printSummary() {
    var list = allActiveAssignments();
    var h = '<div class="ps-head"><div><b>THE FIRST 통합 학습관 · 학습 현황 요약</b><span>' + fmtDate(todayISO(), true) + ' 기준 · 재원생 ' + db.students.length + '명 · 숙제 ' + list.length + '건</span></div><span>더퍼스트영어수학학원 · 교육은 사람이다!</span></div>';
    db.students.forEach(function (s) {
      var mine = list.filter(function (a) { return a.studentId === s.id; });
      h += '<div class="ps-stu"><h3>' + esc(s.name) + ' · ' + esc(s.cls) + ' (' + esc(s.grade) + ') — 완료 ' + mine.filter(function (a) { return statusOf(a) === 'done'; }).length + '/' + mine.length + ' · 연속 ' + calcStreak(s.id) + '일</h3>';
      h += '<table class="ps-table"><thead><tr><th>과제</th><th>마감</th><th>상태</th><th>점수</th><th>5단계</th></tr></thead><tbody>' + mine.map(function (a) {
        var p = getSub(s.id, a.id, false);
        return '<tr><td>' + esc(a.title) + '</td><td>' + a.due + '</td><td>' + STATUS_KO[statusOf(a)] + '</td><td>' + (p && p.quiz ? p.quiz.score : '—') + '</td><td>' + stepStates(a).map(function (x) { return x.bad ? '✗' : x.ok ? '✓' : '·'; }).join(' ') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    });
    h += '<div class="ps-foot"><span>테스트 합격 기준 ' + db.settings.cutoff + '점 · 소수정예 정원 6명 · 초5~고3</span><span>교육은 사람이다!</span></div>';
    $('#printSheet').innerHTML = h;
    window.print();
  }
  function handleImportFile(input) {
    var f = input.files && input.files[0]; if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      var parsed;
      try { parsed = JSON.parse(String(reader.result)); } catch (e) { toast('JSON 파일을 읽을 수 없습니다.', true); return; }
      if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.assignments)) { toast('학습관 백업 파일 형식이 아닙니다.', true); return; }
      confirmModal('백업 복원', '현재 데이터(' + db.students.length + '명 · 숙제 ' + db.assignments.length + '건)를 백업 파일(' + parsed.students.length + '명 · 숙제 ' + parsed.assignments.length + '건)로 덮어씁니다. 계속할까요?', '복원하기', true, function () {
        db = normalizeDb(parsed);
        saveDb(true);
        ui.activeAssignmentId = null; ui.quiz = null; ui.wrongQuiz = null;
        render();
        toast('백업을 복원했습니다.');
      });
      input.value = '';
    };
    reader.readAsText(f);
  }
  function openStudentEdit(sid) {
    var s = getStudent(sid); if (!s) return;
    var clsOpts = db.classes.map(function (c) { return '<option value="' + esc(c.name) + '"' + (c.name === s.cls ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
    var body = '<label class="field"><span class="field__l">이름</span><input type="text" id="edName" value="' + esc(s.name) + '" maxlength="20" autocomplete="off"></label>' +
      '<div class="form-row"><label class="field"><span class="field__l">학년</span><input type="text" id="edGrade" value="' + esc(s.grade) + '" maxlength="10"></label>' +
      '<label class="field"><span class="field__l">반</span><select id="edCls">' + clsOpts + '</select></label></div>' +
      '<div class="form-row"><label class="field"><span class="field__l">PIN (4자리)</span><input type="text" id="edPin" inputmode="numeric" maxlength="4" value="' + esc(s.pin) + '"></label>' +
      '<label class="field"><span class="field__l">어휘 레벨</span><select id="edVol">' + [1, 2, 3, 4, 5, 6].map(function (v) { return '<option value="' + v + '"' + (v === +s.levelVol ? ' selected' : '') + '>' + v + '권 · ' + CAT.VOCA_VOLS[v] + '</option>'; }).join('') + '</select></label></div>' +
      '<label class="field"><span class="field__l">학부모 호칭 (선택)</span><input type="text" id="edParent" value="' + esc(s.parent || '') + '" maxlength="30"></label>';
    openModal('학생 정보 수정 · ' + s.name, body,
      '<button type="button" class="btn btn--ghost" data-act="modal-close">취소</button><button type="button" class="btn btn--orange" data-act="modal-confirm">저장</button>',
      function () {
        var name = $('#edName').value.trim();
        var pin = $('#edPin').value.trim();
        if (!name) { toast('이름을 입력해 주세요.', true); return false; }
        if (!/^\d{4}$/.test(pin)) { toast('PIN은 4자리 숫자로 정해 주세요.', true); return false; }
        if (db.students.some(function (x) { return x.id !== s.id && x.name === name; })) { toast('같은 이름의 학생이 이미 있습니다.', true); return false; }
        s.name = name;
        s.grade = $('#edGrade').value.trim() || s.grade;
        s.cls = $('#edCls').value;
        s.pin = pin;
        s.levelVol = +$('#edVol').value;
        s.parent = $('#edParent').value.trim();
        saveDb(); renderTeacherMain(); toast('학생 정보를 저장했습니다.');
        return true;
      });
  }
  function deleteStudent(sid) {
    var s = getStudent(sid); if (!s) return;
    confirmModal('학생 삭제', esc(s.name) + ' 학생을 삭제합니다.<br>이 학생의 숙제 · 제출 기록 · 오답 노트 · 연속 학습 로그가 함께 삭제되며 되돌릴 수 없습니다.', '삭제', true, function () {
      db.students = db.students.filter(function (x) { return x.id !== sid; });
      var aids = {};
      db.assignments.forEach(function (a) { if (a.studentId === sid) aids[a.id] = true; });
      db.assignments = db.assignments.filter(function (a) { return a.studentId !== sid; });
      db.submissions = db.submissions.filter(function (x) { return x.studentId !== sid; });
      db.wrongNotes = db.wrongNotes.filter(function (x) { return x.studentId !== sid; });
      db.streakLogs = db.streakLogs.filter(function (x) { return x.studentId !== sid; });
      delete db.drafts[sid];
      saveDb(); renderTeacherMain(); toast(s.name + ' 학생을 삭제했습니다.');
    });
  }
  function addStudent() {
    var name = ($('#nsName').value || '').trim();
    var grade = ($('#nsGrade').value || '').trim() || '미지정';
    var cls = $('#nsCls').value;
    var pin = ($('#nsPin').value || '').trim();
    var vol = +$('#nsVol').value || 1;
    var parent = ($('#nsParent').value || '').trim();
    if (!name) { toast('이름을 입력해 주세요.', true); return; }
    if (db.students.some(function (x) { return x.name === name; })) { toast('같은 이름의 학생이 이미 있습니다.', true); return; }
    if (!/^\d{4}$/.test(pin)) { toast('PIN은 4자리 숫자로 정해 주세요.', true); return; }
    db.students.push({ id: uid('s'), name: name, grade: grade, cls: cls, pin: pin, parent: parent, levelVol: vol, joinedAt: todayISO() });
    saveDb(); renderTeacherMain(); toast(name + ' 학생을 추가했습니다. (PIN ' + pin + ')');
  }
  function addClass() {
    var name = ($('#newClass').value || '').trim();
    if (!name) { toast('반 이름을 입력해 주세요.', true); return; }
    if (db.classes.some(function (c) { return c.name === name; })) { toast('이미 있는 반입니다.', true); return; }
    db.classes.push({ id: uid('c'), name: name });
    saveDb(); renderTeacherMain(); toast(name + ' 반을 추가했습니다.');
  }
  function deleteClass(name) {
    var n = db.students.filter(function (s) { return s.cls === name; }).length;
    if (n) { toast('이 반에 소속된 재원생이 ' + n + '명 있어 삭제할 수 없습니다. 학생의 반을 먼저 옮겨 주세요.', true); return; }
    confirmModal('반 삭제', '<b>' + esc(name) + '</b> 반을 삭제할까요?', '삭제', true, function () {
      db.classes = db.classes.filter(function (c) { return c.name !== name; });
      saveDb(); renderTeacherMain(); toast('반을 삭제했습니다.');
    });
  }
  function savePin() {
    var p1 = ($('#newPin').value || '').trim();
    var p2 = ($('#newPin2').value || '').trim();
    if (!/^\d{4}$/.test(p1)) { toast('새 관리 PIN은 4자리 숫자로 정해 주세요.', true); return; }
    if (p1 !== p2) { toast('두 입력값이 일치하지 않습니다.', true); return; }
    db.settings.teacherPin = p1;
    saveDb(); renderTeacherMain(); toast('관리자 PIN을 변경했습니다.');
  }
  function saveCutoff() {
    var v = parseInt($('#setCutoff').value, 10);
    if (!(v >= 10 && v <= 100)) { toast('합격 기준은 10 ~ 100 사이로 정해 주세요.', true); return; }
    db.settings.cutoff = v;
    saveDb(); renderTeacherMain(); toast('기본 합격 기준을 ' + v + '점으로 저장했습니다.');
  }

  /* ---------------------------------------------------------
     이벤트 · 액션
  --------------------------------------------------------- */
  var ACTIONS = {
    'login-tab': function (el) { switchLoginTab(el.dataset.tab); },
    'pick-student': function (el) {
      var s = getStudent(el.dataset.id); if (!s) return;
      $('#loginName').value = s.name;
      $$('#loginStudents .pick').forEach(function (b) { b.classList.toggle('is-on', b.dataset.id === s.id); });
      $('#loginErr').hidden = true;
      var pinEl = $('#loginPin'); if (pinEl) pinEl.focus();
    },
    'login-student': function () {
      var name = ($('#loginName').value || '').trim();
      var pin = ($('#loginPin').value || '').trim();
      var s = db.students.filter(function (x) { return x.name === name; })[0];
      if (!s) { setLoginErr('이름을 먼저 선택하거나 정확히 입력해 주세요.'); return; }
      if (pin.length !== 4 || pin !== String(s.pin)) { setLoginErr('PIN이 올바르지 않습니다. (체험용 PIN 1234)'); return; }
      loginStudent(s.id);
    },
    'login-teacher': function () { loginTeacher(($('#loginTpin').value || '').trim()); },
    'modal-close': function () { closeModal(); },
    'modal-confirm': function () {
      if (!modalConfirmFn) { closeModal(); return; }
      var ok = modalConfirmFn();
      if (ok === false) return;
      closeModal();
    },
    'snav': function (el) {
      stopSpeech();
      if (ui.wrongQuiz) ui.wrongQuiz = null;
      ui.studentTab = el.dataset.tab;
      if (el.dataset.tab === 'quiz') { stopQuizTimer(); }
      renderStudentApp();
      window.scrollTo(0, 0);
    },
    'open-assign': function (el) {
      stopSpeech();
      ui.activeAssignmentId = el.dataset.id;
      ui.studentTab = el.dataset.step || 'video';
      if (ui.studentTab === 'quiz') stopQuizTimer();
      renderStudentApp();
      window.scrollTo(0, 0);
    },
    'goto-step': function (el) {
      stopSpeech();
      ui.studentTab = el.dataset.step;
      if (ui.studentTab === 'quiz') stopQuizTimer();
      renderStudentApp();
      window.scrollTo(0, 0);
    },
    'video-chapter': function (el) {
      var a = pickActiveAssignment(); if (!a) return;
      if (!ui.videoCurrent) ui.videoCurrent = {};
      ui.videoCurrent[a.id] = +el.dataset.i;
      var seen = getSeenMap(a); seen[+el.dataset.i] = true;
      rerenderKeepScroll();
    },
    'tts-chapter': function (el) {
      var a = pickActiveAssignment(); if (!a) return;
      var sb = H.storyboard(a.unitKey);
      var i = +el.dataset.i;
      var ch = sb.chapters[i]; if (!ch) return;
      var seen = getSeenMap(a); seen[i] = true;
      speak(ch.text + (ch.en ? ' ' + ch.en : ''), { lang: 'ko-KR', rate: 1 });
      rerenderKeepScroll();
    },
    'video-complete': function () {
      var s = currentStudent(); var a = pickActiveAssignment(); if (!a) return;
      var p = getSub(s.id, a.id, true);
      if (!p.video) { p.video = true; addXp(s.id, 20); saveDb(); }
      var vno = myVideoNo(a);
      if (vno) { var wm = videoWatchMap(); if (!wm[vno]) { wm[vno] = Date.now(); saveDb(); } }
      rerenderKeepScroll();
      toast('1지문 1영상 단계 완료! 다음은 단어 카드입니다.');
    },
    'gvid-pick': function (el) {
      var a = pickActiveAssignment(); if (!a) return;
      stopSpeech();
      var u = +el.dataset.u;
      if (!ui.videoUnit) ui.videoUnit = {};
      ui.videoUnit[a.id] = u;
      rerenderKeepScroll();
    },
    'gvid-watch': function (el) {
      var a = pickActiveAssignment(); if (!a) return;
      var v = H.b1Video(+el.dataset.u); if (!v) return;
      var wm = videoWatchMap();
      wm[v.no] = Date.now();
      saveDb();
      rerenderKeepScroll();
      toast('UNIT ' + v.no + ' · ' + v.title + ' 시청 완료로 표시했습니다.');
    },
    'card-flip': function () { ui.cards.flipped = !ui.cards.flipped; rerenderKeepScroll(); },
    'card-speak': function (el) { speak(el.dataset.word, { lang: 'en-US', rate: 0.95 }); },
    'idiom-speak': function (el) { speak(el.dataset.text, { lang: 'en-US', rate: 0.95 }); },
    'card-bucket': function (el) {
      var s = currentStudent(); var a = pickActiveAssignment(); if (!a) return;
      var p = getSub(s.id, a.id, true);
      var vol = ui.cards.vol, day = ui.cards.day, idx = ui.cards.idx;
      var key = 'v' + vol + ':d' + day + ':' + idx;
      var was = cardsDone(p);
      p.cards[key] = el.dataset.b;
      addXp(s.id, 2);
      if (ui.cards.idx < 39) ui.cards.idx++;
      ui.cards.flipped = false;
      saveDb(true);
      rerenderKeepScroll();
      if (!was && cardsDone(p)) toast('단어 카드 단계 완료! 20개 이상 확인했습니다.');
    },
    'card-nav': function (el) {
      var d = +el.dataset.dir;
      ui.cards.idx = Math.max(0, Math.min(39, ui.cards.idx + d));
      ui.cards.flipped = false;
      rerenderKeepScroll();
    },
    'cards-retry': function () { delete vocaLoadFailed[ui.cards.vol]; renderStudentMain(); },
    'quiz-retry': function () { var a = pickActiveAssignment(); if (a) delete vocaLoadFailed[cardSource(a).vol]; ui.quiz = null; renderStudentMain(); },
    'wb-tab': function (el) { ui.wbTab = el.dataset.tab; rerenderKeepScroll(); },
    'reveal-model': function (el) {
      var id = el.dataset.id;
      ui.reveal['r:' + id] = !ui.reveal['r:' + id];
      rerenderKeepScroll();
    },
    'tf-set': function (el) {
      var s = currentStudent(); if (!s) return;
      var d = getDraft(s.id);
      d.reading['tf:' + el.dataset.i] = el.dataset.v;
      saveDb(true); rerenderKeepScroll();
    },
    'grade-reading': function () { gradeReading(); },
    'blk-add': function (el) {
      var s = currentStudent(); if (!s) return;
      var d = getDraft(s.id); var st = d.writing;
      st.blocks = st.blocks || {};
      var key = 'A:' + el.dataset.i;
      var arr = st.blocks[key] || (st.blocks[key] = []);
      arr.push(+el.dataset.di);
      if (st.checked) delete st.checked[key];
      saveDb(true); rerenderKeepScroll();
    },
    'blk-remove': function (el) {
      var s = currentStudent(); if (!s) return;
      var d = getDraft(s.id); var st = d.writing;
      st.blocks = st.blocks || {};
      var key = 'A:' + el.dataset.i;
      var arr = st.blocks[key] || [];
      arr.splice(+el.dataset.pos, 1);
      if (st.checked) delete st.checked[key];
      saveDb(true); rerenderKeepScroll();
    },
    'blk-clear': function (el) {
      var s = currentStudent(); if (!s) return;
      var d = getDraft(s.id); var st = d.writing;
      st.blocks = st.blocks || {};
      var key = 'A:' + el.dataset.i;
      st.blocks[key] = [];
      if (st.checked) delete st.checked[key];
      saveDb(true); rerenderKeepScroll();
    },
    'w-check': function (el) { wCheck(el.dataset.part, +el.dataset.i); },
    'w-toggle-check': function (el) {
      var s = currentStudent(); if (!s) return;
      var d = getDraft(s.id); var st = d.writing;
      st.checks = st.checks || {};
      var k = 'D:' + el.dataset.i;
      st.checks[k] = !st.checks[k];
      saveDb(true); rerenderKeepScroll();
    },
    'grade-writing': function () { gradeWriting(); },
    'listen-play-all': function () {
      var L = CAT.LISTENING.u01;
      speakDialog(L.script, ui.listenRate || 1);
      toast('대화를 ' + (ui.listenRate || 1).toFixed(1) + 'x 속도로 재생합니다.');
    },
    'listen-speed': function (el) {
      ui.listenRate = parseFloat(el.dataset.rate) || 1;
      rerenderKeepScroll();
    },
    'listen-mask': function () { ui.listenMasked = !ui.listenMasked; rerenderKeepScroll(); },
    'listen-stop': function () { stopSpeech(); },
    'listen-opt': function (el) {
      var s = currentStudent(); if (!s) return;
      var d = getDraft(s.id); var st = d.listening;
      st['set' + el.dataset.set + ':' + el.dataset.q] = +el.dataset.i;
      saveDb(true); rerenderKeepScroll();
    },
    'dict-play': function (el) {
      var L = CAT.LISTENING.u01;
      var item = L.dictation[+el.dataset.i]; if (!item) return;
      speak(item.text, { lang: 'en-US', rate: ui.listenRate || 1 });
    },
    'dict-check': function (el) { dictCheck(+el.dataset.i); },
    'shadow-play': function (el) {
      var L = CAT.LISTENING.u01;
      var i = +el.dataset.i; var ln = L.script[i]; if (!ln) return;
      speak(ln.text, { lang: 'en-US', rate: ui.listenRate || 1, voiceIndex: ln.who === 'Jun' ? 1 : 0 });
    },
    'shadow-toggle': function (el) {
      var s = currentStudent(); if (!s) return;
      var d = getDraft(s.id); var st = d.listening;
      st.sh = st.sh || {};
      var k = 'S:' + el.dataset.i;
      st.sh[k] = !st.sh[k];
      saveDb(true); rerenderKeepScroll();
    },
    'grade-listening': function () { gradeListening(); },
    'quiz-opt': function (el) {
      if (!ui.quiz || ui.quiz.submitted) return;
      ui.quiz.answers[+el.dataset.q] = +el.dataset.i;
      rerenderKeepScroll();
    },
    'quiz-submit': function () { submitQuiz(); },
    'quiz-timer-toggle': function () { quizTimerToggle(); },
    'quiz-restart': function () { quizRestart(); },
    'notes-filter': function (el) { ui.notesFilter = el.dataset.aid || null; rerenderKeepScroll(); },
    'notes-requiz-start': function (el) { startWrongQuiz(el.dataset.aid || null); },
    'notes-requiz-again': function () { startWrongQuiz(ui.wrongQuiz ? ui.wrongQuiz.aid : null); },
    'notes-requiz-close': function () { ui.wrongQuiz = null; rerenderKeepScroll(); },
    'rq-opt': function (el) {
      if (!ui.wrongQuiz || ui.wrongQuiz.result) return;
      ui.wrongQuiz.answers[ui.wrongQuiz.idx] = +el.dataset.i;
      rerenderKeepScroll();
    },
    'rq-submit': function () { rqSubmit(); },
    'notes-master': function (el) {
      var n = db.wrongNotes.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!n) return;
      n.mastered = true;
      saveDb(); rerenderKeepScroll();
      toast('mastered 처리했습니다.');
    },
    'tnav': function (el) {
      ui.teacherTab = el.dataset.tab;
      renderTeacherApp();
      window.scrollTo(0, 0);
    },
    'view-student': function (el) { viewStudent(el.dataset.id); },
    'reassign-one': function (el) { reassignOne(el.dataset.id); },
    'reassign-group': function (el) { reassignGroup(el.dataset.key); },
    'as-series': function (el) {
      ui.as.series = el.dataset.s;
      if (ui.as.series === 'grammar') { ui.as.unit = ui.as.unit || 1; }
      renderTeacherMain();
    },
    'as-class': function (el) {
      var cls = el.dataset.cls;
      var members = db.students.filter(function (s) { return s.cls === cls; }).map(function (s) { return s.id; });
      var allOn = members.length && members.every(function (id) { return ui.as.selected[id]; });
      members.forEach(function (id) { if (allOn) delete ui.as.selected[id]; else ui.as.selected[id] = true; });
      rerenderTeacherKeepScroll();
    },
    'as-student': function (el) {
      var id = el.dataset.id;
      if (ui.as.selected[id]) delete ui.as.selected[id]; else ui.as.selected[id] = true;
      rerenderTeacherKeepScroll();
    },
    'as-submit': function () { asSubmit(); },
    'report-copy': function (el) {
      var s = getStudent(el.dataset.id); if (!s) return;
      copyText(buildReport(s), s.name + ' 학부모님 카톡 리포트를 복사했습니다.');
    },
    'report-preview': function (el) {
      var s = getStudent(el.dataset.id); if (!s) return;
      openModal(s.name + ' 학부모 카톡 리포트', '<textarea id="reportText" readonly>' + esc(buildReport(s)) + '</textarea>',
        '<button type="button" class="btn btn--ghost" data-act="modal-close">닫기</button>' +
        '<button type="button" class="btn btn--orange" data-act="report-copy" data-id="' + s.id + '">카톡 문구 복사</button>');
      var ta = $('#reportText'); if (ta) { ta.style.minHeight = '300px'; ta.focus(); ta.setSelectionRange(0, 0); }
    },
    'stu-add': function () { addStudent(); },
    'stu-edit': function (el) { openStudentEdit(el.dataset.id); },
    'stu-del': function (el) { deleteStudent(el.dataset.id); },
    'class-add': function () { addClass(); },
    'class-del': function (el) { deleteClass(el.dataset.name); },
    'pin-save': function () { savePin(); },
    'cutoff-save': function () { saveCutoff(); },
    'reset-demo': function () {
      confirmModal('데모 데이터 초기화', '학생 · 숙제 · 학습 기록을 모두 지우고 처음 데모 상태로 되돌립니다. 이 기기의 저장 데이터가 초기화됩니다.', '초기화', true, function () { resetDemo(); });
    },
    'export-json': function () { exportJson(); },
    'import-json': function () { var f = $('#importFile'); if (f) f.click(); },
    'export-csv': function () { exportCsv(); },
    'print-summary': function () { printSummary(); }
  };

  /* ---------------------------------------------------------
     세션 저장 · 이벤트 바인딩 · 시작
  --------------------------------------------------------- */
  function loadSession() {
    try {
      var raw = sessionStorage.getItem(SESS_KEY);
      session = raw ? JSON.parse(raw) : { role: null };
    } catch (e) { session = { role: null }; }
    if (!session || typeof session !== 'object') session = { role: null };
    if (session.role === 'student' && !db.students.some(function (s) { return s.id === session.studentId; })) session = { role: null };
    if (session.role !== 'student' && session.role !== 'teacher') session = { role: null };
  }
  function saveSession() {
    try { sessionStorage.setItem(SESS_KEY, JSON.stringify(session)); } catch (e) {}
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t) return;
      var act = t.getAttribute('data-act');
      if (t.tagName === 'BUTTON' || t.tagName === 'A') e.preventDefault();
      var fn = ACTIONS[act];
      if (fn) {
        try { fn(t, e); }
        catch (err) { console.error('action failed:', act, err); toast('처리 중 문제가 발생했습니다.', true); }
      }
    });
    document.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !el.matches) return;
      if (el.matches('[data-draft]')) setDraftValue(el.dataset.draft, el.dataset.field, el.value);
      else if (el.matches('[data-spell]')) { if (ui.quiz) ui.quiz.answers[+el.dataset.spell] = el.value; }
      else if (el.matches('[data-rqspell]')) {
        if (ui.wrongQuiz) ui.wrongQuiz.answers[ui.wrongQuiz.idx] = el.value;
        var btn = document.querySelector('[data-act="rq-submit"]');
        if (btn) btn.disabled = !el.value.trim();
      }
      else if (el.matches('[data-as="note"]')) ui.as.note = el.value;
    });
    document.addEventListener('change', function (e) {
      var el = e.target; if (!el) return;
      if (el.id === 'cardsVol') { ui.cards.vol = +el.value; ui.cards.idx = 0; ui.cards.flipped = false; renderStudentMain(); return; }
      if (el.id === 'cardsDay') { ui.cards.day = +el.value; ui.cards.idx = 0; ui.cards.flipped = false; renderStudentMain(); return; }
      if (el.id === 'previewStudent') { viewStudent(el.value); return; }
      if (el.id === 'importFile') { handleImportFile(el); return; }
      if (el.matches && el.matches('[data-draft]')) { setDraftValue(el.dataset.draft, el.dataset.field, el.value); return; }
      if (el.matches && el.matches('[data-as]')) {
        var f = el.dataset.as;
        ui.as[f] = (f === 'vol' || f === 'day' || f === 'unit' || f === 'cutoff') ? +el.value : el.value;
        if (f === 'vol' || f === 'day' || f === 'book' || f === 'unit') rerenderTeacherKeepScroll();
        return;
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || session.role) return;
      var id = e.target && e.target.id;
      if (ui.loginTab === 'student' && (id === 'loginName' || id === 'loginPin')) {
        e.preventDefault();
        var p = $('#loginPin');
        if (id === 'loginName' && p && !p.value) { p.focus(); return; }
        ACTIONS['login-student']();
      } else if (ui.loginTab === 'teacher' && id === 'loginTpin') {
        e.preventDefault();
        ACTIONS['login-teacher']();
      }
    });
    document.addEventListener('toggle', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('wordlist')) ui.cards.showList = e.target.open;
    }, true);
    /* 영상이 끝까지 재생되면(ended는 버블하지 않아 캐시처로 받는다) 시청 완료 처리 */
    document.addEventListener('ended', function (e) {
      var v = e.target;
      if (!v || v.id !== 'b1Video') return;
      var a = pickActiveAssignment(); var s = currentStudent();
      if (!a || !s) return;
      var no = v.getAttribute('data-unit');
      var info = H.b1Video(+no); if (!info) return;
      var wm = videoWatchMap();
      var first = !wm[no];
      wm[no] = Date.now();
      var done = false;
      if (v.getAttribute('data-mine') === '1') {
        var p = getSub(s.id, a.id, true);
        if (!p.video) { p.video = true; addXp(s.id, 20); done = true; }
      }
      saveDb();
      rerenderKeepScroll();
      if (done) toast('UNIT ' + no + ' · ' + info.title + ' 영상 시청 완료! 1지문 1영상 단계를 마쳤습니다.');
      else if (first) toast('UNIT ' + no + ' · ' + info.title + ' 영상을 다 봤어요. 시청 완료로 표시했습니다.');
      else if (v.getAttribute('data-mine') === '1') toast('UNIT ' + no + ' · ' + info.title + ' 시청 완료!');
    }, true);
    $('#btnLogout').addEventListener('click', logout);
    $('#btnRole').addEventListener('click', roleSwitch);
    $('#btnTheme').addEventListener('click', toggleTheme);
    $('#brandHome').addEventListener('click', function () {
      if (!session.role) return;
      if (session.role === 'student') { ui.studentTab = 'home'; ui.quiz = null; renderStudentApp(); }
      else { ui.teacherTab = 'dashboard'; renderTeacherApp(); }
      window.scrollTo(0, 0);
    });
  }

  function init() {
    db = loadDb();
    loadSession();
    applyTheme();
    refreshVoices();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.onvoiceschanged = refreshVoices; } catch (e) {}
    }
    bindEvents();
    if (window.LearnSync && window.LearnSync.isCloud()) {
      window.LearnSync.pull().then(function (snap) {
        if (snap && snap.students && snap.students.length) {
          db = normalizeDb({
            meta: { version: 1, updatedAt: Date.now() },
            classes: snap.classes, students: snap.students, assignments: snap.assignments,
            submissions: snap.submissions, wrongNotes: snap.wrong_notes, streakLogs: snap.streak_logs,
            drafts: db.drafts, settings: db.settings
          });
          saveDb(true);
          if (session.role) render();
        }
      }).catch(function (e) { console.warn('cloud pull failed — local mode', e); });
    }
    render();
  }

  init();

})();
