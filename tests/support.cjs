'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),prefix='/cisa-study/';
const types={'.html':'text/html','.webmanifest':'application/manifest+json','.js':'application/javascript','.css':'text/css','.png':'image/png'};
async function serve(){
  const state={block:'',corrupt:'',revision:''};
  const server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost'),file=url.pathname.slice(prefix.length)||'index.html';
    if(!url.pathname.startsWith(prefix)||file.includes('..')||!types[path.extname(file)]||!fs.existsSync(path.join(root,file)))return res.writeHead(404).end();
    if(file===state.block)return res.writeHead(503).end();
    const data=fs.readFileSync(path.join(root,file));
    res.writeHead(200,{'Content-Type':types[path.extname(file)]+'; charset=utf-8','Cache-Control':'no-cache'});
    if(file==='sw.js'&&state.revision)res.end(data.toString('utf8').replace(/const REVISION = '[^']+';/,"const REVISION = '"+state.revision+"';"));
    else if(file==='index.html'&&state.edit)res.end(state.edit(data.toString('utf8')));
    else if(file===state.corrupt)res.end('/* wrong revision */');
    else res.end(data);
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  state.base='http://127.0.0.1:'+server.address().port+prefix;
  state.close=async()=>{server.closeAllConnections();await new Promise(done=>server.close(done));};
  return state;
}
async function withSite(task){
  const site=await serve();
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
  try{await task(browser,site);}
  finally{await browser.close();await site.close();}
}
module.exports={serve,withSite};
