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
      ["/payroll-dashboard-2?view=ledger", "Employee ledger"]
    ],
    workflow: [
      "Manage employees: click Upload employees, choose the role and Applicable for payroll for new people, download the template, fill it and choose the file. Every row is checked before it is saved. Your own file with the same column headings also works.",
      "The email is the login. A new email adds an employee. An email already here updates that employee, and empty cells keep what is saved. Note the new passwords from Download result, because they are shown only once.",
      "Click an employee to see the details in groups (Job, Payroll, Bank, Personal, Family, Contact, Identity, Leaving), then click Edit. Only name, email, phone and department are required.",
      "Applicable for payroll: tick the employees and click Include in payroll or Leave out of payroll. Only employees with Yes come in Assign to employees, Process salary, Tax and PF setup and the other payroll lists.",
      "Salary structures: click New structure and add components as a fixed amount or a percentage of Basic. Only one Basic is allowed.",
      "Assign to employees: tick the employees, click Assign structure, choose the structure and the effective date. Type a Basic only for people whose Basic is different. Add their bank accounts in the last column.",
      "Process salary: choose the month and year. Click an employee to see the fixed salary and add variable salary or unpaid days. To add one item for many people, tick them and click Add variable item.",
      "Tick the employees and click Process salary. Every item is added to the employee ledger with its due date and balance.",
      "Salary sheet: check the totals, print salary slips, then tick employees and click Create NEFT file. Choose the account to pay from and the bank.",
      "NEFT files: download the bank file, or print one NEFT form for each employee and a bank letter. After the bank confirms, click Mark as paid and tick any returned payment.",
      "Employee ledger: see each item by date with group, amount, due date, pay date and balance. Add other amounts, such as an advance, with Add entry."
    ],
    businessCases: [
      "Bulk upload: structures, assignments, variable salary, bank accounts and ledger entries each have an Excel template with sample rows.",
      "Troubleshooting: an employee is missing everywhere in payroll. Open Manage employees and set Applicable for payroll to Yes. Salaries already processed always stay in the Salary sheet, NEFT files and ledger.",
      "Troubleshooting: the dashboard says employees with a salary structure are left out. They were added before Applicable for payroll existed. Click Mark them Yes once.",
      "Troubleshooting: an upload row says the email is registered in another institution. An email can be used only once in the whole system, so use another email or transfer the person with Change institution.",
      "Troubleshooting: the account number is wrong after the upload. Excel changes numbers longer than 15 digits. Format the column as text before typing them.",
      "Troubleshooting: an employee is missing in Process salary but is applicable for payroll. Assign a salary structure with an effective date on or before the end of that month.",
      "Troubleshooting: Cannot process. The reason is under the status, for example salary already generated on another HR page, or deductions more than earnings. Process a month in one place only.",
      "Troubleshooting: a processed salary is wrong. In the Salary sheet, tick it and click Reverse, correct it, then process again. A paid salary, or one in an open NEFT file, cannot be reversed.",
      "Troubleshooting: the bank refuses the file. Compare it with the sample file of your bank. In NEFT files > Bank layouts, copy the layout and change the columns.",
      "Recording a payment here never sends money. It only updates the ledger."
    ]
  },
  {
    title: "Income Tax, PF And ESI On Salary",
    summary: "Employees choose the old or new tax regime and upload proofs. Payroll deducts TDS, PF and ESI, keeps a ledger for each and prepares the filing documents. Menu: Dashboard > My salary and tax (employees) and Dashboard > Payroll Dashboard 2 (payroll office).",
    links: [
      ["/my-salary-tax", "My salary and tax"],
      ["/payroll-dashboard-2?view=taxsetup", "Tax and PF setup"],
      ["/payroll-dashboard-2?view=declarations", "Tax declarations"],
      ["/payroll-dashboard-2?view=statutory", "TDS, PF and ESI ledgers"],
      ["/payroll-dashboard-2?view=filing", "Filing documents"]
    ],
    workflow: [
      "Tax and PF setup: click Tax and PF settings, check the rates with your auditor or consultant, add the TAN, PF code and ESI code, choose which of TDS, PF and ESI to deduct, and save. Nothing is deducted by itself before this.",
      "In the same place, click each employee and add the PAN, UAN, ESI number and date of birth. For salary already paid in this tax year before you started here, fill in Paid earlier. You can also upload these details from Excel.",
      "Employees open My salary and tax (Dashboard menu). They see their salary slips, compare the old and new tax regimes, enter deductions and rent, upload proofs and submit.",
      "Tax declarations: click an employee, open the proofs, change the approved amounts if needed, then Approve or Send back with a remark.",
      "Process salary: TDS, PF and ESI are worked out again for each employee and shown with the reason. A TDS amount typed as a variable item is used in place of the automatic one.",
      "TDS, PF and ESI ledgers: after processing, each has its own ledger with the amount to deposit and the last date. After paying on the government portal, click Record deposit and enter the challan details.",
      "Filing documents: download the PF ECR file, the ESI Excel file and the quarterly TDS workbook, and print the yearly salary and TDS working for each employee. After filing, click Mark as filed and enter the acknowledgement number."
    ],
    businessCases: [
      "The PF ECR and ESI files cannot be downloaded while a UAN or ESI number is missing. The list at the top of the document says what to correct.",
      "The TDS workbook has the figures for the return software or your consultant. It is not the upload file of the tax department. The official yearly certificate (Form 130, earlier Form 16) is downloaded from TRACES.",
      "Troubleshooting: TDS, PF or ESI is not deducted. Save Tax and PF settings first. For PF, a person above the wage limit needs a UAN, or choose Always deduct in the employee's details.",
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
