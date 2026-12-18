const fs=require('fs'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
const staticValue=node=>node&&(['StringLiteral','NumericLiteral','BooleanLiteral','NullLiteral'].includes(node.type)||node.type==='ArrayExpression'&&node.elements.every(staticValue)||node.type==='ObjectExpression'&&node.properties.every(p=>p.type==='ObjectProperty'&&staticValue(p.value)));
for(const file of fs.readdirSync('src/pages')){
 if(!/\.[jt]sx?$/.test(file)||/test\./.test(file)||! /^(Crm2|NepLms|neplms|Fees|Fee|StudentLedger|StudentOnlineFee|CounterFee|InternalMarks|CourseWorkspace|Assessment)/i.test(file))continue;
 const filename='src/pages/'+file,source=fs.readFileSync(filename,'utf8');if(source.includes('/* localized enum labels */'))continue;const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']}),edits=[];
 traverse(ast,{JSXExpressionContainer(p){if(!['MenuItem','Button','Tab','Typography'].includes(p.parent.openingElement?.name.name)||!['Identifier','MemberExpression'].includes(p.node.expression.type))return;
  let map=p.findParent(a=>a.isCallExpression()&&a.node.callee.property?.name==='map');if(!map)return;let array=map.node.callee.object;
  if(array.type==='Identifier')array=map.scope.getBinding(array.name)?.path.node.init;
  if(array?.type!=='ArrayExpression'||!array.elements.every(staticValue))return;
  const expression=p.node.expression;edits.push([p.node.start,p.node.end,`<UiText text={${source.slice(expression.start,expression.end)}}/>`]);
 }});if(!edits.length)continue;let result=source;for(const [start,end,value]of edits.sort((a,b)=>b[0]-a[0]))result=result.slice(0,start)+value+result.slice(end);if(!/import .*\{UiText\}/.test(result))result="import {UiText} from '../localization/Localized';\n"+result;result='/* localized enum labels */\n'+result;parser.parse(result,{sourceType:'module',plugins:['jsx']});fs.writeFileSync(filename,result);
}
