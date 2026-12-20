import React from 'react';
import { render, screen } from '@testing-library/react';
import ep1 from '../api/ep1';
import QRCode from 'qrcode';
import Page from './PublicMcaMarksheetVerifyPage';

jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('@mui/x-data-grid', () => ({ DataGrid: () => null, GridToolbar: () => null }));
jest.mock('html2canvas', () => jest.fn());
jest.mock('jspdf', () => ({ jsPDF: jest.fn() }));
jest.mock('qrcode', () => ({ toDataURL: jest.fn() }));
jest.mock('./global1', () => ({}));

const hash = 'c'.repeat(64);
const result = (extra = {}) => ({
  success: true, valid: true, superseded: false, storedat: '2026-12-01T10:00:00Z', statementno: 'ST-9', hash,
  data: { rows: [{ _id: 'r1', coursecode: 'MCA201', course: 'Advanced Java', credit: 4, overallgrade: 'A', student: 'Asha Rao', regno: 'S1', semester: '2' }], student: { name: 'Asha Rao', regno: 'S1' }, mooc: [], institution: { institutionname: 'Sample Institute' }, summary: { spi: 8, result: 'Pass' }, statementno: 'ST-9' },
  presentation: { settings: { tagline: 'Stored tagline', issuedate: '2026-11-04', showevaluation: false }, scheme: { grades: [], classes: [] } },
  ...extra
});
const open = query => window.history.pushState({}, '', `/verify-mca-marksheet?${query}`);
beforeEach(() => { QRCode.toDataURL.mockImplementation(async () => 'data:image/png;base64,QR'); });

test('opens without login and shows the verified marksheet in the stored format', async () => {
  open(`colid=30&regno=S1&hash=${hash}`);
  ep1.get.mockResolvedValue({ data: result() });
  render(<Page />);
  expect(await screen.findByText('Verified marksheet')).toBeInTheDocument();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/public/mca-marksheet/verify', expect.objectContaining({ params: { hash, colid: '30', regno: 'S1' } }));
  expect(screen.getByText('Stored tagline')).toBeInTheDocument();
  expect(screen.getByText('Advanced Java')).toBeInTheDocument();
  expect(screen.getByText('Statement No. ST-9')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Download PDF' })).toBeEnabled();
  expect(await screen.findByAltText('Blockchain verification QR code')).toBeInTheDocument();
});

test('warns when a newer version exists and refuses tampered records', async () => {
  open(`hash=${hash}`);
  ep1.get.mockResolvedValue({ data: result({ superseded: true, supersededat: '2026-12-10T10:00:00Z' }) });
  const { unmount } = render(<Page />);
  expect(await screen.findByText(/A newer version of this marksheet was issued/)).toBeInTheDocument();
  unmount();
  ep1.get.mockResolvedValue({ data: result({ valid: false }) });
  render(<Page />);
  expect(await screen.findByText('Verification failed')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Download PDF' })).toBeDisabled();
});

test('explains missing codes and unknown records', async () => {
  open('colid=30');
  const { unmount } = render(<Page />);
  expect(await screen.findByText(/This link has no verification code/)).toBeInTheDocument();
  expect(ep1.get).not.toHaveBeenCalled();
  unmount();
  open(`hash=${hash}`);
  ep1.get.mockRejectedValue({ response: { data: { message: 'No marksheet was found for this verification code' } } });
  render(<Page />);
  expect(await screen.findByText('No marksheet was found for this verification code')).toBeInTheDocument();
});
