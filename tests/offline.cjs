'use strict';
// Deployment smoke tests use a disposable browser. Fault injection only
// affects the bundled local server, never the public site.
const {withSite}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
const version=/const REVISION = '([^']+)'/.exec(source)[1];
const files=JSON.parse(/const ASSETS = (.+);/.exec(source)[1]);
const prefix='cisa-study-pwa-v1-';
const live=process.env.CISA_URL;
const cacheNames=p=>p.evaluate(()=>caches.keys());
async function update(p){
  return p.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready;
    const seen=new Promise((resolve,reject)=>{
      const guard=setTimeout(()=>reject(Error('Expected a service worker update')),15000);
      reg.addEventListener('updatefound',()=>{
        const sw=reg.installing;
        const check=()=>{
          if(!['redundant','activated'].includes(sw.state))return;
          clearTimeout(guard);
          resolve(sw.state);
        };
        sw.addEventListener('statechange',check);
        check();
      },{once:true});
    });
    await reg.update();
    return seen;
  });
}
withSite(async (browser,site)=>{
  const base=live||site.base;
  if(!live){
    const trial=await browser.newContext({serviceWorkers:'block'});
    const tab=await trial.newPage();
    tab.setDefaultTimeout(7000);
    const prior=JSON.stringify({version:1,bookmarks:{'1A4-01':Date.now()}});
    await tab.addInitScript(data=>{
      if(!localStorage.cisa_study_app_v1)localStorage.cisa_study_app_v1=data;
    },prior);
    for(const failure of ['block','corrupt']){
      site[failure]='content/bank-3.js';
      await tab.goto(base);
      await tab.waitForSelector('#boot-retry');
      assert.equal(await tab.evaluate(()=>!!window.CISA),false);
      assert.equal(await tab.evaluate(()=>localStorage.cisa_study_app_v1),prior);
      site[failure]='';
    }
    await tab.locator('#boot-retry').click();
    await tab.waitForSelector('#coach');
    assert.deepEqual(await tab.evaluate(()=>CISA.state.bookmarks),JSON.parse(prior).bookmarks);
    await trial.close();
    console.log('OK incomplete first load cannot overwrite progress, retry works after reconnection');
  }
  const ctx=await browser.newContext({locale:'zh-HK',viewport:{width:390,height:844}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(30000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'#/home');
  await p.waitForFunction(()=>window.CISA?.OBJECTIVES && !!navigator.serviceWorker.controller);
  await p.waitForFunction(()=>localStorage.cisa_pwa_cached_v1==='1');
  await p.waitForSelector('#offline-state[data-status="ready"]');
  assert.equal(await p.locator('#offline-state').getAttribute('data-revision'),version);
  const build=/const UI_BUILD = '([^']+)'/.exec(source)[1];
  assert.equal(await p.locator('meta[name="cisa-build"]').getAttribute('content'),build);
  assert.equal(await p.locator('#toast.show').count(),0);
  for(const width of [320,390,768,1366]){
    await p.setViewportSize({width,height:844});
    assert.equal(await p.locator('#begin-today').evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),true);
    await p.evaluate(()=>CISA.toast('已记录本题'));
    assert.ok(await p.locator('#toast').evaluate(el=>el.offsetHeight<65),'Toast must not cover the screen');
  }
  await p.setViewportSize({width:390,height:844});
  const app=prefix+version;
  assert.ok((await cacheNames(p)).includes(app),JSON.stringify(await cacheNames(p)));
  const cached=await p.evaluate(async name=>{
    const cache=await caches.open(name);
    const root=(await navigator.serviceWorker.ready).scope;
    return (await cache.keys()).map(req=>req.url.slice(root.length).split('?')[0]).sort();
  },app);
  assert.deepEqual(cached,Object.keys(files).sort());
  console.log('OK all '+cached.length+' application files cached',version);
  await p.evaluate(()=>CISA.recordAnswer('1A4-01',CISA.Q_MAP['1A4-01'].answer));
  if(!live){
    const drop=await p.evaluate(async name=>{
      const c=await caches.open(name);
      const key=(await c.keys()).find(req=>req.url.includes('/content/bank-2.js?'));
      return c.delete(key);
    },app);
    assert.ok(drop);
    site.corrupt='content/bank-2.js';
    await p.locator('#offline-state').click();
    await p.waitForSelector('#offline-state[data-status=incomplete]');
    site.corrupt='';
    await p.locator('#offline-state').click();
    await p.waitForSelector('#offline-state[data-status=ready]');
    assert.equal(await p.evaluate(async name=>(await (await caches.open(name)).keys()).length,app),cached.length);
    assert.equal(await p.evaluate(()=>CISA.state.qStats['1A4-01'].attempts),1);
    // A manual repair also checks for a new release. Finish that check
    // before simulating a different remote version.
    await p.waitForSelector('#offline-state[data-status="ready"]:not([aria-busy])');
    console.log('OK incomplete cache detected, failed repair kept progress, only verified replacement installed');
    for(const kind of ['block','corrupt']){
      site.revision='bad-'+kind;
      site[kind]='content/bank-2.js';
      const result=await update(p);
      site[kind]='';
      assert.equal(result,'redundant');
      assert.deepEqual(await cacheNames(p),[app]);
      assert.match(await p.evaluate(()=>document.documentElement.lang),/zh-HK/);
      console.log('OK incomplete update rejected, previous cache retained',kind);
    }
  }
  await ctx.setOffline(true);
  const retry=new URL(base);
  retry.searchParams.set('offline','1');
  retry.hash='#/learn/checklist?part=2';
  await p.goto(retry.href);
  await p.waitForSelector('.skill-row');
  assert.equal(await p.locator('.skill-row').count(),await p.evaluate(()=>CISA.PART_MAP[2].topicIds.reduce((n,t)=>n+CISA.TOPIC_MAP[t].objectiveIds.length,0)));
  assert.equal(await p.evaluate(()=>CISA.state.qStats['1A4-01'].attempts),1);
  await p.locator('.skill-row [data-practise-skill]').first().click();
  await p.locator('[data-opt="1"]').click();
  assert.equal(await p.locator('.why-list li').count(),4);
  await p.evaluate(()=>CISA.go('#/practice?mode=mock&paper=C'));
  await p.locator('#start-mock').click();
  await p.locator('[data-mopt="1"]').click();
  await p.locator('#m-next').click();
  await p.reload();
  await p.waitForSelector('#m-prev');
  await p.locator('#m-prev').click();
  assert.equal(await p.locator('[data-mopt="1"].sel').count(),1);
  console.log('OK offline reload, progress, checklist, feedback and test recovery');
  if(!live){
    site.revision='good-update';
    // The app now checks for updates as soon as connectivity returns.
    await ctx.setOffline(false);
    await p.waitForFunction(version=>document.querySelector('#offline-state').dataset.revision===version,site.revision);
    assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.ready).active.state),'activated');
    assert.deepEqual(await cacheNames(p),[prefix+site.revision]);
    await p.reload();
    await p.waitForSelector('#m-prev');
    assert.equal(await p.locator('[data-mopt="1"].sel').count(),1);
    console.log('OK complete update replaces cache and preserves an active draft');
  }
  assert.deepEqual(errors,[]);
  await ctx.close();
});
