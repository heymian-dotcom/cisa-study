// Validates authoring/ref/*.json
const fs=require('fs'),path=require('path'),dir=__dirname,ref=path.join(dir,'ref');
const S=JSON.parse(fs.readFileSync(path.join(dir,'syllabus.json')));
const topics=new Set(S.modules.flatMap(m=>m.topics.map(t=>t[0]))),mods=S.modules.map(m=>m.id);
const keys=new Set(JSON.parse(fs.readFileSync(path.join(dir,'library-groups.json'))).flatMap(g=>g.keys));
const drills=new Set('deviation projection precision recall ale safeguard cpi spi pert roi payback availability allowed series parallel mttr mtbf capacity downtime losswindow restore raid far keys'.split(' '));
let errors=0;const E=(w,m)=>{errors++;console.log('ERROR',w,m);},count={};
const groups=new Set();
for(const id of topics)try{JSON.parse(fs.readFileSync(path.join(dir,'topics',id+'.json'))).decisions.forEach((d,i)=>groups.add(id+'.'+(i+1)));}catch{}
function zh(w,s){if(typeof s!=='string'||!s.trim())return E(w,'empty Chinese');if(/"/.test(s))E(w,'ASCII quote');if(!/[\u4e00-\u9fff]/.test(s))E(w,'no Chinese: '+s.slice(0,40));
  if(/[\u4e00-\u9fff][,;:?!]|[,;:?!][\u4e00-\u9fff]/.test(s))E(w,'half-width punctuation: '+s.match(/.{0,8}([\u4e00-\u9fff][,;:?!]|[,;:?!][\u4e00-\u9fff]).{0,8}/)[0]);
  if(/[他她]/.test(s.replace(/其他|他人|他方|他们/g,'')))E(w,'gendered pronoun');}
function en(w,s){if(typeof s!=='string'||!s.trim())return E(w,'empty English');if(/[\u4e00-\u9fff]/.test(s))E(w,'Chinese in English');if(/\b(he|she|his|her|him)\b/i.test(s))E(w,'gendered pronoun');}
const both=(w,p)=>{if(!Array.isArray(p)||p.length<2)return E(w,'needs [zh,en]');zh(w,p[0]);en(w,p[1]);};
const url=(w,u)=>{if(!/^https:\/\/[^\s]+$/.test(u||''))E(w,'bad url '+u);};
const mark=s=>s.match(/^(?:#{3,4} |> | *(?:[-*]|\d+\.) +|\|)/)?.[0].trim().replace(/\d+/,'1')||(s.trim()?'p':'');
const used=new Set(),termSeen=new Set(),libSeen=new Set();
for(const f of fs.readdirSync(ref).filter(f=>f.endsWith('.json')).sort()){
  let x;try{x=JSON.parse(fs.readFileSync(path.join(ref,f),'utf8'));}catch(e){E(f,e.message);continue;}
  const kind=f.split(/[-.]/)[0];count[kind]=(count[kind]||0)+(Array.isArray(x)?x.length:Object.keys(x).length);
  if(kind==='library')for(const [k,v] of Object.entries(x)){const w=f+' '+k;
    if(!keys.has(k))E(w,'unknown key');if(libSeen.has(k))E(w,'duplicate');libSeen.add(k);
    if(!v.badge)E(w,'badge');zh(w,v.titleZh);en(w,v.titleEn);zh(w,v.summaryZh);en(w,v.summaryEn);zh(w,v.noteZh);en(w,v.noteEn);
    if(!(v.sections?.length>=2))E(w,'sections');v.sections?.forEach(s=>{zh(w,s.headingZh);en(w,s.headingEn);if(!(s.items?.length>=2))E(w,'items');s.items?.forEach(i=>{zh(w,i.zh);en(w,i.en);});});
    if(!v.links?.length)E(w,'links');v.links?.forEach(l=>url(w,l.url));}
  else if(kind==='primer')for(const [k,v] of Object.entries(x)){const w=f+' '+k;zh(w,v.titleZh);en(w,v.titleEn);zh(w,v.content);en(w,v.contentEn);
    const a=v.content.split('\n'),b=v.contentEn.split('\n');if(a.length!==b.length)E(w,'line count '+a.length+' / '+b.length);
    a.forEach((l,i)=>{if(b[i]!==undefined&&mark(l)!==mark(b[i]))E(w,'line '+(i+1)+' differs in type');});
    const n=(v.content.match(/[\u4e00-\u9fff]/g)||[]).length;if(n<850||n>1800)E(w,'length '+n);
    if(v.check?.length!==4)E(w,'4 checks');v.check?.forEach((c,i)=>{both(w,c.q);if(c.options?.length!==3)E(w,'3 options');c.options?.forEach(o=>both(w,o));if(![0,1,2].includes(c.answer))E(w,'answer');both(w,c.why);});
    if(new Set(v.check?.map(c=>c.answer)).size<2)E(w,'answers all in one position');}
  else if(kind==='path'){for(const m of mods){const v=x.modules?.[m];if(!v){E(f,'module '+m);continue;}both(m,v.why);if(v.focus?.length!==3)E(m,'3 focus');v.focus?.forEach(p=>both(m,p));}
    if(x.exam?.map(s=>s.id).join()!=='docs,apply,prepare,book,day,after')E(f,'exam sections');x.exam?.forEach(s=>{both(s.id,s.title);s.items.forEach(i=>{both(s.id,i);url(s.id,i[2]);});});}
  else if(kind==='pairs')x.forEach((p,i)=>{const w=f+'#'+i;p.t.forEach(t=>{if(!topics.has(t))E(w,'topic '+t);});both(w,p.name);if(p.cases?.length!==2)E(w,'cases');p.cases?.forEach(c=>c.forEach(y=>both(w,y)));zh(w,p.rule);en(w,p.ruleEn);
    if(!p.groups?.length)E(w,'groups');p.groups?.forEach(g=>{if(!groups.has(g))E(w,'decision '+g);if(!p.t.includes(g.split('.')[0]))E(w,'group outside t '+g);});});
  else if(kind==='methods')x.forEach((m,i)=>{const w=f+'#'+i;m.targets.forEach(g=>{if(!groups.has(g))E(w,'decision '+g);if(used.has(g))E(w,'duplicate target '+g);used.add(g);});m.drills.forEach(d=>{if(!drills.has(d))E(w,'drill '+d);});both(w,m.title);both(w,m.rule);both(w,m.example);});
  else if(kind==='topical')x.forEach((t,i)=>{const w=f+'#'+i;both(w,t.label);both(w,t.intro);t.points.forEach(p=>both(w,p));t.anchors.forEach(a=>{if(!topics.has(a))E(w,'anchor '+a);});if(t.cases?.length!==3)E(w,'cases');t.cases?.forEach(c=>{if(c.length!==4)E(w,'case parts');c.forEach(p=>both(w,p));});});
  else if(kind==='terms')x.forEach((t,i)=>{const w=f+'#'+i+' '+t.en;if(!topics.has(t.topic))E(w,'topic '+t.topic);(t.more||[]).forEach(m=>{if(!topics.has(m))E(w,'more '+m);});zh(w,t.cn);zh(w,t.tip);if(!t.en)E(w,'en');if(!t.hk?.length)E(w,'hk');if(termSeen.has(t.en.toLowerCase()))E(w,'duplicate');termSeen.add(t.en.toLowerCase());});
  else E(f,'unknown kind');
}
console.log(JSON.stringify(count),errors+' errors');process.exitCode=errors?1:0;
