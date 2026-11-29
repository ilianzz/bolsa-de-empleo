# ADR 002 – Bases Políglotas (Postgres + Mongo)

- **Estado:** Aceptado (Fase 0)
- **Fecha:** 2026-09-24
- **Contexto:** Monolito usa solo Mongo `backend/app/database.py:56` 34 `DOCUMENT_MODELS`. Para contratos se necesita ACID y `SELECT ... FOR UPDATE` para `codigo_unico CTR-YYYY-NNNNN`; para campos dinámicos se necesita flexibilidad EAV.

## Decisión

| Agregado | BD primaria | BD secundaria | Justificación |
|----------|-------------|---------------|---------------|
| `users, egresados, empresas, convocatorias, postulaciones, contratos, solicitudes` | **Postgres** | — | FK, transacciones, `JOIN` núcleo bolsa, deadlines 8 días hábiles `backend/app/config.py:79` |
| `campos_dinamicos, paso_config, seccion_config, carousel, videos, audit_logs (hot)` | **Mongo** | Postgres archive | Flexibilidad documental, TTL `audit_logs` `backend/app/database.py:274` |
| `egresados_datos_extra, empresas_datos_extra` | **Postgres jsonb** | Mongo config | EAV valores consultados en pipelines CNA con `WHERE valor ?` y `jsonb` |
| `encuestas (definición)` | Mongo | — | Versionado documental |
| `encuestas_respuestas (hechos anonimizados)` | Postgres | — | Agregaciones CNA con window functions, `pgvector` futuro para embeddings CV |

## Consecuencias

- S1 es dual-write en Fase 4 (Postgres + Mongo) con reconciliación nightly.
- S3 warehouse lee CDC (Debezium) desde S1 Postgres para analítica.
- Operación: 2 backups (`pg_dump` + `mongodump`) ya previstos en `docker-compose.prod.yml` `backup` service.
