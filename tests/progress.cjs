'use strict';
// Disposable profiles only. v3 and v1 have seven colliding short IDs.
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
const baseKey='cia_study_app_v1';
withSite(async(browser,site)=>{
  const errors=[];
  async function isolated(){
    const ctx=await browser.newContext({locale:'zh-HK',serviceWorkers:'block'});
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(12000);
    await p.goto(site.base);
    await p.waitForFunction(()=>!!window.CIA?.getRouteKey);
    return p;
  }
  const page=await isolated();
  const lab=await page.evaluate(()=>{
    const C=CIA;
    const now=Date.now()-86400000, q=C.Q_MAP['1A1-01'], at=now-500;
    // Simulate a base notebook that was also ingested by the lab client.
    C.recordAnswer(q.id,q.answer,{answeredAt:at});
    const baseline={qStats:{[q.id]:{attempts:1,correct:1,lastAt:at,lastCorrect:true,lastAns:q.answer}},
      updated:at,activity:{[StudyProgress.day(at)]:{q:1}},cardSrs:{[C.CARDS[0].id]:{due:C.todayStr(2),reps:2,interval:5}}};
    // In real deployed notebooks, v6 counts did not have session identities.
    delete C.state.journal;
    C.saveState();
    const lab={version:3,settings:{part:0,examLang:'guide',scale:'large',updated:now},updated:now,
      baseline, plans:{0:{start:C.todayStr(),days:[1,3,5],minutes:35,weeks:14,updated:now}},
      runs:{},opened:{},marks:{},lessons:{'2A3':{value:true,at:now}},notes:{},used:{}};
    const name=id=>id.replace('-L','-');
    const pack=(ids,part,mode,form='')=>{
      const i=Object.keys(lab.runs).length+1, rid='oldbookx-'+i;
      const ts=now+10000*i;
      const v=lab.runs[rid]={id:rid,ids:ids.map(name),part,mode,form,orders:ids.map(()=>'2031'),
        flags:{},guesses:{},errors:{},start:ts,updated:ts+2000,finish:ts+2000,answers:ids.map(id=>C.Q_MAP[id].answer),
        at:ids.map(()=>ts+1500),times:ids.map(()=>38),seen:ids.map(()=>false),lang:'zh'};
      return v;
    };
    const all=C.DATA.questions.concat(C.DATA.cases);
    for(const part of [1,2,3])for(const form of ['A','B','C']){
      const ids=C.DATA.cases.filter(q=>+q.id[0]===part&&q.id.split('-L')[1].startsWith(form)).map(q=>q.id);
      const paper=pack(ids,part,'paper',form);
      if(part===2&&form==='A') {
        const i=paper.ids.indexOf('2A3-A10');
        if(i<0)throw Error('Expected short-ID collision');
        paper.guesses[i]=true;paper.flags[i]=true;paper.errors[i]='condition';
        lab.marks['2A3-A10']={value:true,at:now};
        lab.notes['2A3-A10']={value:'查明交易日，保留 <符号>。',at:now};
        paper.answers[(i+1)%100]=null;
      }
    }
    const rest=all.filter(q=>!q.id.includes('-L')||q.id.includes('-LT')).map(q=>q.id);
    while(rest.length)pack(rest.splice(0,200),0,'custom');
    localStorage.setItem('cia-study-v3',JSON.stringify(lab));
    return lab;
  });
  await page.reload();
  await page.waitForFunction(()=>!!window.CIA?.getRouteKey);
  const summary=()=>page.evaluate(()=>{
    const s=CIA.state, id='2A3-LA10';
    return {
      q:Object.keys(s.qStats).length, active:s.qStats[id],held:!!s.qStats['2A3-A10'],
      cards:s.cardSrs[CIA.CARDS[0].id]?.reps,
      notes:s.notes?.[id]?.value, mark:!!s.bookmarks[id],lesson:!!s.lessonsDone['2A3'],
      n:s.mockHistory.length, score:s.mockHistory.reduce((n,r)=>n+r.correct,0),modes:[...new Set(s.mockHistory.map(r=>r.mode))],
      fresh:Exam.paper(CIA,2,'A').fresh.length,first:s.qStats['1A1-01']?.attempts,
      count:Object.values(s.activity).reduce((n,d)=>n+d.q,0),plan:s.plan.routes?.[0]?.days,exam:s.settings.examLang
    };
  });
  const s=await summary();
  assert.equal(s.q,1917,JSON.stringify(s));
  assert.equal(s.held,false);
  assert.equal(s.active.reason,5);
  assert.equal(s.active.uncertain,true);
  assert.equal(s.active.attempts,1);
  assert.deepEqual(s.plan,[1,3,5]);
  assert.equal(s.exam,'outline');
  assert.equal(s.cards,2);
  assert.ok(s.mark&&s.lesson);
  assert.equal(s.notes,'查明交易日，保留 <符号>。');
  assert.equal(s.n,9);
  assert.equal(s.score,974);
  assert.deepEqual(s.modes,['archive']);
  assert.equal(s.fresh,100);
  assert.equal(s.first,2);
  assert.equal(s.count,1917);
  await page.evaluate(()=>CIA.go('#/plan?tab=stats'));
  const a=page.locator('.history-entry a[href*="report="]');
  assert.equal(await a.count(),9);
  await a.first().click();
  await page.waitForSelector('#mr-back');
  assert.match(await page.locator('.report .eyebrow').first().innerText(),/舊版/);
  await page.evaluate(()=>CIA.go('#/plan?tab=stats'));
  await page.locator('#imp-json').setInputFiles({name:'test.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({app:'CIA Study',data:lab}))});
  await page.locator('#import-combine').click();
  await page.reload();
  assert.deepEqual(await summary(),s);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage['cia-study-v3'])),lab);
  console.log('OK all 1,917 lab IDs, seven overlapping suffixes, v1 baseline, nine prior reports, repeated import, notes, preferences and dates');
  await page.context().close();
  const p=await isolated();
  const merged=await p.evaluate(()=>{
    const q=CIA.Q_MAP['1A3-01'],at=Date.now();
    const start=CIA.defaultState();
    start.qStats[q.id]={attempts:5,correct:4,lastAt:at-1000,lastCorrect:true};
    start.activity[CIA.todayStr()]={q:5,cards:0,lessons:0};
    function side(k,good,delta){
      CIA.setState(start);
      CIA.recordAnswer(q.id,good?q.answer:(q.answer+1)%4,{session:k,answeredAt:at+delta});
      return structuredClone(CIA.state);
    }
    const l=side('first',false,0),r=side('second',true,10);
    const combo=CIA.mergeStates(l,r);
    const twice=CIA.mergeStates(CIA.mergeStates(combo,r),l);
    const rev=CIA.mergeStates(r,l);
    return [combo,twice,rev].map(s=>[s.qStats[q.id].attempts,s.qStats[q.id].correct,
      s.journal[q.id].length,s.activity[CIA.todayStr()].q,s.qStats[q.id].lastCorrect,s.qStats[q.id].firstAt||0]);
  });
  assert.deepEqual(merged,Array(3).fill([7,5,2,7,true,0]));
  console.log('OK independent attempts on two devices add to legacy totals once in either merge order');
  const bad='{"version":1,"qStats":';
  await p.evaluate(([key,v])=>localStorage.setItem(key,v),[baseKey,bad]);
  await p.reload();
  await p.waitForSelector('#preserve-original');
  await p.evaluate(()=>CIA.recordAnswer('1A1-01',0));
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),baseKey),bad);
  assert.equal(await p.evaluate(()=>CIA.storageBlocked()),true);
  assert.equal(await p.evaluate(()=>CIA.state.qStats['1A1-01'].attempts),1);
  console.log('OK malformed local notebook protected from overwrite, progress export available');
  assert.deepEqual(errors,[]);
  await p.context().close();
});
