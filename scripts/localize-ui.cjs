// Mechanical migration of known, static UI labels only. Never touches API values.
const fs=require('fs'),path=require('path'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
const root=path.join(__dirname,'../src/pages');
const dictionary=fs.readFileSync(path.join(__dirname,'../src/localization/messages.js'),'utf8').split('`')[1];
const known=new Set(dictionary.split('\n').map(row=>row.split('|')[0].toLowerCase()));
const match=value=>known.has(value.trim().replace(/\s+/g,' ').toLowerCase());
let count=0,labels=0;
for(const file of fs.readdirSync(root)){
 if(!/\.[jt]sx?$/.test(file)||/test\.|Print|men[uU]/.test(file))continue;
 if(!/^(Crm2|CRM2|NepLms|Neplms|neplms|Fees|Fee|StudentLedger|StudentOnlineFee|CounterFee|InternalMarks|CourseWorkspace|Assessment|Signinpage|Loginstud|MenuPageShell|UserNotifications)/i.test(file))continue;
 const filename=path.join(root,file),source=fs.readFileSync(filename,'utf8');if(source.includes("localization/Localized"))continue;
 let ast;try{ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});}catch{continue;}
 const edits=[];let textUsed=false,propsUsed=false;
 traverse(ast,{
  JSXText(p){const value=p.node.value.trim().replace(/\s+/g,' ');if(!match(value))return;edits.push([p.node.start,p.node.end,`<UiText text=${JSON.stringify(value)}/>`]);textUsed=true;labels++;},
  JSXElement(p){const attrs=p.node.openingElement.attributes.filter(a=>a.type==='JSXAttribute'&&['label','placeholder','title','aria-label'].includes(a.name.name)&&a.value?.type==='StringLiteral'&&match(a.value.value));if(!attrs.length)return;
   const key=p.node.openingElement.attributes.find(a=>a.type==='JSXAttribute'&&a.name.name==='key');
   edits.push([p.node.start,p.node.start,`<Localized ${key?source.slice(key.start,key.end):''} fields={${JSON.stringify(attrs.map(a=>a.name.name))}} element={`]);edits.push([p.node.end,p.node.end,'}/>']);propsUsed=true;labels+=attrs.length;
  }
 });
 if(!edits.length)continue;
 edits.sort((a,b)=>b[0]-a[0]||b[1]-a[1]||(a[2]==='}/>'?1:-1));let result=source;for(const [start,end,value] of edits)result=result.slice(0,start)+value+result.slice(end);
 result=`import ${propsUsed?'Localized':''}${propsUsed&&textUsed?', ':''}${textUsed?'{UiText}':''} from '../localization/Localized';\n`+result;
 try{parser.parse(result,{sourceType:'module',plugins:['jsx']});}catch(error){console.error(file,error.message);continue;}fs.writeFileSync(filename,result);count++;
}
console.log({files:count,labels});
