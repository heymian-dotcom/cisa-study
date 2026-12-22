// The account of the AI tutor. It belongs to this app alone: other apps under the same
// address have records, passkeys and keys of their own, and none of them is read here.
//
// The login of the AI tutor. The API keys are stored on this device only in encrypted
// form. Opening them takes a password and a passkey that takes part in the encryption
// (WebAuthn PRF). A passkey that cannot do that is refused: there is no weaker way in. There is no server: nobody can check a
// login from outside, so the protection is the encryption itself and not a screen.
//
// A random key encrypts the API keys ("box"). That key is wrapped by one made from the
// password and the passkey ("wrap"). While logged in, the opened keys stand in memory
// until the time without use is over. On an iPhone or iPad they also stand in the
// session store of this one tab, because iOS reloads apps in the background and keeps
// that store in memory. Browsers on a computer write it to disk, so there a reload ends
// the login.
(function(root){
  'use strict';
  const LOCK='cisa_ai_lock_v1',OPEN='cisa_ai_open_v1',ROUNDS=600000,SHORTEST=10,MINUTES=[10,30,120];
  const random=n=>root.crypto.getRandomValues(new Uint8Array(n));
  const b64=v=>{const a=new Uint8Array(v);let s='';for(const x of a)s+=String.fromCharCode(x);return btoa(s);};
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const read=(store,key)=>{try{return JSON.parse(root[store].getItem(key));}catch{return null;}};
  const text=v=>typeof v==='string'&&v.length>0;
  const sealed=v=>text(v?.iv)&&text(v?.ct);

  const texts={
    password:'密码不对，请再试一次。',
    short:`密码至少要 ${SHORTEST} 个字符。`,
    weak:'这个密码太容易猜到，请换一个。',
    cancel:'没有完成 passkey 验证。请再按一次，并用 Face ID、指纹或设备密码确认。',
    unfit:'这部设备或浏览器用不到 passkey。',
    secret:'这个 passkey 没有给出加密用的值。请用当初建立它的设备或钥匙串再试一次。',
    weakkey:'这个浏览器的 passkey 不能参与加密，做不到双重保护，所以没有建立账户。请改用 iPhone 的 Safari（iOS 18 或以上），或更新 Chrome、Edge 和 Windows。',
    storage:'这部设备的储存空间不足，未能保存。',
    broken:'保存的密钥已损坏，请重设后再贴一次。',
    closed:'已经上锁，请先登录。',
    code:'登录码不完整。请在原来的设备重新复制一次。',
    fixed:'这个账户的 passkey 只留在这部设备，登录码在别处打不开。请在 iPhone 注册，再用登录码登录这部设备。'
  };
  class LockError extends Error{constructor(kind,detail=''){super(texts[kind]);this.kind=kind;this.detail=String(detail).slice(0,200);}}

  // ---------- The record on this device ----------
  const record=()=>valid(read('localStorage',LOCK));
  function valid(r){
    if(r?.v!==1||r.mode!=='both'||![r.tag,r.salt].every(text)||!sealed(r.wrap)||!sealed(r.box)||
      !(Number.isInteger(r.rounds)&&r.rounds>=100000&&r.rounds<=5000000)||![r.id,r.prf].every(text))return null;
    return {...r,minutes:MINUTES.includes(r.minutes)?r.minutes:120,houses:Array.isArray(r.houses)?r.houses.filter(text):[]};
  }
  function write(r){
    try{
      const s=JSON.stringify(r);
      root.localStorage.setItem(LOCK,s);
      if(root.localStorage.getItem(LOCK)!==s)throw 0;
    }catch{throw new LockError('storage');}
  }

  // ---------- Logged in, in this tab ----------
  // "known" is whether this tab last saw a lock in the store.
  let live=null,noted=0,known=false;
  const watchers=[];
  const tell=why=>{for(const f of watchers)f(why);};
  const fresh=(s,r)=>!!r&&!!s&&s.tag===r.tag&&text(s.dek)&&s.until>Date.now()&&s.until-Date.now()<=r.minutes*6e4+2000&&!(r.shut>=s.born)&&s.keys&&typeof s.keys==='object';
  const mobile=()=>/iPhone|iPad|iPod/.test(root.navigator?.userAgent||'')||/Macintosh/.test(root.navigator?.userAgent||'')&&root.navigator.maxTouchPoints>1;
  function keep(){
    noted=Date.now();
    if(!mobile())return;
    try{root.sessionStorage.setItem(OPEN,JSON.stringify(live));}catch{}
  }
  function enter(r,dek,keys){live={born:Date.now(),tag:r.tag,dek:b64(dek),keys,until:Date.now()+r.minutes*6e4};keep();}
  function shut(why='shut'){
    const was=!!live;
    live=null;
    try{root.sessionStorage.removeItem(OPEN);}catch{}
    if(was)tell(why);
  }
  function check(){
    if(live&&!fresh(live,record()))shut('late');
    return !!live;
  }
  // Any tap or key counts as use, and so does every request.
  function touch(){
    if(!live||!check())return;
    live.until=Date.now()+record().minutes*6e4;
    if(Date.now()-noted>20000)keep();
  }
  function reload(){
    const s=mobile()?read('sessionStorage',OPEN):null;
    live=fresh(s,record())?s:null;
    // What is out of date, or stands where it should not, goes at once.
    if(!live)try{root.sessionStorage.removeItem(OPEN);}catch{}
    known=!!record();
  }
  const state=()=>check()?'open':record()?'locked':'new';

  // ---------- Encryption ----------
  const subtle=()=>{if(!root.crypto?.subtle)throw new LockError('unfit');return root.crypto.subtle;};
  const aes=(raw,use)=>subtle().importKey('raw',raw,'AES-GCM',false,use);
  const mark=(tag,part)=>new TextEncoder().encode('cisa-ai-lock v1 '+part+' '+tag);
  async function seal(key,data,tag,part){
    const iv=random(12);
    return {iv:b64(iv),ct:b64(await subtle().encrypt({name:'AES-GCM',iv,additionalData:mark(tag,part)},key,data))};
  }
  const unseal=async(key,v,tag,part)=>new Uint8Array(await subtle().decrypt({name:'AES-GCM',iv:bytes(v.iv),additionalData:mark(tag,part)},key,bytes(v.ct)));
  // Both parts are needed: the slow hash of the password and the value of the passkey.
  async function wrapper(password,{salt,rounds,mode},secret){
    const s=subtle(),base=await s.importKey('raw',new TextEncoder().encode(password.normalize('NFKC')),'PBKDF2',false,['deriveBits']);
    const slow=new Uint8Array(await s.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:rounds},base,256));
    const both=new Uint8Array(slow.length+(secret?.length||0));
    both.set(slow);if(secret)both.set(secret,slow.length);
    const mix=await s.importKey('raw',both,'HKDF',false,['deriveKey']);
    return s.deriveKey({name:'HKDF',hash:'SHA-256',salt:bytes(salt),info:new TextEncoder().encode('cisa-ai-lock v1 '+mode)},mix,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  const box=async(r,dek)=>{
    try{return JSON.parse(new TextDecoder().decode(await unseal(await aes(dek,['decrypt']),r.box,r.tag,'box')));}
    catch(e){throw new LockError('broken',e.name);}
  };
  const fill=async(tag,dek,keys)=>seal(await aes(dek,['encrypt']),new TextEncoder().encode(JSON.stringify(keys)),tag,'box');

  // ---------- The passkey ----------
  // Safari shows its sheet only for a tap, so these calls come first in the handler,
  // before anything is awaited.
  const fits=()=>!!(root.PublicKeyCredential&&root.navigator?.credentials?.create);
  const refused=e=>new LockError(e?.name==='NotAllowedError'||e?.name==='AbortError'?'cancel':'unfit',e?.name);
  function use(r){
    return root.navigator.credentials.get({publicKey:{challenge:random(32),timeout:120000,userVerification:'required',
      allowCredentials:[{type:'public-key',id:bytes(r.id),...(r.transports?.length?{transports:r.transports}:{})}],
      extensions:{prf:{eval:{first:bytes(r.prf)}}}}});
  }
  const secretOf=c=>{const v=c.getClientExtensionResults?.().prf?.results?.first;return !v?null:ArrayBuffer.isView(v)?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):new Uint8Array(v);};

  function tooWeak(password){
    const p=password.normalize('NFKC');
    if([...p].length<SHORTEST)return 'short';
    if(new Set(p).size<5||/^(?:0123456789|1234567890|password|qwertyuiop)/i.test(p))return 'weak';
    return '';
  }
  // Step 1 of setting up. Nothing is stored yet.
  async function make(password){
    const bad=tooWeak(password);
    if(bad)throw new LockError(bad);
    if(!fits())throw new LockError('unfit');
    // The time tells two passkeys of one day apart in the system's list.
    const now=new Date(),two=n=>String(n).padStart(2,'0'),name='CISA AI · '+[now.getFullYear(),two(now.getMonth()+1),two(now.getDate())].join('-')+' '+two(now.getHours())+':'+two(now.getMinutes())+':'+two(now.getSeconds());
    let c;
    try{
      c=await root.navigator.credentials.create({publicKey:{challenge:random(32),timeout:120000,attestation:'none',
        rp:{name:'CISA 备考通'},user:{id:random(16),name,displayName:name},
        pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
        // A phone keeps it in its own keychain. A computer may also offer the phone.
        authenticatorSelection:{...(mobile()&&{authenticatorAttachment:'platform'}),residentKey:'required',requireResidentKey:true,userVerification:'required'},extensions:{prf:{}}}});
    }catch(e){throw refused(e);}
    // Bit 3 of the flags: whether this passkey may travel to the owner's other devices.
    let moves=true;
    try{moves=!!(new Uint8Array(c.response.getAuthenticatorData())[32]&8);}catch{}
    return {password,name,moves,id:b64(c.rawId),transports:c.response.getTransports?.()||[],prf:b64(random(32))};
  }
  // Step 2 logs in once with the new passkey. Only a login that works is stored.
  async function finish(draft,old={}){
    let c;
    try{c=await use(draft);}catch(e){throw refused(e);}
    const secret=secretOf(c);
    if(!secret)throw new LockError('weakkey');
    return store(draft.password,draft,secret,old);
  }
  async function store(password,{id,name,moves,transports,prf},secret,old){
    // While logged in this only changes the login, and the stored keys stay. A lock that
    // is closed, or that another tab has just made, is never written over.
    const before=record(),same=()=>{const r=record();return before?!!r&&r.tag===before.tag&&check():!r;};
    if(!same())throw new LockError('closed');
    // A new data key as well, so that no copy of the old lock opens what comes later.
    const dek=random(32),keys=before?await box(before,bytes(live.dek)):old;
    const r={v:1,tag:b64(random(12)),mode:'both',moves,salt:b64(random(16)),rounds:ROUNDS,minutes:before?.minutes||120,made:Date.now(),houses:Object.keys(keys),
      id,name,transports,prf};
    const outer=await wrapper(password,r,secret);
    r.wrap=await seal(outer,dek,r.tag,'wrap');r.box=await fill(r.tag,dek,keys);
    const back=await unseal(outer,r.wrap,r.tag,'wrap');
    if(b64(back)!==b64(dek)||JSON.stringify(await box(r,back))!==JSON.stringify(keys))throw new LockError('broken');
    if(!same())throw new LockError('closed');
    write(r);known=true;
    enter(r,dek,keys);tell('open');
  }

  // ---------- Log in and change ----------
  async function open(password,brought=null){
    const r=brought?valid(brought):record();
    if(!r)throw new LockError('broken');
    if(!fits())throw new LockError('unfit');
    let c;
    try{c=await use(r);}catch(e){throw refused(e);}
    const secret=secretOf(c);
    if(!secret)throw new LockError('secret');
    const outer=await wrapper(password,r,secret);
    let dek;
    try{dek=await unseal(outer,r.wrap,r.tag,'wrap');}catch{throw new LockError('password');}
    const keys=await box(r,dek);
    if(brought){live=null;write(brought);known=true;}
    enter(r,dek,keys);tell('open');
  }
  // ---------- Another device ----------
  // The login code is the encrypted record itself. It opens only with the password and
  // the passkey, which the keychain of the owner carries to the other device. For a
  // passkey that cannot leave this device it would be of no use, so then there is none.
  const HEAD='CISA-AI-1.',PARTS=['v','tag','mode','salt','rounds','minutes','made','houses','id','name','transports','prf','wrap','box'];
  const packed=v=>b64(new TextEncoder().encode(JSON.stringify(v))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  function code(){
    const r=record();
    if(!r||!check())throw new LockError('closed');
    if(r.moves===false)throw new LockError('fixed');
    return HEAD+packed(Object.fromEntries(PARTS.filter(k=>k in r).map(k=>[k,r[k]])));
  }
  // A code is only looked at here. It is stored once it has been opened.
  function readCode(value){
    const s=String(value||'').replace(/\s/g,''),at=s.indexOf(HEAD);
    try{
      const v=JSON.parse(new TextDecoder().decode(bytes(s.slice(at+HEAD.length).replace(/-/g,'+').replace(/_/g,'/')))),r=at>=0?valid(v):null;
      if(r)return Object.fromEntries(PARTS.filter(k=>k in v).map(k=>[k,v[k]]));
    }catch{}
    throw new LockError('code');
  }
  // Whoever opens the code owns it, so it may take the place of an older copy here.
  const join=(value,password)=>{let r;try{r=readCode(value);}catch(e){return Promise.reject(e);}return open(password,r);};
  // Changes run one after the other and start from what is stored, so that another tab
  // cannot be undone.
  let line=Promise.resolve();
  function change(edit){
    const job=line.then(async()=>{
      const r=record();
      if(!check()||!r)throw new LockError('closed');
      const dek=bytes(live.dek),keys=await box(r,dek);
      edit(keys);
      write({...r,box:await fill(r.tag,dek,keys),houses:Object.keys(keys)});
      if(live)live.keys=keys,keep();
    });
    line=job.catch(()=>{});
    return job;
  }
  function setMinutes(n){
    const r=record();
    if(!r||!check()||!MINUTES.includes(n))return;
    write({...r,minutes:n});
    live.until=Date.now()+n*6e4;keep();
  }
  function drop(){
    try{root.localStorage.removeItem(LOCK);}catch{}
    known=false;
    shut('drop');
  }

  reload();
  root.addEventListener?.('storage',async e=>{
    if(e.key!==LOCK&&e.key!==null)return;
    const r=record(),was=known;
    known=!!r;
    // A form that is waiting here must follow a login made or removed in another tab.
    if(!live){if(was!==known)tell('other');return;}
    if(!r||r.tag!==live.tag)return shut('drop');
    live.until=Math.min(live.until,Date.now()+r.minutes*6e4);
    if(!fresh(live,r))return shut('late');
    try{const keys=await box(r,bytes(live.dek));if(live){live.keys=keys;keep();tell('open');}}catch{shut('drop');}
  });
  // Locking by hand counts for every tab.
  let others=null;
  if(root.document&&root.BroadcastChannel){others=new root.BroadcastChannel('cisa-ai-lock');others.onmessage=()=>shut();}
  // Also for a tab that the phone has put away: it finds the time of locking in the record.
  const shutAll=()=>{
    const r=live&&record();
    if(r)try{write({...r,shut:Date.now()});}catch{}
    shut();others?.postMessage('shut');
  };
  if(root.document){
    for(const name of ['pointerdown','keydown'])root.document.addEventListener(name,touch,{capture:true,passive:true});
    root.document.addEventListener('visibilitychange',()=>{if(!root.document.hidden)check();});
    root.setInterval(check,15000);
  }

  const StudyLock={state,code,readCode,join,make,finish,open,shut:shutAll,change,drop,touch,check,reload,setMinutes,tooWeak,fits,LockError,
    keys:()=>check()?live.keys:{},info(){const r=record();return r&&{moves:r.moves!==false,minutes:r.minutes,houses:r.houses,name:text(r.name)?r.name:''};},mobile,
    watch(f){watchers.push(f);},MINUTES,SHORTEST,LOCK,OPEN};
  if(typeof module!=='undefined')module.exports=StudyLock;
  root.StudyLock=StudyLock;
})(typeof window==='undefined'?globalThis:window);
