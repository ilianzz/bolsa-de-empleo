"""
Worker Python sidecar S3 – Fase 3 completo
Mirror backend/app/services/analysis/heuristic/data.py + ia/service.py

Escucha Rabbit 'convocatoria.creada' → analiza heuristic completo → PATCH S1 + publish 'convocatoria.analizada'
También escucha 'postulacion.creada' para matchmaking async opcional.
"""
import asyncio
import json
import logging
import os
import re
import time

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("s3-worker-fase3")

RABBIT_URL = os.getenv("RABBITMQ_URL", "amqp://guest:guest@rabbitmq:5672/")
S1_CORE_URL = os.getenv("S1_CORE_URL", "http://s1-core:8000")
SERVICE_TOKEN = os.getenv("S3_SERVICE_TOKEN") or os.getenv("SERVICE_TOKEN") or ""

# ── NSFW / Scam completo (subset Fase 3, ampliable a full data.py) ──
NSFW_WORDS = {
    "sexual": ["puta", "prostituta", "escort", "sexo", "porno", "webcam", "onlyfans", "prepago", "tanga", "xxx"],
    "explotacion_laboral": ["menores", "trata de personas", "trabajo forzado", "sin pagar", "explotación", "esclavitud", "sin vacaciones"],
    "actividades_ilegales": ["droga", "cocaína", "narcotráfico", "sicario", "fraude", "robo", "lavado de dinero", "crimen"],
    "discriminacion": ["mujeres hermosas", "buen cuerpo", "solo blancos", "solo jovenes", "discriminación"],
    "criptomonedas_sospechosas": ["bitcoin", "crypto", "criptomonedas", "ponzi", "pirámide", "libertad financiera", "ganar dinero rápido"],
}

SCAM_PATTERNS = [
    (re.compile(r"(inversi[oó]n\s*inicial|pago\s*de\s*seguridad|dep[oó]sito\s*previo|cuota\s*de\s*inscripci[oó]n)", re.I), "Solicita dinero por adelantado", 3),
    (re.compile(r"(gana\s*(hasta\s*)?\$?\s*[5-9]\d{6,}|millones?\s*al\s*dia|ganancias\s*sin\s*l[ií]mite)", re.I), "Promete ganancias irreales", 3),
    (re.compile(r"(trabaja\s*desde\s*casa\s*facil|multinivel|mlm|ser\s*tu\s*propio\s*jefe|libertad\s*financiera)", re.I), "Esquema multinivel/pirámide", 3),
    (re.compile(r"(solo\s*por\s*(whatsapp|telegram)|escrib.*solo.*whatsapp)", re.I), "Solo contacto WhatsApp/Telegram", 2),
    (re.compile(r"(bitcoin|ethereum|crypto|nft|trading\s*de\s*cripto|binance|forex)", re.I), "Criptomonedas/trading alto riesgo", 2),
    (re.compile(r"(solicita\s*cedula|datos\s*bancarios|numero\s*seguridad\s*social|pasaporte)", re.I), "Solicita datos sensibles", 3),
]


def analizar_heuristico_completo(titulo: str, descripcion: str, requisitos: str = "", funciones: str = "") -> dict:
    text = f"{titulo} {descripcion} {requisitos} {funciones}".lower()
    senales = []
    score = 0
    nsfw_detect = False
    scam_detect = False
    categorias = []

    for cat, words in NSFW_WORDS.items():
        for w in words:
            if w.lower() in text:
                nsfw_detect = True
                senales.append(f"nsfw:{cat}:{w}")
                score += 2

    for pat, msg, peso in SCAM_PATTERNS:
        if pat.search(text):
            scam_detect = True
            senales.append(f"scam:{msg}")
            score += peso

    if score >= 5:
        nivel = "alto"
    elif score >= 3:
        nivel = "medio"
    elif score >= 1:
        nivel = "bajo"
    else:
        nivel = "ninguno"
    riesgo = score >= 1

    # categorías sugeridas (subset)
    cat_keywords = {
        "sistemas": ["software", "programación", "sistemas", "python", "javascript", "devops"],
        "civil": ["construcción", "obra", "infraestructura"],
        "ambiental": ["ambiental", "ecología", "sostenibilidad"],
        "administracion": ["administración", "gestión", "contabilidad"],
    }
    for cat, kws in cat_keywords.items():
        if any(kw in text for kw in kws):
            categorias.append({"nombre": cat.title(), "slug": cat, "score": 0.8, "coincidencias": [kw for kw in kws if kw in text]})

    resumen = "✅ Análisis heurístico completado."
    if riesgo:
        resumen = f"⚠️ Riesgo {nivel} detectado ({len(senales)} señales)"

    return {
        "analisis_nsfw": {"detectado": nsfw_detect, "score": min(1.0, score * 0.2), "categorias_detectadas": list(NSFW_WORDS.keys())[:2] if nsfw_detect else [], "palabras_encontradas": senales[:5]},
        "analisis_scam": {"riesgo_detectado": scam_detect, "score": min(1.0, score * 0.25), "senales": senales},
        "riesgo_global": riesgo,
        "nivel_riesgo": nivel,
        "senales_detectadas": senales,
        "categorias_sugeridas": categorias,
        "resumen": resumen,
        "analizado_por": "heuristic",
        "timestamp_analisis": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "version_modelo": "heuristic-v1",
    }


async def patch_s1(conv_id: str, analisis: dict):
    import httpx
    nivel = analisis.get("nivel_riesgo", "ninguno")
    requiere = analisis.get("riesgo_global", False)
    payload = {"analisis": analisis, "nivel_riesgo": nivel, "requiere_revision": requiere, "analizado_por": "s3-worker-heuristic"}
    # Retry 3 veces con backoff
    headers = {}
    if SERVICE_TOKEN:
        headers["X-Service-Token"] = SERVICE_TOKEN
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                r = await client.patch(f"{S1_CORE_URL}/api/v1/core/convocatorias/{conv_id}/analisis", json=payload, headers=headers)
                if r.status_code < 300:
                    logger.info(f"  ↳ PATCH S1 {conv_id} → {r.status_code} (intento {attempt+1})")
                    return True
                logger.warning(f"  ↳ PATCH S1 {conv_id} → {r.status_code} {r.text[:200]} (intento {attempt+1})")
        except Exception as e:
            logger.warning(f"  ↳ PATCH S1 falló {conv_id} intento {attempt+1}: {e}")
        await asyncio.sleep(1 * (attempt + 1))
    logger.error(f"  ↳ PATCH S1 {conv_id} falló tras 3 intentos")
    return False


async def consume():
    try:
        import aio_pika
    except ImportError:
        logger.warning("aio_pika no instalado, worker en loop log")
        while True:
            await asyncio.sleep(3600)

    while True:
        try:
            conn = await aio_pika.connect_robust(RABBIT_URL)
            ch = await conn.channel()
            await ch.set_qos(prefetch_count=10)
            ex = await ch.declare_exchange("domain_events", aio_pika.ExchangeType.TOPIC, durable=True)
            q = await ch.declare_queue("s3_worker_queue_fase3", durable=True)
            await q.bind(ex, routing_key="convocatoria.creada")
            # También postulaciones para futuro matchmaking async
            await q.bind(ex, routing_key="postulacion.creada")
            logger.info("🐍 S3 Worker Fase3 esperando convocatoria.creada / postulacion.creada ...")
            import httpx
            async with q.iterator() as it:
                async for msg in it:
                    async with msg.process():
                        try:
                            ev = json.loads(msg.body.decode())
                            et = ev.get("event_type")
                            payload = ev.get("payload", {})
                            conv_id = ev.get("aggregate_id") or payload.get("convocatoria_id")
                            logger.info(f"📩 Worker evento {et} id={conv_id}")

                            if et == "convocatoria.creada":
                                titulo = payload.get("titulo", "")
                                desc = payload.get("descripcion", "")
                                req = payload.get("requisitos", "")
                                funcs = payload.get("funciones", "")
                                analisis = analizar_heuristico_completo(titulo, desc, req, funcs)
                                logger.info(f"🧠 Worker análisis {conv_id} → nivel={analisis['nivel_riesgo']} riesgo={analisis['riesgo_global']} senales={len(analisis['senales_detectadas'])}")
                                await patch_s1(conv_id, analisis)
                                # Publish convocatoria.analizada
                                event = {"event_type": "convocatoria.analizada", "aggregate_type": "convocatoria", "aggregate_id": conv_id, "payload": {"convocatoria_id": conv_id, **analisis}}
                                await ex.publish(aio_pika.Message(body=json.dumps(event).encode(), content_type="application/json", delivery_mode=aio_pika.DeliveryMode.PERSISTENT), routing_key="convocatoria.analizada")
                                logger.info(f"📤 Worker publicó convocatoria.analizada {conv_id}")

                            elif et == "postulacion.creada":
                                # Futuro: calcular matchmaking 0-100 y publicar postulacion.matchmaking_calculado
                                logger.info(f"  ↳ postulacion {conv_id} matchmaking async pendiente Fase 3 stub")
                        except Exception as e:
                            logger.error(f"Worker handle error: {e}", exc_info=True)
        except Exception as e:
            logger.error(f"Worker Rabbit error: {e}")
            await asyncio.sleep(5)


if __name__ == "__main__":
    asyncio.run(consume())
