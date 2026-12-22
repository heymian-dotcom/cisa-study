// Blind review. "make" writes the questions without keys, options shuffled.
// "score <answers.json>" compares a reviewer's choices with the keys.
const fs=require('fs'),path=require('path'),dir=__dirname,out=path.join(dir,'review');
// The order must not follow any pattern across neighbouring questions.
const hash=s=>require('crypto').createHash('sha256').update('cisa-blind-2|'+s).digest('hex');
const S=JSON.parse(fs.readFileSync(path.join(dir,'syllabus.json'))),topics=S.modules.flatMap(m=>m.topics.map(t=>t[0]));
const order=k=>[0,1,2,3].map(i=>[hash(k+'#'+i),i]).sort((a,b)=>a[0]<b[0]?-1:1).map(x=>x[1]);
function all(){
  const rows=[];
  for(const t of topics)for(const kind of (process.env.KINDS||'daily,exam').split(',')){
    const f=path.join(dir,kind,t+'.json');
    if(fs.existsSync(f))JSON.parse(fs.readFileSync(f)).forEach((q,i)=>{if(!q.f||!process.env.FORMS||process.env.FORMS.includes(q.f))rows.push({key:kind+'/'+t+'#'+(i+1),t,q});});
  }
  return rows;
}
const cmd=process.argv[2];
if(cmd==='make'){
  const n=+process.argv[3]||9,rows=all(),size=Math.ceil(rows.length/n);
  // Other notes for editors live in the same folder and stay.
  fs.mkdirSync(out,{recursive:true});for(const f of fs.readdirSync(out))if(/^blind-\d+\.json$/.test(f))fs.unlinkSync(path.join(out,f));
  // Keep a topic together, so that a reviewer also sees overlaps.
  const groups=Array.from({length:n},()=>[]);let g=0;
  for(const t of topics){
    const list=rows.filter(r=>r.t===t);
    if(groups[g].length&&groups[g].length+list.length/2>size&&g<n-1)g++;
    groups[g].push(...list);
  }
  groups.forEach((list,i)=>fs.writeFileSync(path.join(out,'blind-'+(i+1)+'.json'),'[\n'+list.map(({key,q})=>JSON.stringify({key,form:q.f||'daily',zh:q.zh,en:q.en,
    options:Object.fromEntries(order(key).map((k,j)=>['ABCD'[j],q.opts[k].slice(0,2)]))})).join(',\n')+'\n]'));
  console.log(groups.map((l,i)=>(i+1)+': '+l.length+' '+[...new Set(l.map(r=>r.t))].join(' ')).join('\n'));
}else if(cmd==='score'){
  const map=Object.fromEntries(all().map(r=>[r.key,r]));let n=0,bad=0;
  for(const a of JSON.parse(fs.readFileSync(process.argv[3]))){
    const r=map[a.key];if(!r){console.log('unknown',a.key);continue;}
    n++;const pick=order(a.key)['ABCD'.indexOf(a.choice)];
    if(pick!==0){bad++;console.log(a.key,'chose',a.choice,'=',r.q.opts[pick]?.[0],'| key =',r.q.opts[0][0]);}
  }
  console.log(n+' answered, '+bad+' differ');
}
module.exports={all,order};
