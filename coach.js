
window.StudyCoach = (() => {
  'use strict';
  const focus = C => [1,2,3].includes(C.state.settings.focusPart) ? C.state.settings.focusPart :
    [1,2,3].includes(+C.state.plan.scope) ? +C.state.plan.scope : (C.state.mockHistory[0]?.part || 1);
  const pct = (a,b) => b ? Math.round(a*100/b)+'%' : '—';
  const primary = 'https://www.theiia.org/en/certifications/cia/';
  const publicSamples=primary+'exam-prep-resources/exam-review-courses/exam-preparation-and-practice-resources/sample-exam-questions/';
  const sources = [
    [primary, '题数与时长'],
    [primary+'exam-prep-resources/exam-syllabus/', '考纲与参考书目'],
    ...[1,2,3].map(part=>['https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-'+part+'-syllabus-cht.pdf','Part '+part+' 繁体考纲 PDF']),
    [StudyTopical.references,'考试参考书目 PDF'],
    [StudyTopical.base, '专题要求'],
    [publicSamples, '公开样题'],
    ['https://www.theiia.org/globalassets/site/certifications/certification-candidate-handbook.pdf', '考生手册 · 计分'],
    ['https://www.theiia.org/en/content/standards/complete-global-internal-audit-standards/','全球内部审计准则'],
  ];
  function method() {
    return `<details class="method"><summary>组卷、学习目标与 IIA 官方资料</summary>
      <p>适用于常规三科 CIA 考试。按 2025 考纲权重取整，每题平均 72 秒。实际考题及具体分配可能变化。诊断每个考点 1 题，用于找盲点。短练优先选择未见过的基础应用题。</p>
      <p>本站独立编写练习题。IIA 把原始分换算至 250–750 分，600 为合格线。没有本题库的官方换算表，因此只报告答对比例。模拟表现不能推算真题重合率或通过概率。</p>
      <p>先试遍每个考纲细项，每个考点做至少 ${Exam.foundationTarget} 道不同基础题。答错、未答或没把握后，先复习，再用 ${Exam.transferTarget} 道未见过的同考点基础题检验能否独立答对。旧版缺失的首答记录不作推算。</p>
      <p>本站建议的全卷目标为两套不同的试卷首次限时作答各达 80%，每个模块各达 70%，并答完所有题。猜对计入实际正确率，但不计入上述目标。做过的题和放弃前看过的题不算新题，重考不会覆盖首次表现。</p>
      <p>跨设备使用前请先同步。计时中的试卷只在本机恢复，关闭页面不会暂停计时。建议考前用准备参加考试的语言做完整模拟。</p>
      <div class="row">${sources.map(([url,name]) => `<a class="btn sm" href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div>
    </details>`;
  }
  function history(C, limit=Infinity, part=0) {
    const rows=C.state.mockHistory.filter(r=>!part || r.part===part);
    if (!rows.length) return '<p class="muted">完成诊断或模拟卷后，可以在这里重新打开报告。</p>';
    return `<div class="history">${rows.slice(0,limit).map(r => {
      const valid = r.detail && Object.hasOwn(Exam.modeName, r.mode);
      const mode = valid ? Exam.modeName[r.mode]+(r.mode==='archive'&&r.archiveForm?' '+C.esc(r.archiveForm):'') : r.mode === 'full' ? '旧版全卷' : '旧版短练';
      return `<div class="history-entry">
          <div><b>Part ${r.part} · ${mode}</b><small>${C.esc(r.date)}${Exam.languageLabel(r.language)?' · '+Exam.languageLabel(r.language):''} · ${C.fmtTime(+r.secSpent || 0)}${valid ? ` · 新题 ${+r.freshTotal || 0} 道` : ''}</small></div>
          <div><b>${pct(r.correct,r.total)}</b><small>${r.correct} / ${r.total}</small></div>
          ${valid ? `<a class="btn sm" href="#/practice?report=${encodeURIComponent(r.id)}">复盘</a>` : '<span class="faint">旧记录</span>'}
        </div>`;
    }).join('')}</div>`;
  }

  function trialPanel(C,part) {
    const trial=Exam.languageTrials(C.state.mockHistory,part);
    return `<div class="trial-panel">
      <h3>试试用哪种语言答题</h3>
      <p>两次各选一种语言，用不同的 25 道新题。尽量在相同环境下完成，比较时间和有把握的正确率。</p>
      <div class="signals">${trial.map(({lang,count,total,right,avg})=>`<div data-trial="${lang}">
        ${Exam.languageLabel(lang)} · ${count} 组<b>${count?pct(right,total):'未完成'}</b>
        <small>${count?`${right} / ${total} 题 · 平均 ${avg} 秒`:'每组 30 分钟'}</small></div>`).join('')}</div>
      <small>仅比较此科近三组全新、全部作答且全程使用同一种语言的限时短测，猜对不计。题目难度可能不同，结果只供参考。</small>
    </div>`;
  }

  const reasons = [
    ['概念混淆','先找定义中的判别条件，再举一个会改变答案的反例。'],
    ['角色或权限','分清谁负责实施、谁监督、谁提供独立确认。留意最后批准权。'],
    ['先后次序','圈出「首先」或「下一步」，删去题干中已经做过的步骤。'],
    ['证据判断','先说出要验证的主张，再比较来源、可靠性、覆盖范围和例外。'],
    ['计算错误','先写公式，核对分母、期间和单位，再用数量级验算。'],
    ['漏读条件','重读问句中的否定词、时间、身份和限制，再逐项排除。'],
    ['时间不足','先答有把握的题，标记难题回看。平均每 25 题留 30 分钟。'],
  ];
  function reasonItems(C,part,key) {
    return C.QUESTIONS.filter(q => (!part || q.part===part) && C.state.qStats[q.id]?.reason===key)
      .sort((a,b)=>C.state.qStats[b.id].reasonAt-C.state.qStats[a.id].reasonAt);
  }
  function reasonPanel(C,part) {
    const list=reasons.map(([label,tip],key)=>({label,tip,key,items:reasonItems(C,part,key)}))
      .filter(x=>x.items.length).sort((a,b)=>b.items.length-a.items.length);
    if (!list.length) return '';
    return `<section class="card reason-summary"><h3>Part ${part} · 我记录的错因</h3>
      <p class="faint">每题按最后一次标注归类，包含已重做的题。练习题目优先换成同一考点的新情境。</p>
      ${list.map(x=>`<div class="history-entry">
        <div><b>${x.label} · ${x.items.length} 题</b><small>${x.tip}</small></div>
        <a class="btn sm" href="#/practice?mode=cause&part=${part}&reason=${x.key}">针对练习</a>
      </div>`).join('')}</section>`;
  }
  function status(r) {
    if (r.open) return [r.misses && `错 ${r.misses}`,r.doubtful && `猜对 ${r.doubtful}`,r.skipped && `未答 ${r.skipped}`].filter(Boolean).join(' · ');
    if (r.needsTransfer) return r.unseen ? `换题验证 ${r.freshChecks} / ${Exam.transferTarget}` : '基础新题已用完 · 用独立卷检验';
    if (r.needsBase) return `已练基础题 ${r.base} / ${Exam.foundationTarget}`;
    return `已练 ${r.base} 道基础题`;
  }
  function topicRow(C,r) {
    const t=r.t;
    return `<div><span><b>${t.id}</b> ${C.esc(t.titleZh)}
      <small>${status(r)} · 模块占 ${t.sectionWeight}%</small></span>
      <a class="btn sm" href="#/learn/${t.id}">精讲</a>
      <a class="btn sm" href="#/practice?mode=drill&part=${t.part}&target=${t.id}">${r.unseen?'换题练':'重练'}</a></div>`;
  }
  function comparison(C,p,assessments){
    const sets=assessments.map(r=>Exam.targets(p,r));
    if(!sets.some(Boolean))return '';
    return `<details class="method first-sets"><summary>各模块首次表现与差距</summary>
      <p>只对比第一次作答且全部为新题的完整试卷。这里扣除猜对，按实际题数判断是否达到自测目标，百分比仅用于显示。</p>
      <table class="pace-table">
        <thead><tr><th scope="col">模块</th>${Exam.forms.map(m=>`<th scope="col">卷 ${m}</th>`).join('')}</tr></thead>
        <tbody>${[...p.sections,{id:'all'}].map(sec=>`<tr>
          <th scope="row">${sec.id==='all'?'全卷':sec.id+' · '+sec.weight+'%'}</th>
          ${sets.map((g,i)=>{
            if(!g || assessments[i].freshTotal!==p.questions)return '<td>—</td>';
            const x=sec.id==='all'?{right:g.confident,total:p.questions,gap:g.gap}:g.bySection[sec.id];
            return `<td>${pct(x.right,x.total)}<small class="${x.gap?'pace-late':''}">${x.gap?'差 '+x.gap+' 题':x.right+'/'+x.total}</small></td>`;
          }).join('')}</tr>`).join('')}</tbody>
      </table>
      <p>全卷差距同时考虑 80% 总目标和 70% 模块目标。还须交卷前答完每题。展开各卷复盘可按模块换题练习。</p>
      <div class="row">${p.sections.map(sec=>`<a class="btn sm" href="#/practice?mode=drill&part=${p.part}&target=${sec.topics.map(t=>t.id).join(',')}">${sec.id} · ${C.esc(sec.titleZh)}</a>`).join('')}</div>
    </details>`;
  }
  // First answers, full papers and weak topics of one part, in the report.
  function evidence(C,el,part=focus(C)) {
    const st = C.state, p = C.PART_MAP[part];
    const ranks=Exam.priorities(C,part);
    const weak=ranks.filter(r=>r.open || r.needsTransfer);
    const done=ranks.filter(r=>!r.needsBase).length;
    const reports=st.mockHistory.filter(r=>r.part===part && r.detail);
    const first=mode=>reports.filter(m=>m.mode===mode).at(-1);
    const assessments=Exam.forms.map(first);
    const met=assessments.filter(r=>Exam.reached(p,r)).length;
    const setup=`#/practice?mode=mock&part=${part}`;
    const firstStats=p.questionIds.map(id=>st.qStats[id]).filter(s=>s?.firstAt && !s.firstSeen);
    const firstOK=firstStats.filter(s=>s.firstCorrect && !s.firstUnsure).length;
    const open=weak.filter(r=>r.open).length;
    el.innerHTML=`
      <div class="seg evidence-picker" role="group" aria-label="自测科目">${C.PARTS.map(x=>`<button class="${part===x.part?'on':''}" data-focus="${x.part}" aria-pressed="${part===x.part}">Part ${x.part}</button>`).join('')}</div>
      <section class="card evidence">
        <div class="row between"><h2>Part ${part} · 自测记录</h2><span class="badge pri">首次全卷达标 ${met} 套 · 目标 2 套</span></div>
        <div class="signals overview">
          <div>练满 ${Exam.foundationTarget} 题的考点<b>${done} / ${ranks.length}</b><small>${open} 个待复习 · ${weak.length-open} 个待验证</small></div>
          <div>基础新题首次有把握答对<b>${pct(firstOK,firstStats.length)}</b><small>${firstStats.length?`${firstOK} / ${firstStats.length} 题`:'从本次升级起记录'}</small></div>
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
          <a href="${StudyGuide.path(part,'terms')}" class="btn sm">繁体考纲用词</a>
          <a href="${StudyGuide.path(part,'calc')}" class="btn sm">计算练习</a>
          <a href="${StudyTopical.path(part)}" class="btn sm">专题要求</a>
        </div>
        ${method()}
      </section>
      ${reasonPanel(C,part)}`;
    el.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{
      evidence(C,el,+b.dataset.focus);
    });
  }
  return {evidence, focus, method, history, trialPanel, pct, reasons, reasonItems, reasonPanel};
})();
