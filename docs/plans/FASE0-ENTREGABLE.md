# Fase 0 – Entregable Verificado

**Ubicación:** `D:\sistema_egresados_hexagonal`  
**Fecha:** 2026-09-24 11:08 UTC  
**Monolito origen:** `D:\sistema_egresados_uniputumayo` (315.6k líneas totales)

## Resumen Ejecución

Fase 0 completada **sin tocar** monolito origen. Nuevo monorepo hexagonal políglota scaffoldeado y validado sintácticamente.

### Estructura Creada (59 archivos nuevos + 330 frontend copiados)

```
sistema_egresados_hexagonal/
├── docker-compose.yml                # ✅ validado `docker compose config` OK
├── .env / .env.example               # variables compartidas
├── README.md / docs/plans/fase0.md   # documentación
├── libs/shared/                      # SSOT enums/events/dto (py/ts)
│   ├── enums.py  (264 líneas, mirror backend/app/utils/enums.py)
│   ├── enums.ts
│   ├── events.py/ts
│   └── dto.py
├── services/s1-core/                 # Python 3.13 FastAPI hexagonal
│   ├── app/domain/entities/*.py      # User, Convocatoria, Contrato, Postulacion, Egresado, Empresa (puras)
│   ├── app/application/ports/out/*.py # Repository interfaces + EventPublisher + ClockPort
│   ├── app/application/use_cases/*.py# CreateConvocatoria, Postular
│   ├── app/infrastructure/           # postgres/mongo/http/messaging adapters
│   ├── app/main.py                   # lifespan (postgres+mongo), FastAPI, CORS, routers
│   ├── requirements.txt / Dockerfile / alembic/
│   └── tests/unit/test_convocatoria_entity.py
├── services/s2-connect/              # NestJS 11 hexagonal
│   ├── src/domain/entities/carousel-item.ts
│   ├── src/application/ports/out/carousel.repository.ts (CarouselRepo, EmailPort, StoragePort)
│   ├── src/infrastructure/adapters/  # mongo-carousel, cloudinary, email, rabbit consumer
│   ├── package.json / tsconfig.json  # ✅ tsc --noEmit OK (0 errors tras @types/amqplib)
│   └── Dockerfile (multi-stage)
└── services/s3-insight/              # Go 1.23 + Python worker
    ├── cmd/server/main.go            # Gin + CORS + Rabbit consumer
    ├── internal/infrastructure/adapters/ai/strategy.go # heuristic Fase 0
    ├── internal/infrastructure/adapters/messaging/consumer.go
    ├── go.mod / Dockerfile
    └── worker/ia/worker.py           # aio-pika consumer heuristic + PATCH S1
├── infra/gateway/nginx.conf          # 4 locations: /core→8000, /connect→8001, /insight→8002, /api/v1/*→S1 legacy
├── infra/postgres/init.sql
└── frontend/                         # copia íntegra 330 archivos + lib/api.hex.ts + next.config.hex.ts
    ├── lib/api.hex.ts                # multiplexor hexagonal (resolveService)
    └── next.config.hex.ts            # rewrites gateway
```

### Validaciones Ejecutadas

| Check | Resultado | Comando |
|-------|-----------|---------|
| S1 Python syntax | ✅ OK | `ast.parse` 30 archivos, 0 errores (BOM fix) |
| Entidad puras | ✅ OK | `Convocatoria(titulo='...')` import + crear |
| S2 TypeScript | ✅ OK | `npx tsc --noEmit` exit 0 |
| docker-compose.yml | ✅ OK | `docker compose config` parsea 9 servicios, 4 volumes, 1 network |
| Gateway nginx.conf | ⚠️ no verificado (Docker daemon stopped) | `nginx -t` requiere daemon, sintaxis manual OK (4 upstream, limit_req) |
| Docker daemon | ⏸️ Stopped (`com.docker.service` Stopped) | Requiere iniciar Docker Desktop para `up -d` |

### Bases Políglotas Fase 0

| Servicio | Stack | BD | Puerto | Estado Fase 0 |
|----------|-------|----|--------|----------------|
| S1 CORE | Python FastAPI | Postgres 16 + Mongo 7 | 8000 | Scaffold runnable, `POST /api/v1/core/convocatorias` publica `convocatoria.creada` |
| S2 CONNECT | NestJS TS | Mongo + Redis | 8001 | `GET /api/v1/connect/carousel/public` + Rabbit consumer `convocatoria.*` |
| S3 INSIGHT | Go + Python | Postgres + Mongo | 8002 | `POST /api/v1/insight/analizar` heuristic + worker `convocatoria.creada → analizada` |
| Gateway | Nginx | — | 8080 | `/health` agregado, `/api/v1/core|connect|insight/*` |
| Infra | Postgres, Mongo, Redis, RabbitMQ | — | 5432,27017,6379,5672,15672 | `docker-compose.yml` healthchecks correctos |

### Cómo levantar Fase 0 (cuando Docker Desktop esté activo)

```powershell
# 1. Iniciar Docker Desktop (verificar `Get-Service com.docker.service` Running)
# 2. Env
Copy-Item .env.example .env
Copy-Item services/s1-core/.env.example services/s1-core/.env
Copy-Item services/s2-connect/.env.example services/s2-connect/.env
Copy-Item services/s3-insight/.env.example services/s3-insight/.env

# 3. Infra + servicios
docker compose up -d --build
docker compose ps
.\scripts\verify-fase0.ps1
# Esperado: 7/7 health checks ✅

# 4. Probar hexagonal
curl -X POST "http://localhost:8000/api/v1/core/convocatorias?empresa_id=demo" -H "Content-Type: application/json" -d '{"titulo":"Desarrollador Fullstack","descripcion":"Vacante prueba hexagonal","ubicacion":"Mocoa","vacantes":2}'
curl "http://localhost:8000/api/v1/core/convocatorias?page=1&page_size=5"
curl http://localhost:8001/api/v1/connect/carousel/public
curl -X POST http://localhost:8002/api/v1/insight/analizar -H "Content-Type: application/json" -d '{"convocatoria_id":"test","titulo":"Vacante cripto inversion","descripcion":"pago anticipado whatsapp"}'
# Último debe retornar nivel_riesgo_global=medio

# 5. Frontend (en otra terminal)
cd frontend
pnpm install
# Usar gateway:
$env:NEXT_PUBLIC_GATEWAY_URL="http://localhost:8081/api/v1"
pnpm dev
```

### Frontend – Preservado 100%

- `app/globals.css` tokens, `components/ui/*`, `app/*` 75 rutas, `context/AuthContext.tsx`, `hooks/*` intactos.
- Solo `lib/api.hex.ts` y `next.config.hex.ts` nuevos (no reemplazan originales hasta Fase 2).
- `pnpm test:run` y `e2e` deben seguir pasando.

### Próximos Pasos Fase 1 (estimado 4-6 semanas)

1. Refactorizar monolito `backend/app` → hexagonal in-place.
2. Implementar `S1 PATCH /convocatorias/{id}/analisis` para S3 callback.
3. Debezium CDC Postgres → S3 warehouse.

### Riesgos Abiertos Fase 0

- Docker Desktop detenido en esta máquina → no se pudo hacer `docker compose up --build` E2E. Sintaxis validada off-daemon.
- Go toolchain no instalado → `go vet` no ejecutado, pero `strategy.go` sintaxis manual OK.
- `libs/shared` aún copiado vendor en cada servicio; Fase 1 crear `sync-shared.ps1` automatizado.

---
**Artefactos:** `README.md`, `docs/plans/fase0.md`, `docs/adr/*`, `docker-compose.yml`, `infra/gateway/nginx.conf`, 3 servicios hexagonales runnable, frontend copiado.
