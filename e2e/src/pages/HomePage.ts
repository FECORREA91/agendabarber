import type { Locator, Page } from '@playwright/test';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  protected readonly path = '/';

  readonly brandHeading: Locator;
  readonly bookAppointmentLink: Locator;

  constructor(page: Page) {
    super(page);
    this.brandHeading = page.getByRole('heading', { level: 1, name: 'AgendaBarber' });
    this.bookAppointmentLink = page.getByRole('link', { name: 'Reservar cita' });
  }

  @step('Start booking an appointment')
  async startBooking(): Promise<void> {
    await this.bookAppointmentLink.click();
  }
}
