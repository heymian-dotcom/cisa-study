// Microphone, spoken practice and audio lessons.
//
// Whoever starts a recording or a call passes a signal. Aborting it switches the
// microphone off at any moment, also while the phone is still asking for permission.
window.StudyTalk=(()=>{
  'use strict';
  const AI=()=>StudyAI,RATE=24000;
  const micFault=e=>AI().fault(e?.name==='NotAllowedError'?'mic_denied':'mic_none');
  const gone=signal=>{if(signal?.aborted)throw AI().fault('stopped');};
  async function microphone(signal){
    gone(signal);
    let mic;
    try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});}
    catch(e){throw micFault(e);}
    if(signal?.aborted)mic.getTracks().forEach(t=>t.stop());
    gone(signal);
    return mic;
  }

  /** Records until `stop`. Nothing is kept: the caller gets one blob. */
  async function record(signal){
    const mic=await microphone(signal),type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>window.MediaRecorder?.isTypeSupported(t));
    const off=()=>mic.getTracks().forEach(t=>t.stop());
    if(!type){off();throw micFault();}
    const r=new MediaRecorder(mic,{mimeType:type,audioBitsPerSecond:48000}),parts=[],awake=AI().stayAwake();
    r.ondataavailable=e=>e.data.size&&parts.push(e.data);
    const done=new Promise(ok=>{r.onstop=()=>{clearTimeout(limit);off();awake();ok(new Blob(parts,{type:type.split(';')[0]}));};});
    const stop=()=>{clearTimeout(limit);if(r.state!=='inactive')r.stop();else{off();awake();}return done;};
    // Eight minutes at this quality stays well under the size limit.
    const limit=setTimeout(stop,480000);
    signal?.addEventListener('abort',stop);
    r.start(1000);
    // `done` also settles when the time is up or the phone ends the recording.
    return {stop,done};
  }

  /**
   * A spoken conversation. Returns at once with its controls.
   * `on(event)` hears: ready, voice, sound, silent, tutor, learner, quiet, cut, asleep, end, error.
   */
  function converse(start,on){
    const AC=window.AudioContext||window.webkitAudioContext,ctx=new AC(),stop=new AbortController(),awake=AI().stayAwake();
    let ws=null,mic=null,over=false,muted=false,next=0,began=0,pieces=[];
    const playing=new Set(),wake=()=>{if(!over&&ctx.state!=='running')ctx.resume().catch(()=>{});};
    // Phone calls, Siri and other apps silence a page. It has to ask for its sound again.
    const look=()=>{wake();setTimeout(()=>{if(!over&&ctx.state!=='running')on({type:'asleep'});},1200);};
    ctx.onstatechange=()=>{if(ctx.state!=='running')look();};
    const events=['visibilitychange','pointerdown'];
    events.forEach(e=>document.addEventListener(e,wake));
    const finish=code=>{
      if(over)return;
      over=true;stop.abort();
      events.forEach(e=>document.removeEventListener(e,wake));
      if(ws){ws.onclose=ws.onerror=null;try{ws.close();}catch{}}
      mic?.getTracks().forEach(t=>t.stop());awake();
      ctx.onstatechange=null;ctx.close().catch(()=>{});
      on({type:code?'error':'end',error:code});
    };
    const hush=()=>{
      // Only sound that was really played counts, not the gaps between late pieces.
      const now=ctx.currentTime,heard=pieces.reduce((n,p)=>n+Math.max(0,Math.min(p.length,now-p.at)),0),busy=playing.size;
      for(const s of playing)try{s.stop();}catch{}
      playing.clear();next=0;pieces=[];
      if(busy&&ws.readyState===1)ws.send(JSON.stringify({type:'cut',ms:Math.round(heard*1000)}));
    };
    const play=buffer=>{
      const pcm=new Int16Array(buffer),sound=ctx.createBuffer(1,pcm.length,RATE),f=sound.getChannelData(0);
      for(let i=0;i<pcm.length;i++)f[i]=pcm[i]/32768;
      const s=ctx.createBufferSource();
      s.buffer=sound;s.connect(ctx.destination);
      if(next<ctx.currentTime+0.03)next=ctx.currentTime+0.08;
      pieces.push({at:next,length:sound.duration});
      s.start(next);next+=sound.duration;
      playing.add(s);s.onended=()=>{playing.delete(s);if(!playing.size&&!over)on({type:'silent'});};
    };
    (async()=>{
      try{
        // Phones allow sound only when it starts inside the tap.
        ctx.resume().catch(()=>{});
        mic=await microphone(stop.signal);
        mic.getAudioTracks()[0].onended=()=>finish('mic_none');
        wake();
        await ctx.audioWorklet.addModule('./mic-worklet.js');gone(stop.signal);
        const payload=JSON.stringify(start),proof=await AI().proof('WS','/v1/voice',new TextEncoder().encode(payload));gone(stop.signal);
        ws=new WebSocket(AI().socket());ws.binaryType='arraybuffer';
        await new Promise((ok,no)=>{
          const late=setTimeout(()=>no(AI().fault('offline')),20000);
          ws.onopen=()=>{clearTimeout(late);ok();};ws.onerror=()=>{clearTimeout(late);no(AI().fault('offline'));};
          stop.signal.addEventListener('abort',()=>{clearTimeout(late);no(AI().fault('stopped'));});
        });
        ws.onerror=null;ws.onclose=()=>finish('offline');
        ws.onmessage=e=>{
          if(over)return;
          if(typeof e.data!=='string'){play(e.data);on({type:'sound'});return;}
          const m=JSON.parse(e.data);
          if(m.type==='voice')pieces=[];
          else if(m.type==='quiet')hush();
          if(m.type==='end'||m.type==='error')finish(m.error);
          else on(m);
        };
        ws.send(JSON.stringify({start:payload,proof}));
        const node=new AudioWorkletNode(ctx,'to24k',{numberOfInputs:1,numberOfOutputs:0});
        node.port.onmessage=e=>{if(!over&&!muted&&ws.readyState===1)ws.send(e.data);};
        ctx.createMediaStreamSource(mic).connect(node);
      }catch(e){if(!over)finish(e?.code&&typeof e.code==='string'?e.code:'server');else mic?.getTracks().forEach(t=>t.stop());}
    })();
    return {
      end(){if(ws?.readyState===1)try{ws.send(JSON.stringify({type:'end'}));}catch{}finish();},
      mute(x){return muted=x;},get muted(){return muted;},get over(){return over;},wake,
    };
  }

  // ---------- Audio lessons ----------
  // The passages are constant 64 kbit/s MP3, so they can be joined into one file.
  // One file keeps playing with the screen locked, and its times follow from size.
  const seconds=n=>n*8/64000;
  // Passages that are already recorded, kept until the whole lesson is done.
  const begun=new Map();
  const partial=(topic,lang,voice)=>begun.get([topic,lang,voice].join());
  async function produce({topic,title,parts,lang,voice},on,signal){
    const key=[topic,lang,voice].join(),old=begun.get(key),files=old?.parts===parts?old.files:Array(parts.length),awake=AI().stayAwake();
    begun.set(key,{title,parts,files});
    // One passage that fails for good stops the others too. Nothing is recorded that nobody waits for.
    const stop=new AbortController(),cut=()=>stop.abort();
    signal?.addEventListener('abort',cut);
    let at=0,failed=null;
    const count=()=>files.filter(Boolean).length;
    const work=async()=>{
      for(;;){
        const i=at++;
        if(i>=parts.length||stop.signal.aborted)return;
        if(files[i])continue;
        for(let turn=0;;turn++){
          try{files[i]=await AI().speech(parts[i],lang,voice,stop.signal);break;}
          catch(e){
            const most={misread:1,openai_down:3,openai_busy:4,slow_down:4,offline:8}[e.code]||0;
            if(stop.signal.aborted||turn>=most){failed||=stop.signal.aborted&&!signal?.aborted?null:e;cut();return;}
            await AI().online(stop.signal);await AI().pause(1000*(turn+1));
          }
        }
        if(!stop.signal.aborted)on(count(),parts.length);
      }
    };
    try{await Promise.all([work(),work(),work()]);}finally{awake();signal?.removeEventListener('abort',cut);}
    gone(signal);
    if(failed)throw failed;
    let t=0;
    const marks=files.map(f=>{const x=t;t+=seconds(f.byteLength);return x;}),all=new Uint8Array(files.reduce((n,f)=>n+f.byteLength,0));
    let place=0;
    for(const f of files){all.set(new Uint8Array(f),place);place+=f.byteLength;}
    const episode={id:[topic,lang,Date.now().toString(36)].join('-'),topic,title,parts,marks,length:t,lang,voice,at:Date.now(),sound:all.buffer};
    // A full or private browser may refuse to store it. It can still be heard now.
    episode.kept=await AI().audio.set(episode.id,{...episode,kept:true}).then(()=>true,()=>false);
    begun.delete(key);
    return episode;
  }
  const episodes=async()=>{
    const all=await Promise.all((await AI().audio.keys()).map(k=>AI().audio.get(k)));
    return all.filter(x=>x?.sound).sort((a,b)=>b.at-a.at);
  };
  return {record,converse,produce,partial,episodes};
})();
