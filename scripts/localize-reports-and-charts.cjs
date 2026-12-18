const fs=require('fs'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default,parse5=require('parse5');let changed=0;
for(const file of fs.readdirSync('src/pages')){
 if(!/\.[jt]sx?$/.test(file)||/test\./.test(file)||! /^(Crm2|CRM2|NepLms|Neplms|neplms|Fees|Fee|StudentLedger|StudentOnlineFee|CounterFee|InternalMarks|CourseWorkspace|Assessment)/i.test(file))continue;
 const filename='src/pages/'+file,source=fs.readFileSync(filename,'utf8');if(source.includes('/* localized report labels */'))continue;
 const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']}),edits=[],owners=new Set();let charts=false,prints=false,texts=false;
 const owner=p=>{for(let f=p.parentPath;f;f=f.parentPath){if(!f.isFunction())continue;const name=f.node.id?.name||f.parentPath.node.id?.name;if((/^[A-Z]/.test(name||'')||f.parentPath.isExportDefaultDeclaration())&&f.node.body.type==='BlockStatement'){owners.add(f.node.body.start+1);break;}}};
 traverse(ast,{
  JSXElement(p){const name=p.node.openingElement.name.name;
   if(['Bar','Line','Area','Pie','Radar'].includes(name)){
    const attr=p.node.openingElement.attributes.find(a=>a.name?.name==='name');
    if(attr?.value?.type==='StringLiteral'){edits.push([attr.value.start,attr.value.end,`{translateUi(${JSON.stringify(attr.value.value)})}`]);charts=true;owner(p);}
    if(!attr&&name!=='Pie'){const key=p.node.openingElement.attributes.find(a=>a.name?.name==='dataKey');if(key?.value){const value=key.value.type==='StringLiteral'?JSON.stringify(key.value.value):source.slice(key.value.expression.start,key.value.expression.end);edits.push([p.node.openingElement.name.end,p.node.openingElement.name.end,` name={translateUi(${value})}`]);charts=true;owner(p);}}
   }
   if(name==='Alert')for(const child of p.node.children){if(child.type==='JSXExpressionContainer'&&child.expression.type!=='JSXEmptyExpression'&&child.expression.type!=='JSXElement'){edits.push([child.start,child.end,`<UiText text={${source.slice(child.expression.start,child.expression.end)}}/>`]);texts=true;}}
  },
  CallExpression(p){const fn=p.node.callee.name||p.node.callee.property?.name;if(!['alert','confirm'].includes(fn))return;const arg=p.node.arguments[0];if(arg?.type==='StringLiteral'){edits.push([arg.start,arg.end,`translateUi(${JSON.stringify(arg.value)})`]);charts=true;}},
  TemplateLiteral(p){const ancestor=p.findParent(a=>a.isVariableDeclarator()||a.isCallExpression());const varname=ancestor?.node.id?.name;const call=ancestor?.node.callee;
   if(!/html/i.test(varname||'')&&call?.property?.name!=='write')return;
   let html='',segments=[];for(let i=0;i<p.node.quasis.length;i++){const q=p.node.quasis[i];segments.push({start:html.length,end:html.length+q.value.raw.length,source:q.start});html+=q.value.raw;if(i<p.node.expressions.length)html+=`__VALUE_${i}__`;}
   if(!/<[a-z]/i.test(html))return;
   const walk=node=>{if(['style','script'].includes(node.tagName))return;if(node.nodeName==='#text'&&node.sourceCodeLocation){const value=node.value.trim(),loc=node.sourceCodeLocation,segment=segments.find(s=>loc.startOffset>=s.start&&loc.endOffset<=s.end);if(segment&&/[a-z]{2}/i.test(value)&&value.length<1500&&!/__VALUE_|https?:|@|[{}]/.test(value)){const prefix=node.value.match(/^\s*/)[0],suffix=node.value.match(/\s*$/)[0];edits.push([segment.source+loc.startOffset-segment.start,segment.source+loc.endOffset-segment.start,`${prefix}\${printUi(${JSON.stringify(value)})}${suffix}`]);prints=true;}}
    (node.childNodes||[]).forEach(walk);
   };walk(parse5.parseFragment(html,{sourceCodeLocationInfo:true}));
  }
 });
 if(!edits.length)continue;owners.forEach(offset=>edits.push([offset,offset,'useUiLocale();']));let result=source;
 for(const [start,end,value]of edits.sort((a,b)=>b[0]-a[0]||b[1]-a[1]))result=result.slice(0,start)+value+result.slice(end);
 if(charts)result="import {translateUi} from '../localization';\n"+result;
 if(owners.size)result="import {useUiLocale} from '../localization/Localized';\n"+result;
 if(prints)result="import {printUi} from '../localization/printUi';\n"+result;
 if(texts&&!/import .*\{UiText\}/.test(result))result="import {UiText} from '../localization/Localized';\n"+result;
 result='/* localized report labels */\n'+result;parser.parse(result,{sourceType:'module',plugins:['jsx']});fs.writeFileSync(filename,result);changed++;
}
console.log({changed});
