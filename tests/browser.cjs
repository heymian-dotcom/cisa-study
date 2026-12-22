'use strict';
// Use a new, isolated profile. All data is disposable and no real sync is used.
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
const app=process.env.CIA_URL;
const errors=[];
const javascriptErrors=p=>p.on('pageerror',e=>errors.push(e.message));
const draft=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('cia_exam_v2')));
const go=(p,hash)=>p.evaluate(hash=>CIA.go('#/'+hash),hash);
const state=p=>p.evaluate(()=>CIA.state);
const mobile={width:390,height:844};
async function pageIn(ctx,base,hash='home'){
  const p=await ctx.newPage();
  javascriptErrors(p);
  p.setDefaultTimeout(9000);
  await p.goto(base+'#/'+hash);
  await p.waitForFunction(()=>!!window.CIA?.getRouteKey && !!window.Exam);
  return p;
}
async function fit(p,name){
  const stats=await p.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    return {
      width, actual:document.documentElement.scrollWidth,
      nodes:[...document.querySelectorAll('#view *')].filter(e=>e.getBoundingClientRect().right>width+1)
        .slice(0,4).map(e=>[e.tagName,e.id,e.className,e.textContent?.trim().slice(0,25)])
    };
  });
  assert.ok(stats.actual<=stats.width+1,name+' '+JSON.stringify(stats));
}
async function layouts(browser,base) {
  const ctx=await browser.newContext({locale:'zh-HK',serviceWorkers:'block',viewport:mobile});
  const p=await pageIn(ctx,base);
  assert.equal(await p.locator('html').getAttribute('lang'),'zh-HK');
  assert.equal(await p.evaluate(()=>CIA.state.settings.lang),'bilingual');
  assert.equal(await p.locator('.route-steps li').count(),5);
  await go(p,'plan?tab=stats');
  assert.equal(await p.locator('.overview>div').count(),5);
  for(const width of [320,390,768,900,1366]){
    await p.setViewportSize({width,height:800});
    for(const hash of ['home','learn?part=2','learn/checklist?part=1','learn/checklist?part=3&item=3B1a','learn/3D8','learn/guide?part=1','learn/guide?part=2&tab=calc','learn/guide?part=3&tab=topical','learn/guide?part=2&tab=terms',
        'learn/N2','learn/exam','practice?part=2','practice?mode=mock&part=1&paper=C','review','cards','plan','plan?tab=path','plan?tab=stats']){
      await go(p,hash);
      await fit(p,hash);
    }
    console.log('OK responsive routes',width);
  }
  await p.setViewportSize(mobile);
  await p.locator('#mob-theme').click();
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  await go(p,'learn/guide?part=1');
  const search=p.locator('#case-filter');
  assert.match(await search.getAttribute('placeholder'),/準則/);
  await search.fill('確認');
  assert.ok(await p.locator('.pair').count()>0);
  await search.fill('1A1');
  await p.locator('.pair summary').first().click();
  assert.ok(await p.locator('.pair[hidden]').count()===0);
  assert.ok(await p.locator('.answers').first().isVisible());
  await search.fill('nothingmatches12345');
  assert.equal(await p.locator('.pair').count(),0);
  await p.locator('#mob-lang').click();
  await p.locator('[data-script=cn]').click();
  assert.match(await search.getAttribute('placeholder'),/准则/);
  assert.equal(await search.inputValue(),'nothingmatches12345');
  await p.locator('[data-script=hk]').click();
  await p.locator('#lang-close').click();
  assert.match(await search.getAttribute('aria-label'),/對照/);
  await p.locator('#mob-gias').click();
  await p.locator('#gias-search').fill('7.1');
  await p.waitForSelector('[data-ref-id="7.1"]');
  await p.locator('#gias-expand-all').click();
  assert.ok(await p.locator('#gias-scroll [data-ref-id="7.1"][open]').count());
  await p.locator('#gias-search').fill('獨立性');
  await p.waitForSelector('#gias-scroll [data-ref-id="7.1"]');
  await p.locator('#gias-lang-btn').click();
  await p.locator('#close-gias').click();
  await go(p,'learn/guide?part=2&tab=calc');
  await p.locator('#lab-type').selectOption('0');
  const stem=await p.locator('.lab-stem').innerText();
  await p.locator('#lab-value').fill('2e4');
  await p.locator('#lab-form button').click();
  assert.ok(await p.locator('#lab-error').innerText());
  await p.locator('#lab-value').fill('0');
  await p.locator('#lab-form button').click();
  assert.ok(await p.locator('.lab-result').count());
  await p.locator('#lab-retry').click();
  assert.notEqual(await p.locator('.lab-stem').innerText(),stem);
  assert.equal(await p.locator('#lab-value').inputValue(),'');
  await go(p,'cards?topic=1A1');
  await p.locator('#fc-flip-btn').click();
  await p.locator('[data-fcr="2"]').click();
  assert.equal(Object.keys((await state(p)).cardSrs).length,1);
  await p.locator('#fct-gloss').click();
  await p.locator('#gl-search').fill('審計');
  assert.ok(await p.locator('#gl-tbody tr').count());
  await go(p,'plan');
  await p.locator('#pl-scope').selectOption('3');
  await p.locator('#pl-goal').selectOption('20');
  await p.locator('#pl-days').selectOption('6');
  const end=await p.evaluate(()=>CIA.todayStr(37));
  await p.locator('#pl-date').fill(end);
  await p.waitForFunction(end=>CIA.state.plan.examDate===end,end);
  await p.reload();
  assert.equal((await state(p)).plan.examDate,end);
  assert.equal((await state(p)).plan.daysPerWeek,6);
  assert.equal((await state(p)).settings.dailyGoalQ,20);
  await go(p,'plan?tab=stats');
  assert.equal(await p.locator('[data-focus="3"]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  await ctx.close();
  console.log('OK languages, dark mode, search, GIAS, cases, calculations, flashcards and saved plan');
}

async function option(p,id,match=true){
  const en=await p.evaluate(id=>{
    const q=CIA.Q_MAP[id];
    return q.options[q.answer].en;
  },id);
  const choices=await p.locator('.opt .ot .en').allInnerTexts();
  const idx=choices.findIndex(t=>t.toLowerCase().trim()===en.replaceAll('**','').replaceAll('*','').trim().toLowerCase());
  assert.ok(idx>=0,'Cannot find option '+id+' '+en);
  await p.locator('.opt').nth(match?idx:(idx+1)%4).click();
}
async function practice(browser,base) {
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:mobile,locale:'en-US'});
  const p=await pageIn(ctx,base,'practice?part=1');
  await p.locator('#f-sec').selectOption('1A');
  await p.locator('#f-top').selectOption('1A1');
  await p.locator('#f-status').selectOption('unseen');
  await p.locator('#f-count').selectOption('5');
  await p.locator('#start-prac').click();
  const id=await p.locator('.qmeta .mono').innerText();
  assert.ok(await p.evaluate(id=>CIA.Q_MAP[id]?.topicId==='1A1' && !CIA.Q_MAP[id].form && CIA.TOPIC_MAP['1A1'].questionIds.includes(id),id),id);
  await p.locator('#q-bm').click();
  await p.locator('#q-exit').click();
  await p.locator('#start-prac').click();
  const fresh=await p.locator('.qmeta .mono').innerText();
  assert.notEqual(id,fresh);
  await p.locator('#q-doubt').click();
  await option(p,fresh);
  const first=(await state(p)).qStats[fresh];
  assert.equal(first.firstUnsure,true);
  assert.equal(first.firstCorrect,true);
  assert.equal(first.firstSeen,false);
  assert.ok((await state(p)).wrongSrs[fresh].uncertain);
  await p.locator('[data-reason]').selectOption('1');
  await p.locator('#q-next').click();
  const second=await p.locator('.qmeta .mono').innerText();
  await option(p,second,false);
  await p.locator('[data-reason]').selectOption('3');
  assert.equal((await state(p)).qStats[second].reason,3);
  await p.locator('#q-prev').click();
  assert.equal(await p.locator('.opt.right').count(),1);
  assert.equal(await p.locator('.opt[disabled]').count(),4);
  await p.locator('.practice-remedy a').click();
  await p.locator('#return-practice').click();
  assert.equal(await p.locator('.qmeta .mono').innerText(),fresh);
  assert.equal((await state(p)).qStats[fresh].attempts,1);
  await p.locator('#q-next').click();
  for(let n=0;n<3;n++){
    await p.locator('#q-next').click();
    const next=await p.locator('.qmeta .mono').innerText();
    await option(p,next);
  }
  await p.locator('#q-next').click();
  assert.equal(await p.locator('.score-big').innerText(),'80%');
  assert.equal(await p.locator('details.wq').count(),2);
  await p.locator('#transfer').click();
  const transfer=await p.locator('.qmeta .mono').innerText();
  assert.ok(await p.evaluate(id=>CIA.Q_MAP[id]?.topicId==='1A1' && !CIA.Q_MAP[id].form && CIA.TOPIC_MAP['1A1'].questionIds.includes(id),transfer),transfer);
  assert.ok(!(await state(p)).qStats[transfer]);
  await go(p,'home');
  assert.equal(await p.locator('.reason-summary .history-entry').count(),2);
  await p.locator('a[href*="mode=cause"][href*="reason=3"]').click();
  assert.notEqual(await p.locator('.qmeta .mono').innerText(),second);
  await p.locator('#q-exit').click();
  await go(p,'review?due=1');
  const firstSrs=await p.evaluate(()=>CIA.getDueWrongIds(1)[0]);
  await option(p,firstSrs,false);
  assert.equal(await p.locator('[data-rrate][disabled]').count(),3);
  assert.equal(await p.locator('#rs-remove').count(),0);
  await p.locator('[data-rrate="0"]').click();
  const secondSrs=firstSrs===fresh?second:fresh;
  await option(p,secondSrs);
  await p.locator('[data-rrate="1"]').click();
  assert.equal((await state(p)).qStats[secondSrs].uncertain,true);
  await option(p,firstSrs);
  await p.locator('[data-rrate="2"]').click();
  assert.equal((await state(p)).qStats[firstSrs].uncertain,false);
  assert.equal((await state(p)).wrongSrs[firstSrs].uncertain,false);
  assert.equal(await p.evaluate(()=>CIA.getDueWrongIds(1).length),0);
  await p.locator('[data-rtab=all]').click();
  assert.equal(await p.locator('details.wq').count(),2);
  assert.equal(await p.locator('.wq .why').count(),8);
  await p.locator('[data-rtab=bookmarks]').click();
  await p.locator('#drill-bm').click();
  await option(p,id);
  assert.equal((await state(p)).qStats[id].firstSeen,true);
  await ctx.close();
  console.log('OK practice exposure, flags, shuffled choices, answers, reasons, transfer, lesson return, SRS and bookmarks');
}

async function timed(browser,base){
  const ctx=await browser.newContext({locale:'zh-HK',serviceWorkers:'block',viewport:{width:320,height:694}});
  const one=await pageIn(ctx,base,'practice?mode=mock&part=3&paper=T');
  await one.locator('#start-mock').click();
  const orig=await draft(one);
  await fit(one,'timed');
  await one.locator('[data-mopt="2"]').click();
  await one.locator('#m-flag').click();
  await one.locator('#m-lang').click();
  await one.locator('[data-language=en]').click();
  await one.locator('#lang-close').click();
  assert.equal(await one.locator('.qstem-alt').count(),0);
  assert.doesNotMatch(await one.locator('.qstem').innerText(),/\p{Script=Han}/u);
  assert.equal(await one.locator('[data-mopt="2"].sel').count(),1);
  assert.equal((await draft(one)).startedAt,orig.startedAt);
  await one.locator('#m-lang').click();
  await one.locator('[data-language=zh]').click();
  await one.locator('#lang-close').click();
  assert.match(await one.locator('.qstem').innerText(),/\p{Script=Han}/u);
  await one.locator('#m-lang').click();
  await one.locator('[data-language=bilingual]').click();
  await one.locator('#lang-close').click();
  assert.equal(await one.locator('.qstem-alt').count(),1);
  await go(one,'learn/1A1');
  await one.waitForSelector('#m-next');
  assert.equal(await one.locator('.lesson').count(),0);
  const two=await pageIn(ctx,base);
  const copy=await draft(two);
  assert.equal(orig.id,copy.id);
  assert.notEqual(orig.owner,copy.owner);
  assert.equal(copy.answers[0],orig.orders[0][2]);
  await one.waitForFunction(()=>!CIA.hasActiveExam());
  assert.equal(await one.locator('#m-next').count(),0);
  await two.locator('#m-next').click();
  await two.locator('#m-submit').click();
  // Simulate the browser returning after the exam clock expired, while the
  // confirmation dialog is still open. No candidate-facing wait is needed.
  await two.evaluate(()=>{
    const real=Date.now.bind(Date),remaining=JSON.parse(localStorage.cia_exam_v2).totalSec*1000;
    Date.now=()=>real()+remaining+2000;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pageshow'));
  });
  await two.waitForSelector('#mr-back');
  assert.equal(await two.locator('#sub-yes').count(),0);
  assert.equal(await draft(two),null);
  const r=(await state(two)).mockHistory[0];
  assert.equal(r.unanswered,17);
  assert.equal(r.secSpent,18*72);
  assert.equal(r.detail.qids[1],orig.qids[1]);
  assert.equal(r.detail.answers[1],undefined);
  assert.equal(await two.locator('[data-rf=slow]').innerText().then(t=>t.includes('1')),true);
  await fit(two,'report');
  await one.waitForFunction(()=>CIA.state.mockHistory.length===1);
  await one.evaluate(()=>CIA.recordAnswer('3A1-01',CIA.Q_MAP['3A1-01'].answer));
  await two.waitForFunction(()=>CIA.state.qStats['3A1-01']?.attempts===1);
  assert.equal((await state(two)).mockHistory.length,1);
  await two.locator('[data-rf=all]').click();
  const id=orig.qids[2];
  const entry=two.locator('[data-report-q="'+id+'"]');
  if (!await entry.evaluate(d=>d.open)) await entry.locator(':scope > summary').click();
  assert.ok(await entry.evaluate(d=>d.open));
  await entry.locator('[data-save-q]').click();
  assert.ok((await state(two)).bookmarks[id]);
  await entry.locator('[data-reason]').selectOption('6');
  await entry.locator('a[href="#/learn/'+id.slice(0,3)+'"]').click();
  await two.locator('#return-practice').click();
  assert.ok(await entry.locator('[data-save-q]').isVisible());
  assert.equal(await entry.locator('[data-reason]').inputValue(),'6');
  await entry.locator('[data-similar]').click();
  const nextId=await two.locator('.qmeta .mono').innerText();
  assert.equal(nextId.slice(0,3),id.slice(0,3));
  assert.ok(await two.evaluate(([q,o])=>!CIA.Q_MAP[q].form && (!CIA.Q_MAP[o].objectiveId ||
    CIA.Q_MAP[q].objectiveId===CIA.Q_MAP[o].objectiveId),[nextId,id]));
  await two.reload();
  assert.equal((await state(two)).mockHistory.length,1);
  await go(two,'practice?mode=mock&part=3&paper=T');
  assert.match(await two.locator('[data-mode=T] .fresh').innerText(),/\b0\s*\/\s*18/);
  await ctx.close();
  console.log('OK timer, language during exam, exclusive tab, expiry, durable report, bookmark and return');
}
async function recovery(browser,base){
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:mobile});
  const p=await pageIn(ctx,base,'practice?mode=mock&part=2&paper=quick');
  await p.locator('#start-mock').click();
  await p.locator('#m-next').click();
  const s=await draft(p);
  await p.close();
  const late=await ctx.newPage();
  javascriptErrors(late);
  await late.addInitScript(ts=>{const now=Date.now.bind(Date);Date.now=()=>now()+ts;},(s.totalSec+1)*1000);
  await late.goto(base);
  await late.waitForSelector('#mr-back',{timeout:8000});
  assert.equal((await state(late)).mockHistory[0].unanswered,40);
  assert.equal(await draft(late),null);
  await late.reload();
  assert.equal((await state(late)).mockHistory.length,1);
  await late.evaluate(()=>{
    const x=CIA.defaultState();
    x.settings.dailyGoalQ='invalid';
    x.plan.examDate='2027-13-45';
    x.wrongSrs['1A1-01']={due:10,interval:'not numeric'};
    x.qStats['1A1-02']={attempts:2,correct:9};
    x.activity[CIA.todayStr()]={q:'NaN'};
    x.mockHistory=[null,{},'bad'];
    CIA.setState(x);
    localStorage.cia_exam_v2=JSON.stringify({kind:'mock',mode:'quick',part:1,qids:[]});
  });
  await late.reload();
  assert.equal(await draft(late),null);
  const current=await state(late);
  assert.ok(current.plan.examDate!=='2027-13-45');
  assert.equal(current.qStats['1A1-02'].correct,2);
  assert.deepEqual(current.mockHistory,[]);
  assert.equal(current.settings.dailyGoalQ,15);
  assert.equal(current.wrongSrs['1A1-01'].interval,0);
  await ctx.close();
  console.log('OK expired offline draft, no duplicate submission and malformed-data recovery');
}
withSite(async(browser,site)=>{
  const base=app||site.base;
  for(const task of [layouts,wording,references,checklist,glossary,topical,practice,timed,recovery,sprint,agenda]) {
    if(!process.env.SUITE || process.env.SUITE===task.name) await task(browser,base);
    assert.deepEqual(errors,[]);
  }
});

async function checklist(browser,base) {
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:mobile,locale:'zh-HK'});
  const p=await pageIn(ctx,base,'learn?part=3');
  const rows=p.locator('.skill-row');
  const search=p.locator('#skill-search');
  await p.locator('a[href="#/learn/checklist?part=3"]').click();
  assert.equal(await rows.count(),70);
  await search.fill('3B1');
  assert.equal(await rows.count(),7);
  await search.fill('audit universe');
  assert.ok(await rows.count()>=2);
  await p.locator('#skill-clear').click();
  await p.locator('#skill-section').selectOption('3C');
  assert.ok(await rows.count()>0);
  assert.ok(await rows.evaluateAll(list=>list.every(el=>el.dataset.skill.startsWith('3C'))));
  await p.locator('.checklist .seg a').nth(1).click();
  assert.equal(await rows.count(),60);
  await p.locator('.checklist .seg a').nth(0).click();
  assert.equal(await rows.count(),97);
  await search.fill('諮詢服務');
  assert.ok(await p.locator('[data-skill="1A4c"]').isVisible());
  await search.fill('1A4c');
  assert.equal(await rows.count(),1);
  await rows.locator('summary').click();
  assert.equal(await rows.locator('.syllabus-source a').count(),3);
  assert.ok(await rows.locator('.syllabus-source a').first().isVisible());
  await rows.locator('[data-practise-skill]').click();
  const ids=new Set();
  for(let i=0;i<3;i++){
    const id=await p.locator('.qmeta .mono').innerText();
    assert.ok(await p.evaluate(id=>{
      const q=CIA.Q_MAP[id];
      return q?.objectiveId==='1A4c' && !q.form && CIA.OBJECTIVES['1A4c'].base.includes(id);
    },id),id);
    assert.ok(!ids.has(id));
    ids.add(id);
    assert.equal(await p.locator('.skill-note').count(),0);
    await option(p,id,i!==2);
    await p.locator('.skill-note a[href*="learn/checklist"]').click();
    assert.match(await search.inputValue(),/1A4c/);
    assert.equal(await rows.count(),1);
    assert.match(await rows.locator('.badge').innerText(),[/練習中/,/兩題首次答對/,/待複習|待復習/][i]);
    await p.locator('#return-practice').click();
    assert.equal(await p.locator('.qmeta .mono').innerText(),id);
    assert.equal((await state(p)).qStats[id].attempts,1);
    await p.locator('#q-next').click();
  }
  assert.equal(await p.locator('.score-big').innerText(),'67%');
  await p.locator('.quiz a[href="#/learn/checklist?part=1"]').click();
  await p.locator('#skill-status').selectOption('weak');
  assert.equal(await rows.count(),1);
  assert.equal(await rows.getAttribute('data-skill'),'1A4c');
  await p.locator('#return-practice').click();
  await p.locator('#transfer').click();
  const next=await p.locator('.qmeta .mono').innerText();
  assert.ok(!ids.has(next));
  assert.equal(next.slice(0,3),'1A4');
  assert.ok(await p.evaluate(id=>!CIA.Q_MAP[id].form && CIA.Q_MAP[id].objectiveId==='1A4c',next));
  await go(p,'home');
  await go(p,'plan?tab=stats');
  await p.locator('.coverage-overview a[href*="mode=coverage"]').click();
  for(let i=0;i<10;i++){
    const id=await p.locator('.qmeta .mono').innerText();
    assert.ok(!ids.has(id));
    ids.add(id);
    assert.ok(await p.evaluate(id=>!CIA.Q_MAP[id].form && !!CIA.Q_MAP[id].objectiveId,id));
    await option(p,id);
    await p.locator('#q-next').click();
  }
  await ctx.close();
  console.log('OK 227 objectives, bilingual search, coverage, status changes, lesson return and fresh practice');
}

async function topical(browser,base) {
  const ctx=await browser.newContext({locale:'zh-HK',serviceWorkers:'block',viewport:{width:320,height:680}});
  const p=await pageIn(ctx,base,'plan');
  await p.evaluate(()=>{CIA.state.plan.examDate='2027-04-20';CIA.rerender();});
  const notice=p.locator('.tr-plan>p');
  assert.match(await notice.innerText(),/第三方/);
  assert.doesNotMatch(await notice.innerText(),/組織/);
  await p.locator('.tr-plan summary').click();
  assert.match(await p.locator('.tr-plan details').innerText(),/2027-10/);
  assert.match(await p.locator('.tr-plan details').innerText(),/反腐敗[\s\S]*2027-11-23/);
  await p.locator('.tr-plan a.btn').click();
  assert.match(await p.locator('.tr-course h2').innerText(),/Third-Party/);
  for(let i=0;i<4;i++){
    await p.locator('.tr-course a.btn').nth(i).click();
    const q=p.locator('.tr-case');
    assert.equal(await q.count(),3);
    for(let j=0;j<3;j++){
      const el=q.nth(j);
      await el.locator('.opt').nth(j%2).click();
      assert.equal(await el.locator('.opt:disabled').count(),2);
      assert.equal(await el.locator('.opt.right').count(),1);
      assert.ok(await el.locator('.skill-note').isVisible());
    }
    assert.match(await p.locator('#tr-stat').innerText(),/3 \/ 3/);
    await fit(p,'topical');
    await p.locator('#mob-lang').click();
    await p.locator('[data-language=en]').click();
    await p.locator('#lang-close').click();
    assert.equal(await q.locator('.opt.right').count(),3);
    assert.doesNotMatch(await q.first().locator('.lab-stem').innerText(),/\p{Script=Han}/u);
    await p.locator('#tr-reset').click();
    assert.equal(await q.locator('.skill-note').count(),0);
  }
  assert.deepEqual((await state(p)).qStats,{});
  await ctx.close();
  console.log('OK timed syllabus changes and all 12 supplemental risk cases');
}

async function sprint(browser,base) {
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:320,height:680},locale:'zh-HK'});
  const p=await pageIn(ctx,base,'practice?mode=mock&part=1&paper=sprint');
  const choose=async lang=>{
    await p.locator('#choose-lang').click();
    await p.locator('[data-language="'+lang+'"]').click();
    await p.locator('#lang-close').click();
  };
  await fit(p,'sprint introduction');
  await choose('en');
  await p.locator('#start-mock').click();
  const d=await draft(p);
  assert.equal(d.language,'en');
  assert.equal(d.fresh.length,25);
  assert.equal(d.totalSec,1800);
  await p.keyboard.press('k');
  const pad=p.locator('#keypad');
  assert.ok(await pad.getAttribute('open')!==null);
  for(const key of ['1','2','3','/','3','Enter']) await p.keyboard.press(key);
  assert.equal(await pad.locator('output').innerText(),'41');
  await fit(p,'English open keypad on a narrow phone');
  assert.deepEqual((await draft(p)).answers,{});
  await p.keyboard.press('Escape');
  await p.keyboard.press('1');
  await p.keyboard.press('2');
  assert.deepEqual(Object.keys((await draft(p)).answers),['0']);
  assert.equal((await draft(p)).picks.length,1);
  await pad.locator('summary').click();
  assert.equal(await pad.locator('output').innerText(),'41');
  await pad.locator('[data-calc="clear"]').click();
  for(const key of ['1','/','0','=']) await pad.locator('[data-calc="'+key+'"]').click();
  assert.match(await pad.locator('output').innerText(),/不能除以零/);
  await pad.locator('[data-fold]').click();
  await p.locator('#m-next').click();
  await pad.locator('summary').click();
  assert.equal(await pad.locator('output').innerText(),'0');
  await pad.locator('[data-fold]').click();
  await p.reload();
  await p.waitForSelector('#exam-timer');
  assert.equal((await draft(p)).picks.length,1);
  for(let i=1;i<25;i++){
    await p.keyboard.press('a');
    if(i<24) await p.keyboard.press('ArrowRight');
  }
  const submit=async()=>{
    await p.locator('#m-submit').click();
    await p.locator('#sub-yes').click();
    await p.waitForSelector('.report');
  };
  await submit();
  assert.equal(await p.locator('.pace-table tbody tr').count(),3);
  assert.equal((await state(p)).mockHistory[0].detail.picks.length,25);
  await fit(p,'small sprint report');
  assert.match(await p.locator('[data-trial="en"]').innerText(),/1 組/);
  await p.locator('.pace-card a').click();
  await choose('zh');
  await p.locator('#start-mock').click();
  assert.equal((await draft(p)).language,'zh');
  assert.equal(new Set([...(await draft(p)).qids,...d.qids]).size,50);
  await p.locator('#m-lang').click();
  await p.locator('[data-language="en"]').click();
  await p.locator('#lang-close').click();
  assert.equal((await draft(p)).language,'mixed');
  await submit();
  assert.match(await p.locator('[data-trial="zh"]').innerText(),/0 組/);
  await go(p,'practice?topic=2B5');
  await p.waitForSelector('#q-doubt');
  await p.keyboard.press('k');
  await p.keyboard.press('3');
  await p.keyboard.press('+');
  await p.keyboard.press('2');
  await p.keyboard.press('Enter');
  assert.equal(await pad.locator('output').innerText(),'5');
  assert.equal(await p.locator('.explain').count(),0);
  await p.keyboard.press('Escape');
  await p.keyboard.press('a');
  assert.equal(await p.locator('.explain').count(),1);
  await ctx.close();
  console.log('OK timed language trials, pace checkpoints, calculator and answer shortcut isolation');
}

async function glossary(browser,base){
  const ctx=await browser.newContext({locale:'zh-HK',serviceWorkers:'block',viewport:{width:320,height:680}});
  const p=await pageIn(ctx,base);
  await p.locator('.lab-links a[href*="tab=terms"]').click();
  const search=p.locator('#term-search'),rows=p.locator('[data-term]');
  assert.equal(await rows.count(),145);
  await search.fill('AI');
  assert.equal(await rows.count(),1);
  assert.ok(await rows.locator('[href$="2-syllabus-cht.pdf#page=5"]').count());
  for(const [term,id] of [['風險胃納','1C5b'],['風險偏好','1C5b'],['Risk appetite','1C5b'],
    ['风险偏好','1C5b'],['規範分析','2B4e'],['稽核體系','3B1a'],['風險承受','3D6c']]){
    await search.fill(term);
    assert.ok(await p.locator('[data-term="'+id+'"]').count()>=1,term);
  }
  assert.equal(await p.evaluate(()=>StudyLanguage.query('風險承受能力')),'风险承受能力');
  assert.equal(await p.evaluate(()=>StudyLanguage.query('任務')),'任务');
  await search.fill('規範分析');
  await p.locator('[data-terms-part="1"]').click();
  assert.equal(await rows.count(),0);
  await p.locator('[data-terms-part="2"]').click();
  assert.equal(await rows.count(),1);
  await p.locator('#mob-lang').click();
  await p.locator('[data-script=cn]').click();
  await p.locator('#lang-close').click();
  assert.equal(await rows.locator('b').innerText(),'規範分析');
  assert.match(await rows.innerText(),/处方性分析/);
  await rows.locator('summary').click();
  await fit(p,'terms');
  await rows.locator('[data-term-practice]').click();
  const id=await p.locator('.qmeta .mono').innerText();
  assert.ok(await p.evaluate(id=>!CIA.Q_MAP[id].form && CIA.Q_MAP[id].objectiveId==='2B4e',id));
  assert.equal(await p.locator('.term-note').count(),0);
  await option(p,id);
  await p.locator('.term-note summary').click();
  assert.match(await p.locator('.term-note').innerText(),/規範分析/);
  await p.locator('#q-exit').click();
  await go(p,'learn/checklist?part=3');
  await p.locator('#skill-search').fill('稽核體系');
  assert.ok(await p.locator('[data-skill="3B1a"]').isVisible());
  await go(p,'learn/1C5');
  await p.locator('.lab-links a[href*="tab=terms"]').click();
  assert.equal(await search.inputValue(),'1C5');
  await p.locator('#term-clear').click();
  assert.equal(await rows.count(),145);
  await go(p,'cards');
  await p.locator('#fct-gloss').click();
  const body=p.locator('#gl-tbody tr'),more=p.locator('#gl-more');
  assert.equal(await body.count(),60);
  await fit(p,'glossary');
  for(let i=0;i<7;i++) await more.click();
  assert.equal(await body.count(),460);
  assert.ok(!await more.isVisible());
  await p.locator('#gl-search').fill('風險胃納');
  assert.ok(await body.locator('b',{hasText:'Risk Appetite'}).count()>=1);
  await p.locator('#gl-search').fill('');
  assert.equal(await body.count(),60);
  await ctx.close();
  console.log('OK 145 outline terms, script retention, 460 flashcard glossary entries and targeted practice');
}

async function agenda(browser,base){
  const ctx=await browser.newContext({locale:'zh-HK',serviceWorkers:'block',viewport:mobile});
  const p=await pageIn(ctx,base);
  assert.match(await p.locator('.target-date').innerText(),/預設/);
  const qids=await p.evaluate(()=>{
    const ids=CIA.PART_MAP[2].questionIds.slice(0,12);
    for(const id of ids){
      CIA.recordAnswer(id,(CIA.Q_MAP[id].answer+1)%4);
      CIA.state.qStats[id].lastAt-=864e5;
    }
    CIA.state.plan={...CIA.state.plan,scope:'2',startDate:CIA.todayStr(-9),examDate:CIA.todayStr(40)};
    CIA.touchPlan();
    CIA.saveState();CIA.rerender();
    return ids;
  });
  const button=p.locator('#begin-today');
  assert.equal(await button.getAttribute('href'),'#/review?path=1');
  await button.click();
  assert.match(await p.locator('.quiz-top .mono').innerText(),/7 題/);
  assert.equal(await p.evaluate(()=>location.hash),'#/review');
  await p.locator('#rs-exit').click();
  await go(p,'review?due=2&batch=10');
  assert.match(await p.locator('.quiz-top .mono').innerText(),/10 題/);
  await p.locator('#rs-exit').click();
  await p.locator('#review-ten').click();
  for(let i=0;i<10;i++){
    await option(p,qids[i]);
    await p.locator('[data-rrate="2"]').click();
  }
  assert.deepEqual(await p.evaluate(()=>CIA.getDueWrongIds(2)),qids.slice(10));
  await go(p,'practice?mode=daily&part=2');
  const expected=await p.evaluate(()=>{
    const left=CIA.state.settings.dailyGoalQ-CIA.state.activity[CIA.todayStr()].q;
    return left>0?Math.min(left,15):10;
  });
  assert.equal(await p.locator('.quiz-top .mono').innerText(),'1 / '+expected);
  await p.keyboard.press('s');
  assert.equal(await p.locator('#q-bm').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('.explain').count(),0);
  await p.locator('#q-exit').click();
  await go(p,'plan');
  await p.locator('.chapter summary').first().click();
  const assigned=p.locator('.chapter a[href*="mode=lessonSet"]').first();
  const tasks=new URLSearchParams((await assigned.getAttribute('href')).split('?')[1]).get('target').split(',');
  await assigned.click();
  const id=await p.locator('.qmeta .mono').innerText();
  assert.ok(tasks.includes(id.slice(0,3)));
  assert.ok(await p.evaluate(id=>!CIA.state.qStats[id]?.attempts && !CIA.Q_MAP[id].form,id));
  await ctx.close();
  console.log('OK 10-item review batch, daily target, shortcuts, unfinished work and lesson assignment');
}

async function wording(browser,base) {
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:320,height:680},locale:'zh-HK'});
  const p=await pageIn(ctx,base,'practice?part=1&mode=coverage&item=1A1a');
  const id=await p.locator('.qmeta .mono').innerText();
  const english=await p.locator('.opt .ot .en').allTextContents();
  const expected=await p.evaluate(id=>{
    const q=CIA.Q_MAP[id];
    return Object.fromEntries(['cn','hk','outline'].map(k=>[k,StudyLanguage.text(q.stemZh,k).replaceAll('*','')]));
  },id);
  for(const key of ['outline','cn','hk','outline']){
    await p.locator('#mob-lang').click();
    const button=p.locator('[data-script="'+key+'"]');
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    await p.locator('#lang-close').click();
    assert.equal(await p.locator('.qstem').textContent(),expected[key]);
    assert.deepEqual(await p.locator('.opt .ot .en').allTextContents(),english);
    assert.equal(await p.locator('.opt').count(),4);
    assert.equal(await p.locator('.why-list,.skill-note').count(),0);
    assert.equal(await p.evaluate(()=>localStorage.getItem('cia_script')),key);
    await fit(p,'locale '+key);
  }
  await option(p,id);
  assert.ok((await state(p)).qStats[id].firstCorrect);
  await p.reload();
  assert.equal(await p.evaluate(()=>StudyLanguage.script),'outline');
  assert.equal((await state(p)).qStats[id].attempts,1);
  await ctx.close();
  console.log('OK switching HK, syllabus Traditional and Simplified, option order, progress and persistence');
}

async function references(browser,base){
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:320,height:680},locale:'zh-HK'});
  const p=await pageIn(ctx,base,'learn?part=1');
  await p.locator('#mob-gias').click();
  const item=p.locator('#gias-scroll [data-ref-id="7.1"]');
  await item.locator('summary').click();
  assert.equal(await item.locator('[href*="#page="]').count(),3);
  await item.locator('[data-reading-drill]').click();
  const id=await p.locator('.qmeta .mono').innerText();
  assert.ok(await p.evaluate(id=>!CIA.Q_MAP[id].form&&CIA.Q_MAP[id].readings.includes('7.1'),id));
  assert.equal(await p.locator('[data-quick-ref],.contrast-case,.why-list').count(),0);
  await option(p,id,false);
  assert.equal(await p.locator('.explain li').count(),4);
  const picked=await p.locator('.opt.wrong').getAttribute('data-opt');
  assert.equal(await p.locator('.explain li').first().getAttribute('data-why'),picked);
  const right=await p.locator('.opt.right').getAttribute('data-opt');
  assert.equal(await p.locator('.explain li.is-ans').getAttribute('data-why'),right);
  await p.locator('.contrast-case summary').click();
  assert.ok((await p.locator('.contrast-case p[lang="en"]').innerText()).length>45);
  await fit(p,'question comparison');
  await p.locator('[data-quick-ref="7.1"]').first().click();
  assert.ok(await item.evaluate(e=>e.open));
  assert.equal(await item.locator('[data-reading-drill]').count(),0);
  await p.locator('#close-gias').click();
  assert.equal((await state(p)).qStats[id].attempts,1);
  assert.equal(await p.locator('.qmeta .mono').innerText(),id);
  await ctx.close();
  console.log('OK reference links, relevant practice, contrast cases and selected-vs-best rationale');
}
