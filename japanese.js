// Japanese names of exam terms, for people who also read Japanese documents at
// work. They appear in lessons and after an answer, never during a paper.
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const {titles={},modules={},domains={},terms=[],work=[]}=root.__CISA_JA__||{};
  const names=t=>[t.zh,...t.also||[]];
  const on=C=>C.state.settings.ja!==false;
  const belongs=(t,tid)=>t.topic===tid||!!t.more?.includes(tid);
  const lesson=tid=>terms.filter(t=>belongs(t,tid));

  // Longest names first, so that a long term does not also count as the short
  // one inside it. At equal length the question's own topic decides. Short
  // names, and everyday words marked local, count only in their own topic.
  const LOOKALIKE=/符合规|事务所|审计发现，|系统测试日志|带负载测试|尝试恢复数据/g;
  let ranked;
  function match(text,tid,limit=6){
    ranked||=terms.flatMap(t=>names(t).map(n=>[n,t]));
    const found=new Map(),blank=s=>'\u0001'.repeat(s.length);
    let rest=text.replace(LOOKALIKE,blank);
    const here=ranked.filter(([n])=>rest.includes(n)).map(([n,t])=>[n,t,t.topic===tid?2:belongs(t,tid)?1:0])
      .sort((a,b)=>b[0].length-a[0].length||b[2]-a[2]);
    for(const [n,t,own] of here){
      if(n.length<(own?2:4)||(t.local&&!own)||!rest.includes(n))continue;
      if(!found.has(t))found.set(t,(own?0:1e6)+text.indexOf(n));
      rest=rest.split(n).join(blank(n));
    }
    return [...found].sort((a,b)=>a[1]-b[1]).slice(0,limit).map(([t])=>t);
  }

  const span=(C,s,cls='')=>`<span class="ja ${cls}" lang="ja" data-script="fixed">${C.esc(s)}</span>`;
  const title=(C,tid)=>on(C)&&titles[tid]?`<p class="ja-title" lang="ja" data-script="fixed">${C.esc(titles[tid])}</p>`:'';
  const heading=(C,id)=>on(C)&&modules[id]?span(C,modules[id],'ja-module'):'';

  // Adds the Japanese name where a lesson first introduces a term in bold.
  function annotate(C,html,tid){
    if(!on(C))return html;
    const en=C.state.settings.lang==='en',seen=new Set(),map=new Map();
    // Words marked bold name a term only where the lesson prints them in bold.
    for(const t of terms){
      const own=belongs(t,tid);
      if(t.local&&!own)continue;
      for(const n of en?[t.en]:[...names(t),...own&&t.bold||[]]){
        const key=C.esc(n).toLowerCase();
        if(!map.has(key)||t.topic===tid)map.set(key,t);
      }
    }
    return html.replace(/<strong>([^<]+)<\/strong>(（[^）<]{1,70}）)?/g,(all,name)=>{
      const t=map.get(name.toLowerCase());
      if(!t||seen.has(t))return all;
      seen.add(t);
      return all+span(C,t.ja,'ja-in');
    });
  }

  // Japanese words quoted in a Chinese remark keep their own glyphs.
  const remark=(C,s)=>C.esc(s).replace(/「([^」]+)」/g,'「<span lang="ja" data-script="fixed">$1</span>」');
  function row(C,t,more=''){
    const {esc}=C,lang=C.state.settings.lang;
    return `<div class="ja-row">
      <div>${lang==='en'?'':`<b>${esc(t.zh)}</b>`}<span lang="en">${esc(t.en)}</span></div>
      <div lang="ja" data-script="fixed"><b>${esc(t.ja)}</b>${t.kana?`<small>${esc(t.kana)}</small>`:''}${t.alt?.length?`<span>又：${t.alt.map(esc).join('、')}</span>`:''}</div>
      ${t.note?`<p>${remark(C,t.note)}</p>`:''}${more}
    </div>`;
  }
  function section(C,tid){
    const list=lesson(tid),en=C.state.settings.lang==='en';
    if(!on(C)||!list.length)return '';
    return `<section class="card" tabindex="-1" id="reading-ja">
      <h2>${en?'Japanese terms':'日文对照'}</h2>
      <div class="ja-list">${list.map(t=>row(C,t)).join('')}</div>
    </section>`;
  }
  function note(C,q){
    if(!on(C))return '';
    const u=C.OBJECTIVES[q.objectiveId];
    const text=[q.stemZh,...q.options.map(o=>o.zh),q.explanationZh,...q.whyWrongZh||[],u?.zh||'',u?.tip||''].join('\n');
    const list=match(text,q.topicId),en=C.state.settings.lang==='en';
    if(!list.length)return '';
    return `<div class="ja-note"><b>${en?'Japanese':'日文对照'}</b><ul>${list.map(t=>
      `<li><span${en?' lang="en"':''}>${C.esc(en?t.en:t.zh)}</span><span lang="ja" data-script="fixed"><b>${C.esc(t.ja)}</b>${t.kana?`<small>${C.esc(t.kana)}</small>`:''}</span></li>`).join('')}</ul></div>`;
  }

  // Search text. It is folded in the same way as the learner's query.
  const plain=t=>[t.ja,t.kana||'',...t.alt||[]].join(' ');
  const cache=new Map();
  function words(tid){
    if(!cache.has(tid))cache.set(tid,StudyLanguage.fold([titles[tid]||'',...lesson(tid).map(plain)].join(' ')));
    return cache.get(tid);
  }
  let hay;
  function render(C,panel,part,tid){
    const {esc}=C;
    let scope=tid?part:'work';
    hay||=[...work.flatMap(g=>g.terms.map(t=>({t,g}))),...terms.map(t=>({t}))].map(x=>({...x,
      text:StudyLanguage.fold([...names(x.t),x.t.en,plain(x.t),x.t.note||'',...x.t.ex||[],...x.t.topics||[x.t.topic]].join(' '))}));
    panel.innerHTML=`<section class="card checklist terms">
      <div class="row filters">
        <input type="search" class="search-input" id="ja-search" aria-label="搜索日文用语" placeholder="例如 整備状況、せいび、整改、walkthrough" value="${esc(tid)}">
        <button class="btn sm" id="ja-clear">重设</button>
      </div>
      <div class="row between"><div class="seg ja-scope">${[['work','工作用语'],...[1,2,3,4,5].map(p=>[p,'<span>领域 </span>'+p]),[0,'全部']].map(([k,v])=>`<button data-ja-scope="${k}">${v}</button>`).join('')}</div>
        <span class="muted" id="ja-count" role="status"></span></div>
      <div id="ja-rows"></div>
      <p class="tiny">按日本企业和官方文件的常见说法整理，不是 ISACA 官方词汇表。各公司的规程可能另有固定用词，以公司文件为准。</p>
    </section>`;
    const input=panel.querySelector('#ja-search'),buttons=panel.querySelectorAll('[data-ja-scope]');
    const links=ids=>`<div class="row">${ids.map(k=>`<a class="btn sm" href="#/learn/${k}">${k} 精讲</a>`).join('')}</div>`;
    const example=t=>t.ex?`<blockquote><span lang="ja" data-script="fixed">${esc(t.ex[0])}</span><span>${esc(t.ex[1])}</span></blockquote>`:'';
    function update(){
      const tokens=StudyLanguage.fold(input.value).split(/\s+/).filter(Boolean);
      const visible=hay.filter(({t,g,text})=>tokens.every(k=>text.includes(k))&&
        (scope===0||(scope==='work'?!!g:!g&&[t.topic,...t.more||[]].some(k=>+k[0]===scope))));
      for(const b of buttons){
        const active=b.dataset.jaScope===String(scope);
        b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));
      }
      panel.querySelector('#ja-count').textContent=`匹配 ${visible.length} 条`;
      let head='';
      panel.querySelector('#ja-rows').innerHTML='<div class="ja-list">'+visible.map(({t,g})=>{
        const key=g?g.zh:t.topic+' '+C.TOPIC_MAP[t.topic].titleZh;
        const h=key===head?'':`<h3>${esc(key)}</h3>`;
        head=key;
        return h+row(C,t,example(t)+links(g?t.topics:[t.topic,...t.more||[]]));
      }).join('')+'</div>';
      if(!visible.length)panel.querySelector('#ja-rows').innerHTML='<p class="muted">没有匹配的用语。可以换一种写法，或切换到「全部」。</p>';
    }
    // A search covers everything until the learner picks a group again.
    input.oninput=()=>{if(input.value.trim())scope=0;update();};
    buttons.forEach(b=>b.onclick=()=>{const k=b.dataset.jaScope;scope=k==='work'?k:Number(k);update();});
    panel.querySelector('#ja-clear').onclick=()=>{scope='work';input.value='';update();input.focus();};
    update();
  }
  const api={terms,work,titles,modules,domains,names,lesson,match,on,title,heading,annotate,section,note,words,render};
  if(node)module.exports=api;
  else root.StudyJapanese=api;
})(globalThis);
