# ADR 001 – Arquitectura Hexagonal por Servicio

- **Estado:** Aceptado (Fase 0)
- **Fecha:** 2026-09-24
- **Contexto:** Monolito `backend/app` mezcla `services/` + `models/Beanie` + `routers/FastAPI`. Al escalar verticalmente (`uvicorn --workers 4`) los 6 tasks `asyncio.create_task` en `backend/app/main.py:161` se duplican y el análisis IA bloquea requests.

## Decisión

Cada servicio (S1, S2, S3) implementa hexagonal estricto:

```
domain/          # entidades puras, value objects, enums, eventos – 0 imports de infra
application/     # ports (in/out interfaces) + use_cases que orquestan ports
infrastructure/  # adapters: http (controllers), persistence (postgres/mongo), messaging (rabbit), external (cloudinary, groq)
```

Regla: `domain` y `application` no importan `fastapi`, `beanie`, `sqlalchemy`, `@nestjs/*`, `gin`. Inversión de dependencias vía interfaces `*Repository`, `EventPublisher`, `ClockPort`.

## Consecuencias

- **Positivo:** Testeable sin DB (mocks de ports), migración DB Fase 4 solo cambia adapters.
- **Negativo:** Boilerplate inicial (~+30% archivos) compensado por `libs/shared`.
- **Alternativa descartada:** Modular monolith sin ports (menos costo pero no permite split DB).
