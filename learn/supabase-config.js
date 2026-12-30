/* =========================================================
   THE FIRST 통합 학습관 — 동기화 어댑터
   · 기본값: LOCAL_MODE (브라우저 localStorage에 저장, 네트워크 호출 0)
   · 아래 SUPABASE_URL / SUPABASE_ANON_KEY 를 채우면 자동으로 클라우드 동기화 모드로 전환
   · 백엔드 준비: Supabase 프로젝트 → SQL Editor 에 supabase-schema.sql 붙여넣고 실행
   ========================================================= */
window.LEARN_SUPABASE = {
  url: '',            // 예: 'https://xxxxx.supabase.co'
  anonKey: ''         // 예: 'eyJhbGciOi...' (anon public key)
};

window.LearnSync = (function () {
  'use strict';

  var cfg = window.LEARN_SUPABASE || {};
  var URL = String(cfg.url || '').replace(/\/+$/, '');
  var KEY = String(cfg.anonKey || '');
  var TABLES = ['classes', 'students', 'assignments', 'submissions', 'wrong_notes', 'streak_logs'];

  function isCloud() {
    return !!(/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(URL) && KEY.length > 20);
  }

  function headers(extra) {
    var h = {
      'apikey': KEY,
      'Authorization': 'Bearer ' + KEY,
      'Content-Type': 'application/json'
    };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) h[k] = extra[k];
    return h;
  }

  function toRow(table, rec) {
    var id = String(rec.id);
    var row = { id: id, data: rec, updated_at: new Date().toISOString() };
    if (table === 'students') row.class_name = rec.cls || null;
    if (table === 'assignments') { row.student_id = rec.studentId || null; row.series = rec.series || null; }
    if (table === 'submissions') { row.student_id = rec.studentId || null; row.assignment_id = rec.assignmentId || null; }
    if (table === 'wrong_notes') { row.student_id = rec.studentId || null; row.assignment_id = rec.assignmentId || null; }
    if (table === 'streak_logs') row.student_id = rec.studentId || null;
    return row;
  }

  /* 클라우드에서 6개 테이블 전체를 읽어 스냅샷으로 돌려준다. 로컬 모드면 null */
  function pull() {
    if (!isCloud()) return Promise.resolve(null);
    var out = {};
    var chain = Promise.resolve();
    TABLES.forEach(function (t) {
      chain = chain.then(function () {
        return fetch(URL + '/rest/v1/' + t + '?select=id,data&limit=5000', { headers: headers() })
          .then(function (r) {
            if (!r.ok) throw new Error(t + ' ' + r.status);
            return r.json();
          })
          .then(function (rows) {
            out[t] = (rows || []).map(function (x) { return x.data; }).filter(Boolean);
          });
      });
    });
    return chain.then(function () { return out; });
  }

  /* 테이블 전체를 지우고 현재 스냅샷으로 덮어쓴다 (학원 규모 데이터: 수백 행 — 초 단위) */
  function pushAll(snapshot) {
    if (!isCloud()) return Promise.resolve(false);
    var chain = Promise.resolve();
    TABLES.forEach(function (t) {
      var rows = (snapshot[t] || []).map(function (rec) { return toRow(t, rec); });
      chain = chain.then(function () {
        return fetch(URL + '/rest/v1/' + t + '?id=not.is.null', { method: 'DELETE', headers: headers() })
          .then(function (r) { if (!r.ok) throw new Error('delete ' + t + ' ' + r.status); })
          .then(function () {
            if (!rows.length) return null;
            return fetch(URL + '/rest/v1/' + t, {
              method: 'POST',
              headers: headers({ 'Prefer': 'return=minimal' }),
              body: JSON.stringify(rows)
            }).then(function (r) { if (!r.ok) throw new Error('insert ' + t + ' ' + r.status); });
          });
      });
    });
    return chain.then(function () { return true; });
  }

  function upsert(table, rec) {
    if (!isCloud()) return Promise.resolve(false);
    return fetch(URL + '/rest/v1/' + table + '?on_conflict=id', {
      method: 'POST',
      headers: headers({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify(toRow(table, rec))
    }).then(function (r) { if (!r.ok) throw new Error(table + ' ' + r.status); return true; });
  }

  function remove(table, id) {
    if (!isCloud()) return Promise.resolve(false);
    return fetch(URL + '/rest/v1/' + table + '?id=eq.' + encodeURIComponent(String(id)), {
      method: 'DELETE', headers: headers()
    }).then(function (r) { if (!r.ok) throw new Error(table + ' ' + r.status); return true; });
  }

  return {
    tables: TABLES,
    isCloud: isCloud,
    pull: pull,
    pushAll: pushAll,
    upsert: upsert,
    remove: remove
  };
})();
