// Progress storage for the copy that runs as a private page on claude.ai.
// There the browser cannot reach GitHub, install an offline copy or start a
// download, so the page's own services take over. Everywhere else this file
// does nothing. Merging stays in the main script.
window.StudyCloud=(()=>{
  'use strict';
  const hosted=typeof window.claude?.use==='function';
  const LIMIT=180000; // characters in one document, well below the 256 KiB cap
  let store=null,downloads=null;
  const within=(promise,ms)=>Promise.race([promise,new Promise(done=>setTimeout(()=>done(null),ms))]);
  async function connect(){
    if(!hosted)return false;
    const [db,user]=await within(Promise.all([window.claude.use('db'),window.claude.use('user')]),70000)||[];
    const id=user&&await user.id();
    if(!db||!id)return false;
    store=name=>db.doc('data/users/'+id+'/'+name);
    return true;
  }
  async function pack(text){
    if(typeof CompressionStream!=='function')return {z:0,body:text};
    const buf=new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let raw='';
    for(let i=0;i<buf.length;i+=32768)raw+=String.fromCharCode(...buf.subarray(i,i+32768));
    return {z:1,body:btoa(raw)};
  }
  async function unpack(z,body){
    if(!z)return body;
    const raw=atob(body),buf=Uint8Array.from(raw,c=>c.charCodeAt(0));
    return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  const size=s=>new Blob([s]).size;
  // The head names the slot that holds a complete copy. A new copy goes into
  // the other slot first, so a write that stops halfway leaves the old one.
  async function pull(){
    const head=await store('head').get();
    if(!head.exists){
      if(head.metadata?.fromCache)throw Error('未能确认云端记录，请稍后再试');
      return null;
    }
    const {slot,n,z}=head.data(),parts=[];
    for(let i=0;i<n;i++){
      const s=await store(slot+i).get();
      if(!s.exists||s.data().at!==head.data().at)throw Error('云端记录正在更新，稍后会自动重试');
      parts.push(s.data().body);
    }
    return JSON.parse(await unpack(z,parts.join('')));
  }
  async function push(state){
    const head=await store('head').get();
    const slot=head.exists&&head.data().slot==='a'?'b':'a',at=Date.now();
    const {z,body}=await pack(JSON.stringify(state)),n=Math.max(1,Math.ceil(body.length/(z?LIMIT:LIMIT/4)));
    const step=Math.ceil(body.length/n);
    for(let i=0;i<n;i++)await store(slot+i).set({at,body:body.slice(i*step,(i+1)*step)});
    await store('head').set({slot,n,z,at});
  }
  async function save(filename,text){
    downloads||=await within(window.claude.use('downloads'),8000);
    if(!downloads)return false;
    try{await downloads.save({filename,data:new Blob([text],{type:'application/json'})});return true;}
    catch{return false;}
  }
  return {hosted,connect,pull,push,save,size};
})();
