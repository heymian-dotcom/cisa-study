// Worked examples shown after an answer. The data is in content/methods.js.
// Exercises use independent inputs and no exam items.
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const cases=node?globalThis.__CISA_METHODS__||[]:root.__CISA_METHODS__;
  const index=new Map();
  for(const c of cases)for(const id of c.targets){
    if(index.has(id))throw Error('重复实例 '+id);
    index.set(id,c);
  }
  const get=q=>index.get(q.id)||index.get(q.decisionId);
  function render(C,q,lab){
    const c=get(q);
    if(!c)return '';
    const {lang}=C.state.settings,en=lang==='en',esc=C.esc;
    const pair=([zh,eng])=>(en?'':`<p>${esc(zh)}</p>`)+
      (lang==='zh'?'':`<p lang="en" class="${en?'worked-main':'worked-en'}">${esc(eng)}</p>`);
    const links=c.drills.map(key=>{
      const [topic,zh,english]=lab.exercise(key);
      return `<a class="btn sm" href="${esc(lab.path(+topic[0],'calc',topic,key))}">${esc(en?english:zh)}</a>`;
    }).join('');
    return `<details class="skill-tip worked-method">
      <summary>${en?'Worked example':'方法与例题'} · ${esc(c.title[+en])}</summary>
      ${lang==='bilingual'?`<span lang="en" class="task-name">${esc(c.title[1])}</span>`:''}
      ${pair(c.rule)}<div class="worked-example">${pair(c.example)}</div>
      ${links?`<div class="reading-links"><b>${en?'Try new numbers':'换数字再练'}</b>${links}</div>`:''}
    </details>`;
  }
  const api={cases,get,render};
  if(node)module.exports=api;
  else root.StudyMethods=api;
})(globalThis);
