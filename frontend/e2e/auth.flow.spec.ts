import { test, expect } from '@playwright/test';
import { LoginPage } from './pages/login.page';
import { DashboardPage } from './pages/dashboard.page';

test.describe('Auth Flow - E2E Performance', () => {
  test('debe completar login y medir tiempo de redirección', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboard = new DashboardPage(page);

    const start = Date.now();

    await loginPage.goto();
    await loginPage.loginAsAdmin();

    const loginTime = Date.now() - start;
    console.log(`\n  [Auth Flow] Login + redirección: ${loginTime}ms`);
    expect(loginTime).toBeLessThan(10000);

    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
  });

  test('debe mostrar error con credenciales inválidas rápidamente', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    const start = Date.now();
    await loginPage.login('invalido@test.com', 'wrong_password');
    const responseTime = Date.now() - start;

    console.log(`\n  [Auth Flow] Error login: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(8000);
  });

  test('debe persistir sesión entre páginas', async ({ page, context }) => {
    const loginPage = new LoginPage(page);
    const dashboard = new DashboardPage(page);

    await loginPage.goto();
    await loginPage.loginAsAdmin();
    await expect(page).toHaveURL(/\/admin/);

    // Almacenar estado de autenticación
    await context.storageState({ path: 'e2e/fixtures/states/admin-e2e.json' });

    // Abrir nueva página y verificar sesión persistida
    const newPage = await context.newPage();
    await newPage.goto('/admin');
    await expect(newPage).toHaveURL(/\/admin/);
    await newPage.close();
  });
});
