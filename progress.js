// The answer journal. Summary counters stay the baseline for older backups.
// New attempts have stable identities, so a repeated import is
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

  // One exam, one plan. Kept under key 0 of plan.routes.
  function plans(input){
    const p=input?.[0];
    if(!obj(p)||!validDay(p.start))return {};
    const days=[1,2,3,4,5,6,7].filter(n=>Array.isArray(p.days)&&p.days.includes(n));
    // A failed sitting and the domains named on its score report.
    const again=validDay(p.retake?.date)?p.retake:null;
    return {0:{
      start:p.start,exam:validDay(p.exam)?p.exam:'',
      minutes:Number.isInteger(p.minutes)?Math.min(600,Math.max(5,p.minutes)):45,
      days:days.length?days:[1,2,3,4,5,6],done:!!p.done,
      ...(Number.isInteger(p.goal)&&p.goal>0?{goal:Math.min(300,p.goal)}:{}),
      weeks:Number.isInteger(p.weeks)?Math.max(1,Math.min(104,p.weeks)):20,
      ...(again?{retake:{date:again.date,sections:Array.isArray(again.sections)?
        [...new Set(again.sections.filter(id=>/^[1-5][AB]$/.test(id)))].sort():[]}}:{}),
      updated:timestamp(p.updated)
    }};
  }

  function fail(){throw Error('不能识别这份 CISA 备份，请先检查文件。');}
  function read(data,C){
    const x=obj(data?.data)&&!data.qStats?data.data:data;
    if(!obj(x)||x.app&&x.app!=='cisa')fail();
    if(!obj(x.settings)||!obj(x.qStats)||!obj(x.wrongSrs)||!obj(x.bookmarks)||
      (x.version!=null&&x.version!==1))fail();
    return {state:C.normalizeState(x)};
  }
  const api={GUESS,NEW,REVIEW,TIMED,SHARED,IMPORTED,RIGHT,day,validDay,addDay,key,token,picked,
    record,markUncertain,clean,merge,plans,read};
  if(typeof module!=='undefined')module.exports=api;
  else root.StudyProgress=api;
})(globalThis);
