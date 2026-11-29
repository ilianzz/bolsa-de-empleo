# Frontend — Sistema de Egresados (Next.js + React + TypeScript)

Resumen del frontend: aplicación construida con Next.js (App Router), React, TypeScript y Tailwind CSS. Incluye instrucciones para desarrollo, build, pruebas E2E y notas sobre integración con el backend.

## Resumen rápido
- Framework: Next.js 16.1.6 (App Router)
- React 19 + TypeScript 5.x (strict)
- CSS: Tailwind CSS
- HTTP client: axios
- Tests E2E: Playwright (@playwright/test)
- Uploads: Cloudinary (firma desde backend o subida backend-side)

## Estructura principal

- `app/` — rutas y layouts (App Router): `page.tsx`, `layout.tsx`, rutas dinámicas.
- `components/` — componentes React por dominio (`egresado/`, `empresa/`, `admin/`, `shared/`).
- `lib/` — clientes `axios` y wrappers de llamadas (`lib/admin/`, `lib/api.ts`).
- `context/` — providers (auth, ui).
- `hooks/` — hooks reutilizables (`useAuth`, `useDebounce`, `useFormState`).
- `public/` — assets estáticos.
- `e2e/` — pruebas Playwright.

## Variables de entorno importantes

- `NEXT_PUBLIC_BACKEND_URL` o `BACKEND_URL` (usada en `next.config.ts` durante build). En runtime el frontend usa rutas relativas `/api/v1` gracias a rewrites.
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` — nombre del cloud para uploads directos (no incluir secretos).
- `NEXT_PUBLIC_SENTRY_DSN` — DSN Sentry, opcional.

No poner secretos en variables `NEXT_PUBLIC_*`.

## Ejecución local (desarrollo)

> **Requisito:** Este proyecto usa **pnpm** obligatoriamente. No uses `npm` ni `yarn`.

```bash
corepack enable                # activa pnpm via corepack (solo una vez)
cd frontend
pnpm install                   # instala dependencias (usa pnpm-lock.yaml)
pnpm exec playwright install --with-deps  # si vas a correr E2E
pnpm dev                       # o pnpm run dev
```

App local en `http://localhost:3000`.

## Build y producción

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

El proyecto está configurado para `output: 'standalone'` en `next.config.ts` y es apto para contenedores multi-stage.

## Cliente API y tokens

- `frontend/lib/api.ts` crea una instancia `axios` con `baseURL: '/api/v1'` para aprovechar los rewrites.
- Implementa interceptores para añadir `Authorization: Bearer <access_token>` y manejar `401` realizando refresh con `/api/v1/auth/refresh`.
- Recomendación: usar cookie httpOnly para `refresh_token` y evitar guardar `access_token` en storage sin medidas anti-XSS.

## Uploads a Cloudinary

- Flujo recomendado: solicitar firma al backend (`GET /api/v1/empresa/cloudinary-signature`) y subir directamente desde el navegador a `https://api.cloudinary.com/v1_1/<cloud>/auto/upload`.
- Para PDFs `resource_type=raw` puede ser necesario especificarlo en la ruta de upload.

## Campos dinámicos y formularios

- El frontend consume `campos_dinamicos` del backend y renderiza formularios dinámicos con un renderer central (`DynamicFormRenderer`).

## Pruebas E2E (Playwright)

Instalación y ejecución:

```bash
cd frontend
pnpm exec playwright install --with-deps
pnpm dev       # o desplegar un build
pnpm test:e2e
```

Configurar `playwright.config.ts` con `baseURL: 'http://localhost:3000'` y credenciales de prueba en variables de entorno.

## Lint y formateo

- ESLint ya configurado (`eslint.config.mjs`). Se recomienda añadir `prettier` para formateo consistente.

## Despliegue (Docker / producción)

- `next.config.ts` contiene rewrites para `/api/v1/:path*` y `/uploads/:path*` hacia el backend. En Docker Compose el `BACKEND_URL` suele apuntar a `http://backend:8000`.
- Para Vercel o entornos serverless, ajustar `BACKEND_URL` a la URL pública del backend y revisar políticas CORS.

## Buenas prácticas y recomendaciones

- Mantener sincronía de tipos: generar tipos desde `openapi.json` o usar zod/ts generation para evitar drift.
- Mantener lógica de llamadas API centralizada en `lib/` y evitar fetchs dispersos.
- Tratar `refresh_token` como secreto httpOnly y solo exponer lo estrictamente necesario en `NEXT_PUBLIC_*`.

---
Si quieres, genero `README.md` adicional en `docs/ENDPOINT_MATRIX_FRONTEND.md` que relacione llamadas del frontend con endpoints backend.
