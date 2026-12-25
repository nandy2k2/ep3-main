import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  ListItemText,
  MenuItem,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from "@mui/material";
import { ArrowBack, AssignmentOutlined, CheckCircle, Description, EventNote, Print, Refresh, Save, School, UploadFile } from "@mui/icons-material";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import ep1 from "../api/ep1";
import global1 from "./global1";
import MenuPageShell from "./MenuPageShell";
import ProgramwiseForm2aStatus, { programwiseForm2aState } from "./ProgramwiseForm2aStatus";
import { programwiseFormHelpers as helpers } from "./ConductExamFormPages";
import { calculateExamFine } from "../utils/conductExamFine";

// Programwise form 2a: same APIs, single-submission saving and payment flow as Programwise form 2
// (/student-programwise-exam-form-2a), with a Regular / Supplementary exam filter and a step layout.
export const EXAM_TYPES = ["Regular", "Supplementary"];
const YEARS = ["2023-24", "2024-25", "2025-26", "2026-27", "2027-28", "2028-29", "2029-30", "2030-31"];
const STEPS = ["Choose exam", "Load details", "Fill form", "Submit", "Pay fees"];
const cardSx = { borderRadius: 3, border: "1px solid", borderColor: "divider", boxShadow: "0 8px 24px rgba(15,23,42,0.05)" };
const uniqueSorted = (values = []) => [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
const { money } = helpers;

export const examLabel = (exam = {}) => exam.examname || exam.exam || exam.examcode || "";
export const examMatchesType = (exam = {}, examtype) => !exam.type || String(exam.type).toLowerCase() === String(examtype || "").toLowerCase();

export async function loadProgramwiseForm2Exams() {
  let profile = null;
  if (global1.regno) {
    const profileRes = await ep1.get("/api/v2/getuserds", { params: { colid: global1.colid, regno: global1.regno, email: global1.user } });
    profile = profileRes.data || null;
  }
  const match = profile || global1;
  const [courseRes, activeExamRes] = await Promise.all([
    ep1.get("/api/v2/conductexam/examcourses", { params: { colid: global1.colid, program: match.program, programcode: match.programcode } }),
    ep1.get("/api/v2/conductexam/exams", { params: { colid: global1.colid, formactive: "Yes" } })
  ]);
  const activeExamMap = new Map();
  (activeExamRes.data?.data || []).forEach((row) => activeExamMap.set(`${row.academicyear || ""}||${row.examcode || ""}`, row));
  const examMap = new Map();
  (courseRes.data?.data || [])
    .filter((row) => helpers.rowMatchesStudentProgram(row, match))
    .forEach((row) => {
      const key = `${row.academicyear || ""}||${row.examcode || ""}`;
      const activeExam = activeExamMap.get(key);
      if (!activeExam || !row.examcode || examMap.has(key)) return;
      examMap.set(key, {
        academicyear: row.academicyear,
        exam: activeExam.examname || activeExam.exam || row.exam,
        examname: activeExam.examname || row.exam,
        examcode: row.examcode,
        program: row.program,
        programcode: row.programcode,
        semester: row.semester,
        regulation: row.regulation,
        type: activeExam.type,
        formactive: activeExam.formactive || row.formactive
      });
    });
  return { profile, exams: Array.from(examMap.values()) };
}

function SectionTitle({ icon, step, title, subtitle, action }) {
  return (
    <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1.5} sx={{ mb: 2 }}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36 }}>{icon}</Avatar>
        <Box>
          <Typography variant="overline" color="primary" sx={{ lineHeight: 1.2, fontWeight: 700 }}>Step {step}</Typography>
          <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>{title}</Typography>
          {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
        </Box>
      </Stack>
      {action}
    </Stack>
  );
}

const ExamChooser = memo(function ExamChooser({ academicyear, examtype, examcode, exams, loadingExams, loadingContext, onYear, onType, onExam, onLoad }) {
  const years = useMemo(() => uniqueSorted([...YEARS, ...exams.map((row) => row.academicyear)]), [exams]);
  const options = useMemo(() => exams
    .filter((row) => row.academicyear === academicyear && examMatchesType(row, examtype))
    .sort((a, b) => examLabel(a).localeCompare(examLabel(b), undefined, { numeric: true })), [exams, academicyear, examtype]);
  const selected = options.find((row) => row.examcode === examcode);
  return (
    <Card sx={cardSx}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle icon={<EventNote fontSize="small" />} step={1} title="Choose your exam" subtitle="Select the academic year first, then the exam type and the exam." />
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <TextField select fullWidth size="small" id="pf2b-year" label="Academic year" value={academicyear} onChange={(event) => onYear(event.target.value)}>
              {years.map((year) => <MenuItem key={year} value={year}>{year}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <ToggleButtonGroup fullWidth exclusive size="small" color="primary" aria-label="Exam type" value={examtype} onChange={(_, value) => { if (value) onType(value); }}>
              {EXAM_TYPES.map((type) => <ToggleButton key={type} value={type} sx={{ fontWeight: 700, textTransform: "none" }}>{type}</ToggleButton>)}
            </ToggleButtonGroup>
          </Grid>
          <Grid item xs={12} md={4}>
            {loadingExams ? <Skeleton variant="rounded" height={40} aria-label="Loading exams" /> : (
              <TextField
                select
                fullWidth
                size="small"
                id="pf2b-exam"
                label="Exam"
                value={selected ? examcode : ""}
                disabled={!options.length}
                onChange={(event) => onExam(event.target.value)}
                SelectProps={{ renderValue: () => (selected ? `${examLabel(selected)} (${selected.examcode})` : "") }}
              >
                {options.map((row) => (
                  <MenuItem key={row.examcode} value={row.examcode}>
                    <ListItemText primary={examLabel(row)} secondary={`${row.examcode}${row.semester ? ` · Semester ${row.semester}` : ""}`} />
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Grid>
          <Grid item xs={12} md={2}>
            <Button fullWidth variant="contained" disabled={loadingContext || !selected} startIcon={loadingContext ? <CircularProgress size={16} color="inherit" /> : <Refresh />} onClick={onLoad}>Load form</Button>
          </Grid>
        </Grid>
        {!loadingExams && !options.length && (
          <Alert severity="info" sx={{ mt: 2 }}>No {examtype} exam is open for form fill-up in {academicyear}. Try the other exam type or another academic year.</Alert>
        )}
      </CardContent>
    </Card>
  );
});

const StudentCard = memo(function StudentCard({ student, onPrintRevised, onPrintCustom }) {
  const photo = helpers.studentPhoto(student);
  return (
    <Card sx={cardSx}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle
          icon={<School fontSize="small" />}
          step={2}
          title="Check your details"
          subtitle="Contact the exam section if anything here is wrong before you submit."
          action={(
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Button size="small" variant="outlined" startIcon={<Print />} onClick={onPrintRevised}>Print preview 2</Button>
              <Button size="small" variant="outlined" startIcon={<Print />} onClick={onPrintCustom}>Print preview with custom fields</Button>
            </Stack>
          )}
        />
        <Stack direction={{ xs: "column", md: "row" }} spacing={3} alignItems="flex-start">
          <Avatar src={photo || undefined} variant="rounded" alt="Student" sx={{ width: 104, height: 128, bgcolor: "grey.100", color: "text.secondary", border: "1px solid", borderColor: "divider" }}>Photo</Avatar>
          <Grid container spacing={1.5}>
            {[...helpers.profileFields, ["Email", "email"]].map(([label, field]) => (
              <Grid item xs={12} sm={6} md={3} key={field}>
                <Typography variant="caption" color="text.secondary">{label}</Typography>
                <Typography sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{(field === "email" ? student?.email : helpers.profileValue(student, field)) || "NA"}</Typography>
              </Grid>
            ))}
          </Grid>
        </Stack>
      </CardContent>
    </Card>
  );
});

function DynamicField({ field, value, locked, onFieldChange }) {
  const id = `pf2b-field-${field.fieldname}`;
  const required = /^yes$/i.test(field.required);
  const change = (event) => onFieldChange(field.fieldname, event.target.value);
  if (field.fieldtype === "Dropdown" || field.fieldtype === "Yes/No") {
    const options = field.fieldtype === "Yes/No" ? ["Yes", "No"] : String(field.options || "").split(",").map((item) => item.trim()).filter(Boolean);
    return (
      <TextField select fullWidth size="small" id={id} label={field.label} value={value || ""} required={required} disabled={locked} onChange={change}>
        <MenuItem value="">Select</MenuItem>
        {options.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
      </TextField>
    );
  }
  return (
    <TextField
      fullWidth
      size="small"
      id={id}
      label={field.label}
      value={value || ""}
      required={required}
      disabled={locked}
      multiline={field.fieldtype === "Textarea"}
      minRows={field.fieldtype === "Textarea" ? 3 : undefined}
      type={field.fieldtype === "Date" ? "date" : field.fieldtype === "Number" ? "number" : "text"}
      InputLabelProps={field.fieldtype === "Date" ? { shrink: true } : undefined}
      onChange={change}
    />
  );
}

// Isolated editor: typing here re-renders only this card, not the menu, exam chooser or course grid.
function FormFieldsCard({ matched, exam, submitted, forms, selectedForm, selectedFormId, data, locked, onSelectForm, onFieldChange }) {
  const [tabIndex, setTabIndex] = useState(0);
  const tabs = useMemo(() => [...(selectedForm?.tabs || [])].sort((a, b) => Number(a.order || 0) - Number(b.order || 0)), [selectedForm]);
  const activeTab = Math.min(tabIndex, Math.max(tabs.length - 1, 0));
  const fields = useMemo(() => [...((tabs[activeTab] || {}).fields || [])].sort((a, b) => Number(a.order || 0) - Number(b.order || 0)), [tabs, activeTab]);
  useEffect(() => { setTabIndex(0); }, [selectedFormId]);
  return (
    <Card sx={cardSx}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle icon={<AssignmentOutlined fontSize="small" />} step={3} title="Fill in the form" subtitle={selectedForm?.instructions || "Select the correct form and complete every tab."} />
        {matched && selectedForm && (
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: forms.length > 1 ? 2 : 0 }}>
            <Chip color="primary" icon={<CheckCircle />} label={selectedForm.formname} sx={{ fontWeight: 700 }} />
            <Chip variant="outlined" label={`${examLabel(exam)} · ${exam.examcode}`} />
          </Stack>
        )}
        {(!matched || forms.length > 1) && <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" id="pf2b-form" label="Form" value={selectedFormId || ""} disabled={locked} onChange={(event) => onSelectForm(event.target.value)}>
              {forms.map((form) => <MenuItem key={form.formid} value={form.formid}>{form.formname || form.formid}</MenuItem>)}
            </TextField>
          </Grid>
        </Grid>}
        {selectedForm ? (
          <>
            {tabs.length > 1 && (
              <Tabs value={activeTab} onChange={(_, value) => setTabIndex(value)} variant="scrollable" sx={{ mt: 2, borderBottom: 1, borderColor: "divider" }}>
                {tabs.map((tab) => <Tab key={tab.title} label={tab.title} sx={{ textTransform: "none", fontWeight: 700 }} />)}
              </Tabs>
            )}
            {fields.length ? (
              <Grid container spacing={2} sx={{ mt: 0.5 }}>
                {fields.map((field) => (
                  <Grid item xs={12} md={field.fieldtype === "Textarea" ? 12 : 4} key={field.fieldname}>
                    <DynamicField field={field} value={data[field.fieldname]} locked={locked} onFieldChange={onFieldChange} />
                  </Grid>
                ))}
              </Grid>
            ) : <Typography color="text.secondary" sx={{ mt: 2 }}>This tab has no fields to fill.</Typography>}
          </>
        ) : <Alert severity={matched && submitted ? "info" : "warning"} sx={{ mt: 2 }}>{!matched ? "No active form is available for this program and exam type." : submitted ? "You have already submitted your form for this exam." : `No form has been set up yet for ${examLabel(exam)} (${exam.examcode}). Please contact the exam section.`}</Alert>}
      </CardContent>
    </Card>
  );
}

const DocumentsCard = memo(function DocumentsCard({ requiredDocuments, documents, uploadingDoc, locked, onUpload }) {
  if (!requiredDocuments.length) return null;
  return (
    <Card sx={cardSx}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle icon={<Description fontSize="small" />} step={3} title="Upload documents" subtitle="Documents marked * are required." />
        <Grid container spacing={2}>
          {requiredDocuments.map((doc) => {
            const uploaded = documents.find((item) => item.documenttype === doc.documenttype);
            return (
              <Grid item xs={12} sm={6} md={4} key={doc.documenttype}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%", borderStyle: uploaded ? "solid" : "dashed", borderColor: uploaded ? "success.light" : "divider" }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    {uploaded ? <CheckCircle color="success" fontSize="small" /> : <UploadFile color="action" fontSize="small" />}
                    <Typography sx={{ fontWeight: 700 }}>{doc.documenttype}{doc.required === "Yes" ? " *" : ""}</Typography>
                  </Stack>
                  {uploaded?.url && <Typography component="a" href={uploaded.url} target="_blank" rel="noreferrer" sx={{ display: "block", mt: 0.5, fontSize: 13 }}>View uploaded document</Typography>}
                  <Button component="label" size="small" sx={{ mt: 1 }} startIcon={uploadingDoc === doc.documenttype ? <CircularProgress size={14} /> : <UploadFile />} disabled={locked || uploadingDoc === doc.documenttype}>
                    {uploaded ? "Replace" : "Upload"}
                    <input hidden type="file" disabled={locked} onChange={(event) => onUpload(doc, event.target.files?.[0])} />
                  </Button>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </CardContent>
    </Card>
  );
});

const CoursesCard = memo(function CoursesCard({ examtype, courseRows, selectedCourses, locked, fee, onToggle, onToggleAll, showSemester }) {
  const allIds = useMemo(() => courseRows.map((row) => row.id), [courseRows]);
  const allSelected = allIds.length > 0 && allIds.every((id) => selectedCourses.includes(id));
  const someSelected = allIds.some((id) => selectedCourses.includes(id));
  const columns = useMemo(() => [
    {
      field: "select",
      headerName: "",
      width: 70,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderHeader: () => <Checkbox checked={allSelected} indeterminate={someSelected && !allSelected} disabled={locked || !allIds.length} onChange={onToggleAll} inputProps={{ "aria-label": "Select all courses" }} />,
      renderCell: (params) => <Checkbox disabled={locked} checked={selectedCourses.includes(params.row.id)} onChange={() => onToggle(params.row.id)} inputProps={{ "aria-label": `Select ${params.row.course || params.row.coursecode}` }} />
    },
    { field: "course", headerName: "Course", flex: 1, minWidth: 220 },
    { field: "coursecode", headerName: "Course code", width: 150 },
    ...(showSemester ? [{ field: "semester", headerName: "Semester", width: 110 }] : []),
    { field: "subject", headerName: "Subject", width: 160 },
    { field: "type", headerName: "Type", width: 110 },
    { field: "fee", headerName: "Fee", width: 110, type: "number", renderCell: (params) => (params.row.feenote ? <Chip size="small" color="warning" variant="outlined" label="Not set" title={params.row.feenote} /> : params.formattedValue ?? params.value) }
  ], [allSelected, someSelected, allIds.length, locked, onToggle, onToggleAll, selectedCourses, showSemester]);
  return (
    <Card sx={cardSx}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle
          icon={<School fontSize="small" />}
          step={4}
          title={examtype === "Supplementary" ? "Failed supplementary courses" : "Regular and elective courses"}
          subtitle={`${selectedCourses.length} of ${courseRows.length} course(s) selected`}
        />
        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          {[["Course fees", fee.raw], ["Exam fine", fee.fine], ["Payable fee", fee.total]].map(([label, value], index) => (
            <Grid item xs={12} sm={4} key={label}>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: index === 2 ? "rgba(37,99,235,0.06)" : undefined, borderColor: index === 2 ? "primary.light" : "divider" }}>
                <Typography variant="caption" color="text.secondary">{label}</Typography>
                <Typography variant={index === 2 ? "h6" : "subtitle1"} sx={{ fontWeight: 800 }}>Rs. {money(value)}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
        {fee.cap > 0 && <Typography variant="body2" color={fee.raw > fee.cap ? "error" : "text.secondary"} sx={{ mb: 1 }}>Selected total Rs. {money(fee.raw)} capped at Rs. {money(fee.cap)}</Typography>}
        {fee.scholarship && <Alert severity="success" sx={{ mb: 1 }}>Exam scholarship applies: exam fee and fine are waived.</Alert>}
        {fee.applied.map((rule, index) => <Typography variant="body2" key={`${rule.ruleid}-${index}`} sx={{ mb: 1 }}>Fine: Rs. {money(rule.rate)} × {rule.days} {rule.finetype === "per day" ? "day(s)" : "flat charge"} × {rule.courses} {rule.coursetype === "per course" ? "course(s)" : "form"} = Rs. {money(rule.amount)}</Typography>)}
        {courseRows.some((row) => row.feenote) && <Alert severity="warning" sx={{ mb: 1.5 }}>The fee is not set for {courseRows.filter((row) => row.feenote).map((row) => `${row.course || row.coursecode} (${row.coursecode}): ${row.feenote}`).join("; ")}. {locked ? "This form is already submitted, so its fee does not change by itself. Please contact the examination office." : "Please contact the examination office before you submit."}</Alert>}
        {courseRows.length ? (
          <Box sx={{ height: 420 }}>
            <DataGrid rows={courseRows} columns={columns} slots={{ toolbar: GridToolbar }} pageSizeOptions={[25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} disableRowSelectionOnClick />
          </Box>
        ) : <Alert severity="info">No {examtype.toLowerCase()} course was found for you in this exam.</Alert>}
      </CardContent>
    </Card>
  );
});

const LedgerCard = memo(function LedgerCard({ rows, showSemester }) {
  const columns = useMemo(() => [
    { field: "feegroup", headerName: "Fee group", width: 150 },
    { field: "feeitem", headerName: "Fee item", flex: 1, minWidth: 200 },
    ...(showSemester ? [{ field: "semester", headerName: "Semester", width: 110 }] : []),
    { field: "classdate", headerName: "Date", width: 120, valueGetter: (params) => helpers.formatDate(params.row.classdate) },
    { field: "amount", headerName: "Amount", width: 110, type: "number" },
    { field: "paid", headerName: "Paid", width: 110, type: "number" },
    { field: "concession", headerName: "Concession", width: 120, type: "number" },
    { field: "balance", headerName: "Balance", width: 110, type: "number" },
    { field: "paiddate", headerName: "Paid date", width: 120, valueGetter: (params) => helpers.formatDate(params.row.paiddate) },
    { field: "status", headerName: "Status", width: 120 }
  ], [showSemester]);
  return (
    <Card sx={cardSx}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>Exam fee ledger</Typography>
        {rows.length ? (
          <Box sx={{ height: 300 }}>
            <DataGrid rows={rows} columns={columns} slots={{ toolbar: GridToolbar }} pageSizeOptions={[10, 25, 50]} initialState={{ pagination: { paginationModel: { pageSize: 10 } } }} disableRowSelectionOnClick />
          </Box>
        ) : <Typography color="text.secondary">No exam fee is due for the selected courses.</Typography>}
      </CardContent>
    </Card>
  );
});

// `matched` is Programwise form 2b: the form is chosen by the exam and exam code, not by program and exam type.
const authHeaders = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
// `version` "2c" is Programwise form 2c: like 2b, but the remedial fee is the one of the selected exam.
export function Form2bWorkspace({ matched = false, version = "2b" }) {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ academicyear: "2026-27", examtype: "Regular", examcode: "" });
  const [exams, setExams] = useState([]);
  const [studentProfile, setStudentProfile] = useState(null);
  const [loadingExams, setLoadingExams] = useState(true);
  const [context, setContext] = useState(null);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [data, setData] = useState({});
  const [documents, setDocuments] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [institution, setInstitution] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submission = programwiseForm2aState(context);
  const locked = !!context?.paidSubmissionLocked || !!context?.fillupDeadline?.locked || submission.submitted;

  useEffect(() => {
    let active = true;
    loadProgramwiseForm2Exams()
      .then((result) => { if (active) { setStudentProfile(result.profile); setExams(result.exams); } })
      .catch((err) => { if (active) setError(err.response?.data?.message || "Unable to load exams"); })
      .finally(() => { if (active) setLoadingExams(false); });
    helpers.loadInstitutionDetails().then((details) => { if (active) setInstitution(details); }).catch(() => { if (active) setInstitution({}); });
    return () => { active = false; };
  }, []);

  const clearLoaded = () => { setContext(null); setSelectedCourses([]); setSelectedFormId(""); setData({}); setDocuments([]); };
  const onYear = useCallback((academicyear) => { setFilters((prev) => ({ ...prev, academicyear, examcode: "" })); clearLoaded(); }, []);
  const onType = useCallback((examtype) => { setFilters((prev) => ({ ...prev, examtype, examcode: "" })); clearLoaded(); }, []);
  const onExam = useCallback((examcode) => { setFilters((prev) => ({ ...prev, examcode })); clearLoaded(); }, []);

  const visibleExams = useMemo(() => exams.filter((row) => helpers.rowMatchesStudentProgram(row, studentProfile || context?.student || global1)), [exams, studentProfile, context]);
  const selectedExam = useMemo(() => visibleExams.find((row) => row.examcode === filters.examcode && row.academicyear === filters.academicyear) || {}, [visibleExams, filters]);

  const loadContext = useCallback(async () => {
    try {
      setLoading(true); setError(""); setMessage(""); clearLoaded();
      const res = matched ? await ep1.get(`/api/v2/programwise-form-${version}/context`, { params: { academicyear: filters.academicyear, examcode: filters.examcode, examtype: filters.examtype }, ...authHeaders() }) : await ep1.get("/api/v2/conductexam/student-exam-form-context", {
        params: { colid: global1.colid, regno: global1.regno, academicyear: filters.academicyear, examcode: filters.examcode, examtype: filters.examtype, examFine: "Yes", singleSubmission: "Yes" }
      });
      const next = res.data?.data || null;
      setContext(next);
      if (next?.forms?.length) setSelectedFormId(next.forms[0].formid);
      if (next?.singleSubmission) {
        setSelectedFormId(next.singleSubmission.formid);
        setData(next.singleSubmission.data || {});
        setDocuments(next.singleSubmission.documents || []);
      }
      const state = programwiseForm2aState(next);
      if (state.message) setMessage(state.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load exam form");
    } finally {
      setLoading(false);
    }
  }, [filters, matched, version]);

  const courses = useMemo(() => (context?.singleSubmission?.courses ? context.singleSubmission.courses : filters.examtype === "Supplementary" ? context?.supplementaryCourses || [] : context?.regularCourses || []), [context, filters.examtype]);
  const courseRows = useMemo(() => courses.map((row, index) => ({ ...row, id: helpers.courseKey(row) || `course-${index}` })), [courses]);
  useEffect(() => { setSelectedCourses(courseRows.map((row) => row.id)); }, [courseRows]);
  const selectedCourseRows = useMemo(() => selectedCourses.map((key) => courseRows.find((row) => row.id === key)).filter(Boolean), [selectedCourses, courseRows]);

  const fee = useMemo(() => {
    const raw = selectedCourseRows.reduce((sum, row) => sum + Number(row.fee || 0), 0);
    const cap = Number(context?.maxFee?.maxfees || 0);
    const base = cap > 0 && raw > cap ? cap : raw;
    const fine = calculateExamFine(context?.examFineRules, new Set(selectedCourseRows.map((row) => row.coursecode).filter(Boolean)).size);
    const scholarship = !!context?.examScholarship;
    return { raw, cap, fine: fine.total, applied: fine.applied, scholarship, total: scholarship ? 0 : Math.round((base + fine.total) * 100) / 100 };
  }, [selectedCourseRows, context]);

  const ledgerRows = useMemo(() => {
    const persisted = (context?.examFeeLedger || []).map((row, index) => ({ ...row, id: row._id || `fee-${index}` }));
    if (persisted.length || fee.total <= 0) return persisted;
    return [{ id: "calculated-exam-fee", feegroup: "Exam Fee", feeitem: "Exam Fee", feecategory: "Exam Fee", feetype: filters.examtype, academicyear: filters.academicyear, regulation: context?.student?.regulation, program: context?.student?.program, programcode: context?.student?.programcode, semester: context?.student?.semester, amount: fee.total, paid: 0, concession: 0, balance: fee.total, classdate: new Date().toISOString(), status: "Calculated" }];
  }, [context, fee.total, filters.examtype, filters.academicyear]);

  const onToggle = useCallback((key) => { if (!locked) setSelectedCourses((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key])); }, [locked]);
  const onToggleAll = useCallback(() => {
    if (locked) return;
    setSelectedCourses((prev) => (courseRows.length && courseRows.every((row) => prev.includes(row.id)) ? [] : courseRows.map((row) => row.id)));
  }, [locked, courseRows]);
  const onFieldChange = useCallback((fieldname, value) => { if (!locked) setData((prev) => ({ ...prev, [fieldname]: value })); }, [locked]);
  const onSelectForm = useCallback((formid) => { if (!locked) setSelectedFormId(formid); }, [locked]);

  const uploadDocument = useCallback(async (doc, file) => {
    if (locked || !file) return;
    try {
      setUploadingDoc(doc.documenttype); setError("");
      const formData = new FormData();
      formData.append("document", file);
      formData.append("documenttype", doc.documenttype);
      formData.append("colid", global1.colid);
      const res = await ep1.post("/api/v2/conductexam/examform-upload-document", formData, { headers: { "Content-Type": "multipart/form-data" } });
      const uploaded = res.data?.data;
      setDocuments((prev) => [...prev.filter((item) => item.documenttype !== doc.documenttype), uploaded]);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to upload document");
    } finally {
      setUploadingDoc("");
    }
  }, [locked]);

  const selectedForm = useMemo(() => (context?.forms || []).find((form) => form.formid === selectedFormId), [context, selectedFormId]);
  const requiredDocuments = useMemo(() => [...(selectedForm?.documents || [])].sort((a, b) => Number(a.order || 0) - Number(b.order || 0)), [selectedForm]);
  const printCourses = selectedCourseRows.length ? selectedCourseRows : courseRows;
  const examForPrint = { ...selectedExam, academicyear: filters.academicyear, examcode: filters.examcode, examtype: filters.examtype };
  const printRevised = () => helpers.openStudentExamFormRevisedPrint({ institution, student: context?.student || {}, courses: printCourses, fees: ledgerRows, exam: examForPrint, title: "Student Exam Form" });
  const printCustom = () => helpers.openStudentExamFormPrint({ institution, student: context?.student || {}, courses: printCourses, fees: ledgerRows, exam: examForPrint, title: "Student Exam Form", customTabs: [...(selectedForm?.tabs || [])].sort((a, b) => Number(a.order || 0) - Number(b.order || 0)), customValues: data });

  const submit = async () => {
    if (locked || submitting) return;
    try {
      setSubmitting(true); setError(""); setMessage("");
      const res = await ep1.post(matched ? `/api/v2/programwise-form-${version}/submit` : "/api/v2/conductexam/student-programwise-exam-form-2a-submit", {
        colid: global1.colid,
        regno: global1.regno,
        formid: selectedFormId,
        academicyear: filters.academicyear,
        exam: selectedExam.exam || selectedExam.examname || filters.examcode,
        examcode: filters.examcode,
        examtype: filters.examtype,
        preapproved: "No",
        regulation: context?.student?.regulation,
        semester: context?.student?.semester,
        data,
        documents,
        courses: selectedCourseRows
      }, ...(matched ? [authHeaders()] : []));
      setContext((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        if (Array.isArray(res.data?.examFeeLedger)) next.examFeeLedger = res.data.examFeeLedger;
        if (res.data?.data) next.singleSubmission = res.data.data;
        return next;
      });
      const barred = Array.isArray(res.data?.barred) ? res.data.barred : [];
      const barredNames = barred.map((row) => `${row.course || row.coursecode || "Course"}${row.note ? ` - ${row.note}` : ""}`).join("; ");
      const barredMessage = barred.length ? ` Student is barred for: ${barredNames}. These course(s) were not added to examroll.` : "";
      const scholarshipMessage = res.data?.scholarshipApplied ? " Exam scholarship applied. Exam fee is zero and no ledger row was created." : "";
      setMessage(`Exam form submitted. Ledger rows: ${res.data?.ledgerCreated || 0}, examroll rows: ${res.data?.examRollCreated || 0}.${scholarshipMessage}${barredMessage} Submit is now disabled. Pay fees if an amount remains payable.`);
    } catch (err) {
      const body = err.response?.data || {};
      if (body.singleSubmission || body.singleSubmissionLocked) setContext((prev) => ({ ...prev, singleSubmission: body.singleSubmission || prev?.singleSubmission, singleSubmissionLocked: true }));
      if (body.paidSubmissionLocked) setContext((prev) => (prev ? { ...prev, paidSubmissionLocked: true } : prev));
      if (body.fillupDeadline) setContext((prev) => (prev ? { ...prev, fillupDeadline: body.fillupDeadline } : prev));
      setError(body.errors?.length ? body.errors.join("\n") : body.message || "Unable to submit exam form");
    } finally {
      setSubmitting(false);
    }
  };

  const activeStep = !filters.examcode ? 0 : !context ? 1 : context.paidSubmissionLocked || (submission.submitted && submission.payDisabled) ? 5 : submission.submitted ? 4 : 2;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, mx: "auto" }}>
      <Button component={RouterLink} to="/dashmclassenr1stud" startIcon={<ArrowBack />} variant="text" sx={{ mb: 1 }}>Back</Button>
      <Card sx={{ ...cardSx, mb: 2, color: "common.white", background: "linear-gradient(135deg,#1e3a8a 0%,#2563eb 60%,#0ea5e9 100%)" }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" spacing={2}>
            <Box>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>{matched ? `Programwise form ${version}` : "Programwise form 2a"}</Typography>
              <Typography sx={{ opacity: 0.9 }}>{matched ? "Choose your exam and its own form opens. Submit once, then pay the exam fee." : "Fill and submit your exam form once, then pay the exam fee."}</Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              {global1.name && <Chip label={global1.name} sx={{ bgcolor: "rgba(255,255,255,0.18)", color: "common.white", fontWeight: 700 }} />}
              {global1.regno && <Chip label={`Reg No ${global1.regno}`} sx={{ bgcolor: "rgba(255,255,255,0.18)", color: "common.white" }} />}
              <Chip label={filters.examtype} sx={{ bgcolor: "common.white", color: "primary.dark", fontWeight: 700 }} />
            </Stack>
          </Stack>
          <Stepper activeStep={activeStep} alternativeLabel sx={{ mt: 3, "& .MuiStepLabel-label, & .MuiStepLabel-label.Mui-active, & .MuiStepLabel-label.Mui-completed": { color: "common.white" }, "& .MuiStepIcon-root": { color: "rgba(255,255,255,0.35)" }, "& .MuiStepIcon-root.Mui-active, & .MuiStepIcon-root.Mui-completed": { color: "common.white" }, "& .MuiStepIcon-text": { fill: "#1e3a8a" } }}>
            {STEPS.map((label) => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}
          </Stepper>
        </CardContent>
      </Card>

      <Snackbar open={Boolean(error || message)} autoHideDuration={9000} onClose={() => { setError(""); setMessage(""); }} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert severity={error ? "error" : "success"} sx={{ whiteSpace: "pre-line", alignItems: "center", maxWidth: 760 }} action={<Button color="inherit" size="small" onClick={() => { setError(""); setMessage(""); }}>Close</Button>}>{error || message}</Alert>
      </Snackbar>

      <Stack spacing={2}>
        <ExamChooser
          academicyear={filters.academicyear}
          examtype={filters.examtype}
          examcode={filters.examcode}
          exams={visibleExams}
          loadingExams={loadingExams}
          loadingContext={loading}
          onYear={onYear}
          onType={onType}
          onExam={onExam}
          onLoad={loadContext}
        />

        {loading && (
          <Card sx={cardSx}><CardContent><Stack spacing={1.5} aria-label="Loading exam form"><Skeleton variant="text" width="40%" height={32} /><Skeleton variant="rounded" height={90} /><Skeleton variant="rounded" height={160} /></Stack></CardContent></Card>
        )}

        {!loading && !context && (
          <Paper variant="outlined" sx={{ p: 4, borderRadius: 3, borderStyle: "dashed", textAlign: "center", color: "text.secondary" }}>
            <AssignmentOutlined sx={{ fontSize: 44, mb: 1, color: "primary.light" }} />
            <Typography sx={{ fontWeight: 700 }}>No form loaded yet</Typography>
            <Typography variant="body2">Choose the academic year, exam type and exam, then press Load form.</Typography>
          </Paper>
        )}

        {!loading && context && (
          <>
            {context.fillupDeadline && <Alert severity={context.fillupDeadline.locked ? "warning" : "info"}>{context.fillupDeadline.message || `Last date to fill the exam form: ${context.fillupDeadline.deadline}`}</Alert>}
            <StudentCard student={context.student || {}} onPrintRevised={printRevised} onPrintCustom={printCustom} />
            <FormFieldsCard matched={matched} exam={selectedExam} submitted={submission.submitted} forms={context.forms || []} selectedForm={selectedForm} selectedFormId={selectedFormId} data={data} locked={locked} onSelectForm={onSelectForm} onFieldChange={onFieldChange} />
            <DocumentsCard requiredDocuments={requiredDocuments} documents={documents} uploadingDoc={uploadingDoc} locked={locked} onUpload={uploadDocument} />
            <CoursesCard examtype={filters.examtype} courseRows={courseRows} selectedCourses={selectedCourses} locked={locked} fee={fee} onToggle={onToggle} onToggleAll={onToggleAll} showSemester={version === "2c"} />
            <Card sx={cardSx}>
              <CardContent sx={{ p: { xs: 2, md: 3 } }}>
                <SectionTitle icon={<Save fontSize="small" />} step={5} title="Submit and pay" subtitle="You can submit this form only once. After submitting, pay any exam fee shown." />
                <Divider sx={{ mb: 2 }} />
                <Stack direction={{ xs: "column", sm: "row" }} justifyContent="flex-end" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap" }}>
                  <ProgramwiseForm2aStatus context={context} busy={submitting} onPay={() => navigate("/studentonlinefeepayment2")} />
                  <Button variant="contained" size="large" disabled={submitting || locked || !selectedForm || !selectedCourses.length} startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <Save />} onClick={submit}>Submit exam form</Button>
                </Stack>
              </CardContent>
            </Card>
            <LedgerCard rows={ledgerRows} showSemester={version === "2c"} />
          </>
        )}
      </Stack>
    </Box>
  );
}

export default function StudentProgramwiseExamForm2bPage() {
  return (
    <MenuPageShell title="Programwise form 2a" menuType="student">
      <Form2bWorkspace />
    </MenuPageShell>
  );
}
