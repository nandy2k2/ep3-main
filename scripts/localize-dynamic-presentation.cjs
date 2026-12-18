const fs=require('fs'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;let changed=0;
const tags=new Set(['Typography','Button','MenuItem','Alert','DialogTitle','DialogContentText','Chip']);
for(const file of fs.readdirSync('src/pages')){
 if(!/\.[jt]sx?$/.test(file)||/test\./.test(file)||! /^(Crm2|NepLms|neplms|Fees|Fee|StudentLedger|StudentOnlineFee|CounterFee|InternalMarks|CourseWorkspace|Assessment|Signinpage)/i.test(file))continue;
 const filename='src/pages/'+file,source=fs.readFileSync(filename,'utf8');if(source.includes('/* localized dynamic presentation */'))continue;
 const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']}),edits=[];let text=false,template=false,props=false;
 function fragment(expression){
  if(expression.type==='TemplateLiteral'){
   let value='';expression.quasis.forEach((part,index)=>{value+=part.value.cooked;if(index<expression.expressions.length)value+=`__ARG_${index}__`;});if(!/[a-z]{2}/i.test(value))return;
   template=true;return `<UiTemplate template=${JSON.stringify(value)} values={[${expression.expressions.map(e=>source.slice(e.start,e.end)).join(',')}]}/>`;
  }
  if(['ConditionalExpression','StringLiteral'].includes(expression.type)){text=true;return `<UiText text={${source.slice(expression.start,expression.end)}}/>`;}
 }
 traverse(ast,{
  JSXElement(p){const name=p.node.openingElement.name.name;
   if(tags.has(name))for(const child of p.node.children){if(child.type!=='JSXExpressionContainer')continue;const replacement=fragment(child.expression);if(replacement)edits.push([child.start,child.end,replacement]);}
   const columns=p.node.openingElement.attributes.some(a=>a.name?.name==='columns');
   const attrFields=p.node.openingElement.attributes.filter(a=>['placeholder','title','aria-label'].includes(a.name?.name)&&a.value?.type==='StringLiteral').map(a=>a.name.name);
   const wrapped=p.parent.type==='JSXExpressionContainer'&&p.parentPath.parent.type==='JSXAttribute'&&p.parentPath.parent.name.name==='element';
   if(!wrapped&&(columns||attrFields.length&&['TextField','IconButton','Button'].includes(name))){const fields=[...(columns?['columns']:[]),...attrFields],key=p.node.openingElement.attributes.find(a=>a.name?.name==='key');edits.push([p.node.start,p.node.start,`<Localized ${key?source.slice(key.start,key.end):''} fields={${JSON.stringify(fields)}} element={`]);edits.push([p.node.end,p.node.end,'}/>']);props=true;}
   if(name==='Localized'){
    const el=p.node.openingElement.attributes.find(a=>a.name?.name==='element')?.value?.expression,fields=p.node.openingElement.attributes.find(a=>a.name?.name==='fields')?.value?.expression;
    if(el?.type==='JSXElement'&&fields?.type==='ArrayExpression'){
     const all=fields.elements.map(e=>e.value);for(const a of el.openingElement.attributes)if(['placeholder','title','aria-label'].includes(a.name?.name)&&a.value?.type==='StringLiteral'&&!all.includes(a.name.name))all.push(a.name.name);
     if(all.length!==fields.elements.length)edits.push([fields.start,fields.end,JSON.stringify(all)]);
    }
   }
  }
 });
 if(!edits.length)continue;let result=source;for(const [start,end,value]of edits.sort((a,b)=>b[0]-a[0]||b[1]-a[1]||(a[2]==='}/>'?1:-1)))result=result.slice(0,start)+value+result.slice(end);
 if(template)result="import {UiTemplate} from '../localization/Localized';\n"+result;
 if(text&&!/import .*\{UiText\}/.test(result))result="import {UiText} from '../localization/Localized';\n"+result;
 if(props&&!/^import Localized[, ]/m.test(result))result="import Localized from '../localization/Localized';\n"+result;
 result='/* localized dynamic presentation */\n'+result;parser.parse(result,{sourceType:'module',plugins:['jsx']});fs.writeFileSync(filename,result);changed++;
}
console.log({changed});
