// Dates use the IIA CIA exam reference list V5.5.2026.10.15 and the
// individual Topical Requirement pages, both rechecked on 2026-12-21.
// No exact exam day is inferred.
(function(root){
  'use strict';
  const base='https://www.theiia.org/en/standards/2024-standards/topical-requirements/';
  const references='https://www.theiia.org/globalassets/site/certifications/certified-internal-auditor/cia-exam-references-v5.pdf';
  const topics=[
    {slug:'cybersecurity',label:['网络安全','Cybersecurity'],effective:'2026-02-05',start:null,
      anchors:['2A3a','2A3c','2A5a','3C1b'],
      cases:[
        [
          ['董事会只收到每日告警数量。哪项资料最有助其监督网络安全战略？','The board receives daily alert counts. What would better support oversight of the cybersecurity strategy?'],
          ['战略目标进度、重大偏差及资源需求','Progress against objectives, key gaps and resource needs'],
          ['将全部设备告警按地点及发生时间排序','All device alerts sorted by location and time'],
          ['董事会要判断目标能否实现，以及预算和能力是否足够。原始告警有助营运排查，不能单独说明战略进展。','The board needs to judge progress and whether resources are adequate. Raw alerts help operations investigate events but do not establish strategic progress.']
        ],
        [
          ['应急手册已更新。哪项证据较能支持响应和恢复流程可用？','The incident manual was updated. Which evidence better supports the readiness of response and recovery processes?'],
          ['定期演练中从发现至恢复的记录及事后分析','Records from recurring exercises through recovery and post-incident analysis'],
          ['信息安全部门与各业务主管签收手册的记录','Acknowledgments of the manual from information security and business managers'],
          ['追踪发现、遏制、恢复和事后改进的实际测试。签收只能证明手册已传达。','Trace tests of detection, containment, recovery and post-incident learning. Acknowledgment only shows distribution.']
        ],
        [
          ['关键系统交给云服务商后，内审怎样评估访问控制是否完整？','A key system moves to a cloud provider. How should internal audit assess whether access controls are complete?'],
          ['区分双方责任，验证交接点和各自控制','Map shared responsibilities and test both sides of the handoff'],
          ['抽查供应商的合规证明及合同续期日期','Sample provider certifications and contract renewal dates'],
          ['外包后仍有机构自己配置和复核的权限。查明责任归属及双方证据，可发现无人负责的环节。','The organization may still grant and review access. Mapping responsibilities and testing evidence on both sides exposes unassigned duties.']
        ],
      ]},
    {slug:'third-party',label:['第三方','Third-Party'],effective:'2026-09-15',start:'2027-03',
      anchors:['2A3f','2A5b','3B1c'],
      cases:[
        [
          ['集团只按采购额决定哪些外包项目要报董事会。怎样改进最有用？','A group reports outsourced services to the board solely by purchase value. What would improve governance?'],
          ['按风险分级，界定各层级责任及重大事项通报路径','Link risk tiers to responsibilities and escalation paths'],
          ['统一各币种换算日期，提高支出排名准确性','Standardize currency conversion dates for more accurate spending ranks'],
          ['小额服务也可能支撑关键业务。应明确管理与监督责任，及时沟通重大风险、绩效和违规情况。','A low-cost service can be critical. Clarify ownership and oversight, and communicate significant performance, risk and compliance issues promptly.']
        ],
        [
          ['两家替代供应商使用同一分包商。评价集中风险最关键的下一步是什么？','Two alternative vendors use the same subcontractor. What is the key next step in evaluating concentration risk?'],
          ['追踪共同依赖并重估同时中断的影响','Trace shared dependencies and reassess simultaneous disruption'],
          ['比较两家供应商的价格和合同违约上限','Compare vendor prices and contractual liability caps'],
          ['风险评估应考虑相关下游服务商，并据此更新优先级。赔偿条款有助估算补偿，不能证明有独立替代能力。','Assess relevant downstream providers and update priorities. Contractual remedies may reduce losses but cannot establish independent capacity.']
        ],
        [
          ['供应商合约已经终止。哪项证据更能说明退出安排已落实？','A vendor contract ended. Which evidence best shows that offboarding was carried out?'],
          ['核对撤权、交接及按约处置资料的记录','Verify access removal, handover and agreed data disposition'],
          ['核对采购系统的终止标志及末次付款日期','Check the termination flag and the final payment date'],
          ['行政结案不代表风险已经终止。按合约、法律和保留规定验证实际退出步骤，避免残留访问及资料风险。','Administrative closure leaves potential exposure. Verify offboarding against contractual, legal and retention obligations, including residual access and data.']
        ],
      ]},
    {slug:'organizational-behavior',label:['组织行为','Organizational Behavior'],effective:'2026-12-15',start:'2027-06',
      anchors:['1C2a','1C2b','2A5g'],
      cases:[
        [
          ['业务主管同时决定奖金和批准自己团队的违规豁免。哪项更接近治理层面的问题？','A sales head sets bonuses and grants waivers for the same team. What is the more significant governance concern?'],
          ['利益冲突及缺少独立质询','Conflicting interests and a lack of independent challenge'],
          ['奖励审批与入账分属不同系统','Bonuses are approved and posted in separate systems'],
          ['应评价职责、决策路径及问责安排会否纵容偏差。两个系统本身不代表行为管治失效。','Assess whether responsibilities, decisions and accountability encourage exceptions. Separate systems alone do not establish a behavioral governance gap.']
        ],
        [
          ['员工调查反映意见受欢迎，但离职访谈多次提及打击报复。哪种做法较好？','Surveys suggest staff feel heard, but exit interviews repeatedly mention retaliation. Which approach is better?'],
          ['按单位比较多项证据，追查落差和处理结果','Compare sources by unit and trace gaps, causes and resolution'],
          ['采用样本较大的全员调查结果作为结论','Rely on the larger staff survey for the conclusion'],
          ['将期望与实际行为对照，留意回应偏差。核实成因、汇报渠道、改进行动及效果，同时保护个人资料。','Compare expected and observed conduct, allowing for response bias. Protect privacy while examining causes, reporting, action and outcomes.']
        ],
        [
          ['客服奖赏以结案速度为主，投诉经常被过早关闭。怎样判断激励制度是否已改善？','Rewards for fast closure led to premature complaint closure. What would best show that incentives were improved?'],
          ['抽查新奖金计算及客户问题真正解决的证据','Test revised payouts against evidence of actual resolution'],
          ['核对行为守则培训时数与原定目标的差异','Compare conduct training hours with the original target'],
          ['要检查实际奖惩是否支持组织目标及合规。培训是投入，不能说明原有诱因是否已经纠正。','Examine whether actual incentives and consequences support objectives and compliance. Training hours do not establish that the incentive has changed.']
        ],
      ]},
    {slug:'organizational-resilience',label:['组织韧性','Organizational Resilience'],effective:'2027-04-30',start:'2027-10',
      anchors:['2A3d','2A5b','3B1f'],
      cases:[
        [
          ['灾难恢复文件齐全，但危机时没人确定谁可决定暂停服务。首先查什么？','Disaster recovery documentation exists, but nobody knows who may suspend service in a crisis. What should be examined first?'],
          ['危机指挥架构、授权与升级路径','Incident command, decision rights and escalation paths'],
          ['关键资料备份及异地保存的时间安排','Timing of critical backups and off-site storage'],
          ['问题指向危机决策责任。韧性包括营运、技术及财务等环节，亦要检查谁获授权协调行动。','The gap concerns crisis decisions. Resilience spans operational, technological and financial readiness, including authority to coordinate a response.']
        ],
        [
          ['企业分别测试物流延误和现金短缺，从未测试两者同时出现。什么最能补足风险评估？','A business tests shipping delays and cash shortages separately. Which step would best address the missing exposure?'],
          ['模拟复合冲击并与容忍度及升级触发点比较','Stress combined events against tolerance and escalation triggers'],
          ['将两次单项测试的恢复时间取平均作目标','Set a target based on average recovery times from separate tests'],
          ['相关风险可能放大彼此影响。测试多个情境和应对能力，并及时升级超过可接受水平的风险。','Dependencies can amplify losses. Test response capacity across scenarios and escalate risks that exceed acceptable levels.']
        ],
        [
          ['医院有后备系统，但关键耗材只能维持半天。哪项工作最能检验业务能否继续？','A hospital has backup systems but only half a day of critical supplies. Which test best assesses service continuity?'],
          ['核对最低库存及替代供应商实际补货时间','Check minimum stocks and actual alternative lead times'],
          ['复核病历系统切换及数据恢复演练的记录','Review records of patient system failover and recovery'],
          ['技术恢复不能消除供应瓶颈。要把关键物资消耗速度与替代供应的时间和能力对照。','Restoring IT does not resolve a supply bottleneck. Compare consumption of critical items with the lead times and capacity of alternatives.']
        ],
      ]},
  ];
  // Issued but not yet on the exam reference list. IIA policy keeps scored
  // questions off the CIA exam until at least six months after the effective date.
  const pending=[
    {slug:'anti-corruption',label:['反腐败','Anti-Corruption'],effective:'2027-11-23'}
  ];
  const eligible=(x,date)=>!x.start || date.slice(0,7)>=x.start;
  const inScope=date=>topics.filter(t=>eligible(t,date));
  const path=(part,slug='')=>'#/learn/guide?part='+part+'&tab=topical'+(slug?'&subject='+slug:'');
  const refLink=`<a href="${references}" target="_blank" rel="noopener noreferrer">IIA 考试参考书目 ↗</a>`;
  function plan(C,a){
    const {scope}=C.state.plan;
    const part=Number(scope)||StudyCoach.focus(C);
    const examDate=a?.all?.find(x=>x.part===part)?.end||C.state.plan.examDate;
    const names=inScope(examDate).map(t=>t.label[0]).join('、');
    return `<section class="card tr-plan">
      <div class="row between"><h3>按考期核对专题要求</h3>
        <a class="btn sm" href="${path(part)}">专题判断练习</a></div>
      <p>按目标月份 ${C.esc(examDate.slice(0,7))} 和 IIA 参考书目，建议复习<b>${names}</b>。新专题列出的开考月份与生效日期不同。一般风险概念仍按本科考纲复习。</p>
      ${a&&!a.k&&a.exams.length?`<div class="part-dates">${a.exams.map(x=>
        `<a href="${path(x.part)}">Part ${x.part} · ${x.end.slice(0,7)} · ${inScope(x.end).map(t=>t.label[0]).join('、')} ↗</a>`).join('')}</div>`:''}
      <details class="method"><summary>生效日期与开考月份</summary>
        ${topics.map(t=>`<p><b>${t.label[0]} · ${t.label[1]}</b><br>生效 ${t.effective} · ${t.start?'开始纳入考试 '+t.start:'已列入考试参考书目'} <a href="${base+t.slug}/" target="_blank" rel="noopener noreferrer">IIA ↗</a></p>`).join('')}
        ${pending.map(t=>`<p><b>${t.label[0]} · ${t.label[1]}</b><br>生效 ${t.effective} · 尚未列入考试参考书目，按 IIA 政策至少在生效六个月后才会出题 <a href="${base+t.slug}/" target="_blank" rel="noopener noreferrer">IIA ↗</a></p>`).join('')}
        <p>依据 ${refLink}（V5.5.2026.10.15）。月份不代表具体出题日或必考。报考前请核对最新公告。</p>
      </details>
    </section>`;
  }
  const memory=new Map();
  const levels=[['治理','Governance'],['风险管理','Risk management'],['控制','Controls']];
  function render(C,panel,part,params,bi){
    const date=(typeof StudyCalendar!=='undefined'&&StudyCalendar.config(C,+part).end)||C.state.plan.examDate;
    const active=topics.find(t=>t.slug===params.get('subject'))||inScope(date).at(-1);
    if(!memory.has(active.slug)){
      memory.set(active.slug,active.cases.map(()=>({order:C.shuffle([1,2]),choice:0})));
    }
    const work=memory.get(active.slug);
    panel.innerHTML=`
      <section class="card tr-course">
        <div class="row">${topics.map(t=>`<a class="btn sm ${active===t?'primary':''}" href="${path(part,t.slug)}"
          ${active===t?'aria-current="page"':''}>${t.label[0]}${eligible(t,date)?'':' · 预习'}</a>`).join('')}</div>
        <h2>${bi(active.label)}</h2>
        <p>生效 ${active.effective} · ${active.start?'开始纳入考试 '+active.start:'已列入考试参考书目'}<br>
          <a href="#/plan">目标日期 ${C.esc(date)}</a> · ${eligible(active,date)?'建议在考前复习':'尚未到公布的开考月份，可提前了解'}。</p>
        <details class="method"><summary>如何判断适用性？</summary>
          <p>${bi(['当已生效的专题涉及计划内项目、执行中识别的风险或计划外请求时，确认服务必须遵循，咨询服务建议应用。应逐项判断适用性，保留评估证据和排除理由。','When an effective topic is in a planned engagement, arises during work or is the subject of an unplanned request, conformance is mandatory for assurance and recommended for advice. Assess each requirement and retain evidence and reasons for exclusions.'])}</p>
          <p>${bi(['专题要求是最低基础。按实际风险补充程序，结合全球内部审计准则，不必机械地每年为每个专题单独立项。','Topical Requirements provide a baseline alongside the Standards. Extend procedures for actual risks. They do not prescribe a separate annual engagement for every topic.'])}</p>
          <p><a href="${base+active.slug}/" target="_blank" rel="noopener noreferrer">IIA 专题原文与指南 ↗</a> · ${refLink}</p>
        </details>
      </section>
      <div id="tr-cases"></div>
      <div class="row between"><div id="tr-stat" role="status"></div><button class="btn sm" id="tr-reset">重练本专题</button></div>
      <p class="muted">练习不计入模拟成绩，离开本页签后不保存。相关考纲细项可另行练习。</p>
      <div class="row">${active.anchors.map(id=>`<a class="btn sm" href="${Objectives.href(+id[0],id)}">${id} · ${C.esc(C.OBJECTIVES[id].zh)}</a>`).join('')}</div>`;
    const area=panel.querySelector('#tr-cases');
    function draw(index){
      const item=work[index],row=active.cases[index];
      const node=area.children[index];
      node.innerHTML=`<div class="eyebrow">${index+1} / 3 · ${bi(levels[index])}</div>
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
      panel.querySelector('#tr-stat').textContent=`已答 ${work.filter(w=>w.choice).length} / 3 · 答对 ${work.filter(w=>w.choice===1).length} 题`;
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
  const api={topics,pending,path,plan,render,inScope,base,references};
  if(typeof module!=='undefined')module.exports=api;
  else root.StudyTopical=api;
})(globalThis);
