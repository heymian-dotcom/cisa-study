'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {learner,PARTS,EXAM,SECTION_MAP,TOPIC_MAP,TOPICS,Q_MAP,QUESTIONS,OBJECTIVES}=require('./learner.cjs');
const Exam=require('../exam.js'),Path=require('../path.js'),K=require('../calendar.js'),P=require('../progress.js'),Seven=require('../adaptive.js');
const topic=(C,id,fast=false)=>Path.topic(C,Path.scan(C,C.today),id,fast);
const step=C=>Path.build(C).now;

test('Every paper follows the official domain weights and its own time limit',()=>{
  const C=learner();
  const want={150:[27,27,18,39,39],50:[9,9,6,13,13]};
  for(const [size,row] of Object.entries(want)){
    const got=[0,0,0,0,0];
    for(const q of Exam.quotas(EXAM,+size))got[q.part-1]+=q.n;
    assert.deepEqual(got,row);
  }
  for(const mode of ['A','B','C','D','E']){
    const p=Exam.paper(C,0,mode),n=[0,0,0,0,0];
    assert.equal(p.size,150);assert.equal(p.totalSec,240*60);
    p.qids.forEach(id=>{assert.equal(Q_MAP[id].form,mode);n[Q_MAP[id].part-1]++;});
    assert.deepEqual(n,want[150]);
  }
  assert.equal(Exam.paper(C,0,'T').size,TOPICS.length);
  for(const mode of ['sprint','quick']){
    const p=Exam.paper(C,0,mode);
    assert.equal(p.size,mode==='sprint'?25:50);
    assert.equal(p.totalSec,p.size*96);
    assert.ok(p.qids.every(id=>!Q_MAP[id].form),'short practice never opens a sealed paper');
  }
});

test('The target needs 80 percent overall, 70 percent in every domain and new questions',()=>{
  const C=learner();
  const ok=C.paper('A',30);
  assert.equal(ok.correct,120);
  const g=Exam.targets(EXAM,ok);
  assert.equal(g.overall,120);
  assert.equal(g.gap,g.floorGap);
  // Miss domain 3 only. The total passes and the domain does not.
  const D=learner(),weak=D.paper('B',id=>Q_MAP[id].part===3);
  const w=Exam.targets(EXAM,weak);
  assert.equal(weak.correct,132);
  assert.equal(w.byDomain[3].right,0);
  assert.equal(w.gap,13);
  assert.equal(w.met,false);
  const again=C.paper('A',0);
  assert.equal(again.freshTotal,0);
  assert.equal(Exam.reached(EXAM,again),false,'a repeated paper is not a first result');
});

test('Seven questions cover all five domains and favour the larger ones',()=>{
  const C=learner(),m=Seven.analyze(C);
  const n=Seven.split(C,m);
  assert.equal(Object.values(n).reduce((a,b)=>a+b),7);
  for(const p of PARTS)assert.ok(n[p.part]>=1);
  assert.equal(n[4]+n[5],4);
  for(let i=0;i<40;i++){
    const ids=Seven.session(C,Seven.analyze(C),0,7);
    assert.equal(new Set(ids).size,7);
    assert.ok(ids.every(id=>!Q_MAP[id].form));
    C.sit(ids,'D0',2);
    if(i%3===2)C.go(1);
  }
});

test('A mistake comes back as another case of the same decision on a later day',()=>{
  const C=learner(),id=TOPICS[5].questionIds[0];
  C.answer(id,false);
  assert.deepEqual(Seven.transfer(C,Seven.analyze(C)),[]);
  C.go(1);
  const [next]=Seven.transfer(C,Seven.analyze(C));
  assert.ok(next&&next!==id);
  assert.equal(Q_MAP[next].decisionId,Q_MAP[id].decisionId);
});

test('The route covers the outline once and every primer is used',()=>{
  assert.deepEqual(Path.ORDER.slice().sort(),Object.keys(SECTION_MAP).sort());
  for(const [id,needs] of Object.entries(Path.NEEDS)){assert.ok(TOPIC_MAP[id],id);assert.ok(needs.every(n=>!Path.CORE.includes(n)&&Path.PRIMERS.includes(n)));}
  assert.deepEqual([...new Set(Object.values(Path.NEEDS).flat())].sort(),['N5','N6','N7','N8']);
});

test('A new learner reads the primers, then the first lesson, then practises it',()=>{
  const C=learner();
  for(const id of Path.CORE){
    if(step(C).type==='done')C.go(1);
    assert.deepEqual([step(C).type,step(C).primer],['primer',id]);
    C.read(id);
  }
  if(step(C).type==='done')C.go(1);
  assert.deepEqual([step(C).type,step(C).topic],['read','1A1']);
  C.read('1A1');
  // The day's time may be used up. The set then opens the next study day.
  if(step(C).type==='done'){assert.equal(Path.build(C).more.type,'set');C.go(1);}
  assert.deepEqual([step(C).type,step(C).topic],['set','1A1']);
});

test('One set passes a lesson at five of seven, not at four',()=>{
  for(const [wrong,done] of [[2,true],[3,false]]){
    const C=learner();
    C.read('4A10');
    C.sit(Path.lessonSet(C,'4A10'),'S4A10-',wrong);
    assert.equal(topic(C,'4A10').missing,0);
    assert.equal(topic(C,'4A10').done,done);
  }
});

test('A module check needs 80 percent and a later day',()=>{
  const C=learner(),id='1A';
  for(const t of SECTION_MAP[id].topicIds){C.read(t);C.sit(Path.lessonSet(C,t),'S'+t+'-');}
  C.read(...Path.CORE);
  assert.notEqual(step(C).type,'check');
  C.go(1);
  const set=Path.checkSet(C,id);
  assert.equal(set.length,14);
  assert.ok(set.every(q=>Q_MAP[q].sectionId===id&&!Q_MAP[q].form));
  C.sit(set,'G'+id+'-',3);
  assert.equal(Path.build(C).mods[id].passed,false);
  C.go(1);C.sit(Path.checkSet(C,id),'G'+id+'-',2);
  assert.equal(Path.build(C).mods[id].passed,true);
});

test('An exam date pauses the route until the result is known, and a failure reopens weak modules',()=>{
  const C=learner();
  C.read(...Path.CORE,'1A1');
  K.set(C,0,{exam:P.addDay(C.today,2)});
  C.go(2);
  assert.equal(step(C).type,'exam');
  C.go(1);
  assert.equal(step(C).type,'waiting');
  K.set(C,0,{done:false,exam:'',start:C.today,weeks:6,retake:{date:P.addDay(C.today,-1),sections:['5B','5A','x']}});
  assert.deepEqual(C.state.plan.routes[0].retake.sections,['5A','5B']);
  assert.notEqual(step(C).type,'waiting');
  K.set(C,0,{done:true});
  assert.equal(step(C).type,'finished');
});

test('The estimate grows shorter with more time and warns about a close date',()=>{
  const C=learner(),f=()=>Path.forecast(C,Path.build(C));
  const slow=f();
  assert.equal(slow.rows.length,1);
  K.set(C,0,{minutes:90});
  assert.ok(f().weeks<slow.weeks);
  K.set(C,0,{exam:P.addDay(C.today,21)});
  assert.equal(f().late.length,1);
});

test('The plan books three new papers, each with a later day for review',()=>{
  const C=learner(),a=K.build(C,Seven.analyze(C));
  assert.equal(a.slots.length,3);
  assert.deepEqual(a.slots.map(s=>s.mode),['A','B','D']);
  assert.ok(a.slots.every(s=>s.next>s.d&&s.next<a.end));
  for(const i of [1,2])assert.ok(K.span(a.slots[i-1].d,a.slots[i].d)>=5);
});

test('Backups from another app or an unknown shape are refused',()=>{
  const C={normalizeState:x=>x};
  const good={version:1,app:'cisa',settings:{},qStats:{},wrongSrs:{},bookmarks:{}};
  assert.ok(P.read(good,C).state);
  assert.throws(()=>P.read({...good,app:'cia'},C));
  assert.throws(()=>P.read({version:3,runs:{}},C));
  assert.throws(()=>P.read([],C));
});

// Weeks of use, compressed. The accuracy is an assumption for the test and
// says nothing about how anyone will do.
function live(C,right,max=500){
  let seen=0,last='';const counts={};
  for(let day=0;day<max;day++,C.go(1)){
    if(K.weekday(C.today)===7)continue;
    for(let i=0;;i++){
      assert.ok(i<20,'loop on '+C.today);
      const info=Path.build(C),a=info.now,x=info.parts[0];
      assert.ok(x.stage>=seen,'stage went back');seen=x.stage;
      if(x.stage===4)return {day,counts};
      if(last!==info.today&&a.type==='done')assert.fail('nothing to do on '+info.today);
      last=info.today;
      counts[a.type]=(counts[a.type]||0)+1;
      const wrong=()=>C.rnd()>right;
      if(['done','sat'].includes(a.type))break;
      if(a.type==='review')C.sit(info.review.ids,'R',wrong,{review:true});
      else if(a.type==='mix')C.sit(Path.mixSet(C,info),'D0',wrong);
      else if(a.type==='primer'||a.type==='read')C.read(a.primer||a.topic);
      else if(a.type==='set')C.sit(Path.lessonSet(C,a.topic),'S'+a.topic+'-',wrong);
      else if(a.type==='check')C.sit(Path.checkSet(C,a.section),'G'+a.section+'-',wrong);
      else if(a.type==='diagnose')C.paper('T',15);
      else if(a.type==='sprint')C.paper('sprint',4);
      else if(a.type==='paper')C.paper(a.mode,18);
      else if(a.type==='debrief')C.sit(TOPIC_MAP['1A1'].questionIds.slice(0,3),'P');
      else assert.fail(a.type);
    }
  }
  assert.fail('not finished, stage '+seen+' '+JSON.stringify(counts));
}
test('A beginner can follow the route to the end without a loop or a dead day',()=>{
  const C=learner();
  K.set(C,0,{minutes:45,days:[1,2,3,4,5,6]});
  const {day,counts}=live(C,.75);
  console.log('  days',day,JSON.stringify(counts));
  assert.ok(day>70&&day<300,'days '+day);
  assert.equal(counts.read,TOPICS.length);
  assert.equal(counts.primer,8);
  assert.equal(counts.paper,Exam.goal);
  assert.equal(Object.values(OBJECTIVES).every(u=>u.base.some(q=>C.state.qStats[q]?.attempts)),true);
});
