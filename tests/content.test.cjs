'use strict';
// The built content: complete, paired in both languages and correctly linked.
const test=require('node:test'),assert=require('node:assert/strict');
const {data,PARTS,EXAM,SECTION_MAP,TOPIC_MAP,TOPICS,Q_MAP,QUESTIONS,OBJECTIVES,DECISIONS,path,library}=require('./learner.cjs');
const Guide=require('../guide.js'),Methods=require('../methods.js');
const han=/[\u3400-\u9fff]/;

test('The outline has five domains, ten modules and sixty topics at the official weights',()=>{
  assert.deepEqual(PARTS.map(p=>p.weight),[18,18,12,26,26]);
  assert.deepEqual(PARTS.map(p=>p.topicIds.length),[10,11,8,16,15]);
  for(const p of PARTS)assert.equal(p.sections.reduce((n,s)=>n+s.weight,0),p.weight);
  assert.equal(data.syllabus.passingScore,450);
});

test('Lessons pair every line, table row and list item across languages',()=>{
  const shape=s=>s.match(/^(#{3,4} |> | *- | *\d+\. |\|)/)?.[0].replace(/\d+/,'1')||(s.trim()?'p':'');
  const read=(id,zh,en)=>{
    const a=zh.split('\n'),b=en.split('\n');
    assert.equal(a.length,b.length,id+' has '+a.length+' and '+b.length+' lines');
    a.forEach((s,i)=>{
      assert.equal(shape(s),shape(b[i]),id+' line '+(i+1));
      if(s.startsWith('|'))assert.equal(s.split('|').length,b[i].split('|').length,id+' table line '+(i+1));
    });
  };
  for(const t of TOPICS){
    const l=data.lessons[t.id];
    read(t.id,l.content,l.contentEn);
    assert.equal(l.examTips.length,l.examTipsEn.length);
    assert.ok(t.objectives.length>=3&&t.decisions.length>=5,t.id);
  }
  for(const [id,p] of Object.entries(path.primers))read(id,p.content,p.contentEn);
});

test('Every question has a permanent id, four distinct options and eight explanations',()=>{
  assert.equal(new Set(QUESTIONS.map(q=>q.id)).size,QUESTIONS.length);
  for(const q of QUESTIONS){
    assert.equal(q.options.length,4,q.id);
    for(const k of ['zh','en'])assert.equal(new Set(q.options.map(o=>o[k].trim())).size,4,q.id);
    assert.equal(new Set(q.whyWrongZh).size,4,q.id);assert.equal(new Set(q.whyWrongEn).size,4,q.id);
    assert.ok([0,1,2,3].includes(q.answer),q.id);
    assert.ok(han.test(q.stemZh)&&!han.test(q.stemEn),q.id);
    assert.ok(q.options.every(o=>o.zh&&o.en&&!han.test(o.en)),q.id);
    assert.equal(q.explanationZh,q.whyWrongZh[q.answer],q.id);
  }
  const n=[0,1,2,3].map(i=>QUESTIONS.filter(q=>q.answer===i).length);
  assert.ok(Math.max(...n)<QUESTIONS.length*.3,'stored places of the key '+n);
});

test('Papers are complete and sealed from practice',()=>{
  const n=f=>QUESTIONS.filter(q=>q.form===f).length;
  assert.deepEqual(['T','A','B','C','D','E'].map(n),[60,150,150,150,150,150]);
  for(const t of TOPICS)assert.ok(t.questionIds.length>=12&&t.testIds.length>=7,t.id);
  assert.ok(EXAM.questionIds.every(id=>!Q_MAP[id].form));
});

test('Length does not give the answer away',()=>{
  for(const k of ['zh','en']){
    const size=o=>k==='zh'?o.zh.length:o.en.split(/\s+/).length;
    const longest=QUESTIONS.filter(q=>q.options.every((o,i)=>i===q.answer||size(o)<size(q.options[q.answer]))).length/QUESTIONS.length;
    const shortest=QUESTIONS.filter(q=>q.options.every((o,i)=>i===q.answer||size(o)>size(q.options[q.answer]))).length/QUESTIONS.length;
    assert.ok(longest<.33&&shortest<.33,k+' longest '+longest.toFixed(2)+' shortest '+shortest.toFixed(2));
  }
});

test('Learning points and decisions all have practice',()=>{
  for(const u of Object.values(OBJECTIVES))assert.ok(u.base.length>=2,u.id);
  for(const d of Object.values(DECISIONS))assert.ok(d.base.length>=2,d.id);
});

test('References, worked examples, pairs, topics and terms point to real items',()=>{
  const keys=new Set(Object.keys(library.items));
  for(const q of QUESTIONS)for(const k of q.readings)assert.ok(keys.has(k),q.id+' '+k);
  for(const g of library.groups)for(const k of g.keys)assert.ok(library.items[k].sections.length>=2,k);
  for(const c of Methods.cases){c.targets.forEach(t=>assert.ok(DECISIONS[t]||Q_MAP[t],t));c.drills.forEach(d=>assert.ok(Guide.exercise(d),d));}
  for(const p of Guide.pairs)p.groups.forEach(g=>assert.ok(DECISIONS[g],g));
  const inPairs=new Set(Guide.pairs.flatMap(p=>p.t));
  for(const t of TOPICS)assert.ok(inPairs.has(t.id),'no paired case for '+t.id);
  for(const m of Object.keys(SECTION_MAP))assert.equal(path.modules[m].focus.length,3);
  assert.equal(Object.keys(path.primers).length,8);
});

test('Calculations vary, accept common number formats and explain likely mistakes',()=>{
  Guide.exercises.forEach((e,i)=>{
    const seen=new Set();
    for(let n=0;n<60;n++){
      const q=Guide.make(i);
      seen.add(q.stem[0]);
      assert.ok(q.answer>0&&Guide.matches(String(q.answer),q)===true,e[4]);
      for(const [v] of q.traps)assert.equal(Guide.matches(String(v),q),false,e[4]);
    }
    assert.ok(seen.size>2,e[4]);
  });
  const q=Guide.make(4);
  assert.equal(Guide.matches('abc',q),null);
});

test('Japanese names cover every topic and match the text',()=>{
  const J=require('../japanese.js');
  assert.deepEqual(TOPICS.filter(t=>!J.titles[t.id]||J.lesson(t.id).length<5).map(t=>t.id),[]);
  for(const m of Object.keys(SECTION_MAP))assert.ok(J.modules[m],m);
  const seen=new Set();
  for(const t of J.terms){
    const k=t.en.toLowerCase();assert.ok(!seen.has(k),t.en);seen.add(k);
    assert.equal(/[\u4e00-\u9fff]/.test(t.ja.replace(/（[^）]*）/g,'')),!!t.kana,t.ja);
  }
  for(const g of J.work)for(const t of g.terms){assert.equal(t.ex.length,2,t.ja);t.topics.forEach(k=>assert.ok(TOPICS.some(x=>x.id===k),k));}
  // Most questions meet at least one term, and none more than six.
  const n=QUESTIONS.map(q=>J.match([q.stemZh,...q.options.map(o=>o.zh),q.explanationZh,...q.whyWrongZh].join('\n'),q.topicId).length);
  assert.ok(Math.max(...n)<=6);
  assert.ok(n.filter(Boolean).length/n.length>.75,'covered '+(n.filter(Boolean).length/n.length).toFixed(2));
  // The longer term wins over the shorter one inside it.
  const long=J.terms.find(t=>J.terms.some(s=>s!==t&&s.topic===t.topic&&s.zh.length>1&&t.zh.length>s.zh.length&&t.zh.includes(s.zh)));
  if(long)assert.deepEqual(J.match(long.zh,long.topic).map(t=>t.zh),[long.zh]);
});
