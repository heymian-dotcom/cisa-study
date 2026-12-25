// Every call to Claude, straight from this browser with the owner's own key. The same
// shape as openai.js: ai.js hands over the key while the account is open, and it goes to
// api.anthropic.com and nowhere else.
//
// Claude keeps no answer that can be picked up later. A line that breaks loses the answer,
// so it is asked again, and a finished one is kept in `slot` until its job is done.
(function(root){
'use strict';
const {Fail}=root.StudyTeaching||require('./teaching.js');
const HOME='https://api.anthropic.com/v1/',MODEL='claude-opus-5-6',BEST='max',ROOM=128000;
const VERSION='2026-10-21',FALLBACK='server-side-fallback-2026-07-01';
// US dollars per million tokens, read on 2026-12-25: input, cache read, cache write, output.
const PRICE=[4,0.2,5,20],SEARCH=0.01,M=1e6;
const cost=u=>u?((u.input_tokens||0)*PRICE[0]+(u.cache_read_input_tokens||0)*PRICE[1]+(u.cache_creation_input_tokens||0)*PRICE[2]+(u.output_tokens||0)*PRICE[3])/M+(u.server_tool_use?.web_search_requests||0)*SEARCH:0;
// The status and the type decide. A message may change, so it is only the last resort.
function problem(status,body){
  const e=body?.error||{},type=String(e.type||''),code=String(e.details?.error_code||''),text=String(e.message||'');
  if(status===402||type==='billing_error'||/credit|spend|billing/.test(code)||/credit balance|spend(ing)? (cap|limit)|usage limits/i.test(text))return new Fail('claude_quota');
  if(status===401||type==='authentication_error')return new Fail('claude_key');
  if(status===403||type==='permission_error')return new Fail(/country|region|territory|location/i.test(text)?'claude_region':'claude_denied');
  if(status===404||type==='not_found_error')return new Fail('claude_model');
  if(status===413||type==='request_too_large'||/too long/i.test(text))return new Fail('openai_too_long');
  if(status===429||status===529||/rate_limit|overloaded/.test(type))return new Fail('claude_busy');
  if(status>=500||/api_error|timeout/.test(type))return new Fail('claude_down');
  return new Fail('claude_refused');
}
// Limits on lists and numbers are not allowed in a schema here. teaching.js checks them
// anyway, and the description tells the model.
function plainSchema(s){
  if(Array.isArray(s))return s.map(plainSchema);
  if(!s||typeof s!=='object')return s;
  const {minItems,maxItems,minimum,maximum,...rest}=s,out=Object.fromEntries(Object.entries(rest).map(([k,v])=>[k,plainSchema(v)]));
  const note=minItems!==undefined?`Exactly ${minItems} entries.`:minimum!==undefined?`From ${minimum} to ${maximum}.`:'';
  if(note)out.description=[out.description,note].filter(Boolean).join(' ');
  return out;
}
/** The input of openai.js in the words of the Messages API. */
function messages(input){
  const part=c=>{
    if(c.type!=='input_image')return {type:'text',text:c.text};
    const [,type,data]=/^data:(image\/\w+);base64,(.*)$/s.exec(c.image_url)||[];
    if(!data)throw new Fail('image_type');
    return {type:'image',source:{type:'base64',media_type:type,data}};
  };
  return {system:input.filter(m=>m.role==='developer').map(m=>m.content).join('\n\n'),
    messages:input.filter(m=>m.role!=='developer').map(m=>({role:m.role,content:typeof m.content==='string'?m.content:m.content.map(part)}))};
}

class Claude{
  constructor(o){Object.assign(this,{home:HOME,pause:ms=>new Promise(r=>setTimeout(r,ms)),online:async()=>{},touch(){}},o);}
  respond(o){
    const work=this.#respond(o),{signal}=o;
    return new Promise((ok,no)=>{signal?.addEventListener('abort',()=>no(new Fail('stopped')),{once:true});work.then(ok,no);});
  }
  async #respond({kind='answer',effort=BEST,input,schema,search,max=ROOM,signal,onText=()=>{},onLine=()=>{},onFresh=()=>{},slot,resume}){
    if(signal?.aborted)throw new Fail('stopped');
    const done=(await slot?.get())?.answer;
    if(done){if(!schema)onText(done.text);return done;}
    if(resume)throw new Fail('claude_lost');
    await this.spend.open();
    const body={model:MODEL,max_tokens:max,stream:true,thinking:{type:'adaptive'},cache_control:{type:'ephemeral'},
      output_config:{effort,...(schema&&{format:{type:'json_schema',schema:plainSchema(schema)}})},fallbacks:'default',...messages(input),
      // Called directly, so that each statement carries its source.
      ...(search&&{tools:[{type:'web_search_20260318',name:'web_search',allowed_domains:search,allowed_callers:['direct']}]})};
    let lines=0,waits=0,misfits=0,turns=0,said='',links=new Map();
    for(;;){
      let r;
      try{r=await this.#once(body,kind,signal,onText);}
      catch(e){
        if(signal?.aborted)throw new Fail('stopped');
        // Words that were already on screen are written anew.
        if(e.code==='offline'&&lines++<2){onLine();await this.online(signal);await this.pause(1000*lines);onFresh();said='';links=new Map();continue;}
        if(['claude_busy','claude_down'].includes(e.code)&&waits++<3){await this.pause(Math.max(e.after||0,4000*waits));onFresh();said='';links=new Map();continue;}
        throw e;
      }
      for(const b of r.content)for(const c of b.citations||[])if(/^https:\/\//.test(c.url))links.set(c.url,String(c.title||c.url).slice(0,160));
      const texts=r.content.filter(b=>b.type==='text');
      if(!schema)said+=texts.map(b=>b.text).join('');
      // A long search may pause. The turn goes on from the blocks as they came.
      if(r.stop==='pause_turn'&&turns++<8){body.messages=[...body.messages,{role:'assistant',content:r.content}];continue;}
      if(r.stop==='refusal')throw new Fail('claude_refused');
      if(r.stop==='schema_enforcement_failed'&&!misfits++)continue;
      if(r.stop!=='end_turn')throw new Fail('claude_cut');
      const answer={text:schema?texts.at(-1)?.text||'':said,model:r.model,links:[...links].map(([url,title])=>({url,title}))};
      if(!answer.text.trim())throw new Fail('claude_cut');
      if(schema)try{answer.data=JSON.parse(answer.text);}catch{if(!misfits++)continue;throw new Fail('claude_cut');}
      await slot?.set({answer});
      return answer;
    }
  }
  /** One request, streamed. Returns the blocks, the reason it stopped and the model that wrote it. */
  async #once(body,kind,signal,onText){
    const key=this.key();
    if(!key)throw new Fail('signin');
    this.touch();
    const line=new AbortController(),cut=()=>line.abort(),began=Date.now(),blocks=[];
    let usage={},stop='',model=body.model,got=0,over=false,timer,billed=false;
    // Signs of life come about once a second, at most half a minute apart.
    const alive=ms=>{clearTimeout(timer);timer=setTimeout(cut,ms);};
    signal?.addEventListener('abort',cut);alive(180000);
    try{
      let r;
      try{
        r=await fetch(this.home+'messages',{method:'POST',signal:line.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',body:JSON.stringify(body),
          headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':VERSION,'anthropic-beta':FALLBACK,'anthropic-dangerous-direct-browser-access':'true'}});
      }catch{throw new Fail('offline');}
      if(!r.ok){const e=problem(r.status,await r.json().catch(()=>null));e.after=Math.min(60,Number(r.headers.get('retry-after'))||0)*1000;throw e;}
      const reader=r.body.getReader(),decoder=new TextDecoder();
      let rest='';
      while(!over){
        const {done,value}=await reader.read();
        if(done)throw new Fail('offline');
        alive(90000);this.touch();
        rest+=decoder.decode(value,{stream:true}).replaceAll('\r','');
        for(let i;(i=rest.indexOf('\n\n'))>=0;){
          const data=rest.slice(0,i).split('\n').filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim()).join('\n');
          rest=rest.slice(i+2);
          if(!data)continue;
          const e=JSON.parse(data),d=e.delta||{},b=blocks[e.index];
          if(e.type==='message_start'){usage={...e.message.usage};model=e.message.model||model;}
          else if(e.type==='content_block_start'){blocks[e.index]={...e.content_block};if(e.content_block.type==='fallback')model=e.content_block.to?.model||model;}
          else if(e.type==='content_block_delta'&&b){
            if(d.type==='text_delta'){b.text=(b.text||'')+d.text;got+=d.text.length;if(!body.output_config.format)onText(d.text);}
            else if(d.type==='thinking_delta')b.thinking=(b.thinking||'')+d.thinking;
            else if(d.type==='signature_delta')b.signature=(b.signature||'')+d.signature;
            else if(d.type==='input_json_delta')b.partial=(b.partial||'')+d.partial_json;
            else if(d.type==='citations_delta')(b.citations||=[]).push(d.citation);
          }
          else if(e.type==='content_block_stop'&&b&&'partial' in b){try{b.input=JSON.parse(b.partial||'{}');}catch{}delete b.partial;}
          else if(e.type==='message_delta'){usage={...usage,...e.usage};stop=d.stop_reason||stop;}
          else if(e.type==='message_stop')over=true;
          else if(e.type==='error')throw problem(0,e);
        }
      }
      billed=true;await this.spend.add(kind,cost(usage));
      return {content:blocks.filter(Boolean),stop,model};
    }catch(e){
      // Broken off, it is billed for what was thought and written so far. Nobody says how much.
      if(!billed&&usage.input_tokens!==undefined)await this.spend.add(kind,cost({...usage,output_tokens:Math.max(usage.output_tokens||0,got+Math.round((Date.now()-began)/1000*60))}));
      throw signal?.aborted?new Fail('stopped'):e instanceof Fail?e:new Fail('offline');
    }finally{clearTimeout(timer);signal?.removeEventListener('abort',cut);cut();}
  }
}

const StudyClaude={Claude,MODEL,problem,cost,plainSchema};
if(typeof module!=='undefined')module.exports=StudyClaude;
root.StudyClaude=StudyClaude;
})(typeof window==='undefined'?globalThis:window);
