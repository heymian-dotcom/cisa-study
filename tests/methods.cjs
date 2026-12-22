'use strict';
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
withSite(async(browser,site)=>{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:320,height:680},locale:'zh-HK'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(9000);
  const click=sel=>page.locator(sel).click();
  const fit=async label=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label);
  await page.goto((process.env.CIA_URL||site.base)+'#/practice?mode=setup');
  await page.waitForSelector('#daily-seven');
  const counts=await page.evaluate(()=>{
    const root=document.createElement('div'),seen=new Set();
    const before=JSON.stringify(CIA.state);
    for(const lang of ['zh','en','bilingual']){
      const context={...CIA,state:{...CIA.state,settings:{...CIA.state.settings,lang}}};
      for(const q of CIA.QUESTIONS){
        const c=StudyMethods.get(q);
        if(!c)continue;
        root.innerHTML=StudyMethods.render(context,q,StudyGuide);
        const han=/\p{Script=Han}/u,target=root.querySelector('.worked-example');
        if(!target||(lang==='en')===han.test(root.textContent) ||
          (lang==='zh')===!!target.querySelector('[lang=en]'))throw Error([q.id,lang]);
        const links=root.querySelectorAll('a');
        if(links.length!==c.drills.length)throw Error(q.id);
        links.forEach(a=>{
          const p=new URLSearchParams(a.hash.split('?')[1]);
          const key=p.get('exercise');
          if(!c.drills.includes(key)||StudyGuide.exercise(key)[0]!==p.get('topic'))throw Error(q.id);
          seen.add(a.hash);
        });
      }
      for(const hash of seen){
        const p=new URLSearchParams(hash.split('?')[1]);
        StudyGuide.render(context,root,p);
        const index=Number(root.querySelector('#lab-type').value);
        if(StudyGuide.exercises[index][4]!==p.get('exercise'))throw Error('wrong drill '+hash);
        const field=root.querySelector('#lab-value');
        field.value='0';
        root.querySelector('#lab-form').dispatchEvent(new Event('submit',{cancelable:true}));
        const exp=root.querySelector('.lab-explanation');
        if(!exp||(lang==='en')===/\p{Script=Han}/u.test(exp.textContent)||
          (lang==='zh')===!!exp.querySelector('[lang=en]'))throw Error([hash,lang,exp?.textContent]);
        root.querySelector('#lab-retry').click();
        if(root.querySelector('.lab-result'))throw Error('stale hint');
      }
    }
    if(JSON.stringify(CIA.state)!==before)throw Error('changed study progress');
    return {types:seen.size,cases:StudyMethods.cases.length};
  });
  assert.deepEqual(counts,{types:42,cases:40});
  console.log('OK all worked cases and calculation links in all three languages',counts);
  await page.evaluate(()=>CIA.startPractice(['2A3-02','2B5-LB01'],'计算方法'));
  assert.equal(await page.locator('.worked-method').count(),0);
  await click('[data-opt="2"]');
  await click('.worked-method summary');
  assert.equal(await page.locator('.worked-method a').count(),2);
  const before=await page.evaluate(()=>JSON.parse(localStorage.cia_practice_v1));
  const stats=await page.evaluate(()=>JSON.stringify(CIA.state.qStats));
  await fit('worked example');
  await click('.worked-method a[href$="=losswindow"]');
  await page.waitForSelector('#lab-value');
  await fit('RPO');
  await click('#mob-lang');await click('[data-language=en]');await click('#lang-close');
  const stem=await page.locator('.lab-stem').textContent();
  const [a,b]=[...stem.matchAll(/14:(\d\d)/g)].map(m=>Number(m[1]));
  const limit=Number(stem.match(/objective is (\d+) minutes/)[1]);
  assert.ok(a-b>limit);
  await page.locator('#lab-value').fill(String(a-b));
  await click('#lab-form button');
  assert.match(await page.locator('.lab-trap').textContent(),/permitted lag/);
  await fit('hint');
  await click('#mob-lang');await click('[data-language=zh]');await click('#lang-close');
  assert.equal(await page.locator('#lab-value').inputValue(),String(a-b));
  assert.equal(await page.locator('.lab-trap [lang=en]').count(),0);
  assert.equal(await page.locator('.lab-result [lang=en]').count(),0);
  await click('#lab-retry');
  await click('#mob-lang');await click('[data-language=bilingual]');await click('#lang-close');
  const retry=await page.locator('.lab-stem [lang=en]').textContent();
  assert.notEqual(retry,stem);
  const [m,n]=[...retry.matchAll(/14:(\d\d)/g)].map(x=>Number(x[1]));
  await page.locator('#lab-value').fill(String(m-n-Number(retry.match(/objective is (\d+) minutes/)[1])));
  await click('#lab-form button');
  assert.equal(await page.locator('.lab-trap').count(),0);
  assert.equal(await page.locator('.lab-result .ok').count(),1);
  await fit('bilingual result');
  await click('#return-practice');
  await page.waitForSelector('.worked-method');
  const after=await page.evaluate(()=>JSON.parse(localStorage.cia_practice_v1));
  assert.equal(after.id,before.id);
  assert.equal(after.idx,0);
  assert.deepEqual(after.orders,before.orders);
  assert.deepEqual(after.answers,before.answers);
  assert.equal(await page.evaluate(()=>JSON.stringify(CIA.state.qStats)),stats);
  await click('#q-next');
  assert.equal(await page.locator('.worked-method').count(),0);
  await click('[data-opt="0"]');
  await click('.worked-method summary');
  await click('.worked-method a[href$="=ending"]');
  await page.waitForSelector('#lab-value');
  assert.match(await page.locator('.lab-stem [lang=en]').textContent(),/closing inventory/);
  await page.evaluate(()=>CIA.go(StudyGuide.path(2,'case','2A3')));
  await page.waitForSelector('#case-filter');
  await page.locator('#case-filter').fill('RPO');
  assert.equal(await page.locator('.pair').count(),1);
  await click('.pair summary');
  assert.match(await page.locator('.pair-rule [lang=en]').textContent(),/RTO/);
  await click('[data-contrast-drill]');
  await page.waitForSelector('[data-opt="1"]');
  const retried=await page.evaluate(()=>JSON.parse(localStorage.cia_practice_v1).qids.map(id=>{
    const q=CIA.Q_MAP[id];
    if(q.form||q.part!==2)throw Error('crossed boundary');
    return q.decisionId;
  }));
  assert.deepEqual(retried,Array(7).fill('2A3.2'));
  assert.deepEqual(errors,[]);
  console.log('OK 320px, specific numeric error, retry, bilingual result and resuming the original unanswered queue');
  await page.close();
});
