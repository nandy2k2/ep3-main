const fs=require('fs'),path=require('path'),crypto=require('crypto'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
const root=path.join(__dirname,'../src/pages');const catalog={};let pages=0,labels=0;
const normalize=value=>value.trim().replace(/\s+/g,' ');
function register(value){const text=normalize(value);if(!text||text.length>1500||!/[a-z]{2}/i.test(text)||/https?:|[\w.+-]+@[\w.-]+|[{}<>]|(?:password|secret|api.?key)\s*[:=]/i.test(text))return false;catalog[text.toLowerCase()]={id:crypto.createHash('sha256').update(text.toLowerCase()).digest('hex').slice(0,20),text};return true;}
for(const file of fs.readdirSync(root)){
 if(!/\.[jt]sx?$/.test(file)||/test\.|men[uU]|Print/.test(file)||! /^(Crm2|CRM2|NepLms|Neplms|neplms|Fees|Fee|StudentLedger|StudentOnlineFee|CounterFee|InternalMarks|CourseWorkspace|Assessment|Signinpage|Loginstud|MenuPageShell|UserNotifications)/i.test(file))continue;
 const filename=path.join(root,file),source=fs.readFileSync(filename,'utf8');const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});const edits=[];
 traverse(ast,{
  JSXText(p){if(p.parent.openingElement?.name.name==='UiText'||['script','style','option'].includes(p.parent.openingElement?.name.name))return;const text=normalize(p.node.value);if(!register(text))return;edits.push([p.node.start,p.node.end,`<UiText text=${JSON.stringify(text)}/>`]);labels++;},
  JSXAttribute(p){const name=p.node.name.name;
   if(p.parent.name.name==='UiText'&&name==='text'&&p.node.value?.type==='StringLiteral')register(p.node.value.value);
   if(p.parent.name.name==='UiTemplate'&&name==='template'&&p.node.value?.type==='StringLiteral')register(p.node.value.value);
   if(['label','title','placeholder','aria-label','helperText','name'].includes(name)&&p.node.value?.type==='StringLiteral'){
    // name is translated only on chart series, never on form controls.
    if(name==='name'&&!['Bar','Line','Area','Pie','Radar'].includes(p.parent.name.name))return;
    const value=p.node.value.value;if(!register(value))return;
    if(['label','helperText'].includes(name)&&['TextField','Tab','FormControlLabel','Chip','InputLabel'].includes(p.parent.name.name)){edits.push([p.node.value.start,p.node.value.end,`{<UiText text=${JSON.stringify(value)}/>} `]);labels++;}
   }
  },
  ObjectProperty(p){if(['headerName','label','name','message'].includes(p.node.key.name||p.node.key.value)&&p.node.value.type==='StringLiteral')register(p.node.value.value);}
 });
 // Collect JSX-free validation and notification literals without changing values sent to APIs.
 traverse(ast,{CallExpression(p){if(/^(alert|confirm|setMessage|setError|setNotice|setToast|enqueueSnackbar|translateUi|printUi)$/.test(p.node.callee.name||p.node.callee.property?.name||''))for(const arg of p.node.arguments)if(arg.type==='StringLiteral')register(arg.value);}});
 if(!edits.length)continue;let result=source;for(const [start,end,value]of edits.sort((a,b)=>b[0]-a[0]||b[1]-a[1]))result=result.slice(0,start)+value+result.slice(end);
 if(!/import .*\{UiText\}/.test(result))result="import {UiText} from '../localization/Localized';\n"+result;
 try{parser.parse(result,{sourceType:'module',plugins:['jsx']});}catch(error){throw Error(file+': '+error.message);}fs.writeFileSync(filename,result);pages++;
}
// Include static menu text, but never migrate menu trees before permission processing.
for(const file of ['menuall.js','menustud1.js']){const ast=parser.parse(fs.readFileSync(path.join(root,file),'utf8'),{sourceType:'module',plugins:['jsx']});traverse(ast,{JSXText(p){register(p.node.value);},JSXAttribute(p){if(p.node.name.name==='primary'&&p.node.value?.type==='StringLiteral')register(p.node.value.value);},ObjectProperty(p){if(['title','group','name','label'].includes(p.node.key.name)&&p.node.value.type==='StringLiteral')register(p.node.value.value);},ArrayExpression(p){if(p.node.elements.some(e=>e?.type==='StringLiteral'&&e.value.startsWith('/')))p.node.elements.filter(e=>e?.type==='StringLiteral'&&!e.value.startsWith('/')).forEach(e=>register(e.value));}});}
const content=JSON.stringify(catalog,null,2)+'\n';fs.writeFileSync(path.join(__dirname,'../src/localization/catalog.json'),content);fs.mkdirSync(path.join(__dirname,'../../backend-main/config'),{recursive:true});fs.writeFileSync(path.join(__dirname,'../../backend-main/config/uiTranslationCatalog.json'),content);console.log({pages,labels,catalog:Object.keys(catalog).length});
