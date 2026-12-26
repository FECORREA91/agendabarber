import { test as base } from '@playwright/test';
import { HomePage } from '../pages/HomePage';

/**
 * Page-object fixtures. Specs receive ready-made page objects instead of
 * instantiating them, which keeps specs short and wiring in one place.
 *
 * To add a page: create it in `src/pages/`, add its type here and register
 * the fixture below (or run the `/qa-page` command).
 */
interface PageFixtures {
  homePage: HomePage;
}

export const test = base.extend<PageFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
});

export { expect } from '@playwright/test';
