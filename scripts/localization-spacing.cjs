const fs=require('fs'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
for(const file of fs.readdirSync('src/pages')){
 if(!/\.[jt]sx?$/.test(file))continue;const filename='src/pages/'+file,source=fs.readFileSync(filename,'utf8');if(!source.includes('localization/Localized'))continue;const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']}),edits=[];
 traverse(ast,{JSXElement(p){if(p.node.openingElement.name.name!=='UiText'||p.listKey!=='children')return;const attr=p.node.openingElement.attributes.find(a=>a.name?.name==='text');if(attr?.value?.type!=='StringLiteral')return;
  const siblings=p.parent.children,index=siblings.indexOf(p.node),previous=siblings[index-1],next=siblings[index+1];let value=attr.value.value;
  if(next?.type==='JSXExpressionContainer'&&next.expression.type!=='JSXEmptyExpression'&&!/\s$|#$/.test(value)&&/[a-z.:=]$/i.test(value))value+=' ';
  if(previous?.type==='JSXExpressionContainer'&&/^[a-z=]/i.test(value))value=' '+value;
  if(value!==attr.value.value)edits.push([attr.value.start,attr.value.end,JSON.stringify(value)]);
 }});if(!edits.length)continue;let result=source;for(const [start,end,value]of edits.sort((a,b)=>b[0]-a[0]))result=result.slice(0,start)+value+result.slice(end);fs.writeFileSync(filename,result);
}
