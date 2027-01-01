import React from "react";
import HelpGuide from "./HelpGuide";

// The text of the help guides. Flowcharts and sample data of each topic are in src/help/flows; HelpGuide.jsx draws the page.
const menuManagementSections = [
  {
    title: "Menu Access Control",
    summary: "Control which roles can see which pages, including multi-select page assignment and role-based menu visibility.",
    workflow: [
      "Open Menu access control and select one page, multiple pages, or Select all.",
      "Select one or multiple roles using the checkbox dropdown.",
      "Submit to create one access row per page and role combination.",
      "Use dynamic filters to review access by role, group, page name, or route.",
      "Use bulk delete only after confirming that the target roles still retain dashboard, logout, profile, and help access."
    ],
    useCases: [
      "Onboard a new role such as Counselor, Warden, Librarian, Purchase Officer, or Exam Cell.",
      "Hide sensitive workflows like finance approval, marks processing, or profile approval from operational roles.",
      "Create additional access during admission drives, exams, audits, or recruitment campaigns."
    ],
    controls: [
      "Keep admin access to Menu access control available to at least two trusted users.",
      "Review menus after adding a new page so that the intended role can actually reach it.",
      "Avoid duplicate page-role entries because they make audit review harder."
    ],
    links: [["/menuaccesscontrol", "Menu access control"], ["/programwiseaccess", "Programwise access"], ["/studentmenumanagement", "Student menu management"]]
  },
  {
    title: "Role And Program Specific Menus",
    summary: "Use programwise access and student menu management to personalize what users see after login.",
    workflow: [
      "Assign users to one or more programs from Programwise access.",
      "For student menus, choose academic year, program, program code, groups, and menu items.",
      "Use custom group names where the student-facing label should differ from the default ERP group.",
      "Validate by logging in as a test user for the target role or student program.",
      "Keep Help and Profile links available so users can self-serve basic navigation and compliance steps."
    ],
    useCases: [
      "Give program coordinators access only to their program's fee and admission reports.",
      "Expose different student menus for undergraduate, postgraduate, school, resident, or diploma programs.",
      "Simplify the student interface during exam registration or fee payment periods."
    ],
    controls: [
      "Programwise reports should respect the access rows before showing financial details.",
      "Student menu customizations should not duplicate the same route twice.",
      "When no custom student structure exists, the default student menu remains the fallback."
    ],
    links: [["/programwiseaccess", "Programwise access"], ["/studentmenumanagement", "Student menu management"], ["/menusearch", "Menu search"]]
  }
];

const feesSections = [
  {
    title: "Fees Dashboard Admin (Fee Structures, Fees Date Setup, Fees from Ledger)",
    summary: "One drill-down screen with three boxes. Fees setup builds fee structures (fee category, fee item, amount) and assigns them to academic years, programs, semesters, categories and quotas; assigning writes rows into Fee configuration regulation with the structure name and id. Fees date setup sets the payment window and late-fine ranges. Fee collection > Counter fee > Fees from ledger collects at the counter, creating the semester ledger first when it does not exist and adding the late fine.",
    workflow: [
      "Before you start: fill Fee category master, Fee item master and Quota master (Fee configuration new), Program master for the academic year, and Program semester for each program.",
      "Open Dashboard > Fees dashboard admin and choose the academic year in the header.",
      "Click Fees setup. Seven cards appear: Structurewise, Programwise, Assign structure advanced, Quotas and categories, Application fee, Entrance test fee and Provisional admission fee. The last three are for applicants: click one, then Add fee, choose the academic year and one or many programs, enter the amount and save. Example: 2026-27, BBA and BCA, application fee 500. See Help > Admission help > Admission Fees.",
      "Structurewise > New fee structure: enter a name, then one row per fee item with its fee category and amount. Add fee item adds rows; the total and per-category subtotals update as you type. Save structure.",
      "Click a structure card. The Fee structure card shows its items and total (click it to edit). The Assigned programs card shows how many programs, program-semesters and academic years use it.",
      "Click Assigned programs: choose the academic year, one or more programs (program codes fill in automatically, All selects every program), the semesters (taken from those programs' Program semester setup), one or more categories and the quota.",
      "Read the preview: how many program-semesters will be added, already use this structure, or use another structure. If some use another structure, tick Replace to move them to this one.",
      "Press Assign structure. Fee rows are created for every program x semester x category with the chosen quota.",
      "Programwise shows every program of the year: which semesters, categories and quotas have a structure, and programs with no fees. Click a program to see or remove its assignments.",
      "Editing a structure updates the fee rows of every program it is assigned to. Removing an assignment deletes its fee rows.",
      "Assigned rows appear in Fee configuration regulation with the Fee Structure and Fee Structure ID columns. Their approval status is kept when the structure is edited or re-assigned.",
      "Fees date setup: click the box, then New fees date setup. Choose the academic year, programs (codes fill in), semesters, the payment start date and the last date to pay without fine.",
      "Add fine ranges: From and To dates after the last date, an amount, and Flat or Per day. Use Try a payment date to see the fine for any day. Save applies the same dates to every chosen program-semester (existing ones are replaced).",
      "Fine rule: each range charges its own days, and the ranges add up. Flat = its amount, added once when the range starts. Per day = its amount x the days in that range. Days are counted from the last date to pay. A gap continues the range before it. After the last range ends, it continues until the payment date.",
      "Fee collection > Counter fee > Fees from ledger: add student filters (any student field), press Search students and pick a student. Academic year, program and semester fill in from the student; change them if needed. Choose the receipt date and press Load fees.",
      "If the student has no ledger for that academic year, program code and semester, Match fees on is shown. Year, program and semester always match. Turn Gender and Quota on or off, check the fees, total and due date, then click Create ledger. Without Quota, the fee meant for all quotas is used. The due date is the last date in Fees date setup, or empty if none is set.",
      "If the receipt date is after the last date to pay and something is still due, the late fine is added as a Late payment fine ledger row (updated if the date changes, removed if nothing else is due).",
      "Tick the items to collect, adjust Receiving amounts or use Apply payment amount, choose the payment mode (Cash needs denominations confirmed), add remarks and press Collect. Payment, cheque handling and the receipt are the same as Counter Fee 4a.",
      "QR code payment: choose QR code as the payment mode, pick the gateway (Cashfree, Easebuzz or ICICI) and how long the code is valid, then press Create QR code. The student scans it, sees the amount and pays by any method the gateway offers.",
      "When the gateway confirms the payment, the ledger is updated and the receipt opens by itself. The student also sees the receipt on the phone and can download it. QR payments (in the Payment box) lists every code with its status.",
      "Receipt: after any payment, use Download receipt for a PDF or Print. The Fee group, Semester and Address buttons show or hide those details.",
      "Fees reports > Receipt search: type a name, reg no, receipt no, reference, cheque no, phone or email. Add search field narrows by program, fee item, payment mode, collector and more. Click a receipt to view, print or download it.",
      "Credit ledger (Fees dashboard admin > Credit ledger, ?view=credit): keeps ad hoc and advance money of a student apart from the fees ledger. Collect ad hoc fee: pick the student, enter academic year, program, semester, fee category, fee item, amount and date, choose the payment mode or QR code, then collect. A receipt opens by itself.",
      "Counter fee with credit (?view=ledger-credit): the same as Fees from ledger, but the student's credit is taken off first. Change Use for this payment to use less, then collect the rest. If the credit covers everything, press Use credit. One receipt is made for the money and one for the credit.",
      "Credit report (?view=credit-report): search, choose a status, or press Add filter for any field such as program, fee item or payment mode. Export to Excel or print. Click a credit to see where it was used, confirm a cleared cheque or cancel it.",
      "Upload from Excel on the Credit ledger screen adds credits received earlier. The template has sample rows. No receipts are made for uploaded rows.",
      "Fees receipt settings opens inside the dashboard (?view=receipt-settings). The separate page has a Back to Fees dashboard admin button.",
      "Counter fee with credit is inside Fee collection > Counter fee, not on the first screen.",
      "Miscellaneous fees (Fee collection > Counter fee > Miscellaneous fees, ?view=misc). From students: find the student, add one or more fees with quantity and amount, choose the payment mode and collect. Each fee is saved as fully paid in the student ledger and one receipt is made.",
      "Miscellaneous fees > From non students (?view=misc-nonstudents): type the name, mobile and other details. The person is added to the user master as a student with the payment. If the reg no is blank, one is made. Someone who is already in the user master is refused: collect from them under From students.",
      "Miscellaneous fees report (?view=misc-report): search, dates, Add filter on any field, totals, charts, cards or list, Excel and print. Both collection screens also have Upload from Excel with a sample template.",
      "Refund and cancellation > Fees refund (?view=refund). First add a Refund workflow with one or more approval levels (All, Sysadmin or Admin role only). Then Initiate fee refund: pick a student and enter how much to refund for each paid fee, with a reason.",
      "Approve fee refund (?view=refund-approve): the approver of the current level can approve, lower an amount or reject. After the last level open Pay refund (?view=refund-pay), record the date, mode, reference or cheque, or the notes given for cash, and save. A refund receipt is made. No money is sent by the software.",
      "A refund does not change the paid amount or balance of the fee. The refunded amount is recorded beside them in the student ledger. Fee refund report (?view=refund-report) lists every refund with filters, charts, Excel and print.",
      "Refund and cancellation > Receipt cancellation (?view=cancel-receipts): find receipts with any filter, tick one or more, press Cancel receipts and write the reason. The paid amount goes down and the balance goes up in the student ledger. This cannot be undone.",
      "PDC > Accept cheques (?view=pdc-new): pick a student. Unpaid ledger fees and the fee structure of the chosen semesters show with totals. Enter each cheque with its bank, date and amount, and choose the fees it pays (Fill automatically spreads the amount). One cheque can pay several fees. A PDC receipt is made and the ledger does not change.",
      "PDC report (?view=pdc-report): open a cheque and press Mark as realised once the bank has cleared it. The student ledger is updated and a fees receipt is made. Use Bounced or Returned for the others, or Change while it is pending.",
      "PDC alerts (?view=pdc-alerts): pending cheques dated today, tomorrow and the next two days, and those whose date has passed. A popup also reminds you once a day when you open the dashboard.",
      "Refund and cancellation > Admission cancellation > Cancel an admission (?view=admission-new): find the student. Every fee they paid is loaded. Enter the refund for each fee, or use Full refund, 90%, 80%, 50% or No refund. What is not refunded is kept as administrative charges. Choose the refund mode and date, write the reason, review and confirm.",
      "After an admission cancellation the student is inactive with the status Admission Cancelled. The student ledger does not change, and the software does not send money. It cannot be undone on this screen. A cancellation receipt can be printed or saved as PDF.",
      "Admission cancellation report (?view=admission-report): the same figures as Cancelled students report, with any filter, dates, charts, fee item details, Excel and print. Cancellations made on the original page are included.",
      "Program transfer > Transfer program (?view=transfer-new): find the student. The present fees are loaded. Choose the new academic year, program and semester, and the new fee structure is loaded. Enter how much of the paid money to carry forward, write the reason, review and confirm.",
      "After a program transfer the carried amount is in the credit ledger, the rest is noted as administrative fees, the balance of the old fees is 0, and the student has the new program, program code, semester and academic year. If the switch is on, the new fees are added to the ledger. A transfer receipt is made. This cannot be undone.",
      "To use the carried amount, open Fee collection > Counter fee > Counter fee with credit, or press Collect new fees with credit after the transfer.",
      "Program transfer report (?view=transfer-report): every transfer with old and new program, total paid, carried forward, administrative fees and old balance removed, with filters, charts, Excel and print.",
      "Admission cancellation and Program transfer both have Upload from Excel with a sample template. For cancellation use one row for each fee to refund, or one row without a fee item for no refund. For transfer use one row for each student.",
      "Scholarships and concessions (?view=awards) is a card on the first screen. A scholarship is added to the credit ledger of the student. A concession lowers one fee item in the student ledger.",
      "Scholarships > Add scholarship: write the name, choose the academic year, and if needed the program (the code fills in), category and gender. Leave them blank for everyone. Enter the amount.",
      "Concessions > Add concession: the same choices, with the semester, the fee item and a percent or an amount. If the student has no ledger for that semester, it is created from the fee structure first.",
      "Existing students switch: when you save, every matching student gets it, with a progress bar. New students switch: the admission officer is asked to apply it at each new admission. If both are off, you give it by hand.",
      "Students who match later are counted as not given on the card. Click Give to students, check the list, and give it to them.",
      "One student (?view=award-student): find the student, see what fits them and click Give. Open an award to print its grant letter or cancel it.",
      "Grant letters (?view=award-letters): change the heading, wording and who signs. Letters can be downloaded or printed after giving, from the report, or from One student.",
      "Scholarship report and Concession report: filters on any field, dates, totals, charts, Excel and print. Click a row to open its letter or cancel it.",
      "Upload scholarships or Upload concessions adds many from Excel. Upload students gives them to a list of reg nos. Each has its own template with sample rows.",
      "Student login > Fees payment > Pay fees online 2 with credit, or Pay fees Cashfree with credit: the student sees fees that are due today or earlier, uses unused credit, and pays the rest online. If there is no ledger, it is created from the fee structure once the last date in Fees date setup has come.",
      "Credit chosen by a student is held while the payment is open and marked as used when it is complete. If the payment is cancelled or expires, the credit is free again.",
      "Problem: A fee shows less under Can refund than was paid: part was refunded already, or a refund request is open for it.",
      "Problem: A student cannot be transferred because of a refund, post-dated cheque, QR payment or cheque: finish or cancel that item first, then load the student again.",
      "Problem: The new program is not in the list: add it in Program master for the chosen academic year. The present program of the student is not listed.",
      "Problem: No new fees show in Program transfer: no fee is set up for that program and semester that fits the category, quota, gender and regulation of the student. Assign a fee structure, or transfer first and add the fees later.",
      "Problem: The student ledger changed, load the student again: someone took a payment or changed a fee while the screen was open.",
      "Problem: A receipt cannot be cancelled after a program transfer: the old fees are closed and their money is already carried forward or kept.",
      "Problem: A scholarship or concession says it overlaps: another active one covers the same students. Correct one of them, or click Save anyway if students may get both.",
      "Problem: A scholarship or concession cannot be cancelled: its credit is already used, or the fee was changed after it was given.",
      "Problem: No fee matches when a ledger is created: check the category, gender and quota of the student and of the fee structure, or turn off Gender or Quota under Match fees on.",
      "Problem: A student sees no fees to pay: the last date in Fees date setup has not come, no dates are set, or the student's academic year, program code or semester is missing.",
      "Assign structure advanced (Fees setup > Assign structure advanced, ?view=assign-advanced): a fee structure for an admission year as well as academic year, program, semester, category and quota. Click Assign structure and choose the structure, one or more admission years, the academic year, programs (codes fill in), semesters, categories and quotas.",
      "The preview shows how many combinations are new and how many already use another structure. Tick Replace to move those, then click Assign. Upload from Excel adds many at once; the template has sample rows. Use the filters, Excel or Print preview to check the list.",
      "Advanced fee collection (Fee collection > Counter fee > Advanced fee collection, ?view=ledger-advanced): pick the student, check academic year, program and semester, and press Load fees. If there is no ledger, Match on shows admission year, academic year, program, semester, category and quota, all ticked. Click one to leave it out.",
      "If one structure matches it is chosen for you. If several match, choose one card. Check the fees and the due date, then click Create ledger. Collect as in Counter fee with credit: the student's credit is taken off first.",
      "Cheque in Advanced fee collection: the receipt opens at once, marked Cheque received, subject to realisation. The cheque waits in the cheque account and the student ledger does not change until it is accepted in Cheque reconciliation. Cheques waiting for realisation lists these receipts, to print again.",
      "Admission year on the receipt: open Fees receipt settings > Admission year, switch it on, change the heading if needed and save. It prints on every fees receipt of a student who has an admission year.",
      "Quotas and categories (Fees setup > Quotas and categories, ?view=fee-lists): the choices of the Quota and Category dropdowns. Click Add quota or Add category and type one or more names, separated by commas. Example: Management, NRI. Use the switch to hide a name from the dropdown, the pencil to edit it, or Upload from Excel for many.",
      "While assigning a structure: click Add quota or Add category beside the dropdown. The new name is saved, added to the list and chosen at once. This works in Assigned programs and in Assign structure advanced.",
      "Where the lists are kept: quotas are saved in Quota master and categories in Category master, so the student form, uploads and fee collection use the same names. General, SC, ST and OBC are always in the category list.",
      "Problem: A quota or category cannot be renamed or deleted: students or fee structures use it. Switch it off to hide it from the dropdown.",
      "Problem: A student has a quota or category that is not in the dropdown: open Quotas and categories and click the name in the yellow box to add it.",
      "Problem: No structure in Assign structure advanced matches: untick a detail that differs, or add the assignment in Fees setup. Structures assigned with the usual Assigned programs card are not used here.",
      "Problem: This student has no admission year, category or quota: add it in User management dashboard, or untick it under Match on.",
      "Problem: The ledger was not created from the new structure: a ledger already existed for that academic year, program and semester, so it is used as it is.",
      "Cheque at any fee counter (Counter fee, Counter fee with credit, Advanced fee collection, Miscellaneous fees and Extra fees payment): enter the bank, cheque number and cheque date. A receipt marked Cheque received, subject to realisation opens at once. The cheque waits in Cheque reconciliation and the student ledger does not change.",
      "UPI at the fee counters: enter the UPI reference, and if known the Source bank (from which bank it was paid) and Receiver bank (into which bank it came). Both are saved with the payment details.",
      "Cheque reconciliation (?view=cheques) is a card on the first screen, with two cards inside: Cheques held and Bank reconciliation. Deposit reminders below them sort the waiting cheques by cheque date: passed, today, tomorrow and later. A popup also reminds you once a day when you open the dashboard.",
      "Cheques held (?view=cheques-held): search and filter every cheque by student, bank, cheque number, fee, status or date, with charts, Excel and print. Click a cheque to see its fees and history. Use Mark as deposited when it goes to the bank, Correct details to change the bank, number or date, and Bounced or Returned with a reason. Select cheques works on many at once.",
      "Accept as realised: use it when the bank has cleared a cheque. Enter the date and save. The student ledger is updated and the final fees receipt is made. Debit and credit accounts are optional, for a journal entry.",
      "Bank reconciliation (?view=cheques-bank): download the template or use the Excel file of your bank with its headings in the first row, and choose the file. A row is Matched when cheque number, bank and amount are the same. Check bank means the number and amount are the same but the bank is different or missing: tick it only if it is right. Click Post, check the total and confirm.",
      "Problem: A statement row says Not found: the cheque number is not in Cheques held. Compare it with the cheque and use Correct details if it was typed wrongly. A post-dated cheque is marked as realised in the PDC report instead.",
      "Problem: A statement row says Amount differs or Several match: open Cheques held, find the cheque number, check it with the student and accept the right one by hand.",
      "Problem: A cheque was accepted by mistake: cancel its fees receipt in Refund and cancellation > Receipt cancellation. The ledger goes back and the cheque waits again in Cheques held.",
      "Problem: The fee was already paid when the cheque cleared: the amount above the balance goes to the credit ledger of the student, to be used for another fee.",
      "Ledger mapping (?view=ledger-mapping, a card on the first screen): sends each fee payment to two accounting ledgers. The ledger of the payment mode is debited and the ledger of the fee head is credited. The ledgers are the Chart of accounts of Financial Accounting Dashboard.",
      "Map ledgers > All programs: choose the ledger of each fee head and each payment mode once. They are used for every program that has no ledger of its own. Click + beside a line to add a new ledger. Click Save mapping.",
      "Map ledgers > open a program: choose a ledger only where this program is different. An empty line uses the one of All programs. Copy to other programs copies the saved mapping. Mode for one fee head is for a case such as hostel fee by UPI going to the hostel bank account.",
      "Not mapped: shows program by program which fee heads and payment modes have no ledger. Tick many, click Choose the ledger, and save it for these programs or for all programs. Excel and Print preview are above the list.",
      "Upload from Excel (Map ledgers): one row for each fee head or payment mode, with the ledger code. The template has sample rows. Write All programs, or leave Program Code empty, for every program.",
      "Analyse and post: choose the financial year, dates and, if needed, programs and payment modes, then click Analyse. Payments shows each payment with its debit and credit ledger. Entries shows the vouchers, Ledger totals the sum for each ledger, and Not mapped what is still missing. Click Post and confirm.",
      "Posting history: every posting with its voucher numbers. Undo removes the latest one, for example after a wrong mapping. The vouchers also show in the reports of Financial Accounting Dashboard.",
      "Problem: A payment says Not mapped: click Map under the Not mapped tab, choose the ledger and save. The payments are analysed again.",
      "Problem: A payment says Check: read the note. Usually the amount, concession, paid and balance of the fee do not agree, or the paid date is missing. Correct the fee in the student ledger and analyse again.",
      "Problem: The mapping was changed but an old part payment still uses the first ledger: a fee keeps its first ledger once it is posted. Undo that posting first, then post again.",
      "Problem: The credit ledger shown is a receivable ledger and not the mapped one: this fee was already charged in Financial Accounting Dashboard > Fees mapping, so the payment clears the receivable. A payment is never posted twice, whichever screen is used.",
      "Accounting entries at the time of payment: in Advanced fee collection the payment is added to the accounting ledgers at once when its ledgers are mapped. The ledger of the payment mode is debited and the ledger of the fee head is credited.",
      "Which mapping is used: Ledger mapping of Fees dashboard admin comes first. A fee not mapped there uses the fees mapping of Financial Accounting Dashboard. If neither has it, the payment is still saved and the screen says which fee was not added.",
      "After you collect, a box on the screen shows the voucher number and its ledgers. The voucher also has the student and the receipt number, and is listed in Ledger mapping > Posting history as Advanced fee collection.",
      "QR payment: the entry is made when the payment is received. Cheque: the entry is made when the cheque is realised in Cheque reconciliation. Credit used for a fee needs a ledger for the payment mode Credit ledger.",
      "Problem: The box says Not added to the accounts. Map the fee head or payment mode in Ledger mapping, then open Analyse and post, choose the date and post it. A payment is never posted twice.",
      "Problem: A receipt was cancelled after its entry was made. Open Analyse and post for that date: the entry that takes it back is listed there.",
      "Give a new last date to students who already have a ledger: open Fees date setup, click the program-semester card and click Apply to existing students (Save and apply to existing students if you have just changed a date). The popup lists the unpaid student ledger entries of that academic year, program code and semester. Click a fee item to leave it out, untick a student to leave them out, download Excel if you want to keep the old dates, then click Apply due date and Yes, change due dates. Only the due date changes, and only where the balance is more than 0."
    ],
    screens: [
      "Header: academic year selector and totals (structures, programs with fees, program-semesters, programs without fees).",
      "Fees setup box: structures, active structures, program-semesters assigned and programs without fees for the year.",
      "Structure card: total amount, fee categories, fee items, programs, program-semesters and academic years. Inactive structures are greyed.",
      "Fee structure editor: name, description, Active switch, fee item rows (fee category, fee item, amount), live total. Save stays disabled until every row is complete and no fee item repeats.",
      "Assign popup: academic year, programs, semesters, category chips, quota, preview counts, Replace option and the Currently assigned list (tick rows and Remove).",
      "Program card: semesters, structures and assignments, or an amber No fee structure assigned warning.",
      "Fees date setup card: program, semester, payment window, a timeline (green = pay without fine, red = fine ranges), fine chips and a status: Upcoming, Open, Fine applies or Closed.",
      "Fees from ledger: student finder on the left; student header with category, quota and gender; academic year, program, semester and receipt date; banners for ledger created / existing ledger / no fees and the late fine; totals; fee table (fine row in amber); payment panel; receipt popup.",
      "Fees reports block: two sections, Fees from ledger (14 reports) and Fees without ledger (Pending fees report).",
      "Fees receipt settings (menu Fees > Fees receipt settings, /fee-receipt-settings, also a card on Fees dashboard admin and in Fees reports): four cards. Columns of the Counter fee receipt and of the Fees Receipt page (show, hide, rename, move, Original columns), Terms and conditions (printed at the end of every receipt), and Receipt number (format, digits, when it starts again, next number). A live preview shows the receipt.",
      "Receipts of admission fees: the last three cards of Fees receipt settings are Application fee receipt, Entrance test fee receipt and Provisional admission fee receipt. Click one and choose Use the Fees receipt settings, or Own settings for its own heading, columns, terms, admission year and running number. Example: the entrance test fee receipt with the heading Entrance test receipt, the terms Bring this receipt and an ID card, and the number ENT/{FY}/{NO}. With shared settings, admission receipts take the next number of the fees receipts.",
      "Problem: This format is already used. Each receipt needs its own format, so add letters such as APP, ENT or PRO. Problem: an admission receipt has the older number. The number is given at the time of payment.",
      "Receipt number format: type your own letters and add parts such as {NO} running number, {FY} financial year, {YYYY} year, {MM} month or {PROGRAM} program code, for example RCPT/{FY}/{NO}. If the number starts again every year, the year must be in the format. Receipts already made keep their number.",
      "Problem: the new receipt number is not printed. Only counter fee receipts made after the format was switched on have it; older ones show the transaction ID. Problem: a column is missing on a receipt. Open Fees receipt settings and switch it on, or choose Original columns.",
      "Receipt search (Fees reports > Receipt search, /fees-dashboard-admin?view=reports-receipts): counter fee receipts of every year as cards or a list, with totals, payment modes, Excel and print. Cancelled receipts are marked in red and left out of the received total.",
      "QR popup: amount, QR code, time left, live status, Copy payment link, Print and Cancel QR code. You can close it and keep working; the code stays valid.",
      "Pending fees report (Fees reports > Fees without ledger): past due ledger balances of every year, plus the full amount of each fee in the fee structure for the student's current semester that is not in their ledger. Student cards, student wise total and student and item wise views; Export has all three layouts for Excel and for Print or PDF.",
      "Pending fees report options: Fees to show (all, In ledger, Not in ledger), Fees not in ledger (due and upcoming, or past due only) and Also check the previous semester of this year.",
      "Every report: filters at the top (More filters opens the rest), summary cards, charts, a searchable list, Excel and Print preview. Click a bar to see only that one; click the x on a chip to remove a filter.",
      "Student ledger reports: Student ledger master (all entries, bulk delete, Excel upload), Student ledger CRUD (pick a student, then their entries), Student ledger adjustment (concession with a reason) and Student ledger analytics.",
      "Collection reports: Fees pivot 2, Paid date ledger analytics, Fees paid report 2, Daily fee collection student wise and user wise, Programwise fees report.",
      "Dues and configuration reports: Partial fee paid report, Pending fees 3, Fees model report, Fees item report.",
      "Upload ledger entries: download the template, replace the two SAMPLE rows, choose the file. Rows with a problem are listed with their Excel row number and skipped."
    ],
    useCases: [
      "Keep one structure for General students and a lower one for SC/ST, assigned to the same programs and semesters.",
      "Charge management-quota students a different structure from government-quota students.",
      "Spot programs that have no fees for the new academic year before admissions open."
    ],
    controls: [
      "Every structure, assignment and fee row is limited to your institution.",
      "Each academic year + program + semester + category + quota uses only one structure; moving it needs Replace.",
      "A structure that is still assigned cannot be deleted; an inactive structure cannot be assigned.",
      "Fee rows already used in a student ledger are never deleted; they stay when a structure is edited or unassigned.",
      "Changing ledger entries in Fees reports also needs the matching original page in Menu access (/studentledgermaster, /studentledgercrud or /studentledgeradjustment); without it the screens are view only.",
      "Ledger entries with a payment cannot be deleted. Every add, edit, upload, concession and delete is kept in the Change log.",
      "Paid plus concession can never be more than the amount; balance is worked out for you.",
      "A credit can be used once only. When nothing is left it is marked Utilized. Cancelling the receipt of a payment made with credit gives the credit back.",
      "A provisional admission fee paid online is also added to the credit ledger, besides its usual record. It can be used once the student or lead has the same email and phone.",
      "Credit receipts and adjustments are not counted as new money in the collection reports, because the money was counted when it was received."
    ],
    troubleshooting: [
      "Page says you have no access: grant /fees-dashboard-admin in Menu access to your role (All and Sysadmin always have it).",
      "Pending fees report shows a fee as Not in ledger although it was paid: the ledger entry must have the same academic year, semester, fee group and fee item as the fee structure, or be created from it. Correct the names in Student ledger master.",
      "A student or fee is missing from the Pending fees report: click View details in the yellow message. It lists students without a fee structure, with a missing category or quota, or without a registration number. Ledger entries that are not past due are not shown.",
      "No academic years or programs: programs come from Program master for the chosen year. Add programs for that year.",
      "No semesters to pick: choose programs first; semesters come from Program semester for those programs. Set them up in Fee configuration new.",
      "Quota list empty: add quotas in Quota master.",
      "Fee category or item not suggested: add it in Fee category master or Fee item master, or type it in the editor.",
      "Assign button disabled: complete every field; if the preview shows rows using another structure, tick Replace.",
      "Structure cannot be assigned: it is Inactive. Edit it and switch Active on.",
      "Delete is disabled: remove the structure's assignments first.",
      "Some fee rows were kept after removing: they are already in student ledgers, so they are kept for accounting.",
      "Students or leads are not charged: their category (General/SC/ST/OBC) or quota must match the assignment; then apply fees to students as usual.",
      "Errors after installing: restart the backend so the new fee structure API is loaded.",
      "No semesters in Fees date setup: choose programs first; semesters come from Program semester for those programs.",
      "Apply to existing students shows no entries: nothing unpaid matches. Check the academic year, program code and semester in the student ledger. Semester 1, Sem 1 and 1 are treated as the same.",
      "Apply due date cannot be clicked: the selected entries already have this due date, or every student or fee item is left out.",
      "Fine range will not save: it must start after the last date to pay, end on or after its start, have an amount above 0, and not overlap another range.",
      "Fees from ledger shows No ledger and no matching fees: no fee row for that year, program code and semester matches the student's category / quota / gender. Assign a structure for that category and quota, or correct the student's category or quota.",
      "No late fine added: there is no fees date setup for that program-semester, the receipt date is within the window, no fine range has started yet, or nothing else is due.",
      "Fine looks too high: the fines of all the ranges reached so far are added together, and a Per day fine keeps growing until the student pays. Use Try a payment date to see the fine slab by slab. Use Flat in the last range for a fine that does not grow.",
      "Existing ledger but an item is missing: when a ledger already exists nothing new is created. Apply the missing fee with Fee application.",
      "Collect button disabled for Cash: confirm the cash denominations first.",
      "No payment gateway is active: turn on an Easebuzz or ICICI configuration, or a Cashfree configuration with scope Client.",
      "The phone cannot open the QR code: the app was open on localhost. Open the app on its live address and create a new code.",
      "Student paid by QR but no receipt: open QR payments and click the payment, then Check now or Check if it was paid.",
      "QR payment says Needs checking: the money was received, but the fee was paid another way meanwhile or the amount differs. Correct the ledger and press Try to make the receipt again, or refund it in the gateway portal and close it with a note.",
      "ICICI says the status check has not confirmed: look up the payment in the ICICI portal before collecting again.",
      "PDF receipt has no logo: the logo storage does not allow copying. Use Print and choose Save as PDF.",
      "Receipt search does not find a receipt: choose All dates and remove filters. Payments made only on the online fee pages have no counter receipt. A cheque not yet realised is under Cheque reconciliation > Cheques held.",
      "Cheque collected but balance unchanged: the cheque waits in Cheque reconciliation. Accept it there, or match it with the bank statement.",
      "A fees report shows Nothing found: collection reports open on this month. Choose All dates or a longer period, or remove a filter.",
      "Pending fees 3 shows nothing: choose academic year, program, semester and fee item. Only entries with a balance and a due date before today are listed.",
      "Programwise fees report says no programs are assigned: add your email and programs in Programwise access.",
      "A yellow note says only the first 15,000 rows are shown: totals and charts are complete, but add a filter to see or export the other rows.",
      "No Add, Edit or Save button on a ledger screen: grant the original page named in the blue note in Menu access.",
      "Ledger entry will not save: correct the red fields. If the student already has the same fee item for that year and semester, check it, then use Save anyway.",
      "Entry was changed by someone else: close the popup, refresh and try again.",
      "Fee item shows status Added after a concession: this is expected, it needs ledger approval again.",
      "Daily collection differs from Fees paid report 2: daily reports count receipts and successful online payments (cancelled ones are taken out); Fees paid report 2 counts paid amounts on ledger entries.",
      "Credit does not show for a student: it is On hold (cheque not cleared, or online payment not confirmed), already Utilized, or set aside for a QR code or online payment that is still open. Open it in the Credit report.",
      "Provisional fee is missing from the credit ledger: only payments made after this feature was installed are added by themselves. Add earlier ones with Upload from Excel.",
      "Cancel credit is not shown: the credit was used. Cancel the receipt where it was used first.",
      "This needs a MongoDB replica set: credit payments change several records together, so the database must be a replica set (Atlas is).",
      "Refund cannot be sent - No refund workflow fits: add a workflow for all programs or for this program under Refund workflow.",
      "Approve is not shown on a refund: you are not an approver of the current level, or you asked for the refund yourself and the workflow does not allow that.",
      "A fee shows 0 under Can refund: it was refunded already, another refund request is open for it, or it was not paid.",
      "A receipt cannot be ticked for cancellation: it is already cancelled, or it added credit (cancel that credit in Credit ledger).",
      "A receipt is not cancelled because of a refund: reject or withdraw the open refund first. A fee already refunded cannot be reversed.",
      "Mark as realised is disabled: the cheque date is still in the future.",
      "A fee cannot be chosen for a cheque: its balance is already covered by other pending cheques or it is paid. Choose another semester to add its fee structure.",
      "A future-dated cheque is refused in Miscellaneous fees: record it under PDC."
    ],
    links: [["/fees-dashboard-admin", "Fees dashboard admin"], ["/fee-configuration-new-quotas", "Quota master"]]
  },
  {
    title: "Fee Configuration And Approval",
    summary: "Define fee templates with academic year, regulation, program, major, minor, semester, medium, gender, fee type, books, and cashbooks, then route them through approval.",
    workflow: [
      "Create fee books, cashbooks, fee groups, and fee items before fee templates are configured.",
      "Add fee configuration rows manually or by bulk upload template.",
      "Use dynamic filters by academic year, program, regulation, fee group, item, fee book, cashbook, gender, medium, semester, and fee type.",
      "Submit fee templates to the approval workflow; final approval changes status to Active.",
      "Use the fee model report to verify semesterwise fee totals before applying to students."
    ],
    useCases: [
      "Create semesterwise tuition, hostel, exam, library, transport, and miscellaneous fee structures.",
      "Maintain separate fee rules for major/minor combinations, gender, medium, and category.",
      "Produce board or finance committee fee reports before billing."
    ],
    controls: [
      "Only Active fees should be applied to student ledgers.",
      "Bulk upload templates should be reviewed after download because custom columns change over time.",
      "Duplicate fee application should be blocked for the same student and fee item."
    ],
    links: [["/mfeesconfig", "Fee configuration"], ["/feeapproval", "Fee approval"], ["/feeitemreport", "Fee item report"], ["/feesmodelreport", "Fees model report"]]
  },
  {
    title: "Student Ledger, Application, And Installments",
    summary: "Apply approved fees to students, manage ledger entries, adjust concessions, and convert dues into installments through approval.",
    workflow: [
      "Filter students by academic year, regulation, program, program code, semester, section, major, minor, IDC, gender, or category.",
      "Select one or more students and one or more fee items to create ledger rows.",
      "Review amount, concession, paid, balance, due date, status, and late fine fields.",
      "If concession or installment conversion changes the payable amount, route it through approval.",
      "Use ledger print pages for studentwise statements and audit-ready records."
    ],
    useCases: [
      "Apply fees to a newly admitted batch or transferred program.",
      "Convert overdue balances into installment schedules.",
      "Generate a consolidated ledger for parent meetings, audits, or student service desks."
    ],
    controls: [
      "Installment due dates should stay within the configured limit.",
      "Cheque payments should not reduce balance until realization is marked.",
      "Program transfer should preserve fee transfer and refund logs."
    ],
    links: [["/feeapplication", "Fee application"], ["/feesapplicationauto", "Fees application auto"], ["/studentledgernew", "Student ledger"], ["/installment", "Installment"], ["/studentinstallmentapproval", "Installment approval"], ["/studentledgerapproval", "Ledger approval"]]
  },
  {
    title: "Counter, Online Payment, Receipts, And Cheques",
    summary: "Collect fees at counter or online through gateway selection, generate transaction receipts, and manage cheque realization.",
    workflow: [
      "Search the student and load only ledger rows with balance greater than zero.",
      "For counter payment, enter received amount, date, payment mode, and mode-specific details.",
      "Generate transaction receipts immediately using transaction id.",
      "For online payment, select an active gateway from the master gateway list.",
      "On successful return, update paid amount, balance amount, online payment log, and receipt availability."
    ],
    useCases: [
      "Collect walk-in fees by cash, cheque, NEFT, RTGS, card, or UPI.",
      "Allow students to pay online without staff intervention.",
      "Issue duplicate receipts from transaction records."
    ],
    controls: [
      "Do not update ledger for failed gateway return status.",
      "Cheque records require original date and realized date before ledger adjustment.",
      "Receipt notes should be centrally maintained and displayed above signatures."
    ],
    links: [["/studentledgercounterpayment", "Counter fee payment"], ["/counterfee2", "Counter fee 2"], ["/counterfee3", "Counter fee 3"], ["/counterfee2receipt", "Counter fee 2 receipt"], ["/chequepaymentdetails", "Cheque payment details"], ["/studentfeesreceipt", "Fees receipt"], ["/studentonlinepaymentreport", "Online payment"]]
  },
  {
    title: "Fees Reports And Dashboards",
    summary: "Use dynamic filters, pivots, cards, charts, and print previews for collection, balance, paid, pending, and programwise reporting.",
    workflow: [
      "Choose a report based on the question: pending, paid, pivot, programwise, student ledger, or management dashboard.",
      "Add only the filters needed for the current review.",
      "Use charts for quick variance review and grids for export-ready details.",
      "Print A4 reports with institution logo, address, checked by, and approved by where relevant.",
      "Drill into student or fee item details before taking action."
    ],
    useCases: [
      "Daily collection reconciliation.",
      "Programwise outstanding report before admit card release.",
      "Audit report for fee category, fee type, fee book, cashbook, and payment source."
    ],
    controls: [
      "Paid date reports must filter by paiddate in ledger or transaction models.",
      "Pending fees should require due date past and balance greater than zero.",
      "Programwise reports should respect configured program access."
    ],
    links: [["/pendingfees", "Pending fees"], ["/feespivot", "Fees pivot"], ["/feespivot2", "Fees pivot 2"], ["/feespaidreport", "Fees paid report"], ["/programwisefeesreport", "Programwise fees report"], ["/feesdashboard", "Fees dashboard"], ["/studentledger", "Student ledger report"]]
  }
];

const examinationSections = [
  {
    title: "Examination Marks",
    summary: "Manage assessment marks, component processing, final marks, grading, grade cards, and blockchain verification.",
    workflow: [
      "Define course assessment components with score type, group type, weightage, pass marks, and credits.",
      "Faculty enters marks for assigned courses and processes componentwise marks.",
      "Process final marks by grouping internal and external scores, applying fail rules, grade rules, relative grading, or z-score grading.",
      "Generate grade cards with SGPA/API, CGPA, QR code, blockchain link, and programwise print configuration.",
      "Use edit and bulk delete pages only for correction workflows with proper approval or audit discipline."
    ],
    useCases: [
      "Continuous internal assessment and external marks consolidation.",
      "Relative grading and UGC grading during result processing.",
      "Blockchain-backed verification for marksheets and receipts."
    ],
    controls: [
      "Pass marks must be multiplied by weightage before pass/fail checks where configured.",
      "If grade is F, status should be Fail and GPA should reflect the final grade point.",
      "Bulk changes should be filtered by academic year, exam, program, and course before processing."
    ],
    links: [["/neplmsassessmentmarks", "Assessment marks entry"], ["/neplmsassessmentmarksview", "Assessment marks view"], ["/neplmscomponentmarks", "View componentwise marks"], ["/neplmsfinalmarks", "View final marks"], ["/neplmsgradecard", "Generate grade card"], ["/neplmsfinalmarksedit", "Edit final marks"]]
  },
  {
    title: "Examination Model 2",
    summary: "A separate marks model for theory, practical, viva, percentages, grading templates, class assignment, and marksheet generation.",
    workflow: [
      "Upload or enter exam marks with academic year, regulation, exam, program, semester, course, student, ABC ID, credits, component totals, and obtained marks.",
      "Calculate percentage for theory, practical, viva, or overall totals.",
      "Apply grading templates to update grade, grade point, GPA, and status.",
      "Run component fail rules to force overall grade F when selected components fail.",
      "Generate marksheets using programwise configuration, ABC ID, photo, QR code, blockchain, and semester/year wording."
    ],
    useCases: [
      "Board-style marksheets where theory, practical, and viva components must be printed separately.",
      "Bulk result imports from external exam systems.",
      "Class assignment and final result processing for annual or semester formats."
    ],
    controls: [
      "Search students from the user model by academic year, program, program code, and semester.",
      "Credits offered should come from program management and credits earned from marks rows.",
      "QR code should not overlap signature blocks in print layouts."
    ],
    links: [["/exammodel2marks", "Exam model 2 marks"], ["/exammodel2vivamarks", "Exam model 2 marks with viva"], ["/exammodel2gradingtemplate", "Grading template"], ["/exammodel2gradingtemplatedetails", "Grading details"], ["/exammodel2processgradingtemplate", "Process grading template"], ["/exammodel2percentagecalculation", "Percentage calculation"], ["/exammodel2componentfailrule", "Component fail rule"], ["/exammodel2finalgradeprocessing", "Final grade processing"], ["/exammodel2marksheet", "Generate marksheet"]]
  },
  {"title": "Exam Conduct Dashboard", "summary": "Prepare exams for many programs, semesters and courses from one screen: exam, form, fees, dates and fine, exam roll, timetable, fee payment, attendance, admit card eligibility, seat numbers, barcodes, exam attendance and UFM. It also has a room master and seating allotment. Menu: Dashboard > Exam conduct dashboard.", "workflow": ["The Preparation card shows how much is ready for the academic year. Click it, then click Prepare exam or a session and type card.", "Choose the session, the type (Internal, External or Practical), the academic year, and Regular or Supplementary.", "Open a program to see its semesters and a semester to see its courses. Each column shows whether a step is done.", "Tick programs, semesters or courses, then click Create, Generate, Set fees, Set dates or Post above the column. With nothing ticked, the button works on all courses shown.", "Create exams: each program gets one exam, shared by all its semesters of the session. Names and codes are suggested and can be changed.", "Generate forms: each exam gets one exam form with the exam name and code. Use the standard form or copy one you made. Click the Exam form box beside the program to change it with drag and drop.", "Set dates: exam start and end date, last date of the form, and late fine.", "Post students: choose Student database or Exam forms sent. The popup shows how many students, courses and exams make how many entries: one entry is one student in one course of one exam, so 7 students with 3 courses are 21 entries. Untick an exam or course you do not need. Everyone is ticked at first: untick a student under Students to leave the student out of all courses, or click Select students beside a course to change only that course. Then click Post. Click the exam roll box of a course to pick single students.", "Timetable: click Plan above the column. Enter the dates and times by hand, fill them from Excel, let the system plan them (Automatic), or plan with AI (Claude, Gemini, OpenAI or Ollama, with the model you choose). Check the list, change what you want, then click Save.", "Class attendance and Admit card eligible: click a box to see the students with class attendance, exam fee and eligibility for each course. Set the minimum attendance, click Apply, check the list and click Save. You can also tick students, click Edit, or fill the list from Excel.", "Seat no: click Give above the column. Automatic gives numbers in order of reg no, name or section, with letters in front if you want. Enter by hand lets you type or fill them from Excel.", "Barcode: click Make above the column, then Make short codes. Choose Format 5a, 5b or 5c, check the preview, and click Download as PDF or Print.", "Fee payment shows how many students paid the exam fee and how many did not. Click the box to see them. Tick students and click Email, choose the sender (Email configuration or Email settings), write the subject and message, then send.", "Mark as paid (Fee payment box): in the Not paid card tick one or more students and click Mark as paid. The ledger fee id is optional: click Use matching entries to fill it where the student has one paid exam fee in the ledger for the year, choose an entry from the list, or choose Type it myself. Add a note if you want, tick the confirmation and save. Example: 12 students are not paid and 3 of them paid by bank transfer: tick the 3, add the bank reference, save, and the box shows 9 not paid. To take it back, open the Paid card, tick the student and click Remove paid mark.", "Use More actions > Open the exam form to students when the form, fees and dates are ready.", "Seating allotment card > Room master: click Add building (campus, name, floors), then Add rooms. Enter one or many room numbers (101 to 110), then rows, seats in a row and walkway, and click Draw. Paint seats, seats not in use and walkways on the map, then save. Bulk upload and Add from Estate are on the same screen.", "Seating allotment card > Allot seats: choose session, type, year and Regular or Supplementary. Tick programs, semesters or courses and click Allot seats above the Seating column, or click one Seating box. If the exam roll or the date and time is missing, that step opens first.", "Allot seats, Automatic: choose mixed courses, every or every second seat, order and rooms, then click Place. With AI: choose Claude, OpenAI, Gemini or Ollama and the model, and write your wishes. Visually: click an empty seat and choose the student, or drag. Click a student to move, swap or remove. Nothing is saved until you click Save seating.", "Seating in Excel, PDF or print: seating plan of each room, student list, attendance sheet and room summary. Use Excel, PDF, print in Allot seats, on the list, or on an exam day card in Seating allotment.", "Admit cards: click Admit cards in the Admit card eligible column of Prepare exam, above the list in Allot seats, or in the Attendance and admit card popup. Choose format 2, 2a, 2b, 3, S1, S2 or S3 and the students, click Preview, then Print or PDF. 2b needs the examination centre; 3 can show year or semester; S1, S2 and S3 take optional heading, contact and note.", "Roll list and supervisor sheets of a room: in Allot seats click Roll list and sheets beside the room, or click the Rooms box in the list, or use the button above the list or on an exam day card. Choose Roll list, Supervisor sheet 2, Supervisor exam sheet 2a, Supervisor sheet 2b (all, paid or unpaid) or Supervisor report 3, tick the rooms, then Excel, Print or PDF.", "Block number on supervisor sheets: it is taken from the student's exam roll entry, and if that is blank from the room in Exam rooms. If the room has none either, the supervisor sheet page shows a box for each room: type the block number and click Save block numbers. Seat allotment now also saves the block number of the room.", "Students of one room: when printing supervisor sheets choose One running list for the room (all students together even if section, block or campus is different) or Separate sheet when anything is different (a new sheet for each different section, block number or campus, also when it is blank). The same choice is in Roll list and sheets for print, PDF and Excel.", "Supervisor sheets print all students of the room in one running list: a page is filled before the next one starts, about 35 students fit on one page of sheets 2, 2a, 2b and practical and about 40 in report 3, the column headings repeat on each page, and the signatures or totals come once after the last student. The absent and emergency sticker form follows once. Excel works the same way.", "Exam attendance (last columns of Prepare exam): on or after the exam day click the box of a program, semester or course. Click Yes or No for each student, or click Mark the other ... Yes and change the absent ones to No. You can also tick students, or download the list with Excel, fill the Attendance column and use Fill from Excel. Click Save. It is saved as Attended Yes or No on the exam roll. Example: 60 students, 2 absent: click Mark the other 60 Yes, change 2 to No, save.", "UFM (next to Exam attendance): click the box, tick one or more students, click Flag for UFM, choose the reason (for example Impersonation), write the details and save. The flag and reason are saved on the exam roll and a UFM case goes to the approvers of the Invigilator dashboard. Fill from Excel is there too. To take back a flag, tick the student and click Remove the flag."], "useCases": ["Create all odd semester external exams in one step.", "Find courses where the fee or last date is still missing: click the column heading.", "Add only the students who sent the exam form to the exam roll."], "controls": ["Every box can be clicked, for a program, a semester or a course. If an earlier step is missing, that step opens first.", "Everyone on the exam roll is eligible for an admit card until you decide otherwise. Not eligible students get no admit card, seat number, barcode or exam room seat for that course. A number or code they already have is kept but not counted, and their number is not given to anyone else.", "Class attendance comes from the attendance teachers mark. A percentage you enter is used instead of it.", "Fee payment, attendance and admit card are not part of the ready percentage.", "The records are the same as in the Conduct Examination menu, so a change shows in both.", "Courses come from Regulation course map. Courses added to an exam by hand are shown too.", "The Students column counts the students of the program, semester and academic year in the user records. Eligible leaves out excluded and cancelled students. The other columns show how many students each step covers.", "Semester 1, Sem 1 and 1 are treated as the same semester, so older exams are matched too.", "Fee payment is read from the student ledger. Not paid also counts students who paid only a part, did not send the exam form or are not on the exam roll. Students with a cancelled admission are listed on their own card.", "Mark as paid is for that exam only. It records no money, makes no receipt and does not change the student ledger, so an unpaid entry still shows as due there. The name of the user, the date, the ledger fee id and the note are kept, and the exam roll shows Paid.", "Click the Exam box beside a program to see its exams, each with its exam form and student counts. Older exams made for one semester stay as they are.", "Older exams and the students already on their exam roll are shown automatically, even if the exam has no type or no entry in Create exam.", "A step marked as not needed is left out of the percentage.", "Posting again adds only new students. A course in several regulations is one line, and a student without a regulation is posted once. Cancelled and excluded students are left out.", "The fine period must end by the last date of the form, because the form closes after it.", "A timetable is refused if students have two papers at the same time, or if a date is outside the exam dates. Holidays and Sundays are shown as a warning before saving.", "AI only proposes dates. It gets courses, dates and numbers of students, no names. Dates that do not fit are replaced by the automatic plan.", "A seat number is unique in the exam. With one number for the exam, a student has the same number in all its courses.", "Each student gets a different 8 digit short code for each course. Codes already made are kept unless you choose Replace.", "Dates, seat numbers and short codes of students whose attendance is marked cannot be changed.", "Stickers are 100 mm x 26 mm, one on each page. Print at actual size.", "A course with students on the exam roll or submitted forms cannot be removed from the exam.", "Marks can be entered only for students with exam attendance Yes. Class attendance is separate and only decides who gets an admit card.", "Exam attendance and UFM are the same records as in the Invigilator dashboard. They are not part of the ready percentage."], "troubleshooting": ["Mark as paid refuses a ledger entry: it belongs to another exam, is already used for another exam, or its exam form was deleted. Choose another entry, type the fee id, or choose No reference.", "Use matching entries cannot be clicked: no chosen student has exactly one fully paid exam fee in the ledger for that academic year. Choose the entry from the list or type the fee id.", "A student marked as paid still shows an amount due: the mark does not change the ledger. Collect the fee in Counter fee if the money is not recorded there yet.", "Post students says a course is in more than one exam: students are posted once to each ticked exam. Untick the exams you do not need. Extra exams with no students can be removed from Prepare exam.", "Post students says a course has two codes: correct the code in Regulation course map, or untick the wrong one.", "A student was left out when posting: open Post students again and tick the student. Students already on the roll are not added twice.", "Post students shows more entries than students: each student has one entry for every course and exam. This is normal.", "A student is on the exam roll twice for one course: click the exam roll box of the course. Entries marked Repeated can be ticked and removed; one stays.", "A student is not in Admit cards: the student is not eligible in any chosen course. Change it in the Admit card eligible column.", "A course is missing on an admit card: the student is marked not eligible for that course.", "Block number is blank in the supervisor sheet: add the block number to the room in Exam rooms, or type it in the box shown above the preview after Load sheet and click Save block numbers, or use Block allocation for many students.", "Supervisor sheet uses more pages than expected: long reg numbers or MongoDB codes need two lines, so fewer students fit on a page. Choose Seat number as the student identifier. Students of different sections or batches in one room are on one sheet. To split them, choose Separate sheet when anything is different in Students of one room. With One running list, a new sheet starts only for another room, date or time. Students without an exam room print on a separate sheet.", "The seat number or short code is empty in a supervisor sheet: give seat numbers or make barcodes in Prepare exam, or show students by reg no.", "No room is listed in Roll list and supervisor sheets: allot and save the seats first.", "A course is missing: check its academic year, semester, course type and status in Regulation course map.", "An older exam is under the wrong type: tick its courses and use More actions > Mark older exams as Internal, External or Practical.", "No students are found: the academic year, program code, semester and regulation in the student record must match the course.", "Dates are not saved: check that the last date is on or before the exam start date.", "AI planning fails: check the active key in AI configuration, or the Ollama configuration, and the model.", "A course gets no free date: add more days or times, or lower the free days between papers.", "A box opens Create exams or Post students: that step has to be done first.", "Attendance shows No record: the academic year, program code, semester, course code and reg no in class attendance must match. You can enter the percentage yourself.", "Block no shows a dash on the sticker: enter the block no of the room in Room master and allot the seats, then download again.", "The percentage went down: timetable, seat no and barcode are now counted too. If an exam does not need them, use More actions > not needed.", "No room can be chosen in Allot seats: add the rooms in Room master and switch on Ready for exams.", "A student is missing in Allot seats: the student is not eligible for an admit card in that course, or the course has no exam date and time.", "A seat is refused: another student, also from another exam, has it at the same or an overlapping time.", "Seats disappeared: changing the exam date or time, or marking a student not eligible, removes the room and seat. Allot them again.", "A room cannot be renamed, deleted or lose a seat: students are seated there. Move them first, or switch off Ready for exams.", "Exam attendance cannot be marked: the exam day is not here yet, or the student is not eligible for that course.", "Attendance cannot be changed to No: the student has an answer book, marks or a UFM case for that course.", "A student cannot be flagged for UFM: attendance is No, the student is not eligible, or is already flagged. A flag cannot be removed after an approver has decided."]},
  {"title": "Marks Entry Dashboard", "summary": "Give each course one or more examiners, follow the marks they enter, compare and combine the marks, make the results, give grades and grace marks, and make the final result. Menu: Dashboard > Marks entry dashboard.", "workflow": ["Before you start: create the exam, post the students and, after the exam, mark Exam attendance in Exam conduct dashboard. Only students with attendance Yes can get marks. Give each course a scheme (General marks structure) in Academic coordinator dashboard 2 > Assessment schemes.", "Open a card: Marks entry assignment, Marks entry progress or Marks processing. Choose the session (Odd or Even), type (Internal, External or Practical), academic year, Regular or Supplementary, and Regular or Remedial marks. Open a program, then a semester, to see its courses.", "Assign examiners: click the Assignment box of a course, or tick many courses and click Assign examiners. Choose 1, 2, 3 or more examiners, up to 10. Choose Choose for each course when courses need different examiners, and untick Same examiners for every component when theory and internal have different ones. Give the dates and click Assign.", "Bulk upload: download the template with the courses on screen, write the email of 1 to 5 examiners for each course and component, and upload it. Every row is checked first.", "The examiner enters marks in Pharmacy marks entry or in Faculty dashboard 3 > Marks entry. With several examiners, each one has a separate sheet and cannot see the marks of the others.", "Progress: see the marks entered by course or by examiner. Click any box to reassign to another person (keep or clear the marks), change the dates, add or remove an examiner.", "Processing (step 1 on the course screen, How the marks combine): click a course to see the marks of every examiner, the difference and the mark used. Choose average, highest (best of both), lowest or examiner 1 only.", "Third examiner (step 2 on the course screen): switch on Use a third examiner and write the highest difference allowed, in marks or percent of the full marks of the part. Click Save rule. Marks above the limit are counted; click Assign third examiner, choose the person and dates. That person sees only these students. Or tick students and click Accept the difference.", "After the third marks are entered (step 3): choose Accept the third mark, or Combine all marks by average, highest, best two, closest two, middle or lowest mark. Example with limit 10: marks 40 and 60 differ by 20, the third examiner gives 52. Accept the third mark gives 52; average of all gives 50.67; average of the closest two gives 56.", "Click Combine and process for one course, or tick many courses and click Process marks. Open Results to see, print or download them in Excel.", "All marks in Excel: in Results click All marks, choose the sheets (Question-wise, Sub-component-wise, Component-wise, Total marks, Examiner-wise) and click Download Excel. Up to 50 courses at a time.", "Pass marks: in General marks structures (Pharmacy marks processing > General marks structures) open a structure > Components. In each component choose Yes for Check pass or fail in this component and write its pass marks. Choose No when it needs none.", "Overall result: at the bottom choose Yes for Check overall pass or fail and write the overall pass marks, out of the scaled full marks. Switch on Consider fail if failed overall or in any component when one failed component must fail the student. When it is off, only the overall marks decide.", "After processing, Results shows Pass or Fail for each component and overall, the numbers of each and Failed in. The same columns are in Excel, print and every All marks sheet. Pending means marks are missing.", "Bulk upload of structures has the columns Overall Pass Marks, Fail In Any Component and Component Pass Marks. Leave them blank when not needed.", "Grading templates: open the Grading card. Click Grading templates, then Create UGC grading (O, A+, A, B+, B, C, P, F with points 10 to 0) or Create custom. For each grade write the percentage it starts at, the grade point and Pass or Fail. UGC does not fix the percentages, so check them. Bulk upload with a template is there too.", "Apply grading: choose the session, type and year. Click the Grading template box of a program, semester or course, or tick courses, or click Apply to all. Choose the template and click Apply. Bulk upload can give templates to many courses. The template stays with the course for the whole academic year.", "Gracing templates: open the Gracing card and click Gracing templates. Choose Only what is needed to pass, or Same marks to everyone. Write the most grace in one subject (marks or percent). Optional limits: one component, one student in the exam, number of subjects with grace, number of failed subjects, and the lowest percent. Leave a limit empty when it is not needed. Apply it to courses in the same way as grading.", "Give grades: in Marks processing, after Results, click the Grading box of a processed course or program. See the marks, percent, grade, grade point and result, then click Give grades. A failed student gets the fail grade even when the total is high.", "Give grace: open step 2, Gracing. The page shows who can get grace, how much, and the marks and grade after it. Click Give all suggested grace, or tick some students, or click a student to change the marks and write a note. A student who gets no grace shows the reason.", "Final result: open step 3 and click Make final result. It shows the marks, grade and result before grace, the grace marks, and the final marks, grade, grade point and result. Download Excel (with the grace history) or print."], "troubleshooting": ["The examiner does not see the course: check that the status is Active, and that Pharmacy marks entry or Faculty dashboard 3 is allowed in Menu access.", "A student is Incomplete: a mark is missing, the difference is above the limit, or another examiner has not entered the mark yet.", "It says to choose how to combine: open the course in Marks processing and save a rule.", "The course shows Process again: marks changed after processing.", "No scheme can be chosen: allow General marks structures in Menu access, or add the scheme in Assessment schemes.", "No student has attendance Yes: mark Exam attendance in Exam conduct dashboard > Prepare exam, then assign the examiners.", "A student is missing in marks entry: exam attendance is No or not marked. Set it to Yes on the exam roll.", "No Pass or fail column in Results: the structure has no pass marks, or the course was processed before they were added. Add them and process the course again.", "Give the grades first: gracing and the final result need grades. Open step 1 and click Give grades. If a course has no grading template, click Choose.", "A failed student gets no grace: read the Note column. The need is above the limit of one subject, component or student, the student failed in too many subjects, or the percent is below the lowest percent.", "Grade it again or Make it again is shown: marks were processed again or the grading template was changed. Give the grades again, check the grace, and make the final result again.", "Grace disappeared: the marks of the student changed after processing again, so the old grace was removed. The history keeps it. Give the grace again."], "controls": ["A course with one examiner works the same as before. Marks processing under Pharmacy marks processing also uses the rule saved here.", "The same person cannot be two examiners of one component, and a student cannot be an examiner.", "When a second examiner is added after marks are entered, those marks become the marks of examiner 1.", "Removing an examiner deletes the marks they entered. Reassign keeps them.", "Marks entered before exam attendance was needed are kept, unless the student is marked No.", "Grace never changes the processed marks. The values before and after grace, who gave it and when are saved for each student.", "The limits of one student count every subject of the same exam, also the courses that are not selected. Subjects that need the least grace get it first.", "Absent students get the absent grade of the template and cannot get grace.", "At most 200 courses can be graded at a time. Student names are shown for up to 50 courses."], "useCases": ["Theory of one course is checked by two examiners and their average is used, while another course has one examiner.", "Two examiners differ by more than 10 marks. Those students go to a third examiner, and only the third mark is used.", "An examiner is on leave, so the marks entry is given to another teacher with the marks kept.", "A student gets 62 overall but 10 in Internal, where the pass marks are 12. With fail in any component switched on, the result is Fail.", "A student has 38 of 100 where 40 is needed. The gracing template allows 5 marks, so 2 grace marks are given: 38 F Fail becomes 40 P Pass, and both are saved.", "A question in one paper was wrong, so a template with Same marks to everyone adds 2 marks to every student of that course."]},
  {"title": "Invigilator Dashboard New", "summary": "Give every exam room its invigilators, let them mark attendance on the exam day, and approve UFM cases in one or more levels. Menu: Dashboard > Invigilator dashboard new, My invigilation and UFM approvals.", "workflow": ["Before you start: give the exam date and time and allot the seats in Exam conduct dashboard > Seating allotment. Only rooms with seated students appear.", "List of invigilators: open the Invigilators card, click Add invigilators, choose a department, tick the staff and click Add. Click a person to set the most duties, the days they are not available, or to make them not available. Bulk upload and Bring them in (from Invigilation details) are also there.", "Allot invigilators: open the Allot invigilators card, choose the session, type, academic year and Regular or Supplementary. Filter by program, semester or course and choose an exam day and time. Every room is shown with its seats, coloured by course.", "At random: click Allot at random, choose the rooms (selected, this exam time or all days) and the number for each room, or one for every number of students. Click Suggest invigilators, check the rooms, then click Save invigilators.", "By hand: click Add invigilator on a room and choose a person from the list, or drag a person onto a room. The list shows who is free and how many duties each has. Click the cross to remove someone. Then click Save invigilators.", "Bulk upload of duties: click Bulk upload on the same screen. The template lists your rooms and invigilators.", "Invigilator: log in, open Dashboard > My invigilation. The rooms given to you are shown as Today, Coming and Finished. Click a room.", "Attendance: on the seat map tap a seat once for Present, again for Absent and again to clear. Or use the List view, Mark the rest present, or Bulk upload. Then click Save attendance. Present is saved on the exam roll as Attended Yes.", "Report UFM: choose Select for UFM, tap one or more students, click Flag UFM, choose what happened, write the details and click Report UFM case. One case is made for each student.", "UFM approval steps: open the UFM approval steps card and add an approver to level 1. Add level 2 and more when several approvals are needed. With several approvers in a level, any one of them can decide.", "Decide UFM cases: the approver opens Dashboard > UFM approvals, or the UFM cases card. Click a case, or select several and click Decide. Approve with an action, Reject with a reason, or Send back for more details. The last level is final.", "A case that was sent back shows on My invigilation. Click Add details and send again. A case can be withdrawn before the first decision.", "Duty report: who is in which room by day or by invigilator, with attendance of the invigilators, Excel and print."], "useCases": ["The office fills all rooms of a week with one click, and everyone gets about the same number of duties.", "An invigilator marks a hall of 60 students on a tablet by tapping the seats.", "A UFM case goes to the centre superintendent first and then to the controller of examinations."], "controls": ["Invigilators must have a user account. The duty is matched by email.", "A person cannot be in two rooms at the same or an overlapping time, or on a day they are not available.", "Attendance and UFM by the invigilator are open only on the exam day. The office can correct them afterwards.", "Reporting a UFM case marks the student present.", "Nobody can decide a UFM case they reported. Running cases keep the levels they started with.", "Duties are the same records as Invigilator allocation, and UFM cases the same as the Flying squad pages."], "troubleshooting": ["No room is shown in Allot invigilators: no student has a seat for that session, type and year. Allot the seats in Exam conduct dashboard first.", "A person cannot be chosen: the list shows the reason, such as another room at the same time, not available on that day, or the most duties reached.", "Not enough free invigilators: add more people to the list, raise their most duties, or lower the number for each room.", "My invigilation is empty: the office has not given a duty yet, or the duty was given to another email address than the one used to log in.", "Attendance cannot be marked: invigilators can mark only on the exam day. The office can correct it later from Allot invigilators by clicking the room.", "A student cannot be marked absent: the student has an answer book or a UFM case for that paper.", "A UFM case waits and no approver is shown: no approval step was set when it was reported. Add the approvers, then click Send for approval on the UFM cases screen.", "An approver cannot decide a case: it is at another level, or the approver reported it. Nobody can decide their own case.", "Changing the approval steps did not change a case: cases in progress keep the levels they started with.", "An approved UFM case does not change marks or results by itself. Act on it in the result process.", "An invigilator cannot be removed from a room: the exam day is over, or they are marked present for that duty.", "A menu entry is missing: ask the administrator to allow Invigilator dashboard new, My invigilation or UFM approvals in Menu access."]},
  {"title": "Examroll Paid Report 2", "summary": "See every student of an exam with one payment status, including students who are missing from the exam roll. Menu: Conduct Examination > Examroll paid report 2.", "workflow": ["Choose the academic year and click an exam card.", "The cards show how many students are in each status. Click a card, or a program and semester, to see only those students.", "Use Cards, List or By course. Click a student to see the exam form, the ledger entries, the exam roll and any barred courses.", "Download the list to Excel, or open the print preview and choose Save as PDF.", "To remind students, filter the list and click Email these, or select students in List and click Email selected."], "useCases": ["Find students of the class who are not on the exam roll.", "Find students on the exam roll who have not sent the exam form.", "Remind students whose exam fee is due."], "controls": ["Students come from the classes of the exam courses, the exam roll and the exam forms. For a supplementary exam, students who failed its courses are added.", "Paid, Partly paid and Not paid are read from the student ledger each time, not from the exam roll.", "No fee due means a zero fee, a scholarship or a full concession.", "Fee not in ledger means the form has a fee but the ledger has no active entry for it.", "The report changes no records. Emails are kept in the email log."], "troubleshooting": ["A student is missing: check the academic year, regulation, program code and semester in the student record, and that Exam courses has that class.", "Many students show Not on exam roll: add them to the exam roll for that exam.", "A student paid but shows Fee not in ledger or Not paid: open the student. An exam fee that was added by hand is shown as not linked to this exam.", "Students marked Excluded are not listed unless they are on the exam roll. A message shows how many.", "No sender to choose: add an active Email configuration."], "links": [["/conduct-exam-examroll-paid-report-2", "Examroll paid report 2"], ["/conduct-exam-examroll-paid-report", "Examroll paid report"]]},
  {"title": "Examroll Edit 3", "summary": "Find any student on the exam roll with filters and change any field, one by one, many together or from Excel. Menu: Conduct Examination > Examroll edit 3.", "workflow": ["Open the page. It lists the exam roll, with boxes for Attended, Not eligible, No seat number, No room and UFM. Click a box to see only those entries.", "Choose values in Academic year, Exam code, Program code, Semester, Course code or Reg no. Click Add filter to filter by any other field: is one of, contains, is empty or is filled.", "Click Edit on a row. The fields are in six sections. Changed fields get a blue border and show the old value.", "Click Save. Change history in the same popup shows who changed what, and when.", "To change many entries, tick them and click Change selected together. Tick the whole page to get Change all for every entry of the filters, up to 5,000.", "To add one entry, click Add entry. To repeat an entry for another course, open it and click Copy as new entry.", "To upload, click Bulk upload, download the template, fill it and choose the file. Every row is checked before anything is saved.", "To correct many different values, filter the list, click Excel, edit the file and upload it again. Keep the Record ID column."], "useCases": ["Correct the exam date, slot or room of a whole course.", "Add a late student to the exam roll without waiting for other setup.", "Fill block numbers or sections that are empty."], "controls": ["The page checks only the exam roll. It does not check that the exam, course, program, student, room or fee exists on any other page.", "It still checks the value itself: required fields, allowed values, real dates and numbers.", "The same student cannot have two entries for the same academic year, regulation, exam code, program code, semester and course code. A short barcode can be used only once.", "Other exam pages, such as admit cards, supervisor sheets and marks entry, read the same exam roll, so they show the new values. The student record, the course masters and the ledger are not changed.", "In an upload, an empty cell does not change an existing entry. To empty a field, use Edit or Change selected together.", "Name, reg no, email, phone, seat numbers and barcode can be changed only one by one or from Excel."], "troubleshooting": ["This student already has an entry: search the reg no and edit that entry.", "Somebody changed this entry while you were editing: close the popup and open it again. Nothing was saved.", "Upload says more than one entry for this course: download the entries with Excel and use their Record ID.", "A dropdown has no values: the other filters leave no entries. Clear a filter.", "The page says access denied: allow Examroll edit 3 for the role in Menu access."], "links": [["/examroll-edit-3", "Examroll edit 3"]]},
  {"title": "Examroll Edit 4", "summary": "Type the reg no of one student to load all exam roll entries of that student, then edit, add or delete them. Nothing is loaded before that. Menu: Conduct Examination > Examroll edit 4.", "workflow": ["Open the page. It is empty until you type a reg no.", "Type the full reg no and press Enter, or click Load entries. Small and capital letters are the same.", "All entries of the student appear, for every year and exam. Click a box such as No room, or choose an exam, to see fewer.", "Click Edit on a row, change any field and click Save. Change history shows who changed what.", "Click Add entry. Name, reg no, program and semester are already filled from the first entry. Enter the exam and the course, then save.", "To delete, click the red bin on a row, or tick entries and click Delete. Check the list, tick the confirmation and click Delete.", "To bring an entry back, click Deleted entries and then Restore.", "Use Bulk upload for many entries, and Excel or Print or PDF to keep a copy."], "useCases": ["Correct one student's entries without using filters.", "Add a missed course for a student.", "Delete an entry that was posted by mistake."], "controls": ["The rules for the fields are the same as in Examroll Edit 3. No other page is checked.", "Delete removes the entry from the exam roll only. Marks, exam form, payments and UFM cases are not deleted.", "If two names are saved under one reg no, a yellow warning shows both.", "Tick two or more entries and click Change selected together to give them the same room, date or other value.", "A deleted entry cannot be restored while the same entry exists on the exam roll."], "troubleshooting": ["Reg no is not on the exam roll: check the spelling, click a close match if one is shown, or add the entry.", "Nothing was deleted: somebody changed the entry. Load the student again and repeat.", "It cannot be restored: the same course was added again. Delete that entry first.", "Entry disappeared after editing: you changed its reg no. Load the new reg no."], "links": [["/examroll-edit-4", "Examroll edit 4"], ["/examroll-edit-3", "Examroll edit 3"]]},
  {"title": "Practical Batch Assign 2", "summary": "Place students in practical batches directly from the exam roll. Fee payment is not checked. Menu: Conduct Examination > Practical batch assign 2.", "workflow": ["Choose the academic year and the exam. Both lists come from the exam roll.", "All students on the exam roll of that exam appear, once each, with the number of courses they have.", "Click Add batch and enter a name such as Batch A. Batches made on the Practical batch page are also shown.", "Choose the program, semester, section, course or Practical only to see the students you need.", "Click Not in a batch, tick the students and click Add to batch. Choose the batch and save.", "Click a batch card to see its students. To move a student, remove the student first and then add them to the other batch.", "For many students click Bulk upload. The template has sample rows and the list of students who are not in a batch.", "Then open Practical batch timetable 2 to set the date and slot of each batch."], "useCases": ["Show all students of the exam, also those who have not paid.", "Divide one practical course into several batches.", "Upload the batch list prepared by the department."], "controls": ["A student can be in only one practical batch of an exam.", "Removing a student clears the practical date and slot that came from that batch. The student stays on the exam roll.", "A batch with students cannot be renamed or deleted.", "The ledger, the student record and Exam master are not checked on this page."], "troubleshooting": ["A student is not shown: the student is not on the exam roll of this year and exam. Post or add the student there first.", "The exam is not in the list: it has no students on the exam roll.", "Practical only is not shown: no course of this exam is marked Practical on the exam roll. Choose the course instead.", "Already in a batch: remove the student from the other batch first.", "Not on the exam roll label: the entry was deleted after the student was placed. Remove the student from the batch."], "links": [["/conduct-exam-practical-batch-assign-2", "Practical batch assign 2"], ["/conduct-exam-practical-batch-timetable-2", "Practical batch timetable 2"]]},
  {"title": "Internal Marks Entry Dates 2", "summary": "Decide when teachers can enter internal marks, for each exam, program and semester. Menu: Conduct Examination > Internal marks entry dates 2.", "workflow": ["Choose the academic year at the top. Each exam has a card with its classes, their status and the dates.", "Click Set dates. Choose the exam; the exam code and academic year fill in. Choose the regulation if it is not filled in.", "Tick the programs and semesters, or click Select all. Enter the start date, then the end date, or click 7, 10, 15 or 30 days. Save.", "Click an exam card to see its classes. Change or delete one, or select several and change their dates together.", "Timeline shows all the dates on a calendar line. List has sorting, selection, Excel and print.", "For many classes, click Bulk upload, download the template and enter one row for each exam, program and semester."], "useCases": ["Open internal marks for all semesters of an exam in one step.", "Extend the last date for several classes together.", "Find exams that have no dates yet with the Exams without dates card."], "controls": ["The records are the same as in Internal marks entry dates, so a change shows in both and works at once.", "A class can have one set of dates for each exam. Change the saved dates instead of adding them again.", "If another exam of the same class is open on the same days, you are asked to confirm.", "Both the start date and the end date are included.", "In a bulk upload, a class that already has dates gets the new ones. The check shows this before you upload."], "troubleshooting": ["A program is not listed: add its courses in Regulation course map for that academic year and regulation.", "Check dates in red: an older upload saved a date that cannot be read. Open it and choose the dates again.", "A teacher still cannot enter marks: the academic year, regulation, exam, program and semester must be the same as in marks entry."], "links": [["/internal-marks-entry-dates-2", "Internal marks entry dates 2"], ["/internal-marks-entry-dates", "Internal marks entry dates"]]},
  {
    title: "Conduct Examination",
    summary: "Plan exams end to end: exam master, course mapping, scheduling, rooms, seat allocation, invigilation, paper setting, moderation, evaluation, hall tickets, and payments.",
    workflow: [
      "Create exam master and exam dates for the academic year.",
      "Map courses to the exam with regulation, date, slot, course type, and course master code.",
      "Generate exam roll from eligible students, then run attendance, fee, ATKT, and disciplinary checks.",
      "Approve room usage, allocate rooms and seats, assign invigilators, mark student attendance, and generate admit cards.",
      "Register paper setters, moderators, and examiners, then process question papers, moderation, allotment, marks entry, and payments."
    ],
    useCases: [
      "AI-assisted exam timetable generation with rules such as holidays, gaps, practical slots, and maximum slots per day.",
      "Randomized seat allocation that avoids adjacent seats for same course students.",
      "Blockchain storage for accepted question papers, hall tickets, and grade cards."
    ],
    controls: [
      "Only applied and eligible students should receive admit cards.",
      "Exam rooms should be approved before allocation.",
      "Question papers should become non-editable after submission for moderation."
    ],
    links: [["/conduct-exams", "Exam master"], ["/conduct-exam-courses", "Exam course mapping"], ["/conduct-exam-course-scheduler", "Exam course scheduler"], ["/conduct-exam-roll", "Exam roll"], ["/conduct-exam-seat-master", "Seat master"], ["/conduct-exam-seat-allocation", "Seat allocation"], ["/conduct-exam-invigilation", "Invigilation details"], ["/conduct-exam-invigilator-allocation", "Invigilator allocation"], ["/conduct-exam-examiner-list", "Examiner list"], ["/conduct-exam-examiner-allotment", "Examiner allotment"], ["/conduct-exam-on-screen-marking", "On screen marking"], ["/conduct-exam-review-papers", "Review papers"]]
  },
  {
    title: "Programwise Form 2a (student exam form)",
    summary: "Students fill and submit their exam form once, choosing Regular or Supplementary first, then pay the exam fee. Same rules and saving as Programwise form 2, with a step-by-step layout.",
    workflow: [
      "Student menu > Examination > Programwise form 2a (route /student-programwise-exam-form-2b).",
      "Step 1: choose the Academic year, then Regular or Supplementary. The Exam list shows only exams of that type that are open for form fill-up for your program; each exam shows its name with the exam code below it.",
      "Press Load form. Step 2 shows your profile details and photo; print previews are available here.",
      "Step 3: pick the form, fill every tab and upload the documents marked *.",
      "Step 4: tick the courses. Course fees, exam fine and the payable fee are shown above the course list (a configured maximum fee caps the total; an exam scholarship makes it zero).",
      "Step 5: Submit exam form. The form can be submitted only once; then use Pay fees to pay any balance. The exam fee ledger is at the bottom."
    ],
    screens: [
      "Header: your name, Reg No, chosen exam type and a progress stepper (Choose exam, Load details, Fill form, Submit, Pay fees).",
      "Exam card: Academic year, Regular / Supplementary switch, Exam (name and code), Load form.",
      "Course card: fee summary boxes and the course grid with select-all."
    ],
    useCases: [
      "A student with backlogs switches to Supplementary to see only supplementary exams and their failed courses.",
      "Exam section compares the old Programwise form 2 and this redesigned page during rollout; both save to the same records."
    ],
    controls: [
      "Exams come from Create exam (type Regular or Supplementary, Form active = Yes) and Exam course mapping for the student program and program code, within your institution.",
      "Submit is disabled after the first submission; Pay fees is disabled once paid or when no fee is due.",
      "Fill-up deadlines and paid locks from Programwise form 2 apply here too."
    ],
    troubleshooting: [
      "Exam list is empty: no exam of the chosen type is marked Form active = Yes for this academic year and your program, or the exam has no course mapping. Try the other exam type or year, or ask the exam section.",
      "Exam shows only a code: the exam name is blank in Create exam.",
      "No form available: no active exam form is set up for this program and exam type in the exam form builder.",
      "No courses listed: for Regular, no course mapping matches your semester; for Supplementary, no failed course was found.",
      "Submit is disabled: the form was already submitted or paid, the fill-up date has passed, or no form or course is selected.",
      "Page is not in the menu: grant Programwise form 2a in Student menu management."
    ],
    links: [["/conduct-exam-master", "Create exam"], ["/conduct-exam-courses", "Exam course mapping"], ["/studentmenumanagement", "Student menu management"]]
  },
  {
    title: "Exam Forms of an Exam and Programwise Forms 2b and 2c",
    summary: "Exam coordinators design the exam form of each exam with a drag and drop builder. Students then get that exact form in Programwise form 2b when they choose the exam.",
    workflow: [
      "Open Exam coordinator dashboard or Exam coordinator dashboard 2 (Dashboard menu), choose the program and the exam, then click Exam forms.",
      "The popup shows only the forms of that exam, matched by the exam name and exam code. The Submissions tab shows what students have filled; click a student to read the answers. Deleted submissions are in the Archived tab.",
      "Click New form, enter a name and start from Ready-made, Blank or Copy a form. The exam and exam code are saved with the form.",
      "Click a form card to open the builder. Drag fields from the left into a section, or click them. Drag the dots on a field to reorder it or move it to another section. Click a field to change its question, type, options and Required on the right.",
      "Drag Document into Documents to upload to ask for a file. Use Upload fields to add many questions from Excel; the template has sample rows. Preview shows the form as students see it. Click Save form.",
      "Students open Student menu > Examination > Programwise form 2b (route /student-programwise-exam-form-2c), choose the year, type and exam, and click Load form. The form of that exam opens by itself, or the form of the program if the exam has none of its own. The other steps are the same as Programwise form 2a.",
      "Programwise form 2c (route /student-programwise-exam-form-2d) is a copy of 2b. For remedial courses (type Supplementary) it takes the Supplementary fee in Conduct Examination > Exam fees that matches the exam code the student selected and the course code. Spaces, hyphens and capital letters in the codes do not matter. Semester and the exam where the student failed are not considered. If matching entries have different supplementary fees, the entry with the same course name, exam name and then the student's program is used. The course table and the Exam fee ledger also show the semester."
    ],
    screens: [
      "Forms tab: form cards with sections, fields, documents and submissions, with Configure, Copy and Delete.",
      "Builder: field types and ready questions on the left, the form in the middle, settings on the right.",
      "Forms without an exam: older forms that can be linked to this exam."
    ],
    controls: [
      "Two forms of one exam cannot have the same name. A section cannot repeat a question, and a dropdown needs at least two options.",
      "After a student has submitted a form, the form itself cannot be deleted, its fields cannot be removed and their type cannot change. Make it Inactive to stop using it.",
      "If two forms of an exam are Active, students must choose one. Keep one Active.",
      "Programwise form, 1a, 2 and 2a still choose forms by program and exam type."
    ],
    troubleshooting: [
      "An older form is missing from the popup: it has no exam yet. Click View and link in the yellow message, then Link. If no message appears, its academic year, program or exam type is different; use New form > Copy a form.",
      "Student sees No form has been set up yet: create or link a form for that exam, make it Active, and check that its card has no message about a renamed exam. Click Update if it has.",
      "Save says someone else changed the form: close the form, open it again and repeat your change.",
      "A field cannot be removed: students have already submitted this form. Copy it to make a changed version.",
      "Student cannot open Programwise form 2b or 2c: grant it in Student menu management.",
      "Programwise form 2c shows Not set beside a remedial fee: the message above the course table gives the reason. Exam fees has no entry for that course code, has it only under another exam code or academic year, the entry is Inactive, its Supplementary fee is 0 (the Regular fee is not used), or entries of the course have different supplementary fees. Correct the entry, then load the form again. A form already submitted keeps the fee of that time; the message says so and shows the fee Exam fees has now.",
      "A remedial course itself is missing in 2c: like 2b, it lists only courses with status Fail in the marks of the exam's academic year, the student's program code and the exam's semester."
    ],
    links: [["/exam-coordinator-dashboard-2", "Exam coordinator dashboard 2"], ["/exam-coordinator-dashboard", "Exam coordinator dashboard"], ["/conduct-exam-master", "Create exam"], ["/studentmenumanagement", "Student menu management"]]
  },
  {
    title: "Delete and Archive Exam Form Submissions",
    summary: "Take back exam forms that were sent by mistake, so the students can send them again. The fee and the exam roll entries are reversed too, and everything is kept in the Archived tab.",
    workflow: [
      "Open Dashboard > Exam coordinator dashboard 2, choose the program, the academic year and the exam, then click Exam forms. In Exam conduct dashboard, click the Exam form box beside the program and open the form builder.",
      "Click the Submissions tab. Search or click a card to find the students, then tick one or more submissions.",
      "Click Delete selected. The popup shows how many forms, how much exam fee and how many exam roll entries will be reversed, how much paid money moves to the credit ledger, and lists the students who cannot be deleted with the reason.",
      "Enter the reason and click Delete.",
      "Open the Archived tab to see who was deleted, when, by whom and why. Click a row for the answers, documents, ledger entries and exam roll entries. Click Excel to download the list.",
      "Tell the students. They open the same Programwise form, choose the exam and submit again. The Archived tab then shows Submitted again."
    ],
    controls: [
      "Three things are reversed together: the submission, its exam fee in the student ledger, and its courses on the exam roll. If one fails for a student, nothing is changed for that student.",
      "If the exam fee is already paid, fully or partly, the money moves to the credit ledger of the student (Fees dashboard admin > Credit ledger, source Exam form). It can be used once, for the new exam form or any other fee.",
      "The paid fee stays in the student ledger as a closed entry with balance 0, because the receipt and the collection reports need it. Its receipt cannot be cancelled and it cannot be refunded again.",
      "A submission is not deleted if the fee has a concession, a refund is in progress, an online payment or a cheque is waiting, exam attendance or marks are entered, or there is an answer book or a UFM case.",
      "Exam roll entries your office added before the student sent the form stay on the exam roll.",
      "If the student sent another form for the same exam, the courses of that form stay on the exam roll.",
      "Up to 200 submissions can be deleted at a time. Seat numbers and barcodes of the removed entries are lost."
    ],
    troubleshooting: [
      "The popup says a refund is in progress: finish or reject it in Fees dashboard admin > Refund and cancellation, then delete the submission.",
      "The student must not pay twice: after the new form is sent, collect the new exam fee with the credit in Fees dashboard admin > Counter fee > Counter fee with credit, or let the student use the credit on the Pay fees page.",
      "The student still cannot submit: the form may be closed. Check the last date of the form and that the exam is open for forms. If the student has another submission for the exam, delete that too.",
      "The student is still on the exam roll: your office had added the student before the form was sent. Remove the student from the exam roll if needed.",
      "A deleted submission is not in Archived: open the same program, academic year and exam from which it was deleted."
    ],
    links: [["/exam-coordinator-dashboard-2", "Exam coordinator dashboard 2"], ["/exam-conduct-dashboard", "Exam conduct dashboard"]]
  },
  {
    title: "Exam Coordinator Dashboard 2",
    summary: "A drill-down for exam coordinators: your programs, then academic years, then each exam with live counts and popups to view and add records.",
    workflow: [
      "Open Exam coordinator dashboard 2. The banner shows your name and totals; each program assigned to you is a card with the number of exams configured.",
      "Click a program to see academic year cards with the number of exams by type.",
      "Click an academic year to see each exam as a card.",
      "Click an exam to see boxes for Examroll entries, Exam forms, Students, Barcodes, Courses, Timetable, Exam fees, Exam fines, Interim components and Marks entry.",
      "Click a box to open its details in a popup with search, Excel export and New to add a record. Barcodes can be generated from the popup.",
      "Use the breadcrumbs or the browser Back button to go up a level."
    ],
    screens: [
      "Program cards: program name and code, exams configured.",
      "Year cards: academic year with exams split by type.",
      "Exam boxes: a count for each part of the exam; empty parts show 0.",
      "Popup: grid with search, export, New (same forms as Exam coordinator dashboard)."
    ],
    useCases: [
      "Check before the exam that every student has an exam form, a barcode and an examroll entry.",
      "Add missing timetable rows or fees for one exam without leaving the dashboard."
    ],
    controls: [
      "Only programs assigned to you as exam coordinator are shown, within your institution.",
      "The same records and rules as Exam coordinator dashboard are used."
    ],
    troubleshooting: [
      "No program cards: you are not assigned as coordinator for any program, or the page is not granted in Menu access.",
      "An exam is missing: it must be created in Create exam for that program and academic year.",
      "Counts are 0: no records exist yet for that exam code; add them from the popup."
    ],
    links: [["/exam-coordinator-dashboard-2", "Exam coordinator dashboard 2"], ["/conduct-exam-master", "Create exam"]]
  },
  {
    title: "Generate MCA Marksheet 2 (PDF, ZIP, Blockchain QR)",
    summary: "Generate marksheets in the designed format for one or many students, download as PDF or ZIP, store them on the blockchain and print a QR that opens a public verified copy.",
    workflow: [
      "Open Generate MCA marksheet 2 and load students with the filters; tick the students you need.",
      "Pick the Marksheet semester - the list shows only semesters that have marks for the ticked students. Optionally choose Academic year and Exam (needed when a semester has more than one exam).",
      "Set Date of issue, Class configuration program and Grading template (evaluation page) if needed.",
      "Under Marksheet design set the header lines, tagline, signatory title, signature image, notes, watermark (logo in the centre or an image link, strength and size). The design is saved in this browser for your institution.",
      "Tick Only students who passed every subject to skip students with F, Fail, AB, Absent or missing grades.",
      "Tick Store each marksheet in blockchain first to give each PDF a statement number and a QR code.",
      "Click Preview to check the first student, then Download. One student gives a PDF; many give a ZIP. Students skipped or without marks are listed in not-generated.txt inside the ZIP."
    ],
    screens: [
      "Student grid with selection and filters.",
      "Marksheet options: semester, year, exam, date of issue, pass-only and blockchain switches.",
      "Marksheet design: header text, notes, abbreviations, evaluation page, watermark controls.",
      "Progress bar with Stop while generating many PDFs.",
      "QR tile in the footer: scanning or clicking it opens /verify-mca-marksheet with a Verified banner and a Download PDF button - no login needed."
    ],
    useCases: [
      "Issue semester marksheets for a whole class in one ZIP.",
      "Give employers a QR they can scan to confirm the marksheet has not been altered."
    ],
    controls: [
      "Marks are matched by enrollment no and the chosen semester only.",
      "Students who have not passed are skipped before anything is stored on the blockchain.",
      "The public page shows only what is printed on the marksheet and flags a newer version or tampering."
    ],
    troubleshooting: [
      "No data loaded: choose the Marksheet semester that has marks; the student's current semester may be different.",
      "A passed student was skipped: run Process Percentages And Grades and Process Final Grade in MCA marksheet entry.",
      "No QR on the marksheet: tick Store each marksheet in blockchain first.",
      "QR opens localhost: generate final copies from the deployed site.",
      "Logo or photo missing only in the PDF: the image storage must allow cross-site loading (CORS)."
    ],
    links: [["/mca-marksheet-print-2", "Generate MCA marksheet 2"], ["/verify-mca-marksheet", "Public verification page"]]
  },
  {
    title: "Exam Ayurveda (BAMS examiner marks)",
    summary: "A separate module for Ayurveda exams: create exams, assign each course to examiners 1, 2 and 3, let each examiner enter marks question-wise or as a total, then compare, apply a rule and download the final marks. It is not linked to fee collection.",
    workflow: [
      "Exam Ayurveda > Exams and examiners (/exam-ayurveda/dashboard): click New exam and enter the title, group (External, Internal or Repeater), month, year, start and end dates, form filling last date, fine per day and late fine per day.",
      "Click an exam card, then Assign course: choose the academic year, program code, semester, course and course code, the marks-entry dates, pass percentage and examiners 1, 2 and 3 (3 is optional, for third evaluation). The popup shows how many students will load.",
      "The question pattern defaults to the BAMS UG format: Q1 20 MCQs of 1 mark, Q2 8 short answers of 5 marks, Q3 4 long answers of 10 marks, total 100. Change it per course if needed.",
      "Examiners open Exam Ayurveda > My marks entry (/exam-ayurveda/marks-entry). Only courses where they are an examiner appear. They click a course, choose Question-wise or Total marks, type marks for every student (Enter moves down), or download the Excel template, fill it and upload it. Save draft any time, then Submit marks.",
      "Exam office opens Exam Ayurveda > Compare and final marks (/exam-ayurveda/results), clicks a course, checks each examiner's tab, chooses a rule (average of 1 and 2, best of 1 and 2, third evaluation when the gap is above a limit, average or best of all, or one examiner only) and rounding, then clicks Finalise.",
      "On a course of Compare and final marks, Print or PDF gives the statement of marks in university format (university name, exam, program, subject, each examiner, final marks, result and signatures); Excel gives the same data plus one sheet per examiner.",
      "After assigning a course, the Allotment letters popup opens: preview each examiner's letter, print it, download it as PDF or click Send by email (optional CC). A blue mail icon on the course card shows the letter was emailed. Reopen it any time with Allotment letters on the course card.",
      "Exam Ayurveda > Student marksheets (/exam-ayurveda/marksheet): choose the exam, program and semester to see every student's marks in each course, total, percentage and result. Print or download all marksheets as one PDF, tick students to print only those, or print one from its row.",
      "Program and course are chosen from searchable lists by name; the program code and course code fill in automatically. Type a new name and code only if it is not in the list."
    ],
    useCases: [
      "Double valuation of BAMS theory papers with a third examiner for large differences.",
      "Internal, external and repeater exams kept separately with their own dates and fines."
    ],
    controls: [
      "Students come from users with role Student whose program code and semester match the course.",
      "The same person cannot be two examiners for one course, and only staff users can be examiners.",
      "The same course cannot be assigned twice in one exam, and the same exam title cannot repeat for the same group, month and year.",
      "Marks must be 0 up to the question maximum (or the paper total), in whole or half marks. Submit is refused while any student is blank; tick Absent for absent students.",
      "Marks can be saved only between the marks-entry dates. Once finalised, the course is locked until it is reopened with a reason."
    ],
    troubleshooting: [
      "Examiner sees no course: their login email must be the one chosen as examiner 1, 2 or 3, and their role needs menu access to /exam-ayurveda/marks-entry.",
      "No students in the sheet: check the course program code and semester exactly match the students' user records (role Student).",
      "Save is refused with Marks entry is open from: today is outside the marks-entry dates; edit the course dates on Exams and examiners.",
      "Upload skipped rows: Reg no must match a student of this course, and marks must not be above the maximum. Use the template so the headings match.",
      "Finalise refused: examiner 1 and 2 must both submit (or the examiner used by the rule), and students flagged for third evaluation need examiner 3 marks.",
      "Need a correction after submit: on Compare and final marks open the examiner tab and click Unlock for correction (reopen the course first if it is finalised).",
      "Allotment letter not sent: the institution needs an active Email configuration with SMTP details, and the examiner's login email must be valid. The popup shows the exact error.",
      "University name missing on prints: edit the exam and fill University / institution name.",
      "Marksheet shows Pending or Incomplete: some courses of that program and semester are not finalised yet. Program or course not in the list: it comes from the regulation course map, program master or earlier courses; type the name and code instead."
    ],
    links: [["/exam-ayurveda/dashboard", "Exams and examiners"], ["/exam-ayurveda/marks-entry", "My marks entry"], ["/exam-ayurveda/results", "Compare and final marks"], ["/exam-ayurveda/marksheet", "Student marksheets"]]
  },
  {
    title: "Pre Exam Ayurveda (exam, forms, seat numbers, question papers, barcodes and internal marks)",
    summary: "A separate module that prepares an Ayurveda exam: create the exam, schedule the papers, build the exam roll from regular and remedial students, print exam forms with photos, approve candidates after checking attendance, give seat numbers, print hall tickets, appoint paper setters, collect and select question papers, print answer book barcodes, and enter internal, elective and practical marks. It is not linked to fee collection.",
    workflow: [
      "Pre Exam Ayurveda > Create exam (/pre-exam-ayurveda/create-exam): click New exam and choose the academic year, program (searchable; the program code fills in), semester, exam start and end dates, and the minimum attendance (75% by default).",
      "Pre Exam Ayurveda > Exam schedule (/pre-exam-ayurveda/schedule): choose the academic year, then search for the exam. Click Add paper, pick the course (only courses of that program and semester are listed; the course code fills in), the type (Paper 1 to 4 or Practical), exam date, exam time, optional end time (printed on the hall ticket) and percentage.",
      "For bulk entry on Exam schedule click Excel template, fill one row per paper (course code, type, exam date, exam time, percentage) and click Upload Excel. Rows already scheduled are skipped and every bad row is listed.",
      "Pre Exam Ayurveda > Exam form entry (/pre-exam-ayurveda/exam-form): choose the academic year and exam. Regular lists all students of the program code and semester; Remedial lists students who failed a finalised course in Exam Ayurveda, with the failed courses. Tick students in either list and click Add to exam roll. Remove students from the roll with Remove.",
      "Pre Exam Ayurveda > Exam form print (/pre-exam-ayurveda/form-print): choose the academic year and exam. Every candidate is shown with photo. Print forms (one A4 form per student with the institution name, logo, address, photo and papers), Download PDF, or Print photo list. Tick students to print only those.",
      "Pre Exam Ayurveda > Confirm students for exam (/pre-exam-ayurveda/confirm): choose the academic year and exam. Each candidate shows the photo, attendance percentage and status. Tick students and click Approve; use Undo approval to move them back to Pending.",
      "Pre Exam Ayurveda > Seat numbers (/pre-exam-ayurveda/seat-numbers): choose the academic year and exam. Students approved on Confirm students are listed. Click Generate seat numbers, check the prefix, start number and digits, and generate. Students approved later get the next numbers. Regenerate all changes every seat number.",
      "Pre Exam Ayurveda > Print hall tickets (/pre-exam-ayurveda/hall-ticket): choose the academic year, then tick one exam, several exams or Select all exams. Generate hall tickets (PDF) saves all of them in one file, one A4 landscape page per student in the university format; Print sends them to the printer. Tick students or a whole exam to generate only those, and use the eye icon to preview one ticket. Hall ticket details (top right) holds the university name, address, email, website, faculty and instructions, plus the Speciality and Year/Semester line of each selected exam.",
      "Pre Exam Ayurveda > Invite practical examiner (/pre-exam-ayurveda/invite-examiner): for practical courses only. Choose the exam, click New invite, then choose the course (code fills in), practical examiner, type External or Internal, from and to dates, status Send for approval, and Send notification Yes or No. On an approved invite use Send email or WhatsApp (through Ping: choose the configuration and template, check the number and values, then send). Cancel invite asks for a reason, takes the course away from the examiner at once and can email or WhatsApp the cancellation; Invite again sends a cancelled invite for approval again. Message log lists every email and WhatsApp, sent or failed, for the whole exam or one examiner, with the text sent and an Excel download.",
      "Pre Exam Ayurveda > Invite theory examiner (/pre-exam-ayurveda/invite-theory-examiner): works like Invite practical examiner but is for theory courses only, to appoint paper setters. Each page shows only its own kind of course; invites from both need approval on Approve examiners.",
      "Both invite pages: switch between Cards and Grid, search, filter by status, click a grid heading to sort, and use Export for Excel, PDF, CSV or Print. The export holds only the examiners shown on the screen, in the same order.",
      "Pre Exam Ayurveda > Approve examiners (/pre-exam-ayurveda/approve-examiner): approve or reject each invite. If Send notification is Yes, the email goes out when the invite is approved.",
      "Pre Exam Ayurveda > Syllabus and paper format (/pre-exam-ayurveda/course-files): choose the exam and, if needed, a course, and upload the syllabus and paper format as PDF or Word files up to 8 MB.",
      "Pre Exam Ayurveda > Paper setter order (/pre-exam-ayurveda/setter-order): every approved paper setter with syllabus, paper format, exam date and paper status. Click Send notification to email the order with both files attached, or tick several and notify them together.",
      "Pre Exam Ayurveda > Submit paper (/pre-exam-ayurveda/submit-paper): paper setters see only their own approved courses. Open a paper, write each question in its text box, and add symbols, equations, drawings or images from the buttons on the question. Save draft at any time, use Preview to see the paper format, then Submit paper.",
      "Three question paper formats, each with its own page: Submit paper (/pre-exam-ayurveda/submit-paper) is the BAMS format, 100 marks; Submit paper - Nursing format (/pre-exam-ayurveda/submit-paper-nursing) is 75 marks in Section I and II with multiple choice, a long question with an OR, short notes and short answers (any three); Submit paper - BCA format (/pre-exam-ayurveda/submit-paper-bca) is 50 marks in Section I and II with multiple choice, short questions and two OR questions. All three have the same courses, so open the page of the format you need. A draft in another format shows Use this format, and is replaced only when you save.",
      "Right answer of an MCQ: on any Submit paper page click the letter A, B, C or D beside the option; it turns green. Preview has Question paper and Answer key tabs. The right answers are never printed on the question paper. Paper selection shows how many answers are marked, and examiners see them with the MCQ answers button on Enter marks after the paper is accepted. Excel on the Submit paper page fills many questions, options and right answers at once; the template has all question numbers and a Sample sheet.",
      "Pre Exam Ayurveda > Paper selection (/pre-exam-ayurveda/paper-selection): choose the exam and course, View each submitted paper, then Accept or Reject with a reason. Accepted papers move to the Accepted tab. A rejected paper goes back to the paper setter, who can change and submit it again.",
      "Pre Exam Ayurveda > Answer book barcodes (/pre-exam-ayurveda/barcodes): choose the exam, course and paper, click Generate barcodes, then Print preview to see the A4 pages (16 labels a page, in the university format) and Print, or Download PDF. The left half of each label has the program, exam date, barcode and course and goes on the answer book; the right half has the seat number, exam month and course. Print at 100% scale (no Fit to page). Student names and barcode numbers are shown on the screen only, not on the labels. If a scanner does not read a barcode, print again at 100% on a printer with enough toner, and set the scanner to read Code 39. Barcodes made before this format have longer numbers, so they print wider but still work.",
      "Pre Exam Ayurveda > Internal marks entry (/pre-exam-ayurveda/internal-marks) for compulsory theory courses, Elective marks entry (/pre-exam-ayurveda/elective-marks) for elective theory courses and Practical marks entry (/pre-exam-ayurveda/practical-marks) for practical courses: choose the exam and course, enter the maximum marks, choose Present or Absent for each student, enter marks, Save draft, then Submit marks. Excel template and Upload Excel fill many students at once.",
      "Exam Ayurveda > Student marksheets adds the submitted internal, elective and practical marks to the external marks. Check the exam in Take internal marks from, or clear it to print external marks only."
    ],
    troubleshooting: [
      "Exam not saved, overlaps another exam: an exam for the same academic year, program code and semester already covers some of those dates. Change the dates or edit that exam. Exam names must also be unique within an academic year.",
      "Cannot change program or semester of an exam: it already has a schedule or students in the roll. Dates can still change as long as every scheduled paper stays inside them.",
      "Schedule refused: the date is outside the exam dates, the same course and type is already scheduled, another paper of this exam is at the same date and time, or the percentages for one course would go above 100%.",
      "No courses in the course list: the regulation course map has no courses for that program code and semester. Add them there first.",
      "No regular students: student users must have the same program code and semester as the exam. No remedial students: only students with result Fail in a finalised Exam Ayurveda course of that program and semester are listed.",
      "Add to exam roll refused: a student cannot be both regular and remedial, and a student already in the roll cannot be added again.",
      "Photo or logo missing on the forms: upload the student photo in the student profile, and set the institution name, logo and address in Institution details.",
      "Attendance shows No attendance: no class attendance is recorded for that reg no in this program and semester. Approving students below the minimum or with no attendance needs a reason, which is saved with the approval.",
      "Cannot remove a student from the roll: they are already approved. Undo the approval on Confirm students first.",
      "No students on Seat numbers: only students approved on Confirm students for exam are eligible. Seat number already used: change the prefix or the start number.",
      "Student missing from hall tickets or barcodes: they have no seat number yet. Generate it on Seat numbers. Photo or logo missing in a downloaded PDF: use Print and choose Save as PDF. Time shows Onwards on the hall ticket: enter the End time of that paper on Exam schedule. Wrong university name, faculty or speciality: change it in Hall ticket details. Hall ticket details not saved because they were changed by someone else: reload the page and enter them again.",
      "Examiner email not sent: add an active configuration in Email configuration, then use Send email on Invite theory examiner or Invite practical examiner. A failed email does not undo the approval. No email goes out before approval. The reason for a failed email is in Message log. Emails marked Earlier in the log were sent before the log existed, so only the date is known.",
      "WhatsApp to an examiner not sent: it needs an active Ping WhatsApp configuration, an active WhatsApp template with provider Ping, WhatsApp credits and a valid number. Not confirmed means Ping gave no clear answer: check Ping before sending again. Sent means Ping accepted the message, not that it was read. Invite cannot be cancelled: a question paper of that examiner is already accepted, or the invite is a draft or rejected (delete it instead).",
      "Cannot change an approved invite: only its To date can be changed. Paper setter not in the list: they need an active staff user with an email address.",
      "Course or older invite missing on an invite page: practical courses are on Invite practical examiner and theory courses on Invite theory examiner, by the course type in the regulation course map. Export button is disabled: no examiner matches the search or status.",
      "Submit paper shows no courses: the invite must be approved and must use the login email of the paper setter. Paper is read-only: today is outside the from and to dates, or the paper is already submitted or accepted. Ask the examination section to extend the To date or reject the paper.",
      "Paper cannot be submitted: every question needs text or a figure, and each multiple choice question needs all four options.",
      "Course missing on a marks entry page: check course type (Theory or Practical) and delivery type (Compulsory or Elective) in the regulation course map for the program code and semester.",
      "Marks cannot be submitted: a student has no attendance or marks, or marks are above the maximum. To correct submitted marks click Reopen and give a reason.",
      "Marksheet subject shows Pending: the internal, elective or practical marks of that course are not submitted. The pass percentage applies to the external and internal total. The Remedial list on Exam form entry still uses external results only."
    ],
    links: [["/pre-exam-ayurveda/create-exam", "Create exam"], ["/pre-exam-ayurveda/schedule", "Exam schedule"], ["/pre-exam-ayurveda/exam-form", "Exam form entry"], ["/pre-exam-ayurveda/form-print", "Exam form print"], ["/pre-exam-ayurveda/confirm", "Confirm students for exam"], ["/pre-exam-ayurveda/seat-numbers", "Seat numbers"], ["/pre-exam-ayurveda/hall-ticket", "Print hall tickets"], ["/pre-exam-ayurveda/invite-examiner", "Invite practical examiner"], ["/pre-exam-ayurveda/invite-theory-examiner", "Invite theory examiner"], ["/pre-exam-ayurveda/approve-examiner", "Approve examiners"], ["/pre-exam-ayurveda/course-files", "Syllabus and paper format"], ["/pre-exam-ayurveda/setter-order", "Paper setter order"], ["/pre-exam-ayurveda/submit-paper", "Submit paper"], ["/pre-exam-ayurveda/submit-paper-nursing", "Submit paper - Nursing format"], ["/pre-exam-ayurveda/submit-paper-bca", "Submit paper - BCA format"], ["/pre-exam-ayurveda/paper-selection", "Paper selection"], ["/pre-exam-ayurveda/barcodes", "Answer book barcodes"], ["/pre-exam-ayurveda/internal-marks", "Internal marks entry"], ["/pre-exam-ayurveda/elective-marks", "Elective marks entry"], ["/pre-exam-ayurveda/practical-marks", "Practical marks entry"]]
  },
  {
    title: "Ayurveda Post Exam, Ayurveda Practical and Ayurveda Marks (attendance, answer sheets, OMR, practicals, marking, rechecking, grace marks and marksheet)",
    summary: "Continues from Pre Exam Ayurveda after the papers are written: attendance, answer sheets, OMR reading with AI, allocation of answer books to examiners, marks entry beside the scanned answer sheet, finalising, rechecking, UFM cases and marksheets. It keeps its own marks, separate from Exam Ayurveda, and is not linked to fee collection.",
    workflow: [
      "Ayurveda Post Exam > Attendance (/post-exam-ayurveda/attendance): choose the academic year, exam (exam code fills in) and course (course code fills in). Approved students are listed. Mark Present or Absent, or use Mark the rest Present, then Save attendance. Attendance is one entry per student per course.",
      "Ayurveda Post Exam > Attendance report (/post-exam-ayurveda/attendance-report): choose the exam and course, filter by Present or Absent, then Print preview to print, download PDF or export Excel.",
      "Ayurveda Post Exam > Answer sheet upload (/post-exam-ayurveda/answer-sheets): students marked Present are listed. Click Upload on a student and choose one or more files, or Upload many and let the file names find the students (start each name with the seat, reg or roll number). PDF, JPG or PNG up to 40 MB each.",
      "Ayurveda Post Exam > Answer sheet view (/post-exam-ayurveda/answer-sheet-view): open any uploaded answer sheet and move between students with Previous and Next.",
      "Ayurveda Post Exam > OMR upload (/post-exam-ayurveda/omr): click Add key to save the correct answers and choose whether Exam Ayurveda external marks are updated too. Choose the AI provider (Gemini, Claude, OpenAI or Ollama) and model, then upload the OMR sheets. Clear sheets update the marks at once. Sheets under Needs review are used only after Check and Confirm.",
      "Ayurveda Post Exam > Upload solution (/post-exam-ayurveda/solutions): upload model answers for a course. Examiners open them beside the marks grid.",
      "Ayurveda Post Exam > Assessment order (/post-exam-ayurveda/assessment-order): choose the exam and click Allocate examiners on a course. Set the marks entry dates, pass percentage and question pattern, add examiner 1, 2 and 3, and tick the answer books of each. Books already allocated to another examiner with the same number are greyed out. Allotment letters can be printed or emailed.",
      "Ayurveda Marks > Enter marks (/ayurveda-marks/enter-marks): examiners see only the answer books allocated to them. Click View to open the answer sheet beside the grid, enter marks question-wise or as a total, Save draft, then Submit. OMR marks appear in violet and are locked.",
      "Enter marks also has a page for each format: Enter marks - Nursing format (/ayurveda-marks/enter-marks-nursing) and Enter marks - BCA format (/ayurveda-marks/enter-marks-bca). The exam office chooses the Question paper format in Assessment order; the format of the accepted paper is chosen already. In any three questions only the best three answers count, and the extra one is crossed out. For an OR question enter one mark, for the question the student answered. Finalize marks, Rechecking, Grace marks and Marksheet work the same for all formats.",
      "Troubleshooting - a course is missing on an Enter marks page: it is allocated in another format. The blue message names the page to open. The exam office can change the format in Assessment order until marks are entered.",
      "Troubleshooting - MCQ answers button is not shown on Enter marks: the paper must be accepted in Paper selection, be in the same format as the Assessment order, and have right answers marked by the paper setter.",
      "Troubleshooting - OMR upload reads one section only: in the Nursing and BCA formats choose Q1 or Q5 for the answer key, and enter the other multiple choice section by hand.",
      "Ayurveda Marks > Finalize marks (/ayurveda-marks/finalize): open a course, compare the examiners, choose the rule (average, best of two and others) and Finalise. The final marks can be printed or exported.",
      "Ayurveda Post Exam > Rechecking allocation (/post-exam-ayurveda/recheck-allocation): after a course is finalised, tick answer books and assign them to an examiner who has not marked them, with dates and a reason.",
      "Ayurveda Marks > Rechecking marks (/ayurveda-marks/recheck-marks): the assigned examiner enters and submits the marks. Submitted rechecking marks replace the original marks on the marksheet.",
      "Ayurveda Post Exam > Suspicious list (UFM cases) (/post-exam-ayurveda/ufm): tick students, click Mark as UFM, write remarks and choose whether to keep them on hold. The marksheet of a student on hold is not released.",
      "Ayurveda Practical > Practical allocation (/ayurveda-practical/allocation): choose the exam and click Allocate examiners on a practical course. Set the marks entry dates, pass percentage and maximum marks, add external examiners and, if needed, internal examiners, and tick the students of each. With both, choose the average of the two or external plus internal. Print or email the allotment letters, and unlock submitted marks from the course card.",
      "Ayurveda Practical > Practical marks entry (/ayurveda-practical/marks-entry): examiners log in and see only the practicals and students allocated to them. Mark Present or Absent, enter marks or use Excel template and Upload Excel, Save draft, then Submit. When every examiner has submitted, the marks go to the marksheet.",
      "Ayurveda Marks > Grace marks rule (/ayurveda-marks/grace-rules): choose the exam, click Add course rule, choose the course and enter the maximum grace marks. Set overall limit is the most grace marks one student can get in all courses together.",
      "Ayurveda Marks > Apply grace marks (/ayurveda-marks/apply-grace): choose the exam and course. Original marks, suggested grace, final marks and the new result are shown for every student. Change the grace marks if needed and click Save grace marks. Saved grace counts in the final marks on the marksheet, where it is marked with a star.",
      "Ayurveda Marks > Marksheet (/ayurveda-marks/marksheet): choose the exam. External marks, rechecking and submitted internal, elective and practical marks are combined. Release and print saves the release and opens the print preview for the students who are ready.",
      "Ayurveda Marks > Marks dashboard (/ayurveda-marks/dashboard): choose the exam and course to see examiner 1, 2 and 3 marks, final marks, rechecking marks, marksheet marks and Pass or Fail for each student. Export Excel or print."
    ],
    troubleshooting: [
      "No students in a course: approve them on Pre Exam Ayurveda > Confirm students for exam. Remedial students appear only in the courses they failed.",
      "A student is missing on Answer sheet upload, OMR upload or Assessment order: mark the student Present on Attendance first.",
      "Attendance cannot be changed from Present: delete the uploaded answer sheet and remove the student from the Assessment order first. After Finalise it is locked.",
      "A file was not matched in Upload many: rename it so that it starts with the seat, reg or roll number, for example R101.pdf or R101_2.pdf.",
      "Upload says the file is too large for database storage: add an active default AWS configuration, which allows files up to 40 MB.",
      "AI provider shows not configured: add an active API key for it in AI configuration, or an active Ollama configuration. Ollama reads JPG and PNG only, with a model that can read images.",
      "OMR says needs review: a bubble was hard to read, two options were marked, or the seat number on the sheet is different. Click Check, correct it and confirm.",
      "OMR marks did not reach Exam Ayurveda: the course there must be open, have the same question pattern, and the examiner must not have submitted or be using total marks.",
      "Marks cannot be saved: check the marks entry dates on Assessment order, or ask the exam office to unlock a submitted sheet on Finalize marks.",
      "Finalise is refused: every student needs attendance, every examiner used by the rule must submit, and every present student needs an allocated answer book.",
      "A course cannot be reopened: cancel its rechecking on Rechecking allocation first.",
      "A marksheet is Incomplete or cannot be released: finalise every scheduled theory course and submit internal, elective and practical marks. On hold students are released only after the hold is removed on the UFM page.",
      "Grace marks are not suggested: the student must have failed with complete marks, the course needs a grace rule, and the marks needed to pass must fit the course limit and the overall limit. Absent students cannot get grace.",
      "A course shows Pending after grace was given: the marks changed later, for example by rechecking. Open Apply grace marks, check the student and save again.",
      "A grace rule cannot be lowered or deleted: more grace is already applied. Reduce it on Apply grace marks first.",
      "A practical course cannot be allocated: its marks are already entered on Pre Exam Ayurveda > Practical marks entry. Once allocated, that page only shows the marks.",
      "Practical marks are not on the marksheet: every approved student needs an examiner of each type, and all examiners must submit. If one examiner marked a student present and the other absent, unlock one of them to correct it.",
      "A practical examiner sees no course: check the login email on Practical allocation and grant Practical marks entry in Menu access.",
      "A page is missing from the menu: ask the administrator to grant it in Menu access. Examiners need Enter marks and Rechecking marks."
    ],
    links: [["/post-exam-ayurveda/attendance", "Attendance"], ["/post-exam-ayurveda/attendance-report", "Attendance report"], ["/post-exam-ayurveda/answer-sheets", "Answer sheet upload"], ["/post-exam-ayurveda/answer-sheet-view", "Answer sheet view"], ["/post-exam-ayurveda/omr", "OMR upload"], ["/post-exam-ayurveda/solutions", "Upload solution"], ["/post-exam-ayurveda/assessment-order", "Assessment order"], ["/post-exam-ayurveda/recheck-allocation", "Rechecking allocation"], ["/post-exam-ayurveda/ufm", "Suspicious list (UFM cases)"], ["/ayurveda-marks/enter-marks", "Enter marks"], ["/ayurveda-marks/enter-marks-nursing", "Enter marks - Nursing format"], ["/ayurveda-marks/enter-marks-bca", "Enter marks - BCA format"], ["/ayurveda-marks/finalize", "Finalize marks"], ["/ayurveda-marks/recheck-marks", "Rechecking marks"], ["/ayurveda-practical/allocation", "Practical allocation"], ["/ayurveda-practical/marks-entry", "Practical marks entry"], ["/ayurveda-marks/grace-rules", "Grace marks rule"], ["/ayurveda-marks/apply-grace", "Apply grace marks"], ["/ayurveda-marks/marksheet", "Marksheet"], ["/ayurveda-marks/dashboard", "Marks dashboard"]]
  },
  {
    title: "Ayurveda exam dummy data generator",
    summary: "Fills every Ayurveda exam module with sample data for training, using your existing students and staff. It is in the Settings menu.",
    workflow: [
      "Settings > Ayurveda exam dummy data generator (/settings-ayurveda-exam-dummy-data): only users with role All or Sysadmin can use it. Check the 5 students, choose 3 different examiners whose logins you can use, then click Generate dummy data. The progress bar shows each of the 16 steps.",
      "It creates a new program and 5 subjects with codes that start with DUMMY, a Completed exam that is finished up to the marksheet, and a Practice exam where marks are left open. Students and examiners come from existing users. No user is created or changed and no email is sent.",
      "The final result shows the 5 marksheets with grace marks, one failed student and one on hold. Logins to try next lists who can enter marks, practical marks, rechecking marks, grace marks and marksheets, and on which page.",
      "Delete dummy data: type the code shown to delete the dummy program, its subjects, both exams and everything entered for them. It cannot be undone. Delete it before generating again."
    ],
    troubleshooting: [
      "Fewer than 5 students are found: 5 active users with role Student and a registration number are needed.",
      "Generation stopped at a step: read the message, delete the dummy data and generate it again. If the page was closed while running, open it and click Continue.",
      "An examiner shows No access: grant the page to the role in Menu access. Passwords are never shown, so use the password the person already has."
    ],
    links: [["/settings-ayurveda-exam-dummy-data", "Ayurveda exam dummy data generator"]]
  }
];

const profileSections = [
  {
    title: "Custom Fields And Profile Layout",
    summary: "Create rolewise custom fields and arrange editable profile fields into ordered tabs for data capture.",
    workflow: [
      "Create custom fields with label, type, required flag, and editable flag.",
      "Bulk upload fields where many departments or roles need different information.",
      "Create profile layout by role and order fields into tabs.",
      "For student pages, use the student menu and preload data by global student identifiers.",
      "Review layout after adding new custom fields so they appear in forms and templates."
    ],
    useCases: [
      "Collect faculty research IDs, employee compliance numbers, student ABC ID, guardian information, or institutional metadata.",
      "Separate student, faculty, admin, alumni, and non-student employee profiles.",
      "Control what users can self-edit and what needs office approval."
    ],
    controls: [
      "Do not show internal fields such as colid, user, customfields.$, or empty hidden academic fields.",
      "Required editable fields should block submission when blank.",
      "Layout and display layout are separate and should not be mixed."
    ],
    links: [["/usercustomfields", "User custom fields"], ["/userprofilelayout", "Profile edit layout"], ["/userprofiledisplaylayout", "Profile display layout"]]
  },
  {
    title: "Profile Edit, Documents, Consent, And Approval",
    summary: "Users edit profile data and upload documents, then changes move through rolewise approval with field-level comments.",
    workflow: [
      "User gives data processing consent before the edit form is enabled.",
      "User edits allowed fields and uploads photo or required documents through AWS.",
      "Submission creates pending approval records without overwriting approved profile values immediately.",
      "Approver selects a student or user, reviews all pending data and documents, and bulk approves or rejects.",
      "Approval audit logs store user, IP address, timestamp, field, old value, new value, and action."
    ],
    useCases: [
      "Student updates address, phone, documents, and profile photo.",
      "Employee updates academic and employment records with evidence.",
      "Compliance team verifies documents and retains DPDP/GDPR consent audit."
    ],
    controls: [
      "If consent is not given, edit forms should remain inactive and show a consent link.",
      "Rejected fields should remain visible to the submitter with comments.",
      "Document requirements should load in configured category and order."
    ],
    links: [["/userprofileedit", "Profile edit"], ["/studentprofiledynamic", "Student profile edit"], ["/userdocumentrequirements", "Document requirements"], ["/userdocumentupload", "Document upload"], ["/userprofileapprovalworkflow", "Profile approval workflow"], ["/userprofileapproval", "Profile approval"], ["/userprofileapprovalstudent", "User profile approval"], ["/userprofileapprovalreport", "Profile edit report"], ["/userprofileauditlog", "Profile audit log"]]
  },
  {
    title: "Profile Display And Print",
    summary: "Build rolewise printable profiles from approved and pending values, including mandatory fields, custom fields, photo, documents, academics, and employment details.",
    workflow: [
      "Create display layout by role with section name, section order, fields, and field order.",
      "Open profile print or display page and select the user through filters or logged-in student identity.",
      "Choose whether to show only approved data or include pending submitted values.",
      "Print compact profile with logo, address, photo, documents, academic records, employment records, and non-empty fields only.",
      "Use student profile print from student login without dynamic filters."
    ],
    useCases: [
      "Produce student records for exam, scholarship, hostel, or placement verification.",
      "Print employee profile dossiers for HR, appraisal, audit, or accreditation.",
      "Create rolewise public-safe profile print layouts without exposing irrelevant fields."
    ],
    controls: [
      "For non-student roles, hide semester, section, major, minor, SEC, AEC, VAC, IDC, and similar student-only fields.",
      "Student profile print should match by email and regno.",
      "Custom fields should follow display layout order and section grouping."
    ],
    links: [["/userprofileprint", "Profile print"], ["/userprofilelayoutdisplay", "Profile display page"], ["/useracademicdetails", "Academic details"], ["/useremploymentdetails", "Employment details"], ["/userfullprofile", "Admin full profile"], ["/myfullprofile", "My full profile"]]
  }
];

const userManagementSections = [
  {"title": "Student Data Change", "summary": "Change student records by email, one student or many from Excel, and carry a new reg no or program to the student ledger and attendance. Menu: Repair and maintainance > Student data change.", "workflow": ["Choose what also changes when the reg no or program changes: Student ledger, Attendance, or only some attendance types.", "Choose All records of the student, or Only records with the old program code.", "Click Bulk upload. Download the template, or click Download my students to get the present values of a program and year.", "Fill the Email and the columns to change. Empty cells change nothing.", "Choose the file. Every row is checked, and you see before and after for each student. Nothing is saved yet.", "Look at New reg no or program, Errors and the yellow warnings. Tick the confirmation and click Change students.", "The result shows before and after of every record: one tab for the student record, one for the ledger and one for each attendance type.", "For one student, click One student, enter the email, edit the fields and click Check changes.", "Changes made keeps every upload. Click it to see before and after again, or download it in Excel or PDF."], "useCases": ["Correct phone numbers and addresses of a whole class.", "Give final reg nos to students admitted with temporary ones.", "Correct a wrong program code with its fees and attendance."], "controls": ["The email finds the student and is never changed here.", "Program, semester, section, regulation, category and quota must be in their masters. Program or Program code is enough; the other one is filled.", "A reg no of another person is refused. If two students share the present reg no, ledger and attendance cannot be told apart, so the row is refused.", "Only the reg no, program and program code of ledger and attendance records change. Amounts, balances and present or absent stay the same.", "Ledger entries closed by an earlier program transfer get the new reg no but keep the old program.", "Admin attendance, value added course and extra curricular attendance hold no program of the student, so only the reg no changes there.", "Marks, exam roll, credit ledger, library and other pages keep the old values.", "There is no undo button. To go back, upload the before values."], "troubleshooting": ["No student of this institution has this email: check the spelling, and that the login has the role Student in this institution.", "Program is not in Program master: add it there, or correct the code.", "Has the same present reg no: use Duplicate regno first, or untick ledger and attendance.", "Already has records with the new reg no: old records exist under that reg no. They will join this student, so check them first.", "Not updated: open that tab to see the reason. Click Try again after correcting it."], "links": [["/student-data-change", "Student data change"], ["/duplicate-regno-repair", "Duplicate regno"]]},
  {
    title: "User And Student Master Data",
    summary: "Create and maintain user records, student records, custom fields, photos, documents, passwords, and role-based access.",
    workflow: [
      "Use User data upload for broad user data and Student data upload for student-specific academic records.",
      "Use dropdowns for academic year, admission year, gender, category, semester, regulation, program, and subject choices.",
      "Generate strong passwords manually, one by one, or during bulk upload.",
      "Generate scholar numbers from academic year, program code, and sequence.",
      "Use bulk delete only after selecting rows intentionally in the grid."
    ],
    useCases: [
      "Batch upload a newly admitted student cohort.",
      "Create non-student users such as faculty, counselors, finance, warden, librarian, and exam cell.",
      "Maintain updated photo, ABC ID, specialization, medium of instruction, and program records."
    ],
    controls: [
      "For non-student users, student-only fields should be stored as NA and hidden.",
      "Status Active should be stored as 1 and Inactive as 0.",
      "Last login expiry controls must be reviewed before creating demo or temporary users."
    ],
    links: [["/userdataupload", "User data upload"], ["/studentdataupload", "Student data upload"], ["/mbuser", "User management"], ["/userphotoupload", "Photo upload"], ["/studentdetails", "Student details"], ["/studentpromotion", "Student promotion"]]
  },
  {
    title: "Organization, Access, Reporting, And Compliance",
    summary: "Manage reporting hierarchy, program access, profile governance, consent, academic/employment details, and user reports.",
    workflow: [
      "Define managers for employees in Organization hierarchy.",
      "Use org chart pages for department and institution-level reporting views.",
      "Assign program access to restrict sensitive programwise finance and academic reports.",
      "Use pivot count reports and student details reports for management summaries.",
      "Collect consent and retain audit logs for data processing."
    ],
    useCases: [
      "Create department org chart for NAAC, NBA, HR, or governance reports.",
      "Audit rolewise users, students by category, semester, state, district, department, or program.",
      "Enable managers in approval workflows for leave, expense, salary, and profile approvals."
    ],
    controls: [
      "User profile approvals should capture comments and field-level actions.",
      "Consent withdrawal should be logged and reflected in profile edit access.",
      "Programwise access should be checked before programwise fee reporting."
    ],
    links: [["/organizationhierarchy", "Organization hierarchy"], ["/departmentalorgchart", "Department org chart"], ["/institutionorgchart", "Institution org chart"], ["/employeereporting", "Employee reporting"], ["/programwiseaccess", "Programwise access"], ["/userpivotreport", "User pivot report"], ["/userpivotcount", "User pivot count"], ["/userconsent", "Consent collection"]]
  },
  {
    title: "Admissions Linked To Users",
    summary: "Convert applications, CRM leads, transfers, cancellations, and refunds into governed user and ledger records.",
    workflow: [
      "Search applicants or leads using dynamic filters.",
      "Confirm admission only after seat, major/minor, category, and fee checks are satisfied.",
      "Generate registration number, password, welcome email, and update admission status.",
      "For cancellation, mark user inactive, calculate refunds, administrative charges, and create refund records.",
      "For program transfer, log old program, update user details, transfer fees, and apply new fee template."
    ],
    useCases: [
      "Bulk admit applicants from dynamic admission forms.",
      "Handle student promotion, transfer, cancellation, and refund workflows.",
      "Create audit-ready user history across admission, transfer, cancellation, and refund events."
    ],
    controls: [
      "Regno generated during admission should also update the admission application.",
      "Admission cancellation should preserve refund mode, reference, and administrative charges.",
      "Program transfer should not lose previously paid amounts."
    ],
    links: [["/dynamic-admission-to-user", "Confirm admission"], ["/admissioncancellation", "Admission cancellation"], ["/refunddetails", "Refund details"], ["/generaterefundletter", "Refund letter"], ["/programtransfer", "Program transfer"], ["/feetransferlog", "Fee transfer log"]]
  },
  {
    title: "User Management Dashboard (Roles, Access And Users)",
    summary: "One drill-down screen to see every role, its users by department or program, grant menu access, and add staff or students with the role already fixed.",
    workflow: [
      "Open User management dashboard. Each role is a card with its user count; use Add role for a new role (Student, All and Sysadmin cannot be added - they are built in).",
      "Click a role card to see its users grouped by department (staff) or program (students).",
      "Click a group to see two boxes: Access control (number of pages allowed) and Users (number of users).",
      "Access control opens a tree of every menu group and page with checkboxes. Search, tick to give access, untick to remove it, then Save. The counter shows pages added and removed.",
      "For the Student role, access control uses Student menu management: pick a program and tick the student pages for that program.",
      "To get the access in Excel, use Export access on the first screen for all roles, or Export Excel inside Access control for one role. The file has one row for each page and one column for each role, with Allow or Deny.",
      "To change many pages together, use Bulk upload access (several roles) or Bulk upload inside Access control (one role). Download the template, write Allow or Deny, and choose the file. It lists only the cells that change, with the access now and the new access. Rows with errors are left out. Then upload.",
      "For students, open the Student role, choose the academic year and click Bulk upload. Each column is one program, such as 2026-27 | BCOM. Choose a program first to export only that program.",
      "Users opens a short list of the role's users with search and Load more. Use Add user: the role is locked, so it is not asked again.",
      "When adding a student, student fields appear: enrollment no, roll no, program (fills program code), admission year, academic year, regulation, semester, section, gender, category and quota. Institution, program, years, regulation, semester, section and category are chosen from their masters; typing only searches the list. Sections depend on the program and semester. If one is missing, click Add beside Section. Click Add beside Category for a missing category. Click Add beside Quota if the quota is not in the list.",
      "For staff, institution is picked from the list or typed. Use the generate button for a random 12-character password, and copy it before saving.",
      "To find any user, type at least 2 letters of a name, email or phone number in the search box at the top. Matches show name, email, phone, role and department or enrollment no. Pick one to open their profile. You can also click any row in a role's Users list.",
      "The profile opens in tabs. Staff: Personal, Work, Family & address, Account. Students: Personal, Academic, Admission & fees, Family & address, Account. Education appears when education records were saved at admission, and Other shows any remaining filled fields.",
      "Press Edit to change fields in any tab, then Save. Only the fields you changed are saved, and the Save button shows how many. Cancel discards the changes.",
      "In Account you can change the role (staff only), set Active or Inactive, and set a new password with the generate and copy buttons. Leave the password empty to keep the current one.",
      "To add many students, open Users of the Student role and click Upload students. Download a new template each time: institution, program, years, regulation, semester, section, category, quota and gender are dropdowns with your masters of today, and the program code fills in by itself. Choose the program and semester before the section. Fill it in, choose the file, check the rows and upload.",
      "If the file has a quota that is not in the list, those rows show an error. Click the quota to add it, then choose the file again.",
      "To sort the menu of a role, open the role and click Menu order. Drag a menu group by its handle. You can also use the arrows, click the number to type a position, or sort A to Z.",
      "Click a menu group to see its pages on the right, and drag them in the same way. Pages stay inside their own group.",
      "Click Save order. Everybody with this role in your institution sees the new order within about 30 seconds; students see it when they open or refresh a page. Use standard order goes back to the original order.",
      "Masters (/user-management-masters): click the Masters card, the first card on the dashboard. It keeps the lists you choose from when you add users: institutions, faculties, departments, designations, programs, regulations, semesters, sections, categories and quotas. Each list is a card.",
      "Fill the lists from card 1 to card 10, because some use the ones before them. A department needs its institution and faculty. A section needs its program and semester.",
      "Click a list, then Add. For short lists type several names with a comma after each. For sections choose the program, tick one or more semesters and type the sections, for example A, B. Two semesters and two sections make 4 entries.",
      "Bulk upload in every list: download the template, replace the sample rows with your own and choose the file. Every row is checked first, and rows with errors are left out. The other sheets of the template show the names you can use.",
      "A yellow box appears when your present users have a name that is not in the list. Click Check and add, untick wrong spellings, and add the rest together.",
      "Click a card in a list to change it. Use the List view to make many entries active, not active or delete them together. Excel and Print preview are above the list."
    ],
    screens: [
      "Role cards: role name, user count and access summary. All and Sysadmin show All pages with a lock - their access is controlled by the app.",
      "Group cards: department or program with the number of users.",
      "Access control popup: search box, Allowed only filter, menu tree with checkboxes, +added / -removed counter, Export Excel, Bulk upload, Save.",
      "Upload popup: template, file, and a list of changes with Now and New for each page. Blank cells and pages that are not in the file stay as they are.",
      "Menu order page: menu groups on the left, pages of the chosen group on the right, with drag handles, position numbers, arrows, search, Undo changes, Use standard order and Save order.",
      "Users popup: name, email, phone, department and designation for staff; enrollment no, program, semester, section and academic year for students.",
      "Add user form: role chip (locked), name, email, phone, password with generate and copy, institution, staff or student fields.",
      "User search: search box in the header; results show photo or initials, name, email, phone and a role chip.",
      "User profile popup: header with name, email, phone, role, Active or Inactive and enrollment no or department; tabs with titled blocks; Edit, Save (count) and Cancel."
    ],
    useCases: [
      "Give the Accounts role the new fee reports in one place.",
      "Add a batch of counsellors to the Counsellor role without choosing the role each time.",
      "Put Fees at the top of the menu for the Accounts role, with the daily report as its first page.",
      "Check which programs have students and what menu each program's students see."
    ],
    controls: [
      "Everything is limited to your institution.",
      "Menu order only sorts. It never changes which pages a role can open. Sysadmin always keeps the standard order.",
      "The arranged order is used before the Order and Group order numbers of Role allocation and Menu access control.",
      "Access for All and Sysadmin cannot be changed; Student, All and Sysadmin cannot be created or renamed to.",
      "Duplicate email is refused when adding a user.",
      "Passwords, two-factor secrets and device tokens are never shown. Last sign-in, Added by, Created and Last updated cannot be changed.",
      "Only All or Sysadmin users can edit an All or Sysadmin user or give those roles. You cannot change your own role or deactivate yourself. A student cannot be moved to a staff role here."
    ],
    troubleshooting: [
      "Masters: an entry cannot be deleted or its name changed. Users or another list use it; the card shows how many. Make it Not active, so it is no longer offered.",
      "Masters: a dropdown is empty. Add the name in its own list first, for example the institution before the department, and check that it is Active.",
      "Masters: 'This is already added'. Capital and small letters are treated as the same. Programs are kept once for each academic year.",
      "Masters: upload rows show an error because they are sample rows. Replace every row that begins with Sample.",
      "Page not in the menu: grant /user-management-dashboard in Menu access for your role.",
      "Student card missing: it appears once at least one student exists in the institution.",
      "Admission year and academic year always list the current year and the 4 years before it, plus every year in Program master. The current year changes in June. Troubleshooting: an older or future year is missing. Add a program with that academic year in Program master, then open the form again.",
      "No institution suggestions: add the institution in the institution master, or type it.",
      "Access change not visible to a user: they must log in again; a user page exclusion can still hide a page.",
      "Search shows 'Type at least 2 characters' or nothing: type 2 or more letters; for phone numbers type at least 3 digits. Only users of your institution are searched, and only the first 25 matches are shown.",
      "Menu order does not change for a user: check that you arranged their own role, then refresh the page. For the All role, the menu shows only the chosen module and the common groups.",
      "A group is missing in Menu order: the role has no page of that group. Give it in Access control, then come back.",
      "A new page or group is last in the menu: it was added after the order was saved. Open Menu order and drag it to its place.",
      "Dragging does not work: clear the search box first. You can still use the arrows and the position number while searching.",
      "'Somebody else changed this menu order meanwhile': click Reload and arrange it again.",
      "Edit button missing: the user is All or Sysadmin and you are not.",
      "'Another user already has this email' on save: emails must be unique; use a different email.",
      "Role or Status cannot be changed: it is your own account, or the user is a student (their role is fixed).",
      "A field you expected is not in any tab: open the Other tab; fields that are empty there are hidden."
    ],
    links: [["/user-management-dashboard", "User management dashboard"], ["/user-management-masters", "Masters"], ["/mbuser", "User management"], ["/studentmenumanagement", "Student menu management"]]
  },
  {
    "title": "Employee Entry New (Menu System)",
    "summary": "Add one employee once and get a login in every institution where they work.",
    "workflow": [
      "Open Menu System > Employee entry new. Choose the role, department and designation from the lists. Add to list opens the master in a popup if one is missing.",
      "Tick the institutions. The list has your present institution and the ones in Linked institutions.",
      "Enter the name, email and mobile, then the address, city, PIN code, state, country and phone.",
      "Enter a password of at least 8 characters, or click Generate.",
      "Check the usernames. Your present institution uses the email you typed. Every other one gets the same username with a random 2 digit number, such as asha.rao47@example.com. You can change these. The role is the same everywhere.",
      "Click Submit. The employee is added in all ticked institutions, or in none if there is an error. Copy the logins and give them to the employee. They are also saved in Settings > Linked username mapping, so the employee can use one username on the linked login page.",
      "For many employees, click Bulk upload and download the template. Write the institutions separated by a semicolon, or write All. A password is made for each row, so download the result."
    ],
    "screens": [
      "New employee: the form in four parts.",
      "Added by me: the latest 100 employees you added, with search, Excel and print."
    ],
    "controls": [
      "Only a user with full access can give full access (All or Sysadmin).",
      "The password is shown only once, right after saving."
    ],
    "troubleshooting": [
      "An institution is missing: add it in Linked institutions, then come back.",
      "Already has the login: this person is already in that institution. Untick it.",
      "The email is used by another account: type another username for that institution.",
      "No access message: ask the administrator to allow the page in Menu access."
    ],
    "links": [
      [
        "/menu-system/employee-entry",
        "Employee entry new"
      ],
      [
        "/linked-institutions",
        "Linked institutions"
      ]
    ]
  },
  {
    "title": "Linked Username Mapping (Settings)",
    "summary": "One username opens the logins of all linked institutions from one login page.",
    "workflow": [
      "Add the institutions in Settings > Linked institutions first.",
      "Add the employee in Menu System > Employee entry new. The links are saved by themselves.",
      "For people who already have a login in both institutions, open Settings > Linked username mapping and click Add link.",
      "Enter the username and password of this institution. Then select the target institution and enter the target username and password. Both passwords are checked. The roles come from the accounts.",
      "For many links, click Bulk upload and use the template.",
      "Copy the login page link or download its QR code, and give it to your staff.",
      "On the login page the person enters the username and password, selects the institution and clicks Log in. The regular login of that institution opens."
    ],
    "screens": [
      "Login page box: link, copy, open and QR code.",
      "Cards or list: username, role and colid, and the target username, role and colid.",
      "All, Ready and Need attention. Click one to filter."
    ],
    "controls": [
      "Passwords are stored encrypted and are never shown or exported.",
      "A password changed in Manage users or Password in Menu System is updated here by itself.",
      "Removing a link does not delete any login.",
      "After 8 wrong passwords a username is stopped for 15 minutes."
    ],
    "troubleshooting": [
      "Status is Password changed: the target password was changed on another page. Edit the link and enter the new password.",
      "The username or password is not correct: use the username of your own institution, not the one with the 2 digit number.",
      "Not linked to this institution: add the link on this page.",
      "An institution is missing in the dropdown: add it in Linked institutions.",
      "The login link is not complete: copy the link from this page again. It must end with colid and a number.",
      "No access message: ask the administrator to allow the page in Menu access."
    ],
    "links": [
      [
        "/settings-linked-username-mapping",
        "Linked username mapping"
      ],
      [
        "/linked-institutions",
        "Linked institutions"
      ],
      [
        "/menu-system/employee-entry",
        "Employee entry new"
      ]
    ]
  },
  {
    "title": "Manage Users (Menu System)",
    "summary": "Give a new password, or make a login active or inactive, directly in the list.",
    "workflow": [
      "Open Menu System > Manage users and select a role. All its users appear, 50 on a page.",
      "To change a password, tick Edit password. The grey box opens. Type the new password or use the generate button.",
      "Change Active to Yes or No.",
      "Click Save in that row, or Save changes at the top for all changed rows.",
      "For many users, click Bulk upload. Write the email, new password and Active. Leave a cell blank to keep it as it is."
    ],
    "screens": [
      "Table: Sl no, name, username/email, password, edit password, active.",
      "Cards: all, active and not active users. Click a card to filter."
    ],
    "controls": [
      "The present password is never shown. The dots are only a sign that one is set.",
      "Active Yes is saved as 1 and No as 0."
    ],
    "troubleshooting": [
      "The row has a lock: that account has full access, so only a user with full access can change it.",
      "Active cannot be changed: you cannot make your own account inactive.",
      "A row was not saved: read the message under its password box, correct it and save again.",
      "No access message: ask the administrator to allow the page in Menu access."
    ],
    "links": [
      [
        "/menu-system/manage-users",
        "Manage users"
      ]
    ]
  },
  {
    "title": "Role List (Menu System)",
    "summary": "See every role with its users and allowed pages, and add, edit or delete roles.",
    "workflow": [
      "Open Menu System > Role list. Each card shows the users and allowed pages of a role.",
      "Click Add role, enter the role and description, and save.",
      "Click a card to edit it. A role in use keeps its name, but its description can be changed.",
      "Delete a role that is not in use. Open the list view to delete several together.",
      "Bulk upload adds many roles from the template.",
      "Give the new role its pages in User management dashboard > the role > Access control."
    ],
    "screens": [
      "Cards and list view, with search, Excel and print."
    ],
    "controls": [
      "These are the same roles as in Role master and User management dashboard."
    ],
    "troubleshooting": [
      "A role cannot be deleted: users or menu access still use it. Move the users to another role first.",
      "A role is not in the list but users have it: the blue message names it. Click Add role to add it.",
      "No access message: ask the administrator to allow the page in Menu access."
    ],
    "links": [
      [
        "/menu-system/roles",
        "Role list"
      ],
      [
        "/user-management-dashboard",
        "User management dashboard"
      ]
    ]
  },
  {
    "title": "Role Allocation (Menu System)",
    "summary": "Give pages to roles. Every role is also created in all linked institutions.",
    "workflow": [
      "Add the institutions in Settings > Linked institutions first.",
      "Open Menu System > Role allocation. Each card is a role with its users, allowed pages and denied pages.",
      "Click Allocate pages. Choose the menu group and the pages. Select all pages takes the whole group.",
      "Choose the roles, or type a new role and press Enter. A new role is created here and in all linked institutions.",
      "Choose Allow or Deny. Display group name, Order and Group order are optional.",
      "Keep Give the same pages in the linked institutions on, or switch it off to give the pages only here. Then save.",
      "Click a role card to see its pages. There you can edit or delete one rule, or select several and delete them.",
      "For roles made earlier, click Create missing roles. The roles and their pages are copied to the linked institutions.",
      "For many rules, click Bulk upload. Each row has a role, a page address and Allow or Deny."
    ],
    "screens": [
      "Role cards: all, with pages, no pages, and missing somewhere.",
      "All rules: list with filters for role and menu group, Excel and print."
    ],
    "controls": [
      "One role has only one rule for a page. Saving again changes that rule.",
      "Copying never changes a page rule that a linked institution already has.",
      "Deleting a rule here keeps it in the linked institutions unless you switch that on.",
      "All and Sysadmin see every page, so they cannot be set.",
      "These are the same rules as in Menu access control."
    ],
    "troubleshooting": [
      "A role is missing in an institution: click Create on its card.",
      "The new page is not in the user's menu: the user must log in again.",
      "This page address is not in the menu: copy the address from the Pages sheet of the template.",
      "You would lose this page yourself: leave out Role allocation when you deny pages to your own role.",
      "No linked institutions: add them in Settings > Linked institutions."
    ],
    "links": [
      [
        "/menu-system/role-allocation",
        "Role allocation"
      ],
      [
        "/menu-system/roles",
        "Role list"
      ],
      [
        "/linked-institutions",
        "Linked institutions"
      ]
    ]
  },
  {
    "title": "Change Institution",
    "summary": "Bring users of other institutions to the one you are logged in to, one by one or from Excel.",
    "workflow": [
      "Log in to the institution that should get the users.",
      "Open User management > Change institution and enter the access password.",
      "Click Bulk upload and download the template.",
      "Enter one username in each row. Example: asha.rao@example.com.",
      "Fill Old colid only if the same username is in two institutions.",
      "Choose the file. Every row shows the name, role and present institution, or the reason it cannot move.",
      "Click Upload, then Download result if you need a record.",
      "For a single user, click One user, find the username, check From and To, and click Transfer user."
    ],
    "screens": [
      "Cards: users here, users marked Transfer, transfers in and transfers out.",
      "Bulk transfer and Transfer one user.",
      "Transfer history with search, Excel and print."
    ],
    "controls": [
      "Only a user with full access (All or Sysadmin) who knows the access password can use this page.",
      "The colid becomes yours, the previous one is saved as Old colid, and Access type becomes Transfer.",
      "Only the login moves. Fees, attendance, marks and other records stay in the old institution.",
      "You cannot transfer your own login.",
      "User data upload also has Old colid and Access type, in the form, list and template."
    ],
    "troubleshooting": [
      "No user has this username: check the spelling.",
      "Found in two institutions: fill the Old colid.",
      "This institution already has a user with this username: correct one of the two logins first.",
      "The user still sees the old institution: the user must log out and log in again.",
      "A linked login stopped working: link the username again in Linked username mapping."
    ],
    "links": [
      [
        "/change-institution",
        "Change institution"
      ],
      [
        "/userdataupload",
        "User data upload"
      ]
    ]
  },
  {
    "title": "User Allocation (Menu System)",
    "summary": "Change the role of a user here, in a linked institution and in the Linked username mapping, in one step.",
    "workflow": [
      "Link the user first, in Employee entry new or in Linked username mapping.",
      "Open Menu System > User Allocation and select the linked institution.",
      "Select the role. Menu access of the role opens below, with the pages it may open now already ticked.",
      "If needed, open a menu group, tick or untick pages and click Save access. Example: for HOD, open Menu Master and tick Class Entry.",
      "Select the user. Only users linked to that institution are in the list.",
      "Check What will change. It shows the old and new role of each login.",
      "Click Assign role.",
      "Role changes below shows who changed which role and when, with Excel and print.",
      "For many users, click Bulk upload. Each row has the username, institution and role."
    ],
    "screens": [
      "Assign a role: institution, role, user and a preview.",
      "Menu access of the role: a tree of menu groups and pages, with search, Allowed only, and Save access.",
      "Role changes: history with search."
    ],
    "controls": [
      "Three things change together: the original user, the linked user and the mapping. If one fails, none is changed.",
      "Save access changes the pages of everybody who has the role, not only of the selected user.",
      "The tree shows the pages of this institution. The switch below it makes the same changes in the linked institutions.",
      "Changing pages also needs access to Role allocation. Without it the tree is view only.",
      "The user's logins in other linked institutions keep their role. Assign the role there too if needed.",
      "If the role is not in the chosen institution, it is created there with its pages.",
      "You cannot change your own role. Only a user with full access can give or change full access."
    ],
    "troubleshooting": [
      "Assign role asks to save first: save or undo the changes in the tree.",
      "The tree cannot be ticked: ask for access to Menu System > Role allocation.",
      "The user is not in the list: link the username in Linked username mapping.",
      "The user is grey: the reason is written below the name.",
      "The user still has the old menu: the user must log out and log in again.",
      "The institution is missing: add it in Settings > Linked institutions."
    ],
    "links": [
      [
        "/menu-system/user-allocation",
        "User Allocation"
      ],
      [
        "/settings-linked-username-mapping",
        "Linked username mapping"
      ],
      [
        "/menu-system/role-allocation",
        "Role allocation"
      ]
    ]
  },
  {
    "title": "Password (Menu System)",
    "summary": "Change the password of your own login.",
    "workflow": [
      "Open Menu System > Password.",
      "Enter your current password.",
      "Enter the new password. All five points on the right must turn green.",
      "Enter the new password again and click Change password."
    ],
    "screens": [
      "Password strength shows Weak, Good or Strong."
    ],
    "controls": [
      "Only your own password can be changed here. For another user, use Manage users."
    ],
    "troubleshooting": [
      "The current password is not correct: check capital letters. If you forgot it, ask your administrator to set a new one in Manage users.",
      "Too many wrong attempts: wait 15 minutes.",
      "The page is not in the menu: allow it for the role in Menu access."
    ],
    "links": [
      [
        "/menu-system/password",
        "Password"
      ]
    ]
  },
  {
    "title": "Admission Category Change (Menu System)",
    "summary": "Check the fee and payment of a student, then change the quota.",
    "workflow": [
      "Open Menu System > Admission Category Change. Select the academic year and program. The program code fills in by itself.",
      "Select the semester, then the student.",
      "Check the old fee from the fee configuration, the amount paid from the ledger, and the current quota.",
      "Select the new quota. The new fee and the difference appear.",
      "Click Save. The quota in the student's record is changed.",
      "If the ledger should also follow the new fee, change it in the fee pages.",
      "For many students, click Bulk upload and give the reg no and new quota.",
      "Report lists every change with the old quota, new quota, date and user."
    ],
    "screens": [
      "Student ledger: each fee item with amount, concession, paid and balance.",
      "Report: filters by quota and date, with Excel and print."
    ],
    "controls": [
      "Only the quota is changed. The ledger and payments stay as they are."
    ],
    "troubleshooting": [
      "No fee is configured: check Fee configuration new for that academic year, program code, semester and quota.",
      "The new quota is not in the list: add the quota in User management dashboard, then refresh.",
      "The student is not in the list: check the academic year, program code and semester in the student's record.",
      "The student or ledger changed: someone saved a change meanwhile. Load the student again.",
      "No access message: ask the administrator to allow the page in Menu access."
    ],
    "links": [
      [
        "/menu-system/admission-category-change",
        "Admission Category Change"
      ]
    ]
  },
  {
    "title": "DB Backup New (Menu System)",
    "summary": "Download users, fees ledger, fee configuration and examroll of your institution in one ZIP file.",
    "workflow": [
      "Open Menu System > DB Backup new.",
      "Click Download backup and keep the page open. The size received is shown.",
      "Wait for Backup downloaded, then open the ZIP and check that it has four SQL files.",
      "Keep the file in a safe place."
    ],
    "screens": [
      "Four cards show what is in the file."
    ],
    "controls": [
      "The file has personal details, fees and passwords. Do not send it by email or WhatsApp.",
      "It is not a full database backup and there is no restore button."
    ],
    "troubleshooting": [
      "The download stops: check the internet and try again.",
      "No access message: ask the administrator to allow the page in Menu access."
    ],
    "links": [
      [
        "/menu-system/db-backup",
        "DB Backup new"
      ]
    ]
  }
];

const academicSections = [
  {
    title: "Trust, Campus, Social Media And Academic Directors",
    summary: "Keep the details of the trust, campuses, social media pages and academic directors. Menu: University setup.",
    workflow: ["Open University setup > Trust details, Campus details, Social media or Academic directors.", "Click Add, fill the fields marked * and click Save. Click the pencil on a card to change it.", "Use Bulk upload for many. Download the template and replace the sample rows.", "Click a figure at the top to filter. Use the list view to delete several together."],
    useCases: ["Enter the trust first, then choose it in Campus details.", "Record each academic director with the from date and to date. When the term changes, enter the to date of the old director first.", "Update the follower count of each social media page with its date."],
    controls: ["The same trust, registration number, campus, campus code or social media link cannot be added twice.", "Two active directors cannot have the same institution, campus, faculty and department in overlapping dates.", "'Someone else has changed this' means the record changed after you opened it: refresh and try again."],
    links: [["/university-trust-details", "Trust details"], ["/university-campus-details", "Campus details"], ["/university-social-media", "Social media"], ["/university-academic-directors", "Academic directors"]]
  },
  {
    title: "Program Admission Year And Types",
    summary: "Open or close the admission of each program for a year, and set the ways a student can join it. Menu: University setup.",
    workflow: ["Open University setup > Program admission year. Click Set many programs, choose the year, dates and programs, then Save.", "To stop one program, click Close admission on its card. In the list view you can tick several and change them together.", "Open University setup > Program admission types. Add a type such as Regular or Lateral for a program, with the semester the student joins in."],
    useCases: ["Close a full program while the others stay open.", "Let diploma students join in semester 3 with the type Lateral."],
    controls: ["A program without a setting in Program admission year stays open, as before.", "When admission is closed, not started or ended, nobody can start or submit an application for that program and year. Drafts can still be saved.", "Admit from CRM shows only the types added for the chosen program, and fixes the semester. A program without types shows Regular, Lateral and Transfer.", "'This program is not in Program master': add the program there first."],
    links: [["/university-program-admission-year", "Program admission year"], ["/university-program-admission-type", "Program admission types"]]
  },
  {
    title: "BoS Members And Approval",
    summary: "Keep the members of each Board of Studies, and approve them. Menu: University setup > BoS members and Approve BoS.",
    workflow: ["Open BoS members. Click Add BoS member, enter the board, member, role and dates, then Save. The member is in draft.", "Click Send for approval and tick the members.", "The approver opens Approve BoS, checks each board and clicks Approve all or Reject all, or ticks some members. A reason is needed to reject."],
    useCases: ["Add external and industry experts who are not users of the software.", "Print the approved members of a board from Approve BoS."],
    controls: ["You cannot approve members you sent yourself, unless your role is All or Sysadmin.", "A board can have only one chairperson at a time, and a member cannot be added twice for the same dates.", "Changing an approved member puts them back in draft. Members who are approved or waiting cannot be deleted; enter a to date instead.", "Only approved members appear in the BoS member list report."],
    links: [["/university-bos-members", "BoS members"], ["/university-bos-approval", "Approve BoS"]]
  },
  {
    title: "NAD, External Institutes, Teaching Departments And Event Types",
    summary: "More university lists. Menu: University setup.",
    workflow: ["NAD details: add the National Academic Depository registration of each institution with its nodal officer.", "External institutes: add the universities, colleges, hospitals and companies you work with.", "Teaching departments: click Mark departments, choose Teaching or Non-teaching and tick the departments of Department master.", "Calendar event types: add your own types, such as Examination or Festival, and choose if they count as a holiday."],
    useCases: ["See NAD agreements or MoUs that are over with the figure at the top.", "Use your own event types in Academic calendar and its AI page."],
    controls: ["Never enter a NAD password here.", "Holiday and Working day are built in and cannot be added again.", "Exam scheduling skips days whose type counts as a holiday.", "Renaming an event type also renames it in the calendar. A type in use cannot be deleted; make it inactive."],
    links: [["/university-nad-details", "NAD details"], ["/university-external-institutes", "External institutes"], ["/university-teaching-departments", "Teaching departments"], ["/university-calendar-event-types", "Calendar event types"]]
  },
  {
    title: "University Setup Reports",
    summary: "Program list, institute program list, BoS members, officers, intake matrix and academic directors, with filters, Excel and print. Menu: University setup.",
    workflow: ["Open the report in University setup. Reports with an academic year open on the latest year.", "Use the filters, or click a bar of the chart to see only that item.", "Download Excel or open the print preview. Both contain only the rows shown."],
    useCases: ["Institute program list shows a card for each institution. An institution without programs is marked in red.", "Intake matrix compares the seats of each program year by year."],
    controls: ["BoS members come from the BoS assignment and approval matrix in Course design.", "Intake comes from Programwise seat capacity. A dash means no capacity is entered for that year.", "Officers come from University officer list, and programs from Program master.", "A report is empty: add the data in the page named on the screen."],
    links: [["/university-program-list-report", "Program list report"], ["/university-institute-program-report", "Institute program list report"], ["/university-bos-member-report", "BoS member list report"], ["/university-officer-report", "Officer list report"], ["/university-intake-matrix-report", "Intake matrix report"], ["/university-academic-director-report", "Academic director report"], ["/crm2-seat-capacity", "Programwise seat capacity"]]
  },
  {
    title: "Program Master New",
    summary: "Program master without the academic year. Every program here belongs to 2026-27. Menu: University setup > Program master new.",
    workflow: ["Click Add program, enter the program code and name and the other details, then Save.", "Click a program to see all its details. Tick several to change one field for all of them.", "Bulk upload has a template without the academic year column."],
    useCases: ["Use this page when all programs are kept in one academic year."],
    controls: ["The records are the same as in Program master for 2026-27, so a change shows in both.", "The same program code cannot be added twice.", "Programs of other years are not shown here. Use Program master for them.", "A program with courses or students cannot be deleted; set it to Inactive."],
    links: [["/program-master-new", "Program master new"], ["/programmanagement", "Program master"]]
  },
  {"title": "Colour Scheme", "summary": "Choose the colours of the software: top bar and menu, page banners, tables, application forms, lead login, fees receipts and printed documents. Menu: Settings > Colour scheme.", "workflow": ["For matching colours everywhere, click a ready scheme such as Royal blue or Emerald, or Make from two colours. Check the pictures, then click Use everywhere.", "To change one part, click its card. Pick a colour from the square, or type its code like #1d4ed8. The live preview changes at once.", "Click Save and apply. Everyone in your institution gets the new colours when they next open or refresh a page.", "To let a part keep its own colours again, open its card, switch it off and save.", "Starting colours at the top puts everything back as it was."], "useCases": ["Match the admission form and lead login to your college colours before you share the links.", "Print receipts and reports with your own heading colour.", "Make table headings easier to read."], "controls": ["Banners, tables, forms, lead login, receipts and printed documents are off at first, so nothing changes until you switch them on.", "Text that is hard to read on its background is refused. Choose a darker or lighter colour.", "Barcodes, OMR sheets, question papers, hall tickets, admit cards and identity cards keep their fixed format.", "Some PDF files that download directly, without a print window, keep their own colours.", "If you cannot save, ask your administrator to allow Colour scheme in Menu access.", "If printed colours are missing, switch on Background graphics in the print window."], "links": [["/colour-scheme", "Colour scheme"]]},
  {
    title: "Section Master",
    summary: "Keep the sections of each program and semester. Students can be added only to these sections. Menu: University setup > Section master, and its copy Menu Master > Class Entry.",
    workflow: [
      "Each program has a card with its sections by semester. If your present students already have sections, click Add from students, check the list and add them in one step.",
      "Click Add sections. Choose the program (type to search); the program code fills in by itself. Choose one or more semesters.",
      "Type a section and press Enter, or paste several with commas, for example A, B, C. Keep Active as Yes, then click Save sections.",
      "Click a program card, then a section, to change its name or Active. The List view can set many sections active or inactive together.",
      "For many programs, click Bulk upload, download the template and enter one row for each section."
    ],
    useCases: [
      "Add sections A and B to all eight semesters of a program in one step.",
      "Set a section inactive when no new student should be placed in it. Its present students stay as they are.",
      "Find programs without a section with the No sections card."
    ],
    controls: [
      "The same section cannot be added twice to one program and semester.",
      "A section with students cannot be renamed or deleted. Set Active to No instead.",
      "Troubleshooting: a program is missing. Add it in Program master with a program code.",
      "Troubleshooting: a semester is missing. Add it in Semester master and keep it Active.",
      "Troubleshooting: a section is not shown when adding a student. Check that it is Active and belongs to the same program and semester."
    ],
    links: [["/section-master", "Section master"], ["/menu-master/class-entry", "Class Entry"], ["/programmanagement", "Program master"], ["/semester-master", "Semester master"], ["/user-management-dashboard", "User management dashboard"]]
  },
  {
    title: "Category Master",
    summary: "Keep the student categories, such as General, SC and ST. Students can be given only these categories. Menu: University setup > Category master.",
    workflow: [
      "If the page is new, click Add usual ones, or Add from students to take the categories your present students already have. Untick a wrong spelling, then add.",
      "To add your own, click Add categories. Type a name and press Enter, or paste several with commas. Keep Active as Yes, then click Save categories.",
      "Click a category card to change its name, description or Active. Each card shows how many students have that category.",
      "The List view can set many categories active or inactive together. Bulk upload has a template with sample rows."
    ],
    useCases: [
      "Add EWS once, and it appears in the student form, the student Excel template and the scholarship and concession rules.",
      "Set a category inactive when it should not be given to new students. Present students keep it."
    ],
    controls: [
      "The same category cannot be added twice. Capital and small letters are treated as the same.",
      "A category that students have cannot be renamed or deleted. Set Active to No instead.",
      "Troubleshooting: a category is not shown when adding a student. Check that it is Active, or click Add beside Category in the student form.",
      "This is not the Fee category master, which is for fees, or the CRM category master, which is for leads."
    ],
    links: [["/category-master", "Category master"], ["/user-management-dashboard", "User management dashboard"], ["/fees-dashboard-admin?view=awards", "Scholarships and concessions"]]
  },
  {
    title: "Practical Batch Assignment",
    summary: "Enter the practical batches of each program and semester for an academic year. Menu: University setup > Practical batch assignment.",
    workflow: [
      "Choose the academic year at the top. Each program of that year has a card with its semesters and batches.",
      "Click Add batches. Choose the program (type to search); the program code fills in by itself. Choose the semester.",
      "Type a batch and press Enter, or paste several with commas, for example B1, B2, B3. Then click Save batches.",
      "Click a program card to see its batches by semester. Click a batch to rename it, or the cross to delete it.",
      "For many programs, click Bulk upload, download the template and enter one row for each batch."
    ],
    useCases: [
      "Divide a semester into B1, B2 and B3 for laboratory work.",
      "Find programs that have no practical batch yet with the No batches card.",
      "Download or print the batch list from the List view."
    ],
    controls: [
      "The same batch cannot be added twice to one program and semester.",
      "Troubleshooting: a program is missing. Add it in Program master with the same academic year and a program code.",
      "Troubleshooting: a semester is missing. Add it in Semester master and keep it Active.",
      "These are not the batches of Practical batch under examinations, which belong to one exam. This page does not place students in batches."
    ],
    links: [["/practical-batch-assignment", "Practical batch assignment"], ["/programmanagement", "Program master"], ["/semester-master", "Semester master"]]
  },
  {
    title: "Program, Regulation, Subjects, Courses",
    summary: "Build the academic spine: program master, regulation, subject groups, course map, credits, delivery type, course type, and specialization.",
    workflow: [
      "Create program records with level, type/board, institution, department, duration, session type, total credits, and order.",
      "Create regulation or syllabus year for the academic year.",
      "Map regulation subjects by academic year, regulation, program, type, category, seats, gender, and same-state rules.",
      "Create regulation course map with semester, subject, course, course code, credit, course type, course master code, and delivery type.",
      "Create specialization records and assign students to specialization 1 or 2."
    ],
    useCases: [
      "Implement NEP major, minor, AEC, SEC, VAC, IDC, elective, and specialization structures.",
      "Maintain school, UG, PG, certificate, and professional course catalogs.",
      "Drive dropdowns used by admissions, timetable, LMS, exam, fees, and marksheet configuration."
    ],
    controls: [
      "Program order affects admission program display order.",
      "Regulation course map is the reference for timetable, workload, exam courses, and syllabus.",
      "Delivery type controls compulsory/elective behavior."
    ],
    links: [["/programmanagement", "Program management"], ["/regulationmaster", "Regulation"], ["/regulationsubjects", "Regulation subjects"], ["/regulationcoursemap", "Regulation course map"], ["/specialization", "Specialization"], ["/specializationassignment", "Specialization assignment"]]
  },
  {
    title: "Assessment, Syllabus, CO, Grade, And Rules",
    summary: "Configure assessment components, syllabus modules, course outcomes, Bloom mapping, grade rules, grace marks, ATKT, and marksheet print rules.",
    workflow: [
      "Create syllabus modulewise and topicwise for each course.",
      "Create CO list with module, topic, and Bloom taxonomy mapping.",
      "Create assessment components with group type, score type, marks, pass marks, credits, and weightage.",
      "Configure grade, relative grade, z-score, grace marks, class assignment, and ATKT rules.",
      "Validate syllabus, grade rules, and assessment rules using AI where configured."
    ],
    useCases: [
      "Map curriculum to outcome-based education and Bloom taxonomy.",
      "Support absolute grading, relative grading, z-score grading, grace marks, and result processing.",
      "Generate course review, syllabus update, BoS reports, and marksheet formats."
    ],
    controls: [
      "Subject dropdowns should come from regulation subjects filtered by year, regulation, program, and type.",
      "Course dropdowns should come from regulation course map.",
      "AI validation requires a configured Gemini or Ollama provider."
    ],
    links: [["/courseassessment", "Course assessment"], ["/syllabus", "Syllabus"], ["/colist", "CO list"], ["/gradeconfiguration", "Grade configuration"], ["/relativegradingconfiguration", "Relative grading"], ["/zscoreconfiguration", "Z score configuration"], ["/gracemarkspolicy", "Grace marks policy"], ["/atktrule", "ATKT rule"], ["/programwise-marksheet-configuration", "Marksheet configuration"]]
  },
  {
    title: "Admission And Institutional Configuration",
    summary: "Configure admission forms, address/board panels, academic calendars, seats, accreditation status, and institutional academic metadata.",
    workflow: [
      "Create admission configuration for stream, program, semester, subjects, type, and status.",
      "Maintain address configuration and board/university configuration for cascaded admission panels.",
      "Maintain academic calendar with working day, holiday, regulation, program, and semester.",
      "Create seat matrix and admission rules before admitting students.",
      "Maintain accreditation status by academic year, accreditation type, institution/program, dates, and grade."
    ],
    useCases: [
      "Operate multiple admission forms and subjectwise admission flows.",
      "Block exam scheduling on declared holidays.",
      "Report accreditation validity, grade, and program coverage."
    ],
    controls: [
      "Calendar holidays should match academic year, regulation, program, and semester where used for exam scheduling.",
      "Address and board panels appear only when added in dynamic admission form setup.",
      "Seat matrix must be checked before final admission."
    ],
    links: [["/admissionconfiguration", "Admission configuration"], ["/addressconfiguration", "Address configuration"], ["/boardconfiguration", "Board configuration"], ["/academiccalendar", "Academic calendar"], ["/seatmatrix", "Regulation seat matrix"], ["/accreditationstatus", "Accreditation status"]]
  }
];

const nepLmsSections = [
  {
    title: "Workload, Timetable, Rooms, And Attendance",
    summary: "Assign workload, create timetables, manage rooms, track faculty availability, and capture attendance through normal, group, section, photo, or OTP flows.",
    workflow: [
      "Create workload assignment from regulation course map, including hours per week and course type.",
      "Configure periods, faculty availability, and rooms before creating timetable.",
      "Use manual, AI, or room-aware timetable creator to schedule classes without room or faculty conflicts.",
      "Faculty opens My Classes, selects a past class, and records normal, photo, or OTP attendance.",
      "Use reports for studentwise attendance, consecutive absence, missing timetable, and course progression."
    ],
    useCases: [
      "Create a complete academic timetable from workload, periods, rooms, and availability.",
      "Take attendance by selected class, section, class group, face/photo analysis, or OTP.",
      "Identify attendance risk, class conduct gaps, and missing timetables early."
    ],
    controls: [
      "Faculty pages should filter courses and classes by facultyemail matching logged-in user.",
      "Student list should filter by user academicyear, not admissionyear.",
      "Room timetable should avoid double booking at the same time."
    ],
    links: [["/workloadassignment", "Workload assignment"], ["/neplmsassignedcourses", "Assigned courses"], ["/periodconfiguration", "Period configuration"], ["/neplmstimetablemanager", "Timetable manager"], ["/neplmstimetablecreator", "Timetable creator"], ["/neplmstimetableroomcreator", "Timetable room creator"], ["/neplmsroomconfiguration", "Room configuration"], ["/neplmsroomcalendar", "Room calendar"], ["/neplmsattendance", "Attendance"], ["/neplmsphotoattendance", "Photo attendance"], ["/neplmsotpattendance", "OTP attendance"], ["/neplmsmyclasses", "My classes"]]
  },
  {
    title: "Course Workspace, Content, Assignments, Quiz, And AI",
    summary: "Create course materials, lesson plans, assignments, quizzes, sequential content, flash cards, infographics, and AI-generated content.",
    workflow: [
      "Faculty selects assigned course and loads syllabus modules/topics.",
      "Create assignments, course material, lesson plans, flash cards, infographics, and sequential content manually or through AI.",
      "Upload files through AWS and save links in the course workspace.",
      "Students consume sequential content in order; each completion is timestamped.",
      "Faculty reviews assignment submissions, quiz scores, assessment answers, and completion status."
    ],
    useCases: [
      "Generate multilingual course material and assignments using Gemini or Ollama.",
      "Build structured learning paths where students unlock content step by step.",
      "Run live quizzes with real-time score dashboards."
    ],
    controls: [
      "Every AI generation page should expose Gemini model selection and Ollama option where supported.",
      "Assignment module/topic state should be independent from course material module/topic state.",
      "Students should see submitted assignments in My submissions, not Upcoming assignments."
    ],
    links: [["/neplmscourseworkspace", "Course workspace"], ["/neplmsmycoursecontent", "My course content"], ["/neplmsaicoursegeneration", "AI course generation"], ["/neplmsquiz", "Quiz"], ["/neplmslivequiz", "Live quiz"], ["/neplmsremedial", "Remedial"], ["/neplmsclassgroups", "Class groups"], ["/neplmsclassgroupsadmin", "Class group admin"], ["/neplmsgroupattendance", "Class group attendance"]]
  },
  {
    title: "Assessment, CO Attainment, Remedial, And Dashboards",
    summary: "Use descriptive assessments, AI evaluation, CO mapping, attainment, score analysis, remedial content, and management dashboards.",
    workflow: [
      "Create assessments with sections, questions, CO, Bloom level, date window, images, and attachments.",
      "Students answer active assessments from their workspace.",
      "Faculty evaluates manually or with AI, edits marks/comments, and publishes scores.",
      "Calculate CO attainment by threshold and level rules.",
      "Generate remedial videos/materials based on question concepts and student performance gaps."
    ],
    useCases: [
      "Outcome-based education reporting for accreditation.",
      "Student learning profile with courses, attendance, marks, quizzes, assignments, final marks, and mentoring summary.",
      "HoD dashboard for lesson completion, assessment status, remedial, feedback, and CAS scores."
    ],
    controls: [
      "CO attainment should record every CO even when attainment percentage is zero.",
      "AI evaluation should show progress and save marks/comments before faculty edits.",
      "Remedial content should identify the concept first, then create YouTube search links and learning material."
    ],
    links: [["/neplmsassessment", "Assessment"], ["/neplmsstudentlearningprofile", "Student learning profile"], ["/courseprogression", "Course progression"], ["/hoddashboard", "HoD dashboard"], ["/neplmsstudentwiseattendance", "Studentwise attendance"], ["/consecutiveabsence", "Consecutive absence"], ["/missingtimetable", "Missing timetable"], ["/neplmsmastertimetable", "Master timetable"]]
  }
];

const recruitmentHelpSections = [
  {
    title: "Recruitment Dashboard: Forms And Jobs",
    summary: "A new module, separate from the older recruitment pages. Menu: Dashboard > Recruitment dashboard (/recruitment-dashboard).",
    workflow: ["Click Form center > New form and start from General application, Teaching post (UGC) or a blank form.", "Drag questions into sections, click one to change it, and use 'Save the answer as' so the answer moves to the employee record later.", "Drag Document into the Documents area. Set the file types, the largest size and whether it is required.", "Open the Validation criteria tab and add rules, such as minimum age or marks. A rule either blocks the application or only flags it.", "Click Job center > New job. Enter the details, write the description yourself or click Write with AI, and choose the form. Use Upload Excel for many jobs.", "Turn on Follow UGC norms for teaching posts. It checks the minimum qualification and works out the academic score for shortlisting.", "Open the job, click Open for applications, then Share to copy the link or download the QR code."],
    useCases: ["Cannot open a job: it needs a description, a linked active form and a last date that is not over.", "A form cannot be deleted while a job uses it, and questions that candidates have answered cannot be removed.", "Check the UGC limits on each job against the rules your institution follows now."]
  },
  {
    title: "Recruitment Dashboard: AI Agent, Candidates And Stages",
    summary: "Shortlist by AI or by hand, then move candidates through the stages of the job.",
    workflow: ["Click AI keys and add a key for Claude, Gemini or OpenAI, or the address of your Ollama server.", "Open a job > AI agent. Choose the key and model, write the conditions, set the minimum score and when it runs, then Save agent. Run now starts it at once.", "Open Candidates to see everyone as cards or a list. Click one for the full application, documents, AI reasons and UGC score.", "Tick candidates and click Shortlist or Reject. Two or three can be compared side by side.", "Open Stages. Drag candidates to the next stage. Edit stages has ready sets, including UGC teaching post. Interview weights must add up to 100%."],
    useCases: ["The AI agent never rejects anyone. If it shows an error, test the key in AI keys and check the model name.", "The agent runs only while the server is running, and only on applications it has not read.", "A candidate is missing on the stage board: only shortlisted and final candidates are shown there."]
  },
  {
    title: "Recruitment Dashboard: Interviews And Scores",
    summary: "Panels, schedule, emails and scores, up to the final score of each candidate.",
    workflow: ["Click Interviews > Panels > New panel. Add staff or outside experts, and what they score.", "On the stage board click Schedule interviews. Choose the stage, panel, date and candidates. Times are given one after another.", "Candidates and panel members get an email. Send emails can be used again from the Interviews list.", "Staff open Dashboard > My interview panels (/recruitment-my-interviews) and enter their scores. Outside experts use the private link in their email.", "Click Finish on the interview when all scores are in. Results shows the final score and rank of every candidate."],
    useCases: ["A time is refused: the panel member, the candidate or the place already has an interview then.", "A panel member sees nothing: the email in the panel must be their login email, and they need My interview panels in Menu access.", "Scores open on the day of the interview. A finished interview can be opened again by staff."]
  },
  {
    title: "Recruitment Dashboard: Offer Letter And Joining",
    summary: "Release the offer, take the reply, and turn the candidate into an employee.",
    workflow: ["In Settings choose the email sender, the employee code format and who signs the letters.", "Click Offer letter templates to change the four ready templates or add your own.", "Tick the candidate on the stage board or in Results and click Select as final. Then open Offers and joining > Offer letter.", "Choose the template, joining date, reply date and salary structure. Preview the letter, then Release and email. The candidate accepts or declines from the link.", "After acceptance click Make employee. The employee code is filled in, details and documents move to the user, and the salary structure is applied.", "Click Joining date to email the date, time and place of joining."],
    useCases: ["The password of a new employee is shown only once, so copy it before closing.", "No email went out: open Email log for the reason, and check Email configuration.", "No salary structure is listed: add one in Payroll Dashboard 2 > Salary structures.", "The email is already a user: enter another login email."]
  },
  {
    title: "Job Posting And Dynamic Application Forms",
    summary: "Recruitment begins with job posts, assigned custom forms, role-specific document lists, validation criteria, and public share links.",
    workflow: [
      "Create the job post with title, department, employment type, status, description, dates, and form assignment.",
      "Create custom form tabs and fields for the job role, including required fields, photo upload, and document upload.",
      "Define document requirements for the form and mark validation criteria as mandatory or optional.",
      "Publish the job and copy the generated share link for website, social media, email, or QR distribution.",
      "Applicants retrieve draft applications by credentials and submit only after mandatory validations pass."
    ],
    useCases: [
      "Faculty hiring with qualification, publication, teaching, research, and document evidence.",
      "Administrative hiring with experience, identity, PAN, resume, and declaration fields.",
      "International candidate intake where validation comments must be preserved for screening."
    ],
    controls: [
      "Mandatory photo and documents should be captured before final submission where configured.",
      "Mandatory AI validation failures should block submission; optional issues should remain in the candidate deficiency summary.",
      "The share link must include the institution context so records are stored under the correct colid."
    ],
    links: [["/recruitment-management", "Recruitment management"], ["/recruitment-apply", "Public recruitment apply"]]
  },
  {
    title: "Candidate Review, Status, Approval, And Communication",
    summary: "Recruitment teams can view applicants, update candidate status, trigger approval, send email, and shortlist candidates using filters or AI instructions.",
    workflow: [
      "Open candidate list for the selected job and review profile, documents, validation summary, and status.",
      "Change candidate status from the configured candidate status dropdown.",
      "Use dynamic filters and text search to shortlist by custom field values.",
      "Use AI shortlisting by writing plain-English criteria for job-specific screening.",
      "When candidate status changes to Confirmed, review the sample email content and send to the candidate email."
    ],
    useCases: [
      "Screen hundreds of applicants by qualification, experience, specialization, and custom criteria.",
      "Keep candidate status consistent across HR and department reviewers.",
      "Send structured confirmation or next-step communication without leaving the ERP."
    ],
    controls: [
      "AI shortlisting should support human review before final decision.",
      "Status values should come from the configured candidate status master.",
      "Email content should be reviewed before sending."
    ],
    links: [["/recruitment-management", "Recruitment module"]]
  },
  {
    title: "Interview Panels And Scheduling",
    summary: "Create interview panels, add members with remuneration and qualifications, map panels to jobs, and schedule interviews with class-calendar visibility.",
    workflow: [
      "Create panel master records for recruitment boards or subject panels.",
      "Add panel members with qualification, remuneration, and contact details.",
      "Map panels to job postings.",
      "Select candidates and schedule interviews by date and panel.",
      "Review classes scheduled for all panel members on the selected date to avoid conflicts."
    ],
    useCases: [
      "Faculty interview panels where academic schedules must be respected.",
      "Multi-stage interviews with different boards for screening, technical, and final rounds.",
      "Remuneration planning for external panel members."
    ],
    controls: [
      "Panel member availability should be checked before interview confirmation.",
      "Panel-job mapping should be reviewed before candidate scheduling.",
      "Interview schedules should retain audit evidence of panel and candidate selection."
    ],
    links: [["/recruitment-interview-panels", "Interview panels"], ["/recruitment-panel-members", "Panel members"], ["/recruitment-panel-jobs", "Panel job mapping"], ["/recruitment-interview-schedule", "Interview schedule"]]
  },
  {
    title: "Offer Letters, User Creation, And Onboarding",
    summary: "After final approval, recruitment teams can generate offer letters, convert candidates to ERP users, complete onboarding steps, upload onboarding documents, and review onboarding progress.",
    workflow: [
      "Create offer letter templates or use the 10 seeded sample templates for faculty, contractual faculty, visiting faculty, admin, counselor, librarian, and lab roles.",
      "Use placeholders such as name, email, phone, designation, salary, job title, institution name, logo, address, and custom field names in the HTML template.",
      "Open Generate offer letter, select the job, choose a final approved candidate, select template, enter designation/salary where needed, generate preview, and print.",
      "Open Add candidates to user, select job, select one or more final approved candidates, enter role through autocomplete/free text, and create ERP user accounts.",
      "Define rolewise onboarding steps and then complete the checklist for each candidate with comments and AWS document uploads.",
      "Use onboarding report to view stagewise completion, pending steps, summary cards, charts, and candidate details."
    ],
    useCases: [
      "Issue institution-branded permanent faculty and contractual faculty offer letters.",
      "Move selected candidates into the user master without re-entering name, email, phone, photo, and custom fields.",
      "Track joining formalities such as document verification, HR file creation, bank details, policy acknowledgement, ID card, email creation, and department reporting."
    ],
    controls: [
      "Only final approved, confirmed, selected, or approved candidates should appear in offer and onboarding pages.",
      "Templates should be reviewed before printing because HTML placeholders are replaced exactly from candidate and institution data.",
      "Onboarding documents should be uploaded through AWS and linked stepwise."
    ],
    links: [["/recruitment-offer-templates", "Offer letter templates"], ["/recruitment-onboarding-steps", "Onboarding steps"], ["/recruitment-offer-letter", "Generate offer letter"], ["/recruitment-candidates-to-user", "Add candidates to user"], ["/recruitment-onboarding-checklist", "Onboarding checklist"], ["/recruitment-onboarding-report", "Onboarding report"]]
  }
];

const transcriptHelpSections = [
  {
    title: "Audio Recording And Transcription",
    summary: "Record meeting or standalone audio, upload it to AWS, transcribe it through Gemini, optionally translate to English, and generate summaries/action items.",
    workflow: [
      "Open transcript recorder and record audio from the browser.",
      "Upload the recording to AWS so the audio link is preserved.",
      "Send the recording to Gemini for transcription.",
      "Select Translate to English if bilingual or regional-language minutes are required.",
      "Generate summary and action items, then review/edit the text before sending by email or saving to meeting record."
    ],
    useCases: [
      "Minutes for departmental meetings, BoS meetings, examination committees, and HR discussions.",
      "Meeting follow-up action tracking.",
      "Language translation for international or multilingual stakeholders."
    ],
    controls: [
      "Audio recording requires user consent and institutional data-processing policy compliance.",
      "Transcripts should be reviewed before official circulation.",
      "AWS configuration must be active before audio links can be stored."
    ],
    links: [["/transcript-recorder", "Transcript recorder"]]
  },
  {
    title: "Meeting Calendar And Minutes",
    summary: "Create meetings in calendar views, add participants, record meeting audio, save transcript outputs, and print formal minutes with institution branding.",
    workflow: [
      "Create a meeting by double-clicking the calendar cell and entering host, participants, topic, description, and meeting link.",
      "Use Google calendar link generation where configured.",
      "Open a meeting and record audio through the meeting transcript recorder.",
      "Save transcript, translation, summary, action items, and audio link back to the meeting.",
      "Generate printable minutes with logo, address, participants, date, action items, transcript, translation, and audio link."
    ],
    useCases: [
      "Calendar-based meeting governance for committees and departments.",
      "Action item tracking from discussions.",
      "Formal printable minutes for academic and administrative records."
    ],
    controls: [
      "My meetings should show records where host email or participant email matches the logged-in user.",
      "Meeting details should remain visible when clicked from the calendar.",
      "Printed minutes should include institution logo and address."
    ],
    links: [["/transcript-meetings", "Meetings"], ["/my-transcript-meetings", "My meetings"], ["/meeting-transcript-recorder", "Meeting transcript recorder"]]
  }
];

const placementHelpSections = [
  {
    title: "Placement Leads And Stages",
    summary: "Maintain company placement leads with custom fields, stages, completion status, bulk upload, and searchable grid views.",
    workflow: [
      "Create lead stages before adding placement leads.",
      "Add placement leads with company name, lead name, email, phone, status, completed flag, and custom fields.",
      "Use bulk upload for campaign or employer lists.",
      "Use dynamic filters to find leads by company, status, custom field, completion, date, or assigned user.",
      "Update status and completed flag as placement conversations progress."
    ],
    useCases: [
      "Corporate outreach pipeline for internships and placements.",
      "Tracking employer relationships by sector, location, hiring need, and follow-up stage.",
      "Bulk importing leads from career fairs and placement campaigns."
    ],
    controls: [
      "Lead status should come from the configured lead stage master.",
      "Completed should be explicitly Yes or No.",
      "Custom fields should appear in form and upload template."
    ],
    links: [["/placement-lead-stage", "Lead stage"], ["/placement-leads", "Placement leads"]]
  },
  {
    title: "Visit Planning And Follow-Up Calendar",
    summary: "Plan employer visits, update work done and next follow-up dates, and view plans in daily or weekly calendar mode.",
    workflow: [
      "Select one or more placement leads and enter planned visit date, description, and comments.",
      "Later edit only work done and next follow-up date.",
      "Open visit calendar, select user, and view daily or weekly plans.",
      "Filter by date, user, lead, status, and follow-up fields.",
      "Use calendar view for weekly outreach planning and management review."
    ],
    useCases: [
      "Counselor or placement officer weekly visit planning.",
      "Tracking employer follow-up promises and outcomes.",
      "Management review of corporate engagement activity."
    ],
    controls: [
      "Completed visit records should keep original planned date intact.",
      "Next follow-up date should be updated after every meaningful interaction.",
      "Calendar filters should not hide overdue follow-ups unintentionally."
    ],
    links: [["/placement-visit-plan", "Visit plan"], ["/placement-visit-calendar", "Visit calendar"]]
  }
];

const aiHelpdeskSections = [
  {
    title: "Knowledgebase Setup",
    summary: "Create searchable institutional help content by title, type, level, and help text for the chatbot to use while answering public queries.",
    workflow: [
      "Create knowledgebase records with title, type, level, and help text.",
      "Bulk upload frequently asked admission, fees, hostel, transport, examination, placement, and LMS questions.",
      "Use type and level query parameters to expose different helpdesk experiences.",
      "Review stale or duplicate help text before admission or campaign periods.",
      "Keep public-facing answers clear, accurate, and institution-specific."
    ],
    useCases: [
      "Public admission chatbot answering program, eligibility, fee, document, and deadline questions.",
      "Internal helpdesk for ERP workflows.",
      "Campaign-specific chatbot for a course level or department."
    ],
    controls: [
      "Only approved knowledgebase content should be used for official chatbot answers.",
      "Sensitive user data should not be placed in public help text.",
      "Gemini configuration must exist for conversational responses."
    ],
    links: [["/knowledgebase", "Knowledgebase"], ["/ai-helpdesk-chatbot", "AI Helpdesk chatbot"]]
  },
  {
    title: "Conversational Lead Capture",
    summary: "The chatbot can answer from knowledgebase content and collect name, email, phone, and course interest when the conversation indicates admission interest.",
    workflow: [
      "User asks a question on the public chatbot page.",
      "Gemini interprets the question and checks matching knowledgebase entries.",
      "If admission interest is detected, the bot asks for missing lead details conversationally.",
      "The lead is added to CRM and assigned to a counselor when enough information is available.",
      "The chat scrolls automatically as messages are added."
    ],
    useCases: [
      "Convert website visitors into CRM leads.",
      "Answer repetitive questions outside office hours.",
      "Route interested applicants to counselors with minimal manual entry."
    ],
    controls: [
      "Lead creation should include colid and relevant campaign context.",
      "The chatbot should avoid creating leads when user intent is only informational.",
      "Public pages should stay stable while typing and auto-scroll to the newest message."
    ],
    links: [["/ai-helpdesk-chatbot", "Public chatbot"], ["/crm-my-leads", "My CRM leads"]]
  }
];

const libraryHelpSections = [
  {
    title: "Library Admin Dashboard And Librarian Dashboard",
    summary: "Dashboard > Library admin dashboard (/library-admin-dashboard) shows every library. Dashboard > Librarian dashboard (/librarian-dashboard) has the same screens for only the libraries given to the user. Both use the books, issues, users and rules of Library New.",
    workflow: [
      "Set up in this order: Libraries, Library users, Limits and fines, then Books. Every data screen has Bulk upload with a sample template.",
      "Library users: add existing staff to a library, or create a new login (admin only). A librarian sees only their own libraries.",
      "Limits and fines: books at a time and days for each role, and the fine per day, grace days and highest fine. A rule of one library is used before the rule for all libraries.",
      "Circulation: scan or type the reg no. The person appears with photo and three tabs. Issue: scan the book barcode, check it, then click Issue this book. Return: tick the books, choose the condition and click Return. History: books returned before.",
      "A late return works out the fine. For a student it is added to the student ledger as Library fine, due today. For staff it stays in the library records.",
      "Library fines: Add fine finds the student by reg no and adds any amount to the ledger. The same screen lists fines, balances and counter payments.",
      "Books: search by title, author, subject, ISBN or accession no. Other spellings of an author, initials, and any one of several authors also work.",
      "Barcode labels: choose the books and one of 4 formats, see the preview, then download the PDF or print. For a part-used sheet enter the labels already used.",
      "Rare books: mark a book as rare, then issue it here with the purpose and condition. Reading room books come back the same day.",
      "Journals: enter the frequency and dates, and every expected issue is listed. Select issues and record the copies received with rack and shelf, or mark them claimed or missing.",
      "Book and journal purchase: enter the invoice, items, discount, tax and payment, and upload the invoice copy to AWS. Add to books copies an item into the catalogue.",
      "Library maintenance: binding, repair, pest control and stock checks. Books listed in work in progress cannot be issued.",
      "Visitor register: scan people in and out. Reports > Library users counts people per day or per month for one or more roles.",
      "OPAC link: the admin makes one public link with a QR code. Anyone can search books and see available copies without a login.",
      "Problem: Librarian dashboard is empty - the user has no active entry in Library users.",
      "Problem: a book cannot be issued - read the red message: the limit is reached, the book is with someone, in maintenance, or rare (use Rare books).",
      "Problem: no fine on a late return - there is no active fine rule for that library or category, or the grace days are not over.",
      "Problem: the invoice copy does not upload - AWS needs an active default configuration of type AWS.",
      "Problem: an old barcode is not found - the barcode must be the accession no or the Barcode entered on the book."
    ],
    screenshots: []
  },
  {
    title: "Library Master, Access, And Book Catalogue",
    summary: "Create multiple libraries, assign staff access, maintain book catalogue, generate QR/barcode labels, and support scanned book lookup.",
    workflow: [
      "Create library master entries with name, description, and type.",
      "Assign users to one or more libraries through searchable multiselect access.",
      "Add books with accession number, classification, category, title, author, publisher, publisher address, ISBN, invoice number, invoice date, keywords, price, status, and library.",
      "Bulk upload catalogue records where large book data exists, including classification, publisher address, invoice, and keyword columns.",
      "Generate QR or barcode for each book and use the scan page to view book details."
    ],
    useCases: [
      "University, departmental, and special libraries under one ERP.",
      "Accession-based stock verification with classification and invoice traceability.",
      "Keyword-based discovery for OPAC and librarian searches.",
      "Library-specific access control for librarians and departments."
    ],
    controls: [
      "Book master and transaction pages should filter by libraries assigned to the logged-in user.",
      "Accession number should remain unique.",
      "Student OPAC may search any library, but staff transactions should respect access.",
      "Classification, publisher address, invoice number/date, and keywords are available in book filters across catalogue, issue, request, transfer, loan, and OPAC workflows."
    ],
    links: [["/library-master", "Library master"], ["/library-user-access", "Library user access"], ["/library-books", "Book master"], ["/library-book-scan", "Book scan"]]
  },
  {
    title: "Issue, Return, Fine, OPAC, Requests, Transfer, And Loan",
    summary: "Issue and return books, calculate fines, add ledger entries, handle OPAC requests, and manage inter-library transfer or loan with approval.",
    workflow: [
      "Configure fine rules by book category.",
      "Issue books by scanning accession number or selecting book and student through dynamic filters such as title, author, classification, publisher, invoice number, keywords, category, subject, and status.",
      "On return, calculate overdue fine and add it to student ledger when applicable.",
      "Students search OPAC by catalogue metadata including classification, publisher, invoice details, and keywords, then request available copies.",
      "Librarian approves or rejects requests and can process inter-library transfers or loans through approval flow."
    ],
    useCases: [
      "Student self-service OPAC and issued-book history.",
      "Overdue fine recovery through Fees ledger.",
      "Shared resource movement between central and departmental libraries."
    ],
    controls: [
      "A book already issued should not be issued again until returned.",
      "Fine calculation should use actual return date and configured category rule.",
      "Transfer and loan approvals should preserve source and destination library history."
    ],
    links: [["/library-fines", "Fine master"], ["/library-issue", "Issue book"], ["/library-return", "Return book"], ["/library-requests", "Issue requests"], ["/library-transfer", "Inter-library transfer"], ["/library-loan", "Inter-library loan"], ["/library-reports", "Library reports"]]
  }
];

const purchase2HelpSections = [
  {
    title: "Business Purpose And Operating Model",
    summary: "Purchase 2 separates store indents, store PR, PO creation, approval, gate pass, quality check, GRN, stock update and print evidence into a controlled procurement workflow.",
    business: [
      "Departments can request items from assigned stores without manually tracking stock by email or paper.",
      "Store managers can issue available stock immediately and raise PR only for items that need procurement.",
      "Purchase cell can assign PRs to PO creators, ensure one PO belongs to one vendor, route PO approval, and retain printable audit evidence.",
      "Stores can control inward material through gate pass, quality check and GRN before stock is updated."
    ],
    workflow: [
      "Create core masters: department, item unit, item type, item category, item master, store master and store users.",
      "User raises an indent request for a store assigned to them.",
      "Store manager reviews the indent, checks stock and allots full or partial quantity.",
      "If items are unavailable or need purchase, store manager raises Store PR request.",
      "Authorized user assigns PR to PO creator.",
      "PO creator creates PO from assigned PR or creates a Local PO directly from item master.",
      "PO is submitted and passes through PO approval workflow.",
      "Approved PO moves through gate pass, quality check and GRN.",
      "Approved QC/GRN quantities update store stock and become available for future allotment."
    ],
    controls: [
      "Store dropdowns are based on store-user assignment.",
      "Department indent uses creatoruserid so the creator sees their own department mapping.",
      "Item issue validates available quantity from store items.",
      "PO creation from PR should keep one vendor per PO.",
      "Print documents should include institution details and user signatures where configured."
    ],
    links: [
      ["/purchase2-dashboard", "Purchase 2 dashboard"],
      ["/purchase2/departmentindentds", "Department indent"],
      ["/purchase2/itemunitds2", "Item unit"],
      ["/purchase2/itemtypeds2", "Item type"],
      ["/purchase2/itemcategoryds2", "Item category"],
      ["/purchase2/itemmasterds2", "Item master"],
      ["/purchase2/storemasterds2", "Store master"],
      ["/purchase2/storeusersds2", "Store users"]
    ]
  },
  {
    title: "Master Data Setup",
    summary: "Masters define what can be requested, who can request from which store, and which vendor/rate data can be used for purchase orders.",
    business: [
      "Clean master data prevents wrong departments, duplicate item codes, unclear units and uncontrolled stores.",
      "Vendor item mapping supports automatic vendor selection and PO pricing when the PR item matches vendor item data."
    ],
    workflow: [
      "Create department list in Department indent.",
      "Create Item unit records such as Nos, Box, Kg or Litre.",
      "Create Item type and Item category records.",
      "Create Item master with item code, item name, type, category, unit and status.",
      "Create stores in Store master and map users to stores in Store users.",
      "Create Store items to represent available stock and quantity.",
      "Create Vendors and Vendor items with rate, warranty and terms where available."
    ],
    controls: [
      "Use searchable dropdowns for type, category, unit and store.",
      "Use bulk upload for first-time master migration.",
      "Use bulk delete carefully only for setup errors before live transactions begin."
    ],
    links: [
      ["/purchase2/storeitemsds2", "Store items"],
      ["/purchase2/vendorsds2", "Vendors"],
      ["/purchase2/vendoritemsds2", "Vendor items"],
      ["/purchase2-store-item-user", "Store item user"]
    ]
  },
  {
    title: "Indent Request And Store Allotment",
    summary: "This is the day-to-day store issue process where the requester asks for items and the store manager issues available quantity.",
    business: [
      "Departments get visibility into what they requested and what was actually allotted.",
      "Store managers can partially allot if available stock is lower than requested quantity.",
      "Allotment print acts as an issue or assignment document."
    ],
    workflow: [
      "Requester opens Indent request.",
      "Select department, assigned store and items from item master.",
      "Submit request with item quantity and remarks.",
      "Store manager opens Indent approval / allotment.",
      "System filters requests by stores assigned to logged-in store manager.",
      "Manager opens a request, checks available quantity and enters allotted quantity.",
      "If allotted quantity is less than requested, the shortfall remains visible.",
      "Print the indent or allotment document for signatures and records."
    ],
    controls: [
      "Quantity allotted cannot exceed requested quantity.",
      "Allotment checks storeitemsds2 before issuing.",
      "Available stock must reduce after issue.",
      "Requester should see only requests related to their creatoruserid where applicable."
    ],
    links: [
      ["/purchase2-indent-request", "Indent request"],
      ["/purchase2-store-request-review", "Indent approval / allotment"],
      ["/purchase2/storerequisitionds2", "Store requisition"],
      ["/purchase2/storerequisitionitemsds2", "Store requisition items"]
    ]
  },
  {
    title: "Store PR And PO Assignment",
    summary: "When store stock is insufficient or purchase is needed, store managers raise PR and purchase administrators assign PRs to PO creators.",
    business: [
      "Store PR consolidates demand before purchase action.",
      "PO assignment gives accountability to a specific PO creator with date, status and remarks."
    ],
    workflow: [
      "Store manager opens Store PR request.",
      "Select assigned store and items through dynamic item filters.",
      "Enter make, quantity, remarks and submit PR.",
      "Open Assign PO creator.",
      "Select PR from table and select user from searchable dropdown.",
      "Save assignment so the selected PO creator can view the PR in their workbench.",
      "Print PR by PR number for purchase file."
    ],
    controls: [
      "PR history should show only logged-in user's PRs where required.",
      "Store selection follows store access.",
      "Assigned PR should become available only to the selected PO creator."
    ],
    links: [
      ["/purchase2-store-pr-request", "Store PR request"],
      ["/purchase2-po-assignment", "Assign PO creator"],
      ["/purchase2/storeprrequestds2", "Store PR request model"],
      ["/purchase2/storepoassignmentds2", "Store PO assignment"]
    ]
  },
  {
    title: "PO Creation, Local PO And Approval",
    summary: "Purchase 2 supports PO creation from assigned PR and direct Local PO creation from item master.",
    business: [
      "Standard PO follows approved PR demand.",
      "Local PO handles direct purchase where PR assignment is not required.",
      "Approval workflow ensures financial and administrative review before material movement."
    ],
    workflow: [
      "Configure PO approval levels in PO approval workflow.",
      "PO creator opens Manage PO creator and sees PRs assigned to them.",
      "Select a PR and create PO; vendor is selected from vendor item mapping when PR item matches vendor item.",
      "Add terms, warranty and any editable PO details.",
      "Save PO as Draft.",
      "Submit PO from Manage PO; it moves to approval workflow.",
      "Approvers open Manage PO admin and approve as per configured levels.",
      "For Local PO, open Local PO, select items from item master, select unit and vendor, enter make, terms and create PO."
    ],
    controls: [
      "One PO should not contain items from multiple vendors.",
      "Creator signature populates when creator submits if signature upload exists.",
      "Approver name and signature populate in print after approval.",
      "Submitted PO should not bypass configured approval levels."
    ],
    links: [
      ["/purchase2-local-po", "Local PO"],
      ["/purchase2-po-approval-workflow", "PO approval workflow"],
      ["/purchase2-manage-po-admin", "Manage PO admin"],
      ["/purchase2-manage-po-creator", "Manage PO creator"],
      ["/user-signature-upload", "User signature upload"]
    ]
  },
  {
    title: "Gate Pass, Quality Check And GRN",
    summary: "The post-approval receipt process controls material entry, inspection, accepted quantities and stock posting.",
    business: [
      "Gate pass records material movement at entry or exit.",
      "Quality check separates received, approved, rejected and returned quantity.",
      "GRN becomes the formal goods receipt evidence for stores, purchase and accounts."
    ],
    workflow: [
      "After PO approval, open PO gate pass and create gate pass for selected PO items.",
      "When material is received, open Quality check.",
      "Enter received, approved, rejected and returned quantities with remarks.",
      "Approved quantity updates store stock.",
      "Open GRN creation and create GRN against approved QC.",
      "Print gate pass, QC report and GRN for file and audit."
    ],
    controls: [
      "Rejected and returned quantities should remain visible against the QC record.",
      "Approved QC quantity should match what is posted into storeitemsds2.",
      "GRN should link PO, vendor, store, gate pass and QC."
    ],
    links: [
      ["/purchase2-gate-pass", "PO gate pass"],
      ["/purchase2-quality-check", "Quality check"],
      ["/purchase2-grn-creation", "GRN creation"],
      ["/purchase2/storegatepassds2", "Store gate pass"],
      ["/purchase2/storequalitycheckds2", "Store quality check"],
      ["/purchase2/storegrnds2", "Store GRN"]
    ]
  },
  {
    title: "Reports, Prints And Audit Evidence",
    summary: "Purchase 2 print and dashboard pages are designed to produce clean evidence for purchase files and management monitoring.",
    business: [
      "Printable documents reduce manual formatting and standardize files across departments and stores.",
      "Dashboard helps management monitor PR, PO, local purchase, process status and category-level spend."
    ],
    workflow: [
      "Use print buttons on Indent, PR, PO, Gate Pass, Quality Check, GRN and Local PO pages.",
      "Confirm institution name, logo and address are updated in Institution details under Settings.",
      "Upload user signatures before expecting signatures in PO print.",
      "Use Purchase 2 dashboard for monthly PR/PO, department indent and category spend review."
    ],
    controls: [
      "Prints should use black text, A4 layout, hidden app menu and signature blocks.",
      "Institution details should come from insdetails, not hardcoded text.",
      "Use dynamic filters and export grids before month-end audit meetings."
    ],
    links: [
      ["/purchase2-dashboard", "Purchase 2 dashboard"],
      ["/insdetails", "Institution details"],
      ["/user-signature-upload", "User signature upload"]
    ]
  },
  {
    title: "Common Issues And Checks",
    summary: "Use these checks when users report missing departments, stores, PRs, POs or print fields.",
    workflow: [
      "If department is not visible, check Department indent and creatoruserid mapping.",
      "If store is not visible, check Store users mapping for the logged-in user.",
      "If item is missing, check Item master status and item type/category setup.",
      "If PO creator cannot see PR, check Store PO assignment and assigned user email.",
      "If vendor does not auto select, check vendoritemsds2 item mapping and rate data.",
      "If signature is missing, check User signature upload for creator or approver email.",
      "If institution header is wrong, update Institution details in Settings."
    ],
    controls: [
      "Do not manually edit child item rows unless the header status is understood.",
      "Avoid deleting live PR/PO/QC/GRN records after approval; use status fields and remarks where possible."
    ],
    links: [
      ["/purchase2/itemmasterds2", "Item master"],
      ["/purchase2/storeusersds2", "Store users"],
      ["/purchase2/vendoritemsds2", "Vendor items"],
      ["/purchase2/storepoassignmentds2", "Store PO assignment"]
    ]
  }
];

const admissionSections = [
  {
    title: "Admission Form Design",
    summary: "Create multiple dynamic admission forms with page, section, custom fields, special panels, document lists, validation criteria, share links, QR codes, and public application flows.",
    workflow: [
      "Open Dynamic Admission Form and create or select the admission form for the campaign.",
      "Add standard custom fields with page, section, field order, type, options, and required flag.",
      "Use special panels for address configuration, board or university details, and education marks where applicable.",
      "Add Form Documents for the selected form so the applicant sees the right photo and document upload boxes.",
      "Copy or print the relevant share link, including tabbed, grouped, draft, AI validation, subject-wise, and credential-based forms."
    ],
    useCases: [
      "Run separate admission forms for UG, PG, school, professional, resident, or short-term programs while saving data in one admission model.",
      "Create different document checklists and AI validation rules for different forms or levels.",
      "Share public admission links through website, QR code, email, prospectus, WhatsApp, or campaign landing pages."
    ],
    controls: [
      "Always verify formid, colid, level, and program filters before sharing a public link.",
      "Keep custom field names stable after applications are received because reports and bulk uploads use those keys.",
      "Use validation criteria only where mandatory rules are clear; optional validation should inform, not block, submission."
    ],
    links: [
      ["/dynamic-admission-form", "Dynamic admission form"],
      ["/admission-form-documents", "Form documents"],
      ["/admission-validation-criteria", "Validation criteria"],
      ["/admission-address-configuration", "Address configuration"],
      ["/admission-board-configuration", "Board configuration"]
    ]
  },
  {
    title: "Smart Admission Form (Tab-wise, Checked Step by Step)",
    summary: "A tab-by-tab applicant form for any dynamic admission form. Every step is checked when the applicant presses Next: field rules straight away, then this form's validation criteria for that step. Applicants log in to continue later and pay the application and provisional fees after submitting. CRM 2 Open form uses the same screen.",
    workflow: [
      "Open Dynamic Admission Form, choose the form and level, and go to Share Admission Form. The purple Smart admission form card at the top shows the link and its QR code: Copy, Print QR or Open. The same link and a downloadable QR appear in CRM 2 Admin Dashboard 2 > Form setup > the form.",
      "Applicant, step 1 Program & account: choose the academic year (only the years set for this form are listed, and the default is already selected) and a program card (search appears when there are many), enter full name, email and mobile, and choose a password (the username defaults to the email).",
      "Next checks the step: required fields, email, 10-digit mobile, passwords match. Then this step is checked against the form's validation criteria. If all is well the draft is saved and the next step opens; the application number appears in the header.",
      "Step 2 About you: personal details only - gender (Male or Female), date of birth (required; the applicant must be at least 16 years old today; age is worked out), date of application, category and EWS/PH/minority. Address and marks are asked only if they are on the form's own pages.",
      "Address block 2 (permanent and correspondence address): in Dynamic Admission Form click Add Address Block 2, or in CRM 2 Form setup drag Address block 2 onto the form. Each address has address, country, state, district and PIN; Same as permanent address copies the first into the second and keeps them the same. Turn on Required if applicants must fill it. Both addresses are saved with the application and appear on the review page, the applicant's profile and the application reports. Country, state and district lists come from Address configuration; if it is empty they are typed.",
      "Diploma block: add it with Add Diploma Block in Dynamic Admission Form, or drag Diploma block onto the form in CRM 2 Form setup. It asks for Diploma program name, Name of university, Diploma college name, Year of passing (this year and the 15 years before it; next year too unless the result is declared), Diploma medium (English, Hindi and Gujarati first, then other Indian languages) and Status of diploma result. Declared also asks for Diploma score type (Percentage, CGPA, Grade) and Diploma score. Awaited hides and clears both. The answers are saved with the application and show on the review page, applicant profile and application reports.",
      "Address block 3 is the same as Address block 2 with a City box in each address. Add it with Add Address Block 3 in Dynamic Admission Form, or drag Address block 3 onto the form in CRM 2 Form setup. The city is typed, and is copied by Same as permanent address too. If the applicant's country, state or district is not in the list, they choose Other at the end of the list and type the name; for example Other, then Nepal, and then state and district are typed as well. The typed name is saved, not the word Other. Example: 12 MG Road, India, Maharashtra, Pune, Baramati, 413102. A form can show Address block 2 or Address block 3, not both, because they save the same address. To change a form from 2 to 3: remove Address block 2, add Address block 3, turn on Required if needed and save. Addresses already saved are kept.",
      "One step per page of the form (for example Family, Education). Address and education blocks check result status, board and marks; Aadhaar, PAN, PIN, email and mobile fields are checked by format from their name. Class 10 and Class 12 blocks: if the same page also has a field named like 10th Year of passing or 12th Year of passing, Board is shown at the top and the year is shown inside the block, after Result status. Only the places change; saved answers are the same. Without such a field, Board stays inside the block. Long questions and long dropdown choices are shown in full on two or more lines.",
      "Documents: applicants see the document list set for this form, with instructions, file types and size limits. Documents marked * must be uploaded before Next and Submit work. Set the list in CRM 2 Admin Dashboard 2 > Form setup > the form > Form & validation > Documents tab, or on the Form documents page (both edit the same records). Only the documents on that list are asked for. Photo is always asked for, and the uploaded photo is linked to the applicant's CRM 2 lead and to the student user on admission.",
      "Review & submit: a summary of every step with Edit buttons, the admission criteria, and the declaration. Submit checks every step (and jumps to the first one that needs attention), runs the full criteria check, then submits.",
      "After submitting: the application number, the application fee, entrance test fee and provisional admission fee (each only when set for the program), and a printable acknowledgement. The applicant chooses Cashfree, Easebuzz or ICICI, presses Pay, and comes back to the same page. Paid shows once the gateway confirms the payment.",
      "Coming back: open the same link and press Already started? Log in. Use email, mobile or username with the password; Forgot password emails it. A draft opens where it was left; a submitted application opens the payment screen.",
      "CRM 2: Open form on an application (lead edit, lead details, counselor dashboard and the lead portal) now opens this screen with the program locked and no login section. Save keeps the draft; the lead portal can also update a submitted application.",
      "Application form receipts: after paying, the applicant clicks Get receipt beside the paid fee, then Print or Download receipt. This works for the application fee, entrance test fee and provisional admission fee, also when they log in again later.",
      "Lead login (/lead-login) > Payments > Application and admission fees: every submitted application is listed with its fees. The applicant can pay with Cashfree, Easebuzz or ICICI there, and get the receipt of each paid fee.",
      "Emails to applicants: open CRM 2 Admin Dashboard 2 > Form setup > Application forms > the form > Emails. Choose the sender from Email Configuration or Email settings. Then set the subject and message of five emails: Welcome email, Form submitted, Application fee paid, Entrance test fee paid and Provisional admission fee paid. In each one you choose the links: Log in button, Application form button or both. Use for other forms copies the emails to other forms. In each email you can switch on Add the username and password. The applicant then gets the password they chose; if their login already had another password, the email says Use your existing password. It is best used only in the welcome email.",
      "Design the message with fonts, colours, links, buttons, images and tables, or start from Ready designs. Click a chip to insert details such as the applicant name, application number or amount. Under Attachments, switch on Application form or Fees receipt to send them as PDFs. Use Preview and Send a test to me, switch off an email you do not want, then click Save email setup. Nothing is sent from this setup before it is saved.",
      "Analytics (third tab of Emails) shows how many emails were sent, opened and clicked, and when. Sent emails (second tab) lists every email with its status. Send again retries one that failed. Each applicant gets each email once."
    ],
    screens: [
      "Step rail (left): each step shows Complete, Needs attention or its hint, plus overall progress. Click a step to jump to it.",
      "Smart checks on: the step is checked against the form's admission criteria on Next.",
      "Must be fixed before you continue (red): a mandatory criterion failed for this step; Next stays on the step.",
      "Worth checking (amber): an additional criterion is not met; the applicant can continue.",
      "Save as draft: on every step. It saves what is filled in so far without checking it; name, email, mobile and a password on the first step are needed once. After submission staff see Save instead.",
      "Lead login: registering also creates a CRM 2 lead with the same name, email, mobile and password. The applicant can log in at /lead-login and see the application there. Applications that could not be linked are listed in CRM 2 Admin Dashboard 2 > Settings > Applications and lead login.",
      "Admission criteria (review step): the form's mandatory and additional rules in plain words."
    ],
    useCases: [
      "Put the QR code on posters, prospectus and admission desks so applicants apply from their phone.",
      "Catch ineligible or incomplete applications at the step where the problem is, instead of after submission.",
      "Let counselors fill or correct a lead's application from CRM 2 in the same screen the applicant sees."
    ],
    controls: [
      "Generate the link and QR from the live site; a link copied on localhost points to localhost.",
      "Criteria checks use the AI chosen for the form in CRM 2 Admin Dashboard 2 > Form setup > the form > Form & validation > Validation criteria; if none is chosen, the institution's default Gemini key from AI configuration is used. Each step is checked once per change; a passing step is not checked again until its answers change.",
      "Applicant passwords are stored as entered (same as the existing admission forms)."
    ],
    troubleshooting: [
      "Wrong or missing academic year on step 1: open CRM 2 Admin Dashboard 2 > Form setup > the form > Form & validation and check the Academic years box. If it is empty, applicants see only 2027-28.",
      "Applications for a year are no longer open on this form: that year was removed after the applicant started. They choose a program for a year that is offered; add the year back if they should keep it.",
      "No programs on step 1: no programs are set up for that academic year (and level). Check program setup or choose another year.",
      "Step 1 shows too many or too few programs: open the form in CRM 2 Admin Dashboard 2 > Form setup > Form & validation and check Programs to show. All programs lists every program of the year; Only linked programs lists only the programs assigned to the form for that year.",
      "Criteria check skipped: the form has no validation criteria, or it uses the default AI and no Gemini key is active in AI configuration. Field checks still run.",
      "Criteria check could not run: open the form's Validation criteria tab; the reason of the last failure is shown there (key refused, no credit, wrong model). Correct the key or model, click Test, then Save form.",
      "Next keeps showing a criteria problem: fix the answer named in the red box; the check runs again on the next Next.",
      "Cannot log in: use the email, mobile or username used when starting, with the same form link; use Forgot password to get it by email.",
      "Diploma score is not visible: choose Declared in Status of diploma result, then choose the Diploma score type. The diploma block shows as a plain text box: the applicant opened an older admission form link. Share the Smart admission form link.",
      "Address block 3 cannot be added: Address block 2 is still on the form. Remove it first. Address block 2 or 3 shows as a plain text box: the applicant opened an older admission form link. Share the Smart admission form link. Next is blocked on an address: once one part is filled, the whole address and a 6-digit PIN (for India) are needed.",
      "Date of birth refused: it is blank or the applicant is under 16 today. Next and Submit stay blocked until it is corrected; a draft started earlier without a date of birth needs it before it can be submitted.",
      "Address, PIN or Class 10/12 subject marks not on About you: they were removed from that step. Add them to a page in Dynamic Admission Form if you need them, and check that the validation criteria do not depend on something the form no longer asks.",
      "Email or mobile already used: the field turns red and Next, Save, Submit and the step list all stay on the first step. Log in to continue the earlier application (from the same form link it was started on), or enter a different email or mobile. The check covers all forms of the institution, and +91 or spaces in a mobile make no difference.",
      "An email was not sent: open the form's Emails > Sent emails and read the reason. Correct the sender or the applicant's email, then click Send again. If nothing is listed, the setup is not saved or that email is switched off.",
      "No fee is shown after submitting: no active application fee or provisional admission fee is set for that program code and academic year. Add it in Fees dashboard admin > Fees setup.",
      "Online payment is not set up yet, or a payment option is missing: that gateway has no active configuration (Cashfree needs the Client scope; ICICI can be set for one program), or it is Not active in Payment gateway master.",
      "Being checked is shown on a fee: money was received but the amount differs, or the fee was paid twice. Open it in Fees setup > the fee > Online payments.",
      "A document is missing from the applicant's Documents step: open the form's Documents tab and check that the document has Show on the form on, then press Save form. The applicant must reload the page.",
      "Next or Submit asks for a document: it is marked Required for this form. Upload it, or turn Required off in the Documents tab. Drafts started earlier need it too.",
      "A file is refused on upload: check the file types and largest size set for that document. No file can be over 10 MB, and Photo accepts only JPG or PNG.",
      "Renamed document shows as not uploaded: earlier files stay under the old name and are listed as Uploaded earlier. Upload the file again under the new name, or restore the old name.",
      "Submitted application cannot be edited: applicants cannot change it after submitting; staff can update it from CRM 2.",
      "QR opens localhost: copy or print the link again from the deployed site."
    ],
    links: [
      ["/dynamic-admission-form", "Dynamic admission form (link and QR)"],
      ["/admission-form-documents", "Form documents"],
      ["/admission-validation-criteria", "Validation criteria"],
      ["/crm2-admin-dashboard-2?view=forms", "Form setup (CRM 2)"]
    ]
  },
  {
    title: "Applications, Profiles, And Application Management",
    summary: "View all submitted applications, open profile views, perform dynamic filtering, bulk upload applications, change statuses, send emails, and maintain complete applicant records.",
    workflow: [
      "Use Admission Applications for the regular application list with profile, subject profile, compact Profile 2, and delete options.",
      "Use Application Management when dynamic filters across all forms and custom fields are required.",
      "Select rows for bulk status changes, bulk delete, or email messaging through the configured default Gmail provider.",
      "Open Profile 2 when a compact A4 print view is required with all form fields, blank fields, photos, and document checklist status.",
      "Use Admission Bulk Upload when legacy or offline applicant data must be uploaded into the dynamic admission model."
    ],
    useCases: [
      "Admission office verifies applications, checks missing documents, exports lists, and follows up with applicants.",
      "Counselors or admission coordinators can filter by year, program, name, email, phone, custom fields, validation, and status.",
      "Institutions can migrate existing admission applications and still generate profile and acknowledgement records."
    ],
    controls: [
      "Duplicate email and phone rules may block uploads; review upload errors and generated usernames/passwords.",
      "Use bulk delete carefully because it removes application records for selected rows.",
      "When sending credentials by email, select include username and password only for the intended recipients."
    ],
    links: [
      ["/dynamic-admission-applications", "Admission applications"],
      ["/admission-application-management", "Application management"],
      ["/dynamic-admission-bulk-upload", "Admission bulk upload"],
      ["/subject-wise-admission", "Subject wise admission"],
      ["/dynamic-admission-sort", "Admission sort"]
    ]
  },
  {
    title: "Admission-To-Student Conversion",
    summary: "Convert applied applicants into users or students with regulation, program, semester, major, minor, IDC, seat checks, registration number generation, password generation, and welcome email.",
    workflow: [
      "Open Admission To User and search applicants by dynamic filters.",
      "Select academic year, regulation, program, semester, category, major, minor, IDC, section, and samestate where relevant.",
      "Generate or edit registration number using the configured rule and current admitted count.",
      "Optionally generate a strong password and send the welcome email with username and password.",
      "On admission, the application status changes to Admitted and regno is saved back to the dynamic admission record."
    ],
    useCases: [
      "Confirm admission after document verification, fee payment, seat availability, and approval decisions.",
      "Handle general admission in bulk from application management with roll number and regno generation.",
      "Maintain a traceable link between applicant record and final student user record."
    ],
    controls: [
      "Major and minor seat availability checks should be reviewed before admitting students in restricted categories.",
      "Program code in the textbox is used for registration number generation; confirm it before generating regno.",
      "Mandatory user fields should be populated or defaulted before creating the student user."
    ],
    links: [
      ["/dynamic-admission-to-user", "Admission to user"],
      ["/admission-application-management", "Application management"],
      ["/studentdataupload", "Student data upload"],
      ["/studentdetails", "Student details"]
    ]
  },
  {
    title: "Admission Fees, Payments, And Receipts",
    summary: "Configure application, entrance test and provisional admission fees, collect online payments, track payment gateways, and generate admission fee receipts for applicants and administrators.",
    workflow: [
      "Open Dashboard > Fees dashboard admin > Fees setup > Application fee. Click Add fee, choose the academic year and one or many programs (the codes fill in), enter the amount and keep Active on. Programs that already have a fee cannot be chosen again. Example: 2026-27, BCA, 500.",
      "Do the same in the Provisional admission fee card. It has a description for the applicant instead of Active. Example: 2026-27, BCA, 5,000, Holds the seat for 15 days. All cards have Upload from Excel with a sample template, a Without a fee tab, Excel and print. The older pages in the Fees menu show the same records.",
      "Entrance test: open the Entrance test fee card and add the fee only for programs that have a test. Example: 2026-27, BCA, 1,000, Active, Test on 5 May, 10 am. Applicants of these programs can pay it after submitting the form and in lead login > Payments, and staff can accept it in Edit lead > Payments. For other programs the option does not appear.",
      "After submitting the Smart admission form, the applicant chooses Cashfree, Easebuzz or ICICI and pays each fee. The amount is always the one saved here. A paid provisional fee is also added to the credit ledger. The older application forms and the application lookup page keep their own payment buttons.",
      "Follow payments in the Online payments tab of each fee card (Paid, Needs checking, Not finished), or in Admission Payments for all paid applications. Click a payment to check it with the gateway again.",
      "Use Admission Fee Receipt to select a payment and generate a printable receipt with logo, address, item, amount, reference number, and pay date."
    ],
    useCases: [
      "Collect application fees before submission or after acknowledgement depending on the public form flow.",
      "Collect provisional fees only after application fee is paid, unless application fee is not configured.",
      "Provide receipt reprint support from both applicant and admin interfaces."
    ],
    controls: [
      "On the Smart admission form, each gateway shows when its own configuration is active: Cashfree configuration with scope Client, Easebuzz configuration, ICICI configuration. A gateway marked Not active in Payment gateway master is hidden. The older forms still need it in Payment gateway master.",
      "Return URL success must update reference number and payment details before receipt generation.",
      "Do not manually mark failed online payments as paid; reconcile with the payment status report."
    ],
    troubleshooting: [
      "The entrance test fee does not show: check that the fee is Active and has the same academic year and program code as the application.",
      "A program is not in the list: add it in Program master for that academic year.",
      "Program already has a fee: change the existing one. If a card says the program has more than one row, delete the extra row.",
      "Upload row refused: the program code is not in Program master for that year, the amount is below 1, or the row is repeated.",
      "Not finished: the applicant opened the payment page but no payment is confirmed. Open it and click Check with the gateway.",
      "Needs checking: the amount differs or the fee was already paid. Refund it in the gateway or record it by hand, then write what was done and close it.",
      "Changing an amount does not change payments already received. New payments use the new amount."
    ],
    links: [
      ["/fees-dashboard-admin?view=setup", "Fees setup (all three fees)"],
      ["/applicationfee", "Application fee"],
      ["/provisionaladmissionfee", "Provisional admission fee"],
      ["/admission-payments", "Admission payments"],
      ["/admission-fee-receipt", "Admission fee receipt"],
      ["/paymentgatewaymaster", "Payment gateway master"]
    ]
  },
  {
    title: "Reports, Letters, Cancellation, And Refunds",
    summary: "Create admission summaries, provisional offer/admission letters, payment reports, cancellation records, refund details, and refund letters with printable institution headers.",
    workflow: [
      "Use Admission Datewise Summary to view applications, application fees paid, and provisional fees paid across a date range.",
      "Use Generate Provisional Admission Letter and Generate Offer Letter for applicant or student communication.",
      "Use Admission Cancellation when admission is withdrawn and refund item details must be captured.",
      "Use Refund Details to audit refunds and Generate Refund Letter for a printable cancellation/refund letter.",
      "Use Admission Sort and reports to support merit, eligibility, and administrative review."
    ],
    useCases: [
      "Daily admission control room reporting by program, date, payment status, and application status.",
      "Generate formal letters for offer, provisional admission, cancellation, and refund processing.",
      "Track administrative charges, refunded amount, refund mode, refund reference, and refund date."
    ],
    controls: [
      "Cancellation changes user status and records refund details; verify student and fee rows before saving.",
      "Refund letters should be generated only after refund details are reviewed.",
      "Summary reports should be filtered by the correct date range and academic year."
    ],
    links: [
      ["/admission-datewise-summary", "Admission datewise summary"],
      ["/provisional-admission-letter", "Generate provisional admission letter"],
      ["/admissioncancellation", "Admission cancellation"],
      ["/admissionrefunddetails", "Refund details"],
      ["/admissionrefundletter", "Generate refund letter"]
    ]
  }
];

export function MenuManagementHelpPage() {
  return (
    <HelpGuide
      guide="menu"
      title="Menu Management Help"
      subtitle="A practical guide to rolewise menus, programwise access, student menu design, direct navigation, and safe day-to-day menu administration."
      sections={menuManagementSections}
      notes={[
        { title: "Who Uses It", text: "System administrators and functional heads use menu management to expose the right pages to each role." },
        { title: "Daily Outcome", text: "Users see a focused menu, search pages faster, and avoid accidental access to sensitive workflows." },
        { title: "Audit Value", text: "Page-role entries provide a clear trail of which operational areas were made available to each role." }
      ]}
    />
  );
}

export function FeesHelpPage() {
  return (
    <HelpGuide
      guide="fees"
      title="Fees Help"
      subtitle="Detailed operating manual for fee configuration, approval, application, ledger, payments, receipts, installments, cheques, reports, and student fee endpoints."
      sections={feesSections}
      studentLinks={[
        ["/studentonlinefeepayment", "Pay fees online"],
        ["/studentonlinefeepayment2", "Pay fees online 2"],
        ["/studentmyonlinepaymentreport", "My online payments"],
        ["/studentfeesbalancereport", "Fees balance report"],
        ["/studentcounterfee2receipt", "Student fee receipts"],
        ["/studentledgerdetail", "Student fee ledger"]
      ]}
    />
  );
}


const financeBudgetCostSections = [
  {
    title: "Financial Accounting Dashboard: everything in one place",
    summary: "One dashboard for statements, chart of accounts, vouchers, bank reconciliation, fees, refunds, budgets and costs. Menu: Dashboard > Financial Accounting Dashboard.",
    workflow: [
      "Choose the financial year at the top. Every card shows the figures of that year. Click a card, then a screen. Use Back or the path at the top to return.",
      "Financial statements: open Balance Sheet, Profit and Loss, Trading Account, Income and Expenditure or Schedules. Both sides are shown together. Click an account to see its ledger, then a voucher number to see the voucher.",
      "Trading account: first open Chart of accounts > Add or edit accounts, and choose the Trading account head of each account: Sales / direct income, Purchases, Direct expense, Stock or Stock adjustment. Other income and expenses go to Profit and Loss.",
      "Bank reconciliation: under Bank statement and upload, add the statement lines or upload them with the Excel template. Then click the bank account. Use Suggest matches, or select lines on both sides with the same total and click Match. Use Record for bank charges and interest that are not in your books.",
      "When the expected balance and the bank statement agree, choose the date and click Finish reconciliation.",
      "Fees mapping and posting: under Fee accounts, choose the receivable, income, collection and concession accounts. One row with blank category and item covers all fees; add more rows for fees that need other accounts. Under Payment mode accounts, choose where Cash, UPI and other payments go.",
      "Under Post fees, choose the dates, click Load, check the figures and click Post to accounts. Only what is not posted yet is added. The latest posting can be undone under Postings made.",
      "Refunds: see all refund requests, and which refunded fees are in the accounts. Refund workflow lets you ask for, approve and pay a refund.",
      "Budgeting and Cost accounting open their own cards with all their entry screens and reports."
    ],
    controls: [
      "Access to this dashboard in Menu access opens all finance, budget and cost screens inside it. The refund workflow also needs Fees dashboard admin.",
      "A voucher matched to the bank statement cannot be changed until the match is undone. A voucher made by fee posting cannot be changed by hand.",
      "After a reconciliation is finished, statement lines up to that date are locked. Only the latest one can be reopened.",
      "Posting fees never changes the student ledger."
    ],
    troubleshooting: [
      "Trading account is empty: no account has a Trading account head yet.",
      "Balance does not agree in reconciliation: check for missing or repeated statement lines and the opening balance of the bank account.",
      "Match is disabled: the totals of the selected lines and vouchers must be equal.",
      "Fees have no accounts set: add a row in Fee accounts for that category, or one row with blank category and item.",
      "Amounts outside the dates: the fee, payment or refund date is not in the chosen period. Choose another period.",
      "Fees to correct: the amount in the student ledger does not equal paid, concession and balance, or a date is missing. Correct it in the student ledger and load again.",
      "The fees changed after you checked them: someone took a payment meanwhile. Click Load again.",
      "Undo is not possible: only the latest posting can be undone, and its vouchers must not be matched to the bank."
    ],
    links: [["/financial-accounting-dashboard", "Financial Accounting Dashboard"]]
  },
  {
    title: "Dashboards: start here",
    summary: "Each module opens on a dashboard: Financial accounting dashboard, Budget control dashboard and Cost accounting dashboard. They show the year at a glance and lead you into every screen.",
    workflow: [
      "Open the module dashboard from the menu group (it is the first item).",
      "Choose the financial year in the header. The header pills, summary tiles, chart and alerts all follow that year.",
      "Click a card (for example Financial statements or Budget vs actual) to see its figures and the screens inside it.",
      "Click a screen to open it inside the dashboard; the breadcrumb at the top takes you back. Use a card's Add button to open the entry popup straight away.",
      "Every add, edit, delete, approve and reverse happens in a popup with checks shown under each field."
    ],
    controls: ["Dashboards only read data for your institution and the chosen year.", "Each drilled screen still needs its own Menu access grant."],
    troubleshooting: ["Dashboard shows zeros: pick the financial year that has vouchers or approved budgets.", "Card opens but a screen says no access: ask the administrator to grant that screen in Menu access.", "Warning banner about the trial balance, untagged costs or budgets awaiting approval: open the linked card and fix the items listed."],
    links: [["/fa-statements/dashboard", "Financial accounting dashboard"], ["/budget-control/dashboard", "Budget control dashboard"], ["/cost-accounting/dashboard", "Cost accounting dashboard"]]
  },
  {
    title: "Financial Accounting & Statements: setup and vouchers",
    summary: "A self-contained accounting book for the institution: its own chart of accounts, party master and vouchers. It does not read the older Finance and Accounts or Budget modules.",
    workflow: [
      "Menu > Financial Accounting & Statements > Chart of accounts: add each account with code, name, nature (Asset, Liability, Capital Fund, Income, Expenditure), group, schedule, sub type (Cash, Bank, Fixed Asset, Current Asset, Current Liability, Loan, Salary, Depreciation or General), cash flow activity and opening balance (Dr or Cr). Use the Excel template to import many accounts.",
      "Party master: add vendors, customers, students or employees whose ledger you need.",
      "Voucher entry: choose Journal, Payment, Receipt, Contra or Adjustment, the date and narration, then add lines. Each line has an account and either a debit or a credit. Show cost and budget dimensions to tag department, cost centre, project, campus, activity, programme, course, cost category, direct or indirect, fixed or variable and unit.",
      "Save is enabled only when debits equal credits. Voucher numbers are automatic per type and financial year (for example PAY/2026-27/0001) unless you type one.",
      "To undo a voucher, use Reverse (a reversing journal is posted and both appear in the Reverse Journal Register) or Delete with a reason. Every create, change, reversal and deletion is kept in the Audit Trail and in the Voucher Modification and Deletion Report."
    ],
    controls: [
      "Payment vouchers must credit cash or bank, receipt vouchers must debit cash or bank, and contra vouchers may use only cash and bank accounts.",
      "A voucher cannot move to another financial year; delete and re-enter it instead. Reversed vouchers cannot be edited or deleted.",
      "Accounts and cost centres in use cannot be deleted; mark them inactive.",
      "All records belong to your institution only; access to each page is granted in Menu access."
    ],
    troubleshooting: [
      "Red messages under fields: fix each one before saving. Codes use letters, numbers, - _ / or . with no spaces; GSTIN is 15 characters; phone is a 10-digit mobile; income and expenditure accounts have no opening balance. Duplicate codes, names, GSTINs, voucher numbers and cheque numbers on the same bank are blocked.", "Delete, reverse and reject need a reason of at least 5 characters, and a reversal date cannot be before the voucher date.",
      "Balance Sheet shows a Difference: opening balances in the chart of accounts do not agree (total Dr openings must equal total Cr openings).",
      "Cash flow note says opening plus net flow does not equal closing cash: an account used for cash or bank is missing the Cash or Bank sub type.",
      "Account not in the chart of accounts: add it first, or check the code spelling."
    ],
    links: [["/fa-statements/accounts", "Chart of accounts"], ["/fa-statements/parties", "Party master"], ["/fa-statements/vouchers", "Voucher entry"]]
  },
  {
    title: "Financial Accounting & Statements: reports",
    summary: "Statutory statements, books, registers, comparisons, ratios and audit reports built from the vouchers above.",
    workflow: [
      "Open a report, choose the financial year (April to March) and optionally From and To dates, then press Load.",
      "Balance Sheet, Income & Expenditure, Trial Balance (opening, debit, credit, closing), Receipts & Payments and Cash Flow (choose Direct or Indirect method).",
      "General Ledger and Bank Book / Cash Book accept one account; Party-wise Ledger accepts one party; leave blank for all.",
      "Day Book lists every voucher line; Month Book totals vouchers by month and type. Journal, Reverse Journal, Payment, Receipt, and Contra and Adjustment registers list vouchers by type.",
      "Schedule-wise statements group balances by the schedule set on each account. Comparative statements show the chosen year against the previous year. Monthly, Quarterly and Annual statements show income, expenditure and surplus per period.",
      "Financial Ratios and KPI Reports show current ratio, cash ratio, debt to capital fund, surplus margin, salary cost to income and growth.",
      "Every report has summary cards, a chart, a searchable grid, Print preview and Excel export."
    ],
    controls: ["Income and expenditure accounts restart every financial year; earlier years surplus appears in the Balance Sheet as accumulated surplus."],
    troubleshooting: ["A report is empty: no vouchers fall in the chosen year and dates, or a department / cost centre filter excludes them.", "Previous year column is zero in comparative statements: no vouchers exist for the previous financial year."],
    links: [["/fa-statements/balance-sheet", "Balance Sheet"], ["/fa-statements/trial-balance", "Trial Balance"], ["/fa-statements/cash-flow", "Cash Flow Statement"], ["/fa-statements/audit-trail", "Audit Trail"]]
  },
  {
    title: "Budgeting & Budgetary Control",
    summary: "Annual budgets by department, cost centre, project and account, with maker-checker approval, revisions, PO commitments and control reports against actuals from the Financial Accounting vouchers.",
    workflow: [
      "Annual budget entry and approval: add a line with financial year, account, department, cost centre, project, Revenue or Capital, amount and optional monthly phasing (Even, or 12 percentages April to March adding to 100). Saved lines are Submitted.",
      "Another user approves or rejects (with remarks). Only Approved budgets count in control reports; an approved line can no longer be edited or deleted.",
      "Budget revisions and approval: choose an approved budget line, enter the change (+ or -) and the reason. When approved, the change is added to the revised budget.",
      "PO commitments: record each purchase order against an account and department / cost centre / project, with the amount settled so far. Open commitments reduce the uncommitted budget.",
      "Reports: Annual budget, Revised budget, Budget vs Actual, Utilisation, Available budget (revised minus actual), Committed expenditure (PO-wise), Uncommitted budget (revised minus actual minus open POs), Variance analysis (set a threshold %), Capital and Revenue, Department-wise and Project-wise utilisation, Monthly or Quarterly performance and Approval and revision history."
    ],
    controls: ["Maker-checker: the person who entered a budget or revision cannot approve or reject it.", "Actuals are matched on account plus each dimension set on the budget line (department, cost centre, project)."],
    troubleshooting: [
      "Overlap message on a budget: a blank department, cost centre or project means all, so a whole-account budget and a department budget for the same account and year would double count. Only one pending revision per budget, and a revision cannot take the budget below zero. A PO number cannot belong to two vendors and its date must be inside the year.",
      "Actual is zero: vouchers were not tagged with the same department, cost centre or project as the budget line, or are dated outside the financial year.",
      "Budget missing from reports: it is still Submitted or was Rejected.",
      "Revision cannot be saved: only approved budget lines can be revised."
    ],
    links: [["/budget-control/budgets", "Annual budget entry"], ["/budget-control/revisions", "Budget revisions"], ["/budget-control/commitments", "PO commitments"], ["/budget-control/budget-vs-actual", "Budget vs Actual"]]
  },
  {
    title: "Cost Accounting & Cost Centres",
    summary: "Cost centre, department, course, programme, campus, activity and unit analysis of the income and expenditure recorded in Financial Accounting vouchers.",
    workflow: [
      "Cost centre master: code, name, department, campus, unit and activity. Voucher lines tagged with a cost centre inherit these when the line leaves them blank.",
      "Allocation and apportionment rules: pick a source cost centre (optionally one cost category), a basis and targets such as CC01:60, CC02:40 adding to 100.",
      "Student strength: students per programme (and course) for each financial year; used for per-student and programme reports.",
      "Reports: Cost centre-wise income and expenditure, Department-wise cost, Course-wise cost, Programme-wise surplus, Cost category-wise expenditure, Direct and indirect cost, Fixed and variable cost, Employee / salary cost by department, Allocation and apportionment, Campus and activity-wise, Cost per student, Revenue per student and Unit-wise contribution."
    ],
    controls: ["Expenditure without a programme is apportioned to programmes in proportion to student strength.", "Employee cost uses accounts with sub type Salary. Unit contribution treats lines not marked Variable as fixed."],
    troubleshooting: ["Programme shows no students: add Student strength for that financial year.", "Everything shows Not specified: tag voucher lines with cost centre, cost category, direct or indirect and fixed or variable.", "Overlap message: allocation rules for the same source and year overlap when either has a blank cost category, and circular rules (A to B and B to A) are blocked. Enter student strength either as a programme total or by course, not both."],
    links: [["/cost-accounting/costcentres", "Cost centre master"], ["/cost-accounting/allocations", "Allocation rules"], ["/cost-accounting/strengths", "Student strength"], ["/cost-accounting/programme-surplus", "Programme surplus"]]
  },
  {
    title: "Finance dummy data generator",
    summary: "Fills the accounts, budgets, cost accounting and fee accounts mapping with sample data for training. It is in the Settings menu.",
    workflow: [
      "Settings > Finance dummy data generator (/settings-finance-dummy-data): only users with role All or Sysadmin can use it. Choose the financial year: this year or the last one.",
      "Use existing users: tick it to choose students and employees you already have. Leave it blank to create new ones whose names start with DUMMY. New people cannot log in.",
      "Use existing programs: tick it to choose up to 5 programs from Program master. Leave it blank to create new programs. When both boxes are ticked, the students must belong to the chosen programs.",
      "Tick the confirmation box if it is shown, then click Generate dummy data. The progress bar shows each step. If you leave the page, open it again and click Continue.",
      "It creates its own accounts with opening balances, parties, vouchers of every type for this year and the last one, cost centres, allocation rules, student strength, budgets, purchase orders, fee accounts mapping, student fees posted to the accounts, and a bank statement that is partly reconciled.",
      "The final result shows income, expenditure, surplus and cost per student, checks that the statements agree, and gives links to the screens to try next.",
      "Delete dummy data: type the code shown. Only the dummy records are deleted. It cannot be undone."
    ],
    controls: ["Existing users: every dummy fee is fully settled, so no real student has a balance to pay or gets a reminder. The dummy fees do show in the student's ledger and in fee reports until you delete them.", "Your own accounts, fee mapping, voucher numbers and unposted fees are not changed. No email or message is sent."],
    troubleshooting: [
      "Balance sheet or other statements look too high: the dummy accounts are in the same books as your own. Delete the dummy data before using the statements for real work.",
      "Generation stopped at a step: read the message, delete the dummy data and generate it again.",
      "Delete is refused because your own records use dummy accounts: change or delete the voucher, budget or mapping named in the message first.",
      "Delete is refused because fees were posted together: undo that posting in Financial Accounting Dashboard > Fees mapping and posting, delete the dummy data, then post your own fees again.",
      "Your own student strength was kept: strength for that program was already entered, so the cost per student uses your number.",
      "A student is not in the list: the student must be active, have a reg no and belong to a chosen program."
    ],
    links: [["/settings-finance-dummy-data", "Finance dummy data generator"], ["/financial-accounting-dashboard", "Financial Accounting Dashboard"], ["/cost-accounting/dashboard", "Cost Accounting dashboard"]]
  },
  {
    title: "GST data generator",
    summary: "Fills every GST page and report for training, from sample figures or from the Financial Accounting vouchers. It is in the Settings menu.",
    workflow: ["Settings > GST data generator (/settings-gst-data-generator): only users with role All or Sysadmin can use it. Choose Sample figures, or From Financial Accounting.", "Choose the financial year (this year or the last one), the institution from Institution master and the state. The state decides between IGST and CGST with SGST. The data gets its own made-up GSTIN, so your own registration is not used.", "Sample figures: enter how many entries to make for each month, from 2 to 40.", "From Financial Accounting: income accounts become sales; expense accounts and additions to fixed assets become purchases. Check the suggested GST treatment, HSN or SAC and input credit of each account. Choose Leave out for salaries, depreciation and anything outside GST. Say whether the voucher amounts include GST.", "Keep Add sample entries ticked if every report must have data, even when the vouchers have no exports, reverse charge or credit notes.", "Click Generate GST data. The progress bar shows each of the 12 steps. If you leave the page, open it again and click Continue.", "It fills the registration and GL accounts, tax master, book entries, ITC adjustments, GSTR-1, GSTR-2B and GSTR-3B statements, payments, return filing and ledger entries. The result shows whether the figures agree and links to all 20 reports.", "Open a report, filter GSTIN by the made-up GSTIN and click Load. A few differences are left on purpose for practice.", "Delete generated data: type the code shown. Every record of the made-up GSTIN is deleted, also the ones you added for practice. It cannot be undone."],
    controls: ["For practice only: the GSTIN, statements, challans and ARNs are made up. Do not file a return from them. Nothing is sent to the GST portal.", "The suggested GST treatment comes from the account name and is not tax advice. Accounting vouchers are only read, never changed."],
    troubleshooting: ["No income or expense vouchers in this year: choose the other year, add vouchers in Financial Accounting > Voucher entry, run the Finance dummy data generator, or use Sample figures.", "The accounts have changed: a voucher was added or changed while the page was open. Refresh the page and try again.", "Too many entries: the limit is 5,000. Choose Leave out for some accounts.", "A report is empty: click Load, and check that Add sample entries was ticked when you generated from Financial Accounting.", "The latest return is a draft or its GSTR-3B is missing: this is left on purpose. Early in a new year there are few filed months, so choose the last financial year.", "This tax period is filed: filed months are locked. Add practice entries in the current month.", "Generation stopped at a step: read the message, delete the generated data and generate it again.", "Delete is refused: your own ledger entry or GST registration uses a generated account. Change it first."],
    links: [["/settings-gst-data-generator", "GST data generator"], ["/gst/setup-books", "GST book entries"], ["/gst/gstr2b-reconciliation", "GSTR-2B reconciliation"], ["/gst/gstr3b-reconciliation", "GSTR-3B reconciliation"]]
  }
];

export function FinanceBudgetCostHelpPage() {
  return (
    <HelpGuide
      guide="finance"
      title="Accounts, Budget and Cost Help"
      subtitle="Guide to the Financial Accounting & Statements, Budgeting & Budgetary Control and Cost Accounting & Cost Centres modules."
      sections={financeBudgetCostSections}
    />
  );
}

export function ExaminationHelpPage() {
  return (
    <HelpGuide
      guide="examination"
      title="Examination Help"
      subtitle="End-to-end guide covering Examination Marks, Examination Model 2, Conduct Examination, hall tickets, student exam registration, paper workflows, grading, and blockchain verification."
      sections={examinationSections}
      studentLinks={[
        ["/studentexamregistration", "Student exam registration"],
        ["/student-programwise-exam-form-2b", "Programwise form 2a"],
        ["/student-programwise-exam-form-2c", "Programwise form 2b"],
        ["/student-programwise-exam-form-2d", "Programwise form 2c"],
        ["/studentadmitcardnew", "Admit card new"],
        ["/studentneplmsquiz", "Student quiz"],
        ["/studentneplmslivequiz", "Student live quiz"],
        ["/studentattendance-summary", "My attendance summary"]
      ]}
    />
  );
}

export function ProfileHelpPage() {
  return (
    <HelpGuide
      guide="profile"
      title="Profile, Layout, Documents, And Approval Help"
      subtitle="A rolewise profile governance guide for custom fields, edit layout, display layout, profile print, document upload, student interface, consent, and approvals."
      sections={profileSections}
      studentLinks={[
        ["/studentprofiledynamic", "Student profile edit"],
        ["/studentprofileprint", "Student profile print"],
        ["/userconsent", "Give consent"],
        ["/userconsentwithdraw", "Withdraw consent"]
      ]}
    />
  );
}

export function UserManagementHelpPage() {
  return (
    <HelpGuide
      guide="userManagement"
      title="User Management Help"
      subtitle="Detailed guide for user and student creation, custom data, admission-to-user conversion, organization hierarchy, access, reporting, consent, profiles, transfer, cancellation, and refund workflows."
      sections={userManagementSections}
    />
  );
}

export function AcademicConfigurationHelpPage() {
  return (
    <HelpGuide
      guide="academic"
      title="Academic Configuration Help"
      subtitle="Academic setup manual mapped to NEP structures, outcome-based education, curriculum mapping, admission setup, calendars, accreditation, and examination rules."
      sections={academicSections}
      notes={[
        { title: "Multiple Entry And Flexible Curriculum", text: "Academic year, regulation, program, subject groups, electives, specialization, and delivery type support flexible program structures." },
        { title: "Multidisciplinary Learning", text: "Major, minor, AEC, SEC, VAC, IDC, elective enrollment, and specialization pages map academic choices to student records." },
        { title: "Outcome-Based Education", text: "Syllabus, CO list, Bloom taxonomy, assessment mapping, attainment, and grade rules support OBE reporting." },
        { title: "Accreditation Readiness", text: "Academic calendar, accreditation status, seat matrix, grade configuration, and course assessment help prepare NAAC/NBA/NIRF evidence." }
      ]}
    />
  );
}

export function AdmissionHelpPage() {
  return (
    <HelpGuide
      guide="admission"
      title="Admission Help"
      subtitle="Detailed operating guide for dynamic admission forms, applicant profiles, documents, AI validation, bulk upload, admission conversion, payments, receipts, reports, cancellation, and refunds."
      sections={admissionSections}
      studentLinks={[
        ["/admission-application-lookup", "Retrieve application"],
        ["/admission-apply-smart", "Smart admission form (add ?colid=...&formid=...)"],
        ["/admission-apply", "Public admission apply"],
        ["/admission-apply-grouped", "Grouped admission apply"],
        ["/admission-apply-tabbed-program", "Tabbed program admission"],
        ["/admission-ai-ph-documents", "AI validation admission with documents"],
        ["/admission-apply-subjects", "Subject admission apply"]
      ]}
      notes={[
        { title: "Flexible Admission Form Design", text: "Multiple formids, pages, sections, panels, documents, and validation criteria let institutions run different admission processes under one model." },
        { title: "Evidence And Compliance", text: "Profile views, document checklists, validation comments, payment receipts, cancellation records, and refund letters support audit-ready admission evidence." },
        { title: "Student Lifecycle Linkage", text: "Admission-to-user conversion connects application records with student master, registration number, program structure, and downstream fees/LMS/exam workflows." }
      ]}
    />
  );
}

export function NepLmsHelpPage() {
  return (
    <HelpGuide
      guide="nepLms"
      title="NEP LMS Help"
      subtitle="Complete user guide for workload, timetable, rooms, attendance, course workspace, AI content, quizzes, assignments, assessments, remedial, dashboards, and student learning interfaces."
      sections={nepLmsSections}
      studentLinks={[
        ["/studentdashboard", "Student dashboard"],
        ["/studentneplmsworkspace", "Student course workspace"],
        ["/studentneplmssequentialcontent", "Sequential content"],
        ["/studentneplmsquiz", "Quiz"],
        ["/studentneplmslivequiz", "Live quiz"],
        ["/studentneplmsremedial", "Remedial content"],
        ["/studentattendance-summary", "My attendance summary"],
        ["/studentelectiveapplication", "Elective application"],
        ["/studentelectives", "My electives"]
      ]}
      notes={[
        { title: "Learner-Centric Pathways", text: "Sequential content, electives, class groups, remedial links, and dashboards support flexible learner journeys." },
        { title: "AI-Assisted Teaching", text: "Assignments, course material, lesson plans, quizzes, questions, evaluation, and remedial content can use Gemini or Ollama." },
        { title: "Continuous Assessment", text: "Quizzes, assignments, descriptive assessments, attendance, CO mapping, and attainment provide continuous evidence." },
        { title: "Governance And Analytics", text: "Master timetable, course progression, missing timetable, HoD dashboard, and student learning profile support daily academic monitoring." }
      ]}
    />
  );
}

export function RecruitmentHelpPage() {
  return (
    <HelpGuide
      guide="recruitment"
      title="Recruitment Help"
      subtitle="Detailed guide for job posts, dynamic recruitment forms, candidate validation, AI shortlisting, candidate status, interview panels, panel members, job-panel mapping, and interview scheduling."
      sections={recruitmentHelpSections}
    />
  );
}

export function TranscriptHelpPage() {
  return (
    <HelpGuide
      guide="transcript"
      title="Transcription Meetings Help"
      subtitle="Operational guide for audio recording, AWS storage, Gemini transcription, translation, summaries, action items, meeting calendars, and printable minutes."
      sections={transcriptHelpSections}
    />
  );
}

export function PlacementCoordinatorHelpPage() {
  return (
    <HelpGuide
      guide="placement"
      title="Placement Coordinator Help"
      subtitle="Guide for placement lead stages, custom lead data, bulk upload, visit planning, follow-up calendar, and day-to-day employer outreach tracking."
      sections={placementHelpSections}
    />
  );
}

export function AiHelpdeskHelpPage() {
  return (
    <HelpGuide
      guide="aiHelpdesk"
      title="AI Helpdesk Help"
      subtitle="Guide for knowledgebase setup, public chatbot operation, AI answer generation, lead capture, and CRM handoff."
      sections={aiHelpdeskSections}
    />
  );
}

export function LibraryNewHelpPage() {
  return (
    <HelpGuide
      guide="library"
      title="Library New Help"
      subtitle="Detailed guide for multi-library setup, library access, book catalogue, barcode and QR workflows, issue, return, fine, OPAC, requests, inter-library transfer, loan, and reports."
      sections={libraryHelpSections}
      studentLinks={[
        ["/student-library-opac", "Student OPAC"],
        ["/student-library-issued", "My issued books"]
      ]}
    />
  );
}

export function Purchase2HelpPage() {
  return (
    <HelpGuide
      guide="purchase2"
      title="Purchase 2 Help"
      subtitle="Detailed operating manual for Purchase 2: master setup, store indent, allotment, PR, PO assignment, local PO, approval, gate pass, quality check, GRN, print evidence and troubleshooting."
      sections={purchase2HelpSections}
      notes={[
        { title: "Primary Users", text: "Requesters, store managers, purchase officers, PO creators, approvers, accounts and audit teams." },
        { title: "Daily Outcome", text: "Requests move from store demand to stock issue or purchase without losing quantity, approval or print evidence." },
        { title: "Audit Value", text: "Indent, PR, PO, gate pass, QC and GRN documents provide a traceable procurement file." }
      ]}
    />
  );
}

const codeEditorReadBackend = `const students = await db.User.find({ role: "Student" }, 100);

result = {
  title: "Student List",
  total: students.length,
  rows: students.map((s) => ({
    name: s.name,
    email: s.email,
    regno: s.regno,
    program: s.program,
    programcode: s.programcode,
    semester: s.semester,
    section: s.section
  }))
};`;

const codeEditorReadFrontend = `<!doctype html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; padding: 18px; color: #111827; }
    .card { display: inline-block; padding: 12px 14px; background: #ecfdf5; border: 1px solid #86efac; border-radius: 8px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #d1d5db; padding: 7px; text-align: left; font-size: 13px; }
    th { background: #f3f4f6; }
  </style>
</head>
<body>
  <h2 id="title">Student List</h2>
  <div id="summary"></div>
  <div id="table"></div>

  <script>
    const output = window.myCodeContext?.backendOutput || {};
    const rows = output.rows || [];

    document.getElementById("title").textContent = output.title || "Student List";
    document.getElementById("summary").innerHTML = \`<div class="card">Total: \${output.total || rows.length}</div>\`;
    document.getElementById("table").innerHTML = \`
      <table>
        <thead>
          <tr><th>Name</th><th>Reg No</th><th>Email</th><th>Program</th><th>Semester</th><th>Section</th></tr>
        </thead>
        <tbody>
          \${rows.map((r) => \`
            <tr>
              <td>\${r.name || ""}</td>
              <td>\${r.regno || ""}</td>
              <td>\${r.email || ""}</td>
              <td>\${r.program || ""}</td>
              <td>\${r.semester || ""}</td>
              <td>\${r.section || ""}</td>
            </tr>
          \`).join("")}
        </tbody>
      </table>\`;
  </script>
</body>
</html>`;

const interactiveBackend = `const action = input.action || "initial";
const payload = input.payload || {};

if (action === "loadPrograms") {
  const programs = await db.mprograms.find({}, 500);
  result = {
    programs: programs
      .map((p) => ({
        program: p.program || p.programname || p.name || "",
        programcode: p.programcode || p.code || ""
      }))
      .filter((p) => p.program)
      .sort((a, b) => a.program.localeCompare(b.program))
  };
}

if (action === "loadStudentsByProgram") {
  const students = await db.User.find({
    role: "Student",
    program: payload.program,
    programcode: payload.programcode
  }, 500);

  result = {
    program: payload.program,
    programcode: payload.programcode,
    total: students.length,
    students: students.map((s) => ({
      name: s.name,
      email: s.email,
      phone: s.phone,
      regno: s.regno,
      semester: s.semester,
      section: s.section
    }))
  };
}

if (action === "initial") {
  result = { message: "Select a program and load students." };
}`;

const interactiveFrontend = `<!doctype html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; padding: 18px; color: #111827; }
    .toolbar { display: flex; gap: 10px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
    select, button { padding: 8px 10px; font-size: 14px; }
    button { background: #2563eb; color: white; border: 0; border-radius: 6px; cursor: pointer; }
    button:disabled { background: #94a3b8; cursor: wait; }
    .card { display: inline-block; padding: 12px 14px; background: #ecfdf5; border: 1px solid #86efac; border-radius: 8px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #d1d5db; padding: 7px; text-align: left; font-size: 13px; }
    th { background: #f3f4f6; }
  </style>
</head>
<body>
  <h2>Programwise Student List</h2>
  <div class="toolbar">
    <label>Program</label>
    <select id="program"><option value="">Loading programs...</option></select>
    <button id="loadBtn">Load Students</button>
    <span id="status"></span>
  </div>
  <div id="summary"></div>
  <div id="table"></div>

  <script>
    const programSelect = document.getElementById("program");
    const statusEl = document.getElementById("status");
    const loadBtn = document.getElementById("loadBtn");
    let programList = [];

    async function loadPrograms() {
      statusEl.textContent = "Loading programs...";
      const data = await window.myCodeApi.call("loadPrograms", {});
      programList = data.programs || [];
      programSelect.innerHTML = \`
        <option value="">Select program</option>
        \${programList.map((p, index) => \`
          <option value="\${index}">\${p.program} \${p.programcode ? "(" + p.programcode + ")" : ""}</option>
        \`).join("")}
      \`;
      statusEl.textContent = "";
    }

    async function loadStudents() {
      const index = programSelect.value;
      if (index === "") {
        alert("Please select program");
        return;
      }
      const selected = programList[Number(index)];
      loadBtn.disabled = true;
      statusEl.textContent = "Loading students...";
      try {
        const data = await window.myCodeApi.call("loadStudentsByProgram", selected);
        const rows = data.students || [];
        document.getElementById("summary").innerHTML = \`
          <div class="card"><b>\${data.program}</b> \${data.programcode || ""}: \${data.total || 0} student(s)</div>
        \`;
        document.getElementById("table").innerHTML = \`
          <table>
            <thead><tr><th>Name</th><th>Reg No</th><th>Email</th><th>Phone</th><th>Semester</th><th>Section</th></tr></thead>
            <tbody>\${rows.map((r) => \`
              <tr><td>\${r.name || ""}</td><td>\${r.regno || ""}</td><td>\${r.email || ""}</td><td>\${r.phone || ""}</td><td>\${r.semester || ""}</td><td>\${r.section || ""}</td></tr>
            \`).join("")}</tbody>
          </table>
        \`;
        statusEl.textContent = "Done";
      } catch (err) {
        statusEl.textContent = err.message || "Unable to load students";
      } finally {
        loadBtn.disabled = false;
      }
    }

    loadBtn.addEventListener("click", loadStudents);
    loadPrograms();
  </script>
</body>
</html>`;

const customModelsJson = `[
  {
    "name": "LocalTasks",
    "fields": ["title", "status", "amount", "duedate"]
  }
]`;

const customCrudBackend = `const action = input.action || "listTasks";
const payload = input.payload || {};

if (action === "createTask") {
  await custom.LocalTasks.create({
    title: payload.title,
    status: payload.status || "Open",
    amount: Number(payload.amount || 0),
    duedate: payload.duedate || ""
  });
  result = { message: "Task created" };
}

if (action === "updateTask") {
  await custom.LocalTasks.update(payload.id, {
    title: payload.title,
    status: payload.status,
    amount: Number(payload.amount || 0),
    duedate: payload.duedate || ""
  });
  result = { message: "Task updated" };
}

if (action === "deleteTask") {
  await custom.LocalTasks.delete(payload.id);
  result = { message: "Task deleted" };
}

if (action === "listTasks") {
  const rows = await custom.LocalTasks.find(payload.filters || {}, 200);
  result = {
    rows: rows.map((row) => ({
      id: row._id,
      ...row.data,
      updatedAt: row.updatedAt
    }))
  };
}`;

const customCrudFrontend = `<h2>Local Task CRUD</h2>
<input id="title" placeholder="Title">
<input id="amount" placeholder="Amount" type="number">
<select id="status"><option>Open</option><option>Done</option></select>
<button onclick="createTask()">Save Task</button>
<div id="rows"></div>

<script>
  async function createTask() {
    await window.myCodeApi.call("createTask", {
      title: document.getElementById("title").value,
      amount: document.getElementById("amount").value,
      status: document.getElementById("status").value
    });
    await loadTasks();
  }

  async function deleteTask(id) {
    await window.myCodeApi.call("deleteTask", { id });
    await loadTasks();
  }

  async function loadTasks() {
    const data = await window.myCodeApi.call("listTasks", {});
    const rows = data.rows || [];
    document.getElementById("rows").innerHTML = rows.map((row) => \`
      <div style="border:1px solid #ddd;padding:8px;margin:6px 0">
        <b>\${row.title || ""}</b> - \${row.status || ""} - \${row.amount || 0}
        <button onclick="deleteTask('\${row.id}')">Delete</button>
      </div>
    \`).join("");
  }

  loadTasks();
</script>`;

const myAiCoding2Prompt = `Create a report page for pending fees.
Use ledgerstud as the data source and enforce colid automatically.
The page should have dynamic filters for academic year, program, programcode, semester, feegroup and feeitem.
Show summary cards for total amount, paid, concession and balance.
Show a MUI DataGrid with wrapped cells, export option and print preview.
The page must be read-only. Do not create, update or delete records.
Use dropdown values from the selected model fields.`;

const codeEditorSections = [
  {
    title: "1. Code editor: one-way backend to frontend",
    summary: "Use this when the backend prepares a result once, and the frontend only displays that result. Typical examples are reports, dashboards, lists, summaries and static previews.",
    blocks: [{ type: "steps", items: [
              "Open AI coding -> My code editor.",
              "Select existing models, for example Users. You may write db.User or db.Users in code.",
              "Write backend code and set result = ...",
              "Click Save, then Run Backend.",
              "Write frontend HTML/JS that reads window.myCodeContext.backendOutput.",
              "Click Run frontend from the saved grid row to preview the rendered page."
            ] },
      { type: "code", title: "Backend example: read students from Users", code: codeEditorReadBackend },
      { type: "code", title: "Frontend example: display backendOutput", code: codeEditorReadFrontend }]
  },
  {
    title: "2. Code editor interactive: frontend calls backend after user action",
    summary: "Use this when the frontend must react to user actions: load dropdowns, cascade selections, search, refresh a grid, load details on click, or run separate backend actions.",
    blocks: [{ type: "steps", items: [
              "Frontend calls backend with window.myCodeApi.call(action, payload).",
              "Backend receives action as input.action and payload as input.payload.",
              "The backend code should branch by action and set result for each case.",
              "Existing ERP reads remain read-only and colid scoped.",
              "For program dropdown from mprograms and student data from Users, select both mprograms and Users in Connect existing models."
            ] },
      { type: "code", title: "Backend example: load programs from mprograms, then students from Users", code: interactiveBackend },
      { type: "code", title: "Frontend example: program dropdown and Load Students button", code: interactiveFrontend }]
  },
  {
    title: "3. Custom models: document-backed CRUD",
    summary: "Custom models do not create Mongoose models. They store rows in a safe document collection scoped by institution, logged-in user, code page and model name. Use this for page-local data, prototypes, temporary registers, or user-owned mini apps.",
    blocks: [{ type: "steps", items: [
              "Define custom model names in Custom models JSON.",
              "Use custom.Model.create, custom.Model.find, custom.Model.update, custom.Model.delete and custom.Model.count.",
              "Custom model CRUD is allowed because it is isolated from the main ERP collections.",
              "Existing ERP model CRUD remains blocked even inside the interactive editor."
            ] },
      { type: "code", title: "Custom models JSON", code: customModelsJson },
      { type: "code", title: "Backend example: LocalTasks CRUD actions", code: customCrudBackend },
      { type: "code", title: "Frontend example: create, list and delete custom rows", code: customCrudFrontend }]
  },
  {
    title: "4. My AI coding 2: generate functional pages from selected ERP models",
    summary: "My AI coding 2 is used when the user wants AI to generate a page from a description. The page should still follow ERP safety rules: enforce colid, use selected models, honor role menu items, and keep create/update/delete only where explicitly required and safe.",
    blocks: [{ type: "steps", items: [
              "Open AI coding -> My AI coding 2.",
              "Select a menu group and page so the system can infer relevant models, or append selected models intentionally.",
              "Describe the page behavior clearly: filters, dropdown sources, cascades, grid columns, charts, cards, print preview and CRUD mode.",
              "For read-only reports, explicitly say read-only and no create/update/delete.",
              "For dropdowns, specify the source model and fields, for example academic year from exammodel2marks and program from mprograms.",
              "Generate the page, run it, then use refine commands to improve layout, filters, calculations or missing fields."
            ] },
      { type: "code", title: "Prompt example: read-only pending fees report", code: myAiCoding2Prompt }]
  },
  {
    title: "Troubleshooting",
    blocks: [{ type: "steps", items: [
              "Cannot read properties of undefined reading find: select the model in Connect existing models or use the actual model alias, for example db.User for Users.",
              "No records showing: check whether the logged-in colid has data in that model. The system automatically adds colid to existing model reads.",
              "Create or update blocked: this is correct for existing ERP models. Use custom models for isolated CRUD.",
              "Frontend not showing latest backend result in one-way editor: click Run Backend first, then Run frontend.",
              "Interactive frontend request failed: save the page first, then use window.myCodeApi.call from the preview.",
              "Dropdown not loading: confirm backend action name in frontend matches input.action branch in backend code."
            ] }]
  }
];

export function CodeEditorHelpPage() {
  return (
    <HelpGuide
      guide="codeEditor"
      title="Code editor help"
      subtitle="Write small pages and reports with the code editor, the interactive editor and My AI coding 2. Each topic has code you can copy."
      sections={codeEditorSections}
      linksTitle="Open the screen"
      studentLinks={[
    ["/my-code-editor", "Code editor"],
    ["/my-code-editor-interactive", "Code editor interactive"],
    ["/my-ai-coding-2", "My AI coding 2"]
  ]}
      notes={[{ title: "Existing ERP models", text: "Read only through db.Model.find/count/distinct. Create, update, delete and save are blocked." }, { title: "Institution safety", text: "Every existing model read is automatically filtered by logged-in colid. Do not manually pass another colid." }, { title: "Interactive calls", text: "Frontend preview uses window.myCodeApi.call(action, payload) to execute saved backend actions." }, { title: "Custom models", text: "Custom rows are stored as scoped documents and can be created, updated, deleted and queried through custom.Model." }]}
    />
  );
}

const aiAgentStudentEmailCode = `const academicYear = input.academicyear || "2026-27";
const reportTo = input.to || "admin@example.com";

const students = await db.User.find({ role: "Student", academicyear: academicYear }, 5000);
const programMap = {};

for (const student of students) {
  const key = student.program || "Not specified";
  if (!programMap[key]) programMap[key] = { program: key, count: 0 };
  programMap[key].count += 1;
}

const rows = Object.values(programMap).sort((a, b) => a.program.localeCompare(b.program));
const htmlRows = rows.map((row) =>
  \`<tr><td style="border:1px solid #ccc;padding:6px">\${row.program}</td><td style="border:1px solid #ccc;padding:6px;text-align:right">\${row.count}</td></tr>\`
).join("");

await email.send({
  to: reportTo,
  subject: \`Programwise student count for \${academicYear}\`,
  html: \`
    <h2>Programwise student count</h2>
    <p>Academic year: <b>\${academicYear}</b></p>
    <table style="border-collapse:collapse;width:100%">
      <thead><tr><th style="border:1px solid #ccc;padding:6px;text-align:left">Program</th><th style="border:1px solid #ccc;padding:6px;text-align:right">Students</th></tr></thead>
      <tbody>\${htmlRows}</tbody>
    </table>
  \`
});

result = {
  message: "Report generated and emailed",
  academicYear,
  totalStudents: students.length,
  rows
};`;

const aiAgentAwsValidationCode = `const academicYear = input.academicyear || "2026-27";
const reportTo = input.to || "iqac@example.com";
const limit = Number(input.limit || 100);

const awsDefault = await aws.defaultConfig();
if (!awsDefault) throw new Error("Default AWS configuration is missing");

const projects = await db.dashmprojects.find({ academicyear: academicYear, submissionstatus: "Submitted" }, limit);
const publications = await db.dashmpublications.find({ academicyear: academicYear, submissionstatus: "Submitted" }, limit);

const missingProjectFiles = projects.filter((row) => !row.filelink).map((row) => ({
  id: row._id,
  title: row.title || row.projecttitle || "",
  user: row.user || row.useremail || ""
}));

const missingPublicationFiles = publications.filter((row) => !row.filelink).map((row) => ({
  id: row._id,
  title: row.title || row.papertitle || "",
  user: row.user || row.useremail || ""
}));

const report = {
  academicYear,
  generatedAt: new Date().toISOString(),
  projectSubmissions: projects.length,
  publicationSubmissions: publications.length,
  missingProjectFiles,
  missingPublicationFiles
};

const upload = await aws.uploadJson({
  key: \`ai-agents/accreditation/\${academicYear}/document-check-\${Date.now()}.json\`,
  data: report
});

await email.send({
  to: reportTo,
  subject: \`Document check report uploaded for \${academicYear}\`,
  html: \`
    <h2>Document check completed</h2>
    <p>Academic year: <b>\${academicYear}</b></p>
    <p>Projects checked: <b>\${projects.length}</b></p>
    <p>Publications checked: <b>\${publications.length}</b></p>
    <p>Report uploaded to AWS: <a href="\${upload.url}">\${upload.url}</a></p>
  \`
});

result = {
  message: "Database checked, report uploaded to AWS, email sent",
  academicYear,
  awsReportLink: upload.url,
  report
};`;

const aiAgentGeminiValidationCode = `const framework = input.framework || "NAAC";
const academicYear = input.academicyear || "2026-27";
const reportTo = input.to || "iqac@example.com";

const submissions = await db.dashmprojects.find({ academicyear: academicYear, submissionstatus: "Submitted" }, 25);

const compactRows = submissions.map((row) => ({
  id: row._id,
  title: row.title || row.projecttitle || "",
  agency: row.agency || row.sanctioningagency || "",
  amount: row.amount || row.grantamount || "",
  filelink: row.filelink || "",
  status: row.submissionstatus || ""
}));

const validationPrompt = \`
You are validating institutional project records for \${framework}.
Check for test data, missing agency, missing amount, missing document link, unrealistic values,
and whether each record appears ready for accreditation evidence review.
Return strict JSON with summary, records, riskLevel and recommendations.
Records:
\${JSON.stringify(compactRows, null, 2)}
\`;

const geminiText = await gemini.generate({
  model: input.model || "gemini-2.5-flash-lite",
  prompt: validationPrompt
});

const upload = await aws.uploadText({
  key: \`ai-agents/gemini-validation/\${academicYear}/project-validation-\${Date.now()}.txt\`,
  text: geminiText,
  contentType: "text/plain"
});

await email.send({
  to: reportTo,
  subject: \`\${framework} Gemini validation report for \${academicYear}\`,
  html: \`
    <h2>Gemini validation completed</h2>
    <p>Academic year: <b>\${academicYear}</b></p>
    <p>Records sent to Gemini: <b>\${compactRows.length}</b></p>
    <p>Validation file: <a href="\${upload.url}">\${upload.url}</a></p>
    <pre style="white-space:pre-wrap">\${geminiText}</pre>
  \`
});

result = {
  message: "Gemini validation completed, uploaded to AWS, and emailed",
  academicYear,
  framework,
  checked: compactRows.length,
  validationText: geminiText,
  validationLink: upload.url
};`;

const aiAgentCreateUpdateCode = `const today = new Date();
const faculties = await db.User.find({ role: "Faculty", excluded: { $ne: "Yes" } }, 1000);
const rows = [];

for (const faculty of faculties) {
  const workloadCount = await db.workloadassignmentds.count({ facultyemail: faculty.email });
  const courseMaterialCount = await db.neplmscoursematerialds.count({ facultyemail: faculty.email });

  rows.push({
    faculty: faculty.name,
    facultyemail: faculty.email,
    workloadCount,
    courseMaterialCount,
    status: workloadCount > 0 && courseMaterialCount > 0 ? "OK" : "Attention required"
  });

  await db.User.updateOne(
    { email: faculty.email },
    { lastAgentCheckDate: today }
  );
}

await email.send({
  to: input.to || "dean@example.com",
  subject: "Faculty LMS readiness check",
  html: rows.map((row) =>
    \`<p><b>\${row.faculty}</b> - Workload: \${row.workloadCount}, Materials: \${row.courseMaterialCount}, Status: \${row.status}</p>\`
  ).join("")
});

result = {
  message: "Faculty LMS readiness checked",
  checked: rows.length,
  rows
};`;

const aiAgentPromptExample = `Create an agent for accreditation compliance.
Use Users, dashmprojects, dashmpublications, dashmseminar and organizationhierarchy.
Read only active faculty users for the logged-in institution.
Check academic year from input.academicyear.
Find faculty below target: projects per faculty, publications per faculty and seminars per faculty.
Send a summary email to input.to.
Return JSON with facultywise gaps and departmentwise summary.
Do not delete any data.`;

const aiAgentSections = [
  {
    title: "How to create an agent",
    blocks: [{ type: "steps", items: [
              "Open AI Coding -> AI Agents.",
              "Enter title, description and select Active as Yes.",
              "Select the models the agent may use. Existing model access is always colid scoped.",
              "Write agent code manually or generate it from a Gemini/Ollama prompt.",
              "Add sample input JSON for manual test runs, for example { \"academicyear\": \"2026-27\", \"to\": \"admin@example.com\" }.",
              "Choose Manual, Scheduled or Both. For scheduled agents, select weekly day and run time.",
              "Save the agent, then use Run selected agent to test. Read Run Output and Logs below the form."
            ] }]
  },
  {
    title: "Available runtime objects",
    blocks: [{ type: "steps", items: [
              "input: JSON input supplied during manual run or saved sample input during scheduled run.",
              "db.Model.find(filter, limit): reads selected existing model rows. Colid is injected automatically.",
              "db.Model.count(filter) and db.Model.distinct(field, filter): read summary data from selected models.",
              "db.Model.create(data), updateOne(filter, update), updateMany(filter, update) and findOneAndUpdate(filter, update): allowed for selected models, with colid enforced.",
              "email.send({ to, cc, bcc, subject, html, text }): sends email using saved email configuration.",
              "aws.defaultConfig() and aws.configs(): reads saved AWS configuration metadata for links and validation workflows.",
              "aws.uploadText({ key, text, contentType }), aws.uploadJson({ key, data }) and aws.uploadBase64({ key, base64, contentType }): upload generated agent output to the default or selected AWS configuration.",
              "gemini.generate({ prompt, model }): calls Gemini from inside the running agent using saved AI configuration.",
              "result: assign final JSON output to result so it appears in Run Output."
            ] }]
  },
  {
    title: "Complete example: programwise student count and email",
    summary: "This agent reads students for an academic year, creates a programwise count, emails the report, and returns the same summary in Run Output.",
    blocks: [{ type: "code", title: "Sample input JSON", code: `{ "academicyear": "2026-27", "to": "admin@example.com" }` },
      { type: "code", title: "Agent code", code: aiAgentStudentEmailCode }]
  },
  {
    title: "Complete example: check database, upload to AWS and email",
    summary: "This agent checks submitted project and publication records, creates a JSON report, uploads it to AWS using the saved configuration, then emails the uploaded report link.",
    blocks: [{ type: "code", title: "Sample input JSON", code: `{ "academicyear": "2026-27", "limit": 100, "to": "iqac@example.com" }` },
      { type: "code", title: "Agent code", code: aiAgentAwsValidationCode }]
  },
  {
    title: "Complete example: call Gemini to validate records",
    summary: "This agent reads project submissions, sends compact evidence data to Gemini for validation, uploads Gemini's validation response to AWS, and emails the result.",
    blocks: [{ type: "code", title: "Sample input JSON", code: `{ "academicyear": "2026-27", "framework": "NAAC", "model": "gemini-2.5-flash-lite", "to": "iqac@example.com" }` },
      { type: "code", title: "Agent code", code: aiAgentGeminiValidationCode }]
  },
  {
    title: "Complete example: update records and email summary",
    summary: "This agent checks faculty LMS readiness and updates a harmless last-check date on the user record. Replace model names with the exact models selected on the page.",
    blocks: [{ type: "code", title: "Sample input JSON", code: `{ "to": "dean@example.com" }` },
      { type: "code", title: "Agent code", code: aiAgentCreateUpdateCode }]
  },
  {
    title: "Prompt generation example",
    summary: "Use Gemini or Ollama to draft the code, then review the generated agent before saving. Gemini model selection supports the configured model list, including newer and higher-capability models when available in the backend configuration.",
    blocks: [{ type: "code", title: "Prompt", code: aiAgentPromptExample }]
  },
  {
    title: "Troubleshooting",
    blocks: [{ type: "steps", items: [
              "If db.Model is undefined, select that model in the model selector and use the exact alias shown on the page.",
              "If no records appear, verify the logged-in institution has rows for that model. Colid filtering is automatic.",
              "If email fails, check saved email configuration and make sure to, subject and html or text are supplied.",
              "If AWS data is missing, configure AWS in the existing AWS settings flow. Agents read configuration; file uploads should continue using the existing AWS upload flow.",
              "If a scheduled run does not execute, confirm Active is Yes, schedule mode is Scheduled or Both, weekly day and run time match server time, and the scheduler is running.",
              "If generated code includes delete/remove/drop, remove it. The runtime blocks destructive operations."
            ] }]
  }
];

export function AiAgentCodingHelpPage() {
  return (
    <HelpGuide
      guide="aiAgents"
      title="AI agent coding help"
      subtitle="Make agents that read your data, send reports and run on a schedule. Each topic has a complete example."
      sections={aiAgentSections}
      linksTitle="Open the screen"
      studentLinks={[
    ["/ai-coding-agents", "AI Agents"],
    ["/my-ai-coding-2", "My AI coding 2"],
    ["/my-code-editor-interactive", "Interactive code editor"]
  ]}
      notes={[{ title: "Institution scoped", text: "Existing model access is automatically filtered by logged-in colid." }, { title: "No delete", text: "Delete, remove and destructive operations are blocked in generated and manual agent code." }, { title: "Email ready", text: "Use email.send to send reports through saved mail configuration." }, { title: "AWS aware", text: "Use aws.defaultConfig and aws.configs to inspect saved AWS setup and links." }]}
    />
  );
}
