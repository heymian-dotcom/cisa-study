// Question counts. Papers A to E each hold 150 items in the official domain proportions.
const S=require('./syllabus.json'),fs=require('fs'),out={};
S.modules.forEach((m,mi)=>{
  const n=m.weight*1.5,k=m.topics.length,base=Math.floor(n/k),extra=n-base*k;
  m.topics.forEach(([id],i)=>{out[id]={daily:12,T:1};});
  ['A','B','C','D','E'].forEach((f,fi)=>m.topics.forEach(([id],i)=>{out[id][f]=base+((i-fi*extra%k+k*9)%k<extra?1:0);}));
});
fs.writeFileSync(__dirname+'/plan.json',JSON.stringify(out));
const sum=f=>Object.values(out).reduce((a,x)=>a+x[f],0);
console.log(['daily','T','A','B','C','D','E'].map(f=>f+' '+sum(f)).join(', '));
console.log(Object.entries(out).map(([k,v])=>k+':'+v.A+v.B+v.C+v.D+v.E).join(' '));
