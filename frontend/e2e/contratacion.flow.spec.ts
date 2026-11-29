import { test, expect } from '@playwright/test';

test.describe('Modernización - Contratación Flow E2E', () => {
  test('flujo completo: empresa crea convocatoria → admin aprueba → egresado postula → contrata', async ({ browser }) => {
    const adminCtx = await browser.newContext({ storageState: 'e2e/fixtures/states/admin-e2e.json' });
    const adminPage = await adminCtx.newPage();

    const empCtx = await browser.newContext();
    const empPage = await empCtx.newPage();

    const egresadoCtx = await browser.newContext();
    const egresadoPage = await egresadoCtx.newPage();

    // 1. Empresa inicia sesión y navega a crear convocatoria
    await empPage.goto('/login');
    await empPage.fill('input[name="email"]', 'empresa@test.com');
    await empPage.fill('input[name="password"]', 'Empresa@2024!');
    await empPage.click('button[type="submit"]');
    await expect(empPage).toHaveURL(/\/empresa/, { timeout: 10000 });

    // 2. Crear convocatoria
    await empPage.goto('/empresa/convocatorias/crear');
    await empPage.fill('input[name="titulo"]', 'Desarrollador Full Stack E2E');
    await empPage.fill('textarea[name="descripcion"]', 'Descripción del test E2E');
    await empPage.fill('textarea[name="requisitos"]', 'Python, React, MongoDB');
    await empPage.fill('input[name="salario_min"]', '3000000');
    await empPage.fill('input[name="salario_max"]', '5000000');
    await empPage.fill('input[name="vacantes"]', '2');
    await empPage.click('button[type="submit"]');
    await expect(empPage.locator('text=convocatoria creada')).toBeVisible({ timeout: 10000 });

    // 3. Admin (sesión persistida) aprueba convocatoria
    await adminPage.goto('/admin/convocatorias');
    await expect(adminPage.locator('text=Desarrollador Full Stack E2E')).toBeVisible({ timeout: 10000 });
    await adminPage.click('button:has-text("Aprobar")');
    await expect(adminPage.locator('text=convocatoria aprobada')).toBeVisible({ timeout: 10000 });

    // 4. Egresado ve y postula
    await egresadoPage.goto('/login');
    await egresadoPage.fill('input[name="email"]', 'egresado@test.com');
    await egresadoPage.fill('input[name="password"]', 'Egresado@2024!');
    await egresadoPage.click('button[type="submit"]');
    await expect(egresadoPage).toHaveURL(/\/egresado/, { timeout: 10000 });

    await egresadoPage.goto('/bolsa-de-empleo');
    await expect(egresadoPage.locator('text=Desarrollador Full Stack E2E')).toBeVisible({ timeout: 10000 });
    await egresadoPage.click('button:has-text("Postular")');
    await expect(egresadoPage.locator('text=postulación exitosa')).toBeVisible({ timeout: 10000 });

    await adminCtx.close();
    await empCtx.close();
    await egresadoCtx.close();
  });

  test('empresa gestiona postulantes y cambia estados', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'empresa@test.com');
    await page.fill('input[name="password"]', 'Empresa@2024!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/empresa/, { timeout: 10000 });

    await page.goto('/empresa/convocatorias');
    await page.click('a:has-text("Desarrollador")');
    await page.click('button:has-text("Postulantes")');
    await page.locator('select[name="estado"]').first().selectOption('considerado');
    await page.click('button:has-text("Guardar")');
    await expect(page.locator('text=postulante actualizado')).toBeVisible({ timeout: 10000 });
  });

  test('contrato: egresado acepta oferta', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'egresado@test.com');
    await page.fill('input[name="password"]', 'Egresado@2024!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/egresado/, { timeout: 10000 });

    await page.goto('/egresado/contratos');
    await page.click('button:has-text("Aceptar")');
    await expect(page.locator('text=contrato aceptado')).toBeVisible({ timeout: 10000 });
  });

  test('contrato: empresa puede finalizar contrato', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'empresa@test.com');
    await page.fill('input[name="password"]', 'Empresa@2024!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/empresa/, { timeout: 10000 });

    await page.goto('/empresa/contratos');
    await page.click('button:has-text("Finalizar")');
    await page.fill('textarea[name="motivo"]', 'Trabajo completado exitosamente');
    await page.click('button:has-text("Confirmar")');
    await expect(page.locator('text=contrato finalizado')).toBeVisible({ timeout: 10000 });
  });

  test('descargar PDF del contrato', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'empresa@test.com');
    await page.fill('input[name="password"]', 'Empresa@2024!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/empresa/, { timeout: 10000 });

    await page.goto('/empresa/contratos');

    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 10000 }),
      page.click('button:has-text("Descargar PDF")'),
    ]);

    expect(download.suggestedFilename()).toContain('.pdf');
  });
});
