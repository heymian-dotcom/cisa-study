'use strict';
// The AI tutor in the browser: registration, every page, and a second device with the
// login code. A virtual passkey, a fake microphone and a stand-in OpenAI, which the
// browser takes for api.openai.com.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serve}=require('./support.cjs'),{start}=require('./openai-fake.cjs');
const shots=process.env.SHOTS,ok=t=>console.log('OK '+t);
const both=(zh,en)=>({zh,en});
const question=(n,target)=>({target,zh:'新题 '+n+'：以下哪一项最重要？',en:'Fresh question '+n+': which is MOST important?',key:0,
  options:[both('正确做法 '+n,'KEY '+n),both('做法二','Second'),both('做法三','Third'),both('做法四','Fourth')],why:[both('因为它针对根本原因。','It addresses the cause.'),both('太迟','Too late'),both('太窄','Too narrow'),both('不相关','Unrelated')]});
const inside=b=>JSON.parse(b.input.map(x=>typeof x.content==='string'?x.content:'').join('\n').match(/<material>\n([\s\S]*?)\n<\/material>/)[1]);
const script={
  text:async b=>{if(script.slow)await script.slow;return script.say||(b.input[0].content.includes('which they can already read')?'你以為 **快** 就係最好。\n\n- 題目話「首先」\n- 先睇 1A4\n\n<img src=x onerror=alert(1)>':'RTO 係恢復時間目標（Recovery Time Objective）。見 [ISACA](https://www.isaca.org/x?utm_source=openai)。');},
  grade:()=>({covered:[{point:1,quote:'準則一定要跟，'}],missing:[{point:2,half:true,hint:'指南同準則有咩分別？'}],wrong:[{said:'準則一定要跟',fix:'大致啱。'}],example:'示範講法。',next:'咁指南呢？'}),
  quiz:b=>({questions:inside(b).targets.slice(0,5).map((t,i)=>question(i+1,t.id))}),
  quiz_check:b=>({answers:inside(b).map(q=>({n:q.n,choice:q.options.findIndex(o=>o.en.startsWith('KEY')),rival:-1,misleads:false}))}),
  quiz_why:b=>({checks:inside(b).map(q=>({n:q.n,wrong:[]}))}),
  coach:()=>({verdict:'基礎穩，但先後次序常錯。',causes:[{title:'未睇「首先」',evidence:'7 題錯 3 題',fix:'圈出限定詞',topics:['1A1','9Z9']}],week:[{day:1,tasks:[{type:'lesson',topic:'1A2',why:'未讀'},{type:'lesson',topic:'9Z9',why:'x'},{type:'review',topic:'',why:'到期'}]}],caution:'題數仲少。'}),
  script:()=>({title:'準則同指南',parts:['一間公司出咗事。','點解會咁？','因為冇跟準則。','記住三件事。']}),
  oral:()=>({good:['講得清楚'],fix:[{said:'a',better:'b',why:'c'}],facts:['RPO 係數據'],next:'練證據問題'}),
  key:'sk-proj-'+'a1B2'.repeat(12),check:()=>({word:'ready'}),heard:'準則一定要跟，指南就要考慮，唔跟要講得出理由。',
};
(async()=>{
  const site=await serve(),origin='http://localhost:'+new URL(site.base).port,home=origin+'/cisa-study/';
  const s=await start(script,{tls:true,origin}),PASS='correct horse battery 9',KEY=script.key;
  const browser=await chromium.launch({args:['--proxy-server=direct://','--host-resolver-rules=MAP api.openai.com:443 127.0.0.1:'+s.port,'--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  try{
    const open=async(size={width:390,height:844},locale='zh-CN')=>{
      const c=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:'block',viewport:size,locale,reducedMotion:'reduce',permissions:['microphone']}),p=await c.newPage(),errors=[];p.setDefaultTimeout(9000);
      p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{errors.push('dialog '+d.message());d.dismiss();});
      p.on('console',m=>{if(/Content Security/.test(m.text()))errors.push(m.text().slice(0,160));});
      await p.addInitScript(()=>{window.tracks=[];const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async x=>{if(window.micDelay)await new Promise(r=>setTimeout(r,window.micDelay));const m=await g(x);window.tracks.push(...m.getTracks());return m;};});
      const cdp=await c.newCDPSession(p);
      await cdp.send('WebAuthn.enable');
      const {authenticatorId}=await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',ctap2Version:'ctap2_1',hasPrf:true,defaultBackupEligibility:true,transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
      await p.goto(home);await p.waitForSelector('#coach');
      return {c,p,cdp,authenticatorId,errors,go:h=>p.evaluate(x=>CISA.go(x),h),shot:async n=>{if(shots)await p.screenshot({path:shots+n+'.png',fullPage:true});}};
    };
    // A visitor sees no trace of AI outside the settings, and asks the service nothing.
    const a=await open(),{p}=a;
    assert.equal(await p.locator('#ai-link').isVisible(),false);
    await a.go('#/practice?mode=point&key=5A4.2');await p.locator('[data-opt="1"]').click();await p.waitForSelector('.explain');
    assert.equal(await p.locator('[data-ai],.ai-slot').count(),0);
    await a.go('#/learn/1A1');assert.equal(await p.locator('.ai-links-row').count(),0);
    assert.equal(s.seen.length,0);
    ok('visitors see no AI');

    // Registration: a password, a passkey, one more look, then the key. Only good ones are kept.
    const press=()=>p.locator('.ai-login .primary').click(),credentials=async()=>(await a.cdp.send('WebAuthn.getCredentials',{authenticatorId:a.authenticatorId})).credentials,trouble=re=>p.waitForFunction(x=>new RegExp(x).test(document.querySelector('.ai-login .ai-fault')?.textContent),re);
    await a.go('#/ai');await p.locator('a[href="#/ai/new"]').click();await a.shot('register');
    await p.locator('#ai-pass').fill(PASS);await p.locator('#ai-again').fill('different one 123');await press();await trouble('不同');assert.equal((await credentials()).length,0);
    await p.locator('#ai-again').fill(PASS);await press();await p.waitForFunction(()=>/再确认/.test(document.querySelector('.ai-login').innerText));
    assert.equal(await p.evaluate(()=>StudyAI.lock.state()),'new','nothing is stored before the passkey has worked once');
    await press();await p.waitForSelector('#ai-key');await a.shot('key');
    await p.locator('#ai-key').fill('sk-proj-'+'zzzz'.repeat(12));await press();await trouble('不接受');await p.locator('#ai-key').fill('hello');await press();await trouble('不像');assert.equal(await p.evaluate(()=>StudyAI.on()),false);
    await p.locator('#ai-key').fill(' '+KEY+'\n');await press();await p.waitForSelector('#ai-about');
    assert.equal(await p.locator('#ai-link').isVisible(),true);
    const kept=await p.evaluate(async()=>{const all=[JSON.stringify(localStorage),JSON.stringify(sessionStorage)],d=await new Promise(r=>{const q=indexedDB.open('cisa-ai');q.onsuccess=()=>r(q.result);});for(const n of d.objectStoreNames)all.push(JSON.stringify(await new Promise(r=>{const q=d.transaction(n).objectStore(n).getAll();q.onsuccess=()=>r(q.result);})));d.close();return {text:all.join(),names:Object.keys(localStorage)};});
    assert.ok(!kept.text.includes('sk-proj')&&!kept.text.includes(PASS),'nothing readable is stored');assert.ok(!kept.names.some(k=>/^cia_/.test(k)),kept.names.join());
    await p.locator('#ai-about').fill('做零售內審');await p.locator('#ai-about-save').click();
    await p.locator('#ai-check').click();await p.waitForSelector('#ai-checked .ai-points');
    assert.equal(await p.locator('#ai-checked .bad').count(),0);assert.equal(await p.locator('#ai-checked li').count(),5);
    await a.shot('safety');
    ok('registration with a password, a passkey and a key, and a check of every model');

    // Beside a wrong answer.
    await a.go('#/practice?mode=point&key=5A4.2');await p.waitForSelector('[data-opt="0"]');
    const wrong=await p.evaluate(()=>{const t=[...document.querySelectorAll('.opt .ot')].map(x=>x.innerText);const q=CISA.QUESTIONS.find(q=>document.querySelector('.qstem').innerText.includes(q.stemZh.slice(0,20)));return t.findIndex(x=>!x.includes(q.options[q.answer].zh));});
    await p.locator(`[data-opt="${wrong}"]`).click();
    await p.locator('[data-ai]').click();await p.waitForSelector('.ai-it strong');
    const said=await p.locator('.ai-it').first().innerHTML();
    assert.ok(!said.includes('<img')&&said.includes('&lt;img'),'model text cannot add markup');
    assert.match(said,/#\/learn\/1A4/);
    // Marking the question draws the page again. The answer must stay.
    const calls=s.asked();await p.locator('#q-bm').click();await p.waitForSelector('.ai-it strong');assert.equal(s.asked(),calls);
    const sent=s.seen.findLast(x=>x.body).body.input.find(x=>x.role==='user'&&/<material>/.test(x.content)).content;
    assert.match(sent,new RegExp('"learner_chose": "'+'ABCD'[wrong]+'"'));assert.match(sent,/"example"/);assert.ok(!sent.includes('做零售內審'));
    assert.match(s.seen.findLast(x=>x.body).body.input[0].content,/做零售內審/);
    await p.locator('.ai-slot textarea').fill('再講一次');await p.locator('[data-send]').click();
    await p.waitForFunction(()=>document.querySelectorAll('.ai-it').length===2&&!document.querySelector('.ai-wait'));
    // Dictation ends with the question it belongs to.
    await p.locator('.ai-slot [data-mic]').click();await p.waitForFunction(()=>tracks.some(t=>t.readyState==='live'));await p.locator('#q-next').click();
    await p.waitForFunction(()=>tracks.every(t=>t.readyState==='ended'));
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
    await p.waitForSelector('.ai-photo:not([hidden])');await p.locator('[data-unphoto]').click();assert.equal(await p.locator('.ai-photo').isVisible(),false);
    await p.locator('[type=file]').setInputFiles({name:'a.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')});await p.waitForSelector('.ai-photo:not([hidden])');await p.locator('[data-search]').click();await p.locator('.ai-form textarea').fill('呢張圖講咩？');await p.locator('[data-send]').click();
    await p.waitForSelector('.ai-links a');
    const last=s.seen.findLast(x=>x.body).body;assert.equal(last.input.at(-1).content[1].type,'input_image');assert.equal(last.tools[0].type,'web_search');assert.equal(last.tool_choice,'required');assert.match(last.input[1].content,/weak_decisions/);
    assert.match(await p.locator('.ai-it').first().innerHTML(),/見 <a href="https:\/\/www\.isaca\.org\/x" target="_blank"/);
    // The picture stays with the conversation.
    await p.waitForFunction(()=>document.querySelector('[data-send]').textContent==='发送');await p.locator('.ai-form textarea').fill('第二題呢？');await p.locator('[data-send]').click();await p.waitForFunction(()=>document.querySelectorAll('.ai-it .ai-links').length===2);
    assert.ok(s.seen.findLast(x=>x.body).body.input.at(-1).content.some?.(c=>c.type==='input_image'));
    ok('a photo and official sources');

    // The line breaks in the middle of an answer. The work goes on and the page picks it up.
    let go;script.slow=new Promise(r=>{go=r;});const posts=s.asked();
    await p.locator('.ai-form textarea').fill('斷線測試');await p.locator('[data-send]').click();await p.waitForTimeout(400);
    await a.c.setOffline(true);s.cut();await p.waitForTimeout(300);go();script.slow=null;await p.waitForTimeout(200);await a.c.setOffline(false);
    await p.waitForFunction(()=>document.querySelectorAll('.ai-it .ai-links').length===3,null,{timeout:9000});assert.equal(s.asked(),posts+1,'asked once');
    // Without a line at all the words come back into the box.
    script.text0=script.text;script.text=()=>({status:500,error:{},readable:true});
    await p.locator('.ai-form textarea').fill('呢句唔可以唔見');await p.locator('[data-send]').click();await p.waitForSelector('.ai-fault');
    assert.equal(await p.locator('.ai-form textarea').inputValue(),'呢句唔可以唔見');script.text=script.text0;
    await p.locator('.ai-it button',{hasText:'再试一次'}).click();await p.waitForFunction(()=>document.querySelectorAll('.ai-it .ai-links').length===4);
    assert.equal(await p.locator('.ai-form textarea').inputValue(),'');
    ok('a broken line loses nothing');

    await a.go('#/ai/teach?topic=1A1');await p.locator('#teach [data-mic]').click();await p.waitForSelector('#teach [data-mic][aria-pressed=true]');await p.waitForTimeout(400);await p.locator('#teach [data-mic]').click();
    await p.waitForFunction(()=>document.querySelector('#teach textarea').value.includes('準則'));
    await p.locator('#teach .primary').click();await p.waitForSelector('.ai-score');
    assert.match(await p.locator('.ai-score').innerText(),/^1 \/ \d+/);assert.equal(await p.locator('[data-example] p').textContent(),'示範講法。');
    await p.locator('[data-more] textarea').fill('指南要考慮');await p.locator('[data-more] [data-send]').click();await p.waitForFunction(()=>document.querySelectorAll('[data-more] .ai-it').length===2&&!document.querySelector('[data-more] .ai-wait'));
    assert.match(s.seen.findLast(x=>x.body).body.input.map(x=>x.content).join(),/explained_from_memory/);await a.shot('teach');
    ok('teaching a lesson back by voice');

    await a.go('#/ai/quiz');await p.locator('#ai-count').selectOption('3');await p.locator('#ai-write').click();await p.waitForSelector('[data-pick]');
    assert.ok(await p.evaluate(()=>document.querySelector('.qstem').getBoundingClientRect().top>=50),'the question is in sight');
    await p.evaluate(()=>CISA.rerender());await p.waitForSelector('[data-pick]');
    const record=await p.evaluate(()=>JSON.stringify(CISA.state.qStats));
    for(let i=0;i<3;i++){await p.locator('[data-pick]').filter({hasText:i?'KEY':'Second'}).click();if(!i)await a.shot('quiz');await p.locator('[data-on]').click();}
    assert.match(await p.locator('.ai-score').innerText(),/^2 \/ 3/);
    assert.equal(await p.evaluate(()=>JSON.stringify(CISA.state.qStats)),record,'AI questions leave the record alone');
    ok('fresh questions, outside the study record');

    await a.go('#/ai/coach');await p.locator('#ai-diagnose').click();await p.waitForSelector('.ai-week');
    assert.equal(await p.locator('.ai-week a[href="#/learn/1A2"]').count(),1);assert.ok(!(await p.locator('#ai-plan').innerHTML()).includes('9Z9'));await a.shot('coach');
    ok('a diagnosis with real lesson links only');

    await a.go('#/ai/listen?topic=1A1');await p.locator('#ai-produce').click();await p.waitForSelector('.ai-player audio');
    await p.waitForFunction(()=>document.querySelector('audio').readyState>0);
    const [len,want]=await p.evaluate(async()=>[document.querySelector('audio').duration,(await StudyTalk.episodes())[0].length]);
    assert.ok(Math.abs(len-want)<0.5,len+' against '+want);await a.shot('listen');
    ok('an audio lesson stored on the device');

    const talking=()=>p.waitForFunction(()=>/插话|轮到|听不到/.test(document.querySelector('.ai-status').textContent)),pieces=()=>s.seen.filter(x=>x.event?.type==='input_audio_buffer.append').length;
    await a.go('#/ai/voice?mode=report');await p.locator('#ai-call').click();await talking();
    await p.waitForFunction(()=>document.querySelector('#ai-lines').innerText.includes('你好'));await p.waitForTimeout(500);
    assert.ok(pieces()>0,'the microphone reaches the service');
    await p.locator('#ai-mute').click();await p.waitForTimeout(200);const still=pieces();await p.waitForTimeout(400);assert.equal(pieces(),still,'mute means mute');
    await a.shot('voice');await p.locator('#ai-call').click();await p.waitForFunction(()=>document.querySelector('#ai-call').textContent==='再来一次');
    assert.ok(await p.evaluate(()=>tracks.every(t=>t.readyState==='ended')));
    await p.locator('#ai-call').click();await talking();assert.equal(await p.locator('#ai-mute').innerText(),'静音','a new call is not shown as muted');
    await a.go('#/home');assert.ok(await p.evaluate(()=>tracks.every(t=>t.readyState==='ended')),'leaving ends the call');
    // Leaving while the phone still asks for the microphone.
    await p.evaluate(()=>{window.micDelay=500;});await a.go('#/ai/voice');await p.locator('#ai-call').click();await p.waitForTimeout(100);await a.go('#/home');const quietNow=pieces();await p.waitForTimeout(900);
    assert.ok(await p.evaluate(()=>tracks.every(t=>t.readyState==='ended')));assert.equal(pieces(),quietNow);await p.evaluate(()=>{window.micDelay=0;});
    ok('a spoken conversation');

    await a.go('#/ai/history');await p.waitForSelector('.ai-list li');assert.ok(await p.locator('.ai-list li').count()>=6);await a.shot('history');
    await p.locator('.ai-list a',{hasText:'5A4'}).first().click();await p.waitForSelector('.ai-it');assert.equal(await p.locator('.ai-it').count(),2);
    ok('work is kept and can go on');

    // Bad data from another device stays data.
    await p.evaluate(async()=>{const put=(id,type,data)=>StudyAI.records.set(id,type,'<img src=x onerror=alert(2)>',data);
      await put('evil1','coach',{result:{verdict:'v',causes:[],week:[{day:'<img src=x onerror=alert(3)>',tasks:[]}],caution:'c'}});
      await put('evil2','chat',{kind:'ask',ref:{text:'x'},messages:[{role:'assistant',text:'x',links:[{url:'javascript:alert(4)',title:'t'}]}]});});
    for(const x of ['evil1','evil2']){await a.go('#/ai/history?id='+x);await p.waitForSelector('#ai-one *');assert.equal(await p.locator('#view img[src=x],#view [href^=javascript]').count(),0);}
    await a.go('#/ai/coach');await p.waitForSelector('.ai-week');
    ok('records cannot carry code');

    // A new password, then the whole account on another device: same keychain, empty storage.
    const NEXT='second good phrase 22';
    await p.evaluate(()=>localStorage.setItem('cisa_study_sync_v1',JSON.stringify({enabled:true,token:'ghp_for_the_test_only',gistId:'g'})));
    await a.go('#/ai/safety');await p.locator('#ai-pass-new').click();await p.locator('.modal #ai-pass').fill(NEXT);await p.locator('.modal #ai-again').fill(NEXT);await p.locator('.modal .primary').click();
    await p.waitForFunction(()=>/再确认/.test(document.querySelector('.modal').innerText));await p.locator('.modal .primary').click();await p.waitForSelector('.modal',{state:'detached'});assert.equal((await credentials()).length,2);
    await p.waitForTimeout(300);await p.locator('#ai-share').click();await p.waitForSelector('#ai-shared textarea');const code=await p.locator('#ai-shared textarea').inputValue();
    assert.match(code,/^CISA-AI-1\./);assert.ok(!Buffer.from(code.slice(10),'base64url').toString().includes('ghp_'),'the sync token is inside the encryption');await a.shot('safety2');
    await a.go('#/ai/listen');await p.locator('#ai-link').waitFor();
    await p.locator('#ai-link').click();await a.go('#/ai/safety');await p.locator('#ai-shut').click();await p.waitForSelector('.ai-lock');await a.shot('locked');
    await a.go('#/ai/listen');await p.locator('[data-play]').click();await p.waitForFunction(()=>document.querySelector('audio')?.readyState>0);assert.equal(await p.locator('#ai-produce').count(),0,'a stored lesson plays while locked');
    await a.go('#/ai');await p.locator('#ai-pass').fill(PASS);await press();await trouble('密码');await p.locator('#ai-pass').fill(NEXT);await press();await p.waitForFunction(()=>StudyAI.on());
    ok('a new password, locking and opening');

    await p.evaluate(async()=>{localStorage.clear();sessionStorage.clear();await new Promise(r=>{const q=indexedDB.deleteDatabase('cisa-ai');q.onsuccess=q.onerror=()=>r();});});
    await p.reload();await p.waitForSelector('#coach,.ai-page');assert.equal(await p.evaluate(()=>StudyAI.known()),false);
    await p.evaluate(()=>{window.given='';CISA.enableGitHubSync=async t=>{window.given=t;return {ok:true};};});
    await a.go('#/ai');await p.locator('a[href="#/ai/code"]').click();
    await p.locator('#ai-code').fill(code.slice(0,-30));await p.locator('#ai-pass').fill(NEXT);await press();await trouble('不完整');
    await p.locator('#ai-code').fill(code);await p.locator('#ai-pass').fill(PASS);await press();await trouble('密码');assert.equal(await p.evaluate(()=>localStorage.getItem('cisa_ai_lock_v1')),null);await a.shot('code');
    await p.locator('#ai-pass').fill(NEXT);await press();await p.waitForSelector('.ai-hints');assert.equal(await p.evaluate(()=>window.given),'ghp_for_the_test_only');
    await p.locator('.ai-form textarea').fill('新機');await p.locator('[data-send]').click();await p.waitForSelector('.ai-it p:not(.ai-wait)');
    await a.go('#/ai/safety');await p.locator('#ai-shut').click();await a.go('#/ai');assert.equal(await p.locator('#ai-code,#ai-key').count(),0);await p.locator('#ai-pass').fill(NEXT);await press();await p.waitForSelector('.ai-hints');
    ok('another device: the login code once, then only the password and the passkey');

    // Without the passkey the code and the password are worth nothing.
    const b=await open({width:1366,height:768});await b.go('#/ai');await b.shot('desk-new');await b.go('#/ai/code');await b.p.locator('#ai-code').fill(code);await b.p.locator('#ai-pass').fill(NEXT);await b.p.locator('.ai-login .primary').click();
    await b.p.waitForFunction(()=>document.querySelector('.ai-fault').textContent,null,{timeout:15000});assert.equal(await b.p.evaluate(()=>StudyAI.known()),false);
    // Traditional interface: answers keep their own characters, the app's words are converted.
    const t=await open({width:390,height:844},'zh-HK');await t.go('#/ai/new');await t.p.locator('#ai-pass').fill(PASS);await t.p.locator('#ai-again').fill(PASS);await t.p.locator('.ai-login .primary').click();await t.p.waitForFunction(()=>/再確認/.test(document.querySelector('.ai-login').innerText));await t.p.locator('.ai-login .primary').click();
    await t.p.locator('#ai-key').fill(KEY);await t.p.locator('.ai-login .primary').click();await t.p.waitForSelector('#ai-about');
    await t.go('#/ai');await t.p.waitForSelector('.ai-hints');script.say='監査人は独立性を保ち、国際基準に従って会社の対応を確認する。隻貓唔理，周日。';
    await t.p.locator('.ai-form textarea').fill('test');await t.p.locator('[data-send]').click();await t.p.waitForFunction(()=>document.querySelector('.ai-it')?.innerText.includes('。隻'));
    assert.equal((await t.p.locator('.ai-it').innerText()).trim(),script.say);assert.equal(await t.p.locator('[data-send]').innerText(),'發送');await t.shot('hk');
    assert.deepEqual(t.errors,[]);
    ok('no way in without the passkey, and Traditional characters stay as written');
    for(const x of [a,b])assert.deepEqual(x.errors,[]);
    assert.ok(s.seen.filter(x=>x.auth).every(x=>x.auth==='Bearer '+KEY||x.auth.includes('zzzz')&&x.url==='/v1/models'));
  }finally{await browser.close();s.close();await site.close();}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
