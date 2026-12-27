import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-01T08:00:00+05:30'));
});
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const link = (page: Page, name: string | RegExp) =>
  page.getByRole('link', { name, exact: typeof name === 'string' });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
async function signOut(page: Page) {
  await button(page, /Account menu/).click();
  await button(page, 'Sign out').click();
  await expect(heading(page, 'Sign in')).toBeVisible();
}
async function cancel(page: Page) {
  await button(page, 'Cancel appointment').click();
  await button(page, 'Confirm cancellation').click();
  await expect(heading(page, 'Booking cancelled')).toBeVisible();
}

test('finds a clinician, opens a profile and compares packages by keyboard', async ({ page }) => {
  await page.goto('/patient/doctors');
  await page.getByLabel('Search doctors').fill('rao');
  await page.getByRole('combobox', { name: 'Specialty' }).selectOption('Cardiologist');
  await page.getByLabel('Language').selectOption('Gujarati');
  await expect(page.getByText('No doctors match')).toBeVisible();
  await page.getByLabel('Language').selectOption('Kannada');
  await link(page, 'View profile').click();
  await expect(heading(page, 'Dr. Ananya Rao')).toBeVisible();
  await link(page, 'Services & packages').click();
  await link(page, 'Packages').click();
  await page.getByLabel('Compare Family Wellness').check();
  await page.getByLabel('Compare Heart Care').check();
  const trigger = button(page, 'Compare (2)');
  await trigger.press('Enter');
  await expect(page.getByRole('dialog').getByText('Cost per visit')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 720 });
  const label = page.getByRole('rowheader', { name: 'Includes' });
  await expect(label).toBeInViewport();
  expect(await label.evaluate((cell) => cell.clientWidth)).toBeGreaterThanOrEqual(80);
  await page
    .getByRole('region', { name: 'Comparison' })
    .evaluate((el) => (el.scrollLeft = el.scrollWidth));
  await expect(label).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('books an alternative slot, prints an invoice, moves the visit and tracks the refund', async ({
  page,
}) => {
  await page.goto('/');
  await link(page, 'Book appointment').click();
  await button(page, 'Select Cardiology consultation').click();
  await button(page, 'Select doctor Dr. Ananya Rao').click();
  await expect(button(page, 'Continue')).toBeDisabled();
  await button(page, /Monday, 1 February/).press('ArrowRight');
  await expect(button(page, /Tuesday, 2 February/)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(button(page, /Wednesday, 3 February/)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Alternative slots')).toBeVisible();
  await button(page, /Thu, 4 Feb/).click();
  await button(page, 'Continue').click();
  await page.getByLabel('Payment method').selectOption('Mock UPI');
  await button(page, 'Pay ₹1,200').click();
  await expect(heading(page, 'Booking confirmed')).toBeVisible();
  const id = page.url().split('/').at(-1)!;
  await link(page, 'View invoice').click();
  await expect(page.getByText('Mock UPI')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header')).toBeHidden();
  await expect(page.getByText('Total paid')).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await link(page, 'Booking details').click();
  await link(page, 'Reschedule').click();
  await button(page, /Thursday, 4 February/).click();
  await expect(button(page, /9:00 AM/)).toBeDisabled();
  await button(page, '11:00 AM').click();
  await button(page, 'Continue').click();
  await button(page, 'Confirm reschedule').click();
  await expect(heading(page, 'Appointment rescheduled')).toBeVisible();
  await expect(page.getByText('11:00 AM · 45 min')).toBeVisible();
  await cancel(page);
  await link(page, 'Track refund').click();
  const refund = page.getByRole('link').filter({ hasText: id });
  await expect(refund).toContainText('Requested');
  for (const [day, state] of [
    ['02', 'Processing'],
    ['04', 'Refunded'],
  ]) {
    await page.clock.setFixedTime(new Date('2027-02-' + day + 'T08:00:00+05:30'));
    await page.reload();
    await expect(refund).toContainText(state);
  }
});

test('retries a failed transaction and resolves a pending package purchase', async ({ page }) => {
  await page.goto('/patient/services/wellness');
  await link(page, 'Book first visit').click();
  await button(page, /Select doctor Dr. Ravi/).click();
  for (const outcome of ['failed', 'pending']) {
    await button(page, '9:00 AM').click();
    await button(page, 'Continue').click();
    await page.getByLabel('Simulated payment result').selectOption(outcome);
    await button(page, 'Pay ₹2,500').click();
    await expect(heading(page, 'Payment ' + outcome)).toBeVisible();
    await expect(link(page, 'View invoice')).toHaveCount(0);
    if (outcome === 'failed') await link(page, 'Retry payment').click();
  }
  await button(page, 'Check payment status').click();
  await expect(heading(page, 'Booking confirmed')).toBeVisible();
  await link(page, 'My packages').click();
  await expect(page.getByText('4 of 5 left')).toBeVisible();
  await page.goto('/patient/history?tab=payments');
  await expect(page.getByText('Failed', { exact: true })).toBeVisible();
});

test('on mobile a package visit consumes one credit and cancellation restores it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/patient');
  await button(page, 'Open navigation').click();
  await page.getByRole('dialog').getByText('My packages').click();
  await page
    .getByRole('article')
    .filter({ hasText: 'Family Wellness' })
    .getByText('Book a visit')
    .click();
  await button(page, /Select doctor Dr. Ravi/).click();
  await button(page, '11:00 AM').click();
  await button(page, 'Continue').click();
  await button(page, 'Confirm visit').click();
  await expect(heading(page, 'Booking confirmed')).toBeVisible();
  const bookingUrl = page.url();
  await link(page, 'My packages').click();
  await expect(page.getByText('2 of 5 left')).toBeVisible();
  await page.goto(bookingUrl);
  await cancel(page);
  await link(page, 'My packages').click();
  await expect(page.getByText('3 of 5 left')).toBeVisible();
  await expect(page.evaluate(() => document.documentElement.scrollWidth)).resolves.toBe(320);
});

test('validates signup, isolates accounts, guards private pages and recovers a password', async ({
  page,
}) => {
  await page.goto('/patient');
  await signOut(page);
  await page.goto('/patient/bookings');
  await link(page, 'Sign up').click();
  const email = 'test@example.test';
  await page.getByLabel('Full name').fill('Alex Test');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password (8+ characters)').fill('TestPass123');
  await page.getByLabel('Confirm password').fill('mismatch');
  await button(page, 'Create account').click();
  await expect(page.getByText('Passwords must match.')).toBeVisible();
  await page.getByLabel('Confirm password').fill('TestPass123');
  await button(page, 'Create account').click();
  await expect(heading(page, 'Welcome back, Alex')).toBeVisible();
  await page.goto('/patient/bookings/CL-1048');
  await expect(page.getByText('This item is unavailable')).toBeVisible();
  await page.goto('/patient/profile');
  await page.getByLabel('Full name').fill('Jamie Test');
  await button(page, 'Save changes').click();
  await expect(page.getByText('Profile saved.')).toBeVisible();
  await signOut(page);
  await link(page, 'Forgot password?').click();
  await expect(heading(page, 'Reset password')).toBeVisible();
  await page.getByLabel('Email address').fill(email);
  await button(page, 'Get reset code').click();
  const code = await page.locator('form strong').innerText();
  await page.getByLabel('Verification code').fill(code);
  await page.getByLabel('New password').fill('NewTestPass123');
  await page.getByLabel('Confirm password').fill('NewTestPass123');
  await button(page, 'Reset password').click();
  await link(page, 'Sign in').click();
  await expect(heading(page, 'Sign in')).toBeVisible();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('NewTestPass123');
  await button(page, 'Sign in').click();
  await expect(heading(page, 'Welcome back, Jamie')).toBeVisible();
});
