
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Exam = require('../exam.js');
const Objectives = require('../objectives.js');
global.window={CIA_BANK:[]};
for (const file of ['content/lessons','content/foundation','content/cases','content/applied','content/explanations','content/decisions','content/flashcards','content/standards','content/skills','bank/reinforcement',
  'bank/diagnosis','bank/part1','bank/part2','bank/part3']) require('../'+file+'.js');
const data=window.__CIA_DATA__;
const sources=window.CIA_BANK;
const parsed=Exam.parseBank(sources);
const bank=parsed.filter(q=>q.form);
const supplemental=parsed.filter(q=>q.supplement);
const parts=data.syllabus.parts;
const sections=parts.flatMap(p=>p.sections);
const topics=sections.flatMap(s=>s.topics);
const all=data.questions.concat(data.cases,data.applied,parsed);
const keyed=rows=>Object.fromEntries(rows.map(q=>[q.id,q]));
const map=keyed(all);
for(const [id,items] of Object.entries(window.CIA_REASON_EN))map[id].whyWrongEn=items;
for(const p of parts){
  p.questionIds=all.filter(q=>q.id[0]===String(p.part)&&!q.form).map(q=>q.id);
  p.topicIds=p.sections.flatMap(s=>s.topics.map(t=>t.id));
  for(const s of p.sections){
    s.part=p.part; s.questionIds=[];
    for(const t of s.topics){
      t.part=p.part;
      t.sectionWeight=s.weight;
      t.sectionId=s.id;
      t.questionIds=[];
      t.testIds=[];
      for(const q of all.filter(q=>q.topicId===t.id)){
        q.part=p.part;
        q.sectionId=s.id;
        if(q.form) t.testIds.push(q.id);
        else {t.questionIds.push(q.id);s.questionIds.push(q.id);}
      }
    }
  }
}
const objectives=Objectives.index(topics,map,window.CIA_OBJECTIVES);
const decisions=Objectives.classify(topics,map,window.CIA_DECISIONS);
function context(){
  return {
    PARTS:parts,OBJECTIVES:objectives,DECISIONS:decisions,
    PART_MAP:Object.fromEntries(parts.map(p=>[p.part,p])),
    SECTION_MAP:keyed(sections),TOPIC_MAP:keyed(topics),Q_MAP:map,QUESTIONS:all,
    shuffle:a=>a.slice().reverse(),state:{qStats:{},exposed:{}}
  };
}
const normalize=s=>s.replace(/[\p{White_Space}\p{Punctuation}]/gu,'').toLowerCase();
const displayOrders=a=>a.length ? a.flatMap(i=>displayOrders(a.filter(j=>j!==i)).map(rest=>[i,...rest])) : [[]];
const orders=displayOrders([0,1,2,3]);
test('Coverage, stable IDs, translations and distinct items',()=>{
  assert.equal(data.questions.length,666);
  assert.equal(data.cases.length,1251);
  assert.equal(data.applied.length,159);
  assert.equal(all.length,3307);
  assert.equal(all.filter(q=>!q.form).length,2270);
  assert.ok([...data.applied,...data.cases].every(q=>!q.form && q.whyWrongZh[q.answer]===q.explanationZh));
  assert.equal(Object.keys(decisions).length,383);
  for(const d of Object.values(decisions)){
    assert.ok(d.base.length>=3,d.id);
    assert.ok(d.base.every(id=>map[id].decisionId===d.id&&!map[id].form),d.id);
  }
  assert.equal(bank.length,62+325*Exam.forms.length);
  assert.equal(new Set(all.map(q=>q.id)).size,all.length);
  assert.equal(topics.length,62);
  assert.equal(sections.length,11);
  assert.equal(Object.keys(window.__CIA_STANDARDS_REF__.standards).length,52);
  assert.equal(new Set(data.flashcards.map(c=>c.id)).size,460);
  for (const t of topics){
    assert.ok(data.lessons[t.id]?.content,t.id);
    assert.ok(t.questionIds.length>=10,t.id);
    assert.ok(data.flashcards.some(c=>c.topicId===t.id),t.id);
    assert.equal(t.testIds.filter(id=>map[id].form==='T').length,1,t.id);
    for (const mode of Exam.forms) assert.ok(t.testIds.some(id=>map[id].form===mode),t.id);
  }
  const zh=new Map(),en=new Map();
  for (const q of all) {
    assert.ok(q.sectionId,q.id);
    assert.ok(/\p{Script=Han}/u.test(q.stemZh),q.id);
    assert.match(q.stemEn,/[A-Za-z]/,q.id);
    assert.ok(q.explanationZh && q.options.length===4 && q.whyWrongZh.length===4,q.id);
    for (const [seen,stem,lang] of [[zh,q.stemZh,'zh'],[en,q.stemEn,'en']]){
      const key=normalize(stem);
      assert.ok(!seen.has(key),q.id+' matches '+seen.get(key));
      seen.set(key,q.id);
      const opts=q.options.map(o=>o[lang].trim().toLowerCase());
      assert.equal(opts.filter(Boolean).length,4,q.id);
      assert.equal(new Set(opts).size,4,q.id);
    }
    assert.ok(q.whyWrongZh.every(s=>s.trim()),q.id);
    assert.doesNotMatch(q.explanationZh,/选项\s*[A-D]\b/u,q.id);
    for(const why of q.whyWrongZh) assert.doesNotMatch(why,/^[A-D][： ]+(?:正确|错误|对：|错：)/u,q.id);
  }
  assert.throws(()=>Exam.parseBank(sources.concat(sources)));
  assert.throws(()=>Exam.parseBank(['2A1-T1|partial']));
});

test('Both languages avoid isolated full stops and supply four distinct explanations',()=>{
  for(const q of all) {
    for(const [lang,mark] of [['zh','。'],['en','.']]) {
      const options=q.options.map(o=>o[lang]);
      const count=options.filter(s=>s.endsWith(mark)).length;
      assert.ok(count===0||count===4,q.id+' has inconsistent punctuation in '+lang);
      assert.equal(options.filter(s=>s.trim()===s).length,4,q.id+' option whitespace');
      if(lang==='en')assert.doesNotMatch([q.stemEn,...options].join(' '),/\p{Script=Han}/u,q.id);
    }
    assert.equal(new Set(q.whyWrongZh.map(normalize)).size,4,q.id+' duplicates feedback');
    assert.equal(q.explanationZh,q.whyWrongZh[q.answer],q.id);
  }
});

test('Every permutation preserves bilingual choices, correct key and option feedback',()=>{
  assert.equal(orders.length,24);
  for (const q of all) {
    for(const order of orders) {
      assert.ok(Exam.isOrder(order));
      const d=Exam.display(q,order);
      assert.equal(order[d.answer],q.answer,q.id);
      assert.equal(d.options[d.answer],q.options[q.answer],q.id);
      for(let i=0;i<4;i++){
        assert.equal(d.options[i],q.options[order[i]]);
        assert.equal(d.whyWrongZh[i],q.whyWrongZh[order[i]],q.id);
        assert.equal(d.whyWrongEn[i],q.whyWrongEn[order[i]],q.id);
      }
      if(q.form) assert.equal(d.whyWrongZh[d.answer],q.explanationZh,q.id);
    }
  }
  assert.equal(Exam.isOrder([0,1,1,2]),false);
});
test('Correct option length does not dominate either language',()=>{
  for (const group of [data.questions,data.cases,data.applied,bank,supplemental,...Exam.forms.flatMap(mode=>parts.map(p=>bank.filter(q=>q.part===p.part&&q.form===mode)))]) {
    for(const lang of ['zh','en']) {
      for(const extreme of [Math.max,Math.min]) {
        const hits=group.reduce((value,q)=>{
          const lens=q.options.map(o=>o[lang].length);
          const n=extreme(...lens);
          return value+(lens[q.answer]===n?1/lens.filter(k=>k===n).length:0);
        },0)/group.length;
        assert.ok(hits<.38,group[0].id+' · '+lang+' extreme length cue '+hits);
      }
    }
  }
});
for(const p of parts){
  const part=p.part;
  test('Part '+part+' · weights, timing and isolation of each paper',()=>{
    const C=context();
    const occupied=new Set();
    const fullCounts=[[44,25,37,19],[50,40,10],[25,15,15,45]][part-1];
    assert.equal(p.questions,part===1?125:100);
    assert.equal(p.minutes,part===1?150:120);
    assert.deepEqual(Exam.quotas(p,p.questions).map(x=>x.n),fullCounts);
    for(const mode of [...Exam.forms,'T','quick']){
      const s=Exam.paper(C,part,mode);
      const count=mode==='T'?[27,17,18][part-1]:mode==='quick'?p.questions*.4:p.questions;
      assert.equal(s.size,count);
      assert.equal(s.totalSec,count*72);
      assert.equal(s.fresh.length,count);
      for(const {id,n} of Exam.quotas(p,count)) {
        const section=s.qids.filter(q=>q.startsWith(id));
        assert.equal(section.length,mode==='T'?C.SECTION_MAP[id].topics.length:n);
      }
      for(const id of s.qids) {
        assert.ok(!occupied.has(id),id);
        occupied.add(id);
        assert.equal(map[id].form,mode==='quick'?undefined:mode);
        assert.equal(map[id].part,part);
      }
      if(s.full){
        C.state.exposed[s.qids[0]]=Date.now();
        C.state.qStats[s.qids[1]]={attempts:1};
        assert.equal(Exam.paper(C,part,mode).fresh.length,count-2);
      }
    }
    assert.throws(()=>Exam.paper(C,part,'unknown'));
  });
}

test('Original first full result survives repeated short sessions',()=>{
  const first={id:'M100',detail:{},mode:'A',part:1,correct:100,total:125};
  const recent=Array.from({length:85},(_,i)=>({...first,id:'M'+(101+i),mode:'quick'}));
  const legacy={...first,mode:'full',id:'M1',detail:undefined};
  const history=Exam.history([...recent,first,recent[4],legacy]);
  assert.equal(history[0].id,'M185');
  assert.equal(history.filter(m=>m.mode==='quick').length,85);
  assert.equal(Exam.history(history,60).filter(m=>m.mode==='quick').length,60);
  assert.equal(history.at(-2),first);
  assert.equal(history.at(-1),legacy);
  assert.deepEqual(Exam.history(history),history);
});
test('Countdown includes time in background and cannot increase on clock rollback',()=>{
  const s={leftSec:7,totalSec:10,startedAt:1000000};
  assert.equal(Exam.remaining(s,1000000),7);
  assert.equal(Exam.remaining(s,1003200),7);
  assert.equal(Exam.remaining(s,1009000),1);
  assert.equal(Exam.remaining(s,1010000),0);
  assert.equal(Exam.remaining(s,1500000),0);
});
test('Section targets and original unseen exposure, skips, and guesses',()=>{
  const s=Exam.paper(context(),1,'A');
  Object.assign(s,{answers:{},doubts:{},spent:{},leftSec:221});
  function summary(){return Exam.summarize(s,map);}
  for(let i=0;i<s.size;i++)s.answers[i]=map[s.qids[i]].answer;
  assert.equal(summary().correct,s.size);
  assert.equal(Exam.reached(parts[0],summary()),true);
  delete s.answers[0];
  assert.equal(summary().unanswered,1);
  assert.equal(Exam.reached(parts[0],summary()),false);
  s.answers[0]=map[s.qids[0]].answer;
  for(let i=0;i<6;i++){s.doubts[i]=true;s.spent[i]=72;}
  const r=summary();
  assert.equal(r.doubts,6);
  const block=r.bySection[map[s.qids[0]].sectionId];
  assert.equal(block.sec,6*72);
  assert.equal(block.uncertain,6);
  assert.equal(Exam.reached(parts[0],r),false);
  s.doubts={};
  s.fresh.shift();
  assert.equal(Exam.reached(parts[0],summary()),false);
  assert.equal(summary().freshRight,s.size-1);
});
test('A memorized answer does not clear the need for two unseen checks',()=>{
  const C=context(), t=topics[0];
  const [a,b,c,d]=t.questionIds;
  const correct=at=>({attempts:1,firstAt:at,firstCorrect:true,lastCorrect:true,lastAt:at});
  const rank=()=>Exam.priorities(C,1).find(r=>r.t===t);
  C.state.qStats[a]={...correct(1),attempts:7,firstCorrect:false,gapAt:2,lastAt:3};
  C.state.qStats[b]=correct(4);
  C.state.qStats[c]={...correct(5),firstSeen:true};
  assert.equal(rank().needsBase,false);
  assert.ok(rank().needsTransfer);
  assert.equal(rank().freshChecks,1);
  const ids=Exam.drill(C,1,[t.id],5,[d]);
  assert.ok(ids.every(id=>t.questionIds.includes(id)&&![a,b,c,d].includes(id)));
  C.state.qStats[d]=correct(6);
  assert.equal(rank().needsWork,false);
  C.state.qStats[t.testIds[0]]={lastAns:-1,lastAt:7,attempts:0,lastCorrect:false};
  assert.equal(rank().skipped,1);
  assert.equal(rank().needsTransfer,true);
  assert.equal(rank().count,4);
  assert.equal(Exam.drill(C,1,['unknown']).length,0);
});
test('Numerical keys recomputed independently from assumptions in the cases',()=>{
  const expected={
    '2B6-Sa2':Number((86/(100-10)*100).toFixed(1)),
    '2A7-Sa1':80*60+3200+400, '2A7-Sa2':Math.floor((18000-7200-90*80-600)/750),
    '2A7-Sa3':(100-65-10)*90-1400,
    '2A7-Pc1':Math.ceil((40+18*3)/(1-.20)), '2A7-T1':320-2*140, '2B5-T1':(45-30)/360*360,
    '2A3-A5':(480000+20000-50000)/5, '2A3-A6':Math.min(60,64-6-3), '2A4-A3':3+Math.max(5,2)+2,
    '2A7-A1':24*150+60*80+600, '2B5-A1':35-(800-560)*100/800, '2B5-A2':(90-15)/(60-15),
    '2B5-A4':22000-2000*10,'2B5-A6':480/((100+140)/2),
    '2A4-B3':Math.max(16,13+2),'2A7-B1':20+Math.floor((30000-6000-20*500)/350),
    '2B5-B1':90000/(80-50),'2B5-B2':100-110*.9,'2B5-B3':500/250,
    '2B5-B4':7500-1200*6,'2B5-B5':[3,4,4,5,84][2],'2B5-B7':100*(10+5)/(1000+100),
    '3C3-A3':100*18/24,'3D5-A3':1000000*(1-.70)-250000,'3C3-B2':100*(56/70-42/60),
    '3D5-B1':5*2,'3D5-B4':6*2000*12-100000,
    '2A3-C8':96000-6000+3000,'2A3-C9':80000+7000,
    '2A4-C3':(8+6+2)-(Math.max(8,6)+2),'2A5-C4':60000*.08-80000*.05,
    '2A7-C1':122-2*(10*7-14),'2A7-C2':30*70+12*200+500,
    '2B5-C1':((90000+150000)/2)/(1200000-300000)*360,
    '2B5-C2':(5200-1000*5)*8,'2B5-C3':100*(1-1.08/1.2),
    '2B5-C4':(400000-100000)/(600000+100000)*100,'2B5-C5':100*(70-40)/1000,
    '3A2-C1':(1200-800)*160,'3C3-C2':100*16/20,'3D1-C6':5-4,
    '3D3-C4':(50000-20000-8000)*3-60000,'3D5-C1':.04*2000000*.5,'3D5-C6':4*3-10,
  };
  for (const [id,value] of Object.entries(expected)){
    const q=map[id];
    for(const lang of ['en','zh']){
      const answer=q.options[q.answer][lang].replaceAll(',','');
      const n=Number(answer.match(/\d+(\.\d+)?/)?.[0])*(answer.includes('万')?10000:1);
      assert.ok(Math.abs(n-Number(value.toFixed(2)))<.001,id+' '+answer);
    }
  }
});

test('Paired drills cover all topics and bilingual standards are aligned',()=>{
  const lab=require('../guide.js');
  const covered=new Set(lab.pairs.flatMap(x=>x.t));
  assert.equal(lab.pairs.length,35);
  assert.deepEqual(covered,new Set(topics.map(t=>t.id)));
  const C=context();
  for(const pair of lab.pairs){
    assert.match(pair.ruleEn,/[a-z]+/i);
    assert.doesNotMatch(pair.ruleEn,/\p{Script=Han}/u);
    for(const p of new Set(pair.t.map(id=>+id[0]))){
      const pool=lab.contrastPool(C,p,pair);
      assert.ok(new Set(pool).size>=7,pair.name[0]);
      for(const id of pool){
        assert.equal(map[id].part,p);
        assert.ok(!map[id].form&&pair.groups.includes(map[id].decisionId),id);
      }
    }
    assert.equal(pair.cases.length,2);
    for(const [zh,en] of pair.cases.flat()){
      assert.match(zh,/\p{Script=Han}/u);
      assert.match(en,/[a-z]+/i);
    }
  }
  const db=window.__CIA_STANDARDS_REF__;
  assert.equal(db.principles.length,15);
  for(const s of Object.values(db.standards)) {
    for(const type of s.domain==='III'?['req','ecBoard','ecMgmt']:['req']){
      assert.ok(s[type+'Zh'].length && s[type+'Zh'].length===s[type+'En'].length,s.id);
    }
    assert.ok(s.examNote,s.id);
  }
});
test('All calculation exercises vary, accept numeric notation and reject missing or malformed values',()=>{
  const lab=require('../guide.js');
  // Separate calculations for the lower endpoint of every input range.
  const values=[100*(60000-21000)/60000,2,42500/290000*365,12000/180000*360,
    16/15,100*8/500,500,467,(120000-1200)*2/36,7,44,132,35,30000*0.10*0.8,99000,
    300000/175000,120000-40000-4000,42*2,19/16,120000-117000+200,50+26-60,
    100*4/60,21000,117000/2,430*12+60*6,1,12,10,13000/3000,
    50000*0.8*0.9,35000/26000,2,120000*0.10-1200,120*(35-26),
    18500*365/160000,15*100/34,2200,18,100*20/24,10000+90000*0.4,80,10*100/112];
  assert.equal(values.length,lab.exercises.length);
  for(const [i,value] of values.entries()){
    const q=lab.make(i,()=>0);
    assert.ok(topics.some(t=>t.id===q.topic));
    assert.equal(q.answer,+value.toFixed(2),q.title[0]);
    assert.equal(lab.matches(String(value),q),true);
    assert.equal(lab.matches(String(q.answer+1),q),false);
    for(const bad of ['1,00,0','', '1e2','-3','NaN','99..0','.', ' '])assert.equal(lab.matches(bad,q),null);
    assert.notDeepEqual(q.stem,lab.make(i,()=>.9999).stem);
    for(let j=0;j<40;j++){
      const row=lab.make(i,()=>j/40);
      assert.ok(Number.isFinite(row.answer) && row.answer>=0);
      assert.ok(row.stem.every(s=>s.length>15));
    }
  }
  assert.equal(lab.matches('１２．５％',{answer:12.5,units:'%'}),true);
  assert.equal(lab.matches('12,000',{answer:12000,units:'金额'}),true);
});

test('Every syllabus item is linked to independent practice and has a bilingual label',()=>{
  const C=context();
  assert.equal(Object.keys(objectives).length,227);
  assert.deepEqual([1,2,3].map(p=>Objectives.overview(C,p).total),[97,60,70]);
  const used=new Set();
  for(const u of Object.values(objectives)){
    assert.match(u.zh,/\p{Script=Han}/u,u.id);
    assert.match(u.en,/[a-z]/i,u.id);
    assert.ok(u.tip.length>=12,u.id);
    assert.ok(u.tipEn.length>50,u.id);
    assert.doesNotMatch(u.tipEn,/\p{Script=Han}|undefined/u,u.id);
    assert.match(u.tipEn,/[.!?]$/,u.id);
    assert.ok(u.base.length>=7,u.id+' has only '+u.base.length+' practice cases');
    assert.ok(u.timed.some(id=>Exam.forms.includes(map[id].form)),u.id+' not in any full paper');
    const work=Objectives.drill(C,u.part,[u.id],7);
    assert.equal(new Set(work).size,7,u.id);
    for(const id of work) {
      assert.ok(!map[id].form,id);
      assert.ok(u.base.includes(id),id);
      assert.equal(map[id].topicId,u.topic,id);
    }
    for(const id of [...u.base,...u.timed]){
      assert.equal(map[id].objectiveId,u.id,id);
      assert.ok(!used.has(id),id);
      used.add(id);
    }
    const without=Objectives.drill(C,u.part,[u.id],3,[work[0]]);
    assert.ok(!without.includes(work[0]));
  }
  for(const q of supplemental)assert.ok(used.has(q.id),q.id);
  for(const p of [1,2,3]){
    const initial=Objectives.drill(C,p);
    assert.equal(new Set(initial.map(id=>map[id].objectiveId)).size,10);
  }
});
test('One wrong or doubtful answer reopens a specific skill, with new work preferred',()=>{
  const C=context(), u=objectives['1A1a'];
  const [a,b,c,d]=u.base;
  const fresh=at=>({attempts:1,lastAt:at,firstAt:at,firstCorrect:true,lastCorrect:true});
  const status=()=>Objectives.measure(C,u).status;
  const pick=()=>Objectives.drill(C,1,[u.id],2);
  assert.equal(status(),'new');
  C.state.qStats[a]=fresh(2);
  assert.equal(status(),'working');
  C.state.qStats[b]=fresh(3);
  assert.equal(status(),'strong');
  const timed=u.timed[0];
  C.state.qStats[timed]={...fresh(4),gapAt:4,uncertain:true};
  assert.equal(status(),'weak');
  assert.ok(pick().every(i=>![a,b,timed].includes(i)));
  C.state.qStats[timed].uncertain=false;
  assert.equal(status(),'working');
  C.state.qStats[c]=fresh(5);
  C.state.qStats[d]=fresh(6);
  assert.equal(status(),'strong');
  assert.equal(Objectives.overview(C,1).strong,1);
});

test('New cases after mistakes stay on the same decision, then broaden to the topic, never to sealed forms',()=>{
  const C=context();
  for(const u of Object.values(objectives)){
    const q=map[u.timed[0]||u.base[0]];
    const pool=Objectives.remedy(C,[q],2);
    assert.equal(pool.length,2,u.id);
    for(const id of pool){
      assert.ok(!map[id].form,id);
      assert.notEqual(id,q.id);
      assert.equal(map[id].objectiveId,u.id);
    }
  }
  const u=objectives['1A4c'];
  const timed=map[u.timed[0]];
  for(const [i,id] of u.base.entries())C.state.exposed[id]=i+1;
  const alt=Objectives.remedy(C,[timed],5);
  assert.ok(alt.length);
  assert.ok(alt.every(id=>!C.state.exposed[id]&&!map[id].form&&map[id].topicId===timed.topicId));
  const exclude=C.TOPIC_MAP[u.topic].questionIds;
  assert.deepEqual(Objectives.remedy(C,[timed],3,exclude),[]);
  const many=C.QUESTIONS.filter(q=>q.form==='T'||q.form==='B');
  const block=many.map(q=>q.id);
  const work=Objectives.remedy(C,many,5000,block);
  assert.equal(new Set(work).size,work.length);
  assert.ok(work.every(id=>!C.state.exposed[id]&&!map[id].form));
  assert.ok(work.length>=666);
});

test('Planning uses published CIA testing months separately from effective dates',()=>{
  const TR=require('../topical.js');
  for(const [date,n] of Object.entries({
    '2026-12-20':1,'2027-02-28':1,'2027-03-01':2,'2027-05-31':2,
    '2027-06-01':3,'2027-09-30':3,'2027-10-01':4,'2028-01-01':4,
  }))assert.equal(TR.inScope(date).length,n,date);
  // Issued requirements missing from the exam reference list stay out of scope.
  assert.ok(TR.pending.length>0);
  for(const t of TR.pending){
    assert.match(t.effective,/^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!TR.inScope('2030-01-01').some(x=>x.slug===t.slug),t.slug);
  }
  for(const t of TR.topics){
    for(const id of t.anchors)assert.ok(objectives[id],id);
    assert.equal(t.cases.length,3);
    for(const row of t.cases){
      assert.equal(row.length,4);
      for(const [zh,en] of row){
        assert.match(zh,/\p{Script=Han}/u);
        assert.match(en,/[a-z]/i);
      }
      assert.notDeepEqual(row[1],row[2]);
    }
  }
});

test('30-minute pace trials are weighted and never draw from held-out papers',()=>{
  for (const p of parts) {
    const C=context();
    const first=Exam.paper(C,p.part,'sprint');
    assert.equal(first.size,25);
    assert.equal(first.totalSec,1800);
    assert.equal(first.full,false);
    for(const qid of first.qids) C.state.exposed[qid]=1;
    const second=Exam.paper(C,p.part,'sprint');
    assert.equal(second.fresh.length,25);
    assert.equal(new Set(first.qids.concat(second.qids)).size,50);
    for(const s of [first,second]){
      for(const id of s.qids) assert.equal(map[id].form,undefined);
      for(const {id,n} of Exam.quotas(p,25)) assert.equal(s.qids.filter(q=>q.startsWith(id)).length,n);
    }
    for (const qid of p.sections[0].questionIds) C.state.exposed[qid]=1;
    const third=Exam.paper(C,p.part,'sprint');
    assert.equal(third.fresh.length,25-Exam.quotas(p,25)[0].n);
  }
});

test('Pace follows first selections in answer order, including skipped positions and last partial blocks',()=>{
  const picks=Array.from({length:24},(_,i)=>[(i+5)%25,(i+1)*75]);
  const answers=Object.fromEntries(picks.map(([i])=>[i,1]));
  const r={total:25,secSpent:1800,unanswered:1,detail:{picks,answers}};
  assert.deepEqual(Exam.paceRows(r),[
    {n:10,elapsed:750,split:750,delta:30},{n:20,elapsed:1500,split:750,delta:60},
    {n:24,elapsed:1800,split:300,delta:72}
  ]);
  assert.deepEqual(Exam.paceRows({...r,detail:{answers}}),[]);
  assert.deepEqual(Exam.paceRows({...r,secSpent:1799}),[]);
  assert.deepEqual(Exam.paceRows({...r,detail:{answers,picks:[picks[1],...picks.slice(1)]}}),[]);
  const all={total:125,unanswered:0,secSpent:9000,detail:{answers:{},picks:[]}};
  for(let i=0;i<125;i++){
    all.detail.answers[i]=0;
    all.detail.picks.push([i,(i+1)*72]);
  }
  assert.deepEqual(Exam.paceRows(all).map(x=>x.n),[25,50,75,100,125]);
  assert.ok(Exam.paceRows(all).every(x=>x.delta===0));
});
test('Language comparisons keep recent fully answered fresh monolingual runs, excluding guesses from numerator',()=>{
  const r={part:1,mode:'sprint',total:25,freshTotal:25,unanswered:0,detail:{},language:'zh',secSpent:1500,correct:21,doubts:2};
  const samples=[{...r,language:'mixed'},{...r,freshTotal:24},{...r,unanswered:1},{...r,mode:'quick'},
    {...r,language:'bilingual'},{...r,language:'__proto__'},{...r,part:2},r,r,r,{...r,correct:8},
    {...r,language:'en',secSpent:1800,correct:25}];
  assert.deepEqual(Exam.languageTrials(samples,1),[
    {lang:'zh',count:3,total:75,right:57,avg:60},
    {lang:'en',count:1,total:25,right:23,avg:72}
  ]);
  assert.equal(Exam.languageLabel('toString'),'');
});
test('Question calculator handles decimals, replacements, sign, percentages, backspace and division errors',()=>{
  const calculator=require('../calculator.js');
  const calc=(keys)=>keys.reduce((state,k)=>calculator.input(state,k),calculator.empty());
  for (const [seq,expected] of [
    ['0.1+0.2=','0.3'],['2+3*4=','20'],['1/3=','0.3333333333333'],
    ['123+-3=','120'],['-3=','-3'],['4.5.3','4.53'],['159/3=+7=','60'],
    ['100*25%=','25'],['50%','0.5'],['8/0=14-2=','12'],
    [['9','back','1','2','3','back','+','3','='],'15'],
    [['4','*','sign','2','='],'-8'],[['3','sign','+','4','='],'1'],
    [['5','*','clear','.','7','+','.','2','='],'0.9']
  ])assert.equal(calc([...seq]).text,expected,String(seq));
  assert.ok(calc([...'3/0=']).error);
  assert.equal(calc([...'3/0=','clear']).error,'');
});

test('Matching exercises cover every topic and item without using mock questions',()=>{
  const C=context();
  Object.assign(C,{TOPICS:topics});
  Object.assign(C.state,{mockHistory:[],lessonsDone:{},settings:{dailyGoalQ:10}});
  // Work through each part in groups of three lessons.
  for(const p of parts)for(let i=0;i<p.topicIds.length;i+=3){
    const group=p.topicIds.slice(i,i+3);
    const left=()=>Exam.assignments(C,p.part,group).reduce((a,m)=>a+m.needed,0);
    let n=left();
    assert.ok(n>=3*group.length);
    while(n>0){
      const ids=Exam.lessonSet(C,p.part,group,10);
      assert.equal(ids.length,Math.min(n,10));
      for(const id of ids){
        assert.equal(map[id].form,undefined);
        assert.ok(group.includes(map[id].topicId));
        assert.ok(!C.state.qStats[id]);
        C.state.qStats[id]={attempts:1};
      }
      n-=ids.length;
      assert.equal(left(),n);
    }
    const extra=Exam.lessonSet(C,p.part,group);
    assert.ok(extra.every(id=>!map[id].form&&group.includes(map[id].topicId)));
  }
  for(const p of parts)assert.equal(Objectives.overview(C,p.part).attempted,Objectives.overview(C,p.part).total);
});

test('Traditional outline vocabulary links to live skills and practice in every part',()=>{
  const {rows,has}=require('../terms.js');
  assert.equal(rows.length,145);
  assert.deepEqual(new Set(rows.map(r=>r.id.slice(0,3))),new Set(topics.map(t=>t.id)));
  for(const r of rows){
    assert.equal(r.pages[0][0],r.part);
    for(const [p,n] of r.pages)assert.ok(n>=1 && n<=[0,10,8,9][p],r.official);
    for(const k of r.topics)assert.ok(topics.some(t=>t.id===k)&&has(k),k);
  }
  assert.equal(new Set(rows.map(r=>r.official)).size,rows.length);
  for(const r of rows){
    assert.ok(r.id && r.en && r.official && r.alias && r.local && r.tip.length>=10, r.official);
    assert.ok(has(r.id) && has(r.id.slice(0,3)));
    assert.equal(objectives[r.id].part,r.part,r.official);
    assert.ok(objectives[r.id].base.length>=3);
  }
});

test('A confident answer can close two gaps without double counting',()=>{
  const p=parts[1]; // 50, 40, 10
  const result=(arr,unanswered=0)=>Exam.targets(p,{
    mode:'A',part:2,total:100,freshTotal:100,correct:arr.reduce((v,a)=>v+a,0)+1,doubts:1,unanswered,
    bySection:Object.fromEntries(p.sections.map((s,i)=>[s.id,{total:s.weight,correct:arr[i]+(i===0?1:0),uncertain:i===0?1:0}]))
  });
  let g=result([30,39,6]);
  assert.equal(g.confident,75);
  assert.equal(g.overallGap,5);
  assert.equal(g.floorGap,6);
  assert.equal(g.gap,6);
  assert.equal(g.bySection['2A'].gap,5);
  assert.equal(g.bySection['2C'].gap,1);
  assert.equal(result([40,28,7]).gap,5);
  assert.equal(result([45,39,6]).gap,1);
  assert.equal(result([45,28,7]).met,true);
  assert.equal(result([45,28,7],1).met,false);
  assert.equal(result([45,28,7],1).gap,0);
  assert.equal(Exam.targets(p,{mode:'quick'}),null);
});

test('Reviewed keys answer the question in both languages, including after option edits',()=>{
  // Assert what makes these the best answers, independently of their option indices.
  for (const [id,zh,en,why] of [
    ['2A1-A1',/目标.*相关性/,/request.*approved objectives/i,/风险.*批准/],
    ['2A2-C5',/精度不足/,/precision/i,/时间戳/],
    ['3A1-A1',/方法要求.*复核/,/methodology.*review/i,/监督.*质量/],
    ['3C3-C3',/核实.*决策改变/,/corroborated.*decisions changed/i,/实际风险判断/]
  ]){
    const q=map[id];
    for(const order of orders){
      const choices=order.map(i=>q.options[i]);
      assert.equal(choices.filter(o=>zh.test(o.zh)).length,1,id);
      assert.equal(choices.filter(o=>en.test(o.en)).length,1,id);
      const displayKey=order.indexOf(q.answer);
      assert.match(choices[displayKey].zh,zh,id);
      assert.match(choices[displayKey].en,en,id);
      assert.match(q.whyWrongZh[order[displayKey]],why,id);
    }
  }
});

test('Short or generic feedback is flagged for editorial review, including distractors',()=>{
  const legacy=new Set(data.questions);
  for(const q of all){
    // A length floor catches truncation, not accuracy. Keep substantive review manual.
    const [correct,wrong]=q.form?[30,14]:(q.supplement||legacy.has(q))?[26,13]:[22,11];
    for(const [i,text] of q.whyWrongZh.entries()){
      const feedback=text.trim();
      assert.ok(Array.from(feedback).length>=(i===q.answer?correct:wrong),q.id+' · '+feedback);
      assert.doesNotMatch(feedback,/^(?:本项|此项|上述|该项|这是)?(?:答案)?(?:不?正确|错误|不适用|明显错误|不符合)(?:的选项)?[。！]?$/);
    }
  }
});

test('The optional outline display preserves all four choices and distinct stems in every language',()=>{
  global.OpenCC=window.OpenCC=require('../vendor/opencc.js');
  require('../language.js');
  const {text}=window.StudyLanguage;
  const outline=s=>text(s,'outline');
  assert.equal(outline('内部审计如何评价风险偏好？'),'內部稽核如何評價風險胃納？');
  assert.equal(outline('已确认业务未遵循'),'已確認專案未遵循');
  assert.equal(outline('提供确认业务'),'提供確信專案');
  assert.equal(outline('确认服务合法'),'確認服務合法');
  assert.match(outline('收入确认审计'),/^收入認列/);
  assert.equal(outline('风险承受能力'),'風險承受能力');
  assert.equal(outline('接受业务目标'),'接受業務目標');
  assert.equal(outline('确认审计范围已满足'),'確認稽核範圍已滿足');
  assert.equal(outline('提供确认服务与咨询服务'),'提供確信服務與諮詢服務');
  for(const mode of ['cn','hk','outline','en']) {
    const seen=new Map();
    for(const q of all){
      const stem=normalize(mode==='en'?q.stemEn:text(q.stemZh,mode));
      assert.ok(!seen.has(stem),mode+' '+q.id+' / '+seen.get(stem));
      seen.set(stem,q.id);
      assert.equal(new Set(q.options.map(o=>normalize(mode==='en'?o.en:text(o.zh,mode)))).size,4,mode+' '+q.id);
    }
  }
});

test('Independent contrast examples and reference drills link every standard without consuming a timed form',()=>{
  const C=context(),lib=window.__CIA_STANDARDS_REF__;
  const refs=C.REF_INDEX=Objectives.resources(lib,all);
  for(const name of ['zh','en'])assert.equal(new Set(Object.values(decisions).map(d=>d[name])).size,Object.keys(decisions).length);
  for(const d of Object.values(decisions)){
    assert.ok(d.zh.length>20 && d.en.length>45,d.id);
    assert.ok(d.labelEn.length>6,d.id);
    assert.doesNotMatch(d.labelEn,/\p{Script=Han}|undefined/u,d.id);
    for(const id of d.base)assert.equal(map[id].conceptEn,d.labelEn,id);
    assert.doesNotMatch(d.en,/\p{Script=Han}/u);
    for(const k of d.more)assert.ok(refs.labels[k],d.id);
  }
  assert.deepEqual(map['1A1-02'].readings,['IPPF_2024']);
  assert.deepEqual(map['2A3-10'].readings,['IPPF_2024','13.3']);
  assert.deepEqual(map['1C8-06'].readings,['COBIT']);
  assert.ok(map['3B3-B4'].readings.includes('9.5'));
  assert.ok(map['3C2-06'].readings.includes('Domain III'));
  assert.ok(map['3C2-C4'].readings.includes('Domain III'));
  assert.ok(map['1D1-04'].readings.includes('ACFE_FRAUD'));
  assert.ok(refs.byRef['Domain III'].includes('3C2-06'));
  assert.ok(!refs.byRef['Domain III'].includes('3C2-C4'));
  for(const [key,ids] of Object.entries(lib.additionalReadings)){
    assert.ok(Object.hasOwn(refs.labels,key),key);
    assert.equal(ids.length,new Set(ids).size,key);
    for(const id of ids){
      assert.ok(map[id]?.readings.includes(key),id+' '+key);
      assert.equal(refs.byRef[key].includes(id),!map[id].form,id);
    }
  }
  for(const [key,ids] of Object.entries(refs.byRef)){
    assert.ok(ids.every(id=>!map[id].form),key);
    assert.doesNotMatch(Objectives.refTitle(refs,key,'en'),/\p{Script=Han}/u,key);
  }
  assert.deepEqual(map['1A4-B2'].readings,['13.3','GLOSSARY']);
  assert.ok(map['1A7-C2'].readings.includes('7.1'));
  assert.ok(map['1A8-C4'].readings.includes('THREE_LINES'));
  const fake={id:'amount',stemZh:'库存 7.1 万元',stemEn:'Price 13.6',explanationZh:'成本 9.4'};
  Objectives.resources(lib,[fake]);
  assert.deepEqual(fake.readings,[]);
  for(const key of Object.keys(lib.standards)) {
    assert.ok(refs.byRef[key].length>=5,key);
    assert.ok(refs.byRef[key].every(id=>!map[id].form&&map[id].readings.includes(key)));
    const pool=Objectives.related(C,key);
    assert.equal(pool.length,Math.min(7,refs.byRef[key].length));
    assert.equal(new Set(pool).size,pool.length);
    C.state.exposed[pool[0]]=1;
    assert.notEqual(Objectives.related(C,key)[0],pool[0]);
    C.state.exposed={};
  }
  assert.deepEqual(Objectives.related(C,'__proto__'),[]);
});

const Seven=require('../adaptive.js'),P=require('../progress.js');
function observe(C,id,day,run,{ok=true,uncertain=false,shared=false,known=false}={}){
  const q=C.Q_MAP[id],s=C.state.qStats[id]||={attempts:0,correct:0},at=Date.parse(day+'T12:00:00')+s.attempts;
  const fresh=!known&&!s.attempts&&!C.state.exposed[id],ans=ok?q.answer:(q.answer+1)%4;
  P.record(C.state,q,ans,{at,session:run,uncertain,fresh,shared,date:day,spent:42});
  if(fresh)Object.assign(s,{firstAt:at,firstCorrect:ok,firstUnsure:uncertain});
  if(!ok||uncertain)s.gapAt=at;
  Object.assign(s,{attempts:s.attempts+1,correct:s.correct+Number(ok),uncertain,lastAt:at,lastCorrect:ok,lastAns:ans});
  C.state.exposed[id]||=at;
}

test('First seven mix parts 3/2/2, alternate without repeats and rebalance nearer an exam',()=>{
  const C=context();
  C.state.plan={routes:{}};
  const date='2027-01-01';
  const m=Seven.analyze(C,date);
  assert.deepEqual(Seven.split(C,m),{1:3,2:2,3:2});
  const run=Seven.session(C,m);
  assert.equal(new Set(run).size,7);
  assert.ok(run.every((id,i)=>!map[id].form&&(!i||id[0]!==run[i-1][0])));
  for(const id of run)observe(C,id,date,'D0first');
  const next=Seven.session(C,Seven.analyze(C,date));
  assert.equal(new Set([...run,...next].map(id=>map[id].decisionId)).size,14);
  C.state.plan.routes[2]={exam:'2027-01-04'};
  assert.ok(Seven.split(C,m)[2]>2);
  C.state.plan.routes[3]={done:true};
  assert.ok(!Seven.split(C,m)[3]);
  C.state.plan.routes[1]={exam:'2026-12-31'};
  assert.deepEqual(Seven.split(C,m),{2:7});
  assert.ok(Seven.session(C,m).every(id=>map[id].part===2&&!map[id].form));
  assert.ok(Seven.session(C,m,3).every(id=>map[id].part===3&&!map[id].form));
});

test('A mistake, a same-day correction, spaced recall and an independent transfer are different events',()=>{
  const C=context(),[a,b,c,d,e,f]=decisions['1A2.1'].base;
  observe(C,a,'2027-01-01','D01',{ok:false});
  observe(C,b,'2027-01-01','D02');
  observe(C,a,'2027-01-01','D03');
  let m=Seven.analyze(C,'2027-01-02');
  assert.equal(m.checks.length,0);
  assert.deepEqual(m.waiting.map(x=>x.id),[a]);
  const transfer=Seven.transfer(C,m);
  assert.equal(transfer.length,1);
  assert.equal(map[transfer[0]].decisionId,map[a].decisionId);
  assert.ok(![a,b].includes(transfer[0])&&!map[transfer[0]].form);
  observe(C,c,'2027-01-02','D01');
  observe(C,d,'2027-01-02','D04',{shared:true});
  observe(C,e,'2027-01-03','D05',{known:true});
  observe(C,a,'2027-01-04','D06');
  m=Seven.analyze(C,'2027-01-04');
  assert.equal(m.checks.length,0);
  assert.equal(m.parts[1].retained,1);
  assert.equal(m.parts[1].stable,0);
  observe(C,f,'2027-01-05','D07',{uncertain:true});
  m=Seven.analyze(C,'2027-01-06');
  assert.equal(m.checks.length,1);
  assert.equal(m.checks[0].ok,false);
  assert.equal(m.waiting[0].id,f);
  const [newCase]=Seven.transfer(C,m);
  observe(C,newCase,'2027-01-06','D08');
  const verified=Seven.analyze(C,'2027-01-07');
  assert.deepEqual(verified.checks.map(x=>x.ok),[false,true]);
  assert.equal(verified.parts[1].verified,1);
  assert.equal(verified.waiting.length,0);
  assert.equal(Seven.analyze(C,'2027-02-06').parts[0].checks,0);
});

test('A 16-week run with errors can reach every topic, sub-item and decision without using a paper',()=>{
  const C=context();
  let seed=48271;
  const random=()=>((seed=(seed*48271)%2147483647)/2147483647);
  C.shuffle=l=>{
    const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  };
  for(let i=0;i<96;i++){
    const date=P.addDay('2027-01-01',i+Math.floor(i/6)),m=Seven.analyze(C,date),run=Seven.session(C,m);
    assert.equal(run.length,7);
    assert.equal(new Set(run.map(id=>map[id].decisionId)).size,7);
    for(const id of run){
      assert.ok(!map[id].form);
      observe(C,id,date,'D0'+i,{ok:random()>=.30});
    }
  }
  const end=Seven.analyze(C,'2027-04-24');
  assert.equal(end.parts[0].topics,62);
  assert.equal(end.parts[0].objectives,227);
  assert.equal(end.parts[0].decisions,Object.keys(decisions).length);
  assert.ok(end.parts[0].delayed>80);
  assert.ok(end.checks.length>15);
  for(const p of parts)for(const mode of ['A','B','C','T'])assert.equal(Exam.paper(C,p.part,mode).fresh.length,Exam.paperSize(p,mode));
  for(const q of all)C.state.exposed[q.id]=1;
  const known=Seven.session(C,Seven.analyze(C,'2027-05-01'));
  assert.equal(new Set(known).size,7);
  assert.ok(known.every(id=>!map[id].form));
});

const Calendar=require('../calendar.js');
function calendarC(){
  const C=context(),today='2027-02-01';
  C.todayStr=()=>today;
  Object.assign(C.state,{plan:{startDate:today,examDate:P.addDay(today,84),scope:'all'},settings:{dailyGoalQ:15},meta:{},
    activity:{},mockHistory:[]});
  C.touchPlan=()=>C.state.meta.planAt=1;
  C.touchSettings=()=>{};
  C.saveState=()=>{};
  return C;
}
test('Combined study calendar books distinct fresh forms with debriefs, non-study days and separate dates',()=>{
  const C=calendarC(),m=Seven.analyze(C);
  const b=Calendar.build(C,m);
  assert.equal(b.remaining,112);
  assert.equal(b.pace.minutes,13);
  assert.equal(b.now.goal,14);
  assert.equal(b.dates.length,96);
  assert.equal(b.days.filter(x=>x.type==='practice').length,84);
  assert.equal(b.slots.length,6);
  assert.equal(b.needed,topics.reduce((total,t)=>total+Math.max(Exam.foundationTarget,t.objectiveIds.length),0));
  assert.equal(b.tight,undefined);
  assert.equal(Calendar.weeks(b).length,16);
  Calendar.set(C,1,{exam:'2027-02-24'},false);
  Calendar.set(C,2,{exam:'2027-04-05'},false);
  Calendar.set(C,3,{exam:'2027-04-29'},false);
  Calendar.set(C,0,{days:[1,3,5,6],minutes:13});
  const a=Calendar.build(C,m);
  assert.equal(a.slots.length,6);
  assert.equal(a.pace.goal,7);
  for(const d of a.dates)assert.ok(!a.blocked.has(d)&&[1,3,5,6].includes(Calendar.weekday(d)));
  for(const t of a.slots){
    assert.ok(t.d<t.next&&t.next<t.end);
    assert.equal(a.task(t.next).type,'report');
    assert.equal(a.task(t.next).part,t.part);
    assert.equal(a.task(t.end).type,'exam');
    for(const u of a.slots)if(t!==u)assert.ok(Math.abs(Calendar.span(t.d,u.d))>=(u.part===t.part?5:2));
  }
  assert.deepEqual(a.slots.map(v=>v.part+v.mode).sort(),['1A','1B','2A','2B','3A','3B']);
  Calendar.set(C,2,{done:true},false);
  assert.equal(Calendar.build(C,m).slots.filter(v=>v.part===2).length,0);
  assert.deepEqual(Object.keys(Seven.split(C,m)),['1','3']);
});
test('The default plan covers the syllabus on practice days while leaving paper and debrief days free',()=>{
  const C=calendarC(),plan=Calendar.build(C,Seven.analyze(C));
  let seed=1637,round=0;
  const random=()=>((seed=(seed*48271)%2147483647)/2147483647);
  C.shuffle=values=>{
    const a=values.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  };
  for(const day of plan.days.filter(x=>x.type==='practice')){
    const previous=[],seen=new Set();
    for(let left=day.goal;left>0;left-=Seven.SIZE){
      const n=Math.min(left,Seven.SIZE),m=Seven.analyze(C,day.d);
      const run=Seven.session(C,m,0,n,previous);
      assert.equal(run.length,n);
      for(const id of run){
        assert.ok(!map[id].form&&!seen.has(map[id].decisionId),day.d+' '+id);
        seen.add(map[id].decisionId);
        const x=random();
        observe(C,id,day.d,'D0calendar'+round,{ok:x>=.24,uncertain:x>=.24&&x<.34});
      }
      previous.push(...run);
      round++;
    }
  }
  const m=Seven.analyze(C,plan.end);
  for(const day of plan.days)if(day.type!=='practice')assert.equal(m.activeDays[day.d],undefined);
  for(const p of parts){
    const counts=m.parts[p.part];
    assert.equal(counts.objectives,p.topicIds.reduce((n,id)=>n+C.TOPIC_MAP[id].objectiveIds.length,0));
    assert.equal(counts.decisions,p.topicIds.reduce((n,id)=>n+C.TOPIC_MAP[id].decisionIds.length,0));
    assert.ok(counts.delayed>40,JSON.stringify(counts));
    assert.deepEqual(Calendar.evidence(C,p).unseen,['A','B','C']);
  }
  assert.ok(m.checks.length>40);
  assert.equal(new Set(m.checks.map(t=>t.id)).size,m.checks.length);
});

test('Calendar flags overloaded deadlines and exhausted new forms without booking repeats',()=>{
  const C=calendarC(),m=Seven.analyze(C);
  for(const id of ['A','B','C'].map(f=>C.QUESTIONS.find(q=>q.form===f&&q.part===2).id))C.state.exposed[id]=1;
  Calendar.set(C,1,{exam:'2027-02-03'},false);
  Calendar.set(C,2,{exam:'2027-03-08'},false);
  const a=Calendar.build(C,m);
  assert.equal(a.tight.part,1);
  assert.ok(a.tight.need>a.tight.cap);
  assert.ok(a.shortfall>=1);
  assert.equal(a.missing.find(s=>s.part===2&&s.why==='stock').n,2);
  assert.ok(a.slots.every(v=>v.part===3));
  Calendar.set(C,2,{days:[1,5],minutes:10});
  const b=Calendar.build(C,m);
  assert.equal(b.now.goal,5);
  assert.ok(b.week.some(x=>x.type==='exam'));
  assert.equal(C.state.plan.scope,'2');
  Calendar.set(C,0,{});
  assert.deepEqual(C.state.plan.routes[2].days,[1,5]);
});
test('Retain v1 schedule on scope changes, use timed evidence, reserve actual debrief days',()=>{
  const C=calendarC();
  Object.assign(C.state.plan,{scope:'1',daysPerWeek:3,examDate:'2027-03-15'});
  C.state.settings.dailyGoalQ=20;
  C.state.meta.planAt=1;
  const m=Seven.analyze(C);
  assert.equal(Calendar.build(C,m).now.goal,20);
  Calendar.set(C,0,{});
  assert.equal(C.state.plan.routes[1].exam,'2027-03-15');
  assert.equal(C.state.plan.routes[1].goal,20);
  const timed={date:'2027-01-30',mode:'A',part:1,total:125,id:'M1',detail:{answers:Array(40).fill(2),spent:Array(40).fill(59)}};
  C.state.mockHistory.push(timed);
  const a=Calendar.build(C,m);
  assert.equal(a.pace.pace,59);
  assert.equal(a.now.type,'report');
  assert.equal(a.now.id,'M1');
  assert.ok(a.slots.filter(v=>v.part===1).every(t=>t.mode!=='A'));
  assert.equal(Calendar.build(C,Seven.analyze(C,'2027-02-02')).now.type,'practice');
});

test('An immediate drill keeps a new case for the next day, including a single remaining variant',()=>{
  const C=context(),[q,b,c,...other]=decisions['1A2.1'].base;
  const day='2027-01-04';
  observe(C,q,day,'D0-Sun',{ok:false});
  for(const id of other)observe(C,id,day,'P-Sun');
  const model=Seven.analyze(C,day);
  const reserved=Seven.reserve(C,model,[b]);
  assert.deepEqual([...reserved.values()],[c]);
  assert.ok(!map[c].form);
  assert.equal(Seven.reserve(C,model,[b,c]).size,0);
  const sameDay=Objectives.remedy(C,[map[q]],7,[b,...reserved.values()]);
  assert.ok(!sameDay.includes(c)&&!sameDay.includes(q));
  assert.ok(sameDay.every(id=>!map[id].form));
  const next=Seven.analyze(C,'2027-01-05');
  assert.equal(Seven.reserve(C,next).size,0);
  assert.deepEqual(Seven.transfer(C,next,1,7,[b]),[c]);
});

test('English option explanations remain distinct, complete and aligned with their choices',()=>{
  assert.deepEqual(Object.keys(window.CIA_REASON_EN).sort(),Object.keys(map).sort());
  for(const [id,items] of Object.entries(window.CIA_REASON_EN)){
    assert.ok(map[id]);
    assert.equal(items.length,4,id);
    assert.equal(new Set(items.map(normalize)).size,4,id);
    for(const text of items){
      assert.equal(text.trim(),text,id);
      assert.ok(text.length>=17,id);
      assert.match(text,/[.?!]$/,id);
      assert.doesNotMatch(text,/\p{Script=Han}|\b(?:option|choice|answer) [A-D]\b/u,id);
    }
  }
  for(const [id,key] of Object.entries({
    '1B3-LT02':/CAE.*board/, '1B5-Sb2':/renewal/, '1C5-B2':/opportunity.*delays/,
    '1D4-C1':/hotel.*invoice/, '2B2-Sc1':/timestamp.*order/, '2B7-C4':/reproducible/,
    '2C2-06':/confidentiality/, '3B1-B1':/cross-brand/, '3B3-B4':/Standard 9.5/,
    '3D2-05':/which requirement was missed/,'3D5-LT03':/4%.*12,000/,
    '3D7-LT03':/27 verified.*40 due/,'3D8-03':/inaction.*acceptance/
  })){
    const q=map[id];
    for(const order of orders){
      const item=Exam.display(q,order);
      assert.match(item.whyWrongEn[item.answer],key,id);
    }
  }
});

test('Every task and item links to its own start page across all nine IIA syllabus PDFs',()=>{
  const perPage=[
    {en:[17,26,20,18,21,22],hk:[11,14,14,10,13,12,11,14,13,12],cn:[25,18,20,18,21,22]},
    {en:[13,14,18,15,17],hk:[9,7,11,11,9,10,11,9],cn:[16,11,18,15,17]},
    {en:[18,18,18,17,17],hk:[13,10,9,12,11,9,10,11,3],cn:[18,22,20,21,7]}
  ];
  let n=0;
  for(const part of [1,2,3]){
    const ids=topics.filter(t=>t.part===part).flatMap(t=>[t.id,...t.objectiveIds]);
    for(const [code,counts] of Object.entries(perPage[part-1])){
      const pages=counts.flatMap((count,i)=>Array(count).fill(i+1));
      assert.equal(ids.length,pages.length);
      for(const [i,id] of ids.entries()){
        const links=Objectives.syllabusPages(id);
        assert.equal(links.length,3,id);
        const {href,page}=links.find(link=>link.edition===code);
        assert.equal(page,pages[i],id+' '+code);
        const url=new URL(href),suffix={en:'',hk:'-cht',cn:'-chs'}[code];
        assert.equal(url.origin,'https://www.theiia.org');
        assert.ok(url.pathname.endsWith('/cia-part-'+part+'-syllabus'+suffix+'.pdf'));
        assert.equal(url.hash,'#page='+page);
        n++;
      }
    }
  }
  assert.equal(n,867);
  assert.equal(Objectives.syllabusLinks('1A1"','en'),'');
});

test('Review-only worked examples cover the applied methods and route to independent numerical drills',()=>{
  const methods=require('../content/methods.js'),lab=require('../guide.js');
  Objectives.resources(window.__CIA_STANDARDS_REF__,all);
  const kinds=new Set();
  assert.equal(methods.cases.length,40);
  for(const c of methods.cases){
    for(const id of c.targets)assert.ok(Object.hasOwn(map,id)||Object.hasOwn(decisions,id),id);
    for(const [zh,en] of [c.title,c.rule,c.example]){
      assert.match(zh,/\p{Script=Han}/u);
      assert.doesNotMatch(en,/undefined|\p{Script=Han}/u);
      assert.match(en,/[a-zA-Z]+/);
    }
    for(const key of c.drills){
      assert.ok(lab.exercise(key),key);
      kinds.add(key);
    }
  }
  assert.equal(kinds.size,lab.exercises.length);
  assert.equal(all.filter(q=>methods.get(q)).length,308);
  for(const q of all){
    assert.ok(q.readings.length||decisions[q.decisionId].more.length||methods.get(q),q.id);
  }
  assert.deepEqual(methods.get(map['2A3-LC10']).drills,['estimate']);
  assert.deepEqual(methods.get(map['2A4-A5']).drills,[]);
  assert.deepEqual(methods.get(map['2B5-C4']).drills,['leverage','interest']);
});

test('Numerical drills give a targeted hint only when a distinct plausible error matches',()=>{
  const lab=require('../guide.js');
  const upper=[128/180*100,9,77500*365/600000,30000*360/340000,56/42,22*100/1080,
    2700,860,(38*12000-8*1200)*11/120,22,1049,712,32,170000*0.40*0.2,188000,820000/440000,
    208000,65/90*100,64/38,12900,26,24/110*100,69000,171000/7,
    720*54+180*27,4,72,8/60*100,58/8,220000*0.4*0.7,64/61,16,380000*0.17-3600,
    14*320,30000/350000*365,62*100/104,43200,288,68*100/88,90000,90*16,25*100/135];
  assert.equal(upper.length,lab.exercises.length);
  for(const [i,row] of lab.exercises.entries()){
    const key=row[4];
    assert.strictEqual(lab.exercise(key),row,key);
    assert.equal(lab.make(i,()=>.99999).answer,Number(upper[i].toFixed(2)),key);
    let checked=0;
    for(let j=0;j<60;j++){
      let seed=(i+17)*129+j;
      const q=lab.make(i,()=>((seed=seed*16807%2147483647)/2147483647));
      assert.equal(lab.diagnose('',q),null);
      assert.equal(lab.diagnose(String(q.answer),q),null);
      assert.equal(lab.diagnose('9876543210',q),null);
      assert.match(q.tip,/\p{Script=Han}/u,key);
      assert.doesNotMatch(q.tipEn,/\p{Script=Han}|undefined/iu,key);
      assert.match(q.tipEn,/[a-z]{4}/i,key);
      for(const [n,why] of q.traps){
        assert.equal(lab.matches(String(n),q),false,key);
        assert.deepEqual(lab.diagnose(String(n),q),why,key);
        assert.match(why[0],/\p{Script=Han}/u);
        assert.match(why[1],/[a-z]{4}/i);
        checked++;
      }
    }
    assert.ok(checked,key);
  }
});
