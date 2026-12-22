
const {withSite}=require('./support.cjs');
const assert=require('node:assert/strict');

withSite(async (browser, site)=>{
  site.old=true;
  const context=await browser.newContext({locale:'zh-HK',viewport:{width:375,height:812}});
  const page=await context.newPage(), errors=[];
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e));
  await page.goto(site.base);
  await page.waitForFunction(()=>window.CIA?.state);
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    const unrelated=await caches.open('other-app-on-same-host');
    await unrelated.put('./other',new Response('unrelated'));
  });
  assert.ok((await page.evaluate(()=>caches.keys())).includes('cia-study-pwa-v6'));
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  const before=await page.evaluate(()=>{
    const C=CIA, st=C.state, now=Date.now();
    st.settings.lang='bilingual';
    st.settings.dailyGoalQ=30;
    st.plan.scope='2';
    st.lessonsDone['3D7']=now;
    st.bookmarks['1A3-10']=now;
    C.touchPlan();C.touchSettings();
    C.recordAnswer('1A3-10',0);
    C.recordAnswer('3D7-01',C.Q_MAP['3D7-01'].answer);
    C.sm2Apply(st.cardSrs,C.CARDS[0].id,2);
    st.mockHistory.push({
      id:'M'+now, date:C.todayStr(),part:2,mode:'full',total:100,correct:77,
      scaled:604,rawPct:77,passed:true,secSpent:7100,bySection:{}
    });
    C.saveState();
    return {st, keys:C.QUESTIONS.map(q=>[q.id,q.answer,q.topicId]),cards:C.CARDS.map(c=>c.id)};
  });
  site.old=false;
  await page.reload();
  await page.waitForFunction(()=>window.CIA && window.Exam);
  const after=await page.evaluate(()=>({
    st:CIA.state,keys:CIA.DATA.questions.map(q=>[q.id,q.answer,q.topicId]),cards:CIA.CARDS.map(c=>c.id),
  }));
  assert.deepEqual(after.keys,before.keys);
  assert.deepEqual(after.cards,before.cards);
  assert.deepEqual(after.st,{...before.st,exposed:{}});
  assert.deepEqual(await page.evaluate(()=>CIA.getDueWrongIds()),['1A3-10']);
  assert.equal(await page.evaluate(()=>StudyCoach.focus(CIA)),2);
  await page.evaluate(()=>CIA.go('#/plan?tab=stats'));
  assert.match(await page.locator('.history-entry').first().innerText(),/77\s*\/\s*100/);
  assert.doesNotMatch(await page.locator('.history-entry').first().innerText(),/604/);
  const dl=page.waitForEvent('download');
  await page.locator('#exp-json').click();
  const backup=JSON.parse(require('node:fs').readFileSync(await (await dl).path(),'utf8'));
  assert.deepEqual(backup,after.st);
  assert.equal(backup.token,undefined);
  await page.evaluate(()=>CIA.go('#/review'));
  await page.locator('[data-rtab="bookmarks"]').click();
  assert.equal(await page.locator('details.wq').count(),1);
  await page.locator('#drill-bm').click();
  await page.locator('[data-opt]').first().click();
  assert.equal(await page.evaluate(()=>CIA.state.qStats['1A3-10'].firstAt),undefined);
  assert.equal(await page.evaluate(()=>CIA.state.qStats['1A3-10'].attempts),2);
  await page.evaluate(()=>CIA.go('#/plan?tab=stats'));
  await page.locator('#imp-json').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(before.st))});
  await page.locator('#import-combine').click();
  assert.equal(await page.evaluate(()=>CIA.state.qStats['1A3-10'].attempts),2);
  await page.locator('#imp-json').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(before.st))});
  await page.locator('.modal .skill-tip summary').click();
  await page.locator('#import-replace').click();
  await page.waitForFunction(()=>CIA.state.qStats['1A3-10'].attempts===1);
  assert.deepEqual(await page.evaluate(()=>CIA.state.bookmarks),before.st.bookmarks);
  console.log('OK v6 → current, stable questions and cards, old metrics not fabricated, review, backup/import');
  // Check the real upgrade experience, including the app's own readiness
  // signal. A manual update here can mask a missing startup check.
  await page.waitForSelector('#offline-state[data-status="ready"]',{timeout:30000});
  const keys=await page.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready;
    if(!reg.active||reg.active.state!=='activated'||navigator.serviceWorker.controller!==reg.active)
      throw Error('Offline worker is not controlling the updated app');
    return caches.keys();
  });
  assert.ok(keys.some(k=>k.startsWith('cia-study-pwa-v7-')),keys.join());
  assert.ok(!keys.includes('cia-study-pwa-v6'),keys.join());
  const offlineFiles=await page.evaluate(async()=>{
    const key=(await caches.keys()).find(k=>k.startsWith('cia-study-pwa-v7-'));
    const cache=await caches.open(key);
    return (await cache.keys()).map(req=>new URL(req.url).pathname);
  });
  for(const file of ['content/foundation.js','vendor/opencc.js','exam.css','bank/part1.js','bank/part3.js','training.js','index.html']) {
    assert.ok(offlineFiles.includes('/cia-study/'+file),file);
  }
  assert.equal(await page.evaluate(async()=>(await caches.match('./other')).text()),'unrelated');
  await context.setOffline(true);
  await page.goto(site.base+'?offline=1#/home');
  await page.waitForFunction(()=>window.CIA?.state);
  assert.deepEqual(await page.evaluate(()=>CIA.state.qStats),before.st.qStats);
  await page.evaluate(()=>CIA.go('#/practice?mode=mock&part=1&paper=B'));
  await page.locator('#start-mock').click();
  await page.keyboard.press('b');
  await page.locator('#m-next').click();
  await page.reload();
  await page.waitForSelector('#m-grid');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.cia_exam_v2).idx),1);
  await page.locator('#m-prev').click();
  assert.equal(await page.locator('[data-mopt="1"].sel').count(),1);
  await page.locator('#m-quit').click();
  await page.locator('#mq-yes').click();
  await page.locator('[data-mode="B"]').click();
  assert.match(await page.locator('[data-mode="B"] .fresh').innerText(),/123\s*\/\s*125/);
  assert.deepEqual(errors,[]);
  console.log('OK cache upgrade, unrelated cache preserved, offline reload, offline draft and abandonment');
});
