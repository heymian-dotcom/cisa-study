// What the tutor is told. Only study material and study figures leave the
// device: no name, no account and no notes the learner did not choose to send.
window.TutorContext=(()=>{
  'use strict';
  const cut=(s,n)=>String(s||'').slice(0,n),L='ABCD';
  const official=t=>/###[^\n]*官方中文译法[^\n]*\n([\s\S]*)$/.exec(t.lesson?.content||'')?.[1]||'';
  function lesson(C,id){
    const t=C.TOPIC_MAP[id];
    return {topic:id,title:t.titleZh,title_en:t.titleEn,lesson:cut(t.lesson.content,16000),
      key_points:t.lesson.keyPoints.map(k=>k.zh+' / '+k.en),exam_tips:t.lesson.examTips};
  }
  /** `q` is the question as shown, so the letters match the screen. */
  function question(C,q,chosen,unsure){
    const t=C.TOPIC_MAP[q.topicId],d=C.DECISIONS[q.decisionId],why=C.state.qStats[q.id]?.reason;
    const said=chosen>=0?L[chosen]:'no answer';
    return {question:q.stemZh,question_en:q.stemEn,options:q.options.map((o,i)=>`${L[i]}. ${o.zh} / ${o.en}`),
      learner_chose:said,learner_was_unsure:!!unsure,app_key:L[q.answer],
      app_explanations:q.whyWrongZh.map((w,i)=>`${L[i]}. ${w} / ${q.whyWrongEn?.[i]||''}`),
      topic:q.topicId+' '+t.titleZh,decision:d?{label:d.label+' / '+d.labelEn,example:d.zh+' / '+d.en}:undefined,
      reason_the_learner_ticked:Number.isInteger(why)?StudyCoach.reasons[why]?.[0]:undefined,official_terms:cut(official(t),2500)};
  }
  const mistakes=(C,rows)=>rows.slice(0,100).map(({q,chosen,n,unsure,sec})=>({n,topic:q.topicId,question:q.stemEn,chose:chosen>=0?q.options[chosen].en:'no answer',
    key:q.options[q.answer].en,guessed:!!unsure,...(sec!==undefined&&{seconds:sec}),decision:C.DECISIONS[q.decisionId]?.labelEn}));
  // The rows of the lesson's table of official terms, without its heading.
  const terms=t=>official(t).split('\n').filter(l=>/^\|(?![-| ]+$)/.test(l)&&!/^\| ?(English|英文)/.test(l)).join('\n');
  /** The whole course in short, for questions that name no lesson. */
  const course=C=>({lessons:Object.fromEntries(C.TOPICS.map(t=>[t.id+' '+t.titleZh,t.lesson.keyPoints.map(k=>k.zh)])),official_terms:C.TOPICS.map(terms).join('\n'),
    learner:{lessons_read:C.TOPICS.filter(t=>C.state.lessonsDone[t.id]).map(t=>t.id),weak_decisions:weak(C,8).map(id=>C.DECISIONS[id].topic+' '+C.DECISIONS[id].label)}});

  /** Decision points that need work, the most recent mistakes first. */
  function weak(C,max=6){
    const m=StudySeven.analyze(C),last={};
    for(const [id,s] of Object.entries(C.state.qStats)){
      const q=C.Q_MAP[id];
      if(q&&s.lastAt&&(s.lastCorrect===false||s.uncertain))last[q.decisionId]=Math.max(last[q.decisionId]||0,s.lastAt);
    }
    return Object.keys(last).filter(id=>C.DECISIONS[id]&&m.decisions[id]?.weak).sort((a,b)=>last[b]-last[a]).slice(0,max);
  }
  const seen=(C,id)=>C.QUESTIONS.filter(q=>q.decisionId===id&&(C.state.exposed[q.id]||C.state.qStats[q.id])).slice(0,4).map(q=>cut(q.stemEn,260));
  // What the learner picked when they went wrong, so that a new option can test the same mix-up.
  const errors=(C,id)=>C.QUESTIONS.filter(q=>q.decisionId===id).flatMap(q=>(C.state.journal?.[q.id]||[]).filter(r=>r[2]>=0&&r[2]!==q.answer).slice(-1)
    .map(r=>({at:r[0],question:cut(q.stemEn,260),chose:q.options[r[2]].en,key:q.options[q.answer].en}))).sort((a,b)=>b.at-a.at).slice(0,3).map(({at,...x})=>x);
  // Stems of earlier AI questions, so that a new set does not repeat them.
  const past=()=>{try{const x=JSON.parse(localStorage.getItem('cisa_ai_seen'));return x&&typeof x==='object'?x:{};}catch{return {};}};
  function remember(questions){
    const x=past();
    for(const q of questions)x[q.target]=[...(Array.isArray(x[q.target])?x[q.target]:[]),cut(q.en,260)].slice(-8);
    try{localStorage.setItem('cisa_ai_seen',JSON.stringify(x));}catch{}
  }
  const targets=(C,ids)=>({targets:ids.map(id=>{
    const d=C.DECISIONS[id],t=C.TOPIC_MAP[d.topic],written=past()[id];
    return {id,topic:d.topic+' '+t.titleEn,decision:d.labelEn+' / '+d.label,key_points:t.lesson.keyPoints.map(k=>k.en+' / '+k.zh),exam_tips:t.lesson.examTipsEn,
      worked_example:d.en,learner_mistakes:errors(C,id),already_seen:[...seen(C,id),...(Array.isArray(written)?written:[])]};
  }),official_terms:cut([...new Set(ids.map(id=>C.DECISIONS[id].topic))].map(id=>terms(C.TOPIC_MAP[id])).join('\n'),9000)});

  function record(C){
    const s=C.state,m=StudySeven.analyze(C),I=StudyPath.build(C),a=StudyCalendar.build(C,m),days=(n)=>Object.entries(s.activity).filter(([d])=>d>=C.todayStr(1-n));
    const why={};
    for(const q of Object.values(s.qStats))if(Number.isInteger(q.reason))why[StudyCoach.reasons[q.reason]?.[0]]=(why[StudyCoach.reasons[q.reason]?.[0]]||0)+1;
    const log={};
    for(const [id,rows] of Object.entries(s.journal||{})){
      const t=C.Q_MAP[id]?.topicId;
      if(!t)continue;
      const l=log[t]||={sure:0,sec:0,n:0};
      for(const r of rows){if(r[2]>=0&&!(r[3]&(StudyProgress.RIGHT|StudyProgress.GUESS)))l.sure++;if(r[5]>0){l.sec+=r[5];l.n++;}}
    }
    const topics=C.TOPICS.map(t=>({t,x:m.topics[t.id]})).filter(({t,x})=>x.covered||s.lessonsDone[t.id]).map(({t,x})=>({
      id:t.id,title:t.titleZh,lesson_read:!!s.lessonsDone[t.id],questions_done:x.covered,first_try_sure_and_right:x.confident+' of '+x.first,
      wrong_but_sure:log[t.id]?.sure||0,average_seconds:log[t.id]?.n?Math.round(log[t.id].sec/log[t.id].n):undefined,
      delayed_recall_right:x.retained+' of '+x.delayed,still_wrong_or_unsure:x.weak}));
    return {today:C.todayStr(),exam_date:a.plan.exam||'not booked',minutes_per_day:a.plan.minutes,study_days_per_week:a.plan.days?.length,
      lessons_read:C.TOPICS.filter(t=>s.lessonsDone[t.id]).length+' of '+C.TOPICS.length,due_reviews:C.getDueWrongIds().length,
      active_days_last_14:days(14).filter(([,v])=>v.q||v.lessons).length,questions_last_7_days:days(7).reduce((n,[,v])=>n+(v.q||0),0),
      modules_passed:C.SECTIONS.filter(x=>I.mods[x.id]?.passed).map(x=>x.id),next_step_in_app:StudyPathView.describe(C,I.now,I).title,
      next_lessons:StudyPath.ORDER.flatMap(id=>C.SECTION_MAP[id].topicIds).filter(id=>!s.lessonsDone[id]).slice(0,10).map(id=>({id,title:C.TOPIC_MAP[id].titleZh})),
      topics,reasons_the_learner_ticked:why,
      weak_decisions:weak(C,14).map(id=>({topic:C.DECISIONS[id].topic,label:C.DECISIONS[id].label,example:cut(C.DECISIONS[id].zh,160)})),
      papers:s.mockHistory.slice(0,6).map(r=>({paper:Exam.modeName[r.mode]||r.mode,date:r.date,right:r.correct+' of '+r.total,guessed:+r.doubts||0,unanswered:+r.unanswered||0,
        by_module:Object.entries(r.bySection||{}).map(([k,v])=>k+' '+v.correct+'/'+v.total).join(', ')}))};
  }
  // [company, [weak point for the learner afterwards, weak point for the tutor]]
  const COMPANIES=[
    ['一家有 40 间分店的连锁药房，去年把销售系统搬到云端',[['离职员工的云端账户几星期后才停用','former staff keep access to the cloud console for weeks'],['备份有做，但从来没有试过还原','backups are made but never restored as a test'],['云服务合同没有审计权','the cloud contract has no right to audit']]],
    ['一家物流公司，自己开发的调度系统每两周上线一次',[['同一个开发员可以写、批准和上线同一项变更','the same developer can write, approve and release a change'],['紧急变更事后没有人复核','emergency changes are not reviewed afterwards'],['测试数据用了真实的客户地址','test data contains real customer addresses']]],
    ['一家制造业集团的子公司，IT 由总部和外判商共同负责',[['风险登记册没有负责人','nobody owns the risk register'],['外判商自己报服务水平，没有人核对','the outsourcer reports its own service levels without checks'],['管理员密码写在共用的试算表','shared administrator passwords in a spreadsheet']]],
    ['一家网上保险经纪，上月发生过账户被盗用',[['日志有记录，但没有人看警报','logs exist but nobody reads the alerts'],['事故还没找到根本原因就结案','the incident was closed without finding the root cause'],['客服可以替客户关掉一次性密码','one-time codes can be switched off by call centre staff']]],
    ['一家私家医院，刚换了电子病历系统',[['数据迁移还没核对，旧系统已经关闭','the old system was shut down before the data migration was reconciled'],['恢复时间目标由 IT 自己定，没有问过病房','the recovery time objective was set by IT without the wards'],['急症室的医生共用一个登录','doctors share one login in the emergency room']]],
  ];
  const company=known=>{const [zh,w]=COMPANIES[Math.floor(Math.random()*COMPANIES.length)];return {zh,weak:w.map(x=>x[0]),context:{company:zh,[known?'weak_points_known_to_both':'weak_points_known_only_to_you']:w.map(x=>x[1])}};};
  const drill=(C,ids,topics)=>({decisions:ids.map(id=>({topic:C.DECISIONS[id].topic,label:C.DECISIONS[id].label,example:C.DECISIONS[id].zh+' / '+C.DECISIONS[id].en})),
    topics:topics.map(id=>({id,title:C.TOPIC_MAP[id].titleZh,key_points:C.TOPIC_MAP[id].lesson.keyPoints.map(k=>k.zh)}))});
  /** Lessons read, the newest first, then the next one on the route. */
  function recent(C,n=8){
    const read=C.TOPICS.filter(t=>C.state.lessonsDone[t.id]).sort((a,b)=>C.state.lessonsDone[b.id]-C.state.lessonsDone[a.id]).map(t=>t.id);
    const next=StudyPath.ORDER.flatMap(id=>C.SECTION_MAP[id].topicIds).filter(id=>!C.state.lessonsDone[id]);
    return [...read,...next].slice(0,n);
  }
  /** What a written case should draw on: one domain, or the learner's weak points. */
  function casework(C,where,earlier=[]){
    const pool=where==='weak'?[...new Set(weak(C,12).map(id=>C.DECISIONS[id].topic).concat(recent(C,6)))]:C.TOPICS.filter(t=>t.id[0]===where).map(t=>t.id);
    // Topics come in a new mix each time, the weak ones first.
    const mixed=where==='weak'?pool:pool.map(id=>[Math.random(),id]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),ids=mixed.slice(0,6);
    return {topics:ids.map(id=>{const t=C.TOPIC_MAP[id];return {id,title:t.titleZh+' / '+t.titleEn,key_points:t.lesson.keyPoints.map(k=>k.zh+' / '+k.en)};}),
      learner_often_misses:weak(C,8).map(id=>C.DECISIONS[id].topic+' '+C.DECISIONS[id].label),official_terms:ids.map(id=>terms(C.TOPIC_MAP[id])).join('\n'),earlier_cases:earlier.slice(0,12)};
  }
  return {casework,lesson,question,mistakes,weak,targets,remember,record,course,company,drill,recent};
})();
