// The practice plan is advisory. Its dates are local calendar days. Paper
// length and timing come from the exam blueprint, never from study speed.
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const P=node?require('./progress.js'):root.StudyProgress;
  const Seven=node?require('./adaptive.js'):root.StudySeven;
  const E=node?require('./exam.js'):root.Exam;
  const span=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
  const weekday=d=>new Date(d+'T12:00:00').getDay()||7;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const add=P.addDay;
  const weekdays=n=>[[],[6],[3,6],[1,3,6],[1,3,5,6],[1,2,3,4,5],[1,2,3,4,5,6],[1,2,3,4,5,6,7]][clamp(n,1,7)].slice();
  function scope(C){
    return [1,2,3].includes(+C.state.plan?.scope)?+C.state.plan.scope:0;
  }
  function config(C,k=scope(C),today=C.todayStr()){
    const old=C.state.plan||{},custom=old.routes?.[k];
    const from=old.startDate||today;
    const common=old.routes?.[0]||(k&&scope(C)===0&&!old.routes&&
      (C.state.meta?.planAt||old.examDate&&span(from,old.examDate)!==84)?config(C,0,today):null);
    const v1=scope(C)===k&&!custom&&(C.state.meta?.planAt||old.examDate&&span(from,old.examDate)!==84);
    const inherited=k&&common?{...common,exam:'',done:false,updated:0}:{};
    const legacy=v1?{exam:old.examDate||'',goal:C.state.settings?.dailyGoalQ||0,days:weekdays(old.daysPerWeek||5),
      minutes:clamp(Math.ceil((C.state.settings?.dailyGoalQ||14)*107/60),5,600)}:{};
    const p={start:from,exam:'',minutes:25,days:weekdays(6),goal:0,done:false,weeks:16,updated:0,...inherited,...legacy,...custom};
    const end=p.exam||(!custom&&common?.exam&&!v1?common.exam:add(p.start,p.weeks*7));
    return {...p,part:k,end,preset:!custom&&!v1&&!common};
  }
  function set(C,k,value,primary=true){
    const st=C.state,plan=st.plan;
    // Materialize a prior single-scope v1 schedule before switching away.
    const was=scope(C);
    if(was!==k&&!plan.routes?.[was]){
      (plan.routes||={})[was]=P.plans({[was]:{...config(C,was),updated:Date.now()}})[was];
    }
    const p=P.plans({[k]:{...config(C,k),...value,updated:Date.now()}})[k];
    if(!p)return;
    (plan.routes||={})[k]=p;
    if(primary||scope(C)===k){
      Object.assign(plan,{scope:String(k||'all'),examDate:p.exam||add(p.start,p.weeks*7),
        startDate:p.start,daysPerWeek:p.days.length,hoursPerDay:p.minutes/60});
      if(primary)st.settings.focusPart=k;
      st.settings.dailyGoalQ=p.goal||time(C,k,p).goal;
      C.touchSettings();
    }
    C.touchPlan();
    C.saveState();
    return p;
  }
  // Estimate from up to 100 recent timed answers. Exclude skipped items and
  // missing timestamps from older backups. Reserve time to read the feedback.
  function time(C,k,p){
    const values=[];
    for(const r of C.state.mockHistory||[]){
      if(k&&r.part!==k||!r.detail||r.mode==='archive')continue;
      const {answers,spent}=r.detail;
      for(const i of Object.keys(answers||{})){
        const t=spent?.[i];
        if(t>0&&Number.isFinite(t))values.push(clamp(t,15,240));
        if(values.length>=100)break;
      }
      if(values.length>=100)break;
    }
    const observed=values.length>=7;
    const pace=observed?clamp(values.reduce((n,t)=>n+t,0)/values.length,35,120):72;
    const each=pace+35,seconds=each*Seven.SIZE;
    const rounds=Math.floor(p.minutes*60/seconds);
    const auto=rounds?rounds*Seven.SIZE:Math.max(1,Math.floor(p.minutes*60/each));
    const goal=p.goal||auto;
    return {observed,sample:values.length,pace:Math.round(pace),minutes:Math.ceil(seconds/60),goal,auto,
      planned:Math.ceil(goal*each/60),rounds:Math.ceil(goal/Seven.SIZE)};
  }
  function evidence(C,p){
    const reports=(C.state.mockHistory||[]).filter(r=>r.part===p.part&&E.forms.includes(r.mode)&&r.detail);
    const first=E.forms.map(f=>reports.filter(r=>r.mode===f).at(-1));
    // Preparing to sit a part again needs papers taken since the last sitting.
    const route=C.state.plan?.routes?.[p.part],since=!route?.done&&route?.retake?.date||'';
    const eligible=first.filter(r=>E.reached(p,r)&&(!since||r.date>since)).length;
    const unseen=E.forms.filter((f,i)=>!first[i]&&!C.QUESTIONS.some(q=>q.form===f&&q.part===p.part&&
      (C.state.exposed[q.id]||C.state.qStats[q.id]?.attempts||C.state.qStats[q.id]?.lastAt)));
    return {first,eligible,unseen,reports};
  }
  // Schedule up to two independent qualifying attempts. A first unsuccessful
  // attempt may open room for the third paper. Each reservation also needs
  // a later study day for debriefing before the target.
  function reserve(C,m,tracks,dates,blocked,days){
    const requests=[],slots=[],post={},used=new Set(),past=[],missing=[];
    const gap=(a,b)=>Math.abs(span(a,b));
    for(const x of tracks){
      const {part,end,unseen,eligible,reports}=x;
      for(const r of reports)if(P.validDay(r.date))past.push({d:r.date,part,id:r.id,mode:r.mode,end});
      const need=Math.max(0,2-eligible);
      if(unseen.length<need)missing.push({part,why:'stock',n:need-unseen.length});
      const count=Math.min(need,unseen.length);
      for(let j=0;j<count;j++)requests.push({part,end,mode:unseen[j],target:add(end,count===2&&!j?-33:-14)});
    }
    past.sort((x,y)=>y.d.localeCompare(x.d));
    for(const r of past){
      if(r.d>m.today||gap(r.d,m.today)>10)continue;
      const d=dates.find(d=>d>r.d&&d<r.end&&!past.some(t=>t.d===d));
      if(!d||gap(d,r.d)>8)continue;
      // Do not roll yesterday's feedback forward indefinitely.
      const earlier=Array.from({length:Math.min(7,span(r.d,d)-1)},(_,i)=>add(r.d,i+1));
      if(earlier.some(v=>v<m.today&&!blocked.has(v)&&days.includes(weekday(v))))continue;
      if(!used.has(d)){post[d]=r;used.add(d);}
    }
    for(const r of requests.sort((x,y)=>x.target.localeCompare(y.target)||x.part-y.part)){
      const pairs=[];
      for(let i=0;i<dates.length;i++){
        const d=dates[i],next=dates[i+1];
        if(!next||next>=r.end||span(d,r.end)>44||span(d,r.end)<3||blocked.has(add(d,1))||
          used.has(d)||used.has(next)||d===m.today&&C.state.activity?.[d]?.q)continue;
        if([...past,...slots].some(t=>gap(t.d,d)<(r.part===t.part?5:2)))continue;
        pairs.push({d,next});
      }
      const best=pairs.sort((x,y)=>gap(x.d,r.target)-gap(y.d,r.target)||x.d.localeCompare(y.d))[0];
      if(!best){missing.push({part:r.part,n:1,why:'time'});continue;}
      const slot={...r,...best};
      slots.push(slot);used.add(slot.d);used.add(slot.next);
      post[slot.next]=slot;
    }
    slots.sort((x,y)=>x.d.localeCompare(y.d));
    // The nearest available date always gets the earliest unused form.
    for(const track of tracks)slots.filter(x=>x.part===track.part).forEach((x,i)=>{x.mode=track.unseen[i];});
    return {slots,post,past,missing};
  }

  function build(C,m,k=scope(C)){
    const today=m.today,plan=config(C,k,today),pace=time(C,k,plan);
    const all=C.PARTS.map(p=>{
      const cfg=config(C,p.part,today),part=p.part;
      const missing=E.assignments(C,part,p.topicIds).reduce((n,row)=>n+row.needed,0);
      return {part,cfg,missing,end:cfg.end,...evidence(C,p)};
    });
    const exams=all.filter(x=>x.cfg.exam&&!x.cfg.done);
    const blocked=new Set(exams.map(x=>x.end));
    const relevant=all.filter(x=>!k||x.part===k);
    const active=relevant.filter(x=>!x.cfg.done&&x.end>today);
    const end=active.length?active.map(x=>x.end).sort().at(-1):plan.end;
    const dates=[],first=plan.start>today?plan.start:today;
    if(active.length)for(let i=0;i<clamp(span(first,end),0,730);i++){
      const d=add(first,i);
      if(plan.days.includes(weekday(d))&&!blocked.has(d))dates.push(d);
    }
    const {slots,post,past,missing}=reserve(C,m,active,dates,blocked,plan.days);
    const reserved=new Map(slots.map(x=>[x.d,x]));
    const study=new Set(dates);
    const doneToday=past.find(r=>r.d===today);
    function task(d){
      const tests=exams.filter(x=>x.end===d).map(x=>x.part);
      if(tests.length)return {d,type:'exam',tests,goal:0};
      if(d===today&&doneToday)return {d,type:'finished',goal:0,...doneToday};
      if(!study.has(d))return {d,type:d<first?'before':d>=end?'after':'rest',goal:0};
      if(reserved.has(d))return {d,type:'mock',goal:0,...reserved.get(d)};
      if(post[d])return {d,type:'report',goal:0,part:post[d].part,mode:post[d].mode,id:post[d].id};
      const parts=active.filter(t=>t.end>d).map(t=>t.part);
      const goal=active.some(t=>t.end>d&&span(d,t.end)<=3)?Math.min(7,pace.goal):pace.goal;
      return {d,type:'practice',goal,parts};
    }
    const week=Array.from({length:7},(_,i)=>task(add(today,i)));
    const now=week[0];
    const studied=k?m.activeDays[today]?.[k]?.q||0:C.state.activity?.[today]?.q||0;
    const days=dates.map(task);
    const capacity=days.reduce((n,v)=>n+v.goal,0);
    const left=Math.max(0,capacity-Math.min(studied,now.goal));
    const needed=active.reduce((n,v)=>n+v.missing,0);
    const deadlines=active.map(x=>{
      const need=active.filter(v=>v.end<=x.end).reduce((n,v)=>n+v.missing,0);
      const cap=Math.max(0,days.filter(v=>v.d<x.end).reduce((n,v)=>n+v.goal,0)-Math.min(studied,now.goal));
      return {d:x.end,need,cap,part:x.part};
    }).sort((a,b)=>a.d.localeCompare(b.d));
    const tight=deadlines.find(x=>x.need>x.cap);
    const shortfall=missing.filter(x=>x.why==='time').length;
    return {today,k,plan,pace,all,active,slots,dates,days,week,exams,now,studied,blocked,
      left,needed,tight,shortfall,missing,end,remaining:span(today,end),task};
  }
  function weeks(info){
    const rows=[];
    for(let i=0;i<=clamp(info.remaining,0,730);i+=7){
      const start=add(info.today,i),end=add(info.today,Math.min(i+6,info.remaining));
      if(end<start)continue;
      const days=Array.from({length:span(start,end)+1},(_,j)=>info.task(add(start,j)));
      const n=days.reduce((a,d)=>a+d.goal,0);
      if(days.every(d=>d.type==='after'))continue;
      rows.push({start,end,days,n});
    }
    return rows;
  }
  const api={config,set,scope,time,evidence,build,weekday,weekdays,span,weeks};
  if(node)module.exports=api;
  else root.StudyCalendar=api;
})(globalThis);
