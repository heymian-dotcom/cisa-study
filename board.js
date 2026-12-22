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
function logo(){return `<svg aria-hidden="true" width="37" height="37" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#075e58"/><path d="M8 12h13a9 9 0 1 1 0 18H11V12" stroke="#fff" fill="none" stroke-width="3.3" stroke-linecap="round"/><path d="m16 19 4 4L31 10" stroke="#c5f38b" stroke-width="3.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;}
function illustration(){
  return `<svg aria-hidden="true" class="hero-art" viewBox="0 0 350 255" fill="none">
  <defs>
    <linearGradient id="fileFace" x1="20%" y1="5%" x2="100%" y2="100%"><stop stop-color="#fff"/><stop offset="1" stop-color="#dcf6e7"/></linearGradient>
    <linearGradient id="folder" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5cd8b6"/><stop offset="1" stop-color="#168f83"/></linearGradient>
    <linearGradient id="pencil" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ebffc6"/><stop offset=".55" stop-color="#c4ee86"/><stop offset=".56" stop-color="#a0cf59"/><stop offset="1" stop-color="#8dbd45"/></linearGradient>
  </defs>
  <g opacity=".46" stroke="#65d6b6">
    <circle cx="185" cy="139" r="133"/><circle cx="185" cy="139" r="156"/><circle cx="185" cy="139" r="180"/>
    <path stroke-dasharray="2 8" d="M34 171 276 19M97 239 307 93"/>
  </g>
  <path d="M21 208q70-27 143-23l131 15q32 8 0 15l-134 26-136-17q-17-5-4-16Z" fill="#062d2c" opacity=".42"/>
  <g transform="matrix(.98 .13 -.29 .9 113 11)">
    <rect y="12" x="-13" width="162" height="208" rx="14" fill="#00423f"/>
    <rect y="5" x="-13" width="162" height="208" rx="14" fill="url(#folder)"/>
    <rect y="6" x="-13" width="162" height="204" rx="14" stroke="#87ecd0"/>
    <rect y="20" width="137" height="180" rx="6" fill="#9adccc"/>
    <rect y="16" width="137" height="180" rx="6" fill="#c2e9da"/>
    <rect y="11" width="137" height="181" rx="6" fill="url(#fileFace)"/>
    <path d="M34 13Q34 5 43 5h9q3-13 16-13T84 5h10q8 0 8 8v13H34Z" fill="#063e3e"/>
    <path d="M40 19h55" stroke="#3d9384" stroke-width="4" stroke-linecap="round"/>
    <circle cx="68" cy="2" r="4" fill="#78dac0"/>
    <g stroke-linecap="round" stroke-width="5"><path d="M19 47h58" stroke="#187f72"/><path d="M19 59h97" stroke="#b7dcd1"/></g>
    ${[0,1,2].map(i=>`<g transform="translate(19 ${78+i*35})">
      <rect width="18" height="18" rx="4" fill="${i===2?'none':'#b7f17c'}" stroke="${i===2?'#80bfb2':'#b7f17c'}" stroke-width="2"/>
      ${i<2?'<path d="m4 8 4 5 9-12" stroke="#126f5c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>':''}
      <path d="M29 4h${i===1?51:68}M29 15h${i===0?47:58}" stroke="#8fc6b8" stroke-width="5" stroke-linecap="round"/>
    </g>`).join('')}
  </g>
  <g transform="translate(284 80) rotate(37)">
    <rect x="-8" y="-6" width="20" height="125" rx="7" fill="#052d31" opacity=".19"/>
    <path d="m-10 114 10 25 10-25" fill="#f5dfb4"/><path d="m-4 129 4 10 4-10" fill="#123d3a"/>
    <rect x="-10" y="-10" width="20" height="125" rx="2" fill="url(#pencil)"/>
    <rect x="-10" y="-16" width="20" height="18" rx="5" fill="#edffbd"/><path d="M-10 0h20" stroke="#1d7c71" stroke-width="9"/>
  </g>
  <g transform="translate(63 160)"><circle r="30" fill="#12564e" opacity=".3" cy="5"/><circle r="29" fill="#cefa93" stroke="#e9ffc8" stroke-width="2"/><path d="m-11 0 8 8L12-9" stroke="#095951" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
  <path d="m70 31 3 9 9 3-9 3-3 9-3-9-9-3 9-3Zm215 123 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#d4f998"/>
  <circle cx="260" cy="41" r="4" fill="#e2fceb"/><circle cx="26" cy="106" r="3" fill="#91dfbc"/>
  </svg>`;
}

  const K=StudyCalendar;
  const tone=k=>['all','p1','p2','p3'][k];
  const byPart=k=>k?'Part '+k:'三科联练';
  const percent=(n,t)=>!t?'—':Math.round(n*100/t)+'%';
  const mock=(k,mode='')=>'#/practice?mode=mock&part='+k+(mode?'&paper='+mode:'');
  const arrow=()=>'<span aria-hidden="true" class="chev">›</span>';
  const dates=['日','一','二','三','四','五','六'];
  function selector(k){
    return `<div class="part-switch" role="group" aria-label="练习范围">${[0,1,2,3].map(i=>
      `<button data-scope="${i}" aria-pressed="${i===k}">${i?'P'+i:'三科联练'}</button>`).join('')}</div>`;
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
    return `<section class="card day-card">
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
    return Object.entries(StudySeven.split(C,m)).filter(([,n])=>n).map(([i,n])=>`<span>P${i} · ${n} 题</span>`).join('');
  }
  function start(C,a,I){
    const d=StudyPathView.describe(C,I.now,I);
    const note={rest:'休息日，有空再学',before:'计划尚未开始，可以先学'}[a.now.type];
    return `<section class="start-panel">
      ${illustration()}
      <div class="start-copy"><div class="start-kicker">${icon('stack',16)} ${C.esc(note||d.kicker)}</div>
        <h2 ${d.title.length>11?'class="long"':''}>${C.esc(d.title)}</h2><p class="start-breakdown">${C.esc(d.sub)}</p>
        <div class="start-controls"><a href="${d.href}" id="begin-today" class="btn jump">${icon('play',17)}${d.button}</a>
          <a class="white-link" href="#/practice?mode=setup&part=${I.focus}">自选练习</a></div>
      </div>
    </section>`;
  }
  function jump(href,ico,title,sub,kind=''){
    return `<a class="card shortcut ${kind}" href="${href}"><span class="tile-badge">${icon(ico,21)}</span>
      <div><b>${title}</b><small>${sub}</small></div>${arrow()}</a>`;
  }
  function track(C,m,row,x){
    const k=row.part,t=m.parts[k],p=C.PART_MAP[k],n=p.topicIds.length;
    const date=row.cfg.exam;
    const count=p.topicIds.reduce((a,id)=>a+C.TOPIC_MAP[id].objectiveIds.length,0);
    return `<section class="card course ${tone(k)}">
      <div class="line-title"><span class="part-label">Part ${k}</span><small>${row.cfg.done?'已完成':date?C.esc(date):p.questions+' 题 · '+p.minutes+' 分钟'}</small></div>
      <h3><a href="#/learn?part=${k}">${C.esc(p.titleZh)}</a></h3>
      <a class="syllabus-progress" href="${Objectives.href(k)}"><span>已练考纲细项</span><b>${t.objectives} / ${count}</b>
      <span class="board-meter"><i style="width:${100*t.objectives/count}%"></i></span></a>
      <p class="metrics">新题首答 <b>${percent(t.confident,t.first)}</b><span>精讲 <b>${StudyPathView.readIn(C,x)}/${n}</b></span><span>通过检测 <b>${StudyPathView.passed(x)}/${x.mods.length}</b></span></p>
      <div class="row"><a class="btn sm tone-button" href="${StudySeven.practiceLink(k)}">练 7 题</a>
        <a class="btn sm ghost" href="${mock(k)}">限时模考</a></div></section>`;
  }
  function home(C,el){
    const k=C.state.settings.focusPart||0,m=StudySeven.analyze(C),a=K.build(C,m,k),I=StudyPath.build(C,m);
    const date=C.parseDate(a.today),due=C.getDueWrongIds(k).length;
    const count=Object.keys(C.state.wrongSrs).filter(id=>!k||C.Q_MAP[id].part===k).length;
    const checks=m.waiting.filter(x=>!k||x.part===k).length;
    const active=k||StudyCoach.focus(C);
    const report=m.parts[k];
    el.innerHTML=`<div id="coach" class="today-view fade-in">
      <div class="board-title"><div><small>${date.getMonth()+1} 月 ${date.getDate()} 日　星期${dates[date.getDay()]}</small>
        <h1>今日学习</h1></div>${selector(k)}</div>
      ${StudyPathView.notice(C,I)}
      ${StudyReview.link(C)}
      ${StudyRounds.links(C,true)}
      <div class="start-grid">${start(C,a,I)}${status(C,a,I)}</div>
      ${StudyPathView.strip(C,I,a.plan,a.end)}
      <div class="shortcuts">
        ${jump('#/review?part='+k,'review','错题巩固',count+' 题待巩固 · '+due+' 题到期','amber-tone')}
        ${jump(mock(active,'sprint'),'clock','限时短测','P'+active+' · 25 题 · 30 分钟','blue-tone')}
        ${jump(checks?'#/practice?mode=transfer&part='+k:StudyGuide.path(active),'stack',checks?'隔日换题':'易混考点',checks?checks+' 个判断待验证':'换个情境，辨清关键差别')}
      </div>
      <div class="line-title part-heading"><h2>三科进度</h2><a href="#/plan?tab=stats">学习报告 ${arrow()}</a></div>
      <div class="course-grid">${a.all.map(row=>track(C,m,row,I.parts[row.part-1])).join('')}</div>
      <div class="metric-key">新题首答按第一次见到并作答的练习题计算，猜对不计入答对数。${report.checks?'近 28 天隔日换题答对 '+report.verified+' / '+report.checks+' 题。':''}</div>
    </div>`;
    bindSelector(C,el);
  }

  const tabs=[
    ['home','今日','home'],['practice','刷题','pen'],['mock','模考','exam'],['review','错题','review'],['plan','计划','plan']
  ];
  function nav(C,key){
    const active=key==='practice'?C.trainingTab?.()||'practice':key;
    const part=C.state.settings.focusPart||0;
    const urls={home:'#/home',practice:'#/practice?mode=setup&part='+part,
      mock:mock(C.state.settings.examPart||part||StudyCoach.focus(C)),review:'#/review',plan:'#/plan'};
    const due=C.getDueWrongIds().length;
    const html=tabs.map(([k,label,id])=>`<a href="${urls[k]}" ${active===k?'aria-current="page" class="active"':''}>
        ${icon(id)}<span>${label}</span>${k==='review'&&due?`<i title="有到期题目" aria-label="${due} 题到期"></i>`:''}</a>`).join('');
    for(const id of ['side-nav','tabbar']){
      const element=document.getElementById(id);
      if(element.dataset.state!==html){element.innerHTML=html;element.dataset.state=html;}
    }
    document.querySelector('.book-link')?.classList.toggle('active',['learn','cards'].includes(key));
  }
  function settings(C){
    const s=C.state.settings;
    const root=C.openModal(`<div class="preferences stack">
      <div class="line-title"><h2>学习设置</h2><button type="button" class="btn sm" id="prefs-close">完成</button></div>
      <div><h3>显示大小</h3>
        <div class="seg">${[['normal','标准'],['large','大'],['xl','特大']].map(([mode,name])=>
          `<button class="${(s.scale||'normal')===mode?'on':''}" data-scale="${mode}" aria-pressed="${(s.scale||'normal')===mode}">${name}</button>`).join('')}</div>
        <p class="sample-size">内部审计如何评价风险管理？</p>
      </div>
      <div class="row"><button class="btn" id="prefs-lang">${icon('globe')} 语言与繁简</button>
        <button class="btn" id="prefs-theme">明暗主题</button></div>
      <hr class="sep">
      <div class="links-list">
        <a href="${StudyPathView.home}">${icon('goal')} 学习路线 ${arrow()}</a>
        <a href="#/plan">${icon('plan')} 每周计划与考试日期 ${arrow()}</a>
        <a href="#/plan?tab=stats" id="prefs-backup">${icon('save')} 进度备份及跨设备同步 ${arrow()}</a>
        <a href="#/learn?part=${StudyCoach.focus(C)}">${icon('book')} 教材与考纲 ${arrow()}</a>
        <a href="#/cards?tab=glossary">${icon('search')} 中英术语表 ${arrow()}</a>
      </div>
      <p><b data-copy-offline>${C.esc(document.getElementById('offline-state')?.textContent||'')}</b></p>
      <p class="faint">学习记录储存在本机。清除浏览器资料或换设备前，请先导出备份。</p>
      ${StudyCoach.method()}</div>`);
    root.querySelector('#prefs-close').onclick=C.closeModal;
    root.querySelector('#prefs-lang').onclick=()=>C.cycleLang();
    root.querySelector('#prefs-theme').onclick=C.toggleTheme;
    root.querySelectorAll('[data-scale]').forEach(b=>b.onclick=()=>{
      C.state.settings.scale=b.dataset.scale;
      C.touchSettings();C.saveState();C.applyTheme();
      root.querySelectorAll('[data-scale]').forEach(other=>{
        other.classList.toggle('on',other===b);other.setAttribute('aria-pressed',other===b);
      });
    });
    root.querySelectorAll('a[href^="#/"]').forEach(a=>a.onclick=()=>{
      C.closeModal();
      if(a.id==='prefs-backup')requestAnimationFrame(()=>document.getElementById('exp-json')?.scrollIntoView({block:'center'}));
    });
  }
  function shell(C){
    document.querySelector('.study-brand').innerHTML=logo()+'<b>CIA <span>备考通</span></b>';
    document.querySelector('.book-link').innerHTML=icon('book',19)+'<b>教材</b>';
    const prefs=document.querySelector('.prefs-link');
    prefs.innerHTML=icon('settings',20);
    prefs.onclick=()=>settings(C);
  }
  function theme(button,mode,label){
    const paths=mode==='dark'?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5L19 19m0-14-1.5 1.5m-11 11L5 19"/>':
      '<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>';
    button.innerHTML=`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8">${paths}</svg>`;
    button.setAttribute('aria-label','切换到'+label);
    button.setAttribute('title','切换到'+label);
  }
  return {home,nav,settings,shell,theme,arrow,mock,selector,bindSelector,byPart,icon,splitText};
})();
