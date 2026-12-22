// Every topic is split into learning points. The split is this app's own. The
// official outline stops at the topic, so the lower-case letters are not ISACA
// numbering. A question has one main learning point and one decision.
(function(root){
  'use strict';
  function index(topics,questions){
    const units={};
    for(const t of topics){
      t.objectiveIds=t.objectives.map((o,i)=>{
        const id=t.id+String.fromCharCode(97+i);
        units[id]={id,topic:t.id,part:t.part,section:t.sectionId,...o,base:[],timed:[]};
        return id;
      });
    }
    for(const q of Object.values(questions)){
      const unit=units[q.objectiveId];
      if(!unit||unit.topic!==q.topicId)throw Error('学习要点归类错误 '+q.id);
      (q.form?unit.timed:unit.base).push(q.id);
    }
    return units;
  }
  // A decision can span related learning points. Only practice IDs may be drawn
  // for a new case, even when the error came from a diagnostic or full paper.
  function classify(topics,questions){
    const groups={};
    for(const t of topics)t.decisionIds=t.decisions.map((d,i)=>{
      const id=t.id+'.'+(i+1);
      groups[id]={id,label:d.zh,labelEn:d.en,topic:t.id,base:[],more:d.refs||[],zh:d.caseZh,en:d.caseEn};
      return id;
    });
    for(const q of Object.values(questions)){
      const g=groups[q.decisionId];
      if(!g||g.topic!==q.topicId)throw Error('判断点归类错误 '+q.id);
      q.concept=g.label;q.conceptEn=g.labelEn;
      if(!q.form)g.base.push(q.id);
    }
    return groups;
  }
  function measure(C,u){
    const st=C.state;
    const base=u.base.map(id=>st.qStats[id]).filter(r=>r?.attempts);
    const records=u.base.concat(u.timed).map(id=>st.qStats[id]).filter(Boolean);
    const unresolved=records.filter(s=>s.lastCorrect===false || s.uncertain).length;
    const lastGap=Math.max(0,...records.map(s=>s.gapAt||(!s.lastCorrect||s.uncertain?s.lastAt:0)||0));
    const confident=base.filter(s=>s.firstAt>lastGap && !s.firstSeen && !s.firstUnsure && s.firstCorrect).length;
    const unseen=u.base.filter(id=>!st.exposed[id] && !st.qStats[id]?.attempts).length;
    return {u,count:base.length,unresolved,confident,unseen,
      needsCheck:!!lastGap && confident<2 && unseen>0,
      status:unresolved?'weak':!base.length?'new':confident>=2?'strong':'working'};
  }
  const statuses={weak:'待复习',new:'未练',working:'练习中',strong:'两题首次答对'};
  const rows=(C,part)=>C.PART_MAP[part].topicIds.flatMap(t=>C.TOPIC_MAP[t].objectiveIds.map(id=>measure(C,C.OBJECTIVES[id])));
  function overview(C,part){
    const list=rows(C,part);
    return {total:list.length,attempted:list.filter(r=>r.count).length,
      strong:list.filter(r=>r.status==='strong').length,weak:list.filter(r=>r.unresolved).length,
      check:list.filter(r=>r.needsCheck).length};
  }
  // Interleave objectives. A timed paper is never a source of new practice questions.
  function drill(C,part,ids=[],size=10,exclude=[]){
    const filter=new Set(ids),skip=new Set(exclude),st=C.state;
    const group=rows(C,part).filter(r=>!filter.size||filter.has(r.u.id));
    const rank=r=>r.needsCheck?0:r.status==='weak'?1:!r.count?2:r.status==='working'?3:4;
    const importance=r=>C.SECTION_MAP[r.u.section].weight / C.SECTION_MAP[r.u.section].topics.length;
    const ordered=C.shuffle(group).sort((a,b)=>rank(a)-rank(b) ||
      b.unresolved-a.unresolved || a.count-b.count || importance(b)-importance(a));
    const pools=ordered.map(({u})=>C.shuffle(u.base.filter(id=>!skip.has(id))));
    const tier=id=>{
      const s=st.qStats[id];
      if (!st.exposed[id] && !s?.attempts) return 0;
      if (s && (s.lastCorrect===false||s.uncertain)) return 1;
      return 2;
    };
    const result=[];
    for(let i=0;i<3;i++){
      const groups=pools.map(ids=>ids.filter(q=>tier(q)===i));
      while(result.length<size && groups.some(g=>g.length)){
        for(const g of groups) if(g.length && result.length<size) result.push(g.shift());
      }
    }
    return C.shuffle(result);
  }
  // For each mistake, prefer a new case testing the same decision. Once
  // exhausted, broaden to the topic. Do not take questions from timed forms.
  function remedy(C,questions,size,exclude=[]){
    const seen=new Set(exclude.concat(questions.map(q=>q.id)));
    const picked=[];
    const rows=new Map();
    for(const q of C.shuffle(questions)){
      const key=(q.objectiveId||q.topicId)+'/'+q.decisionId;
      const narrow=C.OBJECTIVES[q.objectiveId]?.base||[];
      const match=C.DECISIONS[q.decisionId]?.base||[];
      if(!rows.has(key))rows.set(key,{
        exact:narrow.filter(id=>C.Q_MAP[id].decisionId===q.decisionId),
        narrow:narrow.length?narrow:match,match,
        broad:C.TOPIC_MAP[q.topicId].questionIds,
      });
    }
    for(const fresh of [true,false]){
      for(const source of ['exact','narrow','match','broad']){
        const pools=[...rows.values()].map(r=>C.shuffle(r[source].filter(id=>{
          const stat=C.state.qStats[id];
          return !seen.has(id) && fresh===(!C.state.exposed[id] && !stat?.attempts);
        })));
        while(picked.length<size && pools.some(g=>g.length)){
          for(const g of pools){
            while(g.length && seen.has(g[0]))g.shift();
            if(!g.length || picked.length===size)continue;
            seen.add(g[0]);
            picked.push(g.shift());
          }
        }
        // Avoid filling a small targeted set with repeats solely to reach size.
        if(picked.length>=size)return picked;
      }
      if(picked.length)break;
    }
    return picked;
  }
  const href=(part,id='')=>'#/learn/checklist?part='+part+(id?'&item='+id:'');
  const practice=(part,id='')=>'#/practice?mode=coverage&part='+part+(id?'&item='+id:'');
  // References attached to a question, and the practice questions behind each.
  function resources(db,questions){
    const labels=Object.fromEntries(Object.entries(db.items).map(([k,x])=>[k,x.badge]));
    const byRef=Object.fromEntries(Object.keys(labels).map(k=>[k,[]]));
    for(const q of questions){
      q.readings||=[];
      for(const key of q.readings){
        if(!Object.hasOwn(labels,key))throw Error('参考资料编号无效 '+q.id+' '+key);
        if(!q.form)byRef[key].push(q.id);
      }
    }
    return {labels,byRef};
  }
  function related(C,ref,n=7) {
    const list=C.REF_INDEX.byRef[ref];
    if(!list)return [];
    const rank=id=>{
      const last=C.state.qStats[id];
      return !last?.attempts&&!C.state.exposed[id]?0:last&&(!last.lastCorrect||last.uncertain)?1:2;
    };
    return C.shuffle(list).sort((a,b)=>rank(a)-rank(b)||
      (C.state.qStats[a]?.lastAt||0)-(C.state.qStats[b]?.lastAt||0)).slice(0,n);
  }
  const refTitle=(index,key)=>index.labels[key];
  function refButtons(C,keys) {
    return keys?.length?`<div class="reading-links">${keys.map(key=>
      `<button type="button" class="ref-jump-chip" data-quick-ref="${C.esc(key)}">${C.esc(refTitle(C.REF_INDEX,key,C.state.settings.lang))}</button>`).join('')}</div>`:'';
  }
  function why(C,q,i) {
    const mode=C.state.settings.lang,en=q.whyWrongEn?.[i];
    const chinese=mode!=='en'||!en?C.inlineMd(q.whyWrongZh[i]):'';
    const english=mode!=='zh'&&en?`<span lang="en" class="${chinese?'reason-en':'reason-main'}">${C.inlineMd(en)}</span>`:'';
    return chinese+english;
  }
  function explain(C,q,chosen,{doubt=false,review=false}={}) {
    const correct=chosen===q.answer,en=C.state.settings.lang==='en';
    const title=en?(correct?(review?'Correct. Choose when to review':doubt?'Correct but unsure. Added to review':'Correct'):
      chosen<0?'Unanswered':review?'Incorrect. Try again shortly':'Incorrect. Added to review'):correct?(review?'答对了，选下次复习时间':doubt?'答对但没把握，已加入复习':'答对了'):
      chosen<0?'未作答':review?'本次答错，稍后再练':'答错了，已加入复习';
    const line=i=>{
      const right=i===q.answer,selected=i===chosen;
      return `<li data-why="${i}" class="${right?'is-ans':selected?'picked':''}">
        <b>${C.LETTERS[i]}${right?en?' · Best answer':' · 最佳答案':selected?en?' · Your choice':' · 你的选择':''}</b>
        ${why(C,q,i)}</li>`;
    };
    const others=[0,1,2,3].filter(i=>i!==chosen&&i!==q.answer);
    return `<div class="explain">
      <div role="status" class="verdict ${correct?'ok':'bad'}">${title} · ${en?'Answer ':'答案 '}${C.LETTERS[q.answer]}</div>
      <ul class="why-list">${!correct&&chosen>=0?line(chosen):''}${line(q.answer)}</ul>
      <details class="skill-tip"><summary>${en?'Why the other options fall short':`其他 ${others.length} 项为什么不合适？`}</summary>
        <ul class="why-list">${others.map(line).join('')}</ul>
      </details>
    </div>`;
  }
  const OUTLINE='https://www.isaca.org/credentialing/cisa/cisa-exam-content-outline';
  function syllabusLinks(id,mode,inline=false){
    const en=mode==='en',tid=/^\d[AB]\d+/.exec(id)?.[0],t=window.CISA?.TOPIC_MAP[tid];
    if(!t)return '';
    const text=en?`${id} belongs to the official topic “${t.titleEn}”. The letters a to e are this app's own breakdown.`:
      `${id} 属于官方考点「${t.titleEn}」。编号末尾的字母是本站拆分的学习要点，不是 ISACA 编号。`;
    const tag=inline?'div':'details',title=inline?'strong':'summary';
    return `<${tag} class="skill-tip syllabus-source"><${title}>${en?'ISACA exam content outline':'ISACA 考纲对应位置'}</${title}>
      <p>${text}</p><a class="btn sm" href="${OUTLINE}" target="_blank" rel="noopener noreferrer">${en?'Official outline':'官方考纲'} ↗</a></${tag}>`;
  }
  function studyRule(C,u){
    const lang=C.state.settings.lang;
    return (lang==='en'?'':`<p class="rule-zh">${C.esc(u.tip)}</p>`)+
      (lang==='zh'?'':`<p class="rule-en" lang="en">${C.esc(u.tipEn)}</p>`);
  }
  function feedback(C,q){
    const u=C.OBJECTIVES[q.objectiveId],d=C.DECISIONS[q.decisionId];
    const readings=refButtons(C,q.readings);
    const additional=d.more.filter(key=>!q.readings?.includes(key));
    const mode=C.state.settings.lang,en=mode==='en',both=mode==='bilingual';
    return `<div class="skill-note">
      <b class="rule-title">${C.esc(u?.id||q.topicId)} · ${C.esc(en?u?.en||d.labelEn:u?.zh||d.label)}</b>
      ${both?`<p class="task-name" lang="en">${C.esc(u?.en||d.labelEn)}</p>`:''}
      ${u?studyRule(C,u):''}
      ${readings?`<div class="ref-item"><span>${en?'Reference':'本题参考'}</span>${readings}</div>`:''}
      <details class="skill-tip contrast-case">
        <summary>${en?'Another case':'换个情境'} · ${C.esc(en?d.labelEn:d.label)}</summary>
        ${both?`<span class="task-name" lang="en">${C.esc(d.labelEn)}</span>`:''}
        ${mode!=='en'?`<p>${C.esc(d.zh)}</p>`:''}
        ${mode!=='zh'?`<p lang="en">${C.esc(d.en)}</p>`:''}
        ${additional.length?`<div class="ref-item"><span>${en?'Further reading':'延伸阅读'}</span>${refButtons(C,additional)}</div>`:''}
      </details>
      ${StudyJapanese.note(C,q)}
      ${StudyMethods.render(C,q,StudyGuide)}
      ${StudyTerms.note(C,q.topicId)}
      ${syllabusLinks(u?.id||q.topicId,mode)}
      ${StudyNotebook.note(C,q.id)}
      ${u?`<a class="btn sm" href="${href(u.part,u.id)}">${en?'View learning point and practice':'查看学习要点与练习'}</a>`:''}
    </div>`;
  }

  function lesson(C,t){
    const {lang}=C.state.settings, en=lang==='en';
    const english={weak:'Review',new:'New',working:'In progress',strong:'Two correct first attempts'};
    return `<div class="scope">
      <h2>${en?'Learning points and practice':'学习要点与练习'}</h2>
      ${syllabusLinks(t.id,lang)}
      <ul>${t.objectiveIds.map(id=>{
        const u=C.OBJECTIVES[id],r=measure(C,u);
        return `<li><a href="${href(t.part,id)}"><b>${id} · ${C.esc(en?u.en:u.zh)}</b></a>
          ${lang==='bilingual'?`<span class="en" lang="en">${C.esc(u.en)}</span>`:''}
          <div class="row"><span class="faint">${(en?english:statuses)[r.status]} · ${en?'Tried':'已练'} ${r.count} / ${u.base.length}</span>
          <a class="btn sm" href="${practice(t.part,id)}">${en?'Practice 3':'练此项 3 题'}</a>
          <a class="btn sm" href="${practice(t.part,id)}&n=7">${en?'Practice 7':'练此项 7 题'}</a></div></li>`;
      }).join('')}</ul>
    </div>`;
  }
  function home(C,part){
    const m=overview(C,part);
    return `<div class="coverage-overview">
      <div class="row between"><b>学习要点 · 已练 ${m.attempted} / ${m.total}</b><span>${m.weak} 项待复习</span></div>
      <div class="bar thin"><i style="width:${100*m.attempted/m.total}%"></i></div>
      <div class="row"><a class="btn sm" href="${href(part)}">逐项检查</a>
        <a class="btn sm" href="${practice(part)}">补弱与查漏 · 10 题</a></div>
    </div>`;
  }
  function render(C,el,params){
    const {esc}=C;
    const selected=params.get('item');
    const item=Object.hasOwn(C.OBJECTIVES,selected)?C.OBJECTIVES[selected]:null;
    const part=item?.part || (C.PARTS.some(p=>p.part===+params.get('part'))?+params.get('part'):StudyCoach.focus(C));
    const p=C.PART_MAP[part],list=rows(C,part),m=overview(C,part);
    el.innerHTML=`<div class="checklist stack">
      ${C.studyReturnLink?.() || ''}
      <div class="page-head">
        <div>
          <span class="eyebrow">领域 ${part} · ${esc(p.titleZh)}</span>
          <h1>学习要点检查</h1>
          <p>每个考点拆成 3 至 5 个学习要点。先独立做题，再展开判断要点。建议先练 3 题，余下的留作隔日检验。</p>
        </div>
        <a class="btn primary" href="${practice(part)}">补弱与查漏 · 10 题</a>
      </div>
      <div class="seg">${C.PARTS.map(p=>`<a class="btn sm ${p.part===part?'primary':''}" href="${href(p.part)}">领域 ${p.part}</a>`).join('')}</div>
      <section class="card">
        <div class="row between">
          <h2>已练 ${m.attempted} / ${m.total} 项</h2>
          <span class="badge pri">两题首次答对 ${m.strong} 项</span>
        </div>
        <div class="bar thin"><i style="width:${100*m.attempted/m.total}%"></i></div>
        <details class="method"><summary>进度和配题方法</summary>
          <p>每道题归入一个主要学习要点。覆盖率按已回答过至少一道练习题的要点计算。练习优先选新题，不会提前使用模拟卷。</p>
          <p>最近答错、未答或没把握的题（含计时题）会使该要点标记为待复习。最近一次失误之后，有两道不同基础题首次见到就有把握答对，且没有待复习问题，才显示「两题首次答对」。</p>
          <p>练完并不代表一定掌握。已无新题时，先尝试用自己的话讲解，隔日复练，再用独立模拟卷检验。</p>
          <a class="btn sm" href="${OUTLINE}" target="_blank" rel="noopener noreferrer">ISACA 官方考纲 ↗</a>
        </details>
        <div class="row filters">
          <input type="search" id="skill-search" placeholder="编号、中文或英文，例如 1B2c" aria-label="搜索学习要点" value="${esc(item?.id||'')}">
          <select id="skill-section" aria-label="筛选模块">
            <option value="">全部模块</option>
            ${p.sections.map(s=>`<option value="${s.id}">${s.id} · ${esc(s.titleZh)}（约 ${s.weight}%）</option>`).join('')}
          </select>
          <select id="skill-status" aria-label="筛选进度">
            <option value="">全部进度</option>
            ${Object.entries(statuses).map(([value,label])=>`<option value="${value}">${label}（${list.filter(r=>r.status===value).length}）</option>`).join('')}
          </select>
        </div>
        <div class="row between">
          <span class="muted" id="skill-count" aria-live="polite"></span>
          <button class="btn sm" id="skill-clear">清除筛选</button>
        </div>
        <div id="skill-list"></div>
      </section>
    </div>`;
    const get=id=>el.querySelector('#skill-'+id);
    function update(){
      const tokens=StudyLanguage.query(get('search').value).split(/\s+/);
      const status=get('status').value,section=get('section').value;
      const filtered=list.filter(({u,status:key})=>{
        if(status && status!==key || section && u.section!==section) return false;
        const title=C.TOPIC_MAP[u.topic].titleZh+' '+C.TOPIC_MAP[u.topic].titleEn;
        const hay=[u.id,u.zh,u.en,u.tip,u.tipEn,title,StudyTerms.words(u.id)].join(' ').toLowerCase();
        return tokens.every(t=>hay.includes(t));
      });
      get('count').textContent='匹配 '+filtered.length+' 项';
      get('list').innerHTML=filtered.map(({u,status,count,unseen,unresolved})=>`
        <article class="skill-row" data-skill="${u.id}">
          <div class="row between">
            <b>${u.id} · ${esc(u.zh)}</b>
            <span class="badge ${unresolved?'amber':status==='strong'?'ok':''}">${statuses[status]}</span>
          </div>
          <span class="en" lang="en">${esc(u.en)}</span>
          <details class="skill-tip"><summary>${C.state.settings.lang==='en'?'Decision rule':'判断要点'}</summary>${studyRule(C,u)}${syllabusLinks(u.id,C.state.settings.lang,true)}</details>
          <div class="row between">
            <span class="muted">已练 ${count} / ${u.base.length} · 未见 ${unseen} 题</span>
            <div class="row"><a class="btn sm" href="#/learn/${u.topic}">精讲</a>
              <a class="btn sm" data-practise-skill href="${practice(part,u.id)}">${unseen?'练此项':'重练'} · ${Math.min(u.base.length,3)} 题</a>
              <a class="btn sm" data-seven-skill href="${practice(part,u.id)}&amp;n=7">练 ${Math.min(u.base.length,7)} 题</a></div>
          </div>
        </article>`).join('')||'<p class="muted">没有匹配项，请更换领域或清除筛选。</p>';
    }
    get('search').oninput=update;
    get('status').onchange=get('section').onchange=update;
    get('clear').onclick=()=>{get('status').value=get('section').value=get('search').value='';update();};
    update();
  }
  const api={index,classify,measure,overview,rows,drill,remedy,href,practice,resources,related,refTitle,syllabusLinks,why,explain,feedback,lesson,home,render};
  if(typeof module!=='undefined')module.exports=api;
  else root.Objectives=api;
})(globalThis);
