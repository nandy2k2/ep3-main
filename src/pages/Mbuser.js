import React, { useEffect, useMemo, useState } from "react";
import {
  Box, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, Stack, TextField, Autocomplete, Checkbox, FormControlLabel, MenuItem
} from "@mui/material";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate } from "react-router-dom";
// import Papa from "papaparse";
import * as XLSX from "xlsx";
import ep1 from '../api/ep1';
import global1 from './global1';
import readXlsxFile from "read-excel-file";
import MenuPageShell from "./MenuPageShell";
import { isEmbeddedPage } from "./addableAutocompleteHelpers";

const UserGrid = React.memo(function UserGrid({rows,columns,selectedIds,onSelection}) {
  return <DataGrid rows={rows} columns={columns} getRowId={row=>row._id} autoHeight getRowHeight={()=>'auto'} checkboxSelection rowSelectionModel={selectedIds} onRowSelectionModelChange={onSelection} slots={{toolbar:GridToolbar}} sx={{'& .MuiDataGrid-cell':{whiteSpace:'normal',overflowWrap:'anywhere',py:1},'& .MuiDataGrid-cellContent':{whiteSpace:'normal',overflow:'visible',textOverflow:'clip',overflowWrap:'anywhere'}}}/>;
});
const generateRandomPassword = (length = 12) => {
  const size = Math.max(6, Math.min(Number(length) || 12, 64));
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?";
  return Array.from({ length: size }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
};
const emptyForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  googleemail: "",
  excluded: "No",
  role: "",
  institution: "",
  department: "",
  designation: "",
  joiningdate: "",
  admissionyear: ""
};

function MbUserContent({ embedded = false, onRowsChange, extended = false }) {
  const [roles,setRoles]=useState([]),[master,setMaster]=useState('');
  const [masterRevision,setMasterRevision]=useState(0);
  const loadRoles=()=>ep1.get('/api/v2/manage-all-users/roles',{headers:{Authorization:`Bearer ${global1.token}`}}).then(res=>setRoles(res.data.map(row=>row.name)));
  const embeddedMode = embedded || isEmbeddedPage();
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState("");
  const [autoPassword, setAutoPassword] = useState(false);
  const [passwordLength, setPasswordLength] = useState(12);
  const [selectedIds, setSelectedIds] = useState([]);
  const [designationOptions, setDesignationOptions] = useState([]);
  const [masterOptions, setMasterOptions] = useState({ institutions: [], departments: [] });
  const navigate = useNavigate();
  const colid = global1.colid; // global1.colid later

  const fetchData = async () => {
    const res = await ep1.get(`/mbusers?colid=${colid}`);
    const nextRows = res.data || [];
    setRows(nextRows);
    if (onRowsChange) onRowsChange(nextRows);
  };

  useEffect(() => {
    loadRoles().catch(()=>setRoles([]));
    fetchData();
    ep1.get("/api/v2/academic-designations/options", { params: { colid } })
      .then((res) => setDesignationOptions(res.data?.designations || []))
      .catch(() => setDesignationOptions([]));
    ep1.get("/api/v2/academic-configuration/options", { params: { colid } })
      .then((res) => setMasterOptions({
        institutions: res.data?.institutions || [],
        departments: res.data?.departments || []
      }))
      .catch(() => setMasterOptions({ institutions: [], departments: [] }));
  }, [masterRevision]); // eslint-disable-line react-hooks/exhaustive-deps

//   const handleSave = async () => {
//     await ep1.post("/mbusers", {
//       ...form,
//       colid
//     });
//     setOpen(false);
//     fetchData();
//   };

const openAddDialog = () => {
  setEditId("");
  setForm(emptyForm);
  setAutoPassword(false);
  setPasswordLength(12);
  setOpen(true);
};

const openEditDialog = (row) => {
  setEditId(row._id);
  setForm({
    ...(extended?Object.fromEntries(['address','city','state','country','pincode'].map(field=>[field,row[field]||''])):{}),
    name: row.name || "",
    email: row.email || "",
    phone: row.phone || "",
    password: row.password || "",
    googleemail: row.googleemail || "",
    excluded: row.excluded || "No",
    role: row.role || "",
    institution: row.institution || "",
    department: row.department || "",
    designation: row.designation || "",
    joiningdate: row.joiningdate ? String(row.joiningdate).slice(0, 10) : "",
    admissionyear: row.admissionyear || ""
  });
  setAutoPassword(false);
  setPasswordLength(12);
  setOpen(true);
};

const handleClose = () => {
  setOpen(false);
  setEditId("");
  setForm(emptyForm);
  setAutoPassword(false);
  setPasswordLength(12);
};

const handleAutoPasswordChange = (checked) => {
  setAutoPassword(checked);
  if (checked) {
    setForm((prev) => ({ ...prev, password: generateRandomPassword(passwordLength) }));
  }
};

const handlePasswordLengthChange = (value) => {
  const nextLength = Math.max(6, Math.min(Number(value) || 6, 64));
  setPasswordLength(nextLength);
  if (autoPassword) {
    setForm((prev) => ({ ...prev, password: generateRandomPassword(nextLength) }));
  }
};

const handleSave = async () => {
  const finalPassword = autoPassword && !form.password ? generateRandomPassword(passwordLength) : form.password;
  const payload = {
    ...form,
    password: finalPassword,
    user: global1.user,
    colid: global1.colid
  };

  if (editId) {
    await ep1.post("/mbusers-update", { ...payload, id: editId });
  } else {
    await ep1.post("/mbusers", payload);
  }

  handleClose();
  fetchData();
};

const downloadTemplate = () => {
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.json_to_sheet([{
    name: "Employee Name",
    email: "employee@example.com",
    phone: "9999999999",
    password: "Password@123",
    googleemail: "google.user@gmail.com",
    excluded: "No",
    role: "Faculty",
    institution: "Institution",
    department: "Department",
    designation: "Assistant Professor",
    dateofjoining: "2026-07-29",
    joiningyear: "2026-27"
    ,...(extended?{address:'Address',city:'City',state:'State',pincode:'700001',country:'India'}:{})
  }]);
  XLSX.utils.book_append_sheet(workbook, worksheet, "Users");
  XLSX.writeFile(workbook, "non_student_user_template.xlsx");
};

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user?")) return;
    try {
      await ep1.post("/mbusers-delete", { id });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || "Delete failed");
    }
  };

  // ✅ Bulk upload
//   const handleFileUpload = (e) => {
//     Papa.parse(e.target.files[0], {
//       header: true,
//       complete: async (results) => {
//         await axios.post("http://localhost:5000/mbusers/bulk",
//           results.data.map(r => ({ ...r, colid }))
//         );
//         fetchData();
//       }
//     });
//   };

// const handleFileUpload = async (e) => {
//   const file = e.target.files[0];

//   const rows = await readXlsxFile(file);

//   // remove header row
//   const data = rows.slice(1);

//   const mapped = data.map((row) => ({
//     name: row[0],
//     email: row[1],
//     phone: row[2],
//     password: row[3],
//     role: row[4],
//     institution: row[5],
//     department: row[6],
//     joiningyear: row[7]
//   }));

//   await ep1.post(
//     "/mbusers/bulk",
//     mapped,
//     {
//       headers: {
//         "x-user": global1.user,
//         "x-colid": global1.colid
//       }
//     }
//   );

//   fetchData();
// };

const handleFileUpload = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;

  const rows = await readXlsxFile(file);
  const data = rows.slice(1);

  const mapped = data.map((row) => ({
    name: row[0],
    email: row[1],
    phone: row[2],
    password: row[3],
    googleemail: row[4],
    excluded: row[5] || "No",
    role: row[6],
    institution: row[7],
    department: row[8],
    designation: row[9],
    dateofjoining: row[10],
    joiningdate: row[10],
    joiningyear: row[11],
    ...(extended?{address:row[12]||'',city:row[13]||'',state:row[14]||'',pincode:String(row[15]||''),country:row[16]||''}:{}),

    // 🔑 inject here
    user: global1.user,
    colid: global1.colid
  }));

  await ep1.post("/mbusers/bulk", mapped);

  fetchData();
};

const handleBulkDelete = async () => {
  if (!selectedIds.length) {
    alert("Select at least one user to delete");
    return;
  }
  if (!window.confirm(`Delete ${selectedIds.length} selected user(s)?`)) return;
  try {
    await ep1.post("/mbusers-bulk-delete", { ids: selectedIds, colid: global1.colid });
    setSelectedIds([]);
    fetchData();
  } catch (err) {
    alert(err.response?.data?.error || "Bulk delete failed");
  }
};

  const columns = useMemo(() => [
    { field: "name", headerName: "Name", flex: 1 },
    { field: "email", headerName: "Email", flex: 1 },
    { field: "password", headerName: "Password", flex: 1 },
    { field: "phone", headerName: "Phone", flex: 1 },
    ...(extended?['address','city','state','pincode','country'].map(field=>({field,headerName:field==='pincode'?'Pin':field,minWidth:150,flex:1})):[]),
    { field: "googleemail", headerName: "Google Email", flex: 1 },
    { field: "excluded", headerName: "Excluded", flex: 1 },
    { field: "role", headerName: "Role", flex: 1 },
    { field: "designation", headerName: "Designation", flex: 1 },
    ...(extended?['institution','department','admissionyear'].map(field=>({field,headerName:field==='admissionyear'?'Joining year':field,minWidth:160,flex:1})):[]),
    { field: "joiningdate", headerName: "Date of joining", flex: 1, valueFormatter: ({ value }) => value ? String(value).slice(0, 10) : "" },
    { field: "status", headerName: "Status", flex: 1 },
    { field: "lastlogin", headerName: "Last login", flex: 1 },
    {
      field: "actions",
      headerName: "Actions",
      width: 180,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <Button size="small" onClick={() => openEditDialog(params.row)}>
            Edit
          </Button>
          <Button size="small" color="error" onClick={() => handleDelete(params.row._id)}>
            Delete
          </Button>
        </Stack>
      )
    }
  ].map(column=>({...column,minWidth:column.minWidth||150})), [extended]); // eslint-disable-line react-hooks/exhaustive-deps

  const pageContent = (
    <Box p={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <h2>{extended?'Non Student User 2':'User Management'}</h2>
        {!embeddedMode && <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/dashdashfacnew")}
        >
          Back
        </Button>}
      </Box>

      <Box mb={2} display="flex" gap={2}>
        <Button variant="contained" onClick={openAddDialog}>
          Add User
        </Button>

        <Button variant="outlined" component="label">
          Upload Excel
          <input type="file" hidden onChange={handleFileUpload} />
        </Button>

        <Button variant="outlined" onClick={downloadTemplate}>
          Download Template
        </Button>

        <Button variant="outlined" color="error" disabled={!selectedIds.length} onClick={handleBulkDelete}>
          Bulk Delete
        </Button>
      </Box>

      <Box mb={2} display="flex" gap={2}>
        <p>
            Format of excel file - name, email, phone, password, googleemail, excluded, role, institution, department, designation, dateofjoining, joiningyear
        </p>
      </Box>


      <UserGrid rows={rows} columns={columns} selectedIds={selectedIds} onSelection={setSelectedIds}/>

      {/* Dialog */}
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>{editId ? "Edit User" : "Add User"}</DialogTitle>
        <DialogContent>
          <TextField label="Name" fullWidth margin="dense"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <TextField label="Email" fullWidth margin="dense"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <TextField label="Phone" fullWidth margin="dense"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          {extended&&['address','city','state','pincode','country'].map(field=><TextField key={field} label={field==='pincode'?'Pin':field.charAt(0).toUpperCase()+field.slice(1)} fullWidth margin="dense" multiline={field==='address'} value={form[field]||''} onChange={e=>setForm(previous=>({...previous,[field]:e.target.value}))}/>)}

          <TextField label="Password" fullWidth margin="dense"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />

          <TextField label="Google Email" fullWidth margin="dense"
            value={form.googleemail}
            onChange={(e) => setForm({ ...form, googleemail: e.target.value })}
          />

          <TextField select label="Excluded" fullWidth margin="dense"
            value={form.excluded || "No"}
            onChange={(e) => setForm({ ...form, excluded: e.target.value })}
          >
            <MenuItem value="No">No</MenuItem>
            <MenuItem value="Yes">Yes</MenuItem>
          </TextField>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ xs: "stretch", sm: "center" }}>
            <FormControlLabel
              control={<Checkbox checked={autoPassword} onChange={(e) => handleAutoPasswordChange(e.target.checked)} />}
              label="Generate random password"
            />
            <TextField
              label="Password length"
              type="number"
              margin="dense"
              value={passwordLength}
              onChange={(e) => handlePasswordLengthChange(e.target.value)}
              inputProps={{ min: 6, max: 64 }}
              sx={{ width: { xs: "100%", sm: 180 } }}
              disabled={!autoPassword}
            />
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ my: 1 }}>
            <Button size="small" variant="outlined" onClick={()=>setMaster('/designation-workload-hours')}>Designation workload hours</Button>
            <Button size="small" variant="outlined" onClick={()=>setMaster('/academic-master-institutions')}>Add master institution</Button>
            <Button size="small" variant="outlined" onClick={()=>setMaster('/academic-master-departments')}>Add department</Button>
            <Button size="small" variant="outlined" onClick={()=>setMaster('/academic-designations')}>Add designation</Button>
          </Stack>

          <Autocomplete
            freeSolo
            options={(masterOptions.institutions || []).map((item) => item.institution || item).filter(Boolean)}
            value={form.institution || ""}
            onChange={(event, value) => setForm({ ...form, institution: value || "" })}
            onInputChange={(event, value) => setForm({ ...form, institution: value || "" })}
            renderInput={(params) => (
              <TextField {...params} label="Institution" fullWidth margin="dense" />
            )}
          />

          <Autocomplete
            freeSolo
            options={(masterOptions.departments || [])
              .filter((item) => !form.institution || item.institution === form.institution)
              .map((item) => item.department || item)
              .filter(Boolean)}
            value={form.department || ""}
            onChange={(event, value) => setForm({ ...form, department: value || "" })}
            onInputChange={(event, value) => setForm({ ...form, department: value || "" })}
            renderInput={(params) => (
              <TextField {...params} label="Department" fullWidth margin="dense" />
            )}
          />

          <Autocomplete
            freeSolo
            options={designationOptions}
            value={form.designation || ""}
            onChange={(event, value) => setForm({ ...form, designation: value || "" })}
            onInputChange={(event, value) => setForm({ ...form, designation: value || "" })}
            renderInput={(params) => (
              <TextField {...params} label="Designation" fullWidth margin="dense" />
            )}
          />

          <TextField label="Date of joining" type="date" fullWidth margin="dense"
            value={form.joiningdate}
            onChange={(e) => setForm({ ...form, joiningdate: e.target.value })}
            InputLabelProps={{ shrink: true }}
          />

          <TextField label="Joining year" fullWidth margin="dense"
            value={form.admissionyear}
            onChange={(e) => setForm({ ...form, admissionyear: e.target.value })}
          />

          <Autocomplete
            options={['+ Add new role',...roles]}
            value={form.role || ""}
            onChange={(event, value) => value==='+ Add new role'?setMaster('/role-master'):setForm({ ...form, role: value || "" })}
            renderInput={(params) => (
              <TextField {...params} label="Role" fullWidth margin="dense" />
            )}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>
            {editId ? "Update" : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!master} fullWidth maxWidth="lg" onClose={()=>{setMaster('');setMasterRevision(n=>n+1);}}><DialogTitle>Master data<Button onClick={()=>{setMaster('');setMasterRevision(n=>n+1);}}>Close</Button></DialogTitle><DialogContent sx={{p:0,height:'80vh'}}>{master&&<iframe title="Add master data" src={`${master}?embedded=1`} style={{width:'100%',height:'100%',border:0}}/>}</DialogContent></Dialog>
    </Box>
  );

  return pageContent;
}
export default function MbUserPage(props){
  if(props.embedded||isEmbeddedPage())return <MbUserContent {...props}/>;
  return <MenuPageShell title={props.extended?'Non Student User 2':'User Management'}><MbUserContent {...props}/></MenuPageShell>;
}
