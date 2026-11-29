#!/usr/bin/env python3
r"""
ETL Mongo → Postgres – Fase 4
Migra colecciones transaccionales de Mongo (o JSON dumps) a Postgres normalizado.

Soporta 2 modos:
  1) Live Mongo: --mongo-url mongodb://... --postgres-url postgresql://...
  2) JSON files: --json-dir D:\sistema_egresados_uniputumayo\db\data --postgres-url ...

Uso:
  python scripts/etl_mongo_to_postgres.py --json-dir ../db/data --postgres-url postgresql://egresados:secret@localhost:5432/egresados_hex --dry-run
  python scripts/etl_mongo_to_postgres.py --mongo-url mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO --postgres-url postgresql+asyncpg://...

Fase 4 dual-write: tras ETL, S1 operará dual-write; script verifica counts.
"""
import argparse
import asyncio
import base64
import json
import logging
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("etl-fase4")

# ── BSON decode igual a backend/app/database.py:_decode_bson ──
def _parse_date(v: str) -> datetime:
    t = v.strip()
    if t.endswith("Z"):
        t = t[:-1] + "+00:00"
    return datetime.fromisoformat(t)


def _migration_datetime(value) -> datetime | None:
    if isinstance(value, datetime):
        parsed = value
    elif isinstance(value, str):
        try:
            parsed = _parse_date(value)
        except ValueError:
            return None
    else:
        return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def _decode_bson(obj):
    if isinstance(obj, dict):
        if "$oid" in obj:
            from bson import ObjectId
            return ObjectId(obj["$oid"])
        if "$date" in obj:
            return _parse_date(obj["$date"])
        if "$ref" in obj and "$id" in obj:
            from bson import DBRef
            ref_id = _decode_bson(obj["$id"])
            return DBRef(obj["$ref"], ref_id, obj.get("$db"))
        if "$numberDecimal" in obj:
            from bson import Decimal128
            return Decimal128(str(obj["$numberDecimal"]))
        if "$binary" in obj and isinstance(obj["$binary"], dict):
            from bson import Binary
            payload = obj["$binary"].get("base64", "")
            raw = base64.b64decode(payload.encode("ascii")) if payload else b""
            return Binary(raw)
        return {k: _decode_bson(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_decode_bson(x) for x in obj]
    return obj


def oid_str(oid) -> str:
    try:
        from bson import ObjectId, DBRef
        if isinstance(oid, ObjectId):
            return str(oid)
        if isinstance(oid, DBRef):
            return str(oid.id)
        return str(oid)
    except Exception:
        return str(oid) if oid else ""


def _collection_migrators():
    return {
        "users": ("users", _migrate_users),
        "carreras": ("carreras", _migrate_carreras),
        "egresados": ("egresados", _migrate_egresados),
        "egresados_carreras": ("egresados_carreras", _migrate_egresados_carreras),
        "empresas": ("empresas", _migrate_empresas),
        "convocatorias": ("convocatorias", _migrate_convocatorias),
        "postulaciones": ("postulaciones", _migrate_postulaciones),
        "contratos": ("contratos", _migrate_contratos),
        "categorias": ("categorias", _migrate_categorias),
        "solicitudes_registro": ("solicitudes_registro", _migrate_solicitudes),
        "videos_informativos": ("videos_informativos", _migrate_videos),
        "carousel_items": ("carousel_items", _migrate_carousel),
        "pasos_config": ("pasos_config", _migrate_pasos),
        "secciones_config": ("secciones_config", _migrate_secciones),
        "configuracion_global": ("configuracion_global", _migrate_config_global),
        "perfiles_publicos_config": ("perfiles_publicos_config", _migrate_perfiles),
        "encuestas_definiciones": ("encuestas_definiciones", _migrate_enc_definiciones),
        "encuestas_respuestas_historico": ("encuestas_respuestas_historico", _migrate_enc_historico),
        "encuestas_estado_egresado": ("encuestas_estado_egresado", _migrate_enc_estado),
        "encuestas_pertinencia": ("encuestas_pertinencia", _migrate_enc_pertinencia),
        "encuestas_empleadores": ("encuestas_empleadores", _migrate_enc_empleadores),
        "audit_logs": ("audit_logs", _migrate_audit_logs),
        "contact_logs": ("contact_logs", _migrate_contact_logs),
        "convocatoria_audits": ("convocatoria_audits", _migrate_conv_audits),
        "campo_dinamico_audits": ("campo_dinamico_audits", _migrate_campo_audits),
        "egresados_datos_extra": ("egresados_datos_extra", _migrate_egresados_datos_extra),
        "empresas_datos_extra": ("empresas_datos_extra", _migrate_empresas_datos_extra),
        "experiencias_laborales": ("experiencias_laborales", _migrate_experiencias_laborales),
        "logros_profesionales": ("logros_profesionales", _migrate_logros_profesionales),
        "participacion_institucional": ("participacion_institucional", _migrate_participacion),
        "emprendimientos": ("emprendimientos", _migrate_emprendimientos),
    }


async def migrate_from_json(json_dir: Path, postgres_url: str, dry_run: bool = False):
    # Setup Postgres async engine
    import sqlalchemy
    from sqlalchemy.ext.asyncio import create_async_engine
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "services" / "s1-core"))
    # Import models after sys.path
    from app.infrastructure.adapters.persistence.postgres.models import Base
    # Convert sync url to async if needed
    async_url = postgres_url
    if async_url.startswith("postgresql://"):
        async_url = async_url.replace("postgresql://", "postgresql+asyncpg://", 1)

    engine = create_async_engine(async_url, echo=False)
    if not dry_run:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("✅ Postgres tablas creadas/verificadas")
    else:
        logger.info("🔍 Dry-run: no se crearán tablas ni se insertarán datos")

    total_migrated = 0
    for stem, (pg_table, func) in _collection_migrators().items():
        jf = json_dir / f"{stem}.json"
        if not jf.exists():
            logger.warning(f"⚠️ No existe {jf}, omitiendo")
            continue
        with jf.open("r", encoding="utf-8") as fh:
            raw = json.load(fh)
        docs = [_decode_bson(d) for d in raw]
        logger.info(f"📄 {stem}: {len(docs)} docs en JSON")
        if dry_run:
            continue
        count = await func(engine, docs)
        logger.info(f"  → {pg_table}: {count} migrados")
        total_migrated += count

    await engine.dispose()
    logger.info(f"✅ ETL completado: {total_migrated} docs migrados (dry_run={dry_run})")


async def migrate_from_mongo(mongo_url: str, postgres_url: str, dry_run: bool = False):
    from sqlalchemy.ext.asyncio import create_async_engine
    from urllib.parse import urlsplit

    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "services" / "s1-core"))
    from app.infrastructure.adapters.persistence.postgres.models import Base
    from motor.motor_asyncio import AsyncIOMotorClient

    async_url = postgres_url
    if async_url.startswith("postgresql://"):
        async_url = async_url.replace("postgresql://", "postgresql+asyncpg://", 1)

    engine = create_async_engine(async_url, echo=False)
    client = AsyncIOMotorClient(mongo_url)
    database_name = urlsplit(mongo_url).path.strip("/") or "BOLSA_EMPLEO_DB_UNIPMYO"
    mongo_db = client[database_name]

    try:
        if not dry_run:
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
            logger.info("✅ Postgres tablas creadas/verificadas")
        else:
            logger.info("🔍 Dry-run: no se crearán tablas ni se insertarán datos")

        total_migrated = 0
        for collection_name, (pg_table, migrator) in _collection_migrators().items():
            collection = mongo_db[collection_name]
            if dry_run:
                count = await collection.count_documents({})
                logger.info(f"📄 {collection_name}: {count} docs en Mongo (dry-run)")
                continue

            logger.info(f"📄 Migrando {collection_name} → {pg_table}")
            count = 0
            batch = []
            cursor = collection.find({}).batch_size(500)
            async for document in cursor:
                batch.append(_decode_bson(document))
                if len(batch) == 500:
                    count += await migrator(engine, batch)
                    batch.clear()
            if batch:
                count += await migrator(engine, batch)
            logger.info(f"  → {pg_table}: {count} migrados")
            total_migrated += count

        logger.info(f"✅ ETL completado: {total_migrated} docs migrados (dry_run={dry_run})")
    finally:
        client.close()
        await engine.dispose()


# ── Migrators por colección ──
async def _migrate_users(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker, AsyncSession
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                email = d.get("email") or f"noemail_{_id[:8]}@example.com"
                if not email:
                    continue
                # Upsert
                await s.execute(text("""
                    INSERT INTO users (id, email, password_hash, rol, is_active, is_verified, is_deleted, must_change_password, totp_secret, is_2fa_enabled, created_at)
                    VALUES (:id, :email, :phash, :rol, :active, :verified, :deleted, :must_change, :totp, :is2fa, :created)
                    ON CONFLICT DO NOTHING
                """), {
                    "id": _id, "email": email, "phash": d.get("password_hash",""), "rol": d.get("rol","egresado"),
                    "active": d.get("is_active", True), "verified": d.get("is_verified", False), "deleted": d.get("is_deleted", False),
                    "must_change": d.get("must_change_password", False), "totp": d.get("totp_secret"), "is2fa": d.get("is_2fa_enabled", False),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"users migrate err {e}")
    return count


async def _migrate_carreras(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                await s.execute(text("""
                    INSERT INTO carreras (id, nombre, nivel, descripcion, is_active)
                    VALUES (:id, :nombre, :nivel, :desc, :active)
                    ON CONFLICT DO NOTHING
                """), {"id": _id, "nombre": d.get("nombre",""), "nivel": d.get("nivel","profesional"), "desc": d.get("descripcion"), "active": d.get("is_active", True)})
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"carreras err {e}")
    return count


async def _migrate_egresados(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                user_id = oid_str(d.get("user_id")) if d.get("user_id") else None
                if d.get("user_id") and hasattr(d.get("user_id"), "id"):
                    user_id = oid_str(d.get("user_id").id)
                email = d.get("email") or f"noemail_{_id[:8]}@example.com"
                try:
                    await s.execute(text("""
                        INSERT INTO egresados (id, user_id, nombre, apellido, tipo_documento, numero_documento, email, celular, foto_perfil, is_active, is_deleted, encuesta_completada, created_at)
                        VALUES (:id, :uid, :nombre, :apellido, :tdoc, :ndoc, :email, :cel, :foto, :active, :deleted, :enc, :created)
                        ON CONFLICT DO NOTHING
                    """), {
                        "id": _id, "uid": user_id, "nombre": d.get("nombre",""), "apellido": d.get("apellido",""), "tdoc": d.get("tipo_documento","CC"),
                        "ndoc": d.get("numero_documento",""), "email": email, "cel": d.get("celular"), "foto": d.get("foto_perfil"),
                        "active": d.get("is_active", True), "deleted": d.get("is_deleted", False), "enc": d.get("encuesta_completada", False),
                        "created": d.get("created_at") or datetime.now(timezone.utc),
                    })
                    await s.commit()
                    count += 1
                except Exception as e:
                    await s.rollback()
                    if "violates foreign key" in str(e).lower() or "is not present in table" in str(e):
                        try:
                            await s.execute(text("""
                                INSERT INTO egresados (id, user_id, nombre, apellido, tipo_documento, numero_documento, email, celular, foto_perfil, is_active, is_deleted, encuesta_completada, created_at)
                                VALUES (:id, :uid, :nombre, :apellido, :tdoc, :ndoc, :email, :cel, :foto, :active, :deleted, :enc, :created)
                                ON CONFLICT DO NOTHING
                            """), {
                                "id": _id, "uid": None, "nombre": d.get("nombre",""), "apellido": d.get("apellido",""), "tdoc": d.get("tipo_documento","CC"),
                                "ndoc": d.get("numero_documento",""), "email": email, "cel": d.get("celular"), "foto": d.get("foto_perfil"),
                                "active": d.get("is_active", True), "deleted": d.get("is_deleted", False), "enc": d.get("encuesta_completada", False),
                                "created": d.get("created_at") or datetime.now(timezone.utc),
                            })
                            await s.commit()
                            count += 1
                        except Exception as e2:
                            await s.rollback()
                            logger.warning(f"egresados err retry {e2}")
                    else:
                        logger.warning(f"egresados err {e}")
            except Exception as e:
                try:
                    await s.rollback()
                except Exception:
                    pass
                logger.warning(f"egresados outer err {e}")
    return count


async def _migrate_egresados_carreras(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                eg_id = oid_str(d.get("egresado_id")) if d.get("egresado_id") else ""
                carr_id = oid_str(d.get("carrera_id")) if d.get("carrera_id") else ""
                if d.get("egresado_id") and hasattr(d.get("egresado_id"), "id"):
                    eg_id = oid_str(d.get("egresado_id").id)
                if d.get("carrera_id") and hasattr(d.get("carrera_id"), "id"):
                    carr_id = oid_str(d.get("carrera_id").id)
                # fecha_graduacion puede ser datetime → date
                fg = d.get("fecha_graduacion")
                if isinstance(fg, datetime):
                    fg = fg.date()
                await s.execute(text("""
                    INSERT INTO egresados_carreras (id, egresado_id, carrera_id, fecha_graduacion, periodo_graduacion, sede_itp, fuente_registro, created_at)
                    VALUES (:id, :eg, :carr, :fg, :periodo, :sede, :fuente, :created)
                    ON CONFLICT DO NOTHING
                """), {
                    "id": _id, "eg": eg_id, "carr": carr_id, "fg": fg,
                    "periodo": d.get("periodo_graduacion"), "sede": d.get("sede_itp"),
                    "fuente": d.get("fuente_registro"), "created": d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                # FK violación → skip (egresado/carrera no existe por orden ETL)
                if "violates foreign key" in str(e).lower():
                    logger.debug(f"egresados_carreras FK skip {_id}: {e}")
                else:
                    logger.warning(f"egresados_carreras err {e}")
    return count


async def _migrate_empresas(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                user_id = oid_str(d.get("user_id")) if d.get("user_id") else None
                if d.get("user_id") and hasattr(d.get("user_id"), "id"):
                    user_id = oid_str(d.get("user_id").id)
                if user_id:
                    # FK defensiva: NULL si el usuario no existe en PG
                    exists = await s.scalar(text("SELECT 1 FROM users WHERE id=:id"), {"id": user_id})
                    if not exists:
                        logger.warning(f"empresas {_id}: user {user_id} ausente -> NULL")
                        user_id = None
                await s.execute(text("""
                    INSERT INTO empresas (id, user_id, razon_social, nit, sector, descripcion, ciudad, departamento, telefono, email_contacto, estado, is_active, is_deleted, created_at)
                    VALUES (:id, :uid, :razon, :nit, :sector, :desc, :ciudad, :depto, :tel, :email, :estado, :active, :deleted, :created)
                    ON CONFLICT DO NOTHING
                """), {
                    "id": _id, "uid": user_id, "razon": d.get("razon_social",""), "nit": d.get("nit"), "sector": d.get("sector"), "desc": d.get("descripcion"),
                    "ciudad": d.get("ciudad"), "depto": d.get("departamento"), "tel": d.get("telefono"), "email": d.get("email_contacto") or d.get("email"),
                    "estado": d.get("estado","pendiente"), "active": d.get("is_active", True), "deleted": d.get("is_deleted", False),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"empresas err {e}")
    return count


async def _migrate_convocatorias(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                empresa_id = oid_str(d.get("empresa_id")) if d.get("empresa_id") else ""
                if d.get("empresa_id") and hasattr(d.get("empresa_id"), "id"):
                    empresa_id = oid_str(d.get("empresa_id").id)
                await s.execute(text("""
                    INSERT INTO convocatorias (id, empresa_id, titulo, descripcion, requisitos, funciones, salario_min, salario_max, modalidad, tipo_contrato, ubicacion, vacantes, categorias_ids, estado, fecha_cierre, nivel_riesgo_global, requiere_revision_manual, analisis_resultado, is_deleted, created_at)
                    VALUES (:id, :eid, :titulo, :desc, :req, :func, :smin, :smax, :mod, :tcont, :ubi, :vac, :cats, :estado, :cierre, :riesgo, :rev, :analisis, :deleted, :created)
                    ON CONFLICT DO NOTHING
                """), {
                    "id": _id, "eid": empresa_id, "titulo": d.get("titulo",""), "desc": d.get("descripcion",""), "req": d.get("requisitos",""), "func": d.get("funciones",""),
                    "smin": d.get("salario_min"), "smax": d.get("salario_max"), "mod": d.get("modalidad","presencial"), "tcont": d.get("tipo_contrato","termino_fijo"),
                    "ubi": d.get("ubicacion",""), "vac": d.get("vacantes",1), "cats": json.dumps(d.get("categorias_ids",[]), default=str), "estado": d.get("estado","pendiente"),
                    "cierre": d.get("fecha_cierre"), "riesgo": d.get("nivel_riesgo_global"), "rev": d.get("requiere_revision_manual", False),
                    "analisis": json.dumps(d.get("analisis_resultado"), default=str) if d.get("analisis_resultado") else None,
                    "deleted": d.get("is_deleted", False), "created": d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"convocatorias err {e}")
    return count


async def _migrate_postulaciones(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                eg_id = oid_str(d.get("egresado_id")) if d.get("egresado_id") else ""
                conv_id = oid_str(d.get("convocatoria_id")) if d.get("convocatoria_id") else ""
                if d.get("egresado_id") and hasattr(d.get("egresado_id"), "id"):
                    eg_id = oid_str(d.get("egresado_id").id)
                if d.get("convocatoria_id") and hasattr(d.get("convocatoria_id"), "id"):
                    conv_id = oid_str(d.get("convocatoria_id").id)
                # empresa_id no siempre está en postulacion: resolver vía convocatoria PG
                empresa_id = oid_str(d.get("empresa_id")) if d.get("empresa_id") else ""
                if not empresa_id and conv_id:
                    row = await s.execute(text("SELECT empresa_id FROM convocatorias WHERE id=:id"), {"id": conv_id})
                    empresa_id = (row.scalar() or "")
                # Saltar huérfanas (padres borrados en origen): FK lo impediría igual
                skip = False
                for _tbl, _val, _lbl in (("egresados", eg_id, "egresado"), ("convocatorias", conv_id, "convocatoria"), ("empresas", empresa_id, "empresa")):
                    if _val and not await s.scalar(text(f"SELECT 1 FROM {_tbl} WHERE id=:id"), {"id": _val}):
                        logger.warning(f"postulaciones {_id}: {_lbl} {_val} ausente -> SKIP (huérfana)")
                        skip = True
                        break
                if skip or not empresa_id:
                    if not skip:
                        logger.warning(f"postulaciones {_id}: sin empresa resoluble -> SKIP (huérfana)")
                    continue
                await s.execute(text("""
                    INSERT INTO postulaciones (id, egresado_id, convocatoria_id, empresa_id, estado, cv_url, documentos, matchmaking_score, created_at)
                    VALUES (:id, :eg, :conv, :emp, :estado, :cv, :docs, :score, :created)
                    ON CONFLICT DO NOTHING
                """), {
                    "id": _id, "eg": eg_id, "conv": conv_id, "emp": empresa_id,
                    "estado": d.get("estado","postulado"), "cv": d.get("cv_url"), "docs": json.dumps(d.get("documentos",[]), default=str),
                    "score": d.get("matchmaking_score"), "created": d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"postulaciones err {e}")
    return count


async def _migrate_contratos(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                await s.execute(text("""
                    INSERT INTO contratos (id, codigo_unico, postulacion_id, egresado_id, empresa_id, convocatoria_id, estado, fecha_oferta, fecha_limite_respuesta, fecha_inicio, fecha_fin, evaluacion, created_at)
                    VALUES (:id, :codigo, :post, :eg, :emp, :conv, :estado, :oferta, :limite, :inicio, :fin, :eval, :created)
                    ON CONFLICT DO NOTHING
                """), {
                    "id": _id, "codigo": d.get("codigo_unico") or f"CTR-MIG-{_id[:8]}", "post": oid_str(d.get("postulacion_id")) if d.get("postulacion_id") else None,
                    "eg": oid_str(d.get("egresado_id")) if d.get("egresado_id") else "", "emp": oid_str(d.get("empresa_id")) if d.get("empresa_id") else "",
                    "conv": oid_str(d.get("convocatoria_id")) if d.get("convocatoria_id") else None,
                    "estado": d.get("estado","pendiente"), "oferta": d.get("fecha_oferta") or datetime.now(timezone.utc),
                    "limite": d.get("fecha_limite_respuesta"), "inicio": d.get("fecha_inicio"), "fin": d.get("fecha_fin"),
                    "eval": json.dumps(d.get("evaluacion"), default=str) if d.get("evaluacion") else None,
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                # Huérfanos (padres borrados en origen): FK lo impide, se reporta y sigue
                if "violates foreign key" in str(e).lower():
                    logger.warning(f"contratos {_id}: padre ausente -> SKIP (huérfano)")
                else:
                    logger.warning(f"contratos err {e}")
    return count


async def _migrate_categorias(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                await s.execute(text("""
                    INSERT INTO categorias (id, nombre, slug, descripcion, color, icono, is_active)
                    VALUES (:id, :nombre, :slug, :desc, :color, :icono, :active)
                    ON CONFLICT DO NOTHING
                """), {"id": _id, "nombre": d.get("nombre",""), "slug": d.get("slug") or d.get("nombre","").lower().replace(" ","-"), "desc": d.get("descripcion"), "color": d.get("color","#3B82F6"), "icono": d.get("icono"), "active": d.get("is_active", True)})
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"categorias err {e}")
    return count


async def _migrate_solicitudes(engine, docs):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                await s.execute(text("""
                    INSERT INTO solicitudes_registro (id, tipo_documento, numero_documento, nombre, apellido, email, celular, datos_adicionales, estado, created_at)
                    VALUES (:id, :tdoc, :ndoc, :nombre, :apellido, :email, :cel, :datos, :estado, :created)
                    ON CONFLICT DO NOTHING
                """), {
                    "id": _id, "tdoc": d.get("tipo_documento","CC"), "ndoc": d.get("numero_documento",""), "nombre": d.get("nombre",""), "apellido": d.get("apellido",""),
                    "email": d.get("email",""), "cel": d.get("celular"), "datos": json.dumps(d.get("datos_adicionales",{}), default=str), "estado": d.get("estado","pendiente"),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"solicitudes err {e}")
    return count


async def _migrate_videos(engine, docs):
    """Fase 6 políglota: videos_informativos Mongo -> Postgres S1 (SSOT)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                _id = oid_str(d.get("_id"))
                await s.execute(text("""
                    INSERT INTO videos_informativos (id, titulo, descripcion, youtube_url, orden, is_active, created_at, updated_at)
                    VALUES (:id, :titulo, :descripcion, :url, :orden, :active, :created, :updated)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": _id, "titulo": d.get("titulo", ""), "descripcion": d.get("descripcion"),
                    "url": d.get("youtube_url", ""), "orden": d.get("orden", 0), "active": d.get("is_active", True),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                    "updated": d.get("updated_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"videos err {e}")
    return count


async def _migrate_carousel(engine, docs):
    """Fase 6A: carousel_items Mongo -> Postgres S1 (solo metadata; binarios en Cloudinary)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO carousel_items (id, titulo, descripcion, imagen_url, enlace, texto_boton, cloudinary_public_id, orden, is_active, created_at, updated_at)
                    VALUES (:id, :titulo, :descripcion, :url, :enlace, :boton, :pid, :orden, :active, :created, :updated)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "titulo": d.get("titulo", ""), "descripcion": d.get("descripcion"),
                    "url": d.get("imagen_url", ""), "enlace": d.get("enlace"), "boton": d.get("texto_boton", "Más información"),
                    "pid": d.get("cloudinary_public_id"), "orden": d.get("orden", 0), "active": d.get("is_active", True),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                    "updated": d.get("updated_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"carousel err {e}")
    return count


async def _migrate_pasos(engine, docs):
    """Fase 6A: pasos_config Mongo -> Postgres S1."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO pasos_config (id, paso, tipo_formulario, titulo, descripcion, icono, created_at, updated_at)
                    VALUES (:id, :paso, :tipo, :titulo, :descripcion, :icono, :created, :updated)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "paso": d.get("paso", 0), "tipo": d.get("tipo_formulario", ""),
                    "titulo": d.get("titulo", ""), "descripcion": d.get("descripcion"), "icono": d.get("icono"),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                    "updated": d.get("updated_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"pasos err {e}")
    return count


async def _migrate_secciones(engine, docs):
    """Fase 6A: secciones_config Mongo -> Postgres S1."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO secciones_config (id, tipo_formulario, titulo, paso, orden, descripcion, icono, is_active, created_at, updated_at)
                    VALUES (:id, :tipo, :titulo, :paso, :orden, :descripcion, :icono, :active, :created, :updated)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "tipo": d.get("tipo_formulario", ""), "titulo": d.get("titulo", ""),
                    "paso": d.get("paso", 0), "orden": d.get("orden", 0), "descripcion": d.get("descripcion"),
                    "icono": d.get("icono"), "active": d.get("is_active", True),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                    "updated": d.get("updated_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"secciones err {e}")
    return count


async def _migrate_config_global(engine, docs):
    """Fase 6A: configuracion_global Mongo -> Postgres S1 (singleton)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO configuracion_global (id, encuesta_egresados_activa, encuesta_empleadores_activa, updated_at, updated_by)
                    VALUES (:id, :eg, :em, :updated, :by)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")),
                    "eg": d.get("encuesta_egresados_activa", True), "em": d.get("encuesta_empleadores_activa", True),
                    "updated": d.get("updated_at") or datetime.now(timezone.utc), "by": d.get("updated_by"),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"config err {e}")
    return count


async def _migrate_perfiles(engine, docs):
    """Fase 6A: perfiles_publicos_config Mongo -> Postgres S1 (DBRef -> oid string)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    try:
        from bson import DBRef as _DBRef
    except ImportError:
        _DBRef = None  # type: ignore

    def _oid(v):
        if _DBRef is not None and isinstance(v, _DBRef):
            return str(v.id)
        if isinstance(v, dict) and "$id" in v:
            inner = v["$id"]
            return inner["$oid"] if isinstance(inner, dict) else str(inner)
        return str(v)

    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO perfiles_publicos_config (id, egresado_id, campo_id, visible, orden, updated_at)
                    VALUES (:id, :eg, :campo, :visible, :orden, :updated)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "eg": _oid(d.get("egresado_id")), "campo": _oid(d.get("campo_id")),
                    "visible": d.get("visible", True), "orden": d.get("orden", 0),
                    "updated": d.get("updated_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"perfiles err {e}")
    return count


async def _migrate_enc_definiciones(engine, docs):
    """Fase 6B: encuestas_definiciones Mongo -> Postgres S1."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO encuestas_definiciones (id, nombre, rol_destino, descripcion, pasos, campos, secciones, activa, version, created_at, updated_at)
                    VALUES (:id, :nombre, :rol, :descripcion, :pasos, :campos, :secciones, :activa, :version, :created, :updated)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "nombre": d.get("nombre", ""), "rol": d.get("rol_destino", ""),
                    "descripcion": d.get("descripcion"), "pasos": json.dumps(d.get("pasos") or []),
                    "campos": json.dumps(d.get("campos") or []), "secciones": json.dumps(d.get("secciones") or []),
                    "activa": d.get("activa", True), "version": d.get("version", 1),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                    "updated": d.get("updated_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"enc_def err {e}")
    return count


async def _migrate_enc_historico(engine, docs):
    """Fase 6B: respuestas historico Mongo -> Postgres S1."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO encuestas_respuestas_historico (id, encuesta_id, egresado_ref, respuesta_anonima, metadata, created_at)
                    VALUES (:id, :enc, :ref, :resp, :meta, :created)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "enc": str(d.get("encuesta_id", "")), "ref": d.get("egresado_ref"),
                    "resp": json.dumps(d.get("respuesta_anonima") or {}), "meta": json.dumps(d.get("metadata") or {}),
                    "created": d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"enc_hist err {e}")
    return count


async def _migrate_enc_estado(engine, docs):
    """Fase 6B: estado egresado Mongo -> Postgres S1."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO encuestas_estado_egresado (id, egresado_id, estados, updated_at)
                    VALUES (:id, :eg, :estados, :updated)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "eg": str(d.get("egresado_id", "")),
                    "estados": json.dumps(d.get("estados") or {}),
                    "updated": d.get("updated_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"enc_estado err {e}")
    return count


def _ref_oid(v):
    try:
        from bson import DBRef as _DBRef
        if _DBRef is not None and isinstance(v, _DBRef):
            return str(v.id)
    except ImportError:
        pass
    if isinstance(v, dict) and "$id" in v:
        inner = v["$id"]
        return inner["$oid"] if isinstance(inner, dict) else str(inner)
    return None if v is None else str(v)


async def _migrate_enc_pertinencia(engine, docs):
    """Fase 6B: pertinencia Mongo -> Postgres S1 (DBRef -> oid)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO encuestas_pertinencia (id, egresado_id, satisfaccion_general, nivel_pertinencia,
                        competencias_mas_utilizadas, competencias_faltantes, sugerencias_mejora,
                        interes_participacion_docente, interes_mentor, interes_investigador, campos_dinamicos, fecha_respuesta)
                    VALUES (:id, :eg, :sat, :pert, :comp_uso, :comp_falta, :sug, :doc, :men, :inv, :din, :fecha)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "eg": _ref_oid(d.get("egresado_id")),
                    "sat": d.get("satisfaccion_general"), "pert": d.get("nivel_pertinencia"),
                    "comp_uso": json.dumps(d.get("competencias_mas_utilizadas") or []),
                    "comp_falta": json.dumps(d.get("competencias_faltantes") or []),
                    "sug": d.get("sugerencias_mejora"),
                    "doc": d.get("interes_participacion_docente", False),
                    "men": d.get("interes_mentor", False), "inv": d.get("interes_investigador", False),
                    "din": json.dumps(d.get("campos_dinamicos") or {}),
                    "fecha": d.get("fecha_respuesta") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"enc_pert err {e}")
    return count


async def _migrate_enc_empleadores(engine, docs):
    """Fase 6B: empleadores Mongo -> Postgres S1 (DBRef -> oid)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO encuestas_empleadores (id, empresa_id, egresado_id, contrato_id, desempeno_tecnico,
                        competencias_blandas, etica_y_valores, capacidad_aprendizaje, satisfaccion_con_el_egresado,
                        volveria_a_contratar, campos_dinamicos, fecha_respuesta)
                    VALUES (:id, :emp, :eg, :cont, :des, :bla, :eti, :apr, :sat, :vol, :din, :fecha)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "emp": _ref_oid(d.get("empresa_id")), "eg": _ref_oid(d.get("egresado_id")),
                    "cont": _ref_oid(d.get("contrato_id")), "des": d.get("desempeno_tecnico"),
                    "bla": d.get("competencias_blandas"), "eti": d.get("etica_y_valores"),
                    "apr": d.get("capacidad_aprendizaje"), "sat": d.get("satisfaccion_con_el_egresado"),
                    "vol": d.get("volveria_a_contratar", True), "din": json.dumps(d.get("campos_dinamicos") or {}),
                    "fecha": d.get("fecha_respuesta") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"enc_empl err {e}")
    return count


async def _migrate_audit_logs(engine, docs):
    """Fase 6C: audit_logs Mongo -> Postgres S1 (user Link -> oid)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                user = d.get("user")
                user_id = _ref_oid(user) if isinstance(user, dict) or user is not None and hasattr(user, "id") else None
                if user_id is None and user is not None:
                    try:
                        from bson import DBRef as _DBRef
                        user_id = str(user.id) if isinstance(user, _DBRef) else str(user)
                    except ImportError:
                        user_id = str(user)
                await s.execute(text("""
                    INSERT INTO audit_logs (id, timestamp, action, user_id, user_email, ip_address,
                        target_collection, target_id, details, prev_hash, hash)
                    VALUES (:id, :ts, :action, :uid, :email, :ip, :tcol, :tid, :details, :ph, :h)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")),
                    "ts": d.get("timestamp") or datetime.now(timezone.utc),
                    "action": str(d.get("action", "admin_action")), "uid": user_id,
                    "email": d.get("user_email"), "ip": d.get("ip_address"),
                    "tcol": d.get("target_collection"), "tid": d.get("target_id"),
                    "details": json.dumps(d.get("details") or {}),
                    "ph": d.get("prev_hash"), "h": d.get("hash"),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"audit err {e}")
    return count


async def _migrate_contact_logs(engine, docs):
    """Fase 6C: contact_logs Mongo -> Postgres S1 (Links -> oid)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO contact_logs (id, postulacion_id, convocatoria_id, empresa_id, egresado_id,
                        canal, dato_contacto, iniciado_en, ip_origen, user_agent)
                    VALUES (:id, :post, :conv, :emp, :egr, :canal, :dato, :ini, :ip, :ua)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "post": _ref_oid(d.get("postulacion_id")),
                    "conv": _ref_oid(d.get("convocatoria_id")), "emp": _ref_oid(d.get("empresa_id")),
                    "egr": _ref_oid(d.get("egresado_id")), "canal": d.get("canal", "email"),
                    "dato": d.get("dato_contacto", ""),
                    "ini": d.get("iniciado_en") or datetime.now(timezone.utc),
                    "ip": d.get("ip_origen"), "ua": d.get("user_agent"),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"contact err {e}")
    return count


async def _migrate_conv_audits(engine, docs):
    """Fase 6C: convocatoria_audits Mongo -> Postgres S1."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO convocatoria_audits (id, convocatoria_id, usuario_id, usuario_email, accion,
                        timestamp, detalles, campos_anteriores, campos_nuevos, nivel_riesgo,
                        senales_detectadas, motivo, observaciones, ip_address)
                    VALUES (:id, :conv, :uid, :email, :accion, :ts, :det, :ant, :nue, :riesgo, :sen, :mot, :obs, :ip)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "conv": _ref_oid(d.get("convocatoria_id")),
                    "uid": d.get("usuario_id"), "email": d.get("usuario_email"),
                    "accion": d.get("accion", "updated"),
                    "ts": d.get("timestamp") or datetime.now(timezone.utc),
                    "det": json.dumps(d.get("detalles") or {}),
                    "ant": json.dumps(d.get("campos_anteriores")) if d.get("campos_anteriores") is not None else None,
                    "nue": json.dumps(d.get("campos_nuevos")) if d.get("campos_nuevos") is not None else None,
                    "riesgo": d.get("nivel_riesgo"), "sen": json.dumps(d.get("senales_detectadas") or []),
                    "mot": d.get("motivo"), "obs": d.get("observaciones"), "ip": d.get("ip_address"),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"conv_aud err {e}")
    return count


async def _migrate_campo_audits(engine, docs):
    """Fase 6C: campo_dinamico_audits Mongo -> Postgres S1."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as s:
        for d in docs:
            try:
                await s.execute(text("""
                    INSERT INTO campo_dinamico_audits (id, tipo_elemento, elemento_id, elemento_nombre,
                        elemento_etiqueta, accion, timestamp, usuario_id, usuario_email,
                        cambios, valores_anteriores, valores_nuevos, ip_address)
                    VALUES (:id, :tipo, :eid, :nombre, :etiqueta, :accion, :ts, :uid, :email,
                        :cambios, :ant, :nue, :ip)
                    ON CONFLICT (id) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "tipo": d.get("tipo_elemento", ""),
                    "eid": _ref_oid(d.get("elemento_id")) or d.get("elemento_id"),
                    "nombre": d.get("elemento_nombre"), "etiqueta": d.get("elemento_etiqueta"),
                    "accion": d.get("accion", "updated"),
                    "ts": d.get("timestamp") or datetime.now(timezone.utc),
                    "uid": d.get("usuario_id"), "email": d.get("usuario_email"),
                    "cambios": json.dumps(d.get("cambios")) if d.get("cambios") is not None else None,
                    "ant": json.dumps(d.get("valores_anteriores")) if d.get("valores_anteriores") is not None else None,
                    "nue": json.dumps(d.get("valores_nuevos")) if d.get("valores_nuevos") is not None else None,
                    "ip": d.get("ip_address"),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"campo_aud err {e}")
    return count


async def _migrate_egresados_datos_extra(engine, docs):
    """Fase 6: egresados_datos_extra Mongo -> Postgres S1 (campo_nombre pre-resuelto en dump)."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = skipped = 0
    async with Session() as s:
        for d in docs:
            try:
                eg_id = _ref_oid(d.get("egresado_id"))
                # FK: omitir si el egresado no existe en PG
                exists = await s.scalar(text("SELECT 1 FROM egresados WHERE id=:id"), {"id": eg_id})
                if not exists:
                    skipped += 1
                    continue
                await s.execute(text("""
                    INSERT INTO egresados_datos_extra (id, egresado_id, campo_nombre, valor, created_at)
                    VALUES (:id, :eg, :campo, :valor, :created)
                    ON CONFLICT (egresado_id, campo_nombre) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "eg": eg_id,
                    "campo": d.get("campo_nombre") or _ref_oid(d.get("campo_id")),
                    "valor": json.dumps(d.get("valor"), ensure_ascii=False, default=str),
                    "created": d.get("updated_at") or d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"eg_extra err {e}")
    if skipped:
        logger.warning(f"eg_extra: {skipped} omitidos por FK egresado ausente")
    return count


async def _migrate_empresas_datos_extra(engine, docs):
    """Fase 6: empresas_datos_extra Mongo -> Postgres S1."""
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = skipped = 0
    async with Session() as s:
        for d in docs:
            try:
                emp_id = _ref_oid(d.get("empresa_id"))
                exists = await s.scalar(text("SELECT 1 FROM empresas WHERE id=:id"), {"id": emp_id})
                if not exists:
                    skipped += 1
                    continue
                await s.execute(text("""
                    INSERT INTO empresas_datos_extra (id, empresa_id, campo_nombre, valor, created_at)
                    VALUES (:id, :emp, :campo, :valor, :created)
                    ON CONFLICT (empresa_id, campo_nombre) DO NOTHING
                """), {
                    "id": oid_str(d.get("_id")), "emp": emp_id,
                    "campo": d.get("campo_nombre") or _ref_oid(d.get("campo_id")),
                    "valor": json.dumps(d.get("valor"), ensure_ascii=False, default=str),
                    "created": d.get("updated_at") or d.get("created_at") or datetime.now(timezone.utc),
                })
                await s.commit()
                count += 1
            except Exception as e:
                await s.rollback()
                logger.warning(f"emp_extra err {e}")
    if skipped:
        logger.warning(f"emp_extra: {skipped} omitidos por FK empresa ausente")
    return count


async def _migrate_trayectoria_records(engine, table, columns, required, docs, map_record):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy import text

    column_sql = ", ".join(columns)
    values_sql = ", ".join(f":{column}" for column in columns)
    statement = text(
        f"INSERT INTO {table} ({column_sql}) VALUES ({values_sql}) "
        "ON CONFLICT (id) DO NOTHING"
    )
    Session = async_sessionmaker(engine, expire_on_commit=False)
    count = 0
    async with Session() as session:
        for document in docs:
            values = map_record(document)
            if not document.get("_id") or any(values.get(field) is None for field in required):
                logger.warning("%s: documento sin campos requeridos; omitido", table)
                continue
            try:
                result = await session.execute(statement, values)
                await session.commit()
                count += result.rowcount or 0
            except Exception as exc:
                await session.rollback()
                logger.warning("%s migrate err: %s", table, exc)
    return count


def _migrate_experiencia_record(document):
    salario = document.get("salario")
    if hasattr(salario, "to_decimal"):
        salario = salario.to_decimal()
    try:
        salario = float(salario) if salario is not None else None
    except (TypeError, ValueError):
        salario = None
    return {
        "id": oid_str(document.get("_id")),
        "egresado_id": _ref_oid(document.get("egresado_id")),
        "empresa": document.get("empresa") or document.get("nombre_empresa"),
        "cargo": document.get("cargo"),
        "funciones": document.get("funciones"),
        "tipo_vinculacion": document.get("tipo_vinculacion"),
        "tipo_contrato": document.get("tipo_contrato"),
        "nivel_cargo": document.get("nivel_cargo"),
        "relacion_estudios": document.get("relacion_estudios", True),
        "sector": document.get("sector"),
        "salario": salario,
        "rango_salarial": document.get("rango_salarial"),
        "fecha_inicio": _migration_datetime(document.get("fecha_inicio")),
        "fecha_fin": _migration_datetime(document.get("fecha_fin")),
        "es_primer_empleo": document.get("es_primer_empleo", False),
        "is_active": document.get("is_active", True),
        "created_at": _migration_datetime(document.get("created_at")),
    }


async def _migrate_experiencias_laborales(engine, docs):
    columns = (
        "id", "egresado_id", "empresa", "cargo", "funciones", "tipo_vinculacion",
        "tipo_contrato", "nivel_cargo", "relacion_estudios", "sector", "salario",
        "rango_salarial", "fecha_inicio", "fecha_fin", "es_primer_empleo",
        "is_active", "created_at",
    )
    return await _migrate_trayectoria_records(
        engine, "experiencias_laborales", columns,
        ("egresado_id", "empresa", "cargo", "tipo_vinculacion", "nivel_cargo", "fecha_inicio"),
        docs, _migrate_experiencia_record,
    )


def _migrate_logro_record(document):
    return {
        "id": oid_str(document.get("_id")),
        "egresado_id": _ref_oid(document.get("egresado_id")),
        "tipo": document.get("tipo"),
        "titulo": document.get("titulo"),
        "descripcion": document.get("descripcion"),
        "institucion": document.get("institucion"),
        "fecha": _migration_datetime(document.get("fecha")),
        "is_active": document.get("is_active", True),
        "created_at": _migration_datetime(document.get("created_at")),
    }


async def _migrate_logros_profesionales(engine, docs):
    columns = ("id", "egresado_id", "tipo", "titulo", "descripcion", "institucion", "fecha", "is_active", "created_at")
    return await _migrate_trayectoria_records(
        engine, "logros_profesionales", columns,
        ("egresado_id", "tipo", "titulo", "fecha"), docs, _migrate_logro_record,
    )


def _migrate_participacion_record(document):
    return {
        "id": oid_str(document.get("_id")),
        "egresado_id": _ref_oid(document.get("egresado_id")),
        "tipo": document.get("tipo"),
        "descripcion": document.get("descripcion"),
        "programa_relacionado": document.get("programa_relacionado"),
        "fecha_inicio": _migration_datetime(document.get("fecha_inicio")),
        "fecha_fin": _migration_datetime(document.get("fecha_fin")),
        "is_active": document.get("is_active", True),
        "created_at": _migration_datetime(document.get("created_at")),
    }


async def _migrate_participacion(engine, docs):
    columns = ("id", "egresado_id", "tipo", "descripcion", "programa_relacionado", "fecha_inicio", "fecha_fin", "is_active", "created_at")
    return await _migrate_trayectoria_records(
        engine, "participacion_institucional", columns,
        ("egresado_id", "tipo", "descripcion", "fecha_inicio"), docs, _migrate_participacion_record,
    )


def _migrate_emprendimiento_record(document):
    empleados = document.get("empleados_generados")
    try:
        empleados = int(empleados) if empleados is not None else None
    except (TypeError, ValueError):
        empleados = None
    return {
        "id": oid_str(document.get("_id")),
        "egresado_id": _ref_oid(document.get("egresado_id")),
        "nombre_empresa": document.get("nombre_empresa"),
        "nit": document.get("nit"),
        "sector": document.get("sector"),
        "descripcion": document.get("descripcion"),
        "empleados_generados": empleados,
        "fecha_creacion": _migration_datetime(document.get("fecha_creacion")),
        "is_active": document.get("is_active", True),
        "created_at": _migration_datetime(document.get("created_at")),
    }


async def _migrate_emprendimientos(engine, docs):
    columns = ("id", "egresado_id", "nombre_empresa", "nit", "sector", "descripcion", "empleados_generados", "fecha_creacion", "is_active", "created_at")
    return await _migrate_trayectoria_records(
        engine, "emprendimientos", columns,
        ("egresado_id", "nombre_empresa", "fecha_creacion"), docs, _migrate_emprendimiento_record,
    )


def main():
    parser = argparse.ArgumentParser(description="ETL Mongo → Postgres Fase 4")
    parser.add_argument("--json-dir", type=str, help="Carpeta con JSON dumps (db/data)")
    parser.add_argument("--mongo-url", type=str, help="URL Mongo live (alternativa a json-dir)")
    parser.add_argument("--postgres-url", type=str, required=True, help="URL Postgres (postgresql://...)")
    parser.add_argument("--dry-run", action="store_true", help="Solo contar, no insertar")
    args = parser.parse_args()

    if not args.json_dir and not args.mongo_url:
        # Intentar autodetectar json-dir
        for p in [Path(r"D:\sistema_egresados_uniputumayo\db\data"), Path(r"D:\sistema_egresados_hexagonal\db\data"), Path("../db/data")]:
            if p.exists():
                args.json_dir = str(p)
                break
        if not args.json_dir:
            parser.error("Debe especificar --json-dir o --mongo-url")

    if args.json_dir:
        json_dir = Path(args.json_dir)
        if not json_dir.exists():
            parser.error(f"json-dir no existe: {json_dir}")
        asyncio.run(migrate_from_json(json_dir, args.postgres_url, dry_run=args.dry_run))
    else:
        asyncio.run(migrate_from_mongo(args.mongo_url, args.postgres_url, dry_run=args.dry_run))


if __name__ == "__main__":
    main()
