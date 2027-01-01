// Format: see ../guideFlows.js
const text = `
@@ nepLms
> Assign courses to teachers > Make the timetable > [Faculty] Take attendance > Add material and assignments > [Student] Learn and submit > [Faculty] Give marks > ?Is attainment low? | Yes: Give remedial work > See the dashboards
## Workload, Timetable
> Assign the workload > Add periods and rooms > Create the timetable > ?Any clash? | Yes: Change room, teacher or period > [Faculty] Open My Classes > Take attendance > See the reports
+ One class
Field | Example
Course | BCA101 Programming in C
Teacher | Dr. Meera Shah
Day and period | Monday, 10:00 to 11:00
Room | 204
## Course Workspace
> [Faculty] Choose the course > Choose module and topic > ?Create with AI? | Yes: Check the result before saving > Add assignment, quiz or material > [Student] Complete it > [Faculty] Review the work
+ Assignment
Field | Example
Title | Loops in C
Module | 2, Control statements
Last date | 20 Oct 2026
Marks | 10
## Assessment, CO Attainment
> Create the assessment > Add questions with CO and Bloom level > [Student] Answer > [Faculty] Give marks > Calculate CO attainment > ?Below the target? | Yes: Give remedial material > Print the report
+ Attainment of CO1, target 60% of the marks
Item | Value
Students who took the test | 60
Students with 60% or more | 45
Attainment | 75%

@@ academicCoordinator
> Choose the academic year > Open a program > Open a semester > Open a course > ?Is something missing? | Yes: Add teacher, syllabus, CO or scheme > Check attendance > See students at risk > Promote the class
## 1. Programs
> Choose the year > Click a figure, such as Courses without syllabus > Click the program > Click the semester > Choose Theory or Practical > ?Do the credits match? | No: Correct the course or program credits > Open the course
+ Credits of a program
Item | Credits
Total credits of BCA | 120
Sum of its courses | 116
Still missing | 4
## 2. Inside
> Open the course > Assign the teacher first > Add syllabus and CO > Click the CO-PO boxes > Choose the marks structure > ?All ten cards filled? | No: Open the empty card and add > Course is ready
+ CO-PO mapping
CO | PO1 | PO2 | PO3
CO1 | 3 | 2 | -
CO2 | 2 | 3 | 1
! 3 is strong, 2 is medium, 1 is weak. Leave it empty when there is no link.
## 3. Sections
> Open Online assessments > Click Questions > Add a section > ?How to add questions? | Many: Upload Excel or create with AI > Add question and right option > Check in Preview > Make active
+ Question rows
Section | Question | Right option | Marks
Section A | Which keyword starts a loop? | for | 1
Section A | Which symbol ends a statement? | ; | 1
## 4. Upload
> Click Bulk upload > Choose what to upload > Download the template > Replace the sample rows > Choose the file > ?Any row in red? | Yes: Correct it in Excel > Upload
## 5. Attendance
> Click Students at risk > Set the minimum percentage > See the students > ?Send a message? | No: Click a student for details > Tick the students > Choose Email or WhatsApp > Check and send
+ Minimum 75%, 3 absences in a row
Student | Attendance | Absent in a row | At risk
Asha Rao | 88% | 0 | No
Ravi Kumar | 69% | 1 | Yes
Meena Das | 80% | 4 | Yes
## 6. Setup
> Click Setup > Choose programs, structures, regulations or semesters > Click Add > ?Already used by courses? | Yes: Copy it and change the copy > Save
+ General structure of 100 marks
Component | Marks
Internal | 40
End semester | 60
## 7. Online
> Click New exam > Choose course and owner > Add questions > Publish > [Student] Take the exam > ?Marks waiting? | Yes: Mark by hand or with AI > Release the result > Transfer the marks
+ Online exam
Field | Example
Exam | Unit test 1
Course | BCA101
Opens and closes | 12 Oct 2026, 10:00 to 11:00
Minutes for each student | 30
## Teaching scheme
> New scheme > Enter L, T, P and S > Check the credits > Apply to courses > Tick the courses > ?Will credits change? | Yes: Read the message first > Click Apply
+ Scheme 3-1-2
Part | Hours a week | Credits
L (lecture) | 3 | 3
T (tutorial) | 1 | 1
P (practical) | 2 | 1
Total C | | 5
## Assessment schemes
> Open Assessment schemes > Choose programwise view > Click the program and semester > Tick courses without a scheme > ?Does a scheme fit? | No: Click New scheme > Add scheme > Course shows 100%
+ Theory scheme of 100
Component | Part | Marks
Internal | Test | 30
Internal | Assignment | 10
End semester | Written exam | 60
## Student search
> Click Find student > Type name, phone, email or reg no > Click the student > Open a section > ?Need a copy? | No: Go back to the list > Export Excel or PDF
+ What you can type
Type | Finds
asha | All students with Asha in the name
BCA0 | Reg nos that contain BCA0
90000 | Phones that contain 90000
## Add data and documents in the student profile
> Find and open the student > Choose a section > Click Add > Fill the form > Drop the documents > ?Any box marked in red? | Yes: Correct it > Save > See it in the profile
+ Internship
Box | Example
Organisation | ABC Labs
Role | Intern
Mode and status | Onsite, Completed
Dates | 1 May 2026 to 30 Jun 2026
Document | certificate.pdf
## Student promotion
> Choose the class > Exclude or include cancelled > Untick those who stay > Choose the next semester > Check before and after > ?Is it right? | No: Go back a step > Promote > Undo is under Promotions made
+ Promotion
Item | Example
Program | BCA
From and to | Semester 1 to Semester 2
Students in the class | 60
Unticked | 2
Promoted | 58

@@ facultyDashboard
> [Faculty] Open today's class > Take attendance > Open the course > Add material and assignments > Create an online exam > ?Work to mark? | Yes: Enter marks or use AI > See students at risk
## 1. My classes
> Click a red or purple class > ?Which way? | Without OTP: Mark who is absent and save > Click Show codes > [Student] Enter the codes > Check the list > Attendance is saved
+ Calendar colours
Colour | Meaning
Red | Attendance missed
Purple | Today
Blue | Upcoming
Green | Attendance taken
## 2. My courses
> Open the semester > Open the course > Click a card > Click Add > ?Students submitted work? | Yes: Open Submitted work and give marks > See the results
+ Assignment
Field | Example
Title | Loops in C
Module | 2
Last date | 20 Oct 2026
Marks | 10
## 3. Live quiz
> Add live quiz > Add questions and right answers > Click Start now > [Student] Join and answer > Open live board > ?Time over? | No: Click End now to close it > See the scores
+ Live quiz
Field | Example
Title | Quick check: loops
Time | 10 minutes
Questions | 5, one mark each
## 4. Create
> Click Create with AI > Choose what to make > Choose course and modules > Choose the AI > Click Create > ?Is the result correct? | No: Edit it or create again > Give it to students
## 5. Attendance
> Click Students at risk > See why each is listed > ?Send a message? | No: Click a student for details > Tick the students > Choose Email or WhatsApp > Check and send
## 6. Online
> New exam > Add questions > Publish > [Student] Take the exam > Open responses > ?Written answers? | Yes: Read them and give marks > See the report > Send marks
+ Online exam
Field | Example
Course | BCA101
Opens and closes | 12 Oct 2026, 10:00 to 11:00
Minutes | 30
Total marks | 20
## 7. Sections
> Click Questions > Add a section > ?Many questions? | Yes: Upload Excel or create with AI > Add question and right option > Check in Preview > Publish or Make active
+ Question rows
Section | Question | Right option | Marks
Section A | Which keyword starts a loop? | for | 1
Section A | Which symbol ends a statement? | ; | 1
## 8. Teaching
> Open Teaching tools > ?Which tool? | Groups: Create a group and tick students > Make a mind map or run code > Save > Show it in class
+ Class groups by Divide automatically
Group | Students
Group A | 30
Group B | 30
## Marks entry and bookings
> Click Marks entry > ?Is the card open? | No: Only viewing is possible > Enter marks and save > Open Bookings > Choose time and room > Send for approval
+ Room booking
Field | Example
Room | Seminar room 2
Date and time | 14 Jan 2027, 14:00 to 16:00
Participants | 40
Reason | Guest lecture
## My payslips and Form 16
> Open My payslips and Form 16 > ?Is the month shown? | No: Payroll office has to process the payment > Click Download > Open My Form 16 > Download the certificate of the tax year
+ One month
Item | Amount
Earnings | 44,000
Deductions | 3,600
In hand | 40,400

## My leave and attendance
> Open My leave and attendance > Check the balance > Apply for leave > ?Approver? | Yes: Approve the leaves that wait for you > Check the calendar > ?Time wrong? | Yes: Ask for a correction > See the result in My corrections
+ One application
Field | Example
Leave | Casual leave
Dates | 07-12-2026 to 08-12-2026
Counted | 2 days
@@ booking
> [Office] Add the approvers > [Requester] Choose date and time > ?Is it free? | No: Choose another time or room > Send for approval > [Approver] Decide > ?Approved? | No: Requester sees the reason > Booking is confirmed
## 1. Set
> Open the workflow page > Add the level 1 approver > ?Second level? | Yes: Add a level 2 approver > Set Active > Requests can be sent
+ Two levels
Level | Approver
1 | Transport officer
2 | Registrar
## 2. Book a vehicle
> Enter dates and times > See the free vehicles > Click Book > Enter reason and places > Send for approval > ?Plan changed? | Yes: Cancel it in My requests > Wait for the decision
+ Vehicle request
Field | Example
From and to | 20 Jan 2027, 09:00 to 17:00
Start and destination | City campus to Science museum
Passengers | 35
Reason | Educational visit
## 3. Book
> Enter dates and times > ?Any clash in red? | Yes: Choose another time or room > Click Book > Enter reason and participants > Send for approval
+ Room request
Field | Example
Room | Seminar room 2
Date and time | 14 Jan 2027, 14:00 to 16:00
Participants | 40
## 4. Approve
> [Approver] Open Waiting for me > Click the request > Check the calendar > ?Approve? | No: Write the reason and reject > Choose the driver if needed > Approve > Requester gets an email
## 5. Bulk
> Click Bulk upload > Download the template > One row for each booking > Choose the file > ?Any clash? | Yes: Change the time in that row > Upload

@@ transport
> Add vehicles > Add routes and trips > [Student] Ask for a seat > [Office] Review the request > ?Is the seat free? | No: Choose another seat or trip > Approve and add the fee > See revenue and cost
## 1. First
> Add a vehicle > Set the seat layout and cost > Add a route with stops > Add a trip with times > ?Can staff see the pages? | No: Allow them in Menu access > Ready for requests
+ Vehicle and route
Field | Example
Vehicle | Bus 12, AC
Seats | 40
Cost per seat | 12,000
Stops in order | City centre, Lake road, Campus
## 2. Give
> Click the vehicle > Click a free seat > Search the person > Choose pick up and drop > ?Is the fee right? | No: Correct the cost per seat first > Give seat and add fee
+ Seat given
Field | Example
Student | Asha Rao, BCA001
Seat | 7
Pick up and drop | Lake road to Campus
Fee in the ledger | 12,000
## 3. Approve
> Open Seat requests > Click Review > Check the seat map > ?Approve? | No: Write the reason and reject > Approve and add fee
## 4. Ask
> [Student] Open Find transport > Choose pick up and drop > See vehicles, fee and free seats > ?Any free seat? | No: Click I need a seat here > Choose a seat > Send the request
## 5. Maintenance
> Add a maintenance plan > See the reminders > Get the work done > Click Mark as done > Enter cost and invoice > ?Does it repeat? | Yes: Next date is set by itself > Finished
+ Plan and actual cost
Field | Example
Work | Oil change
Due | 15 Feb 2027 or 20,000 km
Repeat every | 6 months
Actual cost | 4,500
## 6. Vehicle
> [Office] Set the approvers > [Requester] Choose the time > ?Is a vehicle free? | No: Choose another time > Send the request > [Approver] Approve > Trip is confirmed
## 7. Vehicles
> Open Event vehicles > Click the event > Click Give a vehicle > Choose time and vehicle > ?Is it free? | No: Choose another one > Save > Release it if plans change
+ Event vehicle
Field | Example
Event | Annual sports day
Need | 40 seats, both ways
Vehicle | Bus 12
Time | 08:00 to 18:00
## 8. Reports
> Choose the report > Choose the dates > See charts and totals > ?Is a figure unusual? | Yes: Click the bar to see its entries > Excel or print
+ Scenario analysis
Route | Seats | People | Suggestion
Lake road | 40 | 14 | A 20-seat vehicle is enough
Hill road | 40 | 46 | More demand than seats
## 9. Bulk
> Open the screen > Click Bulk upload > Download the template > Replace the sample rows > ?Any row refused? | Yes: Correct and choose again > Upload
+ Route file, one row for each stop
Route | Stop | Order
Lake road | City centre | 1
Lake road | Lake road | 2
Lake road | Campus | 3

@@ electives
> Check programs and students > Add elective requirements > Add offerings with capacity > Check available electives > ?Enough choices? | No: Add another elective > Check seats > ?Enough seats? | No: Raise the capacity > Ready for enrolment
## 1. What
> Decide how many electives > Record what is offered > Check choices > ?Both checks OK? | No: Correct what is short > Check seats > Ready
## 2. Prepare
> Check the academic year > Check regulation and semester > Check the student records > ?Do the codes match? | No: Correct the spelling or code > Start with requirements
+ Values that must be the same everywhere
Field | Example
Academic year | 2026-27
Regulation | R2026
Program code | BCA
Semester | 1
## 3. Add
> Choose year and regulation > Choose programs > Choose semesters > Enter no. of electives > ?Already saved? | Yes: Edit the saved row > Save
## 4. Add
> Choose year and regulation > Enter elective and code > Choose programs and semesters > Enter the capacity > ?Shared by programs? | Yes: Use one record for all > Save
## 5. Excel
> Download the template > One requirement in each row > Upload the file > ?Row errors? | Yes: Correct those rows > Check the grid
+ Requirement file
Academic year | Regulation | Program code | Semester | No. of electives
2026-27 | R2026 | BCA | 1 | 2
2026-27 | R2026 | BBA | 1 | 2
## 6. Check
> Choose the year > Click Load > Click Deficient > ?Enough different electives? | No: Add an offering > Status is OK
## 7. Check
> Choose the year > Click Load > Compare seats and demand > ?Are seats shared? | Yes: Look at the shared capacity result > Raise capacity if short > Status is OK
## 8. Worked
> BCA 120 + BBA 80 = 200 seats needed > Offered seats are 80 + 80 = 160 > ?Enough? | No: Short by 40 seats > Raise both electives to 100 > Seats are now 200 > Check again
## 9. Resolve
> Read the status > ?Not configured? | Yes: Add the requirement > Add offerings or seats > Run both checks again > Keep a copy of the report

@@ library
> Add libraries > Add library users > Set limits and fines > Add books > Print barcode labels > Issue books > ?Returned late? | Yes: Fine is added > Read the reports
## Library Admin Dashboard
%% Set up the library :: 1-3, 7-8
> Add the library > Add its users > Set books and days for each role > Set the late fine > Add books or upload Excel > ?Barcode on the books? | No: Print the labels > Ready to issue
+ Limits and fine
Role | Books | Days | Fine per day | Grace days
Student | 3 | 14 | 2 | 1
Faculty | 6 | 30 | 0 | 0
%% Issue, return and fines :: 4-6
> Scan the reg no > Person and photo appear > Scan the book > ?Is it allowed? | No: Read the red message > Issue this book > Later, tick it under Return > Fine is worked out
+ Book returned late
Field | Example
Due date | 10 Oct 2026
Returned on | 15 Oct 2026
Days late | 5
Fine per day | 2
Fine | 10
! For a student, 10 is added to the student ledger as Library fine. This example has no grace days.
%% Rare books and journals :: 9-10
> Mark the book as rare > Issue it with purpose and condition > Enter a journal and its frequency > Expected issues are listed > ?Did the copy come? | No: Mark it as claimed or missing > Record copy, rack and shelf
+ Journal
Field | Example
Title | Journal of Computing
Frequency | Monthly
Copy received | March 2026, 2 copies
Place | Rack 4, shelf B
%% Purchase, maintenance and reports :: 11-14
> Enter the invoice > Add items and tax > Upload the invoice copy > Add to books > ?Book needs repair? | Yes: Add it in Library maintenance > Open Reports > Share the OPAC link
+ Purchase invoice
Item | Copies | Price | Amount
Programming in C | 5 | 400 | 2,000
Discount 10% | | | -200
Total | | | 1,800
%% Problems and answers :: 15-19
> Read the message on the screen > Find it below > ?Is a page or library missing? | Yes: Ask the library admin > Correct it > Try again
## Library Master
> Create the library > Give access to users > Add the books > ?Many books? | Yes: Use Bulk upload > Make QR or barcode > Scan to test
+ Book
Field | Example
Accession no | A1001
Title | Programming in C
Author | R. Sharma
Classification | 005.13
Price | 400
## Issue, Return
> Set the fine rules > [Student] Search the OPAC and request > [Librarian] Approve > Issue the book > ?Returned on time? | No: Fine goes to the ledger > Return is saved

@@ crm2
> Lead comes from a form, email or walk-in > Counselor is assigned > Follow up > [Lead] Fill the application > Upload documents > ?Approved? | No: Send back with remarks > Pay the fee > Admit as a student
## 1. CRM 2
> Choose the academic year > Click a stage > Choose programwise or counselorwise > Click a box > ?Need the list? | No: See the conversion figures > Export or open a lead
+ Funnel of one program
Stage | Leads | Of all leads
Total leads | 200 | 100%
Applications started | 120 | 60%
Submitted | 90 | 45%
Paid | 60 | 30%
Admitted | 40 | 20%
## 1a.
> [Counselor] Choose the year > Click a stage > Open the lead > Call or message > Add the follow-up > ?Documents pending? | Yes: Open the document card > Book your queue counter
## 1b.
> Add walk-in lead > ?Already a lead? | Yes: Mark this lead as a walk-in > Assign a counselor > Generate a token > Meet the visitor > Add the follow-up
+ Walk-in lead
Field | Example
Name | Asha Rao
Mobile | 9000000001
Email | asha.rao@example.com
Program | BCA
Next follow-up | 18 Jan 2027
## 2. Quick
> Type 2 letters or a phone number > Pick the lead > See the journey bar > ?Change something? | Yes: Click Edit lead > Open the tab you need
## 3. Lead
> Enter email and phone > Click Check and continue > ?Does the lead exist? | Yes: Open that lead > Fill identity, family and CRM details > Create lead > Save each section
+ New lead
Field | Example
Email | asha.rao@example.com
Phone | 9000000001
Source | Website
Program interested | BCA
## 4. Lead
> Open Login and access > Check the username > ?New password needed? | No: Copy the present one > Generate and save login > Send by WhatsApp or email > [Lead] Log in
## 5. Collecting
> Open Payments of the lead > Choose the program > ?Money already received? | Yes: Click Accept payment > Click Create QR > Send it to the lead > [Lead] Pay > Card shows Paid > Download the receipt
+ Fees of one candidate
Fee | Amount | Paid by | Status
Application fee | 500 | UPI, recorded here | Paid
Provisional admission fee | 5,000 | Cheque 123456 | Being checked
+ Other payment link
Field | Example
Amount | 500
Purpose | Prospectus
Valid for | 7 days
## 6. Lead
> [Lead] Log in > Complete the profile > Upload documents > Fill the application > ?Any credit? | Yes: It is taken off the amount > Pay the fee > Download the receipt
+ Payment with credit
Item | Amount
Fee to pay | 25,000
Credit from provisional fee | 5,000
Pay now | 20,000
## 7. Adjusting
> Open Fees of the lead > Click Adjust on a fee > Choose waive, percent or amount > Write the reason > Save > ?Made by mistake? | Yes: Click Remove adjustment > Lead sees the new amount
+ 25% off the tuition fee
Item | Amount
Configured fee | 40,000
Adjustment | 10,000
Amount for this lead | 30,000
## 8. Lead
> [Admin] Create the workflow > Add steps and approvers > Assign programs > [Lead] Upload a document > [Approver] Review it > ?Approve? | No: Send back with remarks > Next step or Approved
+ Workflow with two steps
Step | Approver | Days
Check the document | Counselor role | 2
Final approval | Admission officer | 3
## 9. Admission
> Click a stage card > Open the lead > Check fee, documents and profile > ?All complete? | No: Finish the item shown > Click Admit > Check the reg no > Copy the login
+ Admission
Field | Example
Program | MBA
Reg no | MBA20260001
Semester and section | 1, A
Password | Shown once, copy it
## 10. Form
> New form > Drag in the fields > Set the documents > Write validation rules > ?Use another AI? | Yes: Choose Claude, OpenAI or Gemini > Save form > Assign programs > Share link or QR
+ Validation rules
Type | Rule
Mandatory | Class 12 marks at least 50%
Mandatory | Name matches the Class 12 marksheet
Additional | Father name is filled in
## 10c. Diploma block
> Add the Diploma block > Program, university and college > Year of passing > Diploma medium > ?Result declared? | No: Awaited, no score is asked > Choose the score type > Enter the score > Review and submit
+ Diploma block
Field | Declared | Awaited
Diploma program name | Diploma in Civil Engineering | Diploma in Pharmacy
Name of university | Gujarat Technological University | Mumbai University
Diploma college name | Government Polytechnic | City Pharmacy College
Year of passing | 2024 | 2026
Diploma medium | Gujarati | English
Score type and score | CGPA, 8.4 | Not shown
## 10d.
> Open Application forms > Click Application number > Switch it on > Choose a ready format or type one > Choose when it starts again > ?Numbers already used? | Yes: Enter the next number > Save > [Applicant] First save gives the next number
+ Formats and the numbers they make
Format | Starts again | First number
APP/{AY}/{NO} | Every academic year | APP/2027-28/00001
{PROGRAM}/{AYS}/{NO} | Every academic year | BCOM/27-28/00001
ADM-{YYYY}-{NO} | Every calendar year | ADM-2027-00001
APP-{NO} | Never | APP-00001
## 10e.
> Open the form > Emails > Choose an email > Design the message > Drag in images and resize them > Choose the links: Log in, Application form or both > ?Send PDFs with it? | Yes: Switch on Application form or Fees receipt > Preview and send a test > Save email setup > ?Same emails for other forms? | Yes: Click Use for other forms > [Applicant] Pays the fee and gets the email > See who opened it in Analytics
+ Application fee paid: an example
Part | Example
Message | Dear Asha Rao, we have received your application fee of ₹500
Table | Payment reference PAY-4471, payment date 5 Jan 2027
Attachments | Application form and Fees receipt (PDF)
Analytics | Sent 40, opened 30 of 40 tracked, open rate 75%
## 10f.
> Open Application forms > Click Form and receipt design > Choose Application form or Fees receipt > Receipt: choose the logo and its position > Receipt: type the header and footer > Choose a ready colour > ?Want your own colours? | Yes: Click a colour box or type its code > Open sample PDF > ?Easy to read? | No: Correct the colour with the red message > Save design > [Applicant] Next email has the new design
+ College colours: an example
Part | Colour
Form title and top line | #9f1239 (maroon)
Section heading | #9f1239 with white text
Table heading | #78716c with white text
Labels and answers | #64748b and #0f172a
Receipt: heading, table and total | #9f1239 (maroon)
Receipt: logo | Logo link, Centre, Large
Receipt: header | Phone 020 1234567, www.college.edu
Receipt: footer | Fees once paid are not refunded
## 10g.
> Open the form > Emails > Choose an email > Click Change email colours > Choose a ready colour > ?Want your own colours? | Yes: Click a colour box or type its code > ?Same for every email? | Yes: Tick Use for all five emails > Use these colours > Preview > Save email setup > [Applicant] Next email has the new colours
+ Maroon email: an example
Part | Colour
Heading | #7f1d1d to #9f1239, white text
Message | #0f172a on white
Log in button | #9f1239 with white text
Around the email | #fdf2f4
## 10h.
> New predesigned form > Choose the academic year > Choose source and UTM source > Drag the sections into order > Design the email > Choose the form colours > Send a test to me > Save form > Share the link or QR code > [Applicant] Fills in the form > ?Already a lead? | Yes: Program is added to that lead > Lead and login are made > Email goes out > Check Responses
+ One response: an example
Question | Answer
Name | Asha Rao
Level and type | UG, Degree
Program and code | Bachelor of Commerce, BCOM (filled automatically)
Country, state, district | India, Gujarat, Anand
City | Anand
Username | The email she typed
## 10i.
> Open the form > Form & validation > Programs to show > ?Show every program? | Yes: Choose All programs > Choose Only linked programs > Link or remove programs > Check the list for each year > ?Yellow message? | Yes: Link a program or correct Program master > Save form > [Applicant] First step shows only these programs
+ UG form for 2027-28: an example
Program | Linked to the form | Applicant sees it
BCA | Yes | Yes
B.Com | Yes | Yes
BBA | No | No
B.Sc | Yes, but not in Program master for 2027-28 | No
## 10j.
> Reg no setup > Add a rule for each program > Convert lead to student > Find the lead > ?Same program? | No: Choose a different program > Reg no and password > Tick lead and application data > Scholarship and concession > Check the fees > Enroll student > ?All steps done? | No: Correct the reason and Try again > Print the admission letter
+ Asha Rao joins B.Com: an example
Step | Example
Reg no format | {YY}{PROGRAM}{NO}, 4 digits
Reg no | 27BCOM0001
Provisional fee paid | ₹5,000, now in the credit ledger
Student ledger | Tuition ₹50,000 and Library ₹2,000
Merit scholarship | ₹3,000 added to the credit ledger
Staff child concession | 10% of Tuition, so ₹5,000 less
Still to pay | ₹47,000, or ₹39,000 after using the credit
## 10k.
> Make a group with filters > New campaign > Write the message > Send a test > ?Is it correct? | No: Change the message > Send now or later > See opens, fees and ROI > ?Many did not open? | Yes: Send again to them > Compare the results
+ B.Com reminder: an example
Detail | Example
Group | B.Com leads from Anand
Filters | Program is BCOM, City is Anand
Sent | 200
Opened | 90, so 45%
Applications started | 12
Cost | ₹2,000
Fees received | ₹12,000
ROI | (12,000 - 2,000) / 2,000 = 500%
! The 110 people who did not open can get a second email with a new subject.
## 10l.
> Open Application not started > Add filters > ?Remind everybody? | No: Tick some leads > Email or WhatsApp > Add the Application form button > Send
+ Leads to remind
Lead | Program | Added | What to do
Asha Rao | BCOM | 3 days ago | Email with the form link
Ravi Patel | BCA | 10 days ago | WhatsApp
## 10m.
> Open the lead > Click the envelope > Choose the sender > Write the message > Add files > Preview > ?Is it correct? | No: Change the message > Send email > See the Emails tab
+ Email to one lead
Field | Example
Subject | About your B.Com admission
Message | Dear Asha, the fee details are attached.
Attachment | fee-structure.pdf
## 10b.
> Make an email template > Choose the sender > Send test to me > ?Did it arrive? | No: Check the sender settings > Make a lead form > Link the template > Share the QR code
+ Email template
Field | Example
Subject | Welcome to our admissions
Message | Dear Asha, thank you for your interest in BCA.
Username and password | Included
Login link | Included
## 11. Campus
> Set the campus visit form > Add queue levels and counselors > Add counters > [Counselor] Book a counter > Generate a token > ?Another step? | Yes: Visitor waits for the next counter > Visit is completed
+ Queue of a program
Step | Counselor | Counter
1. Enquiry | Kavita Nair | Counter 1
2. Fee and admission | Arun Das | Counter 3
## 11b.
> Add an AI key > New agent > Choose provider and model > Write instructions or messages > Preview and test > ?Is it correct? | No: Change the text or documents > Turn it on > See the log
+ Follow-up agent
Field | Example
Type | Application fee payment
Message 1 | After 2 days
Message 2 | After 5 days
Most emails in a day | 50
## 11c.
> Open Settings > Map counselors to programs > Connect the mailbox > Make an email agent > Run it > ?Is it a real lead? | No: Reject it > Approve; the lead is created
+ Counselor mapping
Program | Place | Counselor
BCA | All | Kavita Nair
BCA | Maharashtra, Pune | Arun Das
! A lead from Pune goes to Arun Das. All others go to Kavita Nair.

@@ codeEditor
> Choose the models > Write the backend code > Save and run it > ?Any error? | Yes: Read the output and correct it > Write the page > Run the frontend > Check the result
## 1. Code editor
> Open My code editor > Choose the models > Write backend code and set result > Save > Run Backend > ?Any error? | Yes: Correct the code and run again > Write the frontend > Run frontend
## 2. Code editor interactive
> User clicks a button on the page > Page calls the backend with an action > Backend checks the action > ?Is the action known? | No: Add a branch for it in the backend > Result goes back > Page shows the rows
## 3. Custom models
> Name the model in Custom models JSON > Save > Write create, list and delete actions > ?Is it an ERP model? | Yes: Only reading is allowed > Run the page > Add and delete a test row
## 4. My AI coding 2
> Choose the menu group and page > Describe the page you want > Say read-only if needed > Generate > Run it > ?Is it right? | No: Write what to change and refine > Save the page

@@ aiAgents
> Enter title and models > Write the code or ask AI > Add sample input > Save > Run the agent > ?Is the output right? | No: Read the logs and correct it > Set the schedule > Agent runs by itself
## How to create
> Enter title and set Active > Choose the models > Write or generate the code > Add sample input > Save > Run selected agent > ?Any error? | Yes: Read the logs and correct it > Choose the schedule
+ Agent
Field | Example
Title | Weekly student count
Active | Yes
Model | User
Mode | Scheduled, Monday 09:00
## Available runtime
> input gives the values > db reads the rows > ?Send a report? | Yes: Use email.send > Set result > Output is shown
## Complete example: programwise
> Read the students of the year > Count them by program > Make the table > Send the email > ?Did it arrive? | No: Check the email configuration > Same summary is in the output
## Complete example: check database
> Read projects and publications > Find rows without a file > Make the report > Upload it to AWS > ?Did the upload work? | No: Check the AWS configuration > Email the link
## Complete example: call Gemini
> Read the submissions > Send short facts to Gemini > Gemini checks them > Upload the answer > ?Is the key saved? | No: Add it in AI configuration > Email the report
## Complete example: update
> Read the faculty > Check each one > Update the check date > Count the changes > ?Test run first? | No: Try it with one record > Email the summary
## Prompt generation
> Write what the agent should do > Choose Gemini or Ollama > Generate > Read the code > ?Is it safe and correct? | No: Edit it or ask again > Save and test
`;
export default text;
