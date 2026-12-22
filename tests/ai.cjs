'use strict';
// The AI tutor from the browser to the service, with a virtual passkey, a fake
// microphone and a stand-in OpenAI. Needs `npm ci` in server/ first.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serve}=require('./support.cjs');
const shots=process.env.SHOTS,ok=t=>console.log('OK '+t);
const both=(zh,en)=>({zh,en});
const question=(n,target)=>({target,zh:'新题 '+n+'：以下哪一项最重要？',en:'Fresh question '+n+': which is MOST important?',key:0,
  options:[both('正确做法 '+n,'KEY '+n),both('做法二','Second'),both('做法三','Third'),both('做法四','Fourth')],why:[both('因为它针对根本原因。','It addresses the cause.'),both('太迟','Too late'),both('太窄','Too narrow'),both('不相关','Unrelated')]});
const inside=b=>JSON.parse(b.input.map(x=>typeof x.content==='string'?x.content:'').join('\n').match(/<material>\n([\s\S]*?)\n<\/material>/)[1]);
const script={
  text:b=>b.input[0].content.includes('answered a practice question wrongly')?'你以為 **快** 就係最好。\n\n- 題目話「首先」\n- 先睇 1A4\n\n<img src=x onerror=alert(1)>':'RTO 係恢復時間目標（Recovery Time Objective）。',
  grade:()=>({covered:[{point:1,quote:'準則一定要跟'}],missing:[{point:2,hint:'指南同準則有咩分別？'}],wrong:[{said:'準則一定要跟',fix:'大致啱。'}],model:'示範講法。',next:'咁指南呢？'}),
  quiz:b=>({questions:inside(b).targets.slice(0,5).map((t,i)=>question(i+1,t.id))}),
  quiz_check:b=>({answers:inside(b).map(q=>({n:q.n,choice:q.options.findIndex(o=>o.en.startsWith('KEY')),rival:-1,fault:''}))}),
  coach:()=>({verdict:'基礎穩，但先後次序常錯。',causes:[{title:'未睇「首先」',evidence:'7 題錯 3 題',fix:'圈出限定詞',topics:['1A1','9Z9']}],week:[{day:1,tasks:[{type:'lesson',topic:'1A2',why:'未讀'},{type:'lesson',topic:'9Z9',why:'x'},{type:'review',topic:'',why:'到期'}]}],caution:'題數仲少。'}),
  script:()=>({title:'準則同指南',parts:['一間公司出咗事。','點解會咁？','因為冇跟準則。','記住三件事。']}),
  oral:()=>({good:['講得清楚'],fix:[{said:'a',better:'b',why:'c'}],facts:['RPO 係數據'],next:'練證據問題'}),
  check:()=>({word:'ready'}),heard:'準則一定要跟，指南就要考慮，唔跟要講得出理由。',
};
(async()=>{
  const {start}=await import('../server/test/kit.mjs');
  const site=await serve(),origin='http://localhost:'+new URL(site.base).port,home=origin+'/cisa-study/';
  const s=await start({origin,script}),host='localhost:'+new URL(s.base).port,CODE='ABCD-EFGH-JKLM-NPQR-STUV-WXYZ',PASS='correct horse battery 9';
  const browser=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  try{
    const open=async(size={width:390,height:844})=>{
      const c=await browser.newContext({serviceWorkers:'block',viewport:size,locale:'zh-CN',reducedMotion:'reduce',permissions:['microphone']}),p=await c.newPage(),errors=[];
      p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{errors.push('dialog '+d.message());d.dismiss();});
      const cdp=await c.newCDPSession(p);
      await cdp.send('WebAuthn.enable');
      const {authenticatorId}=await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
      await p.goto(home);await p.waitForSelector('#coach');
      return {c,p,cdp,authenticatorId,errors,go:h=>p.evaluate(x=>CISA.go(x),h),shot:async n=>{if(shots)await p.screenshot({path:shots+n+'.png',fullPage:true});}};
    };
    // A visitor sees no trace of AI outside the settings, and asks the service nothing.
    const a=await open(),{p}=a;
    assert.equal(await p.locator('#ai-link').isVisible(),false);
    await a.go('#/practice?mode=point&key=5A4.2');await p.locator('[data-opt="1"]').click();await p.waitForSelector('.explain');
    assert.equal(await p.locator('[data-ai],.ai-slot').count(),0);
    await a.go('#/learn/1A1');assert.equal(await p.locator('.ai-links-row').count(),0);
    assert.equal(s.openai.seen.length,0);
    ok('visitors see no AI');

    await a.go('#/ai/setup');
    await p.locator('#ai-host').fill('https://evil.example/');await p.locator('#ai-code').click();
    assert.match(await p.locator('.ai-fault').innerText(),/cisa-ai-/);
    await p.locator('#ai-host').fill('http://'+host+'/');await p.locator('#ai-code').fill(CODE);
    await p.locator('#ai-pass').fill(PASS);await p.locator('#ai-again').fill('different one 123');
    await p.locator('.ai-login .primary').click();assert.match(await p.locator('.ai-fault').innerText(),/不同/);
    await p.locator('#ai-again').fill(PASS);await a.shot('setup');await p.locator('.ai-login .primary').click();
    await p.waitForSelector('#ai-about');
    assert.equal(await p.locator('#ai-link').isVisible(),true);
    const kept=await p.evaluate(async()=>{const out=JSON.stringify(localStorage);const d=await new Promise(r=>{const q=indexedDB.open('cisa-ai');q.onsuccess=()=>r(q.result);});
      const k=await new Promise(r=>{const q=d.transaction('keys').objectStore('keys').get('device');q.onsuccess=()=>r(q.result);});let blocked=false;try{await crypto.subtle.exportKey('jwk',k.privateKey);}catch{blocked=true;}return {out,blocked};});
    assert.ok(kept.blocked&&!kept.out.includes(PASS)&&!kept.out.includes('ABCD'),'the key cannot leave and nothing secret is stored');
    await p.locator('#ai-about').fill('做零售內審');await p.locator('#ai-about-save').click();
    await p.locator('#ai-check').click();await p.waitForSelector('#ai-checked .ai-points');
    assert.equal(await p.locator('#ai-checked .bad').count(),0);assert.equal(await p.locator('#ai-checked li').count(),6);
    await a.shot('safety');
    ok('setup with a passkey and a password, and a check of every model');

    // Beside a wrong answer.
    await a.go('#/practice?mode=point&key=5A4.2');await p.waitForSelector('[data-opt="0"]');
    const wrong=await p.evaluate(()=>{const t=[...document.querySelectorAll('.opt .ot')].map(x=>x.innerText);const q=CISA.QUESTIONS.find(q=>document.querySelector('.qstem').innerText.includes(q.stemZh.slice(0,20)));return t.findIndex(x=>!x.includes(q.options[q.answer].zh));});
    await p.locator(`[data-opt="${wrong}"]`).click();
    await p.locator('[data-ai]').click();await p.waitForSelector('.ai-it strong');
    const said=await p.locator('.ai-it').first().innerHTML();
    assert.ok(!said.includes('<img')&&said.includes('&lt;img'),'model text cannot add markup');
    assert.match(said,/#\/learn\/1A4/);
    const sent=s.openai.seen.at(-1).body.input.find(x=>x.role==='user'&&/<material>/.test(x.content)).content;
    assert.match(sent,new RegExp('"learner_chose": "'+'ABCD'[wrong]+'"'));assert.ok(!sent.includes('做零售內審'));
    assert.match(s.openai.seen.at(-1).body.input[0].content,/做零售內審/);
    await p.locator('.ai-slot textarea').fill('再講一次');await p.locator('[data-send]').click();
    await p.waitForFunction(()=>document.querySelectorAll('.ai-it').length===2&&!document.querySelector('.ai-wait'));
    await a.shot('why');
    ok('a wrong answer is explained in place');

    // A paper has no AI, and leaving for the tutor is refused.
    await a.go('#/practice?mode=mock&paper=sprint');await p.locator('#start-mock').click();await p.waitForSelector('#exam-timer');
    await a.go('#/ai');assert.equal(await p.locator('.ai-page,.ai-slot').count(),0);assert.equal(await p.locator('#exam-timer').count(),1);
    await p.locator('[data-mopt="1"]').click();await p.locator('#m-submit').click();await p.locator('#sub-yes').click();await p.waitForSelector('.report');
    await p.locator('[data-ai-debrief]').click();await p.waitForSelector('.ai-it p:not(.ai-wait)');
    ok('no AI inside a paper, a debrief after it');

    await a.go('#/ai');await p.waitForSelector('.ai-hints');await a.shot('ask');
    await p.locator('[type=file]').setInputFiles({name:'a.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')});
    await p.waitForSelector('.ai-photo:not([hidden])');await p.locator('[data-search]').click();await p.locator('.ai-form textarea').fill('呢張圖講咩？');await p.locator('[data-send]').click();
    await p.waitForSelector('.ai-links a');
    const last=s.openai.seen.at(-1).body;assert.equal(last.input.at(-1).content[1].type,'input_image');assert.equal(last.tools[0].type,'web_search');
    ok('a photo and official sources');

    await a.go('#/ai/teach?topic=1A1');await p.locator('#teach [data-mic]').click();await p.waitForSelector('#teach [data-mic][aria-pressed=true]');await p.waitForTimeout(400);await p.locator('#teach [data-mic]').click();
    await p.waitForFunction(()=>document.querySelector('#teach textarea').value.includes('準則'));
    await p.locator('#teach .primary').click();await p.waitForSelector('.ai-score');
    assert.match(await p.locator('.ai-score').innerText(),/^1 \/ \d+/);await a.shot('teach');
    ok('teaching a lesson back by voice');

    await a.go('#/ai/quiz');await p.locator('#ai-count').selectOption('3');await p.locator('#ai-write').click();await p.waitForSelector('[data-pick]');
    const before=await p.evaluate(()=>JSON.stringify(CISA.state.qStats));
    for(let i=0;i<3;i++){await p.locator('[data-pick]').filter({hasText:i?'KEY':'Second'}).click();if(!i)await a.shot('quiz');await p.locator('[data-on]').click();}
    assert.match(await p.locator('.ai-score').innerText(),/^2 \/ 3/);
    assert.equal(await p.evaluate(()=>JSON.stringify(CISA.state.qStats)),before,'AI questions leave the record alone');
    ok('fresh questions, outside the study record');

    await a.go('#/ai/coach');await p.locator('#ai-diagnose').click();await p.waitForSelector('.ai-week');
    assert.equal(await p.locator('.ai-week a[href="#/learn/1A2"]').count(),1);assert.ok(!(await p.locator('#ai-plan').innerHTML()).includes('9Z9'));await a.shot('coach');
    ok('a diagnosis with real lesson links only');

    await a.go('#/ai/listen?topic=1A1');await p.locator('#ai-produce').click();await p.waitForSelector('.ai-player audio');
    await p.waitForFunction(()=>document.querySelector('audio').readyState>0);
    const [len,want]=await p.evaluate(async()=>[document.querySelector('audio').duration,(await StudyTalk.episodes())[0].length]);
    assert.ok(Math.abs(len-want)<0.5,len+' against '+want);await a.shot('listen');
    ok('an audio lesson stored on the device');

    await a.go('#/ai/voice');await p.locator('#ai-call').click();await p.waitForFunction(()=>/插话|轮到/.test(document.querySelector('.ai-status').textContent));
    await p.waitForFunction(()=>document.querySelector('#ai-lines').innerText.includes('你好'));
    await p.waitForTimeout(500);
    assert.ok(s.openai.seen.some(x=>x.event?.type==='input_audio_buffer.append'),'the microphone reaches the service');
    await a.shot('voice');await p.locator('#ai-call').click();await p.waitForFunction(()=>document.querySelector('#ai-call').textContent==='再来一次');
    ok('a spoken conversation');

    await a.go('#/ai/history');await p.waitForSelector('.ai-list li');assert.ok(await p.locator('.ai-list li').count()>=6);await a.shot('history');
    await p.locator('.ai-list a',{hasText:'5A4'}).first().click();await p.waitForSelector('.ai-it');assert.equal(await p.locator('.ai-it').count(),2);
    ok('work is kept and can go on');

    // Lock changes, a second device, sign-out.
    await a.go('#/ai/safety');await p.waitForSelector('#ai-pass-new');await p.locator('#ai-pass-new').click();
    await p.locator('.modal #ai-pass').fill('not the password 1');await p.locator('.modal .primary').click();await p.waitForFunction(()=>document.querySelector('.modal .ai-fault').textContent);
    await p.locator('.modal #ai-pass').fill(PASS);await p.locator('.modal .primary').click();await p.waitForSelector('.modal #ai-pass[autocomplete=new-password]');
    await p.locator('.modal #ai-pass').fill('second good phrase 22');await p.locator('.modal .primary').click();await p.waitForSelector('.modal',{state:'detached'});
    const b=await open({width:1366,height:768}),{credentials}=await a.cdp.send('WebAuthn.getCredentials',{authenticatorId:a.authenticatorId});
    await b.p.evaluate(h=>StudyAI.setHost(h),host);await b.go('#/ai');
    await b.p.locator('#ai-pass').fill('second good phrase 22');await b.p.locator('.ai-login .primary').click();await b.p.waitForFunction(()=>document.querySelector('.ai-fault')?.textContent);
    assert.equal(await b.p.evaluate(()=>StudyAI.on()),false,'the password alone does nothing');
    await b.cdp.send('WebAuthn.addCredential',{authenticatorId:b.authenticatorId,credential:credentials[0]});
    await b.p.locator('#ai-pass').fill(PASS);await b.p.locator('.ai-login .primary').click();await b.p.waitForFunction(()=>/密码/.test(document.querySelector('.ai-fault')?.textContent));
    await b.p.locator('#ai-pass').fill('second good phrase 22');await b.p.locator('.ai-login .primary').click();await b.p.waitForSelector('.ai-hints');await b.shot('desk-ask');
    await b.go('#/ai/safety');await b.p.waitForSelector('#ai-out-all');assert.equal(await b.p.locator('#ai-body>section:last-of-type .ai-list li').count(),2);await b.shot('desk-safety');
    await b.p.locator('#ai-out-all').click();await b.p.waitForSelector('.ai-lock');
    await a.go('#/ai/history');await p.waitForSelector('.ai-lock');
    ok('password change, second device, sign-out everywhere');
    for(const x of [a,b])assert.deepEqual(x.errors,[]);
    assert.ok(s.openai.seen.filter(x=>x.auth).every(x=>x.auth==='Bearer sk-secret-for-tests'));
  }finally{await browser.close();s.close();await site.close();}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
