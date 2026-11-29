"""
Prometheus metrics Fase 5 – S1 CORE
"""
from fastapi import APIRouter

router = APIRouter(tags=["observability"])

try:
    from prometheus_client import CONTENT_TYPE_LATEST, generate_latest, CollectorRegistry, Counter, Histogram
    REGISTRY = CollectorRegistry()
    REQUEST_COUNT = Counter("s1_http_requests_total", "Total requests", ["method", "endpoint", "status"], registry=REGISTRY)
    REQUEST_LATENCY = Histogram("s1_http_request_duration_seconds", "Latency", ["endpoint"], registry=REGISTRY)
    HAS_PROM = True
except ImportError:
    HAS_PROM = False
    REGISTRY = None


@router.get("/metrics", include_in_schema=False)
async def metrics():
    if not HAS_PROM:
        return "# Prometheus not installed – add prometheus_client to requirements\n"
    from fastapi.responses import Response
    data = generate_latest(REGISTRY)
    return Response(content=data, media_type=CONTENT_TYPE_LATEST)


@router.get("/health/ready", include_in_schema=False)
async def ready():
    return {"status": "ready", "service": "s1-core", "version": "2.0.0-fase5"}
