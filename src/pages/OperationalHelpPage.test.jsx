import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OperationalHelpPage from './OperationalHelpPage';
import fee from '../help/feeAccounting.json';
import electives from '../help/electives.json';
import purchaseNew from '../help/purchaseNew.json';
import pharmacy from '../help/pharmacyMarks.json';
import { menuitemsall } from './menuall';
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
const show = (mode, topic = '') => render(<MemoryRouter initialEntries={[`/help${topic && `?topic=${topic}`}`]}><OperationalHelpPage mode={mode} /></MemoryRouter>);
test('Purchase New manual keeps its Word download and screenshots', () => {
  const { unmount } = show('purchaseNew');
  expect(screen.getByRole('link', { name: 'Word guide' })).toHaveAttribute('href', '/help/Purchase_New_User_Manual.docx');
  expect(purchaseNew.sections).toHaveLength(25); unmount();
  show('purchaseNew', purchaseNew.sections[4].id);
  fireEvent.click(screen.getAllByRole('button', { name: /Enlarge image/i })[0]);
  expect(screen.getByRole('dialog')).toBeTruthy();
});
test('accounting help keeps the worked guide', () => {
  const { unmount } = show('feeAccounting');
  expect(screen.getByRole('heading', { name: 'Fee accounting help' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Word guide' })).toHaveAttribute('href', '/help/Fee_Accounting_Colid30.docx');
  expect(fee.sections).toHaveLength(10); unmount();
  show('feeAccounting', fee.sections[7].id);
  expect(screen.getByText(/Amount 50,000; Concession 5,000/)).toBeTruthy();
});
test('elective help has the report routes, the shared seat example and search', async () => {
  const { unmount } = show('electives');
  fireEvent.change(screen.getByLabelText('Search this guide'), { target: { value: 'There are only 160 unique shared seats' } });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Open 3. Add an elective requirement' })).toBeNull());
  expect(screen.getByRole('button', { name: 'Open 8. Worked example and expected results' })).toBeTruthy(); unmount();
  show('electives', electives.sections[6].id);
  expect(screen.getByRole('link', { name: 'Open Elective seat capacity checking' })).toHaveAttribute('href', '/elective-seat-capacity-check');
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
test('pharmacy marks and CRM 2 guides show answers and are searchable', async () => {
  const { unmount } = show('pharmacyMarks', pharmacy.sections[6].id);
  expect(screen.queryByRole('link', { name: 'Word guide' })).toBeNull();
  expect(screen.getByText('Exam dropdown is empty')).toBeTruthy(); unmount();
  show('crm2');
  expect(screen.getByRole('button', { name: 'Open 4. Lead portal login' })).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Search this guide'), { target: { value: 'cashfree' } });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Open 4. Lead portal login' })).toBeNull());
  expect(screen.getByRole('button', { name: 'Open 5. Collecting payments' })).toBeTruthy();
});
