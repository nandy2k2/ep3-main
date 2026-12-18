import {DemoVoice,isEcho} from './userDemoVoice';
function setup(){
 const instances=[];class Recognition{constructor(){instances.push(this);}start(){this.onstart?.();}abort(){this.aborted=true;}}
 class Utterance{constructor(text){this.text=text;}}
 const speechSynthesis={cancel:jest.fn(),resume:jest.fn(),speak:jest.fn(u=>u.onstart?.())};
 const events={status:jest.fn(),error:jest.fn(),interim:jest.fn(),question:jest.fn(),interrupted:jest.fn()};
 const engine=new DemoVoice({SpeechRecognition:Recognition,SpeechSynthesisUtterance:Utterance,speechSynthesis},events);
 return {engine,events,instances,speechSynthesis,result(text,final=true){const r=[{transcript:text}];r.isFinal=final;instances.at(-1).onresult({resultIndex:0,results:[r]});}};
}
beforeEach(()=>jest.useFakeTimers());afterEach(()=>{jest.clearAllTimers();jest.useRealTimers();});
test('speaks audibly through synthesis without immediately cancelling on recognition start',()=>{
 const f=setup();f.engine.start();f.engine.speak('Open user management and add a faculty account.');expect(f.speechSynthesis.speak).toHaveBeenCalledTimes(1);expect(f.engine.speaking).toBe(true);expect(f.engine.listening).toBe(true);f.engine.stop();
});
test('own narration is filtered but different voice question interrupts and submits',()=>{
 const f=setup();f.engine.start();f.engine.speak('Select academic year and program to add students.');f.result('Select academic year and program');expect(f.events.question).not.toHaveBeenCalled();expect(f.engine.speaking).toBe(true);
 f.result('Why is my email rejected',false);expect(f.engine.speaking).toBe(false);expect(f.events.interrupted).toHaveBeenCalled();f.result('Why is my email rejected');expect(f.events.question).toHaveBeenCalledWith('Why is my email rejected');f.engine.stop();
});
test('Ask stops narration immediately and clears echo suppression',()=>{
 const f=setup();f.engine.speak('How to add users');f.engine.interrupt();f.result('How to add users');expect(f.events.question).toHaveBeenCalledWith('How to add users');f.engine.stop();
});
test('recognition restarts after service end without toggling UI state, stop prevents restart',()=>{
 const f=setup();f.engine.start();f.events.status.mockClear();f.instances[0].onend();expect(f.events.status).not.toHaveBeenCalled();jest.advanceTimersByTime(400);expect(f.instances.length).toBe(2);f.engine.stop();jest.advanceTimersByTime(1000);expect(f.instances.length).toBe(2);expect(f.instances.at(-1).aborted).toBe(true);
});
test('denied permission halts restart and cancelled utterances cannot advance slides',()=>{
 const f=setup(),end=jest.fn();f.engine.start();f.engine.speak('Narration',{onEnd:end});const old=f.engine.utterance;f.engine.cancelSpeech();old.onend();expect(end).not.toHaveBeenCalled();f.instances[0].onerror({error:'not-allowed'});f.instances[0].onend();jest.advanceTimersByTime(1000);expect(f.instances.length).toBe(1);expect(f.events.error).toHaveBeenCalled();f.engine.stop();
});
test('unsupported microphone still allows narration and transcript fallback',()=>{
 const f=setup();delete f.engine.env.SpeechRecognition;f.engine.start();expect(f.events.error).toHaveBeenCalled();f.engine.speak('Welcome');expect(f.speechSynthesis.speak).toHaveBeenCalled();f.engine.stop();expect(isEcho('Welcome','Welcome to the demo')).toBe(true);
});
test('repeated network failures back off and eventually stop instead of blinking forever',()=>{
 const f=setup();f.engine.start();for(let i=0;i<3;i++){f.instances.at(-1).onerror({error:'network'});f.instances.at(-1).onend();jest.advanceTimersByTime(2000);}expect(f.engine.running).toBe(false);expect(f.instances.length).toBe(3);f.engine.stop();
});
