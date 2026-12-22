'use strict';
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
withSite(async(browser,site)=>{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:320,height:690},locale:'zh-HK'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(9000);
  const click=sel=>page.locator(sel).click();
  await page.goto((process.env.CIA_URL||site.base)+'#/practice?mode=setup');
  await page.waitForSelector('#daily-seven');
  // Exercise the same HTML rendering used for review, including every paper,
  // without putting a question into the learner's session or changing progress.
  const checked=await page.evaluate(()=>{
    const root=document.createElement('div'), source=document.createElement('span');
    const questions=CIA.QUESTIONS;
    const text=value=>{source.innerHTML=CIA.inlineMd(value);return source.textContent;};
    const before=JSON.stringify(CIA.state);
    for(const lang of ['zh','en','bilingual']){
      const context={...CIA,state:{...CIA.state,settings:{...CIA.state.settings,lang}}};
      for(const [i,q] of questions.entries()){
        const order=[2,0,3,1].map(k=>(k+i)%4);
        const shown=Exam.display(q,order),chosen=i%5-1;
        root.innerHTML=Objectives.explain(context,shown,chosen);
        const rows=root.querySelectorAll('[data-why]');
        if(rows.length!==4 || new Set([...rows].map(li=>li.dataset.why)).size!==4)throw Error(q.id);
        for(const li of rows){
          const j=Number(li.dataset.why),k=order[j],why=li.querySelector('[lang=en]');
          if(li.classList.contains('is-ans')!==(k===q.answer))throw Error('key '+q.id);
          if(li.classList.contains('picked')!==(j===chosen&&k!==q.answer))throw Error('pick '+q.id);
          if(lang==='zh'?!!why:(!why||why.textContent!==text(q.whyWrongEn[k])))throw Error('en '+q.id);
          li.querySelector('b').remove();why?.remove();
          if(li.textContent.trim()!==(lang==='en'?'':text(q.whyWrongZh[k]).trim()))throw Error('zh '+q.id);
        }
        root.innerHTML=StudyWorkbook.reviewStem(context,shown)+StudyWorkbook.compare(context,shown,chosen);
        if(lang==='en'&&/\p{Script=Han}/u.test(root.textContent))throw Error('mixed recap '+q.id);
        if(lang==='zh'&&root.querySelector('[lang=en]'))throw Error('mixed recap '+q.id);
        const recap=root.querySelectorAll('.o');
        if(recap.length!==4)throw Error('incomplete recap '+q.id);
        recap.forEach((el,j)=>{
          const opt=q.options[order[j]];
          if(!el.querySelector('b').textContent.includes(text(lang==='en'?opt.en:opt.zh)))throw Error('recap order '+q.id);
          if(lang==='bilingual'&&el.querySelector('.en')?.textContent!==text(opt.en))throw Error('recap translation '+q.id);
          if(el.classList.contains('right')!==(order[j]===q.answer))throw Error('recap key '+q.id);
        });
        root.innerHTML=Objectives.feedback(context,shown);
        const u=CIA.OBJECTIVES[q.objectiveId],d=CIA.DECISIONS[q.decisionId];
        if(root.querySelector('.rule-en')?.textContent!==(lang==='zh'?undefined:u?.tipEn))throw Error('rule en '+q.id);
        if(root.querySelector('.rule-zh')?.textContent!==(lang==='en'?undefined:u?.tip))throw Error('rule zh '+q.id);
        if(lang==='en'&&/\p{Script=Han}/u.test(root.querySelector('.rule-title').textContent))throw Error('title '+q.id);
        if(lang!=='zh'&&!root.querySelector('.contrast-case').textContent.includes(d.labelEn))throw Error('case title '+q.id);
        const refs=Array.from(root.querySelectorAll('[data-quick-ref]'));
        const keys=[...new Set([...q.readings,...d.more])];
        if(refs.length!==keys.length||refs.some((el,j)=>el.dataset.quickRef!==keys[j]))throw Error('reference '+q.id);
        if(lang==='en' && refs.some(el=>/\p{Script=Han}/u.test(el.textContent)))throw Error('ref label '+q.id);
        const links=root.querySelectorAll('.syllabus-source a'),id=q.objectiveId||q.topicId;
        const target=Objectives.syllabusPages(id);
        if(links.length!==3||!root.querySelector('.syllabus-source summary').textContent.endsWith(id))throw Error('syllabus '+q.id);
        links.forEach((a,k)=>{
          if(a.href!==target[k].href||!a.relList.contains('noopener')||a.target!=='_blank')throw Error('source '+q.id);
        });
      }
    }
    if(JSON.stringify(CIA.state)!==before)throw Error('render mutated progress');
    return questions.length;
  });
  assert.equal(checked,3307);
  console.log('OK rendered all four rationales per question in three language modes for '+checked+' questions');
  await page.evaluate(()=>CIA.startPractice(['1B3-LT02','1B5-Sb2','2B2-Sc1'],'双语解析'));
  for(let i=0;i<3;i++){
    assert.equal(await page.locator('[data-why],.reason-en').count(),0);
    assert.equal(await page.locator('.syllabus-source').count(),0);
    const info=await page.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem('cia_practice_v1'));
      const q=CIA.Q_MAP[s.qids[s.idx]],order=s.orders[s.idx];
      return {correct:order.indexOf(q.answer),text:order.map(k=>q.whyWrongEn[k])};
    });
    const other=(info.correct+1)%4;
    await click('[data-opt="'+other+'"]');
    await click('.explain summary');
    await click('.syllabus-source summary');
    assert.ok(await page.locator('.syllabus-source a').first().isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for(const [lang,cls] of [['bilingual','.reason-en'],['zh',null],['en','.reason-main']]){
      if(lang!=='bilingual'){
        await click('#mob-lang');await click('[data-language='+lang+']');await click('#lang-close');
      }
      for(let j=0;j<4;j++){
        const sel=page.locator('[data-why="'+j+'"]');
        if(!cls)assert.equal(await sel.locator('[lang=en]').count(),0);
        else assert.equal(await sel.locator(cls).textContent(),info.text[j]);
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await click('#mob-lang');await click('[data-language=bilingual]');await click('#lang-close');
    await click('#q-next');
  }
  assert.equal(await page.locator('.wq .reason-en').count(),12);
  await page.evaluate(()=>CIA.go('#/review'));
  assert.equal(await page.locator('.wq .reason-en').count(),12);
  await click('#review-seven');
  await click('[data-ropt="2"]');
  assert.equal(await page.locator('[data-why] .reason-en').count(),4);
  await click('#rs-exit');
  await page.evaluate(()=>CIA.go('#/practice?mode=mock&paper=C&part=2'));
  await click('#start-mock');
  assert.equal(await page.locator('.reason-en,.explain,[data-why],.syllabus-source').count(),0);
  await click('#m-submit');await click('#sub-yes');
  const id='2B7-C4';
  const expected=await page.evaluate(id=>{
    const r=CIA.state.mockHistory[0].detail;
    return r.orders[r.qids.indexOf(id)].map(j=>CIA.Q_MAP[id].whyWrongEn[j]);
  },id);
  assert.deepEqual(await page.locator('[data-report-q="'+id+'"] .reason-en').allTextContents(),expected);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('OK language-specific explanations in practice, recap, notebook, retry and exam review with shuffled choices');
});
