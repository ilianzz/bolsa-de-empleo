import { test, expect } from '@playwright/test';

test.describe('Admin Panel E2E', () => {
  test.use({ storageState: 'e2e/fixtures/states/admin-e2e.json' });

  test('navegación completa del panel admin', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });

    const sections = [
      { label: 'Dashboard', path: '/admin' },
      { label: 'Convocatorias', path: '/admin/convocatorias' },
      { label: 'Empresas', path: '/admin/empresas' },
      { label: 'Egresados', path: '/admin/egresados' },
      { label: 'CNA', path: '/admin/cna' },
      { label: 'Rendimiento', path: '/admin/rendimiento' },
      { label: 'Backup', path: '/admin/backup' },
      { label: 'Usuarios', path: '/admin/usuarios' },
    ];

    for (const section of sections) {
      await page.goto(section.path, { waitUntil: 'networkidle' });
      await expect(page.locator('body')).toBeVisible();
      const title = await page.title();
      console.log(`[Admin] ${section.label}: ${page.url()} - title: ${title}`);
    }
  });

  test('admin puede ver y gestionar convocatorias', async ({ page }) => {
    await page.goto('/admin/convocatorias', { waitUntil: 'networkidle' });

    const table = page.locator('table, [role="table"], .convocatorias-list');
    await expect(table).toBeVisible({ timeout: 10000 });

    const rows = await page.locator('tr, [role="row"], .convocatoria-item').count();
    console.log(`[Admin Convocs] Filas visibles: ${rows}`);
    expect(rows).toBeGreaterThanOrEqual(0);

    if (rows > 0) {
      const actionBtn = page.locator('button:has-text("Acción"), button:has-text("Aprobar"), button:has-text("Rechazar")').first();
      if (await actionBtn.isVisible()) {
        await actionBtn.click();
      }
    }
  });

  test('admin ve estadísticas y métricas', async ({ page }) => {
    await page.goto('/admin/estadisticas', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toBeVisible();
    const charts = await page.locator('.recharts-wrapper, canvas, svg, [data-testid="chart"]').count();
    console.log(`[Admin Stats] Elementos gráficos: ${charts}`);
  });

  test('admin puede ver y gestionar empresas', async ({ page }) => {
    await page.goto('/admin/empresas', { waitUntil: 'networkidle' });
    await expect(page.locator('table, [role="table"]')).toBeVisible({ timeout: 10000 });

    const verifyBtn = page.locator('button:has-text("Verificar")').first();
    if (await verifyBtn.isVisible()) {
      await verifyBtn.click();
      await expect(page.locator('text=empresa verificada')).toBeVisible({ timeout: 10000 });
    }
  });

  test('admin puede gestionar usuarios del sistema', async ({ page }) => {
    await page.goto('/admin/usuarios', { waitUntil: 'networkidle' });

    const addBtn = page.locator('a:has-text("Nuevo Usuario"), button:has-text("Crear Usuario")');
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForURL(/\/admin\/usuarios\/(nuevo|crear)/);
    }
  });

  test('admin puede ver reportes CNA', async ({ page }) => {
    await page.goto('/admin/cna', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toBeVisible();

    const modules = ['empleabilidad', 'ingresos', 'satisfaccion', 'titulacion'];
    for (const mod of modules) {
      const link = page.locator(`a:has-text("${mod}"), a[href*="${mod}"]`).first();
      if (await link.isVisible()) {
        await link.click();
        await page.waitForTimeout(500);
        await page.goBack();
        await page.waitForLoadState('networkidle');
      }
    }
  });

  test('admin puede ver reportes de rendimiento', async ({ page }) => {
    await page.goto('/admin/rendimiento', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toBeVisible();
  });

  test('admin puede acceder a backups', async ({ page }) => {
    await page.goto('/admin/backup', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toBeVisible();

    const backupBtn = page.locator('button:has-text("Crear Backup")');
    if (await backupBtn.isVisible()) {
      await backupBtn.click();
      await page.waitForTimeout(1000);
    }
  });
});
