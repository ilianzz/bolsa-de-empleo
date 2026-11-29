import { test, expect } from '@playwright/test';

test('debe cargar la página de inicio correctamente', async ({ page }) => {
  await page.goto('/');
  
  // Verificar título principal
  await expect(page).toHaveTitle(/Egresados/);
  
  // Verificar que las estadísticas carguen
  const statsSection = page.locator('text=EGRESADOS');
  await expect(statsSection).toBeVisible();
});

test('debe navegar a la bolsa de empleo', async ({ page }) => {
  await page.goto('/');
  await page.click('text=Bolsa de Empleo');
  await expect(page).toHaveURL(/\/bolsa-de-empleo/);
});
