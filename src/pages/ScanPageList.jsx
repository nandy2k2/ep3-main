import React,{memo,useState} from 'react';
import {Box,IconButton,Paper,Stack,Tooltip,Typography} from '@mui/material';
import {ArrowBack,ArrowForward,Delete,Edit,DragIndicator} from '@mui/icons-material';
export default memo(function ScanPageList({pages,disabled,onEdit,onMove,onRemove,dragEnabled=false,onReorder}){
  const [dragged,setDragged]=useState(null),[over,setOver]=useState(null);
  return <Box sx={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(155px,1fr))',gap:2}}>{pages.map((page,index)=><Paper
    variant="outlined" key={page.id} role="group" aria-label={`Document page ${index+1}`} data-page-id={page.id} draggable={dragEnabled&&!disabled}
    onDragStart={e=>{if(!dragEnabled||disabled)return;e.dataTransfer.setData('text/plain',page.id);e.dataTransfer.effectAllowed='move';setDragged(page.id);}}
    onDragOver={e=>{if(dragEnabled&&!disabled&&dragged){e.preventDefault();e.dataTransfer.dropEffect='move';setOver(page.id);}}}
    onDrop={e=>{if(!dragEnabled||disabled)return;e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(id===dragged)onReorder?.(id,page.id);setDragged(null);setOver(null);}}
    onDragEnd={()=>{setDragged(null);setOver(null);}}
    sx={{p:1,borderRadius:1,minWidth:0,borderColor:over===page.id?'primary.main':'divider',opacity:dragged===page.id?0.5:1,cursor:dragEnabled&&!disabled?'grab':undefined}}>
    <Box component="img" draggable={false} src={page.previewUrl} alt={`Scanned page ${index+1}`} sx={{width:'100%',height:190,objectFit:'contain',bgcolor:'#edf0f2',display:'block'}}/><Stack direction="row" alignItems="center" sx={{mt:1}}>{dragEnabled&&<Tooltip title="Drag to reorder. Arrow buttons also change page order."><DragIndicator fontSize="small" color="action"/></Tooltip>}<Typography sx={{fontWeight:700}}>Page {index+1}</Typography></Stack><Stack direction="row" spacing={0}>
    {[[Edit,'Edit page',()=>onEdit(page),false],[ArrowBack,'Move page earlier',()=>onMove(page.id,-1),index===0],[ArrowForward,'Move page later',()=>onMove(page.id,1),index===pages.length-1],[Delete,'Delete page',()=>onRemove(page.id),false]].map(([Icon,label,action,blocked])=><Tooltip key={label} title={label}><span><IconButton size="small" aria-label={`${label} ${index+1}`} disabled={disabled||blocked} onClick={action}><Icon fontSize="small"/></IconButton></span></Tooltip>)}
  </Stack></Paper>)}</Box>;
});
