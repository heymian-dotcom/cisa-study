// The review cycle can be interrupted at either side of an answer.
'use strict';
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
const draft=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('cia_review_v1')));
const size=async(p,text)=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),text);
const go=(p,hash)=>p.evaluate(hash=>CIA.go('#/'+hash),hash);
const choose=async(p,correct=true)=>{
  const letter=await p.evaluate(ok=>{
    const s=JSON.parse(localStorage.cia_review_v1),q=CIA.Q_MAP[s.queue[s.idx]];
    return String(s.order.indexOf((q.answer+Number(!ok))%4)+1);
  },correct);
  await p.keyboard.press(letter);
  await p.waitForSelector('.review-rate');
};
withSite(async(browser,site)=>{
  const ctx=await browser.newContext({viewport:{width:320,height:681},locale:'zh-HK',serviceWorkers:'block'});
  const errors=[];
  ctx.on('page',p=>{p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));});
  const base=process.env.CIA_URL||site.base;
  const p=await ctx.newPage();
  await p.goto(base+'#/review');
  await p.waitForSelector('[data-rtab]');
  const ids=await p.evaluate(()=>{
    const ids=CIA.PART_MAP[1].questionIds.slice(0,15).concat(CIA.PART_MAP[2].questionIds.slice(0,3));
    for(const [i,id] of ids.entries()){
      const q=CIA.Q_MAP[id];
      CIA.recordAnswer(id,i===2?-1:i===3?q.answer:(q.answer+1)%4,{skipSave:true,uncertain:i===3});
    }
    Object.assign(CIA.state.wrongSrs[ids[0]],{reps:6,interval:30});
    const at=Date.now();
    Object.assign(CIA.state.qStats[ids[0]],{reason:1,reasonAt:at});
    (CIA.state.notes||={})[ids[0]]={at,value:'抽樣誤差 <img src=x onerror=alert(1)>'};
    CIA.state.bookmarks[ids[9]]=at;
    CIA.saveState();CIA.rerender();
    return ids;
  });
  const $=s=>p.locator(s);
  const click=s=>$(s).click();
  await size(p,'review due');
  assert.equal(await $('.wq').count(),10);
  await click('#review-more');
  assert.equal(await $('.wq').count(),18);
  await click('[data-rpart="1"]');
  assert.match(await $('#review-count').innerText(),/15/);
  for(const [status,n] of [['blank',1],['wrong',13],['unsure',1]]){
    await $('#review-filter').selectOption(status);
    assert.match(await $('#review-count').innerText(),new RegExp('^'+n+' '));
  }
  await click('#review-reset');
  await $('#review-reason').selectOption('1');
  assert.equal(await $('.wq').count(),1);
  assert.equal(await $('.wq').getAttribute('data-review-q'),ids[0]);
  await click('[data-rtab=notes]');
  await $('#review-search').fill('抽样');
  assert.equal(await $('.wq').count(),1);
  assert.equal(await $('.wq img').count(),0);
  await click('.wq>summary');
  assert.equal(await $('.wq .why').count(),4);
  await click('.diary summary');
  await $('[data-note]').fill('獨立性測試 Risk 3');
  await $('#review-search').fill('independentlymissing');
  assert.equal(await $('.wq').count(),0);
  await $('#review-search').fill('独立性测试 RISK');
  assert.equal(await $('.wq').count(),1);
  await click('[data-rtab=due]');
  await click('#review-seven');
  const first=await draft(p);
  assert.deepEqual(first.queue,ids.slice(0,7));
  await choose(p);
  const selected=await $('.opt.right').innerText();
  await p.reload();
  await p.waitForSelector('.review-rate');
  assert.equal(await $('.opt.right').innerText(),selected);
  assert.equal(await p.evaluate(id=>CIA.state.qStats[id].attempts,ids[0]),2);
  assert.match(await $('[data-rrate="1"]').innerText(),/1 天/);
  await click('[data-rrate="1"]');
  assert.ok(await p.evaluate(id=>CIA.state.wrongSrs[id].due===CIA.todayStr(1)&&
    CIA.state.qStats[id].uncertain&&(CIA.state.journal[id].at(-1)[3]&StudyProgress.GUESS),ids[0]));
  await choose(p,false);
  await click('[data-rrate="0"]');
  assert.equal((await draft(p)).queue.length,8);
  await click('#rs-save');
  await click('.review-return');
  assert.equal((await draft(p)).idx,2);
  const two=await ctx.newPage();
  await two.goto(base+'#/review');
  await two.waitForSelector('#rs-save');
  await p.waitForFunction(()=>!document.querySelector('#rs-save'));
  assert.equal((await draft(two)).id,first.id);
  assert.equal(await two.locator('.opt').count(),4);
  for(let i=2;i<7;i++){
    await choose(two);
    await two.locator('[data-rrate="2"]').click();
  }
  await choose(two,false);
  await two.locator('[data-rrate="0"]').click();
  assert.equal(await draft(two),null);
  assert.equal(await two.evaluate(id=>CIA.state.qStats[id].attempts,ids[1]),3);
  assert.equal(await two.evaluate(()=>CIA.getDueWrongIds(1).length),9);
  assert.equal(await two.evaluate(id=>CIA.state.qStats[id].attempts,ids[2]),1);
  await go(two,'review?part=1');
  await two.locator('[data-rtab="all"]').click();
  const early=two.locator('[data-review-q="'+ids[0]+'"]');
  await two.locator('#review-search').fill(ids[0]);
  await early.locator(':scope > summary').click();
  await early.locator('[data-redo-one]').click();
  await choose(two);
  await two.locator('[data-rrate="3"]').click();
  assert.ok(await two.evaluate(id=>CIA.state.wrongSrs[id].due===CIA.todayStr(1),ids[0]));
  await two.locator('[data-rtab="due"]').click();
  for(const width of [320,390,555,768,900,1366]){
    await two.setViewportSize({width,height:800});await size(two,'review '+width);
  }
  await two.locator('#review-seven').click();
  const pending=await draft(two);
  await choose(two);
  const other=pending.queue[0];
  await two.evaluate(id=>CIA.recordAnswer(id,(CIA.Q_MAP[id].answer+1)%4),other);
  await two.locator('[data-rrate="3"]').click();
  assert.ok(await two.evaluate(id=>CIA.state.wrongSrs[id].due===CIA.todayStr(),other));
  await two.evaluate(()=>CIA.resetAllState());
  assert.equal(await draft(two),null);
  assert.deepEqual(errors,[]);
  console.log('OK due reviews, status, search, notes, queue, reloads, stale ratings, two tabs, retry limit and early rescheduling');
  await ctx.close();
});
