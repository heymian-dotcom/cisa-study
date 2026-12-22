
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = 'd3bdad38e982e7f5';
const UI_BUILD = '54dad172cfa7091d';
const CACHE_PREFIX = 'cisa-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v1-' + REVISION;
const ASSETS = {"adaptive.js":"sha256-b1zgozJcsLMJLN6Z8TULyGiqxm3h3dncELAbNv6ssHo=","apple-touch-icon.png":"sha256-toTpBSaQ/Glmzt7Gj9o+LlTX8Du0ANwmmcgMeJ4GGPo=","board.js":"sha256-AP4GNrB38xH8UMvmka5OqnONg1hvGEHXgQZeZ49KYuI=","calculator.js":"sha256-t+vh2JhHZ6S2TAltL9wI6gwVrirpQKqJj/dV+eK1Y10=","calendar.js":"sha256-+yN6W0UEgzxnRD7pocJPPaAq9rueJg/ea4SZj1TgZO4=","cloud.js":"sha256-kTYaz1jGwOtwZzLxNC8Q8jCIQAdS34fazHJA+xkCPE0=","coach.js":"sha256-GkTT12S0y5KHpYQ+j6VBFeT58oY37mgmz+qpwK8+16c=","content/bank-1.js":"sha256-T9ur3viGvAIxEuTzziDIEH8+C3ycNsJ8Qu5Cg5jZZlI=","content/bank-2.js":"sha256-ANVxgAJKM/TlnMogFLf2C9F54VKp6BTnFhFfM/C/I6A=","content/bank-3.js":"sha256-zkjngiJOeDB7aBWGFcZyrT0rmcdHRw2bakZZiuSNjWU=","content/bank-4.js":"sha256-pz5QTfX3V7pEj5bQB8RGNdBnpup1lSPt7QbJ7GCqiiU=","content/bank-5.js":"sha256-eKV7pfcofDgbBmJ2GPTlKCtMpbfJID1dKqIbmJPB4VU=","content/guide.js":"sha256-VrZrLHoi6htMWEam9yi6ai17BQjhWDfnlYYPbPg41Lk=","content/lessons.js":"sha256-5CVMaJ1Iu8xVVyfYRPjAZAHORw8I1WZYCwbPwc6sfyI=","content/library.js":"sha256-yN0lxOS2rMeN7db0Ncv97naQ/WzHwyc62KoB/ARdblI=","content/methods.js":"sha256-egBp2vCTSgiCb8wyvdEQifnhhUobTy3V0yOit54LDrI=","content/path.js":"sha256-M1TYEc2THL4bZBGN+aEh40tzQQg8usV6yu0Zbq+Pp+I=","content/terms.js":"sha256-KchqwlMiNw0yrStX1wj/lEFHrjmy+EnxvrXNsAyNm+A=","exam-room.css":"sha256-AmvHp1s/+fwkZgBg0yAl3TcjRNFW8MImWSRZS98SbGM=","exam-room.js":"sha256-TLKEG3cYL+F9Ueii+xTEIo4EHvxTyQglypaNlo4TOCA=","exam.css":"sha256-IvJHvcQYy/Ik7Mm9sBsLQqsPpjpq2z7bs6VpKwRDcs4=","exam.js":"sha256-KQXkeZLN2oGWcMRyfDTaMDcXq37Ek8SeSXbzhxL72rE=","guide.js":"sha256-WsemcmCkOyt/0J0C+ADiZGJbiXjLzwOturTIk52lu1I=","icon-192.png":"sha256-xA2abuSwwDBrM1T8fKzq3KVFZlsxt/7kft6dZbeCjwU=","icon-512.png":"sha256-N6/Y+h4grsSupTVeMMMKS+uhnrzDlasWnk5Pl7i2DY8=","index.html":"sha256-8rimmF1WNnxxoJIPaQcysepxE6pOVjps67JEdcKhPeM=","language.js":"sha256-tIKzLNBigh+zv0OTy4gVIifvC+HRKZPiMKR1rxhzKnw=","library.js":"sha256-JWMUBdSmetS1qx7Gf5dprx3UKau7nC2a8ZfhNoP2sBI=","manifest.webmanifest":"sha256-uRNxPGqOIQ9jmS+YOanJ0mrwKTVLDRWfCoNkRgorN5M=","methods.js":"sha256-eXkINGWoypXxdQCYK2gpRqJiy1L+Suxa9gIsiA0hfO4=","notebook.js":"sha256-8UxoBXFLfTLLX0JoojgUvxz5pcXHRG8Zp8vymM1wLCc=","objectives.js":"sha256-FVYxadgQDKNACuh6Jpq2awvvOhS9RO7ui6PDTbwai+Q=","offline.js":"sha256-9sJSJb9dRubGrkrdclwYNaChg4uT7ti2fMPZZqqXqUs=","path-view.js":"sha256-purtGC2pM/uE6z/GZ6/3R5iLCwnU4qNCk1DWo5OOzqE=","path.js":"sha256-RV/GCJKlGmXaQlsPHx3qWnBZcsx5uNNkeMu+g+8kuJE=","plan-view.js":"sha256-GwruR/xRIjkSPvxk3HGhhU1a1yLOLIzfjyJSnvdpH/A=","progress.js":"sha256-HVNvFv7ZIlu8X5YZqXJRKqwWaAbp074y6Za5W+swkOo=","reader.js":"sha256-gVmkMcPBjj6jBnDeb2LeBznFwflrqAgkQg1Iq1AwIU4=","review.js":"sha256-wpbBnjhb/mOaQfdMLygJrq6Nn1uUz5/GVZhIh70ZwKQ=","rounds.js":"sha256-w3Gscqts/vrqrW7Qhkv+8q4rtGDBD+FXVDchQASQaa0=","study.css":"sha256-jwTDeXahpoz6nlMI6SSduCn5c/ZxaJ9B0I0lsTQMeqY=","terms.js":"sha256-SR1PR9iIbm/UzVq1LjP8OgKpHtQT/9+syh7rijWK0pA=","topical.js":"sha256-3E5ndMNbT0zHP3p24ZV8y+kJ7r1TukgWarlxOzkB+nA=","training.js":"sha256-gfrTr7KWJIqff/GwzeIINo/R9xsuwPRFsTWWiyY3Lc4=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54=","workbook.js":"sha256-dvxEMe3ga1GQi+iNEjJfqN5PknvKz9g9rPKriQTIa3Y="};
const root = self.registration.scope;
const index = new URL('index.html',root);
const urls = new Map(Object.entries(ASSETS).map(([path,integrity]) => [new URL(path,root).href, integrity]));

const shellRequest=([url,integrity])=>new Request(url+'?shell='+REVISION,{
  cache:'reload',credentials:'same-origin',integrity
});
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // Cache.addAll is transactional. An unavailable question file must not
    // evict a previous working release or install a partial one.
    const existed = await caches.has(CACHE_NAME);
    const cache = await caches.open(CACHE_NAME);
    const requests = [...urls].map(shellRequest);
    try {
      await cache.addAll(requests);
    } catch (error) {
      if (!existed) await caches.delete(CACHE_NAME);
      throw error;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.cache === 'no-store' || req.headers.has('authorization')) return;
  const url = new URL(req.url);
  if (!url.href.startsWith(root)) return;
  url.search = '';
  url.hash = '';
  const key = url.href === root ? index.href : url.href;
  // Only static app resources. Do not touch API calls, sync or other Pages projects.
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const response = await caches.match(key + '?shell=' + REVISION, {cacheName:CACHE_NAME});
    return response || fetch(req);
  })());
});

// Report only the installed static shell. No notebook or sync data enters
// the worker. A cache name alone does not mean installation has succeeded.
self.addEventListener('message',event=>{
  if(event.data?.type==='CISA_ACTIVATE'&&event.source?.url?.startsWith(root)){
    event.waitUntil(self.skipWaiting());
    return;
  }
  if(event.data?.type!=='CISA_CHECK_OFFLINE'||!event.ports?.length)return;
  event.waitUntil((async()=>{
    let complete=false;
    const repair=event.data.repair&&event.source?.url?.startsWith(root);
    if(repair||await caches.has(CACHE_NAME)){
      const cache=await caches.open(CACHE_NAME);
      const entries=new Set((await cache.keys()).map(req=>req.url));
      const missing=[...urls].filter(([url])=>!entries.has(url+'?shell='+REVISION));
      complete=!missing.length;
      if(!complete&&repair){
        // Only fetch missing immutable files. An integrity mismatch leaves
        // previously verified entries intact. This never touches localStorage.
        try{await cache.addAll(missing.map(shellRequest));complete=true;}catch{}
      }
    }
    event.ports[0].postMessage({complete,revision:REVISION,assets:ASSETS,build:UI_BUILD});
  })());
});
