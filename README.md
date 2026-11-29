# Sistema Egresados UniPutumayo – Arquitectura Hexagonal Políglota

Plataforma Bolsa de Empleo construida sobre **3 servicios hexagonales políglotas** + Frontend Next.js, con persistencia PostgreSQL y MongoDB.

## Arquitectura

```
┌─────────────┐      ┌──────────────────────┐      ┌─────────────────────────────────┐
│  Next.js 16 │─────▶│  API Gateway (Nginx) │─────▶│  S1 CORE  Python/FastAPI         │
│             │      │  /api/v1/core/*      │      │  PostgreSQL + Mongo  :8000      │
└─────────────┘      │  /api/v1/connect/* ──┼─────▶│  S2 CONNECT NestJS  :8001       │
                     │  /api/v1/insight/* ──┼─────▶│  S3 INSIGHT Go+Python :8002     │
                     └──────────────────────┘      └─────────────────────────────────┘
                               │                              │  RabbitMQ / Redis (async)
                               └──────────────────────────────┘
```

| Servicio | Stack | BD principal | Puerto | Responsabilidad |
|----------|-------|--------------|--------|-----------------|
| **S1 CORE** | Python 3.13 / FastAPI | PostgreSQL 16 + MongoDB | 8000 | Auth, usuarios, egresados, empresas, convocatorias y operaciones transaccionales |
| **S2 CONNECT** | TypeScript / NestJS 11 | PostgreSQL (solo lectura) + MongoDB + Redis | 8001 | Lecturas administrativas de convocatorias, emails, Cloudinary, carousel, videos, archivos |
| **S3 INSIGHT** | Go 1.23 + Python worker | PostgreSQL + MongoDB | 8002 | Análisis IA (Groq/Ollama), matchmaking, estadísticas CNA, reportes PDF/Excel |
| **Frontend** | Next.js 16 | — | 3000 | 75+ rutas, Tailwind, `lib/api.ts` multiplexor |

La API administrativa de lectura (`GET /api/v1/admin/convocatorias` y `GET /api/v1/admin/convocatorias/stats`) se sirve en S2. Su pool PostgreSQL usa conexiones de solo lectura; S1 conserva la propiedad de las escrituras transaccionales de convocatorias. En producción, configurar `S2_POSTGRES_URL` con una credencial de base de datos de solo lectura. S2 valida el JWT emitido por S1, aceptándolo en el encabezado `Authorization: Bearer` o en la cookie HttpOnly `access_token`.

## Estructura del monorepo

```
sistema_egresados_hexagonal/
├── libs/shared/              # Enums, DTOs y eventos compartidos (contrato entre servicios)
├── services/
│   ├── s1-core/              # Hexagonal Python (FastAPI)
│   ├── s2-connect/           # Hexagonal NestJS
│   └── s3-insight/           # Hexagonal Go + worker Python
├── frontend/                 # Next.js (App Router)
├── infra/
│   ├── gateway/nginx.conf    # Reverse proxy
│   ├── postgres/init.sql
│   └── monitoring/           # Prometheus + Grafana
├── docker-compose.yml        # Stack completo
└── docs/
    ├── adr/                  # Decisiones de arquitectura
    └── plans/                # Planes de implementación
```

## Principios hexagonales

Cada servicio respeta:

```
domain/          # Entidades, value objects y enums puros (sin frameworks)
application/     # Ports (in/out) + casos de uso que orquestan el dominio
infrastructure/  # Adapters: persistencia (Postgres/Mongo), HTTP, mensajería, externos
```

`domain` nunca importa `infrastructure`. Las pruebas unitarias se ejecutan solo contra `domain` + `application`.

## Quick start

```powershell
# 1. Variables de entorno
Copy-Item .env.example .env
Copy-Item services/s1-core/.env.example services/s1-core/.env
Copy-Item services/s2-connect/.env.example services/s2-connect/.env
Copy-Item services/s3-insight/.env.example services/s3-insight/.env

# 2. Levantar infraestructura + servicios
docker compose up -d --build
# O solo infraestructura para desarrollo local:
docker compose up -d postgres mongo redis rabbitmq gateway

# 3. Verificar
curl http://localhost:8081/health
curl http://localhost:8000/health
curl http://localhost:8001/health
curl http://localhost:8002/health

# 4. Frontend (en otra terminal)
cd frontend
pnpm install
pnpm dev
```

### MongoDB: autenticación y volúmenes existentes

MongoDB requiere autenticación. En un volumen nuevo, Compose crea el usuario administrador y un usuario de aplicación con `readWrite` sobre la base de datos principal. El healthcheck se autentica como administrador y el puerto `27018` del host queda accesible solo desde la máquina local (evita conflictos con MongoDB local en `27017`). Los valores de `.env.example` son únicamente para desarrollo; configura credenciales propias antes de producción. La contraseña del usuario de aplicación debe tener al menos 16 caracteres y usar solo letras, números, `_` o `-`.

Si ya tienes un volumen Mongo creado sin autenticación, no ejecutes `docker compose down -v` ni reinicies Mongo con la nueva configuración antes de crear los usuarios. Primero respalda el volumen y configura `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD`, `MONGO_APP_USER` y `MONGO_APP_PASSWORD` en `.env`. Mantén Mongo en ejecución, detén los servicios de aplicación y crea los usuarios desde `mongosh`:

```powershell
docker compose stop s1-core s2-connect s3-insight s3-worker
docker compose exec mongo mongosh
```

En el prompt de `mongosh`, usa los mismos nombres configurados en `.env`; cada `passwordPrompt()` solicita la contraseña sin mostrarla:

```javascript
use admin
db.createUser({user: "admin", pwd: passwordPrompt(), roles: [{role: "root", db: "admin"}]})
use BOLSA_EMPLEO_DB_UNIPMYO
db.createUser({user: "egresados_app", pwd: passwordPrompt(), roles: [{role: "readWrite", db: "BOLSA_EMPLEO_DB_UNIPMYO"}]})
exit
```

Después, aplica la configuración autenticada sin eliminar el volumen:

```powershell
docker compose up -d --build
```

Si los usuarios ya existen, no los vuelvas a crear. Para producción, el override `docker-compose.prod.yml` requiere `MONGO_ROOT_PASSWORD` y `MONGO_APP_PASSWORD`.

### Migraciones de PostgreSQL

En desarrollo, S1 ejecuta `alembic upgrade head` antes de iniciar la API. Para producción, aplica las migraciones explícitamente antes de desplegar S1:

```powershell
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm s1-core alembic upgrade head
```

## Frontend

Se preservan los tokens de `app/globals.css`, `components/ui/*`, `app/bolsa-de-empleo/*`, `context/AuthContext.tsx` y `hooks/*`. Solo `lib/api.ts:getApiUrl()` multiplexa por prefijo.

Ver `frontend/README.md`.

## Documentación

- `docs/adr/` – decisiones de arquitectura
- `docs/plans/` – planes de implementación
- `infra/monitoring/README.md` – observabilidad (Prometheus/Grafana)

## Licencia

© 2026 Institución Universitaria del Putumayo.