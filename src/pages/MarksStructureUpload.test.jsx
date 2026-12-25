import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import StructuresPage from './PharmacyMarksStructuresPage';
import GeneralPage from './GeneralMarksStructuresPage';
import templates from './onboardingTemplates.json';
import { SAMPLES, guide } from './MarksStructureUpload';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
const { headers } = templates['ac-structures'];
let posts;
beforeEach(() => {
  posts = [];
  ep1.mockImplementation(async ({ url, method, data }) => {
    if (method === 'get') return { data: { structures: [], assignments: 0 } };
    posts.push({ url, data });
    const rows = data.rows.map((r, i) => ({ ...r, error: r.name === 'Bad' ? 'Components allocate 75 of 100 full marks' : '' }));
    return { data: url.endsWith('check') ? { rows } : { results: rows.map(r => ({ ...r, status: 'Saved' })) } };
  });
});
const mount = (path, el) => render(<MemoryRouter initialEntries={[path]}><Routes><Route path={`${path}/:structureid?`} element={el} /></Routes></MemoryRouter>);
const file = rows => { const b = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(b, XLSX.utils.json_to_sheet(rows), 'Upload'); const data = XLSX.write(b, { type: 'array', bookType: 'xlsx' }), f = new File([data], 'structures.xlsx'); f.arrayBuffer = async () => data; return f; };
const rows = SAMPLES.pharmacy.map(r => ({ ...r, 'Structure Name': 'B Pharm theory' }));

test('samples and the guide use exactly the columns the importer reads, and the samples add up', () => {
  for (const kind of ['pharmacy', 'general']) {
    expect(guide(kind).map(g => g.Column)).toEqual(Object.keys(headers));
    for (const s of SAMPLES[kind]) { expect(Object.keys(s).sort()).toEqual(Object.keys(headers).sort()); expect(s['Structure Name']).toMatch(/^Sample/); expect(s.Kind.toLowerCase()).toBe(kind); }
    const parts = {}; for (const s of SAMPLES[kind]) { const k = `${s.Component}|${s.Set}`; parts[k] = (parts[k] || 0) + s['Scaled Marks']; }
    for (const s of SAMPLES[kind]) expect(parts[`${s.Component}|${s.Set}`]).toBe(s['Component Marks']);
  }
});

test('pharmacy page: file is checked, wrong structures stay out, good rows are saved with the page kind', async () => {
  mount('/pharmacy-marks-structures', <StructuresPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Bulk upload' }));
  const box = await screen.findByRole('dialog');
  expect(within(box).getByText('Upload marks structures')).toBeInTheDocument();
  // eslint-disable-next-line testing-library/no-node-access
  fireEvent.change(document.querySelector('input[type=file]'), { target: { files: [file([...rows, { ...rows[0], 'Structure Name': 'Bad' }])] } });
  fireEvent.click(await within(box).findByRole('button', { name: 'Upload 4 rows' }, { timeout: 8000 }));
  await waitFor(() => expect(posts).toHaveLength(2), { timeout: 8000 });
  expect(posts[0].url).toBe('/api/v2/pharmacy-marks/structures/upload-check');
  expect(posts[1].url).toBe('/api/v2/pharmacy-marks/structures/upload');
  expect(posts[1].data.kind).toBe('pharmacy');
  expect(posts[1].data.rows).toHaveLength(4);
  expect(posts[1].data.rows[3]).toMatchObject({ name: 'B Pharm theory', component: 'I', set: 'Remedial', remedialmaxmarks: '15', questions: '5', rowNumber: 5 });
  expect(await within(box).findByText(/4 saved, 0 not saved, 1 left out/, {}, { timeout: 8000 })).toBeInTheDocument();
}, 30000);

test('general page opens the general upload', async () => {
  mount('/general-marks-structures', <GeneralPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Bulk upload' }));
  expect(await screen.findByText('Upload general marks structures')).toBeInTheDocument();
});
