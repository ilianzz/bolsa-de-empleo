import { test as base, expect } from '@playwright/test';

export type AuthFixtures = {
  adminStorageState: string;
  empresaStorageState: string;
  egresadoStorageState: string;
};

export const test = base.extend<AuthFixtures>({
  adminStorageState: 'e2e/fixtures/states/admin-e2e.json',
  empresaStorageState: async ({ browser }, use) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.fill('input[name="email"]', 'empresa@test.com');
    await page.fill('input[name="password"]', 'Empresa@2024!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/empresa/, { timeout: 10000 });
    await ctx.storageState({ path: 'e2e/fixtures/states/empresa-e2e.json' });
    await ctx.close();
    await use('e2e/fixtures/states/empresa-e2e.json');
  },
  egresadoStorageState: async ({ browser }, use) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.fill('input[name="email"]', 'egresado@test.com');
    await page.fill('input[name="password"]', 'Egresado@2024!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/egresado/, { timeout: 10000 });
    await ctx.storageState({ path: 'e2e/fixtures/states/egresado-e2e.json' });
    await ctx.close();
    await use('e2e/fixtures/states/egresado-e2e.json');
  },
});

export { expect } from '@playwright/test';
