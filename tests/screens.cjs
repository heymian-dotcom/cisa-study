'use strict';
// Every screen at four widths and in three language modes: no errors, no
// sideways scrolling, nothing undefined and no wording left from the CIA app.
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
withSite(async(browser,site)=>{
  // Every screen, at four widths, without sideways scrolling or leftovers.
  const routes=['#/home','#/plan?tab=path','#/plan','#/plan?tab=stats','#/learn','#/learn?part=5','#/learn/1B2','#/learn/4A11','#/learn/5A7','#/learn/N1','#/learn/N5','#/learn/exam',
    '#/learn/checklist?part=2','#/learn/guide?part=1','#/learn/guide?part=4&tab=calc','#/learn/guide?part=2&tab=topical','#/learn/guide?part=5&tab=terms','#/learn/guide?part=4&tab=ja',
    '#/practice?mode=setup&part=0','#/practice?mode=mock&paper=T','#/practice?mode=mock&paper=A','#/review','#/cards','#/cards?tab=glossary'];
  const visit=async(p,lang,width)=>{
    await p.setViewportSize({width,height:844});
    await p.goto(site.base);await p.waitForSelector('#coach');
    await p.evaluate(l=>{CISA.state.settings.lang=l;CISA.saveState();},lang);
    for(const r of routes){
      await p.evaluate(h=>CISA.go(h),r);
      const {w,text}=await p.evaluate(()=>({w:document.documentElement.scrollWidth,text:document.getElementById('view').innerText}));
      assert.ok(w<=width,r+' is '+w+' wide at '+width);
      const bad=/undefined|NaN|\[object|\bIIA\b|GIAS|三科|Part [123]\b|内部审计章程必须/.exec(text);
      assert.ok(!bad,r+' shows '+(bad&&text.slice(Math.max(0,bad.index-40),bad.index+40)));
    }
  };
  const runs=[['bilingual',320],['bilingual',390],['bilingual',768],['bilingual',1280],['zh',390],['en',390]];
  await Promise.all(runs.map(async([lang,width])=>{
    const ctx=await browser.newContext({serviceWorkers:'block',locale:'zh-CN'}),p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await visit(p,lang,width);
    assert.deepEqual(errors,[]);
    await ctx.close();
    console.log('OK '+lang+' at '+width+' px, '+routes.length+' screens');
  }));
}).catch(e=>{console.error(e);process.exit(1);});
