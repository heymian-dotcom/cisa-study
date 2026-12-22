'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {learner,content,SECTION_MAP,TOPIC_MAP,TOPICS,Q_MAP,OBJECTIVES}=require('./learner.cjs');
const Path=require('../path.js'),K=require('../calendar.js'),P=require('../progress.js');

const missing=(C,id)=>TOPIC_MAP[id].objectiveIds.filter(k=>!OBJECTIVES[k].base.some(q=>C.state.qStats[q]?.attempts));
const topic=(C,id,fast=false)=>Path.topic(C,Path.scan(C,C.today),id,fast);
const step=C=>Path.build(C).now;
// Finish one topic with the set the route would give.
function study(C,id,wrong=0){
  if(!C.state.lessonsDone[id])C.read(id);
  C.sit(Path.lessonSet(C,id),'S'+id+'-',wrong);
  while(!topic(C,id).practised)C.sit(Path.lessonSet(C,id),'S'+id+'-');
}
function module(C,id){
  for(const t of SECTION_MAP[id].topicIds)study(C,t);
  C.go(1);
  C.sit(Path.checkSet(C,id),'G'+id+'-');
}
function part(C,k){
  C.read(...Path.CORE);
  for(const id of Path.ORDER.filter(x=>+x[0]===k)){module(C,id);C.go(1);}
}
const days=(C,n,open=()=>{})=>{while(n-->0){C.go(1);open();}};

test('The route covers the syllabus once and each primer has a use',()=>{
  assert.deepEqual(Path.ORDER.slice().sort(),Object.keys(SECTION_MAP).sort());
  assert.deepEqual(Path.PRIMERS,Object.keys(content.primers));
  assert.deepEqual(Object.keys(content.modules).sort(),Object.keys(SECTION_MAP).sort());
  const used=new Set(Object.values(Path.NEEDS).flat());
  for(const [id,needs] of Object.entries(Path.NEEDS)){
    assert.ok(TOPIC_MAP[id],id);
    for(const n of needs)assert.ok(Path.PRIMERS.includes(n)&&!Path.CORE.includes(n),n);
  }
  assert.deepEqual([...used].sort(),['N5','N6','N7','N8']);
  // A module never needs more than four questions on one lesson, and no less than one.
  for(const s of Object.values(SECTION_MAP)){
    const n=Path.checkSize(s);
    assert.ok(n>=s.topicIds.length&&n<=s.topicIds.length*7,s.id);
  }
});

test('Primers, module guides and the exam guide are complete in both languages',()=>{
  const han=/[\u3400-\u9fff]/;
  for(const [id,p] of Object.entries(content.primers)){
    const zh=p.content.split('\n'),en=p.contentEn.split('\n');
    assert.equal(zh.length,en.length,id);
    const shape=s=>s.match(/^(#{3,4} |> |- |\d+\. |\|)/)?.[0]||'';
    zh.forEach((s,i)=>assert.equal(shape(s),shape(en[i]),id+' line '+(i+1)));
    assert.ok(!han.test(p.contentEn+p.titleEn),id);
    assert.equal(p.check.length,4,id);
    for(const c of p.check){
      assert.equal(c.options.length,3);
      assert.ok([0,1,2].includes(c.answer));
      for(const [a,b] of [c.q,c.why])assert.ok(han.test(a)&&b,id);
      for(const [a,b] of [c.q,c.why,...c.options])assert.ok(a&&b&&!han.test(b),id+' '+b);
    }
  }
  for(const [id,m] of Object.entries(content.modules)){
    assert.equal(m.focus.length,3,id);
    for(const [a,b] of [m.why,...m.focus]){assert.ok(han.test(a),id);assert.ok(b&&!han.test(b),id);}
  }
  assert.deepEqual(content.exam.map(g=>g.id),['apply','book','twoweeks','day','after']);
  for(const g of content.exam)for(const [a,b,url] of g.items){
    assert.ok(han.test(a));assert.ok(b&&!han.test(b),b);
    if(url)assert.equal(new URL(url).hostname,'www.theiia.org');
  }
});

test('A new learner starts with the primers, then reads and practises 1C',()=>{
  const C=learner();
  for(const id of Path.CORE){
    const now=step(C);
    assert.equal(now.type,'primer');
    assert.equal(now.primer,id);
    C.read(id);
    if(step(C).type==='done')C.go(1);
  }
  let now=step(C);
  if(now.type==='done'){C.go(1);now=step(C);}
  assert.deepEqual([now.type,now.topic],['read','1C1']);
  C.read('1C1');
  now=step(C);
  assert.deepEqual([now.type,now.topic],['set','1C1']);
  const info=Path.build(C);
  assert.equal(info.parts[0].stage,1);
  assert.equal(info.parts[1].stage,1);
  assert.equal(info.attempted,0);
});

test('One lesson set passes a topic at five of seven, not at four',()=>{
  for(const [wrong,done] of [[2,true],[3,false]]){
    const C=learner();
    C.read('1C1');
    C.sit(Path.lessonSet(C,'1C1'),'S1C1-',wrong);
    const t=topic(C,'1C1');
    assert.equal(t.missing,0);
    assert.equal(t.practised,done);
    assert.equal(t.done,done);
  }
  // Practice without reading is not enough in the full mode.
  const C=learner();
  C.sit(Path.lessonSet(C,'1C1'),'S1C1-');
  assert.deepEqual([topic(C,'1C1').state,topic(C,'1C1').done],['read',false]);
  C.read('1C1');
  assert.equal(topic(C,'1C1').state,'done');
});

test('Every syllabus item is practised before a topic with eight items is done',()=>{
  const id='1B4',C=learner();
  assert.equal(TOPIC_MAP[id].objectiveIds.length,8);
  const ids=Path.lessonSet(C,id);
  assert.equal(ids.length,8);
  assert.equal(new Set(ids.map(q=>Q_MAP[q].objectiveId)).size,8);
  C.read(id);
  const session=C.session('S1B4-');
  ids.slice(0,7).forEach(q=>C.answer(q,true,{session}));
  assert.equal(missing(C,id).length,1);
  assert.equal(topic(C,id).done,false);
  C.answer(ids[7],true,{session});
  assert.equal(topic(C,id).done,true);
});

test('A topic once practised stays practised after later wrong answers',()=>{
  const C=learner();
  study(C,'1C2');
  C.go(1);
  C.sit(TOPIC_MAP['1C2'].questionIds.filter(q=>!C.state.qStats[q]).slice(0,5),'P',5);
  assert.equal(topic(C,'1C2').practised,true);
});

test('Hard topics move on after fourteen questions and return in reviews',()=>{
  const C=learner(),id='1C3';
  C.read(id);
  for(let i=0;i<6&&!topic(C,id).practised;i++){C.sit(Path.lessonSet(C,id),'S'+id+'-',5);C.go(1);}
  const t=topic(C,id);
  assert.ok(t.practised&&t.n>=Path.rule.cap&&t.missing===0);
  assert.ok(Path.build(C).review.due>0);
});

test('Sets have the right size, are distinct and never open a sealed paper',()=>{
  const C=learner();
  for(const t of TOPICS){
    const ids=Path.lessonSet(C,t.id);
    assert.equal(ids.length,Math.max(7,t.objectiveIds.length),t.id);
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(ids.every(q=>Q_MAP[q].topicId===t.id&&!Q_MAP[q].form),t.id);
    assert.equal(new Set(ids.map(q=>Q_MAP[q].objectiveId).filter(Boolean)).size,t.objectiveIds.length,t.id);
  }
  for(const s of Object.values(SECTION_MAP)){
    const ids=Path.checkSet(C,s.id);
    assert.equal(ids.length,Path.checkSize(s),s.id);
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(ids.every(q=>Q_MAP[q].sectionId===s.id&&!Q_MAP[q].form));
    const each=s.topicIds.map(t=>ids.filter(q=>Q_MAP[q].topicId===t).length);
    assert.ok(Math.min(...each)>=1&&Math.max(...each)-Math.min(...each)<=1,s.id);
  }
  C.read('1C1','1C2','1C3');
  const ids=Path.mixSet(C,Path.build(C));
  assert.equal(ids.length,7);
  assert.ok(ids.every(q=>['1C1','1C2','1C3'].includes(Q_MAP[q].topicId)&&!Q_MAP[q].form));
  assert.deepEqual(Path.mixSet(learner(),Path.build(learner())),[]);
  // Even an exhausted topic can still fill a set.
  for(const q of TOPIC_MAP['1C1'].questionIds)C.answer(q,true);
  assert.equal(Path.lessonSet(C,'1C1').length,7);
  assert.equal(Path.lessonSet(C,'1C1',TOPIC_MAP['1C1'].questionIds).length,7);
});

test('A module check needs a later day, passes at 80 percent, and names what to repair',()=>{
  const C=learner(),id='1B',size=Path.checkSize(SECTION_MAP[id]);
  C.read(...Path.CORE);
  C.state.settings.focusPart=1;
  for(const m of ['1C','1A']){module(C,m);C.go(1);}
  for(const t of SECTION_MAP[id].topicIds)study(C,t);
  assert.notEqual(Path.build(C).step?.type==='check'&&Path.build(C).step.section,id);
  C.go(1);
  const info=Path.build(C);
  assert.deepEqual([info.step.type,info.step.section],['check',id]);
  const pass=Math.ceil(size*.8);
  C.sit(Path.checkSet(C,id),'G'+id+'-',size-pass);
  assert.equal(Path.build(C).mods[id].passed,true);

  const D=learner();
  for(const t of SECTION_MAP[id].topicIds)study(D,t);
  D.go(1);
  const bad=SECTION_MAP[id].topicIds[1],set=Path.checkSet(D,id);
  D.sit(set,'G'+id+'-',q=>Q_MAP[q].topicId===bad||Q_MAP[q].topicId===SECTION_MAP[id].topicIds[2]);
  const m=Path.build(D).mods[id];
  assert.equal(m.checks.length,1);
  assert.ok(Object.keys(m.checks[0].miss).includes(bad));
  // An unfinished check does not count as an attempt.
  const E=learner();
  E.sit(Path.checkSet(E,id).slice(0,size-1),'G'+id+'-');
  assert.equal(Path.build(E).mods[id].checks.length,0);
});

test('The second try at a check moves the learner on without calling it a pass',()=>{
  const C=learner(),id='1B',size=Path.checkSize(SECTION_MAP[id]);
  for(let i=0;i<2;i++){C.sit(Path.checkSet(C,id),'G'+id+'-',size);C.go(1);}
  const m=Path.build(C).mods[id];
  assert.equal(m.passed,false);
  assert.equal(m.moved,true);
});

test('Records from the old version place the learner without passing a check',()=>{
  const C=learner(),st=C.state.qStats;
  for(const q of TOPIC_MAP['1C1'].questionIds.slice(0,16))
    st[q]={attempts:2,correct:2,lastAns:Q_MAP[q].answer,lastCorrect:true,lastAt:Date.parse('2026-10-01T08:00:00')};
  for(const k of missing(C,'1C1')){
    const q=OBJECTIVES[k].base[0];
    st[q]={attempts:1,correct:1,lastAns:Q_MAP[q].answer,lastCorrect:true,lastAt:Date.parse('2026-10-01T08:00:00')};
  }
  assert.equal(topic(C,'1C1').practised,true);
  assert.equal(topic(C,'1C1').done,false);
  assert.equal(topic(C,'1C1',true).done,true);
  assert.equal(Path.build(C).mods['1C'].passed,false);
  // A stray legacy entry without dates must not break anything.
  st[TOPIC_MAP['1A1'].questionIds[0]]={attempts:1,correct:0};
  assert.ok(Path.build(C).now.type);
});

test('The fast mode checks a drilled module first and skips the primers',()=>{
  const C=learner();
  for(const t of SECTION_MAP['1C'].topicIds)
    C.sit(TOPIC_MAP[t].questionIds.slice(0,7),'P');
  C.go(1);
  assert.equal(Path.build(C).step.type,'primer');
  C.state.settings.path='fast';
  const info=Path.build(C);
  assert.equal(info.primed,true);
  assert.deepEqual([info.step.type,info.step.section,info.step.why],['check','1C','early']);
});

test('Opening the route never changes saved progress',()=>{
  const C=learner();
  part(C,1);
  C.paper(1,'T',5);
  const before=JSON.stringify(C.state);
  const info=Path.build(C);
  Path.forecast(C,info);
  Path.lessonSet(C,'1C1');Path.checkSet(C,'1C');Path.mixSet(C,info);
  assert.equal(JSON.stringify(C.state),before);
});

test('A finished part moves through diagnosis, timed practice and two papers',()=>{
  const C=learner();
  C.state.settings.focusPart=1;
  part(C,1);
  let x=Path.build(C).parts[0];
  assert.equal(x.stage,2);
  assert.equal(Path.build(C).step.type,'diagnose');
  C.paper(1,'T');
  C.go(2);
  assert.equal(Path.build(C).step.type,'sprint');
  C.paper(1,'sprint',7);C.go(2);
  assert.equal(Path.build(C).parts[0].good,1);
  C.paper(1,'sprint',8);C.go(2);
  assert.equal(Path.build(C).parts[0].stage,2);
  C.paper(1,'sprint',3);C.go(3);
  x=Path.build(C);
  assert.equal(x.parts[0].stage,3);
  // The next new paper in order. Practice sets never draw on it.
  days(C,3);
  x=Path.build(C);
  assert.deepEqual([x.now.type,x.now.part,x.now.mode],['paper',1,'A']);
  C.paper(1,'A',10);
  assert.equal(Path.build(C).now.type,'sat');
  C.go(1);
  const next=Path.build(C).now;
  assert.deepEqual([next.type,next.mode],['debrief','A']);
  C.go(7);
  C.paper(1,'B',10);
  assert.equal(Path.build(C).parts[0].stage,4);
});

test('Exam dates pause a part until its result is known',()=>{
  const C=learner(),on=P.addDay(C.today,10);
  K.set(C,1,{exam:on},false);
  assert.equal(Path.build(C).live[0].k,1);
  C.go(10);
  assert.deepEqual([step(C).type,step(C).parts],['exam',[1]]);
  C.go(1);
  let info=Path.build(C);
  assert.deepEqual(info.waiting.map(x=>x.k),[1]);
  assert.deepEqual(info.live.map(x=>x.k),[2,3]);
  assert.ok(info.order.every(id=>id[0]!=='1'));
  C.state.settings.focusPart=1;
  assert.equal(step(C).type,'waiting');
  K.set(C,1,{done:true},false);
  assert.equal(step(C).type,'finished');
  C.state.settings.focusPart=0;
  assert.deepEqual(Path.build(C).live.map(x=>x.k),[2,3]);
});

test('An earlier exam comes first, whatever its number',()=>{
  const C=learner();
  K.set(C,3,{exam:P.addDay(C.today,60)},false);
  K.set(C,1,{exam:P.addDay(C.today,120)},false);
  const info=Path.build(C);
  assert.deepEqual(info.live.map(x=>x.k),[3,1,2]);
  assert.deepEqual(info.order.slice(0,4),['3D','3B','3C','3A']);
});

test('The final days bring no new lesson, and every open exam tapers',()=>{
  const C=learner();
  C.read(...Path.CORE);
  K.set(C,1,{exam:P.addDay(C.today,3)},false);
  C.go(1);
  for(let i=0;i<2;i++){
    const info=Path.build(C);
    assert.equal(info.step,null);
    assert.ok(!['read','set','check','paper','primer'].includes(info.now.type),info.now.type);
    C.go(1);
  }
});

test('After a failed part its weak modules are checked again and old papers stop counting',()=>{
  const C=learner();
  C.state.settings.focusPart=1;
  part(C,1);
  C.paper(1,'T');C.go(2);
  C.paper(1,'sprint',3);C.go(2);
  C.paper(1,'sprint',3);C.go(2);
  C.paper(1,'A',10);C.go(6);
  C.paper(1,'B',10);C.go(3);
  assert.equal(Path.build(C).parts[0].stage,4);
  const date=C.today;
  C.go(20);
  K.set(C,1,{done:false,exam:'',start:C.today,weeks:6,retake:{date,sections:['1C']}},false);
  const x=Path.build(C).parts[0];
  assert.deepEqual(x.retake,{date,sections:['1C']});
  assert.equal(x.papers.eligible,0);
  assert.equal(x.target,1);
  assert.equal(x.stage,1);
  assert.equal(x.mods.find(m=>m.id==='1C').passed,false);
  assert.equal(x.mods.find(m=>m.id==='1A').passed,true);
  assert.deepEqual([Path.build(C).step.type,Path.build(C).step.section],['check','1C']);
  // Old answers and papers are untouched. A pass sets the record aside, and
  // undoing a mistaken tap brings it back.
  assert.equal(C.state.mockHistory.filter(r=>r.mode==='A').length,1);
  K.set(C,1,{done:true},false);
  assert.equal(Path.build(C).parts[0].retake,null);
  assert.equal(Path.build(C).parts[0].papers.eligible,2);
  assert.equal(Path.build(C).now.type,'finished');
  K.set(C,1,{done:false},false);
  const again=Path.build(C).parts[0];
  assert.deepEqual([again.retake,again.stage,again.papers.eligible],[{date,sections:['1C']},1,0]);
});

test('A failed check taken early never removes the lessons that are still open',()=>{
  for(const seed of [17,68,85,119,204,442]){
    const C=learner({seed});
    C.state.settings.focusPart=1;
    C.read(...Path.CORE);
    C.go(1);
    C.sit(Path.checkSet(C,'1C'),'G1C-',()=>C.rnd()>.6);
    let m=Path.build(C).mods['1C'];
    if(m.passed)continue;
    for(let i=0;i<60&&!m.moved;i++,C.go(1)){
      for(let j=0;j<6;j++){
        const a=Path.build(C).step;
        if(!a||a.section&&a.section!=='1C')break;
        if(a.type==='read'||a.type==='primer')C.read(a.topic||a.primer);
        else if(a.type==='set')C.sit(Path.lessonSet(C,a.topic),'S'+a.topic+'-',1);
        else if(a.type==='check')C.sit(Path.checkSet(C,a.section),'G'+a.section+'-',()=>C.rnd()>.8);
      }
      m=Path.build(C).mods['1C'];
    }
    assert.ok(m.moved,'seed '+seed);
    assert.ok(m.topics.every(t=>t.read&&t.practised),'seed '+seed);
  }
});

test('Only 80 percent passes a module check, and a check counts for the day when finished',()=>{
  const C=learner();
  C.read(...Path.CORE,...SECTION_MAP['1D'].topicIds);
  C.go(3);
  const ids=Path.checkSet(C,'1D');
  C.sit(ids.slice(0,1),'G1D-');
  assert.equal(Path.build(C).learned,false);
  C.go(1);
  C.sit(Path.checkSet(C,'1D'),'G1D-',4);
  let info=Path.build(C);
  assert.deepEqual([info.mods['1D'].checks[0].ok,info.mods['1D'].passed,info.learned],[10,false,true]);
  C.go(1);
  C.sit(Path.checkSet(C,'1D'),'G1D-',2);
  assert.equal(Path.build(C).mods['1D'].passed,true);
});

test('A shared target date sorts and warns, but it is not an exam day',()=>{
  const C=learner(),on=P.addDay(C.today,20);
  C.read(...Path.CORE,'1C1');
  K.set(C,0,{exam:on});
  for(let i=0;i<=21;i++,C.go(1)){
    const info=Path.build(C);
    assert.ok(!['paper','exam','waiting'].includes(info.now.type),info.now.type+' '+C.today);
    assert.ok(info.parts.every(x=>x.left===null&&!x.own));
  }
});

test('A report is read once, one timed sitting fills a day, and lost papers are replaced',()=>{
  const ready=()=>{
    const C=learner();
    C.state.settings.focusPart=1;
    part(C,1);
    C.paper(1,'T');C.go(2);
    C.paper(1,'sprint',3);C.go(3);
    return C;
  };
  let C=ready();
  C.paper(1,'sprint',3);
  assert.equal(Path.build(C).parts[0].stage,3);
  assert.notEqual(Path.build(C).now.type,'paper');
  C.go(6);
  assert.equal(Path.build(C).now.type,'paper');
  C.paper(1,'A',30);C.go(1);
  const id=Path.build(C).now.id;
  assert.equal(Path.build(C).now.type,'debrief');
  C.reportRead=id+P.addDay(C.today,-1);
  assert.equal(Path.build(C).now.type,'debrief');
  C.reportRead=id+C.today;
  assert.notEqual(Path.build(C).now.type,'debrief');
  // Every form was opened and abandoned. One of them is offered again.
  C=ready();
  C.paper(1,'sprint',3);C.go(6);
  for(const q of Object.values(Q_MAP))if(q.part===1&&['A','B','C'].includes(q.form))C.state.exposed[q.id]=1;
  assert.deepEqual([Path.build(C).parts[0].papers.unseen.length,Path.build(C).now.type,Path.build(C).now.mode],[0,'paper','A']);
  // A record dated in the future does not hold back the next sprint.
  C=ready();
  C.state.mockHistory.at(-1).date=P.addDay(C.today,200);
  assert.equal(Path.build(C).step.type,'sprint');
});

test('A held question never leaves a syllabus item without practice',()=>{
  const C=learner(),k=TOPIC_MAP['1A2'].objectiveIds[2],held=OBJECTIVES[k].base;
  C.read('1A2');
  C.sit(Path.lessonSet(C,'1A2',held),'S1A2-');
  assert.deepEqual(missing(C,'1A2'),[]);
});

test('Saved resit details accept only a real date and that part\'s modules',()=>{
  const plan=(k,retake)=>P.plans({[k]:{start:'2027-01-04',days:[1],updated:1,retake}})[k].retake;
  assert.deepEqual(plan(2,{date:'2027-01-03',sections:['2C','2A','1A','2A','x']}),{date:'2027-01-03',sections:['2A','2C']});
  assert.deepEqual(plan(2,{date:'2027-01-03'}),{date:'2027-01-03',sections:[]});
  assert.equal(plan(2,{date:'2027-13-03',sections:['2A']}),undefined);
  assert.equal(plan(0,{date:'2027-01-03',sections:[]}),undefined);
  assert.equal(plan(2,'2027-01-03'),undefined);
});

test('The route still gives a next step after the default sixteen weeks',()=>{
  const C=learner();
  C.read(...Path.CORE,'1C1');
  C.go(16*7+10);
  assert.ok(['read','set','review','mix'].includes(step(C).type),step(C).type);
});

test('The time estimate grows with the work and warns about a date that is too close',()=>{
  const C=learner(),f=()=>Path.forecast(C,Path.build(C));
  const all=f();
  assert.equal(all.rows.length,3);
  assert.ok(all.rows[0].finish<all.rows[1].finish&&all.rows[1].finish<all.rows[2].finish);
  assert.ok(all.weeks>20&&all.most>all.weeks,all.weeks);
  assert.equal(all.late.length,0);
  K.set(C,1,{exam:P.addDay(C.today,21)},false);
  assert.deepEqual(f().late.map(r=>r.k),[1]);
  K.set(C,0,{minutes:60});
  assert.ok(f().weeks<all.weeks);
});

// Weeks of use, compressed. Accuracy here is an assumption for the test. It
// is not a prediction of how anyone will do.
function live(C,right,{max=420,open}={}){
  const seen=[0,0,0],counts={};
  for(let day=0;day<max;day++,C.go(1)){
    if(K.weekday(C.today)===7)continue;
    for(let i=0;;i++){
      assert.ok(i<20,'loop on '+C.today);
      const info=Path.build(C),a=info.now;
      info.parts.forEach(x=>{assert.ok(x.stage>=seen[x.k-1],'stage went back');seen[x.k-1]=x.stage;});
      if(info.live.every(x=>x.stage===4))return {day,counts};
      counts[a.type]=(counts[a.type]||0)+1;
      open?.(info);
      const wrong=()=>C.rnd()>right;
      if(['done','sat'].includes(a.type))break;
      if(a.type==='review')C.sit(info.review.ids,'R',wrong,{review:true});
      else if(a.type==='mix')C.sit(Path.mixSet(C,info),'D0',wrong);
      else if(a.type==='primer'||a.type==='read')C.read(a.primer||a.topic);
      else if(a.type==='set')C.sit(Path.lessonSet(C,a.topic),'S'+a.topic+'-',wrong);
      else if(a.type==='check')C.sit(Path.checkSet(C,a.section),'G'+a.section+'-',wrong);
      else if(a.type==='diagnose')C.paper(a.part,'T',9);
      else if(a.type==='sprint')C.paper(a.part,'sprint',4);
      else if(a.type==='paper')C.paper(a.part,a.mode,12);
      else if(a.type==='debrief')C.sit(TOPIC_MAP[a.part+'A1'].questionIds.slice(0,3),'P');
      else assert.fail(a.type);
    }
  }
  assert.fail('not finished '+JSON.stringify(seen));
}
test('A beginner can follow the route to the end without a loop or a dead day',()=>{
  const C=learner();
  K.set(C,0,{minutes:40,days:[1,2,3,4,5,6]});
  let last='';
  const {day,counts}=live(C,.75,{open(info){
    if(last!==info.today&&info.now.type==='done')assert.fail('nothing to do on '+info.today);
    last=info.today;
  }});
  assert.ok(day>70&&day<300,'days '+day);
  assert.equal(counts.read,62);
  assert.equal(counts.primer,8);
  assert.equal(counts.paper,6);
  assert.ok(counts.mix>20&&counts.review>40);
  assert.equal(Path.build(C).parts.every(x=>x.papers.eligible===2),true);
});
