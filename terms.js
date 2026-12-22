// The same idea often has one name on the mainland and another in Hong Kong
// or Taiwan. This table connects them with the English exam term.
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const rows=(node?globalThis.__CISA_TERMS__||[]:root.__CISA_TERMS__).map((r,i)=>({...r,id:r.topic+'-W'+(i+1),part:+r.topic[0],topics:[r.topic,...r.more||[]]}));
  let index;
  function dictionary(){
    if(index)return index;
    const fold=StudyLanguage.fold,names=new Map(),words=new Map(),search=[];
    for(const r of rows){
      const others=[...r.hk,...r.alias||[]];
      for(const name of r.hk){
        const key=fold(name);
        if(key.length>1&&key!==fold(r.cn)&&!names.has(key))names.set(key,fold(r.cn));
      }
      const keys=fold([...r.topics,r.cn,r.en,...others].join(' '));
      search.push({r,hay:keys+' '+fold([r.tip,r.ja||'',r.kana||''].join(' '))});
      for(const id of r.topics)words.set(id,(words.get(id)||'')+' '+keys);
    }
    return index={names,words,search};
  }
  // Search input in either vocabulary finds the mainland source text.
  function common(raw){
    if(!/[\u3400-\u9fff]/.test(raw))return raw;
    return dictionary().names.get(raw)||raw;
  }
  const words=id=>{
    const tid=/^\d[AB]\d+/.exec(id)?.[0];
    return (dictionary().words.get(tid)||'')+' '+StudyJapanese.words(tid);
  };
  const has=id=>rows.some(r=>r.topics.includes(id));
  function note(C,tid){
    const list=rows.filter(r=>r.topic===tid);
    if(!list.length)return '';
    return `<details class="skill-tip term-note"><summary>${C.state.settings.lang==='en'?'Regional terms':'两岸三地译名'} · ${list.length}</summary>
      ${list.map(r=>`<p><b data-script="fixed" lang="zh-Hans">${C.esc(r.cn)}</b> · <b data-script="fixed" lang="zh-Hant">${C.esc(r.hk.join(' / '))}</b> · <span lang="en">${C.esc(r.en)}</span></p>`).join('')}
    </details>`;
  }
  function render(C,panel,part,tid){
    let scope=tid?part:0;
    const esc=C.esc;
    panel.innerHTML=`<section class="card checklist terms">
      <div class="row filters">
        <input type="search" class="search-input" id="term-search" aria-label="搜索译名" placeholder="例如 灾难恢复、災難復原、disaster recovery" value="${esc(tid)}">
        <button class="btn sm" id="term-clear">重设</button>
      </div>
      <div class="row between"><div class="seg">${[0,1,2,3,4,5].map(p=>`<button data-terms-part="${p}">${p?'领域 '+p:'全部'}</button>`).join('')}</div>
        <span class="muted" id="term-count" role="status"></span></div>
      <div id="term-rows"></div>
      <p class="tiny">译名按常见用法整理，不是 ISACA 官方词汇表。考试以英文概念为准，中文卷用词可能与任何一地都不完全相同。</p>
    </section>`;
    const input=panel.querySelector('#term-search'),buttons=panel.querySelectorAll('[data-terms-part]');
    function update(){
      const tokens=StudyLanguage.fold(input.value).split(/\s+/).filter(Boolean);
      const checks=tokens.map(t=>{
        if(/^[a-z]{1,3}$/.test(t)){
          const word=new RegExp('\\b'+t+'\\b');
          return hay=>word.test(hay);
        }
        const alias=common(t);
        return hay=>hay.includes(t)||hay.includes(alias);
      });
      const visible=dictionary().search.filter(({r,hay})=>checks.every(test=>test(hay))&&(!scope||r.topics.some(k=>+k[0]===scope)));
      for(const b of buttons){
        const active=+b.dataset.termsPart===scope;
        b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));
      }
      panel.querySelector('#term-count').textContent=`匹配 ${visible.length} 条`;
      panel.querySelector('#term-rows').innerHTML=visible.map(({r})=>`<article class="skill-row" data-term="${r.id}">
        <div class="row"><span class="tag p${r.part}">${r.topic}</span><b lang="en">${esc(r.en)}</b></div>
        <div class="term-names"><span data-script="fixed" lang="zh-Hans">${esc(r.cn)}</span><span data-script="fixed" lang="zh-Hant">${esc(r.hk.join(' / '))}</span>${r.ja&&StudyJapanese.on(C)?`<span class="term-ja" lang="ja" data-script="fixed">${esc(r.ja)}${r.kana?`<small>${esc(r.kana)}</small>`:''}</span>`:''}</div>
        <p>${esc(r.tip)}</p>
        <div class="row">${r.topics.map(k=>`<a class="btn sm" href="#/learn/${k}">${k} 精讲</a>`).join('')}</div>
      </article>`).join('')||'<p class="muted">没有匹配的用词。可切换到全部领域，或简化关键词。</p>';
    }
    input.oninput=update;
    buttons.forEach(b=>b.onclick=()=>{scope=Number(b.dataset.termsPart);update();});
    panel.querySelector('#term-clear').onclick=()=>{scope=0;input.value='';update();input.focus();};
    update();
  }
  const api={rows,has,words,common,note,render};
  if(node)module.exports=api;
  else root.StudyTerms=api;
})(globalThis);
