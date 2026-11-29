# Fase 0 – Preparación Hexagonal Políglota

**Fecha:** 2026-09-24  
**Ubicación:** `D:\sistema_egresados_hexagonal`  
**Monolito origen:** `D:\sistema_egresados_uniputumayo` (FastAPI + MongoDB + Next.js)

## Objetivos Fase 0

1. **Monorepo** con 3 servicios hexagonales vacíos pero runnable + gateway + infra compartida.
2. **Contrato compartido** `libs/shared` (enums, DTOs, eventos) extraído de `backend/app/utils/enums.py:1` y `frontend/lib/types.ts`.
3. **Gateway** Nginx que proxea `/api/v1/core|connect|insight` y mantiene compatibilidad `/api/v1/*` → S1 (Strangler Fig).
4. **Outbox + RabbitMQ** stub para eventos async (`convocatoria.creada` → S3 análisis).
5. **Frontend intacto** con multiplexor opcional `lib/api.hex.ts` + `next.config.hex.ts`.

No se toca BD prod ni se migra data aún. Todo es scaffolding reversible.

## Entregables Fase 0 (checklist)

- [x] Estructura `services/s1-core` Python FastAPI hexagonal (domain/entities, application/ports, infrastructure/adapters)
- [x] Estructura `services/s2-connect` NestJS hexagonal
- [x] Estructura `services/s3-insight` Go + Python worker
- [x] `libs/shared/enums.{py,ts}`, `events.{py,ts}`, `dto.py`
- [x] `docker-compose.yml` con postgres:16, mongo:7, redis:7, rabbitmq:4, s1:8000, s2:8001, s3:8002, s3-worker, gateway:8081
- [x] `infra/gateway/nginx.conf` + `infra/postgres/init.sql`
- [x] `frontend/lib/api.hex.ts` + `frontend/next.config.hex.ts`
- [x] Scripts `scripts/verify-fase0.ps1` y `dev-up.ps1`
- [ ] Validación: `docker compose up -d --build` + `verify-fase0.ps1` → 7/7 health checks
- [ ] Instrumentar OpenTelemetry (pospuesto a Fase 5)

## Estructura Detallada

```
sistema_egresados_hexagonal/
├── libs/shared/              # SSOT
│   ├── enums.py/ts           # RolUsuario, Estado*, FormType …
│   ├── events.py/ts          # DomainEvent, ConvocatoriaCreada, OutboxRecord
│   └── dto.py                # PaginatedResponse, HealthResponse
├── services/
│   ├── s1-core/              # Python
│   │   ├── app/domain/entities/*.py      # User, Convocatoria, Contrato… puras
│   │   ├── app/application/ports/out/*.py # Repository interfaces
│   │   ├── app/application/use_cases/*.py # CreateConvocatoria, Postular
│   │   ├── app/infrastructure/adapters/  # postgres/mongo/http/messaging
│   │   ├── app/main.py                   # FastAPI lifespan + routers
│   │   └── alembic/                      # migraciones Postgres
│   ├── s2-connect/           # NestJS
│   │   ├── src/domain/entities/*.ts
│   │   ├── src/application/ports/out/*.ts
│   │   ├── src/infrastructure/adapters/persistence/mongo-carousel.repository.ts
│   │   └── src/main.ts
│   └── s3-insight/           # Go + Python
│       ├── cmd/server/main.go
│       ├── internal/infrastructure/adapters/ai/strategy.go  # heuristic Fase 0
│       └── worker/ia/worker.py                              # python sidecar
├── infra/gateway/nginx.conf  # 4 locations + security headers
└── frontend/                 # copia íntegra + api.hex.ts
```

## Decisiones ADR Fase 0

- **ADR-001**: Hexagonal por servicio, no por monolito. Cada `domain` sin frameworks.
- **ADR-002**: Postgres para agregados transaccionales, Mongo para config/CMS. Ver `docs/adr/002-*.md`.
- **ADR-003**: RabbitMQ `domain_events` exchange topic, routing_key = `event_type`.
- **ADR-004**: Fase 0 usa Nginx, Fase 5 migra a Kong si se necesita JWT plugin centralizado.

## Cómo validar Fase 0

```powershell
cd D:\sistema_egresados_hexagonal
Copy-Item .env.example .env
Copy-Item services/s1-core/.env.example services/s1-core/.env
Copy-Item services/s2-connect/.env.example services/s2-connect/.env
Copy-Item services/s3-insight/.env.example services/s3-insight/.env

docker compose up -d --build
docker compose ps
.\scripts\verify-fase0.ps1

# Probar negocio S1 (hexagonal)
curl -X POST "http://localhost:8000/api/v1/core/convocatorias?empresa_id=demo" -H "Content-Type: application/json" -d '{"titulo":"Desarrollador Fullstack","descripcion":"Vacante prueba hexagonal","ubicacion":"Mocoa","vacantes":2}'
curl "http://localhost:8000/api/v1/core/convocatorias?page=1&page_size=5"
curl http://localhost:8001/api/v1/connect/carousel/public
curl -X POST http://localhost:8002/api/v1/insight/analizar -H "Content-Type: application/json" -d '{"convocatoria_id":"test","titulo":"Vacante cripto inversion","descripcion":"pago anticipado whatsapp"}'
```

Esperado:

- `POST /convocatorias` → `201` + evento `convocatoria.creada` log en `docker compose logs s1-core s3-insight`
- `POST /analizar` con "cripto" → `nivel_riesgo_global=medio, requiere_revision_manual=true`

## Próximos pasos (Fase 1)

1. Refactorizar monolito `D:\sistema_egresados_uniputumayo\backend` in-place a hexagonal (mover `services/*` a `application/use_cases`).
2. Añadir tests `pytest` para `CreateConvocatoriaUseCase` con mocks `InMemoryConvocatoriaRepo + LogPublisher`.
3. Habilitar `S1 PATCH /convocatorias/{id}/analisis` para que S3 worker actualice `analisis_resultado`.

## Riesgos Fase 0

| Riesgo | Mitigación |
|--------|------------|
| `libs/shared` diverge entre py/ts/go | Script `scripts/sync-shared.ps1` copia `enums.py → enums.ts/go` |
| Docker build Go falla por `go.mod` incompleto | `go mod tidy` en `services/s3-insight` antes de `docker build` |
| Gateway 404 en legacy `/api/v1/*` | `infra/gateway/nginx.conf` location `/api/v1/` fallback a S1 |
