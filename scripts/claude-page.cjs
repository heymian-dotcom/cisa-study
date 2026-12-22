'use strict';
// Prepares the copy that runs as a private page on claude.ai. That host
// refuses service workers and serves each version whole, so the offline
// worker, the manifest and the integrity tags stay out. Output: dist-claude/
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist-claude');
fs.rmSync(out,{recursive:true,force:true});
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
html=html.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)="\.\/[^"?]+)(?:\?v=[a-f0-9]+)?"(?: integrity="[^"]*")?/g,'$1"')
  .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/,'').replace(/<link rel="manifest"[^>]*>\n/,'').replace(/<link rel="apple-touch-icon"[^>]*>\n/,'').replace(/<link rel="icon"[^>]*>\n/,'')
  .replace(/<title>[^<]*<\/title>/,m=>m+'\n<meta name="claude:search" content="CISA 考试备考工具，中英对照。包含 60 节精讲、每组 7 题的练习、五套 150 题限时模拟卷、错题间隔复习、学习路线和计划。Bilingual CISA exam study app with lessons, a question bank, timed mock exams, spaced review and a study plan.">');
const files=['index.html'];
for(const m of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="\.\/([^"?]+)"/g))files.push(m[1]);
for(const f of files.slice(1)){
  fs.mkdirSync(path.dirname(path.join(out,f)),{recursive:true});
  fs.copyFileSync(path.join(root,f),path.join(out,f));
}
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'index.html'),html);
const bytes=files.reduce((n,f)=>n+fs.statSync(path.join(out,f)).size,0);
console.log(files.length+' files, '+(bytes/1048576).toFixed(1)+' MB in dist-claude');
