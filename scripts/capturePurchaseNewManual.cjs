const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const out = path.resolve(__dirname, '../public/help/purchase-new/images');
const base = process.env.MANUAL_PREVIEW_URL || 'http://127.0.0.1:3037';
fs.mkdirSync(out, { recursive: true });
const id = n => String(n).padStart(24, '0');
const user = { _id: id(1), name: 'Demo Purchase Officer', email: 'officer@example.invalid', role: 'All', department: 'Science' };
const store = { _id: id(2), store: 'DEMO Central Store', description: 'Demonstration store', status: 'Active' };
const item = { _id: id(3), store: store.store, category: 'Laboratory supplies', categorytype: 'Consumable', item: 'Laboratory glassware set', description: 'Borosilicate set, 250 ml', approximateprice: 100, quantityavailable: 100, unit: 'Nos', status: 'Active' };
const workflow = [1, 2].map(level => ({ _id: id(10 + level), department: 'Science', store: store.store, level, approverrole: 'All', approvername: `Demo Approver ${level}`, approveremail: `approver${level}@example.invalid`, active: 'Yes' }));
const indent = { _id: id(20), department: 'Science', store: store.store, category: item.category, categorytype: item.categorytype, item: item.item, description: item.description, quantity: 10, approximatevalue: 100, approxprice: 100, approximatetotalcost: 1000, submittedby: user.email, submittedbyname: user.name, status: 'Approved', stage: 'Approved', currentlevel: 0, procurementstatus: 'Pending RFP', issuedquantity: 0, createdAt: '2026-12-15T04:30:00Z', history: [] };
const rfp = { _id: id(30), rfpid: 'DEMO-RFP-001', title: 'Laboratory glassware procurement', category: item.category, categorytype: item.categorytype, status: 'Approved', stage: 'Approved', currentlevel: 0, officeremail: user.email, officername: user.name, items: [{ item: item.item, description: item.description, quantity: 10, approximatevalue: 100, approximatetotalcost: 1000, department: 'Science', indentid: indent._id }], startdatetime: '2026-12-01T04:30:00Z', enddatetime: '2027-01-31T12:30:00Z', withinTimeline: true, qualificationcriteria: 'Valid business registration and supply capability', experience: 'Relevant laboratory supply experience', paymentterms: 'After accepted delivery and invoice approval', deliveryterms: 'Deliver to the central store', terms: 'Demonstration terms only', documents: [], history: [] };
const vendors = [1, 2].map(n => ({ _id: id(40 + n), companyname: `Demo Vendor ${n}`, username: `demo-vendor-${n}`, password: 'DEMO-ONLY', type: 'Pvt Ltd', status: 'Active', contactperson: 'Demo Contact', contactemail: `vendor${n}@example.invalid`, contactphone: '0000000000', address: 'Demonstration address', documents: [] }));
const bids = vendors.map((v, i) => ({ _id: id(50 + i), rfpid: rfp.rfpid, rfp: rfp._id, rfptitle: rfp.title, vendor: v._id, vendorname: v.companyname, vendorusername: v.username, vendoremail: v.contactemail, status: 'Submitted', editable: 'No', subtotal: i ? 1050 : 1000, gsttotal: i ? 189 : 180, grandtotal: i ? 1239 : 1180, items: [{ rfpitemindex: 0, item: item.item, description: item.description, quantity: 10, unitprice: i ? 105 : 100, gstpercent: 18, gstamount: i ? 189 : 180, total: i ? 1239 : 1180 }], documents: [] }));
const po = { ...bids[0], _id: id(60), poid: 'DEMO-PO-001', title: 'Glassware order', rfpid: rfp.rfpid, status: 'Approved', stage: 'Approved', currentlevel: 0, paymentterms: rfp.paymentterms, deliveryterms: rfp.deliveryterms, history: [] };
const delivery = { _id: id(70), po: po._id, poid: po.poid, vendor: vendors[0]._id, vendorname: vendors[0].companyname, vendorusername: vendors[0].username, itemindex: 0, item: item.item, quantity: 10, acceptedquantity: 8, returnedquantity: 2, qualityremarks: 'Two units damaged in transit (demo)', deliverydatetime: '2026-12-15T06:30:00Z', vehicledetails: 'DEMO vehicle', shipmentdetails: 'DEMO shipment', status: 'Quality Checked' };
const invoice = { _id: id(80), invoiceid: 'DEMO-INV-001', invoiceno: 'DEMO-SUP-001', po: po._id, poid: po.poid, vendor: vendors[0]._id, vendorname: vendors[0].companyname, vendorusername: vendors[0].username, items: [{ itemindex: 0, item: item.item, quantity: 8, unitprice: 100, gstpercent: 18, gstamount: 144, total: 944 }], invoicedate: '2026-11-01T04:30:00Z', grandtotal: 944, subtotal: 800, gsttotal: 144, status: 'Approved', stage: 'Approved', currentlevel: 0, paymentstatus: '', documents: [], history: [] };
function response(url, current) {
 const p = url.pathname, payload = data => ({ success: true, data });
 if (p === '/api/institution') return { institutionname: 'DEMONSTRATION INSTITUTION', institution: 'DEMONSTRATION INSTITUTION', address: 'Sample campus address', phone: 'Demo contact', email: 'office@example.invalid' };
 if (p.includes('ollama-configuration')) return [];
 if (!p.includes('/purchasenew/')) return { data: [], rows: [], options: {} };
 const endpoint = p.split('/purchasenew/')[1];
 if (endpoint === 'users') return { users: [user, ...workflow.map((w, i) => ({ _id: id(5 + i), name: w.approvername, email: w.approveremail, role: w.approverrole, department: 'Science' }))], roles: ['All'], departments: ['Science'] };
 if (endpoint.includes('workflow')) return payload(workflow);
 if (endpoint === 'categories') return payload([{ category: item.category, type: item.categorytype }]);
 if (endpoint === 'budget-summary') return payload({ approved: 50000, utilized: 1000, remaining: 49000, rows: [] });
 if (['stores', 'indent-stores'].includes(endpoint)) return payload([store]);
 if (endpoint === 'store-users') return payload([{ _id: id(4), store: store.store, username: user.name, useremail: user.email, role: 'All', status: 'Active' }]);
 if (endpoint === 'item-masters') return payload([item]);
 if (endpoint === 'assigned-store-indents') return { stores: [store], data: url.searchParams.get('store') ? [indent, { ...indent, _id: id(21), stage: 'Department', status: 'Department Pending Level 1', currentlevel: 1 }] : [] };
 if (endpoint === 'category-officers') return payload([{ _id: id(6), category: item.category, officername: user.name, officeremail: user.email, active: 'Yes' }]);
 if (endpoint === 'indents') return payload([{ ...indent, status: current.includes('history') ? 'Approved' : 'Draft', stage: current.includes('history') ? 'Approved' : 'Draft' }]);
 if (endpoint === 'officer-approved-indents') return { data: [indent], employees: [{ name: user.name, email: user.email }], officerCategories: [item.category] };
 if (endpoint === 'approval-queue') return payload([{ ...indent, stage: url.searchParams.get('stage') || 'Department', status: `${url.searchParams.get('stage') || 'Department'} Pending Level 1`, currentlevel: 1 }]);
 if (endpoint.includes('audit')) return payload([{ _id: id(90), ...indent, action: 'Submit Indent', useremail: user.email, username: user.name, comments: 'Demonstration audit event', timeofactivity: '2026-12-15T04:30:00Z' }]);
 if (endpoint === 'vendors') return payload(vendors);
 if (endpoint === 'rfps') return payload([rfp]);
 if (endpoint === 'rfp-approval-queue') return payload([{ ...rfp, stage: 'RFP', status: 'RFP Pending Level 1', currentlevel: 1 }]);
 if (endpoint === 'rfp-vendor-assignments') return payload(vendors.map((v, i) => ({ _id: id(100 + i), rfp: rfp._id, rfpid: rfp.rfpid, vendorname: v.companyname, vendorusername: v.username, status: 'Assigned' })));
 if (endpoint === 'vendor-portal-profile') return payload({ vendor: vendors[0], signatories: [] });
 if (endpoint === 'vendor-assigned-rfps') return payload([{ ...rfp, submission: null }]);
 if (endpoint === 'rfp-submissions') return payload(bids);
 if (endpoint === 'purchase-orders') return payload([po]);
 if (endpoint === 'po-approval-queue') return payload([{ ...po, stage: 'PurchaseOrder', status: 'PurchaseOrder Pending Level 1', currentlevel: 1 }]);
 if (endpoint === 'delivery-schedules') return payload([delivery]);
 if (endpoint === 'invoices') return payload([invoice]);
 if (endpoint === 'invoice-approval-queue') return payload([{ ...invoice, stage: 'FinancePayment', status: 'FinancePayment Pending Level 1', currentlevel: 1 }]);
 if (endpoint === 'invoice-approval-context') return payload({ invoice, po, rfp, submission: bids[0], schedules: [delivery], institution: { institutionname: 'DEMONSTRATION INSTITUTION' } });
 return payload([]);
}
const shots = [
 ['01-workflow','/purchasenewdepartmentworkflow','Department indent workflow'], ['02-store','/purchasenewstores','Store description'], ['03-items','/purchasenewitemmaster','Item master'], ['04-store-users','/purchasenewstoreusers','Store user assignment'],
 ['05-indent','/purchasenewindent','Create indent'], ['06-approval','/purchasenewdepartmentapproval','Department indent approval'], ['07-allotment','/purchasenewassignedstoreindents','Store indents'], ['08-officer','/purchasenewcategoryofficer','Category purchase officer'],
 ['09-workbench','/purchasenewofficerworkbench','Purchase officer workbench'], ['10-rfp-form','/purchasenewofficerworkbench','Create RFP'], ['11-rfp-approval','/purchasenewrfpapproval','RFP approval'], ['12-vendor','/purchasenewvendor','Vendor master'], ['13-assignment','/purchasenewrfpvendorassignment','Vendor RFP assignment'],
 ['14-vendor-login','/purchase-new-vendor-login','Vendor Login'], ['15-bid','/purchase-new-vendor-rfps','Assigned RFPs'], ['16-comparison','/purchasenewvendorcomparison','Vendor Bid Comparison'], ['17-po-approval','/purchasenewpoapproval','PO approval'],
 ['18-delivery','/purchase-new-vendor-deliveries','Delivery schedules'], ['19-quality','/purchasenewquality','Purchase Quality'], ['20-invoice','/purchase-new-vendor-invoices','Invoices'], ['21-finance','/purchasenewinvoiceapproval','Invoice approval'], ['22-payment','/purchasenewinvoicepayment','Invoice Payment'], ['23-aging','/purchasenewinvoiceaging','Invoice Aging'], ['24-audit','/purchasenewindentauditlog','Indent audit log']
];
(async () => {
 const browser = await chromium.launch({ channel: 'chrome', headless: true });
 const page = await browser.newPage({ viewport: { width: 1120, height: 800 }, deviceScaleFactor: 1.5 });
 const errors = []; let current = '';
 page.on('pageerror', e => errors.push({ current, error: e.message }));
 await page.addInitScript(({ user, vendor }) => { sessionStorage.setItem('campusGlobal1Session', JSON.stringify({ ...user, user: user.email, role: 'Sysadmin', colid: 30, token: 'documentation-preview', institution: 'DEMONSTRATION INSTITUTION' })); localStorage.setItem('purchaseNewVendor', JSON.stringify({ ...vendor, colid: 30 })); }, { user, vendor: vendors[0] });
 await page.route('**/api/**', route => route.fulfill({ json: response(new URL(route.request().url()), current) }));
 const results = [];
 try {
  await page.goto(`${base}${shots[0][1]}?embedded=1`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.getByText('Department indent workflow', { exact: true }).first().waitFor({ timeout: 120000 });
  for (const [name, route, label] of shots) {
   if (process.env.MANUAL_SHOTS && !process.env.MANUAL_SHOTS.split(',').includes(name)) continue;
   current = route;
   if (new URL(page.url()).pathname !== route) await page.evaluate(route => { history.pushState({}, '', `${route}?embedded=1`); dispatchEvent(new PopStateEvent('popstate')); }, route);
   await page.waitForFunction(() => document.body.innerText.trim().length > 150, { timeout: 60000 });
   await page.waitForTimeout(1800);
   // Exercise local selectors only; all data requests are intercepted above.
   if (name === '05-indent') { const category = page.getByRole('combobox', { name: 'Category', exact: true }); if (await category.count()) { await category.click(); await page.getByRole('option').filter({ hasText: item.category }).first().click(); } }
   if (name === '07-allotment') { const tab = page.getByRole('tab', { name: 'Approved', exact: true }); if (await tab.count()) await tab.click(); }
   if (name === '10-rfp-form') { await page.getByLabel('RFP title', { exact: true }).fill(rfp.title); await page.getByLabel('RFP title', { exact: true }).evaluate(el => el.scrollIntoView({block:'start'})); }
   if (name === '15-bid') await page.getByRole('row').filter({ hasText: rfp.rfpid }).first().click();
   if (['16-comparison','18-delivery','19-quality','20-invoice'].includes(name)) {
    const combo = page.getByRole('combobox', { name: name === '16-comparison' ? 'RFP' : name === '18-delivery' ? 'Purchase order' : 'PO', exact: true });
    if (await combo.count()) { await combo.click(); await page.getByRole('option').filter({ hasText: name === '16-comparison' ? rfp.rfpid : po.poid }).first().click(); }
    if (name === '16-comparison') await page.getByRole('button', { name: 'Load', exact: true }).click();
    if (name === '20-invoice') await page.getByRole('button', { name: 'Load accepted items', exact: true }).click();
   }
   if (name === '22-payment') { await page.getByRole('row').filter({ hasText: invoice.invoiceid }).first().click(); await page.getByText('Create payment voucher', { exact: true }).first().evaluate(el => el.scrollIntoView({block:'start'})); }
   if (['10-rfp-form','22-payment'].includes(name)) await page.evaluate(() => window.scrollBy(0, -100));
   await page.waitForTimeout(350);
   await page.screenshot({ path: path.join(out, `${name}.png`) });
   results.push({ name, route, label }); console.log('Captured', name);
  }
 } finally { await browser.close(); }
 const manifest = path.join(out, 'capture-manifest.json');
 const previous = process.env.MANUAL_SHOTS && fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')).captured : [];
 fs.writeFileSync(manifest, JSON.stringify({ captured: [...new Map([...previous, ...results].map(r => [r.name,r])).values()], errors, data: 'Demonstration fixtures; actual application screens; no production reads or writes' }, null, 2));
 console.log('Page errors', errors);
})().catch(e => { console.error(e); process.exit(1); });
