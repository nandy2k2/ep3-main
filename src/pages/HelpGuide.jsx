import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, ButtonBase, Chip, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AccountTreeOutlined, ArrowBack, ArrowForward, CheckCircle, CheckCircleOutline, DownloadOutlined, ExpandMore, HelpOutline, LaunchOutlined, LightbulbOutlined, ListAltOutlined, PrintOutlined, Search as SearchIcon, TableChartOutlined, WidgetsOutlined } from '@mui/icons-material';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import HelpFlowChart from './HelpFlowChart';
import { buildGuide, splitStep, stepCount } from '../help/guideModel';

// The one design of every help guide: a home with the main flowchart and topic cards, then a page for each topic.
const NONE = [], COLOURS = ['#2563eb', '#7c3aed', '#0891b2', '#059669', '#d97706', '#db2777'], INK = '#0f172a', MUTED = '#526077';
const card = { borderRadius: '18px', border: '1px solid #e6eaf2', bgcolor: '#fff', boxShadow: '0 6px 18px rgba(15,23,42,.05)' };
const Heading = ({ size = 18, children, sx, ...rest }) => <Typography component="div" {...rest} sx={{ fontSize: `${size}px !important`, fontWeight: 800, color: INK, lineHeight: 1.3, overflowWrap: 'anywhere', ...sx }}>{children}</Typography>;
const Text = ({ children, sx }) => <Typography component="div" sx={{ fontSize: '14.5px !important', lineHeight: 1.65, color: '#334155', overflowWrap: 'anywhere', ...sx }}>{children}</Typography>;
const Panel = ({ icon: Icon, title, colour = '#2563eb', action, children, sx }) => <Box component="section" aria-label={title} sx={{ ...card, p: { xs: 2, md: 2.75 }, minWidth: 0, ...sx }}>
  <Stack direction="row" alignItems="center" gap={1.25} flexWrap="wrap" sx={{ mb: 2 }}><Box aria-hidden sx={{ width: 36, height: 36, borderRadius: '11px', display: 'grid', placeItems: 'center', color: colour, bgcolor: alpha(colour, 0.1) }}><Icon fontSize="small" /></Box><Heading role="heading" aria-level={3} sx={{ flex: 1, minWidth: 120 }}>{title}</Heading>{action}</Stack>{children}</Box>;

const isNumber = v => /^-?[\d,.]+%?$/.test(v);
const Grid2 = ({ rows, colour = '#4f46e5' }) => <TableContainer sx={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}><Table size="small" sx={{ '& td.MuiTableCell-root, & th.MuiTableCell-root': { fontSize: '13.5px !important', py: 1, verticalAlign: 'top', overflowWrap: 'anywhere', color: '#1e293b !important', border: '0 !important', borderBottom: '1px solid #e8edf5 !important', textAlign: 'left !important' }, '& .MuiTableCell-alignRight.MuiTableCell-root': { textAlign: 'right !important' }, '& tbody tr:nth-of-type(even)': { bgcolor: '#f8fafc' }, '& tbody tr:last-of-type td': { borderBottom: 0 } }}>
  <TableHead><TableRow>{rows[0].map((c, i) => <TableCell key={i} align={i && rows.slice(1).every(r => !r[i] || r[i] === '-' || isNumber(r[i])) ? 'right' : 'left'} sx={{ fontWeight: 800, color: INK, bgcolor: alpha(colour, 0.09) }}>{c}</TableCell>)}</TableRow></TableHead>
  <TableBody>{rows.slice(1).map((r, n) => <TableRow key={n}>{rows[0].map((_, i) => <TableCell key={i} align={i && rows.slice(1).every(x => !x[i] || x[i] === '-' || isNumber(x[i])) ? 'right' : 'left'} sx={{ fontWeight: i ? 500 : 700 }}>{r[i]}</TableCell>)}</TableRow>)}</TableBody></Table></TableContainer>;
export function saveSample(sample) {
  const book = XLSX.utils.book_new(), sheet = XLSX.utils.aoa_to_sheet(sample.rows);
  sheet['!cols'] = sample.rows[0].map((_, i) => ({ wch: Math.min(45, Math.max(...sample.rows.map(r => String(r[i] || '').length)) + 3) }));
  XLSX.utils.book_append_sheet(book, sheet, 'Sample'); XLSX.writeFile(book, `${sample.title.replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 50)}.xlsx`);
}
const Samples = ({ samples, plain }) => <Panel icon={TableChartOutlined} title="Sample data" colour="#059669"><Text sx={{ mt: -1, mb: 2, color: MUTED }}>Made-up values that show how to fill the screen.</Text>
  <Stack gap={3}>{samples.map(s => <Box key={s.title}><Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 1 }}><Heading size={15} sx={{ flex: 1, minWidth: 160 }}>{s.title}</Heading>{!plain && <Button size="small" startIcon={<DownloadOutlined />} aria-label={`Download ${s.title} in Excel`} onClick={() => saveSample(s)}>Excel</Button>}</Stack><Grid2 rows={s.rows} colour="#059669" />
    {s.result && <Stack direction="row" gap={1} sx={{ mt: 1.25, p: 1.5, borderRadius: '12px', bgcolor: '#ecfdf5', color: '#065f46' }}><CheckCircleOutline fontSize="small" /><Text sx={{ color: '#065f46', fontWeight: 600 }}>{s.result}</Text></Stack>}</Box>)}</Stack></Panel>;

const Step = memo(function Step({ n, text, base, done, onToggle, last, plain }) {
  const { title, points, links } = useMemo(() => splitStep(text, base), [text, base]);
  return <Box component="li" sx={{ display: 'flex', gap: 1.75, position: 'relative', pb: last ? 0 : 2.25, breakInside: 'avoid', ...(!last && { '&::before': { content: '""', position: 'absolute', left: 16, top: 36, bottom: 2, width: '2px', bgcolor: done ? '#86efac' : '#e0e7ff' } }) }}>
    <ButtonBase disabled={plain} aria-pressed={done} aria-label={`Step ${n} done`} onClick={() => onToggle(n)} sx={{ width: 34, height: 34, flexShrink: 0, borderRadius: '50%', fontWeight: 800, fontSize: 14, color: '#fff', background: done ? '#16a34a' : 'linear-gradient(135deg,#2563eb,#7c3aed)', '&:focus-visible': { outline: '3px solid #a5b4fc' } }}>{done ? <CheckCircle fontSize="small" /> : n}</ButtonBase>
    <Box sx={{ flex: 1, minWidth: 0, pt: 0.6, opacity: done ? 0.7 : 1 }}><Typography component="div" sx={{ fontSize: '15px !important', fontWeight: 700, color: INK, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{title}</Typography>
      {points.length === 1 ? <Text sx={{ mt: 0.4 }}>{points[0]}</Text> : points.length > 1 && <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.25, '& li': { mb: 0.4 }, '& li::marker': { color: '#818cf8' } }}>{points.map((p, i) => <li key={i}><Text>{p}</Text></li>)}</Box>}
      {!plain && links.length > 0 && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 0.75 }}>{links.map(to => <Button key={to} size="small" component={RouterLink} to={to} startIcon={<LaunchOutlined />}>Open this screen</Button>)}</Stack>}</Box></Box>;
});
const Steps = ({ items, base, plain }) => {
  const [done, setDone] = useState({}), toggle = useCallback(n => setDone(d => ({ ...d, [n]: !d[n] })), []), count = Object.values(done).filter(Boolean).length;
  return <Box>{!plain && items.length > 2 && <Text sx={{ mb: 1.75, color: MUTED }}>{count ? `${count} of ${items.length} steps done` : 'Click a number to tick off the step.'}</Text>}
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>{items.map((t, i) => <Step key={i} n={i + 1} text={t} base={base} done={!!done[i + 1]} onToggle={toggle} last={i === items.length - 1} plain={plain} />)}</Box></Box>;
};
const Points = ({ items, colour }) => <Box component="ul" sx={{ m: 0, pl: 2.25, '& li': { mb: 0.75 }, '& li::marker': { color: colour } }}>{items.map((t, i) => <li key={i}><Text>{t}</Text></li>)}</Box>;
const Code = ({ title, code }) => <Box><Heading size={14.5} sx={{ mb: 0.75 }}>{title}</Heading><Box component="pre" sx={{ m: 0, p: 2, borderRadius: '12px', overflow: 'auto', bgcolor: '#0f172a', color: '#e2e8f0', fontSize: 12.5, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{code}</Box></Box>;
const Figure = ({ block, onOpen, plain }) => <Box component="figure" sx={{ m: 0 }}><Box component="img" src={block.src} alt={block.alt} loading={plain ? 'eager' : 'lazy'} sx={{ display: 'block', width: '100%', height: 'auto', borderRadius: '12px', border: '1px solid #e2e8f0' }} /><Stack direction="row" alignItems="center" gap={1}><Text sx={{ flex: 1, color: MUTED }}>{block.caption}</Text>{!plain && <Button size="small" onClick={() => onOpen(block)}>Enlarge image</Button>}</Stack></Box>;
const Problems = ({ items, plain }) => <Panel icon={HelpOutline} title="Problems and answers" colour="#dc2626">{items.map(([q, a], i) => plain ? <Box key={i} sx={{ mb: 1.5 }}><Heading size={14.5}>{q}</Heading><Text>{a}</Text></Box> :
  <Accordion key={i} disableGutters elevation={0} TransitionProps={{ unmountOnExit: true }} sx={{ border: '1px solid #e6eaf2', borderRadius: '12px !important', mb: 1, '&::before': { display: 'none' }, '&.Mui-expanded': { bgcolor: '#fef2f2', borderColor: '#fecaca' } }}><AccordionSummary expandIcon={<ExpandMore />}><Heading size={14.5}>{q}</Heading></AccordionSummary><AccordionDetails sx={{ pt: 0 }}><Text>{a || 'Check this, then try again.'}</Text></AccordionDetails></Accordion>)}</Panel>;
const Legend = () => <Stack direction="row" gap={1.75} flexWrap="wrap" sx={{ mt: 2, justifyContent: 'center' }}>{[['Start', '#dcfce7', '#16a34a'], ['Step', '#fff', '#6366f1'], ['Question', '#fef3c7', '#d97706'], ['Finish', '#ede9fe', '#7c3aed']].map(([t, a, b]) => <Stack key={t} direction="row" alignItems="center" gap={0.75}><Box sx={{ width: 14, height: 14, borderRadius: '4px', bgcolor: a, border: `1.5px solid ${b}` }} /><Text sx={{ fontSize: '12.5px !important', color: MUTED }}>{t}</Text></Stack>)}</Stack>;
const Flow = ({ flow, title, label }) => <Panel icon={AccountTreeOutlined} title={label} colour="#7c3aed"><Box tabIndex={0} aria-label="Flowchart area" sx={{ overflowX: 'auto', '& svg': { minWidth: 330 } }}><HelpFlowChart flow={flow} title={title} /></Box><Legend /></Panel>;

const TopicBody = memo(function TopicBody({ topic, plain }) {
  const [figure, setFigure] = useState(null), has = topic.blocks.length > 0;
  return <Stack gap={2.5}>
    <Box sx={{ display: 'grid', gap: 2.5, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: topic.flow && has && !plain ? 'minmax(0,460px) minmax(0,1fr)' : 'minmax(0,1fr)' } }}>
      {topic.flow && <Flow flow={topic.flow} title={topic.title} label="Flowchart" />}
      {has && <Panel icon={ListAltOutlined} title="Step by step"><Stack gap={2.5}>{topic.blocks.map((b, i) => b.type === 'steps' ? <Steps key={i} items={b.items} base={b.base} plain={plain} /> : b.type === 'table' ? <Grid2 key={i} rows={b.rows} /> : b.type === 'image' ? <Figure key={i} block={b} onOpen={setFigure} plain={plain} /> : b.type === 'code' ? <Code key={i} {...b} /> : b.type === 'heading' ? <Heading key={i} size={16}>{b.text}</Heading> :
        <Stack key={i} direction="row" gap={1.25} sx={{ p: 1.5, borderRadius: '12px', bgcolor: '#eff6ff' }}><LightbulbOutlined fontSize="small" sx={{ color: '#2563eb', mt: 0.3 }} /><Text>{b.text}</Text></Stack>)}</Stack></Panel>}
    </Box>
    {topic.samples.length > 0 && <Samples samples={topic.samples} plain={plain} />}
    {topic.checks.length > 0 && <Panel icon={CheckCircleOutline} title="Check before you finish" colour="#d97706"><Points items={topic.checks} colour="#d97706" /></Panel>}
    {topic.problems.length > 0 && <Problems items={topic.problems} plain={plain} />}
    {topic.screens.length > 0 && <Panel icon={WidgetsOutlined} title="What is on the screen" colour="#0891b2"><Points items={topic.screens} colour="#0891b2" /></Panel>}
    {topic.when.length > 0 && <Panel icon={LightbulbOutlined} title="When to use this" colour="#db2777"><Points items={topic.when} colour="#db2777" /></Panel>}
    <Dialog open={!!figure} onClose={() => setFigure(null)} fullWidth maxWidth="xl"><DialogTitle sx={{ fontSize: '18px !important' }}>{figure?.caption}</DialogTitle><DialogContent>{figure && <Box component="img" src={figure.src} alt={figure.alt} sx={{ width: '100%', height: 'auto' }} />}</DialogContent><DialogActions><Button onClick={() => setFigure(null)}>Close</Button></DialogActions></Dialog>
  </Stack>;
});

const Search = memo(function Search({ onSearch }) {
  const [value, setValue] = useState('');
  useEffect(() => { const t = setTimeout(() => onSearch(value.trim().toLowerCase()), 200); return () => clearTimeout(t); }, [value, onSearch]);
  return <TextField fullWidth value={value} onChange={e => setValue(e.target.value)} placeholder="What do you want to do?" inputProps={{ 'aria-label': 'Search this guide' }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }} sx={{ maxWidth: 560, '& .MuiOutlinedInput-root': { bgcolor: '#fff', borderRadius: '14px' } }} />;
});
const TopicCard = memo(function TopicCard({ topic, n, onOpen, found }) {
  const colour = COLOURS[n % COLOURS.length], steps = stepCount(topic);
  return <ButtonBase onClick={() => onOpen(topic.id)} aria-label={`Open ${topic.title}`} sx={{ ...card, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', textAlign: 'left', p: 2.25, gap: 1.25, transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 14px 28px ${alpha(colour, 0.18)}`, borderColor: colour }, '&:focus-visible': { outline: `3px solid ${alpha(colour, 0.4)}` } }}>
    <Stack direction="row" gap={1.5} alignItems="flex-start"><Box aria-hidden sx={{ width: 34, height: 34, flexShrink: 0, borderRadius: '11px', display: 'grid', placeItems: 'center', fontWeight: 800, color: '#fff', bgcolor: colour }}>{n + 1}</Box><Heading size={15.5} sx={{ pt: 0.5 }}>{topic.title.replace(/^\d+[a-z]?\.\s+/, '')}</Heading></Stack>
    {(found || topic.summary) && <Text sx={{ color: MUTED, fontSize: '13.5px !important', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{found || topic.summary}</Text>}
    <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 'auto' }}>{[steps && `${steps} step${steps > 1 ? 's' : ''}`, topic.flow && 'Flowchart', topic.samples.length > 0 && 'Sample data', topic.problems.length > 0 && `${topic.problems.length} answers`].filter(Boolean).map(t => <Chip key={t} size="small" label={t} sx={{ fontWeight: 700, color: INK, bgcolor: alpha(colour, 0.1) }} />)}</Stack>
  </ButtonBase>;
});
const textOf = t => [t.title, t.group, t.summary, ...t.blocks.flatMap(b => b.items || (b.rows ? b.rows.map(r => r.join(' ')) : [b.text || b.caption || b.title || ''])), ...t.checks, ...t.screens, ...t.when, ...t.problems.map(p => p.join(': ')), ...t.samples.flatMap(s => [s.title, ...s.rows.map(r => r.join(' '))])].filter(Boolean);
const Links = ({ title, links }) => links.length > 0 && <Panel icon={LaunchOutlined} title={title}><Stack direction="row" gap={1} flexWrap="wrap">{links.map(([to, label]) => <Button key={`${to}${label}`} variant="outlined" size="small" component={RouterLink} to={to} startIcon={<LaunchOutlined />} aria-label={`Open ${label}`} sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>{label}</Button>)}</Stack></Panel>;

const Home = memo(function Home({ guide, query, onOpen, studentLinks, linksTitle, notes }) {
  const texts = useMemo(() => guide.topics.map(textOf), [guide]);
  const list = guide.topics.map((topic, n) => ({ topic, n, hit: query ? texts[n].find(t => t.toLowerCase().includes(query)) : '' })).filter(x => !query || x.hit), groups = [];
  list.forEach(x => { const last = groups[groups.length - 1]; if (last && last.name === x.topic.group) last.items.push(x); else groups.push({ name: x.topic.group, items: [x] }); });
  const topics = <Stack gap={2.5}>{groups.map((g, i) => <Box key={i}>{(g.name || groups.length > 1) && <Heading role="heading" aria-level={2} size={16} sx={{ mb: 1.25 }}>{g.name || 'More topics'}</Heading>}<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))' }}>{g.items.map(({ topic, n, hit }) => <TopicCard key={topic.id} topic={topic} n={n} onOpen={onOpen} found={query && hit !== topic.title ? hit : ''} />)}</Box></Box>)}
    {!list.length && <Box sx={{ ...card, p: 4, textAlign: 'center' }}><Heading>No matching topics</Heading><Text>Try one word, such as fee, receipt or upload.</Text></Box>}</Stack>;
  return query ? topics : <Stack gap={2.5}><Box sx={{ display: 'grid', gap: 2.5, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: guide.flow ? 'minmax(0,460px) minmax(0,1fr)' : 'minmax(0,1fr)' } }}>{guide.flow && <Flow flow={guide.flow} title="the whole work" label="How it works" />}{topics}</Box>
    <Links title={linksTitle} links={studentLinks} />
    {notes.length > 0 && <Panel icon={LightbulbOutlined} title="Good to know" colour="#db2777"><Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' }}>{notes.map(n => <Box key={n.title}><Heading size={14.5}>{n.title}</Heading><Text>{n.text}</Text></Box>)}</Box></Panel>}</Stack>;
});

export function printNode(node, title) {
  const frame = document.createElement('iframe'); frame.style.cssText = 'position:fixed;left:-10000px;width:1000px;height:800px'; document.body.appendChild(frame);
  const target = frame.contentDocument, style = target.createElement('style');
  style.textContent = `${Array.from(document.styleSheets).map(s => { try { return Array.from(s.cssRules).map(r => r.cssText).join('\n'); } catch { return ''; } }).join('\n')}\n@page{size:A4;margin:12mm}html,body{background:#fff!important;height:auto!important;overflow:visible!important}section{box-shadow:none!important}svg[role=img]{max-height:235mm}tr,figure{break-inside:avoid}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
  target.head.appendChild(style); target.title = title; target.body.appendChild(target.importNode(node, true));
  Promise.all(Array.from(target.images).map(img => img.complete ? null : new Promise(ok => { img.onload = ok; img.onerror = ok; setTimeout(ok, 5000); }))).then(() => { frame.contentWindow.focus(); frame.contentWindow.print(); });
  setTimeout(() => frame.remove(), 60000);
}

export default function HelpGuide({ guide: key, title, subtitle, sections, studentLinks = NONE, linksTitle = 'Pages for students and applicants', notes = NONE, download }) {
  const guide = useMemo(() => buildGuide(key, sections), [key, sections]), [params, setParams] = useSearchParams(), [query, setQuery] = useState(''), [printing, setPrinting] = useState(false), sheet = useRef(null), top = useRef(null);
  const at = guide.topics.findIndex(t => t.id === params.get('topic')), topic = guide.topics[at];
  const open = useCallback(id => { setParams(p => { const next = new URLSearchParams(p); if (id) next.set('topic', id); else next.delete('topic'); return next; }); top.current?.scrollIntoView?.({ block: 'start' }); }, [setParams]);
  useEffect(() => { if (printing) { printNode(sheet.current, topic?.title || title); setPrinting(false); } }, [printing, topic, title]);
  const near = (t, forward) => t && <ButtonBase onClick={() => open(t.id)} sx={{ ...card, flex: 1, minWidth: 220, p: 2, gap: 1.5, justifyContent: forward ? 'flex-end' : 'flex-start', textAlign: forward ? 'right' : 'left', '&:hover': { borderColor: '#6366f1' } }}>{!forward && <ArrowBack color="primary" />}<Box><Text sx={{ color: MUTED, fontSize: '12.5px !important' }}>{forward ? 'Next' : 'Before'}</Text><Heading size={14.5}>{t.title}</Heading></Box>{forward && <ArrowForward color="primary" />}</ButtonBase>;
  const light = { color: '#fff', whiteSpace: 'nowrap', maxWidth: '100%', borderColor: 'rgba(255,255,255,.6)', textTransform: 'none', fontWeight: 700, borderRadius: '10px', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,.12)' } };
  return <MenuPageShell title={title}><Box ref={top} sx={{ p: { xs: 1.5, md: 3 }, minHeight: '100vh', background: 'linear-gradient(180deg,#f5f7ff,#f8fafc 420px)', scrollMarginTop: 80 }}><Stack gap={2.5} sx={{ maxWidth: 1480, mx: 'auto' }}>
    <Box sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: '24px', color: '#fff', background: 'linear-gradient(120deg,#1d4ed8,#7c3aed)' }}>
      <Stack direction="row" gap={2} flexWrap="wrap" alignItems="flex-start"><Box sx={{ flex: 1, minWidth: 'min(100%, 240px)' }}>
        {topic && <Button startIcon={<ArrowBack />} variant="outlined" size="small" onClick={() => open('')} sx={{ ...light, mb: 1.5 }}>All topics</Button>}
        <Heading size={26} role="heading" aria-level={1} sx={{ color: '#fff' }}>{topic ? topic.title : title}</Heading><Text sx={{ color: 'rgba(255,255,255,.92)', maxWidth: 900, mt: 0.75 }}>{topic ? topic.summary || topic.group || title : subtitle}</Text></Box>
        <Stack direction="row" gap={1} flexWrap="wrap">{download && <Button component="a" href={download} download variant="outlined" startIcon={<DownloadOutlined />} sx={light}>Word guide</Button>}<Button variant="outlined" startIcon={<PrintOutlined />} onClick={() => setPrinting(true)} sx={light}>{topic ? 'Print this topic' : 'Print the guide'}</Button></Stack></Stack>
      {!topic && <Box sx={{ mt: 2.5 }}><Search onSearch={setQuery} /></Box>}
    </Box>
    {topic ? <>{topic.links.length > 0 && <Links title="Open the screen" links={topic.links} />}<TopicBody key={topic.id} topic={topic} /><Stack direction="row" gap={2} flexWrap="wrap">{near(guide.topics[at - 1])}{near(guide.topics[at + 1], true)}</Stack></> : <Home guide={guide} query={query} onOpen={open} studentLinks={studentLinks} linksTitle={linksTitle} notes={notes} />}
    {printing && <Box sx={{ position: 'absolute', left: -20000, width: 760 }}><Stack ref={sheet} gap={3}><Heading size={24}>{title}</Heading>{!topic && guide.flow && <Flow flow={guide.flow} title={title} label="How it works" />}{(topic ? [topic] : guide.topics).map(t => <Stack key={t.id} gap={2}><Heading size={20}>{t.title}</Heading>{t.summary && <Text>{t.summary}</Text>}<TopicBody topic={t} plain /></Stack>)}</Stack></Box>}
  </Stack></Box></MenuPageShell>;
}
