const fs=require('fs'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
for(const file of fs.readdirSync('src/pages')){
 if(!/\.[jt]sx?$/.test(file))continue;const filename='src/pages/'+file,source=fs.readFileSync(filename,'utf8');if(!source.includes('localization/Localized'))continue;
 const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']}),edits=[];
 traverse(ast,{JSXElement(p){if(p.node.openingElement.name.name!=='Localized')return;const element=p.node.openingElement.attributes.find(a=>a.name?.name==='element')?.value?.expression;if(element?.openingElement?.name.name!=='Tab')return;
  let replacement=source.slice(element.start,element.end),label=element.openingElement.attributes.find(a=>a.name?.name==='label');if(!label)return;
  const text=label.value.type==='StringLiteral'?JSON.stringify(label.value.value):source.slice(label.value.expression.start,label.value.expression.end);
  replacement=replacement.slice(0,label.value.start-element.start)+`{<UiText text={${text}}/>}`+replacement.slice(label.value.end-element.start);edits.push([p.node.start,p.node.end,replacement]);p.skip();
 }});
 if(!edits.length)continue;let result=source;for(const [start,end,value] of edits.sort((a,b)=>b[0]-a[0]))result=result.slice(0,start)+value+result.slice(end);
 if(!/import .*\{UiText\}/.test(result))result="import {UiText} from '../localization/Localized';\n"+result;parser.parse(result,{sourceType:'module',plugins:['jsx']});fs.writeFileSync(filename,result);
}
