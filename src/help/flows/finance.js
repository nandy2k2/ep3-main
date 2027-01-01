// Format: see ../guideFlows.js
const text = `
@@ fees
> Fill the fee masters > Make a fee structure > Assign it to programs > Set last dates and fine > ?Is the fee paid at the counter? | No: Student pays online or by QR code > Collect the fee > Receipt is made > Check the fee reports
## Fees Dashboard Admin
%% Make and assign a fee structure :: 1-11
> Fill fee category, fee item and quota masters > Open Fees setup > Structurewise > New fee structure > Add fee items and amounts > Save structure > Open Assigned programs > Choose year, programs, semesters > ?Is another structure already used? | Yes: Tick Replace to move them, or leave them > Assign structure > Fees are ready for the programs
+ New fee structure: BCA Regular 2026-27
Fee category | Fee item | Amount
General | Tuition fee | 40,000
General | Library fee | 3,000
General | Laboratory fee | 5,000
General | Examination fee | 2,000
! Total 50,000. Assign it to BCA, semesters 1 and 2, and the preview shows 2 program-semesters to add.
%% Last dates and late fine :: 12-14
> Open Fees date setup > New fees date setup > Choose year, programs, semesters > Enter start date and last date without fine > Add fine ranges > Try a payment date > ?Is the fine right? | No: Correct the range or amount > Save the dates
+ Example: last date without fine is 10 Aug 2026
From | To | Fine | Type
11 Aug 2026 | 20 Aug 2026 | 500 | Flat
21 Aug 2026 | 31 Aug 2026 | 50 | Per day
! Paying on 15 Aug: 500. Paying on 25 Aug: 500 + 5 days x 50 = 750. Paying on 9 Sep, after the last range: 500 + 20 days x 50 = 1,500.
%% Apply the due date to existing students :: 109
> Open Fees date setup > Click the program-semester card > ?Is the last date right? | No: Change it, it is saved first > Click Apply to existing students > Check the unpaid entries > Leave out fee items or students > Download Excel of the old dates > Click Apply due date > Ledger due dates are changed
+ BCA semester 1, new last date 31 Jan 2027
Student | Fee item | Balance | Old due date | New due date
Asha Rao | Tuition fee | 25,000 | 10 Aug 2026 | 31 Jan 2027
Asha Rao | Library fee | 0 | 10 Aug 2026 | No change, already paid
Ravi Das | Tuition fee | 40,000 | No date | 31 Jan 2027
! 2 entries of 2 students change. Amounts and payments stay the same.
%% Collect a fee at the counter and give the receipt :: 15-18, 21
> Open Fees from ledger > Search and pick the student > Load the unpaid fees > ?Does the student have a ledger? | No: Match the fees and create it > ?Is it after the last date? | Yes: Late fine is added by itself > Tick items and enter amounts > Choose the payment mode > Click Collect > Download or print the receipt
+ Student pays part of the fee
Fee item | Balance | Receiving now | Balance after
Tuition fee | 40,000 | 25,000 | 15,000
Library fee | 3,000 | 3,000 | 0
Laboratory fee | 5,000 | 0 | 5,000
! Receipt total 28,000. In cash: 56 notes of 500. Balance left on these items: 20,000.
%% Collect by QR code :: 19-20
> Pick the student and fee items > Choose QR code as the mode > Choose the payment gateway > Create QR code > [Student] Scan and pay > ?Did the gateway confirm? | No: Check it under QR payments > Receipt opens by itself
+ Create QR code
Field | Example
Payment mode | QR code
Gateway | Cashfree
Amount | 15,000
Valid for | 15 minutes
! After payment the ledger shows 15,000 paid, and the student can download the receipt on the phone.
%% Find a receipt and set the receipt design :: 22, 27
> Open Fees reports > Receipt search > Type name, reg no or receipt no > ?Too many results? | Yes: Add search field, such as program > Click the receipt > View, print or download
%% Credit ledger: ad hoc and advance money :: 23-26, 28
> Open Credit ledger > Collect ad hoc fee > Money is saved as credit > Open Counter fee with credit > Pick the student > Credit is taken off first > ?Is anything left to pay? | No: Fee is paid from credit only > Collect the rest > Used credit cannot be used again
+ Credit used for a fee
Item | Amount
Credit available | 10,000
Fee to collect | 25,000
Use for this payment | 10,000
Collect now | 15,000
! The fee balance becomes 0 and the 10,000 credit is marked as utilized.
%% Miscellaneous fees :: 29-31
> Open Counter fee > Miscellaneous fees > ?Is the person a student? | No: From non students: type the details > Find the student > Add fees with quantity and amount > Choose payment mode and collect > See it in the report
+ Fees added to one receipt
Fee | Quantity | Amount | Total
Bonafide certificate | 2 | 100 | 200
ID card replacement | 1 | 250 | 250
! Receipt total 450. The student fee ledger does not change.
%% Refund a fee :: 32-34
> [Admin] Set the refund workflow > [Accounts] Initiate the refund for each fee item > ?Do all levels approve? | No: Refund is rejected > [Accounts] Pay refund: date, mode, reference > Print the refund receipt > See the refund report
+ Fee refund request
Fee item | Paid | Refund
Tuition fee | 25,000 | 10,000
Library fee | 3,000 | 0
! After approval and payment, 10,000 is recorded as refunded. The paid amount in the ledger stays 25,000.
%% Cancel a receipt :: 35
> Open Receipt cancellation > Find the receipt with filters > Tick one or more receipts > ?Is it the right receipt? | No: Clear the tick and search again > Write the reason and cancel > Paid goes down, balance goes up
+ Before and after cancelling a receipt of 3,000
Library fee | Paid | Balance
Before | 3,000 | 0
After | 0 | 3,000
%% Post-dated cheques (PDC) :: 36-38
> Accept cheques > Pick the student > Enter each cheque and its fees > PDC receipt is made > Alert shows when the date is near > ?Did the bank clear it? | No: Mark as Bounced or Returned > Mark as realised > Ledger is updated and fee receipt made
+ Two cheques from one student
Cheque no | Bank | Cheque date | Amount | For
100201 | State Bank | 05 Sep 2026 | 20,000 | Tuition fee
100202 | State Bank | 05 Dec 2026 | 20,000 | Tuition fee
! The ledger does not change until you mark a cheque as realised.
%% Cancel an admission :: 39-41
> Open Cancel an admission > Find the student > Paid fees are loaded > ?Give a refund? | No: Choose No refund > Enter the refund for each fee > Check the total and confirm > Student is inactive > Print the receipt
+ Refund worked out for a cancellation
Fee item | Paid | Refund | Kept as charges
Tuition fee | 25,000 | 20,000 | 5,000
Library fee | 3,000 | 3,000 | 0
! Refund 23,000 and administrative charges 5,000. This cannot be undone on the screen.
%% Transfer a student to another program :: 42-45
> Open Transfer program > Find the student > Choose new year, program, semester > New fees are loaded > Enter the amount to carry forward > ?Is a refund or cheque still open? | Yes: Finish or cancel it first > Confirm the transfer > Collect new fees with credit
+ Transfer from BCA to BBA
Item | Amount
Total paid in BCA | 28,000
Carry forward | 25,000
Administrative fees | 3,000
BCA balance after transfer | 0
! 25,000 is in the credit ledger and can be used for the BBA fees.
%% Upload cancellations or transfers from Excel :: 46
> Click Upload from Excel > Download the template > Replace the sample rows > Choose the file > ?Any row with an error? | Yes: Correct that row and choose the file again > Upload
%% Scholarships and concessions :: 47-55
> Open Scholarships and concessions > Choose scholarship or concession > Click Add > Choose who gets it and how much > Switch on existing or new students > ?Does it overlap another one? | Yes: Correct it, or click Save anyway > Save and give > Print the grant letters
+ Two examples
Name | Who | Gives | Goes to
Girls merit scholarship | BBA, Female | 10,000 | Credit ledger
SC tuition concession | BBA, SC, semester 1 | 25% of Tuition fee | Student ledger
! With a tuition fee of 40,000, the concession is 10,000 and 30,000 is left to pay.
%% Student pays with credit :: 56-57
> [Student] Open Pay fees online 2 with credit > [Student] See the fees that are due > [Student] Choose the fees > ?Any unused credit? | Yes: Choose how much credit to use > [Student] Pay the rest online > Fees are updated > [Student] Download the receipt
+ Fee of 30,000 with 10,000 credit
Item | Amount
Fee due | 30,000
Credit used | 10,000
Paid online | 20,000
! The credit is marked as used and cannot be used again.
%% Add a quota or category :: 74-76
> Open Fees setup > Quotas and categories > ?What is missing? | Quota: Click Add quota | Category: Click Add category > Type the names, separated by commas > Add > Choose it when you assign a fee structure
+ Three new names
List | Name | Description | In the dropdown
Quota | Management | Management seats | Yes
Quota | NRI | | Yes
Category | EWS | Economically weaker section | Yes
! Write the name exactly as it is on the student, or the fee will not match.
%% Assign a structure by admission year :: 68-69
> Open Fees setup > Assign structure advanced > Assign structure > Choose the structure > Choose admission year and academic year > Choose programs, semesters, categories, quotas > ?Is another structure already used? | Yes: Tick Replace to move them, or leave them > Assign > Check the list
+ Two assignments for BCA semester 3
Admission year | Academic year | Category | Quota | Structure | Total
2025-26 | 2026-27 | General | Management | BCA 2025 batch | 60,000
2024-25 | 2026-27 | General | Management | BCA 2024 batch | 52,000
! Students of the same semester pay by the year they joined.
%% Advanced fee collection and cheque receipt :: 70-73
> Open Counter fee > Advanced fee collection > Find the student and Load fees > ?Does the ledger exist? | Yes: Its balance is shown, collect it > Check the ticked details > Choose the structure if several match > Create ledger > Credit is taken off first > ?Is it paid by cheque? | Yes: Receipt says subject to realisation, and the ledger waits > Collect and give the receipt
+ Matching a student
Detail | Student | Ticked
Admission year | 2025-26 | Yes
Academic year | 2026-27 | Yes
Program | BCA | Yes
Semester | 3 | Yes
Category | General | Yes
Quota | not set | No
! With Quota unticked, BCA 2025 batch matches and a ledger of 60,000 is created.
%% Cheques: receipt, deposit and reconciliation :: 82-87
> Take the cheque at the fee counter > Receipt says subject to realisation > Cheque waits in Cheques held > Reminder shows on the cheque date > Mark as deposited > ?Did the bank pay it? | No: Mark as Bounced with the reason > ?Do you have the bank statement? | No: Click Accept as realised > Upload the statement and post the matched rows > Student ledger is updated > Final fees receipt is made
+ Three cheques and the bank statement
Cheque no | Bank | Cheque amount | In the statement | Result
100201 | State Bank of India | 20,000 | SBI, 20,000 | Matched, posted
100305 | HDFC Bank | 7,500 | no bank, 7,500 | Check bank, tick if right
100410 | ICICI Bank | 5,000 | ICICI, 4,500 | Amount differs, not posted
! SBI and State Bank of India are the same bank for the match. Zeros in front of a cheque number do not matter.
%% Ledger mapping: send payments to the accounts :: 92-98
> Open Ledger mapping > Map ledgers > Set All programs once > Open a program that is different > Save mapping > Open Not mapped > ?Is anything missing? | Yes: Tick them and choose the ledger > Open Analyse and post > Choose the dates and Analyse > ?Are the entries right? | No: Correct the mapping and analyse again > Post now > See Posting history
+ Mapping
Type | Program | Fee head or mode | Ledger
Fee head | All programs | Tuition fee | Tuition income
Fee head | BCA | Laboratory fee | BCA lab income
Payment mode | All programs | UPI | State Bank account
Payment mode | All programs | Cash | Cash in hand
+ BCA student pays 25,000 tuition by UPI and 2,000 lab fee in cash
Ledger | Debit | Credit
State Bank account | 25,000 |
Cash in hand | 2,000 |
Tuition income | | 25,000
BCA lab income | | 2,000
! Debit and credit are both 27,000. One voucher is made for each day and payment ledger.
%% Accounting entries at the time of payment :: 103-108
> Collect in Advanced fee collection > ?Is it a cheque? | Yes: The entry waits until the cheque is realised > ?In Ledger mapping? | No: Financial Accounting mapping is tried > ?Is a ledger found? | No: Map it, then use Analyse and post > Voucher is made > Voucher number shows on the screen
+ BCA student pays 25,000 tuition by UPI
Ledger | Debit | Credit
State Bank account | 25,000 |
Tuition income | | 25,000
! The receipt number and student name are written in the voucher.
%% Problems, screen details and checks :: 58-67, 77-81, 88-91, 99-102
> Read the message on the screen > ?Is the page missing? | Yes: Ask for it in Menu access > Search the problem below > Correct the record > Load the student again
## Fee Configuration And Approval
> Create fee books, groups and items > Add fee rows or upload Excel > Submit for approval > ?Approved? | No: Correct the row and submit again > Status becomes Active > Check the fee model report
+ One fee configuration row
Field | Example
Academic year | 2026-27
Program | BCA
Semester | 1
Fee group | Academic
Fee item | Tuition fee
Amount | 40,000
## Student Ledger, Application, And Installments
> Filter the students > Select students and fee items > Apply the fees > Check amount and due date > ?Concession or installments? | Yes: Send the change for approval > Print the student ledger
+ One ledger row
Field | Example
Student | Asha Rao, BCA001
Fee item | Tuition fee
Amount | 40,000
Concession | 5,000
Paid | 25,000
Balance | 10,000
! Balance = 40,000 - 5,000 - 25,000 = 10,000.
## Counter, Online Payment
> Search the student > Load unpaid fees > ?Pay at the counter? | No: Student pays through the online gateway > Enter amount, date and mode > Save the payment > Give the receipt
+ Cheque payment at the counter
Field | Example
Received amount | 10,000
Payment date | 08 Aug 2026
Mode | Cheque
Cheque no and bank | 100305, State Bank
## Fees Reports And Dashboards
> Decide what you want to know > Choose the report > Add only the filters you need > ?Is a figure unusual? | Yes: Click it to see the students > Print or export
+ Which report to open
Question | Report
Who has not paid? | Pending fees
What was collected today? | Daily collection or paid report
How much per program? | Programwise report
What does one student owe? | Student ledger

@@ finance
> Set up the chart of accounts > Set the fee accounts > Enter or post vouchers > Match the bank statement > ?Do bank and books agree? | No: Find the missing or wrong entry > Compare with the budget > Read the financial statements
## Financial Accounting Dashboard
> Choose the financial year > Set the account heads > Set fee accounts > Load the fees and post them > Upload the bank statement > Match the lines > ?Is the difference zero? | No: Match or record the missing lines > Finish reconciliation > Open the statements
+ Bank reconciliation on 31 Aug 2026
Item | Amount
Balance in your books | 5,00,000
Add: cheques given, not yet cleared | 40,000
Less: deposits not yet in the bank | 25,000
Expected bank balance | 5,15,000
Bank statement balance | 5,15,000
! The difference is 0, so Finish reconciliation can be used.
+ Fee accounts (one row for all fees)
Field | Example
Receivable account | Student fees receivable
Income account | Tuition fee income
Collection account | Fee collection
Concession account | Fee concession
## Dashboards: start here
> Open the module dashboard > Choose the financial year > Click a card > Open a screen > ?Add something? | Yes: Use Add; checks show under each field > Use the path at the top to go back
## Financial Accounting & Statements: setup and vouchers
> Add accounts and parties > Click New voucher > Choose the type and date > Add debit and credit lines > ?Are debit and credit equal? | No: Correct the lines; Save stays off > Save the voucher > Number is given by itself
+ Payment voucher: electricity bill
Account | Debit | Credit
Electricity expense | 18,500 | 0
Bank account | 0 | 18,500
Total | 18,500 | 18,500
! Saved with a number such as PAY/2026-27/0001.
## Financial Accounting & Statements: reports
> Open a report > Choose the financial year > Enter dates if needed > Click Load > ?Is it empty? | Yes: Check the year, dates and filters > Click a figure for its entries > Print or export
+ Small trial balance
Account | Debit | Credit
Bank account | 81,500 | 0
Electricity expense | 18,500 | 0
Tuition fee income | 0 | 1,00,000
Total | 1,00,000 | 1,00,000
! Debit and credit totals must always be the same.
## Budgeting & Budgetary Control
> [Department] Add the annual budget > [Approver] Review it > ?Approved? | No: Correct it and send again > Record purchase orders > Money is spent through vouchers > ?Need more budget? | Yes: Add a revision and get it approved > See budget against actual
+ Budget of the Science department
Item | Amount
Approved budget | 5,00,000
Revision approved | 50,000
Revised budget | 5,50,000
Actual spent | 3,20,000
Available (revised - actual) | 2,30,000
Open purchase orders | 80,000
Uncommitted | 1,50,000
## Cost Accounting & Cost Centres
> Add cost centres > Tag voucher lines with a cost centre > Add allocation rules > ?Do targets add to 100? | No: Correct the percentages > Enter student strength > See cost per student
+ Allocation rule and cost per student
Item | Example
Source cost centre | Administration, 1,00,000
CC01 Science gets 60% | 60,000
CC02 Commerce gets 40% | 40,000
Science direct cost | 5,40,000
Science students | 120
! Science total 6,00,000 / 120 students = 5,000 for each student.
## Finance dummy data generator
> Open the page in Settings > Choose the financial year > ?Use existing users? | No: New dummy people are created > ?Use existing programs? | No: New dummy programs are created > Confirm and generate > ?Did every step finish? | No: Read the message, delete and try again > Open the screens and practise > Delete the dummy data
+ What to choose
Choice | Example
Financial year | 2026-27
Use existing users | Not ticked
New students | 10
New employees | 3
Use existing programs | Not ticked
New programs | 3
! 30 fees are created: 3 fees for each of the 10 students.
## GST data generator
> Open the page in Settings > Choose year, institution and state > ?Use your accounting vouchers? | No: Choose Sample figures and entries for each month > Check the GST treatment of each account > Say if the amounts include GST > Generate GST data > ?Did every step finish? | No: Read the message, delete and try again > Open the GST reports and practise > Delete the generated data
+ Hall rent of 11,800 received, amount includes 18% GST
Item | Amount
Voucher amount | 11,800
Taxable value | 10,000
CGST 9% | 900
SGST 9% | 900
! 11,800 x 100 / 118 = 10,000. For a customer in another state it is IGST 1,800.

@@ feeAccounting
> Create the accounts > Add one test fee > Save the mapping, not enabled > Preview the posting > ?Is the preview right? | No: Correct the accounts or fee row > Enable the mapping > Collect the fee > Reconcile fees and accounts
## About this worked guide
> Read the example first > Use a test institution > Follow sections 1 to 7 in order > ?Do your figures match? | No: See section 9 > Use it for real fees
## 1. Prepare
> Log in to the right institution > Find the student by reg no > ?Is it a test setup? | No: Get approval before adding sample entries > Use a separate test fee item > Start the setup
## 2. Create
> Create the account groups > Create each account > ?Is each name used once? | No: Rename the duplicate > Use four different accounts > Accounts are ready
## 3. Add
> Filter the ledger by reg no > ?Does the test fee exist? | Yes: Use it, do not add another > Enter the fee of 50,000 > Save once > Balance shows 50,000
## 4. Configure
> Enter the mapping > Keep Enabled off and save > Preview the test fee > ?Any error shown? | Yes: Correct the account or source > Tick Enabled > Confirm and save
## 5. Verify
> Wait for the posting > Preview again > Open reconciliation > ?Is the difference 0? | No: Open the audit entries > First posting is correct
## 6. Collect
> Load the unpaid fee > Select only the test item > Collect 20,000 > Check the balance is 30,000 > Collect 10,000 more > ?Is the balance 20,000? | No: Check the receipts > Reconcile again
## 7. Cancel
> Find receipt R2 > Cancel it with a reason > Paid goes back to 20,000 > Add a concession of 5,000 > ?Is the balance 25,000? | No: Reload and check the row > Reconcile
## 8. Optional
> Decide what changed > ?Is it a scholarship row? | Yes: It needs its own mapping > Correct it at the source screen > Wait for the posting > Reconcile

@@ purchaseNew
> [Requester] Create and submit the indent > [Approver] Approve the indent > ?Is it in stock? | Yes: [Store] issues the stock > [Purchase officer] Create the RFP > [Vendor] Submit the bid > [Purchase officer] Compare and make the PO > [Vendor] Deliver the goods > [Store] Check quality > [Vendor] Send the invoice > [Finance] Approve and pay
## 1. Start
> Find your role in the table > ?Is it a new institution? | Yes: Do chapters 3 to 5 first > Open the chapter of your work > Follow its steps
## 2. Follow
> Indent > Approval > RFP and bids > Purchase order > Delivery and quality check > ?Accepted? | No: Goods are returned > Invoice > Payment
## 3. Prepare
> Check the institution > Create the budget category > Create the budget item > [Approver] Approve it > ?Is money left in it? | No: Ask for more budget > Give page access to staff
+ Budget for the example
Field | Example
Department | Science
Academic year | 2026-27
Category | Laboratory supplies (Consumable)
Approved amount | 50,000
## 4. Configure
> Open the workflow page > Choose department or store > Add level 1 approver > ?Second check needed? | Yes: Add level 2 as a new row > Set Active to Yes > Test with one indent
+ Two approval levels
Level | Approver | Active
1 | Head of Science | Yes
2 | Principal | Yes
## 5. Set up
> Add the store > Add items to the store > Assign users to the store > [Requester] Open Create indent > ?Is the store shown? | No: Check email and Active status > Ready to use
+ Store and item
Field | Example
Store | Science store
Item | Microscope slides (box of 50)
Category | Laboratory supplies
Approximate price | 100
## 6. Create
> Open Create indent > Choose store and item > Enter the quantity > ?Is it within the budget? | No: Lower the quantity or ask for budget > Save as draft > Tick it and submit
+ Indent used in this manual
Field | Example
Department | Science
Item | Microscope slides
Quantity | 10
Unit value | 100
Estimated total | 1,000
## 7. Review
> Open the approval page > Check item, quantity and total > ?Is it correct? | No: Return it with a reason > Approve > ?Is there another level? | Yes: Next approver decides > Indent is approved
## 8. Issue
> Open approved indents > Check the stock > ?Is there enough? | No: Click Shortage PR > Click Issue stock > Check the issued quantity
+ How the shortage is worked out
Item | Quantity
Requested | 10
Already issued | 0
Available | 4
Shortage PR | 6
## 9. Assign
> Choose the category > Select the purchase officer > Set Active and save > [Purchase officer] Open the workbench > ?Are the indents shown? | No: Check the email and category > Start the RFP
## 10. Prepare
> Tick approved indents > Check item and description > Enter title and dates > Enter terms > Upload documents > ?Is the selected count right? | No: Correct the ticks > Create RFP once
## 11. Approve
> Open RFP approval > Check items, dates and terms > ?Is it correct? | No: Return with a reason > Approve > ?Last level? | No: Next approver decides > RFP is approved
## 12. Create
> Create the vendor > Give the login safely > [Vendor] Log in > Complete the profile > ?All documents there? | No: Upload the missing ones > Vendor is ready
## 13. Assign
> Choose the approved RFP > Choose the vendors > Save > [Vendor] Refresh Assigned RFPs > ?Is the RFP shown? | No: Check institution and vendor status > Vendor can bid
## 14. Submit
> [Vendor] Open the assigned RFP > Enter price, GST and other cost > Submit the bid > Bid is locked > ?Is a correction needed? | Yes: Office makes it editable > Upload documents
+ How a bid is worked out
Part | Amount
10 units x 100 | 1,000
GST 18% | 180
Freight | 50
Total | 1,230
## 15. Compare
> Load the bids > Compare price and technical points > ?Does a bid need correction? | Yes: Make it editable > Choose the bid > Create PO once > [Approver] Approve the PO
## 16. Schedule
> [Vendor] Schedule the delivery > [Store] Count the goods > Enter accepted and returned > ?Do they add up to delivered? | No: It stays partially checked > Print GRN or return note
+ Quality check
Item | Quantity
Delivered | 10
Accepted | 8
Returned | 2
## 17. Create
> [Vendor] Select the PO > Load accepted items > Enter the quantity > ?More than accepted? | Yes: Lower it to the accepted quantity > Create invoice once > Upload the invoice copy
+ Invoice for accepted goods
Part | Amount
8 units x 100 | 800
GST 18% | 144
Total | 944
## 18. Review
> [Finance] Open Invoice approval > Check PO, delivery and tax > ?Is it correct? | No: Return with comments > Approve > Invoice is ready for payment
## 19. Create
> Find the approved invoice > Enter mode, date and reference > Create payment voucher once > [Finance] Approve each level > ?Final approval done? | No: Status stays Voucher Pending > Status is Paid
## 20. Use
> Choose status, aging or history > Set the filters > ?Is a payment late? | Yes: Open the invoice and see its level > Print or export
## 21. Print
> Select the record > Click Print > ?Is it for blockchain? | Yes: Use the separate Register button > Save the copy in the file
## 22. Generate
> Use a test institution > Enter batch and year > Choose users for each stage > Confirm > Open a scenario > ?Finished practising? | No: Try the next level > Keep the sample apart from real data
## 23. Worked
> Create the budget > Submit the indent > Approve and create the RFP > Accept a bid > Receive 8 of 10 units > Approve invoice of 944 > ?Do all references match? | No: Check that stage again > Payment is recorded
## 25. Page
> Find the page in the list > ?Can you open it? | No: Ask for it in Menu access > Use it as described in its chapter

@@ purchase2
> Create the masters > [User] Raise an indent > [Store manager] Check the stock > ?Is it in stock? | Yes: Allot the quantity > Raise a store PR > Assign the PO creator > [PO creator] Create the PO > [Approver] Approve the PO > Gate pass, quality check, GRN > Stock is updated
## Business Purpose
> [User] Indent > [Store manager] Allot or raise PR > ?Need to buy? | No: Print the allotment > PO and approval > Quality check > Stock goes up
## Master Data Setup
> Add departments > Add units, types and categories > Add items > Add stores and store users > Add vendors and their rates > ?Is a list empty in the indent? | Yes: Add the missing master > Ready to use
+ One item with its vendor
Field | Example
Item code and name | ST-001, A4 paper
Type and category | Consumable, Stationery
Unit | Box
Vendor and rate | City Traders, 250
## Indent Request And Store Allotment
> [User] Choose department, store, items > Submit the request > [Store manager] Open the request > ?Is there enough stock? | No: Allot part; the rest stays as shortfall > Enter allotted quantity > Print and sign
+ Allotment of A4 paper
Requested | In stock | Allotted | Shortfall
20 | 12 | 12 | 8
## Store PR And PO Assignment
> [Store manager] Open Store PR request > Choose the items and quantity > Submit the PR > Open Assign PO creator > Choose the user and save > ?Can the user see the PR? | No: Check the assigned email > PO creator starts
+ Store PR
Item | Make | Quantity | Remarks
A4 paper | Any 75 GSM | 8 | Shortfall of the indent
## PO Creation, Local PO
> [PO creator] Open the assigned PR > ?Is there a PR? | No: Use Local PO and choose the items > Create the PO > Add terms > Save as draft > Submit > [Approver] Approve each level > PO is approved
+ Purchase order
Item | Quantity | Rate | Amount
A4 paper | 8 | 250 | 2,000
## Gate Pass, Quality Check
> Create the gate pass > Receive the goods > Enter approved and rejected > ?Any rejected? | Yes: Enter the returned quantity > Stock goes up > Create the GRN
+ Quality check
Received | Approved | Rejected | Returned
8 | 7 | 1 | 1
! Stock goes up by 7.
## Reports, Prints
> Update the institution details > Upload signatures > Open the document page > Click Print > ?Is a signature missing? | Yes: Upload the user signature > File the copy
## Common Issues
> Find what is missing > ?Is it a list value? | Yes: Check the master and its status > Check the user mapping > Refresh the page
`;
export default text;
