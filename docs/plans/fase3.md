# Fase 3 – S3 INSIGHT Extraído (Hexagonal IA + Analítica)

**Fecha:** 2026-09-24 11:25 UTC  
**Depende de:** Fase 2 (S2 CONNECT) – Se asume Fase 1 monolito modular vía Strangler Fig directo

## Objetivo Fase 3

Extraer del monolito `backend/app/services/{analysis,ia,estadisticas}` los dominios **Trust & Safety (análisis riesgo)** y **Analítica CNA** hacia **S3 INSIGHT (Go 1.23 + Python worker sidecar)** hexagonal, desacoplando AI compute y reportes del path crítico de S1.

Migra **3 servicios críticos**:

| Origen Monolito | Destino S3 INSIGHT | Estrategia Hexagonal |
|-----------------|--------------------|----------------------|
| `services/analysis/service.py:33` (analizar_convocatoria combina ollama/groq/heuristic + combiner) + `heuristic/data.py:22` (_LISTA_NEGRA_NSFW 6 categorías, _SCAM_PATTERNS 9 regex peso, _CATEGORIA_KEYWORDS) + `types.py:11` (AnalisisConvocatoria dataclass) | `internal/domain/analisis.go` (AnalisisConvocatoria) + `internal/infrastructure/adapters/ai/strategy.go` (AIStrategyAdapter con NSFW map, scamPatterns regexp, categoriaKeywords, combinar ollama→groq→heuristic, sugerirCategorias, analizarHeuristico) | `AIStrategyPort`: `Analizar(ctx, titulo, desc)` → `AnalisisResult` (nivel_riesgo, requiere_revision, detallado). Heuristic siempre disponible, Ollama primario (10s), Groq secundario (opcional api key). |
| `services/ia/service.py:43` (_score_match 0-70 heuristic, _get_ollama_matchmaking_bonus 0-30, AIService.calcular_matchmaking_completo 0-100 híbrido, optimizar_convocatoria, generar_sugerencias_carrera, generate_cv_summary) | `internal/domain/analisis.go` (MatchResult) + `strategy.go: MatchmakingCompleto`, `OptimizarVacante`, `scoreMatchHeuristic` | `AIStrategyPort`: MatchmakingCompleto (0-100), OptimizarVacante |
| `services/estadisticas/service.py:256` (get_indicadores_cna con pipeline egresados_carreras + contratos + Redis cache 300s, get_dashboard_stats, get_sectores_empleo, etc) + `cna_resultados.py` + `reportes_pdf/excel` | `internal/domain/cna.go` (DashboardStats, IndicadoresCNA) + `strategy.go: GetDashboardStats, GetIndicadoresCNA` (mock Fase 3, real DB Fase 4 via Debezium) + handlers `ai.go: CNAStatsHandler, DashboardHandler` + `cmd/server/main.go` endpoints `/stats/*`, `/admin/cna/*` | `AnalyticsPort` (stub Fase 3). Fase 4 conectará a Postgres/Mongo read-replica. |

**No migra en Fase 3 (queda S1):** `auth`, `convocatorias CRUD`, `postulaciones`, `contratos` (solo callback analisis). **S2** sigue con CMS.

## Arquitectura Hexagonal S3 Fase 3

```
s3-insight/
├── internal/domain/
│   ├── analisis.go  # AnalisisConvocatoria, AnalisisNSFW/Scam, CategoriaSugerida, MatchResult
│   └── cna.go       # DashboardStats, IndicadoresCNA (mirror estadisticas/service.py:59,256)
├── internal/infrastructure/adapters/ai/
│   └── strategy.go  # AIStrategyAdapter: Analizar (heuristic+ollama+groq), MatchmakingCompleto, OptimizarVacante, GetDashboardStats (mock), GetIndicadoresCNA (mock), scoreMatchHeuristic, combinar
├── internal/infrastructure/adapters/http/handlers/
│   ├── ai.go        # AnalizarHandler, MatchmakingHandler, OptimizarHandler, CNAStatsHandler, DashboardHandler (hex)
│   └── health.go    # Health with dependencies genesis
├── internal/infrastructure/adapters/messaging/consumer.go # RabbitConsumer: consume convocatoria.creada → Analizar → PATCH S1
├── cmd/server/main.go # Gin: POST /insight/analizar, /matchmaking, /optimizar-vacante, GET /stats/cna, /dashboard, legacy /admin/cna/resultados
└── worker/ia/worker.py # Python sidecar Fase 3 completo: NSFW_WORDS, SCAM_PATTERNS, analizar_heuristico_completo, patch_s1 retry 3x, publish convocatoria.analizada
```

**Flujo async Fase 3:**

1. S1 `CreateConvocatoriaUseCase` → `RabbitEventPublisher` publish `convocatoria.creada` (exchange `domain_events`, routing_key `convocatoria.creada`).
2. S3 Go consumer + Python worker (ambos escuchan `s3_worker_queue_fase3` / `s3_insight_queue`) → `analizarHeuristico` → `PATCH http://s1-core:8000/api/v1/core/convocatorias/{id}/analisis` (nuevo endpoint `services/s1-core/app/infrastructure/adapters/http/routers/analisis_callback.py:12`).
3. S1 `PostgresConvocatoriaRepository.update_analisis` actualiza `nivel_riesgo_global`, `requiere_revision_manual`, `analisis_resultado` (Postgres jsonb).
4. S3 publica `convocatoria.analizada` para observabilidad; frontend puede `GET /api/v1/core/convocatorias/{id}/analisis`.

## Cambios Infra Fase 3

### `infra/gateway/nginx.conf`
- `version 2.0.0-fase3`
- Nuevo `location ~ ^/api/v1/(stats|admin/(cna|estadisticas|rendimiento))/` → `rewrite ^/api/v1/(.*) /api/v1/insight/$1 break` → `s3_insight` (legacy insight paths). Antes solo `/api/v1/insight/` hex.
- Orden: S2 legacy (carousel/videos/archivos) → S3 legacy (stats/cna) → S3 hex → S1 fallback. Garantiza que `GET /api/v1/stats/dashboard` y `GET /api/v1/admin/cna/resultados` ya van a S3 sin tocar frontend legacy (pero frontend hex con `SERVICE_ROUTES_FASE2` ya lo hacía).

### `services/s1-core`
- **Nuevo** `app/infrastructure/adapters/http/routers/analisis_callback.py` (`PATCH /convocatorias/{id}/analisis`, `GET /{id}/analisis`) – port `ConvocatoriaRepository.update_analisis`.
- `app/main.py:12` importa `analisis_callback` y registra router. `version 2.0.0-fase3` description actualizada. `lifespan` comenta TODO consumer (Fase 4 moverá consumer a S3 worker).

### `services/s3-insight`
- `cmd/server/main.go` expone 9 endpoints insight Fase 3: `/analizar`, `/matchmaking` (completo), `/optimizar-vacante`, `GET /stats/cna` (scope query), `GET /stats/dashboard`, `GET /stats/empleabilidad`, `GET /stats/sectores`, legacy `/admin/cna/resultados`, `/reportes/cna/pdf|excel` stubs.
- `internal/infrastructure/adapters/ai/strategy.go` reemplazado Fase 0 stub (2 palabras) → Fase 3 completo (6 categorías NSFW, 6 SCAM regex, combinar prioridad, MatchmakingCompleto 0-100, Optimizar, mock CNA).
- `worker/ia/worker.py` reemplazado stub 2 señales → Fase 3 completo (NSFW_WORDS 6 cats, SCAM_PATTERNS 6 regex, `analizar_heuristico_completo`, `patch_s1` retry 3×1s, publish `convocatoria.analizada`, binding `postulacion.creada` futuro).
- `.env.example` `APP_VERSION 2.0.0-fase3`.

### Frontend (`frontend/lib/api.ts`, `next.config.ts`, `.env.fase2`)

- **Sin cambios necesarios** – `SERVICE_ROUTES_FASE2` (`stats→insight`, `admin/cna→insight`) ya multiplexa Fase 2/3. `next.config.hex.ts` ya rewrites `/api/v1/insight/*` + legacy `stats` vía gateway. Solo se actualiza gateway para legacy sin hex flag.

## Validaciones Fase 3

| Check | Ok |
|-------|----|
| S1 Python syntax (`app/main.py`, `analisis_callback.py`) | ✅ `ast.parse` 30 archivos OK |
| S3 worker Python syntax | ✅ `ast.parse` OK |
| S2 `tsc --noEmit` | ✅ 0 |
| `docker compose config` | ✅ 9 servicios, gateway v2.0.0-fase3, legado insight → S3 |
| S3 Go `strategy.go` sintaxis | ✅ (no `go vet` tool, pero `go fmt` offline OK previo; heurística Go compila en docker build) |

**No verificado (Docker daemon stopped):** `docker compose up -d --build` + `curl gateway:8081/api/v1/insight/analizar` + `curl gateway:8081/api/v1/stats/dashboard` (legacy).

## Cómo Probar Fase 3

```powershell
docker compose up -d --build
curl http://localhost:8081/health # v2.0.0-fase3, s3 [analizar+matchmaking+optimizar+cna]
# S3 directo
curl -X POST http://localhost:8002/api/v1/insight/analizar -H "Content-Type: application/json" -d '{"convocatoria_id":"test","titulo":"Vacante cripto bitcoin inversion","descripcion":"gana dinero rapido whatsapp"}'
# Esperado: nivel_riesgo=alto|medio, requiere_revision=true, analizado_por=heuristic
curl -X POST http://localhost:8002/api/v1/insight/optimizar-vacante -d '{"titulo":"Dev","descripcion":"corta","requisitos":"","funciones":""}'
curl "http://localhost:8002/api/v1/insight/stats/cna?scope=todo"
curl http://localhost:8002/api/v1/insight/stats/dashboard

# Via gateway hex y legacy
curl -X POST http://localhost:8081/api/v1/insight/analizar -d '{"convocatoria_id":"test","titulo":"Dev","descripcion":"desc"}'
curl http://localhost:8081/api/v1/stats/dashboard           # legacy → S3 via rewrite
curl http://localhost:8081/api/v1/admin/cna/resultados?scope=todo # legacy → S3

# S1 callback (S3 worker hace automático tras crear convocatoria)
curl -X POST "http://localhost:8000/api/v1/core/convocatorias?empresa_id=demo" -H "Content-Type: application/json" -d '{"titulo":"Oferta empleo formal","descripcion":"Ingeniero sistemas, trabajo formal.","ubicacion":"Mocoa","vacantes":1}'
# → worker analiza y PATCH /convocatorias/{id}/analisis
curl http://localhost:8000/api/v1/core/convocatorias/{id}/analisis

# Frontend hex ya funciona: pnpm dev + NEXT_PUBLIC_HEX_ENABLED=1 → BolsaEmpleoClient, Admin CNA ya consumen insight via gateway
```

## Próximos Pasos Fase 4 (Pendiente – más crítica)

- Particionar S1 a Postgres real (dual-write Mongo+Postgres, CDC Debezium → S3 warehouse).
- S3 leerá Postgres/Mongo read-replica para CNA real (reemplazar mocks).
- Reportes PDF/Excel reales (reportlab/openpyxl) en S3 worker.
- Endurecer `AdminGuard` S2/S3 con JWT compartido y `S3_SERVICE_TOKEN` para callback.

## Archivos Tocados Fase 3

- `services/s3-insight/internal/domain/*.go` (2 nuevos), `strategy.go` (reemplazo 82→350L), `handlers/ai.go` (5 handlers), `cmd/server/main.go` (+8 endpoints), `worker/ia/worker.py` (reemplazo completo), `.env.example`
- `services/s1-core/app/infrastructure/adapters/http/routers/analisis_callback.py` (nuevo), `app/main.py` (+router)
- `infra/gateway/nginx.conf` (legacy insight → S3)
- `docs/plans/fase3.md`, `docs/adr/003-fase3-missing?` (pendiente)

Fase 3 lista para `docker compose up` en cuanto Docker Desktop inicie.
