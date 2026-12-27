/* 미리보기(2026-12-27) 공용 스크립트 — 하위 페이지용: 드로어, 무료 진단 드롭다운, 스크롤 노출, 연도 */
(function(){
  'use strict';
  var $  = function(s, el){ return (el || document).querySelector(s); };
  var $$ = function(s, el){ return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* 드로어 */
  var burger = $('#burger');
  var drawer = $('#drawer');
  if (burger && drawer){
    function closeDrawer(){
      drawer.classList.remove('is-open');
      burger.setAttribute('aria-expanded','false');
      burger.setAttribute('aria-label','메뉴 열기');
      document.body.classList.remove('no-scroll');
    }
    burger.addEventListener('click', function(){
      if (drawer.classList.contains('is-open')){ closeDrawer(); return; }
      drawer.classList.add('is-open');
      burger.setAttribute('aria-expanded','true');
      burger.setAttribute('aria-label','메뉴 닫기');
      document.body.classList.add('no-scroll');
    });
    drawer.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('a')) closeDrawer(); });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape' && drawer.classList.contains('is-open')){ closeDrawer(); burger.focus(); }
    });
  }

  /* 무료 진단 드롭다운 */
  var drops = $$('.nav-drop');
  drops.forEach(function(d){
    var btn = $('.nav-drop__btn', d);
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
        var btn = $('.nav-drop__btn', d);
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    });
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape'){
      drops.forEach(function(d){
        d.classList.remove('is-open');
        var btn = $('.nav-drop__btn', d);
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    }
  });

  /* 헤더 상태 */
  var header = $('#siteHeader');
  if (header){
    var onScroll = function(){ header.classList.toggle('is-scrolled', (window.pageYOffset || 0) > 24); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 스크롤 등장 */
  var revealEls = $$('.reveal');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (revealEls.length){
    if (!reduceMotion && 'IntersectionObserver' in window){
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(en){
          if (en.isIntersecting){ en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      revealEls.forEach(function(el){ io.observe(el); });
    } else {
      revealEls.forEach(function(el){ el.classList.add('is-in'); });
    }
  }

  /* 과목 탭 (about 페이지 수업 프로그램) */
  var tabs = $$('.tab');
  if (tabs.length){
    var panels = $$('.panel');
    function selectTab(btn){
      tabs.forEach(function(t){
        var on = t === btn;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function(p){ p.classList.toggle('is-active', p.id === 'panel-' + btn.dataset.tab); });
      $$('.panel.is-active .reveal').forEach(function(el){ el.classList.add('is-in'); });
    }
    tabs.forEach(function(btn){
      btn.addEventListener('click', function(){ selectTab(btn); });
      btn.addEventListener('keydown', function(e){
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){
          e.preventDefault();
          var i = tabs.indexOf(btn);
          var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          next.focus(); selectTab(next);
        }
      });
    });
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
