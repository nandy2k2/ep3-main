// Format: see ../guideFlows.js
const text = `
@@ menu
> Decide who needs the page > ?Is it for students? | Yes: Use Student menu management > Open Menu access control > Choose pages and roles > Submit > Test with a login of that role
## Menu Access Control
> Open Menu access control > Select the pages > Select the roles > Submit > ?Does the user see it? | No: Log out and in, then check the role > Access is ready
+ Access rows
Page | Role | Access
/fees-dashboard-admin | Accounts | Allow
/exam-conduct-dashboard | Exam Office | Allow
! 2 pages x 1 role each = 2 rows. Two pages with three roles would make 6 rows.
## Role And Program Specific Menus
> Open Programwise access > Give programs to the user > Open Student menu management > Choose year and program > Tick the pages > ?Another name needed? | Yes: Write a custom group name > Save and test
+ Student menu
Field | Example
Academic year | 2026-27
Program | BCA
Group shown to students | My Exams
Pages | Programwise form 2c, Hall ticket

@@ profile
> [Admin] Create the fields > Arrange them for each role > [User] Give consent and edit > Upload documents > [Approver] Review > ?Correct? | No: Reject with a comment > Profile is updated > Print the profile
## Custom Fields
> Add a custom field > Choose type and required > Open Profile layout > Put the field in a tab > ?Shown in the form? | No: Check the role in the layout > Ready for users
+ Custom field
Field | Example
Label | Blood group
Type | Dropdown
Required | Yes
User can edit | Yes
## Profile Edit
> [User] Give consent > Change the details > Upload the documents > Submit > [Approver] Compare old and new > ?Approve? | No: Reject; the old value stays > New value is saved
+ Change waiting for approval
Field | Old value | New value
Mobile | 9000000001 | 9000000002
City | Pune | Nagpur
## Profile Display
> Set the display layout for the role > Open profile print > Choose the person > ?Include pending changes? | No: Choose approved data only > Print or save as PDF

@@ userManagement
> Add the role > Allow its pages > Add users or upload Excel > Give programs to the user > ?Can the user work? | No: Check role, access and status > Done
## User And Student Master Data
> Choose user or student upload > Download the template > Fill in the rows > Upload the file > ?Any row refused? | Yes: Correct that row and upload again > Give the logins
+ Student rows
Name | Reg no | Program code | Semester | Email
Asha Rao | BCA001 | BCA | 1 | asha.rao@example.com
Ravi Kumar | BCA002 | BCA | 1 | ravi.kumar@example.com
## Organization, Access
> Choose the employee > Assign the manager > Give program access > Open the org chart > ?Is someone missing? | Yes: Check the manager entry > Print the chart
+ Reporting line
Employee | Manager | Department
Arun Das | Dr. Meera Shah | Science
Dr. Meera Shah | Principal | Science
## Admissions Linked
> Search the applicant > ?Seat, category and fee fine? | No: Complete the missing part > Confirm the admission > Reg no and password are made > Welcome email is sent
## User Management Dashboard
%% Roles and page access :: 1-5
> Open the dashboard > ?New role? | Yes: Click Add role > Click the role card > Open a group > Open Access control > Tick the pages > Save
%% Access through Excel :: 6-8
> Click Export or Bulk upload access > Download the template > Write Allow or Deny > Choose the file > ?Are the changes right? | No: Correct the file > Upload
+ Access file
Page | Accounts | Exam Office
/fees-dashboard-admin | Allow | Deny
/exam-conduct-dashboard | Deny | Allow
! Leave a cell blank to keep the access as it is.
%% Add and change users :: 9-15
> Open Users of the role > Click Add user > Fill in the details > Generate a password > ?Is the email already used? | Yes: Use another email > Save > Open the profile to edit later
+ New user
Field | Example
Name | Kavita Nair
Email | kavita.nair@example.com
Department | Accounts
Institution | Your institution
Password | Click Generate and copy it
%% Upload students from Excel :: 16-17
> Open Users of the Student role > Click Upload students > Download the template > Choose the program, semester and section from the dropdowns > Fill in one row for each student > Choose the file > ?Is a quota missing? | Yes: Add the quota and choose the file again > Upload
+ Student rows
Name | Enrollment No | Program | Program Code | Semester | Section | Quota
Asha Rao | 2026BBA001 | Bachelor of Business Administration | BBA (automatic) | 1 | A | Management
Imran Shaikh | 2026BBA002 | Bachelor of Business Administration | BBA (automatic) | 1 | B | Merit
## Employee Entry New
> Choose the role and department > Tick the institutions > Enter the details > Enter or generate a password > ?Is a username already used? | Yes: Type another username > Submit > Give the logins to the employee
+ One employee in two institutions
Field | Example
Role | Faculty
Department | Physics
Institutions | Main Campus, City Campus
Name | Asha Rao
Email | asha.rao@example.com
Mobile | 9876543210
! Main Campus login: asha.rao@example.com. City Campus login: asha.rao+102@example.com.
## Manage Users
> Select the role > Find the user > ?What to change? | Password: Tick Edit password and type it | Login: Set Active to Yes or No > Save > Give the new password
+ Upload file
Email | New password | Active
asha.rao@example.com | New-pass-1 | Yes
imran@example.com | | No
! A blank cell keeps the present value.
## Role List
> Click Add role > Enter the role > ?Is it already in the list? | Yes: Use the existing role > Save > Allow its pages > Give the role to users
+ Roles
Role | Description
Librarian | Issues and returns books
Hostel warden | Manages hostel rooms
## Password
> Enter the current password > Enter the new password > ?Are all points green? | No: Follow the points on the right > Enter it again > Click Change password > Use it at the next login
## Admission Category Change
> Select the year, program and semester > Select the student > Check the old fee and paid amount > Select the new quota > ?Is the new fee right? | No: Correct the fee configuration > Save > Check the report
+ Example student
Item | Management | Merit
Tuition fee | 40000 | 25000
Library fee | 3000 | 3000
Total | 43000 | 28000
! Changing from Management to Merit shows a new fee 15000 less. The ledger is not changed.
## DB Backup New
> Click Download backup > Keep the page open > ?Did it finish? | No: Check the internet and try again > Open the ZIP and check four files > Keep it in a safe place

@@ academic
> Add trust and campus > Add programs > Add regulations and semesters > Map subjects and courses > ?Do credits match the program? | No: Correct the course credits > Add syllabus, CO and assessment > Open admissions
## Trust, Campus
> Open the page > Click Add > Fill the fields marked * > ?Many records? | Yes: Use Bulk upload > Save
+ Campus
Field | Example
Campus name | City campus
Address | 12 College Road
City and PIN | Pune, 411001
## Program Admission Year
> Set many programs > Choose year and dates > Tick the programs > Save > ?Stop admission for one? | Yes: Click Close admission on its card > Add admission types
+ Admission year
Field | Example
Academic year | 2026-27
Dates | 01 May to 31 Jul 2026
Type | Lateral, joins in semester 3
## BoS Members
> Add BoS member > Member is a draft > Send for approval > [Approver] Check the board > ?Approve? | No: Reject with a reason > Members are approved
+ BoS member
Field | Example
Board | Computer Science
Member and role | Dr. Meera Shah, Chairperson
From and to | 01 Jul 2026 to 30 Jun 2028
## NAD, External
> Choose the page > Click Add > Fill the details > ?Marking departments? | Yes: Choose Teaching or Non-teaching and tick them > Save
+ Calendar event type
Field | Example
Name | Examination
Counts as a holiday | No
## University Setup Reports
> Open the report > Choose the filters > Click a bar for one item > ?Is something missing? | Yes: Add it on its setup page > Excel or print
## Program Master New
> Click Add program > Enter code and name > Enter credits and duration > ?Many programs? | Yes: Use Bulk upload > Save
+ Program
Field | Example
Program code | BCA
Program name | Bachelor of Computer Applications
Total credits | 120
Duration | 3 years, 6 semesters
## Colour Scheme
> Open Colour scheme > ?Same colours everywhere? | No: Click one card and change it > Choose a ready scheme > Check the pictures > Click Use everywhere > Users refresh the page
## Section Master
> Open Section master > ?Do students already have sections? | Yes: Click Add from students > Click Add sections > Choose the program > Choose the semesters > Type the sections > Save sections > ?Is a section closed? | Yes: Set Active to No > The section appears when a student is added
+ Sections
Program | Semester | Section | Active
BCA | 1 | A | Yes
BCA | 1 | B | Yes
BCA | 2 | A | Yes
BCA | 2 | B | No
! With this data, a new student of BCA semester 2 can be placed only in section A.
## Category Master
> Open Category master > ?Do students already have categories? | Yes: Click Add from students and untick wrong spellings > Click Add categories > Type the names > Keep Active as Yes > Save categories > ?Is a category closed? | Yes: Set Active to No > The category appears when a student is added
+ Categories
Category | Description | Active
General | Open category | Yes
OBC | Other backward class | Yes
EWS | Economically weaker section | No
! With this data, a new student can be given General or OBC, but not EWS.
## Practical Batch
> Choose the academic year > Click Add batches > Choose program and semester > Type the batches > ?Many programs? | Yes: Use Bulk upload > Save batches
+ Batches
Program | Semester | Batches
BCA | 1 | B1, B2, B3
## Program, Regulation
> Add the program > Add the regulation > Map the subjects > Map courses to semesters > ?Credits add up? | No: Correct the course credits > Add specializations
+ Course in the regulation course map
Field | Example
Regulation | R2026
Program and semester | BCA, 1
Course and code | Programming in C, BCA101
Credit and type | 4, Theory
## Assessment, Syllabus
> Add modules and topics > Add course outcomes > Add assessment components > Set grade rules > ?Does weightage add to 1? | No: Correct the components > Ready for marks
+ Assessment components
Component | Marks | Weightage
Internal | 50 | 0.4
External | 100 | 0.6
+ Grade rule
From | To | Grade
90 | 100 | O
80 | 89.99 | A+
## Admission And Institutional
> Add admission configuration > Add address and board lists > Add the academic calendar > Set seats and rules > ?Are seats set? | No: Add them before admitting > Start admissions

@@ admission
> Design the form > Add documents and rules > Share link and QR code > [Applicant] Fill and submit > ?Do the rules pass? | No: Correct what is shown > Pay the application fee > [Office] Verify > Admit as a student
## Admission Form Design
> Create the form > Add pages and fields > Add address and marks blocks > Set the documents > ?Checked in Preview? | No: Open Preview and correct it > Share the link
+ Fields of a short form
Page | Field | Type | Required
About you | Father name | Text | Yes
Education | Class 12 marks (%) | Number | Yes
Education | Stream | Dropdown | Yes
## Smart Admission Form
%% How the applicant fills the form :: 1-6
> [Applicant] Open the link > Choose year and program > Enter email, mobile, password > ?Already registered? | Yes: Log in and open the draft > Fill About you > Fill each step > Next checks the step
+ Account step
Field | Example
Program | BCA
Name | Asha Rao
Email | asha.rao@example.com
Mobile | 9000000001
Date of birth | 14 Mar 2008
! On 01 Jun 2026 this applicant is 18, so the 16-year rule is met.
%% Documents, submit and pay :: 7-11
> [Applicant] Upload the documents > Open Review and submit > ?Any step needs attention? | Yes: Click Edit and correct it > Submit > Pay the fee > Print the acknowledgement
+ Documents
Document | Type | Required
Photo | JPG or PNG | Yes
Class 12 marksheet | PDF | Yes
Caste certificate | PDF | No
## Applications, Profiles
> Open Application Management > Filter the applications > Open a profile > ?Is it complete? | No: Email the applicant > Change the status > Print the profile
## Admission-To-Student
> Search the applicant > Choose year, program, semester > Generate the reg no > ?Send login by email? | Yes: Tick the welcome email > Admit > Status is Admitted
+ Student made from an application
Field | Example
Applicant | Asha Rao
Reg no | BCA20260001
Program and semester | BCA, 1
Section | A
## Admission Fees
> Set the application fee > Set the provisional fee > [Applicant] Pay online > ?Payment successful? | No: Try again or see Admission Payments > Print the receipt
+ Fees of a program
Fee | Program | Amount | Active
Application fee | BCA | 500 | Yes
Provisional admission fee | BCA | 5,000 | Yes
## Reports, Letters
> Choose the report or letter > Choose the applicant or dates > ?Is it a cancellation? | Yes: Enter the refund for each item > Generate > Print

@@ recruitment
> Create the form > Create the job > Share the link > [Candidate] Apply > Shortlist by AI or by hand > Interview and score > ?Selected? | No: Reject and inform > Release the offer > Make employee
## Recruitment Dashboard: Forms And Jobs
> New form > Drag in questions and documents > Add validation rules > New job > ?UGC teaching post? | Yes: Turn on Follow UGC norms > Open for applications > Share link or QR code
+ Job
Field | Example
Title | Assistant Professor, Computer Science
Department | Computer Science
Posts | 2
Form | Teaching post (UGC)
Rule | Minimum age 21 blocks the application
## Recruitment Dashboard: AI Agent
> Add an AI key > Write the conditions in the job > Run the agent > Open Candidates > ?Do you agree with AI? | No: Shortlist or reject by hand > Drag to the next stage
+ AI agent of a job
Field | Example
Condition | Master degree in Computer Science and 2 years of teaching
Minimum score | 70
Runs | Every day at 09:00
## Recruitment Dashboard: Interviews
> Make the panel > Choose stage, date and candidates > Emails are sent > [Panel member] Enter scores > ?All scores in? | No: Remind the member > Click Finish > See the ranks
+ Score of one candidate
Panel member | Score out of 100
Dr. Meera Shah | 80
Dr. Arun Das | 74
Average | 77
## Recruitment Dashboard: Offer
> Select as final > Choose template and dates > Preview > Release and email > [Candidate] Reply > ?Accepted? | No: Choose the next candidate > Make employee > Send the joining date
+ Offer
Field | Example
Template | Teaching post
Joining date | 01 Feb 2027
Reply by | 20 Jan 2027
Salary structure | Assistant Professor
## Job Posting
> Create the form > Create the job post > Attach the form > Publish > Share the link > ?Rules passed? | No: Applicant corrects the form > Application is submitted
## Candidate Review
> Open the candidate list > Check profile and documents > Filter or use AI > ?Suitable? | No: Change status to Rejected > Change status to Confirmed > Send the email
## Interview Panels
> Create the panel > Add members > Map it to the job > Choose candidates and date > ?Does a member have a class? | Yes: Choose another time > Schedule
## Offer Letters
> Choose a template > Select job and candidate > Preview and print > Add candidate to users > Complete the checklist > ?All steps done? | No: See the onboarding report > Joining is complete

@@ transcript
> Create the meeting > Record the audio > Turn it into text > ?Another language? | Yes: Translate to English > Make summary and actions > Print the minutes
## Audio Recording
> Open the recorder > Allow the microphone > Record > Upload > Make the transcript > ?Is the text correct? | No: Edit it > Save or email
## Meeting Calendar
> Double-click a date > Enter host, topic and people > Hold and record the meeting > Save transcript and actions > ?Minutes complete? | No: Edit the action items > Print the minutes
+ Meeting
Field | Example
Topic | Academic council review
Date | 12 Jan 2027, 11:00
Action item | Submit the revised syllabus
Owner and date | Dr. Meera Shah, 25 Jan 2027

@@ placement
> Create the stages > Add company leads > Plan the visit > Record the work done > ?Follow up again? | Yes: Enter the next date > Update the status
## Placement Leads
> Add lead stages > Add leads or upload Excel > Filter the list > ?Talks finished? | No: Update the status > Mark as completed
+ Placement lead
Field | Example
Company | Blue Lake Software
Contact | Nitin Joshi
Email | nitin@example.com
Status | First call done
## Visit Planning
> Select the leads > Enter visit date and purpose > See the calendar > Visit the company > Enter work done > ?Another visit? | Yes: Enter the follow-up date > Plan is complete
+ Visit
Field | Example
Planned date | 18 Jan 2027
Description | Discuss campus drive
Work done | Agreed for 12 February
Next follow-up | 01 Feb 2027

@@ aiHelpdesk
> Add the answers > Upload common questions > Share the chatbot page > [Visitor] Ask a question > ?Interested in admission? | No: Bot answers the question > Bot asks for details > Lead goes to a counselor
## Knowledgebase Setup
> Add title, type and level > Write the answer > ?Many questions? | Yes: Use Bulk upload > Ask the bot to test it > Review it before each season
+ Knowledgebase entry
Field | Example
Title | Hostel fee
Type | Hostel
Level | UG
Help text | Hostel fee is 60,000 a year, including meals.
## Conversational Lead
> [Visitor] Ask a question > Bot finds the answer > ?Admission interest? | No: Bot continues the chat > Bot asks name, mobile and program > Lead is added in CRM
+ Example chat
Who | Message
Visitor | Do you have BCA?
Bot | Yes, BCA is a 3-year program. May I have your name and mobile number?
Visitor | Asha Rao, 9000000001

@@ onboarding
> Fill the lists first > Add employees > Add students > Add courses with assessment > ?Every course has a teacher? | No: Open Courses without a teacher > Give subjects to teachers
## 1. Start
> Check departments and designations > Check programs and semesters > Check the course map > ?Is a list empty? | Yes: Fill that master first > Start adding
## 2. Employee
> Click Add employee > Choose institution, role, department > Enter name, email, mobile > Generate a password > ?Is the email registered? | Yes: A popup opens and nothing is saved > Save employee
+ Employee
Field | Example
Role | Faculty
Department | Computer Science
Name | Dr. Meera Shah
Designation | Assistant Professor
Email | meera.shah@example.com
Mobile | 9000000010
## 3. Student
> Download the template > Fill Name and Regno > Choose the file > Choose year, program, semester > ?Regno already there? | Yes: Choose skip or update > Upload > Download the logins
+ Student sheet
Name | Regno | Gender | Mobile
Asha Rao | BCA001 | Female | 9000000001
Ravi Kumar | BCA002 | Male | 9000000002
## 4. Combined
> Click Add course > Choose regulation, program, semester > Enter course and code > Add the components > ?Is a field red? | Yes: Read the message and correct it > Save all
+ Course BCA101 with two components
Component | Marks | Pass marks | Weightage
Internal | 50 | 20 | 0.4
External | 100 | 40 | 0.6
## 5. Teacher
> Click Give subjects > Choose program and courses > Choose the teacher > Enter hours a week > ?Above the allowed hours? | Yes: Check, then click Save anyway > Subjects are given
+ Subject of a teacher
Field | Example
Course | BCA101 Programming in C
Type | Theory (fills in by itself)
Teacher | Dr. Meera Shah
Hours per week | 4
## 6. Exam duty
> Click Add charge > Choose UG, PG or PhD > Enter particular and base > Enter charge and minimum > ?Already added? | Yes: Edit the existing charge > Save charge
+ Exam duty charges
Program level | Particular | Base | Charge | Minimum
UG | Paper setting | Per paper | 800 | 800
PG | Paper checking | Per answer book | 25 | 250
! Two cards appear, one under UG and one under PG.
## 7. Practical
> Click Add batches > Choose the program > Choose the Year/Semester > Enter the batch names > ?Name already used? | Yes: Use another name > Save
+ Batches
Program | Program code | Year/Semester | Batch name
Bachelor of Ayurveda | BAMS | 1 | Batch A
Bachelor of Ayurveda | BAMS | 1 | Batch B
## 8. Fees Assign
> Choose year, program, semester > Choose the fee item > Check amount and due date > Tick the students > ?Is the total right? | No: Correct the amounts > Add to ledger > Check the report
+ Fees of semester 1
Student | Fee item | Amount | Due date
Asha Rao | Tuition fee | 25,000 | 31-01-2027
Ravi Kumar | Tuition fee | 20,000 | 31-01-2027
! The total is 45,000, and each ledger gets one fee with the category 1.
## 9. Student GR
> Choose year, program, semester > Tick the students > Enter GR no and dates > ?Is a cell red? | Yes: Read the message and correct it > Submit > Print the register
+ GR numbers
GR no | Add date | Joining date | ID no | Name
GR-1001 | 01-08-2026 | 16-08-2026 | BCA001 | Asha Rao
GR-1002 | 01-08-2026 | 17-08-2026 | BCA002 | Ravi Kumar
## 10. Student Leave
> Click New request > Choose the class > Choose the students > Enter from and to dates > Enter reason and teacher > ?Dates overlap? | Yes: Change the dates > Save request
+ Leave request
Field | Example
Students | Asha Rao, Ravi Kumar
From date | 11-01-2027
To date | 13-01-2027
Reason | Inter-college sports meet
Teacher | Dr. Meera Shah
! No of days shows 3, and the request gets a number such as LR-2026-0001.
## 11. Student remark
> Click Add remark > Choose the class and student > Enter date and remark > Save remark > Open the report > Choose the dates > ?Only one student? | Yes: Choose the student > Print or download
+ Remark
Field | Example
Student | Asha Rao
Remark date | 15-12-2026
Remark | Very good in practicals
## 12. Material
> Choose year, program, semester > Choose sections and course > Choose the chapter > Choose type and files > ?Is a file red? | Yes: Remove it or choose another > Upload > Find it on Material download
+ Material
Field | Example
Sections | A, B
Course | Kriya Sharir (AYUG101)
Chapter | Dosha
Material type | Study material
File | dosha-notes.pdf
## 13. Timeslot
> Click Add time slot > Choose program and semester > Enter start and end time > ?Already added? | Yes: Change the time > Save time slot > Use it on Admin attendance
+ Time slots
Program code | Semester | Start time | End time
BAMS | 1 | 09:00 AM | 10:00 AM
BAMS | 1 | 10:00 AM | 12:00 PM
## 14. Admin attendance
> Choose the class and section > Choose type and date > ?Practical? | Yes: Choose the batch > Choose course and chapter > Choose faculty and time slot > Untick absent students > Save attendance
+ Attendance
Field | Example
Class | 2026-27, BAMS, semester 1, section A
Type | Theory
Course | Kriya Sharir (AYUG101)
Chapter | Dosha
Faculty | Dr. Meera Shah
Time slot | 09:00 AM to 10:00 AM
Work | Introduction to Vata dosha
Absent | 2 of 60 students
! The class is saved with 58 present and 2 absent, which is 96.7%.
## 15. Admin attendance report
> Choose the dates > Choose the filters > See the charts > Click a bar to go deeper > ?One student? | Yes: Open Students and click the name > Download Excel or print
+ Report
Section | Classes | Present | Absent | Attendance %
A | 20 | 1080 | 120 | 90%
B | 18 | 756 | 324 | 70%
! With the limit at 75%, section B is shown in amber.

@@ hr
> Add the employee > Set manager and leave > Mark attendance and leave > ?Absent without leave? | Yes: Leave or pay is deducted > Process salary > Pay by bank file > Deposit TDS, PF and ESI
## Payroll Dashboard 2
> Make a salary structure > Assign it to employees > Choose the month > Add variable salary > Process salary > ?Is the sheet correct? | No: Correct the item and process again > Create NEFT file > Mark as paid
+ Salary structure on Basic 30,000
Component | Rule | Amount
Basic | Fixed | 30,000
HRA | 40% of Basic | 12,000
Conveyance | Fixed | 2,000
Total | | 44,000
! With an extra 3,000 for exam duty as a variable item, that month's gross is 47,000.
## Income Tax
> [Admin] Set the rates and codes > [Employee] Choose the tax regime > Upload the proofs > [Admin] Check the proofs > ?Correct? | No: Send back with a remark > Process salary with TDS > Record the deposit > Mark as filed
+ Declaration
Field | Example
Regime | Old
Provident fund (80C) | 43,200
Rent paid in the year | 1,20,000
Proofs | 2 PDF files
## User Management
> Create fields and layout > Add the employees > [Employee] Complete the profile > [Approver] Review > ?Approved? | No: Employee corrects it > Print the profile
## Organization Hierarchy
> Choose the employee > Choose the manager > Save > ?Many employees? | Yes: Use Bulk upload > Open the org chart
+ Reporting line
Employee | Manager
Arun Das | Dr. Meera Shah
Dr. Meera Shah | Principal
## Leave Management
> [Admin] Set leave types and approvers > [Employee] Apply for leave > ?Balance enough and no overlap? | No: Change the dates or type > Write the class plan > [Manager] Decide > Leave is deducted
+ Leave request
Field | Example
Leave type | Casual leave
Dates | 12 and 13 Jan 2027
Balance before | 8
Balance after approval | 6
Classes | Taken by Arun Das
## Attendance Management
> Enter the attendance > Send for approval > ?Absent? | No: Nothing is deducted > System checks leave and holidays > ?Leave balance left? | No: One day pay is cut > Leave is deducted
## HR Expense
> [Employee] Add each expense > Upload the bills > Submit > [Approver] Check each item > ?Approve in full? | No: Lower the amount and add remarks > Amount is added to salary
+ Expense claim
Item | Claimed | Approved
Train ticket | 1,200 | 1,200
Food | 900 | 600
Total | 2,100 | 1,800
! 1,800 is added to the salary of the month.
## Salary, Payroll
> Set structures and PAN > Populate the month > Submit the salary sheet > ?Approved? | No: Correct and submit again > Create the payment voucher > [Approver] Approve the voucher > Salary is marked paid
## Recruitment
> Create the job > Applicants apply > Shortlist > Schedule interviews > ?Panel member free? | No: Choose another time > Select the candidate
`;
export default text;
