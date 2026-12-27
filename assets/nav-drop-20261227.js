/* 미리보기(2026-12-27) — 무료 진단 드롭다운 (하위 기존 페이지 공용) */
(function(){
  'use strict';
  var drops = Array.prototype.slice.call(document.querySelectorAll('.nav-drop'));
  if (!drops.length) return;
  drops.forEach(function(d){
    var btn = d.querySelector('.nav-drop__btn');
    if (!btn) return;
    btn.addEventListener('click', function(e){
      e.stopPropagation();
      var open = d.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  document.addEventListener('click', function(e){
    drops.forEach(function(d){
      if (!d.contains(e.target)){
        d.classList.remove('is-open');
        var btn = d.querySelector('.nav-drop__btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    });
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape'){
      drops.forEach(function(d){
        d.classList.remove('is-open');
        var btn = d.querySelector('.nav-drop__btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    }
  });
})();
