import React,{memo,useState} from 'react';
import {Autocomplete,Box,Button,Stack,TextField} from '@mui/material';
import {AutoAwesome} from '@mui/icons-material';
import {api,Choice,useWork} from './HrAppraisalControls';
const models={Gemini:['gemini-2.5-flash','gemini-2.5-pro'],OpenAI:['gpt-5','gpt-4.1'],Claude:['claude-sonnet-4-5','claude-haiku-4-5'],Ollama:['llama3.2','qwen2.5','gemma3']};
export default memo(function HrAppraisalAi({context,onGenerated,onBusyChange}){
 const [provider,setProvider]=useState('Gemini'),[model,setModel]=useState(models.Gemini[0]),[prompt,setPrompt]=useState(''),{busy,run,notify,feedback}=useWork();
 const generate=()=>run(async()=>{onBusyChange(true);try{const result=await api('/config/ai',{...context,provider,model:model.trim(),prompt});onGenerated(result.sections);notify('Generated sections added. Review and save the questionnaire.');}finally{onBusyChange(false);}});
 return <Stack spacing={2}>{feedback}<Stack direction={{xs:'column',md:'row'}} gap={2}><Choice label="AI provider" options={Object.keys(models)} value={provider} disabled={busy} onChange={v=>{if(v){setProvider(v);setModel(models[v][0]);}}}/><Autocomplete fullWidth size="small" freeSolo disabled={busy} options={models[provider]} inputValue={model} onInputChange={(_,v)=>setModel(v)} renderInput={p=><TextField {...p} label="AI model"/>}/></Stack><TextField multiline minRows={2} label="Additional AI prompt (optional)" value={prompt} disabled={busy} inputProps={{maxLength:6000}} onChange={e=>setPrompt(e.target.value)}/><Box><Button variant="outlined" startIcon={<AutoAwesome/>} disabled={busy||!model.trim()} onClick={generate}>{busy?'Generating...':'Generate appraisal questions'}</Button></Box></Stack>;
});
