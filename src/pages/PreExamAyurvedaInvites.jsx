import React, { memo, useMemo, useState } from 'react';
import { Alert, Box, Button, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, TableSortLabel, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { BlockOutlined, DeleteOutline, DescriptionOutlined, EditOutlined, FileDownloadOutlined, GridOnOutlined, HistoryOutlined, PersonAddAlt1Outlined, PictureAsPdfOutlined, PrintOutlined, SearchOff, SendOutlined, TableRowsOutlined, ViewModuleOutlined, WhatsApp } from '@mui/icons-material';
import { esc, printHtml, wrap } from './AyurvedaExamPrint';
import { card, colors, Empty, fmtDate, ghostSx, inputSx, Pill, safeName, saveWorkbook, theme } from './AyurvedaExamUi';
import { measurer, scriptText } from './PreExamAyurvedaHallTicket';
import { fmtTime, whatsappGreen } from './PreExamAyurvedaMessages';
import { gridSx } from './PreExamAyurvedaUi';

// The examiner list of Invite practical examiner and Invite theory examiner: cards or grid, search, status filter and export.
export const statusColor = s => ({ Approved: colors.green, Accepted: colors.green, Submitted: colors.blue, 'Sent for approval': colors.amber, Rejected: colors.red }[s] || colors.slate);
export const Person = ({ i }) => <Box sx={{ minWidth: 0 }}><Typography noWrap sx={{ fontWeight: 800 }}>{i.name}</Typography><Typography noWrap variant="caption" color="text.secondary" component="div">{i.email}</Typography></Box>;
const remarksOf = i => [i.reason, i.notifyError && `Email not sent: ${i.notifyError}`].filter(Boolean).join('. ');

// ---------- Export ----------
// pdf: column width in mm on A4 landscape; columns without it are only in Excel and CSV.
export const inviteColumns = [
  { label: 'Sr no', value: (i, n) => n + 1, xl: 7, pdf: 11 }, { label: 'Examiner', value: i => i.name, xl: 26, pdf: 38 }, { label: 'Email', value: i => i.email, xl: 32, pdf: 48 },
  { label: 'Course', value: i => i.course, xl: 32, pdf: 45 }, { label: 'Course code', value: i => i.coursecode, xl: 14, pdf: 22 }, { label: 'Course type', value: i => i.coursetype || 'Theory', xl: 12 },
  { label: 'Type', value: i => i.type, xl: 11, pdf: 17 }, { label: 'From date', value: i => fmtDate(i.fromdate), xl: 14, pdf: 22 }, { label: 'To date', value: i => fmtDate(i.todate), xl: 14, pdf: 22 }, { label: 'Status', value: i => i.status, xl: 18, pdf: 22 },
  { label: 'Remarks', value: remarksOf, xl: 36, pdf: 30 }, { label: 'Notification', value: i => (i.notify ? 'Yes' : 'No'), xl: 12 }, { label: 'Emailed on', value: i => fmtTime(i.notifiedAt), xl: 22 }, { label: 'WhatsApp on', value: i => fmtTime(i.whatsappAt), xl: 22 }, { label: 'Decided by', value: i => i.decidedBy || '', xl: 28 }
];
const table = (list, columns) => [columns.map(c => c.label), ...list.map((i, n) => columns.map(c => c.value(i, n) ?? ''))];
const printed = inviteColumns.filter(c => c.pdf);
const subOf = exam => `${exam.examname} (${exam.examcode}) | ${exam.academicyear} | ${exam.programcode} semester ${exam.semester}`;
// A cell starting with = + - or @ would run as a formula when the CSV is opened in Excel, so it is marked as text.
export const inviteCsv = list => table(list, inviteColumns).map(r => r.map(v => { let t = String(v); if (/^[=+\-@\t]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; }).join(',')).join('\r\n');
export function inviteHtml({ list, exam, title }) {
  const [head, ...rows] = table(list, printed);
  return wrap(title, `<style>@page{size:A4 landscape;margin:12mm}body{font-family:Arial,Helvetica,sans-serif}.grid td{text-align:left;font-size:11px;word-break:break-word}thead{display:table-header-group}tr{break-inside:avoid}</style><div class="page"><div class="uni"><div class="sub">${esc(subOf(exam))}</div><div class="doc">${esc(title)}</div></div><table class="grid"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table><div class="note">${list.length} examiner(s)</div></div>`);
}
export async function invitePdf({ list, exam, title }) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]), pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true }), [head, ...body] = table(list, printed);
  // The PDF font only has Latin letters; names in other scripts are drawn by the browser as a picture.
  const other = v => /[^\x20-\xff\n]/.test(v), line = (v, y, size, bold) => { if (other(v)) scriptText(pdf, { v, x: 10, y, size, bold, align: 'left', color: '#0f172a' }); else pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor('#0f172a').text(v, 10, y); };
  line(title, 13, 14, true); line(subOf(exam), 19, 9);
  autoTable(pdf, {
    head: [head], body: body.map(r => r.map(String)), startY: 23, margin: { left: 10, right: 10, top: 12, bottom: 13 }, theme: 'grid', styles: { fontSize: 8, cellPadding: 1.8, overflow: 'linebreak', textColor: '#1e293b', lineColor: '#cbd5e1' }, headStyles: { fillColor: '#1f6f5f', textColor: '#ffffff' }, alternateRowStyles: { fillColor: '#f8fafc' }, rowPageBreak: 'avoid',
    columnStyles: Object.fromEntries(printed.map((c, n) => [n, { cellWidth: c.pdf }])),
    didParseCell: d => { if (d.section === 'body' && other(String(d.cell.raw))) d.cell.text = ['']; },
    didDrawCell: d => { const v = String(d.cell.raw ?? ''); if (d.section === 'body' && other(v)) scriptText(pdf, { v, x: d.cell.x + 1.8, y: d.cell.y + 4.6, size: Math.min(8, (8 * (d.cell.width - 3.6)) / Math.max(1, measurer(pdf)('x'.repeat([...v].length), 8))), align: 'left', color: '#1e293b' }); },
    didDrawPage: d => { pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor('#64748b').text(`Page ${d.pageNumber}`, 287, 203, { align: 'right' }); }
  });
  return pdf;
}
export async function exportInvites(kind, { list, exam, title }) {
  const file = `${safeName(exam.examcode || exam.examname)}_${safeName(title)}`;
  if (kind === 'excel') saveWorkbook([{ name: 'Examiners', rows: table(list, inviteColumns), widths: inviteColumns.map(c => c.xl) }], `${file}.xlsx`);
  else if (kind === 'pdf') (await invitePdf({ list, exam, title })).save(`${file}.pdf`);
  else if (kind === 'print') printHtml(inviteHtml({ list, exam, title }));
  else { const url = URL.createObjectURL(new Blob(['\ufeff', inviteCsv(list)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a'); a.href = url; a.download = `${file}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000); }
}
const formats = [['excel', 'Excel', GridOnOutlined, colors.green], ['pdf', 'PDF', PictureAsPdfOutlined, colors.red], ['csv', 'CSV', DescriptionOutlined, colors.blue], ['print', 'Print', PrintOutlined, colors.slate]];

// ---------- Cards and grid ----------
const tip = (title, label, icon, onClick, sx) => <Tooltip title={title}><IconButton size="small" aria-label={label} onClick={onClick} sx={sx}>{icon}</IconButton></Tooltip>;
function Actions({ i, busy, onAct, onEmail, compact }) {
  const who = `${i.name} ${i.coursecode}`, small = { fontSize: 'small' }, act = kind => () => onAct({ kind, initial: i }), approved = i.status === 'Approved', cancelled = i.status === 'Cancelled', mail = i.notifiedAt ? 'Send again' : 'Send email';
  return <>
    {approved && (compact ? <Tooltip title={i.notifiedAt ? 'Send the email again' : 'Send email'}><span><IconButton size="small" aria-label={`Email ${who}`} disabled={busy === i._id} onClick={() => onEmail(i)} sx={{ color: theme.main }}><SendOutlined {...small} /></IconButton></span></Tooltip> : <Button size="small" sx={ghostSx} startIcon={<SendOutlined />} disabled={busy === i._id} onClick={() => onEmail(i)}>{busy === i._id ? 'Sending…' : mail}</Button>)}
    {(approved || cancelled) && (compact ? tip('WhatsApp', `WhatsApp ${who}`, <WhatsApp {...small} />, act('whatsapp'), { color: whatsappGreen }) : <Button size="small" sx={{ ...ghostSx, color: whatsappGreen, borderColor: alpha(whatsappGreen, 0.4) }} startIcon={<WhatsApp />} aria-label={`WhatsApp ${who}`} onClick={act('whatsapp')}>WhatsApp</Button>)}
    {cancelled && (compact ? tip('Invite again', `Invite again ${who}`, <PersonAddAlt1Outlined {...small} />, act('edit'), { color: theme.main }) : <Button size="small" sx={ghostSx} startIcon={<PersonAddAlt1Outlined />} onClick={act('edit')}>Invite again</Button>)}
    {!compact && <Box sx={{ flex: 1 }} />}
    {tip('Message log', `Message log ${who}`, <HistoryOutlined {...small} />, act('log'))}
    {!cancelled && tip(approved ? 'Change the to date' : 'Edit', `Edit ${who}`, <EditOutlined {...small} />, act('edit'))}
    {['Sent for approval', 'Approved'].includes(i.status) && tip('Cancel invite', `Cancel ${who}`, <BlockOutlined {...small} />, act('cancel'), { color: colors.red })}
    {tip('Delete', `Delete ${who}`, <DeleteOutline {...small} />, act('delete'))}
  </>;
}
const sentLine = i => [i.notifiedAt ? `Emailed ${fmtTime(i.notifiedAt)}` : i.status === 'Cancelled' ? '' : i.notify ? 'Email on approval' : 'No email', i.whatsappAt && `WhatsApp ${fmtTime(i.whatsappAt)}`, i.status === 'Cancelled' && `Cancelled by ${i.cancelledBy || '—'}`].filter(Boolean).join(' · ');
function Cards({ list, ...rest }) {
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(3, 1fr)' }, gap: 2 }}>{list.map(i => <Box key={i._id} sx={{ ...card(statusColor(i.status)), p: 2.25, display: 'flex', flexDirection: 'column' }}>
    <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1.25 }}><Pill label={i.status} color={statusColor(i.status)} /><Pill label={i.type} color={colors.violet} />{i.coursetype === 'Practical' && <Pill label="Practical" color={colors.pink} />}</Stack>
    <Person i={i} /><Typography sx={{ mt: 1.25, fontWeight: 600 }}>{i.course}</Typography><Typography variant="body2" color="text.secondary">{i.coursecode} · {fmtDate(i.fromdate)} – {fmtDate(i.todate)}</Typography>
    {i.reason && <Alert severity={i.status === 'Cancelled' ? 'info' : 'error'} sx={{ mt: 1.25, borderRadius: '10px' }}>{i.reason}</Alert>}{i.notifyError && <Alert severity="warning" sx={{ mt: 1.25, borderRadius: '10px' }}>Email not sent: {i.notifyError}</Alert>}
    <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1.25 }}>{sentLine(i)}</Typography>
    <Stack direction="row" alignItems="center" flexWrap="wrap" gap={0.75} sx={{ mt: 'auto', pt: 1.25 }}><Actions i={i} {...rest} /></Stack>
  </Box>)}</Box>;
}
const heads = [['name', 'Examiner'], ['course', 'Course'], ['type', 'Type'], ['fromdate', 'From'], ['todate', 'To'], ['status', 'Status'], ['notifiedAt', 'Messages']];
export const sortInvites = (list, { by, dir }) => (by ? [...list].sort((a, b) => dir * String(a[by] || '').localeCompare(String(b[by] || ''), undefined, { numeric: true, sensitivity: 'base' })) : list);
function Grid({ list, sort, onSort, ...rest }) {
  return <Box sx={{ ...gridSx, '& table td': { ...gridSx['& table td'], verticalAlign: 'middle' } }}><table><thead><tr><th>Sr</th>{heads.map(([k, label]) => <th key={k} aria-sort={sort.by === k ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}><TableSortLabel active={sort.by === k} direction={sort.by === k && sort.dir < 0 ? 'desc' : 'asc'} onClick={() => onSort(k)}>{label}</TableSortLabel></th>)}<th>Actions</th></tr></thead>
    <tbody>{list.map((i, n) => <tr key={i._id}><td>{n + 1}</td><td><Person i={i} /></td><td style={{ minWidth: 170 }}><Typography sx={{ fontWeight: 600, fontSize: 14 }}>{i.course}</Typography><Stack direction="row" gap={0.5} justifyContent="center" sx={{ mt: 0.25 }}><Pill label={i.coursecode} color={colors.blue} />{i.coursetype === 'Practical' && <Pill label="Practical" color={colors.pink} />}</Stack></td>
      <td><Pill label={i.type} color={colors.violet} /></td><td style={{ whiteSpace: 'nowrap' }}>{fmtDate(i.fromdate)}</td><td style={{ whiteSpace: 'nowrap' }}>{fmtDate(i.todate)}</td>
      <td><Tooltip title={remarksOf(i)}><span><Pill label={i.status} color={statusColor(i.status)} /></span></Tooltip>{remarksOf(i) && <Typography variant="caption" color="text.secondary" component="div" sx={{ maxWidth: 200, mx: 'auto', mt: 0.25 }}>{remarksOf(i)}</Typography>}</td>
      <td style={{ fontSize: 12 }}>{sentLine(i)}</td><td><Stack direction="row" justifyContent="center"><Actions i={i} compact {...rest} /></Stack></td></tr>)}</tbody></table></Box>;
}
const VIEW = 'preexam-invite-view', savedView = () => { try { return localStorage.getItem(VIEW) === 'grid' ? 'grid' : 'cards'; } catch { return 'cards'; } };
const statuses = ['Draft', 'Sent for approval', 'Approved', 'Rejected', 'Cancelled'];
export const InviteList = memo(function InviteList({ list, exam, title, busy, onAct, onEmail, onError }) {
  const [view, setView] = useState(savedView), [q, setQ] = useState(''), [status, setStatus] = useState('All'), [sort, setSort] = useState({ by: '', dir: 1 }), [menu, setMenu] = useState(null), [working, setWorking] = useState(false);
  const shown = useMemo(() => { const t = q.trim().toLowerCase(); return sortInvites(list.filter(i => (status === 'All' || i.status === status) && (!t || `${i.name} ${i.email} ${i.course} ${i.coursecode} ${i.type}`.toLowerCase().includes(t))), sort); }, [list, q, status, sort]);
  const choose = (_, v) => { if (!v) return; setView(v); try { localStorage.setItem(VIEW, v); } catch { /* the choice is only not remembered */ } };
  const run = async kind => { setMenu(null); setWorking(true); try { await exportInvites(kind, { list: shown, exam, title }); } catch (err) { onError(`The export did not work: ${err.message}`); } finally { setWorking(false); } };
  const onSort = by => setSort(s => ({ by, dir: s.by === by ? -s.dir : 1 })), rest = { busy, onAct, onEmail };
  return <>
    <Stack direction={{ xs: 'column', md: 'row' }} gap={1.25} alignItems={{ md: 'center' }} flexWrap="wrap" sx={{ mb: 2 }}>
      <TextField size="small" placeholder="Search examiner or course" value={q} onChange={e => setQ(e.target.value)} inputProps={{ 'aria-label': 'Search examiners' }} sx={{ ...inputSx, width: { md: 260 } }} />
      <TextField select size="small" label="Status" value={status} onChange={e => setStatus(e.target.value)} sx={{ ...inputSx, width: { md: 180 } }}>{['All', ...statuses].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField>
      <Typography variant="body2" color="text.secondary">{shown.length} of {list.length}</Typography><Box sx={{ flex: 1 }} />
      <ToggleButtonGroup exclusive size="small" value={view} onChange={choose} aria-label="View" sx={{ '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 700, px: 1.5, gap: 0.75, '&.Mui-selected': { bgcolor: theme.main, color: '#fff', '&:hover': { bgcolor: theme.dark } } } }}><ToggleButton value="cards"><ViewModuleOutlined fontSize="small" />Cards</ToggleButton><ToggleButton value="grid"><TableRowsOutlined fontSize="small" />Grid</ToggleButton></ToggleButtonGroup>
      <Button sx={ghostSx} startIcon={<FileDownloadOutlined />} disabled={!shown.length || working} aria-haspopup="menu" onClick={e => setMenu(e.currentTarget)}>{working ? 'Exporting…' : 'Export'}</Button>
      <Button sx={ghostSx} startIcon={<HistoryOutlined />} onClick={() => onAct({ kind: 'log' })}>Message log</Button>
    </Stack>
    <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>{formats.map(([kind, label, Icon, color]) => <MenuItem key={kind} onClick={() => run(kind)}><ListItemIcon><Icon fontSize="small" sx={{ color }} /></ListItemIcon><ListItemText>{label}</ListItemText></MenuItem>)}</Menu>
    {!shown.length ? <Empty icon={SearchOff} title="Nothing matches" text="Change the search or the status." /> : view === 'grid' ? <Grid list={shown} sort={sort} onSort={onSort} {...rest} /> : <Cards list={shown} {...rest} />}
  </>;
});
