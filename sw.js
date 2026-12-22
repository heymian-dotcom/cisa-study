
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = '8d7bbaaacdb3d132';
const UI_BUILD = '2815721109d7f90c';
const CACHE_PREFIX = 'cisa-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v1-' + REVISION;
const ASSETS = {"adaptive.js":"sha256-HL0toPhFflpMMmWaJW7eWJp2ZgDrQkaCVlITBBKf0cI=","apple-touch-icon.png":"sha256-37ZV5/uHy79+9izmN/kUR8P2YFuAWacIRdx+4y5n9LQ=","bank/diagnosis.js":"sha256-+tFej2XbU6YlwJ8bfqkFvSLGOsQPdZBA0dXOB+RSLlI=","bank/part1.js":"sha256-5Xt5A3hgP4+R7UkkOrk2Vy7E6W38dhadMJ7tfUoAfnA=","bank/part2.js":"sha256-uns2dz+NbwdTCxe5eV83r6S58+nqgpwnAilYnK8PL3Q=","bank/part3.js":"sha256-IFkCO4Q6CPaBcuWOIZCif5ubljYNO1jBVZECln/ofQA=","bank/reinforcement.js":"sha256-wl/82rgsVsb7tYK+ncdNO2Ope1+hqZGqDyxEStF8CcM=","board.js":"sha256-ncUTbvFT00wD5w1hRAjsgaQlobd08eDM5XOYzNmGGAM=","calculator.js":"sha256-t+vh2JhHZ6S2TAltL9wI6gwVrirpQKqJj/dV+eK1Y10=","calendar.js":"sha256-e9bI5p0BhBA/Tz120Nz+ZjJzXOFAtsLi+pLbjqPPKs4=","coach.js":"sha256-LVQaquY0j6jYC1l4eT7VDiu5d61Gr1Fg9wdf9q5Sz5Q=","content/applied.js":"sha256-0degvqVsS1IvBIjcckiiLjoClz4iSeERxG9GKLA6jKk=","content/cases.js":"sha256-Pp41wSDVZgFbJftTczaqzdz073yHkcJQzc068i2bQEk=","content/decisions.js":"sha256-HObf+erpOYN9ifgb4nj+H5AUj8bsDNnVBztQ7nBZAAc=","content/explanations.js":"sha256-c49+PDJhcupg5j45QvWihmaNoCLHJNI1RsH/mSPidGU=","content/flashcards.js":"sha256-+P5CHiQmpW1nJRfnW8DIi6vAn4OEox7ZGxNbY0dmTP4=","content/foundation.js":"sha256-mHPqqWezVNKXpXJ9Yr0awhAj8J3MpHu9d/Ymiskb7bU=","content/lessons.js":"sha256-xO0ldflxafkCpQLG2Ffkx86GUFXQnbrKbbOqeyJFlT4=","content/methods.js":"sha256-F2NgpV64qrgy2ZQKNTSQRfoDR29ohPuPOCfCHE0JJTg=","content/path.js":"sha256-ltTn14YMK2d6Qa4fBYlTn1aLPu/F6Dz2o0aUB/zaFLk=","content/skills.js":"sha256-aeUldvZUJ//7EUzWbYujKkGhrG/gtPFgiebeVEYF4jk=","content/standards.js":"sha256-8g3BwShJthJFxtS+0KjupBtheFPy+/JT0l9hUA21EOc=","exam-room.css":"sha256-AmvHp1s/+fwkZgBg0yAl3TcjRNFW8MImWSRZS98SbGM=","exam-room.js":"sha256-YyyJ8NUcFR+2hubpMRuCPI1rJdolQd2D4eNuaxkvUWE=","exam.css":"sha256-IvJHvcQYy/Ik7Mm9sBsLQqsPpjpq2z7bs6VpKwRDcs4=","exam.js":"sha256-13TLPmLLgtgIyJihf/WW8IX1WEOYTJvFus4mVKlH0FM=","guide.js":"sha256-9tWlCFAxgYlgsbDnG2vA9sWM0hx3CUw8Ta3oa4wRd28=","icon-192.png":"sha256-9xWwIXFrg/wlYqUWjXfX4LCsFPRZvJxZm3KuUzijSNY=","icon-512.png":"sha256-AX3M5YhD/ktydenapNlAk8h1V8+wVthvFIA+JQZAR1I=","index.html":"sha256-ItSl+uqmt7RG59xbo91n+f3KEi82F9Wk2xVwxupcDAU=","language.js":"sha256-i2/Xk/FedYY7u0LgehJX6DtGe2zivY2fUDzzzvWfga0=","manifest.webmanifest":"sha256-UfkFbjERwTgYymlZAq5KglI7YnJX2JRJ/ykscNGotCw=","notebook.js":"sha256-J1XeRjhL1PdK2PVnknSsy8ajAhV5p93ttBlX5pWB4DE=","objectives.js":"sha256-ppplPGKz0E2zOk1UTxQkyxangk4b4rd7BlKZ6eKiVyQ=","offline.js":"sha256-swehtmXbNnoEjPCYVlnpphjkkpVY8EwdsW/NNfjeh4s=","path-view.js":"sha256-Ec8xnO/wmU3/18Ed8KZupkZy/9apB8/LH4h2pjXebt4=","path.js":"sha256-XyVqAojT3kPpb5MmKOnQfSNtcVZSSjmx+N+UrCXrkTY=","plan-view.js":"sha256-ncHiIGSXvw25cuZSXG4PsspQk2d0XYZ+cixDbSe4hvE=","progress.js":"sha256-Y7Pbs9PbVnpWy7Q9iiOMqqg2svnIZX+xOxTfhJ04dKY=","reader.js":"sha256-PzilLc/G1/lI9RbN3s8AyoxU0idymiM3dDQg4mmkE9s=","review.js":"sha256-Jrq56SBc5HVGR4S5kIN7GKKv8kBpzM8w1HDWK9BkgAQ=","rounds.js":"sha256-w3Gscqts/vrqrW7Qhkv+8q4rtGDBD+FXVDchQASQaa0=","study.css":"sha256-PdqeC5pA5XO58eH8s835n+iHsLR7hSfqjwm1cnTXKeg=","terms.js":"sha256-MF5jdcyV1vVS2FwQtSG+aJJnelY3irM5osMKZoa3c/k=","topical.js":"sha256-+oChNYs67/MS36aHDDYMitNsIf1bCrkRXdNdKUfKuG8=","training.js":"sha256-gz08HC/FEFgwHILzvsiGa1psYriaPR9NdBoSJlgxrFs=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54=","workbook.js":"sha256-EA037GokPZuGKe8682TBzGBySIWj9qb/VPIg7dpIFcI="};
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
