# ADR 004 – Fase 3: S3 INSIGHT como SSOT de IA y Analítica

- **Estado:** Aceptado (Fase 3)
- **Fecha:** 2026-09-24
- **Contexto:** Monolito bloquea requests en `POST /convocatorias` por análisis IA sincrónico (Ollama/Groq/heuristic) y ejecuta pipelines CNA (`estadisticas/service.py:256`) con agregaciones Mongo pesadas (cache 300s + Redis). Esto impacta p95.

## Decisión

Extraer a **S3 INSIGHT (Go + Python worker)**:

- **S3 es SSOT** para `AnalisisConvocatoria` (heuristic + ollama + groq combiner) y `IndicadoresCNA` (mock Fase 3, real DB Fase 4). S1 solo persiste `analisis_resultado` via callback `PATCH /convocatorias/{id}/analisis`.
- **Gateway rewrite** `~ ^/api/v1/(stats|admin/(cna|estadisticas|rendimiento))/` → S3 permite insight sin tocar frontend legacy; frontend hex ya usa `SERVICE_ROUTES_FASE2` → insight.
- **Python worker** replica lógica `heuristic/data.py` para que análisis funcione sin Ollama/Groq offline; Go `strategy.go` combina prioridades `ollama > groq > heuristic` (mirror `analysis/service.py:33`).

## Consecuencias

- Positivo: S1 libera compute IA (worker 10s timeout, no bloquea). S3 puede escalar horizontal para CNA y matchmaking. Desacopla deadlines contrato (8 días hábiles) de IA.
- Negativo: Consistencia eventual `convocatoria.creada → analizada` (segundos). Requiere retry `patch_s1` 3× y `convocatoria.analizada` DLQ en Fase 4.
- Alternativa descartada: S1 sigue haciendo análisis sync + S3 solo lectura → no mejora p95, mantiene bloqueo.
