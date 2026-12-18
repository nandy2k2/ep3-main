import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server.node';
import { Purchase2IndentPrint, Purchase2PrPrint, Purchase2PoPrint, Purchase2LocalPoPrint, Purchase2GatePassPrint, Purchase2QualityCheckPrint, Purchase2GrnPrint, Purchase2BulkPrPrint, Purchase2VendorComparisonPrint } from './Purchase2PrintTemplates';
jest.mock('react-dom/server', () => jest.requireActual('react-dom/server.node'));
const createdAt = '2026-10-14T20:00:00Z';
test.each([
  ['Indent',Purchase2IndentPrint],['PR',Purchase2PrPrint],['PO',Purchase2PoPrint],['Local PO',Purchase2LocalPoPrint],['Gate pass',Purchase2GatePassPrint],['Quality check',Purchase2QualityCheckPrint],['GRN',Purchase2GrnPrint]
])('%s print renders timestamps in IST', (_, Component) => {
  const html = renderToStaticMarkup(<Component header={{createdAt}} />);
  expect(html).toContain('15-Oct-2026, 01:30 AM');
  expect(html).not.toContain(createdAt);
});
test('bulk PR printing uses IST for every requisition',()=>{
  const html=renderToStaticMarkup(<Purchase2BulkPrPrint requisitions={[{header:{createdAt}},{header:{requestdate:'2026-10-14T14:30:00Z'}}]}/>);
  expect(html).toContain('15-Oct-2026, 01:30 AM');
  expect(html).toContain('14-Oct-2026, 08:00 PM');
});
test('comparative statement generation date uses IST',()=>{
  jest.useFakeTimers().setSystemTime(new Date(createdAt));
  try {
    const html=renderToStaticMarkup(<Purchase2VendorComparisonPrint comparison={{pr:{},totals:[],rows:[]}}/>);
    expect(html).toContain('15-Oct-2026, 01:30 AM');
  } finally { jest.useRealTimers(); }
});
