'use strict';
// Two tutors in the browser: adding a Claude key, second opinions, shared checks and a
// written case. Both services are stand-ins on this machine.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./support.cjs'),{start}=require('./openai-fake.cjs');
const shots=process.env.SHOTS,ok=t=>console.log('OK '+t),PASS='correct horse battery 9',KEY='sk-proj-'+'a1B2'.repeat(12),ANT='sk-ant-api03-'+'c3D4'.repeat(12);
const both=(zh,en)=>({zh,en}),inside=b=>JSON.parse((b.input?b.input.map(x=>typeof x.content==='string'?x.content:'').join('\n'):b.messages.map(m=>typeof m.content==='string'?m.content:'').join('\n')).match(/<material>\n([\s\S]*?)\n<\/material>/)[1]);
const grade=(c,m)=>({covered:c.map(point=>({point,quote:'準則一定要跟'})),missing:m.map(point=>({point,half:false,hint:'提示'+point})),wrong:[],example:'示範',next:'再講指南？'});
const solve=b=>({answers:inside(b).map(q=>({n:q.n,choice:q.options.findIndex(o=>o.en==='KEY'),rival:-1,misleads:false}))}),proof=b=>({checks:inside(b).map(q=>({n:q.n,wrong:[]}))});
const plan=v=>({verdict:v,causes:[],week:[{day:1,tasks:[{type:'lesson',topic:'1A2',why:'未讀'}]}],caution:'c'});
const story={title:'倉庫嘅夜班',company:'一間倉庫公司。',task:'請寫低你搵到嘅問題。',documents:['訪談','政策','日誌'].map((n,i)=>({name:n,text:'內容 '+i+'\n<img src=x onerror=alert(9)>'})),
  issues:[1,2,3,4].map(n=>({topic:'1A1',title:'弱點'+n,evidence:'證據'+n,risk:'風險',fix:'建議'})),decoys:[{looks:'睇落有問題',fine:'其實可以'}]};
let gone=null;
const script={key:KEY,claudeKey:ANT,check:()=>({word:'ready'}),heard:'風險評估由業務目標開始',text:()=>'RPO 係最多可以蝕幾多資料。',
  grade:()=>grade([1,2],[3]),quiz:b=>({questions:inside(b).targets.slice(0,3).map((t,i)=>({target:t.id,zh:'新题 '+i,en:'New '+i,key:0,options:[both('甲','KEY'),both('乙','B'),both('丙','C'),both('丁','D')],why:['a','b','c','d'].map(x=>both(x,x))}))}),quiz_check:solve,quiz_why:proof,
  coach:()=>plan('GPT 草稿'),case_check:b=>({checks:inside(b).weaknesses.map(w=>({n:w.n,sound:w.n!==4}))}),
  mark:()=>({found:[{issue:1,half:false,quote:'備份從來冇試過還原'}],missed:[{issue:2,where:'再睇政策'}],extra:[],wrong:[],report:'缺原因。',next:'邊份文件證明到？'}),
  claude:b=>{
    if(gone)return gone;
    const s=b.system||'',f=JSON.stringify(b.output_config.format||'');
    if(/second opinion/.test(s))return '同意，但有一點要更正。';
    if(f.includes('decoys'))return story;if(f.includes('verdict'))return plan('Claude 改好');if(f.includes('covered'))return grade([1],[2,3]);if(f.includes('choice'))return solve(b);if(f.includes('checks'))return proof(b);if(f.includes('word'))return {word:'ready'};
    return 'Claude 嘅答案。';
  }};
(async()=>{
  const site=await serve(),origin='http://localhost:'+new URL(site.base).port,s=await start(script,{tls:true,origin});
  const browser=await chromium.launch({args:['--proxy-server=direct://','--host-resolver-rules=MAP api.openai.com:443 127.0.0.1:'+s.port+',MAP api.anthropic.com:443 127.0.0.1:'+s.port]});
  const c=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:'block',viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  try{
    p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{errors.push('dialog');d.dismiss();});p.on('console',m=>{if(/Content Security/.test(m.text()))errors.push(m.text().slice(0,160));});
    const cdp=await c.newCDPSession(p);await cdp.send('WebAuthn.enable');await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',ctap2Version:'ctap2_1',hasPrf:true,defaultBackupEligibility:true,transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
    const go=h=>p.evaluate(x=>CISA.go(x),h),press=()=>p.locator('.ai-login .primary').click(),claudes=()=>s.seen.filter(x=>x.claude).length,shot=async n=>{if(shots)await p.screenshot({path:shots+n+'.png',fullPage:true});};
    await p.goto(origin+'/cisa-study/#/ai/new');await p.locator('#ai-pass').fill(PASS);await p.locator('#ai-again').fill(PASS);await press();await p.waitForFunction(()=>/再确认/.test(document.querySelector('.ai-login').innerText));await press();
    // A Claude key in the OpenAI box goes nowhere, and the other way round.
    await p.locator('#ai-key').fill(ANT);await press();await p.waitForFunction(()=>/另一家/.test(document.querySelector('.ai-fault').textContent));assert.equal(s.seen.length,0);
    await p.locator('#ai-key').fill(KEY);await press();await p.waitForSelector('#ai-claude');
    await go('#/ai/case');await p.locator('a[href="#/ai/safety"]',{hasText:'去加入'}).waitFor();await go('#/ai');await p.locator('.ai-form textarea').fill('a');await p.locator('[data-send]').click();await p.waitForFunction(()=>/RPO/.test(document.querySelector('.ai-it')?.innerText));assert.equal(await p.locator('[data-second],[data-pref=teacher]').count(),0);
    await go('#/ai/safety');await p.locator('#ai-claude').click();let n=s.seen.length;await p.locator('.modal #ai-key').fill(KEY);await p.locator('.modal .primary').click();await p.waitForFunction(()=>/另一家/.test(document.querySelector('.modal .ai-fault').textContent));assert.equal(s.seen.length,n);await shot('claude-key');
    await p.locator('.modal #ai-key').fill('sk-ant-api03-'+'zzzz'.repeat(12));await p.locator('.modal .primary').click();await p.waitForFunction(()=>/不接受/.test(document.querySelector('.modal .ai-fault').textContent));
    await p.locator('.modal #ai-key').fill(ANT);await p.locator('.modal .primary').click();await p.waitForSelector('#ai-claude-off');
    assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).includes('sk-ant'));
    await p.locator('#ai-check').click();await p.waitForFunction(()=>document.querySelectorAll('#ai-checked li').length===7);assert.equal(await p.locator('#ai-checked .bad').count(),0);await shot('claude-safety');
    ok('a Claude key is added, checked and kept apart from the other one');

    await go('#/ai');await p.locator('.ai-form textarea').fill('RPO？');await p.locator('[data-send]').click();await p.locator('[data-second]').click();await p.waitForFunction(()=>/第二意见 · Claude Opus 5\.6[\s\S]*更正/.test(document.querySelector('.ai-talk').innerText));
    assert.match(s.seen.findLast(x=>x.claude).claude.messages.at(-1).content,/最多可以蝕/);await shot('second');
    await p.locator('.ai-form textarea').fill('再問');await p.locator('[data-send]').click();await p.waitForFunction(()=>document.querySelectorAll('.ai-it').length===3&&!document.querySelector('.ai-wait'));assert.match(JSON.stringify(s.seen.findLast(x=>x.body).body.input),/Second opinion of another tutor/);
    await p.locator('[data-pref=teacher]').selectOption('claude');await p.locator('#ai-new').click();await p.locator('.ai-form textarea').fill('RPO？');await p.locator('[data-send]').click();await p.waitForFunction(()=>/Claude Opus 5\.6[\s\S]*Claude 嘅答案/.test(document.querySelector('.ai-it').innerText));assert.match(await p.locator('[data-second]').innerText(),/GPT/);
    await p.locator('[data-pref=teacher]').selectOption('both');await p.locator('#ai-new').click();await p.locator('.ai-form textarea').fill('RPO？');await p.locator('[data-send]').click();await p.waitForFunction(()=>document.querySelectorAll('.ai-it').length===2&&/第二意见/.test(document.querySelector('.ai-talk').innerText)&&!document.querySelector('.ai-it .ai-wait'));
    assert.equal(await p.locator('[data-second]').count(),0);await p.locator('[data-pref=teacher]').selectOption('gpt');
    await go('#/practice?mode=point&key=5A4.2');const wrong=await p.evaluate(()=>{const q=CISA.QUESTIONS.find(q=>document.querySelector('.qstem').innerText.includes(q.stemZh.slice(0,20)));return [...document.querySelectorAll('.opt .ot')].findIndex(x=>!x.innerText.includes(q.options[q.answer].zh));});await p.locator(`[data-opt="${wrong}"]`).click();await p.locator('[data-ai]').click();await p.locator('[data-second]').click();await p.waitForFunction(()=>/第二意见/.test(document.querySelector('.ai-slot').innerText));
    ok('second opinions, a chosen teacher, and both together');

    await go('#/ai/teach?topic=1A1');await p.locator('#teach textarea').fill('準則一定要跟，指南就要考慮，唔跟要講得出理由。');await p.locator('#teach .primary').click();await p.waitForSelector('.ai-score');
    assert.match(await p.locator('.ai-score').innerText(),/^1 \//);assert.match(await p.locator('.ai-result').innerText(),/GPT-6\.3 Astra 和 Claude Opus 5\.6 一起核对[\s\S]*意见不同/);
    await go('#/ai/quiz');await p.locator('#ai-count').selectOption('3');n=claudes();await p.locator('#ai-write').click();await p.waitForSelector('[data-pick]');assert.equal(claudes(),n+2,'Claude solves blind and checks the explanations');
    for(let i=0;i<3;i++){await p.locator('[data-pick]').first().click();await p.locator('[data-on]').click();}assert.match(await p.locator('.ai-result').innerText(),/一起核对/);
    await go('#/ai/coach');await p.locator('#ai-diagnose').click();await p.waitForFunction(()=>/Claude 改好/.test(document.querySelector('#ai-plan').innerText));
    // Without Claude the work is not lost, and the page does not claim two checks.
    gone={status:402,error:{type:'billing_error'}};await go('#/ai/teach?topic=1A2');await p.locator('#teach textarea').fill('準則一定要跟，指南就要考慮，唔跟要講得出理由。');await p.locator('#teach .primary').click();await p.waitForSelector('.ai-score');assert.match(await p.locator('.ai-score').innerText(),/^2 \//);assert.ok(!(await p.locator('.ai-result').innerText()).includes('一起核对'));gone=null;
    ok('explanations, questions and the plan are checked by both, or honestly by one');

    await go('#/ai/case');await p.locator('#ai-where').selectOption('1');await p.locator('#ai-case').click();await p.waitForSelector('.ai-doc');
    const page=await p.locator('#view').innerHTML();assert.ok(!page.includes('弱點1')&&!page.includes('睇落有問題'),'the answers are not on the page');assert.equal(await p.locator('#view img').count()-await p.locator('.ai-photo img').count(),0);await shot('case');
    await p.locator('.ai-case textarea').first().fill('備份從來冇試過還原，因為冇人負責，所以出事嗰陣返唔到轉頭。');await p.reload();
    await p.waitForSelector('.ai-lock,.ai-case');if(await p.locator('#ai-pass').count()){await p.locator('#ai-pass').fill(PASS);await press();}
    await p.waitForSelector('.ai-case');assert.match(await p.locator('.ai-case textarea').first().inputValue(),/備份從來/,'a draft survives a reload');
    await p.locator('.ai-case .primary').first().click();await p.waitForSelector('.ai-score');assert.match(await p.locator('.ai-score').innerText(),/^1 \/ 3/);assert.match(await p.locator('.ai-result').innerText(),/再睇政策/);await shot('case-marks');
    await go('#/ai/case');await p.locator('#ai-cases a').first().click();await p.waitForSelector('.ai-score');assert.equal(await p.locator('.ai-case textarea').first().inputValue().then(x=>x.includes('備份')),true);
    ok('a case is written, checked, answered, marked and kept');

    await go('#/ai/safety');await p.locator('#ai-claude-off').click();await p.locator('#ai-claude-off').click();await p.waitForFunction(()=>!StudyAI.hasClaude());assert.equal(await p.evaluate(()=>StudyAI.on()),true);
    assert.ok(s.seen.every(x=>!x.claude||!JSON.stringify(x.claude).includes(KEY))&&s.seen.every(x=>x.claude||!String(x.auth).includes('ant')),'each key goes to its own company');assert.deepEqual(errors,[]);
    ok('Claude can be removed, and each key went only to its own company');
  }catch(e){console.log('AT',await p.evaluate(()=>[location.hash,[...document.querySelectorAll('.ai-fault')].map(x=>x.textContent).join(),document.querySelector('.modal')?.innerText.slice(0,200),document.querySelector('#view')?.innerText.slice(0,900)].join(' | ')).catch(()=>''),errors);throw e;}
  finally{await browser.close();s.close();await site.close();}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
