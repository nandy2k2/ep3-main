export class AvatarSpeech {
 constructor(env,events={}) { this.env=env;this.events=events;this.serial=0; }
 stop() { this.serial++;if(this.frame)this.env.cancelAnimationFrame(this.frame);this.frame=null;if(this.utterance)this.env.speechSynthesis?.cancel();this.utterance=null;this.events.mouth?.(0,1);this.events.speaking?.(false); }
 speak(text,voice) {
  this.stop();const id=this.serial;
  if(!this.env.speechSynthesis||!this.env.SpeechSynthesisUtterance){this.events.error?.('Speech is unavailable in this browser. Your answer is available in the transcript.');return;}
  const utterance=new this.env.SpeechSynthesisUtterance(text);this.utterance=utterance;utterance.lang=voice?.lang||'en-IN';if(voice)utterance.voice=voice;
  let anchor=0,since=0;
  const tick=time=>{
   if(id!==this.serial)return;
   const elapsed=(time-since)/1000,index=anchor+Math.floor(elapsed*13),char=text[index]||' ';
   const open=/[aeiou]/i.test(char)?0.85:/[bmp\s.,]/i.test(char)?0.08:0.38;
   const pause=index>=text.length;
   this.events.mouth?.(pause?0.08:open,/^[ou]$/i.test(char)?0.7:1);
   this.frame=this.env.requestAnimationFrame(tick);
  };
  utterance.onstart=()=>{if(id!==this.serial)return;since=this.env.performance.now();this.events.speaking?.(true);this.frame=this.env.requestAnimationFrame(tick);};
  utterance.onboundary=e=>{if(id!==this.serial)return;anchor=e.charIndex;since=this.env.performance.now();};
  utterance.onend=()=>{if(id===this.serial)this.stop();};
  utterance.onerror=e=>{if(id!==this.serial)return;this.stop();if(!['interrupted','canceled'].includes(e.error))this.events.error?.('Speech playback failed. Select another voice and replay.');};
  this.env.speechSynthesis.speak(utterance);
 }
}
