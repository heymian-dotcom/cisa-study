'use strict';
// Just after a release a browser can combine the previous front page with the
// new files. The page must recover by itself, once, and keep what was saved.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const page=fs.readFileSync(path.join(root,'index.html'),'utf8'),old=page.replace(/(exam\.js\?v=)[a-f0-9]+" integrity="sha256-[^"]+"/,'$1'+'0'.repeat(16)+'" integrity="sha256-'+'A'.repeat(43)+'="');
assert.notEqual(old,page);
let healed=true;const asked=[];
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://x'),name=url.pathname.replace('/cisa-study/','')||'index.html',file=path.join(root,name);
  if(!file.startsWith(root)||!fs.existsSync(file))return res.writeHead(404).end();
  res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');
  if(name==='index.html'&&!url.searchParams.has('shell')){asked.push(url.search);return res.end(url.searchParams.has('fresh')&&healed?page:old);}
  res.end(fs.readFileSync(file));
}).listen(0,async()=>{
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try{
    const {defaultBrowserType,...phone}=devices['iPhone 14'],base='http://127.0.0.1:'+server.address().port+'/cisa-study/';
    const open=async()=>{const p=await(await browser.newContext({...phone,serviceWorkers:'block'})).newPage();return p;};
    let p=await open();
    await p.addInitScript(()=>{localStorage.probe||='kept';});
    await p.goto(base+'#/learn/1A1');await p.waitForSelector('#view .lesson',{timeout:9000});
    assert.equal(asked.length,2);assert.match(asked[1],/^\?fresh=\d+$/);
    assert.equal(new URL(p.url()).search,'');assert.equal(new URL(p.url()).hash,'#/learn/1A1');
    assert.equal(await p.evaluate(()=>localStorage.probe),'kept');
    console.log('OK an outdated front page recovers by itself');
    // If the files stay wrong, it asks once and then explains, without a loop.
    healed=false;asked.length=0;p=await open();
    await p.goto(base);await p.waitForSelector('#boot-error',{timeout:9000});await p.waitForTimeout(700);
    assert.equal(asked.length,2);
    healed=true;await p.locator('#boot-retry').tap();await p.waitForSelector('#coach',{timeout:9000});
    console.log('OK a lasting fault shows the message and the button works');
  }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();server.close();}
});
