'use strict';
// Traditional Chinese display: every text of the app, converted, must be free
// of the wrong characters that the converter is known to produce.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
Object.defineProperty(globalThis,'navigator',{value:{language:'zh-HK'},configurable:true});
globalThis.window=globalThis;globalThis.OpenCC=require(root+'/vendor/opencc.js');
for(const f of ['lessons','bank-1','bank-2','bank-3','bank-4','bank-5','library','methods','guide','terms','ja','path'])require(root+'/content/'+f+'.js');
require(root+'/language.js');
const hk=s=>StudyLanguage.text(s,'hk');

test('Known words convert correctly',()=>{
  for(const [cn,want] of [['目标是只把钱付给供应商','目標是只把錢付給供應商'],['两只气瓶','兩隻氣瓶'],['保留发现，并写入报告','保留發現，並寫入報告'],['头发','頭髮'],['维护发票和管理发布','維護發票和管理發佈'],
    ['电表和奖金表','電錶和獎金表'],['标签与签名','標籤與簽名'],['只关心系统能不能用','只關心系統能不能用'],['相关系统变更时','相關系統變更時'],['依赖关系和关系统计','依賴關係和關係統計'],
    ['没有采用公有云','沒有採用公有雲'],['样本里有 5 公里','樣本裏有 5 公里'],['互相冲突','互相衝突'],['五年历史和日历','五年歷史和日曆'],['厂商不准改动软件，时间不准','廠商不准改動軟件，時間不準'],
    ['30 天后','30 天後'],['合同写明了价格','合同寫明了價格'],['重新制作，控制作出','重新製作，控制作出'],['回归测试与回避','回歸測試與迴避'],
    ['没有人参加，一出现就处理','沒有人參加，一出現就處理'],['先尝试联系此人','先嘗試聯繫此人'],['串联系统','串聯系統'],['批准政策，并为全体员工安排培训','批准政策，並為全體員工安排培訓'],
    ['检查并发布，控制并发','檢查並發佈，控制併發'],['更复杂的密码会自行复制，修复目标','更複雜的密碼會自行複製，修復目標'],['提取并合并数据','提取並合併數據'],['六月台风季','六月颱風季'],['看表的人','看表的人']])assert.equal(hk(cn),want);
});

test('No wrong character is left in any text',()=>{
  const all=new Set(),walk=x=>{
    // Quoted Japanese keeps its own glyphs on the page, so it is left out here.
    if(typeof x==='string'){const s=x.replace(/「[^」]*」/g,'「」');if(/[\u4e00-\u9fff]/.test(s)&&!/[\u3040-\u30ff]/.test(s))all.add(s);}
    else if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object')Object.values(x).forEach(walk);};
  for(const k of ['DATA','LIBRARY','METHODS','GUIDE','PATH'])walk(globalThis['__CISA_'+k+'__']);
  for(const t of __CISA_JA__.terms)walk([t.zh,t.note]);
  for(const g of __CISA_JA__.work)walk([g.zh,g.terms.map(t=>[t.zh,t.note,t.ex[1]])]);
  for(const f of fs.readdirSync(root).filter(f=>/\.(js|html)$/.test(f)&&f!=='language.js'))
    (fs.readFileSync(path.join(root,f),'utf8').match(/[\u4e00-\u9fff][^'"`<>\n]*/g)||[]).forEach(s=>all.add(s));
  const t=[...all].map(hk).join('\n');
  const bad=/[^頭染]髮(?![店師])|[^關]係統|關係統[^計一]|繫統|沖突|曆史|[^電水鐘看]錶|[^標價]籤|嚮|侷|控製造成|麪[^包]|摺合|余[下額]|几[^何]|鍊|蔘|釦|箇|嚐|齣|覆制|[^恢修回康反報收]復(?:制[^度]|[核雜審測印查評])|[^符組結融整綜聯集配適混場吻契複聚切]合並|[^合兼一歸吞]併[^購吞案入發]|台風|借此|重復|[^公]里[^程]|[^云]云[^云]|\d 天后|[^控限]制作|[^控]制造|不準(?:重用|下載|的連接)|準不準設備|複制|沒有采|采購|不準許|準許|寫明瞭/g;
  const hits=[...t.matchAll(bad)].map(m=>t.slice(Math.max(0,m.index-5),m.index+8).replace(/\n/g,'/'));
  assert.deepEqual([...new Set(hits)],[]);
  const one=[...t.matchAll(/..隻./g)].map(m=>m[0]);
  assert.ok(one.every(s=>/[一二兩三四五六七八九十幾\d] ?隻/.test(s)),one.join(' '));
});
