// Closed-book reviews, the searchable notebook and an independent per-device
// review draft. Entries store canonical choices, drafts store display order.
window.StudyReview=(()=>{
  'use strict';
  const P=StudyProgress, key='cisa_review_v1';
  const owner=P.key('page');
  const labels={due:'到期',all:'错题本',bookmarks:'收藏',notes:'笔记'};
  const $=id=>document.getElementById(id);
  const read=()=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
  const allowed=(C,id)=>Object.hasOwn(C.Q_MAP,id)&&
    (!C.Q_MAP[id].form||C.state.exposed[id]||C.state.qStats[id]?.lastAt);
  function valid(C,s){
    if(!s||!P.token(s.id)||!P.token(s.owner)||!Number.isSafeInteger(s.at)||s.at<=C.state.meta.resetAt||
        !Number.isInteger(s.idx)||s.idx<0||!Array.isArray(s.queue)||s.idx>=s.queue.length||
        !Number.isInteger(s.total)||s.total<1||s.total>C.QUESTIONS.length||s.queue.length<s.total||
        s.queue.length>s.total*2||!s.queue.every(id=>typeof id==='string'&&allowed(C,id))||
        !C.PART_MAP[s.part]||!Object.hasOwn(labels,s.tab)||!Exam.isOrder(s.order))return false;
    const first=new Set(s.queue.slice(0,s.total)),again=s.queue.slice(s.total);
    return first.size===s.total&&new Set(again).size===again.length&&again.every(id=>first.has(id));
  }
  const current=C=>{const s=read();return valid(C,s)?s:null;};
  const when=(stat)=>{
    if(stat?.lastAns===-1)return ['blank','未答'];
    if(stat?.lastCorrect===false)return ['wrong','答错'];
    if(stat?.uncertain)return ['unsure','没把握'];
    return stat?.lastCorrect?['right','答对']:['','未作答'];
  };
  function link(C){
    const saved=current(C);
    if(!saved)return '';
    return `<a class="resume-line review-return" href="#/review?resume=1">
      <span>继续错题复习<small>${saved.part?'领域 '+saved.part:'全部领域'} · 剩余 ${saved.queue.length-saved.idx} 题</small></span>
      <b>继续 ${C.IC.arrowR}</b></a>`;
  }
  function create(C){
    const state={part:0,tab:'due',session:null,query:'',status:'',reason:''};
    const mine=s=>{
      if(!s.stored)return true;
      const d=read();
      return d?.id===s.id&&d.owner===owner;
    };
    let automatic=true;
    function persist(s){
      const {id,at,queue,idx,order,total,part,tab,spent,path}=s;
      try{
        localStorage.setItem(key,JSON.stringify({id,at,owner,queue,idx,order,total,part,tab,spent,path}));
        s.stored=true;
      }catch{
        if(!s.warned)C.toast('未能保存复习位置，请在本页完成。');
        s.warned=true;
      }
    }
    function clear(all=true){
      if(all||state.session&&mine(state.session))try{localStorage.removeItem(key);}catch{}
      state.session=null;automatic=false;
    }
    function still(s){
      if(state.session!==s)return false;
      if(mine(s))return true;
      state.session=null;automatic=false;
      if(C.getRouteKey()==='review')C.rerender();
      C.toast('另一页面已接手复习，请在最新页面继续。');
      return false;
    }
    addEventListener('storage',e=>{if(e.key===key&&state.session)still(state.session);});
    const attempt=s=>s.id+'.'+s.idx;
    function track(s){
      if(!s.since)return;
      s.spent=(s.spent||0)+Math.min(600000,Math.max(0,Date.now()-s.since))/1000;
      s.since=0;
    }
    function pause(){
      const s=state.session;
      if(!s||!still(s))return;
      track(s);persist(s);
    }
    addEventListener('pagehide',pause);
    function resumeClock(){
      const s=state.session;
      if(!s||!still(s)||C.getRouteKey()!=='review')return;
      if(document.hidden)pause();
      else if(!s.since&&!P.picked(s.chosen))s.since=Date.now();
    }
    document.addEventListener('visibilitychange',resumeClock);
    addEventListener('pageshow',resumeClock);
    function restore(force=false){
      if(state.session||!force&&!automatic)return !!state.session;
      automatic=false;
      const s=current(C);
      if(!s)return false;
      const id=s.queue[s.idx];
      const e=C.state.journal?.[id]?.find(e=>e[4]===attempt(s)&&(e[3]&P.REVIEW));
      const chosen=e&&P.picked(e[2])?s.order.indexOf(e[2]):undefined;
      state.session={id:s.id,at:s.at,queue:s.queue,idx:s.idx,order:s.order,total:s.total,
        part:s.part,tab:s.tab,path:!!s.path,spent:Number.isFinite(s.spent)?s.spent:0,chosen};
      state.tab=s.tab;state.part=s.part;
      persist(state.session);
      return true;
    }
    function start(ids,path=false){
      if(C.hasActiveExam()||state.session)return;
      const queue=[...new Set(ids)].filter(id=>allowed(C,id)&&C.state.wrongSrs[id]);
      if(!queue.length){C.toast('当前没有待复习的题目');return;}
      automatic=false;
      const s=state.session={id:P.key('R'),at:Date.now(),queue,idx:0,total:queue.length,
        part:state.part,tab:state.tab,path,order:Exam.shuffled(C.Q_MAP[queue[0]],C.shuffle),spent:0};
      persist(s);
      C.rerender();
    }
    function render(el){
      if(!state.session)return notebook(C,el,state,start,()=>render(el),()=>{restore(true);render(el);});
      const s=state.session;
      if(!still(s))return;
      if(s.idx>=s.queue.length){
        const count=s.total;
        const left=s.queue.slice(0,count).filter(id=>C.state.wrongSrs[id]?.due<=C.todayStr()).length;
        clear(false);
        C.toast(`已复习 ${count} 题${left?'，还有 '+left+' 题可再练。':'。'}`);
        // The route continues from the home page.
        if(s.path)return C.go('#/home');
        render(el);return;
      }
      const id=s.queue[s.idx];
      const original=C.Q_MAP[id];
      const q=Exam.display(original,s.order);
      const answered=P.picked(s.chosen),ok=s.chosen===q.answer;
      const lang=C.state.settings.lang;
      const rec=C.state.wrongSrs[id]||{};
      const left=s.queue.length-s.idx;
      const pct=100*(s.total-left)/s.total;
      const repeat=s.idx>=s.total;
      const timing=['重来','没把握','记得','轻松'];
      const early=rec.due>C.todayStr();
      const next=r=>early&&r>=2?{label:'原定 '+rec.due.slice(5)}:C.sm2Preview(r===1?{...rec,reps:0}:rec,r);
      el.innerHTML=`<div class="quiz review-run fade-in">
        <div class="quiz-top">
          <button class="btn sm ghost" id="rs-save">${C.IC.arrowL} 稍后继续</button>
          <button class="btn sm ghost" id="rs-exit">结束</button>
          <div class="bar"><i style="width:${pct}%"></i></div>
          <span class="mono">剩余 ${left} 题</span>
        </div>
        <div class="card qcard">
          <div class="qmeta">
            <span class="tag p${q.part}">领域 ${q.part} · ${q.topicId}</span>
            <span class="badge amber">${repeat?'本轮再试':rec.interval?'相隔 '+rec.interval+' 天':'错题复习'}</span>
            <a class="btn sm ghost" style="margin-left:auto" href="#/learn/${q.topicId}">查看精讲</a>
          </div>
          ${StudyWorkbook.stem(C,q,lang)}
          ${PracticeCalculator.markup()}
          ${StudyWorkbook.options(C,q,s.chosen,lang,'ropt')}
          ${answered?`
            ${Objectives.explain(C,q,s.chosen,{review:true})+StudyTutor.why(C,q,s.chosen,false,s.order)}
            ${Objectives.feedback(C,q)}
            <div class="row between rate-help">
              <p>${ok?'猜对也请选「没把握」，明天再试。':repeat?'先看解析，今天仍可在错题本再试。':'先看解析，本轮末尾会再试一次。'}</p>
              ${ok?'<button class="btn sm ghost" id="rs-remove">移出错题本</button>':''}
            </div>
            <div class="rate review-rate">
              ${[0,1,2,3].map(r=>`<button class="btn ${r===0?'again':r===3?'easy':''}" ${!ok&&r?'disabled':''} data-rrate="${r}">
                <b>${r===0&&repeat?'稍后再练':timing[r]}</b><small>${r===0&&!repeat?'本轮末尾':next(r).label}</small></button>`).join('')}
            </div>`:''}
        </div></div>`;
      if(!answered&&!s.since&&!document.hidden)s.since=Date.now();
      PracticeCalculator.bind(el,s);
      $('rs-save').onclick=()=>{if(!still(s))return;pause();C.go('#/home');};
      $('rs-exit').onclick=()=>{if(!still(s))return;clear(false);render(el);};
      el.querySelectorAll('[data-ropt]').forEach(b=>b.onclick=()=>{
        if(answered||P.picked(s.chosen)||!still(s))return;
        track(s);
        s.chosen=Number(b.dataset.ropt);
        C.recordAnswer(id,s.order[s.chosen],{fromReview:true,session:attempt(s),spent:s.spent});
        persist(s);render(el);StudyWorkbook.showFeedback(el);
      });
      let rated=false;
      function finish(rating){
        if(rated||!answered||!ok&&rating!==0||!still(s))return;
        rated=true;
        const st=C.state.qStats[id],latest=C.state.journal[id]?.at(-1);
        // An old review cannot update the confidence or due date of a newer
        // answer if the learner did another exercise between the two taps.
        if(!st||latest?.[4]!==attempt(s)||!C.state.wrongSrs[id]){
          C.toast('这题另有较新的记录，保留最新进度。');
        }else if(rating===-1){
          delete C.state.wrongSrs[id];C.markRemoved('wrongSrs',id);C.saveState();
          C.toast('已移出错题本');
        }else{
          const uncertain=ok&&rating<2;
          if(ok){
            st.uncertain=uncertain;
            P.markUncertain(C.state,id,uncertain);
            if(uncertain)st.gapAt=st.lastAt;
          }
          // Even a previously long interval returns to one day after a guess.
          if(rating===1)C.state.wrongSrs[id].reps=0;
          if(early&&rating>=2){
            // Looking back ahead of schedule cannot advance a review level.
            Object.assign(C.state.wrongSrs[id],{uncertain,updatedAt:Date.now()});
            C.saveState();
          }else C.sm2Apply(C.state.wrongSrs,id,rating,{uncertain});
          if(rating===0&&!repeat)s.queue.push(id);
        }
        s.idx++;s.chosen=undefined;s.spent=0;
        if(s.idx<s.queue.length){
          s.order=Exam.shuffled(C.Q_MAP[s.queue[s.idx]],C.shuffle);
          persist(s);
        }
        C.updateNavBadges();render(el);
        window.scrollTo({top:0,behavior:'instant'});
      }
      el.querySelectorAll('[data-rrate]').forEach(b=>b.onclick=()=>finish(+b.dataset.rrate));
      if($('rs-remove'))$('rs-remove').onclick=()=>finish(-1);
    }
    return {state,render,start,restore,pause,clear};
  }

  function notebook(C,el,state,start,draw,resume){
    const {tab,part}=state,st=C.state;
    const filter=id=>allowed(C,id)&&(!part||C.Q_MAP[id].part===part);
    const latest=(map)=>Object.keys(map).filter(filter).sort((a,b)=>(map[b].at||map[b])-(map[a].at||map[a]));
    const lists={
      due:C.getDueWrongIds(part).filter(filter),
      all:Object.keys(st.wrongSrs).filter(filter).sort((a,b)=>
        (st.wrongSrs[a].due||'').localeCompare(st.wrongSrs[b].due||'')||
        (st.wrongSrs[b].updatedAt||0)-(st.wrongSrs[a].updatedAt||0)),
      bookmarks:latest(st.bookmarks),
      notes:latest(st.notes||{}).filter(id=>st.notes[id].value?.trim())
    };
    const ids=lists[tab];
    const waiting=StudySeven.analyze(C).waiting.filter(x=>!part||x.part===part).length;
    const quote=StudyBoard.icon;
    const help={
      due:'答错、漏答和没把握的题会在这里提醒你。先闭卷重做，再定下次复习时间。',
      all:'按复习日期排列。展开题目可重看上次选择、逐项解析和笔记。',
      bookmarks:'练习或复盘时收藏的题目，可单独重做或组成一组练习。',
      notes:'每道题的笔记都跟随学习进度保存。可以从这里搜寻、修改和重练。'
    };
    const empty={due:'今天没有到期题',all:'还没有错题记录',bookmarks:'还没有收藏题目',notes:'还没有笔记'};
    const reset=()=>{state.query='';state.status='';state.reason='';};
    const tomorrow=lists.all.map(id=>st.wrongSrs[id].due).find(d=>d>C.todayStr());
    el.innerHTML=`<div class="fade-in stack review-page">
      <div class="board-title">
        <div><span class="eyebrow">闭卷重做 · 间隔复习</span><h1>错题与笔记</h1></div>
        <div class="part-switch" role="group" aria-label="筛选复习领域">
          ${[0,1,2,3,4,5].map(k=>`<button data-rpart="${k}" aria-pressed="${part===k}">${k?'<span>领域 </span>'+k:'全部'}</button>`).join('')}
        </div>
      </div>
      ${current(C)?`<button class="btn" id="rs-resume">继续上次未完成的复习</button>`:''}
      <div class="review-tabs" role="group" aria-label="选择复习记录">
        ${Object.entries(labels).map(([k,name])=>`<button type="button" data-rtab="${k}" aria-pressed="${k===tab}">
          <span>${name}</span><b>${lists[k].length}</b></button>`).join('')}
      </div>
      <section class="card review-head">
        <div class="line-title">
          <h2>${ids.length?(tab==='due'?'今天待复习':labels[tab])+' · '+ids.length+' 题':empty[tab]}</h2>
          ${tab==='due'&&tomorrow?`<span class="badge">下次 ${C.esc(tomorrow)}</span>`:''}
        </div>
        <p>${help[tab]}</p>
        ${ids.length?`<div class="row notebook-actions">
          ${tab==='due'?`<button class="btn primary" id="review-seven">${quote('play',17)} 复习 ${Math.min(7,ids.length)} 题</button>
            ${ids.length>10?'<button class="btn" id="review-ten">先练 10 题</button>':''}
            ${ids.length>7?`<button class="btn" id="start-due">全部 ${ids.length} 题</button>`:''}`:
            `<button class="btn primary" id="drill-bm">${quote('play',17)} 练习 ${Math.min(ids.length,7)} 题</button>
              ${ids.length>7?`<button class="btn" id="drill-all">练习全部 ${ids.length} 题</button>`:''}`}
          ${waiting?`<a class="btn ghost" href="#/practice?mode=transfer&amp;part=${part}">隔日换题 · ${Math.min(7,waiting)} 题</a>`:''}
        </div>`:
          `<div class="row notebook-actions">
            ${waiting?`<a class="btn primary" href="#/practice?mode=transfer&amp;part=${part}">隔日换题 · ${Math.min(7,waiting)} 题</a>`:
              `<a class="btn primary" href="${StudySeven.practiceLink(part)}">${quote('play',17)} 练习 7 题</a>`}
            <a class="btn ghost" href="#/practice?mode=setup&amp;part=${part}">自选练习 ${StudyBoard.arrow()}</a>
          </div>`}
      </section>
      ${ids.length?`<section class="card notebook-search">
        <div class="point-controls">
          <label class="field"><span>搜寻</span>
            <input type="search" id="review-search" maxlength="120" placeholder="题干、考点、题号或笔记" autocomplete="off" value="${C.esc(state.query)}"></label>
          <label class="field"><span>上次作答</span>
            <select id="review-filter">${[['','全部'],['wrong','答错'],['blank','未答'],['unsure','没把握'],['right','答对']].map(([id,label])=>
              `<option value="${id}" ${id===state.status?'selected':''}>${label}</option>`).join('')}</select></label>
          <label class="field"><span>错因</span>
            <select id="review-reason"><option value="">不限</option>
              ${StudyCoach.reasons.map(([label],i)=>`<option value="${i}" ${String(i)===state.reason?'selected':''}>${C.esc(label)}</option>`).join('')}</select></label>
        </div>
        <div class="line-title result-count">
          <span id="review-count" role="status"></span>
          <button class="btn sm ghost" id="review-reset">清除筛选</button>
        </div>
        <button class="btn" id="review-filtered" hidden></button>
      </section>
      <div id="review-items"></div>
      <button class="btn" id="review-more" hidden>再显示 10 题</button>`:''}
    </div>`;
    el.querySelectorAll('[data-rpart]').forEach(b=>b.onclick=()=>{state.part=+b.dataset.rpart;reset();draw();});
    el.querySelectorAll('[data-rtab]').forEach(b=>b.onclick=()=>{state.tab=b.dataset.rtab;reset();draw();});
    if($('rs-resume'))$('rs-resume').onclick=resume;
    if(!ids.length)return;
    function practice(rows,title){
      if(!rows.length||C.hasActiveExam())return;
      C.startPractice(C.shuffle(rows),title,{skipRerender:true});
      C.go('#/practice');
    }
    if($('review-seven'))$('review-seven').onclick=()=>start(ids.slice(0,7));
    if($('review-ten'))$('review-ten').onclick=()=>start(ids.slice(0,10));
    if($('start-due'))$('start-due').onclick=()=>start(ids);
    if($('drill-bm'))$('drill-bm').onclick=()=>practice(C.shuffle(ids).slice(0,7),labels[tab]+'练习');
    if($('drill-all'))$('drill-all').onclick=()=>practice(ids,labels[tab]+'练习');
    function row(id){
      const q=C.Q_MAP[id],w=st.wrongSrs[id],last=st.qStats[id];
      const [type,desc]=when(last),due=w&&(w.due||C.todayStr())<=C.todayStr();
      const why=Number.isInteger(last?.reason)&&StudyCoach.reasons[last.reason]?.[0];
      const note=st.notes?.[id]?.value?.trim();
      const language=st.settings.lang;
      return `<details class="wq" data-review-q="${id}">
        <summary>
          <div class="review-marker">
            <span class="tag p${q.part}">${q.topicId}</span>
            <b>${C.esc(language==='en'?q.conceptEn:q.concept)}</b>
            ${why?`<span class="badge">${C.esc(why)}</span>`:''}
            <span class="badge ${type==='wrong'?'bad':type==='right'?'ok':'amber'}">${desc}</span>
            ${w?`<small>${due?'待复习':'下次 '+C.esc(w.due)}</small>`:''}
            ${StudyBoard.arrow()}
          </div>
          <span class="s">
            <span data-question-text>${C.inlineMd(language==='en'?q.stemEn:q.stemZh)}</span>
            ${tab==='notes'&&note?`<span class="review-note" data-script="fixed">${C.esc(note)}</span>`:''}
          </span>
        </summary>
        <div class="body">
          <p class="faint">${id} · ${last?.attempts||0} 次作答 · 字母按本页顺序显示</p>
          ${StudyWorkbook.reviewStem(C,q)}
          ${StudyWorkbook.compare(C,q,last?.lastAns,true)}
          ${Objectives.feedback(C,q)}
          <div class="row review-tail">
            <button class="btn sm" data-redo-one="${id}">单题重练</button>
            <button class="btn sm" data-variant="${id}">换个情境练</button>
            <a class="btn sm ghost" href="#/learn/${q.topicId}">回看精讲</a>
            ${w&&['due','all'].includes(tab)?`<button class="btn sm ghost" data-rm-wrong="${id}">移出错题本</button>`:''}
            ${tab==='bookmarks'?`<button class="btn sm ghost" data-rm-bm="${id}">取消收藏</button>`:''}
          </div>
        </div>
      </details>`;
    }
    const cache=new Map();
    function keywords(id){
      if(!cache.has(id)){
        const q=C.Q_MAP[id],t=C.TOPIC_MAP[q.topicId];
        const source=[id,q.objectiveId,q.concept,q.conceptEn,q.stemZh,q.stemEn,t.titleZh,t.titleEn,
          ...(q.readings||[]),...q.options.flatMap(o=>[o.zh,o.en]),StudyLanguage.query(st.notes?.[id]?.value||'')];
        cache.set(id,source.join(' ').toLowerCase());
      }
      return cache.get(id);
    }
    function results(){
      const query=StudyLanguage.query(state.query).split(/\s+/).filter(Boolean);
      const active=!!(query.length||state.status||state.reason);
      const shown=ids.filter(id=>{
        const stat=st.qStats[id];
        if(state.status&&when(stat)[0]!==state.status)return false;
        if(state.reason&&String(stat?.reason)!==state.reason)return false;
        return query.every(t=>keywords(id).includes(t));
      });
      $('review-count').textContent=shown.length+' 题';
      const drill=$('review-filtered');
      drill.hidden=!active||!shown.length;
      drill.textContent='练习筛选结果 · '+Math.min(shown.length,7)+' 题';
      drill.onclick=()=>tab==='due'?start(shown.slice(0,7)):practice(shown.slice(0,7),'筛选练习');
      const list=$('review-items');
      list.innerHTML=shown.length?'':'<p class="muted">没有匹配题目，试试清除筛选。</p>';
      let index=0;
      function add(){
        const batch=shown.slice(index,index+10);
        list.insertAdjacentHTML('beforeend',batch.map(row).join(''));
        index+=batch.length;
        $('review-more').hidden=index>=shown.length;
      }
      $('review-more').onclick=add;
      add();
    }
    $('review-items').onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const {redoOne,variant,rmWrong,rmBm}=b.dataset;
      if(redoOne)return st.wrongSrs[redoOne]?start([redoOne]):practice([redoOne],'单题重练');
      if(variant){
        const {ids,later}=StudyWorkbook.remedy(C,[C.Q_MAP[variant]],3);
        if(ids.length)practice(ids,'同考点换题练习');
        else C.toast(later?'已预留新题，明天再试。':'暂时没有合适的题目，请先看精讲。');
      }
      if(rmWrong||rmBm){
        const category=rmWrong?'wrongSrs':'bookmarks';
        delete C.state[category][rmWrong||rmBm];
        C.markRemoved(category,rmWrong||rmBm);C.saveState();C.updateNavBadges();
        C.toast(rmWrong?'已移出错题本':'已取消收藏');draw();
      }
    };
    $('review-items').oninput=e=>{
      if(!e.target.matches('textarea[data-note]'))return;
      cache.delete(e.target.dataset.note);
      const preview=e.target.closest('.wq').querySelector('.review-note');
      if(preview)preview.textContent=e.target.value;
    };
    $('review-search').oninput=e=>{state.query=e.target.value;results();};
    $('review-filter').onchange=e=>{state.status=e.target.value;results();};
    $('review-reason').onchange=e=>{state.reason=e.target.value;results();};
    $('review-reset').onclick=()=>{reset();draw();};
    results();
  }
  return {create,current,valid,link,key};
})();
