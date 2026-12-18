const fs=require('fs'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
for(const file of fs.readdirSync('src/pages')){
 if(!/\.[jt]sx?$/.test(file)||/test\./.test(file)||! /^(Crm2|NepLms|neplms|Fees|Fee|StudentLedger|StudentOnlineFee|CounterFee|InternalMarks|CourseWorkspace|Assessment)/i.test(file))continue;
 const filename='src/pages/'+file,source=fs.readFileSync(filename,'utf8');if(source.includes('/* localized dynamic print labels */'))continue;const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']}),edits=[];
 traverse(ast,{CallExpression(p){if(!['esc','escape'].includes(p.node.callee.name))return;const arg=p.node.arguments[0];if(!arg||!(arg.type==='Identifier'&&['label','title'].includes(arg.name)||arg.type==='CallExpression'&&arg.callee.name==='title'))return;
  let f=p.getFunctionParent(),print=false;while(f){if(/print|html/i.test(f.node.id?.name||f.parentPath.node.id?.name||'')){print=true;break;}f=f.getFunctionParent();}if(!print)return;
  edits.push([arg.start,arg.end,`translateUi(${source.slice(arg.start,arg.end)})`]);
 }});if(!edits.length)continue;let result=source;for(const [start,end,value]of edits.sort((a,b)=>b[0]-a[0]))result=result.slice(0,start)+value+result.slice(end);if(!source.includes('import {translateUi}'))result="import {translateUi} from '../localization';\n"+result;result='/* localized dynamic print labels */\n'+result;parser.parse(result,{sourceType:'module',plugins:['jsx']});fs.writeFileSync(filename,result);
}
