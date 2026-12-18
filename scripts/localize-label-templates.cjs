const fs=require('fs'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
for(const file of fs.readdirSync('src/pages')){
 if(!/\.[jt]sx?$/.test(file)||/test\./.test(file)||! /^(Crm2|NepLms|neplms|Fees|Fee|StudentLedger|StudentOnlineFee|CounterFee|InternalMarks|CourseWorkspace|Assessment)/i.test(file))continue;
 const filename='src/pages/'+file,source=fs.readFileSync(filename,'utf8'),ast=parser.parse(source,{sourceType:'module',plugins:['jsx']}),edits=[];
 traverse(ast,{JSXAttribute(p){if(p.node.name.name!=='label'||!['TextField','Chip','Tab','FormControlLabel'].includes(p.parent.name.name))return;const expression=p.node.value?.expression;if(expression?.type!=='TemplateLiteral')return;
  let template='';expression.quasis.forEach((q,index)=>{template+=q.value.cooked;if(index<expression.expressions.length)template+=`__ARG_${index}__`;});if(!/[a-z]{2}/i.test(template))return;
  edits.push([p.node.value.start,p.node.value.end,`{<UiTemplate template=${JSON.stringify(template)} values={[${expression.expressions.map(e=>source.slice(e.start,e.end)).join(',')}]}/>} `]);
 }});if(!edits.length)continue;let result=source;for(const [start,end,value]of edits.sort((a,b)=>b[0]-a[0]))result=result.slice(0,start)+value+result.slice(end);if(!source.includes('import {UiTemplate}'))result="import {UiTemplate} from '../localization/Localized';\n"+result;parser.parse(result,{sourceType:'module',plugins:['jsx']});fs.writeFileSync(filename,result);
}
