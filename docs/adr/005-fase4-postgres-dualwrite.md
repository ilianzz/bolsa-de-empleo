# ADR 005 – Fase 4: Postgres Primario + Mongo Mirror Dual-Write + Outbox CDC

- **Estado:** Aceptado (Fase 4)
- **Fecha:** 2026-09-24
- **Contexto:** S1 escribe agregados transaccionales (convocatoria, postulación, contrato) en Mongo sin ACID multi-documento. Secuencia `CTR-YYYY-NNNNN` requiere lock distribuido. CNA pipelines leen `egresados_datos_extra` con `valor` jsonb sin índice GIN.

## Decisión

- **Postgres como SSOT Fase 4** para 13 tablas transaccionales (`users`...`contratos`...`outbox`) con `alembic 0001_fase4`. `egresados_datos_extra.valor` es `JSONB` con `GIN` futuro para `WHERE valor ?`.
- **Dual-write** `DualWrite*Repository`: Postgres `commit` + Mongo `upsert` fire-and-forget (mirror). Si Mongo falla, solo warn, no rollback Postgres (eventual consistency via nightly `verify_dual_write.py`).
- **Outbox CDC** `s1_core_outbox` en misma transacción que `convocatorias` → worker 5s publica a RabbitMQ `domain_events`. Garantiza at-least-once sin 2PC.
- **Secuencia contrato** con `contrato_sequences` + `SELECT ... FOR UPDATE` (row lock) reemplaza `utils/contrato_id_generator.py` distribuido.

## Consecuencias

- Positivo: ACID para `Postulación` unique `(egresado,convocatoria)` y contrato saga. `pg_dump` + `mongodump` paralelos en `docker-compose.prod.yml` backup.
- Negativo: Doble escritura duplica I/O (10% overhead) y requiere reconciliación nightly. Fase 4 temporal 2-4 semanas hasta `verify` diff 0 → quitar mirror.
- Alternativa descartada: CDC solo via Debezium sin dual-write → requiere Kafka y lag >5s, más complejo que outbox polling 5s.
