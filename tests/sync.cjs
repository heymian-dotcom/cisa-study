'use strict';
// Fake GitHub API in an isolated browser. Never send any credential or test data.
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
const file='cisa-study-sync-v1.json';
const stub='local-mock-value-for-study-tests';
withSite(async(browser,site)=>{
  const ctx=await browser.newContext({serviceWorkers:'block'});
  const p=await ctx.newPage();
  const errors=[],posted=[];
  p.on('pageerror',e=>errors.push(e.message));
  const open={id:'open',public:true,files:{[file]:{}}};
  let saved=null,publicNow=false,damaged=false,requests=0;
  await ctx.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if (req.url().startsWith(site.base)) return route.continue();
    if(url.origin!=='https://api.github.com') {errors.push('Unexpected origin '+url.origin);return route.abort();}
    const respond=json=>route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
    if(req.method()==='OPTIONS') return route.fulfill({status:204,headers:{
      'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS'
    }});
    requests++;
    const path=req.method()+' '+url.pathname;
    if(path==='GET /gists') return respond(saved?[open,saved]:[open]);
    if(path==='GET /gists/secret') return respond({...saved,public:publicNow,...(damaged?{files:{}}:{})});
    if(path==='POST /gists'||path==='PATCH /gists/secret'){
      posted.push(req.postDataJSON());
      saved={...saved,...req.postDataJSON(),id:'secret'};
      return respond(saved);
    }
    errors.push(path);
    return route.abort();
  });
  await p.goto(site.base);
  await p.waitForSelector('#coach');
  assert.equal(requests,0);
  const connected=await p.evaluate(async token=>{
    CISA.recordAnswer('1A1-01',CISA.Q_MAP['1A1-01'].answer);
    const r=await CISA.enableGitHubSync(token);
    return [r.ok,r.error?.message];
  },stub);
  assert.ok(connected[0],connected[1]);
  assert.equal(posted.length,1);
  assert.equal(saved.public,false);
  const read=()=>JSON.parse(saved.files[file].content).data;
  assert.equal(read().qStats['1A1-01'].correct,1);
  const remote=read();
  remote.lessonsDone['2A2']=Date.now();
  remote.exposed['3B4-C1']=Date.now();
  remote.qStats['1A1-01'].reason=4;
  remote.qStats['1A1-01'].reasonAt=Date.now();
  saved.files[file].content=JSON.stringify({data:remote});
  const merged=await p.evaluate(async()=>{
    CISA.recordAnswer('1A1-02',CISA.Q_MAP['1A1-02'].answer);
    const result=await CISA.syncNow({manual:true});
    return {st:CISA.state,result};
  });
  assert.equal(merged.result.ok,true);
  assert.equal(merged.st.lessonsDone['2A2'],remote.lessonsDone['2A2']);
  assert.equal(merged.st.qStats['1A1-01'].reason,4);
  assert.equal(merged.st.exposed['3B4-C1'],remote.exposed['3B4-C1']);
  assert.equal(read().qStats['1A1-02'].correct,1);
  assert.equal(posted.length,2);
  assert.equal(JSON.stringify(posted).includes(stub),false);
  assert.equal(JSON.stringify(merged.st).includes(stub),false);
  publicNow=true;
  const push=()=>p.evaluate(async()=>{CISA.recordAnswer('1A1-03',0);return (await CISA.syncNow({manual:true})).ok;});
  assert.equal(await push(),false);
  publicNow=false;damaged=true;
  assert.equal(await push(),false);
  assert.equal(posted.length,2);
  damaged=false;
  const before=requests;
  await p.evaluate(()=>CISA.go('#/practice?mode=mock&paper=A'));
  await p.locator('#start-mock').click();
  assert.equal(await p.evaluate(async()=>(await CISA.syncNow()).reason),'exam');
  assert.equal(requests,before);
  await p.locator('#m-quit').click();
  await p.locator('#mq-yes').click();
  await p.evaluate(()=>CISA.disableCloudSync());
  assert.equal(await p.evaluate(token=>JSON.stringify(localStorage).includes(token),stub),false);
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('OK mocked Gist merge, no public/corrupt writes, no token in saved study data, no draft sync');
});
