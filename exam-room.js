// Untimed setup and local, timed test controls. There is no answer key,
// topic, difficulty or reading link in the live question workspace.
window.ExamRoom=(()=>{
  'use strict';
  const zh={cn:'简体中文',hk:'繁體中文',outline:'繁體 · 考綱用詞'};
  const languages={zh:'中文',en:'English',bilingual:'中英对照'};
  const own=(map,x)=>Object.hasOwn(map,x);
  const $=id=>document.getElementById(id);
  function face(C,s=null){
    const prefs=C.state.settings,choice=prefs.examLang,follow=!choice||choice==='follow';
    const code=follow?prefs.lang:choice==='outline'?'zh':choice;
    const script=follow?StudyLanguage.script:choice==='outline'?'outline':prefs.examScript||StudyLanguage.script;
    return {face:own(languages,s?.face)?s.face:own(languages,s?.language)?s.language:code,
      script:own(zh,s?.script)?s.script:script};
  }
  function name(C,s=null){
    const f=face(C,s);
    return f.face==='en'?'English':f.face==='bilingual'?languages.bilingual:zh[f.script];
  }
  function dialog(C,s,redraw,tick){
    if(s&&!tick())return;
    const f=face(C,s);
    const root=C.openModal(`<div class="exam-language stack">
      <div class="line-title"><h2>${s?'本场题面':'模考语言'}</h2>
        ${s?`<b class="time-left" data-running-clock>${C.fmtTime(s.leftSec)}</b>`:''}</div>
      <p class="muted">${s?'倒数继续。切换后会标记为混合语言，语言短测不作单一语言比较。':'模考语言与平日练习分开保存。建议全卷选用报考语言，交卷后再对照另一种语言。'}</p>
      <div class="row">${Object.entries(languages).map(([k,l])=>`<button class="btn ${f.face===k?'primary':''}" data-language="${k}" aria-pressed="${f.face===k}">${l}</button>`).join('')}</div>
      <div class="row">${Object.entries(zh).map(([k,l])=>`<button class="btn ${f.script===k?'primary':''}" data-script="${k}" aria-pressed="${f.script===k}">${l}</button>`).join('')}</div>
      <p class="tiny" data-script="fixed">${StudyLanguage.text('例如，内部审计如何评价风险偏好？',f.script)}</p>
      ${f.script==='outline'?'<p class="tiny">部分词语按繁体考纲显示。本站中文题为独立编写，实际试卷用词可能不同。</p>':''}
      <div class="row between">${s?'':'<button class="btn ghost" id="exam-follow">跟随练习设置</button>'}
        <button class="btn primary" id="lang-close">完成</button></div>
    </div>`);
    function apply(lang,script,follow=false){
      if(s){
        if(!tick())return;
        if(lang!==f.face||lang!=='en'&&f.script!==script)s.language='mixed';
        s.face=lang;s.script=script;
      }else{
        Object.assign(C.state.settings,{examLang:follow?'follow':lang==='zh'&&script==='outline'?'outline':lang,examScript:script});
        C.touchSettings();C.saveState();
      }
      redraw();
      if(!s||C.hasActiveExam())dialog(C,s,redraw,tick);
    }
    root.querySelectorAll('button[data-language]').forEach(b=>b.onclick=()=>apply(b.dataset.language,f.script));
    root.querySelectorAll('button[data-script]').forEach(b=>b.onclick=()=>apply(f.face==='en'?'zh':f.face,b.dataset.script));
    if($('exam-follow'))$('exam-follow').onclick=()=>apply(C.state.settings.lang,StudyLanguage.script,true);
    $('lang-close').onclick=C.closeModal;
  }
  function blueprint(C,p,mode,paper,description){
    const allotment=Exam.quotas(p,paper.size);
    const rows=p.sections.map((sec,i)=>({
      sec,i,n:mode==='T'?sec.topicIds.length:allotment.find(v=>v.id===sec.id).n
    }));
    return `<div class="blueprint">
      <div class="line-title"><h2>${Exam.modeName[mode]}</h2><span class="mode-tag">${Exam.isPractice(mode)?'练习题库':mode==='T'?'独立诊断题':'独立模拟题'}</span></div>
      <p class="paper-note">${description}</p>
      <div class="blueprint-split">
        <div class="blueprint-facts">
          <div><b>${paper.size}</b> 单选题</div>
          <div><b>${Math.floor(paper.totalSec/60)}${paper.totalSec%60?`<small> 分 ${paper.totalSec%60} 秒</small>`:''}</b>${paper.totalSec%60?'总时长':' 分钟'}</div>
          <div><b>72<small> 秒</small></b>平均每题</div>
        </div>
        <div>
          <div class="exam-scale">${rows.map(({sec,n})=>`<span style="flex:${n}">${mode==='T'?sec.id:sec.weight+'%'}</span>`).join('')}</div>
          <div class="exam-legend">${rows.map(({sec,n})=>`<span>${sec.id} · ${n} 题</span>`).join('')}</div>
        </div>
      </div>
      <details class="blueprint-detail"><summary>${mode==='T'?'每个考点各 1 题':'按考纲权重取整'} · 模块明细</summary>
      <div class="allocation">${rows.map(({sec,n})=>`<span><b>${sec.id} · ${n} 题</b> ${C.esc(sec.titleZh)} <small>考纲 ${sec.weight}%</small></span>`).join('')}</div>
      </details>
    </div>`;
  }
  function notice(){
    return `<details class="paper-help">
      <summary>计时、覆核与快捷键</summary>
      <p>按开始才计时。模拟卷用独立题目，离开页面、休息或重开浏览器都不会暂停。时间到自动交卷。请在同一设备和浏览器完成。</p>
      <p>可跳题、改答、标记覆核。题号旁的「没把握」是本站学习记录；猜对仍计入卷面成绩，另外安排复习。答错不倒扣，漏答计错。</p>
      <p>电脑可用 A–D 或 1–4 作答，方向键换题，F 标记，G 打开答题卡，K 打开计算器，Esc 收起。双语辅助、草稿及排除选项供本站练习。</p>
      <p>试题与界面由本站独立编写。考场程序以
        <a href="https://www.theiia.org/globalassets/site/certifications/certification-candidate-handbook.pdf" target="_blank" rel="noopener noreferrer">IIA 考生手册 ↗</a>
        及 <a href="https://www.pearsonvue.com/us/en/iia.html" target="_blank" rel="noopener noreferrer">Pearson 说明 ↗</a> 为准。</p>
    </details>`;
  }

  function item(C,s,q){
    const i=s.idx,order=s.orders[i],lang=s.face,n=s.qids.length,selected=s.answers[i];
    const count=Object.keys(s.answers).length;
    const text=v=>C.inlineMd(StudyLanguage.text(v,s.script));
    const icon=StudyBoard.icon;
    const yes=s.flags[i],maybe=s.doubts[i];
    const after=s.flow&&s.flow.indexOf(i);
    const final=s.flow?after===s.flow.length-1:i===n-1;
    const mark=j=>`<button class="strike" data-cut="${j}" aria-label="排除选项 ${C.LETTERS[j]}" title="排除或恢复 ${C.LETTERS[j]}" aria-pressed="${!!(s.struck[i]&(1<<order[j]))}" ${selected===order[j]?'disabled':''}>
      <svg aria-hidden="true" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round"><path d="M3 10h14m-11 6 4-13 4 13"/></svg></button>`;
    return `<div class="quiz test-room">
      <div class="exam-bar">
        <div class="exam-id">${icon('exam',23)}<b>Part ${s.part} · ${Exam.modeName[s.mode]}</b></div>
        <div class="test-clock"><span class="timer" id="exam-timer" role="timer" aria-label="剩余时间">${C.fmtTime(s.leftSec)}</span>
          <small id="pace"></small></div>
        <div class="row">
          <button class="btn sm" id="m-grid">${C.IC.grid} 答题卡 <span>${count}/${n}</span></button>
          <button class="btn sm primary" id="m-submit">交卷</button>
        </div>
        <div class="exam-complete" aria-label="已作答 ${count} / ${n}"><i style="width:${100*count/n}%"></i></div>
      </div>
      <section class="card qcard" aria-label="第 ${i+1} 题">
        <div class="row between exam-tools">
          <b class="mono">${i+1} / ${n}</b>
          <div class="row">
            <button class="chip ${maybe?'on':''}" aria-pressed="${!!maybe}" id="m-doubt">${maybe?'已选没把握':'没把握'}</button>
            <button class="chip ${yes?'on':''}" aria-pressed="${!!yes}" id="m-flag">${C.IC.flag} ${yes?'已标记':'标记复核'}</button>
          </div>
        </div>
        ${s.flow?`<div class="review-mode">筛选复核 · ${after+1} / ${s.flow.length} <button id="m-all">返回整卷</button></div>`:''}
        ${lang!=='en'?`<div class="qstem" data-script="fixed" data-question-text>${text(q.stemZh)}</div>`:''}
        ${lang!=='zh'?`<div class="${lang==='en'?'qstem':'qstem-alt'}" lang="en">${C.inlineMd(q.stemEn)}</div>`:''}
        <div class="work-tools">
          ${PracticeCalculator.markup()}
          <details id="scratch"><summary>${icon('note',16)} 草稿</summary>
            <div class="scratch-area">
              <textarea id="m-paper" maxlength="6000" rows="4" spellcheck="false" aria-label="本场草稿" placeholder="计算步骤或要复核的题号">${C.esc(s.paperText||'')}</textarea>
              <div class="row between"><small>本机暂存 · 交卷或放弃后清除</small><button class="btn ghost sm" id="close-pad">收起</button></div>
            </div>
          </details>
          <span class="work-reminder">划去选项不等于作答</span>
        </div>
        <div class="opts" role="group" aria-label="选择一个最佳答案">${q.options.map((opt,j)=>`
          <div class="candidate ${s.struck[i]&(1<<order[j])?'ruled-out':''}">
            <button class="opt ${selected===order[j]?'sel':''}" data-mopt="${j}" aria-pressed="${selected===order[j]}">
              <span class="L">${C.LETTERS[j]}</span>
              <span class="ot">
                ${lang!=='en'?`<span data-script="fixed" data-question-text>${text(opt.zh)}</span>`:''}
                ${lang!=='zh'?`<span class="${lang==='en'?'':'en'}" lang="en">${C.inlineMd(opt.en)}</span>`:''}
              </span>
            </button>${mark(j)}
          </div>`).join('')}</div>
        <div class="quiz-foot">
          <button class="btn" id="m-prev" ${!(s.flow?after:i)?'disabled':''}>${C.IC.arrowL} 上一题</button>
          <button class="btn ghost sm" id="m-lang" aria-label="切换本场题面语言">${icon('globe',18)} ${lang==='bilingual'?'中 / EN':lang==='en'?'EN':'中文'}</button>
          <button class="btn primary" id="m-next">${final?'检查答题卡':'下一题'} ${C.IC.arrowR}</button>
        </div>
      </section>
      <div class="row between exam-caption">
        <span>Part ${s.part} · ${Exam.modeName[s.mode]} · ${s.warned?'未能暂存':'已在本机暂存'}</span>
        <button class="btn ghost sm" id="m-quit">放弃本场</button>
      </div>
    </div>`;
  }
  function scratch(s,save){
    const pad=$('scratch'),calc=$('keypad');
    pad.addEventListener('toggle',()=>{
      if(pad.open){
        if(calc)calc.open=false;
        if(!document.hidden){
          $('m-paper')?.focus({preventScroll:true});
          pad.querySelector('.scratch-area').scrollIntoView({block:'nearest'});
        }
      }
    });
    calc?.addEventListener('toggle',()=>{if(calc.open)pad.open=false;});
    pad.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&pad.open&&!e.isComposing){
        e.preventDefault();e.stopPropagation();
        $('close-pad').click();
      }
    });
    $('m-paper').oninput=e=>{s.paperText=e.target.value.slice(0,6000);save();};
    $('close-pad').onclick=()=>{pad.open=false;pad.querySelector('summary').focus({preventScroll:true});};
  }

  function navigator(C,s,go,submit,initial='all'){
    const all=s.qids.map((_,i)=>i);
    const rows={
      all:['全部',all],
      empty:['未答',all.filter(i=>s.answers[i]===undefined)],
      flag:['已标记',all.filter(i=>s.flags[i])],
      doubt:['没把握',all.filter(i=>s.doubts[i])]
    };
    const tip=i=>[s.answers[i]===undefined?'未答':'已答',s.flags[i]?'已标记':'',s.doubts[i]?'没把握':''].filter(Boolean).join(' · ');
    const root=C.openModal(`<div class="nav-dialog">
      <div class="line-title"><h2>答题卡</h2><b class="time-left" data-running-clock>${C.fmtTime(s.leftSec)}</b><button class="btn sm" id="nav-close">关闭</button></div>
      <p class="tiny">已答 ${all.length-rows.empty[1].length} / ${all.length} · 圆点代表已标记，问号代表没把握。</p>
      <div class="nav-filters" role="group" aria-label="筛选题号">${Object.entries(rows).map(([k,[name,ids]])=>
        `<button data-nav="${k}" class="chip">${name} ${ids.length}</button>`).join('')}</div>
      <div class="modal-scroll" tabindex="-1"><div class="navgrid"></div></div>
      <div class="row nav-steps">
        <button class="btn" id="review-list">逐题检查</button>
        ${rows.empty[1].length?'<button class="btn sm" id="next-empty">下一道未答</button>':''}
        ${rows.flag[1].length?'<button class="btn sm" id="next-flag">下一道标记</button>':''}
        <button class="btn primary" id="nav-sub">交卷</button>
      </div>
    </div>`,{wide:true});
    function jump(i,flow){
      s.flow=flow||null;
      go(i);
    }
    function filter(k){
      const [kind,ids]=rows[k];
      root.querySelectorAll('[data-nav]').forEach(b=>{
        b.classList.toggle('on',b.dataset.nav===k);
        b.setAttribute('aria-pressed',String(b.dataset.nav===k));
      });
      const grid=root.querySelector('.navgrid');
      grid.innerHTML=ids.length?ids.map(i=>`<button data-jump="${i}" aria-label="第 ${i+1} 题 · ${tip(i)}" title="${tip(i)}"
        class="${s.answers[i]!==undefined?'ans':''} ${i===s.idx?'cur':''} ${s.flags[i]?'flag':''} ${s.doubts[i]?'unsure':''}">${i+1}</button>`).join(''):
        `<p>没有「${kind}」题目。</p>`;
      const review=$('review-list');
      review.disabled=!ids.length;
      review.textContent=(k==='all'?'从头检查':'复核'+kind)+' · '+ids.length;
      review.onclick=()=>jump(ids[0],k==='all'?null:ids.slice());
      grid.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>jump(+b.dataset.jump));
      const scroll=root.querySelector('.modal-scroll');
      scroll.scrollTop=0;
      if(k==='all'&&s.idx>20)grid.querySelector('.cur')?.scrollIntoView({block:'nearest'});
    }
    root.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>filter(b.dataset.nav));
    filter(initial);
    for(const k of ['empty','flag']){
      const button=$('next-'+k),ids=rows[k][1];
      if(button)button.onclick=()=>jump(ids.find(i=>i>s.idx)??ids[0]);
    }
    $('nav-close').onclick=C.closeModal;
    $('nav-sub').onclick=submit;
  }
  function confirm(C,s,submit,review){
    const n=s.qids.length-Object.keys(s.answers).length;
    C.openModal(`<div class="submit-sheet">
      <div class="line-title"><h2>确认交卷？</h2><b class="time-left" data-running-clock>${C.fmtTime(s.leftSec)}</b></div>
      <p class="muted">Part ${s.part} · ${Exam.modeName[s.mode]} · 已答 ${s.qids.length-n} / ${s.qids.length}</p>
      <p>标记复核 ${Object.keys(s.flags).length} 题 · 没把握 ${Object.keys(s.doubts).length} 题</p>
      ${n?`<p class="warning">还有 <b>${n}</b> 题未答。答错不倒扣，漏答计错。</p>`:'<p>全部已答，提交后不能再改答案。</p>'}
      <div class="row"><button class="btn" id="sub-no">继续答题</button>
        <button class="btn" id="sub-review">${n?'检查未答题':'检查答题卡'}</button>
        <button class="btn primary" id="sub-yes">确认交卷</button></div>
    </div>`);
    $('sub-no').onclick=C.closeModal;
    $('sub-review').onclick=()=>review(n?'empty':'all');
    $('sub-yes').onclick=()=>{C.closeModal();submit();};
  }
  function init(C,s){
    Object.assign(s,face(C,s));
    if(!s.struck||typeof s.struck!=='object')s.struck={};
    if(typeof s.paperText!=='string')s.paperText='';
    s.paperText=s.paperText.slice(0,6000);
    if(!Array.isArray(s.flow)||!s.flow.includes(s.idx)||new Set(s.flow).size!==s.flow.length||
      !s.flow.every(i=>Number.isInteger(i)&&s.qids[i]))s.flow=null;
    if(!own(languages,s.language)&&s.language!=='mixed')s.language=s.face;
  }
  return {face,init,name,dialog,blueprint,notice,item,scratch,navigator,confirm};
})();
