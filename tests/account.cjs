'use strict';
// The claude.ai copy: progress goes to the account store and follows to a
// second device. The store here is a stand-in with the same calls.
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
withSite(async(browser,site)=>{
  const docs=new Map(),errors=[];
  let fail='';
  const open=async({blocked=false}={})=>{
    const ctx=await browser.newContext({serviceWorkers:'block'});
    await ctx.exposeFunction('dbGet',path=>docs.has(path)?docs.get(path):null);
    await ctx.exposeFunction('dbSet',(path,text)=>{
      if(fail&&path.includes(fail))throw Error('write refused');
      assert.ok(Buffer.byteLength(text)<=256*1024,'document too large');
      docs.set(path,text);
    });
    await ctx.addInitScript(()=>{
      const doc=path=>({
        get:async()=>{const t=await dbGet(path);return {exists:t!==null,metadata:{fromCache:false},data:()=>t===null?undefined:JSON.parse(t)};},
        set:async v=>dbSet(path,JSON.stringify(v))});
      const saved=window.saved=[];
      const all={db:{doc},user:{id:async()=>'u1'},downloads:{save:async f=>{saved.push(f.filename);}}};
      window.claude={use:async name=>all[name]||null};
    });
    if(blocked)await ctx.addInitScript(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError');}});
    });
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(site.base);
    await p.waitForFunction(()=>window.CISA?.getSyncInfo().status==='synced');
    return p;
  };
  // A sync that was already running answers "busy" and repeats by itself.
  const sync=async p=>{
    for(let i=0;i<40;i++){
      const r=await p.evaluate(async()=>{const {ok,reason,error}=await CISA.syncNow({manual:true});return {ok,reason,message:error?.message};});
      if(r.reason!=="busy")return JSON.parse(JSON.stringify(r));
      await p.waitForTimeout(150);
    }
    throw Error('sync never finished');
  };
  const a=await open();
  await a.evaluate(()=>{const id=CISA.TOPICS[0].questionIds[0];CISA.recordAnswer(id,CISA.Q_MAP[id].answer);});
  assert.deepEqual(await sync(a),{ok:true});
  const b=await open();
  assert.equal(await b.evaluate(()=>CISA.state.qStats[CISA.TOPICS[0].questionIds[0]]?.correct),1);
  await b.evaluate(()=>{const id=CISA.TOPICS[1].questionIds[0];CISA.recordAnswer(id,0);});
  await sync(b);await sync(a);
  assert.equal(await a.evaluate(()=>Object.keys(CISA.state.qStats).length),2);
  // A copy that fails halfway must leave the last complete one readable.
  const size=await a.evaluate(()=>{for(const q of CISA.QUESTIONS.filter(q=>!q.form))CISA.recordAnswer(q.id,(q.answer+1)%4,{skipSave:true});CISA.saveState();return JSON.stringify(CISA.state).length;});
  fail='0';
  assert.match((await sync(a)).message,/write refused/);
  fail='';
  assert.deepEqual(await sync(b),{ok:true});
  assert.deepEqual(await sync(a),{ok:true});
  await sync(b);
  assert.equal(await b.evaluate(()=>Object.keys(CISA.state.qStats).length),await a.evaluate(()=>CISA.QUESTIONS.filter(q=>!q.form).length));
  await a.evaluate(()=>CISA.go('#/plan?tab=stats'));
  assert.match(await a.locator('#cloud-sync-card').innerText(),/claude\.ai/);
  assert.equal(await a.locator('#sync-token-inp').count(),0);
  await a.locator('#exp-json').click();
  await a.waitForFunction(()=>window.saved.length===1);
  assert.equal(await a.locator('#offline-state').isHidden(),true);
  // A browser that refuses local storage still reads and saves the account copy.
  const c=await open({blocked:true});
  const n=await c.evaluate(()=>Object.keys(CISA.state.qStats).length);
  assert.ok(n>500);
  await c.evaluate(()=>{const t=CISA.TOPICS[4].id;CISA.state.lessonsDone[t]=Date.now();CISA.saveState();});
  assert.deepEqual(await sync(c),{ok:true});
  await sync(a);
  assert.ok(await a.evaluate(()=>CISA.state.lessonsDone[CISA.TOPICS[4].id]));
  assert.equal(await c.locator('#storage-status').isHidden(),true);
  for(const r of ['#/practice?mode=seven&part=0','#/home','#/plan?tab=path'])await c.evaluate(h=>CISA.go(h),r);
  assert.deepEqual(errors,[]);
  console.log('OK account sync on two devices, '+Math.round(size/1024)+' KB of progress, interrupted write, file export');
}).catch(e=>{console.error(e);process.exit(1);});
