'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
global.window={};
require('../content/standards.js');
const db=window.__CIA_STANDARDS_REF__;

test('All 52 bilingual study notes point to the correct start of each official PDF edition',()=>{
  const links=db.meta.officialLinks.filter(link=>link.edition);
  assert.deepEqual(links.map(link=>link.edition).sort(), ['cn','en','hk']);
  for(const {url} of links) {
    assert.match(url,/^https:\/\/www\.theiia\.org\/.+\.pdf$/);
  }
  // Verified against the heading followed by Requirements in each edition.
  // Versions have different page breaks even for English vs Traditional Chinese.
  const starts={
    en:[17,18,19,20,22,24,26,28,29,31,33,34,35,39,42,44,46,50,52,54,55,57,61,63,65,66,69,72,73,76,77,79,80,83,84,86,88,90,93,95,98,100,101,103,104,106,107,109,110,111,113,114],
    hk:[17,18,19,20,22,24,26,28,29,31,33,34,35,39,42,44,46,50,52,54,55,57,61,63,65,66,69,72,73,76,77,79,80,83,84,86,88,90,93,95,98,100,101,103,105,106,108,110,111,112,114,115],
    cn:[15,16,17,19,20,22,24,25,27,28,29,31,32,36,38,40,42,45,47,49,50,51,55,57,59,60,62,65,66,68,69,70,71,74,75,77,79,80,83,84,87,88,89,90,92,93,95,96,97,98,100,101],
  };
  const sorted=Object.values(db.standards).sort((a,b)=>Number(a.id)-Number(b.id));
  for(const entry of sorted){
    assert.match(entry.examNote,/\p{Script=Han}/u,entry.id);
    assert.match(entry.examNoteEn,/[A-Za-z]{3}/,entry.id);
    assert.doesNotMatch(entry.examNoteEn,/\p{Script=Han}/u,entry.id);
    assert.equal(entry.sourcePages.en,entry.page);
  }
  for(const code of Object.keys(starts)){
    assert.deepEqual(sorted.map(s=>s.sourcePages[code]),starts[code]);
  }
});
test('Framework notes retain cyber application, glossary and review distinctions',()=>{
  const f=db.frameworks;
  assert.equal(Object.keys(f).length,9);
  assert.equal(f.COBIT.url,'https://www.isaca.org/resources/cobit');
  for(const fw of Object.values(f)){
    for(const group of fw.sections){
      assert.ok(group.headingZh && group.headingEn);
      for(const item of group.items) assert.ok(item.en && item.zh);
    }
  }
  assert.match(JSON.stringify(f.IPPF_2024),/Cybersecurity/);
  assert.match(JSON.stringify(f.GLOSSARY),/misappropriation of assets or information/);
  assert.match(db.standards['13.4'].reqZh.join(''),/董事会.*高管/);
  assert.match(db.standards['12.1'].reqZh.join(''),/范围或运作/);
  assert.match(db.standards['15.1'].reqEn.join(''),/findings and conclusions/);
});

require('../content/lessons.js');
require('../content/flashcards.js');
test('Each topic has an applied bilingual example, coherent tables and bilingual takeaways',()=>{
  const lessons=Object.values(window.__CIA_DATA__.lessons);
  assert.equal(lessons.length,62);
  for(const k of ['mnemonic','mnemonicEn']) assert.equal(new Set(lessons.map(t=>t[k])).size,62);
  for(const t of lessons) {
    assert.match(t.mnemonic,/\p{Script=Han}/u);
    assert.match(t.mnemonicEn,/\w{4}/);
    assert.ok(t.keyPoints.length);
    for(const p of t.keyPoints) {
      assert.ok(p.zh.trim()&&p.en.trim());
    }
    let columns;
    for (const line of t.content.split('\n')){
      if (!line.startsWith('|')) { columns=0; continue; }
      const n=line.split('|').length;
      assert.equal(n,columns||n,line);
      columns=n;
    }
  }
  const d=window.__CIA_DATA__;
  assert.match(d.lessons['1D1'].content,/不当或非法/);
  assert.match(d.lessons['2A2'].keyPoints[3].en,/board and\/or senior management/);
  assert.match(d.lessons['3C2'].content,/12.1/);
  assert.match(d.flashcards.find(r=>r.id==='1D1-F01').backEn,/assets or information/);
  assert.equal(d.flashcards.length,460);
  for (const row of d.flashcards){
    for (const k of ['frontEn','backEn','frontZh','backZh'])assert.ok(row[k]?.trim(),row.id);
  }
});

require('../reader.js');
test('All 62 lessons keep paragraph marks, table cells, tips and examples paired across editions',()=>{
  const {lessons,syllabus}=window.__CIA_DATA__;
  const {marker}=window.StudyReader;
  const ids=syllabus.parts.flatMap(p=>p.sections.flatMap(s=>s.topics.map(t=>t.id)));
  assert.equal(ids.length,62);
  assert.deepEqual(Object.keys(lessons).sort(),ids.sort());
  const separator=/^\|(?:---\|)+$/;
  for(const [id,t] of Object.entries(lessons)){
    const zh=t.content.split('\n'), en=t.contentEn.split('\n');
    assert.equal(zh.length,en.length,id);
    assert.match(zh[0],/^### [^#]/,id);
    assert.ok(zh.filter(l=>l.startsWith('### ')).length>=2,id);
    assert.ok(t.examTips.length>=3,id);
    assert.equal(t.examTips.length,t.examTipsEn.length,id);
    for(const v of [t.mnemonicEn,...en,...t.examTipsEn,...t.keyPoints.map(k=>k.en)]){
      assert.doesNotMatch(v,/\p{Script=Han}|undefined|�|\*\*\*/u,id+' '+v);
    }
    for(const v of [...t.examTipsEn,...t.keyPoints.map(k=>k.en)]){
      assert.match(v,/[a-zA-Z]{3}/,id);
    }
    for(const v of [...t.examTips,...t.keyPoints.map(k=>k.zh)]){
      assert.match(v,/\p{Script=Han}/u,id);
    }
    let n=0;
    for(let i=0;i<zh.length;i++){
      const where=id+' line '+(i+1);
      assert.equal(marker(zh[i]),marker(en[i]),where);
      assert.equal(!zh[i].trim(),!en[i].trim(),where);
      assert.equal(zh[i].startsWith('|'),en[i].startsWith('|'),where);
      if(zh[i].startsWith('|')){
        if(!n){
          assert.match(zh[i+1],separator,where);
          assert.ok(zh[i+2]?.startsWith('|'),where);
          n=zh[i].split('|').length-2;
          assert.ok(n>=2,where);
        }
        if(separator.test(zh[i]))assert.equal(zh[i],en[i],where);
      }else n=0;
      for(const s of [zh[i],en[i]]){
        if(!s)continue;
        const cells=n?s.slice(1,-1).split('|'):[s.slice(marker(s).length)];
        assert.equal(cells.length,n||1,where);
        for (const c of cells) {
          assert.ok(c.trim(),where);
          assert.equal((c.match(/\*\*/g)||[]).length%2,0,where);
        }
      }
    }
    const rendered=window.StudyReader.article({inlineMd:s=>s},t,'bilingual');
    assert.doesNotMatch(rendered.body,/undefined/,id);
    assert.equal(rendered.links.length,zh.filter(s=>s.startsWith('### ')).length,id);
  }
  const {body}=window.StudyReader.article({inlineMd:s=>s},lessons['1D1'],'bilingual');
  assert.equal(body.split('89%').length,2,'Identical numeric cells read just once.');
});
