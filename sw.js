
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = '3214350c58d8fa95';
const UI_BUILD = '2e63b434cb8991e6';
const CACHE_PREFIX = 'cisa-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v1-' + REVISION;
const ASSETS = {"adaptive.js":"sha256-b1zgozJcsLMJLN6Z8TULyGiqxm3h3dncELAbNv6ssHo=","ai.js":"sha256-W5oADyC4Sb7gB3LZlKmc3qcO3FOsFoaY3hbPtqO/GHw=","apple-touch-icon.png":"sha256-toTpBSaQ/Glmzt7Gj9o+LlTX8Du0ANwmmcgMeJ4GGPo=","board.js":"sha256-uBw4TTIkEmSzwZpOY/q6x0E/0dBl3451fFPYi3DSRRA=","calculator.js":"sha256-t+vh2JhHZ6S2TAltL9wI6gwVrirpQKqJj/dV+eK1Y10=","calendar.js":"sha256-YqpddnftVt0fOJ4yYAbw5lSbwG0njlr7cxKJoEOf6O8=","claude.js":"sha256-03WJXyAv2i+cxxwvc2HmK45mvdvSDSlF7Xfg87OSDrE=","cloud.js":"sha256-kTYaz1jGwOtwZzLxNC8Q8jCIQAdS34fazHJA+xkCPE0=","coach.js":"sha256-g5FW3UUls5uKx0nS5Vvz6zcCa1H3LRqL7z5p+hdJv8g=","content/bank-1.js":"sha256-Xe8MNUBcf/2vfauiS7/DDvmXV+yS2n9CQUudOZqFPrg=","content/bank-2.js":"sha256-FUGvUZjPf8P2MEM4qACm6QcFTOc95Kr//32ehUoGACw=","content/bank-3.js":"sha256-Wt1PUvpX+VD8V+bN5D9/2045RCbGehKgX88oHMUSsmQ=","content/bank-4.js":"sha256-RUNPkWks3CxDHDErMhwNKL/OLmf/d7oAc9mAbEuBoDo=","content/bank-5.js":"sha256-6cgTyG08oCMQAYpY/0OU/i3WgSkzf9rWB5AijRqJI0w=","content/guide.js":"sha256-VrZrLHoi6htMWEam9yi6ai17BQjhWDfnlYYPbPg41Lk=","content/ja.js":"sha256-rPQ4FVRblNJgw59V9BjmgAfRLJVKKMutcumkfx1Owps=","content/lessons.js":"sha256-pkTQnCP33e7aKRkaJyt3Q8JdTqrsRsBNXipmTUQr69A=","content/library.js":"sha256-yN0lxOS2rMeN7db0Ncv97naQ/WzHwyc62KoB/ARdblI=","content/methods.js":"sha256-egBp2vCTSgiCb8wyvdEQifnhhUobTy3V0yOit54LDrI=","content/path.js":"sha256-jf4NsNRDZS+XNogRpMJibRGOsDnkwhdz9KkffEeuvWw=","content/terms.js":"sha256-R/DtRvtsHmPgq/iAueFaEpQ4GuVwLdxW2HNpQ8BA+bI=","exam-room.css":"sha256-ELylXOHonW9JEGI/cBGRT8TL+oKk5kexQuRoultTXY4=","exam-room.js":"sha256-TLKEG3cYL+F9Ueii+xTEIo4EHvxTyQglypaNlo4TOCA=","exam.css":"sha256-czpcbEdEzc0OTZu5Y86LKMsFHUaYpcSxMzmkCMNyNdI=","exam.js":"sha256-n5F3Zz03IOz+BcxkxwE4OhgH5Q//ZAjL6pAQf1uSJ2I=","guide.js":"sha256-3r1r5H5f7IswOINe84TR+MxlwcQ5MlXFjkD0cgbgfCE=","icon-192.png":"sha256-xA2abuSwwDBrM1T8fKzq3KVFZlsxt/7kft6dZbeCjwU=","icon-512.png":"sha256-N6/Y+h4grsSupTVeMMMKS+uhnrzDlasWnk5Pl7i2DY8=","index.html":"sha256-s2OPKkTgveYcrlwgbcnmkuvGprjwGZmObeVeyBcDHr0=","japanese.js":"sha256-k1pk3b8mDhqBuS31Jv3DMNsfZk2BmhB926NTOlgvuhQ=","language.js":"sha256-bwcFn6uwEjY9v0n8rq7ZPPvnH2a6nXyM0D6Z4luCTR8=","library.js":"sha256-JWMUBdSmetS1qx7Gf5dprx3UKau7nC2a8ZfhNoP2sBI=","lock.js":"sha256-NUrUxlgbhJM/p+Wrl1B/c66Tet5QaokxpbmQgfDDC+4=","manifest.webmanifest":"sha256-DQYNEixmqdDQIifmbjPXvCqOM4ysIt0+brYFKOTVSlA=","methods.js":"sha256-eXkINGWoypXxdQCYK2gpRqJiy1L+Suxa9gIsiA0hfO4=","notebook.js":"sha256-ASo3ZWkwBCUaCYtAy5S6ple3zcnFfORxuzN+CcNEtqs=","objectives.js":"sha256-UAyA9zmAefRrCqUbXc6bPLSwLTzZhKP/rnq/pfYSzMk=","offline.js":"sha256-9sJSJb9dRubGrkrdclwYNaChg4uT7ti2fMPZZqqXqUs=","openai.js":"sha256-YKDPB3rhwTzMoqaiItVYvk1MJaoSYBgjOxCqmAOSVi4=","path-view.js":"sha256-KlCXuFwOhpPLbOVKg/LmB6mGV3hTK3R7/EHuQk5tgnY=","path.js":"sha256-EetyymP/91qBbV1SYNjIW18BlRQoyCFl646e0OFFQls=","plan-view.js":"sha256-ZVjFc6J2dIQM5YuCm1DFEjFRpkCz01DDPyo5sR7IQAk=","progress.js":"sha256-HVNvFv7ZIlu8X5YZqXJRKqwWaAbp074y6Za5W+swkOo=","reader.js":"sha256-11V14KmiH8wbmTHV5f9pURlRuQc2H1U1cuqFTJBGEWA=","review.js":"sha256-hgZghOKYl5llenhTsyNUarbEY5U4O+Z+/gzU7O1rqMk=","rounds.js":"sha256-w3Gscqts/vrqrW7Qhkv+8q4rtGDBD+FXVDchQASQaa0=","study.css":"sha256-pigKm23KFqgxbOr90Q/8cLHMOvek/fMJQcA+Cx5VEMc=","talk.js":"sha256-h31nCy0H3Ng4aG7rp2W/5j9rlxBkRVeCMIWPlMf5l5I=","teaching.js":"sha256-KDl8IQ4XJXh4q80xePbq0IJFObv5XnpbRGEZaiNtHWc=","terms.js":"sha256-07ENpQ359iwSa9G6M6RXSyJVMs5vHEV8r6CHvAmHTM8=","topical.js":"sha256-3E5ndMNbT0zHP3p24ZV8y+kJ7r1TukgWarlxOzkB+nA=","training.js":"sha256-mYtll0RKLJscA1BUurCA41nI0a1JaxUNlqRaWlaF2t4=","tutor-context.js":"sha256-IR1i5vs8bw5t0O8UfI6jKGIJhSc3UM042E/llwwYxGs=","tutor.js":"sha256-c22DaBrQ9+/6gR9sl2s7GeATjEkJZ2qFYm8mL2IUc7w=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54=","workbook.js":"sha256-7C0+cmzZI+VPog9uPUnOP5mW75KFw7SVfTcWf8Z55go="};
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
