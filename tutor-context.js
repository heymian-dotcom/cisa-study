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
      topic:q.topicId+' '+t.titleZh,decision:d?{zh:d.zh,en:d.en,label:d.label}:undefined,
      reason_the_learner_ticked:Number.isInteger(why)?StudyCoach.reasons[why]?.[0]:undefined,official_terms:cut(official(t),2500)};
  }
  const mistakes=(C,rows)=>rows.slice(0,40).map(({q,chosen,n,unsure})=>({n,topic:q.topicId,question:q.stemEn,options:q.options.map((o,i)=>L[i]+'. '+o.en),
    chose:chosen>=0?L[chosen]:'no answer',key:L[q.answer],guessed:!!unsure,decision:C.DECISIONS[q.decisionId]?.en}));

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
  const targets=(C,ids)=>({targets:ids.map(id=>{
    const d=C.DECISIONS[id],t=C.TOPIC_MAP[d.topic];
    return {id,topic:d.topic+' '+t.titleEn,decision:d.labelEn+' / '+d.label,principle:d.en,principle_zh:d.zh,already_seen:seen(C,id)};
  }),official_terms:cut([...new Set(ids.map(id=>C.DECISIONS[id].topic))].map(id=>official(C.TOPIC_MAP[id])).join('\n'),9000)});

  function record(C){
    const s=C.state,m=StudySeven.analyze(C),I=StudyPath.build(C),a=StudyCalendar.build(C,m),days=(n)=>Object.entries(s.activity).filter(([d])=>d>=C.todayStr(1-n));
    const why={};
    for(const q of Object.values(s.qStats))if(Number.isInteger(q.reason))why[StudyCoach.reasons[q.reason]?.[0]]=(why[StudyCoach.reasons[q.reason]?.[0]]||0)+1;
    const topics=C.TOPICS.map(t=>({t,x:m.topics[t.id]})).filter(({t,x})=>x.covered||s.lessonsDone[t.id]).map(({t,x})=>({
      id:t.id,title:t.titleZh,lesson_read:!!s.lessonsDone[t.id],questions_done:x.covered,first_try_sure_and_right:x.confident+' of '+x.first,
      delayed_recall_right:x.retained+' of '+x.delayed,still_wrong_or_unsure:x.weak}));
    return {today:C.todayStr(),exam_date:a.plan.exam||'not booked',minutes_per_day:a.plan.minutes,study_days_per_week:a.plan.days?.length,
      lessons_read:C.TOPICS.filter(t=>s.lessonsDone[t.id]).length+' of '+C.TOPICS.length,due_reviews:C.getDueWrongIds().length,
      active_days_last_14:days(14).filter(([,v])=>v.q||v.lessons).length,questions_last_7_days:days(7).reduce((n,[,v])=>n+(v.q||0),0),
      modules_passed:C.SECTIONS.filter(x=>I.mods[x.id]?.passed).map(x=>x.id),next_step_in_app:StudyPathView.describe(C,I.now,I).title,
      topics,reasons_the_learner_ticked:why,
      weak_decisions:weak(C,14).map(id=>({topic:C.DECISIONS[id].topic,label:C.DECISIONS[id].label,principle:cut(C.DECISIONS[id].zh,160)})),
      papers:s.mockHistory.slice(0,6).map(r=>({paper:Exam.modeName[r.mode]||r.mode,date:r.date,right:r.correct+' of '+r.total,guessed:+r.doubts||0,unanswered:+r.unanswered||0,
        by_module:Object.entries(r.bySection||{}).map(([k,v])=>k+' '+v.correct+'/'+v.total).join(', ')}))};
  }
  const COMPANIES=[
    ['一家有 40 间分店的连锁药房，去年把销售系统搬到云端',['former staff keep access to the cloud console for weeks','backups are made but never restored as a test','the cloud contract has no right to audit']],
    ['一家物流公司，自己开发的调度系统每两周上线一次',['the same developer can write, approve and release a change','emergency changes are not reviewed afterwards','test data contains real customer addresses']],
    ['一家制造业集团的香港子公司，IT 由总部和外判商共同负责',['nobody owns the risk register','the outsourcer reports its own service levels without checks','shared administrator passwords in a spreadsheet']],
    ['一家网上保险经纪，上月发生过账户被盗用',['logs exist but nobody reads the alerts','the incident was closed without finding the root cause','one-time codes can be switched off by call centre staff']],
    ['一家私家医院，刚换了电子病历系统',['the old system was shut down before the data migration was reconciled','the recovery time objective was set by IT without the wards','doctors share one login in the emergency room']],
  ];
  const company=()=>{const [zh,weakness]=COMPANIES[Math.floor(Math.random()*COMPANIES.length)];return {zh,context:{company:zh,weak_points_known_only_to_you:weakness}};};
  const drill=(C,ids,topics)=>({decisions:ids.map(id=>({topic:C.DECISIONS[id].topic,label:C.DECISIONS[id].label,principle:C.DECISIONS[id].zh+' / '+C.DECISIONS[id].en})),
    topics:topics.map(id=>({id,title:C.TOPIC_MAP[id].titleZh,key_points:C.TOPIC_MAP[id].lesson.keyPoints.map(k=>k.zh)}))});
  /** Lessons read, the newest first, then the next one on the route. */
  function recent(C,n=8){
    const read=C.TOPICS.filter(t=>C.state.lessonsDone[t.id]).sort((a,b)=>C.state.lessonsDone[b.id]-C.state.lessonsDone[a.id]).map(t=>t.id);
    const next=StudyPath.ORDER.flatMap(id=>C.SECTION_MAP[id].topicIds).filter(id=>!C.state.lessonsDone[id]);
    return [...read,...next].slice(0,n);
  }
  return {lesson,question,mistakes,weak,targets,record,company,drill,recent};
})();
