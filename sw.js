/* 더퍼스트영어수학학원 서비스워커
   - 정적 자산은 캐시에서 먼저 응답하고 뒤에서 갱신
   - HTML(문서)은 네트워크 우선, 실패할 때만 캐시로 대체 (매일 바뀌는 내용이 묻히지 않도록)
   - /admin/ 은 캐시하지 않음
*/
'use strict';

var VERSION = 'thefirst-v1.0.0';
var CACHE = 'thefirst-static-v2.43';

var PRECACHE = [
  '/',
  '/about/',
  '/analysis/',
  '/news/',
  '/results/',
  '/winter/',
  '/schools/',
  '/matching/',
  '/fit/',
  '/major/',
  '/voca/',
  '/learn/',
  '/manifest.webmanifest',
  '/assets/pages-20261213.css',
  '/assets/matching-20261213.css',
  '/assets/fit-20261213.css',
  '/assets/report-20261217.css',
  '/assets/hits-20261217.css',
  '/assets/v2-20261227.css',
  '/assets/preview-20261227.css',
  '/assets/ticker-20261230.css',
  '/assets/logo-thefirst.png',
  '/assets/logo-touch-180.png',
  '/assets/icon-192.png',
  '/assets/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(
        PRECACHE.map(function (url) {
          /* 한 파일이 실패해도 설치 자체는 끝나도록 개별 처리 */
          return cache.add(new Request(url, { cache: 'reload' })).catch(function () { return null; });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) {
          return key.indexOf('thefirst-') === 0 && key !== CACHE;
        }).map(function (key) {
          return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isCacheableAsset(url) {
  return /\.(css|js|png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf)$/i.test(url.pathname);
}

function networkFirst(request) {
  /* 문서는 HTTP 캐시를 건너뛰고 항상 서버에 확인해, 배포 직후에도 이전 화면이 보이지 않게 한다. */
  return fetch(request, { cache: 'no-store', credentials: 'same-origin' }).then(function (response) {
    if (response && response.ok && response.type === 'basic') {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) { cache.put(request, copy); }).catch(function () {});
    }
    return response;
  }).catch(function () {
    return caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return caches.match('/');
    }).then(function (fallback) {
      if (fallback) return fallback;
      return new Response(
        '<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>더퍼스트영어수학학원</title><body style="margin:0;font-family:sans-serif;background:#141414;color:#fff;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px"><div><p style="letter-spacing:.2em;font-size:12px;color:#F37021">THE FIRST</p><h1 style="font-size:20px;line-height:1.6">지금은 연결이 원활하지 않습니다.</h1><p style="font-size:14px;color:#c9d0dd">전화 <a style="color:#FFB98C" href="tel:032-710-0870">032-710-0870</a>으로 문의해 주세요.</p></div></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    });
  });
}

function staleWhileRevalidate(request) {
  return caches.match(request, { ignoreSearch: true }).then(function (cached) {
    var network = fetch(request).then(function (response) {
      if (response && response.ok && response.type === 'basic') {
        var copy = response.clone();
        caches.open(CACHE).then(function (cache) { cache.put(request, copy); }).catch(function () {});
      }
      return response;
    }).catch(function () {
      return cached;
    });
    return cached || network;
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;

  if (request.method !== 'GET') return;

  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/admin/') === 0) return;
  /* 영상(.mp4)은 서비스워커가 가로채지 않는다 — iOS Safari·Android Chrome의 Range 스트리밍을 그대로 서버에서 받도록 */
  if (/\.(mp4|m4v|webm|mov)$/i.test(url.pathname)) return;
  if (request.headers.get('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  if (isCacheableAsset(url)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

/* 새 버전을 바로 적용하고 싶을 때 페이지에서 보내는 메시지 */
self.addEventListener('message', function (event) {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
