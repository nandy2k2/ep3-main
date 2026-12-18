import React,{forwardRef,memo,useImperativeHandle,useMemo,useRef,useState} from 'react';
import {Box,Chip,Stack,TextField} from '@mui/material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';

export const adhocConcession=(row,rule,amount)=>rule.valuetype==='Percentage'?Math.round((Number(row.amount)||0)*(Number(rule.percentage)||0))/100:Number(amount||0);
const ConcessionInput=memo(function ConcessionInput({initial,disabled,max,onChange}){
  const [value,setValue]=useState(String(initial??0));
  return <TextField size="small" type="number" value={value} disabled={disabled} helperText={`Balance: ${Math.max(0,max-Number(value||0)).toFixed(2)}`} inputProps={{'aria-label':'Concession',min:0,max,step:'0.01'}} onChange={e=>{setValue(e.target.value);onChange(e.target.value);}}/>;
});
// Amount typing is local to its cell; save reads the latest values without waiting for blur.
const AdhocScholarshipFeeGrid=memo(forwardRef(function AdhocScholarshipFeeGrid({rows,busy,rule,onSelection},ref){
  const [selected,setSelected]=useState([]);
  const values=useRef(Object.fromEntries(rows.map(row=>[row._id,Number(row.concession)||0]))),amounts=values.current;
  useImperativeHandle(ref,()=>({getSelections:()=>rows.filter(row=>selected.includes(row._id)).map(row=>({ledgerid:row.ledgerid,feeconfigurationid:row.feeconfigurationid,concession:adhocConcession(row,rule,amounts[row._id])}))}),[rows,selected,rule,amounts]);
  const columns=useMemo(()=>[
    ...[['academicyear','Academic year'],['program','Program'],['programcode','Program code'],['semester','Semester'],['feegroup','Fee group'],['feecategory','Fee category'],['feeitem','Fee item'],['amount','Fee amount'],['paid','Paid']].map(([field,headerName])=>({field,headerName,minWidth:140})),
    {field:'concession',headerName:'Concession',width:170,renderCell:p=>rule.valuetype==='Percentage'?adhocConcession(p.row,rule,0).toFixed(2):<ConcessionInput initial={amounts[p.row._id]} disabled={busy||!p.row.editable} max={Math.max(0,Number(p.row.amount||0)-Number(p.row.paid||0))} onChange={value=>{amounts[p.row._id]=value;}}/>},
    {field:'balance',headerName:'Current balance',width:150},
    ...(rule.valuetype==='Percentage'?[{field:'newbalance',headerName:'New balance',width:150,valueGetter:p=>Math.max(0,Number(p.row.amount||0)-Number(p.row.paid||0)-adhocConcession(p.row,rule,0)).toFixed(2)}]:[]),
    {field:'duedate',headerName:'Due date',width:140,valueFormatter:p=>p.value?new Date(p.value).toLocaleDateString('en-GB'):''},
    {field:'statusdetail',headerName:'Ledger status',width:280}
  ],[rule,busy,amounts]);
  const total=rows.filter(row=>selected.includes(row._id)).reduce((sum,row)=>sum+adhocConcession(row,rule,amounts[row._id]),0);
  return <Stack spacing={1}><Box sx={{height:480}}><DataGrid rows={rows} getRowId={row=>row._id} columns={columns} rowHeight={76} checkboxSelection disableRowSelectionOnClick isRowSelectable={p=>p.row.editable} rowSelectionModel={selected} onRowSelectionModelChange={ids=>{setSelected(ids);onSelection(ids);}} loading={busy} slots={{toolbar:GridToolbar}}/></Box><Stack direction="row" spacing={1} useFlexGap flexWrap="wrap"><Chip label={`${rows.length} fee rows`}/><Chip label={`${selected.length} selected`}/>{rule.valuetype==='Percentage'&&<Chip color="primary" label={`Selected concession: ${total.toFixed(2)}`}/>}</Stack></Stack>;
}));
export default AdhocScholarshipFeeGrid;
