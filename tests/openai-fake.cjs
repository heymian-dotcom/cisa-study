'use strict';
// A stand-in for api.openai.com, and for api.anthropic.com at /v1/messages: answers made in the background, streams that can be
// picked up, refusals a browser cannot read, and the voice socket. `script` maps the
// name of an answer form (or "text") to a function of the request.
const http=require('node:http'),https=require('node:https'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const MODELS=['gpt-6.3-astra','gpt-6.2-sol','gpt-6.1-terra','gpt-realtime-2.1','gpt-transcribe','other'];
const USAGE={input_tokens:1000,output_tokens:100,input_tokens_details:{cached_tokens:0}};
function certificate(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cisa-tls-')),key=path.join(dir,'k'),cert=path.join(dir,'c');
  execFileSync('openssl',['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1','-nodes','-keyout',key,'-out',cert,'-days','2','-subj','/CN=api.openai.com','-addext','subjectAltName=DNS:api.openai.com,DNS:api.anthropic.com'],{stdio:'ignore'});
  const pair={key:fs.readFileSync(key),cert:fs.readFileSync(cert)};
  fs.rmSync(dir,{recursive:true});
  return pair;
}
async function start(script={},{tls=false,origin='*'}={}){
  const seen=[],made=new Map(),faults=[],calls=new Set();
  let count=0;
  const open={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization, content-type, x-api-key, anthropic-version, anthropic-beta, anthropic-dangerous-direct-browser-access','access-control-allow-methods':'GET, POST'};
  const work=async(req,res)=>{
    const parts=[];for await(const d of req)parts.push(d);
    const raw=Buffer.concat(parts),url=new URL(req.url,'http://x'),at=url.pathname,auth=req.headers.authorization;
    if(req.method==='OPTIONS')return res.writeHead(204,open).end();
    const send=(status,body,readable=status<400)=>{res.writeHead(status,{'content-type':'application/json',...(readable&&open)});res.end(JSON.stringify(body));};
    if(at==='/v1/messages')return claude(req,res,JSON.parse(raw||'{}'),send);
    const good=script.key===undefined||auth==='Bearer '+script.key;
    if(at==='/v1/models'){seen.push({url:at,auth});return good?send(200,{data:(script.models||MODELS).map(id=>({id}))}):send(401,{error:{code:'invalid_api_key',message:'Incorrect API key provided'}},true);}
    // The real service leaves the header out here, so a browser sees only a failed connection.
    if(!good)return send(401,{error:{code:'invalid_api_key'}});
    const i=faults.findIndex(f=>at.startsWith(f.path)&&(!f.stream||req.method==='POST'||url.searchParams.has('stream'))),fault=i<0?null:faults.splice(i,1)[0];
    if(fault?.how==='drop'){seen.push({url:at,dropped:true});return res.destroy();}
    if(at==='/v1/audio/transcriptions'){
      seen.push({url:at,auth,form:raw.toString('latin1')});
      const text=typeof script.heard==='function'?script.heard():script.heard||'風險評估由業務目標開始';
      return text.status?send(text.status,{error:text.error||{}}):send(200,{text,usage:{type:'duration',seconds:3}});
    }
    const old=/^\/v1\/responses\/([\w-]+)(\/cancel)?$/.exec(at);
    if(old){
      const r=made.get(old[1]);seen.push({url:at+url.search,auth});
      if(!r)return send(404,{error:{code:'not_found'}},true);
      if(old[2]){r.stop();return send(200,r.final());}
      return url.searchParams.get('stream')==='true'?stream(res,r,Number(url.searchParams.get('starting_after')??-1),fault):send(200,r.final());
    }
    const body=JSON.parse(raw||'{}'),chat=at.endsWith('completions'),name=(chat?body.response_format?.json_schema?.name:body.text?.format?.name)||'text';
    seen.push({url:at,auth,body});
    const job=(async()=>(script[name]||(()=>'Hello.'))(body,seen))();
    if(chat){const x=await job;return x?.status?send(x.status,{error:x.error||{}},x.readable):send(200,{usage:{prompt_tokens:10,completion_tokens:5},choices:[{finish_reason:'stop',message:{content:typeof x==='string'?x:JSON.stringify(x)}}]});}
    // A refusal is known at once. A real answer takes its time in the background.
    const first=await Promise.race([job,new Promise(r=>setTimeout(()=>r(undefined),15))]);
    if(first?.status)return send(first.status,{error:first.error||{}},first.readable);
    const r=make('resp_'+ ++count,body,job);
    if(!body.stream){await r.over;return send(200,r.final());}
    stream(res,r,-1,fault);
  };
  // `script.claude` gets the request and returns text, an object for a schema, {status,error},
  // {stop,text}, {pause:[blocks]} or {cut:true}, which breaks the line in the middle.
  async function claude(req,res,body,send){
    seen.push({url:'/v1/messages',claude:body,headers:req.headers});
    if(req.headers['anthropic-dangerous-direct-browser-access']!=='true')return send(401,{type:'error',error:{type:'authentication_error',message:'CORS'}});
    if(script.claudeKey&&req.headers['x-api-key']!==script.claudeKey)return send(401,{type:'error',error:{type:'authentication_error',message:'invalid x-api-key'}},true);
    const x=await (script.claude||(()=>'Hello from Claude.'))(body,seen);
    if(x?.status)return send(x.status,{type:'error',error:x.error||{}},true);
    res.writeHead(200,{'content-type':'text/event-stream',...open});
    const say=e=>res.write('event: '+e.type+'\ndata: '+JSON.stringify(e)+'\n\n'),usage={input_tokens:1000,cache_read_input_tokens:0,cache_creation_input_tokens:0,output_tokens:1};
    say({type:'message_start',message:{id:'msg',model:body.model,usage}});say({type:'ping'});
    say({type:'content_block_start',index:0,content_block:{type:'thinking',thinking:'',signature:''}});say({type:'content_block_delta',index:0,delta:{type:'thinking_delta',thinking:''}});say({type:'content_block_delta',index:0,delta:{type:'signature_delta',signature:'sig'}});say({type:'content_block_stop',index:0});
    let n=1;
    for(const b of x?.pause||x?.blocks||[]){say({type:'content_block_start',index:n,content_block:b});say({type:'content_block_stop',index:n});n++;}
    if(!x?.pause){
      const text=typeof x==='string'?x:x?.text??(x?.stop||x?.cut?'half of it':JSON.stringify(x));
      say({type:'content_block_start',index:n,content_block:{type:'text',text:''}});
      if(body.tools)say({type:'content_block_delta',index:n,delta:{type:'citations_delta',citation:{type:'web_search_result_location',url:'https://www.isaca.org/y',title:'ISACA'}}});
      for(let i=0;i<text.length;i+=30)say({type:'content_block_delta',index:n,delta:{type:'text_delta',text:text.slice(i,i+30)}});
      if(x?.cut)return setTimeout(()=>res.destroy(),20);
      say({type:'content_block_stop',index:n});
    }
    say({type:'message_delta',delta:{stop_reason:x?.pause?'pause_turn':x?.stop||'end_turn'},usage:{output_tokens:200,...(body.tools&&{server_tool_use:{web_search_requests:1}})}});
    say({type:'message_stop'});res.end();
  }
  function make(id,body,job){
    const events=[],ears=new Set();let done=false,finish;
    const push=e=>{events.push({...e,sequence_number:events.length});for(const f of [...ears])f();};
    const r={id,events,ears,over:new Promise(ok=>{finish=ok;}),get done(){return done;},last:{id,status:'in_progress'},final:()=>r.last,
      stop(){if(!done)end({status:'cancelled',usage:USAGE});}};
    const end=x=>{if(done)return;r.last={id,...x};done=true;push({type:'response.'+(x.status==='cancelled'?'cancelled':x.status),response:r.last});finish();};
    made.set(id,r);
    push({type:'response.created',response:{id,status:'in_progress'}});
    job.then(x=>{
      if(done)return;
      if(x?.status)return end({status:'failed',error:x.error||{code:'server_error'},usage:null});
      if(x?.final)return end(x.final);
      for(const e of x?.events||[])push(e);
      const text=typeof x==='string'?x:x?.events?x.text:JSON.stringify(x);
      for(let i=0;i<text.length;i+=40)push({type:'response.output_text.delta',item_id:'m',delta:text.slice(i,i+40)});
      end({status:'completed',usage:USAGE,output:[...(body.tools?[{type:'web_search_call',action:{type:'search'}}]:[]),{type:'message',content:[{type:'output_text',text,annotations:body.tools?[{type:'url_citation',url:'https://www.isaca.org/x?utm_source=openai',title:'ISACA'}]:[]}]}]});
    },()=>end({status:'failed',error:{code:'server_error'},usage:null}));
    return r;
  }
  function stream(res,r,after,fault){
    res.writeHead(200,{'content-type':'text/event-stream',...open});res.flushHeaders();
    let next=after+1,sent=0;
    if(fault&&fault.after===0){setTimeout(()=>res.destroy(),10);return;}
    // Signs of life count on a counter of their own.
    for(let i=0;i<(script.keepalive||0);i++)res.write('data: '+JSON.stringify({type:'keepalive',sequence_number:i})+'\n\n');
    const flush=()=>{
      while(next<r.events.length){
        const e=r.events[next++];
        if(fault&&sent++>=(fault.after??1)){r.ears.delete(flush);if(fault.how==='cut')setTimeout(()=>res.destroy(),20);return;}
        res.write('event: '+e.type+'\ndata: '+JSON.stringify(e)+'\n\n');
      }
      if(r.done){r.ears.delete(flush);res.end();}
    };
    r.ears.add(flush);res.on('close',()=>r.ears.delete(flush));flush();
  }
  const answer=(req,res)=>work(req,res).catch(e=>{console.error('fake',e.message);res.destroy();}),server=tls?https.createServer(certificate(),answer):http.createServer(answer);
  // ---------- The voice socket, text messages only ----------
  server.on('upgrade',(req,socket)=>{
    const asked=String(req.headers['sec-websocket-protocol']||'').split(',').map(x=>x.trim()),key=(asked.find(x=>x.startsWith('openai-insecure-api-key.'))||'').slice(24);
    seen.push({url:req.url,socket:true,auth:'Bearer '+key});socket.on('error',()=>{});
    if(asked[0]!=='realtime'||script.refuseVoice||script.key!==undefined&&key!==script.key)return socket.end('HTTP/1.1 401 Unauthorized\r\ncontent-length: 0\r\n\r\n');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nupgrade: websocket\r\nconnection: Upgrade\r\nsec-websocket-protocol: realtime\r\nsec-websocket-accept: '+createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
    const line={over:false,send(x){
      if(line.over||socket.destroyed)return;
      const d=Buffer.from(JSON.stringify(x)),h=d.length<126?Buffer.from([0x81,d.length]):d.length<65536?Buffer.from([0x81,126,d.length>>8,d.length&255]):Buffer.concat([Buffer.from([0x81,127,0,0,0,0]),Buffer.from([d.length>>>24&255,d.length>>>16&255,d.length>>>8&255,d.length&255])]);
      socket.write(Buffer.concat([h,d]));
    },close(){line.over=true;socket.end(Buffer.from([0x88,0]));}};
    calls.add(line);socket.on('close',()=>{line.over=true;calls.delete(line);});
    let rest=Buffer.alloc(0);
    socket.on('data',d=>{
      rest=Buffer.concat([rest,d]);
      for(;;){
        if(rest.length<2)return;
        let n=rest[1]&127,at=2;
        if(n===126){if(rest.length<4)return;n=rest.readUInt16BE(2);at=4;}else if(n===127){if(rest.length<10)return;n=Number(rest.readBigUInt64BE(2));at=10;}
        if(rest.length<at+4+n)return;
        const mask=rest.subarray(at,at+4),data=Buffer.from(rest.subarray(at+4,at+4+n)),op=rest[0]&15;
        for(let i=0;i<n;i++)data[i]^=mask[i&3];
        rest=rest.subarray(at+4+n);
        if(op===8){line.close();return;}
        if(op!==1)continue;
        const e=JSON.parse(data);seen.push({event:e});
        if(script.event?.(e,line))continue;
        if(e.type!=='response.create')continue;
        const given=e.response.input?.[0]?.content?.[0]?.text,text=given?JSON.parse(given).text:'你好，我哋開始。',said=script.voice?script.voice(text):text;
        line.send({type:'response.output_audio_transcript.delta',item_id:'i1',delta:said});
        for(let i=0;i<2;i++)line.send({type:'response.output_audio.delta',item_id:'i1',delta:Buffer.alloc(24000).toString('base64')});
        line.send({type:'response.output_audio_transcript.done',item_id:'i1',transcript:said});
        line.send({type:'response.done',response:{status:'completed',usage:{input_token_details:{text_tokens:100},output_token_details:{audio_tokens:200,text_tokens:20}}}});
      }
    });
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const port=server.address().port;
  return {script,seen,made,faults,calls,port,home:'http'+(tls?'s':'')+'://127.0.0.1:'+port+'/v1/',
    asked:()=>seen.filter(x=>x.body).length,cut:()=>server.closeAllConnections(),close(){server.closeAllConnections();server.close();}};
}
module.exports={start,USAGE};
