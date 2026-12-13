# SEC CAMPUS

A working campus services portal with a shared sign-in, role-specific workspaces, SQLite persistence, and a Worker build for private Sites hosting. The local edition requires **Node.js 24 or later**. It has no npm installation step.

## Start the demo

1. Extract the entire OneCampus folder. On Windows double-click **Start OneCampus.cmd**. On other systems open a terminal in the folder and run `node local.mjs`.
2. Open **http://127.0.0.1:4173** in the browser on that computer. Leave the terminal open while using the app.
3. Pick a demo account and choose **Open demo workspace**. For manual sign-in, the role ID is the college ID, for example `student`, `faculty`, or `warden`. The sample password is `OneCampus-Demo`.
4. Sign out to experience another person's handoff. The HOD account also has a faculty workspace under Profile. Changes survive a server restart in `data/campus.sqlite`.

The demo students are Sridhar and Rithika. Directory includes official staff listings for Shreenivasa Engineering College (Autonomous), with links to each source. Staff directory entries are informational. The sample college has two students and synthetic marks, attendance, events, and resources. Demo users share a database. Use the clean college mode below for actual accounts.

The principal can filter published class timetables by department, year and section on Overview. Office staff can publish schedules for a department in Directory. A head of department publishes for their own department. Older timetable entries without a recorded year appear under Unspecified.

## Class advisors and student requests

The HOD opens Structure → Class advisors, selects a department/year/section and assigns a faculty member from the same department. Each class has one advisor. A faculty member can advise multiple classes. The student sees their advisor in Structure, and faculty see the rosters they advise. Advising gives request-review responsibility without changing a faculty member’s teaching assignment.

Every new student request, including a custom service or supervisor review, first goes to the named class advisor, department HOD and Principal, in order. The service’s specialist tasks then run in their configured order. For example, a hostel pass goes to the warden for a manual guardian call and pass issuance before gate checkout and return. General academic approval steps are performed once. Distinct tasks such as certificate authorization or verifying marks retain their own steps.

The request records its class at submission. Reassigning that class immediately transfers pending advisor reviews to the new advisor. Requests cannot be submitted without an assigned advisor. The original seeded demo class starts with Vetrivel S. Requests already in progress before this release keep their recorded routes; returned student requests restart on the new route when resubmitted.

## College reporting structure

The Chairman oversees the Principal, Special Officer and Director as peers. HODs and the Hostel Warden report to the Principal. Faculty report to their department HOD. Students report to faculty assigned to their department, study year and section. The Structure page shows these reporting lines. Supervisor review sends a matter to the submitting role’s immediate superior. A person cannot approve their own request. Functional services, including financial and guardian approvals, retain their designated approvers.

The Director and Special Officer have their own demo workspaces. Their leadership title gives them no academic, hostel, finance or account-administration permissions. The Chairman sees aggregate reports and leadership reviews. Administrative, gate, guardian and other operational accounts retain their service-specific permissions outside the chart.

Use Accounts → Academic assignments as a system administrator to set department, second/third/final year, and optional section. Blank section represents an unsectioned cohort. Existing academic accounts without a year need assignment before faculty access to their cohort becomes available. Onboarding CSV supports a year column with 2, 3, or 4. Separate first-year arrangements are outside the supplied chart.

## Try the cross-role workflows

| Workflow | Path through the application |
|---|---|
| Hostel outing | Student → Services → Hostel gate pass. Submit the dates and reason. After the class advisor, HOD and Principal approve, the warden calls the registered guardian and records the response. Warden issues an approved pass. Gate records checkout and later the return. Each decision has a note and timestamp. |
| Academic review | Faculty → Academics. Record a session or save a mark as a draft. HOD publishes it. The student can see the published result and request a mark review. HOD can record a corrected result with a reason. |
| Fees | Accounts → Finance. Record a charge or payment with a unique reference. The student opens the receipt and prints it or saves it as PDF. The manager can authorize a reversal using the original payment reference. |
| Certificate | Student → Services → Bonafide certificate. After the academic approvals, the office verifies enrollment and the Principal authorizes the certificate. The student's completed request contains a printable certificate and verification QR. On a local server the QR resolves on that computer. Use a reachable deployment to verify from another device. |
| Digitize a service | Office, manager, or system administrator → Directory → Create service from form. Enter labels manually or upload a PNG/JPEG in the Windows edition. Review extracted labels, choose approving offices, then publish. Students can fill the resulting form and track each step. |
| Careers and campus resources | The relevant office publishes books, lab equipment, rooms, placements, internships, clubs or events in Directory. Students choose a listed resource in Services. Career applications check the minimum published average. Room booking checks overlaps. |
| Onboarding | Office or administrator → Accounts. Create a single account or download the CSV template, fill it in Excel, save as UTF-8 CSV and preview the batch. A duplicate or invalid row rejects the entire batch. |
| Management | Chairman, principal, manager and HOD → Reports. Review department aggregates and export a CSV. HOD reports are department-scoped. Administrator and principal have audit history. |
| Notices | Staff publish a notice in Directory and select the relevant section. The notice question form retrieves the closest matching published text with the source title and date. |

## Service coverage

The catalog includes leave, on-duty permission, attendance corrections, mark review, profile corrections, certificates, no-dues clearance, scholarships, concessions, fee discrepancies, complaints, maintenance, purchases, room bookings, faculty substitution, library reservations and returns, equipment loans and faults, placement and internship applications, club memberships, event registrations, hall tickets, and hostel passes. Each service has an owner, required approvals, history, inbox notifications and a return/resubmission path. Changes to an approval route apply to new requests. Returned hostel or room requests requiring new dates should be declined and filed again with the revised dates.

Service workflows record decisions. Staff maintain the corresponding official register where a separate record edit is required. Fee concessions post directly to the ledger. Payment entry records money received by Accounts. Online payment processing is outside this build. Academic alert calls were deferred in the project brief.

## Weekly scheduling and gate verification

Office staff and HODs publish dated class slots in Directory with a start, end, room, lecturer, year and section. The weekly view starts on Monday. Sunday appears when it has a scheduled class. Publication checks for overlapping room, lecturer and cohort bookings. Older free-text schedules are visible, and their times and rooms are checked when the original entry includes a recognizable time range. Missing legacy details limit conflict detection.

After warden approval the student opens the hostel request to show its QR. On browsers offering camera access and native QR detection, gate staff can scan inside the gate console. They can also open the QR with a phone camera, paste the link, or enter the pass reference on Overview. Verification displays the student and trip. Select checkout or return and confirm. Checkout must be within the approved window, using India time for local date-times. Gate staff can record an overdue return. A scan alone never changes a movement.

## Analyzer

Faculty can inspect assessment and attendance evidence by subject and topic, record a dated teaching follow-up, and compare published percentages for the same section before and after that date. Evaluation compares three-neighbour forecasts with the preceding assessment on the same historical cases, reporting mean absolute error in percentage points.\n\nThe topic table combines recorded session attendance with published assessment scores and identifies topics for review. The forecast is a weighted three-nearest-neighbour regression fitted from chronological assessment pairs for the same subject in the viewer's permitted records. Its features are the preceding assessment percentage and recorded attendance up to that date. It displays an estimate once there are three historical examples. It does not trigger academic or disciplinary action. The included data demonstrates behavior. The estimate has not been validated on college outcomes.

Complaint similarity uses word overlap to suggest related open reports for authorized reviewers. Notice lookup uses keyword overlap. The scan-to-form workflow uses installed Windows OCR and human-reviewed fields and approvals. It requires an installed Windows OCR language pack. Hosted users can enter the same fields manually.

## Clean college mode

Use a **fresh data directory** and create your own administrator. The server will refuse college mode against a demo database. From PowerShell, in the project folder:

```powershell
$env:ONECAMPUS_MODE='college'
$env:ONECAMPUS_DATA='data-college'
$env:ONECAMPUS_ADMIN_PASSWORD=[Net.NetworkCredential]::new('',(Read-Host 'Initial admin password, at least 16 characters' -AsSecureString)).Password
node local.mjs
```

Sign in as `admin`. Create department staff, guardian accounts, and students. Assign matching department and section values to faculty and students. Enter the student's registered guardian contact. Use Accounts to assign additional workspace roles. The administrator password is used only on first initialization. Stop the local process before backing up its SQLite directory. Keep the backup private. For a hosted college deployment, provision a separate empty database and set college mode and the initial admin secret before first use.

## Registration and notification email

Single-account registration and CSV onboarding require an email address. A successful registration creates a welcome message in the account’s Inbox and queues an email. The same inbox records request submissions, approvals, academic updates, and fee activity. Users can open a notification, mark all as read, and control activity email in Profile. Welcome emails never include passwords. Existing accounts can add a contact email for future activity.

The site administrator configures these server-side environment variables for outbound email:

| Setting | Value |
|---|---|
| RESEND_API_KEY | Secret Resend API key authorized to send from the college domain |
| SECCAMPUS_EMAIL_FROM | Sender address on a domain verified with Resend |
| SECCAMPUS_PUBLIC_ORIGIN | Reachable HTTPS site origin to include a sign-in link to the inbox |

**Accounts → Email delivery** shows the latest 100 eligible notifications. Messages wait for sender setup when credentials are missing. A provider acceptance acknowledges submission. **Check delivery** retrieves the latest provider event, including delivered, delayed, bounced, or rejected. The receiving mail system controls inbox or spam placement.

A saved business action and its notification commit together. A delivery lease and provider idempotency key protect retries. Temporary failures back off. After a prolonged ambiguous delivery the queue shows **Needs delivery review** for reconciliation against provider logs. Demo identities receive in-app updates only. Changing an address or disabling activity email cancels eligible pending sends to the old destination. The local server checks the queue every minute. The hosted worker processes batches on authenticated activity and explicit admin processing, and exposes a scheduled handler for installations with a configured scheduler.

## Manual guardian contact

For ordinary student services, the assigned class advisor calls the registered guardian during the first review. Confirmed permission advances the request to the HOD. For a hostel outpass, the advisor reviews the application, the HOD and Principal approve it, and the warden makes the manual call before issuing the pass. The guardian can respond using an ordinary phone.

Office staff and administrators maintain guardian names and international numbers under Accounts. A guardian website account or PIN is unnecessary. The assigned caller sees the registered number while handling the call. Demo students support simulated outcomes. Permission given or declined requires staff to confirm identity verification. No answer and unverified identity leave the request pending. History records the caller, time, outcome and note. Pending online guardian approvals for hostel passes are reassigned to the warden when the database opens.

## Verification and source

Run `node --test test.mjs` to exercise the HTTP server and a disposable SQLite database. Run `node build.mjs` to assemble the Worker. Local storage uses Node's built-in SQLite implementation. The hosted Worker uses a D1 binding named DB. Both use the same API, validation and transaction logic.

| File | Responsibility |
|---|---|
| catalog.js, domain.js | Services, role scope, approvals and register updates |
| intelligence.js | Topic-related matching and academic prediction |
| server.js | Request handling, sessions, passwords, provider integration |
| app.js, style.css, index.html | Role-specific client and printable documents |
| local.mjs, build.mjs | Local SQLite server and portable Worker build |
| ocr.ps1 | Windows OCR adapter |
| vendor/qr | Bundled QR encoder and its third-party license |

For pilot-size usage, business data is stored as a versioned aggregate. Concurrent changes use an optimistic database transaction. A conflicting save returns a refresh-and-retry message. Campus-wide deployment needs database sizing, institutional access review, backups, and load testing with the college's actual use patterns. The hosted D1 row-size limit applies to the aggregate, including attachments. Store larger files separately and partition records before increasing enrollment volume.

