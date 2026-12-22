// User-controlled portable backups never include sync configuration or tokens.
(function(root){
  'use strict';
  const inputKey='cia-study-v3',labDraft='cia-study-current-v3',marker='cia_study_v3_migrated';
  const PRACTICE='cia_practice_v1',EXAM='cia_exam_v2';
  function download(name,payload){
    const blob=new Blob([typeof payload==='string'?payload:JSON.stringify(payload)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.download=name+'.json';a.href=url;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  const exportCopy=C=>download('cia-study-backup-'+C.todayStr(),C.state);
  function warn(C,message,original=''){
    const bar=document.getElementById('storage-status');
    if(!bar)return;
    bar.hidden=!message;
    bar.innerHTML=message?`<div class="warning"><span>${C.esc(message)}</span>
      <button class="btn sm" id="safe-export">导出当前进度</button>
      ${original?'<button class="btn sm" id="preserve-original">下载未识别的原档</button>':''}</div>`:'';
    if(!message)return;
    bar.querySelector('#safe-export').onclick=()=>exportCopy(C);
    if(original)bar.querySelector('#preserve-original').onclick=()=>download('cia-original-'+C.todayStr(),original);
  }
  function pendingDraft(C,d){
    if(!d)return '';
    try{
      const name=d.kind==='mock'?EXAM:PRACTICE;
      if(localStorage.getItem(name)||C.hasActivePracticeOrMock?.())return '本机已有一组练习，保留本机草稿。';
      if(d.startedAt<=C.state.meta.resetAt)return '旧草稿早于最近一次重置，已保留在原档。';
      localStorage.setItem(name,JSON.stringify(d));
      return '旧版未完成的一组已存好。';
    }catch{return '本机空间不足，草稿仍在原档。';}
  }
  function migrate(C){
    try{
      const raw=localStorage.getItem(inputKey);
      if(!raw||localStorage.getItem(marker)||C.state.meta.resetAt||C.storageBlocked())return;
      const state=JSON.parse(raw);
      const current=JSON.parse(localStorage.getItem(labDraft)||'null');
      const lab=StudyProgress.read({data:state,inProgress:current},C);
      if(state.version!==3)return;
      const merged=C.state.meta.updatedAt||Object.keys(C.state.qStats).length||Object.keys(C.state.bookmarks).length ?
        C.mergeStates(C.state,lab.state):lab.state;
      if(!C.setState(merged))return;
      const note=pendingDraft(C,lab.pending);
      localStorage.setItem(marker,String(Date.now()));
      C.toast('已合并旧版记录，原档保留。'+note);
    }catch{
      warn(C,'旧版原档已保留，暂时未能自动合并。请在计划页检查备份。');
    }
  }
  // Manual merge is additive even when either backup predates an account
  // reset. A deliberate file import is distinct from background sync.
  function merged(C,incoming){
    const a=C.state,b=incoming;
    const withoutReset=x=>({...x,meta:{...x.meta,resetAt:0}});
    const out=C.mergeStates(withoutReset(a),withoutReset(b));
    out.meta.resetAt=a.meta.resetAt;
    return out;
  }
  function stats(st){
    return {
      '作答次数':Object.values(st.qStats).reduce((n,q)=>n+q.attempts,0),'计时记录':st.mockHistory.length,
      '收藏题目':Object.keys(st.bookmarks).length,'已读考点':Object.keys(st.lessonsDone).filter(id=>!StudyPath.PRIMERS.includes(id)).length,
      '错题记录':Object.keys(st.wrongSrs).length,'笔记':Object.values(st.notes||{}).filter(v=>v.value).length
    };
  }
  function inspect(C,name,backup){
    const before=stats(C.state),after=stats(merged(C,backup.state));
    const root=C.openModal(`<h3>核对学习记录</h3><p class="muted import-filename">${C.esc(name)}</p>
      <div class="import-compare">${Object.keys(before).map(k=>`<div><span>${k}</span><b>${before[k]} → ${after[k]}</b></div>`).join('')}</div>
      <p>合并保留现有作答，同一次记录只计算一次。学习设置与笔记以最近修改为准。计时草稿和同步凭证单独保留在本机。</p>
      ${backup.pending?'<p class="muted">检测到旧版草稿。如本机已有练习，将保留本机草稿。</p>':''}
      <div class="row"><button class="btn primary" id="import-combine">合并记录</button><button class="btn" id="import-cancel">取消</button></div>
      <details class="skill-tip"><summary>其他还原方式</summary>
        <p>只保留档案内的进度，会替换本机学习记录。先下载本机备份，已启用的同步仍会合并云端资料。</p>
        <button class="btn danger" id="import-replace">备份并替换本机进度</button></details>`);
    root.querySelector('#import-cancel').onclick=C.closeModal;
    function apply(replace){
      if(C.hasActiveExam())return;
      if(replace)exportCopy(C);
      const result=replace?backup.state:merged(C,backup.state);
      if(!C.acceptBackup(result)){
        C.toast('本机空间不足，未能储存，请导出当前进度。');return;
      }
      if(replace)C.clearStudySessions();
      const message=pendingDraft(C,backup.pending);
      C.closeModal();C.applyTheme();C.applyLangButtons();
      if(backup.pending?.kind==='mock'&&C.restoreExam())C.go('#/practice');
      else C.rerender({preserveScroll:true});
      C.toast((replace?'已还原本机记录。':'学习记录已合并。')+message);
    }
    root.querySelector('#import-combine').onclick=()=>apply(false);
    root.querySelector('#import-replace').onclick=()=>apply(true);
  }
  function bind(C){
    document.getElementById('exp-json').onclick=()=>{exportCopy(C);C.toast('已导出学习记录备份');};
    document.getElementById('imp-json').onchange=async e=>{
      const file=e.target.files?.[0];
      if(!file)return;
      e.target.value='';
      try{
        if(file.size>30*1024*1024)throw Error('请选择小于 30 MB 的学习备份。');
        const data=JSON.parse(await file.text());
        const backup=StudyProgress.read(data,C);
        if(!C.hasActiveExam())inspect(C,file.name,backup);
      }catch{C.toast('未能读取 CIA 备份，原有记录未变。');}
    };
  }
  function note(C,id){
    const text=C.state.notes?.[id]?.value||'';
    return `<details class="skill-tip diary"><summary>我的笔记 <small>${text?'已记录':'选填'}</small></summary>
      <label>哪个条件改变了判断？<textarea rows="3" maxlength="3000" data-note="${C.esc(id)}" spellcheck="false">${C.esc(text)}</textarea></label>
      <span class="faint" role="status">会自动储存，最多 3,000 字</span></details>`;
  }
  function init(C){
    document.addEventListener('input',e=>{
      const field=e.target.closest('textarea[data-note]');
      if(!field||C.hasActiveExam()||!Object.hasOwn(C.Q_MAP,field.dataset.note))return;
      const id=field.dataset.note;
      const value=field.value.slice(0,3000);
      (C.state.notes||={})[id]={at:Date.now(),value};
      const ok=C.saveState(),d=field.closest('.diary');
      d.querySelector('summary small').textContent=value?'已记录':'选填';
      d.querySelector('[role="status"]').textContent=ok?(value?'已储存 · '+value.length+' / 3,000':'已删除笔记'):'本机储存失败，请先导出备份';
      for(const other of document.querySelectorAll('textarea[data-note]')){
        if(other!==field&&other.dataset.note===id)other.value=value;
      }
    });
  }
  root.StudyNotebook={note,init,migrate,bind,warn,exportCopy,merged,download,EXAM,PRACTICE};
})(globalThis);
