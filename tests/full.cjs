// Real-browser integration checks with isolated progress and no cloud credentials.
const assert = require('node:assert/strict');
const {withSite} = require('./support.cjs');
async function full(browser,base,part,mode) {
  const page = await browser.newPage({viewport:{width:390,height:844},locale:'zh-HK',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e => errors.push(e));
  page.setDefaultTimeout(10000);
  await page.goto(base+'#/practice?mode=mock&part='+part+'&paper='+mode);
  await page.locator('#start-mock').click();
  const read = () => page.evaluate(()=>JSON.parse(localStorage.getItem('cia_exam_v2')));
  const draft = await read();
  const n = part===1 ? 125 : 100;
  assert.equal(draft.totalSec,n*72);
  assert.equal(draft.fresh.length,n);
  assert.equal(new Set(draft.qids).size,n);
  assert.equal(draft.mode,mode);
  assert.equal(await page.locator('.explain,.why-list,.opt.right').count(),0);
  await page.keyboard.press('a');
  await page.keyboard.press('c');
  await page.locator('#m-flag').click();
  await page.locator('#m-doubt').click();
  await page.locator('#m-next').click();
  await page.reload();
  await page.waitForSelector('#m-prev');
  const restored=await read();
  assert.equal(restored.idx,1);
  assert.equal(restored.answers[0],draft.orders[0][2]);
  assert.equal(restored.flags[0],true);
  assert.equal(restored.doubts[0],true);
  assert.deepEqual(restored.orders,draft.orders);
  assert.equal(restored.startedAt,draft.startedAt);
  await page.locator('#m-grid').click();
  await page.locator('#next-flag').click();
  assert.equal(await page.locator('[data-mopt="2"].sel').count(),1);
  await page.evaluate(() => {
    const draft=JSON.parse(localStorage.getItem('cia_exam_v2'));
    for (let i=0;i<draft.qids.length;i++) {
      const q=CIA.Q_MAP[draft.qids[i]];
      const display=draft.orders[i].indexOf(q.answer);
      const options = document.querySelectorAll('[data-mopt]');
      if (!options[display].innerText.includes(q.options[q.answer].en)) throw Error('Incorrect display order '+q.id);
      // One intentionally wrong response per five and leave the last one unanswered.
      if(i<draft.qids.length-1) options[i%5===1 ? (display+1)%4 : display].click();
      document.getElementById('m-next').click();
    }
  });
  await page.locator('#next-empty').click();
  assert.equal((await read()).idx,n-1);
  await page.locator('#m-submit').click();
  await page.locator('#sub-yes').click();
  await page.waitForSelector('#mr-back');
  const r=await page.evaluate(()=>CIA.state.mockHistory[0]);
  assert.equal(r.total,n);
  assert.equal(r.correct,n*.8-1);
  assert.equal(r.doubts,1);
  assert.equal(r.unanswered,1);
  assert.equal(r.freshTotal,n);
  assert.equal(r.freshRight,r.correct);
  assert.equal(r.scaled,undefined);
  assert.equal(await read(),null);
  assert.equal(await page.evaluate(()=>CIA.getDueWrongIds().length), n-r.correct+1);
  assert.equal(await page.evaluate(()=>CIA.state.activity[CIA.todayStr()].q),n-1);
  assert.deepEqual(r.detail.orders,draft.orders);
  for (const [id,section] of Object.entries(r.bySection)) {
    assert.equal(section.total,draft.qids.filter(q=>q.startsWith(id)).length);
  }
  const gap=Object.values(r.bySection).reduce((v,x)=>v+Math.max(0,Math.ceil(x.total*7/10)-x.correct+x.uncertain),0);
  const callout=await page.locator('.goal-summary').innerText();
  assert.ok(callout.includes('答對 '+(r.correct-1)+' 題'),callout);
  assert.ok(callout.includes('多答對 '+Math.max(2,gap)+' 題'),callout);
  const sec=await page.locator('[data-rdrill]').first().getAttribute('data-rdrill');
  const counts=r.bySection[sec];
  await page.locator('[data-rsection="'+sec+'"]').click();
  assert.equal(await page.locator('details.wq').count(),counts.total-counts.correct+counts.uncertain);
  await page.locator('[data-rf="all"]').click();
  assert.equal(await page.locator('details.wq').count(),counts.total);
  assert.ok(await page.locator('details.wq').evaluateAll((list,key)=>list.every(n=>n.dataset.reportQ.startsWith(key)),sec));
  await page.locator('[data-rsection=""]').click();
  for (const [filter,count] of Object.entries({flagged:1,unsure:1,skipped:1,wrong:n/5,all:n})) {
    await page.locator('[data-rf="'+filter+'"]').click();
    assert.equal(await page.locator('details.wq').count(),count);
  }
  await page.locator('#mr-back').click();
  await page.locator('.history-entry a').first().click();
  await page.locator('#mr-redo').click();
  await page.locator('[data-opt="0"]').click();
  assert.equal(await page.locator('.explain').count(),1);
  assert.equal(await page.evaluate(()=>CIA.state.mockHistory.length),1);
  await page.evaluate(()=>CIA.go('#/plan?tab=stats'));
  assert.equal(await page.locator('[data-focus="'+part+'"]').getAttribute('aria-pressed'),'true');
  await page.locator('.first-sets summary').click();
  assert.equal(await page.locator('.first-sets tbody tr').count(),Object.keys(r.bySection).length+1);
  assert.equal(await page.locator('.first-sets td small').count(),Object.keys(r.bySection).length+1);
  await page.locator('.overview a[href*="report="]').click();
  await page.locator('[data-rdrill="'+sec+'"]').click();
  const qid=await page.locator('.qmeta .mono').innerText();
  assert.ok(qid.startsWith(sec));
  assert.equal(await page.evaluate(id=>!!CIA.Q_MAP[id].form,qid),false);
  assert.deepEqual(errors,[]);
  console.log('OK',part,mode, n+' questions, '+r.correct+' correct, all filters and resume');
  await page.close();
}
withSite(async(browser,site)=>{
  for (const part of (process.env.PART ? [+process.env.PART] : [1,2,3])) {
    for (const mode of require('../exam.js').forms) await full(browser,process.env.CIA_URL || site.base,part,mode);
  }
});
