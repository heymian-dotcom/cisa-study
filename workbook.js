// Standard practice and optional drills by decision. Both draw from the
// reusable pool. The syllabus list, timed assessments and keys stay separate.
window.StudyWorkbook=(()=>{
  'use strict';
  const newItem=(C,id)=>!C.state.exposed[id]&&!C.state.qStats[id]?.attempts&&!C.state.qStats[id]?.lastAt;
  const widths=(C,k)=>k?[C.PART_MAP[k]]:C.PARTS;
  function choose(C,ids,limit=7){
    // Priority to fresh questions. Interleave distinct points within each
    // tier before repeating a decision, oldest first in the review tier.
    const held=new Set(StudyRounds.list(C).flatMap(s=>s.qids));
    const rank=id=>Number(held.has(id))*4+(newItem(C,id)?0:C.state.wrongSrs[id]?1:2);
    const buckets=Array.from({length:7},()=>[]);
    for(const id of C.shuffle([...new Set(ids)]))buckets[rank(id)].push(id);
    const result=[],topics=new Set(),decisions=new Set();
    for(const bucket of buckets){
      const left=bucket.sort((a,b)=>(C.state.qStats[a]?.lastAt||0)-(C.state.qStats[b]?.lastAt||0));
      for(const mode of ['topics','decisions','all']){
        for(let i=0;i<left.length&&result.length<limit;i++){
          if(!left[i])continue;
          const q=C.Q_MAP[left[i]];
          if(mode==='topics'&&topics.has(q.topicId)||mode!=='all'&&decisions.has(q.decisionId))continue;
          topics.add(q.topicId);decisions.add(q.decisionId);
          result.push(q.id);left[i]=null;
        }
      }
      if(result.length===limit)break;
    }
    return result;
  }
  function beginning(C,k,m){
    const {byPart,icon,splitText}=StudyBoard;
    const ready=m.waiting.filter(x=>!k||x.part===k).length;
    const after=Object.values(m.pending).filter(x=>(!k||x.part===k)&&x.date===m.today&&m.decisions[C.Q_MAP[x.id].decisionId].unseen).length;
    const sub=ready?'有 '+ready+' 个判断点可换题。答完再看解析，检查能否独立判断。':
      after?'今天有 '+after+' 个判断点可留到明天换题。先看错因，再试不同情境。':
        '答错或标记没把握后，隔天再用同一判断点的新情境检验。';
    return `<div class="practice-pair">
      <section class="card">
        <div class="pair-title"><h2>${byPart(k)} · 7 题</h2></div>
        <p class="pair-breakdown">${splitText(C,m,k)}</p>
        <div class="row"><button class="btn primary" id="daily-seven">${icon('play',17)} 开始练习</button>
          <a class="btn ghost" href="#custom-practice" id="show-custom">自选练习 ${StudyBoard.arrow()}</a></div>
      </section>
      <section class="card recall-box">
        <div class="pair-title"><h2>隔日换题</h2></div>
        <p>${sub}</p>
        <div class="row">${ready?`<button class="btn" id="daily-transfer">练 ${Math.min(7,ready)} 题</button>`:''}
          <a href="#decisions" id="show-decisions">按判断点练习 ${StudyBoard.arrow()}</a>
          ${ready?'':`<a href="${Objectives.href(k||StudyCoach.focus(C))}">学习要点 ${StudyBoard.arrow()}</a>`}</div>
      </section></div>`;
  }
  function catalogue(C,k,m){
    const count=widths(C,k).reduce((n,p)=>n+p.topicIds.reduce((a,t)=>a+C.TOPIC_MAP[t].decisionIds.length,0),0);
    return `<section class="card focus-catalogue" id="decisions">
      <div class="line-title"><h2>按判断点练习</h2><span class="badge">${count} 个判断点</span></div>
      <p>围绕同一项判断集中练，优先出未见的题。判断点按解题思路划分，学习要点可独立查看。</p>
      <div class="point-controls">
        <label class="field"><span>搜寻判断点</span>
          <input id="point-search" type="search" placeholder="例如，抽样、sampling 或 4B3" autocomplete="off" maxlength="110"></label>
        <label class="field"><span>范围</span>
          <select id="point-section"><option value="">全部模块</option>
          ${widths(C,k).flatMap(p=>p.sections).map(s=>`<option value="${s.id}">${s.id} · ${C.esc(s.titleZh)}</option>`).join('')}</select></label>
        <label class="field"><span>练习进度</span>
          <select id="point-status">
            <option value="">全部进度</option><option value="weak">答错或没把握</option>
            <option value="later">可隔日换题</option><option value="blank">未练过</option>
            <option value="new">仍有新题</option><option value="used">只余重练</option>
          </select></label>
      </div>
      <div class="line-title result-count">
        <span role="status" id="point-count"></span>
        <button class="btn sm ghost" id="point-reset">清除筛选</button>
      </div>
      <div id="point-results"></div>
      <div class="row point-page"><button class="btn sm" id="point-prev">上一页</button>
        <span id="point-n"></span><button class="btn sm" id="point-next">下一页</button></div>
    </section>`;
  }
  function bind(C,el,k,m,seven){
    const $=id=>el.querySelector('#'+id);
    const focus=(target)=>{const t=$(target);t.focus({preventScroll:true});t.scrollIntoView({block:'start'});};
    $('daily-seven').onclick=()=>seven(k);
    if($('daily-transfer'))$('daily-transfer').onclick=()=>seven(k,true);
    for(const [id,key] of [['show-decisions','decisions'],['show-custom','custom-practice']]){
      $(id).onclick=e=>{
        e.preventDefault();
        $(key).tabIndex=-1;
        focus(key);
      };
    }
    $('f-lang').onclick=C.cycleLang;
    const show=8;
    let page=0;
    const waiting=new Set(m.waiting.map(x=>C.Q_MAP[x.id].decisionId));
    const tasks=Object.values(C.DECISIONS).filter(d=>!k||C.TOPIC_MAP[d.topic].part===k).map(d=>{
      const t=C.TOPIC_MAP[d.topic],r=m.decisions[d.id];
      const targets=[...new Set(d.base.map(id=>C.Q_MAP[id].objectiveId).filter(Boolean))];
      const hay=[d.id,d.label,d.labelEn,d.zh,d.en,t.titleZh,t.titleEn,...d.more,...targets.flatMap(id=>[id,C.OBJECTIVES[id].zh,C.OBJECTIVES[id].en,StudyTerms.words(id)])].join(' ').toLowerCase();
      return {d,t,r,hay,ready:waiting.has(d.id)};
    });
    function draw(reset=true){
      if(reset)page=0;
      const keys=StudyLanguage.query($('point-search').value).split(/\s+/).filter(Boolean);
      const section=$('point-section').value,status=$('point-status').value;
      const rows=tasks.filter(({t,r,hay,ready})=>{
        if(section&&t.sectionId!==section)return false;
        if(status&&!({weak:r.weak,later:ready,blank:!r.covered,new:r.unseen,used:!r.unseen})[status])return false;
        return keys.every(word=>hay.includes(word));
      });
      const last=Math.max(0,Math.ceil(rows.length/show)-1);
      page=Math.max(0,Math.min(last,page));
      $('point-count').textContent=rows.length+' 个判断点';
      $('point-prev').disabled=!page;
      $('point-next').disabled=page===last;
      $('point-n').textContent=(page+1)+' / '+(last+1);
      $('point-prev').parentNode.hidden=!last;
      $('point-results').innerHTML=rows.slice(page*show,(page+1)*show).map(({d,t,r,ready})=>{
        const n=Math.min(7,d.base.length);
        return `<div class="point-row" data-point="${d.id}">
          <div><div class="row"><span class="tag p${t.part}">${t.id}</span><b>${C.esc(C.state.settings.lang==='en'?d.labelEn:d.label)}</b></div>
            ${C.state.settings.lang==='bilingual'?`<span class="point-en" lang="en">${C.esc(d.labelEn)}</span>`:''}
            <p>已练 ${r.covered} / ${d.base.length} · ${r.unseen} 题未见${ready?' · 可隔日换题':r.weak?' · 待巩固':''}</p></div>
          <div class="row">
            <a class="btn sm ghost" href="#/learn/${t.id}">精讲</a>
            <a class="btn sm" data-practise-point href="#/practice?mode=point&amp;key=${d.id}">${r.unseen?'练习':'重练'} ${n} 题</a>
          </div></div>`;
      }).join('')||'<p>没有符合条件的判断点，试试缩短关键字或清除筛选。</p>';
    }
    $('point-reset').onclick=()=>{
      for(const id of ['point-search','point-section','point-status'])$(id).value='';
      draw();
    };
    $('point-search').oninput=()=>draw();
    $('point-status').onchange=$('point-section').onchange=()=>draw();
    const flip=n=>{page+=n;draw(false);$('point-count').tabIndex=-1;focus('point-count');};
    $('point-prev').onclick=()=>flip(-1);
    $('point-next').onclick=()=>flip(1);
    draw();
  }
  function remedy(C,questions,n=7,exclude=[]){
    const skip=exclude.concat(StudyRounds.list(C).flatMap(s=>s.qids));
    const kept=StudySeven.reserve(C,StudySeven.analyze(C),skip);
    const later=new Set(questions.filter(q=>kept.has(q.decisionId)).map(q=>q.decisionId)).size;
    const ids=Objectives.remedy(C,questions,n,[...skip,...kept.values()]);
    return {ids,later};
  }

  // All callers pass options and the chosen index in the same order.
  function compare(C,q,chosen,last=false){
    const mode=C.state.settings.lang,en=mode==='en';
    const when=last?(en?'Last choice':'上次选择'):(en?'Your choice':'你的选择');
    const mark=s=>en?' ('+s+')':'（'+s+'）';
    return q.options.map((opt,i)=>{
      const right=i===q.answer,selected=i===chosen;
      const label=(right?mark(en?'Best answer':'最佳答案'):'')+(selected?mark(when):'');
      return `<div class="o ${right?'right':selected?'picked':''}">
        <b data-question-text ${en?'lang="en"':''}>${C.LETTERS[i]}. ${C.inlineMd(en?opt.en:opt.zh)}${label}</b>
        ${mode==='bilingual'?`<span lang="en" class="en">${C.inlineMd(opt.en)}</span>`:''}
        <div class="why">${Objectives.why(C,q,i)}</div></div>`;
    }).join('');
  }
  function summary(C,el,s,{retry,next,back,reason,bindReasons}){
    const items=s.qids.map((id,i)=>{
      const q=Exam.display(C.Q_MAP[id],s.orders[i]);
      const chosen=s.answers[i],ok=chosen===q.answer;
      const certain=ok&&!s.doubts[i];
      const fresh=!!(C.state.journal[id]?.find(x=>x[4]===s.id)?.[3]&StudyProgress.NEW);
      return {q,i,ok,chosen,certain,fresh};
    });
    const weak=items.filter(row=>!row.certain),total=items.length,correct=items.filter(r=>r.ok).length;
    const pct=Math.round(100*correct/total);
    const confident=total-weak.length;
    const sec=Math.round((s.spent||[]).reduce((n,t)=>n+(t||0),0));
    const part=s.subject??(new Set(items.map(row=>row.q.part)).size===1?items[0].q.part:0);
    const fresh=items.filter(r=>r.fresh);
    const gaps=weak.map(r=>r.q);
    const {ids,later}=gaps.length?remedy(C,gaps,Math.min(7,gaps.length*3),s.qids):{ids:[],later:0};
    const {byPart}=StudyBoard;
    el.innerHTML=`<div class="quiz fade-in stack set-result">
      <section class="card result-top">
        <span class="eyebrow">${C.esc(s.title)} · 已完成</span>
        <div class="score-line">
          <b class="score-big">${pct}%</b>
          <div><h2>答对 ${correct} / ${total} 题</h2>
            <p>${sec?'用时 '+C.fmtTime(sec)+' · ':''}答错 ${total-correct} · 猜对 ${correct-confident}</p>
          </div>
        </div>
        <div class="set-summary">
          <span>有把握答对 <b>${confident} / ${total}</b></span>
          <span>其中首次见题 <b>${fresh.length?fresh.filter(r=>r.certain).length+' / '+fresh.length:'—'}</b></span>
        </div>
        ${weak.length?`<p class="after-today">${weak.length} 题已加入复习。${later?
          '即时练习会预留 '+later+' 个判断点的新题，明天可在「隔日换题」检查是否记得。':
          '即日再做可以订正。隔一段时间再闭卷作答，检查是否记得。'}</p>`:
          `<p class="after-today">本组全部有把握答对。下次练习会穿插未见过的考点和到期题。</p>`}
        ${StudyPathView.outcome(C,s,confident,total)}
        <div class="row">
          ${StudyPathView.after(C,s)}
          <button class="btn" id="next-seven">再练 7 题</button>
          ${ids.length?`<button class="btn" id="transfer">换个情境练 ${ids.length} 题</button>`:''}
          ${weak.length?`<button class="btn" id="redo-wrong">重做 ${weak.length} 题</button>`:''}
        </div>
        ${weak.length>1?StudyTutor.debrief(C,weak.map(x=>({q:x.q,chosen:x.chosen,n:x.i+1,unsure:!x.certain})),s.title,total):''}
        <div class="row result-links">
          <button class="btn sm ghost" id="back-setup">自选练习</button>
          ${part?`<a class="btn sm ghost" href="${Objectives.href(part)}">检查考纲进度</a>`:''}
          <a class="btn sm ghost" href="#/home">回到今日</a>
        </div>
      </section>
      <section class="card set-work">
        <div class="line-title"><h2>本组复盘</h2><span class="badge">${byPart(part)}</span></div>
        <div class="row recap-switch">
          ${weak.length?`<button class="chip on" data-recap="weak">待巩固 ${weak.length}</button>`:''}
          <button class="chip ${weak.length?'':'on'}" data-recap="all">全部 ${total}</button>
        </div>
        <div id="recap-items"></div>
        <button class="btn sm" id="recap-more">再显示 10 题</button>
      </section>
    </div>`;
    const $=id=>el.querySelector('#'+id);
    $('next-seven').onclick=()=>next(part,s.qids);
    if($('transfer'))$('transfer').onclick=()=>retry(ids,'同考点换题练习');
    if($('redo-wrong'))$('redo-wrong').onclick=()=>retry(weak.map(x=>x.q.id),'本组错题与猜对题');
    $('back-setup').onclick=back;
    function draw(mode){
      const shown=mode==='weak'?weak:items;
      el.querySelectorAll('[data-recap]').forEach(b=>{
        const on=b.dataset.recap===mode;
        b.classList.toggle('on',on);
        b.setAttribute('aria-pressed',String(on));
      });
      const list=$('recap-items');
      list.replaceChildren();
      let n=0;
      function more(){
        const rows=shown.slice(n,n+10);
        list.insertAdjacentHTML('beforeend',rows.map(({q,i,chosen,certain,ok})=>`<details class="wq" data-question="${q.id}">
          <summary>
            <span class="tag p${q.part}">${i+1}</span>
            <span class="s"><b>${C.esc(C.state.settings.lang==='en'?q.conceptEn:q.concept)}</b>
              <span data-question-text>${C.inlineMd(C.state.settings.lang==='en'?q.stemEn:q.stemZh)}</span>
            </span>
            <span class="badge ${certain?'ok':ok?'amber':'bad'}">${certain?'答对':ok?'猜对':'答错'}</span>
          </summary>
          <div class="body">
            ${reviewStem(C,q)}
            ${compare(C,q,chosen)}
            ${Objectives.feedback(C,q)}
            <div class="row practice-remedy">
              <a class="btn sm" href="#/learn/${q.topicId}">回看 ${q.topicId} 精讲</a>
              ${reason(q,!certain)}
            </div>
          </div>
        </details>`).join(''));
        n+=rows.length;
        $('recap-more').hidden=n>=shown.length;
        bindReasons(list);
      }
      $('recap-more').onclick=more;
      more();
    }
    el.querySelectorAll('[data-recap]').forEach(b=>b.onclick=()=>draw(b.dataset.recap));
    draw(weak.length?'weak':'all');
  }
  function reviewStem(C,q){
    const lang=C.state.settings.lang;
    return (lang==='en'?'':`<p data-question-text>${C.inlineMd(q.stemZh)}</p>`)+
      (lang==='zh'?'':`<p lang="en">${C.inlineMd(q.stemEn)}</p>`);
  }
  function stem(C,q,lang){
    return `${lang==='en'?'':`<div class="qstem" data-question-text>${C.inlineMd(q.stemZh)}</div>`}
      ${lang==='zh'?'':`<div class="${lang==='en'?'qstem':'qstem-alt'}" lang="en">${C.inlineMd(q.stemEn)}</div>`}`;
  }
  function options(C,q,chosen,lang,action='opt'){
    const answered=Number.isInteger(chosen);
    return `<div class="opts" role="group" aria-label="选择一个最佳答案">
      ${q.options.map((opt,i)=>{
        const cls=answered?'locked '+(i===q.answer?'right':i===chosen?'wrong':'dim'):'';
        return `<button class="opt ${cls}" data-${action}="${i}" ${answered?'disabled':''} aria-pressed="${i===chosen}">
          <span class="L">${C.LETTERS[i]}</span>
          <span class="ot">
            ${lang==='en'?'':`<span data-question-text>${C.inlineMd(opt.zh)}</span>`}
            ${lang==='zh'?'':`<span lang="en" class="${lang==='en'?'':'en'}">${C.inlineMd(opt.en)}</span>`}
          </span></button>`;
      }).join('')}</div>`;
  }
  function showFeedback(el){
    const panel=el.querySelector('.explain');
    if(panel&&panel.getBoundingClientRect().bottom>innerHeight-100){
      window.scrollBy({top:Math.max(0,panel.getBoundingClientRect().top-Math.min(155,innerHeight*.22)),behavior:'instant'});
    }
  }
  return {newItem,choose,beginning,catalogue,bind,remedy,compare,summary,reviewStem,stem,options,showFeedback};
})();
