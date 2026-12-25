import React, { useRef, useState } from 'react';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DownloadOutlined, UploadFileOutlined } from '@mui/icons-material';
import { Cancel, colors, errorText, ghostSx, Modal, readWorkbook, safeName, saveWorkbook, solidSx } from './AyurvedaExamUi';

// Question paper by Excel, for all Submit paper pages. One row per question; the first sheet is read, the Sample sheet only shows how to fill it.
export const paperHead = ['Question no', 'Question', 'Option A', 'Option B', 'Option C', 'Option D', 'Right answer'];
export function paperTemplate(paper) {
  const mcq = paper.questions.find(q => q.options.length), written = paper.questions.find(q => !q.options.length), or = paper.questions.find(q => / OR$/.test(q.no));
  return [
    { name: 'Questions', rows: [paperHead, ...paper.questions.map(q => [q.no, q.text, ...[0, 1, 2, 3].map(i => q.options[i] || ''), q.answer || ''])], widths: [12, 70, 26, 26, 26, 26, 13] },
    { name: 'Sample', rows: [paperHead, ...(mcq ? [[mcq.no, 'Which vitamin is produced in the skin by sunlight?', 'Vitamin A', 'Vitamin B12', 'Vitamin D', 'Vitamin K', 'C']] : []), ...(written ? [[written.no, '1. Define anaemia. (2)\n2. Explain its causes and management. (3)', '', '', '', '', '']] : []), ...(or ? [[or.no, 'Write the other question of the OR pair here.', '', '', '', '', '']] : [])], widths: [12, 70, 26, 26, 26, 26, 13] },
    { name: 'Instructions', rows: [['Fill the Questions sheet. Do not change the question numbers or the column headings.'], ['Rows with an empty question are left as they are.'], ['Multiple choice questions need four options. Right answer is A, B, C or D.'], ['Write equations between $ signs. Add drawings and images on the screen.']], widths: [95] }
  ];
}
export function parsePaper(rows, questions) {
  const plain = v => String(v ?? '').trim(), head = (rows[0] || []).map(h => plain(h).toLowerCase()), at = paperHead.map(h => head.indexOf(h.toLowerCase())), missing = paperHead.filter((_, i) => at[i] < 0);
  if (missing.length) return { list: [], errors: [`Missing column: ${missing.join(', ')}. Download the template and fill that.`] };
  const by = new Map(questions.map(q => [q.no.toUpperCase(), q])), seen = new Set(), list = [], errors = [];
  rows.slice(1).forEach((r, i) => {
    const [no, text, a, b, c, d, answer] = at.map(k => plain(r[k])), key = no.toUpperCase().replace(/^Q\.?\s*/, '').replace(/\s+/g, ' '), q = by.get(key), say = m => errors.push(`Row ${i + 2}${no ? ` (${no})` : ''}: ${m}`);
    if (!text && ![a, b, c, d, answer].some(Boolean)) return;
    if (!q) return say('this question number is not in the paper');
    if (seen.has(key)) return say('this question number is listed twice');
    seen.add(key);
    const options = [a, b, c, d], right = answer.toUpperCase();
    if (!text && !q.images.length) return say('the question is empty');
    if (text.length > 5000) return say('keep the question within 5000 characters');
    if (!q.options.length) { if (options.some(Boolean) || right) return say('this is a written question, so leave the options and right answer empty'); list.push({ ...q, text }); return undefined; }
    if (options.some(o => !o)) return say('fill all four options');
    if (options.some(o => o.length > 500)) return say('keep each option within 500 characters');
    if (new Set(options.map(o => o.toLowerCase())).size < 4) return say('two options are the same');
    if (right && !/^[A-D]$/.test(right)) return say('right answer must be A, B, C or D');
    list.push({ ...q, text, options, answer: right }); return undefined;
  });
  return { list, errors };
}
export function PaperUploadDialog({ paper, onClose, onApply }) {
  const file = useRef(null), [found, setFound] = useState(null);
  const read = async f => { try { setFound(parsePaper(await readWorkbook(f), paper.questions)); } catch (err) { setFound({ list: [], errors: [`Could not read the file: ${errorText(err)}`] }); } };
  return <Modal title="Questions by Excel" subtitle={`${paper.coursecode} ${paper.type}`} onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={!found?.list.length} onClick={() => onApply(found.list)}>{found?.list.length ? `Fill ${found.list.length} question(s)` : 'Fill questions'}</Button></>}>
    <Typography sx={{ mb: 2 }}>The template already has every question number of this paper, what you have written so far, and a Sample sheet.</Typography>
    <Stack direction="row" gap={1.25} flexWrap="wrap"><Button sx={ghostSx} startIcon={<DownloadOutlined />} onClick={() => saveWorkbook(paperTemplate(paper), `${safeName(paper.coursecode)}_question_paper.xlsx`)}>Excel template</Button><Button sx={ghostSx} startIcon={<UploadFileOutlined />} onClick={() => file.current.click()}>Upload Excel</Button></Stack>
    <input ref={file} hidden type="file" accept=".xlsx,.xls,.csv" data-testid="paper-upload" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) read(f); }} />
    {found && <><Alert severity={found.list.length ? 'success' : 'warning'} sx={{ mt: 2, borderRadius: '12px' }}>{found.list.length ? `${found.list.length} question(s) are ready. They replace the text already on the screen for those numbers.` : 'No question can be used from this file.'}</Alert>
      {found.errors.length > 0 && <Box sx={{ mt: 1.5, maxHeight: 220, overflow: 'auto', p: 1.5, borderRadius: '12px', bgcolor: alpha(colors.red, 0.05) }}>{found.errors.map(e => <Typography key={e} sx={{ fontSize: 13, color: colors.red }}>• {e}</Typography>)}</Box>}</>}
  </Modal>;
}
