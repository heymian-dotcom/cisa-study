// Keep ordinary practice independent of the absolute timer. A lesson, a
// reference, or a new set may be opened without losing the current choices.
(function(root){
  'use strict';
  const P=StudyProgress, key=StudyNotebook.PRACTICE, prefix=key+'.';
  const owner=P.key('tab');
  const entry=id=>prefix+id;
  function valid(C,s){
    if(!s||s.kind!=='practice'||s.finished!==false||!P.token(s.id)||!Number.isInteger(s.idx)||
        typeof s.title!=='string'||!Number.isSafeInteger(s.startedAt)||s.startedAt<=C.state.meta.resetAt||
        !Array.isArray(s.qids)||!s.qids[s.idx]||s.qids.length>C.QUESTIONS.length||
        new Set(s.qids).size!==s.qids.length||
        ![s.answers,s.doubts,s.fresh,s.orders].every(o=>o&&typeof o==='object'))return false;
    return s.qids.every((id,i)=>{
      const order=s.orders[i],choice=s.answers[i];
      return typeof id==='string'&&Object.hasOwn(C.Q_MAP,id)&&
        (!C.Q_MAP[id].form||C.state.qStats[id]?.lastAt||C.state.bookmarks[id]&&C.state.exposed[id])&&
        (order===undefined||Exam.isOrder(order))&&
        (choice===undefined||P.picked(choice)&&order)&&(s.fresh[i]===undefined||typeof s.fresh[i]==='boolean');
    });
  }
  const read=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
  function current(C){
    const s=read(key);
    return valid(C,s)?s:null;
  }
  function list(C){
    const s=current(C),all=s?[s]:[];
    try{
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);
        if(k?.startsWith(prefix)){
          const d=read(k);
          if(valid(C,d)&&k===entry(d.id)&&d.id!==s?.id)all.push(d);
        }
      }
    }catch{}
    return all.sort((a,b)=>(b.updated||b.startedAt)-(a.updated||a.startedAt));
  }
  function persist(C,s){
    if(!s||s.kind!=='practice'||s.finished)return;
    const record={id:s.id,kind:s.kind,subject:s.subject,title:s.title,qids:s.qids,idx:s.idx,
      orders:s.orders,doubts:s.doubts,answers:s.answers,fresh:s.fresh,startedAt:s.startedAt,
      finished:false,spent:s.spent,updated:Date.now(),owner,paused:!!s.paused};
    try{
      localStorage.setItem(key,JSON.stringify(record));
      s.stored=true;
    }catch{
      s.stored=false;
      if(!s.warned){s.warned=true;C.toast('未能在本机保留位置，请先完成这组，再导出进度。');}
    }
  }
  function claim(C,s){
    const old=current(C);
    // Save displaced work before claiming the active slot, even on a deep link.
    if(old&&s.id!==old.id){
      try{localStorage.setItem(entry(old.id),JSON.stringify({...old,paused:true}));}
      catch{C.toast('本机空间不足，先继续之前的一组，避免遗失进度。');return false;}
    }
    s.paused=false;
    s.spent=Array.isArray(s.spent)?s.spent:[];
    // If storage was interrupted between committing an answer and persisting
    // its display order, recover the exact choice from the journal.
    s.qids.forEach((id,i)=>{
      const event=C.state.journal?.[id]?.find(e=>e[4]===s.id);
      if(event&&P.picked(event[2])&&s.orders[i]){
        s.answers[i]=s.orders[i].indexOf(event[2]);
        s.doubts[i]=!!(event[3]&P.GUESS);
      }
    });
    persist(C,s);
    if(s.stored)try{localStorage.removeItem(entry(s.id));}catch{}
    return true;
  }
  function owns(s){
    if(!s.stored)return true;
    const d=read(key);
    return d?.id===s.id&&d.owner===owner;
  }
  function remove(s){
    if(!s)return;
    try{
      const d=read(key);
      if(d?.id===s.id&&owner===d.owner)localStorage.removeItem(key);
      localStorage.removeItem(entry(s.id));
    }catch{}
  }
  function clear(){
    try{
      const keys=[key];
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);
        if(k?.startsWith(prefix))keys.push(k);
      }
      keys.forEach(k=>localStorage.removeItem(k));
    }catch{}
  }
  function resume(C,id){
    const s=id?list(C).find(v=>v.id===id):current(C);
    if(!s||!claim(C,s))return null;
    return s;
  }
  function links(C,compact=false){
    const drafts=list(C);
    if(!drafts.length)return '';
    const item=d=>{
      const done=d.qids.filter((_,i)=>P.picked(d.answers[i])).length;
      return `<a class="resume-line" href="#/practice?mode=resume&id=${d.id}">
        <span>${C.esc(d.title)}<small>已答 ${done} / ${d.qids.length} · 第 ${d.idx+1} 题</small></span>
        <b>继续练习 ${C.IC.arrowR}</b></a>`;
    };
    return `<div class="resume-list">${item(drafts[0])}${drafts.length>1?
      compact?`<a class="more-rounds" href="#/practice?mode=setup">还有 ${drafts.length-1} 组练习</a>`:
        `<details><summary>另有 ${drafts.length-1} 组练习可继续</summary>${drafts.slice(1).map(item).join('')}</details>`:''}</div>`;
  }
  root.StudyRounds={valid,current,list,claim,owns,persist,remove,clear,resume,links,key};
})(globalThis);
