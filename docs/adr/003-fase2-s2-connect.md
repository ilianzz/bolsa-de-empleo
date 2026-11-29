# ADR 003 – Fase 2: S2 CONNECT como SSOT de CMS y Comunicación

- **Estado:** Aceptado (Fase 2)
- **Fecha:** 2026-09-24
- **Contexto:** Monolito `backend/app` maneja CMS (carousel/videos/archivos) síncrono con Cloudinary y emails vía `fastapi_mail` bloqueante. Esto acopla I/O a transacciones core.

## Decisión

Extraer a **S2 CONNECT (NestJS)** todos los I/O bound CMS/comunicación:

- **S2 es SSOT** para `carousel_items` y `videos_informativos` (Mongo). S1 y monolito dejan de escribir esas colecciones en Fase 2.
- **Gateway rewrite** `~ ^/api/v1/(carousel|videos|archivos)/` → S2 permite migración sin tocar frontend legacy.
- **Frontend hex** `lib/api.ts` multiplexa `carousel/videos/archivos → connect`, resto → core, listo para Fase 3 insight.
- **Emails** se disparan por eventos `domain_events` (RabbitMQ) no por llamada síncrona S1→S2, garantizando async.

## Consecuencias

- Positivo: S1 libera 3 routers + Cloudinary, puede escalar independiente. S2 puede escalar horizontal para `proxy-pdf` (45s timeout, validación SSRF).
- Negativo: Transición dual: monolito aún tiene `carousel.py` pero gateway ya no lo alcanza (Strangler). Requiere decommission explícito en Fase 5.
- Alternativa descartada: Mantener S2 solo como proxy (no SSOT) → duplicación y race.
