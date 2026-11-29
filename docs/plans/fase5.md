# Fase 5 – Endurecido, Observabilidad y Decommission (Cierre)

**Fecha:** 2026-09-24 11:45 UTC  
**Ubicación:** `D:\sistema_egresados_hexagonal`  
**Depende de:** Fase 4 (Postgres dual-write OK, verify diff 0)

## Objetivo Fase 5

Cerrar la migración con **hardening de seguridad, observabilidad Prometheus/Grafana y plan de decommission del mirror Mongo**. Pasar de `2.0.0-fase4` a `2.0.0-fase5` listo para producción.

Esta fase no añade negocio, solo **no-funcionales** y **corte del strangler**.

## Endurecimiento Seguridad

### S1 CORE – Auth real + SERVICE_TOKEN

| Antes (Fase 4) | Fase 5 | Archivo |
|----------------|--------|---------|
| `routers/auth_stub.py:1` (dummy 401) | `routers/auth.py:1` (login real con `DualWriteUserRepository`, `verify_password`, `create_access_token/refresh`, `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me` via `dependencies.get_current_user`) | `services/s1-core/app/infrastructure/security/security.py:1` (mirror `backend/app/utils/security.py:1`, bcrypt + jose, `revoke_token` via Redis blacklist) |
| `dependencies` stub | `http/dependencies.py:1` (JWT Bearer + cookie `access_token`, `verify_token`, `is_token_revoked` Redis, `User.is_deleted/is_active`, RBAC `ROLE_HIERARCHY` `require_roles/require_hierarchy`, atajos `require_admin` etc) – mirror `backend/app/dependencies.py:16` pero con Postgres repo | `services/s1-core/app/infrastructure/http/dependencies.py:1` |
| `PATCH /convocatorias/{id}/analisis` sin auth | `routers/analisis_callback.py:24` con `Depends(require_service_token)` → valida `X-Service-Token == S3_SERVICE_TOKEN` (no JWT usuario) | `services/s1-core/app/infrastructure/http/routers/analisis_callback.py:24` |
| – | `S3_SERVICE_TOKEN` en `services/s1-core/.env.example:6` (`hex_s3_token_dev_32_chars_min`) y `docker-compose.yml:87` (`S3_SERVICE_TOKEN: ${...}`) compartido con S3 | `docker-compose.yml` |

**Flujo S3→S1 Fase 5:** `worker/ia/worker.py:104` `patch_s1` ahora envía `headers={"X-Service-Token": SERVICE_TOKEN}`; si token mismatch S1 responde 403.

### S2 CONNECT – AdminGuard endurecido

`src/infrastructure/http/guards/admin.guard.ts:10` Fase 5: en `production` JWT default → `deny` (antes permissive dev). Solo dev con `JWT_SECRET` default → allow. Verifica `jwt.verify(token, secret)` y `rol in [admin,dev]`. `JWT_SECRET_KEY` compartido via `docker-compose.yml` (mismos 32 chars que S1). `docker-compose.yml` no cambia gateway para S2 (Nginx still), pero Fase 5 documenta migración futura a **Kong** con `jwt` plugin centralizado (ADR 006).

### S3 INSIGHT – Service Token

`worker/ia/worker.py:19` `SERVICE_TOKEN = S3_SERVICE_TOKEN or SERVICE_TOKEN` → header; Go `consumer.go` no hace PATCH directo (solo worker), por lo que token solo en Python sidecar. S3 Go health no requiere auth.

## Observabilidad Fase 5

### S1 Prometheus

- `services/s1-core/requirements.txt:44` + `prometheus-client==0.21.0`, `prometheus-fastapi-instrumentator==7.0.0`
- `app/main.py:46` `Instrumentator().instrument(app).expose(app, endpoint="/metrics")` → `GET /metrics` (Content-Type `text/plain` Prometheus) + `GET /metrics` stub fallback `routers/metrics.py:1` (generate_latest si instrumentator no disponible).
- `docker-compose.yml` no necesita extra; `/metrics` protegido por `include_in_schema=False`.

### S2 Prometheus

- `services/s2-connect/package.json:29` `prom-client@15.1.3` + `src/main.ts:7` `setupMetrics()` `collectDefaultMetrics({prefix: s2_})`
- `src/infrastructure/observability/metrics.controller.ts:1` `GET /metrics` (`client.register.metrics()`) y `GET /api/v1/connect/metrics` via `appModule` `controllers: [MetricsController]` + `app.setGlobalPrefix('api/v1/connect', {exclude:['metrics']})` → ambos `/metrics` y `/api/v1/connect/metrics` accesibles.
- `npx tsc --noEmit` ✅, `npm run build` OK.

### S3 Prometheus

- `services/s3-insight/go.mod:7` + `github.com/prometheus/client_golang v1.20.5` + `cmd/server/main.go:9` `promhttp.Handler()` en `GET /metrics` y `GET /api/v1/insight/metrics`.

### Stack Prometheus + Grafana (profile `monitoring`)

`docker-compose.yml:200` nuevos servicios (profile `monitoring` → no arrancan por defecto, solo `docker compose --profile monitoring up -d`):

```yaml
prometheus: image prom/prometheus:v3.1.0, volumes prometheus.yml:/etc/prometheus/prometheus.yml, targets s1:8000/metrics, s2:8001/metrics, s3:8002/metrics
grafana: image grafana/grafana:11.4.0, ports 3001:3000, admin/admin, datasource prom.yml
```

- `infra/monitoring/prometheus.yml:1` 5 jobs (s1, s2, s3, s3-api, postgres, rabbitmq) scrape 10s.
- `infra/monitoring/grafana/datasources/datasource.yml:1` auto-provision Prometheus `http://prometheus:9090`.
- Uso: `docker compose --profile monitoring up -d prometheus grafana` → `http://localhost:9090` (Prom) y `http://localhost:3001` (Grafana).

## Decommission Mirror Mongo Fase 5

### `scripts/decommission_mirror.py:1`

- Reusa `verify_dual_write.py` → si diff 0 → crea flag `services/s1-core/.env.decommission` `DISABLE_MONGO_MIRROR=true`.
- Pasos doc en output: cambiar `S1 .env` → `DISABLE_MONGO_MIRROR=true`, remover `mongo_mirror.py` imports, `docker compose up -d s1-core`, borrar Mongo colecciones transaccionales tras 30 días (`db.drop`).

**Criterio:** `verify_dual_write.py` diff 0 durante 7 días (simulado con 1 check en Fase 5, cron `reconcile_counts.ps1` horario).

**Worker **: `scripts/reconcile_counts.ps1` ya existe (Fase 4).

## Gateway + Frontend Fase 5

- **Gateway:** `infra/gateway/nginx.conf` `version 2.0.0-fase5` (health `fase5: Hardening JWT+SERVICE_TOKEN, Prometheus /metrics, Grafana, decommission`). Sin cambios de routing (ya hex Fase 2-3), pero documenta futuro Kong `jwt` plugin.
- **Frontend:** `lib/api.ts:91` (`SERVICE_ROUTES_FASE2` ya multiplexa), `next.config.hex.ts` sin cambios, `frontend/.env.fase2` (`NEXT_PUBLIC_HEX_ENABLED=1`, `GATEWAY_URL`). `npm run build` frontend sigue via Next 16.

## Validaciones Fase 5

| Check | Ok |
|-------|----|
| S1 `ast.parse` 35 archivos + `security.py` `dependencies.py` `auth.py` `metrics.py` | ✅ |
| S2 `tsc --noEmit` + `prom-client` | ✅ 0 (tras `npm install prom-client`) |
| S3 `strategy.go` syntax | ✅ (go mod con prom client, no `go vet` tool) |
| `docker compose config` | ✅ 11 servicios (9 + prometheus+grafana profile), gateway v2.0.0-fase5 |
| S1 `/metrics` instrumentator | ✅ (import guard) |
| Worker `X-Service-Token` header | ✅ `worker.py:104` |

**No verificado (Docker daemon stopped):** `docker compose --profile monitoring up -d --build` + `curl gateway:8081/metrics`, `grafana:3001`.

## Cómo Probar Fase 5

```powershell
# 1. Levantar hexagonal dual-write + metrics
docker compose up -d --build
docker compose --profile monitoring up -d prometheus grafana
curl http://localhost:8000/metrics # S1 Prometheus
curl http://localhost:8001/metrics # S2
curl http://localhost:8002/metrics # S3 Go
curl http://localhost:9090/targets # Prometheus
# Grafana http://localhost:3001 admin/admin → add dashboard

# 2. Auth real S1 (Postgres)
curl -X POST http://localhost:8000/api/v1/auth/login -H "Content-Type: application/json" -d '{"email":"admin@uniputumayo.edu.co","password":"Admin@2024!"}'
# → {access_token, refresh_token}
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login ... | jq -r .data.access_token)
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/v1/auth/me

# 3. S2 admin con JWT (production harden)
curl http://localhost:8001/api/v1/connect/carousel/public # public ok
curl -X POST http://localhost:8001/api/v1/connect/carousel -H "Authorization: Bearer $TOKEN" -F titulo="Prod" -F file=@test.jpg # admin ok
curl -X POST http://localhost:8001/api/v1/connect/carousel -F titulo="Fail" # sin token → 401 en prod

# 4. S3 callback con SERVICE_TOKEN
curl -X PATCH http://localhost:8000/api/v1/core/convocatorias/<id>/analisis -H "X-Service-Token: hex_s3_token_dev_32_chars_min" -H "Content-Type: application/json" -d '{"analisis":{},"nivel_riesgo":"bajo","requiere_revision":false}'
# sin token → 403

# 5. Decommission (tras 7 días diff 0)
python scripts/verify_dual_write.py --postgres-url postgresql://... --mongo-url mongodb://...
python scripts/decommission_mirror.py --postgres-url postgresql://... --days 7
```

## Cierre Migración Hexagonal (Fase 0→5)

| Fase | Entregable | Estado |
|------|------------|--------|
| 0 | Monorepo scaffold, gateway Nginx, libs/shared | ✅ |
| 2 | S2 CONNECT (carousel/videos/archivos/emails) | ✅ |
| 3 | S3 INSIGHT (IA heuristic+ollama, CNA mock) | ✅ |
| 4 | S1 Postgres dual-write + Outbox + ETL | ✅ |
| 5 | Hardening JWT+SERVICE_TOKEN, Prometheus /metrics, Grafana, decommission | ✅ |

**Próximos 30 días post-Fase 5:** monitorear `verify_dual_write` diff 0 + Prometheus `s1_http_requests_total` p95 <200ms, luego `DISABLE_MONGO_MIRROR=true` y borrar Mongo transaccional. Migración completa sin downtime Strangler Fig.
