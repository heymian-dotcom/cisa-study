'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const {legacy,read,records,compare}=require('../scripts/compare-content.cjs');
const root=path.resolve(__dirname,'..');
const base=records(legacy(execFileSync('git',['show','73bc7476992f54998fb3d7b1918bfdabadf352b8:index.html'],{
  cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,
})));
const ours=records(read(root));
test('Both v6 HTML and split files compare by stable keys without executing incoming code',()=>{
  assert.equal(base.size,1270);
  assert.equal(compare(base,ours,base).items.length,0);
  assert.equal(compare(base,ours,ours).items.length,0);
  assert.throws(()=>legacy('<script>throw Error("test")</script>'),/Expected v6/);
});
test('Incoming changes, collisions, added cards, deletions and risky rekeys are distinct',()=>{
  const old=new Map(base),other=new Map(base);
  const key='questions/1A1-01';
  old.set(key,{...old.get(key),stemZh:'A'});
  other.set(key,{...other.get(key),stemZh:'B',answer:(other.get(key).answer+1)%4});
  other.set('flashcards/optional',{id:'optional'});
  other.delete('lessons/1A1');
  const {items}=compare(base,old,other);
  assert.deepEqual(items.map(x=>[x.key,x.status,x.flags]),[
    ['flashcards/optional','incomingOnly',['absent-from-handoff']],
    ['lessons/1A1','incomingOnly',['deleted-in-incoming']],
    [key,'bothDiffer',['review-stored-answer-or-topic']],
  ]);
});
