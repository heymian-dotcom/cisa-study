'use strict';
// A small in-memory copy of the app's index and answer records, so that the
// rules can be tested over many study days without a browser.
global.window=globalThis;
for(const f of ['lessons','bank-1','bank-2','bank-3','bank-4','bank-5','library','methods','guide','terms','ja','path'])require('../content/'+f+'.js');
const Exam=require('../exam.js'),Objectives=require('../objectives.js'),P=require('../progress.js');
const data=window.__CISA_DATA__,PARTS=data.syllabus.parts,QUESTIONS=data.questions;
const Q_MAP=Object.fromEntries(QUESTIONS.map(q=>[q.id,q]));
const SECTION_MAP={},TOPIC_MAP={},TOPICS=[],SECTIONS=[];
for(const p of PARTS){
  p.topicIds=[];p.questionIds=[];
  for(const s of p.sections){
    Object.assign(s,{part:p.part,topicIds:[],questionIds:[]});
    SECTION_MAP[s.id]=s;SECTIONS.push(s);
    for(const t of s.topics){
      Object.assign(t,{part:p.part,sectionId:s.id,sectionWeight:s.weight,questionIds:[],testIds:[]});
      TOPIC_MAP[t.id]=t;TOPICS.push(t);
      s.topicIds.push(t.id);p.topicIds.push(t.id);
    }
  }
}
const EXAM={part:0,questions:data.syllabus.questions,minutes:data.syllabus.minutes,weight:100,sections:SECTIONS,
  topicIds:TOPICS.map(t=>t.id),questionIds:[]};
for(const q of QUESTIONS){
  const t=TOPIC_MAP[q.topicId];
  q.part=t.part;q.sectionId=t.sectionId;
  if(q.form){t.testIds.push(q.id);continue;}
  for(const x of [t,SECTION_MAP[t.sectionId],PARTS[t.part-1],EXAM])x.questionIds.push(q.id);
}
const OBJECTIVES=Objectives.index(TOPICS,Q_MAP),DECISIONS=Objectives.classify(TOPICS,Q_MAP);
const REF_INDEX=Objectives.resources(window.__CISA_LIBRARY__,QUESTIONS);
const PART_MAP={0:EXAM,...Object.fromEntries(PARTS.map(p=>[p.part,p]))};

function learner({today='2027-01-04',seed=7}={}){
  let r=seed,n=0,tick=0;
  const rnd=()=>((r=(r*48271)%2147483647)/2147483647);
  const C={PARTS,EXAM,EXAMS:[EXAM],PART_MAP,SECTIONS,SECTION_MAP,TOPIC_MAP,TOPICS,Q_MAP,QUESTIONS,OBJECTIVES,DECISIONS,REF_INDEX,today,rnd,
    todayStr:(d=0)=>P.addDay(C.today,d),
    shuffle(list){
      const a=list.slice();
      for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
      return a;
    },
    state:{meta:{planAt:0},plan:{startDate:today,examDate:P.addDay(today,140),daysPerWeek:5},
      settings:{dailyGoalQ:15,focusPart:0},lessonsDone:{},qStats:{},wrongSrs:{},exposed:{},mockHistory:[],
      activity:{},tombstones:{lessons:{},bookmarks:{},wrongSrs:{}}},
    touchPlan(){C.state.meta.planAt=1;},touchSettings(){},saveState(){},
    now:()=>Date.parse(C.today+'T08:00:00')+(++tick)*1000,
    session:prefix=>prefix+(++n).toString(36)};
  C.go=days=>{C.today=P.addDay(C.today,days);tick=0;};
  C.read=(...ids)=>{for(const id of ids){
    C.state.lessonsDone[id]=C.now();
    (C.state.activity[C.today]||={q:0,cards:0,lessons:0}).lessons++;
  }};
  C.answer=(id,ok,{review=false,uncertain=false,timed=false,session=C.session('P'),fresh}={})=>{
    const q=Q_MAP[id],s=C.state,choice=ok?q.answer:(q.answer+1)%4,now=C.now();
    const st=s.qStats[id]||{attempts:0,correct:0};
    const first=!st.attempts&&!st.lastAt&&!review&&(fresh??!s.exposed[id]);
    P.record(s,q,choice,{at:now,session,uncertain,fresh:first,review,timed,date:C.today,spent:80});
    if(!st.attempts)Object.assign(st,{firstAt:now,firstCorrect:ok,firstUnsure:uncertain,firstSeen:!first});
    Object.assign(st,{attempts:st.attempts+1,correct:st.correct+ok,lastAns:choice,lastCorrect:ok,lastAt:now,uncertain});
    if(!ok||uncertain)st.gapAt=now;
    s.qStats[id]=st;s.exposed[id]||=now;
    if(!ok||uncertain)s.wrongSrs[id]={ef:2.5,interval:0,reps:0,due:C.today,updatedAt:now};
    else if(review&&s.wrongSrs[id])Object.assign(s.wrongSrs[id],{interval:3,reps:1,due:P.addDay(C.today,3),updatedAt:now});
    (s.activity[C.today]||={q:0,cards:0,lessons:0}).q++;
  };
  // Answers a set in one sitting. "wrong" is a count or a test on the row.
  C.sit=(ids,prefix,wrong=0,x={})=>{
    const session=C.session(prefix);
    ids.forEach((id,i)=>C.answer(id,typeof wrong==='function'?!wrong(id,i):i>=wrong,{...x,session}));
    return session;
  };
  C.paper=(mode,wrong=0)=>{
    const s=Exam.paper(C,0,mode),answers={},id=C.session('M');
    const miss=typeof wrong==='function'?wrong:(q,i)=>i<wrong;
    s.qids.forEach((q,i)=>{answers[i]=miss(q,i)?(Q_MAP[q].answer+1)%4:Q_MAP[q].answer;});
    const r={id,date:C.today,...Exam.summarize({...s,answers,doubts:{},spent:{},leftSec:100},Q_MAP),
      detail:{qids:s.qids,answers,doubts:{},spent:s.qids.map(()=>80)}};
    s.qids.forEach((q,i)=>C.answer(q,!miss(q,i),{session:id,timed:true,fresh:s.fresh.includes(q)}));
    C.state.mockHistory.unshift(r);
    return r;
  };
  return C;
}
module.exports={learner,data,PARTS,EXAM,SECTIONS,SECTION_MAP,TOPIC_MAP,TOPICS,Q_MAP,QUESTIONS,OBJECTIVES,DECISIONS,
  path:window.__CISA_PATH__,library:window.__CISA_LIBRARY__};
