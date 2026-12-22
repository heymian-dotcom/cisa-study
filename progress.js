// Compatible extensions to the deployed v1 notebook. Existing counters remain
// the baseline. New attempts have stable identities, so a repeated import is
// idempotent but two devices answering the same question can both contribute.
(function(root){
  'use strict';
  const GUESS=1, NEW=2, REVIEW=4, TIMED=8, SHARED=16, IMPORTED=32, RIGHT=64;
  const obj=x=>x!==null && typeof x==='object' && !Array.isArray(x);
  const entries=x=>obj(x)?Object.entries(x):[];
  const timestamp=x=>Number.isSafeInteger(x)&&x>0&&x<8640000000000000?x:0;
  const validDay=s=>typeof s==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(s)
    &&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  const day=ts=>{
    const d=new Date(ts);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  function addDay(date,delta){
    const d=new Date(date+'T12:00:00');
    d.setDate(d.getDate()+delta);
    return day(d.getTime());
  }
  const token=value=>typeof value==='string'&&/^[\w.-]{1,100}$/.test(value);
  const key=prefix=>prefix+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,11);
  const picked=n=>Number.isInteger(n)&&n>=0&&n<4;
  const seconds=x=>Number.isFinite(x)?Math.min(86400,Math.max(0,Math.round(x))):0;
  // [time, study date, original choice (-1 = omitted), flags, session, seconds].
  // A single run never contains a question twice, except for review repeats,
  // which get their own event ID.
  function record(st,q,choice,{at,session,uncertain,fresh,review,timed,shared,imported,spent,date}){
    const id=q.id;
    const events=((st.journal||={})[id]||=[]);
    const run=token(session)?session:key('Q');
    if(events.some(e=>e[4]===run))return false;
    const flags=(uncertain?GUESS:0)|(fresh?NEW:0)|(review?REVIEW:0)|(timed?TIMED:0)|
      (shared?SHARED:0)|(imported?IMPORTED:0)|(choice===q.answer?RIGHT:0);
    events.push([at,date||day(at),choice,flags,run,seconds(spent)]);
    return true;
  }
  function markUncertain(st,id,uncertain){
    const e=st.journal?.[id]?.at(-1);
    if(e && e[0]===st.qStats[id]?.lastAt && (e[3]&REVIEW)){
      if(uncertain)e[3]|=GUESS;
      else e[3]&=~GUESS;
    }
  }
  const sort=(a,b)=>a[0]-b[0]||a[4].localeCompare(b[4]);
  function combine(a=[],b=[]){
    const rows=new Map();
    for(const v of a.concat(b)){
      const first=rows.get(v[4]);
      if(!first||v[0]<first[0])rows.set(v[4],v.slice());
      else if(v[0]===first[0] && v[2]===first[2]){
        first[3]|=v[3]&GUESS;
        first[5]=Math.max(first[5],v[5]);
      }
    }
    return [...rows.values()].sort(sort);
  }
  function clean(raw,questions){
    const journal={},notes={},out={};
    for(const [id,list] of entries(raw.journal)){
      if(!Object.hasOwn(questions,id)||!Array.isArray(list))continue;
      const rows=[];
      for(const v of list){
        if(!Array.isArray(v))continue;
        const [at,date,pick,bits,session,spent]=v;
        if(!timestamp(at)||!validDay(date)||(!picked(pick)&&pick!==-1)||!token(session)||!Number.isInteger(bits))continue;
        rows.push([at,date,pick,(bits&63)|(questions[id].answer===pick?RIGHT:0),session,seconds(spent)]);
      }
      if(rows.length)journal[id]=combine(rows);
    }
    for(const [id,x] of entries(raw.notes)){
      if(Object.hasOwn(questions,id)&&timestamp(x?.at)&&typeof x.value==='string')
        notes[id]={at:x.at,value:x.value.slice(0,3000)};
    }
    if(Object.keys(journal).length)out.journal=journal;
    if(Object.keys(notes).length)out.notes=notes;
    return out;
  }
  const count=(list,right=false)=>list.reduce((n,e)=>n+Number(e[2]>=0&&(!right||!!(e[3]&RIGHT))),0);
  function activity(journal){
    const out={};
    for(const list of Object.values(journal||{})){
      for(const [,d,pick] of list)if(pick>=0)out[d]=(out[d]||0)+1;
    }
    return out;
  }
  function merge(a,b,out){
    const notes={...a.notes};
    for(const [id,v] of entries(b.notes)){
      if(!notes[id]||v.at>notes[id].at || (v.at===notes[id].at&&v.value<notes[id].value))notes[id]=v;
    }
    if(Object.keys(notes).length)out.notes=notes;
    if(!a.journal&&!b.journal)return;
    const j=out.journal={};
    for(const id of new Set([...Object.keys(a.journal||{}),...Object.keys(b.journal||{})])){
      const left=a.journal?.[id]||[], right=b.journal?.[id]||[], both=combine(left,right);
      j[id]=both;
      const merged=out.qStats[id];
      if(!merged)continue;
      for(const field of ['attempts','correct']){
        const correct=field==='correct';
        const base=Math.max(0,(a.qStats[id]?.[field]||0)-count(left,correct),(b.qStats[id]?.[field]||0)-count(right,correct));
        merged[field]=base+count(both,correct);
      }
      merged.correct=Math.min(merged.correct,merged.attempts);
      const last=both.at(-1);
      if(last[0]===merged.lastAt) {
        merged.lastAns=last[2];
        merged.lastCorrect=!!(last[3]&RIGHT);
        merged.uncertain=!!(last[3]&GUESS);
      }
    }
    const la=activity(a.journal),lb=activity(b.journal),sum=activity(j);
    for(const [d,n] of Object.entries(sum)){
      const base=Math.max(0,(a.activity[d]?.q||0)-(la[d]||0),(b.activity[d]?.q||0)-(lb[d]||0));
      (out.activity[d]||={cards:0,lessons:0}).q=base+n;
    }
  }

  function plans(input){
    const result={};
    for(const k of [0,1,2,3]){
      const p=input?.[k];
      if(!obj(p)||!validDay(p.start))continue;
      const days=[1,2,3,4,5,6,7].filter(n=>Array.isArray(p.days)&&p.days.includes(n));
      // A failed sitting and the domains named on its score report.
      const again=k&&validDay(p.retake?.date)?p.retake:null;
      result[k]={
        start:p.start,exam:validDay(p.exam)?p.exam:'',
        minutes:Number.isInteger(p.minutes)?Math.min(600,Math.max(5,p.minutes)):25,
        days:days.length?days:[1,2,3,4,5,6],done:!!p.done,
        ...(Number.isInteger(p.goal)&&p.goal>0?{goal:Math.min(300,p.goal)}:{}),
        weeks:Number.isInteger(p.weeks)?Math.max(1,Math.min(104,p.weeks)):16,
        ...(again?{retake:{date:again.date,sections:Array.isArray(again.sections)?
          ['A','B','C','D'].map(c=>k+c).filter(id=>again.sections.includes(id)):[]}}:{}),
        updated:timestamp(p.updated)
      };
    }
    return result;
  }

  // v3 had different papers, including seven IDs that also exist in the
  // deployed branch. The entire old extension has a distinct namespace now.
  // Do this ONLY when reading the v3 schema, never for deployed v1 records.
  function labId(id){
    return typeof id==='string'?id.replace(/^([123][A-D]\d-)([ABCT]\d{2})$/,'$1L$2'):'';
  }
  const errors={concept:0,role:1,priority:2,math:4,condition:5,wording:5,time:6};
  function fail(){throw Error('不能识别这份 CIA 备份，请先检查文件。');}
  function readLab(x,C,current){
    if(x.version!==3||!obj(x.settings)||!obj(x.plans)||!obj(x.runs))fail();
    const state=C.normalizeState(obj(x.baseline)?x.baseline:{});
    const start=timestamp(x.updated)||timestamp(x.baseline?.updated)||1;
    const prefs=x.settings;
    state.meta.updatedAt=start;
    state.meta.settingsAt=timestamp(prefs.updated);
    state.settings.focusPart=[1,2,3].includes(prefs.part)?prefs.part:0;
    state.settings.lang=['zh','en'].includes(prefs.lang)?prefs.lang:'bilingual';
    state.settings.theme=['light','dark'].includes(prefs.theme)?prefs.theme:'auto';
    state.settings.scale=['large','xl'].includes(prefs.scale)?prefs.scale:'normal';
    state.settings.examLang=prefs.examLang==='guide'?'outline':prefs.examLang==='en'?'en':'zh';
    state.settings.examPart=[1,2,3].includes(prefs.examPart)?prefs.examPart:1;
    state.plan.routes=plans(x.plans);
    const main=state.plan.routes[state.settings.focusPart]||state.plan.routes[0];
    if(main){
      state.plan.scope=String(state.settings.focusPart||'all');
      state.plan.startDate=main.start;
      state.plan.examDate=main.exam||addDay(main.start,main.weeks*7);
      state.plan.daysPerWeek=main.days.length;
      state.plan.hoursPerDay=main.minutes/60;
      state.meta.planAt=Math.max(...Object.values(state.plan.routes).map(p=>p.updated));
    }
    function resolve(id){
      const mapped=labId(id);
      if(!Object.hasOwn(C.Q_MAP,mapped)||C.Q_MAP[mapped].form)fail();
      return mapped;
    }
    for(const [id,v] of entries(x.lessons)){
      if(!Object.hasOwn(C.TOPIC_MAP,id)||!timestamp(v?.at))continue;
      (v.value?state.lessonsDone:state.tombstones.lessons)[id]=v.at;
    }
    for(const [key,v] of entries(x.marks))if(timestamp(v?.at))
      (v.value?state.bookmarks:state.tombstones.bookmarks)[resolve(key)]=v.at;
    for(const [id,v] of entries(x.notes))if(timestamp(v?.at)&&typeof v.value==='string')
      (state.notes||={})[resolve(id)]={at:v.at,value:v.value.slice(0,3000)};
    for(const [id,at] of entries(x.opened))if(timestamp(at))state.exposed[resolve(id)]=at;

    const runs=entries(x.runs);
    if(current?.id&&!x.runs[current.id]?.finish) {
      const i=runs.findIndex(([id])=>id===current.id);
      if(i>=0)runs.splice(i,1);
      runs.push([current.id,current]);
    }
    const events=[];
    let pending;
    for(const [rid,r] of runs){
      if(!token(rid)||rid!==r?.id||!timestamp(r.start)||!Array.isArray(r.ids)||!r.ids.length||r.ids.length>500||
          !Array.isArray(r.answers)||!Array.isArray(r.orders)||r.answers.length!==r.ids.length||r.orders.length!==r.ids.length)fail();
      const qids=r.ids.map(resolve);
      if(new Set(qids).size!==qids.length)fail();
      const timed=['quick','full','paper'].includes(r.mode), shared=['packet','shared'].includes(r.mode);
      const n=qids.length,part=Number(r.part),finish=timestamp(r.finish),run='L'+rid;
      if(timed&&(![1,2,3].includes(part)||qids.some(id=>C.Q_MAP[id].part!==part)||
        ![20,25,100,125].includes(n)))fail();
      const answers={},doubts={},flags={},spent=[],orders=[];
      for(let i=0;i<n;i++){
        const id=qids[i],pick=r.answers[i];
        if(pick!==null&&!picked(pick))fail();
        if(typeof r.orders[i]!=='string'||!/^[0-3]{4}$/.test(r.orders[i])||new Set(r.orders[i]).size!==4)fail();
        const at=timed?finish:timestamp(r.at?.[i])||finish||r.start;
        if(pick!==null)answers[i]=pick;
        if(r.guesses?.[i])doubts[i]=true;
        if(r.flags?.[i])flags[i]=true;
        spent.push(seconds(r.times?.[i]));
        orders.push([...r.orders[i]].map(Number));
        if(!finish&&timed)continue;
        if(!timed&&pick===null)continue;
        events.push({id,at,session:run,choice:pick??-1,uncertain:!!doubts[i],timed,shared,imported:true,
          reason:errors[r.errors?.[i]],fresh:!shared&&r.seen?.[i]===false&&!(state.exposed[id]<r.start),spent:spent[i]});
      }
      const language=['zh','en'].includes(r.lang)?r.lang:r.lang==='guide'?'zh':'bilingual';
      const detail={qids,answers,flags,doubts,spent,orders,fresh:[]};
      const totalSec=n*72;
      if(!finish&&current?.id===rid){
        const idx=Number.isInteger(r.index)&&r.index>=0&&r.index<n?r.index:0;
        pending=timed?{...detail,id:run,kind:'mock',mode:'archive',part,language,idx,totalSec,
          leftSec:totalSec,startedAt:r.start,checkpoint:Math.max(r.start,timestamp(r.updated)),finished:false}:
          {id:run,kind:'practice',qids,idx,orders,doubts,answers:Object.fromEntries(Object.entries(answers)
            .map(([i,k])=>[i,orders[i].indexOf(k)])),fresh:qids.map(()=>false),startedAt:r.start,
            title:'继续旧版练习',finished:false};
      }
      if(timed&&finish){
        const leftSec=Math.max(0,totalSec-Math.round(Math.max(0,finish-r.start)/1000));
        const score=Exam.summarize({...detail,totalSec,leftSec,part,mode:'archive'},C.Q_MAP);
        state.mockHistory.push({id:'M'+r.start+'-'+rid, date:day(finish), language, ...score, detail,
          archiveForm:['A','B','C'].includes(r.form)?r.form:''});
      }
    }
    // Reconstruct once, by answer date. The old branch has no claim on any
    // of the nine current papers, even for an exactly matching ID suffix.
    const level={};
    for(const event of events.sort((a,b)=>a.at-b.at)){
      const {id,at,choice,uncertain,reason}=event;
      const date=day(at),q=C.Q_MAP[id],st=state.qStats[id]||={attempts:0,correct:0};
      const ok=q.answer===choice;
      event.fresh=event.fresh&&!st.lastAt&&!st.attempts;
      if(!record(state,q,choice,event))continue;
      if(!st.attempts&&choice>=0){
        st.firstAt=at;st.firstSeen=!event.fresh;
        st.firstCorrect=ok;st.firstUnsure=uncertain;
      }
      state.exposed[id]||=at;
      if(choice>=0){
        st.attempts++;
        if(ok)st.correct++;
        (state.activity[date]||={q:0,cards:0,lessons:0}).q++;
      }
      st.lastAt=at;st.lastAns=choice;st.lastCorrect=ok;st.uncertain=uncertain;
      if(Number.isInteger(reason)){st.reason=reason;st.reasonAt=at;}
      if(!ok||uncertain){
        st.gapAt=at;
        const step=level[id]=ok?1:0;
        state.wrongSrs[id]={addedAt:state.wrongSrs[id]?.addedAt||at,updatedAt:at,ef:2.35,
          interval:step,reps:0,uncertain:ok,due:addDay(date,step),lastMistake:choice};
      }else if(state.wrongSrs[id]?.due<=date){
        const old=state.wrongSrs[id],step=level[id]=Math.min(6,(level[id]||0)+1);
        const interval=[0,1,3,7,14,30,60][step];
        Object.assign(old,{interval,reps:(old.reps||0)+1,due:addDay(date,interval),uncertain:false,updatedAt:at});
      }
    }
    return {state:C.normalizeState(state),pending};
  }
  function read(data,C){
    const x=obj(data?.data)&&!data.qStats&&!data.runs?data.data:data;
    if(!obj(x))fail();
    if(x.version===3)return readLab(x,C,data.inProgress);
    if(!obj(x.settings)||!obj(x.qStats)||!obj(x.wrongSrs)||!obj(x.bookmarks)||
      (x.version!=null&&x.version!==1))fail();
    return {state:C.normalizeState(x)};
  }
  const api={GUESS,NEW,REVIEW,TIMED,SHARED,IMPORTED,RIGHT,day,validDay,addDay,key,token,picked,
    record,markUncertain,clean,merge,plans,labId,read};
  if(typeof module!=='undefined')module.exports=api;
  else root.StudyProgress=api;
})(globalThis);
