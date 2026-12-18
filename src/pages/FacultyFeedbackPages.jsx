import React,{useEffect,useMemo,useState} from "react";
import {Alert,Autocomplete,Box,Button,Card,CardContent,Checkbox,Divider,Grid,LinearProgress,MenuItem,Paper,Snackbar,Stack,Tab,Tabs,TextField,Typography} from "@mui/material";
import {DataGrid,GridToolbar} from "@mui/x-data-grid";
import {Bar,BarChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import ep1 from "../api/ep1";
import global1 from "./global1";
import MenuPageShell from "./MenuPageShell";

const fetchData=async(path,data)=>(await ep1({url:"/api/v2/faculty-feedback"+path,method:data===undefined?"get":"post",data,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const titles={forms:"Faculty Feedback Forms",student:"Faculty Feedback",admin:"Faculty Feedback Results",ranking:"Faculty Feedback Rankings",courses:"Course Feedback Rankings",mine:"My Faculty Feedback"};
const models={Gemini:["gemini-2.5-flash","gemini-2.5-pro"],OpenAI:["gpt-5","gpt-5-mini","gpt-4.1"],Claude:["claude-sonnet-4-5","claude-haiku-4-5"],Ollama:["llama3.2","qwen2.5","gemma3"]};
const question=()=>({question:"",type:"MCQ",max:5,options:[{label:"Needs improvement",score:1},{label:"Satisfactory",score:3},{label:"Excellent",score:5}]});
const blank=()=>({title:"",programs:[],semesters:[],active:false,sections:[{title:"Teaching",questions:[question()]}]});
const labels={facultyemail:"Faculty email",academicyear:"Academic year",semester:"Semester",program:"Program",programcode:"Program code",course:"Course",coursecode:"Course code",formtitle:"Form"};
const optionLabel=row=>row?.label||"";
const number=value=>Number(value||0).toLocaleString("en-IN",{maximumFractionDigits:2});
const pct=(score,max)=>max?score/max*100:null;
function useWork(){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(null);
 const run=async fn=>{setBusy(true);try{await fn();}catch(e){setMessage({text:e.response?.data?.message||(e.response?.status===403?"You don’t have access to this page.":e.message),error:true});}finally{setBusy(false);}};
 return {busy,run,notify:text=>setMessage({text}),feedback:<>{busy&&<LinearProgress/>}<Snackbar open={!!message} autoHideDuration={6500} onClose={()=>setMessage(null)} anchorOrigin={{vertical:"top",horizontal:"center"}}><Alert variant="filled" severity={message?.error?"error":"success"}>{message?.text}</Alert></Snackbar></>};
}
function Choice({label,options,value,onChange,multiple=false,freeSolo=false}){
 return <Autocomplete multiple={multiple} freeSolo={freeSolo} size="small" disableCloseOnSelect={multiple} options={options} value={value} getOptionLabel={row=>typeof row==="string"?row:optionLabel(row)} isOptionEqualToValue={(a,b)=>typeof a==="string"?a===b:a.id===b.id} onChange={(_,v)=>onChange(v)} renderOption={multiple?(props,row,{selected})=><li {...props} key={typeof row==="string"?row:row.id}><Checkbox checked={selected}/>{typeof row==="string"?row:optionLabel(row)}</li>:undefined} renderInput={params=><TextField {...params} label={label}/>}/>;
}
function Forms(){
 const [setup,setSetup]=useState({programs:[],semesters:[],forms:[]}),[editing,setEditing]=useState(null);
 const {run,feedback,notify}=useWork();
 const load=()=>fetchData("/setup").then(setSetup);
 useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
 const programs=useMemo(()=>setup.programs.map(row=>({id:row.programcode,label:`${row.program} (${row.programcode})`})),[setup.programs]);
 return <>{feedback}<Box><Button variant="contained" onClick={()=>setEditing({})}>New form</Button></Box>
   {editing&&<FormEditor key={editing._id||"new"} record={editing} programs={programs} semesters={setup.semesters} onCancel={()=>setEditing(null)} onSaved={()=>run(async()=>{setEditing(null);await load();notify("Feedback form saved");})}/>}
   <Stack spacing={1}>{setup.forms.map(form=><Paper key={form._id} variant="outlined" sx={{p:2}}><Stack direction="row" justifyContent="space-between" spacing={2}><Box><Typography fontWeight={700}>{form.title}</Typography><Typography variant="body2">{form.active?"Active":"Inactive"} | Programs: {form.programs.join(", ")} | Semesters: {form.semesters.join(", ")}</Typography></Box><Button onClick={()=>setEditing(form)}>Edit</Button></Stack></Paper>)}</Stack></>;
}
function FormEditor({record,programs,semesters,onCancel,onSaved}){
 const [form,setForm]=useState(()=>({...blank(),...record})),[provider,setProvider]=useState("Gemini"),[model,setModel]=useState("gemini-2.5-flash"),[prompt,setPrompt]=useState("");
 const {busy,run,feedback,notify}=useWork();
 const patch=change=>setForm(previous=>({...previous,...change}));
 const editSection=(i,fn)=>setForm(previous=>({...previous,sections:previous.sections.map((s,j)=>i===j?fn(s):s)}));
 const editQuestion=(i,j,fn)=>editSection(i,section=>({...section,questions:section.questions.map((q,k)=>j===k?fn(q):q)}));
 const generate=()=>run(async()=>{const sections=await fetchData("/ai",{provider,model,prompt,title:form.title});setForm(previous=>({...previous,sections:[...previous.sections,...sections]}));notify("Generated sections added");});
 return <Stack spacing={2} component="form" onSubmit={e=>{e.preventDefault();run(async()=>{await fetchData("/forms",{...form,id:record._id});onSaved();});}}>
   {feedback}<Grid container spacing={2}>
   <Grid item xs={12} md={4}><TextField fullWidth size="small" required label="Form title" value={form.title} onChange={e=>patch({title:e.target.value})}/></Grid>
   <Grid item xs={12} md={4}><Choice multiple label="Programs (codes auto-selected)" options={programs} value={programs.filter(row=>form.programs.includes(row.id))} onChange={rows=>patch({programs:rows.map(row=>row.id)})}/></Grid>
   <Grid item xs={12} md={3}><Choice multiple label="Semesters" options={semesters} value={form.semesters} onChange={value=>patch({semesters:value})}/></Grid>
   <Grid item xs={12} md={1}><Checkbox checked={form.active} onChange={e=>patch({active:e.target.checked})} inputProps={{"aria-label":"Active"}}/>Active</Grid>
   </Grid>
   <Stack direction={{xs:"column",md:"row"}} spacing={1}>
    <TextField select size="small" label="AI provider" value={provider} onChange={e=>{setProvider(e.target.value);setModel(models[e.target.value][0]);}} sx={{minWidth:150}}>{Object.keys(models).map(key=><MenuItem key={key} value={key}>{key==="OpenAI"?"OpenAI (ChatGPT)":key}</MenuItem>)}</TextField>
    <Autocomplete freeSolo size="small" sx={{minWidth:210}} options={models[provider]} inputValue={model} onInputChange={(_,value)=>setModel(value)} onChange={(_,value)=>setModel(value||"")} renderInput={params=><TextField {...params} label="Model"/>}/>
    <TextField fullWidth size="small" multiline label="Additional AI prompt" value={prompt} onChange={e=>setPrompt(e.target.value)}/>
    <Button disabled={busy||!model.trim()} onClick={generate}>Generate questions</Button>
   </Stack>
   {form.sections.map((section,i)=><Paper key={i} variant="outlined" sx={{p:2}}><Stack spacing={2}>
     <Stack direction="row" spacing={1}><TextField required fullWidth size="small" label={`Section ${i+1} title`} value={section.title} onChange={e=>editSection(i,row=>({...row,title:e.target.value}))}/><Button color="error" disabled={form.sections.length===1} onClick={()=>patch({sections:form.sections.filter((_,j)=>i!==j)})}>Remove section</Button></Stack>
     {section.questions.map((q,j)=><Stack key={j} spacing={1}><Divider/>
       <Grid container spacing={1}><Grid item xs={12} md={6}><TextField fullWidth size="small" required label={`Question ${j+1}`} value={q.question} onChange={e=>editQuestion(i,j,row=>({...row,question:e.target.value}))}/></Grid><Grid item xs={6} md={2}><TextField fullWidth select size="small" label="Type" value={q.type} onChange={e=>editQuestion(i,j,row=>({...row,type:e.target.value,options:row.options.length?row.options:question().options}))}>{["MCQ","Descriptive"].map(type=><MenuItem key={type} value={type}>{type}</MenuItem>)}</TextField></Grid><Grid item xs={6} md={2}><TextField fullWidth size="small" label="Maximum marks" type="number" required inputProps={{min:0.01,step:"any"}} value={q.max} onChange={e=>editQuestion(i,j,row=>({...row,max:e.target.value}))}/></Grid><Grid item xs={12} md={2}><Button color="error" disabled={section.questions.length===1} onClick={()=>editSection(i,row=>({...row,questions:row.questions.filter((_,k)=>j!==k)}))}>Remove question</Button></Grid></Grid>
       {q.type==="MCQ"&&<>{q.options.map((o,k)=><Stack key={k} direction="row" spacing={1}><TextField fullWidth size="small" required label={`Option ${k+1}`} value={o.label} onChange={e=>editQuestion(i,j,row=>({...row,options:row.options.map((item,l)=>k===l?{...item,label:e.target.value}:item)}))}/><TextField size="small" required type="number" label="Marks" value={o.score} inputProps={{min:0,max:q.max,step:"any"}} onChange={e=>editQuestion(i,j,row=>({...row,options:row.options.map((item,l)=>k===l?{...item,score:e.target.value}:item)}))}/><Button color="error" disabled={q.options.length<=2} onClick={()=>editQuestion(i,j,row=>({...row,options:row.options.filter((_,l)=>k!==l)}))}>Remove</Button></Stack>)}<Box><Button disabled={q.options.length>=12} onClick={()=>editQuestion(i,j,row=>({...row,options:[...row.options,{label:"",score:0}]}))}>Add option</Button></Box></>}
     </Stack>)}
     <Box><Button onClick={()=>editSection(i,row=>({...row,questions:[...row.questions,question()]}))}>Add question</Button></Box>
   </Stack></Paper>)}
   <Stack direction="row" spacing={1} flexWrap="wrap"><Button onClick={()=>patch({sections:[...form.sections,{title:"",questions:[question()]}]})}>Add section</Button><Button type="submit" variant="contained" disabled={busy||!form.programs.length||!form.semesters.length}>Save form</Button><Button onClick={onCancel}>Cancel</Button></Stack>
 </Stack>;
}
function Student(){
 const [data,setData]=useState({assignments:[],forms:[],completed:[]}),[semester,setSemester]=useState(null),[assignment,setAssignment]=useState(null),[form,setForm]=useState(null);
 const {run,busy,feedback,notify}=useWork();
 const load=()=>fetchData("/student").then(setData);
 useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
 const semesters=[...new Set(data.assignments.map(row=>row.semester))];
 const courses=data.assignments.filter(row=>row.semester===semester).map(row=>({id:row._id,label:`${row.course} (${row.coursecode}) | ${row.facultyname}`,row}));
 const forms=assignment?data.forms.filter(row=>row.semesters.includes(semester)).map(row=>({id:row._id,label:row.title,row})):[];
 const submitted=assignment&&form&&data.completed.some(row=>row.formid===form.id&&row.coursecode===assignment.row.coursecode&&row.semester===semester&&row.facultyemail===assignment.row.facultyemail.toLowerCase());
 return <>{feedback}<Grid container spacing={2}>
   <Grid item xs={12} md={3}><Choice label="Semester" options={semesters} value={semester} onChange={v=>{setSemester(v);setAssignment(null);setForm(null);}}/></Grid>
   <Grid item xs={12} md={5}><Choice label="Course / course code" options={courses} value={assignment} onChange={v=>{setAssignment(v);setForm(null);}}/></Grid>
   <Grid item xs={12} md={4}><Choice label="Feedback form" options={forms} value={form} onChange={setForm}/></Grid></Grid>
   {assignment&&<Typography>Faculty: {assignment.row.facultyname}</Typography>}
   {!data.assignments.length&&<Alert severity="info">No courses match your current program and semester workload.</Alert>}
   {assignment&&!forms.length&&<Alert severity="info">No active feedback form is available.</Alert>}
   {submitted?<Alert severity="success">Feedback already submitted.</Alert>:form&&<AnswerForm key={assignment.id+form.id} form={form.row} busy={busy} submit={answers=>run(async()=>{await fetchData("/student",{assignmentid:assignment.id,formid:form.id,answers});await load();notify("Feedback submitted");})}/>}
 </>;
}
function AnswerForm({form,submit,busy}){
 const [answers,setAnswers]=useState({});
 const change=(id,value)=>setAnswers(old=>({...old,[id]:value}));
 return <Stack spacing={2} component="form" onSubmit={e=>{e.preventDefault();submit(answers);}}>
  {form.sections.map(section=><Paper variant="outlined" key={section.id} sx={{p:2}}><Stack spacing={2}><Typography variant="h6">{section.title}</Typography>{section.questions.map(q=><TextField key={q.id} required fullWidth size="small" label={q.question} select={q.type==="MCQ"} multiline={q.type==="Descriptive"} minRows={q.type==="Descriptive"?3:undefined} value={answers[q.id]??""} onChange={e=>change(q.id,q.type==="MCQ"?Number(e.target.value):e.target.value)} inputProps={{maxLength:5000}}>{q.options.map((o,i)=><MenuItem key={i} value={i}>{o.label}</MenuItem>)}</TextField>)}</Stack></Paper>)}
  <Box><Button variant="contained" type="submit" disabled={busy}>Submit feedback</Button></Box>
 </Stack>;
}

function summarize(rows,dimension){
 const groups=new Map();
 for(const row of rows){
  const parts=dimension==="faculty"?[[row.facultyemail],row.faculty||row.facultyemail]:dimension==="course"?[[row.programcode,row.coursecode],`${row.course} (${row.coursecode}) | ${row.program}`]:[[row.programcode,row.coursecode,row.semester],`${row.course} (${row.coursecode}) | Semester ${row.semester}`];
  const id=JSON.stringify(parts[0]);
  const group=groups.get(id)||{id,label:parts[1],count:0,score:0,max:0,pending:0};
  group.count++;
  for(const answer of row.answers){
   if(answer.score==null)group.pending++;
   else{group.score+=answer.score;group.max+=answer.max;}
  }
  groups.set(id,group);
 }
 return [...groups.values()].map(row=>({...row,percent:pct(row.score,row.max)})).sort((a,b)=>(b.percent??-1)-(a.percent??-1)||a.label.localeCompare(b.label));
}
const summaryCols=[{field:"label",headerName:"Faculty / Course",flex:1,minWidth:240},{field:"count",headerName:"Responses",width:105,type:"number"},{field:"score",headerName:"Marks",width:105,type:"number"},{field:"max",headerName:"Scored out of",width:115,type:"number"},{field:"pending",headerName:"Pending marks",width:125,type:"number"},{field:"percent",headerName:"Score %",width:105,type:"number",valueFormatter:({value})=>value==null?"Unscored":number(value)+"%"}];
function RankingGrid({rows,select,label}){
 return <Box sx={{height:380}}><DataGrid rows={rows} columns={[{field:"rank",headerName:"Rank",width:75},...summaryCols.map(col=>col.field==="label"?{...col,headerName:label,renderCell:({row})=><Button sx={{textAlign:"left",justifyContent:"flex-start",textTransform:"none"}} onClick={()=>select(row.id)}>{row.label}</Button>}:col)]} slots={{toolbar:GridToolbar}} disableRowSelectionOnClick/></Box>;
}
function DateFilters({options,allowFaculty,load,busy}){
 const [from,setFrom]=useState(""),[to,setTo]=useState(""),[faculty,setFaculty]=useState([]),[filters,setFilters]=useState([]);
 const patch=(id,next)=>setFilters(previous=>previous.map(row=>row.id===id?{...row,...next}:row));
 return <Box component="form" onSubmit={e=>{e.preventDefault();load({from,to,faculty:faculty.map(row=>row.id),filters});}}>
  <Grid container spacing={2}>
   {[[from,setFrom,"From"],[to,setTo,"To"]].map(([value,set,label])=><Grid item xs={6} md={2} key={label}><TextField fullWidth size="small" type="date" label={label} value={value} onChange={e=>set(e.target.value)} InputLabelProps={{shrink:true}}/></Grid>)}
   {allowFaculty&&<Grid item xs={12} md={8}><Choice multiple label="Faculty" options={options.faculties.map(row=>({id:row._id,label:`${row.name||row._id} (${row._id})`}))} value={faculty} onChange={setFaculty}/></Grid>}
  </Grid>
  {filters.map(({id,field,value})=><Stack key={id} direction={{xs:"column",sm:"row"}} spacing={1} sx={{mt:1}}><TextField select size="small" label="Field" sx={{minWidth:170}} value={field} onChange={e=>patch(id,{field:e.target.value,value:null})}>{Object.entries(labels).filter(([key])=>allowFaculty||key!=="facultyemail").map(([key,label])=><MenuItem key={key} value={key}>{label}</MenuItem>)}</TextField><Box sx={{flex:1}}><Choice label={labels[field]} options={options.values[field]||[]} value={value} onChange={v=>patch(id,{value:v})}/></Box><Button color="error" onClick={()=>setFilters(previous=>previous.filter(row=>row.id!==id))}>Remove</Button></Stack>)}
  <Stack direction="row" spacing={1} sx={{mt:2}}><Button onClick={()=>setFilters(previous=>[...previous,{id:crypto.randomUUID(),field:"course",value:null}])}>Add filter</Button><Button type="submit" variant="contained" disabled={busy||Boolean(from&&to&&from>to)}>Load report</Button></Stack>
 </Box>;
}
function detailRows(rows,key){
 const grouped=new Map();
 for(const row of rows)for(const a of row.answers){
   const id=JSON.stringify([row.formid,key==="section"?a.sectionid:a.questionid]);
   const result=grouped.get(id)||{id,label:key==="section"?a.section:a.question,form:row.formtitle,count:0,pending:0,score:0,max:0};
   result.count++;
   if(a.score==null)result.pending++;else{result.score+=a.score;result.max+=a.max;}
   grouped.set(id,result);
 }
 return [...grouped.values()].map(row=>({...row,percent:pct(row.score,row.max)}));
}
function GradeRow({row,a,save,busy}){
 const [score,setScore]=useState(a.score??"");
 return <Stack spacing={1} sx={{py:1}}><Typography fontWeight={700}>{a.section}: {a.question}</Typography><Typography sx={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>{a.answer}</Typography><Stack direction="row" spacing={1}><TextField size="small" label={`Marks out of ${a.max}`} type="number" value={score} onChange={e=>setScore(e.target.value)} inputProps={{min:0,max:a.max,step:"any"}}/><Button disabled={busy||score===""||Number(score)<0||Number(score)>a.max} onClick={()=>save(row._id,a.questionid,score)}>Save score</Button></Stack></Stack>;
}
function Details({rows,selected,canGrade,save,busy}){
 const [tab,setTab]=useState(0);
 const sections=useMemo(()=>detailRows(rows,"section"),[rows]);
 const questions=useMemo(()=>detailRows(rows,"question"),[rows]);
 const totals=sections.reduce((acc,row)=>({score:acc.score+row.score,max:acc.max+row.max,pending:acc.pending+row.pending}),{score:0,max:0,pending:0});
 const cols=useMemo(()=>[...summaryCols.map(col=>col.field==="label"?{...col,headerName:tab===0?"Section":"Question"}:col),{field:"form",headerName:"Form",width:170}],[tab]);
 return <Stack spacing={2}><Typography variant="h6">{selected||"Overall feedback summary"}</Typography>
  <Grid container spacing={1}>{[["Responses",rows.length],["Overall score",totals.max?number(pct(totals.score,totals.max))+"%":"Unscored"],["Marks",`${number(totals.score)} / ${number(totals.max)}`],["Awaiting marks",totals.pending]].map(([label,value])=><Grid item xs={6} md={3} key={label}><Card variant="outlined"><CardContent><Typography color="text.secondary">{label}</Typography><Typography variant="h6" fontWeight={800}>{value}</Typography></CardContent></Card></Grid>)}</Grid>
  {!!sections.length&&<Paper variant="outlined" sx={{p:2}}><Typography fontWeight={700}>Section scores</Typography><Box sx={{height:240}}><ResponsiveContainer width="100%" height="100%"><BarChart data={sections}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="label" hide={sections.length>12}/><YAxis domain={[0,100]}/><Tooltip formatter={value=>number(value)+"%"}/><Bar dataKey="percent" name="Score" fill="#21786e"/></BarChart></ResponsiveContainer></Box></Paper>}
  <Tabs value={tab} onChange={(_,value)=>setTab(value)} variant="scrollable"><Tab label="Sectionwise"/><Tab label="Questionwise"/>{canGrade&&<Tab label="Score descriptive answers"/>}</Tabs>
  {tab<2?<Box sx={{height:360}}><DataGrid rows={tab===0?sections:questions} columns={cols} slots={{toolbar:GridToolbar}} disableRowSelectionOnClick/></Box>:rows.map(row=>row.answers.some(a=>a.type==="Descriptive")&&<Paper key={row._id} variant="outlined" sx={{p:2}}><Typography variant="body2">{row.faculty} | {row.course} | {row.formtitle}</Typography>{row.answers.filter(a=>a.type==="Descriptive").map(a=><GradeRow key={a.questionid+":"+a.score} row={row} a={a} busy={busy} save={save}/>)}</Paper>)}
 </Stack>;
}
function Reports({page}){
 const mine=page==="mine",courses=page==="courses",ranking=page==="ranking",canGrade=page==="admin";
 const dimension=courses?"course":mine?"mine":"faculty",endpoint=mine?"/mine":"/report";
 const [options,setOptions]=useState({values:{},faculties:[]}),[rows,setRows]=useState(null),[selected,setSelected]=useState(null),[view,setView]=useState(0),[criteria,setCriteria]=useState(null);
 const {busy,run,feedback,notify}=useWork();
 useEffect(()=>{run(async()=>setOptions(await fetchData(endpoint)));},[endpoint]); // eslint-disable-line react-hooks/exhaustive-deps
 const load=query=>run(async()=>{setRows(await fetchData(endpoint,query));setCriteria(query);setSelected(null);});
 const all=useMemo(()=>summarize(rows||[],dimension),[rows,dimension]);
 const ranked=all.filter(row=>row.percent!=null).map((row,index)=>({...row,rank:index+1}));
 const visible=(ranking||courses)?view===0?ranked.slice(0,10):view===1?ranked.slice(-10).reverse():[...ranked,...all.filter(row=>row.percent==null)]:all;
 const detail=selected&&all.find(row=>row.id===selected);
 const subset=useMemo(()=>!selected?rows||[]:(rows||[]).filter(row=>JSON.stringify(dimension==="faculty"?[row.facultyemail]:dimension==="course"?[row.programcode,row.coursecode]:[row.programcode,row.coursecode,row.semester])===selected),[rows,selected,dimension]);
 const save=(id,questionid,score)=>run(async()=>{await fetchData("/grade",{id,questionid,score});setRows(await fetchData(endpoint,criteria));notify("Descriptive marks saved");});
 return <>{feedback}<DateFilters options={options} allowFaculty={!mine} load={load} busy={busy}/>
   {rows&&<>{!rows.length&&<Alert severity="info">No responses match these filters.</Alert>}
     {(ranking||courses)&&<Tabs value={view} onChange={(_,value)=>{setView(value);setSelected(null);}} variant="scrollable"><Tab label="Top 10"/><Tab label="Bottom 10"/><Tab label={courses?"All courses":"All faculty"}/></Tabs>}
     {(ranking||courses)&&view<2&&!!visible.length&&<Paper variant="outlined" sx={{p:2}}><Typography fontWeight={700}>{view===0?"Highest":"Lowest"} scores</Typography><Box sx={{height:220}}><ResponsiveContainer width="100%" height="100%"><BarChart data={visible}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="rank" tickFormatter={value=>"#"+value}/><YAxis domain={[0,100]}/><Tooltip labelFormatter={value=>visible.find(row=>row.rank===value)?.label||value} formatter={value=>number(value)+"%"}/><Bar dataKey="percent" name="Score" fill={view===0?"#21786e":"#a95731"}/></BarChart></ResponsiveContainer></Box></Paper>}
     {!!all.length&&<RankingGrid rows={visible} select={setSelected} label={courses||mine?"Course":"Faculty"}/>}
     {detail&&<Box><Button onClick={()=>setSelected(null)}>Back to overall results</Button></Box>}
     <Details key={selected||"overall"} rows={subset} selected={detail?.label} canGrade={canGrade} save={save} busy={busy}/>
   </>}
 </>;
}
export default function FacultyFeedbackPage({page}){
 return <MenuPageShell title={titles[page]} menuType={page==="student"?"student":undefined}><Stack spacing={2} sx={{p:{xs:1.5,md:3}}}>{page==="forms"?<Forms/>:page==="student"?<Student/>:<Reports key={page} page={page}/>}</Stack></MenuPageShell>;
}
