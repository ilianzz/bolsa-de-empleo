# Fase 4 – Partición Postgres + Dual-Write + CDC (Crítica)

**Fecha:** 2026-09-24 11:35 UTC  
**Ubicación:** `D:\sistema_egresados_hexagonal`  
**Depende de:** Fase 3 (S3 INSIGHT) – **Fase más crítica: migra agregados transaccionales a relacional**

## Objetivo Fase 4

Migrar el núcleo transaccional de Mongo (único) a **Postgres primario + Mongo mirror** con garantía ACID, sin downtime, habilitando S3 warehouse real en Fase 5.

**Principio dual-write (Strangler):** Durante 2-4 semanas S1 escribe **Postgres (commit) + Mongo mirror (fire-and-forget)** y publica outbox → RabbitMQ. Lecturas ya van a Postgres. Verificación nightly compara counts.

## Esquema Postgres Fase 4

**13 tablas** en `services/s1-core/alembic/versions/0001_fase4_initial.py:1` (mirror de 34 DOCUMENT_MODELS `backend/app/database.py:56` pero normalizado):

| Tabla Postgres | Origen Mongo | Notas Fase 4 |
|----------------|--------------|--------------|
| `users` (ix email unique, rol) | `users` | PK string (uuid), `is_deleted` |
| `carreras` (unique nombre) | `carreras` | catálogo |
| `egresados` (uq tipo+numero, fk user) | `egresados` | FK `user_id` SET NULL |
| `egresados_carreras` (uq egresado+carrera) | `egresados_carreras` | 1..N titulaciones, `fecha_graduacion` |
| `egresados_datos_extra` (uq egresado+campo_nombre, jsonb valor) | `egresados_datos_extra` (EAV terciaria) | Antes `(egresado_id,campo_id)` → ahora `(campo_nombre)` jsonb para pipeline CNA `WHERE valor ?` |
| `empresas` (ix nit, estado) | `empresas` | FK `user_id` |
| `empresas_datos_extra` | `empresas_datos_extra` | jsonb |
| `categorias` (unique slug) | `categorias` | `carreras_ids` jsonb legacy |
| `convocatorias` (ix estado+is_deleted, fk empresa) | `convocatorias` (22 campos + `analisis_resultado` jsonb) | Dual-write ya existía Fase 0-3, ahora primario. `categorias_ids` jsonb + `categorias_nombres` desnormalizado |
| `postulaciones` (uq egresado+convocatoria) | `postulaciones` | FK triple, `documentos` jsonb, `matchmaking_score` |
| `contratos` (unique `codigo_unico` CTR-YYYY-NNNNN, ix estado) | `contratos` | `codigo_unico` con `Distributed Lock` `SELECT .. FOR UPDATE` en `DualWriteContratoRepository.next_codigo_unico` |
| `contrato_sequences` (year pk, last_number) | – (nuevo para secuencia) | Reutiliza código si `rechazado_egresado` (lógica Fase 5) |
| `solicitudes_registro` (uq tipo+numero) | `solicitudes_registro` | |
| `s1_core_outbox` (ix event_type, aggregate_id, published) | – (nuevo) | CDC outbox pattern `event_type, aggregate_type, aggregate_id, payload jsonb, published bool` |

**No migradas a Postgres en Fase 4 (quedan Mongo):** `campo_dinamico`, `paso_config`, `seccion_config`, `encuesta_definicion`, `carousel_items`, `videos_informativos`, `audit_logs` (hot TTL), `contact_logs` – permanecen en S2/S1 Mongo y serán Postgres Fase 5 si hace falta.

**Alembic:** `alembic.ini` → `postgresql://egresados:secret@localhost:5432/egresados_hex` ; `upgrade head` crea 13 tablas + índices. `init_postgres()` en `services/s1-core/app/infrastructure/database/postgres.py:1` hace `create_all` si no hay alembic en dev.

## Dual-Write S1 Fase 4

### `app/infrastructure/adapters/persistence/dual_write/`

| Archivo | Patrón | Detalle |
|---------|--------|---------|
| `mongo_mirror.py:1` | Mirror helper | `MongoMirror.upsert(collection, id, doc)` fire-and-forget, `get_mirror()/set_global_mirror()` seteado en `database/mongo.py:connect_mongo` lifespan |
| `convocatoria_dual.py:1` | Dual `ConvocatoriaRepository` | `save()` → Postgres `commit` + `mirror.upsert("convocatorias", id, doc)` + `_outbox("convocatoria.creada")`. `update_analisis` mirror + outbox. Lecturas solo Postgres (fallback si pre-migración). |
| `user_dual.py:1` | Dual `UserRepository` | Idem `users` |
| `contrato_dual.py:1` | Dual `ContratoRepository` + secuencia | `next_codigo_unico` con `SELECT .. FOR UPDATE` en `contrato_sequences` → `CTR-YYYY-NNNNN` ACID, `save()` mirror. `find_pendientes_vencidos` para `VencimientoContratoService` ya lee Postgres. |

**Uso en routers:** `services/s1-core/app/infrastructure/adapters/http/routers/convocatorias.py:7` ahora `from dual_write.convocatoria_dual import DualWriteConvocatoriaRepository` (antes `postgres.convocatoria_repo`). Mensaje: `dual-write (Postgres+Mongo mirror) + evento outbox → S3`.

### Outbox CDC `app/infrastructure/adapters/messaging/outbox_worker.py:1`

- `OutboxTable` (`s1_core_outbox`) escrita en misma transacción que `convocatorias`/`contratos` (atomicidad).
- Worker `run_outbox_worker(db_factory, publisher, 5s)` poll `published=false` LIMIT 20 → `publisher.publish(DomainEvent)` (Rabbit `domain_events` exchange topic) → `published=true`. Retry `retry_count` + `last_error`.
- Iniciado en `app/main.py:lifespan` como `asyncio.create_task` (análogo a backup_service 3AM pero 5s). Cancelado en shutdown.

### Lifespan S1 Fase 4 `app/main.py:21`

```python
await connect_mongo() # setea MongoMirror global
outbox_task = create_task(run_outbox_worker(AsyncSessionLocal, RabbitEventPublisher, 5))
yield; outbox_task.cancel()
```

### Contrato Código Único Distribuido

`contrato_dual.py:next_codigo_unico` evita lock distribuido de monolito (`utils/contrato_id_generator.py`) usando **Postgres row lock** `SELECT ... FOR UPDATE` sobre `contrato_sequences(year)`. Garantiza CTR anual sin colisión en N réplicas S1.

## ETL `scripts/etl_mongo_to_postgres.py:1`

**Modo soportado Fase 4:** `--json-dir D:\sistema_egresados_uniputumayo\db\data` (export_clean_data) → Postgres. `--dry-run` solo cuenta.

- `_decode_bson` replica `backend/app/database.py:144` ( `$oid,$date,$ref,$binary,$numberDecimal` ).
- `oid_str` convierte ObjectId/DBRef → string uuid (Postgres PK).
- Por colección: `users` (9 cols), `carreras`, `egresados` (DBRef user_id), `empresas`, `convocatorias` (jsonb categorias, analisis), `postulaciones`, `contratos`, `categorias`, `solicitudes` – `INSERT ... ON CONFLICT (id) DO NOTHING` + `await s.commit()`.
- `migrate_from_json(json_dir, postgres_url)` crea tablas `Base.metadata.create_all` y bulk por `async_sessionmaker`.
- Uso:
  ```powershell
  python scripts/etl_mongo_to_postgres.py --json-dir D:\sistema_egresados_uniputumayo\db\data --postgres-url postgresql://egresados:egresados_secret@localhost:5432/egresados_hex --dry-run
  python scripts/etl_mongo_to_postgres.py --json-dir D:\sistema_egresados_uniputumayo\db\data --postgres-url postgresql://egresados:egresados_secret@localhost:5432/egresados_hex
  ```

### Verificación `scripts/verify_dual_write.py:1` + `scripts/reconcile_counts.ps1`

- `verify(mongo_url, postgres_url)` cuenta `SELECT COUNT(*)` Postgres vs `count_documents` Mongo para 8 colecciones (`users` etc) + `outbox pendings`. Diff 0 → ✅, warning si divergen → re-ejecutar ETL.
- `reconcile_counts.ps1` wrapper para Task Scheduler cada hora.
- Uso nightly: `python scripts/verify_dual_write.py --postgres-url postgresql://... --mongo-url mongodb://...`

## Gateway + Frontend Fase 4

- **Gateway:** `infra/gateway/nginx.conf` `version 2.0.0-fase4` (S1 ahora `core+analisis-callback`, S3 ya incluía legacy `stats/cna`). Sin cambios de routing Fase 4 (ya hex Fase 2-3 cubre). `depends_on s1: healthy` asegura Postgres init.
- **Frontend:** `lib/api.ts:91` (`SERVICE_ROUTES_FASE2` ya multiplexa insight) + `next.config.hex.ts` sin cambios. `NEXT_PUBLIC_HEX_ENABLED=1` ya activo desde Fase 2.
- **S2/S3:** sin cambios Fase 4 (S2 CMS, S3 insight mock → Fase 4 S3 leerá Postgres read-replica cuando CDC listo).

## Cómo Probar Fase 4

```powershell
# 1. Preparar Postgres (si no docker)
docker compose up -d postgres mongo redis rabbitmq --wait
alembic -c services/s1-core/alembic.ini upgrade head  # o deja create_all en dev

# 2. ETL desde dumps
python scripts/etl_mongo_to_postgres.py --json-dir D:\sistema_egresados_uniputumayo\db\data --postgres-url postgresql://egresados:egresados_secret@localhost:5432/egresados_hex --dry-run
python scripts/etl_mongo_to_postgres.py --json-dir D:\sistema_egresados_uniputumayo\db\data --postgres-url postgresql://egresados:egresados_secret@localhost:5432/egresados_hex

# 3. Verificar
python scripts/verify_dual_write.py --postgres-url postgresql://egresados:egresados_secret@localhost:5432/egresados_hex --mongo-url mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO

# 4. Levantar hexagonal dual-write
docker compose up -d --build  # S1 ahora DualWrite + Outbox
curl -X POST "http://localhost:8000/api/v1/core/convocatorias?empresa_id=demo" -H "Content-Type: application/json" -d '{"titulo":"Ingeniero Civil Fase4","descripcion":"Obra civil formal","ubicacion":"Mocoa","vacantes":1}'
# → Postgres convocatorias + Mongo mirror + outbox + Rabbit → S3 worker → PATCH analisis
curl http://localhost:8000/api/v1/core/convocatorias/{id}/analisis
# Verificar dual: mongosh --eval 'db.convocatorias.countDocuments()' vs psql 'SELECT count(*) FROM convocatorias'
# Outbox: psql 'SELECT count(*) FROM s1_core_outbox WHERE published=false' → 0 tras 5s

# 5. Frontend hex ya usa Postgres vía S1 dual-write, sin cambios
cd frontend; pnpm dev  # con .env.fase2 HEX_ENABLED=1
```

## Próximos Pasos Fase 5 (Cierre)

- **Endurecer:** Kong JWT plugin centralizado, `AdminGuard` S2/S3 con `JWT_SECRET` compartido, `S3_SERVICE_TOKEN` para callback.
- **Observabilidad:** Prometheus `/metrics` S1/S2/S3 + Grafana + pg_stat_statements.
- **Decommission:** Cuando `verify_dual_write` diff 0 durante 7 días, apagar mirror Mongo transaccional (quedan solo CMS/encuestas), borrar `mongo_mirror.py`.
- **S3 warehouse real:** Debezium `postgres → Kafka → S3` para CNA con datos reales (reemplaza mocks `GetDashboardStats`).

## Archivos Fase 4

- `services/s1-core/app/infrastructure/adapters/persistence/postgres/models.py` (reemplazo 96→250L, 13 tablas)
- `services/s1-core/alembic/versions/0001_fase4_initial.py` (nuevo, 13 tables)
- `services/s1-core/app/infrastructure/adapters/persistence/dual_write/{mongo_mirror,convocatoria_dual,user_dual,contrato_dual}.py` (4 nuevos)
- `services/s1-core/app/infrastructure/adapters/messaging/outbox_worker.py` (nuevo, CDC)
- `services/s1-core/app/infrastructure/database/mongo.py` (+mirror global)
- `services/s1-core/app/main.py` (+outbox worker, v2.0.0-fase4)
- `services/s1-core/app/infrastructure/adapters/http/routers/{convocatorias,analisis_callback}.py`
- `scripts/etl_mongo_to_postgres.py`, `scripts/verify_dual_write.py`, `scripts/reconcile_counts.ps1`
- `infra/gateway/nginx.conf` (v2.0.0-fase4)

Fase 4 lista para `alembic upgrade + ETL + docker compose up` en cuanto Postgres local levante.
