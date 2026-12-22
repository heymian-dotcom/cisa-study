
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const types = {
  '.html':'text/html', '.webmanifest':'application/manifest+json', '.js':'application/javascript',
  '.css':'text/css', '.png':'image/png',
};
const release6 = '73bc7476992f54998fb3d7b1918bfdabadf352b8';
const prefix = '/cia-study/';

async function serve() {
  const state = { old: false, block: '', corrupt:'', revision:'', log: [] };
  const server = http.createServer((req,res) => {
    const url = new URL(req.url,'http://localhost');
    const file = url.pathname.slice(prefix.length) || 'index.html';
    if (!url.pathname.startsWith(prefix) || file.includes('..') ||
      !/^[\w/.-]+$/.test(file) || !types[path.extname(file)] ||
      !fs.existsSync(path.join(root,file))) {
      return res.writeHead(404).end();
    }
    state.log.push(file);
    if (file===state.block) return res.writeHead(503).end();
    const old = state.old && ['index.html', 'sw.js', 'manifest.webmanifest'].includes(file);
    const data = old ? execFileSync('git',['show',release6+':'+file],{cwd:root,maxBuffer:4e6}) :
      fs.readFileSync(path.join(root,file));
    res.writeHead(200,{'Content-Type':types[path.extname(file)]+'; charset=utf-8','Cache-Control':'no-cache'});
    if(!old && file==='sw.js' && state.revision){
      res.end(data.toString('utf8').replace(/const REVISION = '[^']+';/,"const REVISION = '"+state.revision+"';"));
    } else if(file===state.corrupt) res.end('/* wrong revision */');
    else res.end(data);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  state.base = 'http://127.0.0.1:'+server.address().port+prefix;
  state.close = async () => {
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  };
  return state;
}

async function launch(){
  return chromium.launch({executablePath: process.env.CHROME || '/usr/bin/chromium',args:['--no-sandbox']});
}
async function withSite(task) {
  const site=await serve();
  const browser=await launch();
  try {await task(browser,site);}
  finally {await browser.close();await site.close();}
}
module.exports={launch,serve,withSite};
