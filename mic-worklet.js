// Runs on the audio thread: any sample rate in, 24 kHz 16-bit pieces of 40 ms out.
registerProcessor('to24k',class extends AudioWorkletProcessor{
  constructor(){super();this.step=sampleRate/24000;this.at=0;this.sum=0;this.n=0;this.out=new Int16Array(960);this.i=0;}
  process(inputs){
    const x=inputs[0][0];
    if(!x)return true;
    for(const v of x){
      this.sum+=v;this.n++;this.at++;
      while(this.at>=this.step){
        this.at-=this.step;
        const s=Math.max(-1,Math.min(1,this.n?this.sum/this.n:v));
        this.sum=0;this.n=0;this.out[this.i++]=s*32767;
        if(this.i===960){this.port.postMessage(this.out.buffer,[this.out.buffer]);this.out=new Int16Array(960);this.i=0;}
      }
    }
    return true;
  }
});
