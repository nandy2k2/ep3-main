import React,{useEffect,useMemo,useState} from "react";
import {Alert,Autocomplete,Box,Button,Card,CardContent,Grid,IconButton,LinearProgress,MenuItem,Paper,Stack,TextField,Typography} from "@mui/material";
import {Add,Delete,Search} from "@mui/icons-material";
import {DataGrid,GridToolbar} from "@mui/x-data-grid";
import {Bar,BarChart,CartesianGrid,Legend,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import MenuPageShell from "./MenuPageShell";
import global1 from "./global1";
import ep1 from "../api/ep1";

const endpoint="/api/v2/finance-new/cost-center-report";
const labels={institution:"Institution",costcenter:"Cost center",account:"Account",accgroup:"Account group",acctype:"Account type",type:"Debit / credit",transaction:"Transaction",transactionref:"Reference",subledger:"Subledger",cogs:"COGS",student:"Student",regno:"Registration no.",empid:"Employee ID",status1:"Status",comments:"Comments",name:"Created by",user:"User"};
const money=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"});
const columns=[{field:"activitydate",headerName:"Date",width:115,valueGetter:params=>String(params.row.activitydate||"").slice(0,10)},...["costcenter","institution","account","accgroup","acctype","transaction","transactionref","debit","credit"].map(field=>({field,headerName:labels[field]||(field==="costcenter"?"Cost center":field==="debit"?"Debit":"Credit"),minWidth:130,flex:1,...(["debit","credit"].includes(field)?{type:"number",valueFormatter:params=>money.format(params.value||0)}:{})}))];

function CostCenterReport({profitLoss=false,balanceSheet=false,title=profitLoss?"Cost Center Profit Loss":"Cost Center Report"}){
  const statement=profitLoss||balanceSheet;
  const [options,setOptions]=useState({values:{},centers:[]}),[rows,setRows]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const [center,setCenter]=useState(null),[year,setYear]=useState(""),[from,setFrom]=useState(""),[to,setTo]=useState(""),[filters,setFilters]=useState([]);
  useEffect(()=>{
    const controller=new AbortController();
    ep1.post(endpoint,{colid:global1.colid,options:true},{signal:controller.signal}).then(({data})=>setOptions(data)).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||e.message);});
    return ()=>controller.abort();
  },[]);
  const load=async()=>{
    setBusy(true);setError("");setRows(null);
    try{const {data}=await ep1.post(endpoint,{colid:global1.colid,costcenter:center,year,from,to,profitLoss,balanceSheet,filters});setRows(data.data);}
    catch(e){setError(e.response?.data?.message||e.message);}
    finally{setBusy(false);}
  };
  const {totals,months}=useMemo(()=>{
    const totals={debit:0,credit:0,income:0,expenses:0,assets:0,liabilities:0,equity:0}, months=new Map();
    for(const row of rows||[]){
      const month=String(row.activitydate||"").slice(0,7)||"Undated";
      const group=months.get(month)||{month,...Object.fromEntries(Object.keys(totals).map(key=>[key,0]))};
      const debit=Math.round(Number(row.debit ?? (/^debit$/i.test(row.type)?row.amount:0) ?? 0)*100);
      const credit=Math.round(Number(row.credit ?? (/^credit$/i.test(row.type)?row.amount:0) ?? 0)*100);
      for(const target of [totals,group]){
        target.debit+=debit;target.credit+=credit;
        if(/^(income|revenue)$/i.test(row.acctype))target.income+=credit-debit;
        else if(/^(expense|expenses|expenditure)$/i.test(row.acctype))target.expenses+=debit-credit;
        else if(/^assets?$/i.test(row.acctype))target.assets+=debit-credit;
        else if(/^(liability|liabilities)$/i.test(row.acctype))target.liabilities+=credit-debit;
        else if(/^(capital|equity)$/i.test(row.acctype))target.equity+=credit-debit;
      }
      months.set(month,group);
    }
    return {totals,months:[...months.values()].map(({month,...amounts})=>({month,...Object.fromEntries(Object.entries(amounts).map(([key,value])=>[key,value/100]))}))};
  },[rows]);
  const equity=totals.equity+totals.income-totals.expenses;
  const cards=balanceSheet?[["Assets",totals.assets],["Liabilities",totals.liabilities],["Equity incl. period result",equity],["Balance difference",totals.assets-totals.liabilities-equity]]:profitLoss?[["Income",totals.income],["Expenses",totals.expenses],["Net profit / loss",totals.income-totals.expenses]]:[["Total debit",totals.debit],["Total credit",totals.credit],["Net debit",totals.debit-totals.credit]];
  const patch=(id,change)=>setFilters(current=>current.map(filter=>filter.id===id?{...filter,...change}:filter));
  return <MenuPageShell title={title}><Stack sx={{p:{xs:1,md:3}}} spacing={2}>
    {busy&&<LinearProgress/>}{error&&<Alert severity="error">{error}</Alert>}
    {balanceSheet&&<Alert severity="info">Balances reflect matching journal entries. Opening balances are included only if posted in the selected period.</Alert>}
    <Box component="form" onSubmit={e=>{e.preventDefault();load();}}>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}><Autocomplete size="small" options={options.centers} value={center} onChange={(_,value)=>setCenter(value)} renderInput={params=><TextField {...params} label="Cost center" required={!statement}/>}/><Button size="small" href="/finance-cost-center-master" target="_blank">Add cost center</Button></Grid>
        <Grid item xs={12} sm={6} md={3}><TextField select fullWidth size="small" required label="Year" value={year} onChange={e=>setYear(e.target.value)}>{(options.values.year||[]).map(value=><MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField></Grid>
        {[[from,setFrom,"From"],[to,setTo,"To"]].map(([value,set,label])=><Grid item xs={6} md={3} key={label}><TextField fullWidth size="small" type="date" label={label} value={value} onChange={e=>set(e.target.value)} InputLabelProps={{shrink:true}}/></Grid>)}
      </Grid>
      {statement&&filters.map(({id,field,value})=><Stack key={id} direction={{xs:"column",sm:"row"}} spacing={1} sx={{mt:1}}><TextField select size="small" label="Field" value={field} sx={{minWidth:180}} onChange={e=>patch(id,{field:e.target.value,value:""})}>{Object.entries(labels).map(([key,label])=><MenuItem key={key} value={key}>{label}</MenuItem>)}</TextField><Autocomplete freeSolo size="small" fullWidth options={options.values[field]||[]} inputValue={value} onInputChange={(_,text)=>patch(id,{value:text})} onChange={(_,text)=>patch(id,{value:text||""})} renderInput={params=><TextField {...params} label={labels[field]}/>}/><IconButton title="Remove filter" onClick={()=>setFilters(current=>current.filter(row=>row.id!==id))}><Delete/></IconButton></Stack>)}
      <Stack direction="row" spacing={1} sx={{mt:1}}>{statement&&<Button startIcon={<Add/>} onClick={()=>setFilters(current=>[...current,{id:crypto.randomUUID(),field:"account",value:""}])}>Add filter</Button>}<Button type="submit" variant="contained" startIcon={<Search/>} disabled={busy||!year||(!statement&&!center)}>Load report</Button></Stack>
    </Box>
    {rows&&<><Grid container spacing={2}>{[...cards,["Journal entries",null]].map(([label,amount])=><Grid item xs={6} md={3} key={label}><Card variant="outlined" sx={{height:"100%"}}><CardContent><Typography color="text.secondary">{label}</Typography><Typography variant="h6" fontWeight={700}>{amount===null?rows.length:money.format(amount/100)}</Typography></CardContent></Card></Grid>)}</Grid>
    {rows.length>0&&<Paper variant="outlined" sx={{p:2}}><Typography fontWeight={700}>Monthly summary</Typography><Box sx={{height:280}}><ResponsiveContainer width="100%" height="100%"><BarChart data={months}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="month"/><YAxis/><Tooltip formatter={value=>money.format(value)}/><Legend/><Bar dataKey={balanceSheet?"assets":profitLoss?"income":"debit"} fill="#23629c"/><Bar dataKey={balanceSheet?"liabilities":profitLoss?"expenses":"credit"} fill="#9b4e24"/>{balanceSheet&&<Bar dataKey="equity" fill="#30805c"/>}</BarChart></ResponsiveContainer></Box></Paper>}
    <Box sx={{height:480}}><DataGrid rows={rows} getRowId={row=>row._id} columns={columns} slots={{toolbar:GridToolbar}} disableRowSelectionOnClick/></Box></>}
  </Stack></MenuPageShell>;
}
export function CostCenterLedgerPage(){return <CostCenterReport/>;}
export function CostCenterProfitLossPage(){return <CostCenterReport profitLoss/>;}
export function ProfitLossNewPage(){return <CostCenterReport profitLoss title="Profit and Loss New"/>;}
export function BalanceSheetNewPage(){return <CostCenterReport balanceSheet title="Balance Sheet New"/>;}
