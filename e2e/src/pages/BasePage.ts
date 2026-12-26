import type { Page } from '@playwright/test';

/**
 * Base class for every page object.
 *
 * Rules (enforced by ESLint and the `.claude/hooks/playwright-guard.js` hook):
 * - Page objects expose locators and business actions; they never assert.
 * - Locators are defined once, as readonly fields, using user-facing
 *   locators first (getByRole / getByLabel / getByTestId).
 * - Actions return `Promise<void>` or the next page object for navigation.
 */
export abstract class BasePage {
  /** Path relative to `baseURL`, used by `goto()`. */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  async goto(): Promise<this> {
    await this.page.goto(this.path);
    return this;
  }

  get url(): string {
    return this.page.url();
  }
}
