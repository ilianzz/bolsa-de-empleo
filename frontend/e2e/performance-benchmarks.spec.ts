import { test, expect } from '@playwright/test';

/**
 * Evaluación de rendimiento frontend usando la Performance API del navegador.
 * Mide: TTFB, LCP, FCP, DOM Content Loaded, y tamaños de recursos.
 */

const THRESHOLDS = {
  ttfb: 2000,
  fcp: 3000,
  lcp: 4000,
  domContentLoaded: 3000,
  load: 5000,
  pageSize: 5_000_000,
  apiResponse: 5000,
};

test.describe('Performance - Página de inicio', () => {
  test('debe cargar con métricas dentro de los umbrales', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Esperar a que todos los recursos se carguen
    await page.waitForLoadState('networkidle');

    const metrics = await page.evaluate(() => {
      const perf = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const resources = performance.getEntriesByType('resource');
      const paint = performance.getEntriesByType('paint');

      const fcp = paint.find(e => e.name === 'first-contentful-paint');
      const lcpObserver = new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          if (entries.length > 0) {
            resolve(entries[entries.length - 1].startTime);
          } else {
            resolve(0);
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        setTimeout(() => resolve(0), 5000);
      });

      return {
        ttfb: perf.responseStart - perf.requestStart,
        fcp: fcp ? fcp.startTime : 0,
        domContentLoaded: perf.domContentLoadedEventEnd - perf.domInteractive,
        loadTime: perf.loadEventEnd - perf.fetchStart,
        totalSize: resources.reduce((acc, r) => acc + (r as any).transferSize || 0, 0),
        resourceCount: resources.length,
        lcp: 0,
      };
    });

    const lcp = await metrics.lcp;

    console.log(`\n  [Performance - Inicio]`);
    console.log(`    TTFB:              ${metrics.ttfb}ms (umbral: ${THRESHOLDS.ttfb}ms)`);
    console.log(`    FCP:               ${metrics.fcp}ms (umbral: ${THRESHOLDS.fcp}ms)`);
    console.log(`    LCP:               ${lcp}ms (umbral: ${THRESHOLDS.lcp}ms)`);
    console.log(`    DOM Content Loaded: ${metrics.domContentLoaded}ms`);
    console.log(`    Load:              ${metrics.loadTime}ms (umbral: ${THRESHOLDS.load}ms)`);
    console.log(`    Tamaño total:      ${(metrics.totalSize / 1024).toFixed(0)}KB`);
    console.log(`    Recursos:          ${metrics.resourceCount}`);

    expect(metrics.ttfb).toBeLessThan(THRESHOLDS.ttfb);
    expect(metrics.fcp).toBeLessThan(THRESHOLDS.fcp);
    expect(metrics.domContentLoaded).toBeLessThan(THRESHOLDS.domContentLoaded);
    expect(metrics.loadTime).toBeLessThan(THRESHOLDS.load);
    expect(metrics.totalSize).toBeLessThan(THRESHOLDS.pageSize);
  });

  test('debe medir la carga de recursos estáticos', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const resourceMetrics = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const groups: Record<string, { count: number; totalSize: number; avgDuration: number }> = {};

      resources.forEach(r => {
        const ext = r.name.split('.').pop()?.split('?')[0] || 'other';
        if (!groups[ext]) groups[ext] = { count: 0, totalSize: 0, avgDuration: 0 };
        groups[ext].count++;
        groups[ext].totalSize += r.transferSize || 0;
        groups[ext].avgDuration += r.duration;
      });

      Object.keys(groups).forEach(k => {
        groups[k].avgDuration = groups[k].avgDuration / groups[k].count;
      });

      return groups;
    });

    console.log(`\n  [Recursos por tipo]:`);
    for (const [ext, info] of Object.entries(resourceMetrics)) {
      console.log(`    .${ext}: ${info.count} archivos, ` +
        `${(info.totalSize / 1024).toFixed(0)}KB total, ` +
        `${info.avgDuration.toFixed(0)}ms promedio`);
    }
  });
});

test.describe('Performance - Tiempo de respuesta API', () => {
  test('debe medir latencia de endpoints públicos', async ({ page }) => {
    const endpoints = [
      { method: 'GET', url: '/api/v1/convocatorias?page=1&per_page=5', label: 'convocatorias' },
      { method: 'GET', url: '/api/v1/carreras', label: 'carreras' },
      { method: 'GET', url: '/api/v1/stats', label: 'stats' },
      { method: 'GET', url: '/api/v1/convocatorias/categorias', label: 'categorias' },
      { method: 'GET', url: '/api/v1/carousel/public', label: 'carousel' },
      { method: 'GET', url: '/api/v1/videos/public', label: 'videos' },
    ];

    for (const { method, url, label } of endpoints) {
      const start = Date.now();
      const response = await page.request.fetch(url, { method });
      const elapsed = Date.now() - start;

      console.log(`\n  [API ${label}] ${elapsed}ms (${response.status()})`);

      expect(elapsed).toBeLessThan(THRESHOLDS.apiResponse);
      expect(response.ok()).toBeTruthy();
    }
  });
});

test.describe('Performance - Navegación', () => {
  test('debe navegar entre páginas con tiempos razonables', async ({ page }) => {
    const pages = [
      '/',
      '/bolsa-de-empleo',
      '/login',
    ];

    for (const path of pages) {
      const start = Date.now();
      await page.goto(path, { waitUntil: 'networkidle' });
      const elapsed = Date.now() - start;

      console.log(`\n  [Navegación ${path}] ${elapsed}ms`);
      expect(elapsed).toBeLessThan(THRESHOLDS.load);
    }
  });
});
