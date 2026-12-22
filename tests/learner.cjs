'use strict';
// A small in-memory copy of the app's index and answer records, so that the
// learning route can be tested over many study days without a browser.
const Exam=require('../exam.js'),Objectives=require('../objectives.js');
const Seven=require('../adaptive.js'),P=require('../progress.js'),K=require('../calendar.js');
global.window={CIA_BANK:[]};
for(const f of ['content/lessons','content/foundation','content/cases','content/applied','content/explanations',
  'content/decisions','content/flashcards','content/standards','content/skills','content/path','bank/reinforcement',
  'bank/diagnosis','bank/part1','bank/part2','bank/part3'])require('../'+f+'.js');
const data=window.__CIA_DATA__,PARTS=data.syllabus.parts;
const QUESTIONS=data.questions.concat(data.cases,data.applied,Exam.parseBank(window.CIA_BANK));
const Q_MAP=Object.fromEntries(QUESTIONS.map(q=>[q.id,q]));
const SECTION_MAP={},TOPIC_MAP={},TOPICS=[];
for(const p of PARTS){
  p.topicIds=[];p.questionIds=[];
  for(const s of p.sections){
    Object.assign(s,{part:p.part,topicIds:[],questionIds:[]});
    SECTION_MAP[s.id]=s;
    for(const t of s.topics){
      Object.assign(t,{part:p.part,sectionId:s.id,sectionWeight:s.weight,questionIds:[],testIds:[]});
      TOPIC_MAP[t.id]=t;TOPICS.push(t);
      s.topicIds.push(t.id);p.topicIds.push(t.id);
    }
  }
}
for(const q of QUESTIONS){
  const t=TOPIC_MAP[q.topicId];
  q.part=t.part;q.sectionId=t.sectionId;
  if(q.form){t.testIds.push(q.id);continue;}
  t.questionIds.push(q.id);
  SECTION_MAP[t.sectionId].questionIds.push(q.id);
  PARTS[t.part-1].questionIds.push(q.id);
}
const OBJECTIVES=Objectives.index(TOPICS,Q_MAP,window.CIA_OBJECTIVES);
const DECISIONS=Objectives.classify(TOPICS,Q_MAP,window.CIA_DECISIONS);

function learner({today='2027-01-04',seed=7}={}){
  let r=seed,n=0,tick=0;
  const rnd=()=>((r=(r*48271)%2147483647)/2147483647);
  const C={PARTS,PART_MAP:Object.fromEntries(PARTS.map(p=>[p.part,p])),SECTION_MAP,TOPIC_MAP,TOPICS,Q_MAP,QUESTIONS,
    OBJECTIVES,DECISIONS,today,rnd,
    todayStr:(d=0)=>P.addDay(C.today,d),
    shuffle(list){
      const a=list.slice();
      for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
      return a;
    },
    state:{meta:{planAt:0},plan:{scope:'all',startDate:today,examDate:P.addDay(today,84),daysPerWeek:5},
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
    P.record(s,q,choice,{at:now,session,uncertain,fresh:first,review,timed,date:C.today,spent:60});
    if(!st.attempts)Object.assign(st,{firstAt:now,firstCorrect:ok,firstUnsure:uncertain,firstSeen:!first});
    Object.assign(st,{attempts:st.attempts+1,correct:st.correct+ok,lastAns:choice,lastCorrect:ok,lastAt:now,uncertain});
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
  C.paper=(k,mode,wrong=0)=>{
    const s=Exam.paper(C,k,mode),answers={},id=C.session('M');
    s.qids.forEach((q,i)=>{answers[i]=i>=wrong?Q_MAP[q].answer:(Q_MAP[q].answer+1)%4;});
    const r={id,date:C.today,...Exam.summarize({...s,answers,doubts:{},spent:{},leftSec:100},Q_MAP),
      detail:{qids:s.qids,answers,doubts:{},spent:s.qids.map(()=>60)}};
    s.qids.forEach((q,i)=>C.answer(q,i>=wrong,{session:id,timed:true,fresh:s.fresh.includes(q)}));
    C.state.mockHistory.unshift(r);
    return r;
  };
  return C;
}
module.exports={learner,content:window.__CIA_PATH__,PARTS,SECTION_MAP,TOPIC_MAP,TOPICS,Q_MAP,QUESTIONS,OBJECTIVES};
