
'use strict';
// Keep the offline shell in sync with the static page, without a build system.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name));
const before=read('index.html').toString('utf8');
const digest=body=>createHash('sha256').update(body).digest();
const check=process.argv.includes('--check');
// First contact with Pages can predate installation of a service worker. Give
// scripts/styles content-specific URLs and check them on that first visit too.
const tagged=before.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)="\.\/)([^"?]+\.(?:css|js))(?:\?v=[a-f0-9]+)?"(?: integrity="[^"]*")?/g,
  (tag,prefix,name)=>{
    const sum=digest(read(name));
    return prefix+name+'?v='+sum.toString('hex').slice(0,16)+'" integrity="sha256-'+sum.toString('base64')+'"';
  });
// Include inline HTML, layout and storage code in the version reported to an
// open page. The stamp itself is normalized to avoid a circular digest.
const stamp=/<meta name="cia-build" content="[^"]+" \/>/;
if(!stamp.test(tagged))throw Error('Missing HTML build stamp');
const mark=id=>'<meta name="cia-build" content="'+id+'" />';
const build=digest(tagged.replace(stamp,mark('development'))).toString('hex').slice(0,16);
const html=tagged.replace(stamp,mark(build));
if(html!==before){
  if(check)throw Error('Stale asset URLs or integrity. Run node scripts/release.cjs');
  fs.writeFileSync(path.join(root,'index.html'),html);
}
const assets=new Set(['index.html','manifest.webmanifest']);
for(const m of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="\.\/([^"?]+)(?:\?[^"]*)?"/g)) assets.add(m[1]);
for(const {src} of JSON.parse(read('manifest.webmanifest')).icons) assets.add(src.replace(/^\.\//,''));
const files=[...assets].sort();
const integrity=Object.fromEntries(files.map(name=>[name,'sha256-'+createHash('sha256').update(read(name)).digest('base64')]));
const worker=read('sw.js').toString('utf8');
const template=worker
  .replace(/^const UI_BUILD = .*;$/m, "const UI_BUILD = '"+build+"';")
  .replace(/^const ASSETS = .*;$/m, 'const ASSETS = '+ JSON.stringify(integrity)+';')
  .replace(/^const REVISION = .*;$/m, "const REVISION = 'development';");
const hash=createHash('sha256').update(template);
if (!files.includes('exam.js') || !files.includes('bank/reinforcement.js')) throw Error('Incomplete offline shell');
const id=hash.digest('hex').slice(0,16);
const output=template.replace("const REVISION = 'development';","const REVISION = '"+id+"';");
if (check) {
  if(output!==worker)throw Error('Stale sw.js. Run node scripts/release.cjs');
} else if(output!==worker) fs.writeFileSync(path.join(root,'sw.js'),output);
console.log('Offline version '+id+' · '+files.length+' files');
