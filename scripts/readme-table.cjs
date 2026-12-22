'use strict';
// Writes the content table in README.md from the authoring folder.
const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..'),A=path.join(root,'authoring');
const S=JSON.parse(fs.readFileSync(path.join(A,'syllabus.json'))),read=(d,t)=>JSON.parse(fs.readFileSync(path.join(A,d,t+'.json')));
const sum={t:0,p:0,d:0,e:0},rows=S.domains.map(d=>{
  const topics=S.modules.filter(m=>m.id[0]===String(d.id)).flatMap(m=>m.topics.map(t=>t[0]));
  const p=topics.reduce((n,t)=>n+read('daily',t).length+read('extra',t).length+read('plus',t).length,0);
  const ex=topics.flatMap(t=>read('exam',t)),diag=ex.filter(q=>q.f==='T').length;
  sum.t+=topics.length;sum.p+=p;sum.d+=diag;sum.e+=ex.length-diag;
  return `| ${d.id}　${d.zh} | ${d.weight}% | ${topics.length} | ${p} | ${diag} | ${(ex.length-diag)/5} |`;
});
const n=(f,k)=>fs.readdirSync(path.join(A,'ref')).filter(x=>f.test(x)).reduce((s,x)=>{const v=JSON.parse(fs.readFileSync(path.join(A,'ref',x)));return s+(Array.isArray(v)?v:v[k]||[]).length;},0);
const ja=path.join(A,'ja'),japanese=S.modules.flatMap(m=>m.topics).reduce((k,t)=>k+JSON.parse(fs.readFileSync(path.join(ja,t[0]+'.json'))).terms.length,0);
const work=JSON.parse(fs.readFileSync(path.join(ja,'_work.json'))).reduce((k,g)=>k+g.terms.length,0);
const text=['<!-- content:start -->','## 内容','',
  '| 领域 | 考试比例 | 精讲 | 日常练习 | 诊断 | 每套整卷 |','| --- | ---: | ---: | ---: | ---: | ---: |',...rows,
  `| 合计 | 100% | ${sum.t} | ${sum.p} | ${sum.d} | ${sum.e/5} |`,'',
  `共 ${(sum.p+sum.d+sum.e).toLocaleString('en-US')} 道原创四选一题，全部中英对照，每个选项都有解析。整卷 A 至 E 各 150 题、240 分钟，做之前不会在练习中出现。`,
  '另有准则与框架资料库、情境对照、例题、计算练习、新技术专题和两岸三地译名。界面可在双语、中文和英文之间切换，中文可选简体或繁体。',
  `为在日本企业工作的使用者附上日文对照：${japanese} 个考点术语和 ${work} 个内控审计工作用语，都有读音。日文在精讲和答题后的解析中显示，可在语言设置关闭。`,
  '<!-- content:end -->'].join('\n');
const f=path.join(root,'README.md'),s=fs.readFileSync(f,'utf8');
fs.writeFileSync(f,s.includes('@@TABLE@@')?s.replace('@@TABLE@@',text):s.replace(/<!-- content:start -->[\s\S]*<!-- content:end -->/,text));
console.log(text);
