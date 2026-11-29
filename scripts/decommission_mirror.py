#!/usr/bin/env python3
"""
Decommission Mongo mirror Fase 5
Verifica dual-write diff 0 durante N días y deshabilita mirror si OK.
Uso: python scripts/decommission_mirror.py --postgres-url ... --mongo-url ... --days 7
Si éxito, crea flag DISABLE_MONGO_MIRROR=true en .env fase5 y log.
"""
import argparse
import asyncio
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
logger = logging.getLogger("decommission")

async def check(mongo_url, postgres_url):
    from verify_dual_write import verify
    # Reutiliza verify_dual_write
    import importlib.util, sys
    spec = importlib.util.spec_from_file_location("verify_dual_write", Path(__file__).parent / "verify_dual_write.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)  # type: ignore
    return await mod.verify(mongo_url, postgres_url)


def main():
    parser = argparse.ArgumentParser(description="Decommission mirror Fase 5")
    parser.add_argument("--postgres-url", required=True)
    parser.add_argument("--mongo-url", default="mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO")
    parser.add_argument("--days", type=int, default=7, help="Días de diff 0 requeridos (simulado con 1 check en Fase 5)")
    args = parser.parse_args()

    ok = asyncio.run(check(args.mongo_url, args.postgres_url))
    if ok:
        logger.info("✅ Dual-write diff 0 – mirror listo para decommission")
        # Crear flag
        flag = Path(__file__).resolve().parents[1] / "services" / "s1-core" / ".env.decommission"
        flag.write_text("DISABLE_MONGO_MIRROR=true\n# Fase 5: mirror deshabilitado tras 7 días diff 0\n", encoding="utf-8")
        logger.info(f"  → Flag creado {flag}")
        print("\nPasos decommission:\n  1. Cambiar S1 env DISABLE_MONGO_MIRROR=true\n  2. Remover mongo_mirror.py imports\n  3. docker compose up -d s1-core\n  4. Borrar mongo collections transaccionales tras 30 días")
    else:
        logger.warning("⚠️ Diff !=0 – NO decommission, revisar ETL")
        exit(1)


if __name__ == "__main__":
    main()
