// One route from the first primer to a passed exam. Every stage is derived
// from saved answers, reading marks and papers. Opening the app never writes
// progress, and a date can change what is recommended but not what is proven.
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const P=node?require('./progress.js'):root.StudyProgress;
  const E=node?require('./exam.js'):root.Exam;
  const Seven=node?require('./adaptive.js'):root.StudySeven;
  const K=node?require('./calendar.js'):root.StudyCalendar;

  // Governance and control vocabulary first, engagement work next, and the
  // management of the audit function last. Each part stays in one block.
  const ORDER=['1C','1A','1B','1D','2A','2B','2C','3D','3B','3C','3A'];
  const CORE=['N1','N2','N3','N4'];
  const PRIMERS=[...CORE,'N5','N6','N7','N8'];
  // The background a lesson takes for granted, offered just before it.
  const NEEDS={
    '1C5':['N8'],'1C7':['N6'],'1C8':['N7'],'1A4':['N7'],'1A5':['N6','N8'],'1D1':['N5','N6'],'1D4':['N8'],
    '2A2':['N7','N8'],'2A3':['N5','N6'],'2A6':['N8'],'2B1':['N8'],'2B4':['N6','N7'],'2B5':['N5'],
    '3B1':['N6'],'3B2':['N8'],'3D1':['N8'],'3D3':['N6'],'3D5':['N7'],
  };
  const SET=7,EACH=1.8;
  const cost={primer:6,read:12,sprint:45,review:n=>n*EACH,items:n=>n*EACH};
  // Coaching thresholds. None of them predicts an official score.
  const rule={first:7,firstPct:70,set:5,cap:14,recent:10,known:8,pass:80,sprint:18,strong:20};

  const checkSize=sec=>sec.topicIds.length<=5?14:21;
  const unseen=(C,id)=>!C.state.exposed[id]&&!C.state.qStats[id]?.attempts&&!C.state.qStats[id]?.lastAt;
  const last=a=>a[a.length-1];

  // ---------- Evidence ----------
  function scan(C,today){
    const runs=new Map(),day={review:new Set(),items:0,mixed:0,learn:false,timed:0};
    const mixed={};
    let lastMix='';
    for(const [id,list] of Object.entries(C.state.journal||{})){
      const q=C.Q_MAP[id];
      if(!q)continue;
      for(const e of list){
        if(e[2]<0)continue;
        const review=!!(e[3]&P.REVIEW),timed=!!(e[3]&P.TIMED);
        if(e[1]===today){
          if(review)day.review.add(id);
          else if(timed)day.timed++;
          else day.items++;
          if(timed)day.learn=true;
        }
        if(/^D\d/.test(e[4])){
          const m=mixed[e[4]]||={n:0,date:e[1]};
          m.n++;
          if(e[1]>m.date)m.date=e[1];
        }
        if(q.form||review)continue;
        let r=runs.get(e[4]);
        if(!r)runs.set(e[4],r={id:e[4],at:0,date:'',rows:[]});
        r.rows.push([q,!!(e[3]&P.RIGHT)&&!(e[3]&P.GUESS)]);
        if(e[0]>r.at){r.at=e[0];r.date=e[1];}
      }
    }
    for(const m of Object.values(mixed)){
      if(m.n<5)continue;
      if(m.date>lastMix)lastMix=m.date;
      if(m.date===today)day.mixed++;
    }
    const sets={},checks={};
    for(const r of runs.values()){
      // A lesson set or module check counts for the day once it is finished.
      const step=/^([SG])(\d[A-D])/.exec(r.id),of=step&&C.SECTION_MAP[step[2]];
      if(of&&r.date===today&&r.rows.length>=(step[1]==='G'?checkSize(of):SET))day.learn=true;
      const topics={};
      for(const [q,ok] of r.rows){
        const v=topics[q.topicId]||=[0,0];
        v[0]++;v[1]+=ok;
      }
      for(const [id,[n,ok]] of Object.entries(topics))
        if(n>=SET)(sets[id]||=[]).push({at:r.at,date:r.date,n,ok});
      const key=/^G(\d[A-D])-/.exec(r.id)?.[1],sec=key&&C.SECTION_MAP[key];
      if(!sec)continue;
      const rows=r.rows.filter(([q])=>q.sectionId===key);
      if(rows.length<checkSize(sec))continue;
      const miss={};
      for(const [q,ok] of rows)if(!ok)miss[q.topicId]=(miss[q.topicId]||0)+1;
      (checks[key]||=[]).push({id:r.id,at:r.at,date:r.date,n:rows.length,ok:rows.filter(x=>x[1]).length,miss});
    }
    for(const list of [...Object.values(sets),...Object.values(checks)])list.sort((a,b)=>a.at-b.at);
    return {sets,checks,day,lastMix};
  }

  function topic(C,I,id,fast){
    const t=C.TOPIC_MAP[id],st=C.state,first=[];
    let n=0;
    for(const key of t.questionIds){
      const s=st.qStats[key];
      if(!s?.attempts)continue;
      n++;
      if(s.firstSeen)continue;
      // Records from before first answers were kept have only totals. A clean
      // total helps to place the learner, but it never passes a module check.
      first.push(s.firstAt?[s.firstAt,!!s.firstCorrect&&!s.firstUnsure]:
        [s.lastAt||1,s.correct===s.attempts&&!s.uncertain]);
    }
    first.sort((a,b)=>a[0]-b[0]);
    let right=0,steady=false;
    first.forEach(([,ok],i)=>{
      right+=ok;
      if(i+1>=rule.first&&right*100>=(i+1)*rule.firstPct)steady=true;
    });
    const missing=t.objectiveIds.filter(k=>!C.OBJECTIVES[k].base.some(q=>st.qStats[q]?.attempts));
    const probe=st.qStats[t.testIds.find(k=>C.Q_MAP[k].form==='T')];
    const slip=!!probe&&(probe.lastAns===-1&&!probe.attempts||!!probe.firstAt&&(!probe.firstCorrect||probe.firstUnsure));
    const recent=first.slice(-rule.recent);
    const known=!missing.length&&recent.length===rule.recent&&recent.filter(x=>x[1]).length>=rule.known&&!slip;
    const practised=!missing.length&&(!!I.sets[id]?.some(s=>s.ok*SET>=s.n*rule.set)||steady||n>=rule.cap);
    const read=st.lessonsDone[id]||0;
    const done=practised&&!!read||fast&&known;
    return {id,n,first:first.length,right,read,known,practised,missing:missing.length,done,
      state:done?'done':read?'set':practised?'read':'new'};
  }

  function unit(C,I,id,fast,since=''){
    const sec=C.SECTION_MAP[id],size=checkSize(sec);
    const topics=sec.topicIds.map(t=>topic(C,I,t,fast));
    const checks=(I.checks[id]||[]).filter(r=>!since||r.date>since);
    const passed=checks.some(r=>r.ok*100>=r.n*rule.pass);
    const first=topics.reduce((n,t)=>n+t.first,0),right=topics.reduce((n,t)=>n+t.right,0);
    // Someone who has already drilled most of a module can prove it first.
    const early=fast&&!checks.length&&topics.some(t=>!t.done)&&
      topics.filter(t=>t.n>=rule.first).length*10>=topics.length*7&&right*100>=first*rule.firstPct;
    return {id,part:sec.part,size,topics,checks,passed,moved:passed||checks.length>=2,early,
      done:topics.filter(t=>t.done).length};
  }

  // ---------- Stages of one part ----------
  function stage(C,I,k,mods,info,primed){
    const p=C.PART_MAP[k],list=p.sections.map(s=>mods[s.id]);
    const since=info.retake?.date||'';
    const history=(C.state.mockHistory||[]).filter(r=>r.part===k&&r.detail);
    const learned=list.every(m=>m.moved);
    const probe=history.some(r=>r.mode==='T');
    const sprints=history.filter(r=>r.mode==='sprint'&&r.total===25&&!r.unanswered&&r.date>since);
    const good=new Set(sprints.filter(r=>r.correct-r.doubts>=rule.sprint).map(r=>r.date)).size;
    const joined=probe&&(good>=2||sprints.length>=4);
    const papers=K.evidence(C,p);
    // After a failed sitting only papers taken since then count. Someone with
    // a single unused form left cannot be asked for two.
    const target=Math.max(1,Math.min(2,papers.eligible+papers.unseen.length));
    let ready=papers.eligible>=(since?target:2),spare=null;
    if(!ready&&!papers.unseen.length&&papers.reports.length){
      const recent=papers.reports.slice().sort((a,b)=>b.date.localeCompare(a.date)||
        String(b.id).localeCompare(String(a.id),'en',{numeric:true}))[0];
      const from=recent.date>since?recent.date:since,goal=E.targets(p,recent);
      const sections=p.sections.filter(s=>(!goal||goal.bySection[s.id].gap>0)&&
        !(I.checks[s.id]||[]).some(r=>r.date>from&&r.ok*100>=r.n*rule.pass)).map(s=>s.id);
      const strong=new Set(sprints.filter(r=>r.date>from&&r.correct-r.doubts>=rule.strong).map(r=>r.date)).size;
      spare={sections,strong,from};
      ready=!sections.length&&strong>=2;
    }
    const step=!primed&&!list.some(m=>m.topics.some(t=>t.read))?0:!learned?1:!joined?2:!ready?3:4;
    return {...info,p,mods:list,history,learned,probe,sprints,good,joined,papers,target:since?target:2,ready,spare,stage:step};
  }

  function schedule(C,today){
    const shared=K.config(C,0,today).exam;
    return C.PARTS.map(({part:k})=>{
      const c=K.config(C,k,today),own=c.exam;
      // The preset length of a plan is not an exam date.
      const date=own||(shared&&c.end===shared&&shared>=today?shared:'');
      const done=!!c.done,waiting=!done&&!!own&&own<today;
      // Only a real exam day changes the order of study. A shared target date
      // sorts the parts and feeds the pace warning.
      return {k,done,waiting,date,own:!!own,left:own?K.span(today,own):null,
        retake:done?null:C.state.plan?.routes?.[k]?.retake||null};
    });
  }

  // ---------- The next step ----------
  function build(C,model){
    const today=C.todayStr(),st=C.state,focus=st.settings?.focusPart||0;
    const fast=st.settings?.path==='fast';
    const I=scan(C,today),tracks=schedule(C,today);
    const attempted=C.PARTS.reduce((n,p)=>n+p.questionIds.filter(id=>st.qStats[id]?.attempts).length,0);
    const lessons=Object.keys(st.lessonsDone).filter(id=>Object.hasOwn(C.TOPIC_MAP,id));
    const primers=PRIMERS.map(id=>({id,read:st.lessonsDone[id]||0}));
    const primed=CORE.every(id=>st.lessonsDone[id])||lessons.length>0||fast&&attempted>=50;
    const mods=Object.fromEntries(ORDER.map(id=>
      [id,unit(C,I,id,fast,tracks[C.SECTION_MAP[id].part-1].retake?.sections.includes(id)?
        tracks[C.SECTION_MAP[id].part-1].retake.date:'')]));
    const parts=tracks.map(t=>stage(C,I,t.k,mods,t,primed));
    const chosen=parts.filter(x=>!focus||x.k===focus);
    const live=chosen.filter(x=>!x.done&&!x.waiting)
      .sort((a,b)=>(a.date||'9').localeCompare(b.date||'9')||a.k-b.k);
    const order=live.flatMap(x=>ORDER.filter(id=>+id[0]===x.k));
    const inLive=new Set(live.map(x=>x.k));
    const plan=K.config(C,focus,today),minutes=plan.minutes;
    const all=ORDER.flatMap(id=>mods[id].topics);
    const open=order.flatMap(id=>mods[id].topics).filter(t=>t.read||t.practised||t.known).map(t=>t.id);

    const due=Object.keys(st.wrongSrs).filter(id=>C.Q_MAP[id]&&inLive.has(C.Q_MAP[id].part)&&
        (st.wrongSrs[id].due||today)<=today&&P.day(st.qStats[id]?.lastAt||1)<today)
      .sort((a,b)=>{
        const solid=id=>Number(!!st.qStats[id]?.lastCorrect&&!st.qStats[id].uncertain);
        return solid(a)-solid(b)||(st.wrongSrs[a].due||'').localeCompare(st.wrongSrs[b].due||'')||a.localeCompare(b);
      });
    const review={done:I.day.review.size,due:due.length,ids:due.slice(0,Math.max(0,SET-I.day.review.size))};
    // Primers marked in one tap share a time. They were skipped, not read.
    const skipped=id=>PRIMERS.includes(id)&&PRIMERS.some(x=>x!==id&&st.lessonsDone[x]===st.lessonsDone[id]);
    const readToday=Object.entries(st.lessonsDone).filter(([id,at])=>P.day(at)===today&&!skipped(id)).map(([id])=>id);
    const used=readToday.reduce((n,id)=>n+(PRIMERS.includes(id)?cost.primer:cost.read),0)+
      cost.items(I.day.items)+cost.review(I.day.review.size)+I.day.timed*EACH;
    const learned=I.day.learn||readToday.length>0;
    const near=live.filter(x=>x.left!==null&&x.left<=7);
    // A record from a wrong device clock must not hold back later steps.
    const tests=(st.mockHistory||[]).filter(r=>r.detail&&r.date<=today);
    const lastTest=test=>tests.filter(test).map(r=>r.date).sort().at(-1)||'';
    const since=d=>d?K.span(d,today):Infinity;
    const full=r=>E.forms.includes(r.mode);
    const info={today,focus,fast,minutes,attempted,lessons,primers,primed,mods,parts,live,order,open,
      review,used,near,mixed:I.day.mixed,learned,lastMix:I.lastMix,sets:I.sets,topics:all,readToday,
      waiting:chosen.filter(x=>x.waiting),finished:chosen.length>0&&chosen.every(x=>x.done)};

    const touched=m=>m.topics.some(t=>t.read&&P.day(t.read)===today||last(I.sets[t.id]||[])?.date===today)||
      last(m.checks)?.date===today;
    const worst=c=>Object.keys(c.miss).sort((a,b)=>c.miss[b]-c.miss[a]||a.localeCompare(b));
    const setAfter=(t,at)=>(I.sets[t]||[]).some(s=>s.at>at);
    function lesson(m){
      const c=last(m.checks);
      if(c&&!m.passed){
        const missed=worst(c);
        const unread=missed.find(t=>!st.lessonsDone[t]);
        if(unread)return {type:'read',topic:unread,part:m.part,cost:cost.read,why:'repair'};
        const again=missed.slice(0,2).find(t=>!setAfter(t,c.at));
        if(again)return {type:'set',topic:again,part:m.part,cost:cost.items(SET),why:'repair'};
      }else if(m.early){
        return {type:'check',section:m.id,part:m.part,cost:cost.items(m.size),why:'early'};
      }
      // A failed check never replaces the lessons that are still open.
      const t=m.topics.find(x=>!x.done);
      if(t){
        const need=!t.practised&&!t.read&&(NEEDS[t.id]||[]).find(id=>!st.lessonsDone[id]);
        if(need)return {type:'primer',primer:need,part:m.part,cost:cost.primer,why:t.id};
        if(!t.read)return {type:'read',topic:t.id,part:m.part,cost:cost.read,why:t.practised?'practised':''};
        return {type:'set',topic:t.id,part:m.part,cost:cost.items(Math.max(SET,t.missing)),why:'read'};
      }
      // A module is checked on a later day than its last lesson or set.
      return touched(m)?null:{type:'check',section:m.id,part:m.part,cost:cost.items(m.size),why:c?'again':''};
    }
    function join(x,busy){
      const mine=[lastTest(r=>r.part===x.k&&(r.mode==='T'||r.mode==='sprint')),
        ...x.mods.map(m=>last(m.checks)?.date||'')].sort().at(-1);
      if(since(mine)===0||busy&&since(mine)<3)return null;
      if(!x.probe&&x.stage===2)return {type:'diagnose',part:x.k,cost:cost.items(x.p.topicIds.length)};
      if(x.stage===3&&x.spare?.sections.length){
        const m=mods[x.spare.sections[0]],c=last(m.checks);
        // Work on the misses before spending more new questions on a check.
        const t=c&&c.date>x.spare.from&&worst(c).slice(0,2).find(t=>!setAfter(t,c.at));
        return t?{type:'set',topic:t,part:x.k,cost:cost.items(SET),why:'repair'}:
          {type:'check',section:m.id,part:x.k,cost:cost.items(m.size),why:'spare'};
      }
      const rest=since(lastTest(r=>r.part===x.k&&r.mode==='sprint'));
      if((x.stage===2||x.spare)&&rest>=2)return {type:'sprint',part:x.k,cost:cost.sprint};
      return null;
    }
    // After a part has been learnt: errors in the last module check first,
    // then the topics that rank highest for repair in the exam rules.
    function weak(x){
      const quiet=t=>since(last(I.sets[t]||[])?.date)>=2;
      for(const m of x.mods){
        const c=last(m.checks);
        const t=c&&worst(c).find(id=>!setAfter(id,c.at));
        if(t&&!m.passed)return {type:'set',topic:t,part:x.k,cost:cost.items(SET),why:'weak'};
      }
      const row=E.priorities(C,x.k).find(r=>r.needsWork&&quiet(r.t.id));
      return row&&{type:'set',topic:row.t.id,part:x.k,cost:cost.items(SET),why:'weak'};
    }
    function learn(){
      if(!live.length)return null;
      if(near.length){
        const x=near[0];
        if(x.left<=3)return null;
        return x.stage>=2&&since(lastTest(r=>r.part===x.k&&r.mode==='sprint'))>=3?
          {type:'sprint',part:x.k,cost:cost.sprint}:weak(x);
      }
      if(!primed){
        const next=CORE.find(id=>!st.lessonsDone[id]);
        if(next)return {type:'primer',primer:next,part:0,cost:cost.primer,why:''};
      }
      // Practise a lesson while it is fresh, even one opened out of order.
      const fresh=readToday.find(id=>inLive.has(C.TOPIC_MAP[id]?.part)&&!all.find(t=>t.id===id).practised);
      if(fresh)return {type:'set',topic:fresh,part:C.TOPIC_MAP[fresh].part,cost:cost.items(SET),why:'read'};
      // Only the current module and the one after it, so that waiting a day
      // for a check does not scatter the lessons.
      const ahead=order.filter(id=>!mods[id].moved).slice(0,2);
      let step=null;
      for(const id of ahead)if((step=lesson(mods[id])))break;
      for(const x of live){
        if(x.stage!==2&&!(x.stage===3&&x.spare))continue;
        const work=join(x,!!step);
        if(work)return work;
      }
      if(step)return step;
      for(const x of live){
        const w=x.stage>=2&&weak(x);
        if(w)return w;
      }
      const x=live.find(x=>x.stage>=2&&since(lastTest(r=>r.part===x.k&&r.mode==='sprint'))>=7);
      return x?{type:'sprint',part:x.k,cost:cost.sprint}:null;
    }
    function paper(){
      const sat=tests.filter(r=>full(r)&&r.date===today)[0];
      if(sat)return {type:'sat',part:sat.part,mode:sat.mode,id:sat.id};
      const a=K.build(C,model||Seven.analyze(C,today),focus);
      info.calendar=a;
      // One long timed sitting a day is enough.
      if(I.day.timed)return null;
      if(a.now.type==='mock'){
        const x=live.find(x=>x.k===a.now.part);
        if(x&&(x.stage>=3||x.left!==null&&x.left<=21))return {type:'paper',part:x.k,mode:a.now.mode};
        if(x)info.held={part:x.k,mode:a.now.mode};
      }
      if(near.length)return null;
      const rested=since(lastTest(full))>=2&&used<=minutes;
      // With every form opened but none finished, one is taken again.
      const x=rested&&live.find(x=>x.stage===3&&(x.papers.unseen.length?x.left===null:!x.papers.reports.length)&&
        since(lastTest(r=>full(r)&&r.part===x.k))>=5);
      return x?{type:'paper',part:x.k,mode:x.papers.unseen[0]||E.forms[0]}:null;
    }
    // Read a paper's report on the next day of study, once. The report page
    // leaves a mark in memory only, so no progress is written.
    function debrief(){
      const r=tests.filter(full).sort((a,b)=>b.date.localeCompare(a.date))[0];
      if(!r||r.date>=today||since(r.date)>7||used||!inLive.has(r.part)||C.reportRead===r.id+today)return null;
      for(let d=P.addDay(r.date,1);d<today;d=P.addDay(d,1)){
        const act=st.activity?.[d];
        if(act?.q||act?.lessons)return null;
      }
      return {type:'debrief',part:r.part,mode:r.mode,id:r.id};
    }
    const canMix=open.length>=3&&!I.day.mixed;
    const mix={type:'mix',part:focus,cost:cost.items(SET)};
    function pick(){
      if(info.finished)return {type:'finished'};
      const exam=live.filter(x=>x.left===0);
      if(exam.length)return {type:'exam',parts:exam.map(x=>x.k)};
      if(!live.length)return {type:'waiting'};
      const test=paper();
      if(test)return test;
      const report=debrief();
      if(report)return report;
      if(review.ids.length)return {type:'review',n:review.ids.length,part:focus,cost:cost.review(review.ids.length)};
      const fits=x=>used+x.cost<=minutes+5;
      if(canMix&&since(I.lastMix)>=4&&fits(mix))return mix;
      // One repair set is enough on days that only keep a finished part warm.
      if(info.step&&(info.step.why==='weak'?!learned:fits(info.step)||!learned))return info.step;
      if(canMix&&fits(mix))return mix;
      return {type:'done'};
    }
    info.step=learn();
    info.canMix=canMix;
    info.now=pick();
    info.more=info.now.type==='done'?info.step||(canMix?mix:null):null;
    return info;
  }

  // ---------- Question sets. Sealed papers are never a source. ----------
  function lessonSet(C,id,held=[]){
    const t=C.TOPIC_MAP[id],st=C.state,skip=new Set(held),out=[];
    const size=Math.max(SET,t.objectiveIds.filter(k=>!C.OBJECTIVES[k].base.some(q=>st.qStats[q]?.attempts)).length);
    const today=C.todayStr();
    const free=ids=>ids.filter(q=>!out.includes(q)&&!skip.has(q));
    const add=(ids,n=size)=>{for(const q of ids)if(out.length<size&&n-->0)out.push(q);};
    const isNew=q=>unseen(C,q);
    const easy=(a,b)=>Number(C.Q_MAP[a].difficulty>2)-Number(C.Q_MAP[b].difficulty>2);
    for(const k of C.shuffle(t.objectiveIds)){
      const base=C.OBJECTIVES[k].base;
      if(base.some(q=>st.qStats[q]?.attempts))continue;
      add(C.shuffle(free(base).length?free(base):base).sort((a,b)=>Number(isNew(b))-Number(isNew(a))||easy(a,b)),1);
    }
    const missed=q=>{
      const s=st.qStats[q];
      return s?.attempts&&(!s.lastCorrect||s.uncertain)&&P.day(s.lastAt||1)<today;
    };
    add(C.shuffle(free(t.questionIds).filter(missed)),3);
    add(C.shuffle(free(t.questionIds).filter(isNew)).sort(easy));
    const old=ids=>C.shuffle(ids).sort((a,b)=>(st.qStats[a]?.lastAt||0)-(st.qStats[b]?.lastAt||0));
    add(old(free(t.questionIds)));
    if(out.length<size)add(old(t.questionIds.filter(q=>!out.includes(q))));
    // Begin with the more direct questions.
    return out.sort((a,b)=>C.Q_MAP[a].difficulty-C.Q_MAP[b].difficulty);
  }
  function checkSet(C,id,held=[]){
    const sec=C.SECTION_MAP[id],size=checkSize(sec),skip=new Set(held),out=[];
    const pools=C.shuffle(sec.topicIds).map(t=>{
      const used=new Set();
      const rows=C.shuffle(C.TOPIC_MAP[t].questionIds).sort((a,b)=>
        Number(skip.has(a))-Number(skip.has(b))||Number(unseen(C,b))-Number(unseen(C,a))||
        (C.state.qStats[a]?.lastAt||0)-(C.state.qStats[b]?.lastAt||0));
      // Different decisions before a second case on the same one.
      return {take(){
        let i=rows.findIndex(q=>!used.has(C.Q_MAP[q].decisionId)&&unseen(C,q)===unseen(C,rows[0]));
        if(i<0)i=0;
        const [q]=rows.splice(i,1);
        if(q)used.add(C.Q_MAP[q].decisionId);
        return q;
      }};
    });
    for(let i=0;out.length<size&&i<size*4;i++){
      const q=pools[i%pools.length].take();
      if(q)out.push(q);
    }
    return C.shuffle(out);
  }
  // Mixed practice limited to topics that have been opened.
  function mixSet(C,info,held=[],n=SET){
    const keep=new Set(info.open),has=id=>keep.has(C.Q_MAP[id].topicId);
    const PARTS=C.PARTS.filter(p=>p.topicIds.some(t=>keep.has(t)))
      .map(p=>({...p,topicIds:p.topicIds.filter(t=>keep.has(t)),questionIds:p.questionIds.filter(has)}));
    if(!PARTS.length)return [];
    const scoped={...C,state:C.state,PARTS,PART_MAP:Object.fromEntries(PARTS.map(p=>[p.part,p]))};
    const all=Seven.analyze(C,info.today);
    const model={...all,queue:all.queue.filter(x=>has(x.id)),waiting:all.waiting.filter(x=>has(x.id))};
    const make=skip=>Seven.session(scoped,model,PARTS.length===1?PARTS[0].part:0,n,skip).filter(has);
    const ids=make(held);
    return ids.length<n&&held.length?make([]):ids;
  }

  // ---------- Time to finish ----------
  // A rough reading of the work left, checked against simulated study days.
  // One review and one lesson or set take about 25 minutes, the least the
  // route asks for on a study day. Extra repair can add up to a third.
  const LEAST=25;
  function forecast(C,info){
    const parts=info.live,plan=K.config(C,info.focus,info.today);
    const days=plan.days.length,minutes=Math.max(LEAST,info.minutes);
    const row=x=>{
      let work=0,papers=0;
      for(const m of x.mods){
        if(m.moved)continue;
        let topics=0;
        for(const t of m.topics)if(!t.done)topics+=(t.read?0:cost.read)+(t.practised?0:cost.items(SET));
        // A check taken first usually shows that part of the module is known.
        work+=m.early?topics/2:topics;
        work+=cost.items(m.size);
      }
      if(x.stage<3){
        if(!x.probe)work+=cost.items(x.p.topicIds.length);
        work+=cost.sprint*Math.max(0,2-x.good);
      }
      if(!x.ready)papers=Math.max(0,x.target-x.papers.eligible);
      return {k:x.k,work,papers};
    };
    const primers=info.primed?0:info.primers.filter(p=>!p.read).length*cost.primer;
    const rate=.8*Math.max(5,minutes-8)/1.15;
    let total=primers/rate;
    const rows=parts.map(x=>{
      const r=row(x);
      total+=r.work/rate+r.papers*2;
      const finish=P.addDay(info.today,Math.ceil(total*7/days));
      return {...r,finish,weeks:Math.max(1,Math.round(total/days)),date:x.date,
        late:!!x.date&&finish>x.date};
    });
    const weeks=rows.length?last(rows).weeks:0;
    return {rows,days,minutes,weeks,most:Math.ceil(weeks*1.3),finish:rows.length?last(rows).finish:info.today,
      late:rows.filter(r=>r.late)};
  }

  const api={ORDER,CORE,PRIMERS,NEEDS,rule,checkSize,scan,topic,unit,build,lessonSet,checkSet,mixSet,forecast};
  if(node)module.exports=api;
  else root.StudyPath=api;
})(globalThis);
