import React from 'react';
import {Link,Typography} from '@mui/material';
export const safeHelpPath=value=>/^\/(?!\/)[A-Za-z0-9/_-]*(?:\?[A-Za-z0-9%=&_.~-]*)?(?:#[A-Za-z0-9_-]+)?$/.test(value);
export default function AiHelpReplyText({text='',sx={}}){
 const content=String(text),parts=[];let start=0;
 for(const match of content.matchAll(/\[([^\]\n]{1,200})\]\((\/[^)\s]+)\)/g)){
  parts.push(content.slice(start,match.index));
  parts.push(safeHelpPath(match[2])?<Link key={match.index} href={match[2]} underline="always">{match[1]}</Link>:match[0]);
  start=match.index+match[0].length;
 }
 parts.push(content.slice(start));
 return <Typography component="div" sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',...sx}}>{parts}</Typography>;
}
