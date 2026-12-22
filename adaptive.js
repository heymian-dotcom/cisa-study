// Retrieval practice for the three CIA parts. Separate the decision tested,
// its primary syllabus item and the individual question a learner has seen.
(function(root){
  'use strict';
  const P=typeof module!=='undefined'?require('./progress.js'):root.StudyProgress;
  const SIZE=7;
  const interval=[0,1,3,7,14,30,60,90];
  const stat=()=>({tries:0,covered:0,first:0,confident:0,weak:0,delayed:0,retained:0,stable:0,
    unseen:0,decisions:0,objectives:0,topics:0,due:0,checks:0,verified:0,mixed:0});
  const make=keys=>Object.fromEntries(keys.map(k=>[k,stat()]));
  const unseen=(C,id)=>!C.state.exposed[id]&&!C.state.qStats[id]?.attempts&&!C.state.qStats[id]?.lastAt;
  function analyze(C,today=C.todayStr()){
    const st=C.state;
    const parts=make([0,1,2,3]), sections=make(Object.keys(C.SECTION_MAP));
    const topics=make(Object.keys(C.TOPIC_MAP)), units=make(Object.keys(C.OBJECTIVES));
    const decisions=make(Object.keys(C.DECISIONS)),items={},events=[],activeDays={},recent=new Set();
    const reminders={},due=[],pending={},checks=[];
    const measures=q=>[parts[0],parts[q.part],sections[q.sectionId],topics[q.topicId],decisions[q.decisionId]];
    const bump=(q,name,value=1)=>{for(const m of measures(q))m[name]+=value;};
    for(const q of C.QUESTIONS){
      const {id,decisionId:group}=q, s=st.qStats[id],w=st.wrongSrs?.[id];
      if(!q.form&&unseen(C,id))bump(q,'unseen');
      if(!s&&!w)continue;
      const log=st.journal?.[id]||[];
      const last=log.at(-1);
      const date=last?.[1]||(s?.lastAt?P.day(s.lastAt):'');
      const wrong=!!(s?.lastCorrect===false||s?.uncertain||w?.uncertain);
      const item=items[id]={id,group,part:q.part,last:s?.lastAt||0,date,wrong,level:0,streak:0,due:''};
      if(date===today)recent.add(group);
      if(wrong)bump(q,'weak');
      if(!q.form && s?.attempts){
        bump(q,'covered');
        bump(q,'tries',s.attempts);
        if(q.objectiveId)units[q.objectiveId].covered++;
        if(s.firstAt&&!s.firstSeen){
          bump(q,'first');
          if(s.firstCorrect&&!s.firstUnsure)bump(q,'confident');
        }
      }
      // Pre-journal gaps can prompt new work, but cannot earn past recall
      // credit. A summary has no dated sequence of prior attempts.
      const gap=s?.gapAt||(wrong?s?.lastAt:0);
      if(gap && (!log.length||gap<log[0][0]))events.push({q,ts:gap,date:P.day(gap),blank:true});
      let prior='';
      for(const [ts,d,choice,bits,session,seconds] of log){
        const blank=choice<0,ok=!!(bits&P.RIGHT)&&!(bits&P.GUESS);
        if(!blank){
          const byPart=activeDays[d]||={};
          const row=byPart[q.part]||={q:0,confident:0,seconds:0,timed:0};
          row.q++;row.seconds+=seconds;
          if(ok)row.confident++;
          if(bits&P.TIMED)row.timed++;
          if(session.startsWith('D0'))parts[q.part].mixed++;
        }
        if(!q.form) {
          const later=prior && prior<d && item.due && item.due<=d;
          if(later&&!blank){
            bump(q,'delayed');
            if(ok)bump(q,'retained');
          }
          if(!ok){
            item.level=blank||choice!==q.answer?0:1;
            item.streak=0;
            item.due=P.addDay(d,interval[item.level]);
          }else if(!prior||item.due<=d){
            if(later)item.streak++;
            item.level=!prior?2:Math.min(interval.length-1,Math.max(later?2:1,item.level+1));
            item.due=P.addDay(d,interval[item.level]);
          }
          prior=d;
        }
        events.push({q,ts,date:d,ok,blank,session,
          fresh:!!(bits&P.NEW)&&!(bits&(P.SHARED|P.REVIEW))});
      }
      if(q.form)continue;
      if(item.streak>=2&&!wrong)bump(q,'stable');
      if(w?.due)item.due=w.due;
      else if(!item.due&&date)item.due=P.addDay(date,wrong?0:3);
      if(!item.due||(!w&&st.tombstones?.wrongSrs?.[id]>=item.last))continue;
      if(wrong)due.push(item);
      else {
        const held=reminders[group];
        if(!held||item.level>held.level||(item.level===held.level&&item.last>held.last))reminders[group]=item;
      }
    }
    const cutoff=P.addDay(today,-27);
    const seen=new Set();
    for(const e of events.sort((a,b)=>a.ts-b.ts)){
      const {q,ts,date,session,blank,ok,fresh}=e,k=q.decisionId,old=pending[k];
      // A new presentation order or immediate retry is not a transfer test.
      // Keep sealed assessments independent of the practice checks.
      if(old&&old.date<date&&old.session!==session&&old.id!==q.id&&fresh&&
          !q.form&&!blank&&!seen.has(q.id)){
        checks.push({from:old.id,id:q.id,date,ok});
        if(date>=cutoff&&date<=today){bump(q,'checks');if(ok)bump(q,'verified');}
        delete pending[k];
      }
      if(!ok)pending[k]={id:q.id,ts,date,session,part:q.part};
      seen.add(q.id);
    }
    for(const t of Object.values(C.TOPIC_MAP)){
      const s=topics[t.id],p=parts[t.part],sec=sections[t.sectionId];
      if(s.covered){p.topics++;sec.topics++;}
      s.decisions=t.decisionIds.filter(k=>decisions[k].covered).length;
      s.objectives=t.objectiveIds.filter(k=>units[k].covered).length;
      for(const r of [parts[0],p,sec]){r.decisions+=s.decisions;r.objectives+=s.objectives;}
      if(s.covered)parts[0].topics++;
    }
    const waiting=Object.values(pending).filter(r=>r.date<today&&decisions[C.Q_MAP[r.id].decisionId].unseen)
      .sort((a,b)=>a.ts-b.ts);
    const queue=due.concat(Object.values(reminders)).filter(i=>i.due<=today && i.date<today)
      .sort((a,b)=>Number(b.wrong)-Number(a.wrong)||a.due.localeCompare(b.due)||a.last-b.last);
    for(const item of queue)bump(C.Q_MAP[item.id],'due');
    return {today,parts,sections,topics,units,decisions,items,recent,queue,waiting,checks,pending,activeDays};
  }

  function active(C,today){
    const routes=C.state.plan?.routes;
    const open=C.PARTS.filter(p=>{
      const r=routes?.[p.part];
      return !r?.done&&(!r?.exam||r.exam>today);
    });
    const notDone=C.PARTS.filter(p=>!routes?.[p.part]?.done);
    return open.length?open:notDone.length?notDone:C.PARTS;
  }
  // One place per active part, then distribute remaining slots by paper
  // length, recent difficulties, urgency and the observed cumulative mix.
  function split(C,m,n=SIZE,today=m.today){
    const available=active(C,today);
    const sum=available.reduce((x,p)=>x+p.questions,0);
    const mixed=available.reduce((x,p)=>x+m.parts[p.part].mixed,0);
    const rows=available.map(p=>{
      const k=p.part,t=m.parts[k],exam=C.state.plan?.routes?.[k]?.exam;
      const days=exam?(Date.parse(exam)-Date.parse(today))/86400000:Infinity;
      const urgency=days<=4?2.3:days<=14?1.8:days<=30?1.45:1;
      const gap=1-t.topics/p.topicIds.length;
      const risk=(t.first-t.confident+t.delayed-t.retained+1)/(t.first+t.delayed+3);
      const due=Math.min(1,t.due/14),backlog=Math.max(-.45,Math.min(.45,mixed*p.questions/sum-t.mixed));
      return {part:k,n:n>=available.length?1:0,weight:p.questions*urgency*(1+gap*.5+risk*.65+due*.55),backlog};
    });
    const total=rows.reduce((x,r)=>x+r.weight,0);
    const score=r=>r.weight*n/total+r.backlog-r.n;
    for(let left=n-rows.reduce((x,r)=>x+r.n,0);left>0;left--)
      rows.slice().sort((a,b)=>score(b)-score(a))[0].n++;
    return Object.fromEntries(rows.map(r=>[r.part,r.n]));
  }

  // Related practice stays on the decision, with ties broken by official
  // sub-item and explicitly cited guidance. Never select a held-out item.
  function variant(C,origin,skip){
    const q=C.Q_MAP[origin],group=C.DECISIONS[q.decisionId];
    const score=id=>{
      const v=C.Q_MAP[id];
      return Number(!!q.objectiveId&&v.objectiveId===q.objectiveId)*6+
        Number(v.readings?.some(k=>q.readings?.includes(k)))*2+Number(v.difficulty>1);
    };
    return C.shuffle(group.base.filter(k=>k!==origin&&!skip.has(k)&&unseen(C,k)))
      .sort((a,b)=>score(b)-score(a))[0];
  }
  // An immediate follow-up may teach the distinction. Preserve a separate
  // case for a later day even when the follow-up broadens to a whole topic.
  function reserve(C,m,previous=[]){
    const kept=new Map(),skip=new Set(previous);
    for(const [key,row] of Object.entries(m.pending)){
      if(row.date!==m.today)continue;
      const id=variant(C,row.id,skip);
      if(id)kept.set(key,id);
    }
    return kept;
  }
  function transfer(C,m,part=0,n=SIZE,previous=[]){
    const out=[],skip=new Set(previous);
    for(const row of m.waiting){
      if(part && row.part!==part)continue;
      const id=variant(C,row.id,skip);
      if(id){skip.add(id);out.push(id);}
      if(out.length===n)break;
    }
    return C.shuffle(out);
  }
  function select(C,m,part,n,previous){
    const state=m.parts[part],p=C.PART_MAP[part],skip=new Set(previous);
    const out=[],groups=new Set(),topics=new Set(),sectionCount={};
    const seenGroup=id=>groups.has(C.Q_MAP[id].decisionId)||m.recent.has(C.Q_MAP[id].decisionId);
    const add=id=>{
      if(!id||skip.has(id)||out.length>=n)return false;
      const q=C.Q_MAP[id];
      if(q.form||q.part!==part)return false;
      skip.add(id);out.push(id);groups.add(q.decisionId);topics.add(q.topicId);
      sectionCount[q.sectionId]=(sectionCount[q.sectionId]||0)+1;
      return true;
    };
    const due=m.queue.filter(x=>x.part===part&&!skip.has(x.id)&&!seenGroup(x.id));
    const fresh=C.shuffle(p.questionIds.filter(id=>!skip.has(id)&&unseen(C,id)));
    const needCoverage=p.topicIds.some(k=>{
      const t=C.TOPIC_MAP[k];
      return m.topics[k].decisions<t.decisionIds.length||m.topics[k].objectives<t.objectiveIds.length;
    });
    const serial=Math.floor(m.parts[0].tries/SIZE)+part;
    // While there are gaps, reserve two of a subject's three places for
    // new targets. In a two-place allocation, rotate a second new target
    // every fifth round, staggered by part. Otherwise that place is free
    // for delayed recall or an independent scenario after a mistake.
    const target=n===2 ? 1+Number(serial%5===0) : Math.ceil(.55*n);
    const breadth=needCoverage?Math.min(fresh.length,n,target):0;
    const minFresh=needCoverage?breadth:n>=5?(due.length>n*2?1:2):Number(serial%3===0);
    // Alternate ordinary recall and a new scenario after an error. Do not
    // let either practice type crowd out breadth in a two-question slot.
    const allowance=n>=6?2:1;
    const test=transfer(C,m,part,Math.max(allowance,3),previous).filter(id=>!seenGroup(id));
    const canCheck=!!test.length&&(!due.some(t=>t.wrong)||serial%3===0||n>=4);
    const freshCount=Math.min(fresh.length,n,Math.max(minFresh,n-due.length,breadth+Number(canCheck)));
    const limit=Math.min(freshCount-breadth,allowance);
    for(const id of test.slice(0,limit))add(id);
    function nextFresh(relax=false){
      // First reach every topic, then untested combinations of skills and
      // decisions. Section deficits are relative to the actual exam weights.
      let best,score=-Infinity;
      const weights={};
      for(const sec of p.sections){
        const h=m.sections[sec.id];
        const deficit=(state.covered+out.length+1)*sec.weight/100-h.covered-(sectionCount[sec.id]||0);
        const risk=(h.first-h.confident+h.delayed-h.retained+1)/(h.first+h.delayed+3);
        weights[sec.id]=Math.min(4,Math.max(-4,deficit))+1.5*risk+Math.min(.8,h.weak/8);
      }
      for(const id of fresh){
        if(skip.has(id)||(!relax&&seenGroup(id)))continue;
        const q=C.Q_MAP[id],g=m.decisions[q.decisionId],u=m.units[q.objectiveId],t=m.topics[q.topicId];
        const rank=(!t.covered?75:0)+(!topics.has(q.topicId)?36:0)+(!g.covered?18:0)+
          (u&&!u.covered?18:0)+(g.weak?1.2:0)+(u?1/(1+u.covered):0)+1/(1+g.covered)+
          weights[q.sectionId]+Number(q.difficulty>=2)*.25+(seenGroup(id)?-90:0);
        if(rank>score){score=rank;best=id;}
      }
      return best;
    }
    while(out.length<freshCount && add(nextFresh())){}
    if(n>=5||serial%3===1){
      const stable=due.find(t=>!t.wrong&&!seenGroup(t.id)&&!topics.has(C.Q_MAP[t.id].topicId));
      // Always leave the sole review slot for an actual gap when one exists.
      if(stable && (n-out.length>1||!due.some(t=>t.wrong)))add(stable.id);
    }
    for(const x of due)if(!seenGroup(x.id)&&!topics.has(C.Q_MAP[x.id].topicId))add(x.id);
    for(const x of due)if(!seenGroup(x.id))add(x.id);
    while(out.length<n && add(nextFresh())){}
    // If every decision has been seen today the best remaining option is
    // still a new case. Once these run out, select the oldest available ones.
    while(out.length<n && add(nextFresh(true))){}
    if(out.length<n){
      const old=C.shuffle(p.questionIds.filter(k=>!skip.has(k)))
        .sort((a,b)=>(m.items[a]?.last||0)-(m.items[b]?.last||0));
      for(const id of old)if(!seenGroup(id))add(id);
      for(const id of old)add(id);
    }
    return C.shuffle(out);
  }
  function session(C,m,part=0,n=SIZE,previous=[]){
    if(part)return select(C,m,part,n,previous);
    const quotas=split(C,m,n),out=[];
    const pools=Object.entries(quotas).filter(([,count])=>count)
      .map(([k,count])=>select(C,m,+k,count,previous));
    while(pools.some(p=>p.length)){
      const last=C.Q_MAP[out.at(-1)]?.part;
      const choices=C.shuffle(pools.filter(p=>p.length));
      const same=p=>Number(C.Q_MAP[p[0]].part===last);
      choices.sort((a,b)=>same(a)-same(b)||b.length-a.length);
      out.push(choices[0].shift());
    }
    return out;
  }
  function practiceLink(part=0){return '#/practice?mode=seven&part='+part;}
  const api={SIZE,analyze,split,active,session,variant,reserve,transfer,practiceLink};
  if(typeof module!=='undefined')module.exports=api;
  else root.StudySeven=api;
})(globalThis);
