import React,{memo,useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Box,Button,Chip,Dialog,DialogContent,DialogTitle,FormControlLabel,IconButton,LinearProgress,MenuItem,Slider,Stack,Switch,TextField,Typography} from '@mui/material';
import {ArrowBack,ArrowForward,Close,Mic,OpenInNew,Pause,PlayArrow,Replay,Send,Stop,VolumeUp} from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
import slides from './userManagementDemoSlides.json';
import {DemoVoice} from '../utils/userDemoVoice';
export const DemoQuestion=memo(function DemoQuestion({onSend,busy}){const [text,setText]=useState('');return <Stack component="form" direction="row" gap={1} onSubmit={e=>{e.preventDefault();if(text.trim()){onSend(text.trim());setText('');}}}><TextField label="Ask about user management" fullWidth multiline maxRows={4} value={text} inputProps={{maxLength:2000}} onChange={e=>setText(e.target.value)}/><IconButton title="Send question" type="submit" disabled={busy||!text.trim()}><Send/></IconButton></Stack>;});
export const DemoScreen=memo(function DemoScreen({page,title}){
 const [loaded,setLoaded]=useState(false);
 return <Box sx={{border:'1px solid #cbd5df',borderRadius:'6px',overflow:'hidden',bgcolor:'#fff'}}>
  <Box sx={{px:2,py:1,bgcolor:'#eaf3f4',color:'#184a50',fontWeight:600}}>Actual application screen · Read-only preview</Box>
  {!loaded&&<LinearProgress aria-label="Loading actual screen"/>}
  <Box component="iframe" key={page} title={'Actual screen: '+title} src={page+'?embedded=1'} tabIndex={-1} inert="" onLoad={()=>setLoaded(true)} sx={{display:'block',border:0,width:'100%',height:{xs:620,md:720},pointerEvents:'none'}}/>
 </Box>;
});
export const DemoSlide=memo(function DemoSlide({slide,index}){return <Box sx={{minWidth:0}}>
 <Chip size="small" label={'Topic '+(index+1)+' / '+slides.length}/>
 <Typography variant="h5" sx={{mt:2,mb:2,fontWeight:700}}>{slide.title}</Typography>
 <Box sx={{borderLeft:'4px solid #087f8c',pl:2,py:1,mb:2}}>
  <Typography variant="caption" color="text.secondary">MENU PATH</Typography>
  <Typography fontWeight={700} sx={{overflowWrap:'anywhere'}}>{slide.menuPath}</Typography>
  <Typography variant="caption" color="text.secondary" sx={{display:'block',mt:1}}>PAGE ADDRESS</Typography>
  <Typography component="code" sx={{display:'block',overflowWrap:'anywhere',fontSize:14}}>{window.location.origin+slide.page}</Typography>
 </Box>
 <DemoScreen key={slide.page} page={slide.page} title={slide.title}/>
 <Stack spacing={1} sx={{mt:2}}>{slide.steps.map((step,i)=><Stack key={step} direction="row" gap={1.5} alignItems="flex-start"><Box sx={{width:28,height:28,flexShrink:0,borderRadius:'50%',bgcolor:['#087f8c','#aa426d','#427743','#a16a05'][i%4],color:'white',textAlign:'center',lineHeight:'28px'}}>{i+1}</Box><Typography sx={{pt:0.25}}>{step}</Typography></Stack>)}</Stack>
 </Box>;});
export default function UserManagementDemoPage(){
 const [index,setIndex]=useState(0),[status,setStatus]=useState('Ready'),[error,setError]=useState(''),[interim,setInterim]=useState(''),[messages,setMessages]=useState([]),[busy,setBusy]=useState(false),[auto,setAuto]=useState(true),[voices,setVoices]=useState([]),[voiceName,setVoiceName]=useState(''),[rate,setRate]=useState(1),[source,setSource]=useState(false);
 const engine=useRef(null),callbacks=useRef({}),current=useRef({}),history=useRef([]),request=useRef(null),next=useRef(null),runId=useRef(0);
 const append=useCallback((role,content)=>{history.current=[...history.current,{role,content}].slice(-40);setMessages(history.current);},[]);
 const cancelRequest=useCallback(()=>{runId.current++;request.current?.abort();setBusy(false);clearTimeout(next.current);},[]);
 const ask=useCallback(async query=>{
  cancelRequest();engine.current?.cancelSpeech();setError('');append('user',query);setBusy(true);setStatus('Preparing answer');const serial=runId.current,c=new AbortController();request.current=c;
try{const r=await ep1.post('/api/v2/user-management-demo/ask',{query,slide:current.current.slide.id,history:history.current.slice(0,-1).slice(-8)},{signal:c.signal,headers:{Authorization:'Bearer '+global1.token}});if(c.signal.aborted||serial!==runId.current)return;const topic=slides.findIndex(s=>s.id===r.data.slide);if(topic>=0)setIndex(topic);append('assistant',r.data.answer);engine.current.speak(r.data.answer,{voice:current.current.voice,rate:current.current.rate});}
  catch(e){if(!c.signal.aborted){setError(e.response?.data?.message||'Unable to answer. Please retry.');setStatus('Listening');}}
  finally{if(serial===runId.current)setBusy(false);}
 },[append,cancelRequest]);
 const narrate=useCallback(i=>{cancelRequest();setIndex(i);setError('');const s=slides[i];append('assistant',s.speech);engine.current.start();engine.current.speak(s.speech,{voice:current.current.voice,rate:current.current.rate,onEnd:()=>{if(current.current.auto&&i<slides.length-1)next.current=setTimeout(()=>callbacks.current.narrate(i+1),3500);}});},[append,cancelRequest]);
 const question=useCallback(q=>{const command=q.toLowerCase().replace(/[^a-z ]/g,'').trim();if(['next','next slide','next topic','continue','continue demo','resume demo'].includes(command)){append('user',q);narrate(Math.min(slides.length-1,index+1));}else if(['repeat','repeat that','replay','repeat topic'].includes(command)){append('user',q);narrate(index);}else if(['stop','stop demo'].includes(command)){cancelRequest();engine.current.stop();}else ask(q);},[append,narrate,index,cancelRequest,ask]);
 current.current={slide:slides[index],voice:voices.find(v=>v.voiceURI===voiceName),rate,auto};callbacks.current={ask:question,narrate};
 useEffect(()=>{
  const e=new DemoVoice(window,{status:setStatus,error:setError,interim:setInterim,question:q=>callbacks.current.ask(q),interrupted:()=>{clearTimeout(next.current);request.current?.abort();runId.current++;setBusy(false);}});engine.current=e;
  const load=()=>setVoices(window.speechSynthesis?.getVoices()||[]);load();window.speechSynthesis?.addEventListener('voiceschanged',load);
  return()=>{request.current?.abort();clearTimeout(next.current);e.stop();window.speechSynthesis?.removeEventListener('voiceschanged',load);};
 },[]);
 const stop=()=>{cancelRequest();engine.current.stop();};const choose=i=>{stop();setIndex(i);};
 return <MenuPageShell title="User management demo"><Box sx={{p:{xs:2,md:3},minWidth:0}}><Stack spacing={3}>
  <Stack direction={{xs:'column',md:'row'}} justifyContent="space-between" gap={2}><Box><Typography variant="h5" fontWeight={700}>User management demo</Typography><Typography color="text.secondary">Guided tour · Employee accounts · Students · Custom fields · Roles</Typography></Box><Chip aria-live="polite" icon={status==='Speaking'?<VolumeUp/>:<Mic/>} label={status} variant="outlined"/></Stack>
  {error&&<Alert severity="warning" onClose={()=>setError('')}>{error}</Alert>}{busy&&<LinearProgress/>}
  <Stack direction="row" flexWrap="wrap" gap={1}><Button variant="contained" startIcon={<PlayArrow/>} onClick={()=>narrate(index)}>Start / Replay</Button><Button startIcon={<Mic/>} onClick={()=>{cancelRequest();setError('');engine.current.interrupt();}}>Ask</Button><Button startIcon={<Pause/>} onClick={()=>{cancelRequest();engine.current.cancelSpeech();setStatus('Paused');}}>Pause</Button><Button startIcon={<Stop/>} onClick={stop}>Stop</Button><FormControlLabel control={<Switch checked={auto} onChange={e=>{setAuto(e.target.checked);if(!e.target.checked)clearTimeout(next.current);}}/>} label="Auto advance"/></Stack>
  <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',lg:'220px minmax(0,1fr)'},gap:3}}><Stack spacing={1} component="nav" aria-label="Demo topics">{slides.map((s,i)=><Button key={s.id} variant={i===index?'contained':'text'} sx={{justifyContent:'flex-start',textAlign:'left',whiteSpace:'normal'}} onClick={()=>choose(i)}>{i+1}. {s.title}</Button>)}</Stack><Box sx={{minWidth:0,borderTop:'4px solid #087f8c',pt:2}}><DemoSlide slide={slides[index]} index={index}/><Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={1} sx={{mt:3}}><Stack direction="row"><IconButton title="Previous topic" disabled={!index} onClick={()=>choose(index-1)}><ArrowBack/></IconButton><IconButton title="Next topic" disabled={index===slides.length-1} onClick={()=>choose(index+1)}><ArrowForward/></IconButton></Stack><Button startIcon={<OpenInNew/>} onClick={()=>{stop();setSource(true);}}>Open related page</Button></Stack></Box></Box>
  <Box sx={{borderTop:'1px solid #ddd',pt:2,display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'minmax(0,1fr) 260px'},gap:3}}><Stack spacing={2}><Typography variant="h6">Conversation</Typography><Box aria-live="polite" sx={{maxHeight:300,overflow:'auto',pr:1}}>{!messages.length&&<Typography color="text.secondary">Ready when you are.</Typography>}{messages.map((m,i)=><Box key={i} sx={{mb:2,pl:2,borderLeft:'3px solid '+(m.role==='user'?'#aa426d':'#087f8c')}}><Typography variant="caption" fontWeight={700}>{m.role==='user'?'You':'Demo agent'}</Typography><Typography sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.content}</Typography>{m.role==='assistant'&&<IconButton size="small" title="Replay answer" onClick={()=>{cancelRequest();engine.current.speak(m.content,{voice:current.current.voice,rate});}}><Replay/></IconButton>}</Box>)}</Box>{interim&&<Typography color="text.secondary">{interim}</Typography>}<DemoQuestion onSend={ask} busy={busy}/></Stack><Stack spacing={2}><TextField select label="Narration voice" size="small" value={voiceName} onChange={e=>setVoiceName(e.target.value)}><MenuItem value="">Browser default</MenuItem>{voices.map(v=><MenuItem key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</MenuItem>)}</TextField><Typography id="demo-speed">Speech speed</Typography><Slider aria-labelledby="demo-speed" value={rate} onChange={(_,v)=>setRate(v)} min={0.7} max={1.3} step={0.1} valueLabelDisplay="auto"/></Stack></Box>
 </Stack></Box><Dialog open={source} onClose={()=>setSource(false)} fullWidth maxWidth="xl"><DialogTitle>{slides[index].caption}<IconButton title="Close related page" sx={{float:'right'}} onClick={()=>setSource(false)}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0}}><Box component="iframe" title="Related user management page" src={slides[index].page+'?embedded=1'} sx={{border:0,width:'100%',height:'75vh'}}/></DialogContent></Dialog></MenuPageShell>;
}
