// The reference library: ISACA audit standards and the frameworks the exam
// draws on. Original study notes with links to the official sources.
window.StudyLibrary=(()=>{
  'use strict';
  const db=()=>window.__CISA_LIBRARY__;
  const chev='<svg class="std-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';
  const item=key=>Object.hasOwn(db().items,key)?db().items[key]:null;
  function clause(C,zh,en,lang){
    return lang==='en'?`<div class="std-req-zh" lang="en">${C.esc(en)}</div>`:`<div class="std-req-zh">${C.esc(zh)}</div>`+
      (lang==='zh'?'':`<div class="std-req-en" lang="en">${C.esc(en)}</div>`);
  }
  function drill(C,key,lang){
    const count=Math.min(7,C.REF_INDEX.byRef[key]?.length||0);
    if(!count||C.hasActivePracticeOrMock?.()||C.getRouteKey?.()==='review')return '';
    const label=lang==='en'?`Practice ${count} · ${item(key).badge}`:`${item(key).badge} · 练 ${count} 题`;
    return `<a class="btn sm" data-reading-drill href="#/practice?mode=reference&amp;key=${encodeURIComponent(key)}">${C.esc(label)}</a>`;
  }
  function card(C,key,{open=false,lang='bilingual',more=false}={}){
    const x=item(key),esc=C.esc;
    if(!x)return '';
    return `<details class="std-card" ${open?'open':''} data-ref-id="${esc(key)}">
      <summary><span class="std-code ${key.startsWith('ITAF')?'':'fw'}">${esc(x.badge)}</span>
        <div class="std-titles"><div class="std-title-zh">${esc(lang==='en'?x.titleEn:x.titleZh)}</div>
          ${lang==='bilingual'?`<div class="std-title-en" lang="en">${esc(x.titleEn)}</div>`:''}</div>${chev}</summary>
      <div class="std-body">
        <div class="std-lead">${clause(C,x.summaryZh,x.summaryEn,lang)}</div>
        ${x.sections.map(sec=>`<div class="fw-sub-hdr">${esc(lang==='en'?sec.headingEn:sec.headingZh)}
            ${lang==='bilingual'?`<small lang="en">${esc(sec.headingEn)}</small>`:''}</div>
          <ol class="std-req-list">${sec.items.map((it,i)=>`<li><span class="num">${String(i+1).padStart(2,'0')}</span>
            <div>${clause(C,it.zh,it.en,lang)}</div></li>`).join('')}</ol>`).join('')}
        ${x.noteZh?`<div class="std-exam-note"><b>${lang==='en'?'Exam note':'答题提示'}</b>${clause(C,x.noteZh,x.noteEn,lang)}</div>`:''}
        ${x.links?.length?`<div class="std-original"><span>${lang==='en'?'Official source':'官方来源'}</span>
          ${x.links.map(l=>`<a data-script="source" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`).join('')}</div>`:''}
        <div class="row">${drill(C,key,lang)}${more?`<button type="button" class="btn sm ghost" data-open-library="${esc(key)}">${lang==='en'?'Open the library':'在资料库中查看'}</button>`:''}</div>
      </div></details>`;
  }
  // The references of a lesson: those named by its decision groups.
  function lesson(C,t,lang){
    const keys=[...new Set(t.decisionIds.flatMap(id=>C.DECISIONS[id].more))].filter(item);
    if(!keys.length)return {chipsHtml:'',sectionHtml:''};
    const en=lang==='en',esc=C.esc;
    return {
      chipsHtml:`<div class="ref-jump-chips" aria-label="${en?'Jump to a reference':'跳到对应资料'}">
        <span class="faint">${en?'References':'参考资料'}</span>
        ${keys.map(k=>`<button type="button" class="ref-jump-chip ${k.startsWith('ITAF')?'':'fw'}" data-jump-ref="${esc(k)}">${esc(item(k).badge)}</button>`).join('')}</div>`,
      sectionHtml:`<section class="card ref-section" id="lesson-ref-sec">
        <div class="ref-section-hdr"><div><h2>${en?'Standards and frameworks':'相关准则与框架'}</h2></div>
          <div class="library-tools"><button type="button" class="btn sm ghost" id="ref-lang-btn">${{bilingual:'中英对照',zh:'仅中文',en:'English'}[lang]}</button>
            <button type="button" class="btn sm" data-open-library="">${en?'Full library':'全部资料'}</button></div></div>
        <div class="ref-cit-line">${esc(t.lesson.standardsRef)}</div>
        <div id="lesson-ref-cards">${keys.map(k=>card(C,k,{lang,more:true})).join('')}</div></section>`
    };
  }
  function open(C,focus){
    const D=db(),target=typeof focus==='string'&&item(focus)?focus:'';
    let tab=target?D.groups.find(g=>g.keys.includes(target)).id:'all',query='',lang=C.state.settings.lang||'bilingual';
    const all=Object.keys(D.items),names={bilingual:'双语',zh:'中文',en:'EN'};
    const hay=new Map(all.map(k=>[k,StudyLanguage.query([k,item(k).badge,item(k).titleZh,item(k).titleEn,item(k).summaryZh,item(k).summaryEn,item(k).noteZh,item(k).noteEn,
      ...item(k).sections.flatMap(s=>[s.headingZh,s.headingEn,...s.items.flatMap(v=>[v.zh,v.en])])].filter(Boolean).join(' '))]));
    C.openModal(`<div class="row between"><div><h3>准则与框架资料库</h3>
        <p class="tiny">本站编写的学习摘要。引用原文时，请以官方文件为准。</p></div>
        <div class="library-tools"><button type="button" class="btn sm ghost" id="library-lang">${names[lang]}</button>
          <button type="button" class="btn sm" id="library-close">关闭</button></div></div>
      <div class="library-controls"><div class="library-search-row">
          <input type="search" id="library-search" aria-label="搜索资料" placeholder="搜索编号、中文或英文，例如 1205、COBIT、RTO"></div>
        <div class="library-filters" id="library-tabs">${[['all','全部'],...D.groups.map(g=>[g.id,g.titleZh])].map(([k,name])=>
          `<button type="button" class="chip" data-ltab="${k}">${C.esc(name)}</button>`).join('')}</div>
        <span class="tiny" id="library-count" role="status"></span></div>
      <div class="modal-scroll" id="library-scroll" tabindex="-1"></div>`,{wide:true});
    const $=id=>document.getElementById(id),box=$('library-scroll');
    function draw(to=''){
      const words=StudyLanguage.query(query).split(/\s+/).filter(Boolean);
      const keep=k=>words.every(w=>hay.get(k).includes(w));
      let n=0;
      box.innerHTML=D.groups.filter(g=>tab==='all'||g.id===tab).map(g=>{
        const keys=g.keys.filter(keep);
        n+=keys.length;
        return keys.length?`<div class="ref-dom-hdr"><h4>${C.esc(lang==='en'?g.titleEn:g.titleZh)}</h4>
          <div class="ref-sub">${clause(C,g.zh,g.en,lang)}</div></div>${keys.map(k=>card(C,k,{lang,open:k===to||words.length>0&&keys.length<=3})).join('')}`:'';
      }).join('')||'<p class="muted">没有匹配的资料，试试其他关键词。</p>';
      $('library-count').textContent='共 '+n+' 项';
      document.querySelectorAll('[data-ltab]').forEach(b=>{
        const on=b.dataset.ltab===tab;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
      });
      if(to)box.querySelector('[data-ref-id="'+CSS.escape(to)+'"]')?.scrollIntoView({block:'start'});
    }
    $('library-close').onclick=C.closeModal;
    $('library-lang').onclick=()=>{
      lang={bilingual:'zh',zh:'en',en:'bilingual'}[lang];
      $('library-lang').textContent=names[lang];draw();
    };
    $('library-search').oninput=e=>{query=e.target.value;if(query)tab='all';draw();};
    document.querySelectorAll('[data-ltab]').forEach(b=>b.onclick=()=>{tab=b.dataset.ltab;draw();box.scrollTop=0;});
    draw(target);
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest?.('[data-quick-ref],[data-reading-drill],[data-open-library]');
    const C=window.CISA;
    if(!el||!C||C.hasActiveExam?.())return;
    if(el.hasAttribute('data-reading-drill'))return C.closeModal();
    open(C,el.dataset.quickRef??el.dataset.openLibrary);
  });
  return {card,lesson,open,item};
})();
