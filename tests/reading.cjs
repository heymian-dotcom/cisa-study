'use strict';
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');

withSite(async(browser,site)=>{
  const page=await browser.newPage({serviceWorkers:'block',locale:'zh-HK',viewport:{width:320,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8500);
  const click=s=>page.locator(s).first().click();
  const go=s=>page.evaluate(s=>CIA.go('#/'+s),s);
  await page.goto((process.env.CIA_URL||site.base)+'#/learn/1B3');
  await page.waitForSelector('.reading .md');
  const lessons=await page.evaluate(()=>{
    const wrapper=document.createElement('div'),before=JSON.stringify(CIA.state);
    const topics=CIA.TOPICS.filter(t=>t.lesson.contentEn);
    for(const lang of ['zh','en','bilingual']){
      const context={...CIA,state:{...CIA.state,settings:{...CIA.state.settings,lang}}};
      for(const t of topics){
        wrapper.innerHTML=StudyReader.render(context,t);
        const content=wrapper.querySelector('.md');
        for(const selector of ['h1','.md','.mnemonic div','#takeaways .kp','#reading-tips .tips']){
          const block=wrapper.querySelector(selector);
          const han=/\p{Script=Han}/u;
          if(!block || (lang==='en')===han.test(block.textContent) ||
            (lang==='zh')===!!block.querySelector('[lang=en]'))throw Error([lang,t.id,selector]);
        }
        if(/undefined|null|\*\*|^##/m.test(content.textContent))throw Error(t.id);
        for(const btn of wrapper.querySelectorAll('[data-reading]')){
          if(!wrapper.querySelector('#'+btn.dataset.reading))throw Error(t.id+' missing jump');
        }
        if(lang==='bilingual')for(const row of content.querySelectorAll('p,li,h2,h3,.tip,th,td')){
          if(!row.querySelector('[lang=en]'))throw Error(t.id+' unpaired '+row.textContent.slice(0,18));
        }
        const periods=t.lesson.content.split('\n').filter(x=>x.startsWith('### ')).length;
        if(content.querySelectorAll('h2').length!==periods)throw Error(t.id+' sections');
        if(content.querySelectorAll('table').length!==(t.lesson.content.match(/^\|[\s:|-]+\|$/gm)||[]).length)throw Error(t.id+' tables');
      }
    }
    if(before!==JSON.stringify(CIA.state))throw Error('reading altered progress');
    return topics.map(t=>t.id);
  });
  assert.equal(lessons.length,62);
  console.log('OK paired lesson bodies, tables, tips and jumps in three modes',lessons.length);
  await go('learn/3C2');
  await click('[data-jump-ref="Domain III"]');
  const pages=selector=>page.locator(selector+' a[href*="#page="]').evaluateAll(
    arr=>arr.map(a=>new URL(a.href).hash.slice(6)));
  const inLesson='#lesson-ref-cards [data-ref-id="Domain III"]';
  assert.deepEqual(await pages(inLesson),['38','38','34','39','39','35']);
  await click('[data-open-gias="Domain III"]');
  assert.ok(await page.locator('#gias-scroll [data-ref-id="Domain III"]').evaluate(d=>d.open));
  await page.locator('#gias-search').fill('必要條件');
  assert.equal(await page.locator('#gias-scroll [data-ref-id="Domain III"][open]').count(),1);
  await click('#close-gias');
  await go('learn/1D1');
  await click('[data-jump-ref="ACFE_FRAUD"]');
  assert.deepEqual(await pages('.report-charts'),['10','11','24']);
  assert.deepEqual(await pages('[data-ref-id="GLOSSARY"]'),['10','10','9']);
  await go('learn/1A1');
  assert.deepEqual(await pages('[data-ref-id="Domain I"]'),['15','15','13']);
  console.log('OK domain guidance, glossary and ACFE sources');
  await go('learn/1B3');
  const jump=page.locator('#reading-jump');
  await jump.selectOption('reading-tips');
  const top=sel=>page.locator(sel).first().evaluate(n=>n.getBoundingClientRect().top);
  assert.ok(await top('#reading-tips')>100&&await top('#reading-tips')<200);
  const at=await top('#tip-0');
  // Operate the visible sticky header directly. Playwright's auto-scrolling
  // a locator into the viewport can move the page before the click.
  const loc=await page.locator('#mob-lang').boundingBox();
  await page.mouse.click(loc.x+loc.width/2,loc.y+loc.height/2);
  assert.equal(await top('#tip-0'),at);
  await click('[data-language=en]');await click('#lang-close');
  assert.ok(Math.abs(await top('#tip-0')-at)<12,'same passage after switching to English');
  assert.doesNotMatch(await page.locator('.md').innerText(),/\p{Script=Han}/u);
  await jump.selectOption('lesson-ref-sec');
  await click('[data-jump-ref="2.2"]');
  const ref=page.locator('#lesson-ref-cards [data-ref-id="2.2"]');
  assert.ok(await ref.evaluate(n=>n.open));
  await click('#mob-lang');await click('[data-language=bilingual]');await click('[data-script=cn]');await click('#lang-close');
  assert.ok(await ref.evaluate(n=>n.open));
  assert.match(await page.locator('h1').innerText(),/促进/);
  await click('#mob-lang');await click('[data-script=hk]');await click('#lang-close');
  assert.match(await page.locator('h1').innerText(),/促進/);
  await click('#toggle-done');
  assert.ok(await page.evaluate(()=>CIA.state.lessonsDone['1B3']));
  await page.reload();
  await page.waitForSelector('#toggle-done');
  assert.equal(await page.locator('#toggle-done').getAttribute('aria-pressed'),'true');
  await click('#reading-practice');
  await page.waitForSelector('#q-next');
  const qids=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('cia_practice_v1'));
    return s.qids.filter(id=>CIA.TOPIC_MAP['1B3'].questionIds.includes(id)&&!CIA.Q_MAP[id].form);
  });
  assert.equal(new Set(qids).size,7);
  await click('[data-opt]');
  await go('learn/1B3');
  await jump.selectOption('takeaways');
  await click('#return-practice');
  assert.equal(await page.locator('.qmeta .mono').innerText(),qids[0]);
  assert.equal(await page.locator('.opt.right').count(),1);
  await go('learn');
  await page.locator('#learn-search').fill('pregnancyunlikely123');
  assert.equal(await page.locator('a[href="#/learn/1B3"]').count(),0);
  await page.locator('#learn-search').fill('internship');
  assert.ok(await page.locator('a[href="#/learn/1B3"]').first().isVisible());
  console.log('OK anchors, language, scripts, references, English search, read state and seven-question return');

  for(const width of [320,620,640,950,1030,1366]){
    await page.setViewportSize({width,height:850});
    const issues=await page.evaluate(async ids=>{
      const issues=[];
      document.documentElement.dataset.size='xl';
      for(const id of ids){
        CIA.go('#/learn/'+id);
        await Promise.resolve();
        const wid=document.documentElement;
        for(const n of [wid,...document.querySelectorAll('.reading .tbl,.reading-main .md')]){
          if(n.scrollWidth>n.clientWidth+1)issues.push([id,n.className,n.scrollWidth,n.clientWidth]);
        }
      }
      document.documentElement.dataset.size='normal';
      return issues;
    },lessons);
    assert.deepEqual(issues,[],width+' '+JSON.stringify(issues.slice(0,5)));
  }
  await click('nav [data-reading="reading-scope"]');
  await click('.scope a[href$="n=7"]');
  await page.waitForSelector('#q-next');
  const targets=await page.evaluate(()=>JSON.parse(localStorage.getItem('cia_practice_v1')).qids.map(id=>CIA.Q_MAP[id].objectiveId));
  assert.equal(targets.length,7);
  assert.ok(targets.every(id=>id===lessons.at(-1)+'a'));
  assert.deepEqual(errors,[]);
  console.log('OK six viewport widths at extra-large size and section practice by objective');
}).catch(e=>{console.error(e);process.exitCode=1;});
