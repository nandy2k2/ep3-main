import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OperationalHelpPage from './OperationalHelpPage';
import fee from '../help/feeAccounting.json';
import electives from '../help/electives.json';
import purchaseNew from '../help/purchaseNew.json';
import { menuitemsall } from './menuall';
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
test('Purchase New manual provides detailed procedures, screenshots and Word download', () => {
  render(<MemoryRouter><OperationalHelpPage mode="purchaseNew" /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Word guide' })).toHaveAttribute('href', '/help/Purchase_New_User_Manual.docx');
  expect(purchaseNew.sections).toHaveLength(25);
  expect(screen.getAllByRole('img').length).toBeGreaterThanOrEqual(24);
  fireEvent.click(screen.getAllByRole('button', { name: /Enlarge image/i })[0]);
  expect(screen.getByRole('dialog')).toBeTruthy();
});
test('converted accounting help preserves the worked guide and downloadable Word', () => {
  render(<MemoryRouter><OperationalHelpPage mode="feeAccounting" /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'Fee accounting help' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Word guide' })).toHaveAttribute('href', '/help/Fee_Accounting_Colid30.docx');
  expect(screen.getByRole('link', { name: 'Open Fee accounting mapping' })).toHaveAttribute('href', '/fee-accounting-mapping');
  expect(screen.getAllByText(/testphy@test/).length).toBeGreaterThan(0);
  expect(screen.getByText(/Final fee row: Amount 50,000/)).toBeTruthy();
  expect(fee.sections).toHaveLength(10);
});
test('elective help has both report routes, shared capacity example and search', async () => {
  render(<MemoryRouter><OperationalHelpPage mode="electives" /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Open Elective seat capacity checking' })).toHaveAttribute('href', '/elective-seat-capacity-check');
  expect(screen.getByRole('link', { name: 'Word guide' })).toHaveAttribute('href', '/help/Electives_Guide.docx');
  fireEvent.change(screen.getByLabelText('Search this guide'), { target: { value: 'There are only 160 unique shared seats' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search', exact: true }));
  await waitFor(() => expect(screen.queryByRole('heading', { name: '3. Add an elective requirement' })).toBeNull());
  expect(screen.getByRole('heading', { name: '8. Worked example and expected results' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(screen.getByRole('heading', { name: '3. Add an elective requirement' })).toBeTruthy();
  expect(electives.sections.length).toBeGreaterThan(8);
});
test('Help and Electives are present in the menu access catalog with all six routes', () => {
  const paths = [];
  function walk(node) {
    React.Children.forEach(node, child => {
      if (!React.isValidElement(child)) return;
      if (typeof child.props.to === 'string') paths.push(child.props.to);
      // Traversing React elements in the menu catalog, not accessing rendered DOM nodes.
      // eslint-disable-next-line testing-library/no-node-access
      walk(child.props.children);
    });
  }
  walk(menuitemsall());
  for (const path of ['/help-fee-accounting', '/help-electives', '/elective-requirements', '/elective-master', '/elective-availability-check', '/elective-seat-capacity-check']) expect(paths).toContain(path);
});
test('pharmacy marks and CRM 2 guides render steps and troubleshooting, are searchable and listed under Help', async () => {
  const { unmount } = render(<MemoryRouter><OperationalHelpPage mode="pharmacyMarks" /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'Pharmacy marks processing help' })).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Word guide' })).toBeNull();
  expect(screen.getByText('Exam dropdown is empty')).toBeTruthy();
  unmount();
  render(<MemoryRouter><OperationalHelpPage mode="crm2" /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'CRM 2 help' })).toBeTruthy();
  expect(screen.getByText('4. Lead portal login', { selector: 'h6' })).toBeTruthy();
  expect(screen.getByText('6. Lead portal for applicants', { selector: 'h6' })).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Search this guide'), { target: { value: 'cashfree' } });
  fireEvent.submit(screen.getByLabelText('Search this guide').closest('form'));
  await waitFor(() => expect(screen.queryByText('4. Lead portal login', { selector: 'h6' })).toBeNull());
  expect(screen.getByText('5. Collecting payments', { selector: 'h6' })).toBeTruthy();
});
