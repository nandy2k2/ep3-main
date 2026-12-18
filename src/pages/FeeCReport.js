/* localized enum labels */
import Localized, {UiText} from '../localization/Localized';
import React, { useState } from "react";
import {
  Container,
  Grid,
  TextField,
  MenuItem,
  Button,
  Paper,
  Typography
} from "@mui/material";

import axios from "axios";

import ep1 from "../api/ep1";
import global1 from "./global1";

import { useNavigate } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

const cashbooks = [
"petty cash",
"sundry expenses",
"fees receipt",
"refund",
"caution deposit",
"adjustment",
"cancelled admission",
"admission",
"certificate courses",
"hostel",
"transport",
"travel"
];

const paymodes = [
"Cash",
"UPI",
"Bank",
"NEFT",
"IMPS",
"Card",
"Cheque"
];

export default function FeeReport() {

    const navigate = useNavigate();

const [filters,setFilters]=useState({
colid:global1.colid,
fromDate:"",
toDate:"",
academicyear:"",
programcode:"",
cashbook:"",
paymode:""
});

const [summary,setSummary]=useState([]);
const [details,setDetails]=useState([]);

const handleChange=(e)=>{
setFilters({...filters,[e.target.name]:e.target.value})
}

const loadSummary=async()=>{
const res=await ep1.post("/api/report/feesummary",filters);
setSummary(res.data);
}

const loadDetails=async()=>{
const res=await ep1.post("/api/report/feedetails",filters);
setDetails(res.data);
}

return (

<Container>

<Typography variant="h4" sx={{mb:3}}><UiText text="Fee Collection Report"/></Typography>

<Paper sx={{p:3,mb:4}}>

<Grid container spacing={2}>

<Grid item xs={2}>
<Localized  fields={["label"]} element={<TextField
label={<UiText text="From Date"/>} 
type="date"
name="fromDate"
onChange={handleChange}
fullWidth
InputLabelProps={{shrink:true}}
/>}/>
</Grid>

<Grid item xs={2}>
<Localized  fields={["label"]} element={<TextField
label={<UiText text="To Date"/>} 
type="date"
name="toDate"
onChange={handleChange}
fullWidth
InputLabelProps={{shrink:true}}
/>}/>
</Grid>

<Grid item xs={2}>
<Localized  fields={["label"]} element={<TextField
label={<UiText text="Academic Year"/>} 
name="academicyear"
onChange={handleChange}
fullWidth
/>}/>
</Grid>

<Grid item xs={2}>
<Localized  fields={["label"]} element={<TextField
label={<UiText text="Program"/>} 
name="programcode"
onChange={handleChange}
fullWidth
/>}/>
</Grid>

<Grid item xs={2}>
<TextField
select
label={<UiText text="Cashbook"/>} 
name="cashbook"
onChange={handleChange}
fullWidth
>
{cashbooks.map((c)=>(
<MenuItem key={c} value={c}><UiText text={c}/></MenuItem>
))}
</TextField>
</Grid>

<Grid item xs={2}>
<TextField
select
label={<UiText text="Pay Mode"/>} 
name="paymode"
onChange={handleChange}
fullWidth
>
{paymodes.map((p)=>(
<MenuItem key={p} value={p}><UiText text={p}/></MenuItem>
))}
</TextField>
</Grid>

<Grid item xs={12}>
<Button variant="contained" onClick={loadSummary}><UiText text="Load Summary"/></Button>

<Button
variant="outlined"
sx={{ml:2}}
onClick={loadDetails}
><UiText text="Load Details"/></Button>
</Grid>

</Grid>

</Paper>


{/* SUMMARY */}

<Paper sx={{p:3,mb:4}}>

<Typography variant="h6"><UiText text="Summary"/></Typography>

<table width="100%">
<thead>
<tr>
<th><UiText text="Program"/></th>
<th><UiText text="Cashbook"/></th>
<th><UiText text="Pay Mode"/></th>
<th><UiText text="Total"/></th>
</tr>
</thead>

<tbody>

{summary.map((s,i)=>(
<tr key={i}>
<td>{s._id.program}</td>
<td>{s._id.cashbook}</td>
<td>{s._id.paymode}</td>
<td>{s.totalAmount}</td>
</tr>
))}

</tbody>
</table>

</Paper>


{/* DETAILS */}

<Paper sx={{p:3}}>

<Typography variant="h6"><UiText text="Detailed Report"/></Typography>

<table width="100%">
<thead>
<tr>
<th><UiText text="Date"/></th>
<th><UiText text="Student"/></th>
<th><UiText text="RegNo"/></th>
<th><UiText text="Program"/></th>
<th><UiText text="Cashbook"/></th>
<th><UiText text="PayMode"/></th>
<th><UiText text="Amount"/></th>
</tr>
</thead>

<tbody>

{details.map((d,i)=>(
<tr key={i}>
<td>{new Date(d.classdate).toLocaleDateString()}</td>
<td>{d.student}</td>
<td>{d.regno}</td>
<td>{d.programcode}</td>
<td>{d.cashbook}</td>
<td>{d.paymode}</td>
<td>{d.amount}</td>
</tr>
))}

</tbody>
</table>

</Paper>

</Container>

);
}