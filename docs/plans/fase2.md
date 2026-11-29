# Fase 2 – S2 CONNECT Extraído (Hexagonal)

**Fecha:** 2026-09-24 11:20 UTC  
**Ubicación:** `D:\sistema_egresados_hexagonal`  
**Depende de:** Fase 0 (S1/S2/S3 scaffold) – Fase 1 conceptual (monolito modular) se asume via Strangler Fig directo

## Objetivo Fase 2

Extraer del monolito `backend/app` (FastAPI+Mongo) los bounded contexts de **CMS y Comunicación** hacia **S2 CONNECT (NestJS)** hexagonal, liberando al monolito de I/O bound y Cloudinary.

Migra **5 routers + 3 servicios** completos:

| Origen Monolito (`backend/app`) | Destino S2 (`services/s2-connect`) | BD | Hex Ports |
|--------------------------------|-------------------------------------|----|-----------|
| `routers/carousel.py:1` (8 endpoints) | `src/domain/entities/carousel-item.ts` + `application/use_cases/carousel.use-cases.ts` + `infrastructure/adapters/persistence/mongo-carousel.repository.ts` | Mongo `carousel_items` (`models/carousel.py:24`) | `CarouselRepository`, `StoragePort`, `CachePort` |
| `routers/videos.py:1` (6 endpoints) | `src/domain/entities/video.ts` + `video.use-cases.ts` + `mongo-video.repository.ts` | Mongo `videos_informativos` (`models/video.py:20`) | `VideoRepository`, `CachePort` |
| `routers/archivos.py:1` (proxy PDF Cloudinary + serve local, 364 líneas) | `src/domain/entities/archivo.ts` (validaciones) + `archivos.use-case.ts` (proxy) + `archivos.controller.ts` | Cloudinary (resource_type raw/image) | `StoragePort` |
| `services/storage/service.py:22` + `utils/cloudinary_utils.py:27` (upload/delete, magic bytes, doble extensión) | `src/infrastructure/adapters/external/cloudinary.adapter.ts` (FOLDER_RESOURCE_TYPE, retry image→raw→video) | Cloudinary | `StoragePort` |
| `services/comunicaciones/email_service.py:1` (19 `send_*` + `mail_config`) + `services/emails/base.py:22` (template, logo) | `src/infrastructure/templates/base.ts` + `src/infrastructure/adapters/external/nodemailer.adapter.ts` (Nodemailer, `MAIL_SUPPRESS_SEND`, 12 templates) | SMTP (fastapi_mail → nodemailer) | `EmailPort` |

**No migra en Fase 2 (queda en S1):** `auth`, `egresado`, `empresa`, `convocatorias`, `postulaciones`, `contratos`, `encuestas`, `estadísticas`. S2 solo consume eventos de esos dominios vía RabbitMQ.

## Arquitectura Hexagonal S2 Fase 2

```
src/
├── domain/entities/          # puras: CarouselItem.activar(), Video.update(), Archivo.validateMagicBytes()
├── application/ports/out/    # CarouselRepository, VideoRepository, EmailPort, StoragePort, CachePort
├── application/use_cases/    # ListPublicCarousel (cache), CreateCarousel (cloudinary+repo), ProxyPdf (SSRF hardening)
├── infrastructure/
│   ├── adapters/
│   │   ├── persistence/      # MongoCarouselRepo, MongoVideoRepo (fallback memoria si Mongo down)
│   │   ├── cache/            # RedisCacheAdapter (ioredis) + fallback memory Map (TTL)
│   │   ├── external/         # CloudinaryAdapter (resource_type mapping), NodemailerAdapter (12 templates)
│   │   └── messaging/        # RabbitConsumer (amqplib, bindings convocatoria.*|postulacion.*|contrato.*|notificacion.*)
│   └── http/                 # CarouselController (CRUD + AdminGuard), VideosController, ArchivosController (proxy-pdf), EmailController, HealthController
└── main.ts                   # globalPrefix api/v1/connect, ValidationPipe, CORS
```

**Principio:** `domain` no importa `@nestjs/*`, `application` solo interfaces, `infrastructure` implementa. Test unit: `CarouselItem` sin DB.

## Cambios Infra Fase 2

### `infra/gateway/nginx.conf`
- Health `version: 2.0.0-fase2` con `migrated.fase2`
- `/api/v1/connect/` → `s2-connect:8001` (hex path)
- **Nuevo:** `location ~ ^/api/v1/(carousel|videos)/` + `~ ^/api/v1/archivos/` → `rewrite ^/api/v1/(.*) /api/v1/connect/$1 break` → S2. Permite legacy frontend `/api/v1/carousel/public` sin /connect.
- `depends_on.s2: service_healthy` (antes service_started) – gateway espera S2 healthy.
- `s2 healthcheck` en `docker-compose.yml:108` ya apunta a `/api/v1/connect/health`.

### `docker-compose.yml` (sin cambios de topología, solo versiones)
- `s2-connect` build context `services/s2-connect` – `npm run build` OK, `dist/` generado.
- Env `APP_VERSION=2.0.0-fase2`, `POSTGRES` no usado por S2 (solo Mongo/Redis/Rabbit).

### Frontend `frontend/lib/api.ts` + `next.config.ts`
- `frontend/lib/api.ts:91` añade `SERVICE_ROUTES_FASE2` + `resolveServiceHex()` + interceptor hex multiplexor (`NEXT_PUBLIC_HEX_ENABLED=1` o `NEXT_PUBLIC_GATEWAY_URL`). Si hex activo, `baseURL = gatewayBase + /core|connect|insight/` por request.
- `frontend/next.config.ts` reemplazado por `next.config.hex.ts` (GATEWAY_URL=http://gateway:80, rewrites /core|connect|insight + legacy). Backup en `next.config.legacy.ts`.
- `frontend/.env.fase2` con `NEXT_PUBLIC_HEX_ENABLED=1`, `GATEWAY_URL=http://gateway:80/api/v1`.
- `frontend/lib/api.hex.ts` sigue como helper standalone.

### `services/s2-connect/package.json`
- `version 2.0.0-fase2`, deps `+ jsonwebtoken, @types/jsonwebtoken`, `tsc --noEmit` 0 errors, `npm run build` OK.

## Validaciones Fase 2

| Check | Ok |
|-------|----|
| `npx tsc --noEmit` S2 | ✅ 0 errors (tras @types/amqplib, @types/jsonwebtoken) |
| `npm run build` S2 | ✅ nest build genera `dist/main.js` |
| `docker compose config` | ✅ 9 servicios, gateway depende s2 healthy |
| S2 `AdminGuard` (`infrastructure/http/guards/admin.guard.ts`) | verifica Bearer JWT `rol` admin/dev, permissive en dev sin secret |
| Cloudinary fallback | ✅ sin credenciales → url dummy `https://res.cloudinary.com/demo/...` |
| Redis fallback | ✅ `RedisCacheAdapter` memory Map si `ioredis` ping fail |
| Rabbit fallback | ✅ `RabbitConsumer` log warn si no Rabbit, no crashea |

**No verificado (Docker daemon stopped):** `docker compose up -d --build` + `curl gateway:8081/health` + `curl gateway:8081/api/v1/connect/carousel/public` pendiente de Docker Desktop activo.

## Cómo Probar Fase 2 (cuando Docker activo)

```powershell
# 1. Levantar
docker compose up -d --build
.\scripts\verify-fase0.ps1  # ahora 7/7, gateway v2.0.0-fase2

# 2. S2 directo (sin gateway)
curl http://localhost:8001/api/v1/connect/health
curl http://localhost:8001/api/v1/connect/carousel/public     # [] si vacío
curl http://localhost:8001/api/v1/connect/videos/public
curl "http://localhost:8001/api/v1/connect/archivos/proxy-pdf?url=https://res.cloudinary.com/<cloud>/raw/upload/v1/cv_egresados/test.pdf&filename=CV_Test.pdf" -o test.pdf

# 3. Via gateway legado (Strangler Fig)
curl http://localhost:8081/api/v1/carousel/public              # debe proxear a S2 (rewrite)
curl http://localhost:8081/api/v1/videos/public
curl http://localhost:8081/api/v1/archivos/proxy-pdf?url=...  
curl http://localhost:8081/api/v1/connect/carousel/public     # hex path
curl http://localhost:8081/health                               # version fase2

# 4. Emails (SUPPRESSED)
curl -X POST http://localhost:8001/api/v1/connect/emails/test -H "Content-Type: application/json" -d '{"to":"test@example.com","subject":"Fase2","html":"<p>hola</p>"}'
# log: [EMAIL SUPPRESSED] to=test@example.com

# 5. Carousel CRUD (admin permissive dev)
curl -X POST http://localhost:8001/api/v1/connect/carousel -F titulo="Test Fase2" -F file=@./test.jpg
curl http://localhost:8001/api/v1/connect/carousel/public

# 6. Frontend hex
cd frontend
Copy-Item .env.fase2 .env.local
pnpm dev  # http://localhost:3000 → HeroCarousel ya consume /api/v1/connect/carousel via gateway
```

## Qué Queda Para Fase 3

- S3 INSIGHT: migrar `services/analysis/*`, `services/ia/*`, `services/estadisticas/cna*.py` a Go+Python worker, exponer `POST /api/v1/insight/analizar`, `GET /api/v1/insight/stats/cna`.
- S1: añadir `PATCH /convocatorias/{id}/analisis` callback para S3.
- S2: endurecer `AdminGuard` a JWT real (compartir `JWT_SECRET_KEY` con S1) y migrar `audit_service` logs a S1 via eventos.

## Archivos Tocados Fase 2

- `services/s2-connect/src/**` (18 archivos nuevos/modificados: entities, ports, use_cases, adapters, controllers, guards)
- `infra/gateway/nginx.conf` (legacy rewrite)
- `frontend/lib/api.ts` (hex multiplexor), `frontend/next.config.ts` (hex), `frontend/.env.fase2`
- `docker-compose.yml` (gateway depends s2 healthy), `services/s2-connect/package.json`

Fase 2 lista para `docker compose up` en cuanto Docker Desktop inicie.
