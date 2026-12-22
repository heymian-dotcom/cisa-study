// Shared visuals from the study lab. No external fonts, icons or image requests.
window.StudyBoard=(()=>{
  'use strict';
const paths={
 home:'<path d="M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z"/>',
 pen:'<path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m10 14 1-4 8-8 3 3-8 8-4 1Z"/>',
 exam:'<rect x="5" y="4.5" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1.5" fill="var(--surface)"/><path d="M9 11h6m-6 4h4"/>',
 review:'<path d="M5 20V4a2 2 0 0 1 2-2h12v20H7a2 2 0 0 1 0-4h12M10 9l2 2 3-4"/>',
 plan:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>',
 book:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/>',
 settings:'<path d="M4 6h6m4 0h6M4 12h11m4 0h1M4 18h1m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
 clock:'<circle cx="12" cy="12" r="9.3"/><path d="M12 6v6l4 2"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
 save:'<path d="M6 21V5q0-2 2-2h8q2 0 2 2v16l-6-4Z"/>',
 spark:'<path d="m10 3 2.3 6.5L19 12l-6.7 2.5L10 21l-2.3-6.5L1 12l6.7-2.5Zm9-1v6m-3-3h6m-3 12v4m-2-2h4"/>',
 stack:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
 chart:'<path d="M4 20V9m6 11V4m6 16v-7m5 7V7"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
 goal:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 note:'<path d="M5 3h14v12l-6 6H5Zm8 18v-6h6M8 8h8m-8 4h4"/>',
 lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
 globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v12h1"/>',
 play:'<path fill="currentColor" stroke="none" d="M6 4a1.2 1.2 0 0 1 1.8-1l13 8a1.2 1.2 0 0 1 0 2l-13 8A1.2 1.2 0 0 1 6 20Z"/>',
 calc:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 6h6m-6 5h.2m2.8 0h.2m2.8 0h.2M9 15h.2m2.8 0h.2m2.8 0h.2M9 18h.2m2.8 0h.2m2.8 0h.2"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2m0 3v.1"/>'
};
function icon(name,n=20){return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[name]||''}</svg>`;}
function logo(){return `<svg aria-hidden="true" width="37" height="37" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#1d3f8f"/><path d="M20 7.5 31 11v8.5c0 6.6-4.6 11-11 13.5-6.400-2.500-11-6.900-11-13.500V11Z" stroke="#fff" fill="none" stroke-width="2.800" stroke-linejoin="round"/><path d="m14.500 19.500 4 4L27 14" stroke="#ffd166" stroke-width="3.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;}
  const K=StudyCalendar;
  const byPart=k=>k?'领域 '+k:'五域联练';
  const mock=(k,mode='')=>'#/practice?mode=mock'+(mode?'&paper='+mode:'');
  const arrow=()=>'<span aria-hidden="true" class="chev">›</span>';
  const dates=['日','一','二','三','四','五','六'];
  function selector(k){
    return `<div class="part-switch" role="group" aria-label="练习范围">${[0,1,2,3,4,5].map(i=>
      `<button data-scope="${i}" aria-pressed="${i===k}" ${i?'aria-label="领域 '+i+'"':''}>${i?'<span>领域 </span>'+i:'五域联练'}</button>`).join('')}</div>`;
  }
  function bindSelector(C,el,select){
    el.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{
      const k=+b.dataset.scope;
      if(k===C.state.settings.focusPart&&b.getAttribute('aria-pressed')==='true')return;
      C.state.settings.focusPart=k;
      C.touchSettings();
      C.saveState();
      if(select)select(k);
      else C.rerender({preserveScroll:true});
    });
  }
  function weekRow(C,a){
    const first=StudyProgress.addDay(a.today,1-K.weekday(a.today));
    return `<div class="week-row" aria-label="本周作答">${Array.from({length:7},(_,i)=>{
      const d=StudyProgress.addDay(first,i),info=C.state.activity[d];
      const done=!!(info?.q||info?.lessons);
      const cur=d===a.today,isExam=a.blocked.has(d);
      return `<span class="${cur?'current ':''}${done?'studied':''}" aria-label="${d} · ${info?.q||0} 题">
        <small>${cur?'今':dates[(i+1)%7]}</small><b>${done?icon('check',16):isExam?'考':+d.slice(-2)}</b></span>`;
    }).join('')}</div>`;
  }
  function status(C,a,I){
    return `<section class="day-card">
      <div class="line-title"><h2>今日进度</h2><a href="#/plan">学习计划 ${arrow()}</a></div>
      ${StudyPathView.ticks(C,I)}
      ${weekRow(C,a)}
      <p class="day-count">今天已答 ${a.studied} 题</p>
    </section>`;
  }
  function splitText(C,m,k){
    if(k){
      const s=m.parts[k];
      return C.PART_MAP[k].titleZh+' · 已练 '+s.topics+' / '+C.PART_MAP[k].topicIds.length+' 个考点';
    }
    return Object.entries(StudySeven.split(C,m)).filter(([,n])=>n).map(([i,n])=>`<span>领域 ${i} · ${n} 题</span>`).join('');
  }
  // The page title is the next step itself, so one glance says what to do.
  function start(C,a,I){
    const d=StudyPathView.describe(C,I.now,I),date=C.parseDate(a.today);
    const note={rest:'休息日，有空再学',before:'计划尚未开始，可以先学'}[a.now.type];
    return `<section class="now">
      <p class="now-date">${date.getMonth()+1} 月 ${date.getDate()} 日　星期${dates[date.getDay()]}</p>
      <h1 ${d.title.length>11?'class="long"':''}>${C.esc(d.title)}</h1>
      <p class="now-text">${C.esc(d.sub)}</p>
      <p class="now-note">${C.esc(note||d.kicker)}</p>
      <div class="now-go"><a href="${d.href}" id="begin-today" class="btn primary">${d.button}</a>
        <a href="#/practice?mode=setup&part=${C.state.settings.focusPart||0}">自选练习</a></div>
    </section>`;
  }
  function jump(href,title,sub){
    return `<a class="shortcut" href="${href}"><b>${title}</b><small>${sub}</small>${arrow()}</a>`;
  }
  function track(C,m,p){
    const k=p.part,done=m.parts[k].objectives;
    const count=p.topicIds.reduce((a,id)=>a+C.TOPIC_MAP[id].objectiveIds.length,0);
    return `<li class="course"><span class="course-n" aria-hidden="true">${k}</span>
      <h3><a href="#/learn?part=${k}" aria-label="领域 ${k} ${C.esc(p.titleZh)}">${C.esc(p.titleZh)}</a></h3>
      <a class="syllabus-progress" href="${Objectives.href(k)}" aria-label="领域 ${k} 已练学习要点 ${done} / ${count}">
        <span class="board-meter"><i style="width:${100*done/count}%"></i></span><b>${done} / ${count}</b></a>
      <a class="course-go" href="${StudySeven.practiceLink(k)}" aria-label="领域 ${k} 练 7 题">练 7 题</a></li>`;
  }
  function home(C,el){
    const k=0,m=StudySeven.analyze(C),a=K.build(C,m),I=StudyPath.build(C,m);
    const due=C.getDueWrongIds(k).length;
    const count=Object.keys(C.state.wrongSrs).length;
    const checks=m.waiting.length;
    const active=StudyCoach.focus(C);
    el.innerHTML=`<div id="coach" class="today-view fade-in">
      ${StudyPathView.notice(C,I)}
      ${StudyReview.link(C)}
      ${StudyRounds.links(C,true)}
      <div class="start-grid">${start(C,a,I)}${status(C,a,I)}</div>
      ${StudyPathView.strip(C,I,a.plan,a.end)}
      <nav class="shortcuts" aria-label="其他练习">
        ${jump('#/review?part='+k,'错题巩固',count+' 题待巩固 · '+due+' 题到期')}
        ${jump(mock(active,'sprint'),'限时短测','25 题 · 40 分钟')}
        ${jump(checks?'#/practice?mode=transfer&part='+k:StudyGuide.path(active),checks?'隔日换题':'易混考点',checks?checks+' 个判断待验证':'换个情境，辨清关键差别')}
      </nav>
      <section class="courses">
        <div class="line-title"><h2>五个领域 <small>已练学习要点</small></h2><a href="#/plan?tab=stats">学习报告 ${arrow()}</a></div>
        <ol class="course-list">${C.PARTS.map(p=>track(C,m,p)).join('')}</ol>
      </section>
    </div>`;
  }

  const tabs=[
    ['home','今日','home'],['practice','刷题','pen'],['mock','模考','exam'],['review','错题','review'],['plan','计划','plan']
  ];
  function nav(C,key){
    const active=key==='practice'?C.trainingTab?.()||'practice':key;
    const part=C.state.settings.focusPart||0;
    const urls={home:'#/home',practice:'#/practice?mode=setup&part='+part,
      mock:mock(0),review:'#/review',plan:'#/plan'};
    const due=C.getDueWrongIds().length;
    const html=tabs.map(([k,label,id])=>`<a href="${urls[k]}" ${active===k?'aria-current="page" class="active"':''}>
        ${icon(id)}<span>${label}</span>${k==='review'&&due?`<i title="有到期题目" aria-label="${due} 题到期"></i>`:''}</a>`).join('');
    for(const id of ['side-nav','tabbar']){
      const element=document.getElementById(id);
      if(element.dataset.state!==html){element.innerHTML=html;element.dataset.state=html;}
    }
    document.querySelector('.book-link')?.classList.toggle('active',['learn','cards'].includes(key));
    document.getElementById('ai-link')?.classList.toggle('active',key==='ai');
  }
  function settings(C){
    const s=C.state.settings;
    const root=C.openModal(`<div class="preferences stack">
      <div class="line-title"><h2>学习设置</h2><button type="button" class="btn sm" id="prefs-close">完成</button></div>
      <div><h3>显示大小</h3>
        <div class="seg" role="group" aria-label="显示大小">${[['normal','标准'],['large','大'],['xl','特大']].map(([mode,name])=>
          `<button class="${(s.scale||'normal')===mode?'on':''}" data-scale="${mode}" aria-pressed="${(s.scale||'normal')===mode}">${name}</button>`).join('')}</div>
        <p class="sample-size">审计师怎样评价访问控制？</p>
      </div>
      <div><h3>外观</h3>
        <div class="seg" role="group" aria-label="外观">${[['auto','跟随系统'],['light','浅色'],['dark','深色']].map(([mode,name])=>
          `<button class="${s.theme===mode?'on':''}" data-theme-choice="${mode}" aria-pressed="${s.theme===mode}">${name}</button>`).join('')}</div>
      </div>
      <div class="row"><button class="btn" id="prefs-lang">${icon('globe')} 语言与繁简</button></div>
      <hr class="sep">
      <div class="links-list">
        <a href="${StudyPathView.home}">${icon('goal')} 学习路线 ${arrow()}</a>
        <a href="#/plan">${icon('plan')} 每周计划与考试日期 ${arrow()}</a>
        <a href="#/plan?tab=stats" id="prefs-backup">${icon('save')} 进度备份及跨设备同步 ${arrow()}</a>
        <a href="#/learn?part=${StudyCoach.focus(C)}">${icon('book')} 教材与考纲 ${arrow()}</a>
        <a href="#/cards?tab=glossary">${icon('search')} 中英术语表 ${arrow()}</a>
        ${StudyAI.possible?`<a href="#/ai">${icon('spark')} AI 导师（私人，需要登录） ${arrow()}</a>`:''}
        <button type="button" id="prefs-library">${icon('note')} 准则与框架资料库 ${arrow()}</button>
      </div>
      <p><b data-copy-offline>${C.esc(document.getElementById('offline-state')?.textContent||'')}</b></p>
      <p class="faint">学习记录储存在本机。清除浏览器资料或换设备前，请先导出备份。</p>
      ${StudyCoach.method()}</div>`);
    root.querySelector('#prefs-close').onclick=C.closeModal;
    root.querySelector('#prefs-lang').onclick=()=>C.cycleLang();
    root.querySelector('#prefs-library').onclick=()=>StudyLibrary.open(C);
    const choice=(name,set)=>{
      const all=root.querySelectorAll(name);
      all.forEach(b=>b.onclick=()=>{
        set(b);
        all.forEach(other=>{other.classList.toggle('on',other===b);other.setAttribute('aria-pressed',other===b);});
      });
    };
    choice('[data-scale]',b=>{C.state.settings.scale=b.dataset.scale;C.touchSettings();C.saveState();C.applyTheme();});
    // The theme stays on this device, so it does not mark the settings as changed.
    choice('[data-theme-choice]',b=>{C.state.settings.theme=b.dataset.themeChoice;C.saveState({silent:true});C.applyTheme();});
    root.querySelectorAll('a[href^="#/"]').forEach(a=>a.onclick=()=>{
      C.closeModal();
      if(a.id==='prefs-backup')requestAnimationFrame(()=>document.getElementById('exp-json')?.scrollIntoView({block:'center'}));
    });
  }
  function shell(C){
    document.querySelector('.study-brand').innerHTML=logo()+'<b>CISA <span>备考通</span></b>';
    document.querySelector('.book-link').innerHTML=icon('book',19)+'<b>教材</b>';
    const prefs=document.querySelector('.prefs-link');
    prefs.innerHTML=icon('settings',20);
    prefs.onclick=()=>settings(C);
    StudyTutor.link();
  }
  return {home,nav,settings,shell,arrow,mock,selector,bindSelector,byPart,icon,splitText};
})();
