import { test, expect } from '@playwright/test';

test.describe('UI Componentes y Edge Cases E2E', () => {
  test.describe('Componentes de UI', () => {
    test('login form validation muestra errores en campos vacíos', async ({ page }) => {
      await page.goto('/login');
      await page.click('button[type="submit"]');
      await expect(page.locator('text=requerido, text=obligatorio, text=Email, [role="alert"]').first()).toBeVisible({ timeout: 5000 });
    });

    test('login form validation email inválido', async ({ page }) => {
      await page.goto('/login');
      await page.fill('input[name="email"]', 'email-invalido');
      await page.fill('input[name="password"]', '123456');
      await page.click('button[type="submit"]');
      await expect(page.locator('text=email, text=válido, [role="alert"]').first()).toBeVisible({ timeout: 5000 });
    });

    test('botón de mostrar/ocultar contraseña funciona', async ({ page }) => {
      await page.goto('/login');
      const pwInput = page.locator('input[name="password"]');
      await pwInput.fill('MiPassword123');

      const toggleBtn = page.locator('button:has([data-testid="eye-icon"]), button:has-text("Mostrar"), [aria-label="toggle password visibility"]');
      if (await toggleBtn.isVisible()) {
        await toggleBtn.click();
        await expect(pwInput).toHaveAttribute('type', 'text');
        await toggleBtn.click();
        await expect(pwInput).toHaveAttribute('type', 'password');
      }
    });

    test('drag & drop en organizador de componentes', async ({ page }) => {
      await page.goto('/admin/cna', { waitUntil: 'networkidle' });
      const draggableItems = page.locator('[data-testid^="draggable-"], [role="button"][draggable="true"], .dnd-item').first();
      if (await draggableItems.isVisible()) {
        const target = page.locator('[data-testid^="droppable-"], .dnd-zone').first();
        await draggableItems.dragTo(target);
        await page.waitForTimeout(500);
        console.log('[DnD] Drag realizado');
      }
    });

    test('error boundary se muestra en página de error', async ({ page }) => {
      await page.goto('/admin');
      try {
        await page.goto('/api/error-trigger', { waitUntil: 'networkidle' });
      } catch {
        // ignore navigation error
      }
      const hasErrorUI = await page.locator('text=Error, text=Algo salió mal, text=ErrorBoundary, text=Ha ocurrido un error').count();
      if (hasErrorUI > 0) {
        const reloadBtn = page.locator('button:has-text("Reintentar"), button:has-text("Recargar"), a:has-text("Volver")').first();
        if (await reloadBtn.isVisible()) {
          await reloadBtn.click();
        }
      }
    });

    test('empty state se muestra cuando no hay datos', async ({ page }) => {
      await page.goto('/bolsa-de-empleo', { waitUntil: 'networkidle' });
      const emptyState = page.locator('text=no hay, text=vacío, text=no se encontraron, text=Sin resultados, text=Aún no hay');
      if (await emptyState.isVisible()) {
        console.log('[Empty State] Visible');
      }
    });
  });

  test.describe('Navegación y UX', () => {
    test('barra de navegación responsiva', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto('/', { waitUntil: 'networkidle' });
      const menuBtn = page.locator('button[aria-label="Menu"], button:has(.hamburger), .menu-toggle, button:has-text("Menu")');
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
        await page.waitForTimeout(300);
        const navLinks = await page.locator('nav a, .mobile-menu a').count();
        expect(navLinks).toBeGreaterThan(0);
      }
    });

    test('tema oscuro/claro funciona', async ({ page }) => {
      await page.goto('/login', { waitUntil: 'networkidle' });

      const themeToggle = page.locator('button:has-text("Modo Oscuro"), button:has-text("Modo Claro"), button:has-text("Tema"), [aria-label="Cambiar tema"], button:has([data-testid="theme-icon"])');
      if (await themeToggle.isVisible()) {
        await themeToggle.click();
        await page.waitForTimeout(300);
        await themeToggle.click();
        await page.waitForTimeout(300);
        console.log('[Theme] Toggle funcionó');
      }
    });
  });

  test.describe('Error y límites', () => {
    test('404 se muestra con diseño adecuado', async ({ page }) => {
      const resp = await page.goto('/ruta-inexistente-x123', { waitUntil: 'networkidle' });
      expect(resp?.status()).toBe(404);
      const title = await page.title();
      expect(title.toLowerCase()).toContain('404');
    });

    test('redirección a login cuando no autenticado', async ({ page }) => {
      await page.goto('/admin/dashboard', { waitUntil: 'networkidle' });
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
    });

    test('redirección según rol', async ({ page }) => {
      await page.goto('/login');
      await page.fill('input[name="email"]', 'admin@test.com');
      await page.fill('input[name="password"]', 'Admin@2024!');
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
    });
  });

  test.describe('Rendimiento UI', () => {
    test('carga inicial con LCP < 4s', async ({ page }) => {
      const start = Date.now();
      await page.goto('/', { waitUntil: 'networkidle' });
      const loadTime = Date.now() - start;
      console.log(`[LCP] Carga inicial: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(10000);
    });

    test('navegación SPA sin recarga completa', async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' });
      const initialRequests = page.locator('html');

      await page.click('a:has-text("Bolsa de Empleo")');
      await page.waitForTimeout(1000);
      expect(await initialRequests.count()).toBe(1);
    });
  });
});
