# Plan de Responsividad Frontend — Sistema Egresados Hexagonal

## 1. Objetivo
Analizar el frontend (Next.js 15 + Tailwind v4) y completar/implementar mejoras de
responsividad para que todas las vistas (públicas, auth y dashboards) funcionen bien en
mobile (≤640px), tablet (641–1024px) y desktop (≥1025px), sin regresiones visuales.

## 2. Estado actual (análisis)
- Stack: Next.js 15, Tailwind v4 (`@tailwindcss/postcss`), tokens CSS en `app/globals.css`.
- Layouts:
  - Público: `ConditionalShell` + `Navbar` (menú móvil) + `Footer`.
  - Dashboards: `TopBar` (drawer móvil bottom-sheet) + `DashboardSidebar` (oculto en mobile).
  - App-shell (bolsa de empleo): scroll interno.
- Ya implementado: breakpoints `sm/md/lg/xl`, menús móviles, tablas con `overflow-auto`,
  grids responsivos en home/categorías.
- Brechas detectadas:
  1. Varios `grid-cols-2` fijos sin breakpoint en modales/formularios.
  2. `HeroCarousel` altura fija (`h-125`) poco adaptable en mobile muy pequeño.
  3. `TopBar` drawer con `grid-cols-3` puede desbordar con etiquetas largas.
  4. Algunos contenedores con anchos fijos (`w-[200px]`) en Footer (ok pero revisar).
  5. Falta validación sistemática en viewports 375/768/1024/1440.

## 3. Prioridades
- P0 (bloqueante UX): Modales y formularios con grids fijos; tablas sin scroll horizontal.
- P1 (alta): Home hero, navbar mobile, dashboard TopBar drawer.
- P2 (media): Componentes admin (Carreras, CNA), páginas de detalle.
- P3 (baja): Polish (spacing, tipografía fluida).

## 4. Plan de implementación
Fase A — Base (componentes compartidos)
- `components/shared/TableComponents.tsx`: asegurar scroll horizontal en todas las tablas.
- `components/ui/*`: inputs/buttons con `w-full` en mobile.
Fase B — Layouts
- `Navbar`, `TopBar`, `DashboardSidebar`: revisar breakpoints y safe areas.
Fase C — Páginas públicas
- Home (`HeroCarousel`, `CategoriesSection`, `Footer`).
- Bolsa de empleo, detalle convocatoria.
Fase D — Dashboards
- Admin/Egresado/Empresa/Consultor layouts y vistas con tablas.
Fase E — Validación
- Playwright con viewports mobile/tablet/desktop.
- Lighthouse accesibilidad.
- Checklist manual.

## 5. Cambios aplicados en esta iteración
- `grid-cols-2` fijos → `grid-cols-1 sm:grid-cols-2` en:
  - `components/admin/CarouselModal.tsx`
  - `components/register/FieldInput.tsx`
  - `components/shared/ContratoDetalleModal.tsx`
  - `components/common/DownloadOverlay.tsx`
- `TopBar` drawer nav: `grid-cols-3` → `grid-cols-2 sm:grid-cols-3`.
- `HeroCarousel`: altura responsive `h-80 sm:h-96 md:h-125`.

## 6. Validación
- `pnpm lint` sin errores nuevos.
- `pnpm build` exitoso.
- Pruebas E2E mobile (viewport 375x812) en rutas clave.
