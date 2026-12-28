# Careline · Doctor Booking CRM

Phase 3 includes the doctor workspace, patient portal and original design preview. This frontend uses Next.js App Router, TypeScript, Tailwind CSS, Inter and dnd-kit. The administrator and staff workspace is planned for Phase 4.

## Run locally

```sh
npm ci
npm run dev
```

Open [Careline](http://localhost:3000/patient) on localhost or serve over HTTPS for Web Crypto. The first visit opens a fictional demo account. The [component preview](http://localhost:3000/preview) remains available.

## Try the doctor workspace

Open [the queue](http://localhost:3000/doctor) or select **Open doctor demo** in the patient account menu. Use the doctor's account menu to switch back. The mock clinician is Dr. Ananya Rao.

- Drag the six-dot handle with a mouse or touch. Keyboard users can focus a handle, press Space, use the arrow keys and press Space again. Escape cancels. The row menu also moves a patient up, down or to the front. Undo restores the previous order. Scheduled times stay fixed.
- Check in patients from **Scheduled** or add a walk-in. The next patient appears in the mint panel. On mobile, tap a patient to open it. Start a consultation, save notes or finish the visit to advance the queue. Only one consultation can run at once.
- Open **Patients** to find a record, manage cases and create dated follow-up tasks. The bell opens the follow-up list. **Calendar** shows appointments by date and status.
- Under **Availability**, select recurring days and slots, add leave or block a time. Changes affect Dr. Rao's slots in the patient portal on the same browser and origin. Existing patient reservations are protected. Visits paid through the portal appear in the doctor's calendar. A checked-in visit can no longer be rescheduled by the patient.

The [doctor service](src/lib/services/doctor-service.ts) implements [the typed workspace contract](src/lib/doctor.ts). Its sample queue is created on first use. Clear `careline.doctor.v1` and refresh to reset the doctor demo. Queue order and notes persist locally between sessions. Mock role switching uses `careline.role` in session storage. Use only fictional data.

## Try the portal

- Use the account menu to edit the profile or sign out. Create a new test account for an empty history, or select **Open demo account** on the sign-in page. The password reset code appears on screen.
- Filter doctors, compare services or packages, and choose an appointment up to 90 days ahead in local time. Choose a Wednesday for Dr. Ananya Rao to try alternative dates.
- Pick a payment outcome at checkout. Success creates an invoice, failure releases the slot, and pending holds it. **Check payment status** simulates settlement. Amounts are sample prices in Indian rupees.
- Change a future appointment in **My bookings**. Cancelling a paid visit requests a refund. The mock service updates its status on the next data load, with processing after one calendar day and completion after three.
- A package includes its first visit. Additional bookings use credits, and cancellation returns a credit. To refund an unused package, cancel its additional bookings first, then the original visit. Used packages cannot be refunded.
- Find visits and payments under **History**. Open a paid transaction to print or save a PDF using the browser.

## Data and access

Use fictional details and throwaway passwords only. This is a local simulation. Sign-in, role checks, availability, notifications and payments all run in the browser. No emails or payments are sent. Clearing the `careline.patient.v1` local storage entry and refreshing resets all demo accounts in that browser.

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
