// Validates authoring/ja/*.json. Usage: node check-ja.cjs [topic ids]
const fs=require('fs'),path=require('path'),dir=__dirname,ja=path.join(dir,'ja');
const S=JSON.parse(fs.readFileSync(path.join(dir,'syllabus.json'))),topics=S.modules.flatMap(m=>m.topics.map(t=>t[0]));
const work=JSON.parse(fs.readFileSync(path.join(ja,'_worklist.json')));
const only=process.argv.slice(2).filter(a=>/^\d[AB]\d+$/.test(a)),part=process.argv.includes('--partial');
// Characters that exist in the Japanese character set (Windows-31J).
const jis=new Set(),dec=new TextDecoder('shift_jis');
for(let a=0x81;a<=0xfc;a++)for(let b=0x40;b<=0xfc;b++){const c=dec.decode(Uint8Array.of(a,b));if(c.length===1&&c!=='\ufffd')jis.add(c);}
const OLD=new Set('實檢變發關對圖證據應處續繼戰條價單號國學會權驗體轉傳廣總經絕繪擔擇擴收稅竊顯黨齊齋讀譯釋鐵鑛獨當畫圍圓團壓效敕數斷戲拂攝歸殘歷歲氣澤濕營爐狹產盜盡眞禮祕稱稻穩竝縣聲臺與舊藝藥螢蟲裝覺觀觸謠豐賣贊踐輕辭辨辯遞遲邊鄕醉釀隱隨雜靈靜顏餘驅默嚴勞榮龜樂燒專拔拜惡僞缺寬恆兒雙爭淨參慘增從縱肅處剩乘壞懷濟劑殺來賴亂覽兩獵獸綠淚壘勵禮隸齡勳亞圍爲隱飮衞驛緣鷗奧橫溫禍悔卷陷勸關'.split('').filter(c=>!'拂辨稻醉增缺卷陷拔拜剩悔'.includes(c)));
const han=/[\u3400-\u9fff々]/;let errors=0,count=0;const E=(w,m)=>{errors++;console.log('ERROR',w,m);};
const seen=new Map(),japanese=(w,s)=>{if(typeof s!=='string'||!s.trim())return E(w,'empty Japanese');
  const bad=[...s].filter(c=>/[\u3400-\u9fff]/.test(c)&&!jis.has(c));if(bad.length)E(w,'not a Japanese character: '+bad.join(''));
  // Older forms that Japanese has replaced, which the character set still holds.
  const old=[...s].filter(c=>OLD.has(c));if(old.length)E(w,'use the modern Japanese form of '+old.join(''));
  if(/范|后|云(?!々)|机(?!上|の)/.test(s))E(w,'Chinese simplified form in '+s);
  if(/["“”]/.test(s))E(w,'use 「」');};
const reading=(w,t)=>{const core=t.ja.replace(/（[^）]*）/g,'');
  if(han.test(core)){if(!t.kana)E(w,'reading missing');}else if(t.kana)E(w,'reading not needed');
  if(t.kana){if(han.test(t.kana)||/\s/.test(t.kana)||!/[\u3040-\u309f]/.test(t.kana))E(w,'reading must be kana: '+t.kana);
    const kata=s=>(s.match(/[\u30a1-\u30f6ー]+/g)||[]).join('');if(kata(core)!==kata(t.kana))E(w,'katakana differs: '+t.ja+' / '+t.kana);}};
const note=(w,s)=>{if(!han.test(s))E(w,'note');if([...s].length>70)E(w,'note too long '+[...s].length);if(/[\u4e00-\u9fff][,;:?!]/.test(s))E(w,'half-width punctuation');};
function term(w,t){count++;for(const k of ['zh','en'])if(!t[k]?.trim())E(w,'missing '+k);
  if(/[（(]/.test(t.zh||''))E(w,'zh has brackets: '+t.zh);japanese(w,t.ja);reading(w,t);
  (t.alt||[]).forEach(a=>{japanese(w,a);if(a===t.ja)E(w,'alt repeats ja');});if((t.alt||[]).length>2)E(w,'alt over two');if(t.note)note(w,t.note);
  for(const k of Object.keys(t))if(!['zh','en','ja','kana','alt','note','also','ex','topics','local','bold'].includes(k))E(w,'unknown field '+k);}
for(const id of only.length?only:topics){
  const f=path.join(ja,id+'.json');if(!fs.existsSync(f)){if(!part)E(id,'missing file');continue;}
  let x;try{x=JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){E(id,e.message);continue;}
  japanese(id+' title',x.title);const L=JSON.parse(fs.readFileSync(path.join(dir,'topics',id+'.json')));
  const text=JSON.stringify(L)+['daily','extra','exam'].map(k=>fs.readFileSync(path.join(dir,k,id+'.json'),'utf8')).join('');
  const have=new Set(x.terms.map(t=>t.en));for(const o of work[id].own)if(!have.has(o.en))E(id,'worklist term missing: '+o.en);
  if(x.terms.length>work[id].own.length+6)E(id,'more than six extra terms');
  x.terms.forEach((t,i)=>{const w=id+'#'+(i+1)+' '+t.en;term(w,t);
    if(![t.zh,...t.also||[]].some(z=>text.includes(z)))E(w,'Chinese wording not used in this topic: '+t.zh);
    const k=(t.en||'').toLowerCase();if(seen.has(k))E(w,'also in '+seen.get(k));seen.set(k,id);});}
if(!only.length){
  const f=path.join(ja,'_outline.json');if(fs.existsSync(f)){const o=JSON.parse(fs.readFileSync(f));S.domains.forEach(d=>japanese('domain '+d.id,o.domains?.[d.id]));S.modules.forEach(m=>japanese('module '+m.id,o.modules?.[m.id]));}else if(!part)E('_outline','missing');
  const g=path.join(ja,'_work.json');if(fs.existsSync(g))JSON.parse(fs.readFileSync(g)).forEach(x=>{if(!x.id||!x.zh)E('_work','group');x.terms.forEach(t=>{const w='_work '+x.id+' '+t.ja;term(w,t);
    if(t.ex?.length!==2)E(w,'example');else{japanese(w,t.ex[0]);if(!han.test(t.ex[1]))E(w,'example meaning');}
    if(!t.topics?.length||t.topics.some(k=>!topics.includes(k)))E(w,'topics');});});else if(!part)E('_work','missing');}
console.log(count+' terms, '+errors+' errors');process.exitCode=errors?1:0;
