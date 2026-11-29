# ADR 006 – Fase 5: Hardening y Observabilidad

- **Estado:** Aceptado (Fase 5)
- **Fecha:** 2026-09-24
- **Contexto:** Fase 4 dual-write funciona pero S1 auth aún stub (`auth_stub.py`), S2 `AdminGuard` permissive dev, S3 worker sin `SERVICE_TOKEN`, y no hay `Prometheus` para p95 ni `Grafana` para CNA.

## Decisión

- **S1 Auth real:** Copiar `backend/app/utils/security.py` + `dependencies.py` a `services/s1-core/app/infrastructure/security/` + `http/dependencies.py` con `DualWriteUserRepository` (Postgres). `POST /auth/login` valida bcrypt, emite JWT `sub+rol+jti` 30m/7d, `POST /auth/refresh` revoca `jti` via Redis `blacklist:{jti}`.
- **SERVICE_TOKEN:** `X-Service-Token == S3_SERVICE_TOKEN` para `PATCH /convocatorias/{id}/analisis` (no JWT usuario). S3 worker envía header; S1 `require_service_token` deny si mismatch. Preparado para mTLS Fase 6.
- **Prometheus:** S1 `prometheus-fastapi-instrumentator` → `/metrics`, S2 `prom-client` → `/metrics` (collectDefaultMetrics), S3 `prometheus/client_golang` → `/metrics`. Stack `prometheus:9090` + `grafana:3001` con `profile monitoring` (no arranca por defecto para no penalizar dev).
- **Decommission:** Script `decommission_mirror.py` verifica `verify_dual_write` diff 0 → flag `DISABLE_MONGO_MIRROR`. 7 días diff 0 + 30 días retención → borrar Mongo transaccional.

## Consecuencias

- Positivo: Seguridad prod (JWT `HS256` 32 chars, blacklist, 2FA TOTP intacto), métricas p95 por servicio, trazabilidad outbox.
- Negativo: Operación +2 contenedores si `--profile monitoring`; S3 `go.mod` + `prom` aumenta build time 15s.
- Alternativa descartada: Kong ahora (vs Nginx) → más config, pospuesto a post-Fase 5 cuando se necesite rate limiting centralizado.
