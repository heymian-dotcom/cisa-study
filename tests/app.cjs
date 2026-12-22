'use strict';
// The main study flows on a phone-sized screen.
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
withSite(async(browser,site)=>{
  const ctx=await browser.newContext({serviceWorkers:'block',locale:'zh-CN',viewport:{width:390,height:844},acceptDownloads:true});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const go=h=>p.evaluate(h=>CISA.go(h),h);
  const ok=name=>console.log('OK '+name);
  await p.goto(site.base);
  await p.waitForSelector('#coach');

  // Primer, lesson and the set that follows.
  await go('#/home');
  await p.locator('#begin-today').click();
  await p.locator('[data-check="0"] [data-self="0"]').click();
  assert.equal(await p.locator('.self-why').count(),1);
  await p.locator('#skip-primers').click();
  await p.locator('#begin-today').click();
  await p.waitForSelector('#finish-lesson');
  assert.match(await p.locator('.reading-main .crumb').innerText(),/1A1/);
  await p.locator('#finish-lesson').click();
  await p.waitForSelector('.qcard [data-opt]');
  const answer=async right=>{
    const k=await p.evaluate(right=>{
      const s=JSON.parse(localStorage.cisa_practice_v1),q=CISA.Q_MAP[s.qids[s.idx]],at=s.orders[s.idx].indexOf(q.answer);
      return right?at:(at+1)%4;
    },right);
    await p.locator('[data-opt="'+k+'"]').click();
    assert.equal(await p.locator('.why-list li').count(),4);
  };
  const total=await p.evaluate(()=>JSON.parse(localStorage.cisa_practice_v1).qids.length);
  for(let i=0;i<total;i++){
    if(i===1)await p.locator('#q-doubt').click();
    await answer(i!==0);
    if(i===0){
      await p.locator('[data-reason]').selectOption('0');
      await p.locator('.diary summary').click();
      await p.locator('textarea[data-note]').fill('先看题目问什么');
    }
    await p.locator('#q-next').click();
  }
  await p.waitForSelector('.set-result');
  assert.match(await p.locator('#route-outcome').innerText(),/1A1/);
  let st=await p.evaluate(()=>CISA.state);
  assert.equal(Object.keys(st.wrongSrs).length,2,'one wrong and one unsure answer are queued');
  assert.ok(st.lessonsDone['1A1']);
  assert.equal(Object.values(st.notes)[0].value,'先看题目问什么');
  ok('primer, lesson, seven questions, notes and the review queue');

  // Leave a set, come back after a reload.
  await go('#/practice?mode=seven&part=0');
  await p.waitForSelector('[data-opt]');
  await answer(true);
  await p.locator('#q-save').click();
  await p.reload();
  await p.locator('.resume-line').first().click();
  assert.equal(await p.locator('.why-list li').count(),4);
  await p.locator('#q-exit').click();
  ok('an unfinished set survives a reload');

  // Review of mistakes on the same day.
  await go('#/review');
  await p.locator('text=错题本').first().click();
  assert.equal(await p.locator('details.wq').count(),2);
  ok('mistake notebook');

  // A timed paper: answer, flag, reload, submit, report.
  await go('#/practice?mode=mock&paper=sprint');
  await p.locator('#start-mock').click();
  await p.locator('[data-mopt="1"]').click();
  await p.locator('#m-flag').click();
  await p.locator('#m-next').click();
  await p.locator('[data-mopt="2"]').click();
  await p.reload();
  await p.waitForSelector('#exam-timer');
  assert.match(await p.locator('#exam-timer').innerText(),/^(40:00|39:\d\d)$/);
  await p.locator('#m-prev').click();
  assert.equal(await p.locator('[data-mopt="1"].sel').count(),1);
  await go('#/home');
  assert.equal(await p.locator('#exam-timer').count(),1,'the timed workspace stays open');
  await p.locator('#m-submit').click();
  assert.match(await p.locator('.submit-sheet').innerText(),/23/);
  await p.locator('#sub-yes').click();
  await p.waitForSelector('.report');
  assert.equal(await p.locator('.domain-result').count(),5);
  assert.equal(await p.locator('.breakdown').count(),10);
  st=await p.evaluate(()=>CISA.state);
  assert.equal(st.mockHistory[0].total,25);assert.equal(st.mockHistory[0].unanswered,23);
  ok('timed set with reload, submission and a report by domain');

  // A full paper, answered by script, gives a complete report.
  await go('#/practice?mode=mock&paper=A');
  await p.locator('#start-mock').click();
  await p.waitForSelector('#exam-timer');
  await p.evaluate(()=>{
    const s=JSON.parse(localStorage.cisa_exam_v2);
    s.qids.forEach((id,i)=>{s.answers[i]=i%6?CISA.Q_MAP[id].answer:(CISA.Q_MAP[id].answer+1)%4;});
    s.owner='test';localStorage.cisa_exam_v2=JSON.stringify(s);
  });
  await p.reload();
  await p.waitForSelector('#exam-timer');
  await p.locator('#m-submit').click();
  await p.locator('#sub-yes').click();
  await p.waitForSelector('.report');
  assert.match(await p.locator('.score-big').innerText(),/83%/);
  assert.equal(await p.locator('.goal-summary').count(),1);
  await go('#/plan?tab=stats');
  assert.match(await p.locator('.report-papers').innerText(),/A 卷 · 83%/);
  ok('150-question paper');

  // Plan: date, minutes, result.
  await go('#/plan');
  const date=await p.evaluate(()=>CISA.todayStr(60));
  await p.locator('#pl-date').fill(date);await p.locator('#pl-date').blur();
  await p.locator('#pl-minutes').fill('60');await p.locator('#pl-minutes').blur();
  st=await p.evaluate(()=>CISA.state.plan.routes[0]);
  assert.deepEqual([st.exam,st.minutes],[date,60]);
  await go('#/plan?tab=path');
  await p.locator('.route-result summary').click();
  await p.locator('#result-date').fill(await p.evaluate(()=>CISA.todayStr(-1)));
  await p.locator('[name=weak][value="4"]').check();
  await p.locator('#result-again').click();
  assert.deepEqual(await p.evaluate(()=>CISA.state.plan.routes[0].retake.sections),['4A','4B']);
  ok('plan and exam result');

  // Library, search in a Hong Kong term, calculation drill, comparison.
  await p.locator('.prefs-link').click();
  await p.locator('[data-theme-choice=dark]').click();
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),'dark');
  await p.locator('[data-theme-choice=auto]').click();
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),'light');
  await p.locator('#prefs-library').click();
  await p.locator('#library-search').fill('1205');
  assert.ok(await p.locator('#library-scroll .std-card').count()>=1);
  await p.locator('#library-close').click();
  await go('#/learn/guide?part=4&tab=terms');
  await p.locator('#term-search').fill('災');
  assert.ok(await p.locator('[data-term]').count()>=1);
  // Japanese: beside the lesson, after an answer, searchable, never in a paper,
  // and gone everywhere once it is switched off.
  await go('#/learn/guide?part=4&tab=ja');
  assert.ok(await p.locator('.ja-row blockquote').count()>=20);
  await p.locator('#ja-search').fill('せいび');
  assert.ok(await p.locator('.ja-row').count()>=1);
  await p.locator('#ja-search').fill('監査');
  assert.ok(await p.locator('.ja-row').count()>=3);
  await go('#/learn/1B2');
  assert.ok(await p.locator('#reading-ja .ja-row').count()>=5);
  assert.ok(await p.locator('.md .ja-in').count()>=2);
  await go('#/practice?mode=point&key=1B2.1');
  assert.equal(await p.locator('.ja-note').count(),0);
  await p.locator('[data-opt="1"]').click();
  assert.equal(await p.locator('.ja-note').count(),1);
  await p.locator('#q-exit').click();
  await p.evaluate(()=>StudyLanguage.dialog(CISA));
  await p.locator('[data-japanese="false"]').click();
  await p.locator('#lang-close').click();
  await go('#/learn/1B2');
  assert.equal(await p.locator('#view [lang=ja]').count(),0);
  await p.reload();await p.waitForSelector('#view .lesson');
  assert.equal(await p.locator('#view [lang=ja]').count(),0);
  await p.evaluate(()=>StudyLanguage.dialog(CISA));
  await p.locator('[data-japanese="true"]').click();
  await p.locator('#lang-close').click();
  assert.ok(await p.locator('#view [lang=ja]').count()>5);
  ok('Japanese terms');
  await go('#/learn/guide?part=4&tab=calc');
  await p.locator('#lab-value').fill('1');
  await p.locator('#lab-form button').click();
  assert.equal(await p.locator('.lab-result').count(),1);
  await go('#/learn/guide?part=5');
  await p.locator('.pair summary').first().click();
  await p.locator('[data-contrast-drill]').first().click();
  await p.waitForSelector('[data-opt]');
  await p.locator('#q-exit').click();
  ok('library, terms, calculations and paired cases');

  // Traditional display, dark theme, large type.
  await p.evaluate(()=>StudyLanguage.dialog(CISA));
  await p.locator('[data-script="hk"]').click();
  await p.locator('#lang-close').click();
  await go('#/home');
  assert.match(await p.locator('#view').innerText(),/學習/);
  await p.evaluate(()=>{CISA.state.settings.theme='dark';CISA.state.settings.scale='xl';CISA.saveState();CISA.applyTheme();});
  for(const r of ['#/home','#/learn/4B5','#/practice?mode=setup&part=0','#/practice?mode=mock']){
    await go(r);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=390,r+' overflows with extra large type');
  }
  ok('Traditional Chinese, dark theme and extra large type');

  // Backup out, wipe, back in.
  await go('#/plan?tab=stats');
  const [file]=await Promise.all([p.waitForEvent('download'),p.locator('#exp-json').click()]);
  const saved=await file.path();
  const before=await p.evaluate(()=>Object.values(CISA.state.qStats).reduce((n,q)=>n+q.attempts,0));
  await p.locator('#rst-all').click();await p.locator('#r-yes').click();
  assert.equal(await p.evaluate(()=>Object.keys(CISA.state.qStats).length),0);
  await p.locator('#imp-json').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:require('node:fs').readFileSync(saved)});
  await p.locator('#import-combine').click();
  assert.equal(await p.evaluate(()=>Object.values(CISA.state.qStats).reduce((n,q)=>n+q.attempts,0)),before);
  ok('backup, reset and restore');
  assert.deepEqual(errors,[]);
  await ctx.close();
}).catch(e=>{console.error(e);process.exit(1);});
