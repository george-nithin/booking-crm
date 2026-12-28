import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const button = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: typeof name === 'string' });
const cell = (p: Page, slot: string) => p.locator('[data-slot="' + slot + '"]');
const tile = (p: Page, slot: string) => cell(p, slot).locator('[data-drag=true]').first();
const initial = '2027-02-02/10:00/';
async function drag(p: Page, from: Locator, to: Locator) {
  await to.scrollIntoViewIfNeeded();
  await from.scrollIntoViewIfNeeded();
  const a = await from.boundingBox(),
    b = await to.boundingBox();
  await p.mouse.move(a!.x + 24, a!.y + 20);
  await p.mouse.down();
  await p.mouse.move(b!.x + 28, b!.y + 24, { steps: 16 });
  await p.mouse.up();
}
test.beforeEach(async ({ page: p }) => {
  await p.clock.setFixedTime(new Date('2027-02-01T08:00:00+05:30'));
  await p.goto('/admin');
  await expect(p.getByRole('heading', { name: 'Clinic overview' })).toBeVisible();
});
test('week drag respects closed days, persists, and supports undo and keyboard editing', async ({
  page: p,
}) => {
  const from = tile(p, initial);
  const target = cell(p, '2027-02-02/11:00/');
  await expect(from).toContainText('Maya Sharma');
  await drag(p, from, cell(p, '2027-02-03/10:00/'));
  await expect(p.getByRole('alert').filter({ hasText: 'unavailable' })).toBeVisible();
  await expect(from).toContainText('Maya Sharma');
  await drag(p, from, target);
  await expect(target).toContainText('Maya Sharma');
  await button(p, 'Undo').click();
  await expect(from).toContainText('Maya Sharma');
  await from.press('Enter');
  await p.getByRole('combobox', { name: 'Time' }).selectOption('11:00');
  await button(p, 'Save changes').press('Enter');
  await expect(target).toContainText('Maya Sharma');
  await p.reload();
  await expect(target).toContainText('Maya Sharma');
  await p.goto('/admin/notifications');
  await expect(p.getByRole('row').filter({ hasText: 'Appointment moved' }).first()).toContainText(
    'Maya Sharma',
  );
  await p.goto('/patient/bookings');
  await expect(p.getByText(/11:00 AM/).first()).toBeVisible();
});
test('day drag checks conflicts and doctor eligibility, month drag keeps the time', async ({
  page: p,
}) => {
  await p.getByRole('button', { name: 'Tue 2', exact: true }).click();
  const from = tile(p, initial + 'rao');
  await drag(p, from, cell(p, initial + 'menon'));
  await expect(p.getByRole('alert').filter({ hasText: 'does not offer' })).toBeVisible();
  await drag(p, from, cell(p, '2027-02-02/11:00/shah'));
  await expect(
    p.getByRole('alert').filter({ hasText: 'already has an appointment' }),
  ).toBeVisible();
  await drag(p, from, cell(p, initial + 'shah'));
  await expect(cell(p, initial + 'shah')).toContainText('Maya Sharma');
  await button(p, 'Undo').click();
  await p.getByLabel('Filter doctor').selectOption('rao');
  await button(p, 'Month').click();
  const date = '2027-02-04//';
  await drag(p, tile(p, '2027-02-02//'), cell(p, date));
  await expect(cell(p, date)).toContainText('Maya Sharma');
  await expect(cell(p, date)).toContainText('10:00 AM');
});
test('touch long press moves an appointment and supports undo', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByLabel('Filter doctor').selectOption('rao');
  await button(p, 'Day').click();
  await button(p, 'Next day').click();
  const source = tile(p, initial + 'rao');
  const target = cell(p, '2027-02-02/11:00/rao');
  await source.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const a = await source.boundingBox(),
    b = await target.boundingBox();
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const x = a!.x + 32;
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y: a!.y + 20 }],
  });
  await expect(source).toHaveAttribute('aria-pressed', 'true');
  for (let i = 1; i <= 10; i++)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: a!.y + 20 + ((b!.y - a!.y) * i) / 10 }],
    });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(target).toContainText('Maya Sharma');
  await button(p, 'Undo').click();
  await expect(source).toContainText('Maya Sharma');
});
test('register patient, schedule, collect payment, cancel and refund', async ({ page: p }) => {
  await p.goto('/admin/patients');
  await button(p, 'Add patient').click();
  await p.getByLabel('Full name').fill('Rowan Test');
  await p.getByLabel('Email', { exact: true }).fill('rowan@example.test');
  await button(p, 'Save changes').click();
  await expect(p.getByRole('row').filter({ hasText: 'Rowan Test' })).toBeVisible();
  await p.goto('/admin/calendar');
  await button(p, 'New appointment').click();
  const form = p.getByRole('dialog');
  await form
    .getByLabel('Patient')
    .selectOption(await form.locator('option').filter({ hasText: 'Rowan Test' }).elementHandle());
  await form.getByLabel('Service or package').selectOption('cardiology');
  await form.getByLabel('Doctor').selectOption('rao');
  await form.getByLabel('Date').fill('2027-02-02');
  await form.getByRole('combobox', { name: 'Time' }).selectOption('17:00');
  await button(p, 'Book appointment').click();
  await button(p, /Rowan Test/).click();
  await p.getByRole('link', { name: 'View payment' }).click();
  await expect(p.getByRole('row')).toHaveCount(2);
  await button(p, 'Collect').click();
  await button(p, /Mark .* as paid/).click();
  await button(p, 'View').click();
  await button(p, 'View invoice').click();
  await expect(p.getByRole('article')).toContainText('Rowan Test');
  await p.goto('/admin');
  await button(p, /Rowan Test/).click();
  await button(p, 'Cancel visit').click();
  await button(p, 'Confirm cancellation').click();
  await expect(p.getByText('Appointment cancelled')).toBeVisible();
  await p.goto('/admin/refunds');
  const refund = p.getByRole('row').filter({ hasText: 'Rowan Test' });
  await refund.getByRole('button', { name: 'Review' }).click();
  await button(p, /Issue refund/).click();
  await expect(refund).toContainText('Refunded');
  await p.goto('/admin/audit');
  await expect(p.getByRole('row').filter({ hasText: 'Refund issued' })).toContainText('Rowan Test');
});
test('role guards filter actions and protect direct URLs', async ({ page: p }) => {
  await button(p, /account menu/).click();
  await button(p, /Jay Varma/).click();
  await expect(button(p, /Jay Varma account menu/)).toBeVisible();
  await expect(button(p, 'New appointment')).toBeVisible();
  await p.goto('/admin/payments');
  await expect(p.getByText('Access restricted')).toBeVisible();
  await button(p, /account menu/).click();
  await button(p, 'Return to admin demo').click();
  await button(p, /Asha Mathew account menu/).click();
  await button(p, /Tara Singh/).click();
  await expect(button(p, /Tara Singh account menu/)).toBeVisible();
  await expect(button(p, 'New appointment')).toHaveCount(0);
  await expect(p.locator('[data-drag=true]')).toHaveCount(0);
  await p.goto('/admin/records');
  await expect(p.getByText('Access restricted')).toBeVisible();
});
test('catalogue updates and cancellation rules reach the patient portal', async ({ page: p }) => {
  await p.goto('/admin/categories');
  await button(p, 'Add category').click();
  await p.getByLabel('Category name').fill('Check-ups');
  await button(p, 'Save changes').click();
  await expect(p.getByRole('row').filter({ hasText: 'Check-ups' })).toBeVisible();
  await p.goto('/admin/services');
  await button(p, 'Add service').click();
  const form = p.getByRole('dialog');
  await form.getByLabel('Name', { exact: true }).fill('Annual check-up');
  await form.getByRole('combobox', { name: 'Category' }).selectOption({ label: 'Check-ups' });
  await form.getByLabel('Price').fill('700');
  await form.getByLabel('Description').fill('A yearly clinic visit');
  await form.getByLabel('Included items').fill('Consultation, Review');
  await button(p, 'Save changes').click();
  await expect(form.getByText(/at least one active doctor/)).toBeVisible();
  await form.getByLabel('Dr. Ravi Iyer').check();
  await button(p, 'Save changes').click();
  await expect(p.getByRole('row').filter({ hasText: 'Annual check-up' })).toContainText(
    'Check-ups',
  );
  await p.goto('/admin/policies');
  await p.getByLabel(/Minimum cancellation/).fill('48');
  await p.getByLabel(/Refund processing/).fill('5');
  await button(p, 'Save policy').click();
  await expect(p.getByText('Policy updated')).toBeVisible();
  await p.goto('/patient/services');
  await expect(p.getByText('Annual check-up')).toBeVisible();
  await p.goto('/patient/bookings/CL-1048');
  await expect(p.getByText(/cancellation deadline has passed/)).toBeVisible();
  await expect(button(p, 'Cancel appointment')).toHaveCount(0);
  await p.goto('/patient/refunds');
  await expect(p.getByText(/within 5 calendar days/)).toBeVisible();
});
test('custom staff permissions grant access to records and exclude scheduling', async ({
  page: p,
}) => {
  await p.goto('/admin/roles');
  await button(p, 'Add role').click();
  await p.getByLabel('Role name').fill('Records clerk');
  await p.getByLabel('Medical records', { exact: true }).check();
  await button(p, 'Save changes').click();
  await expect(p.getByRole('row').filter({ hasText: 'Records clerk' })).toBeVisible();
  await p.goto('/admin/staff');
  await button(p, 'Add staff member').click();
  await p.getByLabel('Full name').fill('Sam Clark');
  await p.getByLabel('Email', { exact: true }).fill('sam@example.test');
  await p.getByRole('combobox', { name: 'Role' }).selectOption({ label: 'Records clerk' });
  await button(p, 'Save changes').click();
  await expect(p.getByText('Sam Clark')).toBeVisible();
  await button(p, /account menu/).click();
  await button(p, /Sam Clark/).click();
  await expect(button(p, /Sam Clark account menu/)).toBeVisible();
  await expect(button(p, 'New appointment')).toHaveCount(0);
  await p.getByRole('link', { name: 'People' }).click();
  await button(p, 'Add record').click();
  await p.getByRole('combobox', { name: 'Patient' }).fill('CLP-1');
  await p.getByRole('option', { name: /Maya Sharma/ }).click();
  await p.getByLabel('Title', { exact: true }).fill('Example record');
  await p.getByLabel('Record details').fill('Demo only');
  await button(p, 'Save changes').click();
  await expect(p.getByRole('row').filter({ hasText: 'Example record' })).toContainText('Sam Clark');
  await p.goto('/admin/staff');
  await expect(p.getByText('Access restricted')).toBeVisible();
});

test('patient photo search and multiple report attachments persist across a reload', async ({
  page: p,
}) => {
  const sample = await p.context().newPage();
  await sample.setContent('<p>Fictional lab report</p>');
  const pdf = await sample.pdf();
  const png = await sample.screenshot();
  await sample.close();
  await p.goto('/admin/records');
  await button(p, 'Add record').click();
  const form = p.getByRole('dialog');
  const picker = form.getByRole('combobox', { name: 'Patient' });
  await picker.click();
  await expect(
    form.getByRole('option', { name: /Meera Nair/ }).locator('.patient-face'),
  ).toBeVisible();
  await picker.fill('PT-1046');
  await picker.press('Enter');
  await expect(picker).toHaveValue('Meera Nair · PT-1046');
  await expect(form.locator('.patient-face:visible')).toHaveCount(1);
  await form.getByLabel('Title', { exact: true }).fill('Lab results');
  const input = form.getByLabel('Attach reports');
  await input.setInputFiles({ name: 'report.pdf', mimeType: 'application/pdf', buffer: pdf });
  await form
    .locator('label')
    .filter({ hasText: 'Choose files' })
    .evaluate((target, bytes) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([new Uint8Array(bytes)], 'scan.png', { type: 'image/png' }));
      target.dispatchEvent(
        new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }),
      );
    }, Array.from(png));
  await expect(button(p, 'Remove scan.png')).toBeVisible();
  await button(p, 'Save changes').click();
  await expect(form).toHaveCount(0);
  await p.reload();
  await p.getByLabel('Search records').fill('report.pdf');
  const row = p.getByRole('row').filter({ hasText: 'Lab results' });
  await expect(row).toContainText('Meera Nair');
  await expect(row).toContainText('2 reports');
  await row.getByRole('button', { name: 'View' }).click();
  await expect(form.locator('.patient-face')).toBeVisible();
  await button(p, 'Preview scan.png').click();
  await expect(form.getByRole('img', { name: 'scan.png' })).toBeVisible();
  await button(p, 'Preview report.pdf').click();
  await expect(form.locator('object[type="application/pdf"]')).toBeVisible();
  const downloaded = p.waitForEvent('download');
  await form.getByRole('link', { name: 'Download report.pdf' }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe('report.pdf');
  expect(await readFile(await file.path())).toEqual(pdf);
  await p.goto('/admin/patients');
  await p.getByText('Meera Nair', { exact: true }).click();
  await expect(form).toContainText('Lab results');
  await button(p, 'Reports').click();
  await expect(form.getByRole('link', { name: 'Download report.pdf' })).toBeVisible();
  await p.goto('/doctor/patients');
  await button(p, /Meera Nair/).click();
  await button(p, 'Reports').click();
  await button(p, 'Preview scan.png').click();
  await expect(form.getByRole('img', { name: 'scan.png' })).toBeVisible();
  await button(p, 'Conditions').click();
  await p.getByLabel('Medical condition').fill('Example condition');
  await button(p, 'Add condition').click();
  await expect(form).toContainText('Example condition');
  await button(p, 'Mark resolved').click();
  await expect(button(p, 'Reopen')).toBeVisible();
  await p.goto('/admin/patients');
  await p.getByText('Meera Nair', { exact: true }).click();
  await button(p, 'Conditions').click();
  await expect(form).toContainText('Example condition');
  await expect(form).toContainText('Resolved');
  await expect(button(p, 'Add condition')).toHaveCount(0);
});

test('patient profiles open from a row or keyboard and keep clinical details private', async ({
  page: p,
}) => {
  await p.goto('/admin/patients');
  const row = p.getByRole('row').filter({ hasText: 'Maya Sharma' });
  const profile = p.getByRole('dialog', { name: 'Patient profile' });
  await row.getByText('maya@example.test').click();
  await expect(profile).toContainText('Seasonal allergies');
  await button(p, 'Visits').click();
  await expect(profile).toContainText('Visit history');
  await expect(profile).toContainText('Completed');
  await button(p, 'Bookings').click();
  await expect(profile).toContainText('Dr. Ananya Rao');
  await expect(profile).toContainText('Cancelled bookings');
  await p.keyboard.press('Escape');
  await row.getByRole('button', { name: /2 Feb 2027/ }).click();
  await expect(button(p, 'Bookings')).toHaveAttribute('aria-pressed', 'true');
  await profile
    .getByRole('button', { name: /Dr. Ananya Rao/ })
    .first()
    .click();
  await expect(p.getByRole('dialog', { name: 'Appointment details' })).toBeVisible();
  await p.keyboard.press('Escape');
  await expect(profile).toBeVisible();
  await p.keyboard.press('Escape');
  await row.getByRole('button', { name: 'Edit' }).click();
  await expect(profile).toHaveCount(0);
  await expect(p.getByRole('dialog', { name: 'Edit patient' })).toBeVisible();
  await p.keyboard.press('Escape');
  await button(p, /account menu/).click();
  await button(p, /Jay Varma/).click();
  await expect(button(p, /Jay Varma account menu/)).toBeVisible();
  await p.goto('/admin/patients');
  await p.setViewportSize({ width: 320, height: 720 });
  await row.getByRole('button', { name: 'View' }).press('Enter');
  await expect(profile).toBeVisible();
  await expect(profile).not.toContainText('Seasonal allergies');
  await expect(button(p, 'Conditions')).toHaveCount(0);
  await expect(button(p, 'Reports')).toHaveCount(0);
  expect(await profile.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});
test('doctor profile totals and leave match calendar availability', async ({ page: p }) => {
  await p.goto('/admin/doctors');
  await p.getByText('Dr. Ananya Rao', { exact: true }).click();
  const profile = p.getByRole('dialog', { name: 'Doctor profile' });
  const totals = await profile.locator('dd').allTextContents();
  expect(totals).toHaveLength(4);
  expect(Number(totals[0])).toEqual(totals.slice(1).reduce((n, t) => n + Number(t), 0));
  await button(p, 'Bookings').click();
  await expect(profile).toContainText('Maya Sharma');
  await button(p, 'Leave & availability').click();
  await button(p, 'Add leave').click();
  await p.getByLabel('First day').fill('2027-02-02');
  await p.getByLabel('Reason').fill('Annual leave');
  await button(p, 'Save leave').click();
  await expect(p.getByText(/Reschedule the appointment/)).toBeVisible();
  await p.getByLabel('First day').fill('2027-02-04');
  await button(p, 'Save leave').click();
  await expect(profile).toContainText('Annual leave');
  await p.goto('/doctor/availability');
  await expect(p.getByText('Annual leave')).toBeVisible();
  await p.goto('/patient/book?offer=cardiology&doctor=rao');
  await button(p, /Thursday, 4 February/).click();
  await expect(p.getByText('Alternative slots')).toBeVisible();
  await p.goto('/admin/doctors');
  await p
    .getByRole('row')
    .filter({ hasText: 'Dr. Ananya Rao' })
    .getByRole('button', { name: 'View' })
    .press('Enter');
  await button(p, 'View leave').click();
  await button(p, 'Remove').click();
  await button(p, 'Confirm removal').click();
  await expect(profile).not.toContainText('Annual leave');
});

test('multi-day leave persists for doctors outside the demo workspace', async ({ page: p }) => {
  await p.goto('/admin/doctors');
  const doctor = p.getByText('Dr. Arjun Menon', { exact: true });
  await doctor.click();
  await button(p, 'View leave').click();
  await button(p, 'Add leave').click();
  await p.getByLabel('First day').fill('2027-02-16');
  await p.getByLabel('Last day').fill('2027-02-17');
  await p.getByLabel('Reason').fill('Conference');
  await button(p, 'Save leave').click();
  await expect(p.getByText('Leave · Conference')).toBeVisible();
  await p.reload();
  await doctor.click();
  await expect(p.getByRole('dialog')).toContainText('16 Feb 2027 – 17 Feb 2027');
  await p.goto('/patient/book?offer=ortho&doctor=menon');
  for (const date of [/Tuesday, 16 February/, /Wednesday, 17 February/]) {
    await button(p, date).click();
    await expect(p.getByText('Alternative slots')).toBeVisible();
  }
});

test('record picker and attachments validate incomplete or invalid input on mobile', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 700 });
  await p.goto('/admin/records');
  await button(p, 'Add record').click();
  const form = p.getByRole('dialog');
  const picker = form.getByRole('combobox', { name: 'Patient' });
  await picker.fill('unmatched');
  await expect(form.getByText(/No patients found/)).toBeVisible();
  await picker.press('Escape');
  await expect(form).toBeVisible();
  await picker.fill('Priya');
  await form.getByRole('option', { name: /Priya Menon/ }).click();
  await form.getByLabel('Title', { exact: true }).fill('Clinic report');
  const input = form.getByLabel('Attach reports');
  await input.setInputFiles({
    name: 'report.exe',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('Example'),
  });
  await expect(form.getByText(/Choose a PDF/)).toBeVisible();
  await input.setInputFiles({
    name: 'test.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('Invalid file'),
  });
  await button(p, 'Save changes').click();
  await expect(form.getByText(/does not match its file type/)).toBeVisible();
  await button(p, 'Remove test.pdf').click();
  await expect(form.getByText(/does not match its file type/)).toHaveCount(0);
  await expect(form.getByLabel('Record details')).toHaveAttribute('required', '');
  expect(await form.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});
