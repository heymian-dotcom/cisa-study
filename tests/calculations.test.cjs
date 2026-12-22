'use strict';
// Independent case arithmetic from the facts in the stems, never from a stored
// explanation. Check the translated key as well as the original direction.
const test = require('node:test');
const assert = require('node:assert/strict');
global.window={CIA_BANK:[],__CIA_DATA__:{}};
for (const file of ['content/foundation','content/cases','content/applied','bank/reinforcement',
    'bank/diagnosis','bank/part1','bank/part2','bank/part3']) require('../'+file+'.js');
const data=window.__CIA_DATA__;
const items=Object.fromEntries([...data.questions,...data.cases,...data.applied,
  ...require('../exam.js').parseBank(window.CIA_BANK)].map(q=>[q.id,q]));
const key=id=>items[id].options[items[id].answer];
function matches(id,zh,en){
  assert.match(key(id).zh,zh,id);
  assert.match(key(id).en,en,id);
}
function amount(id,n,i=0){
  const re=/(\d+(?:\.\d+)?)(?:\s*(万|million))?/ig;
  for (const text of Object.values(key(id))) {
    const m=[...text.replaceAll(',','').matchAll(re)][i];
    assert.ok(m,id+' missing number in '+text);
    const actual=Number(m[1])*(m[2]==='万'?1e4:m[2]?1e6:1);
    assert.ok(Math.abs(actual-n)<.00001,id+' '+text+' expected '+n);
  }
}
const round=(n,d=2)=>Number(n.toFixed(d));
const numbers=text=>(text.replaceAll(',','').match(/\d+(?:\.\d+)?/g)||[]).map(Number);
// Keep the stored answer position independent of language or visible option ordering.
function checkChoices(q,expected){
  for(const lang of ['zh','en']){
    const actual=expected.map((_,i)=>numbers(q.options[(q.answer+i)%4][lang]));
    assert.deepEqual(actual,expected,q.id+' '+lang);
  }
}
const check=table=>Object.entries(table).forEach(([k,v])=>{
  (Array.isArray(v)?v:[v]).forEach((n,i)=>amount(k,n,i));
});
test('Risk transfer, risk limits, productivity and probability calculations',()=>{
  check({
    '1C4-LT03':.10*80000,
    '1C5-A5':.10*400000-.25*120000,
    '1C5-B4':(.05-.01)*2e6-30000,
    '1C5-LT04':350000-Math.min(200000,(350000-50000)*.80),
    '1C8-LC04':(25-16)*5000/1000-30,
    '1C8-LT04':(1500/240/(1000/200)-1)*100,
    '2A5-LA03':[8,900000],
    '2A5-LB03':.002*8000*3000,
    '2A5-LT03':[3*4*.75,4*5*.3],
    '2A5-LT04':.05*800000-.20*180000,
    '3D5-LA01':(.20-.05)*1e6-40000,
    '3D5-LB01':.25*(1-.60)*400000,
    '3D5-LB02':250000-.80*(250000-50000),
    '3D5-LC02':500000*.60*.50,
    '3D5-LT01':.10*500000*.40,
    '3D5-LT03':.06*(1-1/3)*(500000-(500000-100000)*.50),
  });
  assert.equal(Math.max(.08*900000,.03*2e6,.15*400000,.25*200000),.08*900000);
  matches('1C5-A5',/甲/,/X/);
  matches('1C5-LB03',/第三周/,/week three/);
  assert.deepEqual([97,99,95,100].map(n=>n<96),[false,false,true,false]);
  assert.ok((1-240/20000)<.99 && (1-240/20000)>=.985);
  matches('1C5-LT03',/未达.*容忍范围内/,/below.*within/i);
  assert.ok(18/20>=.85 && 16/20<.85);
  matches('1C8-LT03',/甲达标/,/only A/i);
  assert.ok(30/3000>60/9000);
  matches('1D3-LT03',/下降/,/fell/i);
  matches('2A5-LB03',/第二/,/second/i);
  matches('2A5-LT04',/甲/,/A\b/);
  const product=(a,b)=>a*b;
  assert.equal([product(5,2),product(4,3),product(3,5),product(2,4)].indexOf(15),2);
  matches('2A5-A1',/第三/,/third/i);
  const rank=[['W',4*3,0],['X',3*4,1],['Y',5*2,1],['Z',3*3,0]];
  rank.sort((a,b)=>b[1]-a[1]||b[2]-a[2]);
  assert.deepEqual(Object.values(key('2A5-B1')),[rank[0][0],rank[0][0]]);
});
test('Carrying amounts, reporting cutoffs and analysis of financial statements',()=>{
  check({
    '2A3-LA06':400000,
    '2A3-LB09':(540000-160000-20000)/4,
    '2A3-LB10':(600000+200000)/(800000+200000),
    '2A3-LC09':900000-540000-(330000-10000),
    '2A3-LC12':740000/(400000+100000),
    '2A3-LT02':500000*.90+12000,
    '2A3-LT04':480000-(480000-30000)/5*6/12,
    '2A3-LT05':180000-120000,
    '2A3-LT08':0+40000,
    '2B5-LA01':(800000+1200000)/2*365/7300000,
    '2B5-LA03':(900000-300000-100000)/400000,
    '2B5-LA05':36000*.75*800-20400000,
    '2B5-LB01':2*5000000/5-900000,
    '2B5-LB03':(1500-150/2)*400-550000,
    '2B5-LB04':3900000-5000000*1.2*(3/5),
    '2B5-LB06':(180/6000-240/12000)*100,
    '2B5-LB08':870000-800000,
    '2B5-LC01':Math.round((640000+820000)/2*365/4380000),
    '2B5-LC05':18000*.8*15-208500,
    '2B5-LT02':[300000/(200000-50000),300000-(200000-50000)],
    '2B5-LT05':(400000+600000)/2/3650000*365,
    '2B5-LT06':(80000+20000+60000)/100000,
    '2B5-LT07':100*(1-(5700-900)/5000),
    '2B5-LT08':600*30*.8*100-1368000,
    '2B5-LT09':(20+10)/(1000+200)*100,
    '2B5-LT10':260000-(244000-6000-8000)
  });
  matches('2A3-LB10',/升.*不变/,/rises.*unchanged/i);
  matches('2A3-LC09',/亏损/,/loss/i);
  matches('2A3-LT05',/调减/,/decrease/i);
  matches('2A3-LT08',/增加/,/increase/i);
  matches('2B5-LB04',/高/,/above/i);
  matches('2B5-LT07',/下降/,/down/i);
  for (const id of ['2B5-LA05','2B5-LB03','2B5-LC05','2B5-LT08']) {
    matches(id,/少|低/,/below|low|shortfall/i);
  }
});
test('Work plans, time windows, professional capacity and budget constraints',()=>{
  check({
    '2A4-LC05':220+270-400,
    '2A4-LT03':2+Math.max(6+1,4+3)+2,
    '2A7-11':320-180,
    '2A7-LA02':[150-(2*55+25),30-25],
    '2A7-LA05':75000+28000+23000-120000,
    '2A7-LB01':300-(5*10*7-5*7-35),
    '2A7-LB04':8000*3+12000+20*700-48000,
    '2A7-LC01':3000000/3-800000,
    '2A7-LC04':Math.floor((2*50-16)*60/45),
    '2A7-LT01':75-2*5*6,
    '2A7-LT03':96+12-3*(40-5),
    '2A7-LT04':Math.floor((96000-12000-30000)/450),
    '2A7-LT06':160-(2*9*8*.75+24),
    '2A7-LT07':52000+14000+80*350-90000,
    '2A7-LT08':Math.floor((45000-6000)/(5000*1.1)),
    '3A2-A2':8500-6*1800*.75,
    '3A2-B4':18000/(5000-2000),
    '3A2-LA06':9600*.75-600,
    '3A2-LB01':780000+420000+360000-1500000,
    '3A2-LB04':6200-(4*1700*.80+600),
    '3A2-LC05':Math.max(350-500,0)+Math.max(350-200,0),
    '3A2-LT08':Math.floor((600000*.90-260000-150000)/650),
    '3A2-LT09':6100-6*1600*(1-.20)*.75,
    '3A2-LT10':4000-(3*1500*.80+250),
    '3B2-C4':[160,240-160],
    '3B2-LT05':8400*(1-.15)-2100-4700,
  });
  for (const id of ['2A7-LA05','2A7-LT07','3A2-LB01']) matches(id,/超支/,/over/i);
  assert.equal(2+Math.max(7-1,5)+2,10);
  matches('2A4-LA04',/盘点.*一天/,/counters.*one day/i);
  assert.equal(Math.max(7,9)-Math.max(7,9-2),2);
  matches('2A4-LB03',/报关.*各减一天/,/customs.*one day each/i);
  amountCN('2A4-LC03',6-(2+3));
  matches('2A4-LC03',/1天/,/one day/i);
  assert.deepEqual([0,1].map(n=>Math.max(2+4+n,5)+2),[8,9]);
  matches('2A4-LT02',/8.*9/,/eight.*nine/i);
  assert.equal(1200-400-100,500+200);
  matches('3B2-B4',/甲和丙/,/X and Z/i);
});
function amountCN(id,n){
  assert.equal(Number(key(id).zh.match(/\d+/)[0]),n,id);
}
test('Sampling, exceptions, labor and materials variances and effective rates',()=>{
  check({
    '2B2-LT03':8000*5/200,
    '2B2-LT04':100*3/50,
    '2B3-LT03':100*50/200,
    '2B5-LA02':8000*(6.50-6),
    '2B5-LB02':(640-1200*.5)*80,
    '2B5-LC03':(6300-3000*2)*8,
    '2B5-LC04':46000-(1200*24+16000),
    '2B5-LT03':[4400*(12-11),(4400-4000)*12],
    '2B5-LT04':139000-(60000+6000*12),
    '2B6-LC05':42-30,
    '2B8-LB02':600000+900000-200000,
    '2B6-LT06':450-(12000-12000*.97),
    '3C3-LA04':60-5400/10000*100,
    '3C3-LB02':42/60*100,
    '3C3-LC02':100*(1-(1440/20)/(1200/15)),
    '3C3-LT01':(1200-960)/12,
    '3C3-LT04':round(100*20/(24-3+5),1),
    '3C3-LT05':[[4,5,6,8,47][2],100*[4,5,6,8,47].filter(n=>n>10).length/5],
    '3D3-LC06':500000-200000-180000,
    '3D7-LT03':100*27/40,
  });
  assert.equal(640*(80-75),(640-1200*.5)*80);
  matches('2B5-LB02',/工资率有利.*效率不利/,/favorable wage.*unfavorable efficiency/i);
  matches('2B5-LT03',/价格有利.*用量不利/,/price.*favorable.*usage.*unfavorable/i);
  for (const id of ['2B5-LA02','2B5-LC03','2B5-LC04','2B5-LT04']) matches(id,/不利/,/unfavorable/i);
});
test('Weighted priorities and minimum compliant cost, both languages',()=>{
  const choose=(id,choices,score)=>{
    const best=choices.sort((a,b)=>score(b)-score(a))[0];
    for(const text of Object.values(key(id))){
      const figures=[...text.matchAll(/(\d+(?:,\d{3})*)\s*(万)?/g)]
        .map(m=>Number(m[1].replaceAll(',',''))*(m[2]?1e4:1));
      assert.deepEqual(figures,best,id);
    }
  };
  choose('3B2-LA03',[[4,4,4],[4,5,3],[5,2,5],[5,4,3]],([i,l,c])=>5*i+3*l+2*c);
  choose('3B2-LB01',[[5,3,4],[3,4,5],[4,5,3],[5,4,2]],([i,l,c])=>4*i+4*l+2*c);
  choose('3B2-LC01',[[100,65],[80,50],[45,20],[60,30]],([risk,cut])=>risk*(100-cut));
  choose('3D3-LC02',[[10000,40000],[60000,10000],[50000,30000],[40000,20000]],
    ([cost,loss])=>loss>30000?-Infinity:-(cost+loss));
});

test('Reporting windows, thresholds and dependent recovery times',()=>{
  amount('2A2-A5',47-45);
  matches('2A2-A5',/超出/,/over/);
  amountCN('2A2-LT03',97-93);
  matches('2A2-LT03',/低于/,/four percentage points below/i);
  const resume=Math.max(1,2)*60+45;
  check({'2A3-C6':[Math.floor(resume/60),resume%60]});
  assert.ok(3 <= 4 && 45 > 30);
  matches('2A3-C7',/仅恢复点/,/recovery point|RPO/i);
  const gap = (12-11)*60, downtime = (15-12)*60+20;
  assert.deepEqual([gap<=60,downtime<=3*60],[true,false]);
  matches('2A3-LB03',/达到恢复点目标，未达到恢复时间目标/,/RPO met and RTO missed/i);
  assert.ok(15<=30 && 4>2);
  matches('2A3-LT01',/^恢复时间目标$/, /recovery time|RTO/i);
  assert.ok(2*60>30 && 4<=6);
  matches('2A3-LA02',/恢复点目标/,/recovery point|RPO/i);
});

test('External assessment deadlines use the latest qualifying assessment and its month',()=>{
  for(const [id,year,month,en] of [['3C1-A2',2023,6,'June'],['3C1-LA06',2024,4,'April']]){
    assert.ok(items[id].stemEn.includes(en+' '+year));
    const due=year+5;
    const answer=key(id);
    assert.equal(answer.en.trim(),en+' '+due);
    assert.equal(answer.zh.replaceAll(' ',''),due+'年'+month+'月');
  }
});

test('Threshold calculations use the same period in the question and the feedback',()=>{
  const q=items['1C5-01'];
  for (const s of [q.stemZh,q.stemEn]) {
    const nums=(s.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
    assert.deepEqual(nums,[30,99.9,99.85,.05]);
    const [days,target,floor,variation]=nums;
    assert.equal(round(target-floor),variation);
    for(const pct of [100-target,100-floor,variation]){
      const minutes=round(days*24*60*pct/100,1);
      assert.ok(q.explanationZh.includes(minutes+' 分钟'),String(minutes));
    }
  }
  matches(q.id,/风险容忍度/,/risk tolerance/i);
});

test('A temporary management assignment does not shorten the subsequent safeguard period',()=>{
  matches('1A8-05',/独立第三方/,/independent third party/i);
  const q=items['1A8-05'];
  assert.match(q.stemZh,/移交管理层八个月/);
  assert.match(q.stemEn,/eight months after handover/);
  assert.match(q.explanationZh,/移交八个月.*还有四个月/);
  matches('1A7-04',/12个月.*独立第三方/,/independent third[ -]party.*12 months/i);
  matches('1C3-04',/独立机构/,/independent firm/i);
  assert.match(items['1C3-04'].explanationZh,/移交后十二个月/);
});

test('An internal escalation rule counts distinct exposures within one calendar week',()=>{
  const id='3A4-LA06';
  const threshold=1000;
  const counts=[[650+650],[1000],[700,600],[950]];
  const q=items[id];
  const ordered=counts.map((_,i)=>q.options[(q.answer+i)%4]);
  assert.match(q.stemZh,/同一日历周.*超过1,000/);
  assert.match(q.stemEn,/more than 1,000.*calendar week/);
  for (const lang of ['zh','en']) {
    const facts=ordered.map(o=>o[lang].replaceAll(',','').match(/\d+/g).map(Number));
    assert.deepEqual(facts,[[650],[1000,200],[700,600],[1200,950]]);
    assert.deepEqual(counts.map(weekly=>weekly.some(n=>n>threshold)),[true,false,false,false]);
  }
  matches(id,/各泄露650.*没有重叠/,/each expose 650.*no overlap/);
});

test('Part 3 · retained loss, group vs local limits and verified vs reported completion',()=>{
  check({
    '3D3-C4': (50000-20000-8000)*3-60000,
    '3D3-LC06': 500000-200000-180000,
    '3D5-A3': 1000000*(1-.7)-250000,
    '3D5-B1': 5*2,
    '3D5-B4': 6*2000*12-100000,
    '3D5-C1': .04*2000000*(1-.5),
    '3D5-C6': 4*3-10,
    '3D6-LB04': 600000*2,
    '3D7-LT03': 27/40*100,
  });
  matches('3D5-A3',/高/,/above/);
  matches('3D5-B1',/中风险/,/moderate/);
  matches('3D5-B4',/超/,/above/);
  assert.ok(600000<700000 && 600000*2>1000000);
  matches('3D6-LB04',/高[级管]/,/executive|senior management/i);
  const q=items['3D7-LT03'];
  for(const lang of ['zh','en']){
    const values=Array.from({length:4},(_,i)=>parseFloat(q.options[(q.answer+i)%4][lang]));
    assert.deepEqual(values,[27/40,32/40,27/32,(27+3)/40].map(r=>round(r*100,1)));
  }
});

test('Part 1 · distinguish peer rates from the entity’s own order mix in both languages',()=>{
  const id='1A6-C3', q=items[id];
  const mixCost=(share)=>share*8+(1-share)*24;
  const values=[.25,.50,.75,1].map(s=>22-mixCost(s));
  for(const lang of ['zh','en']){
    const nums=Array.from({length:4},(_,i)=>parseFloat(q.options[(q.answer+i)%4][lang]));
    assert.deepEqual(nums,values);
  }
  for (const s of [q.stemZh,q.stemEn]){
    assert.deepEqual(s.match(/[0-9]+/g).map(Number),[8,24,75,22,25]);
  }
  assert.equal(q.options[q.answer].en,String(values[0]));
});

test('Part 2 · one shared loss, two files, and adequate existing evaluation criteria',()=>{
  const q=items['2B8-A4'];
  for(const s of [q.stemZh,q.stemEn]) assert.deepEqual(s.replaceAll(',','').match(/[0-9]+/g).map(Number),[60000,45000,15000]);
  for (const lang of ['zh','en']) {
    const values=Array.from({length:4},(_,i)=>parseInt(q.options[(q.answer+i)%4][lang].replaceAll(',',''),10));
    const a=60000, b=45000, overlap=15000;
    assert.deepEqual(values,[a+b-overlap,a+b,a+b-2*overlap,Math.max(a,b)]);
  }
  const benchmark=items['2A2-C3'];
  for(const s of [benchmark.stemZh,benchmark.stemEn]){
    const [limit,actual,peer]=s.match(/[0-9.]+%/g).map(parseFloat);
    assert.ok(actual<=limit && actual>peer && actual>(limit+peer)/2);
  }
  matches(benchmark.id,/已达到既定目标/,/target met/i);
});

test('Room-night mix and complimentary stays give an expectation independent of the ledger',()=>{
  const q=items['2B5-07'];
  const occupied=1900, free=100, premium=600, a=150, b=100, ledger=201000;
  for(const stem of [q.stemZh,q.stemEn]) {
    assert.deepEqual(stem.replaceAll(',','').match(/\d+/g).map(Number),[occupied,free,premium,a,b,ledger]);
  }
  const billable=occupied-free, expected=premium*a + (billable-premium)*b;
  for (const lang of ['zh','en']){
    const values=Array.from({length:4},(_,i)=>parseInt(q.options[(q.answer+i)%4][lang].replaceAll(',',''),10));
    assert.deepEqual(values,[expected,expected+free*b,billable*(a+b)/2,ledger]);
  }
  require('../content/explanations.js');
  for(const why of [q.explanationZh,window.CIA_REASON_EN[q.id][q.answer]]){
    assert.ok(why.replaceAll(',','').includes(String(expected-ledger)));
  }
});

test('A screening rate is distinct from verified misconduct',()=>{
  require('../content/explanations.js');
  const q=items['2B4-09'];
  assert.match(q.stemZh,/50 万.*120/);
  assert.match(q.stemEn,/120.*500,000/);
  const rate=(120/500000*100).toFixed(3)+'%';
  for(const why of [q.whyWrongZh,window.CIA_REASON_EN[q.id]]){
    assert.ok(why[(q.answer+2)%4].includes(rate));
  }
  matches(q.id,/时区.*审批.*单据/,/time zones.*approvals.*documents/i);
});

test('Refund schedules must preserve source-specific meanings of blank payment dates',()=>{
  const q=items['2B4-Pd1'];
  for(const stem of [q.stemZh,q.stemEn])assert.deepEqual(stem.match(/\d+/g).map(Number),[100,12,8]);
  const n=2*100, open=12, cancelled=8;
  for(const lang of ['zh','en']){
    const rates=Array.from({length:4},(_,i)=>parseFloat(q.options[(q.answer+i)%4][lang]));
    assert.deepEqual(rates,[open/(n-cancelled),open/n,0,(open+cancelled)/n].map(x=>round(100*x)));
  }
});

test('The review note gives the amount, direction and applicable per-payment limit',()=>{
  const q=items['2C1-LC04'];
  const num=text=>text.replaceAll(',','').match(/\d+/g).map(Number);
  for(const lang of ['zh','en']){
    const [limit,paid,due]=num(lang==='zh'?q.stemZh:q.stemEn);
    assert.ok(paid>due && paid-due<limit);
    const choice=i=>q.options[(q.answer+i)%4][lang];
    assert.deepEqual(num(choice(0)),[paid-due,limit]);
    assert.match(choice(0),/多付|overpayment/i);
    assert.match(choice(1),/少付|underpayment/i);
    assert.deepEqual(num(choice(2)),[paid-due,limit-(paid-due)]);
    assert.ok(!num(choice(3)).includes(limit));
  }
});

test('Transfers cannot make up a net resource deficit across concurrent audits',()=>{
  const q=items['3A1-LA04'];
  for(const lang of ['zh','en']){
    const [a,x,b,y,c,z]=numbers(lang==='zh'?q.stemZh:q.stemEn);
    const choice=i=>numbers(q.options[(i+q.answer)%4][lang]);
    assert.ok(x<a && y>b && c===z);
    assert.deepEqual(choice(0),[y-b,(a+b+c)-(x+y+z)]);
    assert.deepEqual(choice(1),[a-x]);
    assert.ok(y-choice(2)[0]<b);
    assert.ok(z-choice(3)[0]<c);
  }
});

test('Pay expectations use the effective months, and delegated limits apply by project',()=>{
  const q=items['2B5-LC06'];
  assert.deepEqual(numbers(q.stemZh),[100,7,1,10,1308]);
  assert.deepEqual(numbers(q.stemEn),[1,10,1,13.08]);
  assert.match(q.stemEn,/July 1/);
  const oldRate=1e6,newRate=oldRate*110/100,book=1308e4;
  const differences=[book-6*(oldRate+newRate),book-12*newRate,book-12*oldRate,0];
  const direction=t=>/多出|higher/.test(t)?1:/少了|lower/.test(t)?-1:/没有差额|matches/.test(t)?0:NaN;
  for(const lang of ['zh','en']){
    const actual=differences.map((_,i)=>{
      const choice=q.options[(q.answer+i)%4][lang];
      return direction(choice)*(numbers(choice)[0]??0)*(lang==='zh'?1e4:1);
    });
    assert.deepEqual(actual,differences);
  }
  const r=items['1C1-LA04'];
  assert.deepEqual(numbers(r.stemZh),[500,300]);
  assert.deepEqual(numbers(r.stemEn),[5,3]);
  assert.match(r.stemZh,/两份/);
  assert.match(r.stemEn,/two/);
  amount(r.id,2*3e6);
});

test('Cost per resolution includes system costs and counts a follow-up once with its issue',()=>{
  const q=items['2A6-LT05'];
  assert.deepEqual(numbers(q.stemZh),[10,1000,1000,1250,8,3]);
  const inputs=numbers(q.stemEn);
  assert.deepEqual(inputs,[100000,1000,1000,1250,80000,30000]);
  const [before,previous,issues,tickets,labor,system]=inputs;
  const perIssue=before/previous,after=labor+system;
  const changes=[after/issues,labor/issues,after/tickets,labor/tickets].map(value=>round(100*(value/perIssue-1)));
  for(const lang of ['zh','en']){
    const actual=changes.map((_,i)=>{
      const v=q.options[(q.answer+i)%4][lang];
      return numbers(v)[0]*(/上升|Up/.test(v)?1:/下降|Down/.test(v)?-1:NaN);
    });
    assert.deepEqual(actual,changes);
  }
});

test('False alarm and miss rates use the actual classes as denominators',()=>{
  const q=items['2B3-LA02'];
  const values=[1000,50,40,60];
  for(const stem of [q.stemZh,q.stemEn])assert.deepEqual(numbers(stem),values);
  const [n,violations,hits,falseAlarms]=values;
  const missed=violations-hits,valid=n-violations;
  const pct=(a,b)=>round(100*a/b);
  const missRate=pct(missed,violations),falseAlarmRate=pct(falseAlarms,valid);
  checkChoices(q,[
    [missRate,falseAlarmRate],
    [pct(missed,n),pct(falseAlarms,n)],
    [missRate,pct(falseAlarms,hits+falseAlarms)],
    [pct(hits,violations),falseAlarmRate]
  ]);
});

test('Scorecard denominator includes all trainees, net growth counts distinct new customers and timely exits',()=>{
  const s=items['3C3-LB03'],c=items['1A5-LT09'];
  const [total,attempted,independent,failed]=numbers(s.stemZh);
  assert.deepEqual(numbers(s.stemEn.replace('Three','3')),[total,attempted,independent,failed]);
  const passed=independent-failed;
  checkChoices(s,[passed/total,independent/total,attempted/total,passed/independent].map(t=>[round(t*100)]));
  const [openings,repeats,exits]=numbers(c.stemZh);
  assert.deepEqual(numbers(c.stemEn.replace('Fifteen','15')),[openings,repeats,exits]);
  checkChoices(c,[[openings-repeats-exits],[openings-exits],[openings-repeats],[openings]]);
});

test('Reports distinguish verified closures, actual losses and annual exposure',()=>{
  const q=items['3D4-LC03'];
  const [initial,done,remaining]=numbers(q.stemZh);
  assert.equal(remaining,initial-done);
  assert.deepEqual(numbers(q.stemEn.replace('six','6')),[initial,done,remaining]);
  for(const t of Object.values(key(q.id)))assert.deepEqual(numbers(t),[initial,done,remaining]);
  const r=items['3D1-LB03'];
  const [loss,exposure,misstated]=numbers(r.stemEn);
  assert.equal(loss+exposure,misstated);
  assert.deepEqual(numbers(r.stemZh).map(x=>x*1e4),[loss,exposure,misstated]);
  amount(r.id,loss);
  amount(r.id,exposure,1);
  matches(r.id,/已损失.*未来每年/,/loss.*annual exposure/i);
});

test('Temporary nonaudit duties cover the assignment plus twelve months after handover',()=>{
  const q=items['1A7-LT01'];
  assert.match(q.stemZh,/四月一日至六月三十日/);
  assert.match(q.stemEn,/April 1 through June 30/);
  matches(q.id,/四月一日至翌年六月三十日/,/April 1 through June 30 of the following year/);
  assert.match(q.explanationZh,/卸任后十二个月/);
});

test('Mandatory coverage leaves a shortfall in regional assurance hours',()=>{
  const q=items['3B2-C5'];
  for(const stem of [q.stemZh,q.stemEn])assert.deepEqual(numbers(stem),[900,300,400]);
  const [available,mandatory,minOther]=numbers(q.stemEn);
  assert.match(q.stemZh,/两项/);
  assert.match(q.stemEn,/Two high-risk/);
  const deficit=mandatory+2*minOther-available;
  for(const option of Object.values(key(q.id)))assert.deepEqual(numbers(option),[mandatory,deficit]);
  const r=items['3D8-C3'];
  for(const stem of [r.stemZh,r.stemEn]){
    const [n,blocked,bypassed]=numbers(stem);
    assert.equal(blocked+bypassed,n);
    assert.equal(bypassed/n,0.3);
  }
  matches(r.id,/记录.*讨论/,/record.*discuss/i);
});
