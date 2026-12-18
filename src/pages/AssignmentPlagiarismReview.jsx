import React, { memo, useState } from 'react';
import { Alert, Box, Button, Checkbox, Dialog, DialogContent, DialogTitle, FormControlLabel, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { HelpOutline } from '@mui/icons-material';
export const PlagiarismCheckbox = memo(function PlagiarismCheckbox({ checked, onChange, disabled }) {
  const [help, setHelp] = useState(false);
  return <>
    <Stack direction="row" alignItems="center"><FormControlLabel label="Check for plagiarism" control={<Checkbox checked={!!checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />} />
      <Tooltip title="How plagiarism similarity checking works"><IconButton aria-label="How plagiarism similarity checking works" onClick={() => setHelp(true)}><HelpOutline /></IconButton></Tooltip>
    </Stack>
    <Dialog open={help} fullWidth maxWidth="sm" onClose={() => setHelp(false)}><DialogTitle component="div" sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.4 }}>Plagiarism similarity check</DialogTitle><DialogContent><Stack spacing={2}>
      <Typography>Compares readable text with other students' submissions for the same assignment in this institution. Matching sequences of at least 8 words are counted once. Text repeated from the assignment title/instructions is excluded from the denominator. The percentage measures matched words in the inspected text, not the probability of misconduct.</Typography>
      <Typography>Checks comments and readable institution-owned AWS attachments (PDF, DOCX, TXT, Markdown, CSV or HTML). Up to 24,000 characters per submission, 10 MB per file, the first 20 PDF pages and 50 recent comparison submissions are inspected, with a processing time limit. Missing files, scanned images and incomplete coverage are reported. No percentage is invented when there is not enough readable text or no comparable submission.</Typography>
      <Alert severity="warning">This does not search the internet or publications. Citations, quotations and common wording can match. Paraphrasing and translations may be missed. Review the evidence; marks are not reduced automatically.</Alert>
      <Button onClick={() => setHelp(false)}>Close</Button>
    </Stack></DialogContent></Dialog>
  </>;
});
export const PlagiarismReport = memo(function PlagiarismReport({ report, percentage }) {
  const [open, setOpen] = useState(false);
  if (!report?.checked) return <Typography variant="caption">Not checked</Typography>;
  const value = typeof percentage === 'number' && Number.isFinite(percentage) ? percentage : typeof report.percentage === 'number' && Number.isFinite(report.percentage) ? report.percentage : null;
  return <>
    <Button size="small" onClick={() => setOpen(true)}>{value === null ? report.status : value.toFixed(2) + '% similarity' + (report.partial ? ' (partial)' : '')}</Button>
    <Dialog open={open} fullWidth maxWidth="md" onClose={() => setOpen(false)}><DialogTitle component="div" sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.4 }}>Plagiarism similarity report</DialogTitle><DialogContent><Stack spacing={2}>
      <Typography variant="h6">{value === null ? 'No percentage calculated' : value.toFixed(2) + '% text similarity'} - {report.status}</Typography>
      <Alert severity="warning">{report.limitations}</Alert><Typography>{report.summary}</Typography>
      <Typography>{report.scope}<br />Compared {report.comparedReferences || 0} of {report.totalReferences || 0} other submissions; unreadable: {report.unreadableReferences || 0}; partially inspected: {report.partialReferences || 0}.</Typography>
      <Typography>{report.inspectedCharacters || 0} characters inspected; {report.eligibleWords || 0} non-prompt words; {report.matchedWords || 0} matched words; {report.excludedPromptWords || 0} prompt words excluded.<br />{report.attachmentStatus}{report.truncated ? ' - Truncated content' : ''}</Typography>
      {report.partial && <Alert severity="info">Partial coverage only. Unchecked content and sources may contain additional matches.</Alert>}
      {(report.sources || []).map(source => <Box key={source.submissionid} sx={{ borderLeft: '3px solid #167e73', pl: 2 }}>
        <Typography fontWeight={600} sx={{ overflowWrap: 'anywhere' }}>Submission {source.submissionid} - {source.percentage}% similarity</Typography>
        {(source.excerpts || []).map((quote, i) => <Typography component="blockquote" key={i} sx={{ m: 0, my: 1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{quote}</Typography>)}
      </Box>)}
      <Typography variant="caption">{report.method} | {report.checkedat ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(report.checkedat)) : ''} | {report.checkedby}</Typography>
      <Button onClick={() => setOpen(false)}>Close</Button>
    </Stack></DialogContent></Dialog>
  </>;
});
