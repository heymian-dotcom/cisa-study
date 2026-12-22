// Both editions have the same paragraph, list and table boundaries.
// Pair at those boundaries to keep a reader's place across languages.
window.StudyReader = (() => {
  'use strict';
  const marker = s => s.match(/^(?:#{3,4} |> | *(?:[-*]|\d+\.) +)/)?.[0] || '';
  const cells = s => s.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
  const plain = s => s.replace(/[*`]/g,'').trim();
  function pair(C,lang,zh,en) {
    const show = en && lang!=='zh';
    const cn = !show || (lang!=='en' && zh!==en);
    return (cn ? C.inlineMd(zh) : '') + (show ?
      `<span lang="en"${cn?' class="reading-en"':''}>${C.inlineMd(en)}</span>` : '');
  }
  function article(C,lesson,lang) {
    const zh=lesson.content.split('\n'), en=lesson.contentEn?.split('\n')||[];
    const both=(a,b)=>pair(C,lang,a,b);
    const print=i=>{
      const len=marker(zh[i]).length;
      return both(zh[i].slice(len),en[i]?.slice(len));
    };
    const spot=i=>`id="passage-${i}" data-passage`;
    const links=[],out=[];
    let i=0;
    function list(indent) {
      const order=/^\d/.test(zh[i].trimStart());
      const tag=order?'ol':'ul';
      const items=[];
      const start=order?parseInt(zh[i],10):1;
      while(i<zh.length && /^ *(?:[-*]|\d+\.) /.test(zh[i])){
        const level=zh[i].search(/\S/);
        if(level<indent || (indent===level && order!==/^\d/.test(zh[i].trimStart())))break;
        if(level>indent){
          items[items.length-1]+=list(level);
        }else{
          items.push(`<li ${spot(i)}>${print(i)}`);
          i++;
        }
      }
      return `<${tag}${start>1?' start="'+start+'"':''}>${items.map(x=>x+'</li>').join('')}</${tag}>`;
    }
    function row(idx) {
      const english=cells(en[idx]||'');
      return cells(zh[idx]).map((v,j)=>both(v,english[j]));
    }
    while(i<zh.length) {
      const s=zh[i];
      if(!s.trim()){i++;continue;}
      if(s.startsWith('### ')){
        links.push(['passage-'+i,plain(((lang==='en'&&en[i])||s).slice(4))]);
        out.push(`<h2 ${spot(i)} tabindex="-1"><small>${String(links.length).padStart(2,'0')}</small><span>${print(i)}</span></h2>`);
      }else if(s.startsWith('#### ')){
        out.push(`<h3 ${spot(i)}>${print(i)}</h3>`);
      }else if(s.startsWith('> ')){
        out.push(`<aside class="tip" ${spot(i)}>${print(i)}</aside>`);
      }else if(s.startsWith('|') && /^\|[\s:|-]+\|/.test(zh[i+1]||'')){
        const head=row(i);
        const label=head.map(v=>`<th scope="col">${v}</th>`).join('');
        i+=2;
        const rows=[];
        while(i<zh.length && zh[i].startsWith('|')){
          const values=row(i);
          rows.push(`<tr ${spot(i)}><th scope="row">${values[0]}</th>${values.slice(1).map((v,j)=>
            `<td><span class="column-label" aria-hidden="true">${head[j+1]}</span>${v}</td>`).join('')}</tr>`);
          i++;
        }
        out.push(`<div class="tbl"><table><thead><tr>${label}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`);
        continue;
      }else if(/^ *(?:[-*]|\d+\.) /.test(s)){
        out.push(list(s.search(/\S/)));
        continue;
      }else{
        out.push(`<p ${spot(i)}>${print(i)}</p>`);
      }
      i++;
    }
    return {body:out.join(''),links};
  }

  function render(C,t,prev,next){
    const {settings:{lang},lessonsDone}=C.state;
    const {lesson,part,id}=t, english=lang==='en', done=!!lessonsDone[id];
    const local=(zh,en)=>english?en:zh;
    const {body:text,links}=article(C,lesson,lang),body=StudyJapanese.annotate(C,text,id),japanese=StudyJapanese.section(C,id);
    const refs=StudyLibrary.lesson(C,t,lang);
    const {esc,IC}=C;
    const sec=C.SECTION_MAP[t.sectionId],stats=C.getTopicStats(id);
    const syllabus=local('学习要点与练习','Learning points and practice');
    const takeaways=local('核心要点','Key takeaways');
    const tips=local('答题提示','Exam tips');
    const index=[['reading-top',local('开头','Top')],...links,
      ['takeaways',takeaways],['reading-tips',tips],...(japanese?[['reading-ja',local('日文对照','Japanese terms')]]:[]),['reading-scope',syllabus]];
    if(refs.sectionHtml)index.push(['lesson-ref-sec',local('准则与框架','Standards and frameworks')]);
    const jump=local('跳到段落','Jump to section');
    const count=t.questionIds.length;
    const status=stats.acc===null?local('本节尚未练习','No practice yet'):
      local('本节正确率 ','Accuracy ')+Math.round(stats.acc*100)+`% · ${stats.correct}/${stats.attempted}`;
    const short=local('练本节 7 题','Practice 7');
    const target=`#/practice?topic=${id}`,practise=StudyPathView.lesson(id);
    return `<div class="lesson reading">
      <aside class="reading-aside">
        <div class="reading-tools">
          <select id="reading-jump" aria-label="${jump}">
            <option value="">${jump}</option>
            ${index.map(([id,v])=>`<option value="${id}">${esc(v)}</option>`).join('')}
          </select>
          <nav aria-label="${jump}">
            <div class="eyebrow">${id} · ${local('本节目录','Contents')}</div>
            ${index.map(([key,v],i)=>`<button type="button" data-reading="${key}">${i>0&&i<=links.length?`<small>${String(i).padStart(2,'0')}</small>`:''}${esc(v)}</button>`).join('')}
          </nav>
          <a class="btn primary" id="reading-practice" href="${practise}">${IC.quiz} ${short}</a>
          ${C.studyReturnLink?.()||''}
        </div>
      </aside>
      <div class="reading-main">
        <header tabindex="-1" id="reading-top">
          <div class="crumb"><a href="#/learn?part=${part}">${local('领域','Domain')} ${part}</a> / ${sec.id} ${esc(local(sec.titleZh,sec.titleEn))} / <b>${id}</b></div>
          <h1>${pair(C,lang,t.titleZh,t.titleEn)}</h1>
          ${StudyJapanese.title(C,id)}
          <div class="reading-meta">
            <span>${esc(status)}</span>
            <button type="button" data-reading="reading-scope">${syllabus} · ${t.objectiveIds.length} ${IC.arrowR}</button>
          </div>
          <aside class="mnemonic">
            <b>${local('记住这一句','Remember this')}</b>
            <div>${pair(C,lang,lesson.mnemonic,lesson.mnemonicEn)}</div>
          </aside>
          ${StudyGuide.links(t)}
          ${StudyPathView.background(C,id)}
        </header>
        <article class="card md" aria-label="${local('精讲','Lesson')}">${body}</article>
        <section class="card" tabindex="-1" id="takeaways">
          <h2>${takeaways}</h2>
          <div class="kp">
            ${lesson.keyPoints.map((p,i)=>`<div class="kp-item" data-passage id="point-${i}">
              <span class="n">${String(i+1).padStart(2,'0')}</span>
              <div>${pair(C,lang,p.zh,p.en)}</div></div>`).join('')}
          </div>
        </section>
        <section class="card" tabindex="-1" id="reading-tips">
          <h2>${tips}</h2>
          <ul class="tips">
            ${lesson.examTips.map((s,i)=>`<li data-passage id="tip-${i}">${pair(C,lang,s,lesson.examTipsEn?.[i])}</li>`).join('')}
          </ul>
        </section>
        ${japanese}
        <section tabindex="-1" id="reading-scope">
          ${Objectives.lesson(C,t)}
          <div class="row">
            <a class="btn sm" href="${target}">${IC.quiz} ${local('练本节全部题目','All questions')} (${count})</a>
            <a class="btn sm" href="#/practice?mode=lessonSet&part=${part}&target=${id}">${IC.grid} ${local('配套练习','Plan exercises')}</a>
          </div>
        </section>
        ${refs.chipsHtml}
        ${refs.sectionHtml}
        <div class="row between reading-end">
          <div class="row">
            <button class="btn primary" id="finish-lesson">${done?local('做本节 7 题','Practice 7'):local('读完，做本节 7 题','Done reading. Practice 7')}</button>
            <button class="btn" id="toggle-done" aria-pressed="${done}">
              ${IC.check} ${done?local('已读 · 取消','Read · Undo'):local('标记为已读','Mark as read')}
            </button>
          </div>
          <div class="row">
            ${prev ? `<a class="btn sm" href="#/learn/${prev.id}" title="${esc(local(prev.titleZh,prev.titleEn))}">${IC.arrowL} ${prev.id}</a>` : ''}
            ${next ? `<a class="btn sm" href="#/learn/${next.id}" title="${esc(local(next.titleZh,next.titleEn))}">${next.id} ${IC.arrowR}</a>` : ''}
          </div>
        </div>
      </div>
    </div>`;
  }

  function connect(el){
    function jump(id){
      const target=document.getElementById(id);
      if(!target)return;
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:'instant'});
    }
    el.querySelectorAll('[data-reading]').forEach(b=>b.onclick=()=>jump(b.dataset.reading));
    const menu=el.querySelector('#reading-jump');
    menu.onchange=()=>{jump(menu.value);menu.value='';};
  }
  function capture(el){
    const page=el.querySelector('.reading');
    if(!page)return;
    const top=page.querySelector('.reading-tools').getBoundingClientRect();
    const y=page.querySelector('#reading-jump').offsetWidth ? top.bottom : top.top;
    const open=[...page.querySelectorAll('[data-ref-id][open]')].map(b=>b.dataset.refId);
    const nodes=[...page.querySelectorAll('[data-passage],#reading-scope,#lesson-ref-sec .ref-section-hdr,#lesson-ref-cards [data-ref-id],#toggle-done')];
    const position=nodes.findIndex(n=>n.getBoundingClientRect().bottom>y);
    const current=nodes[position];
    const bounds=current?.getBoundingClientRect();
    const fraction=bounds && bounds.top<y ? (y-bounds.top)/bounds.height : 0;
    const scrolled=scrollY>10;
    return ()=>{
      el.querySelectorAll('[data-ref-id]').forEach(b=>{b.open=open.includes(b.dataset.refId);});
      if(!current || bounds.top>innerHeight || !scrolled)return;
      const anchor=current.id ? document.getElementById(current.id)
        : current.dataset.refId ? el.querySelector('[data-ref-id="'+CSS.escape(current.dataset.refId)+'"]')
        : el.querySelector('#lesson-ref-sec .ref-section-hdr');
      if(!anchor)return;
      const now=anchor.getBoundingClientRect();
      window.scrollBy({top:now.top-bounds.top+fraction*(now.height-bounds.height),behavior:'instant'});
    };
  }
  return {article, pair, render, connect, capture, marker};
})();
