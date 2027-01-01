import React from "react";
import HelpGuide from "./HelpGuide";

const modules = [
  {
    title: "Payroll Dashboard 2",
    summary: "Manage employees, create salary structures, assign them to many employees, process the monthly salary, pay by NEFT and keep an employee ledger, all on one screen. Menu: Dashboard > Payroll Dashboard 2.",
    links: [
      ["/payroll-dashboard-2", "Payroll Dashboard 2"],
      ["/payroll-dashboard-2?view=employees", "Manage employees"],
      ["/payroll-dashboard-2?view=process", "Process salary"],
      ["/payroll-dashboard-2?view=sheet", "Salary sheet"],
      ["/payroll-dashboard-2?view=freeze", "Salary freeze and adjustment"],
      ["/payroll-dashboard-2?view=ledger", "Employee ledger"],
      ["/payroll-dashboard-2?view=ledgermap", "Map ledgers"]
    ],
    workflow: [
      "Manage employees: click Upload employees, choose the role and Applicable for payroll for new people, download the template, fill it and choose the file. Every row is checked before it is saved. Your own file with the same column headings also works.",
      "The email is the login. A new email adds an employee. An email already here updates that employee, and empty cells keep what is saved. Note the new passwords from Download result, because they are shown only once.",
      "Click an employee to see the details in groups (Job, Payroll, Bank, Personal, Family, Contact, Identity, Leaving), then click Edit. Only name, email, phone and department are required.",
      "Applicable for payroll: tick the employees and click Include in payroll or Leave out of payroll. Only employees with Yes come in Assign to employees, Process salary, Tax and PF setup and the other payroll lists.",
      "Salary structures: click New structure. The editor has three parts. Earnings are part of CTC and paid in hand. Employer contributions (employer PF, gratuity, insurance) are part of CTC but not paid in hand. Deductions (PF, professional tax) are taken from in hand. Add each component as a fixed amount or a percentage of Basic. Only one Basic is allowed.",
      "Check the two totals at the bottom. CTC = earnings + employer contributions. In hand = earnings - deductions. Example: earnings 44,000, employer PF 3,600 and employee PF 3,600 give a CTC of 47,600 and 40,400 in hand.",
      "Assign to employees: tick the employees, click Assign structure, choose the structure and the effective date. Type a Basic only for people whose Basic is different. Add their bank accounts in the last column.",
      "Assign components without a structure: tick the employees and click Assign components. Choose Add or change to change only these components and keep the rest, or Make this the whole salary. The list below shows what each employee will get. For many different salaries, click Upload components and use the template: one row for each employee and component.",
      "Process salary: choose the month and year. Click an employee to see the fixed salary and add variable salary or unpaid days. Loss of pay is worked out by itself.",
      "Leave without pay and deductions: open Process salary and click the first box, Leave without pay and deductions. In the card you need, click Assign to employees, tick the employees, click Next, then enter one value for everyone or a different one next to a name. Loss of pay is worked out by itself.",
      "To enter them from Excel, click Upload Excel in the same card, download the template with sample rows, fill it and upload it. Every row is checked before it is saved.",
      "The list below the cards shows everything entered for the month. Click an entry to change it, or tick entries and click Remove. Then click the second box, Check and process salary.",
      "For many employees at once: tick them and click Variable pay, Deduction or Leave without pay. Type one value for everyone, or a different value next to a name. 0 removes it. Or click Bulk upload and choose Variable salary, Leave without pay or Deductions; each has its own template.",
      "Tick the employees and click Process salary. Every item is added to the employee ledger with its due date and balance.",
      "Salary sheet: check the totals, with in hand, employer contributions and CTC, print salary slips, then tick employees and click Create NEFT file. Choose the account to pay from and the bank.",
      "Salary freeze and adjustment card: choose the month and click Freeze salary sheet after the sheet is approved. Salaries of a frozen month cannot be processed, reversed or changed. Payments and NEFT files still work. To open the month again, click Unfreeze and enter the freeze password and a reason.",
      "Adjust salary (same card): click Adjust next to an employee, type the new amount of an item or add an item, and give a reason. If the month is open, no password is asked. If it is frozen, the freeze password is needed. The change is added to the salary sheet, salary slip and employee ledger. TDS, PF, ESI and professional tax cannot be adjusted.",
      "Reverse paid salary (same card): choose the employee, the paid month, the items and amounts, and the later month. The amount is posted there as a deduction, for example Basic reversal Nov 2026. Process that month as usual. While its status is Waiting you can remove it.",
      "Upload Excel is in both parts, each with its own template. In adjustments, New amount is the full new amount, not the difference. The History part shows every freeze, change and wrong password.",
      "Map ledgers card: choose the accounting ledger of every salary item. Earnings go to an expenditure ledger, deductions to a payable ledger, and net salary to a salary payable ledger. An employer contribution needs two: the cost ledger and the payable ledger.",
      "In Map ledgers click + to add a new ledger, or tick several items of one type and click Use one ledger for all. Bulk upload has a template; its other sheets list your salary items and ledgers. Click Save mapping. The accounts entry is made when you pay the salary in Payroll processing.",
      "NEFT files: download the bank file, or print one NEFT form for each employee and a bank letter. After the bank confirms, click Mark as paid and tick any returned payment.",
      "Employee ledger: see each item by date with group, amount, due date, pay date and balance. Add other amounts, such as an advance, with Add entry."
    ],
    businessCases: [
      "Bulk upload: structures, structures given, components of employees, variable salary, leave without pay, deductions, bank accounts and ledger entries each have an Excel template with sample rows.",
      "Troubleshooting: a ledger is not in the list of Map ledgers. Only ledgers that fit the item are shown, and they must be active in the Chart of accounts of Financial Accounting Dashboard.",
      "Troubleshooting: an adjustment or reversal is not in Map ledgers. It uses the ledger of its own item, for example Basic adjustment uses the ledger of Basic.",
      "Troubleshooting: an employee is not in the list of Assign to employees. Set Applicable for payroll to Yes, give a salary structure for this month, and check that the salary is not already processed. Reverse a processed salary in the Salary sheet to change it.",
      "Troubleshooting: an employee is missing everywhere in payroll. Open Manage employees and set Applicable for payroll to Yes. Salaries already processed always stay in the Salary sheet, NEFT files and ledger.",
      "Troubleshooting: the dashboard says employees with a salary structure are left out. They were added before Applicable for payroll existed. Click Mark them Yes once.",
      "Troubleshooting: an upload row says the email is registered in another institution. An email can be used only once in the whole system, so use another email or transfer the person with Change institution.",
      "Troubleshooting: the account number is wrong after the upload. Excel changes numbers longer than 15 digits. Format the column as text before typing them.",
      "Troubleshooting: an employee is missing in Process salary but is applicable for payroll. Assign a salary structure or components with an effective date on or before the end of that month.",
      "Troubleshooting: Cannot process. The reason is under the status, for example salary already generated on another HR page, or deductions more than earnings. Process a month in one place only.",
      "Troubleshooting: a processed salary is wrong. In the Salary sheet, tick it and click Reverse, correct it, then process again. A paid salary, or one in an open NEFT file, cannot be reversed.",
      "Troubleshooting: CTC and in hand are the same. No employer contribution or deduction is added. Edit the structure and add them in their own part. Old structures have no employer contributions until you add them.",
      "Troubleshooting: employer PF or ESI is different from the structure. When PF or ESI is switched on in Tax and PF setup, the amount worked out there is used in its place.",
      "Troubleshooting: CTC is less in a month with unpaid days. Loss of pay is taken off, and contributions that are a percentage of Basic become less in the same proportion. Fixed ones, such as insurance, stay.",
      "Troubleshooting: some employees are left out of a bulk entry. The reason is shown with each name, for example already processed, not applicable for payroll, or deductions more than earnings.",
      "Troubleshooting: the bank refuses the file. Compare it with the sample file of your bank. In NEFT files > Bank layouts, copy the layout and change the columns.",
      "Recording a payment here never sends money. It only updates the ledger."
    ]
  },
  {
    title: "Payroll Processing, Payslip And Form 16",
    summary: "Pay the frozen salaries of a month, post them to the accounting ledgers and the employee ledger, see reports, and give payslips and Form 16. Menu: Dashboard > Payroll Dashboard 2, and Dashboard > Faculty dashboard 3 for employees.",
    links: [
      ["/payroll-dashboard-2?view=payrun", "Payroll processing"],
      ["/payroll-dashboard-2?view=payslip", "Payslip"],
      ["/payroll-dashboard-2?view=form16", "Form 16"],
      ["/faculty-dashboard-3?section=payslips", "My payslips and Form 16"]
    ],
    workflow: [
      "Before you start: process the salary, check the salary sheet and freeze it in Salary freeze and adjustment. In Map ledgers, choose a ledger for every salary item. Only frozen salaries come in Payroll processing.",
      "Payroll processing card: choose the month in the boxes at the top. Each box shows how many salaries are ready and how many are processed.",
      "Tick the employees and click Process selected, or click Process all. Enter the payment date, mode, the bank or cash ledger the salary is paid from, and the reference or UTR number. Turn on Each employee has an own reference number when the bank gave one number for each person.",
      "Read the entry at the end of the popup before you save. It shows the vouchers for Financial Accounting: the salary journal and the payment. If a ledger is missing, map it, or tick Process now and post to the accounts later.",
      "Click Process. The employee ledger gets the pay date, mode and reference, and the vouchers are added to Financial Accounting. No money is sent from here; this records a payment you have made.",
      "Bulk upload in Payroll processing: download the template, fill one row for each employee with date, mode, ledger code and reference, and upload it. Rows with the same details make one payment.",
      "Payments tab: click a payment to see its employees, vouchers, freezing date and processing date. A payment with Not in accounts has the button Post to accounts. Undo payment needs a reason; it opens the balance again and removes the vouchers.",
      "Report tab: choose what the dates mean (salary month, freezing, processing or payment), then a period such as This quarter or your own dates. Filter by status, month, quarter, role, department or mode. Click any box or bar to see its employees, then open the payment or download payslips. Excel and Print have the same rows.",
      "Payslip card: click a row to open the payslip, or tick employees and click Download selected. Choose an employee at the top to see every month of that person.",
      "Payslip design tab: choose colours, logo and its position, header, footer, font and text size. Tick the employee details to print, change their headings and drag them in order. The preview changes at once. Click Open sample PDF, then Save design.",
      "Form 16 card: choose the tax year and click an employee to see Part A (tax deducted and deposited in each quarter) and Part B (salary and tax working). Download one, or tick several. From tax year 2026-27 the certificate is called Form 130.",
      "Employees: open Dashboard > Faculty dashboard 3 > My payslips and Form 16. Each person sees only their own. A payslip comes there after the salary is processed in Payroll processing, or is fully paid."
    ],
    businessCases: [
      "Give employees the Part A downloaded from TRACES. The Part A made here is from your own challan and return records, so use it to check the TRACES copy.",
      "Troubleshooting: the month says The salary sheet is not frozen. Open Salary freeze and adjustment and freeze it, then come back.",
      "Troubleshooting: an employee cannot be ticked. The salary is in an open NEFT file. Mark that file as paid or cancel it in NEFT files.",
      "Troubleshooting: this reference number is already used. Check the number. If it is the same bank transaction, tick the box in the popup and process again.",
      "Troubleshooting: a payment shows Not in accounts. Open it to read the reason, for example an item without a ledger or a closed period. Correct it, then click Post to accounts.",
      "Troubleshooting: a salary was already paid in Salary sheet or by a NEFT file. Process it here too. It is not paid again; only the accounts entry is made, on its own pay date.",
      "Troubleshooting: a processed salary must be changed. Undo the payment first, then adjust the salary in Salary freeze and adjustment.",
      "Troubleshooting: a salary voucher cannot be edited in Financial Accounting. It belongs to Payroll processing. Use Undo payment there.",
      "Troubleshooting: an employee cannot see a payslip. The status in the Payslip card is Salary not paid. Process the salary first. If the menu is missing, allow Faculty dashboard 3 or My salary and tax in Menu access.",
      "Troubleshooting: the logo is not on the payslip. Add the logo of the institution, or choose Logo link in Payslip design and give the direct link of a PNG or JPG picture.",
      "Troubleshooting: Form 16 shows PAN missing or Provisional. Add the PAN and the TAN in Tax and PF setup, record the tax deposits and mark the returns as filed. A year that is not over is always provisional."
    ]
  },
  {
    title: "Income Tax, PF, ESI And Professional Tax On Salary",
    summary: "Employees choose the old or new tax regime and upload proofs. Payroll deducts TDS, PF, ESI and professional tax, keeps a ledger for each and prepares the filing documents. Menu: Dashboard > My salary and tax (employees) and Dashboard > Payroll Dashboard 2 (payroll office).",
    links: [
      ["/my-salary-tax", "My salary and tax"],
      ["/payroll-dashboard-2?view=taxsetup", "Tax and PF setup"],
      ["/payroll-dashboard-2?view=declarations", "Tax declarations"],
      ["/payroll-dashboard-2?view=statutory", "TDS, PF, ESI and PT ledgers"],
      ["/payroll-dashboard-2?view=filing", "Filing documents"],
      ["/payroll-dashboard-2?view=employeetax", "Employee tax"]
    ],
    workflow: [
      "Tax and PF setup: click Tax and PF settings, check the rates with your auditor or consultant, add the TAN, PF code and ESI code, choose which of TDS, PF and ESI to deduct, and save. Nothing is deducted by itself before this.",
      "In the same place, click each employee and add the PAN, UAN, ESI number and date of birth. For salary already paid in this tax year before you started here, fill in Paid earlier. You can also upload these details from Excel.",
      "Professional tax: open Tax and PF setup (or Salary structures) and click Professional tax. Choose the state. Its slabs, the month with another amount and the deposit day are filled in as a starting point. Check them with your consultant, change what is different and save. It works even when TDS, PF and ESI are off.",
      "Professional tax by slab: the amount is worked out from the earnings of the month, after loss of pay, and shows as an automatic deduction in every structure, in Assign to employees and in Process salary. Choose Use the amount I type for a state that takes it once in six months or a year.",
      "Professional tax for one month: in Process salary, tick employees, click Deduction and choose Professional tax, or use Bulk upload > Deductions. The typed amount is used in place of the slab for that month. For an employee who never pays it, open the employee in Tax and PF setup and choose Exempt.",
      "Professional tax deposit and return: TDS, PF, ESI and PT ledgers > Professional tax shows the amount and last date for each month. Record the deposit there. Filing documents > Professional tax working gives a slab summary and employee list in Excel.",
      "Employees open My salary and tax (Dashboard menu). They see their salary slips, compare the old and new tax regimes, enter deductions and rent, upload proofs and submit.",
      "Tax declarations: click an employee, open the proofs, change the approved amounts if needed, then Approve or Send back with a remark.",
      "Process salary: TDS, PF and ESI are worked out again for each employee and shown with the reason. A TDS amount typed as a variable item is used in place of the automatic one.",
      "TDS, PF, ESI and PT ledgers: after processing, each has its own ledger with the amount to deposit and the last date. After paying on the government portal, click Record deposit and enter the challan details.",
      "Employee tax: open the Employee tax card and choose the financial year. The list shows the earnings and tax deducted till date of every employee. Select an employee by name, email, department or PAN.",
      "The employee's page shows the tax deducted till date, the tax of the year, what is still to deduct, the tax of each month with its deposit, and the computation from salary to tax with the slabs. Click New regime or Old regime to compare; this does not change the employee's choice. Use the icons at the top for Excel and print or PDF.",
      "Filing documents: download the PF ECR file, the ESI Excel file and the quarterly TDS workbook, and print the yearly salary and TDS working for each employee. After filing, click Mark as filed and enter the acknowledgement number."
    ],
    businessCases: [
      "The PF ECR and ESI files cannot be downloaded while a UAN or ESI number is missing. The list at the top of the document says what to correct.",
      "The TDS workbook has the figures for the return software or your consultant. It is not the upload file of the tax department. The official yearly certificate (Form 130, earlier Form 16) is downloaded from TRACES.",
      "Troubleshooting: TDS, PF or ESI is not deducted. Save Tax and PF settings first. For PF, a person above the wage limit needs a UAN, or choose Always deduct in the employee's details.",
      "Troubleshooting: professional tax is not deducted. Turn it on in Tax and PF setup > Professional tax, and check that the earnings reach the first slab and the employee is not marked Exempt. Salaries already processed do not change; reverse and process them again.",
      "Troubleshooting: professional tax is wrong for a woman employee. Some states have other slabs for women. Add the gender in Manage employees. Without it the slab of men is used, and a note shows in Process salary.",
      "Troubleshooting: professional tax typed in the structure is not used. When slabs are on, the slab is used in its place. Choose Use the amount I type in the professional tax settings to use your own amount.",
      "Troubleshooting: Employee tax shows no tax deducted. Tax counts only when a salary is processed. Check that Deduct TDS is on in Tax and PF setup. Tax deducted before you started here goes in Paid earlier.",
      "Troubleshooting: the tax for the year changes from month to month. Months still to come are estimated on the present salary, so a raise, variable pay, unpaid days or newly approved deductions change it.",
      "Troubleshooting: TDS looks too high or too low. Check Paid earlier, the regime and the approved deductions. After the proof month in the settings, only approved amounts count.",
      "Troubleshooting: an employee cannot change the declaration. It is approved, closed in the settings, or past the last date. Send it back from Tax declarations to reopen an approved one.",
      "Troubleshooting: a salary cannot be reversed because its TDS, PF or ESI is deposited. Cancel the deposit record first, and remove the filed mark if there is one.",
      "Troubleshooting: an employee sees No access on My salary and tax. Allow /my-salary-tax for that role in Menu access. Each person sees only their own details."
    ]
  },
  {
    title: "User Management And Employee Master",
    summary: "Create, govern, enrich, approve, and print role-based employee and student profiles.",
    links: [
      ["/userdataupload", "User data upload"],
      ["/usercustomfields", "User custom fields"],
      ["/userprofilelayout", "Profile layout"],
      ["/userprofiledisplaylayout", "Profile display layout"],
      ["/userprofileedit", "Profile edit"],
      ["/userprofileapproval", "Profile edit approval"],
      ["/userprofileapprovalstudent", "User profile approval"],
      ["/userprofileapprovalreport", "Profile edit report"],
      ["/userprofileprint", "Profile print"],
      ["/userdocumentrequirements", "Document requirements"],
      ["/userdocumentupload", "Document upload"],
      ["/useracademicdetails", "Academic details"],
      ["/useremploymentdetails", "Employment details"],
      ["/userfullprofile", "Admin profile view"],
      ["/myfullprofile", "My profile"],
      ["/userconsentcontent", "Consent form setup"],
      ["/userconsent", "Give consent"],
      ["/userconsentwithdraw", "Withdraw consent"],
      ["/userconsentauditlog", "Consent audit log"]
    ],
    workflow: [
      "Configure custom fields and rolewise profile layout before data collection.",
      "Upload or create users with mandatory HR, contact, academic, employment, and document data.",
      "Employees update editable profile fields and upload documents.",
      "Approvers review pending profile fields/documents with comments before changes are finalized.",
      "HR prints rolewise profile records using the display layout and maintains audit/consent evidence."
    ],
    businessCases: [
      "Single source of truth for employee records, contracts, academic qualifications, employment history, and statutory IDs.",
      "Controlled self-service profile edits with field-level approval and audit trail.",
      "Compliance-ready consent tracking for data processing under institutional policy."
    ]
  },
  {
    title: "Organization Hierarchy",
    summary: "Maintain employee-manager relationships and generate department or institution org charts.",
    links: [
      ["/organizationhierarchy", "Organization hierarchy"],
      ["/departmentalorgchart", "Departmental org chart"],
      ["/institutionorgchart", "Institution Org Chart"],
      ["/employeereporting", "Employee reporting"]
    ],
    workflow: [
      "Select an employee and assign one or more managers from the searchable non-student user list.",
      "Capture department context for employee and manager relationships.",
      "Use dynamic filters or bulk upload to maintain the reporting matrix at scale.",
      "Generate graphical org charts with institution logo, name, and address for department, whole institution, or selected employee reporting lines."
    ],
    businessCases: [
      "Manager-based approval routing for expenses and future HR workflows.",
      "Department-wise governance visibility for leadership and auditors.",
      "Printable reporting hierarchy for administrative files."
    ]
  },
  {
    title: "HR Leave Dashboard New",
    summary: "New leave module: categories, days by designation, clubbing and weekend rules, approval hierarchy, carry forward, balances, approvals and documents. Menu: Dashboard > HR Leave dashboard new. The old leave pages are separate and are not changed.",
    links: [
      [
        "/hr-leave-dashboard-new",
        "HR Leave dashboard new"
      ],
      [
        "/hr-leave-dashboard-new?view=categories",
        "Leave categories"
      ],
      [
        "/hr-leave-dashboard-new?view=chains",
        "Approval hierarchy"
      ],
      [
        "/hr-leave-dashboard-new?view=carry",
        "Carry forward"
      ],
      [
        "/my-leave-attendance",
        "My leave and attendance"
      ]
    ],
    workflow: [
      "Leave settings: choose the month in which the leave year starts, before the first leave is saved. Also choose what happens when two categories are joined and there is no rule.",
      "Leave categories: click Add usual categories to start with casual, sick, earned and other leaves, then click a card to change it. Set the days a year, minimum and maximum days at a time, notice, half day, document and carry forward.",
      "Weekly off and holidays between leave days: in the category, switch on Count weekly off in between or Count holidays in between. Example: leave on Saturday and Monday is 2 days when off, and 3 days when on.",
      "Days by designation: choose the category and type the days and the maximum at a time for a designation. An empty row uses the days of the category. Designations come from the employee records.",
      "Approval hierarchy: add one for All employees, then special ones for a department, designation or employee. The closest one is used. Add up to six approvers and use the arrows to change the order.",
      "Clubbing rules: the grid shows which leaves can be joined. Click a box to allow or block it and save.",
      "Holiday list: add the days or upload the yearly list. The same list is used for attendance.",
      "Opening balance: open Leave balance, tick the employees and click Set or adjust balance, or click Upload opening balances.",
      "Applying: employees use My leave and attendance or Faculty dashboard 3. HR can click Add leave, and can approve it at the same time. The form shows the counted days and the balance before sending.",
      "Approving: approvers see Waiting for my approval in their own page. HR sees all of them in the dashboard. Open a leave to read the documents and steps, or tick many and click Approve or Reject.",
      "Carry forward: open it after the leave year ends. Check the unused, carried and lapsing days, tick the rows and click Carry forward. It can be run again if a leave changes later.",
      "Every box, bar and month in the dashboard opens its own leaves. Excel, Print and bulk upload with a sample template are on every list.",
      "Troubleshooting: an approver cannot see the leave. Allow the page My leave and attendance, or Faculty dashboard 3, for that role in Menu access. The leave also goes to the approvers one after the other.",
      "Troubleshooting: the balance is 0. Check the days of the category, the designation row, the joining date and For (women or men). With monthly credit only the months so far are added.",
      "Troubleshooting: a leave is refused because of clubbing. There is no working day between this leave and another one. Change the clubbing rule, or apply in one category.",
      "Troubleshooting: an employee is not in the list. The role must be a staff role and the user must be active in User management."
    ]
  },
  {
    title: "HR Attendance Dashboard New",
    summary: "New attendance module: shifts or minimum hours, biometric upload, manual entry, face and login attendance, late and early rules, vacation, comp off and salary deduction. Menu: Dashboard > HR Attendance dashboard new. The old attendance pages are separate and are not changed.",
    links: [
      [
        "/hr-attendance-dashboard-new",
        "HR Attendance dashboard new"
      ],
      [
        "/hr-attendance-dashboard-new?view=policies",
        "Attendance policies"
      ],
      [
        "/hr-attendance-dashboard-new?view=month",
        "Monthly attendance"
      ],
      [
        "/hr-attendance-dashboard-new?view=payroll",
        "Salary deduction"
      ],
      [
        "/payroll-dashboard-2",
        "Payroll Dashboard 2"
      ]
    ],
    workflow: [
      "Attendance policies: click Add policy and choose Shift timing, General minimum hours or No time check. Set the grace minutes, how many times late or early is allowed, and what is cut after that.",
      "In the same policy choose the weekly off, for example every Sunday and the second and fourth Saturday, and what happens on a vacation and a half vacation day.",
      "Salary deduction and comp off are also in the policy: how many days one absent day cuts, and how many hours on a day off earn a comp off.",
      "Assign the policy to All employees first, then another one to a department, designation or employee. The From date lets a new policy start later.",
      "Holiday list: upload holidays, restricted holidays, vacations and half vacations. A restricted holiday stays a working day until the employee takes leave.",
      "Biometric IDs: type the ID of the machine next to the employee or upload the list. It is saved in the employee record.",
      "Monthly attendance: click Upload month, download the template and fill one row for each employee with Day 1 to Day 31. Write 09:05-17:30, or P, A, HD or OD. Upload readings takes one row for each day instead.",
      "Enter attendance: choose employees and dates, then a mark or the in and out time. Days entered by hand are not changed by a later file. Clear these days removes them.",
      "Face check: save a picture of the employee with consent, and set the match needed. HR can click Mark now, or the employee can mark from My leave and attendance when the policy allows it. It needs the AWS configuration.",
      "Login attendance: switch on From login and logout in the policy. The first login is the in time, and logout or the last activity is the out time.",
      "Comp off and corrections: work on a day off and the times employees ask to correct wait here. Tick them and approve or reject. Approved comp off is added to the leave balance.",
      "How a day is decided: if the employee was not present, the day is checked with the holiday list, the weekly off and approved leave. If nothing matches, it is absent and cut as per the policy.",
      "Salary deduction: choose the month, check the days and the reasons, tick the employees and click Post to salary. The days go to Unpaid days of the draft salary in Payroll Dashboard 2 and to the employee ledger.",
      "Process the salary in Payroll Dashboard 2 after posting. The ledger entry from attendance is then replaced by the Loss of pay line of the salary. Take back works until the salary is processed.",
      "Troubleshooting: Cannot post is shown. Read the reason in the row: no salary for this month, the salary is already processed, or there is no attendance at all for the employee.",
      "Troubleshooting: everybody is absent on one day. No attendance was uploaded for it, or a holiday is missing. The yellow message in the dashboard lists such days.",
      "Troubleshooting: uploaded rows are refused. The biometric ID is not saved or is used twice, or the time is not like 09:05. Download the result to see the reason of each row.",
      "Troubleshooting: Changed is shown after posting. Attendance, leave or a holiday changed later. Tick the row and post again.",
      "Troubleshooting: Face check does not work. Check the AWS key and region in AWS configuration and the CompareFaces and DetectFaces permission. The camera works only on https or localhost."
    ]
  },
  {
    title: "My Leave And Attendance",
    summary: "For every employee: leave balance, apply for leave, approvals waiting for you, your attendance, corrections and holidays. Menu: Dashboard > My leave and attendance, or Dashboard > Faculty dashboard 3.",
    links: [
      [
        "/my-leave-attendance",
        "My leave and attendance"
      ],
      [
        "/faculty-dashboard-3?section=leave",
        "The same in Faculty dashboard 3"
      ]
    ],
    workflow: [
      "My leaves: each card is a category with the days left. Click a card to see only its leaves.",
      "Click Apply for leave. Choose the category and dates, half day if needed, type the reason and add the documents. Check the counted days, then send.",
      "Click a leave to see where it is waiting, add a document or cancel it.",
      "Waiting for my approval: for approvers. Open the leave, read the documents, then approve or reject with a comment. Tick many to decide together.",
      "Attendance calendar: choose the month and click a day to see the times. Click Ask to correct if a time is wrong, and give the reason.",
      "Mark by face: shown when your attendance policy allows it. Look into the camera, take the picture and click Mark attendance.",
      "Troubleshooting: the page says that leave and attendance are for employees. Your login has no staff role. Ask the admin.",
      "Troubleshooting: no leave category is shown. HR has not added categories yet, or none is for you."
    ]
  },
  {
    title: "Leave Management",
    summary: "Configure leave rules, apply/approve leave, track balances, and handle compensatory leave.",
    links: [
      ["/hrleavehierarchy", "Approval hierarchy"],
      ["/hrleavetypes", "Leave type master"],
      ["/hrleavecycle", "Leave cycle"],
      ["/hrleavebalance", "Leave balance"],
      ["/hrleavereset", "Leave reset"],
      ["/hrleaveapply", "Apply leave"],
      ["/hrleaveapprove", "Approve leave"],
      ["/hrleavedashboard", "Leave dashboard"],
      ["/hrleavehrdashboard", "HR leave dashboard"],
      ["/hrleavecomprule", "Compensatory leave rule"],
      ["/hrleaveweeklyoff", "Weekly off"],
      ["/hrleavecompbalance", "Compensatory leave balance"]
    ],
    workflow: [
      "Define approval hierarchy, leave types, leave cycle, carry-forward rules, EL/Non-EL behavior, and opening balances.",
      "Configure weekly off days and compensatory leave rules rolewise.",
      "When an employee applies for leave, the system checks balance, overlap, approved/pending applications, classes assigned, and document links.",
      "Applicants provide alternate plans for affected classes, visible to approvers.",
      "Approvers approve/reject with comments. Final approval deducts leave; rejection restores balance.",
      "Leave reset carries forward EL as per rule and resets Non-EL according to configured quota."
    ],
    businessCases: [
      "Transparent employee leave lifecycle with balance control.",
      "Academic continuity through alternate class plan capture.",
      "HR dashboard for cycle-wise applied, approved, rejected, monthwise leave, and carry-forward analysis."
    ]
  },
  {
    title: "Attendance Management",
    summary: "Record employee attendance, approve changes, and integrate absence with leave and salary deduction.",
    links: [
      ["/hremployeeattendance", "Employee attendance"],
      ["/hremployeeattendancematrix", "Attendance approval matrix"],
      ["/hremployeeattendanceapproval", "Attendance approval"]
    ],
    workflow: [
      "Create employee attendance by academic year, month, date, employee, attendance value, and status.",
      "Added or edited attendance goes through the configured approval matrix.",
      "Approval screen supports bulk approval and separates pending and approved records.",
      "For absences, the system checks approved leave or compensatory leave, weekly off, and holidays before salary impact.",
      "If no eligible leave/off-day exists, CL is deducted if available; otherwise one-day LOP deduction is posted to salary."
    ],
    businessCases: [
      "Prevents direct payroll impact from unapproved attendance changes.",
      "Connects attendance, leave, and salary into one auditable flow.",
      "Supports bulk upload and template-based operational processing."
    ]
  },
  {
    title: "HR Expense",
    summary: "Submit multi-item employee expense claims with AWS documents, validation, approval, and salary posting.",
    links: [
      ["/hrexpenseworkflow", "Expense approval workflow"],
      ["/hrexpenserules", "Expense validation rules"],
      ["/hrexpensesubmit", "Submit expense"],
      ["/hrexpenseapproval", "Expense approval"],
      ["/hrexpensestatus", "Expense status"],
      ["/hrexpensereport", "Expense report"]
    ],
    workflow: [
      "Configure approval levels. Levels may use explicit approvers or the manager from Organization hierarchy.",
      "Configure rolewise mandatory and optional validation rules for expense data and documents.",
      "Employee submits one expense claim containing multiple items such as travel, food, accommodation, office, medical, or other expenses.",
      "Bills and supporting documents are uploaded to AWS and linked with each item.",
      "Approvers select an employee submission, review all items, approve/reject all or selected items, adjust approved amount, and add remarks.",
      "After final approval, approved expense amount is posted into `hrsalary` as an earning entry and appears in salary register processing."
    ],
    businessCases: [
      "Structured reimbursement workflow with document trail.",
      "Policy-led validation before approval.",
      "Approved reimbursements become part of salary/payroll register without duplicate data entry."
    ]
  },
  {
    title: "Salary, Payroll And Employee Ledger",
    summary: "Generate salary, submit monthly salary sheets, approve payments, create vouchers, and maintain employee ledger.",
    links: [
      ["/dashmhrstructure", "Salary structure"],
      ["/ugcseventhpaystructure", "UGC seventh pay structure"],
      ["/dashmhrsalstructure", "Employee salary structure"],
      ["/dashmhrsalary", "Employee salary"],
      ["/salassign1", "Employee Salary generator 2"],
      ["/salarytransfer", "Populate salary"],
      ["/populatearrear", "Populate arrear"],
      ["/salarypivot1", "Monthwise salary sheet drill down"],
      ["/salarypaymentworkflow", "Salary payment workflow"],
      ["/salarysheetapproval", "Salary sheet approval"],
      ["/employeeledgernew", "Employee ledger new"],
      ["/myemployeeledger", "My ledger"],
      ["/employeesalaryregister", "Employee salary register"],
      ["/mysalaryregister", "My salary register"],
      ["/hrsalarycomponentreport", "Salary component report"],
      ["/hrsalaryslip", "Salary slip"],
      ["/mysalaryslip", "My salary slip"],
      ["/hrform16", "Form 16"],
      ["/hrcompanytaxdetails", "Company PAN TAN"],
      ["/hremployeepan", "Employee PAN"],
      ["/hrtdsdeposited", "TDS deposited"],
      ["/visitingfaculty", "Visiting faculty"],
      ["/visitingfacultyregister", "Visiting faculty register"],
      ["/visitingfacultypay", "Visiting faculty pay"],
      ["/hrresignation", "Resignation"],
      ["/hrresignationreport", "Resignation report"]
    ],
    workflow: [
      "Define salary structures, salary components, employee salary structures, statutory details, and employee PAN/TDS details.",
      "Populate salary monthwise from salary structures, attendance, LOP, arrears, and expense reimbursements.",
      "Use Salary Pivot 1 to view the month/year salary sheet and submit it for approval.",
      "Salary sheet approval follows the salary payment workflow.",
      "After sheet approval, create a payment voucher. The voucher can split the due amount across multiple payments with date, mode, reference, and description.",
      "Voucher approval follows its own approval workflow. Final approval posts payment entries to Employee Ledger New and marks monthly salary rows paid.",
      "Employee salary register and my salary register provide MUI grid reports, cards, charts, export, and print views."
    ],
    businessCases: [
      "End-to-end salary disbursement control from generation to voucher approval.",
      "Employee-wise ledger statement for payment audit and employee self-service.",
      "Statutory-ready salary slip, Form 16, PAN/TAN, and TDS deposit records."
    ]
  },
  {
    title: "Recruitment",
    summary: "Create jobs, custom forms, candidate applications, AI-assisted validation/shortlisting, interview panels, and schedules.",
    links: [
      ["/recruitment-management", "Recruitment module"],
      ["/recruitment-interview-panels", "Interview panels"],
      ["/recruitment-panel-members", "Panel members"],
      ["/recruitment-panel-jobs", "Panel job mapping"],
      ["/recruitment-interview-schedule", "Interview schedule"],
      ["/recruitment-apply", "Public recruitment apply"]
    ],
    workflow: [
      "Create job postings with employment type, form assignment, status, and public share link.",
      "Build dynamic recruitment forms with tabs, fields, photo/document upload, and validation criteria.",
      "Applicants submit public applications. Mandatory validation can block submission; optional validation records deficiencies.",
      "Recruitment users review candidates, change status, trigger mail communication, and shortlist using dynamic filters or AI instructions.",
      "Create interview panels, add members with qualifications/remuneration, map panels to jobs, and schedule candidate interviews.",
      "Interview scheduling can show panel member class schedules for the selected date to avoid conflicts."
    ],
    businessCases: [
      "Role-ready recruitment pipeline for faculty and staff hiring.",
      "Configurable application data capture without code changes.",
      "AI-assisted screening and validation while preserving human approval decisions."
    ]
  }
];

const quickStart = [
  "Set institution details, AWS, Email, AI/Ollama configuration from Settings.",
  "Create user data, custom fields, document requirements, consent content, and organization hierarchy.",
  "Configure leave, attendance, salary, and expense workflows before operational use.",
  "Use employee self-service pages for leave, profile update, document upload, expense submission, salary slips, and ledger statements.",
  "Use admin dashboards/reports to review approvals, payroll, expenses, org charts, leave status, attendance, and recruitment activity."
];

const businessMapping = [
  {
    title: "Employee Lifecycle",
    text: "User master, custom fields, academic/employment history, documents, consent, profile approval, resignation, and full profile print cover the employee record from joining to exit."
  },
  {
    title: "Workforce Availability",
    text: "Leave, attendance, weekly off, compensatory leave, class-impact checks, alternate plans, and dashboards help HR know who is available and how academic continuity is protected."
  },
  {
    title: "Payroll Governance",
    text: "Salary generation, LOP, earned leave, arrears, expense reimbursement, salary sheet approval, vouchers, employee ledger, salary slips, Form 16, and TDS pages create a controlled payroll cycle."
  },
  {
    title: "Talent Acquisition",
    text: "Recruitment forms, validation, AI shortlisting, status tracking, panels, interview schedules, candidate email, and conflict-aware scheduling support hiring governance."
  },
  {
    title: "Compliance And Audit",
    text: "Profile audit, consent audit, leave approval comments, attendance approval, expense validation, payroll vouchers, document links, and printable reports preserve institutional evidence."
  },
  {
    title: "Employee Self-Service",
    text: "Employees can edit profile, upload documents, apply leave, submit expenses, view salary slip, check ledger, and see leave balance without HR re-entering routine data."
  }
];

const notes = [{ title: "Start in this order", text: quickStart.join(" ") }, ...businessMapping];

export default function HrHelpPage() {
  return <HelpGuide guide="hr" title="HR help" subtitle="Employees, leave, attendance, salary, tax, expenses and recruitment, with the steps of each one." sections={modules} notes={notes} />;
}
