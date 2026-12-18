const fs=require('fs'),path=require('path'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
const root=path.join(__dirname,'../src/pages');let count=0;
for(const file of fs.readdirSync(root)){
 if(!/\.[jt]sx?$/.test(file)||/test\.|Print|men[uU]/.test(file)||! /^(Crm2|NepLms|Neplms|neplms|Fees|Fee|StudentLedger|StudentOnlineFee|CounterFee|InternalMarks|CourseWorkspace|Assessment|MenuPageShell)/i.test(file))continue;
 const filename=path.join(root,file),source=fs.readFileSync(filename,'utf8');if(source.includes('/* localized dynamic props */'))continue;
 let ast;try{ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});}catch{continue;}
 const edits=[];traverse(ast,{JSXElement(p){
  if(p.parent.type==='JSXExpressionContainer'&&p.parentPath.parent.type==='JSXAttribute'&&p.parentPath.parent.name.name==='element')return;
  const fields=p.node.openingElement.attributes.filter(a=>a.type==='JSXAttribute'&&['label','placeholder','title','aria-label'].includes(a.name.name)&&a.value?.type==='JSXExpressionContainer').map(a=>a.name.name);
  if(p.node.openingElement.name.name==='DataGrid')fields.push('columns');if(!fields.length)return;
  const key=p.node.openingElement.attributes.find(a=>a.type==='JSXAttribute'&&a.name.name==='key');
  edits.push([p.node.start,`<Localized ${key?source.slice(key.start,key.end):''} fields={${JSON.stringify(fields)}} element={`]);edits.push([p.node.end,'}/>']);
 }});
 if(!edits.length)continue;edits.sort((a,b)=>b[0]-a[0]||(a[1]==='}/>'?1:-1));let result=source;for(const [offset,value] of edits)result=result.slice(0,offset)+value+result.slice(offset);
 if(!/^import Localized[, ]/m.test(result))result="import Localized from '../localization/Localized';\n"+result;
 result='/* localized dynamic props */\n'+result;try{parser.parse(result,{sourceType:'module',plugins:['jsx']});}catch(error){console.log(file,error.message);continue;}fs.writeFileSync(filename,result);count++;
}
console.log({files:count});
