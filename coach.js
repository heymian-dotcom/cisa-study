
window.StudyCoach = (() => {
  'use strict';
  // The domain to open first: the one chosen for practice, then the one the
  // learning route has reached.
  const focus = C => {
    const own=C.state.settings.focusPart;
    if(own&&C.PART_MAP[own])return own;
    const next=StudyPath.ORDER.find(id=>C.SECTION_MAP[id].topicIds.some(t=>!C.state.lessonsDone[t]));
    return next?C.SECTION_MAP[next].part:1;
  };
  const scope = k => k?'领域 '+k:'全部领域';
  const pct = (a,b) => b ? Math.round(a*100/b)+'%' : '—';
  const site='https://www.isaca.org/credentialing/cisa';
  const sources = [
    [site, 'CISA 官方主页'],
    [site+'/cisa-exam-content-outline', '考试内容大纲'],
    ['https://www.isaca.org/-/media/files/isacadp/project/isaca/certification/exam-candidate-guides/2026/exam-candidate-guide.pdf', '考生指南 PDF'],
    ['https://www.isaca.org/resources/frameworks-standards-and-models', '准则与框架'],
  ];
  function method() {
    return `<details class="method"><summary>组卷、学习目标与 ISACA 官方资料</summary>
      <p>适用于 2024 年 8 月 1 日起生效的考纲。模拟卷按官方领域比例出题：领域 1 至 5 各 27、27、18、39、39 题，每题平均 96 秒。同一领域内 A、B 两个模块的分配由本站拟定。诊断每个考点 1 题，用来找盲点。短练优先选没见过的题。</p>
      <p>题目由本站独立编写。ISACA 把原始分换算至 200 至 800 分，450 分为合格。本站没有官方换算表，因此只报告答对比例，不推算真题重合率或通过概率。</p>
      <p>先试遍每个学习要点，每个考点做至少 ${Exam.foundationTarget} 道不同的题。答错、未答或没把握后，先复习，再用 ${Exam.transferTarget} 道没见过的同考点题检验能否独立答对。</p>
      <p>本站建议的全卷目标为三套不同的试卷首次限时作答各达 80%，其中至少一套是较难的 D 或 E 卷，每个领域各达 70%，并答完所有题。猜对计入实际正确率，但不计入上述目标。做过的题和放弃前看过的题不算新题，重考不会覆盖首次表现。</p>
      <p>计时中的试卷只在本机恢复，关闭页面不会暂停计时。建议考前用准备参加考试的语言做完整模拟。</p>
      <div class="row">${sources.map(([url,name]) => `<a class="btn sm" href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div>
    </details>`;
  }
  function history(C, limit=Infinity, part=0) {
    const rows=C.state.mockHistory;
    if (!rows.length) return '<p class="muted">完成诊断或模拟卷后，可以在这里重新打开报告。</p>';
    return `<div class="history">${rows.slice(0,limit).map(r => {
      const valid = r.detail && Object.hasOwn(Exam.modeName, r.mode);
      const mode = valid ? Exam.modeName[r.mode] : '旧记录';
      return `<div class="history-entry">
          <div><b>${mode}</b><small>${C.esc(r.date)}${Exam.languageLabel(r.language)?' · '+Exam.languageLabel(r.language):''} · ${C.fmtTime(+r.secSpent || 0)}${valid ? ` · 新题 ${+r.freshTotal || 0} 道` : ''}</small></div>
          <div><b>${pct(r.correct,r.total)}</b><small>${r.correct} / ${r.total}</small></div>
          ${valid ? `<a class="btn sm" href="#/practice?report=${encodeURIComponent(r.id)}">复盘</a>` : '<span class="faint">旧记录</span>'}
        </div>`;
    }).join('')}</div>`;
  }

  function trialPanel(C) {
    const trial=Exam.languageTrials(C.state.mockHistory,0);
    return `<div class="trial-panel">
      <h3>试试用哪种语言答题</h3>
      <p>两次各选一种语言，用不同的 25 道新题。尽量在相同环境下完成，比较时间和有把握的正确率。</p>
      <div class="signals">${trial.map(({lang,count,total,right,avg})=>`<div data-trial="${lang}">
        ${Exam.languageLabel(lang)} · ${count} 组<b>${count?pct(right,total):'未完成'}</b>
        <small>${count?`${right} / ${total} 题 · 平均 ${avg} 秒`:'每组 40 分钟'}</small></div>`).join('')}</div>
      <small>仅比较近三组全新、全部作答且全程使用同一种语言的限时短测，猜对不计。题目难度可能不同，结果只供参考。</small>
    </div>`;
  }

  const reasons = [
    ['概念混淆','先找定义中的判别条件，再举一个会改变答案的反例。'],
    ['角色或权限','分清谁负责实施、谁监督、谁提供独立确认。留意最后批准权。'],
    ['先后次序','圈出「首先」「最」或「主要」，删去情境中已经做过的步骤。'],
    ['证据判断','先说出要验证的主张，再比较来源、可靠性、覆盖范围和例外。'],
    ['计算错误','先写公式，核对分母、期间和单位，再用数量级验算。'],
    ['漏读条件','重读问句中的否定词、时间、身份和限制，再逐项排除。'],
    ['时间不足','先答有把握的题，标记难题回看。平均每 25 题留 40 分钟。'],
  ];
  function reasonItems(C,part,key) {
    return C.QUESTIONS.filter(q => (!part || q.part===part) && C.state.qStats[q.id]?.reason===key)
      .sort((a,b)=>C.state.qStats[b.id].reasonAt-C.state.qStats[a.id].reasonAt);
  }
  function reasonPanel(C,part) {
    const list=reasons.map(([label,tip],key)=>({label,tip,key,items:reasonItems(C,part,key)}))
      .filter(x=>x.items.length).sort((a,b)=>b.items.length-a.items.length);
    if (!list.length) return '';
    return `<section class="card reason-summary"><h3>我记录的错因</h3>
      <p class="faint">每题按最后一次标注归类，包含已重做的题。练习题目优先换成同一考点的新情境。</p>
      ${list.map(x=>`<div class="history-entry">
        <div><b>${x.label} · ${x.items.length} 题</b><small>${x.tip}</small></div>
        <a class="btn sm" href="#/practice?mode=cause&part=${part}&reason=${x.key}">针对练习</a>
      </div>`).join('')}</section>`;
  }
  function status(r) {
    if (r.open) return [r.misses && `错 ${r.misses}`,r.doubtful && `猜对 ${r.doubtful}`,r.skipped && `未答 ${r.skipped}`].filter(Boolean).join(' · ');
    if (r.needsTransfer) return r.unseen ? `换题验证 ${r.freshChecks} / ${Exam.transferTarget}` : '新题已用完 · 用独立卷检验';
    if (r.needsBase) return `已练基础题 ${r.base} / ${Exam.foundationTarget}`;
    return `已练 ${r.base} 道基础题`;
  }
  function topicRow(C,r) {
    const t=r.t;
    return `<div><span><b>${t.id}</b> ${C.esc(t.titleZh)}
      <small>${status(r)} · 模块约占 ${t.sectionWeight}%</small></span>
      <a class="btn sm" href="#/learn/${t.id}">精讲</a>
      <a class="btn sm" href="#/practice?mode=drill&part=${t.part}&target=${t.id}">${r.unseen?'换题练':'重练'}</a></div>`;
  }
  function comparison(C,p,assessments){
    const sets=assessments.map(r=>Exam.targets(p,r));
    if(!sets.some(Boolean))return '';
    return `<details class="method first-sets"><summary>各领域首次表现与差距</summary>
      <p>只对比第一次作答且全部为新题的完整试卷。这里扣除猜对，按实际题数判断是否达到自测目标，百分比仅用于显示。</p>
      <table class="pace-table">
        <thead><tr><th scope="col">领域</th>${Exam.forms.map(m=>`<th scope="col">卷 ${m}</th>`).join('')}</tr></thead>
        <tbody>${[...C.PARTS,{part:0}].map(d=>`<tr>
          <th scope="row">${d.part?d.part+' · '+d.weight+'%':'全卷'}</th>
          ${sets.map((g,i)=>{
            if(!g || assessments[i].freshTotal!==p.questions)return '<td>—</td>';
            const x=d.part?g.byDomain[d.part]:{right:g.confident,total:p.questions,gap:g.gap};
            return `<td>${pct(x.right,x.total)}<small class="${x.gap?'pace-late':''}">${x.gap?'差 '+x.gap+' 题':x.right+'/'+x.total}</small></td>`;
          }).join('')}</tr>`).join('')}</tbody>
      </table>
      <p>全卷差距同时考虑 80% 总目标和 70% 领域目标。还须交卷前答完每题。展开各卷复盘可按模块换题练习。</p>
      <div class="row">${C.PARTS.map(d=>`<a class="btn sm" href="#/practice?mode=drill&part=${d.part}">领域 ${d.part} · ${C.esc(d.titleZh)}</a>`).join('')}</div>
    </details>`;
  }
  // First answers, full papers and weak topics, in the report.
  function evidence(C,el) {
    const st = C.state, p = C.EXAM;
    const ranks=Exam.priorities(C,0);
    const weak=ranks.filter(r=>r.open || r.needsTransfer);
    const done=ranks.filter(r=>!r.needsBase).length;
    const reports=st.mockHistory.filter(r=>r.detail);
    const first=mode=>reports.filter(m=>m.mode===mode).at(-1);
    const assessments=Exam.forms.map(first);
    const met=assessments.filter(r=>Exam.reached(p,r)).length;
    const setup='#/practice?mode=mock';
    const firstStats=p.questionIds.map(id=>st.qStats[id]).filter(s=>s?.firstAt && !s.firstSeen);
    const firstOK=firstStats.filter(s=>s.firstCorrect && !s.firstUnsure).length;
    const open=weak.filter(r=>r.open).length,part=focus(C);
    el.innerHTML=`
      <section class="card evidence">
        <div class="row between"><h2>自测记录</h2><span class="badge pri">首次全卷达标 ${met} 套 · 目标 ${Exam.goal} 套</span></div>
        <div class="signals overview">
          <div>练满 ${Exam.foundationTarget} 题的考点<b>${done} / ${ranks.length}</b><small>${open} 个待复习 · ${weak.length-open} 个待验证</small></div>
          <div>新题首次有把握答对<b>${pct(firstOK,firstStats.length)}</b><small>${firstOK} / ${firstStats.length} 题</small></div>
          ${assessments.map((r,i)=>`<div>${Exam.modeName[Exam.forms[i]]} · 首场<b>${r?pct(r.correct,r.total):'—'}</b>
            ${r?`<a href="#/practice?report=${encodeURIComponent(r.id)}">${r.freshTotal!==r.total?'含已见题':Exam.reached(p,r)?'达到自测目标':'查看失分点'} →</a>` :
              `<a href="${setup}&paper=${Exam.forms[i]}">${p.questions} 题 · ${p.minutes} 分钟 →</a>`}
          </div>`).join('')}
        </div>
        ${comparison(C,p,assessments)}
        ${weak.length?`<div class="weak-list"><h3>优先补强</h3>${weak.slice(0,3).map(r=>topicRow(C,r)).join('')}</div>`:''}
        ${Objectives.home(C,part)}
        <details class="method objectives"><summary>全部 ${ranks.length} 个考点 · 进度与练习</summary>
          <div class="weak-list">${ranks.map(r=>topicRow(C,r)).join('')}</div>
        </details>
        <div class="row lab-links">
          <a href="${setup}&paper=sprint" class="btn sm">试用中英文 · 25 题</a>
          <a href="${StudyGuide.path(part)}" class="btn sm">易混考点对照</a>
          <a href="${StudyGuide.path(part,'terms')}" class="btn sm">两岸三地译名</a>
          <a href="${StudyGuide.path(part,'ja')}" class="btn sm">日文用语</a>
          <a href="${StudyGuide.path(part,'calc')}" class="btn sm">计算练习</a>
          <a href="${StudyTopical.path(part)}" class="btn sm">新技术专题</a>
          <a href="#/learn/exam" class="btn sm">报考指南</a>
        </div>
        ${method()}
      </section>
      ${reasonPanel(C,0)}`;
  }
  return {evidence, focus, scope, sources, method, history, trialPanel, pct, reasons, reasonItems, reasonPanel};
})();
