'use strict';
// The account: password and passkey together, the login code for another device, and
// that this app keeps to its own records. The passkeys stand in a small keychain.
const assert=require('node:assert/strict'),test=require('node:test'),{webcrypto:crypto,createHmac,randomBytes}=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../lock.js','utf8'),PASS='four odd words here',KEY='sk-proj-'+'a1B2'.repeat(12);
const store=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),map:m};};
/** Passkeys that follow the owner to every device, as iCloud Keychain does. */
function keychain({prf=true,moves=true}={}){
  const keys=new Map(),log=[];
  return {keys,log,credentials:{
    async create({publicKey:o}){const id=randomBytes(16);keys.set(id.toString('base64'),randomBytes(32));log.push(o);return {rawId:id,response:{getTransports:()=>['internal','hybrid'],getAuthenticatorData(){const a=new Uint8Array(37);a[32]=0x45|(moves?8:0);return a.buffer;}},getClientExtensionResults:()=>({prf:{enabled:prf}})};},
    async get({publicKey:o}){
      const id=Buffer.from(o.allowCredentials[0].id).toString('base64'),k=keys.get(id);log.push(o);
      if(!k)throw Object.assign(Error('x'),{name:'NotAllowedError'});
      return {getClientExtensionResults:()=>prf?{prf:{results:{first:createHmac('sha256',k).update(Buffer.from(o.extensions.prf.eval.first)).digest()}}}:{}};
    }}};
}
function device(chain,{ua='iPhone',local=store(),session=store()}={}){
  const root={crypto,btoa,atob,TextEncoder,TextDecoder,localStorage:local,sessionStorage:session,PublicKeyCredential:function(){},navigator:{userAgent:ua,credentials:chain?.credentials}};
  root.window=root;vm.runInNewContext(source,Object.assign(root,{Uint8Array,ArrayBuffer,Object,JSON,Error,Date,Promise,Set,Map,String,Number}));
  return {L:root.StudyLock,local,session,reload:()=>device(chain,{ua,local,session})};
}
const kind=async p=>{try{await p;}catch(e){return e.kind;}return 'none';};
async function registered(chain,o){const d=device(chain,o);await d.L.finish(await d.L.make(PASS));await d.L.change(k=>{k.openai={key:KEY,route:'',at:1};});return d;}

test('one registration, then only the password and the passkey on any other device',async()=>{
  const chain=keychain(),phone=await registered(chain),code=phone.L.code();
  assert.ok(!code.includes('sk-')&&!Buffer.from(code.split('.')[1],'base64url').toString().includes(KEY),'the code holds no readable key');
  const other=device(chain);assert.equal(other.L.state(),'new');
  await other.L.join(' '+code.slice(0,80)+'\n'+code.slice(80)+' ',PASS);
  assert.equal(other.L.keys().openai.key,KEY);other.L.shut();assert.equal(other.L.state(),'locked');assert.deepEqual({...other.L.keys()},{});
  // From now on no code and no key.
  await other.L.open(PASS);assert.equal(other.L.keys().openai.key,KEY);assert.equal(other.L.code(),code,'and it can be passed on');
});
test('this app keeps to its own records',async()=>{
  const local=store(),session=store(),before=[['cia_ai_lock_v1','{"v":1}'],['cia_ai_v1','{"a":1}'],['cia_ai_open_v1','x']];
  for(const [k,v] of before){local.setItem(k,v);session.setItem(k,v);}
  const seen=[];for(const s of [local,session])for(const f of ['getItem','setItem','removeItem']){const real=s[f];s[f]=(k,...a)=>{seen.push(k);return real(k,...a);};}
  const chain=keychain(),d=await registered(chain,{local,session});d.L.shut();await d.L.open(PASS);d.L.drop();
  assert.ok(seen.length&&seen.every(k=>/^cisa_ai_(lock|open)_v1$/.test(k)),[...new Set(seen)].join());
  for(const [k,v] of before)assert.equal(local.map.get(k),v);
  assert.ok(!/cia[_-]/i.test(source));for(const f of ['ai.js','openai.js','tutor.js','teaching.js','talk.js'])assert.ok(!/cia_ai|cia-ai/.test(fs.readFileSync(__dirname+'/../'+f,'utf8')),f);
  assert.match(chain.log[0].rp.name,/CISA/);assert.match(chain.log[0].user.name,/^CISA AI/);
});
test('neither the password nor the passkey is enough',async()=>{
  const chain=keychain(),d=await registered(chain),code=d.L.code();d.L.shut();
  assert.equal(await kind(d.L.open('four odd words herf')),'password');assert.equal(d.L.state(),'locked');
  const stranger=device(keychain());assert.equal(await kind(stranger.L.join(code,PASS)),'cancel');assert.equal(stranger.L.state(),'new','nothing is stored');
  // Another passkey under the same id gives another value.
  const forged=keychain();for(const id of chain.keys.keys())forged.keys.set(id,randomBytes(32));
  assert.equal(await kind(device(forged).L.join(code,PASS)),'password');
  assert.ok(chain.log.filter(o=>o.allowCredentials).every(o=>o.userVerification==='required'));
});
test('a damaged, foreign or changed code is refused and changes nothing',async()=>{
  const chain=keychain(),d=await registered(chain),code=d.L.code(),other=device(chain);
  for(const bad of ['','abc',code.slice(0,-40),code.replace('CISA-AI-1.','CIA-AI-1.'),'CISA-AI-1.e30'])assert.equal(await kind(other.L.join(bad,PASS)),'code',bad.slice(0,20));
  const inside=JSON.parse(Buffer.from(code.split('.')[1],'base64url')),pack=v=>'CISA-AI-1.'+Buffer.from(JSON.stringify(v)).toString('base64url');
  assert.equal(await kind(other.L.join(pack({...inside,mode:'password'}),PASS)),'code','it cannot be made to skip the passkey');
  assert.equal(await kind(other.L.join(pack({...inside,rounds:1}),PASS)),'code');
  assert.equal(await kind(other.L.join(pack({...inside,tag:inside.salt}),PASS)),'password');
  assert.equal(await kind(other.L.join(pack({...inside,box:inside.wrap}),PASS)),'broken');
  assert.equal(other.L.state(),'new');assert.equal(other.local.map.size,0);
});
test('a newer code takes the place of the old account on that device, a wrong one does not',async()=>{
  const chain=keychain(),phone=await registered(chain),pc=device(chain,{ua:'Windows'});await pc.L.join(phone.L.code(),PASS);
  await phone.L.finish(await phone.L.make('another set of words'));await phone.L.change(k=>{k.openai.key=KEY+'NEW';});
  const next=phone.L.code();pc.L.shut();
  assert.equal(await kind(pc.L.join(next,PASS)),'password');await pc.L.open(PASS);assert.equal(pc.L.keys().openai.key,KEY,'the old account still stands');
  await pc.L.join(next,'another set of words');assert.equal(pc.L.keys().openai.key,KEY+'NEW');pc.L.shut();assert.equal(await kind(pc.L.open(PASS)),'password');
});
test('there is no weaker way in: a passkey that cannot encrypt makes no account',async()=>{
  const d=device(keychain({prf:false})),draft=await d.L.make(PASS);assert.equal(await kind(d.L.finish(draft)),'weakkey');assert.equal(d.L.state(),'new');assert.equal(d.local.map.size,0);assert.equal(d.L.plain,undefined);
  const good=await registered(keychain());for(const mode of ['gate','password']){good.local.setItem('cisa_ai_lock_v1',JSON.stringify({...JSON.parse(good.local.map.get('cisa_ai_lock_v1')),mode}));assert.equal(good.reload().L.state(),'new');}
});
test('a passkey that stays on this device says so before it is used, and gives no code',async()=>{
  const chain=keychain({moves:false}),d=device(chain,{ua:'Windows'}),draft=await d.L.make(PASS);assert.equal(draft.moves,false);
  await d.L.finish(draft);assert.equal(d.L.info().moves,false);assert.throws(()=>d.L.code(),{kind:'fixed'});
  assert.equal((await device(keychain()).L.make(PASS)).moves,true);
});
test('locking by hand reaches a tab the phone has put away, and a shorter time reaches every tab',async()=>{
  const chain=keychain(),one=await registered(chain),two=device(chain,{local:one.local});await two.L.open(PASS);await new Promise(r=>setTimeout(r,5));
  one.L.shut();assert.equal(two.reload().L.state(),'locked');assert.equal(two.L.state(),'locked');
  await new Promise(r=>setTimeout(r,5));await two.L.open(PASS);assert.equal(two.reload().L.state(),'open','and it opens again');
});
test('it locks by itself, and a reload keeps it open only on a phone',async()=>{
  const chain=keychain(),phone=await registered(chain),pc=await registered(chain,{ua:'Windows'});
  assert.equal(phone.reload().L.state(),'open');assert.equal(pc.reload().L.state(),'locked');assert.ok(!pc.session.map.size);
  const real=Date.now;try{Date.now=()=>real()+121*60000;assert.equal(phone.L.state(),'locked');assert.equal(phone.session.map.size,0);assert.equal(phone.reload().L.state(),'locked');}finally{Date.now=real;}
  assert.ok(![...phone.local.map.values()].join().includes('sk-'));
});
test('weak passwords are refused before a passkey is made',async()=>{
  const chain=keychain(),d=device(chain);
  assert.equal(await kind(d.L.make('short')),'short');assert.equal(await kind(d.L.make('aaaaaaaaaaaaaa')),'weak');assert.equal(await kind(d.L.make('password12345')),'weak');assert.equal(chain.keys.size,0);
});
