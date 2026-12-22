// The private AI service, seen from the browser. Everything here is inert until
// the owner signs in on this device: visitors to the public site see no AI.
//
// Each browser makes a signing key that cannot be exported. It lives in
// IndexedDB and signs every request, so there is no token that could be copied.
//
// A phone cuts every connection when its screen locks. Long work therefore runs
// on the service under a name chosen here, and is picked up again by that name.
window.StudyAI=(()=>{
  'use strict';
  // Address of the owner's service. It is not a secret: the lock is on the service.
  const SERVICE='';
  const KEY='cisa_ai',RP=location.hostname,local=/^(localhost|127\.0\.0\.1)$/.test(RP);
  const enc=new TextEncoder();
  const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const raw=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const hash=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',typeof x==='string'?enc.encode(x):x));
  const hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
  // claude.ai shows this app in a frame that may not reach other servers.
  const possible=!window.claude&&!!(window.PublicKeyCredential&&crypto.subtle&&window.indexedDB);

  let saved={};
  try{saved=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
  if(typeof saved!=='object'||Array.isArray(saved))saved={};
  const keep=change=>{Object.assign(saved,change);try{localStorage.setItem(KEY,JSON.stringify(saved));}catch{}};
  const goodHost=h=>/^cisa-ai-[a-z0-9.-]+\.run\.app$/.test(h)||local&&/^(localhost|127\.0\.0\.1):\d+$/.test(h);
  const cleanHost=h=>String(h||'').normalize('NFKC').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
  // Once an address is built in, nothing typed or stored can point elsewhere.
  const host=()=>SERVICE||(goodHost(saved.host)?saved.host:'');
  const base=()=>(local&&!host().endsWith('run.app')?'http://':'https://')+host();

  const messages={
    signin:'登录已到期，请重新登录。',openai_cap:'已到你在 OpenAI 设定的用量上限，请到 OpenAI 网站调高。',voice_busy:'已有两个对话在进行，请先结束一个。',storage:'这台装置存不下，可以先听，或删除旧的声音课。',passkey_have:'这台装置或同一个钥匙圈已经登记过，不用再登记。',
    login:'登录失败。请检查密码，并使用已登记的 passkey。',locked:'密码错太多次，15 分钟后再试。',
    slow_down:'太频密了，等一分钟再试。',expired:'等得太久，请再按一次。',code:'设定码不对、已用过或已过期。请在 Cloud Shell 重新取得。',passkey:'未能登记 passkey，请再试一次。',
    confirm:'请先再次确认身份。',last_passkey:'这是最后一个 passkey，不能删除。',too_many:'最多登记 8 个 passkey。',
    password_short:'密码至少要 12 个字符。',password_long:'密码太长。',password_simple:'密码太简单，请多用几种字符。',password_common:'密码太常见，请换一个。',
    day_limit:'今天的用量已到上限，明天自动恢复。',month_limit:'本月用量已到上限。',
    openai_region:'OpenAI 拒绝了后台所在的地区。',openai_quota:'OpenAI 账户没有余额，请到 OpenAI 网站充值。',openai_key:'OpenAI 密钥无效，请用安装程序的 --key 更换。',
    openai_model:'这个 OpenAI 账户还不能使用所需的模型。',openai_denied:'OpenAI 拒绝了请求，请检查密钥的权限。',openai_busy:'OpenAI 太忙，稍等一会再试。',openai_down:'连不上 OpenAI，稍后再试。',
    openai_refused:'模型没有回答这个要求，请换个说法。',openai_cut:'回答没有写完，请再试一次。',too_long:'内容太长，请缩短再试。',openai_too_long:'内容太长，请缩短再试。',
    no_questions:'这次写的题都没有通过复核，请再试一次。',misread:'这一段读得不准，请再试一次。',too_big:'文件太大。',audio_type:'这个录音格式不支持。',image_type:'只支持照片或截图。',
    vault_full:'记录已满，请删除一些旧记录。',voice_long:'对话已满 30 分钟，自动结束。',voice_idle:'一段时间没有声音，已自动结束。',clock:'这台装置的时间不准，请校准后再试。',
    offline:'连不上后台。请检查网络。',mic_denied:'请在浏览器设定允许使用麦克风。',mic_none:'找不到可用的麦克风。',cancelled:'没有完成 passkey，请再按一次。电脑第一次登录，请选「手机」并用手机扫描二维码。',unsupported:'这个浏览器不支持 passkey。',stopped:'已停止。',bad_origin:'后台不接受这个网址。',server:'后台出错，请再试一次。',
  };
  const say=e=>messages[e?.code]||messages.server;
  const fault=(code,extra)=>Object.assign(Error(code),{code},extra);

  // ---------- Storage on this device ----------
  let opening=null;
  const db=()=>opening||=new Promise((ok,no)=>{
    const r=indexedDB.open('cisa-ai',1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('keys');r.result.createObjectStore('audio');};
    // Safari drops the connection of an app that was in the background.
    r.onsuccess=()=>{r.result.onclose=()=>{opening=null;};r.result.onversionchange=()=>{r.result.close();opening=null;};ok(r.result);};
    r.onerror=()=>{opening=null;no(r.error);};
  });
  async function store(name,mode,work,again=true){
    try{
      const t=(await db()).transaction(name,mode),r=work(t.objectStore(name));
      return await new Promise((ok,no)=>{t.oncomplete=()=>ok(r?.result);t.onabort=()=>no(t.error||r?.error||Error('storage'));});
    }catch(e){
      if(again&&e?.name!=='QuotaExceededError'){opening=null;return store(name,mode,work,false);}
      throw fault('storage');
    }
  }
  const box=name=>({
    get:k=>store(name,'readonly',s=>s.get(k)),set:(k,v)=>store(name,'readwrite',s=>s.put(v,k)),
    del:k=>store(name,'readwrite',s=>s.delete(k)),keys:()=>store(name,'readonly',s=>s.getAllKeys()),clear:()=>store(name,'readwrite',s=>s.clear()),
  });
  const keys=box('keys'),audio=box('audio');
  let mine=null;
  async function device(){
    if(mine)return mine;
    let pair=await keys.get('device');
    if(!pair){
      pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
      await keys.set('device',pair);
    }
    const {kty,crv,x,y}=await crypto.subtle.exportKey('jwk',pair.publicKey);
    return mine={pair,key:{kty,crv,x,y},thumb:b64(await hash(JSON.stringify({crv,kty,x,y})))};
  }

  // ---------- Requests ----------
  let shift=0;
  async function proof(method,path,body){
    const d=await device(),ts=String(Math.round(Date.now()+shift)),nonce=b64(crypto.getRandomValues(new Uint8Array(18)));
    const text=[method,path,host(),ts,nonce,hex(await hash(body||''))].join('\n');
    return ['v1',d.thumb,ts,nonce,b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},d.pair.privateKey,enc.encode(text)))].join('.');
  }
  const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
  const visible=()=>document.hidden?new Promise(ok=>{const f=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',f);ok();}};document.addEventListener('visibilitychange',f);}):Promise.resolve();
  // Waits for the screen and for a network, as long as it takes.
  const online=async signal=>{
    await visible();
    if(navigator.onLine===false&&!signal?.aborted)await new Promise(ok=>{addEventListener('online',ok,{once:true});signal?.addEventListener('abort',ok,{once:true});});
  };
  // `as` reads the whole answer here, so that a line which breaks half way is noticed too.
  async function send(method,path,{data,blob,type,signal,open=false,wait=60000,as=''}={},again=true){
    if(!host())throw fault('signin');
    const body=blob?new Uint8Array(await blob.arrayBuffer()):data===undefined?undefined:enc.encode(JSON.stringify(data));
    const line=new AbortController(),cut=()=>line.abort(),late=setTimeout(cut,wait);
    if(signal?.aborted)throw fault('stopped');
    signal?.addEventListener('abort',cut);
    let r,got;
    try{
      r=await fetch(base()+path,{method,body,signal:line.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
        headers:{...(body&&{'content-type':type||'application/json'}),...(!open&&{'x-cisa-proof':await proof(method,path,body)})}});
      if(r.ok&&as)got=r.status===204?null:await r[as]();
    }catch(e){throw typeof e?.code==='string'?e:fault(signal?.aborted?'stopped':'offline');}
    finally{clearTimeout(late);if(as||!r?.ok)signal?.removeEventListener('abort',cut);}
    r.cut=cut;
    if(r.ok)return as?got:r;
    const info=await r.json().catch(()=>({})),code=info.error||(r.status>=500?'offline':'server');
    if(code==='clock'&&again&&info.now){shift=info.now-Date.now();return send(method,path,{data,blob,type,signal,open,wait,as},false);}
    // The browser sent the same request again by itself. The first copy may have been done.
    if(code==='repeat')throw fault('offline');
    if(code==='signin')leave();
    throw fault(code,info);
  }
  const call=async(method,path,data,more)=>{
    for(let turn=0;;turn++){
      try{return await send(method,path,{data,...more,as:'json'});}
      // Reading and writing records can be repeated safely. Sign-in cannot.
      catch(e){if(e.code!=='offline'||turn||path.startsWith('/v1/auth/'))throw e;await pause(700);}
    }
  };
  /** Reads events. The service sends one at least every ten seconds, so half a minute of silence means a dead line. */
  async function follow(r,on,signal){
    const reader=r.body.getReader(),decoder=new TextDecoder();
    let rest='';
    try{
      for(;;){
        let timer;
        const {done,value}=await Promise.race([reader.read(),new Promise((_,no)=>{timer=setTimeout(()=>no(Error('silent')),30000);})]).finally(()=>clearTimeout(timer));
        if(done)throw Error('ended');
        rest+=decoder.decode(value,{stream:true});
        for(let i;(i=rest.indexOf('\n\n'))>=0;){
          const e=JSON.parse(rest.slice(0,i).replace(/^data: /,''));
          rest=rest.slice(i+2);
          if(e.type==='error')throw fault(e.error,e);
          if(e.type==='done')return e;
          if(e.type!=='wait')on(e);
        }
      }
    }catch(e){r.cut?.();throw signal?.aborted?fault('stopped'):e.code&&messages[e.code]?e:fault('offline');}
  }
  const name9=()=>[...crypto.getRandomValues(new Uint8Array(9))].map(x=>'abcdefghijklmnopqrstuvwxyz234567'[x%32]).join('')+Date.now().toString(36);
  /** Long work. It goes on when the line breaks. Returns the last event with the job's name. */
  async function job(path,data,on=()=>{},signal){
    const id=data.id||name9(),off=stayAwake();
    // With `resume` the job was begun before this page was loaded.
    let from=0,sent=!!data.resume,tries=0;
    try{
      for(;;){
        try{
          const r=sent?await send('GET','/v1/job/'+id+'?from='+from,{signal}):await send('POST',path,{data:{...data,id},signal});
          sent=true;
          return {...await follow(r,e=>{from=e.n;tries=0;on(e);},signal),id};
        }catch(e){
          if(signal?.aborted){call('DELETE','/v1/job/'+id).catch(()=>{});throw fault('stopped');}
          if(e.code==='job_gone'){
            const kept=await call('GET','/v1/vault/'+id).catch(()=>null);
            if(kept)return {type:'done',id,data:kept.data.result||kept.data};
            throw fault('offline');
          }
          if(e.code!=='offline'||++tries>8)throw e;
          on({type:'again'});
          await online(signal);await pause(Math.min(8000,600*tries));
        }
      }
    }finally{off();}
  }
  const speech=(text,lang,voice,signal)=>send('POST','/v1/listen',{data:{text,lang,voice},signal,wait:180000,as:'arrayBuffer'});
  /** Speech to text. The caller keeps the recording until the words have arrived. */
  async function hear(blob,lang,signal){
    for(let turn=0;;turn++){
      try{return (await send('POST','/v1/transcribe?lang='+lang,{blob,type:blob.type.split(';')[0],signal,wait:120000,as:'json'})).text;}
      catch(e){if(turn>2||!['offline','openai_busy','openai_down'].includes(e.code))throw e;await online(signal);await pause(1200*(turn+1));}
    }
  }
  // Keeps the screen on while something runs. The first request must follow a tap at once.
  let lock=null,holders=0;
  const grab=()=>{if(holders&&!lock&&!document.hidden)navigator.wakeLock?.request('screen').then(l=>{if(!holders)return l.release();lock=l;l.onrelease=()=>{lock=null;};},()=>{});};
  document.addEventListener('visibilitychange',grab);
  function stayAwake(){
    holders++;grab();
    let mine=true;
    return ()=>{if(!mine)return;mine=false;if(!--holders){lock?.release().catch(()=>{});lock=null;}};
  }

  // ---------- Signing in ----------
  // The passkey signs this server's name and this browser's key. A look-alike
  // server cannot use the result anywhere else.
  async function begin(purpose,code){
    const d=await device(),r=await send('POST','/v1/auth/begin',{as:'json',data:{key:d.key,purpose,code},open:true});
    shift=r.now-Date.now();
    return {key:d.key,nonce:r.nonce,owner:r.owner,at:Date.now(),challenge:await hash(['cisa-ai/1',purpose,host(),d.thumb,r.nonce].join('|'))};
  }
  const passkeyFault=e=>fault(e?.name==='NotSupportedError'||e?.name==='SecurityError'?'unsupported':e?.name==='InvalidStateError'?'passkey_have':'cancelled');
  async function use(b){
    let c;
    try{c=await navigator.credentials.get({publicKey:{challenge:b.challenge,rpId:RP,userVerification:'required',timeout:120000}});}
    catch(e){throw passkeyFault(e);}
    const r=c.response;
    return {id:c.id,rawId:c.id,type:c.type,clientExtensionResults:{},response:{clientDataJSON:b64(r.clientDataJSON),authenticatorData:b64(r.authenticatorData),
      signature:b64(r.signature),...(r.userHandle&&{userHandle:b64(r.userHandle)})}};
  }
  async function make(b,known=[]){
    let c;
    try{
      c=await navigator.credentials.create({publicKey:{challenge:b.challenge,rp:{id:RP,name:'CISA 备考通'},
        user:{id:enc.encode('cisa-ai-owner'),name:'CISA 备考通 AI',displayName:'CISA 备考通 AI'},
        pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],attestation:'none',timeout:120000,
        authenticatorSelection:{residentKey:'required',requireResidentKey:true,userVerification:'required'},
        excludeCredentials:known.map(id=>({type:'public-key',id:raw(id)}))}});
    }catch(e){throw passkeyFault(e);}
    return {id:c.id,rawId:c.id,type:c.type,clientExtensionResults:{},response:{clientDataJSON:b64(c.response.clientDataJSON),
      attestationObject:b64(c.response.attestationObject),transports:c.response.getTransports?.()||[]}};
  }
  const listeners=new Set();
  const changed=()=>listeners.forEach(f=>f());
  const enter=r=>{keep({until:r.until,known:true});changed();};
  function leave(){if(saved.until){keep({until:0});changed();}}
  async function login(b,password){
    if(Date.now()-b.at>240000)throw fault('expired');
    const credential=await use(b);
    enter(await send('POST','/v1/auth/login',{as:'json',data:{nonce:b.nonce,key:b.key,password,credential,device:name()},open:true}));
  }
  async function setup(b,code,password){
    if(Date.now()-b.at>240000)throw fault('expired');
    const credential=await make(b);
    enter(await send('POST','/v1/auth/setup',{as:'json',data:{nonce:b.nonce,key:b.key,code,password,credential,device:name()},open:true}));
  }
  const stepup=async(b,password)=>{const credential=await use(b);await call('POST','/v1/auth/stepup',{nonce:b.nonce,key:b.key,password,credential});};
  const addPasskey=async(b,known)=>{const credential=await make(b,known);await call('POST','/v1/auth/add',{nonce:b.nonce,key:b.key,credential,name:name()});};
  async function logout(all=false){
    try{await call('POST','/v1/auth/logout',{all});}finally{
      mine=null;await keys.clear().catch(()=>{});leave();
    }
  }
  function name(){
    const ua=navigator.userAgent;
    const os=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)||/Mac/.test(ua)&&navigator.maxTouchPoints>1?'iPad':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'Mac':/Android/.test(ua)?'Android':'其他装置';
    return os+' · '+(/Edg\//.test(ua)?'Edge':/Chrome\/|CriOS/.test(ua)?'Chrome':/Firefox|FxiOS/.test(ua)?'Firefox':/Safari/.test(ua)?'Safari':'浏览器');
  }
  const on=()=>possible&&!!host()&&saved.until>Date.now();
  return {possible,on,known:()=>possible&&(!!saved.known||on()),host,fixed:!!SERVICE,setHost(h){h=cleanHost(h);if(!goodHost(h))return false;keep({host:h});return true;},
    begin,login,setup,stepup,addPasskey,logout,call,job,speech,hear,stayAwake,visible,online,pause,id:name9,proof,socket:()=>base().replace(/^http/,'ws')+'/v1/voice',
    audio,say,fault,onChange(f){listeners.add(f);return ()=>listeners.delete(f);},until:()=>saved.until||0};
})();
