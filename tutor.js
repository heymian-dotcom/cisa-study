// The AI tutor on screen. It appears only on a device where the owner has signed
// in, never inside a paper, and its answers never change study records.
window.StudyTutor=(()=>{
  'use strict';
  const AI=StudyAI,X=TutorContext,LETTERS='ABCD';
  const LANG={yue:'广东话',hant:'繁体书面语',hans:'简体书面语',en:'English',ja:'日本語'};
  const SPOKEN={yue:'广东话',hans:'普通话',en:'English',ja:'日本語'};
  const VOICE={marin:'Marin',cedar:'Cedar',coral:'Coral',sage:'Sage',ash:'Ash',verse:'Verse'};
  const TABS=[['ask','提问'],['teach','讲解'],['quiz','出题'],['case','案例'],['voice','对练'],['listen','听书'],['coach','诊断'],['history','记录']];
  // The app's own words inside text that is marked as fixed.
  const T=x=>StudyLanguage.text(x);
  const own=()=>StudyLanguage.script==='cn'?'hans':'yue';
  let prefs={lang:'',voice:'marin',chinese:''},stopping=new Set(),blobs=[];
  try{prefs={...prefs,...JSON.parse(localStorage.getItem('cisa_ai_prefs')||'{}')};}catch{}
  if(!LANG[prefs.lang])prefs.lang=own();if(!VOICE[prefs.voice])prefs.voice='marin';
  // Feedback on English or Japanese practice comes in the Chinese used last.
  const chinese=()=>LANG[prefs.chinese]?prefs.chinese:own();
  const setPref=c=>{if(['yue','hant','hans'].includes(c.lang))c={...c,chinese:c.lang};Object.assign(prefs,c);try{localStorage.setItem('cisa_ai_prefs',JSON.stringify(prefs));}catch{}};
  const id=AI.id;
  const uses=f=>{stopping.add(f);return ()=>stopping.delete(f);};
  // Leaving a page ends its recording, call and unfinished answers.
  function leave(){for(const f of [...stopping])try{f();}catch{}stopping.clear();for(const u of blobs)URL.revokeObjectURL(u);blobs=[];}

  /** Model text as safe HTML: paragraphs, lists, bold, https links and links to lessons. */
  function md(C,text){
    const web=u=>/^https:\/\/[^\s"'<>]+$/.test(u)?C.esc(u.replace(/[?&]utm_source=openai/,'')):'';
    const words=s=>C.esc(s).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/(^|[^\w-])([1-5][AB]\d{1,2})(?![\w-])/g,(m,a,t)=>C.TOPIC_MAP[t]?`${a}<a href="#/learn/${t}">${t}</a>`:m);
    // Links are cut out of the raw text first, so nothing inside an address is changed.
    const line=s=>s.split(/(\[[^\]\n]{1,200}\]\(https:\/\/[^\s)]+\))/).map((x,i)=>{
      const m=i%2&&/^\[(.*)\]\((.*)\)$/.exec(x),u=m&&web(m[2]);
      return u?`<a href="${u}" target="_blank" rel="noopener noreferrer">${C.esc(m[1])} ↗</a>`:words(x);
    }).join('');
    let out='',open='';
    const close=()=>{if(open){out+=`</${open}>`;open='';}};
    for(const raw of String(text).replace(/\r/g,'').split('\n')){
      const s=raw.trim(),li=/^(?:[-•]|(\d{1,2})[.)、])\s+(.*)/.exec(s);
      if(li){const tag=li[1]?'ol':'ul';if(open!==tag){close();out+=`<${tag}${li[1]?` start="${+li[1]}"`:''}>`;open=tag;}out+=`<li>${line(li[2])}</li>`;}
      else{close();if(s)out+=`<p>${line(s.replace(/^#{1,4}\s+/,''))}</p>`;}
    }
    close();
    return out;
  }
  const options=(map,now)=>Object.entries(map).map(([k,v])=>`<option value="${k}" ${k===now?'selected':''}>${v}</option>`).join('');
  const langField=(key='lang')=>`<label class="field">语言<select data-pref="${key}">${options(LANG,prefs.lang)}</select></label>`;
  const tongue=()=>SPOKEN[prefs.lang]?prefs.lang:'hans';
  const tongueField=()=>`<label class="field">语言<select data-pref="lang">${options(SPOKEN,tongue())}</select></label>`;
  const voiceField=()=>`<label class="field">声音<select data-pref="voice">${options(VOICE,prefs.voice)}</select></label>`;
  const bindPrefs=el=>el.querySelectorAll('[data-pref]').forEach(s=>s.onchange=()=>setPref({[s.dataset.pref]:s.value}));
  const topicOptions=(C,now)=>C.SECTIONS.map(s=>`<optgroup label="${s.id} ${C.esc(s.titleZh)}">${s.topicIds.map(t=>`<option value="${t}" ${t===now?'selected':''}>${t} ${C.esc(C.TOPIC_MAP[t].titleZh)}${C.state.lessonsDone[t]?' · 已读':''}</option>`).join('')}</optgroup>`).join('');
  /** A model id as people say it. */
  const brand=m=>/^claude/.test(m||'')?'Claude '+m.slice(7).replace(/^[a-z]/,c=>c.toUpperCase()).replace(/-(\d+)-(\d+).*/,' $1.$2'):/^gpt/.test(m||'')?'GPT-'+m.slice(4).replace(/-([a-z])/,(_,c)=>' '+c.toUpperCase()):'';
  const signed=r=>{const a=brand(r?.by),b=brand(r?.checked);return a?`<p class="faint ai-by">${CISA.esc(b&&b!==a?a+' 和 '+b+' 一起核对':a)}</p>`:'';};
  const teacher=()=>AI.hasClaude()&&['claude','both'].includes(prefs.teacher)?prefs.teacher:'gpt';
  const teacherField=()=>AI.hasClaude()?`<label class="field">老师<select data-pref="teacher">${options({gpt:'GPT',claude:'Claude',both:'两位一起'},teacher())}</select></label>`:'';
  const busy=(b,on,text)=>{b.disabled=on;if(text)b.textContent=text;};
  // GPT's answers can be picked up after a locked screen. Claude's cannot.
  const patience=()=>AI.hasClaude()?'请留在这一页，并保持画面开着。':'请留在这一页。手机锁屏或切换应用，回来时会自动接上。';
  const save=(item,type,title,data)=>AI.records.set(item,type,title,data).catch(()=>{});
  // Half-written work survives a failed request and a new sign-in, in this tab only.
  const draft={get:k=>{try{return sessionStorage.getItem('cisa_ai_draft_'+k)||'';}catch{return '';}},set(k,v){try{v?sessionStorage.setItem('cisa_ai_draft_'+k,v):sessionStorage.removeItem('cisa_ai_draft_'+k);}catch{}}};
  /** Runs one piece of work behind a button: busy state, errors that stay, and stopping when the page is left. */
  async function run(C,{button,status,label,done=label,kept=true},work){
    const stop=new AbortController(),off=uses(()=>stop.abort());
    let ok=false;
    busy(button,true);status.classList.remove('ai-fault');
    try{await work(stop.signal);ok=true;status.textContent='';}
    catch(e){status.textContent=e?.code==='stopped'?'':AI.say(e)+(e?.code==='offline'&&kept?'在三十分钟内再按一次，会接回同一个工作，不会重复收费。':'');status.classList.add('ai-fault');}
    finally{off();if(button.isConnected)busy(button,false,ok?done:label);}
    return ok;
  }

  // ---------- Conversation ----------
  /** What a saved conversation was about, so that it can go on later. */
  function rebuild(C,ref){
    if(ref?.lesson&&C.TOPIC_MAP[ref.lesson])return X.lesson(C,ref.lesson);
    if(ref?.question&&C.Q_MAP[ref.question]&&Exam.isOrder(ref.order))return X.question(C,Exam.display(C.Q_MAP[ref.question],ref.order),ref.chosen,ref.unsure);
    return ref?.text||(ref?undefined:X.course(C));
  }
  function photo(file){
    return new Promise((ok,no)=>{
      const url=URL.createObjectURL(file),img=new Image();
      img.onload=()=>{
        // Redrawing also drops the place and time that phones store in a picture.
        const k=Math.min(1,1800/Math.max(img.width,img.height)),c=document.createElement('canvas');
        c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);ok(c.toDataURL('image/jpeg',0.86));
      };
      img.onerror=()=>{URL.revokeObjectURL(url);no(AI.fault('image_type'));};
      img.src=url;
    });
  }
  /** Adds dictation to a text box. It stops when the button leaves the page, however that happens. */
  function dictate(C,button,box){
    let r=null,off=null,watch=0,held=null;
    const idle=()=>{clearInterval(watch);off?.();r=off=null;button.setAttribute('aria-pressed','false');button.textContent=held?'再识别一次':'说话';button.disabled=false;};
    // The recording is kept until its words have arrived.
    async function read(){
      busy(button,true,'识别中');
      try{
        const text=(await AI.hear(held,prefs.lang)).trim();
        held=null;
        if(box.isConnected&&text){box.value=(box.value.trim()+' '+text).trim();box.dispatchEvent(new Event('input'));box.focus({preventScroll:true});}
        if(!text)C.toast('没有听到内容，请再说一次。');
      }catch(e){C.toast(AI.say(e)+(button.isConnected?'录音还在，可以再识别一次。':''));}
      idle();
    }
    button.onclick=async()=>{
      if(held)return read();
      if(r){r.stop();return;}
      const stop=new AbortController();
      off=uses(()=>{stop.abort();idle();});
      button.disabled=true;
      watch=setInterval(()=>{if(!button.isConnected){stop.abort();idle();}},400);
      try{
        r=await StudyTalk.record(stop.signal);button.disabled=false;button.textContent='停止';button.setAttribute('aria-pressed','true');
        const started=Date.now(),sound=await r.done;
        if(stop.signal.aborted)return;
        clearInterval(watch);
        if(Date.now()-started>475000)C.toast('已录满八分钟，先识别这一段。');
        held=sound;await read();
      }catch(e){if(e.code!=='stopped')C.toast(AI.say(e));idle();}
    };
  }
  function chat(C,el,{kind='ask',ref=null,title='',messages=[],item=id(),begin=false,hints=[],small=false,keep='',resume='',quick=false,search=false,pictured=false}={}){
    let run=null,image='',last='';
    el.innerHTML=`<div class="ai-chat ${small?'small':''}">
      <div class="ai-talk" data-script="fixed" aria-live="polite"></div>
      ${hints.length?`<div class="ai-hints">${hints.map((h,i)=>`<button type="button" data-hint="${i}">${C.esc(h)}</button>`).join('')}</div>`:''}
      <form class="ai-form">
        <textarea rows="${small?1:3}" aria-label="问题" placeholder="${small?'追问':'想问什么？也可以加照片或直接说话。'}"></textarea>
        <div class="ai-photo" hidden><img alt="准备发送的照片"><button type="button" class="btn sm ghost" data-unphoto>移除</button></div>
        <div class="ai-tools">
          <button type="button" data-mic aria-pressed="false">说话</button>
          <label>照片<input type="file" accept="image/*"></label>
          <button type="button" data-quick aria-pressed="${quick}" title="同一个模型，少想一点，快些回答">快答</button>
          <button type="button" data-search aria-pressed="${search}" title="只搜索 ISACA、NIST 等官方网站">查官方资料</button>
          <button class="btn primary" data-send>发送</button>
        </div>
      </form></div>`;
    const $=s=>el.querySelector(s),talk=$('.ai-talk'),box=$('textarea'),go=$('[data-send]'),shot=$('.ai-photo');
    const bubble=(role,html)=>{const d=document.createElement('div');d.className='ai-'+role;d.innerHTML=html;talk.append(d);return d;};
    const links=l=>{const ok=(l||[]).filter(x=>/^https:\/\//.test(x.url));return ok.length?`<p class="ai-links">${ok.map(x=>`<a href="${C.esc(x.url)}" target="_blank" rel="noopener noreferrer">${C.esc(x.title)} ↗</a>`).join('')}</p>`:'';};
    const show=(m,pic)=>bubble(m.role==='user'?'me':'it',(m.second?`<p class="faint ai-by">${T('第二意见')} · ${C.esc(brand(m.by))}</p>`:m.role!=='user'&&AI.hasClaude()&&m.by?`<p class="faint ai-by">${C.esc(brand(m.by))}</p>`:'')+(m.role==='user'?`<p>${C.esc(m.text)}</p>${pic?`<img src="${pic}" alt="">`:m.photo?`<p class="ai-wait">${T('照片没有保存，要再问请重新加入。')}</p>`:''}`:md(C,m.text)+links(m.links)+(m.note?`<p class="ai-wait">${C.esc(T(m.note))}</p>`:'')));
    messages.forEach(m=>show(m));
    // Under the latest answer, the other tutor can be asked whether it holds.
    const offer=()=>{
      talk.querySelector('[data-second]')?.remove();
      const m=messages.at(-1);
      if(run||!AI.hasClaude()||m?.role!=='assistant'||m.second)return;
      const b=document.createElement('button');
      b.type='button';b.className='btn sm';b.dataset.second='';b.textContent=T(/^claude/.test(m.by||'')?'问 GPT 同不同意':'问 Claude 同不同意');
      b.onclick=()=>ask('','','',false,true);talk.append(b);
    };
    const grow=()=>{box.style.height='auto';box.style.height=Math.min(box.scrollHeight+2,260)+'px';if(keep)draft.set(keep,box.value);};
    const picture=x=>{image=x;shot.hidden=!x;if(x)shot.querySelector('img').src=x;};
    if(keep)box.value=draft.get(keep);
    box.oninput=grow;
    // What the models are sent. A second opinion is marked, so that nobody takes it for their own words.
    const sent=()=>messages.slice(-24).map(m=>({role:m.role,text:m.second?`(Second opinion of another tutor)\n${m.text}`:m.text}));
    async function ask(text,pic=image,old='',only=false,second=false){
      if(run)return;
      const who=second?(/^claude/.test(messages.at(-1).by||'')?'gpt':'claude'):teacher()==='claude'?'claude':'gpt';
      talk.querySelector('[data-second]')?.remove();
      let mine=null,m=null;
      if(text||pic){m={role:'user',text:text||T('请讲解这张图。'),...(pic&&{photo:true})};messages.push(m);mine=show(m,pic);}
      if(pic)last=pic;
      const stop=new AbortController(),off=uses(()=>stop.abort()),out=bubble('it',`<p class="ai-wait">${T('思考中')}</p>`),searched=search;
      run=stop;picture('');box.value='';grow();go.textContent='停止';
      el.querySelector('.ai-hints')?.remove();
      let said='',due=0;
      const paint=()=>{due=0;out.innerHTML=md(C,said);},name=old||AI.id();
      // Phones may reload a page in the background. The answer is then picked up by its name.
      if(keep&&!second)draft.set(keep+'-run',JSON.stringify({name,at:Date.now(),kind,ref,title,item,messages,quick,search,pictured:!!last}));
      try{
        const done=await AI.job('/v1/tutor',{id:name,who,...(second&&{second:true}),...(only&&{resume:true}),kind,lang:prefs.lang,context:rebuild(C,ref),messages:sent(),quick,search,...(last&&{image:last})},
          e=>{if(e.type==='text'){said+=e.text;due||=requestAnimationFrame(paint);}else if(e.type==='fresh'){said='';out.innerHTML=`<p class="ai-wait">${T('重新连线，再答一次')}</p>`;}},stop.signal);
        cancelAnimationFrame(due);
        const a={role:'assistant',text:done.text,by:done.by,...(second&&{second:true}),...(done.links?.length&&{links:done.links}),...(searched&&!done.links?.length&&{note:'没有找到官方来源，以上内容请自行核对。'})};
        messages.push(a);out.remove();show(a);
        save(item,'chat',title?T(title):messages.find(x=>x.role==='user')?.text.slice(0,60)||T('对话'),{kind,ref,messages});
      }catch(e){
        cancelAnimationFrame(due);
        // A stopped answer stays readable, but it is not sent back as if it were complete.
        out.innerHTML=(said?md(C,said):'')+`<p class="ai-fault">${C.esc(T(AI.say(e)+(only&&pictured?'照片没有保留，请重新加上。':'')))}</p>`;
        if(m){messages.splice(messages.indexOf(m),1);if(!said){mine.remove();if(!box.value){box.value=text;picture(pic);grow();}}}
        const again=document.createElement('button');
        again.type='button';again.className='btn sm';again.textContent=T('再试一次');
        again.onclick=()=>{out.remove();if(m){mine.remove();if(box.value===text)box.value='';}ask(text,pic,['offline','openai_down','signin'].includes(e.code)?name:'',false,second);};
        out.append(again);
      }
      if(keep)draft.set(keep+'-run','');
      off();run=null;go.textContent='发送';
      if(!el.isConnected||messages.at(-1)?.role!=='assistant')return;
      if(teacher()==='both'&&!second&&!stop.signal.aborted&&!messages.at(-1).second)return ask('','','',false,true);
      offer();
    }
    $('form').onsubmit=e=>{e.preventDefault();if(run)return run.abort();const t=box.value.trim();if(t||image)ask(t);};
    // While an answer is on its way, Enter waits. Only the button stops it.
    box.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(hover:hover)').matches){e.preventDefault();if(!run)$('form').requestSubmit();}};
    $('[type=file]').onchange=async e=>{
      const f=e.target.files[0];e.target.value='';
      if(f)try{picture(await photo(f));}catch(x){C.toast(AI.say(x));}
    };
    $('[data-unphoto]').onclick=()=>picture('');
    for(const [name,set] of [['quick',v=>{quick=v;}],['search',v=>{search=v;}]]){
      const b=$(`[data-${name}]`);
      b.onclick=()=>{const v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',v);set(v);};
    }
    el.querySelectorAll('[data-hint]').forEach(b=>b.onclick=()=>ask(T(hints[+b.dataset.hint])));
    dictate(C,$('[data-mic]'),box);
    if(resume)ask('','',resume,true);else if(begin)ask('');else offer();
    return {ask};
  }

  // ---------- Beside a question, a lesson and a report ----------
  const waiting=new Map();
  // An open conversation is put back when the page around it is drawn again.
  let live=null;
  const slot=(key,html)=>{
    if(live?.key!==key)return `<div class="ai-slot" data-key="${CISA.esc(key)}">${html}</div>`;
    const mine=live;
    queueMicrotask(()=>document.querySelector('[data-back]')?.replaceWith(mine.el));
    return '<div data-back></div>';
  };
  const occupy=(el,start)=>{el.replaceChildren();live={key:el.dataset.key,el};start(el);};
  /** A button under an explanation. `q` is the question in the order on screen. */
  function why(C,q,chosen,unsure,order){
    if(!AI.on())return '';
    const key=['q',q.id,chosen,!!unsure,order].join(),wrong=chosen!==q.answer;
    waiting.set(key,{ref:{question:q.id,order:[...order],chosen,unsure:!!unsure},wrong:wrong||unsure});
    if(waiting.size>60)waiting.delete(waiting.keys().next().value);
    return slot(key,`<button type="button" class="btn sm" data-ai>${wrong?'问 AI：我为什么会选错':unsure?'问 AI：为什么是这个答案':'问 AI'}</button>`);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-ai]'),w=b&&waiting.get(b.parentElement.dataset.key);
    if(!w)return;
    const C=CISA,q=C.Q_MAP[w.ref.question],place=b.parentElement;
    occupy(place,el=>chat(C,el,{kind:w.wrong?'why':'ask',ref:w.ref,title:q.topicId+' '+q.concept,begin:w.wrong,small:true,hints:w.wrong?[]:['把这个概念讲得更简单','换一个情境考我','这一题最容易混淆的是什么']}));
    if(!w.wrong)place.querySelector('textarea').focus();
  });
  const lessonLinks=(C,t)=>AI.on()?`<div class="row lab-links ai-links-row"><a class="btn sm" href="#/ai/ask?topic=${t}">问 AI</a><a class="btn sm" href="#/ai/teach?topic=${t}">讲给 AI 听</a><a class="btn sm" href="#/ai/listen?topic=${t}">听这一节</a></div>`:'';
  function debrief(C,rows,title,total){
    if(!AI.on()||!rows.length)return '';
    const key='d'+title+rows.length;
    waiting.set(key,{rows,title,total});
    return slot(key,'<button type="button" class="btn" data-ai-debrief>AI 复盘：我错在哪里</button>');
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-ai-debrief]'),w=b&&waiting.get(b.parentElement.dataset.key);
    if(!w)return;
    const C=CISA;
    occupy(b.parentElement,el=>chat(C,el,{kind:'debrief',ref:{text:JSON.stringify({set:w.title,questions_in_set:w.total,missed_or_guessed_count:w.rows.length,missed_or_guessed:X.mistakes(C,w.rows)})},title:'复盘 · '+w.title,begin:true,small:true}));
  });

  // ---------- Pages ----------
  function shell(C,el,tab,body){
    el.innerHTML=`<div class="ai-page fade-in"><div class="page-head"><div><h1>AI 导师</h1></div>
      <nav class="tabs" aria-label="AI 导师">${TABS.map(([k,n])=>`<a href="#/ai/${k}" ${k===tab?'class="on" aria-current="page"':''}>${n}</a>`).join('')}</nav></div>
      <section id="ai-body">${body}</section>
      <p class="ai-foot"><a href="#/ai/safety">账户与用量</a><span>AI 可能出错。和官方资料不同时，以官方为准。</span></p></div>`;
    el.querySelector('.tabs .on')?.scrollIntoView({block:'nearest',inline:'center'});
    return el.querySelector('#ai-body');
  }
  function askPage(C,el,params){
    const t=C.TOPIC_MAP[params.get('topic')],weak=X.weak(C,2);
    const hints=t?[`用一个例子讲清楚${t.titleZh}`,'这一节考试最常考什么？','考我三个问题，逐个来']:
      [...weak.map(d=>`我总是分不清「${C.DECISIONS[d].label}」，请讲清楚`),'审计师和管理层的责任怎样分？','用一个例子讲 RTO 和 RPO'].slice(0,3);
    const body=shell(C,el,'ask',`<div class="ai-bar"><label class="field">关于<select id="ai-topic"><option value="">全部内容</option>${topicOptions(C,t?.id)}</select></label>${langField()}${teacherField()}</div><button type="button" class="btn sm ghost" id="ai-new">开始新对话</button><div id="ai-chat"></div>`);
    body.querySelector('#ai-new').onclick=()=>{draft.set('ask-run','');C.go(location.hash);};
    bindPrefs(body);
    let going=null;
    try{going=JSON.parse(draft.get('ask-run'));}catch{}
    if(going?.name&&Date.now()-going.at<1800000)chat(C,body.querySelector('#ai-chat'),{...going,keep:'ask',resume:going.name});
    else chat(C,body.querySelector('#ai-chat'),{ref:t?{lesson:t.id}:null,title:'',hints,keep:'ask'});
    body.querySelector('#ai-topic').onchange=e=>C.go('#/ai/ask'+(e.target.value?'?topic='+e.target.value:''));
  }

  function teachPage(C,el,params){
    const t=C.TOPIC_MAP[params.get('topic')]||C.TOPIC_MAP[X.recent(C,1)[0]];
    const body=shell(C,el,'teach',`<p class="ai-lead">合上书，用自己的话把这一节讲一遍。AI 会逐点核对，指出漏掉和讲错的地方。讲不出来的，就是还没有学会的。</p>
      <div class="ai-bar"><label class="field">讲哪一节<select id="ai-topic">${topicOptions(C,t.id)}</select></label>${langField()}</div>
      <h2>${t.id} ${C.esc(t.titleZh)}</h2>
      <form class="ai-form" id="teach"><textarea rows="7" aria-label="你的讲解" placeholder="例如：它是什么，为什么重要，审计师怎样检查，考试怎样考。"></textarea>
        <div class="ai-tools"><button type="button" data-mic aria-pressed="false">说话</button><button class="btn primary">讲完了，请核对</button></div><p class="ai-status" role="status"></p></form>
      <div id="teach-result"></div>`);
    bindPrefs(body);
    body.querySelector('#ai-topic').onchange=e=>C.go('#/ai/teach?topic='+e.target.value);
    const form=body.querySelector('#teach'),box=form.querySelector('textarea'),go=form.querySelector('.primary'),out=body.querySelector('#teach-result');
    box.value=draft.get('teach'+t.id);box.oninput=()=>draft.set('teach'+t.id,box.value);
    dictate(C,form.querySelector('[data-mic]'),box);
    form.onsubmit=async e=>{
      e.preventDefault();
      const answer=box.value.trim(),points=t.lesson.keyPoints;
      if(answer.length<20){C.toast('先多讲几句。');return;}
      await run(C,{button:go,status:body.querySelector('.ai-status'),label:'讲完了，请核对',done:'再讲一次，再核对'},async signal=>{
        body.querySelector('.ai-status').textContent='正在逐点核对，可能要几分钟。';
        const {data}=await AI.job('/v1/make',{kind:'grade',lang:prefs.lang,title:T(`${t.id} ${t.titleZh}`),note:{topic:t.id,answer},
          context:{topic:t.id+' '+t.titleZh+' / '+t.titleEn,lesson:t.lesson.content.slice(0,14000),points:points.map((p,i)=>`${i+1}. ${p.zh} / ${p.en}`),answer}},undefined,signal);
        out.innerHTML=graded(C,t,data);followUp(C,out,t,answer,data);
        out.scrollIntoView({block:'start',behavior:'smooth'});
      });
    };
  }
  function graded(C,t,r){
    const p=t.lesson.keyPoints,point=n=>C.esc(p[n-1]?.zh||'');
    return `<div class="ai-result"><p class="ai-score"><b>${r.covered.length} / ${p.length}</b> 个要点讲到了</p>${signed(r)}
      ${r.wrong.length?`<h3>讲错的</h3><ul class="ai-points">${r.wrong.map(w=>`<li class="bad" data-script="fixed"><b>${C.esc(w.said)}</b><p>${C.esc(w.fix)}</p></li>`).join('')}</ul>`:''}
      ${r.missing.length?`<h3>漏掉或只讲了一半的，先试着答提示</h3><ul class="ai-points">${r.missing.map(m=>`<li>${m.split?'<small>两位老师意见不同，请再讲清楚一点</small>':m.half?'<small>讲到一半</small>':''}${m.hint?`<p data-script="fixed">${C.esc(m.hint)}</p>`:'<p>这一点没有讲到。</p>'}<details><summary>看要点</summary><p>${point(m.point)}</p></details></li>`).join('')}</ul>`:''}
      ${r.covered.length?`<details><summary>讲到的 ${r.covered.length} 点</summary><ul class="ai-points">${r.covered.map(c=>`<li><b>${point(c.point)}</b><p data-script="fixed">「${C.esc(c.quote)}」</p></li>`).join('')}</ul></details>`:''}
      <details data-example><summary>示范怎样讲</summary><p data-script="fixed">${C.esc(r.example||'')}</p></details>
      <h3>追问</h3><div data-more></div>
      <div class="row"><a class="btn" href="${StudyPathView.lesson(t.id)}">做这一节 7 题</a><a class="btn sm ghost" href="#/learn/${t.id}">重读 ${t.id}</a></div></div>`;
  }
  // The second try is where a gap closes, so the question can be answered on the spot.
  const followUp=(C,el,t,answer,r)=>chat(C,el.querySelector('[data-more]'),{small:true,title:'追问 · '+t.id+' '+t.titleZh,messages:[{role:'assistant',text:r.next}],
    ref:{text:JSON.stringify({topic:t.id+' '+t.titleZh,key_points:t.lesson.keyPoints.map(k=>k.zh+' / '+k.en),explained_from_memory:answer,points_missing:r.missing.map(m=>m.point),wrong:r.wrong})}});

  let quiz=null;
  function quizPage(C,el){
    // A set in progress stays when the page is drawn again, for example in another language.
    if(quiz)return runQuiz(C,shell(C,el,'quiz',''),quiz);
    const weak=X.weak(C,10),recent=X.recent(C,4).flatMap(t=>Object.values(C.DECISIONS).filter(d=>d.topic===t).slice(0,2).map(d=>d.id)).filter(d=>!weak.includes(d));
    const rows=[...weak,...recent].slice(0,10),on=new Set(rows.slice(0,Math.max(3,Math.min(5,weak.length))));
    const body=shell(C,el,'quiz',`<p class="ai-lead">按你答错和没把握的判断点出全新的题。每题写好后，再由两次独立作答核对答案，另外核对解析，不合格的不会给你看。这些题不计入达标和模考成绩。</p>
      <fieldset class="ai-pick"><legend>考哪些判断</legend>${rows.map(d=>`<label><input type="checkbox" value="${d}" ${on.has(d)?'checked':''}><span>${C.esc(C.DECISIONS[d].label)}<small>${C.DECISIONS[d].topic}${weak.includes(d)?' · 答错或没把握':''}</small></span></label>`).join('')}</fieldset>
      <div class="ai-bar"><label class="field">题数<select id="ai-count">${[3,5,7,10].map(n=>`<option ${n===5?'selected':''}>${n}</option>`).join('')}</select></label></div>
      <button class="btn primary" id="ai-write">写新题</button><p class="ai-status" role="status"></p><p class="faint" id="ai-wait-note" hidden>最高档思考，写题和复核可能要十分钟以上。${patience()}</p>`);
    const go=body.querySelector('#ai-write'),status=body.querySelector('.ai-status');
    go.onclick=async()=>{
      const ids=[...body.querySelectorAll('.ai-pick input:checked')].map(x=>x.value);
      if(!ids.length){C.toast('至少选一个判断点。');return;}
      const note=body.querySelector('#ai-wait-note'),wanted=+body.querySelector('#ai-count').value;
      note.hidden=false;
      await run(C,{button:go,status,label:'写新题'},async signal=>{
        status.textContent='正在写题。';
        const x=await AI.job('/v1/make',{kind:'quiz',lang:'hans',count:wanted,title:T('AI 新题'),context:X.targets(C,ids)},
          e=>{const t={write:'正在写题。',check:AI.hasClaude()?'GPT 和 Claude 正在各自作答复核。':'正在独立作答复核。',more:'有些题没有通过，正在补写。'}[e.step]||(e.type==='again'?'正在重新连线。':'');if(t)status.textContent=t;},signal);
        X.remember(x.data.questions);
        quiz={item:x.id,by:x.data.by,checked:x.data.checked,questions:x.data.questions,dropped:+x.data.dropped||0,wanted,answers:[]};
        runQuiz(C,body,quiz);scrollTo({top:0});body.querySelector('.qstem').focus({preventScroll:true});
      });
      if(note.isConnected)note.hidden=true;
    };
  }
  /** One question at a time, explained at once, like an ordinary set. */
  function runQuiz(C,body,s,old=false){
    const n=s.questions.findIndex((_,i)=>s.answers[i]===undefined),mode=C.state.settings.lang;
    const both=(x,cls='')=>`${mode==='en'?'':`<span class="${cls}">${C.esc(x.zh)}</span>`}${mode==='zh'?'':`<span class="en" lang="en">${C.esc(x.en)}</span>`}`;
    const paint=i=>{
      const q=s.questions[i],a=s.answers[i],d=C.DECISIONS[q.target],done=a!==undefined;
      body.innerHTML=`<div class="quiz ai-quiz"><div class="quiz-top"><span class="faint">AI 新题 · 不计入达标</span><div class="bar"><i style="width:${100*(i+(done?1:0))/s.questions.length}%"></i></div><span class="mono">${i+1} / ${s.questions.length}</span></div>
        <div class="card qcard"><div class="qmeta"><span class="tag">${d?d.topic:''}</span></div>
        ${mode==='en'?'':`<div class="qstem" tabindex="-1">${C.esc(q.zh)}</div>`}${mode==='zh'?'':`<div class="${mode==='en'?'qstem':'qstem-alt'}" lang="en" ${mode==='en'?'tabindex="-1"':''}>${C.esc(q.en)}</div>`}
        <div class="opts">${q.options.map((o,j)=>`<button class="opt ${done?'locked '+(j===q.key?'right':j===a?'wrong':'dim'):''}" data-pick="${j}" ${done?'disabled':''}><span class="L">${LETTERS[j]}</span><span class="ot">${both(o)}</span></button>`).join('')}</div>
        ${done?`<div class="explain"><div role="status" class="verdict ${a===q.key?'ok':'bad'}">${a===q.key?'答对了':'答错了'} · 答案 ${LETTERS[q.key]}</div>
          <ul class="why-list">${[...new Set([a,q.key,0,1,2,3])].map(j=>`<li class="${j===q.key?'is-ans':j===a?'picked':''}"><b>${LETTERS[j]}</b>${both(q.why[j],'reason-main')}</li>`).join('')}</ul></div>
          <div class="ai-slot"><button type="button" class="btn sm" data-discuss>和 AI 讨论这一题</button></div>
          <div class="quiz-foot"><a class="btn sm" href="#/learn/${d?.topic||''}">看 ${d?.topic||''} 精讲</a><button class="btn primary" data-on>${i===s.questions.length-1?'看结果':'下一题'}</button></div>`:''}</div></div>`;
      body.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{s.answers[i]=+b.dataset.pick;save(s.item,'quiz',T('AI 新题 '+s.questions.length+' 题'),s);paint(i);});
      const on=body.querySelector('[data-on]'),talk=body.querySelector('[data-discuss]');
      if(on)on.onclick=()=>{i+1<s.questions.length?paint(i+1):end();scrollTo({top:0});};
      if(talk)talk.onclick=()=>{const slot=talk.parentElement;slot.replaceChildren();
        chat(C,slot,{small:true,ref:{text:JSON.stringify({question:q.en,question_zh:q.zh,options:q.options.map((o,j)=>LETTERS[j]+'. '+o.en+' / '+o.zh),chose:LETTERS[a],key:LETTERS[q.key],explanations:q.why.map(w=>w.en),note:'This question was written by AI. Say so if the key looks wrong.'})},
          title:'AI 新题 · '+(d?.label||''),hints:['为什么不是另一个选项？','我觉得答案有问题']});};
    };
    const end=()=>{
      if(!old)quiz=null;
      const right=s.questions.filter((q,i)=>s.answers[i]===q.key).length,n=s.questions.length,dropped=+s.dropped||0;
      body.innerHTML=`<div class="ai-result"><p class="ai-score"><b>${right} / ${n}</b> 题答对</p>${signed(s)}
        ${s.wanted>n?`<p class="faint">要求 ${+s.wanted} 题，通过复核 ${n} 题。</p>`:dropped?`<p class="faint">另有 ${dropped} 题没有通过复核，已丢弃。</p>`:''}
        <ul class="ai-points">${s.questions.map((q,i)=>{const a=s.answers[i],good=a===q.key;return `<li class="${good?'':'bad'}"><b>${i+1}. ${C.esc(C.DECISIONS[q.target]?.label||'')} · ${good?'答对':'答错'}</b>
          <details><summary>看题目和解析</summary><p>${both(q)}</p>${[...new Set([q.key,a])].filter(j=>q.options[j]).map(j=>`<p><b>${j===q.key?'最佳答案':'你的选择'}：</b>${both(q.options[j])}</p><p>${both(q.why[j])}</p>`).join('')}</details>
          <a href="#/practice?mode=point&key=${encodeURIComponent(q.target)}">练原题库的同类题</a></li>`;}).join('')}</ul>
        ${old?'':'<button type="button" class="btn primary">再出一组</button>'}</div>`;
      const more=body.querySelector('.btn.primary');
      if(more)more.onclick=()=>{drawn='';C.rerender();};
    };
    n<0?end():paint(n);
  }

  // ---------- Written cases ----------
  let casing=null;
  async function casePage(C,el){
    if(!AI.hasClaude()){shell(C,el,'case','<p class="ai-lead">读访谈记录、制度和系统记录，自己找出问题。案例由 Claude 写，GPT 核对和批改。</p><p>要先加入 Claude。</p><p><a class="btn primary" href="#/ai/safety">去加入 Claude</a></p>');return;}
    const body=shell(C,el,'case',`<p class="ai-lead">读访谈记录、制度和系统记录，像真的审计一样自己找出问题，写下来再批改。案例由 Claude 写，GPT 先核对每个问题都有证据，再批改你的答案。</p>
      <div class="ai-bar"><label class="field">范围<select id="ai-where"><option value="weak">我的弱点</option>${C.PARTS.map(p=>`<option value="${p.part}">${p.part} ${C.esc(p.titleZh||p.title||'')}</option>`).join('')}</select></label>${langField()}</div>
      <button class="btn primary" id="ai-case">写一宗新案例</button><p class="ai-status" role="status"></p><p class="faint">最高档思考，写和核对可能要十分钟以上。Claude 写的时候，请保持画面开着。</p><div id="ai-cases"></div>`);
    bindPrefs(body);
    const go=body.querySelector('#ai-case'),status=body.querySelector('.ai-status'),where=body.querySelector('#ai-where');
    const all=(await AI.records.list().catch(()=>[])).filter(x=>x.type==='case');
    if(!body.isConnected)return;
    if(all.length)body.querySelector('#ai-cases').innerHTML=`<h2>做过和未做完的</h2><ul class="ai-list">${all.map(x=>`<li><a href="#/ai/history?id=${encodeURIComponent(x.id)}"><b data-script="fixed">${C.esc(x.title)}</b><small>${new Date(x.at).toLocaleDateString('zh-CN',{month:'long',day:'numeric'})}</small></a></li>`).join('')}</ul>`;
    go.onclick=()=>run(C,{button:go,status,label:'写一宗新案例'},async signal=>{
      status.textContent='Claude 正在写案例。';
      // Pressed again after a broken line, it is the same piece of work.
      const key=where.value+prefs.lang;
      if(casing?.key!==key)casing={key,context:X.casework(C,where.value,all.map(x=>x.title))};
      const x=await AI.job('/v1/make',{kind:'case',lang:prefs.lang,title:T('案例'),context:casing.context},e=>{const t={write:'Claude 正在写案例。',check:'GPT 正在核对每个问题有没有证据。',more:'有些问题证据不足，正在重写。'}[e.step]||(e.type==='again'?'正在重新连线。':'');if(t)status.textContent=t;},signal);
      casing=null;
      await save(x.id,'case',x.data.title,{case:x.data});
      C.go('#/ai/history?id='+x.id);
    });
  }
  /** A case to read and answer, or with its marks. The weaknesses stay out of the page until then. */
  function openCase(C,box,id,d){
    const c=d.case,doc=t=>C.esc(t);
    box.innerHTML=`<div class="ai-case"><p data-script="fixed">${doc(c.company)}</p><p data-script="fixed"><b>${doc(c.task)}</b></p>
      <h3>文件</h3><div data-script="fixed">${c.documents.map((x,i)=>`<details ${i||d.result?'':'open'}><summary>${doc(x.name)}</summary><p class="ai-doc">${doc(x.text)}</p></details>`).join('')}</div>
      <form class="ai-form"><h3>你的发现</h3><textarea rows="10" aria-label="你的发现" placeholder="每个问题写：看到什么，不符合什么，为什么会发生，有什么影响，建议怎样改。">${d.answer?C.esc(d.answer):''}</textarea>
        <div class="ai-tools"><button type="button" data-mic aria-pressed="false">说话</button><button class="btn primary">${d.result?'改好了，再批改':'写完了，请批改'}</button></div><p class="ai-status" role="status"></p></form><div data-marks></div>
      <p class="faint ai-by">${doc(brand(c.by))} 写，${doc(brand(c.checked))} 核对。公司和人物都是虚构的。</p></div>`;
    const form=box.querySelector('form'),text=form.querySelector('textarea'),go=form.querySelector('.primary'),status=form.querySelector('.ai-status'),out=box.querySelector('[data-marks]');
    if(!d.answer)text.value=draft.get('case'+id);
    text.oninput=()=>draft.set('case'+id,text.value);
    dictate(C,form.querySelector('[data-mic]'),text);
    const marks=()=>{out.innerHTML=marked(C,c,d.result);chat(C,out.querySelector('[data-more]'),{small:true,title:'案例 · '+c.title,messages:[{role:'assistant',text:d.result.next,by:d.result.by}],ref:{text:JSON.stringify({company:c.company,documents:c.documents,weaknesses:c.issues,learner_wrote:d.answer,marks:d.result})}});};
    if(d.result)marks();
    form.onsubmit=async e=>{
      e.preventDefault();
      const answer=text.value.trim();
      if(answer.length<15){C.toast('先多写几句。');return;}
      await run(C,{button:go,status,label:d.result?'改好了，再批改':'写完了，请批改',done:'改好了，再批改'},async signal=>{
        status.textContent='正在逐个问题核对，可能要几分钟。';
        const {data}=await AI.job('/v1/make',{kind:'mark',lang:prefs.lang,context:{company:c.company,task:c.task,documents:c.documents,issues:c.issues,decoys:c.decoys,answer}},undefined,signal);
        d={...d,answer,result:data};await save(id,'case',c.title,d);draft.set('case'+id,'');
        marks();out.scrollIntoView({block:'start',behavior:'smooth'});
      });
    };
  }
  function marked(C,c,r){
    const issue=n=>c.issues[n-1]||{},e=C.esc,topic=t=>C.TOPIC_MAP[t]?`<a href="#/learn/${t}">${t} ${e(C.TOPIC_MAP[t].titleZh)}</a>`:'';
    const full=n=>{const x=issue(n);return `<p><b>${e(x.title)}</b></p><p>${e(x.evidence)}</p><p>${e(x.risk)}</p><p>${e(x.fix)}</p>`;};
    const half=r.found.filter(f=>f.half).length;
    return `<div class="ai-result"><p class="ai-score"><b>${r.found.length} / ${c.issues.length}</b> 个问题找到了${half?`，其中 ${half} 个只讲了一半`:''}</p>${signed(r)}
      ${r.missed.length?`<h3>漏掉的，先回去看文件</h3><ul class="ai-points">${r.missed.map(m=>`<li>${m.where?`<p data-script="fixed">${e(m.where)}</p>`:'<p>这一个没有写到。</p>'}<details><summary>看答案</summary><div data-script="fixed">${full(m.issue)}</div>${topic(issue(m.issue).topic)}</details></li>`).join('')}</ul>`:''}
      ${r.found.length?`<h3>找到的</h3><ul class="ai-points">${r.found.map(f=>`<li>${f.half?'<small>只讲了一半</small>':''}<p data-script="fixed">「${e(f.quote)}」</p><details><summary>看完整答案</summary><div data-script="fixed">${full(f.issue)}</div>${topic(issue(f.issue).topic)}</details></li>`).join('')}</ul>`:''}
      ${r.wrong.length?`<h3>判断错的</h3><ul class="ai-points" data-script="fixed">${r.wrong.map(w=>`<li class="bad"><b>${e(w.said)}</b><p>${e(w.fix)}</p></li>`).join('')}</ul>`:''}
      ${r.extra.length?`<h3>你另外写的</h3><ul class="ai-points" data-script="fixed">${r.extra.map(x=>`<li><b>${e(x.said)}</b><p>${e(x.verdict)}</p></li>`).join('')}</ul>`:''}
      <h3>写法</h3><p data-script="fixed">${e(r.report)}</p>
      ${c.decoys?.length?`<details><summary>看起来有问题，其实可以接受的</summary><ul class="ai-points" data-script="fixed">${c.decoys.map(x=>`<li><b>${e(x.looks)}</b><p>${e(x.fine)}</p></li>`).join('')}</ul></details>`:''}
      <h3>追问</h3><div data-more></div></div>`;
  }

  const MODES={drill:['口试','AI 逐题问，你开口答。先问你答错过的判断。'],interview:['访谈','AI 扮演 IT 主管，你是审计师。问得准才会说出弱点，最后点评。'],report:['汇报','AI 扮演总部内审经理，你说明审计发现，它会追问。可以用日本語练习。'],free:['自由谈','想到什么谈什么。']};
  function voicePage(C,el,params){
    let mode=MODES[params.get('mode')]?params.get('mode'):'drill',live=null,lines=new Map(),order=[];
    const body=shell(C,el,'voice',`<div class="route-mode ai-modes" role="group" aria-label="对练方式">${Object.entries(MODES).map(([k,[n,t]])=>`<button type="button" data-mode="${k}" aria-pressed="${k===mode}"><b>${n}</b><small>${t}</small></button>`).join('')}</div>
      <div class="ai-bar">${tongueField()}${voiceField()}</div><p class="faint">每次最多 30 分钟。这里不储存声音，OpenAI 可能为防止滥用保留最多 30 天，请不要说公司机密。</p>
      <div class="row"><button class="btn primary" id="ai-call">开始对话</button><button class="btn" id="ai-mute" hidden>静音</button><span class="ai-status" role="status"></span></div>
      <div class="ai-talk" id="ai-lines" data-script="fixed"></div><div id="ai-feedback"></div>`);
    bindPrefs(body);
    const $=s=>body.querySelector(s),go=$('#ai-call'),mute=$('#ai-mute'),status=$('.ai-status'),out=$('#ai-lines');
    body.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(live)return;mode=b.dataset.mode;body.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
    const line=(who,key,text,add)=>{
      let l=lines.get(key);
      if(!l){l={who,text:'',el:document.createElement('div')};l.el.className=who==='me'?'ai-me':'ai-it';lines.set(key,l);order.push(l);out.append(l.el);}
      l.text=add?l.text+text:text||l.text;l.el.innerHTML=l.text?`<p>${C.esc(l.text)}</p>`:'';l.el.scrollIntoView({block:'nearest'});
    };
    const scene=()=>mode==='interview'?X.company():mode==='report'?X.company(true):mode==='drill'?{zh:'',context:X.drill(C,X.weak(C,6),X.recent(C,3))}:{zh:'',context:''};
    const quiet=()=>{mute.setAttribute('aria-pressed','false');mute.textContent='静音';};
    const lead=t=>{const p=document.createElement('p');p.className='ai-lead';p.textContent=T(t);out.append(p);};
    let off=null,pick=null,lost=0;
    async function finished(code){
      live=null;off?.();go.textContent='再来一次';mute.hidden=true;quiet();status.textContent=code&&code!=='stopped'?AI.say({code}):'';
      const said=order.filter(l=>l.text),mine=said.filter(l=>l.who==='me');
      const item=id(),note={mode,spoken:SPOKEN[tongue()],scenario:pick.context,transcript:said.map(({who,text})=>({who,text}))},name=T(MODES[mode][0]+(pick.zh?' · '+pick.zh:''));
      // Saved before the feedback is asked for, also when the page is left, so half an hour of practice cannot be lost.
      const saved=mine.length?save(item,'oral',name,note):null;
      if(!body.isConnected)return;
      if(mode==='interview'&&mine.length)lead('这家公司的弱点：'+pick.weak.join('；')+'。');
      const fb=$('#ai-feedback');
      if(!mine.length){if(lost)fb.innerHTML='<p class="ai-fault">没有听清你说的话，所以没有点评。请靠近麦克风再试。</p>';return;}
      fb.innerHTML=`<p class="ai-wait">正在整理点评。${lost?`有 ${lost} 句没有听清，不在点评里。`:''}</p>`;
      await saved;
      feedback(C,fb,item,name,note);
    }
    go.onclick=()=>{
      if(live){live.end();return;}
      lines=new Map();order=[];lost=0;out.replaceChildren();$('#ai-feedback').replaceChildren();quiet();
      pick=scene();status.textContent='连接中';go.textContent='取消';
      if(mode==='interview')lead('对象：'+pick.zh+'。先问范围和责任，再问证据。');
      if(mode==='report')lead('公司：'+pick.zh+'。选一个发现来汇报：'+pick.weak.join('；')+'。');
      const call=StudyTalk.converse({mode,lang:tongue(),voice:prefs.voice,context:pick.context},e=>{
        if(e.type==='ready'){go.textContent='结束，看点评';mute.hidden=false;status.textContent='AI 准备说话';}
        else if(e.type==='sound')status.textContent='AI 在说话，可以随时插话';
        else if(e.type==='silent')status.textContent=call.muted?'已静音，AI 听不到你':'轮到你';
        else if(e.type==='quiet')status.textContent='在听';
        else if(e.type==='asleep')status.textContent='声音被打断了，按一下画面继续';
        else if(e.type==='tutor')line('it',e.id,e.text,true);
        else if(e.type==='learner'){if(e.lost)lost++;line('me',e.id,e.text,false);}
        else if(e.type==='end'||e.type==='error')finished(e.error);
      });
      live=call;off=uses(()=>call.end());
    };
    mute.onclick=()=>{if(!live)return;const m=live.mute(!live.muted);mute.setAttribute('aria-pressed',m);mute.textContent=m?'已静音':'静音';};
  }
  /** Asks for feedback on a saved conversation. A failure leaves a button to ask again. */
  async function feedback(C,el,item,title,note){
    const stop=new AbortController(),done=uses(()=>stop.abort());
    if(!el.querySelector('.ai-wait'))el.innerHTML='<p class="ai-wait">正在整理点评。</p>';
    try{
      const {data}=await AI.job('/v1/make',{id:item+'-feedback',kind:'oral',lang:chinese(),title,note,
        context:{type:{drill:'an oral drill',interview:'an audit interview',report:'a report to head office',free:'an open conversation'}[note.mode],spoken_in:note.spoken,scenario:note.scenario,transcript:note.transcript.map(l=>(l.who==='me'?'Learner: ':'Tutor: ')+l.text).join('\n')}},undefined,stop.signal).then(async x=>{
          // One record for one conversation.
          await save(item,'oral',title,{...note,result:x.data});AI.records.del(x.id).catch(()=>{});return x;});
      el.innerHTML=spoken(C,data);
    }catch(x){
      if(x.code==='stopped')return;
      el.innerHTML=`<p class="ai-fault">${C.esc(AI.say(x))}</p><p class="faint">对话已经存在「记录」，可以稍后再要点评。</p><button type="button" class="btn sm">再试一次</button>`;
      el.querySelector('button').onclick=()=>feedback(C,el,item,title,note);
    }finally{done();}
  }
  function spoken(C,r){
    const part=(name,rows)=>rows.length?`<h3>${name}</h3><ul class="ai-points" data-script="fixed">${rows.join('')}</ul>`:'';
    return `<div class="ai-result">${part('做得好',r.good.map(x=>`<li><p>${C.esc(x)}</p></li>`))}
      ${part('可以说得更好',r.fix.map(x=>`<li><p>${C.esc(x.said)}</p><p><b>${C.esc(x.better)}</b></p><p>${C.esc(x.why)}</p></li>`))}
      ${part('有没有问到、讲清楚',(r.points||[]).map(x=>`<li class="${x.found?'':'bad'}"><b>${x.found?'✓ ':''}${C.esc(x.point)}</b><p>${C.esc(x.note)}</p></li>`))}
      ${part('知识上的错误',r.facts.map(x=>`<li class="bad"><p>${C.esc(x)}</p></li>`))}<h3>下次先练</h3><p data-script="fixed">${C.esc(r.next)}</p></div>`;
  }

  async function listenPage(C,el,params){
    const t=C.TOPIC_MAP[params.get('topic')]||C.TOPIC_MAP[X.recent(C,1)[0]],on=AI.on();
    const body=on?shell(C,el,'listen',`<p class="ai-lead">把一节精讲变成五六分钟的声音课，通勤时听。做好后存在这台装置，没有网络也能听。</p>
      <div class="ai-bar"><label class="field">哪一节<select id="ai-topic">${topicOptions(C,t.id)}</select></label>${tongueField()}${voiceField()}</div>
      <div class="row"><button class="btn primary" id="ai-produce">制作 ${t.id} 的声音课</button><span class="ai-status" role="status"></span></div><p class="faint" id="ai-wait-note" hidden>写讲稿和录音可能要几分钟。${patience()}</p>
      <div id="ai-player"></div><div id="ai-episodes"></div>`):(el.innerHTML='<div class="ai-page"><h1>声音课</h1><p class="muted">登录已到期。已经做好的声音课仍然可以听。<a href="#/ai">重新登录</a></p><div id="ai-player"></div><div id="ai-episodes"></div></div>',el.firstElementChild);
    const $=s=>body.querySelector(s);
    const list=async()=>{
      let all=[],bad='';
      try{all=await StudyTalk.episodes();}catch(e){bad=AI.say(e);}
      if(!body.isConnected)return;
      $('#ai-episodes').innerHTML=bad?`<p class="ai-fault">${C.esc(bad)}</p>`:all.length?`<h2>已经做好的</h2><ul class="ai-list">${all.map((x,i)=>`<li><button type="button" data-play="${i}"><b data-script="fixed">${C.esc(x.title)}</b><small>${C.esc(x.topic)} · ${C.fmtTime(Math.round(x.length))} · ${SPOKEN[x.lang]||''}</small></button><button type="button" class="btn sm ghost" data-drop="${i}">删除</button></li>`).join('')}</ul>`:'';
      body.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{player(C,$('#ai-player'),all[+b.dataset.play],true);$('#ai-player').scrollIntoView({block:'nearest'});});
      body.querySelectorAll('[data-drop]').forEach(b=>b.onclick=async()=>{if(b.dataset.sure){await AI.audio.del(all[+b.dataset.drop].id).catch(()=>{});list();}else{b.dataset.sure=1;b.textContent='确定删除';b.classList.add('danger');}});
    };
    if(on){
      bindPrefs(body);
      const go=$('#ai-produce'),status=$('.ai-status'),note=$('#ai-wait-note');
      $('#ai-topic').onchange=e=>C.go('#/ai/listen?topic='+e.target.value);
      go.onclick=async()=>{
        const lang=tongue(),voice=prefs.voice;
        note.hidden=false;
        const fine=await run(C,{button:go,status,label:'制作 '+t.id+' 的声音课',kept:false},async signal=>{
          const old=StudyTalk.partial(t.id,lang,voice);
          status.textContent=old?'接着录':'正在写讲稿';
          const data=old||(await AI.job('/v1/make',{kind:'script',lang,title:t.id,context:X.lesson(C,t.id)},undefined,signal)).data;
          const made=await StudyTalk.produce({topic:t.id,title:data.title,parts:data.parts,lang,voice},(n,of)=>{status.textContent=`正在录音 ${n} / ${of}`;},signal);
          player(C,$('#ai-player'),made,false);list();
          if(!made.kept)C.toast(AI.say({code:'storage'}));
        });
        if(!fine&&StudyTalk.partial(t.id,lang,voice)&&go.isConnected)go.textContent='接着做，已录好的不用重录';
        if(note.isConnected)note.hidden=true;
      };
    }
    list();
  }
  function player(C,el,x,start){
    const url=URL.createObjectURL(new Blob([x.sound],{type:'audio/mpeg'}));blobs.push(url);
    el.innerHTML=`<div class="ai-player"><h2 data-script="fixed">${C.esc(x.title)}</h2>${x.kept===false?'<p class="ai-fault">这台装置存不下，离开这一页就会消失。</p>':''}<audio controls preload="metadata" src="${url}"></audio>
      <div class="ai-bar"><label class="field">速度<select>${[0.8,1,1.2,1.4].map(n=>`<option ${n===1?'selected':''}>${n}</option>`).join('')}</select></label></div>
      <ol class="ai-script" data-script="fixed">${x.parts.map((p,i)=>`<li><button type="button" data-at="${i}">${C.esc(p)}</button></li>`).join('')}</ol></div>`;
    const a=el.querySelector('audio'),rows=[...el.querySelectorAll('[data-at]')];
    el.querySelector('select').onchange=e=>{a.playbackRate=+e.target.value;};
    rows.forEach(b=>b.onclick=()=>{a.currentTime=x.marks[+b.dataset.at]+0.02;a.play();});
    a.ontimeupdate=()=>{const n=x.marks.filter(m=>m<=a.currentTime).length-1;rows.forEach((b,i)=>b.classList.toggle('on',i===n));};
    if('mediaSession' in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:x.title,artist:'CISA 备考通',album:x.topic,artwork:[{src:'./icon-512.png',sizes:'512x512',type:'image/png'}]});
    if(start)a.play().catch(()=>{});
  }

  const TASK={lesson:['读精讲',t=>'#/learn/'+t],practice:['练 7 题',t=>StudyPathView.lesson(t)],review:['复习到期题',()=>'#/review'],teach:['讲给 AI 听',t=>'#/ai/teach?topic='+t],quiz:['AI 新题',()=>'#/ai/quiz'],voice:['口试',()=>'#/ai/voice'],
    sprint:['限时短测',()=>'#/practice?mode=mock&paper=sprint'],paper:['整卷',()=>'#/practice?mode=mock'],rest:['休息',()=>'']};
  const NEEDS=['lesson','practice','teach'];
  function plan(C,r){
    return `<div class="ai-result"><p class="ai-lead" data-script="fixed">${C.esc(r.verdict)}</p>${signed(r)}
      <h3>原因</h3><ul class="ai-points">${r.causes.map(c=>`<li data-script="fixed"><b>${C.esc(c.title)}</b><p>${C.esc(c.evidence)}</p><p>${C.esc(c.fix)}</p>${c.topics.filter(t=>C.TOPIC_MAP[t]).map(t=>`<a href="#/learn/${t}">${t}</a>`).join(' ')}</li>`).join('')}</ul>
      <h3>接下来七天</h3><ol class="ai-week">${r.week.slice(0,7).map(d=>`<li><b>第 ${+d.day||''} 天</b><ul>${d.tasks.filter(x=>TASK[x.type]&&(!NEEDS.includes(x.type)||C.TOPIC_MAP[x.topic])).map(x=>{const [n,to]=TASK[x.type],link=to(x.topic);
        return `<li>${link?`<a href="${link}">${n}${NEEDS.includes(x.type)?' '+x.topic:''}</a>`:n}<small data-script="fixed">${C.esc(x.why)}</small></li>`;}).join('')}</ul></li>`).join('')}</ol>
      <p class="faint" data-script="fixed">${C.esc(r.caution)}</p></div>`;
  }
  /** What the latest explanations, AI questions and spoken drills showed. */
  async function withTutor(C){
    const items=await AI.records.list(),pick=items.filter(x=>['grade','quiz','oral','case'].includes(x.type)).slice(0,8);
    const all=await Promise.all(pick.map(x=>AI.records.get(x.id).catch(()=>null)));
    return all.filter(Boolean).map(({type,at,data:d})=>{
      const date=StudyProgress.day(at),t=C.TOPIC_MAP[d.topic];
      if(type==='grade'&&t)return {type:'explained from memory',date,topic:d.topic,covered:d.result.covered.length+' of '+t.lesson.keyPoints.length,missed:d.result.missing.map(m=>t.lesson.keyPoints[m.point-1]?.zh),misunderstood:d.result.wrong.map(w=>w.fix)};
      if(type==='quiz')return {type:'AI questions',date,right:d.questions.filter((q,i)=>d.answers[i]===q.key).length+' of '+d.answers.length+' answered',wrong_decisions:d.questions.filter((q,i)=>d.answers[i]!==undefined&&d.answers[i]!==q.key).map(q=>C.DECISIONS[q.target]?.topic+' '+C.DECISIONS[q.target]?.label)};
      if(type==='case')return d.result?{type:'written audit case',date,found:d.result.found.length+' of '+d.case.issues.length,missed:d.result.missed.map(m=>d.case.issues[m.issue-1]).map(i=>i.topic+' '+i.title)}:null;
      return type==='oral'?{type:'spoken practice',date,...(d.result&&{facts_to_correct:d.result.facts,not_uncovered_or_unclear:(d.result.points||[]).filter(p=>!p.found).map(p=>p.point),next:d.result.next})}:null;
    }).filter(Boolean);
  }
  async function coachPage(C,el){
    const body=shell(C,el,'coach',`<p class="ai-lead">AI 读你的做题记录，找出错误背后的原因，再排七天的做法。每星期做一次就够。只会送出成绩和考点，不含姓名和笔记。</p>
      <div class="ai-bar">${langField()}</div><div class="row"><button class="btn primary" id="ai-diagnose">分析我的记录</button><span class="ai-status" role="status"></span></div><div id="ai-plan"></div>`);
    bindPrefs(body);
    const go=body.querySelector('#ai-diagnose'),status=body.querySelector('.ai-status'),out=body.querySelector('#ai-plan');
    go.onclick=async()=>{
      const record=X.record(C);
      if(!record.topics.length){C.toast('先做一组题，再来分析。');return;}
      await run(C,{button:go,status,label:'分析我的记录'},async signal=>{
        status.textContent='正在细读记录，可能要几分钟。'+patience();
        record.with_the_tutor=await withTutor(C).catch(()=>[]);
        const {data}=await AI.job('/v1/make',{kind:'coach',lang:prefs.lang,title:T('诊断 '+C.todayStr()),context:record},e=>{if(e.type==='again')status.textContent='正在重新连线。';if(e.step==='review')status.textContent='Claude 正在核对这份诊断。';},signal);
        out.innerHTML=plan(C,data);
      });
    };
    try{
      const last=(await AI.records.list()).find(x=>x.type==='coach');
      if(last&&!out.firstChild&&body.isConnected){const d=await AI.records.get(last.id);if(!out.firstChild)out.innerHTML=`<p class="faint">${C.esc(last.title)}</p>`+plan(C,d.data.result);}
    }catch{}
  }

  const KIND={case:'案例',chat:'对话',grade:'讲解',quiz:'AI 新题',coach:'诊断',oral:'对练'};
  async function historyPage(C,el,params){
    const body=shell(C,el,'history','<p class="ai-wait">载入中</p>'),one=params.get('id');
    try{
      if(one){
        const x=await AI.records.get(one),d=x.data;
        if(!body.isConnected)return;
        body.innerHTML=`<div class="line-title"><h2 data-script="fixed">${C.esc(x.title)}</h2><button class="btn sm ghost danger" id="ai-drop">删除</button></div><div id="ai-one"></div>`;
        const box=body.querySelector('#ai-one');
        body.querySelector('#ai-drop').onclick=async()=>{try{await AI.records.del(one);C.go('#/ai/history');}catch(e){C.toast(AI.say(e));}};
        if(x.type==='chat')chat(C,box,{...d,title:x.title,item:x.id});
        else if(x.type==='grade'&&C.TOPIC_MAP[d.topic]){const t=C.TOPIC_MAP[d.topic];box.innerHTML=`<p data-script="fixed">${C.esc(d.answer)}</p>`+graded(C,t,d.result);followUp(C,box,t,d.answer,d.result);}
        else if(x.type==='quiz')runQuiz(C,box,{...d,item:x.id},true);
        else if(x.type==='coach')box.innerHTML=plan(C,d.result);
        else if(x.type==='case')openCase(C,box,x.id,d);
        else if(x.type==='oral')box.innerHTML=`<div class="ai-talk" data-script="fixed">${d.transcript.map(l=>`<div class="ai-${l.who==='me'?'me':'it'}"><p>${C.esc(l.text)}</p></div>`).join('')}</div><div id="ai-feedback"></div>`;
        if(x.type==='oral'){const fb=box.querySelector('#ai-feedback');
          if(d.result)fb.innerHTML=spoken(C,d.result);else{fb.innerHTML='<button type="button" class="btn">请 AI 点评</button>';fb.firstChild.onclick=()=>feedback(C,fb,one,x.title,d);}}
        return;
      }
      const items=await AI.records.list();
      if(!body.isConnected)return;
      body.innerHTML=items.length?`<ul class="ai-list">${items.map(x=>`<li><a href="#/ai/history?id=${encodeURIComponent(x.id)}"><b data-script="fixed">${C.esc(x.title)}</b><small>${KIND[x.type]||''} · ${new Date(x.at).toLocaleDateString('zh-CN',{month:'long',day:'numeric'})}</small></a></li>`).join('')}</ul>`:'<p class="muted">还没有记录。提问、讲解、出题和诊断都会存在这台装置，其他装置看不到。</p>';
    }catch(e){if(body.isConnected)body.innerHTML=`<p class="ai-fault">${C.esc(AI.say(e))}</p>`;}
  }

  // ---------- The account ----------
  const NOTICE='<p class="faint">OpenAI 只支持部分国家和地区，香港不在名单上。在名单以外使用，账户有可能被停用。<a href="https://help.openai.com/zh-hant/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories" target="_blank" rel="noopener">查看支持名单</a></p>';
  const secret=(id,label,more='')=>`<label class="field">${label}<input type="password" id="${id}" autocomplete="off" autocapitalize="none" spellcheck="false" required ${more}></label>`;
  // The passkey made in step one of a registration, until step two has used it.
  let made=null;
  /** Registration, also used to change the password. `done` runs once the new login works. */
  function registration(C,el,done){
    const L=AI.lock;
    if(!L.fits()){el.innerHTML='<p class="ai-fault">这个浏览器不能使用 passkey。请用新版的 Safari、Chrome 或 Edge。</p>';return;}
    el.innerHTML=made?`<form class="ai-login">${made.moves?'<p>passkey 已经建立。再确认一次，就完成。</p>':'<p class="ai-fault">这个 passkey 只能留在这台装置，不能带到 iPhone。</p><p>想两边共用一个账户，请先在 iPhone 注册，再用登录码登录这台。只在这台用，才继续。</p>'}<button class="btn primary">用 passkey 确认</button><p class="ai-fault" role="alert"></p><p><button type="button" class="btn sm ghost" data-back>重新开始</button></p></form>`:
      `<form class="ai-login">${secret('ai-pass',`自定密码（至少 ${L.SHORTEST} 个字符）`,`minlength="${L.SHORTEST}"`)}${secret('ai-again','再输入一次')}<button class="btn primary">建立 passkey</button><p class="ai-fault" role="alert"></p>
        ${L.mobile()?'':'<p class="faint">也会用 iPhone 的话，请先在 iPhone 注册，再回到这里用登录码登录。</p>'}<p class="faint">忘记密码就打不开，没有人可以代你找回。不要让手机或浏览器记住它，否则知道手机解锁码的人，会同时有 passkey 和密码。</p></form>`;
    const form=el.querySelector('form'),go=form.querySelector('.primary'),fault=form.querySelector('.ai-fault'),label=go.textContent;
    const back=form.querySelector('[data-back]');
    if(back)back.onclick=()=>{made=null;registration(C,el,done);};
    form.onsubmit=async e=>{
      e.preventDefault();fault.textContent='';
      const pass=form.querySelector('#ai-pass')?.value;
      if(!made&&pass!==form.querySelector('#ai-again').value){fault.textContent='两次输入的密码不同。';return;}
      // No waiting before these calls: Safari shows its sheet only for the tap itself.
      const work=made?L.finish(made):L.make(pass);
      busy(go,true,'请用 passkey 确认');
      try{
        const x=await work;
        if(made){made=null;await done();}else{made=x;registration(C,el,done);}
      }catch(x){if(fault.isConnected){fault.textContent=AI.say(x);busy(go,false,label);}}
    };
  }
  // The login form stands in place of the page that was asked for, so that page is still in the address.
  const arrive=C=>{drawn='';};
  function lockPage(C,el,page){
    if(!AI.possible){el.innerHTML='<div class="ai-page"><h1>AI 导师</h1><p class="muted">这个版本或浏览器不能使用。请用 Safari、Chrome 或 Edge 打开网站版。</p></div>';return;}
    const L=AI.lock,state=L.state(),frame=(lead,html)=>{el.innerHTML=`<div class="ai-page ai-lock fade-in"><h1>AI 导师</h1><p class="muted">${lead}</p>${html}</div>`;return s=>el.querySelector(s);};
    if(state==='open')return keyPage(C,el);
    if(page==='code'){
      const $=frame('用在另一台装置注册好的账户。登录码只在第一次需要。',`<form class="ai-login"><label class="field">登录码<textarea id="ai-code" rows="4" autocomplete="off" autocapitalize="none" spellcheck="false" required placeholder="CISA-AI-1.…"></textarea></label>
        ${secret('ai-pass','同一个密码')}<button class="btn primary">用 passkey 登录</button><p class="ai-fault" role="alert"></p></form>
        <p class="faint">在原来的装置：AI 导师 → 账户与用量 → 加到另一台装置。</p><p><a href="#/ai">返回</a></p>`);
      return signIn($,()=>AI.join($('#ai-code').value,$('#ai-pass').value),x=>{C.toast(x==='synced'?'已登录，学习进度也已接上同步。':x==='sync_failed'?'已登录。进度同步没有接上，请到设定里看看。':'已登录。');arrive(C);});
    }
    if(state==='new'&&page!=='new'){
      frame('私人功能，只有站主能用。要密码和 passkey 两样，才打得开。',`<div class="row"><a class="btn primary" href="#/ai/new">注册</a><a class="btn" href="#/ai/code">用登录码登录</a></div>
        <p class="faint">第一次用选「注册」，只做一次。已经在另一台装置注册过，选「用登录码登录」，不用再贴密钥。</p>`);
      return;
    }
    if(state==='new'){
      const $=frame('第 1 步，共 2 步：定一个密码，再建立 passkey。','<div id="ai-reg"></div><p><a href="#/ai">返回</a></p>');
      registration(C,$('#ai-reg'),async()=>{C.toast('账户已建立。');drawn='';C.go('#/ai');});
      return;
    }
    const $=frame('已上锁。要密码和 passkey 两样，才打得开。',`<form class="ai-login">${secret('ai-pass','密码')}<button class="btn primary">用 passkey 登录</button><p class="ai-fault" role="alert"></p></form>
      <p><a href="#/ai/code">有新的登录码</a></p><details><summary>忘记密码</summary><p>密码不能找回。如果另一台装置还在登录状态，在那里更改密码，再用新的登录码登录这台。没有的话，只能删除账户，重新注册并贴上密钥。学习进度和 AI 记录不受影响。</p><button type="button" class="btn sm danger" id="ai-drop-account">从这台装置删除账户</button></details><div id="ai-episodes"></div>`);
    StudyTalk.episodes().then(x=>{const d=$('#ai-episodes');if(d&&x.length)d.innerHTML='<p><a href="#/ai/listen">听已经做好的声音课</a></p>';},()=>{});
    twice($('#ai-drop-account'),'确定删除账户',()=>{L.drop();drawn='';C.rerender();});
    signIn($,()=>L.open($('#ai-pass').value),()=>{C.toast('已登录。');arrive(C);});
  }
  function signIn($,open,done){
    const go=$('.primary'),fault=$('.ai-fault'),label=go.textContent;
    $('form').onsubmit=async e=>{
      e.preventDefault();fault.textContent='';
      const work=open();
      busy(go,true,'请用 passkey 确认');
      try{done(await work);}catch(x){if(fault.isConnected){fault.textContent=AI.say(x);busy(go,false,label);}}
    };
  }
  // A second tap in place of a question.
  const twice=(b,text,work)=>{if(b)b.onclick=()=>{if(b.dataset.sure)return work();b.dataset.sure=1;b.textContent=text;setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent=b.dataset.t;}},5000);};if(b)b.dataset.t=b.textContent;};
  const HOUSES={
    openai:{name:'OpenAI',hint:'sk-…',connect:(k,s)=>AI.connect(k,s),how:'<li>到 OpenAI <a href="https://platform.openai.com/settings/organization/billing/overview" target="_blank" rel="noopener">充值</a>。ChatGPT 月费不包括这个。</li><li>开一个项目，在 Limits 设每月上限，并打开 Enforce a hard limit。</li><li>在这个项目<a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">建立密钥</a>，Permissions 选 All，复制后贴在上面。</li>',notice:NOTICE},
    claude:{name:'Claude',hint:'sk-ant-…',connect:(k,s)=>AI.connectClaude(k,s),how:'<li>到 Claude Console 查看<a href="https://platform.claude.com/settings/billing" target="_blank" rel="noopener">余额</a>。Claude 的月费订阅不包括这个。</li><li>在 Limits 设每月上限。</li><li><a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">建立密钥</a>，复制后贴在上面。</li>',
      notice:'<p class="faint">Claude API 只支持部分国家和地区，香港不在名单上。在名单以外使用，账户有可能被停用。<a href="https://platform.claude.com/docs/en/api/supported-regions" target="_blank" rel="noopener">查看支持名单</a></p>'}
  };
  function keyForm(C,el,done,house='openai'){
    const h=HOUSES[house];
    el.innerHTML=`<form class="ai-login">${secret('ai-key',h.name+' 密钥',`placeholder="${h.hint}"`)}<button class="btn primary">检查并保存</button><p class="ai-fault" role="alert"></p></form>
      <ol class="faint">${h.how}</ol>${h.notice}`;
    const form=el.querySelector('form'),go=form.querySelector('.primary'),fault=form.querySelector('.ai-fault'),box=form.querySelector('#ai-key');
    form.onsubmit=async e=>{
      e.preventDefault();fault.textContent='';
      const stop=new AbortController(),off=uses(()=>stop.abort());
      busy(go,true,`正在向 ${h.name} 查证`);
      try{await h.connect(box.value,stop.signal);box.value='';off();await done();}
      catch(x){off();if(fault.isConnected){fault.textContent=AI.say(x);busy(go,false,'检查并保存');}}
    };
  }
  /** Signed in, but the account holds no key yet. */
  function keyPage(C,el){
    el.innerHTML='<div class="ai-page ai-lock fade-in"><h1>AI 导师</h1><p class="muted">第 2 步，共 2 步：贴上你自己的 OpenAI 密钥。只贴这一次，加密后存在你的账户里。</p><div id="ai-keybox"></div><p><button type="button" class="btn sm ghost" id="ai-shut">上锁</button></p></div>';
    keyForm(C,el.querySelector('#ai-keybox'),()=>{C.toast('密钥可以用，已加密保存。');drawn='';C.go('#/ai/safety');});
    el.querySelector('#ai-shut').onclick=()=>AI.lock.shut();
  }
  async function safetyPage(C,el){
    const body=shell(C,el,'safety','<p class="ai-wait">载入中</p>'),L=AI.lock,about=(await AI.records.get('profile').catch(()=>null))?.data?.text||'';
    if(!body.isConnected||!AI.on())return;
    const usd=n=>'US$'+n.toFixed(2),s=AI.spend.totals(),info=L.info(),moves=info.moves;
    body.innerHTML=`<section class="card"><h2>加到另一台装置</h2>
        ${moves?`<p class="muted">在这里复制登录码，到另一台装置贴上，再用同一个密码和 passkey 登录。只做一次，不用再贴密钥。</p><button class="btn" id="ai-share">复制登录码</button><p class="note" id="ai-shared" role="status"></p>
        <details><summary>在另一台装置怎样做</summary><ol><li>打开 CISA 备考通。用主屏幕图标的话，就由图标打开。</li><li>右上角设定 → AI 导师 → 用登录码登录。</li><li>贴上登录码，输入同一个密码，按「用 passkey 登录」。</li><li>iPhone 要登入同一个 Apple 账户，并开启 iCloud 密码同步。Windows 请选「iPhone、iPad 或 Android 装置」，再用手机扫描。</li></ol></details>`:
        '<p class="muted">这个账户的 passkey 只留在这台装置，登录码在别处打不开。想在 iPhone 和电脑共用，请先在 iPhone 注册，再到这里删除账户，改用 iPhone 的登录码。</p>'}</section>
      <section class="card"><h2>第二位老师：Claude</h2>${AI.hasClaude()?`<p>已接上 Claude Opus 5.6，思考强度 max。它会复核新题、讲解和诊断，写案例，也可以在提问时回答或给第二意见。</p><div class="row"><button class="btn sm" id="ai-claude">更换 Claude 密钥</button><button class="btn sm ghost danger" id="ai-claude-off">移除</button></div>`:
        '<p class="muted">GPT 和 Claude 由两家公司制作，犯同样错误的机会较小。加入后，两位老师会互相核对，并开放「案例」。</p><button class="btn" id="ai-claude">加入 Claude</button>'}
        <p class="faint">Claude 回答期间请保持画面开着。锁屏会中断，回来后要重新回答，已经用掉的部分照样收费。</p></section>
      <section class="card"><h2>用量</h2><p>今天 <b>${usd(s.today)}</b> · 本月 <b>${usd(s.month)}</b></p><p class="faint">只计这台装置，按 OpenAI 和 Anthropic 的公开价估算。每天到 ${usd(s.dayLimit)}、每月到 ${usd(s.monthLimit)} 会自动停止。真正的上限请在两家公司的网站设定。</p>
        <div class="row"><button class="btn sm" id="ai-check">检查全部模型</button></div><div id="ai-checked" role="status"></div></section>
      <section class="card"><h2>关于我</h2><p class="muted">写下背景，AI 会用来挑例子和深浅。存在这台装置，提问时送给回答你的老师。不要写姓名、证件号或公司机密。</p>
        <textarea id="ai-about" rows="3" maxlength="1500" aria-label="关于我" placeholder="例如：做内部审计，技术基础不多，想用零售业的例子。">${C.esc(about)}</textarea><button class="btn sm" id="ai-about-save">保存</button></section>
      <section class="card"><h2>账户</h2><p>密码和 passkey 一起加密，少一样都打不开。这个账户只属于 CISA 备考通。</p>
        <label class="field">多久没有操作就上锁<select id="ai-minutes">${L.MINUTES.map(n=>`<option value="${n}" ${n===info.minutes?'selected':''}>${n<60?n+' 分钟':n/60+' 小时'}</option>`).join('')}</select></label>
        <div class="row"><button class="btn sm" id="ai-shut">现在上锁</button><button class="btn sm" id="ai-pass-new">更改密码</button><button class="btn sm" id="ai-key-new">更换 OpenAI 密钥</button><button class="btn sm ghost danger" id="ai-drop-account">从这台装置删除账户</button></div>
        <p class="faint">更改密码或密钥后，其他装置仍用旧的。要一起更新，就在那里先上锁，再按「有新的登录码」。</p></section>
      <section class="card"><h2>要知道的事</h2><ul class="ai-points"><li>AI 对话和讲解记录存在这台装置，不会同步。学习进度可以另外用 GitHub 同步。</li>
        <li>内容会送到 OpenAI。OpenAI 说明不会用来训练模型，但可能保留最多 30 天以防滥用。加入 Claude 后，相关内容也会送到 Anthropic，Claude Opus 5.6 规定保留 30 天。不要送出公司机密。</li><li>遗失装置：立即到 OpenAI 和 Claude Console 删除密钥，再在其他装置更换。</li><li>同一个网址下的其他学习网站，和这里共用浏览器的储存空间。登录期间，它们如果被人改动，有可能读到密钥。所以请在两家公司都设每月上限。</li></ul></section>`;
    const $=x=>body.querySelector(x),tell=e=>C.toast(AI.say(e));
    if(moves){
      // Made ready before the tap, because Safari lets a page copy only at once.
      let ready=null,bad=null;
      AI.loginCode().then(x=>{ready=x;},e=>{bad=e;});
      $('#ai-share').onclick=async()=>{
        const b=$('#ai-share'),note=$('#ai-shared');
        if(!ready){note.textContent=bad?AI.say(bad):'正在准备，请再按一次。';return;}
        const ok=await (navigator.clipboard?.writeText(ready.code)||Promise.reject()).then(()=>true,()=>false);
        note.innerHTML=`${ok?'已复制。':'请长按下面的文字，全选后复制。'}${ready.sync?'学习进度的同步也一起带过去。':''}登录后请删除传送用的那条讯息。<textarea readonly rows="3" aria-label="登录码" data-script="fixed"></textarea>`;
        note.querySelector('textarea').value=ready.code;b.textContent='再复制一次';
      };
    }
    $('#ai-about-save').onclick=async()=>{try{await AI.records.set('profile','profile','',{text:$('#ai-about').value});C.toast('已保存。');}catch(e){tell(e);}};
    $('#ai-check').onclick=async()=>{
      const names={deep:'主力模型',schema:'结构化回答',search:'官方资料搜索',read:'朗读',listen:'听写',claude:'Claude 回答',claude_search:'Claude 官方资料搜索'},out=$('#ai-checked'),b=$('#ai-check'),stop=new AbortController(),off=uses(()=>stop.abort());
      b.disabled=true;out.textContent='检查中';
      try{
        const {results}=await AI.job('/v1/check',{},e=>{if(e.type==='step')out.textContent='正在检查'+(names[e.step]||'');},stop.signal);
        out.innerHTML=`<ul class="ai-points">${results.map(r=>`<li class="${r.ok?'':'bad'}"><b>${names[r.name]}</b><p>${r.ok?'正常':C.esc(AI.say({code:r.error}))} · <span data-script="fixed">${C.esc(r.model)}</span> · ${(r.ms/1000).toFixed(1)} 秒</p></li>`).join('')}</ul>`;
      }catch(e){out.textContent=e.code==='stopped'?'':AI.say(e);}
      off();b.disabled=false;
    };
    $('#ai-minutes').onchange=e=>{L.setMinutes(+e.target.value);C.toast('已保存。');};
    $('#ai-shut').onclick=()=>L.shut();
    const inside=(title,fill)=>{const root=C.openModal(`<h3>${title}</h3><div id="ai-inside"></div>`);fill(root.querySelector('#ai-inside'));};
    $('#ai-pass-new').onclick=()=>{made=null;inside('更改密码',x=>registration(C,x,()=>{C.closeModal();C.toast('已更改。旧的 passkey 可以在系统设定里删除。');safetyPage(C,el);}));};
    $('#ai-key-new').onclick=()=>inside('更换密钥',x=>keyForm(C,x,()=>{C.closeModal();C.toast('新密钥可以用，已加密保存。');safetyPage(C,el);}));
    twice($('#ai-drop-account'),'确定删除账户',()=>L.drop());
    $('#ai-claude').onclick=()=>inside(AI.hasClaude()?'更换 Claude 密钥':'加入 Claude',x=>keyForm(C,x,()=>{C.closeModal();C.toast('Claude 已接上，密钥已加密保存。其他装置要用新的登录码。');safetyPage(C,el);},'claude'));
    twice($('#ai-claude-off'),'确定移除',async()=>{try{await AI.removeClaude();C.toast('已移除。');safetyPage(C,el);}catch(e){tell(e);}});
  }

  let drawn='';
  function render(C,el,segs,params,redraw=false){
    // Another display language redraws the page. Running work and open conversations stay as they are:
    // the Chinese script is converted in place, and AI text has a language of its own.
    if(redraw&&drawn===location.hash&&el.querySelector('.ai-page')&&(stopping.size||el.querySelector('.ai-talk>*,.ai-result')))return;
    leave();drawn=location.hash;
    const page=segs[1]||'ask';
    if(!AI.on()&&!(page==='listen'&&AI.known()))return lockPage(C,el,page);
    if(page==='new'||page==='code'){C.replaceHash('#/ai');drawn=location.hash;}
    const pages={ask:askPage,teach:teachPage,quiz:quizPage,case:casePage,voice:voicePage,listen:listenPage,coach:coachPage,history:historyPage,safety:safetyPage};
    (pages[page]||askPage)(C,el,params);
  }
  function link(){
    const a=document.getElementById('ai-link');
    if(a)a.hidden=!AI.known();
  }
  // Only opening and locking change what a page may show. Anything else, such as a setting
  // made in another tab, must not disturb work that is running.
  let stood=AI.lock.state()+AI.on();
  AI.onChange(()=>{
    link();
    const now=AI.lock.state()+AI.on();
    if(now===stood)return;
    stood=now;
    if(!/^#\/ai/.test(location.hash))return;
    drawn='';CISA.rerender();
  });
  return {render,leave,link,why,debrief,lessonLinks,md};
})();
