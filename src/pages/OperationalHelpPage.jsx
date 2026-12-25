import React, { memo, useMemo, useRef, useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, Link, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import { Link as RouterLink } from 'react-router-dom';
import MenuPageShell from './MenuPageShell';
import feeAccounting from '../help/feeAccounting.json';
import electives from '../help/electives.json';
import purchaseNew from '../help/purchaseNew.json';
import pharmacyMarks from '../help/pharmacyMarks.json';
import crm2 from '../help/crm2.json';
import onboarding from '../help/onboarding.json';
import academicCoordinator from '../help/academicCoordinator.json';
import facultyDashboard from '../help/facultyDashboard.json';
import booking from '../help/booking.json';
import transport from '../help/transport.json';

const documents = { feeAccounting, electives, purchaseNew, pharmacyMarks, crm2, onboarding, academicCoordinator, facultyDashboard, booking, transport };
const Section = memo(function Section({ section }) {
  const [figure, setFigure] = useState(null);
  return <Box component="section" id={section.id} sx={{ py: 2, borderBottom: '1px solid', borderColor: 'divider', scrollMarginTop: 90 }}>
    <Typography variant="h6" sx={{ mb: 1.5 }}>{section.title}</Typography>
    {section.blocks.map((block, i) => {
      if (block.type === 'image') return <Box component="figure" key={i} sx={{ my: 3, mx: 0 }}><Box component="img" src={block.src} alt={block.alt} loading="lazy" sx={{ display: 'block', width: '100%', height: 'auto', border: '1px solid #ddd' }} /><Typography component="figcaption" variant="caption" sx={{ display: 'block', mt: 1 }}>{block.caption}</Typography><Button size="small" onClick={() => setFigure(block)}>Enlarge image</Button></Box>;
      if (block.type === 'steps') return <Box component="ol" key={i} sx={{ pl: 3, '& li': { mb: 1.25, lineHeight: 1.65 } }}>{block.items.map((step, n) => <Typography component="li" key={n}>{step}</Typography>)}</Box>;
      if (block.type === 'table') return <TableContainer key={i} sx={{ my: 2 }}><Table size="small" sx={{ '& td, & th': { border: '1px solid #d9dfe5', verticalAlign: 'top', overflowWrap: 'anywhere' }, '& th': { bgcolor: '#edf2f6', fontWeight: 700 } }}><TableHead><TableRow>{block.rows[0].map((cell, j) => <TableCell key={j}>{cell}</TableCell>)}</TableRow></TableHead><TableBody>{block.rows.slice(1).map((row, r) => <TableRow key={r}>{row.map((cell, c) => <TableCell key={c}>{cell}</TableCell>)}</TableRow>)}</TableBody></Table></TableContainer>;
      if (block.type === 'link') return <Box key={i} sx={{ my: 1 }}><Link component={RouterLink} to={block.path}>{block.text}</Link></Box>;
      if (block.type === 'heading') return <Typography key={i} variant="subtitle1" sx={{ fontWeight: 700, mt: 2, mb: 1 }}>{block.text}</Typography>;
      return <Typography key={i} component="p" sx={{ mb: 1.25, lineHeight: 1.65, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{block.text}</Typography>;
    })}
    <Dialog open={!!figure} onClose={() => setFigure(null)} fullWidth maxWidth="xl"><DialogTitle sx={{ fontSize: '20px !important' }}>{figure?.caption}</DialogTitle><DialogContent>{figure && <Box component="img" src={figure.src} alt={figure.alt} sx={{ width: '100%', height: 'auto' }} />}</DialogContent><DialogActions><Button onClick={() => setFigure(null)}>Close</Button></DialogActions></Dialog>
  </Box>;
});
const Chapters = memo(function Chapters({ document, filter }) {
  const sections = useMemo(() => document.sections.filter(section => !filter || JSON.stringify(section).toLowerCase().includes(filter.toLowerCase())), [document, filter]);
  return <>{sections.length ? sections.map(section => <Section key={section.id} section={section} />) : <Typography sx={{ py: 3 }}>No matching sections</Typography>}</>;
});
const Search = memo(function Search({ onSearch }) {
  const [value, setValue] = useState('');
  return <Box component="form" onSubmit={e => { e.preventDefault(); onSearch(value.trim()); }} sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: 1, my: 2, '& button': { whiteSpace: 'nowrap', flexShrink: 0 } }}><TextField fullWidth size="small" label="Search this guide" value={value} onChange={e => setValue(e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }} /><Button type="submit" startIcon={<SearchIcon />}>Search</Button><Button onClick={() => { setValue(''); onSearch(''); }}>Clear</Button></Box>;
});
export default function OperationalHelpPage({ mode }) {
  const document = documents[mode], [filter, setFilter] = useState(''), content = useRef(null);
  const print = () => {
    const frame = window.document.createElement('iframe');
    frame.style.cssText = 'position:fixed;left:-10000px;width:1000px;height:800px';
    window.document.body.appendChild(frame);
    const target = frame.contentDocument, style = target.createElement('style');
    style.textContent = '@page{size:A4;margin:15mm}body{font:11pt Arial,sans-serif;color:#17232c}h1{font-size:20pt}h2,h3,h4,h5,h6{break-after:avoid;font-size:14pt}table{border-collapse:collapse;width:100%;font-size:10pt;table-layout:fixed}td,th{border:1px solid #ccc;padding:6px;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}p{line-height:1.5}a{color:#145a81}section{margin-bottom:16px}button{display:none}img{max-width:100%;height:auto}figure{break-inside:avoid}';
    target.head.appendChild(style);
    const heading = target.createElement('h1'); heading.textContent = document.title; target.body.appendChild(heading);
    const clone = content.current.cloneNode(true);
    clone.querySelectorAll('a[href^="/"]').forEach(a => a.href = `${window.location.origin}${a.getAttribute('href')}`);
    target.body.appendChild(clone);
    Promise.all(Array.from(target.images).map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = resolve; img.onerror = resolve; setTimeout(resolve, 5000); }))).then(() => { frame.contentWindow.focus(); frame.contentWindow.print(); });
    setTimeout(() => frame.remove(), 60000);
  };
  return <MenuPageShell title={document.title}><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1150, minWidth: 0, overflowWrap: 'anywhere' }}>
    <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap"><Typography variant="h5" sx={{ flex: 1, minWidth: 180, whiteSpace: 'normal' }}>{document.title}</Typography>{document.download && <Button startIcon={<DownloadIcon />} component="a" href={document.download} download>Word guide</Button>}<Button startIcon={<PrintIcon />} onClick={print}>Print</Button></Stack>
    <Typography color="text.secondary" sx={{ mt: 1 }}>{document.description}</Typography>
    <Search onSearch={setFilter} />
    <Box component="nav" aria-label="Guide contents" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>{document.sections.map(section => <Link key={section.id} href={`#${section.id}`} onClick={() => setFilter('')}>{section.title}</Link>)}</Box>
    <Box ref={content}><Chapters document={document} filter={filter} /></Box>
  </Box></MenuPageShell>;
}
