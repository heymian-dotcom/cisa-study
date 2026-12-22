// Short judgments on newer technology in the 2024 outline: AI, cloud, supply
// chain and zero trust. Two options each, separate from the question bank.
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const topics=node?globalThis.__CISA_GUIDE__?.topical||[]:root.__CISA_GUIDE__.topical;
  const path=(part,slug='')=>'#/learn/guide?part='+part+'&tab=topical'+(slug?'&subject='+slug:'');
  const memory=new Map();
  function render(C,panel,part,params,bi){
    const active=topics.find(t=>t.slug===params.get('subject'))||topics.find(t=>t.anchors.some(id=>+id[0]===part))||topics[0];
    if(!memory.has(active.slug)){
      memory.set(active.slug,active.cases.map(()=>({order:C.shuffle([1,2]),choice:0})));
    }
    const work=memory.get(active.slug);
    panel.innerHTML=`
      <section class="card tr-course">
        <div class="row">${topics.map(t=>`<a class="btn sm ${active===t?'primary':''}" href="${path(part,t.slug)}"
          ${active===t?'aria-current="page"':''}>${t.label[0]}</a>`).join('')}</div>
        <h2>${bi(active.label)}</h2>
        <p>${bi(active.intro)}</p>
        <ul>${active.points.map(p=>`<li>${bi(p)}</li>`).join('')}</ul>
      </section>
      <div id="tr-cases"></div>
      <div class="row between"><div id="tr-stat" role="status"></div><button class="btn sm" id="tr-reset">重练本专题</button></div>
      <p class="muted">练习不计入模拟成绩，离开本页签后不保存。相关考点可另行练习。</p>
      <div class="row">${active.anchors.map(id=>`<a class="btn sm" href="#/learn/${id}">${id} · ${C.esc(C.TOPIC_MAP[id].titleZh)}</a>`).join('')}</div>`;
    const area=panel.querySelector('#tr-cases');
    function draw(index){
      const item=work[index],row=active.cases[index];
      const node=area.children[index];
      node.innerHTML=`<div class="eyebrow">${index+1} / ${work.length}</div>
        <div class="lab-stem">${bi(row[0])}</div>
        <div class="opts">${item.order.map((id,i)=>`<button data-tr-choice="${i}" class="opt ${item.choice?(id===1?'right':item.choice===id?'wrong':'dim'):''}"
          ${item.choice?'disabled':''}><span class="L">${C.LETTERS[i]}</span><span class="ot">${bi(row[id])}</span></button>`).join('')}</div>
        ${item.choice?`<div class="skill-note" tabindex="-1"><b>${item.choice===1?'答对了':'再看判断依据'} · ${C.LETTERS[item.order.indexOf(1)]}</b><p>${bi(row[3])}</p></div>`:''}`;
      node.querySelectorAll('[data-tr-choice]').forEach(b=>b.onclick=()=>{
        if(item.choice)return;
        item.choice=item.order[Number(b.dataset.trChoice)];
        draw(index);
        node.querySelector('.skill-note').focus({preventScroll:true});
        node.querySelector('.skill-note').scrollIntoView({block:'nearest'});
      });
      panel.querySelector('#tr-stat').textContent=`已答 ${work.filter(w=>w.choice).length} / ${work.length} · 答对 ${work.filter(w=>w.choice===1).length} 题`;
    }
    work.forEach((_,i)=>{
      const el=document.createElement('article');el.className='card tr-case';
      area.appendChild(el); draw(i);
    });
    panel.querySelector('#tr-reset').onclick=()=>{
      memory.delete(active.slug);
      render(C,panel,part,params,bi);
      panel.querySelector('.tr-case').scrollIntoView({block:'start'});
    };
  }
  const api={topics,path,render};
  if(node)module.exports=api;
  else root.StudyTopical=api;
})(globalThis);
