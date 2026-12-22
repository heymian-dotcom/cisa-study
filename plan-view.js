// One plan with a shared weekly rhythm and an optional date for each part.
window.StudyPlanView=(()=>{
  'use strict';
  const K=StudyCalendar,B=StudyBoard,P=StudyProgress;
  const labels=['','一','二','三','四','五','六','日'];
  const short=d=>d.slice(5).replace('-','/');
  const opt=(k,value,name)=>`<option value="${k}" ${k===value?'selected':''}>${name}</option>`;
  const label=k=>k?'Part '+k:'三科一起准备';
  const report=id=>'#/practice?report='+encodeURIComponent(id);
  const link=(href,name,cls='btn sm')=>`<a class="${cls}" href="${href}">${name}</a>`;
  const pct=(n,t)=>t?Math.round(n/t*100)+'%':'—';
  function controls(C,a){
    const p=a.plan,t=a.today,max=P.addDay(t,730),next=P.addDay(t,1);
    const goals=[...new Set([7,10,14,15,20,21,28,30,35,42,50,p.goal])].filter(Boolean).sort((x,y)=>x-y);
    const min=5,limit=600;
    const input=(x,attrs)=>`<input type="date" ${attrs} min="${next}" max="${max}" value="${x.exam}" />`;
    return `<section class="card study-settings">
      <div class="line-title"><h2>我的安排</h2><span class="faint autosave">自动储存</span></div>
      <div class="plan-fields">
        <label class="field">备考范围<select id="pl-scope">${[0,1,2,3].map(k=>opt(k||'all',a.k||'all',label(k))).join('')}</select></label>
        <label class="field">${a.k?'考试日期':'共同目标日'}（选填）${input(p,'id="pl-date"')}</label>
        <label class="field">备考周数<input type="number" id="pl-weeks" min="1" max="104" inputmode="numeric" value="${p.weeks}" ${p.exam?'disabled':''}></label>
        <label class="field">每天学习时间（分钟）<input id="pl-minutes" type="number" inputmode="numeric" min="${min}" max="${limit}" value="${p.minutes}"></label>
        <label class="field">每周学习天数<select id="pl-days">${labels.map((_,i)=>i?opt(i,p.days.length,'每周 '+i+' 天'):'').join('')}</select></label>
        <label class="field">每日题量<select id="pl-goal">${opt(0,p.goal||0,'按时间估算 · '+a.pace.auto+' 题')}${goals.map(n=>opt(n,p.goal,n+' 题')).join('')}</select></label>
      </div>
      <div class="study-days" role="group" aria-label="选择学习日">${labels.map((d,i)=>i?
        `<button type="button" data-day="${i}" aria-pressed="${p.days.includes(i)}">周${d}</button>`:'').join('')}</div>
      <p class="tiny">${p.exam?'已按指定日期排期。清空日期后可按周数调整。':'未定日期，暂按 '+p.weeks+' 周安排。'}${p.goal?'已固定每日题量。':'题量按学习时间估算。读精讲的日子会少做几题。'}</p>
      <div class="plan-dates">${a.all.filter(x=>!a.k||x.part===a.k).map(x=>`<div class="date-line p${x.part}">
        <span class="part-label">Part ${x.part}</span>
        <span class="cal-course">${C.esc(C.PART_MAP[x.part].titleZh)}</span>
        ${a.k?'':`<label>考试日 ${input(x.cfg,'data-cal-exam="'+x.part+'" aria-label="Part '+x.part+' 考试日期"')}</label>`}
        <label class="done-check"><input type="checkbox" data-cal-done="${x.part}" ${x.cfg.done?'checked':''}>已通过</label>
        ${x.cfg.exam&&x.end<t&&!x.cfg.done?'<small>请核对考期</small>':''}
      </div>`).join('')}</div>
      <div class="line-title reset-plan"><span>起点 ${p.start} · ${p.days.length} 天 / 周</span>
        <button class="btn sm" id="pl-reset-start">从今天重新排期</button></div>
      <p class="tiny">分科考期优先。标记已通过后，三科联练不再安排该科，作答记录仍会保留。</p>
    </section>`;
  }
  function bind(C,el,a,draw){
    const $=id=>el.querySelector('#'+id);
    function change(k,value,primary=true,text='已更新学习计划'){
      const y=window.scrollY;
      if(!K.set(C,k,value,primary))return;
      draw();
      window.scrollTo(0,y);
      C.toast(text);
    }
    function date(field,k,primary){
      const exam=field.value,old=K.config(C,k,a.today);
      if((exam&&!P.validDay(exam))||!field.checkValidity()){
        field.value=old.exam||'';
        C.toast('请选择明天起两年内的日期，或清空日期。');return;
      }
      const update={exam};
      if(exam&&old.start>=exam||!exam&&P.addDay(old.start,old.weeks*7)<=a.today)update.start=a.today;
      change(k,update,primary);
    }
    $('pl-scope').onchange=e=>change(+e.target.value||0,{});
    $('pl-date').onchange=e=>date(e.target,a.k,true);
    $('pl-days').onchange=e=>change(a.k,{days:K.weekdays(+e.target.value)});
    $('pl-goal').onchange=e=>change(a.k,{goal:+e.target.value});
    for(const key of ['minutes','weeks']){
      $('pl-'+key).onchange=e=>{
        const x=e.target,n=+x.value;
        if(!x.value||!x.checkValidity()||!Number.isInteger(n)){
          x.value=a.plan[key];C.toast('请填 '+x.min+' 至 '+x.max+' 之间的整数。');return;
        }
        change(a.k,{[key]:n});
      };
    }
    $('pl-reset-start').onclick=()=>{
      const reset={start:a.today};
      if(a.plan.exam<=a.today)reset.exam='';
      change(a.k,reset,true,'已重新排期，学习记录保持不变。');
    };
    el.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{
      const d=+b.dataset.day,picked=a.plan.days;
      if(picked.length===1&&picked[0]===d){C.toast('请至少选择一个学习日。');return;}
      change(a.k,{days:picked.includes(d)?picked.filter(x=>x!==d):[...picked,d]});
    });
    el.querySelectorAll('[data-cal-exam]').forEach(x=>x.onchange=()=>date(x,+x.dataset.calExam,false));
    el.querySelectorAll('[data-cal-done]').forEach(x=>x.onchange=()=>change(+x.dataset.calDone,{done:x.checked},false));
    const timeline=el.querySelector('#show-all-weeks');
    if(timeline)timeline.ontoggle=()=>{
      if(timeline.open&&!timeline.querySelector('.week-list'))
        timeline.insertAdjacentHTML('beforeend',calendar(C,a));
    };
  }
  function advice(C,a){
    const {active,pace,needed,remaining,k,plan}=a;
    const warnings=[];
    const stock=a.missing.filter(e=>e.why==='stock');
    if(!active.length)warnings.push((k?[a.all[k-1]]:a.all).every(x=>x.cfg.done)?
      '已标记通过。可以自由练习，或切换到其他科目。':'目标日期已过，请更新考期或从今天重新排期。');
    if(a.tight)warnings.push(`到 ${a.tight.d} 前的题量不足。至少还要练 ${a.tight.need} 道不同的基础题，按当前安排约能再做 ${a.tight.cap} 题。优先补齐未练细项。`);
    if(a.shortfall)warnings.push(`因考期或学习日限制，${a.shortfall} 场整卷和复盘未能配对。可考虑增加学习日。`);
    if(stock.length)warnings.push(stock.map(e=>'Part '+e.part).join('、')+' 剩余全新试卷不足以再验证两套达标。重考可以练节奏。');
    if(a.route.held)warnings.push(`Part ${a.route.held.part} 的整卷会等学完全科并练好节奏才做，今天照常学习。`);
    warnings.push(...StudyPathView.warnings(C,a.route));
    if(plan.goal&&pace.planned>plan.minutes)warnings.push(`按目前练习速度，${pace.goal} 题约需 ${pace.planned} 分钟，超过每天 ${plan.minutes} 分钟的安排。`);
    return `<section class="card plan-summary">
      <div class="line-title"><h2>${label(k)}</h2><span class="label-green">${remaining>0?'余 '+remaining+' 天':'待更新'}</span></div>
      <div class="signals plan-counts">
        <div>每天练习<b>${pace.goal} 题</b><small>约 ${pace.planned} 分钟</small></div>
        <div>可用学习日<b>${a.dates.length} 天</b><small>至 ${a.end}</small></div>
        <div>基础题至少还需<b>${needed} 题</b><small>每个细项至少 1 题</small></div>
        <div>已排全新整卷<b>${a.slots.length} 场</b><small>每场另留复盘日</small></div>
      </div>
      ${warnings.map(w=>`<p class="warning">${w}</p>`).join('')}
      <details class="method"><summary>题量、间隔和模考怎样安排？</summary>
        <p>每组 7 题，优先练未见细项、到期题与错过的判断。当天订正后，隔天再用同一判断的未见题检查。常规间隔按表现延长或缩短。</p>
        <p>每日题量按${pace.observed?'最近 '+pace.sample+' 道计时题的答题速度（约每题 '+pace.pace+' 秒）':'正式考试的平均节奏（每题 72 秒）'}加每题约 35 秒看解析估算。整卷要另外留出 120 或 150 分钟。</p>
        <p>基础训练每个考点至少 3 道不同的题，每个考纲细项至少 1 道。显示的最少题量未计重复巩固、查看教材和额外换题。练完基础仍要检查能否应用。</p>
        <p>自测目标为每科两套不同的新卷首次达到本站目标。每次在考前约六周内安排，尽量把同科整卷相隔至少五天。已见卷不会当作新卷，考期当天不排练习。</p>
      </details>
    </section>`;
  }

  // A full paper booked before the part has been learnt. The route holds it.
  const early=(a,x)=>{
    const y=x.type==='mock'&&a.route.parts[x.part-1];
    return !!y&&y.stage<3&&!(y.own&&K.span(x.d,y.date)<=21);
  };
  function row(C,a,x){
    const {k}=a,now=x.d===a.today;
    if(now&&early(a,x))x={...x,type:'practice',parts:a.active.map(t=>t.part),goal:a.pace.goal};
    let title='',detail='',action='';
    const course='Part '+x.part;
    if(x.type==='exam'){title='考试日';detail=x.tests.map(x=>'Part '+x).join('、')+' · 不排练习';}
    else if(x.type==='mock'){
      title=course+' · 全卷 '+x.mode;
      const p=C.PART_MAP[x.part];
      detail=early(a,x)?'学完全科并练好节奏后才做，未准备好会顺延':p.questions+' 题 · '+p.minutes+' 分钟';
      action=early(a,x)?'':link(B.mock(x.part,x.mode),'查看试卷');
    }else if(x.type==='report'||x.type==='finished'){
      title=course+' · '+x.mode+' 卷复盘';
      detail='先看漏答、猜对和错题，再做换题练习';
      action=x.id?link(report(x.id),'查看报告'):'';
    }else if(x.type==='practice'){
      const left=Math.max(0,x.goal-(now?a.studied:0));
      const size=Math.min(left||StudySeven.SIZE,StudySeven.SIZE);
      const scope=x.parts.length===1?x.parts[0]:k;
      title=B.byPart(scope)+' · 约 '+x.goal+' 题';
      detail='复习、学习、综合练习';
      if(now){
        // The route decides what comes next. Extra sets fit the time left.
        const done=a.route.now.type==='done',next=done?null:StudyPathView.describe(C,a.route.now,a.route);
        title=done?'今天的学习已完成':B.byPart(scope);
        detail='今天已答 '+a.studied+(a.plan.goal?' / '+a.plan.goal:'')+' 题'+(done?'':' · 下一步：'+C.esc(next.brief));
        action=done?link(StudySeven.practiceLink(scope)+(size===7?'':'&n='+size),'加练 '+size+' 题'):
          link(next.href,next.button,'btn primary sm');
      }
    }else if(x.type==='before'){title='尚未开始';detail='可自由练习';}
    else if(x.type==='after'){title='计划结束';detail='按需要更新考期';}
    else title='休息日';
    return `<div class="day-line ${x.type} ${now?'today':''}">
      <div class="day-date">${short(x.d)}<small>${now?'今天':'周'+labels[K.weekday(x.d)]}</small></div>
      <div class="day-copy"><b>${title}</b>${detail?`<small>${detail}</small>`:''}</div>${action}
    </div>`;
  }
  function calendar(C,a){
    return `<div class="week-list">${K.weeks(a).map((w,i)=>{
      const full=w.days.filter(d=>d.type==='mock').length;
      const test=w.days.some(d=>d.type==='exam');
      return `<details class="cal-week">
        <summary>第 ${i+1} 周　${short(w.start)} – ${short(w.end)}
          <span>${[w.n&&w.n+' 题',full&&full+' 场模考',test&&'考试日'].filter(Boolean).join(' · ')||'复盘或休息'}</span>
        </summary>
        ${w.days.map(x=>row(C,a,x)).join('')}
      </details>`;
    }).join('')}</div>`;
  }
  function chapters(C,a){
    const list=a.active.map(track=>{
      const part=C.PART_MAP[track.part];
      const assignments=Exam.assignments(C,track.part,part.topicIds);
      const grouped=part.sections.map(section=>{
        const rows=assignments.filter(r=>C.TOPIC_MAP[r.id].sectionId===section.id);
        return `<div class="agenda-topics">
          <h3>${section.id} · ${C.esc(section.titleZh)}　${section.weight}%</h3>
          ${rows.map(r=>{
            const topic=C.TOPIC_MAP[r.id],read=C.state.lessonsDone[r.id];
            return `<div class="agenda-topic"><div>
              <a href="#/learn/${r.id}">${r.id}　${C.esc(topic.titleZh)}</a>
              <small>${read?'精讲已读':'精讲未读'} · ${r.missing.length?'尚有 '+r.missing.length+' 个细项未练':'细项已练完'}</small>
            </div>${link('#/practice?mode=lessonSet&part='+track.part+'&target='+r.id,
              r.needed?'配套练习 '+Math.min(r.needed,C.state.settings.dailyGoalQ)+' 题':'换题复习')}</div>`;
          }).join('')}</div>`;
      });
      return `<details class="chapter">
        <summary><b>Part ${track.part}　${C.esc(part.titleZh)}</b>
          <span>${track.missing?'还需 '+track.missing+' 题':'基础已覆盖'}</span></summary>
        <div class="row">
          ${link(B.mock(track.part,'T'),'考点诊断 · '+part.topicIds.length+' 题')}
          ${link(Objectives.href(track.part),'检查细项')}
        </div>
        ${grouped.join('')}</details>`;
    });
    if(!list.length)return '';
    return `<section class="card"><h2>按章学习</h2>
      <p class="tiny">按次序学请用<a href="${StudyPathView.home}">学习路线</a>。想集中补一个考点时，选配套题或读精讲，作答会计入每日目标。</p>
      ${list.join('')}
    </section>`;
  }
  function draw(C,el){
    const model=StudySeven.analyze(C),a=K.build(C,model);
    a.route=StudyPath.build(C,model);
    el.innerHTML=`<div class="plan-board">
      ${advice(C,a)}
      <div class="agenda-columns">
        <section class="card next-days"><div class="line-title">
          <h2>接下来 7 天</h2><span class="tiny">${short(a.today)} – ${short(a.week.at(-1).d)}</span></div>
          ${a.week.map(x=>row(C,a,x)).join('')}
          ${a.remaining>6?'<details class="method" id="show-all-weeks"><summary>查看每周安排</summary></details>':''}
        </section>
        ${controls(C,a)}
      </div>
      ${chapters(C,a)}
      ${StudyTopical.plan(C,a)}
    </div>`;
    bind(C,el,a,()=>draw(C,el));
  }
  function measurements(C,m){
    const rows=C.PARTS.map(p=>{
      const k=p.part,v=m.parts[k],a=K.evidence(C,p);
      const cells=[['新题首答',v.confident,v.first],['间隔重做',v.retained,v.delayed],
        ['隔日换题',v.verified,v.checks]];
      const pending=m.waiting.filter(x=>x.part===k).length;
      const next=a.unseen[0];
      return `<section class="card report-task p${k}">
        <div class="line-title"><span class="part-label">Part ${k}</span>
          <b>${a.eligible} / 2 套达标</b></div>
        <h3>${C.esc(p.titleZh)}</h3>
        <dl>${cells.map(([name,n,t])=>`<div><dt>${name}</dt><dd>${pct(n,t)}<small>${n} / ${t}</small></dd></div>`).join('')}</dl>
        <div class="trial-row">${Exam.forms.map((f,i)=>{
          const first=a.first[i];
          return link(first?report(first.id):B.mock(k,f),f+' 卷 · '+(first?pct(first.correct,first.total):a.unseen.includes(f)?'全新':'已见'),
            first&&Exam.reached(p,first)?'pass':'');
        }).join('')}</div>
        <div class="row">${link(pending?'#/practice?mode=transfer&part='+k:StudySeven.practiceLink(k),pending?'隔日换题 '+Math.min(7,pending)+' 题':'练 7 题')}
          ${link(B.mock(k,next||'sprint'),next?'查看 '+next+' 卷':'练节奏')}</div>
      </section>`;
    });
    return `<div class="course-grid report-grid">${rows.join('')}</div>
      <details class="card proof-info"><summary>怎样判断自己是否掌握？</summary>
      <p>新题首答看第一次见题的表现。间隔重做看至少隔一天、到期再答同一题的表现。隔日换题只计近 28 天，在不同日子完成同一判断的新题。三者都不把标记没把握的题算作答对。</p>
      <p>全卷只看每套的第一次。卷面答对率照计猜中，本站另以首次全新、全部作答、扣除猜对后总分至少 80% 且各模块至少 70% 作为自测目标。两套达标仍要检查盲点。IIA 使用换算分，本站分数不能推算通过率。</p>
      <p>旧版资料缺少的首次或逐次作答记录不会补估。「—」代表样本不足。</p></details>`;
  }
  return {draw,measurements};
})();
