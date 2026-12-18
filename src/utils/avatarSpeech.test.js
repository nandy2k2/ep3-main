import {AvatarSpeech} from './avatarSpeech';
test('mouth movement starts with speech, follows boundaries, and stops cleanly',()=>{
 let tick;const env={performance:{now:()=>0},requestAnimationFrame:jest.fn(fn=>{tick=fn;return 1;}),cancelAnimationFrame:jest.fn(),SpeechSynthesisUtterance:function(text){this.text=text;},speechSynthesis:{speak:jest.fn(),cancel:jest.fn()}},events={mouth:jest.fn(),speaking:jest.fn()};
 const speech=new AvatarSpeech(env,events);speech.speak('A document answer.');const u=speech.utterance;expect(events.speaking).not.toHaveBeenCalledWith(true);u.onstart();expect(events.speaking).toHaveBeenLastCalledWith(true);tick(100);expect(events.mouth).toHaveBeenCalled();u.onboundary({charIndex:11});u.onend();expect(events.speaking).toHaveBeenLastCalledWith(false);expect(events.mouth).toHaveBeenLastCalledWith(0,1);expect(env.cancelAnimationFrame).toHaveBeenCalled();
});
test('unsupported speech reports a text-only fallback',()=>{const error=jest.fn();new AvatarSpeech({}, {error}).speak('Answer');expect(error).toHaveBeenCalledWith(expect.stringContaining('transcript'));});
