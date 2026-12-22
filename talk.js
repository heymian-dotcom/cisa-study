// Microphone, spoken practice and audio lessons.
window.StudyTalk=(()=>{
  'use strict';
  const AI=()=>StudyAI,RATE=24000;
  const micFault=e=>AI().fault(e?.name==='NotAllowedError'?'mic_denied':'mic_none');
  const microphone=()=>navigator.mediaDevices?.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}}).catch(e=>{throw micFault(e);})||Promise.reject(micFault());

  /** Records until `stop`. Nothing is kept: the caller gets one blob. */
  async function record(){
    const mic=await microphone(),type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>window.MediaRecorder?.isTypeSupported(t));
    const off=()=>mic.getTracks().forEach(t=>t.stop());
    if(!type){off();throw micFault();}
    const r=new MediaRecorder(mic,{mimeType:type,audioBitsPerSecond:48000}),parts=[];
    r.ondataavailable=e=>e.data.size&&parts.push(e.data);
    const done=new Promise(ok=>{r.onstop=()=>{off();ok(new Blob(parts,{type:type.split(';')[0]}));};});
    r.start(1000);
    // Eight minutes at this quality stays well under the size limit.
    const limit=setTimeout(()=>r.state==='recording'&&r.stop(),480000);
    return {stop(){clearTimeout(limit);if(r.state!=='inactive')r.stop();return done;},cancel(){clearTimeout(limit);if(r.state!=='inactive')r.stop();else off();},done};
  }

  // Runs on the audio thread: any sample rate in, 24 kHz 16-bit pieces out.
  const WORKLET=`registerProcessor('to24k',class extends AudioWorkletProcessor{
    constructor(){super();this.step=sampleRate/${RATE};this.at=0;this.sum=0;this.n=0;this.out=new Int16Array(960);this.i=0;}
    process(inputs){const x=inputs[0][0];if(!x)return true;
      for(const v of x){this.sum+=v;this.n++;this.at+=1;
        while(this.at>=this.step){this.at-=this.step;const s=Math.max(-1,Math.min(1,this.n?this.sum/this.n:v));this.sum=0;this.n=0;
          this.out[this.i++]=s*32767;if(this.i===960){this.port.postMessage(this.out.buffer,[this.out.buffer]);this.out=new Int16Array(960);this.i=0;}}}
      return true;}});`;

  /** A spoken conversation. `on(event)` hears: ready, tutor, learner, quiet, end, error. */
  async function converse(start,on){
    const AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();
    let ws=null,mic=null,over=false,muted=false,next=0,began=0,playing=new Set(),lock=null;
    const finish=(code)=>{
      if(over)return;
      over=true;
      try{ws?.close();}catch{}
      mic?.getTracks().forEach(t=>t.stop());lock?.release?.().catch(()=>{});
      ctx.close().catch(()=>{});
      on({type:code?'error':'end',error:code});
    };
    const hush=()=>{
      const heard=Math.max(0,Math.round((ctx.currentTime-began)*1000)),busy=playing.size;
      for(const s of playing)try{s.stop();}catch{}
      playing.clear();next=0;
      if(busy&&ws.readyState===1)ws.send(JSON.stringify({type:'cut',ms:heard}));
    };
    const play=buffer=>{
      const pcm=new Int16Array(buffer),sound=ctx.createBuffer(1,pcm.length,RATE),f=sound.getChannelData(0);
      for(let i=0;i<pcm.length;i++)f[i]=pcm[i]/32768;
      const s=ctx.createBufferSource();
      s.buffer=sound;s.connect(ctx.destination);
      if(next<ctx.currentTime+0.03){next=ctx.currentTime+0.08;if(!playing.size)began=next;}
      s.start(next);next+=sound.duration;
      playing.add(s);s.onended=()=>{playing.delete(s);if(!playing.size)on({type:'silent'});};
    };
    try{
      // Phones allow sound only when it starts inside the tap.
      ctx.resume();
      mic=await microphone();
      const url=URL.createObjectURL(new Blob([WORKLET],{type:'text/javascript'}));
      await ctx.audioWorklet.addModule(url);URL.revokeObjectURL(url);
      const payload=JSON.stringify(start),proof=await AI().proof('WS','/v1/voice',new TextEncoder().encode(payload));
      ws=new WebSocket(AI().socket());ws.binaryType='arraybuffer';
      await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(AI().fault('offline'));});
      ws.onerror=null;
      ws.onclose=()=>finish('offline');
      ws.onmessage=e=>{
        if(typeof e.data!=='string'){play(e.data);on({type:'sound'});return;}
        const m=JSON.parse(e.data);
        if(m.type==='voice')began=Math.max(ctx.currentTime,next);
        else if(m.type==='quiet'){hush();on(m);}
        else if(m.type==='end'||m.type==='error')finish(m.error);
        else on(m);
      };
      ws.send(JSON.stringify({start:payload,proof}));
      const node=new AudioWorkletNode(ctx,'to24k',{numberOfInputs:1,numberOfOutputs:0});
      node.port.onmessage=e=>{if(!over&&!muted&&ws.readyState===1)ws.send(e.data);};
      ctx.createMediaStreamSource(mic).connect(node);
      lock=await navigator.wakeLock?.request('screen').catch(()=>null);
    }catch(e){finish(e.code||'server');}
    return {end(){try{ws?.send(JSON.stringify({type:'end'}));}catch{}finish();},mute(x){muted=x;return muted;},get over(){return over;}};
  }

  // ---------- Audio lessons ----------
  // The passages are constant 64 kbit/s MP3, so they can be joined into one file.
  // One file keeps playing with the screen locked, and its times follow from size.
  const seconds=n=>n*8/64000;
  async function produce({topic,title,parts,lang,voice},on,signal){
    const files=Array(parts.length);
    let at=0,done=0;
    const work=async()=>{
      for(;;){
        const i=at++;
        if(i>=parts.length)return;
        for(let turn=0;;turn++){
          try{files[i]=await AI().speech(parts[i],lang,voice,signal);break;}
          catch(e){if(turn>1||!['misread','openai_down','openai_busy','offline'].includes(e.code))throw e;}
        }
        on(++done,parts.length);
      }
    };
    await Promise.all([work(),work(),work()]);
    let t=0;
    const marks=files.map(f=>{const x=t;t+=seconds(f.byteLength);return x;});
    const id=[topic,lang,Date.now().toString(36)].join('-');
    const episode={id,topic,title,parts,marks,length:t,lang,voice,at:Date.now(),file:new Blob(files,{type:'audio/mpeg'})};
    await AI().audio.set(id,episode);
    return episode;
  }
  const episodes=async()=>{
    const all=await Promise.all((await AI().audio.keys()).map(k=>AI().audio.get(k)));
    return all.filter(Boolean).sort((a,b)=>b.at-a.at);
  };
  return {record,converse,produce,episodes};
})();
