import { test, expect } from '@fixtures';
import { allureMeta, Severity } from '@utils/allure';

test.describe('Home', { tag: ['@home'] }, () => {
  test.beforeEach(async ({ homePage }) => {
    await allureMeta({ epic: 'Booking', feature: 'Home', owner: 'qa-team' });
    await homePage.goto();
  });

  test('shows the AgendaBarber brand', { tag: ['@smoke'] }, async ({ homePage, page }) => {
    await allureMeta({ story: 'Landing', severity: Severity.CRITICAL });

    await expect(page).toHaveTitle('AgendaBarber By FCS Tech');
    await expect(homePage.brandHeading).toBeVisible();
  });

  test('offers a call to action to book an appointment', { tag: ['@smoke'] }, async ({ homePage }) => {
    await allureMeta({ story: 'Booking entry point', severity: Severity.BLOCKER });

    await expect(homePage.bookAppointmentLink).toHaveAttribute('href', '/reservar');
  });
});
