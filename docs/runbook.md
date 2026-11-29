# Runbook Operación – Hexagonal Fase 5-6

## Stack Prod
`Gateway Nginx :80 → S1:8000 (Python) | S2:8001 (NestJS) | S3:8002 (Go+Python) + Postgres:5432 + Mongo:27017 + Redis:6379 + RabbitMQ:5672/15672 + Prometheus:9090 + Grafana:3001`

## Comandos Día 0

```powershell
# 1. Env prod (copiar y editar secrets)
Copy-Item .env.example .env; notepad .env # password, JWT_SECRET_KEY, S3_SERVICE_TOKEN, S1_POSTGRES_URL, S3_POSTGRES_URL
Copy-Item services/s1-core/.env.example services/s1-core/.env; notepad services/s1-core/.env
# idem s2,s3

# 2. Build + migrate + ETL
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build postgres mongo redis rabbitmq --wait
alembic -c services/s1-core/alembic.ini upgrade head
python scripts/etl_mongo_to_postgres.py --json-dir D:\sistema_egresados_uniputumayo\db\data --postgres-url postgresql://egresados:secret@localhost:5432/egresados_hex
python scripts/verify_dual_write.py --postgres-url postgresql://... --mongo-url mongodb://...

# 3. Levantar hexagonal
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
.\scripts\validate-all.ps1; .\scripts\verify-fase0.ps1 # health gateway v2.0.0-fase5
curl http://localhost:8081/health; curl http://localhost:8000/metrics; curl http://localhost:9090/targets # si --profile monitoring

# 4. Backups diarios (HTTP gateway no termina TLS; usar un proxy TLS externo)
docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile backup up -d --build backup

# 5. Frontend prod (opcional docker)
Copy-Item frontend/.env.fase2 frontend/.env.local # HEX_ENABLED=1, GATEWAY_URL=/api/v1
cd frontend; pnpm install; pnpm build; pnpm start # o docker compose con frontend profile
```

## Operación Diaria

| Tarea | Comando | Frecuencia |
|-------|---------|------------|
| Health | `.\scripts\verify-fase0.ps1` | cada hora |
| Dual-write check | `python scripts/verify_dual_write.py --postgres-url ...` o `.\scripts\reconcile_counts.ps1` | cada hora |
| Outbox lag | `psql -c "SELECT count(*) FROM s1_core_outbox WHERE published=false"` → 0 | cada 5m |
| Eventos S2 fallidos | Revisar `s2_connect_dlq` en RabbitMQ Management antes de reencolarlos | cada hora |
| Logs | `docker compose logs -f s1-core s2-connect s3-insight --tail 100` | on-demand |
| Métricas | `http://localhost:9090` (Prom) + `http://localhost:3001` (Grafana admin/admin) | continuo |
| Backups | `docker exec hex_backup /usr/local/bin/backup.sh` (mongodump+pg_dump, retención 30d; archivos en `./backups`) | 3AM |

## Incidentes

- **S1 5xx p95>200ms:** escalar `docker compose up -d --scale s1-core=3`, revisar `pg_stat_statements` por `convocatorias` lock.
- **Outbox lag >100:** `docker compose logs s1-core` → `RabbitEventPublisher` warn, reiniciar `outbox_task` o Rabbit.
- **S3 worker no PATCH:** `docker logs hex_s3_worker` → `X-Service-Token mismatch` → sincronizar `S3_SERVICE_TOKEN` en `s1` y `s3`.
- **Correo/evento S2 fallido:** revisar el payload y `x-processing-error` en `s2_connect_dlq`; corregir el problema antes de reprocesarlo para evitar pérdida silenciosa o ciclos de reintento.
- **Decommission:** tras 7 días `verify` diff 0 → `python scripts/decommission_mirror.py --days 7` → `DISABLE_MONGO_MIRROR=true` → `docker compose up -d s1-core` → 30 días después `mongosh --eval 'db.dropDatabase()'` colecciones transaccionales.

## Rollback

Si S1 Postgres falla post-ETL: gateway `location /api/v1/` ya apunta a S1 dual-write; si S1 down, `docker compose logs` + `docker compose up -d --force-recreate s1-core`. Si S1 prod no levanta, revertir gateway a monolito `D:\sistema_egresados_uniputumayo\docker-compose.yml` (`backend:8000`) en <5m (Strangler Fig).

## Contacto

- Logs: `infra/monitoring` + `docker compose logs`
- Secrets: `.env` (no commit), `JWT_SECRET_KEY` rotar cada 90d con `alembic` no requerido

## Pendientes antes de exponer a Internet

- El gateway de este Compose solo escucha HTTP; terminar TLS en un proxy externo.
- MongoDB, Redis y RabbitMQ usan configuración de desarrollo sin autenticación. Añadir credenciales y restringir sus puertos antes de publicar el stack.
