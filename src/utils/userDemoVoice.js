export const words=text=>String(text||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
export function isEcho(text,spoken){const tokens=words(text),known=new Set(words(spoken));return tokens.length>0&&tokens.filter(t=>known.has(t)).length/tokens.length>=0.8;}
export class DemoVoice {
 constructor(env,events){this.env=env;this.events=events;this.running=false;this.listening=false;this.serial=0;this.spoken='';this.echoUntil=0;this.failures=0;}
 status(value){this.events.status(value);}
 start(){this.running=true;this.failures=0;this.listen();}
 listen(){
  const Recognition=this.env.SpeechRecognition||this.env.webkitSpeechRecognition;
  if(!Recognition){this.events.error('Voice recognition is unavailable in this browser. You can still listen to narration and type questions.');return;}
  if(this.recognition)return;
  const r=new Recognition();this.recognition=r;r.lang='en-IN';r.continuous=true;r.interimResults=true;
  r.onstart=()=>{this.listening=true;if(!this.speaking)this.status('Listening');};
  r.onresult=e=>{let interim='',final='';for(let i=e.resultIndex;i<e.results.length;i++){const text=e.results[i][0].transcript;if(e.results[i].isFinal)final+=' '+text;else interim+=' '+text;}
   const text=(final||interim).trim();if(!text)return;
   if((this.speaking||Date.now()<this.echoUntil)&&isEcho(text,this.spoken))return;
   this.events.interim(text);
   if(words(text).length>=2){if(this.speaking)this.cancelSpeech();this.events.interrupted();this.status('Listening');}
   if(final.trim()){this.events.interim('');this.events.question(final.trim());}
  };
  r.onerror=e=>{if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){this.running=false;this.status('Microphone unavailable');this.events.error('Microphone access failed. Allow microphone permission and try again, or type your question.');}else if(e.error!=='no-speech'&&e.error!=='aborted'){this.failures++;if(this.failures>=3){this.running=false;this.status('Microphone unavailable');}this.events.error('Speech recognition connection failed. Use Ask to retry or type your question.');}};
  r.onend=()=>{this.recognition=null;this.listening=false;if(this.running)this.restart=setTimeout(()=>this.listen(),Math.min(8000,400*Math.pow(2,this.failures)));};
  try{r.start();}catch{this.recognition=null;this.running=false;this.events.error('Could not start the microphone. Try Ask again.');}
 }
 cancelSpeech(){this.serial++;clearTimeout(this.warning);this.env.speechSynthesis?.cancel();this.speaking=false;this.echoUntil=Date.now()+900;}
 speak(text,{voice,rate=1,onEnd}={}){
  this.cancelSpeech();const serial=this.serial;this.spoken=text;
  if(!this.env.speechSynthesis||!this.env.SpeechSynthesisUtterance){this.status('Text only');this.events.error('Speech playback is unavailable in this browser. The transcript is available below.');return;}
  const u=new this.env.SpeechSynthesisUtterance(text);this.utterance=u;u.lang='en-IN';u.rate=rate;if(voice)u.voice=voice;
  this.speaking=true;this.status('Speaking');
  u.onstart=()=>{if(serial===this.serial)clearTimeout(this.warning);};
  u.onend=()=>{if(serial!==this.serial)return;this.speaking=false;this.echoUntil=Date.now()+900;this.status(this.running?'Listening':'Paused');onEnd?.();};
  u.onerror=e=>{if(serial!==this.serial||['interrupted','canceled'].includes(e.error))return;this.speaking=false;clearTimeout(this.warning);this.status('Paused');this.events.error('Speech playback failed. Select another voice or replay.');};
  this.warning=setTimeout(()=>{if(serial===this.serial)this.events.error('If no voice is audible, check your browser sound permission, output device and selected voice, then replay.');},5000);
  this.env.speechSynthesis.resume();this.env.speechSynthesis.speak(u);
 }
 interrupt(){this.cancelSpeech();this.spoken='';this.echoUntil=0;this.events.interrupted();this.start();this.status('Listening');}
 stop(){this.running=false;clearTimeout(this.restart);this.cancelSpeech();const r=this.recognition;this.recognition=null;if(r){r.onend=null;r.onresult=null;r.onerror=null;try{r.abort();}catch{}}this.status('Stopped');this.events.interim('');}
}
