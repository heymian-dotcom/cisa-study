// Shows where the page would attach each Japanese term, so that an editor can
// see whether the Chinese word has the same sense there.
// Usage, after a build: node ja-context.cjs <topic ids> [--all]
const path=require('path'),root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const f of ['lessons','bank-1','bank-2','bank-3','bank-4','bank-5','ja'])require(root+'/content/'+f+'.js');
const J=require(root+'/japanese.js'),Q=globalThis.__CISA_DATA__.questions;
for(const id of process.argv.slice(2).filter(a=>/^\d[AB]/.test(a))){
  const hits=new Map();
  for(const q of Q.filter(q=>q.topicId===id)){
    const text=[q.stemZh,...q.options.map(o=>o.zh),q.explanationZh,...q.whyWrongZh].join('\n');
    for(const t of J.match(text,id,99)){const n=J.names(t).filter(x=>text.includes(x)).sort((a,b)=>b.length-a.length)[0],i=text.indexOf(n);
      const k=t.topic+' '+t.zh+' = '+t.ja;(hits.get(k)||hits.set(k,[]).get(k)).push(text.slice(Math.max(0,i-14),i+n.length+12).replace(/\n/g,' / '));}
  }
  console.log('\n## '+id);
  for(const [k,v] of [...hits].sort((a,b)=>b[1].length-a[1].length))console.log(k+' ['+v.length+'] '+v.slice(0,process.argv.includes('--all')?99:3).join(' ¦ '));
}
