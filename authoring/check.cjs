// Validates authoring files. node authoring/check.cjs [topic ...] [--all]
const fs=require('fs'),path=require('path');
const dir=__dirname,S=JSON.parse(fs.readFileSync(path.join(dir,'syllabus.json')));
const all=S.modules.flatMap(m=>m.topics.map(t=>t[0]));
const args=process.argv.slice(2),list=args.filter(a=>!a.startsWith('--'));
const ids=list.length?list:all;
const REFS=new Set(('ITAF1001 ITAF1002 ITAF1003 ITAF1004 ITAF1005 ITAF1006 ITAF1007 ITAF1008 ITAF1201 ITAF1202 ITAF1203 ITAF1204 ITAF1205 ITAF1206 ITAF1207 ITAF1401 ITAF1402 '+
 'ISACA_ETHICS COBIT COSO_IC RISK_FRAMEWORKS ISO27001 ISO22301 NIST_CSF NIST_IR NIST_CP ITSM PRIVACY SDLC CMMI EA PCI_DSS SOC_REPORTS OWASP CLOUD ZERO_TRUST CRYPTO SANITIZE AI_GOV FORENSICS').split(' '));
const plan=JSON.parse(fs.readFileSync(path.join(dir,'plan.json')));
let errors=0,warnings=0,count={topics:0,daily:0,extra:0,plus:0,exam:0};
const E=(w,m)=>{errors++;console.log('ERROR',w,m);},W=(w,m)=>{warnings++;console.log('warn ',w,m);};
const han=s=>(s.match(/[\u4e00-\u9fff]/g)||[]).length;
const str=x=>typeof x==='string'&&x.trim().length>0;
const load=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){E(path.relative(dir,f),e.code==='ENOENT'?'missing':e.message);}};
function text(w,s,zh){
  if(!str(s))return E(w,'empty');
  if(zh&&/"/.test(s))E(w,'ASCII quote in Chinese');
  if(zh&&/[\u4e00-\u9fff][,;:?!]|[,;:?!][\u4e00-\u9fff]/.test(s))W(w,'half-width punctuation: '+s.match(/.{0,8}([\u4e00-\u9fff][,;:?!]|[,;:?!][\u4e00-\u9fff]).{0,8}/)[0]);
  if(zh&&/[他她]/.test(s.replace(/其他|他人|他方|他们/g,'')))E(w,'gendered pronoun');
  if(!zh&&/\b(he|she|his|her|him)\b/i.test(s))E(w,'gendered pronoun: '+s.slice(0,60));
  if(!zh&&/[\u4e00-\u9fff]/.test(s))E(w,'Chinese in English text');
  if(/本题|此题|题干|选项[ABCD甲乙]|option [ABCD]\b|以上皆|all of the above|none of the above/i.test(s))E(w,'meta wording');
  if(/有否|电邮|索偿|押后|频密|外判|私隐|登入|资讯/.test(s))E(w,'regional wording');
}
const blocks=s=>[(s.match(/^###/gm)||[]).length,(s.match(/^\|/gm)||[]).length,(s.match(/^\s*(-|\d+\.) /gm)||[]).length,(s.match(/^>/gm)||[]).length].join('/');
const T={};
function topic(id){
  const t=load(path.join(dir,'topics',id+'.json'));if(!t)return;
  T[id]=t;count.topics++;
  if(t.id!==id)E(id,'wrong id');
  if(!(t.objectives?.length>=3&&t.objectives.length<=5))E(id,'objectives 3-5');
  if(!(t.decisions?.length>=5&&t.decisions.length<=8))E(id,'decisions 5-8');
  t.objectives?.forEach((o,i)=>{for(const k of ['zh','tip'])text(id+' obj'+i+k,o[k],1);for(const k of ['en','tipEn'])text(id+' obj'+i+k,o[k]);});
  t.decisions?.forEach((o,i)=>{for(const k of ['zh','caseZh'])text(id+' dec'+i+k,o[k],1);for(const k of ['en','caseEn'])text(id+' dec'+i+k,o[k]);
    for(const r of o.refs||[])if(!REFS.has(r))E(id+' dec'+i,'unknown ref '+r);});
  const l=t.lesson||{};
  text(id+' content',l.content,1);text(id+' contentEn',l.contentEn);
  const n=han(l.content||'');if(n<750||n>1700)E(id,'lesson length '+n+' han');
  if((l.contentEn||'').length<2600)E(id,'English lesson too short '+(l.contentEn||'').length);
  if(blocks(l.content||'')!==blocks(l.contentEn||''))E(id,'structure differs zh '+blocks(l.content||'')+' en '+blocks(l.contentEn||'')+' (headings/table rows/list items/callouts)');
  if(/```|<[a-z]+|\]\(/.test(l.content+l.contentEn))E(id,'unsupported markup');
  // Supplement: standard knowledge that the main lesson leaves out.
  if(l.more||l.moreEn){
    text(id+' more',l.more,1);text(id+' moreEn',l.moreEn);
    const m=han(l.more||'');if(m<250||m>1700)E(id,'supplement length '+m+' han');
    if(!/^### /.test(l.more||'')||!/^### /.test(l.moreEn||''))E(id,'supplement must start with a ### heading');
    if(blocks(l.more||'')!==blocks(l.moreEn||''))E(id,'supplement structure differs zh '+blocks(l.more||'')+' en '+blocks(l.moreEn||''));
    const a=l.more.split('\n'),b=l.moreEn.split('\n');if(a.length!==b.length)E(id,'supplement line count zh '+a.length+' en '+b.length);
    if(/```|<[a-z]+|\]\(/.test(l.more+l.moreEn))E(id,'unsupported markup');
  }else if(args.includes('--full')||args.includes('--plus'))E(id,'supplement missing');
  if(!(l.keyPoints?.length>=5&&l.keyPoints.length<=6))E(id,'keyPoints 5-6');
  l.keyPoints?.forEach((k,i)=>{text(id+' kp'+i,k.zh,1);text(id+' kpEn'+i,k.en);});
  if(l.examTips?.length!==4||l.examTipsEn?.length!==4)E(id,'examTips must be 4');
  l.examTips?.forEach((k,i)=>text(id+' tip'+i,k,1));l.examTipsEn?.forEach((k,i)=>text(id+' tipEn'+i,k));
  text(id+' mnemonic',l.mnemonic,1);text(id+' mnemonicEn',l.mnemonicEn);if(!str(l.standardsRef))E(id,'standardsRef');
  if(!(t.flashcards?.length>=6&&t.flashcards.length<=12))E(id,'flashcards 6-12');
  t.flashcards?.forEach((c,i)=>{text(id+' card'+i,c.frontZh,1);text(id+' card'+i,c.backZh,1);text(id+' cardEn'+i,c.frontEn);text(id+' cardEn'+i,c.backEn);});
}
const words=s=>s.trim().split(/\s+/).length;
const stems=new Map();
function questions(id,kind){
  const f=path.join(dir,kind,id+'.json');
  if(!fs.existsSync(f)){if(args.includes('--'+kind)||args.includes('--full'))E(kind+'/'+id,'missing');return;}
  const list=load(f);if(!list)return;
  const t=T[id];if(!t)return;
  const longest=[0,0],need=plan[id];
  const byD={},byO={},forms={};
  list.forEach((q,i)=>{
    const w=kind+'/'+id+'#'+(i+1);count[kind]++;
    if(!/^[a-e]$/.test(q.o)||q.o.charCodeAt(0)-97>=t.objectives.length)E(w,'objective '+q.o);
    if(!(q.d>=1&&q.d<=t.decisions.length))E(w,'decision '+q.d);
    if(![1,2,3].includes(q.l))E(w,'difficulty');
    if(kind==='exam'?!/^[TABCDE]$/.test(q.f):q.f)E(w,'form');
    byD[q.d]=(byD[q.d]||0)+1;byO[q.o]=(byO[q.o]||0)+1;if(q.f)forms[q.f]=(forms[q.f]||0)+1;
    text(w+' zh',q.zh,1);text(w+' en',q.en);
    const sh=han(q.zh||'');if(sh<(kind==='plus'||kind==='exam'?12:18)||sh>110)W(w,'stem length '+sh);
    if(!Array.isArray(q.opts)||q.opts.length!==4||q.opts.some(o=>!Array.isArray(o)||o.length!==4))return E(w,'options must be 4 x [zh,en,whyZh,whyEn]');
    q.opts.forEach((o,k)=>{text(w+' o'+k,o[0],1);text(w+' oEn'+k,o[1]);text(w+' why'+k,o[2],1);text(w+' whyEn'+k,o[3]);
      if(o[2].length<(k?16:30))E(w,'rationale '+k+' too short ('+o[2].length+')');
      if(o[3].length<40||!/[.!?”’)]$/.test(o[3].trim()))E(w,'English rationale '+k+' too short or no period');
      if(/[。.]$/.test(o[0].trim()))W(w,'option ends with a period');});
    if(new Set(q.opts.map(o=>o[0])).size<4||new Set(q.opts.map(o=>o[1])).size<4)E(w,'duplicate option');
    const z=q.opts.map(o=>o[0].length),e=q.opts.map(o=>words(o[1]));
    if(z[0]>Math.max(...z.slice(1)))longest[0]++;if(e[0]>Math.max(...e.slice(1)))longest[1]++;
    if(z[0]-Math.max(...z.slice(1))>4||e[0]-Math.max(...e.slice(1))>4)E(w,'correct option stands out as longest zh '+z+' en '+e);
    if(Math.min(...z.slice(1))-z[0]>6)W(w,'correct option stands out as shortest zh '+z);
    if(Math.max(...z)-Math.min(...z)>12)W(w,'uneven options zh '+z);
    for(const r of q.refs||[])if(!REFS.has(r))E(w,'unknown ref '+r);
    // Exam wording repeats its openings, so only a whole stem with the same key counts.
    const key=((q.zh||'')+(q.opts?.[0]?.[0]||'')).replace(/[^\u4e00-\u9fff]/g,'');if(stems.has(key))E(w,'same question as '+stems.get(key));stems.set(key,w);
  });
  const n=list.length;
  if(kind==='plus'){
    if(n<12)E('plus/'+id,'needs at least 12, has '+n);
    if(list.filter(q=>q.l===3).length<n/2)E('plus/'+id,'at least half must be difficulty 3');
    for(let d=7;d<=t.decisions.length;d++)if((byD[d]||0)<3)E('plus/'+id,'new decision '+d+' needs at least 3');
  }
  if(n>=8&&kind!=='extra'&&(longest[0]/n>.4||longest[1]/n>.4))E(kind+'/'+id,'correct option is longest too often zh '+longest[0]+' en '+longest[1]+' of '+n+' (limit 40%)');
  if(kind==='extra'){
    if(n!==8)E('extra/'+id,'needs 8, has '+n);
    if(longest[0]>3||longest[1]>3)E('extra/'+id,'correct option is longest too often zh '+longest[0]+' en '+longest[1]+' of 8 (limit 3)');
    for(let d=1;d<=Math.min(6,t.decisions.length);d++)if(!byD[d])E('extra/'+id,'decision '+d+' needs at least 1');
    for(let o=0;o<t.objectives.length;o++){const c=String.fromCharCode(97+o);if(!byO[c])E('extra/'+id,'objective '+c+' needs at least 1');}
  }else if(kind==='daily'){
    if(n<need.daily)E('daily/'+id,'needs '+need.daily+', has '+n);
    for(let d=1;d<=Math.min(6,t.decisions.length);d++)if(!(byD[d]>=2))E('daily/'+id,'decision '+d+' needs at least 2');
    for(let o=0;o<t.objectives.length;o++){const c=String.fromCharCode(97+o);if(!(byO[c]>=2))E('daily/'+id,'objective '+c+' needs at least 2');}
  }else if(kind==='exam')for(const f of 'TABCDE')if((forms[f]||0)!==need[f])E('exam/'+id,'form '+f+' needs '+need[f]+', has '+(forms[f]||0));
}
for(const id of ids){topic(id);if(T[id])for(const k of ['daily','extra','plus','exam'])questions(id,k);}
console.log(JSON.stringify(count),errors+' errors, '+warnings+' warnings');
process.exitCode=errors?1:0;
