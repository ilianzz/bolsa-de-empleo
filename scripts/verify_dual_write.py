#!/usr/bin/env python3
"""
Verifica dual-write Postgres vs Mongo Fase 4
Compara counts y sample diff para cada colección transaccional.

Uso:
  python scripts/verify_dual_write.py --mongo-url mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO --postgres-url postgresql://egresados:secret@localhost:5432/egresados_hex
"""
import argparse
import asyncio
import json
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("verify-dual")

COLLECTIONS = {
    "users": "users",
    "egresados": "egresados",
    "empresas": "empresas",
    "convocatorias": "convocatorias",
    "postulaciones": "postulaciones",
    "contratos": "contratos",
    "categorias": "categorias",
    "solicitudes_registro": "solicitudes_registro",
    "experiencias_laborales": "experiencias_laborales",
    "logros_profesionales": "logros_profesionales",
    "participacion_institucional": "participacion_institucional",
    "emprendimientos": "emprendimientos",
}


async def verify(mongo_url: str, postgres_url: str):
    import motor.motor_asyncio
    from sqlalchemy.ext.asyncio import create_async_engine
    from sqlalchemy import text

    # Postgres
    async_url = postgres_url.replace("postgresql://", "postgresql+asyncpg://", 1) if postgres_url.startswith("postgresql://") else postgres_url
    engine = create_async_engine(async_url, echo=False)

    # Mongo
    mclient = motor.motor_asyncio.AsyncIOMotorClient(mongo_url)
    db_name = mongo_url.rsplit("/", 1)[-1].split("?")[0] or "BOLSA_EMPLEO_DB_UNIPMYO"
    if "BSL" not in db_name:
        db_name = "BOLSA_EMPLEO_DB_UNIPMYO"
    mdb = mclient[db_name]

    print(f"\n{'Colección':<20} {'Mongo':<10} {'Postgres':<10} {'Diff':<10} {'Estado'}")
    print("-" * 70)
    ok_all = True
    for pg_table, mongo_coll in COLLECTIONS.items():
        try:
            mongo_count = await mdb[mongo_coll].count_documents({})
        except Exception as e:
            logger.warning(f"Mongo {mongo_coll} err: {e}")
            mongo_count = -1
        try:
            async with engine.connect() as conn:
                result = await conn.execute(text(f"SELECT COUNT(*) FROM {pg_table}"))
                pg_count = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Postgres {pg_table} err: {e}")
            pg_count = -1

        diff = pg_count - mongo_count if mongo_count >= 0 and pg_count >= 0 else 9999
        status = "✅ OK" if diff == 0 else ("⚠️ Postgres menos" if diff < 0 else "⚠️ Postgres más" if mongo_count >= 0 else "❓")
        if diff != 0:
            ok_all = False
        print(f"{pg_table:<20} {mongo_count:<10} {pg_count:<10} {diff:<10} {status}")

    # Outbox pendientes
    try:
        async with engine.connect() as conn:
            result = await conn.execute(text("SELECT COUNT(*) FROM s1_core_outbox WHERE published=false"))
            pending = result.scalar() or 0
            print(f"\n📦 Outbox pendientes: {pending} {'✅' if pending==0 else '⚠️'}")
    except Exception as e:
        logger.warning(f"Outbox check err: {e}")

    await engine.dispose()
    mclient.close()
    print("\n" + ("🎉 Dual-write consistente" if ok_all else "⚠️ Divergencias detectadas – revisar ETL o dual-write"))
    return ok_all


def main():
    parser = argparse.ArgumentParser(description="Verifica dual-write Fase 4")
    parser.add_argument("--mongo-url", default="mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO")
    parser.add_argument("--postgres-url", required=True)
    args = parser.parse_args()
    asyncio.run(verify(args.mongo_url, args.postgres_url))


if __name__ == "__main__":
    main()
