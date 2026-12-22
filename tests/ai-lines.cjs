'use strict';
// What a phone does to long work: silent and broken lines, reloads, redraws and
// failures half way. Nothing may be lost, and nothing may be paid for twice.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serve}=require('./support.cjs');
const ok=t=>console.log('OK '+t),PASS='correct horse battery 9',CODE='ABCD-EFGH-JKLM-NPQR-STUV-WXYZ';
const both=(zh,en)=>({zh,en}),inside=b=>JSON.parse(b.input.map(x=>typeof x.content==='string'?x.content:'').join('\n').match(/<material>\n([\s\S]*?)\n<\/material>/)[1]);
let gate=null,refuse='',oral=0;
const held=async x=>{if(gate)await gate;return x;};
const script={
  text:()=>held('答案喺度。'),heard:'準則一定要跟。',check:()=>({word:'ready'}),
  quiz:b=>held({questions:inside(b).targets.slice(0,3).map((t,i)=>({target:t.id,zh:'新题 '+i,en:'New '+i,key:0,options:[both('甲','KEY'),both('乙','B'),both('丙','C'),both('丁','D')],why:[both('a','a'),both('b','b'),both('c','c'),both('d','d')]}))}),
  quiz_check:b=>({answers:inside(b).map(q=>({n:q.n,choice:q.options.findIndex(o=>o.en==='KEY'),rival:-1,misleads:false}))}),quiz_why:b=>({checks:inside(b).map(q=>({n:q.n,wrong:[]}))}),
  script:()=>({title:'準則同指南',parts:Array.from({length:9},(_,i)=>'第'+'一二三四五六七八九'[i]+'段講準則同指南。')}),
  oral:()=>oral++?{good:['好'],fix:[],facts:[],points:[{point:'備份冇試過還原',found:true,note:'有問到'}],next:'再練'}:{status:503,error:{}},
  event:(e,ws)=>{
    // The learner says one sentence as soon as the microphone is heard.
    if(e.type==='input_audio_buffer.append'&&!ws.heard){ws.heard=true;const say=x=>ws.send(JSON.stringify(x));
      say({type:'input_audio_buffer.speech_started',item_id:'u1',audio_start_ms:0});say({type:'input_audio_buffer.speech_stopped',item_id:'u1',audio_end_ms:900});say({type:'input_audio_buffer.committed',item_id:'u1'});
      say({type:'conversation.item.input_audio_transcription.completed',item_id:'u1',transcript:'備份有冇試過還原？',usage:{type:'duration',seconds:1}});return true;}
    if(!refuse||e.type!=='response.create'||!JSON.stringify(e).includes(refuse))return false;
    ws.send(JSON.stringify({type:'response.done',response:{status:'incomplete',status_details:{reason:'content_filter'},usage:{},output:[]}}));return true;},
};
(async()=>{
  const {start}=await import('../server/test/kit.mjs');
  const site=await serve(),origin='http://localhost:'+new URL(site.base).port,s=await start({origin,script}),host='localhost:'+new URL(s.base).port;
  site.edit=html=>html.replace('https://*.run.app wss://*.run.app','http://'+host+' ws://'+host);
  // Faults on the way back to the phone, one request each.
  const faults=[],served=[];
  s.app.prependListener('request',(req,res)=>{
    served.push(req.method+' '+req.url.split('?')[0]);
    const i=faults.findIndex(f=>req.url.startsWith(f.path));if(i<0)return;
    const [f]=faults.splice(i,1),write=res.write.bind(res);
    if(f.how==='drop'){res.end=res.write=()=>{res.destroy();return true;};return;}
    // Half of the answer, then nothing more, with the line cut or left open.
    res.end=data=>{write(Buffer.from(data||'').subarray(0,1500));if(f.how==='cut')setTimeout(()=>res.destroy(),40);return res;};
    if(f.how==='silent')res.write=()=>true;
  });
  const browser=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  try{
    const c=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce',permissions:['microphone']}),p=await c.newPage(),errors=[];
    p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
    // Waits of half a minute and more pass thirty times faster.
    await p.addInitScript(()=>{const st=window.setTimeout;window.setTimeout=(f,t,...a)=>st(f,t>=30000?t/30:t,...a);});
    const cdp=await c.newCDPSession(p);await cdp.send('WebAuthn.enable');
    await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
    const go=h=>p.evaluate(x=>CISA.go(x),h),asked=k=>served.filter(x=>x===k).length,redraw=()=>p.evaluate(()=>CISA.rerender({preserveScroll:true}));
    const spoken=()=>s.openai.seen.filter(x=>x.event?.type==='response.create').length,hold=()=>{let open;gate=new Promise(r=>{open=()=>{gate=null;r();};});return open;};
    await p.goto(origin+'/cisa-study/#/ai/setup');await p.waitForSelector('#ai-host');
    await p.locator('#ai-host').fill('http://'+host+'/');await p.locator('#ai-code').fill(CODE);await p.locator('#ai-pass').fill(PASS);await p.locator('#ai-again').fill(PASS);await p.locator('.ai-login .primary').click();await p.waitForSelector('#ai-about');

    await go('#/ai');faults.push({path:'/v1/tutor',how:'silent'});let calls=s.openai.seen.length;
    await p.locator('.ai-form textarea').fill('靜咗嘅線');await p.locator('[data-send]').click();await p.waitForFunction(()=>document.querySelector('.ai-it')?.innerText.includes('答案喺度'));
    assert.equal(s.openai.seen.length,calls+1,'asked once');ok('a silent line is noticed and picked up');

    let open=hold();calls=s.openai.seen.length;
    await p.locator('.ai-form textarea').fill('重新載入');await p.locator('[data-send]').click();await p.waitForTimeout(400);
    await p.reload();await p.waitForSelector('.ai-me');assert.match(await p.locator('#ai-chat').innerText(),/重新載入/);open();
    await p.waitForFunction(()=>document.querySelectorAll('.ai-it').length===2&&[...document.querySelectorAll('.ai-it')].at(-1).innerText.includes('答案喺度'));
    assert.equal(s.openai.seen.length,calls+1,'asked once');
    await redraw();assert.equal(await p.locator('.ai-it').count(),2,'a redraw keeps the conversation');
    await p.locator('#ai-new').click();await p.waitForFunction(()=>!document.querySelector('.ai-it'));ok('an answer survives a reload and a redraw');

    await go('#/ai/quiz');await p.locator('#ai-count').selectOption('3');open=hold();const deleted=()=>served.filter(x=>x.startsWith('DELETE /v1/job')).length,before=deleted();
    await p.locator('#ai-write').click();await p.waitForTimeout(300);await redraw();open();await p.waitForSelector('[data-pick]');assert.equal(deleted(),before);
    await go('#/home');await go('#/ai/quiz');await p.waitForSelector('[data-pick]');ok('changing the language does not stop work');

    await go('#/ai/teach?topic=1A1');const mic=p.locator('#teach [data-mic]');for(let i=0;i<20;i++)faults.push({path:'/v1/transcribe',how:'drop'});
    await mic.click();await p.waitForSelector('#teach [data-mic][aria-pressed=true]');await p.waitForTimeout(300);await mic.click();
    await p.waitForFunction(()=>document.querySelector('#teach [data-mic]').textContent==='再识别一次');assert.equal(await p.locator('#teach textarea').inputValue(),'');
    faults.length=0;await mic.click();await p.waitForFunction(()=>document.querySelector('#teach textarea').value.includes('準則'));assert.equal(await mic.textContent(),'说话');ok('a recording is kept until its words arrive');

    await go('#/ai/listen?topic=1A1');refuse='第四段';await p.locator('#ai-produce').click();await p.waitForSelector('.ai-status.ai-fault');
    const stopped=spoken();await p.waitForTimeout(900);assert.equal(spoken(),stopped,'nothing more is recorded after a failure');assert.ok(stopped<=7);
    assert.match(await p.locator('.ai-status').innerText(),/\S/);assert.match(await p.locator('#ai-produce').innerText(),/接着/);
    refuse='';faults.push({path:'/v1/listen',how:'cut'},{path:'/v1/listen',how:'silent'});const scripts=()=>s.openai.seen.filter(x=>x.body?.text?.format?.name==='script').length,one=scripts();
    await p.locator('#ai-produce').click();await p.waitForSelector('.ai-player audio');assert.equal(scripts(),one,'the script is not written again');
    const [parts,length,marks]=await p.evaluate(async()=>{const x=(await StudyTalk.episodes())[0];return [x.parts.length,x.length,x.marks.length];});
    assert.deepEqual([parts,marks],[9,9]);assert.ok(length>4);ok('an audio lesson goes on with the finished passages');

    await go('#/ai/voice?mode=interview');await p.locator('#ai-call').click();await p.waitForFunction(()=>/插话|轮到/.test(document.querySelector('.ai-status').textContent));await redraw();
    assert.equal(await p.locator('#ai-call').innerText(),'结束，看点评','the call goes on');await p.waitForSelector('#ai-lines .ai-me');
    await p.locator('#ai-call').click();await p.waitForSelector('#ai-feedback .ai-fault');await p.locator('#ai-feedback button').click();await p.waitForFunction(()=>document.querySelector('#ai-feedback').innerText.includes('備份冇試過還原'));
    await p.waitForTimeout(300);const {items}=await p.evaluate(()=>StudyAI.call('GET','/v1/vault'));assert.equal(items.filter(x=>x.type==='oral').length,1,'one record for one conversation');
    await go('#/ai/history?id='+items.find(x=>x.type==='oral').id);await p.waitForFunction(()=>document.querySelector('#ai-feedback')?.innerText.includes('備份冇試過還原'));ok('a spoken practice is kept when its feedback fails');
    assert.deepEqual(errors,[]);
  }catch(e){for(const x of browser.contexts())for(const q of x.pages())console.log('AT',await q.evaluate(()=>[location.hash,document.querySelector('#view')?.innerText.replace(/^[1-5][AB].*\n/gm,'').slice(0,900)].join(' | ')).catch(()=>''));throw e;}
  finally{await browser.close();s.close();await site.close();}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
