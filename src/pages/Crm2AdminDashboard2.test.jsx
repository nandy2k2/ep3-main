import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page, { Crm2CounselorDashboard2, groupsFor, metrics, inStage, pct } from './Crm2AdminDashboard2';

let mockShell = 0;
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x', name: 'Admin' }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows, columns }) => <div data-testid="grid">{rows.map(r => <div key={r._id} data-testid="row">{columns.map(c => <span key={c.field}>{c.renderCell ? c.renderCell({ row: r }) : c.valueGetter ? c.valueGetter({ row: r }) : r[c.field]}</span>)}</div>)}</div> }));

const lead = (id, extra) => ({ _id: id, name: id, email: `${id}@x`, username: `${id}@x`, password: 'Set', phone: '', counsellorname: '', counselloremail: '', source: '', publisher: '', pipeline: '', codes: [], admittedcodes: [], apps: {}, stages: { leads: true, started: false, submitted: false, paid: false, enrolled: false, admitted: false }, ...extra });
const data = {
  year: '2025-26',
  stages: [['leads', 'Total leads'], ['started', 'Applications started'], ['submitted', 'Applications submitted'], ['paid', 'Applications paid'], ['enrolled', 'Enrolled'], ['admitted', 'Admitted']].map(([key, label]) => ({ key, label })),
  funnel: [['leads', 'Total leads', 4], ['started', 'Applications started', 3], ['submitted', 'Applications submitted', 2], ['paid', 'Applications paid', 1], ['enrolled', 'Enrolled', 1], ['admitted', 'Admitted', 1]].map(([key, label, value]) => ({ key, label, value })),
  programs: [{ programcode: 'MCA', program: 'Master of Computer Applications', capacity: 60 }, { programcode: 'MBA', program: 'Master of Business Administration', capacity: null }],
  unmatchedApplications: 0,
  leads: [
    lead('Asha', { counsellorname: 'Cara', source: 'Web', publisher: 'Pub1', codes: ['MCA'], admittedcodes: ['MCA'], apps: { MCA: { started: true, submitted: true, paid: true, enrolled: true } }, stages: { leads: true, started: true, submitted: true, paid: true, enrolled: true, admitted: true } }),
    lead('Ravi', { counsellorname: 'Cara', source: 'Web', codes: ['MCA', 'MBA'], apps: { MBA: { started: true, submitted: true, paid: false, enrolled: false } }, stages: { leads: true, started: true, submitted: true, paid: false, enrolled: false, admitted: false } }),
    lead('Meena', { counsellorname: 'Dev', source: 'Fair', codes: ['MBA'], apps: { MBA: { started: true, submitted: false, paid: false, enrolled: false } }, stages: { leads: true, started: true, submitted: false, paid: false, enrolled: false, admitted: false } }),
    lead('Kiran', { codes: ['MCA'] })
  ]
};
beforeEach(() => {
  mockShell = 0;
  ep1.get.mockImplementation(async (url, cfg = {}) => {
    if (url.endsWith('/crm2-doc-approval/my-leads')) return { data: { data: [{ _id: 'r1', leadid: 'Ravi', leadname: 'Ravi Kumar', documentname: 'Class 12 marksheet', url: 'https://cdn/x.pdf', programcode: 'MBA', status: 'Pending', currentstep: 0, stepcount: 2, stepname: 'Registrar check', approvername: 'Meera', overdue: true }], counts: { total: 1, pending: 1, overdue: 1, approved: 0, sentback: 0, leads: 1 } } };
    if (url.endsWith('/crm2-doc-approval/workflows')) return { data: { data: [{ _id: 'w1', name: 'UG documents', status: 'Active', stepcount: 2, programs: 3, assignments: 3, years: ['2025-26'], steps: [] }], summary: { workflows: 1, active: 1, programs: 3, assignments: 3 } } };
    if (url.endsWith('/crm2-doc-approval/options')) return { data: { years: [], programs: [], users: [], roles: [], documenttypes: [] } };
    if (url.endsWith('/options')) return { data: { years: ['2025-26', '2024-25'] } };
    if (url.endsWith('/dashboard2/search')) return { data: { data: cfg.params.q.length >= 2 ? [{ _id: 'Ravi', name: 'Ravi Kumar', email: 'ravi@x', phone: '98765', academicyear: '2025-26' }] : [] } };
    if (url.includes('/dashboard2/lead/')) return { data: leadDetail };
    if (url.includes('/crm2/lead-editor/')) return { data: { data: leadDetail.lead } };
    if (url.endsWith('/crm2/metadata')) return { data: { fields: [] } };
    if (url.endsWith('/login')) return { data: { username: '', email: 'ravi@x', password: 'Set' } };
    if (url.endsWith('/payments')) return { data: { data: [], applications: [], methods: ['Cash'], gateway: { ready: false } } };
    return { data };
  });
  ep1.post.mockImplementation(async url => (url.endsWith('/credentials') ? { data: { username: 'Asha@x', state: 'Set', password: 'Pa55-word' } } : { data: {} }));
});
const leadDetail = {
  lead: { _id: 'Ravi', name: 'Ravi Kumar', email: 'ravi@x', phone: '+91 98765 43210', username: 'ravi@x', password: 'Set', pipeline: 'Hot', admitted: 'No', counsellorname: 'Cara', source: 'Web',
    programsinterested: [{ academicyear: '2025-26', program: 'MBA', programcode: 'MBA', priority: 1 }],
    interactions: [{ details: 'Asked about fees', interactiontype: 'Incoming', mode: 'Phone', pipeline: 'Hot', interactiondate: '2026-12-01T10:00:00Z' }], documents: [{ documentname: 'Marksheet', title: '12th marksheet', url: 'https://cdn/x.pdf' }] },
  assignments: [{ _id: 'a1', program: 'MBA', programcode: 'MBA', academicyear: '2025-26', admitted: 'No' }],
  applications: [{ _id: 'p1', programapplied: 'MBA', applicationstatus: 'Submitted', paymentstatus: 'Pending', academicyear: '2025-26' }],
  tasks: [{ _id: 't1', task: 'Call back', duedate: '2026-12-20', status: 'Open' }], notes: []
};
const renderAt = (path = '/crm2-admin-dashboard-2') => render(<MemoryRouter initialEntries={[path]}><Page /></MemoryRouter>);

test('metrics count pending (started, not paid), converted and admitted, programwise by that program', () => {
  expect(metrics(data.leads)).toMatchObject({ total: 4, pending: 2, converted: 1, admitted: 1, started: 3, submitted: 2 });
  expect(metrics(data.leads, 'MCA')).toMatchObject({ total: 3, pending: 0, converted: 1, admitted: 1, started: 1 });
  expect(inStage(data.leads[1], 'started', 'MCA')).toBe(false);
  const programs = groupsFor('program', data, 'started');
  expect(programs.map(g => [g.key, g.atStage, g.m.pending])).toEqual([['MCA', 1, 0], ['MBA', 2, 2]]);
  expect(groupsFor('counselor', data, 'leads').map(g => [g.key, g.atStage])).toEqual([['Cara', 2], ['Dev', 1], ['Not assigned', 1]]);
  expect(groupsFor('publisher', data, 'paid').map(g => g.key)).toEqual(['Pub1']);
  expect(pct(1, 3)).toBe(33.3);
});

test('drills from funnel to stage to counselorwise boxes to the details popup, and loads the latest year by default', async () => {
  renderAt();
  expect(await screen.findByRole('button', { name: 'Open Total leads' })).toBeInTheDocument();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/dashboard2', expect.objectContaining({ params: expect.objectContaining({ colid: 30, academicyear: '2025-26' }) }));
  expect(screen.getByText('50% of applications submitted')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open Applications started' }));
  for (const name of ['Programwise', 'Counselorwise', 'Sourcewise', 'Publisherwise']) expect(screen.getByRole('button', { name: `Open ${name}` })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open Counselorwise' }));
  const cara = await screen.findByRole('button', { name: 'Open Cara' });
  expect(within(cara).getByText('2 applications started · 100%')).toBeInTheDocument();
  fireEvent.click(cara);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('Asha')).toBeInTheDocument();
  expect(within(dialog).getByText('Ravi')).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('tab', { name: 'Programwise' }));
  expect(within(dialog).getByText('Master of Computer Applications (MCA)')).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add lead' }));
  expect(await screen.findByText('Start with email and phone')).toBeInTheDocument();
});

test('program boxes show pending, converted, admitted and seat capacity', async () => {
  renderAt('/crm2-admin-dashboard-2?year=2025-26&stage=leads&dim=program');
  const mca = await screen.findByRole('button', { name: 'Open Master of Computer Applications' });
  expect(within(mca).getByText('Seat capacity').previousSibling).toHaveTextContent('60');
  expect(within(mca).getByText('Seats left').previousSibling).toHaveTextContent('59');
  const mba = screen.getByRole('button', { name: 'Open Master of Business Administration' });
  expect(within(mba).getByText('Pending').previousSibling).toHaveTextContent('2');
  expect(within(mba).getByText('Seat capacity').previousSibling).toHaveTextContent('—');
});

test('typing in the box search stays responsive and does not re-render the page shell', async () => {
  renderAt('/crm2-admin-dashboard-2?year=2025-26&stage=leads&dim=source');
  await screen.findByRole('button', { name: 'Open Web' });
  const shell = mockShell;
  const box = screen.getByPlaceholderText('Search');
  fireEvent.change(box, { target: { value: 'fa' } });
  expect(box).toHaveValue('fa');
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Open Web' })).not.toBeInTheDocument());
  expect(screen.getByRole('button', { name: 'Open Fair' })).toBeInTheDocument();
  expect(mockShell).toBe(shell);
});

test('funnel bars open the stage page with the four breakdown cards', async () => {
  renderAt();
  fireEvent.click(await screen.findByRole('button', { name: 'Open Applications paid from funnel' }));
  for (const name of ['Programwise', 'Counselorwise', 'Sourcewise', 'Publisherwise']) expect(await screen.findByRole('button', { name: `Open ${name}` })).toBeInTheDocument();
  expect(screen.getByText(/Choose how to break it down/)).toBeInTheDocument();
});

test('lead lists show username and a masked password that is revealed only on request', async () => {
  renderAt('/crm2-admin-dashboard-2?year=2025-26&stage=leads&dim=source&group=Web');
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getAllByText('Asha@x').length).toBeGreaterThan(0);
  expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Show password for Asha' }));
  expect(await within(dialog).findByText('Pa55-word')).toBeInTheDocument();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-admin/dashboard2/lead/Asha/credentials', expect.objectContaining({ colid: 30 }));
});

test('Open shows the new lead details view, and Edit lead opens the new lead editor', async () => {
  renderAt('/crm2-admin-dashboard-2?year=2025-26&stage=leads&dim=source&group=Web');
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getAllByRole('button', { name: 'Open' })[1]);
  expect(await screen.findByText('Ravi Kumar')).toBeInTheDocument();
  expect(screen.getByLabelText('Lead journey')).toHaveTextContent('✓ Submitted');
  expect(screen.getByText('Lead portal login')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: /Activity/ }));
  expect(screen.getByText('Asked about fees')).toBeInTheDocument();
  expect(screen.getByText('Call back')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit lead' }));
  expect(await screen.findByLabelText('Lead portal login')).toBeInTheDocument();
  expect(screen.getByLabelText('Lead payments')).toBeInTheDocument();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2/lead-editor/Ravi', expect.anything());
});

test('quick search finds a lead by name, email or phone and opens its details', async () => {
  renderAt();
  await screen.findByRole('button', { name: 'Open Total leads' });
  const shell = mockShell;
  const box = screen.getByRole('combobox', { name: 'Quick lead search' });
  fireEvent.change(box, { target: { value: '987' } });
  expect(box).toHaveValue('987');
  const option = await screen.findByText('Ravi Kumar');
  expect(mockShell).toBe(shell);
  fireEvent.click(option);
  expect(await screen.findByText('Lead portal login')).toBeInTheDocument();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/dashboard2/search', expect.objectContaining({ params: expect.objectContaining({ q: '987' }) }));
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/dashboard2/lead/Ravi', expect.anything());
});

test('the Lead document approval card opens the same workflow flow inside the dashboard', async () => {
  renderAt();
  const box = await screen.findByRole('button', { name: 'Lead document approval' });
  await waitFor(() => expect(within(box).getByText('3')).toBeInTheDocument());
  fireEvent.click(box);
  fireEvent.click(await screen.findByRole('button', { name: 'Open workflow UG documents' }));
  expect(await screen.findByRole('button', { name: 'Assigned programs' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Lead funnel' }));
  expect(await screen.findByRole('button', { name: 'Lead document approval' })).toBeInTheDocument();
});

const renderCounselor = (path = '/crm2-counselor-dashboard-2') => render(<MemoryRouter initialEntries={[path]}><Crm2CounselorDashboard2 /></MemoryRouter>);

test('counselor dashboard asks only for my leads everywhere and has no Form setup', async () => {
  renderCounselor();
  expect(await screen.findByText('My leads dashboard')).toBeInTheDocument();
  await screen.findByRole('button', { name: 'Open Total leads from funnel' });
  const dash = ep1.get.mock.calls.find(c => c[0].endsWith('/dashboard2'));
  expect(dash[1].params).toMatchObject({ leadmode: 'my', academicyear: '2025-26' });
  expect(screen.queryByRole('button', { name: 'Form setup' })).not.toBeInTheDocument();
  expect(ep1.get.mock.calls.some(c => c[0].includes('crm2-form-setup'))).toBe(false);
  expect(await screen.findByRole('button', { name: 'Lead document approval' })).toHaveTextContent('overdue');
  fireEvent.click(screen.getByRole('button', { name: 'Select queue counter' })); expect(await screen.findByRole('button', { name: 'Refresh counters' })).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Lead funnel' }));
  await screen.findByRole('button', { name: 'Open Total leads from funnel' });

  fireEvent.change(screen.getByLabelText('Quick lead search'), { target: { value: 'ra' } });
  await waitFor(() => expect(ep1.get.mock.calls.some(c => c[0].endsWith('/dashboard2/search') && c[1].params.leadmode === 'my')).toBe(true), { timeout: 2000 });
});

test('counselor lead popups, passwords, lead details and edit stay in my-leads mode', async () => {
  renderCounselor('/crm2-counselor-dashboard-2?year=2025-26&stage=leads&dim=source&group=Web');
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Show password for Asha' }));
  await within(dialog).findByText('Pa55-word');
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-admin/dashboard2/lead/Asha/credentials', expect.objectContaining({ leadmode: 'my' }));
  fireEvent.click(within(dialog).getAllByRole('button', { name: 'Open' })[1]);
  expect(await screen.findByText('Ravi Kumar')).toBeInTheDocument();
  expect(ep1.get.mock.calls.find(c => c[0].includes('/dashboard2/lead/'))[1].params).toMatchObject({ leadmode: 'my' });
  fireEvent.click(screen.getByRole('button', { name: 'Edit lead' }));
  await screen.findByLabelText('Lead portal login');
  expect(ep1.get.mock.calls.find(c => c[0] === '/api/v2/crm2/lead-editor/Ravi')[1].params).toMatchObject({ leadmode: 'my' });
});

test('counselor document card lists where each of their leads\' documents is in approval', async () => {
  renderCounselor('/crm2-counselor-dashboard-2?year=2025-26&view=docapproval');
  expect(await screen.findByText("Your leads' documents")).toBeInTheDocument();
  expect(await screen.findByText('Class 12 marksheet')).toBeInTheDocument();
  expect(screen.getByText('1 of 2 · Registrar check')).toBeInTheDocument();
  expect(screen.getByText('Overdue')).toBeInTheDocument();
  expect(screen.queryByText('UG documents')).not.toBeInTheDocument();
});

test('counselor sees the counter card even when no academic year is available', async () => {
  const get = ep1.get.getMockImplementation();
  ep1.get.mockImplementation(async (url, cfg) => { const r = await get(url, cfg); return r?.data?.years ? { data: { ...r.data, years: [] } } : r; });
  renderCounselor();
  expect(await screen.findByText('No academic years yet')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Select queue counter' })).toBeInTheDocument();
});
