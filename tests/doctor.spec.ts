import { expect, test, type Page } from '@playwright/test';

const button = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: typeof name === 'string' });
const rows = (p: Page) => p.getByRole('list', { name: 'Waiting patients' }).getByRole('listitem');
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-01T08:00:00+05:30'));
  await page.goto('/doctor');
  await expect(rows(page)).toHaveCount(6);
});
test('dragging a patient changes call order, preserves the booked time and supports undo', async ({
  page,
}) => {
  const start = button(page, 'Reorder Lakshmi Iyer');
  const end = button(page, 'Reorder Priya Menon');
  const from = await start.boundingBox(),
    to = await end.boundingBox();
  await page.mouse.move(from!.x + 20, from!.y + 20);
  await page.mouse.down();
  await page.mouse.move(to!.x + 20, to!.y + 20, { steps: 16 });
  await page.mouse.up();
  await expect(rows(page).first()).toContainText('Lakshmi Iyer');
  await expect(rows(page).first()).toContainText('10:45 AM');
  await expect(page.getByRole('heading', { name: 'Lakshmi Iyer' })).toBeVisible();
  await button(page, 'Undo').click();
  await expect(rows(page).first()).toContainText('Priya Menon');
  await button(page, 'Actions for Rohan Das').click();
  await button(page, 'Move to front').click();
  await page.reload();
  await expect(rows(page).first()).toContainText('Rohan Das');
});

test('touch dragging reorders the mobile queue without opening the patient', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const source = await button(page, 'Reorder Rohan Das').boundingBox();
  const target = await button(page, 'Reorder Priya Menon').boundingBox();
  const x = source!.x + 20;
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y: source!.y + 20 }],
  });
  for (let i = 1; i <= 12; i++) {
    const y = source!.y + 20 + ((target!.y - source!.y) * i) / 12;
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(rows(page).first()).toContainText('Rohan Das');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('keyboard sorting and cancellation', async ({ page }) => {
  const grip = button(page, 'Reorder Priya Menon');
  for (const key of ['Escape', 'Space']) {
    await grip.press('Space');
    await expect(page.getByText('Drop to set the new order')).toBeVisible();
    await expect(page.getByText('Position 1 of 6', { exact: true })).toBeAttached();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByText('Position 2 of 6', { exact: true })).toBeAttached();
    await expect(rows(page).nth(1)).toContainText('Priya Menon');
    await expect(grip).toBeFocused();
    await page.keyboard.press(key);
    await expect(page.getByText('Drop to set the new order')).toHaveCount(0);
    await expect(rows(page).first()).toContainText(
      key === 'Escape' ? 'Priya Menon' : 'Arjun Patel',
    );
  }
});

test('check-in, walk-in, notes, cases and follow-ups persist', async ({ page }) => {
  await button(page, /^Scheduled/).click();
  await button(page, 'Check in patient').click();
  await button(page, /^Waiting/).click();
  await expect(rows(page)).toHaveCount(7);
  await button(page, 'Add walk-in').click();
  await page.getByLabel('Full name').fill('Robin Test');
  await page.getByLabel('Reason for visit').fill('Check-up');
  await button(page, 'Add to queue').click();
  await expect(rows(page).last()).toContainText('Robin Test');
  await button(page, 'Start consultation').click();
  await page.getByLabel('Consultation notes').fill('Demo visit complete');
  await button(page, 'Finish visit').click();
  await expect(page.getByRole('heading', { name: 'Arjun Patel' })).toBeVisible();
  await page.getByRole('link', { name: 'Patients' }).click();
  await button(page, /Priya Menon/).click();
  await expect(page.getByText('Demo visit complete')).toBeVisible();
  await button(page, 'Cases').click();
  await page.getByLabel('Case title').fill('New review');
  await button(page, 'Open case').click();
  await expect(page.getByText('New review')).toBeVisible();
  await page.getByRole('dialog').getByText('Follow-ups', { exact: true }).click();
  await page.getByLabel('Follow-up task').fill('Check report');
  await button(page, 'Add follow-up').click();
  await page.getByLabel('Check report').check();
  await page.reload();
  await button(page, /Follow-ups, /).click();
  await expect(page.getByLabel('Check report')).toBeChecked();
});

test('a portal booking can be checked in and completed without exposing consultation notes', async ({
  page,
}) => {
  await page.goto('/patient/book?offer=cardiology&doctor=rao');
  await button(page, '2:00 PM').click();
  await button(page, 'Continue').click();
  await button(page, 'Pay ₹1,200').click();
  await expect(page.getByRole('heading', { name: 'Booking confirmed' })).toBeVisible();
  const id = page.url().split('/').at(-1);
  await button(page, /Account menu/).click();
  await page.getByRole('link', { name: 'Open doctor demo' }).click();
  await button(page, /^Scheduled/).click();
  await button(page, /^Maya Sharma Cardiology/).click();
  await button(page, 'Check in patient').click();
  await button(page, /^Waiting/).click();
  await button(page, 'Actions for Maya Sharma').click();
  await button(page, 'Move to front').click();
  await button(page, 'Start consultation').click();
  await page.getByLabel('Consultation notes').fill('Clinician only text');
  await button(page, 'Finish visit').click();
  await expect(page.getByText(/Visit completed/)).toBeVisible();
  await page.goto('/patient/bookings/' + id);
  await expect(page.getByRole('heading', { name: 'Visit details' })).toBeVisible();
  await expect(page.getByText('Clinician only text')).toHaveCount(0);
  await expect(button(page, 'Cancel appointment')).toHaveCount(0);
});

test('leave and slot blocking update booking options and protect reserved slots', async ({
  page,
}) => {
  await page.getByRole('link', { name: 'Availability' }).click();
  await button(page, 'Block slot').click();
  await page.getByLabel('Date', { exact: true }).fill('2027-02-04');
  await page.getByLabel('Available time').selectOption('09:00');
  await page.getByLabel('Reason').fill('Meeting');
  await page.getByRole('dialog').getByText('Block slot', { exact: true }).last().click();
  await expect(page.getByText('Meeting')).toBeVisible();
  await button(page, 'Add leave').click();
  await page.getByLabel('First day').fill('2027-02-02');
  await page.getByLabel('Reason').fill('Leave');
  await button(page, 'Save leave').click();
  await expect(page.getByText(/conflicts with this change/)).toBeVisible();
  await page.getByLabel('First day').fill('2027-02-05');
  await button(page, 'Save leave').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await button(page, 'Sun').click();
  await button(page, 'Save availability').click();
  await expect(page.getByText('Weekly availability updated.')).toBeVisible();
  await page.goto('/patient/book?offer=cardiology&doctor=rao');
  await button(page, /Thursday, 4 February/).click();
  await expect(button(page, /9:00 AM/)).toBeDisabled();
  await button(page, /Friday, 5 February/).click();
  await expect(page.getByText('Alternative slots')).toBeVisible();
  await button(page, /Sunday, 7 February/).click();
  await expect(button(page, '9:00 AM')).toBeEnabled();
});
