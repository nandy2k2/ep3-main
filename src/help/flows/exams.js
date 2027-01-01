// Format: see ../guideFlows.js
const text = `
@@ examination
> Create the exam > Make the form and set fees > Post students to the exam roll > Timetable, seats and admit cards > [Invigilator] Mark exam attendance > ?Unfair means? | Yes: Flag for UFM with the reason > [Examiner] Enter marks > ?Is the difference too high? | Yes: Send to a third examiner > Process the marks > Print marksheets
## Examination Marks
> Define the assessment components > [Faculty] Enter marks > Process component marks > Process final marks > ?Below the pass marks? | Yes: Grade F, status Fail > Apply grades > Generate the grade card
+ Weightage worked out for one student
Component | Marks | Out of | Weightage | Counted
Internal | 40 | 50 | 0.4 | 16
External | 70 | 100 | 0.6 | 42
! Final marks 16 + 42 = 58.
## Examination Model 2
> Upload the marks > Calculate percentages > Apply the grading template > Run the fail rule > ?Failed a component? | Yes: Overall grade is F > Generate the marksheet
+ One student and course
Part | Obtained | Total | Percentage
Theory | 63 | 75 | 84
Practical | 20 | 25 | 80
Overall | 83 | 100 | 83
## Practical Batch Assign 2
> Choose the year and exam > ?Are all students shown? | No: Post them to the exam roll first > Add the batches > Choose the program and course > Tick the students > Add to batch > Set the dates in Practical batch timetable 2
+ 60 students of one practical course
Batch | Students | Reg no | Lab
Batch A | 30 | SAMPLE-001 to SAMPLE-030 | Lab 1
Batch B | 30 | SAMPLE-031 to SAMPLE-060 | Lab 2
! All 60 are shown, also the ones who have not paid. When both batches are full, Not in a batch shows 0.
## Examroll Edit 4
> Type the reg no > Load entries > ?Is the student on the exam roll? | No: Check the reg no, or click Add entry > Click Edit, Add entry or the red bin > Check the details > Save or confirm > Restore from Deleted entries if it was a mistake
+ One student, three jobs
Reg no | Course code | What to do | Result
SAMPLE-001 | BC101 | Edit, Exam Room 204 | Room changes from 101 to 204
SAMPLE-001 | BC103 | Add entry | New course on the exam roll
SAMPLE-001 | BC109 | Delete | Moves to Deleted entries
! Only the exam roll changes. Marks and payments of the student stay as they are.
## Examroll Edit 3
> Open Examroll edit 3 > Choose filters > ?Is the student on the list? | No: Click Add entry, or use Bulk upload > Click Edit, or tick many entries > Change the fields > Save > Check the change history
+ Correct the room of two students
Reg no | Student | Course code | Exam room before | Exam room after
SAMPLE-001 | Asha Verma | BC101 | 101 | 204
SAMPLE-002 | Ravi Nair | BC101 | 101 | 204
! Filter Course code BC101, tick both, click Change selected together, choose Exam Room and type 204.
## Exam Conduct Dashboard
%% Create the exam, form, fees and dates :: 1-7, 15
> Open Prepare exam > Choose session, type and year > Tick the programs > Create exams > Generate forms > Set fees and dates > ?Is every column done? | No: Click the box that is not ready > Open the form to students
+ One exam for a program
Field | Example
Session and type | Odd, External
Academic year | 2026-27
Program | BCA
Exam and code | BCA Odd Semester 2026, BCA-ODD-26
Exam dates | 01 Dec to 15 Dec 2026
Last date of the form | 10 Nov 2026
Late fine | 50 per day
%% Post students, timetable and seat numbers :: 8-9, 11-14
> Choose Student database or Exam forms sent > ?Is a course in two exams? | Yes: Untick the exam you don't need > Tick the students to post > Post students to the exam roll > Plan the timetable > ?Any clash shown? | Yes: Change the date or time > Email students who have not paid > Give seat numbers > Make and print barcodes
+ Post students: 7 students, 3 courses, 1 exam
Course | Students | Already on the roll | Entries to add
BCA101 Programming in C | 7 | 0 | 7
BCA102 Mathematics | 7 | 1 | 6
BCA103 Physics 1 | 7 | 0 | 7
Total | 7 students | 1 | 20 entries
+ Timetable
Course | Date | Time
BCA101 Programming in C | 01 Dec 2026 | 10:00 to 13:00
BCA102 Mathematics | 03 Dec 2026 | 10:00 to 13:00
+ Seat numbers in order of reg no
Reg no | Student | Seat no
BCA001 | Asha Rao | B1001
BCA002 | Ravi Kumar | B1002
%% Exam attendance and UFM :: 25-26
> Click the Exam attendance box > Mark all students Yes > Change the absent ones to No > Save > ?Any unfair means? | Yes: Tick the students and click Flag for UFM > Choose the reason and write the details > Assign the examiners
+ Exam attendance: 60 students
Student | Attendance | UFM | Marks entry
Asha Rao | Yes | - | Allowed
Ravi Kumar | No | - | Not allowed
Meera Iyer | Yes | Flagged: Impersonation | Allowed
%% Attendance rule and admit cards :: 10, 20
> Click the Attendance box > Set the minimum attendance > Click Apply > ?Is a student wrongly left out? | Yes: Tick the student and choose Eligible > Save > Click Admit cards > Choose the format and print
+ Rule: 75% attendance and exam fee paid
Student | Attendance | Fee | Admit card
Asha Rao | 88% | Paid | Eligible
Ravi Kumar | 69% | Paid | Not eligible
Meena Das | 81% | Not paid | Not eligible
%% Rooms and seating :: 16-19, 21-24
> Add the building > Add rooms and draw seats > Open Allot seats > ?Place by yourself? | Yes: Click an empty seat and choose the student > Choose Automatic or With AI > Check the rooms and save > Print seating plan and roll list
+ Room 101
Field | Example
Building and floor | Main block, floor 1
Rows | 6
Seats in a row | 5
Total seats | 30
! With every second seat used, 15 students sit in this room.
## Marks Entry Dashboard
%% Assign, combine and process :: 1-11
> [Exam office] Mark exam attendance > Assign examiners > [Examiner] Enter marks > See the progress > ?Late or not started? | Yes: Reassign or change the dates > Compare the examiners > ?Difference above the limit? | Yes: Assign third examiner > Accept the third mark or combine all > Combine and process > Download all marks
+ Two examiners, limit 10 marks
Student | Examiner 1 | Examiner 2 | Difference | Examiner 3 | Final mark
Asha Rao | 62 | 66 | 4 | - | 64
Ravi Kumar | 45 | 60 | 15 | 58 | 59
! Asha: average of both. Ravi: above the limit, so the average of the best two, (60 + 58) / 2 = 59.
%% Pass marks and pass or fail :: 12-15
> Open General marks structures > Open Components > ?Check pass or fail in a component? | Yes: Write its pass marks > Write the overall pass marks > ?Must one failed component fail the student? | Yes: Switch on fail in any component > Save > Process the marks > See Pass or Fail in Results
+ Internal 12 of 30, Overall 40 of 100, fail in any component on
Student | Internal | Theory | Total | Result
Asha Rao | 20 Pass | 42 | 62 | Pass
Ravi Kumar | 10 Fail | 52 | 62 | Fail (Internal)
Meera Das | 14 Pass | 24 | 38 | Fail (Overall)
! With the switch off, Ravi passes, because only the overall marks decide.
%% Grading and gracing templates :: 16-18
> Open the Grading card > ?Use the UGC scale? | No: Create a custom scale > Click Create UGC grading > Check the percentages > Apply to all or to chosen courses > Open the Gracing card > Write the rule and its limits > Apply to courses
+ UGC grading
Grade | From % | Grade point | Result
O | 90 | 10 | Pass
A+ | 80 | 9 | Pass
A | 70 | 8 | Pass
B+ | 60 | 7 | Pass
B | 50 | 6 | Pass
C | 45 | 5 | Pass
P | 40 | 4 | Pass
F | 0 | 0 | Fail
+ Gracing template
Limit | Example
Most grace in one subject | 5 marks
Most grace for one student | 10 marks
Most subjects with grace | 2
Most failed subjects | 3
%% Grades, grace and final result :: 19-21
> Process the marks > Click the Grading box > Give grades > Next: gracing > ?Can anybody get grace? | Yes: Check and give the suggested grace > Next: final result > Make final result > Download Excel or print
+ Pass marks 40, at most 5 grace marks in a subject
Student | Before | Grace | Final | Result
Asha Rao | 72, A | - | 72, A | Pass
Ravi Kumar | 38, F | 2 | 40, P | Pass after grace
Meera Das | 31, F | - | 31, F | Fail, needs 9
! Both the marks before grace and after grace are saved and shown in Excel.
## Invigilator Dashboard New
%% Allot invigilators :: 1-6, 13
> Allot the seats first > Add the invigilators > Open Allot invigilators > ?Allot at random? | No: Drag a person onto each room > Click Suggest invigilators > Check the rooms > Save
+ Duties on 01 Dec 2026, 10:00
Room | Students | Invigilators
101 | 30 | Dr. Meera Shah, Mr. Arun Das
102 | 28 | Ms. Kavita Nair
%% Attendance and UFM in the exam room :: 7-9
> [Invigilator] Open My invigilation > Click your room > Tap a seat for Present or Absent > Save attendance > ?Is there a UFM case? | No: Your work is finished > Select the student > Write details and report
+ UFM case
Field | Example
Student | BCA014
What happened | Notes found with the student
Details | Two written pages under the answer book at 11:20
%% Decide UFM cases :: 10-12
> [Exam office] Set the approval steps > [Approver] Open the case > ?Are details enough? | No: Send back to the invigilator > Approve with an action or reject > ?Another level? | Yes: Next approver decides > Case is closed
## Examroll Paid Report 2
> Choose the year > Click the exam > Click a status card > ?Send a reminder? | No: Download Excel or print > Select the students > Write and send the email
+ Status of a class of 60
Status | Students
Paid | 42
Partly paid | 6
Not paid | 7
Form not submitted | 5
## Internal Marks Entry Dates 2
> Click Set dates > Choose the exam > Tick programs and semesters > Enter start and end date > ?Another exam open then? | Yes: Check and confirm, or change the dates > Save > Marks entry opens on the start date
+ Dates for one class
Field | Example
Exam | BCA Odd Semester 2026
Program and semester | BCA, 1
Start date | 16 Dec 2026
End date | 30 Dec 2026
## Conduct Examination
> Create the exam > Map courses with date and slot > Generate the exam roll > ?Attendance and fee fine? | No: Student is held back > Allocate rooms and seats > Print admit cards > Register setters and examiners
+ Course in the exam
Field | Example
Course | BCA101 Programming in C
Date and slot | 01 Dec 2026, Morning
Course type | Theory
## Programwise Form 2a
> [Student] Choose year and type > Choose the exam > Load form > Fill it and upload documents > Tick the courses > ?Everything filled? | No: Complete the fields marked * > Submit once > Pay the balance
+ Fee shown to the student
Item | Amount
4 courses x 300 | 1,200
Exam fine | 100
Payable | 1,300
## Delete and Archive Exam Form Submissions
> Open the exam > Exam forms > Submissions tab > Tick the students > Delete selected > ?Can it be deleted? | No: Read the reason, for example marks are entered > Enter the reason and delete > ?Is the fee paid? | Yes: The money moves to the credit ledger > Fee and exam roll are reversed > Details move to Archived > [Student] Submits the form again
+ Three students ticked for the exam Sem 1 Nov 2026
Student | Fee | Paid | Result
Asha (R101) | 900 | 0 | Deleted: fee 900 and 3 exam roll entries removed
Bela (R102) | 900 | 900 | Deleted: 900 moved to the credit ledger
Chitra (R103) | 900 | 900 | Not deleted: marks are entered
! Asha and Bela are in the Archived tab and can submit again. The credit of Bela can pay the new exam fee. Nothing of Chitra is changed.
## Exam Forms of an Exam
> [Exam office] Open Exam forms of the exam > Create or copy a form > Drag in the fields > Save form > [Student] Open form 2b or 2c > ?Is it a remedial exam? | Yes: 2c takes the supplementary fee of the selected exam > Submit the form
+ Remedial fee in form 2c
Field | Example
Selected exam and code | Supplementary Dec 2026, DEC26
Course | BA202
Supplementary fee in Exam fees | 300
! Form 2c shows 300. If no fee is found it shows Not set.
## Exam Coordinator Dashboard 2
> Click your program > Click the academic year > Click the exam > Click a box, such as Timetable > ?Is a record missing? | Yes: Click New and add it > Export if needed
## Generate MCA Marksheet 2
> Load and tick the students > Choose the marksheet semester > Set the design > Click Preview > ?Is it correct? | No: Change the design or semester > Download PDF or ZIP
+ Choices for one print
Field | Example
Marksheet semester | 2
Date of issue | 15 Jan 2027
Only students who passed | Yes
! 40 students give one ZIP with 40 PDFs. Anyone left out is listed in not-generated.txt.
## Exam Ayurveda
> [Exam office] Create the exam > Assign course and examiners > Send allotment letters > [Examiner] Enter marks and submit > Compare the examiners > ?Is the gap too large? | Yes: Use the third evaluation > Finalise > Print marksheets
+ BAMS paper, 100 marks
Question | Pattern | Marks
Q1 | 20 MCQs x 1 | 20
Q2 | 8 short answers x 5 | 40
Q3 | 4 long answers x 10 | 40
## Pre Exam Ayurveda
%% Exam, schedule and forms :: 1-6
> Create the exam > Add papers to the schedule > Open Exam form entry > Add regular students > ?Any failed student? | Yes: Add them from Remedial > Print the forms > Confirm the students
+ Exam schedule
Course | Type | Date | Time | Percentage
AYU101 | Paper 1 | 05 Jan 2027 | 10:00 | 50
AYU101 | Paper 2 | 07 Jan 2027 | 10:00 | 50
AYU101 | Practical | 15 Jan 2027 | 09:00 | 100
%% Seat numbers and hall tickets :: 7-8
> Open Seat numbers > Choose the exam > ?Are students approved? | No: Approve them in Confirm students > Generate seat numbers > Open Print hall tickets > Tick one or more exams > Save one PDF
+ Seat numbers
Prefix | Start number | First students
AY | 1001 | AY1001, AY1002, AY1003
%% Invite examiners :: 9-12
> Open the theory or practical invite page > Choose course and examiner > Send for approval > [Approver] Approve or reject > ?Approved with notification? | No: No email goes out > Examiner gets the email
+ Invite
Field | Example
Course | AYU101
Examiner | Dr. Meera Shah
Type | External
From and to | 01 Nov to 20 Nov 2026
Send notification | Yes
%% Question papers :: 13-18
> Upload syllabus and paper format > Send the order to the paper setter > [Paper setter] Write questions and mark right answers > Submit the paper > [Exam office] View the paper > ?Accept it? | No: Reject with a reason > Paper is accepted
+ One MCQ
Part | Example
Question | How many doshas are described in Ayurveda?
Options | A. Two, B. Three, C. Four, D. Five
Right answer | B
%% Barcodes and internal marks :: 19-21
> Choose exam, course and paper > Generate barcodes > Print the A4 labels > Paste them on answer books > Open internal, elective or practical marks > ?Is the student present? | No: Mark Absent > Enter marks and submit
+ Internal marks
Seat no | Status | Marks
AY1001 | Present | 24
AY1002 | Absent | -
## Ayurveda Post Exam
%% Attendance and answer sheets :: 1-6
> Mark attendance > Upload answer sheets > ?Is it an OMR sheet? | Yes: Add the answer key and let AI read it > Open Answer sheet view > Upload the model solution
+ Attendance
Seat no | Student | Status
AY1001 | Asha Rao | Present
AY1002 | Ravi Kumar | Absent
! Only AY1001 appears in Answer sheet upload.
%% Give answer books and enter marks :: 7-9
> [Exam office] Open Assessment order > Allocate examiners > Tick the answer books > [Examiner] Open Enter marks > View the answer sheet > Enter marks > ?All books done? | No: Save and continue later > Submit
+ Allocation of 30 answer books
Examiner | Answer books
Examiner 1 | AY1001 to AY1030
Examiner 2 | AY1001 to AY1030
Examiner 3 | Only where a third evaluation is needed
%% Finalize and recheck :: 13-16
> Open Finalize marks > Compare the examiners > Choose the rule and finalise > ?Rechecking asked? | No: Continue to grace marks > Allocate the book for rechecking > [Examiner] Submit new marks > New marks replace the old
+ Rechecking
Seat no | Final marks | Rechecking marks | On the marksheet
AY1005 | 47 | 52 | 52
%% Practical marks :: 17-18
> [Exam office] Open Practical allocation > Choose course, dates and maximum marks > Add examiners and students > [Examiner] Open Practical marks entry > ?Present? | No: Mark Absent > Enter marks and submit
%% Grace marks and marksheet :: 19-22
> Set course and overall grace limits > Open Apply grace marks > Check the suggested marks > ?Change any? | Yes: Type another value within the limit > Save > Open Marksheet > Release and print
+ Pass mark 50, course limit 5, overall limit 8
Course | Original | Grace | Final
AYU101 | 47 | 3 | 50
AYU102 | 46 | 4 | 50
! Grace used is 7, which is within the overall limit of 8.
%% Problems and answers :: 10-12
> Find your page below > Read what to check > ?Is it another format? | Yes: Open the page named in the message > Correct it > Refresh the page
## Ayurveda exam dummy data generator
> Open the page in Settings > Check the 5 students > Choose 3 examiners > Generate > Watch the progress > ?Finished? | No: Read the message and correct it > Try the logins shown > Delete the dummy data

@@ pharmacyMarks
> Make a marks structure > Assign it to courses > Assign marks entry with dates > [Teacher] Enter the marks > See the progress > ?Is entry complete? | No: Remind the teacher or change the dates > Process the marks > Download Excel
## 1. How
> Marks structures > Marks entry assignment > [Teacher] Marks entry > Progress > ?Complete? | No: Wait for the missing marks > Marks processing
## 2. Marks structures
> Click New structure > Enter full marks > Split into E, M, I and V > Add parts and questions > ?Does it add up? | No: Read the message and correct it > Save > Assign to courses
+ Structure of 100 marks
Component | Part | Full marks | Scaled to
E | End semester exam | 75 | 75
I | Test 1 | 30 | 10
I | Test 2 | 30 | 10
I | Assignment | 10 | 5
! E 75 + I 25 = 100. A student with 24 of 30 in Test 1 gets 24 / 30 x 10 = 8.
## 3. Marks entry assignment
> Choose year, program, semester > Choose the courses > Choose component and part > Choose the teacher > Enter dates and exam > ?Already given to someone? | Yes: Change the earlier assignment > Save
+ Assignment
Field | Example
Course | BP101
Component and part | I, Test 1
Teacher | Dr. Meera Shah
Start and end date | 10 to 20 Oct 2026
Exam | B.Pharm Odd 2026
## 4. Marks entry
> [Teacher] Open Marks entry > ?Is the card open now? | No: Wait for the start date or ask the office > Click the card > Enter marks for each question > Save > Check that all students are complete
+ Sheet with 3 questions of 10
Student | Q1 | Q2 | Q3 | Total
Asha Rao | 8 | 7 | 9 | 24
Ravi Kumar | 6 | 5 | 7 | 18
## 5. Marks entry progress
> Choose year and exam > See the ring on each card > ?Below 100%? | Yes: Click it and contact the teacher > Export to Excel
## 6. Marks processing
> Choose Regular or Remedial > Choose exam, program and courses > Click Process > ?Any student incomplete? | Yes: Get the missing marks and process again > Check the grid > Download Excel
+ Result of one student
Component | Marks | Out of
E | 58 | 75
I | 19 | 25
Total | 77 | 100
`;
export default text;
