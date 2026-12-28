# Careline · Doctor Booking CRM

Phase 4 includes administration, staff access, the doctor workspace, the patient portal and the original design preview. This frontend uses Next.js App Router, TypeScript, Tailwind CSS, Inter and dnd-kit.

## Run locally

```sh
npm ci
npm run dev
```

Open [Careline](http://localhost:3000/patient) on localhost or serve over HTTPS for Web Crypto. The first visit opens a fictional demo account. The [component preview](http://localhost:3000/preview) remains available.

## Try the admin panel

Open [Clinic overview](http://localhost:3000/admin) or choose **Open admin demo** from the patient or doctor account menu. The first admin visit adds fictional clinic bookings to the shared browser data.

- Drag a future appointment in Week to change its day and time. Day also supports moving to another doctor who offers the service. Month preserves the time. Expand grouped visits to move any individual appointment. On touchscreens, press and hold before moving. Select an appointment with Enter or a tap to use the editor, cancel or review a payment. Use Undo to reverse a move.
- The grid uses the clinic’s hourly slots. A conflict, a closed slot or an expired package prevents the move. A checked-in appointment stays fixed. Rearranging the waiting queue in the doctor workspace only changes call order.
- Use **People** for patients, doctor profiles and medical records. Assign doctors to services or packages in **Catalogue**. Prices, active services and appointment changes carry across to the patient portal.
- Under **Patients**, select a row or use **View** to open the profile. The appointment date jumps to bookings. Staff with clinical access can also read conditions, reports and notes. **Edit** opens the contact form separately.
- Under **Doctors**, open a row to see the clinician's schedule, leave, blocked slots and bookings. The total includes completed and cancelled bookings. Upcoming includes pending and in-progress bookings. Failed payments are excluded. Add or remove leave under **Leave & availability**. Reschedule conflicting appointments before adding leave.
- In **People → Medical records**, choose **Add record**. Search by name or patient ID and check the photo or initials. Enter a title and add notes, reports or both. Choose files or drop up to five reports of 10 MB each. PDFs, JPGs, PNGs and WebP images support in-browser preview. DOCX reports are download-only. Open **View** to download saved files. Use only fictional reports.
- **Billing** lists payments, printable invoices, refunds and purchased packages. Collect a pending payment before the visit to confirm the appointment. A paid cancellation opens a refund request. Use **Review** to issue the simulated refund early.
- Open **More** for staff, roles, policies and the audit log. The bell lists simulated notifications. The account menu switches to Jay (front desk), Tara (billing) or added staff. Staff can view the calendar. Their permissions control which changes and additional screens are available.

The [admin service](src/lib/services/admin-service.ts) implements the [typed admin contract](src/lib/admin.ts). The route group is in `src/app/(admin)`. [Report files](src/lib/services/report-store.ts) stay in IndexedDB on this browser and origin. To reset the entire demo, delete the `careline.reports.v1` IndexedDB database and clear `careline.admin.v1`, `careline.patient.v1` and `careline.doctor.v1` in local storage, plus `careline.role` and `careline.staff` in session storage. Refresh to recreate sample data. This clears all local demo changes.

## Try the doctor workspace

Open [the queue](http://localhost:3000/doctor) or select **Open doctor demo** in the patient account menu. Use the doctor's account menu to switch back. The mock clinician is Dr. Ananya Rao.

- Drag the six-dot handle with a mouse or touch. Keyboard users can focus a handle, press Space, use the arrow keys and press Space again. Escape cancels. The row menu also moves a patient up, down or to the front. Undo restores the previous order. Scheduled times stay fixed.
- Check in patients from **Scheduled** or add a walk-in. The next patient appears in the mint panel. On mobile, tap a patient to open it. Start a consultation, save notes or finish the visit to advance the queue. Only one consultation can run at once.
- Open **Patients** to review visits, bookings and reports for a patient in the doctor's directory. Use **Conditions** to record, resolve or reopen a condition. Authorized admins see those changes in the shared profile. **Cases** and **Follow-ups** track ongoing care. The bell opens the follow-up list. **Calendar** shows appointments by date and status.
- Under **Availability**, select recurring days and slots, add leave or block a time. Changes affect Dr. Rao's slots in the patient portal on the same browser and origin. Existing patient reservations are protected. Visits paid through the portal appear in the doctor's calendar. A checked-in visit can no longer be rescheduled by the patient.

The [doctor service](src/lib/services/doctor-service.ts) implements [the typed workspace contract](src/lib/doctor.ts). Its sample queue is created on first use. Clear `careline.doctor.v1` and refresh to reset the doctor demo. Queue order and notes persist locally between sessions. Mock role switching uses `careline.role` in session storage. Use only fictional data.

## Try the portal

- Use the account menu to edit the profile or sign out. Create a new test account for an empty history, or select **Open demo account** on the sign-in page. The password reset code appears on screen.
- Filter doctors, compare services or packages, and choose an appointment up to 90 days ahead in local time. Choose a Wednesday for Dr. Ananya Rao to try alternative dates.
- Pick a payment outcome at checkout. Success creates an invoice, failure releases the slot, and pending holds it. **Check payment status** simulates settlement. Amounts are sample prices in Indian rupees.
- Change a future appointment in **My bookings**. Cancelling an eligible paid visit requests a refund. By default processing starts after one calendar day and completes after three. Administrators can set the cancellation deadline and processing time in **Policies**.
- A package includes its first visit. Additional bookings use credits, and cancellation returns a credit. To refund an unused package, cancel its additional bookings first, then the original visit. Used packages cannot be refunded.
- Find visits and payments under **History**. Open a paid transaction to print or save a PDF using the browser.

## Data and access

Use fictional details and throwaway passwords only. This is a local simulation. Sign-in, role checks, availability, notifications and payments all run in the browser. No emails or payments are sent.

The route group in `src/app/(patient)` separates public account pages from the guarded portal. [PatientService](src/lib/patient.ts) defines the typed API. Replace the [mock implementation](src/lib/services/patient-service.ts) to connect an API. Real patient data requires a backend with authenticated, authorized access and secure storage.

## Verification

Stop the development server before building. The build fetches Inter and requires network access. The tests start a production server on port 3190 and use isolated browser contexts.

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

Set `E2E_CHANNEL=chrome` to use installed Chrome or `E2E_BASE_URL` to test an already-running local instance.

Read [DESIGN.md](DESIGN.md) before interface work. [Portrait notes](docs/portraits.md) document the generated assets.
