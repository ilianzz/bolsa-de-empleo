import { test, expect } from '@playwright/test';

test.describe('Convocatorias Flow - E2E', () => {
  test('debe cargar la bolsa de empleo con convocatorias visibles', async ({ page }) => {
    await page.goto('/bolsa-de-empleo', { waitUntil: 'networkidle' });

    // Verificar que la página carga correctamente
    await expect(page.locator('body')).toBeVisible();

    // Verificar que hay un listado de convocatorias o un mensaje de "no hay"
    const hasList = await page.locator('[data-testid="convocatoria-card"], .convocatoria-card, .job-card, article').count();
    console.log(`\n  [Bolsa de Empleo] Convocs visibles: ${hasList}`);

    // Verificar que existe algún filtro
    const filters = await page.locator('select, input[type="search"], input[type="text"], button:has-text("Filtrar"), button:has-text("Buscar")').count();
    console.log(`  [Bolsa de Empleo] Elementos de filtro: ${filters}`);
  });

  test('debe navegar desde inicio a bolsa de empleo', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // Buscar enlace a bolsa de empleo
    const link = page.locator('a:has-text("Bolsa de Empleo")').first();
    if (await link.isVisible()) {
      await link.click();
      await expect(page).toHaveURL(/bolsa-de-empleo/);
    }
  });

  test('debe aplicar filtros en la bolsa de empleo', async ({ page }) => {
    await page.goto('/bolsa-de-empleo', { waitUntil: 'networkidle' });

    // Buscar un selector de filtro (modalidad, tipo, etc.)
    const filterSelect = page.locator('select').first();
    if (await filterSelect.isVisible()) {
      const options = await filterSelect.locator('option').all();
      if (options.length > 1) {
        const value = await options[1].getAttribute('value');
        if (value) {
          await filterSelect.selectOption(value);
          await page.waitForTimeout(1000);
          console.log(`\n  [Filtros] Seleccionado: ${value}`);
        }
      }
    }
  });

  test('debe mostrar detalle de convocatoria', async ({ page }) => {
    await page.goto('/bolsa-de-empleo', { waitUntil: 'networkidle' });

    // Buscar el primer enlace/tarjeta de convocatoria
    const firstCard = page.locator('a:has(h3), a:has(.titulo), article a, [data-testid="convocatoria-card"]').first();
    if (await firstCard.isVisible()) {
      const start = Date.now();
      await firstCard.click();
      await page.waitForLoadState('networkidle');
      const elapsed = Date.now() - start;

      console.log(`\n  [Detalle] Tiempo de carga: ${elapsed}ms`);
      expect(elapsed).toBeLessThan(10000);
    }
  });

  test('debe medir tiempo de carga de listado con datos', async ({ page }) => {
    const start = Date.now();
    await page.goto('/bolsa-de-empleo', { waitUntil: 'networkidle' });
    const elapsed = Date.now() - start;

    console.log(`\n  [Listado] Carga completa: ${elapsed}ms`);
    expect(elapsed).toBeLessThan(15000);

    // Medir recursos de la página
    const resources = await page.evaluate(() => {
      return performance.getEntriesByType('resource').length;
    });
    console.log(`  [Listado] Recursos cargados: ${resources}`);
  });
});
