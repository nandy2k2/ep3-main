import i18next from 'i18next';
import {initReactI18next} from 'react-i18next';
import {messages} from './messages';
import {expandedMessages} from './expandedMessages';
import {additionalTranslation} from './cloud';
const resources=Object.fromEntries(Object.keys(messages).map(language=>[language,{...messages[language],...expandedMessages[language]}]));
export const languages=[['en','English'],['hi','हिन्दी'],['kn','ಕನ್ನಡ'],['bn','বাংলা'],['gu','ગુજરાતી']];
export const validLanguage=value=>languages.some(([code])=>code===value);
let loginChoice=null;
export const chooseLoginLanguage=language=>{if(validLanguage(language))loginChoice=language;};
export const consumeLoginLanguage=()=>{const choice=loginChoice;loginChoice=null;return choice;};
let initial='en';
try{initial=localStorage.getItem('campus.language')||'en';}catch{}
export const i18n=i18next.createInstance();
i18n.use(initReactI18next).init({lng:validLanguage(initial)?initial:'en',fallbackLng:'en',supportedLngs:languages.map(([code])=>code),resources:Object.fromEntries(Object.entries(resources).map(([language,translation])=>[language,{translation}])),keySeparator:false,initImmediate:false,interpolation:{escapeValue:false}});
const commands={add:{hi:n=>`${n} जोड़ें`,kn:n=>`${n} ಸೇರಿಸಿ`,bn:n=>`${n} যোগ করুন`,gu:n=>`${n} ઉમેરો`},edit:{hi:n=>`${n} संपादित करें`,kn:n=>`${n} ಸಂಪಾದಿಸಿ`,bn:n=>`${n} সম্পাদনা করুন`,gu:n=>`${n}માં ફેરફાર કરો`},select:{hi:n=>`${n} चुनें`,kn:n=>`${n} ಆಯ್ಕೆಮಾಡಿ`,bn:n=>`${n} নির্বাচন করুন`,gu:n=>`${n} પસંદ કરો`},total:{hi:n=>`कुल ${n}`,kn:n=>`ಒಟ್ಟು ${n}`,bn:n=>`মোট ${n}`,gu:n=>`કુલ ${n}`}};
export function translateUi(value){
 if(typeof value!=='string')return value;
 if(i18n.language==='en')return value;
 const key=value.trim().replace(/\s+/g,' ').toLowerCase();
 const spaced=text=>`${value.match(/^\s*/)[0]}${text}${value.match(/\s*$/)[0]}`;
 if(resources.en[key])return spaced(i18n.t(key));
 const parts=key.split(/\s+·\s+/);
 if(parts.length>1&&parts.every(part=>resources.en[part]))return spaced(parts.map(part=>i18n.t(part)).join(' · '));
 const punctuated=key.match(/^(.+?)\s*([:*()]+)$/);
 if(punctuated&&resources.en[punctuated[1]])return spaced(`${i18n.t(punctuated[1])}${punctuated[2]}`);
 const command=key.match(/^(add|edit|select|total) (.+)$/);
 if(command&&resources.en[command[2]])return spaced(commands[command[1]][i18n.language](i18n.t(command[2])));
 const additional=additionalTranslation(value,i18n.language);
 return additional===value?value:spaced(additional);
}
export async function setLanguage(language){
 if(!validLanguage(language))return;
 await i18n.changeLanguage(language);
 document.documentElement.lang=language;
 try{localStorage.setItem('campus.language',language);}catch{}
}
if(typeof document!=='undefined')document.documentElement.lang=i18n.language;
if(typeof window!=='undefined')window.addEventListener('storage',event=>{
 if(event.key==='campus.language'&&validLanguage(event.newValue)&&event.newValue!==i18n.language)setLanguage(event.newValue);
});
