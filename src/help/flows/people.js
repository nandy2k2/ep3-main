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
## Student Data Change
> Choose ledger and attendance > Download the template > Fill email and the new values > Choose the file > ?Are all rows right? | No: Correct the Excel and choose it again > Confirm the new reg no and program > Change students > See before and after of every record
+ Two students in the Excel
Email | Reg no | Program code | City
asha@example.com | BSC26001 | BSC |
ravi@example.com | | | Pune
! Asha gets the new reg no and program, also in the chosen ledger and attendance. Only the city of Ravi changes.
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
%% Sort the menu of a role :: 18-20
> Open the role > Click Menu order > Drag the menu groups > Click a group > Drag its pages > ?Is the order right? | No: Click Undo changes > Save order > Users of the role see the new order
+ Example order for Accounts
Position | Before | After
1 | Academics | Fees
2 | Fees | Reports
3 | Reports | Academics
! Sorting never gives or removes a page. Use Access control for that.
%% Masters: lists used when adding users :: 21-26
> Open the Masters card > Add institutions and faculties > Add departments and designations > Add programs and semesters > Add sections, categories and quotas > ?Many entries? | Yes: Use Bulk upload with the template > ?Is a yellow box shown? | Yes: Check and add names from present users > Add users with the dropdowns
+ Sections of one program
Program | Semester | Sections typed | Entries made
BCA | 1 | A, B | 2
BCA | 3 | A, B | 2
MBA | 1 | A | 1
+ Which list needs which
List | Needs first
Department | Institution, Faculty
Program | Institution, Faculty, Department (if given)
Section | Program, Semester
! An entry that users have cannot be deleted. Make it Not active instead.
## Employee Entry New
> Choose the role and department > Tick the institutions > Enter the details > Enter or generate a password > ?Is a username already used? | Yes: Type another username > Submit > Give the username and login page link to the employee
+ One employee in two institutions
Field | Example
Role | Faculty
Department | Physics
Institutions | Main Campus, City Campus
Name | Asha Rao
Email | asha.rao@example.com
Mobile | 9876543210
! Main Campus login: asha.rao@example.com. City Campus login: asha.rao47@example.com. On the linked login page Asha uses only asha.rao@example.com and selects the institution.
## Linked Username Mapping
> Add linked institutions > Add the employee in Employee entry new > ?Did the person have logins before? | Yes: Click Add link and enter both logins > Copy the login page link > Log in with your own username > Select the institution > Its regular login opens
+ Example link
Field | This institution | Target
Institution | Main Campus | City Campus
Colid | 101 | 102
Username | asha.rao@example.com | asha.rao47@example.com
Role | Faculty | Faculty
! Asha enters asha.rao@example.com, selects City Campus and works there as asha.rao47@example.com.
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
## Role Allocation
> Open Role allocation > Click Allocate pages > Choose the menu group and pages > Choose or type the roles > Choose Allow or Deny > ?Same pages in the linked institutions? | No: Switch it off > Save > The role is created in all linked institutions > Users log in again
+ Example allocation
Field | Example
Menu group | Menu Master
Pages | Class Entry, Exam duty
Roles | Dean
Access | Allow
Linked institutions | City Campus, North Campus
! The role Dean is created in Main Campus, City Campus and North Campus, with both pages allowed.
## Change Institution
> Log in to the new institution > Enter the access password > ?How many users? | One: Find the username and click Transfer user > Download the template > Enter the usernames > Choose the file > ?Any rows with errors? | Yes: Correct them or leave them out > Click Upload > The users log in again
+ Upload file
Username | Old colid
asha.rao@example.com |
imran.khan@example.com | 45
+ Asha after the transfer
Field | Before | After
Colid | 45 | 30
Old colid | | 45
Access type | | Transfer
! Asha moves from colid 45 to colid 30. Fees and marks stay in colid 45.
## User Allocation
> Select the linked institution > Select the role > Check its pages in the tree below > ?Are the pages right? | No: Tick or untick, then Save access > Select the user > ?Is the user in the list? | No: Link the username first > Check what will change > Click Assign role > The user logs in again
+ Role changed to HOD
Login | Institution | Old role | New role
asha.rao@example.com | Main Campus | Faculty | HOD
asha.rao47@example.com | City Campus | Faculty | HOD
! The target role in Linked username mapping also becomes HOD.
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
%% How the applicant fills the form :: 1-8
> [Applicant] Open the link > Choose year and program > Enter email, mobile, password > ?Already registered? | Yes: Log in and open the draft > Fill About you > Fill each step > Next checks the step
+ Account step
Field | Example
Program | BCA
Name | Asha Rao
Email | asha.rao@example.com
Mobile | 9000000001
Date of birth | 14 Mar 2008
! On 01 Jun 2026 this applicant is 18, so the 16-year rule is met.
%% Documents, submit and pay :: 9-13
> [Applicant] Upload the documents > Open Review and submit > ?Any step needs attention? | Yes: Click Edit and correct it > Submit > Choose Cashfree, Easebuzz or ICICI > Pay the fee > Print the acknowledgement
+ Documents
Document | Type | Required
Photo | JPG or PNG | Yes
Class 12 marksheet | PDF | Yes
Caste certificate | PDF | No
%% Receipts in the form and in lead login :: 14-15
> [Applicant] Open lead login > Open Payments > See the fees of each application > ?Is the fee paid? | No: Choose the gateway and pay > Click Get receipt > Print or download it
+ Receipt
Field | Example
Heading | Application fee receipt
Application no | APP-1024
Amount | 500
%% Emails to applicants :: 16-18
> Open the form in Form setup > Emails > Choose the sender > Design the message > Choose PDF attachments > Preview and send a test > ?Is it right? | No: Correct it and test again > Save email setup > See Sent emails and Analytics
+ Application fee email
Part | Example
Subject | Application fee received: {{applicationno}}
Applicant sees | Application fee received: APP-1024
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
> Open Fees setup > Set the application fee > ?Is there an entrance test? | Yes: Set the entrance test fee > Set the provisional fee > [Applicant] Submit the form > [Applicant] Choose Cashfree, Easebuzz or ICICI > ?Payment confirmed? | No: Try again or see Online payments > Print the receipt
+ Fees of a program
Fee | Program | Amount | Active
Application fee | BCA | 500 | Yes
Entrance test fee | BCA | 1,000 | Yes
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
## 4. Subject Entry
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
## 16. Homework assign
> Choose class and course > Enter the due date > Type the homework > ?Same for everyone? | No: Untick the box and type for each student > Select the students > Submit homework > See it under Assigned homework
+ Homework
Field | Example
Course | Kriya Sharir (AYUG101)
Assignment date | 04-01-2027
Due date | 08-01-2027
Homework | Read chapter 1 and answer questions 1 to 5
Students | 60 selected, 2 with a shorter homework
! All 60 students see it on My homework, and 2 of them see their own text.
## 17. My homework
> [Student] Open My homework > Read the homework > Choose the files > Submit > [Teacher] Give a remark > ?Correction asked? | Yes: Student submits again > Homework is checked
+ Submission
Field | Example
Answer or note | Questions 1 to 5 are in the PDF
Files | answers.pdf, chart.jpg
## 18. Check homework
> Choose program and course > Choose the homework > Open the files > Select the students > Type the remark > ?Correction needed? | Yes: Tick Let them submit again > Save remarks
+ Remarks
Name | Status | Remark
Asha Rao | Submitted | Neat work. Well done.
Ravi Kumar | Late | Question 3 is not complete
! Ravi can submit again, and both see the remark in the student login.
## 19. Question paper
> Click Add > Choose class and course > Choose exam or question type > Choose the file > ?Already uploaded? | Yes: Edit that entry > Upload > View it on the page
+ Entries
Page | Course | Type | File
Question paper entry | Kriya Sharir | Internal exam | kriya-set-a.pdf
Question bank entry | Kriya Sharir | 5 marks | kriya-5-marks.docx
## 20. View question paper
> Choose class and course > Click an exam type or question type > View the file > ?Copy needed? | Yes: Click the download button > Close
+ Find a paper
Filter | Choice
Program | Ayurveda, semester 1
Course | Kriya Sharir
Exam type | Internal exam
! The papers of that course are shown with View and download only.
## 21. Query
> [User] Open Menu Students, Query > Click Add query > Choose the user > Type the query > [Other user] Open Menu Utility, View query > Send response > [User] Read the response > ?Need more? | Yes: Write again > Mark as closed
+ Query and response
Field | Example
User | Meera Nair, Faculty
Query | When is the next internal test?
Response | On 12 January, 10 am, room 204
! The status goes from Open to Answered.
## 22. Teacher Registration
> Search the teacher > ?Can the teacher log in now? | Yes: Leave the status Active (1) > Change the switch > Confirm > Check the status
+ Teacher status
Name | Phone | Status
Meera Nair | 9000000001 | Active (1)
Arun Das | 9000000002 | Not active (0)
! Arun Das cannot log in until the status is Active.
## 23. Assign mentorship
> Choose the class > Choose the mentor > Select the students > Assign > ?Has another mentor? | Yes: Click Change mentor > Open Mentor assignment report
+ Mentorship
Reg no | Student | Mentor
R101 | Asha Rao | Meera Nair
R102 | Imran Shaikh | Meera Nair
! The report shows 2 students for Meera Nair.
## 24. Social detail
> Add social detail > Choose class and student > Choose relationship status > Enter family and personality > Tick the stressors > ?Do the numbers agree? | No: Correct siblings, brothers or sisters > Save
+ Social detail
Field | Example
Relationship status | Good
Siblings | 2
Brothers | 1
Sisters | 1
Stressors | Academic, Finances
! 1 brother and 1 sister agree with 2 siblings, so it is saved.
## 25. Student Health History
> Add health record > Choose class and student > Choose the teacher > Enter the tests > ?Was in hospital? | Yes: Write the reason and dates > Save health record
+ Health record
Field | Value | Remark
BMI | 21.5 | Normal
Hb | 12.8 | Normal
Hepatitis | Negative | Tested in June
Hospitalization | No |
! The card shows the BMI as normal.
## 26. Student counselling
> Choose the class > Filter or search > Click the student > Correct the details > ?Any box in red? | Yes: Correct it > Save details > Print if needed
+ Details to correct
Group | Detail | New value
Contact | City | Pune
Family and guardian | Father's mobile | 9000000021
! Only these two details change.
## 27. Student meeting
> Choose the class > Select the students > Type note and suggestion > ?Meet again? | Yes: Enter the next date > Save meeting > Open Student meeting reports
+ Student meeting
Student | Note | Suggestion | Next date
Asha Rao | Low attendance in practicals | Attend the extra class | 05/01/2027
Imran Shaikh | Doing well | Join the quiz team |
! Two meetings are saved with today as the meeting date.
## 28. Mentorship report
> Choose the class > ?One student only? | Yes: Choose the student > Enter the dates > Click a kind of entry > Excel or Print / PDF
+ Report choices
Field | Example
Student | Asha Rao
From date | 01/12/2026
To date | 31/12/2026
! All her entries of December are shown, newest first.
## 29. Daily collection report
> Enter the dates > Choose the institution > Choose fee items and mode > ?Need each receipt? | Yes: Click Detail | No: Click Summary - Pivot > Choose the export type > Export
+ Two receipts of one day
Receipt | Fee item | Mode | Amount
A/101 | Tuition fee | Cash | 10,000
A/102 | Tuition fee | UPI | 5,000
A/102 | Exam fee | UPI | 500
! Head wise: Tuition fee 15,000 and Exam fee 500. The total is 15,500.
## 30. Student list
> Choose the class > ?All students? | No: Click Fee paid or Cancelled > Search if needed > Excel or Print / PDF
## 31. Fee receive list
> Choose the class > Choose Receive or Pending > ?One student only? | Yes: Choose the student > Check the total > Excel or Print / PDF
+ Pending list
Student | Fee item | Amount | Received | Pending
Asha Rao | Tuition fee | 40,000 | 25,000 | 15,000
! Asha appears in Receive with 25,000 and in Pending with 15,000.
## 32. Faculty profile
> Choose the designation > Choose the faculty > Click a card for its records > Excel or Print / PDF
## 33. Inward
> Letter arrives > Click Add inward > Choose for whom > Enter the subject > ?Scanned copy ready? | Yes: Choose the file > Save
+ Inward letter
Field | Example
From whom | State University
For whom | Dr Meera Nair
Received by | Front office
Subject | Affiliation renewal
! It is saved with a number such as IN/2026/0001.
## 34. Outward
> Click Add outward > Choose from whom > Enter for whom and subject > Choose the type and charges > ?Reply to an inward? | Yes: Pick the inward > Save
+ Outward letter
Field | Example
From whom | Dr Meera Nair
For whom | State University
Type | Courier
Charges | 120
Inward reply | Yes, IN/2026/0001
! The inward subject Affiliation renewal fills in by itself.
## 35. Inward and Outward reports
> Open the report > Enter the dates > Click a row for details > Excel or Print / PDF
## 36. Duplicate fees receipt
> Choose the class and student > Click the receipt > ?Is it cancelled? | Yes: No duplicate can be made | No: Generate duplicate > Print or download
+ Duplicate
Field | Example
Receipt no | A/101
Reason | Original lost
! The receipt is marked DUPLICATE RECEIPT, copy 1.
## 37. Enrollment change
> Choose the present class > Choose the new semester and year > ?Hold pending fees? | Yes: Choose Yes | No: Choose No > Untick who should stay > Click Move > Save the change
+ Class of semester 1
Student | Pending fees | Yes | No
Asha Rao | 0 | Moves | Moves
Imran Shaikh | 6,000 | Stays | Moves
! With Yes only Asha moves. With No both move, and 6,000 stays in Imran's ledger.
## 38. Certificate type master
> Click Add type > Enter the name and charges > Save > Use it in Certificate issue
+ Certificate types
Certificate type | Charges | Active
Bonafide | 100 | Yes
Transfer certificate | 500 | Yes
## 39. Certificate issue
> Click Issue certificate > Choose the type > Choose the class and student > ?Money received? | Yes: Enter fees paid and pay date > Enter term amounts if needed > Save
+ Bonafide certificate
Field | Example
Student | Asha Rao
Charges | 100
Fees paid | 100
Term and fee | 1, 25,000
Expenses | Term 1, 3,000
! It is saved with a number such as CERT/2026/0001 and shown as Paid.
## 40. Circular entry and View circular
> Click New circular > Choose year and program > Tick the targets > Write the circular > Save > ?Printed copy needed? | Yes: Print from View circular | No: Read it on screen > Circular is ready
+ Circular
Field | Example
Entry no | CIR/2026/0001
Target | Teacher, Student
Subject | Internal examinations
Status | Active
! Students of that program see it in their login.
## 41. Notice and View notice
> Click New notice > Tick the targets > Choose the class > Write the notice > ?Send it now? | Yes: Save and send | No: Save only > Choose Email or WhatsApp > Check the result
+ Notice
Field | Example
Target | Student, Parent
Class | BBA, semester 1
Notice | Parent meeting on 9 January at 10 am
! It is saved as NOT/2026/0001, and each person's result is shown after sending.
## 42. Student user communication
> Choose the class > Untick anyone not needed > ?Email or WhatsApp? | Email: Choose sender and template | WhatsApp: Choose Ping template > Check the preview > Send > Open Message log
+ Email
Field | Example
Subject | Message from {{institution}}
Text | Dear {{name}}, fees are due on 5 January.
! Asha gets "Dear Asha Rao, fees are due on 5 January."
## 43. Attendance summary
> Mark Admin attendance > Choose class and dates > ?One row per student? | Yes: Choose Summary | No: Choose Detail > Click Generate > Excel or print
+ Summary
Student | Classes | Present | Absent
Asha Rao | 20 | 18 | 2
Imran Shaikh | 20 | 13 | 7
! Asha has 90% and Imran has 65%.
## 44. Attendance SMS
> Mark Admin attendance > Choose class and date > ?Anyone absent? | Yes: Click Email or WhatsApp | No: Nothing to send > Choose the template > Send > Check the result
+ Absent on 5 January
Student | Classes missed | Send to
Imran Shaikh | 2 of 4 | Parent
! The parent gets the date and the courses missed.
## 45. Student photo upload bulk
> Name photos with the reg no > Drop the photos > ?All matched? | Yes: Click Upload | No: Correct the file names > See Class photos
+ File names
File name | Result
R101.jpg | Ready
asha.jpg | Not matched
! Only R101.jpg can be uploaded.
## 46. Auto roll no
> Choose the class > Choose the order > Click Generate > ?Is the list right? | Yes: Save roll no | No: Change the choices > Roll nos are ready
+ BBA, semester 1
Student | Old roll no | New roll no
Asha Rao | None | 001
Imran Shaikh | 12 | 002
! Asha is New and Imran is Changed.
## 47. Student document upload
> Choose class and student > Choose the type > Choose the file > Save > ?Is it correct? | Yes: Click Verify | No: Edit and set Rejected > Document is kept
+ Many files
File name | Student | Document
R101_Aadhaar card.pdf | Asha Rao | Aadhaar card
R102_10th marksheet.jpg | Imran Shaikh | 10th marksheet
! Both files are saved as Pending.
## 48. Assessment bill
> Click Add charge > Choose year and course > Enter particular and base > Enter charge and minimum > Save
+ Charges
Course | Particular | Base | Charge | Minimum
UG | Answer book checking | Per answer book | 12 | 200
PG | Paper setting | Per paper | 600 | 600
! Each charge appears as a card.
## 49. Campus Placement
> Click Add placement > Enter date and institute > Choose the class > Tick the students > ?Others also appeared? | Yes: Type the higher number | No: Keep the ticked count > Save
+ Placement drive
Student | Appeared | Selected | Joined
Asha Rao | Yes | Yes | Yes
Imran Shaikh | Yes | No | No
! Appeared 2, selected 1, placed 1.
## 50. Scholarship entry
> Click Add scholarship > Choose the student > Enter type and amount > ?Paid by cheque? | Yes: Enter cheque no and bank | No: Leave them empty > Save
+ Scholarship
Field | Example
Student | Asha Rao
Type | Govt
Amount | 15,000
Cheque no | 000123
! The record is saved. Her ledger does not change.
## 51. Syllabus view
> Choose the class > Choose the course > Read units and chapters > ?Need a copy? | Yes: Download PDF | No: Search on the page > Syllabus is read
## 52. Fees type master
> Click Add fees head > Enter the name > Choose the fee type > ?Do all students pay it? | Yes: Choose Both | No: Choose Male or Female > Save
+ Fees heads
Fees head | Fee type | Applies to
Tuition fee | Regular | Both
Hostel fee | Optional | Female
Form fee | Income | Both
! Three cards appear, one for each head.
## 53. Fees entry
> Choose year and program > Choose the quota > ?Do semester boxes show? | No: Enter semesters in Program master > Type the amounts > Check the totals > Save fees
+ Regular quota, BAMS
Fees head | Semester 1 | Semester 2
Tuition fee | 25,000 | 25,000
Form fee | 500 | 0
! Semester 1 total is 25,500 and semester 2 is 25,000.
## 54. Fees collection
> Choose the class and student > Fees load from Fees entry > ?Already in the ledger? | No: They are added now | Yes: Nothing is added again > Check the total due > Enter Pay fees and mode > Collect > Print the receipt
+ Part payment by cheque
Field | Example
Total due | 25,500
Pay fees | 10,000
Payment mode | Cheque
Cheque no | 123456
Cheque date | 14-12-2026
Bank name | Sample Bank
! 15,500 remains due and the receipt opens.
## 55. Registration
> Enter the student details > Choose year, program and semester > Choose the fee type > ?Are fees shown? | No: Enter them in Fees entry > Tick optional fees > Check the total > Register and create ledger > Print the slip
+ New BAMS student
Field | Example
Student name | Ravi Kumar
Gender | Male
Student mobile no | 9876543210
A/C year | 2026-27
Program and semester | BAMS, 1
Fee type | Regular
Total fees | 25,500
! The reg no 26BAMS0001 is made and two fees, 25,000 and 500, are in the ledger.
## 56. Student profile
> Choose year, program and semester > Open the student > Click Edit details > Change the boxes > ?Any box in red? | Yes: Correct it > Save details > Print the profile
+ Correcting one student
Field | Before | After
Mobile | 9000000001 | 9876543210
Section | A | B
Quota | Regular | Management
! The student record shows the new values at once. The reg no 26BAMS0001 does not change.
## 57. Extra fees payment
> Open Extra fees payment > ?Is it a student? | No: Type the person's details > Select the student > Press the fee tiles > Check quantity and amount > Choose the payment mode > Collect and generate receipt > Print the receipt
+ ID card and certificate
Fee | Quantity | Amount each | Total
Duplicate ID card | 1 | 150 | 150
Bonafide certificate | 2 | 100 | 200
Total | | | 350
! One receipt of 350 opens, and both fees are in the ledger as paid.
## 58. Daily Sessions
> Click Add session > Choose the class and student > Enter start and end dates > ?Do the dates overlap? | Yes: Change the dates > Add comments > Save session
+ Practice week
Field | Example
Student | Ravi Kumar, 26BAMS0001
Start date | 07-12-2026
End date | 11-12-2026
Comments | Morning practice in the skill lab
! The session is saved for 5 days.
## 59. Leave apply
> [Teacher] Choose the leave type and dates > ?Balance enough and no overlap? | No: Change the dates or type > Write the reason and class plans > Apply for leave > [Approver] Review > ?Approved? | No: The days go back > The leave is approved
+ Two days of casual leave
Field | Example
Leave type | Casual Leave
Dates | 04-01-2027 to 05-01-2027
Balance before | 8 days
Balance after | 6 days
Reason | Family function
Plan for BAMS101 | Dr. Rao will take the class
! The leave shows as Applied, and the first approver gets a task.
## 60. Menu dummy data generator
> [Admin] Open Settings, Menu dummy data generator > Tick the box and generate > ?Did a step stop? | Yes: Click Abort and resume > ?Same step fails again? | Yes: Choose steps and repeat from an earlier one > Click a menu card > Open a page > Choose the DEMO program > Try it with a dummy login > Delete dummy data
+ What one run makes
Part | Example
Program | Ayurvedacharya (BAMS) - Menu dummy data
Students | Aarav Joshi and 7 more
Teachers | Dr. Anita Deshpande and 2 more
Fees | 43,500 paid in cash by one student
Exams | 1 completed exam and 1 practice exam
! Every menu card shows its pages with the number of dummy records.
@@ hr
> Add the employee > Set manager and leave > Mark attendance and leave > ?Absent without leave? | Yes: Leave or pay is deducted > Process salary > Pay by bank file > Deposit TDS, PF and ESI
## Payroll Dashboard 2
> Upload the employees > ?Gets a salary here? | No: Keep Applicable for payroll as No > Mark Applicable for payroll Yes > Make a salary structure > ?Same pay for many? | No: Assign components to the employee > Assign the structure > Choose the month > Enter leave without pay and deductions > Add variable pay > Process salary > ?Is the sheet correct? | No: Correct the item and process again > Freeze the salary sheet > ?Amount wrong after freezing? | Yes: Adjust it with the freeze password > Create NEFT file > Mark as paid
+ Employee upload
Column | Example
Employee Name | Asha Rao
Email (login) | asha.rao@example.com
Phone | 9876543210
Department | Physics
Applicable For Payroll | Yes
DateOfJoining | 01-07-2024
+ Salary structure on Basic 30,000
Component | Rule | Amount
Basic | Fixed | 30,000
HRA | 40% of Basic | 12,000
Conveyance | Fixed | 2,000
Total | | 44,000
+ Leave without pay and deductions of a month
Employee | What | Entered | Taken from salary
Asha Rao | Leave without pay | 2 days of 30 | 2,933.33
Ravi Das | Advance recovery | 1,500 | 1,500
Meera Iyer | Fine | 200 | 200
+ CTC and in hand of the same salary
Part | In CTC | In hand
Earnings 44,000 | Yes | Yes
Employer PF 3,600 | Yes | No
Employee PF 3,600 | Inside the earnings | Taken away
Total | 47,600 | 40,400
+ One month in bulk
Employee | Unpaid days | Variable pay | Deduction
Asha Rao | 0 | Bonus 2,000 | None
Imran Shaikh | 1.5 | None | Fine 500
+ Adjust a processed salary, Nov 2026
Employee | Item | Processed as | New amount | In hand changes by
Asha Rao | Basic | 30,000 | 32,000 | +2,000
Imran Shaikh | Fine | 500 | 0 | +500
Leela Roy | Exam duty (new item) | 0 | 1,500 | +1,500
+ Reverse paid salary
Employee | Paid month | Item | Reversed | Deducted in | Shown there as
Asha Rao | Nov 2026 | HRA | 4,000 | Dec 2026 | HRA reversal Nov 2026
Imran Shaikh | Nov 2026 | Overtime | 1,200 | Dec 2026 | Overtime reversal Nov 2026
+ Ledger of each salary item
Type | Salary item | Ledger | Payable ledger
Earning | Basic | Salary expense |
Deduction | PF | PF payable |
Employer contribution | Employer PF | PF expense | PF payable
Net salary | Net salary payable | Salary payable |
! With an extra 3,000 for exam duty as a variable item, that month's gross is 47,000.
## Payroll Processing, Payslip And Form 16
> Process the salary > Map every salary item to a ledger > Freeze the salary sheet > Open Payroll processing > Select the employees > Enter the payment details > ?Is every item mapped? | No: Map it, or post to the accounts later > Process the payment > Employee ledger and accounts are updated > Employees download their payslips > Check the report > Give Form 16 after the year ends
+ Payment details
Field | Example
Month | November 2026
Employees | 24
Payment date | 01-12-2026
Mode | NEFT
Paid from | BANK-01
Reference | UTR1001
+ Entry in the accounts for one employee
Ledger | Debit | Credit
Salary expense (journal) | 44,000 | 
PF payable (journal) | | 3,600
Salary payable (journal) | | 40,400
Salary payable (payment) | 40,400 | 
Bank (payment) | | 40,400
## Income Tax
> [Admin] Set the rates and codes > Choose the state and slabs for professional tax > [Employee] Choose the tax regime > Upload the proofs > [Admin] Check the proofs > ?Correct? | No: Send back with a remark > Process salary with TDS > See the tax till date in Employee tax > Record the deposit > Mark as filed
+ Declaration
Field | Example
Regime | Old
Provident fund (80C) | 43,200
Rent paid in the year | 1,20,000
Proofs | 2 PDF files
+ Employee tax, new regime, salary 1,50,000 a month
Step | Amount
Salary of the year | 18,00,000
Standard deduction | -75,000
Taxable income | 17,25,000
Tax by slab | 1,45,000
Cess 4% | 5,800
Tax for the year | 1,50,800
Deducted in 8 months | 1,00,533
+ Professional tax by slab (example, check your state)
Earnings of the month | Every month | February
Up to 24,999 | 0 | 0
25,000 and more | 200 | 300
+ In hand of one employee
Part | Amount
Earnings | 44,000
Employee PF | 3,600
Professional tax | 200
In hand | 40,200
## User Management
> Create fields and layout > Add the employees > [Employee] Complete the profile > [Approver] Review > ?Approved? | No: Employee corrects it > Print the profile
## Organization Hierarchy
> Choose the employee > Choose the manager > Save > ?Many employees? | Yes: Use Bulk upload > Open the org chart
+ Reporting line
Employee | Manager
Arun Das | Dr. Meera Shah
Dr. Meera Shah | Principal
## HR Leave Dashboard New
> Add leave categories > Set days by designation > Add the approval hierarchy > [Employee] Apply for leave > ?Rules and balance are fine? | No: The form shows what to correct > [Approver] Check the documents > ?Approved by all? | No: The leave is rejected with a comment > Balance is reduced > Attendance shows leave
+ Leave categories
Category | Days a year | Carry forward | Rule
Casual leave | 12 | No | At most 3 days at a time
Earned leave | 15 | 10 days until 31 March | Apply 7 days before
Sick leave | 10 | No | Document for more than 2 days
Leave without pay | - | No | Cut from the salary
+ Saturday and Monday leave, Sunday off
Count weekly off in between | Days counted
Off | 2
On | 3
## HR Attendance Dashboard New
> Add a policy > Assign it to employees > Upload the holiday list > Save biometric IDs > Upload the month > ?Present? | Yes: Check late and early rules > ?Holiday, weekly off or leave? | Yes: Nothing is cut > Days to cut are counted > Post to salary > Process the salary
+ Monthly upload
Biometric ID | Day 1 | Day 2 | Day 3
1001 | 09:02-17:10 | P | A
1002 | 09:40-17:00 | HD | OD
+ How December is counted for one employee
What | Days | Cut
Present | 22 | 0
Weekly off and holiday | 6 | 0
Casual leave | 1 | 0
Absent | 2 | 2 days
Late 5 times, 2 allowed, every 3 cut half a day | 5 | 0.5 day
## My Leave And Attendance
> [Employee] Open the page > Check the balance > Click Apply for leave > Add dates, reason and documents > Send > ?Time wrong in the calendar? | Yes: Ask to correct the day > See the result in My leaves
+ One application
Field | Example
Leave | Casual leave
From and to | 07-12-2026 to 08-12-2026
Reason | Family function
Counted | 2 days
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
