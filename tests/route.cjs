'use strict';
// The learning route in the page: primers, lessons, sets, module checks, the
// daily mix, reviews and exam results. Uses a fresh local profile only.
const {withSite}=require('./support.cjs');
const assert=require('node:assert/strict');
withSite(async(browser,site)=>{
  const ctx=await browser.newContext({locale:'zh-HK',viewport:{width:390,height:844},serviceWorkers:'block'});
  const base=process.env.CIA_URL||site.base,p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(9000);
  const go=path=>p.evaluate(path=>CIA.go('#/'+path),path);
  const hash=()=>p.evaluate(()=>location.hash);
  const now=()=>p.evaluate(()=>StudyPath.build(CIA).now);
  const current=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('cia_practice_v1')));
  // Answers the open set. "wrong" items are missed first.
  const answer=async(wrong=0)=>{
    const s=await current();
    for(let i=0;i<s.qids.length;i++){
      const id=await p.locator('.qmeta .mono').innerText();
      assert.equal(id,s.qids[i]);
      const at=await p.evaluate(([id,i,miss])=>{
        const order=JSON.parse(localStorage.getItem('cia_practice_v1')).orders[i],a=CIA.Q_MAP[id].answer;
        return order.indexOf(miss?(a+1)%4:a);
      },[id,i,i<wrong]);
      await p.locator('[data-opt="'+at+'"]').click();
      await p.locator('#q-next').click();
    }
    return s;
  };
  await p.goto(base+'#/home');
  await p.waitForSelector('#begin-today');
  assert.match(await p.locator('.board-title h1').innerText(),/今日學習/);
  assert.equal(await p.locator('.route-steps li').count(),5);
  assert.equal(await p.locator('.route-steps [aria-current="step"]').innerText().then(t=>t.replace(/\s/g,'')),'1入門');

  // Four primers, with self-checks that never enter the study record.
  await p.locator('#begin-today').click();
  await p.waitForSelector('#self-checks');
  assert.equal(await hash(),'#/learn/N1');
  assert.equal(await p.locator('.self-check').count(),4);
  const key=await p.evaluate(()=>__CIA_PATH__.primers.N1.check.map(c=>c.answer));
  await p.locator('[data-check="0"] [data-self="'+(key[0]+1)%3+'"]').click();
  assert.equal(await p.locator('[data-check="0"] .opt.right').count(),1);
  assert.equal(await p.locator('[data-check="0"] .opt.wrong').count(),1);
  assert.ok(await p.locator('[data-check="0"] .self-why').isVisible());
  await p.locator('[data-check="1"] [data-self="'+key[1]+'"]').click();
  assert.equal(await p.locator('[data-check="1"] .opt.wrong').count(),0);
  assert.equal(await p.evaluate(()=>Object.keys(CIA.state.qStats).length+Object.keys(CIA.state.journal||{}).length),0);
  await p.locator('#finish-primer').click();
  await p.waitForFunction(()=>location.hash==='#/learn/N2');
  await p.reload();
  await p.waitForSelector('#finish-primer');
  assert.ok(await p.evaluate(()=>CIA.state.lessonsDone.N1>0),'primer mark survives a reload');
  await go('learn/N1');
  await p.locator('#unread-primer').click();
  await p.waitForSelector('#unread-primer',{state:'detached'});
  assert.ok(await p.evaluate(()=>!CIA.state.lessonsDone.N1&&CIA.state.tombstones.lessons.N1>0));
  await p.locator('#skip-primers').click();
  await p.waitForSelector('#begin-today');
  assert.deepEqual([await now()].map(n=>[n.type,n.topic]),[['read','1C1']]);
  assert.equal(await p.locator('#begin-today').getAttribute('href'),'#/learn/1C1');
  console.log('OK four primers, self-checks, marks, undo and skipping the introduction');

  // Read, then practise the same lesson.
  await p.locator('#begin-today').click();
  await p.locator('#finish-lesson').click();
  await p.waitForSelector('#q-next');
  let s=await current();
  assert.match(s.id,/^S1C1-/);
  assert.equal(await hash(),'#/practice');
  assert.ok(await p.evaluate(ids=>ids.every(id=>CIA.Q_MAP[id].topicId==='1C1'&&!CIA.Q_MAP[id].form),s.qids));
  assert.ok(await p.evaluate(()=>CIA.state.lessonsDone['1C1']>0));
  // An unfinished set for the step is resumed instead of drawn again.
  await p.locator('[data-opt="0"]').click();
  await go('home');
  await p.waitForSelector('#begin-today');
  await go('practice?mode=path&step=lesson&topic=1C1');
  await p.waitForSelector('#q-next');
  assert.deepEqual((await current()).qids,s.qids);
  assert.equal((await current()).id,s.id);
  await p.evaluate(()=>{localStorage.removeItem('cia_practice_v1');const st=CIA.state;st.qStats={};st.journal={};st.wrongSrs={};st.exposed={};CIA.saveState();});
  await p.reload();
  await go('practice?mode=path&step=lesson&topic=1C1');
  await p.waitForSelector('#q-next');
  s=await answer(1);
  await p.waitForSelector('#route-outcome');
  assert.match(await p.locator('#route-outcome').innerText(),/1C1 已學完/);
  assert.ok(await p.locator('#path-next').isVisible());
  assert.ok(await p.locator('#next-seven').isVisible());
  assert.equal(await p.evaluate(()=>StudyPath.build(CIA).topics.find(t=>t.id==='1C1').state),'done');
  assert.equal(await p.evaluate(()=>StudyPath.build(CIA).learned),true);
  console.log('OK lesson, matching seven questions, resumed draft and result line');

  // A module check: a failed first try names what to repair.
  await go('plan?tab=path');
  await p.waitForSelector('.route-module');
  assert.equal(await p.locator('.route-module').count(),11);
  assert.deepEqual(await p.locator('.route-module').evaluateAll(a=>a.map(n=>n.dataset.module)),
    ['1C','1A','1B','1D','2A','2B','2C','3D','3B','3C','3A']);
  assert.equal(await p.locator('.route-module[open]').getAttribute('data-module'),'1C');
  await p.locator('[data-module="1D"] summary').click();
  await p.locator('[data-module="1D"] a[href*="step=check"]').click();
  await p.waitForSelector('#q-next');
  // One answer is not a day's lesson. The check is continued later.
  s=await current();
  await p.locator('[data-opt="0"]').click();
  await p.evaluate(()=>{for(const id of Object.keys(CIA.state.lessonsDone))CIA.state.lessonsDone[id]-=864e5;});
  await go('practice?mode=path&step=check&section=1D');
  await p.waitForSelector('#q-next');
  assert.equal((await current()).id,s.id);
  await p.evaluate(()=>{localStorage.removeItem('cia_practice_v1');});
  await p.reload();
  await go('practice?mode=path&step=check&section=1D');
  await p.waitForSelector('#q-next');
  s=await answer(6);
  assert.match(s.id,/^G1D-/);
  assert.match(await p.locator('#route-outcome').innerText(),/離通過還差 \d+ 題/);
  assert.equal(await p.evaluate(()=>StudyPath.build(CIA).mods['1D'].passed),false);
  await go('practice?mode=path&step=check&section=2C');
  await p.waitForSelector('#q-next');
  s=await answer(0);
  assert.match(await p.locator('#route-outcome').innerText(),/2C 模塊檢測已通過/);
  assert.equal(await p.evaluate(()=>StudyPath.build(CIA).mods['2C'].passed),true);
  // A weaker second try says so, and keeps the earlier pass.
  await go('practice?mode=path&step=check&section=2C');
  await p.waitForSelector('#q-next');
  await answer(7);
  assert.match(await p.locator('#route-outcome').innerText(),/未達八成。之前已通過/);
  await go('practice?mode=path&step=lesson&topic=1C1');
  await p.waitForSelector('#q-next');
  await answer(6);
  assert.match(await p.locator('#route-outcome').innerText(),/這組有把握答對 1 \/ 7/);
  await go('practice?mode=path&step=lesson&topic=9Z9');
  await p.waitForSelector('#start-seven,.training-page');
  console.log('OK eleven modules in route order, failed and passed checks, and an unknown step');

  // Missed items wait for another day. Then one tap starts the reviews.
  assert.notEqual((await now()).type,'review');
  await p.evaluate(()=>{for(const s of Object.values(CIA.state.qStats))s.lastAt-=864e5;CIA.saveState();});
  await go('home');
  await p.waitForSelector('#begin-today');
  let n=await now();
  assert.equal(n.type,'review');
  await p.locator('#begin-today').click();
  await p.waitForSelector('.quiz-top');
  // An unfinished round is continued from the same button.
  const round=await p.evaluate(()=>JSON.parse(localStorage.getItem('cia_review_v1')).id);
  await go('home');
  await p.reload();
  await p.waitForSelector('#begin-today');
  await p.locator('#begin-today').click();
  await p.waitForSelector('.quiz-top');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('cia_review_v1')).id),round);
  for(let i=0;i<n.n;i++){
    const at=await p.evaluate(()=>{
      const d=JSON.parse(localStorage.getItem('cia_review_v1'));
      return d.order.indexOf(CIA.Q_MAP[d.queue[d.idx]].answer);
    });
    await p.locator('.opt').nth(at).click();
    await p.locator('[data-rrate="2"]').click();
  }
  await p.waitForSelector('#begin-today');
  assert.equal(await hash(),'#/home');
  console.log('OK reviews from the route return to today');

  // The daily mix leaves other parts out and avoids sealed papers.
  await p.evaluate(()=>{for(const id of ['1C2','1C3','1C4'])CIA.state.lessonsDone[id]=Date.now()-864e5*2;CIA.saveState();});
  await go('practice?mode=path&step=mix');
  await p.waitForSelector('#q-next');
  s=await current();
  assert.equal(s.qids.length,7);
  assert.match(s.id,/^D0/);
  assert.ok(await p.evaluate(ids=>ids.every(id=>!CIA.Q_MAP[id].form),s.qids));
  await go('home');
  await go('practice?mode=path&step=mix');
  await p.waitForSelector('#q-next');
  assert.equal((await current()).id,s.id);
  await answer(1);
  await p.waitForSelector('#path-next');
  assert.equal(await p.evaluate(()=>StudyPath.build(CIA).mixed),1);

  // Learners with a history choose how much to read again.
  await p.evaluate(()=>{
    for(const id of CIA.PART_MAP[2].questionIds.slice(0,60))CIA.recordAnswer(id,CIA.Q_MAP[id].answer);
    CIA.saveState();
  });
  await go('plan?tab=path');
  await p.locator('[data-path="fast"]').click();
  assert.equal(await p.locator('[data-path="fast"]').getAttribute('aria-pressed'),'true');
  await p.reload();
  await p.waitForSelector('[data-path="fast"][aria-pressed="true"]');
  assert.equal(await p.evaluate(()=>CIA.state.settings.path),'fast');
  await p.locator('[data-path=""]').click();
  assert.equal(await p.evaluate(()=>'path' in CIA.state.settings),false);

  // Exam results: one part failed and booked again, one passed.
  await p.locator('.route-result summary').click();
  await p.locator('#result-part').selectOption('1');
  assert.equal(await p.locator('#result-date').inputValue(),'');
  await p.locator('#result-again').click();
  assert.equal(await p.evaluate(()=>!!CIA.state.plan.routes?.[1]?.retake),false);
  await p.locator('[name=weak][value="1B"]').check();
  await p.locator('#result-date').fill(await p.evaluate(()=>CIA.todayStr(-9)));
  await p.locator('#result-again').click();
  const route=await p.evaluate(()=>CIA.state.plan.routes[1]);
  assert.deepEqual(route.retake.sections,['1B']);
  assert.equal(route.done,false);
  await p.reload();
  await p.waitForSelector('.route-page');
  assert.deepEqual(await p.evaluate(()=>CIA.state.plan.routes[1].retake),route.retake);
  await p.locator('.route-result summary').click();
  await p.locator('#result-part').selectOption('2');
  await p.locator('#result-pass').click();
  assert.equal(await p.evaluate(()=>CIA.state.plan.routes[2].done),true);
  assert.equal(await p.locator('#result-part option[value="2"]').count(),0);
  await p.evaluate(()=>StudyCalendar.set(CIA,3,{exam:CIA.todayStr(-2)},false));
  await go('home');
  await p.waitForSelector('.route-notice');
  await p.locator('.route-notice').click();
  await p.waitForSelector('section.route-result');
  assert.equal(await p.locator('#result-part').inputValue(),'3');
  console.log('OK daily mix, reading choice, results, resit and waiting for a score');

  await go('learn/exam?at=day');
  await p.waitForSelector('#guide-day');
  assert.equal(await p.locator('.exam-guide').count(),5);
  assert.ok(await p.locator('.exam-guide a[href^="https://"]').count()>10);
  assert.equal(await p.evaluate(()=>StudyLanguage.text('考试 30 天后重考，数天后公布')),'考試 30 天後重考，數天後公佈');
  await go('learn');
  await p.locator('.route-shelf summary').click();
  assert.equal(await p.locator('.route-shelf [data-primer]').count(),8);
  await go('learn/2B5');
  assert.ok(await p.locator('.route-need a').count()>0);
  for(const mode of ['en','zh','bilingual']){
    await p.evaluate(mode=>{CIA.state.settings.lang=mode;CIA.saveState();},mode);
    for(const path of ['learn/N5','learn/exam']){
      await go(path);
      const text=await p.locator('.reading-main').innerText();
      if(mode==='en')assert.doesNotMatch(text,/\p{Script=Han}/u,path);
      if(mode==='zh')assert.doesNotMatch(text,/\b(the|and|with)\b/,path);
    }
  }
  for(const width of [320,390,720,800,920,1080,1366])for(const path of ['home','plan?tab=path','learn','learn/N3','learn/exam']){
    await p.setViewportSize({width,height:760});
    await go(path);
    await p.waitForTimeout(30);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' @ '+width);
  }
  assert.deepEqual(errors,[]);
  console.log('OK exam guide, primer shelf, background links, three languages and seven widths');
  await ctx.close();
});
