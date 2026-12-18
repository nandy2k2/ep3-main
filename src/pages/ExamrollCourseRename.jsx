import React,{memo,useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Button,Checkbox,Dialog,DialogContent,DialogTitle,Grid,IconButton,LinearProgress,Paper,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Close,Save} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
const root='/api/v2/conductexam/examroll-edit',auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const unique=(rows,keys)=>[...new Map(rows.map(row=>[JSON.stringify(keys.map(key=>row[key])),row])).values()];
const add={_id:'__add',add:true};
const ExamrollCourseRename=memo(function ExamrollCourseRename({onUpdated,classification=false}){
 const [selectedCourses,setSelectedCourses]=useState([]),[selectedFields,setSelectedFields]=useState([]),[classificationValue,setClassificationValue]=useState(null);
 const [rows,setRows]=useState([]),[year,setYear]=useState(null),[exam,setExam]=useState(null),[program,setProgram]=useState(null),[course,setCourse]=useState(null),[name,setName]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[refresh,setRefresh]=useState(0),[master,setMaster]=useState(false);
 useEffect(()=>{const controller=new AbortController();ep1.get(root+'/options',{...auth(),signal:controller.signal}).then(({data})=>setRows(data.rows||[])).catch(error=>{if(!controller.signal.aborted)setNotice({severity:'error',message:error.response?.data?.message||error.message});});return()=>controller.abort();},[refresh]);
 const years=useMemo(()=>[...new Set(rows.map(row=>row.academicyear).filter(Boolean))].sort().reverse(),[rows]);
 const exams=useMemo(()=>unique(rows.filter(row=>row.academicyear===year),['exam','examcode']),[rows,year]);
 const programs=useMemo(()=>unique(rows.filter(row=>row.academicyear===year&&row.exam===exam?.exam&&row.examcode===exam?.examcode),['program','programcode']),[rows,year,exam]);
 const courses=useMemo(()=>unique(rows.filter(row=>row.academicyear===year&&row.exam===exam?.exam&&row.examcode===exam?.examcode&&row.program===program?.program&&row.programcode===program?.programcode),['course','coursecode']),[rows,year,exam,program]);
 const clear=()=>{setCourse(null);setSelectedCourses([]);setName('');setCode('');};
 const choose=(label,options,value,change,labelFor)=> <Autocomplete options={[add,...options]} value={value} disabled={busy} getOptionLabel={row=>row?.add?`+ Add ${label}`:labelFor(row)} isOptionEqualToValue={(a,b)=>typeof a==='string'?a===b:label==='Exam'?a.exam===b.exam&&a.examcode===b.examcode:label==='Program'?a.program===b.program&&a.programcode===b.programcode:a.course===b.course&&a.coursecode===b.coursecode} onChange={(_,next)=>{if(next?.add){setMaster(true);return;}change(next);}} renderInput={p=><TextField {...p} label={label} size="small"/>}/>;
 const update=async()=>{
  if(classification){
   if(!year||!exam||!program||!selectedCourses.length||!selectedFields.length||!classificationValue)return;
   if(!window.confirm(`Set ${selectedFields.join(', ')} to ${classificationValue} for ALL matching examroll entries in ${selectedCourses.length} selected courses?`))return;
   setBusy(true);try{
    const {data}=await ep1.post(root+'/classification',{academicyear:year,exam:exam.exam,examcode:exam.examcode,program:program.program,programcode:program.programcode,courses:selectedCourses.map(({course,coursecode})=>({course,coursecode})),fields:selectedFields,value:classificationValue},auth());
    setNotice({severity:'success',message:data.message});onUpdated?.();
   }catch(error){setNotice({severity:'error',message:error.response?.data?.message||error.message});}finally{setBusy(false);}return;
  }
  if(!course||!name.trim()||!code.trim())return;
  if(!window.confirm(`Update ALL examroll entries for ${year}, ${exam.exam} (${exam.examcode}), ${program.program} (${program.programcode}), ${course.course} (${course.coursecode}) to ${name.trim()} (${code.trim()})?`))return;
  setBusy(true);try{const {data}=await ep1.post(root+'/rename',{academicyear:year,exam:exam.exam,examcode:exam.examcode,program:program.program,programcode:program.programcode,course:course.course,coursecode:course.coursecode,newcourse:name.trim(),newcoursecode:code.trim()},auth());setNotice({severity:'success',message:data.message});clear();setRefresh(value=>value+1);onUpdated?.();}catch(error){setNotice({severity:'error',message:error.response?.data?.message||error.message});}finally{setBusy(false);}
 };
 return <Paper component="section" aria-label={classification?'Bulk classification update':'Bulk course update'} variant="outlined" sx={{p:2,mb:2}}><Stack spacing={2}><Typography variant="h6">{classification?'Update examroll paper, course and subject type':'Change course name and code in examroll'}</Typography><Alert severity="info">Updates every matching examroll entry for the selected exam, program and courses. Course masters and Populate exam courses are not changed.</Alert>{busy&&<LinearProgress/>}<Grid container spacing={2}>
  <Grid item xs={12} md={4}>{choose('Academic year',years,year,value=>{setYear(value);setExam(null);setProgram(null);clear();},row=>row||'')}</Grid>
  <Grid item xs={12} md={4}>{choose('Exam',exams,exam,value=>{setExam(value);setProgram(null);clear();},row=>`${row.exam} (${row.examcode})`)}</Grid>
  <Grid item xs={12} md={4}><TextField fullWidth size="small" label="Exam code" value={exam?.examcode||''} InputProps={{readOnly:true}}/></Grid>
  <Grid item xs={12} md={4}>{choose('Program',programs,program,value=>{setProgram(value);clear();},row=>`${row.program} (${row.programcode})`)}</Grid>
  <Grid item xs={12} md={4}><TextField fullWidth size="small" label="Program code" value={program?.programcode||''} InputProps={{readOnly:true}}/></Grid>
  {classification?<>
  <Grid item xs={12} md={8}><Autocomplete multiple disableCloseOnSelect disabled={busy||!program} options={[add,...courses]} value={selectedCourses} getOptionLabel={row=>row.add?'+ Add Course':`${row.course} (${row.coursecode})`} isOptionEqualToValue={(a,b)=>a.course===b.course&&a.coursecode===b.coursecode} onChange={(_,value)=>{if(value.some(row=>row.add)){setMaster(true);return;}setSelectedCourses(value);}} renderOption={(props,row,{selected})=><li {...props}>{!row.add&&<Checkbox checked={selected}/>} {row.add?'+ Add Course':`${row.course} (${row.coursecode})`}</li>} renderInput={params=><TextField {...params} size="small" label="Courses"/>}/></Grid>
  <Grid item xs={12} md={4}><Autocomplete multiple disableCloseOnSelect options={['papertype','coursetype','subjecttype']} value={selectedFields} disabled={busy} onChange={(_,value)=>setSelectedFields(value)} renderOption={(props,row,{selected})=><li {...props}><Checkbox checked={selected}/>{row}</li>} renderInput={params=><TextField {...params} size="small" label="Fields to update"/>}/></Grid>
  <Grid item xs={12} md={4}><Autocomplete options={['Theory','Practical','Lab']} value={classificationValue} disabled={busy} onChange={(_,value)=>setClassificationValue(value)} renderInput={params=><TextField {...params} size="small" label="Type to apply"/>}/></Grid>
  </>:<>
  <Grid item xs={12} md={4}>{choose('Course',courses,course,value=>{setCourse(value);setName('');setCode('');},row=>`${row.course} (${row.coursecode})`)}</Grid>
  <Grid item xs={12} md={4}><TextField fullWidth size="small" label="Current course code" value={course?.coursecode||''} InputProps={{readOnly:true}}/></Grid>
  <Grid item xs={12} md={4}><TextField fullWidth size="small" label="New course name" value={name} disabled={busy||!course} inputProps={{maxLength:500}} onChange={e=>setName(e.target.value)}/></Grid>
  <Grid item xs={12} md={4}><TextField fullWidth size="small" label="New course code" value={code} disabled={busy||!course} inputProps={{maxLength:100}} onChange={e=>setCode(e.target.value)}/></Grid>
 </>}
 </Grid><Button sx={{alignSelf:'flex-start'}} startIcon={<Save/>} variant="contained" disabled={busy||(classification?!year||!exam||!program||!selectedCourses.length||!selectedFields.length||!classificationValue:!course||!name.trim()||!code.trim())} onClick={update}>{classification?'Update types in examroll':'Update course in examroll'}</Button></Stack>
 <Snackbar open={!!notice} autoHideDuration={8000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}><Alert variant="filled" severity={notice?.severity||'info'} onClose={()=>setNotice(null)}>{notice?.message}</Alert></Snackbar>
 <Dialog open={master} fullWidth maxWidth="xl" onClose={()=>{setMaster(false);setRefresh(value=>value+1);}}><DialogTitle>Examroll<IconButton title="Close source" sx={{float:'right'}} onClick={()=>{setMaster(false);setRefresh(value=>value+1);}}><Close/></IconButton></DialogTitle><DialogContent sx={{height:'80vh'}}><iframe title="Examroll source" src="/examroll?embedded=1" style={{width:'100%',height:'100%',border:0}}/></DialogContent></Dialog></Paper>;
});
export default ExamrollCourseRename;
