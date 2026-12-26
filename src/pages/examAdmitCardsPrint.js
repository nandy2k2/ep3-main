// Admit cards 2, 2a, 2b, 3, S1, S2 and S3 as one printable page, drawn by the same components as the original pages.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { sheetDoc } from './examPaperOutput';

export const CARDS = [['2', 'Admit card 2', 'Photo, papers and instructions. The time stands beside the date.'], ['2a', 'Admit card 2a', 'Like card 2, with the time in the last column.'], ['2b', 'Admit card 2b', 'With the examination centre you choose. Theory papers come before practicals.'], ['3', 'Admit card 3', 'Starts with the batch, and shows the year or the semester.'], ['S1', 'Admit card S1', 'Hall ticket with day, timing and a column for the invigilator. Deputy Registrar and Director.'], ['S2', 'Admit card S2', 'Like S1, with the saved signature of the Deputy COE.'], ['S3', 'Admit card S3', 'Like S2, signed as Deputy Registrar.']];
export const isS = f => f.startsWith('S');
export const SELECTOR = f => (isS(f) ? '.s1-sheet' : f === '3' ? '.hall-ticket-print-3-page' : '.hall-ticket-print-2-page');
// The original print rules hide the rest of the app. Here the cards are the whole document.
const PLAIN = '@page{size:A4 portrait;margin:0}body{margin:0;background:#fff}@media print{body *{visibility:visible!important}#hall-ticket-print-2-bulk,#hall-ticket-print-3-bulk,#hall-ticket-s1-print{position:static!important}}.s1-preview{background:#fff!important}';
const theme = createTheme({ typography: { fontFamily: 'Arial, Helvetica, sans-serif' } });
function markup(node) {
  const styles = document.createElement('div'), box = document.createElement('div'), cache = createCache({ key: 'card', container: styles, speedy: false }), root = createRoot(box);
  flushSync(() => root.render(<CacheProvider value={cache}><ThemeProvider theme={theme}>{node}</ThemeProvider></CacheProvider>)); const html = box.innerHTML, css = [...styles.querySelectorAll('style')].map(s => s.textContent).join('\n'); root.unmount(); return { html, css };
}
export async function admitHtml(format, tickets, { centre = '', term = 'year', details = {} } = {}) {
  let node; if (isS(format)) { const { default: Print } = await import('./HallTicketS1Print'); node = <Print tickets={tickets} options={details} deputyCoe={format !== 'S1'} signatureLabel={format === 'S3' ? 'Deputy Registrar' : undefined} />; }
  else { const { HallTicketBulkPrint2, HallTicketBulkPrint3 } = await import('./ConductExamHallTicketPage'); node = format === '3' ? <HallTicketBulkPrint3 tickets={tickets} termMode={term} /> : <HallTicketBulkPrint2 tickets={tickets} timeLast={format !== '2'} admit2b={format === '2b'} examinationCenter={format === '2b' ? { centername: centre } : null} />; }
  const { html, css } = markup(node); return sheetDoc(`Admit card ${format}`, css, `${html}<style>${PLAIN}</style>`);
}
